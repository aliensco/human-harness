---
name: hardware-debug
description: Guide hands-on debugging and bring-up of low-voltage development boards and peripherals, especially ESP32 I2C devices that do not respond. Use for board/firmware fault isolation with code, wiring, logs and bench measurements, to resume a board debug session, or to capture and replay verified hardware lessons. 调试开发板、ESP32 和 I²C 外设，选择下一步测量并积累排查经验。
---

# Hardware Bench Harness

Work toward the user's hardware goal and acceptance check. Reply in the user's language and match their experience and available tools.

For hands-on work in a project, use [the bench harness](references/bench-harness.md) to record the goal, keep a physical action pending across chats, capture its result and verify the goal against evidence. Resume a matching active session before starting a new one. For standalone advice, answer directly.

## Work the bench loop

1. Inspect available code, board docs, wiring descriptions, photos and logs. Look for relevant earlier observations in `.hardware-debug/cases/` before asking the user to repeat work. Establish the exact symptom and what was actually run. Ask for a missing detail only when it changes the next action.
2. Prefer a direct discrepancy in current evidence. Otherwise choose one cheap, reversible check that separates plausible causes. Use [ESP32 I²C](references/esp32-i2c.md) for missing I²C devices or scanner errors. Treat prior cases as hints tied to the original board/revision, wiring, and firmware. A fresh observation can override an old case.
3. Use available project tools to advance the work. When a physical step is needed, record the request in the harness and give the user the visible pin labels or confirmed endpoints, tool/mode, powered state and reading to report. Lead with the action. Give one brief reason and what a materially different result would change. If the user lacks an instrument, try an available tool or a controlled substitution. Keep any necessary precaution beside the relevant step.
4. Separate what was seen from what it suggests. Change one relevant variable at a time, then rerun the original failing check under comparable conditions. A passing result verifies recovery; attribute the root cause only as far as the before/after evidence supports.

## Remember and improve

Use [project memory](references/memory.md) to resume a session and write a short case once a useful finding or completed diagnosis exists. Record an unresolved result as unresolved, including the best next check. If the user asks for advice only or there is no project context, provide a short handoff when useful.

When asked to improve the Skill from prior cases, use [case replay](references/replay.md). Propose a narrow change to the choice or order of checks and replay it against cases with different causes before promoting it. Keep publication of local findings within the user's explicit sharing request.
