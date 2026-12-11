import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, Text, Boolean, DateTime, JSON
from backend.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # Source separation: UPLOADED_VIDEO_AI_ANALYSIS vs MANUAL_DEMO_EVENT
    source = Column(String(50), nullable=False, default="UPLOADED_VIDEO_AI_ANALYSIS")
    
    video_id = Column(String(36), nullable=True)
    camera_id = Column(String(50), nullable=False, default="CAM-01")
    registered_camera_location = Column(String(255), nullable=False, default="Main Concourse - Gate 4 (demo data)")
    latitude = Column(Float, nullable=False, default=12.9716)
    longitude = Column(Float, nullable=False, default=77.5946)
    
    # Observable behavior category
    event_category = Column(String(50), nullable=False)
    
    start_seconds = Column(Float, nullable=False, default=0.0)
    end_seconds = Column(Float, nullable=False, default=0.0)
    
    # Observable description and AI evidence details
    description = Column(Text, nullable=False)
    people_involved_count = Column(Integer, nullable=False, default=2)
    visible_distress_cues = Column(JSON, nullable=True, default=list)
    confidence = Column(Float, nullable=False, default=0.5)
    uncertainty_notes = Column(Text, nullable=False, default="Uncertain visual evidence; subject to review.")
    recommended_review_priority = Column(String(20), nullable=False, default="medium")
    
    # Evidence assets
    evidence_clip_path = Column(String(512), nullable=True)
    thumbnail_paths = Column(JSON, nullable=True, default=list)
    face_blur_applied = Column(Boolean, default=False)
    
    # Human Review Workflow
    # Statuses: PENDING_REVIEW, VERIFIED, ESCALATED, DISMISSED, CLOSED
    status = Column(String(30), nullable=False, default="PENDING_REVIEW")
    dismiss_reason = Column(Text, nullable=True)
    escalation_notes = Column(Text, nullable=True)
    
    # Simulated Alarm Action
    alarm_approved = Column(Boolean, default=False)
    alarm_approved_at = Column(DateTime(timezone=True), nullable=True)
    alarm_approved_by = Column(String(100), nullable=True)
    
    # Audit timestamps
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
