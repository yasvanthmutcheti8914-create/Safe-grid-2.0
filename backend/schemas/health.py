from datetime import datetime
from pydantic import BaseModel, Field

class HealthResponse(BaseModel):
    status: str = "ok"
    backend: str = "online"
    database: str = "connected"
    gemini_configured: bool
    gemini_model: str
    storage: str = "ready"
    camera_mode: str = "sample video, no live camera connected"
    limitations_notice: str
    evidence_disclaimer: str
    alarm_notice: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
