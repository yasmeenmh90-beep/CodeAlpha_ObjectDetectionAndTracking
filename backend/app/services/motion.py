"""Motion measurements in sampled image pixels and server monotonic time."""
import math
from collections import deque

class MotionHistory:
    def __init__(self):
        self.tracks = {}

    def observe(self, identity, x, y, now):
        state = self.tracks.setdefault(identity, {"first": now, "samples": deque(maxlen=60)})
        samples = state["samples"]
        samples.append((now, x, y))
        speed = None
        direction = "Unknown"
        if len(samples) > 1:
            previous = samples[-2]
            dt = now - previous[0]
            dx, dy = x - previous[1], y - previous[2]
            if dt > 0:
                speed = math.hypot(dx, dy) / dt
                direction = "Stationary" if math.hypot(dx, dy) < 2 else (
                    "E", "SE", "S", "SW", "W", "NW", "N", "NE"
                )[round(math.atan2(dy, dx) / (math.pi / 4)) % 8]
        return {"duration_s": round(now-state["first"], 3),
                "pixel_speed": None if speed is None else round(speed, 2),
                "direction": direction,
                "journey": [{"elapsed_s": round(t-state["first"], 3), "x": px, "y": py}
                            for t, px, py in samples]}

    def prune(self, active):
        for identity in list(self.tracks):
            if identity not in active:
                del self.tracks[identity]
