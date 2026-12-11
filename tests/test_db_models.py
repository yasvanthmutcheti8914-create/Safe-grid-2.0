import uuid
from datetime import datetime, timezone
from backend.models.incident import Incident
from backend.models.video import Video
from backend.models.audit import AuditLog
from backend.models.user import User
from backend.models.camera import Camera

def test_incident_model_persistence(db_session):
    incident = Incident(
        id=str(uuid.uuid4()),
        source="UPLOADED_VIDEO_AI_ANALYSIS",
        video_id=str(uuid.uuid4()),
        camera_id="CAM-01",
        registered_camera_location="Concourse Gate 4 (demo data)",
        latitude=12.9716,
        longitude=77.5946,
        event_category="UNWANTED_PHYSICAL_CONTACT",
        start_seconds=12.5,
        end_seconds=18.0,
        description="Individual A grabs arm of Individual B while Individual B pulls back.",
        people_involved_count=2,
        visible_distress_cues=["recoiling", "pulling away"],
        confidence=0.88,
        uncertainty_notes="Partial occlusion by pillar between 14s-15s.",
        recommended_review_priority="high",
        status="PENDING_REVIEW"
    )
    db_session.add(incident)
    db_session.commit()

    saved = db_session.query(Incident).filter_by(id=incident.id).first()
    assert saved is not None
    assert saved.event_category == "UNWANTED_PHYSICAL_CONTACT"
    assert saved.status == "PENDING_REVIEW"
    assert saved.confidence == 0.88
    assert "recoiling" in saved.visible_distress_cues
    assert saved.alarm_approved is False

def test_video_and_audit_models(db_session):
    video = Video(
        id=str(uuid.uuid4()),
        original_filename="cctv_sample.mp4",
        stored_path="storage/videos/cctv_sample.mp4",
        duration_seconds=45.0,
        file_size_bytes=10485760,
        camera_id="CAM-02",
        camera_location="Platform 1 (demo data)",
        latitude=12.9720,
        longitude=77.5950,
        analysis_status="UPLOADED"
    )
    db_session.add(video)
    
    audit = AuditLog(
        user_id="operator-1",
        user_role="Operator",
        action="VIDEO_UPLOADED",
        entity_type="video",
        entity_id=video.id,
        outcome="SUCCESS",
        details={"filename": "cctv_sample.mp4", "size": 10485760}
    )
    db_session.add(audit)
    db_session.commit()

    saved_video = db_session.query(Video).filter_by(id=video.id).first()
    assert saved_video is not None
    assert saved_video.original_filename == "cctv_sample.mp4"
    assert saved_video.analysis_status == "UPLOADED"

    saved_audit = db_session.query(AuditLog).filter_by(entity_id=video.id).first()
    assert saved_audit is not None
    assert saved_audit.action == "VIDEO_UPLOADED"
    assert saved_audit.details["filename"] == "cctv_sample.mp4"
