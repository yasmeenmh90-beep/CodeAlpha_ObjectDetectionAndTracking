from app.services import analytics

def test_report_metadata_and_legacy(tmp_path, monkeypatch):
    monkeypatch.setattr(analytics, "DB", tmp_path / "report.db")
    analytics.record("tracking", {"objects":[{"label":"car","confidence":0.95}], "count":1,"latency_ms":20}, "session-a")
    analytics.record("detection", {"objects":[{"label":"person"}], "count":1,"latency_ms":10})
    rows = analytics.report_events()
    assert rows[0]["session"] == "session-a"
    assert rows[0]["scores"]["car"][9] == 1
    assert rows[1]["scores"] == {}
    analytics.clear()
    assert analytics.report_events() == []
