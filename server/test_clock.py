import unittest
from online.rules import initial
from online.clock import advance, abandonable, pause, resume


class TestClock(unittest.TestCase):
    def test_1_plus_0_abandonable_side1_after_130_exclusive(self):
        state = initial('1+0', True)
        state.update(phase='active', since=100, turn=0)
        for now in (100, 129, 130):
            self.assertFalse(abandonable(state, 0, now))
            self.assertFalse(abandonable(state, 1, now))
        self.assertTrue(abandonable(state, 1, 131))
        self.assertFalse(abandonable(state, 0, 131))

    def test_1_plus_0_advance_timeout_ends_phase(self):
        state = initial('1+0', True)
        state.update(phase='active', since=100, turn=0)
        advance(state, 160)
        self.assertEqual(state['phase'], 'ended')

    def test_unlimited_absent_side1_abandonable_at_220(self):
        state = initial('unlimited', True)
        state.update(phase='active', since=100,
                     moves=['e2e4', 'e7e5'], absent={'1': 100})
        self.assertFalse(abandonable(state, 0, 219))
        self.assertTrue(abandonable(state, 0, 220))


    def test_black_opening_abandonment_boundary(self):
        s = initial('1+0', True)
        s.update(moves=['e2e4'], turn=1, phase='active', since=120)
        self.assertFalse(abandonable(s, 0, 150))
        self.assertTrue(abandonable(s, 0, 150.001))
        s['moves'].append('e7e5')
        s['turn'] = 0
        self.assertFalse(abandonable(s, 0, 150.001))
        self.assertFalse(abandonable(s, 0, 1000))

    def test_pause_resume_shifts_since_and_timeout(self):
        s = initial('1+0', True)
        s.update(since=100, checkpoint=140, phase='active', turn=0)
        s['remaining'] = [60, 60]
        pause(s)
        advance(s, 180)
        resume(s, 180)
        self.assertEqual(s['since'], 140)
        advance(s, 199.9)
        self.assertEqual(s['phase'], 'active')
        advance(s, 200)
        self.assertEqual(s['reason'], 'timeout')

    def test_increment_via_action(self):
        from types import SimpleNamespace
        from unittest.mock import MagicMock, patch
        import online.games

        s = initial('3+2', True)
        s.update(moves=[], turn=0, phase='active', since=100,
                 remaining=[180, 180])
        row = {'host': 1, 'guest': 2, 'id': 'fake', 'version': 0, 'state': s}
        db = MagicMock()
        data = SimpleNamespace(match='fake', version=0, move='e2e4')
        with patch('online.games.lock', return_value=row), \
             patch('online.games.save'), \
             patch('time.time', return_value=110):
            online.games.action(db, 1, 'move', data, {1, 2})
        self.assertEqual(s['remaining'], [172, 180])


if __name__ == '__main__':
    unittest.main()
