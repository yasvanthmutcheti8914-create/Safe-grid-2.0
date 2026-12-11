import os
import re
import shutil
from pathlib import Path
from typing import Optional
from fastapi import UploadFile, HTTPException
from backend.config import settings

class StorageService:
    def __init__(self, base_dir: str = settings.STORAGE_DIR):
        self.base_dir = Path(base_dir).resolve()
        self.videos_dir = self.base_dir / "videos"
        self.evidence_dir = self.base_dir / "evidence"
        self.thumbnails_dir = self.base_dir / "thumbnails"
        
        self.videos_dir.mkdir(parents=True, exist_ok=True)
        self.evidence_dir.mkdir(parents=True, exist_ok=True)
        self.thumbnails_dir.mkdir(parents=True, exist_ok=True)

    def sanitize_filename(self, filename: str) -> str:
        # Strip path traversal elements and keep only safe characters
        clean_name = os.path.basename(filename)
        clean_name = re.sub(r'[^a-zA-Z0-9_.-]', '_', clean_name)
        if not clean_name:
            clean_name = "upload.mp4"
        return clean_name

    def validate_upload(self, file: UploadFile) -> str:
        safe_name = self.sanitize_filename(file.filename or "video.mp4")
        ext = safe_name.split(".")[-1].lower() if "." in safe_name else ""
        
        if ext not in settings.ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file format '.{ext}'. Allowed types: {', '.join(settings.ALLOWED_VIDEO_EXTENSIONS)}"
            )
        return safe_name

    def save_upload(self, file_content: bytes, destination_filename: str) -> str:
        dest_path = (self.videos_dir / destination_filename).resolve()
        
        # Guard against path traversal outside storage directory
        if not str(dest_path).startswith(str(self.base_dir)):
            raise HTTPException(status_code=400, detail="Path traversal attempt detected.")
            
        with open(dest_path, "wb") as f:
            f.write(file_content)
            
        return str(dest_path)

    def get_public_url(self, file_path: str) -> str:
        if not file_path:
            return ""
        try:
            rel = Path(file_path).resolve().relative_to(self.base_dir)
            return f"/storage/{rel.as_posix()}"
        except Exception:
            return file_path

    def delete_video_and_evidence(self, video_path: Optional[str], evidence_paths: list[str], thumbnail_paths: list[str]) -> bool:
        # Safely remove all associated disk files
        if video_path and os.path.exists(video_path):
            try:
                os.remove(video_path)
            except Exception:
                pass
                
        for ep in evidence_paths:
            if ep and os.path.exists(ep):
                try:
                    os.remove(ep)
                except Exception:
                    pass
                    
        for tp in thumbnail_paths:
            if tp and os.path.exists(tp):
                try:
                    os.remove(tp)
                except Exception:
                    pass
        return True

storage_service = StorageService()
