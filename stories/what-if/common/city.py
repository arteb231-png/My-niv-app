"""A town by the sea, a planet, a Moon. The street runs along X, the sea is towards +Z."""

from math import cos, pi, sin

import numpy as np
from engine.characters import _ink
from engine.core import V, align, ease, eye3, lerp, roll, rot, roundmesh, sat, tilt, unit, up
from kit import FLAT, GLOW, cube, orb, stamp, tube, turned, turnery

ROOF, FLOOR = 20.0, 17.6  # Zoia's roof, Zenon's fifth floor
HER, HIM = V(-5.2, ROOF, -10.2), V(6.6, FLOOR, -6.5)
SPACE = V(2000, 0, 0)
SIGNS = ("", "ЩО, ЯКЩО…?", "МОРОЗИВО", "КАВА", "0 °C", "−18 °C", "−70 °C")


def board(m, p, size, row, R=eye3):
    m.box(np.asarray(p, float), V(*size), 50 + row % 2, row // 2, R)


def block(m, x0, x1, z0, z1, h, colour, seed, roof="#8b93a8", y0=0.0):
    """A house: four facades with windows, a roof with a parapet."""
    c = _ink(colour)
    for a, b, n in (((x0, z1), (x1, z1), (0, 0, 1)), ((x1, z0), (x0, z0), (0, 0, -1)), ((x1, z1), (x1, z0), (1, 0, 0)), ((x0, z0), (x0, z1), (-1, 0, 0))):
        L = np.hypot(b[0] - a[0], b[1] - a[1])
        L2 = 2.7 * max(1, round(L / 2.7))
        q = np.array([[(a[0], y0, a[1]), (b[0], y0, b[1])], [(a[0], h, a[1]), (b[0], h, b[1])]], float)
        uv = np.array([[(0, y0, seed), (L2, y0, seed)], [(0, h, seed), (L2, h, seed)]], float)
        m.add(q, 85, c, n=np.broadcast_to(np.array(n, float), q.shape), uv=uv, closed=False)
    x, z, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    cube(m, (x, h - 0.05, z), (w, 0.1, d), roof, k=FLAT)
    for s in (-1, 1):
        cube(m, (x, h + 0.3, z + s * (d / 2 - 0.15)), (w + 0.2, 0.8, 0.42), "#f4ead8", k=FLAT)
        cube(m, (x + s * (w / 2 - 0.15), h + 0.3, z), (0.42, 0.8, d + 0.2), "#f4ead8", k=FLAT)


def tree(m, p, s=1.0, seed=0):
    rng = np.random.default_rng(seed)
    p = np.asarray(p, float)
    m.rod(p, p + up * 2.4 * s, 0.17 * s, FLAT, _ink("#8a5a3c"), n=9)
    for i in range(7):
        q = p + s * V(rng.uniform(-0.8, 0.8), 2.7 + rng.uniform(0, 1.5), rng.uniform(-0.8, 0.8))
        orb(m, q, s * rng.uniform(0.8, 1.15), ("#4fb35e", "#3f9f58", "#6cc566")[i % 3], n=17, k=FLAT)


def lamp(m, p):
    p = np.asarray(p, float)
    m.rod(p, p + up * 4.6, 0.09, FLAT, _ink("#3a4458"), n=9)
    turnery(m, p, [0.32, 0.2, 0.1], [0, 0.2, 0.6], "#3a4458", k=FLAT, n=13)
    m.ball(p + up * 4.95, V(0.42, 0.42, 0.42), 46, n=17, m=11)


def bench(m, p, yaw=0.0):
    R = rot(yaw)
    p = np.asarray(p, float)
    for y, z, r in ((0.6, 0, 0), (1.05, -0.38, 1.25)):
        cube(m, p + R @ V(0, y, z), (2.6, 0.12, 0.7), "#d9743c", R @ tilt(r), k=FLAT)
    for d in (-1, 1):
        cube(m, p + R @ V(1.0 * d, 0.3, 0), (0.12, 0.6, 0.6), "#3a4458", R, k=FLAT)


def _telescope(m):
    for a in (0.3, 2.4, 4.5):
        m.rod(V(0, 1.5, 0), V(0.75 * sin(a), 0, 0.75 * cos(a)), 0.05, 18, _ink("#8a5a3c"), n=9)
    R = align(unit(V(0.1, 0.62, 0.8)))
    turnery(m, V(0, 1.6, 0) - R @ V(0, 0.7, 0), [0.01, 0.14, 0.14, 0.19, 0.19, 0.25, 0.28, 0.28, 0.22, 0.01], [0, 0, 0.45, 0.45, 1.2, 1.2, 1.2, 1.75, 1.75, 1.7], "#22b8c4", R=R, n=25)


def _balcony(m):  # origin: middle of the floor at the wall, outwards +Z; 7.2 wide, 3.4 deep
    cube(m, (0, -0.2, 1.7), (7.4, 0.4, 3.5), "#f4ead8", k=FLAT)
    for x in np.linspace(-3.55, 3.55, 17):
        m.rod(V(x, 0, 3.3), V(x, 1.25, 3.3), 0.04, FLAT, _ink("#3a4458"), n=7)
    for d in (-1, 1):
        for z in np.linspace(0.3, 3.3, 7):
            m.rod(V(3.55 * d, 0, z), V(3.55 * d, 1.25, z), 0.04, FLAT, _ink("#3a4458"), n=7)
        cube(m, (3.55 * d, 1.3, 1.7), (0.16, 0.12, 3.4), "#d9743c", k=FLAT)
    cube(m, (0, 1.3, 3.3), (7.3, 0.12, 0.2), "#d9743c", k=FLAT)
    # door
    cube(m, (0, 1.9, 0.03), (2.7, 4.0, 0.16), "#fbf6ea", k=FLAT)
    for d in (-1, 1):
        cube(m, (0.6 * d, 1.95, 0.10), (1.05, 3.5, 0.10), "#ffc46b", k=GLOW)
    cube(m, (0, 4.25, 0.9), (4.4, 0.14, 1.9), "#f04e6e", tilt(0.22), k=FLAT)
    for i in range(5):
        cube(m, (-1.76 + 0.88 * i, 4.27, 0.92), (0.44, 0.15, 1.92), "#fbfbf0", tilt(0.22), k=FLAT)
    # plants, table
    for x, c in ((-3.0, "#f04e6e"), (3.0, "#ffd02e")):
        turnery(m, (x, 0, 2.7), [0.01, 0.28, 0.4, 0.4, 0.01], [0, 0, 0.55, 0.62, 0.6], "#c9653a", k=FLAT, n=17)
        for i in range(9):
            a = 2.4 * i
            orb(m, (x + 0.28 * sin(a), 0.85 + 0.06 * i, 2.7 + 0.28 * cos(a)), 0.2, "#4fb35e" if i % 2 else c, n=9, k=FLAT)


def moored(m):
    """Things on Zoia's roof."""
    y = ROOF
    # the board with the name of the series
    for x in (-10.6, -4.0):
        for z in (-18.4, -17.0):
            m.rod(V(x, y, z), V(x, y + 3.2, -17.7), 0.09, FLAT, _ink("#3a4458"), n=9)
    cube(m, (-7.3, y + 4.2, -17.8), (10.4, 2.7, 0.3), "#39406b", k=FLAT)
    board(m, (-7.3, y + 4.2, -17.6), (9.7, 2.05, 0.08), 0)
    for i in range(40):  # bulbs around it
        u = i / 40 * 25.4
        x, z = (u, 0) if u < 10.2 else (10.2, u - 10.2) if u < 12.7 else (22.9 - u, 2.5) if u < 22.9 else (0, 25.4 - u)
        orb(m, (-12.4 + x, y + 2.95 + z, -17.6), 0.11, ("#ffe36b", "#ff8fae", "#7df6ff")[i % 3], n=9, k=GLOW)
    stamp(m, _telescope, V(-10.6, y, -10.4), rot(0.1))
    # string of lights
    a, b, c = V(-12.6, y + 3.6, -8.6), V(-1.4, y + 3.6, -8.6), V(-1.4, y + 3.8, -18)
    for p in (a, b, c):
        m.rod(p * V(1, 0, 1) + up * y, p, 0.06, FLAT, _ink("#8a5a3c"), n=7)
    for p, q in ((b, c),):
        for i in range(1, 12):
            u = i / 12
            orb(m, lerp(p, q, u) - up * 2.4 * u * (1 - u), 0.12, ("#ffe36b", "#ff8fae", "#7df6ff", "#a6f58c")[i % 4], n=9, k=GLOW)
    for x, z, s in ((-12.0, -18.6, 0.5), (-2.0, -18.8, 0.55)):
        turnery(m, (x, y, z), [0.01, 0.5, 0.65, 0.65, 0.01], [0, 0, 0.8, 0.9, 0.85], "#59a7d9", k=FLAT, n=17)
        tree(m, (x, y + 0.6, z), s, int(10 * s))
    cube(m, (-9.4, y + 0.45, -15.3), (1.6, 0.9, 1.1), "#d9743c", k=FLAT)
    cube(m, (-9.4, y + 1.2, -15.3), (1.0, 0.6, 0.8), "#59a7d9", rot(0.3), k=FLAT)


def ground(m):
    x = np.linspace(-190, 190, 77)
    z = np.r_[np.linspace(-130, -10, 13), np.linspace(-8, 11, 10), np.linspace(12, 80, 46), np.linspace(85, 330, 14)]
    X, Z = np.meshgrid(x, z)
    s = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    Y = -1.2 * s(11, 20, Z) - 45 * s(18, 75, Z)
    Y = Y + np.clip(-Y - 6, 0, 8) / 8 * (1.4 * np.sin(0.21 * X + 0.13 * Z) + 0.9 * np.sin(0.37 * X - 0.29 * Z))
    m.add(np.stack((X, Y, Z), 2)[::-1], 86, closed=False)


def sea(m):
    k = lambda far, near, a, b: np.r_[-np.geomspace(far, near, a), np.linspace(-near * 0.94, near * 0.94, b), np.geomspace(near, far, a)]
    x, z = k(420, 44, 16, 70), np.r_[np.linspace(-60, -12, 14), np.linspace(-10, 60, 62), np.geomspace(62, 460, 24)]
    X, Z = np.meshgrid(x, z)
    j = 0.35 * np.sin(17 * X + 5 * Z)
    m.add(np.stack((X + j, 0 * X - 500, Z + 0.3 * j), 2)[::-1], 81, closed=False)


COLOURS = ("#f28f6b", "#f7c56b", "#7fc8c2", "#e9839b", "#9aa8e0", "#f2e2c4", "#8fcf9a", "#e8a15c")


def town(m):
    ground(m)
    sea(m)
    block(m, -13, -1, -20.5, -8, ROOF, "#f7c56b", 3, "#a9786a")
    block(m, 1.6, 15.1, -22, -8, 39.6, "#e9839b", 5)
    stamp(m, _balcony, V(HIM[0], FLOOR, -8))
    for i, (x, y) in enumerate(((11.9, 8.8), (11.9, 26.4), (4.9, 8.8), (4.9, 30.8), (11.9, 22.0))):
        cube(m, (x, y - 0.1, -7.3), (3.0, 0.2, 1.5), "#f4ead8", k=FLAT)
        cube(m, (x, y + 0.6, -6.6), (3.0, 1.2, 0.12), COLOURS[(3 * i + 2) % 8], k=FLAT)
        for d in (-1, 1):
            cube(m, (x + 1.45 * d, y + 0.6, -7.3), (0.12, 1.2, 1.5), COLOURS[(3 * i + 2) % 8], k=FLAT)
    rng = np.random.default_rng(7)
    x = -112.0
    i = 0
    while x < 112:
        w = 2.7 * rng.integers(4, 7)
        if x + w < -14.2 or x > 16.5:
            h = 4.4 * rng.integers(3, 9)
            block(m, x, x + w, -21 - rng.uniform(0, 3), -8, h, COLOURS[i % 8], i + 11)
            if i % 2:
                turnery(m, (x + w / 2, h, -15), [1.3, 1.3, 0.05], [0, 2.4, 3.4], "#b5653f", k=FLAT, n=17)
        elif x < -13 < x + w:
            x = -13.9 - w - 0.0
            block(m, x + 0.9, x + w, -21, -8, 13.2, COLOURS[i % 8], i + 11)
            x = 16.6 - w
        x += w + (1.6 if i % 3 else 5.0)
        i += 1
    for i in range(26):  # rows behind
        a = -125 + 10.2 * i + rng.uniform(-2, 2)
        z = -34 - 16 * (i % 3) - rng.uniform(0, 5)
        w, h = 2.7 * rng.integers(3, 6), 4.4 * rng.integers(4, 13)
        block(m, a, a + w, z - 11, z, h, COLOURS[(5 * i + 3) % 8], i + 60)
    for i in range(18):  # hills
        a = -260 + 31 * i
        m.ball(V(a, -6, -175 - 25 * (i % 2)), V(46, 26 + 9 * (i * 7 % 4), 34), FLAT, _ink(("#5fae6e", "#4c9a68", "#74bb74")[i % 3]), n=33, m=19)
    for i in range(26):
        a = -96 + 7.6 * i
        if abs(a + 22) < 3:
            continue
        (tree if i % 2 else lambda n, p, *_: lamp(n, p))(m, V(a, 0, 5.4), rng.uniform(0.9, 1.25), i)
    for a in (-33, -14, 2, 21, 44):
        bench(m, V(a, 0, 8.6), pi)
    # kiosk
    cube(m, (33, 1.6, 8.0), (4.2, 3.2, 2.6), "#59d5e0", k=FLAT)
    cube(m, (33, 3.4, 8.0), (5.0, 0.35, 3.5), "#f04e6e", k=FLAT)
    board(m, (33, 4.4, 8.6), (4.6, 1.1, 0.12), 1)
    board(m, (33, 4.4, 7.4), (4.6, 1.1, 0.12), 1, rot(pi))
    cube(m, (33, 1.9, 9.35), (3.0, 1.2, 0.08), "#ffd98a", k=GLOW)
    # pier and lighthouse
    for i in range(13):
        cube(m, (-46, 0.55, 13 + 3.2 * i), (4.2, 0.35, 3.0), "#c98a54", k=FLAT)
        for d in (-1, 1):
            m.rod(V(-46 + 1.8 * d, -14, 13 + 3.2 * i), V(-46 + 1.8 * d, 0.6, 13 + 3.2 * i), 0.24, FLAT, _ink("#8a5a3c"), n=9)
    o = V(-46, 0.6, 58)
    m.ball(o - up * 6, V(9, 7, 9), FLAT, _ink("#8b93a8"), n=25, m=15)
    for i in range(6):
        r0, r1 = 2.9 - 0.27 * i, 2.63 - 0.27 * i
        turnery(m, o + up * (3.1 * i), [r0, r1], [0, 3.1], "#f04e6e" if i % 2 == 0 else "#fbfbf0", k=FLAT, n=29)
    turnery(m, o + up * 18.6, [0.01, 1.9, 1.9, 0.01], [0, 0, 0.35, 0.35], "#3a4458", k=FLAT, n=25)
    turnery(m, o + up * 18.95, [0.95, 0.95], [0, 1.8], "#ffe08a", k=GLOW, n=21)
    turnery(m, o + up * 20.75, [1.35, 0.05], [0, 1.4], "#f04e6e", k=FLAT, n=21)
    moored(m)


# ---------- things that float and drive ----------
def _car(m, c="#ff6b57"):
    cube(m, (0, 0.72, 0), (3.6, 0.75, 1.65), c)
    cube(m, (-0.15, 1.32, 0), (2.0, 0.65, 1.45), "#bfe8fb")
    cube(m, (-0.15, 1.68, 0), (2.1, 0.12, 1.55), c)
    for x in (-1.15, 1.15):
        for z in (-0.78, 0.78):
            turnery(m, (x, 0.40, z - 0.13), [0.01, 0.40, 0.40, 0.01], [0, 0, 0.26, 0.26], "#2a2f40", R=tilt(pi / 2), n=17)
    for z in (-0.5, 0.5):
        orb(m, (1.8, 0.78, z), (0.08, 0.15, 0.15), "#ffe9a8", n=9)


def _red(m): _car(m, "#ff6b57")
def _blue(m): _car(m, "#4f8fe0")
def _lime(m): _car(m, "#9ad14b")


CARS = (_red, _blue, _lime)


def _bus(m):  # drives towards +X
    cube(m, (0, 1.75, 0), (9.4, 2.5, 2.5), "#ffc12e")
    cube(m, (0, 3.08, 0), (9.0, 0.25, 2.3), "#fbfbf0")
    cube(m, (0, 0.85, 0), (9.46, 0.35, 2.56), "#f04e6e")
    for z in (-1.27, 1.27):
        for i in range(5):
            cube(m, (-3.6 + 1.62 * i, 2.15, z), (1.34, 1.1, 0.06), "#a9e2f7" if i % 2 else "#c9f0fa")
    cube(m, (4.72, 2.1, 0), (0.06, 1.3, 2.1), "#a9e2f7")
    for x in (-2.9, 2.9):
        for z in (-1.2, 1.2):
            turnery(m, (x, 0.55, z - 0.16), [0.01, 0.55, 0.55, 0.01], [0, 0, 0.32, 0.32], "#2a2f40", R=tilt(pi / 2), n=21)
    for z in (-0.85, 0.85):
        orb(m, (4.74, 1.0, z), (0.08, 0.2, 0.2), "#ffe9a8", n=11)


def _fish(m, c="#ff8a3c"):  # swims towards +X
    m.ball(V(0, 0, 0), V(0.8, 0.5, 0.3), 18, _ink(c), n=25, m=15)
    for s in (-1, 1):
        m.ball(V(-0.95, 0.22 * s, 0), V(0.36, 0.17, 0.07), 18, _ink("#ffd02e"), R=roll(-0.6 * s), n=13, m=9)
        orb(m, (0.42, 0.13, 0.22 * s), (0.15, 0.16, 0.09), "#fbfbf0", n=13)
        orb(m, (0.46, 0.13, 0.30 * s), (0.065, 0.075, 0.04), "#141018", n=9)
    m.ball(V(0, 0.45, 0), V(0.38, 0.22, 0.06), 18, _ink("#ffd02e"), n=13, m=9)


def _fish_blue(m): _fish(m, "#4fb6e8")
def _fish_pink(m): _fish(m, "#ff7fa6")


FISH = (_fish, _fish_blue, _fish_pink)


def _ship(m):
    q = roundmesh(33, 17)[:9]
    m.add(q * V(3.4, 1.7, 1.3) + V(0, 1.2, 0), 18, _ink("#d9483c"))
    turnery(m, (0, 1.2, 0), [1, 1.04, 1.04, 0.01], [-0.05, 0, 0.12, 0.12], "#fbfbf0", R=eye3, n=33) if False else None
    cube(m, (0, 1.25, 0), (5.6, 0.12, 1.9), "#e2a867")
    cube(m, (-0.7, 2.0, 0), (1.9, 1.4, 1.4), "#fbfbf0")
    cube(m, (-0.7, 2.8, 0), (2.2, 0.18, 1.7), "#4f8fe0")
    m.rod(V(1.3, 1.2, 0), V(1.3, 4.4, 0), 0.07, 18, _ink("#8a5a3c"), n=9)


def _cloud(m):
    rng = np.random.default_rng(3)
    for j in range(7):
        m.ball(V(3.0 * (j - 3), rng.uniform(-0.4, 1.0), rng.uniform(-1.4, 1.4)), V(3.4, 2.2, 2.7) * rng.uniform(0.75, 1.1), 42, 0, n=15, m=9)


# ---------- heavenly bodies ----------
def moon(m, o, r, R=eye3, n=81):
    q = roundmesh(n, n * 2 // 3)
    d = unit(q)
    m.add((q * r) @ R.T + o, 87, 0, n=d @ R.T, uv=d)


def eyes(m, o, r, R, mood="calm", t=0.0, look=(0, 0), s=1.0):
    """A cartoon face on a ball of radius r, looking along R's +Z."""
    def at(x, y, lift=0.0):
        d = unit(V(x, y, np.sqrt(max(0.05, 1 - x * x - y * y))))
        return o + (r * (1 + lift)) * (R @ d), R @ rot(np.arctan2(d[0], d[2])) @ tilt(-np.arcsin(d[1]))

    k = r * s
    shut = (t * 0.31) % 1 < 0.03 or mood == "sleep"
    for d in (-1, 1):
        p, F = at(0.27 * d, 0.16)
        if shut:
            a = np.linspace(-1.1, 1.1, 7)
            tube(m, [p + k * (F @ V(0.11 * sin(x), -0.07 * cos(x) + 0.03, 0.03)) for x in a], 0.022 * k, "#2a1c33", n=7)
        else:
            tall = 0.19 if mood in ("shock", "scared") else 0.15
            m.ball(p, k * V(0.125, tall, 0.05), 18, _ink("#fbfbf0"), R=F, n=25, m=15)
            m.ball(p + k * (F @ V(0.035 * look[0], 0.04 * look[1], 0.035)), k * V(0.055, 0.07, 0.035), 18, _ink("#141018"), R=F, n=17, m=11)
        if mood in ("scared", "sad"):
            q, G = at(0.27 * d, 0.42)
            tube(m, [q + k * (G @ V(-0.10 * d, 0.05, 0)), q + k * (G @ V(0.10 * d, -0.03, 0))], 0.022 * k, "#2a1c33", n=7)
        b, G = at(0.47 * d, -0.06)
        m.ball(b, k * V(0.09, 0.055, 0.015), 18, _ink("#ff9d8a"), R=G, n=15, m=9)
    if mood in ("shock", "scared"):
        p, F = at(0, -0.22)
        m.ball(p, k * V(0.09, 0.12, 0.03), 18, _ink("#5a1f33"), R=F, n=21, m=13)
    elif mood == "sleep":
        p, F = at(0, -0.20)
        m.ball(p, k * V(0.05, 0.045, 0.025), 18, _ink("#5a1f33"), R=F, n=15, m=9)
    else:
        sgn = -1 if mood == "sad" else 1
        a = np.linspace(-1.1, 1.1, 9)
        pts = []
        for x in a:
            p, F = at(0.17 * sin(x), -0.14 - sgn * 0.09 * cos(x) - (0.12 if sgn < 0 else 0), 0.01)
            pts.append(p)
        tube(m, pts, 0.024 * k, "#5a1f33", n=7)


def earth(m, o, r, R=eye3, clouds=True, t=0.0):
    q = roundmesh(97, 61)
    d = unit(q)
    c = 0.5 * np.sin(2.3 * d[:, :, 0] + 1.1) * np.cos(2.9 * d[:, :, 2] - 0.4) + 0.35 * np.sin(4.1 * d[:, :, 2] + 2.2 * d[:, :, 1])
    m.add((q * r * (1 + 0.012 * np.tanh(5 * c))[:, :, None]) @ R.T + o, 82, 0, n=d @ R.T, uv=d)
    if clouds:
        rng = np.random.default_rng(4)
        S = R @ rot(0.05 * t)
        for i in range(22):
            G = S @ rot(rng.uniform(0, 2 * pi)) @ tilt(pi / 2 - rng.uniform(-1.0, 1.0))
            for j in range(4):
                orb(m, o + r * (G @ V(0.052 * (j - 1.5), 1.09, rng.uniform(-0.02, 0.02))), r * V(0.052, 0.022, 0.04), "#fbfbf0", G, n=11, k=42)


def world(m):
    town(m)
