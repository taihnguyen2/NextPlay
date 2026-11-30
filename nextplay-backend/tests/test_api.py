"""
Integration tests: real HTTP requests through FastAPI, real SQL against the
nextplay_test Postgres database. Nothing is mocked here.
"""
from app.models import Game, UserGameStatus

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
