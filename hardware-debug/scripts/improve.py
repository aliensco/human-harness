"""Learn scoped first-action preferences from reviewed hardware cases and replay them."""

import argparse
import itertools
import json
import sqlite3
import sys
from collections import Counter
from contextlib import closing
from pathlib import Path


def initialize(db):
    db.execute("""CREATE TABLE IF NOT EXISTS cases (
        id TEXT PRIMARY KEY, source TEXT NOT NULL UNIQUE, split TEXT NOT NULL, data TEXT NOT NULL
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS candidates (
        id INTEGER PRIMARY KEY, generation INTEGER NOT NULL, parent INTEGER NOT NULL,
        rule TEXT NOT NULL, UNIQUE (generation, rule)
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS history (
        generation INTEGER PRIMARY KEY, active INTEGER NOT NULL, operation TEXT NOT NULL,
        created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )""")
    db.execute("CREATE TABLE IF NOT EXISTS accepted_replays (version INTEGER PRIMARY KEY, report TEXT NOT NULL)")
    db.execute("INSERT OR IGNORE INTO history (generation, active, operation) VALUES (0, 0, 'initial')")


def current(db):
    return db.execute("SELECT generation, active FROM history ORDER BY generation DESC LIMIT 1").fetchone()


def candidate(db, identifier):
    row = db.execute("SELECT * FROM candidates WHERE id = ?", (identifier,)).fetchone()
    if row is None:
        raise ValueError("Unknown candidate ID.")
    return {"id": row["id"], "generation": row["generation"], "base": row["parent"],
            "rule": json.loads(row["rule"])}


def rules_for(db, version):
    newest_first = []
    while version:
        entry = candidate(db, version)
        newest_first.append(entry["rule"])
        version = entry["base"]
    return newest_first[::-1]


def inputs(args):
    if len(args.option) != len(set(args.option)):
        raise ValueError("Supply each feasible option once, in its baseline order.")
    return sorted(set(args.tag)), args.option


def add_case(db, args):
    tags, options = inputs(args)
    if args.best not in options:
        raise ValueError("The reviewed best action must appear in --option.")
    data = dict(id=args.case, split=args.split, source=args.source, reviewer=args.reviewer,
                evidence=args.evidence, tags=tags, options=options, best=args.best)
    encoded = json.dumps(data, sort_keys=True)
    existing = db.execute("SELECT data FROM cases WHERE id = ? OR source = ?",
                          (args.case, args.source)).fetchall()
    if existing:
        if len(existing) == 1 and existing[0]["data"] == encoded:
            if args.iterate:
                return {"case": data, "iteration": {"status": "already_reviewed", "version": current(db)["active"]}}
            return data
        raise ValueError("Case ID or incident source already exists. Keep one decision per independent incident.")
    db.execute("INSERT INTO cases VALUES (?, ?, ?, ?)", (args.case, args.source, args.split, encoded))
    if args.iterate:
        return {"case": data, "iteration": iterate(db, args)}
    return data


def read_cases(db, split):
    rows = db.execute("SELECT data FROM cases WHERE split = ? ORDER BY id", (split,))
    return [json.loads(row["data"]) for row in rows]


def rank(tags, options, rules):
    """Apply revisions oldest first; later matched rules move a feasible option to the front."""
    ranking = options.copy()
    matched = []
    facts = set(tags)
    for rule in rules:
        if facts.issuperset(rule["tags"]) and rule["action"] in ranking:
            ranking.remove(rule["action"])
            ranking.insert(0, rule["action"])
            matched.append(rule)
    return ranking, matched


def recommend(db, args):
    tags, options = inputs(args)
    version = current(db)["active"]
    ranked, matched = rank(tags, options, rules_for(db, version))
    return {"version": version, "ranked": ranked, "matched": matched}


def replay(examples, baseline, rule):
    rows = []
    for case in examples:
        old, _ = rank(case["tags"], case["options"], baseline)
        new, _ = rank(case["tags"], old, [rule])
        before = old.index(case["best"]) + 1
        after = new.index(case["best"]) + 1
        rows.append({"case": case["id"], "source": case["source"], "split": case["split"],
                     "best": case["best"], "baseline_first": old[0], "candidate_first": new[0],
                     "baseline_rank": before, "candidate_rank": after, "gain": before - after})
    return rows


def training_candidate(db):
    examples = read_cases(db, "train")
    head = current(db)
    baseline = rules_for(db, head["active"])
    gains = Counter()
    regressing = set()
    for case in examples:
        ranking, _ = rank(case["tags"], case["options"], baseline)
        best_index = ranking.index(case["best"])
        # Moving the best action to the front gains best_index places. Moving any later
        # option to the front costs the best action one place. Earlier options leave it tied.
        for size in (1, 2):
            for tags in itertools.combinations(case["tags"], size):
                gains[tags, case["best"]] += best_index
                regressing.update((tags, option) for option in ranking[best_index + 1:])
    viable = [(-gain, len(tags), tags, action) for (tags, action), gain in gains.items()
              if gain > 0 and (tags, action) not in regressing]
    if not viable:
        return None
    _, _, tags, action = min(viable)
    encoded = json.dumps({"tags": list(tags), "action": action})
    db.execute("INSERT OR IGNORE INTO candidates (generation, parent, rule) VALUES (?, ?, ?)",
               (head["generation"], head["active"], encoded))
    row = db.execute("SELECT id FROM candidates WHERE generation = ? AND rule = ?",
                     (head["generation"], encoded)).fetchone()
    return candidate(db, row["id"])


def propose(db, args):
    proposed = training_candidate(db)
    if proposed is None:
        raise ValueError("No nonregressing rank improvement on training cases. Add independently reviewed cases.")
    return proposed


def evaluate_candidate(db, proposed):
    head = current(db)
    if proposed["generation"] != head["generation"]:
        raise ValueError("Stale candidate. Propose again against the current policy.")
    rule = proposed["rule"]
    baseline = rules_for(db, proposed["base"])
    train = read_cases(db, "train")
    holdout = read_cases(db, "holdout")
    results = replay(train + holdout, baseline, rule)
    reasons = []
    gains = {}
    for split in ("train", "holdout"):
        gains[split] = sum(row["gain"] for row in results if row["split"] == split)
        if gains[split] <= 0:
            reasons.append(f"No aggregate rank gain on {split} cases.")
    if any(row["gain"] < 0 for row in results):
        reasons.append("At least one reviewed best action moved down.")
    held_results = {row["case"]: row for row in results if row["split"] == "holdout"}
    improved_tags = set()
    for case in holdout:
        if held_results[case["id"]]["gain"] > 0:
            improved_tags.update(case["tags"])
    counterexamples = [
        case["id"] for case in holdout
        if case["best"] != rule["action"] and rule["action"] in case["options"]
        and improved_tags.intersection(case["tags"])
        and held_results[case["id"]]["baseline_rank"] == held_results[case["id"]]["candidate_rank"] == 1
    ]
    if not counterexamples:
        reasons.append("Need a related held-out alternative cause whose different best action stays first.")
    return {**proposed, "passed": not reasons, "reasons": reasons, "gain": gains,
            "counterexamples": counterexamples, "cases": results}


def evaluate(db, args):
    return evaluate_candidate(db, candidate(db, args.id))


def activate(db, report):
    if not report["passed"]:
        raise ValueError("Replay gate rejected promotion. " + " ".join(report["reasons"]))
    db.execute("INSERT INTO history (active, operation) VALUES (?, 'promote')", (report["id"],))
    db.execute("INSERT INTO accepted_replays VALUES (?, ?)", (report["id"], json.dumps(report)))
    return {"version": report["id"], "previous": report["base"], "replay": report}


def promote(db, args):
    return activate(db, evaluate(db, args))


def iterate(db, args):
    proposed = training_candidate(db)
    if proposed is None:
        return {"status": "no_candidate", "version": current(db)["active"]}
    report = evaluate_candidate(db, proposed)
    if not report["passed"]:
        return {"status": "rejected", "version": report["base"], "replay": report}
    return {"status": "promoted", **activate(db, report)}


def audit(db, args):
    row = db.execute("SELECT report FROM accepted_replays WHERE version = ?", (args.version,)).fetchone()
    if row is None:
        raise ValueError("No accepted replay for this version.")
    return json.loads(row["report"])


def rollback(db, args):
    active = current(db)["active"]
    if not active or active != args.version:
        raise ValueError("Rollback requires the current, nonzero policy version.")
    parent = candidate(db, active)["base"]
    db.execute("INSERT INTO history (active, operation) VALUES (?, 'rollback')", (parent,))
    return {"version": parent, "previous": active}


def status(db, args):
    head = current(db)
    counts = dict(db.execute("SELECT split, COUNT(*) FROM cases GROUP BY split"))
    return {"version": head["active"], "generation": head["generation"],
            "rules": rules_for(db, head["active"]), "case_counts": counts,
            "history": [dict(row) for row in db.execute("SELECT * FROM history ORDER BY generation")]}


def nonempty(value):
    text = value.strip()
    if not text:
        raise argparse.ArgumentTypeError("Provide a nonempty value.")
    return text


def options(command):
    command.add_argument("--tag", type=nonempty, action="append", required=True,
                         help="pre-action fact; repeat for additional facts")
    command.add_argument("--option", type=nonempty, action="append", required=True,
                         help="feasible action ID in baseline order; repeat for each available action")


def parser():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--project", type=Path, default=Path.cwd(), help="firmware project directory")
    commands = cli.add_subparsers(dest="command", required=True)
    command = commands.add_parser("add-case", help="record one reviewed decision for one independent incident")
    command.add_argument("--case", type=nonempty, required=True, help="unique case ID")
    command.add_argument("--split", choices=("train", "holdout"), required=True)
    command.add_argument("--source", type=nonempty, required=True, help="stable incident ID across both splits")
    command.add_argument("--reviewer", type=nonempty, required=True, help="person who confirmed the label")
    command.add_argument("--evidence", type=nonempty, required=True, help="actual observation and verification")
    command.add_argument("--best", type=nonempty, required=True, help="reviewed first action ID")
    command.add_argument("--iterate", action="store_true", help="try one gated policy update with a new case")
    options(command)
    command.set_defaults(handler=add_case)
    command = commands.add_parser("recommend", help="rank the supplied options using the active local policy")
    options(command)
    command.set_defaults(handler=recommend)
    commands.add_parser("propose", help="derive a rule from training cases").set_defaults(handler=propose)
    commands.add_parser("iterate", help="try the strongest training rule once and activate on a passing replay").set_defaults(handler=iterate)
    for name, handler in (("evaluate", evaluate), ("promote", promote)):
        command = commands.add_parser(name)
        command.add_argument("id", type=int, help="candidate ID returned by propose")
        command.set_defaults(handler=handler)
    command = commands.add_parser("rollback", help="restore the parent of the active version")
    command.add_argument("--version", type=int, required=True, help="current version to undo")
    command.set_defaults(handler=rollback)
    command = commands.add_parser("audit", help="inspect the replay that justified an earlier promotion")
    command.add_argument("version", type=int)
    command.set_defaults(handler=audit)
    commands.add_parser("status").set_defaults(handler=status)
    return cli


def run(args):
    state = args.project.resolve() / ".hardware-debug" / "learning"
    if not args.project.is_dir():
        raise ValueError("The firmware project directory must exist.")
    state.mkdir(parents=True, exist_ok=True)
    # A separate ignore file also covers projects already using the bench session database.
    try:
        with (state / ".gitignore").open("x", encoding="utf-8") as stream:
            stream.write("/state.sqlite3*\n")
    except FileExistsError:
        pass
    with closing(sqlite3.connect(state / "state.sqlite3", timeout=10)) as db:
        db.row_factory = sqlite3.Row
        with db:
            db.execute("BEGIN IMMEDIATE")
            initialize(db)
            return args.handler(db, args)


def main():
    args = parser().parse_args()
    try:
        result = run(args)
    except (OSError, ValueError, sqlite3.Error) as error:
        print(f"improve: {error}", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
