"""Machine-local settings that never go into git.

Lookup order for a setting: environment variable -> <skill>/.rollup-local.json -> None.
    {"vertical_root": "path/to/vertical", "realsfx": "path/to/real-sfx"}
Delivered finals live in registry/finals.local.json ({"<title>": "<final.mp4 path>"}), so the
shared registry/films.json keeps only the style record that the anti-repetition check needs.
"""
import json, os

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCAL = os.path.join(SKILL, ".rollup-local.json")
FINALS = os.path.join(SKILL, "registry", "finals.local.json")


def _load(path):
    try:
        return json.load(open(path, encoding="utf-8"))
    except FileNotFoundError:
        return {}


def get(key, env=None):
    if env and os.environ.get(env):
        return os.environ[env]
    return _load(LOCAL).get(key)


def finals():
    """{title: path} of delivered finals on this machine."""
    return _load(FINALS)


def add_final(title, path):
    d = finals()
    d[title] = path
    json.dump(d, open(FINALS, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
