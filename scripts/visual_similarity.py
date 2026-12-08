"""Pixel-level proof that a new film does not look like any registered film.

usage: python -I visual_similarity.py "<new final.mp4>" [--against a.mp4 b.mp4 ...]
       (default: every "final" path in registry/films.json that exists, excluding the new file itself)

For each pair it samples 24 frames (skipping the shared end card: last 3.5 s), and measures
  palette  - distance between the films' overall hue/saturation/value histograms (0 = same palette, 1 = disjoint)
  layout   - share of frames in the new film whose 16x16 dHash is within 22 bits of ANY frame of the other film
Verdict TOO SIMILAR if palette < 0.25 or layout > 0.20. Exit 1 on any TOO SIMILAR.
Calibration (2026-12-08): The Fake Sphere v3 vs v4 (a restyle of the same film) -> palette 0.03, layout 0.92;
The Fake Sphere v4 vs The Crack v3 (another format) -> see references/variation.md.
"""
import json, os, subprocess, sys
import numpy as np

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, W, H = 24, 90, 160

def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)

def frames(p):
    d = max(1.0, dur(p) - 3.5)
    out = []
    for i in range(N):
        t = d * (i + 0.5) / N
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", p, "-frames:v", "1", "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        if len(raw) == W * H * 3: out.append(np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32) / 255)
    return out

def hsv_hist(fs):
    a = np.concatenate([f.reshape(-1, 3) for f in fs])
    mx, mn = a.max(1), a.min(1); c = mx - mn + 1e-6
    r, g, b = a.T
    h = np.where(mx == r, ((g - b) / c) % 6, np.where(mx == g, (b - r) / c + 2, (r - g) / c + 4)) / 6
    s = c / (mx + 1e-6)
    hist, _ = np.histogramdd(np.stack([h, s, mx], 1), bins=(12, 4, 4), range=((0, 1), (0, 1), (0, 1)))
    return hist.ravel() / hist.sum()

def dhash(f):
    g = f.mean(2)
    ys = np.linspace(0, H - 1, 16).astype(int); xs = np.linspace(0, W - 1, 17).astype(int)
    s = g[np.ix_(ys, xs)]
    return (s[:, 1:] > s[:, :-1]).ravel()

def compare(a, b):
    fa, fb = frames(a), frames(b)
    pal = 0.5 * np.abs(hsv_hist(fa) - hsv_hist(fb)).sum()          # total-variation distance
    hb = [dhash(f) for f in fb]
    lay = np.mean([min(int((dhash(f) != x).sum()) for x in hb) <= 22 for f in fa])
    return pal, lay

if __name__ == "__main__":
    new = sys.argv[1]
    if "--against" in sys.argv: others = sys.argv[sys.argv.index("--against") + 1:]
    else:
        reg = json.load(open(os.path.join(SKILL, "registry", "films.json"), encoding="utf-8"))
        others = [f["final"] for f in reg if f.get("final") and os.path.exists(f["final"]) and os.path.abspath(f["final"]) != os.path.abspath(new)]
    bad = False
    for o in others:
        pal, lay = compare(new, o)
        verdict = "TOO SIMILAR" if pal < 0.25 or lay > 0.20 else "distinct"
        bad |= verdict != "distinct"
        print(f"{verdict:11s} palette {pal:.2f} (min 0.25)  layout {lay:.0%} (max 20%)  vs {os.path.basename(o)}")
    if not others: print("no registered finals to compare against")
    sys.exit(1 if bad else 0)
