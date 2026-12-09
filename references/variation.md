# Variation: no two films may look alike

The user's rule (2026-12-08): *"no 2 different topics processed with the skill will produce similar videos."*
The skill keeps the **grammar** the user approved:
- concrete objects with plaques;
- real documents with one phrase boxed;
- the timeline HUD on top;
- leader-line labels;
- Montserrat captions with an accent current word;
- the Rollup end card;
- Earshot + real-sfx sound.

Everything a viewer would recognise as "the same video again" must change: venue, palette, route, camera, hook, timeline mode, document staging, hero, closing image and exhibits. A different topic in the same rooms is a reskin, and reskins are what this rule forbids.

Three gates enforce it. The film may not move on until each one passes:

| Gate | When | Tool | Fails if |
|---|---|---|---|
| 1. Fingerprint | before any build work, after the beat sheet | `scripts/variation_check.py "<film>"` | any hard axis is reused; >1 soft axis is shared with a film; prop overlap > 20%; the hook reuses an object; the recap repeats |
| 2. Build | before rendering | same command (it also reads the build) | `theme.js` ≠ declared theme; strings of earlier films' exhibits are still in `world.js`/`overlay.js` |
| 3. Pixels | after the final | `scripts/visual_similarity.py "<final>"` | palette distance < 0.25, or > 20% of frames match an earlier film's layout (dHash) |

After delivery, run `variation_check.py "<film>" --register`, then add `"strings"` (its plaque headlines) to the new entry in `registry/films.json`, and the final's path to `registry/finals.local.json` as `"<title>": "<final.mp4>"` (machine-local, never committed; `visual_similarity.py` compares against these). `variation_check.py --list` shows what has been used.

## The fingerprint: `1 script and facts/variation.json`

Write it together with the beat sheet, before touching code:

```json
{
  "title": "The Vanishing Chip",
  "theme": "foundry-orange",
  "route": "descending-ramp",
  "camera": "continuous-oner",
  "hook": "object-breaks",
  "hud": "counter",
  "closer": "lights-out-on-empty-plinth",
  "hero": "silicon wafer",
  "doc_staging": "lectern-tilted",
  "hook_props": ["silicon wafer"],
  "props": ["silicon wafer", "shipping crate", "customs stamp", "cargo ship model", "server rack", "magnifying glass"],
  "recap": ["$4B seized", "12 ports", "1 wafer"]
}
```

Name props with plain nouns ("horseshoe magnet", not "magnet exhibit 2"), so that overlaps are caught.

## The axes and their menus

**Hard axes** must differ from every registered film. **Soft axes**: at most one may match any single film. When a menu runs out, invent a new option. The menus are starting points, not limits.

### theme (hard): `template/hyperframes/assets/js/theme.js`

| Key | Venue | Wall | Floor | Accent |
|---|---|---|---|---|
| `museum-night` | grey hall (**The Fake Sphere**) | panels | glossy tiles | blue `#2f7dff` |
| `archive-crimson` | archive vault | walnut shelving with box spines | oiled planks, low gloss | crimson `#e8344a` |
| `lab-teal` | research lab after hours | board-formed concrete | polished concrete | teal `#17c2ad` |
| `observatory-violet` | observatory drum | navy ribs | glossy tiles | violet `#8b6cff` |
| `foundry-orange` | foundry / trading floor | dark brick | steel plates | orange `#ff6a2b` |
| `conservatory-emerald` | natural-history wing | green ribbed lacquer | slate | emerald `#23c46b` |

Set `THEME_KEY`. Everything follows from it:
- the world (walls, floor, fog, light colour, plinth, clay, plaques);
- captions (the current word = `accentLight`);
- the keyword box, label lines, HUD playhead and end card;
- plaque accent text (use `ACC` in `world.js`, never a literal hex).

Bake document highlights in the same accent: `doc_texture.py … --accent <theme accent>`.

To add a preset, copy one, then change the venue words (`wall`, `floor`) and every colour. Check it with a 3-frame snapshot. Two rules apply to new presets:
- **No yellow accents**: the user rejected them as off-theme.
- **No bright or white venues**: the WHITE theme was not approved.

### route (soft): how the space is laid out (`P` + `KEYS` in `plan.js`)

| Option | Shape |
|---|---|
| `corridor-sidegallery` | straight −z corridor of bays + a side room for documents (**The Fake Sphere**) |
| `spiral-ramp` | exhibits on a rising spiral (positions on a helix); the camera climbs |
| `descending-ramp` | starts high, goes down a long ramp into a vault; the reveal sits at the bottom |
| `hub-rooms` | a central rotunda with 4–5 doorways; each chapter is a room, and the film returns to the hub between chapters |
| `single-room-turntable` | one round room; exhibits on a ring of plinths; the camera stays inside the ring |
| `long-table` | one very long table (40 m) with objects laid flat on it; the camera flies low along it |
| `stacked-floors` | a mezzanine/atrium: the camera cranes up through floors (y), one era per floor |

### camera (soft): the grammar of movement (`KEYS`)

| Option | Recipe |
|---|---|
| `dolly-cuts` | slow dollies within an idea, hard cuts between ideas (**The Fake Sphere**) |
| `continuous-oner` | no `cut=true` at all: one unbroken path; whooshes come from `SFX_EXTRA` on turns |
| `orbit-turntable` | for each exhibit, the camera orbits its plinth 30–60°: `pos = look + R·[sin θ, h, cos θ]`, with θ eased over the beat |
| `crane-top-down` | starts each beat top-down (pos.y high, looking straight down), then booms down to the plaque |
| `side-track` | the camera travels sideways (x) past exhibits in profile, like a tracking shot down a shop window |
| `push-in-reveal` | each beat starts in darkness on an extreme close-up of a detail and pulls back to reveal the object |

Keep `k()`'s pull-back for every grammar except the extreme close-up starts of `push-in-reveal`. Pass `pos` already final there, using a key helper without the multiplier.

### hook (hard): the first 3 seconds

| Option | What we see |
|---|---|
| `twin-objects` | two identical objects, one marked (**The Fake Sphere**) |
| `document-reveal` | open on the source document, flat-on, with the claim boxed as it's spoken |
| `counter-rolls` | split-flap / odometer digits roll to the shocking number |
| `object-breaks` | the hero object cracks, shatters, melts or tips over on the hook word |
| `dark-to-light` | black hall; one spot clicks on over the hero on the key word |
| `portrait-close` | open on the face of the person at the centre of the story, then pull back to their exhibit |
| `wrong-label` | a plaque is visibly corrected (a word struck through and replaced) |

### hud (soft): what the top ruler measures (`HUD` + `HUD_SCALE` in `overlay.js`)

| Option | `HUD_SCALE` |
|---|---|
| `year-ruler` | `{min:1895,max:2035,from:1900,to:2030,step:10,bigStep:50}` (**The Fake Sphere**) |
| `counter` | money or units, e.g. `{min:0,max:5e9,from:0,to:5e9,step:5e8,bigStep:1e9,fmt:v=>'$'+v/1e9+'B'}` |
| `countdown` | days or hours to a deadline, running down |
| `percent-gauge` | 0–100% (a share, a probability, a vote) |
| `coordinates` | the title is a place and the sub-line its coordinates; `mode:'none'` hides the ruler |
| `none` | no HUD; plaques carry the dates (pick only if the story has no axis) |

### doc_staging (soft): how sources are shown

| Option | Look |
|---|---|
| `wall-flat-on` | a page on a wall plane, camera level, oval light pool (**The Fake Sphere**) |
| `lectern-tilted` | a page on a slanted lectern; the camera tilts down to flat-on |
| `light-table` | pages lying on a backlit table, shot top-down |
| `vitrine` | a page inside a glass case, with the reflection of the case on the glass |
| `projector` | a page projected on a wall, with a beam visible in the haze |
| `clipboard-held` | a page on a clipboard leaning on the exhibit it explains |

### hero and closer (hard)

- **hero**: the one object the story returns to. It must be new for every film.
- **closer**: the last image before the end card. Options include:
  - the magnifier on the hero (**The Fake Sphere**);
  - lights out on an empty plinth;
  - the camera rising to show the whole hall;
  - the hero placed in a case and labelled;
  - a door closing;
  - a plaque re-lettered to "?".

### props (≤ 20% overlap) and recap (no repeats)

Choose exhibits from **this topic's** physical world: what the people in the story would touch. The builders in `exhibits.md` are techniques, not a prop list. A portrait stand may recur when the story has people, but it counts towards the overlap.

## Things that stay the same on purpose

These identify the series and are not variation axes:
- Montserrat Black caps captions with the accent current word;
- the outline keyword box with round handles;
- the leader-line labels;
- the timeline position;
- the end card layout with @therollupco and the footer;
- the Earshot sound palette and −14 LUFS;
- the exposure range (0.6–0.65);
- the camera pull-back.

## Pixel-gate calibration (2026-12-08)

`visual_similarity.py` samples 24 frames per film, leaving out the shared end card. Two measures:
- **Palette**: HSV histogram distance.
- **Layout**: the share of frames whose *structure* matches an earlier film. Structure means the edge map of blurred luminance in the 3D-stage band only, so the shared HUD and caption bands never count. It is z-normalised, so a new colour or wall texture doesn't hide a copied scene.

| Pair | Palette | Layout (best-match median) | Verdict |
|---|---|---|---|
| The Fake Sphere v4 vs itself | 0.00 | 100% | too similar (sanity) |
| The Fake Sphere v4 re-coloured to `archive-crimson` (a pure reskin) | 0.79 | **100% (0.97)** | **too similar**, correctly caught |
| The Fake Sphere v4 vs The Crack v3 (another format) | 0.92 | 0% (0.20) | distinct |
| The Fake Sphere v4 vs Nvidia Secret Clause v7 | 0.85 | 0% (0.30) | distinct |

The reskin row is why the theme alone never makes a film "new": the palette changed completely, but the rooms and camera did not, and the layout measure catches that. The first version of this gate (dHash) let the same reskin through with layout 0%. It was replaced the same day.
