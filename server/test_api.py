import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parent

common = """import main
from pathlib import Path
from fastapi.testclient import TestClient
assert Path(main.engine.url.database).resolve().parent == Path.cwd()
with TestClient(main.app, raise_server_exceptions=False) as c:
"""

first_code = """    assert c.post('/players', json={'username': 'alice'}).status_code == 201
    assert c.post('/players', json={'username': 'bob'}).status_code == 201
    assert c.post('/games', json={'white_player_id': 1, 'black_player_id': 2}).status_code == 201
    assert c.post('/games/1/moves', json={'move_number': 1, 'notation': 'e4'}).status_code == 201
    assert c.patch('/games/1', json={}).status_code == 200
    assert c.patch('/games/1', json={'result': None}).status_code == 422
    assert c.get('/games/1').json()['result'] == 'ongoing'
    assert c.patch('/games/1', json={'result': '1-0'}).status_code == 200
"""

second_code = """    r = c.get('/games/1')
    assert r.status_code == 200, r.text
    assert r.json()['result'] == '1-0'
    assert c.get('/games/1/moves').json()[0]['notation'] == 'e4'
    assert c.delete('/games/1').status_code == 204
    assert c.get('/games/1').status_code == 404
    with main.SessionLocal() as db:
        assert db.query(main.Move).count() == 0
"""

class TestApi(unittest.TestCase):
    def test_persistence_across_restarts(self):
        with TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            (tmp_path / 'database').mkdir()
            shutil.copy(root / 'main.py', tmp_path / 'main.py')
            for path in (root / 'database').glob('*.py'):
                shutil.copy(path, tmp_path / 'database' / path.name)
            subprocess.run([sys.executable, '-B', '-c', common + first_code], cwd=tmp, check=True)
            subprocess.run([sys.executable, '-B', '-c', common + second_code], cwd=tmp, check=True)

if __name__ == '__main__':
    unittest.main()
