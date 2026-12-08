"""Guarantee that no two films made with this skill look alike.

usage:
  python -I variation_check.py "<film folder>"              # check the plan + the build against every registered film
  python -I variation_check.py "<film folder>" --register   # after delivery: add the film to registry/films.json
  python -I variation_check.py --list                       # what is taken, per axis

Reads <film>/1 script and facts/variation.json (the film's fingerprint, written before the build; see
references/variation.md) and <film>/5 build/hyperframes (theme.js THEME_KEY, plaque/label strings).
Exit 1 with reasons if the film is too close to any registered one.
"""
import json, os, re, sys

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(SKILL, "registry", "films.json")
AXES_HARD = ["theme", "hook", "hero", "closer"]          # must differ from EVERY registered film
AXES_SOFT = ["route", "camera", "hud", "doc_staging"]    # at least 3 of 4 must differ from every film
MAX_PROP_OVERLAP = 0.20                                  # Jaccard on normalised prop nouns
REQUIRED = AXES_HARD + AXES_SOFT + ["title", "props"]

def norm(s): return re.sub(r"[^a-z0-9 ]", "", s.lower()).strip()
def load_reg(): return json.load(open(REG, encoding="utf-8")) if os.path.exists(REG) else []

def listing():
    reg = load_reg()
    for ax in AXES_HARD + AXES_SOFT:
        print(f"{ax:12s} taken: " + ", ".join(sorted({f.get(ax, '?') for f in reg})))
    print(f"{len(reg)} film(s) registered")

def check(film, register=False):
    vpath = os.path.join(film, "1 script and facts", "variation.json")
    if not os.path.exists(vpath): sys.exit(f"missing {vpath}: write the fingerprint first (references/variation.md)")
    v = json.load(open(vpath, encoding="utf-8"))
    miss = [k for k in REQUIRED if not v.get(k)]
    if miss: sys.exit(f"variation.json lacks: {', '.join(miss)}")
    problems, hf = [], os.path.join(film, "5 build", "hyperframes")

    # the build must actually use the declared theme
    tpath = os.path.join(hf, "assets", "js", "theme.js")
    if os.path.exists(tpath):
        m = re.search(r"THEME_KEY\s*=\s*'([^']+)'", open(tpath, encoding="utf-8").read())
        if m and m.group(1) != v["theme"]: problems.append(f"theme.js uses '{m.group(1)}' but variation.json declares '{v['theme']}'")
    src = ""
    for f in ("world.js", "overlay.js"):
        p = os.path.join(hf, "assets", "js", f)
        if os.path.exists(p): src += open(p, encoding="utf-8").read().upper()

    props = {norm(p) for p in v["props"]}
    for other in load_reg():
        if norm(other["title"]) == norm(v["title"]): continue   # re-checking a registered film
        name = other["title"]
        for ax in AXES_HARD:
            if norm(str(v[ax])) == norm(str(other.get(ax, ""))): problems.append(f"{ax} '{v[ax]}' already used by '{name}'")
        same_soft = [ax for ax in AXES_SOFT if norm(str(v[ax])) == norm(str(other.get(ax, "")))]
        if len(same_soft) > 1: problems.append(f"shares {len(same_soft)} of 4 soft axes with '{name}' ({', '.join(same_soft)}); max 1")
        op = {norm(p) for p in other.get("props", [])}
        j = len(props & op) / max(1, len(props | op))
        if j > MAX_PROP_OVERLAP: problems.append(f"prop overlap {j:.0%} with '{name}' (max {MAX_PROP_OVERLAP:.0%}): {', '.join(sorted(props & op))}")
        hook_props = {norm(p) for p in v.get("hook_props", v["props"][:2])}
        if hook_props & op: problems.append(f"hook uses an object '{name}' already showed: {', '.join(sorted(hook_props & op))}")
        left = [s for s in other.get("strings", []) if s.upper() in src]
        if left: problems.append(f"template leftovers from '{name}' still in world/overlay: {', '.join(left)}")
        if v.get("recap") and other.get("recap") and set(map(norm, v["recap"])) & set(map(norm, other["recap"])):
            problems.append(f"end-card recap repeats '{name}'")
    if problems:
        print("TOO SIMILAR / INCONSISTENT:"); [print("  - " + p) for p in problems]; sys.exit(1)
    print(f"OK: '{v['title']}' differs from all {len(load_reg())} registered film(s)")
    if register:
        reg = [f for f in load_reg() if norm(f["title"]) != norm(v["title"])] + [v]
        json.dump(reg, open(REG, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"registered -> {REG}")

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0] == "--list": listing()
    else: check(a[0], "--register" in a)
