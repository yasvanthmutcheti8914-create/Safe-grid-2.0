from backend.routers.health import router as health_router
from backend.routers.auth import router as auth_router
from backend.routers.videos import router as videos_router
from backend.routers.incidents import router as incidents_router
from backend.routers.cameras import router as cameras_router
from backend.routers.audit import router as audit_router
from backend.routers.websocket import router as websocket_router
from backend.routers.download import router as download_router

__all__ = [
    "health_router",
    "auth_router",
    "videos_router",
    "incidents_router",
    "cameras_router",
    "audit_router",
    "websocket_router",
    "download_router"
]
