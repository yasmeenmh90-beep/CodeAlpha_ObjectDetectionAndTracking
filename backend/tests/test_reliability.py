import sqlite3
from fastapi.testclient import TestClient
from app.main import app
from app.services import analytics, tracking

client = TestClient(app)

def test_storage_failure_is_nonfatal(monkeypatch):
    def fail(*args):
        raise sqlite3.OperationalError("disk unavailable")
    monkeypatch.setattr(analytics, "record", fail)
    analytics.record_safe("detection", {})

def test_session_limit_and_cleanup(monkeypatch):
    monkeypatch.setattr(tracking, "_sessions", {})
    monkeypatch.setattr(tracking, "MAX_SESSIONS", 1)
    r = client.post("/api/tracking/sessions")
    assert r.status_code == 200
    assert client.post("/api/tracking/sessions").status_code == 429
    key = r.json()["session_id"]
    assert client.delete(f"/api/tracking/sessions/{key}").status_code == 200
    assert tracking.active_sessions() == 0

def test_expired_sessions(monkeypatch):
    monkeypatch.setattr(tracking, "_sessions", {})
    key = tracking.create("bytetrack")
    tracking._sessions[key]["last"] -= tracking.TTL + 1
    assert tracking.active_sessions() == 0
    tracking.create("bytetrack")
    assert key not in tracking._sessions
