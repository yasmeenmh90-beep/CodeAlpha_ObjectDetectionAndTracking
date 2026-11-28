"""VisionTrack API with image inference."""
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool
from app.services import detection
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.services.system import system_snapshot

app = FastAPI(title=settings.app_name, version=settings.app_version)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "version": settings.app_version, "phase": 2}

@app.get("/api/system")
def system() -> dict:
    return system_snapshot()

@app.get("/api/dashboard")
def dashboard() -> dict:
    state = detection.snapshot()
    return {
        "total_detections": state["total_detections"],
        "active_tracks": 0,
        "processed_frames": state["processed_frames"],
        "fps": 0,
        "sessions": 0,
        "engine_status": "ready" if state["installed"] else "not_initialized",
    }

@app.get("/api/models")
def models() -> dict:
    return {
        "default_model": settings.model_name,
        "confidence_threshold": settings.confidence_threshold,
        "installed": detection.snapshot()["installed"],
        "message": "Model loads on first image inference.",
    }


@app.post("/api/detect/image")
async def detect_image(
    file: UploadFile = File(...),
    confidence: float = Form(0.5, ge=0.05, le=0.95),
):
    try:
        data = await file.read(detection.MAX_BYTES + 1)
        if len(data) > detection.MAX_BYTES:
            raise HTTPException(413, "Image exceeds 10 MB.")
        return await run_in_threadpool(detection.detect, data, confidence)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except ImportError as exc:
        raise HTTPException(503, "Install requirements-vision.txt first.") from exc
    except RuntimeError as exc:
        raise HTTPException(503, "Inference failed; check model and device setup.") from exc
    finally:
        await file.close()
