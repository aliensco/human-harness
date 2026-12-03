# Human Harness

**A closed loop for humans and AI to operate real hardware together.**

**AI 与人闭环操作硬件。**

An open-source harness for building and debugging hardware with an AI agent. **You set the goal and what counts as success.** The agent works through code, logs, builds and any available tools. When it needs a physical action, it gives you one concrete instruction. Your result goes back into the same session and determines the next step.

一个让人与 AI 一起开发硬件的开源 harness。你定方向和验收条件，AI 自己处理它能做的工作。需要在真机上接线、测量、按键或复测时，它告诉你具体怎么做。你回一句结果，AI 就能继续推进。关掉聊天，排查状态也留在项目里。

## Try it

Copy the entire [hardware-debug/](hardware-debug/) folder into `.agents/skills/` for Codex or `.claude/skills/` for Claude Code, inside your firmware project. The persistent harness uses Python 3.10+ and its standard library. Start a new session in the firmware project and use `$hardware-debug` in Codex or `/hardware-debug` in Claude Code. [Manual skill installation](https://developers.openai.com/api/reference/cli#installation)

> $hardware-debug 目标是让 ESP32 扫到新接的 I²C 模块。验收条件是同一个扫描程序重跑后稳定看到预期地址。先自己看项目代码和日志。我手边有万用表，真机需要我动手时给我一个具体动作。

For a confirmed 3.3 V module with no visible wiring mismatch, a handoff might read:

> 保持 USB 供电，万用表拨直流电压档。黑表笔接模块 GND，红表笔碰模块 3V3。回我读数，单位 V。接近 3.3 V 就查总线，接近 0 V 就追供电线。

Reply `0.02 V` in chat. The agent attaches that result to the pending action and uses it to choose the next check. The person at the bench can also say a step is blocked and explain why.

## How it works

| Part | Role |
| --- | --- |
| [Skill](hardware-debug/SKILL.md) | Decides when the agent can act, when it needs the person and how to turn the result into the next decision. ESP32 I²C is the first detailed playbook. |
| [Session runtime](hardware-debug/scripts/bench.py) | Stores goal, acceptance criteria, evidence and at most one pending physical action per session in the project. Supports resuming and tracing verification to observations. |
| [Project memory](hardware-debug/references/memory.md) | Turns useful findings into short Markdown cases for the next session. |
| [Case replay](hardware-debug/references/replay.md) | Uses verified cases to propose and evaluate changes to future check ordering. |

The agent runs the [bench commands](hardware-debug/references/bench-harness.md). The user can stay in chat. To inspect sessions directly from a project with the Codex layout:

```sh
python .agents/skills/hardware-debug/scripts/bench.py list
python .agents/skills/hardware-debug/scripts/bench.py status SESSION_ID
```

## Contribute a case

Include the board and module revision, firmware or minimal reproduction, expected behavior, actual readings, the change, and the repeat of the original test. When proposing a new lesson, include a similar symptom with a different cause. [Replay fixtures](evals/README.md)

[MIT license](LICENSE)
