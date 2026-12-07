"""Isolated, bounded tracking sessions using YOLO detections and Deep SORT."""
import base64
import inspect
import threading
import time
import uuid
from collections import defaultdict, deque

from app.services import detection
from app.services.visuals import track_color, color_hex
from app.services.motion import MotionHistory

_sessions = {}
_lock = threading.Lock()
TTL = 600
MAX_SESSIONS = 4


def create(algorithm, source=''):
    with _lock:
        now = time.monotonic()
        for key in list(_sessions):
            if now - _sessions[key]["last"] > TTL:
                del _sessions[key]
        if len(_sessions) >= MAX_SESSIONS:
            raise RuntimeError("Too many tracking sessions")
        key = uuid.uuid4().hex
        _sessions[key] = {"algorithm": algorithm, "source": source, "tracker": None, "lock": threading.Lock(),
                          "last": now, "motion": MotionHistory(), "paths": defaultdict(lambda: deque(maxlen=60))}
        return key


def active_sessions():
    with _lock:
        now = time.monotonic()
        return sum(now - s["last"] <= TTL for s in _sessions.values())


def close(key):
    with _lock:
        _sessions.pop(key, None)


def frame(key, data, confidence, clean=False):
    import cv2
    import numpy as np
    image = detection.decode_image(data)
    pixels = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2BGR)
    start = time.perf_counter()
    # The registry lock is held only for the lookup; inference runs under the session's own lock,
    # so /api/dashboard and other sessions are not blocked while a frame is processed.
    with _lock:
        session = _sessions.get(key)
        if session is None or time.monotonic() - session["last"] > TTL:
            _sessions.pop(key, None)
            raise KeyError(key)
        session["last"] = time.monotonic()
    with session["lock"]:
        if session["tracker"] is None:
            if session["algorithm"] == "bytetrack":
                from ultralytics.trackers.byte_tracker import BYTETracker
                from ultralytics.utils import IterableSimpleNamespace
                args = IterableSimpleNamespace(
                    track_high_thresh=0.5, track_low_thresh=0.1,
                    new_track_thresh=0.5, track_buffer=30,
                    match_thresh=0.8, fuse_score=True)
                kwargs = {"frame_rate": 30} if "frame_rate" in inspect.signature(BYTETracker).parameters else {}
                session["tracker"] = BYTETracker(args, **kwargs)
            else:
                from deep_sort_realtime.deepsort_tracker import DeepSort
                session["tracker"] = DeepSort(max_age=30, n_init=2, embedder_gpu=False)
        raw = detection.detect(data, confidence, True, encode=False)
        objects = raw["objects"]
        tracks = []
        if session["algorithm"] == "bytetrack":
            from ultralytics.engine.results import Boxes
            classes = session.setdefault("classes", {})
            for o in objects:
                classes.setdefault(o["label"], len(classes))
            rows = np.asarray([o["bbox"] + [o["confidence"], classes[o["label"]]]
                               for i, o in enumerate(objects)], dtype=np.float32).reshape(-1, 6)
            boxes = Boxes(rows, pixels.shape[:2])
            for row in session["tracker"].update(boxes, pixels):
                x1, y1, x2, y2, tid, score, cls, idx = row[:8]
                index = int(idx)
                if 0 <= index < len(objects):
                    tracks.append((str(int(tid)), objects[index]["label"],
                                   [x1, y1, x2, y2], float(score)))
        else:
            inputs = [([o["bbox"][0], o["bbox"][1],
                        o["bbox"][2]-o["bbox"][0], o["bbox"][3]-o["bbox"][1]],
                       o["confidence"], o["label"]) for o in objects]
            for track in session["tracker"].update_tracks(inputs, frame=pixels):
                if track.is_confirmed() and track.time_since_update == 0:
                    tracks.append((str(track.track_id), track.get_det_class(),
                                   track.to_ltrb(), track.get_det_conf()))
        observed_at = time.monotonic()
        output = []
        active = set()
        for tid, label, bbox, score in tracks:
            active.add(tid)
            x1, y1, x2, y2 = map(int, bbox)
            path = session["paths"][tid]
            path.append(((x1+x2)//2, y2))
            motion = session["motion"].observe(tid, (x1+x2)//2, y2, observed_at)
            color = tuple(reversed(track_color(tid)))
            if not clean:
                cv2.rectangle(pixels, (x1,y1), (x2,y2), color, 1, cv2.LINE_AA)
                cv2.putText(pixels, f"{label} ID {tid} {float(score or 0):.0%}",
                            (x1,max(15,y1-5)), cv2.FONT_HERSHEY_SIMPLEX, .45, color, 1, cv2.LINE_AA)
                if len(path)>1:
                    cv2.polylines(pixels, [np.asarray(path,dtype=np.int32)], False, color, 2, cv2.LINE_AA)
            output.append({"id":tid,"label":label,"bbox":[x1,y1,x2,y2],
                           "confidence":float(score or 0),"trajectory":list(path),"color":color_hex(tid), **motion})
        for tid in list(session["paths"]):
            if tid not in active:
                del session["paths"][tid]
        session["motion"].prune(active)
        ok, encoded = cv2.imencode(".jpg", pixels)
        if not ok:
            raise RuntimeError("Encoding failed")
        return {"objects":output,"count":len(output),"latency_ms":round((time.perf_counter()-start)*1000,1),
                "width":pixels.shape[1],"height":pixels.shape[0],"clean_frame":clean,
                "annotated_image":"data:image/jpeg;base64,"+
                base64.b64encode(encoded.tobytes()).decode("ascii")}
