from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from database import Base, Game, GameResult, Move, Player


DATABASE_URL = f"sqlite:///{(Path(__file__).resolve().parent / 'chess.db').as_posix()}"

engine = create_engine(
  DATABASE_URL,
  connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
  db = SessionLocal()
  try:
    yield db
  finally:
    db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
  Base.metadata.create_all(bind=engine)
  yield


app = FastAPI(
  title="Chess API",
  description="FastAPI backend for players, games, and moves.",
  version="0.1.0",
  lifespan=lifespan,
)

app.add_middleware(
  CORSMiddleware,
  allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ],
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)

DbSession = Annotated[Session, Depends(get_db)]


class PlayerCreate(BaseModel):
  username: str = Field(min_length=1, max_length=50)


class PlayerRead(BaseModel):
  model_config = ConfigDict(from_attributes=True)

  id: int
  username: str


class GameCreate(BaseModel):
  white_player_id: int
  black_player_id: int


class GameUpdate(BaseModel):
  result: GameResult = GameResult.ONGOING
  end_time: datetime | None = None


class GameRead(BaseModel):
  model_config = ConfigDict(from_attributes=True)

  id: int
  white_player_id: int
  black_player_id: int
  start_time: datetime
  end_time: datetime | None
  result: GameResult


class MoveCreate(BaseModel):
  move_number: int = Field(gt=0)
  notation: str = Field(min_length=1, max_length=10)


class MoveRead(BaseModel):
  model_config = ConfigDict(from_attributes=True)

  id: int
  game_id: int
  move_number: int
  notation: str
  timestamp: datetime


@app.get("/")
def root():
  return {"message": "Chess API is running"}


@app.get("/health")
def health_check():
  return {"status": "ok"}


@app.post("/players", response_model=PlayerRead, status_code=status.HTTP_201_CREATED)
def create_player(player_data: PlayerCreate, db: DbSession):
  player = Player(username=player_data.username)
  db.add(player)

  try:
    db.commit()
  except IntegrityError:
    db.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="Username already exists",
    )

  db.refresh(player)
  return player


@app.get("/players", response_model=list[PlayerRead])
def list_players(db: DbSession, skip: int = 0, limit: int = 100):
  return db.query(Player).offset(skip).limit(limit).all()


@app.get("/players/{player_id}", response_model=PlayerRead)
def get_player(player_id: int, db: DbSession):
  player = db.get(Player, player_id)
  if player is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Player not found")

  return player


@app.post("/games", response_model=GameRead, status_code=status.HTTP_201_CREATED)
def create_game(game_data: GameCreate, db: DbSession):
  if game_data.white_player_id == game_data.black_player_id:
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="White and black players must be different",
    )

  white_player = db.get(Player, game_data.white_player_id)
  black_player = db.get(Player, game_data.black_player_id)
  if white_player is None or black_player is None:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="One or both players were not found",
    )

  game = Game(
    white_player_id=game_data.white_player_id,
    black_player_id=game_data.black_player_id,
  )
  db.add(game)
  db.commit()
  db.refresh(game)
  return game


@app.get("/games", response_model=list[GameRead])
def list_games(db: DbSession, skip: int = 0, limit: int = 100):
  return db.query(Game).offset(skip).limit(limit).all()


@app.get("/games/{game_id}", response_model=GameRead)
def get_game(game_id: int, db: DbSession):
  game = db.get(Game, game_id)
  if game is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

  return game


@app.patch("/games/{game_id}", response_model=GameRead)
def update_game(game_id: int, game_data: GameUpdate, db: DbSession):
  game = db.get(Game, game_id)
  if game is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

  for field, value in game_data.model_dump(exclude_unset=True).items():
    setattr(game, field, value)

  db.commit()
  db.refresh(game)
  return game


@app.post("/games/{game_id}/moves", response_model=MoveRead, status_code=status.HTTP_201_CREATED)
def create_move(game_id: int, move_data: MoveCreate, db: DbSession):
  game = db.get(Game, game_id)
  if game is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

  move = Move(game_id=game_id, **move_data.model_dump())
  db.add(move)
  db.commit()
  db.refresh(move)
  return move


@app.get("/games/{game_id}/moves", response_model=list[MoveRead])
def list_game_moves(game_id: int, db: DbSession):
  game = db.get(Game, game_id)
  if game is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

  return (
    db.query(Move)
    .filter(Move.game_id == game_id)
    .order_by(Move.move_number, Move.id)
    .all()
  )


@app.delete("/games/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_game(game_id: int, db: DbSession):
  game = db.get(Game, game_id)
  if game is None:
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Game not found")

  db.delete(game)
  db.commit()
  return Response(status_code=status.HTTP_204_NO_CONTENT)
