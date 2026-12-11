from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.incident import Incident
from backend.models.video import Video
from backend.schemas.incident import (
    IncidentResponse,
    IncidentReviewAction,
    ManualDemoEventCreate
)
from backend.services.incident_service import incident_service
from backend.services.notification_service import notification_manager
from backend.services.auth_service import get_current_user, require_role

router = APIRouter(prefix="/api/incidents", tags=["Incidents"])

@router.get("", response_model=List[IncidentResponse])
def list_incidents(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    video_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Incident)
    if status:
        query = query.filter(Incident.status == status)
    if category:
        query = query.filter(Incident.event_category == category)
    if priority:
        query = query.filter(Incident.recommended_review_priority == priority)
    if source:
        query = query.filter(Incident.source == source)
    if video_id:
        query = query.filter(Incident.video_id == video_id)
        
    return query.order_by(Incident.created_at.desc()).all()

@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter_by(id=incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")
    return incident

@router.post("/{incident_id}/review", response_model=IncidentResponse)
async def review_incident(
    incident_id: str,
    action_payload: IncidentReviewAction,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_role(["Operator", "Admin"]))
):
    incident = db.query(Incident).filter_by(id=incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    updated_incident = incident_service.process_review_action(
        db=db,
        incident=incident,
        action_payload=action_payload,
        user_id=current_user.get("username", "operator"),
        user_role=current_user.get("role", "Operator")
    )

    # Broadcast notification
    if action_payload.action == "APPROVE_ALARM":
        await notification_manager.notify_simulated_alarm(
            incident_id=incident.id,
            location=incident.registered_camera_location,
            approved_by=current_user.get("username", "operator")
        )
    else:
        await notification_manager.notify_incident_updated(
            incident_id=incident.id,
            status=incident.status,
            action=action_payload.action
        )

    return updated_incident

@router.post("/demo-event", response_model=IncidentResponse)
async def create_demo_event(
    payload: ManualDemoEventCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_role(["Operator", "Admin"]))
):
    demo_incident = incident_service.create_manual_demo_event(
        db=db,
        payload=payload,
        user_id=current_user.get("username", "operator-demo")
    )

    await notification_manager.notify_new_incident({
        "id": demo_incident.id,
        "event_category": demo_incident.event_category,
        "confidence": demo_incident.confidence,
        "camera_id": demo_incident.camera_id,
        "status": demo_incident.status,
        "description": demo_incident.description,
        "priority": demo_incident.recommended_review_priority,
        "source": "MANUAL_DEMO_EVENT"
    })

    return demo_incident

@router.get("/{incident_id}/report", response_class=HTMLResponse)
def export_incident_report(incident_id: str, db: Session = Depends(get_db)):
    incident = db.query(Incident).filter_by(id=incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    video = db.query(Video).filter_by(id=incident.video_id).first() if incident.video_id else None

    # Produce clean printable official report with disclaimers
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SafeGrid AI - Incident Report #{incident.id[:8]}</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #0B1712; color: #ECFDF5; padding: 40px; margin: 0; }}
    .container {{ max-width: 800px; margin: 0 auto; background: #12241C; border: 1px solid #1F3A2E; border-radius: 8px; padding: 32px; box-shadow: 0 4px 16px rgba(0,0,0,0.5); }}
    .badge {{ display: inline-block; padding: 4px 12px; border-radius: 9999px; font-weight: bold; font-size: 12px; text-transform: uppercase; background: #1F3A2E; color: #34D399; }}
    .badge-demo {{ background: #78350F; color: #FDE68A; }}
    .badge-alert {{ background: #7F1D1D; color: #FCA5A5; }}
    h1 {{ color: #34D399; margin-top: 0; font-size: 24px; border-bottom: 1px solid #1F3A2E; padding-bottom: 16px; }}
    .meta-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 24px 0; }}
    .meta-box {{ background: #0B1712; padding: 12px; border-radius: 6px; border: 1px solid #1F3A2E; }}
    .label {{ font-size: 11px; text-transform: uppercase; color: #9CA3AF; margin-bottom: 4px; }}
    .value {{ font-size: 15px; font-weight: 600; color: #F3F4F6; }}
    .disclaimer-box {{ background: #064E3B; border-left: 4px solid #34D399; padding: 14px; margin: 24px 0; border-radius: 4px; font-size: 13px; line-height: 1.5; }}
    .alarm-box {{ background: #450A0A; border: 1px solid #991B1B; padding: 12px; border-radius: 6px; color: #FCA5A5; font-size: 13px; margin: 16px 0; }}
    .button-bar {{ margin-top: 24px; text-align: right; }}
    .btn {{ background: #34D399; color: #064E3B; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; }}
    @media print {{ body {{ background: #FFFFFF; color: #000000; }} .container {{ border: none; box-shadow: none; background: #FFFFFF; }} .meta-box {{ background: #F9FAFB; border: 1px solid #E5E7EB; }} .btn {{ display: none; }} }}
  </style>
</head>
<body>
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h1>SafeGrid AI &bull; Incident Report</h1>
      <span class="badge {'badge-demo' if incident.source == 'MANUAL_DEMO_EVENT' else ''}">
        {'DEMO TEST EVENT' if incident.source == 'MANUAL_DEMO_EVENT' else incident.status}
      </span>
    </div>

    <div class="disclaimer-box">
      <strong>MANDATORY HUMAN-IN-THE-LOOP NOTICE:</strong><br>
      AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.<br>
      <em>AI-generated observation, may be wrong. Requires human review.</em>
    </div>

    <div class="meta-grid">
      <div class="meta-box"><div class="label">Incident ID</div><div class="value">{incident.id}</div></div>
      <div class="meta-box"><div class="label">Event Category</div><div class="value">{incident.event_category}</div></div>
      <div class="meta-box"><div class="label">Camera Station</div><div class="value">{incident.camera_id} - {incident.registered_camera_location}</div></div>
      <div class="meta-box"><div class="label">Confidence Score</div><div class="value">{int(incident.confidence * 100)}% (Visual Clarity)</div></div>
      <div class="meta-box"><div class="label">Video Timestamp Range</div><div class="value">{incident.start_seconds:.1f}s to {incident.end_seconds:.1f}s</div></div>
      <div class="meta-box"><div class="label">Review Status</div><div class="value">{incident.status}</div></div>
    </div>

    <h3>Observable Description</h3>
    <p style="background: #0B1712; padding: 14px; border-radius: 6px; border: 1px solid #1F3A2E; line-height: 1.6;">
      {incident.description}
    </p>

    <h3>AI Uncertainty Notes & Limitations</h3>
    <p style="background: #0B1712; padding: 14px; border-radius: 6px; border: 1px solid #1F3A2E; line-height: 1.6; color: #D1D5DB;">
      {incident.uncertainty_notes}
    </p>

    {f'''<div class="alarm-box">
      <strong>SIMULATED ALARM LOG:</strong> Approved by {incident.alarm_approved_by} at {incident.alarm_approved_at}.<br>
      <em>SIMULATED: No real alarm, sirens, or emergency service are connected to this demonstration instance.</em>
    </div>''' if incident.alarm_approved else ''}

    <div class="button-bar">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>"""

    return HTMLResponse(content=html_content)
