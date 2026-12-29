"""
Integration tests: real HTTP requests through FastAPI, real SQL against the
nextplay_test Postgres database. Nothing is mocked here.
"""
from app.models import Game, UserGameStatus
from app.models import Game, UserGameStatus, UserLikedGame
from datetime import date

CREDS = {"email": "tai@example.com", "password": "supersecret"}


def test_signup_then_login_returns_token(client):
    signup = client.post("/signup", json=CREDS)
    login = client.post("/login", json=CREDS)

    assert signup.status_code == 200
    assert signup.json()["email"] == CREDS["email"]
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"
    assert "access_token" in login.json()


def test_login_wrong_password_returns_401(client):
    bad_creds = {"email": "tai@example.com", "password": "wrongpassword"}
    signup = client.post("/signup", json=CREDS)
    login = client.post("/login", json=bad_creds)
    assert login.status_code == 401


def test_me_without_token_returns_401(client):
    response = client.get("/me")
    assert response.status_code == 401


def test_me_with_token_returns_current_user(client, auth_headers):
    response = client.get("/me", headers=auth_headers)

    assert response.status_code == 200
    assert response.json()["email"] == "tester@example.com"


def test_duplicate_signup_is_rejected(client):
    client.post("/signup", json=CREDS)
    second = client.post("/signup", json=CREDS)

    assert second.status_code == 409

def test_recommendations_without_preferences_returns_400(client, auth_headers):
    response = client.get("/recommendations", headers=auth_headers)

    assert response.status_code == 400


def test_recommendations_sorted_by_score_and_skip_played(client, auth_headers, db_session):
    perfect = Game(external_id=1, title="Perfect Match", genres=["RPG"],
                   platforms=["PC"], rating=10.0)
    okay = Game(external_id=2, title="Okay Match", genres=["RPG", "Shooter"],
                platforms=["Xbox"], rating=5.0)
    played = Game(external_id=3, title="Already Played", genres=["RPG"],
                  platforms=["PC"], rating=9.0)
    db_session.add_all([perfect, okay, played])
    db_session.commit()

    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["RPG"],
        "preferred_platforms": ["PC"],
        "mood_tags": [],
    })
    client.post(f"/games/{played.id}/status", headers=auth_headers,
                json={"status": "played"})

    response = client.get("/recommendations", headers=auth_headers)

    assert response.status_code == 200
    results = response.json()
    titles = [r["game"]["title"] for r in results]
    scores = [r["score"] for r in results]

    assert "Already Played" not in titles          
    assert titles[0] == "Perfect Match"            
    assert scores == sorted(scores, reverse=True)  
    assert scores[0] == 100


def test_status_for_nonexistent_game_returns_404(client, auth_headers):
    response = client.post("/games/99999/status", headers=auth_headers,
                           json={"status": "backlog"})

    assert response.status_code == 404


def test_status_rating_out_of_range_returns_422(client, auth_headers, db_session):
    game = Game(external_id=10, title="Some Game", genres=["RPG"],
                platforms=["PC"], rating=7.0)
    db_session.add(game)
    db_session.commit()

    response = client.post(f"/games/{game.id}/status", headers=auth_headers,
                           json={"status": "played", "user_rating": 11})

    assert response.status_code == 422

def test_like_and_unlike_game(client, auth_headers, db_session):
    game = Game(external_id=20, title="Likeable", genres=["Puzzle"],
                platforms=["PC"], rating=7.0)
    db_session.add(game)
    db_session.commit()

    first = client.post(f"/games/{game.id}/like", headers=auth_headers)
    second = client.post(f"/games/{game.id}/like", headers=auth_headers)
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json() == {"liked": True}
    assert db_session.query(UserLikedGame).count() == 1

    unlike = client.delete(f"/games/{game.id}/like", headers=auth_headers)
    assert unlike.json() == {"liked": False}
    assert db_session.query(UserLikedGame).count() == 0


def test_like_nonexistent_game_returns_404(client, auth_headers):
    response = client.post("/games/99999/like", headers=auth_headers)
    assert response.status_code == 404


def test_liked_genre_boosts_matching_games(client, auth_headers, db_session):
    puzzle = Game(external_id=30, title="Puzzle Game", genres=["Puzzle"],
                  platforms=["PC"], rating=5.0)
    strategy = Game(external_id=31, title="Strategy Game", genres=["Strategy"],
                    platforms=["PC"], rating=5.0)
    liked = Game(external_id=32, title="Liked Puzzle", genres=["Puzzle"],
                 platforms=["PC"], rating=5.0)
    db_session.add_all([puzzle, strategy, liked])
    db_session.commit()

    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["RPG"],
        "preferred_platforms": ["PC"],
        "mood_tags": [],
    })

    before = {r["game"]["title"]: r["score"] for r in
              client.get("/recommendations", headers=auth_headers).json()}
    assert before["Puzzle Game"] == before["Strategy Game"]

    client.post(f"/games/{liked.id}/like", headers=auth_headers)

    after = {r["game"]["title"]: r["score"] for r in
             client.get("/recommendations", headers=auth_headers).json()}
    assert "Liked Puzzle" not in after
    assert after["Puzzle Game"] > after["Strategy Game"]

def test_get_preferences(client, auth_headers):
    missing = client.get("/preferences", headers=auth_headers)
    assert missing.status_code == 404

    prefs = {"preferred_genres": ["RPG"], "preferred_platforms": ["PC"], "mood_tags": []}
    client.post("/preferences", headers=auth_headers, json=prefs)

    saved = client.get("/preferences", headers=auth_headers)
    assert saved.status_code == 200
    assert saved.json()["preferred_genres"] == ["RPG"]

def test_signup_rejects_invalid_email(client):
    response = client.post("/signup", json={"email": "asdflkadsf;kj", "password": "testpass123"})
    assert response.status_code == 422


def test_signup_rejects_short_password(client):
    response = client.post("/signup", json={"email": "short@example.com", "password": "short"})
    assert response.status_code == 422

def test_genre_and_platform_filters_match_exactly(client, auth_headers, db_session):
    db_session.add_all([
        Game(external_id=40, title="Switch Puzzle", genres=["Puzzle"],
             platforms=["Nintendo Switch"], rating=7.0),
        Game(external_id=41, title="Switch 2 Puzzle", genres=["Puzzle"],
             platforms=["Nintendo Switch 2"], rating=8.0),
        Game(external_id=42, title="Switch Racing", genres=["Racing"],
             platforms=["Nintendo Switch"], rating=9.0),
    ])
    db_session.commit()
    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["Puzzle"],
        "preferred_platforms": ["Nintendo Switch"],
        "mood_tags": [],
    })

    filters = {"genre": "Puzzle", "platform": "Nintendo Switch"}
    games = client.get("/games", params=filters).json()
    recs = client.get("/recommendations", params=filters, headers=auth_headers).json()

    assert [g["title"] for g in games] == ["Switch Puzzle"]
    assert [r["game"]["title"] for r in recs] == ["Switch Puzzle"]

def test_search_matches_part_of_title(client, auth_headers, db_session):
    db_session.add_all([
        Game(external_id=50, title="The Legend of Zelda", genres=["Adventure"],
             platforms=["Nintendo Switch"], rating=9.0),
        Game(external_id=51, title="Hades", genres=["Indie"],
             platforms=["Nintendo Switch"], rating=9.0),
    ])
    db_session.commit()
    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["Adventure"],
        "preferred_platforms": ["Nintendo Switch"],
        "mood_tags": [],
    })

    games = client.get("/games", params={"search": "zelda"}).json()
    recs = client.get("/recommendations", params={"search": "zelda"}, headers=auth_headers).json()
    wildcard = client.get("/games", params={"search": "%"}).json()

    assert [g["title"] for g in games] == ["The Legend of Zelda"]
    assert [r["game"]["title"] for r in recs] == ["The Legend of Zelda"]
    assert wildcard == []

def test_my_games_combines_statuses_and_likes(client, auth_headers, db_session):
    played = Game(external_id=60, title="A Played", genres=["Puzzle"], platforms=["PC"])
    hearted = Game(external_id=61, title="B Hearted", genres=["Puzzle"], platforms=["PC"])
    both = Game(external_id=62, title="C Both", genres=["Puzzle"], platforms=["PC"])
    untouched = Game(external_id=63, title="D Untouched", genres=["Puzzle"], platforms=["PC"])
    db_session.add_all([played, hearted, both, untouched])
    db_session.commit()

    client.post(f"/games/{played.id}/status", headers=auth_headers, json={"status": "played"})
    client.post(f"/games/{hearted.id}/like", headers=auth_headers)
    client.post(f"/games/{both.id}/status", headers=auth_headers, json={"status": "backlog"})
    client.post(f"/games/{both.id}/like", headers=auth_headers)

    def my_games():
        items = client.get("/me/games", headers=auth_headers).json()
        return [(i["game"]["title"], i["status"], i["liked"]) for i in items]

    assert my_games() == [
        ("A Played", "played", False),
        ("B Hearted", None, True),
        ("C Both", "backlog", True),
    ]

    for _ in range(2):
        response = client.delete(f"/games/{played.id}/status", headers=auth_headers)
        assert response.status_code == 200

    assert my_games() == [
        ("B Hearted", None, True),
        ("C Both", "backlog", True),
    ]

def test_recommendations_keep_backlog_and_return_status(client, auth_headers, db_session):
    saved = Game(external_id=70, title="Saved", genres=["Puzzle"], platforms=["PC"], rating=8.0)
    finished = Game(external_id=71, title="Finished", genres=["Puzzle"], platforms=["PC"], rating=8.0)
    db_session.add_all([saved, finished])
    db_session.commit()
    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["Puzzle"], "preferred_platforms": ["PC"], "mood_tags": [],
    })
    client.post(f"/games/{saved.id}/status", headers=auth_headers, json={"status": "backlog"})
    client.post(f"/games/{finished.id}/status", headers=auth_headers, json={"status": "played"})

    recs = client.get("/recommendations", headers=auth_headers).json()

    assert [(r["game"]["title"], r["status"]) for r in recs] == [("Saved", "backlog")]

def test_games_rejects_limit_over_100(client):
    assert client.get("/games", params={"limit": 100}).status_code == 200
    assert client.get("/games", params={"limit": 101}).status_code == 422

def test_get_game_returns_details_or_404(client, db_session):
    game = Game(external_id=80, title="Hades", genres=["Indie"], platforms=["PC"],
                summary="Escape the underworld.", developer="Supergiant Games")
    db_session.add(game)
    db_session.commit()

    found = client.get(f"/games/{game.id}")
    assert found.status_code == 200
    assert found.json()["title"] == "Hades"
    assert found.json()["developer"] == "Supergiant Games"

    assert client.get("/games/999999").status_code == 404

def test_get_my_game_returns_status_and_like(client, auth_headers, db_session):
    game = Game(external_id=90, title="Hades", genres=["Indie"], platforms=["PC"])
    db_session.add(game)
    db_session.commit()
    url = f"/me/games/{game.id}"

    assert client.get(url, headers=auth_headers).json() == {"status": None, "liked": False}

    client.post(f"/games/{game.id}/status", headers=auth_headers, json={"status": "backlog"})
    client.post(f"/games/{game.id}/like", headers=auth_headers)

    assert client.get(url, headers=auth_headers).json() == {"status": "backlog", "liked": True}

def test_similar_games_match_on_external_id(client, db_session):
    main = Game(external_id=1000, title="Main", similar_ids=[1001, 1002, 9999])
    small = Game(external_id=1001, title="Small", rating_count=20)
    big = Game(external_id=1002, title="Big", rating_count=500)
    alone = Game(external_id=1003, title="Alone")
    db_session.add_all([main, small, big, alone])
    db_session.commit()

    similar = client.get(f"/games/{main.id}/similar").json()
    assert [g["title"] for g in similar] == ["Big", "Small"]
    assert client.get(f"/games/{alone.id}/similar").json() == []

def test_recommendations_filter_by_mood(client, auth_headers, db_session):
    db_session.add_all([
        Game(external_id=1100, title="Spooky", genres=["Adventure"], platforms=["PC"], themes=["Horror"]),
        Game(external_id=1101, title="Cozy", genres=["Simulator"], platforms=["PC"]),
    ])
    db_session.commit()
    client.post("/preferences", headers=auth_headers, json={
        "preferred_genres": ["Adventure"], "preferred_platforms": ["PC"], "mood_tags": [],
    })

    def titles(mood):
        recs = client.get("/recommendations", params={"mood": mood}, headers=auth_headers).json()
        return [r["game"]["title"] for r in recs]

    assert titles("scary") == ["Spooky"]
    assert titles("relaxing") == ["Cozy"]
    assert client.get("/recommendations", params={"mood": "nope"}, headers=auth_headers).status_code == 422

def test_games_can_be_sorted(client, db_session):
    db_session.add_all([
        Game(external_id=1200, title="Few Perfect", rating=10, rating_count=33, critic_score=7, released_date=date(2022, 1, 1)),
        Game(external_id=1201, title="Beloved", rating=9, rating_count=6000, critic_score=9, released_date=date(2013, 1, 1)),
        Game(external_id=1202, title="Average", rating=7, rating_count=500, released_date=date(2024, 1, 1)),
    ])
    db_session.commit()

    def titles(**params):
        return [g["title"] for g in client.get("/games", params=params).json()]

    assert titles() == ["Beloved", "Few Perfect", "Average"]
    assert titles(sort="popular") == ["Beloved", "Average", "Few Perfect"]
    assert titles(sort="newest") == ["Average", "Few Perfect", "Beloved"]
    assert titles(sort="critics") == ["Beloved", "Few Perfect", "Average"]
    assert titles(sort="title") == ["Average", "Beloved", "Few Perfect"]
    assert client.get("/games", params={"sort": "nope"}).status_code == 422


def test_random_sort_keeps_its_order_across_pages(client, db_session):
    db_session.add_all([Game(external_id=1300 + i, title=f"Game {i}") for i in range(30)])
    db_session.commit()

    def ids(seed, limit, offset=0):
        params = {"sort": "random", "seed": seed, "limit": limit, "offset": offset}
        return [g["id"] for g in client.get("/games", params=params).json()]

    assert ids(1, 15) + ids(1, 15, 15) == ids(1, 30)
    assert ids(1, 30) != ids(2, 30)