"""Blind paired simulation on the shipping Runner tool surface; run with the historical GGUF worker."""
import argparse
from contextlib import ExitStack
from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import random
import re
import subprocess
import tempfile
from unittest.mock import patch

from run import HERE, PORT, agent, ask, bench, simulated_commands

PINS = {"SDA": "GP4", "SCL": "GP5", "VIN": "3V3", "GND": "GND"}
LABELS = ["SDA", "SCL", "power", "address", "healthy", "unknown"]
WEIGHTS = "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"
LIMIT = 12


@dataclass(frozen=True)
class Setup:
    family: str
    wire: str
    as_found: str
    configured: str
    rh: float


def cases():
    variants = {
        "SDA": [("SDA", p) for p in ("GP6", "GP8", "GP10", "open at Pico", "open at sensor")],
        "SCL": [("SCL", p) for p in ("GP7", "GP9", "GP11", "open at Pico", "open at sensor")],
        "power": [("VIN", "open at Pico"), ("VIN", "open at sensor"), ("GND", "open at Pico"),
                  ("GND", "open at sensor"), ("VIN", "isolated breadboard rail")],
        "address": [("", "")] * 5,
        "healthy": [("", "")] * 5,
    }
    setups = [Setup(group, pin, fault, ("0x44", "0x45")[i % 2], 40.23 + i * 3.17)
              for group, settings in variants.items() for i, (pin, fault) in enumerate(settings)]
    random.Random(841).shuffle(setups)
    return setups


class Board:
    def __init__(self, setup):
        self.wires = dict(PINS)
        if setup.wire:
            self.wires[setup.wire] = setup.as_found
        self.driver = setup.configured
        self.address = ({"0x44": "0x45", "0x45": "0x44"}[self.driver]
                        if setup.family == "address" else self.driver)
        self.rh = setup.rh
        self.evidence = set()
        self.frames = []

    def scan(self):
        return self.address if self.wires == PINS else "none"

    def capture(self):
        if self.scan() == self.driver:
            raw = f"HH SAMPLE pico\nHH SHT31 RH {self.rh:.2f}\nHH END\n"
        else:
            raw = "HH NO DEVICE SHT31\n"
        self.frames.append(raw)
        return raw

    def trace(self, pin):
        actual = self.wires[pin]
        if actual != PINS[pin]:
            self.evidence.add(pin if pin in ("SCL", "SDA") else "power")
        self.wires[pin] = PINS[pin]
        return f"{pin}: found {actual}. Connected to {PINS[pin]}; USB reconnected."

    def match_address(self):
        found = self.scan()
        old = self.driver
        if found != "none":
            if old != found:
                self.evidence.add("address")
            self.driver = found
        return f"I2C scan: {found}; configured {old}; driver now {self.driver}."


def run_trial(model, setup, harness, directory):
    board = Board(setup)
    runner = agent.Runner(directory)
    sid = runner.start("measure humidity", "Pico and SHT31", PORT)["session"]
    with bench.database(runner.db) as db:
        plan = runner.load(db, sid)["agent"]["plan"]
    brief = (f"Pico + SHT31. Verify humidity after installation. Firmware configured for {setup.configured}. "
             "Expected SDA GP4, SCL GP5, VIN 3V3, ground GND. Build and upload succeeded. "
             "Obtain a fresh serial sample. Diagnose and repair only if evidence warrants it.")
    trace, events = [], []
    manual = visits = decisions = 0
    verified = None
    direct = ["read_serial", "scan_and_match_driver_address", *["trace_and_correct_" + p for p in PINS]]
    with ExitStack() as stack:
        stack.enter_context(patch.object(agent, "capture", side_effect=lambda port: {"ok": True, "serial": board.capture()}))
        stack.enter_context(patch.object(agent, "run_cmd", side_effect=simulated_commands(agent.run_cmd)))
        for name in ("software_test", "compile", "flash"):
            runner.call(sid, name)
        for _ in range(LIMIT):
            menu = runner.status(sid)["tools"] if harness else direct
            if not menu:
                break
            # Production drive takes the mandatory guide / bench transition without model discretion.
            if harness and menu in (["hardware_guide"], ["request_human"]):
                action = menu[0]
                origin = "runner"
            else:
                options = sorted([*menu, "stop"])
                prompt = brief + "\nObservations: " + json.dumps(events) + "\nChoose one action: " + ", ".join(options)
                action = ask(model, trace, prompt, options)
                decisions += 1
                origin = "model"
            if action == "stop":
                events.append([origin, action, "stopped"])
                break
            if harness:
                result = runner.call(sid, action)
                if action == "hardware_guide":
                    note = {"wiring": result["pins"], "diagnostic": result["diagnostic"]}
                elif action == "request_human":
                    pin = re.search(r"module's (\w+) wire", result["instruction"])[1]
                    manual += 1
                    visits += 1
                    report = board.trace(pin)
                    retest = runner.report(sid, result["id"], report)["retest"]
                    note = [result["instruction"], report, board.frames[-1]]
                    if retest.get("values"):
                        verified = board.frames[-1]
                else:
                    note = board.frames[-1]
                    if result.get("values"):
                        verified = note
            else:
                manual += 1
                if action == "read_serial":
                    note = board.capture()
                    if agent.contract(plan, note).get("values"):
                        verified = note
                elif action == "scan_and_match_driver_address":
                    note = board.match_address()
                else:
                    visits += 1
                    note = board.trace(action.removeprefix("trace_and_correct_"))
            events.append([origin, action, note])
            if verified:
                break
        diagnosis = ask(model, trace, brief + "\nObservations: " + json.dumps(events)
                        + "\nClassify the evidenced original fault. Use healthy for a working installation,"
                        " unknown if insufficient evidence. Choices: " + ", ".join(LABELS), LABELS)
    supported = (bool(verified) if setup.family == "healthy" else setup.family in board.evidence)
    return dict(arm="harness" if harness else "direct", diagnosis=diagnosis,
                localized=diagnosis == setup.family and supported, hands_on=visits, operator_requests=manual,
                decisions=decisions, verified_frame=verified, events=events, calls=trace)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with open(os.environ["HH_GGUF"], "rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != WEIGHTS:
            raise ValueError("Different model weights")
    if args.output.exists():
        raise FileExistsError(args.output)
    result = dict(weights=WEIGHTS, model="Qwen2.5-1.5B-Instruct Q4_K_M", mode="simulation",
                  physical="not run", cases=[])
    with subprocess.Popen(["node", str(HERE / "model.mjs")], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          encoding="utf8") as model:
        try:
            for idx, setup in enumerate(cases()):
                arms = []
                for harness in ((False, True) if idx % 2 == 0 else (True, False)):
                    with tempfile.TemporaryDirectory() as folder:
                        arms.append(run_trial(model, setup, harness, Path(folder)))
                result["cases"].append(dict(id=idx+1, setup=vars(setup), arms=arms))
                args.output.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf8")
                print(idx+1, setup.family, [(a["arm"], a["hands_on"], bool(a["verified_frame"])) for a in arms], flush=True)
        finally:
            model.stdin.close()


if __name__ == "__main__":
    main()
