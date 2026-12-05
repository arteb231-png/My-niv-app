#!/bin/bash
# Збірка після чанкового рендеру: склейка шматків → звук → перевірка (STYLE §14.2 р8).
# «Зірочка»: тон — крива після рендеру (бюджет раундів тону вичерпано).
cd "$(dirname "$0")"
NEED=$(( (1680 + 119) / 120 ))
while pgrep -f "node render[.]js|/bin/bash ./render_chunks" >/dev/null; do sleep 20; done
n=$(ls out/chunks/c*.mp4 | grep -vc tmp); [ "$n" -ge "$NEED" ] || { echo "only $n of $NEED chunks"; exit 1; }
ls out/chunks/c*.mp4 | grep -v tmp | sed "s#^#file '$(pwd)/#;s#\$#'#" > out/parts.txt
GRADE="curves=all='0/0 0.08/0.08 0.3/0.225 0.6/0.495 0.9/0.86 1/1',unsharp=5:5:0.5"  # р15: нуль=нуль; повний рендер: L* 58→50.1, edge 23.3, crush 2.56, clip 1.71 (check_style 0 FAIL)
ffmpeg -loglevel error -y -f concat -safe 0 -i out/parts.txt -c copy out/nosound.mp4 &&
ffmpeg -loglevel error -y -i out/nosound.mp4 -i audio/mix.wav -vf "$GRADE" -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/zirka.mp4 || exit 1
echo "GUARD lines: $(cat out/chunks/*.log | grep -c GUARD)"; grep -h GUARD out/chunks/*.log | head -20
python3 ../../style/check_style.py out/zirka.mp4
