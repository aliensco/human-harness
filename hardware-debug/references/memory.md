# Project memory

Keep one Markdown file per incident under `.hardware-debug/cases/` at the project root. Use an existing project convention when it already serves this purpose. Use `YYYY-MM-DD-board-symptom.md`; update the same case on resume and add a suffix for a genuinely separate incident with the same slug. Create files when there is an observation worth retaining and the task permits workspace writes.

On a new session, search case filenames and headings by board, peripheral, and symptom, then read the matches. Verify that revision, firmware and wiring still apply. Reuse the most informative checks and recap open cases without turning their hypotheses into facts.

Use this compact format for new cases:

```markdown
# <board and symptom>

- Status: open | verified
- Setup: <board/revision, module, wiring, firmware version or commit, tools>
- Reproduction: <the failing check and what happened>

## Observations
- <power state, named measurement points, tool/mode, actual value or log excerpt>

## Change and verification
- Change: <one relevant change, or pending>
- Repeat of original check: <actual result, or pending>
- Finding: <supported cause, or working hypothesis and what remains open>

## Lesson
- <earliest discriminating evidence, applicable conditions, and any wasted step>
- Next check: <for open cases>
```

Use reported measurements and observed logs as evidence. Mark `verified` after the original check passes following the change. If multiple things changed, record recovery and leave causal attribution open. Keep cases local by default. When sharing is requested, use a short redacted case that preserves the electrical details needed to reproduce the finding.
