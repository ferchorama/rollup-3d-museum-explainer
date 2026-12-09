---
name: rollup-3d-museum-explainer
description: Builds a 60-90 s vertical (1080x1920) 3D explainer in the approved "museum" style of The Rollup's "The Fake Sphere" (2026-12-08), modelled on connordavis.ai's Riemann reel. The look is a dim hazy hall with a glossy floor, small matte exhibits on plinths with readable plaques, real source documents shot flat-on with one phrase boxed in blue, a year HUD, leader-line labels, Montserrat caps captions and The Rollup end card. The skill covers topic research from primary sources, the script with break tags, forced alignment of the user's voice-over, the HyperFrames + three.js + Lemo-Opuscar build from a working template, Earshot + real-sfx sound, -14 LUFS delivery and a review loop. Every film is forced to look different from all earlier ones: venue/palette presets, a route, camera, hook and HUD menu, a registry of past films, and fingerprint and pixel gates. Use it whenever the user asks for a 3D explainer, an explainer like the Riemann/connordavis reel, "the Fake Sphere style", a museum-style 3D short, or "make another one like The Fake Sphere" on any topic, even if they don't name the style.
---

# The Rollup: 3D museum explainer (vertical, 60–90 s)

The approved build is the 2026-12-08 *The Fake Sphere* project, and its final is FINAL v4. The user's verdict on it: "came out really good". This skill turns that film into a repeatable pipeline that keeps the **grammar**:
- concrete exhibits with plaques;
- sources flat-on with one phrase boxed;
- the timeline HUD;
- leader-line labels;
- Montserrat captions;
- the Rollup end card.

**No two films may look alike** (the user's rule, 2026-12-08). Each new topic gets its own venue and palette, route through space, camera grammar, hook, HUD mode, document staging, hero, closing image and exhibits. `references/variation.md` has the menus. Three gates enforce this, and a film can't render or ship until it passes them.

This format opts out of the older vertical-shorts rules (memory: new-format-rules-opt-in). The user-level rules still apply:
- date folders;
- never delete or restore versions;
- no telemetry to vendors;
- treat user info as private;
- no commit attribution.

## Where your files go

Never inside this skill's folder. Pick the project folder in this order:
1. **A folder the user names** for this job: use it.
2. **Otherwise `vertical_root`** in `~/.rollup-local.json`, the one per-machine settings file every Rollup
   skill reads (also `ROLLUP_VERTICAL_ROOT` as an environment variable).
3. **Still unknown:** ask the user once where vertical films should live, then save the answer so no
   later session asks again:
   `python -c "import json,os,sys;p=os.path.expanduser('~/.rollup-local.json');d=json.load(open(p)) if os.path.exists(p) else {};d['vertical_root']=sys.argv[1];json.dump(d,open(p,'w'),indent=2)" "<their folder>"`

Inside it `new_project.py` creates `<vertical root>/<date>/<Title>/` with the numbered folders
(`1 …` to `6 checks`); finals go at the date root as `<date> - <Title> - FINAL vN - <Narrator>.mp4`,
and a new cut is always a new, higher `vN`.
Venvs, model caches and toolchains go in the project folder too, never in the skill or the user profile.
Say the folder you used in your reply.

## What's in the skill

| Path | What it is |
|---|---|
| `template/hyperframes/` | The full working HyperFrames project from *The Fake Sphere*: vendored three r180, GSAP, Lemo `post.js`, fonts, and the plan, world and overlay JS. Copy it, don't rewrite it |
| `template/example-vo.txt`, `example-spoken.json` | The approved script with break tags, and the digit-to-speech map |
| `assets/sfx-library/` | 22 role-named Earshot WAVs (whoosh, click, hit, chime, paper, foley, ambience) |
| `scripts/new_project.py` | Creates the date-folder project and copies the template and voice |
| `scripts/words.py`, `words_to_js.py` | Forced alignment (MMS_FA + whisper cross-check), written out as `assets/js/words.js` |
| `scripts/doc_texture.py` | Real PDF page, code card or photo turned into a flat-on texture with an accent-coloured highlight (`--accent`) and a baked light pool |
| `scripts/sfx_events.mjs` | Sound events taken from the film's own cuts, labels and `SFX_EXTRA` |
| `scripts/finish.sh` | real-sfx place/bed/mix/critique, then two-pass loudnorm (video copied), then QC |
| `scripts/variation_check.py` | Gates 1–2: the film's fingerprint (`variation.json`) and build against `registry/films.json`; `--register` after delivery; `--list` shows what's taken |
| `scripts/visual_similarity.py` | Gate 3: palette + layout (dHash) distance from every registered final |
| `registry/films.json` | Every film made with this skill and its axes. **Never edit an entry by hand except to add `final`/`strings`** |
| `template/hyperframes/assets/js/theme.js` | 6 venue/palette presets (`THEME_KEY`); the world, captions, labels, HUD and end card all follow it |
| `scripts/qc.sh` | Duration, loudness, black, freeze, silence, luma, and a side-by-side strip against the reference |
| `references/toolchain.md` | **Every tool: what it is, why it was chosen over the alternatives, exact commands and flags, pitfalls** |
| `references/variation.md` | **The anti-repetition system**: the axes, menus, fingerprint format, gates, calibration |
| `references/style-bible.md` | Every number of the look (colours, exposure, lights, camera, HUD, labels, captions, end card) |
| `references/exhibits.md` | Idea-to-object recipes, the builder catalogue, staging rules, how to edit plan, world and overlay |
| `references/script-and-research.md` | Topic choice, primary-source research, the facts table, script spec, VO handoff |
| `references/review.md` | Snapshots, check, QC targets, fresh-judge prompt, mute test, user feedback history |

## Tools at a glance

Read `references/toolchain.md` before the first build of a session.

| Stage | Tool | One-line why |
|---|---|---|
| Orchestration | Claude Code | The author's workflow: the film is code |
| Render | HyperFrames 0.10.23 | The author's renderer. Deterministic seek; `check` catches safe-zone and readability problems |
| 3D | three.js r180 (vendored) | Reflector floor, lathe props, instancing, shadows |
| Look | Lemo-Opuscar `post.js` | DOF + bloom + vignette closest to the reference (MIT) |
| Clock | GSAP (local) | HyperFrames' seekable timeline contract |
| Timing | torchaudio MMS_FA + faster-whisper | Aligns to the known script, so no invented words |
| Documents | PyMuPDF + Pillow | The real source, the real phrase boxed |
| SFX | Earshot → real-sfx | Offline, licence-clean sounds, placed on exact frames and ducked under the voice |
| Master / QC | ffmpeg | loudnorm −14 LUFS, video stream copied; black/freeze/silence/luma |
| Review | cstack method, Claude Video Vision analyzers | Fresh-eyes judge + mute test; local probes |
| Not used | ElevenLabs (the user records the VO themselves), Higgsfield, Adobe Podcast, cloud vision backends, cstack sfx files | User's exclusions, privacy, or unverified rights |

## Workflow

### 0. Environment, every shell
```bash
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1 HYPERFRAMES_NO_AUTO_INSTALL=1 HYPERFRAMES_SKIP_SKILLS=1 PYTHONUTF8=1
SK="path/to/rollup-3d-museum-explainer"
```
**Setup on any computer.** From the folder you work in, run `setup.ps1` (Windows) or `bash setup.sh`
(macOS, Linux, Git Bash); add `-Gpu` / `--gpu` for torch (`words.py`). It builds `.venv` there from
`requirements.txt`, clones real-sfx (github.com/Clipwing/skills, pinned) into `~/.rollup/tools`, records
it in `~/.rollup-local.json`, and runs `scripts/doctor.py`. HyperFrames runs through `npx` at the version
pinned in `template/hyperframes/package.json`.

Machine-local paths never go into git. Put them in `~/.rollup-local.json` (one file for every rollup
skill) or `$SK/.rollup-local.json` (ignored), or set the environment variable:
```json
{ "vertical_root": "path/to/vertical",   // or ROLLUP_VERTICAL_ROOT; new_project.py --root overrides
  "realsfx": "path/to/real-sfx" }         // or REALSFX; the real-sfx skill folder finish.sh drives
```
Delivered finals are listed in `registry/finals.local.json` (`{"<title>": "<final.mp4>"}`), also ignored.

### 1. Topic, research, script (no voice yet)

Follow `references/script-and-research.md`. Deliver the following, then stop and wait for the user's voice file:
- the script with `<break>` tags, 60–90 s, a hook of ≤ 8 words;
- `facts.md`, sourced from primary material;
- a beat-sheet of planned exhibits.

If the user supplies a voice and script directly, start at step 2.

### 1b. Choose this film's variation (gate 1)

Run `python -I "$SK/scripts/variation_check.py" --list` to see what's taken. Pick a theme, route, camera, hook, HUD, document staging, hero and closer that fit **this topic** (`references/variation.md`). Write them, with the props and recap, to `1 script and facts/variation.json`.

Run `variation_check.py "<film>"` once the folder exists (step 2), and don't build until it prints OK. Show the user the choices with the beat sheet.

### 2. Project + alignment
```bash
python -I "$SK/scripts/new_project.py" "<Title>" "<path/to/voice.mp3>"     # prints the film folder
F="<vertical root>/<date>/<Title>"; HF="$F/5 build/hyperframes"
# put the exact sent script in "$F/2 voice/script.txt" and digit tokens in "$F/2 voice/spoken.json"
python "$SK/scripts/words.py" "$F/2 voice/vo.mp3" "$F/2 voice/script.txt" "$F/2 voice/words.json" "$F/2 voice/spoken.json"
python -I "$SK/scripts/words_to_js.py" "$F/2 voice/words.json" "$HF/assets/js/words.js"
```
Use whatever voice file name `new_project.py` reports in `2 voice/`.

### 3. Assets

Collect the real documents and photos into `4 assets/`. Turn each document into a texture in `$HF/assets/img/` with `doc_texture.py` (see `exhibits.md` §5). Record photo credits in `Photo credits for post description.txt`.

### 4. Build the museum

Fill in the beat sheet first. Then edit, in order:
1. `plan.js`: `P`, `T`, `KEYS`, `SFX_EXTRA`.
2. `world.js`: the exhibits.
3. `overlay.js`: `HUD`, `LABELS`, `KEY`, the end-card `RECAP`.
4. `index.html`: `IMGS`, title, and `data-duration` = TOTAL in 3 places.
5. `theme.js`: set `THEME_KEY` to the declared theme. Bake documents with `doc_texture.py --accent <accent>`.

Replace **every** exhibit from the template: route, camera keys, props, plaques and labels. The template is a working example, not a layout to keep. Before rendering, run gate 2: `python -I "$SK/scripts/variation_check.py" "$F"` must print OK. It fails if the theme doesn't match or earlier films' plaque strings are still in the code.

Follow `references/exhibits.md` for the edits and `references/style-bible.md` for the look. After each file, run:
```bash
cd "$HF" && hyperframes check --json | head -50
hyperframes snapshot --at <beats> --no-end --browser-gpu --timeout 120000 -o "$F/6 checks/snap-<what>"
```
Look at the contact sheet every time.

### 5. Render
```bash
cd "$HF" && HF_CAPTURE_PARALLEL_STREAM=true hyperframes render --output "renders/<title>-v1.mp4" --fps 30 --quality delivery --workers 1 --browser-gpu --gpu
```
This takes about 4 min for about 82 s. Run it in the background and wait for the notification.

### 6. Sound, master, QC
```bash
bash "$SK/scripts/finish.sh" "$F/5 build" "$HF/renders/<title>-v1.mp4" "<vertical root>/<date>/<date> - <Title> - FINAL v1 - Robbie.mp4"
bash "$SK/scripts/qc.sh" "<final>" "<reference reel mp4, if available>" "$F/6 checks"
```

### 6b. Gate 3: pixels
```bash
python -I "$SK/scripts/visual_similarity.py" "<final>"     # vs every registered final; exit 1 = too similar
```
If it fails, change the route or camera (layout) or the theme (palette), and re-render. Don't argue with the gate.

### 7. Review, then deliver

Follow `references/review.md`: QC targets, the fresh-eyes judge, and the mute test. Fix the issues, then re-render as the next version (`FINAL v2`…). Report the final's path, length, loudness, judge scores, gate results, and any weak spots, honestly. Then register the film: `variation_check.py "$F" --register`, and add `final` + `strings` (its plaque headlines) to its entry.

## Hard-won rules

These are the user's notes on v1–v4. Each one cost a version.

1. **Concrete objects with plaques, never abstractions.** Every idea is something you could buy or see in a museum.
2. **Wide, low and dim, with the floor in frame.** Write camera keys close; `k()` pulls them back ×1.6 (docs ×1.24). Exposure 0.6, grey haze, not a black void.
3. **Sources flat-on, filling the frame**, with the exact phrase boxed in the film's accent colour.
4. **Captions:** Montserrat Black caps, 1–3 words, white with a thick dark stroke on a dark band; the current word is the theme's `accentLight`; keywords get the outline box with round handles. **No yellow accent, ever.**
5. **Subtle lights on images** (about 11). The portraits blew out at 40.
6. **Nothing between the camera and the subject being named.** Raise props in on their cue word.
7. **Props must look like the real thing.** Rebuild a prop that reads wrong; don't just relight it. Lathe insides are FrontSide.
8. **End on The Rollup end card** (The Crack layout): @therollupco, three payoff numbers from this film, footer held ≥ 2 s.
9. **Sound:** Earshot cues via real-sfx only, the voice always on top, no music, −14 LUFS. Video is stream-copied at mastering.
10. **One scope:** wrap each prop in `{ }`. A duplicate `const` gives a black render.
11. **No two films alike.** Pass all three variation gates, and register each delivered film.
12. **Versions:** a new file per version, never overwrite, never delete, never restore.

## When the user asks for a change

- **Look changes** (colour, caption, lights): edit `style-bible.md` values in the code, then update `style-bible.md` and the feedback table in `review.md` in the same turn. That way the skill keeps the user's taste.
- **A "totally different" new version** of the *same* film: keep the grammar, and change at least the route, camera and hook (they are re-registered under the same title).
- **A new topic**: always a new fingerprint (`references/variation.md`). Never start from the last film's folder, always from `template/`.
