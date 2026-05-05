from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from database import Base, Player, Game, Move, GameResult

engine = create_engine('sqlite:///./chess.db', echo=True)

Base.metadata.create_all(engine)


"""
orm syntax for db
Declare Players
p1 = Player(username="Magnus", rating=2850)
p2 = Player(username="Hikaru", rating=2780)

Create a game
game = Game(white_player=p1, black_player=p2)

Add moves
game.moves.append(Move(move_number=1, notation="e4"))
game.moves.append(Move(move_number=1, notation="e5"))
game.moves.append(Move(move_number=2, notation="Nf3"))

Save to DB
session.add_all([p1, p2, game])
session.commit()
"""