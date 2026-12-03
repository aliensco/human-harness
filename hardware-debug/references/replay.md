# Learn which bench action to take first

The local policy ranks **feasible actions supplied by the agent**. Its baseline is their supplied order. A policy version contains small rules mapping one or two observed facts to an action. After each new reviewed case the engine tries at most one policy change. The next iteration starts from the active version.

## Use during a live session

1. When there are multiple plausible next checks, call `decision.py choose SESSION --tag empty-i2c-scan --tag pins-checked --option inspect-pin-config --option measure-module-supply` before acting. Like the bench CLI, scripts accept `--project PATH` before the subcommand. Use stable names for equivalent checks and the same IDs across cases. `pins-checked` means actual wiring and running firmware agree. Include only facts already available and options possible with the tools on hand. List options in your ordinary order **before applying learned preferences**.
2. The event records the candidate actions, policy version, ranking, and incident split. Use the highest-ranked action consistent with the present evidence. If fresh evidence changes the decision, record the observation. For independent incidents the default train/holdout split is deterministic from the incident ID. Supply the same `--incident ID` whenever multiple sessions revisit one physical fault. Use `--split` before acting for a preassigned evaluation protocol.
3. Proceed using the bench session. Record the actual observation and the verification of the human's acceptance criterion. Operational sessions work even when the person has no lesson to contribute.
4. Once the goal is met and the person has identified which first check was useful and why, run `decision.py learn SESSION DECISION --best ACTION --reviewer NAME --reason TEXT --evidence EVENT`. Quote their judgment faithfully. Cite an observation obtained after this choice and before a subsequent choice. The finish record must cite verification at or after that observation under the same goal revision. The harness records one reviewed choice per incident. An identical retry has no additional learning effect.

`learn` runs one improvement attempt transactionally. It fits a rule on training cases and compares it with the active policy on both splits. Promotion requires positive total rank gain in each split, zero per-case rank regressions, and a related held-out case retaining a different correct first action while the proposed action was feasible. Insufficient evidence leaves the version in place and the review available for a later iteration. A matching rule only reorders actions the agent actually offered.

## Inspect and reverse a change

Run these from the firmware project with the full path to the installed script:

```sh
python <skill-dir>/scripts/improve.py status
python <skill-dir>/scripts/improve.py audit VERSION
python <skill-dir>/scripts/improve.py rollback --version VERSION
```

For manual experiments, `propose` returns the strongest training-derived candidate. `evaluate ID` shows per-case ranks, gains and counterexamples. `promote ID` repeats evaluation against current data before activation. `iterate` makes one bounded attempt. `add-case --help` describes importing already reviewed independent incidents; use `--iterate` on import if immediate iteration is wanted. Keep synthetic fixtures in a separate disposable project.

Rank gain measures agreement with a reviewer's next-action label. Repeated reuse of validation incidents can overfit that set. Use fresh board revisions and previously unseen incidents to measure actual time and bench actions. The SQLite policy and review corpus stay under `.hardware-debug/learning/`. The human-readable case in [project memory](memory.md) preserves details useful for other kinds of diagnosis.
