#!/bin/sh
# picture + mix → flamingo_riso.mp4, two-pass loudnorm to -14 LUFS / -1.5 dBTP (works with ffmpeg 6)
set -e
cd "$(dirname "$0")"
M=$(ffmpeg -nostdin -hide_banner -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000"
ffmpeg -nostdin -v error -y -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 24 \
  -pix_fmt yuv420p -c:a aac -b:a 192k -af "$AF" -shortest -movflags +faststart flamingo_riso.mp4
ffmpeg -nostdin -hide_banner -i flamingo_riso.mp4 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:|Peak:" | tail -2
