"""Document textures in the reference grammar: a real page, flat-on, with the key phrase boxed in blue,
optionally baked under an oval pool of light that falls off to near-black (the reel's "document shot").

usage (run with python -I):
  pdf   : doc_texture.py pdf  <file.pdf> <out.jpg> [--page 0] [--frac 0.42] [--top 40] [--dpi 220] [--hl "phrase start"] [--hl-end "end word."]
  card  : doc_texture.py card <out.jpg> --line "text" [--line "..."] [--hl "phrase"] [--dark] [--w 1400] [--size 40]
  image : doc_texture.py vig  <in.jpg> <out.jpg> [--w 1200 --h 900 --fill 1.0 --rx 0.55 --ry 0.42 --cy 0.5]
  any mode also takes --vig W,H,fill,rx,ry to bake the light pool straight onto the result.

Why: the reference never shows a summary graphic of a source; it shows the source itself, filling the frame,
with one phrase highlighted. Real pages are the rawest material and the strongest proof.
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BLUE = (37, 120, 235)   # replaced by --accent (the film's theme.js accent) when given
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "template", "hyperframes", "assets", "fonts", "Inter-Medium.ttf")

def vignette(im, W, H, fill=0.94, rx=0.6, ry=0.5, cy=0.5):
    im = im.convert("RGB")
    s = min(W * fill / im.width, H * 0.9 / im.height); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    c = Image.new("RGB", (W, H), (16, 17, 20)); c.paste(im, ((W - im.width) // 2, int(H * cy - im.height / 2)))
    a = np.asarray(c, dtype=np.float32)
    y, x = np.mgrid[0:H, 0:W]; d = np.sqrt(((x - W / 2) / (W * rx)) ** 2 + ((y - H * cy) / (H * ry)) ** 2)
    m = np.clip(1.15 - d, 0, 1) ** 1.4; m = 0.10 + 0.95 * m
    a = a * m[..., None] + 6 * (1 - m[..., None])
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def pdf_page(a):
    import fitz  # PyMuPDF
    doc = fitz.open(a.src); pg = doc[a.page]; r = pg.rect
    clip = fitz.Rect(r.x0 + 40, r.y0 + a.top, r.x1 - 40, r.y0 + r.height * a.frac)
    pix = pg.get_pixmap(dpi=a.dpi, clip=clip)
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples).convert("RGBA")
    if a.hl:
        s = a.dpi / 72; ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        qs = pg.search_for(a.hl, clip=clip)
        if not qs: sys.exit(f"phrase not found on page: {a.hl!r} (search is exact; try a shorter start)")
        if a.hl_end:  # one box from the phrase start to the end word on the same line (search_for splits at ligatures/accents)
            end = [q for q in pg.search_for(a.hl_end, clip=clip) if abs(q.y0 - qs[0].y0) < 3][:1]
            if end: qs = [fitz.Rect(qs[0].x0, qs[0].y0, end[0].x1, qs[0].y1)]
        for q in qs:
            d.rectangle([(q.x0 - clip.x0) * s - 4, (q.y0 - clip.y0) * s - 2, (q.x1 - clip.x0) * s + 4, (q.y1 - clip.y0) * s + 2],
                        fill=BLUE + (70,), outline=BLUE + (255,), width=3)
        im = Image.alpha_composite(im, ov)
    return im.convert("RGB")

def card(a):
    f = ImageFont.truetype(FONT, a.size); lh = int(a.size * 1.5)
    H = 80 + lh * len(a.line); im = Image.new("RGB", (a.w, H), (18, 20, 26) if a.dark else (246, 244, 239)); d = ImageDraw.Draw(im)
    fg = (235, 238, 244) if a.dark else (28, 29, 32)
    for i, line in enumerate(a.line):
        y = 40 + i * lh; x = 50
        if a.hl and a.hl in line:  # dark-blue fill + white text when dark (a light fill under light text is unreadable)
            pre = line[: line.index(a.hl)]; x0 = x + d.textlength(pre, font=f); x1 = x0 + d.textlength(a.hl, font=f)
            d.rectangle([x0 - 6, y - 4, x1 + 6, y + a.size + 10], fill=tuple(int(c * 0.38) for c in BLUE) if a.dark else tuple(int(255 - (255 - c) * 0.17) for c in BLUE), outline=BLUE, width=3)
        d.text((x, y), line, font=f, fill=fg)
    return im

ap = argparse.ArgumentParser(); ap.add_argument("mode", choices=["pdf", "card", "vig"]); ap.add_argument("paths", nargs="+")
ap.add_argument("--page", type=int, default=0); ap.add_argument("--frac", type=float, default=0.42); ap.add_argument("--top", type=int, default=40)
ap.add_argument("--dpi", type=int, default=220); ap.add_argument("--hl"); ap.add_argument("--hl-end"); ap.add_argument("--line", action="append", default=[])
ap.add_argument("--dark", action="store_true"); ap.add_argument("--w", type=int, default=1400); ap.add_argument("--h", type=int, default=900)
ap.add_argument("--size", type=int, default=40); ap.add_argument("--fill", type=float, default=1.0); ap.add_argument("--rx", type=float, default=0.55)
ap.add_argument("--ry", type=float, default=0.42); ap.add_argument("--cy", type=float, default=0.5); ap.add_argument("--vig"); ap.add_argument("--accent", help="hex like #e8344a: highlight colour = the film theme accent")
a = ap.parse_args()
if a.accent: BLUE = tuple(int(a.accent.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
if a.mode == "pdf": a.src, out = a.paths; im = pdf_page(a)
elif a.mode == "card": (out,) = a.paths; im = card(a)
else:
    src, out = a.paths; im = vignette(Image.open(src), a.w, a.h, a.fill, a.rx, a.ry, a.cy)
if a.vig:
    W, H, fill, rx, ry = a.vig.split(","); im = vignette(im, int(W), int(H), float(fill), float(rx), float(ry))
im.save(out, quality=92); print(out, im.size)
