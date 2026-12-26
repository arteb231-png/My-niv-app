"""The fourth part of the sets: services, travel, wild and fantastic places. Use them as places.NAME, like the rest."""

from math import cos, pi, sin

import numpy as np

from . import props as P
from .core import V, align, roll, rot, roundmesh, tilt
from .kit import BRICK, CEILING, CLOTH, GLASS, GLOW, LEAF, PLANKS, PLASTER, SHINY, SPACE, TILES, WATER, ink, shade
from .places import WALLS, _board, _bulbs, _land, _paper, _planter, _pots, _socket, _tree, _wall_shelf, building, ground, litter, place, radiator, room
from .places_more import GREY, STEEL, STONE, WALK, WHITE, _frame, _strip_light, _tiles
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD
from .props_extra import ORANGE, PINK, PURPLE, _buttons, _screen, _star5

FRONT = tilt(pi / 2)


def _put(k, name, x, y, z, yaw=0.0, s=1.0, **kw):
    """A prop of the catalogue at a point of the set."""
    getattr(P, name)(k.m, k.at(x, y, z), R=k.R @ rot(yaw), s=s, **kw)


def _dish(k, x, y, z, colour=WHITE, food=None, seed=0):
    """A plate with a meal, a fork, a knife, a glass."""
    q = k.sub(x, y, z)
    q.turn(0, 0, 0, [0.001, 0.15, 0.22, 0.225, 0.15, 0.001], [0, 0, 0.02, 0.03, 0.012, 0.012], colour, SHINY, n=25)
    if food:
        for i in range(4):
            q.ball(0.07 * cos(1.6 * i + seed), 0.04, 0.07 * sin(1.6 * i + seed), (0.06, 0.035, 0.05), (food, GREEN, GOLD, shade(food, 0.2))[i], CLOTH, n=11, rows=8)
    for d in (-1, 1):
        q.box(0.28 * d, 0.012, 0, 0.022, 0.012, 0.26, STEEL, SHINY)
        q.box(0.28 * d, 0.014, -0.12, 0.05, 0.014, 0.08, STEEL, SHINY)
    q.turn(0.3, 0, -0.25, [0.001, 0.05, 0.012, 0.012, 0.06, 0.065], [0, 0.005, 0.02, 0.14, 0.2, 0.32], "#dcecf2", GLASS, n=15)


def _cloth_table(k, x, z, r=0.75, colour=WHITE, top=RED, seed=0):
    """A round restaurant table with a hanging cloth, 1.6 high."""
    a = np.linspace(0, 2 * pi, 49)
    q = k.sub(x, 0, z)
    rows = [np.stack((v * np.cos(a), 0 * a + h, v * np.sin(a)), 1) for v, h in ((0.01, 1.6), (r, 1.6), (r + 0.02, 1.56))]
    rows += [np.stack(((r + 0.04 + 0.06 * v * np.sin(9 * a + seed)) * np.cos(a), 0 * a + 1.56 - 1.1 * v, (r + 0.04 + 0.06 * v * np.sin(9 * a + seed)) * np.sin(a)), 1) for v in np.linspace(0.1, 1, 6)]
    q.sheet(np.stack(rows), colour)
    c = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]]) * r * 0.62
    q.box(0, 1.606, 0, 2 * c[1, 0], 0.012, 2 * c[1, 0], top, CLOTH, rot(0.78))
    q.turn(0, 0, 0, [0.001, 0.4, 0.42, 0.08, 0.08], [0, 0, 0.05, 0.12, 1.5], IRON, SHINY, n=21)
    q.solid(0, 0, 1.5 * r, 1.5 * r, 1.6, name="table")


def _curtain(k, x, y, z, w, h, colour, folds=9, R=None):
    """Hanging cloth, the place is its top middle."""
    q = k.sub(x, y, z, R=R)
    u, v = np.meshgrid(np.linspace(-0.5, 0.5, 8 * folds + 1), np.linspace(0, 1, 6))
    q.sheet(np.stack((w * u, -h * v, 0.09 * np.sin(2 * pi * folds * u) * (0.6 + 0.4 * v)), 2), colour)
    q.rod((-w / 2 - 0.1, 0.02, 0), (w / 2 + 0.1, 0.02, 0), 0.04, GOLD, SHINY)
    for i in range(folds + 1):
        q.ball(w * (i / folds - 0.5), 0.02, 0, 0.06, GOLD, SHINY, n=9, rows=6)


def _sign(k, x, y, z, w, h, text, colour, frame=GOLD, R=None):
    """A framed board with letters."""
    q = k.sub(x, y, z, R=R)
    q.box(0, 0, 0, w + 0.24, h + 0.24, 0.08, frame, SHINY)
    q.box(0, 0, 0.03, w + 0.08, h + 0.08, 0.06, colour)
    q.label(0, 0, 0.066, w, h, text, colour)
    for a in (-1, 1):
        for b in (-1, 1):
            q.ball(a * (w / 2 + 0.07), b * (h / 2 + 0.07), 0.05, 0.035, shade(frame, 0.4), SHINY, n=8, rows=6)


def _books(k, x, y, z, w, seed=0, h=0.55, d=0.3):
    """A row of books that starts at x and is w long, every one in its own shade."""
    g = np.random.default_rng(seed)
    base = (RED, BLUE, GREEN, GOLD, TEAL, PURPLE, "#7a2430", "#c9782e", "#5a6a8a", CREAM)
    a = x
    while a < x + w - 0.05:
        t, b, c = g.uniform(0.07, 0.14), h * g.uniform(0.72, 1.0), shade(base[g.integers(10)], 0.09 * g.integers(-2, 3))
        k.box(a + t / 2, y + b / 2, z, t, b, d, c, CLOTH)
        k.box(a + t / 2, y + 0.78 * b, z + d / 2, 0.8 * t, 0.035, 0.012, GOLD, SHINY)
        k.box(a + t / 2, y + 0.2 * b, z + d / 2, 0.8 * t, 0.02, 0.012, GOLD, SHINY)
        a += t + 0.012


def _rail(k, x0, x1, z, h=1.05, colour=WOOD, step=0.28):
    """A low railing of turned posts along X."""
    n = round((x1 - x0) / step)
    for i in range(n + 1):
        k.turn(x0 + (x1 - x0) * i / n, 0.1, z, [0.05, 0.06, 0.03, 0.075, 0.03, 0.05], [0, 0.1 * h, 0.25 * h, 0.5 * h, 0.78 * h, 0.9 * h], shade(colour, 0.06 * (i % 3)), SHINY, n=11, round=True)
    for y, t in ((0.06, 0.12), (h, 0.1)):
        k.box((x0 + x1) / 2, y, z, x1 - x0 + 0.2, t, 0.2, colour, SHINY)
    k.solid((x0 + x1) / 2, z, x1 - x0 + 0.2, 0.25, h, name="railing")


def _chandelier(k, x, y, z, r=0.8, n=8, colour=GOLD):
    q = k.sub(x, y, z)
    q.rod((0, 0.2, 0), (0, 1.8, 0), 0.02, colour, SHINY)
    q.turn(0, -0.35, 0, [0.001, 0.06, 0.13, 0.06, 0.16, 0.05, 0.03], [0, 0.03, 0.12, 0.22, 0.36, 0.5, 0.7], colour, SHINY, n=21, round=True)
    for i in range(n):
        a = i * 2 * pi / n
        c, s = cos(a), sin(a)
        q.path([(0.08 * c, 0, 0.08 * s), (0.5 * r * c, -0.22, 0.5 * r * s), (r * c, 0.02, r * s)], 0.025, colour, SHINY, n=7, bend=True)
        q.turn(r * c, 0.02, r * s, [0.001, 0.07, 0.03, 0.03, 0.001], [0, 0.02, 0.03, 0.2, 0.2], CREAM, SHINY, n=11)
        q.path([(r * c, 0.21, r * s), (r * c, 0.28, r * s), (r * c, 0.38, r * s)], [0.02, 0.045, 0.003], "#ffe08a", GLOW, n=8)
        q.path([(r * c, 0, r * s), (0.55 * (r * c), -0.05, 0.55 * r * s), (0.1 * c, 0.35, 0.1 * s)], 0.012, "#dff0fa", SHINY, n=5, bend=True)
        q.ball(r * c, -0.1, r * s, (0.03, 0.06, 0.03), "#dff0fa", GLOW, n=8, rows=6)


def _stars(k, n=420, seed=5, low=-0.6):
    """Black space with stars all round."""
    u, w = np.meshgrid(np.linspace(0, 2 * pi, 49), np.linspace(-pi / 2, pi / 2, 25))
    k.sheet(np.stack((190 * np.cos(u) * np.cos(w), 190 * np.sin(w), 190 * np.sin(u) * np.cos(w)), 2), "#0b0d1a", SPACE)
    r = np.random.default_rng(seed)
    for i in range(n):
        a, b = r.uniform(-pi, pi), r.uniform(low, 1.3)
        k.ball(*(170 * V(sin(a) * cos(b), sin(b), -cos(a) * cos(b))), r.uniform(0.25, 0.7) * (1.7 if i % 17 == 0 else 1), ("#fffbe8", "#dfe9ff", "#ffe6c0")[i % 3], SPACE, n=6, rows=4)


def _rock_lump(k, x, y, z, a, b, c, colour, seed=0, n=21):
    """An uneven stone body."""
    q = roundmesh(n, 13)
    r = np.random.default_rng(seed).uniform(0, 6, 6)
    f = 1 + 0.13 * np.sin(3 * q[:, :, 0] + r[0]) * np.sin(4 * q[:, :, 1] + r[1]) + 0.1 * np.sin(5 * q[:, :, 2] + r[2] + 3 * q[:, :, 0])
    k.m.add((q * f[:, :, None] * V(a, b, c)) @ k.R.T + k.at(x, y, z), CLOTH, ink(colour))


# ---------- rooms ----------
@place((1.8, 3.4, 11), (0, 2.4, -2), 54, "indoor")
def restaurant(k, name="СМАЧНО"):
    """Tables with white cloths, a bar, a stage with a piano, chandeliers."""
    room(k, 17, 9, 5.8, "#7a2f3a", "#4a2a24", floor="boards", trim=GOLD)
    spots = {}
    for i, (x, z) in enumerate(((-6.0, -2.7), (-1.8, -3.1), (2.5, -2.7))):
        _cloth_table(k, x, z, seed=i, top=(RED, TEAL, GOLD)[i])
        for d in (-1, 1):
            _put(k, "chair", x + 1.62 * d, 0, z, -d * pi / 2, colour=DARKWOOD, seat=RED)
            spots[f"seat_{'abc'[i]}{'l' if d < 0 else 'r'}"] = (x + 1.62 * d, 0.97, z, -d * pi / 2)
            _dish(k, x + 0.42 * d, 1.615, z + 0.02, food=(RED, "#c9782e", "#e0a05a")[i], seed=i)
        _put(k, "candle", x, 1.61, z - 0.3, s=0.9)
        _put(k, "flowers", x + 0.05, 1.62, z - 0.5, n=5, w=0.2, d=0.15, s=0.7, seed=i)
    b = k.sub(6.4, 0, -2.7)  # the bar
    b.box(0, 0.85, 0, 3.0, 1.7, 0.8, DARKWOOD)
    b.box(0, 1.76, 0.03, 3.2, 0.12, 1.0, "#a5673a", SHINY)
    for i in range(5):
        b.box(-1.2 + 0.6 * i, 0.9, 0.41, 0.46, 1.2, 0.04, shade(DARKWOOD, 0.15))
        b.box(-1.2 + 0.6 * i, 0.9, 0.44, 0.3, 0.9, 0.03, shade(DARKWOOD, -0.15))
    b.rod((-1.45, 0.28, 0.62), (1.45, 0.28, 0.62), 0.04, GOLD, SHINY)
    b.solid(0, 0.05, 3.2, 1.1, 1.8, name="bar")
    _put(b, "coffee_machine", 0.75, 1.82, -0.1, s=0.75)
    _put(b, "cash_register", -0.9, 1.82, 0, s=0.8)
    for y in (2.6, 3.3, 4.0):
        b.box(0, y, -1.6, 2.9, 0.07, 0.36, DARKWOOD)
        for i in range(10):
            c = (GREEN, "#7a2f3a", GOLD, "#8fc6d6", "#b5622e")[(i * 3 + int(7 * y)) % 5]
            b.turn(-1.28 + 0.28 * i, y + 0.04, -1.6, [0.001, 0.08, 0.085, 0.08, 0.03, 0.03, 0.001], [0, 0, 0.02, 0.26, 0.36, 0.5, 0.5], c, SHINY, n=13)
            b.box(-1.28 + 0.28 * i, y + 0.17, -1.515, 0.09, 0.12, 0.008, CREAM)
    b.box(0, 3.3, -1.75, 3.0, 1.9, 0.05, "#c9b8a8", SHINY)
    for x in (5.3, 7.4):
        _put(k, "stool", x, 0, -1.45, colour=RED, h=1.05)
    for i, x in enumerate((-6.5, -3.6, -0.5, 2.3)):
        _frame(k, x, 3.9, -4.42, 1.4, 1.0, i)
        k.path([(x + 1.45, 3.1, -4.4), (x + 1.45, 3.2, -4.1), (x + 1.45, 3.35, -4.1)], 0.03, GOLD, SHINY)
        k.turn(x + 1.45, 3.35, -4.1, [0.18, 0.12, 0.1], [0, 0.22, 0.3], "#ffd98a", GLOW, n=17)
    _sign(k, -3.6, 5.0, -4.4, 2.2, 0.42, name, "#4a2a24")
    for x in (-5.6, 0.4, 6.0):
        _chandelier(k, x, 4.6, -1.6, 0.6)
    _put(k, "plant", -7.8, 0, -0.9, h=2.2)
    _put(k, "rug", 0, 0.0, 0.7, w=7, d=2.4, colours=("#7a2f3a", GOLD, "#4a2a24"))
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(4.4, 0, 0, -pi / 2), waiter=(4.2, 0, -2.0, -0.5), **spots)


@place((1.8, 3.6, 11.5), (0, 2.6, -3), 54, "indoor")
def cinema(k, view="screen", text="КІНО"):
    """view="screen": rows of seats from behind and the bright screen; view="hall": the public looks at us, the projector's ray above them."""
    room(k, 17, 11, 6.2, "#5a3460", "#5a2a3a", floor="boards", trim="#8a5a2a", paper=False)
    spots = {}
    if view == "screen":
        k.box(0, 3.6, -5.32, 9.6, 3.9, 0.12, INK)
        k.box(0, 3.6, -5.24, 9.2, 3.5, 0.03, "#cfe6ff", GLOW)
        s = k.sub(0, 3.6, -5.21)  # the film: a rocket over hills
        s.box(0, -1.25, 0, 9.2, 1.0, 0.012, "#3f7a8a", GLOW)
        for i in range(7):
            s.ball(-4 + 1.33 * i, -1.0, 0.0, (0.95 if 0 < i < 6 else 0.55, 0.55 + 0.2 * (i % 3), 0.012), ("#5a9a8a", "#4a8a9a", "#6aaa8a")[i % 3], GLOW, n=25, rows=13)
        s.ball(3.0, 0.9, 0, (0.55, 0.55, 0.014), "#ffd98a", GLOW)
        q = s.sub(-0.6, 0.35, 0.02, R=roll(-0.5))
        q.ball(0, 0, 0, (0.32, 0.85, 0.02), WHITE, GLOW)
        q.path([(0, 0.55, 0.02), (0, 0.95, 0.02)], [0.22, 0.01], RED, GLOW, n=9)
        q.ball(0, 0.15, 0.03, (0.15, 0.15, 0.02), "#3f8fd0", GLOW, n=17, rows=9)
        for d in (-1, 1):
            q.path([(0.25 * d, -0.4, 0.01), (0.55 * d, -0.95, 0.01)], [0.16, 0.02], RED, GLOW, n=7)
        q.path([(0, -0.8, 0.0), (0, -1.6, 0.0)], [0.2, 0.01], "#ff9a2e", GLOW, n=9)
        for i in range(9):
            s.ball(-4 + i, 1.2 + 0.3 * sin(3 * i), 0.01, 0.035, "#ffffff", GLOW, n=8, rows=5)
        for x in (-5.5, 5.5):
            _curtain(k, x, 5.7, -5.1, 2.0, 5.5, "#a5262e", 7)
        _curtain(k, 0, 6.0, -5.0, 12, 0.75, "#a5262e", 30)
        k.box(0, 0.45, -4.9, 12, 0.9, 0.7, "#4a2a24")
        for i in range(24):
            k.box(-5.75 + 0.5 * i, 0.45, -4.53, 0.44, 0.8, 0.03, shade("#5a3428", 0.06 * (i % 3)))
            k.ball(-5.75 + 0.5 * i, 0.98, -4.6, 0.05, "#ffd98a", GLOW, n=9, rows=6)
        k.solid(0, -4.9, 12, 0.8, 1.0, name="stage")
        turn = pi
    else:
        k.box(0, 4.9, -5.36, 1.5, 0.8, 0.12, GOLD, SHINY)
        k.box(0, 4.9, -5.3, 1.25, 0.55, 0.05, "#fff8dc", GLOW)
        for i in range(60):
            u = (i * 0.618) % 1
            k.ball(3.0 * u * sin(5 * i), 4.95 + 0.7 * u * cos(7 * i), -5 + 9 * u, 0.012, "#fff8dc", GLOW, n=6, rows=4)
        for i in range(6):
            for j in range(3):  # soft panels on the wall
                if abs(-7.0 + 2.8 * i) > 1:
                    k.soft(-7.0 + 2.8 * i, 1.0 + 1.5 * j, -5.35, 2.6, 1.4, 0.2, shade("#7a2f4a", 0.06 * ((i + j) % 3)), CLOTH, e=0.3)
        turn = 0.0
    for z, m in ((-2.75, 1.0),) if view == "hall" else ((-3.0, 1.0),):
        for d in (-1, 1):
            _put(k, "cinema_seat", 3.6 * d, 0, z, turn, n=4)
            for i in range(4):
                x = 3.6 * d + (i - 1.5) * 1.35
                spots[f"seat_{'l' if d < 0 else 'r'}{i + 1}"] = (x, 0.97, z + 0.12 * cos(turn), turn)
    for s_ in (-1, 1):
        q = k.sub(8.35 * s_, 0, -1.5, -s_ * pi / 2)
        for i in range(3):
            q.box(-2.4 + 2.2 * i, 3.4, 0.05, 1.2, 1.9, 0.08, GOLD, SHINY)
            q.box(-2.4 + 2.2 * i, 3.4, 0.1, 1.05, 1.7, 0.03, (BLUE, RED, "#2f6a5a")[i], CLOTH)
            q.label(-2.4 + 2.2 * i, 2.85, 0.125, 0.95, 0.3, ("ЗОРІ", "ТАЄМНИЦЯ", "ДРАКОН")[i], (BLUE, RED, "#2f6a5a")[i])
            _star5(q, -2.4 + 2.2 * i, 3.65, 0.13, 0.33, GOLD)
            q.turn(-1.3 + 2.2 * i, 3.6, 0.2, [0.2, 0.1, 0.2], [-0.3, 0, 0.3], "#ffcf8a", GLOW, n=17)
    k.box(-7.2, 0.8, -0.6, 1.7, 1.6, 0.9, RED, SHINY)
    for i in range(8):
        k.box(-7.95 + 0.213 * i, 0.7, -0.14, 0.1, 1.3, 0.02, WHITE, SHINY)
    k.box(-7.2, 1.58, -0.6, 1.85, 0.08, 1.0, GOLD, SHINY)
    k.solid(-7.2, -0.6, 1.85, 1.0, 1.7, name="snack bar")
    _sign(k, -7.2, 0.95, -0.12, 1.3, 0.34, "ПОПКОРН", RED)
    _put(k, "popcorn", -7.3, 1.62, -0.6, s=1.3)
    _put(k, "popcorn", -6.8, 1.62, -0.5, 0.4, s=1.1)
    for i, c in enumerate((BLUE, GREEN, ORANGE)):
        _put(k, "drink", -7.85 + 0.2 * i, 1.62, -0.35 - 0.1 * i, kind="soda", colour=c, s=0.8)
    _put(k, "film_projector", 7.4, 0, -0.5, pi + 0.35, t=0.4)
    for i in range(10):
        for j in range(3):
            k.ball(-7.6 + 1.7 * i, 6.1, -3.8 + 2.2 * j, (0.09, 0.05, 0.09), "#ffd98a", GLOW, n=11, rows=7)
    k.box(0, 0.012, 0.4, 16, 0.02, 2.0, "#7a2430", CLOTH)
    for z in (-0.5, 1.3):
        k.box(0, 0.018, z, 16, 0.024, 0.1, GOLD, CLOTH)
        for i in range(40):
            _star5(k, -7.8 + 0.4 * i, 0.024, z + 0.16 * (1 if z < 0 else -1), 0.06, shade(GOLD, 0.08 * (i % 5) - 0.16), CLOTH, R=tilt(-pi / 2), thick=0.05)
    g = np.random.default_rng(1)
    for i in range(130):  # spilled popcorn, tickets
        x, z = g.uniform(-7, 7), g.uniform(-2.2, 2.6)
        k.ball(x, 0.05, z, (0.045, 0.035, 0.04), shade("#fff0c0", 0.1 * g.integers(-2, 3)), CLOTH, n=7, rows=5)
        if i % 9 == 0:
            k.box(x + 0.3, 0.03, z, 0.26, 0.01, 0.12, (GOLD, PINK, "#8fc6d6", "#a9d08a")[i % 4], CLOTH, rot(i))
    _sign(k, -7.2, 5.3, -5.35, 1.0, 0.32, "ВИХІД", "#1f6a3a", WHITE)
    _sign(k, 7.2, 5.3, -5.35, 1.0, 0.32, text, "#a5262e")
    for i in range(14):  # a garland of ticket stubs of all colours over the snack bar
        k.box(-7.95 + 0.115 * i, 1.72 + 0.03 * sin(2 * i), -1.05, 0.09, 0.16, 0.012, shade((RED, TEAL, GOLD, PURPLE, GREEN, BLUE, PINK)[i % 7], 0.16 if i > 6 else -0.12), CLOTH, roll(0.2 * sin(3 * i)))
    for i in range(12):  # a row of lamps along each step of the aisle
        k.ball(-7.2 + 1.3 * i, 0.05, -1.0, (0.09, 0.04, 0.09), shade(("#ffd98a", "#ffb07a")[i % 2], 0.09 * (i % 6) - 0.2), GLOW, n=11, rows=7)
    return dict(left=(-5, 0, 0.4, pi / 2), middle=(0, 0, 0.4, 0), right=(5, 0, 0.4, -pi / 2), **spots)


@place((1.8, 3.4, 11), (0, 2.4, -2), 54, "indoor")
def laboratory(k, t=0.0):
    """Benches with flasks, a fume of green, a control panel, a robot, a tank, a board of formulas."""
    room(k, 17, 9, 5.7, "#dbe6ea", "#a9c4cc", floor="tiles", trim=WHITE, paper=False)
    for x, w in ((-5.0, 4.6), (0.6, 4.0)):
        q = k.sub(x, 0, -2.9)
        q.box(0, 1.55, 0, w, 0.1, 1.2, "#2f3a46", SHINY)
        n = round(w / 0.9)
        for i in range(n):
            a = -w / 2 + w * (i + 0.5) / n
            q.box(a, 0.78, 0, w / n - 0.04, 1.44, 1.0, WHITE, SHINY)
            for j in range(3):
                q.box(a, 0.3 + 0.47 * j, 0.51, w / n - 0.12, 0.4, 0.03, "#c9dbe2", SHINY)
                q.box(a, 0.4 + 0.47 * j, 0.54, 0.2, 0.03, 0.03, STEEL, SHINY)
        q.solid(0, 0, w, 1.2, 1.6, name="bench")
    _put(k, "chemistry", -5.9, 1.6, -2.9, t=0.4)
    _put(k, "microscope", -3.9, 1.6, -2.8, 0.3, s=1.2)
    _put(k, "chemistry", 1.4, 1.6, -3.0, 0.1, t=1.3, s=0.9)
    _put(k, "potion", -0.3, 1.6, -2.7, colour="#f06ab0", s=1.1)
    _put(k, "potion", -0.75, 1.6, -2.95, colour="#5fc8e0")
    _put(k, "laptop", 0.35, 1.6, -2.65, text="H2O")
    _put(k, "control_panel", 6.0, 0, -3.3, w=3.6, t=0.7)
    _put(k, "robot", 3.6, 0, -2.2, -0.2, t=0.4, wave=0.7)
    _put(k, "blackboard", -5.2, 2.55, -4.42, text="E = mc²", line="дослід 42", w=3.8, h=1.9)
    g = k.sub(-1.35, 0, -4.0)  # a tank with something green
    g.turn(0, 0, 0, [0.001, 0.62, 0.65, 0.6, 0.55], [0, 0, 0.1, 0.4, 0.5], IRON, SHINY, n=33)
    g.turn(0, 0.5, 0, [0.52, 0.52], [0, 2.7], "#8ff0b0", GLOW, n=33)
    g.turn(0, 3.2, 0, [0.55, 0.62, 0.62, 0.3, 0.001], [0, 0.03, 0.3, 0.45, 0.45], IRON, SHINY, n=33)
    for i in range(4):
        a = i * pi / 2 + 0.78
        g.rod((0.56 * cos(a), 0.4, 0.56 * sin(a)), (0.56 * cos(a), 3.3, 0.56 * sin(a)), 0.035, STEEL, SHINY)
    for i in range(12):
        g.ball(0.5 * sin(2.4 * i), 0.7 + 0.2 * i, 0.5 * abs(cos(2.4 * i)) + 0.03, 0.03 + 0.012 * (i % 3), WHITE, GLOW, n=9, rows=6)
    g.ball(0, 1.7, 0.38, (0.2, 0.26, 0.17), "#3f9a5a", SHINY)
    for s in (-1, 1):
        g.ball(0.08 * s, 1.78, 0.54, (0.05, 0.06, 0.03), WHITE, SHINY, n=13, rows=9)
        g.ball(0.08 * s, 1.78, 0.57, 0.022, INK, n=8, rows=6)
        g.path([(0.12 * s, 1.5, 0.42), (0.2 * s, 1.25, 0.46), (0.1 * s, 1.05, 0.46)], [0.05, 0.035, 0.01], "#3f9a5a", SHINY, n=8, bend=True)
    g.solid(0, 0, 1.3, 1.1, 3.6, name="tank")
    for i in range(3):  # pipes under the ceiling
        k.path([(-8.4, 5.3 - 0.22 * i, -4.2), (3.0 + i, 5.3 - 0.22 * i, -4.2), (3.0 + i, 4.2, -4.3), (3.0 + i, 3.4, -4.35)], 0.07, (STEEL, GOLD, "#8fc6d6")[i], SHINY)
        for x in range(8):
            k.can(-7.6 + 1.3 * x, 5.24 - 0.22 * i, -4.2, 0.1, 0.12, (GREY, RED, TEAL)[i], SHINY, n=11)
    w = k.sub(0.9, 3.2, -4.4)
    for j in range(2):
        w.box(0, 0.85 * j, 0.15, 2.6, 0.06, 0.4, STEEL, SHINY)
        for i in range(8):
            c = (RED, "#5fc8e0", GOLD, "#8ff05a", "#f06ab0", PURPLE, TEAL, ORANGE)[(i + 3 * j) % 8]
            w.turn(-1.12 + 0.32 * i, 0.85 * j + 0.03, 0.15, [0.001, 0.09, 0.1, 0.1, 0.04, 0.045, 0.001], [0, 0, 0.02, 0.25, 0.33, 0.42, 0.42], c if i % 3 else CREAM, SHINY, n=15)
            w.box(-1.12 + 0.32 * i, 0.85 * j + 0.15, 0.255, 0.11, 0.1, 0.008, WHITE)
    for x in (-4.6, 0.6, 5.6):
        _strip_light(k, x, 5.0, -1.4)
    _put(k, "stool", -4.6, 0, -1.1, colour=TEAL)
    _put(k, "stool", 1.4, 0, -1.1, colour=TEAL)
    _paper(k, 3.0, 2.6, -4.44, 0.6, 0.8, CREAM, 1, 0.04)
    _socket(k, -2.4, 1.9, -4.46)
    _put(k, "fire_extinguisher", 7.9, 0, -1.6, -0.5)
    g_ = np.random.default_rng(5)
    for i in range(3):  # notes on the wall and books on the bench
        _paper(k, -7.7 + 0.7 * i, 4.5, -4.44, 0.5, 0.62, (CREAM, "#dcefff", "#fbe9c8")[i], i % 2, 0.05 * sin(5 * i))
    _books(k, -6.95, 1.6, -3.3, 0.9, 2)
    _books(k, 1.9, 1.6, -3.25, 0.6, 4)
    for i in range(6):
        _buttons(k, -7.2 + 2.2 * i, 5.42, -4.4, 2, 1, 0.2, 0.05, kind=GLOW)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), seat_a=(-4.6, 0.97, -1.1, pi), seat_b=(1.4, 0.97, -1.1, pi), panel=(6.0, 0, -1.7, pi))


@place((1.8, 3.4, 11), (0.2, 2.3, -2), 54, "indoor")
def police_station(k):
    """A detective's desk, a cell, a board with threads, files."""
    room(k, 17, 9, 5.7, "#8fa3b5", "#4a5f78", floor="floor", trim=CREAM, paper=False)
    c = k.sub(-5.6, 0, 0)  # the cell in the left corner
    _put(c, "cell_bars", 0, 0, -1.9, w=5.0, h=4.3, open=0.0)
    c.box(2.55, 2.15, -3.2, 0.2, 4.3, 2.5, "#7a8c9e", BRICK)
    c.solid(2.55, -3.2, 0.2, 2.5, 4.3, name="cell wall")
    c.box(0, 2.6, -4.42, 5.0, 5.0, 0.06, "#9aa7b2", BRICK)
    c.box(-0.8, 0.85, -3.85, 2.6, 0.14, 1.0, WOOD)
    for x in (-1.9, 0.3):
        c.box(x, 0.4, -3.85, 0.1, 0.8, 0.9, IRON)
    c.soft(-1.75, 1.03, -3.85, 0.5, 0.2, 0.7, WHITE, CLOTH, e=0.6)
    c.soft(-0.6, 0.98, -3.85, 1.7, 0.16, 0.95, "#8a8f9c", CLOTH, e=0.4)
    c.solid(-0.8, -3.85, 2.6, 1.0, 1.0, name="bunk")
    c.box(1.3, 3.4, -4.36, 1.1, 0.9, 0.05, "#bfe0f2", GLOW)
    for i in range(5):
        c.rod((0.88 + 0.21 * i, 2.95, -4.3), (0.88 + 0.21 * i, 3.85, -4.3), 0.03, IRON, SHINY)
    for i in range(11):
        c.box(-1.6 + 0.12 * (i % 6) + 0.1 * (i // 6), 2.6 - 0.4 * (i // 6), -4.37, 0.02, 0.26, 0.012, WHITE, R=roll(0.0 if i % 6 != 5 else 1.1))
    d = k.sub(1.6, 0, -2.5)  # the desk
    _put(d, "table", 0, 0, 0, w=3.2, d=1.4, colour=DARKWOOD)
    _put(d, "office_chair", 0, 0, -1.15, colour="#5a3a2a")
    _put(d, "desk_lamp", 1.2, 1.6, -0.3, -0.5, colour="#2f6a4a")
    _put(d, "laptop", 0.1, 1.6, 0.1, pi)
    _put(d, "cup", -1.2, 1.6, 0.2, colour=BLUE)
    for i in range(6):
        d.box(-1.05 + 0.02 * (i % 3), 1.63 + 0.045 * i, -0.35, 0.6, 0.04, 0.44, (GOLD, "#d9b98a", TEAL)[i % 3], CLOTH, rot(0.1 * sin(5 * i)))
    d.label(0.95, 1.72, 0.55, 0.7, 0.18, "СЛІДЧИЙ", DARKWOOD, R=tilt(-0.3))
    b = k.sub(2.2, 3.35, -4.4)  # the board with threads
    b.box(0, 0, 0, 4.0, 2.2, 0.08, "#b98a5a", CLOTH)
    for x, y, a, h in ((0, 1.12, 4.15, 0.12), (0, -1.12, 4.15, 0.12), (-2.03, 0, 0.12, 2.3), (2.03, 0, 0.12, 2.3)):
        b.box(x, y, 0.03, a, h, 0.12, DARKWOOD)
    pins = [(-1.5, 0.55), (-0.5, 0.65), (0.55, 0.5), (1.45, 0.6), (-1.2, -0.5), (-0.1, -0.35), (1.0, -0.55)]
    for i, (x, y) in enumerate(pins):
        b.box(x, y, 0.06, 0.62, 0.74, 0.015, WHITE, R=roll(0.08 * sin(4 * i)))
        b.box(x, y + 0.06, 0.07, 0.5, 0.48, 0.012, ("#8fb4c8", "#d8b08a", "#a9c4b0")[i % 3])
        b.ball(x, y + 0.02, 0.08, (0.13, 0.16, 0.012), ("#f0c49a", "#e0a878")[i % 2], n=17, rows=9)
        b.ball(x, y + 0.13, 0.085, (0.14, 0.08, 0.012), (INK, "#7a4a2c", GOLD)[i % 3], n=17, rows=8)
        b.ball(x, y + 0.34, 0.1, 0.035, RED, SHINY, n=9, rows=7)
    for i, j in ((0, 1), (1, 2), (2, 3), (0, 4), (4, 5), (5, 2), (5, 6), (6, 3)):
        b.rod((*np.add(pins[i], (0, 0.34)), 0.11), (*np.add(pins[j], (0, 0.34)), 0.11), 0.012, RED, CLOTH, 5)
    b.label(-0.05, -0.95, 0.07, 1.5, 0.28, "ХТО ЦЕ?", CREAM)
    for i, x in enumerate((5.4, 6.5, 7.6)):  # filing cabinets
        q = k.sub(x, 0, -4.0)
        q.box(0, 1.35, 0, 1.0, 2.7, 0.8, ("#5f7486", "#6b8092")[i % 2], SHINY)
        for j in range(4):
            y = 0.38 + 0.65 * j
            q.box(0, y, 0.41, 0.9, 0.58, 0.04, "#8297a8", SHINY)
            q.box(0, y - 0.05, 0.45, 0.3, 0.05, 0.05, STEEL, SHINY)
            q.box(0, y + 0.13, 0.435, 0.32, 0.14, 0.012, CREAM)
        q.solid(0, 0, 1.0, 0.85, 2.7, name="cabinet")
    for i in range(5):
        k.box(6.2 + 0.05 * (i % 2), 2.78 + 0.13 * i, -4.0, 0.8, 0.12, 0.6, (WOOD, "#d9b98a", TEAL)[i % 3], CLOTH, rot(0.07 * i))
    _put(k, "flag_stand", 7.6, 0, -2.5, h=3.6)
    _put(k, "chair", 3.95, 0, -2.3, -pi / 2 + 0.3)
    _put(k, "clock", 5.0, 4.9, -4.45)
    _put(k, "plant", 3.75, 0, -3.9, h=1.7)
    q = k.sub(8.35, 0, -0.2, -pi / 2)
    _sign(q, 0, 3.95, 0.05, 2.0, 0.4, "РОЗШУК", RED, CREAM)
    for i in range(6):
        q.box(-0.75 + 0.75 * (i % 3), 3.15 - 0.95 * (i // 3), 0.05, 0.62, 0.82, 0.02, CREAM)
        q.ball(-0.75 + 0.75 * (i % 3), 3.2 - 0.95 * (i // 3), 0.06, (0.17, 0.2, 0.015), ("#f0c49a", "#e0a878", "#f4d2b0")[i % 3], n=17, rows=9)
        q.box(-0.75 + 0.75 * (i % 3), 2.85 - 0.95 * (i // 3), 0.062, 0.45, 0.05, 0.01, INK)
    for x in (-5.0, 0.6, 5.4):
        _strip_light(k, x, 4.9, -1.4)
    q = k.sub(-1.35, 0, -4.2)  # shelves with cases
    for y in (0.1, 1.05, 2.0, 2.95):
        q.box(0, y, 0, 1.5, 0.07, 0.5, DARKWOOD)
    for x in (-0.75, 0.75):
        q.box(x, 1.75, 0, 0.08, 3.5, 0.5, DARKWOOD)
    for j, y in enumerate((0.14, 1.09, 2.04)):
        _books(q, -0.68, y, 0.02, 1.36, j, 0.7, 0.4)
    q.box(0, 3.45, 0, 1.6, 0.08, 0.55, DARKWOOD)
    _put(q, "trophy", -0.35, 3.49, 0, s=0.7)
    _put(q, "globe", 0.35, 3.49, 0, s=0.5)
    q.solid(0, 0, 1.6, 0.55, 3.5, name="shelves")
    for i in range(3):
        for j in range(4):  # evidence on the desk: photos and a map of steps
            d.box(0.3 + 0.2 * i + 0.03 * j, 1.612 + 0.004 * j, 0.4 - 0.12 * j, 0.17, 0.006, 0.12, (WHITE, "#8fb4c8", "#d8b08a", CREAM)[(i + j) % 4], R=rot(0.2 * sin(3 * i + j)))
    for i in range(20):  # rivets on the frame of the cell
        for y in (2.2, 4.2):
            c.ball(-2.4 + 0.25 * i, y, -1.79, 0.03, STEEL, SHINY, n=8, rows=5)
    q = k.sub(6.5, 4.05, -4.42)  # keys on hooks
    q.box(0, 0, 0, 2.4, 0.9, 0.07, WOOD)
    for i in range(16):
        x, y = -1.0 + 0.285 * (i % 8), 0.25 - 0.42 * (i // 8)
        q.rod((x, y, 0.02), (x, y, 0.12), 0.015, STEEL, SHINY, 6)
        q.path([(x + 0.045 * cos(a), y - 0.05 + 0.045 * sin(a), 0.09) for a in np.linspace(0, 2 * pi, 9)], 0.012, GOLD, SHINY, n=5)
        q.box(x, y - 0.17, 0.09, 0.022, 0.16, 0.015, GOLD, SHINY)
        q.box(x + 0.025, y - 0.23, 0.09, 0.04, 0.025, 0.015, GOLD, SHINY)
    c.box(1.7, 0.35, -4.1, 0.7, 0.7, 0.5, STEEL, SHINY)
    for i in range(24):  # bolts of the bunk and the wall
        c.ball(-2.0 + 0.105 * i, 0.85, -3.33, 0.022, STEEL, SHINY, n=7, rows=5)
    for i in range(40):  # the edge of the dado
        k.box(-2.9 + 0.28 * i, 1.95, -4.42, 0.2, 0.07, 0.04, shade("#6f86a0", 0.06 * (i % 4)), SHINY)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), cell=(-5.2, 0, -2.75, 0), seat_desk=(1.6, 1.0, -3.6, 0), seat_guest=(3.95, 0.97, -2.3, -pi / 2 + 0.3))


@place((1.8, 3.8, 11.8), (0, 2.8, -2), 54, "indoor")
def courtroom(k):
    """The judge's high bench, a witness stand, tables for both sides, flags, scales."""
    room(k, 17, 9.6, 6.4, "#d8c9a8", DARKWOOD, floor="boards", trim="#a5673a", paper=False)
    spots = {}

    def desk(x, z, w, h, y=0.0, d=0.9, n=4, name="desk"):
        q = k.sub(x, y, z)
        q.box(0, h / 2, 0, w, h, d, DARKWOOD)
        q.box(0, h + 0.05, 0.02, w + 0.2, 0.12, d + 0.22, "#a5673a", SHINY)
        q.box(0, 0.1, 0.03, w + 0.12, 0.2, d + 0.08, shade(DARKWOOD, -0.2))
        for i in range(n):
            a = -w / 2 + w * (i + 0.5) / n
            q.box(a, h / 2 + 0.05, d / 2 + 0.01, w / n - 0.16, h - 0.5, 0.05, "#8f5a36")
            q.box(a, h / 2 + 0.05, d / 2 + 0.04, w / n - 0.4, h - 0.75, 0.03, "#a5673a")
        q.solid(0, 0, w + 0.2, d + 0.2, h, name=name)
        return q

    k.box(0, 0.35, -3.7, 7.4, 0.7, 2.2, "#6a3f28")
    k.solid(0, -3.7, 7.4, 2.2, 0.7, name="podium")
    j = desk(0, -2.95, 5.2, 1.7, 0.7, 0.8, 5, "judge's bench")
    _put(j, "scales_of_justice", 1.7, 1.8, 0, s=1.0)
    j.box(-1.3, 1.85, 0.1, 0.5, 0.08, 0.4, DARKWOOD, SHINY)
    P.gavel(k.m, j.at(-1.3, 2.0, 0.1), R=k.R @ rot(0.5) @ tilt(1.45), s=0.95)
    for i in range(4):
        j.box(0.75, 1.86 + 0.08 * i, 0.05, 0.6, 0.07, 0.42, (RED, BLUE, "#2f6a4a", GOLD)[i], CLOTH, rot(0.08 * sin(5 * i)))
    j.label(0, 1.35, 0.5, 1.6, 0.3, "СУДДЯ", DARKWOOD)
    q = k.sub(0, 0.7, -4.2)  # the judge's chair
    q.soft(0, 1.95, -0.1, 1.3, 2.7, 0.25, "#7a2430", CLOTH, e=0.4)
    q.soft(0, 0.9, 0.2, 1.2, 0.24, 0.8, "#7a2430", CLOTH, e=0.4)
    for s in (-1, 1):
        q.box(0.68 * s, 1.7, -0.1, 0.12, 3.2, 0.2, DARKWOOD)
        q.ball(0.68 * s, 3.36, -0.1, 0.12, GOLD, SHINY)
    s_ = k.sub(0, 4.9, -4.68)  # an emblem: scales in a wreath
    s_.can(0, 0, 0, 0.85, 0.08, "#8f5a36", SHINY, R=FRONT, n=41)
    s_.can(0, 0, 0.05, 0.75, 0.06, GOLD, SHINY, R=FRONT, n=41)
    s_.box(0, 0, 0.14, 0.06, 0.8, 0.05, DARKWOOD, SHINY)
    s_.box(0, 0.32, 0.14, 0.9, 0.05, 0.05, DARKWOOD, SHINY)
    for d in (-1, 1):
        s_.turn(0.4 * d, -0.05, 0.16, [0.001, 0.17, 0.19], [0, 0.03, 0.09], DARKWOOD, SHINY, n=17, depth=0.4)
        for e in (-1, 1):
            s_.rod((0.4 * d, 0.32, 0.15), (0.4 * d + 0.16 * e, 0.04, 0.15), 0.012, DARKWOOD, n=5)
        _put(k, "flag_stand", 4.3 * d, 0, -4.0, h=4.6, colours=("#2f6fd0", "#f7cf2e"))
    w = desk(-5.9, -2.5, 1.9, 1.5, 0, 0.7, 3, "witness stand")
    P.microphone(k.m, w.at(0, 1.62, 0), stand=False, s=0.9)
    spots["witness"] = (-5.9, 0, -3.5, 0)
    k.label(-5.9, 0.98, -2.08, 0.9, 0.24, "СВІДОК", "#a5673a")
    t = k.sub(5.9, 0, -2.6)
    _put(t, "table", 0, 0, 0, w=3.0, d=1.3, colour=DARKWOOD)
    for d in (-1, 1):
        _put(t, "chair", 0.75 * d, 0, -1.05, colour=DARKWOOD, seat="#7a2430")
        spots[f"seat_{'a' if d < 0 else 'b'}"] = (5.9 + 0.75 * d, 0.97, -3.65, 0)
    for i in range(5):
        t.box(-0.95, 1.63 + 0.05 * i, 0, 0.55, 0.045, 0.4, (CREAM, "#d9b98a")[i % 2], CLOTH, rot(0.1 * i))
    _put(t, "bottle", 0.3, 1.6, 0.1, s=0.6)
    for x in (-7.4, 7.4):
        for i in range(1):
            _frame(k, x, 5.0, -4.74, 1.1, 1.4, i + (x > 0))
    for i, x in enumerate((-2.9, 2.9)):  # columns
        k.box(x, 0.25, -4.55, 0.9, 0.5, 0.5, CREAM)
        k.turn(x, 0.5, -4.5, [0.33, 0.33, 0.3, 0.28, 0.27, 0.36, 0.4], [0, 0.1, 0.16, 2.6, 5.2, 5.4, 5.6], CREAM, n=25)
        for a in range(9):
            b = a * pi / 8
            k.rod((x + 0.3 * cos(b), 0.7, -4.5 + 0.3 * sin(b)), (x + 0.28 * cos(b), 5.6, -4.5 + 0.28 * sin(b)), 0.03, shade(CREAM, -0.12), n=5)
    for x in (-5, 0, 5):
        _chandelier(k, x, 5.2, -1.0, 0.6, 8)
    k.box(0, 0.012, 0.4, 14, 0.02, 1.9, "#7a2430", CLOTH)
    for z in (-0.5, 1.3):
        k.box(0, 0.018, z, 14, 0.024, 0.08, GOLD, CLOTH)
    for d in (-1, 1):  # the barrier between the public and the court
        _rail(k, 2.3 if d > 0 else -4.4, 4.4 if d > 0 else -2.3, -1.45, 1.05, "#8f5a36", 0.21)
    for d in (-1, 1):  # law books behind the desks
        q = k.sub(6.6 * d, 0, -4.55)
        for y in (2.45, 3.15):
            q.box(0, y, 0, 2.3, 0.07, 0.36, DARKWOOD)
            _books(q, -1.1, y + 0.04, 0.02, 2.2, int(3 * y) + d, 0.55)
    for i in range(6):  # a panelled wall over the dado
        for d in (-1, 1):
            k.box(d * (1.0 + 0.3 * i), 2.3, -4.76, 0.24, 0.7, 0.04, shade("#8f5a36", 0.05 * (i % 4)), SHINY)
    g = np.random.default_rng(3)
    for i in range(36):  # carved dentils under the cornice, studs on the judge's chair
        for j in range(3):
            k.box(-8.2 + 0.47 * i, 5.72 - 0.12 * j, -4.72 + 0.03 * (2 - j), 0.3 - 0.06 * j, 0.1, 0.14, shade("#a5673a", 0.05 * ((i + j) % 4)), SHINY)
    for i in range(18):
        for d in (-1, 1):
            k.ball(0.57 * d, 1.45 + 0.13 * i, -4.16, 0.025, GOLD, SHINY, n=8, rows=5)
    for i in range(130):  # the woven border of the carpet
        k.box(-6.9 + 0.213 * (i % 65), 0.026, 0.4 + (0.72 if i < 65 else -0.72), 0.1, 0.01, 0.1, shade((GOLD, CREAM)[i % 2], 0.06 * (i % 5) - 0.12), CLOTH, rot(0.78))
    return dict(left=(-5, 0, 0.4, pi / 2), middle=(0, 0, 0.4, pi), right=(5, 0, 0.4, -pi / 2), judge=(0, 0.7, -3.75, 0), **spots)


@place((1.8, 3.6, 11.5), (0, 2.6, -2), 54, "indoor")
def bank(k, name="БАНК"):
    """Counters behind glass, a round vault door, gold, a guard's post, a queue rope."""
    room(k, 17, 9.4, 6.2, "#e6dcc6", "#a98f6a", floor="tiles", trim=GOLD, paper=False)
    c = k.sub(-4.2, 0, -2.7)
    c.box(0, 0.85, 0, 7.4, 1.7, 0.9, "#6a4a32")
    c.box(0, 1.75, 0.05, 7.6, 0.12, 1.15, "#d8d2c8", SHINY)
    for i in range(3):
        x = -2.4 + 2.4 * i
        c.box(x, 0.88, 0.46, 2.0, 1.25, 0.04, "#8a6242")
        c.box(x, 0.88, 0.49, 1.7, 0.95, 0.03, "#a9774e")
        for d in (-1, 1):
            c.rod((x + 1.05 * d, 1.8, 0), (x + 1.05 * d, 3.5, 0), 0.05, GOLD, SHINY)
        c.box(x, 3.5, 0, 2.3, 0.14, 0.2, GOLD, SHINY)
        c.box(x, 3.32, 0.0, 2.0, 0.28, 0.03, "#cfe8f0", GLASS)
        for j in range(5):
            c.rod((x - 0.8 + 0.4 * j, 2.55, 0), (x - 0.8 + 0.4 * j, 3.2, 0), 0.02, GOLD, SHINY, 7)
        c.box(x, 2.55, 0, 2.0, 0.05, 0.06, GOLD, SHINY)
        _sign(c, x, 3.8, 0.0, 1.1, 0.34, f"КАСА {i + 1}", "#2f6a4a")
        c.box(x - 0.45, 1.86, 0.15, 0.4, 0.1, 0.22, "#8fc49a", CLOTH)
        c.box(x - 0.45, 1.865, 0.15, 0.1, 0.11, 0.23, CREAM)
        c.can(x + 0.55, 1.81, 0.2, 0.1, 0.14, GOLD, SHINY, n=17)
    c.solid(0, 0.05, 7.6, 1.15, 3.5, name="counter")
    v = k.sub(3.6, 2.35, -4.5)  # the vault
    v.can(0, 0, 0, 2.05, 0.15, IRON, SHINY, R=FRONT, n=49)
    v.can(0, 0, 0.12, 1.85, 0.25, STEEL, SHINY, R=FRONT, n=49)
    v.can(0, 0, 0.36, 1.35, 0.1, "#aeb6c4", SHINY, R=FRONT, n=49)
    for i in range(16):
        a = i * pi / 8
        v.can(1.95 * cos(a), 1.95 * sin(a), 0.14, 0.09, 0.1, GOLD, SHINY, R=FRONT, n=11)
        v.can(1.6 * cos(a), 1.6 * sin(a), 0.36, 0.07, 0.07, GREY, SHINY, R=FRONT, n=11)
    for i in range(6):
        a = i * pi / 3
        v.rod((0, 0, 0.75), (0.75 * cos(a), 0.75 * sin(a), 0.75), 0.05, GOLD, SHINY)
        v.ball(0.75 * cos(a), 0.75 * sin(a), 0.75, 0.1, RED, SHINY, n=13, rows=9)
        v.box(1.0 * cos(a + 0.5), 1.0 * sin(a + 0.5), 0.47, 0.5, 0.1, 0.06, IRON, SHINY, roll(a + 0.5))
    v.can(0, 0, 0.44, 0.2, 0.4, GOLD, SHINY, R=FRONT, n=25)
    _screen(v, 2.55, 0.1, 0.1, 0.5, 0.35)
    _buttons(v, 2.55, -0.35, 0.1, 3, 3, 0.13, 0.045)
    k.solid(3.6, -4.2, 4.1, 1.0, 4.5, name="vault")
    _put(k, "gold_bars", 7.0, 0, -3.0, 0.2)
    _put(k, "safe", 7.1, 0, -0.9, -0.9, s=0.9, open=0.0)
    for i in range(4):  # the rope for the queue
        x = -7.2 + 2.0 * i
        k.turn(x, 0, -1.2, [0.001, 0.25, 0.27, 0.05, 0.045, 0.045, 0.09, 0.001], [0, 0, 0.04, 0.09, 0.2, 1.25, 1.32, 1.4], GOLD, SHINY, n=19)
        if i < 3:
            k.path([(x, 1.22, -1.2), (x + 0.5, 0.95, -1.2), (x + 1.0, 0.87, -1.2), (x + 1.5, 0.95, -1.2), (x + 2.0, 1.22, -1.2)], 0.05, "#a5262e", CLOTH, bend=True)
    k.solid(-4.2, -1.2, 6.5, 0.3, 1.4, name="rope")
    _sign(k, -4.2, 5.15, -4.6, 3.2, 0.62, name, "#2f6a4a")
    for x in (-8.0, 0.9, 6.4):
        k.turn(x, 0, -4.3, [0.42, 0.42, 0.34, 0.32, 0.3, 0.42, 0.46, 0.46], [0, 0.25, 0.35, 3, 5.3, 5.5, 5.55, 5.9], "#f2ead8", SHINY, n=29)
    for x in (-5, 0, 5):
        _chandelier(k, x, 5.0, -1.2, 0.7, 10)
    _put(k, "clock", 6.95, 4.6, -4.65, s=1.3)
    _put(k, "plant", 0.55, 0, -2.6, h=2.0)
    _put(k, "plant", -8.0, 0, -0.6, h=1.8)
    _put(k, "atm", 8.0, 0, 1.2, -pi / 2, s=0.95)
    for i in range(3):
        _paper(k, -7.4 + 0.75 * i, 4.35, -4.62, 0.6, 0.8, (CREAM, "#dcefff", "#fbe9c8")[i], i % 2, 0.02)
    for i in range(3):  # stacks of notes and folders on the counter, coins on trays
        x = -6.6 + 2.4 * i
        for j in range(5):
            k.box(x - 0.75, 1.84 + 0.045 * j, -2.35, 0.34, 0.04, 0.24, shade("#8fc49a", 0.08 * j - 0.16), CLOTH, rot(0.1 * sin(3 * j)))
            for m in range(4):
                k.can(x + 0.35 + 0.13 * j - 0.2, 1.81 + 0.03 * m, -2.3, 0.05, 0.026, shade(GOLD, 0.07 * m - 0.1), SHINY, n=13)
        _books(k, x - 0.6, 1.81, -3.0, 0.8, i, 0.4, 0.25)
    for i in range(17):  # a frieze of coins
        k.can(-8 + i, 5.72, -4.62, 0.2, 0.06, shade(GOLD, 0.06 * (i % 3)), SHINY, R=FRONT, n=19)
        k.box(-8 + i, 5.72, -4.54, 0.05, 0.22, 0.02, shade(GOLD, -0.3), SHINY)
    for i in range(12):
        k.ball(-7.6 + 0.62 * i, 1.82, -2.12, (0.05, 0.03, 0.05), GOLD, SHINY, n=9, rows=6)
    return dict(left=(-5, 0, 0.2, pi / 2), middle=(0, 0, 0.2, 0), right=(4.6, 0, 0.2, -pi / 2), cashier=(-4.2, 0, -3.75, 0), vault=(3.6, 0, -2.8, pi))


@place((2.0, 3.4, 9.5), (0, 2.2, -2), 56, "indoor")
def barbershop(k, name="БАРБЕР"):
    """Three mirrors with bulbs, red chairs, bottles, a striped pole."""
    room(k, 15, 8.6, 5.6, "#2f5f66", "#1f3f46", floor="tiles", trim=CREAM)
    spots = {}
    for i, x in enumerate((-4.4, -0.6, 3.2)):
        q = k.sub(x, 0, -4.2)
        q.box(0, 3.0, 0.02, 2.0, 2.4, 0.08, GOLD, SHINY)
        q.box(0, 3.0, 0.07, 1.78, 2.18, 0.03, "#b8d4de", SHINY)
        q.path([(-0.6, 2.3, 0.095), (0.1, 3.7, 0.095)], 0.02, WHITE, GLOW, n=5)
        q.path([(-0.3, 2.2, 0.095), (0.4, 3.6, 0.095)], 0.035, WHITE, GLOW, n=5)
        for j in range(6):
            for d in (-1, 1):
                q.ball(1.0 * d, 2.0 + 0.4 * j, 0.12, 0.075, "#ffe6a0", GLOW, n=13, rows=9)
        q.box(0, 1.55, 0.25, 2.6, 0.1, 0.65, "#e6dfd2", SHINY)
        q.box(0, 0.95, 0.2, 2.3, 1.05, 0.5, DARKWOOD)
        for d in (-1, 1):
            q.box(0.57 * d, 0.95, 0.46, 1.05, 0.9, 0.03, "#8f5a36")
            q.ball(0.15 * d, 1.0, 0.5, 0.04, GOLD, SHINY, n=11, rows=8)
        for j in range(6):
            c = (RED, "#5fc8e0", GOLD, TEAL, PINK, PURPLE)[(j + 2 * i) % 6]
            q.turn(-1.1 + 0.2 * j, 1.6, 0.12, [0.001, 0.06, 0.065, 0.06, 0.025, 0.03, 0.001], [0, 0, 0.02, 0.22 + 0.04 * (j % 3), 0.28 + 0.04 * (j % 3), 0.36 + 0.04 * (j % 3), 0.36 + 0.04 * (j % 3)], c, SHINY, n=13)
        q.turn(0.55, 1.6, 0.25, [0.001, 0.09, 0.1, 0.1], [0, 0, 0.02, 0.24], "#bfe0ea", GLASS, n=17)
        for j in range(5):
            q.rod((0.55, 1.62, 0.25), (0.55 + 0.09 * cos(1.3 * j), 2.0, 0.25 + 0.06 * sin(1.3 * j)), 0.013, (INK, RED, WHITE)[j % 3], n=6)
        q.soft(0.98, 1.66, 0.28, 0.4, 0.1, 0.35, WHITE, CLOTH, e=0.5)
        q.soft(0.98, 1.75, 0.28, 0.4, 0.1, 0.35, "#8fc6d6", CLOTH, e=0.5)
        q.solid(0, 0.2, 2.6, 0.7, 1.6, name="shelf")
        _put(k, "barber_chair", x, 0, -2.5, 0.25 - 0.2 * i)
        spots[f"seat_{'abc'[i]}"] = (x, 1.07, -2.45, 0.25 - 0.2 * i)
        _put(k, "ceiling_lamp", x, 5.6, -2.0, colour=GOLD, drop=1.3)
    _put(k, "barber_pole", 6.9, 0, -3.6, t=0.4, h=2.9)
    _sign(k, -0.6, 4.75, -4.2, 2.8, 0.5, name, "#1f3f46")
    s = k.sub(5.6, 0, -4.1)
    s.box(0, 2.6, 0, 1.4, 0.08, 0.45, WOOD)
    s.box(0, 3.4, 0, 1.4, 0.08, 0.45, WOOD)
    for i in range(10):
        s.soft(-0.55 + 0.27 * (i % 5), 2.75 + 0.8 * (i // 5), 0.05, 0.24, 0.22, 0.34, (WHITE, "#8fc6d6", RED)[i % 3], CLOTH, e=0.5)
    _put(k, "plant", 4.95, 0, -3.75, h=1.3)
    for i in range(3):
        _frame(k, -6.55, 2.2 + 1.25 * i, -4.24, 0.8, 0.75, i, "#c9ccd6")
    r = np.random.default_rng(3)
    for i in range(70):  # cut hair on the floor
        x, z = r.uniform(-5.5, 4.5), r.uniform(-2.6, -1.2)
        a = r.uniform(0, 6)
        k.path([(x, 0.015, z), (x + 0.07 * cos(a), 0.03, z + 0.07 * sin(a)), (x + 0.12 * cos(a + 0.7), 0.015, z + 0.12 * sin(a + 0.7))], [0.004, 0.012, 0.003], ("#4a2c22", GOLD, INK, "#a5522a")[i % 4], CLOTH, n=5)
    q = k.sub(-7.35, 0, -0.8, pi / 2)
    q.box(0, 3.2, 0.05, 2.6, 1.8, 0.08, GOLD, SHINY)
    q.box(0, 3.2, 0.1, 2.4, 1.6, 0.03, "#1f3f46")
    for i, (a, b) in enumerate((("СТРИЖКА", "300"), ("БОРОДА", "200"), ("ЧУБ", "150"))):
        q.label(-0.4, 3.65 - 0.45 * i, 0.12, 1.4, 0.36, a, "#1f3f46")
        q.label(0.75, 3.65 - 0.45 * i, 0.12, 0.6, 0.36, b, "#1f3f46")
    for i, x in enumerate((-4.4, -0.6, 3.2)):  # scissors, combs and magazines
        q = k.sub(x, 1.61, -3.7)
        for d in (-1, 1):
            q.rod((-0.3, 0.01, 0.0), (0.0, 0.01, 0.07 * d), 0.012, STEEL, SHINY, 6)
            q.path([(-0.37 + 0.05 * cos(a), 0.01, 0.05 * d + 0.05 * sin(a)) for a in np.linspace(0, 2 * pi, 13)], 0.011, (RED, INK, TEAL)[i], SHINY, n=6)
        q.box(0.3, 0.012, 0.03, 0.3, 0.02, 0.07, (INK, "#c98a4a", PINK)[i], SHINY)
    q = k.sub(5.6, 0, -2.6)
    q.box(0, 0.7, 0, 1.2, 0.08, 0.7, WOOD)
    for x in (-0.5, 0.5):
        q.box(x, 0.34, 0, 0.08, 0.68, 0.6, DARKWOOD)
    for i in range(9):
        q.box(-0.3 + 0.3 * (i % 3), 0.75 + 0.022 * (i // 3), 0.02 * i - 0.08, 0.34, 0.02, 0.44, shade((RED, GOLD, BLUE)[i % 3], 0.12 * (i // 3) - 0.1), CLOTH, rot(0.25 * sin(4 * i)))
    q.solid(0, 0, 1.2, 0.7, 0.8, name="magazine table")
    for i in range(8):
        k.box(-6.9 + 2.0 * i, 0.5, -4.2, 0.5, 0.2, 0.05, shade("#3f7a82", 0.07 * i - 0.2), SHINY)
    return dict(left=(-4.6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(4.8, 0, 0, -pi / 2), barber=(1.3, 0, -2.4, -0.9), **spots)


@place((2.0, 3.6, 11.5), (0, 2.4, -2.5), 54, "indoor")
def tv_studio(k, show="НОВИНИ", t=0.0):
    """A news desk before a wall of screens, three cameras, lamps on a grid."""
    ground(k.m, "floor", 26, 24, k.at(0, 0, 2))
    k.box(0, 4.3, -5.6, 26, 8.6, 0.2, "#1d2438", CEILING)
    k.box(0, 8.6, 4, 26, 0.2, 20, "#262e46", CEILING)
    k.solid(0, -5.6, 26, 0.3, 7, name="wall")
    k.box(0, 0.15, -3.3, 9.0, 0.3, 3.6, "#2b3a66", SHINY)
    k.box(0, 0.3, -1.52, 9.0, 0.05, 0.06, "#7ac8ff", GLOW)
    k.solid(0, -3.3, 9.0, 3.6, 0.3, name="podium")
    for i in range(6):
        for j in range(3):
            x, y = -4.0 + 1.6 * i, 1.6 + 1.35 * j
            k.box(x, y, -5.4, 1.54, 1.29, 0.16, INK, SHINY)
            if 1 <= i <= 4 and j > 0:
                k.box(x, y, -5.31, 1.5, 1.25, 0.02, "#2f6fd0", GLOW)
            else:
                _screen(k, x, y, -5.31, 1.46, 1.2, ("#7ac8ff", "#ffd257", "#ff7a9a", "#7af0a0")[(i + j) % 4], "#16284a", seed=i + 2 * j)
    g = k.sub(0, 3.65, -5.27)  # the globe on the wall
    g.ball(-1.9, 0, 0, (0.95, 0.95, 0.05), "#8ad0ff", GLOW, n=41, rows=25)
    for i in range(7):
        g.ball(-1.9 + 0.5 * sin(2.4 * i), 0.55 * cos(1.7 * i), 0.045, (0.28, 0.2, 0.02), "#4fb06a", GLOW, n=17, rows=9)
    _sign(g, 1.1, 0.3, 0.04, 3.2, 0.8, show, "#1d2f66", "#7ac8ff")
    _sign(g, 1.1, -0.65, 0.04, 1.8, 0.36, "НАЖИВО", RED, WHITE)
    d = k.sub(0, 0.3, -2.8)  # the desk: an arc
    a = np.linspace(pi * 0.16, pi * 0.84, 25)
    for r0, r1, y0, y1, c, kind in ((2.35, 2.35, 0, 1.45, "#e8ebf2", SHINY), (2.4, 2.4, 0.5, 0.62, "#ff5a4a", GLOW), (2.4, 2.4, 0.95, 1.0, "#7ac8ff", GLOW)):
        d.sheet([np.stack((r0 * np.cos(a), 0 * a + y, 1.05 * np.sin(a) - 0.4), 1) for y in (y1, y0)], c, kind)
    d.sheet([np.stack((r * np.cos(a), 0 * a + y, 0.45 * r * np.sin(a) - 0.4), 1) for r, y in ((1.4, 1.5), (2.5, 1.5), (2.52, 1.42), (2.4, 1.4))], "#2b3a66", SHINY)
    d.label(0, 1.2, 0.68, 1.3, 0.3, show, "#e8ebf2")
    d.solid(0, 0.3, 4.6, 0.55, 1.5, name="news desk")
    for s in (-1, 1):
        _put(d, "office_chair", 0.8 * s, 0, -1.15, colour="#5a6a8a")
        for i in range(3):
            d.box(0.8 * s, 1.51 + 0.008 * i, 0.28, 0.34, 0.008, 0.26, WHITE, R=rot(0.08 * i))
        d.path([(0.35 * s, 1.5, 0.3), (0.4 * s, 1.7, 0.22), (0.5 * s, 1.85, 0.12)], 0.018, INK, SHINY, bend=True)
        d.ball(0.51 * s, 1.87, 0.11, 0.05, INK, CLOTH, n=13, rows=9)
        _put(d, "cup", 1.35 * s, 1.5, 0.05, colour=RED, s=0.9)
    _put(k, "tv_camera", -7.0, 0, -0.9, pi - 1.15, s=1.0)
    _put(k, "tv_camera", 7.0, 0, -0.9, pi + 1.15)
    for x in (-7.6, 7.6):
        _put(k, "speaker", x, 0, -4.4, 0.4 if x < 0 else -0.4, h=2.8)
        _put(k, "plant", 0.78 * x, 0, -3.9, h=1.9)
    for z in (-3.5, 0.5):  # the lighting grid
        k.rod((-11, 6.4, z), (11, 6.4, z), 0.07, IRON, SHINY)
        k.rod((-11, 6.75, z), (11, 6.75, z), 0.05, IRON, SHINY)
        for i in range(22):
            k.rod((-10.5 + i, 6.4, z), (-10 + i, 6.75, z), 0.025, IRON, n=6)
        for i in range(7):
            x = -7.5 + 2.5 * i
            q = k.sub(x, 6.05, z, 0.2 * (3 - i) * (1 if z < 0 else 0.6), R=None)
            q.box(0, 0.2, 0, 0.5, 0.05, 0.12, INK)
            q.turn(0, 0, 0, [0.14, 0.2, 0.22, 0.28], [-0.35, -0.2, 0.15, 0.25], INK, SHINY, R=tilt(1.1), n=21)
            q.ball(0, -0.1, 0.22, (0.2, 0.16, 0.2), ("#fff3c8", "#ffe0f0", "#d8ecff")[i % 3], GLOW, n=17, rows=11)
            for s in (-1, 1):
                q.box(0.24 * s, -0.15, 0.3, 0.03, 0.4, 0.3, INK, R=tilt(0.5) @ roll(0.3 * s))
    q = k.sub(10.6, 0, -2.0, -0.7)  # the control table
    _put(q, "control_panel", 0, 0, 0, w=3.0, t=0.5)
    for i in range(6):
        k.path([(-7.0 + 0.15 * i, 0.03, -0.4), (-8.5 - 0.3 * i, 0.03, 1.0 + 0.2 * i), (-9.8, 0.03, -2 + 0.4 * i)], 0.03, (INK, "#3a4a66", RED)[i % 3], CLOTH, n=6, bend=True)
    _board(k, -9.3, -3.4, "ТИША!", "йде ефір", 0.6, RED)
    k.box(0, 0.012, 0.4, 0.5, 0.012, 0.08, "#fff3a0", CLOTH, rot(0.7))
    k.box(0, 0.013, 0.4, 0.5, 0.012, 0.08, "#fff3a0", CLOTH, rot(-0.7))
    for i in range(14):  # colour stripes under the screens
        k.box(-4.3 + 0.62 * i, 0.55, -5.36, 0.56, 0.45, 0.2, shade(("#2f6fd0", "#5a4fd0", "#d8508a")[i % 3], 0.09 * (i % 5) - 0.18), SHINY)
    return dict(left=(-4.4, 0, 0.4, pi / 2), middle=(0, 0, 0.4, 0), right=(4.4, 0, 0.4, -pi / 2), seat_a=(-0.8, 1.27, -3.9, 0), seat_b=(0.8, 1.27, -3.9, 0))


@place((2.0, 3.6, 11), (0, 2.5, -2), 54, "indoor")
def haunted_house(k):
    """Cobwebs, torn paper, a coffin, a fireplace, a portrait that looks, candles, a ghost."""
    room(k, 16, 9, 6.0, "#4a4460", "#3a2a38", floor="boards", trim="#5a4a5a", beams="#3a2620")
    r = np.random.default_rng(4)
    _put(k, "fireplace", -0.6, 0, -3.93, colour="#5a4a55", t=0.4)
    _put(k, "window", -5.2, 2.1, -4.46, w=2.0, h=2.6, scene="night", frame="#5a4a5a")
    _put(k, "window", 4.6, 2.1, -4.46, w=2.0, h=2.6, scene="night", frame="#5a4a5a")
    for x in (-5.2, 4.6):  # torn curtains and boards
        for s in (-1, 1):
            u, v = np.meshgrid(np.linspace(0, 1, 13), np.linspace(0, 1, 9))
            low = 2.9 + 0.35 * np.sin(9 * u + x) + 0.25 * np.sin(23 * u)
            k.sheet(np.stack((x + s * (0.75 + 0.55 * u), 4.95 - low * v, -4.2 + 0.07 * np.sin(20 * u)), 2), "#6a2f4a")
        k.rod((x - 1.45, 4.97, -4.2), (x + 1.45, 4.97, -4.2), 0.05, IRON, SHINY)
        k.box(x, 3.2, -4.33, 2.5, 0.26, 0.05, "#7a5a44", PLANKS, roll(0.35))
        k.box(x, 2.8, -4.3, 2.4, 0.24, 0.05, "#6a4a38", PLANKS, roll(-0.22))
    _put(k, "coffin", 4.6, 0, -2.4, pi / 2, open=0.55)
    _put(k, "skeleton", 7.1, 0, -3.5, -0.3, t=0.3, sway=0.6)
    _put(k, "bookshelf", -7.0, 0, -3.95, w=1.6, h=4.2, colour=DARKWOOD, seed=3)
    f = k.sub(-0.6, 4.4, -4.36)  # the portrait
    _frame(f, 0, 0, 0, 1.4, 1.1, 1, "#8a7440")
    for s in (-1, 1):
        f.ball(0.105 * s, 0.05, 0.1, (0.05, 0.045, 0.012), "#ffe27a", GLOW, n=11, rows=7)
        f.ball(0.105 * s, 0.05, 0.112, 0.018, INK, n=8, rows=5)
    P.cobweb(k.m, k.at(-7.9, 5.4, -4.2), R=k.R, r=1.7)
    P.cobweb(k.m, k.at(7.9, 5.4, -4.2), R=k.R @ roll(-pi / 2), r=1.6, spider=False)
    P.cobweb(k.m, k.at(2.2, 5.3, -4.3), R=k.R, r=1.0)
    _chandelier(k, 0.4, 4.7, -1.6, 0.8, 8, "#5a5060")
    for i in range(5):
        k.path([(0.4 + 0.8 * cos(1.2 * i), 4.7, -1.6 + 0.8 * sin(1.2 * i)), (0.4 + 0.5 * cos(1.2 * i + 0.4), 4.3, -1.6 + 0.5 * sin(1.2 * i + 0.4)), (0.4 + 0.8 * cos(1.2 * i + 1.2), 4.7, -1.6 + 0.8 * sin(1.2 * i + 1.2))], 0.008, WHITE, CLOTH, n=4, bend=True)
    _put(k, "table", -3.9, 0, -2.6, w=2.0, d=1.2, colour="#5a3a30")
    _put(k, "candle", -4.4, 1.6, -2.6, t=0.3)
    _put(k, "candle", -3.3, 1.6, -2.8, t=0.9, holder=False, h=0.25)
    _put(k, "crystal_ball", -3.8, 1.6, -2.4, s=0.85, t=0.5)
    _put(k, "potion", -3.05, 1.6, -2.35, s=0.8)
    _put(k, "chair", 1.9, 0, -3.0, -0.3, colour="#5a3a30", seat="#6a2f4a")
    _put(k, "pumpkin", -1.75, 0, -2.9, 0.2, t=0.3)
    _put(k, "pumpkin", 2.9, 0, -3.8, -0.3, t=0.2, r=0.4)
    for i in range(5):  # candles on the mantel are on the shelf of the fire place
        _put(k, "candle", -7.5 + 0.35 * (i % 3), 0.0 if i > 2 else 0.0, -1.9 + 0.3 * (i // 3) + 0.1 * (i % 2), holder=False, h=0.2 + 0.1 * (i % 3), t=0.3 * i)
    for i in range(26):  # loose boards and dust
        x, z = r.uniform(-7, 7), r.uniform(-3.4, 3)
        k.box(x, 0.02, z, r.uniform(0.1, 0.4), 0.02, 0.06, ("#6a4a38", "#8a6a52", "#4a3a44")[i % 3], PLANKS, rot(r.uniform(0, 3)))
    for i in range(9):  # cracks in the plaster
        x, y = -7.4 + 1.7 * i, r.uniform(2.4, 5)
        if -2.2 < x < 1.2 or abs(x + 5.2) < 1.3 or abs(x - 4.6) < 1.3:
            continue
        k.path([(x, y, -4.47), (x + 0.15, y - 0.3, -4.47), (x + 0.02, y - 0.5, -4.47), (x + 0.2, y - 0.9, -4.47)], [0.02, 0.016, 0.012, 0.003], "#2a2438", n=4)
    for i in range(4):  # bats
        b = k.sub(-3.0 + 1.9 * i, 5.0 - 0.3 * (i % 2), -2.4 - 0.4 * i, 0.3 * i)
        b.ball(0, 0, 0, (0.07, 0.1, 0.07), "#2a2438", SHINY, n=11, rows=8)
        for s in (-1, 1):
            b.sheet([[(0, 0.05, 0), (0.18 * s, 0.17, 0), (0.42 * s, 0.1, 0)], [(0, -0.05, 0), (0.16 * s, 0.0, 0), (0.36 * s, -0.08, 0)]], "#2a2438")
            b.ball(0.03 * s, 0.03, 0.065, 0.014, "#ffd84a", GLOW, n=7, rows=5)
            b.path([(0.03 * s, 0.08, 0), (0.045 * s, 0.15, 0)], [0.025, 0.003], "#2a2438", n=5)
    _put(k, "rug", 0, 0, 0.6, w=5, d=2.6, colours=("#5a2f4a", "#8a7440", "#3a2a48"))
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), coffin=(2.6, 0, -1.6, pi / 2), seat_chair=(1.9, 0.97, -3.0, -0.3))


@place((1.8, 3.6, 11.5), (0, 2.7, -2), 54, "indoor")
def wedding_hall(k):
    """An arch of flowers, white chairs, a tall cake, tables, a musician's corner."""
    room(k, 17, 9.4, 6.2, "#f4e6e6", "#e8cfd0", floor="boards", trim=WHITE)
    _put(k, "wedding_arch", 0, 0, -3.5, w=3.4, h=4.4)
    k.box(0, 0.012, -0.5, 1.9, 0.02, 7.0, WHITE, CLOTH)
    for s in (-1, 1):
        k.box(0.98 * s, 0.016, -0.5, 0.08, 0.024, 7.0, GOLD, CLOTH)
    r = np.random.default_rng(2)
    for i in range(90):
        k.ball(r.uniform(-1.1, 1.1), 0.03, r.uniform(-3.4, 3), (0.06, 0.01, 0.045), (PINK, "#e8708a", WHITE)[i % 3], CLOTH, rot(r.uniform(0, 3)), 8, 5)
    spots = {}
    for i, x in enumerate((-4.4, -3.1, 3.1, 4.4)):
        _put(k, "chair", x, 0, -2.3, 0.35 if x < 0 else -0.35, colour=WHITE, seat=PINK)
        spots[f"seat_{'abcd'[i]}"] = (x, 0.97, -2.3, 0.35 if x < 0 else -0.35)
        k.path([(x - 0.3, 1.9, -2.72), (x, 1.75, -2.8), (x + 0.3, 1.9, -2.72)], 0.05, PINK, CLOTH, n=8, bend=True)
    c = k.sub(6.6, 0, -2.6)  # the cake
    _cloth_table(c, 0, 0, 1.0, WHITE, PINK, 1)
    for i, (q, h, y) in enumerate(((0.72, 0.42, 1.62), (0.54, 0.4, 2.04), (0.37, 0.38, 2.44), (0.21, 0.34, 2.82))):
        c.can(0, y, 0, q, h, "#fdf6ee", SHINY, n=37)
        c.path([(q * cos(a), y + 0.03, q * sin(a)) for a in np.linspace(0, 2 * pi, 37)], 0.045, PINK, SHINY, n=8)
        n = 12 - 2 * i
        for j in range(n):
            a, b = j * 2 * pi / n, (j + 1) * 2 * pi / n
            m = (a + b) / 2
            c.path([(1.02 * q * cos(a), y + h - 0.04, 1.02 * q * sin(a)), (1.06 * q * cos(m), y + h - 0.17, 1.06 * q * sin(m)), (1.02 * q * cos(b), y + h - 0.04, 1.02 * q * sin(b))], 0.022, WHITE, SHINY, n=6, bend=True)
            c.ball(1.03 * q * cos(a), y + h - 0.03, 1.03 * q * sin(a), 0.05, (RED, PINK, GOLD)[(i + j) % 3], SHINY, n=11, rows=8)
    P.heart(k.m, c.at(0, 3.14, 0), s=0.7, R=k.R)
    _cloth_table(k, -6.7, -2.9, 1.0, WHITE, GOLD, 2)
    for i in range(7):
        q = k.sub(-6.7 + 0.42 * cos(0.9 * i), 1.61, -2.9 + 0.42 * sin(0.9 * i))
        q.turn(0, 0, 0, [0.001, 0.07, 0.012, 0.012, 0.03, 0.045, 0.04], [0, 0.005, 0.02, 0.17, 0.2, 0.36, 0.44], "#e8f4f8", GLASS, n=13)
        q.turn(0, 0.19, 0, [0.001, 0.032, 0.047, 0.001], [0, 0.02, 0.15, 0.15], "#f7dc8a", SHINY, n=13)
    _put(k, "bottle", -6.7, 1.61, -2.9, colour="#2f6a4a", s=0.9)
    for i, (x, z, c1) in enumerate(((-7.6, -1.2, TEAL), (7.6, -1.1, RED), (-6.6, -1.0, GOLD))):
        _put(k, "gift", x, 0, z, 0.3 * i, colour=c1, ribbon=WHITE, s=1.0)
    for x in (-6.0, 6.0):
        _curtain(k, x, 5.4, -4.4, 2.6, 5.2, "#f8dfe2", 9)
        _put(k, "window", 0.62 * x, 2.2, -4.66, w=1.6, h=2.4, scene="day", frame=WHITE)
    for i in range(9):  # paper lanterns and garlands
        x = -7 + 1.75 * i
        if i == 4:
            continue
        k.ball(x, 5.0 + 0.3 * (i % 2), -2.0, 0.3, (WHITE, PINK, "#fbe9c8")[i % 3], CLOTH, n=21, rows=13)
        k.rod((x, 5.3, -2.0), (x, 6.2, -2.0), 0.008, WHITE, n=4)
    _bulbs(k, (-8, 6.0, -4.2), (8, 6.0, -4.2), 0.35, 40)
    _bulbs(k, (-8, 5.9, 2.5), (8, 5.9, 2.5), 0.5, 30)
    for x in (-4.6, 4.6):
        _chandelier(k, x, 5.0, -0.8, 0.8, 12)
    _sign(k, 0, 4.95, -4.6, 2.0, 0.42, "ЛЮБОВ", "#e8708a", WHITE)
    for x in (-2.2, 2.2):
        k.turn(x, 0, -0.9, [0.001, 0.25, 0.27, 0.05, 0.05, 0.2, 0.26], [0, 0, 0.05, 0.1, 1.5, 1.6, 1.85], GOLD, SHINY, n=21)
        P.bouquet(k.m, k.at(x, 1.7, -0.9), R=k.R, s=1.2, wrap=WHITE)
        k.solid(x, -0.9, 0.6, 0.6, 2, name="flower stand")
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), groom=(-0.65, 0, -2.6, pi / 2), bride=(0.65, 0, -2.6, -pi / 2), **spots)


@place((1.9, 3.5, 11), (0, 2.5, -2), 54, "indoor")
def arcade(k):
    """Rows of game machines, neon, an air hockey table, a prize counter."""
    room(k, 17, 9, 5.8, "#2a2450", "#1d1a3a", floor="floor", trim=PURPLE, paper=False)
    for i in range(7):
        _put(k, "arcade_machine", -7.2 + 1.55 * i, 0, -3.75, colour=(PURPLE, RED, TEAL, BLUE, "#d8508a", GREEN, ORANGE)[i], text=("КОСМОС", "БІЙ", "ТЕТРІС", "ЗМІЙКА", "ТАНЦІ", "ФУТБОЛ", "ГОНКИ")[i], t=0.7 * i)
    c = k.sub(6.2, 0, -3.3)  # prizes
    c.box(0, 0.8, 0, 3.2, 1.6, 0.9, "#3a3470", SHINY)
    c.box(0, 1.64, 0, 3.3, 0.08, 1.0, "#cfe8f0", SHINY)
    c.box(0, 0.8, 0.46, 3.0, 0.08, 0.03, "#ff5ab0", GLOW)
    c.box(0, 1.35, 0.46, 3.0, 0.05, 0.03, "#5ae0ff", GLOW)
    c.solid(0, 0, 3.3, 1.0, 1.7, name="prize counter")
    for j in range(3):
        c.box(0, 2.3 + 0.95 * j, -0.95, 3.2, 0.07, 0.5, "#3a3470", SHINY)
        for i in range(5):
            x, y = -1.28 + 0.64 * i, 2.34 + 0.95 * j
            kind = (i + 2 * j) % 5
            col = (PINK, "#8fc6d6", GOLD, "#a9d08a", "#c9a0e0")[(i * 2 + j) % 5]
            if kind in (0, 3):  # a plush bear
                c.ball(x, y + 0.2, -0.95, (0.17, 0.2, 0.15), col, CLOTH, n=17, rows=11)
                c.ball(x, y + 0.48, -0.93, 0.15, col, CLOTH, n=17, rows=11)
                for s in (-1, 1):
                    c.ball(x + 0.11 * s, y + 0.6, -0.93, 0.055, col, CLOTH, n=9, rows=7)
                    c.ball(x + 0.05 * s, y + 0.5, -0.79, 0.018, INK, SHINY, n=7, rows=5)
                    c.ball(x + 0.13 * s, y + 0.06, -0.82, 0.075, shade(col, 0.2), CLOTH, n=11, rows=8)
                c.ball(x, y + 0.44, -0.79, (0.06, 0.045, 0.03), WHITE, CLOTH, n=11, rows=7)
            elif kind == 1:
                _put(c, "ball", x, y, -0.95, s=0.6)
            elif kind == 2:
                _put(c, "gift", x, y, -0.95, s=0.5, colour=col)
            else:
                _put(c, "trophy", x, y, -0.95, s=0.75)
    _sign(c, 0, 5.2, -1.0, 2.2, 0.42, "ПРИЗИ", PURPLE)
    h = k.sub(6.0, 0, -0.9)  # air hockey
    h.box(0, 1.2, 0, 2.6, 0.35, 1.3, BLUE, SHINY)
    h.box(0, 1.385, 0, 2.4, 0.02, 1.1, "#e8f4ff", GLOW)
    h.box(0, 1.4, 0, 0.04, 0.012, 1.1, RED)
    for s in (-1, 1):
        h.box(0, 1.43, 0.62 * s, 2.6, 0.14, 0.08, INK, SHINY)
        h.box(1.28 * s, 1.43, 0, 0.08, 0.14, 1.3, INK, SHINY)
        h.box(1.0 * s, 0.55, 0, 0.3, 1.1, 0.9, "#1d1a3a")
        h.turn(0.8 * s, 1.4, 0.15 * s, [0.001, 0.13, 0.14, 0.05, 0.05, 0.001], [0, 0, 0.05, 0.07, 0.17, 0.18], (RED, GREEN)[s > 0], SHINY, n=19)
    h.can(0.2, 1.4, -0.2, 0.08, 0.03, GOLD, SHINY, n=17)
    h.solid(0, 0, 2.7, 1.4, 1.5, name="air hockey")
    for i, (x, w, c1) in enumerate(((-5.2, 3.4, "#ff5ab0"), (0.4, 4.0, "#5ae0ff"))):  # neon
        for q, y in ((c1, 4.6), ("#ffd257", 4.75)):
            k.path([(x - w / 2, y - 0.2, -4.3), (x - w / 4, y + 0.25, -4.3), (x, y - 0.1, -4.3), (x + w / 4, y + 0.25, -4.3), (x + w / 2, y - 0.2, -4.3)], 0.035, q, GLOW, n=8, bend=True)
    _sign(k, -2.5, 5.0, -4.35, 2.6, 0.5, "ІГРОТЕКА", "#1d1a3a", "#ff5ab0")
    r = np.random.default_rng(3)
    for i in range(60):  # a carpet of stars
        x, z = r.uniform(-8, 8), r.uniform(-2.6, 4)
        _star5(k, x, 0.012, z, r.uniform(0.06, 0.16), ("#ff5ab0", "#5ae0ff", "#ffd257", "#8ff05a")[i % 4], CLOTH, R=tilt(-pi / 2) @ roll(r.uniform(0, 3)), thick=0.05)
    for i in range(16):
        k.ball(-7.8 + 1.04 * i, 5.72, -2.2, (0.1, 0.06, 0.1), ("#ff5ab0", "#5ae0ff", "#ffd257")[i % 3], GLOW, n=11, rows=7)
    _put(k, "vending_machine", -8.0, 0, -1.1, pi / 2, s=0.85)
    return dict(left=(-4.6, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(3.6, 0, 0, -pi / 2), player=(-0.95, 0, -2.45, pi), player2=(-4.05, 0, -2.45, pi))


# ---------- travel ----------
@place((1.2, 2.9, 8.2), (0, 2.1, -1), 58, "indoor")
def plane_cabin(k, scene="day"):
    """Inside an airliner: two rows of seats along the windows, shelves, an aisle in front."""
    k.box(0, -0.06, 1, 17, 0.12, 9, "#4a5a78", CLOTH)
    for i in range(3):
        k.box(0, 0.006, 0.0 + 0.9 * i, 17, 0.012, 0.06, "#6a7a98", CLOTH)
    a = np.linspace(0, 1, 15)
    wall = [np.stack(np.broadcast_arrays(np.linspace(-8.5, 8.5, 9), 4.6 * np.sin(q * 1.75 - 0.02) + 0.0, -3.6 + 0.0 - 0.35 * sin(3.0 * q) + 1.9 * max(0, q - 0.6) ** 1.4 * 3.4), 1) for q in a]
    k.sheet(np.stack(wall), "#eef1f5", CEILING)
    k.solid(0, -3.95, 16.6, 0.3, 4, name="wall")
    sky = "#8fd0f5" if scene == "day" else "#26305a"
    spots = {}
    for i in range(8):
        x = -7.0 + 2.0 * i
        q = k.sub(x, 2.35, -3.84, R=tilt(0.0))
        q.soft(0, 0, 0, 0.92, 1.25, 0.16, WHITE, SHINY, e=0.5, n=29, rows=13)
        q.soft(0, 0, 0.06, 0.68, 0.98, 0.1, sky, GLOW, e=0.5, n=29, rows=13)
        q.ball(-0.12 + 0.1 * (i % 3), -0.2 + 0.1 * (i % 2), 0.115, (0.2, 0.09, 0.01), WHITE, GLOW, n=17, rows=9)
        q.ball(0.1, -0.27, 0.116, (0.15, 0.07, 0.01), WHITE, GLOW, n=17, rows=9)
        if i % 3 == 1:
            q.soft(0, 0.27, 0.09, 0.7, 0.46, 0.07, "#d8dde6", SHINY, e=0.4)
        b = k.sub(x, 4.15, -2.75)  # the shelf over the head
        b.soft(0, 0, 0, 1.94, 0.75, 1.3, "#e2e6ee", SHINY, e=0.35, n=29, rows=13)
        b.box(0, -0.12, 0.655, 0.4, 0.09, 0.04, STEEL, SHINY)
        b.box(0, -0.4, 0.2, 1.2, 0.03, 0.4, "#c9ccd6")
        for j in range(3):
            b.can(-0.35 + 0.35 * j, -0.45, 0.2, 0.07, 0.04, (GOLD, WHITE, "#7ac8ff")[j], GLOW, n=13)
        b.label(0, 0.16, 0.655, 0.42, 0.18, f"{i + 1} А", "#e2e6ee")
    for i in range(6):
        x = -6.4 + 2.35 * i
        for z in (-2.55,):  # seats look along +X
            q = k.sub(x, 0, z, pi / 2)
            for d in (-0.52, 0.52):
                c = ("#2f5fa8", "#355f9a")[d > 0]
                q.soft(d, 0.8, 0.05, 0.94, 0.3, 1.0, c, CLOTH, e=0.4)
                q.soft(d, 1.75, -0.5, 0.94, 1.7, 0.26, c, CLOTH, tilt(-0.13), 0.4)
                q.soft(d, 2.55, -0.58, 0.72, 0.42, 0.24, WHITE, CLOTH, tilt(-0.13), 0.45)
                q.box(d, 1.55, -0.72, 0.62, 0.7, 0.05, "#c9ccd6", SHINY, tilt(-0.13))
                q.box(d, 2.15, -0.8, 0.5, 0.34, 0.03, "#14202c", SHINY, tilt(-0.13))
                q.box(d, 2.15, -0.82, 0.44, 0.28, 0.012, ("#7ac8ff", "#ffd257", "#7af0a0")[(i + (d > 0)) % 3], GLOW, tilt(-0.13))
                q.path([(d - 0.4, 0.98, 0.1), (d, 1.0, 0.3), (d + 0.4, 0.98, 0.1)], 0.025, GREY, CLOTH, n=6, bend=True)
            for d in (-1.02, 0, 1.02):
                q.soft(d, 1.28, -0.02, 0.12, 0.1, 0.85, INK, SHINY, e=0.4)
                q.box(d, 0.95, -0.15, 0.07, 0.6, 0.5, IRON)
            q.box(0, 0.35, 0, 1.9, 0.1, 0.8, IRON)
            for d in (-0.8, 0.8):
                q.box(d, 0.17, 0, 0.1, 0.34, 0.7, IRON)
            q.solid(0, 0, 2.15, 1.0, 0.94, name="plane seat")
            q.solid(0, -0.62, 2.0, 0.3, 2.6, name="plane seat back")
            spots[f"seat_{'abcdef'[i]}"] = (x + 0.15, 0.97, z + 0.52, pi / 2)
    k.box(0, 4.62, 5, 17, 0.06, 14, "#f4f6fa", CEILING)
    for i in range(6):
        k.box(-7 + 2.8 * i, 4.57, 0.2, 2.2, 0.04, 0.35, "#fff4cf", GLOW)
    for s in (-1, 1):
        k.box(8.5 * s, 2.3, 0, 0.2, 4.7, 8, "#dfe4ec", CEILING)
        k.solid(8.5 * s, 0, 0.2, 8, 4.7, name="bulkhead")
        q = k.sub(8.38 * s, 0, -0.2, -s * pi / 2)
        _curtain(q, 0, 3.9, 0.12, 1.8, 3.6, "#2f5fa8", 7)
        _sign(q, 0, 4.2, 0.03, 1.2, 0.28, "ВИХІД", "#1f7a4a", WHITE)
    t = k.sub(6.9, 0, -0.55)  # the trolley
    t.box(0, 1.0, 0, 0.7, 1.5, 0.9, STEEL, SHINY)
    t.box(0, 1.8, 0, 0.8, 0.08, 1.0, "#2f5fa8", SHINY)
    for i in range(4):
        t.box(0, 0.5 + 0.33 * i, 0.46, 0.6, 0.28, 0.03, "#aeb6c4", SHINY)
        t.ball(0.28 * (-1) ** i, 0.12, 0.35 * (1 if i < 2 else -1), 0.12, INK, n=11, rows=8)
        _put(t, "drink", -0.2 + 0.2 * (i % 3), 1.84, -0.25 + 0.17 * i, kind=("soda", "juice", "soda", "juice")[i], colour=(RED, ORANGE, BLUE, "#a9d08a")[i], s=0.7)
    t.solid(0, 0, 0.8, 1.0, 1.9, name="trolley")
    g = np.random.default_rng(6)
    for i in range(8):
        x = -7.0 + 2.0 * i
        for j in range(12):  # rivets round the windows, a joint of the panels
            a_ = j * pi / 6
            k.ball(x + 0.62 * cos(a_), 2.35 + 0.8 * sin(a_), -3.76, 0.018, GREY, SHINY, n=7, rows=5)
        for j in range(7):
            k.ball(x + 1.0, 0.5 + 0.5 * j, -3.72 + 0.02 * j, 0.022, GREY, SHINY, n=7, rows=5)
        k.box(x, 0.3, -3.62, 1.9, 0.5, 0.05, shade("#aeb6c4", 0.05 * (i % 4)), SHINY)
        for j in range(6):
            k.box(x - 0.6 + 0.24 * j, 0.3, -3.58, 0.14, 0.3, 0.02, INK)
    for i in range(6):  # pillows, blankets, magazines, belts
        q = k.sub(-6.4 + 2.35 * i, 0, -2.55, pi / 2)
        for d in (-0.52, 0.52):
            c = ("#e8a05a", "#8fc6d6", "#d86a7a", "#a9d08a", "#c9a0e0", "#f0d06a")[(i + 2 * (d > 0)) % 6]
            q.soft(d - 0.1, 2.45, -0.38, 0.56, 0.34, 0.16, shade(c, 0.35), CLOTH, tilt(-0.13), 0.5)
            q.box(d, 0.985, 0.18, 0.12, 0.03, 0.09, STEEL, SHINY)
            for j in range(3):
                q.box(d - 0.12 + 0.12 * j, 1.72 + 0.02 * j, -0.77, 0.16, 0.4, 0.015, shade(c, 0.2 * j - 0.2), CLOTH, tilt(-0.13) @ roll(0.08 * (j - 1)))
            for j in range(4):
                q.box(d, 1.2 + 0.32 * j, -0.33 - 0.045 * j, 0.8, 0.014, 0.02, "#26488a", CLOTH, tilt(-0.13))
            for s in (-1, 1):
                q.path([(d + 0.41 * s, 1.05, -0.32), (d + 0.41 * s, 2.45, -0.5)], 0.014, GOLD, CLOTH, n=5)
    for i in range(170):  # the pattern of the carpet
        x, z = g.uniform(-8.2, 8.2), g.uniform(-1.3, 4.5)
        k.box(x, 0.004, z, 0.1, 0.012, 0.1, shade(("#7a8ab0", "#c9a86a", "#5a7a9a")[i % 3], 0.1 * g.integers(-2, 3)), CLOTH, rot(0.78))
    for i in range(8):  # reading lamps, call buttons and vents under the shelves
        for j in range(8):
            k.can(-7.7 + 2.0 * i + 0.2 * j, 3.7, -2.35, 0.035, 0.05, shade((GOLD, RED, STEEL, "#7ac8ff")[j % 4], 0.1 * (j // 4)), SHINY, n=9)
        for j in range(4):
            k.box(-7.75 + 2.0 * i + 0.5 * j, 0.03, -1.45, 0.3, 0.03, 0.05, "#fff0a0", GLOW)
        for j in range(9):
            k.box(-7.9 + 2.0 * i + 0.22 * j, 4.52, -2.05, 0.16, 0.05, 0.05, shade("#c9d2de", 0.05 * (j % 3)), SHINY)
    return dict(left=(-5, 0, 0.6, pi / 2), middle=(0, 0, 0.6, 0), right=(4.6, 0, 0.6, -pi / 2), **spots)


@place((1.4, 3.0, 8.6), (0, 2.1, -1), 58, "indoor")
def train_carriage(k, scene="day"):
    """A sleeping-car compartment line: benches face each other at the windows, tables, luggage, tea."""
    ground(k.m, "boards", 17, 10, k.at(0, 0, 1))
    k.box(0, 2.4, -3.9, 17, 4.8, 0.14, "#d8c49a", CEILING)
    k.solid(0, -3.9, 16.6, 0.3, 4.8, name="wall")
    k.box(0, 0.75, -3.8, 17, 1.5, 0.06, "#8a5a36", PLANKS)
    k.box(0, 1.52, -3.78, 17, 0.08, 0.1, GOLD, SHINY)
    k.box(0, 4.85, 4.5, 17, 0.1, 17, CREAM, CEILING)
    spots = {}
    for i in range(3):
        x = -5.4 + 5.4 * i
        q = k.sub(x, 0, 0)
        q.box(0, 2.85, -3.79, 2.7, 2.0, 0.08, "#8a5a36", PLANKS)
        q.box(0, 2.85, -3.76, 2.4, 1.7, 0.06, "#8fd0f5" if scene == "day" else "#26305a", GLOW)
        w = q.sub(0, 2.85, -3.72)
        w.box(0, -0.62, 0, 2.4, 0.46, 0.012, "#8fc06a", GLOW)
        for j in range(5):
            w.ball(-1.0 + 0.5 * j, -0.4, 0.004, (0.33, 0.2 + 0.05 * (j % 3), 0.008), ("#6fae55", "#7fba5f")[j % 2], GLOW, n=17, rows=9)
            w.ball(-0.9 + 0.45 * j + 0.1 * i, -0.36, 0.012, (0.09, 0.15, 0.008), "#4c8f45", GLOW, n=13, rows=9)
        w.box(0.4 - 0.4 * i, -0.4, 0.014, 0.3, 0.2, 0.01, WHITE, GLOW)
        w.path([(0.2 - 0.4 * i, -0.3, 0.02), (0.4 - 0.4 * i, -0.12, 0.02), (0.6 - 0.4 * i, -0.3, 0.02)], 0.03, RED, GLOW, n=6)
        w.ball(-0.6 + 0.5 * i, 0.4, 0.005, (0.3, 0.11, 0.008), WHITE, GLOW, n=17, rows=9)
        w.box(0, 0.35, 0.03, 2.4, 0.06, 0.05, "#8a5a36")
        for d in (-1, 1):
            u, v = np.meshgrid(np.linspace(0, 1, 21), np.linspace(0, 1, 9))
            x_ = d * (1.35 - (0.55 + 0.35 * np.cos(2.6 * v - 0.4)) * u * 0.75)
            q.sheet(np.stack((x_, 3.85 - 1.9 * v, -3.6 + 0.05 * np.sin(24 * u)), 2), "#a5363a")
            q.path([(1.3 * d, 2.72, -3.55), (0.85 * d, 2.66, -3.5)], 0.04, GOLD, CLOTH, n=7)
            b = q.sub(1.75 * d, 0, -2.75, -d * pi / 2)  # a bench
            b.soft(0, 0.82, 0, 1.9, 0.26, 0.95, "#2f6a5a", CLOTH, e=0.35)
            b.soft(0, 1.85, -0.5, 1.9, 1.6, 0.24, "#2f6a5a", CLOTH, tilt(-0.08), 0.35)
            for j in range(3):
                for m in range(2):
                    b.ball(-0.6 + 0.6 * j, 1.6 + 0.55 * m, -0.36, (0.05, 0.05, 0.03), GOLD, SHINY, n=10, rows=6)
            b.box(0, 0.36, 0, 1.85, 0.7, 0.8, "#6a4630")
            b.box(0, 1.6, -0.68, 2.0, 3.2, 0.12, "#8a5a36", PLANKS)
            b.box(0, 3.24, -0.68, 2.1, 0.1, 0.2, GOLD, SHINY)
            b.solid(0, 0, 2.0, 0.95, 0.94, name="bench")
            b.solid(0, -0.62, 2.0, 0.3, 3.2, name="bench back")
            spots[f"seat_{'abc'[i]}{'l' if d < 0 else 'r'}"] = (x + 1.72 * d, 0.97, -2.5, -d * pi / 2)
            for j in range(4):  # the luggage rack
                q.rod((d * (1.35 + 0.2 * j), 3.75, -3.7), (d * (1.35 + 0.2 * j), 3.72, -2.3), 0.02, GOLD, SHINY, 7)
        _put(q, "suitcase", 1.62, 3.79, -3.0, 0.1, s=0.62, colour=(BLUE, RED, TEAL)[i])
        _put(q, "suitcase", -1.62, 3.79, -3.0, -0.12, s=0.62, colour=("#8a5a36", GOLD, PURPLE)[i])
        q.box(0, 1.58, -3.1, 1.0, 0.08, 1.3, "#a9703f")
        q.box(0, 0.8, -3.5, 0.1, 1.55, 0.1, GOLD, SHINY)
        q.box(0, 1.63, -3.1, 0.9, 0.012, 1.1, WHITE, CLOTH)
        q.solid(0, -3.1, 1.0, 1.3, 1.6, name="train table")
        for d in (-1, 1):  # tea in a holder
            g = q.sub(0.25 * d, 1.64, -2.8 - 0.2 * d)
            g.turn(0, 0, 0, [0.001, 0.09, 0.095, 0.095], [0, 0, 0.14, 0.14], STEEL, SHINY, n=17)
            for m in range(6):
                g.ball(0.097 * cos(m), 0.07, 0.097 * sin(m), 0.016, GOLD, SHINY, n=7, rows=5)
            g.path([(0.09, 0.12, 0), (0.17, 0.1, 0), (0.16, 0.03, 0), (0.09, 0.02, 0)], 0.014, STEEL, SHINY, n=6, bend=True)
            g.can(0, 0.02, 0, 0.083, 0.2, "#c9722e", SHINY, n=17)
            g.turn(0, 0.2, 0, [0.084, 0.086, 0.08], [0, 0.05, 0.05], "#dcecf2", GLASS, n=17)
        _put(q, "food", 0, 1.64, -3.4, s=0.8, kind=("apple", "pear", "apple")[i]) if i != 1 else _put(q, "snack", 0, 1.64, -3.4, s=0.75, kind="sandwich")
        _sign(q, 0, 4.3, -3.8, 0.8, 0.28, f"{2 * i + 1}-{2 * i + 2}", "#6a4028")
        q.turn(0, 4.5, -1.0, [0.001, 0.3, 0.32, 0.28], [0, 0.03, 0.12, 0.3], "#fff0c0", GLOW, n=25)
    k.box(0, 0.012, 0.5, 17, 0.02, 1.6, "#a5363a", CLOTH)
    for z in (-0.25, 1.25):
        k.box(0, 0.018, z, 17, 0.022, 0.08, GOLD, CLOTH)
    for s in (-1, 1):
        k.box(8.5 * s, 2.4, 0, 0.16, 4.8, 8, "#c9a878", PLANKS)
        k.solid(8.5 * s, 0, 0.16, 8, 4.8, name="end wall")
        P.door(k.m, k.at(8.4 * s, 0, 0.5), R=k.R @ rot(-s * pi / 2), colour="#8a5a36", frame=GOLD, s=0.98)
    for i in range(3):
        q = k.sub(-5.4 + 5.4 * i, 0, 0)
        for j in range(9):  # the rail and rings of the curtains, carved trim
            q.ball(-1.4 + 0.35 * j, 3.92, -3.58, 0.05, GOLD, SHINY, n=9, rows=6)
            q.box(-1.2 + 0.3 * j, 0.75, -3.75, 0.22, 1.1, 0.03, shade("#a56a3f", 0.06 * (j % 4) - 0.09))
            q.box(-1.2 + 0.3 * j, 0.75, -3.73, 0.13, 0.9, 0.03, shade("#8a5a36", 0.06 * (j % 3)))
        q.rod((-1.6, 3.92, -3.6), (1.6, 3.92, -3.6), 0.03, GOLD, SHINY)
        for d in (-1, 1):  # nets, hooks with a coat and a hat, pillows
            for j in range(6):
                q.path([(d * (1.35 + 0.1 * j), 3.74, -3.6), (d * (1.42 + 0.1 * j), 3.6, -3.0), (d * (1.35 + 0.1 * j), 3.73, -2.3)], 0.01, CREAM, CLOTH, n=5, bend=True)
            c = ((BLUE, "#8a5a36"), (RED, GOLD), (TEAL, "#5a6a8a"))[i][d > 0]
            b = q.sub(1.75 * d + 0.52 * d, 0, -2.75, -d * pi / 2)
            b.soft(0.62, 1.12, -0.05, 0.5, 0.42, 0.24, shade(c, 0.35), CLOTH, tilt(-0.35), 0.5)
            b.soft(-0.45, 0.97, 0.0, 0.7, 0.07, 0.75, shade(c, 0.1), CLOTH, e=0.5)
            for j in range(4):
                b.box(-0.45, 1.01, -0.27 + 0.18 * j, 0.7, 0.012, 0.05, shade(c, 0.6 - 0.2 * j), CLOTH)
            h = b.sub(0.7, 2.75, -0.6)
            h.path([(0, 0.1, 0), (0, 0.1, 0.16), (0, 0.18, 0.2)], 0.02, GOLD, SHINY, n=7)
            h.turn(0, -1.0, 0.16, [0.2, 0.17, 0.13, 0.05], [0, 0.4, 0.8, 1.02], c, CLOTH, n=17, depth=0.5)
            h.turn(0, 0.12, 0.22, [0.24, 0.23, 0.13, 0.12, 0.001], [0, 0.02, 0.03, 0.18, 0.2], shade(c, -0.25), CLOTH, tilt(0.5), 19)
        _books(q, -0.42, 1.645, -3.55, 0.35, i, 0.26, 0.18)
    for i in range(80):  # the pattern of the runner, brass strips
        x = -8.2 + 0.41 * (i % 41)
        z = 0.5 + (0.45 if i < 41 else -0.45)
        k.box(x, 0.024, z, 0.13, 0.01, 0.13, shade((GOLD, "#7a2430", CREAM)[i % 3], 0.08 * (i % 5) - 0.16), CLOTH, rot(0.78))
    for i in range(12):
        k.box(-7.7 + 1.4 * i, 4.76, 1.0, 0.09, 0.08, 9, shade("#a56a3f", 0.05 * (i % 3)))
    for i in range(36):  # studs along the ceiling and a frieze of small panels
        k.ball(-8.2 + 0.47 * i, 4.68, -3.76, 0.04, GOLD, SHINY, n=8, rows=6)
        k.box(-8.2 + 0.47 * i, 4.68, -3.8, 0.4, 0.2, 0.05, shade("#a56a3f", 0.05 * (i % 4)), SHINY)
        k.box(-8.2 + 0.47 * i, 0.12, -3.74, 0.42, 0.2, 0.05, shade("#6a4028", 0.05 * (i % 4)), SHINY)
    return dict(left=(-5, 0, 0.5, pi / 2), middle=(0, 0, 0.5, 0), right=(5, 0, 0.5, -pi / 2), **spots)


@place((2.0, 3.4, 11), (0, 2.6, -3), 56, "indoor")
def space_station(k, t=0.0):
    """The bridge of a space ship: a huge window with a planet, consoles, a captain's chair, a robot."""
    _stars(k, 260, 7, -0.5)
    ground(k.m, "floor", 18, 16, k.at(0, 0, 1.5))
    e = k.sub(12, 6, -78)
    e.ball(0, 0, 0, 15, "#3f8fd0", SPACE, n=61, rows=41)
    r = np.random.default_rng(5)
    for i in range(26):
        a, b = r.uniform(-1.3, 1.3), r.uniform(-1.1, 1.1)
        d = V(sin(a) * cos(b), sin(b), cos(a) * cos(b))
        e.ball(*(13.9 * d), (r.uniform(1.8, 4.6), r.uniform(1.4, 3.3), 1.7), ("#5fa544", "#77b34c", WHITE)[i % 3], SPACE, n=17, rows=11)
    P.planet(k.m, k.at(-30, 14, -75), r=5, colour="#d98a5a")
    # The frame of the window.
    for y, h in ((0.7, 1.4), (5.6, 0.9)):
        k.box(0, y, -5.0, 16.4, h, 0.5, "#c9d2de", SHINY)
        k.box(0, y + (h / 2 if y < 3 else -h / 2), -4.72, 16.4, 0.07, 0.07, "#5ae0ff", GLOW)
    for i in range(5):
        x = -8 + 4 * i
        k.box(x, 3.3, -5.0, 0.45, 4.0, 0.5, "#aab4c4", SHINY)
        for j in range(5):
            k.ball(x, 1.7 + 0.8 * j, -4.73, 0.06, STEEL, SHINY, n=9, rows=6)
    k.solid(0, -5.0, 16.4, 0.6, 6, name="window")
    k.box(0, 6.75, 3.0, 17, 0.1, 17, "#8f9bb0", CEILING)
    for s in (-1, 1):
        k.box(8.4 * s, 3, 0.5, 0.4, 6, 11.5, "#b8c2d0", SHINY)
        k.solid(8.4 * s, 0.5, 0.4, 11.5, 6, name="wall")
        q = k.sub(8.15 * s, 0, -1.6, -s * pi / 2)
        for i in range(4):
            x = -2.2 + 1.5 * i
            q.soft(x, 3.1, 0.02, 1.35, 1.9, 0.16, "#dfe5ee", SHINY, e=0.2)
            _screen(q, x, 3.4, 0.11, 1.05, 0.85, ("#7af0a0", "#7ac8ff", "#ffd257", "#ff7a9a")[i], seed=i)
            _buttons(q, x, 2.55, 0.1, 5, 2, 0.17, 0.05, kind=GLOW)
            q.soft(x, 1.1, 0.02, 1.35, 1.7, 0.16, "#8f9bb0", SHINY, e=0.2)
            for j in range(5):
                q.box(x, 0.6 + 0.24 * j, 0.11, 0.9, 0.07, 0.03, INK)
        for j in range(3):
            q.path([(-3.2, 4.6 + 0.25 * j, 0.15), (3.2, 4.6 + 0.25 * j, 0.15)], 0.08, (GOLD, STEEL, RED)[j], SHINY)
    for s in (-1, 1):
        c = k.sub(4.5 * s, 0, -3.5)
        c.box(0, 0.65, 0, 3.6, 1.3, 0.9, "#8f9bb0", SHINY)
        q = c.sub(0, 1.4, 0.1, R=tilt(-1.0))
        q.soft(0, 0, 0, 3.7, 1.05, 0.14, "#dfe5ee", SHINY, e=0.15)
        _screen(q, -1.0, 0.05, 0.08, 1.2, 0.7, seed=2)
        _screen(q, 0.95, 0.15, 0.08, 1.0, 0.45, "#7ac8ff", seed=5)
        _buttons(q, 0.95, -0.28, 0.08, 7, 2, 0.14, 0.045, kind=GLOW)
        for i in range(3):
            q.rod((-0.15 + 0.14 * i, -0.1, 0.06), (-0.15 + 0.14 * i, 0.0 + 0.1 * i, 0.26), 0.02, STEEL, SHINY)
            q.ball(-0.15 + 0.14 * i, 0.0 + 0.1 * i, 0.28, 0.05, (RED, GOLD, GREEN)[i], SHINY, n=11, rows=8)
        c.box(0, 0.3, 0.47, 3.4, 0.05, 0.03, "#5ae0ff", GLOW)
        c.solid(0, 0.05, 3.7, 1.2, 1.7, name="console")
    g = k.sub(0, 0, -2.7)  # the captain's chair
    g.turn(0, 0, 0, [0.001, 0.95, 1.0, 0.9, 0.2, 0.16, 0.3], [0, 0, 0.08, 0.16, 0.2, 0.6, 0.72], "#8f9bb0", SHINY, n=37)
    _g = [(0.93 * cos(a), 0.17, 0.93 * sin(a)) for a in np.linspace(0, 2 * pi, 37)]
    g.path(_g, 0.025, "#5ae0ff", GLOW, n=6)
    g.soft(0, 0.85, 0, 1.15, 0.24, 1.05, "#2b3a66", CLOTH, e=0.4)
    g.soft(0, 1.85, -0.52, 1.15, 1.8, 0.28, "#2b3a66", CLOTH, tilt(-0.1), 0.4)
    g.soft(0, 2.9, -0.62, 0.7, 0.4, 0.24, "#2b3a66", CLOTH, tilt(-0.1), 0.5)
    for s in (-1, 1):
        g.soft(0.72 * s, 1.32, 0.0, 0.26, 0.16, 1.0, "#dfe5ee", SHINY, e=0.4)
        g.box(0.72 * s, 0.98, -0.1, 0.14, 0.55, 0.5, "#8f9bb0", SHINY)
        _buttons(g, 0.72 * s, 1.41, 0.25, 2, 3, 0.09, 0.03, tilt(-pi / 2), kind=GLOW)
    g.solid(0, 0, 1.4, 1.1, 0.94, name="captain's chair")
    g.solid(0, -0.62, 1.2, 0.3, 3, name="captain's chair back")
    _put(k, "robot", 6.7, 0, -1.6, -0.6, t=0.5, colour="#e8ebf2")
    d = k.sub(-6.6, 0, -1.7)  # a hologram table
    d.turn(0, 0, 0, [0.001, 0.6, 0.65, 0.35, 0.35, 0.85, 0.9, 0.8], [0, 0, 0.1, 0.25, 0.95, 1.15, 1.25, 1.27], "#8f9bb0", SHINY, n=37)
    d.can(0, 1.26, 0, 0.78, 0.02, "#5ae0ff", GLOW, n=37)
    for j in range(3):
        d.path([((0.55 - 0.1 * j) * cos(a), 2.1 + 0.35 * sin(a + j) * (j - 1), (0.55 - 0.1 * j) * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.012, "#8af0ff", GLOW, n=5)
    d.ball(0, 2.1, 0, 0.27, "#8af0ff", GLOW)
    for j in range(9):
        a = 0.7 * j
        d.path([(0.7 * cos(a), 1.28, 0.7 * sin(a)), (0.3 * cos(a), 1.75, 0.3 * sin(a))], [0.012, 0.003], "#8af0ff", GLOW, n=4)
    d.solid(0, 0, 1.8, 1.8, 1.3, name="hologram table")
    for i in range(7):
        k.box(0, 5.95, -3.6 + 1.3 * i, 16.4, 0.12, 0.35, "#aab4c4", SHINY)
        k.box(0, 5.87, -3.0 + 1.3 * i, 9, 0.04, 0.12, "#dff4ff", GLOW)
    for i in range(9):
        for j in range(6):
            k.box(-7.2 + 1.8 * i, 0.008, -0.6 + 1.6 * j, 1.72, 0.016, 1.52, ("#9aa6b8", "#a5b0c0")[(i + j) % 2], SHINY)
    k.box(0, 0.02, 0.98, 15, 0.012, 0.06, "#5ae0ff", GLOW)
    for i in range(40):  # rows of small signal lamps on both consoles, warning stripes
        c = shade(("#ff5a4a", "#ffd257", "#7af0a0", "#7ac8ff", "#d08aff", "#ff9a5a", "#8affe0", "#ffb0d0")[i % 8], 0.12 * (i // 8) - 0.24)
        k.ball(-6.1 + 0.165 * (i % 20) + (9 if i >= 20 else 0), 0.95, -3.04, 0.045, c, GLOW, n=9, rows=6)
    return dict(left=(-5, 0, 0.2, pi / 2), middle=(0, 0, 0.2, 0), right=(5, 0, 0.2, -pi / 2), seat_captain=(0, 0.97, -2.6, 0))


@place((3.2, 3.6, 12.5), (0, 3.0, -4), 56)
def pirate_ship(k, t=0.0):
    """The deck of a sailing ship at sea: masts, sails, cannons, the wheel, a treasure chest."""
    n = 60
    x, z = np.meshgrid(np.linspace(-170, 170, n) + k.o[0], np.linspace(-170, 60, n) + k.o[2])
    y = 0.35 * np.sin(0.35 * x) * np.cos(0.3 * z) - 3.4 + k.o[1]
    k.m.add(np.stack((x, y, z), 2), WATER, ink("#2f8fb9"), n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)
    for i in range(46):  # deck planks
        k.box(0, -0.06, -5.0 + 0.36 * i, 26, 0.12, 0.34, ("#b58a56", "#a87c4a", "#c09662")[i * 5 % 3], PLANKS)
    k.box(0, -1.7, -5.3, 26, 3.2, 0.3, "#7a4a2c", PLANKS)
    for i in range(14):
        k.box(-12.5 + 1.92 * i, 0.55, -5.0, 0.28, 1.1, 0.3, "#8a5a36")
        k.ball(-12.5 + 1.92 * i, 1.35, -5.0, 0.16, GOLD, SHINY, n=13, rows=9)
    k.box(0, 1.18, -5.0, 26, 0.16, 0.42, "#8a5a36")
    k.box(0, 0.45, -5.0, 26, 0.12, 0.2, "#6a4028")
    k.solid(0, -5.0, 26, 0.45, 1.3, name="rail")
    sail = "#f4ead2"
    for i, (mx, mz, h) in enumerate(((-6.6, -3.2, 13), (2.2, -3.4, 15))):
        q = k.sub(mx, 0, mz)
        q.turn(0, 0, 0, [0.42, 0.34, 0.3, 0.16], [0, 0.4, 3, h], "#8a5a36", PLANKS, n=19)
        for y in (1.0, 2.2, 3.4):
            q.turn(0, y, 0, [0.3, 0.37, 0.3], [0, 0.08, 0.16], IRON, SHINY, n=19)
        q.solid(0, 0, 0.8, 0.8, h, name="mast")
        for y, w, H in ((4.6, 5.6, 3.6), (8.9, 4.4, 2.9)):
            for a in (y, y + H):
                q.rod((-w / 2 - 0.3, a, 0.25), (w / 2 + 0.3, a, 0.25), 0.1, "#6a4028")
            u, v = np.meshgrid(np.linspace(-1, 1, 21), np.linspace(0, 1, 13))
            q.sheet(np.stack((w / 2 * u * (0.9 + 0.1 * v), y + H * v, 0.35 + 0.75 * (1 - u * u) * np.sin(pi * v)), 2), sail)
            for j in range(3):
                q.path([(w / 2 * a * 0.94, y + H * (0.25 + 0.25 * j), 0.37 + 0.75 * (1 - a * a) * sin(pi * (0.25 + 0.25 * j))) for a in np.linspace(-1, 1, 13)], 0.025, shade(sail, -0.18), CLOTH, n=5)
        q.turn(0, h - 2.4, 0, [0.3, 0.75, 0.8, 0.72], [0, 0.1, 0.8, 0.8], "#8a5a36", PLANKS, n=23)
        for s in (-1, 1):  # shrouds
            for j in range(4):
                q.rod((s * (1.2 + 0.5 * j), 0.9, -1.75), (0.2 * s, h - 2.6, 0), 0.022, "#c9a87a", CLOTH, 6)
            for j in range(9):
                f = j / 10
                q.rod((s * (1.2 * (1 - f) + 0.2 * f), 0.9 + (h - 3.5) * f, -1.75 * (1 - f)), (s * (2.7 * (1 - f) + 0.2 * f), 0.9 + (h - 3.5) * f, -1.75 * (1 - f)), 0.018, "#c9a87a", CLOTH, 5)
    s = k.sub(2.2, 6.9, -2.25)  # the skull on the main sail
    s.ball(0, 0.2, 0.0, (0.62, 0.55, 0.06), INK, CLOTH)
    s.soft(0, -0.35, 0.0, 0.62, 0.36, 0.1, INK, CLOTH, e=0.5)
    for d in (-1, 1):
        s.ball(0.23 * d, 0.2, 0.06, (0.15, 0.17, 0.03), sail, CLOTH)
        s.path([(-0.85 * d, -0.75, -0.05), (0.85 * d, -0.1 - 0.95, -0.05)], 0.08, INK, CLOTH)
    P.jolly_roger(k.m, k.at(2.2, 14.8, -3.4), R=k.R, t=0.4, h=2.4)
    for x in (-10.6, -1.6, 6.6):
        P.cannon(k.m, k.at(x, 0, -3.6), R=k.R @ rot(pi))
    _put(k, "ship_wheel", 9.4, 0, -2.4, a=0.4)
    _put(k, "chest", -4.3, 0, -3.0, 0.3, open=0.8)
    for i, (x, z) in enumerate(((4.5, -3.9), (3.7, -3.95), (-8.4, -3.9), (11.6, -3.9))):
        _put(k, "barrel", x, 0, z, 0.5 * i)
    _put(k, "crate", 0.7, 0, -4.1, 0.1, kind="orange")
    _put(k, "anchor", 9.3, 0, -4.3, 0.1, s=0.7)
    _put(k, "parrot", 11.4, 0, -2.2, pi, t=0.3)
    P.lifebuoy(k.m, k.at(-0.2, 0.75, -4.65), R=k.R, s=0.65)
    for i in range(3):  # coils of rope, balls for the cannons
        q = k.sub((-11.6, 0.9, 12.3)[i], 0, -3.0)
        q.path([((0.45 - 0.012 * a) * cos(a), 0.06 + 0.012 * a, (0.45 - 0.012 * a) * sin(a)) for a in np.linspace(0, 25, 120)], 0.055, "#c9a87a", CLOTH, n=7)
    for i in range(3):
        x = (-9.0, -1.4, 7.4)[i] - (0.3 if i == 2 else 0)
        for dx, dy, dz in ((0, 0, 0), (0.3, 0, 0), (0.15, 0, 0.26), (0.15, 0.24, 0.09)):
            k.ball(x + dx, 0.15 + dy, -2.75 + dz, 0.15, "#2b2937", SHINY, n=17, rows=11)
    isle = k.sub(-38, -3.4, -70)
    isle.ball(0, 0, 0, (17, 2.6, 9), "#e2c98a", CLOTH, n=41, rows=15)
    isle.ball(3, 0.5, -2, (9, 6.5, 6), "#5f9a55", LEAF, n=33, rows=15)
    for i in range(5):
        P.palm(k.m, isle.at(-9 + 4 * i, 2.0, 2.5), h=8)
    for i in range(5):
        P.cloud(k.m, k.at(-50 + 26 * i, 26 + 4 * (i % 2), -80), s=3.0)
    for i in range(3):
        P.shark(k.m, k.at(-14 + 11 * i, -3.2, -15 - 4 * i), R=k.R @ rot(0.5 * i), fin_only=True, s=1.6)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), helm=(9.4, 0, -1.3, pi), chest=(-3.0, 0, -2.4, -pi / 2))


# ---------- wild ----------
@place((3.4, 3.4, 13), (0, 3.0, -7), 56)
def desert(k):
    """Dunes, a caravan, cactuses, ruins, a far pyramid, an oasis."""
    g = np.random.default_rng(3)

    def height(x, z):
        x, z = x - k.o[0], z - k.o[2]
        far = np.clip((-z - 6) / 20, 0, 1)
        y = far * (2.2 * np.sin(0.11 * x + 0.08 * z) + 1.6 * np.sin(0.07 * x - 0.13 * z + 1.7) + 1.8)
        return y + 0.03 * np.sin(5 * z + 1.1 * np.sin(0.6 * x)) * np.clip(np.abs(z) / 3, 0.15, 1) + 0.4 * np.clip((z - 4) / 8, 0, 1) ** 2

    ground(k.m, "sand", 220, 170, k.at(0, 0, -45), height, 1.15)
    hgt = lambda x, z: float(height(np.array(x + k.o[0]), np.array(z + k.o[2])))
    for x, z, h in ((22, -78, 26), (48, -92, 34), (2, -98, 20)):  # pyramids of stone rows
        n = 13
        for i in range(n):
            w = h * 1.25 * (1 - i / n)
            k.box(x, h * (i + 0.5) / n, z, w, h / n, w, shade("#d9b06a", 0.05 * (i % 3) - 0.05), BRICK, rot(0.6))
    for x, z, h, s in ((-8.5, -5.2, 3.4, 1), (6.8, -6.0, 3.0, 2), (-13.5, -8, 4.0, 3), (12.5, -7.5, 3.8, 4), (-2.8, -9.5, 2.6, 5)):
        P.cactus(k.m, k.at(x, hgt(x, z), z), h=h, flowers=s % 2 == 1)
    _put(k, "camel", 2.6, 0, -3.4, 0.15, t=0.2)
    _put(k, "camel", -4.6, 0, -4.4, 0.0, colour="#c99a5e", saddle=TEAL, s=0.95)
    r = k.sub(9.2, 0, -10)  # ruins
    for i in range(4):
        h = (3.8, 2.2, 4.4, 1.3)[i]
        x = -3 + 2.0 * i
        y0 = hgt(9.2 + x, -10)
        r.box(x, y0 + 0.1, 0, 1.1, 0.5, 1.1, "#d8bd8a")
        r.turn(x, y0 + 0.3, 0, [0.42, 0.42, 0.36, 0.34], [0, 0.15, 0.25, h], "#e2cb9a", n=19)
        for j in range(8):
            a = j * pi / 4
            r.rod((x + 0.36 * cos(a), y0 + 0.6, 0.36 * sin(a)), (x + 0.34 * cos(a), y0 + 0.2 + h, 0.34 * sin(a)), 0.045, "#cfb27c", n=6)
        if h > 3:
            r.box(x, y0 + h + 0.45, 0, 1.0, 0.3, 1.0, "#d8bd8a")
    r.box(-1.0, hgt(8.2, -10) + 4.75, 0, 5.2, 0.45, 1.0, "#e2cb9a", BRICK, roll(-0.13))
    o = k.sub(-15, 0, -17)  # an oasis
    y0 = hgt(-15, -17)
    o.ball(0, y0 + 0.08, 0, (4.2, 0.12, 2.2), "#3f9fc8", SHINY, n=41, rows=9)
    for i in range(26):
        a = i * 2 * pi / 26
        P.tuft(k.m, o.at(4.4 * cos(a), y0, 2.4 * sin(a)), seed=i, h=0.9)
    for i in range(4):
        P.palm(k.m, o.at(-4.5 + 2.9 * i, y0 - 0.1, -2.4 + 0.8 * (i % 2)), h=6.5 + 0.6 * i)
    for i in range(90):  # stones, dry bushes, bones
        x, z = g.uniform(-20, 20), g.uniform(-13, 8)
        if -2.0 < z < 2.2:
            q = g.uniform(0.03, 0.07)
        else:
            q = g.uniform(0.07, 0.3)
        k.soft(x, hgt(x, z) + 0.3 * q, z, 2 * q, 1.2 * q, 1.6 * q, ("#c9a06a", "#a98a5f", "#e0c08a")[i % 3], R=rot(3 * q + i), e=0.7, n=11, rows=7)
    for i in range(9):
        x, z = g.uniform(-14, 14), g.uniform(-9, -4)
        for j in range(11):
            a, b = 2.4 * j, 0.5 + 0.08 * j
            k.path([(x, hgt(x, z), z), (x + 0.25 * cos(a), hgt(x, z) + 0.3 * b, z + 0.25 * sin(a)), (x + 0.45 * cos(a + 0.4), hgt(x, z) + 0.5 * b, z + 0.45 * sin(a + 0.4))], [0.02, 0.014, 0.004], "#9a7a4a", CLOTH, n=5)
    s = k.sub(-1.2, 0, -5.4, 0.4)  # a cow skull
    s.ball(0, 0.25, 0, (0.26, 0.24, 0.3), "#f4efe0", SHINY)
    s.path([(0, 0.2, 0.2), (0, 0.12, 0.55)], [0.18, 0.12], "#f4efe0", SHINY, n=13)
    for d in (-1, 1):
        s.path([(0.2 * d, 0.33, 0), (0.5 * d, 0.42, 0), (0.62 * d, 0.7, 0)], [0.07, 0.055, 0.008], "#e2d9c0", SHINY, n=9, bend=True)
        s.ball(0.13 * d, 0.28, 0.22, (0.06, 0.07, 0.06), INK, n=11, rows=8)
    P.pointer(k.m, k.at(7.6, 0, -2.9), R=k.R, text="ВОДА 100 КМ", other="КАВА 99 КМ")
    _put(k, "snake", -8.2, 0, -2.8, 0.2, colour="#c98a3a", t=0.4, s=0.7)
    for i in range(3):
        P.bird(k.m, k.at(10 + 3 * i, 14 + i, -30), R=k.R, colour="#4a3a34", t=0.2 * i, s=2)
    for i in range(40):  # small desert flowers
        x, z = g.uniform(-13, 13), g.uniform(-8.5, -2.6)
        c = shade(("#e8508a", "#f7cf2e", "#f6efe2", "#d86a3a")[i % 4], 0.1 * (i % 5) - 0.2)
        k.rod((x, hgt(x, z), z), (x, hgt(x, z) + 0.16, z), 0.012, GREEN, n=5)
        k.ball(x, hgt(x, z) + 0.19, z, (0.07, 0.04, 0.07), c, CLOTH, n=9, rows=6)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), camel=(4.6, 0, -2.4, -pi / 2), sign=(6.2, 0, -2.2, 0.5))


@place((3.0, 3.4, 12.5), (0, 3.0, -5), 56)
def jungle(k, t=0.0):
    """Giant trees with lianas, a waterfall, an old temple, a rope bridge, beasts."""
    g = np.random.default_rng(6)
    ground(k.m, "soil", 120, 90, k.at(0, 0, -20))
    ground(k.m, "dirt", 60, 3.6, k.at(0, 0.012, 0.2))
    for i in range(34):  # the wall of green behind
        x, z = -34 + 2.1 * i, -24 - 5 * (i % 3)
        k.crown(x, 3.5 + 2.5 * (i % 4), z, (4.2, 4.4, 2.6), ("#2f7a44", "#3f8f4a", "#24683c", "#4c9a50")[i % 4], 1.3, 0.55, i)
    for i, (x, z, r) in enumerate(((-9.5, -6, 0.8), (-3.4, -8.5, 0.95), (6.0, -7.2, 0.9), (12, -6.0, 0.8), (-15, -8, 0.9))):
        q = k.sub(x, 0, z)
        q.path([(0, -0.2, 0), (0.15, 3, 0), (-0.1, 7, 0.1), (0.2, 12, 0)], [r, 0.68 * r, 0.58 * r, 0.5 * r], "#6a4a34", LEAF, n=19, bend=True)
        for j in range(6):
            a = j * pi / 3 + i
            q.path([(0.3 * r * cos(a), 1.6, 0.3 * r * sin(a)), (0.95 * r * cos(a), 0.6, 0.95 * r * sin(a)), (2.0 * r * cos(a), -0.05, 2.0 * r * sin(a))], [0.36 * r, 0.3 * r, 0.09], "#6a4a34", LEAF, n=11, bend=True)
        for j in range(4):
            a = 1.7 * j + i
            q.crown(2.2 * cos(a), 9.4 + 0.5 * j, 1.6 * sin(a), (2.6, 1.4, 2.2), ("#3f8f4a", "#4c9a50", "#5fae55")[j % 3], 0.8, 0.8, j)
        for j in range(3):  # moss and mushrooms on the bark
            q.ball(0.64 * r, 1.4 + 0.8 * j, 0.45 * r, (0.24, 0.07, 0.2), ("#d8a04a", "#c9722e")[j % 2], SHINY, n=15, rows=8)
        q.solid(0, 0, 3.0 * r, 2.4 * r, 9, name="tree")
    for i in range(9):  # lianas
        x = -11 + 2.6 * i
        z = -4.6 - 0.8 * (i % 3)
        p = [(x + 0.35 * sin(1.3 * j + i), 10.5 - 0.9 * j, z + 0.2 * cos(j)) for j in range(3 + (4 + i) % 5 + 2)]
        k.path(p, 0.045, "#5f8a3a", LEAF, n=7, bend=True)
        for a, b, c in p[1:]:
            k.leaves(a, b, c, 0.1, ("#5fae55", "#78c05f")[i % 2], 4, 0.4, int(9 * b))
    for i in range(30):  # big leaves by the path
        x = -14 + 0.97 * i
        z = -2.9 - 1.3 * (i % 3) + 0.4 * sin(5 * i) - 0.5
        n = 7
        for j in range(n):
            a = j * 2 * pi / n + i
            L = 0.8 + 0.35 * (i % 3)
            v = np.linspace(0, 1, 7)
            mid = np.stack((x + L * v * cos(a), 0.05 + L * (1.25 * v - 0.95 * v * v), z + 0.8 * L * v * sin(a)), 1)
            w = 0.2 * L * np.sin(pi * np.clip(v, 0.03, 1) ** 0.75)
            side = V(-sin(a), 0, cos(a))
            k.sheet(np.stack([mid + e * w[:, None] * side + V(0, 0.05 * abs(e), 0) for e in (-1.0, 0.0, 1.0)]), ("#3f9a4a", "#58b055", "#2f8048", "#7ac05a")[(i + j % 2) % 4])
    for i in range(16):  # flowers
        x, z = -12 + 1.6 * i, -3.1 - 0.9 * (i % 3)
        k.path([(x, 0, z), (x + 0.05, 0.6, z), (x, 1.1 + 0.2 * (i % 2), z + 0.1)], 0.025, "#3f8f4a", LEAF, n=6, bend=True)
        c = ("#f05a8a", "#ff9a3a", "#b06af0", "#ffd84a")[i % 4]
        for j in range(6):
            a = j * pi / 3
            k.ball(x + 0.14 * cos(a), 1.12 + 0.2 * (i % 2), z + 0.1 + 0.14 * sin(a), (0.12, 0.045, 0.08), c, CLOTH, rot(-a) @ roll(0.4), 11, 7)
        k.ball(x, 1.16 + 0.2 * (i % 2), z + 0.1, 0.065, "#fff3a0", SHINY, n=9, rows=7)
    w = k.sub(0.9, 0, -15)  # the waterfall
    for i in range(16):
        _rock_lump(w, -4.0 + 0.55 * (i % 4) + (4.9 if i % 8 > 3 else 0), 0.9 + 2.2 * (i // 4), -1.0 + 0.4 * (i % 3), 1.9, 1.5, 1.5, ("#7f8790", "#6f7a80", "#8a9290")[i % 3], i)
    u, v = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 21))
    w.sheet(np.stack((1.5 * u * (1 + 0.15 * v), 9.0 * (1 - v**1.2) - 0.1, 0.4 + 1.2 * np.sin(1.5 * v) + 0.07 * np.sin(14 * u + 3 * v)), 2), "#a9dcee")
    for i in range(9):
        w.path([(-1.3 + 0.32 * i, 8.9, 0.6), (-1.35 + 0.33 * i, 5, 1.2), (-1.5 + 0.36 * i, 0.3, 1.75)], 0.045, WHITE, CLOTH, n=6, bend=True)
    for i in range(26):
        w.ball(g.uniform(-2.6, 2.6), 0.2 + 0.3 * g.uniform(), 1.9 + g.uniform(-0.4, 0.5), g.uniform(0.2, 0.45), WHITE, CLOTH, n=13, rows=9)
    w.ball(0, 0.03, 4.6, (5.0, 0.07, 3.4), "#3f9fb0", SHINY, n=41, rows=9)
    t_ = k.sub(-19, 0, -17, 0.35)  # the temple
    for i in range(6):
        t_.box(0, 0.7 + 1.3 * i, 0, 11 - 1.6 * i, 1.3, 8 - 1.2 * i, shade("#a9a78a", 0.05 * (i % 2)), BRICK)
        t_.box(0, 0.7 + 1.3 * i, 4.2 - 0.6 * i, 2.2, 1.3, 0.8, shade("#b8b698", 0.04 * (i % 2)), BRICK)
    t_.box(0, 9.1, 0, 2.4, 2.0, 2.0, "#a9a78a", BRICK)
    t_.box(0, 8.9, 1.02, 0.9, 1.4, 0.05, INK)
    _put(k, "monkey", 4.6, 0, -3.2, -1.0, t=0.4)
    P.monkey(k.m, k.at(-6.4, 7.0, -4.8), R=k.R @ rot(-0.8), hang=True, t=0.3)
    _put(k, "parrot", 8.3, 0, -3.0, -2.2, t=0.3)
    _put(k, "snake", -1.6, 0.05, -3.4, 0.1, t=0.7, s=0.75)
    _put(k, "frog", -6.9, 0, -2.9, -0.9)
    for i in range(5):
        P.butterfly(k.m, k.at(-5 + 2.7 * i, 2.6 + 0.5 * (i % 2), -2.8), R=k.R @ rot(i), t=0.05 * i + 0.1, s=0.6, colour=("#5fc8e0", ORANGE, PINK)[i % 3])
    litter(k, "summer", 6, 160, stones=40)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), monkey=(3.0, 0, -1.8, 1.9))


@place((2.6, 3.4, 11.5), (0, 2.8, -4), 56, "indoor")
def cave(k, t=0.0):
    """Stalactites, glowing crystals, an underground lake, a treasure, bats, a mine cart on rails."""
    g = np.random.default_rng(8)
    c0 = "#9a90b4"
    ground(k.m, "dirt", 40, 30, k.at(0, 0, 0))
    a = np.linspace(-0.1, pi + 0.1, 41)
    zs = np.linspace(-11, 17, 31)
    rows = []
    for z in zs:
        s = np.clip((z + 11) / 5, 0.02, 1) ** 0.5
        bump = 1 + 0.07 * np.sin(5 * a + 0.8 * z) + 0.05 * np.sin(11 * a - 1.3 * z)
        rows.append(np.stack((11.5 * s * np.cos(a) * bump, 7.6 * s * np.sin(a) * bump, 0 * a + z), 1))
    k.sheet(np.stack(rows)[::-1], c0)
    for i in range(46):  # lumps along the walls
        s = -1 if i % 2 else 1
        z = -8.5 + 0.36 * i
        x = s * (7.9 + 1.0 * sin(3 * i))
        if z < -5.5:
            x = -7 + 0.95 * (i % 16)
            if abs(x) < 2.4:
                continue
        _rock_lump(k, x, 0.3 + 0.35 * (i % 3), z if z < -5.5 or abs(x) > 6.5 else -7.5, 1.1 + 0.3 * sin(i), 0.8 + 0.5 * (i % 3), 1.0, shade(c0, 0.09 * sin(5 * i)), i, 17)
    for i in range(70):  # stalactites and stalagmites
        x, z = g.uniform(-8, 8), g.uniform(-8, 2)
        h = g.uniform(0.5, 1.9)
        top = 7.3 * np.sqrt(max(0.05, 1 - (x / 11.5) ** 2)) * np.clip((z + 11) / 5, 0.02, 1) ** 0.5
        r = 0.13 + 0.12 * h
        k.turn(x, top - h + 0.25, z, [0.012, 0.25 * r, 0.6 * r, 1.1 * r], [0, 0.35 * h, 0.7 * h, h], shade(c0, g.uniform(-0.1, 0.25)), CLOTH, n=11, round=True)
        if i % 3 == 0 and z < -3.4:
            k.turn(x, -0.05, z, [1.2 * r, 0.6 * r, 0.25 * r, 0.012], [0, 0.3 * h, 0.6 * h, 0.9 * h], shade(c0, g.uniform(-0.05, 0.25)), CLOTH, n=11, round=True)
    for i, (x, z, c, n) in enumerate(((-6.4, -4.2, "#7af0ff", 9), (6.6, -4.6, "#f07ae8", 9), (-2.4, -6.4, "#8affa0", 7), (2.9, -6.6, "#7aa8ff", 8), (8.0, -1.8, "#7af0ff", 5), (-8.0, -1.4, "#ffb86a", 5))):
        for j in range(n):
            b = 2.4 * j
            h = (1.7 if j == 0 else g.uniform(0.5, 1.2)) * (1 if i < 4 else 0.6)
            q = k.sub(x + 0.42 * np.sqrt(j / n) * cos(b) * 1.6, 0, z + 0.4 * np.sqrt(j / n) * sin(b), R=align(V(0.45 * cos(b) * (j > 0), 1, 0.45 * sin(b) * (j > 0))))
            q.turn(0, -0.1, 0, [0.1 * h + 0.05, 0.12 * h + 0.06, 0.001], [0, 0.75 * h, h + 0.1], (c, shade(c, 0.45), shade(c, -0.15))[j % 3], GLOW, n=7)
        k.solid(x, z, 1.0, 0.8, 1.6, name="crystal")
    k.ball(-0.6, 0.02, -5.0, (2.8, 0.05, 0.85), "#2f8fa8", SHINY, n=41, rows=9)
    for i in range(3):
        k.path([(-0.6 + (0.7 + 0.5 * i) * cos(b), 0.075, -5.0 + (0.2 + 0.16 * i) * sin(b)) for b in np.linspace(0, 2 * pi, 29)], 0.012, "#a9e4f2", GLOW, n=5)
    k.solid(-0.6, -5.0, 5.4, 1.5, 0.2, name="lake")
    for s in (-1, 1):  # rails and a cart
        k.path([(-8.6, 0.13, -2.55 + 0.42 * s), (8.6, 0.13, -2.55 + 0.42 * s)], 0.045, STEEL, SHINY)
    for i in range(21):
        k.box(-8.2 + 0.82 * i, 0.04, -2.55, 0.26, 0.1, 1.35, ("#7a5a3a", "#6a4a30")[i % 2], PLANKS, rot(0.05 * sin(7 * i)))
    m = k.sub(4.3, 0.12, -2.55)
    for x in (-0.55, 0.55):
        for s in (-1, 1):
            m.turn(x, 0.2, 0.42 * s, [0.001, 0.2, 0.24, 0.001], [-0.05 * s, -0.05 * s, 0.05 * s, 0.05 * s], IRON, SHINY, R=FRONT, n=21)
    for s in (-1, 1):
        m.box(0, 0.8, 0.5 * s, 1.9, 0.9, 0.07, "#8a5a36", PLANKS, tilt(0.12 * s))
        m.box(0.92 * s, 0.8, 0, 0.07, 0.9, 1.0, "#8a5a36", PLANKS, roll(-0.12 * s))
        for x in (-0.7, 0, 0.7):
            m.box(x, 0.8, 0.55 * s, 0.09, 0.95, 0.05, IRON, SHINY, tilt(0.12 * s))
    for i in range(38):
        b, q = 2.4 * i, np.sqrt((i + 0.5) / 38)
        m.soft(0.82 * q * cos(b), 1.22 + 0.22 * (1 - q), 0.42 * q * sin(b), 0.25, 0.2, 0.22, (GOLD, "#ffd84a", "#c98a2e")[i % 3], SHINY, rot(i) @ tilt(i), 0.7, 11, 7)
    m.solid(0, 0, 2.0, 1.1, 1.4, name="mine cart")
    _put(k, "chest", -4.6, 0, -4.0, 0.35, open=0.9)
    for x, z in ((-5.6, -1.9), (1.8, -3.5), (7.2, -3.3)):
        P.lantern(k.m, k.at(x, 0.75 + (0.0 if x != 1.8 else 0.0), z), R=k.R)
    for i in range(3):  # timber props of the mine
        x = -7.4 + 7.4 * i
        for s in (-1, 1):
            k.box(x + 1.7 * s, 2.3, -7.4, 0.35, 4.6, 0.35, "#7a5236", PLANKS) if i == 1 else None
    k.box(0, 4.65, -7.4, 4.4, 0.4, 0.45, "#7a5236", PLANKS)
    k.box(0, 2.2, -7.9, 3.1, 4.5, 0.2, "#1d1830", CEILING)
    for i in range(6):
        b = k.sub(-4.5 + 1.9 * i, 5.0 + 0.35 * sin(2 * i), -3 - 0.4 * i, 0.4 * i)
        b.ball(0, 0, 0, (0.07, 0.1, 0.07), "#2a2438", SHINY, n=11, rows=8)
        for s in (-1, 1):
            b.sheet([[(0, 0.05, 0), (0.18 * s, 0.17, 0), (0.42 * s, 0.1, 0)], [(0, -0.05, 0), (0.16 * s, 0.0, 0), (0.36 * s, -0.08, 0)]], "#2a2438")
            b.ball(0.03 * s, 0.03, 0.065, 0.014, "#ffd84a", GLOW, n=7, rows=5)
    for i in range(16):
        x, z = -7.6 + 1.02 * i, -1.7 - 0.25 * (i % 3)
        q = 0.16 + 0.05 * (i % 3)
        k.turn(x, 0, z, [0.05, 0.035, 0.03], [0, 0.1, q + 0.1], "#cfe8f0", GLOW, n=9)
        k.turn(x, q, z, [0.13, 0.15, 0.09, 0.001], [0.03, 0.06, 0.15, 0.18], ("#7af0ff", "#8affa0", "#f07ae8")[i % 3], GLOW, n=13, round=True)
    for i in range(80):
        x, z = g.uniform(-8, 8), g.uniform(-3.8, 5)
        q = g.uniform(0.03, 0.09)
        k.soft(x, 0.3 * q, z, 2 * q, 1.2 * q, 1.6 * q, shade(c0, g.uniform(-0.2, 0.25)), R=rot(i), e=0.7, n=9, rows=6)
    for i in range(150):  # crystals and wet stones in the walls, moss
        a_ = g.uniform(0.12, pi - 0.12)
        z = g.uniform(-6.0, 3.0)
        s_ = min(1.0, (z + 11) / 5) ** 0.5
        x, y = 10.6 * s_ * cos(a_), 7.0 * s_ * sin(a_)
        q = k.sub(x, y, z, R=align(V(-cos(a_), -sin(a_), 0.2)))
        if i % 3:
            q.ball(0, 0, 0, (0.5, 0.22, 0.4), shade(c0, 0.06 * (i % 7) - 0.18), CLOTH, n=11, rows=7)
        else:
            q.turn(0, -0.1, 0, [0.06, 0.08, 0.001], [0, 0.25, 0.4 + 0.2 * (i % 2)], ("#7af0ff", "#f07ae8", "#8affa0", "#ffd86a")[i % 4], GLOW, n=6)
    for i in range(160):  # gravel and small ore in the ground
        x, z = g.uniform(-9, 9), g.uniform(-7.5, 7)
        q = g.uniform(0.04, 0.12)
        k.ball(x, 0.2 * q, z, (q, 0.6 * q, 0.8 * q), shade((c0, GOLD, "#7aa8c0")[0 if i % 8 else 1 + i % 16 // 8], 0.05 * (i % 6) - 0.1), SHINY if i % 8 == 0 else CLOTH, n=7, rows=5)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), treasure=(-3.0, 0, -3.4, -pi / 2))


@place((3.2, 3.4, 12.5), (0, 2.8, -6), 56)
def arctic(k, t=0.0):
    """Ice, igloos, a frozen sea with floes, penguins, a whale, a husky's sled."""
    g = np.random.default_rng(9)
    ice = "#cfe6f4"
    n = 40
    x, z = np.meshgrid(np.linspace(-200, 200, n) + k.o[0], np.linspace(-190, -9, n) + k.o[2])
    k.m.add(np.stack((x, 0 * x - 0.7 + k.o[1], z), 2), WATER, ink("#2f86b0"), n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)
    hill = lambda x, z: 0.1 * np.sin(0.8 * x) * np.cos(0.7 * z) * np.clip((np.abs(z - k.o[2]) - 1.7) / 2, 0, 1) + 0.6 * np.clip((z - k.o[2] - 5) / 8, 0, 1) ** 2
    ground(k.m, "snow", 130, 40, k.at(0, 0, 9), hill, 0.9)
    for i in range(60):  # the broken edge
        x = -30 + 1.02 * i
        k.soft(x, -0.45, -11 - 0.5 * sin(2.3 * i), 1.3, 1.0 + 0.3 * (i % 2), 1.4, ("#e4f2fa", ice, "#b8dcef")[i % 3], SHINY, rot(0.4 * i), 0.35, 13, 8)
    for i in range(26):  # floes
        x, z = g.uniform(-45, 45), g.uniform(-60, -15)
        q = g.uniform(1.2, 3.4)
        k.soft(x, -0.6, z, 2 * q, 0.5, 1.5 * q, ("#f2f9fd", "#dcedf7")[i % 2], SHINY, rot(i), 0.4, 15, 8)
    for i, (x, z, h) in enumerate(((-24, -52, 15), (18, -62, 20), (40, -50, 12), (-48, -66, 18))):  # icebergs
        for j in range(7):
            a = 2.4 * j
            q = h * (0.55 if j else 1.0) * g.uniform(0.7, 1.0)
            k.turn(x + 0.4 * h * np.sqrt(j / 7) * cos(a), -1, z + 0.3 * h * np.sqrt(j / 7) * sin(a), [0.42 * q, 0.4 * q, 0.24 * q, 0.07 * q, 0.001], [0, 0.2 * q, 0.6 * q, 0.95 * q, q], ("#e8f5fc", "#c4e2f2", "#a9d4ec")[j % 3], SHINY, rot(j), 7)
    q = k.sub(-5.6, 0, -5.2)  # the igloo: rows of blocks
    for j in range(7):
        b0, b1 = j * pi / 14, (j + 1) * pi / 14
        m = max(5, round(20 * cos((b0 + b1) / 2)))
        for i in range(m):
            a0, a1 = 2 * pi * (i + 0.5 * (j % 2)) / m, 2 * pi * (i + 0.94 + 0.5 * (j % 2)) / m
            am = (a0 + a1) / 2
            if j < 3 and abs(((am - pi / 2 + pi) % (2 * pi)) - pi) < 0.4:
                continue
            c = [[V(R_ * cos(b) * cos(a), R_ * 0.95 * sin(b), R_ * cos(b) * sin(a)) for a in np.linspace(a0, a1, 4)] for R_, b in ((2.35, b0 + 0.012), (2.52, b0 + 0.02), (2.52, b1 - 0.02), (2.35, b1 - 0.01))]
            q.sheet(c, ("#f4fafe", "#e2f0f8", "#d3e8f4")[(i + 2 * j) % 3])
    q.ball(0, 0, 0, (2.36, 2.24, 2.36), "#a9cfe2", CLOTH, n=33, rows=17)
    for i in range(7):
        a = i * pi / 6
        q.box(0.95 * cos(a), 1.15 * sin(a) + 0.12, 2.75, 0.42, 0.4, 0.95, ("#f4fafe", "#dcecf6")[i % 2], SHINY, roll(a))
    q.ball(0, 0.4, 2.45, (0.75, 0.85, 0.12), "#243a5a", CLOTH)
    q.solid(0, 0.3, 4.9, 5.4, 2.6, name="igloo")
    for i, (x, z, s, y) in enumerate(((2.2, -3.4, 1.0, 0.4), (3.3, -4.2, 0.85, -0.4), (4.3, -3.2, 0.6, 2.4), (1.0, -4.8, 0.9, 1.2))):
        _put(k, "penguin", x, 0, z, y - pi / 2 + 0.3, s, t=0.3 * i, scarf=(RED, TEAL, GOLD, None)[i])
    P.whale(k.m, k.at(9, -0.7, -24), R=k.R @ rot(0.5), t=0.4)
    P.flag(k.m, k.at(-1.6, 0, -4.6), R=k.R, s=1.0)
    s = k.sub(8.0, 0, -3.8, 0.2)  # a sled with bags
    for d in (-1, 1):
        s.path([(-1.6, 0.06, 0.4 * d), (1.2, 0.06, 0.4 * d), (1.7, 0.35, 0.4 * d), (1.6, 0.75, 0.4 * d)], 0.05, WOOD, bend=True)
        for x in (-1.2, 0, 1.0):
            s.rod((x, 0.06, 0.4 * d), (x, 0.42, 0.36 * d), 0.035, WOOD)
        s.path([(-1.4, 0.42, 0.38 * d), (-1.65, 1.3, 0.38 * d)], 0.035, WOOD)
    s.rod((-1.65, 1.3, -0.38), (-1.65, 1.3, 0.38), 0.035, WOOD)
    for i in range(5):
        s.box(0, 0.44, -0.32 + 0.16 * i, 2.7, 0.05, 0.13, "#c99a5e", PLANKS)
    for i in range(3):
        s.soft(-0.8 + 0.75 * i, 0.72, 0, 0.7, 0.5, 0.7, (RED, TEAL, "#c9a87a")[i], CLOTH, e=0.45)
        s.path([(-0.8 + 0.75 * i, 0.48, 0.37), (-0.8 + 0.75 * i, 0.99, 0.0), (-0.8 + 0.75 * i, 0.48, -0.37)], 0.025, "#8a6a4a", CLOTH, n=6, bend=True)
    s.solid(0, 0, 3.4, 1.0, 1.3, name="sled")
    _put(k, "dog", 11.0, 0, -3.4, 0.1, colour="#8f96a8", s=1.1)
    for i in range(5):
        x = -11 - 1.4 * i
        k.turn(x, -0.1, -4.5 - 1.3 * (i % 3), [0.5, 0.42, 0.2, 0.001], [0, 0.6, 1.6 + 0.4 * i, 2.2 + 0.5 * i], ("#cfe8f6", "#b0d8ee")[i % 2], SHINY, rot(i), 7)
    for i in range(9):  # northern lights
        u = np.linspace(-1, 1, 41)
        c = ("#7affc0", "#7ae0ff", "#b08aff")[i % 3]
        z = -150 - 3 * i
        base = 44 + 4 * i + 7 * np.sin(3 * u + 0.7 * i)
        k.sheet([np.stack((120 * u, base + h, 0 * u + z + 5 * np.sin(5 * u + i)), 1) for h in (0, 1.2)], c, SPACE)
    for i in range(120):
        x, z = g.uniform(-16, 16), g.uniform(-9, 7)
        if abs(z) < 1.6:
            continue
        q = g.uniform(0.05, 0.2)
        k.soft(x, 0.25 * q, z, 2 * q, 1.2 * q, 1.7 * q, ("#e8f4fb", "#d4e8f5", "#c0dcee")[i % 3], SHINY, rot(i), 0.6, 9, 6)
    k.can(-1.0, 0.0, -7.6, 0.75, 0.03, "#2f86b0", SHINY, n=29)  # a hole for fishing
    k.path([(-1.0 + 0.78 * cos(a), 0.05, -7.6 + 0.78 * sin(a)) for a in np.linspace(0, 2 * pi, 25)], 0.1, "#e8f4fb", CLOTH, n=8)
    _put(k, "fish", 0.4, 0.06, -7.2, 0.4)
    _put(k, "bucket", 0.7, 0, -7.9)
    for i in range(150):  # snow lumps, tracks and glints of ice
        x, z = g.uniform(-20, 20), g.uniform(-10, 8)
        y = float(hill(np.array(x + k.o[0]), np.array(z + k.o[2])))
        if i % 2:
            k.ball(x, y - 0.02, z, (0.35, 0.09, 0.28), ("#fbfdff", "#eef6fb")[i % 4 // 2], CLOTH, n=11, rows=7)
        else:
            _star5(k, x, y + 0.05, z, 0.07, shade("#bfe8ff", 0.1 * (i % 5)), GLOW, 4, 0.25)
    for i in range(3):  # fish on a rack
        P.fish(k.m, k.at(6.0 + 0.4 * i, 1.35, -5.4), R=k.R @ roll(pi / 2), colour=("#7fa3bd", "#d88a6a", "#a9b8c9")[i], s=0.7)
    for x in (5.6, 7.2):
        k.rod((x, 0, -5.45), (x, 2.0, -5.45), 0.05, WOOD)
    k.rod((5.4, 1.95, -5.45), (7.4, 1.95, -5.45), 0.04, WOOD)
    for i in range(80):
        x, z = g.uniform(-18, 18), g.uniform(-10, -2.4)
        k.soft(x, float(hill(np.array(x + k.o[0]), np.array(z + k.o[2]))) + 0.03, z, 0.3, 0.14, 0.24, shade(ice, 0.08 * (i % 7) - 0.2), SHINY, rot(i), 0.5, 9, 6)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), igloo=(-5.6, 0, -1.6, 0), hole=(-1.0, 0, -6.3, pi))


# ---------- outdoor, in the city ----------
@place((2.6, 3.8, 12), (0, 2.8, -4), 56)
def rooftop(k, light="day"):
    """The top of a high house: a parapet, water tank, pigeons, a garden table, the skyline."""
    ground(k.m, "tiles", 26, 14, k.at(0, 0, 1.2))
    k.box(0, -10.1, 1.2, 26, 20, 14, "#c98f6a", BRICK)
    k.box(0, 0.55, -5.7, 26, 1.1, 0.4, "#c98f6a", BRICK)
    k.box(0, 1.15, -5.7, 26.2, 0.14, 0.62, STONE)
    k.solid(0, -5.7, 26, 0.6, 1.2, name="parapet")
    g = np.random.default_rng(4)
    for i in range(46):  # the skyline
        a = -1.25 + 2.5 * (i + 0.5) / 46
        d = g.uniform(38, 110)
        w, h = g.uniform(7, 13), g.uniform(10, 46) * (0.6 + d / 160)
        x, z = d * sin(a) * 1.15, -d * cos(a)
        c = ("#a9b4c8", "#c9b8a8", "#b8a0a0", "#9ab0b8", "#d0c4b0")[i % 5]
        k.box(x, h / 2 - 20, z, w, h + 8, w, c)
        for j in range(int(h / 3.2)):
            k.box(x, 2.0 + 3.2 * j - 16, z + w / 2 + 0.05, w - 1.4, 1.1, 0.1, ("#5f7a9a", "#ffe6a0")[(i + j) % 4 == 0], GLASS if (i + j) % 4 else GLOW)
        if i % 4 == 0:
            k.rod((x, h - 16, z), (x, h - 9, z), 0.15, IRON)
            k.ball(x, h - 9, z, 0.4, "#ff5a4a", GLOW, n=9, rows=6)
    q = k.sub(-7.6, 0, -3.2)  # a wooden water tank
    for a in range(4):
        b = a * pi / 2 + pi / 4
        q.rod((1.2 * cos(b), 0, 1.2 * sin(b)), (1.2 * cos(b), 2.1, 1.2 * sin(b)), 0.09, IRON, SHINY)
        c = b + pi / 2
        q.rod((1.2 * cos(b), 0.2, 1.2 * sin(b)), (1.2 * cos(c), 2.0, 1.2 * sin(c)), 0.04, IRON, SHINY)
    for a in range(26):
        b = a * 2 * pi / 26
        q.box(1.5 * cos(b), 3.6, 1.5 * sin(b), 0.36, 3.0, 0.12, ("#8a5a36", "#7a4e30", "#99683f")[a % 3], PLANKS, rot(pi / 2 - b))
    for y in (2.5, 3.6, 4.7):
        q.path([(1.58 * cos(b), y, 1.58 * sin(b)) for b in np.linspace(0, 2 * pi, 37)], 0.035, IRON, SHINY, n=6)
    q.turn(0, 5.1, 0, [1.75, 1.7, 0.1, 0.001], [0, 0.06, 1.2, 1.25], "#6a4630", PLANKS, n=33)
    q.can(0, 2.05, 0, 1.6, 0.08, IRON, n=33)
    q.solid(0, 0, 3.2, 3.2, 6, name="water tank")
    h = k.sub(6.6, 0, -3.5)  # the way out
    h.box(0, 1.9, 0, 3.4, 3.8, 2.6, "#d9b99a", BRICK)
    h.box(0, 3.9, 0, 3.8, 0.2, 3.0, IRON)
    P.door(k.m, h.at(-0.4, 0, 1.33), R=k.R, colour="#8a3a34", frame=GREY, s=0.92)
    h.path([(1.3, 0, 1.5), (1.3, 4.2, 1.5)], 0.07, STEEL, SHINY)
    h.solid(0, 0, 3.4, 2.7, 3.8, name="stair house")
    h.turn(0.9, 4.6, 0.6, [0.001, 0.5, 0.75], [0, 0.12, 0.34], WHITE, SHINY, R=tilt(1.0) @ roll(0.3), n=27)
    h.rod((0.9, 4.0, 0.6), (0.9, 4.7, 0.6), 0.05, IRON)
    for i, x in enumerate((-3.4, 1.9)):  # vents
        v = k.sub(x, 0, -4.4)
        v.box(0, 0.55, 0, 1.5, 1.1, 1.0, STEEL, SHINY)
        for j in range(6):
            v.box(0, 0.25 + 0.13 * j, 0.51, 1.2, 0.05, 0.04, GREY, SHINY)
        v.can(0, 1.1, 0, 0.45, 0.06, IRON, n=25)
        for j in range(4):
            a = j * pi / 2 + 0.3
            v.box(0.2 * cos(a), 1.19, 0.2 * sin(a), 0.36, 0.02, 0.13, INK, R=rot(-a) @ tilt(0.3))
        v.solid(0, 0, 1.5, 1.0, 1.2, name="vent")
    P.round_table(k.m, k.at(-0.7, 0, -3.0))
    spots = {}
    for d in (-1, 1):
        _put(k, "chair", -0.7 + 1.45 * d, 0, -3.0, -d * pi / 2, colour=(TEAL, GOLD)[d > 0])
        spots[f"seat_{'l' if d < 0 else 'r'}"] = (-0.7 + 1.45 * d, 0.97, -3.0, -d * pi / 2)
        _put(k, "cup", -0.7 + 0.4 * d, 1.6, -2.95, colour=(RED, BLUE)[d > 0], s=1.1)
    _put(k, "umbrella", -0.7, 2.35, -3.0, colour=RED, s=1.35)
    k.can(-0.7, 1.6, -3.0, 0.04, 2.6, CREAM)
    for i, x in enumerate((-4.9, 3.6, 9.4)):
        _planter(k, x, -2.6 if i != 1 else -4.7, 1.7, "summer", i)
    _bulbs(k, (-6.2, 4.9, -2.2), (5.0, 4.0, -2.2), 0.7, 30)
    l = k.sub(10.6, 0, -4.0)  # washing on a line
    for s in (-1, 1):
        l.rod((1.6 * s, 0, 0), (1.6 * s, 2.8, 0), 0.06, WOOD)
    l.path([(-1.6, 2.7, 0), (0, 2.55, 0), (1.6, 2.7, 0)], 0.012, WHITE, n=5, bend=True)
    for i, c in enumerate((RED, WHITE, "#8fc6d6", GOLD)):
        u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 7))
        l.sheet(np.stack((-1.3 + 0.7 * i + 0.55 * u, 2.58 - (0.9 + 0.2 * (i % 2)) * v, 0.06 * np.sin(6 * u + 3 * v + i) * v), 2), c)
    l.solid(0, 0, 3.3, 0.3, 2.8, name="washing line")
    for i in range(5):
        P.bird(k.m, k.at(-5.6 + 0.8 * i, 1.22, -5.7), R=k.R @ rot(0.5 * i))
        P.bird(k.m, k.at(2.4 + 0.55 * (i % 3), 0, -2.3 - 0.45 * (i // 3)), R=k.R @ rot(1.3 * i), colour=("#8a92a8", "#b0a8b8")[i % 2])
    k.path([(-11.4, 0, -4), (-11.4, 5, -4)], 0.05, IRON)
    for j in range(6):
        k.rod((-11.4 - 0.7 + 0.08 * j, 3.2 + 0.32 * j, -4), (-11.4 + 0.7 - 0.08 * j, 3.2 + 0.32 * j, -4), 0.02, STEEL, SHINY, 6)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), edge=(3.6, 0, -3.4, pi), door=(6.2, 0, -1.4, 0), **spots)


@place((3.0, 3.8, 12.5), (0, 2.6, -5), 56)
def pool(k):
    """An open-air swimming pool with lanes, a diving tower, loungers, a water slide."""
    ground(k.m, "tiles", 60, 17.8, k.at(0, 0, 6.7))
    ground(k.m, "grass", 200, 60, k.at(0, -0.03, -55))
    ground(k.m, "tiles", 60, 7, k.at(0, 0, -21.5))
    n = 50
    x, z = np.meshgrid(np.linspace(-14, 14, n) + k.o[0], np.linspace(-18, -2.4, n) + k.o[2])
    k.m.add(np.stack((x, 0 * x - 0.28 + k.o[1], z), 2), WATER, ink("#4fc3e6"), n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)
    for s in (-1, 1):
        ground(k.m, "tiles", 16, 15.8, k.at(22.0 * s, 0, -10.2))
    for i in range(56):  # the tiled edge
        c = (WHITE, "#2f7fc0")[i % 2]
        k.box(-13.75 + 0.5 * i, -0.02, -2.25, 0.48, 0.16, 0.42, c, SHINY)
        k.box(-13.75 + 0.5 * i, -0.02, -18.0, 0.48, 0.16, 0.42, c, SHINY)
        k.box(-13.75 + 0.5 * i, -0.3, -2.42, 0.48, 0.44, 0.06, ("#8fd0e8", "#6fb8d8")[i % 2], SHINY)
    for i in range(31):
        for s in (-1, 1):
            k.box(14.1 * s, -0.02, -2.5 - 0.5 * i, 0.42, 0.16, 0.48, (WHITE, "#2f7fc0")[i % 2], SHINY)
    for j in range(4):  # lane ropes
        z = -5.4 - 3.0 * j
        for i in range(56):
            k.ball(-13.7 + 0.5 * i, -0.24, z, (0.2, 0.11, 0.11), (RED, WHITE, WHITE, BLUE)[(i + j) % 4], SHINY, n=11, rows=7)
        k.rod((-14, -0.24, z), (14, -0.24, z), 0.025, IRON, n=5)
    for i, x in enumerate((-9.0, -6.3, 6.0)):  # starting blocks
        q = k.sub(13.0 if i == 2 else x, 0, -19.4)
        q.box(0, 0.4, 0, 1.0, 0.8, 0.9, WHITE, SHINY)
        q.label(0, 0.45, 0.46, 0.6, 0.5, str(i + 1), BLUE)
    t = k.sub(8.6, 0, -19.6)  # the diving tower
    for x in (-0.9, 0.9):
        for z_ in (-0.9, 0.9):
            t.rod((x, 0, z_), (x, 7.6, z_), 0.11, WHITE, SHINY)
    for y, c in ((3.4, BLUE), (6.4, RED)):
        t.box(0, y, 1.0, 2.2, 0.2, 4.4, c, SHINY)
        for s in (-1, 1):
            t.path([(1.05 * s, y, -1.0), (1.05 * s, y + 1.1, -1.0), (1.05 * s, y + 1.1, 1.6), (1.05 * s, y, 1.6)], 0.04, STEEL, SHINY)
    for i in range(17):
        t.rod((-0.4, 0.4 * i, -1.0), (0.4, 0.4 * i, -1.0), 0.035, STEEL, SHINY)
    s = k.sub(-9.5, 0, -20.5)  # the slide
    a = np.linspace(0, 1, 41)
    p = np.stack((2.6 * np.cos(9.5 * a), 7.0 * (1 - a) + 0.4, 2.6 * np.sin(9.5 * a) + 3.2 * a**3), 1)
    d = np.gradient(p, axis=0)
    side = np.stack((-d[:, 2], 0 * a, d[:, 0]), 1)
    side /= np.linalg.norm(side, axis=1)[:, None]
    s.sheet(np.stack([p + 0.62 * sin(b) * side + V(0, 0.62 * (1 - cos(b)), 0) for b in np.linspace(-1.5, 1.5, 11)]), "#ffb52e")
    for e in (-1, 1):
        s.path(p + 0.62 * e * side + V(0, 0.58, 0), 0.08, RED, SHINY, n=8)
    for i in range(0, 41, 5):
        s.rod((p[i, 0], -0.1, p[i, 2]), tuple(p[i]), 0.09, STEEL, SHINY)
    from .places import lounger

    spots = {}
    for i, x in enumerate((-9.4, 9.6)):
        lounger(k.sub(x, 0, -1.2, 0.0), (BLUE, RED)[i])
        _put(k, "umbrella", x + 1.3, 2.5, -1.0, colour=(GOLD, TEAL)[i], s=1.3)
        k.can(x + 1.3, 0, -1.0, 0.05, 3.0, WHITE, SHINY)
    c = k.sub(6.6, 0, -1.4)  # the lifeguard's high chair
    for x in (-0.55, 0.55):
        for z_ in (-0.45, 0.45):
            c.rod((1.35 * x, 0, 1.3 * z_), (x, 2.6, z_), 0.06, WHITE, SHINY)
    c.box(0, 2.6, 0, 1.3, 0.12, 1.1, RED)
    c.box(0, 3.3, -0.5, 1.3, 1.3, 0.1, RED)
    for i in range(5):
        c.rod((-0.62, 0.45 * i + 0.4, 0.5), (0.62, 0.45 * i + 0.4, 0.5), 0.04, WHITE, SHINY)
    P.lifebuoy(k.m, c.at(0, 1.5, 0.75), R=k.R, s=0.8)
    c.solid(0, 0, 1.6, 1.3, 3.9, name="lifeguard chair")
    _put(k, "rubber_duck", -3.0, -0.35, -4.0, 0.5, s=2.6)
    P.lifebuoy(k.m, k.at(2.4, -0.2, -6.9), R=k.R @ tilt(pi / 2 - 0.1), s=1.2, colour="#f05a9a")
    P.ball(k.m, k.at(-7.0, -0.35, -8.5), R=k.R, s=1.4)
    for x in (-11.6, 0.6):  # ladders
        for d_ in (-0.35, 0.35):
            k.path([(x + d_, -0.7, -2.7), (x + d_, 0.75, -2.65), (x + d_, 0.85, -2.2), (x + d_, 0, -1.95)], 0.045, STEEL, SHINY, bend=True)
        k.solid(x, -2.15, 0.9, 0.5, 0.9, name="ladder")
    k.solid(0, -10.3, 27.6, 15.2, 0.12, name="water")
    for i in range(18):
        x = -34 + 4 * i
        _tree(k, x, 0, -30 - 3 * (i % 3), "summer", i, "tree", 7 + i % 3, thick=0.6)
    P.fence(k.m, k.at(0, 0, -25.6), R=k.R, w=58, h=1.8)
    b = k.sub(1.5, 0, -24)
    b.box(0, 1.8, 0, 9, 3.6, 2.4, "#f4ead2", PLASTER)
    b.box(0, 3.7, 0.2, 9.6, 0.24, 3.2, TEAL, SHINY)
    b.label(0, 2.9, 1.25, 4.5, 0.75, "БАСЕЙН", TEAL)
    for i in range(6):
        b.box(-3.6 + 1.45 * i, 1.2, 1.22, 1.1, 2.3, 0.06, (TEAL, GOLD, RED, BLUE, "#8a5a9a", GREEN)[i], PLANKS)
        b.ball(-3.25 + 1.45 * i, 1.2, 1.28, 0.05, STEEL, SHINY, n=9, rows=6)
    for i, x in enumerate((-5.0, 4.0)):
        _put(k, "backpack", x, 0, -1.55, 0.4 * i, colour=(RED, GREEN)[i], s=0.8) if i else _put(k, "paper_cup", x, 0, -1.7)
        k.soft(x + 0.9, 0.06, -1.6, 0.9, 0.1, 0.5, (GOLD, PINK)[i], CLOTH, rot(0.2), 0.5)
    for i in range(14):  # wet footprints
        k.ball(-3 + 0.55 * i, 0.008, 0.3 + 0.16 * (-1) ** i, (0.14, 0.006, 0.06), "#a9c8d4", SHINY, n=11, rows=5)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(4.4, 0, 0, -pi / 2), edge=(-2.0, 0, -1.6, pi))


@place((3.0, 4.2, 13.5), (0, 3.4, -8), 58)
def stadium(k, teams=("ЗОРЯ", "МРІЯ"), score="2 : 1"):
    """A football pitch with full stands, goals, flood lights and a score board."""
    ground(k.m, "grass", 150, 90, k.at(0, -0.02, -30))
    for i in range(12):
        ground(k.m, "grass", 5.0, 36, k.at(-55 + 10 * i, 0.0, -20))
    line = lambda x, z, w, d: k.box(x, 0.02, z, w, 0.02, d, WHITE, CLOTH)
    line(0, -2.2, 60, 0.14)
    line(0, -36, 60, 0.14)
    line(0, -19, 0.14, 34)
    for s in (-1, 1):
        line(30 * s, -19, 0.14, 34)
        line(20 * s, -19, 0.14, 16)
        for z in (-11, -27):
            line(25 * s, z, 10, 0.14)
        P.football_goal(k.m, k.at(30.5 * s, 0, -19), R=k.R @ rot(-s * pi / 2), w=7, h=3.2)
    k.path([(5 * cos(a), 0.02, -19 + 5 * sin(a)) for a in np.linspace(0, 2 * pi, 49)], 0.07, WHITE, CLOTH, n=5)
    r = np.random.default_rng(2)
    skin = ("#f0c49a", "#e0a878", "#c98a5a", "#f4d2b0")
    for j in range(9):  # the stand with people
        y, z = 1.6 + 0.95 * j, -41 - 1.5 * j
        k.box(0, y - 0.6, z, 76, 1.2, 1.5, ("#8f9bb0", "#a5b0c0")[j % 2])
        for i in range(48):
            x = -36.5 + 1.55 * i + r.uniform(-0.2, 0.2)
            c = shade((RED, WHITE, BLUE, GOLD, "#2f8f5a")[r.integers(5)], 0.1 * r.integers(-3, 4)) if abs(x) > 3 else GOLD
            up_ = 0.35 * (r.uniform() > 0.6)
            k.ball(x, y + 0.55 + up_, z, (0.42, 0.62, 0.32), c, CLOTH, n=9, rows=6)
            k.ball(x, y + 1.4 + up_, z, 0.32, skin[r.integers(4)], CLOTH, n=9, rows=7)
            if up_:
                for s in (-1, 1):
                    k.rod((x + 0.32 * s, y + 0.9 + up_, z), (x + 0.6 * s, y + 1.9 + up_, z), 0.09, c, CLOTH, 5)
    k.box(0, 0.9, -39.4, 76, 1.8, 0.3, "#e8ebf2")
    for i in range(12):
        k.label(-34.8 + 6.33 * i, 0.9, -39.2, 5.6, 1.1, ("СМАК", "МРІЯ", "ВПЕРЕД!", "ЗОРЯ")[i % 4], (BLUE, RED, GOLD, TEAL)[i % 4])
    b = k.sub(0, 15.2, -57)  # the score board
    b.box(0, 0, 0, 20, 6.5, 0.6, INK, SHINY)
    b.label(-6.3, 1.4, 0.35, 5.8, 1.7, teams[0], INK)
    b.label(6.3, 1.4, 0.35, 5.8, 1.7, teams[1], INK)
    b.label(0, -1.0, 0.35, 7.5, 3.2, score, INK)
    b.label(0, 2.3, 0.35, 3.0, 0.9, "89:59", RED)
    for x in (-8, 8):
        b.rod((x, -3, -0.3), (x, -9, -0.3), 0.35, IRON)
    for s in (-1, 1):
        for x in (26, 44):
            l = k.sub(x * s, 0, -44)
            l.rod((0, 0, 0), (0, 22, 0), 0.4, STEEL, SHINY)
            l.box(0, 23, 0.2, 6, 3.4, 0.4, IRON)
            for i in range(6):
                for j in range(3):
                    l.ball(-2.4 + 0.96 * i, 22 + 1.0 * j, 0.5, (0.4, 0.4, 0.15), "#fff8dc", GLOW, n=13, rows=8)
    for i in range(5):  # flags over the stand
        P.flag(k.m, k.at(-32 + 16 * i, 10.2, -55), R=k.R, s=3.0, t=0.3 * i)
    k.box(0, 0.006, 1.4, 60, 0.012, 7.0, "#c96a4a", CLOTH)  # the running track, where the actors are
    for i in range(6):
        line(0, -1.4 + 1.2 * i, 60, 0.08)
    d = k.sub(-7.6, 0, -4.2)  # the bench for substitutes
    d.box(0, 1.3, -0.75, 5.0, 2.6, 0.1, "#cfe4ee", SHINY)
    u, v = np.meshgrid(np.linspace(-2.5, 2.5, 9), np.linspace(0, 1.5, 9))
    d.sheet(np.stack((u, 2.55 + 0.35 * np.sin(v), -0.75 + 1.5 * np.sin(v)), 2), "#8fc6e0")
    spots = {}
    for i in range(4):
        d.soft(-1.8 + 1.2 * i, 0.85, 0, 0.95, 0.2, 0.8, BLUE, SHINY, e=0.4)
        d.soft(-1.8 + 1.2 * i, 1.5, -0.45, 0.95, 1.1, 0.16, BLUE, SHINY, tilt(-0.1), 0.4)
        spots[f"seat_{'abcd'[i]}"] = (-9.4 + 1.2 * i, 0.97, -4.15, 0)
    d.box(0, 0.4, -0.1, 4.8, 0.7, 0.5, IRON)
    d.solid(0, 0, 5.0, 0.8, 0.94, name="team bench")
    d.solid(0, -0.7, 5.0, 0.3, 2.7, name="team bench back")
    P.ball(k.m, k.at(3.0, 0, -3.4), R=k.R, colours=(WHITE, INK, WHITE), r=0.4)
    P.trophy(k.m, k.at(6.6, 1.6, -3.6), R=k.R, s=1.6)
    k.box(6.6, 0.8, -3.6, 1.0, 1.6, 1.0, "#2b3a66", SHINY)
    k.label(6.6, 0.9, -3.08, 0.85, 0.35, "КУБОК", "#2b3a66")
    k.solid(6.6, -3.6, 1.0, 1.0, 2.5, name="cup stand")
    for i in range(6):
        _put(k, "cone", 9.0 + 0.9 * i, 0, -3.2 - 0.5 * (i % 2), s=0.6)
    for i in range(24):  # the coloured barrier in front of the track
        k.box(-23 + 2.0 * i, 0.25, -5.6, 1.9, 0.5, 0.12, shade((BLUE, GOLD, RED, TEAL)[i % 4], 0.08 * (i % 6) - 0.2), SHINY)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), ball=(1.9, 0, -3.4, pi / 2), **spots)


@place((3.0, 3.4, 12.5), (0, 3.0, -6), 56, "dusk")
def graveyard(k, season="autumn"):
    """Old graves, bare trees, an iron fence, a crypt, pumpkins, a church on the hill."""
    hill = lambda x, z: 5.5 * np.exp(-(((x - k.o[0] - 14) / 13) ** 2) - ((z - k.o[2] + 40) / 12) ** 2) + 0.12 * np.sin(0.7 * x) * np.clip((np.abs(z - k.o[2]) - 1.7) / 2, 0, 1)
    ground(k.m, "grass", 150, 100, k.at(0, -0.01, -30), hill)
    ground(k.m, "dirt", 70, 3.4, k.at(0, 0.02, 0))
    r = np.random.default_rng(7)
    names = ("Р.І.П.", "ТУТ СПЛЯТЬ", "ДІД ПАНАС", "НЕ БУДИТИ", "Я Ж КАЗАВ")
    for i, (x, z) in enumerate(((-8.8, -4.0), (-5.6, -3.8), (-2.2, -4.2), (2.9, -3.9), (-7.2, -8.4), (-3.4, -8.8), (0.6, -8.6), (4.6, -8.8))):
        P.gravestone(k.m, k.at(x, 0, z), R=k.R @ rot(0.12 * sin(5 * i)) @ roll(0.05 * sin(3 * i)), text=names[i % 5], colour=("#9a9ca8", "#8a8f9a", "#a5a29a")[i % 3], flowers=i % 3 == 0)
    c = k.sub(8.6, 0, -7.0, -0.25)  # the crypt
    c.box(0, 0.2, 0, 5.4, 0.4, 5.0, "#8a8794", BRICK)
    c.box(0, 2.2, -0.3, 4.6, 3.8, 3.8, "#9a97a4", BRICK)
    for x in (-1.9, -0.95, 0.95, 1.9):
        c.turn(x, 0.4, 1.95, [0.3, 0.3, 0.23, 0.22, 0.32], [0, 0.15, 0.25, 3.3, 3.55], "#b5b2bd", n=17)
    c.box(0, 4.1, 0.2, 5.2, 0.4, 4.8, "#8a8794")
    for j in range(5):
        c.box(0, 4.45 + 0.28 * j, 2.2 - 0.05 * j, 5.0 - 1.0 * j, 0.28, 0.6, "#a5a2ae")
        c.box(0, 4.45 + 0.28 * j, 0, 5.0 - 1.0 * j, 0.28, 4.2, "#8f8c99")
    c.box(0, 1.8, 1.62, 1.4, 2.8, 0.1, "#3a4a44")
    for i in range(5):
        c.rod((-0.55 + 0.275 * i, 0.5, 1.72), (-0.55 + 0.275 * i, 3.1, 1.72), 0.04, IRON, SHINY)
    c.solid(0, 0, 5.4, 5.0, 5, name="crypt")
    for i in range(54):  # an iron fence
        x = -26 + 1.0 * i
        k.rod((x, 0, -12.6), (x, 2.1, -12.6), 0.045, INK, SHINY, 7)
        k.turn(x, 2.1, -12.6, [0.05, 0.1, 0.001], [0, 0.1, 0.38], INK, SHINY, n=7)
    for y in (0.4, 1.8):
        k.box(0.5, y, -12.6, 54, 0.08, 0.08, INK, SHINY)

    def bare(x, z, h, seed):
        g = np.random.default_rng(seed)
        y0 = float(hill(np.array(x + k.o[0]), np.array(z + k.o[2])))

        def limb(p, d, L, w, n):
            q = p + d * L
            m = (p + q) / 2 + g.normal(size=3) * 0.1 * L
            k.path([p, m, q], [w, 0.8 * w, 0.55 * w], "#4a3a3a", LEAF, n=9 if n > 2 else 6, bend=True)
            if n:
                for _ in range(3 if n > 1 else 2):
                    e = d + g.normal(size=3) * V(0.75, 0.35, 0.6)
                    limb(q, e / np.linalg.norm(e), L * g.uniform(0.6, 0.78), 0.55 * w, n - 1)

        limb(V(x, y0 - 0.1, z), V(0.05, 1, 0), 0.34 * h, 0.06 * h, 4)
        k.solid(x, z, 0.12 * h, 0.12 * h, h, name="tree")

    bare(-11.6, -6.4, 7.5, 1)
    bare(-0.6, -11.2, 8.0, 2)
    bare(13.8, -10.5, 7.0, 3)
    bare(-19, -15, 9.0, 4)
    h = k.sub(14, 5.3, -42)  # a small church
    h.box(0, 2.5, 0, 6, 5, 8, "#7a7488", BRICK)
    h.box(0, 5.2, 2.5, 3, 7, 3, "#857f94", BRICK)
    h.turn(0, 8.7, 2.5, [2.2, 2.1, 0.05, 0.001], [0, 0.1, 6, 6.1], "#3a3448", n=5)
    h.box(0, 6.8, 4.02, 0.9, 1.5, 0.05, "#ffc96a", GLOW)
    h.box(0, 1.2, 4.05, 1.3, 2.4, 0.1, "#3a2a2a")
    for x in (-2, 2):
        h.box(x, 2.6, 4.02, 0.8, 1.6, 0.05, "#ffc96a", GLOW)
    k.ball(-34, 40, -110, 9, "#fff6d0", SPACE, n=41, rows=27)
    for x, z, q in ((-4.0, -2.4, 0.45), (1.2, -2.7, 0.55), (4.9, -2.8, 0.38), (10.4, -3.0, 0.5)):
        _put(k, "pumpkin", x, 0, z, 0.4 * sin(5 * x), r=q, t=0.1 * x)
    for x, z in ((-7.2, -2.6), (6.3, -3.1)):
        P.lantern(k.m, k.at(x, 0.75, z), R=k.R)
    P.owl(k.m, k.at(-11.2, 3.2, -5.9), R=k.R @ rot(-0.8), branch=False)
    for i in range(6):
        b = k.sub(-9 + 3.4 * i, 7.4 + 0.8 * sin(3 * i), -14, 0.3 * i, 2.0)
        b.ball(0, 0, 0, (0.07, 0.1, 0.07), "#2a2438", SHINY, n=11, rows=8)
        for s in (-1, 1):
            b.sheet([[(0, 0.05, 0), (0.18 * s, 0.17, 0), (0.42 * s, 0.1, 0)], [(0, -0.05, 0), (0.16 * s, 0.0, 0), (0.36 * s, -0.08, 0)]], "#2a2438")
    for i in range(90):
        x, z = r.uniform(-16, 16), r.uniform(-11, 7)
        if abs(z) > 1.9 and not (5 < x < 12 and z < -4):
            P.tuft(k.m, k.at(x, float(hill(np.array(x + k.o[0]), np.array(z + k.o[2]))), z), seed=i, colour=("#7a8a4a", "#8a8a4f", "#6a7a48")[i % 3], h=0.5 + 0.3 * (i % 3))
    litter(k, season, 9, 260, stones=50)
    return dict(left=(-5, 0, 0, pi / 2), middle=(0, 0, 0, 0), right=(5, 0, 0, -pi / 2), grave=(0.3, 0, -3.6, 0.3))
