// The world: a dim exhibition venue in the reference reel's grammar (venue, palette and accent come from theme.js).
// Matte exhibits on plinths, readable plaques, a reflective floor, one accent colour. Pure function of t.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makePost } from './post.js';
import { THEME as TH, hex } from './theme.js';
import { P, SHELF, T, R, PH, SY, FOV, camAt, creasePoint, ramp, smooth, inOut, outBack, win, clamp } from './plan.js';

const BLUE = parseInt(TH.accent.slice(1), 16);
const ACC = TH.accent;               // use ACC for accent text on plaques and canvas textures
const TAUPE = TH.plinth, CLAY = TH.clay, BONE = TH.bone;
const W = 1080, H = 1920;

/* ---------- canvas textures (plaques, cards, screens) ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData = { c, g, draw }; return t;
}
/** A museum plaque: bone card, dark text, optional small blue line. lines = [[text, size, weight], ...] */
function plaqueTex(lines, w = 900, h = 300, dark = false) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = dark ? '#16181c' : TH.plaque; g.fillRect(0, 0, w, h);
    g.strokeStyle = dark ? '#3a3d44' : TH.plaqueEdge; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    const total = lines.reduce((s, l) => s + l[1] * 1.25, 0);
    let y = (h - total) / 2;
    for (const [txt, size, weight = 700, color] of lines) {
      g.font = `${weight} ${size}px Inter`; g.textAlign = 'center'; g.textBaseline = 'top';
      g.fillStyle = color || (dark ? '#f2f2f2' : '#1c1d20');
      g.fillText(txt, w / 2, y + size * 0.12); y += size * 1.25;
    }
  });
}
function plaque(lines, pw = 0.36, ph = 0.12, opts = {}) {
  const tex = plaqueTex(lines, opts.w || 900, opts.h || Math.round(900 * ph / pw), opts.dark);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }));
  return m;
}

/* ---------- materials ---------- */
const mat = {
  taupe: new THREE.MeshStandardMaterial({ color: TAUPE, roughness: 0.85 }),
  clay: new THREE.MeshStandardMaterial({ color: CLAY, roughness: 0.7 }),
  terracotta: new THREE.MeshStandardMaterial({ color: 0xa86f52, roughness: 0.9 }),
  bone: new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6, metalness: 0.2 }),
  frame: new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.5, metalness: 0.3 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.7 }),
  rope: new THREE.MeshStandardMaterial({ color: 0xb79b72, roughness: 0.95 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.4, metalness: 0.8 }),
  magnet: new THREE.MeshStandardMaterial({ color: 0x8e2f2b, roughness: 0.55 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xcfe0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.1, depthWrite: false }),
  glow: new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false }),
  white: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  cloth: new THREE.MeshStandardMaterial({ color: 0x6d6760, roughness: 1 }),
};

function plinth(x, z, label, w = 0.42, h = PH) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat.taupe); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; g.add(body);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.03, w + 0.04), mat.taupe); cap.position.y = h + 0.015; cap.castShadow = true; g.add(cap);
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.05, w + 0.04), mat.taupe); base.position.y = 0.025; g.add(base);
  if (label) { const p = plaque(label, w * 0.86, w * 0.3); p.position.set(0, h * 0.5, w / 2 + 0.002); g.add(p); g.userData.plaque = p; }
  return g;
}

/** a tube that can be drawn on (setDrawRange over index count) */
function drawableTube(curve, segs, radius, material) {
  const geo = new THREE.TubeGeometry(curve, segs, radius, 8, true);
  const m = new THREE.Mesh(geo, material); m.userData.count = geo.index.count; geo.setDrawRange(0, 0); return m;
}
const setDraw = (m, f) => m.geometry.setDrawRange(0, Math.floor(m.userData.count * clamp(f) / 6) * 6);

class CreaseCurve extends THREE.Curve { getPoint(u, v = new THREE.Vector3()) { return v.copy(creasePoint(u)); } }

/** a matte ball with an optional blue crease line around it */
function ball(radius = R, crease = false, material = mat.clay) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), material); s.castShadow = true; g.add(s);
  if (crease) { const c = drawableTube(new CreaseCurve(), 220, 0.0035 * radius / R, mat.glow); c.scale.setScalar(radius / R); g.add(c); g.userData.crease = c; }
  g.userData.sphere = s; return g;
}

/** venue wall (TH.wall): panels | shelves | concrete | ribs | brick. Same footprint, different room. */
function wallTex(w) {
  return canvasTex(1024, 512, (g, cw, ch) => {
    g.fillStyle = TH.wallBase; g.fillRect(0, 0, cw, ch);
    const n = Math.max(2, Math.round(w / 1.2));
    if (TH.wall === 'panels' || TH.wall === 'ribs') {
      for (let i = 0; i < n; i++) {
        const x0 = (i / n) * cw;
        const grd = g.createLinearGradient(x0, 0, x0 + cw / n, 0); grd.addColorStop(0, TH.wallA); grd.addColorStop(1, TH.wallB);
        g.fillStyle = grd; g.fillRect(x0 + 3, 0, cw / n - 6, ch);
        g.fillStyle = TH.wallSeam; g.fillRect(x0, 0, TH.wall === 'ribs' ? 14 : 3, ch);
        if (TH.wall === 'ribs') { g.fillStyle = TH.wallA; g.fillRect(x0 + 14, 0, 4, ch); }
      }
      if (TH.wall === 'ribs') for (let y = ch * 0.18; y < ch; y += ch * 0.25) { g.fillStyle = TH.wallSeam; g.fillRect(0, y, cw, 5); }
    } else if (TH.wall === 'shelves') {
      // floor-to-ceiling archive shelving: uprights, boards, rows of box spines
      const rows = 5, rh = ch * 0.93 / rows;
      for (let r = 0; r < rows; r++) {
        let x = 0, k = r * 7 + 3;
        while (x < cw) {
          k = (k * 9301 + 49297) % 233280; const bw = 10 + (k % 18), bh = rh * (0.62 + (k % 30) / 100);
          g.fillStyle = (k % 3) ? TH.wallA : TH.wallB; g.fillRect(x, r * rh + rh - bh, bw - 2, bh);
          x += bw;
        }
        g.fillStyle = TH.wallSeam; g.fillRect(0, r * rh + rh - 6, cw, 8);
      }
      for (let i = 0; i <= n; i++) { g.fillStyle = TH.wallSeam; g.fillRect((i / n) * cw - 5, 0, 10, ch); }
    } else if (TH.wall === 'concrete') {
      // board-formed concrete: horizontal board marks + tie holes on a grid
      for (let y = 0; y < ch; y += 32) { g.fillStyle = (y / 32) % 2 ? TH.wallA : TH.wallB; g.fillRect(0, y, cw, 30); }
      for (let i = 0; i < n; i++) for (let y = 64; y < ch * 0.9; y += 128) { g.fillStyle = TH.wallSeam; g.beginPath(); g.arc((i + 0.5) / n * cw, y, 5, 0, 7); g.fill(); }
      for (let i = 1; i < n; i++) { g.fillStyle = TH.wallSeam; g.fillRect((i / n) * cw, 0, 2, ch); }
    } else if (TH.wall === 'brick') {
      const bh = 26, bw = 70;
      for (let y = 0, r = 0; y < ch; y += bh, r++) for (let x = (r % 2) * -bw / 2; x < cw; x += bw) {
        const k = (Math.floor(x) * 31 + r * 17) % 7;
        g.fillStyle = k < 3 ? TH.wallA : k < 5 ? TH.wallB : TH.wallBase; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    g.fillStyle = TH.wallSeam; g.fillRect(0, ch * 0.93, cw, ch * 0.07);
  });
}
function panelWall(w, h, x, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: wallTex(w), roughness: 0.9 }));
  m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; return m;
}

function framedImage(tex, w, h, border = 0.03) {
  const g = new THREE.Group();
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + border * 2, h + border * 2, 0.03), mat.frame); fr.position.z = -0.016; fr.castShadow = true; g.add(fr);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })); g.add(pic);
  return g;
}
/** an easel stand holding a portrait, with a plaque under it */
function portraitStand(x, z, tex, lines) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.25, 0.05), mat.dark); pole.position.set(0, 0.62, -0.06); g.add(pole);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), mat.dark); foot.position.y = 0.015; g.add(foot);
  const pic = framedImage(tex, 0.42, 0.52); pic.position.set(0, 1.52, -0.02); pic.rotation.x = -0.05; g.add(pic);
  const p = plaque(lines, 0.46, 0.2); p.position.set(0, 1.08, -0.02); p.rotation.x = -0.25; g.add(p);
  g.userData.pic = pic; return g;
}

/** a reflector floor under a dark translucent layer: glossy dark floor like the reference */
function floor(scene) {
  const refl = new Reflector(new THREE.PlaneGeometry(80, 200), { textureWidth: 540, textureHeight: 960, color: 0x777777, clipBias: 0.003 });
  refl.rotation.x = -Math.PI / 2; refl.position.set(4, 0, -45); scene.add(refl);
  // TH.floor: tiles | planks | polished | plates | slate. The reflection stays; the pattern and gloss change.
  const tex = canvasTex(512, 512, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512); g.fillStyle = TH.floorLine;
    if (TH.floor === 'tiles') { g.fillRect(0, 0, 512, 2); g.fillRect(0, 0, 2, 512); }
    else if (TH.floor === 'planks') { for (let x = 0; x < 512; x += 64) { g.fillRect(x, 0, 3, 512); g.fillRect(x, ((x * 7) % 512), 64, 3); } }
    else if (TH.floor === 'polished') { g.globalAlpha = 0.35; g.fillRect(0, 0, 512, 1); g.fillRect(0, 0, 1, 512); g.globalAlpha = 1; }
    else if (TH.floor === 'plates') { g.fillRect(0, 0, 512, 4); g.fillRect(0, 0, 4, 512); for (const [x, y] of [[40, 40], [472, 40], [40, 472], [472, 472]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }
    else if (TH.floor === 'slate') { g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 256); g.fillRect(256, 256, 3, 256); g.fillRect(0, 256, 512, 3); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(TH.floor === 'planks' ? 60 : 40, TH.floor === 'planks' ? 60 : 100);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(80, 200), new THREE.MeshStandardMaterial({ color: TH.floorTint, map: tex, roughness: TH.floor === 'planks' ? 0.6 : 0.35, metalness: 0.0, transparent: true, opacity: TH.floorOpacity }));
  top.rotation.x = -Math.PI / 2; top.position.set(4, 0.002, -45); top.receiveShadow = true; scene.add(top);
}

function spot(scene, pos, target, intensity = 30, angle = 0.45, shadow = false) {
  const s = new THREE.SpotLight(TH.spotColor, intensity, 12, angle, 0.7, 1.6);
  s.position.set(...pos); s.target.position.set(...target); scene.add(s, s.target);
  if (shadow) { s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0012; s.shadow.normalBias = 0.03; s.shadow.radius = 6; }
  s.userData.base = intensity; return s;
}

/* ---------- the build ---------- */
export async function buildWorld(canvas, tex) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = TH.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(TH.bg);
  scene.fog = new THREE.FogExp2(TH.fog, TH.fogDensity);   // grey haze like the reference hall, not a black void
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 120);

  scene.add(new THREE.HemisphereLight(TH.hemiSky, TH.hemiGround, TH.hemi));
  scene.add(new THREE.AmbientLight(0xffffff, TH.ambient));
  floor(scene);

  // halls: corridor walls + the gallery side room, + ceiling light slits
  const walls = [
    panelWall(33.4, 4, 2.4, -16.7, -Math.PI / 2), panelWall(36, 4, -2.2, -16, Math.PI / 2),
    panelWall(46, 4, -2.2, -75, Math.PI / 2), panelWall(40, 4, 2.4, -78, -Math.PI / 2),
    panelWall(12.6, 4, 8.7, -46.5, 0), panelWall(12.6, 4, 8.7, -33.4, Math.PI), panelWall(12, 4, 14.5, -38, -Math.PI / 2),
    panelWall(8, 4, 0, -9.6, 0),
  ];
  // the portrait wall sits behind Poincaré's frame; keep the plinth area for the hook open
  walls[7].position.set(0, 2, -8.3);
  for (const w of walls) scene.add(w);
  for (let z = 3; z > -95 && false; z -= 3) { // ceiling slits read as debris through the HUD: off
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.6), mat.white); slit.rotation.x = Math.PI / 2; slit.position.set(0.1, 3.6, z); scene.add(slit);
  }
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(80, 200), new THREE.MeshStandardMaterial({ color: TH.ceiling, roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(4, 3.62, -45); scene.add(ceiling);

  const E = {}; // everything that animates

  /* hook: two balls, one real, one fake */
  E.hookL = plinth(P.hookL[0], P.hookL[2], [['SPHERE', 120, 800]]); scene.add(E.hookL);
  E.hookR = plinth(P.hookR[0], P.hookR[2], [['FAKE?', 120, 800]]); scene.add(E.hookR);
  E.ballL = ball(); E.ballL.position.set(P.hookL[0], SY + 0.03, P.hookL[2]); scene.add(E.ballL);
  E.ballR = ball(R, true); E.ballR.position.set(P.hookR[0], SY + 0.03, P.hookR[2]); scene.add(E.ballR);
  E.lHook = spot(scene, [0, 3.4, 0.9], [0, 1, 0], 40, 0.5, true);

  /* Poincaré portrait, shot flat-on under a pool of light (baked) */
  E.poinc = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: tex.v_poincare, toneMapped: false }));
  E.poinc.position.set(...P.poinc); scene.add(E.poinc);

  /* the clay lump that becomes a ball */
  E.blobPl = plinth(P.blob[0], P.blob[2], [['STRETCH IT', 96, 800], ['NO TEARING', 54, 600]]); scene.add(E.blobPl);
  const blobGeo = new THREE.SphereGeometry(R, 96, 64);
  blobGeo.userData.base = blobGeo.attributes.position.array.slice();
  E.blob = new THREE.Mesh(blobGeo, mat.terracotta); E.blob.castShadow = true; E.blob.position.set(P.blob[0], SY + 0.02, P.blob[2]); scene.add(E.blob);
  E.lBlob = spot(scene, [0.3, 3.3, -10.2], [0, 1, -11], 40, 0.45, true);

  /* three solved exhibits */
  E.five = portraitStand(P.five[0], P.five[2], tex.smale, [['5+ DIMENSIONS', 64, 800], ['SOLVED 1961', 50, 600], ['STEPHEN SMALE', 44, 500, '#3b3d42']]);
  E.four = portraitStand(P.four[0], P.four[2], tex.freedman, [['4 DIMENSIONS · STRETCH', 54, 800], ['SOLVED 1982', 50, 600], ['MICHAEL FREEDMAN', 44, 500, '#3b3d42']]);
  E.three = portraitStand(P.three[0], P.three[2], tex.perelman, [['3 DIMENSIONS', 64, 800], ['SOLVED 2003', 50, 600], ['GRIGORI PERELMAN', 44, 500, '#3b3d42']]);
  for (const e of [E.five, E.four, E.three]) { e.rotation.y = -0.5; scene.add(e); }
  E.lFive = spot(scene, [0.2, 3.3, -16.4], [0.6, 1.2, -17], 0, 0.42, true);
  E.lFour = spot(scene, [0.2, 3.3, -19.0], [0.6, 1.2, -19.6], 0, 0.42, false);
  E.lThree = spot(scene, [0.2, 3.3, -21.6], [0.6, 1.2, -22.2], 0, 0.42, false);

  /* prize card on a small lectern */
  E.prize = new THREE.Group(); E.prize.position.set(...P.prize);
  const lect = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), mat.dark); lect.position.y = 0.5; E.prize.add(lect);
  const lfoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.26), mat.dark); lfoot.position.y = 0.015; E.prize.add(lfoot);
  E.prizeTex = canvasTex(1000, 640, () => {});
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.012), [mat.bone, mat.bone, mat.bone, mat.bone, new THREE.MeshStandardMaterial({ map: E.prizeTex, roughness: 0.6 }), mat.bone]);
  card.position.set(0, 1.12, 0); card.rotation.x = -0.35; card.castShadow = true; E.prize.add(card);
  E.prize.rotation.y = -0.35; scene.add(E.prize);
  E.lPrize = spot(scene, [-0.3, 3.2, -21.2], [0.12, 1.1, -21.7], 0, 0.35, false);

  /* the open case: the one left */
  E.case = plinth(P.openCase[0], P.openCase[2], [['4 DIMENSIONS · SMOOTH', 64, 800], ['UNSOLVED', 70, 800, ACC]], 0.5); scene.add(E.case);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.5), mat.glass); glass.position.set(P.openCase[0], PH + 0.31, P.openCase[2]); scene.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.5, 0.56, 0.5)), new THREE.LineBasicMaterial({ color: 0xd7dbe2, transparent: true, opacity: 0.55 }));
  edges.position.copy(glass.position); scene.add(edges);
  const caseGeo = new THREE.SphereGeometry(R * 0.85, 96, 64); caseGeo.userData.base = caseGeo.attributes.position.array.slice();
  E.caseBall = new THREE.Mesh(caseGeo, mat.clay); E.caseBall.position.set(P.openCase[0], PH + 0.03 + R * 0.85, P.openCase[2]); E.caseBall.castShadow = true; scene.add(E.caseBall);
  E.ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, 0.006, 12, 96), mat.glow); E.ring.rotation.x = Math.PI / 2; E.ring.position.copy(E.caseBall.position); scene.add(E.ring);
  E.lCase = spot(scene, [0.4, 3.4, -26.4], [0, 1.1, -27], 45, 0.4, true);

  /* six papers on music stands */
  E.stands = P.stands.map((p, i) => {
    const g = new THREE.Group(); g.position.set(...p);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.1, 10), mat.dark); pole.position.y = 0.55; g.add(pole);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.06, 3), mat.dark); tri.position.y = 0.03; g.add(tri);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.01), mat.dark); board.position.set(0, 1.25, 0); board.rotation.x = -0.35; g.add(board);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.466), new THREE.MeshStandardMaterial({ map: tex['paper' + (i + 1)], roughness: 0.8 }));
    page.position.set(0, 1.27, 0.008); page.rotation.x = -0.35; g.add(page);
    g.rotation.y = 0.55; scene.add(g); return g;
  });
  E.lStands = spot(scene, [0.6, 3.4, -39.5], [-0.55, 1, -41.5], 55, 0.6, true);

  /* the lead paper and the withdrawal note, shot flat-on (baked light pool) */
  E.lead = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.99), new THREE.MeshBasicMaterial({ map: tex.v_lead, toneMapped: false })); E.lead.position.set(...P.lead); scene.add(E.lead);
  E.hist = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.99), new THREE.MeshBasicMaterial({ map: tex.v_history, toneMapped: false })); E.hist.position.set(...P.hist); scene.add(E.hist);

  /* desk with the 177-page stack and a lamp */
  E.desk = new THREE.Group(); E.desk.position.set(...P.desk);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.7), mat.wood); top.position.y = 0.76; top.castShadow = top.receiveShadow = true; E.desk.add(top);
  for (const [dx, dz] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), mat.wood); l.position.set(dx, 0.38, dz); E.desk.add(l); }
  const edgeTex = canvasTex(64, 256, (g) => { for (let y = 0; y < 256; y += 2) { g.fillStyle = (y / 2) % 3 ? '#e9e5dc' : '#bdb7ab'; g.fillRect(0, y, 64, 2); } });
  const coverTex = canvasTex(600, 800, (g) => {
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#1c1d20'; g.textAlign = 'center';
    g.font = '700 44px Inter'; g.fillText('Exotic four-spheres', 300, 250); g.fillText('detected by', 300, 305); g.fillText('Khovanov homology', 300, 360);
    g.font = '500 30px Inter'; g.fillStyle = '#555'; g.fillText('177 pages', 300, 470);
  });
  E.stack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.4), [new THREE.MeshStandardMaterial({ map: edgeTex }), new THREE.MeshStandardMaterial({ map: edgeTex }), new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.8 }), mat.bone, new THREE.MeshStandardMaterial({ map: edgeTex }), new THREE.MeshStandardMaterial({ map: edgeTex })]);
  E.stack.position.set(0.1, 0.785 + 0.06, 0.05); E.stack.rotation.y = 0.15; E.stack.castShadow = true; E.desk.add(E.stack);
  {
  /* architect's desk lamp: weighted base, two jointed arms, a domed shade aimed at the stack, bulb inside */
  const lampMetal = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.45, metalness: 0.6 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rod = (a, b, r) => {
    const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), lampMetal);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; return m;
  };
  const joint = (p, r = 0.016) => { const j = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), lampMetal); j.position.copy(p); return j; };
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.025, 40), lampMetal); lampBase.position.set(-0.44, 0.7975, 0.24); lampBase.castShadow = true; E.desk.add(lampBase);
  const J0 = V(-0.44, 0.825, 0.24), J1 = V(-0.41, 1.17, 0.27), J2 = V(-0.2, 1.25, 0.21);
  const AIM = V(0.08, 0.905, 0.05);                         // top of the paper stack
  E.desk.add(joint(J0, 0.02), rod(J0, J1, 0.009), joint(J1), rod(J1, J2, 0.009), joint(J2, 0.014));
  // the shade: a dome on a lathe, axis +Y, opening at -Y, then turned so the opening faces the stack
  const shadeProf = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24, a = u * Math.PI * 0.5; shadeProf.push(new THREE.Vector2(0.001 + 0.084 * Math.sin(a) + 0.012 * u * u, 0.07 * Math.cos(a))); }
  const shadeGeo = new THREE.LatheGeometry(shadeProf, 48);
  const shade = new THREE.Group();
  const outer = new THREE.Mesh(shadeGeo, new THREE.MeshStandardMaterial({ color: 0x1f3a2e, roughness: 0.35, metalness: 0.5, side: THREE.BackSide }));   // lathe winds inward: BackSide is the outside outer.castShadow = true;
  const inner = new THREE.Mesh(shadeGeo, new THREE.MeshStandardMaterial({ color: 0xfff1dc, emissive: 0xffd9a8, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.FrontSide }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff0d6, toneMapped: false })); bulb.position.y = 0.012;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.097, 0.003, 8, 64), lampMetal); rim.rotation.x = Math.PI / 2;
  shade.add(outer, inner, bulb, rim);
  const dir = AIM.clone().sub(J2).normalize();
  shade.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
  shade.position.copy(J2).addScaledVector(dir, 0.045);
  E.desk.add(shade);
  // the lamp is the real light on the stack: a warm spot from the bulb, plus a soft glow on the desk
  const bulbWorld = shade.position.clone().addScaledVector(dir, 0.01).add(E.desk.position);
  E.lLamp = new THREE.SpotLight(0xffd9a8, 1.5, 3, 0.75, 0.85, 1.6);
  E.lLamp.position.copy(bulbWorld); E.lLamp.target.position.copy(AIM.clone().add(E.desk.position));
  E.lLamp.castShadow = true; E.lLamp.shadow.mapSize.set(1024, 1024); E.lLamp.shadow.bias = -0.0012; E.lLamp.shadow.normalBias = 0.02;
  scene.add(E.lLamp, E.lLamp.target);
  }
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.45), mat.dark); chair.position.set(0, 0.46, 0.62); E.desk.add(chair);
  scene.add(E.desk);
  E.lDesk = spot(scene, [12.4, 3.0, -37.6], [12.1, 0.8, -38], 12, 0.6, false); // soft room fill; the lamp does the key light

  /* the hero: a creased ball, a shelf of fakes behind it */
  E.hero = plinth(P.hero[0], P.hero[2], [['FAKE SPHERE', 90, 800], ['SMOOTH, BUT NOT A SPHERE', 46, 600]]); scene.add(E.hero);
  E.heroBall = ball(R, true); E.heroBall.position.set(P.hero[0], SY + 0.03, P.hero[2]); scene.add(E.heroBall);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 42), mat.taupe); shelf.position.set(0, PH - 0.03, SHELF[0][2] - 20.5); shelf.castShadow = shelf.receiveShadow = true; scene.add(shelf);
  const shelfBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, PH - 0.06, 42), mat.taupe); shelfBody.position.set(0, (PH - 0.06) / 2, SHELF[0][2] - 20.5); scene.add(shelfBody);
  E.shelfSign = plaque([['FAKE SPHERES', 90, 800], ['∞ MANY', 80, 800, ACC]], 0.28, 0.12); E.shelfSign.position.set(0.171, PH * 0.7, SHELF[0][2] - 0.6); E.shelfSign.rotation.y = Math.PI / 2; scene.add(E.shelfSign);
  const shelfBall = new THREE.SphereGeometry(R * 0.6, 32, 24);
  E.shelf = new THREE.InstancedMesh(shelfBall, mat.clay, SHELF.length); E.shelf.castShadow = true; scene.add(E.shelf);
  const smallCrease = new THREE.TubeGeometry(new CreaseCurve(), 120, 0.0035, 6, true);
  E.shelfCrease = new THREE.InstancedMesh(smallCrease, mat.glow, SHELF.length); scene.add(E.shelfCrease);
  E.lHero = spot(scene, [0.6, 3.4, -51.2], [0, 1.1, -52], 45, 0.5, true);
  E.lShelf = [-56, -62, -70, -80].map((z) => spot(scene, [0.4, 3.4, z + 1.5], [0, 1, z], 22, 0.55, false));

  /* knot and magnet: the two methods */
  E.knotPl = plinth(P.knot[0], P.knot[2], [['KNOT MATHS', 96, 800]], 0.36); scene.add(E.knotPl);
  class Trefoil extends THREE.Curve { getPoint(u, v = new THREE.Vector3()) { const a = u * Math.PI * 2; return v.set(Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a)).multiplyScalar(0.045); } }
  E.knot = new THREE.Mesh(new THREE.TubeGeometry(new Trefoil(), 300, 0.022, 16, true), mat.rope); E.knot.castShadow = true;
  E.knot.position.set(P.knot[0], PH + 0.2, P.knot[2]); scene.add(E.knot);
  E.magPl = plinth(P.magnet[0], P.magnet[2], [['PHYSICS', 96, 800], ['EQUATIONS', 70, 700]], 0.36); scene.add(E.magPl);
  E.magnet = new THREE.Group(); E.magnet.position.set(P.magnet[0], PH + 0.05, P.magnet[2]);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 20, 48, Math.PI), mat.magnet); arc.position.y = 0.17; E.magnet.add(arc);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.07), mat.magnet); leg.position.set(s * 0.1, 0.11, 0); E.magnet.add(leg);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.05, 0.072), mat.metal); tip.position.set(s * 0.1, 0.025, 0); E.magnet.add(tip);
  }
  E.field = [];
  for (let i = 0; i < 5; i++) {
    const h = 0.04 + i * 0.035;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.1, 0.0, 0), new THREE.Vector3(0, -h * 2, 0.0), new THREE.Vector3(0.1, 0.0, 0));
    const tline = drawableTube(curve, 40, 0.0025, mat.glow); E.magnet.add(tline); E.field.push(tline);
  }
  E.magnet.rotation.y = -0.4; E.magnet.children.forEach((c) => (c.castShadow = true)); scene.add(E.magnet);

  /* laptop running Lean */
  E.laptop = new THREE.Group(); E.laptop.position.set(...P.laptop);
  const lstand = new THREE.Mesh(new THREE.BoxGeometry(0.5, PH - 0.12, 0.4), mat.taupe); lstand.position.y = (PH - 0.12) / 2; lstand.castShadow = true; E.laptop.add(lstand);
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.29), mat.metal); kb.position.set(0, PH - 0.12 + 0.008, 0.03); E.laptop.add(kb);
  const lid = new THREE.Group(); lid.position.set(0, PH - 0.12 + 0.016, -0.115);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.01), mat.metal); lidBox.position.y = 0.14; lid.add(lidBox);
  E.screenTex = canvasTex(1200, 780, () => {});
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.25), new THREE.MeshBasicMaterial({ map: E.screenTex, toneMapped: false })); screen.position.set(0, 0.14, 0.0055); lid.add(screen);
  lid.rotation.x = -0.32; E.laptop.add(lid); E.laptop.rotation.y = 0.35; scene.add(E.laptop);
  E.lLaptop = spot(scene, [-0.2, 3.2, -50.2], [-0.55, 1, -50.9], 0, 0.4, false);

  /* Anthropic's covered case */
  E.anth = new THREE.Group(); E.anth.position.set(...P.anth);
  const ap = plinth(0, 0, [['ANTHROPIC · LEVENT ALPÖGE', 50, 800], ['NOT POSTED', 70, 800, ACC]], 0.5); E.anth.add(ap);
  // a cloth thrown over the case: lathe profile (flat top, rounded shoulder, flared hem) + soft vertical folds
  const prof = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40, y = 0.52 - u * 0.56;
    const r = u < 0.12 ? (u / 0.12) * 0.3 : 0.3 + 0.03 * smooth(clamp((u - 0.12) / 0.1)) + 0.05 * Math.pow(clamp((u - 0.55) / 0.45), 2);
    prof.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const clothGeo = new THREE.LatheGeometry(prof, 96); const cp = clothGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z);
    const depth = clamp((0.4 - y) / 0.4);
    const k = 1 + depth * (0.05 * Math.sin(a * 9 + 0.4) + 0.025 * Math.sin(a * 17 + 1.3));
    cp.setXYZ(i, x * k, y, z * k * (r > 0.01 ? 1 : 1));
  }
  clothGeo.computeVertexNormals();
  const cloth = new THREE.Mesh(clothGeo, mat.cloth); cloth.position.y = PH + 0.04; cloth.castShadow = false; E.anth.add(cloth);
  scene.add(E.anth);
  E.lAnth = spot(scene, [1.6, 3.3, -52.4], [1.35, 1.1, -53.2], 0, 0.4, true);

  /* the magnifying glass for the finale */
  E.glass = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 16, 64), mat.metal); E.glass.add(rim);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 48), new THREE.MeshStandardMaterial({ color: 0xdde8ff, roughness: 0, metalness: 0.2, transparent: true, opacity: 0.12, depthWrite: false })); E.glass.add(lens);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 16), mat.wood); handle.position.set(0.17, -0.17, 0); handle.rotation.z = Math.PI / 4; E.glass.add(handle);
  scene.add(E.glass);

  const post = makePost(renderer, scene, camera, W, H, { ssaa: 1, ao: false });
  post.vig.uniforms.amt.value = 0.55; post.vig.uniforms.contrast.value = 0.15;
  post.bloom.strength = 0.22; post.bloom.threshold = 0.95; post.bloom.radius = 0.4;

  function drawPrize(t) {
    const g = E.prizeTex.userData.g, w = 1000, h = 640;
    g.fillStyle = '#ece7de'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1c1d20'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#1c1d20'; g.textAlign = 'center'; g.font = '800 64px Inter'; g.fillText('MILLENNIUM PRIZE', w / 2, 150);
    g.font = '500 38px Inter'; g.fillStyle = '#55575c'; g.fillText('Poincaré conjecture', w / 2, 210);
    // split-flap digits roll into $1,000,000
    const target = '$1,000,000', roll = ramp(t, T.million - 0.9, T.million + 0.15);
    const cw = 80, x0 = w / 2 - (target.length * cw) / 2;
    for (let i = 0; i < target.length; i++) {
      const ch = target[i], settle = clamp(roll * 1.6 - i * 0.06);
      const x = x0 + i * cw;
      g.fillStyle = '#1c1d20'; g.fillRect(x + 4, 270, cw - 8, 150);
      g.fillStyle = '#3a3c41'; g.fillRect(x + 4, 343, cw - 8, 3);
      let shown = ch;
      if (/\d/.test(ch) && settle < 1) shown = String(Math.floor((t * 23 + i * 7) % 10));
      g.fillStyle = '#f4f2ee'; g.font = '700 110px Inter'; g.fillText(shown, x + cw / 2, 385);
    }
    const st = smooth(ramp(t, T.million + 0.35, T.million + 0.6));
    if (st > 0) {
      g.save(); g.translate(w / 2, 540); g.rotate(-0.08); g.globalAlpha = st; const s = 1.4 - 0.4 * st; g.scale(s, s);
      g.strokeStyle = ACC; g.lineWidth = 8; g.strokeRect(-210, -52, 420, 104);
      g.fillStyle = ACC; g.font = '800 72px Inter'; g.fillText('DECLINED', 0, 26); g.restore();
    }
    E.prizeTex.needsUpdate = true;
  }
  function drawScreen(checked) {
    const g = E.screenTex.userData.g, w = 1200, h = 780;
    g.fillStyle = '#0f1115'; g.fillRect(0, 0, w, h);
    const img = tex.lean.image; g.drawImage(img, 0, 0, w, h - 120);
    g.fillStyle = checked ? TH.accent + '55' : '#1b1d22'; g.fillRect(0, h - 120, w, 120);
    g.fillStyle = '#ffffff'; g.font = '700 58px Inter'; g.textAlign = 'left';
    g.fillText(checked ? '✓  Lean: proof checked, no errors' : '…  Lean: checking proof', 40, h - 42);
    E.screenTex.needsUpdate = true;
  }
  let screenState = null;

  const dummy = new THREE.Object3D();
  const tmp = new THREE.Vector3();

  function morph(mesh, f) { // f in [0..1]: 1 = lumpy, 0 = perfect ball
    const pos = mesh.geometry.attributes.position, base = mesh.geometry.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const n = 0.28 * Math.sin(x * 21 + 1.3) * Math.cos(z * 17) + 0.22 * Math.sin(y * 25 + z * 9) + 0.18 * Math.cos(x * 13 - y * 19);
      const sx = 1 + f * 0.45, sy = 1 - f * 0.35;
      const k = 1 + f * n;
      pos.setXYZ(i, x * k * sx, y * k * sy, z * k * (1 + f * 0.1));
    }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
  }
  function crumple(mesh, f) { // creases: sharp folds
    const pos = mesh.geometry.attributes.position, base = mesh.geometry.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const fold = Math.abs(Math.sin(x * 30 + y * 12)) + Math.abs(Math.sin(z * 26 - y * 20)) - 1;
      const k = 1 + f * 0.09 * fold;
      pos.setXYZ(i, x * k, y * k, z * k);
    }
    pos.needsUpdate = true; mesh.geometry.computeVertexNormals();
  }
  let lastBlob = -1, lastCase = -1;

  function renderAt(t) {
    const c = camAt(t);
    camera.position.set(...c.pos); camera.lookAt(...c.look); camera.updateMatrixWorld();
    const lookDist = tmp.set(...c.look).distanceTo(camera.position);

    /* hook */
    setDraw(E.ballR.userData.crease, smooth(ramp(t, T.shape - 0.2, T.shouldnt + 0.6)));
    E.ballR.rotation.y = 0.4 + t * 0.12; E.ballL.rotation.y = t * 0.12;

    /* blob → ball */
    const bf = 1 - inOut(ramp(t, T.stretched, T.really + 0.4));
    const bq = Math.round(bf * 120) / 120;
    if (bq !== lastBlob) { morph(E.blob, bq); lastBlob = bq; }
    E.blob.material = bf < 0.02 ? mat.clay : mat.terracotta;
    E.blob.rotation.y = t * 0.2;

    /* exhibits light up when named */
    E.lFive.intensity = 11 * smooth(ramp(t, T.smale - 0.3, T.smale + 0.1));
    E.lFour.intensity = 11 * smooth(ramp(t, T.freedman - 0.3, T.freedman + 0.1));
    E.lThree.intensity = 11 * smooth(ramp(t, T.perelman - 0.3, T.perelman + 0.1));
    E.lPrize.intensity = 13 * Math.max(0.35, smooth(ramp(t, T.million - 0.8, T.million - 0.3)));  // never a black box
    if (t > T.million - 1.5 && t < T.left + 0.5) drawPrize(t);
    // the prize rises in on "who turned down…", so it never covers Perelman's portrait while he is named
    const pr = smooth(ramp(t, T.who - 0.15, T.who + 0.45));
    E.prize.visible = pr > 0 && t < T.left + 0.5;
    E.prize.position.y = (pr - 1) * 1.25;

    /* open case: lumpy ball → crumpled → polished smooth as the ring passes */
    const crum = smooth(ramp(t, T.stricter, T.notStretched)) * (1 - smooth(ramp(t, T.smoothed, T.creases + 0.3)));
    const cq = Math.round(crum * 80) / 80;
    if (cq !== lastCase) { crumple(E.caseBall, cq); lastCase = cq; }
    const rp = ramp(t, T.smoothed - 0.1, T.creases + 0.35);
    E.ring.visible = rp > 0 && rp < 1;
    E.ring.position.y = PH + 0.03 + R * 0.85 + (1 - 2 * rp) * R * 0.95;
    const rr = Math.sqrt(Math.max(0.0001, 1 - Math.pow(1 - 2 * rp, 2)));
    E.ring.scale.setScalar(Math.max(0.05, rr));
    E.caseBall.rotation.y = t * 0.15;

    /* hero + shelf of fakes */
    setDraw(E.heroBall.userData.crease, smooth(ramp(t, T.claim - 0.2, T.claim + 1.2)));
    E.heroBall.rotation.y = 0.8 + t * 0.1;
    for (let i = 0; i < SHELF.length; i++) {
      const a = ramp(t, T.infinitely - 0.3 + i * 0.045, T.infinitely + i * 0.045);
      const s = Math.max(0.0001, outBack(a));
      dummy.position.set(SHELF[i][0], PH + R * 0.6, SHELF[i][2]); dummy.rotation.set(0, i * 1.7, 0); dummy.scale.setScalar(s);
      dummy.updateMatrix(); E.shelf.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(s * 0.6); dummy.updateMatrix(); E.shelfCrease.setMatrixAt(i, dummy.matrix);
    }
    E.shelf.instanceMatrix.needsUpdate = true; E.shelfCrease.instanceMatrix.needsUpdate = true;
    E.shelfSign.visible = t > T.infinitely - 0.5;

    /* methods */
    E.knot.rotation.set(0.3, t * 0.5, 0);
    E.field.forEach((f, i) => setDraw(f, smooth(ramp(t, T.physics - 0.6 + i * 0.12, T.physics + i * 0.12))));
    const lap = smooth(ramp(t, T.lean - 0.8, T.lean - 0.1));
    E.laptop.visible = t > T.lean - 0.85 && t < T.experts;
    E.laptop.position.y = (lap - 1) * 1.0;
    E.lLaptop.intensity = 40 * lap;
    const checked = t >= T.checks + 0.2;
    if (E.laptop.visible && screenState !== checked) { drawScreen(checked); screenState = checked; }

    /* Anthropic's case */
    E.anth.visible = t > T.twist - 0.1;
    E.lAnth.intensity = 45 * smooth(ramp(t, T.twist, T.alpoge));

    /* finale: the magnifying glass comes over the fake */
    const mg = inOut(ramp(t, T.humans - 0.3, T.real));
    E.glass.visible = t > T.humans - 0.35;
    E.glass.position.set(0.5 - 0.42 * mg, SY + 0.32 - 0.16 * mg, P.hero[2] + 0.75 - 0.42 * mg);
    E.glass.lookAt(camera.position);

    /* focus where the camera looks */
    post.dof.focus = lookDist; post.dof.aper = 2.2; post.dof.maxCoc = 9;
    post.vig.uniforms.fade.value = 1 - smooth(ramp(t, T.end - 0.2, T.end + 0.5)) * 0.82;
    post.composer.render();
  }

  return { renderer, renderAt };
}
