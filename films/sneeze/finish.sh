#!/bin/bash
# Збирання: кадри 1080×1920 → H.264, субтитри (ASS), звук (−14 LUFS)
set -e; cd "$(dirname "$0")"
python3 audio/mix.py
ffmpeg -y -loglevel error -framerate 30 -i out/frames/f%04d.png -i audio/mix.wav \
  -vf "subtitles=audio/subs.ass:fontsdir=/usr/share/fonts/opentype/inter" \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/chykh_1080.mp4
ffprobe -v error -show_entries stream=codec_type,width,height:format=duration -of compact out/chykh_1080.mp4
