import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db
from app.core.security import get_password_hash
from app.models.user import User

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_temp.db"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    db.query(User).delete()
    
    admin = User(
        name="Test Admin",
        email="testadmin@test.com",
        hashed_password=get_password_hash("password123"),
        role="Admin"
    )
    db.add(admin)
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)

client = TestClient(app)

def test_auth_login():
    response = client.post("/api/auth/login", json={"email": "testadmin@test.com", "password": "password123"})
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "Admin"

def test_ai_analysis_heuristic():
    response = client.post("/api/ai/analyze", json={
        "title": "Double charge on credit card invoice",
        "description": "I was charged twice $99 on my monthly billing receipt."
    })
    assert response.status_code == 200
    data = response.json()
    assert data["category"] == "Billing"
    assert "summary" in data
