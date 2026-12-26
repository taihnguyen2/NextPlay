"""Removes games left over from the old sync, which have no rating_count.

Keeps any game that a user has hearted or given a status.
Shows what it would delete by default. Add --delete to really delete.
"""
import sys

from app.database import SessionLocal, engine
from app.models import Game, UserGameStatus, UserLikedGame

db = SessionLocal()
try:
    old_games = db.query(Game).filter(
        Game.rating_count.is_(None),
        Game.id.notin_(db.query(UserGameStatus.game_id)),
        Game.id.notin_(db.query(UserLikedGame.game_id)),
    )
    print(f"Database: {engine.url.host}")
    print(f"All games: {db.query(Game).count()}")
    print(f"Old games to remove: {old_games.count()}")

    if "--delete" in sys.argv:
        deleted = old_games.delete(synchronize_session=False)
        db.commit()
        print(f"Deleted {deleted}. Games left: {db.query(Game).count()}")
    else:
        print("Nothing was deleted. Run again with --delete to remove them.")
finally:
    db.close()