"""The round house with stairs outside, its rooms, and the sleeping town below."""
from math import cos, pi, sin

import numpy as np

from engine.characters import DETAIL, SOLID, _slab, _tube
from engine.core import V, eye3, lathe, lerp, roll, rot, tilt, up
from engine.environments import terrain
from models import GLOW, INDOOR, LIT, ROOM, WALL, fat, ink, moved, plate, slipper, SHOES

F = (0.0, 110.0, 220.0, 330.0, 440.0)  # where the doors are, degrees round the house
Y = (1.2, 7.2, 13.2, 19.2, 25.2)
LAND, TREADS = 27.0, 12
TREAD = (110 - 2 * LAND) / TREADS
R_OUT, R_IN, OPEN_ = 5.2, 4.95, 30.0
PANE = 90


def pol(th, r, y=0.0):
    a = np.deg2rad(th)
    return np.stack(np.broadcast_arrays(np.sin(a) * r, y, np.cos(a) * r), -1).astype(float)


def frame(th):
    return rot(np.deg2rad(th))


def ground(th):
    """Height under a foot on the landings and treads."""
    k = int(np.clip(np.floor((th + LAND) / 110), 0, 4))
    q = th - F[k] - LAND
    if q <= 0 or k == 4:
        return Y[k]
    return Y[k] + 0.5 * min(TREADS, np.floor(q / TREAD) + 1)


def ramp(th):
    k = int(np.clip(np.floor((th + LAND) / 110), 0, 4))
    q = (th - F[k] - LAND) / (110 - 2 * LAND)
    if q <= 0 or k == 4:
        return Y[k]
    return Y[k] + 6 * q + 0.25 * min(1, 8 * q, 8 * (1 - q))


def tread_centre(th):
    k = int(np.clip(np.floor((th + LAND) / 110), 0, 4))
    q = th - F[k] - LAND
    return th if q <= 0 or k == 4 else F[k] + LAND + (np.floor(q / TREAD) + 0.5) * TREAD


def sector(m, a0, a1, r0, r1, y0, y1, c, k=WALL, side=None):
    n = max(2, int(abs(a1 - a0) / 4) + 2)
    th = np.linspace(a0, a1, n)
    c, side = ink(c), ink(side or c)

    def add(p, q, nn, col):
        g = np.stack((p, q))
        m.add(g, k, col, n=np.broadcast_to(nn, g.shape))

    o = pol(th, 1.0)
    add(pol(th, r0, y1), pol(th, r1, y1), up, c)
    add(pol(th, r1, y0), pol(th, r0, y0), -up, side)
    add(pol(th, r1, y1), pol(th, r1, y0), o, side)
    add(pol(th, r0, y0), pol(th, r0, y1), -o, side)
    for a, s in ((a0, -1), (a1, 1)):
        e = [pol(a, r, y) for r, y in ((r0, y0), (r1, y0), (r0, y1), (r1, y1))]
        add(np.array([e[0], e[1]]), np.array([e[2], e[3]]), s * frame(a)[:, 0], side)


def curved(m, a0, a1, lo, hi, r, c, k, s=1):
    """A piece of the round wall; lo and hi are heights or functions of the angle."""
    th = np.linspace(a0, a1, int(abs(a1 - a0) / 3) + 2)
    f = lambda q: q(th) if callable(q) else np.full(len(th), q)
    v = np.linspace(0, 1, 7)[:, None]
    p = pol(th[None], r, lerp(f(lo)[None], f(hi)[None], v))
    m.add(p, k, ink(c), n=np.broadcast_to(s * pol(th, 1.0), p.shape))


def arch(k):
    return lambda th: Y[k] + 2.95 + 1.55 * np.sqrt(np.clip(1 - ((th - F[k]) / OPEN_) ** 2, 0, 1))


OUTER = ("#f7dcb4", "#f4b9b0", "#b9dcc4", "#f0c890")
INNER = ("#a893ea", "#ff94ae", "#63cdc8", "#ffa964")


def box(m, p, s, c, k=SOLID, R=eye3):
    m.box(V(*p), V(*s), k, ink(c), R)


def furnish(m, k, build):
    i = len(m.v)
    build(m)
    moved(m, i, frame(F[k]), V(0, Y[k], 0))


def bedroom(m):
    b = lambda p, s, c, R=eye3: box(m, p, s, c, LIT, R)
    b((-1.35, 0.55, 1.9), (3.3, 1.1, 1.9), "#e08a50")
    b((-3.02, 1.2, 1.9), (0.18, 2.4, 2.1), "#c46f3c"), b((0.36, 0.75, 1.9), (0.16, 1.5, 2.1), "#c46f3c")
    m.ball(V(-3.02, 2.45, 1.9), (0.13, 0.35, 0.9), LIT, ink("#c46f3c"))
    _slab(m, V(-1.35, 1.05, 1.9), V(1.62, 0.22, 0.95), SOLID, ink("#fffaf0"), e=0.3)
    _slab(m, V(-2.42, 1.33, 1.9), V(0.46, 0.17, 0.72), SOLID, ink("#d6ecff"), roll(-0.12), e=0.55)
    b((-3.1, 0.55, -0.1), (1.0, 1.1, 1.0), "#ff9a5a"), b((-3.1, 1.14, -0.1), (1.15, 0.1, 1.15), "#fff0d2")
    m.shape(V(-3.1, 1.2, -0.1), [0.01, 0.2, 0.18, 0.05, 0.05], [0, 0, 0.07, 0.1, 0.5], SOLID, ink("#7a5fd0"), n=17)
    m.shape(V(-3.1, 1.65, -0.1), [0.42, 0.24], [0, 0.5], GLOW, ink("#ffe2a0"), n=21)
    m.shape(V(1.0, 0.0, 0.6), [0.01, 1.75, 1.8, 0.01], [0, 0, 0.05, 0.05], LIT, ink("#ff9cae"), n=37)
    m.shape(V(1.0, 0.03, 0.6), [0.01, 1.15], [0.03, 0.035], LIT, ink("#fff0f2"), n=37)
    # Wardrobe, books and a kite at the back.
    b((0.2, 1.7, -3.9), (2.2, 3.4, 1.1), "#7fc7e8")
    for d in (-1, 1):
        b((0.2 + 0.53 * d, 1.75, -3.33), (0.96, 3.0, 0.08), "#a5dcf4"), m.ball(V(0.2 + 0.14 * d, 1.7, -3.25), 0.07, SOLID, ink("#ffd23f"), n=9, m=7)
    b((2.75, 2.5, -3.2), (1.7, 0.12, 0.7), "#c46f3c", rot(-0.7))
    for j, c in enumerate(("#ff6b57", "#ffd23f", "#58b45c", "#7a5fd0", "#5ec1f5")):
        b((2.45 + 0.16 * j, 2.9, -3.35 + 0.13 * j), (0.15, 0.62 + 0.1 * (j % 2), 0.45), c, rot(-0.7))
    m.ball(V(2.9, 0.42, -2.6), 0.42, SOLID, ink("#ff6b57"), n=21, m=13), m.ball(V(2.9, 0.42, -2.6), (0.43, 0.11, 0.43), SOLID, ink("#fffaf0"), roll(0.4), 21, 13)
    for x, c in ((-1.9, "#ffd23f"), (-1.1, "#5ec1f5")):
        b((x, 3.1, -4.35), (0.75, 0.95, 0.06), "#fffaf0"), b((x, 3.1, -4.31), (0.6, 0.8, 0.05), c)


def shoe_shop(m):
    for y in (1.0, 2.1, 3.2):
        for j in range(7):
            a = 180 + (j - 3) * 15
            p = pol(a, 4.45, y)
            m.box(p, V(1.2, 0.1, 0.65), LIT, ink("#c46f3c"), frame(a))
            for e in (-0.28, 0.28):
                slipper(m, p + frame(a) @ V(e, 0.05, 0.0), frame(a) @ rot(pi), SHOES[(j * 3 + int(y * 2) + (e > 0) * 0) % 8], 0.95, (j + int(y)) % 3 == 0)
    rng = np.random.default_rng(8)
    for j in range(15):  # the heap by the door
        a, r = rng.uniform(0, 2 * pi), rng.uniform(0, 0.62)
        slipper(m, V(2.05 + r * cos(a), 0.42 * (1 - r) * (j % 3) * 0.55, 6.6 + 0.8 * r * sin(a)), rot(rng.uniform(0, 6)) @ tilt(rng.uniform(-0.5, 0.5)), SHOES[j % 8], 1.05, j % 4 == 0)
    m.shape(V(0, 0, 6.6), [0.01, 0.85, 0.88, 0.01], [0, 0, 0.05, 0.05], LIT, ink("#7a5fd0"), n=33)


def kitchen(m):
    for j in range(7):
        a = 180 + (j - 3) * 16
        m.box(pol(a, 4.25, 0.75), V(1.25, 1.5, 1.0), LIT, ink("#fff3dc" if j % 2 else "#ffe3b8"), frame(a))
        m.box(pol(a, 4.2, 1.53), V(1.3, 0.1, 1.1), LIT, ink("#e8743a"), frame(a))
        m.box(pol(a, 4.6, 3.0), V(1.3, 0.1, 0.5), LIT, ink("#fff3dc"), frame(a))
        for e in (-0.35, 0.05, 0.42):
            c = ("#ff5c7a", "#ffd23f", "#fffaf0", "#7a5fd0")[(j + int(e * 5)) % 4]
            m.shape(pol(a, 4.55, 3.05) + frame(a) @ V(e, 0, 0), [0.01, 0.13, 0.16, 0.16, 0.12], [0, 0, 0.05, 0.34, 0.34], SOLID, ink(c), n=13)
    m.shape(pol(196, 4.1, 1.58), [0.01, 0.42, 0.48, 0.48, 0.5, 0.05], [0, 0, 0.1, 0.55, 0.6, 0.68], SOLID, ink("#d6455f"), n=25)
    for j in range(3):
        plate(m, pol(172 - 4 * j, 4.0, 1.60 + 0.1 * j), eye3)


def nursery(m):
    for j in range(5):
        a = 180 + (j - 2) * 24
        p = pol(a, 4.86, 3.1 + 0.4 * (j % 2))
        m.ball(p, (0.42, 0.42, 0.05), LIT, ink("#fff0a0"), frame(a), 21, 9)
        m.ball(p - pol(a, 0.05) + frame(a) @ V(0.15, 0.08, 0), (0.36, 0.36, 0.06), ROOM, ink(INNER[3]), frame(a), 21, 9)
    for j, c in enumerate(("#ff6b57", "#5ec1f5", "#ffd23f", "#58b45c")):
        m.box(V(-3.0 + 0.42 * (j % 3), 0.2 + 0.4 * (j // 3), -2.6), V(0.4, 0.4, 0.4), LIT, ink(c), rot(0.3 * j))
    m.shape(V(0, 0, 6.4), [0.01, 1.1, 1.14, 0.01], [0, 0, 0.05, 0.05], LIT, ink("#ff8d5c"), n=33)


def house(m):
    for k in range(4):
        f, y = F[k], Y[k]
        top = Y[k] + 6.0
        for r, c, kind, s in ((R_OUT, OUTER[k], WALL, 1), (R_IN, INNER[k], ROOM, -1)):
            curved(m, f + OPEN_, f + 360 - OPEN_, y - (1.4 if k == 0 else 0), top, r, c, kind, s)
            curved(m, f - OPEN_, f + OPEN_, arch(k), top, r, c, kind, s)
        th = np.linspace(f - OPEN_, f + OPEN_, 41)
        edge = np.vstack([pol(f - OPEN_, 1, np.linspace(y, y + 2.95, 8)), pol(th, 1, arch(k)(th)), pol(f + OPEN_, 1, np.linspace(y + 2.95, y, 8))])
        q = np.stack([edge * V(r, 1, r) for r in (R_IN - 0.05, R_OUT + 0.05)])
        m.add(q, LIT, ink("#fff0d6"), closed=False)
        _tube(m, edge[::3] * V(R_OUT + 0.08, 1, R_OUT + 0.08), np.full(len(edge[::3]), 0.17), LIT, ink("#fff6e4"), n=9)
        disc = lathe([0.001, R_IN / 2, R_IN], [0, 0, 0], 49)
        m.add(disc + V(0, y + 0.004, 0), ROOM, ink("#d99a62"), n=np.broadcast_to(up, disc.shape))
        m.add(disc + V(0, y + 5.4, 0), ROOM, ink("#ffe9cf"), n=np.broadcast_to(-up, disc.shape))
        _ring(m, y + 5.95, R_OUT + 0.02, 0.16, "#fff0d6")
        sector(m, f - LAND, f + LAND, R_IN, 9.0, y - (1.4 if k == 0 else 0.4), y, "#eac08c", side="#b9794c")
        for j in range(5):
            sector(m, f - LAND + 0.2, f + LAND - 0.2, 5.6 + 0.72 * j, 5.63 + 0.72 * j, y, y + 0.012, "#b98a5c")
        for j in range(TREADS - 1):
            a = f + LAND + j * TREAD
            sector(m, a, a + TREAD, 5.1, 8.25, y + 0.5 * j - 0.1, y + 0.5 * (j + 1), "#f2cf9e" if j % 2 else "#dba876", side="#a8683f")
        if k < 4:  # a lantern at the head of each landing, posts along the stairs
            p = pol(f - LAND + 2.5, 8.75, y)
            m.rod(p, p + up * 3.0, 0.07, SOLID, ink("#4a3a6b"), 9)
            m.ball(p + up * 3.3, 0.30, GLOW, ink("#ffd98a"), n=17, m=11)
            m.shape(p + up * 3.5, [0.42, 0.25, 0.02], [0, 0.18, 0.42], SOLID, ink("#4a3a6b"), n=13)
            for j in range(1, TREADS, 3):
                a = f + LAND + (j + 0.5) * TREAD
                m.rod(pol(a, 8.15, y + 0.5 * (j + 1)), pol(a, 8.15, y + 0.5 * (j + 1) + 0.95), 0.05, SOLID, ink("#fff0d6"), 7)
            a = f + LAND + (np.arange(1, TREADS, 1) + 0.5) * TREAD
            _tube(m, pol(a, 8.15, y + 0.5 * (np.arange(1, TREADS) + 1) + 0.95), np.full(len(a), 0.07), SOLID, ink("#d6455f"), n=9)
    furnish(m, 0, bedroom), furnish(m, 1, shoe_shop), furnish(m, 2, kitchen), furnish(m, 3, nursery)
    # The roof terrace.
    y = Y[4]
    sector(m, 0, 360, 0.01, 6.2, y - 0.45, y, "#d9a9a0", side="#c9573a")
    sector(m, F[4] - LAND, F[4] + 4, 6.0, 8.4, y - 0.4, y, "#eac08c", side="#b9794c")
    sector(m, F[4] + 14, F[4] + 360 - LAND - 2, 5.9, 6.2, y, y + 0.75, "#f7dcb4", side="#f0c890")
    for a in range(int(F[4]) + 16, int(F[4]) + 330, 24):
        sector(m, a, a + 11, 5.85, 6.25, y + 0.75, y + 1.15, "#f7dcb4", side="#f0c890")
    c = pol(250, 3.6, y)
    m.box(c + up * 1.3, V(1.1, 2.6, 1.1), WALL, ink("#d9705a")), m.box(c + up * 2.65, V(1.4, 0.25, 1.4), WALL, ink("#fff0d6"))
    p, q = pol(200, 4.6, y), pol(130, 4.6, y)
    for e in (p, q):
        m.rod(e, e + up * 2.6, 0.06, SOLID, ink("#8a5636"), 9)
    line = lambda u: lerp(p, q, u) + up * (2.5 - 1.2 * u * (1 - u))
    _tube(m, [line(u) for u in np.linspace(0, 1, 9)], np.full(9, 0.02), DETAIL, ink("#fff0d6"), n=7)
    for j, c in enumerate(("#5ec1f5", "#fff3dc", "#ff9cae")):
        a = line(0.25 + 0.25 * j)
        m.box(a - up * 0.55, V(0.05, 1.05, 0.8), SOLID, ink(c), rot(np.arctan2(*(q - p)[[0, 2]]) + pi))


def _ring(m, y, r, w, c):
    a = np.linspace(0, 2 * pi, 73)
    b = np.linspace(0, 2 * pi, 9)[:, None]
    p = np.stack(((r + w * np.cos(b)) * np.sin(a), y + w * np.sin(b) + 0 * a, (r + w * np.cos(b)) * np.cos(a)), 2)
    m.add(p, WALL, ink(c))


# ---------- the town ----------
def window(m, p, w, h, lit=True):
    p = V(*p)
    m.box(p, V(w + 0.3, h + 0.3, 0.16), WALL, ink("#fff6e4"))
    m.box(p + V(0, 0, 0.05), V(w, h, 0.12), PANE if lit else WALL, 0 if lit else ink("#5a6a9a"))
    m.box(p + V(0, 0, 0.08), V(0.09, h, 0.12), WALL, ink("#fff6e4")), m.box(p + V(0, 0.2, 0.08), V(w, 0.09, 0.12), WALL, ink("#fff6e4"))


def cottage(m, p, yaw, w, d, h, c, roof, rng):
    i = len(m.v)
    m.box(V(0, h / 2 - 1.5, 0), V(w, h + 3, d), WALL, ink(c))
    half, rise = d / 2 + 0.6, 0.42 * d + 0.8
    a, L = np.arctan2(rise, half), np.hypot(rise, half)
    for s in (-1, 1):
        m.box(V(0, h + rise / 2, s * half / 2), V(w + 0.8, 0.28, L), WALL, ink(roof), tilt(s * a))
    for x in (-w / 2 + 0.1, w / 2 - 0.1):
        for j in range(7):
            m.box(V(x, h + rise * (j + 0.5) / 7 * 0.96, 0), V(0.2, rise / 7 + 0.02, d * (1 - (j + 0.5) / 7)), WALL, ink(c))
    for x in (-0.3, 0.05, 0.33):
        for y in (2.2, 5.6) if h > 7 else (2.4,):
            window(m, (x * w, y, d / 2), 1.2, 1.6, rng.uniform() < 0.6)
    m.box(V(0.3 * w, h + rise * 0.8, -0.8), V(0.9, 2.4, 0.9), WALL, ink("#d9705a"))
    moved(m, i, rot(yaw), p)


def tree(m, p, h, a, b):
    c = p + up * 0.55 * h
    fat(m, [p - up * 0.4, p + V(0.1, 0.25 * h, 0), c], [0.42, 0.3, 0.25], "#8a5636", n=9)
    for j in range(5):
        m.ball(c + V(0.19 * h * cos(j * 1.25), 0.13 * h + 0.09 * h * (j % 3), 0.19 * h * sin(j * 1.25)), 0.21 * h, SOLID, ink(a if j % 2 else b), n=13, m=8)


def height(x, z):
    r = np.hypot(x, z)
    q = np.clip((r - 11) / 48, 0, 1)
    return -0.15 - 11 * q * q * (3 - 2 * q) + 0.5 * np.sin(x * 0.11) * np.cos(z * 0.09) * q + 0.05 * np.maximum(r - 95, 0)


def town(m):
    a = np.linspace(-180, 180, 110)
    terrain(m, a, a, height)
    rng = np.random.default_rng(4)
    r = rng.uniform
    for i in range(18):
        b = i * 2 * pi / 18 + r(0, 0.2)
        m.ball(V(190 * cos(b), -12, 190 * sin(b)), (r(38, 60), r(24, 40), r(38, 60)), 21, n=21, m=13)
    pal = ("#ffc9a8", "#a8d4ee", "#ffe39a", "#c9b7ee", "#a9dcb0", "#ffb3bd", "#f6e3c8")
    for ring, (rad, n) in enumerate(((27, 9), (43, 14), (62, 19), (84, 24))):
        for i in range(n):
            th = 360 * (i + 0.5 * (ring % 2)) / n + r(-4, 4)
            p = pol(th, rad + r(-2, 2))
            p[1] = height(p[0], p[2])
            cottage(m, p, np.deg2rad(th + 180 * (ring % 2 == 0) + r(-14, 14)), r(6, 8.5), r(5.5, 7), 4.6 if i % 2 else 8.0, pal[(i + ring) % 7], ("#c9573a", "#5a7fae", "#7a5fa8")[(i * 2 + ring) % 3], rng)
            q = pol(th + 180 / n, rad + r(-3, 3))
            q[1] = height(q[0], q[2])
            tree(m, q, r(4, 8), *(("#ff9cae", "#ffc2cf") if i % 4 == 0 else ("#4fae6a", "#6cc77d")))
    for i in range(16):  # street lamps
        p = pol(i * 22.5 + 8, 19 if i % 2 else 35)
        p[1] = height(p[0], p[2])
        m.rod(p, p + up * 3.6, 0.08, SOLID, ink("#33405f"), 7), m.ball(p + up * 3.8, 0.36, GLOW, ink("#ffd98a"), n=11, m=7)
    for th, rad, h in ((150, 13.5, 5), (205, 14, 6.5), (262, 13, 4.5), (300, 15, 6), (75, 14.5, 4.5), (35, 17, 4)):
        p = pol(th, rad)
        p[1] = height(p[0], p[2])
        tree(m, p, h, *(("#ff9cae", "#ffc2cf") if th % 2 else ("#4fae6a", "#6cc77d")))
