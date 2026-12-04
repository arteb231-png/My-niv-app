#!/bin/bash
# Збірка після чанкового рендеру: склейка шматків → звук → перевірка (STYLE §14.2 р8).
# «Ваша черга»: тон — крива після рендеру (крах і вибиті пікселі).
cd "$(dirname "$0")"
NEED=$(( (800 + 119) / 120 ))
while pgrep -f "node render[.]js|/bin/bash ./render_chunks" >/dev/null; do sleep 20; done
n=$(ls out/chunks/c*.mp4 | grep -vc tmp); [ "$n" -ge "$NEED" ] || { echo "only $n of $NEED chunks"; exit 1; }
ls out/chunks/c*.mp4 | grep -v tmp | sed "s#^#file '$(pwd)/#;s#\$#'#" > out/parts.txt
GRADE="curves=all='0/0.022 0.5/0.5 0.96/0.955 0.985/0.985 1/1'"  # 3 tone rounds: crush 3.19→2.52, clip 2.85→2.5
ffmpeg -loglevel error -y -f concat -safe 0 -i out/parts.txt -c copy out/nosound.mp4 &&
ffmpeg -loglevel error -y -i out/nosound.mp4 -i audio/mix.wav -vf "$GRADE" -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest out/cherga.mp4 || exit 1
echo "GUARD lines: $(cat out/chunks/*.log | grep -c GUARD)"; grep -h GUARD out/chunks/*.log | head -20
python3 ../../style/check_style.py out/cherga.mp4
