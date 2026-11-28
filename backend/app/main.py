"""Phase 1 API with truthful, zero-valued detection counters."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.services.system import system_snapshot

app = FastAPI(title=settings.app_name, version=settings.app_version)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5174", "http://127.0.0.1:5174"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "version": settings.app_version, "phase": 1}

@app.get("/api/system")
def system() -> dict:
    return system_snapshot()

@app.get("/api/dashboard")
def dashboard() -> dict:
    return {
        "total_detections": 0,
        "active_tracks": 0,
        "processed_frames": 0,
        "fps": 0,
        "sessions": 0,
        "engine_status": "not_initialized",
    }

@app.get("/api/models")
def models() -> dict:
    return {
        "default_model": settings.model_name,
        "confidence_threshold": settings.confidence_threshold,
        "installed": False,
        "message": "YOLO inference arrives in Phase 2.",
    }
