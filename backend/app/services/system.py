"""Host metrics for the System panel; accelerator detection never loads a model."""
import functools
import platform

import psutil


@functools.lru_cache(maxsize=1)
def acceleration() -> str:
    """Describe the inference accelerator PyTorch can use on this host (cached: it cannot change at runtime)."""
    try:
        import torch
    except ImportError:
        return "PyTorch not installed"
    try:
        if torch.cuda.is_available():
            return f"CUDA · {torch.cuda.get_device_name(0)}"
        if torch.backends.mps.is_available():
            return "Apple MPS (Metal)"
    except Exception:  # driver/runtime errors must not break the telemetry endpoint
        return "CPU (accelerator check failed)"
    return "CPU only"


def system_snapshot() -> dict:
    memory = psutil.virtual_memory()
    return {
        "platform": platform.system(),
        "architecture": platform.machine(),
        "cpu_percent": psutil.cpu_percent(interval=None),
        "memory_percent": memory.percent,
        "memory_total_gb": round(memory.total / (1024 ** 3), 2),
        "acceleration": acceleration(),
    }
