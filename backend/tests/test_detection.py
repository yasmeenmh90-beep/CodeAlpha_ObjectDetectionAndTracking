import pytest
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


def test_parse_classes_cleans_and_limits():
    assert detection.parse_classes(" Pen, rose ,,pen\nSun  Glasses ") == ("pen", "rose", "sun glasses")
    assert detection.parse_classes("") == ()
    import pytest
    with pytest.raises(ValueError):
        detection.parse_classes(",".join(f"o{i}" for i in range(21)))


def test_custom_model_requires_names_and_passes_profile(monkeypatch):
    assert client.post("/api/detect/image", files={"file": ("a.jpg", b"x")}, data={"model": "custom"}).status_code == 422
    assert client.post("/api/detect/image", files={"file": ("a.jpg", b"x")}, data={"model": "nope"}).status_code == 422
    seen = {}
    def fake(data, confidence, clean=False, encode=True, profile="standard", classes=()):
        seen.update(profile=profile, classes=classes)
        return {"objects": [], "count": 0, "latency_ms": 1, "annotated_image": "", "width": 1, "height": 1}
    monkeypatch.setattr(detection, "detect", fake)
    monkeypatch.setattr("app.services.analytics.record_safe", lambda *a, **k: None)
    r = client.post("/api/detect/image", files={"file": ("a.jpg", b"x")}, data={"model": "custom", "classes": "pen, Rose"})
    assert r.status_code == 200 and seen == {"profile": "custom", "classes": ("pen", "rose")}
    client.post("/api/detect/image", files={"file": ("a.jpg", b"x")}, data={"model": "open"})
    assert seen["profile"] == "open" and seen["classes"] == ()


def test_labels_are_lower_case_for_any_model(monkeypatch):
    import types
    class Box:
        def __init__(s):
            s.cls = types.SimpleNamespace(item=lambda: 0)
            s.conf = types.SimpleNamespace(item=lambda: .9)
            s.xyxy = [types.SimpleNamespace(tolist=lambda: [1, 2, 3, 4])]
    class Model:
        def predict(s,*a,**k): return [types.SimpleNamespace(boxes=[Box()],names={0:"Person"})]
    monkeypatch.setattr(detection, "_profile_model", lambda profile, classes=(): Model())
    buffer = io.BytesIO()
    Image.new("RGB", (8, 8)).save(buffer, "JPEG")
    out = detection.detect(buffer.getvalue(), 0.5, True, False)
    assert out["objects"][0]["label"] == "person"


def test_merge_prefers_trained_label_for_same_object():
    standard = [{"label": "toothbrush", "confidence": 0.6, "bbox": [10, 10, 20, 100]},
                {"label": "person", "confidence": 0.9, "bbox": [200, 0, 400, 400]}]
    mine = [{"label": "pen", "confidence": 0.8, "bbox": [11, 9, 21, 98]}]
    merged = detection.merge_objects(standard, mine)
    assert [o["label"] for o in merged] == ["person", "pen"]
    assert merged[1]["source"] == "mine"


def test_mine_profile_reports_missing_model(monkeypatch, tmp_path):
    monkeypatch.setattr(detection.settings, "my_objects_model", str(tmp_path / "missing.pt"))
    monkeypatch.setattr(detection, "_ensure_model", lambda: object())
    monkeypatch.setattr(detection, "_extra", {})
    with pytest.raises(ValueError, match="Trained model not found"):
        detection._profile_model("mine")


def test_api_passes_mine_profile(monkeypatch):
    seen = {}
    def fake(data, confidence, clean=False, encode=True, profile="standard", classes=()):
        seen.update(profile=profile, classes=classes)
        return {"objects": [], "count": 0, "latency_ms": 1, "annotated_image": "", "width": 1, "height": 1}
    monkeypatch.setattr(detection, "detect", fake)
    monkeypatch.setattr("app.services.analytics.record_safe", lambda *a, **k: None)
    r = client.post("/api/detect/image", files={"file": ("a.jpg", b"x")}, data={"model": "mine"})
    assert r.status_code == 200 and seen == {"profile": "mine", "classes": ()}


def test_merge_keeps_confident_coco_class_over_trained_guess():
    standard = [{"label": "cell phone", "confidence": 0.82, "bbox": [50, 50, 120, 200]}]
    mine = [{"label": "book", "confidence": 0.55, "bbox": [52, 48, 121, 198]}]
    assert [o["label"] for o in detection.merge_objects(standard, mine)] == ["cell phone"]


def test_merge_trained_label_wins_when_more_confident():
    standard = [{"label": "cell phone", "confidence": 0.4, "bbox": [50, 50, 120, 200]}]
    mine = [{"label": "airpods", "confidence": 0.9, "bbox": [52, 48, 121, 198]}]
    assert [o["label"] for o in detection.merge_objects(standard, mine)] == ["airpods"]


def test_ignored_trained_labels(monkeypatch):
    monkeypatch.setattr(detection.settings, "my_objects_ignore", " Book, perfume ,")
    assert detection.ignored_labels() == {"book", "perfume"}


def test_label_aliases(monkeypatch):
    monkeypatch.setattr(detection.settings, "label_aliases", "Cell Phone=iPhone, bad, remote = TV remote,=x")
    assert detection.label_aliases() == {"cell phone": "iPhone", "remote": "TV remote"}
