"""Server seconds are authoritative. Remaining time is anchored at turn start."""
from .rules import finish, replay


def abandonable(s, side, now):
    if s["paused"] or s["phase"] != "active":
        return False
    if len(s["moves"]) < 2:
        return s["turn"] != side and now - s["since"] > 30
    lost = s["absent"].get(str(1-side))
    return s["control"] == "unlimited" and lost is not None and now - lost >= 120


def advance(s, now):
    if s["phase"] != "active" or s["paused"] or s["control"] == "unlimited":
        return
    side = s["turn"]
    if now - s["since"] >= s["remaining"][side]:
        s["remaining"][side] = 0
        winner = 1 - side
        board = replay(s["moves"])
        draw = board.has_insufficient_material(winner == 0)
        finish(s, "1/2-1/2" if draw else ("1-0" if winner == 0 else "0-1"), "timeout")


def pause(s):
    if s["phase"] == "active" and not s["paused"]:
        s["paused"] = True
        s["absent"] = {}
    if s["phase"] == "countdown" or s["phase"] == "lobby":
        s.update(phase="lobby", ready=[], since=None)


def resume(s, now):
    s["since"] += max(0, now - s["checkpoint"])
    s.update(paused=False, absent={}, checkpoint=now)
