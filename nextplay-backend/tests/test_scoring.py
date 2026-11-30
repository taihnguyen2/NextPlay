from app.scoring import score_game
import pytest

def test_perfect_match_scores_100():
    score = score_game(
        game_genres=["RPG"],
        game_platforms=["PC"],
        game_rating=10.0,
        pref_genres=["RPG"],
        pref_platforms=["PC"],
    )
    assert score == 100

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
    )
    actual_score = 20 + 6/10 * 25
    assert score == pytest.approx(actual_score / 85 * 100)