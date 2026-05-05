from typing import List
from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .base import Base

class Player(Base):
  __tablename__ = 'players'

  id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
  username: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
  
  games_as_white: Mapped[List["Game"]] = relationship(
    back_populates="white_player", foreign_keys="Game.white_player_id"
  )

  games_as_black: Mapped[List["Game"]] = relationship(
    back_populates="black_player", foreign_keys="Game.black_player_id"
  )