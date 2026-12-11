from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel, ConfigDict

from backend.database import get_db
from backend.models.camera import Camera

router = APIRouter(prefix="/api/cameras", tags=["Cameras"])

class CameraResponse(BaseModel):
    id: str
    name: str
    location_label: str
    latitude: float
    longitude: float
    status: str
    is_demo: bool

    model_config = ConfigDict(from_attributes=True)

SAMPLE_CAMERAS = [
    {
        "id": "CAM-01",
        "name": "Central Concourse North",
        "location_label": "Station Concourse - Gate 4 (demo data)",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "status": "ONLINE",
        "is_demo": True
    },
    {
        "id": "CAM-02",
        "name": "Transit Platform 2",
        "location_label": "Subway Platform 2 East (demo data)",
        "latitude": 12.9735,
        "longitude": 77.5960,
        "status": "ONLINE",
        "is_demo": True
    },
    {
        "id": "CAM-03",
        "name": "Pedestrian Underpass",
        "location_label": "Terminal Pedestrian Tunnel (demo data)",
        "latitude": 12.9702,
        "longitude": 77.5925,
        "status": "ONLINE",
        "is_demo": True
    },
    {
        "id": "CAM-04",
        "name": "West Gate Escalator",
        "location_label": "Corridor Escalator West (demo data)",
        "latitude": 12.9722,
        "longitude": 77.5910,
        "status": "ONLINE",
        "is_demo": True
    }
]

def init_sample_cameras(db: Session):
    for c in SAMPLE_CAMERAS:
        exists = db.query(Camera).filter_by(id=c["id"]).first()
        if not exists:
            cam = Camera(**c)
            db.add(cam)
    db.commit()

@router.get("", response_model=List[CameraResponse])
def get_cameras(db: Session = Depends(get_db)):
    cams = db.query(Camera).all()
    if not cams:
        init_sample_cameras(db)
        cams = db.query(Camera).all()
    return cams
