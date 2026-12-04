from app.services.motion import MotionHistory

def test_motion_measurements_and_reset():
    h = MotionHistory()
    assert h.observe("1", 0, 0, 10)["pixel_speed"] is None
    m = h.observe("1", 3, 4, 11)
    assert m["pixel_speed"] == 5
    assert m["duration_s"] == 1
    assert m["direction"] == "SE"
    assert len(m["journey"]) == 2
    h.prune(set())
    assert h.observe("1", 9, 9, 12)["duration_s"] == 0

def test_bounded_history_and_independent_ids():
    h = MotionHistory()
    for i in range(100):
        m = h.observe("a", i, 0, i)
    assert len(m["journey"]) == 60
    assert m["duration_s"] == 99
    assert h.observe("b", 0, 0, 100)["direction"] == "Unknown"
