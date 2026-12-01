#!/bin/bash
# [р9] Проксі-прохід перед повним рендером (STYLE §14.2).
# Увесь фільм у 270×480 (3 потоки → ~16 хв на 64 с, замість ~2 год повного) → усі сторожі на КОЖНОМУ кадрі
# + монтажні метрики (довгі плани, порожні кадри, склейки) ще до 2-годинного рендеру.
# «Люся і Василь»: 3 цикли перерендеру (≈ 4 год) через GUARD і «плани > 4 с», які проксі ловить за 16 хв.
# usage: style/proxy.sh films/<назва> TOTAL_FRAMES
# Чекати на нього: pgrep -f "node render[.]js" (шаблон з [.] не ловить сам себе — р9).
set -e
S=$(cd "$(dirname "$0")" && pwd)
F=$(cd "$1" && pwd); TOTAL=$2; J=3; cd "$F"; mkdir -p out/proxy; rm -f out/proxy/*
export NODE_PATH=$(npm root -g)
STEP=$(( (TOTAL + J - 1) / J ))
for ((s=0; s<TOTAL; s+=STEP)); do e=$((s+STEP-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1))
  node render.js out/proxy/p$(printf %05d $s).mp4 270 480 --from $s --to $e > out/proxy/p$(printf %05d $s).log 2>&1 & done
wait
ls out/proxy/p*.mp4 | sed "s#^#file '$F/#;s#\$#'#;s#$F/$F#$F#" > out/proxy/parts.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i out/proxy/parts.txt -i audio/mix.wav -c:v libx264 -crf 23 -c:a aac -shortest out/proxy/proxy.mp4
echo "PROXY GUARD lines: $(cat out/proxy/*.log | grep -c GUARD || true)"; grep -h GUARD out/proxy/*.log | head -30 || true
# Формат (1080×1920), деталізація й тон на проксі не рахуються — їх міряють пробні кадри. Тут читати: сторожі, «Плани > 4 с», порожні кадри, склейки, рух камери.
python3 "$S/check_style.py" out/proxy/proxy.mp4 | grep -E "Монтаж|Плани|Порожні кадри|склейок|Медіана|Камера не стоїть|Рух камери|FAIL|Підсумок" || true
