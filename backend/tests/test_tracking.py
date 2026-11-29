from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_session_lifecycle():
    response = client.post("/api/tracking/sessions?algorithm=bytetrack")
    assert response.status_code == 200
    key = response.json()["session_id"]
    assert client.delete(f"/api/tracking/sessions/{key}").status_code == 200


def test_invalid_algorithm():
    assert client.post("/api/tracking/sessions?algorithm=unknown").status_code == 422
