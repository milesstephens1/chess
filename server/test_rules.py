import unittest
from online.rules import replay, outcome

class TestRules(unittest.TestCase):
    def test_fools_mate(self):
        self.assertEqual(outcome(replay(['f2f3', 'e7e5', 'g2g4', 'd8h4'])), '0-1')

    def test_illegal_move(self):
        with self.assertRaises(ValueError):
            replay(['e2e5'])

    def test_threefold_repetition(self):
        self.assertEqual(outcome(replay(['g1f3', 'g8f6', 'f3g1', 'f6g8'] * 4)), '1/2-1/2')

if __name__ == '__main__':
    unittest.main()
