#!/usr/bin/env bash
# Повна збірка тестового ролика: кадри → звук → mp4 (-14 LUFS).
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm i
node render.mjs --out frames "$@"
python3 audio.py audio.wav
ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.jpg -i audio.wav \
  -af "aresample=192000,alimiter=limit=0.6:attack=1:release=30:level=false,volume=1dB,aresample=48000" -c:a aac -b:a 192k \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -shortest \
  ../test-toon.mp4
echo "готово: films/test-toon.mp4"
