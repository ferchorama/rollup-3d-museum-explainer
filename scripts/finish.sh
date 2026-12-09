#!/usr/bin/env bash
# Sound + delivery for a rendered film: events from the film's own timing -> real-sfx places Earshot-made sounds
# (whoosh/tick/hit/...) + a room-tone bed under the voice (--voice-safe) -> critique -> two-pass loudnorm to
# -14 LUFS / -2 dBTP with the VIDEO STREAM COPIED (HyperFrames renders are already TV-range; re-encoding through a
# full->tv scale would wash out the blacks) -> QC.
# usage: finish.sh "<film>/5 build" <render.mp4> "<final.mp4>"
set -euo pipefail
BUILD="$1"; RENDER="$2"; OUT="$3"
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
REALSFX="${REALSFX:-$(python -c 'import sys; sys.path.insert(0, sys.argv[1]); import localcfg; print(localcfg.get("realsfx") or "")' "$SKILL/scripts")}"
[ -n "$REALSFX" ] || { echo "finish.sh: set REALSFX or \"realsfx\" in $SKILL/.rollup-local.json (the real-sfx skill folder)" >&2; exit 2; }
export PYTHONUTF8=1
W="$BUILD/sfx-work"; R="$W/result-$(basename "$OUT" .mp4 | tr ' ' '_')"; mkdir -p "$R"

node "$SKILL/scripts/sfx_events.mjs" "$BUILD/hyperframes" "$W/events.json"

cd "$REALSFX"
python scripts/setup.py init --library "main=$SKILL/assets/sfx-library" --index --force | grep -E "by primary role" || true
# ids change on every re-index: resolve each custom kind by name, never hard-code them
id() { python scripts/search.py --query "$1" --limit 1 2>&1 | head -1 | sed -E 's/^\[ *([0-9]+)\].*/\1/'; }
MAP=$(printf '{"flap":{"ids":[%s],"role":"paper"},"success":{"ids":[%s],"role":"chime"},"cloth":{"ids":[%s],"role":"foley"},"paper":{"ids":[%s],"role":"paper"},"switch":{"ids":[%s],"role":"click"}}' \
  "$(id shuffle)" "$(id chime)" "$(id cloth)" "$(id page)" "$(id switch)")
python scripts/from_cues.py "$W/events.json" --video "$RENDER" --out "$W/cues.json" --ui library --map "$MAP" 2>&1 | grep -E "declared|NOT mapped" || true
python scripts/bed.py "$W/cues.json" --id "$(id 'room tone')" --even-with-audio >/dev/null
python scripts/mix.py "$W/cues.json" --out "$R/film_sfx.mp4" --voice-safe 2>&1 | grep -E "loudness" || true
python scripts/critique.py "$R/film_sfx_resolved_cues.json" "$R/film_sfx_sfx_track.wav" 2>&1 | grep -E "^\| |^[0-9]\." | head -20 || true

in="$R/film_sfx.mp4"
m=$(ffmpeg -hide_banner -i "$in" -af loudnorm=I=-14:TP=-2.0:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$m" | grep "\"$1\"" | sed -E 's/.*: "?([^"]*)"?,?/\1/'; }
ffmpeg -hide_banner -v error -y -i "$in" -c:v copy \
  -af "loudnorm=I=-14:TP=-2.0:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" \
  -ar 48000 -c:a aac -b:a 256k -movflags +faststart "$OUT"
bash "$SKILL/scripts/qc.sh" "$OUT"
