"""What the dark brings: the sleeping Sun, warm clothes, a stove on the sea floor, a penguin."""

from math import cos, pi, sin

import numpy as np
from city import FISH, board, eyes
from engine.characters import _ink
from engine.core import V, align, ease, eye3, lerp, roll, rot, roundmesh, sat, tilt, unit, up
from kit import FLAT, GLOW, cube, orb, stamp, tube, turnery

HOLE = V(4, -0.7, 46)
SIGNS = ("", "ЩО, ЯКЩО…?", "МОРОЗИВО", "8 ХВИЛИН", "+20 °C", "−18 °C", "−70 °C")
THERMO = V(13, 0, 9.6)


def turned_to(o, eye):
    d = unit(np.asarray(eye, float) - o)
    return rot(np.arctan2(d[0], d[2])) @ tilt(-np.arcsin(d[1]))


def sun(m, t, o, r, R, mood, cap=0.0, rays=1.0, look=(0, 0)):
    o = np.asarray(o, float)
    q = roundmesh(65, 43)
    d = unit(q)
    m.add((q * r) @ R.T + o, 95, 0, n=d @ R.T, uv=d)
    eyes(m, o, r, R, mood, t, look, 1.15)
    if rays > 0.02:
        for i in range(14):
            a = 2 * pi * i / 14 + 0.12 * t
            u = R @ V(cos(a), sin(a), -0.15)
            L = (0.28 + 0.10 * (i % 2) + 0.03 * sin(5 * t + i)) * rays
            m.rod(o + u * r * 1.10, o + u * r * (1.10 + L), 0.06 * r * rays, GLOW, _ink("#ffb42e"), n=9)
    if cap > 0.02:  # a night cap with a bobble
        k = r * cap
        S = R @ roll(-0.28)
        for i, c in enumerate(("#4f6fd0", "#fbfbf0", "#4f6fd0", "#fbfbf0", "#4f6fd0")):
            u0, u1 = i / 5, (i + 1) / 5
            c0, c1 = (V(-0.95 * u * u, 0.62 + 1.05 * u - 0.55 * u * u, 0.0) for u in (u0, u1))
            r0, r1 = (0.80 * (1 - u) ** 0.8 + 0.03 for u in (u0, u1))
            tube(m, [o + k * (S @ c0), o + k * (S @ c1)], [k * r0, k * r1], c, n=29)
        a = np.linspace(0, 2 * pi, 33)
        tube(m, [o + k * (S @ V(0.80 * cos(x), 0.62, 0.80 * sin(x))) for x in a], 0.11 * k, "#fbfbf0", n=11)
        orb(m, o + k * (S @ V(-0.97, 1.08, 0)), 0.17 * k, "#ffd02e")
    return o


def zzz(m, t, o, r, R):
    """Three letters z that float up."""
    for i in range(3):
        u = (0.4 * t + i / 3) % 1
        s = r * (0.10 + 0.14 * u) * min(1, 6 * u) * min(1, 5 * (1 - u))
        q = o + r * (R @ V(0.75 + 0.55 * u + 0.08 * sin(6 * u + i), 0.75 + 1.0 * u, 0.5))
        p = [q + s * (R @ V(*v, 0)) for v in ((-1, 1), (1, 1), (-1, -1), (1, -1))]
        for a, b in zip(p, p[1:]):
            m.rod(a, b, 0.16 * s, GLOW, _ink("#bcd4fa"), n=7)


def stopwatch(m, t, o, s, R, turn):
    turnery(m, o, [0.01, 1.0, 1.1, 1.1, 1.0, 0.01], [-0.22, -0.22, -0.1, 0.1, 0.2, 0.2], "#f04e6e", R=R @ tilt(pi / 2) @ np.diag([s, s, s]), n=41)
    F = lambda *v: o + s * (R @ V(*v))
    m.shape(F(0, 0, 0.20), [0.86 * s, 0.01], [0, 0.02 * s], GLOW, _ink("#e8e4d4"), R=R @ tilt(pi / 2), n=41)
    for i in range(8):
        a = 2 * pi * i / 8
        cube(m, F(0.70 * sin(a), 0.70 * cos(a), 0.25), (0.06 * s, 0.16 * s, 0.03 * s), "#3a4458", R @ roll(-a))
    a = 2 * pi * turn
    tube(m, [F(0, 0, 0.29), F(0.62 * sin(a), 0.62 * cos(a), 0.29)], 0.045 * s, "#e02c4c", n=7)
    orb(m, F(0, 0, 0.29), 0.09 * s, "#3a4458", n=9)
    tube(m, [F(0, 1.1, 0), F(0, 1.35, 0)], 0.13 * s, "#ffd02e", n=11)
    orb(m, F(0, 1.42, 0), (0.24 * s, 0.13 * s, 0.24 * s), "#ffd02e", R, n=13)


# ---------- winter clothes ----------
def scarf(m, head, H, c, t, s=1.0, drop=0.62):
    a = np.linspace(0, 2 * pi, 25)
    tube(m, [head + s * (H @ V(0.30 * cos(x), -drop + 0.02 * sin(3 * x), 0.28 * sin(x))) for x in a], 0.115 * s, c, n=11)
    w = 0.10 * sin(5 * t)
    tube(m, [head + s * (H @ V(0.16, -drop, 0.27)), head + s * (H @ V(0.24 + 0.4 * w, -drop - 0.35, 0.40)), head + s * (H @ V(0.26 + w, -drop - 0.72, 0.42))], [0.10 * s, 0.10 * s, 0.13 * s], c, n=11)


def earmuffs(m, head, H, c="#59a7d9"):
    a = np.linspace(-1.45, 1.45, 15)
    tube(m, [head + H @ V(0.60 * sin(x), 0.60 * cos(x), 0.02) for x in a], 0.035, "#3a4458", n=7)
    for d in (-1, 1):
        orb(m, head + H @ V(0.585 * d, 0.02, 0.02), (0.13, 0.20, 0.20), c, H, n=15)


def knit(m, head, H, c="#f04e6e"):
    for r0, r1, y0, y1, k in ((0.59, 0.55, 0.16, 0.30, "#fbfbf0"), (0.565, 0.50, 0.29, 0.42, c), (0.50, 0.36, 0.42, 0.56, "#ffd02e"), (0.36, 0.05, 0.56, 0.66, c)):
        turnery(m, head, [r0, r1], [y0, y1], k, R=H, n=33)
    orb(m, head + H @ V(0, 0.74, 0), 0.15, "#fbfbf0", H, n=13)


def breath(m, t, head, H, k=1.0):
    for i in range(5):
        u = (0.6 * t + i / 5) % 1
        m.air.emit(head + H @ V(0.05 * i, -0.22 + 0.35 * u, 0.62 + 0.9 * u), 0.06 + 0.22 * u, 0.40 * k * (1 - u) * min(1, 6 * u), 2, 0.11 * i)


def flakes(m, t, k, n=190, box=9.0):
    if k <= 0.02:
        return
    rng = np.random.default_rng(9)
    c = m.eye + unit(m.target - m.eye) * 8 if hasattr(m, "target") else m.eye
    a = rng.uniform(0, 1, (n, 3))
    v = V(0.9, -2.3, 0.7)
    q = (a * 2 * box + v * t - (c - box)) % (2 * box) + c - box
    for i in range(n):
        if np.linalg.norm(q[i] - m.eye) > 2.0:
            p = q[i] + V(0.25 * sin(2 * t + i), 0, 0.25 * cos(1.7 * t + i))
            m.ball(p, V(1, 1, 1) * k * (0.045 + 0.06 * a[i, 0]), GLOW, _ink("#c9d6f2"), n=5, m=4)


# ---------- the street thermometer ----------
def post(m, row):
    p = THERMO
    m.rod(p, p + up * 6.0, 0.14, FLAT, _ink("#3a4458"), n=11)
    cube(m, p + V(0, 7.2, 0), (5.6, 2.6, 0.5), "#39406b", k=FLAT)
    board(m, p + V(0, 7.2, 0.29), (5.0, 2.0, 0.08), row)
    for i in range(22):
        u = i / 22 * 15.4
        x, y = (u, 0) if u < 5.2 else (5.2, u - 5.2) if u < 7.7 else (12.9 - u, 2.5) if u < 12.9 else (0, 15.4 - u)
        orb(m, p + V(-2.6 + x, 5.95 + y, 0.30), 0.09, "#7df6ff", n=7, k=GLOW)


def _icicles(m):
    rng = np.random.default_rng(3)
    for i in range(30):
        x = -3.6 + 7.2 * i / 29
        L = rng.uniform(0.3, 1.3)
        turnery(m, (x, -0.35 - L, 3.42), [0.005, 0.045, 0.10], [0, 0.5 * L, L], "#cfeefa", n=9)
    for i in range(17):
        x = -2.1 + 4.2 * i / 16
        L = rng.uniform(0.2, 0.7)
        turnery(m, (x, 4.02 - L, 1.84), [0.005, 0.04, 0.08], [0, 0.5 * L, L], "#cfeefa", n=9)


# ---------- the hole in the ice and what lives below ----------
def _penguin(m):
    orb(m, (0, 0.75, 0), (0.52, 0.75, 0.46), "#2a3350")
    orb(m, (0, 0.68, 0.13), (0.40, 0.60, 0.37), "#fbfbf0")
    orb(m, (0, 1.55, 0), (0.40, 0.38, 0.37), "#2a3350")
    for d in (-1, 1):
        orb(m, (0.15 * d, 1.55, 0.20), (0.17, 0.22, 0.16), "#fbfbf0", n=15)
        orb(m, (0.15 * d, 1.60, 0.35), (0.06, 0.08, 0.04), "#141018", n=11)
        orb(m, (0.22 * d, 0.06, 0.22), (0.20, 0.08, 0.28), "#ff9a3c", n=13)
        orb(m, (0.30 * d, 1.40, 0.31), (0.07, 0.04, 0.03), "#ff9d8a", n=9)
    turnery(m, (0, 1.44, 0.32), [0.12, 0.07, 0.01], [0, 0.12, 0.26], "#ff9a3c", R=tilt(pi / 2), n=13)


def penguin(m, t, p, yaw, flap=0.0, s=1.0):
    R = rot(yaw) @ roll(0.07 * sin(4 * t))
    stamp(m, _penguin, p, R, s)
    for d in (-1, 1):
        a = 0.35 + flap * (0.9 + 0.5 * sin(16 * t))
        F = R @ roll(a * d)
        m.ball(p + s * (R @ V(0.46 * d, 1.05, 0)) + s * (F @ V(0.05 * d, -0.30, 0)), s * V(0.09, 0.40, 0.20), 18, _ink("#2a3350"), R=F, n=13, m=9)


def hole(m, k):
    """Dark water in a ring of broken ice."""
    if k <= 0.02:
        return
    a = np.linspace(0, 2 * pi, 41)
    r = np.array([0.02, 3.2])[:, None] * k
    q = np.stack((r * np.sin(a), 0 * r * a + 0.13, r * np.cos(a)), 2) + HOLE
    m.add(q, GLOW, _ink("#062a48"), n=np.broadcast_to(up, q.shape), closed=False)
    m.add(q[::-1] - up * 0.3, GLOW, _ink("#3f9fc8"), n=np.broadcast_to(-up, q.shape), closed=False)
    rng = np.random.default_rng(6)
    for i in range(26):
        b = 2 * pi * i / 26 + rng.uniform(-0.08, 0.08)
        d = (3.25 + rng.uniform(0, 0.7)) * k
        s = rng.uniform(0.5, 1.0) * k
        cube(m, HOLE + V(d * sin(b), 0.15 + 0.15 * s, d * cos(b)), (1.3 * s, 0.75 * s, 0.8 * s), ("#dff4fa", "#bfe6fa", "#f6fcfa")[i % 3], rot(b) @ tilt(rng.uniform(-0.35, 0.35)) @ roll(rng.uniform(-0.3, 0.3)))


def bed(z):
    s = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    return float(-1.2 * s(11, 20, z) - 45 * s(18, 75, z))


VENT = V(4, bed(72.0) - 0.4, 72)


def _stove(m):
    """The Earth's own stove: a stone chimney with a fire door."""
    rng = np.random.default_rng(2)
    turnery(m, (0, -1, 0), [3.6, 3.0, 2.5, 2.0, 1.5, 1.25, 1.45, 1.1], [0, 1.6, 3.4, 5.2, 6.8, 8.2, 8.6, 8.6], "#6a5570", n=17)
    for i in range(26):
        a, y = rng.uniform(0, 2 * pi), rng.uniform(-0.6, 6.2)
        r = 3.3 - 0.29 * y
        if cos(a) > 0.45 and 0.6 < y < 4.2:
            continue
        orb(m, (r * sin(a), y, r * cos(a)), rng.uniform(0.35, 0.8) * V(1, 0.7, 1), ("#7d6684", "#5b4862", "#8d7694")[i % 3], rot(a), n=9)
    F = tilt(-0.24)
    o = V(0, 2.2, 2.45)
    cube(m, o, (2.7, 2.5, 0.5), "#2f3446", F)
    cube(m, o + F @ V(0, 0, 0.27), (2.1, 1.9, 0.1), "#ff7a1e", F, k=GLOW)
    for x in (-0.6, 0, 0.6):
        cube(m, o + F @ V(x, 0, 0.36), (0.13, 2.0, 0.12), "#2f3446", F)
    orb(m, (0, 7.65, 0), (1.15, 0.25, 1.15), "#ffb12e", k=GLOW)
    for i in range(9):  # glowing cracks
        a = 0.7 * i
        y = 0.4 + 0.65 * i
        r = 3.25 - 0.30 * y
        tube(m, [(r * sin(a), y, r * cos(a)), ((r - 0.1) * sin(a + 0.16), y + 0.5, (r - 0.1) * cos(a + 0.16)), ((r - 0.25) * sin(a + 0.05), y + 1.0, (r - 0.25) * cos(a + 0.05))], [0.03, 0.09, 0.02], "#ff8a2e", k=GLOW, n=7)


def _weeds(m):
    rng = np.random.default_rng(5)
    for i in range(34):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(5.5, 17)
        x, z = r * sin(a), r * cos(a)
        if z > 5 and abs(x) < 8:
            continue  # the camera flies here
        y = bed(VENT[2] + z) - VENT[1]
        c = ("#3fae7e", "#59c78c", "#e86a9a", "#f2a23c")[i % 4]
        if i % 4 < 2:
            h = rng.uniform(2, 5)
            tube(m, [(x + 0.35 * sin(1.3 * j + i), y - 0.2 + h * j / 5, z) for j in range(6)], [0.20, 0.19, 0.17, 0.14, 0.10, 0.02], c, n=7)
        else:
            for j in range(5):
                b = 1.26 * j
                tube(m, [(x, y - 0.1, z), (x + 0.4 * sin(b), y + 0.7, z + 0.4 * cos(b)), (x + 0.7 * sin(b), y + 1.3, z + 0.7 * cos(b))], [0.16, 0.14, 0.16], c, n=7)


def below(m, t):
    stamp(m, _stove, VENT)
    stamp(m, _weeds, VENT)
    for i in range(26):  # warm water rises
        u = (0.22 * t + 0.618 * i) % 1
        p = VENT + V((0.5 + 2.2 * u) * sin(2.4 * i + 1.5 * t), 7.8 + 13 * u, (0.5 + 2.2 * u) * cos(2.4 * i + 1.5 * t))
        orb(m, p, 0.12 + 0.22 * ((i * 7) % 5) / 5, "#a8ecf5", n=11, k=93)
        m.air.emit(VENT + V(0.7 * sin(3 * u + i), 8 + 9 * u, 0.7 * cos(2 * u + i)), 0.7 + 1.8 * u, 0.30 * (1 - u) * min(1, 5 * u), 2, 0.05 * i)
    for i in range(9):  # a small shoal shows the way down
        u = (t - 29.9) / 1.9
        p = lerp(HOLE + V(1.5, -9, 5), VENT + V(5, 9, 2), u) + V(1.7 * sin(2.4 * i) - 1.0, 1.1 * cos(1.9 * i), 1.7 * cos(2.4 * i))
        if t < 33:
            stamp(m, FISH[i % 3], p, rot(-0.9 + 0.2 * sin(9 * t + i)) @ roll(-0.7), 0.7)
    for i in range(16):  # fish keep warm around it
        a = 0.55 * t * (1 if i % 2 else 0.8) + 2.4 * i
        r = 4.8 + 1.1 * (i % 4)
        y = 1.5 + 0.62 * ((i * 5) % 12) + 0.3 * sin(1.4 * t + i)
        p = VENT + V(r * sin(a), y, r * cos(a))
        R = rot(a) @ rot(0.18 * sin(9 * t + i))
        stamp(m, FISH[i % 3], p, R, 0.8 + 0.25 * (i % 3))
