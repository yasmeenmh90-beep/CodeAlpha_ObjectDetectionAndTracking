"""Local SQLite aggregate inference history; no images or personal identifiers."""
import logging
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
    return db

def record(mode, result):
    labels = Counter(str(o["label"]) for o in result["objects"])
    with closing(connect()) as db, db:
        db.execute("INSERT INTO events(timestamp,mode,count,latency,labels) VALUES (?,?,?,?,?)",
                   (datetime.now(timezone.utc).isoformat(), mode, result["count"],
                    result["latency_ms"], json.dumps(labels)))
        db.execute("DELETE FROM events WHERE id NOT IN (SELECT id FROM events ORDER BY id DESC LIMIT 10000)")

def record_safe(mode, result):
    try:
        record(mode, result)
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
