"""Build the system's offline library and the public directory from the same bindings."""
import argparse
from collections import defaultdict
from functools import lru_cache
import json
from pathlib import Path
from urllib.parse import unquote
import re
import zipfile

import yaml
from build_hardware_catalog import read_archive

ROOT = Path(__file__).resolve().parents[1]


def package(archive):
    bindings, _, _ = read_archive(archive)
    paths = defaultdict(list)
    for path in bindings:
        paths[Path(path).name].append(path)

    @lru_cache(None)
    def interfaces(path):
        node = yaml.safe_load(bindings[path])
        values = {}
        for key in ("bus", "on-bus"):
            value = node.get(key, [])
            values[key] = set(value if isinstance(value, list) else [value])
        parents = node.get("include", [])
        for parent in parents if isinstance(parents, list) else [parents]:
            name = parent if isinstance(parent, str) else parent["name"]
            matches = paths[name]
            if len(matches) != 1:
                raise ValueError(f"Ambiguous include {name} from {path}")
            for key, inherited in interfaces(matches[0]).items():
                values[key].update(inherited)
        return values

    records = []
    docs = {}
    for file in sorted((ROOT / "catalog").glob("*/*/SKILL.md")):
        body = file.read_text(encoding="utf8")
        part = body.split("\n# ", 1)[1].splitlines()[0]
        hosts, clients = set(), set()
        for link in re.findall(r"/v4\.2\.0/(dts/bindings/[^)]+)\)", body):
            props = interfaces(unquote(link))
            hosts.update(props["bus"])
            clients.update(props["on-bus"])
        records.append(dict(id=part, category=file.parent.parent.name, slug=file.parent.name,
                            host=sorted(hosts), client=sorted(clients)))
        docs[part] = body
    data = json.dumps(records, ensure_ascii=False, separators=(",", ":")) + "\n"
    (ROOT / "docs/assets/devices.json").write_text(data, encoding="utf8")
    dest = ROOT / "hardware-debug/data/devices.zip"
    dest.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest, "w") as bundle:
        for name, body in [("index.json", data), *[(r["slug"]+".md", docs[r["id"]]) for r in records]]:
            bundle.writestr(zipfile.ZipInfo(name), body.encode("utf8"), compress_type=zipfile.ZIP_DEFLATED)
    print(len(records), "devices packaged")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    package(parser.parse_args().archive)
