#!/usr/bin/env bash
# Мікс звуку (−14 LUFS) і збірка MP4 1080×1920, 30 fps
set -euo pipefail
cd "$(dirname "$0")"
python3 -I audio/sfx.py audio/sfx.wav audio/music.wav
ffmpeg -v error -y -i audio/voice.mp3 -i audio/sfx.wav -i audio/music.wav -filter_complex \
 "[0]aresample=48000,aformat=channel_layouts=stereo,acompressor=threshold=0.125:ratio=3.5:attack=5:release=80,apad=whole_dur=12[v];[1]volume=0.6[s];[2]volume=0.11[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest,atrim=0:12,loudnorm=I=-14:TP=-1.5:LRA=7:linear=false" \
 -ar 48000 audio/mix.wav
mkdir -p ../../shorts
ffmpeg -v error -y -framerate 30 -i out/frames/f%04d.jpg -i audio/mix.wav \
 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -movflags +faststart \
 -c:a aac -b:a 192k -ar 48000 -shortest ../../shorts/test-toster-i-lid.mp4
echo "→ shorts/test-toster-i-lid.mp4"
