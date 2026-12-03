# Improve the Skill with case replay

Use this workflow when asked to improve the Skill from case records. Keep the lesson traceable to its evidence and scope (board family, voltage, setup, available tools).

1. Pick a verified case with a costly detour and identify the first check that would have avoided it. Draft one change to the decision guidance. A single case can support a hint for the matching setup; use varied evidence before making a broad rule.
2. Compare the original and candidate guidance in fresh sessions against the same starting evidence. Keep the outcomes and later observations with the person playing the bench. Reveal only observations that the assistant asks for or can obtain from the visible artifacts. Use cases with at least one different cause behind the same symptom and include a setup with fewer tools.
3. Track turns to the first discriminating observation, number of bench actions, and whether the cause and recovery are supported. Capture missing or poorly specified instructions and any regression where a direct mismatch in the input was overlooked.
4. Keep the narrowest change that helps without regressing the counterexamples. Document the source cases and replay outcome in the proposed diff or PR. If evidence is incomplete, keep the candidate as a hypothesis and say what case would help test it.

The repository's `evals/` contains starting prompts and operator notes. A case captured in a project can be replayed using its original reproduction and the same evidence-reveal approach.
