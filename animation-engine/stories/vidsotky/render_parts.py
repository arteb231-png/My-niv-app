"""Resumable render for machines without a GPU: python render_parts.py WORKER WORKERS [SECONDS], then `join`. WIDTH=540 makes a draft.
Every worker takes the next piece nobody is making, so all of them finish together."""
import json, os, runpy, subprocess, sys, time
from pathlib import Path
here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parents[1]), str(here)]
from engine.audio import ffmpeg
from engine.renderer import Renderer
from engine.review import decode, sheet
CHUNK, W = 24, int(os.environ.get("WIDTH", 1080))
parts = here / f".cache/parts{W}"
parts.mkdir(parents=True, exist_ok=True)
scene = runpy.run_path(str(here / "scene.py"))["scene"]
N = len(scene.frames())
starts = range(0, N, CHUNK)
if sys.argv[1] == "join":
    missing = [a for a in starts if not (parts / f"{a:05}.mp4").exists()]
    if missing:
        sys.exit(f"missing parts: {missing}")
    import mix
    (parts / "list.txt").write_text("".join(f"file '{a:05}.mp4'\n" for a in starts))
    mix.write(parts / "mix.wav")
    out = here / ("out/chotyry-vidsotky.mp4" if W == 1080 else f"out/draft{W}.mp4")
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-f", "concat", "-i", str(parts / "list.txt"), "-i", str(parts / "mix.wav"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(out)], check=True)
    print(decode(out)); sys.exit()
k, n = map(int, sys.argv[1:3])
limit = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
words = json.loads((here / "words.json").read_text(encoding="utf-8"))
r, t0, done = Renderer(scene, W, words), time.time(), 0


def mine(a):
    """Take a piece: a file with the owner's process id, which only one process can put in place."""
    mark, me = parts / f"{a:05}.taken", parts / f"{os.getpid()}.me"
    me.write_text(str(os.getpid()))
    for _ in range(2):
        try:
            os.link(me, mark)
            return True
        except FileExistsError:
            try:
                os.kill(int(mark.read_text()), 0)
                return False  # its owner is alive
            except (OSError, ValueError):
                mark.unlink(missing_ok=True)
    return False


for a in starts if limit > 1e8 else list(starts)[k::n]:
    dst = parts / f"{a:05}.mp4"
    if dst.exists() or not mine(a):
        continue
    tmp = parts / f"{a:05}.tmp.mp4"
    p = subprocess.Popen([ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{W}x{W*16//9}", "-r", "30", "-i", "-", "-c:v", "libx264",
        "-preset", "fast", "-threads", "1", "-crf", "15", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
        "-color_trc", "bt709", "-video_track_timescale", "15360", str(tmp)], stdin=subprocess.PIPE)
    for f in range(a, min(N, a + CHUNK)):
        p.stdin.write(r.draw(f).tobytes()); done += 1
        if time.time() - t0 > limit:
            p.kill(); print(f"{(time.time()-t0)/done:.2f} s/frame"); sys.exit()
    p.stdin.close()
    if p.wait():
        sys.exit("encode failed")
    tmp.replace(dst)
    (parts / f"{a:05}.taken").unlink(missing_ok=True)
    print(f"{a} {(time.time()-t0)/done:.2f} s/frame", flush=True)
(parts / f"{os.getpid()}.me").unlink(missing_ok=True)
