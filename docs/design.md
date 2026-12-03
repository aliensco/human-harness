# Designing and evaluating the human–AI bench loop

The person sets the goal and defines what success looks like. The agent chooses and runs the software work it can perform, then asks for a specific observation or physical change when it needs hands at the bench. The harness ties each observation to the action that produced it so either collaborator can pick up the work.

## From a first build to deployment

Two real-world trials define the product goal. For a first build, give a newcomer a supported kit and an everyday goal, such as reading the temperature on a balcony. Observe whether they can get a reading from the actual device, how long that takes and which instructions require outside help.

For deployment, give a second person a fresh board of the same revision and the first project's wiring, firmware version, configuration and acceptance check. Have them install it at the intended location, power-cycle it and verify a fresh reading where the user expects to see it. Record which steps they can reproduce and what they still have to ask the original builder. This second-device trial is the first deployment milestone.

## Design references

| Reference | What its authors studied | Design choice for Human Harness |
| --- | --- | --- |
| SWE-agent | An agent's interface to repository navigation, editing and test execution affected its performance on software engineering tasks. | Give a physical handoff a small, explicit interface. Name the endpoint, powered state, tool and reading to return. A reply such as “0.04 V” must survive a session restart and still belong to the right request. [NeurIPS 2024 paper](https://papers.nips.cc/paper/2024/hash/5a7c947568c1b1328ccc5230172e1e7c-Abstract-Conference.html) |
| Reflexion | The agent turned feedback on an attempt into a memory that informed later attempts. | Save the measured value and the result after the fix alongside any proposed lesson. A future agent can inspect why the lesson applied to that board. [NeurIPS 2023 paper](https://proceedings.neurips.cc/paper_files/paper/2023/hash/1b44b878bb782e6954cd888628510e90-Abstract-Conference.html) |
| DSPy | The authors optimized the behavior of a language-model pipeline against a task metric and examples. | Treat next-action selection as the part open to optimization. Score the active and candidate policies on identical starting evidence, including cases with different causes behind the same symptom. [ICLR 2024 paper](https://proceedings.iclr.cc/paper_files/paper/2024/hash/f1cf02ce09757f57c3b93c0db83181e0-Abstract-Conference.html) |
| Chat Debugging | An exploratory study of undergraduates debugging real analog circuits found errors in visual interpretation and overconfident suggestions in chat logs. | Give photos, firmware definitions and physical readings distinct sources. If a photo leaves a pin ambiguous, ask for a visible label or a targeted measurement. [Authors' paper](https://arxiv.org/abs/2608.02955) |

For the open-source comparison, GitHub displayed approximately 20.9k stars for SWE-agent and 39.4k for DSPy on December 3, 2026. Human Harness draws on their interface and evaluation designs. The hardware trials below define how to measure the effect here. [SWE-agent repository](https://github.com/SWE-agent/SWE-agent) · [DSPy repository](https://github.com/stanfordnlp/dspy)

## What counts as an improvement

The replay unit is one decision made with the observations available at that point. For example, “I²C scanner found nothing” can precede a firmware pin correction, a power measurement or a bus capture. Include the board revision, confirmed observations and available tools in the input. Reserve later readings, root cause and the successful fix for the operator or scorer. Check for duplicate incidents across the training and evaluation sets, including two records from the same repair.

The label should identify an action that helped distinguish the causes. Judge a candidate on its first action on each held-out case. Report raw wins, losses and ties against the active policy. Review each loss, especially a newly requested physical measurement when the agent already has enough evidence to act. Repeated policy tuning on the same held-out examples weakens their value as a test. Reserve new board revisions or newly collected incidents for an independent check.

## From replay to a real-board result

| Question | Acceptance test |
| --- | --- |
| Can a human steer an unfinished project? | Change the acceptance check midway. Resume the session and inspect the revised target, the work already completed and the evidence needed to close it. |
| Do handoffs survive interruptions? | Restart after a physical request. Record the person's terse reply, replay the same reply once more and verify that one observation belongs to the original request. |
| Is the new policy usable at the bench? | Present identical starting evidence about an unresponsive module to the baseline and the candidate. Include a case with a visible GPIO mismatch and one with matching pins plus an unknown supply. Inspect which action each version chooses. |
| Can a later finding correct the policy? | Use an independently reviewed counterexample to challenge a proposed rule. Check the comparison and verify that restoring the previous policy reproduces its recommendation on the original input. |

A replay score measures agreement with labeled actions. To measure practical benefit, run comparable real-board faults with the same firmware, available tools and acceptance check. Where possible, vary the order across operators or use equivalent boards to reduce familiarity effects. Record the number of physical actions, time to the first observation that changes the diagnosis, and the number of trials meeting the hardware acceptance check out of all trials. Keep blocked and unresolved trials in the denominator. Board-level performance remains an open measurement until these trials are conducted.
