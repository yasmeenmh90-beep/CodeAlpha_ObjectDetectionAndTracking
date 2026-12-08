"""Lazy, serialized YOLO inference for local image uploads."""
import base64
import io
import logging
import threading
import time
from collections import Counter
from pathlib import Path

from PIL import Image, ImageOps
from app.core.config import settings

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 20_000_000
_lock = threading.Lock()
_model = None
_extra = {}            # profile -> loaded extra model ("open", "custom", "mine")
_custom_classes = ()   # names currently encoded into the custom model
PROFILES = ("standard", "open", "custom", "mine")
MERGE_IOU = 0.5        # a standard box overlapping a "my objects" box this much is the same object
MAX_CLASSES = 20
_counts = Counter()
_device = "cpu"
_status = "idle"  # idle | loading | ready | error
_log = logging.getLogger(__name__)


def snapshot():
    with _lock:
        return {"installed": _model is not None, "device": _device, "status": _status,
                "total_detections": _counts["detections"],
                "processed_frames": _counts["images"]}


def decode_image(data):
    if not data or len(data) > MAX_BYTES:
        raise ValueError("Image must be between 1 byte and 10 MB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValueError("Use JPEG, PNG or WebP.")
            if image.width * image.height > MAX_PIXELS:
                raise ValueError("Image exceeds 20 megapixels.")
            return ImageOps.exif_transpose(image).convert("RGB")
    except (OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Invalid or oversized image.") from exc


def resolve_device(requested, cuda_ok, mps_ok):
    """Pick the inference device: an explicit, available choice wins; otherwise CUDA, then MPS, then CPU."""
    requested = (requested or "auto").strip().lower()
    if requested == "cpu":
        return "cpu"
    if requested.startswith("cuda"):
        return requested if cuda_ok else "cpu"
    if requested == "mps":
        return "mps" if mps_ok else "cpu"
    return "cuda" if cuda_ok else ("mps" if mps_ok else "cpu")


def _ensure_model():
    """Load YOLO once. Caller must hold _lock."""
    global _model, _device, _status
    if _model is None:
        _status = "loading"
        try:
            import torch
            from ultralytics import YOLO
            _device = resolve_device(settings.device, torch.cuda.is_available(),
                                     torch.backends.mps.is_available())
            if settings.device.strip().lower() not in ("auto", _device):
                _log.warning("Requested device %r is unavailable; using %s", settings.device, _device)
            _model = YOLO(settings.model_name)
        except BaseException:
            _status = "error"
            raise
    return _model


def parse_classes(text):
    """Comma/newline separated object names -> unique, trimmed, lower-case tuple (max 20, 40 chars each)."""
    seen = []
    for part in str(text or "").replace("\n", ",").split(","):
        name = " ".join(part.strip().lower().split())[:40]
        if name and name not in seen:
            seen.append(name)
    if len(seen) > MAX_CLASSES:
        raise ValueError(f"Use at most {MAX_CLASSES} object names.")
    return tuple(seen)


def my_objects_path():
    """Resolve the trained model path; relative paths are relative to the backend folder."""
    path = Path(settings.my_objects_model).expanduser()
    return path if path.is_absolute() else Path(__file__).resolve().parents[2] / path


def _profile_model(profile, classes=()):
    """Return the model for a profile. Caller must hold _lock."""
    global _custom_classes
    if profile == "standard":
        return _ensure_model()
    _ensure_model()  # resolves the device and keeps the standard model ready
    if profile == "mine":
        if "mine" not in _extra:
            path = my_objects_path()
            if not path.is_file():
                raise ValueError(f"Trained model not found at {path}. Copy my_objects.pt there (see backend/training/README.md).")
            from ultralytics import YOLO
            _extra["mine"] = YOLO(str(path))
        return _extra["mine"]
    from ultralytics import YOLOE
    if profile == "open":
        if "open" not in _extra:
            _extra["open"] = YOLOE(settings.open_vocab_model)
        return _extra["open"]
    if not classes:
        raise ValueError("Custom mode needs at least one object name.")
    if "custom" not in _extra:
        _extra["custom"] = YOLOE(settings.custom_vocab_model)
    model = _extra["custom"]
    if classes != _custom_classes:
        # Encodes the names with YOLOE's text model; the first call downloads it (~570 MB).
        model.set_classes(list(classes), model.get_text_pe(list(classes)))
        _custom_classes = classes
    return model


def warmup():
    """Load the model and run one blank prediction so the first real frame is not a multi-second stall."""
    global _status
    import numpy as np
    with _lock:
        model = _ensure_model()
        model.predict(np.zeros((640, 640, 3), dtype=np.uint8), device=_device, imgsz=640, verbose=False)
        _status = "ready"


def warmup_safe():
    global _status
    try:
        warmup()
    except Exception:  # missing vision extras or device problems must not stop the API
        _status = "error"
        _log.exception("Model warm-up failed; the model will load on first inference instead")


def label_aliases():
    """LABEL_ALIASES="cell phone=iPhone, remote=TV remote" -> {"cell phone": "iPhone", ...}."""
    pairs = (item.split("=", 1) for item in settings.label_aliases.split(",") if "=" in item)
    return {old.strip().lower(): new.strip() for old, new in pairs if old.strip() and new.strip()}


def _objects(result):
    aliases = label_aliases()
    objects = []
    for box in result.boxes:
        cls = int(box.cls.item())
        label = str(result.names[cls]).lower()  # e.g. Open Images "Person" -> "person" so rules/icons match
        objects.append({"label": aliases.get(label, label),
                        "confidence": round(float(box.conf.item()), 4),
                        "bbox": [round(float(v), 2) for v in box.xyxy[0].tolist()]})
    return objects


def _iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


# COCO labels that are known look-alikes of the trained classes (e.g. the pen is often "toothbrush").
# Only these always give way to the trained label; any other COCO class (cell phone, laptop, person...)
# keeps its box when it is at least as confident as the trained guess.
LOOKALIKES = {"toothbrush", "book", "bottle", "vase", "potted plant", "clock", "remote", "cup",
              "wine glass", "scissors", "knife", "spoon", "fork"}


def ignored_labels():
    """Trained labels dropped in "mine" mode (MY_OBJECTS_IGNORE, comma separated)."""
    return {name.strip().lower() for name in settings.my_objects_ignore.split(",") if name.strip()}


def merge_objects(standard, mine, iou=MERGE_IOU):
    """Standard (COCO) boxes plus trained boxes for the same frame.

    Where boxes overlap (IoU >= iou):
    - a COCO look-alike ("toothbrush" on the pen) is replaced by the trained label ("pen");
    - any other COCO class wins if it is at least as confident, so a phone the trained model
      mistakes for "book" stays "cell phone".
    """
    kept_mine = []
    for m in mine:
        rival = any(_iou(s["bbox"], m["bbox"]) >= iou and s["label"] not in LOOKALIKES
                    and s["confidence"] >= m["confidence"] for s in standard)
        if not rival:
            kept_mine.append(m)
    kept = [o for o in standard if all(_iou(o["bbox"], m["bbox"]) < iou for m in kept_mine)]
    return kept + [dict(m, source="mine") for m in kept_mine]


def _draw(image, objects):
    """Plot merged boxes (BGR array) for profiles that combine two models."""
    import cv2
    import numpy as np
    canvas = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2BGR)
    for o in objects:
        x1, y1, x2, y2 = (int(v) for v in o["bbox"])
        colour = (160, 0, 255) if o.get("source") == "mine" else (255, 160, 0)
        cv2.rectangle(canvas, (x1, y1), (x2, y2), colour, 2)
        cv2.putText(canvas, f'{o["label"]} {o["confidence"]:.2f}', (x1 + 3, max(14, y1 - 5)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, colour, 2)
    return canvas


def detect(data, confidence, clean=False, encode=True, profile="standard", classes=()):
    global _status
    if profile not in PROFILES:
        raise ValueError("Unknown model profile.")
    image = decode_image(data)
    with _lock:
        model = _profile_model(profile, tuple(classes))
        _status = "ready"
        start = time.perf_counter()
        result = model.predict(image, conf=confidence, device=_device,
                                imgsz=640, max_det=300, verbose=False)[0]
        objects = _objects(result)
        if profile == "mine":
            base = _ensure_model().predict(image, conf=confidence, device=_device,
                                           imgsz=640, max_det=300, verbose=False)[0]
            objects = merge_objects(_objects(base), [o for o in objects if o["label"] not in ignored_labels()])
        elapsed = (time.perf_counter() - start) * 1000
        annotated = ""
        if encode:
            import cv2
            frame = (cv2.cvtColor(__import__("numpy").asarray(image), cv2.COLOR_RGB2BGR) if clean
                     else _draw(image, objects) if profile == "mine" else result.plot())
            ok, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
            if not ok:
                raise RuntimeError("Image encoding failed")
            annotated = "data:image/jpeg;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")
        _counts["images"] += 1
        _counts["detections"] += len(objects)
        return {"objects": objects, "count": len(objects),
                "latency_ms": round(elapsed, 1), "device": _device, "profile": profile,
                "width": image.width, "height": image.height, "clean_frame": clean,
                "annotated_image": annotated}
