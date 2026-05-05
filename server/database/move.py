from datetime import datetime
from sqlalchemy import Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .base import Base

class Move(Base):
  __tablename__ = "moves"

  id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
  game_id: Mapped[int] = mapped_column(ForeignKey("games.id"), nullable=False)
  move_number: Mapped[int] = mapped_column(Integer, nullable=False)
  notation: Mapped[str] = mapped_column(String(10), nullable=False)
  timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

  game: Mapped["Game"] = relationship(back_populates="moves")