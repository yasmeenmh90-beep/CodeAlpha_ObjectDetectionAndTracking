from app.services import benchmark
from app.main import app
from fastapi.testclient import TestClient


def test_summary():
    assert benchmark.summarize([10, 20, 30]) == {
        "mean_ms": 20, "min_ms": 10, "max_ms": 30, "throughput": 50}


def test_benchmark_validation():
    client = TestClient(app)
    response = client.post("/api/benchmark", files={"file": ("x.jpg", b"x")},
                           data={"model": "unknown.pt"})
    assert response.status_code == 422


def test_benchmark_contract(monkeypatch):
    monkeypatch.setattr(benchmark, "run", lambda *args: {"samples_ms": [10]})
    response = TestClient(app).post("/api/benchmark", files={"file": ("x.jpg", b"x")})
    assert response.status_code == 200
    assert response.json()["samples_ms"] == [10]
