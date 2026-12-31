"""Стіл у заметі: дід накриває новорічний стіл надворі. Усі герої й дворик намальовані для цієї історії."""

from math import cos, pi, sin
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine import places
from engine import props as P
from engine.camera import Shot
from engine.animation import Route, mood, sit
from engine.characters import load, measure, pose
from engine.characters.hands import hand
from engine.core import Mesh, V, ease, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.kit import BRICK, CLOTH, GLASS, GLOW, PLANKS, PLASTER, SHINY, TILES, Kit, shade
from engine.life import laundry, living, smoke, steam
from engine.lips import Lips
from engine.moves import act
from engine.props import CREAM, DARKWOOD, GOLD, INK, IRON, WOOD
from engine.scene import Scene

HERE = Path(__file__).parent
OSTAP, SOLIA, ROMA, NAZAR, VIRA, DANYLO, YURKO = CAST = tuple(load(HERE / "cast" / f"{n}.json") for n in "ostap solia roma nazar vira danylo yurko".split())

SNOW, WARM, DARK = "#eef3ff", "#ffcf7a", "#1d2436"
FLOORS = (0.0, 4.5, 8.7)
TOP = 12.8
HALF, BACK, FRONT_Z = 11.0, -10.0, 8.0
DOORS = "#5c7a6b #8a4b3c #44608a #a37b3a #6a4f78 #3f6f78".split()


# ---------- the courtyard ----------
def snow_line(k, a, b, r=0.09, seed=0):
    """Snow lying along a rail or an edge: a lumpy tube."""
    g = np.random.default_rng(seed)
    u = np.linspace(0, 1, max(4, int(np.linalg.norm(V(*b) - V(*a)) / 0.35)))
    k.path([tuple(V(*a) + (V(*b) - V(*a)) * x) for x in u], r * g.uniform(0.75, 1.25, len(u)), SNOW, CLOTH, n=8)


def old_door(k, colour, open=0.0, lit=True):
    """A plank door of the yard with a pane at the top, a lamp of its own light behind it."""
    for s in (-1, 1):
        k.box(0.82 * s, 1.6, 0.04, 0.17, 3.25, 0.24, DARKWOOD)
    k.box(0, 3.24, 0.05, 1.95, 0.2, 0.3, DARKWOOD)
    k.box(0, 0.03, 0.12, 1.6, 0.07, 0.42, "#8f8a88")
    if open > 0.02:
        k.box(0, 1.6, 0.0, 1.48, 3.1, 0.03, WARM, GLOW)
    q = k.sub(-0.74, 0, 0.1, -1.9 * open)
    for i in range(5):
        q.box(0.15 + 0.295 * i, 1.6, 0, 0.28, 3.08, 0.09, shade(colour, 0.05 * (i % 2)))
    for y in (0.5, 1.75):
        q.box(0.74, y, 0.07, 1.42, 0.16, 0.05, shade(colour, -0.2))
        q.box(0.2, y, 0.1, 0.5, 0.07, 0.03, IRON)
    q.box(0.74, 2.5, 0.06, 0.8, 0.8, 0.04, WARM if lit else DARK, GLOW if lit else GLASS)
    for s in (-1, 1):
        q.box(0.74 + 0.43 * s, 2.5, 0.08, 0.08, 0.94, 0.07, shade(colour, -0.2))
        q.box(0.74, 2.5 + 0.43 * s, 0.08, 0.94, 0.08, 0.07, shade(colour, -0.2))
    q.box(0.74, 2.5, 0.08, 0.05, 0.8, 0.05, shade(colour, -0.2))
    q.ball(1.32, 1.5, 0.11, 0.07, GOLD, SHINY, n=11, rows=8)


def old_window(k, lit=True, seed=0, w=1.3, h=1.7):
    """A tall window in two leaves; curtains, a sill with snow, sometimes a paper snowflake or a jar."""
    k.box(0, 0, 0.0, w + 0.34, h + 0.34, 0.12, "#d8c9ad")
    k.box(0, 0, 0.07, w, h, 0.04, WARM if lit else DARK, GLOW if lit else GLASS)
    if lit:
        for s in (-1, 1):
            k.box(s * w * 0.4, 0, 0.1, w * 0.2, h, 0.02, ("#c9694f", "#d9b36a", "#7f9c8a")[seed % 3], CLOTH)
    for x in (-w / 2, 0, w / 2):
        k.box(x, 0, 0.13, 0.08, h, 0.08, "#efe4cc")
    for y in (-h / 2, h * 0.18, h / 2):
        k.box(0, y, 0.13, w, 0.08, 0.08, "#efe4cc")
    k.box(0, -h / 2 - 0.2, 0.18, w + 0.5, 0.1, 0.36, "#b9ab95")
    snow_line(k, (-w / 2 - 0.15, -h / 2 - 0.11, 0.22), (w / 2 + 0.15, -h / 2 - 0.11, 0.22), 0.09, seed)
    if lit and seed % 3 == 0:
        for a in range(3):
            k.box(-w / 4, h * 0.42 - 0.2, 0.16, 0.36, 0.035, 0.01, SNOW, R=roll(a * pi / 3))


def gallery(k, w, y, seed=0, gap=None, depth=1.75):
    """A wooden balcony along a whole wall: joists, boards, turned balusters, carved brackets, snow on the rail."""
    k.box(0, y - 0.12, depth / 2, w, 0.14, depth, WOOD, PLANKS)
    k.box(0, y - 0.3, depth - 0.06, w, 0.3, 0.14, DARKWOOD)
    n = round(w / 3.0)
    for i in range(n + 1):
        x = -w / 2 + 0.1 + (w - 0.2) * i / n
        k.box(x, y - 0.3, depth / 2, 0.16, 0.22, depth, DARKWOOD)
        k.box(x, y + 1.95, depth - 0.1, 0.2, 4.1, 0.2, DARKWOOD)
        for s in (-1, 1):
            if -w / 2 < x + s * 0.5 < w / 2:
                k.path([(x + 0.06 * s, y + 2.9, depth - 0.1), (x + 0.2 * s, y + 3.5, depth - 0.1), (x + 0.75 * s, y + 3.85, depth - 0.1)], 0.07, WOOD, bend=True)
    bars = [(-w / 2, w / 2)] if gap is None else [(-w / 2, gap[0]), (gap[1], w / 2)]
    for a, b in bars:
        k.box((a + b) / 2, y + 1.12, depth - 0.1, b - a, 0.1, 0.2, WOOD)
        k.box((a + b) / 2, y + 0.2, depth - 0.1, b - a, 0.09, 0.12, WOOD)
        for x in np.arange(a + 0.2, b, 0.36):
            k.turn(x, y + 0.24, depth - 0.1, [0.035, 0.06, 0.035, 0.05, 0.035], [0, 0.22, 0.42, 0.62, 0.84], WOOD, n=8)
        snow_line(k, (a, y + 1.19, depth - 0.1), (b, y + 1.19, depth - 0.1), 0.11, seed + int(abs(a)))


def icicles(k, a, b, y, z, seed=0):
    g = np.random.default_rng(seed)
    for x in np.arange(a, b, 0.42):
        L = g.uniform(0.12, 0.6)
        k.turn(x + g.uniform(-0.1, 0.1), y - L, z, [0.001, 0.035, 0.06], [0, 0.6 * L, L], "#cfe0f4", SHINY, n=7)


STORY_DOORS = []


def wing(k, w, wall, seed=0, arch=False, gap=None):
    """One side of the yard, three floors high. The wall stands at z=0 and looks along +Z."""
    if arch:
        s = 2.1
        for d in (-1, 1):
            k.box(d * (w / 4 + s / 2), 2.2, -0.6, w / 2 - s, 4.4, 1.2, wall, PLASTER)
        k.box(0, (TOP + 4.4) / 2, -0.6, w, TOP - 4.4, 1.2, wall, PLASTER)
        k.box(0, 2.1, -4.5, 4.4, 4.3, 0.1, "#141a28")
        for d in (-1, 1):
            k.box(d * 2.15, 2.1, -2.6, 0.2, 4.3, 4.0, shade(wall, -0.4), BRICK)
        for i in range(13):
            a = pi * i / 12
            k.box(2.0 * cos(a), 2.35 + 1.75 * sin(a), 0.06, 0.34, 0.62, 0.3, "#a9998a", R=roll(a - pi / 2))
        k.turn(0, 3.0, -1.6, [0.001, 0.16, 0.2, 0.1], [0, 0.05, 0.3, 0.42], WARM, GLOW, n=15)
        k.rod((0, 3.4, -1.6), (0, 4.3, -1.6), 0.02, INK)
    else:
        k.box(0, TOP / 2, -0.6, w, TOP, 1.2, wall, PLASTER)
    for x in np.arange(-w / 2 + 0.5, w / 2, 1.0):
        if not (arch and abs(x) < 2.6):
            k.box(x, 0.45, 0.05, 0.94, 0.85, 0.2, "#8d8078", BRICK)
    g = np.random.default_rng(seed)
    for _ in range(9):  # old plaster that came off
        x, y = g.uniform(-w / 2 + 1, w / 2 - 1), g.uniform(1.4, TOP - 1)
        if not (arch and abs(x) < 3 and y < 5):
            k.soft(x, y, 0.0, g.uniform(0.5, 1.2), g.uniform(0.3, 0.8), 0.05, "#a5654c", BRICK, e=0.7)
    n = round(w / 2.75)
    for f, y in enumerate(FLOORS):
        for i in range(n):
            x = (i - (n - 1) / 2) * w / n
            if f == 0 and arch and abs(x) < 3:
                continue
            j = i + f + seed
            if j % 2:
                p = k.sub(x, y, 0.02)
                if arch or (f < 2 and i in (1, 2, 3)):
                    STORY_DOORS.append((p.o, p.R, DOORS[j % 6], j % 3 != 0, f, x))
                else:
                    old_door(p, DOORS[j % 6], lit=j % 3 != 0)
                k.box(x, y + 0.03, 0.75, 1.3, 0.05, 0.6, DOORS[(j + 2) % 6], CLOTH)
            else:
                old_window(k.sub(x, y + 2.05, 0.02), lit=(j * 7 + i) % 5 != 0, seed=j)
                if f:
                    k.can(x + 0.5, y, 0.4, 0.2, 0.36, "#a9583f", top=0.26, n=15)
                    k.ball(x + 0.5, y + 0.42, 0.4, (0.27, 0.14, 0.27), SNOW, CLOTH, n=13, rows=8)
        if f:
            gallery(k, w, y, seed + f, gap if f == 1 else None)
    # Eaves: rafters, tiles under a thick blanket of snow, icicles.
    for x in np.arange(-w / 2 + 0.3, w / 2, 0.8):
        k.box(x, TOP + 0.05, 1.0, 0.14, 0.2, 2.4, DARKWOOD)
    k.box(0, TOP + 0.5, 0.4, w + 0.4, 0.18, 4.0, "#8a4a3a", TILES, R=tilt(0.24))
    k.soft(0, TOP + 0.78, 0.35, w + 0.5, 0.5, 4.1, SNOW, CLOTH, R=tilt(0.24), e=0.35, n=41)
    icicles(k, -w / 2, w / 2, TOP + 0.06, 2.25, seed)
    if arch:
        for d in (-1, 1):
            k.solid(d * (w / 4 + 1.05), -0.6, w / 2 - 2.1, 1.2, TOP, name="house")
    else:
        k.solid(0, -0.6, w, 1.2, TOP, name="house")


def stairs(k, h=4.5, n=12):
    """An outside wooden stair up to the first gallery."""
    for i in range(n):
        y, x = h * (i + 1) / n, 0.42 * i
        k.box(x, y - 0.06, 0, 0.5, 0.1, 1.4, WOOD, PLANKS)
        k.box(x + 0.2, y - 0.2, 0, 0.05, 0.3, 1.3, DARKWOOD)
        k.soft(x, y + 0.02, 0.1, 0.46, 0.1, 1.2, SNOW, CLOTH, e=0.5, n=13, rows=7)
        if i % 3 == 0:
            k.box(x, y + 0.55, 0.68, 0.12, 1.2, 0.12, DARKWOOD)
    a, b = (0, h / n, 0), (0.42 * (n - 1), h, 0)
    for z in (-0.66, 0.66):
        k.path([(a[0] - 0.2, a[1] - 0.25, z), (b[0], b[1] - 0.25, z)], 0.12, DARKWOOD)
    k.path([(a[0], a[1] + 1.12, 0.68), (b[0], b[1] + 1.12, 0.68)], 0.07, WOOD)
    k.solid(2.3, 0, 5.2, 1.4, 4.5, name="stairs")


def walnut(k):
    """The old bare tree of the yard, snow on every branch, a few paper lanterns in it."""
    g = np.random.default_rng(8)
    k.path([(0, -0.1, 0), (0.12, 1.4, 0.05), (-0.08, 2.9, 0), (0.1, 4.2, 0)], [0.46, 0.34, 0.29, 0.22], "#5b4a42", n=15, bend=True)
    for i in range(6):
        k.path([(0.3 * cos(i), 0.3, 0.3 * sin(i)), (0.75 * cos(i), 0.02, 0.75 * sin(i))], [0.17, 0.06], "#5b4a42", n=8)

    def branch(p, d, L, r, depth):
        q = p + d * L * 0.5 + V(0, 0.08, 0)
        e = p + d * L
        k.path([tuple(p), tuple(q), tuple(e)], [r, r * 0.8, r * 0.55], "#5b4a42", n=8, bend=True)
        k.path([tuple(p + V(0, r, 0)), tuple(q + V(0, r, 0)), tuple(e + V(0, r * 0.6, 0))], [r * 0.6, r * 0.7, r * 0.3], SNOW, CLOTH, n=7, bend=True)
        if depth:
            for _ in range(3):
                n = d + g.uniform(-0.75, 0.75, 3) + V(0, 0.15, 0)
                branch(e, n / np.linalg.norm(n), L * 0.68, r * 0.55, depth - 1)

    for i in range(6):
        a = i * 2.2
        d = V(cos(a), 0.55 + 0.25 * (i % 3), sin(a) * 0.8)
        branch(V(0, 2.9 + 0.25 * i, 0), d / np.linalg.norm(d), 1.5, 0.15, 2)
    k.solid(0, 0, 1.0, 1.0, 5, name="walnut")


def water_pump(k):
    """The iron pump of the yard, frozen, with a bucket under the spout."""
    iron = "#4a4d5c"
    k.can(0, 0, 0, 0.55, 0.16, "#8f8a88", n=21)
    k.turn(0, 0.16, 0, [0.24, 0.17, 0.15, 0.15, 0.21, 0.21, 0.1, 0.001], [0, 0.15, 0.3, 1.5, 1.55, 1.75, 1.95, 2.05], iron, n=21)
    k.path([(0, 1.35, 0.1), (0, 1.38, 0.45), (0, 1.15, 0.55)], 0.075, iron, bend=True)
    k.path([(0, 1.85, -0.1), (0.05, 2.0, -0.5), (0.1, 1.2, -0.85)], 0.045, iron, bend=True)
    k.turn(0, 0.95, 0.55, [0.001, 0.05, 0.07], [0, 0.12, 0.22], "#cfe0f4", SHINY, n=9)
    k.turn(0, 0.02, 0.6, [0.001, 0.2, 0.28, 0.26, 0.001], [0, 0, 0.45, 0.45, 0.38], "#7f99a6", SHINY, n=21)
    k.ball(0, 0.42, 0.6, (0.25, 0.1, 0.25), SNOW, CLOTH, n=15, rows=8)
    k.ball(0, 2.18, 0, (0.24, 0.12, 0.24), SNOW, CLOTH, n=15, rows=8)
    for a in range(4):
        k.ball(0.17 * cos(a * pi / 2 + 0.8), 0.36, 0.17 * sin(a * pi / 2 + 0.8), 0.035, IRON, SHINY, n=8, rows=6)
    k.solid(0, 0.2, 1.1, 1.5, 2.2, name="pump")


def yard_clock(k, minute=59.0, r=0.95):
    """The clock over the arch; its hands follow the story."""
    k.can(0, 0, 0.12, r + 0.16, 0.2, DARKWOOD, R=tilt(pi / 2), n=41)
    k.can(0, 0, 0.3, r, 0.04, "#f6ecd2", GLOW, R=tilt(pi / 2), n=41)
    for i in range(12):
        a = i * pi / 6
        k.box(0.8 * r * sin(a), 0.8 * r * cos(a), 0.36, 0.07 if i % 3 else 0.11, 0.17 if i % 3 else 0.26, 0.03, INK, R=roll(-a))
    for a, L, w in ((2 * pi * (11 + minute / 60) / 12, 0.5, 0.1), (2 * pi * minute / 60, 0.74, 0.065)):
        k.box(L * r / 2 * sin(a), L * r / 2 * cos(a), 0.39, w, L * r, 0.03, INK, R=roll(-a))
    k.ball(0, 0, 0.4, 0.08, GOLD, SHINY, n=11, rows=8)
    k.soft(0, r + 0.2, 0.25, 1.5, 0.22, 0.5, SNOW, CLOTH, e=0.6)


def sled(k):
    red = "#a8433a"
    for s in (-1, 1):
        k.path([(-0.9, 0.05, 0.3 * s), (0.6, 0.05, 0.3 * s), (0.95, 0.25, 0.3 * s), (0.85, 0.5, 0.3 * s)], 0.035, IRON, bend=True)
        for x in (-0.65, 0, 0.5):
            k.rod((x, 0.05, 0.3 * s), (x, 0.36, 0.28 * s), 0.03, IRON)
    for i in range(4):
        k.box(-0.1, 0.4, -0.27 + 0.18 * i, 1.6, 0.05, 0.15, red if i % 2 else WOOD, PLANKS)
    k.path([(0.88, 0.5, -0.3), (1.2, 0.3, 0), (1.5, 0.04, 0.3), (0.88, 0.5, 0.3)], 0.018, CREAM, CLOTH, bend=True)
    k.soft(-0.1, 0.46, 0, 1.3, 0.12, 0.5, SNOW, CLOTH, e=0.6)


def lights(k, a, b, sag=1.1, n=17, seed=0):
    """A wire across the yard with coloured bulbs."""
    a, b = V(*a), V(*b)
    u = np.linspace(0, 1, 25)
    k.path([tuple(a + (b - a) * x - V(0, 4 * sag * x * (1 - x), 0)) for x in u], 0.02, INK, n=5)
    for i in range(n):
        x = (i + 0.5) / n
        p = a + (b - a) * x - V(0, 4 * sag * x * (1 - x) + 0.13, 0)
        k.can(p[0], p[1] + 0.04, p[2], 0.045, 0.09, INK, n=8)
        k.ball(*p, (0.085, 0.12, 0.085), (WARM, "#e8735a", WARM, "#7fb7c9")[(i + seed) % 4], GLOW, n=10, rows=8)


def town(k):
    """Roofs of the neighbours: seen only from above."""
    g = np.random.default_rng(4)
    for x, z in ((-24, -24), (-9, -25), (6, -24), (22, -25), (-27, -8), (27, -9), (-27, 9), (27, 8), (-16, -40), (1, -41), (18, -40)):
        w, h = g.uniform(10, 13), g.uniform(7, 11)
        k.box(x, h / 2, z, w, h, 9, "#5d5a6e", PLASTER)
        k.soft(x, h + 0.3, z, w + 0.8, 1.1, 9.8, SNOW, CLOTH, e=0.35)
        k.box(x + 2, h + 1.4, z, 1, 1.8, 1, "#6d4b45", BRICK)
        for i in range(4):
            if g.random() < 0.5:
                k.box(x - w / 2 + (i + 0.7) * w / 4.4, h * 0.6, z + 4.55, 0.9, 1.3, 0.06, "#c99a55", GLOW)


# ---------- the table ----------
TABLE, ALONG = V(0, 0, 0), -pi / 2  # the table runs away from the camera, the snowman sits at its far head
LONG, DEEP, HIGH = 8.6, 1.75, 1.6
SEATS = [(-LONG / 2 - 0.75, 0, pi / 2)]  # the snowman is at the head of the table
SEATS += [(-3.2 + 1.6 * i, -1.5, 0.0) for i in range(5)] + [(-3.2 + 1.6 * i, 1.5, pi) for i in range(5)]
SEATS += [(LONG / 2 + 0.75, 0, -pi / 2)]


def long_table(k):
    """Three old tables put together under one embroidered cloth."""
    for x in (-3.9, -1.4, 1.4, 3.9):
        for z in (-0.62, 0.62):
            k.turn(x, 0, z, [0.06, 0.09, 0.07, 0.12, 0.09], [0, 0.3, 0.7, 1.1, 1.5], DARKWOOD, n=11)
    k.box(0, HIGH - 0.09, 0, LONG, 0.12, DEEP, WOOD, PLANKS)
    k.solid(0, 0, LONG, DEEP - 0.5, HIGH, name="table")  # toes go under the edge of the top


def cloth(k):
    """The white cloth with red stripes, lying on the table."""
    k.box(0, HIGH - 0.01, 0, LONG + 0.06, 0.04, DEEP + 0.06, "#f3ead6", CLOTH)
    x = np.linspace(-LONG / 2 - 0.04, LONG / 2 + 0.04, 70)
    for s in (-1, 1):
        def fold(v, out=0.0, s=s):
            return np.stack((x, np.full(70, HIGH - v), s * (DEEP / 2 + 0.05 + out + 0.13 * v * (1 + np.sin(3.1 * x + s)))), 1)
        k.sheet([fold(v) for v in np.linspace(0, 0.62, 7)], "#f3ead6", CLOTH)
        k.sheet([fold(v, 0.012) for v in (0.4, 0.46)], "#a8433a", CLOTH)
        k.sheet([fold(v, 0.012) for v in (0.5, 0.53)], "#a8433a", CLOTH)
    for s in (-1, 1):
        z = np.linspace(-DEEP / 2 - 0.04, DEEP / 2 + 0.04, 20)
        k.sheet([np.stack((s * (LONG / 2 + 0.05 + 0.1 * v * (1 + np.sin(4 * z))), np.full(20, HIGH - v), z), 1) for v in np.linspace(0, 0.62, 7)], "#f3ead6", CLOTH)
    k.box(0, HIGH + 0.02, 0, LONG - 0.1, 0.012, 0.42, "#b04a3c", CLOTH)


def setting(k, seed=0, glass=True):
    """A plate on a plate, a folded napkin, a fork, a knife and a glass."""
    rim = ("#44608a", "#a8433a", "#5c7a6b")[seed % 3]
    for r, y in ((0.36, 0.0), (0.26, 0.05)):
        k.turn(0, y, 0, [0.001, r * 0.6, r, r * 0.97, r * 0.6, 0.001], [0, 0, 0.06, 0.07, 0.025, 0.025], "#fbf7ee", SHINY, n=25)
        k.turn(0, y + 0.064, 0, [r * 0.99, r * 0.93], [0, 0], rim, SHINY, n=25)
    k.turn(0, 0.08, 0, [0.13, 0.09, 0.001], [0, 0.13, 0.27], "#4a7a62", CLOTH, n=6)
    for s, w in ((-1, 0.035), (1, 0.045)):
        k.box(0.45 * s, 0.015, 0, 0.022, 0.014, 0.34, "#c9ccd6", SHINY)
        k.box(0.45 * s, 0.018, -0.2, w, 0.014, 0.13, "#c9ccd6", SHINY)
    if glass:
        k.turn(0.4, 0, -0.36, [0.001, 0.1, 0.02, 0.02, 0.1, 0.11, 0.09], [0, 0.01, 0.03, 0.17, 0.26, 0.44, 0.44], "#c3d6e2", SHINY, n=15)


def salad(k, snow=0.0):
    """Olivier in a glass bowl; the snow cap grows with `snow`."""
    g = np.random.default_rng(2)
    k.turn(0, 0, 0, [0.001, 0.22, 0.24, 0.46, 0.5, 0.45, 0.001], [0, 0, 0.05, 0.3, 0.36, 0.34, 0.2], "#c3d6e2", SHINY, n=29)
    k.ball(0, 0.3, 0, (0.42, 0.2, 0.42), "#efe3b8", CLOTH, n=21, rows=11)
    for i in range(46):
        a, r = g.uniform(0, 2 * pi), 0.38 * g.random() ** 0.5
        k.box(r * cos(a), 0.33 + 0.17 * (1 - (r / 0.42) ** 2) ** 0.5, r * sin(a), 0.07, 0.07, 0.07, ("#7fa04a", "#e08a3a", "#f6ecc4", "#d98b83")[i % 4], R=rot(a))
    if snow > 0.02:
        k.ball(0, 0.42, 0, (0.42 * snow**0.4, 0.3 * snow, 0.42 * snow**0.4), SNOW, CLOTH, n=21, rows=11)


def snow_guest(k):
    """The first guest: a snowman on a chair, in a knitted hat, with a napkin round his neck."""
    blue, twig = "#44608a", "#5b4a42"
    k.ball(0, 1.42, 0, (0.62, 0.56, 0.6), SNOW, CLOTH, n=33, rows=21)
    k.ball(0, 2.2, 0.02, (0.43, 0.4, 0.42), SNOW, CLOTH, n=33, rows=21)
    for s in (-1, 1):
        k.ball(0.3 * s, 1.05, 0.5, (0.24, 0.2, 0.34), SNOW, CLOTH, n=17, rows=11)
        k.path([(0.5 * s, 1.65, 0.1), (0.72 * s, 1.55, 0.5), (0.55 * s, 1.68, 0.95)], [0.045, 0.038, 0.025], twig, bend=True)
        for d in (-0.13, 0.02, 0.14):
            k.path([(0.56 * s, 1.68, 0.92), ((0.52 + d) * s, 1.74, 1.1)], [0.02, 0.01], twig, n=6)
        k.ball(0.15 * s, 2.3, 0.385, (0.045, 0.055, 0.03), INK, SHINY, n=11, rows=8)
        k.path([(0.08 * s, 2.42, 0.37), (0.23 * s, 2.47, 0.33)], 0.017, twig, n=6)
    k.turn(0, 2.19, 0.38, [0.07, 0.05, 0.001], [0, 0.14, 0.42], "#d9772b", R=tilt(1.5), n=13)
    k.path([(0.16 * sin(a), 2.12 - 0.09 * cos(a), 0.385) for a in np.linspace(-1.1, 1.1, 9)], 0.016, INK, n=6)
    k.turn(0, 2.42, 0, [0.41, 0.43, 0.41], [0, 0.07, 0.15], CREAM, CLOTH, n=29)
    k.turn(0, 2.55, 0, [0.39, 0.36, 0.22, 0.001], [0, 0.18, 0.36, 0.42], blue, CLOTH, n=29, round=True)
    for i in range(12):
        a = i * pi / 6
        k.path([(0.4 * cos(a), 2.55, 0.4 * sin(a)), (0.37 * cos(a), 2.73, 0.37 * sin(a)), (0.2 * cos(a), 2.92, 0.2 * sin(a))], 0.018, shade(blue, 0.25), CLOTH, n=5)
    k.ball(0, 3.02, 0, 0.13, CREAM, CLOTH, n=13, rows=9)
    k.turn(0, 1.84, 0.02, [0.38, 0.42, 0.36], [0, 0.06, 0.13], "#a8433a", CLOTH, n=29)
    k.sheet([[(-w, y, z), (0, y, z + 0.05), (w, y, z)] for w, y, z in ((0.3, 1.88, 0.4), (0.26, 1.65, 0.55), (0.16, 1.42, 0.61), (0.01, 1.25, 0.62))], "#fbf7ee", CLOTH)
    k.solid(0, 0, 1.3, 1.3, 3, name="snow guest")


def drift(k, x, z, w, h, d, yaw=0.0):
    k.ball(x, -0.05, z, (w, h, d), SNOW, CLOTH, R=rot(yaw), n=33, rows=15)


def world(m):
    k = Kit(m, V(0, 0, 0))
    STORY_DOORS.clear()
    places.ground(m, "snow", 90, 90)
    wing(k.sub(0, 0, BACK), 2 * HALF, "#c9a479", 0, arch=True)
    side = FRONT_Z - BACK
    wing(k.sub(-HALF, 0, (FRONT_Z + BACK) / 2, pi / 2), side, "#a9b39d", 3, gap=(-4.2, -2.6))
    wing(k.sub(HALF, 0, (FRONT_Z + BACK) / 2, -pi / 2), side, "#b98a76", 5)
    town(k)
    stairs(k.sub(-HALF + 2.55, 0, -2.6, pi / 2))
    walnut(k.sub(7.2, 0, -5.8))
    water_pump(k.sub(-5.6, 0, -6.6, 0.5))
    sled(k.sub(8.3, 0.1, 2.2, 1.1))
    lights(k, (-9.2, 9.6, -3), (9.2, 9.5, -4), 1.3, 21)
    lights(k, (-9.2, 5.8, 2.5), (9.2, 9.6, -1), 1.2, 21, 1)
    lights(k, (-6, 9.7, -8.2), (9.2, 5.8, 3), 1.0, 19, 2)
    for i, (x, z, w, h, d) in enumerate(((-7.5, -8.6, 2.4, 0.9, 1.2), (5.0, -8.8, 2.2, 0.8, 1.0), (9.3, -2.0, 1.1, 0.9, 2.6), (-9.6, 4.5, 1.2, 0.8, 2.4), (8.9, 5.8, 1.5, 0.7, 1.8), (7.2, -5.8, 1.5, 0.35, 1.3))):
        drift(k, x, z, w, h, d, 0.1 * i)
    # The table stands right in a snowdrift.
    q = k.sub(*TABLE, ALONG)
    for i, (x, z, w, h, d) in enumerate(((-2.6, 0.2, 2.6, 0.55, 1.1), (1.0, -0.1, 3.0, 0.45, 1.0), (3.6, 0.3, 1.7, 0.6, 1.0), (-5.4, 0.9, 1.5, 0.45, 1.1), (5.6, -1.4, 1.5, 0.5, 1.1))):
        drift(q, x, z, w, h, d, 0.2 * i - 0.3)
    long_table(q)
    for i, (x, z, a) in enumerate(SEATS):
        if i == HOST:  # the host stands here all evening, his chair is pushed aside
            P.chair(m, V(4.3, 0, -1.4), -2.0, colour=WOOD, seat="#c98a2b")
            continue
        P.chair(m, q.at(x, 0, z), a + ALONG, colour=(WOOD, DARKWOOD, "#7d5a48")[i % 3], seat=(None, "#a8433a", "#44608a", "#c98a2b")[i % 4])
        if i:
            q.soft(x, 0.99, z, 0.72, 0.1, 0.72, SNOW, CLOTH, e=0.6)
    snow_guest(q.sub(SEATS[0][0], 0, 0, pi / 2))
    # Traces of people: a path trodden to the arch, a shovel left at the pump, a ball under the stairs.
    for x0, z0, x1, z1, n in ((0.4, -8.6, -2.6, -5.6, 7), (-2.7, -5.0, -2.8, 4.6, 15), (2.7, -4.6, 2.7, 3.0, 12), (2.7, 3.4, 9.0, 4.6, 10)):
        for i in range(n):
            u = i / (n - 1)
            k.ball(x0 + (x1 - x0) * u + 0.17 * (-1) ** i, 0.0, z0 + (z1 - z0) * u, (0.13, 0.012, 0.2), "#b9c4e2", CLOTH, n=11, rows=6)
    P.shovel(m, V(-6.8, 0.1, -7.0), 0.6)
    P.ball(m, V(-8.0, 0.1, 0.8), 0.4)
    living(m, life)


def life(m, t):
    """What moves here when nobody acts: washing on the top gallery, a cat, smoke, neighbours who come out to look."""
    laundry(m, (-6.2, FLOORS[2], -8.8), t, w=2.7, h=1.9, wind=0.35)
    P.cat(m, V(6.2, FLOORS[1] + 0.02, -8.7), -0.7, t=t)
    smoke(m, t, (4.5, TOP + 1.2, -11), 1.1)
    if t > 37.6:
        for i, (who, x, f, start) in enumerate(((AUNT, 1.9, 1, 37.7), (LAD, -1.9, 2, 38.0), (NEIGHBOUR, 4.6, 2, 38.3))):
            act(m, t, who, [(0, "idle"), (start + 1.0, "big_wave" if i == 1 else "clap"), (start + 3.6, "talk"), (45.8, "cheer")], V(x, FLOORS[f], -9.25 + 0.55 * ease(start, start + 0.9, t)), 0.1 - 0.05 * x, expression="happy", id=f"extra {i}")


AUNT = VIRA.remix("тітка", clothes={"top": {"type": "jacket", "color": "#5f7f5a"}}, head={"hair": {"style": "bun", "color": "#8a8580"}})
LAD = YURKO.remix("хлопець", clothes={"top": {"type": "hoodie", "color": "#44608a"}})
NEIGHBOUR = DANYLO.remix("сусід", clothes={"top": {"type": "jacket", "color": "#7a4a4a"}})


# ---------- tools of the acting ----------
def stamp(m, key, draw, o=(0, 0, 0), R=None, s=1.0):
    """Draw a thing that keeps its shape: it is built once, then only moved, turned and scaled."""
    if key not in STAMPS:
        f = Mesh()
        draw(Kit(f, V(0, 0, 0)))
        STAMPS[key] = f.pack()
    v, i = STAMPS[key]
    v = v.copy()
    if R is not None:
        v[:, 3:6] = v[:, 3:6] @ R.T
    v[:, :3] = (v[:, :3] if R is None else v[:, :3] @ R.T) * s + np.asarray(o, float)
    m.v.append(v.astype("f4"))
    m.i.append(i + m.count)
    m.count += len(v)


STAMPS = {}


def line(t, keys):
    """A number or a point that eases from key to key: [(time, value), ...]."""
    v = np.asarray(keys[0][1], float)
    for (a, _), (b, y) in zip(keys, keys[1:]):
        v = lerp(v, np.asarray(y, float), ease(a, b, t))
    return v


def rest(spec, o, yaw, d):
    size = measure(spec).size
    return np.asarray(o) + rot(yaw) @ V(0.43 * d * size, 1.2 * size, 0.14 * size)


def route_feet(way, t):
    """The feet of a walker at the time t: [(point, yaw), ...]."""
    out = []
    for d in (-1, 1):
        off, p = (d + 1) // 2, way.phase(t)
        n = 2 * int(np.floor((p + 1e-6 - off) / 2)) + off
        q, a = way.place((n + 0.5) * way.stride)
        out.append((q + rot(a) @ V(0.17 * d, 0, 0), a))
    return out


class Stand:
    """Stances of somebody who acts on one spot: [(begin, end, place, yaw), ...]. The feet step over, they never slide.

    come: the walk that ended here, go: the walk that begins here; the feet take over its last and first step.
    """

    def __init__(self, spec, rows, come=None, go=None):
        self.rows = []
        size = measure(spec).size
        for a, b, o, yaw in rows:
            if self.rows:  # the short way round
                last = self.rows[-1][3]
                yaw = last + (yaw - last + pi) % (2 * pi) - pi
            self.rows.append((a, b, V(*o), yaw, [(V(*o) + rot(yaw) @ V(0.194 * d * size, 0, 0.056 * d), yaw) for d in (-1, 1)]))
        if come:
            o, yaw = come.at(come.end + 1)
            feet = route_feet(come, come.end + 1)
            first = self.rows[0]
            back = yaw + round((first[3] - yaw) / (2 * pi)) * 2 * pi
            self.rows.insert(0, (come.end - 1, come.end, o, back, [(q, a + back - yaw) for q, a in feet]))
        if go:
            o, yaw = go.at(go.start)
            last = self.rows[-1][3]
            yaw = last + (yaw - last + pi) % (2 * pi) - pi
            self.rows.append((go.start - 0.5, go.start, o, yaw, [(q, yaw) for q, _ in route_feet(go, go.start)]))

    def at(self, t):
        """Place, yaw, feet."""
        n = max([i for i, x in enumerate(self.rows) if t >= x[0]], default=0)
        a, b, o, yaw, feet = self.rows[n]
        if not n or t >= b:
            return o, yaw, [(q, 1000 + 10 * n, rot(y)) for q, y in feet]
        _, _, o0, yaw0, old = self.rows[n - 1]
        k = ease(a, b, t)
        out = []
        for i, ((q, y), (q0, y0)) in enumerate(zip(feet, old)):
            u = np.clip((t - a) / (b - a) * 2 - i, 0, 1)
            w = u * u * (3 - 2 * u)
            still = 990 + 10 * n if u <= 0 else 1000 + 10 * n if u >= 1 else None
            out.append((lerp(q0, q, w) + V(0, 0.16 * sin(pi * w), 0), still, rot(float(lerp(y0, y, w)))))
        return lerp(o0, o, k), float(lerp(yaw0, yaw, k)), out


def be(m, t, spec, stand, a=(), b=(), breath=True, **more):
    """Stand and do something with the hands. a and b: [(time, point or None), ...], None is the hand at rest."""
    o, yaw, feet = stand.at(t)
    hands = []
    for d, keys in ((-1, a), (1, b)):
        home = rest(spec, o, yaw, d)
        hands.append(line(t, [(q, home if p is None else p) for q, p in keys]) if keys else home)
    head, H = pose(m, t, spec, o, yaw, hands=hands, feet=feet, **more)
    if breath:
        m.air.breath(head, H, t)
    return SimpleNamespace(head=head, a=hands[0], b=hands[1])


def looks(o, spec, p, yaw):
    """Turn and nod of the head towards a point."""
    b = measure(spec)
    d = rot(yaw).T @ (V(*p) - V(o[0], o[1] + b.hip + b.head, o[2]))
    return float(np.clip(np.arctan2(d[0], d[2]), -0.95, 0.95)), float(np.clip(-np.arctan2(d[1], np.hypot(d[0], d[2])), -0.45, 0.4))


def gaze(t, o, spec, yaw, keys):
    """Turn and nod that follow the points of keys one after another."""
    return line(t, [(q, looks(o, spec, p, yaw)) for q, p in keys])


def seat_down(m, t, spec, way, seat, yaw, start, legs=0.12, hop=0.6, hands=(None, None), **more):
    """From the last step of a walk, through the gap between two chairs, on the chair. The hips stay turned to the table."""
    b = measure(spec)
    o0, yaw0 = way.at(way.end + 1)
    yaw0 = yaw + (yaw0 - yaw + pi) % (2 * pi) - pi
    old = [(q, yaw + (a - yaw + pi) % (2 * pi) - pi) for q, a in route_feet(way, way.end + 1)]
    k = float(ease(start, start + 0.65, t))
    turn_ = float(lerp(yaw0, yaw, ease(start, start + 0.45, t)))
    o = lerp(V(o0[0], 0, o0[2]), V(seat[0], 0, seat[1]), ease(start, start + 0.5, t))
    A, low = rot(yaw), max(0.0, 1.04 - 0.9 * b.shin)
    feet = []
    for i, d in enumerate((-1, 1)):
        there = V(seat[0], 0, seat[1]) + A @ V(0.2 * d * b.size, low, 0.92 * b.thigh + 0.55 * b.shin * legs)
        u = float(ease(start + 0.15 * i, start + 0.5 + 0.15 * i, t))
        feet.append((lerp(old[i][0], there, u) + V(0, (0.2 + hop) * sin(pi * u), 0), 2000 if u >= 1 and low == 0 else 1990 if u <= 0 else None, rot(float(lerp(old[i][1], yaw, u)))))
    knees = [o + rot(turn_) @ V(d * 0.3 * b.size, lerp(1.25 * b.size, 1.28, k), lerp(0.14, 0.72 * b.thigh, k)) for d in (-1, 1)]
    lift = 1.04 + 0.17 * b.width - b.hip
    if "grips" not in more:
        more["grips"] = [hand("soft", (-0.05, -0.3, 1), (0, -1, 0)) if h is None else None for h in hands]
    return pose(m, t, spec, o, turn_, feet=feet, hands=[q if h is None else h for h, q in zip(hands, knees)], bob=(lift * k + (0.1 + 0.5 * hop) * sin(pi * k)) / b.size, **more)


# ---------- things in motion ----------
HOST, H, SLAMS = 3, V(1.32, 0, 0.0), {}
PLACES = []
for i, (x, z, a) in enumerate(SEATS):
    px, pz = (x + 1.15 * np.sign(-x), 0) if i in (0, 11) else (x, 0.55 * np.sign(z))
    PLACES.append((-pz, px, a + pi + ALONG))
DEAL = [3.25 + 0.27 * i for i in range(12)]
CUP, CANDLE, SALAD = V(0.52, HIGH + 0.03, -3.75), V(0.2, HIGH + 0.03, 0.72), V(0, HIGH + 0.03, -0.8)
MANDARIN = V(0.52, HIGH + 0.12, 0.98)


def flying_cloth(m, t):
    """The cloth is thrown over the table: his edge stays in his hands, the far edge lands last."""
    a, z = np.linspace(1.56, -1.56, 41), np.linspace(-LONG / 2 - 0.04, LONG / 2 + 0.04, 45)
    A, Z = np.meshgrid(a, z, indexing="ij")
    over = np.abs(A) - 0.93
    lie = np.stack((np.where(over < 0, A, np.sign(A) * (0.95 + 0.1 * np.clip(over, 0, 1))), np.where(over < 0, HIGH + 0.015, HIGH + 0.015 - over), Z), 2)
    u = (1.56 - A) / 3.12
    swell = 1.0 - 0.45 * ease(0.2, 1.5, t)
    air = np.stack((
        1.0 - 2.55 * u + 0.1 * np.sin(5 * u - 7 * t),
        1.95 + swell * (0.42 * np.sin(pi * np.clip(u * 0.93 + 0.07, 0, 1)) - 0.12 * u) + 0.13 * np.sin(7 * u - 9 * t + 0.7 * Z) + 0.07 * np.sin(2.1 * Z + 5 * t),
        Z * (0.93 + 0.05 * np.cos(4 * u)),
    ), 2)
    k = np.clip((t - (0.75 + 0.75 * u)) / 0.55, 0, 1)[:, :, None]
    k = k * k * (3 - 2 * k)
    q = air * (1 - k) + lie * k
    kit = Kit(m, V(0, 0, 0))
    kit.sheet(q, "#f3ead6", CLOTH)
    for j in (3, 4, 36, 37):
        kit.sheet(q[j : j + 2] * 1.0 + V(0, 0.012, 0), "#a8433a", CLOTH)


def tea_stream(m, a, b):
    k = Kit(m, V(0, 0, 0))
    mid = (a + b) / 2 + V(*(0.18 * (a - b) * V(-1, 0, -1))) + V(0, 0.12, 0)
    k.path([tuple(a), tuple(mid), tuple(b)], [0.03, 0.022, 0.026], "#b5642c", SHINY, n=8, bend=True)


def mandarin(k):
    k.ball(0, 0, 0, (0.155, 0.125, 0.155), "#ff7414", CLOTH, n=25, rows=15)
    g = np.random.default_rng(5)
    for _ in range(24):
        d = g.normal(size=3)
        d /= np.linalg.norm(d)
        k.ball(*(d * (0.154, 0.124, 0.154)), 0.007, "#ff9a3a", n=6, rows=5)
    k.can(0, 0.115, 0, 0.022, 0.03, "#5b7a3a", n=8)
    for s in (-1, 1):
        k.sheet([[(0, 0.13, -0.004), (0, 0.135, 0.004)], [(0.08 * s, 0.17, -0.04), (0.08 * s, 0.172, 0.04)], [(0.18 * s, 0.14, -0.006), (0.18 * s, 0.142, 0.006)]], "#4f8a3c", CLOTH)


def pie(k):
    """A round pie with a lattice top on a board."""
    k.can(0, 0, 0, 0.52, 0.05, WOOD, n=33)
    k.turn(0, 0.05, 0, [0.001, 0.4, 0.46, 0.43, 0.001], [0, 0, 0.13, 0.17, 0.14], "#c98a45", CLOTH, n=33)
    k.can(0, 0.17, 0, 0.38, 0.02, "#8f2f2a", SHINY, n=29)
    for i in range(-3, 4):
        w = 0.4 * (1 - (i / 4) ** 2) ** 0.5
        k.path([(0.105 * i, 0.2, -w), (0.105 * i, 0.23, 0), (0.105 * i, 0.2, w)], 0.028, "#dba55c", CLOTH, n=7, bend=True)
        k.path([(-w, 0.205, 0.105 * i), (0, 0.24, 0.105 * i), (w, 0.205, 0.105 * i)], 0.026, "#e2b16a", CLOTH, n=7, bend=True)
    for i in range(26):
        a = 2 * pi * i / 26
        k.ball(0.43 * cos(a), 0.2, 0.43 * sin(a), (0.06, 0.045, 0.06), "#d59a50", CLOTH, n=9, rows=7)


def doors(m, t):
    """Roma's door opens early; at the word every door of the yard flies open, floor after floor."""
    for j, (o, R, colour, lit, f, x) in enumerate(STORY_DOORS):
        roma = f == 1 and abs(x + 4.1) < 0.3 and abs(o[2] - BACK) < 0.3
        at = 36.8 + 0.3 * f + 0.05 * (abs(x) % 5) + 0.11 * (j % 4)
        open_ = float(ease(at, at + 0.2, t)) * (1 + 0.14 * np.exp(-5 * max(0, t - at - 0.2)) * sin(26 * max(0, t - at - 0.2)))
        if roma:
            open_ = max(open_, float(ease(6.15, 6.45, t) * (1 - ease(9.6, 10.2, t))))
        if open_ < 0.01 or t > at + 1.5:
            k = 0 if open_ < 0.01 else 1
            stamp(m, ("door", colour, lit, k), lambda q, k=k: old_door(q, colour, k, lit), o, R)
        else:
            old_door(Kit(m, o, R=R), colour, open_, lit)


def table_things(m, t):
    if t < 2.2:
        flying_cloth(m, t)
    else:
        stamp(m, "cloth", cloth, TABLE, rot(ALONG))
    for i, (x, z, a) in enumerate(PLACES):  # the plates slide from his hand to their places
        u = (t - DEAL[i]) / 0.6
        if u <= 0:
            continue
        k = 1 - (1 - min(u, 1.0)) ** 3
        p = lerp(V(0.75, HIGH + 0.04, 0.0), V(x, HIGH + 0.04, z), k) + V(0, 0.1 * sin(pi * min(1, 2.5 * u)) * (u < 0.4), 0)
        bare = (x > 0 and -0.1 < z < 1.7) or (x < 0 and 0.1 < z < 1.7)  # a glass here would hide the mandarin
        stamp(m, ("setting", i % 3, bare), lambda q, i=i, bare=bare: setting(q, i, not bare), p, rot(a + 5.0 * (1 - k) * (-1) ** i))
    if t > 6.35:
        grown = float(ease(15.8, 18.5, t) * (1 - ease(25.3, 25.6, t)))
        salad(Kit(m, SALAD, 0.4), round(grown, 3))
        P.candle(m, CANDLE, t=t, s=1.25)
        P.cup(m, CUP, 0.6, colour="#44608a", drink="#8a4a22" if t > 10.9 else "#e8e2d4", s=1.15)
        if t > 11.0:
            steam(m, t, CUP + V(0, 0.3, 0), 1.0)


def kettle_at(m, hand_, aim, tip):
    """The kettle hangs from the hand and looks at a point; returns the end of its spout."""
    d = V(*aim) - hand_
    R = rot(np.arctan2(-d[2], d[0])) @ roll(-tip)
    s = 0.8
    o = hand_ - R @ V(-0.1, 1.0, 0) * s
    P.kettle(m, o, R=R, s=s, colour="#5c7a6b")
    return o + R @ V(0.72, 0.6, 0) * s


def spruce(m, o, lit=False, yaw=0.0, R=None, h=3.3):
    if lit:
        P.christmas_tree(m, V(*o), yaw, s=h / 5, seed=1)
    else:
        P.fir(m, V(*o), yaw, R=R, s=h / 7)


# ---------- people ----------
LIPS = Lips(__file__)
EAST_DOOR = V(-7.5, 5.4, 3.0)
RUN = dict(stride=1.0, pace=3.7)
LANE = [(0.2, -9.2), (-2.9, -6.6), (-3.3, 0.5), (-6.0, 3.6), (-9.4, 4.4)]
RUNNERS = [(VIRA, Route(LANE, start=1.55, **RUN)), (DANYLO, Route([(0.6, -10.6)] + LANE[1:], start=2.1, **RUN)), (YURKO, Route([(0.2, -12.0)] + LANE[1:], start=2.3, **RUN))]
TO_GUEST = Route([(1.4, 0.0), (2.75, -0.9), (2.8, -3.9), (1.85, -4.95)], start=6.45, stride=0.72, pace=3.1, corner=0.6)
S_ = TO_GUEST.at(99)[0]
BACK_HOME = Route([(S_[0], S_[2]), (2.8, -4.2), (2.8, -1.2), (1.35, 0.0)], start=12.55, stride=0.72, pace=2.4, corner=0.6)
COURIER = Route([(-0.8, -8.6), (-2.6, -6.2), (-2.6, -1.4)], start=11.4, stride=0.74, pace=2.55)
COURIER_OUT = Route([tuple(COURIER.at(99)[0][[0, 2]]), (-3.8, -4.0), (-4.1, -8.4)], start=17.0, stride=0.8, pace=2.6)
GIRL = Route([(4.9, 4.2), (3.0, 3.0), (2.4, 2.42), (1.35, 2.4)], start=31.1, stride=0.6, pace=3.3, corner=0.5)
ROMA_IN = Route([(-6.9, -8.6), (-4.2, -7.9), (-2.95, -5.4), (-2.85, -0.9), (-1.3, -0.78)], start=36.65, stride=0.8, pace=3.15, corner=0.5)
NAZAR_IN = Route([(4.1, -8.6), (2.6, -6.7), (1.2, -5.7)], start=38.3, stride=0.8, pace=2.8, corner=0.6)
DANYLO_IN = Route([(-1.0, -11.8), (-1.5, -9.0), (-2.15, -7.0)], start=38.9, stride=0.8, pace=2.8, corner=0.7)
VIRA_IN = Route([(-7.0, 1.0), (-4.5, 0.8), (-2.7, 0.8), (-1.35, 0.8)], start=38.65, stride=0.8, pace=2.8, corner=0.5)


HOSTING = Stand(OSTAP, [(-2, -1, H, -1.05)], go=TO_GUEST)
POURING = Stand(OSTAP, [(9.1, 9.6, S_, -0.75)], come=TO_GUEST, go=BACK_HOME)
AT_HOME = Stand(OSTAP, [(BACK_HOME.end + 0.05, BACK_HOME.end + 0.55, H, -1.0), (20.7, 21.2, H, -1.6), (22.6, 23.05, H, -0.95), (28.6, 29.2, H, -1.15), (36.3, 36.9, H, -0.75), (42.2, 42.7, H, -0.62)], come=BACK_HOME)


def grandpa(m, t):
    grip, open_, soft = "grip", "open", "soft"
    if t < TO_GUEST.start:
        # He throws the cloth, smooths it, then sends the plates over the table one by one.
        edge = lambda z: [(0, V(1.0, 2.28, z)), (0.45, V(0.98, 2.42, z)), (1.35, V(0.95, 1.72, z)), (2.0, V(0.62, 1.72, z * 1.25)), (2.7, None)]
        n = int(np.clip((t - DEAL[0]) / 0.27, 0, 11))
        push = 0.0 if t < 3.0 else 0.32 * sin(pi * np.clip((t - DEAL[n]) / 0.27, 0, 1))
        plates = [(3.0, None), (3.2, V(0.95 - push, 1.86, 0.1 + 0.12 * sin(2.4 * n))), (5.85, V(0.95 - push, 1.86, 0.1)), (6.2, None)]
        a = edge(-0.5) if t < 2.8 else [(2.8, None), (3.2, V(1.0, 1.95, -0.32)), (5.85, V(1.0, 1.9, -0.32)), (6.2, None)]
        b = edge(0.5) if t < 2.8 else plates
        yaw = -1.05
        turn, nod = gaze(t, H, OSTAP, yaw, [(0, (-0.6, 2.5, 0.8)), (1.4, (-0.3, 1.6, 0.8)), (2.4, (-2.6, 2.6, 2.0)), (3.0, (-3, 2.7, 3.5)), (3.5, (0, 1.6, 0.8)), (4.8, (0, 1.6, 0.6)), (6.0, (0, 1.6, 0.4))])
        if 3.0 < t < DEAL[-1]:  # the pile of plates waits on his other arm
            for j in range(12 - n):
                stamp(m, "plate", lambda q: q.turn(0, 0, 0, [0.001, 0.2, 0.34, 0.33, 0.2, 0.001], [0, 0, 0.05, 0.06, 0.02, 0.02], "#fbf7ee", SHINY, n=25), V(0.86, 1.98 + 0.035 * j, -0.3))
        return be(m, t, OSTAP, HOSTING, a, b, turn=turn * float(ease(6.2, 5.9, t)), nod=nod, lean=0.05 + 0.1 * float(ease(1.0, 1.6, t) * (1 - ease(2.2, 2.7, t))), expression=mood(t, [(0, "smile"), (3.2, "neutral")]), id="ostap",
                  grips=(grip, grip) if t < 2.2 else (hand("cup"), hand("flat")))
    if t < TO_GUEST.end:
        TO_GUEST.walk(m, t, OSTAP, id="ostap", expression="neutral")
        return None
    if t < BACK_HOME.start:
        yaw = -0.75
        up = V(0.98, 2.62, -4.25)
        b = [(9.15, None), (9.7, up), (12.0, up), (12.3, None)]
        a = [(9.2, None), (9.8, V(1.0, 1.95, -4.9)), (11.9, V(1.0, 1.95, -4.9)), (12.2, None)]
        turn, nod = gaze(t, S_, OSTAP, yaw, [(9.1, (0, 2.3, -5)), (10.2, CUP), (11.5, CUP), (11.9, (0, 2.5, -4.9)), (12.3, (0, 2.3, -4.8))])
        r = be(m, t, OSTAP, POURING, a, b, turn=turn * float(ease(9.0, 9.5, t) * ease(12.5, 12.1, t)), nod=nod + 0.16 * sin(pi * np.clip((t - 11.85) / 0.45, 0, 1)), lean=0.08, expression=mood(t, [(9, "neutral"), (10.4, "smile")]), id="ostap", grips=(None, grip))
        tip = float(line(t, [(10.0, 0.0), (10.45, 0.5), (11.55, 0.5), (11.9, 0.0)]))
        if t > 9.2:
            spout = kettle_at(m, r.b, CUP, tip)
            if 10.42 < t < 11.62:
                tea_stream(m, spout, CUP + V(0, 0.25, 0))
        return r
    if t < BACK_HOME.end:
        BACK_HOME.walk(m, t, OSTAP, id="ostap", expression="neutral")
        return None
    # At his place: the umbrella, the girl, the candle, the guests, the answer.
    lifted = V(0.52, 1.98, -0.86)
    yaw = AT_HOME.at(t)[1]
    points = [(15.4, (0, 1.7, -0.8)), (18.4, SALAD), (18.9, (0.3, 3.2, -0.8)), (20.5, (0, 2.2, -0.8)), (20.9, (-1.0, 2.0, -5.9)), (22.7, (-1.0, 2.0, -5.9)), (23.1, (-1.4, 2.3, 2.6)), (24.0, (-1.6, 2.9, 3.2)), (24.6, EAST_DOOR), (28.8, EAST_DOOR),
              (29.6, (-0.4, 1.7, 1.0)), (30.4, CANDLE), (34.4, CANDLE), (34.9, MANDARIN), (35.7, MANDARIN), (36.1, (0.6, 2.2, 1.9)), (36.75, (-1.0, 7.0, -8.0)), (38.7, (0.2, 8.0, -8.0)), (39.5, (-2.4, 2.6, -2.0)), (41.6, (-1.0, 2.6, -1.0)), (42.7, (1.2, 2.3, 1.7)), (45.4, (1.0, 2.4, 2.0)), (46.0, (-1.2, 2.6, 2.6)), (47.0, (-1.4, 2.5, 1.5)), (48.6, (0, 2.6, -1.5))]
    turn, nod = gaze(t, H, OSTAP, yaw, points)
    a = [(16.6, None), (17.9, None), (18.45, V(0.95, 1.7, -0.45)), (18.95, lifted), (22.7, lifted), (23.05, None), (46.6, None), (47.4, V(0.75, 2.3, -0.4))]
    flame = V(0.42, 2.12, 0.62)
    b = [(30.6, None), (32.4, V(0.62, 2.1, 0.5)), (33.4, flame), (35.6, flame), (36.3, V(1.05, 1.75, 0.45)), (37.0, None), (42.6, None), (43.3, V(1.12, 1.55, 0.75)), (48, V(1.12, 1.6, 0.75))]
    face = mood(t, [(15, "neutral"), (17.4, "surprised"), (18.5, "smile"), (20.7, "surprised"), (21.6, "neutral"), (23.0, {"smile": 0.6}) if False else (23.0, "smile"), (24.7, "neutral"), (28.8, "sad"), (35.2, "surprised"), (36.0, "smile"), (37.2, "surprised"), (39.6, "happy"), (43.4, "smile"), (47.95, "happy")])
    down = float(ease(28.7, 30.0, t) * (1 - ease(34.9, 35.8, t)))
    speak = LIPS.speaking(t, "grandpa")
    r = be(m, t, OSTAP, AT_HOME, a, b, turn=turn, nod=nod + 0.1 * down + 0.04 * speak * sin(5 * t), lean=0.06 + 0.09 * down, bob=-0.03 * down, expression=LIPS(t, {**face, **({"sad": 0.35} if 45.2 < t < 47.6 else {})}, who="grandpa"), id="ostap",
           grips=(hand("grip") if 18.3 < t < 23 else None, hand("cup") if 32 < t < 36 else None))
    if 18.25 < t < 23.3:
        away = float(ease(22.7, 23.2, t))
        k = float(line(t, [(18.75, 0.06), (19.05, 1.12), (19.25, 0.95), (19.45, 1.0), (22.6, 1.0), (22.85, 0.05)]))
        P.umbrella(m, r.a, 0.4, R=roll(0.14) @ tilt(-0.12), s=0.7, colour="#a8433a", open=max(0.05, k))
    if t > 23.3:
        P.umbrella(m, V(2.5, 0.42, -0.72), R=roll(0.3), s=0.78, colour="#a8433a", open=0.05)
    return r


PEEK = Stand(SOLIA, [(0, 1, V(0, 0, -6.5), 0.25), (19.8, 20.1, V(-0.62, 0, -6.4), -0.1), (20.1, 20.4, V(-1.15, 0, -6.1), 0.25)])


def girl(m, t):
    if 14 < t < 25.5:
        o = PEEK.at(t)[0]
        turn, nod = looks(o, SOLIA, (0.9, 2.7, 0.0), 0.25)
        be(m, t, SOLIA, PEEK, b=[(20.2, None), (20.6, V(-0.62, 1.55, -5.55))], turn=turn, nod=nod, bank=0.13 * float(ease(20.0, 20.4, t) * (1 - ease(22.4, 22.9, t))), expression=LIPS(t, mood(t, [(20, "surprised"), (21.3, "neutral"), (24.4, "smile")]), who="girl"), id="solia", grips=(None, hand("open")))
    elif 31.1 < t < GIRL.end:
        GIRL.walk(m, t, SOLIA, id="solia", expression="neutral", turn=0.3)
    elif t >= GIRL.end:
        yaw = -pi / 2
        turn, nod = gaze(t, V(1.5, 0.1, 1.6), SOLIA, yaw, [(33, (0, 1.8, 1.2)), (35.4, MANDARIN), (35.8, MANDARIN), (36.1, (1.2, 2.9, 0.2)), (36.6, (1.2, 2.9, 0.2)), (37.0, (-1.0, 7.0, -8.0)), (39.4, (-1.4, 2.6, -1.0)), (42.2, (-0.5, 2.5, 1.3)), (43.0, (-0.6, 2.7, 1.3)), (43.5, (-1.4, 2.6, 1.9)), (44.1, (-1.4, 2.6, 1.9)), (44.6, (0.3, 2.9, 0.7)), (45.4, (0.3, 2.9, 0.7)), (45.9, (1.1, 2.9, 0.3)), (47.8, (1.0, 2.9, 0.4)), (48.6, (0, 3.2, 1.2))])
        up, down_ = V(1.2, 1.85, 1.25), V(0.72, 1.86, 1.02)
        a = [(33.4, None), (34.3, up), (34.9, down_), (35.35, down_), (35.9, V(1.0, 1.7, 1.2)), (42.4, V(1.0, 1.7, 1.2)), (42.85, V(1.3, 1.72, 0.72)), (45.3, V(1.3, 1.72, 0.72)), (48, V(1.25, 1.65, 0.78))]
        home = V(1.05, 1.68, 1.85)
        pull = 0.09 * sin(pi * np.clip((t - 42.9) / 0.35, 0, 1)) + 0.07 * sin(pi * np.clip((t - 43.35) / 0.35, 0, 1))
        ha = line(t, [(q, V(1.2, 1.3, 1.3) if p is None else p) for q, p in a]) + V(0, -pull, pull)
        hb = line(t, [(33.4, V(1.2, 1.3, 1.95)), (34.2, home), (36.8, home), (37.2, V(1.0, 1.95, 1.9)), (39, home)])
        face = mood(t, [(33, "neutral"), (35.2, "smile"), (36.9, "surprised"), (38.8, "happy"), (42.3, "neutral"), (47.9, "happy")])
        seat_down(m, t, SOLIA, GIRL, (1.5, 1.6), yaw, 33.2, legs=0.0, hop=0.8,  twist=-0.3 * float(ease(45.2, 45.8, t)), hands=[ha, hb], turn=turn, nod=nod, expression=LIPS(t, face, who="girl"), id="solia", grips=(hand("cup" if t < 36 else "grip"), hand("soft")))
        if 34.1 < t:
            stamp(m, "mandarin", mandarin, MANDARIN if t > 35.2 else ha + V(-0.12, 0.02, -0.02) if t < 35.0 else lerp(ha + V(-0.12, 0.02, -0.02), MANDARIN, ease(35.0, 35.2, t)), None, 1.15)


ON_GALLERY = Stand(ROMA, [(5, 6, V(-4.1, FLOORS[1], -9.55), 0.3), (6.3, 6.7, V(-3.65, FLOORS[1], -9.15), 0.7), (6.7, 7.1, V(-3.15, FLOORS[1], -8.93), 0.22)])


def roma(m, t):
    if 6.2 < t < 10.0:
        o = ON_GALLERY.at(t)[0]
        rail = FLOORS[1] + 1.35
        shout = float(ease(6.9, 7.3, t) * (1 - ease(9.0, 9.4, t)))
        wag = 0.16 * sin(8.5 * t) * float(ease(7.5, 7.7, t))
        be(m, t, ROMA, ON_GALLERY, a=[(6.8, None), (7.2, V(o[0] - 0.5, rail, -8.45))], b=[(6.9, None), (7.3, V(o[0] + 0.62 + wag, FLOORS[1] + 2.35, -8.2)), (9.0, V(o[0] + 0.62, FLOORS[1] + 2.0, -8.2)), (9.4, None)],
           turn=0.18, nod=0.3 * shout, lean=0.24 * shout, expression=LIPS(t, mood(t, [(6, "neutral"), (6.8, "surprised")]), during=[(6.83, 7.35), (7.58, 8.9)]), id="roma", grips=(hand("rest"), hand("open")))
    elif t >= ROMA_IN.start and t < ROMA_IN.end:
        o, yaw = ROMA_IN.at(t)
        q = o + rot(yaw) @ V(0, 1.95, 0.8)
        ROMA_IN.walk(m, t, ROMA, id="roma", expression="happy", hands=[q + rot(yaw) @ V(-0.4, 0, -0.05), q + rot(yaw) @ V(0.4, 0, -0.05)], grips=(hand("flat"), hand("flat")))
        stamp(m, "pie", pie, q, rot(yaw))
    elif t >= ROMA_IN.end:
        s = ROMA_IN.end
        o, yaw1 = ROMA_IN.at(99)
        yaw = pi / 2
        q0, q1 = o + rot(yaw1) @ V(0, 1.95, 0.8), V(-0.05, HIGH + 0.05, -1.75)
        q = line(t, [(s, q0), (s + 0.55, q1)])
        lap = [V(-0.95, 1.72, -1.25), V(-0.95, 1.72, -1.95)]
        hs = [line(t, [(s, q0 + rot(yaw1) @ V(0.4 * d, 0, -0.05)), (s + 0.5, V(-0.5, HIGH + 0.2, -1.4 + 0.1 * d)), (s + 1.0, lap[(d + 1) // 2 if d < 0 else 0] if False else (lap[0] if d < 0 else lap[1]))]) for d in (-1, 1)]
        turn, nod = gaze(t, V(-1.5, 0, -1.6), ROMA, yaw, [(s, (0, 1.7, -1.6)), (s + 0.8, (1.3, 2.8, 0)), (43.0, (1.4, 2.6, 0.8)), (47.8, (1.4, 2.8, 0.2))])
        clap = float(ease(47.9, 48.2, t)) * 0.12 * sin(18 * t)
        seat_down(m, t, ROMA, ROMA_IN, (-1.5, -1.6), yaw, s + 0.45, hop=0.85, hands=[hs[0] + V(0, 0, clap), hs[1] - V(0, 0, clap)], turn=turn, nod=nod, expression=mood(t, [(0, "happy"), (43.2, "neutral"), (47.6, "smile")]), id="roma")
        stamp(m, "pie", pie, q, rot(pi / 2))


PUZZLED = Stand(NAZAR, [(COURIER.end + 0.05, COURIER.end + 0.5, COURIER.at(99)[0], 0.95)], come=COURIER, go=COURIER_OUT)


PLAYING = Stand(NAZAR, [(NAZAR_IN.end + 0.05, NAZAR_IN.end + 0.5, NAZAR_IN.at(99)[0], -0.1)], come=NAZAR_IN)


def courier(m, t):
    if COURIER.start < t < COURIER.end:
        o, yaw = COURIER.at(t)
        tick = 0.12 * abs(sin(5.8 * t))
        on = float(ease(12.5, 12.9, t))
        pt = lerp(rest(NAZAR, o, yaw, 1), V(o[0] + 0.95, 2.15 - tick, o[2] + 0.55), on)
        COURIER.walk(m, t, NAZAR, id="nazar", hands=[None, pt], turn=0.55 * on, nod=0.12 * on, expression=mood(t, [(11, "neutral"), (14.0, "surprised")]), grips=(None, hand("point") if on > 0.5 else None))
    elif COURIER.end <= t < COURIER_OUT.start:  # twelve places and one snowman
        o, yaw, _ = PUZZLED.at(t)
        head = V(o[0], 0, o[2]) + V(0, 3.05, 0)
        turn, nod = gaze(t, o, NAZAR, yaw, [(14, (0, 1.7, 0.5)), (15.0, (0.2, 1.7, 1.0)), (15.55, (0.2, 2.3, -2.2)), (16.5, (0.2, 2.3, -2.2)), (16.8, (0, 2, -1))])
        scratch = head + rot(yaw) @ V(0.42, 0.22 + 0.05 * sin(17 * t), 0.12)
        be(m, t, NAZAR, PUZZLED, a=[(15.3, None), (15.75, V(-1.75, 2.05, -2.35)), (16.5, V(-1.75, 2.05, -2.35)), (16.8, None)], b=[(14.4, V(o[0] + 0.95, 2.1, o[2] + 0.55)), (15.0, V(o[0] + 0.9, 2.1, o[2] + 0.6)), (15.9, scratch), (16.6, scratch), (16.85, None)],
           turn=turn, nod=nod, expression=mood(t, [(14, "surprised"), (15.9, "squint")]), id="nazar", grips=(hand("point") if 15.4 < t < 16.6 else None, hand("point") if t < 15.3 else hand("claw")))
    elif COURIER_OUT.start <= t < 19.8:
        COURIER_OUT.walk(m, t, NAZAR, id="nazar", expression="neutral")
    elif NAZAR_IN.start <= t < NAZAR_IN.end:
        o, yaw = NAZAR_IN.at(t)
        strum(m, t, NAZAR_IN.walk, o, yaw)
    elif t >= NAZAR_IN.end:  # he plays beside the snowman
        o, yaw, feet = PLAYING.at(t)
        turn, nod = gaze(t, o, NAZAR, yaw, [(41, (0, 2.4, 0)), (43, (1.3, 2.8, 0)), (46, (1.3, 2.8, 0))])
        beat_ = 0.02 * sin(11 * t) * (0 if 42.3 < t < 47.6 else 1)
        strum(m, t, lambda m, t, spec, **more: pose(m, t, spec, o, yaw, feet=feet, turn=turn, nod=nod, bank=beat_, **more), o, yaw)


def strum(m, t, how, o, yaw):
    """Nazar with the guitar across his chest."""
    A = rot(yaw)
    play = 0.0 if 42.3 < t < 47.6 else 1.0
    c = o + A @ V(-0.12, 1.85, 0.52)
    R = A @ roll(0.32)
    s = 0.8
    hands = [c + R @ V(0.12, 0.1 + 0.16 * sin(11 * t) * play, 0.2) * s, c + R @ V(1.15 + 0.1 * sin(2.2 * t), 0.02, 0.12) * s]
    how(m, t, NAZAR, id="nazar", expression=mood(t, [(0, "happy"), (43.2, "neutral"), (47.6, "smile")]), hands=hands, grips=(hand("pinch"), hand("grip")))
    P.guitar(m, c, R=R, s=s)


PLANTING = Stand(DANYLO, [(DANYLO_IN.end + 0.6, DANYLO_IN.end + 1.1, V(-3.85, 0, -6.95), 0.35)], come=DANYLO_IN)


def others(m, t):
    for who, way in RUNNERS:  # everybody hurries home
        if way.start - 0.3 < t < 7.4:
            o, yaw = way.at(t)
            A = rot(yaw)
            more = {}
            if who is DANYLO:
                q = o + A @ V(0.55, 2.42, 0.1)
                more = dict(hands=[None, o + A @ V(0.62, 2.15, 0.35)], grips=(None, hand("grip")))
                P.fir(m, q - A @ V(0, 0, -1.1), R=A @ tilt(-pi / 2 - 0.12), s=2.7 / 7)
            elif who is YURKO:
                q = o + A @ V(0, 1.45, 0.72)
                more = dict(hands=[q + A @ V(-0.42, 0.1, 0), q + A @ V(0.42, 0.1, 0)])
                P.gift(m, q, yaw, s=0.75, colour="#44608a")
                m.solids.pop()
            way.walk(m, t, who, running=True, id=who.name, expression="neutral", **more)
    # The guests come.
    if DANYLO_IN.start < t < DANYLO_IN.end:
        o, yaw = DANYLO_IN.at(t)
        A = rot(yaw)
        q = o + A @ V(0.0, 0.55, 0.85)
        DANYLO_IN.walk(m, t, DANYLO, id=DANYLO.name, expression="happy", hands=[q + A @ V(-0.3, 1.0, -0.25), q + A @ V(0.3, 1.45, -0.25)], grips=(hand("grip"), hand("grip")))
        spruce(m, q, h=4.3)
    elif t >= DANYLO_IN.end:
        s = DANYLO_IN.end
        o0, yaw1 = DANYLO_IN.at(99)
        q0, q1 = o0 + rot(yaw1) @ V(0, 0.55, 0.85), o0 + rot(yaw1) @ V(0.1, 0.02, 1.0)
        q = line(t, [(s, q0), (s + 0.4, q1)])
        o, yaw, _ = PLANTING.at(t)
        turn, nod = gaze(t, o, DANYLO, yaw, [(s, q1 + V(0, 2, 0)), (s + 1.4, (1.3, 2.8, 0))])
        be(m, t, DANYLO, PLANTING, a=[(s, q0 + V(-0.3, 1.0, -0.2)), (s + 0.4, q1 + V(-0.3, 1.0, -0.2)), (s + 0.9, None)], b=[(s, q0 + V(0.3, 1.4, -0.2)), (s + 0.4, q1 + V(0.3, 1.4, -0.2)), (s + 0.9, None), (47.6, None), (48.1, o + V(0.9, 3.4, 0.3))],
           turn=turn, nod=nod, expression=mood(t, [(0, "happy"), (43.2, "neutral"), (47.6, "happy")]), id=DANYLO.name)
        spruce(m, q, lit=t > 42.9, h=4.3)
    if VIRA_IN.start < t < VIRA_IN.end:
        o, yaw = VIRA_IN.at(t)
        q = o + rot(yaw) @ V(0, 1.5, 0.72)
        VIRA_IN.walk(m, t, VIRA, id=VIRA.name, expression="happy", hands=[q + rot(yaw) @ V(-0.38, 0.1, 0), q + rot(yaw) @ V(0.38, 0.1, 0)])
        P.gift(m, q, yaw, s=0.62, colour="#5c7a6b")
        m.solids.pop()
    elif t >= VIRA_IN.end:
        s = VIRA_IN.end
        o, yaw1 = VIRA_IN.at(99)
        yaw = pi / 2
        turn, nod = gaze(t, V(-1.5, 0, 0), VIRA, yaw, [(s, (0, 2.2, 0)), (s + 0.8, (1.3, 2.8, 0)), (48, (1.3, 2.8, 0))])
        seat_down(m, t, VIRA, VIRA_IN, (-1.5, 0.0), yaw, s + 0.1, turn=turn, nod=nod, expression=mood(t, [(0, "happy"), (43.2, "neutral"), (47.6, "smile")]), id=VIRA.name)
        P.gift(m, line(t, [(s, o + rot(yaw1) @ V(0, 1.5, 0.72)), (s + 0.5, V(-2.95, 0.02, 1.7))]), 0.4, s=0.62, colour="#5c7a6b")
        if t < s + 1:
            m.solids.pop()  # a thing in the hands is not furniture


def animate(m, t):
    m.uniforms["storm"] = 0.8
    doors(m, t)
    yard_clock(Kit(m, V(0, 6.2, BACK + 2.0)), float(line(t, [(0, 57.0), (24, 58.6), (26.2, 58.75), (26.5, 59.0), (45.2, 59.35), (46.0, 60.0)])))
    table_things(m, t)
    grandpa(m, t)
    girl(m, t)
    roma(m, t)
    courier(m, t)
    others(m, t)
    for start, x, y, z, s, c in ((46.3, -4.6, 13.5, -17, 2.4, "#ff9a1f"), (46.75, 3.6, 15.5, -18, 2.7, "#e8342a"), (47.1, -1.0, 17.0, -19, 3.0, "#2f9fd8"), (47.35, 6.4, 14.0, -17, 2.4, "#ff9a1f"), (47.55, -5.8, 16.5, -18, 2.8, "#e8342a"), (47.7, 1.8, 14.5, -17, 2.4, "#4fbf6a")):
        if t > start:
            EFFECTS["firework"].draw(m, V(x, y - 3, z), t - start, s=s, up=8.0, colour=c)
    m.air.snow(m.eye, t)
    if 16.2 < t < 19.6:  # the snow that falls right into the salad
        g = np.random.default_rng(9).random((4, 46))
        u = (g[0] + 0.9 * t) % 1
        m.air.emit(SALAD + np.stack((0.85 * (g[1] - 0.5), 2.0 * (1 - u) + 0.35, 0.85 * (g[2] - 0.5)), 1), 0.03 + 0.03 * g[3], 0.95 * np.ones(46) * (1 - float(ease(19.0, 19.3, t))), 0, g[3])


# ---------- one take ----------
FLIGHT = [
    (-0.4, (-2.9, 3.5, 5.0), (0.75, 2.15, -0.8), 56),
    (1.5, (-2.6, 3.5, 5.2), (0.55, 2.05, -1.4), 56),
    (2.8, (-0.9, 3.9, 8.0), (-0.6, 2.1, -2.4), 56),
    (4.0, (0.3, 3.9, 7.6), (-0.5, 2.0, -1.9), 55),
    (5.2, (0.7, 3.8, 6.0), (0.1, 1.9, -1.6), 54),
    (6.2, (0.0, 4.4, 3.6), (-1.6, 4.6, -6.2), 52),
    (7.1, (-1.4, 5.5, 0.0), (-3.0, 6.75, -8.9), 48),
    (8.4, (-1.7, 5.5, -1.1), (-3.0, 6.85, -8.9), 46),
    (9.9, (-2.1, 3.5, -0.8), (1.0, 2.35, -4.7), 52),
    (11.65, (-1.8, 3.1, -1.2), (0.95, 2.25, -4.7), 50),
    (13.35, (0.8, 3.2, 4.0), (-1.4, 2.3, -2.6), 52),
    (14.9, (1.2, 3.2, 5.2), (-1.35, 2.3, -2.0), 52),
    (16.2, (1.1, 3.1, 5.0), (-1.2, 2.25, -2.2), 51),
    (17.7, (-1.3, 3.05, 3.0), (0.9, 2.2, -0.5), 53),
    (19.5, (-1.5, 3.05, 2.9), (0.95, 2.5, -0.5), 56),
    (21.0, (-1.9, 2.7, -1.4), (-0.85, 2.1, -5.8), 47),
    (22.4, (-1.75, 2.65, -1.8), (-0.85, 2.1, -5.8), 45),
    (23.6, (-0.8, 2.9, 2.2), (1.25, 2.7, 0.05), 46),
    (25.3, (-0.45, 2.85, 2.15), (1.28, 2.7, 0.05), 44),
    (26.4, (-0.5, 4.7, 1.2), (0.0, 6.1, -8.0), 42),
    (27.0, (-0.2, 5.0, 3.2), (0.0, 4.4, -7.0), 46),
    (28.5, (0.6, 5.2, 8.2), (0.2, 1.5, -1.2), 54),
    (30.2, (-1.7, 3.1, 3.2), (0.95, 2.3, 0.25), 48),
    (32.2, (-1.5, 2.85, 3.0), (0.85, 2.2, 0.45), 46),
    (33.6, (-2.4, 3.05, 3.8), (1.0, 2.0, 1.05), 51),
    (35.1, (-2.25, 3.0, 3.5), (1.0, 1.88, 1.1), 48),
    (36.0, (-2.0, 2.95, 3.6), (1.1, 2.1, 0.85), 49),
    (37.5, (-0.1, 3.7, 6.6), (0.1, 5.1, -5.0), 57),
    (38.5, (0.3, 4.6, 8.4), (0.0, 6.1, -9.0), 62),
    (39.8, (-0.3, 4.5, 7.7), (-0.8, 2.9, -4.5), 58),
    (41.6, (-0.6, 4.3, 7.2), (-0.6, 2.45, -3.6), 57),
    (42.8, (-2.0, 3.05, 4.4), (1.1, 2.2, 1.2), 50),
    (45.0, (-1.85, 2.95, 4.0), (1.15, 2.3, 1.0), 48),
    (46.2, (-1.2, 2.95, 3.4), (1.25, 2.6, 0.3), 46),
    (47.3, (0.2, 5.2, 8.6), (0.2, 4.0, -3.0), 54),
    (48.7, (0.5, 8.0, 15.4), (0.1, 7.3, 3.4), 58),
]


def one_take():
    t = np.array([f[0] for f in FLIGHT])
    path = PchipInterpolator(t, np.array([[*e, *a, v] for _, e, a, v in FLIGHT]))
    keys = []
    for q in np.arange(-0.4, 48.75, 0.1):
        p = path(min(q, t[-1]))
        keys.append((float(q), tuple(p[:3]), tuple(p[3:6]), float(p[6])))
    return keys


shots = [Shot("dvir", 0, one_take(), light="moonlit", shadow=((0, 0, 0), 16), sd=0.28, rush=())]
scene = Scene(length=48.65, shots=shots, world=world, animate=animate, cast=CAST, music=0)
