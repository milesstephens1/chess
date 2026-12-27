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

    def test_castling_legal(self):
        import chess
        b = replay(["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "e1g1"])
        self.assertEqual(b.king(chess.WHITE), chess.G1)
        self.assertEqual(b.piece_at(chess.F1), chess.Piece(chess.ROOK, chess.WHITE))
        self.assertIsNone(outcome(b))

    def test_castling_blocked(self):
        import chess
        b = replay(["e2e4", "e7e5"])
        self.assertFalse(b.is_legal(chess.Move.from_uci("e1g1")))
        self.assertFalse(b.is_legal(chess.Move.from_uci("e1c1")))

    def test_pinned_rook(self):
        import chess
        b = chess.Board("4q3/8/8/8/8/8/4R3/4K2k w - - 0 1")
        self.assertFalse(b.is_legal(chess.Move.from_uci("e2d2")))
        self.assertTrue(b.is_legal(chess.Move.from_uci("e2e3")))

    def test_check(self):
        import chess
        b = chess.Board("4k3/8/8/8/8/8/5q2/4K3 w - - 0 1")
        self.assertTrue(b.is_check())
        self.assertIsNone(outcome(b))

    def test_en_passant_legal(self):
        import chess
        b = replay(["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"])
        self.assertEqual(b.piece_at(chess.D6), chess.Piece(chess.PAWN, chess.WHITE))
        self.assertIsNone(b.piece_at(chess.D5))

    def test_en_passant_expired(self):
        with self.assertRaises(Exception):
            replay(["e2e4", "a7a6", "e4e5", "d7d5", "g1f3", "g8f6", "e5d6"])

    def test_promotion_choices(self):
        import chess
        for promo, kind in [("q", chess.QUEEN), ("r", chess.ROOK), ("b", chess.BISHOP), ("n", chess.KNIGHT)]:
            with self.subTest(promo=promo):
                b = chess.Board("8/P7/8/8/8/8/k6K/8 w - - 0 1")
                b.push(chess.Move.from_uci(f"a7a8{promo}"))
                self.assertEqual(b.piece_at(chess.A8).piece_type, kind)

    def test_stalemate(self):
        import chess
        b = chess.Board("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")
        self.assertTrue(b.is_stalemate())
        self.assertEqual(outcome(b), "1/2-1/2")

    def test_insufficient_material(self):
        import chess
        for fen in ["8/8/8/8/8/8/8/K6k w - - 0 1", "8/8/8/8/8/8/8/KB5k w - - 0 1", "8/8/8/8/8/8/8/KN5k w - - 0 1"]:
            with self.subTest(fen=fen):
                b = chess.Board(fen)
                self.assertTrue(b.is_insufficient_material())
                self.assertEqual(outcome(b), "1/2-1/2")

    def test_fifty_move_claim_not_automatic(self):
        import chess
        b = chess.Board("8/8/8/8/8/8/R7/K6k w - - 100 51")
        self.assertTrue(b.can_claim_fifty_moves())
        self.assertFalse(b.is_seventyfive_moves())
        self.assertIsNone(outcome(b))

    def test_seventyfive_move_automatic(self):
        import chess
        b = chess.Board("8/8/8/8/8/8/R7/K6k w - - 150 76")
        self.assertTrue(b.is_seventyfive_moves())
        self.assertEqual(outcome(b), "1/2-1/2")

if __name__ == '__main__':
    unittest.main()
