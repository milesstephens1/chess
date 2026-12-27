import os
import unittest

from fastapi.testclient import TestClient

import online.app
import test_accounts
from test_accounts import BASE_URL, PASSWORD, TEST_DATABASE


@unittest.skipUnless(TEST_DATABASE, 'local only')
class InviteTests(unittest.TestCase):
    setUp = test_accounts.AccountTests.setUp

    def test_invites(self):
        with TestClient(online.app.app, base_url=BASE_URL, headers={'origin': BASE_URL}) as c:
            r = c.post('/api/setup', json={'username': 'alice', 'password': PASSWORD, 'token': os.environ['CHESS_SETUP_TOKEN']})
            self.assertIn(r.status_code, (200, 201))

            r = c.post('/api/create', json={})
            self.assertEqual(r.status_code, 200)
            token = r.json()['token']

            r = c.post('/api/join', json={'token': token})
            self.assertEqual(r.status_code, 403)

            c.cookies.clear()
            r = c.post('/api/register', json={'username': 'bob', 'password': PASSWORD, 'token': token})
            self.assertIn(r.status_code, (200, 201))

            c.cookies.clear()
            r = c.post('/api/register', json={'username': 'sam', 'password': PASSWORD, 'token': token})
            self.assertIn(r.status_code, (400, 401, 403))

            c.cookies.clear()
            r = c.post('/api/login', json={'username': 'bob', 'password': PASSWORD})
            self.assertIn(r.status_code, (200, 201))

            r = c.post('/api/create', json={'username': 'alice'})
            self.assertEqual(r.status_code, 200)

    def test_link_race(self):
        from concurrent.futures import ThreadPoolExecutor
        import psycopg
        from fastapi.testclient import TestClient
        import online

        with TestClient(online.app.app, base_url=BASE_URL, headers={"origin": BASE_URL}) as host:
            host.post('/api/setup', json=dict(username='alice', password=PASSWORD, token=os.environ['CHESS_SETUP_TOKEN']))
            token = host.post('/api/create', json={}).json()['token']

            def register(username):
                client = TestClient(online.app.app, base_url=BASE_URL, headers={"origin": BASE_URL})
                return client.post('/api/register', json=dict(username=username, password=PASSWORD, token=token))

            with ThreadPoolExecutor(max_workers=2) as pool:
                results = list(pool.map(register, ['bob', 'sam']))

            token = host.post('/api/create', json={}).json()['token']
            with psycopg.connect(os.environ['DATABASE_URL']) as conn:
                conn.execute("UPDATE tickets SET expires=now()-interval '1 second'")
                conn.commit()
            self.assertEqual(register('carol').status_code, 403)

        self.assertEqual(sorted(r.status_code for r in results), [200, 403])

        with psycopg.connect(os.environ['DATABASE_URL']) as conn, conn.cursor() as cur:
            cur.execute("SELECT count(*) FROM members")
            self.assertEqual(cur.fetchone()[0], 2)
            cur.execute("SELECT count(*) FROM matches WHERE guest IS NOT NULL")
            self.assertGreater(cur.fetchone()[0], 0)


if __name__ == '__main__':
    unittest.main()
