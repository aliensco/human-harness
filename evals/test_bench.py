"""Exercise bench commands through the public CLI and a disposable project."""

import json
import sqlite3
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

    def test_handoff_requires_verification_and_target_earns_its_own_result(self):
        plan = {"format":"human-harness/assembly/v1", "board":"ESP32 rev 1",
                "nodes":[{"key":"controller","device":"espressif,esp32-i2c","parent":"","bus":""},
                         {"key":"sensor","device":"bosch,bme280","parent":"controller","bus":"i2c"}],
                "links":[{"from":"@board","to":"sensor","kind":"power","detail":"J1 3V3 to VIN"}]}
        manifest = Path(self.cli[-1]) / "assembly.json"
        manifest.write_text(json.dumps(plan), encoding="utf8")
        self.assertEqual(self.run_cli("assemble", self.session, "--file", str(manifest)), plan)
        plan["nodes"][1]["bus"] = "spi"
        manifest.write_text(json.dumps(plan), encoding="utf8")
        self.run_cli("assemble", self.session, "--file", str(manifest), error="No matching binding")
        plan["nodes"][1]["bus"] = "i2c"
        self.assertEqual(self.run_cli("status", self.session)["assembly"], plan)
        export = ["handoff", self.session, "--board", "ESP32 rev 1", "--firmware", "fw@abc",
                  "--wiring", "SDA=18 SCL=19", "--config", "0x76"]
        self.run_cli(*export, error="Verify the source board")
        reading = self.run_cli("observe", self.session, "--source", "serial", "--text", "0x76")
        self.run_cli("finish", self.session, "--outcome", "met", "--summary", "Scanner found sensor",
                     "--evidence", str(reading["id"]))
        recipe = self.run_cli(*export)
        with tempfile.TemporaryDirectory() as target:
            file = Path(target) / "board.json"
            file.write_text(json.dumps(recipe), encoding="utf-8-sig")
            self.cli[-1] = target
            deploy = ["deploy", "--recipe", str(file), "--unit", "balcony-02"]
            unit = self.run_cli(*deploy)
            self.assertEqual(unit["assembly"], plan)
            self.assertEqual(unit["events"], [])
            self.assertEqual(unit["status"], "active")
            self.assertEqual(unit["deployment"]["recipe"]["source"], self.session)
            self.assertEqual(unit["id"], self.run_cli(*deploy)["id"])
            finish = ["finish", unit["id"], "--outcome", "met", "--summary", "Retested after restart"]
            self.run_cli(*finish, "--evidence", str(reading["id"]), error="Evidence must cite")
            fresh = self.run_cli("observe", unit["id"], "--source", "unit-02", "--text", "0x76 after restart")
            self.run_cli(*finish, "--evidence", str(fresh["id"]))
            self.assertEqual(self.run_cli(*deploy)["status"], "met")
            file.write_text(json.dumps(dict(recipe, firmware="changed")), encoding="utf-8")
            self.run_cli(*deploy, error="different handoff")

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

    def test_collaborative_build_revision_and_bench_verification(self):
        human = self.run_cli("task-add", self.session, "--owner", "human", "--text", "Measure rail")
        agent = self.run_cli("task-add", self.session, "--owner", "agent", "--text", "Build firmware")
        self.run_cli(*self.request, "--task", str(agent["id"]), error="human-owned task")
        action = self.run_cli(*self.request, "--task", str(human["id"]))

        build = self.run_cli(
            "observe", self.session, "--task", str(agent["id"]), "--source", "build output",
            "--text", "Build succeeded.",
        )
        self.assertEqual(build["task"], agent["id"])
        complete = ["task-update", self.session, str(agent["id"]), "--status", "done", "--note", "Build passed"]
        self.run_cli(*complete, error="requires cited observation")
        self.run_cli(*complete, "--evidence", str(action["id"]), error="Evidence must cite")
        task = self.run_cli(*complete, "--evidence", str(build["id"]))
        self.assertEqual((task["status"], task["evidence"]), ("done", [build["id"]]))
        self.run_cli(
            "task-update", self.session, str(human["id"]), "--status", "skipped",
            "--note", "New direction", error="pending human action",
        )

        revised = self.run_cli(
            "revise", self.session, "--instruction", "Also require three consecutive scans.",
            "--accept", "Three scans report 0x76", "--evidence", str(build["id"]),
        )
        self.assertEqual(revised["origin"], "human")
        self.assertEqual(revised["goal_version"], 2)
        self.assertEqual(revised["previous"]["acceptance"], "Scanner sees 0x76")
        reading = self.run_cli(
            "report", self.session, str(action["id"]), "--outcome", "observed", "--text", "3.29 V",
        )
        self.assertEqual((reading["task"], reading["goal_version"]), (human["id"], 1))
        session = self.run_cli("status", self.session)
        self.assertEqual(session["tasks"][0]["evidence"], [reading["id"]])
        self.assertEqual(session["acceptance"], revised["acceptance"])
        self.assertIsNone(session["pending"])
        self.assertEqual([e["id"] for e in session["events"]], list(range(1, len(session["events"]) + 1)))

        finish = ["finish", self.session, "--outcome", "met", "--summary", "Three scans found 0x76"]
        self.run_cli(*finish, "--evidence", str(reading["id"]), error="current goal version")
        scans = self.run_cli(
            "observe", self.session, "--source", "serial monitor",
            "--text", "Three consecutive scans each returned 0x76",
        )
        verified = self.run_cli(*finish, "--evidence", str(reading["id"]), "--evidence", str(scans["id"]))
        self.assertEqual(verified["goal_version"], 2)
        self.assertEqual(verified["evidence"], [reading["id"], scans["id"]])

    def test_skipping_one_action_reopens_the_work_item(self):
        task = self.run_cli("task-add", self.session, "--owner", "human", "--text", "Check supply")
        action = self.run_cli(*self.request, "--task", str(task["id"]))
        self.run_cli("report", self.session, str(action["id"]), "--outcome", "skipped", "--text", "Try later")
        session = self.run_cli("status", self.session)
        self.assertIsNone(session["pending"])
        self.assertEqual(session["tasks"][0]["status"], "open")
        self.assertEqual(session["tasks"][0]["evidence"], [])
        retry = self.run_cli(*self.request, "--task", str(task["id"]))
        self.assertEqual(retry["task"], task["id"])

    def test_legacy_session_accepts_tasks_and_preserves_pending_action(self):
        legacy_event = {
            "id": 1, "kind": "request", "time": "2026-12-02T12:00:00+00:00",
            "instruction": "Read the meter", "tool": "meter", "state": "USB powered",
            "return_format": "V", "reason": "Inspect the rail",
        }
        legacy = self.run_cli("status", self.session)
        del legacy["goal_version"], legacy["tasks"]
        legacy.update(events=[legacy_event], pending=1)
        path = Path(self.cli[-1]) / ".hardware-debug" / "sessions.sqlite3"
        with sqlite3.connect(path) as connection:
            connection.execute("UPDATE sessions SET data = ? WHERE id = ?", (json.dumps(legacy), self.session))
        connection.close()
        session = self.run_cli("status", self.session)
        self.assertEqual(session["tasks"], [])
        self.assertEqual(session["goal_version"], 1)
        report = self.run_cli("report", self.session, "1", "--outcome", "observed", "--text", "3.29 V")
        self.assertEqual(report["goal_version"], 1)
        self.assertNotIn("task", report)
        self.run_cli("task-add", self.session, "--owner", "agent", "--text", "Build the scanner")
        self.assertEqual(self.run_cli("status", self.session)["events"][0], legacy_event)


if __name__ == "__main__":
    unittest.main()
