#!/usr/bin/env bash
# Objective checks (the same local ffmpeg analyzers Claude Video Vision runs): duration, loudness, black frames,
# frozen picture, mean luma; with a reference reel also a side-by-side strip for the fresh-eyes judge.
# usage: qc.sh <final.mp4> [reference.mp4] [out_dir]
set -uo pipefail
F="$1"; REF="${2:-}"; OD="${3:-$(dirname "$F")}"
echo "duration: $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F") s"
ffmpeg -hide_banner -i "$F" -af loudnorm=print_format=summary -f null - 2>&1 | grep -E "Input (Integrated|True Peak)"
echo "black/freeze (an end-card hold that animates must not appear; any hit mid-film is a bug):"
ffmpeg -hide_banner -i "$F" -vf "blackdetect=d=0.3:pix_th=0.06,freezedetect=n=0.002:d=1.5" -an -f null - 2>&1 | grep -oE "(black|freeze)_start: [0-9.]+" || echo "  none"
echo "silence > 0.5 s at -40 dB:"; ffmpeg -hide_banner -i "$F" -af silencedetect=n=-40dB:d=0.5 -vn -f null - 2>&1 | grep -oE "silence_start: [0-9.]+" || echo "  none"
luma() { ffmpeg -hide_banner -i "$1" -vf "fps=1,signalstats,metadata=print:key=lavfi.signalstats.YAVG" -an -f null - 2>&1 | grep -o "YAVG=[0-9.]*" | cut -d= -f2 | awk '{s+=$1;n++} END{printf "%.1f", s/n}'; }
echo "mean luma: $(luma "$F")$( [ -n "$REF" ] && echo " (reference $(luma "$REF"))")"
if [ -n "$REF" ]; then
  d1=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$REF"); d2=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F")
  T=$(mktemp -d)
  ffmpeg -hide_banner -v error -y -i "$REF" -vf "fps=8/$d1,scale=270:480,tile=8x1" -frames:v 1 "$T/a.png"
  ffmpeg -hide_banner -v error -y -i "$F" -vf "fps=8/$d2,scale=270:480,tile=8x1" -frames:v 1 "$T/b.png"
  ffmpeg -hide_banner -v error -y -i "$T/a.png" -i "$T/b.png" -filter_complex vstack "$OD/side-by-side-ref-vs-film.jpg" && echo "strip: $OD/side-by-side-ref-vs-film.jpg"
  rm -rf "$T"
fi
