import os
import unittest
from urllib.parse import urlparse

import psycopg
from starlette.testclient import TestClient

import online.app


BASE_URL = "http://127.0.0.1:39201"
PASSWORD = "long-password123"


def _is_test_database(url):
    if not url:
        return False
    if os.environ.get("CHESS_TEST_URL") != os.environ.get("DATABASE_URL"):
        return False
    if os.environ.get("CHESS_TEST_URL") != url:
        return False
    try:
        parsed = urlparse(url)
        info = psycopg.conninfo.conninfo_to_dict(url)
    except Exception:
        return False
    return (
        parsed.scheme in ("postgres", "postgresql")
        and parsed.hostname == "127.0.0.1"
        and parsed.path == "/chess_test"
        and not parsed.query
        and not parsed.fragment
        and info.get("host") == "127.0.0.1"
        and info.get("dbname") == "chess_test"
    )


TEST_DATABASE = _is_test_database(os.environ.get("DATABASE_URL", ""))


@unittest.skipUnless(TEST_DATABASE, "Requires a dedicated local chess_test database")
class AccountTests(unittest.TestCase):
    def setUp(self):
        import uuid

        from fastapi.testclient import TestClient

        original_url = os.environ["DATABASE_URL"]
        schema = "test_" + uuid.uuid4().hex
        with psycopg.connect(original_url, autocommit=True) as conn:
            conn.execute(psycopg.sql.SQL("CREATE SCHEMA {}").format(psycopg.sql.Identifier(schema)))
        def _cleanup():
            os.environ["DATABASE_URL"] = original_url
            with psycopg.connect(original_url, autocommit=True) as conn:
                conn.execute(psycopg.sql.SQL("DROP SCHEMA {} CASCADE").format(psycopg.sql.Identifier(schema)))
        self.addCleanup(_cleanup)

        os.environ["DATABASE_URL"] = psycopg.conninfo.make_conninfo(
            original_url,
            options="-csearch_path=" + schema,
        )
        self.client = TestClient(
            online.app.app,
            base_url=BASE_URL,
            headers={"origin": BASE_URL},
        )

    def post(self, action, payload=None):
        response = self.client.post(f"/api/{action}", json=payload or {})
        if response.status_code >= 400:
            return {"success": False}
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_accounts(self):
        with self.client:
            response = self.client.get("/api/state")
            self.assertFalse(response.json().get("success", response.status_code == 200))

            result = self.post("setup", {"username": "alice", "password": PASSWORD, "token": os.environ["CHESS_SETUP_TOKEN"]})
            self.assertTrue(result["success"])

            result = self.post("setup", {"username": "mallory", "password": PASSWORD, "token": os.environ["CHESS_SETUP_TOKEN"]})
            self.assertFalse(result["success"])

            result = self.post("invite", {})
            self.assertTrue(result["success"])
            invite_token = result["token"]
            self.assertTrue(invite_token)

            result = self.post("logout", {})
            self.assertTrue(result["success"])

            result = self.post("register", {"username": "bob", "password": PASSWORD, "token": invite_token})
            self.assertTrue(result["success"])

            result = self.post("reset", {"username": "alice"})
            self.assertFalse(result["success"])

            result = self.post("logout", {})
            self.assertTrue(result["success"])

            result = self.post("register", {"username": "sam", "password": PASSWORD, "token": invite_token})
            self.assertFalse(result["success"])

    def test_recovery(self):
        with self.client:
            result = self.post("setup", dict(username="alice", password=PASSWORD, token=os.environ["CHESS_SETUP_TOKEN"]))
            self.assertTrue(result.get("success"), result)

            result = self.post("invite", {})
            self.assertTrue(result.get("success"), result)
            invite_token = result["token"]

            member = TestClient(online.app.app, base_url=BASE_URL, headers={"origin": BASE_URL})
            response = member.post('/api/register', json=dict(username='bob', password=PASSWORD, token=invite_token))
            self.assertEqual(response.status_code, 200, response.text)
            self.assertTrue(response.json().get("success"), response.text)

            response = member.post('/api/disable', json=dict(username='alice'))
            self.assertIn(response.status_code, (401, 403), response.text)
            self.assertFalse(response.json().get("success", False), response.text)

            result = self.post("reset", dict(username='bob'))
            self.assertTrue(result.get("success"), result)
            reset_token = result["token"]

            recovery = TestClient(online.app.app, base_url=BASE_URL, headers={"origin": BASE_URL})
            response = recovery.post('/api/recover', json=dict(password=PASSWORD, token=reset_token))
            self.assertEqual(response.status_code, 200, response.text)
            self.assertTrue(response.json().get("success"), response.text)

            self.assertEqual(member.get('/api/state').status_code, 401)

            response = recovery.post('/api/recover', json=dict(password=PASSWORD, token=reset_token))
            self.assertNotEqual(response.status_code, 200, response.text)
            self.assertFalse(response.json().get("success", False), response.text)

            result = self.post("disable", dict(username='bob'))
            self.assertTrue(result.get("success"), result)
            result = self.post("enable", dict(username='bob'))
            self.assertTrue(result.get("success"), result)

            result = self.post("invite", {})
            self.assertTrue(result.get("success"), result)

            raw = result["token"]
            state = self.client.get('/api/state').json()
            self.assertIn("tickets", state)
            self.assertTrue(state["tickets"], state)
            ticket_id = state["tickets"][0]["id"]

            result = self.post("revoke", {"token": ticket_id})
            self.assertTrue(result.get("success"), result)

            assert member.post('/api/register', json=dict(username='carol', password=PASSWORD, token=raw)).status_code == 403

            result = self.post("login", dict(username='bob', password=PASSWORD))
            self.assertTrue(result.get("success"), result)

            with psycopg.connect(os.environ["DATABASE_URL"]) as connection:
                with connection.cursor() as cursor:
                    cursor.execute("UPDATE sessions SET expires = now() - interval '1 second'")
                connection.commit()

            self.assertEqual(self.client.get('/api/state').status_code, 401)


if __name__ == "__main__":
    unittest.main()
