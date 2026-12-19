#!/usr/bin/env bash
# tools/mux.sh — frames (+ optional voice WAV, + optional burned-in subtitles) -> final mp4 + phone copy (< 40 MB by default).
#   tools/mux.sh out/<name>_film out/<name>.mp4 [out/<name>_vo.wav]
#   SUBS=out/<name>_vo.srt tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav     # burn subtitles in (phone-readable style)
#   env: FPS=30  MAXMB=40  SUBS=<srt|ass>  SUBPOS=low|mid  KEEP_SRT=1 (copy the .srt next to the mp4)
#   SUBS=out/x_vo.srt  -> if out/x_vo_timing.json exists, WORD-HIGHLIGHT .ass captions are built for the film's real size
#                         (tools/subs.py write_ass; ~66 % height, ink outline); SUBS_STYLE=srt forces the plain .srt style.
#   SUBS=out/x.ass     -> used as is.
#   AMB=auto|<setting>|<setting>:night -> OPTIONAL quiet ambience bed (tools/sfx.py amb), ducked under speech; AMB_DB=-4 quieter. Unset = no bed.
#   SFX=out/x_sfx.json -> sound-effect cues (tools/sfx.py) mixed onto the voice (ducked under speech, peak <= -1 dBFS); works without a WAV too.
# Frames may have gaps (draft --step): they are encoded in order at FPS. Without a WAV the film is encoded silent.
# (no 'ls | head' pipelines: they died with exit 141 / SIGPIPE under 'set -o pipefail')
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
FR=${1:?frames dir}; OUT=${2:?out.mp4}; WAV=${3:-}; FPS=${FPS:-30}; MAXMB=${MAXMB:-40}; SUBS=${SUBS:-}; SUBPOS=${SUBPOS:-low}
command -v ffmpeg >/dev/null || { echo "ffmpeg not found (run ./setup.sh)"; exit 1; }
shopt -s nullglob
FILES=("$FR"/f[0-9][0-9][0-9][0-9].png)
N=${#FILES[@]}; [ "$N" -gt 0 ] || { echo "no frames in $FR"; exit 1; }
DUR=$(python3 -c "print(f'{$N/$FPS:.3f}')")
mkdir -p "$(dirname "$OUT")"
LIST=$(mktemp); trap 'rm -f "$LIST"' EXIT
python3 - "$FPS" "${FILES[@]}" > "$LIST" <<'PY'
import sys, os
fps=float(sys.argv[1])
for f in sys.argv[2:]: print(f"file '{os.path.abspath(f)}'\nduration {1/fps:.6f}")
PY
read -r W H < <(python3 -c "from PIL import Image; im=Image.open('${FILES[0]}'); print(im.width, im.height)")
VF="fps=$FPS,scale=trunc(iw/2)*2:trunc(ih/2)*2"
if [ -n "$SUBS" ]; then
  [ -f "$SUBS" ] || { echo "SUBS file $SUBS not found"; exit 1; }
  TIMING="${SUBS%.*}_timing.json"; USE="$SUBS"; KIND=srt
  case "$SUBS" in *.ass) KIND=ass ;; esac
  if [ "$KIND" = srt ] && [ "${SUBS_STYLE:-ass}" != srt ] && [ -f "$TIMING" ]; then
    ASSF=$(mktemp --suffix=.ass); python3 "$HERE/subs.py" "$TIMING" --ass "$ASSF" --w "$W" --h "$H" >/dev/null && { USE="$ASSF"; KIND=ass; echo "captions: word-highlight .ass from $TIMING"; }
  fi
  ABS="$(cd "$(dirname "$USE")" && pwd)/$(basename "$USE")"
  ESC=$(python3 -c "import sys; print(sys.argv[1].replace(':','\\\\:').replace(\"'\",\"\\\\'\"))" "$ABS")
  if [ "$KIND" = ass ]; then VF="$VF,subtitles='$ESC'"
  else STYLE=$(python3 -c "import sys; sys.path.insert(0,'$HERE'); import subs; print(subs.style_for($W,$H,'$SUBPOS'))"); VF="$VF,subtitles='$ESC':force_style='$STYLE'"; fi
fi
SFX=${SFX:-}; AMB=${AMB:-}
if [ -n "$SFX" ] || [ -n "$AMB" ]; then
  [ -z "$SFX" ] || [ -f "$SFX" ] || { echo "SFX cue file $SFX not found"; exit 1; }
  MIXW=$(mktemp --suffix=.wav); python3 "$HERE/sfx.py" mix "${WAV:-none}" "${SFX:-none}" --out "$MIXW" --frames "$N" --fps "$FPS" ${AMB:+--amb "$AMB"} --amb-db "${AMB_DB:-0}" && WAV="$MIXW"
fi
if [ -n "$WAV" ] && [ -f "$WAV" ]; then
  # video length wins; audio is padded with silence or cut to match
  ffmpeg -y -v error -f concat -safe 0 -i "$LIST" -i "$WAV" -vf "$VF" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p \
    -c:a aac -b:a 192k -af apad -t $DUR -movflags +faststart "$OUT"
  AUD="-c:a aac -b:a 128k"
else
  [ -n "$WAV" ] && echo "WAV $WAV not found -> silent film"
  ffmpeg -y -v error -f concat -safe 0 -i "$LIST" -vf "$VF" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -t $DUR -movflags +faststart "$OUT"
  AUD="-an"
fi
if [ -n "$SUBS" ] && [ "${KEEP_SRT:-1}" = "1" ]; then cp "$SUBS" "${OUT%.mp4}.srt"; fi
TG="${OUT%.mp4}_tg.mp4"
for CRF in 23 26 29 32; do
  ffmpeg -y -v error -i "$OUT" -c:v libx264 -crf $CRF -preset medium -pix_fmt yuv420p $AUD -movflags +faststart "$TG"
  SZ=$(stat -c %s "$TG" 2>/dev/null || stat -f %z "$TG"); [ "$SZ" -lt $((MAXMB*1000000)) ] && break
done
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate:format=duration,size -of compact "$OUT"
ffprobe -v error -show_entries format=duration,size -of compact "$TG"
ffmpeg -v error -i "$OUT" -f null - && echo "decode OK: $OUT ($N frames, $DUR s)"
