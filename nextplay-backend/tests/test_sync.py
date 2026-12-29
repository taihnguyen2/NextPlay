from unittest.mock import MagicMock
import pytest
from scripts.sync_igdb import upsert_game, is_extra_edition, is_repeat, is_adult


# Mock data shaped like one game from the IGDB API
fake_game = {
    "id": 1942,
    "name": "The Witcher 3: Wild Hunt",
    "genres": [{"name": "Role-playing (RPG)"}, {"name": "Adventure"}],
    "platforms": [{"name": "PC (Microsoft Windows)"}, {"name": "PlayStation 4"}],
    "rating": 85.3,
    "first_release_date": 1431993600,  # Unix timestamp (May 19, 2015 UTC)
    "cover": {"url": "//images.igdb.com/igdb/image/upload/t_thumb/co1wyy.jpg"},
}


def test_upsert_game_adds_new_game():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None

    upsert_game(db, fake_game)

    db.add.assert_called_once()
    added_game = db.add.call_args.args[0]

    assert added_game.external_id == 1942
    assert added_game.title == "The Witcher 3: Wild Hunt"
    assert added_game.genres == ["Role-playing (RPG)", "Adventure"]
    assert added_game.platforms == ["PC (Microsoft Windows)", "PlayStation 4"]
    assert added_game.rating == pytest.approx(8.53)  # IGDB 0-100 -> NextPlay 0-10
    assert added_game.background_image == (
        "https://images.igdb.com/igdb/image/upload/t_cover_big/co1wyy.jpg"
    )


def test_upsert_game_handles_missing_rating_and_cover():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None
    game_without_extras = {k: v for k, v in fake_game.items() if k not in ("rating", "cover")}

    upsert_game(db, game_without_extras)

    added_game = db.add.call_args.args[0]
    assert added_game.rating is None
    assert added_game.background_image is None


def test_upsert_game_updates_existing_game():
    db = MagicMock()
    existing = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = existing

    upsert_game(db, fake_game)

    db.add.assert_not_called()
    assert existing.title == "The Witcher 3: Wild Hunt"
    assert existing.rating == pytest.approx(8.53)

def test_upsert_game_saves_details():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None

    upsert_game(db, {
        **fake_game,
        "summary": "A monster hunter looks for his daughter.",
        "rating_count": 4000,
        "themes": [{"name": "Fantasy"}],
        "game_modes": [{"name": "Single player"}],
        "screenshots": [{"url": "//images.igdb.com/igdb/image/upload/t_thumb/abc.jpg"}],
        "involved_companies": [
            {"company": {"name": "Some Publisher"}, "developer": False},
            {"company": {"name": "CD Projekt RED"}, "developer": True},
        ],
    })

    game = db.add.call_args.args[0]
    assert game.summary == "A monster hunter looks for his daughter."
    assert game.rating_count == 4000
    assert game.themes == ["Fantasy"]
    assert game.game_modes == ["Single player"]
    assert game.developer == "CD Projekt RED"
    assert game.screenshots == [
        "https://images.igdb.com/igdb/image/upload/t_screenshot_big/abc.jpg"
    ]

def test_upsert_game_saves_extra_details():
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = None

    upsert_game(db, {
        **fake_game,
        "aggregated_rating": 92.5,
        "player_perspectives": [{"name": "Third person"}],
        "similar_games": [1, 2, 3],
        "involved_companies": [
            {"company": {"name": "Some Studio"}, "developer": True, "publisher": False},
            {"company": {"name": "Big Publisher"}, "developer": False, "publisher": True},
        ],
        "videos": [
            {"name": "Gameplay", "video_id": "aaa"},
            {"name": "Launch Trailer", "video_id": "bbb"},
            {"name": "Story Trailer", "video_id": "ccc"},
        ],
        "websites": [
            {"url": "https://store.steampowered.com/app/1"},
            {"url": "https://twitter.com/game"},
        ],
    })

    game = db.add.call_args.args[0]
    assert game.critic_score == 9.25
    assert game.perspectives == ["Third person"]
    assert game.similar_ids == [1, 2, 3]
    assert game.publisher == "Big Publisher"
    assert game.trailer_id == "bbb"
    assert game.links == [{"name": "Steam", "url": "https://store.steampowered.com/app/1"}]


def test_is_extra_edition_only_skips_renamed_rereleases():
    assert is_extra_edition({"name": "The Witcher: Enhanced Edition", "game_type": 10})
    assert not is_extra_edition({"name": "Persona 5 Royal", "game_type": 10})
    assert not is_extra_edition({"name": "The Witcher", "game_type": 0})


def test_is_repeat_skips_ports_but_keeps_main_games_and_remakes():
    seen_titles = set()
    assert not is_repeat({"name": "Doom", "game_type": 0}, seen_titles)
    assert not is_repeat({"name": "Doom", "game_type": 0}, seen_titles)
    assert is_repeat({"name": "Doom", "game_type": 11}, seen_titles)
    assert not is_repeat({"name": "Doom", "game_type": 8}, seen_titles)
    assert not is_repeat({"name": "Minecraft", "game_type": 11}, seen_titles)

def test_is_adult_checks_the_themes():
    assert is_adult({"themes": [{"name": "Action"}, {"name": "Erotic"}]})
    assert not is_adult({"themes": [{"name": "Action"}]})
    assert not is_adult({})

