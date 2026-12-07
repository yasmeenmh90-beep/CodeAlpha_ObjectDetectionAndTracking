"""Lazy, serialized YOLO inference for local image uploads."""
import base64
import io
import logging
import threading
import time
from collections import Counter

from PIL import Image, ImageOps
from app.core.config import settings

MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 20_000_000
_lock = threading.Lock()
_model = None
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


def detect(data, confidence, clean=False, encode=True):
    global _status
    image = decode_image(data)
    with _lock:
        model = _ensure_model()
        _status = "ready"
        start = time.perf_counter()
        result = model.predict(image, conf=confidence, device=_device,
                                imgsz=640, max_det=300, verbose=False)[0]
        elapsed = (time.perf_counter() - start) * 1000
        objects = []
        for box in result.boxes:
            cls = int(box.cls.item())
            objects.append({"label": result.names[cls],
                            "confidence": round(float(box.conf.item()), 4),
                            "bbox": [round(float(v), 2) for v in box.xyxy[0].tolist()]})
        annotated = ""
        if encode:
            import cv2
            ok, encoded = cv2.imencode(".jpg", (cv2.cvtColor(__import__("numpy").asarray(image), cv2.COLOR_RGB2BGR) if clean else result.plot()), [cv2.IMWRITE_JPEG_QUALITY, 85])
            if not ok:
                raise RuntimeError("Image encoding failed")
            annotated = "data:image/jpeg;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")
        _counts["images"] += 1
        _counts["detections"] += len(objects)
        return {"objects": objects, "count": len(objects),
                "latency_ms": round(elapsed, 1), "device": _device,
                "width": image.width, "height": image.height, "clean_frame": clean,
                "annotated_image": annotated}
