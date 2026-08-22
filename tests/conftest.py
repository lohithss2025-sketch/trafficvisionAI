import pytest
import os
import sys
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure project root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.main import app
from app.database.database import Base, get_db
from app.database.init_db import init_db
from app.utils.jwt_handler import create_access_token

TEST_DATABASE_URL = "sqlite:///./test_trafficvision.db"

engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    """Create fresh database tables and seed test data before running test suite."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        init_db(db)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    if os.path.exists("./test_trafficvision.db"):
        try:
            os.remove("./test_trafficvision.db")
        except Exception:
            pass

@pytest.fixture
def db_session():
    """Fixture providing isolated database session for individual test cases."""
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

@pytest.fixture
def client(db_session):
    """FastAPI TestClient with overridden get_db dependency."""
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

@pytest.fixture
def admin_headers():
    """Authorization headers for seed system admin user."""
    token = create_access_token(data={"sub": "admin@trafficvision.ai", "role": "ADMIN"})
    return {"Authorization": f"Bearer {token}"}

@pytest.fixture
def operator_headers():
    """Authorization headers for seed traffic operator user."""
    token = create_access_token(data={"sub": "operator@trafficvision.ai", "role": "OPERATOR"})
    return {"Authorization": f"Bearer {token}"}
