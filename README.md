[![Human Harness — build hardware with an AI teammate](docs/assets/repository-cover.png)](https://aliensco.github.io/human-harness/)

[Windows desktop workbench](desktop/README.md) combines electronics, 3D printing and CNC in one project with a single build handoff.

**Bridge the last mile between software and hardware AGI.**  
打通软件和硬件 AGI 的最后一公里。

[**Build a balcony thermometer**](https://aliensco.github.io/human-harness/#build) · [体验阳台测温](https://aliensco.github.io/human-harness/zh/#build) · [Bench simulator](https://aliensco.github.io/human-harness/#bench) · [Installation](#work-on-a-board) · [MIT license](LICENSE)

Human Harness helps you bring up your first hardware project and reproduce it on a second board. You choose what success looks like. Your coding agent handles the firmware and logs, then asks for a specific physical check when it needs your hands.

## Find your hardware

[Run your model on a hardware bench / 让模型调用台架工具](AGENT.md). The local runner exposes software tests, Arduino compilation and flashing, serial capture, device guides and one-step human handoffs as model tools. It resumes the same evidence-backed session after each physical check.

Describe a goal and list the boards and sensors you have in the [project planner](https://aliensco.github.io/human-harness/#build). Match catalog interfaces, identify missing parts, export a wiring plan and compile a sketch for the selected build. The guided profiles cover ESP32-DevKitC V4 and Raspberry Pi Pico with BME280, SHT31 and BH1750 breakouts. Multiple sensors can share the same bus.

Run your own bilingual site and planning API with Node.js 22+ using `node server.mjs`. Open the **Connect API** section on your site to connect it to the planner. [Deployment and model configuration / 自部署与模型接入](API.md)

Install Human Harness once. Its offline library includes all **1,590 device guides**. Use the [hardware atlas](https://aliensco.github.io/human-harness/#hardware) to find a peripheral, match a controller, name your board and record its physical connections. Export the assembly into your firmware project and ask the agent to bring up the connected devices together. [Assembly workflow](hardware-debug/references/assembly.md) · [Browse source guides](catalog/README.md)

## Try one measurement

An ESP32 scanner finds no sensor. The firmware pins match the wiring. The agent asks you to measure the supply **at the module**. You reply `0.04 V`. That reading stays attached to the request, so the next check follows the supply path. A repeat scan provides the evidence to close the case.

[Run this case in the browser](https://aliensco.github.io/human-harness/#bench) or run the local learning demo from a clone with Python 3.10+:

```sh
python examples/bench_to_policy.py
```

The demo uses synthetic incidents in a temporary directory. A fifth session tries the learned action order and then repeats the choice after rollback.

## Work on a board

Copy [hardware-debug/](hardware-debug/) into your firmware project's `.agents/skills/` for Codex or `.claude/skills/` for Claude Code. Start a new agent session in that project and invoke `$hardware-debug` or `/hardware-debug`, respectively.

> Help me read the temperature on my ESP32. Check the firmware first. I have a multimeter. Tell me one thing to measure when you need a reading from the board.

| At the bench | What the harness keeps |
| --- | --- |
| Bring up a board | Your goal, the acceptance check, shared tasks and the current physical request. [Bench commands](hardware-debug/references/bench-harness.md) |
| Resume a diagnosis | The original measurements, what changed and the result of the retest. [Project memory](hardware-debug/references/memory.md) |
| Improve the next check | A reviewed case, its replay score and a reversible policy version. [Learning loop](hardware-debug/references/replay.md) |
| Reproduce a build | A portable recipe with the board revision, firmware, wiring, configuration and acceptance check. Each target unit collects fresh evidence. [Board handoff](hardware-debug/references/bench-harness.md#verify-a-second-board) |

## Same-model hardware benchmark

[Current repair and address-recovery scores](evals/pico_sht31/RECOVERY.md) · [25 blinded Pico/SHT31 pairs](evals/pico_sht31/SUITE.md) · [Paired Pico/SHT31 trial and raw traces](evals/pico_sht31/RESULTS.md) · [Reproduction protocol](evals/pico_sht31/README.md). The report scores fault localization, operator requests, physical interventions and fresh readings separately for simulation and hardware.

## Verify and contribute

Run `python -B -X utf8 -m unittest discover -s evals -v` to exercise the local runtime. When contributing a hardware case, include the board revision, the failing check, a measurement, what changed, and the repeat of the original check. [Replay fixtures](evals/README.md) · [Research and evaluation design](docs/design.md)
