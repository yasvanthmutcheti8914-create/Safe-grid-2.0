import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, DateTime, JSON
from backend.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(100), nullable=False, default="operator-system")
    user_role = Column(String(50), nullable=False, default="Operator")
    
    # Action name e.g., INCIDENT_VERIFIED, ALARM_SIMULATED, VIDEO_DELETED
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False) # incident, video, alarm, auth, camera
    entity_id = Column(String(100), nullable=False)
    outcome = Column(String(50), nullable=False, default="SUCCESS")
    
    # Structured JSON payload for complete traceability
    details = Column(JSON, nullable=True, default=dict)
    
    created_at = Column(DateTime(timezone=True), default=utcnow)
