"""Record a live choice and turn a reviewed, verified outcome into a replay case."""

import argparse
import hashlib
import json
import sqlite3
import sys
from pathlib import Path

import bench
import improve


def policy(project, *arguments):
    args = improve.parser().parse_args(["--project", str(project), *arguments])
    return improve.run(args)


def flags(name, values):
    return [argument for value in values for argument in (name, value)]


def record_choice(session, args):
    if session["pending"] is not None:
        raise ValueError("A bench action is pending. Resolve it before selecting the next action.")
    source = args.incident or session["id"]
    # Stable assignment when the same physical incident is resumed or re-imported.
    bucket = int.from_bytes(hashlib.sha256(source.encode("utf-8")).digest()[:4], "big") % 3
    split = args.split or ("holdout" if bucket == 0 else "train")
    result = policy(
        args.project, "recommend", *flags("--tag", args.tag), *flags("--option", args.option)
    )
    return bench.add_event(
        session, "decision", incident=source, split=split, tags=args.tag, options=args.option,
        ranked=result["ranked"], version=result["version"],
    )


def learn(session, args):
    if session["status"] != "met":
        raise ValueError("Finish the session with a verified outcome before reviewing a choice.")
    events = {event["id"]: event for event in session["events"]}
    decision = events.get(args.decision)
    if not decision or decision["kind"] != "decision":
        raise ValueError("Select the ID of a recorded decision in this session.")
    if args.best not in decision["options"]:
        raise ValueError("The reviewed action must be one of the original options.")
    version = decision.get("goal_version", 1)
    finish = next(event for event in reversed(session["events"]) if event["kind"] == "finish")
    if finish.get("goal_version", 1) != version:
        raise ValueError("The goal changed after this decision. Use a choice from the verified goal.")
    observation = events.get(args.evidence)
    if not observation or observation["id"] <= decision["id"] or not (
        observation["kind"] == "observation"
        or (observation["kind"] == "report" and observation["outcome"] == "observed")
    ):
        raise ValueError("Cite an actual observation or observed report after the decision.")
    if observation.get("goal_version", 1) != version:
        raise ValueError("The observation belongs to a different goal revision.")
    if any(
        event["kind"] == "decision"
        for event in session["events"][decision["id"]:observation["id"] - 1]
    ):
        raise ValueError("A later decision superseded this choice before the cited observation.")
    if not any(
        identifier >= observation["id"] and events[identifier].get("goal_version", 1) == version
        for identifier in finish["evidence"]
    ):
        raise ValueError("Acceptance needs verification at or after the cited observation under the same goal.")
    evidence = json.dumps({
        "session": session["id"], "decision": decision["id"],
        "observation": observation, "finish": finish["id"],
        "verified_by": finish["evidence"], "review": args.reason,
    }, ensure_ascii=False)
    return policy(
        args.project, "add-case", "--case", f"{session['id']}-{decision['id']}",
        "--source", decision["incident"], "--reviewer", args.reviewer, "--evidence", evidence,
        "--best", args.best, "--split", decision["split"], "--iterate", *flags("--tag", decision["tags"]),
        *flags("--option", decision["options"]),
    )


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--project", type=Path, default=Path.cwd())
    commands = cli.add_subparsers(dest="command", required=True)
    choose = commands.add_parser("choose", help="rank feasible actions before taking the next step")
    choose.add_argument("session")
    choose.add_argument("--tag", action="append", type=bench.nonempty, required=True)
    choose.add_argument("--option", action="append", type=bench.nonempty, required=True)
    choose.add_argument("--incident", type=bench.nonempty, help="shared ID if revisiting one physical incident")
    choose.add_argument("--split", choices=("train", "holdout"), help="override the stable incident split before acting")
    choose.set_defaults(handler=record_choice)
    review = commands.add_parser("learn", help="save a human-reviewed next action for replay")
    review.add_argument("session")
    review.add_argument("decision", type=int)
    review.add_argument("--evidence", type=int, required=True)
    review.add_argument("--best", type=bench.nonempty, required=True)
    review.add_argument("--reviewer", type=bench.nonempty, required=True)
    review.add_argument("--reason", type=bench.nonempty, required=True)
    args = cli.parse_args()
    try:
        path = args.project.resolve() / ".hardware-debug" / "sessions.sqlite3"
        if args.command == "choose":
            with bench.database(path) as connection:
                result = bench.session_command(connection, args)
        else:
            with bench.database(path) as connection:
                session = bench.session_command(connection, argparse.Namespace(command="status", session=args.session))
            result = learn(session, args)
    except (ValueError, OSError, sqlite3.Error) as error:
        print(f"decision: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
