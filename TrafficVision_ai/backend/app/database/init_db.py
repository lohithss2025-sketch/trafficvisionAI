import logging
from sqlalchemy.orm import Session
from app.database.database import engine, Base, SessionLocal
from app.models.user import User, UserRole
from app.core.security import get_password_hash
from app.core.config import settings

logger = logging.getLogger(__name__)

def init_db(db: Session = None) -> None:
    """Create tables and seed initial users."""
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    
    # If no db session is provided, create a temporary one
    own_session = False
    if db is None:
        db = SessionLocal()
        own_session = True
        
    try:
        # Seed Admin User
        admin_email = settings.SEED_ADMIN_EMAIL
        admin = db.query(User).filter(User.email == admin_email).first()
        if not admin:
            logger.info(f"Seeding admin user: {admin_email}")
            admin_user = User(
                full_name="System Admin",
                email=admin_email,
                hashed_password=get_password_hash(settings.SEED_ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            logger.info("Admin user seeded successfully.")
        else:
            logger.info("Admin user already exists.")

        # Seed Operator User
        operator_email = settings.SEED_OPERATOR_EMAIL
        operator = db.query(User).filter(User.email == operator_email).first()
        if not operator:
            logger.info(f"Seeding operator user: {operator_email}")
            operator_user = User(
                full_name="Traffic Operator",
                email=operator_email,
                hashed_password=get_password_hash(settings.SEED_OPERATOR_PASSWORD),
                role=UserRole.OPERATOR,
                is_active=True
            )
            db.add(operator_user)
            db.commit()
            logger.info("Operator user seeded successfully.")
        else:
            logger.info("Operator user already exists.")
            
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
        db.rollback()
        raise e
    finally:
        if own_session:
            db.close()

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_db()
