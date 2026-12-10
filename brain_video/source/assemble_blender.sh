#!/bin/bash
# Складання (тонова крива під §23): кадри Blender 720×1280 + звук + субтитри → H.264 ≈ 7 Мбіт/с.
set -e; cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i ${FRAMES:-frames}/f%04d.png -i audio/final_audio.wav \
  -vf "curves=all='${CURVE:-0/0.09 0.25/0.31 0.5/0.55 0.75/0.79 0.9/0.94 1/1}',subtitles=subs.ass:fontsdir=fonts,format=yuv420p" \
  -c:v libx264 -preset slow -b:v 7M -maxrate 12M -bufsize 16M -profile:v high -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -t 62.4 -movflags +faststart ${OUT:-brain_neighbor_720p.mp4}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration,bit_rate -of default=nw=1 ${OUT:-brain_neighbor_720p.mp4}
