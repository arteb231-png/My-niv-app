"""Large sets for a whole film in one take: a town, a village, a park with a lake, a sea front, a fortress, a valley, a house, a school, a mall.

They are 70-150 units across. Like all places they keep a lane along X at z = 0, and ROUTES[name] is a tested walk through the set:

    way = Route(places.route("town"), start=0.5)      # engine.animation.Route
    Shot("tour", 0, way.camera(0, 40), light="day", shadow=("follow", 46))
"""

from math import cos, pi, sin

import numpy as np
from scipy.ndimage import gaussian_filter1d

from . import props as P
from .core import V, rot, tilt
from .kit import BRICK, CEILING, CLOTH, GLASS, GLOW, GROUND, GROUNDS, PAPER, PLANKS, PLASTER, SHINY, TILES, WATER, ink, shade
from .places import (
    LEAVES, WALLS, _blocks, _board, _bulbs, _curb, _manhole, _paper, _planter, _pots, _shopfront, _tree, _wall_shelf, _window, _yaw,
    boat, building, fountain, ground, lawn, litter, lounger, place, radiator, train,
)
from .places_more import GREY, STEEL, STONE, WALK, WHITE, _battlements, _frame, _peak, _strip_light, _tiles
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD

ROUTES = {}
PALE = "#c8c2ba"


def route(name, o=(0, 0, 0), yaw=0.0):
    """The tested walk through a large place, for engine.animation.Route. Pass the same o and yaw as to the place."""
    return [tuple(np.asarray(o, float) + rot(yaw) @ V(q[0], q[1] if len(q) == 3 else 0, q[-1])) for q in ROUTES[name]]


def _put(k, f, x, z, yaw=0.0, y=0.0, s=1.0, **options):
    """A prop in the coordinates of the kit, turned and sized with it."""
    return f(k.m, k.at(x, y, z), yaw + _yaw(k), s * k.s, **options)


def _way(points, step=0.6, soft=1.4):
    """A line with round corners through (x, z) points."""
    p = np.array([q if len(q) == 2 else (q[0], q[2]) for q in points], float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    u = np.linspace(0, s[-1], max(8, int(s[-1] / step)))
    q = np.stack([np.interp(u, s, p[:, i]) for i in (0, 1)], 1)
    out = gaussian_filter1d(q, soft / step, axis=0, mode="nearest")
    if np.linalg.norm(p[0] - p[-1]) < 1e-6:
        out = gaussian_filter1d(q[:-1], soft / step, axis=0, mode="wrap")
        out = np.r_[out, out[:1]]
    else:
        out[0], out[-1] = p[0], p[-1]
    return out


def _trail(k, points, w, kind, height=None, y=0.035, edge=None, seed=0):
    """A path of any shape laid on the ground; edge is the colour of the stones along it."""
    q = _way(points)
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    side = np.stack((-d[:, 1], d[:, 0]), 1)
    r = np.random.default_rng(seed)
    u = np.linspace(-0.5, 0.5, 5)
    p = q[:, None] + side[:, None] * (u * w)[None, :, None]
    h = 0 * p[..., 0] if height is None else height(p[..., 0], p[..., 1])
    v = np.stack((p[..., 0], h + y, p[..., 1]), 2) @ k.R.T + k.o
    n = np.broadcast_to(V(0, 1, 0), v.shape)
    if height is not None:  # lean with the ground, or the soft shade takes a slope for a corner
        e = 0.3
        n = np.stack((height(p[..., 0] - e, p[..., 1]) - height(p[..., 0] + e, p[..., 1]), 0 * h + 2 * e, height(p[..., 0], p[..., 1] - e) - height(p[..., 0], p[..., 1] + e)), 2)
        n = n / np.linalg.norm(n, axis=2)[..., None] @ k.R.T
    if kind == "snow":
        k.m.add(v, 20, n=n, closed=False)
    else:
        k.m.add(v, GROUND, GROUNDS.index(kind), n=n, closed=False)
    if edge:
        for s in (-1, 1):
            for i in range(0, len(q)):
                a, b = q[i] + side[i] * s * (w / 2 + r.normal(0, 0.05))
                t = r.uniform(0.1, 0.22)
                e = 0.0 if height is None else float(height(np.array(a), np.array(b)))
                k.soft(a, e + 0.3 * t, b, 2 * t, 1.2 * t, 1.6 * t, shade(edge, 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.7, n=9, rows=6)


def _terrain(k, kind, season, size=(230, 230), flat=(62, 46), slope=0.13, dips=(), rises=(), step=1.6, centre=(0, 0)):
    """Flat in the middle, hills far away. dips are (x, z, rx, rz, depth) hollows for water, rises the same for hills. Returns the height in local coordinates."""

    def height(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float)
        far = np.maximum(np.hypot((x - centre[0]) / flat[0], (z - centre[1]) / flat[1]) - 1, 0) * min(flat)
        y = far * slope * (0.8 + 0.3 * np.sin(x * 0.07 + 1) + 0.25 * np.sin(z * 0.09))
        for a, b, rx, rz, h in dips:
            y = y - h * np.clip(1.25 - np.hypot((x - a) / rx, (z - b) / rz), 0, 0.5) * 2
        for a, b, rx, rz, h in rises:
            q = np.clip(1.5 - np.hypot((x - a) / rx, (z - b) / rz), 0, 1)
            y = y + h * q * q * (3 - 2 * q)
        return y

    nx, nz = int(size[0] / step), int(size[1] / step)
    x, z = np.meshgrid(np.linspace(-size[0] / 2, size[0] / 2, nx) + centre[0], np.linspace(-size[1] / 2, size[1] / 2, nz) + centre[1])
    y = height(x, z)
    gz, gx = np.gradient(y, z[:, 0], x[0])
    n = np.stack((-gx, np.ones_like(y), -gz), 2)
    n /= np.linalg.norm(n, axis=2)[..., None]
    q = np.stack((x, y, z), 2) @ k.R.T + k.o
    if season == "winter":
        k.m.add(q, 20, n=n @ k.R.T, closed=False)
    else:
        k.m.add(q, GROUND, GROUNDS.index(kind), n=n @ k.R.T, closed=False)
    return height


def _water(k, x, z, rx, rz, y=-0.22, colour="#3a94b8", ice=False):
    """A round sheet of water; ice in winter."""
    a, q = np.meshgrid(np.linspace(0, 2 * pi, 61), np.linspace(1, 0.001, 9))
    p = np.stack((x + rx * q * np.cos(a), 0 * a + y, z + rz * q * np.sin(a)), 2) @ k.R.T + k.o
    k.m.add(p, SHINY if ice else WATER, ink("#cfe6f4" if ice else colour), n=np.broadcast_to(V(0, 1, 0), p.shape), closed=False)


def _shore(k, x, z, rx, rz, season, seed=0, gaps=(), y=-0.1):
    """Stones, reeds and bulrushes round a pond; gaps are (from, to) angles left free."""
    r = np.random.default_rng(seed)
    n = int(2.6 * (rx + rz))
    for i in range(n):
        a = 2 * pi * i / n
        if any(lo <= a <= hi for lo, hi in gaps):
            continue
        q = r.uniform(0.97, 1.05)
        u, v, t = x + rx * q * cos(a), z + rz * q * sin(a), r.uniform(0.16, 0.42)
        k.soft(u, y + 0.2 * t, v, 2 * t, 1.1 * t, 1.6 * t, shade("#a39d99", 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.7, n=11, rows=7)
        if season != "winter" and i % 3 == 0:
            for j in range(7):
                b, h = r.uniform(0, 6.28), r.uniform(0.9, 1.9)
                p = V(u + r.uniform(-0.4, 0.4), y, v + r.uniform(-0.4, 0.4))
                k.path([p, p + V(0.05 * cos(b), 0.6 * h, 0.05 * sin(b)), p + V(0.3 * cos(b), h, 0.3 * sin(b))], [0.03, 0.026, 0.004], shade("#6f9a45", 0.06 * (j % 4)), n=5, bend=False)
                if j == 0:
                    k.rod(p, p + V(0, h + 0.2, 0), 0.015, "#6f9a45", n=5)
                    k.can(p[0], p[1] + h + 0.1, p[2], 0.06, 0.36, "#7a4a2c", CLOTH, n=9)


def _mound(k, x, y, z, r, leaf=True):
    """A hill or an island under grass, or under snow."""
    k.m.ball(k.at(x, y, z), np.asarray(r, float) * k.s, GROUND if leaf else CLOTH, GROUNDS.index("grass") if leaf else ink("#eef3ff"), k.R, 41, 21)


def _lilies(k, x, z, r, y=-0.19, n=12, seed=0):
    g = np.random.default_rng(seed)
    for i in range(n):
        a, q = g.uniform(0, 6.28), r * g.uniform(0.2, 1) ** 0.5
        u, v, t = x + q * cos(a), z + q * sin(a), g.uniform(0.2, 0.36)
        b = np.linspace(0.3, 6.0, 15) + a
        k.sheet([[(u, y + 0.015, v)] * 15, np.stack((u + t * np.cos(b), 0 * b + y + 0.02, v + t * np.sin(b)), 1)], shade("#5a9a4a", 0.05 * (i % 4)))
        if i % 3 == 0:
            for j in range(7):
                c = j * 0.9
                k.ball(u + 0.08 * cos(c), y + 0.1, v + 0.08 * sin(c), (0.05, 0.1, 0.05), ("#f4b6c8", CREAM)[i % 2], n=8, rows=6)


def _hump(k, x0, x1, z, w=2.6, rise=1.2, colour=WOOD, y=0.0, stone=False):
    """An arched footbridge along X from x0 to x1."""
    n = max(9, int((x1 - x0) / 0.36))
    top = lambda u: y + rise * sin(pi * u) ** 1.0
    for i in range(n):
        u = (i + 0.5) / n
        slope = rise * pi * cos(pi * u) / (x1 - x0)
        k.box(x0 + (x1 - x0) * u, top(u) - 0.06, z, (x1 - x0) / n * 1.02 * (1 + slope**2) ** 0.5, 0.14, w, shade(colour, 0.07 * ((i * 3) % 4) - 0.1) if not stone else shade(PALE, 0.04 * (i % 3)), R=_roll(np.arctan(slope)))
    for s in (-1, 1):
        q = z + s * (w / 2 - 0.05)
        u = np.linspace(0, 1, 17)
        k.path([(x0 + (x1 - x0) * v, top(v) - 0.25, q) for v in u], 0.13, shade(colour, -0.2) if not stone else STONE, n=9)
        k.path([(x0 + (x1 - x0) * v, top(v) + 1.05, q) for v in u], 0.075, shade(colour, 0.1) if not stone else PALE, n=9)
        k.path([(x0 + (x1 - x0) * v, top(v) + 0.55, q) for v in u], 0.045, shade(colour, 0.0) if not stone else PALE, n=7)
        m = max(4, int((x1 - x0) / 1.1))
        for i in range(m + 1):
            v = i / m
            k.box(x0 + (x1 - x0) * v, top(v) + 0.5, q, 0.13, 1.25, 0.13, shade(colour, -0.1) if not stone else PALE)
            k.ball(x0 + (x1 - x0) * v, top(v) + 1.18, q, 0.1, shade(colour, 0.2) if not stone else PALE, n=11, rows=8)
        k.solid((x0 + x1) / 2, q, x1 - x0, 0.14, rise + 1.0, y=y, name="bridge rail")


def _roll(a):
    c, s = cos(a), sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def _clouds(k, n=9, r=135, y=30, s=4.4, seed=0):
    for i in range(n):
        a = 2 * pi * i / n + seed
        _put(k, P.cloud, 1.15 * r * cos(a), r * sin(a), y=y + 6 * sin(3 * i), s=s)


def _grove(k, height, season, spots, seed=0, near=26.0, kinds=("tree", "birch", "fir", "poplar")):
    """Trees at (x, z) points; far from the lane they are drawn with fewer leaves."""
    r = np.random.default_rng(seed)
    for i, (x, z) in enumerate(spots):
        y = 0.0 if height is None else float(height(x, z)) - 0.08
        _tree(k, x, y, z, season, i, kinds[i % len(kinds)], r.uniform(6, 9.5), thick=0.6 if np.hypot(x * 0.4, z) < near else 0.22)


def _belt(rx, rz, n, seed=0, spread=16.0, centre=(0, 0), free=()):
    """Points round a set for a belt of trees. free are (x, z, w, d) boxes without trees."""
    r, out = np.random.default_rng(seed), []
    for i in range(n * 4):
        a, q = r.uniform(0, 2 * pi), r.uniform(0, spread)
        x, z = centre[0] + (rx + q) * cos(a), centre[1] + (rz + q) * sin(a)
        if any(np.hypot(x - u, z - v) < 3 for u, v in out) or any(abs(x - a_) < w / 2 and abs(z - b) < d / 2 for a_, b, w, d in free):
            continue
        out.append((x, z))
        if len(out) == n:
            break
    return out


def _row(k, x0, x1, z, yaw=0.0, seed=0, shops=(), fine=True, floors=(3, 4, 3, 5), widths=(8.0, 7.2, 9.0, 7.6), d=6.0):
    """Town houses wall to wall from x0 to x1 with the front at z (yaw 0 faces +Z, pi faces -Z)."""
    n = max(1, round((x1 - x0) / 8))
    w = np.array([widths[(i + seed) % len(widths)] for i in range(n)], float)
    w *= (x1 - x0) / w.sum()
    x = x0
    for i in range(n):
        name = shops[(i + seed) % len(shops)] if shops else None
        c = ((RED, CREAM), (TEAL, CREAM), (GOLD, CREAM), (BLUE, CREAM), (GREEN, CREAM))[(i + seed) % 5]
        building(k.m, k.at(x + w[i] / 2, 0, z), yaw + _yaw(k), w=w[i] - 0.02, floors=floors[(i + seed) % len(floors)], colour=WALLS[(i * 5 + seed) % 6], shop=name, awning=c,
                 brick=(i + seed) % 4 == 2, fine=fine, roof=("#a9543f", "#8f4a3a", "#6f7f86")[(i + seed) % 3], d=d)
        x += w[i]


# ---------- outdoor ----------
def _town_hall(k, name="РАТУША"):
    """A town hall 20 wide: columns, a balcony, tall windows and a clock tower."""
    c = "#ecd9b0"
    trim = "#fbf3df"
    k.box(0, 6.0, -5, 20, 12, 10, c, PLASTER)
    k.box(0, 0.5, 0.05, 20.2, 1.0, 0.3, "#a39b98", BRICK)
    for y, t, z in ((4.7, 0.3, 0.5), (11.5, 0.3, 0.6), (12.1, 0.5, 1.1)):
        k.box(0, y, 0.05, 20.4, t, z, trim)
    for i in range(41):
        k.box(-9.9 + 0.495 * i, 11.8, 0.4, 0.22, 0.28, 0.4, trim)
    for s in (-1, 1):
        for j in range(17):
            k.box(s * 9.7, 1.3 + 0.62 * j, 0.03, 0.62 if j % 2 else 0.42, 0.56, 0.18, trim)
        for x in (4.8, 7.8):
            _window(k, s * x, 2.8, 1.5, 2.3, c, 0, True, 1)
            _window(k, s * x, 7.8, 1.6, 3.4, c, 4, True, 3)
    # The portico: steps, four columns, a balcony with flags, a pediment.
    for i in range(4):
        k.box(0, 0.12 + 0.24 * i, 3.6 - 0.45 * i, 8.6 - 0.3 * i, 0.24, 4.6 - 0.9 * i, shade(PALE, 0.06 * (i % 2)))
    for x in (-3.3, -1.2, 1.2, 3.3):
        k.turn(x, 0.95, 2.6, [0.48, 0.48, 0.36, 0.33, 0.3, 0.46, 0.5], [0, 0.2, 0.35, 2.2, 4.1, 4.35, 4.55], trim, n=29)
        for i in range(10):
            a = i * pi / 5
            k.rod((x + 0.345 * cos(a), 1.4, 2.6 + 0.345 * sin(a)), (x + 0.31 * cos(a), 4.95, 2.6 + 0.31 * sin(a)), 0.03, shade(trim, -0.08), n=5)
    k.box(0, 5.7, 1.7, 8.2, 0.45, 3.4, trim)
    for i in range(27):
        k.turn(-3.9 + 0.3 * i, 5.92, 3.2, [0.08, 0.09, 0.05, 0.1, 0.06, 0.08], [0, 0.05, 0.2, 0.45, 0.75, 0.85], trim, n=9)
    k.box(0, 6.85, 3.2, 8.2, 0.16, 0.3, trim)
    for s in (-1, 1):
        k.box(4.0 * s, 6.85, 1.7, 0.3, 0.16, 3.1, trim)
        _put(k, P.flag, 2.5 * s, 3.1, y=6.4, s=1.1)
    k.box(0, 2.9, 0.1, 2.4, 3.9, 0.2, "#6b4426")
    for s in (-1, 1):
        for y, h in ((1.9, 1.1), (3.4, 1.4)):
            k.box(0.58 * s, y, 0.22, 0.86, h, 0.08, "#7a4a2c")
            k.box(0.58 * s, y, 0.28, 0.6, h - 0.28, 0.05, "#8f5a38")
        k.ball(0.16 * s, 2.6, 0.32, 0.08, GOLD, SHINY)
        _window(k, 2.4 * s, 7.8, 1.4, 3.0, c, 0, True, 2)
    _window(k, 0, 7.7, 1.7, 3.4, c, 0, True, 5)
    k.label(0, 10.4, 0.18, 6.0, 1.0, name, "#8a3b33")
    k.box(0, 10.4, 0.1, 6.4, 1.3, 0.1, GOLD, SHINY)
    for s in (-1, 1):  # roof
        k.box(0, 13.2, -5 + 2.7 * s, 20.6, 0.24, 6.1, "#a9543f", TILES, R=tilt(0.42 * s))
    # The tower with a clock on four sides.
    k.box(0, 16.2, -4.4, 5.0, 8.4, 5.0, c, PLASTER)
    for y in (13.4, 17.0, 20.2):
        k.box(0, y, -4.4, 5.5, 0.32, 5.5, trim)
    for i in range(4):
        g = k.sub(0, 18.6, -4.4, i * pi / 2)
        g.can(0, 0, 2.5, 1.32, 0.14, GOLD, SHINY, R=tilt(pi / 2), n=41)
        g.can(0, 0, 2.58, 1.14, 0.1, "#fffaf0", R=tilt(pi / 2), n=41)
        for j in range(12):
            a = j * pi / 6
            g.box(0.92 * sin(a), 0.92 * cos(a), 2.7, 0.08, 0.24 if j % 3 else 0.34, 0.03, INK, R=_roll(-a))
        g.box(0.2, 0.18, 2.73, 0.12, 0.68, 0.03, INK, R=_roll(-0.85))
        g.box(-0.1, 0.4, 2.75, 0.08, 0.95, 0.03, RED, R=_roll(0.25))
        g.box(0, -3.4, 2.52, 1.0, 1.9, 0.08, "#31486b", GLASS)
        for s in (-1, 1):
            g.box(0.6 * s, -3.4, 2.56, 0.18, 2.2, 0.16, trim)
        g.box(0, -2.3, 2.6, 1.6, 0.2, 0.3, trim)
        g.ball(2.55, 1.95, 2.55, 0.28, GOLD, SHINY)
    k.turn(0, 20.3, -4.4, [2.7, 2.6, 1.5, 1.25, 1.25, 1.6, 0.7, 0.1, 0.001], [0, 0.3, 1.6, 1.9, 2.9, 3.1, 4.6, 6.0, 7.4], "#3f8f7a", SHINY, n=33)
    k.ball(0, 27.8, -4.4, 0.24, GOLD, SHINY)
    k.solid(0, -5, 20, 10, 22, name="town hall")
    for s in (-1, 1):
        k.solid(3.3 * s, 2.6, 1.2, 1.2, 5, name="column")


@place((5, 4.6, 16), (0, 4.6, -16), 60)
def town(k, season="summer", shops=("ПЕКАРНЯ", "АПТЕКА", "КВІТИ", "КНИГИ", "ОДЯГ", "ІГРАШКИ"), hall="РАТУША"):
    """The middle of a town, 140 x 90: a shopping street along X, a square with a town hall, a fountain, stalls and a cafe, a road with a tram, houses on every side."""
    snow = "snow" if season == "winter" else None
    ground(k.m, snow or "paving", 190, 26, k.at(0, 0, -7.5))
    ground(k.m, snow or "cobble", 42, 60, k.at(0, 0.02, -34))
    ground(k.m, snow or "paving", 190, 60, k.at(0, -0.01, -50))
    ground(k.m, "asphalt", 190, 9.4, k.at(0, -0.14, 9.7))
    ground(k.m, snow or "paving", 190, 40, k.at(0, 0, 34.2))
    _curb(k, 5.0, 150)
    _curb(k, 14.2, 150, front=-1)
    for i in range(24):
        k.box(-69 + 6 * i, -0.125, 9.7, 2.6, 0.02, 0.2, CREAM)
    for z in (6.7, 7.9):  # tram rails
        k.box(0, -0.12, z, 190, 0.03, 0.09, STEEL, SHINY)
    # The shopping street, the sides of the square, the far side of the road.
    _row(k, -70, -21, -5, seed=0, shops=shops)
    _row(k, 21, 70, -5, seed=3, shops=shops)
    _row(k, -72, 72, 19.5, pi, seed=1, shops=shops, fine=False)
    for s in (-1, 1):
        g = k.sub(21 * s, 0, -24.5, -s * pi / 2)
        _row(g, -13.4, 13.4, 0, seed=2 + s, shops=(None, "КАВА", None) if s < 0 else ("ПОШТА", None, "МУЗЕЙ"))
        g = k.sub(71.5 * s, 0, 6, -s * pi / 2)
        _row(g, -10.5, 13, 0, seed=1 + s, fine=False)
    _row(k, -44, 44, -60, seed=2, fine=False)
    _row(k, -66, -46, -50, seed=4, fine=False)
    _row(k, 46, 66, -50, seed=5, fine=False)
    _town_hall(k.sub(0, 0, -42), hall)
    fountain(k.sub(0, 0, -20, s=1.35))
    r = np.random.default_rng(3)
    for i in range(28):  # a ring of darker stones round the fountain
        a = i * 2 * pi / 28
        k.soft(5.0 * cos(a), 0.03, -20 + 5.0 * sin(a), 0.95, 0.1, 0.5, shade("#a9826b", 0.05 * (i % 4)), R=rot(-a + pi / 2), e=0.35, n=13, rows=6)
    # A cafe on the left of the square, a market on the right.
    for i, (x, z) in enumerate(((-15.5, -16.0), (-15.5, -21.0), (-15.5, -26.0), (-15.5, -31.0))):
        _put(k, P.round_table, x, z)
        k.can(x, 1.6, z, 0.045, 2.2, CREAM, n=9)
        _put(k, P.umbrella, x, z, y=2.4, s=1.25, colour=(RED, TEAL, GOLD, RED)[i])
        for d in (-1, 1):
            _put(k, P.chair, x, z + 1.45 * d, 0 if d < 0 else pi, seat=(TEAL, RED)[i % 2])
        _put(k, P.cup, x + 0.3, z + 0.2, y=1.62)
    for i, (z, text, goods, c) in enumerate(((-12.5, "КВІТИ", ("apple", "plum"), GREEN), (-18.7, "МЕД", ("lemon", "orange"), GOLD), (-24.9, "ФРУКТИ", ("tomato", "apple", "cucumber"), RED))):
        _put(k, P.stall, 16.2, z, -pi / 2, text=text, goods=goods, colours=(c, CREAM), price="20 грн", fine=i == 0)
    _put(k, P.crate, 13.4, -21.8, 0.2, kind="apple")
    _put(k, P.barrel, 13.4, -15.6, fill="#6f8f3a")
    for i, (x, z) in enumerate(((-6.6, -20), (6.6, -20))):
        _put(k, P.bench, x, z, (pi / 2, -pi / 2)[x > 0] + pi)
    for x in (-12, 12):
        for z in (-9, -30):
            _put(k, P.street_lamp, x, z, h=5.4, colour="#2f4a4a")
    for i, (x, z) in enumerate(((-12, -36.5), (12, -36.5), (-17, -8.7), (17, -7.7))):
        _tree(k, x, 0, z, season, i, "tree", 6.2)
        k.turn(x, 0, z, [1.15, 1.2, 1.2, 1.0, 1.0], [0, 0, 0.55, 0.55, 0.4], PALE, n=33)
        k.solid(x, z, 2.2, 2.2, 0.6, name="tree ring")
    _put(k, P.statue, 0, -33.4, s=1.7)
    for i in range(9):
        a = 0.5 + 0.55 * i
        _put(k, P.bird, 4.2 * cos(a) + r.uniform(-1, 1) - 1.0, -12.6 + 0.9 * sin(a), r.uniform(0, 6), s=0.9)
    # Along the shopping street.
    for i, x in enumerate(np.arange(-64, 65, 16)):
        if abs(x) > 20:
            _tree(k, x, 0, 3.9, season, i, "tree", 5.8, thick=0.7)
            k.box(x, 0.02, 3.9, 1.4, 0.05, 1.4, "#6b4a35" if not snow else "#eef3ff")
            for s in (-1, 1):
                k.box(x + 0.72 * s, 0.05, 3.9, 0.1, 0.1, 1.5, IRON)
                k.box(x, 0.05, 3.9 + 0.72 * s, 1.5, 0.1, 0.1, IRON)
        if x < 60:
            _put(k, P.street_lamp, x + 8, 3.8, pi / 2)
    for i, x in enumerate((-60, -44, -28, 30, 46, 62)):
        _put(k, P.bench, x, -3.1, colour=(WOOD, "#8a5a3a")[i % 2])
        _planter(k, x + 3.2, -3.2, season=season, seed=i)
        if i % 2:
            _put(k, P.bin, x - 2.6, -3.2)
    _put(k, P.kiosk, 16.4, -31.4, -pi / 2, text="МОРОЗИВО", colour=TEAL)
    _put(k, P.bus_stop, 37.5, 3.3, pi)
    _put(k, P.post_box, -52.6, -3.4)
    _put(k, P.atm, 54.4, -4.1)
    _put(k, P.phone_booth, -20.0, -2.4, 0.3)
    _put(k, P.hydrant, 26.2, 3.6)
    _put(k, P.bicycle, 24.6, -3.0, 0.1)
    _put(k, P.bicycle, -36.6, -3.2, 0.1, colour=GOLD)
    _put(k, P.pointer, 20.0, -2.2, text="РАТУША", other="ВОКЗАЛ")
    _put(k, P.billboard, -8.6, 17.0, pi, text="ЯРМАРОК", line="У СУБОТУ")
    _board(k, -48.2, -3.3, "КАВА", "2 = 1", 0.2)
    _board(k, 43.0, -3.3, "ЗНИЖКА", "-20%", -0.2)
    for x in (-19, 19):
        _put(k, P.crosswalk, x, 9.7, pi / 2, y=-0.14, w=9.0, d=3.4)
        _put(k, P.traffic_light, x + 2.4, 4.2)
    for i, (x, z, c, a) in enumerate(((-56, 12.7, RED, 1), (-46, 12.7, TEAL, 1), (-33, 12.7, GOLD, 1), (32, 12.7, "#8d63c9", 1), (44, 12.7, BLUE, 1), (58, 12.7, RED, 1))):
        _put(k, P.car, x, z, a * pi / 2, y=-0.14, colour=c, taxi=i == 2)
    _put(k, P.tram, -4, 7.3, y=-0.12)
    _put(k, P.van, 52, 7.6, y=-0.14, text="ДОСТАВКА", lights=False, colour=GREEN)
    _put(k, P.dumpster, 60, 17.6, pi)
    for i, x in enumerate((-52, -30, -16, 27, 55)):
        _tree(k, x, 0, 16.6, season, i, "tree", 5.4, thick=0.3)
    for a, b in (((-21, 8.4, -11), (-12, 7.4, -9)), ((21, 8.4, -11), (12, 7.4, -9)), ((-12, 5.6, -9), (12, 5.6, -9)), ((-12, 5.6, -30), (12, 5.6, -30)), ((-12, 5.6, -9), (-12, 5.6, -30)), ((12, 5.6, -9), (12, 5.6, -30))):
        _bulbs(k, a, b, 0.7, 20)
    for x, z in ((-25, 2.0), (12.6, 2.2), (41, 1.8), (0, -9)):
        _manhole(k, x, z, 0.02)
    if not snow:
        litter(k, season, 5, 420, x=64, z=(-4, 4.6), stones=20)
        litter(k, season, 6, 160, x=17, z=(-36, -6), stones=0)
    _clouds(k)
    return dict(WALK, fountain=(0, 0, -14.4, pi), hall=(3.6, 0, -33.4, 0), seat_cafe=(-15.5, 0.97, -17.45, 0), seat_cafe2=(-15.5, 0.97, -14.55, pi), seat_bench=(-28, 0.95, -3.05, 0),
                market=(13.0, 0, -18.7, pi / 2), stop=(37.5, 0, 1.4, 0), west=(-58, 0, 0, pi / 2), east=(58, 0, 0, -pi / 2))


ROUTES["town"] = [(-60, 0), (-16, 0), (-10.5, -6), (-8.8, -14), (-8.8, -24), (-4.5, -28), (4.5, -28), (9, -23), (9, -14), (12, -5), (18, 0), (60, 0)]


def _church(k):
    """A white village church with three green domes."""
    k.box(0, 3.0, 0, 7.0, 6.0, 9.0, WHITE, PLASTER)
    k.box(0, 0.4, 0, 7.3, 0.8, 9.3, "#a39b98", BRICK)
    k.box(0, 6.1, 0, 7.5, 0.3, 9.5, CREAM)
    for s in (-1, 1):
        k.box(1.95 * s, 7.15, 0, 4.4, 0.2, 9.7, "#3f8f6a", TILES, R=_roll(-0.52 * s))
        for z in (-2.6, 0, 2.6):
            g = k.sub(3.5 * s, 0, z, s * pi / 2)
            g.box(0, 3.2, 0.02, 0.9, 2.2, 0.08, "#31486b", GLASS)
            for e in (-1, 1):
                g.box(0.55 * e, 3.2, 0.06, 0.2, 2.4, 0.16, "#cfe0f0")
            g.path([(0.55 * cos(a), 4.35 + 0.5 * sin(a), 0.08) for a in np.linspace(0, pi, 11)], 0.1, "#cfe0f0", n=8)
    k.sheet([[(0, 8.2, 4.52)] * 2, [(-3.6, 6.1, 4.52), (3.6, 6.1, 4.52)]], WHITE)
    for x, z, h, q in ((0, 0.4, 7.2, 1.5), (0, 3.4, 9.0, 1.15), (0, -3.2, 7.2, 1.0)):
        k.can(x, h - 1.2, z, q, 3.4, WHITE, n=33)
        for i in range(8):
            a = i * pi / 4 + 0.4
            k.box(x + q * cos(a), h + 0.9, z + q * sin(a), 0.1, 1.3, 0.36, "#31486b", GLASS, R=rot(-a))
        k.turn(x, h + 2.0, z, [q * u for u in (1.15, 1.2, 1.05, 1.5, 1.62, 1.2, 0.55, 0.14, 0.001)], [q * u for u in (0, 0.12, 0.25, 0.9, 1.4, 2.1, 2.7, 3.2, 3.5)], "#2f8f6a", SHINY, n=33)
        y = h + 2.0 + 3.4 * q
        k.box(x, y + 0.6, z, 0.12, 1.4, 0.12, GOLD, SHINY)
        k.box(x, y + 0.8, z, 0.7, 0.12, 0.12, GOLD, SHINY)
    k.box(0, 1.9, 4.6, 1.8, 3.2, 0.2, "#6b4426")
    for s in (-1, 1):
        k.box(0.42 * s, 1.9, 4.72, 0.7, 2.8, 0.08, "#8f5a38")
        k.ball(0.12 * s, 1.7, 4.82, 0.07, GOLD, SHINY)
        k.box(1.05 * s, 2.0, 4.65, 0.3, 3.6, 0.3, "#cfe0f0")
    k.box(0, 3.85, 4.7, 2.6, 0.25, 0.5, "#cfe0f0")
    for i in range(3):
        k.box(0, 0.1 + 0.16 * i, 5.6 - 0.3 * i, 3.0 - 0.3 * i, 0.2, 1.8 - 0.5 * i, shade(PALE, 0.06 * i))
    k.solid(0, 0, 7.4, 9.6, 9, name="church")


@place((4.4, 4.4, 15), (0.5, 3.4, -9), 58)
def big_village(k, season="summer"):
    """A whole village, 140 x 90: a long street of huts with gardens, a church, a well, a pond with a footbridge, a windmill, fields, animals."""
    leaf = season != "winter"
    pond = (24, -30, 13, 8.5)
    height = _terrain(k, "grass", season, flat=(74, 50), dips=[(*pond, 0.9)], centre=(0, -12))
    dirt = "dirt" if leaf else "snow"
    _trail(k, [(-88, 0), (88, 0)], 5.0, dirt, height, edge="#a39787")
    side = [(6, 0), (6, -14), (3, -22), (3, -40), (-6, -52), (-22, -60)]
    _trail(k, side, 3.6, dirt, height, 0.045, edge="#a39787", seed=2)
    _trail(k, [(-30, -1), (-30, -13)], 3.0, "cobble" if leaf else "snow", height, 0.05, seed=3)
    _trail(k, [(3, -30), (9, -30), (12, -30)], 2.6, dirt, height, 0.055, seed=4)
    _water(k, *pond, ice=not leaf)
    _shore(k, *pond, season, 3, gaps=((2.95, 3.35),))
    _hump(k, 10.6, 20.0, -30, w=2.4, rise=0.7, y=0.1)  # a jetty bridge to a little island
    _mound(k, 22.4, -0.5, -30, (3.2, 0.72, 3.2), leaf)
    _put(k, P.tree, 23.6, -31.2, h=5.4, y=0.1, colour=LEAVES[season][0], seed=3)
    _put(k, P.log, 22.6, -28.4, 0.2, y=0.12, s=0.7)
    if leaf:
        _lilies(k, 30, -26, 4, n=16, seed=2)
        for i, (x, z) in enumerate(((17, -35), (18.4, -34.2), (28.5, -33.6))):
            _put(k, P.goose, x, z, 0.6 * i, y=-0.3, s=0.9)
    huts = [(-57, -8.5, 0.05, RED, "#d9b061"), (-44, -9, 0, BLUE, "#c9a05a"), (-15.5, -9, 0, GREEN, "#d9b061"), (17.5, -9.5, 0, TEAL, "#c9a05a"), (34, -9, -0.05, BLUE, "#d9b061"), (51, -9, 0, RED, "#c9a05a"),
            (-48, 11.5, pi, GREEN, "#d9b061"), (-28, 12, pi, RED, "#c9a05a"), (-9, 13, pi, BLUE, "#d9b061"), (26, 12, pi, TEAL, "#c9a05a"), (44, 12.5, pi, GREEN, "#d9b061")]
    r = np.random.default_rng(6)
    for i, (x, z, a, c, roof) in enumerate(huts):
        _put(k, P.hut, x, z, a, trim=c, roof=roof if leaf else "#f2f5ff")
        s = 1 if z < 0 else -1
        for e in (-1, 1):  # a wattle fence with a gate between
            _put(k, P.fence, x + 3.9 * e, -3.6 * s, w=5.0, kind=("wattle", "picket")[i % 3 == 1])
        if leaf:
            for j in range(4):
                _put(k, P.sunflower, x - 5.6 + 0.95 * j, -4.6 * s - 0.3 * s * (j % 2), h=2.3 + 0.2 * (j % 3))
            _put(k, P.flowers, x + 3.6, -4.9 * s, n=10, w=2.2, d=0.8, seed=i)
            if i % 2 == 0:
                for j in range(4):
                    _put(k, P.food, x + 2.6 + 0.9 * j, -6.0 * s - 0.35 * (j % 2), j, s=1.1, kind=("pumpkin", "cabbage")[(i // 2) % 2], fine=0.4)
        _tree(k, x + 6.3, 0, z - 2.5 * s, season, i, "tree", 5.8, thick=0.5)
    _church(k.sub(-30, 0, -20))
    for s in (-1, 1):
        _put(k, P.fence, -30 + 5.0 * s, -8.2, w=6.0, kind="picket", colour=WHITE)
        _tree(k, -30 + 7 * s, 0, -14, season, s + 1, "poplar", 6.5, thick=0.7)
    _put(k, P.well, 1.0, -6.2)
    _put(k, P.bench, -3.6, -4.4, w=2.2)
    _put(k, P.bucket, 2.4, -5.0, y=0.98, fill="#3f9fc6")
    _put(k, P.windmill, -14, -56, 0.5, y=float(height(-14, -56)), h=11)
    _put(k, P.barn, 42, -27, -0.3)
    _put(k, P.tractor, 47.6, -20.6, 0.6)
    for x, z in ((50, -28), (53.6, -30.6), (36, -36)):
        _put(k, P.haystack, x, z, h=2.5)
    _put(k, P.cow, 14.2, -18.6, 0.4)
    _put(k, P.cow, 37.4, -20.0, 2.6, spots="#a9683a")
    _put(k, P.horse, 11.4, -23.6, pi - 0.3)
    _put(k, P.goat, -8.4, -22.6, 0.3)
    _put(k, P.sheep, -11.6, -25.2, 1.2)
    _put(k, P.sheep, -13.4, -23.0, -0.5)
    _put(k, P.pig, 57.6, -4.9, 0.4)
    _put(k, P.cart, -1.6, -8.4, 0.15)
    _put(k, P.pointer, 9.2, -5.6, text="СТАВОК", other="ЦЕРКВА")
    _put(k, P.scarecrow, -6, -33.5)
    if leaf:
        for j in range(5):  # a field of sunflowers beside the side road
            for i in range(9):
                _put(k, P.sunflower, -17 + 1.7 * i + 0.8 * (j % 2), -36.5 - 2.0 * j, h=2.5 + 0.35 * sin(2.3 * i + j))
        for b in range(3):  # a kitchen garden behind the church
            k.soft(-46 + 2.3 * b, 0.05, -22, 1.4, 0.35, 9, "#6b4a35", CLOTH, e=0.5)
            for i in range(9):
                _put(k, P.food, -46 + 2.3 * b, -26 + 1.0 * i, i, y=0.12, kind=("cabbage", "pumpkin", "beet")[b], fine=0.35)
    for i, (x, z, a, c) in enumerate(((-6.4, -2.9, 0.4, "#f6efe2"), (-24.4, -3.0, 2.6, "#c9743a"), (20.6, 3.2, 0.2, "#7a4a3a"), (39, -2.9, 1.0, "#f6efe2"), (-52.4, -2.9, 2.0, "#c9743a"))):
        _put(k, P.hen, x, z, a, colour=c)
    _put(k, P.dog, -21.6, 3.4, 2.4, sit=True)
    _put(k, P.cat, 13.4, -3.1, 0.6, colour="#e0913f")
    for i in range(3):
        _put(k, P.beehive, -40.5 + 1.7 * i, -17.5, colour=(GOLD, TEAL, RED)[i])
    _put(k, P.bicycle, -17.8, -3.0, 0.1, colour=BLUE)
    # A washing line and a pile of firewood.
    for x in (-24.6, -20.4):
        k.can(x, 0, -6.6, 0.07, 3.2, DARKWOOD)
    k.rod((-24.6, 3.1, -6.6), (-20.4, 3.1, -6.6), 0.012, INK, n=5)
    for i, (x, w, h, c) in enumerate(((-23.8, 0.8, 1.2, CREAM), (-22.6, 0.9, 0.9, RED), (-21.4, 0.8, 1.3, BLUE))):
        u = np.linspace(0, 1, 13)
        k.sheet([np.stack((x - w / 2 + w * u, np.full(13, 3.08 - h * v), -6.6 + 0.06 * v * np.sin(9 * u + i)), 1) for v in np.linspace(0, 1, 6)], c, CLOTH)
    k.solid(-22.5, -6.6, 4.4, 0.3, 3.2, name="washing line")
    for j in range(4):
        for i in range(8 - j):
            k.rod((-9.5 + 0.27 * i + 0.135 * j, 0.14 + 0.235 * j, -6.4), (-9.5 + 0.27 * i + 0.135 * j, 0.14 + 0.235 * j, -5.4), 0.13, shade(WOOD, 0.07 * ((i + j) % 3) - 0.1), n=11)
    k.solid(-8.5, -5.9, 2.4, 1.1, 1.0, name="woodpile")
    _grove(k, height, season, _belt(66, 46, 62, 4, 26, (0, -14), free=[(-14, -56, 9, 16), (-20, -60, 30, 8), (0, 0, 220, 8)]), 5, kinds=("tree", "poplar", "tree", "birch"))
    if leaf:
        keep = [(0, 0, 200, 5.4), (6, -8, 4.4, 18), (3, -28, 4.6, 28), (-30, -10, 3.4, 20), (-30, -20, 8, 11), (24, -30, 27, 18), (-41, -22, 14, 10)] + [(x, z, 7.4, 5.8) for x, z, *_ in huts]
        lawn(k, keep, 9000, x=66, z=(-40, 16), height=height, seed=3)
        litter(k, season, 4, 500, x=60, z=(-14, 10), stones=0)
    _clouds(k)
    return dict(WALK, well=(1.0, 0, -4.3, pi), seat_bench=(-3.6, 0.95, -4.35, 0), church=(-30, 0, -12.8, pi), pond=(8.6, 0, -30, pi / 2), gate=(-44, 0, -2.8, 0), field=(3, 0, -40, -pi / 2), west=(-60, 0, 0, pi / 2), east=(60, 0, 0, -pi / 2))


ROUTES["big_village"] = [(-62, 0), (0, 0), (6, -4), (6, -14), (3, -22), (3, -40), (-4, -50)]


def _gazebo(k, r=2.6):
    """A round summer house, open to +Z."""
    k.can(0, 0, 0, r + 0.4, 0.24, shade(PALE, 0.05), n=9)
    k.can(0, 0.24, 0, r + 0.1, 0.14, WOOD, n=9)
    for i in range(8):
        a = pi / 8 + i * pi / 4
        x, z = r * cos(a), r * sin(a)
        k.turn(x, 0.36, z, [0.15, 0.1, 0.09, 0.09, 0.14], [0, 0.25, 0.5, 2.9, 3.2], CREAM, n=13)
        if i != 1:
            b = a + pi / 4
            u, w = r * cos(b), r * sin(b)
            for y, t in ((1.3, 0.06), (0.65, 0.045)):
                k.rod((x, y, z), (u, y, w), t, CREAM, n=8)
            for j in range(1, 6):
                q = j / 6
                k.rod((x + (u - x) * q, 0.65, z + (w - z) * q), (x + (u - x) * q, 1.3, z + (w - z) * q), 0.03, CREAM, n=6)
        k.path([(x, 3.0, z), (0.93 * x, 3.35, 0.93 * z), (0.8 * x, 3.5, 0.8 * z)], 0.05, CREAM, n=7, bend=True)
    k.turn(0, 3.45, 0, [r + 0.6, r + 0.55, 1.2, 0.35, 0.3, 0.001], [0, 0.15, 1.25, 1.75, 2.2, 2.6], "#3f8f7a", TILES, n=9)
    k.ball(0, 6.1, 0, 0.18, GOLD, SHINY)
    for i in range(8):
        a = pi / 8 + i * pi / 4
        k.rod((r + 0.6) * V(cos(a), 0, sin(a)) + V(0, 3.52, 0), 1.2 * V(cos(a), 0, sin(a)) + V(0, 4.75, 0), 0.06, GOLD, n=7)
    k.solid(0, -r, 2.4, 0.4, 1.3, y=0.3, name="gazebo")
    for s in (-1, 1):
        k.solid(r * s, 0, 0.4, 3.0, 1.3, y=0.3, name="gazebo")


@place((4, 4.6, 14), (0, 2.6, -14), 58)
def lake_park(k, season="summer"):
    """A city park, 120 x 90: a lake with an island, a footbridge, a gazebo and boats, a path all the way round, a playground, a cafe, rose beds."""
    leaf = season != "winter"
    lake = (0, -28, 25, 14.5)
    height = _terrain(k, "grass", season, flat=(58, 44), dips=[(*lake, 1.1)], centre=(0, -26))
    pave = "paving" if leaf else "snow"
    ring = [(33 * cos(a), -26.5 + 21.5 * sin(a)) for a in np.linspace(pi / 2, 5 * pi / 2, 49)]
    _trail(k, [(-80, 0), (80, 0)], 5.0, pave, height, edge="#b9b2aa")
    _trail(k, ring, 3.6, pave, height, 0.05, edge="#b9b2aa", seed=2)
    _trail(k, [(0, 0), (0, -6)], 6.0, pave, height, 0.055)
    _trail(k, [(33.5, -28), (26.6, -28)], 3.0, pave, height, 0.06)
    _water(k, *lake, ice=not leaf)
    _shore(k, *lake, season, 7, gaps=((0.0, 0.16), (6.1, 6.3), (1.35, 1.8)))
    # The island with a gazebo, reached by an arched bridge from the east.
    _mound(k, 5, -0.7, -28, (6.0, 1.02, 5.2), leaf)
    _gazebo(k.sub(4.4, 0.18, -28.6, pi / 2))
    _hump(k, 9.6, 27.0, -28, w=2.6, rise=1.7, colour="#b5533a", y=0.12)
    for i, (x, z) in enumerate(((2.6, -24.6), (3.0, -32.0))):
        _put(k, P.bush, x, z, y=0.12, s=0.8, colour=LEAVES[season][1] if season != "spring" else "#77b34c", seed=i)
    _tree(k, 0.6, 0.0, -29, season, 2, "birch", 5.4, thick=0.7)
    # A landing stage with rowing boats.
    for i in range(16):
        k.box(-1.95 + 0.26 * i, 0.12, -14.2, 0.24, 0.1, 5.0, shade(WOOD, 0.07 * (i % 3) - 0.08))
    for x in (-1.9, 0, 1.9):
        for z in (-12.2, -16.4):
            k.can(x, -1.0, z, 0.12, 2.0 if abs(x) > 1 else 1.08, DARKWOOD, n=13)
            if abs(x) > 1:
                k.ball(x, 1.0, z, 0.14, CREAM, n=11, rows=8)
    for i, (x, z, a, c) in enumerate(((-4.4, -15.4, 1.5, RED), (4.2, -15.6, 1.65, TEAL), (-13, -24, 0.4, GOLD), (-9, -33, -0.5, RED))):
        boat(k.sub(x, -0.45, z, a), c, sail=i == 3)
    _put(k, P.pointer, -3.6, -9.0, text="ЧОВНИ", other="КАФЕ")
    if leaf:
        _lilies(k, -17, -31, 4, n=18, seed=1)
        _lilies(k, 17, -36, 3, n=12, seed=4)
        for i, (x, z) in enumerate(((-8, -21), (-9.4, -20), (14, -21.4), (15.4, -20.6), (-14.4, -35.4))):
            _put(k, P.goose, x, z, 0.9 * i, y=-0.34, s=0.9)
    # Benches and lamps look at the water all along the ring.
    for i, a in enumerate(np.linspace(0, 2 * pi, 14, endpoint=False) + 0.2):
        x, z = 36.0 * cos(a), -26.5 + 24.2 * sin(a)
        if z > -5.6:
            continue
        face = np.arctan2(-cos(a), -sin(a))
        _put(k, P.bench if i % 2 else P.street_lamp, x, z, face, y=float(height(x, z)))
    for x in (-24, -8, 8, 24):
        _put(k, P.street_lamp, x, 3.5, pi / 2, h=5.2, colour="#2f4a4a")
    for i, x in enumerate((-30, -17, 17, 30)):
        _put(k, P.bench, x, 3.4, pi)
        _put(k, P.bin, x + 2.3, 3.5)
    # The playground on the left, the cafe on the right, in front of the path.
    ground(k.m, "sand" if leaf else "snow", 26, 11, k.at(-46, 0.03, -9.5))
    _put(k, P.swing, -52, -9)
    _put(k, P.slide, -45.6, -8.0)
    _put(k, P.sandbox, -40, -7)
    _put(k, P.seesaw, -40.4, -12.4)
    _put(k, P.carousel, -48.5, -16.5, s=0.75)
    _put(k, P.ball, -42.6, -10, r=0.4)
    _put(k, P.kiosk, 41, -5.4, text="МОРОЗИВО", colour=RED)
    _put(k, P.kiosk, 47, -5.6, text="КАВА", colour=TEAL)
    for i, (x, z) in enumerate(((52.2, -4.9), (52.2, -9.4))):
        _put(k, P.round_table, x, z)
        k.can(x, 1.6, z, 0.045, 2.2, CREAM, n=9)
        _put(k, P.umbrella, x, z, y=2.4, s=1.2, colour=(GOLD, RED)[i])
        for d in (-1, 1):
            _put(k, P.chair, x + 1.45 * d, z, -d * pi / 2, seat=(TEAL, GOLD)[i])
    _put(k, P.bicycle, 36.2, -3.2, 0.1, colour=RED)
    _put(k, P.popcorn, 52.2, -4.9, y=1.62, s=0.7)
    # Rose beds, hedges, a statue, a chess table.
    for x in (-13, 13):
        if leaf:
            for i in range(21):
                a = i * 2 * pi / 21
                k.soft(x + 2.9 * cos(a), 0.1, 8.6 + 1.7 * sin(a), 0.62, 0.36, 0.4, shade(PALE, 0.05 * (i % 4) - 0.08), R=rot(-a + pi / 2), e=0.6, n=11, rows=7)
            for i in range(3):
                _put(k, P.flowers, x - 1.6 + 1.6 * i, 8.6, n=12, w=1.6, d=2.0, seed=i + int(x) + 20, s=1.1)
        _put(k, P.hedge, x * 2.1, 9.6, w=9, h=1.1, colour="#eef3ff" if not leaf else "#4c8f45")
    _put(k, P.statue, 0, 7.6, pi, s=1.2)
    _put(k, P.dog, -20.6, 3.3, 0.9, colour="#8a5a3a")
    _put(k, P.bird, 4.0, 1.6, 2.6)
    _put(k, P.bird, 5.0, 1.9, 0.4)
    _put(k, P.rabbit, -20.6, -8.0, 0.7)
    _grove(k, height, season, [(-20, -7.4), (22.6, -3.4), (-27, -4.6), (27, -4.8), (-34, 7.5), (-22, 8.5), (24, 12), (36, 8), (-43, -26), (43, -20), (42, -33), (-41, -38), (-24, -51), (-8, -54), (10, -53.5), (26, -50.5)], 2, kinds=("tree", "birch", "tree", "tree"))
    _grove(k, height, season, _belt(58, 42, 64, 8, 28, (0, -26), free=[(-46, -11, 28, 18), (46, -7, 18, 14), (0, 0, 220, 8)]), 3)
    if leaf:
        def bare(x, z, w):
            q = np.hypot(x / 33, (z + 26.5) / 21.5)
            return np.abs(q - 1) * 25 < w
        keep = [(0, 0, 200, 5.4), (0, -4, 6.4, 6), (-46, -9.5, 26.4, 11.4), (0, -28, 40, 25)] + [(33 * cos(a), -26.5 + 21.5 * sin(a), 4.6, 4.6) for a in np.linspace(0, 2 * pi, 60)]
        lawn(k, keep, 9000, x=56, z=(-58, 14), height=height, seed=1)
        litter(k, season, 2, 520, x=55, z=(-8, 11), stones=0)
    _clouds(k, seed=0.3)
    return dict(WALK, pier=(0, 0.17, -11.6, pi), island=(8.4, 0.3, -28, -pi / 2), gazebo=(4.4, 0.56, -28.6, pi / 2), playground=(-43, 0, -4.9, pi), cafe=(44, 0, -2.6, pi), seat_cafe=(50.75, 0.97, -4.9, pi / 2), seat_bench=(-17, 0.95, 3.35, pi), shore=(33, 0, -26.5, -pi / 2))


ROUTES["lake_park"] = [(-46, 0), (-12, 0), (-3, -0.4), (1, -3.2), (6, -5.4), (16, -7.6), (26, -13), (32, -21), (32.6, -26), (29.5, -28), (26.8, 0.12, -28), (22.5, 1.32, -28), (18.3, 1.82, -28), (14, 1.32, -28), (9.8, 0.15, -28), (8.4, 0.2, -28)]


def _lighthouse(k, h=15.0):
    for i in range(6):
        a, b = 2.3 - 1.0 * i / 6, 2.3 - 1.0 * (i + 1) / 6
        k.turn(0, h * i / 6, 0, [a, b], [0, h / 6], (RED, WHITE)[i % 2], n=41)
    k.can(0, h, 0, 1.9, 0.25, "#4a4d5c", n=33)
    for i in range(16):
        a = i * pi / 8
        k.rod((1.8 * cos(a), h + 0.25, 1.8 * sin(a)), (1.8 * cos(a), h + 1.1, 1.8 * sin(a)), 0.035, IRON, n=6)
    k.path([(1.8 * cos(a), h + 1.1, 1.8 * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.05, IRON, n=7)
    k.can(0, h + 0.25, 0, 0.75, 1.9, "#ffe9a8", GLOW, n=25)
    for i in range(8):
        a = i * pi / 4
        k.rod((1.05 * cos(a), h + 0.25, 1.05 * sin(a)), (1.05 * cos(a), h + 2.2, 1.05 * sin(a)), 0.06, IRON, n=7)
    k.turn(0, h + 2.15, 0, [1.5, 1.4, 0.9, 0.2, 0.001], [0, 0.12, 0.9, 1.4, 1.9], RED, SHINY, n=33)
    k.ball(0, h + 4.1, 0, 0.16, GOLD, SHINY)
    k.box(0, 1.3, 2.2, 1.2, 2.5, 0.3, "#6b4426")
    k.box(0, 2.65, 2.25, 1.6, 0.25, 0.5, CREAM)
    for y in (5.0, 8.2, 11.4):
        q = 2.3 - y / h
        k.box(0, y, q, 0.7, 1.1, 0.12, "#31486b", GLASS)
        k.box(0, y - 0.62, q + 0.06, 1.0, 0.14, 0.3, CREAM)
        k.box(0, y + 0.62, q + 0.06, 1.0, 0.14, 0.3, CREAM)
    k.solid(0, 0, 4.4, 4.4, h, name="lighthouse")


def _hotel(k, w, floors, colour, name, seed=0):
    """A sea-front hotel with a balcony at every window and a striped awning each."""
    h = 4.2 + 3.2 * floors
    k.box(0, h / 2, -4, w, h, 8, colour, PLASTER)
    k.box(0, h + 0.1, -4, w + 0.5, 0.3, 8.5, WHITE)
    k.box(0, 4.0, 0.3, w + 0.2, 0.26, 1.0, WHITE)
    n = max(2, round(w / 3))
    for f in range(floors):
        y = 4.2 + 3.2 * f
        for i in range(n):
            x = (i - (n - 1) / 2) * w / n
            k.box(x, y + 1.45, 0.03, 1.7, 2.5, 0.08, "#31486b", GLASS)
            for q in (-0.9, 0, 0.9):
                k.box(x + q, y + 1.45, 0.08, 0.09, 2.6, 0.1, WHITE)
            k.box(x, y + 0.02, 0.65, 2.4, 0.16, 1.3, shade(colour, 0.4))
            k.box(x, y + 1.05, 1.24, 2.4, 0.09, 0.09, WHITE)
            for j in range(9):
                k.rod((x - 1.14 + 0.285 * j, y + 0.1, 1.24), (x - 1.14 + 0.285 * j, y + 1.05, 1.24), 0.025, WHITE, n=5)
            if (i + f + seed) % 3:
                P.awning_strip(k.sub(x, 0, 0), 0, y + 2.9, 0.1, 2.0, 0.9, ((RED, CREAM), (TEAL, CREAM), (GOLD, CREAM))[seed % 3], 5, 0.25)
            elif (i + f) % 2:
                _pots(k, x, y + 0.1, 0.95, 3, 0.5, 0.42, i + f)
    for i in range(n):
        x = (i - (n - 1) / 2) * w / n
        if i == n // 2:
            k.box(x, 1.6, 0.08, 1.9, 3.1, 0.12, "#31486b", GLASS)
            for q in (-1, 0, 1):
                k.box(x + 0.98 * q, 1.6, 0.14, 0.12, 3.2, 0.14, GOLD, SHINY)
        else:
            _window(k, x, 2.1, 1.6, 2.0, colour, 0, True, seed + i)
    k.box(0, h + 1.0, -0.4, 0.62 * len(name) + 1.2, 1.5, 0.25, shade(colour, -0.35))
    k.label(0, h + 1.0, -0.25, 0.62 * len(name) + 1.0, 1.3, name, shade(colour, -0.35))
    k.solid(0, -4, w, 8, h, name="hotel")


@place((5, 4.4, 14), (4, 2.0, -18), 58)
def seaside(k, season="summer"):
    """A sea front, 140 long: a promenade along X, a wide beach below it, a pier with a lighthouse, hotels, a big wheel, boats, volleyball."""
    winter = season == "winter"
    sand = lambda x, z: np.interp(z, [-60, -26, -21, -5.2, -4.4], [-4.5, -1.2, -0.85, -0.35, -0.3]) + 0.03 * np.sin(0.9 * x + 0.6 * z)
    x, z = np.meshgrid(np.linspace(-110, 110, 180), np.linspace(-60, -4.4, 60))
    q = np.stack((x, sand(x, z), z), 2) @ k.R.T + k.o
    k.m.add(q, GROUND, GROUNDS.index("sand"), n=np.broadcast_to(V(0, 1, 0), q.shape), closed=False)
    x, z = np.meshgrid(np.linspace(-260, 260, 40), np.linspace(-330, -23.5, 40))
    q = np.stack((x, 0 * x - 1.0, z), 2) @ k.R.T + k.o
    k.m.add(q, WATER, ink("#2f9fc9"), n=np.broadcast_to(V(0, 1, 0), q.shape), closed=False)
    pave = "snow" if winter else "paving"
    ground(k.m, pave, 220, 13.6, k.at(0, 0, 2.4))
    ground(k.m, "asphalt", 220, 8, k.at(0, -0.1, 13))
    ground(k.m, pave, 220, 40, k.at(0, 0, 37))
    _curb(k, 9.2, 150)
    _curb(k, 17.0, 150, front=-1)
    for i in range(24):
        k.box(-69 + 6 * i, -0.085, 13, 2.6, 0.02, 0.2, CREAM)
    for j in range(3):  # foam
        x = np.linspace(-70, 70, 321)
        z = -23.6 - 0.8 * j + 0.3 * np.sin(0.8 * x + 2 * j) + 0.15 * np.sin(2.3 * x + j)
        w = 0.16 + 0.08 * np.sin(1.7 * x + j)
        k.sheet([np.stack((x, 0 * x - 0.98, z - w), 1), np.stack((x, 0 * x - 0.93, z), 1), np.stack((x, 0 * x - 0.98, z + w), 1)][::-1], "#f4fbff", CLOTH)
    # The sea wall with a white rail, open at the pier and at the steps.
    openings = [(-30, 4.4), (14, 5.0), (44, 4.4)]
    for i in range(140):
        x = -69.5 + i
        if any(abs(x - a) < w / 2 for a, w in openings):
            continue
        k.box(x, -0.2, -4.35, 1.0, 0.6, 0.5, shade(PALE, 0.04 * ((i * 7) % 4)))
        if i % 2 == 0:
            k.turn(x, 0.1, -4.35, [0.1, 0.06, 0.06, 0.1], [0, 0.1, 1.05, 1.2], WHITE, n=9)
    a = -70.0
    for x, w in (*openings, (72.2, 4.4)):
        b = x - w / 2
        for y, t in ((1.25, 0.07), (0.7, 0.045)):
            k.rod((a, y, -4.35), (b, y, -4.35), t, WHITE, n=9)
        k.solid((a + b) / 2, -4.35, b - a, 0.4, 1.3, name="rail")
        a = x + w / 2
    for x in (-30, 44):
        for i in range(3):
            k.box(x, -0.1 - 0.14 * i, -4.5 - 0.5 * i, 4.0, 0.14, 0.6, shade(PALE, 0.05 * i))
    # The pier: boards on piles, a white rail, lamps, a cafe half way, the lighthouse on a rock.
    n = 140
    for i in range(n):
        k.box(14, 0.0, -4.4 - 0.36 * i, 4.8, 0.12, 0.34, shade(WOOD, 0.07 * ((i * 5) % 4) - 0.1))
    for i in range(12):
        z = -8 - 4.2 * i
        for s in (-1, 1):
            k.can(14 + 2.2 * s, -5, z, 0.2, 5.0, DARKWOOD, n=13)
        k.box(14, -0.2, z, 5.0, 0.26, 0.3, DARKWOOD)
    for s in (-1, 1):
        x = 14 + 2.35 * s
        for i in range(29):
            k.turn(x, 0.05, -5.0 - 1.72 * i, [0.1, 0.06, 0.06, 0.11], [0, 0.1, 1.1, 1.25], WHITE, n=9)
        for y, t in ((1.3, 0.07), (0.75, 0.045)):
            k.rod((x, y, -4.8), (x, y, -53.4), t, WHITE, n=9)
        k.solid(x, -29, 0.2, 49, 1.3, name="pier rail")
        for z in (-16, -28, -40):
            _put(k, P.street_lamp, x - 0.35 * s, z, -s * pi / 2 + pi, h=4.6, colour="#2f4a4a", lit=True)
    k.ball(14, -2.6, -61, (9.5, 2.64, 8.5), "#8d8a92", BRICK, n=41, rows=21)
    r = np.random.default_rng(5)
    for i in range(34):
        a = 2 * pi * i / 34
        t = r.uniform(0.8, 1.8)
        if 1.2 < a < 1.95:
            continue
        k.soft(14 + 8.6 * cos(a), -1.1 + 0.3 * t, -61 + 7.6 * sin(a), 2 * t, 1.3 * t, 1.7 * t, shade("#8d8a92", 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.55, n=15, rows=9)
    k.can(14, -0.4, -61, 4.6, 0.44, PALE, n=41)
    _lighthouse(k.sub(14, 0.04, -62.5))
    # On the sand.
    y = lambda x, z: float(sand(x, z))
    for i, x in enumerate((-58, -50, -42, -20, -12, -4, 24, 32, 52, 60)):
        z = -13 - 2.5 * (i % 2)
        c = (RED, TEAL, GOLD, BLUE)[i % 4]
        k.can(x, y(x, z) - 0.1, z, 0.055, 3.9, CREAM, n=11)
        _put(k, P.umbrella, x, z, y=y(x, z) + 1.6, s=1.35, colour=c)
        for d in (-1, 1):
            lounger(k.sub(x + 1.1 * d, y(x, z), z + 0.6), (BLUE, GOLD, RED)[(i + d) % 3])
        for j in range(6):
            k.box(x - 0.55 + 0.22 * j, y(x, z + 4) + 0.05, z + 4.2, 0.22, 0.03, 1.9, c if j % 2 else CREAM, CLOTH)
    for i, (x, z, h) in enumerate(((-64, -8, 7), (-36, -8, 6.4), (-26, -7.6, 7.6), (6, -7.4, 6.6), (21, -7.4, 7.2), (38, -8, 6.4), (66, -8, 7.4))):
        _put(k, P.palm, x, z, 1.3 * i, y=y(x, z) - 0.1, h=h)
    g = k.sub(-31, y(-31, -16), -16)  # volleyball
    for s in (-1, 1):
        g.can(4.2 * s, 0, 0, 0.09, 3.2, RED, n=13)
        g.solid(4.2 * s, 0, 0.3, 0.3, 3.2, name="net post")
    for j in range(7):
        g.rod((-4.2, 1.9 + 0.2 * j, 0), (4.2, 1.9 + 0.2 * j, 0), 0.03 if j in (0, 6) else 0.014, WHITE, n=5)
    for i in range(29):
        g.rod((-4.2 + 0.3 * i, 1.9, 0), (-4.2 + 0.3 * i, 3.1, 0), 0.014, WHITE, n=4)
    for s in (-1, 1):
        g.box(0, 0.05, 5 * s, 9, 0.03, 0.12, BLUE)
        g.box(4.5 * s, 0.05, 0, 0.12, 0.03, 10, BLUE)
    _put(k, P.ball, -28.6, -13.4, y=y(-28, -13), r=0.36)
    g = k.sub(-8, y(-8, -19), -19.0)  # a lifeguard's tower
    for sx in (-1, 1):
        for sz in (-1, 1):
            g.path([(1.3 * sx, 0, 1.2 * sz), (0.95 * sx, 3.0, 0.85 * sz)], 0.1, WOOD, n=9)
        g.rod((1.25 * sx, 0.3, -1.1), (1.0 * sx, 2.8, 0.85), 0.05, WOOD, n=7)
    g.box(0, 3.05, 0, 2.6, 0.14, 2.4, WOOD)
    g.box(0, 4.15, -0.5, 2.2, 2.1, 1.3, RED)
    g.box(0, 4.3, 0.17, 1.4, 1.1, 0.06, "#31486b", GLASS)
    g.box(0, 5.35, 0, 2.8, 0.16, 2.6, WHITE)
    g.label(0, 3.5, 0.2, 1.9, 0.45, "РЯТУВАЛЬНИК", RED)
    for j in range(8):
        g.box(0, 0.35 + 0.35 * j, 1.75 - 0.09 * j, 0.8, 0.07, 0.16, WOOD)
    for sx in (-1, 1):
        g.rod((0.42 * sx, 0, 1.85), (0.42 * sx, 3.1, 1.05), 0.05, WOOD, n=7)
        for j in range(4):
            g.rod((1.25 * sx, 3.1, -1.1 + 0.75 * j), (1.25 * sx, 4.0, -1.1 + 0.75 * j), 0.035, WHITE, n=5)
        g.rod((1.25 * sx, 4.0, -1.1), (1.25 * sx, 4.0, 1.15), 0.045, WHITE, n=6)
    P.flag(g.m, g.at(1.1, 5.4, -0.8), _yaw(k), 0.8, colours=(RED, GOLD))
    g.solid(0, 0, 2.8, 2.8, 5, name="lifeguard tower")
    boat(k.sub(3.0, y(3, -19) - 0.05, -19.5, 0.5))
    boat(k.sub(26, -1.25, -30, 0.3), TEAL)
    for i, (x, z) in enumerate(((-12, -48), (-44, -70), (48, -56), (74, -90), (-80, -110))):
        boat(k.sub(x, -1.25, z, 0.5 * (-1) ** i, 1.6), (RED, TEAL, GOLD, BLUE)[i % 4], sail=True)
    _put(k, P.ferris_wheel, 58, -9.6, y=-0.5, s=1.15)
    # The promenade: lamps, benches, stalls. The hotels stand across the road.
    for i, x in enumerate(np.arange(-64, 65, 16)):
        _put(k, P.street_lamp, x, 6.6, pi / 2, h=5.4, colour="#2f4a4a")
        if abs(x) > 1:
            _put(k, P.bench, x + 4, -3.0, pi, colour=WOOD)
            _planter(k, x + 8, 7.0, 2.2, season, i)
    _put(k, P.kiosk, -20, 6.6, pi, text="МОРОЗИВО", colour=RED)
    _put(k, P.kiosk, 34, 6.6, pi, text="КУКУРУДЗА", colour=GOLD)
    _put(k, P.telescope, 9.4, -3.3, pi / 2 + 0.3, up=0.1)
    _put(k, P.telescope, 23.6, -3.3, pi / 2 - 0.3, up=0.1)
    _put(k, P.pointer, 17.8, 4.6, text="МАЯК", other="ПЛЯЖ")
    _put(k, P.bicycle, 28.2, 7.0, 0.1, colour=RED)
    _put(k, P.bicycle, -12.0, 7.0, 0.1, colour=TEAL)
    _board(k, -24.4, 5.4, "ПЛЯЖ", "", pi + 0.2, BLUE)
    for i, (x, w, f, c, name) in enumerate(((-58, 19, 4, "#f0c9a0", "ЧАЙКА"), (-35, 21, 5, "#bfe0dc", "МОРЕ"), (-12, 19, 3, "#f4d98a", "ПАЛЬМА"), (12, 22, 5, "#f2b8ac", "МАЯК"), (36, 20, 4, "#c9d6ee", "ХВИЛЯ"), (59, 20, 5, "#f0d2b0", "ОДЕСА"))):
        _hotel(k.sub(x, 0, 21.5, pi), w, f, c, name, i)
    for i, x in enumerate((-46.4, -23.4, 0.2, 24.6, 47.6)):
        _put(k, P.palm, x, 19.6, i, h=7)
    for i, (x, c) in enumerate(((-50, TEAL), (-26, RED), (4, GOLD), (28, BLUE), (50, "#8d63c9"))):
        _put(k, P.car, x, 15.4, pi / 2, y=-0.1, colour=c)
    _put(k, P.bus, -40, 11.2, y=-0.1, to="ПЛЯЖ")
    for x in (-68, 68):  # the bay closes with green hills
        for i in range(4):
            _mound(k, x * (1.5 + 0.22 * i), -3, -26 - 22 * i, (26, 13 + 4 * i, 22), not winter)
    for i, (x, z, h) in enumerate(((2.0, -4.35, 1.3), (-15, -4.35, 1.3), (27.4, -4.35, 1.3), (11.65, -20, 1.36), (16.35, -33, 1.36), (11.65, -46, 1.36), (-3, -11, -0.42), (30, -20, -0.8))):
        _put(k, P.bird, x, z, 1.7 * i, y=h, s=1.3, colour="#eef0f4")
    for i in range(150):  # shells and pebbles
        x, z = r.uniform(-62, 62), r.uniform(-22, -6)
        t = r.uniform(0.05, 0.14)
        k.soft(x, y(x, z) + 0.3 * t, z, 2 * t, 1.1 * t, 1.5 * t, shade(("#b9aea4", "#f4c6b0", CREAM)[i % 3], r.uniform(-0.15, 0.2)), R=rot(r.uniform(0, 3)), e=0.8, n=9, rows=6)
    if not winter:
        litter(k, season, 9, 120, x=60, z=(-3.5, 8), stones=0)
    _clouds(k, 9, 150, 28, 4.8, 0.2)
    return dict(WALK, pier=(14, 0.06, -10, pi), lighthouse=(14, 0.06, -56.8, 0), volleyball=(-31, float(sand(-31, -12)), -12, pi), steps=(-30, 0, -2.4, pi), seat_bench=(-12, 0.95, -3.05, pi),
                kiosk=(-20, 0, 3.6, 0), west=(-60, 0, 0, pi / 2), east=(60, 0, 0, -pi / 2))


ROUTES["seaside"] = [(-46, 0), (-6, 0), (10, -0.6), (14, 0, -5), (14, 0.06, -8), (14, 0.06, -55)]


def _tower(k, h, q, roof=RED, flag=GOLD, colour=STONE):
    """A round fortress tower."""
    k.turn(0, 0, 0, [q + 0.35, q + 0.3, q, q, q + 0.4, q + 0.4], [0, 1.0, 1.5, h - 1.3, h - 0.8, h], colour, BRICK, n=33)
    for i in range(12):
        a = i * pi / 6
        k.box((q + 0.22) * cos(a), h + 0.42, (q + 0.22) * sin(a), 0.4, 0.85, 0.34 * q, shade(colour, 0.1), BRICK, R=rot(-a))
        if i % 3 == 0:
            for y in (3.2, 6.4, 9.6):
                if y < h - 1.8:
                    k.box((q + 0.01) * cos(a), y, (q + 0.01) * sin(a), 0.14, 1.3, 0.36, INK, R=rot(-a))
                    k.box((q + 0.08) * cos(a), y - 0.74, (q + 0.08) * sin(a), 0.3, 0.14, 0.7, shade(colour, 0.25), R=rot(-a))
    if roof:
        k.turn(0, h + 0.4, 0, [q + 0.15, 0.55 * q, 0.001], [0, 1.6 * q, 2.9 * q], roof, TILES, n=33)
        t = h + 2.9 * q
        k.rod((0, t, 0), (0, t + 2.2, 0), 0.06, GOLD)
        k.sheet([[(0.05 + 0.3 * j, t + y + 0.12 * sin(1.4 * j), 0.12 * sin(1.8 * j)) for j in range(6)] for y in (2.15, 1.3)], flag)
    k.solid(0, 0, 1.8 * q, 1.8 * q, h, name="fortress tower")


def _rampart(k, w, h=6.4, d=1.6, walk=True, seed=0):
    """A straight fortress wall along X that looks good from both sides; people of the set live at +Z."""
    k.box(0, h / 2, 0, w, h, d, STONE, BRICK)
    for s in (-1, 1):
        k.box(0, 0.45, s * d / 2, w, 0.9, 0.4, shade(STONE, -0.12), BRICK)
        k.box(0, h - 0.5, s * (d / 2 + 0.05), w, 0.25, 0.4, shade(STONE, 0.2))
    _battlements(k, 0, h, -d / 2 + 0.3, w, 0.55)
    r = np.random.default_rng(seed)
    for i in range(int(w * 1.1)):
        k.soft(r.uniform(-w / 2 + 0.6, w / 2 - 0.6), r.uniform(1.1, h - 1), d / 2 + 0.02, r.uniform(0.5, 1.0), r.uniform(0.3, 0.45), 0.2, shade(STONE, r.uniform(-0.2, 0.25)), e=0.35, n=11, rows=6)
    if walk:  # a wooden gallery for the guards
        k.box(0, h - 1.3, d / 2 + 0.75, w, 0.16, 1.5, WOOD)
        for i in range(int(w / 3.2) + 1):
            x = -w / 2 + 0.4 + (w - 0.8) * i / int(w / 3.2)
            k.box(x, h / 2 - 0.65, d / 2 + 1.35, 0.24, h - 1.3, 0.24, DARKWOOD)
            k.rod((x, h - 2.4, d / 2), (x, h - 1.4, d / 2 + 1.2), 0.08, DARKWOOD, n=7)
            k.box(x, h - 0.75, d / 2 + 1.42, 0.12, 1.0, 0.12, DARKWOOD)
        k.box(0, h - 0.3, d / 2 + 1.42, w, 0.12, 0.14, WOOD)
    k.solid(0, 0, w, d + 0.3, h, name="fortress")


@place((4, 4.6, 15), (-1, 4.4, -16), 60)
def fortress(k, season="summer"):
    """A fortress, 90 x 80: a moat with a bridge, a gate, a wide yard inside walls, a keep, a smithy, stables, a market, a training ground, a well."""
    leaf = season != "winter"
    height = _terrain(k, "grass", season, flat=(66, 52), dips=[(-37.5, -14, 4.6, 200, 2.0)], centre=(0, -14))
    yard = "cobble" if leaf else "snow"
    ground(k.m, yard, 62, 66, k.at(1.5, 0.03, -13.6))
    ground(k.m, yard, 6, 8.4, k.at(-31.2, 0.035, -0.5))
    _trail(k, [(-95, 0), (-42.5, 0)], 4.6, "dirt" if leaf else "snow", height, edge="#a39787")
    x, z = np.meshgrid(np.linspace(-41.6, -33.4, 5), np.linspace(-90, 60, 60))
    q = np.stack((x, 0 * x - 0.75, z), 2) @ k.R.T + k.o
    k.m.add(q, WATER if leaf else SHINY, ink("#3a7f98" if leaf else "#cfe6f4"), n=np.broadcast_to(V(0, 1, 0), q.shape), closed=False)
    # Walls: north, east, west with the gate, south behind the camera.
    _rampart(k.sub(1.5, 0, -46), 62, 7.2, seed=1)
    _rampart(k.sub(32.5, 0, -13.5, -pi / 2), 65, 6.4, seed=2)
    _rampart(k.sub(-29.5, 0, -26.8, pi / 2), 38.4, 6.4, seed=3)
    _rampart(k.sub(-29.5, 0, 12.4, pi / 2), 13.0, 6.4, seed=4, walk=False)
    _rampart(k.sub(1.5, 0, 19.0, pi), 62, 6.4, seed=5, walk=False)
    for x, z in ((-29.5, -46), (32.5, -46), (32.5, 19.0), (-29.5, 19.0)):
        _tower(k.sub(x, 0, z), 11.5, 2.8, BLUE, RED)
    for z in (-6.0, 5.0):
        _tower(k.sub(-29.8, 0, z), 10.0, 1.9, RED, GOLD)
    k.box(-29.6, 6.6, -0.5, 2.6, 2.6, 9.0, STONE, BRICK)
    _battlements(k.sub(-30.8, 0, -0.5, pi / 2), 0, 7.9, 0, 9.0, 0.5)
    for s in (-1, 1):
        g = k.sub(-29.6 + 1.32 * s, 0, -0.5, s * pi / 2)
        for i in range(13):
            a = pi * i / 12
            g.box(2.9 * cos(a), 3.6 + 1.75 * sin(a), 0.05, 0.74, 0.8, 0.5, shade(STONE, 0.12 + 0.08 * (i % 2)), R=_roll(a))
        for e in (-1, 1):
            g.box(2.95 * e, 1.8, 0, 0.7, 3.6, 0.35, shade(STONE, 0.1), BRICK)
        P.shield(g.m, g.at(0, 6.9, 0.1), s * pi / 2 + _yaw(k), 1.0)
    for i in range(9):  # the raised portcullis
        z = -2.9 + 0.6 * i
        k.rod((-29.6, 4.6, z), (-29.6, 5.6, z), 0.07, IRON)
        k.turn(-29.6, 4.6, z, [0.1, 0.001], [0, -0.32], IRON, n=9)
    for i in range(28):  # a drawbridge on chains
        k.box(-43.4 + 0.42 * i, 0.06, -0.5, 0.4, 0.16, 4.8, shade(WOOD, 0.07 * ((i * 5) % 4) - 0.12))
    for s in (-1, 1):
        k.box(-37.6, 0.24, -0.5 + 2.45 * s, 11.8, 0.24, 0.2, DARKWOOD)
        for i in range(13):
            u = i / 12
            k.ball(-42.2 + 11.4 * u, 0.4 + 5.6 * u - 0.7 * sin(pi * u), -0.5 + 2.45 * s, 0.12, IRON, n=9, rows=6)
        k.path([(-42.2 + 11.4 * u, 0.4 + 5.6 * u - 0.7 * sin(pi * u), -0.5 + 2.45 * s) for u in np.linspace(0, 1, 13)], 0.05, IRON, n=7)
        _put(k, P.torch, -28.0, -0.5 + 3.9 * s, pi / 2, y=2.6, wall=True)
    # The keep.
    g = k.sub(2, 0, -37)
    g.box(0, 6.5, 0, 15, 13, 9, shade(STONE, 0.08), BRICK)
    g.solid(0, 0, 15.2, 9.2, 13, name="fortress")
    for y in (4.9, 9.2, 12.8):
        g.box(0, y, 4.55, 15.3, 0.3, 0.4, shade(STONE, 0.28))
    _battlements(g, 0, 13, 4.2, 15, 0.7)
    for s in (-1, 1):
        _tower(g.sub(7.6 * s, 0, 4.0), 15.5, 2.0, RED, GOLD, shade(STONE, 0.08))
        for y in (6.9, 11.0):
            _window(g.sub(0, 0, 4.5), 3.0 * s, y, 1.1, 2.0, "#a9a49e", 0, False, 2)
        g.rod((3.9 * s - 0.8, 8.8, 4.85), (3.9 * s + 0.8, 8.8, 4.85), 0.05, GOLD, SHINY)
        u = np.linspace(-0.7, 0.7, 11)
        g.sheet([np.c_[3.9 * s + u, 0 * u + y, 4.95 + 0.06 * np.sin(6 * u + y)] for y in (8.75, 7, 5.6)] + [np.c_[3.9 * s + u, 4.7 + 0.9 * np.abs(u), 4.95 + 0 * u]], (RED, BLUE)[s > 0])
        g.box(3.9 * s, 7.0, 5.08, 0.24, 1.5, 0.05, GOLD)
        g.box(3.9 * s, 7.3, 5.08, 0.9, 0.24, 0.05, GOLD)
    _window(g.sub(0, 0, 4.5), 0, 8.4, 1.6, 2.6, "#a9a49e", 0, True, 1)
    g.box(0, 2.3, 4.5, 3.0, 4.2, 0.24, "#6b4426")
    for i in range(6):
        g.box(-1.2 + 0.48 * i, 2.3, 4.66, 0.42, 4.1, 0.1, shade("#7a4a2c", 0.06 * (-1) ** i))
    for y in (1.2, 3.4):
        g.box(0, y, 4.74, 2.9, 0.18, 0.08, IRON)
    for i in range(13):
        a = pi * i / 12
        g.box(1.75 * cos(a), 4.1 + 1.2 * sin(a), 4.7, 0.6, 0.42, 0.5, shade(STONE, 0.2 + 0.08 * (i % 2)), R=_roll(a))
    for i in range(3):
        g.box(0, 0.1 + 0.16 * i, 6.2 - 0.4 * i, 5.0 - 0.4 * i, 0.2, 2.6 - 0.8 * i, shade(PALE, 0.06 * i))
    for s in (-1, 1):
        _put(k, P.torch, 2 + 2.6 * s, -32.2, y=3.0, wall=True)
        _put(k, P.cannon, 2 + 5.4 * s, -28.0, -pi / 2)
    # The smithy in the north-east corner.
    g = k.sub(24, 0, -34, -0.5)
    for x in (-3.4, 3.4):
        for z in (-2.2, 2.2):
            g.box(x, 1.9, z, 0.34, 3.8, 0.34, DARKWOOD)
            g.solid(x, z, 0.4, 0.4, 3.8, name="smithy post")
    for s in (-1, 1):
        g.box(0, 4.6, 1.45 * s, 8.2, 0.2, 3.3, "#8a5a38", TILES, R=tilt(0.5 * s))
    g.box(-1.6, 0.9, -1.4, 2.6, 1.8, 1.6, "#8d8a92", BRICK)
    g.box(-1.6, 3.8, -1.6, 1.4, 5.0, 1.1, "#8d8a92", BRICK)
    for i in range(16):
        g.ball(-1.6 + 0.85 * cos(2.4 * i) * (i / 16) ** 0.5, 1.86, -1.2 + 0.5 * sin(2.4 * i) * (i / 16) ** 0.5, 0.17, ("#ff7a2a", "#ffb03a", "#3a3138")[i % 3], GLOW if i % 3 < 2 else CLOTH, n=9, rows=6)
    g.solid(-1.6, -1.4, 2.6, 1.7, 2, name="forge")
    g.can(1.2, 0, 0.2, 0.45, 0.9, DARKWOOD, n=17)
    g.box(1.2, 1.12, 0.2, 1.1, 0.34, 0.44, IRON)
    g.turn(1.75, 1.12, 0.2, [0.16, 0.001], [0, 0.6], IRON, R=_roll(-pi / 2), n=13)
    g.solid(1.2, 0.2, 1.2, 0.9, 1.3, name="anvil")
    _put(g, P.hammer, 1.0, 0.2, 0.4, y=1.3)
    _put(g, P.barrel, 2.6, -1.4)
    for i in range(4):
        _put(g, P.sword, -3.1 + 0.36 * i, -2.0, y=1.0, s=0.8)
    # The stables along the east wall.
    g = k.sub(27.0, 0, -10, -pi / 2)
    g.box(0, 3.6, -0.6, 15, 0.2, 5.0, "#b98a4a", TILES, R=tilt(0.24))
    for i in range(5):
        x = -7.2 + 3.6 * i
        g.box(x, 1.6, 1.6, 0.26, 3.2, 0.26, DARKWOOD)
        g.box(x, 0.9, 0, 0.16, 1.6, 3.2, WOOD, PLANKS)
        g.solid(x, 0.1, 0.3, 3.3, 3, name="stable wall")
        if i < 4:
            g.box(x + 1.8, 0.75, 1.6, 3.3, 0.16, 0.12, WOOD)
            g.box(x + 1.8, 1.35, 1.6, 3.3, 0.16, 0.12, WOOD)
            g.solid(x + 1.8, 1.6, 3.0, 0.2, 1.4, name="stable rail")
    for i, c in enumerate(("#a5673a", "#5a3a2c", "#d9c3a0")):
        P.horse(g.m, g.at(-5.4 + 3.6 * i, 0, -0.2), -pi - 0.0 + _yaw(k), 0.95, colour=c, solid=False)
    _put(g, P.haystack, 9.6, 0.2, h=2.0)
    # Market, well, training ground, throne.
    for i, (x, z, text, goods, c) in enumerate(((-21, -12, "ХЛІБ", ("orange", "lemon"), GOLD), (-21, -19, "СИР", ("lemon", "egg"), RED), (-21, -26, "ОВОЧІ", ("cabbage", "carrot"), GREEN))):
        _put(k, P.stall, x, z, pi / 2, text=text, goods=goods, colours=(c, CREAM), price="3 гр", fine=i == 0)
    _put(k, P.well, -6, -14, s=1.15)
    for i, x in enumerate((9, 12.5, 16)):  # straw men to practise on
        g = k.sub(x, 0, -21.4, 0.1 * (i - 1))
        g.can(0, 0, 0, 0.09, 2.6, DARKWOOD, n=11)
        g.box(0, 1.9, 0, 1.7, 0.12, 0.12, DARKWOOD)
        g.soft(0, 1.5, 0, 0.8, 1.3, 0.6, "#e2bd5c", CLOTH, e=0.6)
        g.ball(0, 2.5, 0, 0.34, "#e8cb7a", CLOTH)
        for j in range(3):
            g.can(0, 1.5, 0.27 + 0.02 * j, 0.36 - 0.12 * j, 0.03, (RED, CREAM, RED)[j], R=tilt(pi / 2), n=21)
        for j in range(24):
            a = 2.4 * j
            g.rod((0.3 * cos(a), 0.95 + 0.05 * (j % 3), 0.24 * sin(a)), (0.45 * cos(a), 0.65, 0.36 * sin(a)), 0.02, "#d9b85a", n=4)
        g.solid(0, 0, 1.0, 0.7, 2.6, name="straw man")
    w = k.sub(19.6, 0, -17.6, -0.9)
    for y in (0.5, 1.5):
        w.box(0, y, 0, 2.4, 0.12, 0.14, WOOD)
    for x in (-1.2, 1.2):
        w.box(x, 0.9, 0, 0.14, 1.8, 0.5, DARKWOOD)
    for i in range(4):
        P.sword(w.m, w.at(-0.9 + 0.5 * i, 0.45, 0.14), w_yaw(w))
    w.solid(0, 0, 2.5, 0.6, 1.8, name="arms")
    g = k.sub(13, 0, -8.6, -0.35)
    for i in range(2):
        g.box(0, 0.12 + 0.24 * i, -0.2 * i, 5.0 - 0.8 * i, 0.24, 3.8 - 0.7 * i, shade(STONE, 0.15 * i))
    g.box(0, 0.495, 0.2, 1.3, 0.03, 3.0, RED, CLOTH)
    P.throne(g.m, g.at(0, 0.48, -0.5), w_yaw(g))
    for x in (-1.8, 1.8):
        for z in (-1.4, 1.0):
            g.turn(x, 0.48, z, [0.13, 0.08, 0.08, 0.13], [0, 0.2, 5.0, 5.2], GOLD, SHINY, n=15)
            g.ball(x, 5.8, z, 0.16, GOLD, SHINY)
    P.awning_strip(g, 0, 5.75, -1.5, 4.0, 2.7, (BLUE, GOLD), 9, 0.5)
    g.solid(0, 0, 4.9, 3.8, 0.45, name="steps")
    _put(k, P.cart, -13.6, -5.2, 0.4)
    _put(k, P.chest, 8.4, -8.0, 0.3, open=0.8)
    for x, z in ((-10.6, -35), (-12.0, -36), (-10.9, -36.8), (28.0, -25.4)):
        _put(k, P.barrel, x, z)
    for i, (x, z) in enumerate(((-17.6, -9.0), (-17.4, -22.6), (18.6, -29.6))):
        _put(k, P.crate, x, z, 0.3 * i, kind=("apple", "cabbage", None)[i], s=1.1)
    for i, (x, z) in enumerate(((-24.5, 9), (-14, 11), (14, 12.5), (21, 11), (27, 8), (-24, -39))):
        _tree(k, x, 0, z, season, i, "tree", 6.5, thick=0.7)
    for i, (x, z) in enumerate(((-9, 8.6), (9.4, 8.8))):
        _put(k, P.bench, x, z, pi, colour="#8a5a3a")
        _put(k, P.barrel, x + 3, z + 0.2, fill="#6f8f3a")
    for i, (x, z) in enumerate(((-3.4, -10.6), (-8.4, -17.0), (5.6, -12.4))):
        _put(k, P.hen, x, z, 1.8 * i, colour=("#f6efe2", "#c9743a", "#7a4a3a")[i])
    _put(k, P.goose, 3.6, -16, 0.7)
    _put(k, P.dog, -11.5, -8.4, 0.5, sit=True, colour="#8a5a3a")
    for i in range(6):
        k.leaves(-18 + 0.5 * i, 1.2 + 0.7 * (i % 3), -44.95, (0.6, 0.9, 0.2), LEAVES[season][2] if season != "spring" else "#5fa544", 80, 0.26, i)
    r = np.random.default_rng(1)
    if leaf:
        for i in range(260):
            x, z, q = r.uniform(-26, 28), r.uniform(-34, 9), r.uniform(0.08, 0.2)
            if i % 3:
                k.soft(x, 0.03, z, 2 * q, 0.07, 1.6 * q, shade("#a39b98", r.uniform(-0.2, 0.2)), R=rot(r.uniform(0, 3)), e=0.6, n=9, rows=6)
            else:
                k.rod((x, 0.05, z), (x + 0.2, 0.055, z + 0.1), 0.012, "#e2bd5c", n=4)
        lawn(k, [(1.5, -13, 66, 68), (-60, 0, 40, 5.4), (-37.5, 0, 9.4, 200)], 3600, x=80, z=(-24, 20), height=height, seed=3)
    _grove(k, height, season, _belt(56, 50, 58, 21, 30, (0, -14), free=[(-37.5, 0, 13, 300), (-60, 0, 90, 9)]) + [(-52, -10), (-60, 9), (-70, -9), (-50, 13)], 4)
    _clouds(k, seed=0.5)
    return dict(WALK, seat_throne=(13 - 0.4 * sin(-0.35), 1.53, -8.6 - 0.4 * cos(-0.35), -0.35), gate=(-24, 0, 0, -pi / 2), outside=(-52, 0, 0, pi / 2), keep=(2, 0, -26.8, 0), well=(-6, 0, -11.6, pi), smithy=(20.6, 0, -29.4, 0.9 * pi),
                market=(-18.0, 0, -15.6, -pi / 2), training=(12.5, 0, -18.6, pi), stables=(22.6, 0, -10, pi / 2))


ROUTES["fortress"] = [(-66, 0), (-44, 0), (-43, 0.14, -0.3), (-32, 0.14, -0.5), (-31, 0, -0.5), (-16, 0), (-4, -4), (1, -10), (2, -18), (2, -27)]


def w_yaw(g):
    return float(np.arctan2(g.R[0, 2], g.R[2, 2]))


_BED = _way([(3, -44), (2, -36), (-2, -26), (-4, -16), (0, -6), (0, 6), (5, 18), (2, 34), (8, 52)], 1.0, 3)


def _valley_cut(x, z):
    """How deep the river has cut the ground."""
    near = np.full(np.shape(x), 1e9)
    for a, b in _BED:
        near = np.minimum(near, np.hypot(x - a, z - b))
    return 1.5 * np.clip(1 - (near - 2.4) / 2.6, 0, 1)


def _valley_height(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float)
    far = np.maximum(np.hypot(x / 64, (z + 10) / 40) - 1, 0) * 40
    y = far * 0.3 * (0.8 + 0.3 * np.sin(x * 0.08 + 1) + 0.25 * np.sin(z * 0.1))
    q = np.clip(1.5 - np.hypot((x - 54) / 15, (z + 9) / 14), 0, 1)  # the lookout
    y = y + 5.5 * q * q * (3 - 2 * q)
    return y + 0.12 * np.sin(0.5 * x) * np.sin(0.4 * z) * np.clip(np.abs(z) / 4 - 0.6, 0, 1) - _valley_cut(x, z)


@place((4, 4.6, 15), (0, 3.8, -14), 60)
def valley(k, season="summer"):
    """A mountain valley, 150 x 110: a trail through a forest, a river with a waterfall and a log bridge, a camp, a cave, a lookout on a hill, peaks all round."""
    leaf = season != "winter"
    bed, cut, height = _BED, _valley_cut, _valley_height
    x, z = np.meshgrid(np.linspace(-120, 120, 220), np.linspace(-110, 70, 170))
    y = height(x, z)
    gz, gx = np.gradient(y, z[:, 0], x[0])
    n = np.stack((-gx, np.ones_like(y), -gz), 2)
    n /= np.linalg.norm(n, axis=2)[..., None]
    q = np.stack((x, y, z), 2) @ k.R.T + k.o
    if leaf:
        k.m.add(q, GROUND, GROUNDS.index("grass"), n=n @ k.R.T, closed=False)
    else:
        k.m.add(q, 20, n=n @ k.R.T, closed=False)
    d = np.gradient(bed, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    u = np.linspace(-3.9, 3.9, 7)
    p = np.stack((bed[:, None, 0] - d[:, None, 1] * u, 0 * u + np.full((len(bed), 1), -0.62), bed[:, None, 1] + d[:, None, 0] * u), 2) @ k.R.T + k.o
    k.m.add(p, WATER, ink("#3f9fc0"), n=np.broadcast_to(V(0, 1, 0), p.shape), closed=False)
    r = np.random.default_rng(7)
    for i in range(len(bed)):  # stones on the banks and in the water
        for s in (-1, 1):
            for _ in range(2):
                t, w = r.uniform(0.18, 0.6), r.uniform(3.0, 4.3)
                a, b = bed[i, 0] - d[i, 1] * s * w, bed[i, 1] + d[i, 0] * s * w
                if abs(b) < 2.6:
                    t *= 0.5
                k.soft(a, float(height(a, b)) + 0.25 * t, b, 2 * t, 1.2 * t, 1.6 * t, shade("#9a96a0", 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.6, n=11, rows=7)
        if i % 4 == 0 and abs(bed[i, 1]) > 4:
            t = r.uniform(0.4, 0.8)
            a, b = bed[i] + r.uniform(-1.4, 1.4, 2)
            k.soft(a, -0.6, b, 2 * t, 1.3 * t, 1.6 * t, "#8d8a96", R=rot(r.uniform(0, 3)), e=0.6, n=13, rows=9)
            k.path([(a + (t + 0.25) * cos(v), -0.59, b + (0.8 * t + 0.25) * sin(v)) for v in np.linspace(0, 2 * pi, 15)], 0.05, "#eef8ff", CLOTH, n=6)
    # The waterfall between two cliffs.
    for i in range(58):
        s = (-1) ** i
        a, b, t = 3 + s * r.uniform(3.6, 13), -46 - r.uniform(-1.5, 5), r.uniform(1.4, 3.2)
        k.soft(a, r.uniform(-0.5, 9.5) * max(0.3, 1 - abs(a - 3) / 22), b, 2 * t, 1.7 * t, 1.6 * t, shade("#8a8794", 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.4, n=15, rows=9)
    k.soft(3, 4.2, -48.6, 9, 10.5, 5, "#77748a", e=0.35, n=33, rows=17)
    v = np.linspace(-2.6, 2.6, 27)
    rows = [np.stack((3 + v * (1 + 0.12 * t), 9.7 - 10.4 * t**1.7 + 0 * v, -46.4 + 2.6 * t + 0.14 * np.sin(5 * v + 6 * t)), 1) for t in np.linspace(0, 1, 15)]
    k.sheet(rows, "#bfe6f4", SHINY)
    k.sheet([np.c_[q[:, 0], q[:, 1] + 0.02, q[:, 2] - 0.05] for q in rows][::-1], "#d8f1fa", CLOTH)
    for i in range(17):  # white threads and foam
        a = -2.4 + 0.3 * i
        k.path([(3 + a * (1 + 0.12 * t), 9.72 - 10.4 * t**1.7, -46.28 + 2.6 * t + 0.14 * sin(5 * a + 6 * t)) for t in np.linspace(0, 1, 11)], 0.05 + 0.03 * (i % 3), "#ffffff", CLOTH, n=6)
    for i in range(46):
        a, b = r.uniform(-3.6, 3.6), r.uniform(-1.4, 1.6)
        k.ball(3 + a, -0.55 + 0.35 * r.uniform() * (1 - abs(a) / 4), -43.6 + b, r.uniform(0.25, 0.6), "#f6fcff", CLOTH, n=11, rows=8)
    # The trail, the log bridge, the way up.
    way = [(-90, 0), (-4.6, 0)]
    up = [(4.6, 0), (26, 0), (36, -1), (46, -5), (54, -9)]
    path = "dirt" if leaf else "snow"
    _trail(k, way, 3.6, path, height, 0.05, "#8f8a92")
    _trail(k, up, 3.4, path, height, 0.13, "#8f8a92", 3)
    _trail(k, [(12, 0), (13, -8), (17, -17), (24, -26)], 2.6, path, height, 0.05, "#8f8a92", 5)
    for i in range(30):
        k.box(-4.93 + 0.34 * i, 0.0, 0, 0.32, 0.16, 3.0, shade(WOOD, 0.07 * ((i * 5) % 4) - 0.12))
    for s in (-1, 1):
        k.rod((-5.2, -0.25, 1.1 * s), (5.2, -0.25, 1.1 * s), 0.24, "#8a5a38", n=13)
        for x in (-5, -2.5, 0, 2.5, 5):
            k.can(x, -0.2, 1.5 * s, 0.1, 1.45, "#8a5a38", n=11)
            k.ball(x, 1.25, 1.5 * s, 0.12, shade(WOOD, 0.2), n=11, rows=8)
        for y in (0.6, 1.1):
            k.rod((-5.1, y, 1.5 * s), (5.1, y, 1.5 * s), 0.07, "#9a6a42", n=9)
        k.solid(0, 1.55 * s, 10.4, 0.2, 1.3, name="bridge rail")
    # The camp.
    y = lambda a, b: float(height(a, b))
    _put(k, P.campfire, -22, -7.6)
    for i, (x, z, a) in enumerate(((-24.6, -7.8, pi / 2), (-19.4, -7.8, pi / 2), (-22, -10.2, 0))):
        _put(k, P.log, x, z, a, y=y(x, z), w=2.4)
    _put(k, P.tent, -28.6, -11.6, 0.6, y=y(-28.6, -11.6), s=1.2)
    _put(k, P.tent, -16.4, -13.0, -0.5, y=y(-16.4, -13), s=1.1, colour=TEAL)
    _put(k, P.backpack, -25.6, -5.2, 0.4, y=y(-25.6, -5.2))
    _put(k, P.guitar, -17.9, -5.4, 0.3, y=y(-17.9, -5.4) + 1.0)
    _put(k, P.pot, -20.4, -5.6, y=y(-20.4, -5.6))
    # The cave.
    g = k.sub(26.5, y(24, -26), -31.5, -0.35)
    for i in range(44):
        a = pi * (i % 15) / 14
        q = 3.3 + 1.6 * (i // 15) + r.uniform(-0.2, 0.4)
        t = r.uniform(1.1, 1.9)
        g.soft(q * cos(a), q * sin(a) * 1.05, -0.8 * (i // 15) + r.uniform(-0.5, 0.5), 2 * t, 1.6 * t, 1.7 * t, shade("#8a8794", 0.05 * float(r.integers(-4, 5))), R=rot(r.uniform(0, 3)), e=0.45, n=15, rows=9)
    g.soft(0, 3.5, -8, 15, 9, 11, "#77748a", e=0.5, n=33, rows=17)
    g.ball(0, 1.3, -2.2, (3.0, 3.0, 0.9), "#17131f", CLOTH)
    g.solid(0, -5, 13, 8, 8, name="rocks")
    for s in (-1, 1):
        g.solid(4.4 * s, 0.2, 3.2, 2.6, 5, name="rocks")
    _put(g, P.torch, -2.9, 1.7, y=2.2, wall=True)
    _put(g, P.chest, 1.2, 0.9, -0.3, open=0.8)
    # The lookout with a pavilion, a telescope and a flag.
    top = y(54, -9)
    _gazebo(k.sub(57.4, y(57.4, -12.5) - 0.05, -12.6, -0.5))
    _put(k, P.telescope, 50.8, -11.6, pi, y=y(50.8, -11.6), up=0.05)
    _put(k, P.flag, 60.6, -7, y=y(60.6, -7), s=1.3)
    _put(k, P.pointer, 14.6, -3.4, y=y(14.6, -3.4), text="ПЕЧЕРА", other="ВЕРШИНА")
    _put(k, P.pointer, -9.4, -3.2, y=y(-9.4, -3.2), text="ВОДОСПАД", other="ТАБІР")
    # The forest.
    keep = lambda x, z: abs(z) > 3.6 + 0.02 * abs(x) and float(cut(np.array(x), np.array(z))) < 0.02 and not (-33 < x < -12 and -17 < z < -3) and not (9 < x < 36 and -44 < z < -2) and not (40 < x < 66 and -20 < z < 0) and not (-5 < x < 14 and z < -14) and not (-14 < x < 14 and 4 < z < 22)
    spots = []
    for i in range(1500):
        x, z = r.uniform(-86, 86), r.uniform(-70, 40)
        if keep(x, z) and (z < 5 or z > 9 or abs(x) > 60) and all(np.hypot(x - a, z - b) > 3.8 for a, b in spots):
            spots.append((x, z))
        if len(spots) == 150:
            break
    _grove(k, height, season, spots, 6, 18, ("fir", "birch", "fir", "tree"))
    used = []
    for i in range(34):
        x, z = r.uniform(-56, 44), r.choice([-1, 1]) * r.uniform(2.9, 6)
        if any(np.hypot(x - a, z - b) < 2.2 for a, b in used + spots):
            continue
        used.append((x, z))
        if float(cut(np.array(x), np.array(z))) > 0.02 or 8 < x < 17 or -31 < x < -13 or 30 < x:
            continue
        if i % 3 == 0:
            _put(k, P.rock, x, z, i, y=y(x, z) - 0.1, s=r.uniform(0.4, 0.8), seed=i)
        elif leaf and i % 3 == 1:
            for j in range(3):
                _put(k, P.mushroom, x + 0.4 * j, z + 0.25 * (j % 2), j, y=y(x, z), s=0.7 + 0.2 * j, colour=(RED, "#a9683a")[i % 2])
        elif leaf:
            _put(k, P.bush, x, z, y=y(x, z), s=0.8, seed=i, colour=LEAVES[season][i % 3], berries=RED if i % 2 else None)
    for i, (x, z, w, h, c) in enumerate(((-120, -150, 120, 62, 0), (-40, -170, 110, 86, 1), (42, -165, 120, 74, 2), (120, -140, 110, 60, 3), (170, -40, 90, 52, 4), (-175, -40, 90, 54, 5), (-110, 130, 120, 56, 6), (20, 160, 130, 64, 7), (130, 110, 110, 52, 8))):
        _peak(k, x, z, h, 0.52 * w, c, line=0.6 if leaf else 0.4, rock="#6f7c78" if leaf else "#66708c")
    _put(k, P.rabbit, -38, -4.4, 0.6, y=y(-38, -4.4))
    _put(k, P.rabbit, 21, 3.6, 2.6, y=y(21, 3.6))
    _put(k, P.goat, 40, -10, 0.5, y=y(40, -10))
    _put(k, P.stump, -48, -3.8, y=y(-48, -3.8))
    _put(k, P.bench, 31, -4.6, y=y(31, -4.6))
    for i in range(3):
        _put(k, P.bird, -2.5 + 2.5 * i, 1.5, 0.7 * i, y=1.37)
    if leaf:
        lawn(k, [(0, 0, 200, 4.2), (0, 0, 10, 200), (-22, -8, 7, 6), (17, -14, 10, 26), (48, -5, 24, 8)], 8000, x=66, z=(-30, 14), height=height, seed=6)
        litter(k, season, 9, 500, x=62, z=(-1.6, 1.6), stones=0)
    _clouds(k, 8, 120, 40, 4.6, 0.4)
    return dict(WALK, camp=(-22, y(-22, -4.6), -4.8, pi), bridge=(0, 0.08, 0, pi), left=(-9, 0, 0, pi / 2), right=(8, 0, 0, -pi / 2), cave=(24.4, y(24.4, -27), -27, -0.35), lookout=(54, top, -8.6, -2.6), waterfall=(-5.6, y(-5.6, -33), -33, 2.6), forest=(-55, 0, 0, pi / 2))


ROUTES["valley"] = [(-62, 0), (-5.4, 0), (-4.8, 0.08, 0), (4.8, 0.08, 0), (5.4, 0)] + [(float(a), float(_valley_height(a, b)) + 0.13, float(b)) for a, b in _way([(7, 0), (26, 0), (36, -1), (46, -5), (53, -8.6)], 1.0)]



# ---------- under a roof ----------
def _cell(k, x0, x1, wall, floor="boards", panel=None, trim=CREAM, h=5.6, z=-4.5, front=8.0, paper=True):
    """One room of a row: the floor, the back wall at z with skirting, dado and cornice, the ceiling. It is open towards +Z."""
    w, x = x1 - x0, (x0 + x1) / 2
    ground(k.m, floor, w, front - z, k.at(x, 0, (front + z) / 2)) if abs(_yaw(k)) < 1e-6 else k.box(x, -0.05, (front + z) / 2, w, 0.1, front - z, "#c98f55")
    k.box(x, h / 2, z - 0.1, w, h, 0.2, wall, PAPER if paper else CEILING)
    for y, t, out in ((0.17, 0.34, 0.07), (0.37, 0.07, 0.1), (0.03, 0.06, 0.12), (h - 0.07, 0.14, 0.26), (h - 0.2, 0.12, 0.17), (h - 0.32, 0.12, 0.09)):
        k.box(x, y, z + out / 2, w, t, out, trim, CEILING)
    if panel:
        k.box(x, 1.05, z + 0.015, w, 1.4, 0.03, panel, CEILING)
        k.box(x, 1.76, z + 0.065, w, 0.12, 0.13, trim, CEILING)
        n = round(w / 1.35)
        for j in range(n):
            u = x0 + w * (j + 0.5) / n
            k.box(u, 1.03, z + 0.045, w / n - 0.26, 0.98, 0.05, shade(panel, 0.1))
            k.box(u, 1.03, z + 0.07, w / n - 0.46, 0.78, 0.04, shade(panel, -0.04))
    k.box(x, h + 0.1, (front + z) / 2, w, 0.2, front - z, shade(CREAM, 0.4), CEILING)
    k.solid(x, z - 0.1, w, 0.2, h, name="wall")


def _between(k, x, left, right, z0=-4.5, z1=4.5, h=5.6, gap=1.35, door=3.9, leaf=None, trim=CREAM, outside=0):
    """A wall between two rooms across the lane, with an open doorway at z = 0. gap is half its width, leaf the colour of an open door, outside=-1 or 1 the side in the open air."""
    for s, c in ((-1, left), (1, right)):
        for a, b in ((z0, -gap), (gap, z1)):
            k.box(x + 0.08 * s, h / 2, (a + b) / 2, 0.16, h, b - a, c, PLASTER if s == outside else PAPER)
            for y, t, out in ((0.17, 0.34, 0.07), (h - 0.1, 0.2, 0.16)):
                k.box(x + s * (0.16 + out / 2), y, (a + b) / 2, out, t, b - a, trim, CEILING)
        k.box(x + 0.08 * s, (h + door) / 2, 0, 0.16, h - door, 2 * gap, c, PLASTER if s == outside else PAPER)
        for e in (-1, 1):
            k.box(x + 0.2 * s, door / 2, e * (gap + 0.12), 0.1, door + 0.1, 0.3, trim)
        k.box(x + 0.2 * s, door + 0.15, 0, 0.12, 0.34, 2 * gap + 0.7, trim)
        k.box(x + 0.24 * s, door + 0.36, 0, 0.2, 0.1, 2 * gap + 0.9, trim)
    k.box(x, 0.02, 0, 0.5, 0.05, 2 * gap, DARKWOOD)
    k.box(x, h / 2, z1 + 0.05, 0.36, h, 0.12, trim, CEILING)
    for a, b in ((z0, -gap), (gap, z1)):
        k.solid(x, (a + b) / 2, 0.4, b - a, h, name="wall")
    if leaf:  # the door stands open against the wall
        g = k.sub(x + 0.42, 0, -gap - 1.15, pi / 2)
        g.box(0, 1.9, 0, 2.1, 3.7, 0.14, leaf)
        for y, t in ((1.0, 1.2), (2.7, 1.5)):
            for e in (-1, 1):
                g.box(0.48 * e, y, 0.08, 0.74, t, 0.05, shade(leaf, 0.12))
                g.box(0.48 * e, y, 0.11, 0.54, t - 0.2, 0.04, shade(leaf, -0.06))
        g.ball(-0.85, 1.85, 0.16, 0.08, GOLD, SHINY)
        g.solid(0, 0.05, 2.1, 0.3, 3.7, name="wall door")


def _roof(k, x0, x1, y, z0, z1, h, colour="#a9543f"):
    """A gable roof along X that lets the light of the rooms through."""
    w, x, m = x1 - x0, (x0 + x1) / 2, (z0 + z1) / 2
    n = 11
    a = np.arctan2(h, m - z0)
    L = np.hypot(h, m - z0) / n
    for s in (-1, 1):
        for i in range(n):  # rows of shingles that lie over each other
            u = (i + 0.5) / n
            k.box(x, y + h * u + 0.05, m - s * (m - z0) * (1 - u), w + 1.0, 0.13, L * 1.35, shade(colour, 0.05 * (i % 3) - 0.05), CEILING, R=tilt(-s * (a - 0.06)))
    k.rod((x0 - 0.5, y + h + 0.12, m), (x1 + 0.5, y + h + 0.12, m), 0.18, shade(colour, -0.15), CEILING)
    for e, q in ((-1, x0), (1, x1)):  # the gables, with boards and a round window
        k.sheet([[(q, y + h, m)] * 2, [(q, y, z0), (q, y, z1)]], "#f3e3c2", CEILING)
        g = k.sub(q + 0.04 * e, y, m, e * pi / 2)
        g.can(0, 0.42 * h, 0, 0.62, 0.1, CREAM, CEILING, R=tilt(pi / 2), n=29)
        g.can(0, 0.42 * h, 0.06, 0.48, 0.1, "#31486b", CEILING, R=tilt(pi / 2), n=29)
        g.box(0, 0.42 * h, 0.18, 0.08, 0.96, 0.05, CREAM, CEILING)
        g.box(0, 0.42 * h, 0.18, 0.96, 0.08, 0.05, CREAM, CEILING)
        g.box(0, 0.05, 0.06, z1 - z0, 0.3, 0.16, CREAM, CEILING)


def _front(k, cells, h, z=8.0, step=4.6, frame=CREAM):
    """The fourth wall, with windows, for takes that stay inside."""
    for x0, x1, wall, *_ in cells:
        w, x = x1 - x0, (x0 + x1) / 2
        k.box(x, h / 2, z + 0.1, w, h, 0.2, wall, CEILING)
        for y, t, out in ((0.17, 0.34, 0.07), (h - 0.1, 0.2, 0.2)):
            k.box(x, y, z - out / 2, w, t, out, CREAM, CEILING)
        n = max(1, round(w / step))
        for i in range(n):
            _put(k, P.window, x0 + w * (i + 0.5) / n, z - 0.04, pi, y=1.9, w=2.4, h=2.3, frame=frame)
        k.solid(x, z + 0.1, w, 0.2, h, name="wall")


@place((2, 3.6, 13), (0, 2.5, -2), 56, "indoor")
def big_house(k, scene="day", front=False):
    """A whole house cut open like a doll's house, 90 long: a garden gate and porch, hall, living room, kitchen, nursery, bathroom, study, back garden. Doorways join them, so one take can cross it.

    front=True adds the fourth wall for takes that stay inside."""
    H, z = 5.6, -4.5
    _terrain(k.sub(0, -0.12, 0), "grass", "summer", flat=(76, 40), step=2.4)
    ground(k.m, "paving", 24, 4.0, k.at(-47, -0.07, 0))
    ground(k.m, "paving", 24, 4.0, k.at(55, -0.07, 0))
    cells = [(-36, -25, "#d9b98a", "floor", "#8f6a4a"), (-25, -9, "#e6c9a0", "boards", "#c98f6b"), (-9, 6, "#f0dfb8", "tiles", None), (6, 20, "#a9c4d9", "boards", "#7f95bd"), (20, 30, "#bfe0da", "tiles", None), (30, 43, "#9ab08f", "boards", "#5f7f63")]
    for x0, x1, wall, floor, panel in cells:
        _cell(k, x0, x1, wall, floor, panel)
    walls = [c[2] for c in cells]
    for i in range(5):
        _between(k, cells[i][1], walls[i], walls[i + 1], leaf=(WOOD, None, CREAM, TEAL, WOOD)[i], z1=8.0 if front else 4.5)
    for x, a in ((-36, 0), (43, 5)):  # outer walls with a front door and a back door
        s = -1 if a == 0 else 1
        _between(k, x, "#f3e3c2" if s < 0 else walls[a], walls[a] if s < 0 else "#f3e3c2", z1=8.0, outside=s)
        g = k.sub(x + 0.3 * s, 0, 0, s * pi / 2)
        for i in range(2):
            g.box(0, -0.02 - 0.06 * i, 0.7 + 0.5 * i, 3.6 + 0.5 * i, 0.1, 1.4, shade(PALE, 0.05 * i))
        g.box(0, 4.6, 1.0, 4.6, 0.2, 2.4, "#a9543f", TILES, R=tilt(0.3))
        for e in (-1, 1):
            g.turn(1.9 * e, 0, 1.9, [0.2, 0.12, 0.1, 0.12, 0.2], [0, 0.3, 1.8, 3.6, 4.1], CREAM, n=15)
            g.ball(1.75 * e, 2.9, 0.25, (0.15, 0.2, 0.15), "#ffe6a0", GLOW, n=13, rows=9)
            g.solid(1.9 * e, 1.9, 0.4, 0.4, 4, name="porch post")
        for e in (-1, 1):
            _window(g, 3.2 * e, 2.6, 1.2, 1.7, "#f3e3c2", 2, True, 2 + a)
    # The roof line above the ceilings.
    _roof(k, -37, 44, H + 0.2, -5.4, 8.6, 3.6)
    if front:
        _front(k, cells, H)
    # Hall: coats, a mirror, stairs, shoes, a bench.
    for i in range(9):
        k.box(-34.9 + 0.62 * i, 0.22 * (i + 1), -3.5, 0.66, 0.44 * (i + 1), 1.8, WOOD if i % 2 else shade(WOOD, 0.08))
        k.box(-34.9 + 0.62 * i, 0.44 * (i + 1) + 0.03, -3.5, 0.74, 0.07, 1.86, RED if i else WOOD, CLOTH if i else PLANKS)
        k.turn(-34.9 + 0.62 * i, 0.44 * (i + 1), -2.68, [0.07, 0.04, 0.08, 0.04, 0.06], [0, 0.25, 0.5, 0.8, 1.2], CREAM, n=11)
    k.rod((-35.1, 1.75, -2.68), (-29.7, 5.5, -2.68), 0.07, DARKWOOD)
    k.solid(-32.3, -3.5, 5.9, 1.9, 4, name="stairs")
    _put(k, P.mirror, -28.0, -4.35, y=1.0)
    _put(k, P.cupboard, -26.6, -3.95, w=1.3, h=1.1, d=0.8, colour=WOOD)
    _put(k, P.vase, -26.6, -3.95, y=1.12, s=0.5)
    _put(k, P.umbrella, -29.2, -3.8, y=0.6, s=0.9, open=0.0)
    _put(k, P.rug, -30.5, 0, w=4.6, d=2.2, colours=(RED, CREAM, GOLD))
    _put(k, P.ceiling_lamp, -30.5, -1.0, y=H, drop=1.0, colour=GOLD)
    for i, c in enumerate((RED, TEAL, GOLD)):
        for e in (-0.14, 0.14):
            k.soft(-28.7 + 0.62 * i + e, 0.1, -2.9, 0.22, 0.2, 0.55, c, e=0.6, n=13, rows=9)
    # Living room.
    _put(k, P.sofa, -19.5, -3.4)
    _put(k, P.sofa, -23.2, 2.9, pi / 2, w=2.4, colour=GOLD, pillows=())
    _put(k, P.rug, -18.4, 1.9, w=6, d=3.0, colours=(TEAL, CREAM, GOLD))
    _put(k, P.table, -19.0, 2.6, w=2.2, d=1.0, h=0.85)
    _put(k, P.cup, -18.6, 2.7, 0.6, y=0.85, s=1.1)
    _put(k, P.window, -19.5, -4.48, y=2.5, w=2.8, h=2.0, scene=scene, curtain=TEAL)
    _put(k, P.fireplace, -13.8, -4.0)
    _put(k, P.clock, -13.8, -4.45, y=4.8, r=0.42)
    _put(k, P.bookshelf, -10.6, -4.05, w=2.2)
    _put(k, P.floor_lamp, -16.6, -3.8)
    _put(k, P.plant, -23.2, -3.7, h=2.3)
    _put(k, P.piano, -11.2, 3.4, -pi / 2)
    _put(k, P.ceiling_lamp, -17, -0.8, y=H, drop=0.9, colour=RED)
    _put(k, P.cat, -15.0, -2.0, 0.5, colour="#e0913f")
    for i, (x, y, w, h) in enumerate(((-22.6, 3.6, 0.8, 1.0), (-22.9, 2.5, 0.7, 0.7), (-16.3, 4.4, 0.9, 0.7))):
        _put(k, P.picture, x, -4.48, y=y, w=w, h=h, colour=("#f4b6c8", "#8fd0f5", "#c9e0a0")[i], frame=(WOOD, GOLD, DARKWOOD)[i])
    # Kitchen.
    k.box(-1.5, 2.55, -4.42, 14.8, 1.1, 0.06, "#bfd9d2", BRICK)
    for i, x in enumerate((-7.6, -6.0, -4.4, -1.0, 0.6)):
        _put(k, P.cupboard, x, -3.75, sink=i == 1, colour="#e08a5a")
        if i in (0, 2, 3, 4):
            _put(k, P.cupboard, x, -4.05, y=3.3, h=1.4, d=0.8, top=None, colour="#e08a5a")
    _put(k, P.stove, -2.7, -3.75)
    _put(k, P.pot, -3.0, -4.0, y=2.02, s=0.8, colour=RED)
    _put(k, P.kettle, -2.2, -4.0, y=2.02, s=0.8, colour=TEAL)
    _put(k, P.microwave, 0.6, -4.0, y=1.98, s=0.8)
    _put(k, P.fridge, 2.6, -3.65)
    _put(k, P.window, -6.0, -4.46, y=3.0, w=1.9, h=1.7, scene=scene, curtain=RED)
    _put(k, P.table, -1.6, 2.9, w=3.4, d=1.7, cloth="#f6efe2")
    _put(k, P.borscht, -2.2, 2.8, y=1.62, s=0.8)
    _put(k, P.varenyky, -0.9, 3.0, y=1.62, s=0.8)
    _put(k, P.basket, -1.6, 2.5, y=1.62, kind="apple", s=0.7)
    for d in (-1, 1):
        _put(k, P.chair, -1.6 + 2.3 * d, 2.9, -d * pi / 2, seat=RED)
    _put(k, P.ceiling_lamp, -1.6, 2.4, y=H, drop=0.9, colour=GOLD)
    _put(k, P.bread, -4.4, -3.7, 0.4, y=1.98)
    _put(k, P.jar, -7.8, -4.0, y=1.98, s=0.9)
    _put(k, P.bin, 4.6, -3.8, s=0.75, colour=GREEN)
    _pots(k, -6.0, 2.92, -4.22, 3, gap=0.5, s=0.42)
    # Nursery.
    _put(k, P.bed, 9.6, -3.05, pi / 2, colour=RED)
    _put(k, P.wardrobe, 18.0, -3.9, colour="#f4b6c8")
    _put(k, P.table, 14.4, -3.6, w=2.2, d=1.2, colour=CREAM)
    _put(k, P.globe, 13.8, -3.7, y=1.6, s=0.7)
    _put(k, P.desk_lamp, 15.1, -3.8, y=1.6)
    _put(k, P.chair, 14.4, -2.3, pi, colour=GOLD)
    _put(k, P.window, 11.4, -4.46, y=2.3, scene=scene, curtain="#8d63c9")
    _put(k, P.rug, 13.4, 2.4, w=5, d=3.0, colours=("#8d63c9", CREAM, GOLD))
    _blocks(k, 12.4, 2.6)
    _put(k, P.ball, 15.4, 3.0, r=0.4)
    _put(k, P.rubber_duck, 14.0, 1.9, 0.5, s=0.9)
    _put(k, P.gift, 18.2, 2.8, 0.3, s=0.7)
    _put(k, P.kite, 14.4, -4.3, y=4.4, s=0.7)
    _put(k, P.ceiling_lamp, 13, -0.6, y=H, drop=0.9, colour=TEAL)
    _wall_shelf(k.sub(17.9 - 2.4, 3.3, -4.46), 1.5, 5, ("globe", "books"))
    _bulbs(k, (6.4, 5.1, -4.3), (12.6, 5.1, -4.3), 0.3, 14)
    # Bathroom.
    _tiles(k, 20.3, 29.7, 0.4, 2.9, -4.47, 0.5, colours=("#dcefef", "#cfe6e6", "#e6f5f5"), band=TEAL)
    _put(k, P.bathtub, 23.0, -3.2)
    _put(k, P.washbasin, 26.4, -3.8)
    _put(k, P.toilet, 28.6, -3.4)
    _put(k, P.window, 23.0, -4.46, y=3.4, w=1.5, h=1.3, scene=scene)
    _put(k, P.rubber_duck, 24.2, -2.0, 0.5, s=0.6)
    _put(k, P.rug, 24.6, 1.6, w=2.6, d=1.5, colours=(TEAL, CREAM, BLUE))
    _put(k, P.washer, 28.2, 3.2, -pi / 2)
    _put(k, P.ceiling_lamp, 25, -1.0, y=H, drop=0.7, colour=CREAM)
    # Study.
    for i, x in enumerate((31.8, 34.2)):
        _put(k, P.bookshelf, x, -4.05, w=2.3, seed=i + 3)
    _put(k, P.table, 38.0, -3.2, w=3.2, d=1.5, colour=DARKWOOD)
    _put(k, P.computer, 38.0, -3.4, y=1.6)
    _put(k, P.office_chair, 38.0, -1.9, pi)
    _put(k, P.desk_lamp, 39.2, -3.4, y=1.6, colour=GREEN)
    _put(k, P.window, 38.0, -4.46, y=2.9, w=2.6, h=1.8, scene=scene, curtain=GREEN)
    _put(k, P.telescope, 41.4, -3.2, 0.4)
    _put(k, P.globe, 36.0, -3.6, s=1.3)
    _put(k, P.rug, 36.8, 1.8, w=4.6, d=2.6, colours=(GREEN, CREAM, GOLD))
    _put(k, P.guitar, 41.6, 3.2, -0.6, y=1.0)
    _put(k, P.ceiling_lamp, 36.6, -0.8, y=H, drop=0.9, colour=GREEN)
    _frame(k, 41.4, 4.2, -4.44, 1.5, 1.0, seed=2)
    # The gardens at both ends.
    for x in (-44, 50):
        for i in range(3):
            _put(k, P.fence, x + (-7 + 6 * i if x < 0 else -4 + 6 * i), -6.6, w=6, kind="picket")
    for z in (-4.4, 5.0):
        _put(k, P.fence, 67.4, z, pi / 2, w=4.6, kind="picket")
    for i, (x, z) in enumerate(((-54, -4), (-46, -9.5), (-38.5, -8), (47, -8.5), (55.5, -10.5), (62, -9), (70, -3), (74, 4), (69, 7), (78, -7), (63, 6), (-70, 5), (-74, -5), (-62, -8), (-30, -12), (-12, -12), (12, -12), (34, -12))):
        _tree(k, x, -0.1, z, "summer", i, ("tree", "birch")[i % 2], 7, thick=0.5)
    for i, x in enumerate((-50, -42.5, 48.5, 55)):
        _put(k, P.flowers, x, -4.6, y=-0.1, n=14, w=2.6, d=1.0, seed=i)
        _put(k, P.bush, x + 2.6, -5.2, y=-0.1, seed=i)
    _put(k, P.post_box, -53, -2.8, y=-0.1)
    _put(k, P.bicycle, -41.6, -2.9, 0.1, y=-0.1, colour=RED)
    _put(k, P.bench, 51.5, -3.4, y=-0.1)
    _put(k, P.dog, -46.5, 2.6, 0.9, y=-0.1)
    _put(k, P.wheelbarrow, 47.6, 2.8, 0.4, y=-0.1)
    lawn(k.sub(0, -0.12, 0), [(3.5, 0, 81, 18), (-47, 0, 24, 4.4), (55, 0, 24, 4.4)], 2600, x=66, z=(-11, 10), seed=5)
    return dict(left=(-3.6, 0, 0, pi / 2), middle=(0, 0, 0.2, 0), right=(3.6, 0, 0, -pi / 2), seat_sofa=(-20.4, 0.97, -3.05, 0), seat_kitchen=(-3.9, 0.97, 2.9, pi / 2), seat_kitchen2=(0.7, 0.97, 2.9, -pi / 2), hall=(-30.5, 0, 0, pi / 2), living=(-16.8, 0, 0, 0),
                stove=(-2.7, 0, -2.3, pi), nursery=(12.6, 0, 0.4, 0), bathroom=(25.6, 0, -1.2, pi), study=(35, 0, 0, 0), porch=(-42, -0.06, 0, pi / 2), garden=(50, -0.06, 0, -pi / 2))


ROUTES["big_house"] = [(-52, -0.06, 0), (-39, -0.06, 0), (-37, 0.02, 0), (-35, 0, 0), (42, 0, 0), (44, 0.02, 0), (46, -0.06, 0), (56, -0.06, 0)]


@place((2, 3.6, 13), (-1, 2.5, -2), 58, "indoor")
def school(k, name="ШКОЛА № 7", front=False):
    """A school, 84 long: an entrance hall, a long corridor with lockers and notice boards, a classroom, a canteen and a gym joined by open doorways.

    front=True adds the fourth wall for takes that stay inside."""
    H = 6.2
    cells = [(-42, -24, "#f0dfb8", "tiles", None), (-24, 14, "#cfe0c4", "tiles", "#5f9a86"), (14, 30, "#e9d3a8", "boards", "#c98f6b"), (30, 48, "#d9c0a0", "boards", "#a9653a")]
    for x0, x1, wall, floor, panel in cells:
        _cell(k, x0, x1, wall, floor, panel, h=H)
    c = [q[2] for q in cells]
    for i in range(3):
        _between(k, cells[i][1], c[i], c[i + 1], h=H, gap=1.6, leaf=(RED, TEAL, WOOD)[i], z1=8.0 if front else 4.5)
    _between(k, -42, "#d98f74", c[0], h=H, gap=1.6, z1=8.0, outside=-1)
    _between(k, 48, c[3], "#d98f74", h=H, gap=1.6, z1=8.0, outside=1)
    if front:
        _front(k, cells, H)
    k.box(3, H + 0.5, 1.7, 92, 0.7, 14.2, "#b9b2aa", CEILING)
    k.box(3, H + 0.95, 1.7, 92.6, 0.24, 14.8, "#8f4a3a", CEILING)
    for s, x in ((-1, -42.4), (1, 48.4)):  # the porch and windows at both ends
        g = k.sub(x, 0, 0, s * pi / 2)
        g.box(0, 4.7, 1.1, 6.0, 0.26, 2.4, "#8f4a3a")
        for e in (-1, 1):
            g.turn(2.5 * e, 0, 2.0, [0.3, 0.2, 0.18, 0.2, 0.3], [0, 0.3, 2.2, 4.2, 4.6], CREAM, n=17)
            g.solid(2.5 * e, 2.0, 0.6, 0.6, 4.6, name="porch post")
        for q in (-6.0 * s, 3.4 * s):
            _window(g, -q if s < 0 else q, 3.0, 1.5, 2.1, "#d98f74", 0, True, 3) if abs(q) < 4.2 else None
        g.box(0, 5.45, 0.1, 5.4, 0.9, 0.12, "#8a3b33")
        g.label(0, 5.45, 0.18, 5.2, 0.8, name, "#8a3b33")
    # Canteen.
    k.box(-33, 0.95, -3.0, 9.6, 1.9, 1.2, TEAL)
    k.box(-33, 1.95, -2.95, 9.9, 0.12, 1.5, CREAM, SHINY)
    for i in range(12):
        k.box(-37.4 + 0.8 * i, 0.95, -2.38, 0.7, 1.5, 0.05, shade(TEAL, 0.12 * (i % 2)))
    k.solid(-33, -3.0, 9.9, 1.5, 2, name="counter")
    k.box(-33, 2.9, -2.6, 9.6, 0.06, 0.8, "#cfe6f4", GLASS)
    for i in range(7):
        k.rod((-37.6 + 1.53 * i, 2.0, -2.3), (-37.6 + 1.53 * i, 2.9, -2.3), 0.03, STEEL, SHINY)
    for i, f in enumerate((P.borscht, P.varenyky, P.burger, P.cake, P.bread, P.pizza)):
        _put(k, f, -37.0 + 1.55 * i, -3.1, y=2.02, s=0.75)
    k.box(-33, 5.1, -4.4, 6.4, 1.0, 0.1, "#8a3b33")
    k.label(-33, 5.1, -4.33, 6.0, 0.9, "ЇДАЛЬНЯ", "#8a3b33")
    for i, x in enumerate((-38.6, -27.4)):
        k.box(x, 3.7, -4.42, 2.2, 1.7, 0.08, INK)
        k.box(x, 3.7, -4.44, 2.4, 1.9, 0.08, WOOD)
        for j in range(5):
            k.box(x - 0.2 + 0.1 * (j % 2), 4.25 - 0.27 * j, -4.37, 1.3, 0.05, 0.01, (CREAM, GOLD)[j % 2])
    for i, x in enumerate((-38, -33, -28)):
        _put(k, P.table, x, 3.4, w=3.0, d=1.4, cloth=("#f6efe2", "#dff0f8")[i % 2])
        for e in (-1, 1):
            _put(k, P.stool, x + 0.8 * e, 2.2, colour=(RED, GOLD, BLUE)[i])
            _put(k, P.cup, x + 0.8 * e, 3.2, y=1.62, s=1.0, colour=(TEAL, RED)[e > 0])
    for x in (-38, -28):
        _put(k, P.ceiling_lamp, x, 1.6, y=H, drop=1.1, colour=GOLD)
    # The corridor.
    for i, x in enumerate((-21.4, -10.6, 4.4)):
        _put(k, P.lockers, x, -4.0, n=4, colour=(TEAL, GOLD, "#d9705a")[i])
    for i, (x, t) in enumerate(((-16, "5-А"), (-5.2, "6-Б"), (10.2, "7-В"))):  # classroom doors
        _put(k, P.door, x, -4.44, colour=(WOOD, TEAL, WOOD)[i])
        k.box(x, 4.35, -4.42, 1.5, 0.6, 0.08, BLUE)
        k.label(x, 4.35, -4.36, 1.4, 0.5, t, BLUE)
    k.box(-0.4, 3.4, -4.43, 3.6, 2.3, 0.08, WOOD)  # the notice board
    k.box(-0.4, 3.4, -4.38, 3.36, 2.06, 0.06, "#c9955a", CLOTH)
    for i in range(10):
        _paper(k, -1.7 + 0.65 * (i % 5), 3.9 - 0.95 * (i // 5), -4.33, 0.5, 0.64, (CREAM, "#dff0f8", "#fbe3ea")[i % 3], i % 4, 0.1 * (-1) ** i)
    _put(k, P.bench, -0.4, -3.4, colour=WOOD)
    k.box(-6, 5.3, 1.0, 6.4, 0.9, 0.12, "#8a3b33")
    k.label(-6, 5.3, 1.07, 6.2, 0.8, name, "#8a3b33")
    k.label(-6, 5.3, 0.93, 6.2, 0.8, name, "#8a3b33", R=rot(pi))
    for s in (-1, 1):
        k.rod((-6 + 2.8 * s, 5.7, 1.0), (-6 + 2.8 * s, H, 1.0), 0.03, IRON, n=6)
    g = k.sub(7.4, 0, -4.0)  # a case of cups
    g.box(0, 0.5, 0, 1.4, 1.0, 0.8, WOOD)
    for y in (1.05, 2.2, 3.3):
        g.box(0, y, 0, 1.4, 0.07, 0.8, WOOD)
    for x in (-0.68, 0.68):
        g.box(x, 2.1, 0, 0.07, 2.4, 0.8, DARKWOOD)
    for j in range(4):
        _put(g, P.trophy, -0.32 + 0.64 * (j % 2), 0, y=1.09 + 1.15 * (j // 2), s=0.7)
    g.solid(0, 0, 1.4, 0.9, 3.3, name="case of cups")
    for i in range(9):
        _strip_light(k, -21 + 4.1 * i, H - 0.55, -0.6, 2.4)
    for i, (x, col) in enumerate(((-12.8, RED), (-8.2, BLUE), (6.6, GREEN))):
        _put(k, P.backpack, x, -2.9, 0.4 * i, colour=col)
    _put(k, P.ball, 1.8, -2.4, r=0.36)
    _put(k, P.plant, -13.5, -3.9, h=2.0)
    _put(k, P.plant, 12.6, -3.8, h=2.2)
    _put(k, P.clock, -8, -4.44, y=5.2, r=0.45)
    _put(k, P.vending_machine, -7.7, -3.95, s=0.92)
    _put(k, P.bin, 2.2, -3.8, s=0.8, colour=BLUE)
    k.box(-5, 0.012, 0, 37.6, 0.02, 0.12, GOLD, CLOTH)
    for z in (-2.2, 2.2):
        k.box(-5, 0.012, z, 37.6, 0.02, 0.24, "#5f9a86", CLOTH)
    # The classroom.
    _put(k, P.blackboard, 21, -4.4, y=1.9, text="2 + 2 = 4", line="ДОМАШНЄ")
    _put(k, P.table, 25.6, -2.9, w=2.4, d=1.2, colour=WOOD)
    _put(k, P.globe, 26.2, -3.0, y=1.6, s=0.8)
    _put(k, P.book, 25.0, -2.8, 0.3, y=1.6, s=0.8)
    for i, x in enumerate((17.4, 21.6, 25.8)):
        _put(k, P.school_desk, x, 3.4, 0.0)
        _put(k, P.chair, x, 4.6, pi, colour=GOLD)
        _put(k, P.book, x + 0.3, 3.4, 0.2 * i, y=1.62, s=0.6, colour=(RED, TEAL, GOLD)[i], open=i == 1)
    _put(k, P.window, 27.9, -4.46, y=2.5, w=2.2, h=2.2)
    _put(k, P.bookshelf, 15.6, -4.05, w=1.8, h=3.4)
    for x in (18.6, 25.4):
        _strip_light(k, x, H - 0.55, 1.4, 2.6)
    # The gym.
    _put(k, P.basketball_hoop, 39, -2.2)
    _put(k, P.punching_bag, 33.0, -3.2)
    _put(k, P.barbell, 44.6, -3.0)
    _put(k, P.football_goal, 38.6, 5.8, pi, w=5)
    for i in range(4):  # wall bars
        for j in range(12):
            k.rod((34.9 + 0.9 * i - 0.9, 0.5 + 0.4 * j, -4.3), (34.9 + 0.9 * i, 0.5 + 0.4 * j, -4.3), 0.035, "#d9a05a", n=8)
    for i in range(5):
        k.box(34.0 + 0.9 * i, 2.6, -4.36, 0.1, 5.0, 0.2, WOOD)
    for i, col in enumerate((BLUE, RED)):
        k.soft(42.4 + 0.1 * i, 0.12 + 0.2 * i, 3.6, 3.4, 0.2, 1.7, col, CLOTH, e=0.2)
    k.solid(42.4, 3.6, 3.4, 1.7, 0.4, name="mats")
    for i in range(3):
        _put(k, P.ball, 46.4, -3.9 + 0.8 * i, 0.4 * i, r=0.36)
    k.path([(39 + 2.6 * cos(a), 0.02, 0.4 + 2.2 * sin(a)) for a in np.linspace(0, 2 * pi, 41)], 0.05, RED, CLOTH, n=6)
    _strip_light(k, 36, H - 0.55, 0.6, 2.6)
    _strip_light(k, 43, H - 0.55, 0.6, 2.6)
    # Outside both ends.
    _terrain(k.sub(0, -0.12, 0), "grass", "summer", flat=(76, 40), step=2.4)
    for x in (-52, 58):
        ground(k.m, "paving", 20, 6, k.at(x, -0.07, 0))
    for i, (x, z) in enumerate(((-50, -6), (-57, 6), (-60, -4), (-46, 8), (54, -6), (61, 5), (66, -6), (73, 2), (70, 8), (77, -5), (80, 4), (-54, -14), (57, -14))):
        _tree(k, x, -0.1, z, "summer", i, ("tree", "birch")[i % 2], 7, thick=0.5)
    _put(k, P.bicycle, -46.6, -3.8, 0.1, y=-0.1)
    _put(k, P.bench, 53, -4.0, y=-0.1)
    _put(k, P.bench, -51, -4.2, y=-0.1)
    _put(k, P.flag, -44.4, -5.0, y=-0.1, s=1.8)
    return dict(left=(-4, 0, 0, pi / 2), middle=(0, 0, 0.2, 0), right=(4, 0, 0, -pi / 2), locker=(4.4, 0, -2.4, pi), seat_bench=(-0.4, 0.95, -3.35, 0), canteen=(-33, 0, -1.2, pi), seat_canteen=(-32.2, 0.97, 2.2, 0), board=(21, 0, -2.6, 0), classroom=(22, 0, 0, 0), gym=(39, 0, 0.2, 0), entrance=(-46, -0.06, 0, pi / 2))


ROUTES["school"] = [(-54, -0.06, 0), (-45, -0.06, 0), (-41, 0, 0), (47, 0, 0), (50, -0.06, 0), (60, -0.06, 0)]


@place((-13, 4.8, 9.0), (3.5, 3.0, -6), 62, "indoor")
def mall(k, shops=("ІГРАШКИ", "КНИГИ", "ВЗУТТЯ", "СМАКОЛИКИ", "МУЗИКА", "ПОДАРУНКИ")):
    """A shopping centre, 76 x 28 and two floors high: shops on both sides, a fountain, an escalator to a gallery with a glass rail, a food court, a glass roof."""
    H, up = 13.0, 6.0
    ground(k.m, "tiles", 80, 30, k.at(0, 0, 0))
    r = np.random.default_rng(4)
    pairs = ((RED, CREAM), (TEAL, CREAM), (GOLD, CREAM), (BLUE, CREAM), (GREEN, CREAM), ("#8d63c9", CREAM))
    for f in (0, 1):
        for i in range(7):
            x = -33 + 11 * i
            _shopfront(k.sub(x, up * f, -13.0), 9.6, shops[(i + 3 * f) % len(shops)], pairs[(i + 2 * f) % 6], f == 0 or i % 2 == 0, i + f)
            _shopfront(k.sub(x, up * f, 13.0, pi), 9.6, shops[(i + 2 + 3 * f) % len(shops)], pairs[(i + 3 + 2 * f) % 6], False, i + 3)
    for s in (-1, 1):
        k.box(0, H / 2, 13.2 * s, 80, H, 0.3, "#efe3cd", CEILING)
        k.solid(0, 13.3 * s, 80, 0.9, H, name="shops")
        k.box(39 * s, H / 2, 0, 0.3, H, 27, "#e2d2b4", CEILING)
        k.solid(39 * s, 0, 0.5, 25.6, H, name="end wall")
        g = k.sub(38.8 * s, 0, 0, -s * pi / 2)
        g.box(0, 2.1, 0.02, 6.0, 4.2, 0.1, "#4a648c", GLASS)
        for i in range(5):
            g.box(-3 + 1.5 * i, 2.1, 0.1, 0.12, 4.2, 0.14, GOLD, SHINY)
        g.box(0, 4.3, 0.12, 6.3, 0.3, 0.3, GOLD, SHINY)
        for q, c, t in ((-10.4, TEAL, "КІНО"), (10.4, RED, "ЗНИЖКИ")):  # posters over the ends of the galleries
            g.box(q, 9.6, 0.1, 3.3, 4.3, 0.1, GOLD, SHINY)
            g.box(q, 9.6, 0.14, 3.0, 4.0, 0.1, c)
            g.can(q, 9.2, 0.2, 1.05, 0.04, CREAM, R=tilt(pi / 2), n=41)
            for a in np.linspace(0, 2 * pi, 9)[:-1]:
                g.can(q + 0.62 * cos(a), 9.2 + 0.62 * sin(a), 0.24, 0.17, 0.03, c, R=tilt(pi / 2), n=21)
            g.label(q, 11.05, 0.2, 2.7, 0.6, t, c)
        g.box(0, 5.3, 0.1, 5.0, 1.0, 0.12, BLUE)
        g.label(0, 5.3, 0.18, 4.8, 0.9, "ВИХІД", BLUE)
        g.box(0, 9.6, 0.1, 9, 4.2, 0.1, GOLD)
        g.label(0, 9.9, 0.17, 8.6, 1.8, "ГАЛЕРЕЯ", "#8a3b33")
        for i in range(8):
            x = -33 + 5.5 + 11 * (i % 7)
            if i < 6:  # pillars between the shops
                k.turn(x, 0, 12.6 * s, [0.55, 0.55, 0.4, 0.36, 0.36, 0.5, 0.55], [0, 0.3, 0.45, 1.0, H - 1.2, H - 0.8, H - 0.6], CREAM, n=25)
                k.turn(x, 0.45, 12.6 * s, [0.41, 0.44, 0.41], [0, 0.1, 0.2], GOLD, SHINY, n=25)
    # The gallery along the back and the front, with a glass rail.
    for s, d in ((-1, 3.4), (1, 2.6)):
        z = s * (12.9 - d / 2)
        k.box(0, up - 0.2, z, 77.6, 0.34, d, shade(CREAM, 0.1), CEILING)
        for i in range(52):
            k.box(-38 + 1.5 * i, up - 0.015, z, 1.46, 0.03, d - 0.1, ("#efe3cd", "#e2cfa8")[i % 2], SHINY)
        q = s * (12.9 - d)
        k.box(0, up - 0.2, q, 77.6, 0.5, 0.14, GOLD)
        for i in range(39):
            x = -38 + 2 * i
            if s < 0 and 6.2 < x < 8.9:
                continue
            k.box(x, up + 0.55, q, 0.09, 1.1, 0.09, STEEL, SHINY)
        for a, b in (((-38.6, 6.4), (8.8, 38.6)) if s < 0 else ((-38.6, 38.6),)):
            k.rod((a, up + 1.12, q), (b, up + 1.12, q), 0.07, STEEL, SHINY)
            k.rod((a, up + 0.3, q), (b, up + 0.3, q), 0.03, STEEL, SHINY)
            k.solid((a + b) / 2, q, b - a, 0.2, 1.1, y=up, name="gallery rail")
        for i in range(18):
            k.ball(-36 + 4.2 * i, up - 0.42, z, (0.28, 0.08, 0.28), "#fff2cc", GLOW, n=15, rows=9)
    # The escalators.
    for j, zc in enumerate((-7.6, -5.4)):
        n = 26
        x0, x1 = (-5.4, 6.0)
        for i in range(n):
            u = (i + 0.5) / n
            k.box(x0 + (x1 - x0) * u, up * u - 0.1, zc, (x1 - x0) / n + 0.02, up / n + 0.16, 1.5, shade("#4a4d5c", 0.06 * (i % 2)))
            k.box(x0 + (x1 - x0) * u - (x1 - x0) / n / 2 + 0.03, up * u + up / n / 2 - 0.02, zc, 0.05, 0.03, 1.5, GOLD)
            for m in range(5):
                k.box(x0 + (x1 - x0) * u, up * u + 0.13, zc - 0.6 + 0.3 * m, (x1 - x0) / n, 0.02, 0.05, STEEL)
        a = np.arctan2(up, x1 - x0)
        L = np.hypot(up, x1 - x0)
        for s in (-1, 1):
            q = zc + 0.92 * s
            k.box((x0 + x1) / 2, up / 2 - 0.1, q, L, 0.7, 0.16, STEEL, SHINY, R=_roll(a))
            k.box((x0 + x1) / 2, up / 2 + 0.6, q, L, 0.75, 0.04, "#cfe6f4", GLASS, R=_roll(a))
            k.path([(x0 - 1.6, 0.6, q), (x0 - 1.75, 0.85, q), (x0 - 1.5, 1.1, q), (x0 - 0.3, 1.12, q), (x1 - 0.2, up + 1.12, q), (x1 + 0.9, up + 1.14, q), (x1 + 1.1, up + 0.8, q)], 0.085, INK, n=9)
            k.box(x0 - 0.8, 0.45, q, 1.6, 0.9, 0.14, STEEL, SHINY)
            k.solid((x0 + x1) / 2 + 2.6, q, 6.2, 0.2, 7, name="escalator")
            k.solid(x0 - 0.8, q, 1.7, 0.2, 1.1, name="escalator")
        k.box((x0 + x1) / 2 + 0.7, up / 2 - 0.9, zc, L * 0.94, 0.6, 1.6, "#d9ccb4", R=_roll(a))
        k.box(x0 - 0.7, 0.03, zc, 1.4, 0.06, 1.7, STEEL)
        k.box(7.5, up - 0.15, zc, 3.2, 0.3, 2.3, CREAM)
        k.box(6.7, up + 0.01, zc, 1.3, 0.03, 1.6, STEEL)
    k.box(9.1, up + 0.6, -6.5, 0.1, 1.1, 4.4, "#cfe6f4", GLASS)
    k.rod((9.1, up + 1.16, -8.8), (9.1, up + 1.16, -4.2), 0.07, STEEL, SHINY)
    k.solid(9.1, -6.5, 0.2, 4.6, 1.1, y=up, name="landing rail")
    for z in (-8.3, -4.6):
        k.can(8.4, 0, z, 0.24, up - 0.3, CREAM, n=21)
        k.solid(8.4, z, 0.5, 0.5, up - 0.4, name="pillar")
    # A glass roof on trusses, hanging lamps and banners.
    k.box(0, H + 0.12, 0, 80, 0.16, 27, "#bfe0f5", CEILING)
    for i in range(14):
        x = -36.4 + 5.6 * i
        k.path([(x, H - 0.4 + 0.0 * z, z) for z in np.linspace(-13, 13, 3)], 0.1, WHITE, CEILING)
        for j in range(13):
            z = -12 + 2 * j
            k.rod((x, H - 0.4, z - 1), (x, H - 0.0, z), 0.04, WHITE, CEILING, n=6)
            k.rod((x, H - 0.0, z), (x, H - 0.4, z + 1), 0.04, WHITE, CEILING, n=6)
    for z in np.linspace(-11, 11, 7):
        k.box(0, H, z, 80, 0.1, 0.12, WHITE, CEILING)
    for i, x in enumerate((-26, -13, 16, 28)):
        c = (RED, GOLD, TEAL, "#8d63c9")[i]
        k.rod((x, H - 0.4, 0), (x, 10.6, 0), 0.025, IRON, n=5)
        for a in range(3):
            b = a * 2 * pi / 3
            k.ball(x + 0.8 * cos(b), 10.2 - 0.3 * a, 0.8 * sin(b), 0.42, ("#ffe9b8", "#fff4d8")[a % 2], GLOW, n=21, rows=13)
            k.rod((x, 10.8, 0), (x + 0.8 * cos(b), 10.5 - 0.3 * a, 0.8 * sin(b)), 0.03, GOLD, n=6)
        for s in (-1, 1):
            u = np.linspace(-0.9, 0.9, 11)
            k.sheet([np.c_[x + 5 + u, 0 * u + y, 5.5 * s + 0.08 * np.sin(5 * u + y)] for y in (11.6, 10, 8.4)] + [np.c_[x + 5 + u, 7.6 + 0.6 * np.abs(u), 5.5 * s + 0 * u]], c)
            k.label(x + 5, 10.2, 5.62 * s, 1.5, 0.8, "-50%", c, R=rot(0 if s > 0 else pi))
    # The ground floor: a fountain, benches, trees in tubs, stands, a food court.
    fountain(k.sub(-16, 0, -4.8, s=1.1))
    for q, c in ((4.4, GOLD), (4.2, "#efe3cd"), (3.7, "#8fc6d6"), (3.5, "#efe3cd")):  # rings of mosaic round it
        k.can(-16, 0, -4.8, q, 0.012 + 0.004 * (4.4 - q), c, SHINY, n=61)
    for i, (x, z) in enumerate(((-23, -5.4), (-12.4, -9.0), (13, -5.4), (-23, 6), (-14.6, 6.8), (13, 6), (33.6, 6))):
        k.turn(x, 0, z, [0.7, 0.95, 1.0, 0.86, 0.86], [0, 0.1, 0.8, 0.8, 0.6], (TEAL, RED, GOLD)[i % 3], SHINY, n=29)
        k.solid(x, z, 1.9, 1.9, 1.2, name="tub")
        _tree(k, x, 0.5, z, "summer", i, "tree", 4.2, thick=0.9)
        k.m.solids.pop()
    for i, x in enumerate((-19.6, -5.4, 9.2, 28.0)):
        _put(k, P.bench, x, 5.6, pi)
        _put(k, P.bin, x + 2.3, 5.6, s=0.9, colour=TEAL)
    _put(k, P.kiosk, -30.4, -5.2, text="МОРОЗИВО", colour="#f07aa0")
    _put(k, P.vending_machine, 36.6, -4.4, -pi / 2)
    _put(k, P.atm, 36.9, 4.4, -pi / 2)
    _put(k, P.car, 21.4, -5.6, 0.5, y=0.36, colour=RED)  # a prize on a turntable
    k.turn(21.4, 0, -5.6, [3.3, 3.4, 3.4, 3.2, 0.001], [0, 0.06, 0.3, 0.36, 0.36], GOLD, SHINY, n=49)
    k.solid(21.4, -5.6, 5.0, 5.0, 0.36, name="car stand")
    _board(k, 17.4, -2.9, "ПРИЗ", "ТУТ", 0.2)
    for i, (x, z) in enumerate(((29.4, -4.0), (33.2, -6.6), (29.4, -8.2))):
        _put(k, P.round_table, x, z)
        for d in (-1, 1):
            _put(k, P.chair, x + 1.35 * d, z, -d * pi / 2, seat=(RED, TEAL, GOLD)[i])
        _put(k, (P.burger, P.pizza, P.ice_cream)[i], x, z, y=1.62 if i < 2 else 2.0, s=0.7)
    for i, (x, z) in enumerate(((-26.4, 0.6), (4, 5.4), (24.6, 5.2))):
        _put(k, P.shopping_cart, x, z + (4.4 if i == 0 else 0), 0.6 * i, kind=("apple", None, "orange")[i])
    for i, (x, c) in enumerate(((2.6, RED), (2.9, GOLD), (2.3, BLUE))):
        _put(k, P.balloon, x, -1.9 - 0.3 * i - 0.6, y=1.0 + 0.3 * i, colour=c, length=1.4)
    _put(k, P.pointer, -2.0, 4.6, pi, text="КАФЕ", other="ВИХІД")
    for i, x in enumerate((-30, -14, 14, 24)):  # plants up on the gallery
        _put(k, P.plant, x, -12.0, y=up, h=1.7)
    for i in range(37):  # a band of coloured tiles along the lane
        for s in (-1, 1):
            k.box(-36 + 2 * i, 0.008, 2.3 * s, 0.6, 0.014, 0.6, (RED, TEAL, GOLD)[i % 3], SHINY, R=rot(pi / 4))
    return dict(WALK, fountain=(-16, 0, -0.9, pi), escalator=(-8.6, 0, -7.6, pi / 2), gallery=(16, up, -10.9, 0), seat_cafe=(28.05, 0.97, -4.0, pi / 2), seat_bench=(-19.6, 0.95, 5.55, pi), prize=(21.4, 0, -1.6, pi), exit=(35, 0, 0, -pi / 2))


ROUTES["mall"] = [(-31, 0), (-13, 0), (-10.4, -5.6), (-8, -7.6), (-5.4, 0.14, -7.6), (6.0, 6.14, -7.6), (7.2, 6.02, -7.7), (7.7, 6.02, -9.4), (10.4, 6.02, -11.0), (34, 6.02, -11.0)]

# Camera options that suit the walk through each place: Route.camera(t0, t1, **TOURS.get(name, {})).
TOURS = {"lake_park": dict(height=3.6), "big_house": dict(side=0.0, height=3.1, back=5.4), "school": dict(side=0.0, height=3.3, back=6.0)}

__all__ = "town big_village lake_park seaside fortress valley big_house school mall ROUTES TOURS route".split()
