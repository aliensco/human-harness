"""Offline guides and board assembly validation shared by the bench commands."""
import json
from functools import lru_cache
from pathlib import Path
import zipfile

BUNDLE = Path(__file__).resolve().parents[1] / "data" / "devices.zip"


@lru_cache(None)
def index():
    with zipfile.ZipFile(BUNDLE) as bundle:
        return {r["id"]: r for r in json.loads(bundle.read("index.json"))}


def search(query):
    return [r for r in index().values()
            if query.casefold() in (r["id"] + " " + r["category"]).casefold()]


def guide(part):
    row = index().get(part)
    if not row:
        raise ValueError(f"Unknown device: {part}")
    with zipfile.ZipFile(BUNDLE) as bundle:
        return bundle.read(row["slug"] + ".md").decode("utf8")


def validate(plan):
    if not isinstance(plan, dict) or plan.get("format") != "human-harness/assembly/v1":
        raise ValueError("Expected a Human Harness assembly v1.")
    board = plan.get("board")
    nodes = plan.get("nodes")
    if not isinstance(board, str) or not board.strip() or not isinstance(nodes, list) or not nodes:
        raise ValueError("Provide a board or revision label and at least one device.")
    parts = {}
    for n in nodes:
        if not isinstance(n, dict) or any(not isinstance(n.get(k), str) for k in ("key","device","parent","bus")):
            raise ValueError("Each device needs key, device, parent and bus strings.")
        if not n["key"].strip() or n["key"] == "@board" or n["key"] in parts or n["device"] not in index():
            raise ValueError("Duplicate instance, empty key or unknown device.")
        parts[n["key"]] = {k:n[k] for k in ("key","device","parent","bus")}
    for n in parts.values():
        parent = n["parent"]
        if not parent and not n["bus"]:
            continue  # Board membership only; electrical connection is unspecified.
        if parent not in parts:
            raise ValueError(f"Missing controller for {n['key']}")
        host = index()[parts[parent]["device"]]
        if n["bus"] not in host["host"] or n["bus"] not in index()[n["device"]]["client"]:
            raise ValueError(f"No matching binding for {parent} -> {n['key']} over {n['bus']}")
        seen = {n["key"]}
        while parent:
            if parent in seen or parent not in parts:
                raise ValueError("Invalid device ancestry.")
            seen.add(parent)
            parent = parts[parent]["parent"]
    links = plan.get("links", [])
    if not isinstance(links, list):
        raise ValueError("Expected a list of declared physical connections.")
    declared = []
    for link in links:
        fields = ("from", "to", "kind", "detail")
        if not isinstance(link, dict) or any(not isinstance(link.get(k), str) for k in fields):
            raise ValueError("Invalid declared connection.")
        if (link["from"] not in parts and link["from"] != "@board") or link["to"] not in parts:
            raise ValueError("Connection endpoint is missing.")
        if link["from"] == link["to"] or link["kind"] not in ("power","gpio","analog","clock") or not link["detail"].strip():
            raise ValueError("Provide two distinct endpoints, a connection kind and a wiring reference.")
        entry = {k:link[k] for k in fields}
        if entry not in declared:
            declared.append(entry)
    return {"format":plan["format"], "board":board.strip(), "nodes":list(parts.values()), "links":declared}
