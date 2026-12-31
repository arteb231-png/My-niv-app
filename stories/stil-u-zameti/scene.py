"""Стіл у заметі: дід накриває новорічний стіл надворі. Усі герої й дворик намальовані для цієї історії."""

import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places
from engine import props as P
from engine.camera import Shot
from engine.characters import load, pose
from engine.core import V, roll, rot, tilt
from engine.kit import BRICK, CLOTH, GLASS, GLOW, PLANKS, PLASTER, SHINY, TILES, Kit, shade
from engine.props import CREAM, DARKWOOD, GOLD, INK, IRON, WOOD
from engine.scene import Scene

HERE = Path(__file__).parent
OSTAP, SOLIA, ROMA, NAZAR, VIRA, DANYLO = (load(HERE / "cast" / f"{n}.json") for n in "ostap solia roma nazar vira danylo".split())
CAST = (OSTAP, SOLIA, ROMA, NAZAR, VIRA, DANYLO)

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
                if (seed, f, i) in STORY:
                    STORY_DOORS.append((p.o, p.R, DOORS[j % 6]))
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
    k.solid(0, -0.6, w, 1.2, TOP, name="house")


STORY = {(0, 0, 1), (0, 1, 2), (0, 2, 5), (3, 0, 2), (3, 1, 3), (5, 0, 3), (5, 1, 2)}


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
    k.solid(0, 0, LONG, DEEP, HIGH, name="table")


def setting(k, seed=0):
    """A plate on a plate, a folded napkin, a fork, a knife and a glass."""
    rim = ("#44608a", "#a8433a", "#5c7a6b")[seed % 3]
    for r, y in ((0.36, 0.0), (0.26, 0.05)):
        k.turn(0, y, 0, [0.001, r * 0.6, r, r * 0.97, r * 0.6, 0.001], [0, 0, 0.06, 0.07, 0.025, 0.025], "#fbf7ee", SHINY, n=25)
        k.turn(0, y + 0.064, 0, [r * 0.99, r * 0.93], [0, 0], rim, SHINY, n=25)
    k.turn(0, 0.08, 0, [0.13, 0.09, 0.001], [0, 0.13, 0.27], "#c98a2b", CLOTH, n=6)
    for s, w in ((-1, 0.035), (1, 0.045)):
        k.box(0.45 * s, 0.015, 0, 0.022, 0.014, 0.34, "#c9ccd6", SHINY)
        k.box(0.45 * s, 0.018, -0.2, w, 0.014, 0.13, "#c9ccd6", SHINY)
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
        P.chair(m, q.at(x, 0, z), a + ALONG, colour=(WOOD, DARKWOOD, "#7d5a48")[i % 3], seat=(None, "#a8433a", "#44608a", "#c98a2b")[i % 4])
        if 0 < i:
            q.soft(x, 1.0, z, 0.75, 0.13, 0.75, SNOW, CLOTH, e=0.6)
        px, pz = (x + 1.15 * np.sign(-x), 0) if i in (0, 11) else (x, 0.55 * np.sign(z))
        setting(q.sub(px, HIGH + 0.02, pz, a + pi), i)
    snow_guest(q.sub(SEATS[0][0], 0, 0, pi / 2))
    salad(q.sub(-0.8, HIGH + 0.03, 0))
    P.candle(m, q.at(0.9, HIGH + 0.03, 0))


# ---------- what moves ----------
def animate(m, t):
    for o, R, colour in STORY_DOORS:
        old_door(Kit(m, o, R=R), colour, open=float(np.clip(t - 2, 0, 1)))
    yard_clock(Kit(m, V(0, 6.2, BACK + 2.0)), 59)
    if t < 1:  # the cast sheet, in front of the table
        for i, who in enumerate((NAZAR, ROMA, DANYLO, SOLIA, OSTAP, VIRA)):
            row = i // 3
            pose(m, t, who, V((1.75 if row else 2.0) * (i % 3 - 1) - 0.85 * (1 - row), 0.0, 6.2 + 2.8 * row), yaw=0.12 * (1 - i % 3) + 0.1,
                 expression="happy" if who in (SOLIA, ROMA) else "neutral", id=who.name)
    else:
        pose(m, t, OSTAP, V(1.7, 0, -2.2), yaw=-0.5, turn=-0.3, expression={"happy": 0.4}, id="ostap")
    m.air.snow(m.eye, t)


def fixed(name, a, eye, aim, fov):
    return Shot(name, a, [(a, eye, aim, fov), (a + 1, eye, aim, fov)], light="moonlit", shadow=((0, 0, 0), 16), sd=0.1)


shots = [
    fixed("cast", 0, (0, 7.4, 21.5), (-0.1, 1.7, 7.4), 40),
    fixed("yard", 1, (2.6, 4.2, 11.5), (0, 2.9, -3), 56),
    fixed("above", 2, (0, 21, 17), (0, 1, -1.5), 50),
    fixed("table", 3, (-1.5, 3.5, 2.4), (0.75, 2.05, -3.4), 52),
]
scene = Scene(length=4, shots=shots, world=world, animate=animate, cast=CAST, music=0, max_cuts=3)
