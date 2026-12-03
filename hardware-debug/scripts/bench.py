"""Persist the handoff between an agent and a person at a hardware bench."""

import argparse
import json
import sqlite3
import sys
import uuid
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
        **data,
    }
    session["events"].append(event)
    return event


def start(connection, args):
    session = {
        "id": uuid.uuid4().hex,
        "goal": args.goal,
        "acceptance": args.accept,
        "setup": args.setup,
        "started": timestamp(),
        "status": "active",
        "pending": None,
        "events": [],
    }
    connection.execute(
        "INSERT INTO sessions VALUES (?, ?)", (session["id"], json.dumps(session))
    )
    return session


def list_sessions(connection, _args):
    sessions = (json.loads(row[0]) for row in connection.execute("SELECT data FROM sessions"))
    return [
        {key: session[key] for key in ("id", "started", "status", "goal", "pending")}
        for session in sorted(sessions, key=lambda session: session["started"], reverse=True)
    ]


def request(session, args):
    if session["pending"] is not None:
        raise ValueError(f"Human action {session['pending']} is pending. Resolve it first.")
    action = add_event(
        session, "request", instruction=args.instruction, tool=args.tool,
        state=args.state, return_format=args.expect, reason=args.why,
    )
    session["pending"] = action["id"]
    return action


def report(session, args):
    if session["pending"] != args.action:
        raise ValueError("That action is not pending. Use status to check the current request.")
    event = add_event(
        session, "report", action=args.action, outcome=args.outcome, source="human", text=args.text,
    )
    session["pending"] = None
    return event


def observe(session, args):
    return add_event(session, "observation", source=args.source, text=args.text)


def finish(session, args):
    if session["pending"] is not None:
        raise ValueError("Resolve the pending human action before finishing.")
    observed_ids = {
        event["id"] for event in session["events"]
        if event["kind"] == "observation"
        or (event["kind"] == "report" and event["outcome"] == "observed")
    }
    if args.outcome == "met" and not args.evidence:
        raise ValueError("A met goal requires cited observation IDs.")
    if set(args.evidence) - observed_ids:
        raise ValueError("Evidence must cite observations or observed human reports from this session.")
    session["status"] = args.outcome
    return add_event(session, "finish", outcome=args.outcome, evidence=args.evidence, text=args.summary)


def session_command(connection, args):
    row = connection.execute("SELECT data FROM sessions WHERE id = ?", (args.session,)).fetchone()
    if row is None:
        raise ValueError("Unknown session. Use list to find its ID.")
    session = json.loads(row[0])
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


def parser():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--project", type=Path, default=Path.cwd(), help="firmware project root")
    commands = cli.add_subparsers(dest="command", required=True)

    command = commands.add_parser("start", help="record the human's goal and acceptance check")
    command.add_argument("--goal", type=nonempty, required=True)
    command.add_argument("--accept", type=nonempty, required=True)
    command.add_argument("--setup", type=nonempty)
    command.set_defaults(handler=start)
    commands.add_parser("list", help="find sessions in this project").set_defaults(handler=list_sessions)

    command = commands.add_parser("status", help="read the full session and pending action")
    command.add_argument("session")

    command = commands.add_parser("request", help="issue one action for a person at the bench")
    command.add_argument("session")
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
        if args.command == "list" and not path.is_file():
            result = []
        else:
            with database(path, create=args.command == "start") as connection:
                if args.command in ("start", "list"):
                    result = args.handler(connection, args)
                else:
                    result = session_command(connection, args)
    except (OSError, sqlite3.Error, ValueError) as error:
        print(f"bench: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
