#!/bin/sh
# Rebuild "Dot's Color Garden — Ep. 1" from source.
# Needs: Lemo-Opuscar library at $LIB (core deps + music tier, sample packs vsco2ce/vcsl/freepats),
#        Node 18+, ffmpeg 7+ (TECHNIQUE.md), Chromium for Playwright (PLAYWRIGHT_CHROME).
set -e
LIB="${LIB:-$HOME/lemo-opuscar}"; PY="$LIB/.venv/bin/python"
cd "$(dirname "$0")/src"
# 3D assets are linked from the library (Poly Haven, CC0)
mkdir -p assets
for f in lythwood_lounge_2k.hdr walnut_diff.jpg walnut_nor.jpg walnut_rough.jpg desk_lamp_arm_01 tea_set_01; do
  [ -e "assets/$f" ] || ln -s "$LIB/core/assets/polyhaven/$f" "assets/$f" 2>/dev/null || true
done
[ -d node_modules ] || npm install
"$PY" "$LIB/core/audio/sampler.py" --need score.py   # fetch sample packs before the long render
node render.mjs events                 # sound events → events.json
node render.mjs video "${WORKERS:-4}"  # picture → out/seg_*.mp4
ffmpeg -y -loglevel error -f concat -safe 0 -i out/list.txt -c copy out/video.mp4
"$PY" score.py                         # original score → music/score.wav
"$PY" mix.py out/mix.wav               # voice + score + sfx + ambience
sh "$LIB/core/render/mux.sh" out/video.mp4 out/mix.wav ../dots-color-garden-ep01.mp4 30
