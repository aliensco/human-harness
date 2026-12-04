import argparse
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from io import BytesIO

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "hardware-debug/scripts"))
import agent
import bench


class AgentTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.runner = agent.Runner(Path(tmp.name))
        self.sid = self.runner.start("measure humidity", "Pico and SHT31", "test-port")["session"]

    def compile_upload(self, args, timeout, payload=None):
        if args[0] == "node":
            return self.original(args, timeout, payload)
        if args[1] == "compile":
            output = Path(args[args.index("--output-dir") + 1])
            output.mkdir()
            (output / "fixture.uf2").write_bytes(b"fixture")
        elif args[1] == "upload":
            self.assertIn("rp2040:rp2040:rpipico", args)
            self.assertEqual(args[args.index("--port")+1], "test-port")
        else:
            self.fail(args)
        return {"ok": True, "code": 0, "output": "fixture tool output"}

    def model(self, request, timeout):
        packet = json.loads(request.data)
        names = [item["function"]["name"] for item in packet["tools"]]
        chosen = next(n for n in ("request_human", "hardware_guide", "software_test", "compile", "flash", "read_serial") if n in names)
        call = {"id": "test", "type": "function", "function": {"name": chosen, "arguments": "{}"}}
        return BytesIO(json.dumps({"choices": [{"message": {"role": "assistant", "tool_calls": [call]}}]}).encode())

    def test_tool_loop_pauses_then_retests_and_finishes_with_live_source(self):
        self.original = agent.run_cmd
        with patch.object(agent, "run_cmd", side_effect=self.compile_upload), patch.object(agent, "urlopen", side_effect=self.model), \
                patch.dict(os.environ, MODEL_BASE_URL="http://localhost/v1", MODEL_NAME="fixture"), \
                patch.object(agent, "capture", side_effect=[{"ok": True, "serial": "HH PROBED SHT31\nHH NO DEVICE SHT31\n"},
                            {"ok": True, "serial": "HH SAMPLE pico\nHH SHT31 RH 52.34\nHH END\n"}]):
            result = agent.drive(self.runner, self.sid, 8)
            self.assertIn("GP4", result["pending"]["instruction"])
            with self.assertRaises(ValueError):
                self.runner.call(self.sid, "flash")
            with bench.database(self.runner.db) as db:
                s = self.runner.load(db, self.sid)
                bench.report(s, argparse.Namespace(action=s["pending"], outcome="observed", text="Moved SDA to GP4, USB reconnected"))
                self.runner.save(db, s)
            final = agent.drive(self.runner, self.sid, 8)
            self.assertEqual(final["status"], "met")
            self.assertEqual(final["last"]["kind"], "finish")
            with bench.database(self.runner.db) as db:
                s = self.runner.load(db, self.sid)
                self.assertEqual(s["events"][final["last"]["evidence"][0]-1]["source"], "USB:test-port")

    def test_repeated_diagnostic_changes_tools_and_report_requires_complete_frame(self):
        self.original = agent.run_cmd
        error = {"ok": True, "serial": "HH PROBED SHT31\nHH NO DEVICE SHT31"}
        partial = {"ok": True, "serial": "HH SAMPLE pico\nHH SHT31 RH 51.27\n"}
        with patch.object(agent, "run_cmd", side_effect=self.compile_upload), \
                patch.object(agent, "capture", side_effect=[error, error, partial]) as capture:
            for tool in ("software_test", "compile", "flash", "read_serial", "read_serial"):
                self.runner.call(self.sid, tool)
            reopened = agent.Runner(self.runner.project)
            self.assertEqual(reopened.status(self.sid)["tools"], ["hardware_guide"])
            with self.assertRaises(ValueError):
                reopened.call(self.sid, "read_serial")
            reopened.call(self.sid, "hardware_guide")
            action = reopened.call(self.sid, "request_human")
            report = reopened.report(self.sid, action["id"], "Fixed the wire.")
            self.assertFalse(report["retest"]["ok"])
            self.assertEqual(reopened.status(self.sid)["status"], "active")
            self.assertIsNone(reopened.retest(self.sid))
            self.assertEqual(capture.call_count, 3)
            with bench.database(reopened.db) as db:
                state = reopened.load(db, self.sid)
                with self.assertRaisesRegex(ValueError, "verified serial"):
                    bench.finish(state, argparse.Namespace(outcome="met", evidence=[report["id"]], summary="fixed"))

    def test_fixed_firmware_address_report_links_to_verified_frame(self):
        self.original = agent.run_cmd
        with patch.object(agent, "run_cmd", side_effect=self.compile_upload), patch.object(agent, "capture", side_effect=[
                {"ok": True, "serial": "HH NO DEVICE SHT31"},
                {"ok": True, "serial": "HH SAMPLE pico\nHH SHT31 RH 38.71\nHH END"}]):
            for name in ("software_test", "compile", "flash", "read_serial"):
                self.runner.call(self.sid, name)
            request = self.runner.call(self.sid, "check_address")
            report = self.runner.report(self.sid, request["id"], "0x44 -> 0x45")
            conclusion = self.runner.status(self.sid)["diagnosis"]
            self.assertEqual(conclusion["check"], "address")
            self.assertEqual(conclusion["as_found"], "0x44")
            self.assertEqual(conclusion["report_event"], report["id"])
            self.assertGreater(conclusion["sample_event"], report["id"])
            self.assertEqual(self.runner.status(self.sid)["status"], "met")

    def test_report_requires_distinct_known_endpoints(self):
        request = {"check": "power", "targets": ["3V3(OUT)"]}
        for text in ("fixed", "unknown -> 3V3", "3V3 -> 3V3(OUT)", "open -> GP7"):
            self.assertFalse(agent.reported_change(request, text))
        self.assertEqual(agent.reported_change(request, "open -> 3V3")["as_found"], "open")

    def test_changed_binary_rejects_flash(self):
        self.original = agent.run_cmd
        with patch.object(agent, "run_cmd", side_effect=self.compile_upload):
            self.runner.call(self.sid, "software_test")
            self.runner.call(self.sid, "compile")
            binary = next(self.runner.db.parent.rglob("fixture.uf2"))
            binary.write_bytes(b"changed")
            self.assertFalse(self.runner.call(self.sid, "flash")["ok"])
            self.assertEqual(self.runner.status(self.sid)["tools"], ["compile"])

    def test_software_failure_never_opens_physical_tools(self):
        self.runner.call(self.sid, "software_test")
        with patch.object(agent, "run_cmd", return_value={"ok": False, "output": "sensor.h: No such file or directory"}):
            self.runner.call(self.sid, "compile")
        self.assertEqual(self.runner.status(self.sid)["tools"], ["compile", "install_drivers"])
