"""Supplement the controlled pair with the shipping agent.drive loop on the same fixture."""
import argparse
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
import tempfile
from unittest.mock import patch

from run import agent, bench, BUDGET, CASE, Fixture, HERE, PORT, simulated_commands
import re


def trial(model, directory):
    runner = agent.Runner(directory)
    fixture = Fixture()
    calls, interventions, frames = [], [], []
    sid = runner.start("measure humidity", "Raspberry Pi Pico and SHT31", PORT)["session"]

    def complete(request, timeout):
        packet = json.loads(request.data)
        choices = [t["function"]["name"] for t in packet["tools"]]
        system, *messages = packet["messages"]
        prompt = CASE + "\n" + json.dumps(messages) + "\nAvailable tools: " + json.dumps(packet["tools"])
        query = dict(system=system["content"], prompt=prompt, choices=choices + ["stop"])
        model.stdin.write(json.dumps(query) + "\n")
        model.stdin.flush()
        for line in model.stdout:
            try:
                text = json.loads(line)["text"]
            except (ValueError, KeyError, TypeError):
                continue
            break
        else:
            raise RuntimeError("Model worker exited")
        action = json.loads(text)["action"]
        calls.append(dict(query=query, output=text))
        msg = {"content": "Stop."}
        if action != "stop":
            msg = {"content": None, "tool_calls": [{"type": "function", "id": str(len(calls)),
                   "function": {"name": action, "arguments": "{}"}}]}
        return BytesIO(json.dumps({"choices": [{"message": msg}]}).encode())

    def capture(port):
        assert port == PORT
        frames.append(fixture.serial())
        return {"ok": True, "serial": frames[-1]}

    with patch.object(agent, "run_cmd", side_effect=simulated_commands(agent.run_cmd)), \
            patch.object(agent, "capture", side_effect=capture), \
            patch.object(agent, "urlopen", side_effect=complete), \
            patch.dict(os.environ, MODEL_BASE_URL="http://simulation.invalid", MODEL_NAME="qwen-local"):
        for action in ("software_test", "compile", "flash", "read_serial"):
            runner.call(sid, action)
        while len(calls) < BUDGET:
            outcome = agent.drive(runner, sid, BUDGET - len(calls))
            state = runner.status(sid)
            if not state["pending"]:
                break
            pending = state["pending"]
            if pending.get("check") == "address":
                observation = "No responding device."
            else:
                pin = re.search(r"module's (\w+) wire", pending["instruction"])[1]
                observation = fixture.trace(pin)
            interventions.append(dict(instruction=pending["instruction"], observation=observation))
            report = runner.report(sid, pending["id"], observation)
            interventions[-1]["automatic_retest"] = report["retest"]
            if runner.status(sid)["status"] == "met":
                break
    return dict(mode="simulation", controller="agent.drive", model_calls=calls,
                initial_capture=frames[0], new_captures=frames[1:], interventions=interventions,
                status=runner.status(sid)["status"], message=outcome.get("message"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as work, subprocess.Popen(
            ["node", str(HERE / "model.mjs")], stdin=subprocess.PIPE, stdout=subprocess.PIPE, encoding="utf8") as model:
        try:
            result = trial(model, Path(work))
            args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf8")
            print(result["message"], result["status"], len(result["model_calls"]))
        finally:
            model.stdin.close()
