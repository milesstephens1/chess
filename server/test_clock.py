import unittest
from online.rules import initial
from online.clock import advance, abandonable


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


if __name__ == '__main__':
    unittest.main()
