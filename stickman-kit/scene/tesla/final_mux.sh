#!/usr/bin/env bash
# frames + voice + bed/sfx + ASS subs -> final mp4 (1080x1920, 30fps, -14 LUFS, TP -2)
set -euo pipefail
cd "$(dirname "$0")/../.."
FR=out/ts_film; AU=out/ts_audio; OUT=${1:-out/tesla.mp4}
python3 scene/tesla/sound_post.py "$AU"
PRE="[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,apad=whole_dur=63.733[v];[1:a]volume=0.55[b];[v][b]amix=inputs=2:normalize=0:duration=longest,atrim=0:63.733"
J=$(ffmpeg -hide_banner -i scene/tesla/voice.mp3 -i "$AU/bed_sfx.wav" -filter_complex "$PRE,loudnorm=I=-14:TP=-2:LRA=9:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p')
g(){ echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i scene/tesla/voice.mp3 -i "$AU/bed_sfx.wav" -filter_complex \
 "$PRE,loudnorm=I=-14:TP=-2:LRA=9:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000[o]" \
 -map "[o]" -c:a pcm_s16le "$AU/mix.wav"
ffmpeg -v error -y -framerate 30 -i "$FR/f%04d.png" -i "$AU/mix.wav" \
 -vf "avgblur=sizeX=28:sizeY=1:enable='between(n,107,112)+between(n,1046,1051)+between(n,1406,1411)+between(n,1499,1504)',ass=$AU/subs.ass,format=yuv420p" \
 -c:v libx264 -preset slow -crf 18 -profile:v high -r 30 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
TG="${OUT%.mp4}_tg.mp4"
ffmpeg -v error -y -i "$OUT" -c:v libx264 -preset slow -crf 23 -maxrate 5M -bufsize 10M -c:a copy -movflags +faststart "$TG"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate -show_entries format=duration,size -of compact "$TG"
ffmpeg -v error -i "$TG" -f null - && echo "clean decode OK"
