// Per-film look. Every film picks ONE preset that no registered film has used (see references/variation.md and
// scripts/variation_check.py). world.js and overlay.js read colours, venue, floor and light from here, so switching
// THEME_KEY restyles the 3D world, captions, labels, HUD and end card together.
// Never: yellow accents (rejected as off-theme), white/bright venues (WHITE theme not approved), more than one accent.

export const THEME_KEY = 'museum-night';

export const PRESETS = {
  /** The Fake Sphere (2026-12-08). Grey panelled hall, glossy black floor, cold blue. */
  'museum-night': {
    accent: '#2f7dff', accentLight: '#7FB0FF', accentAlt: '#8fb6ff',
    bg: 0x15171b, fog: 0x1a1c20, fogDensity: 0.06, exposure: 0.6,
    hemiSky: 0xc9ced8, hemiGround: 0x2a2b2f, hemi: 1.6, ambient: 0.35, spotColor: 0xfff3e6,
    wall: 'panels', wallBase: '#4a4c51', wallA: '#55575c', wallB: '#46484d', wallSeam: '#2a2b2f', ceiling: 0x1d1f23,
    floor: 'tiles', floorTint: 0x2a2c31, floorOpacity: 0.62, floorLine: '#c9c9c9',
    plinth: 0x8c847b, clay: 0xb9ab9a, bone: 0xd9d3c8, plaque: '#d6d0c5', plaqueEdge: '#b5ada1',
    page: '#060708', band: '5,6,8',
  },
  /** Archive vault: walnut shelving walls, oiled plank floor (low gloss), warm lamps, crimson. */
  'archive-crimson': {
    accent: '#e8344a', accentLight: '#ff8a96', accentAlt: '#ffb3ba',
    bg: 0x17120f, fog: 0x1e1713, fogDensity: 0.065, exposure: 0.62,
    hemiSky: 0xe0cdb8, hemiGround: 0x2b211b, hemi: 1.45, ambient: 0.3, spotColor: 0xffd9a8,
    wall: 'shelves', wallBase: '#3b2a20', wallA: '#4a3528', wallB: '#33241b', wallSeam: '#1c140f', ceiling: 0x1a1310,
    floor: 'planks', floorTint: 0x3a2a20, floorOpacity: 0.8, floorLine: '#8a6a52',
    plinth: 0x6e5646, clay: 0xc2ab94, bone: 0xe0d2bf, plaque: '#e3d6c2', plaqueEdge: '#b39c80',
    page: '#0b0807', band: '10,7,6',
  },
  /** Research lab after hours: board-formed concrete, polished concrete floor, cool white light, teal. */
  'lab-teal': {
    accent: '#17c2ad', accentLight: '#7ee8da', accentAlt: '#b2f2ea',
    bg: 0x14191a, fog: 0x1b2123, fogDensity: 0.055, exposure: 0.64,
    hemiSky: 0xd2e2e6, hemiGround: 0x262c2e, hemi: 1.7, ambient: 0.38, spotColor: 0xeef6ff,
    wall: 'concrete', wallBase: '#545a5c', wallA: '#5c6365', wallB: '#4c5254', wallSeam: '#3a3f41', ceiling: 0x1c2224,
    floor: 'polished', floorTint: 0x30383a, floorOpacity: 0.55, floorLine: '#9fb0b3',
    plinth: 0x9aa3a5, clay: 0xc9c4ba, bone: 0xe4e2dc, plaque: '#dfe3e2', plaqueEdge: '#aab4b5',
    page: '#060909', band: '5,8,9',
  },
  /** Observatory: deep navy drum walls with ribs, dark glossy floor, thick blue-black haze, violet. */
  'observatory-violet': {
    accent: '#8b6cff', accentLight: '#c2b2ff', accentAlt: '#ddd3ff',
    bg: 0x0f1020, fog: 0x15162a, fogDensity: 0.07, exposure: 0.62,
    hemiSky: 0xb8b6e6, hemiGround: 0x1c1c30, hemi: 1.6, ambient: 0.32, spotColor: 0xf0ecff,
    wall: 'ribs', wallBase: '#262844', wallA: '#2e3050', wallB: '#22243c', wallSeam: '#12132a', ceiling: 0x121326,
    floor: 'tiles', floorTint: 0x1e1f33, floorOpacity: 0.58, floorLine: '#6d6f9a',
    plinth: 0x4f5070, clay: 0xbdb5c9, bone: 0xdcd6e6, plaque: '#dcd7e6', plaqueEdge: '#a39cb8',
    page: '#07070f', band: '6,6,14',
  },
  /** Old foundry / trading floor: dark brick, sooty haze, steel, orange (not yellow). */
  'foundry-orange': {
    accent: '#ff6a2b', accentLight: '#ffad85', accentAlt: '#ffc9ad',
    bg: 0x1a1513, fog: 0x241d1a, fogDensity: 0.065, exposure: 0.62,
    hemiSky: 0xd9c9bd, hemiGround: 0x2a2220, hemi: 1.75, ambient: 0.36, spotColor: 0xffe2c8,
    wall: 'brick', wallBase: '#5e4239', wallA: '#7a5244', wallB: '#563a31', wallSeam: '#2a1d18', ceiling: 0x191412,
    floor: 'plates', floorTint: 0x2c2826, floorOpacity: 0.66, floorLine: '#7d7470',
    plinth: 0x5d5552, clay: 0xbfae9e, bone: 0xdcd2c6, plaque: '#ddd2c4', plaqueEdge: '#a8998a',
    page: '#090706', band: '9,7,6',
  },
  /** Botanical / natural-history wing: green lacquer ribbed panels, dark slate floor, emerald. */
  'conservatory-emerald': {
    accent: '#23c46b', accentLight: '#8ce6b2', accentAlt: '#bdf2d3',
    bg: 0x131a15, fog: 0x1b251d, fogDensity: 0.06, exposure: 0.62,
    hemiSky: 0xc8dccd, hemiGround: 0x222b24, hemi: 1.75, ambient: 0.38, spotColor: 0xfff6e6,
    wall: 'ribs', wallBase: '#33503f', wallA: '#3f604c', wallB: '#2c4637', wallSeam: '#16241c', ceiling: 0x141c16,
    floor: 'slate', floorTint: 0x262b28, floorOpacity: 0.6, floorLine: '#7c8a80',
    plinth: 0x6f7a6e, clay: 0xc4b9a6, bone: 0xe0dacb, plaque: '#e0dccd', plaqueEdge: '#aaa592',
    page: '#060906', band: '5,8,6',
  },
};

export const THEME = PRESETS[THEME_KEY];
if (!THEME) throw new Error(`unknown THEME_KEY ${THEME_KEY}`);
export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
