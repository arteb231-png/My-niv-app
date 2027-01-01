#!/bin/sh
# ./build.sh [python]   frames -> sound -> ink-duel-1080x1920.mp4
set -e; cd "$(dirname "$0")"; PY=${1:-python3}; T=${TMPDIR:-/tmp}/ink_duel; mkdir -p "$T"
rm -f "$T"/f/*.jpg; node render.cjs "$T/f"; $PY sound.py events.json "$T/s.wav"
ffmpeg -v error -y -framerate 24 -i "$T/f/%05d.jpg" -i "$T/s.wav" -af "lowpass=f=13500,volume=${GAIN:--1.5}dB,aresample=192000,alimiter=limit=.58:attack=2:release=60:level=0,aresample=48000" -c:v libx264 -preset medium -crf ${CRF:-25} -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -t 45 -movflags +faststart ink-duel-1080x1920.mp4
