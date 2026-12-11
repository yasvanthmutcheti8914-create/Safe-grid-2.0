from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime, timezone
import os

from backend.database import get_db
from backend.config import settings
from backend.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])

@router.get("/health", response_model=HealthResponse)
@router.get("/api/health", response_model=HealthResponse)
def get_system_health(db: Session = Depends(get_db)):
    # Check Database Connectivity
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"unhealthy: {str(e)}"

    # Check Storage Readiness
    storage_status = "ready"
    if not os.path.exists(settings.STORAGE_DIR) or not os.access(settings.STORAGE_DIR, os.W_OK):
        storage_status = "unwritable"

    # Check Gemini API Key presence
    gemini_configured = bool(settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY.strip()) > 5)

    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        backend="online",
        database=db_status,
        gemini_configured=gemini_configured,
        gemini_model=settings.GEMINI_MODEL,
        storage=storage_status,
        camera_mode=settings.CAMERA_STREAM_NOTICE,
        limitations_notice=settings.CORE_LIMITATION_NOTICE,
        evidence_disclaimer=settings.AI_EVIDENCE_DISCLAIMER,
        alarm_notice=settings.ALARM_SIMULATION_NOTICE,
        timestamp=datetime.now(timezone.utc)
    )
