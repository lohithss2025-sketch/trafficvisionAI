import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from app.core.config import settings
from app.api.auth import router as auth_router
from app.api.profile import router as profile_router
from app.api.dashboard import router as dashboard_router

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
    except Exception as e:
        logger.error(f"Failed to initialize database on startup: {e}")
    yield
    logger.info("Shutting down FastAPI application...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Smart Traffic Prediction & Congestion Management System API - Week 1 (Auth & User Management)",
    version="0.1.0",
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

@app.get("/health", tags=["Health"])
def health_check() -> JSONResponse:
    """Simple health check endpoint for service availability."""
    return JSONResponse(
        status_code=200,
        content={
            "status": "ok",
            "service": "TrafficVision AI Backend",
            "message": "Backend is running",
        },
    )

@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    """Root endpoint with basic API information."""
    return {
        "message": "Welcome to TrafficVision AI API",
        "docs": "/docs",
    }
