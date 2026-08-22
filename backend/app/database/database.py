import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app.core.config import settings

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

Base = declarative_base()

# Attempt to connect to PostgreSQL. If it fails, fall back to SQLite for local development ease.
engine = None
SessionLocal = None

try:
    # Try PostgreSQL first
    db_url = settings.DATABASE_URL
    # For SQLAlchemy, ensure standard postgresql:// vs postgresql+psycopg2:// usage
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)
        
    logger.info(f"Connecting to database: {db_url.split('@')[-1] if '@' in db_url else db_url}")
    
    # We can add a short connection timeout so that it doesn't hang forever if Postgres is down
    connect_args = {}
    if db_url.startswith("postgresql"):
        connect_args = {"connect_timeout": 5}
    elif db_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False, "timeout": 30}
        
    engine = create_engine(db_url, connect_args=connect_args)
    # Check connection
    with engine.connect() as conn:
        logger.info("Database connection established successfully.")
except Exception as e:
    logger.warning(f"Failed to connect to primary database ({e}). Falling back to SQLite local database.")
    # Fallback to local SQLite
    sqlite_url = settings.SQLITE_FALLBACK_URL
    engine = create_engine(sqlite_url, connect_args={"check_same_thread": False, "timeout": 30})
    logger.info(f"Fallback SQLite database initialized: {sqlite_url}")

# Create SessionLocal factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """Dependency for acquiring database session per request."""
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()
