#!/usr/bin/env bash
# tools/mux.sh — frames (+ optional voice WAV) -> final mp4 + phone copy (< 40 MB by default).
#   tools/mux.sh out/<name>_film out/<name>.mp4 [out/<name>_vo.wav]
# Without a WAV (or if the file is missing) the film is encoded silent — that is a valid, clean result.
set -euo pipefail
FR=${1:?frames dir}; OUT=${2:?out.mp4}; WAV=${3:-}; FPS=${FPS:-30}; MAXMB=${MAXMB:-40}
command -v ffmpeg >/dev/null || { echo "ffmpeg not found (run ./setup.sh)"; exit 1; }
N=$(ls "$FR"/f*.png | wc -l); FIRST=$(ls "$FR"/f*.png | sed -n 1p | sed -E 's/.*f0*([0-9]+)\.png/\1/'); [ -z "$FIRST" ] && FIRST=0
DUR=$(python3 -c "print(f'{$N/$FPS:.3f}')")
mkdir -p "$(dirname "$OUT")"
if [ -n "$WAV" ] && [ -f "$WAV" ]; then
  # video length wins; audio is padded with silence or cut to match
  ffmpeg -y -v error -framerate $FPS -start_number $FIRST -i "$FR/f%04d.png" -i "$WAV" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p \
    -c:a aac -b:a 192k -af apad -t $DUR -movflags +faststart "$OUT"
  AUD="-c:a aac -b:a 128k"
else
  [ -n "$WAV" ] && echo "WAV $WAV not found -> silent film"
  ffmpeg -y -v error -framerate $FPS -start_number $FIRST -i "$FR/f%04d.png" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart "$OUT"
  AUD="-an"
fi
TG="${OUT%.mp4}_tg.mp4"
for CRF in 23 26 29 32; do
  ffmpeg -y -v error -i "$OUT" -c:v libx264 -crf $CRF -preset medium -pix_fmt yuv420p $AUD -movflags +faststart "$TG"
  SZ=$(stat -c %s "$TG" 2>/dev/null || stat -f %z "$TG"); [ "$SZ" -lt $((MAXMB*1000000)) ] && break
done
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate:format=duration,size -of compact "$OUT"
ffprobe -v error -show_entries format=duration,size -of compact "$TG"
ffmpeg -v error -i "$OUT" -f null - && echo "decode OK: $OUT ($N frames, $DUR s)"
