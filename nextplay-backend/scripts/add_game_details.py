"""Adds the game detail columns to an existing games table. Safe to run more than once."""
from sqlalchemy import text
from app.database import engine

COLUMNS = {
    "summary": "TEXT",
    "developer": "VARCHAR",
    "screenshots": "VARCHAR[]",
    "themes": "VARCHAR[]",
    "game_modes": "VARCHAR[]",
    "rating_count": "INTEGER",
    "trailer_id": "VARCHAR",
    "publisher": "VARCHAR",
    "critic_score": "NUMERIC(3, 1)",
    "perspectives": "VARCHAR[]",
    "similar_ids": "INTEGER[]",
    "links": "JSON",
}

with engine.begin() as connection:
    for name, column_type in COLUMNS.items():
        connection.execute(text(f"ALTER TABLE games ADD COLUMN IF NOT EXISTS {name} {column_type}"))

print(f"Games table is ready on {engine.url.host}")