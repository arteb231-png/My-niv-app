#!/bin/bash
set -e
cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i ${FRAMES:-frames}/f%04d.png -i audio/final_audio.wav \
  -vf "subtitles=subs.ass:fontsdir=fonts,format=yuv420p" \
  -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -t 10 -movflags +faststart test_video.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels:format=duration,bit_rate -of default=nw=1 test_video.mp4
