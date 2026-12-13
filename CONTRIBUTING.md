# Contributing to Human Harness

Open an issue or pull request with the smallest setup that reproduces the problem. For hardware cases, include the board revision, sensor or peripheral model, wiring, the original failure, what changed, and the observed retest. Identify whether each reading came from a physical device or a simulation.

From the repository root, run the local checks relevant to your change.

```sh
python -B -X utf8 -m unittest discover -s evals -v
node --test evals/api.test.mjs evals/planner.test.mjs
```

[Replay fixtures](evals/README.md) · [Design and evaluation](docs/design.md) · [Desktop development](desktop/README.md)
