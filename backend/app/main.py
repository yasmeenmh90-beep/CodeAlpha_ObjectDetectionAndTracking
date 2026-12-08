"""VisionTrack API with image inference."""
import os
import threading
from typing import Literal
from app.services import tracking, analytics, benchmark
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool
from app.services import detection
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware
from app.core.config import settings
from app.services.system import system_snapshot

app = FastAPI(title=settings.app_name, version=settings.app_version)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)

@app.on_event("startup")
def warm_model() -> None:
    """Load YOLO in the background so the first studio frame does not stall for seconds."""
    if os.environ.get("VISIONTRACK_WARMUP", "1") != "0":
        threading.Thread(target=detection.warmup_safe, name="yolo-warmup", daemon=True).start()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "version": settings.app_version, "phase": 20}

@app.get("/api/system")
def system() -> dict:
    return system_snapshot()

@app.get("/api/dashboard")
def dashboard() -> dict:
    state = detection.snapshot()
    return {
        "total_detections": state["total_detections"],
        "active_tracks": None,
        "processed_frames": state["processed_frames"],
        "fps": None,
        "sessions": tracking.active_sessions(),
        "engine_status": "ready" if state["installed"] and state["status"] != "loading"
        else state["status"] if state["status"] in ("loading", "error") else "not_initialized",
        "device": state["device"] if state["installed"] else None,
    }

@app.get("/api/models")
def models() -> dict:
    return {
        "default_model": settings.model_name,
        "confidence_threshold": settings.confidence_threshold,
        "installed": detection.snapshot()["installed"],
        "message": "Standard model loads at startup; open-vocabulary models load on first use.",
        "profiles": {"standard": settings.model_name, "open": settings.open_vocab_model, "custom": settings.custom_vocab_model,
                     "mine": settings.my_objects_model},
        "my_objects_ready": detection.my_objects_path().is_file(),
    }


@app.post("/api/detect/image")
async def detect_image(
    file: UploadFile = File(...),
    confidence: float = Form(0.5, ge=0.05, le=0.95),
    clean: bool = Form(False),
    model: Literal["standard", "open", "custom", "mine"] = Form("standard"),
    classes: str = Form("", max_length=1000),
):
    try:
        data = await file.read(detection.MAX_BYTES + 1)
        if len(data) > detection.MAX_BYTES:
            raise HTTPException(413, "Image exceeds 10 MB.")
        if model != "standard":
            names = detection.parse_classes(classes) if model == "custom" else ()
            if model == "custom" and not names:
                raise HTTPException(422, "Custom mode needs at least one object name.")
            result = await run_in_threadpool(lambda: detection.detect(data, confidence, clean, True, model, names))
        else:
            result = await run_in_threadpool(detection.detect, data, confidence, True) if clean else await run_in_threadpool(detection.detect, data, confidence)
        await run_in_threadpool(analytics.record_safe, 'detection', result)
        return result
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except ImportError as exc:
        raise HTTPException(503, "Install requirements-vision.txt first.") from exc
    except RuntimeError as exc:
        raise HTTPException(503, "Inference failed; check model and device setup.") from exc
    finally:
        await file.close()



@app.post("/api/tracking/sessions")
def tracking_start(algorithm: Literal["bytetrack", "deep_sort"] = "bytetrack", source: str = ""):
    try:
        return {"session_id": tracking.create(algorithm, source[:80])}
    except RuntimeError as exc:
        raise HTTPException(429, str(exc)) from exc


@app.delete("/api/tracking/sessions/{session_id}")
def tracking_stop(session_id: str):
    tracking.close(session_id)
    return {"status": "closed"}


@app.post("/api/tracking/sessions/{session_id}/frame")
async def tracking_frame(session_id: str, file: UploadFile = File(...),
                         confidence: float = Form(.5, ge=.05, le=.95), clean: bool = Form(False)):
    try:
        data = await file.read(detection.MAX_BYTES + 1)
        if len(data) > detection.MAX_BYTES:
            raise HTTPException(413, "Image exceeds 10 MB")
        result = await run_in_threadpool(tracking.frame, session_id, data, confidence, clean)
        await run_in_threadpool(analytics.record_safe, 'tracking', result, session_id)
        return result
    except KeyError as exc:
        raise HTTPException(404, "Tracking session expired") from exc
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except (ImportError, RuntimeError) as exc:
        raise HTTPException(503, "Tracking unavailable; check vision dependencies") from exc
    finally:
        await file.close()


@app.get("/api/analytics")
def analytics_summary():
    return analytics.summary()


@app.get("/api/history")
def analytics_history():
    return analytics.history()


@app.delete("/api/history")
def analytics_clear():
    analytics.clear()
    return {"status": "cleared"}

@app.get("/api/analytics/report")
def analytics_report():
    return analytics.report_events()


@app.get("/api/benchmark/capabilities")
def benchmark_capabilities():
    return benchmark.capabilities()


@app.post("/api/benchmark")
async def benchmark_image(
    file: UploadFile = File(...),
    model: Literal["yolo11n.pt", "yolo11s.pt", "yolo11m.pt"] = Form("yolo11n.pt"),
    device: Literal["cpu", "cuda", "mps"] = Form("cpu"),
    confidence: float = Form(.5, ge=.05, le=.95),
    iou: float = Form(.7, ge=.1, le=.95),
    resolution: int = Form(640),
    repeats: int = Form(3, ge=1, le=10),
):
    try:
        data = await file.read(detection.MAX_BYTES + 1)
        if len(data) > detection.MAX_BYTES:
            raise HTTPException(413, "Image exceeds 10 MB")
        if resolution not in (320, 480, 640, 960):
            raise HTTPException(422, "Unsupported resolution")
        return await run_in_threadpool(benchmark.run, data, model, device,
                                       confidence, iou, resolution, repeats)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except (ImportError, RuntimeError, OSError) as exc:
        raise HTTPException(503, "Benchmark unavailable; check dependencies, weights and device") from exc
    finally:
        await file.close()
