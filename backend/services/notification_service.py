import json
import logging
from typing import List, Dict, Any
from fastapi import WebSocket

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket client connected. Total clients: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
            logger.info(f"WebSocket client disconnected. Remaining clients: {len(self.active_connections)}")

    async def broadcast(self, message: Dict[str, Any]):
        dead_connections = []
        for connection in self.active_connections:
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                dead_connections.append(connection)
        for dead in dead_connections:
            self.disconnect(dead)

    async def notify_new_incident(self, incident: Dict[str, Any]):
        await self.broadcast({
            "type": "NEW_INCIDENT",
            "data": incident,
            "notice": "AI-generated observation, may be wrong. Requires human review."
        })

    async def notify_incident_updated(self, incident_id: str, status: str, action: str):
        await self.broadcast({
            "type": "INCIDENT_STATUS_CHANGE",
            "data": {
                "incident_id": incident_id,
                "status": status,
                "action": action
            }
        })

    async def notify_simulated_alarm(self, incident_id: str, location: str, approved_by: str):
        await self.broadcast({
            "type": "SIMULATED_ALARM",
            "data": {
                "incident_id": incident_id,
                "location": location,
                "approved_by": approved_by,
                "banner_text": "SIMULATED ALARM DISPATCHED (No emergency service or physical hardware is connected)"
            },
            "disclaimer": "SIMULATED, no real alarm or emergency service is connected."
        })

    async def notify_analysis_progress(self, video_id: str, status: str, progress: int, message: str = ""):
        await self.broadcast({
            "type": "ANALYSIS_PROGRESS",
            "data": {
                "video_id": video_id,
                "status": status,
                "progress": progress,
                "message": message
            }
        })

notification_manager = ConnectionManager()
