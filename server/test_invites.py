import os
import unittest

from fastapi.testclient import TestClient

import online.app
from test_accounts import AccountTests, BASE_URL, PASSWORD, TEST_DATABASE


@unittest.skipUnless(TEST_DATABASE, 'local only')
class InviteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        AccountTests.setUpClass()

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


if __name__ == '__main__':
    unittest.main()
