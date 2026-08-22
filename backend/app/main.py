import logging
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from app.core.config import settings
from app.api.auth import router as auth_router
from app.api.profile import router as profile_router
from app.api.dashboard import router as dashboard_router
from app.api.roads import router as roads_router
from app.api.traffic import router as traffic_router
from app.api.navigation import router as navigation_router
from app.api.search import router as search_router
from app.api.milestone3 import router as milestone3_router


# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle manager for database schema creation and user seeding on startup."""
    logger.info("Starting up FastAPI application...")
    try:
        from app.database.init_db import init_db
        init_db()
        logger.info("Database initialization on startup completed successfully.")
        
        # Start AI scheduler
        from app.services.background_scheduler import background_scheduler
        background_scheduler.start()
        logger.info("Background traffic collector/AI service started successfully.")
    except Exception as e:
        logger.error(f"Failed to initialize database on startup: {e}")
    yield
    # Stop AI scheduler on shutdown
    try:
        from app.services.background_scheduler import background_scheduler
        background_scheduler.stop()
        logger.info("Background traffic collector/AI service stopped successfully.")
    except Exception as e:
        logger.error(f"Failed to stop background scheduler: {e}")
    logger.info("Shutting down FastAPI application...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Smart Traffic Prediction & Congestion Management System API - Week 2 (Traffic, Map, Search, Navigation)",
    version="0.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# CORS configuration
origins = [
    "http://localhost:3000",
    "http://localhost:5173", # Vite React app default
    "http://127.0.0.1:5173",
    "http://localhost:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers under /api prefix
app.include_router(auth_router, prefix="/api")
app.include_router(profile_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
app.include_router(roads_router, prefix="/api")
app.include_router(traffic_router, prefix="/api")
app.include_router(navigation_router, prefix="/api")
app.include_router(search_router, prefix="/api")
app.include_router(milestone3_router, prefix="/api")


from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database.database import get_db

@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)) -> JSONResponse:
    """System health check endpoint verifying database connectivity."""
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"degraded ({str(e)})"

    status_code = 200 if db_status == "connected" else 503
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "healthy" if db_status == "connected" else "degraded",
            "database": db_status,
            "service": "TrafficVision AI Backend",
        },
    )

@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    """Root endpoint with basic API information."""
    return {
        "message": "Welcome to TrafficVision AI API",
        "docs": "/docs",
    }
