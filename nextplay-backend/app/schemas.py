from pydantic import BaseModel, Field, EmailStr
from app.models import GameStatus

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)

class UserLogin(BaseModel):
    email: str
    password: str

class Preferences(BaseModel):
    preferred_genres: list[str]
    preferred_platforms: list[str]
    mood_tags: list[str]

class Game_Status_Update(BaseModel):
    status: GameStatus
    user_rating: int | None = Field(default=None, ge=1, le=10)