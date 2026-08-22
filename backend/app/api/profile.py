from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.user import User
from app.schemas.user_schema import UserResponse, ProfileUpdate, PasswordChange
from app.core.permissions import get_current_user
from app.services.profile_service import update_user_profile, change_user_password

router = APIRouter(prefix="/profile", tags=["Profile Management"])

@router.get("", response_model=UserResponse)
def read_profile(current_user: User = Depends(get_current_user)):
    """Retrieve details of the authenticated user's profile."""
    return current_user

@router.put("", response_model=UserResponse)
def update_profile(
    profile_in: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update full name, email, and phone of the authenticated user."""
    updated_user = update_user_profile(db, current_user, profile_in)
    return updated_user

@router.put("/change-password", status_code=status.HTTP_200_OK)
def change_password(
    pwd_in: PasswordChange,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Modify the authenticated user's password."""
    change_user_password(db, current_user, pwd_in)
    return {
        "success": True,
        "message": "Password changed successfully",
        "data": None
    }
