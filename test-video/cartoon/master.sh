#!/bin/sh
# Мастер і зведення: master.sh video.mp4 mix.wav out.mp4
# Дві проходки loudnorm → −14 LUFS, true peak −2 dBTP (RULEBOOK 2.6), AAC 192 кбіт/с, картинка копіюється без перекодування.
# Працює з ffmpeg 6.x.
set -e
LC_ALL=C; export LC_ALL
V="$1"; A="$2"; O="$3"
[ -f "$V" ] && [ -f "$A" ] && [ -n "$O" ] || { echo "usage: master.sh video.mp4 mix.wav out.mp4"; exit 2; }
M=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-2.3:LRA=7:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$M" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
AF="loudnorm=I=-14:TP=-2.3:LRA=7:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000"
TMP="$O.tmp.mp4"
ffmpeg -y -v error -i "$V" -i "$A" -map 0:v:0 -map 1:a:0 -c:v copy -af "$AF" -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$TMP"
mv "$TMP" "$O"
ffmpeg -hide_banner -nostats -i "$O" -map 0:a -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|LRA:|Peak:"
echo "$O"
