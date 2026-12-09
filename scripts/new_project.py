"""Scaffold a new film in the house folder layout and copy the working template into it.
usage: python -I new_project.py "<Title>" <voice.mp3> [--root <vertical root>] [--date 2026-12-09]

Creates <root>/<date>/<Title>/{1 script and facts,2 voice,3 style research,4 assets,5 build,6 checks}
and 5 build/hyperframes (the template, which renders The Fake Sphere until you replace its plan/world/overlay).
The voice is copied to 2 voice/vo.<ext> and to the template as assets/audio/vo.mp3.
"""
import json, argparse, datetime, os, shutil, subprocess
ap = argparse.ArgumentParser(); ap.add_argument("title"); ap.add_argument("voice")
ap.add_argument("--root", default=None)  # else $ROLLUP_VERTICAL_ROOT, else .rollup-local.json "vertical_root"
ap.add_argument("--date", default=datetime.date.today().isoformat())
a = ap.parse_args()
here = os.path.dirname(os.path.abspath(__file__))
import sys; sys.path.insert(0, here); import localcfg
a.root = a.root or localcfg.get("vertical_root", "ROLLUP_VERTICAL_ROOT")
if not a.root: raise SystemExit("no vertical root: pass --root, set ROLLUP_VERTICAL_ROOT, or put \"vertical_root\" in .rollup-local.json")
film = os.path.join(a.root, a.date, a.title)
for d in ["1 script and facts", "2 voice", "3 style research", "4 assets/docs", "4 assets/img", "5 build", "6 checks"]:
    os.makedirs(os.path.join(film, d), exist_ok=True)
hf = os.path.join(film, "5 build", "hyperframes")
if os.path.exists(hf): raise SystemExit(f"{hf} exists; not overwriting")
shutil.copytree(os.path.join(here, "..", "template", "hyperframes"), hf)
ext = os.path.splitext(a.voice)[1].lower()
shutil.copy(a.voice, os.path.join(film, "2 voice", "vo" + ext))
dst = os.path.join(hf, "assets", "audio", "vo.mp3")
if ext == ".mp3": shutil.copy(a.voice, dst)
else: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.voice, "-c:a", "libmp3lame", "-q:a", "2", dst], check=True)
stub = os.path.join(film, "1 script and facts", "variation.json")
if not os.path.exists(stub):
    json.dump({"title": a.title, "theme": "", "route": "", "camera": "", "hook": "", "hud": "", "closer": "", "hero": "",
               "doc_staging": "", "hook_props": [], "props": [], "recap": []}, open(stub, "w", encoding="utf-8"), indent=2)
print(film)
print("next: fill 1 script and facts/variation.json (references/variation.md), then run scripts/variation_check.py on this folder")
