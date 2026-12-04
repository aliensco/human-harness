"""Persist the handoff between an agent and a person at a hardware bench."""

import argparse
import json
import sqlite3
import sys
import uuid
import device_library
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path


def timestamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@contextmanager
def database(path, *, create=False):
    directory = path.parent
    if create:
        directory.mkdir(exist_ok=True)
        ignore = directory / ".gitignore"
        if not ignore.exists():
            try:
                with ignore.open("x", encoding="utf-8") as stream:
                    stream.write("/sessions.sqlite3*\n")
            except FileExistsError:
                pass
    if not create and not path.is_file():
        raise ValueError("No bench sessions in this project. Run start first.")

    connection = sqlite3.connect(path)
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute(
                "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, data TEXT NOT NULL)"
            )
            yield connection
    finally:
        connection.close()


def add_event(session, kind, **data):
    event = {
        "id": len(session["events"]) + 1,
        "time": timestamp(),
        "kind": kind,
        "goal_version": session.get("goal_version", 1),
        **data,
    }
    session["events"].append(event)
    return event


def start(connection, args, *, identifier=None, deployment=None):
    session = {
        "id": identifier or uuid.uuid4().hex,
        "goal": args.goal,
        "acceptance": args.accept,
        "goal_version": 1,
        "tasks": [],
        "setup": args.setup,
        "started": timestamp(),
        "status": "active",
        "pending": None,
        "events": [],
    }
    if deployment:
        session["deployment"] = deployment
        if "assembly" in deployment["recipe"]:
            session["assembly"] = deployment["recipe"]["assembly"]
    connection.execute(
        "INSERT INTO sessions VALUES (?, ?)", (session["id"], json.dumps(session))
    )
    return session


def handoff(connection, args):
    source = session_command(connection, argparse.Namespace(session=args.session, command="status"))
    if source["status"] != "met":
        raise ValueError("Verify the source board before exporting its handoff.")
    finish_event = source["events"][-1]
    return {
        **({"assembly": source["assembly"]} if "assembly" in source else {}),
        "format": "human-harness/board-handoff/v1",
        "source": source["id"],
        "goal": source["goal"],
        "acceptance": source["acceptance"],
        "board": args.board,
        "firmware": args.firmware,
        "wiring": args.wiring,
        "configuration": args.config,
        "source_verification": finish_event["text"],
    }


def deploy(connection, args):
    with args.recipe.open(encoding="utf-8-sig") as stream:
        recipe = json.load(stream)
    if not isinstance(recipe, dict) or recipe.get("format") != "human-harness/board-handoff/v1":
        raise ValueError("Expected a Human Harness board handoff v1.")
    fields = ("source", "goal", "acceptance", "board", "firmware", "wiring", "configuration", "source_verification")
    if any(not isinstance(recipe.get(field), str) or not recipe[field].strip() for field in fields):
        raise ValueError("The handoff is missing required board or verification details.")
    deployment = {"unit": args.unit, "recipe": {field: recipe[field] for field in fields}}
    if "assembly" in recipe:
        deployment["recipe"]["assembly"] = device_library.validate(recipe["assembly"])
    key = json.dumps([recipe["source"], args.unit])
    identifier = uuid.uuid5(uuid.NAMESPACE_URL, key).hex
    existing = connection.execute("SELECT data FROM sessions WHERE id = ?", (identifier,)).fetchone()
    if existing:
        session = json.loads(existing[0])
        if session.get("deployment") != deployment:
            raise ValueError("This unit already has a session for a different handoff from that source.")
        return session
    setup = argparse.Namespace(goal=recipe["goal"], accept=recipe["acceptance"], setup=recipe["board"])
    return start(connection, setup, identifier=identifier, deployment=deployment)


def list_sessions(connection, _args):
    sessions = (json.loads(row[0]) for row in connection.execute("SELECT data FROM sessions"))
    return [
        {key: session[key] for key in ("id", "started", "status", "goal", "pending")}
        for session in sorted(sessions, key=lambda session: session["started"], reverse=True)
    ]


def check_evidence(session, evidence):
    observed_ids = {
        event["id"] for event in session["events"]
        if event["kind"] == "observation"
        or (event["kind"] == "report" and event["outcome"] == "observed")
    }
    if set(evidence) - observed_ids:
        raise ValueError("Evidence must cite observations or observed human reports from this session.")


def revise(session, args):
    goal = args.goal or session["goal"]
    acceptance = args.accept or session["acceptance"]
    previous = {"goal": session["goal"], "acceptance": session["acceptance"]}
    if (goal, acceptance) == (previous["goal"], previous["acceptance"]):
        raise ValueError("Provide a changed --goal or --accept for this revision.")
    check_evidence(session, args.evidence)
    session["goal_version"] += 1
    session.update(goal=goal, acceptance=acceptance)
    return add_event(
        session, "revision", origin="human", instruction=args.instruction,
        previous=previous, goal=goal, acceptance=acceptance, evidence=args.evidence,
    )


def task_add(session, args):
    event = add_event(session, "task-add", owner=args.owner, text=args.text)
    task = {
        "id": event["id"], "owner": args.owner, "text": args.text, "status": "open",
        "goal_version": session["goal_version"], "evidence": [],
    }
    session["tasks"].append(task)
    return task


def get_task(session, task_id):
    for task in session["tasks"]:
        if task["id"] == task_id:
            return task
    raise ValueError(f"Unknown task {task_id} in this session.")


def task_update(session, args):
    task = get_task(session, args.task)
    pending = session["pending"]
    if pending and session["events"][pending - 1].get("task") == args.task:
        raise ValueError("Resolve this task's pending human action before updating the task.")
    if args.status == "done" and not args.evidence:
        raise ValueError("A completed task requires cited observation IDs.")
    check_evidence(session, args.evidence)
    add_event(
        session, "task-update", task=task["id"], previous=task["status"],
        status=args.status, text=args.note, evidence=args.evidence,
    )
    task["status"] = args.status
    task["evidence"] = list(dict.fromkeys(task["evidence"] + args.evidence))
    return task


def active_task(session, task_id):
    task = get_task(session, task_id)
    if task["status"] in ("done", "skipped"):
        raise ValueError("Reopen this task with task-update before linking more work.")
    task["status"] = "active"
    return task


def request(session, args):
    if session["pending"] is not None:
        raise ValueError(f"Human action {session['pending']} is pending. Resolve it first.")
    if args.task is not None:
        task = active_task(session, args.task)
        if task["owner"] != "human":
            raise ValueError("A physical request must link a human-owned task.")
    action = add_event(
        session, "request", instruction=args.instruction, tool=args.tool,
        state=args.state, return_format=args.expect, reason=args.why,
    )
    if args.task is not None:
        action["task"] = args.task
    session["pending"] = action["id"]
    return action


def report(session, args):
    if session["pending"] != args.action:
        raise ValueError("That action is not pending. Use status to check the current request.")
    request_event = session["events"][args.action - 1]
    event = add_event(
        session, "report", action=args.action, outcome=args.outcome, source="human", text=args.text,
        goal_version=request_event.get("goal_version", 1),
    )
    task_id = request_event.get("task")
    if task_id is not None:
        task = get_task(session, task_id)
        event["task"] = task_id
        if args.outcome == "observed":
            task["evidence"].append(event["id"])
        elif args.outcome == "blocked":
            task["status"] = "blocked"
        elif args.outcome == "skipped":
            task["status"] = "open"
    session["pending"] = None
    return event


def observe(session, args):
    event = add_event(session, "observation", source=args.source, text=args.text)
    if args.task is not None:
        task = active_task(session, args.task)
        event["task"] = args.task
        task["evidence"].append(event["id"])
    return event


def finish(session, args):
    if session["pending"] is not None:
        raise ValueError("Resolve the pending human action before finishing.")
    if args.outcome == "met" and not args.evidence:
        raise ValueError("A met goal requires cited observation IDs.")
    check_evidence(session, args.evidence)
    if args.outcome == "met" and not any(
        session["events"][event_id - 1].get("goal_version", 1) == session["goal_version"]
        for event_id in args.evidence
    ):
        raise ValueError("A revised goal requires at least one observation for the current goal version.")
    if args.outcome == "met" and "agent" in session and not any(
        session["events"][i - 1].get("serial_verified") for i in args.evidence
    ):
        raise ValueError("A tool session requires a fresh verified serial sample.")
    if args.outcome == "met" and "assembly" in session:
        revision = next((event["id"] for event in reversed(session["events"])
                         if event["kind"] == "assembly"), 0)
        evidence = (session["events"][i - 1] for i in args.evidence)
        if not any(e.get("action", e["id"]) > revision and e.get("goal_version", 1) == session["goal_version"]
                   for e in evidence):
            raise ValueError("Verify the current assembly after its latest change.")
    session["status"] = args.outcome
    return add_event(session, "finish", outcome=args.outcome, evidence=args.evidence, text=args.summary)


def session_command(connection, args):
    row = connection.execute("SELECT data FROM sessions WHERE id = ?", (args.session,)).fetchone()
    if row is None:
        raise ValueError("Unknown session. Use list to find its ID.")
    session = json.loads(row[0])
    session.setdefault("tasks", [])
    session.setdefault("goal_version", 1)
    if args.command == "status":
        return session
    if session["status"] != "active":
        raise ValueError(f"This session is closed ({session['status']}).")
    result = args.handler(session, args)
    connection.execute(
        "UPDATE sessions SET data = ? WHERE id = ?", (json.dumps(session), args.session)
    )
    return result


def nonempty(value):
    value = value.strip()
    if not value:
        raise argparse.ArgumentTypeError("provide a nonempty value")
    return value


def assemble(session, args):
    with args.file.open(encoding="utf-8-sig") as stream:
        plan = device_library.validate(json.load(stream))
    if session.get("assembly") != plan:
        add_event(session, "assembly", assembly=plan)
        session["assembly"] = plan
    return plan


def parser():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--project", type=Path, default=Path.cwd(), help="firmware project root")
    commands = cli.add_subparsers(dest="command", required=True)
    command = commands.add_parser("find-device", help="search the bundled device library")
    command.add_argument("query", type=nonempty)
    command = commands.add_parser("plan-goal", help="match an ambient temperature goal to a wired kit and firmware")
    command.add_argument("goal", type=nonempty)
    command.add_argument("--inventory", help="use the shared multi-device planner with the parts on hand")
    command = commands.add_parser("device-guide", help="read a device guide from the bundled library")
    command.add_argument("device")
    command = commands.add_parser("assemble", help="attach a board assembly to the active session")
    command.add_argument("session")
    command.add_argument("--file", type=Path, required=True)
    command.set_defaults(handler=assemble)

    command = commands.add_parser("start", help="record the human's goal and acceptance check")
    command.add_argument("--goal", type=nonempty, required=True)
    command.add_argument("--accept", type=nonempty, required=True)
    command.add_argument("--setup", type=nonempty)
    command.set_defaults(handler=start)
    commands.add_parser("list", help="find sessions in this project").set_defaults(handler=list_sessions)

    command = commands.add_parser("handoff", help="export a verified board recipe as JSON")
    command.add_argument("session")
    for field in ("board", "firmware", "wiring", "config"):
        command.add_argument(f"--{field}", type=nonempty, required=True)
    command.set_defaults(handler=handoff)

    command = commands.add_parser("deploy", help="open or resume verification on another physical unit")
    command.add_argument("--recipe", type=Path, required=True)
    command.add_argument("--unit", type=nonempty, required=True)
    command.set_defaults(handler=deploy)

    command = commands.add_parser("status", help="read the full session and pending action")
    command.add_argument("session")

    command = commands.add_parser("revise", help="record a human-directed change in goal or acceptance")
    command.add_argument("session")
    command.add_argument("--instruction", type=nonempty, required=True, help="the person's direction in their own words")
    command.add_argument("--goal", type=nonempty)
    command.add_argument("--accept", type=nonempty)
    command.add_argument("--evidence", type=int, action="append", default=[], help="observation event ID")
    command.set_defaults(handler=revise)

    command = commands.add_parser("task-add", help="add a human or agent work item to the shared plan")
    command.add_argument("session")
    command.add_argument("--owner", choices=("human", "agent"), required=True)
    command.add_argument("--text", type=nonempty, required=True)
    command.set_defaults(handler=task_add)

    command = commands.add_parser("task-update", help="record progress and evidence for a work item")
    command.add_argument("session")
    command.add_argument("task", type=int)
    command.add_argument("--status", choices=("active", "blocked", "done", "skipped"), required=True)
    command.add_argument("--note", type=nonempty, required=True)
    command.add_argument("--evidence", type=int, action="append", default=[], help="observation event ID")
    command.set_defaults(handler=task_update)

    command = commands.add_parser("request", help="issue one action for a person at the bench")
    command.add_argument("session")
    command.add_argument("--task", type=int, help="human-owned work item")
    command.add_argument("--instruction", type=nonempty, required=True)
    command.add_argument("--tool", type=nonempty, required=True)
    command.add_argument("--state", type=nonempty, required=True)
    command.add_argument("--expect", type=nonempty, required=True, help="exact result format to return")
    command.add_argument("--why", type=nonempty, required=True, help="how the result changes the next step")
    command.set_defaults(handler=request)

    command = commands.add_parser("report", help="return an observation or say the action was blocked")
    command.add_argument("session")
    command.add_argument("action", type=int)
    command.add_argument("--outcome", choices=("observed", "blocked", "skipped"), required=True)
    command.add_argument("--text", type=nonempty, required=True)
    command.set_defaults(handler=report)

    command = commands.add_parser("observe", help="record evidence obtained by the agent or offered by the user")
    command.add_argument("session")
    command.add_argument("--task", type=int, help="work item that produced this evidence")
    command.add_argument("--source", type=nonempty, required=True, help="who or what produced the evidence")
    command.add_argument("--text", type=nonempty, required=True)
    command.set_defaults(handler=observe)

    command = commands.add_parser("finish", help="close a session with its outcome and supporting evidence")
    command.add_argument("session")
    command.add_argument("--outcome", choices=("met", "unresolved"), required=True)
    command.add_argument("--summary", type=nonempty, required=True)
    command.add_argument("--evidence", type=int, action="append", default=[], help="observation event ID")
    command.set_defaults(handler=finish)
    return cli


def main():
    args = parser().parse_args()
    path = args.project.resolve() / ".hardware-debug" / "sessions.sqlite3"
    try:
        if args.command == "device-guide":
            sys.stdout.buffer.write(device_library.guide(args.device).encode("utf8"))
            return 0
        if args.command == "plan-goal":
            result = (device_library.plan_inventory(args.goal, args.inventory)
                      if args.inventory is not None else device_library.plan_goal(args.goal))
        elif args.command == "find-device":
            result = device_library.search(args.query)
        elif args.command == "list" and not path.is_file():
            result = []
        else:
            with database(path, create=args.command in ("start", "deploy")) as connection:
                if args.command in ("start", "list", "handoff", "deploy"):
                    result = args.handler(connection, args)
                else:
                    result = session_command(connection, args)
            if args.command == "report" and args.outcome == "observed":
                with database(path) as connection:
                    session = session_command(connection, argparse.Namespace(command="status", session=args.session))
                if "agent" in session:
                    from agent import Runner
                    result["retest"] = Runner(args.project).retest(args.session, result["id"])
    except (OSError, sqlite3.Error, ValueError) as error:
        print(f"bench: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
