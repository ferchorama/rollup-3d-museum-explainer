// 2D layer in the reference grammar: year HUD, leader-line labels, 1-3 word captions with the
// outline-only blue box (two round handles: top-left + bottom-right), end card. Pure function of t.
import { WORDS, T, P, SHELF, SY, PH, R, END_AT, TOTAL, project, ramp, smooth, outCubic, clamp } from './plan.js';

import { THEME as TH } from './theme.js';
const BLUE = TH.accent;   // the film's one accent (name kept for diff-ability); set per film in theme.js
const el = (tag, css = {}, parent) => { const e = document.createElement(tag); Object.assign(e.style, css); if (parent) parent.appendChild(e); return e; };
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9ö]/g, '');

/* ---------- HUD ---------- */
const HUD = [
  { t: 0, y: 2026.93, label: '2026', sub: 'December' },
  { t: T.y1904, y: 1904, label: '1904', sub: 'Henri Poincaré asks' },
  { t: T.smale, y: 1961, label: '1961', sub: '5+ dimensions solved' },
  { t: T.freedman, y: 1982, label: '1982', sub: '4 dimensions, stretching' },
  { t: T.perelman, y: 2003, label: '2003', sub: '3 dimensions solved' },
  { t: T.left, y: 2026, label: '2026', sub: 'one case still open' },
  { t: T.dec, y: 2026.93, label: '4 Dec 2026', sub: 'OpenAI posts six papers' },
  { t: T.october, y: 2026.77, label: '7 Oct 2026', sub: 'two months earlier' },
  { t: T.twist, y: 2026.93, label: 'Dec 2026', sub: 'reportedly' },
  { t: T.so, y: 2026.93, label: '2026', sub: '122 years after Poincaré' },
];
/** HUD scale: what the ruler measures. Year ruler (default) or any counter/gauge: money, %, dimensions, km, days left.
 *  mode: 'ruler' (ticks + playhead) | 'none' (title + sub only). Ticks every `step`, labelled every `bigStep` via fmt(). */
export const HUD_SCALE = { mode: 'ruler', min: 1895, max: 2035, from: 1900, to: 2030, step: 10, bigStep: 50, fmt: (v) => String(v) };
const Y0 = HUD_SCALE.min, Y1 = HUD_SCALE.max, RX0 = 190, RX1 = 890;
const yx = (y) => RX0 + ((y - Y0) / (Y1 - Y0)) * (RX1 - RX0);

/* ---------- labels: anchor in 3D, leader line runs into the label's underline ---------- */
const hb = (p, dx = 0, dy = 0, dz = 0) => [p[0] + dx, dy, p[2] + dz];
export const LABELS = [
  { a: T.shouldnt - 0.1, b: T.y1904 - 0.1, p: hb(P.hookR, 0.16, SY + 0.1, 0.08), text: 'the fake', dx: 120, dy: -230 },
  { a: T.poinc + 0.1, b: T.stretched - 0.65, p: [0.42, 1.05, -7.99], text: 'Henri Poincaré', sub: 'mathematician, 1904', dx: 60, dy: 330 },
  { a: T.really - 0.5, b: T.solved - 0.05, p: hb(P.blob, 0.1, SY + 0.12), text: 'a perfect sphere?', dx: 90, dy: -300 },
  { a: T.million - 0.25, b: T.left - 0.05, p: [P.prize[0], 1.2, P.prize[2]], text: 'Millennium Prize', sub: 'declined by Perelman, 2010', dx: -40, dy: -330 },
  { a: T.creases - 0.15, b: T.dec - 0.02, p: [P.openCase[0] + 0.12, PH + 0.25, P.openCase[2] + 0.1], text: 'no creases allowed', dx: 110, dy: -330 },
  { a: T.dec + 0.6, b: T.from - 0.02, p: [P.stands[0][0] + 0.1, 1.45, P.stands[0][2]], text: 'six papers', sub: 'github.com/openai/math', dx: 90, dy: -330 },
  { a: T.from + 0.1, b: T.claim - 0.02, p: [6.45, 1.3, -37.99], text: 'author: an unnamed model', dx: -80, dy: 300 },
  { a: T.shapes, b: T.twoWays - 0.1, p: hb(P.hero, 0.12, SY + 0.12, 0.1), text: 'stretches into a sphere', sub: 'never smooths into one', dx: -60, dy: -340 },
  { a: T.knot, b: T.physics - 0.3, p: [P.knot[0], PH + 0.25, P.knot[2]], text: 'Khovanov homology', sub: 'knot maths, 1990s', dx: 40, dy: -360 },
  { a: T.physics, b: T.lean - 0.6, p: [P.magnet[0], PH + 0.2, P.magnet[2]], text: 'monopole equations', sub: 'from physics', dx: -40, dy: -360 },
  { a: T.checks - 0.2, b: T.experts - 0.02, p: [P.laptop[0] + 0.02, PH + 0.04, P.laptop[2] - 0.05], text: 'every step checked', sub: 'Lean proof assistant', dx: -30, dy: -330 },
  { a: T.page177 - 0.1, b: T.october - 0.1, p: [P.desk[0] + 0.1, 0.9, P.desk[2] + 0.05], text: '177 pages', sub: 'outside review just begun', dx: 90, dy: -330 },
  { a: T.pulled, b: T.twist - 0.02, p: [9.45, 1.25, -37.99], text: '3 papers withdrawn', sub: '7 Oct 2026', dx: -60, dy: 280 },
  { a: T.reportedly, b: T.so - 0.05, p: [P.anth[0], PH + 0.5, P.anth[2]], text: 'similar results', sub: 'reported by Nature', dx: -120, dy: -330 },
  { a: T.closed, b: T.humans - 0.05, p: hb(P.hero, 0, SY + 0.22), text: 'OpenAI: posted', dx: -60, dy: -300 },
  { a: T.lastCase - 0.5, b: T.humans - 0.05, p: [P.anth[0], PH + 0.56, P.anth[2]], text: 'Anthropic: not posted', dx: 30, dy: -420 },
  { a: T.real - 0.05, b: END_AT, p: hb(P.hero, 0.12, SY + 0.1, 0.1), text: 'real?', dx: 120, dy: 260, big: true },
];

/* ---------- caption groups (1-3 words, cleared between sentences) ---------- */
const KEY = new Set(['shape', 'shouldnt', '1904', 'smale', 'freedman', 'perelman', 'million', 'left', 'stricter', 'smoothed', 'creases', 'six', 'unnamed',
  'infinitely', 'never', 'knot', 'physics', 'lean', 'checks', '177page', 'sign', 'alpöge', 'didnt', 'closed', 'real']);
function groupWords() {
  const groups = []; let cur = [];
  const chars = (g) => g.reduce((s, w) => s + w.w.length + 1, 0);
  WORDS.forEach((w, i) => {
    const prev = WORDS[i - 1];
    const brk = cur.length && (/[.?!,]$/.test(prev.w) || w.s - prev.e > 0.28 || cur.length >= 3 || w.para !== prev.para || chars(cur) + w.w.length > 14);
    if (brk) { groups.push(cur); cur = []; }
    cur.push(w);
  });
  if (cur.length) groups.push(cur);
  return groups.map((ws, i) => {
    const next = groups[i + 1];
    const last = ws[ws.length - 1];
    const sentenceEnd = /[.?!]$/.test(last.w);
    const end = next ? Math.min(next[0].s - 0.02, last.e + (sentenceEnd ? 0.35 : 0.9)) : last.e + 0.6;
    const key = ws.findIndex((w) => KEY.has(norm(w.w)));
    return { ws, s: ws[0].s - 0.06, end, key };
  });
}

export function buildOverlay(root) {
  const ov = el('div', { position: 'absolute', inset: '0', pointerEvents: 'none', fontFamily: 'Inter, sans-serif', color: '#fff' }, root);

  /* caption band so the words always sit on a dark field */
  el('div', { position: 'absolute', left: '0', right: '0', top: '1150px', height: '520px', background: `linear-gradient(180deg, rgba(${TH.band},0) 0%, rgba(${TH.band},0.72) 30%, rgba(${TH.band},0.78) 62%, rgba(${TH.band},0) 100%)` }, ov);
  /* HUD band at the top */
  el('div', { position: 'absolute', left: '0', right: '0', top: '0', height: '520px', background: `linear-gradient(180deg, rgba(${TH.band},0.75) 0%, rgba(${TH.band},0) 100%)` }, ov);

  /* HUD */
  const hud = el('div', { position: 'absolute', left: '0', right: '0', top: '300px', textAlign: 'center' }, ov);
  const hYear = el('div', { fontSize: '60px', fontWeight: '700', letterSpacing: '-0.01em', lineHeight: '1', textShadow: '0 2px 12px rgba(0,0,0,.8)' }, hud);
  const hSub = el('div', { fontSize: '27px', fontWeight: '500', color: '#a3aab5', marginTop: '10px', height: '34px', textShadow: '0 2px 10px rgba(0,0,0,.8)' }, hud);
  const ruler = svgEl('svg', { width: 1080, height: 60, style: 'position:absolute;left:0;top:412px' }, ov);
  svgEl('line', { x1: RX0, x2: RX1, y1: 30, y2: 30, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 2 }, ruler);
  if (HUD_SCALE.mode === 'none') ruler.style.display = 'none';
  for (let y = HUD_SCALE.from; y <= HUD_SCALE.to + 1e-9; y += HUD_SCALE.step) {
    const q = (y - HUD_SCALE.from) / HUD_SCALE.bigStep, big = Math.abs(q - Math.round(q)) < 1e-6;   // labelled tick
    svgEl('line', { x1: yx(y), x2: yx(y), y1: big ? 18 : 24, y2: 30, stroke: 'rgba(255,255,255,0.5)', 'stroke-width': big ? 2 : 1.5 }, ruler);
    if (big) { const tx = svgEl('text', { x: yx(y), y: 54, fill: 'rgba(255,255,255,0.85)', 'font-size': 22, 'font-family': 'Inter', 'font-weight': 500, 'text-anchor': 'middle' }, ruler); tx.textContent = HUD_SCALE.fmt(y); }
  }
  const head = svgEl('g', {}, ruler);
  svgEl('line', { x1: 0, x2: 0, y1: 8, y2: 36, stroke: BLUE, 'stroke-width': 4 }, head);
  svgEl('circle', { cx: 0, cy: 8, r: 6, fill: BLUE }, head);

  /* labels */
  const lsvg = svgEl('svg', { width: 1080, height: 1920, style: 'position:absolute;left:0;top:0;overflow:visible' }, ov);
  const meas = document.createElement('canvas').getContext('2d');
  const labels = LABELS.map((l) => {
    meas.font = `700 ${l.big ? 64 : 36}px Inter`; const tw = meas.measureText(l.text).width;
    meas.font = '500 28px Inter'; const sw = l.sub ? meas.measureText(l.sub).width : 0;
    const w = Math.max(tw, sw) + 8;
    const g = svgEl('g', {}, lsvg);
    const dot = svgEl('circle', { r: 7, fill: 'none', stroke: '#fff', 'stroke-width': 2.5 }, g);
    const dotIn = svgEl('circle', { r: 2.5, fill: '#fff' }, g);
    const line = svgEl('path', { fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    const box = el('div', { position: 'absolute', whiteSpace: 'nowrap', textShadow: '0 2px 12px rgba(0,0,0,.9), 0 0 3px rgba(0,0,0,.8)' }, ov);
    el('div', { fontSize: l.big ? '64px' : '36px', fontWeight: '700', lineHeight: '1.1' }, box).textContent = l.text;
    if (l.sub) el('div', { fontSize: '28px', fontWeight: '500', color: '#c3c9d2', marginTop: '14px' }, box).textContent = l.sub;
    return { ...l, w, g, dot, dotIn, line, box };
  });

  /* captions */
  const cap = el('div', { position: 'absolute', left: '0', right: '0', top: '1345px', height: '120px' }, ov);
  const groups = groupWords().map((gr) => {
    const row = el('div', { position: 'absolute', left: '0', right: '0', top: '0', textAlign: 'center', fontFamily: 'Montserrat, sans-serif', fontSize: '60px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.005em', lineHeight: '1.15', whiteSpace: 'nowrap', visibility: 'hidden' }, cap);
    const spans = gr.ws.map((w, i) => {
      const s = el('span', { display: 'inline-block', margin: '0 9px', WebkitTextStroke: '11px #07080b', paintOrder: 'stroke fill', textShadow: '0 6px 18px rgba(0,0,0,.9)' }, row);
      s.textContent = w.w; return s;
    });
    let hl = null;
    if (gr.key >= 0) {
      const sp = spans[gr.key];
      // measure once at build time (fonts are loaded before buildOverlay is called)
      row.style.visibility = 'visible';
      const x = sp.offsetLeft - 14, y = sp.offsetTop - 2, w = sp.offsetWidth + 28, h = sp.offsetHeight + 6;
      row.style.visibility = 'hidden';
      const svg = svgEl('svg', { width: 1080, height: 140, style: 'position:absolute;left:0;top:0;overflow:visible' }, row);
      const ln = (x1, y1, x2, y2) => svgEl('line', { x1, y1, x2, y2, stroke: BLUE, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
      hl = {
        top: ln(x, y, x + w, y), bottom: ln(x + w, y + h, x, y + h), left: ln(x, y, x, y + h), right: ln(x + w, y + h, x + w, y),
        h1: svgEl('circle', { cx: x, cy: y, r: 9, fill: '#0b0d12', stroke: BLUE, 'stroke-width': 3 }, svg),
        h2: svgEl('circle', { cx: x + w, cy: y + h, r: 9, fill: '#0b0d12', stroke: BLUE, 'stroke-width': 3 }, svg),
        w, h, s: gr.ws[gr.key].s,
      };
    }
    return { ...gr, row, spans, hl };
  });

  /* end card: The Crack's layout (rules at y 560 / 1258, END OF PAGE, @therollupco, three payoff numbers,
     THE ROLLUP · MARKETS DESK), restyled to this film: dark plate, blue rules and drifting grid, Inter */
  const END_FROM = WORDS[WORDS.length - 1].e + 0.4;
  const RECAP = [
    { label: 'PAPERS', value: '6', sub: 'BY OPENAI', col: BLUE },
    { label: 'PAGES', value: '177', sub: 'UNDER REVIEW', col: '#ffffff' },
    { label: 'FAKE SPHERES', value: '∞', sub: 'CLAIMED', col: TH.accentAlt },
  ];
  const caps = (size, alpha, ls) => ({ fontWeight: '700', fontSize: `${size}px`, letterSpacing: ls, textTransform: 'uppercase', color: `rgba(255,255,255,${alpha})`, whiteSpace: 'nowrap' });
  const endc = el('div', { position: 'absolute', inset: '0', opacity: '0' }, ov);
  el('div', { position: 'absolute', inset: '0', background: 'radial-gradient(ellipse 110% 80% at 50% 45%, #0f1a2e 0%, #080c14 55%, #030407 100%)' }, endc);
  const grid = el('div', { position: 'absolute', inset: '0', backgroundImage: `linear-gradient(${BLUE}1f 1px, transparent 1px), linear-gradient(90deg, ${BLUE}1f 1px, transparent 1px)`, backgroundSize: '120px 120px' }, endc);
  el('div', { position: 'absolute', inset: '0', background: 'radial-gradient(ellipse 120% 90% at 50% 50%, transparent 45%, rgba(0,0,0,0.7) 100%)' }, endc);
  const rule = (y) => el('div', { position: 'absolute', left: '60px', top: `${y}px`, width: '0px', height: '2.5px', background: BLUE, boxShadow: `0 0 18px ${BLUE}88` }, endc);
  const rule1 = rule(560), rule2 = rule(1258);
  const endHead = el('div', { position: 'absolute', left: '60px', top: '612px', width: '960px', textAlign: 'center' }, endc);
  el('div', caps(40, 0.6, '0.34em'), endHead).textContent = 'END OF PAGE';
  const handle = el('div', { marginTop: '30px', fontWeight: '700', fontSize: '132px', lineHeight: '0.95', letterSpacing: '-0.02em', color: '#fff' }, endHead);
  handle.textContent = '@therollupco';
  const recap = el('div', { position: 'absolute', left: '60px', top: '880px', width: '960px', display: 'flex', justifyContent: 'space-between' }, endc);
  const cols = RECAP.map((r) => {
    const c = el('div', { width: '320px' }, recap);
    el('div', caps(34, 0.6, '0.08em'), c).textContent = r.label;
    el('div', { fontWeight: '700', fontSize: '84px', lineHeight: '1', color: r.col, marginTop: '8px', fontVariantNumeric: 'tabular-nums', textShadow: `0 0 24px ${r.col}55` }, c).textContent = r.value;
    el('div', { ...caps(30, 0.45, '0.06em'), marginTop: '6px', color: '#9aa3b2' }, c).textContent = r.sub;
    return c;
  });
  const foot = el('div', { position: 'absolute', left: '60px', top: '1130px', width: '960px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px' }, endc);
  el('div', { width: '46px', height: '3px', background: BLUE }, foot);
  el('div', caps(38, 0.85, '0.2em'), foot).textContent = 'THE ROLLUP · MARKETS DESK';
  el('div', { width: '46px', height: '3px', background: BLUE }, foot);

  function drawLine(line, len, f) { line.setAttribute('stroke-dasharray', `${len}`); line.setAttribute('stroke-dashoffset', `${len * (1 - f)}`); }

  return function renderAt(t) {
    /* HUD */
    let hi = 0; while (hi < HUD.length - 1 && t >= HUD[hi + 1].t) hi++;
    const h = HUD[hi], hp = HUD[Math.max(0, hi - 1)];
    const k = smooth(ramp(t, h.t, h.t + 0.7));
    const yr = hp.y + (h.y - hp.y) * (hi === 0 ? 1 : k);
    head.setAttribute('transform', `translate(${yx(yr)},0)`);
    hYear.textContent = h.label; hSub.textContent = h.sub;
    const tk = hi === 0 ? 1 : smooth(ramp(t, h.t, h.t + 0.25));
    hYear.style.opacity = tk; hSub.style.opacity = tk;
    const hudOn = 1 - smooth(ramp(t, END_FROM - 0.05, END_FROM + 0.2));
    hud.style.opacity = hudOn; if (HUD_SCALE.mode !== 'none') ruler.style.opacity = hudOn;

    /* labels */
    for (const l of labels) {
      const vis = t >= l.a && t < l.b;
      l.g.style.display = vis ? '' : 'none'; l.box.style.display = vis ? '' : 'none';
      if (!vis) continue;
      const a = project(t, l.p);
      const out = 1 - smooth(ramp(t, l.b - 0.25, l.b));
      let ex = a.x + l.dx, ey = a.y + l.dy;
      const right = l.dx >= 0;
      ex = right ? clamp(ex, 120, 900 - l.w) : clamp(ex, 120 + l.w, 900);
      ey = clamp(ey, 560, 1250);
      const f1 = outCubic(ramp(t, l.a, l.a + 0.12));          // dot
      const f2 = outCubic(ramp(t, l.a + 0.04, l.a + 0.2));   // leader
      const f3 = outCubic(ramp(t, l.a + 0.16, l.a + 0.36));    // underline
      const f4 = smooth(ramp(t, l.a + 0.14, l.a + 0.32));       // text
      l.dot.setAttribute('cx', a.x); l.dot.setAttribute('cy', a.y); l.dot.setAttribute('r', 7 * f1);
      l.dotIn.setAttribute('cx', a.x); l.dotIn.setAttribute('cy', a.y);
      const ux = right ? ex + l.w * f3 : ex - l.w * f3;
      const len1 = Math.hypot(ex - a.x, ey - a.y);
      l.line.setAttribute('d', `M${a.x},${a.y} L${ex},${ey} L${ux},${ey}`);
      drawLine(l.line, len1 + l.w, f3 > 0 ? (len1 + l.w * f3) / (len1 + l.w) : (f2 * len1) / (len1 + l.w));
      l.g.style.opacity = out;
      const bh = l.big ? 74 : 44;
      Object.assign(l.box.style, {
        left: right ? `${ex + 2}px` : `${ex - l.w - 2}px`, top: l.sub && !l.big ? `${ey - 46}px` : `${ey - bh - 8}px`,
        textAlign: right ? 'left' : 'right', width: `${l.w}px`, opacity: f4 * out,
      });
      if (l.sub && !l.big) { // text above line, sub below it
        l.box.children[0].style.marginBottom = '0'; l.box.children[1].style.marginTop = '14px';
      }
    }

    /* captions */
    const capOn = 1 - smooth(ramp(t, END_FROM - 0.05, END_FROM + 0.15));
    for (const g of groups) {
      const on = t >= g.s && t < g.end && capOn > 0;
      g.row.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      g.row.style.opacity = capOn;
      let cur = -1; g.ws.forEach((w, i) => { if (t >= w.s - 0.04) cur = i; });
      g.spans.forEach((sp, i) => {
        const w = g.ws[i];
        const f = smooth(ramp(t, w.s - 0.06, w.s + 0.1));
        const pre = smooth(ramp(t, g.s, g.s + 0.12));
        sp.style.opacity = 0.35 * pre + 0.65 * f;
        sp.style.filter = f < 1 ? `blur(${(1 - f) * 7}px)` : 'none';
        sp.style.color = i === cur ? TH.accentLight : '#ffffff';   // current word: the film's light accent tint
      });
      if (g.hl) {
        const x = t - g.hl.s;
        const hd = outCubic(clamp((x + 0.02) / 0.1));
        const tb = outCubic(clamp((x - 0.06) / 0.2));
        const sd = outCubic(clamp((x - 0.18) / 0.14));
        g.hl.h1.setAttribute('r', 9 * hd); g.hl.h2.setAttribute('r', 9 * hd);
        g.hl.h1.style.opacity = g.hl.h2.style.opacity = hd > 0 ? 1 : 0;
        drawLine(g.hl.top, g.hl.w, tb); drawLine(g.hl.bottom, g.hl.w, tb);
        drawLine(g.hl.left, g.hl.h, sd); drawLine(g.hl.right, g.hl.h, sd);
      }
    }

    /* end card (frame counts at 30 fps, as in The Crack's EndCard) */
    const f = (t - END_FROM) * 30;
    const lin = (a, b) => clamp((f - a) / (b - a));
    const rmp = (a, b) => outCubic(clamp((f - a) / (b - a)));
    endc.style.display = f < 0 ? 'none' : '';
    if (f >= 0) {
      endc.style.opacity = lin(0, 6);
      const drift = (t * 6) % 120; grid.style.backgroundPosition = `${drift}px ${drift}px`;
      const shimmer = 0.45 + 0.15 * Math.sin(f / 7);
      rule1.style.width = `${960 * rmp(0, 16)}px`; rule1.style.opacity = shimmer;
      rule2.style.width = `${960 * rmp(6, 22)}px`; rule2.style.opacity = shimmer;
      endHead.style.opacity = lin(0, 10);
      const breathe = 1 + 0.012 * Math.sin(f / 9);
      handle.style.transform = `scale(${(0.96 + 0.04 * rmp(0, 16)) * breathe})`;
      handle.style.textShadow = `0 0 ${30 + 10 * Math.sin(f / 23)}px ${BLUE}66`;
      recap.style.opacity = lin(10, 22);
      cols.forEach((c, k) => { c.style.transform = `translateY(${(1 - rmp(10 + k * 3, 24 + k * 3)) * 24}px)`; });
      foot.style.opacity = lin(18, 30);
    }
  };
}
export { TOTAL };
