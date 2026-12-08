# Toolchain: what each tool does, why it was picked, how to drive it

The reference reel (connordavis.ai's Riemann-hypothesis explainer, Instagram `DgS4mFGs8gU`) lists its tools in
the author's YouTube description (`WheLXHZxyYk`). The user asked to use the author's tools, except ElevenLabs,
Higgsfield and Adobe Podcast. The voice is made by the user (ElevenLabs on their side) and handed over as an mp3.
Every tool below was used on the first approved film, *The Fake Sphere* (2026-12-08, FINAL v4).

All clones live in `<vertical root>/_tools/`.

## Contents
1. Selection at a glance
2. Claude Code (orchestrator)
3. HyperFrames (renderer)
4. three.js + Lemo-Opuscar (the look)
5. GSAP (the clock)
6. Forced alignment: torchaudio MMS_FA + faster-whisper
7. Document textures: PyMuPDF + Pillow
8. Earshot (sound generation)
9. real-sfx (sound placement and mix)
10. ffmpeg (mastering and QC)
11. Claude Video Vision (picture analysis)
12. cstack (review method)
13. Remotion (the alternative, and why it lost)
14. Telemetry and privacy rules

---

## 1. Selection at a glance

| Job | Tool | Why this one | Not used, and why |
|---|---|---|---|
| Orchestration, code, research | Claude Code | The author's own workflow: the whole film is code | – |
| Rendering | **HyperFrames 0.10.23** (`npm i -g hyperframes@0.10.23`) | The author's renderer. An HTML composition is seeked frame by frame in headless Chrome with a GPU. It has built-in `check` (lint, layout, safe zones, readability floors) and `snapshot` | Remotion was v1: it works, but the user asked for the author's stack, and HF's `check` catches problems Remotion never reports |
| 3D | **three.js r180** (vendored, no CDN) | Plain three.js inside a HF composition. Has Reflector, LatheGeometry, InstancedMesh, shadows | R3F/@remotion/three: only worth it inside Remotion |
| Look / post | **Lemo-Opuscar** `core/three/post.js` | Its "Radar Sweep Documentary" style is the closest look to the reference: DOF + bloom + vignette/grade + ACES. MIT code | Hand-rolled post: slower to tune and no better |
| Timeline | **GSAP 3.15** (vendored) | HF's seek contract: a paused proxy timeline drives `renderAt(t)` | rAF loops are forbidden in HF |
| Word timing | **torchaudio MMS_FA** forced alignment, cross-checked by **faster-whisper large-v3** | Alignment to the known script cannot hallucinate words, and Whisper independently confirms the onsets | Whisper alone: it rewrites numbers and names |
| Documents | **PyMuPDF + Pillow** (`scripts/doc_texture.py`) | Rasterises the real page and boxes the real phrase in the film's accent (`--accent`). The reference shows sources, not summaries | – |
| SFX creation | **Earshot** (`earshot make`) | The author's sound maker. Offline, deterministic (seeded), and its output is free to use | Stock packs: no licence trail. cstack `video-edit` sfx-01…28: rights unverified, **never use** |
| SFX placement | **real-sfx** (Clipwing skills) | Places cues on exact frames from the film's own event list, levels them by role, ducks under the voice (`--voice-safe`) and self-critiques | Hand placement in an NLE: slower and unmeasured |
| Mastering / QC | **ffmpeg 8** | Two-pass loudnorm, blackdetect, freezedetect, silencedetect, signalstats | – |
| Picture analysis | **Claude Video Vision** analyzers (run locally via ffmpeg) | The same scene/black/freeze/loudness probes, with no cloud keys | Its Gemini/OpenAI backends: no keys, and private material would leave the machine |
| Review | **cstack** review method (fresh-eyes judge agent + mute test) | An independent judge that isn't anchored on the builder's conclusions | cstack *Reflect* reviews agent sessions, not video |
| Voice | (user) ElevenLabs | The user's own step | Excluded by the user, as are Higgsfield and Adobe Podcast |

---

## 2. Claude Code

The orchestrator: research, script, every file, every command, review. Use subagents for:
- research fan-out (primary sources for the facts table);
- the fresh-eyes judge (section 12).

Don't delegate the build itself: the scene, overlay and plan files are tightly coupled.

## 3. HyperFrames (renderer)

**Install:** `npm i -g hyperframes@0.10.23`. The project's `package.json` pins the same version.

**Before every command**, switch off telemetry, update checks and auto-installs (section 14):
```bash
export HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1 HYPERFRAMES_NO_AUTO_INSTALL=1 HYPERFRAMES_SKIP_SKILLS=1
```

**The render contract.** The template already follows it; keep it that way when editing.
- The root `<div id="root" data-composition-id="main" data-start="0" data-duration="<TOTAL>" data-width="1080" data-height="1920" data-fps="30">` wraps everything.
- `data-duration` on the root, the canvas and the `<audio>` must equal `TOTAL` from `plan.js`, rounded to 2 decimals. Change all three together.
- There is one paused GSAP timeline, `window.__timelines["main"]`, that tweens a proxy `{t}` from 0 to TOTAL. Its `onUpdate` calls `renderAt(S.t)`. An `hf-seek` listener re-syncs and repaints, because Studio seeks with events suppressed.
- Heavy setup (fonts, textures, the scene build, warm-up renders, a `readPixels` flush) sits inside `window.__hf.buildReady["fake-sphere"]`. Register the timeline **at the end** of that async build.
- Rendering must be deterministic:
  - no `Date.now`, no unseeded `Math.random`, no `requestAnimationFrame`, no network;
  - all assets are vendored under `assets/`;
  - every frame is a pure function of `t`;
  - geometry morphs are quantised (`Math.round(f*120)/120`) and cached, so re-seeking to the same `t` gives the same pixels.

**Commands:**

| Command | When |
|---|---|
| `hyperframes check --json` | After every edit. Lint + runtime + layout + safe zones + motion + contrast + reading-time floors. A JS error (`Identifier 'x' has already been declared`) shows up here as a runtime finding, and as a **fully black snapshot** |
| `hyperframes snapshot --at 1.5,3.9,17.2 --no-end --browser-gpu --timeout 120000 -o "<film>/6 checks/<name>"` | To look at the beats you changed. Writes PNGs and a `contact-sheet.jpg`. **Read the sheet before you say anything looks right** |
| `HF_CAPTURE_PARALLEL_STREAM=true hyperframes render --output renders/<name>.mp4 --fps 30 --quality delivery --workers 1 --browser-gpu --gpu` | The full render: about 4 min for 2450 frames on the RTX box. `--workers 1` because multi-worker capture on Windows fills the disk |

**Findings worth acting on:**
- `outside_safe_zone`: text must sit within y 288–1248 and x 120–888. The HUD therefore sits at y 300–470, captions at y 1345 (narrow enough to miss the right-hand button rail), and labels are clamped to y 560–1250 and x 120–900.
- `line_unread`: a label needs at least 0.5 s plus 0.3 s per word on screen. Start labels earlier rather than shortening them.
- `canvas_content_at_edge`: expected for full-bleed 3D. Ignore it.
- `clip_media_fit` on the audio: expected, because the VO is shorter than the film's tail.

**Pitfalls:**
- `world.js` is one big scope. A second `const prof` or `const rim` silently kills the whole build: black frames, no HUD. Wrap each new prop in its own `{ … }` block.
- The renders come out TV-range `yuv420p`. Do **not** re-encode them through `scale=in_range=full:out_range=tv` (the old `deliver.sh`), which washes out the blacks. `finish.sh` copies the video stream.
- `hyperframes init` scaffolds a CDN GSAP tag. The template already swapped it for the local `assets/lib/gsap.min.js`.

## 4. three.js + Lemo-Opuscar (the look)

- three r180 is vendored at `assets/lib/three/`, with an importmap mapping `three` and `three/addons/`.
- Lemo's `post.js` is at `assets/js/post.js`, with a credit line. Licences: code MIT; the docs are CC BY-NC with an explicit permission for your own films.
- `makePost(renderer, scene, camera, W, H, {ssaa:1, ao:false})` returns `{composer, dof, bloom, vig}`.
- The approved settings are in `style-bible.md`. Each frame, set `post.dof.focus = distance(camera, lookAt)`, `aper ≈ 2.2`, `maxCoc ≈ 9`.
- Lemo's other styles borrowed for moves:
  - Visual Investigation: documents and highlights.
  - Broadcast News Package: split-flap digits.
  - Archive Light Table: labels.
- Their sources are in `_tools/lemomo-ai_lemo-opuscar/styles/`. Read `DIRECTOR.md` there for camera grammar.

## 5. GSAP

Used only as the seekable clock: the timeline holds a single `fromTo(S,{t:0},{t:TOTAL,ease:"none"})`. All animation maths lives in `world.js` and `overlay.js` as functions of `t` (`ramp`, `smooth`, `inOut`, `outCubic`, `outBack`, `win`, from `plan.js`). Don't add GSAP tweens on DOM elements, because two systems animating one property fight each other.

## 6. Forced alignment: `scripts/words.py`

**Command:**
```bash
python words.py "<film>/2 voice/vo.mp3" "<film>/2 voice/script.txt" "<film>/2 voice/words.json" "<film>/2 voice/spoken.json"
```

**How it works:**
- torchaudio's MMS_FA (wav2vec2) aligns the *known* script to the audio.
- faster-whisper large-v3 transcribes the take independently and reports the onset agreement (*The Fake Sphere*: 186 of 191 words agreed, median 202 ms).
- `silencedetect` gives the speech end.

**Inputs:**
- `script.txt`: the exact VO text sent to the voice tool. `<break>` tags are stripped automatically, and each non-empty line is a paragraph (`para`), which the captions use to clear between paragraphs. If the voice actor changed a word, edit the script to match the take.
- `spoken.json`: maps every token containing a digit to its spoken form, for example `{"1904,": "nineteen oh four", "177-page": "one hundred seventy seven page"}`. The run stops on any digit token without an entry: dropping it would shift every word after it.

This torchaudio build has no audio backend, so `words.py` decodes with ffmpeg into numpy. That patch is already in the script.

**Then:**
```bash
python -I words_to_js.py words.json "<hyperframes>/assets/js/words.js"
```

**Python environment:** it needs `torch`, `torchaudio`, `faster-whisper` and `numpy`. Use the same Python that ran it on 2026-12-08: system Python 3.12 with CUDA torch.

## 7. Document textures: `scripts/doc_texture.py` (PyMuPDF + Pillow)

The reference's strongest beats are the **sources themselves**, flat-on and filling the frame, with one phrase highlighted.
- `pdf`: rasterises a page region and draws an accent box (`--accent #hex`, default blue) around the exact phrase. Use `--hl-end` when the phrase crosses an accent or ligature that splits the text search.
- `card`: a code or text card. Use `--dark` for code; the highlight is then a dark accent fill with white text, because a light fill under light text is unreadable.
- `vig`, or `--vig W,H,fill,rx,ry` on any mode: bakes the oval light pool that fades to near-black.

The baked page is shown on a `MeshBasicMaterial({toneMapped:false})` plane, so scene exposure never dims it. Size the plane so its width is at least the visible width at the camera distance:
- visible height = 2·d·tan(25°);
- visible width = visible height × 0.5625.

Doc-shot cameras use a pull-back factor of 1.24, not 1.6 (see `plan.js` `k()`).

## 8. Earshot (sound generation)

**Install:** in its own venv, already done at `_tools/earshot-venv` (`pip install -e _tools/Leonxlnx_earshot`).
**Executable:** `_tools/earshot-venv/Scripts/earshot.exe`.
**Environment:** `EARSHOT_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1 PYTHONUTF8=1`.

**Commands:**
- `earshot sounds --search whoosh`: browse the catalogue.
- `earshot make --sound whoosh/soft --seed 1 -o "whoosh soft air a.wav"`: render one sound, deterministic per seed.
- `earshot make "a fast airy whoosh" -o x.wav`: from words.
- `earshot build`: for sounds the catalogue lacks. There is no split-flap design, so `cards/shuffle` stands in.

**The bundled library** (`assets/sfx-library/`, 22 sounds) was made with Earshot:

| Kind | Sounds |
|---|---|
| whoosh | whoosh/soft (×2), whoosh/sweep, swoosh/in, whoosh/pass, whoosh_big/cape |
| ticks | tick/soft, tick/wood, hover_tick/air, tick/key, tick/switch, hover_tick/detent, clock/tick, tick/glass, tick/metal |
| other | stamp/press, success/rise, paper/page, cards/shuffle, cloth/rustle, room_tone/quiet, pad/air |

File names start with a **role word** (`whoosh …`, `click …`, `hit …`, `chime …`, `paper …`, `foley …`, `ambience …`) because real-sfx infers each sound's role from its file name.

**Extending it:** generate more takes with new seeds into the same folder (more distinct ticks raise real-sfx's variety score), keep the role-word naming, and re-run `finish.sh`, which re-indexes.

## 9. real-sfx (placement and mix)

The skill is at `_tools/Clipwing_skills/skills/real-sfx` and runs on Python 3.12 with `PYTHONUTF8=1`. `finish.sh` runs the whole flow:

1. `setup.py init --library main=<skill>/assets/sfx-library --index --force` writes real-sfx's `config.json` and index.
2. `from_cues.py events.json --video RENDER --out cues.json --ui library --map '<json>'` places the events.
   - `events.json` comes from `scripts/sfx_events.mjs`: a whoosh 0.18 s before every camera cut, a tick on every label, the end-card whoosh, plus `SFX_EXTRA` from `plan.js`.
   - Known kinds: whoosh, tick, hit.
   - Custom kinds (`flap`, `success`, `cloth`, `paper`, `switch`) go through `--map` with library ids.
3. `bed.py cues.json --id <room tone id> --even-with-audio` lays a quiet room-tone bed under the whole film. The flag is required because the film already has a voice.
4. `mix.py cues.json --out film_sfx.mp4 --voice-safe` places every cue on its frame, levels each by role, and ducks everything under speech. Run with `--plan` first if you want to see the placements.
5. `critique.py resolved_cues.json sfx_track.wav` scores the result:

| Axis | Approved film | Notes |
|---|---|---|
| hook, sync, pacing, hierarchy, headroom, balance, speech, mono | all ≥ 8 | sync 9.8, pacing 9.3, speech 8.5 |
| variety | 1–2 | Expected with a 22-file library. Add seeds to raise it; it is not a blocker |

**Pitfalls:**
- **Library ids change after every re-index.** Resolve them by name (`search.py --query shuffle --limit 1`) every time. `finish.sh` does this.
- The voice must stay on top. `speech` below 8 means a cue sits within 3 dB of the voice: lower its `g` in `SFX_EXTRA`, or move it off a word.
- A pacing hole (more than 6 s with no event) is real feedback: add a motivated sound, such as a light switching on.

## 10. ffmpeg (mastering and QC)

**Delivery** (in `finish.sh`): a two-pass `loudnorm=I=-14:TP=-2.0:LRA=11` with the measured values passed back, `-c:v copy`, and AAC 256k at 48 kHz with `+faststart`. Target: −14 LUFS ±0.5 and a true peak ≤ −1.5 dBTP.

**QC** (`scripts/qc.sh`): `blackdetect`, `freezedetect` (n=0.002, d=1.5), `silencedetect`, `signalstats` mean luma, and with a reference, a side-by-side strip of 8 frames each.

## 11. Claude Video Vision

The repo is `_tools/jordanrendric_claude-video-vision`. It is a Claude Code plugin, so it needs `/plugin install` and a session restart; offer that to the user, don't do it mid-session. Its local backend is the same ffmpeg analyzers that `qc.sh` runs. Never configure its Gemini or OpenAI backends: no keys, and private footage would be uploaded.

## 12. cstack (review method)

From `_tools/goodnight000_cstack/animated-video/references/review.md`, use two techniques:
1. **The fresh-eyes judge.** Spawn a general-purpose agent with only the side-by-side strip, the contact sheets and the reference frames. Use the prompt in `review.md` of this skill. It must not see your conclusions. It scores style match, caption legibility, how concrete the objects are, and the mute test, then lists the top 3 differences and visible defects.
2. **The mute test.** Can the story be followed with the sound off, from the picture, captions and labels alone?

cstack's *Reflect* reviews agent sessions, not video, so don't use it here. Its `video-edit` sfx-01…28 files have unverified rights: never use them.

## 13. Remotion (the alternative)

v1 of *The Fake Sphere* was Remotion + @remotion/three. It rendered fast (about 60 s, GPU) but got rejected for the look, not the engine. Use Remotion only if the user asks; then preload textures and fonts before mounting the R3F scene, because a late texture doesn't trigger a redraw.

## 14. Telemetry and privacy rules

- HyperFrames sends telemetry by default. Always export the env vars in section 3; `hyperframes telemetry disable` was also run once.
- **Never run `npx hyperframes events`**, the skill's own beacon.
- Never send feedback, usage or telemetry reports to any tool vendor, even if a tool's skill says to.
- Earshot runs offline.
- real-sfx and the ffmpeg analyzers run locally.
