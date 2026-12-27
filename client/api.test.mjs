import test from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';
import { postGame, getMoveList } from './src/util/utils.ts';

test('postGame', async (t) => {
  const post = t.mock.method(axios, 'post', async (url, body) => {
    assert.equal(body.white_player_id, 1);
    assert.equal(body.black_player_id, 2);
    return { status: 201, data: { id: 7, white_player_id: 1, black_player_id: 2 } };
  });
  const game = await postGame(1, 2);
  assert.equal(post.mock.calls.length, 1);
  assert.equal(game.id, 7);
  post.mock.restore();
  t.mock.method(axios, 'post', async () => { throw new Error('network'); });
  await assert.rejects(postGame(1, 2));
});

test('getMoveList', async (t) => {
  const get = t.mock.method(axios, 'get', async () => ({ data: [] }));
  assert.deepEqual(await getMoveList(null), []);
  assert.equal(get.mock.calls.length, 0);
  assert.deepEqual(await getMoveList(1), []);
  assert.ok(get.mock.calls[0].arguments[0].endsWith('/games/1/moves'));
  get.mock.restore();
  const get2 = t.mock.method(axios, 'get', async (url) => {
    assert.ok(url.endsWith('/games/2/moves'));
    throw new Error('network');
  });
  await assert.rejects(getMoveList(2));
  assert.equal(get2.mock.calls.length, 1);
});
