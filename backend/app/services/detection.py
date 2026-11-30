"""Lazy, serialized YOLO inference for local image uploads."""
import base64
import io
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


def snapshot():
    with _lock:
        return {"installed": _model is not None, "device": _device,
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


def detect(data, confidence, clean=False):
    global _model, _device
    image = decode_image(data)
    with _lock:
        if _model is None:
            import torch
            from ultralytics import YOLO
            _device = "cuda" if torch.cuda.is_available() else (
                "mps" if torch.backends.mps.is_available() else "cpu"
            )
            _model = YOLO(settings.model_name)
        start = time.perf_counter()
        result = _model.predict(image, conf=confidence, device=_device,
                                imgsz=640, max_det=300, verbose=False)[0]
        elapsed = (time.perf_counter() - start) * 1000
        objects = []
        for box in result.boxes:
            cls = int(box.cls.item())
            objects.append({"label": result.names[cls],
                            "confidence": round(float(box.conf.item()), 4),
                            "bbox": [round(float(v), 2) for v in box.xyxy[0].tolist()]})
        import cv2
        ok, encoded = cv2.imencode(".jpg", (cv2.cvtColor(__import__("numpy").asarray(image), cv2.COLOR_RGB2BGR) if clean else result.plot()), [cv2.IMWRITE_JPEG_QUALITY, 85])
        if not ok:
            raise RuntimeError("Image encoding failed")
        _counts["images"] += 1
        _counts["detections"] += len(objects)
        return {"objects": objects, "count": len(objects),
                "latency_ms": round(elapsed, 1), "device": _device,
                "width": image.width, "height": image.height, "clean_frame": clean,
                "annotated_image": "data:image/jpeg;base64," +
                base64.b64encode(encoded.tobytes()).decode("ascii")}
