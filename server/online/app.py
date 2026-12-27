import asyncio
import os
import time
from collections import deque
from contextlib import asynccontextmanager
from threading import Lock
from urllib.parse import urlsplit
from fastapi import FastAPI, Request, Response, WebSocket
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from psycopg.errors import UniqueViolation
from . import accounts, store, games
from .accounts import require
from .presence import Presence


class Action(BaseModel):
    model_config = ConfigDict(extra="forbid", str_max_length=256)
    username: str = ""
    password: str = ""
    token: str = ""
    match: str = ""
    control: str = "10+0"
    version: int = Field(default=-1, ge=-1)
    move: str = ""


@asynccontextmanager
async def lifespan(app):
    origin = os.environ["ALLOWED_ORIGIN"]
    require(origin.startswith("https://") or urlsplit(origin).hostname in ("localhost", "127.0.0.1"))
    app.state.origin = origin
    app.state.presence = Presence()
    app.state.loop = asyncio.get_running_loop()
    app.state.pool = store.connect()
    await asyncio.to_thread(games.tick, app.state.pool, set(), True)
    worker = asyncio.create_task(maintain(app.state))
    try:
        yield
    finally:
        worker.cancel()
        await asyncio.gather(worker, return_exceptions=True)
        app.state.pool.close()


async def maintain(state):
    active = False
    previous = set()
    recovering = False
    while True:
        await asyncio.sleep(0.5)
        online = state.presence.connected()
        if not active and not recovering and online == previous and not state.presence.dirty:
            continue
        state.presence.dirty = False
        previous = online
        try:
            active, changed = await asyncio.to_thread(games.tick, state.pool, online, recovering)
            if recovering:
                state.presence.dirty = True
            recovering = False
            if changed:
                state.presence.notify(changed)
        except Exception:
            recovering = True
            await asyncio.sleep(1)

app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
attempts = deque()
guard = Lock()


@app.websocket("/live")
async def socket(ws: WebSocket):
    await app.state.presence.serve(ws, app.state.pool, app.state.origin)


def throttle(request):
    now = time.monotonic()
    ip = request.client.host
    with guard:
        while attempts and attempts[0][0] < now - 60:
            attempts.popleft()
        require(len(attempts) < 200 and sum(addr == ip for _,addr in attempts) < 40,
                "Please wait before trying again", 429)
        attempts.append((now, ip))


@app.exception_handler(UniqueViolation)
async def conflict(request, exc):
    return Response('{"detail":"Already taken"}', status_code=409, media_type="application/json")


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return Response('{"detail":"Invalid request"}', status_code=422, media_type="application/json")


@app.get("/api/state")
def state(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    with app.state.pool.connection() as db:
        me = accounts.actor(db, request.cookies.get("session", ""))
        require(me, "Sign in", 401)
        members = db.execute("SELECT username,disabled FROM members WHERE NOT admin ORDER BY username").fetchall() if me["admin"] else []
        tickets = db.execute("""
            SELECT t.token AS id, m.username AS issuer,
              CASE WHEN reset_for IS NOT NULL THEN 'password reset'
                   WHEN match_id IS NOT NULL THEN 'game invite'
                   ELSE 'registration' END AS kind
            FROM tickets t JOIN members m ON t.issuer=m.id
            WHERE t.expires>now() ORDER BY t.expires DESC
        """).fetchall() if me["admin"] else []
        return {"me": me, "members": members, "tickets": tickets,
                "matches": games.matches(db, me["id"]), "now": time.time()}


@app.post("/api/{action}")
def command(action: str, data: Action, request: Request, response: Response):
    require(request.headers.get("origin") == app.state.origin)
    response.headers["Cache-Control"] = "no-store"
    cookie = request.cookies.get("session", "")
    result = {"success": True}
    audience = None
    with app.state.pool.connection() as db:
        if action in {"setup", "login", "register", "recover"}:
            throttle(request)
            uid, match = accounts.authenticate(db, action, data, response, cookie,
                                                app.state.origin.startswith("https://"))
            if match:
                result.update(games.join(db, uid, match))
        elif action == "logout":
            db.execute("DELETE FROM sessions WHERE token=%s", (accounts.digest(cookie),))
            response.delete_cookie("session")
        else:
            me = accounts.actor(db, cookie)
            require(me, "Sign in", 401)
            if action == "create":
                result.update(games.create(db, me["id"], data))
            elif action == "join":
                result.update(games.accept(db, me["id"], data))
            elif action in {"ready", "move", "abandon", "resign", "accept", "decline", "offer", "claim"}:
                audience = games.action(db, me["id"], action, data, app.state.presence.connected())
            else:
                result.update(accounts.manage(db, me, action, data))
    app.state.presence.dirty = True
    app.state.loop.call_soon_threadsafe(app.state.presence.notify, audience)
    return result


if os.getenv("CHESS_STATIC_DIR"):
    app.mount("/", StaticFiles(directory=os.environ["CHESS_STATIC_DIR"], html=True))
