import os
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

SCHEMA = """
CREATE TABLE members(
 id serial PRIMARY KEY, username text UNIQUE NOT NULL, password text NOT NULL,
 admin boolean NOT NULL DEFAULT false, disabled boolean NOT NULL DEFAULT false);
CREATE UNIQUE INDEX founder ON members(admin) WHERE admin;
CREATE TABLE sessions(
 token text PRIMARY KEY, member int NOT NULL REFERENCES members,
 expires timestamptz NOT NULL DEFAULT now()+interval '7 days');
CREATE TABLE matches(
 id uuid PRIMARY KEY, host int NOT NULL REFERENCES members,
 guest int REFERENCES members, target int REFERENCES members,
 state jsonb NOT NULL, version bigint NOT NULL DEFAULT 0,
 CHECK(host<>guest AND host<>target AND (target IS NULL OR guest IS NULL OR guest=target)));
CREATE TABLE tickets(
 token text PRIMARY KEY, issuer int REFERENCES members NOT NULL,
 reset_for int REFERENCES members, match_id uuid UNIQUE REFERENCES matches,
 expires timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 CHECK(reset_for IS NULL OR match_id IS NULL));
CREATE TABLE turns(
 match_id uuid REFERENCES matches, ply integer CHECK(ply>0),
 uci text NOT NULL, notation text NOT NULL, PRIMARY KEY(match_id,ply));
"""

def connect():
    pool = ConnectionPool(os.environ["DATABASE_URL"], open=True, min_size=0, max_size=6,
                          timeout=10, kwargs={"row_factory": dict_row})
    with pool.connection() as db:
        db.execute("SELECT pg_advisory_xact_lock(286519)")
        db.execute("CREATE TABLE IF NOT EXISTS migrations(version int PRIMARY KEY)")
        if not db.execute("SELECT 1 FROM migrations WHERE version=1").fetchone():
            db.execute(SCHEMA)
            db.execute("INSERT INTO migrations VALUES(1)")
    return pool
