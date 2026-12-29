"""Removes games that the latest sync no longer includes.

Every sync updates last_synced_at, so a game with an old date was left out.
Keeps any game that a user has hearted or given a status.
Shows what it would delete by default. Add --delete to really delete.
If you synced twice within an hour, add --minutes 1.
"""
import argparse
from datetime import timedelta

from sqlalchemy import func

from app.database import SessionLocal, engine
from app.models import Game, UserGameStatus, UserLikedGame

parser = argparse.ArgumentParser()
parser.add_argument("--delete", action="store_true")
parser.add_argument("--minutes", type=int, default=60)
args = parser.parse_args()

db = SessionLocal()
try:
    total = db.query(Game).count()
    latest_sync = db.query(func.max(Game.last_synced_at)).scalar()
    old_games = db.query(Game).filter(
        Game.last_synced_at < latest_sync - timedelta(minutes=args.minutes),
        Game.id.notin_(db.query(UserGameStatus.game_id)),
        Game.id.notin_(db.query(UserLikedGame.game_id)),
    )
    to_remove = old_games.count()

    print(f"Database: {engine.url.host}")
    print(f"Latest sync: {latest_sync}")
    print(f"All games: {total}")
    print(f"Games to remove: {to_remove}")
    for game in old_games.order_by(Game.rating_count.desc().nulls_last()).limit(10):
        print(f"  - {game.title}")

    if to_remove > total / 2:
        print("That is more than half of your games, so nothing was deleted. Did the sync finish?")
    elif args.delete:
        old_games.delete(synchronize_session=False)
        db.commit()
        print(f"Deleted {to_remove}. Games left: {db.query(Game).count()}")
    else:
        print("Nothing was deleted. Run again with --delete to remove them.")
finally:
    db.close()