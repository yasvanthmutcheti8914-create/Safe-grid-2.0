from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Boolean, DateTime
from backend.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class Camera(Base):
    __tablename__ = "cameras"

    id = Column(String(50), primary_key=True)
    name = Column(String(100), nullable=False)
    location_label = Column(String(255), nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    status = Column(String(30), nullable=False, default="ONLINE")
    is_demo = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)
