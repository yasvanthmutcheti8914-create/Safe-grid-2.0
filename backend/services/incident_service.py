import uuid
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException

from backend.models.incident import Incident
from backend.models.video import Video
from backend.models.audit import AuditLog
from backend.schemas.gemini import FlaggedEvent, GeminiAnalysisResult
from backend.schemas.incident import IncidentReviewAction, ManualDemoEventCreate
from backend.services.video_service import video_service
from backend.services.storage_service import storage_service

def utcnow():
    return datetime.now(timezone.utc)

class IncidentService:
    def deduplicate_events(self, events: List[FlaggedEvent]) -> List[FlaggedEvent]:
        """
        Merges overlapping or duplicate events from the same video.
        If events share the same category and overlap in time (or are within 2.5s of each other),
        they are merged into a single comprehensive incident window.
        """
        if not events:
            return []

        # Sort chronologically by start timestamp
        sorted_events = sorted(events, key=lambda e: e.start_seconds)
        merged: List[FlaggedEvent] = []

        for current in sorted_events:
            if current.category == "NO_EVENT_DETECTED":
                continue

            if not merged:
                merged.append(current)
                continue

            prev = merged[-1]
            # Check overlap or near temporal continuity (within 2.5s) and matching category
            if current.category == prev.category and current.start_seconds <= (prev.end_seconds + 2.5):
                # Merge into previous event
                merged[-1] = FlaggedEvent(
                    start_seconds=min(prev.start_seconds, current.start_seconds),
                    end_seconds=max(prev.end_seconds, current.end_seconds),
                    category=prev.category,
                    observable_description=f"{prev.observable_description} Continuation: {current.observable_description}",
                    people_involved_count=max(prev.people_involved_count, current.people_involved_count),
                    visible_distress_cues=list(set(prev.visible_distress_cues + current.visible_distress_cues)),
                    confidence=max(prev.confidence, current.confidence),
                    uncertainty_notes=f"{prev.uncertainty_notes} | {current.uncertainty_notes}",
                    recommended_review_priority="high" if "high" in [prev.recommended_review_priority, current.recommended_review_priority] else prev.recommended_review_priority
                )
            else:
                merged.append(current)

        return merged

    def create_incidents_from_analysis(
        self,
        db: Session,
        video: Video,
        analysis: GeminiAnalysisResult
    ) -> List[Incident]:
        deduped = self.deduplicate_events(analysis.events)
        created_incidents = []

        source_video_path = video.normalized_path or video.stored_path

        for event in deduped:
            incident_id = str(uuid.uuid4())
            base_stem = f"{video.id[:8]}_{incident_id[:8]}"
            
            # Generate Evidence Clip
            evidence_filename = f"{base_stem}_evidence.mp4"
            evidence_clip_path = str((storage_service.evidence_dir / evidence_filename).resolve())
            clip_ok = video_service.cut_evidence_clip(
                source_video=source_video_path,
                start_seconds=event.start_seconds,
                end_seconds=event.end_seconds,
                output_clip_path=evidence_clip_path
            )

            # Generate Thumbnails with optional face blurring
            thumbnails = video_service.extract_thumbnails(
                video_path=source_video_path,
                start_seconds=event.start_seconds,
                end_seconds=event.end_seconds,
                base_filename_stem=base_stem,
                blur_faces=video.face_blur_requested
            )

            incident = Incident(
                id=incident_id,
                source="UPLOADED_VIDEO_AI_ANALYSIS",
                video_id=video.id,
                camera_id=video.camera_id,
                registered_camera_location=video.camera_location,
                latitude=video.latitude,
                longitude=video.longitude,
                event_category=event.category,
                start_seconds=event.start_seconds,
                end_seconds=event.end_seconds,
                description=event.observable_description,
                people_involved_count=event.people_involved_count,
                visible_distress_cues=event.visible_distress_cues,
                confidence=event.confidence,
                uncertainty_notes=event.uncertainty_notes,
                recommended_review_priority=event.recommended_review_priority,
                evidence_clip_path=storage_service.get_public_url(evidence_clip_path) if clip_ok else None,
                thumbnail_paths=thumbnails,
                face_blur_applied=video.face_blur_requested,
                status="PENDING_REVIEW"
            )
            db.add(incident)
            created_incidents.append(incident)

            # Audit log entry for automated incident creation
            audit = AuditLog(
                user_id="system-gemini",
                user_role="System",
                action="INCIDENT_FLAGGED_BY_AI",
                entity_type="incident",
                entity_id=incident_id,
                outcome="SUCCESS",
                details={
                    "category": event.category,
                    "confidence": event.confidence,
                    "time_range": f"{event.start_seconds}s-{event.end_seconds}s",
                    "priority": event.recommended_review_priority
                }
            )
            db.add(audit)

        db.commit()
        for inc in created_incidents:
            db.refresh(inc)
        return created_incidents

    def create_manual_demo_event(self, db: Session, payload: ManualDemoEventCreate, user_id: str = "operator-demo") -> Incident:
        """
        Creates a mock demo event clearly flagged as 'MANUAL_DEMO_EVENT' and
        labelled 'DEMO TEST EVENT' everywhere.
        """
        incident_id = str(uuid.uuid4())
        incident = Incident(
            id=incident_id,
            source="MANUAL_DEMO_EVENT",
            video_id=None,
            camera_id=payload.camera_id,
            registered_camera_location=f"{payload.location} [DEMO TEST EVENT]",
            latitude=payload.latitude,
            longitude=payload.longitude,
            event_category=payload.event_category,
            start_seconds=payload.start_seconds,
            end_seconds=payload.end_seconds,
            description=f"[DEMO TEST EVENT] {payload.description}",
            people_involved_count=2,
            visible_distress_cues=["simulated distress indicator"],
            confidence=payload.confidence,
            uncertainty_notes=f"[DEMO TEST EVENT] {payload.uncertainty_notes}",
            recommended_review_priority=payload.recommended_review_priority,
            evidence_clip_path=None,
            thumbnail_paths=[],
            face_blur_applied=False,
            status="PENDING_REVIEW"
        )
        db.add(incident)

        audit = AuditLog(
            user_id=user_id,
            user_role="Operator",
            action="MANUAL_DEMO_EVENT_TRIGGERED",
            entity_type="incident",
            entity_id=incident_id,
            outcome="SUCCESS",
            details={
                "label": "DEMO TEST EVENT",
                "category": payload.event_category
            }
        )
        db.add(audit)
        db.commit()
        db.refresh(incident)
        return incident

    def process_review_action(
        self,
        db: Session,
        incident: Incident,
        action_payload: IncidentReviewAction,
        user_id: str,
        user_role: str
    ) -> Incident:
        action = action_payload.action
        notes = action_payload.reason_or_notes

        if action == "VERIFY":
            incident.status = "VERIFIED"
            incident.escalation_notes = notes
        elif action == "DISMISS":
            if not notes or len(notes.strip()) < 3:
                raise HTTPException(status_code=400, detail="A clear dismissal reason is required.")
            incident.status = "DISMISSED"
            incident.dismiss_reason = notes
        elif action == "ESCALATE":
            incident.status = "ESCALATED"
            incident.escalation_notes = notes
        elif action == "CLOSE":
            incident.status = "CLOSED"
        elif action == "APPROVE_ALARM":
            # REJECT unless incident is VERIFIED!
            if incident.status != "VERIFIED":
                # Audit the rejected attempt
                db.add(AuditLog(
                    user_id=user_id,
                    user_role=user_role,
                    action="SIMULATED_ALARM_REJECTED",
                    entity_type="incident",
                    entity_id=incident.id,
                    outcome="REJECTED",
                    details={"error": "Simulated alarm requires prior human verification."}
                ))
                db.commit()
                raise HTTPException(
                    status_code=400,
                    detail="Simulated alarm cannot be approved unless the incident is in VERIFIED status."
                )

            incident.alarm_approved = True
            incident.alarm_approved_at = utcnow()
            incident.alarm_approved_by = user_id

        # Write audit entry for approved action
        db.add(AuditLog(
            user_id=user_id,
            user_role=user_role,
            action=f"INCIDENT_ACTION_{action}",
            entity_type="incident",
            entity_id=incident.id,
            outcome="SUCCESS",
            details={"action": action, "notes": notes, "status": incident.status}
        ))
        
        db.commit()
        db.refresh(incident)
        return incident

incident_service = IncidentService()
