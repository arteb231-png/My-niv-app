"""Що, якби вижили лише ті, хто жив під землею? Every cut hangs on a spoken word."""

import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine.animation import gesture, walk
from engine.camera import Shot
from engine.characters import CharacterSpec, pose
from engine.core import V, align, ease, eye3, lathe, lerp, normals, roll, rot, sat, tilt, unit, up
from engine.environments import terrain
from engine.lighting import SUNS
from engine.scene import Scene

here = Path(__file__).parent
SUNS["blaze"] = ((-0.62, 0.36, 0.40), 1.0, 0.0)
SUNS["gloom"] = ((-0.45, 0.62, 0.45), 0.0, 0.86)
SUNS["cosy"] = ((-0.45, 0.62, 0.45), 0.22, 0.30)
SUNS["hope"] = ((-0.80, 0.42, 0.40), 0.75, 0.0)
SUNS["day"] = ((-0.60, 0.66, 0.44), 0.0, 0.0)
SUNS["space"] = ((-0.70, 0.45, 0.55), 0.0, 1.0)

# ---------------------------------------------------------------- the word clock
words = json.loads((here / "words.json").read_text(encoding="utf-8"))


def clean(w):
    return "".join(c for c in w.lower().replace("ʼ", "'").replace("’", "'") if c.isalpha() or c == "'")


def W(word, n=1, end=False):
    hits = [w for w in words if clean(w["w"]) == word]
    return hits[n - 1]["e" if end else "s"]


A, B, C, D, E = (V(300.0 * i, 0, 0) for i in range(5))
SP = V(0, 600, 0)

# ---------------------------------------------------------------- the cast
ostap = CharacterSpec(
    "Остап", "plain", "#ffdcb4", "#e8862e", "#2f5d8c", hair="#7b4a2b", ratio=1.07, band=(1.03, 1.11), cheek="#f58a72"
)
marta = CharacterSpec(
    "Марта", "swept", "#ffe3cd", "#d6437a", "#ffd35c", hair="#a83a1e", ratio=1.06, band=(1.02, 1.10), cheek="#ff8f95"
)
maks = CharacterSpec(
    "Макс", "plain", "#ffe7c8", "#5a3fa3", "#f5c13a", hair="#222", ratio=1.05, band=(1.01, 1.09), cheek="#f59a86"
)
folk = [
    CharacterSpec("g1", "knit", "#ffdbad", "#2f9c7b", "#fff2cf", hat="#e3563c"),
    CharacterSpec("g2", "curl", "#fff0e2", "#207a98", "#ff993f"),
    CharacterSpec("g3", "swept", "#d99c6c", "#f0b429", "#c4412f", hair="#2b1a22"),
    CharacterSpec("g4", "knit", "#f4c396", "#8b4fb0", "#ffe487", hat="#f0a52c"),
    CharacterSpec("g5", "swept", "#ffe6cf", "#3f6fd0", "#fff0ca", hair="#c98b2e"),
    CharacterSpec("g6", "curl", "#c98a5e", "#d9503f", "#ffe9b0"),
]


# ---------------------------------------------------------------- drawing helpers (o = ink outline)
def ink(m, p, w, n=None):
    n = normals(p) if n is None else n
    m.add(p + w * n, 3, n=n)


FINE = [1.0]


def blob(m, p, size, k, R=eye3, o=0.03, n=18, d=12):
    n, d = int(n * FINE[0]), int(d * FINE[0])
    size = np.broadcast_to(np.asarray(size, float), 3)
    m.ball(p, size, k, 0, R, n, d)
    if o:
        m.ball(p, size + o, 3, 0, R, n, d)


def turned(m, p, r, h, k, R=eye3, o=0.03, n=24, depth=1):
    q = lathe(r, h, n)
    q[:, :, 2] *= depth
    q = q @ R.T + p
    m.add(q, k)
    if o:
        ink(m, q, o)


def stick(m, a, b, r, k, o=0.025, r2=None):
    a, b = np.asarray(a, float), np.asarray(b, float)
    length = np.linalg.norm(b - a)
    r2 = r if r2 is None else r2
    turned(m, a, [0.001, r, r2, 0.001], [0, 0.001, length - 0.001, length], k, align(b - a), o, 12)


def brick(m, p, s, k, R=eye3, o=0.0):
    m.box(np.asarray(p, float), V(*s), k, 0, R)
    if o:
        m.box(np.asarray(p, float), V(*s) + 2 * o, 3, 0, R)


def tube(m, path, rad, k, o=0.05, n=18):
    path, rad = np.asarray(path, float), np.asarray(rad, float)
    axis = unit(np.gradient(path, axis=0))
    side = unit(np.cross(axis, V(0.02, 0.05, 1)))
    top = np.cross(side, axis)
    a = np.linspace(0, 2 * pi, n)[None, :, None]
    nrm = side[:, None] * np.cos(a) + top[:, None] * np.sin(a)
    if np.dot(np.cross(nrm[1, 1] - nrm[1, 0], axis[1]), nrm[1, 0]) < 0:
        nrm = nrm[:, ::-1]
    q = path[:, None] + rad[:, None, None] * nrm
    m.add(q, k, n=nrm)
    if o:
        m.add(q + o * nrm, 3, n=nrm)


def curve(points, n=30):
    from scipy.interpolate import CubicSpline

    p = np.asarray(points, float)
    return CubicSpline(np.linspace(0, 1, len(p)), p)(np.linspace(0, 1, n))


def helmet(m, h, H, lit=True):
    turned(m, h, [0.01, 0.55, 0.56, 0.53, 0.45, 0.30, 0.01], [0.17, 0.17, 0.25, 0.37, 0.49, 0.58, 0.62], 88, H, 0.028, 30)
    turned(m, h, [0.01, 0.65, 0.67, 0.64, 0.01], [0.15, 0.15, 0.18, 0.21, 0.215], 88, H, 0.025, 30)
    turned(m, h + H @ V(0, 0.36, 0.44), [0.01, 0.13, 0.14, 0.01], [0, 0.0, 0.14, 0.14], 90, H @ tilt(pi / 2), 0.02, 16)
    if lit:
        m.ball(h + H @ V(0, 0.36, 0.585), (0.105, 0.105, 0.03), 140, 0, H, 14, 8)


def whiskers(m, h, H, k=117, s=1.0, at=(0, -0.105, 0.475)):
    c = V(*at)
    for d in (-1, 1):
        blob(m, h + H @ (c + s * V(0.088 * d, -0.005, 0)), s * V(0.115, 0.05, 0.05), k, H @ roll(-0.32 * d), 0.017 * s, 14, 9)
        blob(m, h + H @ (c + s * V(0.196 * d, 0.012, -0.03)), s * V(0.05, 0.034, 0.035), k, H @ roll(0.7 * d), 0.015 * s, 10, 7)


def tophat(m, h, H, tip=0.0):
    H = H @ roll(tip)
    turned(m, h, [0.01, 0.62, 0.64, 0.01], [0.27, 0.27, 0.32, 0.325], 90, H, 0.02, 30)
    turned(m, h, [0.01, 0.42, 0.45, 0.01], [0.3, 0.3, 0.95, 0.96], 90, H, 0.02, 30)
    turned(m, h, [0.428, 0.437], [0.34, 0.48], 98, H, 0, 30)


def bun(m, h, H):
    blob(m, h + H @ V(0, 0.60, -0.10), (0.21, 0.19, 0.21), 86, H, 0.03)
    for d in (-1, 1):
        blob(m, h + H @ V(0.53 * d, -0.17, 0.06), 0.055, 98, H, 0.018, 10, 7)


def mono(m, h, H):
    """A gold monocle for the millionaire, worn on his left eye."""
    c = h + H @ V(0.15, -0.02, 0.49)
    a = np.linspace(0, 2 * pi, 17)
    for i in range(16):
        p, q = (c + H @ V(0.135 * cos(x), 0.135 * sin(x), 0) for x in (a[i], a[i + 1]))
        m.rod(p, q, 0.014, 98, 0, 6)


def Ostap(m, t, o, yaw=0, whisk=True, lit=True, **kw):
    if m.shot == "year":  # climbing out: his legs hang on the ladder, out of sight
        R = rot(yaw)
        kw["feet"] = [(o + R @ V(0.194 * d, 0, 0.056 * d), None) for d in (-1, 1)]
    h, H = pose(m, t, ostap, o, yaw, **kw)
    helmet(m, h, H, lit)
    whiskers(m, h, H)
    return h, H


def Marta(m, t, o, yaw=0, **kw):
    h, H = pose(m, t, marta, o, yaw, **kw)
    bun(m, h, H)
    return h, H


def Maks(m, t, o, yaw=0, tip=0.0, **kw):
    h, H = pose(m, t, maks, o, yaw, **kw)
    tophat(m, h, H, tip)
    mono(m, h, H)
    return h, H


def hand(o, yaw, x, y, z):
    return o + rot(yaw) @ V(x, y, z)


# ---------------------------------------------------------------- props
def tree(m, o, h, s=0, burnt=False):
    if burnt:
        stick(m, o - up * 0.2, o + V(0.12 * sin(s), 0.62 * h, 0.1 * cos(s)), 0.055 * h, 101, 0.02, 0.02 * h)
        for j in range(4):
            a = s + j * 1.9
            b = o + up * h * (0.26 + 0.09 * j)
            stick(m, b, b + V(0.2 * h * cos(a), 0.13 * h, 0.2 * h * sin(a)), 0.024 * h, 101, 0.015, 0.008 * h)
        return
    m.rod(o - up * 0.2, o + up * h * 0.55, 0.05 * h, 82, 0, 9)
    for x, y, z, r, k in [(0, 0.66, 0, 0.27, 80), (0.15, 0.52, 0.08, 0.2, 80), (-0.17, 0.55, 0.02, 0.19, 80),
                          (-0.03, 0.81, 0.05, 0.2, 81), (0.13, 0.7, 0.15, 0.13, 81)]:
        q = rot(s) @ V(x, y, z) * h
        m.ball(o + q, V(r, 0.88 * r, r) * h, k, 0, rot(s), 22, 14)
        m.ball(o + q, V(r, 0.88 * r, r) * h + 0.05, 3, 0, rot(s), 22, 14)


def cottage(m, o, yaw=0, w=4.6, wall=83, roof=86):
    R = rot(yaw)

    def b(x, y, z, sx, sy, sz, k, Q=eye3, ol=0.0):
        brick(m, o + R @ V(x, y, z), (sx, sy, sz), k, R @ Q, ol)

    b(0, 1.6, 0, w, 3.2, 4, wall, ol=0.05)
    for d in (-1, 1):
        b(d * 0.27 * w, 3.2 + 0.18 * w, 0, 0.70 * w, 0.28, 4.7, roof, roll(-d * 0.64), 0.05)
    for j in range(6):
        b(0, 3.2 + (j + 0.5) * 0.058 * w, 0, w * (1 - (j + 0.6) / 6.2), 0.06 * w, 3.96, wall)
    b(0.25 * w, 4.6, -0.8, 0.55, 1.8, 0.55, 86, ol=0.04)
    b(0, 1.05, 2.03, 1.1, 2.1, 0.12, 91, ol=0.04)
    for d in (-1, 1):
        b(d * 0.33 * w, 1.75, 2.02, 0.95, 1.05, 0.1, 108, ol=0.03)
        b(d * 0.33 * w, 1.75, 2.06, 0.76, 0.86, 0.1, 140)
        b(d * 0.33 * w, 1.75, 2.12, 0.07, 0.86, 0.05, 108)
        b(d * 0.33 * w, 1.12, 2.16, 1.05, 0.22, 0.3, 91)
        for j in range(3):
            m.ball(o + R @ V(d * 0.33 * w + 0.3 * (j - 1), 1.32, 2.2), 0.13, [109, 88, 113][j], n=8, m=6)


def scraper(m, o, w, h, k, crane=0.0, t=0.0):
    brick(m, o + up * h / 2, (w, h, w), k)
    brick(m, o + up * (h + 0.2), (w + 0.4, 0.4, w + 0.4), 89)
    if crane:
        c = o + up * h
        m.rod(c, c + up * 5, 0.16, 88, 0, 6)
        R = rot(crane + 0.55 * sin(0.9 * t + crane))
        a, b = c + up * 4.6 + R @ V(-2, 0, 0), c + up * 4.6 + R @ V(6, 0, 0)
        brick(m, (a + b) / 2, (8, 0.26, 0.3), 88, R)
        m.rod(c + up * 5.6, b, 0.05, 90, 0, 5)
        m.rod(c + up * 4.6, c + up * 5.7, 0.13, 88, 0, 6)
        q = c + up * 4.6 + R @ V(4.6, 0, 0)
        drop = 2.4 + 0.9 * sin(1.7 * t + crane)
        m.rod(q, q - up * drop, 0.04, 90, 0, 5)
        brick(m, q - up * (drop + 0.4), (1.1, 0.8, 1.1), 86, R)


TOWER = V(15, 0, -16)


def glass(m, o, grow=1.0, party=False, t=0.0):
    H = 34 * grow
    m.shape(o, [3.7, 3.55, 3.2, 2.9, 2.9], [0, 0.2 * H, 0.6 * H, 0.97 * H, H], 97, n=40)
    m.shape(o, [4.4, 4.4, 3.8, 3.8], [0, 0.9, 1.0, 1.1], 108, n=36)
    m.shape(o + up * H, [0.01, 3.7, 3.8, 3.7, 0.01], [-0.05, -0.05, 0.12, 0.3, 0.3], 98, n=36)
    for i in range(18):
        a = i * 2 * pi / 18
        p = o + up * (H + 0.3) + V(3.55 * sin(a), 0, 3.55 * cos(a))
        q = o + up * (H + 0.3) + V(3.55 * sin(a + pi / 9), 0, 3.55 * cos(a + pi / 9))
        m.rod(p, p + up * 0.85, 0.035, 98, 0, 6)
        m.rod(p + up * 0.85, q + up * 0.85, 0.045, 98, 0, 6)
    brick(m, o + V(0, 1.7, 3.7), (2.2, 3.4, 0.5), 98, o=0.05)
    brick(m, o + V(0, 1.6, 3.9), (1.7, 2.9, 0.3), 140)


def mound(m, o, seed=3):
    rng = np.random.default_rng(seed)
    for i in range(22):
        a = i * 2 * pi / 22
        r = 1.28 + 0.16 * rng.random()
        s = 0.34 + 0.2 * rng.random()
        blob(m, o + V(r * sin(a), 0.1, r * cos(a)), (s, s * 0.72, s), 92, rot(a), 0.03, 10, 7)
    m.shape(o, [0.01, 1.25], [0.06, 0.06], 90, n=24)


def hatch(m, o, angle=0.0, warm=True):
    """A round steel lid on a concrete collar. angle 0 is shut."""
    turned(m, o, [1.3, 1.38, 1.38, 1.3, 1.02, 1.02], [-0.3, -0.1, 0.42, 0.5, 0.5, -0.3], 116, eye3, 0.04, 36)
    if angle > 0.03:
        m.shape(o, [0.01, 1.02], [0.36, 0.36], 140 if warm else 90, n=30)
    R = tilt(-angle)
    c = o + V(0, 0.52, -1.15)
    turned(m, c + R @ V(0, 0, 1.15), [0.01, 1.2, 1.24, 1.2, 0.01], [0, 0, 0.09, 0.19, 0.24], 89, R, 0.04, 36)
    a = np.linspace(0, 2 * pi, 15)
    for i in range(14):
        p, q = (c + R @ (V(0, 0.42, 1.15) + 0.42 * V(cos(x), 0, sin(x))) for x in (a[i], a[i + 1]))
        m.rod(p, q, 0.05, 109, 0, 7)
    for i in range(3):
        x = i * 2 * pi / 3
        m.rod(c + R @ V(0, 0.4, 1.15), c + R @ (V(0, 0.42, 1.15) + 0.42 * V(cos(x), 0, sin(x))), 0.035, 109, 0, 6)
    m.rod(c + R @ V(0, 0.2, 1.15), c + R @ V(0, 0.45, 1.15), 0.07, 90, 0, 8)


def bird(m, o, yaw, t, sing=0.0, scared=0.0):
    R = rot(yaw)
    y = up * 0.03 * sin(9 * t) * sing
    blob(m, o + y + up * 0.30, (0.27, 0.27, 0.31), 110, R, 0.025)
    blob(m, o + y + R @ V(0, 0.24, 0.12), (0.2, 0.19, 0.22), 107, R, 0.0)
    hd = o + y + R @ V(0, 0.66 + 0.02 * sin(13 * t) * sing, 0.09)
    blob(m, hd, 0.225, 110, R, 0.025)
    for d in (-1, 1):
        s = 1 + 0.45 * scared
        blob(m, hd + R @ V(0.10 * d, 0.05, 0.17), 0.075 * s, 108, R, 0.014, 12, 8)
        m.ball(hd + R @ V(0.105 * d, 0.06, 0.17 + 0.062 * s), 0.036, 90, n=10, m=7)
        blob(m, o + y + R @ V(0.27 * d, 0.32, -0.03), (0.06, 0.18, 0.24), 85, R @ tilt(0.35), 0.02, 12, 8)
        m.rod(o + R @ V(0.09 * d, 0.1, 0.04), o + R @ V(0.09 * d, -0.04, 0.06), 0.02, 88, 0, 6)
    gap = 0.5 * sing * max(0, sin(12 * t))
    for j, a in ((1, -gap), (-1, gap)):
        turned(m, hd + R @ V(0, -0.02 + 0.012 * j, 0.19), [0.065, 0.05, 0.001], [0, 0.08, 0.2], 88, R @ tilt(pi / 2 + a), 0.012, 10, 0.6)
    for d in (-1, 0, 1):
        blob(m, o + y + R @ V(0.07 * d, 0.30, -0.36), (0.05, 0.03, 0.2), 85, R @ rot(0.25 * d) @ tilt(0.35), 0.015, 10, 7)


ROCKS = np.random.default_rng(5).normal(size=(26, 3))
ROCKS /= np.linalg.norm(ROCKS, axis=1)[:, None]


def meteor(m, p, r, heading, t, tail=1.0, spin=0.6):
    R = rot(spin * t) @ tilt(0.7 * spin * t)
    m.uniforms["rock"] = 2.5 / r
    m.ball(p, r, 111, 0, R, 40, 26)
    for i, d in enumerate(ROCKS):
        s = r * (0.22 + 0.16 * ((i * 0.618) % 1))
        m.ball(p + R @ d * r * 0.86, V(s, 0.8 * s, s), 111, 0, R @ rot(i), 14, 9)
        m.ball(p + R @ d * r * 0.86, V(s, 0.8 * s, s) + 0.035 * r, 3, 0, R @ rot(i), 14, 9)
    m.ball(p, r * 1.045, 3, 0, R, 30, 18)
    if tail:
        back = -unit(np.asarray(heading, float))
        F = align(back)
        for i, (g, j, k_) in enumerate(np.random.default_rng(21).random((70, 3))):
            u = (g + t * 1.3) % 1
            a = 2 * pi * j + t * 2
            rr = r * (1.08 - 0.85 * u) * (0.55 + 0.45 * k_ if u > 0.25 else 1)
            q = p + F @ V(rr * cos(a), 0, rr * sin(a)) + back * r * (0.1 + 4.6 * u * tail)
            m.ball(q, r * (0.40 * (1 - u) + 0.05), 143 if i % 3 == 0 else 141, 0, eye3, 16, 11)
        for i in range(26):
            u = ((i * 0.618) % 1 + t * 0.8) % 1
            m.air.emit(p + back * r * (1.5 + 6 * u) + r * 0.6 * V(cos(i * 2.4), sin(i * 3.1), sin(i)) * u,
                       r * (0.7 + 1.1 * u), 0.5 * (1 - u) * sat(4 * u), 3, i * 0.13)


def flames(m, o, t, size=1.0, seed=0, n=7):
    for i in range(n):
        u = ((i * 0.618 + seed * 0.37) % 1 + t * 1.5) % 1
        a = i * 2.4 + seed
        q = o + size * V(0.42 * cos(a) * (1 - u) + 0.1 * sin(9 * t + i), 0.1 + 1.7 * u, 0.42 * sin(a) * (1 - u))
        m.ball(q, size * V(0.36, 0.48, 0.36) * (1 - u) ** 0.8 + 0.01, 141 if i % 3 else 143, 0, eye3, 9, 7)


def potato(m, o, s=1.0, R=eye3, face=0.0):
    blob(m, o, s * V(0.33, 0.26, 0.25), 102, R, 0.026)
    blob(m, o + R @ (s * V(0.12, 0.05, 0.0)), s * V(0.24, 0.23, 0.23), 102, R, 0.026)
    for x, y in ((-0.2, 0.08), (0.24, -0.06), (0.02, -0.14)):
        m.ball(o + R @ (s * V(x, y, 0.21)), s * 0.022, 117, n=7, m=5)
    if face:
        for d in (-1, 1):
            blob(m, o + R @ (s * V(0.04 + 0.085 * d, 0.075, 0.225)), s * 0.055, 108, R, 0.01, 12, 8)
            m.ball(o + R @ (s * V(0.045 + 0.085 * d, 0.075, 0.272)), s * 0.029, 90, n=9, m=6)
        whiskers(m, o, R, 117, 0.52 * s * face, at=(0.045 * s, -0.022 * s, 0.25 * s))


def sprout(m, o, g=1.0, t=0.0, lean=0.0):
    if g <= 0.01:
        return
    sway = 0.10 * sin(2.1 * t) + lean
    p = curve([(0, -0.1, 0), (0.04, 0.45 * g, 0), (0.05 + 0.3 * sway * g, 0.95 * g, 0.03)], 14) + o
    tube(m, p, np.linspace(0.055, 0.032, 14) * (0.5 + 0.5 * g), 103, 0.02, 10)
    tip = p[-1]
    for i, (a, s) in enumerate([(0.2, 1.0), (pi + 0.1, 0.95), (1.7, 0.72), (-1.5, 0.66)]):
        L = 0.36 * s * g
        R = rot(a) @ roll(0.5 + 0.14 * sin(2.4 * t + i))
        c = (tip if i < 2 else p[8]) + R @ V(L, 0, 0)
        blob(m, c, (L, 0.035, 0.52 * L), 103 if i % 2 == 0 else 81, R, 0.02, 14, 9)


def critter(m, o, yaw, t, s=1.0, hero=0.0, look=0.0, chew=1.0, wave=0.0, scared=0.0):
    """A small burrowing mammal. hero grows a familiar moustache."""
    R = rot(yaw)

    def p(x, y, z):
        return o + s * (R @ V(x, y, z))

    b = 0.02 * sin(7 * t + yaw * 3)
    blob(m, p(0, 0.42 + b, -0.05), s * V(0.36, 0.42, 0.38), 106, R, 0.03)
    blob(m, p(0, 0.40 + b, 0.11), s * V(0.25, 0.31, 0.26), 107, R, 0)
    G = R @ rot(look) @ roll(0.07 * sin(3 * t + yaw))
    h = p(0, 0.98 + b, 0.07)

    def q(x, y, z):
        return h + s * (G @ V(x, y, z))

    blob(m, h, s * V(0.34, 0.31, 0.32), 106, G, 0.03)
    blob(m, q(0, -0.09, 0.24), s * V(0.18, 0.13, 0.17), 107, G, 0.018)
    blob(m, q(0, -0.03, 0.42), s * V(0.065, 0.05, 0.05), 113, G, 0.012, 10, 7)
    for d in (-1, 1):
        blob(m, q(0.26 * d, 0.29, -0.03), s * V(0.14, 0.16, 0.06), 106, G @ roll(-0.35 * d), 0.024, 14, 9)
        blob(m, q(0.26 * d, 0.285, 0.02), s * V(0.085, 0.10, 0.045), 113, G @ roll(-0.35 * d), 0, 12, 8)
        blink = 0.12 if (t * 0.61 + yaw) % 1 < 0.05 else 1
        blob(m, q(0.135 * d, 0.075, 0.27), s * V(0.085, 0.10 * blink, 0.05) * (1 + 0.25 * scared), 90, G, 0.0, 14, 9)
        m.ball(q(0.135 * d + 0.03, 0.115, 0.318), s * 0.028 * blink, 145, n=8, m=6)
        a = p(0.25 * d, 0.55 + b, 0.18)
        c = p(0.13 * d, 0.55 + b + 0.03 * sin(17 * t) * chew, 0.40)
        if d == 1 and wave:
            c = lerp(c, p(0.58, 1.02 + 0.07 * sin(15 * t), 0.28), wave)
        stick(m, a, c, 0.055 * s, 106, 0.018)
        blob(m, c, s * V(0.085, 0.085, 0.08), 113, R, 0.016, 12, 8)
        blob(m, p(0.18 * d, 0.03, 0.22), s * V(0.1, 0.06, 0.18), 107, R, 0.02, 12, 8)
    if chew:
        blob(m, p(0, 0.60 + b, 0.45), s * V(0.1, 0.085, 0.085), 92, R, 0.016, 10, 7)
    tl = [p(0, 0.15, -0.35), p(0.35, 0.1, -0.6), p(0.7, 0.25 + 0.08 * sin(3 * t), -0.5), p(0.85, 0.55, -0.4)]
    tube(m, curve(tl, 14), np.linspace(0.055, 0.015, 14) * s, 113, 0.016, 8)
    if hero > 0.01:
        whiskers(m, h, G, 117, 0.9 * s * hero, at=(0, -0.10 * s, 0.415 * s))
    return h, G


def longneck(m, o, yaw, t, s=1.0, look=0.0, k=104):
    """A cheerful sauropod."""
    R = rot(yaw)
    lift = 0.16 * sin(1.3 * t + s)

    def p(x, y, z=0.0):
        return o + s * (R @ V(x, y, z))

    pts = [(-6.4, 2.3 + 0.3 * sin(2 * t)), (-4.3, 2.5), (-2.4, 3.3), (0, 3.75), (1.9, 3.7), (3.1, 5.0),
           (3.55 - 0.3 * look, 6.9), (3.8 - 0.5 * look, 8.35 + lift + 0.5 * look)]
    rad = np.interp(np.linspace(0, 1, 40), np.linspace(0, 1, 8), [0.06, 0.38, 1.15, 1.72, 1.35, 0.72, 0.5, 0.46])
    path = curve([p(x, y) for x, y in pts], 40)
    tube(m, path, rad * s, k, 0.07, 24)
    m.ball(p(-0.1, 3.05), s * V(1.95, 1.22, 1.30), 105, 0, R, 24, 14)
    for x, z in ((-1.35, 0.8), (1.25, 0.8), (-1.35, -0.8), (1.25, -0.8)):
        turned(m, p(x, 0, z), s * V(0.01, 0.56, 0.5, 0.54, 0.62, 0.01), s * V(0, 0.01, 0.4, 1.5, 2.6, 2.61), k, R, 0.06, 16)
        for j in (-1, 0, 1):
            m.ball(p(x + 0.45, 0.14, z + 0.24 * j), s * 0.13, 105, n=8, m=6)
    H = R @ roll(0.15 + 0.55 * look)
    h = path[-1] + H @ (s * V(0.35, 0.12, 0))
    blob(m, h, s * V(0.95, 0.58, 0.60), k, H, 0.06, 24, 14)
    blob(m, h + H @ (s * V(0.55, -0.12, 0)), s * V(0.62, 0.40, 0.50), 105, H, 0.05, 20, 12)
    for d in (-1, 1):
        blob(m, h + H @ (s * V(0.02, 0.36, 0.42 * d)), s * 0.27, 108, H, 0.045, 16, 10)
        m.ball(h + H @ (s * V(0.12, 0.42 + 0.05 * look, 0.60 * d)), s * 0.13, 90, n=12, m=8)
        m.ball(h + H @ (s * V(1.05, 0.06, 0.2 * d)), s * 0.055, 90, n=8, m=6)
    for i in range(6):
        m.ball(p(-2.4 + 0.75 * i, 5.13 - 0.13 * (i - 2.6) ** 2, 0.5 * sin(5 * i)), s * V(0.3, 0.16, 0.3), 80, 0, R, 10, 7)
    return h


def rex(m, o, yaw, t, s=1.0, look=0.0, k=114):
    R = rot(yaw)

    def p(x, y, z=0.0):
        return o + s * (R @ V(x, y, z))

    b = 0.07 * sin(2.6 * t)
    path = curve([p(-4.4, 2.6 + 0.3 * sin(2.4 * t)), p(-2.4, 2.35), p(-0.6, 2.7 + b), p(0.7, 3.5 + b), p(1.35, 4.6 + b)], 32)
    tube(m, path, s * np.interp(np.linspace(0, 1, 32), [0, 0.25, 0.55, 0.8, 1], [0.05, 0.5, 1.12, 0.85, 0.62]), k, 0.06, 22)
    m.ball(p(0.45, 2.75 + b), s * V(0.95, 1.05, 0.85), 105, 0, R @ roll(-0.4), 20, 12)
    H = R @ roll(0.05 + 0.45 * look)
    h = p(1.75, 5.05 + b)
    jaw = 0.18 + 0.2 * look
    blob(m, h + H @ (s * V(0.32, 0.12, 0)), s * V(1.15, 0.62, 0.66), k, H, 0.05, 24, 14)
    blob(m, h + H @ roll(-jaw) @ (s * V(0.42, -0.42, 0)), s * V(0.92, 0.25, 0.52), 105, H @ roll(-jaw), 0.045, 20, 12)
    for d in (-1, 1):
        blob(m, h + H @ (s * V(0.05, 0.52, 0.42 * d)), s * 0.25, 108, H, 0.04, 16, 10)
        m.ball(h + H @ (s * V(0.17, 0.60, 0.58 * d)), s * 0.115, 90, n=12, m=8)
        for j in range(5):
            m.shape(h + H @ (s * V(0.45 + 0.18 * j, -0.18, 0.55 * d * (1 - 0.12 * j))), s * V(0.075, 0.05, 0.001), s * V(0, -0.1, -0.24), 108, 0, H, 8)
        stick(m, p(1.15, 3.35 + b, 0.7 * d), p(1.75, 3.0 + b + 0.1 * sin(9 * t + d), 0.75 * d), 0.13 * s, k, 0.03, 0.09 * s)
        turned(m, p(-0.45, 0, 0.75 * d), s * V(0.01, 0.42, 0.33, 0.5, 0.72, 0.01), s * V(0, 0.01, 0.35, 1.2, 2.4, 2.5), k, R, 0.05, 16)
        blob(m, p(0.05, 0.16, 0.75 * d), s * V(0.68, 0.18, 0.36), k, R, 0.04, 14, 8)
    return h


# ---------------------------------------------------------------- the static world
def block(m, o, floor=()):
    """Cutaway earth. The shader carves the openings out of the front panel."""
    x = np.linspace(-34, 34, 69)
    for z, k in ((2.0, 99), (-1.5, 119)):
        X, Y = np.meshgrid(x, np.linspace(-40, 0.03 if k == 99 else -0.06, 41))
        q = np.stack((X + o[0], Y, 0 * X + z), 2)
        m.add(q, k, n=np.broadcast_to(V(0, 0, 1), q.shape), closed=False)
    for i in range(130):
        a = -33 + i * 0.51
        s = 0.26 + 0.12 * sin(i * 2.1)
        m.ball(o + V(a, -0.03, 1.95), V(0.36, s, 0.24), 100 if o[0] == C[0] else 81 if i % 3 else 80, 0, eye3, 9, 7)


def rim(m, o, pts):
    """Side walls that follow an opening back into the ground."""
    p = np.asarray(pts, float)
    p = np.vstack((p, p[:1]))
    q = np.stack([np.column_stack((p, np.full(len(p), z))) for z in (2.0, 0.8, -0.4, -1.5)]) + o
    m.add(q, 118, closed=True)


def rbox(cx, cy, hx, hy, r, n=9):
    out = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)):
        for a in np.linspace(a0, a0 + pi / 2, n):
            out.append((cx + sx * (hx - r) + r * cos(a), cy + sy * (hy - r) + r * sin(a)))
    return out


def hills(m, o, amp=1.0, near=-9.0, front=2.0):
    x = np.linspace(-95, 95, 120)
    z = np.r_[np.linspace(-120, -30, 50, endpoint=False), np.linspace(-30, front, 40)]
    terrain(m, x + o[0], z, lambda X, Z: amp * np.clip((near - Z) / 40, 0, 1.6) ** 1.4
            * (5 + 3.4 * np.sin(0.09 * (X - o[0]) + 0.6) + 2.6 * np.sin(0.052 * Z + 0.13 * (X - o[0]))))


def ladder(m, x, y0, y1, z=-1.1):
    for d in (-1, 1):
        m.rod(V(x + 0.38 * d, y0, z), V(x + 0.38 * d, y1, z), 0.055, 91, 0, 7)
    for y in np.arange(y0 + 0.3, y1, 0.5):
        m.rod(V(x - 0.38, y, z), V(x + 0.38, y, z), 0.045, 91, 0, 6)


def town(m):
    x = np.linspace(-100, 100, 150)
    z = np.r_[np.linspace(-130, -32, 50, endpoint=False), np.linspace(-32, 40, 90)]
    terrain(m, x, z, lambda X, Z: np.clip((-30 - Z) / 40, 0, 1.8) ** 1.4 * (6 + 4 * np.sin(0.08 * X + 0.6) + 3 * np.sin(0.05 * Z + 0.13 * X)))
    for i, (x, z, yaw, wall, roof) in enumerate([
        (-9, -11, 0.35, 83, 86), (-16.5, -15, 0.3, 85, 87), (-3.2, -20, 0.1, 84, 87), (4.6, -23, 0, 83, 86),
        (-11, -25, 0.2, 84, 86), (25, -15, -0.4, 85, 86), (-24, -9, 0.6, 84, 87), (-20, -27, 0.2, 83, 87), (31, -24, -0.4, 83, 87)]):
        cottage(m, V(x, 0, z), yaw, 4.6 + 0.5 * (i % 3), wall, roof)
    rng = np.random.default_rng(11)
    for i in range(70):
        x, z = rng.uniform(-45, 45), rng.uniform(-48, -26)
        tree(m, V(x, max(0, -30 - z) * 0.05, z), rng.uniform(3.4, 6.2), i)
    for i, (x, z, h) in enumerate([(-6, -5.5, 4.4), (-13, -6, 5), (7, -14, 4.6), (-20, -3, 5.2), (22, -7, 4.8),
                                   (9, -27, 6), (-6.5, -15, 4), (28, -8, 5.5), (-14, 3, 5)]):
        tree(m, V(x, 0, z), h, i)
    for i in range(70):
        x, z = rng.uniform(-14, 14), rng.uniform(-9, 5)
        if np.hypot(x, z) < 2.2:
            continue
        m.rod(V(x, 0, z), V(x, 0.26, z), 0.015, 80, 0, 5)
        m.ball(V(x, 0.3, z), (0.09, 0.05, 0.09), [88, 113, 108, 109][i % 4], n=8, m=5)


BURNT = [(-7.5, -4, 4.6), (-12, -9, 5.4), (6.5, -6, 5), (12, -12, 6), (-3.5, -13, 5.6), (17, -5, 5), (-18, -5, 6),
         (3, -19, 6.5), (-9, -20, 6), (21, -15, 7), (-15, 1, 4.6)]


def stump(m, o):
    """What is left of the glass tower."""
    q = lathe([3.7, 3.6, 3.5, 3.45], [0, 2, 4, 6], 40)
    q[-1, :, 1] += 1.5 * np.sin(np.arange(40) * 2.3) + 1.2 * np.sin(np.arange(40) * 0.9)
    q[-1, -1] = q[-1, 0]
    m.add(q + o, 97)
    for i in range(16):
        a = i * 2.4
        m.box(o + V((4.5 + i % 4) * cos(a), 0.35, (4 + i % 3) * sin(a)), V(1.1, 0.7, 0.8), 116, 0, rot(a) @ roll(0.5 * sin(3 * a)))


def ashes(m, o, front=2.0):
    for i, (x, z, h) in enumerate(BURNT):
        if z < front - 1:
            tree(m, o + V(x, 0, z), h, i, burnt=True)


def room(m, o):
    """Ostap's bunker: two chairs, a table, jars of pickles and a proper lamp."""
    m.box(o + V(0, -9.2, 0.2), V(7.9, 0.16, 3.5), 91)
    m.box(o + V(0.7, -9.1, 0.5), V(4.6, 0.06, 2.0), 109)
    m.box(o + V(0.7, -9.09, 0.5), V(4.1, 0.07, 1.6), 107)
    ladder(m, o[0] - 2.4, -9.1, 0.0)
    for y in (-5.75, -6.9):
        brick(m, o + V(2.5, y, -1.15), (2.1, 0.11, 0.62), 82, o=0.02)
        for j in range(5):
            c = o + V(1.72 + 0.39 * j, y + 0.06, -1.08)
            turned(m, c, [0.01, 0.14, 0.15, 0.12, 0.01], [0, 0.01, 0.34, 0.4, 0.4], [103, 109, 88, 81, 102][(j + int(-y)) % 5], eye3, 0.016, 12)
            m.shape(c, [0.13, 0.13, 0.01], [0.4, 0.47, 0.47], 89, n=12)
    m.rod(o + V(0.6, -4.0, 0.2), o + V(0.6, -4.7, 0.2), 0.03, 90, 0, 6)
    turned(m, o + V(0.6, -5.05, 0.2), [0.52, 0.42, 0.14, 0.01], [0, 0.08, 0.36, 0.38], 87, eye3, 0.025, 24)
    m.ball(o + V(0.6, -5.08, 0.2), 0.19, 140, n=16, m=10)
    # Table.
    turned(m, o + V(0.6, -7.87, 0.35), [0.01, 0.92, 0.95, 0.92, 0.01], [0, 0, 0.05, 0.1, 0.1], 91, eye3, 0.025, 32)
    m.rod(o + V(0.6, -9.1, 0.35), o + V(0.6, -7.87, 0.35), 0.1, 82, 0, 10)
    # Portrait of a potato.
    brick(m, o + V(-0.55, -6.05, -1.42), (1.25, 1.1, 0.08), 98, o=0.02)
    brick(m, o + V(-0.55, -6.05, -1.39), (1.02, 0.87, 0.08), 85)
    potato(m, o + V(-0.6, -6.08, -1.36), 0.95)


def basement(m, o):
    m.box(o + V(11, -9.2, 0.2), V(7.9, 0.16, 3.5), 116)
    for d in (-1, 1):
        m.rod(o + V(11 + 1.25 * d, -4.2, -1.2), o + V(11 + 1.25 * d, 0, -1.2), 0.08, 89, 0, 7)
    for i, x in enumerate((8.0, 14.1)):
        brick(m, o + V(x, -8.75, -0.9), (0.85, 0.75, 0.75), 91, rot(0.3 * (i - 0.5)), 0.025)


def dinoland(m, o):
    hills(m, o, 0.9, -12)
    block(m, o)
    rim(m, o, [(3.42 * cos(a), -5.2 + 2.02 * sin(a)) for a in np.linspace(0, 2 * pi, 48, endpoint=False)])
    t = np.linspace(0, 1, 2)
    d = unit(V(-3.1, 5.0, 0))
    side = V(d[1], -d[0], 0)
    a, b = V(-2.3, -4.4, 0), V(-5.4, 0.6, 0)
    rim(m, o, [(a + side * 0.7)[:2], (b + side * 0.7)[:2], (b - side * 0.7)[:2], (a - side * 0.7)[:2]])
    for x in np.linspace(-2.6, 2.6, 26):
        m.ball(o + V(x, -5.2 - 1.9 * np.sqrt(1 - (x / 3.35) ** 2) + 0.02, 0.2 + 0.7 * sin(9 * x)), (0.32, 0.1, 0.5), 107 if int(x * 9) % 2 else 88, 0, rot(x * 7), 9, 6)
    v = o + V(-17, 0, -58)
    m.shape(v, [20, 13, 7.5, 4.2, 3.2, 2.0], [0, 6, 14, 22, 21.5, 19], 92, n=30)
    m.shape(v, [3.6, 0.01], [21.2, 21.2], 142, n=24)
    rng = np.random.default_rng(4)
    for i in range(34):
        x, z = rng.uniform(-24, 24), rng.uniform(-34, -6)
        if abs(x) < 8 and z > -15:
            continue
        h = rng.uniform(3.4, 7.5)
        top = o + V(x + 0.5, h, z)
        m.rod(o + V(x, -0.2, z), top, 0.045 * h, 82, 0, 8)
        for j in range(8):
            a = j * pi / 4 + i
            R = rot(a) @ roll(-0.35)
            m.ball(top + R @ V(0.24 * h, 0, 0), V(0.27 * h, 0.05, 0.075 * h), 81 if j % 2 else 80, 0, R, 10, 6)
    for i in range(60):
        x, z = rng.uniform(-14, 14), rng.uniform(-6, 1.2)
        for j in range(5):
            R = rot(j * 1.26 + i) @ roll(0.75)
            m.ball(o + V(x, 0, z) + R @ V(0.3, 0, 0), (0.33, 0.03, 0.08), 81 if i % 2 else 80, 0, R, 8, 5)


def world(m):
    town(m)
    # B: the dig
    hills(m, B, 0.6, -14)
    block(m, B)
    rim(m, B, rbox(0, -3.6, 1.6, 5.55, 0.5))
    ladder(m, B[0] - 0.95, -9, 0.6)
    for i, (x, z, h) in enumerate([(-6, -3, 4.2), (6.4, -4, 4.8), (-10, -6, 5), (10.5, -2, 4)]):
        tree(m, B + V(x, 0, z), h, i)
    # C: the bunker
    hills(m, C, 0.7, -12)
    block(m, C)
    rim(m, C, rbox(0, -6.6, 3.95, 2.65, 0.6))
    rim(m, C, rbox(-2.4, -1.5, 1.0, 3.4, 0.2))
    rim(m, C, rbox(11, -6.6, 3.95, 2.65, 0.6))
    rim(m, C, rbox(11, -1.5, 1.55, 3.4, 0.2))
    room(m, C)
    basement(m, C)
    ashes(m, C)
    stump(m, C + V(11, 0, -5.5))
    # D: a year later
    hills(m, D, 0.7, -12, 40)
    ashes(m, D, 9)
    stump(m, D + V(15, 0, -20))
    dinoland(m, E)


# ---------------------------------------------------------------- when things happen
END = words[-1]["e"] + 2.3
t_boh = W("бо") - 0.10
t_space = W("камінь") - 0.12
t_marta = W("сусідка") - 0.12
t_tato = W("остапе") - 0.10
t_maks = W("мільйонер") - 0.28
t_roof = W("бункер") - 0.12
t_run = W("всі") - 0.18
t_mon = W("понеділок") - 0.22
t_tue = W("вівторок") - 0.22
t_wed = W("середу") - 0.24
t_knock = W("марта", 2) - 0.18
t_hit = W("удар")
t_impact = t_hit - 0.42
t_night = W("тоді") - 0.22
t_below = W("вижили") + 0.22
t_why = W("стривай") - 0.12
t_hell = W("нагорі") - 0.10
t_dino = W("це") - 0.28
t_small = W("дрібні") - 0.22
t_year = W("минув") - 0.15
t_ash = W("попелу") - 0.42
t_kin = W("остап", 2) - 0.12
knocks = [W("постукала") + 0.05 + 0.2 * i for i in range(3)]


def stars(m, o, r=70, n=230, seed=8):
    a, b, c = np.random.default_rng(seed).random((3, n))
    y = 0.02 + 0.95 * b
    q = np.stack((np.cos(6.283 * a) * np.sqrt(1 - y**2), y, np.sin(6.283 * a) * np.sqrt(1 - y**2)), 1)
    m.air.emit(o + r * q, 0.07 + 0.2 * c**4, 0.9, 0, c)


def ashfall(m, t, n=300):
    a, b, c, d, e = np.random.default_rng(9).random((5, n))
    p = np.stack((a * 18 + t * 0.35 + 0.3 * np.sin(t + 9 * e), b * 18 - t * 0.8, c * 18), 1)
    q = m.eye + (p - m.eye) % 18 - 9
    q = q[q[:, 1] > 0.05]
    m.air.emit(q, 0.03, 0.55, 3, 0.2)


def shovel(m, a, b):
    d = unit(b - a)
    stick(m, a - d * 0.25, b, 0.045, 91, 0.02)
    Z = align(d)
    blob(m, b + d * 0.24, (0.25, 0.33, 0.06), 89, Z, 0.025, 14, 10)


def balloons(m, o, t, n=5):
    for i in range(n):
        a = i * 1.25
        top = o + V(0.75 * cos(a) + 0.1 * sin(2 * t + i), 2.6 + 0.35 * sin(3 * i), 0.4 * sin(a))
        m.rod(o, top - up * 0.4, 0.012, 108, 0, 4)
        blob(m, top, (0.36, 0.43, 0.36), [109, 88, 110, 113, 103][i % 5], eye3, 0.03, 14, 10)


def crowd(m, t, base, n=6, party=True):
    for i in range(n):
        o = base + V(1.05 * (i - (n - 1) / 2), 0.12 * abs(sin(5 * t + i * 1.7)), 0.5 * (i % 2))
        hs = [o + V(0.5 * d, 2.9 + 0.12 * sin(9 * t + i + d), 0.3) for d in (-1, 1)] if party else None
        pose(m, t + i, folk[i % 6], o, 0.12 * sin(i), hands=hs, id=f"p{i}")


def skyline(m, t):
    glass(m, TOWER)
    top = TOWER + up * 34.3
    for i in range(4):
        balloons(m, top + V(2.4 * cos(i * 1.6), 0.3, 2.4 * sin(i * 1.6)), t + i, 4)


FALL0, FALL1 = V(-34, 82, -150), V(1, 2, -96)


def animate(m, t):
    s = m.shot
    m.uniforms["heat"] = 0.0
    m.uniforms["rock"] = 1.0
    globals()["scene_" + s](m, t)


def scene_dig(m, t):
    for i, (x, z, w, h, k, c) in enumerate([(-7.5, -17, 5, 17, 94, 1.0), (1.2, -23, 6, 27, 95, 2.4), (8.6, -16, 4.6, 20, 96, 4.4), (-15, -26, 6, 23, 96, 0.2), (17, -27, 6, 25, 94, 3.2)]):
        g = 0.42 + 0.58 * ease(-0.7 + 0.14 * i, 2.3 + 0.18 * i, t)
        scraper(m, B + V(x, 0, z), w, h * g, k, c, t)
    ph = t * 2.1
    u = ph % 1
    dig, toss = ease(0, 0.38, u) - ease(0.42, 0.72, u), ease(0.42, 0.66, u) - ease(0.8, 1, u)
    o = B + V(0.15, -8.95, 0.3)
    yaw = 0.5
    a = hand(o, yaw, -0.25 + 0.25 * toss, 1.6 + 0.35 * toss, 0.62)
    b = hand(o, yaw, 0.32 + 0.1 * toss, 0.95 - 0.35 * dig + 1.15 * toss, 0.95)
    look = ease(W("униз") + 0.12, W("униз") + 0.5, t)
    h, H = Ostap(m, t, o, yaw, hands=[a, b], lean=0.24 * dig - 0.1 * toss, turn=-0.5 * look,
                 nod=0.28 * dig + 0.05 - 0.15 * look, bob=-0.1 * dig, expression="smile" if look > 0.5 else "determined")
    shovel(m, a, b)
    for j in range(3):
        n = np.floor(ph) - j
        born = (n + 0.6) / 2.1
        age = t - born
        if 0 < age < 1.3:
            for i in range(9):
                r = np.random.default_rng(int(n * 31 + i + 900)).normal(size=3)
                q = b + V(-0.15 + 0.22 * r[0], 0, 0.15 * r[1]) + age * V(-0.35 + 0.5 * r[0], 11.5 + r[1], 0.25 * r[2]) - up * 4.2 * age**2
                m.ball(q, 0.11 + 0.05 * abs(r[2]), 92, 0, rot(9 * t + i), 7, 5)
    for i in range(16):
        blob(m, B + V(2.5 + 0.42 * (i % 5) + 0.2 * (i // 5), 0.15 + 0.33 * (i // 5), 0.7 + 0.3 * sin(i * 3)), 0.36, 92, rot(i), 0.03, 9, 7)
    lamp = B + V(1.0, -5.9, -1.3)
    blob(m, lamp, 0.13, 140, eye3, 0.02)


def scope(m, piv, d):
    d = unit(d)
    for a in (0.3, 2.4, 4.5):
        stick(m, piv, V(piv[0] + 0.75 * cos(a), 0, piv[2] + 0.75 * sin(a)), 0.045, 82, 0.02)
    stick(m, piv - d * 0.95, piv - d * 0.35, 0.10, 98, 0.022)
    stick(m, piv - d * 0.4, piv + d * 0.5, 0.17, 87, 0.025)
    stick(m, piv + d * 0.45, piv + d * 1.5, 0.23, 98, 0.028, 0.27)


def scene_scope(m, t):
    stars(m, A)
    u = t - t_boh
    o = V(-3.0, 0, 2.6)
    yaw = 0.95
    d = V(0.80, 0.72, 0.22)
    piv = o + rot(yaw) @ V(0.0, 2.58, 1.46)
    pop = ease(0.95, 1.2, u)
    eye = piv - unit(d) * 1.0
    h, H = Ostap(m, t, o, yaw, lean=0.12 - 0.2 * pop, turn=-0.6 * pop, nod=-0.42 + 0.25 * pop,
                 hands=[eye + V(-0.05, -0.1, 0.24), eye + V(0.4, -0.12, -0.2)], expression="surprised" if pop > 0.4 else "squint")
    scope(m, piv, d)


def scene_space(m, t):
    L = t_marta - t_space
    u = sat((t - t_space) / L)
    X, Y = np.meshgrid(np.linspace(-160, 160, 9), np.linspace(-160, 160, 9))
    q = np.stack((X, Y + 600, 0 * X - 110), 2)
    m.add(q, 120, n=np.broadcast_to(V(0, 0, 1), q.shape), closed=False)
    stars(m, SP, 60, 300, 3)
    a, b, c = np.random.default_rng(77).random((3, 200))
    m.air.emit(SP + np.stack((a * 120 - 60, b * -70, c * -60 - 20), 1), 0.05 + 0.14 * c**3, 0.9, 0, c)
    m.ball(SP + V(9, -26, -46), 17, 112, 0, rot(0.1 * t), 60, 40)
    m.ball(SP + V(9, -26, -46), 17.5, 3, 0, eye3, 60, 40)
    p0, p1 = SP + V(-9.5, 9.5, -26), SP + V(-0.6, 0.6, -5.2)
    p = lerp(p0, p1, 0.35 * u + 0.65 * u**2.4)
    meteor(m, p, 2.5, p1 - p0, t, 0.8, 0.9)


HOLE = V(0, 0, 0)


def scene_laugh(m, t):
    mound(m, HOLE)
    u = t - t_marta
    glass(m, TOWER)
    laugh = abs(sin(8.2 * t))
    o = V(-2.35, 0, 0.9)
    back = 0.10 + 0.08 * laugh
    ha = ease(0.35, 0.75, u)
    Marta(m, t, o, 0.75, lean=-back * ha, nod=-0.26 * ha, turn=0.25, bob=0.05 * laugh * ha,
          hands=[hand(o, 0.75, -0.25, 1.72, 0.42), lerp(hand(o, 0.75, 0.55, 1.4, 0.2), hand(o, 0.75, 0.42, 2.25, 1.15), ha)],
          expression="blink" if ha > 0.5 else "smile")
    rise = ease(0.15, 0.55, u)
    q = HOLE + V(0, -2.9 + 1.25 * rise, 0)
    Ostap(m, t, q, -0.45, turn=-0.45, nod=0.02, expression="neutral",
          hands=[hand(q, -0.45, -0.72, 1.75, 0.55), hand(q, -0.45, 0.78, 1.72, 0.6)])


def scene_tato(m, t):
    mound(m, HOLE)
    u = t - t_tato
    k = W("картоплина") - t_tato
    q = HOLE + V(0, -1.62, 0)
    up_ = ease(k - 0.25, k + 0.18, u)
    p = hand(q, 0, 0.62, 1.95 + 0.62 * up_, 0.72)
    look = up_
    blink = 0 < (u - k - 0.55) < 0.14
    Ostap(m, t, q, 0, turn=0.42 * look, nod=0.04 * look, hands=[hand(q, 0, -0.75, 1.72, 0.6), p - V(0, 0.2, 0.06)],
          expression="blink" if blink else "neutral")
    potato(m, p + V(0, 0.08, 0.05), 1.0, rot(-0.35 + 0.1 * sin(3 * t)) @ roll(0.25))


def cloud(m, c, w, seed):
    r = np.random.default_rng(seed + 60).random((26, 3))
    x = (r[:, 0] - 0.5) * 9
    lift = np.sqrt(np.clip(1 - (x / 4.6) ** 2, 0, 1))
    q = np.stack((x, r[:, 1] * 2.3 * lift, (r[:, 2] - 0.5) * 2.4), 1)
    m.air.emit(c + w * q, w * (0.7 + 1.3 * lift), 0.62, 2, r[:, 2])


def scene_maks(m, t):
    g = 0.30 + 0.70 * ease(t_maks - 0.1, W("хмар") + 0.25, t)
    glass(m, TOWER, g)
    o = TOWER + V(-1.7, 0, 6.3)
    a = 0.5 + 0.5 * sin(5 * t)
    Maks(m, t, o, -0.05, nod=-0.10, turn=0.1 * sin(2 * t), expression="smile",
         hands=[hand(o, 0, -0.95, 2.5 + 0.12 * a, 0.35), hand(o, 0, 0.95, 2.5 + 0.12 * (1 - a), 0.35)])
    for i, (x, y, z, w) in enumerate([(-9, 25, 2, 1.0), (7.5, 27, 5, 1.1), (-2.5, 30.5, 6.5, 0.8), (12, 21, -2, 0.9), (-13, 32, -4, 1.2)]):
        cloud(m, TOWER + V(x + 0.25 * t % 4, y, z), w, i)


def scene_roof(m, t):
    top = TOWER + up * 34.3
    glass(m, TOWER)
    u = t - t_roof
    o = top + V(0, 0, 1.6)
    sweep = ease(W("краєвидом") - 0.25, W("краєвидом") + 0.3, t)
    Maks(m, t, o, 0.0, turn=0.35 * sweep, nod=-0.06, expression="smile", lean=-0.05,
         hands=[hand(o, 0, -0.5, 1.55, 0.35), lerp(hand(o, 0, 0.5, 2.3, 0.7), hand(o, 0, 1.25, 2.6, 0.45), sweep)])
    balloons(m, top + V(-2.5, 0.2, 0.8), t, 5)
    balloons(m, top + V(2.6, 0.2, 0.2), t + 2, 5)
    for i in range(7):
        cloud(m, top + V(-14 + 4.6 * i, -4.6 + 0.9 * sin(i * 2), -9 - 3 * (i % 3)), 1.15, i)


def scene_run(m, t):
    glass(m, TOWER)
    u = t - t_run
    for i in range(9):
        a = TOWER + V(-9.8 + 1.0 * (i % 3) + 0.42 * i, 0, 19.0 - 1.95 * i + 0.8 * (i % 2)) - V(0.35, 0, -0.35)
        goal = TOWER + V(0, 0, 4.4)
        d = goal - a
        yaw = np.arctan2(d[0], d[2])
        walk(m, u + 0.13 * i, folk[i % 6], a, yaw, stride=1.12, cadence=3.7, running=True, wave=0.9 if i % 3 == 0 else 0,
             id=f"r{i}", expression="smile")
        o = a + rot(yaw)[:, 2] * (u + 0.13 * i) * 3.7 * 1.12
        m.air.emit(o + V(-0.4, 0.15, 0.4), 0.42, 0.35, 3, 0.2 * i)
    o = TOWER + V(1.75, 0, 6.6)
    Maks(m, t, o, -0.5, hands=[hand(o, -0.5, -0.9, 2.2, 0.6), hand(o, -0.5, 0.7, 2.75 + 0.15 * sin(11 * t), 0.4)])


def scene_mon(m, t):
    skyline(m, t)
    u = t - t_mon
    k = W("цятка") - 0.3 - t_mon
    p = V(-13, 57, -100)
    s = ease(k, k + 0.25, u) * (1 + 0.12 * sin(14 * t))
    if s > 0.01:
        m.ball(p, 1.15 * s, 143, n=16, m=10)
        r = 2.2 + 5 * ((u - k) * 1.1 % 1)
        a = np.linspace(0, 2 * pi, 25)
        for i in range(24):
            q1, q2 = (p + r * V(cos(x), sin(x), 0) for x in (a[i], a[i + 1]))
            m.rod(q1, q2, 0.42 * (1 - (u - k) * 1.1 % 1) + 0.03, 147, 0, 5)


def scene_tue(m, t):
    skyline(m, t)
    meteor(m, V(-3.5, 21.8, -31.6), 2.4 + 0.25 * (t - t_tue), V(0.45, -1, 0.2), t, 0.55)
    o = V(1.6, 0, 7.6)
    u = t - t_tue
    pose(m, t, folk[4], o, 2.72, turn=0.25, nod=-0.30, hands=[hand(o, 2.72, -0.5, 1.3, 0.2), hand(o, 2.72, 0.32, 3.12, 0.56)], id="gaze", expression="surprised")


def scene_wed(m, t):
    k = W("замовкли")
    fright = ease(k - 0.05, k + 0.25, t)
    y = 7.2
    meteor(m, V(-3.2, 22.0, -30), 5.2, V(0.35, -1, 0.3), t, 0.4, 0.35)
    path = curve([V(-6, y - 0.25, 0), V(-2, y, 0), V(2.5, y + 0.05, 0), V(7, y + 0.5, 0)], 24)
    tube(m, path, np.linspace(0.17, 0.12, 24), 82, 0.035, 12)
    for i in range(9):
        R = rot(i * 1.3) @ roll(0.4 * sin(i))
        blob(m, path[(3 * i + 1) % 24] + V(0, 0.18 + 0.05 * sin(2 * t + i), 0.1 * sin(i)), (0.3, 0.05, 0.16), 81 if i % 2 else 80, R, 0.02, 10, 7)
    for i, x in enumerate((-1.15, 0.05, 1.2)):
        o = V(x, y + 0.17 - 0.0 * i, 0)
        sing = 1 - ease(k - 0.25 + 0.08 * i, k + 0.05 + 0.08 * i, t)
        yaw = lerp(0.35 * (1 - i), [2.7, 3.3, 3.7][i], ease(k + 0.32 + 0.1 * i, k + 0.6 + 0.1 * i, t))
        shake = 0.012 * sin(60 * t + i) * fright
        bird(m, o + V(shake, 0, 0), yaw, t + 0.3 * i, sing, fright)
        if sing > 0.4:
            for j in range(2):
                a = (t * 1.2 + 0.5 * j + 0.3 * i) % 1
                q = o + V(0.25 + 0.3 * sin(4 * a), 1.05 + 1.0 * a, 0.2)
                m.ball(q, (0.08 * (1 - a) + 0.02, 0.06 * (1 - a) + 0.02, 0.04), 90, n=8, m=6)
                m.rod(q + V(0.07, 0, 0), q + V(0.07, 0.3 * (1 - a) + 0.04, 0), 0.016, 90, 0, 5)


def scene_knock(m, t):
    glow = V(-4.6, 10.9, -24)
    meteor(m, glow, 2.1, V(0.4, -1, 0.3), t, 0.4, 0.3)
    skyline(m, t)
    open_ = ease(knocks[2] + 0.24, knocks[2] + 0.62, t)
    hatch(m, HOLE, 1.75 * open_)
    o = V(-1.95, 0, 0.75)
    hit = max(gesture(t, k - 0.12, k + 0.1) for k in knocks)
    lean = 0.42 * (1 - 0.75 * open_)
    k_hand = hand(o, 1.3, 0.25, 1.35 - 0.42 * hit, 1.35)
    Marta(m, t, o, 1.3, lean=lean, nod=0.15 - 0.1 * open_, turn=-0.75 + 0.2 * open_,
          hands=[hand(o, 1.3, -0.4, 1.35, 0.3), lerp(k_hand, hand(o, 1.3, 0.3, 1.9, 0.6), open_)],
          expression="sad" if open_ < 0.4 else "surprised")
    if open_ > 0.05:
        q = HOLE + V(0.05, -3.1 + 1.55 * open_, 0.1)
        Ostap(m, t, q, -0.55, turn=-0.4, nod=-0.05, expression="smile", hands=[hand(q, -0.5, -0.75, 1.95, 0.5), hand(q, -0.5, 0.75, 2.6, 0.45)])


wave_path = [(0, -96), (0.5, -86), (1.6, -48), (2.4, -28), (3.0, -15), (3.5, -3), (3.95, 12), (6, 60)]


def front(t):
    span = W("краєвид") - t_hit
    x = [a * span / 3.2 for a, _ in wave_path]
    return float(np.interp(t - t_hit, x, [b for _, b in wave_path]))


def scene_impact(m, t):
    u = t - t_hit
    hatch(m, V(0, 0, 4.5))
    if u < 0:
        p = lerp(FALL1, FALL0, sat(-u / 0.6))
        meteor(m, p, 8.5, FALL1 - FALL0, t, 1.0, 1)
    z = front(t)
    m.uniforms["flash"] = 2.4 * np.exp(-3.4 * max(u, 0)) * (u > 0) + 0.55 * ease(0.3, 1.6, u)
    m.uniforms["burst"] = (1.0, 12.0, z if u > 0 else -96)
    zt = TOWER[2]
    hit = ease(zt - 5, zt + 3, z)
    if hit < 0.02:
        skyline(m, t)
    else:
        # The tower snaps into tumbling drums.
        age = (z - zt + 5) / 24
        for i in range(9):
            y = 34 * (i + 0.5) / 9
            fly = max(0, age - 0.02 * i)
            q = TOWER + V(-0.6 * i * fly, y - 7 * fly**2 + 5 * fly, 22 * fly * (0.4 + 0.08 * i))
            R = tilt((0.5 + 0.16 * i) * 1.6 * fly) @ roll(0.7 * fly * sin(i * 2))
            r = 3.6 - 0.07 * i
            m.shape(q, [0.01, r, r, 0.01], [-1.85, -1.85, 1.85, 1.85], 97, 0, R, 26)
            for j in range(4):
                e = i * 7 + j
                m.box(q + fly * 9 * V(sin(e), cos(2 * e), 0.6 + sin(3 * e)), V(1.1, 0.9, 0.12), 85, 0, rot(e + 6 * fly) @ tilt(4 * fly + e))
    if u > 0:
        # Fireball where it landed, then the wall of heat.
        grow = 1 - np.exp(-2.6 * u)
        c = V(1, 6, -100)
        blaze = 1 - np.exp(-1.5 * u)
        m.ball(V(1, -6, -170), V(118, 118, 4) * blaze + 0.1, 147, 0, eye3, 60, 30)
        m.ball(V(1, -6, -160), V(78, 78, 4) * blaze + 0.1, 143, 0, eye3, 60, 30)
        for i in range(16):
            a = i * 2.4
            r = 15 * grow
            m.ball(c + r * V(cos(a) * 0.75, 0.55 + 0.6 * abs(sin(1.7 * i)), 0.2 * sin(a)), 8 * grow + 0.1, 141 if i % 3 else 143, 0, rot(i), 14, 9)
        m.air.emit(c + np.array([[14 * sin(i * 2.4) * grow, 24 * grow + 7 * cos(i * 1.7), 6] for i in range(22)]), 9 * grow + 0.1, 0.55, 3, 0.3)
        if u > 0.25:
            swell = ease(0.2, 1.0, u)
            for i in range(66):
                x = (i - 32.5) * 1.9 + 1.5 * sin(i * 5.1)
                roll_ = (t * 2.2 + i * 0.618) % 1
                y = (1.2 + 8.5 * roll_ * (0.7 + 0.3 * sin(i * 2.7))) * swell
                size = (2.6 + 1.7 * sin(roll_ * pi)) * swell
                m.ball(V(x, y, z - 3.2 * roll_ + 1.6 * sin(i * 3.3)), size, 143 if i % 4 == 0 else 141, 0, rot(i + 3 * t), 11, 8)
            a, b, c2 = np.random.default_rng(3).random((3, 70))
            m.air.emit(np.stack(((a - 0.5) * 110, (6 + 12 * b) * swell, z - 5 - 6 * c2), 1), 4.2 * swell, 0.62, 3, c2)
            m.air.emit(np.stack(((b - 0.5) * 100, 0.6 + 2 * c2, z + 2 + 5 * a), 1), 1.5, 0.4, 1, a)
            for i in range(26):
                r = np.random.default_rng(i + 50).random(4)
                R = rot(9 * t + i) @ tilt(7 * t * r[1])
                m.box(V((r[0] - 0.5) * 60, 1 + 9 * r[1] + sin(6 * t + i), z + 3 + 6 * r[2]), V(0.3 + r[3], 0.25, 0.7), 101 if i % 2 else 91, 0, R)


def table_things(m, t, thermos=False):
    c = C + V(0.6, -7.76, 0.35)
    if not thermos:
        turned(m, c + V(0, 0, 0), [0.01, 0.2, 0.27, 0.24, 0.1, 0.01], [0, 0.0, 0.15, 0.32, 0.42, 0.44], 109, eye3, 0.02, 20)
        stick(m, c + V(0.2, 0.18, 0), c + V(0.43, 0.36, 0), 0.05, 109, 0.018, 0.03)
        m.air.smoke(c + V(0.43, 0.38, 0), t, 0.16)


def cup(m, p, k=108):
    turned(m, p, [0.01, 0.11, 0.145, 0.125, 0.01], [-0.12, -0.12, 0.12, 0.12, 0.05], k, eye3, 0.018, 14)


def scene_night(m, t):
    ashfall(m, t)
    stars(m, C, 70, 60)
    hatch(m, C + V(-2.4, 0, 0.45))
    cosy = t - W("під", 1)
    f = C + V(0, -9.1, 0.3)
    table_things(m, t)
    a, b = f + V(-0.95, 0, 0), f + V(2.2, 0, 0)
    sip = gesture(t, W("вижили") + 0.1, W("вижили") + 1.5)
    ha = [hand(a, 0.55, -0.45, 1.35, 0.35), hand(a, 0.55, 0.32, 1.72 + 0.5 * sip, 0.72)]
    Ostap(m, t, a, 0.55, turn=-0.1, nod=0.04 - 0.1 * sip, hands=ha, expression="blink" if sip > 0.3 else "smile")
    cup(m, ha[1] + V(0, 0.16, 0.08), 85)
    clink = gesture(t, W("тільки"), W("землею", 1) + 0.6)
    hb = [hand(b, -0.55, -0.32, 1.72 + 0.35 * clink, 0.72), hand(b, -0.55, 0.45, 1.35, 0.35)]
    Marta(m, t, b, -0.55, turn=0.1, nod=0.03, hands=hb, expression="smile")
    cup(m, hb[0] + V(0, 0.16, 0.08), 113)
    # Max's lift has arrived, one storey lower than planned.
    g = C + V(11, -9.12, 0)
    land = W("ліфт")
    drop = 9.0 * (1 - ease(0, 1, sat((t - land + 0.1) / 0.42)) ** 2) if t < land + 0.32 else 0.18 * abs(sin(16 * (t - land - 0.32))) * np.exp(-6 * (t - land - 0.32))
    if t > W("навіть") - 0.9 and m.shot == "below":
        e = g + up * drop
        brick(m, e + V(0, 0.06, -0.1), (4.7, 0.14, 2.3), 98, o=0.03)
        brick(m, e + V(0, 4.0, -0.1), (4.7, 0.22, 2.3), 98, o=0.03)
        for d in (-1, 1):
            brick(m, e + V(2.28 * d, 2.0, -1.1), (0.14, 3.9, 0.14), 98, o=0.02)
            brick(m, e + V(2.28 * d, 2.0, 0.95), (0.14, 3.9, 0.14), 98, o=0.02)
        brick(m, e + V(0, 2.0, -1.22), (4.6, 3.9, 0.06), 87)
        m.rod(e + V(0, 4.1, -0.4), e + V(0.3, 9, -0.6), 0.05, 90, 0, 6)
        dizzy = t - land
        for i, x in enumerate((-1.55, 1.55)):
            pose(m, t, folk[i], e + V(x, 0.12, -0.15), -0.25 * x / 1.5, bank=0.07 * sin(6 * t + i), hands=[e + V(x - 0.5, 2.75, 0.45), e + V(x + 0.5, 2.75, 0.45)], id=f"lift{i}", expression="surprised")
        calm = ease(land + 0.75, land + 1.05, t)
        o = e + V(0, 0.12, 0.35)
        Maks(m, t, o, 0, tip=-0.30, bank=0.05 * sin(7 * t) * (1 - calm), turn=-0.25 * calm, expression="surprised" if calm < 0.5 else "smile",
             hands=[lerp(e + V(-0.6, 2.8, 0.8), e + V(-0.5, 1.6, 0.7), calm), lerp(e + V(0.6, 2.8, 0.8), e + V(0.62, 3.75, 0.55), calm)])
        if 0 < dizzy - 0.3 < 1.1:
            m.air.powder(g + V(0, 0.4, 1.0), (dizzy - 0.3) / 1.1, 2.6)
        if dizzy > 0.4:
            for i in range(5):
                a_ = 5 * t + i * 2 * pi / 5
                m.ball(o + V(0.85 * cos(a_), 4.0 + 0.05 * sin(9 * t + i), 0.5 * sin(a_)), 0.085, 143, n=8, m=6)


def flask(m, o, s=1.0, cap=True):
    turned(m, o, s * V(0.01, 0.30, 0.32, 0.32, 0.30, 0.2, 0.19, 0.01), s * V(0, 0.0, 0.06, 0.95, 1.05, 1.18, 1.26, 1.26), 109, eye3, 0.028, 28)
    m.shape(o, s * V(0.324, 0.324), s * V(0.26, 0.42), 108, n=28)
    m.shape(o, s * V(0.324, 0.324), s * V(0.5, 0.55), 88, n=28)
    if cap:
        turned(m, o + up * 1.24 * s, s * V(0.01, 0.22, 0.24, 0.21, 0.01), s * V(0, 0.0, 0.05, 0.3, 0.32), 89, eye3, 0.025, 22)


def surface_fire(m, t, x0=-9, x1=16, n=15):
    for i in range(n):
        x = lerp(x0, x1, (i + 0.5) / n)
        if -3.9 < x < -0.9:
            continue
        flames(m, C + V(x, 0, 0.9 - 1.6 * (i % 3)), t, 1.5 + 0.55 * sin(i * 2.2), i, 7)


def scale(m, o, level, k, t):
    """A big thermometer: level 0..1."""
    m.shape(o, [0.01, 0.17, 0.17, 0.12, 0.01], [0, 0.02, 2.1, 2.24, 2.27], 108, n=16)
    turned(m, o, [0.01, 0.2, 0.2, 0.14, 0.01], [-0.02, 0.0, 2.1, 2.27, 2.3], 108, eye3, 0.03, 16)
    blob(m, o + V(0, -0.05, 0.03), 0.31, k, eye3, 0.035)
    m.rod(o + V(0, 0.1, 0.17), o + V(0, 0.2 + 1.8 * level, 0.17), 0.075, k, 0, 9)
    for i in range(6):
        m.box(o + V(0.10, 0.45 + 0.3 * i, 0.205), V(0.1, 0.025, 0.02), 90)


def scene_below(m, t):
    scene_night(m, t)


def scene_thermos(m, t):
    f = C + V(0, -9.1, 0.3)
    u = t - t_why
    k = W("термос")
    present = ease(k - 0.4, k + 0.05, t)
    a = f + V(-1.0, 0, 0.1)
    p = lerp(C + V(0.45, -7.77, 0.45), C + V(0.1, -7.1, 1.25), present)
    hs = [hand(a, 0.35, -0.55, 1.4 + 0.75 * (1 - present), 0.45), lerp(hand(a, 0.35, 0.45, 1.5, 0.5), p + V(-0.25, 0.32, 0.0), present)]
    hs[0] = lerp(hs[0], p + V(-0.32, 0.72, 0.05), present)
    Ostap(m, t, a, 0.35, turn=-0.25, nod=-0.05 + 0.1 * present, hands=hs, expression="smile")
    flask(m, p, 0.95)
    b = f + V(2.35, 0, 0)
    q = 1 - ease(k - 0.1, k + 0.4, t)
    Marta(m, t, b, -0.6, turn=-0.1, bank=0.08 * q, nod=-0.03,
          hands=[lerp(hand(b, -0.6, -0.45, 1.5, 0.5), hand(b, -0.6, -0.25, 2.3, 0.62), q), hand(b, -0.6, 0.42, 1.35, 0.4)], expression="surprised" if q > 0.5 else "smile")
    table_things(m, t, True)


def scene_heat(m, t):
    m.uniforms["heat"] = ease(t_hell - 0.05, t_hell + 0.35, t)
    surface_fire(m, t)
    hatch(m, C + V(-2.4, 0, 0.45))
    scale(m, C + V(1.1, 0.35, 2.3), 0.55 + 0.45 * ease(t_hell, t_hell + 0.7, t), 142, t)
    scale(m, C + V(2.75, -8.75, 1.1), 0.85 - 0.62 * ease(W("прохолодно") - 0.4, W("прохолодно") + 0.4, t), 144, t)
    f = C + V(0, -9.1, 0.3)
    a = f + V(-1.1, 0, 0)
    cold = ease(W("погребі") - 0.35, W("погребі"), t)
    ha = [hand(a, 0.4, -0.45, 1.35, 0.35), hand(a, 0.4, 0.45, 1.6 + 1.05 * cold, 0.6)]
    Ostap(m, t, a, 0.4, hands=ha, expression="smile", turn=-0.2)
    b = f + V(1.25, 0, -0.45)
    Marta(m, t, b, -0.15, hands=[hand(b, 0, -0.35, 1.7, 0.45), hand(b, 0, 0.35, 1.7, 0.45)], expression="smile", bank=0.03 * sin(3 * t))


def scene_dino(m, t):
    k = W("впав")
    gone = W("зникли")
    look = ease(k - 0.5, k, t)
    q = lerp(E + V(-40, 74, -120), E + V(13, 3, -88), sat((t - t_dino) / (W("астероїд") + 0.35 - t_dino)) ** 1.3)
    boom = W("астероїд") + 0.35
    if t < boom:
        meteor(m, q, 5.5, V(53, -71, 32), t, 0.8)
    else:
        v = t - boom
        m.uniforms["flash"] = 2.0 * np.exp(-3 * v) + 0.35
        m.uniforms["burst"] = tuple(E + V(13, 10, -60))
        g = 1 - np.exp(-2.4 * v)
        for i in range(14):
            a = i * 2.4
            m.ball(E + V(13, 5, -92) + 15 * g * V(cos(a), 0.5 + 0.6 * abs(sin(1.7 * i)), 0), 7.5 * g + 0.1, 141 if i % 3 else 143, 0, eye3, 12, 8)
    pf = t - gone - 0.12
    if pf < 0.08:
        longneck(m, E + V(-3.6, 0, -6.5), -0.35, t, 1.0, look)
        rex(m, E + V(3.3, 0, -3.4), 3.55, t, 0.78, look)
        longneck(m, E + V(9.5, 0, -15), 3.4, t + 1, 0.8, look, 85)
    if pf > -0.05:
        for i, (x, y, z, r) in enumerate([(-3.6, 3, -5, 3.6), (-0.8, 7, -5, 2.4), (3.2, 2.6, -2.4, 2.8), (9, 3, -13, 3)]):
            m.air.powder(E + V(x, y, z), sat(pf / 1.0) * 0.98, r)
    if t > boom - 0.1:
        h, G = critter(m, E + V(-5.2, -0.62 + 0.45 * ease(boom, boom + 0.3, t) - 1.5 * ease(boom + 0.55, boom + 0.8, t), 1.2), 0.5, t, 0.95, chew=0, scared=1)


def scene_burrow(m, t):
    k = W("предки")
    hero = ease(k - 0.28, k + 0.05, t)
    y = -6.95
    m.uniforms["flash"] = 0.0
    m.uniforms["heat"] = 0.55 * (1 - ease(t_small, t_small + 3, t))
    critter(m, E + V(-1.75, y, 0.2), 0.55, t, 1.0, look=0.1 * sin(2 * t))
    critter(m, E + V(1.8, y, 0.1), -0.55, t + 0.7, 0.95, look=0.1 * sin(2.3 * t))
    FINE[0] = 1.9
    critter(m, E + V(0.05, y - 0.05, 0.75), 0.0, t + 0.2, 1.12, hero=hero, chew=1.0 if hero < 0.2 else 0.0, wave=ease(k + 0.05, k + 0.3, t))
    FINE[0] = 1.0
    critter(m, E + V(-0.85, y + 0.05, -0.75), 0.2, t + 0.4, 0.62)
    critter(m, E + V(0.95, y + 0.05, -0.75), -0.3, t + 0.9, 0.62)


SPROUT = D + V(2.15, 0, 2.5)


def scene_year(m, t):
    ashfall(m, t, 90)
    open_ = ease(W("відчинився") - 0.1, W("відчинився") + 0.4, t)
    hatch(m, D, 1.8 * open_)
    sprout(m, SPROUT, 0.8, t)
    if open_ > 0.05:
        r = ease(W("відчинився") + 0.1, W("відчинився") + 0.7, t)
        q = D + V(0, -3.3 + 1.8 * r, 0.1)
        Ostap(m, t, q, 0.15, turn=0.5 * sin(2.2 * (t - W("відчинився"))), nod=-0.08, expression="surprised",
              hands=[hand(q, 0.15, -0.8, 1.95, 0.55), hand(q, 0.15, 0.8, 1.95, 0.55)])
        if r < 1:
            m.air.powder(D + V(0, 0.7, 0.3), 0.2 + 0.7 * r, 1.3)


def scene_sprout(m, t):
    ashfall(m, t, 60)
    hatch(m, D, 1.8)
    k = W("картоплина", 2)
    g = 0.35 + 0.65 * ease(t_ash, W("паросток") + 0.3, t)
    sprout(m, SPROUT, g, t)
    for i in range(9):
        a = i * 0.7
        blob(m, SPROUT + V(0.3 * cos(a), 0.0, 0.3 * sin(a)), (0.16, 0.09, 0.16), 100, rot(a), 0.02, 9, 6)
    bend = ease(W("марта", 3) - 0.1, W("нахилилася") + 0.45, t)
    joy = ease(k - 0.08, k + 0.2, t)
    o = SPROUT + V(1.55 + 1.3 * (1 - ease(t_ash, W("марта", 3), t)), 0, -0.75)
    yaw = -0.75
    Marta(m, t, o, yaw, lean=0.55 * bend - 0.12 * joy, nod=0.32 * bend - 0.22 * joy, turn=0.18, bob=-0.16 * bend,
          hands=[lerp(hand(o, yaw, -0.5, 1.3, 0.3), hand(o, yaw, -0.42, 1.15 + 0.75 * joy, 0.95), bend), lerp(hand(o, yaw, 0.5, 1.3, 0.3), hand(o, yaw, 0.42, 1.15 + 0.75 * joy, 0.95), bend)],
          expression="surprised" if joy > 0.3 else "smile")
    q = D + V(0, -1.5, 0.1)
    Ostap(m, t, q, 0.55, turn=0.1, nod=0.05, expression="smile", hands=[hand(q, 0.5, -0.8, 1.95, 0.55), hand(q, 0.5, 0.8, 1.95, 0.55)])


def scene_kin(m, t):
    ashfall(m, t, 50)
    hatch(m, D + V(-3.2, 0, -2.6), 1.8)
    k = W("рідня")
    pull = ease(k - 0.45, k - 0.02, t)
    a = D + V(-0.62, 0, 0.6)
    b = D + V(1.15, 0, 0.15)
    p = D + V(0.12, 1.2 + 1.25 * pull, 1.75)
    ha = [hand(a, 0.3, -0.55, 1.4, 0.35), p + V(-0.16, -0.24, -0.02)]
    Ostap(m, t, a, 0.3, turn=0.12 - 0.3 * ease(k + 0.5, k + 0.9, t), nod=0.06 * (1 - pull), hands=ha, expression="blink" if 0 < t - k - 1.1 < 0.14 else "smile")
    laugh = ease(k + 0.35, k + 0.7, t)
    Marta(m, t, b, -0.35, turn=-0.1, nod=-0.16 * laugh, bob=0.04 * abs(sin(9 * t)) * laugh, hands=[hand(b, -0.35, -0.3, 1.75, 0.5), hand(b, -0.35, 0.35, 1.75, 0.5)],
          expression="blink" if laugh > 0.4 else "surprised")
    potato(m, p, 1.05, rot(0.12 * sin(2 * t)) @ roll(0.06 * sin(3 * t)), 1.0)
    sprout(m, p + V(0.03, 0.22, 0), 0.52, t)


# ---------------------------------------------------------------- cameras
def K(o, *rows):
    return [(t, tuple(o + V(*e)), tuple(o + V(*a)), f, *b) for t, e, a, f, *b in rows]


day = ((0, 0, -8), 30)
cut = lambda o: (tuple(o + V(0, -2, 0)), 26)
wd = W("униз")
shots = [
    Shot("dig", 0, K(B,
        (-0.6, (3.5, 5.0, 27), (0.5, 13.0, -14), 52, 2),
        (0.9, (2.5, 6.5, 25), (0.5, 12.0, -10), 52, 1),
        (W("копав") - 0.25, (1.2, 2.2, 19), (0, 1.6, -2), 50, 0),
        (wd + 0.02, (1.3, -5.2, 10.5), (0, -6.7, 0), 47, -1),
        (t_boh + 0.8, (1.0, -6.0, 9.2), (0.05, -7.0, 0.2), 45, 0)),
        light="day", shadow=cut(B), sd=0.24, fast=((W("копав") - 0.4, wd + 0.2),)),
    Shot("scope", t_boh, K(A,
        (t_boh - 0.5, (0.5, 1.35, 9.6), (-2.1, 2.75, 3), 46, -2),
        (t_space + 0.6, (-0.1, 1.5, 8.2), (-2.15, 2.9, 3), 44, 1)),
        light="night", shadow=day, sd=0.15),
    Shot("space", t_space, K(SP,
        (t_space - 0.5, (0.5, 1.5, 9.5), (-2.4, 0.8, -10), 54, -5),
        (t_marta + 0.6, (0.0, 0.2, 8.0), (-0.4, -0.6, -10), 60, 4)),
        light="space", shadow=((0, 600, -10), 30), sd=0.3, fast=((t_marta - 0.7, t_marta),)),
    Shot("laugh", t_marta, K(A,
        (t_marta - 0.4, (0.3, 2.1, 9.8), (-1.35, 1.75, 0), 43, 0),
        (t_tato + 0.5, (-0.1, 1.8, 9.0), (-1.4, 1.8, 0), 42, 0)),
        light="day", shadow=day, sd=0.3),
    Shot("tato", t_tato, K(A,
        (t_tato - 0.4, (0.35, 1.55, 6.3), (0.12, 1.15, 0), 38, 0),
        (W("картоплина") + 0.1, (0.3, 1.5, 5.4), (0.16, 1.2, 0), 38, 0),
        (t_maks + 0.6, (0.28, 1.45, 4.9), (0.2, 1.25, 0), 38, 0)),
        light="day", shadow=day, sd=0.2),
    Shot("maks", t_maks, K(TOWER,
        (t_maks - 0.4, (-2.6, 1.0, 12.4), (-1.5, 2.3, 5), 50, 0),
        (W("збудував") + 0.1, (-3.0, 0.8, 12.6), (-1.2, 3.2, 4), 54, -2),
        (W("хмар") + 0.15, (-4.6, 0.7, 15.5), (0, 19.0, 0), 74, 3),
        (t_roof + 0.6, (-4.8, 0.7, 15.8), (0, 20.0, 0), 74, 4)),
        light="day", shadow=((15, 6, -14), 26), sd=0.26),
    Shot("roof", t_roof, K(TOWER + up * 34.3,
        (t_roof - 0.4, (-1.6, 2.7, 9.0), (0.2, 2.35, 1.2), 42, 2),
        (t_run + 0.5, (-2.3, 2.9, 10.2), (0.5, 2.2, 1.0), 44, -1)),
        light="day", shadow=((15, 34, -14), 20), sd=0.3),
    Shot("run", t_run, K(TOWER,
        (t_run - 0.4, (-6.0, 2.1, 22.5), (-1.9, 4.0, 5), 58, -3),
        (t_mon + 0.6, (-3.8, 1.8, 19.8), (-0.5, 4.0, 4), 58, 2)),
        light="day", shadow=((13, 0, -5), 24), sd=0.3, fast=((t_run, t_mon),)),
    Shot("mon", t_mon, K(A,
        (t_mon - 0.4, (2.2, 3.4, 25), (2.0, 19, -20), 56, 0),
        (t_tue + 0.5, (2.2, 3.4, 23.6), (1.6, 19.6, -20), 55, 0)),
        light="day", shadow=((2, 0, -14), 36), sd=0.3),
    Shot("tue", t_tue, K(A,
        (t_tue - 0.4, (2.2, 2.7, 14.6), (1.2, 7.4, -8), 62, -1),
        (0.65 * (t_tue - 0.4) + 0.35 * (t_wed + 0.5), (2.09, 2.645, 14.05), (0.98, 7.565, -8), 62, 0.1),
        (t_wed + 0.5, (2.0, 2.6, 13.6), (0.8, 7.7, -8), 62, 1)),
        light="blaze", shadow=((2, 0, -10), 34), sd=0.4),
    Shot("wed", t_wed, K(A,
        (t_wed - 0.4, (0.35, 7.3, 6.2), (0.05, 8.35, 0), 47, 0),
        (0.65 * (t_wed - 0.4) + 0.35 * (t_knock + 0.5), (0.212, 7.245, 5.76), (0.022, 8.35, 0), 47, 0),
        (t_knock + 0.5, (0.1, 7.2, 5.4), (0.0, 8.35, 0), 47, 0)),
        light="dusk", shadow=((0, 4, -10), 34), sd=0.4),
    Shot("knock", t_knock, K(A,
        (t_knock - 0.4, (1.7, 2.0, 8.4), (-0.75, 1.75, 0), 44, 0),
        (t_impact + 0.5, (1.4, 2.0, 7.6), (-0.6, 1.95, 0), 44, 0)),
        light="blaze", shadow=day, sd=0.3),
    Shot("impact", t_impact, K(A,
        (t_impact - 0.4, (2.6, 2.6, 15.5), (3.2, 15.0, -40), 64, 0),
        (t_hit + 0.05, (2.6, 2.6, 15.5), (3.2, 14.0, -40), 64, 0),
        (t_hit + 0.30, (2.7, 2.9, 15.7), (3.2, 13.4, -40), 65, 3),
        (t_hit + 0.55, (2.5, 2.5, 15.4), (3.2, 13.4, -40), 64, -2),
        (t_hit + 0.85, (2.6, 2.6, 15.6), (3.3, 13.3, -40), 64, 0),
        (W("вежу", 2), (2.7, 2.4, 16.4), (4.6, 12.5, -36), 68, -2),
        (t_night + 0.6, (2.7, 2.0, 18.0), (3.8, 9.5, -36), 74, 2)),
        light="blaze", shadow=((2, 0, -14), 36), sd=0.15, fast=((t_impact, t_night),)),
    Shot("night", t_night, K(C,
        (t_night - 0.4, (1.8, 4.6, 15), (0.4, 4.0, -4), 50, 0),
        (W("рік", 1) - 0.1, (1.0, 3.2, 14), (0.2, 2.2, -2), 50, 0),
        (W("вижили") + 0.05, (0.5, -5.5, 11.6), (0.2, -6.4, 0), 47, 0),
        (W("землею") + 0.25, (0.5, -6.1, 10.6), (0.25, -6.7, 0), 47, 0),
        (W("навіть") + 0.05, (1.0, -6.0, 10.8), (0.8, -6.6, 0), 47, 0),
        (W("гостями") - 0.1, (4.6, -5.8, 11.3), (4.6, -6.5, 0), 47, 0),
        (W("ліфт") - 0.25, (10.6, -5.7, 11.6), (10.9, -6.4, 0), 48, 0),
        (W("ліфт") + 0.2, (11.0, -5.6, 11.8), (11, -6.5, 0), 48, 0),
        (t_why + 0.7, (11.2, -6.0, 10.0), (11, -6.7, 0), 47, 0)),
        light="gloom", shadow=cut(C), sd=0.24, fast=((W("рік", 1), W("землею")), (W("навіть"), W("ліфт") + 0.3))),
    Shot("below", t_below, K(C,
        (t_night - 0.4, (1.8, 4.6, 15), (0.4, 4.0, -4), 50, 0),
        (W("рік", 1) - 0.1, (1.0, 3.2, 14), (0.2, 2.2, -2), 50, 0),
        (W("вижили") + 0.05, (0.5, -5.5, 11.6), (0.2, -6.4, 0), 47, 0),
        (W("землею") + 0.25, (0.5, -6.1, 10.6), (0.25, -6.7, 0), 47, 0),
        (W("навіть") + 0.05, (1.0, -6.0, 10.8), (0.8, -6.6, 0), 47, 0),
        (W("гостями") - 0.1, (4.6, -5.8, 11.3), (4.6, -6.5, 0), 47, 0),
        (W("ліфт") - 0.25, (10.6, -5.7, 11.6), (10.9, -6.4, 0), 48, 0),
        (W("ліфт") + 0.2, (11.0, -5.6, 11.8), (11, -6.5, 0), 48, 0),
        (t_why + 0.7, (11.2, -6.0, 10.0), (11, -6.7, 0), 47, 0)),
        light="cosy", shadow=cut(C), sd=0.24, fast=((W("рік", 1), W("землею")), (W("навіть"), W("ліфт") + 0.3))),
    Shot("thermos", t_why, K(C,
        (t_why - 0.4, (1.6, -5.9, 9.0), (0.55, -6.75, 0), 46, 0),
        (W("термос") - 0.45, (1.4, -6.0, 8.6), (0.5, -6.75, 0), 46, 0),
        (W("термос") + 0.15, (0.6, -6.3, 6.4), (-0.05, -6.65, 0.7), 42, 0),
        (t_hell + 0.5, (0.55, -6.3, 6.1), (-0.05, -6.6, 0.7), 42, 0)),
        light="cosy", shadow=cut(C), sd=0.2),
    Shot("heat", t_hell, K(C,
        (t_hell - 0.4, (1.0, 2.2, 13.0), (0.4, 0.9, 0), 50, 0),
        (W("пекло") + 0.3, (0.9, 1.6, 13.5), (0.3, 0.2, 0), 50, 0),
        (W("метрів") + 0.2, (0.6, -3.4, 16.0), (0.2, -3.9, 0), 50, 0),
        (W("прохолодно") + 0.1, (0.5, -5.9, 12.0), (0.25, -6.5, 0), 47, 0),
        (t_dino + 0.6, (0.5, -6.1, 11.0), (0.25, -6.6, 0), 47, 0)),
        light="blaze", shadow=cut(C), sd=0.26, fast=((W("пекло"), W("прохолодно")),)),
    Shot("dino", t_dino, K(E,
        (t_dino - 0.4, (-1.5, 2.2, 17.5), (0.4, 5.6, -8), 58, 2),
        (W("тому") + 0.0, (-0.8, 2.3, 16.5), (0.6, 5.6, -8), 58, -1),
        (W("зникли") + 0.1, (-0.6, 2.4, 18.0), (0.6, 5.0, -8), 58, 0),
        (t_small + 0.6, (-0.8, 2.2, 18.4), (0.4, 4.4, -8), 58, 0)),
        light="dawn", shadow=((1200, 0, -8), 32), sd=0.26),
    Shot("burrow", t_small, K(E,
        (t_small - 0.4, (-2.0, -1.2, 14.5), (-0.7, -2.8, 0), 47, 0),
        (W("звірята") + 0.3, (-0.6, -4.3, 10.5), (-0.1, -5.2, 0), 46, 0),
        (W("предки") - 0.6, (0.3, -5.3, 7.6), (0.02, -5.75, 0.4), 44, 0),
        (W("предки") + 0.15, (0.15, -5.75, 4.9), (0.06, -5.95, 0.7), 40, 0),
        (t_year + 0.6, (0.12, -5.8, 4.6), (0.06, -5.95, 0.7), 40, 0)),
        light="cosy", shadow=cut(E), sd=0.24),
    Shot("year", t_year, K(D,
        (t_year - 0.4, (-1.6, 2.7, 13.5), (0.9, 2.6, -2), 48, 0),
        (t_ash + 0.6, (-0.6, 2.1, 10.5), (0.8, 1.7, 0), 46, 0)),
        light="hope", shadow=((900, 0, -4), 26), sd=0.3),
    Shot("sprout", t_ash, K(D,
        (t_ash - 0.4, (2.6, 0.62, 6.9), (2.15, 0.62, 2.5), 36, 0),
        (W("паросток") + 0.25, (2.6, 0.75, 6.6), (2.2, 0.72, 2.5), 38, 0),
        (W("нахилилася") + 0.2, (2.1, 1.5, 9.4), (2.4, 1.65, 1.9), 41, 0),
        (t_kin + 0.6, (2.1, 1.5, 8.7), (2.45, 1.75, 1.9), 40, 0)),
        light="hope", shadow=((900, 0, -4), 26), sd=0.24),
    Shot("kin", t_kin, K(D,
        (t_kin - 0.4, (0.9, 2.25, 9.0), (0.25, 2.2, 0.4), 43, 0),
        (W("рідня") + 0.3, (0.55, 2.3, 8.0), (0.25, 2.3, 0.6), 43, 0),
        (END + 0.5, (0.45, 2.3, 7.2), (0.22, 2.36, 0.8), 42, 0)),
        light="hope", shadow=((900, 0, -4), 26), sd=0.3),
]

sf = lambda w, n=1, d=0.0: W(w, n) + d
cues = (
    [(0.2 + 0.476 * i, "click") for i in range(4)]
    + [(sf("копав", 1, 0.476 * i - 0.2), "step") for i in range(4)]
    + [(sf("копав", 1, -0.35), "pass"), (t_space, "wind"), (t_marta - 0.35, "pass"), (t_tato + 0.02, "click")]
    + [(sf("картоплина"), "chime"), (sf("вежу", 1), "pass"), (sf("хмар"), "chime"), (t_run, "pass")]
    + [(t_run + 0.135 * i, "step") for i in range(int((t_mon - t_run) / 0.135))]
    + [(sf("цятка"), "chime"), (t_tue, "rumble"), (t_wed, "rumble")]
    + [(k, "click") for k in knocks]
    + [(t_impact, "pass"), (t_hit, "thump"), (t_hit, "thump"), (t_hit + 0.16, "thump"), (t_hit + 0.5, "rumble"), (t_hit + 0.02, "crack"), (t_hit + 0.1, "rumble"), (t_hit + 1.6, "rumble")]
    + [(sf("вежу", 2), "crack"), (sf("вежу", 2, 0.1), "thump"), (t_night, "wind"), (sf("рік", 1), "wind")]
    + [(sf("вижили", 1, -0.2), "pass"), (sf("макс", 2, -0.1), "pass"), (sf("ліфт", 1, 0.32), "thump"), (sf("ліфт", 1, 0.34), "crack")]
    + [(sf("термос"), "chime"), (t_hell, "rumble"), (sf("метрів"), "pass"), (sf("погребі"), "chime")]
    + [(sf("впав"), "pass"), (sf("астероїд", 1, 0.35), "thump"), (sf("астероїд", 1, 0.35), "rumble"), (sf("зникли", 1, 0.1), "thump")]
    + [(t_small, "pass"), (sf("предки"), "chime"), (sf("відчинився"), "click"), (sf("відчинився", 1, 0.3), "thump")]
    + [(sf("паросток"), "chime"), (sf("картоплина", 2), "chime"), (sf("рідня", 1, -0.05), "pass"), (sf("рідня", 1, 0.6), "chime")]
)

scene = Scene(length=END, shots=shots, world=world, animate=animate, cast=(ostap, marta, maks), cues=cues, music=1.0,
              shader=(here / "world.glsl").read_text(encoding="utf-8"))
