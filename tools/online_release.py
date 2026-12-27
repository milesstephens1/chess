"""Stage only reviewed online sources in a new directory outside this checkout."""
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
FILES = [
    "client/package.json", "client/package-lock.json", "client/vite.online.ts",
    *("client/src/online/" + name for name in (
        "Account.tsx", "App.tsx", "Arcade.tsx", "Board.tsx", "Lobby.tsx", "Match.tsx",
        "Piece.tsx", "useArcade.ts",
        "Members.tsx", "index.html", "main.tsx", "online.css", "types.ts", "useMatch.ts")),
    *("server/online/" + name for name in (
        "accounts.py", "app.py", "clock.py", "games.py", "presence.py",
        "requirements.txt", "rules.py", "store.py")),
]


def stage(dest):
    dest = dest.resolve()
    if dest.is_relative_to(ROOT) or dest.exists():
        raise SystemExit("Choose a new directory outside this repository")
    for name in FILES:
        path = ROOT / name
        if not path.is_file() or path.resolve() != path:
            raise SystemExit(f"Missing or linked file: {name}")
    dest.mkdir()
    for name in FILES:
        target = dest / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, target)


if __name__ == "__main__":
    stage(Path(sys.argv[1]))
