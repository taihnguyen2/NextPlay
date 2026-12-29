from fastapi import FastAPI, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import text, func
from app.database import get_db
from app.models import Game, User, UserPreferences, UserGameStatus, UserLikedGame
from app.schemas import UserCreate, UserLogin, Preferences, Game_Status_Update
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.scoring import score_game
from app.moods import MOODS, matches_mood

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar()
    return {"status": "ok", "db_check": result}

TYPICAL_RATING = 7.5
TRUSTED_COUNT = 100
rating_count = func.coalesce(Game.rating_count, 0)
fair_rating = (
    (Game.rating * rating_count + TYPICAL_RATING * TRUSTED_COUNT)
    / (rating_count + TRUSTED_COUNT)
)

SORTS = {
    "rating": fair_rating.desc().nulls_last(),
    "popular": Game.rating_count.desc().nulls_last(),
    "newest": Game.released_date.desc().nulls_last(),
    "critics": Game.critic_score.desc().nulls_last(),
    "title": Game.title.asc()
}

@app.get("/games")
def filter_games(
    genre: str | None = None, 
    platform: str | None = None, 
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=100),
    offset: int = 0,
    search: str | None = None,
    sort: str = "rating",
    seed: int = 0
):
    if sort == "random":
        order = func.md5(func.concat(Game.id, "-", seed))
    elif sort in SORTS:
        order = SORTS[sort]
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Unknown sort"
        )

    query = db.query(Game).order_by(order, Game.rating.desc().nulls_last(), Game.id)
    
    if genre:
        query = query.filter(Game.genres.any(genre))
    
    if platform:
        query = query.filter(Game.platforms.any(platform))

    if search:
        query = query.filter(Game.title.icontains(search, autoescape=True))

    result = query.offset(offset).limit(limit).all()
    return result

@app.post("/signup")
def signup(user: UserCreate, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == user.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    hashed = hash_password(user.password)
    new_user = User(email = user.email, password_hash = hashed)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"id": new_user.id, "email": new_user.email}

@app.post("/login")
def login(credentials: UserLogin, db : Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user:
        raise HTTPException (
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    verify = verify_password(credentials.password, user.password_hash)
    if not verify:
        raise HTTPException (
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail = "Incorrect email or password"
        )
    
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

@app.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"id": current_user.id, "email": current_user.email}

@app.get("/me/games")
def get_my_games(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    status_rows = db.query(UserGameStatus).filter(current_user.id == UserGameStatus.user_id).all()

    status_by_game = {row.game_id: row.status for row in status_rows}

    liked_rows = db.query(UserLikedGame).filter(current_user.id == UserLikedGame.user_id).all()
    liked_ids = {row.game_id for row in liked_rows}

    all_ids = set(status_by_game) | liked_ids

    games = db.query(Game).filter(Game.id.in_(all_ids)).order_by(Game.title).all()
    return [{"game": game, "status": status_by_game.get(game.id), "liked": game.id in liked_ids} for game in games]

@app.get("/me/games/{game_id}")
def get_my_game(
    game_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    status_row = db.query(UserGameStatus).filter(current_user.id == UserGameStatus.user_id, game_id == UserGameStatus.game_id).first()
    like_row = db.query(UserLikedGame).filter(current_user.id == UserLikedGame.user_id, game_id == UserLikedGame.game_id).first()

    return {
        "status": status_row.status if status_row else None,
        "liked": like_row is not None
    }

@app.post("/preferences")
def set_preferences(prefs: Preferences, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(UserPreferences).filter(current_user.id == UserPreferences.user_id).first()
    if existing:
        existing.preferred_genres = prefs.preferred_genres
        existing.mood_tags = prefs.mood_tags
        existing.preferred_platforms = prefs.preferred_platforms
        db.commit()
        saved_prefs = existing
    else:
        new_prefs = UserPreferences(user_id = current_user.id, preferred_genres = prefs.preferred_genres, mood_tags = prefs.mood_tags, preferred_platforms = prefs.preferred_platforms)
        db.add(new_prefs)
        db.commit()
        db.refresh(new_prefs)
        saved_prefs = new_prefs
    return saved_prefs

@app.get("/recommendations")
def get_recommendations(
    genre: str | None = None,
    platform: str | None = None,
    limit: int = Query(10, ge=1, le=100),
    offset: int = 0,
    search: str | None = None,
    mood: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if mood and mood not in MOODS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Unknown mood"
        )
    
    preferences = db.query(UserPreferences).filter(current_user.id == UserPreferences.user_id).first()

    if preferences is None:
        raise HTTPException(
            status_code = status.HTTP_400_BAD_REQUEST,
            detail = "User preferences not set"
        )

    status_rows = db.query(UserGameStatus).filter(current_user.id == UserGameStatus.user_id).all()
    status_by_game = {row.game_id: row.status for row in status_rows}

    game_ids = [
        game_id for game_id, game_status in status_by_game.items()
        if game_status in ("played", "not_interested")
    ]

    liked_games = db.query(UserLikedGame.game_id).filter(UserLikedGame.user_id == current_user.id).all()
    liked_ids = [row.game_id for row in liked_games]
    liked_game_rows = db.query(Game).filter(Game.id.in_(liked_ids)).all()
    liked_genres = set()
    for game in liked_game_rows:
        liked_genres.update(game.genres or [])

    query = db.query(Game.id, Game.genres, Game.platforms, Game.rating, Game.themes, Game.game_modes).filter(Game.id.notin_(game_ids + liked_ids))

    if genre:
        query = query.filter(Game.genres.any(genre))

    if platform:
        query = query.filter(Game.platforms.any(platform))

    if search:
        query = query.filter(Game.title.icontains(search, autoescape=True))

    candidate_games = query.order_by(Game.id).all()

    scored_games = []
    for game in candidate_games:
        if mood:
            tags = set(game.genres or []) | set(game.themes or []) | set(game.game_modes or [])
            if not matches_mood(tags, mood):
                continue

        score = score_game(
            game.genres,
            game.platforms,
            game.rating,
            preferences.preferred_genres,
            preferences.preferred_platforms,
            liked_genres
        )
        scored_games.append((score, game))

    scored_games.sort(key=lambda x: x[0], reverse=True)
    limit_games = scored_games[offset: offset + limit]
    page_ids = [game.id for score, game in limit_games]
    full_games = db.query(Game).filter(Game.id.in_(page_ids)).all()
    games_by_id = {game.id: game for game in full_games}

    return [
        {
            "game": games_by_id[game.id],
            "score": round(score),
            "liked": game.id in liked_ids,
            "status": status_by_game.get(game.id),
        }
        for score, game in limit_games
    ]

@app.post("/games/{game_id}/status")
def set_game_status(
    game_id: int,
    status_data: Game_Status_Update,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    game = db.get(Game, game_id)
    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )

    existing = db.query(UserGameStatus).filter(current_user.id == UserGameStatus.user_id, game_id == UserGameStatus.game_id).first()
    
    if existing:
        existing.status = status_data.status
        existing.user_rating = status_data.user_rating
        db.commit()
        saved_status = existing
    else:
        new_status = UserGameStatus(
            user_id = current_user.id,
            game_id = game_id,
            status = status_data.status,
            user_rating = status_data.user_rating
        )
        db.add(new_status)
        db.commit()
        db.refresh(new_status)
        saved_status = new_status
    
    
    return saved_status

@app.post("/games/{game_id}/like")
def like_game(
    game_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    game = db.get(Game, game_id)
    
    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )

    existing = db.query(UserLikedGame).filter(current_user.id == UserLikedGame.user_id, game_id == UserLikedGame.game_id).first()

    if existing is None:
        new_like = UserLikedGame(
            user_id = current_user.id,
            game_id = game_id
        )
        db.add(new_like)
        db.commit()

    return {"liked": True}

@app.delete("/games/{game_id}/like")
def unlike_game(
    game_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing = db.query(UserLikedGame).filter(current_user.id == UserLikedGame.user_id, game_id == UserLikedGame.game_id).first()

    if existing:
        db.delete(existing)
        db.commit()

    return {"liked": False}

@app.get("/preferences")
def get_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    preferences = db.query(UserPreferences).filter(UserPreferences.user_id == current_user.id).first()

    if preferences is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Preferences not set"
        )

    return preferences

@app.delete("/games/{game_id}/status")
def remove_game_status(
    game_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    existing = db.query(UserGameStatus).filter(current_user.id == UserGameStatus.user_id, game_id == UserGameStatus.game_id).first()

    if existing:
        db.delete(existing)
        db.commit()

    return {"status": None}

@app.get("/games/{game_id}")
def get_game(game_id: int, db: Session = Depends(get_db)):
    game = db.get(Game, game_id)

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )

    return game

@app.get("/games/{game_id}/similar")
def get_similar_games(game_id: int, db: Session = Depends(get_db)):
    game = db.query(Game).filter(Game.id == game_id).first()

    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found"
        )
    
    similar_games = db.query(Game).filter(Game.external_id.in_(game.similar_ids or [])).order_by(Game.rating_count.desc()).all()
    
    return similar_games