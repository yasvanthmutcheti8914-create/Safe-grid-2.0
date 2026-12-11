import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime
from backend.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String(50), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    # Roles: Operator (review and act), Admin (settings, deletion, user list), Viewer (read-only)
    role = Column(String(20), nullable=False, default="Operator")
    display_name = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)
