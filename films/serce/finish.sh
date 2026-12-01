#!/bin/bash
# Збірка після чанкового рендеру: склейка шматків → тональна крива (GRADE) → звук → перевірка.
# р8: крива задається тут, бо середня L* сирого рендеру 68 при нормі ≤ 52 (див. RETRO №11).
cd "$(dirname "$0")"
while pgrep -f "render_chunks.sh|render.js" >/dev/null; do sleep 20; done
n=$(ls out/chunks/c*.mp4 | grep -vc tmp); [ "$n" -ge 15 ] || { echo "only $n chunks"; exit 1; }
ls out/chunks/c*.mp4 | grep -v tmp | sed "s#^#file '$(pwd)/#;s#\$#'#" > out/parts.txt
GRADE="curves=all='0/0 0.1/0.08 0.3/0.2 0.6/0.38 0.84/0.63 0.91/0.81 0.945/0.965 1/1'"
ffmpeg -loglevel error -y -f concat -safe 0 -i out/parts.txt -c copy out/nosound.mp4 &&
ffmpeg -loglevel error -y -i out/nosound.mp4 -i audio/mix.wav -vf "$GRADE" -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/serce.mp4 || exit 1
echo "GUARD lines: $(cat out/chunks/*.log | grep -c GUARD)"
python3 ../../style/check_style.py out/serce.mp4
