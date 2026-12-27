"""A row lock serializes a match. Only committed versions are visible to clients."""
import time
from copy import deepcopy
from .clock import advance, abandonable, pause, resume
from .rules import finish, replay
from uuid import UUID, uuid4
import secrets
from psycopg.types.json import Jsonb
from .accounts import consume, issue, require
from .rules import CONTROLS, initial, apply_move, position


def lock(db, match):
    try:
        key = UUID(str(match))
    except ValueError:
        require(False, "Invalid match", 400)
    row = db.execute("SELECT * FROM matches WHERE id=%s FOR UPDATE", (key,)).fetchone()
    require(row, "Match unavailable", 404)
    return row


def save(db, row):
    db.execute("UPDATE matches SET state=%s,guest=%s,version=version+1 WHERE id=%s",
               (Jsonb(row["state"]), row["guest"], row["id"]))


def create(db, uid, data):
    require(data.control in CONTROLS, "Unknown clock", 400)
    target = None
    if data.username:
        player = db.execute("SELECT id FROM members WHERE username=%s AND NOT disabled",
                            (data.username.lower(),)).fetchone()
        require(player and player["id"] != uid, "Choose another member", 400)
        target = player["id"]
    key = uuid4()
    state = initial(data.control, bool(secrets.randbits(1)))
    db.execute("INSERT INTO matches(id,host,target,state) VALUES(%s,%s,%s,%s)",
               (key, uid, target, Jsonb(state)))
    result = {"match": str(key)}
    if not target:
        result["token"] = issue(db, uid, match=key)
    return result


def join(db, uid, key):
    row = lock(db, key)
    require(row["host"] != uid and row["guest"] is None and row["target"] in (None, uid))
    require(row["state"]["phase"] == "lobby")
    require(db.execute("SELECT 1 FROM members WHERE id=%s AND NOT disabled", (row["host"],)).fetchone())
    row["guest"] = uid
    save(db, row)
    return {"match": str(key)}


def accept(db, uid, data):
    if data.token:
        key = consume(db, data.token)["match_id"]
        require(key)
    else:
        key = data.match
        require(lock(db, key)["target"] == uid)
    return join(db, uid, key)


def record_move(db, row, move):
    s = row["state"]
    try:
        apply_move(s, move)
    except ValueError:
        require(False, "Illegal move", 400)
    db.execute("INSERT INTO turns VALUES (%s,%s,%s,%s)",
               (row["id"], len(s["moves"]), move, s["notation"][-1]))


def matches(db, uid):
    rows = db.execute("""
        SELECT g.*,h.username AS creator,coalesce(p.username,t.username) AS opponent
        FROM matches g JOIN members h ON g.host=h.id
        LEFT JOIN members p ON g.guest=p.id LEFT JOIN members t ON g.target=t.id
        WHERE %s IN (g.host,g.guest,g.target) AND
        (g.guest IS NOT NULL OR g.target IS NOT NULL OR EXISTS
          (SELECT 1 FROM tickets WHERE match_id=g.id AND expires>now()))
    """, (uid,)).fetchall()
    result = []
    for row in rows:
        s = row["state"]
        if s["paused"] and s["control"] != "unlimited":
            # Send the frozen time without changing the stored turn anchor.
            side = s["turn"]
            s["remaining"][side] -= max(0, s["checkpoint"] - s["since"])
        names = [row["creator"], row["opponent"]]
        if not s["whiteHost"]:
            names.reverse()
        result.append(dict(s, id=str(row["id"]), version=row["version"], names=names,
                           side=int((uid == row["host"]) != s["whiteHost"]),
                           invited=row["target"] == uid and not row["guest"],
                           joined=bool(row["guest"]), **position(s)))
    return result

def seats(row):
    ids = [row["host"], row["guest"]]
    return ids if row["state"]["whiteHost"] else ids[::-1]


def ready(row, uid, connected, now):
    s = row["state"]
    require(s["phase"] == "lobby" and row["guest"] and uid in connected, "Join the lobby first", 409)
    if uid not in s["ready"]:
        s["ready"].append(uid)
    if all(user in s["ready"] and user in connected for user in seats(row)):
        s.update(phase="countdown", since=now+3)


def presence(row, connected, now):
    s = row["state"]
    users = seats(row)
    if s["phase"] in ("lobby", "countdown"):
        s["ready"] = [uid for uid in s["ready"] if uid in connected]
        if s["phase"] == "countdown":
            if not all(uid in connected for uid in users):
                s.update(phase="lobby", ready=[], since=None)
            elif now >= s["since"]:
                s.update(phase="active", checkpoint=s["since"])
    if s["phase"] == "active":
        for side, uid in enumerate(users):
            if uid in connected:
                s["absent"].pop(str(side), None)
            else:
                s["absent"].setdefault(str(side), now)

def action(db, uid, name, data, online):
    row = lock(db, data.match)
    users = seats(row)
    require(uid in users and uid in online)
    s = row["state"]
    side = users.index(uid)
    now = time.time()
    presence(row, online, now)
    if name == "ready":
        ready(row, uid, online, now)
    else:
        require(s["phase"] == "active" and not s["paused"], "Match is not active", 409)
        require(row["version"] == data.version, "Position changed. Please try again.", 409)
        advance(s, now)
        if s["phase"] == "ended":
            save(db, row)
            return users
        if name == "move":
            require(s["turn"] == side, "Wait for your turn", 409)
            record_move(db, row, data.move)
            if s["control"] != "unlimited":
                s["remaining"][side] += s["increment"] - (now - s["since"])
            if s["offer"] != side:
                s["offer"] = None
            s["since"] = now
        elif name == "resign":
            finish(s, "0-1" if side == 0 else "1-0", "resignation")
        elif name == "abandon":
            require(abandonable(s, side, now), "Cannot abandon now", 409)
            finish(s, "*", "abandoned")
        elif name == "offer":
            require(s["offer"] is None, "Draw already offered", 409)
            s["offer"] = side
        elif name in ("accept", "decline"):
            require(s["offer"] == 1-side, "No draw offer", 409)
            s["offer"] = None
            if name == "accept":
                finish(s, "1/2-1/2", "agreement")
        elif name == "claim":
            require(s["turn"] == side and replay(s["moves"]).can_claim_draw())
            finish(s, "1/2-1/2", "draw claimed")
        else:
            require(False, "Unknown action", 404)
        s["checkpoint"] = now
    save(db, row)
    return users


def tick(pool, online, startup=False):
    """Serialize with moves. Clock checkpoints alone do not invalidate a turn."""
    changed = set()
    with pool.connection() as db:
        rows = db.execute("""
            SELECT * FROM matches WHERE guest IS NOT NULL AND state->>'phase'<>'ended'
            ORDER BY id FOR UPDATE
        """).fetchall()
        now = time.time()
        active = False
        for row in rows:
            s = row["state"]
            old = deepcopy(s)
            if startup:
                pause(s)
            elif s["paused"]:
                if all(uid in online for uid in seats(row)):
                    resume(s, now)
            else:
                presence(row, online, now)
                advance(s, now)
            active |= s["phase"] in ("active","countdown") and not s["paused"]
            if old != s:
                if not s["paused"] and s["phase"] == "active":
                    s["checkpoint"] = now
                save(db, row)
                changed.update(seats(row))
            elif s["phase"] == "active" and not s["paused"] and now-s["checkpoint"] >= 3:
                s["checkpoint"] = now
                db.execute("UPDATE matches SET state=%s WHERE id=%s", (Jsonb(s),row["id"]))
    return active, changed
