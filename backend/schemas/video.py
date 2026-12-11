from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict

class VideoResponse(BaseModel):
    id: str
    original_filename: str
    stored_path: str
    normalized_path: Optional[str] = None
    duration_seconds: Optional[float] = None
    file_size_bytes: int
    camera_id: str
    camera_location: str
    latitude: float
    longitude: float
    face_blur_requested: bool
    analysis_status: str
    overall_summary: Optional[str] = None
    limitations: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
