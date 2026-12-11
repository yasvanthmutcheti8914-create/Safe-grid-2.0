import os
import zipfile
import io
from pathlib import Path
from fastapi import APIRouter
from fastapi.responses import FileResponse, Response
from backend.config import settings

router = APIRouter(tags=["Download"])

ZIP_FILE_PATH = Path(settings.STORAGE_DIR) / "safegrid-ai-source.zip"

def build_project_zip() -> Path:
    repo_root = Path(__file__).resolve().parent.parent.parent
    zip_dest = ZIP_FILE_PATH.resolve()
    
    # Exclude heavy/generated folders
    exclude_dirs = {".git", ".venv", "node_modules", "dist", "__pycache__", ".pytest_cache"}
    exclude_exts = {".pyc", ".pyo"}
    
    with zipfile.ZipFile(zip_dest, "w", zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(repo_root):
            # Modify dirs in-place to avoid descending into excluded directories
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            
            for file in files:
                if any(file.endswith(ext) for ext in exclude_exts):
                    continue
                file_path = Path(root) / file
                # Do not zip the target zip itself if stored inside repo
                if file_path.resolve() == zip_dest:
                    continue
                arcname = file_path.relative_to(repo_root)
                zipf.write(file_path, arcname)
                
    return zip_dest

@router.get("/api/download-source")
@router.get("/download/safegrid-ai.zip")
def download_source_zip():
    zip_path = build_project_zip()
    return FileResponse(
        path=str(zip_path),
        filename="safegrid-ai-source.zip",
        media_type="application/zip"
    )
