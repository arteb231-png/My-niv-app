#!/usr/bin/env bash
# tools/reframe.sh — cheap re-crop of a finished 9:16 film to 1:1 or 4:5 (centre, adjustable). For 16:9 RE-RENDER instead:
#   python3 engine/render.py --scene <name> --all --aspect 16:9 --out out/<name>_film169 ; tools/mux.sh out/<name>_film169 out/<name>_169.mp4 out/<name>_vo.wav
#   tools/reframe.sh out/<name>.mp4 out/<name>_1x1.mp4 1:1 [ypos 0..1, default 0.42]
set -euo pipefail
IN=${1:?in.mp4}; OUT=${2:?out.mp4}; AR=${3:-1:1}; Y=${4:-0.42}
case "$AR" in 1:1) R="1";; 4:5) R="0.8";; *) echo "aspect 1:1 or 4:5 (re-render for 16:9)"; exit 1;; esac
ffmpeg -y -v error -i "$IN" -vf "crop=iw:trunc(iw/$R/2)*2:0:(ih-trunc(iw/$R/2)*2)*$Y" -c:v libx264 -crf 20 -preset medium -pix_fmt yuv420p -c:a copy -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=width,height:format=duration -of compact "$OUT"
