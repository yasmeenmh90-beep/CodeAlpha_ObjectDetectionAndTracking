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
    # Open-vocabulary models (Ultralytics YOLOE) for objects outside COCO's 80 classes.
    open_vocab_model: str = "yoloe-11s-seg-pf.pt"   # prompt-free: ~4,585 built-in classes
    custom_vocab_model: str = "yoloe-11s-seg.pt"    # text prompts: detects the names you type
    # Your own trained model (see backend/training/README.md). Runs alongside the standard model.
    my_objects_model: str = "models/my_objects.pt"
    # Trained classes to ignore because the standard COCO model already covers them better.
    # "book" is skipped: the trained model also calls phones and dark pillows "book".
    my_objects_ignore: str = "book"
    # Rename labels everywhere, e.g. "cell phone=iPhone" (comma separated "from=to" pairs).
    label_aliases: str = "cell phone=iPhone"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
