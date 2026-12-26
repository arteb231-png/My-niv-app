"""Рендер частинами: кілька процесів малюють різні відрізки, потім шматки склеюються без перекодування.
.venv/bin/python ../stories/undo/render_parts.py preview 3        (з теки animation-engine)
Готові шматки лишаються в out/parts-*, тож перерваний рендер продовжується з того ж місця."""

import json
import runpy
import subprocess
import sys
from pathlib import Path
from time import monotonic

HERE = Path(__file__).parent
WIDTH = {"draft": 540, "preview": 1080, "final": 2160}
STEP = 24
# Проміжків для розмиття руху в 1080p: 5 (як у рушії) у швидких місцях, 3 деінде. На око різниці нема, а рендер на третину коротший.
QUICK = ((0.0, 1.4), (4.8, 5.6), (8.2, 8.9), (11.7, 12.4), (13.9, 15.0), (16.8, 17.2), (26.3, 27.2), (32.7, 33.3), (36.2, 40.0))


def draw(r, f):
    """Renderer.draw з ощадливішим розмиттям руху."""
    import cv2 as cv
    import numpy as np
    from engine.export import caption

    fps = r.scene.fps
    if r.w != 1080 or any(a <= f / fps <= b for a, b in QUICK):
        return r.draw(f)
    r.final.use()
    r.final.clear()
    r._select(r.scene.shot(f), f / fps)
    for i in range(3):
        r._exposure((f + ((i + 0.5) / 3 - 0.5) * 0.23) / fps, 1 / 3)
    arr = np.frombuffer(r.final.read(components=3), dtype="u1").reshape(r.final.height, r.final.width, 3)
    frame = cv.resize(arr, (r.w, r.h), interpolation=cv.INTER_AREA)[::-1, :, ::-1].copy()
    caption(frame, f / fps + r.scene.audio_start, r.words)
    return frame


def encode(w, dest):
    from engine.audio import ffmpeg

    return [ffmpeg(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{w}x{w * 16 // 9}", "-r", "30", "-i", "-",
            "-c:v", "libx264", "-preset", "fast", "-threads", "2", "-crf", "17" if w == 540 else "14", "-vf", "scale=out_color_matrix=bt709,format=yuv420p",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(dest)]


def worker(quality, mine, count):
    from engine.renderer import Renderer

    scene = runpy.run_path(str(HERE / "scene.py"))["scene"]
    assert scene.fps == 30
    words = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
    out = HERE / "out" / f"parts-{quality}"
    r = Renderer(scene, WIDTH[quality], words)
    total, start = len(scene.frames()), monotonic()
    for a in range(mine * STEP, total, count * STEP):
        dest = out / f"{a:05}.mp4"
        if dest.exists():
            continue
        part = dest.with_suffix(".tmp.mp4")
        with subprocess.Popen(encode(r.w, part), stdin=subprocess.PIPE) as pipe:
            for f in range(a, min(a + STEP, total)):
                pipe.stdin.write(draw(r, f).tobytes())
            pipe.stdin.close()
            if pipe.wait():
                raise RuntimeError("encode failed")
        part.replace(dest)
        print(f"worker {mine}: {a} | {monotonic() - start:.0f}s", flush=True)


def main(quality, count):
    from engine.audio import ffmpeg

    out = HERE / "out" / f"parts-{quality}"
    out.mkdir(parents=True, exist_ok=True)
    jobs = [subprocess.Popen([sys.executable, __file__, quality, str(count), str(i)]) for i in range(count)]
    if any([j.wait() for j in jobs]):
        sys.exit("worker failed")
    parts = sorted(p for p in out.glob("?????.mp4"))
    (out / "list.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
    dest = HERE / "out" / f"{quality}.mp4"
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(out / "list.txt"), "-i", str(HERE / "voice.mp3"),
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-bsf:v", "setts=pts=PTS:dts=N*512-1024",  # рівні мітки: останній шматок лише з двох кадрів
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dest)], check=True)
    print(dest)


if __name__ == "__main__":
    sys.path.insert(0, str(HERE.parents[1] / "animation-engine"))
    quality, count = sys.argv[1], int(sys.argv[2])
    worker(quality, int(sys.argv[3]), count) if len(sys.argv) > 3 else main(quality, count)
