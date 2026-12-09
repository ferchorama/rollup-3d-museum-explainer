"""Pixel-level proof that a new film does not look like any registered film.

usage: python -I visual_similarity.py "<new final.mp4>" [--against a.mp4 b.mp4 ...]
       (default: every final in registry/finals.local.json that exists, excluding the new file itself)

For each pair it samples 24 frames (skipping the shared end card: last 3.5 s), and measures
  palette  - distance between the films' overall hue/saturation/value histograms (0 = same palette, 1 = disjoint)
  layout   - share of new-film frames whose 3D-stage structure (edge map of blurred luminance, HUD and caption
             bands excluded) correlates > 0.8 with ANY frame of the other film
Verdict TOO SIMILAR if palette < 0.25 or layout > 0.20. Exit 1 on any TOO SIMILAR.
Calibration (2026-12-08): The Fake Sphere v4 re-coloured to archive-crimson (pure reskin) -> layout 100%
(median best match 0.97) although palette 0.79; vs The Crack / Nvidia Secret Clause -> layout 0% (median 0.20-0.30).
"""
import json, os, subprocess, sys
import numpy as np

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, W, H = 24, 72, 128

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

def structure(f):
    """Gradient magnitude of blurred luminance on the 3D stage only (below the HUD, above the caption band),
    z-normalised: survives a palette/texture swap, so a reskin of the same rooms and camera still matches."""
    g = f.mean(2)
    r = g[int(H * 0.27):int(H * 0.60)]
    p = np.pad(r, 1, mode="edge")
    b = sum(p[i:i + r.shape[0], j:j + r.shape[1]] for i in range(3) for j in range(3)) / 9
    gy, gx = np.gradient(b); x = np.hypot(gx, gy); x = x - x.mean(); n = np.linalg.norm(x)
    return (x / n).ravel() if n > 0 else x.ravel()

def compare(a, b):
    fa, fb = frames(a), frames(b)
    pal = 0.5 * np.abs(hsv_hist(fa) - hsv_hist(fb)).sum()          # total-variation distance
    sb = [structure(f) for f in fb]
    best = [max(float(structure(f) @ y) for y in sb) for f in fa]   # each new frame vs its closest frame anywhere in the other film
    lay = float(np.mean(np.array(best) > 0.8))
    return pal, lay

if __name__ == "__main__":
    new = sys.argv[1]
    if "--against" in sys.argv: others = sys.argv[sys.argv.index("--against") + 1:]
    else:
        reg = json.load(open(os.path.join(SKILL, "registry", "films.json"), encoding="utf-8"))
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import localcfg
        cands = list(localcfg.finals().values()) + [f["final"] for f in reg if f.get("final")]
        others = [p for p in dict.fromkeys(cands) if os.path.exists(p) and os.path.abspath(p) != os.path.abspath(new)]
    bad = False
    for o in others:
        pal, lay = compare(new, o)
        verdict = "TOO SIMILAR" if pal < 0.25 or lay > 0.20 else "distinct"
        bad |= verdict != "distinct"
        print(f"{verdict:11s} palette {pal:.2f} (min 0.25)  layout {lay:.0%} (max 20%)  vs {os.path.basename(o)}")
    if not others: print("no registered finals to compare against")
    sys.exit(1 if bad else 0)
