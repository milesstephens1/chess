"""Run privately on the operator's machine with DATABASE_URL set."""
from getpass import getpass
import os

import psycopg
from .accounts import hasher


def main():
    with psycopg.connect(os.environ["DATABASE_URL"]) as db:
        founder = db.execute("SELECT id,username FROM members WHERE admin").fetchone()
        if not founder:
            raise SystemExit("No founder. Use initial setup.")
        if input("Confirm the founding username: ").strip().lower() != founder[1]:
            raise SystemExit("Cancelled")
        password = getpass("New password (12-128 characters): ")
        if not 12 <= len(password) <= 128 or password != getpass("Repeat password: "):
            raise SystemExit("Invalid or mismatched password")
        db.execute("UPDATE members SET password=%s WHERE id=%s AND admin",
                   (hasher.hash(password), founder[0]))
        db.execute("DELETE FROM sessions WHERE member=%s", (founder[0],))
        db.execute("DELETE FROM tickets WHERE issuer=%s OR reset_for=%s", (founder[0], founder[0]))


if __name__ == "__main__":
    main()
