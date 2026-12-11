#!/bin/sh
# One command: picture (headless Chrome, frame by frame) → sound (numpy) → mux.
# Needs the Lemo-Opuscar library (setup.sh deps) for the frame renderer and the sfx helpers.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh "$HERE/mux.sh"
