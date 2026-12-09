"""setup_env.py: cross-platform setup for this skill (setup.ps1 / setup.sh call it).

    python scripts/setup_env.py [--work DIR] [--gpu]

Checks the command-line tools in deps.json, makes DIR/.venv (default: the folder you run it
from, never the skill folder), installs requirements.txt into it (plus requirements-gpu.txt
with --gpu: CUDA wheels when nvidia-smi works, else CPU), then runs doctor.py with that venv.
Nothing here names a path on any particular computer.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
HINT = {"darwin": "brew install", "linux": "sudo apt install", "win32": "winget install"}


def run(cmd: list[str]) -> None:
    print("    $", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default=os.getcwd())
    ap.add_argument("--gpu", action="store_true", help="also install requirements-gpu.txt (torch)")
    ap.add_argument("--tools-dir", default=str(Path.home() / ".rollup" / "tools"))
    a = ap.parse_args()
    deps = json.loads((SKILL / "deps.json").read_text(encoding="utf-8"))

    print("==> tools")
    for c in deps.get("tools", {}):
        print(f"    {c:8s}", shutil.which(c) or f"MISSING  ({HINT.get(sys.platform, HINT['linux'])} {deps['tools'][c]})")

    work = Path(a.work).resolve()
    print(f"\n==> .venv in {work}")
    venv = work / ".venv"
    uv = shutil.which("uv")
    if not venv.exists():
        run([uv, "venv", str(venv)] if uv else [sys.executable, "-m", "venv", str(venv)])
    vpy = venv / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    pip = [uv, "pip", "install", "--python", str(vpy)] if uv else [str(vpy), "-m", "pip", "install"]
    run(pip + ["-r", str(SKILL / "requirements.txt")])
    gpu = SKILL / "requirements-gpu.txt"
    if a.gpu and gpu.exists():
        cuda = bool(shutil.which("nvidia-smi")) and subprocess.run(["nvidia-smi"], capture_output=True).returncode == 0
        print(f"    torch wheels: {'CUDA' if cuda else 'CPU'}")
        run(pip + ["-r", str(gpu), "--index-url", "https://download.pytorch.org/whl/" + ("cu128" if cuda else "cpu")])

    import doctor
    for t in deps.get("git_tools", []):
        print(f"\n==> {t['key']} ({t['url']} @ {t['commit'][:7]})")
        have = doctor.git_tool(t)
        if have:
            print(f"    present: {have}")
            continue
        if not shutil.which("git"):
            print("    git is missing: install git, then re-run setup")
            continue
        repo = Path(a.tools_dir) / t["url"].rstrip("/").split("/")[-2] + "_" + t["url"].rstrip("/").split("/")[-1]
        if not (repo / ".git").exists():
            run(["git", "clone", "--filter=blob:none", t["url"], str(repo)])
        run(["git", "-C", str(repo), "checkout", "-q", t["commit"]])
        cfg = Path.home() / ".rollup-local.json"
        data = doctor.read_json(cfg)
        data[t["key"]] = str(repo / t.get("subdir", ""))
        cfg.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        print(f"    {cfg}: {t['key']} = {data[t['key']]}")

    print()
    subprocess.run([str(vpy), str(HERE / "doctor.py")])
    print(f"\nsetup: run the skill's scripts with {vpy}")


if __name__ == "__main__":
    main()
