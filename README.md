# Local Chess Viewer

A local-only, display-only chess viewer. No authentication — run it only on a trusted local machine and never expose it publicly.

## Backend

Requires Python 3.14. From the `server/` directory:

```powershell
python -m venv "$env:TEMP\chess-venv"
& "$env:TEMP\chess-venv\Scripts\Activate.ps1"
python -m pip install -r requirements.txt
python -B -m unittest test_api
python -B -m uvicorn main:app
```

Then open http://127.0.0.1:8000/docs and POST `/players` twice, using a different `username` each time.

## Frontend

Requires Node 26 / npm 11. From the `client/` directory:

```sh
npm ci
node --test api.test.mjs
npm run lint
npm run build
npm run dev
```

Then open http://localhost:5173, click **New Game**, select **both White and Black**, and click **Start game**.

Optional configuration names only: `VITE_DB_HOST` and `VITE_PORT`.

## Use

The board is display-only and shows the matchup and move history. To record a move, POST `/games/{game_id}/moves` with `move_number` and `notation`, then click **Refresh moves**.

The API validates move shape only, not chess legality. There is no gameplay.

## Backup and Restore

Stop the server first. Back up and restore `server/chess.db` only while the server is offline. Never publish, commit, or share the tracked `client/.env` or any database file.

## Tempo online chess

### Local setup

Client:

```bash
cd client
npm ci
npm run build:online
```

Set these environment variables for the server:

- `DATABASE_URL` — connection string for an empty PostgreSQL database.
- `ALLOWED_ORIGIN` — `http://127.0.0.1:39201`
- `CHESS_STATIC_DIR` — `../client/dist/online`
- `CHESS_SETUP_TOKEN` — a random 32-byte URL-safe token.

Server:

```bash
cd server
pip install -r online/requirements.txt
python -B -m uvicorn online.app:app --port 39201
```

Use a single Uvicorn worker.

On first use, open `/#setup/TOKEN`, then remove `CHESS_SETUP_TOKEN` from the environment. Database migrations run automatically at startup.

Share an invite link from a game, then mark both players ready to start.

### Operator recovery

Run recovery only from the private server machine:

```bash
cd server
python -m online.recover
```

Before upgrading, take a secure PostgreSQL dump and restore it separately. Never publish the checkout.

### Local tests only

New API tests create their own temporary schema per test and drop only it, so no migration is needed, using a local `127.0.0.1/chess_test` PostgreSQL URL with no query parameters, with `CHESS_TEST_URL` and `DATABASE_URL` set to the same value. Require `CHESS_SETUP_TOKEN` to be a random token of at least 24 characters and set `ALLOWED_ORIGIN` to `http://127.0.0.1:39201`.

```bash
cd server
python -B -m unittest discover
```

The browser test `client/online.test.mjs` requires `playwright-core` and Microsoft Edge with a fresh, empty profile.

### Private Render deployment

Stage the release with `tools/online_release.py` into `NEW_DIR`. Build with:

```bash
npm --prefix client ci
npm --prefix client run build:online
pip install -r server/online/requirements.txt
```

Start with:

```bash
cd server
python -m uvicorn online.app:app --host 0.0.0.0 --port $PORT
```

Use the same environment variables, with `ALLOWED_ORIGIN` set to the exact HTTPS origin. Test the Neon branch URL with TLS required.
