# Style bible: every number of the approved look

The colour, venue and light values below are the `museum-night` preset, which belongs to *The Fake Sphere* and is now **taken**. Every other film uses a different preset from `theme.js` (see `variation.md`); the sizes, timings, caption, label, HUD and end-card specs apply to all. These values come from *The Fake Sphere* FINAL v4, which the user approved ("came out really good"). Change one
only on purpose, and write down why in the film's `6 checks/notes.md`.

## The look in one paragraph

The film is shot in a dim museum hall at night. The air is grey and hazy, not a black void. Dark panelled walls stand on a glossy floor that reflects every exhibit. A low, wide camera dollies slowly between small matte objects on plinths. Each object carries a readable plaque, and each one is lit by its own soft spot.

Sources (papers, letters, code) are shot **flat-on**, filling the frame under an oval pool of light, with one phrase boxed in blue. A year HUD sits at the top. Thin leader lines tie 3D objects to short labels. Captions come 1–3 words at a time, low in the frame. The only accent colour is one cold blue.

## Colour (preset `museum-night`; other presets: `theme.js`)

| Role | Value |
|---|---|
| Accent (caption keyword box, HUD playhead, plaque highlight lines, end-card rules, glow rings) | `#2f7dff` |
| Leader lines + anchor dots | **white** `#fff`, 2.5 px, round caps (blue stays reserved for emphasis) |
| Caption: current word | `#7FB0FF`, a light accent blue. Yellow was **rejected** as off-theme |
| Caption: other words | `#ffffff`, with an 11 px `#07080b` stroke and `paint-order: stroke fill` |
| HUD sub-line, label sub-line | `#a3aab5` / `#c3c9d2` |
| Background / fog | `0x15171b` / `FogExp2(0x1a1c20, 0.06)` |
| Page background | `#060708` |
| Plinths | taupe `0x8c847b`, roughness 0.85 |
| Clay exhibits | `mat.clay` `0xb9ab9a`, roughness 0.7; bone `0xd9d3c8` |
| Secondary materials | terracotta, bone, rope, dark-green lamp enamel `0x1f3a2e` |
| Plaque | bone card `#d6d0c5`, border `#b5ada1`, text `#1c1d20` (Inter), third line `#3b3d42`; `dark:true` variant `#16181c` |

Use no other hue in graphics. A topic colour, if one is ever needed, goes on a physical object (for example a red cloth), never on UI.

## Renderer and light

| Setting | Value | Why |
|---|---|---|
| Tone mapping | ACES Filmic, **exposure 0.6** | Above about 0.7 the plaques and pages blow out |
| Hemisphere | `0xc9ced8` / `0x2a2b2f`, 1.6 | Lifts the hall out of black. The fresh judge called v1 a "black void" |
| Ambient | `0xffffff`, 0.35 | |
| Exhibit spot (`spot()`) | 22–55 for general exhibits; **about 11 for portraits and photos**; 12 for room fill | The user found portrait lights at 40 "overexposed". Images are emissive-like and need less light |
| Spot cone | angle 0.35–0.6, penumbra about 0.85, light from about y 3.3 above and in front | Gives the "light pool" on the floor |
| Shadows | on the key spot of each exhibit only | Too many shadow maps slow the render |
| Ceiling slits / strip lights | **off** | Read as debris at 1080 px wide |

## Post (Lemo `post.js`)

| Setting | Value |
|---|---|
| `bloom.strength / threshold / radius` | 0.22 / 0.95 / 0.4 |
| `vig.amt / contrast` | 0.55 / 0.15 |
| `dof.focus` | the distance from the camera to its look-at point, every frame |
| `dof.aper / maxCoc` | 2.2 / 9 |
| End fade | `vig.fade` goes to 0.18 over `T.end-0.2 … T.end+0.5` |

## Camera

- FOV 50, 1080×1920, 30 fps.
- **Pull-back:** every key passes through `k()` in `plan.js`.
  - Object shots: ×1.6 in xz, ×1.25 in y.
  - Doc shots (pos.x == look.x and pos.y == look.y): ×1.24, so the page still fills the frame.
  - Write keys "as if close". The helper widens them. This is what keeps the floor and its reflections in frame, the single most important part of the reference look.
- Camera height is about 1.3–1.6 for exhibits at plinth height 1.0. Always look slightly **down**.
- Moves are slow dollies with `inOut` easing between keys. Hard cuts (`cut=true`) happen only on a new idea, and each one gets a whoosh automatically.
- Hold each shot at least 1.5 s. Doc shots hold for the whole phrase that reads them.
- **Never put a prop between the camera and the subject being named.** If two exhibits share a bay, the later one rises in on its cue word (`pr = smooth(ramp(t, T.who-0.15, T.who+0.45))`, position y = (pr−1)·1.25).

## Geometry scale

| Thing | Size |
|---|---|
| Plinth | height `PH=1.0`, width 0.36–0.5 |
| Hero object | radius `R=0.2` on the plinth (`SY = PH+R`) |
| Plaque | 0.36 × 0.12 on the plinth face at h × 0.5, 2–3 lines. Line 1 is the claim in caps (800 weight), line 2 the detail, line 3 a name in grey |
| Gallery wall | 12.6 wide, panelled, at x 8.7 for the side gallery |
| Doc plane | 1.32 × 0.99, `MeshBasicMaterial({toneMapped:false})`, texture with the light pool baked in |
| Spacing | about 2.6 m between bays down −z; a side gallery at +x for documents |

## HUD (top)

| Element | Value |
|---|---|
| Position | top 300 px (safe zone), centred |
| Year | Inter 700, 60 px, with a text shadow |
| Sub-line | Inter 500, 27 px, `#a3aab5` |
| Ruler | an SVG at y 412: years 1895–2035 mapped to x 190–890, ticks with big-year labels in 22 px, a blue playhead that glides (eased) between HUD entries |
| Top gradient | `rgba(5,6,8,.75)` to 0 over 520 px |
| Entries | `{t, y, label, sub}`. Change them on each new date the VO mentions, and return to the present at the end |

## Leader-line labels

- `LABELS = [{a, b, p:[x,y,z], text, sub?, dx, dy, big?}]`. The anchor is a 3D point, projected every frame.
- The line runs from the anchor dot (a white ring r 7 with a white centre r 2.5) to the label and **into the label's underline**: one continuous white stroke. Dot 0–0.12 s, leader 0.04–0.2 s, underline 0.16–0.36 s, text fades 0.14–0.32 s, fade-out over the last 0.25 s.
- Title sits above the line, sub-line below it. Text shadow `0 2px 12px rgba(0,0,0,.9)`.
- Text: Inter 700 36 px (64 px if `big`), sub-line Inter 500 28 px `#c3c9d2`.
- The label box is clamped to x 120–900 and y 560–1250.
- On-screen time is at least 0.5 s + 0.3 s per word (`hyperframes check` enforces it). Start labels **before** their word rather than cutting them short.
- Allow at most 2 labels at once.

## Captions

| Spec | Value |
|---|---|
| Font | **Montserrat Black 900, uppercase**, 60 px, letter-spacing 0.005em |
| Position | top 1345 px, centred, nowrap |
| Grouping | 1–3 words and ≤ 14 characters. Break on punctuation, on a gap over 0.28 s, and on a new paragraph |
| Upcoming words | opacity 0.35 + 7 px blur |
| Spoken words | white |
| Current word | `#7FB0FF` |
| Keyword box | a word in the `KEY` set: outline-only `#2f7dff` box, 3 px, padded 14 px side / 3 px top, with **two round handles** (r 9, fill `#0b0d12`, blue stroke) top-left and bottom-right, drawn on as the word starts. Never a filled box or square handles |
| Band | a gradient behind the captions, 1150–1670 px, at alpha 0.72/0.78. The words must never sit on a bright plaque |
| End | captions and HUD fade at `END_FROM = lastWord.e + 0.4` |

## End card (a port of The Crack v3 `EndCard.tsx`)

- Timing: frame-based at 30 fps from `END_FROM`. A scrim fades in and a slow grid drifts.
- Blue rules wipe in at y 560 and 1258.
- "END OF PAGE" in small caps, then **@therollupco** at 132 px, with a breathing glow.
- **RECAP** row at y 880: three payoff numbers from the film, each with a value (84 px) and a caption (30 px, `#9aa3b2`). Colours: blue `#2f7dff`, white, and `#8fb6ff`.
- Footer "THE ROLLUP · MARKETS DESK" at y 1130, held for at least 2 s.
- `TOTAL = END_AT + 2.9`. A closing card under 2 s fails `check`.

## Sound feel

- Earshot role-named cues only, placed by real-sfx; the voice is always on top.
- The automatic events: a soft whoosh 0.18 s before each cut, a light tick when each label lands, and a big whoosh into the end card.
- One motivated sound per physical event (a stamp, a page, a cloth, a light switch, a chime on "checked").
- A quiet room-tone bed underneath.
- No music.
- Delivery at −14 LUFS integrated, ≤ −1.5 dBTP.
