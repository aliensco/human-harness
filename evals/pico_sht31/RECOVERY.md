# Address recovery and verified incident records

The release links a corrective action to the next successful serial capture. An operator report can contain the before/after endpoint. The runner persists the request ID, report ID, sample ID, changed endpoint and verified frame. Free-text reports are preserved. An ambiguous report or an incomplete sample cannot establish a verified change. Earlier structured changes remain in the record when more than one repair was attempted.

## Results

| Simulated installations (25 per row) | Fresh humidity | Model class correct | Evidence record matched | Operator requests | Physical visits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Previous Human Harness | 20 | 9 | — | 54 | 54 |
| Community Arduino MCP with the same model | 5 | 5 | — | 0 | 0 |
| Fixed technician procedure with MCP (no model) | 25 | — | 25 correct scripted diagnoses | 54 | 34 |
| This release, fixed-address firmware | 25 | 18 | 25 | 54 | 34 |
| This release, generated firmware | 25 | 15 | 25 | 34 | 34 |

The fixed-firmware arm matched the technician procedure on reads and labor. Generated firmware also recovered all five address mismatches, with zero operator requests for those cases. Across the suite it saved 20 requests relative to the procedure, all for running a scanner on the computer. Both still required 34 physical visits. The model missed all five SCL classifications in both new arms, even though each record identified the corrected SCL endpoint and a subsequent valid frame. These figures describe this suite and model only.

## Two different firmware conditions

**Unmodified fixed-address application.** This is the same existing-firmware simulation used for the competitors. On a device-missing diagnostic, a scanner/driver check precedes the wiring guide. The simulated operator runs the scan, changes the driver only for a responding sensor at a different address, and restores the application. It costs one operator request and zero physical visits. The next capture is automatic. If scanning finds no device, subsequent repair visits count exactly as before.

**Generated application.** This run compiles the actual generated Pico/SHT31 sketch twice, with the preferred address set to 0x44 and 0x45 respectively. The C++ program executes against mock Wire, driver and Serial implementations. Only the bus response and humidity setpoint are supplied by the fixture. Every capture starts a new host process, so this test covers discovery and startup recovery, not hot-plug timing, electrical behavior or USB transport. The shipped preference, probe order, driver initialization and output formatting determine what the runner sees. Changing the application is an explicit advantage in this arm. The previous competitor trials ran the fixed-address application.

A preferred address miss followed by a successful alternate initialization is included inside the same measurement frame. A missing device, rejected initialization, NaN or out-of-range humidity cannot produce a pass. An alternate binding with a valid sample establishes which address worked, not the reason the device's address strap was set that way.

## How to read the scores

Every arm uses the same 25 published simulated installations, five per family. Five controls are already working. The model is Qwen2.5-1.5B-Instruct Q4_K_M, using the previous weight hash, seed, greedy decoding, action limit and final classification choices. The new model sees the runner's verified incident record along with the action history. We keep two diagnosis metrics:

- **Model classification** retains the previous metric: the final answer must select the correct original class and the arm must have observed supporting evidence.
- **Evidence record** is a separately scored runtime output: a verified frame with a structured before/after change for the correct requested check, an in-frame preferred-address miss and successful binding, or an accepted first sample for a working control. The fixture label is used only by the scorer. A corrected pin and an immediate pass are evidence of a successful repair; this study does not establish sole causation in a compound failure.

All cases were known during development. The external MCP and fixed-procedure scores are the archived results on this suite. Circuit-Sensei, Boardex and other full systems were not scored here. Physical trials: zero.

## Reproduce

Set up the pinned model worker and weights as in [the original instructions](README.md). The second command needs a host C++17 compiler on PATH (or set CXX). Use a fresh output path.

```sh
python -B evals/pico_sht31/suite.py --harness-only --output fixed-run.json
python -B evals/pico_sht31/suite.py --harness-only --managed-firmware --output managed-run.json
```

[Fixed-address trace](evidence-result.json) · [Generated firmware trace](managed-release.json) · [Source and scope of competitor scores](EXTERNAL.md)
