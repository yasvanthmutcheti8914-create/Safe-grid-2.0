import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, Text, Boolean, DateTime
from backend.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class Video(Base):
    __tablename__ = "videos"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    original_filename = Column(String(255), nullable=False)
    stored_path = Column(String(512), nullable=False)
    normalized_path = Column(String(512), nullable=True)
    duration_seconds = Column(Float, nullable=True)
    file_size_bytes = Column(Integer, nullable=False, default=0)
    
    camera_id = Column(String(50), nullable=False, default="CAM-01")
    camera_location = Column(String(255), nullable=False, default="Terminal West Entrance (demo data)")
    latitude = Column(Float, nullable=False, default=12.9716)
    longitude = Column(Float, nullable=False, default=77.5946)
    
    face_blur_requested = Column(Boolean, default=False)
    
    # Analysis lifecycle: UPLOADED, PROCESSING, ANALYSING, COMPLETED, FAILED, BLOCKED
    analysis_status = Column(String(30), nullable=False, default="UPLOADED")
    overall_summary = Column(Text, nullable=True)
    limitations = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=utcnow)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
