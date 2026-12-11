import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

class Settings(BaseSettings):
    APP_NAME: str = "SafeGrid AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    
    # AI Engine Configuration
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    
    # Database (PostgreSQL-ready schema, default SQLite for zero-config portable run)
    DATABASE_URL: str = "sqlite:///./safegrid.db"
    
    # Storage Configuration
    STORAGE_DIR: str = "./storage"
    RETENTION_DAYS: int = 30
    MAX_UPLOAD_SIZE_MB: int = 100
    MAX_DURATION_SECONDS: int = 300
    ALLOWED_VIDEO_EXTENSIONS: List[str] = ["mp4", "mov", "webm"]
    
    # Network and Auth
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    SECRET_KEY: str = "safegrid-secure-jwt-secret-key-hackathon-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    
    # System Notices & Disclaimers
    CORE_LIMITATION_NOTICE: str = "AI flags possible incidents. People verify evidence. Authorized responders decide what happens next."
    AI_EVIDENCE_DISCLAIMER: str = "AI-generated observation, may be wrong. Requires human review."
    CAMERA_STREAM_NOTICE: str = "Sample video, no live camera connected."
    ALARM_SIMULATION_NOTICE: str = "SIMULATED, no real alarm or emergency service is connected."
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Ensure local storage directories exist
os.makedirs(settings.STORAGE_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.STORAGE_DIR, "videos"), exist_ok=True)
os.makedirs(os.path.join(settings.STORAGE_DIR, "evidence"), exist_ok=True)
os.makedirs(os.path.join(settings.STORAGE_DIR, "thumbnails"), exist_ok=True)
