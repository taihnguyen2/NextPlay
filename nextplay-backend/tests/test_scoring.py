from app.scoring import score_game
import pytest

def test_perfect_match_with_likes_scores_100():
    score = score_game(
        game_genres=["RPG"],
        game_platforms=["PC"],
        game_rating=10.0,
        pref_genres=["RPG"],
        pref_platforms=["PC"],
        liked_genres=["RPG"],
    )
    assert score == pytest.approx(100)

def test_perfect_match_without_likes_scores_100():
    score = score_game(
        game_genres=["RPG"],
        game_platforms=["PC"],
        game_rating=10.0,
        pref_genres=["RPG"],
        pref_platforms=["PC"],
    )
    assert score == pytest.approx(100)

def test_no_match_no_rating_scores_0():
    score = score_game(
        game_genres=["RPG"],
        game_platforms=["PlayStation 5"],
        game_rating=None,
        pref_genres=["Action"],
        pref_platforms=["Xbox series x"],
    )
    assert score == 0

def test_partial_genre_match():
    score = score_game(
        game_genres=["RPG", "Action"],
        game_platforms=["PlayStation 5"],
        game_rating=None,
        pref_genres=["Action"],
        pref_platforms=["Xbox series x"],
    )
    assert score == pytest.approx(20 / 85 * 100)

def test_empty_genres_does_not_crash():
    score = score_game(
        game_genres=[],
        game_platforms=["Xbox series x"],
        game_rating=6,
        pref_genres=["Action"],
        pref_platforms=["Xbox series x"],
        liked_genres=["Action"],
    )
    assert score == pytest.approx(20 + 6 / 10 * 25)

def test_liked_genre_adds_15_points():
    base = dict(
        game_genres=["Puzzle"],
        game_platforms=["PC"],
        game_rating=8.0,
        pref_genres=["RPG"],
        pref_platforms=["PC"],
    )
    # Both calls have a liked genre, so both divide by 100 and the difference is the boost alone.
    unrelated_like = score_game(**base, liked_genres=["Racing"])
    matching_like = score_game(**base, liked_genres=["Puzzle"])
    assert matching_like - unrelated_like == pytest.approx(15)

def test_partial_liked_overlap_adds_half():
    base = dict(
        game_genres=["Puzzle", "Strategy"],
        game_platforms=["PC"],
        game_rating=None,
        pref_genres=["RPG"],
        pref_platforms=["PC"],
    )
    unrelated_like = score_game(**base, liked_genres=["Racing"])
    half_like = score_game(**base, liked_genres=["Puzzle", "Shooter"])
    assert half_like - unrelated_like == pytest.approx(7.5)

def test_liked_game_ranks_above_unliked_match():
    liked = ["Puzzle"]
    puzzle = score_game(["Puzzle"], ["PC"], 5.0, ["RPG"], ["PC"], liked_genres=liked)
    strategy = score_game(["Strategy"], ["PC"], 5.0, ["RPG"], ["PC"], liked_genres=liked)
    assert puzzle > strategy