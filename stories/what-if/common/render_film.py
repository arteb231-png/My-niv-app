"""Renders the film in parallel parts. The frames are the ones `engine render` draws.

Run from the engine folder: xvfb-run -a python <this file> <episode folder> [draft|preview|final] [shot ...]
Naming shots renders only those again and keeps the finished pieces of the others.
The word "missing" just continues an interrupted render.
"""

import json
import os
import runpy
import subprocess
import sys
from pathlib import Path
from time import monotonic

HERE = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()  # the episode
sys.path.insert(0, str(Path.cwd()))
WIDTH = dict(draft=540, preview=1080, final=2160)
CODEC = ["-c:v", "libx264", "-vf", "scale=out_color_matrix=bt709,format=yuv420p",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]


def film():
    return runpy.run_path(str(HERE / "scene.py"))["scene"]


def pieces(scene, size=120):
    """Shots cut into pieces of at most `size` frames, in film order: (shot, first, last + 1)."""
    out = []
    for shot in scene.shots:
        r = scene.frames(shot.name)
        n = -(-len(r) // size)
        out += [(shot.name, r.start + len(r) * k // n, r.start + len(r) * (k + 1) // n) for k in range(n)]
    return out


def path(folder, piece):
    return folder / "{}-{:05}-{:05}.mp4".format(*piece)


def part(quality, folder, todo):
    from engine.audio import ffmpeg
    from engine.renderer import Renderer
    from engine.voice import _validate

    scene = film()
    words = _validate(json.loads((HERE / "words.json").read_text(encoding="utf-8-sig")))
    r = Renderer(scene, WIDTH[quality], words)
    start = monotonic()
    for piece in todo:
        dest = path(Path(folder), piece)
        half = dest.with_suffix(".partial.mp4")
        cmd = [ffmpeg(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{r.w}x{r.h}",
               "-r", str(scene.fps), "-i", "-", *CODEC, "-preset", "fast", "-threads", "1", "-crf", "17" if quality == "draft" else "14", str(half)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as pipe:
            for f in range(*piece[1:]):
                pipe.stdin.write(r.draw(f).tobytes())
            pipe.stdin.close()
            if pipe.wait():
                raise RuntimeError("H.264 encode failed")
        half.replace(dest)
        print(f"{dest.name} | {monotonic() - start:.0f}s", flush=True)


def main(quality="draft", *names, workers=4):
    from engine.audio import ffmpeg, mix
    from engine.review import decode

    start = monotonic()
    tmp = HERE / ".cache" / quality
    tmp.mkdir(parents=True, exist_ok=True)
    scene = film()
    unknown = set(names) - {s.name for s in scene.shots} - {"missing"}
    if unknown:
        raise SystemExit(f"unknown shots: {unknown}")
    every = pieces(scene)
    todo = [p for p in every if not names or p[0] in names or not path(tmp, p).exists()]
    parts = [path(tmp, p) for p in every]
    env = dict(os.environ, LP_NUM_THREADS="1", OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
    jobs = [subprocess.Popen([sys.executable, __file__, str(HERE), "part", quality, str(tmp), json.dumps(todo[k::workers])], env=env)
            for k in range(workers) if todo[k::workers]]
    if any([j.wait() for j in jobs]):
        raise SystemExit("a part failed")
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
    if sys.argv[2:3] == ["part"]:
        part(sys.argv[3], sys.argv[4], json.loads(sys.argv[5]))
    else:
        main(*sys.argv[2:])
