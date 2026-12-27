"""Account operations run inside the request transaction."""
import hashlib
import os
import re
import secrets
from datetime import timedelta
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import HTTPException

hasher = PasswordHasher(memory_cost=19456, time_cost=2, parallelism=1)
dummy = hasher.hash(secrets.token_urlsafe())


def require(condition, message="Access denied", code=403):
    if not condition:
        raise HTTPException(code, message)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def actor(db, cookie):
    return db.execute("""
        SELECT m.id,m.username,m.admin FROM sessions s JOIN members m ON m.id=s.member
        WHERE s.token=%s AND s.expires>now() AND NOT m.disabled
    """, (digest(cookie),)).fetchone()


def issue(db, issuer, reset=None, match=None):
    raw = secrets.token_urlsafe(32)
    db.execute("INSERT INTO tickets VALUES (%s,%s,%s,%s,now()+%s)",
               (digest(raw), issuer, reset, match, timedelta(minutes=30) if reset else timedelta(days=1)))
    return raw


def consume(db, token, reset=False):
    row = db.execute("""
        DELETE FROM tickets WHERE token=%s AND expires>now()
        AND (reset_for IS NOT NULL)=%s RETURNING *
    """, (digest(token), reset)).fetchone()
    require(row, "Invalid or expired link")
    return row


def authenticate(db, action, data, response, cookie, secure):
    name = data.username.lower()
    password = data.password
    require(12 <= len(password) <= 128, "Use 12 to 128 password characters", 400)
    if action != "recover":
        require(re.fullmatch("[a-z0-9_]{3,24}", name), "Use 3-24 letters, numbers or underscores", 400)
    match = None
    if action == "login":
        row = db.execute("SELECT * FROM members WHERE username=%s FOR UPDATE", (name,)).fetchone()
        try:
            hasher.verify(row["password"] if row else dummy, password)
        except VerifyMismatchError:
            raise HTTPException(401, "Invalid login")
        require(row and not row["disabled"], "Invalid login", 401)
        uid = row["id"]
    elif action == "recover":
        uid = consume(db, data.token, True)["reset_for"]
        row = db.execute("UPDATE members SET password=%s WHERE id=%s AND NOT disabled RETURNING id",
                         (hasher.hash(password), uid)).fetchone()
        require(row)
        db.execute("DELETE FROM sessions WHERE member=%s", (uid,))
        db.execute("DELETE FROM tickets WHERE reset_for=%s", (uid,))
    else:
        if action == "setup":
            key = os.environ.get("CHESS_SETUP_TOKEN", "")
            require(len(key) >= 24 and secrets.compare_digest(key.encode(), data.token.encode()))
            db.execute("SELECT pg_advisory_xact_lock(286520)")
            require(not db.execute("SELECT 1 FROM members LIMIT 1").fetchone(), "Already initialized")
        else:
            match = consume(db, data.token)["match_id"]
        uid = db.execute("INSERT INTO members(username,password,admin) VALUES (%s,%s,%s) RETURNING id",
                         (name, hasher.hash(password), action == "setup")).fetchone()["id"]
    token = secrets.token_urlsafe(32)
    db.execute("DELETE FROM sessions WHERE token=%s OR expires<=now()", (digest(cookie),))
    db.execute("INSERT INTO sessions(token,member) VALUES(%s,%s)", (digest(token), uid))
    response.set_cookie("session", token, secure=secure, httponly=True, samesite="lax", max_age=604800)
    return uid, match


def manage(db, me, action, data):
    uid = me["id"]
    if action == "invite":
        return {"token": issue(db, uid)}
    require(me["admin"])
    if action == "revoke":
        db.execute("DELETE FROM tickets WHERE token=%s", (data.token,))
        return {}
    row = db.execute("SELECT id,admin FROM members WHERE username=%s FOR UPDATE",
                     (data.username.lower(),)).fetchone()
    require(row and not row["admin"], "Choose a member", 400)
    target = row["id"]
    if action == "reset":
        db.execute("DELETE FROM tickets WHERE reset_for=%s", (target,))
        return {"token": issue(db, uid, reset=target)}
    require(action in {"disable", "enable"}, "Unknown action", 404)
    db.execute("UPDATE members SET disabled=%s WHERE id=%s", (action == "disable", target))
    if action == "disable":
        db.execute("DELETE FROM sessions WHERE member=%s", (target,))
        db.execute("DELETE FROM tickets WHERE issuer=%s OR reset_for=%s", (target,target))
    return {}
