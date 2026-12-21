"""
Integration tests: real HTTP requests through FastAPI, real SQL against the
nextplay_test Postgres database. Nothing is mocked here.
"""
from app.models import Game, UserGameStatus
from app.models import Game, UserGameStatus, UserLikedGame

CREDS = {"email": "tai@example.com", "password": "supersecret"}


# ---------- Auth ----------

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


# ---------- Recommendations ----------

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

# ---------- Likes ----------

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
    assert db_session.query(UserLikedGame).count() == 1   # liking twice doesn't duplicate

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
    assert "Liked Puzzle" not in after          # hearted games are excluded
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

# ---------- Filters ----------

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