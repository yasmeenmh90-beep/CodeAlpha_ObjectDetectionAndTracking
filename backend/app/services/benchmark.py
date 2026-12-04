"""Bounded, opt-in model experiments sharing the normal inference lock."""
import statistics
import time

from app.services import detection

MODELS = ("yolo11n.pt", "yolo11s.pt", "yolo11m.pt")


def capabilities():
    try:
        import torch
        devices = ["cpu"]
        if torch.cuda.is_available():
            devices.append("cuda")
        if torch.backends.mps.is_available():
            devices.append("mps")
        return {"models": MODELS, "devices": devices, "available": True}
    except ImportError:
        return {"models": MODELS, "devices": [], "available": False}


def summarize(samples):
    mean = statistics.mean(samples)
    return {"mean_ms": round(mean, 3), "min_ms": round(min(samples), 3),
            "max_ms": round(max(samples), 3),
            "throughput": round(1000 / max(mean, 0.001), 2)}


def run(data, model, device, confidence, iou, resolution, repeats):
    if model not in MODELS or device not in capabilities()["devices"]:
        raise ValueError("Unsupported model or unavailable device")
    image = detection.decode_image(data)
    import torch
    import cv2
    import base64
    from ultralytics import YOLO

    def sync():
        if device == "cuda":
            torch.cuda.synchronize()
        elif device == "mps":
            torch.mps.synchronize()

    with detection._lock:
        start = time.perf_counter()
        engine = YOLO(model)
        load_ms = (time.perf_counter() - start) * 1000
        options = dict(conf=confidence, iou=iou, imgsz=resolution, device=device,
                       max_det=300, verbose=False)
        engine.predict(image, **options)
        sync()
        samples = []
        for _ in range(repeats):
            sync()
            start = time.perf_counter()
            result = engine.predict(image, **options)[0]
            sync()
            samples.append((time.perf_counter() - start) * 1000)
        objects = [{"label": result.names[int(b.cls.item())],
                    "confidence": float(b.conf.item()),
                    "bbox": b.xyxy[0].tolist()} for b in result.boxes]
        ok, encoded = cv2.imencode(".jpg", result.plot())
        if not ok:
            raise RuntimeError("Image encoding failed")
        return {"model": model, "device": device, "resolution": resolution,
                "confidence": confidence, "iou": iou, "repeats": repeats,
                "load_ms": round(load_ms, 2), "samples_ms": samples,
                **summarize(samples), "objects": objects, "count": len(objects),
                "annotated_image": "data:image/jpeg;base64," +
                base64.b64encode(encoded.tobytes()).decode("ascii")}
