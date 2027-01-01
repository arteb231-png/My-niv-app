#!/bin/sh
# Frames -> sound -> mp4. Needs node + playwright (chromium), ffmpeg 6+, python3 with numpy/scipy/soundfile.
set -eu; cd "$(dirname "$0")"; WORK="${WORK:-/tmp/eclipse-duel}"; PY="${PY:-python3}"; mkdir -p "$WORK"
[ -n "${SKIP_FRAMES:-}" ] || { node render.cjs "$WORK/frames"; }
[ -n "${SKIP_SOUND:-}" ] || "$PY" sound.py "$WORK/sfx.wav"
# two-pass loudness: measure, then one static gain + true-peak limiter, so the dynamics survive
I=$(ffmpeg -hide_banner -i "$WORK/sfx.wav" -af loudnorm=I=-14:TP=-1:print_format=json -f null - 2>&1 | sed -n 's/.*"input_i" : "\(.*\)".*/\1/p')
G=$(awk "BEGIN{print -13.2-($I)}"); echo "measured $I LUFS, gain $G dB"
ffmpeg -v error -y -framerate 24 -i "$WORK/frames/%05d.jpg" -i "$WORK/sfx.wav" -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=disabled,aresample=48000" \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf "${CRF:-22}" -maxrate 9M -bufsize 18M -c:a aac -b:a 256k -t 45 -movflags +faststart eclipse-duel.mp4
