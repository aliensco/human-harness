"""Verify learning through a live decision, human report, review and replay."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


DEMO = Path(__file__).resolve().parents[1] / "examples" / "bench_to_policy.py"


class BenchToPolicyTest(unittest.TestCase):
    def test_demo_closes_the_loop_and_restores_baseline(self):
        with tempfile.TemporaryDirectory() as cwd:
            run = subprocess.run([sys.executable, "-B", str(DEMO)], cwd=cwd, capture_output=True,
                                 text=True, encoding="utf-8", timeout=120)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertEqual(list(Path(cwd).iterdir()), [])
        summary = json.loads(run.stdout)
        self.assertIn("Synthetic", summary["data"])
        cases = summary["reviewed_incidents"]
        self.assertEqual(len({case["incident"] for case in cases}), 4)
        for split in ("train", "holdout"):
            self.assertCountEqual([case["path"] for case in cases if case["split"] == split],
                                  ["observation", "report"])
        self.assertTrue(all(case["evidence_event"] < case["verification_event"] for case in cases))
        self.assertEqual(summary["held_out"], {
            "cases": 2, "baseline_best_first": 1, "promoted_best_first": 2,
            "counterexamples_preserved": ["scanner-C"],
        })
        fifth = summary["fifth_incident"]
        self.assertEqual(fifth["baseline_first"], "inspect-pin-config")
        self.assertEqual(fifth["promoted_first"], "measure-module-supply")
        self.assertGreater(fifth["promoted_version"], 0)
        self.assertEqual(fifth["rollback_first"], fifth["baseline_first"])
        self.assertEqual(fifth["rollback_version"], 0)


if __name__ == "__main__":
    unittest.main()
