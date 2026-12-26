"""Ready sets. A place builds its world and returns `spots`: where people can stand, sit and work.

    spots = {}
    def world(m): spots.update(places.bazaar(m))

In every place the actors walk along X at z = 0, the scenery stands behind them (z < -2) and the camera looks from +Z.
Use Shot(light="day") outdoors. Outdoor places take season="summer", "autumn", "spring" or "winter". Rooms want Shot(light="indoor").
A spot is (x, y, z, yaw); y is the height of the seat for spots that start with "seat".
"""

from functools import wraps
from math import cos, pi, sin

import numpy as np

from . import props as P
from .core import V, normals, roll, rot, tilt
from .kit import BLADE, BRICK, CEILING, CLOTH, GLASS, GLOW, GROUND, GROUNDS, PAPER, PLANKS, PLASTER, SHINY, TILES, WATER, Kit, ink, shade
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD

PLACES = {}
LEAVES = dict(
    summer=("#5fa544", "#77b34c", "#4c8f45"), autumn=("#e08a2e", "#d4552e", "#e8b83a"),
    spring=("#f4b6c8", "#9ccc5a", "#fbdde6"), winter=("#eef3ff", "#e2eafc", "#f8fbff"),
)
WALLS = ("#e9c48a", "#d98f74", "#a9c4b0", "#e8dcc0", "#b7bfd6", "#e2a86a")


def place(eye, aim, fov=48, light="day"):
    """Register a place with the camera that shows it in the catalogue."""

    def register(f):
        @wraps(f)
        def build(m, o=(0, 0, 0), yaw=0.0, **kw):
            k = Kit(m, o, yaw)
            spots = f(k, **kw) or {}
            return {n: (*k.at(*p[:3]), p[3] + yaw) for n, p in spots.items()}

        PLACES[f.__name__] = (build, eye, aim, fov, light)
        return build

    return register


# ---------- parts ----------
def ground(m, kind="grass", w=140.0, d=140.0, o=(0, 0, 0), height=None, step=2.2):
    """Flat or hilly ground: grass paving cobble asphalt sand dirt boards tiles soil floor, or snow. Lay thin layers over each other."""
    nx, nz = max(2, int(w / step)), max(2, int(d / step))
    x, z = np.meshgrid(np.linspace(-w / 2, w / 2, nx) + o[0], np.linspace(-d / 2, d / 2, nz) + o[2])
    y = np.zeros_like(x) if height is None else np.broadcast_to(height(x, z), x.shape)
    q = np.stack((x, y + o[1], z), 2)
    n = -normals(q, False)
    n[[0, -1]] = n[[1, -2]]
    n[:, [0, -1]] = n[:, [1, -2]]
    if kind == "snow":
        m.add(q, 20, n=n)
    else:
        m.add(q, GROUND, GROUNDS.index(kind), n=n)


def _land(k, kind, season="summer", rise=22.0, slope=0.16):
    """Ground that climbs into hills far from the lane."""

    def height(x, z):
        far = np.maximum(np.hypot(x * 0.6, z) - rise, 0)
        return far * slope * (0.75 + 0.35 * np.sin(x * 0.09) + 0.2 * np.sin(z * 0.13 + 1))

    ground(k.m, "snow" if season == "winter" else kind, 170, 170, k.o, height)
    return height


def _woods(k, height, season, n=60, seed=1, near=20.0, far=62.0, kinds=("tree", "fir", "birch")):
    """Trees around the set on every side, so the camera can turn."""
    r, taken = np.random.default_rng(seed), []
    for i in range(n):
        a, q = r.uniform(0, 2 * pi), r.uniform(near, far)
        x, z = q * cos(a) * 1.2, q * sin(a)
        if z > 0:
            z += 6
        if any(np.hypot(x - u, z - v) < 2.2 for u, v in taken):
            continue
        taken.append((x, z))
        _tree(k, x, float(height(x, z)) - 0.1, z, season, i, kinds[i % len(kinds)], r.uniform(6, 10), thick=0.7 if z < 0 and np.hypot(x, z) < 26 else 0.25)


def _tree(k, x, y, z, season, i=0, kind="tree", h=6.5, thick=1.0):
    leaf = LEAVES[season][i % 3]
    at = k.at(x, y, z)
    if season == "winter" and kind == "fir":
        from .environments import pine

        pine(k.m, at, h, i)
    elif kind == "tree":
        P.tree(k.m, at, h=h, colour=leaf, seed=i, thick=thick)
    elif kind == "birch":
        P.birch(k.m, at, h=h, colour=leaf if season != "summer" else "#8fbf4d", seed=i, thick=thick)
    elif kind == "poplar":
        P.poplar(k.m, at, h=h * 1.3, colour=leaf, thick=thick)
    else:
        P.fir(k.m, at, h=h, thick=thick, seed=i)


def scatter(k, points, kind, colour, size, seed=0):
    """Many small flat things on the ground in one go: fallen leaves or petals. points is (n, 2) local x and z."""
    g = np.random.default_rng(seed)
    n = len(points)
    a = g.uniform(0, 2 * pi, n)
    L = size * g.uniform(0.7, 1.3, n)
    along = np.stack((np.cos(a), 0 * a, np.sin(a)), 1) * L[:, None]
    side = np.stack((-np.sin(a), 0 * a, np.cos(a)), 1) * L[:, None] * 0.36
    o = np.stack((points[:, 0], g.uniform(0.015, 0.03, n), points[:, 1]), 1)
    rise = V(0, 1, 0) * (0.22 * L * g.uniform(0, 1, n))[:, None]
    p = np.stack((o - along / 2, o - side + rise, o + along / 2, o + side + rise, o + V(0, 0.01, 0)), 1).reshape(-1, 3)
    uv = np.tile(np.array([[0, 0, 0], [-1, 0.45, 0], [0, 1, 0], [1, 0.45, 0], [0, 0.5, 0]], float), (n, 1))
    tones = np.array([ink(shade(c, q)) for c in ([colour] if isinstance(colour, str) else colour) for q in (-0.15, 0.0, 0.15)])
    index = (np.arange(n)[:, None] * 5 + np.array([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0])).ravel()
    k.m.raw(p * k.s @ k.R.T + k.o, np.broadcast_to(V(0, 1, 0), p.shape), uv, kind, np.repeat(tones[g.integers(len(tones), size=n)], 5), index)


def lawn(k, keep=(), n=2600, x=24.0, z=(-14.0, 11.0), h=0.34, height=None, seed=0):
    """Real blades of grass in bunches near the lane. keep holds (x, z, w, d) rectangles that stay bare. They take the colour of the grass under them."""
    g = np.random.default_rng(seed)
    p = np.stack((g.uniform(-x, x, n), g.uniform(*z, n)), 1)
    for a, b, w, d in keep:
        p = p[(np.abs(p[:, 0] - a) > w / 2) | (np.abs(p[:, 1] - b) > d / 2)]
    q = 8
    n = len(p) * q
    root = np.repeat(p, q, 0) + g.normal(0, 0.1, (n, 2))
    a = g.uniform(0, 2 * pi, n)
    H = h * np.repeat(g.uniform(0.55, 1.3, len(p)), q) * g.uniform(0.6, 1.1, n)
    lean = np.stack((np.cos(a), 0 * a, np.sin(a)), 1) * (H * g.uniform(0.15, 0.6, n))[:, None]
    side = np.stack((-np.sin(a), 0 * a, np.cos(a)), 1) * 0.026
    o = np.stack((root[:, 0], 0 * a if height is None else height(root[:, 0], root[:, 1]), root[:, 1]), 1) - V(0, 0.02, 0)
    up = V(0, 1, 0) * H[:, None]
    v = np.stack((o - side, o + side, o + 0.55 * up + 0.3 * lean - 0.75 * side, o + 0.55 * up + 0.3 * lean + 0.75 * side, o + up + lean), 1).reshape(-1, 3)
    uv = np.tile(np.array([[-1, 0, 0], [1, 0, 0], [-1, 0.55, 0], [1, 0.55, 0], [0, 1, 0]], float), (n, 1))
    index = (np.arange(n)[:, None] * 5 + np.array([0, 1, 2, 1, 3, 2, 2, 3, 4])).ravel()
    k.m.raw(v * k.s @ k.R.T + k.o, np.broadcast_to(V(0, 1, 0), v.shape), uv, BLADE, 0.0, index)


def litter(k, season, seed=0, n=260, x=20.0, z=(-4.5, 10.0), stones=60, edge=None, colours=None):
    """What lies on the ground: leaves in autumn, petals in spring, a few in summer, and pebbles. edge=(z, z) gathers the pebbles along the sides of a path."""
    g = np.random.default_rng(seed + 40)
    if season != "winter":
        n = n if season != "summer" else n // 6
        colours = colours or {"autumn": ("#e08a2e", "#d4552e", "#e8b83a", "#b5682c"), "spring": ("#f9cfdb", "#fbe3ea"), "summer": ("#7fae48", "#a9b04a")}[season]
        scatter(k, np.stack((g.uniform(-x, x, n), g.uniform(*z, n)), 1), BLADE, colours, 0.26 if season != "spring" else 0.13, seed)
    for i in range(stones):
        r = g.uniform(0.035, 0.1)
        b = g.choice(edge) + g.normal(0, 0.16) if edge else g.uniform(*z)
        k.soft(g.uniform(-x, x), 0.4 * r, b, 2 * r, 1.3 * r, 1.6 * r, shade("#a8a19c", g.uniform(-0.2, 0.3)), R=rot(g.uniform(0, 3)), e=0.75, n=9, rows=6)


def _window(k, x, y, w, h, colour, style=0, fine=True, seed=0):
    """A house window with a deep frame, sashes, a sill on brackets; by style also shutters, curtains, a flower box."""
    trim = shade(colour, 0.5)
    k.box(x, y, 0.02, w, h, 0.06, "#31486b", GLASS)
    for s in (-1, 1):
        k.box(x + s * (w / 2 + 0.08), y, 0.11, 0.2, h + 0.24, 0.24, trim)
        k.box(x, y + s * (h / 2 + 0.08), 0.11, w + 0.2, 0.2, 0.24, trim)
        k.box(x + s * (w / 2 - 0.045), y, 0.07, 0.08, h, 0.07, CREAM)
        k.box(x, y + s * (h / 2 - 0.045), 0.07, w, 0.08, 0.07, CREAM)
    k.box(x, y, 0.075, 0.08, h, 0.07, CREAM)
    k.box(x, y + 0.2 * h, 0.075, w, 0.07, 0.07, CREAM)
    k.box(x, y - h / 2 - 0.17, 0.24, w + 0.5, 0.11, 0.5, shade(colour, 0.42))
    if not fine:
        return
    for s in (-1, 1):
        k.box(x + s * (w / 2 - 0.05), y - h / 2 - 0.31, 0.14, 0.14, 0.2, 0.26, trim)
    if style % 4 != 3:  # a lintel with a keystone
        k.box(x, y + h / 2 + 0.3, 0.15, w + 0.55, 0.13, 0.34, trim)
        k.box(x, y + h / 2 + 0.2, 0.17, 0.26, 0.36, 0.3, shade(colour, 0.65))
    if style % 3 != 1:  # curtains behind the glass
        c = ("#f3e6d2", "#e9b7a8", "#bcd3dd", "#f0d9a0")[seed % 4]
        for s in (-1, 1):
            u = np.linspace(0, 1, 13)
            rows = [np.stack((x + s * (w / 2 - 0.06 - q * u), np.full(13, y + e), 0.062 + 0.012 * np.sin(u * 20)), 1) for q, e in ((0.4 * w, h / 2 - 0.05), (0.3 * w, 0.1), (0.17 * w, -h / 2 + 0.1))]
            k.sheet(rows, c, CLOTH)
    if style % 4 == 1:
        for s in (-1, 1):
            q = x + s * (w * 0.78 + 0.16)
            c = ("#4f7a6a", "#5a7ea6", "#a9583f")[seed % 3]
            k.box(q, y, 0.08, w * 0.42, h + 0.2, 0.1, c)
            for j in range(9):
                k.box(q, y - h * 0.44 + h * 0.11 * j, 0.15, w * 0.32, 0.1, 0.05, shade(c, 0.12), R=tilt(0.5))
    if style % 4 == 2:
        k.box(x, y - h / 2 + 0.06, 0.32, w + 0.1, 0.28, 0.32, "#a9583f")
        for i in range(7):
            a = x - w / 2 + w * (i + 0.5) / 7
            k.leaves(a, y - h / 2 + 0.28, 0.34, (0.16, 0.14, 0.16), "#5fa544", 9, 0.17, seed + i)
            k.ball(a + 0.03, y - h / 2 + 0.4 + 0.05 * (i % 2), 0.42, 0.075, (RED, "#f4b6c8", GOLD)[(i + seed) % 3], n=9, rows=7)


def _shopfront(k, w, shop, awning, fine, seed):
    """A shop window with goods, a glass door on a step, an awning, a lit signboard and lamps over it."""
    q = w - 1.2
    c = shade(awning[0], -0.45)
    k.box(0, 1.9, 0.0, w - 0.5, 3.6, 0.12, c)
    X, W = -q * 0.18, q * 0.6
    k.box(X, 2.0, 0.06, W, 2.3, 0.08, "#4a648c", GLASS)
    for s in (-1, 1):
        k.box(X + s * (W / 2 + 0.06), 1.95, 0.16, 0.16, 2.6, 0.26, c)
        k.box(s * (w / 2 - 0.42), 1.9, 0.12, 0.34, 3.6, 0.3, c)
        k.box(s * (w / 2 - 0.42), 1.9, 0.29, 0.18, 2.8, 0.05, shade(awning[0], -0.25))
        k.box(s * (w / 2 - 0.42), 0.2, 0.15, 0.42, 0.4, 0.38, shade(c, -0.2))
    k.box(X, 3.2, 0.16, W + 0.2, 0.14, 0.26, c)
    k.box(X, 0.8, 0.22, W + 0.3, 0.12, 0.44, CREAM)
    k.box(X, 0.42, 0.1, W, 0.6, 0.14, shade(awning[0], -0.3))
    for i in range(3):
        k.box(X + (i - 1) * W / 3, 0.42, 0.18, W / 3 - 0.22, 0.4, 0.05, shade(awning[0], -0.15))
        if i:
            k.box(X + (i - 1.5) * W / 3, 2.0, 0.12, 0.07, 2.3, 0.08, c)
    if fine:  # goods in the window, drawn as if just behind the glass
        for j, y in enumerate((0.92, 1.75)):
            if j:
                k.box(X, y - 0.05, 0.14, W - 0.1, 0.06, 0.16, WOOD)
            m = int(W / 0.34)
            for i in range(m):
                x, t, b = X - W / 2 + W * (i + 0.5) / m, (i * 7 + seed + 3 * j) % 5, P.BOOKS[(i * 3 + seed + j) % 8]
                if t == 0:
                    k.can(x, y, 0.15, 0.1, 0.34, b, SHINY, n=11)
                    k.can(x, y + 0.34, 0.15, 0.06, 0.08, CREAM, n=9)
                elif t == 1:
                    k.box(x, y + 0.2, 0.15, 0.24, 0.4, 0.14, b)
                    k.box(x, y + 0.24, 0.225, 0.16, 0.12, 0.01, CREAM)
                elif t == 2:
                    k.ball(x, y + 0.12, 0.15, (0.13, 0.12, 0.09), b, n=11, rows=7)
                elif t == 3:
                    k.turn(x, y, 0.15, [0.001, 0.07, 0.11, 0.05, 0.07], [0, 0, 0.16, 0.3, 0.36], b, SHINY, n=11)
                else:
                    k.can(x, y, 0.15, 0.13, 0.1, CREAM, n=11)
                    k.ball(x, y + 0.15, 0.15, (0.11, 0.08, 0.08), b, n=9, rows=7)
    x = q * 0.34
    k.box(x, 0.09, 0.5, 1.9, 0.18, 0.9, "#b9b2aa")
    k.box(x, 1.7, 0.1, 1.5, 3.1, 0.14, shade(awning[0], -0.2))
    k.box(x, 2.15, 0.16, 0.95, 1.7, 0.06, "#4a648c", GLASS)
    for s in (-1, 1):
        k.box(x + s * 0.54, 1.7, 0.19, 0.16, 2.9, 0.1, shade(awning[0], -0.05))
        k.box(x + s * 0.82, 1.75, 0.16, 0.16, 3.2, 0.26, c)
    for y, t in ((3.08, 0.16), (1.22, 0.16), (0.36, 0.3)):
        k.box(x, y, 0.19, 0.95, t, 0.1, shade(awning[0], -0.05))
    k.box(x, 0.8, 0.17, 0.75, 0.55, 0.08, shade(awning[0], -0.3))
    k.rod((x + 0.54, 1.35, 0.32), (x + 0.54, 1.95, 0.32), 0.035, GOLD, SHINY)
    k.box(x - 0.1, 2.35, 0.21, 0.5, 0.26, 0.03, CREAM)
    k.label(x - 0.1, 2.35, 0.23, 0.46, 0.2, "ВІДЧИНЕНО", CREAM)
    P.awning_strip(k, 0, 3.6, 0.15, w - 0.5, 1.3, awning, max(5, round(w)), 0.5)
    b, c = min(w - 0.6, 0.75 * len(shop) + 0.8), shade(awning[0], -0.3)
    k.box(0, 4.3, 0.26, b, 0.95, 0.14, c)
    for s in (-1, 1):
        k.box(0, 4.3 + s * 0.46, 0.32, b + 0.12, 0.09, 0.12, GOLD)
        k.box(s * b / 2, 4.3, 0.32, 0.09, 1.0, 0.12, GOLD)
        if fine:
            k.path([(s * b * 0.3, 4.8, 0.25), (s * b * 0.3, 5.05, 0.5), (s * b * 0.3, 5.0, 0.85)], 0.03, IRON, bend=True)
            k.turn(s * b * 0.3, 4.82, 0.88, [0.2, 0.08, 0.001], [0, 0.18, 0.22], IRON, n=17)
            k.ball(s * b * 0.3, 4.84, 0.88, 0.08, "#ffe6a0", GLOW, n=9, rows=7)
    k.label(0, 4.3, 0.35, b - 0.2, 0.85, shop, c)


def _entrance(k, w, colour, fine, seed):
    """A front door with panels, a fanlight, steps, a small roof, a lamp and a house number, and windows beside it."""
    trim = shade(colour, 0.5)
    c = ("#7a4a2c", "#3f6b62", "#8f3a34", "#3a5a86")[seed % 4]
    for i in range(2):
        k.box(0, 0.08 + 0.16 * i, 0.75 - 0.3 * i, 2.3 - 0.3 * i, 0.16, 1.1 - 0.4 * i, shade("#b9b2aa", 0.12 * i))
    k.box(0, 1.65, 0.06, 1.5, 2.7, 0.12, c)
    for s in (-1, 1):
        k.box(s * 0.88, 1.9, 0.14, 0.26, 3.5, 0.32, trim)
        k.box(s * 0.375, 1.65, 0.13, 0.7, 2.66, 0.08, c)
        for y, h in ((0.85, 0.7), (2.0, 1.3)):
            k.box(s * 0.375, y, 0.17, 0.5, h, 0.06, shade(c, 0.14))
            k.box(s * 0.375, y, 0.2, 0.34, h - 0.18, 0.05, shade(c, -0.1))
        k.ball(s * 0.1, 1.5, 0.24, 0.055, GOLD, SHINY)
    k.box(0, 3.3, 0.06, 1.5, 0.5, 0.08, "#4a648c", GLASS)
    for a in (-0.35, 0, 0.35):
        k.box(a, 3.3, 0.12, 0.05, 0.5, 0.05, CREAM)
    k.box(0, 3.02, 0.12, 1.5, 0.08, 0.16, trim)
    k.box(0, 3.64, 0.45, 2.5, 0.16, 1.1, trim)
    k.box(0, 3.76, 0.42, 2.2, 0.1, 0.95, shade(colour, -0.25))
    for s in (-1, 1):
        k.path([(s * 0.95, 2.9, 0.25), (s * 0.95, 3.1, 0.55), (s * 0.95, 3.55, 0.85)], 0.055, IRON, bend=True)
    if fine:
        k.box(1.38, 2.5, 0.12, 0.42, 0.34, 0.05, "#2f62c4")
        k.label(1.38, 2.5, 0.15, 0.36, 0.28, str(3 + seed % 40), "#2f62c4")
        k.path([(-1.35, 2.5, 0.1), (-1.35, 2.75, 0.3), (-1.35, 2.6, 0.42)], 0.03, IRON, bend=True)
        k.ball(-1.35, 2.42, 0.42, (0.13, 0.18, 0.13), "#ffe6a0", GLOW, n=13, rows=9)
        k.can(-1.35, 2.56, 0.42, 0.16, 0.06, IRON, n=13)
        k.box(0, 0.33, 0.55, 1.2, 0.03, 0.5, "#6b4a35", CLOTH)
    for s in (-1, 1):
        _window(k, s * w * 0.34, 2.15, 1.25, 1.75, colour, 2 + s, fine, seed + s)


def _curb(k, z, w=60.0, h=0.2, front=1):
    """A kerb of separate stones along X with a gutter on its lower side."""
    n = round(w / 1.25)
    for i in range(n):
        k.box(-w / 2 + w * (i + 0.5) / n, h / 2 - 0.16, z, w / n - 0.025, h, 0.32, shade("#c8c2ba", 0.05 * ((i * 7) % 5) - 0.1))
    k.box(0, -0.118, z + 0.42 * front, w, 0.012, 0.5, "#6f6c74")


def _manhole(k, x, z, y=0.0):
    k.turn(x, y, z, [0.001, 0.5, 0.52, 0.56, 0.6], [0.02, 0.02, 0.005, 0.005, 0.0], "#6d6a70", n=41)
    for i in range(3):
        k.path([(x + (0.12 + 0.14 * i) * cos(a), y + 0.024, z + (0.12 + 0.14 * i) * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.012, "#8f939f", n=5)
    for i in range(12):
        a = i * pi / 6
        k.rod((x + 0.14 * cos(a), y + 0.02, z + 0.14 * sin(a)), (x + 0.45 * cos(a), y + 0.02, z + 0.45 * sin(a)), 0.012, "#8f939f", n=5)


def _wire(k, a, b, sag=0.6, r=0.018):
    """A cable that hangs between two points."""
    u = np.linspace(0, 1, 17)[:, None]
    p = V(*a) * (1 - u) + V(*b) * u
    p[:, 1] -= sag * 4 * u[:, 0] * (1 - u[:, 0])
    k.path(p, r, INK, n=5)
    return p


def _bulbs(k, a, b, sag=0.5, n=14, colours=("#ffe6a0", "#ff9a7a", "#a8e0c0", "#ffd257")):
    """A string of small lamps."""
    _wire(k, a, b, sag, 0.014)
    for i in range(n):
        u = (i + 0.5) / n
        p = V(*a) * (1 - u) + V(*b) * u - V(0, sag * 4 * u * (1 - u), 0)
        k.can(p[0], p[1] - 0.09, p[2], 0.028, 0.08, INK, n=9)
        k.ball(p[0], p[1] - 0.16, p[2], (0.065, 0.085, 0.065), colours[i % len(colours)], GLOW, n=11, rows=8)


def _planter(k, x, z, w=1.7, season="summer", seed=0):
    """A wooden trough of flowers; under snow in winter."""
    g = k.sub(x, 0, z)
    for j in range(3):
        for s in (-1, 1):
            g.box(0, 0.14 + 0.19 * j, 0.27 * s, w, 0.175, 0.06, shade(WOOD, 0.06 * (j % 2) - 0.06))
            g.box(s * w / 2, 0.14 + 0.19 * j, 0, 0.06, 0.175, 0.56, shade(WOOD, -0.08))
    for sx in (-1, 1):
        for sz in (-1, 1):
            g.box(sx * w / 2, 0.33, sz * 0.27, 0.11, 0.68, 0.11, DARKWOOD)
    if season == "winter":
        g.soft(0, 0.6, 0, w, 0.24, 0.56, "#f6f8ff", e=0.5)
    else:
        g.box(0, 0.5, 0, w - 0.1, 0.08, 0.48, "#4a3226")
        for i in range(int(w / 0.32)):
            a = -w / 2 + 0.2 + 0.32 * i
            g.leaves(a, 0.66, 0, (0.2, 0.17, 0.24), ("#5fa544", "#4c8f45")[i % 2], 20, 0.22, seed + i)
            for j in range(3):
                b = 2.1 * j + i
                g.ball(a + 0.13 * cos(b), 0.84 + 0.05 * (j % 2), 0.15 * sin(b), (0.085, 0.07, 0.085), (RED, "#f4b6c8", GOLD, "#8d63c9", CREAM)[(i + seed + j // 2) % 5], n=11, rows=8)
    g.solid(0, 0, w, 0.6, 0.8, name="planter")


def _board(k, x, z, text, line="", yaw=0.0, colour=INK):
    """A folding chalk board on the pavement."""
    g = k.sub(x, 0, z, yaw)
    for s in (-1, 1):
        q = g.sub(0, 0.75, 0.2 * s, R=tilt(-0.2 * s))
        q.box(0, 0, 0, 0.92, 1.2, 0.05, colour)
        for e in (-1, 1):
            q.box(0.47 * e, -0.03, 0, 0.09, 1.42, 0.09, WOOD)
            q.box(0, 0.62 * e, 0, 1.0, 0.09, 0.08, WOOD)
    q = g.sub(0, 0.75, 0.2, R=tilt(-0.2))
    q.label(0, 0.33 if line else 0.05, 0.03, 0.8, 0.3, text, colour)
    if line:
        q.label(0, -0.05, 0.03, 0.8, 0.26, line, colour)
    q.path([(-0.3, -0.3, 0.03), (-0.1, -0.36, 0.03), (0.1, -0.3, 0.03), (0.3, -0.36, 0.03)], 0.012, GOLD, n=5, bend=True)
    g.solid(0, 0, 1.0, 0.7, 1.4, name="chalk board")


def _pots(k, x, y, z, n=3, gap=0.42, s=0.45, seed=0):
    """Small plants in a row, for a sill or a shelf."""
    for i in range(n):
        g = k.sub(x + (i - (n - 1) / 2) * gap, y, z, s=s)
        c = ("#c9643a", CREAM, TEAL)[(i + seed) % 3]
        g.turn(0, 0, 0, [0.001, 0.2, 0.28, 0.32, 0.32, 0.27, 0.001], [0, 0, 0.38, 0.38, 0.5, 0.5, 0.46], c, n=21)
        kind = (i + seed) % 3
        if kind == 0:
            g.leaves(0, 0.72, 0, (0.3, 0.32, 0.3), "#5fa544", 46, 0.3, seed + i)
        elif kind == 1:  # a cactus
            g.ball(0, 0.74, 0, (0.24, 0.32, 0.24), "#4c8f45")
            for j in range(26):
                a, h = 2.4 * j, 0.92 - 0.06 * j
                q = (1 - h * h) ** 0.5
                d = V(q * cos(a), h, q * sin(a))
                g.rod(V(0, 0.74, 0) + d * V(0.23, 0.31, 0.23), V(0, 0.74, 0) + d * V(0.32, 0.41, 0.32), 0.008, CREAM, n=4)
            g.ball(0, 1.08, 0, (0.08, 0.06, 0.08), "#f07aa0", n=11, rows=8)
        else:
            for j in range(9):
                a = j * 0.7
                g.path([(0.05 * cos(a), 0.46, 0.05 * sin(a)), (0.22 * cos(a), 0.85 + 0.04 * (j % 3), 0.22 * sin(a)), (0.46 * cos(a), 0.62, 0.46 * sin(a))], [0.03, 0.035, 0.005], shade("#6fae45", 0.1 * (j % 2)), n=6, bend=True)


def _path_edge(k, z=(-2.0, 2.4), w=44.0, seed=0, colour="#a8a19c", gap=None):
    """Half-sunk stones along both sides of a path; gap=(x0, x1) leaves an opening on the far side."""
    g = np.random.default_rng(seed)
    for b in z:
        x = -w / 2
        while x < w / 2:
            r = g.uniform(0.1, 0.24)
            x += r
            if not (gap and b < 0 and gap[0] < x < gap[1]):
                k.soft(x, 0.25 * r, b + g.normal(0, 0.05), 2 * r, 1.1 * r, 1.5 * r, shade(colour, 0.05 * float(g.integers(-4, 5))), R=rot(g.uniform(-0.4, 0.4)), e=0.7, n=11, rows=7)
            x += r + g.uniform(0.0, 0.5) ** 2


def building(m, o, yaw=0.0, w=8.0, floors=4, colour="#e9c48a", shop=None, awning=(RED, CREAM), roof="#a9543f", d=6.0, balcony=True, brick=False, fine=True):
    """A town house; the front wall is at the place, facing +Z. shop="АПТЕКА" adds a shop window and a sign. fine=False leaves out small parts for houses far away."""
    k = Kit(m, o, yaw)
    base, step = 4.0, 3.3
    h = base + step * (floors - 1)
    trim, seed = shade(colour, 0.45), int(abs(o[0]) * 7 + abs(o[2])) + floors
    k.box(0, h / 2, -d / 2, w, h, d, colour, BRICK if brick else PLASTER)
    # Plinth, string course with a moulding, cornice on dentils, a pitched roof with ridge, gutter and chimneys.
    k.box(0, 0.3, 0.05, w + 0.06, 0.6, 0.18, "#a39b98", BRICK)
    for y, a, t, z in ((base - 0.12, 0.1, 0.2, 0.34), (base + 0.05, 0.05, 0.12, 0.24), (h - 0.5, 0.06, 0.14, 0.24), (h - 0.05, 0.3, 0.26, 0.78), (h + 0.13, 0.42, 0.14, 0.98)):
        k.box(0, y, 0.05, w + a, t, z, trim)
    if fine:
        q = round(w / 0.42)
        for i in range(q):
            k.box(-w / 2 + w * (i + 0.5) / q, h - 0.28, 0.24, 0.19, 0.22, 0.32, trim)
        for s in (-1, 1):  # corner stones
            for j in range(int((h - base - 0.6) / 0.62)):
                a = 0.62 if j % 2 else 0.42
                k.box(s * (w / 2 - a / 2 + 0.03), base + 0.45 + 0.62 * j, 0.03, a, 0.56, 0.16, trim)
    k.box(0, h + 0.95, -d / 2 + 0.35, w + 0.1, 0.18, d * 0.75, roof, TILES, R=tilt(0.0))
    a = 0.86
    L = 2.1
    k.box(0, h + 0.2 + L / 2 * sin(a), 0.1 - L / 2 * cos(a), w + 0.2, 0.16, L, roof, TILES, R=tilt(a))
    k.box(0, h + 0.75, -d / 2 - 0.4, w + 0.06, 1.7, d - 1.6, shade(roof, -0.12), TILES)
    k.rod((-w / 2 - 0.1, h + 0.27, 0.52), (w / 2 + 0.1, h + 0.27, 0.52), 0.09, "#8f939f")
    for s in (-1, 1) if fine else ():
        x = s * w * 0.29
        k.box(x, h + 2.1, -1.9, 0.8, 1.5, 0.62, "#b5654a", BRICK)
        k.box(x, h + 2.9, -1.9, 0.98, 0.16, 0.8, trim)
        for j in (-1, 1):
            k.turn(x + 0.2 * j, h + 2.95, -1.9, [0.13, 0.11, 0.15, 0.1], [0, 0.3, 0.36, 0.36], "#a9583f", n=13)
    if fine and w > 7.4:  # an attic window
        k.box(0, h + 1.25, -0.42, 1.5, 1.5, 1.4, colour)
        k.box(0, h + 1.25, 0.3, 0.95, 1.0, 0.08, "#31486b", GLASS)
        for s in (-1, 1):
            k.box(s * 0.52, h + 1.25, 0.32, 0.12, 1.15, 0.14, CREAM)
            k.box(s * 0.5, h + 2.2, -0.3, 1.25, 0.12, 1.7, roof, TILES, R=roll(-0.62 * s))
        k.box(0, h + 1.25, 0.33, 0.07, 1.0, 0.1, CREAM)
        k.box(0, h + 0.7, 0.36, 1.3, 0.12, 0.26, CREAM)
    n = max(2, round(w / 2.3))
    for f in range(1, floors):
        y = base + step * (f - 0.5)
        for i in range(n):
            x = (i - (n - 1) / 2) * w / n
            out = balcony and (i + f) % 3 == 0
            _window(k, x, y, 1.2, 1.75, colour, 0 if out else i + 2 * f + seed, fine, seed + i + f)
            if out:
                k.box(x, y - 1.25, 0.6, 2.0, 0.16, 1.1, shade(colour, -0.12))
                for s in (-1, 1):
                    k.path([(x + 0.7 * s, y - 1.95, 0.1), (x + 0.7 * s, y - 1.75, 0.45), (x + 0.7 * s, y - 1.36, 0.95)], 0.07, trim, bend=True)
                    k.box(x + 0.96 * s, y - 0.42, 0.6, 0.07, 0.07, 1.0, IRON)
                    for j in range(4):
                        k.rod((x + 0.96 * s, y - 1.17, 0.25 + 0.25 * j), (x + 0.96 * s, y - 0.44, 0.25 + 0.25 * j), 0.022, IRON, n=6)
                for j in range(10):
                    q = x - 0.9 + 0.2 * j
                    k.rod((q, y - 1.17, 1.08), (q, y - 0.44, 1.08), 0.022, IRON, n=6)
                    if fine and j % 3 == 1:
                        k.path([(q + 0.09 * cos(b), y - 0.8 + 0.09 * sin(b), 1.09) for b in np.linspace(0, 2 * pi, 9)], 0.016, IRON, n=5)
                k.box(x, y - 0.4, 1.08, 2.0, 0.08, 0.1, IRON)
                if fine:
                    k.turn(x + 0.62, y - 1.17, 0.75, [0.001, 0.13, 0.18, 0.15], [0, 0, 0.28, 0.28], "#c9643a", n=13)
                    k.leaves(x + 0.62, y - 0.72, 0.75, (0.22, 0.25, 0.22), "#5fa544", 26, 0.2, seed + f)
    if fine:  # a drainpipe
        x = w / 2 - 0.26
        k.path([(x, h + 0.2, 0.5), (x, h - 0.45, 0.42), (x, h - 0.9, 0.24), (x, 0.35, 0.24), (x, 0.16, 0.5)], 0.075, "#8f939f")
        for y in np.arange(1.2, h - 1, 2.2):
            k.can(x, y, 0.24, 0.1, 0.12, IRON, n=13)
    if shop:
        _shopfront(k, w, shop, awning, fine, seed)
    else:
        _entrance(k, w, colour, fine, seed)
    k.solid(0, -d / 2, w, d, h, name="building")


def room(k, w=14.0, d=9.0, h=5.6, wall="#e9d3a8", panel=None, floor="boards", trim=CREAM, paper=True, beams=None):
    """Three walls and a floor, open to +Z. The back wall is at z = -d/2. Walls let the lamp light through.

    paper=True covers the walls with a printed pattern, beams="#7a4a2c" puts beams under the ceiling."""
    ground(k.m, floor, w, d + 12, k.at(0, 0, 6))
    z = -d / 2
    parts = [(0, z - 0.1, w + 0.4, 0.2), (-w / 2 - 0.1, 3, 0.2, d + 6), (w / 2 + 0.1, 3, 0.2, d + 6)]
    for i, (x, q, a, b) in enumerate(parts):
        k.box(x, h / 2, q, a, h, b, wall if i == 0 else shade(wall, -0.06), PAPER if paper else CEILING)
        side = V(0, 0, 1) if i == 0 else V(1 if i == 1 else -1, 0, 0)

        def strip(y, t, out, c):
            """A board along the wall, `out` thick."""
            s = side * (0.1 + out / 2)
            k.box(x + s[0], y, q + s[2], a if i == 0 else out, t, out if i == 0 else b, c, CEILING)

        # Skirting, picture rail and a stepped cornice; under the rail a panelled dado.
        for y, t, out, c in ((0.17, 0.34, 0.07, trim), (0.37, 0.07, 0.1, trim), (0.03, 0.06, 0.12, trim), (h - 0.07, 0.14, 0.26, trim), (h - 0.2, 0.12, 0.17, trim), (h - 0.32, 0.12, 0.09, trim)):
            strip(y, t, out, c)
        if panel:
            strip(1.05, 1.4, 0.03, panel)
            strip(1.76, 0.12, 0.13, trim)
            strip(1.67, 0.07, 0.08, trim)
            length = (w if i == 0 else d + 5) - 0.3
            n = round(length / 1.35)
            for j in range(n):
                u = (j - (n - 1) / 2) * length / n
                g = k.sub(x, 1.03, q, (0, pi / 2, -pi / 2)[i])
                g.box(u, 0, 0.14, length / n - 0.26, 0.98, 0.05, shade(panel, 0.1))
                g.box(u, 0, 0.165, length / n - 0.46, 0.78, 0.04, shade(panel, -0.04))
        k.solid(x, q, a, b, h, name="wall")
    k.box(0, h + 0.1, 4, w + 0.4, 0.2, d + 8, shade(CREAM, 0.4), CEILING)
    if beams:
        for i in range(round(d / 2.4) + 2):
            k.box(0, h - 0.16, z + 1.3 + 2.4 * i, w, 0.32, 0.36, beams)
        k.box(0, h - 0.2, z + 0.2, w, 0.4, 0.3, beams)


# ---------- outdoor ----------
def radiator(k, w=1.8):
    """Under a window; the place is its bottom middle on the wall."""
    n = round(w / 0.17)
    for i in range(n):
        k.soft((i - (n - 1) / 2) * 0.17, 0.85, 0.2, 0.13, 1.05, 0.2, CREAM, e=0.35, n=13, rows=9)
    for y in (0.45, 1.25):
        k.rod((-w / 2 - 0.12, y, 0.2), (w / 2 + 0.12, y, 0.2), 0.045, CREAM)
    k.path([(w / 2 + 0.12, 0.45, 0.2), (w / 2 + 0.22, 0.42, 0.2), (w / 2 + 0.22, 0, 0.2)], 0.035, CREAM)
    k.can(w / 2 + 0.22, 0.42, 0.2, 0.07, 0.14, RED, n=11)


@place((3.5, 3.2, 12.5), (0.6, 3.0, -4), 56)
def street(k, season="summer", shops=("ПЕКАРНЯ", "АПТЕКА", "КВІТИ", "КАВА")):
    """A town street: a pavement at z = 0, houses with shops behind, the road in front (z 4..11), houses across it."""
    winter = season == "winter"
    ground(k.m, "snow" if winter else "paving", 130, 12, k.at(0, 0, -2))
    ground(k.m, "asphalt", 130, 8, k.at(0, -0.12, 8))
    ground(k.m, "snow" if winter else "paving", 130, 12, k.at(0, 0, 18))
    _curb(k, 4.0)
    _curb(k, 12.0, front=-1)
    for i in range(20):
        k.box(-57 + 6 * i, -0.105, 8, 2.6, 0.02, 0.22, CREAM)
    P.crosswalk(k.m, k.at(9, -0.12, 8), pi / 2, w=7.4, d=3.4)
    x = -31.0
    for i in range(8):
        w = (8, 7, 9, 7.6)[i % 4]
        name = shops[(i + 1) % len(shops)] if shops and i % 4 != 3 else None
        building(k.m, k.at(x + w / 2, 0, -5), w=w, floors=(4, 3, 5, 3)[i % 4], colour=WALLS[i % 6], shop=name,
                 awning=((RED, CREAM), (TEAL, CREAM), (GOLD, CREAM), (BLUE, CREAM))[i % 4], brick=i % 4 == 2)
        x += w
    for i in range(6):
        building(k.m, k.at(-26 + 10.5 * i, 0, 21), pi, w=10, floors=(3, 4, 3)[i % 3], colour=WALLS[(i + 3) % 6], shop=shops[i % len(shops)] if shops else None, fine=False)
    for i, q in enumerate((-15, -5, 5, 15)):
        _tree(k, q, 0, 2.7, season, i, "tree", 5.6)
        k.box(q, 0.015, 2.7, 1.3, 0.05, 1.3, "#6b4a35" if not winter else "#eef3ff")
        for s in (-1, 1):  # an iron grate round the trunk
            k.box(q + 0.68 * s, 0.05, 2.7, 0.09, 0.1, 1.45, IRON)
            k.box(q, 0.05, 2.7 + 0.68 * s, 1.45, 0.1, 0.09, IRON)
        P.street_lamp(k.m, k.at(q + 2.4, 0, 3.2), pi / 2)
    P.bench(k.m, k.at(-1.6, 0, -3.1))
    P.bin(k.m, k.at(0.9, 0, -3.2))
    P.post_box(k.m, k.at(12.5, 0, -3.5))
    P.hydrant(k.m, k.at(-9.6, 0, 3.0))
    P.car(k.m, k.at(-10, -0.12, 5.8), pi / 2, colour=TEAL)
    P.car(k.m, k.at(18, -0.12, 10), -pi / 2, colour=GOLD, taxi=True)
    P.traffic_light(k.m, k.at(6.4, 0, 3.4), light="green")
    _manhole(k, 3.4, 6.6, -0.12)
    _manhole(k, -4.2, 1.9)
    for x in (-7.5, 1.5, 11.5):  # drains
        k.box(x, -0.105, 4.45, 0.9, 0.03, 0.4, IRON)
        for i in range(7):
            k.box(x - 0.36 + 0.12 * i, -0.088, 4.45, 0.05, 0.02, 0.32, INK)
    _planter(k, 4.6, -3.7, 1.8, season, 1)
    _planter(k, -5.4, -3.9, 1.6, season, 4)
    _board(k, 2.6, -2.6, "КАВА", "35 грн", 0.25)
    P.bicycle(k.m, k.at(-8.2, 0, -3.7), 0.05, colour=RED)
    for i, z in enumerate((-4.4, -4.6)):
        a = (-26 + 9 * i, 9.5, z)
        _wire(k, a, (a[0] + 21, 10.2, 20.5), 1.3)
    _wire(k, (-31, 8.8, -4.3), (-5, 9.4, -4.3), 0.7)
    _bulbs(k, (-7.4, 7.3, -4.3), (7.4, 7.0, -4.3), 0.7, 22)
    P.bird(k.m, k.at(2.1, 0, 1.5), 2.2)
    P.bird(k.m, k.at(1.3, 0, 2.2), -0.6)
    if not winter:
        litter(k, season, 3, 220, z=(-3.4, 11), stones=26, edge=(4.3, 3.7))
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), seat_bench=(-1.6, 0.95, -3.05, 0), crossing=(9, 0, 3.2, 0))


@place((3.5, 3.6, 12), (0, 2.0, -3), 54)
def bazaar(k, season="summer"):
    """A market square: six stalls behind the lane, sacks and crates between them, more rows at the back and in front."""
    ground(k.m, "snow" if season == "winter" else "cobble", 130, 130, k.o)
    rows = [
        ("ОВОЧІ", ("tomato", "cabbage", "carrot"), (RED, CREAM), "20 грн"), ("ФРУКТИ", ("apple", "orange", "plum"), (GREEN, CREAM), "35 грн"),
        ("ЦИБУЛЯ", ("onion", "beet", "potato"), (BLUE, CREAM), "9 грн"), ("ЯЙЦЯ", ("egg", "lemon", "cucumber"), (GOLD, CREAM), "48 грн"),
    ]
    for i in range(4):
        text, goods, c, price = rows[i]
        P.stall(k.m, k.at(-9.6 + 6.4 * i, 0, -4.2), text=text, goods=goods, colours=c, price=price)
    for i in range(5):
        text, goods, c, price = rows[(i + 2) % 4]
        P.stall(k.m, k.at(-14 + 7 * i, 0, -11.5), text=text, goods=goods[:2], colours=c, price=price, fine=False)
        P.stall(k.m, k.at(-14 + 7 * i, 0, 15), pi, text=text, goods=goods[1:], colours=c, price=price, fine=False)
    for i in range(6):
        building(k.m, k.at(-27 + 11 * i, 0, -20), w=10.5, floors=(3, 4, 3)[i % 3], colour=WALLS[i], shop=None)
        building(k.m, k.at(-27 + 11 * i, 0, 27), pi, w=10.5, floors=3, colour=WALLS[(i + 2) % 6], shop=None, fine=False)
    P.sack(k.m, k.at(-6.4, 0, -2.6), kind="potato")
    P.sack(k.m, k.at(6.35, 0, -2.7), kind="onion", h=1.3)
    P.crate(k.m, k.at(0.0, 0, -2.6), kind="cabbage")
    P.barrel(k.m, k.at(0.0, 0, -4.4), fill="#6f8f3a")
    P.basket(k.m, k.at(-7.7, 0, -2.6), kind="apple")
    for i in range(3):
        P.food(k.m, k.at(9.4 + 0.75 * i, 0, -2.6), s=1.2, kind="pumpkin")
    P.cart(k.m, k.at(15.5, 0, -2.6), 0.25)
    P.bird(k.m, k.at(-2.5, 0, 1.9), 0.6)
    P.bird(k.m, k.at(-3.4, 0, 2.5), -2.0)
    for i in range(17):  # flags on a string
        c = (RED, GOLD, BLUE, GREEN)[i % 4]
        x = -14.4 + 1.8 * i
        y = 6.6 - 0.55 * sin(pi * ((i % 6) / 6))
        k.sheet([[(x, y, -2.4), (x + 0.6, y, -2.4)], [(x + 0.28, y - 0.62, -2.4), (x + 0.32, y - 0.62, -2.4)]], c)
        if i < 16:
            k.rod((x, y, -2.4), (x + 1.8, 6.6 - 0.55 * sin(pi * (((i + 1) % 6) / 6)), -2.4), 0.015, INK, n=5)
    _manhole(k, 3.6, 3.4)
    for x, n in ((-12.9, 3), (12.4, 2)):  # empty boxes in a pile
        for j in range(n):
            P.crate(k.m, k.at(x + 0.05 * j, 0.52 * j, -2.7), 0.08 * j)
            if j:
                k.m.solids.pop()
    _board(k, 13.2, -1.7, "ЗНИЖКА", "-20%", -0.2)
    P.basket(k.m, k.at(-1.3, 0, -2.5), kind="egg", s=0.9)
    P.crate(k.m, k.at(-4.6, 0, -2.6), 0.12, kind="beet", w=1.1)
    _bulbs(k, (-13, 6.9, -6.2), (13, 6.9, -6.2), 0.8, 34)
    if season != "winter":  # cabbage leaves, straw and pebbles between the stones
        g = np.random.default_rng(8)
        scatter(k, np.stack((g.uniform(-13, 13, 70), g.uniform(-3.2, -1.4, 70)), 1), BLADE, ("#9cc765", "#d9c27a"), 0.3, 5)
        litter(k, season, 5, 170, stones=30)
        for i in range(120):
            x, z, a = g.uniform(-13, 13), g.uniform(-3.4, 3), g.uniform(0, pi)
            k.rod((x, 0.02, z), (x + 0.22 * cos(a), 0.025, z + 0.22 * sin(a)), 0.009, "#e2c876", n=4)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2),
                seller_vegetables=(-9.6, 0, -5.9, 0), seller_fruit=(-3.2, 0, -5.9, 0), seller_onions=(3.2, 0, -5.9, 0), seller_eggs=(9.6, 0, -5.9, 0),
                buyer_vegetables=(-9.6, 0, -2.2, pi), buyer_fruit=(-3.2, 0, -2.2, pi), buyer_onions=(3.2, 0, -2.2, pi), buyer_eggs=(9.6, 0, -1.4, pi))


@place((2.5, 3.8, 13), (0, 2.4, -4), 54)
def yard(k, season="summer"):
    """A courtyard with a playground between blocks of flats."""
    ground(k.m, "snow" if season == "winter" else "grass", 130, 130, k.o)
    ground(k.m, "snow" if season == "winter" else "paving", 60, 4.6, k.at(0, 0.02, 0.2))
    ground(k.m, "sand", 23, 9, k.at(-0.5, 0.02, -7))
    P.swing(k.m, k.at(-7.5, 0, -6.6))
    P.slide(k.m, k.at(-1.6, 0, -6.4))
    P.sandbox(k.m, k.at(4.8, 0, -6.6))
    P.seesaw(k.m, k.at(4.2, 0, -10))
    P.bench(k.m, k.at(9.2, 0, -3.2))
    P.bin(k.m, k.at(11.6, 0, -3.2))
    for i, x in enumerate((-13.5, 13.5, -18.5, 19)):
        _tree(k, x, 0, -6 - 2 * (i % 2), season, i, "tree" if i % 2 else "birch", 7)
    for i in range(4):
        building(k.m, k.at(-25 + 17 * i, 0, -17), w=16, floors=5, colour=WALLS[(i + 2) % 6], d=7)
        building(k.m, k.at(-25 + 17 * i, 0, 22), pi, w=16, floors=5, colour=WALLS[(i + 4) % 6], d=7, fine=False)
    for x in (-10, 10):
        P.hedge(k.m, k.at(x, 0, 6.5), w=7)
    P.bicycle(k.m, k.at(12.6, 0, -1.9), 0.1)
    if season != "winter":
        lawn(k, [(0, 0.2, 60, 4.9), (-0.5, -7, 23.4, 9.4), (9.2, -3.2, 3.6, 1.8)], 3000, x=25, z=(-15, 13), seed=2)
        litter(k, season, 6, 260, stones=40, edge=(-2.2, 2.6))
        for i, x in enumerate((-12.4, -10.9, 12.9)):  # flower beds made of old tyres
            k.turn(x, 0, 4.0 if i < 2 else -4.6, [0.42, 0.62, 0.68, 0.6, 0.42, 0.4], [0, 0, 0.16, 0.32, 0.32, 0.2], (RED, GOLD, BLUE)[i], n=29)
            P.flowers(k.m, k.at(x, 0.12, 4.0 if i < 2 else -4.6), i, n=9, w=0.7, d=0.7, seed=i)
    _curb(k.sub(0, 0.14, 0), -2.2, 44, 0.16)
    _curb(k.sub(0, 0.14, 0), 2.6, 44, 0.16)
    # Washing between two posts.
    for x in (-15.2, -10.4):
        k.can(x, 0, -3.4, 0.07, 3.6, IRON)
        k.box(x, 3.5, -3.4, 0.09, 0.09, 0.9, IRON)
        k.solid(x, -3.4, 0.25, 0.25, 3.6, name="washing post")
    for z in (-3.75, -3.05):
        _wire(k, (-15.2, 3.55, z), (-10.4, 3.55, z), 0.12, 0.012)
    for i, (x, w, h, c) in enumerate(((-14.4, 0.9, 1.3, CREAM), (-13.3, 0.8, 0.9, RED), (-12.3, 0.7, 1.2, BLUE), (-11.3, 0.9, 1.4, "#f4b6c8"))):
        u = np.linspace(0, 1, 15)
        k.sheet([np.stack((x - w / 2 + w * u, np.full(15, 3.42 - h * v), -3.75 + 0.7 * (i % 2) + 0.05 * v * np.sin(9 * u + i)), 1) for v in np.linspace(0, 1, 7)], c, CLOTH)
        for e in (0.1, 0.9):
            k.box(x - w / 2 + w * e, 3.43, -3.75 + 0.7 * (i % 2), 0.05, 0.16, 0.06, WOOD)
    P.ball(k.m, k.at(0.7, 0, -4.2), 0.4)
    P.street_lamp(k.m, k.at(6.9, 0, -3.1), pi / 2, h=5)
    P.cat(k.m, k.at(-5.2, 0, -3.0), 0.5)
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), seat_bench=(9.2, 0.95, -3.15, 0),
                seat_swing=(-8.4, 0.95, -6.6, 0), seat_swing2=(-6.6, 0.95, -6.6, 0), slide_end=(2.6, 0, -6.4, pi / 2), sandbox=(4.8, 0, -4.4, pi))


@place((3, 3.2, 12), (0, 2.6, -5), 54)
def park(k, season="summer"):
    """Paths, benches, lamps, flower beds and a round fountain."""
    height = _land(k, "grass", season)
    path = "snow" if season == "winter" else "dirt"
    ground(k.m, path, 90, 4.4, k.at(0, 0.02, 0.2))
    ground(k.m, path, 4.0, 13, k.at(0, 0.025, -7.5))
    _woods(k, height, season, 55, 4, 19, 56, ("tree", "birch", "tree", "poplar"))
    fountain(k.sub(0, 0, -8.5))
    for x in (-5.2, 5.2):
        P.bench(k.m, k.at(x, 0, -2.9))
        P.street_lamp(k.m, k.at(x * 1.55, 0, -2.9), h=5)
        if season != "winter":
            P.flowers(k.m, k.at(x * 0.55, 0, -4.8), n=22, w=2.4, d=1.6, seed=int(x) + 9, s=1.2)
        P.bush(k.m, k.at(x * 1.95, 0, -4.6), colour=LEAVES[season][1] if season != "spring" else "#77b34c")
    for i, (x, z) in enumerate([(-9.5, -7.5), (9.5, -8), (-14, -4), (14.5, -5), (-6, -13), (6.5, -13.5)]):
        _tree(k, x, 0, z, season, i, ("tree", "birch")[i % 2], 7.2)
    P.bin(k.m, k.at(-7.4, 0, -2.9))
    P.bird(k.m, k.at(1.6, 0, 1.4), 2.6)
    P.bird(k.m, k.at(2.3, 0, 1.0), 0.4)
    if season != "winter":
        lawn(k, [(0, 0.2, 90, 4.7), (0, -7.5, 4.4, 13), (0, -8.5, 6.2, 6.2)], 3600, height=lambda x, z: height(x, z), seed=1)
        litter(k, season, 2, 320, stones=50, edge=(-1.9, 2.3))
        for x in (-2.9, 2.9):  # stones round the flower beds
            for i in range(17):
                a = i * 2 * pi / 17
                k.soft(x + 1.75 * cos(a), 0.07, -4.8 + 1.15 * sin(a), 0.34, 0.24, 0.28, shade("#b9b2aa", 0.05 * (i % 4) - 0.08), R=rot(-a), e=0.7, n=11, rows=7)
    _path_edge(k, seed=2, gap=(-2.3, 2.3))
    P.pointer(k.m, k.at(-2.7, 0, -2.85), text="ФОНТАН", other="КАФЕ")
    P.bicycle(k.m, k.at(11.6, 0, -2.9), 0.1, colour=RED)
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), seat_left=(-5.2, 0.95, -2.85, 0), seat_right=(5.2, 0.95, -2.85, 0), fountain=(0, 0, -4.8, pi))


def fountain(k):
    k.turn(0, 0, 0, [0.001, 2.6, 2.7, 2.7, 2.35, 2.35], [0, 0, 0.1, 0.75, 0.75, 0.4], "#d6cfc4", n=41)
    k.can(0, 0.5, 0, 2.36, 0.03, "#3f9fc6", WATER, n=41)
    k.turn(0, 0.4, 0, [0.5, 0.25, 0.2, 0.3, 1.1, 1.15, 0.001], [0, 0.3, 1.2, 1.5, 1.75, 1.85, 1.7], "#d6cfc4", n=33)
    for i in range(10):
        a = i * pi / 5
        u = np.linspace(0, 1, 8)
        k.path([(1.05 * cos(a) * (1 + 0.6 * v), 2.15 + 0.25 * v - 1.9 * v**2, 1.05 * sin(a) * (1 + 0.6 * v)) for v in u], 0.035, "#bfe6f4", SHINY, n=6)
    k.turn(0, 1.9, 0, [0.12, 0.1, 0.16, 0.001], [0, 0.6, 0.85, 1.0], "#bfe6f4", SHINY, round=True)
    k.solid(0, 0, 4.6, 4.6, 1.5, name="fountain")


@place((3.4, 3.4, 13), (0.4, 2.7, -5), 54)
def village(k, season="summer"):
    """A Ukrainian village: whitewashed huts, a well, wattle fences, sunflowers, a windmill on the hill."""
    height = _land(k, "grass", season, 24, 0.13)
    ground(k.m, "snow" if season == "winter" else "dirt", 100, 4.2, k.at(0, 0.02, 0.2))
    leaf = season != "winter"
    P.hut(k.m, k.at(-7.5, 0, -8.5))
    P.hut(k.m, k.at(9, 0, -9), trim=GREEN, roof="#c9a05a")
    P.hut(k.m, k.at(24, 0, -13), -0.2, trim=RED)
    P.hut(k.m, k.at(-24, 0, -14), 0.25, trim=TEAL)
    P.well(k.m, k.at(1.2, 0, -5.2))
    P.fence(k.m, k.at(-12.6, 0, -3.2), w=6, kind="wattle")
    P.fence(k.m, k.at(-3.6, 0, -3.2), w=3.4, kind="wattle")
    P.fence(k.m, k.at(10.5, 0, -3.2), w=9, kind="wattle")
    if leaf:
        for i in range(9):
            P.sunflower(k.m, k.at(6.7 + 0.95 * i, 0, -4.1 - 0.35 * (i % 2)), h=2.5 + 0.3 * sin(3 * i))
        for i in range(5):
            P.sunflower(k.m, k.at(-15 + 0.95 * i, 0, -4.2), h=2.4 + 0.3 * sin(2 * i))
        for i, x in enumerate((-4.4, -2.8)):
            P.flowers(k.m, k.at(x, 0, -4.2), n=10, w=1.4, d=0.8, seed=i)
    P.haystack(k.m, k.at(16.5, 0, -7))
    P.windmill(k.m, k.at(-15, float(height(-15, -34)), -34), 0.3, h=11)
    for i, (x, z) in enumerate([(-13.5, -8), (3.2, -12), (15.5, -13), (-1.8, -14)]):
        _tree(k, x, 0, z, season, i, "tree", 6.5)
    _woods(k, height, season, 45, 8, 32, 66, ("tree", "poplar", "tree"))
    P.hen(k.m, k.at(-1.8, 0, -2.0), 0.4)
    P.hen(k.m, k.at(3.6, 0, -2.3), 2.6, colour="#c9743a")
    P.bench(k.m, k.at(-7.5 + 2.9, 0, -5.3), w=1.9)
    if leaf:
        lawn(k, [(0, 0.2, 100, 4.5), (-7.5, -8.5, 7.2, 5.6), (9, -9, 7.2, 5.6), (1.2, -5.2, 2.2, 2.2), (-7.5, -4, 1.6, 4)], 3600, height=lambda x, z: height(x, z), seed=3)
        litter(k, season, 4, 240, stones=60, edge=(-1.9, 2.3))
        for i in range(5):  # a vegetable patch
            P.food(k.m, k.at(12.2 + 0.85 * i, 0, -4.6 - 0.3 * (i % 2)), i, s=1.1, kind=("pumpkin", "cabbage")[i % 2])
    _path_edge(k, seed=5, colour="#a39787")
    # A woodpile with an axe, a bench with jugs, a trough.
    for j in range(4):
        for i in range(7 - j):
            x, y = 4.0 + 0.27 * i + 0.135 * j, 0.14 + 0.235 * j
            k.rod((x, y, -7.4), (x, y, -6.5), 0.13, shade(WOOD, 0.07 * ((i + j) % 3) - 0.1), n=13)
            k.can(x, y, -6.505, 0.115, 0.012, "#e2b983", R=tilt(pi / 2), n=13)
    k.solid(4.9, -6.95, 2.1, 1.0, 1.0, name="woodpile")
    P.cat(k.m, k.at(3.4, 0, -4.0), 2.6, colour="#e0913f")
    P.hen(k.m, k.at(4.6, 0, -2.9), 0.2, s=0.8, colour="#7a4a3a")
    for i in range(4):  # chicks
        k.ball(-1.3 + 0.28 * i, 0.12, -2.5 + 0.12 * (-1) ** i, (0.11, 0.1, 0.09), "#f7d548", n=13, rows=9)
        k.ball(-1.21 + 0.28 * i, 0.24, -2.5 + 0.12 * (-1) ** i, 0.065, "#f7d548", n=11, rows=8)
        k.turn(-1.15 + 0.28 * i, 0.235, -2.5 + 0.12 * (-1) ** i, [0.02, 0.001], [0, 0.05], "#e8912a", R=roll(-pi / 2), n=7)
    P.bucket(k.m, k.at(2.5, 0.98, -4.2), 0.4, fill="#3f9fc6")
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), well=(1.2, 0, -3.5, pi), gate=(-6.5, 0, -2.6, 0), door=(-7.5, 0, -5.2, 0), seat_bench=(-4.6, 0.95, -5.25, 0))


@place((3, 3.4, 13), (0, 2.4, -5), 54)
def field(k, season="summer"):
    """A country road between sunflowers and a farm: barn, cow, hay, scarecrow."""
    height = _land(k, "grass", season, 26, 0.1)
    ground(k.m, "snow" if season == "winter" else "dirt", 110, 4.2, k.at(0, 0.02, 0.2))
    P.barn(k.m, k.at(9.5, 0, -11))
    P.fence(k.m, k.at(9, 0, -3.4), w=13)
    if season != "winter":
        ground(k.m, "soil", 26, 11, k.at(-16.5, 0.02, -9))
        for j in range(5):
            for i in range(15):
                P.sunflower(k.m, k.at(-28 + 1.6 * i + 0.8 * (j % 2), 0, -4.4 - 2 * j), h=2.5 + 0.35 * sin(2.3 * i + j))
    P.scarecrow(k.m, k.at(-4.4, 0, -4.0), 0.15)
    P.cow(k.m, k.at(4.4, 0, -6), pi + 0.3)
    P.haystack(k.m, k.at(16.5, 0, -7))
    P.haystack(k.m, k.at(-1.0, 0, -9), h=2.2)
    P.cart(k.m, k.at(0.9, 0, -4.2), 0.2)
    for i in range(3):
        P.beehive(k.m, k.at(20.5 + 1.8 * i, 0, -5.5), colour=(GOLD, TEAL, RED)[i])
    _woods(k, height, season, 45, 3, 34, 68, ("tree", "poplar", "birch"))
    if season != "winter":
        lawn(k, [(0, 0.2, 110, 4.5), (-16.5, -9, 26, 11), (9.5, -11, 7.4, 5.4)], 3400, height=lambda x, z: height(x, z), seed=4, h=0.42)
        litter(k, season, 7, 200, stones=70, edge=(-1.9, 2.3))
        g = np.random.default_rng(4)
        for i in range(420):  # wheat in front of the road
            x, z, h = g.uniform(-20, 20), g.uniform(8.0, 12), g.uniform(0.9, 1.25)
            e = g.uniform(-0.12, 0.12)
            k.rod((x, 0, z), (x + e, h, z), 0.014, "#d9b85a", n=4)
            k.ball(x + e, h + 0.12, z, (0.045, 0.15, 0.045), shade("#e8c45e", 0.04 * float(g.integers(-4, 5))), R=roll(-2 * e), n=7, rows=6)
    _path_edge(k, seed=8, colour="#9c8f80")
    for i, (x, z) in enumerate(((13.8, -4.6), (14.7, -4.9))):  # milk cans
        k.turn(x, 0, z, [0.001, 0.3, 0.32, 0.32, 0.17, 0.17, 0.23, 0.23, 0.001], [0, 0, 0.05, 0.72, 0.95, 1.1, 1.12, 1.2, 1.24], "#c9ccd6", SHINY)
        for s in (-1, 1):
            k.path([(x + 0.28 * s, 0.82, z), (x + 0.4 * s, 0.92, z), (x + 0.2 * s, 1.03, z)], 0.025, "#c9ccd6", SHINY, bend=True)
        k.solid(x, z, 0.6, 0.6, 1.2, name="milk can")
    for x, z in ((6.3, -3.3), (11.4, -3.3)):
        P.bird(k.m, k.at(x, 1.72, z), 0.6, colour="#3a3a48")
    P.hen(k.m, k.at(2.6, 0, -4.4), 0.7)
    P.bucket(k.m, k.at(3.0, 0.98, -5.4), fill="#fbf6ec")
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), barn=(9.5, 0, -7.6, 0), scarecrow=(-4.4, 0, -2.4, pi))


@place((2.6, 2.8, 12), (0, 2.4, -4), 54)
def forest(k, season="summer"):
    """A clearing with a tent, a fire, logs to sit on, mushrooms."""
    height = _land(k, "grass", season, 16, 0.1)
    _woods(k, height, season, 130, 12, 13, 48, ("fir", "birch", "fir", "tree"))
    for i, (x, z) in enumerate([(-8.5, -7), (-5, -10), (5.5, -10.5), (9.5, -6.5), (0, -11.5), (-12, -3), (13, -3)]):
        _tree(k, x, 0, z, season, i, ("fir", "birch", "fir")[i % 3], 8.5)
    P.tent(k.m, k.at(4.9, 0, -5.4), -0.35)
    P.campfire(k.m, k.at(-0.6, 0, -4.2))
    P.log(k.m, k.at(-0.6, 0, -6.6), w=3.4)
    P.stump(k.m, k.at(-3.6, 0, -4.4))
    P.rock(k.m, k.at(8.2, 0, -3.4))
    P.rock(k.m, k.at(-7.4, 0, -3.6), 0.6, seed=4)
    if season != "winter":
        for i, (x, z) in enumerate([(-5.6, -3.1), (-5.1, -3.5), (-6.0, -3.6), (7.0, -2.6), (2.4, -8.2)]):
            P.mushroom(k.m, k.at(x, 0, z), colour=(RED, "#a9643a")[i % 2], h=0.6 + 0.2 * (i % 3))
        P.bush(k.m, k.at(10.8, 0, -4.8), berries=RED)
    if season != "winter":
        lawn(k, [(-0.6, -4.2, 2.6, 2.6), (4.9, -5.4, 3.6, 4.0), (-0.6, -6.6, 3.6, 1.0)], 3600, height=lambda x, z: height(x, z), seed=5, h=0.3)
        litter(k, season, 9, 420 if season != "summer" else 1500, stones=70, colours=None if season != "summer" else ("#a9793f", "#8a9a45", "#c79a4e"))
        g = np.random.default_rng(3)
        for i, (x, z) in enumerate(((-9.6, -4.4), (-6.6, -6.4), (8.6, -5.0), (6.9, -8.2), (-2.6, -9.0), (10.4, -2.7), (-10.6, -2.6), (3.0, -7.6))):  # ferns
            for j in range(9):
                a, L = j * 0.7 + i, g.uniform(0.7, 1.05)
                u = np.linspace(0, 1, 9)
                mid = np.stack((x + L * u * cos(a), 0.75 * np.sin(pi * 0.62 * u) * L * 0.8, z + L * u * sin(a)), 1)
                half = (0.2 * np.sin(pi * np.clip(0.12 + 0.88 * u, 0, 1)))[:, None] * V(-sin(a), 0, cos(a))
                saw = np.where(np.arange(9) % 2, 1.0, 0.45)[:, None]
                k.sheet(np.stack((mid - half * saw - V(0, 0.05, 0), mid, mid + half * saw - V(0, 0.05, 0)), 1), shade("#4f9440", 0.1 * (j % 3) - 0.08), CLOTH)
    # A kettle over the fire, a rucksack, a lantern, a mug on the stump's side.
    for s in (-1, 1):
        k.rod((-0.6 + 1.05 * s, 0, -4.2), (-0.6 + 1.0 * s, 1.95, -4.2), 0.05, DARKWOOD)
        k.rod((-0.6 + 1.0 * s, 1.9, -4.2), (-0.6 + 1.13 * s, 2.1, -4.2), 0.035, DARKWOOD)
    k.rod((-1.75, 1.95, -4.2), (0.55, 1.95, -4.2), 0.045, DARKWOOD)
    k.path([(-0.6 + 0.24 * cos(a), 1.62 + 0.26 * sin(a), -4.2) for a in np.linspace(0, pi, 13)], 0.016, IRON, n=6)
    k.turn(-0.6, 1.28, -4.2, [0.001, 0.24, 0.3, 0.29, 0.2, 0.1, 0.001], [0, 0, 0.1, 0.24, 0.36, 0.4, 0.42], "#3f6b8a", SHINY)
    k.path([(-0.34, 1.42, -4.2), (-0.17, 1.5, -4.2), (-0.1, 1.64, -4.2)], [0.055, 0.04, 0.03], "#3f6b8a", SHINY, bend=True)
    P.backpack(k.m, k.at(2.45, 0, -4.7), 0.3, s=0.9)
    k.solid(2.45, -4.7, 0.8, 0.6, 1.1, name="rucksack")
    k.turn(-4.6, 0, -5.2, [0.001, 0.17, 0.17, 0.12], [0, 0, 0.08, 0.1], RED, SHINY, n=21)
    k.can(-4.6, 0.1, -5.2, 0.11, 0.24, "#ffe6a0", GLOW, n=17)
    k.turn(-4.6, 0.33, -5.2, [0.15, 0.16, 0.08, 0.05], [0, 0.03, 0.1, 0.16], RED, SHINY, n=21)
    k.path([(-4.6 + 0.16 * cos(a), 0.36 + 0.3 * sin(a), -5.2) for a in np.linspace(0, pi, 13)], 0.012, IRON, n=5)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), seat_log=(-0.6, 0.75, -6.6, 0), seat_stump=(-3.6, 0.85, -4.4, pi / 2), fire=(-0.6, 0, -2.6, pi), tent=(4.4, 0, -2.9, 0))


@place((3.2, 3.4, 12.5), (0.2, 2.1, -6), 54)
def beach(k, season="summer"):
    """Sand at z = 0, the sea behind, parasols, a boat, palms."""
    ground(k.m, "sand", 170, 60, k.at(0, 0, 20.5), lambda x, z: 0.02 * np.sin(x * 0.7) + 0.025 * np.sin(z * 0.9) - 0.22 * np.maximum(0, -z - 6 + 0.5 * np.sin(x * 0.3) + k.o[2]))
    n = 40
    x, z = np.meshgrid(np.linspace(-220, 220, n) + k.o[0], np.linspace(-330, -6.4, n) + k.o[2])
    k.m.add(np.stack((x, 0 * x - 0.13 + k.o[1], z), 2), WATER, ink("#2f9fc9"), n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)
    for x, c in ((-6.5, RED), (5.6, TEAL)):
        k.can(x, 0, -4.1, 0.05, 4.0, CREAM)
        P.umbrella(k.m, k.at(x, 1.7, -4.1), s=1.35, colour=c)
        for d in (-1, 1):
            lounger(k.sub(x + 1.05 * d, 0, -3.4), (BLUE, GOLD)[d > 0])
    P.palm(k.m, k.at(-11.5, 0, -4.4))
    P.palm(k.m, k.at(11.8, 0, -4.8), pi - 0.4, h=7.4)
    P.palm(k.m, k.at(13.4, 0, -3.4), 0.7, h=5.6)
    P.ball(k.m, k.at(1.6, 0, -2.6))
    boat(k.sub(-0.8, 0.0, -5.4, 0.25))
    boat(k.sub(17, -0.35, -36, 0.4), sail=True)
    boat(k.sub(-20, -0.35, -52, -0.3), sail=True, colour=TEAL)
    P.rock(k.m, k.at(15.6, -0.2, -8), 1.5)
    k.turn(-2.9, 0, -2.6, [0.5, 0.42, 0.42, 0.34, 0.34], [0, 0, 0.5, 0.5, 0.95], "#efd08e", n=17)
    k.turn(-2.9, 0.95, -2.6, [0.36, 0.001], [0, 0.45], "#efd08e", n=17)
    P.flag(k.m, k.at(-2.9, 1.35, -2.6), s=0.3)
    k.solid(-2.9, -2.6, 0.9, 0.9, 1.3, name="sand castle")
    for i in range(6):
        P.cloud(k.m, k.at(-70 + 28 * i, 24 + 5 * sin(2 * i), -150), s=4.5)
    g = np.random.default_rng(12)
    for i in range(60):  # shells, pebbles, a few starfish
        x, z = g.uniform(-15, 15), g.uniform(-5.6, 9)
        if i % 9 == 0:
            for j in range(5):
                a = j * 2 * pi / 5 + i
                k.path([(x, 0.05, z), (x + 0.12 * cos(a), 0.05, z + 0.12 * sin(a)), (x + 0.25 * cos(a), 0.02, z + 0.25 * sin(a))], [0.075, 0.06, 0.02], ("#e8755a", "#f0912a")[i % 2], n=8)
        elif i % 3 == 0:
            c, b = (CREAM, "#f4c6b0", "#e2d3ee")[i % 4 % 3], g.uniform(0, 6)
            q = k.sub(x, 0.03, z, b, R=rot(b) @ tilt(0.35))
            for j in range(7):
                a = -1.05 + 0.35 * j
                q.path([(0, 0, 0.1), (0.1 * sin(a), 0.05, 0.02 - 0.03 * cos(a)), (0.17 * sin(a), 0.01, 0.06 - 0.2 * cos(a))], [0.012, 0.035, 0.02], shade(c, -0.08 * (j % 2)), n=7, bend=True)
        else:
            r_ = g.uniform(0.04, 0.12)
            k.soft(x, 0.4 * r_, z, 2 * r_, r_, 1.5 * r_, shade("#b9aea4", g.uniform(-0.15, 0.3)), R=rot(b if i > 3 else 0), e=0.8, n=9, rows=7)
    for j in range(3):  # foam along the water
        x = np.linspace(-32, 32, 161)
        z = -6.15 - 0.55 * j + 0.22 * np.sin(1.1 * x + 2 * j) + 0.1 * np.sin(2.9 * x + j)
        w = 0.1 + 0.05 * np.sin(1.7 * x + j)
        y = -0.1 + 0.0 * x + (0.05 if j == 0 else 0.0)
        k.sheet([np.stack((x, y, z - w), 1), np.stack((x, y + 0.045, z), 1), np.stack((x, y, z + w), 1)][::-1], "#f4fbff", CLOTH)
    for x, c in ((-9.6, GOLD), (8.6, RED)):  # towels
        for i in range(6):
            k.box(x - 0.55 + 0.22 * i, 0.03 + 0.004 * (i % 2), -2.9, 0.22, 0.03, 2.2, c if i % 2 else CREAM, CLOTH)
        for i in range(12):
            k.rod((x - 0.6 + 0.11 * i, 0.03, -1.8), (x - 0.6 + 0.11 * i, 0.02, -1.66), 0.014, CREAM, CLOTH, n=4)
    P.bucket(k.m, k.at(-1.9, 0.98, -2.7), 0.5, colour=RED)
    P.bottle(k.m, k.at(-9.2, 0.04, -3.6), s=0.8, colour="#e8912a", label=CREAM)
    for i, (x, z) in enumerate(((3.4, -4.6), (4.2, -5.2), (-4.4, -4.9))):
        P.bird(k.m, k.at(x, 0, z), 1.3 * i, s=1.3, colour="#eef0f4")
    if season != "winter":
        for i, (x, z) in enumerate(((-12.2, -3.7), (-10.6, -4.9), (12.6, -4.2), (14.2, -4.1), (11.0, -5.2), (-13.6, -5.0))):
            P.tuft(k.m, k.at(x, 0, z), i, s=1.3, colour="#a9b45a", seed=i)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), water=(2.5, 0, -5.4, pi), seat_red=(-7.55, 0.62, -2.5, 0), seat_teal=(6.65, 0.62, -2.5, 0))


def lounger(k, colour=BLUE):
    k.soft(0, 0.52, 0.3, 0.95, 0.14, 1.9, colour, CLOTH, e=0.3)
    k.soft(0, 0.92, -0.95, 0.95, 0.14, 1.2, colour, CLOTH, R=tilt(0.85), e=0.3)
    for x in (-0.4, 0.4):
        for z in (-0.5, 1.0):
            k.box(x, 0.24, z, 0.08, 0.48, 0.08, CREAM)
    k.solid(0, 0.1, 0.95, 2.4, 0.6, name="lounger")




def boat(k, colour=RED, sail=False):
    """Along X."""
    u = np.linspace(0, pi, 9)
    x = np.linspace(-1, 1, 15)
    w = np.sqrt(np.maximum(0.0, 1 - np.abs(x) ** 2.6))
    rows = [np.stack((1.9 * x, 0.82 + 0.22 * x**2 - 0.8 * sin(a) * (0.35 + 0.65 * w), 0.75 * w * cos(a)), 1) for a in u]
    k.sheet(rows, colour)
    for z in (-1, 1):
        k.path([(1.9 * a, 0.84 + 0.22 * a**2, 0.75 * z * b) for a, b in zip(x, w)], 0.05, CREAM, n=7)
    for a in (-0.6, 0.6):
        k.box(a, 0.72, 0, 0.35, 0.07, 1.25, WOOD)
    if sail:
        k.rod((0, 0.4, 0), (0, 4.6, 0), 0.05, DARKWOOD)
        k.sheet([[(0.08, 4.5, 0), (0.08, 4.5, 0)], [(0.08, 1.1, 0), (1.7, 1.15, 0.25)]], CREAM)
        k.sheet([[(-0.08, 4.0, 0), (-0.08, 4.0, 0)], [(-0.08, 1.1, 0), (-1.3, 1.15, 0.2)]], shade(colour, 0.3))
    k.solid(0, 0, 3.2, 1.3, 1.0, name="boat")


@place((3.4, 3.4, 12.5), (0, 2.4, -5), 54)
def station(k, name="КИЇВ", season="summer"):
    """A railway platform: the building behind, the track and a train in front of the camera's left side (z = 9)."""
    winter = season == "winter"
    ground(k.m, "snow" if winter else "grass", 150, 150, k.at(0, -0.9, 0))
    k.box(0, -0.46, -2.2, 90, 0.9, 14.4, "#b9b2aa")
    ground(k.m, "snow" if winter else "paving", 90, 14.4, k.at(0, 0.0, -2.2))
    k.box(0, 0.015, 4.5, 90, 0.02, 0.24, GOLD)
    k.box(0, 4.4, -12.2, 24, 8.8, 6, "#e9c48a", PLASTER)
    k.box(0, 9.0, -12.2, 25, 0.5, 7, CREAM)
    k.box(0, 10.4, -12.2, 7, 3.4, 6.2, "#e9c48a", PLASTER)
    k.box(0, 0.4, -9.12, 24.2, 0.8, 0.3, "#a39b98", BRICK)
    k.box(0, 6.6, -9.1, 24.2, 0.2, 0.3, CREAM)
    for i in range(48):
        k.box(-11.75 + 0.5 * i, 8.6, -8.95, 0.22, 0.26, 0.4, CREAM)
    for i in range(8):  # pilasters between the arches
        x = -11.9 + 3.4 * i
        k.box(x, 4.4, -9.08, 0.5, 8.0, 0.3, CREAM)
        k.box(x, 8.2, -9.05, 0.75, 0.3, 0.42, CREAM)
        k.box(x, 0.55, -9.05, 0.72, 1.0, 0.42, CREAM)
    for s in (-1, 1):
        for j in range(5):
            k.box(3.3 * s, 9.6 + 0.62 * j, -9.05, 0.62 if j % 2 else 0.42, 0.54, 0.2, CREAM)
    k.turn(0, 12.1, -12.2, [5.3, 4.2, 0.001], [0, 1.2, 3.2], "#6f8f8a", TILES, R=roll(0), n=5)
    P.clock(k.m, k.at(0, 10.6, -9.05), r=1.1)
    k.box(0, 7.55, -8.95, 7.4, 1.3, 0.2, "#2f4a7a")
    k.label(0, 7.55, -8.83, 6.8, 1.1, name, "#2f4a7a")
    for i in range(7):
        x = -10.2 + 3.4 * i
        k.box(x, 2.6, -9.18, 1.9, 4.6, 0.1, "#31486b" if i != 3 else DARKWOOD, GLASS if i != 3 else PLANKS)
        k.turn(x, 4.9, -9.16, [0.001, 0.95, 0.95], [0, 0, 0.1], "#31486b" if i != 3 else DARKWOOD, GLASS, R=tilt(pi / 2), n=25)
        if i != 3:
            k.box(x, 2.8, -9.1, 0.08, 4.8, 0.05, CREAM)
    k.solid(0, -12.2, 24, 6.1, 9, name="station")
    for x in (-13, -6.5, 6.5, 13):
        k.can(x, 0, -4.6, 0.13, 4.8, "#3f6b62")
        k.turn(x, 0, -4.6, [0.001, 0.3, 0.3, 0.2, 0.24, 0.15], [0, 0, 0.25, 0.4, 0.5, 0.75], "#3f6b62")
        k.turn(x, 3.7, -4.6, [0.13, 0.22, 0.17, 0.28], [0, 0.1, 0.18, 0.4], "#3f6b62")
        for s in (-1, 1):  # scrolls under the canopy
            k.path([(x + 0.15 * s, 3.6, -4.6), (x + 0.75 * s, 4.1, -4.6), (x + 1.2 * s, 4.8, -4.6)], 0.05, "#3f6b62", bend=True)
            k.path([(x + s * (0.55 + 0.17 * cos(a)), 4.45 + 0.17 * sin(a), -4.6) for a in np.linspace(0, 2 * pi, 17)], 0.03, "#3f6b62", n=7)
        k.solid(x, -4.6, 0.3, 0.3, 4.8, name="canopy post")
    k.box(0, 4.95, -5.3, 30, 0.22, 4.4, "#3f6b62")
    for i in range(41):
        k.box(-15 + 0.75 * i, 4.72, -3.1, 0.5, 0.34, 0.06, CREAM)
    P.bench(k.m, k.at(-3.2, 0, -4.6))
    P.bench(k.m, k.at(3.2, 0, -4.6))
    P.clock(k.m, k.at(6.5, 3.7, -4.42), r=0.45)
    P.suitcase(k.m, k.at(5.4, 0.95, -4.3))
    P.pointer(k.m, k.at(9.8, 0, -4.2), text="КОЛІЯ 1", other="КАСИ")
    P.bin(k.m, k.at(-5.6, 0, -4.6))
    for z in (6.6, 8.3):
        k.box(0, -0.62, z, 110, 0.14, 0.12, "#8f939f", SHINY)
    for i in range(80):
        k.box(-52 + 1.3 * i, -0.78, 7.45, 0.45, 0.14, 2.9, DARKWOOD)
    height = lambda x, z: 0 * x - 0.9
    _woods(k, height, season, 60, 5, 26, 60)
    for i in range(7):  # rims, bars and keystones of the arches, lamps between them
        x = -10.2 + 3.4 * i
        k.path([(x + 1.03 * cos(a), 4.9 + 1.03 * sin(a), -9.06) for a in np.linspace(0, pi, 21)], 0.11, CREAM, n=8)
        k.box(x, 6.0, -9.0, 0.32, 0.46, 0.26, CREAM)
        for s in (-1, 1):
            k.box(x + 1.03 * s, 2.6, -9.06, 0.2, 4.7, 0.22, CREAM)
        if i != 3:
            k.box(x, 0.95, -9.0, 2.3, 0.12, 0.42, CREAM)
            for y in (2.2, 3.5, 4.8):
                k.box(x, y, -9.08, 1.9, 0.07, 0.06, CREAM)
        else:
            for s in (-1, 1):
                k.box(x + 0.47 * s, 2.6, -9.1, 0.86, 4.5, 0.06, "#8a5530")
                for y, h in ((1.2, 1.4), (3.3, 2.3)):
                    k.box(x + 0.47 * s, y, -9.06, 0.6, h, 0.05, DARKWOOD)
                k.rod((x + 0.12 * s, 1.8, -8.98), (x + 0.12 * s, 2.6, -8.98), 0.04, GOLD, SHINY)
    for i in range(110):  # a tactile strip near the edge
        k.can(-13.75 + 0.25 * i, 0.0, 4.05, 0.06, 0.03, GOLD, n=9)
    for i in range(24):  # brackets, lamps and a gutter of the canopy
        if i % 6 == 3:
            x = -11.5 + i
            k.rod((x, 4.85, -4.2), (x, 4.3, -4.2), 0.02, INK)
            k.turn(x, 4.0, -4.2, [0.34, 0.3, 0.1, 0.03], [0, 0.1, 0.25, 0.32], "#3f6b62", SHINY)
            k.ball(x, 4.02, -4.2, 0.15, "#ffe6a0", GLOW)
    k.rod((-15, 4.98, -3.05), (15, 4.98, -3.05), 0.08, "#8f939f")
    # A timetable, a trolley with cases, posters, ballast, wires over the track.
    k.box(0, 2.9, -4.9, 2.7, 1.9, 0.14, "#2f4a7a")
    k.box(0, 2.72, -4.82, 2.5, 1.36, 0.03, INK)
    k.label(0, 3.6, -4.82, 2.3, 0.34, "ВІДПРАВЛЕННЯ", "#2f4a7a")
    for i, (text, hour) in enumerate((("ЛЬВІВ", "10:15"), ("ОДЕСА", "11:40"), ("ПОЛТАВА", "12:05"))):
        k.label(-0.45, 3.17 - 0.42 * i, -4.8, 1.3, 0.28, text, INK)
        k.label(0.85, 3.17 - 0.42 * i, -4.8, 0.62, 0.28, hour, INK)
    for x in (-1.2, 1.2):
        k.can(x, 0, -4.95, 0.06, 2.0, "#2f4a7a")
        k.solid(x, -4.95, 0.2, 0.2, 2, name="timetable post")
    P.cart(k.m, k.at(-9.6, 0, -5.4), 0.05)
    for i, c in enumerate((TEAL, GOLD)):
        P.suitcase(k.m, k.at(11.9 + 0.2 * i, 0.95 + 0.0 * i, -5.0 + 0.55 * i), 0.15 * i, colour=c, w=1.2 - 0.2 * i)
    if not winter:
        g = np.random.default_rng(2)
        for i in range(700):
            r_ = g.uniform(0.07, 0.15)
            k.soft(g.uniform(-22, 22), -0.84, 7.45 + g.uniform(-1.9, 1.9), 2 * r_, 1.4 * r_, 1.7 * r_, shade("#8f8780", 0.05 * float(g.integers(-5, 6))), R=rot(g.uniform(0, 3)), e=0.7, n=7, rows=5)
        litter(k, season, 6, 90, z=(-3, 3.5), stones=12)
    for x in (-18, 18):
        k.box(x, 3.6, 9.9, 0.3, 9, 0.3, IRON)
        k.box(x, 7.2, 8.7, 0.16, 0.16, 2.6, IRON)
    _wire(k, (-18, 7.1, 7.45), (18, 7.1, 7.45), 0.35, 0.03)
    _wire(k, (-18, 6.3, 7.45), (18, 6.3, 7.45), 0.1, 0.03)
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), seat_left=(-3.2, 0.95, -4.55, 0), seat_right=(3.2, 0.95, -4.55, 0), edge=(0, 0, 3.6, 0), door=(0, 0, -8.2, 0))


def train(m, o, yaw=0.0, cars=3, colour=BLUE):
    """Along X with its nose at +X. On the station put it at y = -0.55, z = 7.45 and move it in animate()."""
    k = Kit(m, o, yaw)
    for c in range(cars):
        x0 = -c * 9.3
        k.soft(x0, 2.35, 0, 9.0, 3.5, 2.6, colour, SHINY, e=0.17, n=33, rows=13)
        k.box(x0, 1.55, 0, 8.7, 0.35, 2.64, GOLD)
        for i in range(6):
            for z in (-1, 1):
                k.soft(x0 - 3.3 + 1.3 * i, 2.95, 1.27 * z, 0.95, 1.05, 0.1, "#31486b", GLASS, n=13, rows=9)
        for x in (-3, 3):
            for z in (-0.85, 0.85):
                k.turn(x0 + x, 0.42, z, [0.001, 0.42, 0.42, 0.001], [-0.1, -0.1, 0.1, 0.1], IRON, SHINY, R=tilt(pi / 2))
        k.box(x0, 0.7, 0, 8, 0.4, 2, IRON)
    k.soft(4.35, 3.05, 0, 0.5, 1.1, 2.1, "#31486b", GLASS)
    for z in (-0.8, 0.8):
        k.ball(4.5, 1.6, z, (0.1, 0.2, 0.2), "#fff2b8", GLOW)


@place((3.4, 3.2, 11.5), (0, 2.3, -4), 54)
def cafe(k, name="КАВ'ЯРНЯ", season="summer"):
    """Tables outside a small cafe."""
    winter = season == "winter"
    ground(k.m, "snow" if winter else "paving", 130, 130, k.o)
    building(k.m, k.at(0, 0, -7), w=13, floors=3, colour="#d98f74", shop=name, awning=(TEAL, CREAM))
    building(k.m, k.at(-12, 0, -7), w=11, floors=4, colour="#e9c48a", shop="КНИГИ", awning=(GOLD, CREAM))
    building(k.m, k.at(12, 0, -7), w=11, floors=4, colour="#a9c4b0", shop="ПОШТА", awning=(BLUE, CREAM), brick=False)
    for i in range(6):
        building(k.m, k.at(-27 + 11 * i, 0, 20), pi, w=10.5, floors=3, colour=WALLS[(i + 2) % 6], fine=False)
    spots = {}
    for i, x in enumerate((-4.6, 0.4, 5.4)):
        P.round_table(k.m, k.at(x, 0, -3.2))
        for d in (-1, 1):
            P.chair(k.m, k.at(x + 1.45 * d, 0, -3.2), -d * pi / 2, colour=(RED, TEAL, GOLD)[i])
            spots[f"seat_{'abc'[i]}{'l' if d < 0 else 'r'}"] = (x + 1.45 * d, 0.97, -3.2, -d * pi / 2)
            P.cup(k.m, k.at(x + 0.42 * d, 1.6, -3.1), colour=(CREAM, RED)[d > 0], s=1.2)
        P.bottle(k.m, k.at(x, 1.6, -3.5), s=0.6)
        if not winter:
            k.can(x, 1.6, -3.2, 0.04, 2.6, CREAM)
            P.umbrella(k.m, k.at(x, 2.35, -3.2), colour=(RED, TEAL, GOLD)[i], s=1.3)
    k.box(8.9, 0.85, -3.3, 1.1, 1.7, 0.1, DARKWOOD, R=tilt(-0.2))
    k.label(8.9, 1.05, -3.27, 1.0, 0.45, "КАВА 45", DARKWOOD, R=tilt(-0.2))
    k.solid(8.9, -3.3, 1.1, 0.5, 1.6, name="menu board")
    for x in (-7.6, 11):
        P.plant(k.m, k.at(x, 0, -4.6), h=2)
        P.street_lamp(k.m, k.at(x + 0.2, 0, 4.6), h=5)
    _planter(k, -7.7, -2.6, 1.7, season, 2)
    _planter(k, 7.9, -5.4, 1.4, season, 5)
    _bulbs(k, (-7.5, 6.2, -6.6), (7.6, 6.2, -6.6), 0.5, 24)
    _bulbs(k, (-7.4, 5.3, -6.5), (-7.4, 5.0, 4.6), 0.6, 16)
    _bulbs(k, (11.2, 5.3, -6.5), (11.2, 5.0, 4.6), 0.6, 16)
    _manhole(k, 4.1, 2.9)
    for x in (-4.6, 0.4, 5.4):  # a napkin, a sugar pot, a small vase
        k.box(x - 0.1, 1.61, -2.85, 0.3, 0.012, 0.22, CREAM, CLOTH, R=rot(0.3))
        k.turn(x + 0.2, 1.6, -3.42, [0.001, 0.06, 0.08, 0.06, 0.03, 0.001], [0, 0, 0.08, 0.12, 0.15, 0.17], "#c9ccd6", SHINY, n=17)
        k.turn(x - 0.28, 1.6, -3.38, [0.001, 0.05, 0.07, 0.03, 0.045], [0, 0, 0.09, 0.17, 0.21], BLUE, SHINY, n=17)
        P.flowers(k.m, k.at(x - 0.28, 1.7, -3.38), n=3, w=0.08, d=0.08, seed=int(x + 9), s=0.7)
    P.bird(k.m, k.at(1.9, 0, 1.3), 0.4)
    P.bird(k.m, k.at(2.7, 0, 1.8), 2.9)
    if not winter:
        litter(k, season, 8, 200, stones=24)
    return dict(left=(-6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(6, 0, 0, -pi / 2), door=(4, 0, -5.4, 0), **spots)


# ---------- rooms ----------
def _socket(k, x, y, z, switch=False):
    """A socket or a switch on the back wall."""
    k.box(x, y, z + 0.02, 0.2, 0.2, 0.04, CREAM, SHINY)
    if switch:
        k.box(x, y, z + 0.05, 0.11, 0.13, 0.03, "#ffffff", SHINY, R=tilt(0.2))
    else:
        k.can(x, y, z + 0.035, 0.07, 0.012, "#e0d8c8", R=tilt(pi / 2), n=21)
        for s in (-1, 1):
            k.can(x + 0.028 * s, y, z + 0.045, 0.011, 0.01, INK, R=tilt(pi / 2), n=9)


def _coats(k, colours=(RED, BLUE), w=1.4):
    """Hooks on a wall with a coat and a scarf; the place is the middle of the board on the wall."""
    k.box(0, 0, 0.04, w, 0.24, 0.08, WOOD)
    n = 4
    for i in range(n):
        x = (i - (n - 1) / 2) * w / n
        k.path([(x, 0, 0.08), (x, -0.06, 0.18), (x, 0.03, 0.24)], 0.022, GOLD, SHINY, bend=True)
    for i, c in enumerate(colours):
        x = (i * 2 - 1.5) * w / n
        k.turn(x, -1.45, 0.2, [0.3, 0.29, 0.25, 0.22, 0.18, 0.07], [0, 0.1, 0.6, 1.0, 1.25, 1.42], c, CLOTH, n=25)
        for s in (-1, 1):
            k.path([(x + 0.15 * s, -0.2, 0.2), (x + 0.28 * s, -0.55, 0.22), (x + 0.3 * s, -1.05, 0.24)], [0.08, 0.085, 0.07], c, CLOTH, bend=True)
        for j in range(4):
            k.ball(x, -0.42 - 0.26 * j, 0.43 + 0.018 * j, 0.026, CREAM, n=9, rows=6)
    x = 0.5 * w / n + 0.02
    for s in (0, 1):  # a striped scarf
        for j in range(9):
            k.box(x + 0.09 * s, -0.12 - 0.1 * j - 0.12 * s, 0.17 + 0.03 * s, 0.13, 0.1, 0.035, GOLD if j % 2 else CREAM, CLOTH)


def _wall_shelf(k, w=2.2, seed=0, things=("books", "plant", "jar", "clock")):
    """A plank on two brackets with things on it; the place is on the wall."""
    k.box(0, 0, 0.24, w, 0.08, 0.46, WOOD)
    for s in (-1, 1):
        k.box(s * w * 0.36, -0.2, 0.05, 0.07, 0.36, 0.07, DARKWOOD)
        k.path([(s * w * 0.36, -0.34, 0.06), (s * w * 0.36, -0.22, 0.24), (s * w * 0.36, -0.05, 0.38)], 0.03, DARKWOOD, bend=True)
    g = np.random.default_rng(seed)
    step = w / len(things)
    for i, kind in enumerate(things):
        x, y = (i - (len(things) - 1) / 2) * step, 0.04
        if kind == "books":
            q = x - 0.22
            for j in range(4):
                h, t = g.uniform(0.34, 0.5), g.uniform(0.07, 0.12)
                k.box(q, y + h / 2, 0.24, t, h, 0.3, P.BOOKS[(seed + i + j) % 8])
                k.box(q, y + h * 0.75, 0.395, t * 0.8, 0.03, 0.01, GOLD)
                q += t + 0.012
        elif kind == "plant":
            _pots(k, x, y, 0.24, 1, s=0.42, seed=seed + 2 * i)
        elif kind == "jar":
            P.jar(k.m, k.at(x, y, 0.24), s=0.75, colour=(RED, "#f0912a", "#8d63c9")[(seed + i) % 3])
        elif kind == "clock":
            P.alarm_clock(k.m, k.at(x, y, 0.24), s=0.7)
        elif kind == "globe":
            P.globe(k.m, k.at(x, y, 0.24), s=0.5)
        elif kind == "cup":
            P.cup(k.m, k.at(x, y, 0.24), 0.5, s=0.9, colour=(TEAL, RED, GOLD)[(seed + i) % 3])
        elif kind == "trophy":
            P.trophy(k.m, k.at(x, y, 0.24), s=0.5)
        elif kind == "frame":
            k.box(x, y + 0.24, 0.2, 0.44, 0.46, 0.05, GOLD, R=tilt(-0.12))
            k.box(x, y + 0.24, 0.232, 0.34, 0.36, 0.02, "#a8dfe0", R=tilt(-0.12))
            k.ball(x, y + 0.22, 0.245, (0.08, 0.09, 0.02), "#fbd9b8", n=13, rows=9)


def _paper(k, x, y, z, w=0.5, h=0.64, colour=CREAM, kind=0, a=0.0):
    """A sheet pinned to the back wall: a drawing (0 house, 1 sun, 2 tree) or lines of writing (3)."""
    g = k.sub(x, y, z, R=roll(a))
    g.box(0, 0, 0.012, w, h, 0.014, colour)
    g.ball(0, h / 2 - 0.05, 0.03, 0.028, RED, SHINY, n=11, rows=8)
    s = w / 0.5
    if kind == 0:
        g.box(0, -0.08 * s, 0.024, 0.24 * s, 0.2 * s, 0.01, "#f0a070")
        g.can(0, 0.08 * s, 0.024, 0.17 * s, 0.01, RED, R=tilt(pi / 2) @ rot(pi / 6), n=4)
    elif kind == 1:
        g.can(0, 0.02, 0.022, 0.1 * s, 0.012, GOLD, R=tilt(pi / 2), n=21)
        for i in range(8):
            c = V(cos(i * pi / 4), sin(i * pi / 4), 0)
            g.rod(V(0, 0.02, 0.024) + 0.13 * s * c, V(0, 0.02, 0.024) + 0.19 * s * c, 0.01, GOLD, n=5)
    elif kind == 2:
        g.box(0, -0.13 * s, 0.024, 0.05 * s, 0.18 * s, 0.01, WOOD)
        for q, r in ((0, 0.12), (-0.08, 0.02), (0.08, 0.02)):
            g.can(q * s, r * s, 0.024 + 0.002 * (q > 0), 0.09 * s, 0.012, "#5fa544", R=tilt(pi / 2), n=19)
    else:
        for i in range(6):
            g.box(-0.04 * (i % 2) * s, h * (0.26 - 0.11 * i), 0.022, w * (0.76 - 0.16 * (i % 2)), 0.02, 0.006, "#7f8492")


def _blocks(k, x, z, seed=0):
    """Toy bricks on the floor."""
    g = k.sub(x, 0, z)
    for i, (a, b, y) in enumerate(((0, 0, 0), (0.33, 0.05, 0), (0.15, 0.02, 0.28), (-0.4, 0.3, 0), (0.62, 0.4, 0))):
        c = (RED, GOLD, BLUE, GREEN, "#8d63c9")[(i + seed) % 5]
        q = g.sub(a, y + 0.14, b, 0.5 * i)
        q.box(0, 0, 0, 0.27, 0.27, 0.27, c)
        q.box(0, 0, 0.13, 0.19, 0.19, 0.02, CREAM)
        q.can(0, 0, 0.14, 0.055, 0.012, c, R=tilt(pi / 2), n=(3, 4, 21)[i % 3])


def _slippers(k, x, z, yaw=0.0, colour=RED):
    for s in (-1, 1):
        g = k.sub(x, 0, z, yaw).sub(0.13 * s, 0, 0.03 * s, 0.12 * s)
        g.soft(0, 0.03, 0, 0.2, 0.06, 0.5, CREAM, e=0.6)
        g.soft(0, 0.1, 0.12, 0.22, 0.15, 0.27, colour, CLOTH, e=0.8)
        g.ball(0, 0.18, 0.16, 0.05, CREAM, n=13, rows=9)


@place((1.5, 3.4, 10.5), (0, 2.3, -2), 50, "indoor")
def classroom(k, text="2 + 2 = 4", line=""):
    """The board on the back wall, the teacher in front of it, two rows of desks. Pupils look at the board or into the camera."""
    room(k, 16, 10, 5.8, "#dfe6c4", "#8fb7a0")
    P.blackboard(k.m, k.at(-0.6, 1.95, -4.98), text=text, line=line, w=6)
    P.clock(k.m, k.at(3.6, 4.4, -4.95))
    P.picture(k.m, k.at(4.3, 3.0, -4.98), w=1.3, h=1.0)
    P.picture(k.m, k.at(-5.0, 3.3, -4.98), w=1.4, h=1.0, text="АБВГД", colour=CREAM)
    P.table(k.m, k.at(4.2, 0, -3.3), w=2.4, d=1.1)
    P.globe(k.m, k.at(4.9, 1.6, -3.3), s=0.9)
    P.book(k.m, k.at(3.7, 1.6, -3.3), 0.3, s=0.8)
    P.food(k.m, k.at(4.3, 1.6, -3.1), kind="apple", s=1.1)
    P.bookshelf(k.m, k.at(6.7, 0, -4.55), w=2.2)
    P.plant(k.m, k.at(-7.2, 0, -4.2), h=2)
    for i, z in enumerate((-2.2, 0.9)):
        w = k.sub(-8.0, 1.9, z + 0.4, pi / 2)
        P.window(k.m, w.o, pi / 2 + _yaw(k), curtain=(GOLD, GOLD)[i])
    P.door(k.m, k.at(7.95, 0, -1.4), -pi / 2 + _yaw(k))
    spots = dict(teacher=(-3.4, 0, -3.6, 0.4), board=(-2.6, 0, -4.1, 2.7), middle=(0, 0, -2.6, 0), door=(6.8, 0, -1.4, -pi / 2))
    for j, z in enumerate((0.0, 3.2)):
        for i, x in enumerate((-4.4, 0, 4.4)):
            P.school_desk(k.m, k.at(x, 0, z), pi)
            P.book(k.m, k.at(x - 0.4, 1.55, z + 0.1), pi, s=0.7, open=(i + j) % 2 == 0, colour=(RED, BLUE, GREEN)[i])
            P.stool(k.m, k.at(x, 0, z + 1.05), colour=(GOLD, RED, BLUE)[i])
            spots[f"seat_{j + 1}{i + 1}"] = (x, 0.95, z + 1.05, pi)
    for i in range(7):  # an alphabet of cards over the board, drawings on the walls
        k.box(-3.0 + 0.8 * i, 4.95, -4.95, 0.6, 0.6, 0.05, (RED, GOLD, BLUE, GREEN)[i % 4])
        k.label(-3.0 + 0.8 * i, 4.95, -4.92, 0.5, 0.5, "АБВГҐДЕ"[i], (RED, GOLD, BLUE, GREEN)[i % 4])
    for i in range(6):
        _paper(k, -6.9 + 0.72 * (i % 3), 2.62 - 0.0 * i + (0.78 if i > 2 else 0), -4.98, colour=(CREAM, "#dff0f8", "#fbe6e0")[i % 3], kind=i % 3, a=0.05 * (-1) ** i)
    for x in (-3.0, 0.4, 3.8):  # long lamps
        for q in (-0.7, 0.7):
            k.rod((x, 5.8, 0.6 + q), (x, 5.32, 0.6 + q), 0.018, IRON)
        k.box(x, 5.3, 0.6, 0.42, 0.1, 2.2, CREAM)
        k.box(x, 5.23, 0.6, 0.28, 0.06, 2.05, "#fff4cf", GLOW)
    for i, z in enumerate((-1.8, 1.3)):
        radiator(k.sub(-7.95, 0, z, pi / 2), 1.9)
        _pots(k.sub(-7.72, 1.96, z, pi / 2), 0, 0, 0, 3, seed=i)
    for i in range(4):  # a pile of exercise books, pens in a mug
        k.box(4.35 + 0.015 * i, 1.63 + 0.05 * i, -3.62, 0.5, 0.045, 0.36, (GREEN, BLUE, RED, GREEN)[i], R=rot(0.12 * i))
    k.turn(3.35, 1.6, -3.65, [0.001, 0.09, 0.09, 0.075], [0, 0, 0.24, 0.24], TEAL, SHINY, n=19)
    for i in range(5):
        a = i * 1.3
        k.rod((3.35, 1.64, -3.65), (3.35 + 0.1 * cos(a), 2.06, -3.65 + 0.1 * sin(a)), 0.02, (GOLD, RED, BLUE, GREEN, GOLD)[i], n=6)
    P.backpack(k.m, k.at(-6.3, 0, 0.9), 0.5, s=0.8, colour=RED)
    P.bin(k.m, k.at(2.4, 0, -4.4), s=0.7, colour=TEAL)
    _socket(k, 2.9, 1.2, -4.82)
    return spots


def _yaw(k):
    return float(np.arctan2(k.R[0, 2], k.R[2, 2]))


@place((1.8, 3.2, 10.5), (0, 2.2, -2), 50, "indoor")
def living_room(k, scene="day", text=None):
    """A sofa, a TV, books, a rug, a window."""
    room(k, 15, 9, 5.6, "#e6c9a0", "#c98f6b")
    P.sofa(k.m, k.at(-1.2, 0, -3.3))
    P.rug(k.m, k.at(-1.2, 0, -0.8), w=5, d=2.8)
    P.table(k.m, k.at(-1.2, 0, -1.2), w=2.0, d=0.9, h=0.85)
    P.cup(k.m, k.at(-0.8, 0.85, -1.1), 0.6, s=1.2)
    P.book(k.m, k.at(-1.7, 0.85, -1.2), 0.3, s=0.7, colour=TEAL)
    P.window(k.m, k.at(-1.2, 2.5, -4.48), w=2.6, h=2.0, scene=scene, curtain=TEAL)
    P.floor_lamp(k.m, k.at(1.9, 0, -3.7))
    P.bookshelf(k.m, k.at(4.0, 0, -4.05), w=2.4)
    P.plant(k.m, k.at(-4.4, 0, -3.7), h=2.2)
    P.picture(k.m, k.at(-4.4, 3.8, -4.48), w=1.2, h=0.9)
    P.clock(k.m, k.at(1.6, 4.4, -4.45), r=0.42)
    P.cupboard(k.m, k.at(6.6, 0, -1.5), -pi / 2 + _yaw(k), w=2.8, h=1.1, d=0.9, colour=WOOD)
    P.tv(k.m, k.at(6.6, 1.12, -1.5), -pi / 2 + _yaw(k), text=text)
    P.door(k.m, k.at(-7.45, 0, -1.6), pi / 2 + _yaw(k), colour=WOOD)
    P.sofa(k.m, k.at(-5.4, 0, 0.9), pi / 2 + _yaw(k), w=2.0, colour=GOLD, pillows=())
    P.ceiling_lamp(k.m, k.at(-1.2, 5.6, -1.4), drop=0.7, colour=RED)
    P.cat(k.m, k.at(3.2, 0, -2.2), 0.5, colour="#e0913f")
    _wall_shelf(k.sub(4.0, 4.55, -4.46), 2.0, 1, ("trophy", "frame", "plant"))
    for x, y, w, h, i in ((-5.5, 3.5, 0.7, 0.9, 0), (-6.35, 3.9, 0.7, 0.7, 1), (-6.35, 3.0, 0.7, 0.8, 2)):
        P.picture(k.m, k.at(x, y, -4.48), w=w, h=h, colour=("#f4b6c8", "#8fd0f5", "#c9e0a0")[i], frame=(WOOD, GOLD, DARKWOOD)[i])
    # A cabinet with a radio, a box of toys, slippers, a basket of yarn, coats by the door.
    P.cupboard(k.m, k.at(-6.4, 0, -3.95), w=1.5, h=1.3, d=0.9, colour="#a9713f")
    g = k.sub(-6.4, 1.32, -3.9)
    g.soft(0, 0.27, 0, 0.98, 0.54, 0.38, WOOD, e=0.25)
    g.can(-0.24, 0.27, 0.19, 0.17, 0.02, "#e8d6b0", CLOTH, R=tilt(pi / 2))
    g.path([(-0.24 + 0.18 * cos(a), 0.27 + 0.18 * sin(a), 0.2) for a in np.linspace(0, 2 * pi, 25)], 0.018, GOLD, SHINY, n=7)
    g.box(0.22, 0.36, 0.19, 0.36, 0.14, 0.03, "#ffe6a0", GLOW)
    for i in range(3):
        g.can(0.1 + 0.13 * i, 0.16, 0.2, 0.04, 0.05, CREAM, SHINY, R=tilt(pi / 2), n=15)
    g.rod((0.38, 0.5, -0.1), (0.62, 1.05, -0.1), 0.012, "#c9ccd6", SHINY, n=6)
    P.basket(k.m, k.at(2.7, 0, -3.5), kind=None, s=0.9)
    for i, (x, z, c) in enumerate(((2.55, -3.55, RED), (2.85, -3.45, TEAL), (2.7, -3.3, GOLD))):  # yarn
        k.ball(x, 0.5, z, 0.19, c, CLOTH)
        for j in range(5):
            q = rot(j * 0.6 + i) @ tilt(0.5 * j)
            k.path([V(x, 0.5, z) + q @ V(0.19 * cos(a), 0.19 * sin(a), 0) for a in np.linspace(0, 2 * pi, 17)], 0.012, shade(c, -0.15), n=5)
    _slippers(k, -3.3, -1.9, 0.4)
    _blocks(k, 2.2, -0.9)
    _coats(k.sub(-7.44, 3.4, 1.3, pi / 2), (BLUE, "#a9713f"))
    k.box(-1.45, 0.9, -1.45, 0.14, 0.05, 0.42, INK, R=rot(0.5))  # the remote
    for i in range(6):
        k.can(-1.49 + 0.06 * (i % 2) + 0.03 * (i // 2), 0.92, -1.52 + 0.07 * (i // 2), 0.017, 0.012, (RED, CREAM)[i > 0], n=9)
    _socket(k, 0.75, 0.75, -4.46)
    _socket(k, 2.9, 2.3, -4.46, switch=True)
    return dict(left=(-3.6, 0, 1.4, pi / 2), middle=(0.8, 0, 1.0, 0), right=(4.2, 0, 1.0, -pi / 2), door=(-6.4, 0, -1.6, pi / 2),
                seat_left=(-2.1, 0.97, -2.95, 0), seat_right=(-0.3, 0.97, -2.95, 0), seat_armchair=(-5.1, 0.97, 0.9, pi / 2))


@place((1.8, 3.2, 10.5), (0.2, 2.2, -2), 50, "indoor")
def kitchen(k, scene="day"):
    """Units, a stove, a fridge along the wall, a table in the middle."""
    room(k, 14, 9, 5.6, "#f0dfb8", floor="tiles", beams="#8a5a38")
    k.box(0, 2.5, -4.42, 13.8, 1.2, 0.06, "#bfd9d2", BRICK)
    for i, x in enumerate((-4.6, -3.0, -1.4, 1.8, 3.4)):
        P.cupboard(k.m, k.at(x, 0, -3.75), sink=i == 1)
        if i in (0, 3, 4):
            P.cupboard(k.m, k.at(x, 3.3, -4.05), h=1.4, d=0.8, top=None)
    P.stove(k.m, k.at(0.2, 0, -3.75))
    P.pot(k.m, k.at(-0.2, 2.02, -4.0), s=0.8, colour=RED)
    P.fridge(k.m, k.at(5.4, 0, -3.65))
    P.window(k.m, k.at(-2.2, 3.05, -4.46), w=2.0, h=1.7, scene=scene, curtain=RED)
    P.jar(k.m, k.at(-4.9, 1.98, -4.0), s=0.9)
    P.jar(k.m, k.at(-4.4, 1.98, -4.05), s=0.9, colour="#f0912a")
    P.bread(k.m, k.at(1.7, 1.98, -3.7), 0.4)
    P.plant(k.m, k.at(3.7, 1.98, -3.9), h=0.8)
    P.table(k.m, k.at(0.2, 0, -0.4), w=3.2, d=1.6, cloth="#f6efe2")
    P.basket(k.m, k.at(0.2, 1.62, -0.6), kind="apple", s=0.8)
    P.cup(k.m, k.at(-0.8, 1.62, -0.2), s=1.2)
    P.cup(k.m, k.at(1.2, 1.62, -0.2), 2.8, s=1.2, colour=TEAL)
    spots = {}
    for n, d in (("left", -1), ("right", 1)):
        P.chair(k.m, k.at(0.2 + 2.2 * d, 0, -0.4), -d * pi / 2 + _yaw(k))
        spots["seat_" + n] = (0.2 + 2.2 * d, 0.97, -0.4, -d * pi / 2)
    P.ceiling_lamp(k.m, k.at(0.2, 5.6, -0.6), drop=0.9, colour=GOLD)
    P.door(k.m, k.at(-6.95, 0, -0.8), pi / 2 + _yaw(k), colour=WOOD)
    P.clock(k.m, k.at(0.2, 4.93, -3.75), r=0.33)
    k.rod((-1.0, 3.35, -4.3), (2.5, 3.35, -4.3), 0.03, GOLD, SHINY)  # a rail with ladles, pans and towels
    for i, x in enumerate((-0.8, -0.45, 1.05, 1.4, 1.75)):
        k.path([(x, 3.37, -4.3), (x, 3.42, -4.27), (x, 3.36, -4.24), (x, 3.28, -4.27)], 0.012, GOLD, n=5)
        if i % 2 == 0:
            k.rod((x, 3.28, -4.27), (x, 2.75, -4.27), 0.022, "#c9ccd6", SHINY)
            k.ball(x, 2.68, -4.25, (0.12, 0.1, 0.07), "#c9ccd6", SHINY)
        else:
            k.box(x, 3.05, -4.27, 0.05, 0.4, 0.03, DARKWOOD)
            k.can(x, 2.72, -4.29, 0.16, 0.05, IRON, R=tilt(pi / 2), n=25)
    k.box(0.2, 5.0, -4.1, 1.7, 1.2, 0.7, "#8f939f")  # the hood
    k.soft(0.2, 4.35, -4.0, 1.8, 0.35, 0.95, "#c9ccd6", SHINY, e=0.3)
    for x, c in ((-3.45, RED), (-1.4, TEAL)):  # tea towels
        k.box(x, 1.35, -2.99, 0.4, 0.62, 0.025, CREAM, CLOTH)
        for j in range(3):
            k.box(x, 1.12 + 0.07 * j, -2.973, 0.4, 0.03, 0.005, c, CLOTH)
    _pots(k, -2.2, 2.92, -4.22, 3, gap=0.5, s=0.42)
    k.box(2.5, 1.99, -3.6, 0.8, 0.05, 0.5, "#c98f55")  # a board, a knife, sliced tomato
    k.box(2.72, 2.03, -3.5, 0.34, 0.012, 0.07, "#dfe3ea", SHINY)
    k.box(2.98, 2.035, -3.5, 0.2, 0.035, 0.05, DARKWOOD)
    for i in range(4):
        k.can(2.25 + 0.11 * i, 2.02, -3.65, 0.09, 0.025, RED, R=roll(-0.4 * (i > 0)), n=21)
        k.can(2.25 + 0.11 * i, 2.03, -3.65, 0.065, 0.028, "#ff8a6a", R=roll(-0.4 * (i > 0)), n=17)
    P.bottle(k.m, k.at(3.1, 1.98, -4.05), s=0.9, colour="#e0b030")
    for i in range(5):  # onions on a string
        k.ball(-5.75 + 0.05 * (-1) ** i, 4.0 - 0.24 * i, -4.28, (0.13, 0.12, 0.13), "#b5622e", SHINY)
    k.path([(-5.75, 4.5, -4.35), (-5.72, 3.5, -4.3), (-5.75, 2.9, -4.3)], 0.02, "#d9b87a")
    _paper(k, 5.1, 2.9, -2.92, 0.36, 0.44, kind=1, a=0.08)
    _paper(k, 5.6, 3.1, -2.92, 0.36, 0.44, "#dff0f8", 3, -0.05)
    P.bin(k.m, k.at(-6.1, 0, -3.8), s=0.75, colour=GREEN)
    P.broom(k.m, k.at(6.5, 0, -4.1), 0.2)
    P.rug(k.m, k.at(-3.0, 0, -2.2), w=1.8, d=0.9)
    return dict(left=(-4, 0, 1.6, pi / 2), middle=(0.2, 0, 1.6, 0), right=(4, 0, 1.6, -pi / 2), stove=(0.2, 0, -2.3, pi), fridge=(5.2, 0, -1.9, pi), sink=(-3.0, 0, -2.3, pi), door=(-5.9, 0, -0.8, pi / 2), **spots)


@place((1.4, 3.2, 10.5), (0, 2.1, -2), 50, "indoor")
def bedroom(k, scene="night"):
    """A bed, a wardrobe, a desk with a lamp, toys."""
    room(k, 14, 9, 5.6, "#a9bcd9", "#7f95bd")
    P.bed(k.m, k.at(-2.6, 0, -1.9))
    P.window(k.m, k.at(0.7, 2.2, -4.46), scene=scene, curtain="#8d63c9")
    P.wardrobe(k.m, k.at(4.9, 0, -3.9))
    P.table(k.m, k.at(0.9, 0, -3.6), w=2.4, d=1.2)
    P.chair(k.m, k.at(0.9, 0, -2.4), pi, colour=WOOD)
    P.desk_lamp(k.m, k.at(1.7, 1.6, -3.7))
    P.laptop(k.m, k.at(0.7, 1.6, -3.6))
    P.cupboard(k.m, k.at(-4.6, 0, -3.8), w=1.1, h=1.2, d=1.0, colour=WOOD)
    P.alarm_clock(k.m, k.at(-4.6, 1.2, -3.7))
    P.rug(k.m, k.at(1.2, 0, 0.2), w=4, d=2.4, colours=("#8d63c9", CREAM, GOLD))
    P.picture(k.m, k.at(-2.6, 3.7, -4.48), w=1.5, h=1.0)
    P.ball(k.m, k.at(3.0, 0, -3.4), 0.4)
    P.gift(k.m, k.at(5.7, 0, -0.6), 0.2, s=0.7)
    P.door(k.m, k.at(-6.95, 0, -0.4), pi / 2 + _yaw(k), colour=CREAM, frame=WOOD)
    P.bookshelf(k.m, k.at(6.6, 0, 1.4), -pi / 2 + _yaw(k), w=2.0, h=3.2)
    _wall_shelf(k.sub(-4.9, 3.0, -4.46), 1.7, 3, ("books", "plant"))
    _wall_shelf(k.sub(3.0, 3.3, -4.46), 1.5, 5, ("globe", "books"))
    _bulbs(k, (-6.8, 5.1, -4.3), (-0.6, 5.1, -4.3), 0.3, 14)
    _bulbs(k, (-0.6, 5.1, -4.3), (6.8, 5.1, -4.3), 0.3, 16)
    for i in range(3):
        _paper(k, 2.55 + 0.6 * i, 2.35 + 0.1 * (i % 2), -4.46, colour=(CREAM, "#fbe6e0", "#dff0f8")[i], kind=(1, 2, 0)[i], a=0.08 * (i - 1))
    # A teddy bear on the bed, toys, slippers, a rucksack, stars on the ceiling lamp.
    g = k.sub(-3.45, 1.32, -3.2, 0.25, s=0.75)
    fur = "#b9793f"
    g.ball(0, 0.28, 0, (0.3, 0.32, 0.26), fur)
    g.ball(0, 0.26, 0.17, (0.18, 0.21, 0.12), "#e2b983")
    g.ball(0, 0.8, 0.02, (0.28, 0.26, 0.25), fur)
    g.ball(0, 0.73, 0.23, (0.13, 0.1, 0.09), "#e2b983")
    g.ball(0, 0.78, 0.31, (0.045, 0.035, 0.03), INK, SHINY)
    for q in (-1, 1):
        g.ball(0.21 * q, 1.02, 0, (0.1, 0.1, 0.06), fur)
        g.ball(0.21 * q, 1.02, 0.04, (0.06, 0.06, 0.04), "#e2b983")
        g.ball(0.1 * q, 0.86, 0.25, 0.03, INK, SHINY)
        g.path([(0.24 * q, 0.5, 0.05), (0.38 * q, 0.32, 0.12), (0.36 * q, 0.16, 0.2)], [0.1, 0.1, 0.08], fur, bend=True)
        g.path([(0.17 * q, 0.1, 0.1), (0.26 * q, 0.09, 0.42)], [0.13, 0.12], fur)
        g.ball(0.265 * q, 0.1, 0.53, (0.1, 0.11, 0.03), "#e2b983")
    g.path([(-0.13, 0.55, 0.24), (0, 0.55, 0.27), (0.13, 0.55, 0.24)], [0.07, 0.03, 0.07], RED)
    _blocks(k, 3.0, -1.4, 2)
    _slippers(k, -0.6, -1.5, 0.5, "#8d63c9")
    P.backpack(k.m, k.at(2.55, 0, -4.0), 0.2, s=0.8, colour=TEAL)
    P.ceiling_lamp(k.m, k.at(0.4, 5.6, -0.6), drop=0.5, colour="#8d63c9")
    _socket(k, -0.55, 0.8, -4.46)
    return dict(left=(-4.6, 0, 1.4, pi / 2), middle=(0.8, 0, 0.8, 0), right=(3.6, 0, 1.0, -pi / 2), seat_bed=(-1.55, 1.12, -0.6, pi / 2), seat_desk=(0.9, 0.97, -2.4, pi), wardrobe=(4.9, 0, -2.3, pi), door=(-5.9, 0, -0.4, pi / 2))


@place((2.0, 3.4, 11), (0, 2.3, -2), 52, "indoor")
def shop(k, name="ПРОДУКТИ"):
    """A grocery: shelves along the wall, a till, boxes of vegetables."""
    room(k, 18, 10, 6, "#dfe9ea", floor="floor", trim=TEAL)
    k.box(0, 5.2, -4.85, 6.4, 0.95, 0.12, RED)
    k.label(0, 5.2, -4.78, 6.0, 0.8, name, RED)
    for i, x in enumerate((-5.6, -1.9, 1.8)):
        shelf(k.sub(x, 0, -4.4), seed=i)
    P.fridge(k.m, k.at(4.9, 0, -4.2), open=0.0)
    P.fridge(k.m, k.at(6.5, 0, -4.2), colour="#c7dcea")
    for i, kind in enumerate(("apple", "tomato", "potato", "orange")):
        k.box(-5.9 + 1.5 * i, 0.45, -2.0, 1.36, 0.9, 1.0, TEAL, PLANKS)
        P.crate(k.m, k.at(-5.9 + 1.5 * i, 0.9, -2.0), kind=kind, w=1.3, d=0.95, h=0.4)
        k.label(-5.9 + 1.5 * i, 0.5, -1.49, 1.1, 0.42, ("29 грн", "54 грн", "14 грн", "63 грн")[i], TEAL)
        k.solid(-5.9 + 1.5 * i, -2.0, 1.36, 1.0, 0.9, name="vegetable box")
    counter(k.sub(4.9, 0, -1.4))
    P.shopping_cart(k.m, k.at(0.9, 0, -2.2), 0.15, kind="orange")
    P.door(k.m, k.at(-8.95, 0, 0.4), pi / 2 + _yaw(k), colour="#9fc7d6", frame=IRON)
    for x in (-5.0, 0, 5.0):  # long lamps
        for q in (-0.9, 0.9):
            k.rod((x, 6, -0.4 + q), (x, 5.6, -0.4 + q), 0.018, IRON)
        k.box(x, 5.56, -0.4, 0.46, 0.1, 2.8, CREAM)
        k.box(x, 5.49, -0.4, 0.3, 0.06, 2.6, "#fff4cf", GLOW)
    # Offers on the wall, baskets by the door, crates of bottles, a stand with crisps, bread on the counter.
    for i, (x, text) in enumerate(((-6.6, "-30%"), (7.4, "1+1"))):
        k.can(x, 5.15, -4.88, 0.5, 0.05, GOLD, R=tilt(pi / 2) @ rot(0.2), n=14)
        k.can(x, 5.15, -4.84, 0.42, 0.03, RED, R=tilt(pi / 2), n=33)
        k.label(x, 5.15, -4.8, 0.62, 0.36, text, RED)
    for i in range(5):  # nested baskets
        k.soft(-7.6, 0.16 + 0.12 * i, -3.6, 0.95, 0.14, 0.7, (RED, shade(RED, 0.1))[i % 2], SHINY, e=0.25)
    k.path([(-8.0, 0.75, -3.6), (-7.9, 1.1, -3.6), (-7.3, 1.1, -3.6), (-7.2, 0.75, -3.6)], 0.03, IRON, bend=True)
    k.solid(-7.6, -3.6, 0.95, 0.7, 0.9, name="shop baskets")
    g = k.sub(7.7, 0, -1.6, -0.5)
    g.can(0, 0, 0, 0.42, 0.06, IRON)
    g.can(0, 0.05, 0, 0.05, 2.7, IRON)
    for j in range(3):
        g.path([(0.44 * cos(a), 0.55 + 0.75 * j, 0.44 * sin(a)) for a in np.linspace(0, 2 * pi, 25)], 0.022, IRON, n=6)
        for i in range(7):
            a = i * 2 * pi / 7
            q = g.sub(0.42 * cos(a), 0.42 + 0.75 * j, 0.42 * sin(a), pi / 2 - a)
            c = P.BOOKS[(i + 2 * j) % 8]
            q.soft(0, 0.0, 0.04, 0.32, 0.46, 0.16, c, SHINY, e=0.5)
            q.ball(0, 0, 0.11, (0.09, 0.1, 0.02), GOLD, n=13, rows=9)
            for e in (-1, 1):
                q.box(0, 0.23 * e, 0.04, 0.3, 0.05, 0.02, shade(c, 0.35))
    g.solid(0, 0, 1.1, 1.1, 2.7, name="crisps stand")
    P.basket(k.m, k.at(3.6, 1.59, -1.5), 0.2, kind=None, s=0.75)
    for i in range(3):
        P.bread(k.m, k.at(3.48 + 0.13 * i, 1.78 + 0.05 * (i % 2), -1.52 + 0.08 * i), 0.9 + 0.3 * i, s=0.55)
    P.stool(k.m, k.at(6.2, 0, -3.0), colour=TEAL)
    return dict(left=(-5, 0, 0.8, pi / 2), middle=(0, 0, 0.6, 0), right=(3, 0, 0.6, pi / 2), seller=(4.9, 0, -2.75, 0), buyer=(4.9, 0, 0.2, pi), door=(-7.8, 0, 0.4, pi / 2))


def shelf(k, w=3.4, h=3.9, seed=0):
    """A shop rack full of goods, with price tags."""
    r = np.random.default_rng(seed)
    k.box(0, h / 2, -0.4, w, h, 0.06, "#c9ccd6")
    for x in (-w / 2, w / 2):
        k.box(x, h / 2, 0, 0.09, h, 0.86, "#8f939f")
    k.box(0, h + 0.1, 0.02, w + 0.1, 0.24, 0.9, (RED, TEAL, BLUE)[seed % 3])
    for j in range(4):
        y = 0.18 + j * 0.98
        k.box(0, y, 0, w, 0.07, 0.86, "#e6e8ee")
        k.box(0, y, 0.44, w, 0.13, 0.03, (RED, GOLD, TEAL, BLUE)[j])
        for i in range(5):  # price tags
            q = -w / 2 + w * (i + 0.5) / 5
            k.box(q, y, 0.462, 0.26, 0.15, 0.015, CREAM)
            k.box(q, y + 0.02, 0.471, 0.17, 0.03, 0.005, INK)
            k.box(q - 0.02, y - 0.035, 0.471, 0.12, 0.015, 0.005, RED)
        x = -w / 2 + 0.2
        while x < w / 2 - 0.4:
            kind, c = r.integers(5), P.BOOKS[r.integers(8)]
            for q in range(2):
                if x > w / 2 - 0.25:
                    break
                if kind == 0:  # tins, two high
                    for b in range(2 if q or j % 2 else 1):
                        t = y + 0.035 + 0.37 * b
                        k.turn(x + 0.15, t, 0.12, [0.001, 0.135, 0.145, 0.135, 0.135, 0.145, 0.135, 0.12, 0.001], [0, 0, 0.015, 0.03, 0.33, 0.345, 0.36, 0.35, 0.35], "#c9ccd6", SHINY, n=21)
                        k.can(x + 0.15, t + 0.05, 0.12, 0.139, 0.26, c, n=21)
                        k.can(x + 0.15, t + 0.13, 0.12, 0.142, 0.1, CREAM, n=21)
                    x += 0.33
                elif kind == 1:  # a box with a picture
                    k.box(x + 0.2, y + 0.35, 0.1, 0.36, 0.62, 0.3, c)
                    k.box(x + 0.2, y + 0.38, 0.255, 0.28, 0.26, 0.01, CREAM)
                    k.can(x + 0.2, y + 0.37, 0.262, 0.085, 0.01, GOLD, R=tilt(pi / 2), n=19)
                    k.box(x + 0.2, y + 0.57, 0.255, 0.26, 0.05, 0.01, shade(c, 0.45))
                    k.box(x + 0.2, y + 0.15, 0.255, 0.2, 0.03, 0.01, shade(c, 0.45))
                    x += 0.41
                elif kind == 2:
                    P.bottle(k.m, k.at(x + 0.16, y + 0.03, 0.12), s=0.85, colour=shade(c, -0.1))
                    x += 0.34
                elif kind == 3:
                    P.jar(k.m, k.at(x + 0.19, y + 0.03, 0.12), s=0.95, colour=c)
                    x += 0.4
                else:  # a paper bag with a folded top
                    k.soft(x + 0.2, y + 0.29, 0.1, 0.36, 0.52, 0.28, c, e=0.35)
                    k.box(x + 0.2, y + 0.57, 0.1, 0.32, 0.09, 0.07, shade(c, 0.2))
                    k.ball(x + 0.2, y + 0.27, 0.235, (0.12, 0.13, 0.02), CREAM, n=17, rows=11)
                    x += 0.42
    k.solid(0, 0, w, 0.9, h, name="shop shelf")


def counter(k, w=3.4, colour=RED):
    """A shop counter with a till: the seller behind it at z = -1.35."""
    k.box(0, 0.78, 0, w, 1.44, 1.1, colour, PLANKS)
    k.box(0, 0.1, 0.02, w + 0.06, 0.2, 1.16, shade(colour, -0.3))
    n = round(w / 0.85)
    for i in range(n):  # panels on the buyer's side
        x = (i - (n - 1) / 2) * w / n
        k.box(x, 0.82, 0.565, w / n - 0.12, 1.0, 0.05, shade(colour, 0.12))
        k.box(x, 0.82, 0.59, w / n - 0.3, 0.8, 0.03, shade(colour, -0.06))
    k.box(0, 1.54, 0, w + 0.2, 0.1, 1.3, WOOD)
    k.box(0, 1.46, 0.02, w + 0.1, 0.07, 1.22, DARKWOOD)
    k.box(0.9, 1.67, -0.1, 0.86, 0.16, 0.74, "#474b5a", SHINY)
    k.box(0.9, 1.67, 0.275, 0.76, 0.1, 0.02, "#3b3f4c")
    k.box(0.9, 1.9, -0.2, 0.74, 0.3, 0.5, "#5a5f70", SHINY)
    for i in range(12):  # keys on the seller's side
        k.box(0.68 + 0.15 * (i % 4), 2.06, -0.42 + 0.12 * (i // 4), 0.11, 0.05, 0.085, (CREAM, CREAM, GOLD, RED)[i % 4])
    k.can(0.9, 2.05, -0.06, 0.04, 0.16, IRON)
    k.box(0.9, 2.34, -0.06, 0.66, 0.4, 0.1, INK, SHINY)
    k.label(0.9, 2.34, -0.005, 0.56, 0.3, "0.00", INK)
    k.box(1.28, 1.78, 0.35, 0.16, 0.38, 0.012, "#fdfbf4", CLOTH, R=tilt(-0.25))
    P.scales(k.m, k.at(-0.8, 1.59, 0))
    k.turn(0.12, 1.59, 0.25, [0.001, 0.16, 0.2, 0.2, 0.17], [0, 0, 0.05, 0.22, 0.23], GOLD, SHINY, n=25)
    for i in range(9):  # sweets in a bowl
        a = 2.4 * i
        k.ball(0.12 + 0.024 * i**0.7 * cos(a) * 1.4, 1.84 - 0.004 * i, 0.25 + 0.024 * i**0.7 * sin(a) * 1.4, 0.055, (RED, TEAL, CREAM, "#8d63c9")[i % 4], SHINY, n=11, rows=8)
    k.solid(0, 0, w, 1.1, 1.8, name="counter")


@place((1.8, 3.3, 10.5), (0, 2.2, -2), 50, "indoor")
def office(k, scene="day"):
    """Two desks with computers, a flipchart, a big window."""
    room(k, 16, 9, 5.6, "#c9d6dc", "#8fa6b5", floor="floor")
    for x in (-3.4, 0.2):
        P.window(k.m, k.at(x, 2.0, -4.46), w=2.8, h=2.5, scene=scene)
    spots = {}
    for i, x in enumerate((-3.6, 1.0)):
        P.table(k.m, k.at(x, 0, -2.0), w=2.8, d=1.3, colour="#e6ddcf")
        P.computer(k.m, k.at(x - 0.3, 1.6, -2.0), pi)
        P.office_chair(k.m, k.at(x - 0.3, 0, -3.25), colour=(BLUE, RED)[i])
        P.paper_cup(k.m, k.at(x + 0.85, 1.6, -1.8))
        spots[f"seat_{i + 1}"] = (x - 0.3, 0.97, -3.2, 0)
    P.flipchart(k.m, k.at(4.6, 0, -3.0), text="ПЛАН", line="1. КАВА")
    P.bookshelf(k.m, k.at(6.9, 0, -4.05), w=1.8, colour="#e6ddcf")
    P.plant(k.m, k.at(-7.0, 0, -3.6), h=2.4)
    P.clock(k.m, k.at(3.1, 4.5, -4.45))
    P.door(k.m, k.at(7.95, 0, -0.6), -pi / 2 + _yaw(k), colour="#e6ddcf", frame=IRON)
    P.bin(k.m, k.at(-1.5, 0, -2.4), s=0.8, colour=IRON)
    for i, x in enumerate((-3.4, 0.2)):
        radiator(k.sub(x, 0, -4.44), 2.0)
        _pots(k, x + 0.85, 2.08, -4.2, 2, seed=i + 1, s=0.38)
    k.box(-1.6, 3.4, -4.44, 0.72, 1.1, 0.05, WOOD)  # a cork board
    k.box(-1.6, 3.4, -4.41, 0.6, 0.98, 0.03, "#c99a62", PLASTER)
    for i, (x, y) in enumerate(((-1.73, 3.66), (-1.45, 3.62), (-1.72, 3.28), (-1.45, 3.2))):
        k.box(x, y, -4.385 + 0.002 * i, 0.21, 0.22, 0.012, (GOLD, "#f4b6c8", "#a8dfe0", CREAM)[i], R=roll(0.1 * (-1) ** i))
        k.ball(x, y + 0.08, -4.37, 0.02, RED, n=9, rows=6)
    for x in (-3.6, 1.0):  # each desk: papers, pens, a tray, a small plant
        for i in range(3):
            k.box(x - 1.12 + 0.02 * i, 1.61 + 0.012 * i, -1.85, 0.36, 0.01, 0.48, "#fbfaf4", R=rot(0.12 * i))
        k.turn(x + 1.15, 1.6, -2.25, [0.001, 0.08, 0.08, 0.065], [0, 0, 0.22, 0.22], IRON, n=17)
        for i in range(4):
            k.rod((x + 1.15, 1.64, -2.25), (x + 1.15 + 0.09 * cos(1.6 * i), 2.0, -2.25 + 0.09 * sin(1.6 * i)), 0.016, (RED, BLUE, GOLD, INK)[i], n=6)
        _pots(k, x - 1.1, 1.6, -2.4, 1, s=0.42, seed=int(x + 9))
        for i in range(2):  # drawers under the desk
            k.box(x + 1.0, 0.42 + 0.52 * i, -2.0, 0.62, 0.48, 0.95, "#c9ccd6")
            k.box(x + 1.0, 0.5 + 0.52 * i, -1.51, 0.26, 0.05, 0.05, IRON)
    for x in (-3.6, 1.0):
        k.rod((x, 5.6, -1.6), (x, 4.95, -1.6), 0.02, INK)
        k.box(x, 4.92, -1.6, 2.2, 0.1, 0.3, INK)
        k.box(x, 4.86, -1.6, 2.05, 0.05, 0.2, "#fff4cf", GLOW)
    # A water cooler, a coat stand, boxes of files.
    g = k.sub(5.75, 0, -4.0)
    g.box(0, 0.75, 0, 0.6, 1.5, 0.6, CREAM)
    g.box(0, 1.1, 0.3, 0.42, 0.36, 0.03, "#c9ccd6")
    for s, c in ((-1, BLUE), (1, RED)):
        g.box(0.1 * s, 1.32, 0.34, 0.07, 0.1, 0.09, c)
    g.turn(0, 1.5, 0, [0.12, 0.13, 0.27, 0.28, 0.265, 0.28, 0.27, 0.1, 0.001], [0, 0.1, 0.22, 0.45, 0.5, 0.55, 0.85, 0.95, 0.96], "#9fd4ee", GLASS)
    g.solid(0, 0, 0.6, 0.6, 2.4, name="water cooler")
    _socket(k, 2.2, 0.8, -4.46)
    _socket(k, 7.4, 2.3, -4.46, switch=True)
    P.rug(k.m, k.at(0, 0, 1.0), w=4.6, d=2.8, colours=("#5f7f96", "#c9d6dc", GOLD))
    return dict(left=(-4, 0, 1.0, pi / 2), middle=(0, 0, 1.0, 0), right=(4, 0, 0.6, -pi / 2), flipchart=(3.1, 0, -2.4, 0.5), door=(6.8, 0, -0.6, -pi / 2), **spots)


from .places_more import *  # noqa: E402,F401,F403  the second half of the sets; it needs the parts above


from .places_big import *  # noqa: E402, F403


from .places_extra import *  # noqa: E402, F403
