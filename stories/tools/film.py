"""Work on one film in independent parts, so that several processes share the four cores.

film.py <story> part <a> <b> [width]     render frames a..b-1 to out/parts/<width>/<a>-<b>.mp4 (kept when it exists)
film.py <story> join [width]             put the parts together, mix the sound, write out/<story>.mp4
film.py <story> dress <lang>             a film with LANGS is rendered without words; this paints one language (join calls it)
film.py <story> look <step> <a> <b>      one still every <step> s as a contact sheet out/look-<a>.jpg
film.py <story> check head|rim|feet|solid|film [i n]
"""
import json
import os
import runpy
import subprocess
import sys
from pathlib import Path
from time import monotonic

import cv2 as cv
import numpy as np

ENGINE = Path("/root/animation-engine")
sys.path.insert(0, str(ENGINE))
from engine import checks  # noqa: E402
from engine.audio import ffmpeg, mix  # noqa: E402
from engine.camera import metrics  # noqa: E402
from engine.renderer import Renderer  # noqa: E402



class Renderer(Renderer):
    """Fewer blur samples (QUICK in fast camera moves, SLOW elsewhere): one 1080p exposure costs 4-5 s without a video card."""
    SLOW, QUICK = int(os.environ.get("SLOW", 2)), int(os.environ.get("QUICK", 5))

    def draw(self, f, still=False):
        """A split film ("split" in the scene) shows frame f above and frame f + split below, each the middle half of its picture."""
        if not split or cmd == "check":
            return self.whole(f, still)
        if not getattr(self, "cropped", False):                # shade only the half that is seen
            for fb in (self.img, self.shaded, self.sheet, self.final):
                w, h = fb.size
                fb.scissor = 0, h // 4 - 24, w, h // 2 + 48
            self.cropped = True
        half = self.h // 4
        frame = np.vstack([self.lit(g, still)[half:half + self.h // 2] for g in (f, f + split)])
        if cmd != "part" or not space.get("LANGS"):
            space["titles"](frame, f / self.scene.fps)
        return frame

    def lit(self, f, still):
        frame = self.whole(f, still)
        space["shine"](frame, f / self.scene.fps)
        return frame

    def whole(self, f, still=False):
        now = f / self.scene.fps
        shot = self.scene.shot(f)
        fast = any(a <= now <= b for a, b in (*shot.fast, *shot.rush))
        self.todo = 1 if still else self.QUICK if fast else self.SLOW
        self.now, self.shutter = f, 0.253 if fast else 0.23
        frame = super().draw(f, still=True)
        if overlay:
            overlay(frame, now)
        if space.get("LANGS") and not split and cmd == "look":
            space["titles"](frame, now, space["LANGS"][0])
        return frame

    def _exposure(self, t, weight):
        for i in range(self.todo):
            super()._exposure((self.now + ((i + 0.5) / self.todo - 0.5) * self.shutter) / self.scene.fps, 1.0 / self.todo)


folder, cmd, *rest = Path(sys.argv[1]).resolve(), *sys.argv[2:]
space = runpy.run_path(str(folder / "scene.py"))
split = space.get("SPLIT", 0)                              # two stories at once: see Renderer.draw
scene, overlay = space["scene"], space.get("overlay")          # overlay(frame, t): 2D over the picture
words = [] if space.get("LANGS") else json.loads((folder / "words.json").read_text(encoding="utf-8"))   # LANGS: titles() paints them, see dress
out = folder / "out"
out.mkdir(exist_ok=True)
start = monotonic()


def encoder(path, w, extra=()):
    h = w * 16 // 9
    return [ffmpeg(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{w}x{h}", "-r", "30", "-i", "-", *extra, "-c:v", "libx264", "-preset", "fast",
            "-threads", "2", "-crf", "15", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(path)]


if cmd == "part":
    a, b = int(rest[0]), int(rest[1])
    w = int(rest[2]) if len(rest) > 2 else 1080
    b = min(b, split or len(scene.frames()))
    parts = out / "parts" / str(w)
    parts.mkdir(parents=True, exist_ok=True)
    path = parts / f"{a:05}-{b:05}.mp4"
    if path.exists() or a >= b:
        sys.exit(0)
    r = Renderer(scene, w, words)
    tmp = path.with_suffix(".tmp.mp4")
    with subprocess.Popen(encoder(tmp, w), stdin=subprocess.PIPE) as pipe:
        for f in range(a, b):
            pipe.stdin.write(r.draw(f).tobytes())
        pipe.stdin.close()
        if pipe.wait():
            raise RuntimeError("encode failed")
    tmp.replace(path)
    print(f"{path.name} {(monotonic() - start) / (b - a):.2f} s/frame", flush=True)
elif cmd == "join":
    w = int(rest[0]) if rest else 1080
    files = sorted((out / "parts" / str(w)).glob("?????-?????.mp4"))
    spans = [tuple(map(int, p.stem.split("-"))) for p in files]
    n = split or len(scene.frames())
    assert spans and spans[0][0] == 0 and spans[-1][1] == n and all(p[1] == q[0] for p, q in zip(spans, spans[1:])), spans
    wav = out / "mix.wav"
    if (folder / "mix.py").exists():                         # the story has its own mix with sounds from the library
        subprocess.run([sys.executable, str(folder / "mix.py")], check=True)
    else:
        mix(scene, folder / "voice.mp3", scene.frames(), wav)
    listing = out / "parts" / "list.txt"
    listing.write_text("".join(f"file '{p}'\n" for p in files))
    if space.get("LANGS"):
        jobs = [subprocess.Popen([sys.executable, __file__, str(folder), "dress", lang]) for lang in space["LANGS"]]
        assert not any([j.wait() for j in jobs]), "dress failed"
        sys.exit(0)
    dest = out / (f"{folder.name}.mp4" if w == 1080 else f"{folder.name}-{w}.mp4")
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing), "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dest)], check=True)
    from engine.review import decode
    print(dest, decode(dest))
elif cmd == "dress":
    lang, w, h = rest[0], 1080, 1920
    dest = out / f"{folder.name}-{lang}.mp4"
    read = subprocess.Popen([ffmpeg(), "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(out / "parts" / "list.txt"), "-vf", "scale=in_color_matrix=bt709", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
    last = ["-c:v", "libx264", "-preset", "medium", "-threads", "2", "-crf", "20", "-maxrate", "9M", "-bufsize", "18M", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
    write = subprocess.Popen([ffmpeg(), "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{w}x{h}", "-r", "30", "-i", "-", "-i", str(out / "mix.wav"), "-map", "0:v", "-map", "1:a", *last, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(dest)], stdin=subprocess.PIPE)
    n = 0
    while len(raw := read.stdout.read(w * h * 3)) == w * h * 3:
        frame = np.frombuffer(raw, "u1").reshape(h, w, 3).copy()
        space["titles"](frame, n / 30, lang)
        write.stdin.write(frame.tobytes())
        n += 1
    write.stdin.close()
    assert write.wait() == 0 and n == (split or len(scene.frames())), n
    print(dest, n, "frames")
elif cmd == "look":
    step, a, b = map(float, rest[:3])
    r = Renderer(scene, 540, words)
    ims = []
    for t in np.arange(a, b - 1e-6, step):
        f = min(round(t * 30), scene.frames()[-1])
        im = cv.resize(r.draw(f, still=True), (270, 480), interpolation=cv.INTER_AREA)
        cv.putText(im, f"{t:.2f}", (6, 18), cv.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv.LINE_AA)
        ims.append(im)
    while len(ims) % 8:
        ims.append(np.zeros_like(ims[0]))
    cv.imwrite(str(out / f"look-{a:g}.jpg"), np.vstack([np.hstack(ims[i:i + 8]) for i in range(0, len(ims), 8)]), [cv.IMWRITE_JPEG_QUALITY, 88])
elif cmd == "big":
    r = Renderer(scene, 1080, words)
    ims = [cv.resize(r.draw(min(round(float(t) * 30), scene.frames()[-1]), still=True), (720, 1280), interpolation=cv.INTER_AREA) for t in rest]
    cv.imwrite(str(out / f"big-{rest[0]}.jpg"), np.hstack(ims), [cv.IMWRITE_JPEG_QUALITY, 90])
elif cmd == "check":
    kind = rest[0]
    i, n = (int(rest[1]), int(rest[2])) if len(rest) > 2 else (0, 1)
    size = len(scene.frames())
    frames = range(size * i // n, size * (i + 1) // n)
    if kind == "head":
        r = Renderer(scene, 540, words)
        for s in scene.cast:
            checks._head(r, s)
    elif kind == "rim":
        r = Renderer(scene, 540, words)
        seen = []
        start_f = -(-frames.start // 6) * 6                     # the same frames whatever the parts are
        checks._rim(r, range(start_f, frames.stop), None, seen)
        import pickle
        (out / f"seen-{i}.pkl").write_bytes(pickle.dumps(seen))
    elif kind == "film":
        import pickle
        seen = [x for j in range(n) for x in pickle.loads((out / f"seen-{j}.pkl").read_bytes())]
        checks._film(scene, json.loads((folder / "script.json").read_text(encoding="utf-8")), words, seen)
        checks._report("cuts", "whole film", len(scene.shots) - 1 <= scene.max_cuts, f"{len(scene.shots) - 1} cuts")
    elif kind == "solid":
        r = Renderer(scene, 540, words)
        checks._solid(r, frames)
    elif kind == "feet":
        worst = {}
        for shot in scene.shots:
            span = scene.frames(shot.name)
            if i == 0:
                v = metrics(shot, np.array(span) / 30)
                checks._report("camera", shot.name, v["isolated_jerk_pct"] < 5 and v["isolated_rotation_deg"] < 0.1, f"rotation {v['rotation_step_degrees']:.2f} deg/frame, isolated {v['isolated_jerk_pct']:.3f}% / {v['isolated_rotation_deg']:.4f} deg")
            part = range(max(span.start, frames.start), min(span.stop, frames.stop))
            for row in checks._contacts(scene, shot, part) if len(part) else ():
                e = max(row["heel_px"], row["toe_px"])
                key = row["actor"]
                if e > worst.get(key, (0,))[0]:
                    worst[key] = (round(float(e), 2), round(row["frame"] / 30, 2))
        checks._report("feet", f"part {i}", all(v[0] < 2 for v in worst.values()), str(worst))
print(f"{cmd} {' '.join(rest)}: {monotonic() - start:.0f} s", flush=True)
