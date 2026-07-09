import os
import sys
import logging

# Ensure backend directory is in python search path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app.database.database import SessionLocal, Base, engine
from backend.app.models.user import User, UserRole
from backend.app.core.security import verify_password
from backend.app.utils.jwt_handler import create_access_token, decode_access_token
from backend.app.services.auth_service import authenticate_user

# Setup simple logger
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("TestDB")

def test_system():
    logger.info("Starting TrafficVision AI Backend Validation Tests...")
    
    # 1. Test database table creation and seeding
    try:
        logger.info("Initializing database schema...")
        Base.metadata.create_all(bind=engine)
        logger.info("Schema created successfully.")
    except Exception as e:
        logger.error(f"Error creating schema: {e}")
        return False
        
    db = SessionLocal()
    try:
        # Check if users already exist or need seeding
        from backend.app.database.init_db import init_db
        init_db(db)
        
        # Query admin and operator
        admin = db.query(User).filter(User.role == UserRole.ADMIN).first()
        operator = db.query(User).filter(User.role == UserRole.OPERATOR).first()
        
        if admin and operator:
            logger.info("SUCCESS: Admin and Operator records present in the database.")
            logger.info(f"Admin: {admin.full_name} <{admin.email}> [Active: {admin.is_active}]")
            logger.info(f"Operator: {operator.full_name} <{operator.email}> [Active: {operator.is_active}]")
        else:
            logger.error("FAILURE: Admin or Operator records missing after seeding.")
            return False
            
        # 2. Test Password Hashing Verification
        logger.info("Testing password verification logic...")
        # Check Admin password
        assert verify_password("admin123", admin.hashed_password), "Admin password verification failed"
        # Check Operator password
        assert verify_password("operator123", operator.hashed_password), "Operator password verification failed"
        logger.info("SUCCESS: Password verification checks passed.")
        
        # 3. Test Service Authenticator
        logger.info("Testing auth_service.authenticate_user...")
        auth_admin = authenticate_user(db, admin.email, "admin123")
        assert auth_admin.id == admin.id, "Authenticated user ID mismatch"
        logger.info("SUCCESS: authenticate_user function authenticated Admin successfully.")
        
        # 4. Test Token creation and parsing
        logger.info("Testing JWT Token encoding and decoding...")
        test_payload = {"sub": admin.email, "role": admin.role.value}
        token = create_access_token(test_payload)
        logger.info(f"Generated access token: {token[:20]}...")
        
        decoded = decode_access_token(token)
        assert decoded is not None, "Token decoding failed (returned None)"
        assert decoded["sub"] == admin.email, f"Decoded subject mismatch: {decoded['sub']} vs {admin.email}"
        assert decoded["role"] == admin.role.value, f"Decoded role mismatch: {decoded['role']} vs {admin.role.value}"
        logger.info("SUCCESS: JWT Token encoded and decoded correctly.")
        
        logger.info("\nALL BACKEND CORE VERIFICATION TESTS PASSED SUCCESSFULLY!")
        return True
    except Exception as e:
        logger.error(f"Test validation error: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    success = test_system()
    sys.exit(0 if success else 1)
