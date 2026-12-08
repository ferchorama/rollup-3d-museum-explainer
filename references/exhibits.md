# Exhibits: turning a topic into a museum, and editing the template

The user's sharpest note on v1 was: *"Make the 3D elements more understandable, not that abstract."* Every idea in
the script becomes a **real object a viewer could name in one glance**, on a plinth with a plaque that says the claim
in words. When in doubt, choose something you could buy or find in a museum.

## Contents
1. From sentence to exhibit
2. Catalogue of builders in `world.js`
3. Staging rules
4. Editing the three files for a new topic
5. Documents and photos
6. Gotchas

---

## 1. From sentence to exhibit

Work through the script one beat at a time, where a beat is roughly one sentence. Fill in this table in
`1 script and facts/beat-sheet.md` before you touch code:

| t (word) | Spoken | Concept | Concrete object | Plaque (2–3 lines) | Label (leader line) | HUD | Camera | Sound |
|---|---|---|---|---|---|---|---|---|

How the approved film's ideas became objects:

| Abstract idea | Object used |
|---|---|
| "a shape that shouldn't exist" | two identical clay balls, one with a hairline accent-colour crease. Plaques: SPHERE / FAKE? |
| a historical question | the scanned original page, flat-on, with the phrase boxed |
| "stretch it without tearing" | a terracotta blob morphing into a ball |
| solved in dimension N by person X in year Y | a framed portrait on a stand + plaque (N DIMENSIONS · SOLVED Y · NAME) |
| a prize that was declined | a lectern card with split-flap digits ($1,000,000) and a DECLINED stamp |
| an open case | a glass case with a crumpled ball and an accent-colour polishing ring |
| "six papers posted" | six real first pages on six music stands |
| "author: an unnamed model" | the lead paper flat-on, with the author line boxed |
| "infinitely many" | a hero ball, then an instanced shelf of 70 balls disappearing into fog |
| maths from knot theory / physics | a rope trefoil knot; a horseshoe magnet with field lines |
| machine-checked proof | a laptop whose screen texture shows Lean code ending in "no goals" |
| "177-page proof under review" | a desk with a paper stack, an architect's lamp, and a cover sheet |
| a rival lab that didn't publish | a covered case (cloth) with a NOT POSTED plaque |
| "who checks it now?" | a magnifying glass sweeping over the hero ball |

**Patterns that transfer to any topic:**
- **A number** becomes a physical counter: split-flap digits, a stack of N items, an instanced row of N objects.
- **A person** becomes a portrait on a stand, with name and year on the plaque. Use a real photo (`4 assets/img`) and keep its light subtle.
- **A source** becomes the real document, flat-on, with the exact phrase boxed (`doc_texture.py pdf`).
- **Code or a model output** becomes a laptop or terminal screen texture (`doc_texture.py card --dark`).
- **A claim versus a fact** becomes two objects side by side, one marked (a crease, a stamp, a cloth).
- **A process** becomes an object that changes on camera (morph, polish, draw-on tube, stamp).
- **A company** becomes the object it shipped (a paper, a laptop, a box), never a logo floating in space.

## 2. Catalogue of builders in `world.js`

| Builder | Signature | Makes |
|---|---|---|
| `canvasTex(w,h,draw)` | draw(g,w,h) | A CanvasTexture you can redraw per frame (`tex.userData.draw`); used for screens and split-flaps |
| `plaqueTex(lines,w,h,dark)` / `plaque(lines,pw,ph,opts)` | lines = `[[text,size,weight,color?],…]` | Museum plaque card / mesh |
| `mat.*` | taupe, clay, terracotta, bone, dark, frame, wood, rope, metal, magnet, glass, glow, white, cloth | Shared materials (plinth/clay/bone follow `theme.js`). Use `ACC` for accent text on plaques. Topic-specific materials are fine; a second accent hue is not |
| `plinth(x,z,label,w,h)` | label = plaque lines | Taupe box + cap + plaque on the front face at h × 0.5 |
| `drawableTube(curve,segs,r,mat)` + `setDraw(mesh,f)` | f 0..1 | A tube that draws on (creases, field lines, rope) |
| `CreaseCurve` | – | A seam curve on a sphere (use `creasePoint(u)` in `plan.js` to anchor labels on it) |
| `ball(r,crease,mat)` | – | A clay sphere, optionally with an accent crease (`mat.glow`) |
| `panelWall(w,h,x,z,ry)` | – | Dark panelled museum wall |
| `framedImage(tex,w,h,border)` | – | Picture in a frame |
| `portraitStand(x,z,tex,lines)` | – | Easel stand + framed photo + plaque |
| `floor(scene)` | – | `Reflector` mirror + a 0.62-opacity dark overlay, which gives the glossy museum floor |
| `spot(scene,pos,target,intensity,angle,shadow)` | – | A SpotLight with its target; animate `.intensity` per frame for light-ups |

Inline props in `buildWorld` to copy from: the prize lectern (split-flap + stamp), the glass case + ring, the music
stands, the desk (stack, lamp, cover sheet), the instanced shelf, the trefoil knot, the magnet + field, the laptop, the
covered case, and the magnifying glass. **Wrap each new prop in `{ … }`** (see Gotchas).

## 3. Staging rules (from user feedback)

1. **Nothing between the camera and the subject being named.** If a prop shares the bay, hide it until its word, then raise it in (`visible = pr > 0`, `y = (pr-1)*1.25`).
2. **Light images subtly.** Spot about 11 on portraits and photos, because the user found 40 "overexposed". Ramp the light on with `smooth(ramp(t, T.x-0.3, T.x+0.2))` plus a switch click.
3. **Small objects, wide shots.** Objects are about 0.4 m on 1 m plinths; the camera pulls back (`k()`), and the floor and its reflection stay in frame.
4. **Documents flat-on, filling the frame.** The camera is level with the page centre (doc key: pos.x==look.x, pos.y==look.y).
5. **One idea per shot.** At most 2 labels on screen; the plaque says the claim, and the label adds the detail.
6. **Props must read as the real thing.** A lamp has a shade, arm, springs and a base. If an object reads wrong in a snapshot, rebuild it, don't just relight it. The user flagged the first lamp.
7. **Plaques sit below the caption band.** Keep plaque text out of y 1150–1670 on screen, or the caption sits on a bright card.
8. **Move in −z through bays**, and go to the side gallery (+x) for documents. Cut on new ideas; dolly within an idea.

## 4. Editing the three files for a new topic

Work in this order, and run `hyperframes check` + `snapshot` after each step.

**`assets/js/plan.js`** (the score):
1. `P`: one position per exhibit. Keep the about 2.6 m bay spacing down −z.
2. `T`: one entry per beat, `at('word', afterSeconds)`. Use the second argument whenever a word repeats ("It", "The", "one"). `at` throws on a missing word, which is good: fix the spelling to match `words.js`.
3. `KEYS`: the camera path, using `k(t, pos, look, cut)`. Write the close framing; `k()` widens it.
4. `SFX_EXTRA`: the physical sound moments.
5. Keep `TOTAL = END_AT + 2.9`. Then set `data-duration` in `index.html` (root, canvas, audio) to the printed TOTAL.

**`assets/js/world.js`** (the museum):
1. Delete or replace the Fake-Sphere exhibits inside `buildWorld`. Keep the hall, floor, lights, fog, post, and the `renderAt` skeleton.
2. Add exhibits with the builders, store them on `E.*`, and animate them inside `renderAt(t)` as pure functions of `t`.
3. Animate light intensities per frame (`E.lX.intensity = 11 * smooth(ramp(...))`).

**`assets/js/overlay.js`** (the 2D layer):
1. `HUD`: the dates the VO mentions, in order of `t`.
2. `LABELS`: anchors and text (`dx/dy` push the label off its anchor; the label is clamped to the safe area).
3. `KEY`: the caption keywords, written as `norm()` forms (lowercase, alphanumerics only, e.g. `177page`).
4. End card `RECAP`: three payoff numbers from this film (value, caption, colour).

**`index.html`**: update `IMGS` to the texture names in `assets/img/`, the `<title>`, and the `buildReady` key.

## 5. Documents and photos

- Use real sources only: the paper's PDF, an archive scan, a press release, a court filing. Save the originals in `4 assets/docs/`.
- `python scripts/doc_texture.py pdf "4 assets/docs/x.pdf" "5 build/hyperframes/assets/img/v_x.jpg" --page 0 --hl "exact phrase" --vig 1320,990,0.06,0.62,0.6`
  - `--page` is 0-based; `--frac`/`--top` crop to the region that holds the phrase.
  - `--hl-end` gives the last words of the phrase when the search breaks on accents.
- Portraits: public-domain or Wikimedia images, cropped to 4:5 and saved as JPEG at about 1000 px. Credits go in `Photo credits for post description.txt`, never on screen.
- A paper on a stand: the first-page raster at about 900 px wide (`paperN.jpg`).

## 6. Gotchas

- **One big scope.** Two `const` declarations with the same name in `buildWorld` (it happened with `prof`, `rim` and `head`) throw at module load. The result is a fully black render with no HUD. Wrap every prop in `{ }`.
- **LatheGeometry winds inward.** The BackSide of a lathe is its outside. For a lamp shade, use outer `side: BackSide` and inner `FrontSide`, and close the dome profile, or you get a cream disc.
- **Orientation of openings.** A lamp or case opening must face away from the camera, or you see inside it.
- **Morphs** must be quantised and cached (`Math.round(f*120)/120`) so seeking is deterministic.
- **Instanced meshes** need `instanceMatrix.needsUpdate = true` after per-frame changes.
- **Fonts in canvas textures**: `document.fonts.load` has to happen **before** `buildWorld`, or plaques render in a fallback font. `index.html` already does this.
