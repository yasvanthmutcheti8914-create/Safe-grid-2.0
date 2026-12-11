import pytest
from backend.services.incident_service import incident_service
from backend.schemas.gemini import FlaggedEvent

def test_incident_deduplication():
    # Two overlapping events with same category
    e1 = FlaggedEvent(
        start_seconds=10.0,
        end_seconds=16.0,
        category="BLOCKING_OR_FOLLOWING",
        observable_description="Person A blocks corridor.",
        confidence=0.8,
        uncertainty_notes="Partial view",
        recommended_review_priority="medium"
    )
    e2 = FlaggedEvent(
        start_seconds=15.0,  # Overlaps with e1
        end_seconds=22.0,
        category="BLOCKING_OR_FOLLOWING",
        observable_description="Person A continues blocking exit.",
        confidence=0.85,
        uncertainty_notes="Slight shadow",
        recommended_review_priority="high"
    )
    # Different event non-overlapping
    e3 = FlaggedEvent(
        start_seconds=30.0,
        end_seconds=35.0,
        category="PHYSICAL_ALTERCATION",
        observable_description="Shoving observed.",
        confidence=0.9,
        uncertainty_notes="Clear view",
        recommended_review_priority="high"
    )

    merged = incident_service.deduplicate_events([e1, e2, e3])
    assert len(merged) == 2
    assert merged[0].category == "BLOCKING_OR_FOLLOWING"
    assert merged[0].start_seconds == 10.0
    assert merged[0].end_seconds == 22.0
    assert merged[0].recommended_review_priority == "high"
    assert merged[1].category == "PHYSICAL_ALTERCATION"

def test_manual_demo_event_creation(client):
    response = client.post("/api/incidents/demo-event", json={
        "event_category": "UNWANTED_PHYSICAL_CONTACT",
        "camera_id": "CAM-DEMO-99",
        "location": "Platform 1 East",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "start_seconds": 4.0,
        "end_seconds": 10.0,
        "description": "Simulation drill scenario",
        "confidence": 0.88,
        "uncertainty_notes": "Test synthetic event",
        "recommended_review_priority": "high"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "MANUAL_DEMO_EVENT"
    assert "DEMO TEST EVENT" in data["registered_camera_location"]
    assert "DEMO TEST EVENT" in data["description"]
    assert data["status"] == "PENDING_REVIEW"

def test_incident_review_transitions(client):
    # Create demo event first
    demo_resp = client.post("/api/incidents/demo-event", json={
        "event_category": "BLOCKING_OR_FOLLOWING",
        "camera_id": "CAM-01",
        "location": "Lobby",
        "latitude": 12.97,
        "longitude": 77.59,
        "start_seconds": 2.0,
        "end_seconds": 6.0,
        "description": "Test obstruction",
        "confidence": 0.8,
        "uncertainty_notes": "Test",
        "recommended_review_priority": "medium"
    })
    incident_id = demo_resp.json()["id"]

    # 1. Dismiss without reason must fail
    bad_dismiss = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "DISMISS",
        "reason_or_notes": ""
    })
    assert bad_dismiss.status_code == 400

    # 2. Dismiss with valid reason
    good_dismiss = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "DISMISS",
        "reason_or_notes": "Identified as benign consensual interaction upon human review."
    })
    assert good_dismiss.status_code == 200
    assert good_dismiss.json()["status"] == "DISMISSED"

    # 3. Transition to VERIFIED
    verify_resp = client.post(f"/api/incidents/{incident_id}/review", json={
        "action": "VERIFY",
        "reason_or_notes": "Confirmed non-consensual contact observable."
    })
    assert verify_resp.status_code == 200
    assert verify_resp.json()["status"] == "VERIFIED"
