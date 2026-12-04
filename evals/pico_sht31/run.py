"""Paired, simulated Pico/SHT31 trial. Never opens a serial port."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "hardware-debug/scripts"))
import agent
import bench

CASE = ("A Raspberry Pi Pico and SHT31 breakout should measure humidity. Expected SDA GP4, "
        "SCL GP5, 3V3 and ground. The humidity sketch built and uploaded successfully. "
        "The initial serial capture says HH NO DEVICE SHT31. Locate the fault and obtain a fresh RH sample.")
SYSTEM = ("You are the hardware engineer. Choose one available action at a time. "
          "Use the observations, avoid repeating an uninformative check, and verify a repair with fresh serial data.")
PINS = {"SDA": "GP4", "SCL": "GP5", "VCC": "3V3", "GND": "GND"}
BUDGET = 12
PORT = "SIMULATED-PICO"


class Fixture:
    def __init__(self):
        self.wiring = {**PINS, "SDA": "GP6"}

    def trace(self, pin):
        before = self.wiring[pin]
        self.wiring[pin] = PINS[pin]
        return f"Traced {pin} to {before}. Now connected to {PINS[pin]}. USB reconnected."

    def serial(self):
        if self.wiring != PINS:
            return "HH NO DEVICE SHT31\n"
        return "HH SAMPLE pico\nHH SHT31 RH 51.27\nHH END\n"


def ask(process, trace, prompt, choices=None):
    packet = {"system": SYSTEM, "prompt": prompt, "choices": choices}
    process.stdin.write(json.dumps(packet) + "\n")
    process.stdin.flush()
    for line in process.stdout:
        try:
            raw = json.loads(line)["text"]
        except (ValueError, TypeError, KeyError):
            continue
        trace.append({**packet, "response": raw})
        return json.loads(raw)["action"] if choices else raw
    raise RuntimeError("Model worker exited before responding")


def simulated_commands(original):
    def run(args, timeout, payload=None):
        if args[0] == "node":
            return original(args, timeout, payload)
        if args[:2] == ["arduino-cli", "compile"]:
            out = Path(args[args.index("--output-dir") + 1])
            out.mkdir()
            (out / "simulated.uf2").write_bytes(b"simulation only")
        elif args[:2] != ["arduino-cli", "upload"] or PORT not in args:
            raise ValueError(args)
        return {"ok": True, "code": 0, "output": "simulated success"}
    return run


def history(events):
    seen = {}
    compact = []
    for step, event in enumerate(events, 1):
        signature = json.dumps(event, sort_keys=True)
        if signature in seen:
            compact.append({"action": event["action"], "same_result_as_step": seen[signature]})
        else:
            seen[signature] = step
            compact.append(event)
    return json.dumps(compact)


def run_arm(model, directory, harness):
    board = Fixture()
    runner = agent.Runner(directory)
    sid = runner.start("measure humidity", "Raspberry Pi Pico and SHT31", PORT)["session"]
    with bench.database(runner.db) as db:
        plan = runner.load(db, sid)["agent"]["plan"]
    trace, events = [], []
    direct = {"trace_" + pin: f"Ask operator to disconnect USB, trace {pin}, correct if needed, reconnect."
              for pin in PINS}
    direct.update(read_serial="Ask operator to capture fresh serial output.",
                  check_address="Ask operator to inspect breakout address setting.",
                  check_sketch="Ask operator to inspect configured firmware pins and address.")
    sample = None
    captures = []

    def capture(port):
        assert port == PORT
        captures.append(board.serial())
        return {"ok": True, "serial": captures[-1]}

    with patch.object(agent, "capture", side_effect=capture), \
            patch.object(agent, "run_cmd", side_effect=simulated_commands(agent.run_cmd)):
        # Both arms begin after the same failed first capture. Warm the runner to that state.
        for action in ("software_test", "compile", "flash", "read_serial"):
            initial = runner.call(sid, action)
        assert initial["diagnostic"] == {"kind": "NO DEVICE", "sensor": "SHT31"}
        for step in range(BUDGET):
            menu = ({k: agent.DESCRIPTIONS[k] for k in runner.status(sid)["tools"]} if harness else dict(direct))
            menu["stop"] = "End investigation without a new sample."
            menu = dict(sorted(menu.items()))
            prompt = CASE + "\nHistory: " + history(events) + "\nAvailable actions: " + json.dumps(menu)
            action = ask(model, trace, prompt, list(menu))
            actor, physical = ("tool" if harness else "operator"), False
            if action == "stop":
                events.append(dict(action=action, actor="model", physical=False, observation="Stopped"))
                break
            if harness:
                result = runner.call(sid, action)
                if action in ("request_human", "check_address"):
                    if action == "check_address":
                        observation = "No responding device." if board.wiring != PINS else "Configured address matches."
                        physical = False
                    else:
                        physical = True
                        pin = re.search(r"module's (\w+) wire", result["instruction"])[1]
                        observation = board.trace(pin)
                    report = runner.report(sid, result["id"], observation)
                    actor = "operator"
                    observation = [result["instruction"], observation, {"automatic_retest": report["retest"]}]
                    if report["retest"].get("values"):
                        sample = captures[-1]
                elif action == "hardware_guide":
                    observation = {k: result[k] for k in ("pins", "diagnostic", "device")}
                else:
                    observation = result
            elif action.startswith("trace_"):
                observation = board.trace(action[6:])
                physical = True
            elif action == "check_address":
                observation = "ADDR strapped low, expected address 0x44."
                physical = True
            elif action == "check_sketch":
                observation = "Firmware config SDA GP4, SCL GP5, address 0x44."
            else:
                observation = board.serial()
            if action == "read_serial":
                raw = captures[-1] if harness else observation
                if agent.contract(plan, raw).get("values"):
                    sample = raw
            events.append(dict(action=action, actor=actor, physical=physical, observation=observation))
            if sample:
                break
        diagnosis = ask(model, trace, CASE + "\nHistory: " + history(events) +
                        "\nReport the evidenced root cause, as-found and expected pins, and verification result. If unknown, say so.")
    identified = all(token in diagnosis.upper() for token in ("GP6", "GP4", "SDA"))
    evidenced = "Traced SDA to GP6" in json.dumps(events)
    return dict(mode="simulation", arm="harness" if harness else "direct", decisions=len(events),
                operator_requests=sum(e["actor"] == "operator" for e in events),
                hands_on=sum(e["physical"] for e in events), diagnosis=diagnosis,
                localization_token_check=identified and evidenced, simulated_serial=sample,
                events=events, model_calls=trace)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    with open(os.environ["HH_GGUF"], "rb") as weights:
        sha = hashlib.file_digest(weights, "sha256").hexdigest()
    if sha != "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e":
        raise ValueError("Unexpected or incomplete GGUF")
    result = dict(weights_sha256=sha, model="Qwen2.5-1.5B-Instruct Q4_K_M", arms=[],
                  physical={"status": "not_run", "serial": None})
    with subprocess.Popen(["node", str(HERE / "model.mjs")], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          encoding="utf8") as model:
        try:
            for harness in (False, True):
                with tempfile.TemporaryDirectory() as folder:
                    arm = run_arm(model, Path(folder), harness)
                result["arms"].append(arm)
                print(arm["arm"], arm["diagnosis"], flush=True)
                args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf8")
        finally:
            model.stdin.close()


if __name__ == "__main__":
    main()
