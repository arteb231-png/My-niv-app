"""Sets and props: town, friction valve, sack, basket, bus, shop wall, rocket and a small planet."""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from engine.characters import _tube
from engine.core import Mesh, V, align, ease, eye3, lerp, roll, rot, roundmesh, sat, tilt, up
from engine.environments import bank, house, lantern, pine, terrain, tower
from kit import cube, orb

ROOM, POLE, BUS, SEA, SPACE = V(400, 0, 0), V(800, 0, 0), V(1200, 0, 0), V(1600, 0, 0), V(2000, 700, 0)
SIGN = dict(brake=(50, 0), shop=(51, 0), pole=(50, 1), east=(51, 1), bus=(50, 2))
SIGNS = ("", "ТЕРТЯ", "ПАМПУШКИ", " ПІВНІЧНИЙ ПОЛЮС ", "СХІД", "АВТОБУС")
VALVE = V(2.6, 0, 5.0)
WALL = V(2400, 0, 0)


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
    basket=lambda m: _basket(m), limp=lambda m: _bag(0.55, False)(m), rocket=lambda m: _rocket(m),
    **{f"sack{i}": (lambda m, i=i: _bag(i / 10)(m)) for i in range(11)},
    bun=_bun, cap=_cap, hat=_hat, fur=_fur, clock=_clock, bed=_bed, chair=_chair, cup=_cup, samovar=_samovar, bus=_bus,
    pine=lambda m: pine(m, V(0, 0, 0), 6.0, 1.0),
    house=lambda m: house(m, V(0, 0, 0), w=7, h=6.5, c=0.3),
    house2=lambda m: house(m, V(0, 0, 0), w=7, h=7, c=0.7),
)


# ---------- the valve ----------
HUB = VALVE + V(0, 1.75, 0.42)
RIM = 0.66


def rim(a):
    """A point on the wheel, a = 0 at the top, clockwise."""
    return HUB + V(RIM * sin(a), RIM * cos(a), 0.0)


def valve(m, turn=0.0, shake=0.0):
    o = VALVE
    steel = 0x7D869C
    bank(m, o + V(0, 0, 0), (1.0, 0.22, 0.8))
    m.rod(o, o + up * 1.75, 0.17, 18, steel, 20)
    m.rod(o + up * 1.75 + V(0, 0, -0.12), HUB, 0.13, 18, steel, 18)
    for y in (0.35, 1.3):
        m.rod(o + up * y, o + up * (y + 0.13), 0.26, 18, 0x565E7A, 20)
    orb(m, o + up * 1.75, 0.25, "#565e7a")
    ring = [rim(a) for a in np.linspace(0, 2 * pi, 41)]
    _tube(m, ring, np.full(41, 0.085), 18, 0xE0281E, n=11)
    for i in range(5):
        a = turn + i * 2 * pi / 5
        m.rod(HUB, rim(a), 0.055, 18, 0xC21F18)
        orb(m, rim(a), 0.115, "#f2b01e", n=11)
    orb(m, HUB + V(0, 0, 0.05), (0.17, 0.17, 0.12), "#f2b01e")
    p = o + V(0.1, 0, -0.75)
    m.rod(p, p + up * 3.2, 0.08, 18, 0x8A5130)
    board(m, p + V(-0.05, 3.45, 0.14), (2.0, 0.72, 0.12), "brake", roll(0.05 * shake - 0.02))


def ice(m, centre, r):
    """Where friction is off the snow turns to smooth blue ice."""
    if r < 0.05:
        return
    c = np.asarray(centre, float) * V(1, 0, 1)
    rr = np.linspace(0, r, 24)
    a = np.linspace(0, 2 * pi, 73)
    q = np.stack((rr[:, None] * np.sin(a), np.full((24, 73), 0.028), rr[:, None] * np.cos(a)), 2)
    m.add((q + c)[::-1], 18, 0x9FD6F7, n=np.broadcast_to(V(0, 1, 0), q.shape), uv=0 * q)  # no uv: no woven cloth on the ice
    rng = np.random.default_rng(5)
    for i in range(16):  # wide pale streaks
        x, z = -13 + 1.75 * i + 0.8 * sin(3 * i), 1 + 7.5 * ((i * 0.618) % 1)
        if np.hypot(x, z - 0.0) < r - 1.5:
            cube(m, V(x + c[0], 0.032, z + c[2] - VALVE[2]), (1.6 + 1.3 * ((i * 0.37) % 1), 0.006, 0.12 + 0.2 * ((i * 0.77) % 1)), "#c2e7f8", rot(0.5))
    for _ in range(70):  # glints
        x, z, l = rng.uniform(-13, 13), rng.uniform(-3, 8), rng.uniform(0.3, 1.3)
        if np.hypot(x - c[0] + VALVE[0], z - c[2] + VALVE[2]) < r - 0.6:
            cube(m, V(x + c[0] - VALVE[0], 0.036, z), (l, 0.006, 0.045), "#f3fbf0", rot(0.5))
    if r < 25:
        ring = [c + V(r * sin(x), 0.05, r * cos(x)) for x in a]
        _tube(m, ring, np.full(73, 0.09), 18, 0xF3FBF0, n=7)


def _bag(k, load=True):
    """Sack with its load. k: 0 empty, 1 full."""
    def draw(m):
        h, w = 0.35 + 1.15 * k, 0.62 + 0.28 * k
        cloth = 0xB98A54
        m.shape(V(0, 0, 0), [0.01, 0.75 * w, w, 1.02 * w, 0.88 * w, 0.62 * w, 0.66 * w, 0.58 * w, 0.5 * w],
                [0, 0, 0.16 * h, 0.42 * h, 0.76 * h, 0.97 * h, 1.12 * h, 1.12 * h, 0.95 * h], 18, cloth, n=41)
        m.shape(V(0, 0, 0), [0.64 * w, 0.69 * w, 0.64 * w], [0.94 * h, 0.98 * h, 1.02 * h], 18, 0x7A4E28, n=41)
        cube(m, V(0.0, 0.45 * h, 0.985 * w), (0.36, 0.3, 0.05), "#d23a2e", roll(0.1) @ tilt(-0.12))
        for i in range(int(12 * k) if load else 0):
            a, r = i * 2.4, 0.13 * np.sqrt(i) * w
            orb(m, V(r * cos(a), 1.13 * h + 0.16 - 0.35 * r, r * sin(a)), (0.2, 0.15, 0.2), ["#d98a3a", "#f0b35c"][i % 2], n=15)
    return draw


def _basket(m):
    m.shape(V(0, 0, 0), [0.01, 0.62, 0.78, 0.88, 0.92, 0.84, 0.7], [0, 0, 0.3, 0.62, 0.68, 0.68, 0.3], 18, 0xB9793A, n=41)
    for y, r in ((0.12, 0.70), (0.30, 0.79), (0.48, 0.85), (0.66, 0.91)):
        _tube(m, [V(r * cos(a), y, r * sin(a)) for a in np.linspace(0, 2 * pi, 41)], np.full(41, 0.045), 18, 0x8A5130, n=7)


def heap(m, o, n, seed=3):
    """n buns piled up in the basket."""
    rng = np.random.default_rng(seed)
    for i in range(n):
        k = i / 60
        r = 0.72 * np.sqrt((i * 0.618) % 1) * (1.05 - 0.75 * k)
        a = i * 2.4
        stamp(m, "bun", o + V(r * cos(a), 0.45 + 1.0 * k - 0.12 * r, r * sin(a)), rot(rng.uniform(0, 6)) @ tilt(rng.uniform(-0.4, 0.4)), 1.05)


def _rocket(m):
    m.shape(V(0, 0, 0), [0.01, 0.42, 0.62, 0.70, 0.62, 0.40, 0.18, 0.01], [-1.9, -1.9, -1.2, 0.0, 1.2, 2.0, 2.45, 2.65], 18, 0xF6EFE2, n=41)
    m.shape(V(0, 0, 0), [0.63, 0.41, 0.19, 0.01], [1.22, 2.02, 2.47, 2.68], 18, 0xD23A2E, n=41)
    m.shape(V(0, 0, 0), [0.01, 0.30, 0.46, 0.40, 0.01], [-1.9, -1.9, -2.3, -2.3, -2.0], 18, 0x3A3F55, n=33)
    for i in range(3):
        R = rot(i * 2 * pi / 3 + pi / 2)
        cube(m, R @ V(0, -1.45, 0.82), (0.1, 0.95, 0.75), "#d23a2e", R @ tilt(0.35))
    orb(m, V(0, 0.95, 0.6), (0.25, 0.25, 0.1), "#2f62c4")


def arrow(m, a, b, colour, u=1.0, r=0.1):
    """Fat 3-D arrow from a towards b, grown to the share u."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if u < 0.05:
        return
    d = (b - a) * u
    L = np.linalg.norm(d)
    h = min(0.55, 0.6 * L)
    R = align(d / L)
    m.shape(a, [0.01, r, r, 2.6 * r, 0.01], [0, 0, L - h, L - h, L], 18, colour, R=R, n=21)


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
    # Bus road.
    flat(m, BUS, 60, 61)
    cube(m, BUS + V(0, 0.01, 0.2), (120, 0.04, 7.2), "#565b70")
    # Shop wall for the falling sign.
    flat(m, WALL, 40, 41)
    cube(m, WALL + V(0, 5, -0.3), (18, 10, 0.3), "#6a3a28")
    for i in range(17):
        cube(m, WALL + V(-8 + i, 5, -0.2), (0.97, 10, 0.3), ["#8a4f35", "#955840", "#80472f"][i % 3])
    for x in (-3.1, 3.1):
        cube(m, WALL + V(x, 2.3, 0), (2.1, 2.6, 0.14), "#f6efe2")
        cube(m, WALL + V(x, 2.3, 0.05), (1.8, 2.3, 0.1), "#ffd873")
        cube(m, WALL + V(x, 2.3, 0.1), (0.1, 2.3, 0.08), "#f6efe2")
        cube(m, WALL + V(x, 2.3, 0.1), (1.8, 0.1, 0.08), "#f6efe2")
    cube(m, WALL + V(0, 1.7, 0), (1.9, 3.4, 0.14), "#2f8f83")
    for x in (-6, 5.5):
        bank(m, WALL + V(x, 0, 0.7), (1.6, 0.6, 0.9))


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
