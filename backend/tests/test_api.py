from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_dashboard_starts_empty():
    metrics = client.get("/api/dashboard").json()
    assert metrics["engine_status"] == "not_initialized"
    assert metrics["total_detections"] == 0

def test_system_metrics():
    response = client.get("/api/system")
    assert response.status_code == 200
    data = response.json()
    assert 0 <= data["cpu_percent"] <= 100
    assert 0 <= data["memory_percent"] <= 100
    assert isinstance(data["acceleration"], str) and data["acceleration"]
    assert "Not initialized" not in data["acceleration"]

def test_models_not_loaded():
    response = client.get("/api/models")
    assert response.status_code == 200
    assert response.json()["installed"] is False

def test_unknown_endpoint():
    assert client.get("/api/missing").status_code == 404
