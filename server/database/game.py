from __future__ import annotations
from datetime import datetime
from typing import List, Optional
from sqlalchemy import Integer, DateTime, Enum, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .base import Base
import enum

class GameResult(enum.Enum):
  WHITE_WIN = "1-0"
  BLACK_WIN = "0-1"
  DRAW = "1/2-1/2"
  ONGOING = "ongoing"

class Game(Base):
  __tablename__ = "games"
  
  id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
  white_player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), nullable=False)
  black_player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), nullable=False)
  start_time: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
  end_time: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
  result: Mapped[GameResult] = mapped_column(Enum(GameResult), default=GameResult.ONGOING)

  white_player: Mapped["Player"] = relationship(
    back_populates="games_as_white", foreign_keys=[white_player_id]
  )
  black_player: Mapped["Player"] = relationship(
    back_populates="games_as_black", foreign_keys=[black_player_id]
  )
  moves: Mapped[List["Move"]] = relationship(back_populates="game", cascade="all, delete-orphan")