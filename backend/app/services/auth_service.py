from datetime import timedelta, datetime, timezone
import secrets
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.user import User
from app.schemas.user_schema import UserCreate
from app.schemas.auth_schema import Token
from app.core.security import verify_password, get_password_hash
from app.utils.jwt_handler import create_access_token, create_refresh_token, decode_refresh_token
from app.core.config import settings

def authenticate_user(db: Session, email: str, password: str) -> User:
    """Validate user credentials."""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is deactivated"
        )

    user.last_login = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)
    return user

def register_user(db: Session, user_in: UserCreate) -> User:
    """Register a new user in the system."""
    existing_user = db.query(User).filter(User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists in the system."
        )
    
    hashed_pwd = get_password_hash(user_in.password)
    new_user = User(
        full_name=user_in.full_name,
        email=user_in.email,
        phone=user_in.phone,
        hashed_password=hashed_pwd,
        role=user_in.role,
        is_active=True,
        email_verified=False
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

def create_user_token(user: User) -> Token:
    """Generate access and refresh token response object."""
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email, "role": user.role.value},
        expires_delta=access_token_expires
    )
    refresh_token = create_refresh_token(
        data={"sub": user.email, "role": user.role.value}
    )
    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        role=user.role,
        email=user.email,
        full_name=user.full_name,
        id=user.id,
        phone=user.phone,
        profile_image=user.profile_image,
        is_active=user.is_active,
        last_login=user.last_login,
    )

def refresh_user_token(db: Session, refresh_token: str) -> Token:
    """Refresh the JWT tokens using a valid refresh token."""
    payload = decode_refresh_token(refresh_token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    email = payload.get("sub")
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return create_user_token(user)

def request_password_reset(db: Session, email: str) -> str:
    """Generate a password reset token for an existing user."""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with that email address."
        )

    reset_token = secrets.token_urlsafe(32)
    expiration = datetime.now(timezone.utc) + timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES)
    user.reset_password_token = reset_token
    user.reset_password_expires = expiration
    db.commit()
    db.refresh(user)

    return reset_token

def confirm_password_reset(db: Session, email: str, token: str, new_password: str) -> None:
    """Reset the user's password after validating the reset token."""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with that email address."
        )

    if user.reset_password_token != token or not user.reset_password_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid password reset token."
        )

    if datetime.now(timezone.utc) > user.reset_password_expires:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has expired."
        )

    user.hashed_password = get_password_hash(new_password)
    user.reset_password_token = None
    user.reset_password_expires = None
    db.commit()
