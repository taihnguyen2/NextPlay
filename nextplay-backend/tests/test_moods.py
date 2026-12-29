from app.moods import matches_mood


def test_mood_needs_a_matching_tag():
    assert matches_mood({"Horror", "Action"}, "scary")
    assert not matches_mood({"Puzzle"}, "scary")
    assert not matches_mood(set(), "scary")


def test_mood_rules_out_tags():
    assert matches_mood({"Simulator", "Indie"}, "relaxing")
    assert not matches_mood({"Simulator", "Warfare"}, "relaxing")