"""Renders the film in parallel parts. The frames are the ones `engine render` draws.

Run from the engine folder: xvfb-run -a python <this file> [draft|preview|final] [workers]
"""

import json
import os
import runpy
import subprocess
import sys
from pathlib import Path
from time import monotonic

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
WIDTH = dict(draft=540, preview=1080, final=2160)
CODEC = ["-c:v", "libx264", "-vf", "scale=out_color_matrix=bt709,format=yuv420p",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


def film():
    return runpy.run_path(str(HERE / "scene.py"))["scene"]


def part(quality, index, count, dest):
    from engine.audio import ffmpeg
    from engine.renderer import Renderer
    from engine.voice import _validate

    scene = film()
    frames = scene.frames()
    a, b = (len(frames) * k // count for k in (index, index + 1))
    words = _validate(json.loads((HERE / "words.json").read_text(encoding="utf-8-sig")))
    r = Renderer(scene, WIDTH[quality], words)
    cmd = [ffmpeg(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{r.w}x{r.h}",
           "-r", str(scene.fps), "-i", "-", *CODEC, "-preset", "fast", "-threads", "1", "-crf", "17" if quality == "draft" else "14", dest]
    start = monotonic()
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as pipe:
        for i, f in enumerate(frames[a:b]):
            if i % 30 == 0:
                print(f"part {index}: {i}/{b - a} | {monotonic() - start:.0f}s", flush=True)
            pipe.stdin.write(r.draw(f).tobytes())
        pipe.stdin.close()
        if pipe.wait():
            raise RuntimeError("H.264 encode failed")


def main(quality="draft", workers=4):
    from engine.audio import ffmpeg, mix
    from engine.review import decode

    start = monotonic()
    tmp = HERE / ".cache" / quality
    tmp.mkdir(parents=True, exist_ok=True)
    parts = [tmp / f"part-{i}.mp4" for i in range(workers)]
    env = dict(os.environ, LP_NUM_THREADS="1", OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
    jobs = [subprocess.Popen([sys.executable, __file__, "part", quality, str(i), str(workers), str(p)], env=env) for i, p in enumerate(parts)]
    if any([j.wait() for j in jobs]):
        raise SystemExit("a part failed")
    scene = film()
    mix(scene, HERE / "voice.mp3", scene.frames(), tmp / "mix.wav")
    (tmp / "list.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
    out = HERE / "out" / f"{quality}.mp4"
    partial = out.with_suffix(".partial.mp4")
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-f", "concat", "-i", str(tmp / "list.txt"), "-i", str(tmp / "mix.wav"), "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(partial)], check=True)
    levels = decode(partial)
    if levels["peak_dbtp"] > -1:
        raise SystemExit("True peak exceeds -1 dBTP")
    partial.replace(out)
    print(out, len(scene.frames()), "frames", levels, f"{monotonic() - start:.0f}s")


if __name__ == "__main__":
    if sys.argv[1:2] == ["part"]:
        part(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5])
    else:
        main(*(sys.argv[1:2] or ["draft"]), *(int(x) for x in sys.argv[2:3]))
