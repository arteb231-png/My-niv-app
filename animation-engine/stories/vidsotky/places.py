"""Sets: the town by the river, the king's hall and, on the same spot 700 years later, a car park."""
from math import atan2, cos, pi, sin

import numpy as np

from engine.characters import _loft, _slab, _tube
from engine.core import V, align, ease, eye3, lathe, lerp, normals, roll, rot, tilt, unit, up
from people import ASPHALT, C, CLOTH, GLASS, GRASS, GROUND, LIGHT, PAINT, PLASTER, ROOF, SIGN, STEEL, STONE, STRAW, WATER, WOOD, shade
from phone import PW, part, quad

HALL, PARK = V(600, 0, 0), V(1200, 0, 0)
SPIRE = V(-9, 63.4, -31.5)          # the weather vane where the crow sits
SUN_STREET = unit(V(-0.38, 0, 1.0))  # the street that ends at the bridge and the setting sun
RIVER = lambda x: 112 + 10 * np.sin(x * 0.018)


def beam(m, a, b, w=0.22, d=None, k=WOOD, c="#4a3427"):
    a, b = np.asarray(a, float), np.asarray(b, float)
    m.box((a + b) / 2, (w, np.linalg.norm(b - a), d or w), k, C(c), align(b - a))


def flat(m, pts, k, c, uv=None):
    """A quad a b / d c given as a, b, c, d counter-clockwise seen from outside."""
    a, b, c_, d = (np.asarray(p, float) for p in pts)
    q = np.array([[a, b], [d, c_]])
    n = np.broadcast_to(unit(np.cross(b - a, d - a)), q.shape)
    m.add(q, k, C(c), n=n, uv=q if uv is None else np.asarray(uv, float), closed=False)


def tri(m, a, b, c_, k, c):
    flat(m, (a, b, c_, c_ + (np.asarray(a) - np.asarray(c_)) * 1e-4), k, c)


def gable(m, p, R, w, d, h, over, tile, wall, k=PLASTER, thick=0.22):
    """Pitched roof with the ridge along local z."""
    W, D = w / 2 + over, d / 2 + over
    drop = over * h / (w / 2)
    L = np.hypot(W, h + drop)
    for e in (-1, 1):
        a, b, c_, q = V(e * W, -drop, -e * -D), V(e * W, -drop, -e * D), V(0, h, -e * D), V(0, h, e * D)
        uv = np.array([[[e * D, 0, 0], [-e * D, 0, 0]], [[e * D, L, 0], [-e * D, L, 0]]])
        flat(m, [p + R @ x for x in (a, b, c_, q)], ROOF, tile, uv)
        flat(m, [p + R @ (x - V(0, thick, 0)) for x in (b, a, q, c_)], WOOD, "#33241c")
        for z in (-D, D):
            beam(m, p + R @ V(e * W, -drop - thick * 0.4, z), p + R @ V(0, h - thick * 0.3, z), 0.16, 0.30, c="#3d2b20")
    beam(m, p + R @ V(0, h + 0.05, -D), p + R @ V(0, h + 0.05, D), 0.26, c=shade(tile, 0.8))
    for z in (-1, 1):
        a, b, c_ = V(-w / 2 * z, 0, z * d / 2), V(w / 2 * z, 0, z * d / 2), V(0, h, z * d / 2)
        tri(m, *(p + R @ x for x in (a, b, c_)), k, wall)


def window(m, p, R, w=0.8, h=1.1, lit=None, frame="#3a281e", panes=True):
    flat(m, [p + R @ V(x * w / 2, y * h / 2, 0.03) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], LIGHT if lit else CLOTH, lit or "#20222e")
    for a, b in (((-1, -1), (1, -1)), ((-1, 1), (1, 1)), ((-1, -1), (-1, 1)), ((1, -1), (1, 1))):
        beam(m, p + R @ V(a[0] * w / 2, a[1] * h / 2, 0.06), p + R @ V(b[0] * w / 2, b[1] * h / 2, 0.06), 0.13, c=frame)
    if panes:
        beam(m, p + R @ V(0, -h / 2, 0.05), p + R @ V(0, h / 2, 0.05), 0.06, c=frame)
        beam(m, p + R @ V(-w / 2, 0.1 * h, 0.05), p + R @ V(w / 2, 0.1 * h, 0.05), 0.06, c=frame)


GLOWS = ("#f0a040", "#e08a34", None, None, "#ffbc5c", None)
WALLS = ("#b9a07c", "#a98a68", "#c2ae8c", "#9d7f66", "#b08f62", "#8f7a68")
TILES = ("#7c3f2f", "#6b3a33", "#8a4c33", "#5d4038", "#74492f")


def house(m, p, yaw, w=7.4, d=8.0, floors=2, seed=0, base="#8b8078", detail=1, roof=None):
    """Timber frame, gable to the street (local +z), each floor leaning a little further out."""
    rng = np.random.default_rng(seed)
    R, p = rot(yaw), np.asarray(p, float)
    wall, tile, wood = WALLS[seed % 6], TILES[(seed * 7 + 1) % 5], ("#46311f", "#3a2a22", "#533723")[seed % 3]
    at = lambda x, y, z: p + R @ V(x, y, z)
    g = 3.3
    m.box(at(0, g / 2, 0), (w, g, d), STONE if seed % 2 else PLASTER, C(base if seed % 2 else shade(wall, 0.82)), R)
    f = d / 2 + 0.02
    if detail:
        x = -w * 0.22 if seed % 2 else w * 0.20
        flat(m, [at(x - 0.75, 0, f + 0.03), at(x + 0.75, 0, f + 0.03), at(x + 0.75, 2.5, f + 0.03), at(x - 0.75, 2.5, f + 0.03)], WOOD, "#4b3322")
        for a, b in (((x - 0.8, 0), (x - 0.8, 2.6)), ((x + 0.8, 0), (x + 0.8, 2.6)), ((x - 0.95, 2.6), (x + 0.95, 2.6))):
            beam(m, at(*a, f + 0.04), at(*b, f + 0.04), 0.24, c=wood)
        window(m, at(-x * 1.15, 1.75, f), R, 1.5, 1.2, GLOWS[(seed + 2) % 6], wood)
    y, out = g, 0.0
    for j in range(floors):
        h, out = 2.85, out + (0.38 if detail else 0.3)
        W, D = w + 2 * out * 0.55, d + 2 * out
        m.box(at(0, y + h / 2, 0), (W, h, D), PLASTER, C(wall), R)
        z = D / 2 + 0.03
        for yy in (y + 0.10, y + h - 0.08):
            for zz in (z, -z):
                beam(m, at(-W / 2 - 0.05, yy, zz), at(W / 2 + 0.05, yy, zz), 0.27, 0.2, c=wood)
            for e in (-1, 1):
                beam(m, at(e * (W / 2 + 0.03), yy, -z), at(e * (W / 2 + 0.03), yy, z), 0.27, 0.2, c=wood)
        n = 5 if detail else 4
        for i in range(n):
            x = lerp(-W / 2 + 0.05, W / 2 - 0.05, i / (n - 1))
            beam(m, at(x, y, z), at(x, y + h, z), 0.23, 0.16, c=wood)
            if detail:
                for e in (-1, 1):
                    zz = lerp(-D / 2 + 0.1, D / 2 - 0.1, i / (n - 1))
                    beam(m, at(e * (W / 2 + 0.03), y, zz), at(e * (W / 2 + 0.03), y + h, zz), 0.23, 0.16, c=wood)
        s = W / (n - 1)
        for i in range(n - 1):
            x = -W / 2 + s * (i + 0.5)
            if (i + j + seed) % 2 == 0:
                window(m, at(x, y + 1.62, z - 0.01), R, s * 0.62, 1.25, GLOWS[(seed + 3 * i + j) % 6], wood, bool(detail))
            elif detail:
                e = 1 if (i + seed) % 3 else -1
                beam(m, at(x - e * s * 0.42, y + 0.2, z), at(x + e * s * 0.42, y + h - 0.2, z), 0.20, 0.12, c=wood)
        if detail:
            for i in range(5):
                x = lerp(-W / 2 + 0.3, W / 2 - 0.3, i / 4)
                beam(m, at(x, y - 0.12, D / 2 - 0.9), at(x, y - 0.12, D / 2 + 0.18), 0.24, c=shade(wood, 0.8))
        y += h
        w_, d_ = W, D
    h = roof or rng.uniform(4.6, 6.4)
    gable(m, at(0, y, 0), R, w_, d_, h, 0.55, tile, wall)
    z = d_ / 2 + 0.04
    if detail:
        beam(m, at(0, y, z), at(0, y + h * 0.92, z), 0.22, 0.14, c=wood)
        beam(m, at(-w_ * 0.27, y + h * 0.44, z), at(w_ * 0.27, y + h * 0.44, z), 0.22, 0.14, c=wood)
        for e in (-1, 1):
            beam(m, at(e * w_ * 0.36, y + 0.1, z), at(e * w_ * 0.05, y + h * 0.42, z), 0.18, 0.12, c=wood)
        window(m, at(0, y + h * 0.24, z), R, 0.9, 1.0, GLOWS[(seed + 5) % 6], wood)
    cx, cz = w_ * 0.24 * (1 if seed % 2 else -1), -d_ * 0.18
    m.box(at(cx, y + h * 0.80, cz), (0.95, h * 0.95, 0.95), STONE, C("#7d6a60"), R)
    m.box(at(cx, y + h * 1.29, cz), (1.15, 0.22, 1.15), STONE, C("#6a5850"), R)
    return y + h


def cone(m, p, r, h, k, c, n=8, turn=pi / 8):
    a = np.linspace(0, 2 * pi, n + 1) + turn
    q = np.stack([np.stack((g * r * np.sin(a), 0 * a + h * (1 - g), g * r * np.cos(a)), 1) for g in (1, 0.66, 0.33, 0.005)])
    f = np.repeat(q, 2, 1)[:, 1:-1]
    nn = np.stack([unit(np.cross(q[0, i + 1] - q[0, i], q[-1, i] - q[0, i])) for i in range(n)])
    m.add(f + p, k, C(c), n=np.broadcast_to(np.repeat(nn, 2, 0)[None], f.shape), uv=f, closed=False)


def arch(m, p, R, w, h, k, c, depth=0.0, trim=None, r=0.22):
    """Pointed opening: filled shape and a stone moulding."""
    s = np.linspace(0, 1, 9)
    side = np.array([(w / 2 * cos(a), h - w * 0.86 + w * 0.86 * sin(a) ** 0.85) for a in s * pi / 2])
    out = np.vstack(([(w / 2, 0)], side, side[::-1] * V(-1, 1)[:2], [(-w / 2, 0)]))
    q = np.stack((np.c_[out, np.full(len(out), depth)], np.c_[out[:, 0] * 0.0, out[:, 1] * 0.98, np.full(len(out), depth)]))
    m.add(q @ R.T + p, k, C(c), n=np.broadcast_to(R[:, 2], q.shape), uv=q, closed=False)
    if trim:
        _tube(m, [p + R @ V(x, y, depth + 0.02) for x, y in out], np.full(len(out), r), STONE, C(trim), n=9)


def cathedral(m):
    st, dk, lt = "#a3907c", "#7f6d60", "#b9a68e"
    z0, F = -27.0, eye3
    m.box((0, 12, z0 - 3), (12, 24, 6), STONE, C(st))
    for i, (w, h, d) in enumerate(((5.6, 8.4, 0.25), (4.6, 7.4, 0.45), (3.6, 6.5, 0.6))):
        arch(m, V(0, 0, z0 + 0.05), F, w, h, STONE if i < 2 else WOOD, shade(st, 0.72 - 0.1 * i) if i < 2 else "#3f2a1d", 0.05 + 0.02 * i, lt, 0.24)
    for i in range(5):
        m.box((0, 0.12 + 0.24 * i, z0 + 2.6 - 0.5 * i), (9 - 0.6 * i, 0.24, 5.2 - i), STONE, C("#8f8173"))
    a = np.linspace(0, 2 * pi, 41)
    c = V(0, 14.6, z0 + 0.12)
    q = np.stack([np.stack((r * np.sin(a), r * np.cos(a), 0 * a), 1) for r in (3.0, 0.02)])
    m.add(q[::-1] + c, LIGHT, C("#7a3c2e"), n=np.broadcast_to(V(0, 0, 1), q.shape), uv=q, closed=False)
    for r, t in ((3.1, 0.30), (1.15, 0.16)):
        _tube(m, np.stack((r * np.sin(a), r * np.cos(a), 0 * a + 0.1), 1)[::2] + c, np.full(21, t), STONE, C(lt), n=9)
    for i in range(12):
        b = i * pi / 6
        beam(m, c + V(1.1 * sin(b), 1.1 * cos(b), 0.08), c + V(2.95 * sin(b), 2.95 * cos(b), 0.08), 0.17, k=STONE, c=lt)
        m.ball(c + V(2.25 * sin(b + pi / 12), 2.25 * cos(b + pi / 12), 0.03), V(0.42, 0.42, 0.05), LIGHT, C(("#d98a34", "#c4502c", "#4f7fa0")[i % 3]), eye3, 13, 7)
    for i in range(9):
        arch(m, V(-4.4 + 1.1 * i, 18.9, z0 + 0.03), F, 0.8, 2.6, CLOTH, "#2b2430", 0.03, lt, 0.09)
    gable(m, V(0, 24, z0 - 3.0), F, 12, 6, 6.5, 0.4, "#5a5560", st, STONE)
    gable(m, V(0, 20, z0 - 22), F, 13, 34, 9, 0.5, "#4f4c58", st, STONE)
    m.box((0, 10, z0 - 22), (13, 20, 34), STONE, C(st))
    m.box((0, 5.5, z0 - 22), (22, 11, 34), STONE, C(dk))
    for i in range(6):
        for e in (-1, 1):
            z = z0 - 9 - 5.4 * i
            m.box((e * 11.6, 6.6, z), (1.6, 13.2, 1.3), STONE, C(st))
            cone(m, V(e * 11.6, 13.2, z), 1.0, 2.6, STONE, dk, 4, pi / 4)
            beam(m, (e * 11.6, 12.4, z), (e * 6.6, 17.6, z), 0.55, 0.8, STONE, st)
            arch(m, V(e * 11.05, 2.5, z - 2.7), rot(e * pi / 2), 1.8, 6.4, LIGHT, "#6d3a30", 0.02, lt, 0.16)
    for x, h in ((-9, 40), (9, 25)):
        t = V(x, 0, z0 - 4.5)
        m.box(t + V(0, h / 2, 0), (8.2, h, 8.2), STONE, C(st))
        for e in (-1, 1):
            for g in (-1, 1):
                for j, (w, y1) in enumerate(((1.9, h * 0.42), (1.45, h * 0.74), (1.05, h))):
                    m.box(t + V(e * 4.15, y1 / 2, g * 4.15), (w, y1, w), STONE, C(lt if j == 1 else st))
                if h > 30:
                    m.box(t + V(e * 4.15, h + 1.0, g * 4.15), (1.0, 2.0, 1.0), STONE, C(lt))
                    cone(m, t + V(e * 4.15, h + 2, g * 4.15), 0.85, 4.2, STONE, dk, 4, pi / 4)
        for j, y in enumerate((9, 18, 28) if h > 30 else (9, 17)):
            for k_, s in ((rot(0), 4.12), (rot(pi / 2), 4.12), (rot(-pi / 2), 4.12), (rot(pi), 4.12)):
                for e in (-1, 1):
                    arch(m, t + k_ @ V(e * 1.5, y, s), k_, 1.7, 6.6 if j < 2 else 8.6, CLOTH, "#29232e", 0.02, lt, 0.17)
            m.box(t + V(0, y - 1.0, 0), (8.9, 0.5, 8.9), STONE, C(lt))
        if h > 30:
            m.box(t + V(0, h + 0.2, 0), (9.2, 0.6, 9.2), STONE, C(lt))
            cone(m, t + V(0, h + 0.4, 0), 4.3, 21.4, ROOF, "#4d5566", 8)
            for i in range(8):
                b = pi / 8 + i * pi / 4
                for g in np.linspace(0.06, 0.93, 13):
                    m.ball(t + V(4.36 * (1 - g) * sin(b), h + 0.4 + 21.4 * g, 4.36 * (1 - g) * cos(b)), V(0.17, 0.24, 0.17) * (1.2 - 0.5 * g), STONE, C(lt), eye3, 7, 5)
        else:  # the tower that is still being built
            for i, (xx, zz, hh) in enumerate(((-3, 3, 1.6), (0, 3.2, 0.8), (3, 3, 2.4), (3.2, 0, 1.2), (-3.2, 0, 2.0), (3, -3, 0.9), (-3, -3, 1.4))):
                m.box(t + V(xx, h + hh / 2, zz), (2.0, hh, 1.6), STONE, C(lt if i % 2 else st))
            for e in (-1, 1):
                for g in (-1, 0, 1):
                    beam(m, t + V(g * 4.6, 0, 5.6 * e), t + V(g * 4.6, h + 5, 5.6 * e), 0.24)
                    beam(m, t + V(5.6 * e, 0, g * 4.6), t + V(5.6 * e, h + 5, g * 4.6), 0.24)
                for j in range(8):
                    y = 3.6 + j * 3.4
                    beam(m, t + V(-5.4, y, 5.6 * e), t + V(5.4, y, 5.6 * e), 0.2)
                    beam(m, t + V(5.6 * e, y, -5.4), t + V(5.6 * e, y, 5.4), 0.2)
                    m.box(t + V(0, y + 0.12, 5.0 * e), (10.8, 0.1, 1.1), WOOD, C("#6b4e35"))
                    if j < 7:
                        s = 1 if j % 2 else -1
                        beam(m, t + V(-4.6 * s, y, 5.7 * e), t + V(0, y + 3.4, 5.7 * e), 0.16)
            c = t + V(0, h + 2.2, 0)
            beam(m, c + V(0, -2, 0), c + V(0, 6.5, 0), 0.5)
            beam(m, c + V(-3.5, 4.6, 0.4), c + V(6.8, 8.6, 0.4), 0.42)
            beam(m, c + V(0, 1.5, 0.4), c + V(4.4, 7.4, 0.4), 0.24)
            beam(m, c + V(6.6, 8.4, 0.4), c + V(6.6, 1.0, 0.4), 0.06, k=CLOTH, c="#2a211c")
            m.box(c + V(6.6, 0.4, 0.4), (1.2, 0.9, 0.9), STONE, C(lt))
            _tube(m, [c + V(-1.6, 1.9 * sin(b), 1.9 * cos(b)) for b in np.linspace(0, 2 * pi, 17)], np.full(17, 0.14), WOOD, C("#5b412d"), n=7)
    # the weather vane: iron arcs that look like good reception
    s, gold = SPIRE, "#d8a63c"
    beam(m, s - V(0, 1.8, 0), s + V(0, 2.3, 0), 0.13, k=STEEL, c="#8a8f98")
    m.ball(s - V(0, 0.75, 0), 0.34, STEEL, C(gold), eye3, 19, 13)
    beam(m, s + V(-1.5, 0, 0), s + V(1.5, 0, 0), 0.10, k=STEEL, c="#8a8f98")
    tri(m, s + V(-1.95, 0, 0.0), s + V(-1.35, -0.24, 0), s + V(-1.35, 0.24, 0), STEEL, gold)
    tri(m, s + V(-1.95, 0, 0.0), s + V(-1.35, 0.24, 0), s + V(-1.35, -0.24, 0), STEEL, gold)
    m.ball(s + V(0, 1.15, 0), 0.17, STEEL, C(gold), eye3, 15, 11)
    for r in (0.55, 0.98, 1.42):
        b = np.linspace(-pi / 4, pi / 4, 15)
        _tube(m, np.stack((r * np.sin(b), 1.15 + r * np.cos(b), 0 * b), 1) + s, np.full(15, 0.105), STEEL, C(gold), n=9)


def crow(m, p, yaw, t, caw=0.0, flap=0.0, look_=0.0, s=1.0):
    """A hooded crow, a size larger than life."""
    R, bk, gr = rot(yaw), C("#191820"), C("#5c5a63")
    at = lambda *q: p + R @ (np.array(q, float) * s)
    m.ball(at(0, 0.42, -0.05), V(0.21, 0.23, 0.40) * s, CLOTH, gr, R @ tilt(-0.45), 23, 15)
    _loft(m, [(-0.16 * s, -0.02 * s, 0.05 * s, 0.07 * s), (-0.75 * s, -0.12 * s, -0.09 * s, 0.13 * s), (-0.84 * s, -0.14 * s, -0.12 * s, 0.10 * s)][::-1], CLOTH, bk, R @ tilt(-0.25), at(0, 0.36, -0.12), n=13)
    for e in (-1, 1):
        a = flap * (0.9 + 0.5 * sin(t * 21))
        W = R @ roll(-e * a * 1.2)
        m.ball(at(0.17 * e, 0.45, -0.12) + W @ V(0.34 * e * flap, 0, -0.10) * s, V(0.06 + 0.36 * flap, lerp(0.20, 0.04, flap), 0.42) * s, CLOTH, bk, W @ tilt(-0.5 * (1 - flap)), 19, 13)
        _tube(m, [at(0.09 * e, 0.24, 0.0), at(0.10 * e, 0.10, 0.03), at(0.10 * e, 0.0, 0.0)], np.array([0.035, 0.02, 0.02]) * s, CLOTH, bk, n=7)
        for g in (-0.5, 0, 0.5):
            _tube(m, [at(0.10 * e, 0.01, 0.0), at(0.10 * e + 0.07 * g, 0.0, 0.10)], np.array([0.016, 0.010]) * s, CLOTH, bk, n=5)
    H = R @ rot(look_) @ tilt(-0.35 * caw)
    h = at(0, 0.78, 0.17)
    _tube(m, [at(0, 0.52, 0.06), h], np.array([0.17, 0.14]) * s, CLOTH, bk, n=13)
    m.ball(h, V(0.150, 0.140, 0.175) * s, CLOTH, bk, H, 21, 15)
    for d, o in ((1, 0.62 * caw), (-1, -0.45 * caw)):
        B = H @ tilt(-o)
        q = [h + H @ V(0, 0.005 * d, 0.12) * s + B @ V(0, y, z) * s for y, z in ((0.012 * d, 0), (0.016 * d, 0.13), (-0.022, 0.29 if d > 0 else 0.24))]
        _tube(m, q, np.array([0.062, 0.046, 0.007]) * s, STEEL, C("#24232b"), n=11, flat=0.75)
    for e in (-1, 1):
        m.ball(h + H @ V(0.118 * e, 0.045, 0.085) * s, 0.034 * s, CLOTH, C("#e9e2cf"), H, 11, 9)
        m.ball(h + H @ V(0.133 * e, 0.047, 0.100) * s, 0.024 * s, CLOTH, C("#08070a"), H, 11, 9)


# ---------- the land ----------
def ground(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float)
    r = np.hypot(x, z)
    h = 34 * np.exp(-(((x + 132) / 40) ** 2) - ((z + 6) / 58) ** 2)
    h += np.clip((r - 210) / 120, 0, 1) ** 1.5 * (24 + 13 * np.sin(x * 0.021 + 1) * np.cos(z * 0.017) + 8 * np.sin(x * 0.05 + z * 0.03))
    h *= np.clip((r - 76) / 22, 0, 1) ** 1.2
    d = np.abs(z - RIVER(x))
    return np.where(z > 60, lerp(-6.0, h, np.clip((d - 9) / 15, 0, 1) ** 0.8), h)


def terrain(m):
    a = np.linspace(0, 2 * pi, 193)
    for r, k, c in ((np.r_[0.01, 4, 9, 14, 20, 28, 38, 50, 62, 78], GROUND, "#94826e"), (np.r_[np.linspace(78, 176, 40), np.geomspace(182, 430, 26)], GRASS, "#5f6b45")):
        x, z = r[:, None] * np.sin(a), r[:, None] * np.cos(a)
        p = np.stack((x, ground(x, z), z), 2)
        n = normals(p)
        m.add(p, k, C(c), n=np.where(n[..., 1:2] < 0, -n, n))
    q = np.array([[(x, -1.7, z) for x in np.linspace(-430, 430, 20)] for z in np.linspace(180, 62, 12)])
    m.add(q, WATER, C("#4a5a5c"), n=np.broadcast_to(up, q.shape), closed=False)
    rng = np.random.default_rng(5)
    for _ in range(150):
        b, r = rng.uniform(0, 2 * pi), rng.uniform(92, 300)
        x, z = r * sin(b), r * cos(b)
        if abs(z - RIVER(x)) < 26 or (x < -86 and abs(z + 6) < 40):
            continue
        s, y = rng.uniform(2.2, 4.6), float(ground(x, z))
        beam(m, (x, y - 0.5, z), (x, y + s * 1.3, z), 0.5, c="#33261f")
        for i in range(3):
            m.ball((x + rng.uniform(-0.6, 0.6) * s, y + s * rng.uniform(1.3, 2.1), z + rng.uniform(-0.6, 0.6) * s), s * rng.uniform(0.55, 0.85), GRASS, C(("#3f4c33", "#4d5636", "#37432f")[i]), eye3, 11, 8)


def bridge(m):
    d = SUN_STREET
    s = np.cross(up, d)
    c = d * (RIVER(-42) / d[2])
    R = np.column_stack((s, up, d))
    for i in range(-3, 4):
        m.box(c + d * i * 8 + V(0, -1.6, 0), (6.6, 6.5, 2.0), STONE, C("#8d7f72"), R)
        cone(m, c + d * i * 8 + s * 3.9 + V(0, -4.6, 0), 1.4, 6, STONE, "#7f7268", 4, 0)
    for e in (-1, 1):
        a = np.linspace(-1, 1, 57)
        top = 2.6 - 0.9 * np.abs(a) ** 2
        bot = 0.9 * np.sqrt(np.clip(np.abs(np.sin(a * 28 / 8 * pi)), 0, 1)) - 0.2
        q = np.stack([c + d * (x * 28) + s * (3.2 * e) + up * y for y_ in (np.minimum(bot, 1.6), top + 0.9) for x, y in zip(a, y_)]).reshape(2, 57, 3)
        m.add(q if e < 0 else q[::-1], STONE, C("#94867a"), n=np.broadcast_to(s * e, q.shape), closed=False)
        m.add((q if e > 0 else q[::-1]) - s * e * 0.5, STONE, C("#94867a"), n=np.broadcast_to(-s * e, q.shape), closed=False)
    q = np.array([[c + d * (x * 34) + s * e * 3.2 + up * (2.6 - 0.9 * x * x if abs(x) <= 1 else 1.7) for e in (1, -1)] for x in np.linspace(-1.1, 1.1, 24)])
    m.add(q, GROUND, C("#8f7f6d"), n=np.broadcast_to(up, q.shape), closed=False)


def walls(m):
    for i in range(40):
        a, b = i * pi / 20, (i + 1) * pi / 20
        mid = (a + b) / 2
        gate = any(abs((mid - g + pi) % (2 * pi) - pi) < 0.09 for g in (atan2(SUN_STREET[0], SUN_STREET[2]), -pi / 2))
        p, q = 79 * V(sin(a), 0, cos(a)), 79 * V(sin(b), 0, cos(b))
        R = rot(mid)
        if not gate:
            m.box((p + q) / 2 + V(0, 3.3, 0), (np.linalg.norm(q - p) + 0.3, 6.6, 1.5), STONE, C("#8c7d70"), R)
            for j in range(5):
                m.box(lerp(p, q, (j + 0.5) / 5) + V(0, 7.1, 0), (1.3, 1.1, 1.5), STONE, C("#8c7d70"), R)
        if i % 4 == 0 or gate:
            m.shape(p, np.array([2.5, 2.5, 2.9, 2.9, 2.9]), np.array([0, 9.0, 9.2, 10.6, 10.6]), STONE, C("#96877a"), n=17)
            cone(m, p + V(0, 10.6, 0), 3.4, 5.0, ROOF, "#6b3f35", 12)


def castle(m):
    o = V(118, 0, -96)
    o[1] = float(ground(o[0], o[2]))
    c = "#7e7470"
    m.ball(o - V(0, 6, 0), V(40, 26, 32), STONE, C("#6c625c"), eye3, 33, 15)
    b = o + V(0, 17, 0)
    m.box(b + V(0, 7, 0), (30, 14, 20), STONE, C(c), rot(0.4))
    for x, z, r, h in ((-15, 9, 4.4, 26), (15, 9, 4.0, 22), (15, -9, 4.4, 28), (-15, -9, 4, 22), (0, 0, 5.4, 36)):
        p = b + rot(0.4) @ V(x, 0, z)
        m.shape(p, np.array([r, r, r * 1.14, r * 1.14]), np.array([0, h, h + 0.6, h + 3]), STONE, C(c), n=17)
        cone(m, p + V(0, h + 3, 0), r * 1.35, 9, ROOF, "#5a3b3a", 12)
        for a in (2.4, 3.4, 4.4):
            for y in (0.45, 0.72):
                flat(m, [p + rot(a) @ V(x_, h * y + y_, r + 0.06) for x_, y_ in ((-0.4, 0), (0.4, 0), (0.4, 1.5), (-0.4, 1.5))], LIGHT, "#f0a848")


PYRE = 0.95  # height of the platform


def pyre(m, stake=True):
    rng = np.random.default_rng(11)
    for i in range(13):
        z = -2.1 + 0.35 * i
        w = 2.35 * np.sqrt(max(0.05, 1 - (z / 2.5) ** 2))
        beam(m, (-w - 0.25, PYRE - 0.06, z), (w + 0.25, PYRE - 0.06, z), 0.33, 0.12, c=("#7a5a3e", "#6d4f37", "#835f40")[i % 3])
    for i in range(12):
        a = i * pi / 6
        beam(m, (2.0 * sin(a), 0, 2.0 * cos(a)), (2.0 * sin(a), PYRE - 0.1, 2.0 * cos(a)), 0.26)
    for i in range(130):  # firewood round the edge
        a = rng.uniform(0, 2 * pi)
        if abs((a - 0.0 + pi) % (2 * pi) - pi) < 0.26:
            continue
        r, y = rng.uniform(2.35, 3.15), rng.uniform(0.08, 0.72)
        y *= 1 - 0.75 * (r - 2.35) / 0.8
        t, l = a + rng.uniform(-0.7, 0.7), rng.uniform(0.5, 0.95)
        p, d = V(r * sin(a), y, r * cos(a)), V(cos(t), rng.uniform(-0.22, 0.22), -sin(t))
        q = [p - d * l, p + V(*rng.uniform(-0.04, 0.04, 3)), p + d * l]
        s = rng.uniform(0.035, 0.085)
        _tube(m, q, [s, s * 1.05, s * 0.8], WOOD, C(("#7b5b41", "#5b4331", "#8a6a4a", "#6a4a34")[i % 4]), n=7)
        if i % 3 == 0:
            for e in (-1, 1):
                m.ball(p + d * l * e, V(s, s, s) * 0.92, WOOD, C("#c49a6a"), eye3, 7, 5)
    for i in range(26):  # straw
        a = rng.uniform(0, 2 * pi)
        if abs((a + pi) % (2 * pi) - pi) < 0.30:
            continue
        r = rng.uniform(2.3, 3.2)
        m.ball((r * sin(a), rng.uniform(0.05, 0.42), r * cos(a)), V(rng.uniform(0.25, 0.5), rng.uniform(0.10, 0.22), rng.uniform(0.25, 0.45)), STRAW, C("#b8924e"), rot(a) @ tilt(rng.uniform(-0.4, 0.4)), 11, 7)
    for i in range(3):
        beam(m, (-0.85, 0.16 + 0.27 * i, 3.55 - 0.42 * i), (0.85, 0.16 + 0.27 * i, 3.55 - 0.42 * i), 0.10, 0.46, c="#6d4f37")
        for e in (-1, 1):
            beam(m, (0.7 * e, 0, 3.55 - 0.42 * i), (0.7 * e, 0.16 + 0.27 * i, 3.55 - 0.42 * i), 0.14)
    if stake:
        the_stake(m)


def the_stake(m, p=V(0, PYRE, -0.34), R=eye3, top=4.3, bottom=0.0):
    rows = [(0.02, bottom), (0.165, bottom), (0.175, bottom + 0.6), (0.155, top * 0.6), (0.165, top - 0.4), (0.10, top - 0.02), (0.02, top)]
    a = np.linspace(0, 2 * pi, 15)
    q = np.stack([np.stack((r * np.sin(a) * (1 + 0.07 * np.sin(a * 3 + y)), 0 * a + y, r * np.cos(a)), 1) for r, y in rows])
    m.add(q @ R.T + p, WOOD, C("#5d4330"), uv=q)


def tribune(m, p=V(5.6, 0, 13.4), yaw=pi + 0.32):
    R = rot(yaw)
    at = lambda *q: p + R @ V(*q)
    m.box(at(0, 1.35, 0), (6.4, 2.7, 4.2), WOOD, C("#6a4c35"), R)
    for i in range(9):
        beam(m, at(-3.2 + 0.8 * i, 0, 2.14), at(-3.2 + 0.8 * i, 2.7, 2.14), 0.12, c="#4a3426")
    for x in (-3.0, 3.0):
        for z in (-1.9, 1.9):
            beam(m, at(x, 2.7, z), at(x, 8.0, z), 0.2, c="#8a2a2c")
            m.ball(at(x, 8.1, z), 0.2, STEEL, C("#d2a544"), eye3, 11, 9)
    for i in range(12):  # striped canopy with a scalloped edge
        x0, x1 = -3.3 + 0.55 * i, -3.3 + 0.55 * (i + 1)
        c = "#8c2027" if i % 2 else "#d3b98a"
        flat(m, [at(x0, 7.9, 2.2), at(x1, 7.9, 2.2), at(x1, 8.9, -2.2), at(x0, 8.9, -2.2)], CLOTH, c)
        flat(m, [at(x0, 8.9, -2.2), at(x1, 8.9, -2.2), at(x1, 7.86, 2.2), at(x0, 7.86, 2.2)], CLOTH, shade(c, 0.6))
        flat(m, [at(x0, 7.35, 2.22), at(x1, 7.35, 2.22), at(x1, 7.9, 2.2), at(x0, 7.9, 2.2)], CLOTH, c)
        m.ball(at((x0 + x1) / 2, 7.35, 2.22), V(0.27, 0.26, 0.03), CLOTH, C(c), R, 13, 9)
    beam(m, at(-3.2, 3.75, 2.1), at(3.2, 3.75, 2.1), 0.16, c="#8a2a2c")
    for x in np.linspace(-3.1, 3.1, 7):
        beam(m, at(x, 2.7, 2.1), at(x, 3.7, 2.1), 0.12, c="#8a2a2c")
    a = np.linspace(-1, 1, 21)
    for j, dz in ((0, 2.24),):
        q = np.array([[at(x * 2.7, y - (0.55 * (1 - x * x) if y < 3 else 0), dz + 0.03 * sin(x * 19)) for x in a] for y in (2.55, 3.7)])
        m.add(q, CLOTH, C("#7d1f26"), closed=False)
    return p, yaw


def stand(m, p, h=2.6):
    """An iron fire basket on a pole."""
    beam(m, p, p + V(0, h, 0), 0.10, k=STEEL, c="#3b3a40")
    for i in range(3):
        a = i * 2 * pi / 3
        beam(m, p + V(0.5 * sin(a), 0, 0.5 * cos(a)), p + V(0, 0.9, 0), 0.07, k=STEEL, c="#3b3a40")
    for i in range(8):
        a = i * pi / 4
        _tube(m, [p + V(0.08 * sin(a), h, 0.08 * cos(a)), p + V(0.26 * sin(a), h + 0.2, 0.26 * cos(a)), p + V(0.30 * sin(a), h + 0.5, 0.30 * cos(a))], [0.022] * 3, STEEL, C("#3b3a40"), n=5)
    m.ball(p + V(0, h + 0.18, 0), V(0.22, 0.14, 0.22), LIGHT, C("#ff7a1e"), eye3, 11, 7)


BASKETS = [V(-4.6, 0, 4.4), V(4.4, 0, 3.6), V(-5.0, 0, -4.6), V(5.2, 0, -5.0)]


def town(m):
    terrain(m)
    cathedral(m)
    castle(m)
    bridge(m)
    walls(m)
    pyre(m, stake=False)
    tribune(m)
    for p in BASKETS:
        stand(m, p)
    s0 = np.degrees(atan2(SUN_STREET[0], SUN_STREET[2]))
    taken = []
    for i, f in enumerate((-66, -45, 2, 23, 44, 65, 104, 126, -114, -136)):
        a = np.radians(f)
        p = 23.2 * V(sin(a), 0, cos(a))
        house(m, p, a + pi, w=7.6, d=8.4, floors=2 + (i % 4 == 1), seed=i + 3)
        taken.append((p, 6))
    side = np.cross(up, SUN_STREET)
    for i in range(6):  # the street to the bridge
        for e in (-1, 1):
            p = SUN_STREET * (32 + 7.9 * i) + side * e * 9.2
            house(m, p, atan2(-side[0] * e, -side[2] * e), w=7.4, d=8.2, floors=2, seed=20 + 2 * i + (e > 0), detail=0 if i > 1 else 1)
            taken.append((p, 6))
    for i in range(6):  # the street to the hill
        for e in (-1, 1):
            p = V(-33 - 7.7 * i, 0, 9.0 * e)
            house(m, p, pi if e > 0 else 0, w=7.3, d=8.0, floors=2 if (i + e) % 3 else 1, seed=40 + 2 * i + (e > 0), detail=1 if i < 4 else 0)
            taken.append((p, 6))
    rng = np.random.default_rng(8)
    n = 0
    for _ in range(2600):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(31, 74)
        p = V(r * sin(a), 0, r * cos(a))
        if abs(p[0]) < 17 and p[2] < -18:
            continue
        along = p @ SUN_STREET
        if (along > 0 and abs(p @ side) < 10) or (p[0] < 0 and abs(p[2]) < 9.5) or any(np.hypot(*(p - q)[[0, 2]]) < s + 2.6 for q, s in taken):
            continue
        taken.append((p, 6))
        house(m, p, a + pi + rng.uniform(-0.5, 0.5), w=rng.uniform(6, 7.6), d=rng.uniform(6.6, 8.6), floors=int(rng.integers(1, 3)), seed=int(rng.integers(100, 999)), detail=0)
        n += 1
    for i, (x, z) in enumerate(((-6.2, -8.4), (7.4, -9.6), (9.8, 5.2), (-12.8, 8.0), (13.2, -3.0))):  # barrels and carts
        for j in range(3):
            q = V(x + 0.9 * j, 0, z + 0.35 * (j % 2))
            m.shape(q, np.array([0.02, 0.34, 0.42, 0.42, 0.34, 0.02]), np.array([0, 0.0, 0.35, 0.75, 1.1, 1.08]), WOOD, C("#6f5038"), n=15)
            for y in (0.22, 0.88):
                m.shape(q, np.array([0.39, 0.415, 0.415, 0.39]), np.array([y - 0.05, y - 0.04, y + 0.04, y + 0.05]), STEEL, C("#4b4a50"), n=15)
    return n


# ---------- the hall, yesterday ----------
def banner(m, p, R, w=1.9, h=4.6):
    x = np.linspace(-0.5, 0.5, 9)
    x0, y0, x1, y1, pg = part("banner")
    rows, uv = [], []
    for y in np.linspace(0, 1, 7):
        rows.append([p + R @ V(a * w, -h * (1 - y), 0.10 * sin(a * 9 + 3 * y) * (1 - y) + 0.12) for a in x])
        uv.append([(lerp(x0, x1, a + 0.5), lerp(y0, y1, y), pg) for a in x])
    m.add(np.array(rows), SIGN, 0, uv=np.array(uv), closed=False)
    beam(m, p + R @ V(-w * 0.58, 0.04, 0.12), p + R @ V(w * 0.58, 0.04, 0.12), 0.10, k=STEEL, c="#b98d3a")


def throne(m, p, yaw=0.0):
    R = rot(yaw)
    at = lambda *q: p + R @ V(*q)
    w, g = "#5b3322", "#c89a3a"
    m.box(at(0, 0.62, 0), (1.75, 0.22, 1.35), WOOD, C(w), R)
    m.box(at(0, 0.76, 0.02), (1.50, 0.16, 1.20), CLOTH, C("#7d1f26"), R)
    m.box(at(0, 2.15, -0.62), (1.75, 3.1, 0.20), WOOD, C(w), R)
    m.box(at(0, 2.10, -0.50), (1.36, 2.4, 0.10), CLOTH, C("#7d1f26"), R)
    for e in (-1, 1):
        for z in (-0.62, 0.60):
            m.box(at(0.80 * e, 0.62 if z > 0 else 1.9, z), (0.20, 1.24 if z > 0 else 3.8, 0.20), WOOD, C(shade(w, 0.85)), R)
        m.box(at(0.80 * e, 1.30, 0.0), (0.26, 0.16, 1.40), WOOD, C(w), R)
        m.ball(at(0.80 * e, 1.34, 0.72), 0.17, STEEL, C(g), R, 15, 11)
        m.ball(at(0.80 * e, 3.92, -0.62), 0.17, STEEL, C(g), R, 15, 11)
        m.box(at(0.80 * e, 0.30, 0), (0.16, 0.6, 1.2), WOOD, C(shade(w, 0.7)), R)
    cone(m, at(0, 3.70, -0.62), 0.95, 0.95, WOOD, w, 4, pi / 4 + yaw)
    m.ball(at(0, 4.62, -0.62), 0.16, STEEL, C(g), R, 15, 11)


CHESS_AT = HALL + V(1.35, 0, -1.2)  # the little table where the knight loses
THRONE_AT = HALL + V(0, 0.75, -11.0)


def candles(m, p, n=3):
    beam(m, p, p + V(0, 0.55, 0), 0.07, k=STEEL, c="#b98d3a")
    m.shape(p, np.array([0.02, 0.24, 0.22, 0.05]), np.array([0, 0, 0.05, 0.10]), STEEL, C("#b98d3a"), n=13)
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.26
        _tube(m, [p + V(0, 0.42, 0), p + V(x * 0.7, 0.44, 0), p + V(x, 0.60, 0)], [0.025] * 3, STEEL, C("#b98d3a"), n=7)
        m.shape(p + V(x, 0.60, 0), np.array([0.045, 0.045, 0.02]), np.array([0, 0.26, 0.27]), CLOTH, C("#ece0c4"), n=9)


def hall(m):
    o, st, dk = HALL, "#9a8a78", "#7c6d60"
    q = np.array([[o + V(x, 0, z) for x in np.linspace(-9, 9, 10)] for z in np.linspace(18, -15, 18)])
    m.add(q, STONE, C("#8b7c6c"), n=np.broadcast_to(up, q.shape), closed=False)
    for e in (-1, 1):
        R = rot(-e * pi / 2)
        a, b = o + V(9 * e, 0, 18 * e), o + V(9 * e, 0, 0)
        def slab_(y0, y1, z0, z1):
            pts = [o + V(9 * e, y0, z1 if e < 0 else z0), o + V(9 * e, y0, z0 if e < 0 else z1), o + V(9 * e, y1, z0 if e < 0 else z1), o + V(9 * e, y1, z1 if e < 0 else z0)]
            flat(m, pts if e < 0 else pts, STONE, st)
            flat(m, [x + V(0.8 * e, 0, 0) for x in pts[::-1]], STONE, st)

        if e > 0:
            slab_(0, 14, -15, 18)
        else:  # the sun comes in through five tall windows
            slab_(0, 4.4, -15, 18)
            slab_(10.4, 14, -15, 18)
            edge = [-15] + [z for i in range(5) for z in (-12.45 + 6.2 * i, -10.55 + 6.2 * i)] + [18]
            for z0, z1 in zip(edge[::2], edge[1::2]):
                slab_(4.4, 10.4, z0, z1)
        for i in range(5):
            z = -11.5 + 6.2 * i
            arch(m, o + V(8.93 * e, 4.4, z), R, 1.9, 6.2, LIGHT if e < 0 else CLOTH, "#dfe6ee" if e < 0 else "#3b3440", 0.02, "#b3a28c", 0.20)
            for x in (-0.32, 0.32):
                beam(m, o + V(8.86 * e, 4.4, z + x), o + V(8.86 * e, 9.6, z + x), 0.08, k=STONE, c="#5b4f48")
            if i < 4:
                m.shape(o + V(8.6 * e, 0, z + 3.1), np.array([0.62, 0.62, 0.46, 0.46, 0.70, 0.70]), np.array([0, 0.5, 0.7, 8.4, 9.0, 9.6]), STONE, C("#ab9a86"), n=17)
                _tube(m, [o + V(8.6 * e, 9.4, z + 3.1), o + V(6.6 * e, 11.8, z + 3.1), o + V(0, 13.4, z + 3.1)], [0.34, 0.30, 0.28], WOOD, C("#4a3325"), n=9)
                banner(m, o + V(8.0 * e, 8.6, z + 3.1), R, 1.9, 4.4)
    for z, f in ((-15, 1), (18, -1)):
        flat(m, [o + V(-9 * f, 0, z), o + V(9 * f, 0, z), o + V(9 * f, 14, z), o + V(-9 * f, 14, z)], STONE, dk)
    for i in range(12):
        beam(m, o + V(-9, 13.7, -14 + 2.8 * i), o + V(9, 13.7, -14 + 2.8 * i), 0.4, c="#3d2b20")
    flat(m, [o + V(-9, 14, -15), o + V(9, 14, -15), o + V(9, 14, 18), o + V(-9, 14, 18)], WOOD, "#33251d")
    m.box(o + V(0, 14.6, 1.5), (21, 0.6, 35), WOOD, C("#33251d"))
    for i in range(3):
        m.box(o + V(0, 0.125 + 0.25 * i, -11.4 - 0.35 * i), (9 - 1.2 * i, 0.25, 6.4 - 1.4 * i), STONE, C("#a08f7c"))
    q = np.array([[o + V(x, 0.02 + (0.75 if z < -9.6 else 0.25 * max(0, np.ceil((-8.2 - z) / 0.7))), z) for x in (-1.3, 1.3)] for z in np.linspace(17, -10, 28)])
    m.add(q, CLOTH, C("#7a1e27"), n=np.broadcast_to(up, q.shape), closed=False)
    throne(m, THRONE_AT, 0)
    for x in (-3.4, 3.4):
        banner(m, o + V(x, 11.0, -14.7), eye3, 2.6, 6.4)
    for e in (-1, 1):  # long tables with what is left of the feast
        for z0 in (3.0, 11.0):
            c = o + V(5.0 * e, 0, z0)
            m.box(c + V(0, 1.52, 0), (1.9, 0.14, 7.0), WOOD, C("#6b4a32"))
            m.box(c + V(0, 1.61, 0), (0.9, 0.04, 6.6), CLOTH, C("#cbbd9f"))
            for zz in (-2.8, 0, 2.8):
                m.box(c + V(0, 0.75, zz), (1.3, 1.5, 0.2), WOOD, C("#4c3324"))
            rng = np.random.default_rng(int(z0) + e)
            for i in range(9):
                q = c + V(rng.uniform(-0.6, 0.6), 1.6, -3.0 + 0.75 * i)
                kind = i % 3
                if kind == 0:
                    m.shape(q, np.array([0.02, 0.13, 0.05, 0.05, 0.13, 0.15]), np.array([0, 0.02, 0.08, 0.2, 0.28, 0.42]), STEEL, C("#c19a48"), n=13)
                elif kind == 1:
                    m.ball(q + V(0, 0.12, 0), V(0.27, 0.16, 0.20), STRAW, C("#b37a3c"), rot(i), 13, 9)
                else:
                    m.shape(q, np.array([0.02, 0.3, 0.36, 0.34]), np.array([0.01, 0.01, 0.07, 0.07]), STEEL, C("#a7aab0"), n=17)
                    m.ball(q + V(0, 0.17, 0), V(0.18, 0.13, 0.26), CLOTH, C("#8b4a2a"), rot(i * 2), 13, 9)
            candles(m, c + V(0, 1.6, 1.4))
    t = CHESS_AT  # the chess table
    m.box(t + V(0, 1.42, 0), (1.9, 0.12, 1.9), WOOD, C("#5a3a26"))
    for x in (-0.75, 0.75):
        for z in (-0.75, 0.75):
            beam(m, t + V(x, 0, z), t + V(x, 1.4, z), 0.16)
    for i in range(8):
        for j in range(8):
            m.box(t + V((i - 3.5) * 0.2, 1.50, (j - 3.5) * 0.2), (0.2, 0.05, 0.2), CLOTH, C("#e0d0ae" if (i + j) % 2 else "#5a3a2a"))
    f = o + V(8.75, 0, -5.3)  # fireplace
    m.box(f + V(0, 1.9, 0), (0.9, 3.8, 4.4), STONE, C("#8a7b6c"))
    m.box(f + V(-0.42, 1.3, 0), (0.3, 2.3, 2.9), CLOTH, C("#1a1214"))
    m.box(f + V(-0.2, 4.1, 0), (1.5, 0.5, 5.0), STONE, C("#a39280"))


def piece(m, p, kind, c, s=1.0):
    """Chessmen: P pawn, R rook, B bishop, Q queen, K king."""
    h = dict(P=0.20, R=0.24, B=0.30, Q=0.36, K=0.40)[kind] * s
    r = 0.068 * s
    m.shape(p, np.array([0.01, r, r, r * 0.62, r * 0.42, r * 0.40, r * 0.8, r * 0.78, 0.01]), np.array([0, 0, 0.025, 0.05, 0.09, h / s * 0.72, h / s * 0.76, h / s * 0.80, h / s * 0.80]) * s, CLOTH, C(c), n=13)
    if kind == "R":
        m.shape(p + V(0, h * 0.78, 0), np.array([0.01, r * 0.75, r * 0.75, 0.01]), np.array([0, 0, h * 0.24, h * 0.24]), CLOTH, C(c), n=9)
    elif kind in "QK":
        m.shape(p + V(0, h * 0.8, 0), np.array([r * 0.4, r * 0.85, r * 0.5, 0.01]), np.array([0, h * 0.13, h * 0.12, h * 0.18]), CLOTH, C(c), n=13)
        m.ball(p + V(0, h * 1.03, 0), r * 0.3, CLOTH, C(c), eye3, 9, 7)
        if kind == "K":
            m.box(p + V(0, h * 1.12, 0), (0.02 * s, 0.09 * s, 0.02 * s), CLOTH, C(c))
            m.box(p + V(0, h * 1.13, 0), (0.06 * s, 0.02 * s, 0.02 * s), CLOTH, C(c))
    else:
        m.ball(p + V(0, h * 0.88, 0), V(r * 0.62, r * (0.95 if kind == "B" else 0.62), r * 0.62), CLOTH, C(c), eye3, 11, 9)


# ---------- the same place, 700 years later ----------
def car(m, p, yaw, colour, plate="plate1", kind=0):
    R = rot(yaw)
    L, W = 7.6, 3.15
    prof = np.array([(-3.80, 0.62, 1.10), (-3.72, 0.46, 1.62), (-3.35, 0.42, 1.70), (-2.7, 0.42, 1.74), (-1.0, 0.42, 1.72), (1.2, 0.42, 1.68), (2.4, 0.42, 1.52), (3.35, 0.42, 1.30), (3.72, 0.46, 1.06), (3.82, 0.58, 0.86)])
    a = np.linspace(0, 2 * pi, 33)
    sx, sy = (np.sign(f(a)) * np.abs(f(a)) ** e for f, e in ((np.cos, 0.42), (np.sin, 0.55)))
    q = np.array([np.stack((sx * W / 2 * (0.90 if i in (0, 9) else 1.0), (lo + hi) / 2 + sy * (hi - lo) / 2, 0 * a + z), 1) for i, (z, lo, hi) in enumerate(prof)])
    m.add(q @ R.T + p, PAINT, C(colour), uv=q)
    top = 2.62 if kind == 0 else 3.0
    b0 = -2.9 if kind == 0 else -3.45
    cab = np.array([(1.62, 1.0, -2.95 + 0.0, 1.90), (2.0, 0.965, -2.6, 1.35), (2.4, 0.90, -2.15, 0.72), (top - 0.03, 0.80, -1.8, 0.30), (top, 0.6, -1.4, -0.05), (top + 0.01, 0.02, -0.8, -0.7)])
    if kind:
        cab[:, 2] = [-3.7, -3.55, -3.35, -3.1, -2.7, -0.9]
    g = np.array([np.stack((sx * W / 2 * 0.97 * w, 0 * a + y, (z0 + z1) / 2 + np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.45 * (z1 - z0) / 2), 1) for y, w, z0, z1 in cab])
    m.add(g @ R.T + p, GLASS, C("#1b232c"), uv=g)
    roof = g[3:] + V(0, 0.02, 0)
    m.add(roof @ R.T + p, PAINT, C(colour), uv=roof)
    cx, cz = 0.7071 ** 0.42, 0.7071 ** 0.45  # the corners of the glass
    for e in (-1, 1):  # pillars
        for f, w_ in ((1, cx), (-1, cx), (0, 0.985)):
            _tube(m, [p + R @ V(e * W / 2 * 0.97 * w * w_, y, (z0 + z1) / 2 + f * cz * (z1 - z0) / 2) for y, w, z0, z1 in cab[:5]], [0.055, 0.060, 0.055, 0.050, 0.03], PAINT, C(colour), n=7)
        m.rod(p + R @ V(e * (W / 2 - 0.10), 1.60, 1.36), p + R @ V(e * (W / 2 + 0.14), 1.72, 1.32), 0.035, PAINT, C(colour), 7)
        for z in (-2.35, 2.35):
            c = p + R @ V(e * (W / 2 - 0.13), 0.60, z)
            A = R @ roll(-e * pi / 2)
            m.shape(c, np.array([0.01, 0.56, 0.60, 0.60, 0.40, 0.38, 0.01]), np.array([-0.2, -0.2, -0.12, 0.12, 0.17, 0.13, 0.12]), CLOTH, C("#17171b"), A, 25)
            m.shape(c, np.array([0.37, 0.36, 0.01]), np.array([0.14, 0.155, 0.16]), STEEL, C("#a7adb5"), A, 17)
        m.ball(p + R @ V(e * 1.12, 1.02, 3.62), V(0.33, 0.16, 0.16), LIGHT, C("#e8ecef"), R, 13, 9)
        m.ball(p + R @ V(e * 1.22, 1.32, -3.68), V(0.26, 0.17, 0.12), LIGHT, C("#c02a22"), R, 13, 9)
        m.ball(p + R @ V(e * (W / 2 + 0.16), 1.72, 1.30), V(0.17, 0.13, 0.10), PAINT, C(colour), R, 11, 9)
    for z, s in ((3.80, 1), (-3.80, -1)):
        A = R if s > 0 else R @ rot(pi)
        quad(m, p + R @ V(0, 0, z), A, -0.62, 0.66, 0.62, 0.92, 0.04, SIGN, 0, part(plate))


CARS = [(-3, -1, "#8f2f2a", 0), (-2, -1, "#c9ccd0", 1), (-1, -1, "#3a5878", 0), (1, -1, "#d8d5ca", 0), (2, -1, "#50604c", 1), (3, -1, "#2f3238", 0), (4, -1, "#a8763a", 0), (-3, 1, "#c4c7cb", 0), (-1, 1, "#7c2830", 1), (1, 1, "#e0dfd8", 0), (3, 1, "#3d4a5c", 0)]
BAY = 4.9


def park(m):
    o = PARK
    q = np.array([[o + V(x, 0, z) for x in np.linspace(-90, 90, 25)] for z in np.linspace(70, -60, 19)])
    m.add(q, ASPHALT, C("#5b5d61"), n=np.broadcast_to(up, q.shape), closed=False)
    for i, (x, z, c, k) in enumerate(CARS):
        car(m, o + V(x * BAY, 0, z * 7.1), 0 if z < 0 else pi, c, "plate1" if i % 2 else "plate2", k)
    s = o + V(0, 0, -34)  # the shop
    m.box(s + V(0, 4.5, -8), (74, 9, 16), CLOTH, C("#c9cac8"))
    m.box(s + V(0, 8.0, 0.15), (74, 2.6, 0.5), CLOTH, C("#d9482b"))
    for i in range(11):
        x = -30 + 6 * i
        flat(m, [s + V(x - 2.6, 0.3, 0.06), s + V(x + 2.6, 0.3, 0.06), s + V(x + 2.6, 5.6, 0.06), s + V(x - 2.6, 5.6, 0.06)], LIGHT, "#cfe0dd" if i % 3 else "#e7dcc0")
        beam(m, s + V(x + 3, 0, 0.1), s + V(x + 3, 6.4, 0.1), 0.24, k=CLOTH, c="#6d7175")
    quad(m, s + V(0, 8.0, 0.4), eye3, -9, -1.7, 9, 1.7, 0.05, SIGN, 0, part("shop"))
    for x in (-19.5, 17.0):  # lamps
        for z in (0,):
            beam(m, o + V(x, 0, z), o + V(x, 13, z), 0.28, k=STEEL, c="#8d9298")
            beam(m, o + V(x - 2.6, 13.2, z), o + V(x + 2.6, 13.2, z), 0.22, k=STEEL, c="#8d9298")
            for e in (-1, 1):
                m.box(o + V(x + 2.4 * e, 13.05, z), (1.5, 0.2, 0.6), CLOTH, C("#dfe2e4"))
    p = o + V(2.75, 0, -11.6)  # the parking sign
    beam(m, p, p + V(0, 5.6, 0), 0.14, k=STEEL, c="#9aa0a6")
    m.box(p + V(0, 5.0, 0.10), (1.56, 2.6, 0.06), STEEL, C("#8d9298"))
    quad(m, p + V(0, 5.0, 0.13), eye3, -0.75, -1.25, 0.75, 1.25, 0.02, SIGN, 0, part("parking"))
    t = o + V(-15.5, 0, -20)  # all that is left of the castle
    a = np.linspace(-0.4, 3.9, 21)
    top = 5.4 + 2.6 * np.sin(a * 2.2) + 0.9 * np.sin(a * 7)
    for r, f in ((4.4, 1), (3.4, -1)):
        q = np.array([np.stack((r * np.sin(a), 0 * a, r * np.cos(a)), 1), np.stack((r * np.sin(a), top, r * np.cos(a)), 1)])
        m.add((q if f > 0 else q[:, ::-1]) + t, STONE, C("#9b8c7c"), closed=False)
    q = np.array([np.stack((r * np.sin(a), top, r * np.cos(a)), 1) for r in (4.4, 3.4)])
    m.add(q + t, STONE, C("#ab9b89"), closed=False)
    b = t + V(4.4, 0, 6.2)
    beam(m, b, b + V(0, 3.2, 0), 0.12, c="#4a3426")
    quad(m, b + V(0, 2.8, 0.1), rot(0.2), -0.8, -1.33, 0.8, 1.33, 0.05, SIGN, 0, part("board"))
    for i in range(16):
        x = -22 + 0.95 * i
        beam(m, o + V(x, 0, -14.6), o + V(x, 1.2, -14.6), 0.06, k=STEEL, c="#7f858b")
    beam(m, o + V(-22, 1.2, -14.6), o + V(-7.5, 1.2, -14.6), 0.07, k=STEEL, c="#7f858b")
    for i in range(6):  # blocks of flats far away
        x = -84 + 33 * i
        h = (26, 34, 22, 38, 28, 32)[i]
        m.box(o + V(x, h / 2, -92 - 6 * (i % 2)), (22, h, 12), CLOTH, C(("#a7a9ac", "#b4aea4", "#9ea6ae")[i % 3]))
        for f in range(h // 4):
            m.box(o + V(x, 3 + 4 * f, -85.9 - 6 * (i % 2)), (20, 1.5, 0.2), CLOTH, C("#5f6a75"))


def world(m):
    town(m)
    hall(m)
    park(m)
