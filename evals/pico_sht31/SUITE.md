# Blinded Pico + SHT31 installation checks

This simulation measures first-pass diagnosis and recovery with the released Human Harness tool surface and the same local model acting without tools. Results appear on the [English homepage](https://aliensco.github.io/human-harness/#benchmark) and [中文主页](https://aliensco.github.io/human-harness/zh/#benchmark). The case manifest, grounded observations and all model calls are in [suite-result.json](suite-result.json).

The following results describe commit [cc1f563](https://github.com/aliensco/human-harness/tree/cc1f563). The [current recovery comparison](RECOVERY.md) measures the updated runner.

## Observed results

| Five pairs per condition | Direct correct / visits / fresh frames | Harness correct / visits / fresh frames |
| --- | ---: | ---: |
| SDA wiring | 0 / 24 / 0 | 3 / 5 / 5 |
| SCL wiring | 0 / 24 / 0 | 0 / 15 / 5 |
| Supply or ground open | 0 / 24 / 0 | 1 / 14 / 5 |
| Fixed driver address mismatch | 0 / 24 / 0 | 0 / 20 / 0 |
| Working control | 3 / 24 / 3 | 5 / 0 / 5 |
| **All 25** | **3 / 120 / 3** | **9 / 54 / 20** |

Visits in this table are totals, including failed attempts. The direct arm delegated 267 actions to the simulated operator, including the 120 visits. The Harness arm delegated 54 actions, all physical visits. Eleven Harness trials ended with valid humidity but an incorrect final classification. In the five address trials the direct arm never selected its scan action; the Harness arm checked four wires per trial without resolving the mismatch. Physical trials conducted: zero.

## Case design

Five setups in each of five families yield 25 pairs (50 independent simulated installations). Each family uses the same five humidity values and the same alternating configured addresses. SDA and SCL each have three wrong GPIO destinations and an open lead at either end. Supply faults include an open VIN lead at either end, an open ground return at either end and an isolated supply rail. Address cases use both mismatch directions between 0x44 and 0x45, repeated at different humidity setpoints. Healthy controls vary configured address and humidity. These are five families with within-family variants, not 25 independent failure mechanisms.

The simulated installation uses a fixed-address application in both arms. The stock Human Harness SHT31 sketch probes both supported addresses. This fixture deliberately models an existing application configured for just one address, rather than claiming the generated dual-address sketch has this bug. Build, upload, I²C, human actions and serial data are simulated. Model inference, runner state transitions, reports and serial-frame acceptance run locally.

Each pair starts after upload, before the first serial capture. The model sees the goal, intended wiring, configured driver address and observations requested during that arm. The latent setup, trial ID, other arm and answer key stay out of the prompts. The categories are available as possible answers in every final classification, including unknown. Both arms have a fresh board and a cleared model context. Case order is shuffled with seed 841. Arm order alternates. The scripts do not train on results.

## Decisions and scores

- The same CPU GGUF, Q4_K_M quantization, seed 42 and greedy decoding run throughout. Each arm gets at most 12 action steps plus a final classification. The baseline is menu-constrained text interaction with a simulated operator. Its options include tracing and correcting any wire and scanning and matching the fixed driver address to a responding sensor.
- The Harness arm uses the existing Runner tools on a fresh session. As in the shipping loop, the controller executes a mandatory guide or bench request when it is the sole next step. The model selects discretionary tools, receives compact observations and classifies the result. The automatic read following a bench report does not use a separate decision. The runner's existing lifetime tool budget still applies. The hardware runner currently exposes wire tracing on NO DEVICE and has no equivalent scan-and-reconfigure tool. The evaluation measures that limitation as delivered.
- A correct diagnosis requires both the correct class and supporting evidence obtained by that arm. Both an open VIN and an open ground are scored as power faults. A working control needs an accepted frame and the healthy classification. Guessing a label without observing the fault earns no credit.
- One trace–correct–reconnect operation is one physical visit. An operator serial read or host-side scan counts as assistance but not as a physical visit. Mean visits on the homepage include unsuccessful trials. The case details disclose actual counts.
- Recovery requires a new complete Pico/SHT31 frame accepted by the production serial checker. A model answer, a repair report or a fixture setpoint alone earns no credit. A healthy control passes recovery on its first valid capture. All results are simulated, with no physical trials.

## Repeat the run

Set up the pinned model worker and HH_GGUF as in the [original protocol](README.md). Then choose a new output path.

```sh
python -B -X utf8 evals/pico_sht31/suite.py --output new-suite.json
```

The script checks the weight hash and saves progress after each complete pair. Published outputs are a single deterministic run per setup. No pass-rate inference for other boards, models or field conditions is implied.
