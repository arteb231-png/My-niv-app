#!/usr/bin/env bash
# Мікс звуку (−14 LUFS) і збірка MP4 720×1280, 30 fps
set -euo pipefail
cd "$(dirname "$0")"
ffmpeg -v error -y -i audio/voice_raw.mp3 -af atempo=1.1 -ar 48000 audio/voice.wav
python3 -I audio/sfx.py audio/sfx.wav audio/music.wav
ffmpeg -v error -y -i audio/voice.wav -i audio/sfx.wav -i audio/music.wav -filter_complex \
 "[0]aresample=48000,aformat=channel_layouts=stereo,acompressor=threshold=0.125:ratio=3.5:attack=5:release=80,apad=whole_dur=62.5[v];[1]volume=0.55[s];[2]volume=0.12[m];[v][s][m]amix=inputs=3:normalize=0:duration=longest,atrim=0:62.5,acompressor=threshold=0.06:ratio=4:attack=10:release=250:makeup=2,loudnorm=I=-13.7:TP=-1.5:LRA=4:linear=false" \
 -ar 48000 audio/mix.wav
mkdir -p ../../shorts
ffmpeg -v error -y -framerate 30 -i out/frames/f%04d.jpg -i audio/mix.wav \
 -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart \
 -c:a aac -b:a 192k -ar 48000 -shortest ../../shorts/kelykh-i-rezonans-720p.mp4
echo "→ shorts/kelykh-i-rezonans-720p.mp4"
