#!/bin/bash
# Складання (тонова крива під §23: провал < 3 %, блики ≥ 1 %): кадри 1080×1920 + звук + субтитри → H.264 ≥ 12 Мбіт/с (§2.6).
set -e; cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i ${FRAMES:-frames}/f%04d.png -i audio/final_audio.wav \
  -vf "curves=all='0/0.08 0.25/0.30 0.5/0.535 0.8/0.875 0.84/0.965 0.895/1',subtitles=subs.ass:fontsdir=fonts,format=yuv420p" \
  -c:v libx264 -preset slow -b:v 13M -minrate 12M -maxrate 20M -bufsize 30M -profile:v high -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -t 60.5 -movflags +faststart ${OUT:-mykolai.mp4}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration,bit_rate -of default=nw=1 ${OUT:-mykolai.mp4}
