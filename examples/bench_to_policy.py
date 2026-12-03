"""Replay four synthetic I2C incidents and inspect the next live choice. No hardware required."""

import json
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "hardware-debug" / "scripts"
PINS = "inspect-pin-config"
SUPPLY = "measure-module-supply"


@dataclass(frozen=True)
class Incident:
    name: str
    split: str
    context: str
    best: str
    observation: str
    recovery: str


# All observations, operator replies and reviews below are scripted fixtures.
INCIDENTS = [
    Incident("scanner-A", "train", "unverified-pins", PINS,
             "Wiring map lists SDA/SCL 18/19. Scanner initializes 21/22.",
             "After updating scanner to 18/19, a new scan returns 0x76."),
    Incident("scanner-B", "train", "pins-checked", SUPPLY,
             "0.04 V between module GND and 3V3.",
             "After reseating the module supply jumper, a new scan returns 0x76."),
    Incident("scanner-C", "holdout", "unverified-pins", PINS,
             "Wiring map lists SDA/SCL 25/26. Scanner initializes 21/22.",
             "After updating scanner to 25/26, a new scan returns 0x76."),
    Incident("scanner-D", "holdout", "pins-checked", SUPPLY,
             "0.07 V between module GND and 3V3.",
             "After replacing the open module supply lead, a new scan returns 0x76."),
]


def cli(project, script, *arguments):
    command = [sys.executable, "-B", str(SCRIPTS / (script + ".py")), "--project", str(project)]
    result = subprocess.run(command + [str(arg) for arg in arguments], capture_output=True,
                            text=True, encoding="utf-8", timeout=30)
    if result.returncode:
        raise RuntimeError(f"{script} {arguments[0]} failed: {result.stderr.strip()}")
    return json.loads(result.stdout)


def start(project, name):
    return cli(project, "bench", "start", "--goal", "Bring up the I2C module",
               "--accept", "A repeat of the original scan returns 0x76.",
               "--setup", f"Synthetic ESP32 fixture {name}, USB power, 3.3 V module and DMM.")["id"]


def choose(project, session, name, split, context):
    return cli(project, "decision", "choose", session, "--incident", name, "--split", split,
               "--tag", "empty-i2c-scan", "--tag", context, "--option", PINS, "--option", SUPPLY)


def replay_incident(project, case):
    session = start(project, case.name)
    choice = choose(project, session, case.name, case.split, case.context)
    if case.best == PINS:
        result = cli(project, "bench", "observe", session, "--source", "fixture firmware and wiring map",
                     "--text", case.observation)
    else:
        if choice["ranked"][0] == PINS:
            cli(project, "bench", "observe", session, "--source", "fixture firmware and wiring map",
                "--text", "Rechecked scanner configuration. Both pins match the wiring map.")
        action = cli(project, "bench", "request", session, "--tool", "DMM in DC volts",
                     "--state", "USB power on", "--instruction", "Measure module 3V3 relative to module GND.",
                     "--expect", "A voltage in volts", "--why", "A missing rail directs us to the supply lead.")
        result = cli(project, "bench", "report", session, action["id"],
                     "--outcome", "observed", "--text", case.observation)
    repeat = cli(project, "bench", "observe", session, "--source", "fixture serial log",
                 "--text", case.recovery)
    cli(project, "bench", "finish", session, "--outcome", "met", "--summary", case.recovery,
        "--evidence", repeat["id"])
    cli(project, "decision", "learn", session, choice["id"], "--best", case.best,
        "--reviewer", "simulated fixture operator", "--reason", case.observation,
        "--evidence", result["id"])
    return {"incident": case.name, "split": case.split, "path": result["kind"],
            "reviewed_action": case.best, "observation": result["text"],
            "evidence_event": result["id"], "verification_event": repeat["id"]}


def demonstrate(project):
    runs = [replay_incident(project, case) for case in INCIDENTS]
    policy = cli(project, "improve", "status")
    if not policy["version"]:
        raise RuntimeError("The four reviewed synthetic cases did not yield a promoted policy.")
    replay = cli(project, "improve", "audit", policy["version"])
    evaluated = [case for case in replay["cases"] if case["split"] == "holdout"]
    counterexamples = [case["source"] for case in evaluated if case["case"] in replay["counterexamples"]]

    session = start(project, "scanner-E")
    choice = choose(project, session, "scanner-E", "holdout", "pins-checked")
    cli(project, "improve", "rollback", "--version", policy["version"])
    restored = choose(project, session, "scanner-E", "holdout", "pins-checked")
    return {
        "data": "Synthetic incidents, readings, operator replies and reviews. No physical board.",
        "workspace": "Disposable temporary project",
        "reviewed_incidents": runs,
        "held_out": {
            "cases": len(evaluated),
            "baseline_best_first": sum(case["baseline_rank"] == 1 for case in evaluated),
            "promoted_best_first": sum(case["candidate_rank"] == 1 for case in evaluated),
            "counterexamples_preserved": counterexamples,
        },
        "fifth_incident": {
            "baseline_first": choice["options"][0],
            "promoted_first": choice["ranked"][0],
            "rollback_first": restored["ranked"][0],
            "promoted_version": choice["version"],
            "rollback_version": restored["version"],
        },
    }


def main():
    with tempfile.TemporaryDirectory(prefix="human-harness-demo-") as directory:
        summary = demonstrate(Path(directory))
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
