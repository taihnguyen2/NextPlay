"""
Shared pytest setup for NextPlay (boilerplate - you don't need to change this).

What it does:
- Points tests at a SEPARATE Postgres database called `nextplay_test`, built from
  your real DATABASE_URL with only the database name swapped. Your real data is
  never touched.
- Rebuilds every table fresh before each test, so tests can't affect each other.
- Swaps FastAPI's `get_db` dependency for the test database (dependency override).
- Gives you a `client` (FastAPI TestClient) to call your real endpoints, and an
  `auth_headers` helper for tests that need a logged-in user.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app

TEST_DATABASE_URL = make_url(settings.database_url).set(database="nextplay_test")

# Safety check: never run drop_all against anything that isn't the test database.
assert TEST_DATABASE_URL.database.endswith("_test"), "Tests must use a *_test database"

engine = create_engine(TEST_DATABASE_URL)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture()
def db_session():
    """A clean database session for each test."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session):
    """A TestClient whose requests use the test database."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def auth_headers(client):
    """Signs up and logs in a test user; returns headers with their JWT."""
    creds = {"email": "tester@example.com", "password": "testpass123"}
    client.post("/signup", json=creds)
    token = client.post("/login", json=creds).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
