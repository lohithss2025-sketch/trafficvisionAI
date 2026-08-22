from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.database import get_db
from app.schemas.auth_schema import (
    LoginRequest,
    Token,
    RefreshTokenRequest,
    PasswordResetRequest,
    PasswordResetConfirm,
)
from app.schemas.user_schema import UserCreate, UserResponse
from app.services.auth_service import (
    authenticate_user,
    register_user,
    create_user_token,
    refresh_user_token,
    request_password_reset,
    confirm_password_reset,
)
from app.core.permissions import get_current_user, get_optional_current_user, RoleChecker
from app.models.user import User, UserRole

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", status_code=status.HTTP_200_OK)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user with email and password and return JWT tokens."""
    user = authenticate_user(db, email=login_data.email, password=login_data.password)
    token_data = create_user_token(user)
    return {
        "success": True,
        "message": "Login successful",
        "data": {
            "access_token": token_data.access_token,
            "refresh_token": token_data.refresh_token,
            "token_type": token_data.token_type,
            "user": {
                "id": token_data.id,
                "full_name": token_data.full_name,
                "email": token_data.email,
                "role": token_data.role.value if hasattr(token_data.role, 'value') else token_data.role,
                "phone": token_data.phone,
                "profile_image": token_data.profile_image,
                "is_active": token_data.is_active,
                "last_login": token_data.last_login.isoformat() if token_data.last_login else None,
            }
        }
    }

@router.post("/refresh", status_code=status.HTTP_200_OK)
def refresh_token(request_data: RefreshTokenRequest, db: Session = Depends(get_db)):
    """Refresh access and refresh tokens using a valid refresh token."""
    token_data = refresh_user_token(db, request_data.refresh_token)
    return {
        "success": True,
        "message": "Token refreshed successfully",
        "data": {
            "access_token": token_data.access_token,
            "refresh_token": token_data.refresh_token,
            "token_type": token_data.token_type,
            "user": {
                "id": token_data.id,
                "full_name": token_data.full_name,
                "email": token_data.email,
                "role": token_data.role.value if hasattr(token_data.role, 'value') else token_data.role,
                "phone": token_data.phone,
                "profile_image": token_data.profile_image,
                "is_active": token_data.is_active,
                "last_login": token_data.last_login.isoformat() if token_data.last_login else None,
            }
        }
    }

@router.post("/logout", status_code=status.HTTP_200_OK)
def logout(current_user: Optional[User] = Depends(get_optional_current_user)):
    """Logout endpoint preserves stateless JWT behavior while offering client-side cleanup."""
    return {
        "success": True,
        "message": "Successfully logged out",
        "data": None
    }

@router.post("/forgot-password", status_code=status.HTTP_200_OK)
def forgot_password(request_data: PasswordResetRequest, db: Session = Depends(get_db)):
    """Initiate password reset and generate a one-time token."""
    reset_token = request_password_reset(db, request_data.email)
    return {
        "success": True,
        "message": "Password reset link generated. Use the token to reset your password.",
        "data": {
            "reset_token": reset_token,
        }
    }

@router.post("/reset-password", status_code=status.HTTP_200_OK)
def reset_password(request_data: PasswordResetConfirm, db: Session = Depends(get_db)):
    """Reset user password using a valid reset token."""
    confirm_password_reset(db, request_data.email, request_data.token, request_data.new_password)
    return {
        "success": True,
        "message": "Password has been updated successfully.",
        "data": None
    }

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(
    user_in: UserCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    """Register a new operator or admin account."""
    if user_in.role == UserRole.ADMIN and (current_user is None or current_user.role != UserRole.ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only an admin user may create admin accounts."
        )

    user = register_user(db, user_in)
    return user

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Get profile of the currently logged-in user."""
    return current_user

# --- Admin User Management Endpoints ---

@router.get("/users", response_model=List[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    admin_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """List all registered users. Admin only."""
    return db.query(User).order_by(User.id).all()

@router.put("/users/{user_id}/role", response_model=UserResponse)
def change_user_role(
    user_id: int,
    role: UserRole,
    db: Session = Depends(get_db),
    admin_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Change a user's role. Admin only."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Prevent changing own role
    if user.id == admin_user.id:
         raise HTTPException(status_code=400, detail="Cannot modify your own role")
         
    user.role = role
    db.commit()
    db.refresh(user)
    return user

@router.put("/users/{user_id}/toggle-active", response_model=UserResponse)
def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    admin_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    """Deactivate or activate a user account. Admin only."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if user.id == admin_user.id:
         raise HTTPException(status_code=400, detail="Cannot deactivate your own account")
         
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return user
