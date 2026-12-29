"""Shows how IGDB labels popular games, to decide which types to leave out."""
from collections import defaultdict

import httpx

from app.config import settings
from scripts.sync_igdb import IGDB_GAMES_URL, get_access_token

headers = {
    "Client-ID": settings.igdb_client_id,
    "Authorization": f"Bearer {get_access_token()}",
}


def ask(body: str) -> list[dict]:
    response = httpx.post(IGDB_GAMES_URL, headers=headers, content=body, timeout=30)
    response.raise_for_status()
    return response.json()


def label(game: dict) -> str:
    game_type = game.get("game_type", {})
    return f"{game_type.get('id')} {game_type.get('type')}"


FIELDS = "fields name, game_type.type;"
RULES = "rating != null & rating_count >= 20 & version_parent = null"

print("WITCHER GAMES")
for game in ask(f'{FIELDS} where name ~ *"witcher"* & {RULES}; limit 50;'):
    print(f"  {label(game):25} {game['name']}")

groups = defaultdict(list)
for offset in range(0, 5000, 500):
    for game in ask(f"{FIELDS} where {RULES}; sort rating_count desc; limit 500; offset {offset};"):
        groups[label(game)].append(game["name"])

print("\nALL TYPES")
for name, games in sorted(groups.items(), key=lambda item: -len(item[1])):
    print(f"\n{name}: {len(games)} games")
    for title in games[:12]:
        print(f"  - {title}")