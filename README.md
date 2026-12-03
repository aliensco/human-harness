# Hardware Debug Skill

An open-source Agent Skill for hands-on embedded bring-up. The agent reads available code and logs, then guides one bench action at a time. Your measurements decide the next move. Verified findings carry forward to the next session.

一个面向 Maker 的硬件调试 Skill。AI 先看代码和日志，再告诉你下一步测哪里。每次排查留下读数和复测结果，下次可以接着用。

## Install

Clone this repository or download it from GitHub. Copy the entire [hardware-debug/](hardware-debug/) folder into the skills directory of the firmware project you want to debug.

| Agent | Project directory |
| --- | --- |
| Codex | `.agents/skills/` |
| Claude Code | `.claude/skills/` |

Start a new agent session in that project. In Codex, ask:

> Use $hardware-debug. My USB-powered ESP32 scans no addresses from a 3.3 V I²C module. Read my scanner code, then tell me the one thing to check. I have a multimeter.

For Claude Code, invoke `/hardware-debug` with the same request. [Project skill paths and manual installation](https://developers.openai.com/api/reference/cli#installation)

## What the first version covers

- ESP32 and I²C bring-up, including missing addresses, scan timeouts and driver failures after a device responds.
- Project-local Markdown memory under `.hardware-debug/cases/`. A case records the setup, first useful evidence, change and repeat of the original check.
- A [case replay workflow](hardware-debug/references/replay.md) to improve which check the Skill suggests first. The agent can draft a focused change from confirmed findings. Maintainers can compare the behavior against varied scenarios before merging it.

The Skill runs through your coding agent with ordinary project file access. You take the measurements and report the results. No special instrument connection is required.

## Contribute a case

Include the board and module revision, firmware or minimal reproduction, expected behavior, actual readings, the change, and the repeat of the original test. If you are proposing a new lesson, include a similar symptom with a different cause. [Replay instructions and starter fixtures](evals/README.md)

[MIT license](LICENSE)
