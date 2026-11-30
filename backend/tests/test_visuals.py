from app.services.visuals import track_color, color_hex

def test_stable_track_colors():
    assert track_color("1") == track_color("1")
    assert track_color("1") != track_color("2")
    assert all(0 <= v <= 255 for v in track_color("1"))
    assert len(color_hex("1")) == 7
