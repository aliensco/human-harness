"""Public CLI tests for publishing a verified bench decision into local learning."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "hardware-debug" / "scripts"


class DecisionTest(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.project = Path(workspace.name)
        session = self.cli("bench", "start", "--goal", "Bring up module", "--accept", "Scan returns 0x76")
        self.session = session["id"]

    def cli(self, script, *arguments, reject=False):
        command = [sys.executable, "-X", "utf8", str(SCRIPTS / f"{script}.py"), "--project", str(self.project)]
        result = subprocess.run(command + list(map(str, arguments)), capture_output=True, encoding="utf-8")
        if reject:
            self.assertEqual(result.returncode, 1, result.stdout)
            self.assertTrue(result.stderr.startswith("decision:"), result.stderr)
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def choose(self):
        entry = self.cli(
            "decision", "choose", self.session, "--split", "train", "--tag", "i2c",
            "--option", "check-pins", "--option", "measure-rail",
        )
        return entry["id"]

    def observe(self, text):
        return self.cli("bench", "observe", self.session, "--source", "fixture", "--text", text)["id"]

    def learn(self, choice, evidence, *, best="measure-rail", reject=False):
        return self.cli(
            "decision", "learn", self.session, choice, "--evidence", evidence, "--best", best,
            "--reviewer", "fixture operator", "--reason", "Bench replay reviewed.", reject=reject,
        )

    def assert_no_labels(self):
        self.assertEqual(self.cli("improve", "status")["case_counts"], {})

    def finish(self, evidence):
        self.cli("bench", "finish", self.session, "--outcome", "met", "--summary", "Scan passed", "--evidence", evidence)

    def test_open_and_unresolved_sessions_do_not_supply_verified_labels(self):
        choice = self.choose()
        reading = self.observe("Module rail is 3.3 V.")
        self.learn(choice, reading, reject=True)
        self.assert_no_labels()
        self.cli("bench", "finish", self.session, "--outcome", "unresolved", "--summary", "Scan still fails")
        self.learn(choice, reading, reject=True)
        self.assert_no_labels()

    def test_reject_old_observation_and_unoffered_action(self):
        previous = self.observe("Previous run reported no address.")
        choice = self.choose()
        current = self.observe("After connecting module power, scan returns 0x76.")
        self.finish(current)
        self.learn(choice, previous, reject=True)
        self.learn(choice, current, best="replace-board", reject=True)
        self.assert_no_labels()

    def test_revised_goal_cannot_learn_from_previous_choice_or_late_old_report(self):
        original = self.choose()
        request = self.cli(
            "bench", "request", self.session, "--instruction", "Measure the module rail", "--tool", "DMM",
            "--state", "USB powered", "--expect", "Volts", "--why", "Check module power",
        )
        self.cli("bench", "revise", self.session, "--instruction", "Require three scans.", "--accept", "Three ACKs")
        old = self.cli(
            "bench", "report", self.session, request["id"], "--outcome", "observed", "--text", "0.02 V",
        )
        self.assertEqual(old["goal_version"], 1)
        new = self.choose()
        scans = self.observe("Three consecutive ACKs at 0x76.")
        self.finish(scans)
        self.learn(original, old["id"], reject=True)
        self.learn(original, scans, reject=True)
        self.learn(new, old["id"], reject=True)
        self.assert_no_labels()

    def test_superseded_choice_cannot_claim_a_later_decisions_evidence(self):
        earlier = self.choose()
        self.choose()
        reading = self.observe("Found missing power jumper; restoring it produces ACK 0x76.")
        self.finish(reading)
        self.learn(earlier, reading, reject=True)
        self.assert_no_labels()

    def test_learning_requires_verification_at_or_after_diagnostic_observation(self):
        earlier_scan = self.observe("Scan at the start of the session returned 0x76.")
        choice = self.choose()
        reading = self.observe("A later module supply measurement reads 0.02 V.")
        self.finish(earlier_scan)
        self.learn(choice, reading, reject=True)
        self.assert_no_labels()

    def test_unicode_evidence_and_review_retry_across_processes(self):
        choice = self.choose()
        text = "模块供电恢复，串口扫描得到 0x76。🛠\n" * 180 + "复测完成。"
        reading = self.observe(text)
        self.choose()  # A later decision cannot erase evidence already obtained.
        self.finish(reading)
        result = self.learn(choice, reading)
        record = json.loads(result["case"]["evidence"])
        self.assertEqual(record["observation"]["text"], text)
        self.assertEqual(record["verified_by"], [reading])

        before = self.cli("improve", "status")
        self.assertEqual(before["case_counts"], {"train": 1})
        retry = self.learn(choice, reading)
        self.assertEqual(retry["case"], result["case"])
        self.assertEqual(retry["iteration"]["status"], "already_reviewed")
        self.assertEqual(self.cli("improve", "status"), before)


if __name__ == "__main__":
    unittest.main()
