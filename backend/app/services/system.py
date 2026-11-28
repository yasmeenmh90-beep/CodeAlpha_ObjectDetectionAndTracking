"""Host metrics; no ML model initialization in Phase 1."""
import platform
import psutil

def system_snapshot() -> dict:
    memory = psutil.virtual_memory()
    return {
        "platform": platform.system(),
        "architecture": platform.machine(),
        "cpu_percent": psutil.cpu_percent(interval=None),
        "memory_percent": memory.percent,
        "memory_total_gb": round(memory.total / (1024 ** 3), 2),
        "acceleration": "Not initialized (Phase 2)",
    }
