# Bench harness

Use the harness when the user is working toward a result on real hardware and the session needs to survive a handoff or interruption. The agent runs the commands. The person can reply with a reading, log, photo or a short description in chat as usual.

Run `python <skill-dir>/scripts/bench.py --project <firmware-project> COMMAND` using Python 3.10 or later. Arguments and the active session ID are project-local. Commands return JSON. Run a command with `--help` for its arguments.

| Step | Command | Ownership |
| --- | --- | --- |
| Set the direction | `start --goal … --accept … --setup …` | Record the user's goal and acceptance check. Infer a check only when it directly follows from the request and state it visibly. Ask when an ambiguous check changes the work. Record board, revision, firmware and tools as known. |
| Work independently | `observe SESSION --source … --text …` | Use available code, logs, build/test tools and connected instruments in scope. Record useful evidence with its actual source, including unsolicited observations from the person. A hypothesis is not evidence. |
| Delegate the missing physical action | `request SESSION --instruction … --tool … --state … --expect … --why …` | Give one action at a time. Name the real board/endpoint, tool or mode, powered state, and exact result to return. Explain briefly what the result decides. Include the returned action ID in the handoff. |
| Receive the result | `report SESSION ACTION --outcome observed --text …` | Keep the person's literal reading or reported outcome. Use `blocked` if the action could not be performed or `skipped` if it was declined or superseded. Reply with the next action supported by the evidence; use available tools before asking for another physical step. |
| Resume | `list`, then `status SESSION` | Read the current goal, observations and pending action. Continue using the same session. If a result is already in the conversation, record it directly rather than asking for it again. |
| Verify | `finish SESSION --outcome met --summary … --evidence EVENT` | Close as `met` when observed results satisfy the user's acceptance check. Repeat `--evidence` for multiple observations. Leave it active when work can continue; use `unresolved` when ending without reaching the goal. |

For multi-step development, use `task-add SESSION --owner agent|human --text …` for concrete work items. For example, when adding a push-button input, the agent can implement debouncing and run recorded-input tests. The person can press the actual button and report how many edges appear. Attach `--task TASK_ID` to a physical request or an agent observation. The corresponding human report inherits its task. Mark a finished item with `task-update SESSION TASK_ID --status done --note … --evidence EVENT`. A passing software test and the observed board response each answer a different part of the user's acceptance check.

When the person changes direction, use `revise SESSION --instruction "their actual words" --goal … --accept …`; supply the fields that changed. Preserve the original revision on outstanding measurements and reconcile affected tasks. Closing a revised goal as met needs an observation from the current revision. A blocked instrument is evidence about available tools. Choose an alternative check before handing more work to the person.

The live session is stored in `.hardware-debug/sessions.sqlite3`. When a result is worth reusing, write the concise Markdown case described in [project memory](memory.md) and include the session ID for provenance. If the local runtime is unavailable, keep working with the same handoff structure in chat and capture any evidence in Markdown.

## Verify a second board

Once the first session has met its acceptance check, collect its exact board revision, firmware version, wiring and configuration. Record references to configuration containing secrets. Export the recipe to a UTF-8 JSON file and pass it with the firmware to the next operator. From a shell with UTF-8 output:

```sh
python bench.py handoff SOURCE_SESSION --board "ESP32 rev 1" --firmware "git commit abc123" --wiring "3V3 to 3V3, GND to GND, SDA to GPIO18, SCL to GPIO19" --config "sensor address 0x76" > board.json
python bench.py --project TARGET_PROJECT deploy --recipe board.json --unit balcony-02
```

Use the installed script path and an existing target project directory. In Windows PowerShell 5.1 pipe the export through `Out-File -Encoding utf8 board.json`. The agent runs these commands. The returned session keeps the first board's setup and acceptance criterion. Use the normal bench loop to bring up the named unit, power-cycle it when the criterion calls for that, observe its actual output and finish with its own evidence. Running deploy again with the same recipe and unit resumes the same session. Firmware installation uses the project's normal tools.
