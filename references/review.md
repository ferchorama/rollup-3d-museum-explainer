# Review: how to know the film is right before the user sees it

Passing `check` doesn't show how the film looks. The approved film went through 4 user versions, and every
note below would have been caught by looking harder at the frames. Do all four layers.

## 1. Snapshots at every beat (during the build)

Run this after each edit to plan, world or overlay:
```bash
hyperframes snapshot --at <every T you touched, +0.5 s> --no-end --browser-gpu --timeout 120000 -o "<film>/6 checks/snap-<what>"
```
Use an **absolute** `-o` path (a relative one landed in the wrong folder once). Open `contact-sheet.jpg` and the PNGs and check:
- Is the frame black? That's a JS error: run `check --json` and look for duplicate `const` declarations.
- Can you name the object in 1 second? Is the plaque legible at phone size?
- Is anything between the camera and the subject being named?
- Are the portraits or photos overexposed?
- Are the floor and its reflection in frame? Is the scene too dark, a "black void"?
- Does the caption sit on the dark band, clear of plaques?
- Are labels inside the safe area, never on top of the caption?

## 2. `hyperframes check --json` before every render

Errors must be 0. Act on `outside_safe_zone` and `line_unread` for **labels and the HUD**. Ignore `canvas_content_at_edge` and the audio `clip_media_fit`.

**The baseline (the approved v4 template, re-checked 2026-12-08):** 0 errors and 23 warnings. This is what "good" looks like, so don't chase these:
- 9 `outside_safe_zone` on caption groups (the platforms' bottom edge) and on two long right-side label sub-lines. Two of the label ones could be nudged left (`dx`).
- 11 `line_unread`. These are mostly 1–2-word caption groups that follow fast speech (0.2–0.3 s). That's karaoke pacing, so don't stretch it. Two labels ("no creases allowed", "author: an unnamed model") are about 0.2 s short.
- 1 `text_below_floor` (the HUD ruler's 22 px year ticks).
- `clip_media_fit` and `canvas_content_at_edge`.

On a new film, compare against this baseline: new *label* or *HUD* warnings are real, while caption-pace ones usually aren't.

A bare clone of the repo has no voice or film images (they are git-ignored), so `check` there reports `audio_src_not_found` and image 404s, and the 3D shows labelled placeholder cards. Once `new_project.py` and the film's own `assets/img` are in place, these disappear.

## 3. Objective QC on the final

`scripts/qc.sh "<final>" "<reference.mp4>" "<film>/6 checks"`. Targets:

| Probe | Target |
|---|---|
| duration | TOTAL ± 0.1 s |
| integrated loudness / true peak | −14 ± 0.5 LUFS / ≤ −1.5 dBTP |
| black frames | none mid-film |
| freeze > 1.5 s | none |
| silence > 0.5 s | only inside break-tag pauses and over the end card |
| mean luma | within about 10 of the reference (the reference is dim; ours was 1–3 points darker when approved) |
| real-sfx critique | sync, pacing, hierarchy, speech, headroom ≥ 8; variety is reported but not blocking |

## 4. Fresh-eyes judge + mute test (cstack method)

Spawn one general-purpose agent. Give it **only** the side-by-side strip from qc.sh, the contact sheets, and the
path of the reference frames. Never give it your own opinion. Prompt:

> You are judging a vertical 3D explainer against a reference reel. Files: <strip.jpg>, <contact sheets>.
> The reference style: dim museum hall, glossy floor, small matte exhibits with plaques, documents flat-on with
> one phrase boxed in a single accent colour, HUD on top on top, leader-line labels, 1–3 word captions.
> Score 1–10 with one line of evidence each: (a) style match to the reference, (b) caption legibility,
> (c) how concrete and recognisable each object is (name any you cannot identify), (d) mute test: write the story
> you can follow from the pictures alone, (e) visible defects (clipping, overexposure, occlusion, text collisions,
> black or empty frames). List the top 3 differences from the reference, most important first. Be harsh.

Fix anything scored below 7 and anything it couldn't identify. Report the scores to the user honestly, including the low ones.

## 5. Feedback history (do not repeat)

| Version | User note | Rule now |
|---|---|---|
| v1 | "Looks nothing like the reference" | Museum hall, glossy floor, wide low camera, small matte exhibits, docs flat-on |
| v1 | "Captions barely visible, highlight ugly" | Dark band, thick stroke, an outline box with 2 round handles |
| v1 | "Make the 3D elements more understandable, not abstract" | Concrete everyday objects with plaques |
| v1 | "Use the tools of the original author" | HyperFrames + three + Lemo + Earshot + real-sfx (toolchain.md) |
| v2 | "The lamp looks bad" | Props must read as the real thing; the lathe winding gotcha |
| v2 | "Use the ending screen from The Crack" | The Crack EndCard layout, restyled to theme |
| v2 | "Captions too simple" | Montserrat Black, all caps, contrasting colours |
| v3 | "Yellow highlight goes against the colour theme" | Current word `#7FB0FF`, on theme |
| v3 | "Light over the pictures overexposes them" | Photo lights about 11 |
| v3 | "Something in the foreground covers Perelman" | Nothing between the camera and the named subject; props rise in on cue |
| v4 | "Came out really good" | This is the baseline |
| skill | "No 2 different topics … similar videos" | Variation system: theme presets, axis menus, registry, 3 gates (`variation.md`) |

## 6. Delivery

- Final name: `vertical/<date>/<date> - <Title> - FINAL vN - Robbie.mp4` at the date root, next to the project folder.
- Never delete or overwrite earlier versions; a new version is `vN+1`. Don't restore versions the user removed.
- Put `Photo credits for post description.txt` in the project folder whenever outside photos are used.
- Tell the user: the path, the duration, the loudness, and what changed since the last version. Point out any honest weak spots (e.g. low SFX variety).
