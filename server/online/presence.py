"""One event loop for the free single-instance deployment.

Socket events invalidate snapshots. Clients can only fetch their own games,
so a stale subscription cannot reveal moves after a session is revoked.
"""
import asyncio
from collections import defaultdict
from fastapi import WebSocketDisconnect
from .accounts import actor


class Presence:
    def __init__(self):
        self.clients = defaultdict(dict)
        self.dirty = True

    def notify(self, users=None):
        for uid in list(self.clients) if users is None else users:
            for event in self.clients.get(uid, {}).values():
                event.set()

    def connected(self):
        return frozenset(self.clients)

    async def serve(self, socket, pool, origin):
        if socket.headers.get("origin") != origin:
            return await socket.close(code=1008)
        cookie = socket.cookies.get("session", "")

        def identity():
            with pool.connection() as db:
                return actor(db, cookie)

        user = await asyncio.to_thread(identity)
        if not user:
            return await socket.close(code=1008)
        uid = user["id"]
        await socket.accept()
        event = asyncio.Event()
        self.clients[uid][socket] = event
        event.set()

        async def receive():
            while True:
                if await asyncio.wait_for(socket.receive_text(), 30) != "ping":
                    return

        reader = asyncio.create_task(receive())
        next_ping = asyncio.get_running_loop().time() + 12
        try:
            while True:
                waiter = asyncio.create_task(event.wait())
                delay = max(0, next_ping - asyncio.get_running_loop().time())
                done, _ = await asyncio.wait([reader, waiter], timeout=delay,
                                             return_when=asyncio.FIRST_COMPLETED)
                waiter.cancel()
                if reader in done:
                    break
                if event.is_set():
                    event.clear()
                    await socket.send_text("refresh")
                if asyncio.get_running_loop().time() >= next_ping:
                    if not await asyncio.to_thread(identity):
                        await socket.close(code=1008)
                        break
                    await socket.send_text("ping")
                    next_ping = asyncio.get_running_loop().time() + 12
        except (WebSocketDisconnect, OSError):
            pass
        finally:
            reader.cancel()
            await asyncio.gather(reader, return_exceptions=True)
            del self.clients[uid][socket]
            if not self.clients[uid]:
                del self.clients[uid]
