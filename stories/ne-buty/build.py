"""Збирання фільму: рендер шматками, титри, тріщина на склі камери, кольорокорекція, звук.

  python build.py still 1.2 3.4 ...      кадри для перевірки -> out/grid.jpg
  python build.py work [--1080]          рендер шматків, яких ще немає (можна кількома процесами одразу)
  python build.py join [--1080]          шматки + out/mix.wav -> out/ne-buty-draft.mp4 або ne-buty-final.mp4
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
from engine.camera import project
from engine.core import Mesh, ease
from engine.renderer import Renderer as EngineRenderer
from engine.review import grid

WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
RED = {"помре", "помру", "отруту", "заколеш", "втопиться", "усі", "стіна", "убив", "четверта", "ведмідь"}


class Culled:
    """Статична сцена, порізана на квадрати: малюються лише ті, що в кадрі, і лише потрібний варіант публіки."""

    def __init__(self, r, cell=5.0):
        m = Mesh()
        film.world(m)
        v, i = m.pack()
        tri = i.reshape(-1, 3)
        p = v[:, :3]
        c = p[tri].mean(1)
        group = np.searchsorted(film.SPLIT, tri[:, 0], side="right")  # 0 стіни, 1 і 2 публіка
        key = group * 2**26 + (np.floor(c[:, 1] / 4.2).astype(int) + 8) * 2**20 + (np.floor(c[:, 0] / cell).astype(int) + 512) * 1024 + np.floor(c[:, 2] / cell).astype(int) + 512
        order = np.argsort(key, kind="stable")
        tri, key, group = tri[order], key[order], group[order]
        cut = np.r_[0, np.where(np.diff(key))[0] + 1, len(key)]
        self.start, self.count, self.group = cut[:-1] * 3, np.diff(cut) * 3, group[cut[:-1]]
        box = [(p[tri[a:b].ravel()].min(0), p[tri[a:b].ravel()].max(0)) for a, b in zip(cut, cut[1:])]
        lo, hi = np.array([x[0] for x in box]), np.array([x[1] for x in box])
        self.corners = np.stack([np.where([k & 1, k & 2, k & 4], hi, lo) for k in range(8)], 1)
        self.mid = (lo + hi) / 2
        self.vao, self.vp, self.t, self.eye = r.land[0], None, 0, np.zeros(3)
        self.vao.index_buffer.write(tri.astype("i4").tobytes())

    def render(self):
        q = np.concatenate([self.corners, np.ones((*self.corners.shape[:2], 1))], 2) @ self.vp.T
        w = q[..., 3:]
        out = (q[..., :2] > w).all(1).any(1) | (q[..., :2] < -w).all(1).any(1) | (w[..., 0] < 0.02).all(1)
        out |= (self.group > 0) & (self.group != film.crowd_group(self.t))
        inside = self.eye[2] < film.WZ - 0.6 and self.eye[1] > film.D
        if inside and film.curtain_open(self.t) < 0.1:  # за закритою завісою зали не видно
            out |= self.mid[:, 2] > film.WZ + 1.5
        near = np.maximum(q[..., 3].min(1), 0)
        for k in np.argsort(near):  # спершу ближні: далекі пікселі за ними не рахуються
            if not out[k]:
                self.vao.render(vertices=int(self.count[k]), first=int(self.start[k]))


class Renderer(EngineRenderer):
    def __init__(self, scene, width=540):
        super().__init__(scene, width)
        self.land = (Culled(self), self.land[1])

    def _exposure(self, t, weight):
        a = self.current.spline(t)
        self.land[0].vp, self.land[0].t, self.land[0].eye = project(a)[3], t, a[:3]
        super()._exposure(t, weight)


# --- титри -----------------------------------------------------------------------------------------
TONE = dict(o=(255, 204, 128), red=(255, 58, 44), white=(247, 243, 234))


@lru_cache(None)
def label(text, tone):
    f = ImageFont.truetype(str(HERE / "fonts" / "Oswald.ttf"), 200)
    x0, y0, x1, y1 = f.getbbox(text, stroke_width=14)
    im = Image.new("RGBA", (x1 - x0 + 40, 330))
    base = 40
    sh = Image.new("RGBA", im.size)
    ImageDraw.Draw(sh).text((20 - x0, base - 20), text, font=f, fill=(0, 0, 0, 235), stroke_width=20, stroke_fill=(0, 0, 0, 235))
    a = np.array(sh)
    a[:, :, 3] = cv.GaussianBlur(a[:, :, 3], (0, 0), 7)
    im = Image.fromarray(a)
    ImageDraw.Draw(im).text((20 - x0, base - 20), text, font=f, fill=(*TONE[tone], 255), stroke_width=7, stroke_fill=(8, 6, 9, 255))
    return np.array(im)


@lru_cache(None)
def note(text):
    """Після того як оповідача викреслено: чорнильний рядок на відірваній смужці паперу."""
    f = ImageFont.truetype(str(HERE / "fonts" / "Marck.ttf"), 215)
    x0, y0, x1, y1 = f.getbbox(text)
    W, H = x1 - x0 + 170, 330
    rng = np.random.default_rng(len(text) * 7 + ord(text[0]))
    top = 30 + np.cumsum(rng.normal(0, 1.5, W)) * 0.5
    bot = H - 34 + np.cumsum(rng.normal(0, 1.5, W)) * 0.5
    yy = np.arange(H)[:, None]
    a = np.clip(yy - top[None], 0, 1) * np.clip(bot[None] - yy, 0, 1)
    side = 12 + 5 * np.sin(np.arange(H) / 13) + rng.normal(0, 1.2, H)
    xx = np.arange(W)[None]
    a *= np.clip(xx - side[:, None], 0, 1) * np.clip(W - side[::-1, None] - xx, 0, 1)
    paper = np.full((H, W, 3), (232, 218, 186), np.float32) + cv.GaussianBlur(rng.normal(0, 26, (H, W)).astype(np.float32), (0, 0), 3)[..., None] * 1.6
    im = Image.fromarray(np.dstack((paper.clip(0, 255), a * 255)).astype(np.uint8), "RGBA")
    ImageDraw.Draw(im).text(((W - (x1 - x0)) // 2 - x0, (H - (y1 - y0)) // 2 - y0), text, font=f, fill=(26, 20, 34, 255))
    return np.array(im)


def cards():
    """Одне слово за раз; короткі частки йдуть разом із наступним словом того самого мовця."""
    out, held, start, who = [], [], None, None
    for w in WORDS:
        bare = w["w"].strip("«».,!?:…") if w["w"] != "переві…" else "переві"
        if who is not None and (w["role"], w["id"]) != who and held:
            out.append((start, w["s"] - 0.02, " ".join(held).upper(), False, who[0]))
            held, start = [], None
        who = (w["role"], w["id"])
        start = w["s"] if start is None else start
        if len(bare) <= 2 and w["w"][-1] not in ".,!?:…":
            held.append(bare)
            continue
        end = w["w"][-1] if w["w"][-1] in "?!…" else ""
        text = " ".join([*held, bare])
        out.append((start, w["e"], text + (end if w["role"] in "s" and w["s"] > 71 else "?" if end == "?" else "…" if end == "…" else ""), bare.lower() in RED, w["role"]))
        held, start = [], None
    return out


CARDS = cards()


def paste(frame, im, x, y, w, h, alpha):
    H, W = frame.shape[:2]
    d = cv.resize(im, (w, h), interpolation=cv.INTER_AREA)
    a, b = max(0, -x), max(0, -y)
    d = d[b : b + max(0, min(h, H - y)), a : a + max(0, min(w, W - x))]
    if not d.size:
        return
    x, y = max(x, 0), max(y, 0)
    roi = frame[y : y + d.shape[0], x : x + d.shape[1]].astype(np.float32)
    k = d[:, :, 3:].astype(np.float32) / 255 * alpha
    frame[y : y + d.shape[0], x : x + d.shape[1]] = roi + k * (d[:, :, 2::-1].astype(np.float32) - roi)


def caption(frame, t):
    c = next((c for c in reversed(CARDS) if c[0] <= t + 0.016), None)
    H, W = frame.shape[:2]
    if c is None or t >= film.T_END:
        return
    start, end, text, red, role = c
    dt = t - start
    if text.startswith("переві") and t > film.T_CUT:
        return crumble(frame, t - film.T_CUT, text)
    if t > end + 0.30:
        return
    pop = 1.10 - 0.10 * ease(0, 0.09, dt)
    if t > 71.3:
        im = note(text)
        s = min(W * 0.00066, W * 0.86 / im.shape[1]) * pop
    else:
        im = label(text.upper(), "red" if red else "o" if role == "o" else "white")
        s = min(W * (0.00082 if role == "n" else 0.00070), W * 0.86 / im.shape[1]) * pop
    w, h = max(1, round(im.shape[1] * s)), max(1, round(im.shape[0] * s))
    paste(frame, im, (W - w) // 2, int(0.765 * H) - h // 2, w, h, min(1, 0.35 + dt / 0.05))


def crumble(frame, d, text):
    """Титр оповідача розтікається чорнилом, ніби його щойно викреслили."""
    if d > 0.75:
        return
    H, W = frame.shape[:2]
    im = label(text.upper(), "o").astype(np.float32)
    k = float(ease(0.10, 0.55, d))
    im[:, :, :3] = im[:, :, :3] * (1 - k) + np.array([40, 26, 52]) * k
    s = min(W * 0.00070, W * 0.86 / im.shape[1])
    w, h = round(im.shape[1] * s), round(im.shape[0] * s)
    tall = int(h * 3.2)
    x = np.arange(w)
    rng = np.random.default_rng(3)
    v = cv.GaussianBlur(rng.normal(0, 1, (1, w)).astype(np.float32), (0, 0), W / 150)[0]
    v = np.clip(0.55 + 0.45 * v / v.std(), 0.05, 1.9)
    small = cv.resize(im, (w, h), interpolation=cv.INTER_AREA)
    yy = np.arange(tall, dtype=np.float32)[:, None]
    drop, stretch = 2.6 * h * v[None] * d * d, 1 + 1.8 * v[None] * d
    out = cv.remap(small, np.repeat(x[None].astype(np.float32), tall, 0), ((yy - drop) / stretch).astype(np.float32), cv.INTER_LINEAR, borderMode=cv.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    paste(frame, out.clip(0, 255).astype(np.uint8), (W - w) // 2, int(0.765 * H) - h // 2, w, tall, 1 - float(ease(0.35, 0.75, d)))


# --- тріщина на склі камери: завжди на тому самому місці екрана ------------------------------------------
HIT = (0.47, 0.415)


@lru_cache(None)
def crack(H, W):
    """Карта зсуву скалок, світлі й темні краї, відстань від удару."""
    rng = np.random.default_rng(1601)
    n, S = 13, 2
    cx, cy = HIT[0] * W * S, HIT[1] * H * S
    ang = np.sort(np.linspace(0, 2 * np.pi, n, endpoint=False) + rng.uniform(-0.17, 0.17, n))
    line = np.zeros((H * S, W * S), np.float32)
    rays = []
    for i, a in enumerate(ang):
        L = (0.60 if i % 3 == 0 else rng.uniform(0.20, 0.42)) * H * S
        r = np.linspace(0, 1, 26)
        w = np.cumsum(rng.normal(0, 0.040, 26)) * r
        pts = np.stack((cx + L * r * np.cos(a + w), cy + L * r * np.sin(a + w)), 1)
        rays.append(pts)
        for j in range(25):
            t = max(1, round((2.6 * (1 - r[j]) + 0.9) * W / 540 * S / 2))
            cv.line(line, tuple(map(int, pts[j])), tuple(map(int, pts[j + 1])), 1.0 - 0.45 * float(r[j]), t, cv.LINE_AA)
    for k, q in enumerate((3, 6, 10)):  # павутина між променями
        for i in range(n):
            if rng.random() < 0.18 + 0.12 * k:
                continue
            p, z = rays[i][q], rays[(i + 1) % n][q]
            mid = (p + z) / 2 + (np.array([cx, cy]) - (p + z) / 2) * 0.10
            cv.polylines(line, [np.int32([p, mid, z])], False, 0.62, max(1, round(W / 540 * S / 2)), cv.LINE_AA)
    line = cv.resize(line, (W, H), interpolation=cv.INTER_AREA)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = xx - HIT[0] * W, yy - HIT[1] * H
    rr = np.hypot(dx, dy) / H
    sec = np.searchsorted(ang, np.mod(np.arctan2(dy, dx), 2 * np.pi)) % n
    off = rng.uniform(-1, 1, (n, 2)).astype(np.float32)
    amp = (0.0085 * W * np.exp(-rr * 5.5))[..., None]
    shift = off[sec] * amp
    dark = np.roll(line, (max(1, W // 540), max(1, W // 540)), (0, 1))
    core = np.exp(-(rr / 0.016) ** 2)
    return xx, yy, shift, line, dark, rr, core


def glass(frame, t):
    if t < film.T_CRACK:
        return frame
    H, W = frame.shape[:2]
    xx, yy, shift, line, dark, rr, core = crack(H, W)
    reach = 0.05 + 0.75 * float(ease(film.T_CRACK, film.T_CRACK + 0.16, t))
    grow = np.clip((reach - rr) / 0.03, 0, 1)
    k = 1.0 - 0.36 * float(ease(44.8, 46.5, t))
    out = cv.remap(frame, xx + shift[..., 0] * grow, yy + shift[..., 1] * grow, cv.INTER_LINEAR, borderMode=cv.BORDER_REFLECT).astype(np.float32)
    a = (line * grow * k)[..., None]
    b = (dark * grow * k)[..., None]
    out = out * (1 - 0.55 * b)
    out = out + (np.float32([236, 226, 214]) - out) * (0.70 * a + 0.30 * (core * grow)[..., None])
    return out.clip(0, 255).astype(np.uint8)


# --- кольорокорекція ----------------------------------------------------------------------------------
def mood_of(t):
    """(експозиція, холод) за часом: після згаслих ліхтариків театр остигає."""
    c = film.cold(t)
    under = float(ease(26.0, 26.3, t) * (1 - ease(28.6, 29.0, t)))
    roofs = float(ease(8.7, 9.3, t) * (1 - ease(10.1, 10.6, t)))
    return 1.0 + 0.10 * c + 0.18 * under + 0.30 * roofs, 0.75 * c


def grade(frame, f):
    H, W = frame.shape[:2]
    e, cold = mood_of(f / 30)
    x = frame.astype(np.float32) / 255 * e
    y = x @ np.array([0.0722, 0.7152, 0.2126], np.float32)
    x = y[..., None] + (x - y[..., None]) * (0.97 - 0.10 * cold)
    x *= np.float32([0.90 + 0.15 * cold, 1.0, 1.08 - 0.13 * cold])  # тепле світло свічок, потім холод
    x = np.clip(x, 0, 1) ** 1.05
    x = x + 0.20 * (x * x * (3 - 2 * x) - x)
    x = np.clip((x - 0.016) * 1.06, 0, 1)
    x += np.float32([0.008, 0.002, 0.001]) * (1 - y[..., None]) ** 3
    x *= vignette(H, W)
    n = np.random.default_rng(f).normal(0, 1, (H // 2, W // 2)).astype(np.float32)
    x += cv.resize(n, (W, H), interpolation=cv.INTER_LINEAR)[..., None] * 0.010
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)


@lru_cache(None)
def vignette(H, W):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = ((xx / W - 0.5) * 1.15) ** 2 + ((yy / H - 0.47)) ** 2
    return (1 - 0.95 * np.clip(r - 0.10, 0, 1) ** 1.1)[..., None]


def finish(frame, f):
    t = f / 30
    out = glass(grade(frame, f), t)
    if film.T_CRACK <= t < film.T_CRACK + 0.07:
        out = cv.addWeighted(out, 0.70, np.full_like(out, 255), 0.30, 0)
    caption(out, t)
    return out


def draw(r, f, still=False):
    if f / 30 >= film.T_END - 1e-6:  # крапка: чорний екран
        return np.zeros((r.h, r.w, 3), np.uint8)
    return finish(r.draw(f, still=still), f)


FRAMES, CHUNK = round(film.LENGTH * 30), 63


def main():
    cmd, args = sys.argv[1], sys.argv[2:]
    size = 1080 if "--1080" in args else 540
    args = [a for a in args if a != "--1080"]
    global CHUNK
    CHUNK = 30 if size == 1080 else CHUNK
    started = time.time()
    out = HERE / "out"
    (out / "parts").mkdir(parents=True, exist_ok=True)
    if cmd == "join":
        return join(out, size)
    r = Renderer(film.scene, size)
    film.prepare(film)
    if cmd == "still":
        name = "grid"
        if args[0].startswith("="):
            name, args = args[0][1:], args[1:]
        t0 = time.time()
        ims = [(f"{float(a):g}s", draw(r, round(float(a) * 30), True)) for a in args]
        print(round((time.time() - t0) / len(ims), 2), "s/кадр")
        grid(ims, out / f"{name}.jpg", 6)
    elif cmd == "work":
        for a in range(0, FRAMES, CHUNK):
            dest = out / "parts" / f"{size}_{a:05d}.mp4"
            claim = dest.with_suffix(".claim")
            if time.time() - started > 5000:  # довгий рендер іде змінами: новий шматок під кінець не беремо
                break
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


def join(out, size):
    parts = [out / "parts" / f"{size}_{a:05d}.mp4" for a in range(0, FRAMES, CHUNK)]
    missing = [p.name for p in parts if not p.exists()]
    if missing:
        raise SystemExit(f"Бракує шматків: {missing}")
    (out / "parts.txt").write_text("".join(f"file '{p}'\n" for p in parts))
    dest = out / f"ne-buty-{'final' if size == 1080 else 'draft'}.mp4"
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
