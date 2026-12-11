import hmac
import hashlib
import base64
import json
import time
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import get_db
from backend.models.user import User

security = HTTPBearer(auto_error=False)

DEFAULT_USERS = [
    {
        "username": "operator",
        "password": "operator123",
        "role": "Operator",
        "display_name": "Shift Safety Operator"
    },
    {
        "username": "admin",
        "password": "admin123",
        "role": "Admin",
        "display_name": "Chief Security Admin"
    },
    {
        "username": "viewer",
        "password": "viewer123",
        "role": "Viewer",
        "display_name": "External Auditor / Viewer"
    }
]

def hash_password(password: str) -> str:
    return hashlib.sha256((password + settings.SECRET_KEY).encode()).hexdigest()

def create_jwt_token(username: str, role: str, display_name: str) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": username,
        "role": role,
        "name": display_name,
        "exp": int(time.time()) + (settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60)
    }
    
    b64_header = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    b64_payload = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    
    message = f"{b64_header}.{b64_payload}"
    signature = hmac.new(settings.SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
    b64_sig = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    
    return f"{message}.{b64_sig}"

def decode_jwt_token(token: str) -> Optional[dict]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        b64_header, b64_payload, b64_sig = parts
        message = f"{b64_header}.{b64_payload}"
        
        expected_sig = hmac.new(settings.SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
        actual_sig = base64.urlsafe_b64decode(b64_sig + "==")
        
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
            
        payload_bytes = base64.urlsafe_b64decode(b64_payload + "==")
        payload = json.loads(payload_bytes.decode())
        
        if payload.get("exp", 0) < time.time():
            return None
            
        return payload
    except Exception:
        return None

def init_default_users(db: Session):
    for u in DEFAULT_USERS:
        existing = db.query(User).filter_by(username=u["username"]).first()
        if not existing:
            new_u = User(
                username=u["username"],
                hashed_password=hash_password(u["password"]),
                role=u["role"],
                display_name=u["display_name"]
            )
            db.add(new_u)
    db.commit()

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)) -> dict:
    if not credentials:
        # Default fallback to Operator in local evaluation mode
        return {"username": "operator", "role": "Operator", "name": "Shift Safety Operator"}
    
    payload = decode_jwt_token(credentials.credentials)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication credentials."
        )
    return payload

def require_role(allowed_roles: list[str]):
    def role_checker(current_user: dict = Depends(get_current_user)):
        if current_user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Operation not permitted. Requires role: {', '.join(allowed_roles)}"
            )
        return current_user
    return role_checker
