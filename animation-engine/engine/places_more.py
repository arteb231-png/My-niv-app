"""More ready sets: outdoors, rooms and the Moon. Use them as places.NAME, like the rest."""

from math import cos, pi, sin

import numpy as np

from . import props as P
from .core import V, roll, rot, tilt
from .kit import BRICK, CEILING, CLOTH, GLASS, GLOW, PLANKS, PLASTER, SHINY, SPACE, TILES, WATER, WOODEN, ink, shade
from .places import _board, _bulbs, _curb, _land, _manhole, _paper, _path_edge, _planter, _pots, _slippers, _socket, _tree, _window, _wire, _woods, _yaw, boat, building, ground, lawn, litter, place, radiator, room, WALLS
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD

STEEL, GREY, WHITE, STONE = "#c9ccd6", "#8f939f", "#f7f8fb", "#a9a49e"
WALK = dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2))


def _snowy(season):
    return "snow" if season == "winter" else None


def _tiles(k, x0, x1, y0, y1, z, size=0.42, colours=("#dcefef", "#cfe6e6", "#e6f5f5"), band=None, line=None):
    """A wall of glazed tiles that faces +Z; line is the row (from the bottom) in the colour `band`."""
    nx, ny = max(1, round((x1 - x0) / size)), max(1, round((y1 - y0) / size))
    a, b = (x1 - x0) / nx, (y1 - y0) / ny
    for j in range(ny):
        for i in range(nx):
            c = band if band and j == (ny - 1 if line is None else line) else colours[(i * 5 + j * 3) % len(colours)]
            k.box(x0 + a * (i + 0.5), y0 + b * (j + 0.5), z, a - 0.025, b - 0.025, 0.04, c, SHINY)


def _frame(k, x, y, z, w, h, seed=0, frame=GOLD):
    """An oil painting in a carved frame."""
    r = np.random.default_rng(seed)
    k.box(x, y, z, w, h, 0.05, ("#9cc7dd", "#e8c9a0", "#c9b8d8", "#a8d0b8")[seed % 4])
    for s in (-1, 1):
        k.box(x + s * (w / 2 + 0.06), y, z + 0.03, 0.16, h + 0.28, 0.12, frame, SHINY)
        k.box(x, y + s * (h / 2 + 0.06), z + 0.03, w + 0.28, 0.16, 0.12, frame, SHINY)
        k.box(x + s * (w / 2 - 0.03), y, z + 0.035, 0.04, h, 0.04, shade(frame, -0.3))
        for t in (-1, 1):
            k.ball(x + s * (w / 2 + 0.07), y + t * (h / 2 + 0.07), z + 0.08, (0.12, 0.12, 0.06), frame, SHINY, n=13, rows=9)
    z += 0.03
    kind = seed % 4
    if kind == 0:  # sea and a sail
        k.box(x, y - 0.28 * h, z, w, 0.44 * h, 0.012, "#2f7fa8")
        k.sheet([[(x, y + 0.3 * h, z + 0.012)] * 2, [(x - 0.02, y - 0.1 * h, z + 0.012), (x + 0.26 * w, y - 0.1 * h, z + 0.012)]], WHITE)
        k.box(x + 0.04, y - 0.14 * h, z + 0.012, 0.36 * w, 0.06 * h, 0.012, "#7a4a2c")
        for i in range(5):
            k.box(x + r.uniform(-0.4, 0.4) * w, y - r.uniform(0.2, 0.45) * h, z + 0.01, 0.16 * w, 0.02, 0.01, "#8fd0f0")
    elif kind == 1:  # a face
        k.ball(x, y - 0.42 * h, z, (0.34 * w, 0.24 * h, 0.02), "#7a3a4a", n=25, rows=13)
        k.ball(x, y + 0.02 * h, z + 0.01, (0.19 * w, 0.23 * h, 0.03), "#f0c49a", n=25, rows=15)
        k.ball(x, y + 0.2 * h, z + 0.012, (0.22 * w, 0.12 * h, 0.03), "#4a2c22", n=25, rows=13)
        for s in (-1, 1):
            k.ball(x + 0.075 * w * s, y + 0.04 * h, z + 0.04, (0.025, 0.03, 0.01), INK, n=9, rows=6)
        k.path([(x - 0.06 * w, y - 0.09 * h, z + 0.04), (x, y - 0.11 * h, z + 0.04), (x + 0.07 * w, y - 0.07 * h, z + 0.04)], 0.012, RED, n=5, bend=True)
    elif kind == 2:  # hills with a sun
        k.ball(x + 0.22 * w, y + 0.24 * h, z, (0.1 * w, 0.1 * w, 0.015), GOLD, n=21, rows=11)
        for i, c in enumerate(("#8a7ab8", "#5a9a7a", "#3f7a4a")):
            u = np.linspace(-0.5, 0.5, 21)
            top = y - 0.02 * h - 0.12 * h * i + 0.09 * h * np.sin(7 * u + 2 * i)
            k.sheet([np.c_[x + w * u, top, 0 * u + z + 0.006 * (i + 1)], np.c_[x + w * u, 0 * u + y - h / 2, 0 * u + z + 0.006 * (i + 1)]], c)
    else:  # fruit on a table
        k.box(x, y - 0.33 * h, z, w, 0.34 * h, 0.012, "#a9653a")
        k.ball(x, y - 0.18 * h, z + 0.01, (0.3 * w, 0.08 * h, 0.03), CREAM, n=21, rows=11)
        for i in range(5):
            k.ball(x + (-0.18 + 0.09 * i) * w, y - (0.06 + 0.03 * (i % 2)) * h, z + 0.03, (0.07 * w, 0.075 * w, 0.03), (RED, GOLD, GREEN, "#8d63c9", "#f0912a")[i], n=15, rows=9)


def _strip_light(k, x, y, z, w=2.2, d=0.3):
    k.box(x, y + 0.06, z, w, 0.1, d, STEEL)
    k.box(x, y, z, w - 0.12, 0.05, d - 0.1, "#fff4cf", GLOW)
    for s in (-1, 1):
        k.rod((x + 0.4 * w * s, y + 0.1, z), (x + 0.4 * w * s, y + 0.7, z), 0.014, INK, n=5)


# ---------- outdoor ----------
@place((3.6, 3.6, 12.5), (0, 2.9, -8), 54)
def embankment(k, season="summer"):
    """A river walk: a stone balustrade, the river with boats, a bridge and the old town on the far bank."""
    snow = _snowy(season)
    ground(k.m, snow or "paving", 130, 34, k.at(0, 0, 12.4))
    ground(k.m, snow or "cobble", 130, 3.4, k.at(0, 0.015, -2.9))
    n = 40
    x, z = np.meshgrid(np.linspace(-200, 200, n), np.linspace(-46, -4.9, n))
    k.m.add(np.stack((x + k.o[0], 0 * x - 2.2 + k.o[1], z + k.o[2]), 2), WATER, ink("#2f8fb9"), n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)
    k.box(0, -1.4, -4.95, 130, 2.8, 0.4, STONE, BRICK)
    k.box(0, 0.12, -4.6, 60, 0.24, 0.6, "#c8c2ba")
    k.box(0, 1.42, -4.6, 60, 0.18, 0.62, "#d8d2c8")
    for i in range(121):
        x = -30 + 0.5 * i
        if i % 10 == 0:
            k.box(x, 0.85, -4.6, 0.62, 1.35, 0.7, "#c8c2ba")
            k.box(x, 1.58, -4.6, 0.78, 0.16, 0.86, "#e0dace")
            if i % 20 == 10:
                k.ball(x, 1.95, -4.6, 0.32, "#d8d2c8")
        elif abs(x) < 17:
            k.turn(x, 0.24, -4.6, [0.13, 0.14, 0.08, 0.16, 0.1, 0.13], [0, 0.08, 0.25, 0.55, 0.95, 1.1], "#e0dace", n=11, round=True)
        else:
            k.can(x, 0.24, -4.6, 0.12, 1.1, "#e0dace", n=8)
    k.solid(0, -4.6, 60, 0.7, 1.6, name="balustrade")
    for x in (-10, -2.5, 5, 12.5):
        P.street_lamp(k.m, k.at(x - 0.0, 0, -3.6), pi / 2, h=5.4, colour="#2f4a4a")
    P.bench(k.m, k.at(-6.3, 0, -3.0))
    P.bench(k.m, k.at(8.6, 0, -3.0), colour="#8a5a3a")
    P.bin(k.m, k.at(-8.6, 0, -3.1))
    P.telescope(k.m, k.at(1.6, 0, -3.3), pi / 2 + 0.2, up=0.15)
    P.kiosk(k.m, k.at(-13.8, 0, -2.9), text="МОРОЗИВО", colour=TEAL)
    P.bucket(k.m, k.at(11.0, 0, -3.4), fill=None)
    P.pointer(k.m, k.at(14.2, 0, -3.2), text="ПРИЧАЛ", other="МІСТ")
    for i, (x, z, c) in enumerate(((-7, -12, RED), (9, -16, TEAL), (-16, -22, GOLD))):
        boat(k.sub(x, -2.3, z, 0.25 * (-1) ** i, 1.5), c, sail=i > 0)
    g = k.sub(15, -2.3, -11.5, 0.1)  # a river bus
    g.soft(0, 0.5, 0, 9, 1.5, 2.6, WHITE, SHINY, e=0.35, n=33, rows=13)
    g.box(0, 0.75, 1.31, 7.4, 0.25, 0.04, BLUE)
    g.soft(-0.4, 1.9, 0, 6.0, 1.4, 2.1, WHITE, SHINY, e=0.2)
    for i in range(7):
        g.box(-2.8 + 0.8 * i, 1.95, 1.06, 0.58, 0.7, 0.05, "#31486b", GLASS)
        g.ball(-3.2 + 1.0 * i, 0.35, 1.32, (0.24, 0.24, 0.08), IRON, n=15, rows=9)
    g.box(-0.4, 2.68, 0, 6.3, 0.12, 2.4, BLUE)
    g.can(1.2, 2.7, 0, 0.35, 0.9, RED)
    g.can(1.2, 3.2, 0, 0.36, 0.2, CREAM)
    # The far bank: a wall, houses, trees, a church, and a bridge on arches.
    k.box(0, -0.7, -46.5, 170, 3.4, 1.0, "#b9b2aa", BRICK)
    ground(k.m, snow or "grass", 220, 60, k.at(0, 0.8, -76))
    for i in range(9):
        building(k.m, k.at(-44 + 11 * i, 0.8, -52 - 2 * (i % 2)), w=9.6, floors=3 + i % 3, colour=WALLS[(i * 5) % 6], d=7, fine=False, roof=("#a9543f", "#8f4a3a", "#6f7f86")[i % 3])
    for i in range(10):
        _tree(k, -48 + 10.6 * i, 0.8, -48.2, season, i, "tree", 5 + i % 3, thick=0.5)
    for x, h in ((-9, 17), (-3.2, 21), (2.6, 17)):
        k.box(x, h / 2 + 0.8, -63, 5.0, h, 6, WHITE)
        k.turn(x, h + 0.8, -63, [1.7, 1.7, 2.1, 2.5, 1.9, 0.7, 0.12, 0.001], [0, 1.8, 2.0, 3.2, 4.6, 5.6, 6.4, 7.6], "#3f9a7a" if h < 20 else GOLD, SHINY, n=29)
        for j in range(3):
            k.box(x, 6 + 4 * j, -59.95, 0.9, 2.2, 0.1, "#31486b", GLASS)
    b = k.sub(-30, 0, 0)
    for i in range(6):
        z = -8.5 - 7.6 * i
        b.box(0, -1.0, z, 4.6, 3.4, 1.5, STONE, BRICK)
        if i < 5:
            a = np.linspace(0, pi, 13)
            for s in (-1, 1):
                b.path([(2.35 * s, 0.4 + 1.9 * sin(q), z - 3.8 + 3.0 * cos(q)) for q in a], 0.3, "#c8c2ba", BRICK)
    b.box(0, 2.7, -27, 5.2, 0.7, 45, "#c8c2ba")
    for s in (-1, 1):
        b.box(2.5 * s, 3.5, -27, 0.2, 0.16, 45, IRON)
        for i in range(45):
            b.box(2.5 * s, 3.2, -5 - i, 0.08, 0.9, 0.08, IRON)
    P.car(k.m, k.at(-29.6, 3.05, -20), 0, 0.8, colour=GOLD)
    for i in range(7):
        P.cloud(k.m, k.at(-80 + 27 * i, 26 + 5 * sin(2 * i), -140), s=4.2)
    for i, (x, y, z) in enumerate(((-2.0, 1.51, -4.6), (3.4, 1.51, -4.6), (4.1, 1.51, -4.65), (7.5, 0, -3.9))):
        P.bird(k.m, k.at(x, y, z), 1.1 * i, s=1.2, colour="#eef0f4")
    _planter(k, -4.0, -3.9, season=season)
    _planter(k, 3.4, -3.7, w=1.5, season=season, seed=2)
    _curb(k.sub(0, 0.02, 0), 6.2, 40, 0.14)
    for x in (-3.5, 7):
        _manhole(k, x, 3.4, 0.01)
    if season != "winter":
        litter(k, season, 7, 120, z=(-4, 9), stones=20)
    else:
        for i in range(12):
            k.soft(-15 + 5 * i * 0.55, 0.1, -4.05, 2.4, 0.4, 0.8, "#f6f8ff", e=0.8)
    return dict(WALK, seat_bench=(-6.3, 0.95, -2.95, 0), seat_bench2=(8.6, 0.95, -2.95, 0), view=(-0.8, 0, -3.2, pi), telescope=(0.2, 0, -2.9, 1.9))


@place((4, 4.0, 14), (0.4, 4.2, -9), 58)
def funfair(k, season="summer"):
    """An amusement park: a big wheel, a merry-go-round, a ticket booth, sweets, strings of lamps."""
    snow = _snowy(season)
    height = _land(k, "grass", season)
    ground(k.m, snow or "paving", 60, 15, k.at(0, 0.02, -1.5))
    _woods(k, height, season, 50, 9, 27, 60)
    P.ferris_wheel(k.m, k.at(-6.5, 0, -14))
    P.carousel(k.m, k.at(7.8, 0, -8.4))
    P.ticket_booth(k.m, k.at(0.2, 0, -5.6))
    P.air_balloon(k.m, k.at(20, 9, -34))
    P.air_balloon(k.m, k.at(-27, 14, -46), colours=(TEAL, GOLD, CREAM))
    g = k.sub(-10.2, 0, -4.8)  # a cart with popcorn
    for x in (-0.75, 0.75):
        P._wheel(g.sub(x, 0, 0.62, pi / 2), 0, 0.42, 0, 0.42, 0.12, GOLD)
        P._wheel(g.sub(x, 0, -0.62, pi / 2), 0, 0.42, 0, 0.42, 0.12, GOLD)
        for z in (-0.5, 0.5):
            g.rod((1.15 * x, 1.7, z), (1.15 * x, 3.1, z), 0.04, GOLD, SHINY)
    g.box(0, 1.15, 0, 2.0, 1.05, 1.15, RED, SHINY)
    g.box(0, 1.15, 0.59, 1.7, 0.75, 0.03, shade(RED, -0.2))
    g.label(0, 1.15, 0.61, 1.6, 0.5, "ПОПКОРН", shade(RED, -0.2))
    g.box(0, 1.72, 0, 2.15, 0.1, 1.3, GOLD, SHINY)
    r = np.random.default_rng(4)
    for i in range(150):
        x, z = r.uniform(-0.8, 0.8), r.uniform(-0.45, 0.45)
        g.ball(x, 1.85 + 0.4 * (1 - (x / 0.9) ** 2) * (1 - (z / 0.6) ** 2) * r.uniform(0.6, 1), z, 0.095, ("#fff6dc", "#ffe9a8", "#fffdf5")[i % 3], n=9, rows=6)
    g.solid(0, 0, 2.1, 1.4, 2, name="popcorn cart")
    P.awning_strip(g, 0, 3.5, -0.75, 2.3, 1.6, (RED, CREAM), 9, 0.35)
    P.stall(k.m, k.at(-4.6, 0, -5.4), text="ПРИЗИ", goods=("apple", "orange", "lemon"), colours=(TEAL, CREAM), price="ПОЦІЛЬ!")
    for i, (x, z, c) in enumerate(((3.0, -4.6, RED), (3.4, -4.9, GOLD), (2.7, -5.0, BLUE), (3.1, -5.2, "#8d63c9"))):
        P.balloon(k.m, k.at(x, 0.9 + 0.35 * (i % 2), z), colour=c, length=1.4)
    P.sack(k.m, k.at(3.05, 0, -4.95), s=0.6)
    P.bench(k.m, k.at(13.0, 0, -4.0))
    P.bin(k.m, k.at(4.4, 0, -4.4), colour=RED)
    _board(k, -7.7, -3.4, "АТРАКЦІОНИ", "2 = 1", 0.25)
    for x in (-13.5, -2.3, 2.9, 12):
        z = -3.2 if abs(x) > 10 else -6.6
        k.can(x, 0, z, 0.09, 6.6, "#f7f8fb", SHINY)
        k.turn(x, 0, z, [0.3, 0.3, 0.1], [0, 0.25, 0.4], RED, n=17)
        k.ball(x, 6.7, z, 0.18, GOLD, SHINY)
        for j in range(8):
            k.turn(x, 0.8 + 0.7 * j, z, [0.092, 0.1, 0.092], [0, 0.17, 0.34], RED, SHINY, n=13)
        k.solid(x, z, 0.4, 0.4, 6, name="lamp post")
    for a, b in (((-13.5, 6.5, -3.2), (-2.3, 6.5, -6.6)), ((-2.3, 6.5, -6.6), (2.9, 6.5, -6.6)), ((2.9, 6.5, -6.6), (12, 6.5, -3.2))):
        _bulbs(k, a, b, 0.7, 20)
        for i in range(16):  # bunting under the lamps
            u = (i + 0.5) / 16
            p = V(*a) * (1 - u) + V(*b) * u - V(0, 0.5 + 2.8 * u * (1 - u), 0)
            k.sheet([[p + V(-0.22, 0, 0), p + V(0.22, 0, 0)], [p + V(0, -0.5, 0.03)] * 2], (RED, GOLD, TEAL, BLUE, "#8d63c9")[i % 5])
    # A striped tent at the back.
    t = k.sub(17, 0, -17)
    for i in range(20):
        a0, a1 = 2 * pi * i / 20, 2 * pi * (i + 1) / 20
        c = (RED, CREAM)[i % 2]
        for s0, y0, s1, y1 in ((0.001, 9.5, 2.5, 6.6), (2.5, 6.6, 6.2, 4.4), (6.2, 4.4, 6.0, 0)):
            t.sheet([[(s * cos(a), y, s * sin(a)) for a in np.linspace(a0, a1, 4)] for s, y in ((s0, y0), (s1, y1))], c)
        t.ball(6.25 * cos(a0), 4.4, 6.25 * sin(a0), 0.14, GOLD, SHINY, n=11, rows=8)
    P.flag(t.m, t.at(0, 9.3, 0), s=0.8, colours=(RED, GOLD))
    for x in (-9.5, 9.5):
        P.hedge(k.m, k.at(x, 0, 7.2), w=8, h=0.8, colour="#eef3ff" if snow else "#4c8f45")
    _curb(k.sub(0, 0.02, 0), 5.9, 44, 0.16)
    if season != "winter":
        lawn(k, [(0, -1.5, 60, 15)], 2600, x=26, z=(-18, 12), seed=4)
        r = np.random.default_rng(3)
        for i in range(140):  # confetti
            k.box(r.uniform(-14, 14), 0.035, r.uniform(-4, 5.5), 0.09, 0.012, 0.06, (RED, GOLD, TEAL, BLUE, "#f4b6c8", "#8d63c9")[i % 6], R=rot(r.uniform(0, 3)))
        litter(k, season, 3, 160, stones=24)
    for i in range(6):
        P.cloud(k.m, k.at(-70 + 28 * i, 30 + 5 * sin(2 * i), -130), s=4.0)
    return dict(WALK, tickets=(0.2, 0, -3.4, pi), popcorn=(-10.2, 0, -3.2, pi), carousel=(7.8, 0, -4.3, pi), seat_bench=(13.0, 0.95, -3.95, 0))


@place((3.6, 3.8, 13), (0.3, 3.2, -6), 56)
def building_site(k, season="summer"):
    """A house that is half built: scaffolding, a crane, a digger, bricks, sand, barriers."""
    snow = _snowy(season)
    height = _land(k, "grass", season)
    ground(k.m, snow or "dirt", 60, 26, k.at(0, 0.02, -5))
    _woods(k, height, season, 40, 6, 44, 66)
    for i, x in enumerate((-32, 32)):
        building(k.m, k.at(x, 0, -26), w=14, floors=5, colour=WALLS[i], d=8, fine=False)
    h = k.sub(-1.0, 0, -11)
    r = np.random.default_rng(2)
    for f in range(3):  # concrete frame with brick walls that get lower
        y = 3.4 * f
        h.box(0, y + 0.1, 0, 13.4, 0.3, 6.6, "#b5b0aa")
        for x in (-6.2, -2.1, 2.1, 6.2):
            for z in (-2.9, 2.9):
                if f < 2 or x < 1:
                    h.box(x, y + 1.8, z, 0.42, 3.2, 0.42, "#c4bfb8")
                else:
                    for a in (-0.12, 0.12):
                        for b in (-0.12, 0.12):
                            h.rod((x + a, y, z + b), (x + a, y + 1.2 + 0.2 * r.uniform(), z + b), 0.025, "#8a5a3a", n=6)
    h.box(-3.2, 10.3, 0, 7.0, 0.3, 6.6, "#b5b0aa")
    for f, (tops) in enumerate(((14, 14, 14), (14, 9, 4), (5, 0, 0))):  # laid brick by brick
        for b, n in enumerate(tops):
            x0 = -4.15 + 4.15 * b
            for j in range(n):
                for i in range(7):
                    x = x0 - 1.62 + 0.54 * i + 0.13 * (-1) ** j
                    if (f, b) in ((0, 0), (1, 0)) and abs(x - x0) < 0.8 and 3 < j < 11:
                        continue
                    if (f, b) == (0, 2) and abs(x - x0) < 0.85 and j < 10:
                        continue
                    h.box(x, 3.4 * f + 0.36 + 0.215 * j, 2.95, 0.51, 0.19, 0.3, shade("#b5533a", r.uniform(-0.16, 0.14)))
    for f in (0, 1):
        h.box(0, 3.4 * f + 1.8, -1.5, 13, 3.1, 0.1, "#6d6a70")
    for f in range(3):  # scaffolding
        y = 3.4 * f
        for x in np.linspace(-6.6, 2.4, 5):
            for z in (3.6, 4.7):
                h.rod((x, y, z), (x, y + 3.4, z), 0.055, STEEL, SHINY, 9)
                h.can(x, y + 3.3, z, 0.085, 0.12, IRON, n=9)
            h.rod((x, y + 3.2, 3.6), (x, y + 3.2, 4.7), 0.045, STEEL, SHINY, 8)
        for z in (3.6, 4.7):
            for q in (1.0, 3.2):
                h.rod((-6.8, y + q, z), (2.6, y + q, z), 0.045, STEEL, SHINY, 8)
        if f:
            for i in range(4):
                h.box(-2.1, y - 0.1, 3.75 + 0.27 * i, 9.2, 0.07, 0.25, shade(WOOD, 0.07 * (-1) ** i), PLANKS)
        h.rod((-6.6, y, 4.72), (-4.35, y + 3.3, 4.72), 0.04, GOLD, n=8)
        h.rod((0.15, y + 3.3, 4.72), (2.4, y, 4.72), 0.04, GOLD, n=8)
    for x in np.linspace(-6.6, 2.4, 5):
        h.box(x, 0.05, 4.15, 0.3, 0.1, 1.5, WOOD)
    h.solid(0, 0.8, 13.4, 8.0, 10, name="new house")
    c = k.sub(13.5, 0, -17)  # a tower crane
    for i in range(16):
        y = 1.15 * i
        for a in range(4):
            q = c.sub(0, y, 0, a * pi / 2)
            q.box(0.6, 0.575, 0.6, 0.13, 1.15, 0.13, GOLD)
            q.box(0, 0, 0.6, 1.2, 0.09, 0.09, GOLD)
            q.rod((-0.6, 0, 0.6), (0.6, 1.15, 0.6), 0.045, GOLD, n=6)
    for i in range(22):  # the arm to the left
        x = 4.0 - 1.05 * i
        for z in (-0.4, 0.4):
            c.rod((x, 18.6, z), (x - 0.52, 19.5, 0), 0.04, GOLD, n=6)
            c.rod((x - 1.05, 18.6, z), (x - 0.52, 19.5, 0), 0.04, GOLD, n=6)
        c.rod((x, 18.6, -0.4), (x, 18.6, 0.4), 0.035, GOLD, n=6)
    for y, z in ((18.6, -0.4), (18.6, 0.4), (19.5, 0)):
        c.rod((4.0, y, z), (-19.05, y, z), 0.065, GOLD)
    c.box(3.6, 17.9, 0, 1.6, 1.5, 1.2, "#8a8580")
    c.box(-1.0, 17.7, 0.5, 1.2, 1.4, 1.1, WHITE)
    c.box(-1.0, 17.8, 1.07, 0.9, 0.8, 0.05, "#31486b", GLASS)
    c.rod((0, 18.5, 0), (0, 21.6, 0), 0.12, GOLD)
    for x in (3.8, -13):
        c.rod((0, 21.5, 0), (x, 19.5, 0), 0.03, INK, n=5)
    c.rod((-10.5, 18.6, 0), (-10.5, 12.6, 0), 0.03, INK, n=5)
    c.turn(-10.5, 12.3, 0, [0.16, 0.2, 0.12], [0, 0.2, 0.45], RED, n=13)
    for x in (-1.2, 1.2):
        c.rod((-10.5, 12.3, 0), (-10.5 + x, 11.4, 0), 0.02, INK, n=5)
    P.bricks(c.m, c.at(-10.5, 10.5, 0), s=1.3, rows=3)
    P.excavator(k.m, k.at(11.0, 0, -7.2), pi - 0.5)
    P.concrete_mixer(k.m, k.at(4.6, 0, -4.4), 0.2)
    P.bricks(k.m, k.at(-8.9, 0, -3.6))
    P.bricks(k.m, k.at(-11.6, 0, -3.9), rows=6, colour="#c98a5a")
    P.wheelbarrow(k.m, k.at(1.0, 0, -4.0), 0.3)
    k.ball(8.0, -0.2, -3.9, (1.5, 1.15, 1.0), "#e3c07a", CLOTH)
    k.solid(8.0, -3.9, 2.6, 1.7, 1.0, name="sand")
    P.shovel(k.m, k.at(8.3, 1.95, -3.9), 0.3)
    for x in (-12.6, -5.2, 12.8):
        P.road_barrier(k.m, k.at(x, 0, -2.2 if x != -5.2 else -4.4), text="УВАГА" if x == -5.2 else None)
    for x, z in ((-7.0, -2.4), (6.6, -2.7), (10.4, -2.5)):
        P.cone(k.m, k.at(x, 0, z), s=0.8)
    P.toolbox(k.m, k.at(-2.9, 0, -4.4), 0.2)
    P.barrel(k.m, k.at(-13.6, 0, -4.6), colour=BLUE)
    for i in range(3):
        P.sack(k.m, k.at(12.6 + 0.9 * (i % 2), 0.0 if i < 2 else 0.95, -4.4), 0.2 * i, 0.8, colour="#d9d4cc", text="ЦЕМЕНТ")
    for x in np.arange(-22, 23, 3.0):  # a fence behind
        k.box(x, 1.0, -20, 2.9, 2.0, 0.1, (TEAL, shade(TEAL, 0.12))[int(x) % 2])
        k.box(x + 1.5, 1.05, -19.95, 0.12, 2.2, 0.14, IRON)
    if season != "winter":
        lawn(k, [(0, -5, 60, 26.5)], 1600, x=26, z=(-24, 12), seed=1)
    for i in range(110):  # clods, pebbles, chips of brick
        x, z, q = r.uniform(-15, 15), r.uniform(-5, 7), r.uniform(0.04, 0.12)
        k.soft(x, 0.35 * q, z, 2 * q, 1.2 * q, 1.6 * q, shade(("#8a6040", "#a8a19c", "#b5533a")[i % 3], r.uniform(-0.2, 0.2)), R=rot(r.uniform(0, 3)), e=0.6, n=9, rows=6)
    for s in (0.0, 1.7):  # tyre tracks
        for i in range(60):
            k.box(-15 + 0.5 * i, 0.028, 3.2 + s + 0.12 * sin(0.2 * i), 0.26, 0.02, 0.4, "#7a5a40" if not snow else "#dde6f5")
    return dict(WALK, mixer=(3.0, 0, -3.0, 0.9), sand=(6.2, 0, -3.0, 1.4), digger=(9.5, 0, -3.8, -0.9))


@place((4, 3.6, 13), (0, 2.8, -6), 56)
def gas_station(k, season="summer", name="ЗАПРАВКА"):
    """Two pumps under a roof, a shop behind them, a price board, the road in front."""
    snow = _snowy(season)
    height = _land(k, "grass", season)
    ground(k.m, snow or "asphalt", 90, 26, k.at(0, 0.02, -2))
    ground(k.m, snow or "paving", 20, 5.4, k.at(0, 0.035, -11.6))
    _woods(k, height, season, 55, 14, 26, 60)
    k.box(0, 6.05, -5.4, 17, 0.9, 6.4, WHITE)
    for z in (-2.18, -8.62):
        k.box(0, 6.05, z, 17.1, 0.5, 0.08, RED)
        k.box(0, 6.4, z, 17.1, 0.1, 0.1, GOLD, SHINY)
    k.label(0, 6.05, -2.12, 6.0, 0.46, name, RED)
    for x in (-5.6, 5.6):
        k.box(x, 0.1, -5.4, 3.0, 0.2, 1.7, "#c8c2ba")
        for s in (-1, 1):
            for i in range(6):
                k.box(x - 1.25 + 0.5 * i, 0.1, -5.4 + 0.86 * s, 0.48, 0.21, 0.03, (GOLD, INK)[i % 2])
        for s in (-1, 1):
            k.box(x + 1.25 * s, 2.9, -5.4, 0.36, 5.4, 0.36, STEEL)
            k.box(x + 1.25 * s, 0.75, -5.4, 0.42, 1.1, 0.42, RED)
            k.solid(x + 1.25 * s, -5.4, 0.42, 0.42, 5.5, name="roof post")
        P.fuel_pump(k.m, k.at(x, 0.2, -5.4), colour=(RED, TEAL)[x > 0], s=0.95)
        for i in range(3):
            _strip_light(k, x - 2 + 2 * i, 5.5, -4.2, 1.5)
    b = k.sub(0, 0, -14.4)  # the shop
    b.box(0, 2.3, -2.2, 17, 4.6, 4.4, "#f0e2c8", PLASTER)
    b.box(0, 4.75, -2.0, 17.6, 0.4, 5.2, IRON)
    b.box(0, 4.0, 0.1, 17, 0.8, 0.2, RED)
    b.label(0, 4.0, 0.22, 5, 0.66, "МАГАЗИН", RED)
    b.box(0, 0.25, 0.06, 17.1, 0.5, 0.16, "#a39b98", BRICK)
    for x in (-5.9, -3.1, 3.1, 5.9):
        b.box(x, 2.05, 0.04, 2.5, 2.5, 0.08, "#4a648c", GLASS)
        for s in (-1, 1):
            b.box(x + 1.28 * s, 2.05, 0.1, 0.14, 2.7, 0.18, WHITE)
            b.box(x, 2.05 + 1.3 * s, 0.1, 2.7, 0.14, 0.18, WHITE)
        for j in range(2):
            b.box(x, 0.95 + 0.95 * j, 0.12, 2.4, 0.05, 0.14, WOOD)
            for i in range(9):
                q = P.BOOKS[(i * 3 + j + int(x)) % 8]
                (b.can if i % 2 else b.turn)(*((x - 1.05 + 0.26 * i, 0.98 + 0.95 * j, 0.13, 0.09, 0.4 + 0.1 * (i % 3), q, SHINY) if i % 2 else (x - 1.05 + 0.26 * i, 0.98 + 0.95 * j, 0.13, [0.001, 0.1, 0.1, 0.04, 0.04], [0, 0, 0.3, 0.45, 0.55], q, SHINY)), n=11)
    for s in (-1, 1):
        b.box(0.66 * s, 1.75, 0.1, 1.28, 3.3, 0.08, "#5a7aa6", GLASS)
        b.box(1.32 * s, 1.75, 0.14, 0.12, 3.4, 0.18, WHITE)
        b.box(0.06 * s, 1.75, 0.16, 0.08, 3.3, 0.06, WHITE)
        b.rod((0.2 * s, 1.4, 0.24), (0.2 * s, 2.2, 0.24), 0.035, STEEL, SHINY)
    b.solid(0, -2.2, 17.2, 4.6, 4.6, name="shop")
    P.vending_machine(k.m, k.at(-9.6, 0, -13.2), text="НАПОЇ", colour=BLUE)
    P.atm(k.m, k.at(-11.6, 0, -13.2), colour=GREEN)
    p = k.sub(11.6, 0, -3.8, -0.12)  # prices
    for x in (-0.85, 0.85):
        p.box(x, 2.9, 0, 0.18, 5.8, 0.18, STEEL)
    p.box(0, 4.0, 0, 2.3, 3.7, 0.34, RED)
    p.box(0, 5.45, 0.19, 2.0, 0.6, 0.04, WHITE)
    p.label(0, 5.45, 0.22, 1.8, 0.5, "ПАЛЬНЕ", WHITE)
    for i, (a, t) in enumerate((("95", "58.90"), ("92", "56.40"), ("ДП", "55.70"))):
        y = 4.65 - 0.75 * i
        p.box(0, y, 0.19, 2.0, 0.62, 0.04, INK)
        p.label(-0.65, y, 0.22, 0.55, 0.42, a, INK)
        p.label(0.35, y, 0.22, 1.1, 0.42, t, INK)
    p.soft(0, 0.2, 0, 2.6, 0.4, 0.9, "#c8c2ba", e=0.3)
    p.solid(0, 0, 2.4, 0.9, 5.8, name="price board")
    P.car(k.m, k.at(-5.4, 0, -8.2), pi / 2 + _yaw(k), colour=GOLD)
    P.van(k.m, k.at(6.2, 0, -8.6), colour=WHITE)
    P.tyres(k.m, k.at(-10.6, 0, -4.6))
    P.motorbike(k.m, k.at(-0.4, 0, -4.8), 0.15)
    P.bin(k.m, k.at(-8.4, 0, -4.4), colour=RED)
    P.bucket(k.m, k.at(3.4, 0, -4.4), colour=RED)
    P.street_lamp(k.m, k.at(-13.2, 0, -3.4), pi / 2)
    P.dumpster(k.m, k.at(12.4, 0, -13.0))
    P.fence(k.m, k.at(-16, 0, -14), w=7)
    for i in range(0 if snow else 24):
        k.box(-28 + 2.4 * i, 0.035, 6.0, 1.3, 0.012, 0.16, WHITE)
    if snow:  # snow on the roofs
        k.soft(0, 6.55, -5.4, 17.2, 0.5, 6.6, "#f6f9ff", CLOTH, e=0.25)
        b.soft(0, 5.0, -2.0, 17.7, 0.5, 5.3, "#f6f9ff", CLOTH, e=0.25)
    _curb(k.sub(0, 0.02, 0), -1.9, 9, 0.14)
    for x in (-2.6, 7.2):
        _manhole(k, x, 3.6, 0.02)
    for x, z in () if snow else ((-4.4, -3.1), (4.8, -3.0), (1.5, 2.2)):  # oil spots
        k.turn(x, 0.022, z, [0.001, 0.5, 0.62], [0.006, 0.006, 0.0], "#4a4650", n=25, depth=0.7)
    if season != "winter":
        lawn(k, [(0, -2, 90, 26.6)], 1800, x=30, z=(-24, 14), seed=8)
        litter(k, season, 4, 120, stones=60)
    for i in range(6):
        P.cloud(k.m, k.at(-70 + 28 * i, 26 + 5 * sin(2 * i), -130), s=4.0)
    return dict(WALK, pump=(-5.6, 0, -3.4, pi), pump_right=(5.6, 0, -3.4, pi), shop=(0, 0, -12.2, 0))


@place((3.4, 3.4, 13), (0.2, 2.5, -5), 56)
def farm(k, season="summer"):
    """A farmyard: a barn, a tractor, pens with a pig, sheep and a goat, a horse, geese and hens."""
    snow = _snowy(season)
    height = _land(k, "grass", season)
    ground(k.m, snow or "dirt", 70, 5.4, k.at(0, 0.02, 0.4))
    ground(k.m, snow or "dirt", 9, 9, k.at(-9.5, 0.018, -7))
    _woods(k, height, season, 60, 11, 25, 60)
    P.barn(k.m, k.at(-9.4, 0, -12.5), w=8)
    P.tractor(k.m, k.at(-8.6, 0, -5.3), 0.12)
    P.haystack(k.m, k.at(-15.6, 0, -6.8))
    P.windmill(k.m, k.at(17, 0, -24), h=10)
    P.hut(k.m, k.at(13.5, 0, -12.5), -0.25, w=7)

    def rail(x0, z0, x1, z1):
        a, b = V(x0, 0, z0), V(x1, 0, z1)
        n = max(1, round(np.linalg.norm(b - a) / 1.7))
        for i in range(n + 1):
            p = a + (b - a) * i / n
            k.can(p[0], 0, p[2], 0.09, 1.35, WOOD, WOODEN, n=11)
            k.ball(p[0], 1.36, p[2], (0.1, 0.05, 0.1), DARKWOOD, n=11, rows=7)
        for y in (0.45, 0.85, 1.2):
            k.path([a + V(0, y + 0.03, 0), (a + b) / 2 + V(0, y - 0.02, 0), b + V(0, y + 0.02, 0)], 0.05, shade(WOOD, 0.1), WOODEN, n=8)
        yaw = float(np.arctan2(-(b - a)[2], (b - a)[0]))
        g = k.sub(*((a + b) / 2), yaw)
        g.solid(0, 0, float(np.linalg.norm(b - a)), 0.15, 1.35, name="rail")

    for x0, x1 in ((-3.6, 1.6), (1.6, 7.6)):  # two pens
        rail(x0, -3.2, x1, -3.2)
        rail(x0, -8.2, x1, -8.2)
    for x in (-3.6, 1.6, 7.6):
        rail(x, -8.2, x, -3.2)
    ground(k.m, snow or "dirt", 5, 4.8, k.at(-1.0, 0.018, -5.7))
    k.turn(-1.6, 0.0, -5.2, [0.001, 0.9, 1.05], [0.045, 0.04, 0.02], "#7a5238", SHINY, n=33, depth=0.7)
    P.pig(k.m, k.at(-1.5, 0.03, -5.2), 0.3)
    P.pig(k.m, k.at(0.2, 0.02, -6.9), pi - 0.4, 0.7, colour="#eeb9b4", mud=False)
    P.pig(k.m, k.at(-2.6, 0.02, -7.0), 0.7, 0.45, colour="#f4b5ba", mud=False)
    P.sheep(k.m, k.at(3.4, 0, -5.0), 0.2)
    P.sheep(k.m, k.at(5.6, 0, -6.9), pi + 0.4, 0.9, colour="#e8dcc8")
    P.goat(k.m, k.at(6.1, 0, -4.7), pi - 0.3)
    P.horse(k.m, k.at(11.2, 0, -5.2), pi + 0.2, saddle=RED)
    P.goose(k.m, k.at(9.0, 0, -2.6), 2.7, 0.8)
    P.goose(k.m, k.at(-5.2, 0, -3.0), 0.3, 0.8)
    P.hen(k.m, k.at(-11.8, 0, -2.6), 0.6)
    P.hen(k.m, k.at(-12.9, 0, -3.1), 2.4, colour="#c9793f", peck=True)
    P.dog(k.m, k.at(13.8, 0, -2.6), pi, sit=True)
    P.cat(k.m, k.at(-14.4, 0, -2.7), 0.4)
    for x, c in ((-0.6, "#8fb8d8"), (4.6, "#8fb8d8")):  # troughs
        for s in (-1, 1):
            k.box(x, 0.32, -3.85 + 0.27 * s, 1.7, 0.44, 0.08, WOOD, R=tilt(0.25 * s))
            k.box(x + 0.85 * s, 0.32, -3.85, 0.08, 0.5, 0.62, DARKWOOD)
        k.box(x, 0.4, -3.85, 1.62, 0.05, 0.5, c, WATER)
        k.solid(x, -3.85, 1.8, 0.7, 0.5, name="trough")
    P.bucket(k.m, k.at(9.9, 0, -3.3), colour=TEAL)
    P.basket(k.m, k.at(-10.6, 0, -2.9), kind="apple")
    P.wheelbarrow(k.m, k.at(-12.8, 0, -4.3), 2.4, 0.8, fill="sand", colour=RED)
    for i in range(9):  # bales of straw
        x, y = ((-4.9, 0), (-4.9, 0.62), (-5.0, 1.24))[i % 3]
        if i < 3:
            b = k.sub(x - 0.1 * i, y + 0.31, -8.6, 0.1 * (-1) ** i)
            b.soft(0, 0, 0, 1.6, 0.6, 0.9, shade("#e2bd5c", 0.05 * i), CLOTH, e=0.2)
            for q in (-0.4, 0.4):
                b.box(q, 0, 0, 0.05, 0.62, 0.92, "#b5533a")
            for j in range(40):
                u = np.random.default_rng(j + 50 * i).uniform(-1, 1, 3)
                b.rod((0.78 * u[0], 0.28 * u[1], 0.46), (0.78 * u[0] + 0.12 * u[2], 0.28 * u[1] + 0.05, 0.5), 0.012, shade("#e2bd5c", 0.3 * u[2]), n=4)
    k.solid(-5.0, -8.6, 1.9, 1.1, 1.9, name="bales")
    for x in (-15.5, 15.8):
        P.flowers(k.m, k.at(x, 0, -2.9), n=10, w=1.8) if not snow else None
    for i, x in enumerate((-17.5, 19.5, 9.5)):
        _tree(k, x, 0, -11 - 2 * i, season, i, "tree", 7)
    P.sunflower(k.m, k.at(16.0, 0, -4.2)) if not snow else None
    P.sunflower(k.m, k.at(15.2, 0, -4.8), h=2.3) if not snow else None
    r = np.random.default_rng(9)
    if season != "winter":
        lawn(k, [(0, 0.4, 70, 5.6), (-9.5, -7, 9.4, 9.4), (-1.0, -5.7, 5.4, 5.2)], 3200, x=26, z=(-16, 13), seed=5)
        litter(k, season, 2, 200, stones=50, edge=(-2.3, 3.1))
    _path_edge(k, (-2.3, 3.1), 44, 6)
    for i in range(160):  # straw on the yard
        x, z, a = r.uniform(-15, 15), r.uniform(-2.2, 3), r.uniform(0, 6)
        k.rod((x, 0.035, z), (x + 0.2 * cos(a), 0.04, z + 0.2 * sin(a)), 0.012, shade("#e2bd5c", r.uniform(-0.2, 0.3)), n=4)
    return dict(WALK, pen=(-1.0, 0, -2.4, pi), sheep=(4.6, 0, -2.4, pi), horse=(9.2, 0, -3.8, 0.9 + pi / 2), tractor=(-5.9, 0, -3.9, -pi / 2))


def _battlements(k, x, y, z, w, d=1.0, step=1.1, colour=STONE):
    n = round(w / step)
    for i in range(n):
        if i % 2 == 0:
            k.box(x - w / 2 + w * (i + 0.5) / n, y + 0.45, z, w / n, 0.9, d, colour, BRICK)
            k.box(x - w / 2 + w * (i + 0.5) / n, y + 0.94, z, w / n + 0.1, 0.1, d + 0.1, shade(colour, 0.2))


@place((3.4, 3.6, 13), (0, 3.2, -7), 56)
def castle(k, season="summer"):
    """A castle yard: walls with towers and a gate, a throne under a canopy, a cannon, banners, torches."""
    snow = _snowy(season)
    height = _land(k, "grass", season)
    ground(k.m, snow or "cobble", 46, 26, k.at(0, 0.02, -2))
    _woods(k, height, season, 50, 21, 32, 62)
    r = np.random.default_rng(1)
    k.box(0, 3.6, -14.5, 34, 7.2, 1.6, STONE, BRICK)
    k.box(0, 0.4, -13.6, 34.2, 0.8, 0.5, shade(STONE, -0.12), BRICK)
    k.box(0, 6.5, -13.5, 34, 0.25, 0.5, shade(STONE, 0.2))
    _battlements(k, 0, 7.2, -14.0, 34)
    for i in range(35):
        k.box(-17 + i, 6.25, -13.5, 0.4, 0.4, 0.4, shade(STONE, 0.1))
    for i in range(70):  # single stones in the wall
        x, y = r.uniform(-15, 15), r.uniform(0.9, 6)
        if abs(x) > 3.4:
            k.soft(x, y, -13.7, r.uniform(0.5, 1.0), r.uniform(0.3, 0.45), 0.2, shade(STONE, r.uniform(-0.2, 0.25)), e=0.35, n=11, rows=7)
    for x, h, q in ((-15.5, 13, 3.0), (15.5, 13, 3.0), (-3.8, 10, 1.7), (3.8, 10, 1.7)):
        z = -14.0 if q > 2 else -13.4
        k.turn(x, 0, z, [q + 0.3, q + 0.25, q, q, q + 0.35, q + 0.35], [0, 0.8, 1.2, h - 1.3, h - 0.8, h], STONE, BRICK, n=33)
        for i in range(10):
            a = i * pi / 5
            k.box(x + (q + 0.2) * cos(a), h + 0.4, z + (q + 0.2) * sin(a), 0.4, 0.8, 0.09 * q * 4, shade(STONE, 0.1), R=rot(-a))
        k.turn(x, h + 0.4, z, [q + 0.1, 0.55 * q, 0.001], [0, 1.7 * q, 3.1 * q], (RED, BLUE)[q > 2], TILES, n=33)
        k.rod((x, h + 3.1 * q, z), (x, h + 3.1 * q + 2.2, z), 0.05, GOLD)
        k.sheet([[(x + 0.05 + 0.3 * j, h + 3.1 * q + y + 0.12 * sin(1.4 * j), z + 0.12 * sin(1.8 * j)) for j in range(6)] for y in (2.15, 1.3)], (GOLD, RED)[q > 2])
        for j in range(3):
            y = 3 + 3 * j
            if y < h - 1.5:
                k.box(x, y, z + q + 0.02, 0.36, 1.3, 0.16, INK)
                k.box(x, y - 0.75, z + q + 0.1, 0.7, 0.14, 0.3, shade(STONE, 0.25))
                k.path([(x + 0.32 * cos(a), y + 0.6 + 0.3 * sin(a), z + q + 0.1) for a in np.linspace(0, pi, 9)], 0.09, shade(STONE, 0.25), n=8)
    # The gate: an arch of cut stones, oak doors, a raised portcullis.
    k.box(0, 2.2, -13.65, 3.6, 4.4, 0.2, "#6b4426", PLANKS)
    for i in range(6):
        k.box(-1.5 + 0.6 * i, 2.2, -13.5, 0.5, 4.3, 0.1, shade("#7a4a2c", 0.06 * (-1) ** i))
    for y in (1.0, 2.4, 3.8):
        k.box(0, y, -13.42, 3.5, 0.16, 0.08, IRON)
        for i in range(9):
            k.ball(-1.5 + 0.375 * i, y, -13.36, 0.05, STEEL, SHINY, n=8, rows=6)
    for i in range(7):
        k.rod((-1.5 + 0.5 * i, 4.35, -13.3), (-1.5 + 0.5 * i, 5.4, -13.3), 0.06, IRON)
        k.turn(-1.5 + 0.5 * i, 4.35, -13.3, [0.09, 0.001], [0, -0.3], IRON, n=9)
    for i in range(13):
        a = pi * i / 12
        k.box(2.05 * cos(a), 4.3 + 1.5 * sin(a), -13.35, 0.62, 0.42, 0.5, shade(STONE, 0.12 + 0.08 * (i % 2)), R=roll(a))
    k.box(0, 7.4, -13.2, 1.7, 1.9, 0.12, GOLD)
    P.shield(k.m, k.at(0, 7.4, -13.1), s=1.0)
    k.solid(0, -14.2, 34, 2.4, 9, name="castle wall")
    for x, c in ((-9.6, RED), (-6.9, BLUE), (6.9, BLUE), (9.6, RED)):  # long banners
        k.rod((x - 0.8, 6.0, -13.3), (x + 0.8, 6.0, -13.3), 0.05, GOLD, SHINY)
        u = np.linspace(-0.7, 0.7, 11)
        k.sheet([np.c_[x + u, 0 * u + y, -13.25 + 0.06 * np.sin(6 * u + y)] for y in (5.95, 4.6, 3.3)] + [np.c_[x + u, 2.5 + 0.9 * np.abs(u), -13.25 + 0 * u]], c)
        k.box(x, 4.5, -13.12, 0.2, 1.2, 0.05, GOLD)
        k.box(x, 4.7, -13.12, 0.8, 0.2, 0.05, GOLD)
    for x in (-2.5, 2.5, -12.2, 12.2):
        P.torch(k.m, k.at(x, 3.4, -12.95 if abs(x) > 5 else -11.4), wall=True)
    # The throne on steps under a canopy.
    g = k.sub(-7.4, 0, -6.0)
    for i in range(2):
        g.box(0, 0.12 + 0.24 * i, -0.2 * i, 5.0 - 0.8 * i, 0.24, 3.8 - 0.7 * i, shade(STONE, 0.15 * i))
    g.box(0, 0.495, 0.2, 1.3, 0.03, 3.0, RED, CLOTH)
    g.box(0, 0.27, 1.6, 1.3, 0.03, 0.55, RED, CLOTH)
    P.throne(g.m, g.at(0, 0.48, -0.5))
    for x in (-1.8, 1.8):
        for z in (-1.4, 1.0):
            g.turn(x, 0.48, z, [0.13, 0.08, 0.08, 0.13], [0, 0.2, 5.0, 5.2], GOLD, SHINY, n=15)
            g.ball(x, 5.8, z, 0.16, GOLD, SHINY)
    P.awning_strip(g, 0, 5.75, -1.5, 4.0, 2.7, (RED, GOLD), 9, 0.5)
    g.solid(0, 0, 4.9, 3.8, 0.45, name="steps")
    P.cannon(k.m, k.at(7.6, 0, -4.4), 0.25)
    P.well(k.m, k.at(3.4, 0, -8.2))
    P.chest(k.m, k.at(-3.9, 0, -4.0), 0.35, open=0.8)
    P.barrel(k.m, k.at(12.0, 0, -4.8))
    P.barrel(k.m, k.at(13.4, 0, -5.2))
    P.crate(k.m, k.at(12.6, 0, -7.2), kind="apple", s=1.2)
    P.cart(k.m, k.at(-13.2, 0, -5.2), 0.3)
    w = k.sub(0.2, 0, -4.6)  # a rack of arms
    for y in (0.5, 1.5):
        w.box(0, y, 0, 2.4, 0.12, 0.14, WOOD)
    for x in (-1.2, 1.2):
        w.box(x, 0.9, 0, 0.14, 1.8, 0.5, DARKWOOD)
    for i in range(3):
        P.sword(w.m, w.at(-0.75 + 0.5 * i, 0.45, 0.14))
    P.shield(w.m, w.at(0.8, 1.1, 0.16), s=0.8, colour=RED)
    w.solid(0, 0, 2.5, 0.6, 1.8, name="arms")
    P.hen(k.m, k.at(4.2, 0, -3.0), 2)
    for i in range(130):  # cobbles that stand out, straw
        x, z, q = r.uniform(-15, 15), r.uniform(-4, 8), r.uniform(0.08, 0.2)
        if snow:
            break
        if i % 3:
            k.soft(x, 0.02, z, 2 * q, 0.07, 1.6 * q, shade("#a39b98", r.uniform(-0.2, 0.2)), R=rot(r.uniform(0, 3)), e=0.6, n=11, rows=6)
        else:
            k.rod((x, 0.04, z), (x + 0.2, 0.045, z + 0.1), 0.012, "#e2bd5c", n=4)
    if snow:  # caps on the battlements and the steps
        for i in range(0, 31, 2):
            k.soft(-17 + 34 * (i + 0.5) / 31, 8.2, -14.0, 1.25, 0.3, 1.2, "#f6f9ff", CLOTH, e=0.6)
        k.soft(0, 7.0, -13.4, 6, 0.25, 0.7, "#f6f9ff", CLOTH, e=0.6)
    if season != "winter":
        lawn(k, [(0, -2, 46.4, 26.4)], 1600, x=30, z=(-20, 14), seed=3)
        for i in range(8):  # ivy on the wall
            k.leaves(-13.0 + 0.45 * (i % 4) if i < 4 else 11.0 + 0.45 * (i % 4), 1.2 + 0.7 * (i % 4), -13.55, (0.55, 0.9, 0.18), "#4c8f45", 90, 0.26, i)
    return dict(WALK, seat_throne=(-7.4, 1.53, -6.4, 0), cannon=(5.0, 0, -4.0, pi / 2), chest=(-3.9, 0, -2.3, pi), gate=(0, 0, -10.8, 0))


def _peak(k, x, z, h, r, seed, snow="#f4f8ff", rock="#7f879c", line=0.55):
    """A rough mountain with a snow cap."""
    g = np.random.default_rng(seed)
    n, m = 49, 15
    a = np.linspace(0, 2 * pi, n)
    folds = sum(g.uniform(0.07, 0.2) * np.sin(q * a + g.uniform(0, 6)) for q in (2, 3, 5, 8, 13))
    edge = line + 0.05 * np.sin(5 * a + seed) + 0.07 * np.abs((a * 24 / pi) % 2 - 1)  # the snow line runs down in tongues
    edge[-1] = edge[0]
    for part, c in ((0, rock), (1, snow)):
        rows = []
        for t in np.linspace(0, 1, m):
            u = edge * t if part == 0 else edge + (1 - edge) * t
            ridge = 1 + folds * (1.25 - u) + 0.09 * np.sin(17 * a + 9 * u) * (1 - u)
            q = r * (1 - u) ** 1.15 * ridge + 0.02 + (0.012 * r if part and t < 1 else 0)
            rows.append(np.c_[x + q * np.cos(a), h * u, z + q * np.sin(a)])
        k.sheet(rows, c, CLOTH)


@place((3.4, 3.4, 13), (0, 3.4, -8), 56)
def mountains(k, season="winter"):
    """A mountain village: snowy peaks, a wooden lodge, a cable car, skis, a snowman; in summer a green meadow."""
    snow = _snowy(season)
    height = _land(k, "grass", season, 26, 0.2)
    ground(k.m, snow or "dirt", 70, 4.6, k.at(0, 0.02, 0.2))
    _woods(k, height, season, 70, 31, 20, 60, kinds=("fir",))
    for i, (x, z, h, r) in enumerate(((-52, -120, 62, 60), (-8, -140, 82, 74), (44, -125, 66, 64), (88, -110, 50, 56), (-98, -110, 52, 58))):
        _peak(k, x, z, h, r, i, line=0.42 if snow else 0.6, rock="#66708c" if snow else "#6f7c78")
    h = k.sub(-6.8, 0, -10.5, 0.12)  # the lodge: stone below, logs above
    h.box(0, 0.7, 0, 9.4, 1.4, 6.2, STONE, BRICK)
    for j in range(9):
        y = 1.6 + 0.38 * j
        for z in (-2.9, 2.9):
            h.rod((-4.8, y, z), (4.8, y, z), 0.2, shade("#9a6236", 0.07 * (-1) ** j), WOODEN, 13)
        for x in (-4.5, 4.5):
            h.rod((x, y + 0.19, -3.2), (x, y + 0.19, 3.2), 0.2, shade("#9a6236", 0.07 * (-1) ** j), WOODEN, 13)
        for x in (-4.8, 4.8):
            h.can(x, y, 2.9, 0.17, 0.02 * np.sign(x), "#d9b483", R=roll(-pi / 2), n=15)
    h.box(0, 3.2, 0, 9.0, 3.6, 5.8, "#8a5530")
    for s in (-1, 1):
        h.box(2.75 * s, 6.6, 0, 6.7, 0.24, 7.4, "#8a4a36", TILES, R=roll(-0.72 * s))
        if snow:
            h.soft(2.75 * s, 6.85, 0, 6.6, 0.4, 7.5, "#f6f9ff", CLOTH, e=0.3, R=roll(-0.72 * s))
        for z in (3.6,):
            h.box(2.75 * s, 6.5, z, 6.8, 0.3, 0.14, "#6b4426", R=roll(-0.72 * s))
    h.rod((0, 8.9, -3.75), (0, 8.9, 3.75), 0.26, "#f6f9ff" if snow else "#7a3a2a", CLOTH)
    h.sheet([[(0, 8.6, 2.95)] * 2, [(-4.6, 4.8, 2.95), (4.6, 4.8, 2.95)]], "#a56c3e", CLOTH)
    for i in range(15):
        x = -4.2 + 0.6 * i
        h.box(x, 4.8 + (8.6 - 4.8) * (1 - abs(x) / 4.6) / 2, 2.98, 0.5, (8.6 - 4.8) * (1 - abs(x) / 4.6), 0.08, shade("#a56c3e", 0.07 * (-1) ** i))
    for x in (-2.9, 2.9):
        _window(h.sub(0, 0, 3.05), x, 2.8, 1.6, 1.6, "#8a5530", 1, True, 1)
        _pots(h, x, 1.92, 3.5, 3, seed=int(x)) if not snow else h.soft(x, 1.95, 3.4, 1.9, 0.2, 0.4, "#f6f9ff", e=0.6)
    _window(h.sub(0, 0, 2.98), 0, 6.0, 1.3, 1.3, "#8a5530", 0, True, 2)
    P.door(h.m, h.at(0, 0.3, 3.12), 0.12 + _yaw(k), colour=RED)
    for i in range(2):
        h.box(0, 0.08 + 0.15 * i, 3.9 - 0.35 * i, 2.4, 0.16, 0.8, "#b9b2aa")
    h.box(2.6, 8.3, -0.8, 1.0, 2.6, 1.0, STONE, BRICK)
    for i in range(4):
        h.ball(2.6 + 0.3 * i, 10.0 + 0.7 * i, -0.8, 0.35 + 0.14 * i, "#eef1f8", CLOTH)
    if snow:
        for i in range(24):  # icicles
            x = -5.2 + 0.45 * i
            y = 8.9 - 0.875 * abs(x) - 0.25
            h.turn(x, y, 3.68, [0.05, 0.001], [0, -0.35 - 0.12 * (i % 3)], "#cfe6fa", GLASS, n=8)
    h.solid(0, 0, 9.6, 6.6, 5, name="lodge")
    for i in range(5):  # firewood by the wall
        for j in range(8 - i):
            h.can(5.4, 0.18 + 0.3 * i, -1.2 + 0.32 * j + 0.16 * i, 0.16, 0.9, "#c98f55", WOODEN, R=roll(-pi / 2), n=13)
    # The cable car.
    c = [(16.5, 0, -9), (4, 0, -44)]
    for x, _, z in c:
        y0 = float(height(np.array(x), np.array(z)))
        for s in (-1, 1):
            k.path([(x + 1.0 * s, y0, z), (x + 0.25 * s, y0 + 10, z)], 0.14, IRON)
        for j in range(6):
            k.rod((x - 1.0 + 0.125 * j, y0 + 1.6 * j + 0.8, z), (x + 1.0 - 0.125 * j, y0 + 1.6 * j + 1.6, z), 0.06, IRON, n=7)
        k.box(x, y0 + 10.1, z, 2.6, 0.25, 0.4, IRON)
        for s in (-1, 1):
            k.turn(x + 1.1 * s, y0 + 10.4, z, [0.001, 0.32, 0.32, 0.001], [-0.08, -0.08, 0.08, 0.08], GOLD, R=roll(pi / 2), n=19)
    k.solid(16.5, -9, 2.4, 0.5, 9, name="mast")
    y1 = float(height(np.array(4), np.array(-44)))
    for s in (-1, 1):
        a, b = (16.5 + 1.1 * s, 10.75, -9), (4 + 1.1 * s, y1 + 10.75, -44)
        _wire(k, a, b, 1.2, 0.03)
        _wire(k, a, (26 + 1.1 * s, 7.5, 16), 0.6, 0.03)
        for u in ((0.3, 0.75) if s > 0 else (0.5,)):
            p = V(*a) * (1 - u) + V(*b) * u - V(0, 4.8 * u * (1 - u), 0)
            g = k.sub(*p)
            q = (RED, TEAL)[s > 0]
            g.path([(0, 0, 0), (0.2, -0.6, 0), (0, -1.2, 0)], 0.05, IRON, bend=True)
            g.soft(0, -2.2, 0, 1.9, 2.0, 1.7, q, SHINY, e=0.35)
            g.soft(0, -2.0, 0, 1.94, 0.9, 1.3, "#31486b", GLASS, e=0.3)
            g.soft(0, -2.0, 0, 1.5, 0.9, 1.74, "#31486b", GLASS, e=0.3)
            g.box(0, -1.18, 0, 1.5, 0.1, 1.3, CREAM)
    if snow:
        P.snowman(k.m, k.at(3.3, 0, -4.0), 0.1)
        s = k.sub(8.3, 0, -4.2, -0.2)  # a sledge
        for z in (-0.4, 0.4):
            s.path([(-1.0, 0.08, z), (0.8, 0.08, z), (1.15, 0.25, z), (1.1, 0.5, z), (0.9, 0.5, z)], 0.05, IRON, SHINY, bend=False)
            for x in (-0.7, 0.0, 0.6):
                s.rod((x, 0.1, z), (x, 0.45, z), 0.045, WOOD)
        for i in range(4):
            s.box(0, 0.5, -0.42 + 0.28 * i, 2.0, 0.06, 0.24, (RED, shade(RED, 0.12))[i % 2])
        s.path([(1.1, 0.45, -0.3), (1.8, 0.2, 0.1), (2.2, 0.05, 0.4)], 0.025, CREAM, CLOTH, bend=True)
        s.solid(0, 0, 2.2, 1.0, 0.55, name="sledge")
        for i in range(26):  # drifts
            r = np.random.default_rng(i)
            x, z = r.uniform(-17, 17), r.choice([-2.9, 3.6, 5.5, 7])
            k.soft(x, 0.02, z + r.uniform(-0.3, 0.3), r.uniform(1, 2.6), r.uniform(0.15, 0.42), r.uniform(0.6, 1.0), "#f3f7ff", CLOTH, e=0.9, n=17, rows=9)
    else:
        P.goat(k.m, k.at(4.2, 0, -4.6), pi)
        P.sheep(k.m, k.at(9.0, 0, -6.0), 0.4)
        P.flowers(k.m, k.at(3.0, 0, -7.6), n=16, w=3.0, seed=2)
        lawn(k, [(0, 0.2, 70, 4.8)], 3200, x=26, z=(-14, 13), seed=6)
        litter(k, season, 9, 200, stones=60, edge=(-2.1, 2.5))
    for i, (x, c) in enumerate(((1.2, RED), (1.5, RED), (2.0, GOLD), (2.3, GOLD))):  # skis in a rack
        g = k.sub(x - 1.0, 0, -5.0, R=tilt(-0.12))
        g.path([(0, 0.02, 0), (0, 3.0, 0), (0, 3.3, 0.08), (0, 3.45, 0.24)], 0.06, c, SHINY, n=8)
        g.box(0, 1.3, 0.09, 0.14, 0.45, 0.09, INK)
        g.box(0, 2.4, 0.055, 0.09, 0.8, 0.03, CREAM)
    for y in (0.7, 1.9):
        k.box(0.75, y, -5.3 if y > 1 else -5.2, 2.6, 0.12, 0.12, WOOD)
    for x in (-0.55, 2.05):
        k.can(x, 0, -5.35, 0.08, 2.1, DARKWOOD)
    k.solid(0.75, -5.25, 2.8, 0.5, 2.2, name="ski rack")
    P.pointer(k.m, k.at(12.4, 0, -3.4), text="ВЕРШИНА", other="ЧАЙ")
    P.bench(k.m, k.at(-13.4, 0, -4.2))
    P.fence(k.m, k.at(12, 0, -7.4), w=6, kind="picket", colour=WOOD)
    for i, (x, z) in enumerate(((-15.5, -5.5), (14.2, -5.2), (-14.8, -9), (10.5, -11), (18, -5))):
        _tree(k, x, 0, z, season, i, "fir", 6 + i % 3)
    for i, (x, z) in enumerate(((-2.2, -3.4), (6.2, -5.4), (-10.6, -3.8))):
        P.rock(k.m, k.at(x, -0.1, z), 0.8 * i, 0.7 + 0.1 * i, seed=i)
        if snow:
            k.soft(x, 0.5 + 0.06 * i, z, 1.0, 0.36, 0.85, "#f6f9ff", CLOTH, e=0.9)
    _path_edge(k, (-2.1, 2.5), 44, 8, colour="#8f939f")
    for i in range(7):
        P.cloud(k.m, k.at(-90 + 30 * i, 34 + 7 * sin(2 * i), -100), s=4.2)
    return dict(WALK, lodge=(-7.9, 0, -5.4, 0), skis=(0.8, 0, -3.4, pi), seat_bench=(-13.4, 0.95, -4.15, 0))


@place((3.4, 3.4, 13), (0, 3.6, -7), 56)
def moon(k):
    """The Moon: craters, a rocket, a base with domes, a rover, a flag, the Earth in a sky of stars."""
    holes = [(-10, -9, 3.4), (9.5, -13, 4.2), (4.5, 6.4, 1.8), (-7, 7.5, 2.2), (17, -5, 2.6), (-19, -4, 3), (0, -24, 6), (-26, -28, 8), (24, -30, 9), (3.0, -9.5, 1.5)]

    def height(x, z):
        x, z = x - k.o[0], z - k.o[2]
        y = 0.07 * np.sin(0.7 * x) * np.cos(0.6 * z) + 0.05 * np.sin(1.7 * x + z) + 0.12 * np.maximum(np.hypot(x * 0.6, z) - 24, 0)
        for a, b, r in holes:
            q = np.hypot(x - a, z - b) / r
            y = y + 0.16 * r * np.exp(-((q - 1) ** 2) / 0.05) - 0.28 * r * np.exp(-((q / 0.75) ** 4))
        return y * np.clip((np.abs(z) - 1.6) / 2.0, 0.12, 1)

    x, z = np.meshgrid(np.linspace(-95, 95, 260) + k.o[0], np.linspace(-95, 60, 230) + k.o[2])
    k.m.add(np.stack((x, height(x, z) + k.o[1], z), 2), CLOTH, ink("#b9bccb"), closed=False)
    u, w = np.meshgrid(np.linspace(0, 2 * pi, 49), np.linspace(-0.25, pi / 2, 15))
    k.sheet(np.stack((190 * np.cos(u) * np.cos(w), 190 * np.sin(w), 190 * np.sin(u) * np.cos(w)), 2), "#0b0d1a", SPACE)  # no air, so the sky is black
    r = np.random.default_rng(5)
    for i in range(420):  # rocks
        q = r.uniform(0.05, 0.22) if i % 6 else r.uniform(0.3, 0.8)
        x, z = r.uniform(-28, 28), r.uniform(-26, 9)
        if q > 0.25 and z > -4.5 or np.hypot(x + 6.5, z + 7.5) < 3 and q > 0.25:
            continue
        k.soft(x, float(height(x + k.o[0], z + k.o[2])) + 0.25 * q, z, 2 * q, 1.4 * q, 1.7 * q, shade(("#a3a7ba", "#b5aa9c", "#9a9fb8")[i % 3], 0.04 * r.integers(-6, 7)), R=rot(r.uniform(0, 3)) @ tilt(r.uniform(-0.3, 0.3)), e=0.75, n=11, rows=7)
    P.rocket(k.m, k.at(-6.5, float(height(np.array(-6.5 + k.o[0]), np.array(-7.0 + k.o[2]))), -7.0), 0.3, 1.15)
    P.flag(k.m, k.at(0.2, 0, -3.8), s=1.0)
    P.ufo(k.m, k.at(12, 9.5, -22), beam=False)
    e = k.sub(16, 27, -88)  # the Earth
    e.ball(0, 0, 0, 9, "#3f8fd0", SPACE, n=61, rows=41)
    for i in range(26):
        a, b = r.uniform(-1.3, 1.3), r.uniform(-1.1, 1.1)
        d = V(sin(a) * cos(b), sin(b), cos(a) * cos(b))
        e.ball(*(8.35 * d), (r.uniform(1.0, 2.8), r.uniform(0.8, 2.0), 1.0), ("#5fa544", "#77b34c", WHITE)[i % 3], SPACE, n=17, rows=11)
    for i in range(520):  # stars
        a, b = r.uniform(-pi, pi), r.uniform(0.12, 1.3)
        q = r.uniform(0.25, 0.7) * (1.7 if i % 17 == 0 else 1)
        k.ball(*(170 * V(sin(a) * cos(b), sin(b), -cos(a) * cos(b))), q, ("#fffbe8", "#dfe9ff", "#ffe6c0")[i % 3], SPACE, n=6, rows=4)
    b = k.sub(9.8, 0, -7.2)  # the base
    for x, z, q in ((0, 0, 2.7), (4.6, -1.4, 1.9)):
        b.turn(x, -0.3, z, [q + 0.15, q + 0.15, q, q], [0, 0.7, 0.8, 1.0], STEEL, SHINY, n=41)
        b.turn(x, 0.7, z, [q * cos(t) + 0.001 for t in np.linspace(0, pi / 2, 9)], [q * 0.95 * sin(t) for t in np.linspace(0, pi / 2, 9)], WHITE, SHINY, n=41)
        for i in range(12):
            a = i * pi / 6
            b.path([(x + (q + 0.02) * cos(t) * cos(a), 0.7 + (q * 0.95 + 0.02) * sin(t), z + (q + 0.02) * cos(t) * sin(a)) for t in np.linspace(0, pi / 2, 9)], 0.035, GREY, n=6)
            b.ball(x + (q + 0.16) * cos(a), 0.3, z + (q + 0.16) * sin(a), 0.07, IRON, n=8, rows=6)
    b.path([(1.8, 0.8, -0.4), (3.4, 0.8, -0.9)], 0.75, STEEL)
    for i in range(3):
        g = b.sub(0, 0, 0, -0.9 + 0.9 * i)
        if i != 1:
            g.turn(0, 1.85, 2.36, [0.42, 0.46, 0.34], [-0.05, 0.1, 0.12], GOLD, SHINY, R=tilt(pi / 2 - 0.45), n=25)
            g.ball(0, 1.88, 2.42, (0.33, 0.3, 0.12), "#ffd98a", GLOW)
    b.soft(0, 1.05, 2.5, 1.5, 2.2, 0.9, STEEL, SHINY, e=0.3)
    b.box(0, 1.0, 2.96, 1.0, 1.75, 0.06, "#e8743a", SHINY)
    b.box(0, 1.35, 3.0, 0.4, 0.4, 0.04, "#31486b", GLASS)
    b.rod((0.36, 0.7, 3.02), (0.36, 1.1, 3.02), 0.03, IRON)
    b.label(0, 2.35, 2.9, 1.3, 0.32, "БАЗА 1", STEEL)
    b.solid(0, 0.3, 5.4, 6.0, 3.4, name="base")
    b.solid(4.6, -1.4, 3.9, 3.9, 2.5, name="base")
    b.rod((0, 3.2, 0), (0, 4.9, 0), 0.04, IRON)
    b.turn(0, 4.6, 0, [0.001, 0.5, 0.8], [0, 0.12, 0.36], WHITE, SHINY, R=tilt(0.8), n=29)
    for s in (-1, 1):  # solar panels
        p = k.sub(2.6 + 1.8 * s * 0 + 2.4 * (s > 0), 0, -10.6 - 1.4 * (s > 0), 0.2)
        p.rod((0, -0.3, 0), (0, 1.4, 0), 0.07, IRON)
        q = p.sub(0, 1.6, 0, R=tilt(-0.7 + pi / 2 - 0.4))
        q.box(0, 0, 0, 2.1, 1.3, 0.06, STEEL)
        for i in range(6):
            for j in range(4):
                q.box(-0.86 + 0.344 * i, -0.46 + 0.31 * j, 0.04, 0.31, 0.28, 0.02, "#2f4f9a", SHINY)
        p.solid(0, 0, 1.6, 0.8, 2, name="solar panel")
    v = k.sub(-12.6, 0, -4.4, 0.25)  # a rover
    for x in (-1.1, 0, 1.1):
        for z in (-0.8, 0.8):
            P._wheel(v.sub(x, 0, z, pi / 2), 0, 0.38, 0, 0.38, 0.3, STEEL)
            v.path([(x, 0.38, z), (x * 0.8, 0.85, 0.8 * z), (x * 0.5, 0.9, 0.5 * z)], 0.045, IRON)
    v.soft(0, 1.05, 0, 2.6, 0.45, 1.3, GOLD, SHINY, e=0.25)
    v.box(0.2, 1.32, 0, 1.5, 0.1, 1.0, "#2f4f9a", SHINY)
    v.rod((1.0, 1.2, 0), (1.0, 2.3, 0), 0.05, STEEL)
    v.soft(1.05, 2.4, 0, 0.35, 0.3, 0.7, WHITE, SHINY, e=0.35)
    for z in (-0.17, 0.17):
        v.can(1.2, 2.4, z, 0.1, 0.1, INK, SHINY, R=roll(-pi / 2), n=17)
    v.turn(-0.9, 1.6, 0, [0.001, 0.3, 0.5], [0, 0.08, 0.24], WHITE, SHINY, R=roll(0.5), n=25)
    v.rod((-0.9, 1.2, 0), (-0.9, 1.65, 0), 0.04, IRON)
    v.solid(0, 0, 3.0, 1.9, 2.5, name="rover")
    for i in range(44):  # bootprints
        x = -14 + 0.62 * i
        k.soft(x, 0.0, 1.9 + 0.17 * (-1) ** i + 0.2 * sin(0.4 * x), 0.34, 0.03, 0.15, "#8f93a8", e=0.8, n=13, rows=5)
    for i, (x, z, c) in enumerate(((-2.6, -4.4, "#e8743a"), (-3.5, -4.7, TEAL), (-3.0, -5.6, GOLD))):  # cases of supplies
        g = k.sub(x, 0.0, z, 0.3 * i)
        g.soft(0, 0.36, 0, 0.8, 0.7, 0.7, c, SHINY, e=0.2)
        for s in (-1, 1):
            g.box(0.28 * s, 0.36, 0, 0.07, 0.73, 0.73, STEEL)
            g.box(0.28 * s, 0.4, 0.37, 0.12, 0.14, 0.03, INK)
        g.solid(0, 0, 0.8, 0.7, 0.7, name="case")
    for i in range(16):  # crystals
        x, z = (5.6 + 0.3 * cos(2.4 * i) * (i / 8), -4.9 + 0.25 * sin(2.4 * i) * (i / 8))
        k.turn(x, -0.05, z, [0.09, 0.11, 0.001], [0, 0.35 + 0.05 * (i % 5), 0.6 + 0.08 * (i % 5)], shade(("#8d63c9", "#4fc3d9", "#e86fa8")[i % 3], 0.08 * (i % 4)), SHINY, R=roll(0.3 * cos(2.4 * i)) @ tilt(0.3 * sin(2.4 * i)), n=7)
    P.chest(k.m, k.at(4.2, 0.0, -4.2), -0.2, 0.75)
    return dict(WALK, flag=(-1.2, 0, -3.4, 0.6), base=(9.8, 0, -3.0, 0), rocket=(-6.5, 0, -3.4, pi), rover=(-10.0, 0, -3.2, -pi / 2))


# ---------- indoor ----------
@place((1.8, 3.3, 10.8), (0, 2.2, -2), 52, "indoor")
def hospital(k, scene="day"):
    """A ward with two beds, a doctor's desk, a drip, a cabinet of medicines."""
    room(k, 16, 9, 5.6, "#d3e6e4", "#9cc9c4", floor="floor", paper=False)
    P.window(k.m, k.at(-3.0, 2.0, -4.46), w=2.6, h=2.5, scene=scene, curtain="#bfe0dc")
    P.window(k.m, k.at(1.0, 2.0, -4.46), w=2.6, h=2.5, scene=scene, curtain="#bfe0dc")
    for x in (-3.0, 1.0):
        radiator(k.sub(x, 0, -4.44), 1.8)
    P.hospital_bed(k.m, k.at(-5.0, 0, -2.6))
    P.drip(k.m, k.at(-7.4, 0, -3.6))
    P.medicine_cabinet(k.m, k.at(4.0, 0, -4.0))
    P.table(k.m, k.at(6.5, 0, -2.6), pi / 2 + _yaw(k) * 0, w=2.4, d=1.3, colour="#e6ddcf")
    P.laptop(k.m, k.at(6.35, 1.6, -2.7), -pi / 2)
    P.office_chair(k.m, k.at(7.35, 0, -2.6), -pi / 2, colour=TEAL)
    P.wheelchair(k.m, k.at(1.7, 0, -3.1), -0.35, 0.95)
    P.first_aid(k.m, k.at(6.75, 2.38, -3.45), s=0.75)
    P.clock(k.m, k.at(2.75, 4.5, -4.45))
    P.door(k.m, k.at(7.95, 0, 0.6), -pi / 2 + _yaw(k), colour=WHITE, frame=TEAL)
    g = k.sub(-2.4, 0, -4.0)  # a folding screen
    for i in range(3):
        q = g.sub(0.95 + 0.62 * i, 0, 0.1 * (i % 2), 0.35 * (-1) ** i)
        for s in (-1, 1):
            q.rod((0.34 * s, 0.1, 0), (0.34 * s, 2.9, 0), 0.03, STEEL, SHINY)
            q.rod((-0.34, 1.6 + 1.25 * s, 0), (0.34, 1.6 + 1.25 * s, 0), 0.025, STEEL, SHINY)
        u = np.linspace(-0.32, 0.32, 17)
        q.sheet([np.c_[u, 0 * u + y, 0.03 * np.sin(40 * u)] for y in (2.84, 1.6, 0.36)], ("#bfe0dc", WHITE)[i % 2])
    g.solid(1.57, 0.05, 2.0, 0.4, 2.9, name="screen")
    t = k.sub(-2.35, 0, -2.0)  # a trolley
    for y in (0.6, 1.35):
        t.box(0, y, 0, 0.95, 0.05, 0.62, STEEL, SHINY)
        for s in (-1, 1):
            t.rod((-0.47, y + 0.12, 0.3 * s), (0.47, y + 0.12, 0.3 * s), 0.015, STEEL, SHINY, 6)
    for x in (-0.45, 0.45):
        for z in (-0.28, 0.28):
            t.rod((x, 0.15, z), (x, 1.5, z), 0.025, STEEL, SHINY)
            t.ball(x, 0.08, z, 0.08, INK, n=11, rows=8)
    P.syringe(t.m, t.at(0.05, 1.53, 0.1), 0.3, 0.33)
    for i, c in enumerate((RED, TEAL, "#b5622e", GOLD)):
        t.turn(-0.32 + 0.2 * i, 1.38, -0.16, [0.001, 0.07, 0.07, 0.035, 0.045, 0.001], [0, 0, 0.16, 0.2, 0.25, 0.25], c, SHINY, n=15)
        t.soft(-0.28 + 0.2 * i, 0.72, 0, 0.17, 0.2, 0.4, (WHITE, "#bfe0dc")[i % 2], CLOTH, e=0.4)
    t.solid(0, 0, 1.0, 0.66, 1.5, name="trolley")
    m = k.sub(-7.85, 0, -1.7, pi / 2)  # an eye chart on the left wall
    m.box(0, 3.4, 0.03, 1.1, 1.7, 0.05, WHITE)
    for j, s in enumerate(("Ш Б", "М Н К", "Ж М Б Ш", "Б Ш М К Н")):
        m.label(0, 3.95 - 0.36 * j, 0.06, 0.9 - 0.02 * j, 0.32 - 0.06 * j, s, WHITE)
    b = k.sub(-5.0, 0, -4.42)  # the panel over the bed
    b.box(0, 2.5, 0.05, 3.6, 0.42, 0.1, WHITE)
    for i in range(6):
        b.can(-1.5 + 0.35 * i, 2.5, 0.1, 0.07, 0.05, (GREEN, WHITE, GOLD, BLUE, WHITE, RED)[i], SHINY, R=tilt(pi / 2), n=13)
    b.box(1.2, 3.35, 0.2, 1.0, 0.75, 0.28, STEEL, SHINY)
    b.box(1.2, 3.35, 0.35, 0.84, 0.58, 0.03, INK)
    for c, y, z in (("#7af0a0", 3.5, 1), ("#ffd257", 3.3, 2), ("#7ac8ff", 3.15, 3)):
        u = np.linspace(0, 1, 25)
        b.path(np.c_[0.82 + 0.76 * u, y + 0.06 * np.sin(z * 14 * u) * (np.sin(25 * u) > 0), 0 * u + 0.37], 0.009, c, GLOW, n=4)
    _paper(k, 5.4, 3.3, -4.46, 0.6, 0.8, CREAM, 0, 0.03)
    _paper(k, 6.4, 3.4, -4.46, 0.6, 0.8, "#dcefff", 1, -0.03)
    _pots(k, -3.5, 2.08, -4.2, 2, s=0.4)
    _pots(k, 1.4, 2.08, -4.2, 2, s=0.4, seed=1)
    P.plant(k.m, k.at(7.1, 0, -3.85), h=1.9)
    P.bin(k.m, k.at(5.5, 0, -4.0), s=0.75, colour=WHITE)
    for x in (-4.4, 0.4, 5.0):
        _strip_light(k, x, 4.95, -1.6)
    for i in range(3):
        k.box(6.05 + 0.02 * i, 1.61 + 0.012 * i, -1.95, 0.36, 0.01, 0.46, WHITE, R=rot(0.15 * i))
    P.cup(k.m, k.at(6.9, 1.6, -1.8), s=0.8)
    _slippers(k, -3.2, -1.3, 0.3, TEAL)
    _socket(k, -7.0, 1.0, -4.46)
    _socket(k, 7.3, 2.3, -4.46, switch=True)
    return dict(left=(-4, 0, 0.8, pi / 2), middle=(0, 0, 0.6, 0), right=(4, 0, 0.6, -pi / 2), seat_bed=(-4.4, 1.32, -1.95, 0), seat_doctor=(7.3, 0.97, -2.6, -pi / 2), door=(6.8, 0, 0.6, -pi / 2))


@place((1.8, 3.4, 11), (0, 2.6, -2), 54, "indoor")
def library(k):
    """Tall shelves with a rolling ladder, a reading table with green lamps, a globe, an armchair."""
    room(k, 17, 9, 6.6, "#b98a5a", "#7a4a2c", floor="boards", trim="#6b4426", paper=False, beams="#5a3520")
    for i, x in enumerate((-6.9, -4.3, -1.7, 3.5, 6.1)):
        P.bookshelf(k.m, k.at(x, 0, -4.05), w=2.5, h=5.4, colour="#8a5530", seed=i + 3)
    P.window(k.m, k.at(0.9, 1.9, -4.44), w=2.3, h=3.1, frame="#8a5530", curtain="#8f3a34")
    for i, x in enumerate((-8.1, 8.1)):
        for j, z in enumerate((-1.9, 0.9)):
            if x < 0 or j == 0:
                P.bookshelf(k.m, k.at(x, 0, z), pi / 2 if x < 0 else -pi / 2, w=2.6, h=4.6, colour="#8a5530", seed=9 + i + 2 * j)
    P.ladder(k.m, k.at(-4.3, 0, -3.0), h=5.0, colour="#c98f55")
    k.rod((-8.0, 4.95, -3.62), (-0.5, 4.95, -3.62), 0.04, GOLD, SHINY)
    P.table(k.m, k.at(0.6, 0, -2.0), w=4.6, d=1.5, colour="#8a5530")
    for x in (-0.7, 1.9):  # banker's lamps
        g = k.sub(x, 1.6, -2.1)
        g.turn(0, 0, 0, [0.001, 0.2, 0.2, 0.05, 0.035], [0, 0, 0.04, 0.09, 0.6], GOLD, SHINY, n=21)
        g.path([(-0.34, 0.62, 0), (0.34, 0.62, 0)], 0.14, "#2f8a5a", SHINY, n=17)
        g.box(0, 0.53, 0.02, 0.6, 0.04, 0.16, "#fff2b8", GLOW)
    P.book(k.m, k.at(0.2, 1.6, -1.6), 0.1, open=True)
    P.book(k.m, k.at(1.25, 1.6, -1.6), -0.2, colour=BLUE)
    for i in range(5):
        k.box(2.55, 1.66 + 0.12 * i, -1.85, 0.62 - 0.03 * i, 0.11, 0.46, P.BOOKS[i], R=rot(0.18 * (-1) ** i))
        k.box(2.57, 1.66 + 0.12 * i, -1.84, 0.6 - 0.03 * i, 0.08, 0.46, CREAM, R=rot(0.18 * (-1) ** i))
    for x in (-0.6, 1.8):
        P.chair(k.m, k.at(x, 0, -3.15), colour="#8a5530", seat=GREEN)
    P.globe(k.m, k.at(-1.35, 1.6, -2.2), s=0.75)
    a = k.sub(5.6, 0, -1.7, -0.55)  # a wing chair
    a.soft(0, 0.62, 0, 1.6, 0.6, 1.4, "#8f3a34", CLOTH, e=0.35)
    a.soft(0, 0.95, 0.1, 1.15, 0.26, 1.2, "#a9483f", CLOTH, e=0.5)
    a.soft(0, 1.75, -0.6, 1.5, 1.9, 0.36, "#8f3a34", CLOTH, e=0.4)
    for s in (-1, 1):
        a.soft(0.75 * s, 1.15, 0.05, 0.3, 0.75, 1.35, "#8f3a34", CLOTH, e=0.5)
        a.soft(0.74 * s, 2.1, -0.35, 0.2, 1.0, 0.6, "#8f3a34", CLOTH, e=0.5)
        for z in (-0.5, 0.55):
            a.can(0.6 * s, 0, z, 0.06, 0.34, DARKWOOD, n=11)
        for i in range(6):
            a.ball(0.75 * s, 0.85 + 0.09 * i, 0.73, 0.025, GOLD, SHINY, n=7, rows=5)
    for i in range(9):
        a.ball(-0.35 + 0.35 * (i % 3), 1.45 + 0.35 * (i // 3), -0.41, 0.04, GOLD, SHINY, n=9, rows=6)
    a.solid(0, 0, 1.8, 1.5, 0.85, name="armchair")
    P.floor_lamp(k.m, k.at(7.3, 0, -3.0), colour=GREEN)
    P.cat(k.m, k.at(3.4, 0, -1.4), 0.5)
    P.rug(k.m, k.at(0.4, 0, 1.2), w=6.0, d=2.8, colours=("#8f3a34", "#d9b483", "#3f5a4a"))
    r = np.random.default_rng(6)
    for c, (x, z) in enumerate(((-5.9, -2.6), (3.7, -3.0), (-2.6, -2.6))):  # piles on the floor
        for i in range(7 - 2 * (c % 2)):
            b, q = P.BOOKS[(3 * c + i) % 8], r.uniform(-0.4, 0.4)
            k.box(x, 0.07 + 0.14 * i, z, 0.66, 0.13, 0.48, b, R=rot(q))
            k.box(x + 0.02, 0.07 + 0.14 * i, z + 0.01, 0.64, 0.09, 0.47, CREAM, R=rot(q))
        k.solid(x, z, 0.7, 0.55, 0.9, name="books")
    P.clock(k.m, k.at(0.9, 5.75, -4.44), r=0.4)
    P.ceiling_lamp(k.m, k.at(-3.0, 6.4, -1.0), colour=GREEN, drop=1.4)
    P.ceiling_lamp(k.m, k.at(4.0, 6.4, -1.0), colour=GREEN, drop=1.4)
    k.box(-3.0, 5.75, -3.6, 3.0, 0.42, 0.06, GOLD, SHINY)
    k.label(-3.0, 5.75, -3.56, 2.7, 0.34, "ТИХО! ТУТ ЧИТАЮТЬ", GOLD)
    return dict(left=(-4, 0, 1.0, pi / 2), middle=(0, 0, 1.0, 0), right=(4, 0, 1.0, -pi / 2), seat_left=(-0.6, 0.97, -3.1, 0), seat_right=(1.8, 0.97, -3.1, 0), seat_armchair=(5.6, 1.1, -1.62, -0.55), ladder=(-3.2, 0, -2.2, pi))


@place((1.8, 3.4, 11), (0, 2.4, -2), 54, "indoor")
def gym(k):
    """A sports hall: a treadmill, weights, a punching bag, a hoop, wall bars, mirrors."""
    room(k, 18, 9, 6.6, "#e6d9bf", "#d98f3a", floor="floor", paper=False)
    for i, x in enumerate((-3.2, -1.0, 1.2)):  # mirrors
        k.box(x, 2.9, -4.42, 2.1, 2.5, 0.06, "#b8dcea", GLASS)
        for s in (-1, 1):
            k.box(x + 1.05 * s, 2.9, -4.39, 0.07, 2.6, 0.08, STEEL, SHINY)
            k.box(x, 2.9 + 1.27 * s, -4.39, 2.17, 0.07, 0.08, STEEL, SHINY)
        for q in (-0.4, -0.1):
            k.rod((x + q - 0.3, 2.2, -4.37), (x + q + 0.5, 3.7, -4.37), 0.016, WHITE, GLOW, 5)
    for x in (-7.3, -5.2):  # wall bars
        for s in (-1, 1):
            k.box(x + 0.92 * s, 2.3, -4.2, 0.12, 4.5, 0.36, WOOD)
        for i in range(12):
            k.rod((x - 0.9, 0.35 + 0.37 * i, -4.08), (x + 0.9, 0.35 + 0.37 * i, -4.08), 0.05, "#d9a868", WOODEN, 11)
        k.solid(x, -4.2, 2.0, 0.45, 4.5, name="wall bars")
    P.treadmill(k.m, k.at(4.4, 0, -2.4), -0.35, 0.9)
    P.punching_bag(k.m, k.at(7.3, 0, -2.6), -0.1)
    b = k.sub(-0.6, 0, -3.0)  # a bench press
    b.soft(0, 0.98, 0.45, 0.8, 0.2, 2.6, RED, CLOTH, e=0.35)
    for z in (-0.5, 1.4):
        b.box(0, 0.45, z, 0.12, 0.9, 0.12, IRON)
        b.box(0, 0.06, z, 0.9, 0.1, 0.16, IRON)
    for s in (-1, 1):
        b.box(0.85 * s, 1.1, -0.35, 0.12, 2.2, 0.12, IRON)
        b.box(0.85 * s, 0.06, -0.35, 0.14, 0.1, 1.0, IRON)
        b.path([(0.85 * s, 2.0, -0.28), (0.85 * s, 1.98, -0.12), (0.85 * s, 2.14, -0.08)], 0.04, STEEL, SHINY)
    b.rod((-0.85, 0.6, -0.35), (0.85, 0.6, -0.35), 0.05, IRON)
    P.barbell(b.m, b.at(0, 2.1, -0.17), s=0.8)
    b.solid(0, 0.3, 2.0, 2.9, 1.1, name="press bench")
    d = k.sub(-3.9, 0, -3.3)  # dumbbells on a rack
    for s in (-1, 1):
        d.box(0.95 * s, 0.7, 0, 0.1, 1.4, 0.6, IRON)
    for j in range(2):
        d.box(0, 0.5 + 0.6 * j, 0, 1.9, 0.08, 0.5, IRON, R=tilt(0.2))
        for i in range(3):
            P.dumbbell(d.m, d.at(-0.6 + 0.6 * i, 0.68 + 0.6 * j, 0.02), pi / 2, 0.65 + 0.1 * (j == 0), colour=(RED, BLUE, GOLD)[(i + j) % 3])
    d.solid(0, 0, 2.0, 0.7, 1.5, name="dumbbells")
    for i, (x, z, c) in enumerate(((2.3, -3.4, BLUE), (-7.9, -2.6, RED))):  # balls and mats
        P.ball(k.m, k.at(x, 0, z), 0.5, s=1.3 if i == 0 else 1.0, colours=(c, CREAM, GOLD))
    for i in range(3):
        k.soft(-6.1, 0.1 + 0.16 * i, -2.7, 2.2, 0.16, 1.1, (TEAL, BLUE, RED)[i], CLOTH, e=0.15)
    k.solid(-6.1, -2.7, 2.2, 1.1, 0.5, name="mats")
    k.box(2.6, 0.03, 1.4, 3.0, 0.06, 1.3, TEAL, CLOTH)
    for s in (-1, 1):
        k.box(2.6, 0.065, 1.4 + 0.55 * s, 2.9, 0.01, 0.05, CREAM)
    for x in (4.3, 5.3, 6.3):  # rope, hoops and jump ropes on hooks
        k.can(x, 3.6, -4.42, 0.05, 0.16, STEEL, SHINY, R=tilt(pi / 2), n=11)
    for q, c in ((0.62, RED), (0.52, GOLD)):
        k.path([(4.3 + q * cos(a), 3.55 - q + q * sin(a), -4.3) for a in np.linspace(0, 2 * pi, 37)], 0.045, c, SHINY)
    for i in range(3):
        k.path([(5.3 + (0.2 + 0.03 * i) * cos(a), 3.1 + 0.5 * sin(a), -4.3 + 0.03 * i) for a in np.linspace(0, 2 * pi, 25)], 0.025, (BLUE, CREAM, BLUE)[i], CLOTH, n=7)
    P.backpack(k.m, k.at(6.3, 2.35, -4.2), s=0.9, colour=GREEN)
    P.bottle(k.m, k.at(1.0, 0, -1.6), s=0.9, colour=BLUE)
    P.clock(k.m, k.at(6.3, 5.2, -4.45))
    k.box(-0.9, 5.15, -4.42, 5.6, 0.75, 0.06, "#d23a2e")
    k.label(-0.9, 5.15, -4.38, 5.3, 0.6, "ЩЕ ОДИН РАЗ!", "#d23a2e")
    for i in range(14):
        P._bolts(k, [(-3.6 + 0.42 * i, 5.47, -4.38), (-3.6 + 0.42 * i, 4.83, -4.38)], 0.02, GOLD)
    s = k.sub(3.1, 4.5, -4.2)
    s.box(0, 0, 0, 2.0, 0.08, 0.5, WOOD)
    for i in range(3):
        P.trophy(s.m, s.at(-0.62 + 0.62 * i, 0.04, 0), s=0.8 - 0.1 * abs(i - 1))
    for z, c in ((0.2, WHITE), (3.0, BLUE)):  # lines of a court
        k.box(0, 0.012, z + 1.8, 17, 0.012, 0.09, c)
    k.path([(0.0 + 1.9 * cos(a), 0.012, 2.4 + 1.2 * sin(a)) for a in np.linspace(0, 2 * pi, 49)], 0.03, RED, n=5)
    for x in (-5.4, 0, 5.4):
        _strip_light(k, x, 5.85, -1.6, 2.8)
    P.bin(k.m, k.at(2.6, 0, -4.0), s=0.8, colour=IRON)
    h = k.sub(-8.72, 0, 0.8, pi / 2)
    h.box(0, 4.4, 0.1, 2.4, 1.6, 0.1, WHITE, SHINY)
    for q in (-1, 1):
        h.box(1.2 * q, 4.4, 0.14, 0.09, 1.65, 0.08, RED)
        h.box(0, 4.4 + 0.8 * q, 0.14, 2.45, 0.09, 0.08, RED)
    h.path([(0.4 * cos(a), 3.85, 0.62 + 0.4 * sin(a)) for a in np.linspace(0, 2 * pi, 29)], 0.035, "#f0762a", SHINY)
    for i in range(12):
        a = i * pi / 6
        for e in (-1, 1):
            h.path([((0.4 - 0.15 * u) * cos(a + 0.5 * e * u), 3.85 - 0.65 * u, 0.62 + (0.4 - 0.15 * u) * sin(a + 0.5 * e * u)) for u in np.linspace(0, 1, 5)], 0.011, WHITE, CLOTH, n=4)
    _socket(k, 3.2, 0.8, -4.46)
    for i, c in enumerate(("#8d63c9", TEAL, "#f0912a", GREEN)):  # kettlebells
        g = k.sub(1.9 + 0.62 * i, 0, -4.05, s=0.85 + 0.12 * i)
        g.ball(0, 0.2, 0, (0.21, 0.2, 0.21), c, SHINY)
        g.path([(-0.12, 0.33, 0), (-0.17, 0.55, 0), (0, 0.63, 0), (0.17, 0.55, 0), (0.12, 0.33, 0)], 0.04, STEEL, SHINY, bend=True)
        g.ball(0, 0.2, 0.2, (0.09, 0.09, 0.02), WHITE, n=13, rows=7)
    for i in range(36):  # boards of the panelling have screws, the floor a border
        k.ball(-8.6 + 0.49 * i, 1.55, -4.29, (0.03, 0.03, 0.015), GOLD, SHINY, n=8, rows=5)
        k.box(-8.6 + 0.49 * i, 0.011, -1.75, 0.44, 0.012, 0.16, (RED, WHITE, BLUE)[i % 3])
    w = k.sub(8.72, 0, 0.6, -pi / 2)  # a climbing wall on the right
    r = np.random.default_rng(5)
    w.box(0, 3.0, 0.02, 4.4, 5.4, 0.1, "#cfd8dc")
    for i in range(12):
        w.box(-1.6 + 1.1 * (i % 4), 0.95 + 1.8 * (i // 4), 0.08, 1.04, 1.72, 0.04, shade("#d9b483", 0.05 * ((i * 5) % 4) - 0.08))
    for i in range(60):
        w.soft(r.uniform(-2, 2), r.uniform(0.5, 5.4), 0.17, r.uniform(0.14, 0.34), r.uniform(0.12, 0.26), 0.2, shade((RED, GOLD, TEAL, BLUE, "#8d63c9", GREEN)[i % 6], r.choice([-0.1, 0, 0.15])), SHINY, R=roll(r.uniform(-1, 1)), e=0.8, n=13, rows=9)
    for i in range(3):  # towels on the rack and a bucket of chalk
        k.soft(-3.9, 1.44 + 0.09 * i, -3.3, 0.7 - 0.08 * i, 0.09, 0.4, (WHITE, "#bfe0dc", "#f4b6c8")[i], CLOTH, e=0.4)
    return dict(left=(-4, 0, 0.9, pi / 2), middle=(0, 0, 0.9, 0), right=(4, 0, 0.9, -pi / 2), seat_bench=(-0.6, 1.08, -1.6, 0), bag=(6.0, 0, -1.0, 2.4), treadmill=(4.4 - 0.1, 0.33, -2.2, -0.35))


@place((1.8, 3.4, 11), (0, 2.3, -2), 54, "indoor")
def garage(k):
    """A workshop: a car on the left, a workbench, a wall of tools, tyres, a motorbike."""
    room(k, 18, 9, 5.8, "#b9b2aa", None, floor="asphalt", trim=IRON, paper=False)
    P.car(k.m, k.at(-6.0, 0, -2.6), pi / 2 + _yaw(k), colour=TEAL)
    P.workbench(k.m, k.at(1.5, 0, -3.7), w=4.0)
    k.box(1.5, 3.4, -4.42, 4.6, 2.3, 0.07, "#d9b483")
    for i in range(22):  # holes of the pegboard
        for j in range(10):
            k.can(-0.65 + 0.205 * i, 2.4 + 0.22 * j, -4.385, 0.018, 0.006, "#8a6a44", R=tilt(pi / 2), n=6)
    P.saw(k.m, k.at(-0.4, 4.0, -4.28), s=0.75)
    P.hammer(k.m, k.at(1.45, 3.2, -4.28), s=0.8)
    P.axe(k.m, k.at(3.35, 3.2, -4.28), s=0.75)
    for i, (h, c) in enumerate(((0.75, RED), (0.65, GOLD), (0.55, BLUE), (0.48, GREEN))):  # screwdrivers
        x = 1.95 + 0.24 * i
        k.turn(x, 3.75, -4.28, [0.03, 0.06, 0.05, 0.02], [0, 0.05, 0.25, 0.3], c, SHINY, n=11)
        k.rod((x, 3.76, -4.28), (x, 3.75 - h, -4.28), 0.02, STEEL, SHINY, 7)
    for i in range(6):  # spanners from small to big
        x, s = -0.55 + 0.27 * i, 0.55 + 0.09 * i
        k.rod((x, 2.55, -4.32), (x, 2.55 + 0.75 * s, -4.32), 0.035 * s, STEEL, SHINY, 8)
        for y, q in ((2.55, -1), (2.55 + 0.75 * s, 1)):
            k.path([(x + 0.09 * s * sin(a), y + q * (0.07 * s - 0.09 * s * cos(a)), -4.32) for a in np.linspace(-2.2, 2.2, 11)], 0.03 * s, STEEL, SHINY, n=7)
    P.toolbox(k.m, k.at(4.3, 0, -3.6), 0.0)
    P.motorbike(k.m, k.at(6.8, 0, -2.4), pi - 0.25)
    P.tyres(k.m, k.at(-2.35, 0, -3.7), n=3)
    P.ladder(k.m, k.at(8.2, 0, -4.05), h=4.6)
    P.paint_can(k.m, k.at(4.0, 0, -2.6))
    P.paint_can(k.m, k.at(3.5, 0, -2.2), 1.0, colour=RED, brush=False)
    d = k.sub(-5.4, 0, -4.45)  # a sectional door behind the car
    for j in range(6):
        d.box(0, 0.42 + 0.74 * j, 0.06, 5.6, 0.7, 0.12, "#d8dce4", SHINY)
        for i in range(4):
            if j != 4:
                d.box(-2.05 + 1.37 * i, 0.42 + 0.74 * j, 0.13, 1.15, 0.48, 0.04, "#c3c8d2", SHINY)
            else:
                d.box(-2.05 + 1.37 * i, 0.42 + 0.74 * j, 0.13, 1.1, 0.44, 0.04, "#8fd0f5", GLOW)
                d.box(-2.05 + 1.37 * i, 0.42 + 0.74 * j, 0.15, 0.05, 0.44, 0.03, WHITE)
    for s in (-1, 1):
        d.box(2.95 * s, 2.3, 0.1, 0.2, 4.6, 0.24, IRON)
        for i in range(12):
            d.box(2.95 * s, 0.3 + 0.38 * i, 0.23, 0.2, 0.19, 0.02, (GOLD, INK)[i % 2])
    d.box(0, 4.65, 0.1, 6.1, 0.24, 0.26, IRON)
    d.rod((-0.3, 0.4, 0.22), (0.3, 0.4, 0.22), 0.035, INK)
    e = k.sub(6.6, 0, -4.1)  # an iron rack
    for x in (-1.0, 1.0):
        for z in (-0.28, 0.28):
            e.box(x, 1.9, z, 0.08, 3.8, 0.08, IRON)
    r = np.random.default_rng(3)
    for j in range(4):
        y = 0.35 + 1.05 * j
        e.box(0, y, 0, 2.05, 0.06, 0.62, STEEL)
        for i in range(4):
            x, c, t = -0.72 + 0.48 * i, P.BOOKS[r.integers(8)], (i + j) % 4
            if t == 0:
                e.box(x, y + 0.25, 0, 0.42, 0.44, 0.46, "#c99a62")
                e.box(x, y + 0.25, 0.235, 0.07, 0.44, 0.01, CREAM)
            elif t == 1:
                e.turn(x, y + 0.03, 0, [0.001, 0.17, 0.18, 0.18, 0.08, 0.08], [0, 0, 0.03, 0.5, 0.62, 0.7], c, SHINY, n=17)
            elif t == 2:
                e.soft(x, y + 0.22, 0, 0.4, 0.38, 0.4, c, SHINY, e=0.3)
                e.path([(x - 0.12, y + 0.4, 0), (x, y + 0.56, 0), (x + 0.12, y + 0.4, 0)], 0.03, INK, bend=True)
            else:
                for q in range(3):
                    e.can(x - 0.12 + 0.12 * q, y + 0.03, 0.05 * (-1) ** q, 0.07, 0.36, (RED, GOLD, BLUE)[q], SHINY, n=11)
    e.solid(0, 0, 2.1, 0.7, 3.8, name="rack")
    for x, z in ((-3.0, 1.9), (3.8, 0.4), (0.4, -1.7)):
        k.turn(x, 0.004, z, [0.001, 0.4, 0.52], [0.008, 0.008, 0.002], "#5a5560", n=25, depth=0.7)
    for i in range(16):  # nuts and bolts on the floor
        x, z = r.uniform(-1, 4), r.uniform(-2.2, 0.2)
        k.can(x, 0, z, 0.05, 0.04, (STEEL, GOLD)[i % 2], SHINY, R=rot(i), n=6)
    k.box(-2.4, 3.6, -4.42, 0.9, 1.2, 0.04, CREAM)
    k.label(-2.4, 3.95, -4.39, 0.8, 0.3, "ТО", CREAM)
    for i in range(4):
        k.box(-2.4, 3.65 - 0.14 * i, -4.39, 0.6, 0.035, 0.01, GREY)
    k.path([(4.3, 5.6, -3.9), (4.3, 4.0, -4.2), (4.5, 3.0, -4.3), (4.75, 2.4, -4.25), (4.95, 3.0, -4.3), (4.7, 3.4, -4.3)], 0.045, RED, bend=True)
    for x in (-5.4, 1.5, 6.6):
        _strip_light(k, x, 5.1, -1.8, 2.6)
    P.bucket(k.m, k.at(-1.1, 0, -2.3), fill=None)
    P.cone(k.m, k.at(-7.9, 0, -0.75), s=0.7)
    _socket(k, 4.2, 1.9, -4.46)
    c = k.sub(8.86, 0, 0.9, -pi / 2)  # old number plates and a wheel on the right wall
    for i, (t, q) in enumerate((("АА 1991", WHITE), ("КОЗАК 1", GOLD), ("BX 0007", WHITE), ("ГАРАЖ", "#8fd0f5"))):
        c.box(-0.7 + 1.4 * (i % 2), 3.9 - 0.65 * (i // 2), 0.04, 1.2, 0.46, 0.05, IRON)
        c.box(-0.7 + 1.4 * (i % 2), 3.9 - 0.65 * (i // 2), 0.07, 1.12, 0.38, 0.03, q)
        c.label(-0.7 + 1.4 * (i % 2), 3.9 - 0.65 * (i // 2), 0.09, 1.0, 0.3, t, q)
    P._wheel(c.sub(0, 1.7, 0.16, pi / 2), 0, 0, 0, 0.62, 0.26, GOLD)
    x = 5.2  # a fire extinguisher
    k.turn(x, 1.5, -4.25, [0.001, 0.15, 0.17, 0.17, 0.1, 0.05, 0.05], [0, 0, 0.04, 0.6, 0.74, 0.76, 0.86], shade(RED, -0.05), SHINY, n=21)
    k.box(x, 1.85, -4.08, 0.2, 0.2, 0.01, "#fff8d0")
    k.path([(x, 2.33, -4.25), (x + 0.2, 2.35, -4.2), (x + 0.26, 1.9, -4.15), (x + 0.24, 1.7, -4.15)], 0.03, "#3a3440", bend=True)
    k.box(x + 0.02, 2.42, -4.25, 0.24, 0.05, 0.07, "#e0483a", SHINY)
    k.box(x, 2.75, -4.44, 0.5, 0.34, 0.03, "#e23b3b")
    for i in range(7):  # paint on the floor near the cans
        k.turn(3.9 + 0.35 * sin(5 * i), 0.004, -1.9 + 0.28 * cos(3 * i), [0.001, 0.07 + 0.02 * i, 0.09 + 0.02 * i], [0.012, 0.012, 0.0], (TEAL, RED, shade(TEAL, 0.2))[i % 3], SHINY, n=17)
    return dict(left=(-4, 0, 1.2, pi / 2), middle=(0, 0, 0.8, 0), right=(4, 0, 0.8, -pi / 2), workbench=(1.2, 0, -2.2, pi), motorbike=(5.6, 0, -0.9, 0.8), car=(-3.2, 0, -0.9, -2.6))


@place((1.4, 3.3, 10.2), (0, 2.2, -2), 50, "indoor")
def bathroom(k, scene="day"):
    """A bath on lion feet, a shower, a basin with a mirror, a toilet, a washing machine."""
    room(k, 14, 9, 5.6, "#a8d4d0", None, floor="tiles", paper=False)
    _tiles(k, -6.9, 6.9, 0.4, 3.2, -4.46, 0.46, ("#e8f5f4", "#d8edeb", "#f3fbfa"), TEAL)
    for s in (-1, 1):
        _tiles(k.sub(6.97 * s, 0, 0, -pi / 2 * s), -4.4 if s > 0 else -1.6, 1.6 if s > 0 else 4.4, 0.4, 3.2, 0.03, 0.46, ("#e8f5f4", "#d8edeb", "#f3fbfa"), TEAL)
    P.window(k.m, k.at(0.3, 3.35, -4.44), w=1.8, h=1.6, scene=scene)
    P.shower(k.m, k.at(-5.85, 0, -3.35), colour=TEAL)
    P.bathtub(k.m, k.at(-1.4, 0, -3.1))
    P.rubber_duck(k.m, k.at(-0.6, 1.24, -2.85), -0.5, 0.8)
    P.washbasin(k.m, k.at(2.4, 0, -3.8))
    P.toilet(k.m, k.at(4.3, 0, -3.3))
    P.washer(k.m, k.at(6.1, 0, -3.7))
    for i in range(4):
        k.soft(5.85, 2.03 + 0.15 * i, -3.7, 0.8, 0.15, 0.62, (CREAM, "#f4b6c8", TEAL, "#ffe6a0")[i], CLOTH, e=0.4)
    g = k.sub(6.2, 1.96, -3.1)
    g.turn(0, 0, 0, [0.001, 0.12, 0.12, 0.05, 0.05], [0, 0, 0.3, 0.36, 0.42], BLUE, SHINY, n=17)
    k.rod((3.45, 1.9, -4.35), (3.45, 1.9, -4.1), 0.03, STEEL, SHINY)  # paper
    k.can(3.3, 1.75, -4.2, 0.16, 0.34, WHITE, CLOTH, R=roll(-pi / 2), n=21)
    k.sheet([[(x, y, -4.04) for x in (3.31, 3.63)] for y in (1.75, 1.5, 1.25)][::-1], WHITE, CLOTH)
    h = k.sub(6.93, 0, -1.4, -pi / 2)  # a warm rail with towels
    for s in (-1, 1):
        h.rod((0.5 * s, 1.2, 0.12), (0.5 * s, 3.6, 0.12), 0.04, STEEL, SHINY)
    for i in range(6):
        h.rod((-0.5, 1.35 + 0.42 * i, 0.14), (0.5, 1.35 + 0.42 * i, 0.14), 0.03, STEEL, SHINY)
    for y, c in ((3.45, RED), (2.6, GOLD)):
        for q in range(5):
            h.box(-0.32 + 0.16 * q, y - 0.42, 0.21, 0.16, 0.95, 0.06, c if q % 2 else CREAM, CLOTH)
    k.box(0.75, 0.03, -1.45, 2.4, 0.05, 1.2, "#f4b6c8", CLOTH)
    r = np.random.default_rng(2)
    for i in range(240):
        x, z = r.uniform(-0.4, 1.9), r.uniform(-2.0, -0.9)
        k.ball(x, 0.07, z, (0.07, 0.05, 0.07), shade("#f4b6c8", r.uniform(-0.05, 0.3)), CLOTH, n=7, rows=5)
    b = k.sub(4.0, 0, -1.6)  # a laundry basket
    b.turn(0, 0, 0, [0.001, 0.42, 0.52, 0.48], [0, 0, 1.0, 1.0], "#d9b483", WOODEN, n=29)
    for j in range(7):
        b.path([((0.435 + 0.013 * j) * cos(a), 0.1 + 0.135 * j, (0.435 + 0.013 * j) * sin(a)) for a in np.linspace(0, 2 * pi, 25)], 0.035, shade("#c99a62", 0.1 * (-1) ** j), WOODEN, n=6)
    for x, z, c in ((-0.15, 0.1, BLUE), (0.2, -0.1, RED), (0, 0.25, CREAM)):
        b.soft(x, 1.05, z, 0.5, 0.3, 0.4, c, CLOTH, e=0.8)
    b.sheet([[(0.3 + 0.12 * u, 1.05 - 0.1 * u - v, 0.3 + 0.2 * u) for u in (0, 0.5, 1)] for v in (0, 0.3, 0.5)], BLUE)
    b.solid(0, 0, 1.0, 1.0, 1.0, name="laundry basket")
    for i in range(16):  # bubbles in the air
        k.ball(r.uniform(-3, 0.6), r.uniform(1.8, 3.9), r.uniform(-3.8, -2.4), r.uniform(0.04, 0.12), ("#cfeaf8", "#f3dcee")[i % 2], SHINY, n=13, rows=9)
    _slippers(k, 0.9, -0.6, 0.4, "#f4b6c8")
    _pots(k, 0.3, 3.43, -4.18, 3, s=0.4)
    P.plant(k.m, k.at(-4.0, 0, -4.0), s=0.8, h=1.7)
    P.ceiling_lamp(k.m, k.at(0.5, 5.5, -1.6), colour=TEAL, drop=0.9)
    w = k.sub(-3.0, 3.6, -4.2)  # a shelf over the bath
    w.box(0, 0, 0, 2.2, 0.07, 0.42, WOOD)
    for i, c in enumerate((GREEN, "#f0912a", "#8d63c9", RED, GOLD)):
        w.turn(-0.85 + 0.32 * i, 0.035, 0, [0.001, 0.1, 0.1, 0.04, 0.05, 0.001], [0, 0, 0.3 + 0.05 * (i % 3), 0.42, 0.5, 0.5], c, SHINY, n=15)
        w.can(-0.85 + 0.32 * i, 0.12, 0, 0.103, 0.12, CREAM, n=15)
    w.soft(0.85, 0.14, 0, 0.36, 0.2, 0.26, "#ffe27a", CLOTH, e=0.6)
    P.door(k.m, k.at(6.95, 0, 1.4), -pi / 2 + _yaw(k), colour=WHITE, frame=TEAL)
    k.box(1.6, 0.16, -2.35, 0.8, 0.06, 0.55, STEEL)
    for x in (1.3, 1.9):
        k.box(x, 0.08, -2.35, 0.06, 0.16, 0.5, IRON)
    k.box(1.6, 0.21, -2.35, 0.6, 0.05, 0.4, INK)
    return dict(left=(-4, 0, 0.8, pi / 2), middle=(0, 0, 1.0, 0), right=(4, 0, 0.8, -pi / 2), basin=(2.7, 0, -1.6, pi), seat_toilet=(4.3, 0.98, -3.05, 0), door=(5.8, 0, 1.4, -pi / 2))


@place((1.8, 3.6, 12), (0, 2.9, -2), 54, "indoor")
def theatre(k, sign="ТАЛАНТИ"):
    """A stage at y = 0: velvet curtains, a piano, a drum kit, a microphone, lamps, the front row of the hall."""
    room(k, 22, 11, 8.0, "#5a2f3a", None, floor="boards", trim=GOLD, paper=True)
    u = np.linspace(0, 1, 97)
    for y0, y1 in zip(np.linspace(6.9, 0.1, 9)[:-1], np.linspace(6.9, 0.1, 9)[1:]):  # the back cloth in folds
        k.sheet([np.c_[-10.6 + 21.2 * u, 0 * u + y, -5.0 + 0.16 * np.sin(150 * u)] for y in (y0, y1)], "#7a2632", CLOTH)
    for s in (-1, 1):  # side curtains, tied
        for i in range(9):
            q = i / 8
            k.path([(s * (8.0 + 2.3 * q), 7.0, -2.4), (s * (8.35 + 2.0 * q), 4.6, -2.3), (s * (9.65 + 0.7 * q), 2.7, -2.2), (s * (9.3 + 1.1 * q), 0.05, -2.2)], [0.24, 0.23, 0.13, 0.22], ("#b5283a", "#c93347")[i % 2], CLOTH, n=11, bend=True)
        k.path([(s * 9.5, 2.75, -1.95), (s * 10.0, 2.6, -1.9), (s * 10.5, 2.75, -1.95)], 0.09, GOLD, SHINY, bend=True)
        for i in range(6):
            k.rod((s * (9.8 + 0.05 * i), 2.6, -1.85), (s * (9.78 + 0.055 * i), 1.95, -1.83), 0.02, GOLD, n=5)
        k.solid(9.8 * s, -2.3, 1.4, 0.9, 7, name="curtain")
    for i in range(15):  # swags on top
        x = -9.8 + 1.4 * i
        for j in range(4):
            k.path([(x - 0.7, 7.25 - 0.1 * j, -2.0), (x, 6.6 - 0.22 * j, -1.75), (x + 0.7, 7.25 - 0.1 * j, -2.0)], 0.16, ("#b5283a", "#c93347")[(i + j) % 2], CLOTH, n=9, bend=True)
        k.turn(x + 0.7, 6.2, -1.9, [0.13, 0.1, 0.04, 0.05], [0, 0.4, 0.5, 0.9], GOLD, SHINY, n=11)
    k.box(0, 7.55, -2.0, 21, 0.5, 0.4, GOLD, SHINY)
    k.box(0, 5.35, -4.6, 5.4, 1.1, 0.16, "#2f2740")
    k.label(0, 5.35, -4.5, 4.9, 0.9, sign, "#2f2740")
    for i in range(19):
        for y in (4.72, 5.98):
            k.ball(-2.79 + 0.31 * i, y, -4.48, 0.09, "#ffe6a0", GLOW, n=11, rows=8)
    P.piano(k.m, k.at(-5.9, 0, -3.6), 0.35)
    P.stool(k.m, k.at(-5.25, 0, -1.75), colour=INK)
    P.drum_kit(k.m, k.at(4.7, 0, -3.0), -0.2)
    P.microphone(k.m, k.at(0.9, 0, -1.2), stand=True)
    P.speaker(k.m, k.at(-8.0, 0, -1.0), 0.35)
    P.speaker(k.m, k.at(8.0, 0, -0.8), -0.35)
    P.spotlight(k.m, k.at(-2.6, 0, -3.9), 0.35)
    P.spotlight(k.m, k.at(1.9, 0, -4.1), -0.25)
    for i in range(9):  # lamps on a bar
        x = -6.4 + 1.6 * i
        g = k.sub(x, 6.1, -3.2, R=tilt(0.7))
        g.turn(0, 0, 0, [0.001, 0.18, 0.24, 0.28], [-0.5, -0.48, -0.2, 0.1], INK, SHINY, R=tilt(pi / 2), n=21)
        g.ball(0, 0, 0.08, (0.23, 0.23, 0.06), ("#ffe9a8", "#ff9ab0", "#9ad0ff")[i % 3], GLOW, n=17, rows=9)
        k.rod((x, 6.2, -3.2), (x, 6.55, -3.2), 0.03, IRON)
    k.rod((-7.6, 6.55, -3.2), (7.6, 6.55, -3.2), 0.06, IRON)
    k.box(0, -0.0, 5.6, 21.6, 0.06, 0.5, GOLD, SHINY)  # footlights at the edge of the stage
    for i in range(18):
        x = -8.5 + i
        k.turn(x, 0.03, 5.5, [0.18, 0.2, 0.17], [0, 0.14, 0.2], IRON, n=15)
        k.ball(x, 0.16, 5.42, 0.11, ("#ffe6a0", "#ffc2a0", "#ffe6a0", "#a8d8ff")[i % 4], GLOW, n=11, rows=8)
    for i in range(24):
        k.box(-9.2 + 0.8 * i, 0.012, -0.4, 0.02, 0.012, 10, "#6b4426")
    r = np.random.default_rng(7)
    for i in range(90):  # confetti and petals
        k.box(r.uniform(-7, 7), 0.02, r.uniform(-1.6, 4.6), 0.1, 0.012, 0.07, (GOLD, RED, TEAL, "#f4b6c8")[i % 4], R=rot(r.uniform(0, 3)))
    k.path([(1.6, 0.04, -1.0), (3.0, 0.04, 0.2), (5.6, 0.04, -0.4), (7.4, 0.04, -1.0)], 0.03, INK, n=6, bend=True)
    k.turn(0.0, 0.0, 1.6, [0.001, 0.12, 0.13], [0.012, 0.012, 0.0], GOLD, SHINY, n=5)
    r = np.random.default_rng(2)
    for i in range(27):  # boards of the stage
        for j in range(5):
            k.box(-10.4 + 0.8 * i, 0.004, -4.2 + 2.1 * j + 0.5 * (i % 2), 0.77, 0.014, 2.06, shade("#b9763f", 0.03 * r.integers(-5, 6)), WOODEN)
    for s in (-1, 1):  # gilded columns at the sides, with masks
        g = k.sub(8.6 * s, 0, -4.4)
        g.turn(0, 0, 0, [0.6, 0.6, 0.42, 0.38, 0.42, 0.6, 0.6], [0, 0.4, 0.6, 5.6, 5.9, 6.3, 6.6], CREAM, SHINY, n=29)
        for i in range(12):
            a = i * pi / 6
            g.path([(0.42 * cos(a + 0.35 * j), 0.7 + 0.62 * j, 0.42 * sin(a + 0.35 * j)) for j in range(9)], 0.035, GOLD if i % 2 else shade(CREAM, -0.1), SHINY, n=6)
        g.ball(0, 3.6, 0.45, (0.36, 0.46, 0.16), GOLD, SHINY)
        for e in (-1, 1):
            g.ball(0.13 * e, 3.7, 0.59, (0.08, 0.05, 0.03), INK, n=11, rows=7)
        g.path([(-0.17, 3.42 - 0.03 * s, 0.57), (0, 3.4 + 0.07 * s * -1, 0.6), (0.17, 3.42 - 0.03 * s, 0.57)], 0.03, INK, n=7, bend=True)
        g.solid(0, 0, 1.2, 1.2, 6, name="stage column")
    g = k.sub(-2.7, 0, -1.7, 0.5)  # a guitar on a stand and an amplifier
    P.guitar.__wrapped__(g.sub(0, 1.25, 0.1, R=roll(pi / 2 + 0.06)))
    for x in (-0.3, 0.3):
        g.path([(x, 0.02, 0.3), (0.5 * x, 0.6, 0.0), (0, 1.5, -0.12)], 0.03, IRON)
    g.solid(0, 0, 0.7, 0.6, 1.5, name="guitar stand")
    a = k.sub(-0.5, 0, -4.0, 0.15)
    a.box(0, 0.7, 0, 1.3, 1.3, 0.7, "#6b4426", PLANKS)
    a.box(0, 0.6, 0.36, 1.1, 0.9, 0.04, "#d9c3a0", CLOTH)
    for i in range(6):
        a.can(-0.45 + 0.18 * i, 1.2, 0.36, 0.05, 0.06, (GOLD, STEEL)[i % 2], SHINY, R=tilt(pi / 2), n=13)
    a.path([(-0.3, 1.36, 0), (0, 1.5, 0), (0.3, 1.36, 0)], 0.04, INK, bend=True)
    a.solid(0, 0, 1.3, 0.75, 1.4, name="amplifier")
    for i in range(5):  # sheets of music on the floor by the piano
        k.box(-4.2 + 0.3 * i, 0.02 + 0.004 * i, -1.3 + 0.2 * (i % 2), 0.34, 0.01, 0.46, shade(CREAM, 0.1 * i - 0.2), R=rot(0.5 * i))
        for j in range(4):
            k.box(-4.2 + 0.3 * i + 0.08 * (j - 1.5) * sin(0.5 * i), 0.027 + 0.004 * i, -1.3 + 0.2 * (i % 2) + 0.09 * (j - 1.5) * cos(0.5 * i), 0.24, 0.005, 0.02, INK, R=rot(0.5 * i))
    for x, c in ((-1.0, RED), (2.6, "#f4b6c8")):  # flowers thrown on the stage
        for i in range(7):
            q = 0.5 * (i - 3)
            k.rod((x + 0.05 * i, 0.06, 3.2), (x + 0.25 * sin(q), 0.09, 2.5), 0.015, "#4c8f45", n=5)
            k.ball(x + 0.28 * sin(q), 0.13 + 0.04 * (i % 2), 2.42 + 0.05 * (i % 3), 0.085, shade(c, 0.08 * (i % 3)), CLOTH, n=11, rows=8)
        k.box(x + 0.1, 0.08, 2.95, 0.3, 0.12, 0.12, GOLD, CLOTH)
    return dict(left=(-4, 0, 0.9, pi / 2), middle=(0, 0, 0.9, 0), right=(4, 0, 0.9, -pi / 2), microphone=(0.9, 0, -2.0, 0), seat_piano=(-5.25, 0.97, -1.75, 0.35 + pi), drums=(6.6, 0, -1.0, 0))


@place((2.4, 3.4, 11.5), (0, 2.6, -4), 54, "indoor")
def metro(k, name="МАЙДАН"):
    """An underground platform with a train behind it, marble columns, a sign, benches."""
    ground(k.m, "floor", 60, 24, k.at(0, 0, 8.4))
    k.box(0, 0.035, -3.15, 60, 0.07, 0.5, GOLD)
    for i in range(150):
        k.can(-18.6 + 0.25 * i, 0.07, -3.15 - 0.12 * (-1) ** i, 0.05, 0.025, shade(GOLD, -0.12), n=8)
    k.box(0, -0.6, -3.55, 60, 1.2, 0.3, "#8f939f")
    k.box(0, -1.2, -7, 60, 0.1, 8, "#4a4650")
    for z in (-6.0, -4.6):
        k.box(0, -1.0, z, 60, 0.2, 0.12, STEEL, SHINY)
    for i in range(60):
        k.box(-20 + 0.7 * i, -1.1, -5.3, 0.3, 0.12, 2.2, DARKWOOD)
    k.box(0, 4, -8.6, 60, 11, 0.3, "#e8dcc6", CEILING)
    for i in range(46):  # marble slabs and mosaics
        x = -18 + 1.6 * (i % 23)
        k.box(x, 5.6 if i > 22 else 3.9, -8.4, 1.55, 1.6, 0.08, shade("#d9c3a0", 0.06 * ((i * 7) % 5) - 0.12), SHINY)
    r = np.random.default_rng(3)
    a = np.linspace(0, pi / 2, 9)
    for i in range(12):  # the vault
        x = -18 + 3.3 * i
        k.path([(x, 6.2 + 2.0 * sin(q), -8.2 + 3.4 * (1 - cos(q))) for q in a], 0.18, "#d8d2c8", CEILING)
    k.sheet([[(x, 6.2 + 2.0 * sin(q), -8.35 + 3.5 * (1 - cos(q))) for x in np.linspace(-30, 30, 21)] for q in a], "#f0e8d8", CEILING)
    k.box(0, 8.35, 3, 60, 0.3, 16, "#f0e8d8", CEILING)
    w = k.sub(0, 0, -5.4)  # the train
    for c in range(3):
        g = w.sub(-13.2 + 13.2 * c, 0)
        g.soft(0, 2.15, 0, 12.9, 4.5, 2.6, "#3a6fc0", SHINY, e=0.12, n=41, rows=17)
        g.box(0, 1.0, 1.31, 12.5, 0.16, 0.03, GOLD)
        g.box(0, 3.75, 1.31, 12.5, 0.1, 0.03, WHITE)
        g.box(0, 0.05, 1.2, 12.4, 0.3, 0.2, IRON)
        for x in (-4.2, 0, 4.2):  # doors
            for s in (-1, 1):
                g.box(x + 0.48 * s, 1.95, 1.33, 0.92, 3.5, 0.06, shade("#3a6fc0", 0.2), SHINY)
                g.box(x + 0.48 * s, 2.55, 1.37, 0.6, 1.5, 0.03, "#ffe9b8", GLOW)
                g.box(x + 0.03 * s, 1.95, 1.37, 0.03, 3.5, 0.03, INK)
                g.box(x + 0.98 * s, 1.95, 1.34, 0.07, 3.6, 0.07, STEEL, SHINY)
            g.box(x, 3.78, 1.35, 2.0, 0.1, 0.08, STEEL, SHINY)
            g.ball(x, 4.05, 1.33, (0.09, 0.09, 0.05), "#ff7a5a", GLOW, n=11, rows=8)
        for x in (-2.1, 2.1, -5.75, 5.75):
            q = 1.9 if abs(x) < 5 else 0.75
            g.soft(x, 2.6, 1.3, q + 0.16, 1.7, 0.09, STEEL, SHINY, e=0.25)
            g.soft(x, 2.6, 1.33, q, 1.54, 0.09, "#ffe9b8", GLOW, e=0.25)
            if q > 1:  # people inside as shadows
                for j in range(3):
                    p = x - 0.6 + 0.6 * j + 0.1 * sin(5 * j + c)
                    g.ball(p, 2.75 + 0.12 * (j % 2), 1.37, (0.17, 0.2, 0.02), "#c9a06a", n=15, rows=9)
                    g.soft(p, 2.2, 1.37, 0.5, 0.75, 0.03, "#c9a06a", e=0.6)
                g.rod((x - 0.85, 3.2, 1.385), (x + 0.85, 3.2, 1.385), 0.02, IRON)
        g.label(-5.75, 1.55, 1.34, 0.6, 0.3, str(401 + c), "#3a6fc0")
    w.solid(0, 0, 39.6, 2.7, 4.5, name="train")
    for x in (-11.6, -4.9, 4.9, 11.6):  # columns
        g = k.sub(x, 0, -1.9)
        g.box(0, 0.2, 0, 1.15, 0.4, 1.15, "#8a5a4a", SHINY)
        g.turn(0, 0.4, 0, [0.5, 0.52, 0.42, 0.4, 0.42, 0.5, 0.62, 0.62], [0, 0.12, 0.25, 3.5, 6.3, 6.5, 7.2, 7.8], "#e8dfd0", SHINY, n=33)
        for i in range(12):
            b = i * pi / 6
            g.rod((0.41 * cos(b), 0.8, 0.41 * sin(b)), (0.41 * cos(b), 6.2, 0.41 * sin(b)), 0.035, "#cfc2ae", SHINY, 7)
        for y in (0.68, 6.7):
            g.turn(0, y, 0, [0.42, 0.55, 0.55, 0.42], [0, 0.02, 0.12, 0.14], GOLD, SHINY, n=33)
        for s in (-1, 1):
            g.path([(0.4 * s, 5.0, 0), (0.75 * s, 4.9, 0), (0.85 * s, 5.2, 0)], 0.035, GOLD, SHINY, bend=True)
            g.ball(0.85 * s, 5.45, 0, 0.22, "#fff2cf", GLOW)
        g.solid(0, 0, 1.2, 1.2, 7, name="column")
    k.box(0, 6.2, -2.6, 7.4, 0.95, 0.24, "#2f4a7a")
    k.label(0.4, 6.2, -2.47, 5.8, 0.75, name, "#2f4a7a")
    k.can(-3.1, 6.2, -2.48, 0.34, 0.05, GREEN, R=tilt(pi / 2), n=25)
    k.label(-3.1, 6.2, -2.41, 0.4, 0.42, "М", GREEN)
    for x in (-3, 3):
        k.rod((x, 6.6, -2.6), (x, 8.3, -2.6), 0.04, IRON)
    b = k.sub(8.3, 0, -2.0)
    for x in (-1.1, 1.1):
        b.soft(x, 0.42, 0, 0.3, 0.84, 0.8, "#8a5a4a", SHINY, e=0.3)
    for i in range(4):
        b.box(0, 0.89, -0.3 + 0.2 * i, 2.8, 0.1, 0.18, shade(WOOD, 0.06 * (-1) ** i))
    b.solid(0, 0, 2.8, 0.85, 0.94, name="bench")
    P.vending_machine(k.m, k.at(-8.3, 0, -2.1), text="ВОДА", colour=TEAL)
    P.bin(k.m, k.at(-6.5, 0, -2.0), s=0.85, colour=IRON)
    m = k.sub(2.6, 0, -2.0)  # a map of the lines
    for x in (-0.95, 0.95):
        m.can(x, 0, 0, 0.06, 3.7, STEEL, SHINY)
    m.box(0, 2.45, 0, 1.9, 2.1, 0.12, WHITE)
    for c, p in ((RED, [(-0.75, 2.1), (-0.3, 2.3), (0.2, 2.5), (0.75, 2.6)]), (BLUE, [(0.05, 3.3), (0.02, 2.8), (0.2, 2.5), (0.3, 1.6)]), (GREEN, [(-0.7, 3.2), (-0.3, 2.9), (0.02, 2.8), (0.7, 1.8)])):
        m.path([(x, y, 0.075) for x, y in p], 0.03, c, SHINY, n=7)
        for x, y in p:
            m.ball(x, y, 0.09, (0.06, 0.06, 0.02), WHITE, n=11, rows=7)
            m.ball(x, y, 0.1, (0.035, 0.035, 0.02), INK, n=9, rows=6)
    m.label(-0.3, 1.6, 0.07, 0.9, 0.2, "МЕТРО", WHITE)
    m.solid(0, 0, 2.0, 0.2, 3.7, name="metro map")
    for x in (-9, 0, 9):
        _strip_light(k, x, 7.6, 0.6, 4.5, 0.5)
    k.box(0, 0.015, 3.6, 60, 0.02, 0.3, "#8a5a4a", SHINY)
    k.box(0, 0.015, 1.2, 60, 0.02, 0.12, "#8a5a4a", SHINY)
    for i in range(16):
        x = -15 + 2 * i
        k.box(x, 0.015, 2.4, 0.9, 0.02, 0.9, ("#a9805f", "#6d6a80")[i % 2], SHINY, R=rot(pi / 4))
    P.suitcase(k.m, k.at(7.4, 0.94, -2.05), s=0.75)
    r = np.random.default_rng(6)
    for i in range(56):  # a mosaic frieze over the train
        for j in range(4):
            k.box(-13.9 + 0.5 * i, 6.55 + 0.19 * j, -8.28 + 0.03 * j, 0.47, 0.17, 0.05, (RED, GOLD, TEAL, BLUE, CREAM, "#8f3a4a")[(i + (j if i % 8 < 4 else 3 - j)) % 6], SHINY)
    for c, (x, t, q) in enumerate(((-15.2, "ТЕАТР", "#8f3a4a"), (15.2, "ЦИРК", "#2f7f6f"))):  # posters
        g = k.sub(x, 0, -2.6)
        g.box(0, 2.6, 0, 2.2, 3.2, 0.14, STEEL, SHINY)
        g.box(0, 2.6, 0.08, 2.0, 3.0, 0.03, q)
        g.label(0, 3.6, 0.1, 1.7, 0.5, t, q)
        g.ball(0, 2.4, 0.1, (0.6, 0.7, 0.04), GOLD, SHINY)
        g.solid(0, 0, 2.2, 0.3, 4.2, name="poster")
        for s in (-1, 1):
            g.box(0.8 * s, 0.5, 0, 0.1, 1.0, 0.1, IRON)
    P.clock(k.m, k.at(4.55, 6.2, -2.5), r=0.4)
    k.box(4.55, 6.2, -2.6, 0.9, 0.9, 0.18, IRON)
    k.rod((4.55, 6.6, -2.6), (4.55, 8.3, -2.6), 0.03, IRON)
    P.guitar.__wrapped__(k.sub(-7.2, 1.0, -1.45, s=0.85, R=tilt(-0.12) @ roll(pi / 2)))  # a busker's guitar and case
    k.soft(-7.1, 0.1, -0.75, 1.5, 0.2, 0.6, INK, CLOTH, e=0.4)
    for i in range(9):
        k.can(-7.5 + 0.11 * i, 0.2, -0.75 + 0.1 * sin(4 * i), 0.05, 0.015, (GOLD, STEEL)[i % 2], SHINY, n=11)
    k.solid(-7.2, -0.95, 1.5, 0.8, 1.2, name="busker's case")
    for i in range(30):  # dropped tickets
        k.box(r.uniform(-15, 15), 0.008, r.uniform(-1.2, 7), 0.13, 0.008, 0.08, shade((CREAM, "#f4b6c8", "#a8dfe0")[i % 3], 0.05 * r.integers(-3, 4)), R=rot(r.uniform(0, 3)))
    for i in range(48):  # stone slabs of two tones along the platform
        k.box(-18.8 + 0.8 * i, 0.012, -2.65, 0.77, 0.016, 0.4, shade("#b9a48c", 0.04 * r.integers(-4, 5)), SHINY)
    return dict(left=(-5, 0, 0.3, pi / 2), middle=(0, 0, 0.3, 0), right=(5, 0, 0.3, -pi / 2), seat_bench=(8.9, 0.95, -1.95, 0), doors=(0, 0, -2.5, 0), map=(3.6, 0, -0.9, -2.6))


@place((2.4, 3.4, 11.5), (0, 2.5, -3), 54, "indoor")
def museum(k):
    """A hall with a dinosaur skeleton, statues, vases under glass, paintings and velvet ropes."""
    room(k, 22, 11, 7.6, "#c9d0c2", "#8a9a86", floor="floor", paper=False)
    P.dinosaur(k.m, k.at(-0.4, 0, -3.4), s=0.95)
    P.statue(k.m, k.at(-8.6, 0, -3.8), 0.3)
    P.statue(k.m, k.at(8.7, 0, -4.2), -0.3, colour="#cdb79a")
    for i, (x, y, w, h) in enumerate(((-7.0, 4.9, 1.9, 1.5), (-4.2, 5.3, 1.7, 1.3), (6.4, 5.0, 1.9, 1.5), (3.9, 5.5, 1.5, 1.2))):
        _frame(k, x, y, -5.42, w, h, i)
        k.box(x + w / 2 + 0.4, y - h / 2, -5.42, 0.3, 0.2, 0.03, CREAM)
        k.path([(x, y + h / 2 + 0.2, -5.4), (x, y + h / 2 + 0.45, -5.2), (x, y + h / 2 + 0.4, -5.05)], 0.025, GOLD, SHINY, bend=True)
        k.rod((x - 0.35, y + h / 2 + 0.38, -5.03), (x + 0.35, y + h / 2 + 0.38, -5.03), 0.055, GOLD, SHINY)
    k.box(0, 6.55, -5.4, 5.2, 0.8, 0.08, "#4a5a48")
    k.label(0, 6.55, -5.35, 4.9, 0.64, "ДАВНІЙ СВІТ", "#4a5a48")
    for i, (x, z) in enumerate(((5.4, -2.6), (7.4, -1.4), (-6.2, -1.8))):  # things under glass
        g = k.sub(x, 0, z)
        g.box(0, 0.08, 0, 1.25, 0.16, 1.25, "#6d6a70")
        g.box(0, 0.65, 0, 1.05, 1.1, 1.05, "#f0ece2")
        g.box(0, 0.65, 0.535, 0.6, 0.26, 0.02, GOLD, SHINY)
        g.label(0, 0.65, 0.55, 0.55, 0.2, ("КОРОНА", "ВАЗА", "ЗОЛОТО")[i], GOLD)
        g.box(0, 1.23, 0, 1.2, 0.08, 1.2, "#6d6a70")
        for a in (-0.55, 0.55):
            for b in (-0.55, 0.55):
                g.rod((a, 1.25, b), (a, 2.55, b), 0.018, STEEL, SHINY, 7)
            g.rod((a, 2.55, -0.55), (a, 2.55, 0.55), 0.018, STEEL, SHINY, 7)
            g.rod((-0.55, 2.55, a), (0.55, 2.55, a), 0.018, STEEL, SHINY, 7)
        for q in (-0.25, 0.0):
            g.rod((q - 0.15, 1.9, 0.56), (q + 0.1, 2.3, 0.56), 0.008, WHITE, GLOW, 4)
        if i == 0:
            g.soft(0, 1.36, 0, 0.75, 0.2, 0.75, "#8f3a4a", CLOTH, e=0.6)
            P.crown(g.m, g.at(0, 1.46, 0), s=1.0)
        elif i == 1:
            P.vase(g.m, g.at(0, 1.27, 0), s=0.72)
        else:
            P.chest(g.m, g.at(0, 1.27, 0), s=0.48, open=0.7)
        g.solid(0, 0, 1.25, 1.25, 1.25, name="showcase")
    P.vase(k.m, k.at(-9.6, 0, -1.4), s=1.25, colour="#3f6f8a")
    P.globe(k.m, k.at(9.6, 0, -1.8), s=1.5)
    posts = [(-4.2, -1.6), (-2.0, -1.45), (0.2, -1.45), (2.4, -1.45), (4.0, -1.7)]
    for x, z in posts:
        k.turn(x, 0, z, [0.001, 0.24, 0.24, 0.06, 0.045, 0.045, 0.09, 0.001], [0, 0, 0.05, 0.1, 0.2, 1.15, 1.22, 1.32], GOLD, SHINY, n=21)
        k.solid(x, z, 0.35, 0.35, 1.3, name="rope post")
    for (a, b), (c, d) in zip(posts, posts[1:]):
        k.path([(a, 1.12, b), ((a + c) / 2, 0.78, (b + d) / 2 + 0.05), (c, 1.12, d)], 0.055, "#a9283a", CLOTH, bend=True)
    for x in (-10.2, -2.8, 2.6, 10.2):  # half columns on the wall
        k.turn(x, 0, -5.4, [0.55, 0.55, 0.4, 0.36, 0.42, 0.55, 0.55], [0, 0.4, 0.6, 6.4, 6.6, 7.0, 7.3], "#e4e6da", SHINY, n=25)
        for i in range(7):
            a = i * pi / 6
            k.rod((x + 0.38 * cos(a), 0.7, -5.4 + 0.38 * sin(a)), (x + 0.36 * cos(a), 6.3, -5.4 + 0.36 * sin(a)), 0.035, "#d3d6c8", n=7)
    c = k.sub(9.6, 0, 1.3, -pi / 2)  # a padded bench by the right wall
    c.soft(0, 0.82, 0, 2.4, 0.28, 0.9, "#8f3a4a", CLOTH, e=0.4)
    for x in (-0.95, 0.95):
        for z in (-0.3, 0.3):
            c.turn(x, 0, z, [0.05, 0.08, 0.05, 0.09], [0, 0.2, 0.4, 0.7], GOLD, SHINY, n=11)
    for i in range(7):
        c.ball(-0.9 + 0.3 * i, 0.965, 0, (0.04, 0.015, 0.04), GOLD, SHINY, n=9, rows=6)
    c.solid(0, 0, 2.4, 0.9, 0.95, name="padded bench")
    for i in range(56):  # a border in the floor
        x = -10.4 + 0.38 * i
        k.box(x, 0.01, 3.0, 0.26, 0.012, 0.26, ("#8a5a4a", "#c9a86a")[i % 2], SHINY, R=rot(pi / 4))
    for z in (2.65, 3.35):
        k.box(0, 0.01, z, 21, 0.012, 0.08, "#8a5a4a", SHINY)
    r = np.random.default_rng(8)
    for i in range(24):  # old bones and shells on the plinth
        k.soft(r.uniform(-3.2, 2.4), 0.47, r.uniform(-3.1, -2.6), 0.18, 0.08, 0.12, shade("#cbb58f", r.uniform(-0.2, 0.3)), R=rot(r.uniform(0, 3)), e=0.8, n=9, rows=6)
    for x in (-7, 0, 7):  # skylights
        k.box(x, 7.52, -1.2, 4.2, 0.08, 2.2, "#dff2ff", GLOW)
        for i in range(5):
            k.box(x - 2.1 + 1.05 * i, 7.47, -1.2, 0.08, 0.08, 2.3, WHITE)
        for z in (-2.3, -1.2, -0.1):
            k.box(x, 7.47, z, 4.3, 0.08, 0.08, WHITE)
    _socket(k, 1.4, 0.7, -5.44)
    return dict(left=(-5, 0, 0.9, pi / 2), middle=(0, 0, 0.9, 0), right=(5, 0, 0.9, -pi / 2), dinosaur=(0, 0, -0.5, pi), crown=(5.4, 0, -0.9, pi), seat_bench=(9.6, 0.97, 1.3, -pi / 2))


__all__ = "embankment funfair building_site gas_station farm castle mountains moon hospital library gym garage bathroom theatre metro museum".split()
