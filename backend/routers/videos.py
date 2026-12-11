import uuid
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.video import Video
from backend.models.incident import Incident
from backend.models.audit import AuditLog
from backend.schemas.video import VideoResponse
from backend.services.storage_service import storage_service
from backend.services.video_service import video_service
from backend.services.gemini_service import get_gemini_service
from backend.services.incident_service import incident_service
from backend.services.notification_service import notification_manager
from backend.services.auth_service import get_current_user, require_role

router = APIRouter(prefix="/api/videos", tags=["Videos"])

@router.post("/upload", response_model=VideoResponse)
async def upload_video(
    file: UploadFile = File(...),
    camera_id: str = Form("CAM-01"),
    camera_location: str = Form("Station Concourse - Gate 4 (demo data)"),
    face_blur_requested: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    # 1. Validate filename and extension
    safe_filename = storage_service.validate_upload(file)
    
    # 2. Read contents and validate size
    content = await file.read()
    max_bytes = 100 * 1024 * 1024 # 100MB
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file exceeds maximum allowed limit of 100MB.")

    # 3. Save to storage
    video_id = str(uuid.uuid4())
    ext = safe_filename.split(".")[-1]
    stored_name = f"{video_id}.{ext}"
    stored_path = storage_service.save_upload(content, stored_name)

    # 4. Probe initial video metadata
    duration, width, height = video_service.get_video_metadata(stored_path)

    # 5. Create Video database entry
    video = Video(
        id=video_id,
        original_filename=safe_filename,
        stored_path=stored_path,
        duration_seconds=duration,
        file_size_bytes=len(content),
        camera_id=camera_id,
        camera_location=camera_location,
        latitude=12.9716,
        longitude=77.5946,
        face_blur_requested=face_blur_requested,
        analysis_status="UPLOADED"
    )
    db.add(video)

    # 6. Audit log entry
    audit = AuditLog(
        user_id=current_user.get("username", "operator"),
        user_role=current_user.get("role", "Operator"),
        action="VIDEO_UPLOADED",
        entity_type="video",
        entity_id=video_id,
        outcome="SUCCESS",
        details={
            "filename": safe_filename,
            "size_bytes": len(content),
            "camera_id": camera_id,
            "face_blur_requested": face_blur_requested
        }
    )
    db.add(audit)
    db.commit()
    db.refresh(video)

    return video

async def run_analysis_pipeline(video_id: str, db_factory):
    db: Session = db_factory()
    try:
        video = db.query(Video).filter_by(id=video_id).first()
        if not video:
            return

        # Status: PROCESSING (FFmpeg normalization)
        video.analysis_status = "PROCESSING"
        db.commit()
        await notification_manager.notify_analysis_progress(video_id, "PROCESSING", 25, "Normalizing video stream via FFmpeg...")

        normalized_filename = f"{video.id}_normalized.mp4"
        normalized_path = str((storage_service.videos_dir / normalized_filename).resolve())
        
        norm_ok = video_service.normalize_video(video.stored_path, normalized_path)
        if norm_ok:
            video.normalized_path = normalized_path
            dur, _, _ = video_service.get_video_metadata(normalized_path)
            if dur > 0:
                video.duration_seconds = dur
            db.commit()

        # Status: ANALYSING (Google Gemini structured inspection)
        video.analysis_status = "ANALYSING"
        db.commit()
        await notification_manager.notify_analysis_progress(video_id, "ANALYSING", 60, "Running Gemini multimodal behavioral inspection...")

        gemini_svc = get_gemini_service()
        analysis_result = gemini_svc.analyze_video(
            video_path=video.normalized_path or video.stored_path,
            duration_seconds=video.duration_seconds or 20.0
        )

        video.overall_summary = analysis_result.overall_summary
        video.limitations = analysis_result.limitations
        video.analysis_status = "COMPLETED"
        db.commit()

        # Generate incidents and evidence clips
        incidents = incident_service.create_incidents_from_analysis(db, video, analysis_result)
        
        await notification_manager.notify_analysis_progress(video_id, "COMPLETED", 100, f"Analysis complete. {len(incidents)} incident(s) flagged for human verification.")

        # Broadcast each created incident
        for inc in incidents:
            await notification_manager.notify_new_incident({
                "id": inc.id,
                "event_category": inc.event_category,
                "confidence": inc.confidence,
                "camera_id": inc.camera_id,
                "status": inc.status,
                "description": inc.description,
                "priority": inc.recommended_review_priority
            })

    except PermissionError as pe:
        # Safety/content block handled gracefully
        video.analysis_status = "BLOCKED"
        video.error_message = str(pe)
        video.limitations = "Analysis was blocked by the AI provider's safety filter; manual review is required."
        db.commit()
        await notification_manager.notify_analysis_progress(video_id, "BLOCKED", 100, str(pe))

    except Exception as e:
        video.analysis_status = "FAILED"
        video.error_message = str(e)
        db.commit()
        await notification_manager.notify_analysis_progress(video_id, "FAILED", 100, f"Analysis failed: {str(e)}")
    finally:
        db.close()

@router.post("/{video_id}/analyze", response_model=VideoResponse)
async def analyze_video(
    video_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    video = db.query(Video).filter_by(id=video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    from backend.database import SessionLocal
    background_tasks.add_task(run_analysis_pipeline, video_id, SessionLocal)

    video.analysis_status = "PROCESSING"
    db.commit()
    db.refresh(video)
    return video

@router.get("", response_model=List[VideoResponse])
def list_videos(db: Session = Depends(get_db)):
    return db.query(Video).order_by(Video.created_at.desc()).all()

@router.get("/{video_id}", response_model=VideoResponse)
def get_video(video_id: str, db: Session = Depends(get_db)):
    video = db.query(Video).filter_by(id=video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")
    return video

@router.delete("/{video_id}")
def delete_video(
    video_id: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_role(["Admin", "Operator"]))
):
    video = db.query(Video).filter_by(id=video_id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found.")

    # Find associated incidents and gather evidence clip / thumbnail paths
    incidents = db.query(Incident).filter_by(video_id=video_id).all()
    evidence_paths = [inc.evidence_clip_path for inc in incidents if inc.evidence_clip_path]
    thumbnail_paths = []
    for inc in incidents:
        if inc.thumbnail_paths:
            thumbnail_paths.extend(inc.thumbnail_paths)

    # Delete disk assets
    storage_service.delete_video_and_evidence(
        video_path=video.stored_path,
        evidence_paths=evidence_paths,
        thumbnail_paths=thumbnail_paths
    )

    # Delete records
    for inc in incidents:
        db.delete(inc)
    db.delete(video)

    # Write audit log
    audit = AuditLog(
        user_id=current_user.get("username", "operator"),
        user_role=current_user.get("role", "Operator"),
        action="VIDEO_AND_EVIDENCE_DELETED",
        entity_type="video",
        entity_id=video_id,
        outcome="SUCCESS",
        details={"deleted_incidents_count": len(incidents)}
    )
    db.add(audit)
    db.commit()

    return {"status": "success", "message": f"Video {video_id} and associated evidence safely purged."}
