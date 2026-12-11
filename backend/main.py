import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.config import settings
from backend.database import engine, Base, SessionLocal
import backend.models  # Register all models with Base
from backend.services.auth_service import init_default_users
from backend.routers.cameras import init_sample_cameras
from backend.routers import (
    health_router,
    auth_router,
    videos_router,
    incidents_router,
    cameras_router,
    audit_router,
    websocket_router,
    download_router
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Create database schema (PostgreSQL-ready schema)
    Base.metadata.create_all(bind=engine)
    
    # 2. Ensure storage folders exist
    for sub in ["videos", "evidence", "thumbnails"]:
        os.makedirs(os.path.join(settings.STORAGE_DIR, sub), exist_ok=True)
        
    # 3. Seed default roles/users and demo cameras if not present
    db = SessionLocal()
    try:
        init_default_users(db)
        init_sample_cameras(db)
    finally:
        db.close()
        
    yield

app = FastAPI(
    title="SafeGrid AI Platform",
    version=settings.APP_VERSION,
    description=(
        "SafeGrid AI - Public safety monitoring by observable behaviour detection.\n\n"
        "CORE MANDATORY NOTICE: AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.\n"
        "All AI output is uncertain evidence requiring human verification."
    ),
    lifespan=lifespan
)

# CORS Middleware for React Vite client
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount local storage folder for video/evidence streaming
app.mount("/storage", StaticFiles(directory=settings.STORAGE_DIR), name="storage")

# Include Routers
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(videos_router)
app.include_router(incidents_router)
app.include_router(cameras_router)
app.include_router(audit_router)
app.include_router(websocket_router)
app.include_router(download_router)

@app.get("/")
def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "notice": settings.CORE_LIMITATION_NOTICE,
        "evidence_disclaimer": settings.AI_EVIDENCE_DISCLAIMER,
        "download_zip": "/api/download-source",
        "health_check": "/api/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
