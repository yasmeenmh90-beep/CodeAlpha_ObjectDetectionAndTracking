"""Local SQLite aggregate inference history; no images or personal identifiers."""
import logging
import math
import os
import sqlite3
import json
from contextlib import closing
from pathlib import Path
from datetime import datetime, timezone
from collections import Counter

DB = Path(os.environ.get("VISIONTRACK_DB", str(Path(__file__).resolve().parents[2] / "analytics.db")))

def connect():
    db = sqlite3.connect(DB, timeout=10)
    db.execute("CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, timestamp TEXT, mode TEXT, count INTEGER, latency REAL, labels TEXT)")
    with db:
        db.execute("CREATE TABLE IF NOT EXISTS event_metadata (event_id INTEGER PRIMARY KEY, session TEXT, scores TEXT)")
    return db

def record(mode, result, session=None):
    labels = Counter(str(o["label"]) for o in result["objects"])
    with closing(connect()) as db, db:
        cursor = db.execute("INSERT INTO events(timestamp,mode,count,latency,labels) VALUES (?,?,?,?,?)",
                   (datetime.now(timezone.utc).isoformat(), mode, result["count"],
                    result["latency_ms"], json.dumps(labels)))
        scores = {}
        for obj in result["objects"]:
            score = obj.get("confidence")
            if isinstance(score, (int, float)) and math.isfinite(score) and 0 <= score <= 1:
                bins = scores.setdefault(str(obj["label"]), [0]*10)
                bins[min(9, int(score*10))] += 1
        db.execute("INSERT OR REPLACE INTO event_metadata VALUES (?,?,?)",
                   (cursor.lastrowid, session, json.dumps(scores)))
        db.execute("DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 10000)")
        db.execute("DELETE FROM event_metadata WHERE event_id NOT IN (SELECT id FROM events)")

def record_safe(mode, result, session=None):
    try:
        record(mode, result, session) if session else record(mode, result)
    except (sqlite3.Error, OSError):
        logging.getLogger(__name__).exception('Unable to persist inference analytics')


def history(limit=100):
    with closing(connect()) as db:
        rows = db.execute("SELECT id,timestamp,mode,count,latency,labels FROM events ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    return [{"id":r[0],"timestamp":r[1],"mode":r[2],"count":r[3],"latency_ms":r[4],"labels":json.loads(r[5])} for r in rows]

def summary():
    rows = history(10000)
    labels = Counter()
    for row in rows:
        labels.update(row["labels"])
    return {"frames":len(rows),"observations":sum(r["count"] for r in rows),
            "average_latency_ms":round(sum(r["latency_ms"] for r in rows)/max(1,len(rows)),2),
            "labels":dict(labels.most_common()),"recent":list(reversed(rows[:30]))}

def clear():
    with closing(connect()) as db, db:
        db.execute("DELETE FROM events")
        db.execute("DELETE FROM event_metadata")

def report_events():
    with closing(connect()) as db:
        rows = db.execute("SELECT e.id,e.timestamp,e.mode,e.count,e.latency,e.labels,m.session,m.scores FROM events e LEFT JOIN event_metadata m ON e.id=m.event_id ORDER BY e.id").fetchall()
    return [{"id":r[0],"timestamp":r[1],"mode":r[2],"count":r[3],"latency_ms":r[4],"labels":json.loads(r[5]),"session":r[6],"scores":json.loads(r[7]) if r[7] else {}} for r in rows]
