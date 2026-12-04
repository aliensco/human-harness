# Competing hardware loops on the Pico fixture

## What was compared

- **Boardex** is a close system-level peer. Its agent plans a bring-up, builds and flashes, can drive a logic analyzer, and associates checks with capture artifacts. We inspected its public Nucleo-F303RE/BMP180 recording: the serial artifact includes a temperature of 31.9 °C and pressure of 91754 Pa. Of 186 events, two checks were recorded as passing and the terminal event was `run.failed` at the 40-turn limit. That is evidence from the authors' physical bench. We did not measure Boardex on our Pico suite. [Project](https://github.com/ankayca/boardex) · [Pinned event stream and artifacts](https://github.com/ankayca/boardex/tree/ca12fea6bbd3b286a178142dfa9db4b9bc83cfc9/records/bmp180-run)
- **Firment** supplies build, flash, debug probe, serial and logic-analyzer tools. Its published HIL benchmark includes hardware measurements and distinguishes executed cases from six unrun cases (eight of fourteen ran). Those targets and scoring weights differ from our Pico installation checks. [Upstream benchmark](https://github.com/MoRiv447/Firment#-benchmark--2026-10)
- **Agentic HIL** connects coding agents to a permissioned bench and uses test plans to check hardware responses. The project demonstrates a passing run and a deliberately wrong expectation on a real board, with attached evidence. [Board workflow and reports](https://agentic-hil.github.io/docs/use-cases/develop-on-your-board/)
- **HardwareMCP Arduino MCP Server** is a community Arduino CLI tool server. We ran its unmodified stdio MCP server as the external tool arm below. Its scope includes compiling, uploading, serial access and safety preflight. A coding agent supplies the surrounding workflow. [Pinned upstream source](https://github.com/hardware-mcp/arduino-mcp-server/tree/c020098a05b0d259320df2756fde09e7ca6fecc0)

## Protocol

We add an external arm to the [25-pair suite](SUITE.md). The direct and Human Harness scores come from the previously published traces at commit cc1f563. The new arm uses the exact same 25 hidden setups, public briefs, model hash, CPU runtime, sampling settings, 12-step limit and final classification prompt. All inputs, tool choices and observations are recorded. Same model and fault do not imply identical menus: the interfaces and their orchestration are the treatment. This is a menu-constrained after-upload simulation, with one deterministic run per setup.

The upstream server is built from its lockfile and contacted through MCP initialize, tools/list and tools/call. Only the Arduino CLI / physical transport is replaced. The server's monitor subprocess returns the current fixture bytes, and the shared serial validator scores the resulting frame. The model can invoke upstream `read_serial_snapshot` and `safety_preflight`. The latter receives the intended wiring and returns BOARD_UNKNOWN for this Pico at this revision. The preflight and monitor were exercised before scoring. Our test client also lets the model ask the same simulated operator as the direct arm to trace/correct any wire or scan and match the driver address. Only host/bench operations applicable to this fixed, already-flashed fixture are included. We did not evaluate free-form firmware rewriting, live instruments, other MCP clients, or the upstream project's whole tool catalog.

As an availability check, we separately ran a **fixed technician procedure** with no model, using the same MCP transport and fixture access. It reads serial, asks for a scan/address match after failure, reads again, then traces SDA, VIN, SCL and GND in that order with a fresh read after each step. It stops on the first accepted frame. The procedure sees only returned observations and is written specifically for these fault families. Its score is an engineering reference and is not credited to the upstream model-driven arm.

## Reproduction

Prepare the GGUF worker as in the [original protocol](README.md), install Node 24 and Python 3.11+, and run from the Human Harness repository root. The external server is a separate checkout.

```sh
git clone https://github.com/hardware-mcp/arduino-mcp-server ../arduino-mcp-server
git -C ../arduino-mcp-server checkout c020098a05b0d259320df2756fde09e7ca6fecc0
npm --prefix ../arduino-mcp-server ci --ignore-scripts --no-audit --no-fund
npm --prefix ../arduino-mcp-server run build
python -B evals/pico_sht31/arduino_mcp_trial.py --upstream ../arduino-mcp-server --output new-mcp.json
python -B evals/pico_sht31/arduino_mcp_control.py --upstream ../arduino-mcp-server --output new-control.json
```

The upstream package manifest says 0.2.9 while its MCP handshake advertises 0.2.5. The pinned Git revision identifies the executable tested.
