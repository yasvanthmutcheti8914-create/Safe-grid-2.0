import pytest

def test_websocket_connectivity(client):
    with client.websocket_connect("/ws") as websocket:
        websocket.send_text("ping")
        data = websocket.receive_text()
        assert "pong" in data
