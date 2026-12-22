"""Sets and props: town, brake lever, bedroom, north pole, bus, sea and a small planet."""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from engine.characters import _tube
from engine.core import Mesh, V, ease, eye3, lerp, roll, rot, roundmesh, sat, tilt, up
from engine.environments import bank, house, lantern, pine, terrain, tower
from kit import cube, orb

ROOM, POLE, BUS, SEA, SPACE = V(400, 0, 0), V(800, 0, 0), V(1200, 0, 0), V(1600, 0, 0), V(2000, 700, 0)
SIGN = dict(brake=(50, 0), shop=(51, 0), pole=(50, 1), east=(51, 1), bus=(50, 2))
SIGNS = ("", "ГАЛЬМО", "ПАМПУШКИ", " ПІВНІЧНИЙ ПОЛЮС ", "СХІД", "АВТОБУС")
LEVER = V(0.55, 0, 5.4)


def board(m, p, size, name, R=eye3):
    k, row = SIGN[name]
    m.box(np.asarray(p, float), V(*size), k, row, R)


# ---------- models drawn once, then stamped ----------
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


def _bun(m):
    orb(m, V(0, 0, 0), (0.2, 0.15, 0.2), "#d98a3a")
    orb(m, V(0, 0.05, 0), (0.16, 0.12, 0.16), "#f0b35c")


def _cap(m):  # knitted, with a pompom
    m.shape(V(0, 0, 0), [0.50, 0.55, 0.55, 0.50], [-0.02, 0.0, 0.17, 0.19], 18, 0xF6EFE2, n=33)
    m.shape(V(0, 0, 0), [0.51, 0.49, 0.40, 0.24, 0.01], [0.16, 0.30, 0.46, 0.57, 0.62], 18, 0xD23A2E, n=33)
    orb(m, V(0, 0.68, 0), 0.14, "#f6efe2")


def _hat(m):  # felt hat with a brim
    m.shape(V(0, 0, 0), [0.45, 0.80, 0.82, 0.78, 0.46], [0.0, 0.03, 0.07, 0.09, 0.06], 18, 0x3D5A80, n=41)
    m.shape(V(0, 0, 0), [0.47, 0.47], [0.05, 0.17], 18, 0xF0B35C, n=33)
    m.shape(V(0, 0, 0), [0.465, 0.45, 0.41, 0.33, 0.01], [0.16, 0.36, 0.50, 0.56, 0.52], 18, 0x3D5A80, n=33)


def _fur(m):  # shaggy fur hat
    m.shape(V(0, 0, 0), [0.48, 0.58, 0.59, 0.55, 0.40, 0.01], [-0.04, 0.0, 0.26, 0.44, 0.54, 0.57], 18, 0x5A3A2A, n=33)
    a = np.arange(22) * 2.4
    for i, x in enumerate(a):
        orb(m, V(0.52 * cos(x), 0.03 + 0.42 * (i / 22), 0.52 * sin(x)), 0.13, "#6b4733", n=11)


def _clock(m):
    m.shape(V(0, 0, 0), [0.01, 0.40, 0.44, 0.44, 0.40, 0.01], [-0.15, -0.15, -0.1, 0.1, 0.15, 0.15], 18, 0xD23A2E, R=tilt(pi / 2), n=33)
    m.shape(V(0, 0, 0.152), [0.01, 0.35, 0.35], [0.0, 0.0, 0.012], 18, 0xFFF7E6, R=tilt(pi / 2), n=33)
    for a, l, w in [(0.7, 0.18, 0.05), (-0.5, 0.27, 0.035)]:
        cube(m, V(0, 0, 0.19) + roll(a) @ V(0, l / 2, 0), (w, l, 0.02), "#1a1430", roll(a))
    for d in (-1, 1):
        orb(m, V(0.27 * d, 0.46, 0), (0.19, 0.13, 0.19), "#d9a441", roll(-0.5 * d))
        m.rod(V(0.2 * d, -0.3, 0), V(0.32 * d, -0.52, 0), 0.045, 18, 0x2A2430)
    m.rod(V(0, 0.4, 0), V(0, 0.6, 0), 0.035, 18, 0x2A2430)


def _bed(m):
    for x in (-1.95, 1.95):
        h = 1.75 if x < 0 else 1.15
        cube(m, V(x, h / 2, 0), (0.18, h, 1.75), "#8a5130")
        for z in (-0.8, 0.8):
            orb(m, V(x, h + 0.1, z), 0.14, "#d9a441")
    cube(m, V(0, 0.52, 0), (3.9, 0.28, 1.6), "#6b3d24")
    m.ball(V(0, 0.82, 0), V(1.95, 0.28, 0.86), 18, 0xF6EFE2, n=33, m=17)
    m.ball(V(-1.35, 1.1, 0), V(0.42, 0.2, 0.68), 18, 0xE9EEF8, R=roll(0.25), n=25, m=15)


def _chair(m):
    red, dark = "#b8413a", "#8f2f2f"
    cube(m, V(0, 0.36, 0.04), (1.3, 0.72, 1.3), dark)
    m.ball(V(0, 0.68, 0.05), V(0.62, 0.17, 0.6), 18, 0xCF564A, n=25, m=13)
    cube(m, V(0, 1.35, -0.62), (1.35, 1.7, 0.3), red, tilt(-0.1))
    m.ball(V(0, 2.2, -0.70), V(0.68, 0.24, 0.2), 18, 0xB8413A, n=25, m=13)
    for x in (-0.76, 0.76):
        cube(m, V(x, 0.72, -0.02), (0.24, 0.75, 1.2), red)
        m.ball(V(x, 1.1, 0.0), V(0.17, 0.15, 0.66), 18, 0xCF564A, n=21, m=11)
        for z in (-0.45, 0.45):
            m.rod(V(x * 0.8, 0, z), V(x * 0.8, 0.22, z), 0.07, 18, 0x4A2A1C)


def _cup(m):
    m.shape(V(0, 0, 0), [0.01, 0.13, 0.17, 0.19, 0.17, 0.14], [0.0, 0.0, 0.1, 0.26, 0.26, 0.2], 18, 0xF6EFE2, n=25)
    m.shape(V(0, 0, 0), [0.186, 0.196, 0.198, 0.19], [0.15, 0.16, 0.21, 0.22], 18, 0x2F62C4, n=25)
    m.ball(V(0, 0.215, 0), V(0.155, 0.01, 0.155), 18, 0x9A4A1C, n=21, m=5)
    a = np.linspace(-1.8, 1.8, 9)
    _tube(m, [V(-0.18 - 0.09 * cos(p), 0.14 + 0.08 * sin(p), 0) for p in a], np.full(9, 0.024), 18, 0xF6EFE2)


def _samovar(m):
    m.shape(V(0, 0, 0), [0.01, 0.26, 0.28, 0.14, 0.16, 0.34, 0.40, 0.36, 0.22, 0.24, 0.12, 0.01],
            [0, 0, 0.08, 0.14, 0.2, 0.36, 0.62, 0.86, 0.95, 1.0, 1.08, 1.1], 18, 0xE0A436, n=33)
    m.rod(V(0, 0.42, 0.36), V(0, 0.40, 0.58), 0.05, 18, 0xB87C22)
    for d in (-1, 1):
        orb(m, V(0.43 * d, 0.7, 0), (0.09, 0.14, 0.09), "#6b3d24")
    m.shape(V(0, 1.06, 0), [0.01, 0.16, 0.19, 0.14, 0.01], [0, 0, 0.12, 0.24, 0.28], 18, 0xF6EFE2, n=25)


def _bus(m):
    """Cutaway: the wall on the camera side is missing. The front looks to +X."""
    yellow, dark, floor = "#f2b01e", "#2a2430", "#8a5a3a"
    cube(m, V(0, 0.75, 0), (9.2, 0.5, 3.0), yellow)
    cube(m, V(0, 0.62, 1.52), (9.25, 0.14, 0.06), "#c0262d")
    cube(m, V(0, 1.02, 0), (9.0, 0.08, 2.9), floor)
    cube(m, V(0, 5.05, 0), (9.2, 0.35, 3.0), yellow)
    cube(m, V(0, 1.75, -1.42), (9.1, 1.4, 0.16), "#f7d98a")
    cube(m, V(0, 4.55, -1.42), (9.1, 0.8, 0.16), "#f7d98a")
    for x in np.linspace(-4.4, 4.4, 6):
        cube(m, V(x, 3.2, -1.42), (0.28, 2.0, 0.16), yellow)
    cube(m, V(-4.52, 2.9, 0), (0.18, 4.2, 3.0), yellow)
    cube(m, V(4.52, 1.55, 0), (0.18, 1.3, 3.0), yellow)
    cube(m, V(4.52, 4.7, 0), (0.18, 0.6, 3.0), yellow)
    orb(m, V(4.68, 1.35, 1.0), (0.1, 0.24, 0.24), "#fff3c4")
    for x in (-2.9, 2.9):
        for z in (-1.3, 1.45):
            m.shape(V(x, 0.55, z), [0.01, 0.42, 0.58, 0.60, 0.58, 0.42, 0.01], [-0.16, -0.16, -0.12, 0, 0.12, 0.16, 0.16], 18, 0x2A2430, R=tilt(pi / 2), n=29)
            m.shape(V(x, 0.55, z + 0.17), [0.01, 0.24, 0.24], [0, 0, 0.02], 18, 0xD8D2C6, R=tilt(pi / 2), n=21)
    for x in (-3.3, 0.35, 3.0):
        cube(m, V(x, 1.55, -0.55), (0.9, 0.24, 1.1), "#2f62c4")
        cube(m, V(x - 0.42, 2.15, -0.55), (0.2, 1.3, 1.1), "#3d74d8")
        cube(m, V(x, 1.25, -0.55), (0.3, 0.5, 0.6), dark)
    m.rod(V(-4.3, 4.45, 0.2), V(4.3, 4.45, 0.2), 0.045, 18, 0xD8D2C6)
    for x in np.arange(-3.6, 4, 1.2):
        m.rod(V(x, 4.45, 0.2), V(x, 4.1, 0.2), 0.025, 18, 0x2A2430)
    _tube(m, [V(4.0, 2.1, -0.55) + V(-0.06 * cos(a), 0.34 * cos(a), 0.34 * sin(a)) for a in np.linspace(0, 2 * pi, 17)], np.full(17, 0.045), 18, 0x2A2430)


MODELS = dict(
    bun=_bun, cap=_cap, hat=_hat, fur=_fur, clock=_clock, bed=_bed, chair=_chair, cup=_cup, samovar=_samovar, bus=_bus,
    pine=lambda m: pine(m, V(0, 0, 0), 6.0, 1.0),
    house=lambda m: house(m, V(0, 0, 0), w=7, h=6.5, c=0.3),
    house2=lambda m: house(m, V(0, 0, 0), w=7, h=7, c=0.7),
)


# ---------- lever ----------
ROD = 1.55


def knob(u, o=LEVER):
    a = lerp(-0.05, 1.05, u)
    return np.asarray(o) + V(0, 0.55, 0) + roll(a) @ V(0, ROD, 0)


def lever(m, u, o=LEVER, shake=0.0):
    o = np.asarray(o, float)
    cube(m, o + V(0, 0.22, 0), (1.5, 0.44, 0.95), "#3a3f55")
    for i in range(6):
        cube(m, o + V(-0.625 + 0.25 * i, 0.22, 0.48), (0.25, 0.3, 0.03), ["#f2b01e", "#1d1a24"][i % 2])
    m.shape(o + V(0, 0.55, -0.16), [0.01, 0.32, 0.32, 0.01], [0, 0, 0.32, 0.32], 18, 0x565E7A, R=tilt(pi / 2), n=29)
    k = knob(u, o)
    m.rod(o + V(0, 0.55, 0), k, 0.085, 18, 0xC9CCD8)
    orb(m, k, 0.25, "#e0281e", n=25)
    p = o + V(0.35, 0, -0.85)
    m.rod(p, p + up * 3.1, 0.08, 18, 0x8A5130)
    R = roll(0.05 * shake)
    board(m, p + V(-0.1, 3.3, 0.14), (2.2, 0.7, 0.12), "brake", R)
    bank(m, o + V(0.1, 0, 0.1), (1.3, 0.16, 0.95))


# ---------- static sets ----------
def flat(m, o, half=60, n=81, rise=0.0):
    a = np.linspace(-half, half, n)
    terrain(m, a + o[0], a, lambda x, z: rise * np.maximum(-z - 14, 0) * (1 + 0.3 * np.sin(x * 0.31)))


def world(m):
    flat(m, V(0, 0, 0), 80, 121, 0.1)
    house(m, V(0, 0, -4), w=8, h=7, c=0.7, shop=True)
    house(m, V(-17.5, 0, -9), w=7.5, h=6.5, c=0.25)
    house(m, V(12.5, 0, -8), w=8, h=8, c=0.5)
    house(m, V(26, 0, -9), w=8, h=6.8, c=0.2)
    house(m, V(-31, 0, -10), w=8, h=7.4, c=0.6)
    house(m, V(40, 0, -10), w=8, h=7.4, c=0.8)
    house(m, V(-7.5, 0.4, -24), w=8, h=7.5, c=0.4)
    tower(m, V(-13.2, 13.4, -27))
    rng = np.random.default_rng(11)
    for i in range(60):
        x, z = rng.uniform(-60, 60), rng.uniform(-48, -31)
        pine(m, V(x, 0.10 * (-z - 16) - 0.2, z), rng.uniform(6, 13), i)
    for i, (x, z, h) in enumerate([(-11.5, -5.5, 5.5), (-23, -4.5, 6.5), (-12.6, -16, 7), (6.6, -5, 5), (19, -6, 6), (33, -6, 5.5)]):
        pine(m, V(x, 0, z), h, i)
        bank(m, V(x, 0.03, z), (1.5, 0.5, 1.2))
    post = V(-5.6, 0, -0.6)
    m.rod(post, post + up * 3.9, 0.06, 35)
    m.rod(post + up * 3.85, post + V(0.62, 3.85, 0), 0.04, 35)
    lantern(m, post + V(0.6, 3.42, 0))
    # Bedroom: a wall with a window; the sun behind it is animated.
    o = ROOM
    wall = "#5b7fa6"
    for p, s in [((-4.4, 4.5, -2.4), (5.6, 10, 0.3)), ((4.4, 4.5, -2.4), (5.2, 10, 0.3)), ((0.1, 1.4, -2.4), (3.6, 3.0, 0.3)), ((0.1, 7.4, -2.4), (3.6, 4.2, 0.3))]:
        cube(m, o + V(*p), s, wall)
    cube(m, o + V(0, -0.1, 2), (16, 0.2, 10), "#a8703f")
    for z in np.arange(-1.8, 6, 0.8):
        cube(m, o + V(0, 0.005, z), (16, 0.012, 0.05), "#7d4f2b")
    m.ball(o + V(0, 0.02, 2.2), V(2.9, 0.05, 1.5), 18, 0xC8483C, n=41, m=7)
    m.ball(o + V(0, 0.04, 2.2), V(2.4, 0.05, 1.15), 18, 0xF0D9A8, n=41, m=7)
    for y in (2.95, 5.25):
        cube(m, o + V(0.1, y, -2.2), (3.1, 0.16, 0.22), "#f6efe2")
    for x in (-1.4, 0.1, 1.6):
        cube(m, o + V(x, 4.1, -2.2), (0.14, 2.4, 0.2), "#f6efe2")
    # North pole.
    flat(m, POLE, 70, 91, 0.05)
    for x, z, a, b, c in [(-3.4, -7, 2.6, 0.9, 1.6), (4.5, -9, 3.2, 1.2, 2.0), (-7, -13, 4, 1.5, 2.6), (1.4, -14, 3, 1.0, 2), (3.4, 3.2, 1.0, 0.25, 0.7)]:
        bank(m, POLE + V(x, 0, z), (a, b, c))
    p = POLE + V(1.35, 0, -3.4)
    for i in range(12):
        m.rod(p + up * 0.45 * i, p + up * 0.45 * (i + 1), 0.15, 18, [0xD23A2E, 0xF6EFE2][i % 2], 20)
    orb(m, p + up * 5.6, 0.36, "#e0a436")
    bank(m, p, (0.9, 0.3, 0.7))
    board(m, p + V(0, 4.45, 0.24), (3.1, 0.62, 0.12), "pole", roll(-0.04))
    # Bus road.
    flat(m, BUS, 60, 61)
    cube(m, BUS + V(0, 0.01, 0.2), (120, 0.04, 5.2), "#565b70")


def door(m, o, yaw, u):
    """A door in its frame and nothing around it. u: 0 shut, 1 open."""
    o, R = np.asarray(o, float), rot(yaw)
    for x in (-1.02, 1.02):
        cube(m, o + R @ V(x, 1.95, 0), (0.22, 3.9, 0.34), "#f6efe2", R)
    cube(m, o + R @ V(0, 3.98, 0), (2.4, 0.28, 0.42), "#f6efe2", R)
    H = R @ rot(-1.9 * u)
    h = o + R @ V(-0.9, 0, 0.05)
    cube(m, h + H @ V(0.9, 1.92, 0), (1.78, 3.75, 0.12), "#2f8f83", H)
    for y in (1.05, 2.75):
        for z in (-0.07, 0.07):
            cube(m, h + H @ V(0.9, y, z), (1.2, 1.3, 0.03), "#3fae9f", H)
    for z in (-0.14, 0.14):
        orb(m, h + H @ V(1.62, 1.9, z), 0.1, "#e0a436")


# ---------- sea ----------
def sea(m, t, jolt):
    """Calm water that heaps up and runs to the right after the jolt."""
    s = max(0.0, t - jolt)
    big = ease(0.0, 0.75, s)
    front = -7.5 + 9.0 * s + 1.6 * s * s

    def height(x, z):
        calm = 0.10 * np.sin(1.3 * x + 2.2 * t) + 0.08 * np.sin(1.1 * z + 0.7 * x - 1.7 * t)
        d = (x - front - 0.10 * z) / 2.9
        hump = np.where(d > 0, np.exp(-2.6 * d * d), np.exp(-0.32 * d * d))
        near = 1 - 0.93 * np.clip((z - 1.2) / 4.0, 0, 1) ** 0.8
        return calm * (1 + big * near) + big * near * 3.9 * hump * (1 + 0.06 * np.sin(1.7 * z + 5 * t))

    x, z = np.meshgrid(np.linspace(-26, 26, 121), np.linspace(-26, 15, 76))
    y = height(x, z)
    q = np.stack((x, y, z), 2)
    from engine.core import normals
    m.add(q + SEA, 49, n=-normals(q, False), uv=q)
    for i in range(int(46 * (big > 0.05))):
        z0 = -10 + 11.5 * ((i * 0.618) % 1)
        x0 = front + 0.10 * z0 + 0.5 * sin(i * 2.4) + 0.35
        r = (0.18 + 0.2 * ((i * 0.37) % 1)) * big
        m.ball(SEA + V(x0, float(height(np.array(x0), np.array(z0))) + 0.05, z0), V(r * 1.3, r, r), 24, n=11, m=8)
    return height, front, big


# ---------- planet ----------
RP = 6.0


@lru_cache(None)
def _land():
    q = roundmesh(140, 80)
    x, y, z = np.moveaxis(q, 2, 0)
    f = 0.55 * np.sin(2.3 * x + 1.1) * np.cos(1.9 * z - 0.4) + 0.35 * np.sin(4.1 * z + 2.2 * y) + 0.25 * np.cos(5 * x - 3 * y)
    f = f + 1.5 * np.exp(-(((y - 0.66) / 0.24) ** 2)) + 3 * np.maximum(0, y - 0.62) - 0.35
    return q, 1 + 0.032 * np.tanh(4 * f)


def planet(m, spin):
    q, r = _land()
    R = rot(spin)
    m.add((q * r[:, :, None] * RP) @ R.T + SPACE, 24, n=None)
    m.ball(SPACE, V(1, 1, 1) * RP * 1.003, 18, 0x2D7FD0, n=121, m=61)


def on_planet(lat, lon, lift=0.0):
    """Where to stand and which way is up there."""
    R = rot(lon) @ tilt(pi / 2 - lat)
    return SPACE + R @ V(0, RP * 1.03 + lift, 0), R
