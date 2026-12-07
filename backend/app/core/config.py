"""Environment-driven configuration."""
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "VisionTrack AI"
    app_version: str = "0.1.0"
    environment: str = "development"
    model_name: str = "yolo11n.pt"
    confidence_threshold: float = 0.5
    # "auto" picks CUDA, then Apple MPS, then CPU. Set DEVICE=cpu in backend/.env to force CPU.
    device: str = "auto"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
