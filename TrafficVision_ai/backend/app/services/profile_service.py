from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.schemas.user_schema import ProfileUpdate, PasswordChange
from app.core.security import verify_password, get_password_hash

def update_user_profile(db: Session, user: User, profile_in: ProfileUpdate) -> User:
    """Update profile details of a user."""
    # Check if email is being changed and if new email is already in use by someone else
    if profile_in.email != user.email:
        email_exists = db.query(User).filter(User.email == profile_in.email).first()
        if email_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already in use by another account."
            )
            
    user.full_name = profile_in.full_name
    user.email = profile_in.email
    user.phone = profile_in.phone
    db.commit()
    db.refresh(user)
    return user

def change_user_password(db: Session, user: User, pwd_in: PasswordChange) -> None:
    """Change the user's password after verifying the old one."""
    if not verify_password(pwd_in.old_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect old password"
        )
        
    user.hashed_password = get_password_hash(pwd_in.new_password)
    db.commit()
