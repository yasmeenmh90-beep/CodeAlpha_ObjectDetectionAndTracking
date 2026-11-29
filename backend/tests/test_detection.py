import io
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app
from app.services import detection

client = TestClient(app)


def test_invalid_image():
    response = client.post("/api/detect/image", files={"file": ("bad.jpg", b"bad")})
    assert response.status_code == 400


def test_confidence_validation():
    response = client.post("/api/detect/image", files={"file": ("a.jpg", b"x")},
                           data={"confidence": "2"})
    assert response.status_code == 422


def test_image_decode():
    buffer = io.BytesIO()
    Image.new("RGB", (12, 8)).save(buffer, format="PNG")
    assert detection.decode_image(buffer.getvalue()).size == (12, 8)


def test_inference_contract(monkeypatch):
    monkeypatch.setattr('app.services.analytics.record', lambda mode, result: None)
    monkeypatch.setattr(detection, "detect", lambda data, confidence: {
        "objects": [], "count": 0, "latency_ms": 1, "device": "cpu",
        "annotated_image": "data:image/jpeg;base64,AA=="})
    response = client.post("/api/detect/image", files={"file": ("a.jpg", b"x")})
    assert response.status_code == 200
    assert response.json()["count"] == 0
