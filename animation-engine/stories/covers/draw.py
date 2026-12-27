"""Draw the pictures without words: python stories/covers/draw.py WIDTH [1 2 3 4]  ->  stories/covers/.cache/plainN-WIDTH.png"""
import runpy
import sys
from pathlib import Path

import cv2

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parents[1])]
from engine.renderer import Renderer  # noqa: E402

s = runpy.run_path(str(here / "scene.py"))
width = int(sys.argv[1])
r = Renderer(s["scene"], width)
(here / ".cache").mkdir(exist_ok=True)
for n in map(int, sys.argv[2:] or "1234"):
    f = round((10 * (n - 1) + s["LOOK"]) * 30)
    cv2.imwrite(str(here / ".cache" / f"plain{n}-{width}.png"), r.draw(f, still=True))
    print(n, flush=True)
