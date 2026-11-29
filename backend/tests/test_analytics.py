from app.services import analytics

def test_analytics_storage(tmp_path, monkeypatch):
    monkeypatch.setattr(analytics, "DB", tmp_path / "test.db")
    analytics.record("detection", {"objects":[{"label":"car"}], "count":1, "latency_ms":12})
    analytics.record("tracking", {"objects":[{"label":"car"}], "count":1, "latency_ms":18})
    result = analytics.summary()
    assert result["frames"] == 2
    assert result["labels"] == {"car":2}
    assert result["average_latency_ms"] == 15
    analytics.clear()
    assert analytics.history() == []
