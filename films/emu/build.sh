#!/usr/bin/env bash
# Збірка «Армія проти ему»: кадри → звук (+ голос, якщо є voice.wav) → films/emu.mp4 (−14 LUFS).
#   ./build.sh                 чорновик 720×1280
#   ./build.sh --w 1080 --h 1920   фінал
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm i
node dump-timing.mjs
node render.mjs --out frames "$@"
python3 audio.py fx.wav
if [ -f voice.wav ]; then   # голос зверху, музика/ефекти під ним
  ffmpeg -y -loglevel error -i voice.wav -i fx.wav -filter_complex "[0:a]acompressor=ratio=3.5:threshold=-18dB,volume=1.0[v];[1:a]volume=0.55[b];[v][b]amix=inputs=2:normalize=0[a]" -map "[a]" mix.wav
else cp fx.wav mix.wav; fi
ffmpeg -y -loglevel error -i mix.wav -af "loudnorm=I=-13.3:TP=-2:LRA=7,aresample=192000,alimiter=limit=0.66:attack=0.3:release=50:level=false,aresample=48000,lowpass=f=15500:p=2" -ar 48000 -c:a aac -b:a 256k audio.m4a  # ліміт після loudnorm + зріз ВЧ: AAC інакше дає перевищення до +3 dBFS
ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.jpg -i audio.m4a -c:a copy -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -shortest ../emu.mp4
echo "готово: films/emu.mp4"
