#!/usr/bin/env bash
# Stills in two parallel halves: stills.sh OUTNAME t t t ...
cd "$(dirname "$0")/../.."; name=$1; shift
.venv/bin/python - "$name" "$@" <<'P'
import sys, runpy, json, time
sys.argv, args = ['x'], sys.argv[1:]
import cv2 as cv
from engine.renderer import Renderer
from engine.review import grid
s = runpy.run_path('stories/vidsotky/scene.py')['scene']
r = Renderer(s, 540, json.load(open('stories/vidsotky/words.json')))
grid([(t + 's', cv.resize(r.draw(min(round(float(t)*30), s.frames()[-1]), still=True), (360, 640), interpolation=cv.INTER_AREA)) for t in args[1:]], __import__('pathlib').Path(f'stories/vidsotky/out/{args[0]}.jpg'), 5)
P
