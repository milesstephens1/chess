"""Rebuild from the full move sequence so repetition history survives restarts."""
import chess


def replay(moves):
    board = chess.Board()
    for move in moves:
        if not move or move == "0000":
            raise ValueError("A legal move is required")
        board.push_uci(move)
    return board


def outcome(board):
    end = board.outcome()
    return end.result() if end else None

CONTROLS = {"unlimited": (0, 0), "1+0": (60, 0), "3+2": (180, 2),
            "5+0": (300, 0), "10+0": (600, 0), "15+10": (900, 10), "30+0": (1800, 0)}


def initial(control, white_host):
    seconds, increment = CONTROLS[control]
    return dict(control=control, whiteHost=white_host, remaining=[seconds, seconds],
                increment=increment, phase="lobby", ready=[], moves=[], notation=[],
                turn=0, since=None, result=None, reason=None, offer=None,
                absent={}, paused=False, checkpoint=None)


def finish(state, result, reason):
    state.update(result=result, reason=reason, phase="ended", offer=None)


def apply_move(state, move):
    board = replay(state["moves"])
    parsed = board.parse_uci(move)
    if not parsed:
        raise ValueError("Null move")
    state["notation"].append(board.san(parsed))
    board.push(parsed)
    state["moves"].append(parsed.uci())
    state["turn"] ^= 1
    end = board.outcome()
    if end:
        finish(state, end.result(), end.termination.name.lower().replace("_", " "))


def position(state):
    board = replay(state["moves"])
    return dict(fen=board.fen(), legal=[move.uci() for move in board.legal_moves],
                check=board.is_check(), claimable=board.can_claim_draw())
