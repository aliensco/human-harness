"""Synthetic incident replays for the local rank-learning lifecycle."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1] / "hardware-debug" / "scripts"
sys.path.insert(0, str(SCRIPTS))
import improve


class ImproveTest(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.project = Path(workspace.name)
        self.parser = improve.parser()

    def execute(self, *args):
        return improve.run(self.parser.parse_args(["--project", str(self.project), *map(str, args)]))

    def case(self, case_id, split, symptom, best, alternate="rail", source=None, iterate=False):
        return self.execute(
            "add-case", "--case", case_id, "--source", source or case_id, "--reviewer", "fixture",
            "--evidence", "Synthetic label for a regression test.", "--split", split,
            "--tag", "i2c", "--tag", symptom, "--option", "pins", "--option", alternate, "--best", best,
            *(["--iterate"] if iterate else []),
        )

    def first_cases(self):
        self.case("train-power", "train", "new-module", "rail")
        self.case("train-mismatch", "train", "mismatch", "pins")
        self.case("held-power", "holdout", "new-module", "rail")
        self.case("held-mismatch", "holdout", "mismatch", "pins")

    def test_train_holdout_counterexample_and_stale_generation(self):
        self.case("t1", "train", "new-module", "rail")
        self.case("t2", "train", "mismatch", "pins")
        candidate = self.execute("propose")
        self.assertEqual(candidate["rule"], {"tags": ["new-module"], "action": "rail"})
        identifier = candidate["id"]
        self.assertFalse(self.execute("evaluate", identifier)["passed"])
        self.case("h1", "holdout", "new-module", "rail")
        with self.assertRaisesRegex(ValueError, "alternative cause"):
            self.execute("promote", identifier)
        self.case("h2", "holdout", "mismatch", "pins")
        self.assertTrue(self.execute("evaluate", identifier)["passed"])

        # New evidence lands between evaluation and activation. Promotion must replay it.
        self.case("h3", "holdout", "new-module", "pins")
        with self.assertRaisesRegex(ValueError, "moved down"):
            self.execute("promote", identifier)
        self.assertEqual(self.execute("status")["version"], 0)
        self.assertEqual(self.execute("propose")["id"], identifier)

    def test_recursive_iterations_use_active_baseline_and_can_be_rolled_back(self):
        self.first_cases()
        options = ["--tag", "new-module", "--option", "pins", "--option", "rail"]
        self.assertEqual(self.execute("recommend", *options)["ranked"], ["pins", "rail"])
        first = self.execute("propose")["id"]
        self.execute("promote", first)
        self.assertEqual(self.execute("recommend", *options)["ranked"], ["rail", "pins"])
        # The currently feasible set constrains every rule.
        self.assertEqual(self.execute("recommend", "--tag", "new-module", "--option", "pins")["ranked"],
                         ["pins"])
        with self.assertRaisesRegex(ValueError, "No nonregressing"):
            self.execute("propose")
        self.case("t-scope", "train", "timeouts", "capture", alternate="capture")
        self.case("h-scope", "holdout", "timeouts", "capture", alternate="capture")
        self.case("h-pins", "holdout", "mismatch", "pins", alternate="capture")
        self.case("t-pins", "train", "mismatch", "pins", alternate="capture")
        second = self.execute("propose")
        self.assertEqual(second["base"], first)
        self.assertEqual(second["rule"]["action"], "capture")
        self.execute("promote", second["id"])
        replay = self.execute("audit", first)
        self.assertEqual(len(replay["cases"]), 4)
        self.assertEqual(self.execute("rollback", "--version", second["id"])["version"], first)
        with self.assertRaisesRegex(ValueError, "Rollback requires"):
            self.execute("rollback", "--version", second["id"])
        self.execute("rollback", "--version", first)
        self.assertEqual(self.execute("recommend", *options)["ranked"], ["pins", "rail"])
        with self.assertRaisesRegex(ValueError, "Stale candidate"):
            self.execute("promote", first)
        self.assertEqual(self.execute("audit", first), replay)

    def test_idempotent_case_and_split_isolation(self):
        original = self.case("source-a", "train", "new-module", "rail")
        self.assertEqual(self.case("source-a", "train", "new-module", "rail"), original)
        with self.assertRaisesRegex(ValueError, "already exists"):
            self.case("another-id", "holdout", "new-module", "rail", source="source-a")
        self.assertEqual(self.execute("status")["case_counts"], {"train": 1})

    def test_multi_option_ranking_and_unrelated_counterexample(self):
        for case_id, split in (("t", "train"), ("h", "holdout")):
            self.execute(
                "add-case", "--case", case_id, "--source", case_id, "--reviewer", "fixture",
                "--evidence", "Synthetic rank-three label", "--split", split, "--tag", "i2c",
                "--option", "probe", "--option", "inspect", "--option", "measure", "--best", "measure",
            )
        identifier = self.execute("propose")["id"]
        self.execute("add-case", "--case", "unrelated", "--source", "unrelated", "--reviewer", "fixture",
                     "--evidence", "Different symptom", "--split", "holdout", "--tag", "spi",
                     "--option", "probe", "--option", "measure", "--best", "probe")
        result = self.execute("evaluate", identifier)
        self.assertEqual(result["gain"], {"train": 2, "holdout": 2})
        self.assertFalse(result["passed"])
        self.assertEqual(result["counterexamples"], [])

    def test_one_bounded_iteration_and_review_retry_after_rollback(self):
        self.assertEqual(self.execute("iterate"), {"status": "no_candidate", "version": 0})
        self.case("t1", "train", "new-module", "rail")
        self.case("t2", "train", "mismatch", "pins")
        rejected = self.execute("iterate")
        self.assertEqual(rejected["status"], "rejected")
        self.assertFalse(rejected["replay"]["passed"])
        self.case("h1", "holdout", "new-module", "rail")
        result = self.case("h2", "holdout", "mismatch", "pins", iterate=True)
        self.assertEqual(result["case"]["id"], "h2")
        self.assertEqual(result["iteration"]["status"], "promoted")
        self.execute("rollback", "--version", result["iteration"]["version"])
        retry = self.case("h2", "holdout", "mismatch", "pins", iterate=True)
        self.assertEqual(retry["iteration"], {"status": "already_reviewed", "version": 0})
        self.assertEqual(len(self.execute("status")["history"]), 3)

    def test_review_and_policy_update_rollback_in_one_transaction(self):
        self.case("t1", "train", "new-module", "rail")
        self.case("t2", "train", "mismatch", "pins")
        self.case("h1", "holdout", "new-module", "rail")
        activate = improve.activate

        def interrupted(db, report):
            activate(db, report)
            raise RuntimeError("interrupted before commit")

        with patch.object(improve, "activate", interrupted):
            with self.assertRaisesRegex(RuntimeError, "interrupted"):
                self.case("h2", "holdout", "mismatch", "pins", iterate=True)
        state = self.execute("status")
        self.assertEqual(state["case_counts"], {"train": 2, "holdout": 1})
        self.assertEqual(len(state["history"]), 1)
        self.assertEqual(state["version"], 0)
        retry = self.case("h2", "holdout", "mismatch", "pins", iterate=True)
        self.assertEqual(retry["iteration"]["status"], "promoted")

    def test_only_one_concurrent_promotion_succeeds(self):
        self.first_cases()
        identifier = self.execute("propose")["id"]
        cmd = [sys.executable, str(SCRIPTS / "improve.py"), "--project", str(self.project),
               "promote", str(identifier)]
        with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as first:
            with subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as second:
                first_output = first.communicate(timeout=15)
                second_output = second.communicate(timeout=15)
        results = sorted(((first.returncode, first_output), (second.returncode, second_output)))
        self.assertEqual([code for code, _ in results], [0, 1])
        self.assertEqual(json.loads(results[0][1][0])["version"], identifier)
        self.assertIn(b"Stale candidate", results[1][1][1])
        self.assertEqual(len(self.execute("status")["history"]), 2)


if __name__ == "__main__":
    unittest.main()
