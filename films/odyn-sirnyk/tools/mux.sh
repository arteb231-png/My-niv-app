#!/bin/bash
cd "$(dirname "$0")/.."
ffmpeg -y -v error -i audio/voice_timed.wav -i audio/fx_music.wav -filter_complex "[0:a]aformat=channel_layouts=stereo,acompressor=threshold=-20dB:ratio=3:attack=5:release=120,asplit=2[v][sc];[1:a]volume=0.55[m];[m][sc]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=350[md];[v][md]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=8,aresample=48000,alimiter=limit=0.80:attack=2:release=60:level=disabled[out]" -map "[out]" -ar 48000 audio/mix.wav
ffmpeg -y -v error -i out/video_noaudio.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 18 -vf "scale=1920:1080:flags=lanczos" -c:a aac -b:a 192k -shortest -movflags +faststart odyn-sirnyk.mp4 && echo MUXED
