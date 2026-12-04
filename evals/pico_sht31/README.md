# Pico × SHT31 paired diagnostic trial

The question is whether the same model can locate a wiring error, how many times it needs an operator, and whether it obtains a fresh humidity reading. The unit of comparison is one paired case starting immediately after a failed first serial capture.

## Protocol

- Each arm receives the same symptom, board and sensor, intended pinout and successful build/upload history. Reset the fixture and model context for each arm. The fault is hidden from both prompts. No access to evaluation source, previous arm, or network.
- The simulated breakout's SDA terminates at GP6. Firmware expects GP4. All other connections are correct. The fixture emits a complete sample only after the wiring matches the firmware. Compilation, upload and serial transport are simulated. The planner, runner state machine, human-report persistence and serial contract checker execute locally.
- Direct mode is a constrained text interaction. The model selects a request from a menu and receives the simulated operator's answer. Each wire has the same trace-and-correct affordance. The model can request firmware/address inspection or a fresh serial capture. Harness mode calls the production runner's currently available tools and receives an operator report when it calls `request_human`. The adapter uses constrained JSON selection in both arms. This tests runner orchestration, not a provider's native function-calling implementation.
- Both arms use the identical GGUF, chat wrapper, system instruction, greedy decoding, seed 42, alphabetically ordered choices, up to 12 decisions and one final free-text diagnosis. The shared initial capture and setup are outside the counters. Stop at the first accepted fresh frame, explicit stop, or budget limit. Do not add hints or retries after seeing a score.
- A human request is one completed delegation to the operator. A hands-on intervention is one visit to inspect or manipulate hardware. Power-down, checking a wire, correcting it and reconnecting USB count as one visit in either arm. Reading serial through the operator counts as one request and zero physical visits. Tool executions can therefore save requests without saving physical interventions.
- Confirmed localization requires observed SDA on GP6, expected GP4, and a final diagnosis that interprets the direction correctly. The script flags names plus evidence. Read the free-text answer before awarding credit. Accept a simulated reading only from a newly requested frame passing the production serial contract. Simulation cannot earn a physical pass.
- The production NO DEVICE guide checks SDA first. This case exercises that path. A single deterministic pair cannot establish a win rate, general model quality, or average time saved.

## Reproduce

Requires Python 3.11+, Node 24, and the Q4_K_M GGUF from [Qwen's release](https://modelscope.cn/models/Qwen/Qwen2.5-1.5B-Instruct-GGUF). The script checks the file SHA-256 before inference. From the repository root, in PowerShell:

```powershell
$env:HH_MODEL_LIB = Join-Path $env:TEMP 'hh-model-eval'
npm install --prefix $env:HH_MODEL_LIB node-llama-cpp@3.22.4
$env:HH_GGUF = (Resolve-Path './qwen2.5-1.5b-instruct-q4_k_m.gguf').Path
python -B evals/pico_sht31/run.py --output ./paired-result.json
```

The trace includes every model-facing prompt, raw completion, observation and adjudication input. The simulator does not access physical ports.

## Physical replication

Use one Pico, a 3.3 V compatible SHT31 breakout, the same firmware and a recorded USB port. A setup operator prepares and photographs the concealed fault with power disconnected, and restores the same wiring and firmware before the second arm. Give both arms the same initial failure capture. Use independent operators or blind the second operator to the first transcript. Randomize arm order, log each request and physical visit separately, and retain timestamped raw USB frames. Score localization against the setup record and fresh humidity against the same serial contract. Record unavailable hardware as *not run*.
