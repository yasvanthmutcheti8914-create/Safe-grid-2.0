from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, ConfigDict

IncidentStatus = Literal["PENDING_REVIEW", "VERIFIED", "ESCALATED", "DISMISSED", "CLOSED"]
IncidentSource = Literal["UPLOADED_VIDEO_AI_ANALYSIS", "MANUAL_DEMO_EVENT"]

class IncidentBase(BaseModel):
    source: IncidentSource = "UPLOADED_VIDEO_AI_ANALYSIS"
    video_id: Optional[str] = None
    camera_id: str = "CAM-01"
    registered_camera_location: str = "Main Concourse - Gate 4 (demo data)"
    latitude: float = 12.9716
    longitude: float = 77.5946
    event_category: str
    start_seconds: float
    end_seconds: float
    description: str
    people_involved_count: int = 2
    visible_distress_cues: List[str] = Field(default_factory=list)
    confidence: float
    uncertainty_notes: str
    recommended_review_priority: str = "medium"
    evidence_clip_path: Optional[str] = None
    thumbnail_paths: List[str] = Field(default_factory=list)
    face_blur_applied: bool = False

class IncidentCreate(IncidentBase):
    pass

class IncidentReviewAction(BaseModel):
    action: Literal["VERIFY", "DISMISS", "ESCALATE", "CLOSE", "APPROVE_ALARM"]
    reason_or_notes: Optional[str] = Field(None, description="Mandatory for DISMISS, optional for others")

class ManualDemoEventCreate(BaseModel):
    event_category: str = "UNWANTED_PHYSICAL_CONTACT"
    camera_id: str = "CAM-DEMO-01"
    location: str = "Platform 2 North (DEMO TEST EVENT)"
    latitude: float = 12.9720
    longitude: float = 77.5950
    start_seconds: float = 5.0
    end_seconds: float = 12.0
    description: str = "Simulated demonstration scenario of persistent physical obstruction for system testing."
    confidence: float = 0.85
    uncertainty_notes: str = "Demo script simulated observation; synthetic review."
    recommended_review_priority: str = "high"

class IncidentResponse(IncidentBase):
    id: str
    status: IncidentStatus
    dismiss_reason: Optional[str] = None
    escalation_notes: Optional[str] = None
    alarm_approved: bool = False
    alarm_approved_at: Optional[datetime] = None
    alarm_approved_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
