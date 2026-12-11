from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.user import User
from backend.services.auth_service import hash_password, create_jwt_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    token: str
    username: str
    role: str
    display_name: str

@router.post("/login", response_model=LoginResponse)
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter_by(username=creds.username).first()
    if not user or user.hashed_password != hash_password(creds.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password."
        )
    
    token = create_jwt_token(user.username, user.role, user.display_name)
    return LoginResponse(
        token=token,
        username=user.username,
        role=user.role,
        display_name=user.display_name
    )

@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return current_user
