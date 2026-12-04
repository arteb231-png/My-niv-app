#!/usr/bin/env bash
# «Я тільки… зайду на хвилинку до мами»: збірка сторінки, кадри, звук (голос + музика/ефекти), MP4.
# ./build.sh                  — 720×1280
# ./build.sh --w 1080 --h 1920
set -euo pipefail
cd "$(dirname "$0")"
[ -e node_modules ] || ln -s ../emu/node_modules node_modules
node bundle.mjs
rm -rf frames; node render.mjs --out frames "$@"
./mix.sh
ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.jpg -i audio.m4a -c:a copy -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -shortest ../mama.mp4
echo "готово: fil../mama.mp4"
