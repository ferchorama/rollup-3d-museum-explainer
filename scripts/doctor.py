"""doctor.py: can this machine run this skill?   python scripts/doctor.py

Reads deps.json. One line per dependency with the fix under anything missing; exits 1 if a
required one is absent. Optional ones (warn) only block the script named beside them.
"""
from __future__ import annotations

import importlib
import json
import os
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
sys.path.insert(0, str(HERE))
OK, WARN, BAD = "ok  ", "warn", "FAIL"


def read_json(p: Path) -> dict:
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return {}


def git_tool(t: dict) -> str | None:
    """Where a deps.json git tool is: env KEY, <skill>/.rollup-local.json, ~/.rollup-local.json."""
    for c in (os.environ.get(t["key"].upper()), read_json(SKILL / ".rollup-local.json").get(t["key"]),
              read_json(Path.home() / ".rollup-local.json").get(t["key"])):
        if c and (Path(c) / t.get("marker", "")).exists():
            return c
    return None


def main() -> None:
    deps = json.loads((SKILL / "deps.json").read_text(encoding="utf-8"))
    rows = []
    v = sys.version_info
    rows.append((OK if v >= (3, 10) else BAD, "python", f"{v.major}.{v.minor}.{v.micro}", "Python 3.10+"))
    for c, pkg in deps.get("tools", {}).items():
        p = shutil.which(c)
        rows.append((OK if p else BAD, c, p or "missing", f"install {pkg} and put it on PATH"))
    for imp, pip, need, why in deps.get("modules", []):
        try:
            m = importlib.import_module(imp)
            rows.append((OK, imp, str(getattr(m, "__version__", "importable")), ""))
        except Exception:
            rows.append((BAD if need else WARN, imp, "not importable" + (f" ({why})" if why else ""),
                         f"pip install {pip}  (or run setup{'' if need else ' --gpu'})"))
    if deps.get("earshot"):
        import earshot_sfx
        try:
            rows.append((OK, "earshot", earshot_sfx.earshot_bin(), ""))
        except SystemExit as e:
            rows.append((BAD, "earshot", "missing (earshot_sfx.py)", str(e)))
    for t in deps.get("git_tools", []):
        p = git_tool(t)
        rows.append((OK if p else BAD, t["key"], p or "missing", f"run setup (clones {t['url']} @ {t['commit'][:7]}), or set {t['key'].upper()}"))
    w = max(len(r[1]) for r in rows)
    bad = 0
    for state, name, found, fix in rows:
        print(f"[{state}] {name:<{w}}  {found}")
        if state != OK and fix:
            print(f"       -> {fix}")
        bad += state == BAD
    print("\ndoctor:", f"{bad} blocking problem(s)." if bad else "ready.")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
