#!/bin/bash
# Resumable render (STYLE §14 р8): the film is cut into short chunks; finished chunks are kept,
# so a container restart only loses the chunks in flight. Re-run the same command to resume.
# usage: ./render_chunks.sh TOTAL_FRAMES [CHUNK=120] [JOBS=3]
cd "$(dirname "$0")"; TOTAL=$1; CH=${2:-120}; J=${3:-3}; mkdir -p out/chunks
export NODE_PATH=$(npm root -g)
job() { s=$1; e=$2; f=out/chunks/c$(printf %05d $s).mp4
  if [ -f "$f" ] && ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" >/dev/null 2>&1; then exit 0; fi
  node render.js "$f.tmp.mp4" 1080 1920 --from $s --to $e > out/chunks/c$(printf %05d $s).log 2>&1 && mv "$f.tmp.mp4" "$f"; }
export -f job
for ((s=0; s<TOTAL; s+=CH)); do e=$((s+CH-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1)); echo "$s $e"; done | xargs -P $J -n 2 bash -c 'job "$0" "$1"'
ls out/chunks/c*.mp4 | grep -v tmp | sed "s#out/##; s#^#file '#; s#\$#'#" > out/parts.txt
echo "chunks done: $(grep -c . out/parts.txt)"
