"""Availability control: one fixed, unblinded-to-task but fault-blind bench procedure."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

from arduino_mcp_trial import REV, SerialMCP
from suite import Board, PINS, agent, cases


def control(mcp, board, plan):
    events = []
    visits = requests = 0
    original = "healthy"
    for action in ("read", "scan", "read", "SDA", "read", "VIN", "read", "SCL", "read", "GND", "read"):
        if action == "read":
            observed = mcp.read(board)
            events.append([action, observed])
            if agent.contract(plan, observed).get("values"):
                return dict(diagnosis=original, hands_on=visits, operator_requests=requests,
                            verified_frame=observed, events=events)
        elif action == "scan":
            requests += 1
            observed = board.match_address()
            if "I2C scan: none;" not in observed:
                original = "address"
            events.append([action, observed])
        else:
            visits += 1
            requests += 1
            observed = board.trace(action)
            if f"found {PINS[action]}." not in observed:
                original = action if action in ("SDA", "SCL") else "power"
            events.append([action, observed])
    return dict(diagnosis="unknown", hands_on=visits, operator_requests=requests, verified_frame=None, events=events)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream", type=Path, required=True)
    cli.add_argument("--output", type=Path, required=True)
    args = cli.parse_args()
    repo = args.upstream.resolve()
    assert subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip() == REV
    if args.output.exists():
        raise FileExistsError(args.output)
    plan = agent.device_library.plan_inventory("measure humidity", "Pico and SHT31")["plan"]
    with tempfile.TemporaryDirectory() as temp:
        mcp = SerialMCP(repo / "build/index.js", Path(temp))
        try:
            mcp.init()
            outputs = []
            for i, setup in enumerate(cases(), 1):
                record = control(mcp, Board(setup), plan)
                outputs.append(dict(id=i, ground_truth=setup.family, localized=record["diagnosis"] == setup.family,
                                    **record))
            args.output.write_text(json.dumps(dict(mode="simulation", policy="fixed", cases=outputs), indent=1),
                                   encoding="utf8")
        finally:
            mcp.process.kill()
            mcp.process.wait()
