"""Deterministic per-track palette and optional clean frame output."""
import colorsys
import hashlib

def track_color(identity):
    hue = int.from_bytes(hashlib.sha256(str(identity).encode()).digest()[:2], "big") / 65536
    return tuple(round(v * 255) for v in colorsys.hsv_to_rgb(hue, .72, 1))

def color_hex(identity):
    return "#%02x%02x%02x" % track_color(identity)
