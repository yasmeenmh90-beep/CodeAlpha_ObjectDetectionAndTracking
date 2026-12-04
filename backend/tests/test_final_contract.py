from fastapi.testclient import TestClient
from app.main import app
from app.services import analytics


def test_local_host_boundary():
    client = TestClient(app)
    assert client.get("/api/health", headers={"Host": "untrusted.example"}).status_code == 400
    assert client.get("/api/health", headers={"Host": "localhost:8004"}).status_code == 200


def test_report_and_history_contract(tmp_path, monkeypatch):
    monkeypatch.setattr(analytics, "DB", tmp_path / "final.db")
    client = TestClient(app)
    analytics.record("tracking", {"objects": [{"label": "car", "confidence": .8}],
                                 "count": 1, "latency_ms": 12}, "session")
    assert client.get("/api/analytics").json()["observations"] == 1
    assert client.get("/api/analytics/report").json()[0]["session"] == "session"
    assert client.delete("/api/history").status_code == 200
    assert client.get("/api/history").json() == []
    assert client.get("/api/analytics/report").json() == []


def test_unsupported_resolution():
    response = TestClient(app).post("/api/benchmark", files={"file": ("x.jpg", b"x")},
                                    data={"resolution": "123"})
    assert response.status_code == 422
