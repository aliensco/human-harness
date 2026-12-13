<p align="center">
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="docs/assets/human-harness-logo.png" width="112" alt="Human Harness logo">
</p>

<h1 align="center">Human Harness</h1>

<h2 align="center"><a href="https://github.com/aliensco/human-harness/releases/download/v0.1.0/Human-Harness-0.1.0-Windows-x64.zip">↓ Download desktop app · Windows x64</a></h2>

<p align="center">Portable ZIP, approx. 159 MB. Extract the whole folder and open <code>Human Harness.exe</code>. <a href="https://github.com/aliensco/human-harness/releases">All releases</a></p>

<h3 align="center">Bridge the last mile between software and hardware AGI.</h3>

<p align="center">
  An open-source workbench for building with AI, from a project idea to wiring, firmware, 3D printing and CNC files.
  Bring your own model API and keep bench measurements in the same debugging session.
</p>

<p align="center">
  <a href="API.md"><img alt="Model API · Self-hosted" src="https://img.shields.io/badge/Model_API-Self--hosted-295167?style=for-the-badge"></a>
  <a href="catalog/README.md"><img alt="Device library · 1,590 guides" src="https://img.shields.io/badge/Device_library-1%2C590_guides-37664E?style=for-the-badge"></a>
  <a href="LICENSE"><img alt="License · MIT" src="https://img.shields.io/badge/License-MIT-464D49?style=for-the-badge"></a>
</p>

<p align="center">
  <strong><a href="https://aliensco.github.io/human-harness/">Project site</a></strong> ·
  <strong><a href="https://aliensco.github.io/human-harness/#bench">Bench simulator</a></strong> ·
  <strong><a href="desktop/README.md">Desktop guide</a></strong> ·
  <strong><a href="evals/pico_sht31/RECOVERY.md">Benchmark results</a></strong>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="#find-your-hardware">Hardware catalog</a> ·
  <a href="#work-on-a-board">Bench workflow</a> · <a href="#verify-and-contribute">Contribute</a>
</p>

## Quick start

[Download the portable Windows x64 app](https://github.com/aliensco/human-harness/releases/download/v0.1.0/Human-Harness-0.1.0-Windows-x64.zip), extract it, and open `Human Harness.exe`.

For development from source, run the workbench from the repository root.

```sh
npm ci
npm run desktop
```

Try the balcony temperature and humidity project to generate a wiring plan, Arduino sketch, printed enclosure and CNC mounting panel. The desktop Chat panel can use your own OpenAI-compatible server. [Desktop setup and Windows packaging](desktop/README.md)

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
