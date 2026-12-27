import os
import unittest
from urllib.parse import urlparse

import psycopg
from starlette.testclient import TestClient

import online.app


BASE_URL = "http://127.0.0.1:39201"
PASSWORD = "long-password123"


def _is_test_database(url):
    parsed = urlparse(url)
    return parsed.hostname == "127.0.0.1" and parsed.path == "/chess_test"


TEST_DATABASE = os.environ.get("CHESS_TEST_URL", "") == os.environ.get("DATABASE_URL", "") and bool(os.environ.get("DATABASE_URL", "")) and _is_test_database(os.environ["DATABASE_URL"])


@unittest.skipUnless(TEST_DATABASE, "CHESS_TEST_URL must equal DATABASE_URL for 127.0.0.1/chess_test")
class AccountTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            with conn.cursor() as cur:
                cur.execute("TRUNCATE TABLE members RESTART IDENTITY CASCADE")
            conn.commit()

    def setUp(self):
        self.client = TestClient(online.app.app, base_url=BASE_URL, headers={"origin": BASE_URL})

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


if __name__ == "__main__":
    unittest.main()
