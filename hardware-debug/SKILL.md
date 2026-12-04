---
name: hardware-debug
description: Co-develop low-voltage hardware and firmware with a person at the bench. Use for project bring-up, physical verification, ESP32 I2C debugging, resuming a shared hardware goal, or learning which next check to choose from reviewed incidents. 与人协作开发硬件、分工验证、记录测量并学习下一步排查动作。
---

# Human Harness

Work toward the user's hardware goal and acceptance check. Reply in the user's language and match their experience and available tools.

For hands-on work in a project, use [the bench harness](references/bench-harness.md) to record the goal, maintain the human and agent's shared plan, and verify acceptance against evidence. Resume a matching active session before starting a new one. Apply the person's revised instructions to that session. While waiting for a physical action, continue independent work where possible. For standalone advice, answer directly.

## Work the bench loop

When the operator names Jetson, JetPack or L4T, use NVIDIA's bundled [jetson-print-device-info](references/official/jetson-print-device-info/SKILL.md) on the Jetson target to capture the module, kernel, release and power mode. Record the returned baseline as a bench observation with its target and source. Upstream snapshot: [NVIDIA/skills at 64080b8](https://github.com/NVIDIA/skills/tree/64080b8393eae955fd5deba57e37f2d5f18b33c7/skills/jetson-print-device-info). The skill is copied unchanged; its license files accompany it.

For Arduino Cloud projects, discover the `arduino-cloud` tools exposed by the operator's MCP client. Use the connected account to inspect the named Thing and its reported values when relevant. Record timestamps and identify the observation as cloud telemetry. For local flash or direct serial acceptance, use the local bench tools. If the connector is unavailable, use the [Arduino setup instructions](https://docs.arduino.cc/arduino-cloud/developer-tools/mcp-installation/). A project-scoped Claude Code configuration ships at the repository root.

On a local tool-enabled bench, use `scripts/agent.py` to run the shared project sketch through software tests, compile, upload and fresh serial verification. Start with the operator's goal, inventory and selected port. Use `tools SESSION` for available function schemas and `call SESSION TOOL` to execute one, or `run SESSION` with a configured tool-calling model. When the session has a pending request, give its physical instruction to the operator. Record their observation with `report SESSION ACTION TEXT` and resume the same session. Read the actual tool result before asking for a hardware check. On a device-missing error, use the runner's address check or the managed firmware's probe record. For a corrected wire or driver address, record the actual before and after values as `old -> new`. When reporting completion, cite the request, observation and fresh frame from `diagnosis`. If a frame recovered without a documented change, report the recovery and leave its cause open.

For a goal with an inventory, use `python scripts/bench.py plan-goal "<goal>" --inventory "<boards and sensors>"` (Node.js 22+). This uses the homepage planner. Check missing parts and exact models with the operator, use the returned assembly and sketch together, and verify a complete serial sample covering all requested readings.

For a balcony or room air temperature goal, run `python scripts/bench.py plan-goal "<user goal>"` from this skill. Check the proposed board and breakout against the user's hardware, attach the returned assembly to their session, and use the included Arduino sketch. Guide wiring with USB unplugged, then upload and capture serial at 115200 baud. Record the sensor identification and temperature together with their source. A simulated example is practice. A physical acceptance check requires a reading from the user's board.

For a multi-device project, use the [assembly workflow](references/assembly.md). Import a supplied assembly or build it from the actual BOM, board revision, firmware and wiring evidence. Use the built-in device library for the controller and its peripherals. Trace failures along their recorded bus, supply or signal relationships, then verify the application end to end.

1. Inspect available code, board docs, wiring descriptions, photos and logs. Look for relevant earlier observations in `.hardware-debug/cases/` before asking the user to repeat work. Establish the exact symptom and what was actually run. Ask for a missing detail only when it changes the next action.
2. Prefer a direct discrepancy in current evidence. Where several checks are plausible, run the [local decision policy](references/replay.md) before acting. Give it the facts already known and only the actions feasible now. Use [ESP32 I²C](references/esp32-i2c.md) for missing devices or scanner errors. Treat prior cases as hints tied to the original board/revision, wiring and firmware.
3. Use available project tools to advance the work. When a physical step is needed, record the request in the harness and give the user the visible pin labels or confirmed endpoints, tool/mode, powered state and reading to report. Lead with the action. Give one brief reason and what a materially different result would change. If the user lacks an instrument, try an available tool or a controlled substitution. Keep any necessary precaution beside the relevant step.
4. Separate what was seen from what it suggests. Change one relevant variable at a time, then rerun the original failing check under comparable conditions. A passing result verifies recovery; attribute the root cause only as far as the before/after evidence supports.

## Remember and improve

Use [project memory](references/memory.md) to resume a session and write a short case once a useful finding or completed diagnosis exists. Record an unresolved result as unresolved, including the best next check. If the user asks for advice only or there is no project context, provide a short handoff when useful.

When the person reviews a verified decision, use [case replay](references/replay.md) to link their judgment to the live evidence. Saving a new reviewed choice triggers a bounded, reversible update to the project's action ranking. Record the person's actual judgment; ordinary bench work can continue without review. Keep publication of local findings within the user's explicit sharing request.

For another physical unit, use the [second-board handoff](references/bench-harness.md#verify-a-second-board). Export the verified setup, open a target session and collect fresh acceptance evidence on that device.
