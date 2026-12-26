"""Resumable render for a machine without a GPU, from the engine folder:

    WIDTH=540 python stories/treiler2/render_parts.py 0 2 &  python stories/treiler2/render_parts.py 1 2 &   (workers)
    WIDTH=540 python stories/treiler2/render_parts.py join                                                  (picture only)

Workers take pieces of 24 frames in turn; a finished piece is kept. SAMPLES is the number of exposures of one frame (twice as many while the camera is fast).
"""
import os
import runpy
import subprocess
import sys
import time
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parents[1])]
import json  # noqa: E402

from engine.audio import ffmpeg  # noqa: E402
from engine.renderer import Renderer  # noqa: E402

CHUNK, W, K, STEP = 24, int(os.environ.get("WIDTH", 1080)), int(os.environ.get("SAMPLES", 0)), int(os.environ.get("STEP", 1))
parts = here / f".cache/parts{W}-{K}-{STEP}"
parts.mkdir(parents=True, exist_ok=True)
scene = runpy.run_path(str(here / "scene.py"))["scene"]
starts = range(0, len(scene.frames()), CHUNK)

if sys.argv[1] == "join":
    missing = [a for a in starts if not (parts / f"{a:05}.mp4").exists()]
    if missing:
        sys.exit(f"missing parts: {missing}")
    (parts / "list.txt").write_text("".join(f"file '{a:05}.mp4'\n" for a in starts))
    out = here / "out" / f"picture{W}.mp4"
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-f", "concat", "-i", str(parts / "list.txt"), "-c", "copy", str(out)], check=True)
    sys.exit(print(out))

k, n = map(int, sys.argv[1:3])
words = json.loads((here / "words.json").read_text(encoding="utf-8"))
r, t0, done = Renderer(scene, W, words), time.time(), 0


def draw(f):
    if not K:
        return r.draw(f)
    # The same exposure as Renderer.draw with another number of samples.
    from engine.export import caption
    from engine.camera import project
    import cv2 as cv
    import numpy as np

    r.final.use(); r.final.clear()
    r._select(scene.shot(f), f / scene.fps)
    look = lambda t: scene.shot(f).spline(t)
    a, b = (project(look((f + s) / scene.fps)) for s in (-0.5, 0.5))
    fast = np.linalg.norm(a[0] - b[0]) + 9 * np.linalg.norm(a[1][:, 2] - b[1][:, 2]) > 0.2
    n = K * 2 if fast and K > 1 else K
    for i in range(n):
        r._exposure((f + ((i + 0.5) / n - 0.5) * (0.23 if n > 1 else 0)) / scene.fps, 1.0 / n)
    a = np.frombuffer(r.final.read(components=3), "u1").reshape(r.final.height, r.final.width, 3)
    a = cv.resize(a, (r.w, r.h), interpolation=cv.INTER_AREA)[::-1, :, ::-1].copy()
    caption(a, f / scene.fps + scene.audio_start, words)
    return a


for a in list(starts)[k::n]:
    dst = parts / f"{a:05}.mp4"
    if dst.exists():
        continue
    tmp = parts / f"{a:05}.tmp.mp4"
    p = subprocess.Popen([ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{W}x{W * 16 // 9}", "-r", "30", "-i", "-", "-c:v", "libx264",
                          "-preset", "medium", "-threads", "2", "-crf", "16", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
                          "-color_trc", "bt709", "-video_track_timescale", "15360", str(tmp)], stdin=subprocess.PIPE)
    for f in range(a, min(len(scene.frames()), a + CHUNK)):
        if (f - a) % STEP == 0:
            image = draw(f).tobytes()
        p.stdin.write(image)
        done += 1
    p.stdin.close()
    if p.wait():
        sys.exit("encode failed")
    tmp.replace(dst)
    print(f"{a} {(time.time() - t0) / done:.2f} s/frame", flush=True)
