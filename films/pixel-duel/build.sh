#!/bin/sh
# ./build.sh [python]   picture (node, no browser) + sound -> pixel-duel-1080x1920.mp4
set -e; cd "$(dirname "$0")"; PY=${1:-python3}; T=${TMPDIR:-/tmp}/pixel_duel; mkdir -p "$T"
node render.js "$T/v.mp4"; $PY sound.py events.json "$T/s.wav"
ffmpeg -v error -y -i "$T/v.mp4" -i "$T/s.wav" -c:v copy -af "volume=${GAIN:--3.2}dB,aresample=192000,alimiter=limit=.8:attack=2:release=60:level=0,aresample=48000" -c:a aac -b:a 256k -t 45 -movflags +faststart pixel-duel-1080x1920.mp4
