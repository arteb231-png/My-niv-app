#!/usr/bin/env bash
# Тест «Млинець-рекорд» (STYLE3 р6): збірка сторінки, кадри, звук, MP4.
# ./build.sh            — 720×1280
# ./build.sh --w 1080 --h 1920
set -euo pipefail
cd "$(dirname "$0")"
[ -e node_modules ] || ln -s ../emu/node_modules node_modules
node bundle.mjs
rm -rf frames; node render.mjs --out frames "$@"
python3 audio.py fx.wav
ffmpeg -y -loglevel error -i fx.wav -af "loudnorm=I=-13.3:TP=-2:LRA=7,aresample=192000,alimiter=limit=0.66:attack=0.3:release=50:level=false,aresample=48000,lowpass=f=15500:p=2" -ar 48000 -c:a aac -b:a 256k audio.m4a
ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.jpg -i audio.m4a -c:a copy -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -shortest ../test-r6.mp4
echo "готово: films/test-r6.mp4"
