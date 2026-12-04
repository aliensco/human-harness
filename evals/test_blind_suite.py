"""Regression checks for masked faults, recovery conditions and balanced controls."""
from collections import Counter
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent / "pico_sht31"))
from suite import Board, PINS, cases


class BlindedSuiteTest(unittest.TestCase):
    def test_only_the_relevant_repair_restores_the_sample(self):
        for setup in cases():
            with self.subTest(setup=setup):
                board = Board(setup)
                if setup.family == "healthy":
                    self.assertIn("HH END", board.capture())
                    self.assertFalse(board.evidence)
                    continue
                self.assertIn("NO DEVICE", board.capture())
                for pin in PINS:
                    if pin != setup.wire:
                        board.trace(pin)
                self.assertIn("NO DEVICE", board.capture())
                if setup.family == "address":
                    self.assertNotEqual(board.scan(), board.driver)
                    board.match_address()
                else:
                    self.assertEqual(board.scan(), "none")
                    board.match_address()
                    self.assertIn("NO DEVICE", board.capture())
                    self.assertIn(setup.as_found, board.trace(setup.wire))
                self.assertIn(f"RH {setup.rh:.2f}\nHH END", board.capture())
                self.assertEqual({setup.family}, board.evidence)

    def test_public_parameters_are_balanced_across_families(self):
        design = cases()
        self.assertEqual(Counter(s.family for s in design), dict.fromkeys(
            ["SDA", "SCL", "power", "address", "healthy"], 5))
        strata = {(s.configured, s.rh) for s in design}
        self.assertEqual(len(strata), 5)
        for family in {s.family for s in design}:
            self.assertEqual(strata, {(s.configured, s.rh) for s in design if s.family == family})
