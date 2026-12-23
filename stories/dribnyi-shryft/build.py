"""Збирання фільму: рендер шматками, титри, кольорокорекція, звук.

  python build.py still 1.2 3.4 ...      кадри для перевірки -> out/grid.jpg
  python build.py join                  шматки + out/mix.wav -> out/dribnyi-shryft-draft.mp4
  python build.py work                  рендер шматків, яких ще немає (можна кількома процесами одразу)
"""
import json
import subprocess
import sys
import time
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), "/root/animation-engine"]

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import scene as film
from engine.core import ease
from engine.camera import project
from engine.core import Mesh
from engine.renderer import Renderer as EngineRenderer
from engine.review import grid

WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
KEY = {"нею", "ланцюги", "всміхається", "чума", "прямому", "ефірі", "ланцюг", "біжить", "дрони", "страчено", "вирок", "провини", "немає", "підпис", "власний", "згоден",
       "дрібний", "шрифт", "особисто", "він", "сто", "темрява", "дев'яносто", "дев'ять"}
RED_AT = {"він": (61.9, 62.6), "сто": (63.4, 63.7), "вирок": (41.5, 42.4), "немає": (45, 46), "підпис": (46, 47)}


class Culled:
    """Статична сцена, порізана на квадрати: малюються лише ті, що в кадрі. Картинка та сама."""

    def __init__(self, r, cell=7.0):
        m = Mesh()
        film.world(m)
        v, i = m.pack()
        tri = i.reshape(-1, 3)
        p = v[:, :3] if v.dtype.names is None else np.stack([v["pos"][:, k] for k in range(3)], 1)
        c = p[tri].mean(1)
        key = np.floor(c[:, 0] / cell).astype(int) * 4096 + np.floor(c[:, 2] / cell).astype(int)
        order = np.argsort(key, kind="stable")
        tri, key = tri[order], key[order]
        cut = np.r_[0, np.where(np.diff(key))[0] + 1, len(key)]
        self.start, self.count = cut[:-1] * 3, np.diff(cut) * 3
        box = [(p[tri[a:b].ravel()].min(0), p[tri[a:b].ravel()].max(0)) for a, b in zip(cut, cut[1:])]
        lo, hi = np.array([x[0] for x in box]), np.array([x[1] for x in box])
        self.corners = np.stack([np.where([k & 1, k & 2, k & 4], hi, lo) for k in range(8)], 1)
        self.vao, self.vp = r.land[0], None
        old = self.vao.index_buffer
        old.write(tri.astype("i4").tobytes())

    def render(self):
        q = np.concatenate([self.corners, np.ones((*self.corners.shape[:2], 1))], 2) @ self.vp.T
        w = q[..., 3:]
        out = (q[..., :2] > w).all(1).any(1) | (q[..., :2] < -w).all(1).any(1) | (w[..., 0] < 0.02).all(1)
        near = np.maximum(q[..., 3].min(1), 0)
        for k in np.argsort(near):  # спершу ближні: далекі пікселі за ними не рахуються
            if not out[k]:
                self.vao.render(vertices=int(self.count[k]), first=int(self.start[k]))


class Renderer(EngineRenderer):
    def __init__(self, scene, width=540, cull=True):
        super().__init__(scene, width)
        if cull:
            self.land = (Culled(self), self.land[1])

    def _exposure(self, t, weight):
        if isinstance(self.land[0], Culled):
            self.land[0].vp = project(self.current.spline(t))[3]
        super()._exposure(t, weight)


# --- титри: вузький гротеск, великі літери ---
@lru_cache(None)
def label(text, red):
    f = ImageFont.truetype(str(HERE / "fonts" / "Oswald.ttf"), 200)
    x0, y0, x1, y1 = f.getbbox(text, stroke_width=14)
    im = Image.new("RGBA", (x1 - x0 + 40, 330))
    base = 40
    sh = Image.new("RGBA", im.size)
    ImageDraw.Draw(sh).text((20 - x0, base - 20), text, font=f, fill=(0, 0, 0, 235), stroke_width=20, stroke_fill=(0, 0, 0, 235))
    a = np.array(sh)
    a[:, :, 3] = cv.GaussianBlur(a[:, :, 3], (0, 0), 7)
    im = Image.fromarray(a)
    ImageDraw.Draw(im).text((20 - x0, base - 20), text, font=f, fill=(255, 46, 38, 255) if red else (246, 243, 236, 255), stroke_width=7, stroke_fill=(8, 6, 9, 255))
    return np.array(im)


def cards():
    """Титри: одне слово за раз; прийменники й частки йдуть разом із наступним словом."""
    out, held, start = [], [], None
    for w in WORDS:
        bare = w["w"].strip("«».,!?:")
        start = w["s"] if start is None else start
        if (len(bare) <= 2 or bare.lower() in ("к'ю-ар", "під")) and w["w"][-1] not in ".,!?:»" and w["w"].lower() != "він":
            held.append("QR" if "ю-ар" in bare else bare)
            continue
        low = bare.lower()
        red = low in KEY and (low not in RED_AT or RED_AT[low][0] <= w["s"] <= RED_AT[low][1])
        text = " ".join([*held, bare]).upper().replace("QR ", "QR-")
        out.append((start, w["e"], text, red))
        held, start = [], None
    return out


CARDS = cards()


def caption(frame, t):
    c = next((c for c in reversed(CARDS) if c[0] <= t + 0.016), None)
    if c is None or t > c[1] + 0.28 or film.T_BLACK < t < 65.6 or 55.98 < t < 59.2:  # дрібний шрифт читають просто з екрана
        return
    word, red = c[2], c[3]
    im = label(word, red)
    H, W = frame.shape[:2]
    dt = t - c[0]
    pop = 1.10 - 0.10 * ease(0, 0.09, dt)
    s = min(W * 0.00070, W * 0.84 / im.shape[1]) * pop
    w, h = max(1, round(im.shape[1] * s)), max(1, round(im.shape[0] * s))
    d = cv.resize(im, (w, h), interpolation=cv.INTER_AREA)
    x, y = (W - w) // 2, int(0.755 * H) - h // 2
    roi = frame[y : y + h, x : x + w].astype(np.float32)
    k = d[:, :, 3:].astype(np.float32) / 255 * min(1, 0.35 + dt / 0.05)
    frame[y : y + h, x : x + w] = roi + k * (d[:, :, 2::-1].astype(np.float32) - roi)


# --- кольорокорекція: глибокі тіні, холодні півтони, легке зерно ---
def grade(frame, f):
    H, W = frame.shape[:2]
    x = frame.astype(np.float32) / 255
    y = x @ np.array([0.0722, 0.7152, 0.2126], np.float32)
    x = y[..., None] + (x - y[..., None]) * 0.93
    x = np.clip(x, 0, 1)
    x = x**1.06
    x = x + 0.20 * (x * x * (3 - 2 * x) - x)
    x = np.clip((x - 0.018) * 1.06, 0, 1)
    x += (np.float32([0.010, 0.002, -0.004]) * (1 - y[..., None]) ** 3)
    x *= vignette(H, W)
    n = np.random.default_rng(f).normal(0, 1, (H // 2, W // 2)).astype(np.float32)
    x += cv.resize(n, (W, H), interpolation=cv.INTER_LINEAR)[..., None] * 0.011
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)


@lru_cache(None)
def vignette(H, W):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = ((xx / W - 0.5) * 1.15) ** 2 + ((yy / H - 0.47)) ** 2
    return (1 - 0.95 * np.clip(r - 0.10, 0, 1) ** 1.1)[..., None]


def lids(frame, t):
    """Темрява після удару і повіки, що розплющуються."""
    H, W = frame.shape[:2]
    if film.T_BLACK <= t < 66.62 or t >= 74.62:
        frame[:] = 0
        return
    if 66.62 <= t < 68.0:
        k = 0.30 * ease(66.62, 66.95, t) * (1 - ease(67.0, 67.15, t)) + ease(67.2, 67.75, t)
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        bend = 1 - 0.55 * ((xx / W - 0.5) * 2) ** 2
        half = k * 0.95 * bend
        d = half - np.abs(yy / H - 0.46)
        a = np.clip(d / 0.06 + 0.5, 0, 1) ** 1.5 if k > 0 else np.zeros((H, W), np.float32)
        frame[:] = (frame * a[..., None]).astype(np.uint8)


def finish(frame, f):
    t = f / 30
    out = grade(frame, f)
    if 34.48 < t < 38.4:  # червона тривога заливає й персонажів
        k = (0.42 + 0.30 * np.sin(11 * t)) * float(ease(34.48, 34.6, t) * (1 - ease(38.0, 38.4, t)))
        y = out @ np.array([0.10, 0.62, 0.28], np.float32)
        out = (out + k * (y[..., None] * np.float32([0.16, 0.13, 1.35]) - out)).clip(0, 255).astype(np.uint8)
    if film.T_HIT <= t < film.T_HIT + 0.07:
        out = cv.addWeighted(out, 0.72, np.full_like(out, 255), 0.28, 0)
    lids(out, t)
    caption(out, t)
    return out


def draw(r, f, still=False):
    t = f / 30
    if film.T_BLACK + 0.03 < t < 66.6 or t >= 74.65:  # чорні кадри не рендеримо
        im = np.zeros((r.h, r.w, 3), np.uint8)
        lids(im, t)
        caption(im, t)
        return im
    return finish(r.draw(f, still=still), f)


def main():
    cmd, args = sys.argv[1], sys.argv[2:]
    size = 1080 if "--1080" in args else 540
    args = [a for a in args if a != "--1080"]
    out = HERE / "out"
    (out / "parts").mkdir(parents=True, exist_ok=True)
    if cmd == "join":
        return join(out, size)
    r = Renderer(film.scene, size)
    if cmd == "still":
        t0 = time.time()
        ims = [(f"{float(a):g}s", draw(r, round(float(a) * 30), True)) for a in args]
        print(round((time.time() - t0) / len(ims), 2), "s/кадр")
        grid(ims, out / "grid.jpg", 6)
    elif cmd == "work":
        for a in range(0, FRAMES, CHUNK):
            dest = out / "parts" / f"{size}_{a:05d}.mp4"
            claim = dest.with_suffix(".claim")
            try:
                if dest.exists():
                    continue
                claim.touch(exist_ok=False)
            except FileExistsError:
                continue
            try:
                part(r, a, min(a + CHUNK, FRAMES), dest)
            finally:
                claim.unlink(missing_ok=True)


FRAMES, CHUNK = round(film.LENGTH * 30), 63


def join(out, size):
    parts = [out / "parts" / f"{size}_{a:05d}.mp4" for a in range(0, FRAMES, CHUNK)]
    missing = [p.name for p in parts if not p.exists()]
    if missing:
        raise SystemExit(f"Бракує шматків: {missing}")
    (out / "parts.txt").write_text("".join(f"file '{p}'\n" for p in parts))
    dest = out / f"dribnyi-shryft-{'final' if size == 1080 else 'draft'}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(out / "parts.txt"), "-i", str(out / "mix.wav"), "-map", "0:v", "-map", "1:a",
                    "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                    "-c:a", "aac", "-b:a", "256k", "-t", str(film.LENGTH), "-movflags", "+faststart", str(dest)], check=True)
    print(dest, f"{dest.stat().st_size / 1e6:.1f} МБ")


def part(r, a, b, dest):
    tmp = dest.with_suffix(".tmp.mp4")
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{r.w}x{r.h}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "fast",
                          "-threads", "2", "-crf", "15", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", str(tmp)], stdin=subprocess.PIPE)
    t0 = time.time()
    for f in range(a, b):
        p.stdin.write(draw(r, f).tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg")
    tmp.replace(dest)
    print(f"OK {dest.name} {b - a} кадрів {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
