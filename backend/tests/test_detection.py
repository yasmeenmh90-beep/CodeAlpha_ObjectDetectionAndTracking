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


def test_resolve_device_prefers_available_explicit_choice():
    from app.services.detection import resolve_device
    assert resolve_device("auto", True, True) == "cuda"
    assert resolve_device("auto", False, True) == "mps"
    assert resolve_device("auto", False, False) == "cpu"
    assert resolve_device("cpu", True, True) == "cpu"          # CPU can be forced on a Mac or GPU box
    assert resolve_device("mps", False, False) == "cpu"        # unavailable choice falls back safely
    assert resolve_device(" MPS ", False, True) == "mps"
    assert resolve_device("cuda:1", True, False) == "cuda:1"


def test_dashboard_reports_loading_engine(monkeypatch):
    monkeypatch.setattr(detection, "snapshot", lambda: {"installed": False, "device": "cpu", "status": "loading", "total_detections": 0, "processed_frames": 0})
    assert client.get("/api/dashboard").json()["engine_status"] == "loading"
    monkeypatch.setattr(detection, "snapshot", lambda: {"installed": True, "device": "mps", "status": "ready", "total_detections": 0, "processed_frames": 0})
    body = client.get("/api/dashboard").json()
    assert body["engine_status"] == "ready" and body["device"] == "mps"
