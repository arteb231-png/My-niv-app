#!/bin/bash
# Складання (тонова крива під §23, підняті тіні для нічних сцен): кадри Blender 720×1280 + звук + субтитри → H.264 ≈ 7 Мбіт/с.
set -e; cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i ${FRAMES:-frames}/f%04d.png -i audio/final_audio.wav \
  -vf "curves=all='${CURVE:-0/0.115 0.25/0.33 0.5/0.56 0.75/0.79 0.9/0.94 1/1}',subtitles=subs.ass:fontsdir=fonts,format=yuv420p" \
  -c:v libx264 -preset slow -b:v 7M -maxrate 12M -bufsize 16M -profile:v high -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -t ${DUR:-58.0} -movflags +faststart ${OUT:-knock_ep1_720p.mp4}
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration,bit_rate -of default=nw=1 ${OUT:-knock_ep1_720p.mp4}
