#!/bin/bash
# паралельний рендер у N шматків + склейка
cd "$(dirname "$0")/.." ; N=${N:-3}; TOTAL=$(python3 -c "import json,math;print(math.ceil(json.load(open('src/timing.json'))['duration']*30))")
mkdir -p out; step=$(( (TOTAL + N - 1) / N )); pids=()
for i in $(seq 0 $((N-1))); do a=$((i*step)); b=$(( (i+1)*step )); [ $b -gt $TOTAL ] && b=$TOTAL
  node tools/render.mjs --frames $a-$b --out out/part$i.mp4 > out/log$i.txt 2>&1 & pids+=($!); done
for p in "${pids[@]}"; do wait $p || { echo "render chunk failed"; exit 1; }; done
: > out/list.txt; for i in $(seq 0 $((N-1))); do echo "file 'part$i.mp4'" >> out/list.txt; done
ffmpeg -y -v error -f concat -safe 0 -i out/list.txt -c copy out/video_noaudio.mp4 && echo DONE
