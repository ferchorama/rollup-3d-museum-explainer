// The Fake Sphere: timing + world layout + camera path. Every frame is a pure function of t (HyperFrames contract).
import * as THREE from 'three';
import { TAKE } from './words.js';

export const WORDS = TAKE.words;
export const SPEECH_END = TAKE.speech_end;
export const END_AT = SPEECH_END + 0.5;
export const TOTAL = +(END_AT + 2.9).toFixed(2);

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const outCubic = (x) => 1 - Math.pow(1 - x, 3);
export const outBack = (x) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
export const win = (t, a, b, d = 0.35, d2 = 0.3) => Math.min(smooth(ramp(t, a, a + d)), 1 - smooth(ramp(t, b - d2, b)));

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9ö]/g, '');
export const at = (word, from = 0) => {
  const w = WORDS.find((x) => x.s >= from && norm(x.w) === norm(word));
  if (!w) throw new Error(`word not found: ${word} after ${from}`);
  return w.s;
};

export const R = 0.2, PH = 1.0, SY = PH + R, FOV = 50;

/** A museum of the Poincaré problem: every idea is a concrete exhibit with a readable plaque. */
export const P = {
  hookL: [-0.5, 0, 0], hookR: [0.5, 0, 0],
  poinc: [0, 1.6, -8],
  blob: [0, 0, -11],
  five: [0.6, 0, -17], four: [0.6, 0, -19.6], three: [0.6, 0, -22.2],
  prize: [0.12, 0, -21.7],
  openCase: [0, 0, -27],
  stands: Array.from({ length: 6 }, (_, i) => [-0.55, 0, -38 - i * 1.4]),
  lead: [6, 1.6, -38], hist: [9, 1.6, -38],
  desk: [12, 0, -38],
  hero: [0, 0, -52],
  knot: [-0.62, 0, -52.3], magnet: [0.62, 0, -52.3],
  laptop: [-0.55, 0, -50.9],
  anth: [1.35, 0, -53.2],
};
export const SHELF = Array.from({ length: 70 }, (_, i) => [0, 0, -52.9 - i * 0.58]);

export const T = {
  shape: at('shape'), shouldnt: at("shouldn't"),
  y1904: at('1904,'), poinc: at('Henri'), stretched: at('stretched'), really: at('really'),
  solved: at('It', 13), smale: at('Smale'), freedman: at('Freedman'), perelman: at('Perelman'), who: at('who'), million: at('million'),
  left: at('one', 24), four: at('Four', 25), stricter: at('stricter'), notStretched: at('Not'), smoothed: at('smoothed,'), creases: at('creases.'),
  dec: at('On', 32), posted: at('posted'), unnamed: at('unnamed'), from: at('from', 34),
  claim: at('The', 37), infinitely: at('Infinitely'), shapes: at('Shapes'), never: at('never', 40),
  twoWays: at('It', 44), knot: at('knot'), physics: at('physics.'), lean: at('Lean,'), checks: at('checks'),
  experts: at('But', 56), started: at('started'), page177: at('177-page'),
  october: at('And', 60), pulled: at('pulled'), sign: at('sign'),
  twist: at('The', 65), alpoge: at('Alpöge'), reportedly: at('reportedly'), didnt: at("didn't"),
  so: at('So', 71), closed: at('closed'), lastCase: at('last'), humans: at('Now', 75), real: at('real.'),
  end: END_AT,
};

// pull every camera back from its subject: the reference shoots small exhibits wide, with floor in frame.
// Flat-on document shots (camera level with the page) pull back less so the page still fills the frame.
/** Film-specific sound moments beyond the automatic ones (a whoosh on every camera cut, a tick on every label).
 *  Kinds: whoosh(len) · tick · hit · flap · success · paper · cloth · switch. g = relative gain. Read by scripts/sfx_events.mjs. */
export const SFX_EXTRA = [
  { t: T.million - 0.9, type: 'flap', g: 0.5 },          // split-flap digits roll
  { t: T.million + 0.36, type: 'hit', g: 0.8 },          // DECLINED stamp
  { t: T.smoothed - 0.1, type: 'whoosh', len: 1.4, g: 0.45 }, // polishing ring passes
  { t: T.checks + 0.2, type: 'success', g: 0.6 },        // Lean: proof checked
  { t: T.posted, type: 'paper', g: 0.5 },                // six papers appear
  { t: T.twist - 0.05, type: 'cloth', g: 0.6 },          // covered case
  { t: T.humans - 0.3, type: 'whoosh', len: 1.2, g: 0.5 }, // magnifying glass sweeps in
  ...['smale', 'freedman', 'perelman'].map((k) => ({ t: T[k] - 0.3, type: 'switch', g: 0.6 })), // exhibit lights click on
];

const k = (t, pos, look, cut = false) => {
  const doc = pos[0] === look[0] && pos[1] === look[1];
  const f = doc ? 1.24 : 1.6;
  const p = [look[0] + (pos[0] - look[0]) * f, look[1] + (pos[1] - look[1]) * (doc ? 1 : 1.25), look[2] + (pos[2] - look[2]) * f];
  return { t, pos: p, look, cut };
};
const KEYS = [
  k(0, [0.75, 1.32, 2.4], [0, 1.12, 0]),
  k(T.y1904 - 0.05, [0.5, 1.33, 1.75], [0, 1.15, 0]),
  k(T.y1904, [0, 1.6, -6.0], [0, 1.6, -8], true),
  k(T.stretched - 0.6, [0, 1.6, -6.2], [0, 1.6, -8]),
  k(T.stretched - 0.55, [0.55, 1.42, -9.5], [0, 1.15, -11], true),
  k(T.solved - 0.05, [0.4, 1.4, -9.85], [0, 1.17, -11]),
  k(T.solved, [-0.85, 1.5, -13.4], [0.6, 1.1, -19.5], true),
  k(T.smale + 0.3, [-0.45, 1.45, -15.0], [0.6, 1.2, -17]),
  k(T.freedman + 0.3, [-0.45, 1.45, -17.6], [0.6, 1.2, -19.6]),
  k(T.perelman + 0.3, [-0.45, 1.45, -20.2], [0.6, 1.2, -22.2]),
  k(T.million - 0.15, [-0.35, 1.4, -20.3], [0.3, 1.15, -22.0]),
  k(T.left - 0.05, [-0.3, 1.42, -20.45], [0.3, 1.15, -22.0]),
  k(T.left, [0.8, 1.6, -24.2], [0, 1.2, -27], true),
  k(T.notStretched, [0.45, 1.45, -25.3], [0, 1.25, -27]),
  k(T.dec - 0.05, [0.35, 1.42, -25.6], [0, 1.25, -27]),
  k(T.dec, [0.6, 1.45, -35.2], [-0.45, 1.15, -41], true),
  k(T.from - 0.05, [0.4, 1.4, -36.0], [-0.5, 1.15, -41]),
  k(T.from, [6, 1.6, -35.65], [6, 1.6, -38], true),
  k(T.claim - 0.05, [6, 1.6, -35.85], [6, 1.6, -38]),
  k(T.claim, [0.6, 1.3, -49.6], [0, 1.05, -62], true),
  k(T.shapes, [0.4, 1.32, -50.2], [0, 1.15, -54]),
  k(T.twoWays, [0.25, 1.35, -50.55], [0, 1.15, -52]),
  k(T.knot + 0.4, [-0.35, 1.45, -50.6], [-0.6, 1.05, -52.3]),
  k(T.physics + 0.3, [0.55, 1.45, -50.6], [0.55, 1.05, -52.3]),
  k(T.lean, [-0.15, 1.5, -49.6], [-0.55, 1.15, -50.9]),
  k(T.experts - 0.05, [-0.2, 1.48, -49.75], [-0.55, 1.15, -50.9]),
  k(T.experts, [11.15, 1.6, -36.7], [12, 1.0, -38], true),
  k(T.october - 0.05, [11.3, 1.55, -36.9], [12, 1.0, -38]),
  k(T.october, [9, 1.6, -35.65], [9, 1.6, -38], true),
  k(T.twist - 0.05, [9, 1.6, -35.85], [9, 1.6, -38]),
  k(T.twist, [0.55, 1.45, -50.0], [1.35, 1.25, -53.2], true),
  k(T.so - 0.1, [0.8, 1.45, -50.6], [1.3, 1.25, -53.2]),
  k(T.so + 1.4, [0.7, 2.3, -47.6], [0.6, 0.95, -54.5]),
  k(T.humans, [0.45, 1.85, -49.0], [0.3, 1.1, -53.5]),
  k(T.real, [0.18, 1.35, -50.85], [0, 1.15, -52]),
  k(T.end + 3, [0.16, 1.34, -50.95], [0, 1.15, -52]),
];
export const CUTS = KEYS.filter((x) => x.cut).map((x) => x.t);

export function camAt(t) {
  let i = 0;
  while (i < KEYS.length - 2 && t >= KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const x = b.cut ? 0 : inOut(ramp(t, a.t, b.t));
  const L = (p, q) => [p[0] + (q[0] - p[0]) * x, p[1] + (q[1] - p[1]) * x, p[2] + (q[2] - p[2]) * x];
  const pos = L(a.pos, b.pos), look = L(a.look, b.look);
  pos[0] += Math.sin(t * 0.41) * 0.012; pos[1] += Math.sin(t * 0.33 + 1) * 0.01;
  return { pos, look };
}

const _cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.05, 400);
export function project(t, p) {
  const c = camAt(t);
  _cam.position.set(...c.pos); _cam.lookAt(...c.look); _cam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(_cam);
  return { x: (v.x + 1) * 540, y: (1 - v.y) * 960, behind: v.z > 1 };
}

export function creasePoint(u, r = R * 1.01) {
  const th = u * Math.PI * 2;
  const lat = 0.32 * Math.sin(2 * th) + 0.16 * Math.sin(5 * th + 0.7);
  return new THREE.Vector3(r * Math.cos(lat) * Math.cos(th), r * Math.sin(lat), r * Math.cos(lat) * Math.sin(th));
}
