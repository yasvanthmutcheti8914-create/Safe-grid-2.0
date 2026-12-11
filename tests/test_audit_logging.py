import pytest

def test_audit_logs_recorded_for_actions(client):
    # Perform an action: create a demo event
    demo_resp = client.post("/api/incidents/demo-event", json={
        "event_category": "VISIBLE_DISTRESS_RESPONSE",
        "camera_id": "CAM-01",
        "location": "Platform",
        "latitude": 12.97,
        "longitude": 77.59,
        "start_seconds": 1.0,
        "end_seconds": 4.0,
        "description": "Distress test",
        "confidence": 0.8,
        "uncertainty_notes": "None",
        "recommended_review_priority": "medium"
    })
    incident_id = demo_resp.json()["id"]

    # Verify incident
    client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "VERIFY",
        "reason_or_notes": "Verified by operator"
    })

    # Fetch audit logs
    audit_resp = client.get("/api/audit-logs")
    assert audit_resp.status_code == 200
    logs = audit_resp.json()
    assert len(logs) >= 2
    
    actions = [log["action"] for log in logs]
    assert any("MANUAL_DEMO_EVENT_TRIGGERED" in a for a in actions)
    assert any("INCIDENT_ACTION_VERIFY" in a for a in actions)
