"""Everything the camera flies past: village, shaft, centre of the Earth, sliced planet, ocean."""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from engine.characters import _tube
from engine.core import Mesh, V, align, ease, eye3, lathe, lerp, roll, rot, roundmesh, sat, tilt, unit, up
from engine.environments import bank, house, lantern, pine, tower
from kit import cube, orb

SEA, SPACE = V(1000, 0, 0), V(2000, 0, 0)
CORE = V(0, -262, 0)
RP, SOUTH = 8.0, -1
SIGNS = ("", "ЦЕНТР ЗЕМЛІ", "ВГОРУ", "ПАМПУШКИ", "КРИНИЦЯ", "", "")
SIGN = dict(centre=(50, 0), up=(51, 0), shop=(50, 1), well=(51, 1))
NECK, WIDE = 2.6, 6.2


def radius(y):
    """Shaft radius: a narrow well first, then a wide tunnel."""
    y = np.asarray(y, float)
    u = np.clip((-y - 6.5) / 10, 0, 1)
    return NECK + (WIDE - NECK) * u * u * (3 - 2 * u)


def board(m, p, size, name, R=eye3):
    k, row = SIGN[name]
    m.box(np.asarray(p, float), V(*size), k, row, R)


def turned(m, R, o, draw, s=1.0):
    """Draw a piece at the origin, then turn, scale and move it."""
    n = Mesh()
    draw(n)
    for v, i in zip(n.v, n.i):
        v = v.copy()
        v[:, :3] = s * v[:, :3] @ R.T + o
        v[:, 3:6] = v[:, 3:6] @ R.T
        m.v.append(v)
        m.i.append(i.reshape(-1) + m.count)
        m.count += len(v)


@lru_cache(None)
def model(name):
    n = Mesh()
    MODELS[name](n)
    return np.vstack(n.v), np.concatenate([i.reshape(-1) for i in n.i])


def stamp(m, name, o, R=eye3, s=1.0):
    v, i = model(name)
    v = v.copy()
    v[:, :3] = s * v[:, :3] @ R.T + o
    v[:, 3:6] = v[:, 3:6] @ R.T
    m.v.append(v)
    m.i.append(i + m.count)
    m.count += len(v)


# ---------- small things ----------
def _bucket(m):  # origin at the bottom, open top
    m.shape(V(0, 0, 0), [0.01, 0.27, 0.30, 0.38, 0.40, 0.36, 0.33, 0.25, 0.01], [0, 0, 0.05, 0.55, 0.60, 0.60, 0.5, 0.06, 0.05], 18, 0x8FA0B4, n=33)
    for y, r in ((0.13, 0.325), (0.44, 0.375)):
        m.shape(V(0, 0, 0), [r - 0.01, r + 0.015, r + 0.015, r - 0.01], [y - 0.03, y - 0.02, y + 0.02, y + 0.03], 18, 0x5D6B80, n=33)
    a = np.linspace(-pi / 2, pi / 2, 9)
    _tube(m, np.stack((0.40 * np.sin(a), 0.56 + 0.42 * np.cos(a), 0 * a), 1), np.full(9, 0.022), 18, 0x2A2430, n=7)


def _shovel(m):  # blade at the origin, handle up
    m.rod(V(0, 0.2, 0), V(0, 1.55, 0), 0.04, 18, 0x9A6236)
    cube(m, V(0, 0.0, 0), (0.42, 0.5, 0.05), "#8fa0b4")
    m.rod(V(-0.16, 1.55, 0), V(0.16, 1.55, 0), 0.045, 18, 0x9A6236)


def _bullet(m):  # points down
    m.shape(V(0, 0, 0), [0.01, 0.16, 0.29, 0.36, 0.36, 0.01], [-0.75, -0.6, -0.32, 0.0, 0.62, 0.62], 18, 0xE0A13A, n=33)
    m.shape(V(0, 0, 0), [0.37, 0.375, 0.375, 0.37], [0.30, 0.31, 0.42, 0.43], 18, 0xA8641C, n=33)


def _penguin(m):
    m.ball(V(0, 0.62, 0), V(0.36, 0.55, 0.33), 18, 0x23263A, n=29, m=19)
    m.ball(V(0, 0.55, 0.10), V(0.28, 0.44, 0.27), 18, 0xFBF7EC, n=25, m=15)
    m.ball(V(0, 1.22, 0), V(0.30, 0.28, 0.29), 18, 0x23263A, n=25, m=15)
    for d in (-1, 1):
        orb(m, V(0.12 * d, 1.24, 0.21), (0.10, 0.13, 0.10), "#fbf7ec")
        orb(m, V(0.115 * d, 1.25, 0.295), 0.042, "#141018", n=11)
        orb(m, V(0.14 * d, 0.05, 0.14), (0.13, 0.06, 0.19), "#f59a28")
        m.ball(V(0.36 * d, 0.68, 0.02), V(0.08, 0.33, 0.17), 18, 0x23263A, R=roll(0.32 * d), n=17, m=11)
    m.shape(V(0, 1.15, 0.26), [0.09, 0.06, 0.005], [0, 0.09, 0.2], 18, 0xF59A28, R=tilt(pi / 2), n=17)
    m.shape(V(0, 1.39, 0), [0.30, 0.31, 0.24, 0.12, 0.01], [-0.04, 0.03, 0.2, 0.28, 0.31], 18, 0xD23A2E, n=29)
    orb(m, V(0, 1.75, 0), 0.085, "#fbf7ec")


def _boat(m):
    q = roundmesh(41, 21)
    q = q[: 11].copy()  # lower half
    for s, c in ((1.0, 0xB5512E), (0.9, 0xE2A867)):
        p = q * V(2.25 * s, 0.85 * s, 1.05 * s)
        p[:, :, 1] += 0.16 * (p[:, :, 0] / 2.2) ** 2 + (0.0 if s == 1 else 0.05)
        m.add(p + V(0, 0.75, 0), 18, c)
    rim = q[-1]
    _tube(m, rim[::2] * V(2.22, 0, 1.03) + V(0, 0.75, 0) + up * (0.16 * rim[::2, :1] ** 2), np.full(len(rim[::2]), 0.075), 18, 0xFBF0D8, n=9)
    for x in (-1.1, 0.75):
        cube(m, V(x, 0.62, 0), (0.42, 0.09, 1.85), "#9a5a34")


def _skull(m):  # an old big lizard in the clay
    bone = "#f2e6c8"
    m.ball(V(0, 0, 0), V(1.25, 0.85, 0.8), 18, 0xF2E6C8, n=29, m=19)
    m.ball(V(1.25, -0.25, 0), V(1.2, 0.5, 0.6), 18, 0xF2E6C8, n=29, m=19)
    m.ball(V(1.05, -0.95, 0), V(1.25, 0.2, 0.5), 18, 0xE2D2AC, R=roll(-0.22), n=25, m=13)
    orb(m, V(0.35, 0.22, 0.66), (0.34, 0.34, 0.2), "#2a1a18")
    orb(m, V(2.1, 0.0, 0.42), (0.12, 0.1, 0.1), "#2a1a18", n=11)
    for i in range(6):
        m.shape(V(0.55 + 0.3 * i, -0.62, 0.42), [0.09, 0.005], [0, -0.26], 18, 0xFBF6E6, n=9)
    for i in range(5):
        orb(m, V(-1.3 - 0.5 * i, 0.1 - 0.12 * i, 0), (0.27, 0.32 - 0.03 * i, 0.3), bone, n=13)


def _crystal(m):
    rng = np.random.default_rng(5)
    for i in range(7):
        d = unit(V(rng.uniform(-0.8, 0.8), rng.uniform(-0.7, 0.9), 1))
        L = rng.uniform(0.7, 1.7)
        m.shape(V(0, 0, 0), [0.17, 0.2, 0.17, 0.01], [0, 0.4 * L, 0.8 * L, L], 18, (0x6FE3F2, 0xB48CF5, 0x8FF0C8)[i % 3], R=align(d), n=7)


def _chest(m):
    cube(m, V(0, 0, 0), (1.5, 0.7, 0.9), "#8a4a26")
    cube(m, V(0, 0.55, -0.38), (1.5, 0.75, 0.2), "#a85c30", tilt(-0.35))
    for x in (-0.6, 0.6):
        cube(m, V(x, 0.0, 0.01), (0.14, 0.74, 0.94), "#e6b640")
    rng = np.random.default_rng(2)
    for x, z in rng.uniform(-1, 1, (26, 2)):
        orb(m, V(0.62 * x, 0.36 + 0.12 * (1 - x * x), 0.32 * z), (0.12, 0.05, 0.12), "#ffd34d", n=9)


def _mole(m):
    m.ball(V(0, 0, 0), V(0.75, 0.85, 0.7), 18, 0x5A4654, n=27, m=17)
    orb(m, V(0, 0.05, 0.75), (0.17, 0.14, 0.15), "#f08a9c")
    for d in (-1, 1):
        orb(m, V(0.27 * d, 0.32, 0.58), (0.19, 0.22, 0.12), "#fbf7ec")
        orb(m, V(0.27 * d, 0.32, 0.69), (0.07, 0.09, 0.05), "#141018", n=11)
        orb(m, V(0.72 * d, -0.25, 0.42), (0.27, 0.2, 0.22), "#f0a7a0")
    m.shape(V(0, 0.42, 0), [0.66, 0.7, 0.62, 0.36, 0.01], [0.0, 0.08, 0.36, 0.55, 0.6], 18, 0xF2B632, n=29)
    m.shape(V(0, 0.72, 0.55), [0.19, 0.19, 0.01], [0, 0.12, 0.13], 52, 1, R=tilt(pi / 2), n=17)


def _gull(m):
    m.ball(V(0, 0, 0), V(0.16, 0.13, 0.36), 18, 0xFBFBF0, n=15, m=9)
    orb(m, V(0, 0.06, 0.36), 0.12, "#fbfbf0", n=11)
    orb(m, V(0, 0.04, 0.5), (0.04, 0.03, 0.1), "#f59a28", n=9)


MODELS = dict(bucket=_bucket, shovel=_shovel, bullet=_bullet, penguin=_penguin, boat=_boat, skull=_skull, crystal=_crystal,
              chest=_chest, mole=_mole, gull=_gull)


def arrow(m, a, b, colour, u=1.0, r=0.1):
    a, b = np.asarray(a, float), np.asarray(b, float)
    if u < 0.05:
        return
    d = (b - a) * u
    L = np.linalg.norm(d)
    h = min(0.55, 0.6 * L)
    m.shape(a, [0.01, r, r, 2.6 * r, 0.01], [0, 0, L - h, L - h, L], 18, colour, R=align(d / L), n=21)


# ---------- sets that never move ----------
def shaft(m, o, seed, bottom, gap=None):
    y = np.r_[np.linspace(0.02, -20, 34), np.arange(-21.5, bottom, -1.5)]
    a = np.linspace(0, 2 * pi, 57)
    spans = [y] if gap is None else [y[y > gap[1]], y[y < gap[0]]]
    for s in spans:
        r = radius(s)[:, None] * np.ones(len(a))
        rough = np.clip((-s - 3) / 10, 0, 1)[:, None]
        r = r + rough * (0.16 * np.sin(5 * a + 0.9 * s[:, None]) + 0.13 * np.sin(8 * a - 1.3 * s[:, None]) + 0.10 * np.sin(3 * a + 2.1 * s[:, None]))
        q = np.stack((r * np.sin(a), s[:, None] + 0 * r, r * np.cos(a)), 2)
        Q = np.stack((np.broadcast_to(a, r.shape), s[:, None] + 0 * r, r), 2)
        m.add(q + o, 80, seed, uv=Q)


def on_wall(o, a, y, out=0.25):
    """Place and frame on the shaft wall: local +Z looks at the axis."""
    r = float(radius(y)) - out
    return o + V(r * sin(a), y, r * cos(a)), rot(a + pi)


def ground(m, o, r0, far, rise):
    r = np.r_[np.linspace(r0, 12, 18), np.geomspace(13, far, 26)]
    a = np.linspace(0, 2 * pi, 97)
    h = rise * np.clip(r - 26, 0, 70)[:, None] * (1 + 0.35 * np.sin(5 * a) + 0.2 * np.sin(3 * a + 1)) + 0.05 * np.sin(1.3 * r[:, None] + 3 * a) * np.clip(r[:, None] - 3, 0, 1)
    q = np.stack((r[:, None] * np.sin(a), h, r[:, None] * np.cos(a)), 2)
    m.add((q + o)[::-1], 20)


def village(m):
    ground(m, V(0, 0, 0), 2.85, 120, 0.13)
    homes = [(0.0, 15.5, 8, 7, 0.7, True), (0.95, 17, 7.5, 6.5, 0.25, False), (1.9, 18, 8, 8, 0.5, False), (2.85, 16.5, 8, 6.8, 0.2, False),
             (3.75, 18, 8, 7.4, 0.6, False), (4.65, 16.5, 8, 7.4, 0.8, False), (5.45, 18, 7.5, 7, 0.4, False)]
    for a, d, w, h, c, shop in homes:
        a += pi  # the shop stands behind the well, seen from +Z
        turned(m, rot(a + pi), V(d * sin(a), 0, d * cos(a)), lambda n: house(n, V(0, 0, 0), w=w, h=h, c=c, shop=shop))
    turned(m, rot(0.5), V(-13, 0, -27), lambda n: tower(n, V(0, 13.4, 0)))
    rng = np.random.default_rng(11)
    for i in range(70):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(27, 60)
        pine(m, V(r * sin(a), 0.13 * max(0, r - 26) - 0.3, r * cos(a)), rng.uniform(6, 12), i)
    for i in range(7):
        a = pi + 0.47 + 0.93 * i
        p = V(15 * sin(a), 0, 15 * cos(a))
        pine(m, p, 5.5 + (i * 1.7) % 2, i)
        bank(m, p, (1.4, 0.45, 1.2))
    for a in (0.9, 2.5, 3.6, 5.6):
        post = V(11 * sin(a), 0, 11 * cos(a))
        m.rod(post, post + up * 3.9, 0.06, 35)
        m.rod(post + up * 3.85, post + V(0.62, 3.85, 0), 0.04, 35)
        lantern(m, post + V(0.6, 3.42, 0))
    # The well: brick ring, wooden rim.
    m.shape(V(0, 0, 0), [2.5, 2.5, 2.95, 2.95], [-1.7, 0.85, 0.85, -0.05], 38, n=49)
    m.shape(V(0, 0, 0), [2.44, 2.44, 3.03, 3.03, 2.44], [0.85, 1.0, 1.0, 0.85, 0.85], 18, 0x9A5F36, n=49)
    # Sign and the pile of clay.
    s, R = V(-10.6, 0, -6.0), rot(1.0)
    m.rod(s, s + up * 2.9, 0.09, 18, 0x7A4A2A)
    cube(m, s + V(0, 2.6, 0) + R @ V(0, 0, 0.09), (3.0, 0.98, 0.08), "#7a4a2a", R)
    board(m, s + V(0, 2.6, 0) + R @ V(0, 0, 0.14), (2.85, 0.84, 0.06), "well", R)
    rng = np.random.default_rng(3)
    for i in range(38):
        a, r = rng.uniform(0, 2 * pi), 1.25 * rng.uniform(0, 1) ** 0.6
        orb(m, V(4.9 + r * sin(a), 0.75 * (1.25 - r) * rng.uniform(0.3, 1), 1.9 + r * cos(a)), rng.uniform(0.22, 0.42), ("#8a5233", "#74432a", "#9c6240")[i % 3], n=11)


def underground(m, o, seed, bottom, marks, gap=None):
    shaft(m, o, seed, bottom, gap)
    for name, a, y, s in marks:
        p, R = on_wall(o, a, y)
        stamp(m, name, p, R, s)


def hollow(m):
    """The centre of the Earth: from here every way is up."""
    t = np.linspace(0.262, pi - 0.262, 40)
    m.add(lathe(24 * np.sin(t), 24 * np.cos(t), 81) + CORE, 84, uv=lathe(np.sin(t), np.cos(t), 81))
    c = CORE + V(0, 15.2, -4.4)
    for z in (-1, 1):
        cube(m, c + V(0, 0, 0.1 * z), (3.0, 0.86, 0.1), "#7a4a2a")
        board(m, c + V(0, 0, 0.17 * z), (2.85, 0.74, 0.05), "centre", eye3 if z > 0 else rot(pi))
    for i in range(6):
        b = i * pi / 3 + pi / 6
        R = roll(b)
        q = c + R @ V(2.75, 0, 0)
        for z in (-1, 1):
            F = R if z > 0 else R @ rot(pi)
            if cos(b) * z < -0.01:
                F = F @ roll(pi)  # keep the lettering readable
            cube(m, q + V(0, 0, 0.07 * z), (1.9, 0.62, 0.1), "#7a4a2a", R)
            board(m, q + V(0, 0, 0.13 * z), (1.75, 0.5, 0.05), "up", F)
        m.shape(q + R @ V(0.95, 0, 0), [0.62, 0.01], [0, 0.6], 18, 0x7A4A2A, R=R @ roll(-pi / 2), n=5, depth=0.25)


def sliced(m):
    """Planet with a slice taken out towards +Z, and the shaft from pole to pole."""
    a0, a1 = 1.02, 2 * pi - 1.02
    t = np.linspace(0.19, pi - 0.19, 90)
    a = np.linspace(a0, a1, 121)
    q = np.stack((np.sin(t)[:, None] * np.sin(a), np.cos(t)[:, None] * np.ones(len(a)), np.sin(t)[:, None] * np.cos(a)), 2)
    c = 0.5 * np.sin(2.3 * q[:, :, 0] + 1.1) * np.cos(2.9 * q[:, :, 2] - 0.4) + 0.35 * np.sin(4.1 * q[:, :, 2] + 2.2 * q[:, :, 1])
    m.add(q * (RP * (1 + 0.012 * np.tanh(5 * c)))[:, :, None] + SPACE, 82, uv=q, closed=False)
    r = np.linspace(1.5 / RP, 1, 26)
    for b in (a0, a1):
        d = V(sin(b), 0, cos(b))
        w = np.linspace(0, 1, 60)[:, None]
        half = np.sqrt(np.maximum(0, 1 - r**2))
        y = (2 * w - 1) * half
        p = r[None, :, None] * d + y[:, :, None] * up
        rr = np.hypot(np.broadcast_to(r, y.shape), y)
        m.add(p * RP * 1.004 + SPACE, 83, uv=np.stack((rr, y, np.broadcast_to(r, y.shape)), 2), closed=False)
    y = np.linspace(-1, 1, 70)[:, None] * RP * cos(0.19)
    a = np.linspace(a0, a1, 40)
    p = np.stack((1.5 * np.sin(a) + 0 * y, y + 0 * a, 1.5 * np.cos(a) + 0 * y), 2)
    rr = np.hypot(1.5, y + 0 * a) / RP
    m.add(p + SPACE, 83, uv=np.stack((rr, y / RP + 0 * a, 0.19 + 0.05 * a + 0 * y), 2), closed=False)
    for s in (-1, 1):  # rims of the shaft
        ang = np.linspace(a0, a1, 25)
        _tube(m, SPACE + np.stack((1.55 * np.sin(ang), np.full(25, s * RP * 0.985), 1.55 * np.cos(ang)), 1), np.full(25, 0.16), 18, 0xB5512E if s > 0 else 0x8FA0B4, n=9)
    rng = np.random.default_rng(4)
    for i, (lat, lon) in enumerate([(1.22, 1.3), (1.18, 2.2), (1.22, 3.1), (1.2, 4.0), (1.22, 4.9), (1.05, 2.7), (1.05, 3.7)]):
        R = rot(lon) @ tilt(pi / 2 - lat)
        o = SPACE + R @ V(0, RP * 1.0, 0)
        cube(m, o + R @ V(0, 0.32, 0), (0.75, 0.7, 0.75), ("#d96a4a", "#e9b25e", "#7fb2d9")[i % 3], R)
        m.shape(o + R @ V(0, 0.66, 0), [0.68, 0.01], [0, 0.55], 18, 0x7A2F3A, R=R @ rot(pi / 4), n=5)
    for i in range(26):  # clouds
        lat, lon = rng.uniform(-1.0, 1.0), rng.uniform(a0 + 0.15, a1 - 0.15)
        R = rot(lon) @ tilt(pi / 2 - lat)
        o = SPACE + R @ V(0, RP * 1.09, 0)
        for j in range(4):
            orb(m, o + R @ V(0.42 * (j - 1.5), 0, rng.uniform(-0.15, 0.15)), (0.42, 0.2, 0.32), "#fbfbf0", R, n=13)


def moon(m, o):
    m.ball(o, V(1.9, 1.9, 1.9), 18, 0xF3E3B0, n=41, m=25)
    for x, y, r in ((-0.8, -0.3, 0.42), (0.5, 0.5, 0.3), (0.2, -1.0, 0.36), (-0.2, 0.8, 0.22), (1.1, -0.5, 0.26)):
        d = unit(V(x, y, 1.45))
        m.shape(o + 1.88 * d, [0.01, r, r * 1.15], [0.02, 0.03, 0], 18, 0xD9C184, R=align(d), n=21)


def ocean(m):
    r = np.r_[np.linspace(2.88, 24, 64), np.geomspace(24.6, 420, 44)]
    a = np.linspace(0, 2 * pi, 141)
    j = 0.4 * np.sin(17 * a + r[:, None] * 5) * np.clip(r[:, None] / 40, 0, 1)
    m.add(np.stack(((r[:, None] + j) * np.sin(a), 0 * j, (r[:, None] + j) * np.cos(a)), 2) + SEA, 81)
    # The same well, just sticking out of the water.
    m.shape(SEA, [2.5, 2.5, 2.95, 2.95], [-3, 0.95, 0.95, -2.0], 38, n=49)
    m.shape(SEA, [2.44, 2.44, 3.03, 3.03, 2.44], [0.95, 1.1, 1.1, 0.95, 0.95], 18, 0x9A5F36, n=49)
    # A little island with palms far away.
    for a, d, s in ((2.6, 60, 1.0), (5.1, 85, 1.3), (0.35, 95, 1.5), (3.9, 110, 1.6)):
        o = SEA + V(d * sin(a), -0.6, d * cos(a))
        m.ball(o, V(11, 2.6, 8) * s, 18, 0xF2D28A, n=41, m=21)
        m.ball(o + V(1.5, 0.9, 0) * s, V(7.5, 2.9, 5.5) * s, 18, 0x4FA35A, n=41, m=21)
        for i, (x, z) in enumerate(((-3, 1), (0.5, -1), (3.5, 1.2))):
            b = o + V(x, 2.2, z) * s
            top = b + V(1.4 - i, 6.5 + i % 2, 0) * s
            _tube(m, [b, lerp(b, top, 0.5) + V(0.7, 0, 0) * s, top], np.array([0.4, 0.32, 0.25]) * s, 18, 0x9A6236, n=9)
            for k in range(7):
                g = k * 2 * pi / 7
                e = V(cos(g), 0, sin(g))
                _tube(m, [top, top + (2.0 * e + 0.5 * up) * s, top + (3.6 * e - 1.1 * up) * s], np.array([0.12, 0.42, 0.05]) * s, 18, 0x3F9A4C, n=7, flat=0.3)
    rng = np.random.default_rng(8)
    for i in range(24):  # clouds
        g, d = rng.uniform(0, 2 * pi), rng.uniform(30, 200)
        o = SEA + V(d * sin(g), rng.uniform(26, 46), d * cos(g))
        for j in range(6):
            m.ball(o + V(3.2 * (j - 2.5), rng.uniform(-0.6, 1.0), rng.uniform(-1.6, 1.6)), V(3.4, 2.1, 2.8) * rng.uniform(0.75, 1.15), 18, 0xFBFBF0, n=17, m=11)


MARKS_HOME = [("skull", 0.4, -47, 1.6), ("chest", 2.7, -56, 1.5), ("mole", 5.0, -40, 1.5), ("skull", 3.6, -72, 1.3), ("mole", 1.5, -66, 1.4),
              ("chest", 5.6, -78, 1.4)] + [("crystal", (i * 2.4) % 6.28, -87 - 2.1 * i, 1.0 + 0.4 * (i % 3)) for i in range(12)]
MARKS_SEA = [("mole", 2.2, -22, 1.4), ("skull", 4.4, -28, 1.5)] + [("crystal", (i * 2.4) % 6.28, -37 - 2.6 * i, 1.0 + 0.4 * (i % 3)) for i in range(11)]


def world(m):
    village(m)
    underground(m, V(0, 0, 0), 0, -700, MARKS_HOME, gap=(CORE[1] - 23.4, CORE[1] + 23.4))
    hollow(m)
    sliced(m)
    ocean(m)
    underground(m, SEA, 1, -230, MARKS_SEA)
