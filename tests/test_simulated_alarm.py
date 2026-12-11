import pytest

def test_alarm_rejected_if_not_verified(client):
    # Create an incident in PENDING_REVIEW status
    demo_resp = client.post("/api/incidents/demo-event", json={
        "event_category": "UNWANTED_PHYSICAL_CONTACT",
        "camera_id": "CAM-01",
        "location": "Concourse",
        "latitude": 12.97,
        "longitude": 77.59,
        "start_seconds": 1.0,
        "end_seconds": 5.0,
        "description": "Alarm test scenario",
        "confidence": 0.9,
        "uncertainty_notes": "None",
        "recommended_review_priority": "high"
    })
    incident_id = demo_resp.json()["id"]

    # Try approving simulated alarm while PENDING_REVIEW -> MUST FAIL WITH 400
    alarm_resp = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "APPROVE_ALARM",
        "reason_or_notes": "Operator triggering alarm prematurely"
    })
    assert alarm_resp.status_code == 400
    assert "cannot be approved unless the incident is in VERIFIED status" in alarm_resp.json()["detail"]

def test_alarm_approved_after_verification(client):
    demo_resp = client.post("/api/incidents/demo-event", json={
        "event_category": "PHYSICAL_ALTERCATION",
        "camera_id": "CAM-01",
        "location": "Concourse",
        "latitude": 12.97,
        "longitude": 77.59,
        "start_seconds": 1.0,
        "end_seconds": 5.0,
        "description": "Alarm test scenario 2",
        "confidence": 0.95,
        "uncertainty_notes": "None",
        "recommended_review_priority": "high"
    })
    incident_id = demo_resp.json()["id"]

    # 1. First VERIFY the incident
    verify_resp = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "VERIFY",
        "reason_or_notes": "Human reviewer confirms physical altercation."
    })
    assert verify_resp.status_code == 200
    assert verify_resp.json()["status"] == "VERIFIED"

    # 2. Now approve simulated alarm -> MUST SUCCEED
    alarm_resp = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "APPROVE_ALARM",
        "reason_or_notes": "Authorizing local station simulation alert."
    })
    assert alarm_resp.status_code == 200
    data = alarm_resp.json()
    assert data["alarm_approved"] is True
    assert data["alarm_approved_at"] is not None
