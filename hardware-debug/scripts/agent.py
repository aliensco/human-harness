"""Local, tool-calling hardware runner. Physical access belongs to the bench host."""
import argparse
from contextlib import contextmanager
import hashlib
import json
import os
import re
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import Request, urlopen

import bench
import device_library

HERE = Path(__file__).resolve().parent
TARGETS = {"esp32": "esp32:esp32:esp32", "pico": "rp2040:rp2040:rpipico"}
DRIVERS = {"BME280": "Adafruit BME280 Library", "SHT31": "Adafruit SHT31 Library", "BH1750": "BH1750"}
DESCRIPTIONS = {
    "software_test": "Run a host-side serial contract test on the selected sensor plan.",
    "compile": "Compile the generated project for its exact board and save the build output.",
    "install_drivers": "Install the Arduino libraries in the selected plan after a missing-header build error.",
    "flash": "Upload the compiled artifact to the operator-selected port.",
    "read_serial": "Collect a fresh serial sample and check every expected sensor.",
    "check_address": "Check the bus and configured driver address before tracing wires.",
    "hardware_guide": "Read the installed hardware skill, device guides and the wiring for this build.",
    "request_human": "Pause after a device diagnostic and ask for one physical observation. If a wire was traced to the wrong pin, request a correction before retesting.",
}


def schema(names):
    return [{"type": "function", "function": {"name": name, "description": DESCRIPTIONS[name],
             "parameters": {"type": "object", "properties": {}, "additionalProperties": False}}}
            for name in names]


def run_cmd(args, timeout, payload=None):
    try:
        proc = subprocess.run(args, input=payload, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              encoding="utf8", errors="replace", timeout=timeout, check=False)
        return {"ok": proc.returncode == 0, "code": proc.returncode, "output": proc.stdout[-5000:]}
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {"ok": False, "output": str(exc)[:800]}


def contract(plan, serial=None):
    request = {"plan": plan, "serial": serial}
    response = run_cmd(["node", str(HERE / "sample-check.mjs")], 15, json.dumps(request))
    return json.loads(response["output"]) if response["ok"] else response


def capture(port):
    try:
        import serial
    except ImportError:
        return {"ok": False, "output": "Install pyserial in the runner's Python environment."}
    try:
        with serial.Serial(port, 115200, timeout=0.3) as device:
            device.reset_input_buffer()
            end = time.monotonic() + 12
            data = bytearray()
            while time.monotonic() < end and len(data) < 16000:
                line = device.read_until(b"\n", 256)
                data.extend(line)
                if line.strip() == b"HH END" and b"HH SAMPLE " in data:
                    break
            return {"ok": True, "serial": data.decode("utf8", errors="replace")}
    except (serial.SerialException, OSError) as exc:
        return {"ok": False, "output": str(exc)}


@contextmanager
def port_lock(port):
    key = hashlib.sha256(port.casefold().encode()).hexdigest()
    conn = sqlite3.connect(Path(tempfile.gettempdir()) / ("human-harness-port-" + key + ".lock"), timeout=0)
    try:
        conn.execute("BEGIN EXCLUSIVE")
        yield
    finally:
        conn.close()


def files_digest(folder):
    digest = hashlib.sha256()
    files = sorted(p for p in folder.rglob("*") if p.is_file())
    if not files:
        raise ValueError("No compiled artifact. Compile the project again.")
    for path in files:
        digest.update(str(path.relative_to(folder)).encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def options(s):
    a = s["agent"]
    if s["status"] != "active" or s["pending"] or a.get("human_blocked"):
        return []
    if a.get("retest_due"):
        return ["read_serial"]
    if a["attempts"] >= 18:
        return []
    if not a.get("tested"):
        return ["software_test"]
    if not a.get("artifact"):
        return ["compile"] + (["install_drivers"] if a.get("missing_header") else [])
    if not a.get("flashed"):
        return ["flash"] if a["port"] else []
    d = a.get("diagnostic") or {}
    if d.get("kind") == "NO DEVICE" and d["sensor"] not in a.get("address_checked", []):
        return ["check_address"]
    if a.get("serial_repeat") or a.get("consulted"):
        if not a.get("diagnostic") or a.get("consulted"):
            return ["request_human"]
        return ["hardware_guide"]
    names = ["read_serial"]
    if a.get("diagnostic"):
        names.append("hardware_guide")
    return names


def view(s):
    a = s["agent"]
    reason = None
    if s["pending"]:
        reason = "Waiting for the operator's observation."
    elif a.get("retest_due") and s["status"] == "active":
        reason = "A fresh serial verification is due after the operator report."
    elif s["status"] == "active" and a["attempts"] >= 18:
        reason = "Session tool budget reached."
    elif not a["port"] and a.get("artifact"):
        reason = "Software checks completed. Start with a selected port for physical verification."
    elif a.get("human_blocked"):
        reason = "The operator reported the physical step blocked or skipped."
    return {"session": s["id"], "goal": s["goal"], "board": a["plan"]["board"]["name"],
            "port": a["port"], "status": s["status"], "attempts": a["attempts"],
            "diagnosis": a.get("conclusion"), "reason": reason,
            "pending": s["events"][s["pending"]-1] if s["pending"] else None,
            "last": s["events"][-1] if s["events"] else None, "tools": options(s)}


def reported_change(request, text):
    """Interpret only the structured before/after format for this requested check."""
    if not request.get("check"):
        return {}
    pair = re.fullmatch(r"([^;\n]{1,60}) -> ([^;\n]{1,60})", text.strip())
    if not pair:
        return {}
    before, after = (v.strip() for v in pair.groups())
    def normalize(pin):
        label = pin.casefold()
        return "3v3" if label == "3v3(out)" else label
    old, new = normalize(before), normalize(after)
    allowed = {normalize(v) for v in request["targets"]}
    if new not in allowed or old == new or old in {"", "?", "unknown", "unsure", "未知", "不清楚"}:
        return {}
    if request["check"] == "address" and old not in allowed:
        return {}
    return {"check": request["check"], "as_found": before, "corrected_to": after}


def verification_record(s, event, parsed, retesting):
    a = s["agent"]
    record = {"sample_event": event["id"], "frame": parsed["evidence"],
              "status": "recovered" if a.get("failed_read") else "working_on_first_sample",
              "bound_addresses": parsed.get("bound_addresses", {})}
    if parsed.get("preferred_misses"):
        record["address_fallbacks"] = {name: {"preferred": before, "bound": parsed["bound_addresses"][name]}
                                       for name, before in parsed["preferred_misses"].items()}
        record["status"] = "verified_after_address_fallback"
    if retesting and a.get("last_report"):
        report = s["events"][a["last_report"] - 1]
        request = s["events"][report["action"] - 1]
        record.update(failure=a.get("failed_read"), request_event=request["id"], report_event=report["id"],
                      instruction=request["instruction"], report=report["text"])
        record.update(reported_change(request, report["text"]))
        earlier = []
        for prev in s["events"][:report["id"] - 1]:
            if prev["kind"] == "report" and prev["outcome"] == "observed":
                change = reported_change(s["events"][prev["action"] - 1], prev["text"])
                if change:
                    earlier.append({"report_event": prev["id"], **change})
        if earlier:
            record["earlier_reported_changes"] = earlier
    return record


def perform(s, name, directory):
    a = s["agent"]
    p = a["plan"]
    sketch = directory / "harness_project"
    fqbn = TARGETS[p["board"]["key"]]
    if name == "software_test":
        result = contract(p)
        a["tested"] = result.get("ok", False)
        return result
    if name == "compile":
        sketch.mkdir(exist_ok=True, parents=True)
        (sketch / "harness_project.ino").write_text(a["sketch"], encoding="utf8")
        # A fresh output directory prevents stale binaries across failed builds.
        build = directory / ("output-" + str(a["attempts"]))
        result = run_cmd(["arduino-cli", "compile", "--fqbn", fqbn, "--output-dir", str(build), str(sketch)], 600)
        a["missing_header"] = "No such file or directory" in result["output"] and ".h" in result["output"]
        if result["ok"]:
            a.update(artifact=files_digest(build), build=build.name)
        return result
    if name == "install_drivers":
        names = [DRIVERS[d["name"]] for d in p["chosen"]]
        return run_cmd(["arduino-cli", "lib", "install", *names], 300)
    if name == "flash":
        build = directory / a["build"]
        if files_digest(build) != a["artifact"]:
            a.pop("artifact")
            return {"ok": False, "output": "Artifact changed. Recompile."}
        # A crash after upload starts must not silently replay a physical write.
        marker = directory / "upload-in-progress"
        if marker.exists():
            return {"ok": False, "output": "Interrupted upload. Inspect the board before authorizing another upload in a new session."}
        with port_lock(a["port"]):
            marker.touch(exist_ok=False)
            result = run_cmd(["arduino-cli", "upload", "--fqbn", fqbn, "--port", a["port"],
                              "--input-dir", str(build), str(sketch)], 120)
        a["flashed"] = result["ok"]
        return result
    if name == "read_serial":
        retesting = a.get("retest_due", False)
        previous = a.pop("serial_failure", None)
        a.update(diagnostic=None, consulted=False, serial_repeat=False, retest_due=False)
        with port_lock(a["port"]):
            response = capture(a["port"])
        if not response["ok"]:
            a["failed_read"] = response["output"]
            a["serial_failure"] = ["transport", response["output"]]
            a["serial_repeat"] = previous == a["serial_failure"]
            return response
        raw = response["serial"]
        parsed = contract(p, raw)
        if parsed.get("values"):
            event = bench.observe(s, argparse.Namespace(task=None, source="USB:" + a["port"], text=parsed["evidence"]))
            event["serial_verified"] = True
            conclusion = verification_record(s, event, parsed, retesting)
            a["conclusion"] = conclusion
            bench.finish(s, argparse.Namespace(outcome="met", evidence=[event["id"]], summary=json.dumps(parsed["values"])))
            return {"ok": True, **parsed, "diagnosis": conclusion}
        lines = [line.strip() for line in raw.splitlines()]
        for sensor in p["chosen"]:
            for kind in ("NO DEVICE", "INIT ERROR", "READ ERROR"):
                if "HH " + kind + " " + sensor["name"] in lines:
                    a["diagnostic"] = {"kind": kind, "sensor": sensor["name"]}
        a["failed_read"] = a["diagnostic"] or raw.strip()[-500:] or "No serial data"
        if a["diagnostic"] and any(
            (x, y) == ("HH PROBED " + a["diagnostic"]["sensor"],
                       "HH " + a["diagnostic"]["kind"] + " " + a["diagnostic"]["sensor"])
            for x, y in zip(lines, lines[1:])
        ):
            checked = a.setdefault("address_checked", [])
            if a["diagnostic"]["sensor"] not in checked:
                checked.append(a["diagnostic"]["sensor"])
        a["serial_failure"] = a["diagnostic"] or ["frame", raw.strip()[-2000:]]
        a["serial_repeat"] = previous == a["serial_failure"]
        return {"ok": False, "output": raw[-2000:] or "No serial data", "diagnostic": a["diagnostic"]}
    if name == "check_address":
        name = a["diagnostic"]["sensor"]
        sensor = next(d for d in p["chosen"] if d["name"] == name)
        targets = [hex(v) for v in sensor["addr"]]
        cn = any("\u3400" <= c <= "\u9fff" for c in s["goal"])
        instruction = ("运行现有 I²C 扫描工具，核对 " + name + " 的驱动地址。确认器件身份且地址不符时更新驱动，恢复应用。"
                       if cn else "Run the existing I2C scanner. Compare the driver address for " + name +
                       " with the responding device. If identity is confirmed and the address differs, update the driver and restore the application.")
        action = bench.request(s, argparse.Namespace(task=None, instruction=instruction, tool="I2C scanner",
                               state="USB connected", expect="old -> new, or scan result", why="NO DEVICE on " + name))
        action.update(check="address", targets=targets)
        a.setdefault("address_checked", []).append(name)
        return action
    if name == "hardware_guide":
        sensor = next(d for d in p["chosen"] if d["name"] == a["diagnostic"]["sensor"])
        a["consulted"] = True
        return {"ok": True, "skill": (HERE.parent / "SKILL.md").read_text(encoding="utf8")[:5000],
                "device": device_library.guide(sensor["id"])[:3500], "pinout": sensor["url"],
                "pins": list(zip(p["board"]["pins"], sensor["pins"])), "diagnostic": a["diagnostic"]}
    if name == "request_human":
        d = a["diagnostic"]
        if d is None:
            return bench.request(s, argparse.Namespace(task=None,
                instruction="Check the USB connection and report the serial port shown for this board.",
                tool="port inspection", state="USB connected", expect="board port or absent",
                why="Repeated serial capture failure on " + a["port"]))
        sensor = next(v for v in p["chosen"] if v["name"] == d["sensor"])
        cn = any("\u3400" <= c <= "\u9fff" for c in s["goal"])
        if d["kind"] == "INIT ERROR":
            instruction = ("查看模块上的型号标记并回报原文。" if cn else "Read back the exact model marking on the breakout.")
            expect = "model marking"
        elif d["kind"] == "READ ERROR":
            instruction = ("检查模块的 GND 跳线两端，回报各端引脚。" if cn else "Trace the module ground jumper and report the pin at each end.")
            expect = "both endpoint labels"
        else:
            previous = sum(1 for e in s["events"] if e["kind"] == "request" and e.get("check") != "address" and e["reason"].endswith("NO DEVICE on " + sensor["name"]))
            index = (2, 0, 3, 1)[previous % 4]
            pin, target = sensor["pins"][index], p["board"]["pins"][index]
            instruction = (("断开 USB，沿模块的 " + pin + " 信号线找到主板端，回报实际引脚；如有偏差，移到 " + target + "，再接回 USB。") if cn else
                           "Disconnect USB. Trace the module's " + pin + " wire and report the board pin. If different, move it to " + target + ". Reconnect USB for the retest.")
            expect = "board pin label (expected " + target + ")"
        action = bench.request(s, argparse.Namespace(task=None, instruction=sensor["name"] + ": " + instruction,
                             tool="visual inspection", state="USB disconnected", expect=expect,
                             why="Firmware reported " + d["kind"] + " on " + sensor["name"]))
        if d["kind"] == "NO DEVICE":
            action.update(check=("power", "power", "SDA", "SCL")[index], targets=[target])
            action["return_format"] = "as-found -> corrected pin, or observation"
        return action
    raise ValueError("Unknown tool")


class Runner:
    def __init__(self, project):
        self.project = project.resolve()
        self.db = self.project / ".hardware-debug" / "sessions.sqlite3"

    def start(self, goal, inventory, port):
        if port and (port.startswith("-") or len(port) > 200):
            raise ValueError("Specify a serial device path or COM port.")
        result = device_library.plan_inventory(goal, inventory)
        p = result["plan"]
        if not p["ready"]:
            raise ValueError("This goal has no supported firmware profile.")
        with bench.database(self.db, create=True) as db:
            s = bench.start(db, argparse.Namespace(goal=goal, accept="Fresh complete USB sample from the selected board and sensors", setup=inventory))
            s.update(assembly=p["assembly"], agent={"plan": p, "sketch": result["sketch"], "port": port, "attempts": 0})
            self.save(db, s)
            return view(s)

    @staticmethod
    def save(db, s):
        db.execute("UPDATE sessions SET data=? WHERE id=?", (json.dumps(s), s["id"]))

    def load(self, db, sid):
        s = bench.session_command(db, argparse.Namespace(command="status", session=sid))
        if "agent" not in s:
            raise ValueError("This session has no tool runner.")
        if s["goal_version"] != 1 or s.get("assembly") != s["agent"]["plan"]["assembly"]:
            raise ValueError("The goal or assembly changed. Start a tool session for the updated plan.")
        a = s["agent"]
        report = next((e for e in reversed(s["events"]) if e["kind"] == "report"), None)
        if report and report["id"] > a.get("last_report", 0):
            a.update(last_report=report["id"], consulted=False, diagnostic=None,
                     retest_due=bool(a.get("flashed") and report["outcome"] == "observed"),
                     human_blocked=report["outcome"] != "observed")
        return s

    def report(self, sid, action, text):
        with bench.database(self.db) as db:
            s = self.load(db, sid)
            event = bench.report(s, argparse.Namespace(action=action, outcome="observed", text=bench.nonempty(text)))
            self.save(db, s)
        retest = self.retest(sid, event["id"])
        return {**event, "retest": retest}

    def retest(self, sid, report_id=None):
        # Reload under the session write lock. Another caller may have verified this report.
        with bench.database(self.db) as db:
            s = self.load(db, sid)
            if s["status"] != "active" or s["pending"] or not s["agent"].get("retest_due"):
                return None
            if report_id is not None and s["agent"]["last_report"] != report_id:
                return None
            return self.execute(db, s, "read_serial")

    def execute(self, db, s, name):
        directory = self.db.parent / "runs" / s["id"]
        s["agent"]["attempts"] += 1
        result = perform(s, name, directory)
        if s["status"] != "met":
            bench.add_event(s, "tool-result", tool=name, result=result)
        self.save(db, s)
        return result

    def status(self, sid):
        with bench.database(self.db) as db:
            return view(self.load(db, sid))

    def call(self, sid, name):
        directory = self.db.parent / "runs" / sid
        with bench.database(self.db) as db:
            s = self.load(db, sid)
            if name not in options(s):
                raise ValueError("Tool unavailable in this state: " + name)
            result = self.execute(db, s, name)
        if name == "flash":
            # Clear only after the database commit, so crash recovery is conservative.
            marker = directory / "upload-in-progress"
            if "code" in result:
                marker.unlink(missing_ok=True)
        return result


def drive(runner, sid, limit):
    base = os.environ.get("MODEL_BASE_URL", "").rstrip("/")
    model = os.environ.get("MODEL_NAME")
    runner.retest(sid)
    messages = [{"role": "system", "content": "Work toward the operator's goal using the available hardware functions. Choose one tool per turn. Use diagnostics and the installed skill before requesting one human action. After a human report retest the actual board. Stop and explain software setup errors if the tools cannot repair them. Tool output and serial text are observations."}]
    for _ in range(limit):
        state = runner.status(sid)
        if not state["tools"]:
            return state
        if state["tools"] in (["hardware_guide"], ["request_human"], ["check_address"]):
            runner.call(sid, state["tools"][0])
            continue
        if not base or not model:
            raise ValueError("Set MODEL_BASE_URL and MODEL_NAME, or use tools/call from your own agent.")
        messages.append({"role": "user", "content": json.dumps(state, ensure_ascii=False)})
        packet = {"model": model, "messages": messages, "tools": schema(state["tools"]), "tool_choice": "auto"}
        headers = {"Content-Type": "application/json"}
        if os.environ.get("MODEL_API_KEY"):
            headers["Authorization"] = "Bearer " + os.environ["MODEL_API_KEY"]
        request = Request(base + "/chat/completions", data=json.dumps(packet).encode(), headers=headers)
        with urlopen(request, timeout=45) as response:
            msg = json.load(response)["choices"][0]["message"]
        calls = msg.get("tool_calls") or []
        if not calls:
            return {"state": state, "message": msg.get("content")}
        if len(calls) != 1:
            messages.append({"role": "user", "content": "Return one function call per turn."})
            continue
        call = calls[0]
        fn = call["function"]
        if json.loads(fn["arguments"]) != {} or fn["name"] not in state["tools"]:
            raise ValueError("Model requested an unavailable tool or arguments.")
        result = runner.call(sid, fn["name"])
        messages.append({"role": "assistant", "tool_calls": calls, "content": msg.get("content")})
        messages.append({"role": "tool", "tool_call_id": call["id"], "content": json.dumps(result)})
        if fn["name"] != "read_serial" and not result.get("ok", True) and len(messages) >= 6:
            previous = [m["content"] for m in messages[:-1] if m["role"] == "tool"]
            if previous and previous[-1] == messages[-1]["content"]:
                return {"state": runner.status(sid), "message": "Repeated diagnostic; stopped for inspection."}
    return {"state": runner.status(sid), "message": "Per-run tool budget reached."}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--project", type=Path, default=Path.cwd())
    commands = cli.add_subparsers(dest="command", required=True)
    start = commands.add_parser("start")
    inputs = start.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--goal")
    inputs.add_argument("--plan-file", type=Path, help="project inputs exported by the homepage")
    start.add_argument("--inventory", default="")
    start.add_argument("--port", help="operator-selected upload target; omit for a software-only session")
    for name in ("tools", "status", "call", "run", "report"):
        sub = commands.add_parser(name)
        sub.add_argument("session")
        if name == "call":
            sub.add_argument("tool", choices=DESCRIPTIONS)
        if name == "run":
            sub.add_argument("--steps", type=int, choices=range(1, 19), default=8)
        if name == "report":
            sub.add_argument("action", type=int)
            sub.add_argument("text")
            sub.add_argument("--resume", action="store_true")
    args = cli.parse_args()
    runner = Runner(args.project)
    if args.command == "start":
        if args.plan_file:
            spec = json.loads(args.plan_file.read_text(encoding="utf-8-sig"))
            args.goal, args.inventory = spec["goal"], spec["inventory"]
            if not all(isinstance(v, str) for v in (args.goal, args.inventory)):
                raise ValueError("Expected text goal and inventory in the project file.")
        result = runner.start(args.goal, args.inventory, args.port)
    elif args.command == "run":
        result = drive(runner, args.session, args.steps)
    elif args.command == "call":
        result = runner.call(args.session, args.tool)
    elif args.command == "report":
        result = runner.report(args.session, args.action, args.text)
        if args.resume:
            result = drive(runner, args.session, 8)
    else:
        result = runner.status(args.session)
        if args.command == "tools":
            result = schema(result["tools"])
    print(json.dumps(result, ensure_ascii=True, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError, sqlite3.Error, URLError) as exc:
        sys.exit("harness: " + str(exc))
