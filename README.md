# Human Harness

[English homepage](https://aliensco.github.io/human-harness/) · [中文项目主页](https://aliensco.github.io/human-harness/zh/)

**Our goal is to make it easy to build your first hardware project and deploy it wherever you need it.**

**我们的愿景是让每个人都能轻松上手硬件开发，把做好的设备部署到需要它的地方。**

An open-source harness for building and debugging hardware with an AI agent. **You set the goal and what counts as success.** The agent works through code, logs, builds and any available tools. When it needs a physical action, it gives you one concrete instruction. Your result goes back into the same session and determines the next step.

你可以从一句「我想知道阳台上现在多少度」开始。你决定想看到什么结果，AI 处理代码和日志，需要你接线或测量时，给你一个具体动作。今天的 Human Harness 从开发板调试和真机验证做起。我们希望下一位拿到这个项目的人，也能用留下的接线、固件和验收记录，把第二台设备装好并用起来。

## Run the learning loop

From a clone with Python 3.10 or later, run:

```sh
python examples/bench_to_policy.py
```

The example runs four scripted ESP32 sessions through the same commands used at the bench. It records the candidate actions before any measurement, receives simulated operator feedback and retests, then learns which check to try first. A fifth session uses the promoted policy. The example rolls it back and repeats the choice. All data lives in a temporary project.

## Work on a board

Copy the entire [hardware-debug/](hardware-debug/) folder into `.agents/skills/` for Codex or `.claude/skills/` for Claude Code, inside your firmware project. The persistent harness uses Python 3.10+ and its standard library. Start a new session in the firmware project and use `$hardware-debug` in Codex or `/hardware-debug` in Claude Code. [Manual skill installation](https://developers.openai.com/api/reference/cli#installation)

> $hardware-debug 目标是让 ESP32 扫到新接的 I²C 模块。验收条件是同一个扫描程序重跑后稳定看到预期地址。先自己看项目代码和日志。我手边有万用表，真机需要我动手时给我一个具体动作。

For a confirmed 3.3 V module with no visible wiring mismatch, a handoff might read:

> 保持 USB 供电，万用表拨直流电压档。黑表笔接模块 GND，红表笔碰模块 3V3。回我读数，单位 V。接近 3.3 V 就查总线，接近 0 V 就追供电线。

Reply `0.02 V` in chat. The agent attaches that result to the pending action and uses it to choose the next check. The person at the bench can also say a step is blocked and explain why.

## How it works

| Part | Role |
| --- | --- |
| [Skill](hardware-debug/SKILL.md) | Decides when the agent can act, when it needs the person and how to turn the result into the next decision. ESP32 I²C is the first detailed playbook. |
| [Session runtime](hardware-debug/scripts/bench.py) | Tracks the person's goal, revisions, shared tasks, pending physical action and verification evidence. Independent agent tasks can continue while an operator measures the board. |
| [Project memory](hardware-debug/references/memory.md) | Turns useful findings into short Markdown cases for the next session. |
| [Decision policy and replay](hardware-debug/references/replay.md) | Records feasible actions and live policy versions. A reviewed result triggers one training, evaluation and promotion attempt. Each accepted version retains its per-case comparison and can be rolled back. |

The agent runs the [bench commands](hardware-debug/references/bench-harness.md). The user can stay in chat. To inspect sessions directly from a project with the Codex layout:

```sh
python .agents/skills/hardware-debug/scripts/bench.py list
python .agents/skills/hardware-debug/scripts/bench.py status SESSION_ID
```

## Verify and contribute

Run `python -B -X utf8 -m unittest discover -s evals -v` for the regression suite. It exercises shared work, policy learning across successive versions, concurrent attempts, interruptions, session resumption and end-to-end replay. The [design and evaluation notes](docs/design.md) connect the implementation to SWE-agent, DSPy and feedback-based learning research, and describe how to measure the effect on a real board.

Include the board and module revision, firmware or minimal reproduction, expected behavior, actual readings, the change, and the repeat of the original test. When proposing a new lesson, include a similar symptom with a different cause. [Replay fixtures](evals/README.md)

[MIT license](LICENSE)
