def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    
    assert data["status"] == "ok"
    assert data["backend"] == "online"
    assert data["database"] == "connected"
    assert "gemini_configured" in data
    assert data["gemini_model"] == "gemini-2.5-flash"
    assert data["storage"] == "ready"
    assert "sample video" in data["camera_mode"].lower()
    
    # Core honesty notices & limitations
    assert "AI flags possible incidents" in data["limitations_notice"]
    assert "Requires human review" in data["evidence_disclaimer"]
    assert "SIMULATED" in data["alarm_notice"]

def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["app"] == "SafeGrid AI"
    assert data["health_check"] == "/api/health"
    assert "notice" in data
