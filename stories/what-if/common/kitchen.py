"""Zenon's kitchen as an ant sees it. Zoia is 2.4 units tall, Zenon about 120."""

from math import cos, pi, sin

import numpy as np
from cast import _cup
from engine.characters import _ink
from engine.core import V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from kit import FLAT, GLOW, cube, orb, stamp, tube, turned, turnery

BIG = 38.0
TOP = 60.0
CUP, CUP_S = V(8, TOP + 0.55, 12), 9.0
EDGE = V(20, TOP, 28.0)  # where she stands and slips
LAND = V(22, 0, 46)
SUGAR = LAND + V(4.6, 0, 1.0)
DROP = LAND + V(-6.0, 0, 3.0)
CUBE = 3.3
SIGNS = ("", "НОВИНИ", "ЦУКОР", "КАВА", "", "", "")


def board(m, p, size, row, R=eye3):
    m.box(np.asarray(p, float), V(*size), 50 + row % 2, row // 2, R)


def sheet(m, a, b, c, k, colour=0.0, n=None, uv=None):
    """Flat panel from corner a along b and c."""
    a, b, c = (np.asarray(x, float) for x in (a, b, c))
    q = np.array([[a, a + b], [a + c, a + b + c]])
    n = unit(np.cross(b, c)) if n is None else np.asarray(n, float)
    L, H = np.linalg.norm(b), np.linalg.norm(c)
    uv = np.array([[(0, 0, 0), (L, 0, 0)], [(0, H, 0), (L, H, 0)]], float) if uv is None else uv
    m.add(q, k, colour, n=np.broadcast_to(n, q.shape), uv=uv, closed=False)


def sugar(m, p, R=eye3, s=CUBE):
    p = np.asarray(p, float)
    cube(m, p, (s, s, s), "#fdfdf8", R)
    rng = np.random.default_rng(1)
    for i in range(26):  # grains
        f = i % 6
        a, b = rng.uniform(-0.42, 0.42, 2) * s
        o = [V(a, b, s / 2), V(a, b, -s / 2), V(s / 2, a, b), V(-s / 2, a, b), V(a, s / 2, b), V(a, -s / 2, b)][f]
        cube(m, p + R @ o, (0.20, 0.20, 0.20), "#e8eef8", R @ rot(i))


def _sugar(m): sugar(m, (0, 0, 0))


def _ant(m):
    dark, red = "#8c2f2a", "#b8443a"
    orb(m, (0, 0.95, 0.55), (0.46, 0.44, 0.44), red)
    orb(m, (0, 0.72, -0.12), (0.30, 0.30, 0.42), dark)
    orb(m, (0, 0.88, -0.98), (0.50, 0.48, 0.66), red)
    for d in (-1, 1):
        orb(m, (0.20 * d, 1.08, 0.86), (0.16, 0.19, 0.12), "#fbfbf0")
        orb(m, (0.19 * d, 1.08, 0.955), (0.07, 0.09, 0.05), "#141018", n=11)
        tube(m, [(0.14 * d, 1.32, 0.62), (0.26 * d, 1.72, 0.80), (0.42 * d, 1.86, 1.12)], [0.035, 0.03, 0.03], dark, n=7)
        orb(m, (0.42 * d, 1.86, 1.12), 0.065, "#ffd02e", n=9)
        for z, w in ((0.15, 0.35), (-0.12, 0.0), (-0.38, -0.40)):
            tube(m, [(0.2 * d, 0.68, z), (0.62 * d, 0.86, z + 0.5 * w), (0.86 * d, 0.04, z + w)], [0.05, 0.05, 0.035], dark, n=7)
    a = np.linspace(-1.0, 1.0, 7)
    tube(m, np.stack((0.13 * np.sin(a), 0.86 - 0.07 * np.cos(a), 0.985 + 0 * a), 1), 0.02, "#3a1216", n=7)


def ant(m, t, p, yaw=0.0, s=1.0, hop=0.0):
    stamp(m, _ant, np.asarray(p, float) + up * hop, rot(yaw) @ roll(0.05 * sin(6 * t)), s)


def _feather(m):
    x = np.linspace(-1, 1, 25)
    for s in (-1, 1):
        w = 0.62 * (1 - np.abs(x) ** 2.6) * (1 + 0.10 * np.sin(17 * x))
        q = np.stack((np.stack((3.2 * x, 0.5 * x * x, 0 * x), 1), np.stack((3.2 * x - 0.35 * w, 0.5 * x * x + 0.14 * w, s * w), 1)))
        m.add(q, 18, _ink("#fbfbf0" if s > 0 else "#e6eefb"), closed=False)
    tube(m, [(-4.4, 1.0, 0), (-1.5, 0.12, 0), (3.1, 0.5, 0)], [0.07, 0.06, 0.02], "#e8a15c", n=7)


def drop(m, p, r, squash=1.0, lean=(0.0, 0.0), t=0.0, k=0.0):
    """A bead of water on the floor."""
    a = np.linspace(0, 2 * pi, 49)
    h = np.linspace(0, 1, 23)
    prof = np.sin(pi * np.clip(0.16 + 0.84 * h, 0, 1)) ** 0.62
    prof[-1] = 0
    wob = 1 + k * 0.10 * np.sin(3 * a + 19 * t) * np.sin(pi * h)[:, None]
    R = r * 1.08 * prof[:, None] * wob / np.sqrt(squash)
    y = 1.55 * r * squash * h[:, None]
    q = np.stack((R * np.sin(a) + lean[0] * y, y + 0 * a, R * np.cos(a) + lean[1] * y), 2) + np.asarray(p, float)
    m.add(q[::-1], 93)


# ---------- the room ----------
def room(m):
    x0, x1, z0, z1, h = -170, 160, -125, 250, 235
    sheet(m, (x0, 0, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 90, n=up)
    sheet(m, (x0, 0, z0), (x1 - x0, 0, 0), (0, h, 0), 92, n=(0, 0, 1))
    sheet(m, (x1, 0, z1), (x0 - x1, 0, 0), (0, h, 0), 92, n=(0, 0, -1))
    sheet(m, (x0, 0, z1), (0, 0, z0 - z1), (0, h, 0), 92, n=(1, 0, 0))
    sheet(m, (x0, h, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0), FLAT, _ink("#f4ecdc"), n=-up)
    # the wall with the window
    a, b, c, d = -45, 122, 46, 158
    for z, w, y, e in ((z0, a - z0, 0, h), (b, z1 - b, 0, h), (a, b - a, 0, c), (a, b - a, d, h - d)):
        sheet(m, (x1, y, z), (0, 0, w), (0, e, 0), 92, n=(-1, 0, 0))
    for y in (c, d):
        cube(m, (x1 - 1, y, (a + b) / 2), (9, 5, b - a + 10), "#fbf6ea", k=FLAT)
    for z in (a, (a + b) / 2, b):
        cube(m, (x1 - 1, (c + d) / 2, z), (6, d - c, 5), "#fbf6ea", k=FLAT)
    for s, z in ((-1, a - 4), (1, b + 4)):  # curtains
        u = np.linspace(0, 1, 40)
        y = np.array([c - 14, d + 8])[:, None]
        q = np.stack((x1 - 7 + 2.2 * np.sin(38 * u) + 0 * y, y + 0 * u, z - s * (6 + 26 * u) * np.where(y > 100, 1.0, 0.62)), 2)
        m.add(q, FLAT, _ink("#f28f6b"), closed=False)
    for z in range(3):  # pots on the sill
        p = V(x1 - 8, c + 2, -20 + 55 * z)
        turnery(m, p, [0.1, 6, 8.5, 8.5, 0.1], [0, 0, 12, 14, 13], "#c9653a", k=FLAT, n=25)
        for i in range(9):
            e = 2.4 * i
            orb(m, p + V(4.5 * sin(e), 17 + 1.6 * i, 4.5 * cos(e)), 4.4, "#4fb35e" if i % 3 else "#f04e6e", n=11, k=FLAT)
    # skirting
    cube(m, ((x0 + x1) / 2, 4, z0 + 1), (x1 - x0, 8, 2), "#fbf6ea", k=FLAT)
    cube(m, (x0 + 1, 4, (z0 + z1) / 2), (2, 8, z1 - z0), "#fbf6ea", k=FLAT)
    cube(m, ((x0 + x1) / 2, 4, z1 - 1), (x1 - x0, 8, 2), "#fbf6ea", k=FLAT)
    # cupboards, stove, shelf
    for i in range(6):
        x = -110 + 46 * i
        c_ = "#22a7a8" if i != 3 else "#fbfbf0"
        cube(m, (x, 32, z0 + 22), (45, 64, 44), c_, k=FLAT)
        cube(m, (x, 32, z0 + 44.6), (38, 52, 1.2), "#35bdbb" if i != 3 else "#3a4458", k=FLAT)
        orb(m, (x + 14, 46, z0 + 47), 2.2, "#ffd02e", n=11, k=FLAT)
        if i not in (2, 3):
            cube(m, (x, 148, z0 + 14), (45, 62, 28), "#22a7a8", k=FLAT)
            cube(m, (x, 148, z0 + 28.6), (38, 52, 1.2), "#35bdbb", k=FLAT)
            orb(m, (x + 14, 126, z0 + 31), 2.2, "#ffd02e", n=11, k=FLAT)
    cube(m, (5, 66, z0 + 23), (278, 4, 48), "#e8a15c", k=FLAT)
    turnery(m, (28, 68, z0 + 22), [0.1, 13, 15, 13, 5, 0.1], [0, 0, 10, 20, 24, 24], "#f04e6e", k=FLAT, n=33)  # kettle
    tube(m, [(40, 78, z0 + 22), (50, 84, z0 + 22), (53, 91, z0 + 22)], [4, 3, 2.2], "#f04e6e", k=FLAT, n=13)
    tube(m, [(18, 90, z0 + 22), (28, 103, z0 + 22), (38, 90, z0 + 22)], 1.6, "#3a4458", k=FLAT, n=9)
    for i, c_ in enumerate(("#ffd02e", "#ff8a3c", "#7fc8c2")):
        turnery(m, (-60 + 20 * i, 68, z0 + 20), [0.1, 7, 7, 7.6, 7.6, 0.1], [0, 0, 18, 18, 22, 22], c_, k=FLAT, n=25)
    # fridge
    cube(m, (-140, 72, -70), (54, 144, 52), "#f7dba0", k=FLAT)
    cube(m, (-112.6, 47, -70), (1.6, 88, 47), "#fbe9bd", k=FLAT)
    cube(m, (-112.6, 119, -70), (1.6, 44, 47), "#fbe9bd", k=FLAT)
    for y in (76, 112):
        cube(m, (-109.5, y, -52), (3, 20, 3), "#8fa3b8", k=FLAT)
    # clock and pictures on the far walls
    q = V(24, 132, z1 - 1.6)
    m.shape(q, [0.1, 17, 17, 14.6, 0.1], [0, 0, 3, 3, 2.6], FLAT, _ink("#f04e6e"), R=tilt(-pi / 2), n=41)
    m.shape(q - V(0, 0, 2.7), [0.1, 14.4, 0.1], [0, 0.05, 0.3], FLAT, _ink("#fbfbf0"), R=tilt(-pi / 2), n=41)
    for a_, L, w in ((0.9, 7, 1.4), (-1.9, 11, 1.0)):
        tube(m, [q - V(0, 0, 3.4), q + V(L * sin(a_), L * cos(a_), -3.4)], w * 0.5, "#3a4458", k=FLAT, n=7)
    cube(m, (-60, 120, z1 - 2), (56, 40, 3), "#e8a15c", k=FLAT)
    cube(m, (-60, 120, z1 - 3.8), (48, 32, 1), "#7fc8e8", k=FLAT)
    orb(m, (-72, 126, z1 - 4), (6, 6, 1), "#ffe36b", k=FLAT)
    orb(m, (-52, 108, z1 - 4), (17, 7, 1), "#4fb35e", k=FLAT)
    cube(m, (-140, 78, z1 - 1.5), (50, 156, 4), "#c98a54", k=FLAT)  # door
    orb(m, (-120, 76, z1 - 6), 3, "#ffd02e", n=13, k=FLAT)
    # a lamp above the table
    m.rod(V(0, 226, 0), V(0, 260, 0), 0.8, FLAT, _ink("#3a4458"), n=9)
    turnery(m, (0, 210, 0), [24, 22, 9, 2], [0, 5, 15, 17], "#ffd02e", k=FLAT, n=37)
    m.ball(V(0, 212, 0), V(6, 6, 6), 46, n=17, m=11)


def table(m):
    w, d = 104, 62
    # boards of the top, seen from very near
    x = np.linspace(-w / 2, w / 2, 27)
    z = np.linspace(-d / 2, d / 2, 9)
    X, Z = np.meshgrid(x, z)
    m.add(np.stack((X, 0 * X + TOP, Z), 2)[::-1], 91, 0, uv=np.stack((X, 0 * X, Z), 2)[::-1], closed=False)
    cube(m, (0, TOP - 1.65, 0), (w, 3.2, d), "#c98450", k=FLAT)
    cube(m, (0, TOP - 6, 0), (w - 12, 6, d - 12), "#b06f40", k=FLAT)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.shape(V(sx * (w / 2 - 8), 0, sz * (d / 2 - 8)), [2.2, 2.6, 3.6, 3.6], [0, 10, 50, 57], FLAT, _ink("#b06f40"), n=21)
    # saucer, spoon
    turnery(m, (CUP[0], TOP, CUP[2]), [0.1, 8, 14.5, 15, 14, 8, 0.1], [0, 0, 1.6, 2.0, 2.0, 0.55, 0.5], "#fbfbf0", n=61)
    s = V(CUP[0] - 13, TOP + 2.3, CUP[2] + 9)
    tube(m, [s, s + V(16, -0.8, 2.0)], [0.55, 0.42], "#b8c4d6", n=11)
    m.ball(s + V(-3.2, -0.2, -0.4), V(3.6, 0.7, 2.3), 18, _ink("#c9d4e4"), n=25, m=13)
    # sugar bowl
    b = V(-16, TOP, 4)
    turnery(m, b, [0.1, 7, 10.5, 11, 9.6, 9.6, 6, 0.1], [0, 0, 5, 11, 11, 5.5, 1, 0.9], "#59a7d9", n=49)
    rng = np.random.default_rng(4)
    for i in range(24):
        a, r = rng.uniform(0, 2 * pi), 6.2 * rng.uniform() ** 0.5
        cube(m, b + V(r * sin(a), 6 + rng.uniform(0, 7.5) - 0.45 * r, r * cos(a)), (CUBE,) * 3, ("#fdfdf8", "#eef3fb")[i % 2], rot(rng.uniform(0, 3)) @ tilt(rng.uniform(-0.6, 0.6)))
    # biscuit and crumbs
    turnery(m, (36, TOP, -6), [0.1, 15, 16.5, 15.5, 0.1], [0, 0, 1.4, 1.6, 0.8], "#f7b0c0", n=49)
    turnery(m, (36, TOP + 0.9, -6), [0.1, 9.5, 10.5, 10.2, 8.5, 0.1], [0, 0, 0.8, 1.9, 2.5, 2.7], "#d9944f", n=45)
    for i in range(11):
        a = 2.4 * i
        orb(m, (36 + (2.4 * (i % 4)) * sin(a), TOP + 3.5 - 0.1 * (i % 4), -6 + 2.4 * (i % 4) * cos(a)), (0.9, 0.55, 0.9), "#5a2f1c", n=11)
    for i in range(16):
        orb(m, (rng.uniform(22, 48), TOP + 0.15, rng.uniform(8, 26)), rng.uniform(0.15, 0.5), "#d9944f", rot(i), n=7)
    # newspaper
    R = rot(0.35)
    cube(m, (-34, TOP + 0.5, 12), (24, 1.0, 32), "#f2ecdc", R, k=FLAT)
    board(m, V(-34, TOP + 1.05, 12) + R @ V(0, 0, -10), (20, 5, 0.1), 0, R @ tilt(-pi / 2))
    for i in range(6):
        cube(m, V(-34, TOP + 1.05, 12) + R @ V(-5 if i % 2 else 5, 0, -4 + 3.2 * i), (8.5, 0.1, 1.3), "#9aa0b4", R, k=FLAT)


def chair(m, o, R):
    def draw(n):
        for sx in (-1, 1):
            for sz in (-1, 1):
                n.rod(V(15 * sx, 0, 14 * sz), V(15 * sx, 36 if sz > 0 else 88, 14 * sz), 1.8, FLAT, _ink("#d9743c"), n=13)
        cube(n, (0, 37, 0), (35, 3.4, 33), "#e8a15c", k=FLAT)
        for y in (58, 72, 86):
            cube(n, (0, y, -14), (31, 6, 2.2), "#e8a15c", k=FLAT)

    turned(m, R, o, draw)


def crumbs(m):
    rng = np.random.default_rng(6)
    for i in range(60):
        a, r = rng.uniform(0, 2 * pi), 5 + 34 * rng.uniform()
        p = LAND + V(r * sin(a), 0.1, r * cos(a))
        big = rng.uniform(0.12, 0.42)
        if any(abs(p[0] - c[0]) < 5 and c[2] + 1 < p[2] < c[2] + 11 for c in (SUGAR, DROP + V(2, 0, 0))):
            continue  # nothing between the lens and her shoes
        orb(m, p, big, ("#d9944f", "#fdfdf8", "#c98450")[i % 3], rot(i) @ tilt(i), n=7)
    for p, r in ((DROP + V(-4.4, 0, 3.0), 0.7), (DROP + V(-2.6, 0, -4.2), 0.9), (DROP + V(3.4, 0, 4.4), 0.5)):
        drop(m, p, r)
    # a button somebody has lost long ago
    q = LAND + V(-13, 0.45, -9)
    turnery(m, q, [0.1, 3.0, 3.3, 3.0, 0.1], [0, 0, 0.4, 0.8, 0.6], "#f04e6e", n=41)
    for x in (-0.8, 0.8):
        for z in (-0.8, 0.8):
            orb(m, q + V(x, 0.72, z), (0.38, 0.12, 0.38), "#5a1f33", n=11)


SUN = V(330, 84, 70)


def world(m):
    m.ball(SUN, V(36, 36, 36), 95, n=49, m=33)
    room(m)
    table(m)
    crumbs(m)
    chair(m, V(-58, 0, 22), rot(1.2))
    chair(m, V(66, 0, -14), rot(-1.7))
