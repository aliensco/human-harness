"""Third arm of the existing Pico suite: upstream Arduino MCP plus a simulated operator."""
import argparse
from contextlib import ExitStack
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

from suite import Board, HERE, LABELS, LIMIT, PINS, WEIGHTS, agent, ask, cases

REV = "c020098a05b0d259320df2756fde09e7ca6fecc0"


class SerialMCP:
    def __init__(self, server, directory):
        self.frame = directory / "frame.txt"
        # The server runs "ARDUINO_CLI_PATH monitor -p SIM -c baudrate=115200".
        # Python is the executable and this file is its monitor subcommand.
        (directory / "monitor").write_text(
            "import sys\nfrom pathlib import Path\n"
            "assert sys.argv[1:] == ['-p','SIM','-c','baudrate=115200']\n"
            "print(Path('frame.txt').read_text(), end='')\n", encoding="utf8")
        self.process = subprocess.Popen(["node", str(server)], cwd=directory,
                                        env={**os.environ, "ARDUINO_CLI_PATH": sys.executable},
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, encoding="utf8")
        self.seq = 0

    def rpc(self, method, params):
        self.seq += 1
        p = self.process
        p.stdin.write(json.dumps(dict(jsonrpc="2.0", id=self.seq, method=method, params=params)) + "\n")
        p.stdin.flush()
        for line in p.stdout:
            msg = json.loads(line)
            if msg.get("id") == self.seq:
                if "error" in msg:
                    raise RuntimeError(msg["error"])
                return msg["result"]
        raise RuntimeError("MCP server exited")

    def init(self):
        hello = self.rpc("initialize", dict(protocolVersion="2025-06-18", capabilities={},
                                             clientInfo=dict(name="paired-sim", version="1")))
        self.process.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n')
        self.process.stdin.flush()
        names = [t["name"] for t in self.rpc("tools/list", {})["tools"]]
        assert {"read_serial_snapshot", "safety_preflight"} <= set(names)
        return dict(server=hello["serverInfo"], tools=names)

    def read(self, board):
        raw = board.capture()
        self.frame.write_text(raw, encoding="utf8")
        r = self.rpc("tools/call", dict(name="read_serial_snapshot",
                     arguments=dict(port="SIM", baudRate=115200, durationMs=1000)))["structuredContent"]
        observed = r["raw"]["stdout"].replace("\r\n", "\n")
        if not r["ok"] or observed != raw:
            raise RuntimeError("Upstream monitor did not return fixture bytes")
        return observed

    def preflight(self):
        result = self.rpc("tools/call", dict(name="safety_preflight", arguments={
            "board": "Raspberry Pi Pico", "fqbn": "rp2040:rp2040:rpipico",
            "wiring": [{"pin": p, "signalType": "i2c", "voltage": 3.3} for p in ("GP4", "GP5")]
        }))["structuredContent"]
        return {k: result[k] for k in ("ok", "errorCode", "error", "data") if k in result}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--upstream", type=Path, required=True)
    cli.add_argument("--output", type=Path, required=True)
    args = cli.parse_args()
    if args.output.exists():
        raise FileExistsError(args.output)
    repo = args.upstream.resolve()
    if subprocess.check_output(["git", "-C", str(repo), "rev-parse", "HEAD"], text=True).strip() != REV:
        raise ValueError("Wrong upstream revision")
    with open(os.environ["HH_GGUF"], "rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != WEIGHTS:
            raise ValueError("Wrong model")
    old = json.loads((HERE / "suite-result.json").read_text(encoding="utf8"))
    plan = agent.device_library.plan_inventory("measure humidity", "Pico and SHT31")["plan"]
    results = dict(mode="simulation", physical_runs=0, revision=REV, weights=WEIGHTS, cases=[])
    with ExitStack() as stack:
        temp = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        mcp = SerialMCP(repo / "build/index.js", temp)
        stack.callback(mcp.process.wait)
        stack.callback(mcp.process.kill)
        results["upstream"] = mcp.init()
        results["smoke"] = dict(serial=mcp.read(Board(cases()[0])), preflight=mcp.preflight())
        model = stack.enter_context(subprocess.Popen(["node", str(HERE / "model.mjs")],
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE, encoding="utf8"))
        stack.callback(model.stdin.close)
        for i, setup in enumerate(cases()):
            ref = old["cases"][i]
            assert ref["setup"] == vars(setup)
            original = next(a for a in ref["arms"] if a["arm"] == "direct")
            brief = original["calls"][0]["prompt"].split("\nObservations:")[0]
            options = sorted(["read_serial_snapshot", "safety_preflight", "scan_and_match_driver_address",
                              *["trace_and_correct_" + pin for pin in PINS], "stop"])
            board = Board(setup)
            events, calls = [], []
            visits = requests = 0
            verified = None
            for _ in range(LIMIT):
                prompt = brief + "\nObservations: " + json.dumps(events) + "\nChoose one action: " + ", ".join(options)
                action = ask(model, calls, prompt, options)
                if action == "stop":
                    events.append(["model", action, "stopped"])
                    break
                if action == "read_serial_snapshot":
                    obs = mcp.read(board)
                    if agent.contract(plan, obs).get("values"):
                        verified = obs
                elif action == "safety_preflight":
                    obs = mcp.preflight()
                elif action == "scan_and_match_driver_address":
                    requests += 1
                    obs = board.match_address()
                else:
                    visits += 1
                    requests += 1
                    obs = board.trace(action.removeprefix("trace_and_correct_"))
                events.append(["model", action, obs])
                if verified:
                    break
            answer = ask(model, calls, brief + "\nObservations: " + json.dumps(events)
                         + "\nClassify the evidenced original fault. Use healthy for a working installation,"
                         " unknown if insufficient evidence. Choices: " + ", ".join(LABELS), LABELS)
            evidence = bool(verified) if setup.family == "healthy" else setup.family in board.evidence
            results["cases"].append(dict(id=i+1, setup=vars(setup), diagnosis=answer,
                                   localized=answer == setup.family and evidence, hands_on=visits,
                                   operator_requests=requests, verified_frame=verified, events=events, calls=calls))
            args.output.write_text(json.dumps(results, indent=1), encoding="utf8")
            print(i+1, setup.family, answer, visits, bool(verified), flush=True)


if __name__ == "__main__":
    main()
