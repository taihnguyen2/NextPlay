import httpx
from datetime import date, timedelta, datetime
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models import Game
from app.config import settings
from sqlalchemy import func

TWITCH_AUTH_URL = "https://id.twitch.tv/oauth2/token"
IGDB_GAMES_URL = "https://api.igdb.com/v4/games"

STORES = {
    "store.steampowered.com": "Steam",
    "gog.com": "GOG",
    "epicgames.com": "Epic Games",
    "playstation.com": "PlayStation",
    "xbox.com": "Xbox",
    "nintendo.com": "Nintendo",
}

def get_access_token() -> str:
    response = httpx.post(TWITCH_AUTH_URL, params={
        "client_id": settings.igdb_client_id,
        "client_secret": settings.igdb_client_secret,
        "grant_type": "client_credentials"
    })
    response.raise_for_status()
    return response.json()["access_token"]


def fetch_games(token: str, search: str, offset: int = 0, limit: int = 500) -> list[dict]:
    headers = {
        "Client-ID": settings.igdb_client_id,
        "Authorization": f"Bearer {token}"
    }
    # IGDB uses its own query language (IGDB Query Language / IGDB-QL)
    # The game_type list leaves out DLC (1), expansions (2), episodes (6), seasons (7),
    # packs (13) and updates (14), because they need another game to play.
    body = f"""
    fields name, game_type, genres.name, platforms.name, rating, rating_count,
           summary, first_release_date, cover.url, screenshots.url,
           themes.name, game_modes.name,
           involved_companies.developer, involved_companies.company.name,
           involved_companies.publisher, aggregated_rating, player_perspectives.name,
           similar_games, videos.name, videos.video_id, websites.url;
    where rating != null & {search} & version_parent = null
          & game_type = (0, 3, 4, 5, 8, 9, 10, 11, 12);
    sort rating_count desc;
    limit {limit};
    offset {offset};
    """
    response = httpx.post(IGDB_GAMES_URL, headers=headers, content=body, timeout=30)
    response.raise_for_status()
    return response.json()

def store_links(websites: list[dict]) -> list[dict]:
    links = {}
    for site in websites:
        for domain, name in STORES.items():
            if domain in site["url"]:
                links.setdefault(name, site["url"])
    return [{"name": name, "url": url} for name, url in links.items()]

EXPANDED_GAME = 10
EDITION_NAMES = ("enhanced edition", "game of the year", "director's cut", "complete edition")


def is_extra_edition(game_data: dict) -> bool:
    """True for a re-release like The Witcher: Enhanced Edition, but not Persona 5 Royal."""
    if game_data.get("game_type") != EXPANDED_GAME:
        return False
    title = game_data["name"].lower()
    return any(phrase in title for phrase in EDITION_NAMES)


MAIN_GAME = 0
REMAKE = 8


def is_repeat(game_data: dict, seen_titles: set[str]) -> bool:
    """True for a port, remaster or bundle whose title a more popular game already used.

    Main games and remakes are always kept, so Doom (1993) and Doom (2016) both stay.
    """
    title = game_data["name"].lower()
    already_seen = title in seen_titles
    seen_titles.add(title)
    return already_seen and game_data.get("game_type") not in (MAIN_GAME, REMAKE)


def upsert_game(db: Session, game_data: dict):
    existing = db.query(Game).filter(Game.external_id == game_data["id"]).first()

    genres = [g["name"] for g in game_data.get("genres", [])]
    platforms = [p["name"] for p in game_data.get("platforms", [])]
    themes = [t["name"] for t in game_data.get("themes", [])]
    game_modes = [m["name"] for m in game_data.get("game_modes", [])]
    perspectives = [p["name"] for p in game_data.get("player_perspectives", [])]

    screenshots = [
        "https:" + s["url"].replace("t_thumb", "t_screenshot_big") for s in game_data.get("screenshots", [])
    ]

    publisher = None
    for company in game_data.get("involved_companies", []):
        if company.get("publisher"):
            publisher = company["company"]["name"]
            break

    developer = None
    for company in game_data.get("involved_companies", []):
        if company.get("developer"):
            developer = company["company"]["name"]
            break

    trailer_id = None
    for video in game_data.get("videos", []):
        if "trailer" in video.get("name", "").lower():
            trailer_id = video["video_id"]
            break

    released = None
    if game_data.get("first_release_date"):
        released = date(1970, 1, 1) + timedelta(seconds=game_data["first_release_date"])
    cover_url = None
    if game_data.get("cover", {}).get("url"):
        cover_url = "https:" + game_data["cover"]["url"].replace("t_thumb", "t_cover_big")

    values = {
        "title": game_data["name"],
        "genres": genres,
        "platforms": platforms,
        "rating": game_data["rating"] / 10 if game_data.get("rating") else None,
        "released_date": released,
        "background_image": cover_url,
        "summary": game_data.get("summary"),
        "developer": developer,
        "screenshots": screenshots,
        "themes": themes,
        "game_modes": game_modes,
        "rating_count": game_data.get("rating_count"),
        "critic_score": game_data["aggregated_rating"] / 10 if game_data.get("aggregated_rating") else None,
        "similar_ids": game_data.get("similar_games", []),
        "links": store_links(game_data.get("websites", [])),
        "perspectives": perspectives,
        "publisher": publisher,
        "trailer_id": trailer_id,
        "last_synced_at": func.now()
    }
    if existing:
        for field, value in values.items():
            setattr(existing, field, value)
    else:
        db.add(Game(external_id=game_data["id"], **values))

def is_adult(game_data: dict) -> bool:
    return any(theme["name"] == "Erotic" for theme in game_data.get("themes", []))


def run_sync(max_games: int = 10000):
    a_year_ago = int((datetime.now() - timedelta(days=365)).timestamp())
    searches = {
        "popular": "rating_count >= 20",
        "recent": f"rating_count >= 3 & first_release_date > {a_year_ago}",
    }

    token = get_access_token()
    db = SessionLocal()
    seen_ids = set()
    seen_titles = set()
    skipped = 0
    try:
        for name, search in searches.items():
            for offset in range(0, max_games, 500):
                games = fetch_games(token, search, offset=offset)
                print(f"{name}: fetched {len(games)} games at offset {offset}")
                for game in games:
                    if game["id"] in seen_ids:
                        continue
                    seen_ids.add(game["id"])
                    if is_adult(game) or is_extra_edition(game) or is_repeat(game, seen_titles):
                        skipped += 1
                        continue
                    upsert_game(db, game)
                db.commit()
                if len(games) < 500:
                    break
        print(f"Saved {len(seen_ids) - skipped} games, skipped {skipped}")
    finally:
        db.close()


if __name__ == "__main__":
    run_sync()