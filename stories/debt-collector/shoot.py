"""Stills and films. shoot.py still <sequence> <seconds...> | shoot.py render <sequence> <first> <last> <file> [fps]"""

import importlib
import sys
import time
from pathlib import Path

import fast
import numpy as np
from fast import Fast
import cv2 as cv
import json

HERE = Path(__file__).parent


def studio(name, captions=True, size=(1080, 1920)):
    mod = importlib.import_module(f"seq_{name}")
    seq = mod.seq
    words = [w for w in json.loads((HERE / "words.json").read_text()) if seq.start - .01 <= w["s"] < seq.end]
    words = [dict(w, s=w["s"] - seq.start, e=w["e"] - seq.start) for w in words]
    return seq, Fast(mod.scene, words, size, size, captions)


def still(name, times, out, cols=4):
    seq, r = studio(name)
    ims, spent = [], []
    for t in times:
        a = time.time()
        im = r.draw(round(min(t, seq.length - .04) * r.scene.fps))
        spent.append(time.time() - a)
        im = cv.resize(im, (540, 960), interpolation=cv.INTER_AREA)
        cv.putText(im, f"{t:.1f}", (8, 34), cv.FONT_HERSHEY_SIMPLEX, 1.0, (0, 0, 0), 6, cv.LINE_AA)
        cv.putText(im, f"{t:.1f}", (8, 34), cv.FONT_HERSHEY_SIMPLEX, 1.0, (90, 230, 255), 2, cv.LINE_AA)
        ims.append(im)
    while len(ims) % cols:
        ims.append(np.zeros_like(ims[0]))
    grid = np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)])
    cv.imwrite(out, grid, [cv.IMWRITE_JPEG_QUALITY, 88])
    print(name, "stills", len(times), "average", round(float(np.mean(spent[1:] or spent)), 2), "s")


def render(name, first, last, out, fps=30):
    import subprocess
    seq, r = studio(name)
    r.scene.fps = fps
    tmp = Path(out).with_suffix(".part.mp4")
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", "1080x1920", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-threads", "1", "-pix_fmt", "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    for f in range(first, last):
        p.stdin.write(r.draw(f).tobytes())
    p.stdin.close()
    if p.wait() == 0:
        tmp.rename(out)


if __name__ == "__main__":
    kind, name, *rest = sys.argv[1:]
    if kind == "still":
        still(name, [float(x) for x in rest[1:]], rest[0])
    else:
        render(name, int(rest[0]), int(rest[1]), rest[2], int(rest[3]) if len(rest) > 3 else 30)
