#!/bin/sh
# Одна команда: кадри → звук → мастер.  LIB = тека бібліотеки lemo-opuscar (рендер-інструменти й three.js).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the lemo-opuscar folder (git clone https://github.com/lemomo-ai/lemo-opuscar)"; exit 1; }
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers 3 --size 720x1280 --out "$HERE/out/video.mp4"
python3 "$HERE/mix.py"
sh "$HERE/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/potvorne-derevo.mp4"
# Озвучка вже лежить в audio/ (Piper uk_UA «lada», див. tts/README.md); перегенерувати: tts/tts_uk.py
