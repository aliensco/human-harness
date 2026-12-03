"""Exercise bench commands through the public CLI and a disposable project."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "hardware-debug" / "scripts" / "bench.py"


class BenchTest(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.cli = [sys.executable, str(SCRIPT), "--project", workspace.name]
        self.assertEqual(self.run_cli("list"), [])
        session = self.run_cli("start", "--goal", "Bring up sensor", "--accept", "Scanner sees 0x76")
        self.session = session["id"]
        self.request = [
            "request", self.session, "--instruction", "Measure module 3V3 relative to GND",
            "--tool", "DMM in DC voltage mode", "--state", "USB powered",
            "--expect", "Voltage in V", "--why", "Distinguishes missing power from bus faults",
        ]

    def run_cli(self, *args, error=None):
        result = subprocess.run(self.cli + list(args), capture_output=True, text=True, check=False)
        if error:
            self.assertEqual(result.returncode, 1, result.stderr)
            self.assertIn(error, result.stderr)
            return None
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_resume_and_finish_with_evidence(self):
        action = self.run_cli(*self.request)
        session = self.run_cli("status", self.session)
        self.assertEqual(session["pending"], action["id"])
        self.assertEqual(session["acceptance"], "Scanner sees 0x76")

        self.run_cli(
            "report", self.session, str(action["id"] + 1), "--outcome", "observed",
            "--text", "0.02 V", error="That action is not pending",
        )
        blocked = self.run_cli(
            "report", self.session, str(action["id"]), "--outcome", "blocked", "--text", "No meter",
        )
        self.assertIsNone(self.run_cli("status", self.session)["pending"])

        finish = ["finish", self.session, "--outcome", "met", "--summary", "Scan returned 0x76"]
        self.run_cli(*finish, error="requires cited observation IDs")
        self.run_cli(*finish, "--evidence", str(blocked["id"]), error="Evidence must cite observations")
        observation = self.run_cli(
            "observe", self.session, "--source", "serial monitor", "--text", "Scan returned 0x76",
        )
        self.run_cli(*finish, "--evidence", str(observation["id"]))
        self.assertEqual(self.run_cli("status", self.session)["status"], "met")
        self.run_cli(*self.request, error="This session is closed")

    def test_concurrent_requests_leave_one_pending_action(self):
        command = self.cli + self.request
        with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as first:
            with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as second:
                first.communicate(timeout=10)
                second.communicate(timeout=10)
        self.assertEqual(sorted((first.returncode, second.returncode)), [0, 1])
        session = self.run_cli("status", self.session)
        self.assertEqual(len(session["events"]), 1)
        self.assertEqual(session["pending"], session["events"][0]["id"])


if __name__ == "__main__":
    unittest.main()
