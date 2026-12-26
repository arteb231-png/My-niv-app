"""The third part of the catalogue: things for the hands, food, home, work, science, law, sea, holidays, transport, beasts.

Use them as props.NAME, like the rest.
"""

from math import cos, pi, sin

import numpy as np

from .core import V, align, eye3, roll, rot, tilt
from .kit import BRICK, CLOTH, GLASS, GLOW, LEAF, PLANKS, SHINY, WATER, WOODEN, shade
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD, _bolts, _ring, _slats, _wheel, prop
from .props_more import FRONT, GREY, RUBBER, SIDE, STEEL, WHITE, _castor, _circle

PINK, ORANGE, PURPLE, SKIN = "#f4b6c8", "#f0912a", "#7a4fa0", "#f0c49a"


def _star5(k, x, y, z, r, colour, kind=SHINY, points=5, inner=0.45, R=eye3, thick=0.25):
    """A solid star that faces +Z."""
    a = np.arange(2 * points + 1) * pi / points
    q = np.stack((np.sin(a), np.cos(a), 0 * a), 1) * np.where(np.arange(2 * points + 1) % 2, inner, 1.0)[:, None] * r
    c = V(0, 0, thick * r)
    k.sheet((np.stack([0 * q + c, 0.7 * q + 0.6 * c, q, 0.7 * q - 0.6 * c, 0 * q - c]) @ R.T + V(x, y, z)), colour, kind)


def _screen(k, x, y, z, w, h, colour="#7af0a0", back="#14202c", R=eye3, seed=0):
    """A glowing display with a curve and rows of data, facing +Z."""
    q = k.sub(x, y, z, R=R)
    q.box(0, 0, 0, w, h, 0.02, back, SHINY)
    u = np.linspace(-0.44, 0.44, 25)
    q.path(np.c_[u * w, 0.16 * h + 0.13 * h * np.sin(13 * u + seed) * np.cos(31 * u), 0 * u + 0.016], 0.011 * min(1, 2 * h), colour, GLOW, n=4)
    for i in range(4):
        n = 0.5 + 0.35 * sin(3 * i + seed)
        q.box((-0.44 + 0.44 * n) * w, (-0.1 - 0.1 * i) * h, 0.014, 0.88 * n * w, 0.035 * h, 0.008, (colour, "#ffd257", "#7ac8ff", "#ff8a7a")[(i + seed) % 4], GLOW)


def _buttons(k, x, y, z, nx, ny, step, r=0.03, R=eye3, colours=(RED, GOLD, "#7af0a0", BLUE, WHITE), kind=SHINY):
    """Round buttons on a panel that faces +Z."""
    q = k.sub(x, y, z, R=R)
    for i in range(nx):
        for j in range(ny):
            q.ball((i - (nx - 1) / 2) * step, (j - (ny - 1) / 2) * step, 0, (r, r, 0.6 * r), colours[(i * 3 + j * 2) % len(colours)], kind, n=9, rows=6)


# ---------- things for the hands ----------
@prop("hand", s=2.4)
def wand(k, star=False):
    """A magic wand along +Y; the place is the grip."""
    k.turn(0, -0.16, 0, [0.001, 0.035, 0.04, 0.028, 0.034, 0.028, 0.034, 0.024, 0.02, 0.014, 0.001], [0, 0, 0.04, 0.08, 0.13, 0.17, 0.22, 0.27, 0.45, 0.78, 0.79], DARKWOOD, SHINY, n=15)
    for y in (-0.06, 0.06, 0.11):
        k.turn(0, y, 0, [0.03, 0.038, 0.03], [0, 0.01, 0.02], GOLD, SHINY, n=13)
    k.path([(0.03 * cos(a), 0.12 + 0.028 * a, 0.03 * sin(a)) for a in np.linspace(0, 9, 28)], 0.005, GOLD, SHINY, n=5)
    k.ball(0, -0.17, 0, 0.034, RED, SHINY, n=13, rows=9)
    if star:
        _star5(k, 0, 0.74, 0, 0.15, GOLD, GLOW)
    else:
        k.ball(0, 0.64, 0, 0.03, "#fff3b0", GLOW, n=11, rows=8)


@prop("hand", s=2)
def drumstick(k, colour="#e2bd8c"):
    k.turn(0, -0.14, 0, [0.001, 0.02, 0.025, 0.024, 0.022, 0.013, 0.01, 0.024, 0.02, 0.001], [0, 0.005, 0.03, 0.3, 0.55, 0.75, 0.78, 0.82, 0.85, 0.86], colour, SHINY, n=13, round=True)
    for y in (0.06, 0.09):
        k.turn(0, y, 0, [0.024, 0.0262, 0.024], [0, 0.01, 0.02], RED, n=11)


@prop("hand", s=2)
def paint_brush(k, colour=BLUE, size=1.0):
    """A flat brush with paint; bristles up."""
    k.turn(0, -0.2, 0, [0.001, 0.02, 0.034, 0.03, 0.024, 0.04, 0.045, 0.001], [0, 0, 0.05, 0.14, 0.24, 0.33, 0.38, 0.38], ORANGE, SHINY, n=15, round=True)
    k.box(0, 0.24, 0, 0.2 * size, 0.13, 0.055, STEEL, SHINY)
    _bolts(k, [(-0.07 * size, 0.24, 0.028), (0.07 * size, 0.24, 0.028)], 0.01)
    for i in range(13):
        x = (-0.09 + 0.015 * i) * size
        k.path([(x, 0.3, 0), (1.05 * x, 0.42, 0), (0.95 * x, 0.52 + 0.012 * (i % 3), 0)], [0.012, 0.013, 0.004], "#d9b98a", CLOTH, n=6)
    k.soft(0, 0.47, 0, 0.21 * size, 0.13, 0.07, colour, SHINY, e=0.55)


@prop("hand", s=2)
def binoculars(k, colour=INK):
    """Look along +Z."""
    for s in (-1, 1):
        k.turn(0.085 * s, 0, 0, [0.001, 0.045, 0.05, 0.05, 0.06, 0.085, 0.09, 0.08], [-0.17, -0.17, -0.14, -0.05, 0.02, 0.1, 0.16, 0.17], colour, SHINY, R=FRONT, n=25)
        k.ball(0.085 * s, 0, 0.155, (0.078, 0.078, 0.02), "#7ac8ff", GLASS, n=17, rows=9)
        for z in (-0.12, 0.03, 0.15):
            k.turn(0.085 * s, 0, z, [0.05, 0.062 if z < 0.1 else 0.095, 0.05], [0, 0.01, 0.02], GOLD, SHINY, R=FRONT, n=21)
    k.rod((-0.05, 0.02, -0.03), (0.05, 0.02, -0.03), 0.022, STEEL, SHINY)
    k.can(0, 0, -0.07, 0.03, 0.08, STEEL, SHINY, R=FRONT, n=15)
    k.path([(-0.14, 0, -0.05), (-0.2, -0.22, -0.1), (0, -0.36, -0.12), (0.2, -0.22, -0.1), (0.14, 0, -0.05)], 0.01, "#7a4a2c", CLOTH, n=6, bend=True)


@prop("hand", s=2)
def hourglass(k, left=0.6):
    """Sand time; left is what remains on top (1..0)."""
    for y in (0, 0.5):
        k.turn(0, y, 0, [0.001, 0.17, 0.18, 0.15, 0.001], [0, 0, 0.025, 0.05, 0.05], DARKWOOD, SHINY, n=25)
    for i in range(4):
        a = i * pi / 2 + pi / 4
        k.turn(0.145 * cos(a), 0.05, 0.145 * sin(a), [0.012, 0.02, 0.012, 0.022, 0.012, 0.02, 0.012], [0, 0.05, 0.12, 0.225, 0.33, 0.4, 0.45], WOOD, SHINY, n=11, round=True)
    k.turn(0, 0.05, 0, [0.09, 0.12, 0.1, 0.018, 0.1, 0.12, 0.09], [0, 0.06, 0.15, 0.225, 0.3, 0.39, 0.45], "#d8eef4", GLASS, n=25, round=True)
    wall = lambda v: 0.004 + np.interp(v, [0, 0.06, 0.15, 0.225, 0.3, 0.39, 0.45], [0.09, 0.12, 0.1, 0.022, 0.1, 0.12, 0.09])  # sand lies against the glass
    for a, b in ((0.0, 0.04 + 0.1 * (1 - left)), (0.23, 0.24 + 0.17 * left)):
        v = np.linspace(a, b, 9)
        k.turn(0, 0.05, 0, [0.001, *wall(v), 0.001], [a, *v, b + 0.004], GOLD, n=25, round=True)
    if left > 0.02:
        k.rod((0, 0.08, 0), (0, 0.29, 0), 0.006, GOLD, n=5)


@prop("hand", s=1.8, t=0.4)
def candle(k, t=0.0, holder=True, lit=True, h=0.36):
    """A candle in a holder with a handle."""
    if holder:
        k.turn(0, 0, 0, [0.001, 0.13, 0.19, 0.2, 0.17, 0.06, 0.06, 0.05], [0, 0, 0.02, 0.05, 0.03, 0.03, 0.1, 0.1], GOLD, SHINY, n=29)
        k.path([(0.18, 0.04, 0), (0.28, 0.1, 0), (0.24, 0.17, 0), (0.17, 0.08, 0)], 0.014, GOLD, SHINY, n=8, bend=True)
    k.turn(0, 0.05, 0, [0.001, 0.05, 0.05, 0.042, 0.001], [0, 0, h, h + 0.012, h], "#fbf1d8", CLOTH, n=17)
    for i in range(4):
        a = 1.7 * i
        k.path([(0.046 * cos(a), 0.05 + h, 0.046 * sin(a)), (0.054 * cos(a), h - 0.04 * i, 0.054 * sin(a)), (0.052 * cos(a), h - 0.03 - 0.05 * i, 0.052 * sin(a))], [0.012, 0.012, 0.017], "#fff8e8", CLOTH, n=7, bend=True)
    k.rod((0, 0.05 + h, 0), (0.004, 0.1 + h, 0), 0.006, INK, n=5)
    if lit:
        w = 0.012 * sin(9 * t)
        k.path([(0, 0.08 + h, 0), (w * 0.4, 0.13 + h, 0), (w, 0.18 + h, 0), (1.6 * w, 0.25 + h, 0)], [0.012, 0.032, 0.024, 0.002], "#ff9a2e", GLOW, n=9, bend=True)
        k.path([(0, 0.09 + h, 0.018), (w * 0.4, 0.13 + h, 0.02), (w, 0.18 + h, 0.012)], [0.008, 0.017, 0.002], "#fff3b0", GLOW, n=7, bend=True)


@prop("hand", s=1.3)
def lantern(k, colour=IRON, lit=True):
    """Hangs from the hand: the place is its ring; it is 0.75 high."""
    _ring(k, 0, -0.05, 0, 0.055, 0.012, colour, SHINY)
    k.turn(0, -0.75, 0, [0.001, 0.2, 0.21, 0.17, 0.17, 0.001], [0, 0, 0.03, 0.06, 0.09, 0.09], colour, SHINY, n=25)
    k.turn(0, -0.25, 0, [0.19, 0.2, 0.11, 0.05, 0.05, 0.02, 0.001], [0, 0.02, 0.08, 0.1, 0.14, 0.15, 0.15], colour, SHINY, n=25)
    k.turn(0, -0.66, 0, [0.14, 0.16, 0.14], [0, 0.2, 0.41], "#ffd98a" if lit else "#c9dfe6", GLOW if lit else GLASS, n=21, round=True)
    k.path([(0, -0.64, 0), (0, -0.52, 0), (0, -0.42, 0), (0, -0.33, 0)], [0.1, 0.17, 0.12, 0.01], "#fff3b0" if lit else GREY, GLOW if lit else SHINY, n=11, bend=True)
    for i in range(6):
        a = i * pi / 3
        k.path([(0.17 * cos(a), -0.67, 0.17 * sin(a)), (0.185 * cos(a), -0.46, 0.185 * sin(a)), (0.17 * cos(a), -0.24, 0.17 * sin(a))], 0.012, colour, SHINY, n=6, bend=True)
    k.path([(0.187 * cos(a), -0.46, 0.187 * sin(a)) for a in np.linspace(0, 2 * pi, 29)], 0.01, colour, SHINY, n=6)


@prop("hand", s=1.8)
def potion(k, colour="#7af05a", cork=True):
    """A round flask with a bubbling brew."""
    k.turn(0, 0, 0, [0.001, 0.1, 0.19, 0.2, 0.13, 0.055, 0.05, 0.075, 0.05], [0, 0.0, 0.1, 0.2, 0.32, 0.38, 0.5, 0.52, 0.53], "#cfe8f0", GLASS, n=29, round=True)
    k.ball(0, 0.165, 0, (0.212, 0.155, 0.212), colour, SHINY, n=27, rows=15)
    for i in range(9):
        a = 2.4 * i
        k.ball(0.14 * cos(a), 0.2 + 0.025 * (i % 6), 0.2 * abs(sin(a)) + 0.03, 0.014 + 0.007 * (i % 3), shade(colour, 0.55), GLOW, n=8, rows=6)
    if cork:
        k.turn(0, 0.5, 0, [0.001, 0.045, 0.055, 0.001], [0, 0, 0.09, 0.09], WOOD, n=15)
    k.path([(0.063 * cos(a), 0.42 + 0.004 * a, 0.063 * sin(a)) for a in np.linspace(0, 13, 33)], 0.007, "#a9713f", CLOTH, n=5)
    k.box(0.03, 0.33, 0.115, 0.11, 0.075, 0.008, CREAM, R=roll(-0.2) @ tilt(-0.4))
    k.path([(-0.14, 0.13, 0.15), (-0.155, 0.2, 0.135), (-0.12, 0.27, 0.12)], [0.008, 0.018, 0.006], WHITE, GLOW, n=7, bend=True)


@prop("hand", s=1.5, text="НАКАЗ")
def scroll(k, text="", colour="#f2dfb4"):
    """An open parchment, 0.6 wide; the place is its middle."""
    a = np.linspace(-0.4, 0.4, 17)
    k.sheet([np.c_[0 * a + x, a, 0.02 * np.sin(6 * a) + 0.012 * sin(40 * x)] for x in np.linspace(-0.27, 0.27, 9)][::-1], colour)
    for y, s in ((0.42, 1), (-0.42, -1)):
        k.rod((-0.27, y, 0.03), (0.27, y, 0.03), 0.05, colour, CLOTH, 17)
        k.path([(0.272, y + 0.004 * q * cos(q), 0.03 + 0.004 * q * sin(q)) for q in np.linspace(1, 11, 30)], 0.004, "#a9824a", n=4)
        for x in (-1, 1):
            k.turn(0.27 * x, y, 0.03, [0.03, 0.03, 0.014, 0.03, 0.001], [0, 0.03, 0.05, 0.08, 0.1], DARKWOOD, SHINY, R=align(V(x, 0, 0)), n=13)
    if text:
        k.label(0, 0.24, 0.032, 0.46, 0.13, text, colour)
    for i in range(6 if text else 9):
        k.box(-0.02 * (i % 3), (0.1 if text else 0.26) - 0.062 * i, 0.022, 0.4 - 0.05 * (i % 3), 0.012, 0.006, "#7a5a3a")
    k.can(0.16, -0.27, 0.015, 0.055, 0.025, RED, SHINY, R=FRONT, n=17)
    _star5(k, 0.16, -0.27, 0.045, 0.034, shade(RED, 0.3))


@prop("hand", s=1.6, t=0.6)
def crystal_ball(k, t=0.0, colour="#8a6af0"):
    k.turn(0, 0, 0, [0.001, 0.2, 0.22, 0.13, 0.12, 0.18, 0.16], [0, 0, 0.04, 0.08, 0.12, 0.18, 0.17], GOLD, SHINY, n=29)
    for i in range(8):
        a = i * pi / 4
        k.ball(0.205 * cos(a), 0.045, 0.205 * sin(a), 0.022, (RED, TEAL)[i % 2], SHINY, n=9, rows=7)
        k.path([(0.13 * cos(a), 0.12, 0.13 * sin(a)), (0.2 * cos(a), 0.2, 0.2 * sin(a)), (0.21 * cos(a), 0.27, 0.21 * sin(a))], [0.012, 0.014, 0.005], GOLD, SHINY, n=6, bend=True)
    k.ball(0, 0.4, 0, 0.25, colour, SHINY, n=37, rows=25)
    for j in range(3):
        k.path([(0.253 * cos(v) * cos(2.2 * v + 2 * j + t), 0.4 + 0.253 * sin(v), 0.253 * cos(v) * sin(2.2 * v + 2 * j + t)) for v in np.linspace(-1, 1.2, 19)], np.r_[0.002, np.full(17, 0.013), 0.002], shade(colour, 0.55), GLOW, n=6)
    k.ball(-0.1, 0.52, 0.19, (0.045, 0.03, 0.02), WHITE, GLOW, roll(0.6), 11, 8)


@prop("hand", s=1.4)
def bouquet(k, colours=(RED, PINK, "#fbf4e6", GOLD), wrap="#f6efe2", seed=0):
    """Flowers in paper; the place is the stems, where the hand holds them."""
    k.turn(0, -0.16, 0, [0.05, 0.04, 0.05, 0.13, 0.27, 0.3], [0, 0.1, 0.2, 0.35, 0.55, 0.62], wrap, CLOTH, n=25, round=True)
    for i in range(9):
        a = i * 2 * pi / 9
        k.path([(0.05 * cos(a), 0.0, 0.05 * sin(a)), (0.14 * cos(a), 0.2, 0.14 * sin(a)), (0.305 * cos(a), 0.46 + 0.04 * (i % 2), 0.305 * sin(a))], [0.004, 0.006, 0.012], shade(wrap, -0.12), CLOTH, n=5)
    for i in range(6):
        k.rod((0, 0.02, 0), (0.05 * cos(i), -0.24 - 0.02 * (i % 3), 0.05 * sin(i)), 0.011, GREEN, n=6)
    k.crown(0, 0.45, 0, (0.27, 0.14, 0.27), GREEN, 0.13, 0.6, seed)
    for i in range(13):
        r = 0.27 * np.sqrt((i + 0.4) / 13)
        a = 2.4 * i
        f = k.sub(r * cos(a), 0.62 - 1.2 * r * r, r * sin(a), R=align(V(1.6 * r * cos(a), 1, 1.6 * r * sin(a))))
        c = colours[i % len(colours)]
        for j, (q, n, h) in enumerate(((0.075, 6, 0), (0.048, 5, 0.03))):
            for p in range(n):
                b = p * 2 * pi / n + j
                f.ball(q * cos(b), h, q * sin(b), (0.042, 0.03, 0.042), shade(c, 0.12 * j), CLOTH, n=9, rows=6)
        f.ball(0, 0.045, 0, 0.03, GOLD if c != GOLD else "#8a5a2a", n=9, rows=6)
    for s in (-1, 1):
        k.ball(0.06 * s, 0.0, 0.07, (0.055, 0.035, 0.02), RED, SHINY, roll(0.3 * s), 13, 9)
        k.path([(0.01 * s, -0.01, 0.07), (0.05 * s, -0.12, 0.09), (0.03 * s, -0.2, 0.08)], [0.012, 0.016, 0.01], RED, SHINY, n=6, bend=True)


@prop("hand", s=2, open=1.0)
def ring_box(k, open=1.0, colour="#8f2a4a"):
    """A diamond ring in a small box; open 0..1."""
    k.soft(0, 0.07, 0, 0.3, 0.15, 0.26, colour, CLOTH, e=0.3)
    k.box(0, 0.14, 0, 0.27, 0.012, 0.23, GOLD, SHINY)
    k.soft(0, 0.15, 0, 0.24, 0.03, 0.2, CREAM, CLOTH, e=0.4)
    q = k.sub(0, 0.15, -0.13, R=tilt(-1.75 * open))
    q.soft(0, 0.045, 0.13, 0.3, 0.09, 0.26, colour, CLOTH, e=0.3)
    q.box(0, 0.0, 0.13, 0.26, 0.012, 0.22, WHITE, CLOTH)
    if open > 0.15:
        _ring(k, 0, 0.21, 0, 0.055, 0.01, GOLD, SHINY)
        k.turn(0, 0.262, 0, [0.001, 0.034, 0.024, 0.001], [0, 0.034, 0.05, 0.05], "#d8f4ff", GLOW, n=9)
        for i in range(4):
            k.rod((0, 0.262, 0), (0.026 * cos(1.57 * i), 0.29, 0.026 * sin(1.57 * i)), 0.004, GOLD, SHINY, 5)
    k.ball(0, 0.1, 0.133, (0.02, 0.02, 0.01), GOLD, SHINY, n=9, rows=6)


@prop("hand", s=2)
def handcuffs(k):
    for s in (-1, 1):
        _ring(k, 0.16 * s, 0, 0, 0.095, 0.017, STEEL, SHINY, 29)
        _ring(k, 0.16 * s, 0, 0.018, 0.095, 0.011, GREY, SHINY, 19, 0.3, 2.6)
        k.soft(0.075 * s, 0, 0, 0.07, 0.09, 0.05, STEEL, SHINY, e=0.4)
        k.ball(0.075 * s, 0.012, 0.027, (0.01, 0.01, 0.004), INK, n=8, rows=5)
        for i in range(6):
            a = 0.5 + 0.35 * i
            k.box((0.16 + 0.115 * cos(a)) * s, 0.115 * sin(a), 0, 0.012, 0.012, 0.02, GREY, SHINY, roll(a))
    for i in range(3):
        k.path([(-0.034 + 0.034 * i + 0.024 * cos(a), 0.014 * sin(a) * (1 - i % 2), 0.014 * sin(a) * (i % 2)) for a in np.linspace(0, 2 * pi, 13)], 0.007, STEEL, SHINY, n=6)


@prop("hand", s=1.7)
def gavel(k):
    """A judge's hammer along +Y with its head on top; the place is the grip."""
    k.turn(0, -0.2, 0, [0.001, 0.035, 0.04, 0.025, 0.022, 0.03, 0.02, 0.001], [0, 0.0, 0.04, 0.12, 0.3, 0.42, 0.5, 0.5], DARKWOOD, SHINY, n=17, round=True)
    k.turn(-0.2, 0.36, 0, [0.001, 0.09, 0.1, 0.1, 0.08, 0.095, 0.095, 0.08, 0.1, 0.1, 0.09, 0.001], [0, 0, 0.02, 0.08, 0.1, 0.13, 0.27, 0.3, 0.32, 0.38, 0.4, 0.4], DARKWOOD, SHINY, R=align(V(1, 0, 0)), n=25)
    for x in (-0.09, 0.07):
        k.turn(x, 0.36, 0, [0.09, 0.102, 0.09], [0, 0.01, 0.02], GOLD, SHINY, R=align(V(1, 0, 0)), n=25)


@prop("hand", s=1.2)
def racket(k, colour=RED, ball=True):
    """Tennis; the place is the grip, the head is up, the strings face +Z."""
    k.turn(0, -0.2, 0, [0.001, 0.042, 0.034, 0.03, 0.026], [0, 0, 0.04, 0.3, 0.36], INK, CLOTH, n=13)
    k.path([(0.036 * cos(a), -0.15 + 0.012 * a, 0.036 * sin(a)) for a in np.linspace(0, 24, 60)], 0.006, "#4a4550", CLOTH, n=5)
    for s in (-1, 1):
        k.path([(0, 0.14, 0), (0.06 * s, 0.3, 0), (0.17 * s, 0.44, 0)], [0.02, 0.018, 0.02], colour, SHINY, n=8, bend=True)
    c, a, b = 0.68, 0.24, 0.31
    k.path([(a * cos(q), c + b * sin(q), 0) for q in np.linspace(0, 2 * pi, 41)], 0.022, colour, SHINY, n=9)
    k.path([(a * cos(q), c + b * sin(q), 0.018) for q in np.linspace(0.4, 2.7, 21)], 0.009, WHITE, SHINY, n=6)
    for x in np.linspace(-0.2, 0.2, 11):
        h = b * np.sqrt(1 - (x / a) ** 2)
        k.rod((x, c - h, 0), (x, c + h, 0), 0.0035, WHITE, n=4)
    for y in np.linspace(-0.27, 0.27, 14):
        w = a * np.sqrt(1 - (y / b) ** 2)
        k.rod((-w, c + y, 0.004), (w, c + y, 0.004), 0.0035, WHITE, n=4)
    if ball:
        k.ball(0.3, 0.86, 0.12, 0.07, "#d6ee3f", CLOTH, n=17, rows=11)
        k.path([(0.3 + 0.071 * cos(q), 0.86 + 0.035 * sin(2 * q), 0.12 + 0.071 * sin(q) * 0.92) for q in np.linspace(0, 2 * pi, 25)], 0.005, WHITE, CLOTH, n=5)


def _strings(k, a, b, n, w, w2, colour="#e8e2d0"):
    a, b = V(*a), V(*b)
    for i in range(n):
        u = i / (n - 1) - 0.5
        k.rod(a + V(u * w, 0, 0), b + V(u * w2, 0, 0), 0.0035, colour, SHINY, 4)


@prop("hand", s=1.1)
def violin(k, colour="#a5522a", bow=True):
    """Its face looks to +Z, the neck is up; the place is the middle of the body."""
    a = np.linspace(0, 2 * pi, 57)
    y = -0.02 + 0.34 * np.sin(a)
    x = np.cos(a) * (0.2 - 0.075 * np.exp(-((y - 0.02) / 0.075) ** 2) - 0.045 * (y > 0) * np.clip(y / 0.3, 0, 1))
    edge = np.stack((x, y, 0 * a), 1)
    k.sheet(np.stack([edge * V(s, s, 1) + V(0, -0.02 * (1 - s), z) for s, z in ((0.01, 0.075), (0.6, 0.07), (0.93, 0.052), (1, 0.045), (1, -0.045), (0.93, -0.052), (0.01, -0.07))])[::-1], colour, SHINY)
    for z in (0.046, -0.046):
        k.path(edge * 1.01 + V(0, 0, z), 0.009, shade(colour, -0.4), SHINY, n=6)
    for s in (-1, 1):
        k.path([(0.075 * s, 0.05, 0.073), (0.095 * s, 0.02, 0.07), (0.075 * s, -0.05, 0.073), (0.095 * s, -0.09, 0.068)], [0.012, 0.006, 0.006, 0.012], INK, n=6, bend=True)
    k.box(0, 0.36, 0.05, 0.05, 0.44, 0.05, colour, SHINY)
    k.box(0, 0.24, 0.085, 0.052, 0.5, 0.02, INK, SHINY)
    k.box(0, -0.03, 0.1, 0.1, 0.05, 0.012, "#e2bd8c")
    k.soft(0, -0.23, 0.085, 0.07, 0.17, 0.025, INK, SHINY, e=0.5)
    _strings(k, (0, -0.16, 0.105), (0, 0.5, 0.1), 4, 0.05, 0.03)
    k.path([(0, 0.56, 0.05), (0, 0.66, 0.045), (0, 0.72, 0.0), (0, 0.68, -0.03), (0, 0.65, 0.0)], [0.026, 0.026, 0.026, 0.022, 0.018], colour, SHINY, n=9, bend=True)
    for i in range(4):
        s = 1 if i % 2 else -1
        k.rod((0, 0.56 + 0.03 * i, 0.04), (0.075 * s, 0.57 + 0.03 * i, 0.04), 0.009, INK, SHINY, 7)
        k.ball(0.08 * s, 0.57 + 0.03 * i, 0.04, (0.012, 0.02, 0.02), INK, SHINY, n=9, rows=6)
    k.soft(-0.1, -0.34, 0.06, 0.13, 0.08, 0.05, INK, SHINY, e=0.7)
    if bow:
        b = k.sub(0.02, -0.02, 0.125, R=roll(1.2))
        b.path([(0, -0.5, 0.03), (0, 0.1, 0.045), (0, 0.5, 0.05), (0, 0.56, 0.01)], 0.009, DARKWOOD, SHINY, n=7, bend=True)
        b.rod((0, -0.46, 0.0), (0, 0.55, 0.0), 0.006, WHITE, CLOTH, 6)
        b.soft(0, -0.42, 0.018, 0.02, 0.09, 0.04, INK, SHINY)


@prop("hand", s=0.9)
def bandura(k, colour="#c98a4a"):
    """The Ukrainian lute with many strings. Its face looks to +Z; the place is the middle of the body."""
    a = np.linspace(0, 2 * pi, 57)
    x = 0.42 * np.cos(a) * (1 + 0.12 * np.sin(a)) + 0.05 * np.sin(a) ** 2
    y = 0.46 * np.sin(a)
    edge = np.stack((x, y, 0 * a), 1)
    k.sheet(np.stack([edge * V(s, s, 1) + V(0, 0, z) for s, z in ((0.01, 0.105), (0.5, 0.105), (0.97, 0.1), (1, 0.09), (0.98, 0.0), (0.7, -0.09), (0.01, -0.12))])[::-1], colour, SHINY)
    k.path(edge * 1.005 + V(0, 0, 0.09), 0.018, DARKWOOD, SHINY, n=7)
    k.path(edge * 0.9 + V(0, 0, 0.102), 0.007, GOLD, SHINY, n=5)
    k.can(0.02, 0.05, 0.095, 0.11, 0.014, INK, R=FRONT, n=25)
    for i in range(12):
        b = i * pi / 6
        k.ball(0.02 + 0.145 * cos(b), 0.05 + 0.145 * sin(b), 0.108, (0.017, 0.017, 0.006), (RED, INK)[i % 2], n=8, rows=5)
    n = k.sub(-0.1, 0.38, 0.0, R=roll(0.12))
    n.box(0, 0.38, 0.05, 0.12, 0.8, 0.08, DARKWOOD, SHINY)
    n.soft(0, 0.86, 0.04, 0.2, 0.26, 0.08, DARKWOOD, SHINY, e=0.5)
    n.path([(0, 0.96, 0.04), (-0.06, 1.06, 0.03), (-0.12, 1.0, 0.0)], [0.045, 0.04, 0.02], DARKWOOD, SHINY, n=9, bend=True)
    for i in range(8):
        s = 1 if i % 2 else -1
        n.rod((0.06 * s, 0.77 + 0.028 * i, 0.04), (0.15 * s, 0.77 + 0.028 * i, 0.04), 0.012, CREAM, SHINY, 8)
    k.box(0, -0.3, 0.115, 0.46, 0.035, 0.03, DARKWOOD, SHINY)
    for i in range(6):
        k.rod((-0.13 + 0.02 * i, -0.3, 0.135), (-0.2 + 0.016 * i, 1.12, 0.1), 0.004, STEEL, SHINY, 4)
    for i in range(17):  # the short treble strings run to the rim
        b = 1.35 - 0.075 * i
        k.rod((0.0 + 0.0125 * i, -0.3, 0.135), (0.42 * cos(b) * 0.98, 0.45 * sin(b) * 0.98, 0.115), 0.0035, STEEL, SHINY, 4)
        k.can(0.42 * cos(b) * 0.99, 0.45 * sin(b) * 0.99, 0.095, 0.011, 0.045, STEEL, SHINY, R=FRONT, n=7)


@prop("hand", s=1.3)
def trumpet(k):
    """Plays to +Z; the place is the valves."""
    k.turn(0, 0.04, 0.16, [0.03, 0.03, 0.04, 0.07, 0.16, 0.19, 0.18, 0.05], [0, 0.1, 0.2, 0.3, 0.42, 0.44, 0.43, 0.25], GOLD, SHINY, R=FRONT, n=29)
    k.path([(0, 0.04, 0.2), (0, 0.04, -0.2), (0, 0.0, -0.27), (0, -0.05, -0.2), (0, -0.05, 0.22), (0, 0.0, 0.3), (0, 0.09, 0.24), (0, 0.09, -0.42)], 0.022, GOLD, SHINY, n=11, bend=True)
    k.turn(0, 0.09, -0.5, [0.045, 0.045, 0.015, 0.022], [0, 0.03, 0.06, 0.1], STEEL, SHINY, R=FRONT, n=17)
    for i in range(3):
        z = -0.06 + 0.075 * i
        k.can(0.0, -0.1, z, 0.032, 0.22, GOLD, SHINY, n=15)
        k.rod((0, 0.12, z), (0, 0.17, z), 0.009, STEEL, SHINY, 7)
        k.can(0, 0.17, z, 0.024, 0.012, CREAM, SHINY, n=11)
        k.turn(0, -0.11, z, [0.02, 0.036, 0.02], [0, 0.01, 0.02], STEEL, SHINY, n=13)


@prop("hand", s=1.0)
def accordion(k, colour=RED, squeeze=0.4):
    """Hangs on the chest and looks to +Z; squeeze 0 closed .. 1 wide open."""
    w = 0.22 + 0.5 * squeeze
    n = 13
    for i in range(n):  # the bellows
        x = -w / 2 + w * (i + 0.5) / n
        k.box(x, 0, 0, w / n * 0.75, 0.62 - 0.05 * (i % 2), 0.32 - 0.05 * (i % 2), (shade(colour, -0.35), CREAM)[i % 2], CLOTH)
    for s in (-1, 1):
        q = k.sub((w / 2 + 0.11) * s, 0, 0)
        q.soft(0, 0, 0, 0.22, 0.7, 0.38, colour, SHINY, e=0.25)
        for y in (-0.3, 0.3):
            q.box(0, y, 0, 0.225, 0.02, 0.385, GOLD, SHINY)
        for i in range(4):
            _ring(q, 0, -0.18 + 0.12 * i, 0.19, 0.04, 0.007, GOLD, SHINY, 13)
        if s > 0:
            for i in range(12):
                q.box(0.12, -0.3 + 0.054 * i, 0.12, 0.06, 0.045, 0.13, WHITE, SHINY)
                if i % 7 not in (2, 6):
                    q.box(0.14, -0.273 + 0.054 * i, 0.09, 0.05, 0.022, 0.07, INK, SHINY)
        else:
            for i in range(15):
                q.ball(-0.112, -0.2 + 0.1 * (i // 3), -0.1 + 0.1 * (i % 3), (0.012, 0.022, 0.022), WHITE, SHINY, n=9, rows=6)


@prop("hand", s=1.6, kind="rolling_pin")
def kitchen_tool(k, kind="ladle"):
    """ladle, whisk, knife, spatula, fork, spoon or rolling_pin; the place is the grip, the tool is up."""
    if kind == "rolling_pin":
        for s in (-1, 1):
            k.turn(0, 0.22 + 0.22 * s, 0, [0.03, 0.026, 0.034, 0.038, 0.001], [0, 0.03, 0.12, 0.17, 0.2], RED, SHINY, R=align(V(0, s, 0)), n=15, round=True)
            k.turn(0, 0.22 + 0.215 * s, 0, [0.03, 0.05, 0.03], [0, 0.01, 0.02], DARKWOOD, SHINY, R=align(V(0, s, 0)), n=17)
        k.turn(0, 0, 0, [0.001, 0.07, 0.078, 0.078, 0.07, 0.001], [0, 0, 0.02, 0.42, 0.44, 0.44], WOOD, n=25)
        return
    k.turn(0, -0.14, 0, [0.001, 0.02, 0.028, 0.02, 0.022, 0.001], [0, 0, 0.05, 0.14, 0.24, 0.25], RED if kind != "knife" else INK, SHINY, n=13, round=True)
    _ring(k, 0, -0.155, 0, 0.016, 0.005, STEEL, SHINY, 11)
    if kind != "knife":
        k.rod((0, 0.09, 0), (0, 0.42, 0), 0.011, STEEL, SHINY, 9)
    if kind == "ladle":
        k.turn(0, 0.42, 0.09, [0.001, 0.07, 0.105, 0.11, 0.098, 0.06, 0.001], [-0.08, -0.06, 0, 0.03, 0.03, -0.045, -0.06], STEEL, SHINY, n=25)
    elif kind == "whisk":
        for i in range(6):
            a = i * pi / 6
            k.path([(0, 0.4, 0), (0.09 * cos(a), 0.55, 0.09 * sin(a)), (0.06 * cos(a), 0.7, 0.06 * sin(a)), (0, 0.74, 0), (-0.06 * cos(a), 0.7, -0.06 * sin(a)), (-0.09 * cos(a), 0.55, -0.09 * sin(a)), (0, 0.4, 0)], 0.005, STEEL, SHINY, n=5, bend=True)
    elif kind == "knife":
        p = [(0, 0.1), (0.055, 0.11), (0.062, 0.3), (0.04, 0.42), (0.0, 0.52), (0, 0.1)]
        k.sheet([[(0.02, 0.28, z)] * 6 if j == 0 else [(x, y, z) for x, y in p] for j, z in ((0, 0.006), (1, 0.006), (1, -0.006), (0, -0.006))][::-1], STEEL, SHINY)
        k.box(0.005, 0.1, 0, 0.05, 0.025, 0.05, GOLD, SHINY)
    elif kind == "spatula":
        k.soft(0, 0.52, 0, 0.14, 0.22, 0.014, STEEL, SHINY, e=0.35)
        for x in (-0.035, 0, 0.035):
            k.box(x, 0.52, 0, 0.012, 0.14, 0.02, INK)
    elif kind == "fork":
        k.path([(-0.05, 0.62, 0), (-0.05, 0.5, 0), (0, 0.42, 0), (0.05, 0.5, 0), (0.05, 0.62, 0)], 0.011, STEEL, SHINY, bend=True)
        for x in (-0.017, 0.017):
            k.rod((x, 0.45, 0), (x, 0.62, 0), 0.009, STEEL, SHINY, 7)
    else:
        k.ball(0, 0.5, 0, (0.055, 0.09, 0.02), STEEL, SHINY)


@prop("hand", s=1.4, t=0.5)
def bomb(k, t=0.0, lit=True):
    """The round comic bomb with a burning fuse."""
    k.ball(0, 0.27, 0, 0.27, "#23212c", SHINY, n=37, rows=25)
    k.turn(0, 0.5, 0, [0.09, 0.1, 0.1, 0.001], [0, 0.02, 0.09, 0.09], IRON, SHINY, n=21)
    p = [(0, 0.58, 0), (0.02, 0.68, 0), (0.1, 0.76, 0), (0.19, 0.74, 0)]
    k.path(p, 0.016, "#c9a87a", CLOTH, n=8, bend=True)
    k.ball(-0.11, 0.39, 0.2, (0.05, 0.035, 0.02), WHITE, GLOW, roll(0.7), 13, 9)
    k.ball(-0.16, 0.3, 0.21, (0.015, 0.02, 0.01), WHITE, GLOW, n=9, rows=6)
    if lit:
        g = np.random.default_rng(int(t * 12))
        _star5(k, 0.2, 0.74, 0, 0.09, "#ffd257", GLOW, 7, 0.4, roll(t * 9))
        for _ in range(9):
            d = g.normal(size=3)
            d = d / np.linalg.norm(d)
            k.rod(V(0.2, 0.74, 0) + 0.07 * d, V(0.2, 0.74, 0) + g.uniform(0.12, 0.2) * d, 0.006, "#ff8a1f", GLOW, 5)


@prop("hand", s=1.3)
def fire_extinguisher(k, colour=RED):
    k.turn(0, 0, 0, [0.001, 0.15, 0.16, 0.16, 0.12, 0.05, 0.05, 0.001], [0, 0, 0.02, 0.6, 0.7, 0.75, 0.8, 0.8], colour, SHINY, n=29)
    k.turn(0, 0.0, 0, [0.15, 0.17, 0.165, 0.15], [0, 0.005, 0.05, 0.055], INK, SHINY, n=29)
    k.label(0, 0.36, 0.165, 0.2, 0.09, "ВОГОНЬ", CREAM)
    k.box(0, 0.36, 0.158, 0.22, 0.3, 0.012, CREAM)
    for i in range(4):
        k.box(0, 0.28 - 0.025 * i, 0.166, 0.15, 0.008, 0.004, INK)
    k.box(0, 0.83, 0, 0.08, 0.06, 0.08, IRON, SHINY)
    k.path([(0, 0.86, 0), (-0.05, 0.93, 0), (-0.2, 0.96, 0)], 0.017, INK, SHINY, bend=True)
    k.path([(0, 0.84, 0), (-0.08, 0.85, 0), (-0.2, 0.84, 0)], 0.015, INK, SHINY, bend=True)
    _ring(k, 0.05, 0.9, 0, 0.025, 0.006, GOLD, SHINY, 13)
    k.can(0.0, 0.79, 0.04, 0.03, 0.025, WHITE, SHINY, R=FRONT, n=13)
    k.path([(0.05, 0.82, 0), (0.24, 0.8, 0.02), (0.25, 0.5, 0.04), (0.21, 0.28, 0.04)], 0.018, INK, CLOTH, bend=True)
    k.turn(0.21, 0.28, 0.04, [0.02, 0.03, 0.05], [0, 0.08, 0.16], INK, SHINY, R=roll(pi), n=15)


@prop("hand", s=2, text="7 + 1")
def gadget(k, kind="gamepad", text="12:07"):
    """gamepad, remote, walkie_talkie, stopwatch or calculator, facing +Z."""
    if kind == "gamepad":
        k.soft(0, 0, 0, 0.36, 0.18, 0.08, "#eef0f4", SHINY, e=0.5, n=29, rows=13)
        for s in (-1, 1):
            k.ball(0.15 * s, -0.08, 0, (0.055, 0.11, 0.045), "#eef0f4", SHINY, roll(0.35 * s))
            k.can(0.075 * s, -0.045, 0.03, 0.036, 0.022, INK, R=FRONT, n=15)
            k.ball(0.075 * s, -0.045, 0.062, (0.028, 0.028, 0.014), GREY, SHINY, n=13, rows=9)
            k.soft(0.11 * s, 0.09, -0.01, 0.09, 0.03, 0.05, INK, SHINY, e=0.5)
        for i, c in enumerate((RED, GREEN, BLUE, GOLD)):
            k.ball(0.125 + 0.032 * cos(1.57 * i), 0.03 + 0.032 * sin(1.57 * i), 0.04, (0.015, 0.015, 0.011), c, SHINY, n=11, rows=7)
        for a, b in ((0.075, 0.026), (0.026, 0.075)):
            k.box(-0.125, 0.03, 0.042, a, b, 0.018, INK, SHINY)
        k.soft(0, 0.03, 0.04, 0.07, 0.04, 0.012, "#7ac8ff", GLOW)
        return
    if kind == "stopwatch":
        k.can(0, 0, -0.025, 0.13, 0.05, STEEL, SHINY, R=FRONT, n=29)
        k.can(0, 0, 0.022, 0.11, 0.006, WHITE, R=FRONT, n=25)
        for i in range(12):
            a = i * pi / 6
            k.box(0.092 * sin(a), 0.092 * cos(a), 0.03, 0.006, 0.02, 0.003, INK, R=roll(-a))
        k.rod((0, 0, 0.033), (0.045, 0.07, 0.033), 0.004, RED, n=5)
        for a in (-0.5, 0, 0.5):
            k.can(0.13 * sin(a), 0.13 * cos(a), 0, 0.018, 0.035, STEEL, SHINY, R=roll(-a), n=11)
        k.path([(0, 0.17, 0), (-0.12, 0.3, 0), (0, 0.42, 0), (0.12, 0.3, 0), (0, 0.17, 0)], 0.008, RED, CLOTH, n=6, bend=True)
        return
    h = 0.36 if kind != "calculator" else 0.3
    w = 0.12 if kind != "calculator" else 0.2
    c = dict(remote=INK, walkie_talkie=GOLD, calculator="#eef0f4").get(kind, INK)
    k.soft(0, 0, 0, w, h, 0.055, c, SHINY, e=0.3, n=25, rows=13)
    n = 3 if w < 0.15 else 4
    _buttons(k, 0, -0.05, 0.029, n, 5, 0.033 if n == 3 else 0.042, 0.012 if n == 3 else 0.015)
    if kind == "remote":
        k.ball(0, 0.14, 0.028, (0.018, 0.018, 0.01), RED, GLOW, n=11, rows=7)
    else:
        k.label(0, 0.36 * h - 0.01, 0.031, 0.8 * w, 0.055, text, "#a8d0b0")
    if kind == "walkie_talkie":
        k.rod((0.04, 0.16, 0), (0.04, 0.42, 0), 0.012, INK)
        k.ball(0.04, 0.43, 0, 0.016, INK, n=9, rows=7)
        for i in range(5):
            k.box(0, -0.145 + 0.012 * i, 0.03, 0.08, 0.005, 0.004, INK)


@prop("hand", s=1.6, text="НОВИНИ")
def newspaper(k, text="НОВИНИ", line=""):
    """Open, 1.0 wide, faces +Z; the place is its middle. Hold it with both hands."""
    for s in (-1, 1):
        q = k.sub(0, 0, 0, 0.22 * -s)
        for i in range(3):
            q.box(0.25 * s, 0, -0.006 * i, 0.5 - 0.01 * i, 0.7 - 0.01 * i, 0.004, shade("#f1ece0", -0.05 * i))
        for j in range(2):
            x = (0.14 + 0.22 * j) * s
            for i in range(12):
                if s < 0 and i < 5 or s > 0 and 3 < i < 9 and j:
                    continue
                q.box(x + 0.004 * (i % 3), 0.26 - 0.046 * i, 0.004, 0.18 - 0.02 * (i % 4 == 3), 0.012, 0.003, "#5a5560")
    q = k.sub(0, 0, 0, 0.22)
    q.label(-0.25, 0.25, 0.006, 0.42, 0.12, text, "#f1ece0")
    q.box(-0.25, 0.1, 0.004, 0.4, 0.13, 0.005, "#8fb4c8")
    q.ball(-0.2, 0.1, 0.006, (0.05, 0.05, 0.004), GOLD, n=13, rows=7)
    if line:
        q.label(-0.25, 0.17, 0.007, 0.42, 0.06, line, "#f1ece0")


@prop("hand", s=1.5)
def piggy_bank(k, colour="#f4a0b4", coins=True):
    """Looks to +X."""
    k.ball(0, 0.27, 0, (0.27, 0.21, 0.2), colour, SHINY, n=33, rows=21)
    k.ball(0.22, 0.33, 0, (0.13, 0.12, 0.125), colour, SHINY)
    k.can(0.31, 0.31, 0, 0.055, 0.05, shade(colour, -0.12), SHINY, R=align(V(1, 0, 0)), n=19)
    for s in (-1, 1):
        k.ball(0.362, 0.31, 0.022 * s, (0.006, 0.016, 0.01), INK, n=8, rows=6)
        k.ball(0.315, 0.375, 0.07 * s, (0.018, 0.022, 0.018), INK, SHINY, n=11, rows=8)
        k.path([(0.2, 0.42, 0.08 * s), (0.23, 0.5, 0.11 * s), (0.28, 0.48, 0.12 * s)], [0.04, 0.03, 0.004], shade(colour, -0.12), SHINY, n=9, bend=True)
        for x in (-0.14, 0.13):
            k.turn(x, 0, 0.1 * s, [0.001, 0.05, 0.045, 0.06], [0, 0, 0.05, 0.14], colour, SHINY, n=15)
    k.path([(-0.26, 0.3, 0), (-0.32, 0.34, 0.03), (-0.31, 0.4, -0.02), (-0.36, 0.42, 0)], [0.018, 0.016, 0.014, 0.008], shade(colour, -0.12), SHINY, n=7, bend=True)
    k.box(0, 0.478, 0, 0.13, 0.012, 0.022, INK)
    if coins:
        k.can(0.0, 0.5, 0.0, 0.06, 0.016, GOLD, SHINY, R=align(V(0, 0, 1)), n=19)
        for i in range(4):
            k.can(0.26 + 0.07 * (i % 2), 0.016 * i, 0.26, 0.06, 0.015, GOLD, SHINY, n=17)


# ---------- food ----------
@prop("food", s=1.5)
def tray(k, w=0.9, d=0.6, colour="#8f939f", cup=True):
    """A waiter's tray with a dome and a cup."""
    k.soft(0, 0.02, 0, w, 0.035, d, colour, SHINY, e=0.3)
    k.path([(w / 2 * a, 0.045, d / 2 * b) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], 0.016, shade(colour, 0.3), SHINY)
    k.turn(-0.12, 0.04, 0, [0.25, 0.26, 0.24, 0.16, 0.001], [0, 0.03, 0.12, 0.22, 0.26], STEEL, SHINY, n=33, round=True)
    k.ball(-0.12, 0.33, 0, 0.035, GOLD, SHINY, n=13, rows=9)
    k.turn(-0.12, 0.035, 0, [0.001, 0.27, 0.29, 0.28], [0, 0, 0.012, 0.018], WHITE, SHINY, n=33)
    if cup:
        k.turn(0.28, 0.035, 0.08, [0.001, 0.06, 0.1, 0.095, 0.05, 0.001], [0, 0, 0.13, 0.13, 0.02, 0.02], WHITE, SHINY, n=21)
        k.can(0.28, 0.135, 0.08, 0.085, 0.008, "#5a3420", SHINY, n=19)
        k.path([(0.36, 0.13, 0.08), (0.42, 0.12, 0.08), (0.41, 0.07, 0.08), (0.34, 0.06, 0.08)], 0.012, WHITE, SHINY, n=7, bend=True)
    k.box(0.3, 0.045, -0.16, 0.18, 0.02, 0.14, RED, CLOTH)


@prop("food", s=1.5, kind="fries")
def snack(k, kind="hotdog"):
    """hotdog, fries, donut, sushi, sandwich, pancakes, croissant or egg."""
    if kind in ("hotdog", "sushi", "pancakes", "egg", "sandwich", "croissant", "donut"):
        k.turn(0, 0, 0, [0.001, 0.2, 0.3, 0.31, 0.2, 0.001], [0, 0, 0.03, 0.045, 0.018, 0.018], WHITE, SHINY, n=33)
        k.path([(0.285 * cos(a), 0.038, 0.285 * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.007, BLUE, SHINY, n=6)
    if kind == "hotdog":
        for z in (-0.065, 0.065):
            k.ball(0, 0.085, z, (0.24, 0.065, 0.06), "#e0a45a", CLOTH)
        k.path([(-0.26, 0.13, 0), (0, 0.12, 0), (0.26, 0.13, 0)], [0.045, 0.05, 0.045], "#b5442e", SHINY, n=13, bend=True)
        k.path([(-0.22 + 0.44 * u, 0.172, 0.028 * sin(26 * u)) for u in np.linspace(0, 1, 41)], 0.011, "#f7cf2e", SHINY, n=6)
        for i in range(6):
            k.ball(-0.2 + 0.08 * i, 0.12, 0.055 * (-1) ** i, (0.045, 0.012, 0.025), "#6fae45", CLOTH, rot(i), 9, 6)
    elif kind == "fries":
        q = np.linspace(-1, 1, 9)
        for z, h in ((0.07, 0.3), (-0.07, 0.36)):
            k.sheet([np.c_[0.11 * q, 0 * q, 0 * q + 0.7 * z], np.c_[0.17 * q, h - 0.05 * (1 - q * q) * (z > 0), 0 * q + z]][:: 1 if z < 0 else -1], RED)
        for s in (-1, 1):
            k.sheet([[(0.11 * s, 0, -0.049), (0.17 * s, 0.35, -0.07)], [(0.11 * s, 0, 0.049), (0.17 * s, 0.3, 0.07)]], shade(RED, -0.15))
        _star5(k, 0, 0.15, 0.066, 0.05, GOLD)
        g = np.random.default_rng(2)
        for i in range(26):
            x, z = g.uniform(-0.13, 0.13), g.uniform(-0.045, 0.045)
            k.box(x, 0.3 + g.uniform(-0.03, 0.09), z, 0.026, 0.3, 0.026, ("#f7cf5e", "#eebb42", "#fbdc7a")[i % 3], R=roll(-1.2 * x + g.uniform(-0.1, 0.1)) @ tilt(2 * z))
    elif kind == "donut":
        _d = k.sub(0, 0.105, 0, R=tilt(-pi / 2))
        _ring(_d, 0, 0, 0, 0.14, 0.075, "#d99a52", CLOTH, 33)
        _d.path([(0.14 * cos(a), 0.14 * sin(a), 0.028) for a in np.linspace(0, 2 * pi, 33)], 0.066, "#f08ab0", SHINY, n=13)
        for i in range(34):
            a, r = 2.4 * i, 0.14 + 0.035 * sin(5 * i)
            _d.box(r * cos(a), r * sin(a), 0.09, 0.03, 0.01, 0.01, (WHITE, GOLD, "#5fc8e0", "#8fd05a")[i % 4], R=roll(1.7 * i))
    elif kind == "sushi":
        for i in range(3):
            x = -0.14 + 0.14 * i
            k.soft(x, 0.065, 0.06, 0.1, 0.08, 0.2, "#fbf8f0", CLOTH, e=0.5)
            k.soft(x, 0.12, 0.06, 0.11, 0.04, 0.23, ("#f58a5a", "#e0463a", "#f7b08a")[i], SHINY, e=0.5)
            for j in range(3):
                k.box(x, 0.142, 0.0 + 0.055 * j, 0.09, 0.004, 0.012, WHITE, R=rot(0.3))
            if i:
                k.box(x, 0.095, 0.06, 0.115, 0.11, 0.035, "#1f3a2e", CLOTH)
        for i in range(2):
            k.can(-0.1 + 0.17 * i, 0.03, -0.12, 0.06, 0.09, "#1f3a2e", CLOTH, n=17)
            k.can(-0.1 + 0.17 * i, 0.115, -0.12, 0.05, 0.01, WHITE, CLOTH, n=17)
            k.can(-0.1 + 0.17 * i, 0.12, -0.12, 0.022, 0.012, "#f58a5a", SHINY, n=11)
        for i in range(2):
            k.rod((0.22, 0.05, -0.22 + 0.03 * i), (0.27, 0.05, 0.28 + 0.03 * i), 0.01, RED, SHINY, 7)
    elif kind == "pancakes":
        for i in range(6):
            k.turn(0.01 * sin(5 * i), 0.03 + 0.033 * i, 0.01 * cos(3 * i), [0.001, 0.15, 0.17, 0.15, 0.001], [0, 0, 0.016, 0.032, 0.032], ("#e8b468", "#d99a4a")[i % 2], CLOTH, n=25)
        k.turn(0, 0.228, 0, [0.001, 0.11, 0.12, 0.001], [0, 0, 0.012, 0.012], "#b5622e", SHINY, n=21)
        for i in range(5):
            a = 1.25 * i
            k.path([(0.1 * cos(a), 0.235, 0.1 * sin(a)), (0.17 * cos(a), 0.2, 0.17 * sin(a)), (0.182 * cos(a), 0.12, 0.182 * sin(a))], [0.02, 0.018, 0.022], "#b5622e", SHINY, n=8, bend=True)
        k.box(0.01, 0.255, 0, 0.07, 0.035, 0.07, "#fbe48a", SHINY, R=rot(0.4))
        for i in range(3):
            k.ball(0.06 * cos(2 * i + 1), 0.255, 0.07 * sin(2 * i + 1), 0.024, ("#4a3a8a", RED)[i % 2], SHINY, n=11, rows=8)
    elif kind == "sandwich":
        for i, (h, c, w) in enumerate(((0.05, "#e2ad66", 0.3), (0.02, "#6fae45", 0.34), (0.025, RED, 0.29), (0.02, "#f7cf2e", 0.33), (0.025, "#e88a8a", 0.31), (0.02, "#6fae45", 0.34), (0.05, "#e2ad66", 0.3))):
            k.soft(0, 0.05 + 0.031 * i, 0, w, h * 1.2, w, c, CLOTH, e=0.35, R=rot(0.08 * sin(3 * i)))
        k.rod((0, 0.1, 0), (0, 0.42, 0), 0.007, WOOD, n=6)
        k.ball(0, 0.32, 0, (0.035, 0.028, 0.028), "#6f8f3a", SHINY, n=13, rows=9)
    elif kind == "croissant":
        for i in range(9):
            a = -1.15 + 2.3 * i / 8
            r = 0.085 * (1 - 0.65 * abs(i - 4) / 4)
            k.ball(0.17 * sin(a), 0.1, 0.14 - 0.2 * cos(a), (0.038, r, r), ("#d98f3f", "#e8a851")[i % 2], CLOTH, rot(a), 15, 11)
    else:
        k.ball(0, 0.035, 0, (0.2, 0.022, 0.17), "#fdfbf4", SHINY, n=27, rows=9)
        k.ball(-0.08, 0.035, 0.1, (0.1, 0.018, 0.08), "#fdfbf4", SHINY, n=17, rows=9)
        k.ball(0.03, 0.055, -0.01, (0.07, 0.045, 0.07), "#ffb52e", SHINY, n=21, rows=13)
        for i in range(2):
            k.path([(-0.2 + 0.4 * u, 0.045 + 0.01 * sin(20 * u + i), -0.16 + 0.05 * i + 0.02 * sin(14 * u)) for u in np.linspace(0, 1, 17)], 0.016, ("#b5443a", "#e8a08a")[i], SHINY, n=6)


@prop("food", s=1.2)
def roast(k):
    """A roast chicken on a dish, for a feast."""
    k.turn(0, 0, 0, [0.001, 0.3, 0.46, 0.48, 0.3, 0.001], [0, 0, 0.04, 0.06, 0.025, 0.025], STEEL, SHINY, n=37)
    k.ball(0, 0.2, 0, (0.3, 0.2, 0.22), "#c9782e", SHINY, n=33, rows=21)
    k.ball(0.12, 0.27, 0, (0.18, 0.14, 0.17), "#d1843a", SHINY)
    for s in (-1, 1):
        k.path([(-0.1, 0.16, 0.18 * s), (-0.22, 0.2, 0.2 * s), (-0.33, 0.29, 0.13 * s)], [0.105, 0.09, 0.04], "#bd6a26", SHINY, n=15, bend=True)
        k.rod((-0.33, 0.29, 0.13 * s), (-0.42, 0.35, 0.1 * s), 0.018, WHITE)
        for d in (-1, 1):
            k.ball(-0.43, 0.36, 0.1 * s + 0.015 * d, 0.024, WHITE, n=9, rows=7)
        k.path([(0.16, 0.22, 0.2 * s), (0.05, 0.16, 0.27 * s), (0.18, 0.12, 0.25 * s)], [0.05, 0.045, 0.02], "#bd6a26", SHINY, n=11, bend=True)
    for i in range(16):
        a = i * pi / 8
        if i % 4 == 0:
            k.ball(0.37 * cos(a), 0.09, 0.37 * sin(a), (0.07, 0.055, 0.06), ("#e8c46a", RED)[i // 4 % 2], CLOTH, n=13, rows=9)
        else:
            k.leaves(0.38 * cos(a), 0.06, 0.38 * sin(a), 0.05, GREEN, 9, 0.09, i)


@prop("food", s=1.4)
def drink(k, kind="juice", colour=ORANGE):
    """juice in a tall glass, soda in a can, milkshake or wine."""
    if kind == "soda":
        k.turn(0, 0, 0, [0.001, 0.09, 0.11, 0.11, 0.09, 0.001], [0, 0, 0.03, 0.32, 0.36, 0.36], colour, SHINY, n=25)
        k.turn(0, 0.355, 0, [0.09, 0.096, 0.085, 0.001], [0, 0.012, 0.008, 0.004], STEEL, SHINY, n=25)
        k.path([(0.115 * sin(a), 0.1 + 0.05 * a, 0.115 * cos(a)) for a in np.linspace(-1.2, 2.6, 17)], [0.004] + [0.02] * 15 + [0.004], WHITE, SHINY, n=7)
        k.box(0.02, 0.37, 0, 0.06, 0.008, 0.03, STEEL, SHINY)
        return
    if kind == "wine":
        k.turn(0, 0, 0, [0.001, 0.1, 0.1, 0.012, 0.012, 0.05, 0.1, 0.105, 0.08], [0, 0, 0.012, 0.03, 0.2, 0.23, 0.32, 0.4, 0.5], "#dcecf2", GLASS, n=25, round=True)
        k.turn(0, 0.235, 0, [0.001, 0.055, 0.098, 0.1, 0.001], [0, 0.01, 0.08, 0.13, 0.13], colour, SHINY, n=23, round=True)
        return
    k.turn(0, 0, 0, [0.001, 0.075, 0.1, 0.115, 0.108], [0, 0, 0.02, 0.4, 0.4], "#dcecf2", GLASS, n=25)
    k.turn(0, 0.035, 0, [0.09, 0.103, 0.1165, 0.001], [0, 0.0, 0.29, 0.29], colour, SHINY, n=25)
    for i in range(3):
        k.box(0.03 * cos(2 * i), 0.33 + 0.012 * i, 0.04 * sin(2 * i), 0.055, 0.05, 0.055, "#e8f6fb", SHINY, R=rot(i) @ tilt(0.5 * i))
    k.path([(-0.03, 0.05, 0), (0.05, 0.45, 0.02), (0.07, 0.52, 0.02), (0.14, 0.55, 0.02)], 0.012, RED, SHINY, n=8)
    if kind == "milkshake":
        for i in range(4):
            k.ball(0.02 * sin(4 * i), 0.41 + 0.045 * i, 0, (0.11 - 0.026 * i, 0.035, 0.11 - 0.026 * i), WHITE, CLOTH, n=17, rows=9)
        k.ball(0, 0.6, 0, 0.035, RED, SHINY, n=13, rows=9)
    else:
        k.can(-0.1, 0.4, 0, 0.075, 0.02, GOLD, SHINY, R=align(V(0.2, 0, 1)), n=21)
        for i in range(6):
            k.rod((-0.1, 0.4, 0.022), (-0.1 + 0.06 * cos(i * pi / 3), 0.4 + 0.06 * sin(i * pi / 3), 0.022), 0.003, WHITE, n=4)


# ---------- home ----------
@prop("home", t=0.5)
def aquarium(k, t=0.0, w=2.2, stand=True):
    """Fish, weeds and bubbles; stand=True puts it on a cabinet 1.4 high."""
    y0 = 0.0
    if stand:
        y0 = 1.4
        k.box(0, 0.7, 0, w + 0.1, 1.4, 0.9, DARKWOOD)
        for s in (-1, 1):
            k.box(s * w / 4, 0.7, 0.46, w / 2 - 0.08, 1.2, 0.03, WOOD)
            k.ball(s * 0.12, 0.75, 0.5, 0.04, GOLD, SHINY, n=11, rows=8)
    q = k.sub(0, y0, 0)
    q.box(0, 0.6, -0.36, w - 0.1, 1.1, 0.02, "#3f9fc8", GLOW)
    q.box(0, 0.09, 0, w - 0.06, 0.16, 0.74, "#e2c98a", CLOTH)
    g = np.random.default_rng(3)
    for i in range(26):
        q.ball(g.uniform(-0.45, 0.45) * w, 0.18, g.uniform(-0.3, 0.34), g.uniform(0.03, 0.07), ("#b9aa9a", "#8f9fae", "#d8b08a")[i % 3], SHINY, n=9, rows=6)
    for i in range(7):
        x, z = (-0.42 + 0.14 * i) * w, -0.18 + 0.1 * (i % 3)
        for j in range(3):
            q.path([(x + 0.05 * j, 0.16, z), (x + 0.05 * j + 0.05 * sin(2 * t + i + j), 0.4, z), (x + 0.05 * j - 0.05 * sin(2 * t + i + j), 0.6 + 0.12 * (i % 3), z)], [0.02, 0.025, 0.003], (GREEN, "#2f8f6a", "#c94f6a")[(i + j) % 3], LEAF, n=6, bend=True)
    for i in range(5):  # fish
        d = 1 if i % 2 else -1
        x = 0.36 * w * sin(0.5 * t * (1 + 0.2 * i) + 1.9 * i)
        d = 1 if cos(0.5 * t * (1 + 0.2 * i) + 1.9 * i) > 0 else -1
        y, z, c = 0.42 + 0.13 * i, 0.2 - 0.09 * i, (ORANGE, GOLD, "#e0506a", "#5a7fe0", ORANGE)[i]
        q.ball(x, y, z, (0.13, 0.075, 0.04), c, SHINY, n=17, rows=11)
        q.sheet([[(x - 0.1 * d, y, z)] * 2, [(x - 0.22 * d, y + 0.08, z), (x - 0.22 * d, y - 0.08, z)]], shade(c, -0.15))
        q.sheet([[(x + 0.03 * d, y + 0.06, z), (x - 0.08 * d, y + 0.04, z)], [(x - 0.05 * d, y + 0.13, z), (x - 0.1 * d, y + 0.1, z)]], shade(c, -0.15))
        q.box(x + 0.03 * d, y, z, 0.025, 0.13, 0.082, WHITE)
        for s in (-1, 1):
            q.ball(x + 0.085 * d, y + 0.02, z + 0.035 * s, 0.014, INK, SHINY, n=8, rows=6)
    for i in range(9):
        u = (0.5 * t + i / 9) % 1
        q.ball(0.4 * w + 0.03 * sin(9 * u + i), 0.2 + 0.85 * u, -0.1, 0.014 + 0.012 * u, "#dff4ff", GLOW, n=8, rows=6)
    for x in (-1, 1):
        for z in (-1, 1):
            q.box(x * w / 2, 0.6, 0.39 * z, 0.05, 1.2, 0.05, INK)
    for y in (0.02, 1.2):
        for z in (-1, 1):
            q.box(0, y, 0.39 * z, w + 0.05, 0.06, 0.05, INK)
        for x in (-1, 1):
            q.box(x * w / 2, y, 0, 0.05, 0.06, 0.8, INK)
    q.box(0, 1.27, -0.05, w, 0.1, 0.5, INK, SHINY)
    q.path([(-0.46 * w, 1.05, 0.4), (-0.4 * w, 0.5, 0.4)], [0.012, 0.004], WHITE, GLOW, n=5)
    k.solid(0, 0, w + 0.1, 0.92, y0 + 1.3, name="aquarium")


@prop("home", lit=True)
def christmas_tree(k, h=5.0, lit=True, seed=0):
    """A fir with garlands, balls, a star and gifts."""
    from .props import fir, gift

    fir(k.m, k.at(0, 0.45 * h / 5, 0), h=h * 0.92, colour="#2f7a4a", thick=1.0, seed=seed)
    k.turn(0, 0, 0, [0.001, 0.35, 0.45, 0.4], [0, 0, 0.5, 0.5], RED, SHINY, n=25)
    k.turn(0, 0.2, 0, [0.4, 0.43, 0.42], [0, 0.01, 0.1], GOLD, SHINY, n=25)
    rad = lambda y: max(0.05, 0.33 * (h - y) * 0.92 + 0.1)
    n = 0
    for turn in range(2):
        p = [(rad(y) * cos(a), y, rad(y) * sin(a)) for a, y in zip(np.linspace(0, 26, 120) + pi * turn, np.linspace(0.27 * h, 0.9 * h, 120))]
        k.path(p, 0.028 if turn else 0.012, GOLD if turn else INK, SHINY if turn else CLOTH, n=5)
        if not turn:
            for q in p[::3]:
                k.ball(*(V(*q) * V(1.03, 1, 1.03)), 0.055, ("#ffe08a", "#ff8a6a", "#8ae0ff", "#b0ff9a")[n % 4], GLOW if lit else SHINY, n=9, rows=7)
                n += 1
    for i in range(34):
        y = h * (0.28 + 0.58 * ((i * 0.618) % 1))
        a = 2.4 * i
        r = rad(y) * 1.02
        k.ball(r * cos(a), y - 0.1, r * sin(a), 0.13, (RED, GOLD, BLUE, "#c9ccd6", PURPLE)[i % 5], SHINY, n=15, rows=11)
        k.can(r * cos(a), y + 0.02, r * sin(a), 0.03, 0.04, GOLD, SHINY, n=8)
    _star5(k, 0, h * 1.0, 0, 0.32, "#ffd84a", GLOW)
    for i, (x, z, s) in enumerate(((-0.9, 0.7, 1.0), (0.8, 0.9, 1.2), (0.0, 1.15, 0.8))):
        gift(k.m, k.at(x, 0, z), 0.4 * i, colour=(TEAL, RED, BLUE)[i], ribbon=GOLD, s=s)
    k.solid(0, 0.25, 2.8, 2.4, h, name="christmas tree")


@prop("home")
def vacuum_cleaner(k, colour=RED):
    """The nozzle is in front at +Z; the hose handle is at (0.35, 1.25, 0.25)."""
    k.soft(0, 0.32, -0.6, 0.62, 0.46, 0.9, colour, SHINY, e=0.55, n=33, rows=17)
    k.soft(0, 0.5, -0.75, 0.42, 0.2, 0.5, INK, SHINY, e=0.6)
    for s in (-1, 1):
        k.turn(0.3 * s, 0.24, -0.85, [0.001, 0.22, 0.24, 0.2, 0.001], [0, 0, 0.04, 0.08, 0.08], INK, SHINY, R=align(V(s, 0, 0)), n=25)
        k.can(0.36 * s, 0.24, -0.85, 0.11, 0.05, STEEL, SHINY, R=align(V(s, 0, 0)), n=19)
    k.path([(-0.12, 0.58, -0.6), (-0.1, 0.72, -0.7), (0.1, 0.72, -0.7), (0.12, 0.58, -0.6)], 0.03, STEEL, SHINY, bend=True)
    _buttons(k, 0, 0.55, -0.45, 3, 1, 0.09, 0.03, tilt(-0.9))
    p = [(0, 0.35, -0.18), (0.25, 0.7, 0.1), (0.55, 1.2, 0.05), (0.4, 1.35, 0.2)]
    k.path(p, 0.055, IRON, CLOTH, n=11, bend=True)
    for i in range(4):
        k.ball(*(V(*p[i])), 0.062, INK, n=11, rows=8)
    k.path([(0.4, 1.35, 0.2), (0.3, 1.1, 0.35), (0.1, 0.2, 1.05), (0, 0.1, 1.15)], [0.045, 0.036, 0.036, 0.045], STEEL, SHINY)
    k.soft(0, 0.07, 1.25, 0.75, 0.12, 0.28, INK, SHINY, e=0.5)
    k.box(0, 0.09, 1.39, 0.7, 0.05, 0.02, colour, SHINY)


@prop("home", t=0.1)
def fan(k, t=0.0, colour="#6fc3d8", on=True):
    """A floor fan, blows to +Z."""
    k.turn(0, 0, 0, [0.001, 0.42, 0.44, 0.1, 0.05], [0, 0, 0.05, 0.1, 0.16], colour, SHINY, n=33)
    k.rod((0, 0.1, 0), (0, 2.1, 0), 0.045, STEEL, SHINY)
    k.can(0, 1.1, 0, 0.07, 0.12, INK, n=15)
    q = k.sub(0, 2.3, 0.1)
    q.turn(0, 0, -0.32, [0.001, 0.1, 0.15, 0.15, 0.1, 0.001], [0, 0.01, 0.08, 0.2, 0.26, 0.26], colour, SHINY, R=FRONT, n=21)
    for i in range(4):
        a = i * pi / 2 + (17 * t if on else 0)
        u = np.linspace(0.08, 0.5, 9)
        rows = [np.stack([V(cos(a) * r - sin(a) * w * (0.4 + 0.6 * sin(pi * (r / 0.55))), sin(a) * r + cos(a) * w * (0.4 + 0.6 * sin(pi * (r / 0.55))), 0.25 * w) for r in u]) for w in np.linspace(-0.17, 0.17, 5)]
        q.sheet(rows, shade(colour, 0.35))
    q.can(0, 0, -0.05, 0.09, 0.1, GOLD, SHINY, R=FRONT, n=19)
    for r, z in ((0.62, 0), (0.6, 0.12), (0.6, -0.12), (0.42, 0.17), (0.22, 0.19)):
        _ring(q, 0, 0, z, r, 0.018 if r > 0.61 else 0.009, STEEL, SHINY, 41)
    for i in range(28):
        a = i * 2 * pi / 28
        for s in (-1, 1):
            q.path([(0.08 * cos(a), 0.08 * sin(a), 0.2 * s), (0.42 * cos(a), 0.42 * sin(a), 0.17 * s), (0.6 * cos(a), 0.6 * sin(a), 0.12 * s), (0.62 * cos(a), 0.62 * sin(a), 0)], 0.006, STEEL, SHINY, n=4)
    k.solid(0, 0, 0.9, 0.9, 2.9, name="fan")


@prop("home")
def ironing_board(k, colour=TEAL):
    u = np.linspace(0, 2 * pi, 49)
    x, z = 1.35 * np.cos(u), 0.34 * np.sin(u) * (1 - 0.35 * np.cos(u))
    e = np.stack((x, 0 * x, z), 1)
    k.sheet(np.stack([e * V(s, 0, s) + V(0, y, 0) for s, y in ((0.01, 1.62), (0.96, 1.62), (1, 1.58), (1, 1.5), (0.96, 1.48), (0.01, 1.48))]), colour, CLOTH)
    for i in range(24):
        a = 2.4 * i
        r = np.sqrt(i / 24) * 0.9
        k.ball(1.25 * r * cos(a), 1.622, 0.27 * r * sin(a), (0.035, 0.004, 0.035), CREAM, CLOTH, n=8, rows=4)
    for s in (-1, 1):
        k.rod((-0.8 * s, 0.05, 0.16 * s), (0.75 * s, 1.48, 0.12 * s), 0.03, STEEL, SHINY)
        k.rod((-0.8 * s, 0.05, -0.28), (-0.8 * s, 0.05, 0.28), 0.03, STEEL, SHINY)
        for z in (-0.28, 0.28):
            k.ball(-0.8 * s, 0.05, z, 0.045, INK, n=10, rows=7)
    q = k.sub(0.35, 1.62, 0, 0.3)
    a = np.linspace(-1, 1, 13)
    for y0, y1, c, s in ((0, 0.035, STEEL, 1), (0.035, 0.16, WHITE, 0.94)):
        rows = []
        for y, f in ((y0, 0.01), (y0, s), (y1, s * 0.92), (y1 + 0.01, 0.01)):
            v = np.linspace(0, 2 * pi, 33)
            rows.append(np.stack((f * 0.24 * np.cos(v), 0 * v + y, f * 0.115 * np.sin(v) * (1 - 0.5 * np.cos(v))), 1))
        q.sheet(rows[::-1], c, SHINY)
    q.path([(-0.17, 0.15, 0), (-0.17, 0.27, 0), (0.08, 0.27, 0), (0.12, 0.15, 0)], 0.03, RED, SHINY, bend=True)
    q.can(0.02, 0.16, 0, 0.045, 0.02, GOLD, SHINY, n=15)
    q.path([(-0.17, 0.2, 0), (-0.4, 0.35, 0.05), (-0.6, 0.1, 0.25), (-0.75, 0.02, 0.3)], 0.014, INK, CLOTH, n=6, bend=True)
    k.solid(0, 0, 2.7, 0.7, 1.7, name="ironing board")


@prop("home", t=0.0)
def crib(k, colour=WHITE, baby=True, t=0.0):
    """A cot with a mobile over it."""
    w, d = 2.2, 1.2
    for x in (-1, 1):
        for z in (-1, 1):
            k.turn(x * w / 2, 0, z * d / 2, [0.06, 0.06, 0.05, 0.06, 0.06, 0.03, 0.07, 0.001], [0, 0.2, 0.7, 1.2, 1.7, 1.73, 1.8, 1.87], colour, SHINY, n=13)
    for z in (-1, 1):
        for y in (0.65, 1.6):
            k.box(0, y, z * d / 2, w, 0.09, 0.06, colour, SHINY)
        for i in range(12):
            k.rod((-w / 2 + w * (i + 0.5) / 12, 0.65, z * d / 2), (-w / 2 + w * (i + 0.5) / 12, 1.6, z * d / 2), 0.022, colour, SHINY, 8)
    for x in (-1, 1):
        k.soft(x * w / 2, 1.15, 0, 0.07, 1.1, d, colour, SHINY, e=0.3)
        _star5(k, x * (w / 2 + 0.04), 1.2, 0, 0.17, GOLD, R=rot(pi / 2))
    k.soft(0, 0.8, 0, w - 0.1, 0.26, d - 0.1, "#dfeef4", CLOTH)
    k.soft(-0.72, 0.98, 0, 0.5, 0.18, 0.75, WHITE, CLOTH, e=0.6)
    k.soft(0.35, 0.98, 0, 1.3, 0.24, d - 0.12, "#8fc6d6", CLOTH, e=0.45)
    for i in range(9):
        _star5(k, -0.15 + 0.4 * (i % 3), 1.11, -0.3 + 0.3 * (i // 3), 0.05, WHITE, CLOTH, R=tilt(-pi / 2))
    if baby:
        k.ball(-0.68, 1.16, 0, 0.17, SKIN, SHINY)
        k.ball(-0.72, 1.2, 0, (0.17, 0.155, 0.175), "#f4b6c8", CLOTH)
        for s in (-1, 1):
            k.path([(-0.575, 1.255, 0.06 * s - 0.02), (-0.57, 1.245, 0.06 * s), (-0.575, 1.255, 0.06 * s + 0.02)], 0.007, INK, n=5)
        k.can(-0.52, 1.16, 0, 0.035, 0.03, RED, SHINY, R=align(V(1, 0.4, 0)), n=11)
    k.path([(-w / 2, 1.7, -d / 2), (-w / 2, 2.7, -d / 2), (-0.8, 3.0, -0.3), (-0.3, 2.95, 0)], 0.03, colour, SHINY, bend=True)
    for i in range(5):
        a = i * 2 * pi / 5 + 0.8 * t
        x, z = -0.3 + 0.42 * cos(a), 0.42 * sin(a)
        k.rod((-0.3, 2.95, 0), (x, 2.85, z), 0.012, colour, n=5)
        k.rod((x, 2.85, z), (x, 2.5, z), 0.005, INK, n=4)
        (_star5(k, x, 2.4, z, 0.12, GOLD) if i % 2 else k.ball(x, 2.42, z, 0.1, (RED, TEAL, PURPLE)[i // 2], SHINY, n=15, rows=11))
    k.solid(0, 0, w + 0.2, d + 0.2, 1.9, name="crib")


@prop("home", t=0.0)
def gramophone(k, t=0.0, colour=GOLD):
    k.box(0, 0.16, 0, 0.8, 0.3, 0.8, DARKWOOD, SHINY)
    k.box(0, 0.02, 0, 0.88, 0.05, 0.88, DARKWOOD)
    k.box(0, 0.32, 0, 0.86, 0.04, 0.86, DARKWOOD)
    for s in (-1, 1):
        k.box(0.2 * s, 0.17, 0.405, 0.3, 0.16, 0.012, GOLD, SHINY)
    k.can(0, 0.34, 0.03, 0.33, 0.025, INK, SHINY, n=37)
    for r in (0.13, 0.18, 0.23, 0.28):
        k.path([(r * cos(a), 0.367, 0.03 + r * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.004, IRON, SHINY, n=4)
    k.can(0, 0.365, 0.03, 0.1, 0.006, RED, n=21)
    k.box(0.06 * cos(5 * t), 0.373, 0.03 + 0.06 * sin(5 * t), 0.05, 0.004, 0.02, WHITE, R=rot(-5 * t))
    k.path([(0.32, 0.35, -0.33), (0.32, 0.55, -0.33), (0.3, 0.52, -0.05), (0.2, 0.4, 0.1)], 0.022, colour, SHINY, bend=True)
    q = k.sub(0.3, 0.55, -0.32, R=align(V(-0.25, 1, 0.45)))
    n = 49
    a = np.linspace(0, 2 * pi, n)
    rows = []
    for v in np.linspace(0, 1, 13):
        r = 0.035 + 0.62 * v**2.6
        w = 1 + 0.07 * v * v * np.cos(8 * a)
        rows.append(np.stack((r * w * np.cos(a), 0 * a + 1.05 * v, r * w * np.sin(a)), 1))
    q.sheet(np.stack(rows), colour)
    q.path(rows[-1], 0.016, shade(colour, 0.35), SHINY, n=7)
    k.path([(0.4, 0.18, 0), (0.55, 0.18, 0), (0.55, 0.32, 0.05), (0.65, 0.32, 0.05)], 0.016, STEEL, SHINY)
    k.can(0.62, 0.32, 0.05, 0.03, 0.1, DARKWOOD, R=align(V(1, 0, 0)), n=11)


@prop("home")
def sewing_machine(k, colour="#26242e"):
    """On its own table with a treadle; the worker sits in front, at +Z."""
    k.box(0, 1.5, 0, 2.3, 0.1, 1.1, WOOD)
    k.box(0, 1.42, 0, 2.1, 0.08, 0.95, DARKWOOD)
    for s in (-1, 1):
        for z in (-1, 1):
            k.path([(0.95 * s, 1.4, 0.35 * z), (0.75 * s, 0.9, 0.15 * z), (0.85 * s, 0.4, 0.25 * z), (1.0 * s, 0.03, 0.42 * z)], 0.045, INK, SHINY, bend=True)
            q = k.sub(0.8 * s, 0.75, 0, pi / 2)
        _ring(q, 0, 0, 0, 0.16, 0.02, INK, SHINY, 21)
    k.box(0, 0.25, 0, 0.9, 0.04, 0.5, INK, R=tilt(0.15))
    _ring(k.sub(0.72, 0.85, 0.0, pi / 2), 0, 0, 0.05, 0.38, 0.03, IRON, SHINY, 37)
    q = k.sub(0.05, 1.56, 0)
    q.soft(0, 0.05, 0, 1.25, 0.1, 0.46, colour, SHINY, e=0.3)
    q.soft(0.42, 0.3, 0, 0.24, 0.52, 0.24, colour, SHINY, e=0.55)
    q.soft(-0.02, 0.56, 0, 1.05, 0.2, 0.22, colour, SHINY, e=0.55, n=29, rows=15)
    q.soft(-0.45, 0.42, 0, 0.2, 0.34, 0.22, colour, SHINY, e=0.55)
    q.rod((-0.45, 0.1, 0), (-0.45, 0.3, 0), 0.012, STEEL, SHINY, 7)
    q.box(-0.45, 0.112, 0, 0.13, 0.012, 0.1, STEEL, SHINY)
    q.turn(0.55, 0.52, 0, [0.001, 0.19, 0.2, 0.17, 0.001], [0, 0, 0.03, 0.06, 0.06], STEEL, SHINY, R=align(V(1, 0, 0)), n=25)
    for i in range(3):
        q.ball(-0.2 + 0.2 * i, 0.56, 0.112, (0.06, 0.035, 0.008), GOLD, SHINY, n=11, rows=7)
    q.can(0.15, 0.66, 0, 0.012, 0.2, STEEL, n=7)
    q.turn(0.15, 0.68, 0, [0.06, 0.06, 0.045, 0.045, 0.06, 0.06], [0, 0.02, 0.03, 0.12, 0.13, 0.15], RED, n=15)
    u, v = np.meshgrid(np.linspace(0, 1, 15), np.linspace(-0.3, 0.42, 9))
    q.sheet(np.stack((-1.05 + 0.8 * u, 0.115 - 0.07 * np.clip(0.5 - u, 0, 1) + 0.02 * np.sin(9 * u + 7 * v), v), 2)[::-1], "#e06a8a")
    k.solid(0, 0, 2.3, 1.1, 2.2, name="sewing machine")


# ---------- places with a job: restaurant, cinema, bank, court, police, barber, television ----------
@prop("service")
def cash_register(k, colour=RED, total="125.00"):
    """Stands on a counter; the drawer looks to +Z."""
    k.soft(0, 0.1, 0, 0.72, 0.2, 0.62, IRON, SHINY, e=0.2)
    k.box(0, 0.1, 0.315, 0.62, 0.12, 0.012, STEEL, SHINY)
    k.box(0, 0.1, 0.33, 0.16, 0.025, 0.02, INK)
    k.soft(0, 0.33, 0.02, 0.62, 0.28, 0.5, colour, SHINY, R=tilt(0.35), e=0.25)
    q = k.sub(0, 0.42, 0.13, R=tilt(-0.75))
    for i in range(5):
        for j in range(4):
            q.soft(-0.2 + 0.1 * i, -0.13 + 0.075 * j, 0.03, 0.07, 0.05, 0.04, (CREAM, CREAM, GOLD, "#8fc6d6", CREAM)[(i + j) % 5] if i < 4 else GREEN, SHINY, e=0.4, n=13, rows=7)
    k.box(0, 0.66, -0.2, 0.05, 0.25, 0.05, INK)
    k.soft(0, 0.82, -0.18, 0.5, 0.2, 0.09, INK, SHINY, e=0.3)
    k.label(0, 0.82, -0.13, 0.42, 0.12, total, "#1d3a2a")
    k.sheet([[(x + 0.2, 0.52 + 0.17 * u, -0.17 - 0.1 * u * u) for x in (-0.06, 0.06)] for u in np.linspace(0, 1, 7)], WHITE)


@prop("service", steam=True)
def coffee_machine(k, colour=RED, steam=False):
    k.soft(0, 0.42, -0.05, 1.3, 0.75, 0.7, colour, SHINY, e=0.25, n=33, rows=15)
    k.box(0, 0.06, 0.1, 1.35, 0.1, 0.85, STEEL, SHINY)
    for i in range(15):
        k.box(-0.56 + 0.08 * i, 0.115, 0.32, 0.03, 0.012, 0.36, INK)
    k.box(0, 0.83, -0.05, 1.32, 0.06, 0.72, STEEL, SHINY)
    k.box(0, 0.52, 0.31, 1.1, 0.3, 0.03, STEEL, SHINY)
    for s in (-1, 1):
        k.can(0.3 * s, 0.4, 0.42, 0.1, 0.09, STEEL, SHINY, n=21)
        k.path([(0.3 * s, 0.4, 0.45), (0.3 * s, 0.38, 0.72)], 0.033, INK, SHINY)
        k.can(0.3 * s, 0.33, 0.42, 0.06, 0.07, IRON, SHINY, n=17)
        k.turn(0.3 * s, 0.12, 0.42, [0.001, 0.045, 0.075, 0.07], [0, 0, 0.12, 0.12], WHITE, SHINY, n=17)
        k.rod((0.3 * s, 0.24, 0.42), (0.3 * s, 0.34, 0.42), 0.01, "#5a3420", n=5)
        k.path([(0.58 * s, 0.5, 0.33), (0.62 * s, 0.42, 0.42), (0.6 * s, 0.2, 0.44)], 0.017, STEEL, SHINY, bend=True)
        k.ball(0.55 * s, 0.6, 0.35, 0.05, INK, SHINY, n=13, rows=9)
    k.can(0, 0.57, 0.31, 0.09, 0.03, WHITE, SHINY, R=FRONT, n=21)
    k.rod((0, 0.57, 0.35), (0.045, 0.61, 0.35), 0.006, RED, n=5)
    _buttons(k, 0, 0.42, 0.33, 4, 1, 0.07, 0.02)
    for i in range(8):
        k.turn(-0.48 + 0.137 * i, 0.86 + 0.0 * i, -0.05 + 0.16 * (i % 2), [0.001, 0.04, 0.065, 0.06], [0, 0, 0.1, 0.1], (WHITE, CREAM)[i % 2], SHINY, n=15)
    if steam:
        for i in range(3):
            k.path([(0.3 + 0.03 * i, 0.26 + 0.1 * j, 0.44 + 0.03 * sin(2 * j + i)) for j in range(4)], [0.004, 0.012, 0.012, 0.003], WHITE, CLOTH, n=6, bend=True)


@prop("service")
def cinema_seat(k, colour=RED, n=1):
    """A row of n seats, step 1.35, seat height 0.95, looks to +Z."""
    for i in range(n):
        x = (i - (n - 1) / 2) * 1.35
        k.soft(x, 0.82, 0.05, 1.05, 0.26, 1.0, colour, CLOTH, e=0.4)
        k.soft(x, 1.75, -0.5, 1.08, 1.75, 0.26, colour, CLOTH, tilt(-0.12), 0.4)
        k.soft(x, 1.75, -0.65, 1.0, 1.65, 0.12, shade(colour, -0.45), SHINY, tilt(-0.12), 0.3)
        for j in range(3):
            k.box(x - 0.27 + 0.27 * j, 1.72, -0.35, 0.02, 1.4, 0.03, shade(colour, -0.25), CLOTH, tilt(-0.12))
        k.label(x, 2.35, -0.86, 0.3, 0.2, str(i + 1), GOLD, R=rot(pi))
        k.box(x, 0.45, -0.1, 0.8, 0.12, 0.6, IRON)
    for i in range(n + 1):
        x = (i - n / 2) * 1.35
        k.soft(x, 1.3, 0.0, 0.17, 0.13, 0.95, DARKWOOD, SHINY, e=0.4)
        k.box(x, 0.62, -0.05, 0.08, 1.24, 0.5, INK)
        k.can(x, 1.33, 0.36, 0.075, 0.05, INK, n=15)
        k.box(x, 0.03, -0.05, 0.16, 0.06, 0.7, IRON)
    k.solid(0, 0, 1.35 * n, 1.0, 0.94, name="cinema seat")
    k.solid(0, -0.56, 1.35 * n, 0.24, 2.5, name="cinema seat back")


@prop("service")
def film_projector(k, colour=IRON, on=True, t=0.0):
    """Old, on a tripod; shines to +Z from 2.2 high."""
    for i in range(3):
        a = i * 2 * pi / 3 + pi / 6
        k.rod((0, 1.75, 0), (0.75 * cos(a), 0, 0.75 * sin(a)), 0.045, DARKWOOD, SHINY)
        k.ball(0.75 * cos(a), 0.03, 0.75 * sin(a), 0.06, INK, n=11, rows=7)
    k.box(0, 1.78, 0, 0.5, 0.08, 0.9, DARKWOOD)
    k.soft(0, 2.15, -0.05, 0.42, 0.68, 0.8, colour, SHINY, e=0.25)
    k.turn(0, 2.2, 0.35, [0.09, 0.09, 0.12, 0.14, 0.12], [0, 0.12, 0.14, 0.3, 0.3], STEEL, SHINY, R=FRONT, n=21)
    k.ball(0, 2.2, 0.64, (0.11, 0.11, 0.04), "#fff3b0" if on else "#7ac8ff", GLOW if on else GLASS)
    for y, z, r in ((2.95, 0.3, 0.42), (2.85, -0.62, 0.42)):
        k.rod((0, 2.45, 0.1 * z), (0, y, z), 0.035, IRON, SHINY)
        q = k.sub(0.02, y, z, pi / 2)
        for x in (-0.05, 0.05):
            _ring(q, 0, 0, x, r, 0.018, STEEL, SHINY, 33)
            for i in range(5):
                a = i * 2 * pi / 5 + 2 * t
                q.path([(0.08 * cos(a), 0.08 * sin(a), x), ((r - 0.01) * cos(a), (r - 0.01) * sin(a), x)], [0.05, 0.03], STEEL, SHINY, n=7)
        q.can(0, 0, -0.03, 0.3, 0.06, INK, R=FRONT, n=29)
        q.can(0, 0, -0.07, 0.06, 0.14, GOLD, SHINY, R=FRONT, n=15)
    k.path([(0.02, 2.55, 0.4), (0.02, 2.4, 0.3), (0.02, 2.4, -0.3), (0.02, 2.5, -0.55)], 0.012, INK, bend=True)
    _buttons(k, 0.215, 2.1, 0, 3, 2, 0.1, 0.03, rot(pi / 2))
    k.solid(0, 0, 1.2, 1.3, 3.3, name="projector")


@prop("service")
def tv_camera(k, colour="#2b2937"):
    """On a rolling stand; looks to +Z, the lens is 2.35 high."""
    for i in range(3):
        a = i * 2 * pi / 3 + pi / 2
        k.rod((0, 0.25, 0), (0.7 * cos(a), 0.17, 0.7 * sin(a)), 0.05, IRON, SHINY)
        _castor(k, 0.7 * cos(a), 0.7 * sin(a), 0.08)
    k.can(0, 0.2, 0, 0.13, 1.0, IRON, SHINY, n=21)
    k.can(0, 1.2, 0, 0.08, 0.75, STEEL, SHINY, n=17)
    _ring(k.sub(0, 1.1, 0, R=tilt(pi / 2)), 0, 0, 0, 0.35, 0.03, INK, SHINY, 33)
    for i in range(3):
        a = i * 2 * pi / 3
        k.rod((0, 1.1, 0), (0.35 * cos(a), 1.1, 0.35 * sin(a)), 0.02, INK)
    k.box(0, 1.97, 0, 0.35, 0.1, 0.6, INK)
    k.soft(0, 2.35, -0.05, 0.55, 0.66, 1.0, colour, SHINY, e=0.2)
    k.turn(0, 2.35, 0.44, [0.17, 0.17, 0.2, 0.2, 0.24, 0.24, 0.21], [0, 0.12, 0.14, 0.3, 0.32, 0.5, 0.5], INK, SHINY, R=FRONT, n=27)
    k.ball(0, 2.35, 0.9, (0.2, 0.2, 0.05), "#6a4fd0", GLASS)
    k.soft(0, 2.62, 0.95, 0.62, 0.03, 0.35, INK, SHINY, tilt(-0.25), 0.3)
    k.ball(0.18, 2.62, 0.46, 0.035, "#ff3a3a", GLOW, n=11, rows=8)
    k.soft(0, 2.82, -0.3, 0.45, 0.3, 0.12, INK, SHINY, tilt(-0.1), 0.3)
    _screen(k, 0, 2.82, -0.37, 0.38, 0.23, R=rot(pi) @ tilt(0.1))
    for s in (-1, 1):
        k.path([(0.2 * s, 2.05, -0.3), (0.35 * s, 1.95, -0.7), (0.42 * s, 1.95, -1.0)], 0.022, STEEL, SHINY, bend=True)
        k.rod((0.4 * s, 1.95, -0.88), (0.42 * s, 1.95, -1.05), 0.036, INK)
    k.label(0.28, 2.35, -0.1, 0.55, 0.3, "ТВ 1", colour, R=rot(pi / 2))
    k.box(0, 2.77, 0.2, 0.09, 0.14, 0.4, IRON)
    k.solid(0, -0.1, 1.2, 1.6, 2.8, name="tv camera")


@prop("service", open=0.6)
def safe(k, colour="#5f6b7a", open=0.0, gold=True):
    """A bank safe, 2.2 high; open 0..1 swings the door."""
    w, h, d, e = 1.9, 2.2, 1.5, 0.16
    for x, y, z, a, b, c in ((-w / 2 + e / 2, h / 2, 0, e, h, d), (w / 2 - e / 2, h / 2, 0, e, h, d), (0, e / 2, 0, w, e, d), (0, h - e / 2, 0, w, e, d), (0, h / 2, -d / 2 + e / 2, w, h, e)):
        k.box(x, y, z, a, b, c, colour, SHINY)
    for x in (-1, 1):
        for y in (0.06, h - 0.06):
            _bolts(k, [(x * (w / 2 - 0.08), y + 0.02 * (1 if y < 1 else -1), d / 2)], 0.03, STEEL)
    k.box(0, h * 0.52, 0, w - 2 * e, 0.05, d - e, IRON)
    if gold:
        for i in range(9):
            k.box(-0.4 + 0.28 * (i % 3), 0.22 + 0.12 * (i // 3), 0.1, 0.24, 0.1, 0.5, GOLD, SHINY)
        for i in range(6):
            k.box(-0.45 + 0.33 * (i % 3), 1.24 + 0.12 * (i // 3), 0.1, 0.28, 0.11, 0.42, "#8fc49a", CLOTH)
            k.box(-0.45 + 0.33 * (i % 3), 1.24 + 0.12 * (i // 3), 0.1, 0.07, 0.118, 0.43, CREAM)
    q = k.sub(-w / 2 + 0.02, 0, d / 2, -2.0 * open)
    q.box(w / 2 - 0.02, h / 2, 0.08, w - 0.06, h - 0.06, 0.15, colour, SHINY)
    q.box(w / 2 - 0.02, h / 2, 0.165, w - 0.4, h - 0.4, 0.03, shade(colour, 0.2), SHINY)
    q.can(w / 2 + 0.0, h / 2 + 0.25, 0.18, 0.19, 0.05, INK, SHINY, R=FRONT, n=29)
    for i in range(20):
        a = i * pi / 10
        q.box(w / 2 + 0.165 * cos(a), h / 2 + 0.25 + 0.165 * sin(a), 0.233, 0.025, 0.007, 0.006, WHITE, R=roll(a))
    q.can(w / 2, h / 2 + 0.25, 0.22, 0.08, 0.07, STEEL, SHINY, R=FRONT, n=19)
    for i in range(5):
        a = i * 2 * pi / 5 + 0.3
        q.rod((w / 2, h / 2 - 0.3, 0.27), (w / 2 + 0.27 * cos(a), h / 2 - 0.3 + 0.27 * sin(a), 0.27), 0.028, STEEL, SHINY)
        q.ball(w / 2 + 0.27 * cos(a), h / 2 - 0.3 + 0.27 * sin(a), 0.27, 0.05, GOLD, SHINY, n=13, rows=9)
    q.can(w / 2, h / 2 - 0.3, 0.17, 0.07, 0.13, STEEL, SHINY, R=FRONT, n=17)
    for y in (0.35, h - 0.35):
        q.can(-0.02, y - 0.14, 0.1, 0.06, 0.28, STEEL, SHINY, n=13)
        q.rod((w - 0.12, y, 0.06), (w - 0.0, y, 0.06), 0.045, STEEL, SHINY)
    k.solid(0, 0, w, d, h, name="safe")


@prop("service")
def gold_bars(k, rows=4):
    """A pyramid of gold on a pallet."""
    for i in range(5):
        k.box(0, 0.12, -0.55 + 0.275 * i, 1.9, 0.05, 0.2, WOOD)
    for x in (-0.8, 0, 0.8):
        k.box(x, 0.05, 0, 0.14, 0.1, 1.3, DARKWOOD)
    for j in range(rows):
        n = rows + 1 - j
        for i in range(n):
            for z in (-0.3, 0.3):
                x, y = (i - (n - 1) / 2) * 0.34, 0.15 + 0.17 * j
                a = np.array([[-0.15, 0], [0.15, 0], [0.115, 0.16], [-0.115, 0.16], [-0.15, 0]])
                q = k.sub(x, y, z)
                q.sheet(np.stack([np.c_[a * s + (0, 0.08 * (1 - s)), 0 * a[:, 0] + v] for s, v in ((0.01, 0.28), (1, 0.28), (1, -0.28), (0.01, -0.28))])[::-1], (GOLD, shade(GOLD, 0.15), shade(GOLD, -0.08))[(i + j) % 3], SHINY)
                q.box(0, 0.162, 0, 0.12, 0.006, 0.3, shade(GOLD, -0.25), SHINY)
    k.solid(0, 0, 1.9, 1.3, 0.9, name="gold")


@prop("service")
def barber_chair(k, colour=RED):
    """Looks to +Z, seat at 1.05."""
    k.turn(0, 0, 0, [0.001, 0.55, 0.58, 0.2, 0.12, 0.12, 0.2], [0, 0, 0.07, 0.14, 0.2, 0.7, 0.8], STEEL, SHINY, n=33)
    k.soft(0, 0.92, 0, 1.15, 0.26, 1.1, colour, SHINY, e=0.4)
    k.soft(0, 1.75, -0.52, 1.1, 1.35, 0.26, colour, SHINY, tilt(-0.18), 0.4)
    for y in (1.4, 1.75, 2.1):
        k.box(0, y, -0.38 - 0.18 * (y - 1.75), 0.95, 0.018, 0.03, shade(colour, -0.35), R=tilt(-0.18))
    k.rod((0, 2.35, -0.66), (0, 2.65, -0.7), 0.035, STEEL, SHINY)
    k.soft(0, 2.7, -0.66, 0.6, 0.27, 0.2, colour, SHINY, e=0.5)
    for s in (-1, 1):
        k.path([(0.62 * s, 0.9, 0.35), (0.66 * s, 1.35, 0.42), (0.66 * s, 1.42, -0.3), (0.6 * s, 1.35, -0.45)], 0.045, STEEL, SHINY, bend=True)
        k.soft(0.66 * s, 1.47, 0.0, 0.18, 0.11, 0.75, INK, SHINY, e=0.5)
        k.path([(0.32 * s, 0.85, 0.5), (0.32 * s, 0.4, 0.85), (0.32 * s, 0.28, 0.95)], 0.035, STEEL, SHINY, bend=True)
    k.box(0, 0.26, 1.02, 0.85, 0.05, 0.32, STEEL, SHINY, tilt(0.2))
    for i in range(5):
        k.box(0, 0.285 + 0.012 * i, 0.93 + 0.06 * i, 0.75, 0.012, 0.02, INK, R=tilt(0.2))
    k.path([(0.12, 0.45, 0), (0.5, 0.5, 0.05), (0.72, 0.62, 0.08)], 0.026, STEEL, SHINY, bend=True)
    k.ball(0.73, 0.63, 0.08, 0.05, INK, SHINY, n=11, rows=8)
    k.solid(0, 0.1, 1.3, 1.2, 1.04, name="barber chair")
    k.solid(0, -0.55, 1.1, 0.3, 2.6, name="barber chair back")


@prop("service", t=0.3)
def barber_pole(k, t=0.0, h=2.4):
    """Turns red, white and blue; stands on the floor."""
    k.turn(0, 0, 0, [0.001, 0.3, 0.32, 0.2, 0.14], [0, 0, 0.08, 0.14, 0.4], STEEL, SHINY, n=27)
    k.can(0, 0.4, 0, 0.15, h - 0.8, WHITE, SHINY, n=27)
    for i, c in enumerate((RED, BLUE, RED, BLUE)):
        k.path([(0.147 * cos(a + i * pi / 2 + 3 * t), 0.42 + (h - 0.84) * v, 0.147 * sin(a + i * pi / 2 + 3 * t)) for a, v in zip(np.linspace(0, 9, 60), np.linspace(0, 1, 60))], 0.036, c, SHINY, n=8)
    k.turn(0, h - 0.42, 0, [0.16, 0.2, 0.2, 0.12, 0.12], [0, 0.02, 0.1, 0.14, 0.2], STEEL, SHINY, n=27)
    k.ball(0, h - 0.05, 0, 0.19, "#fff6d8", GLOW)
    for y in (0.4, h - 0.44):
        k.turn(0, y, 0, [0.15, 0.19, 0.15], [0, 0.02, 0.05], GOLD, SHINY, n=27)
    k.solid(0, 0, 0.7, 0.7, h, name="barber pole")


@prop("service", R=None)
def scales_of_justice(k, tip=0.0):
    k.turn(0, 0, 0, [0.001, 0.3, 0.32, 0.12, 0.05, 0.07, 0.035, 0.05, 0.03, 0.001], [0, 0, 0.05, 0.12, 0.2, 0.3, 0.4, 0.8, 1.05, 1.06], GOLD, SHINY, n=25, round=True)
    k.ball(0, 1.1, 0, 0.06, GOLD, SHINY)
    q = k.sub(0, 0.98, 0, R=roll(0.25 * tip))
    q.path([(-0.55, 0.0, 0), (-0.3, 0.06, 0), (0, 0.0, 0), (0.3, 0.06, 0), (0.55, 0.0, 0)], [0.02, 0.028, 0.036, 0.028, 0.02], GOLD, SHINY, bend=True)
    for s in (-1, 1):
        x, y = 0.55 * s * cos(0.25 * tip), 0.98 + 0.55 * s * sin(0.25 * tip)
        for i in range(3):
            a = i * 2 * pi / 3 + 0.5
            k.rod((x, y, 0), (x + 0.2 * cos(a), y - 0.42, 0.2 * sin(a)), 0.006, STEEL, SHINY, 5)
        k.turn(x, y - 0.5, 0, [0.001, 0.13, 0.22, 0.225, 0.2, 0.001], [0, 0.015, 0.075, 0.085, 0.08, 0.03], GOLD, SHINY, n=27)
        k.ball(x, y, 0, 0.03, RED, SHINY, n=11, rows=8)


@prop("service", open=0.0)
def cell_bars(k, w=5.0, h=4.4, open=0.0, text="КАМЕРА 1"):
    """The front of a prison cell with a sliding door in the middle; open 0..1."""
    for y in (0.08, 2.2, h - 0.1):
        for s in (-1, 1):
            k.box(s * (w / 4 + 0.35), y, 0, w / 2 - 0.7, 0.14, 0.16, IRON, SHINY)
    k.box(0, h - 0.1, 0, w, 0.16, 0.2, IRON, SHINY)
    n = round((w / 2 - 0.7) / 0.27)
    for s in (-1, 1):
        for i in range(n):
            x = s * (0.72 + (w / 2 - 0.8) * (i + 0.3) / n)
            k.rod((x, 0, 0), (x, h, 0), 0.045, GREY, SHINY, 11)
        k.box(s * w / 2, h / 2, 0, 0.18, h, 0.24, IRON, SHINY)
        k.box(s * 0.68, h / 2, 0, 0.12, h, 0.2, IRON, SHINY)
    q = k.sub(1.3 * open, 0, 0.17)
    for y in (0.12, 1.75, 2.35, h - 0.35):
        q.box(0, y, 0, 1.4, 0.12, 0.1, IRON, SHINY)
    for i in range(6):
        x = -0.62 + 0.248 * i
        q.rod((x, 0.1, 0), (x, h - 0.35, 0), 0.045, GREY, SHINY, 11)
    q.box(-0.5, 2.05, 0.03, 0.34, 0.5, 0.16, STEEL, SHINY)
    q.ball(-0.5, 2.12, 0.115, (0.035, 0.035, 0.01), INK, n=11, rows=7)
    q.box(-0.5, 2.03, 0.115, 0.025, 0.12, 0.01, INK)
    k.label(0, h + 0.2, 0.05, 1.8, 0.36, text, IRON)
    k.solid(-(w / 4 + 0.35), 0, w / 2 - 0.7, 0.24, h, name="bars")
    k.solid(w / 4 + 0.35, 0, w / 2 - 0.7, 0.24, h, name="bars")
    if open < 0.6:
        k.solid(1.3 * open, 0.17, 1.4, 0.2, h, name="cell door")


@prop("service", t=0.0)
def arcade_machine(k, colour=PURPLE, text="ГРА", t=0.0):
    """A coin game, 3.2 high, looks to +Z."""
    side = [(0.55, 0), (0.55, 1.25), (0.75, 1.45), (0.35, 1.65), (0.2, 2.5), (0.55, 2.75), (0.55, 3.2), (-0.55, 3.2), (-0.55, 0)]
    for s in (-1, 1):
        a = np.array(side + side[:1])
        c = a[:-1].mean(0)
        k.sheet(np.stack([np.c_[0 * a[:, 0] + x, (c + (a - c) * f)[:, 1], (c + (a - c) * f)[:, 0]] for f, x in ((0.01, 0.62 * s + 0.05 * s), (1, 0.62 * s + 0.05 * s), (1, 0.62 * s - 0.05 * s), (0.01, 0.62 * s - 0.05 * s))])[:: -s], colour, SHINY)
        k.path([(0.62 * s, y, z) for z, y in side], 0.035, GOLD, SHINY, n=7)
    k.box(0, 1.6, -0.3, 1.2, 3.1, 0.45, INK)
    k.box(0, 0.65, 0.3, 1.2, 1.25, 0.4, shade(colour, -0.3), SHINY)
    k.box(0, 2.95, 0.25, 1.2, 0.42, 0.5, INK)
    k.box(0, 2.96, 0.51, 1.12, 0.38, 0.03, GOLD, GLOW)
    k.label(0, 2.96, 0.53, 1.0, 0.32, text, "#ffd257")
    q = k.sub(0, 2.1, 0.25, R=tilt(-0.18))
    q.box(0, 0, 0, 1.18, 0.95, 0.08, INK, SHINY)
    q.box(0, 0, 0.045, 0.95, 0.75, 0.01, "#14204a", GLOW)
    for i in range(8):
        for j in range(3):
            if (i * 5 + j * 3 + int(2 * t)) % 4:
                q.box(-0.36 + 0.103 * i, 0.28 - 0.1 * j, 0.054, 0.06, 0.05, 0.008, ("#ff5a7a", "#ffd257", "#7af0a0")[j], GLOW)
    q.box(0.25 * sin(1.3 * t), -0.28, 0.054, 0.12, 0.05, 0.008, WHITE, GLOW)
    q.box(0.25 * sin(1.3 * t), -0.28 + (0.9 * t) % 0.5, 0.054, 0.015, 0.06, 0.008, "#7ac8ff", GLOW)
    p = k.sub(0, 1.5, 0.52, R=tilt(0.45))
    p.box(0, 0, 0, 1.18, 0.07, 0.48, "#2b2937", SHINY)
    p.rod((-0.33, 0, 0), (-0.33, 0.2, 0.0), 0.022, STEEL, SHINY)
    p.ball(-0.33, 0.24, 0, 0.065, RED, SHINY)
    for i in range(6):
        p.can(0.05 + 0.16 * (i % 3), 0.03, -0.08 + 0.15 * (i // 3), 0.05, 0.03, (RED, GOLD, GREEN, BLUE, WHITE, PINK)[i], SHINY, n=15)
    for s in (-1, 1):
        k.box(0.2 * s, 0.75, 0.51, 0.28, 0.4, 0.03, STEEL, SHINY)
        k.box(0.2 * s, 0.85, 0.53, 0.03, 0.12, 0.012, INK)
        k.ball(0.2 * s, 0.68, 0.53, (0.05, 0.05, 0.015), "#ff8a3a", GLOW, n=11, rows=7)
    k.solid(0, 0.05, 1.4, 1.3, 3.2, name="arcade machine")


@prop("service", R=None)
def flag_stand(k, colours=("#2f6fd0", "#f7cf2e"), h=4.2):
    """A furled flag on a floor pole, for an office, a court, a school hall."""
    k.turn(0, 0, 0, [0.001, 0.38, 0.4, 0.16, 0.06], [0, 0, 0.06, 0.12, 0.3], GOLD, SHINY, n=27)
    k.rod((0, 0.1, 0), (0, h, 0), 0.04, DARKWOOD, SHINY)
    k.turn(0, h, 0, [0.05, 0.05, 0.09, 0.03, 0.001], [0, 0.04, 0.08, 0.25, 0.32], GOLD, SHINY, n=15, round=True)
    a = np.linspace(0, 2 * pi, 61)
    for c, y0, y1 in ((colours[1], 0.34, 0.62), (colours[0], 0.62, 0.95)):
        rows = []
        for v in np.linspace(0, 1, 7):
            y = (y0 + (y1 - y0) * v) * h
            r = 0.07 + 0.3 * (1 - y / h) + 0.035 * np.sin(8 * a + 2 * y)
            rows.append(np.stack((0.05 + r * np.cos(a), 0 * a + y, 0.05 + 0.7 * r * np.sin(a)), 1))
        k.sheet(np.stack(rows), c)
    for s in (-1, 1):
        k.path([(0.05, 0.93 * h, 0.05), (0.2 * s, 0.75 * h, 0.2), (0.12 * s, 0.6 * h, 0.27)], 0.014, GOLD, CLOTH, n=6, bend=True)
        k.turn(0.12 * s, 0.6 * h - 0.2, 0.27, [0.05, 0.04, 0.02], [0, 0.12, 0.2], GOLD, CLOTH, n=11)
    k.solid(0, 0, 0.8, 0.8, h, name="flag stand")


@prop("service", w=3.0)
def wedding_arch(k, w=3.4, h=4.4, colours=(WHITE, PINK, "#f8d6e0"), seed=0):
    """Flowers on a white arch with veils; people stand under it."""
    a = np.linspace(0, pi, 25)
    line = [(-w / 2, 0, 0)] + [(-w / 2 * cos(q), h - w / 2 + w / 2 * sin(q), 0) for q in a] + [(w / 2, 0, 0)]
    for z in (-0.25, 0.25):
        k.path([(x, y, z) for x, y, _ in line], 0.05, WHITE, SHINY)
    for i in range(9):
        y = 0.3 + i * 0.32
        for s in (-1, 1):
            k.rod((s * w / 2, y, -0.25), (s * w / 2, y, 0.25), 0.025, WHITE, SHINY, 7)
    g = np.random.default_rng(seed)
    pts = np.array(line[1:-1])
    for i in range(70):
        u = g.uniform() ** 1.0
        p = pts[int(u * (len(pts) - 1))] + g.normal(size=3) * V(0.09, 0.09, 0.14)
        if i % 3 == 0:
            k.leaves(*p, 0.12, GREEN, 9, 0.2, i)
        c = colours[i % len(colours)]
        r = g.uniform(0.09, 0.17)
        q = k.sub(*p, R=align(V(*(0.4 * g.normal(size=2)), 1.2)))
        for j in range(6):
            b = j * pi / 3
            q.ball(0.7 * r * cos(b), 0, 0.7 * r * sin(b), (0.55 * r, 0.3 * r, 0.55 * r), c, CLOTH, n=8, rows=6)
        q.ball(0, 0.2 * r, 0, 0.35 * r, GOLD if i % 2 else shade(c, 0.4), n=8, rows=6)
    for s in (-1, 1):
        u, v = np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 13))
        x = s * (w / 2 + 0.08 - 0.02 * np.sin(20 * u) - 0.3 * np.sin(pi * v) * (1 - u))
        k.sheet(np.stack((x, (h - w / 2) * (1 - v) + 0.05, -0.45 + 0.9 * u + 0.05 * np.sin(9 * v)), 2), "#fbf8f4")
        k.turn(s * (w / 2 + 0.55), 0, 0.4, [0.001, 0.22, 0.27, 0.16, 0.25], [0, 0, 0.3, 0.55, 0.7], WHITE, SHINY, n=21, round=True)
        k.crown(s * (w / 2 + 0.55), 0.95, 0.4, 0.33, GREEN, 0.2, 0.6, 3)
        for i in range(9):
            b = 2.4 * i
            k.ball(s * (w / 2 + 0.55) + 0.28 * cos(b), 1.0 + 0.2 * sin(3 * i), 0.4 + 0.28 * sin(b), 0.09, colours[i % 3], CLOTH, n=11, rows=8)
        k.solid(s * (w / 2 + 0.2), 0.1, 1.1, 0.9, 3, name="arch")


# ---------- science and space ----------
@prop("science")
def microscope(k):
    k.soft(0, 0.05, 0, 0.42, 0.1, 0.56, "#e8ebf2", SHINY, e=0.4)
    k.path([(0, 0.08, -0.18), (0, 0.4, -0.25), (0, 0.65, -0.12), (0, 0.68, 0.02)], [0.07, 0.07, 0.06, 0.05], "#e8ebf2", SHINY, n=13, bend=True)
    k.box(0, 0.3, 0.05, 0.3, 0.035, 0.3, INK, SHINY)
    k.box(0, 0.325, 0.06, 0.2, 0.012, 0.07, "#bfe4f2", GLASS)
    q = k.sub(0, 0.6, 0.06, R=tilt(-0.35))
    q.turn(0, -0.05, 0, [0.001, 0.05, 0.06, 0.06, 0.045, 0.045, 0.055, 0.001], [0, 0, 0.03, 0.2, 0.22, 0.38, 0.4, 0.46], IRON, SHINY, n=19)
    q.turn(0, 0.22, 0, [0.05, 0.066, 0.05], [0, 0.01, 0.02], GOLD, SHINY, n=19)
    for i, a in enumerate((-0.5, 0, 0.5)):
        q.rod((0, -0.04, 0), (0.1 * sin(a), -0.17, 0.03 * i), 0.022, (GOLD, STEEL, RED)[i], SHINY)
    for s in (-1, 1):
        k.can(0.05 * s, 0.4, -0.23, 0.055, 0.05, IRON, SHINY, R=align(V(s, 0, 0)), n=17)
    k.ball(0, 0.17, 0.07, (0.06, 0.02, 0.06), "#ffe9a8", GLOW, n=15, rows=9)


@prop("science", t=0.4)
def chemistry(k, t=0.0, w=1.7):
    """Flasks, tubes and a spirit lamp on a stand; stands on a table."""
    k.turn(-0.55 * w / 1.7, 0.36, 0, [0.001, 0.13, 0.2, 0.17, 0.05, 0.045, 0.06], [0, 0.0, 0.1, 0.22, 0.34, 0.52, 0.54], "#d8eef4", GLASS, n=25, round=True)
    k.ball(-0.55 * w / 1.7, 0.47, 0, (0.205, 0.115, 0.205), "#8a5af0", SHINY)
    k.path([(-0.55, 0.9, 0), (-0.52, 1.05, 0), (-0.3, 1.02, 0), (-0.2, 0.7, 0), (-0.08, 0.95, 0), (0.0, 0.6, 0)], 0.022, "#bfe0ea", GLASS, n=9, bend=True)
    k.rod((-0.85, 0, -0.18), (-0.85, 1.1, -0.18), 0.02, STEEL, SHINY)
    k.box(-0.7, 0.02, -0.1, 0.5, 0.04, 0.4, IRON)
    k.path([(-0.85, 0.75, -0.18), (-0.62, 0.75, -0.02)], 0.018, STEEL, SHINY)
    _ring(k.sub(-0.55, 0.36, 0, R=tilt(pi / 2)), 0, 0, 0, 0.13, 0.014, STEEL, SHINY)
    k.path([(-0.85, 0.36, -0.18), (-0.66, 0.36, -0.06)], 0.014, STEEL, SHINY)
    k.turn(-0.55, 0.04, 0, [0.001, 0.09, 0.1, 0.04, 0.03], [0, 0, 0.07, 0.12, 0.15], "#7ac8ff", GLASS, n=17)
    k.path([(-0.55, 0.17, 0), (-0.55 + 0.01 * sin(9 * t), 0.24, 0), (-0.55 + 0.02 * sin(9 * t), 0.34, 0)], [0.015, 0.035, 0.002], "#5aa8ff", GLOW, bend=True)
    k.turn(0.0, 0.0, 0, [0.001, 0.2, 0.21, 0.05, 0.05, 0.07], [0, 0, 0.03, 0.38, 0.55, 0.57], "#d8eef4", GLASS, n=25)
    k.turn(0.0, 0.01, 0, [0.001, 0.205, 0.214, 0.14, 0.001], [0, 0, 0.03, 0.19, 0.19], "#7af05a", SHINY, n=25)
    for i in range(7):
        u = (0.9 * t + i / 7) % 1
        k.ball(0.03 * sin(5 * i), 0.55 + 0.45 * u, 0.03 * cos(3 * i), (0.02 + 0.03 * u) * (1 - u) * 1.6 + 0.003, "#b0ff9a", GLOW, n=8, rows=6)
    k.box(0.52, 0.28, 0, 0.62, 0.035, 0.16, WOOD)
    k.box(0.52, 0.04, 0, 0.62, 0.05, 0.2, WOOD)
    for s in (-1, 1):
        k.box(0.52 + 0.29 * s, 0.16, 0, 0.04, 0.26, 0.16, WOOD)
    for i in range(5):
        x, c = 0.3 + 0.11 * i, (RED, "#5fc8e0", GOLD, "#f06ab0", "#8ff05a")[i]
        k.turn(x, 0.07, 0, [0.001, 0.025, 0.033, 0.033, 0.04], [0, 0.01, 0.04, 0.42, 0.43], "#d8eef4", GLASS, n=13)
        k.turn(x, 0.068, 0, [0.001, 0.028, 0.0355, 0.0355, 0.001], [0, 0.01, 0.04, 0.17 + 0.05 * (i % 3), 0.172 + 0.05 * (i % 3)], c, SHINY, n=13)


@prop("science", t=0.0, w=3.4)
def control_panel(k, w=3.4, t=0.0, colour="#c9ccd6"):
    """A console with screens, levers and lamps; the worker sits at +Z."""
    k.box(0, 0.7, -0.15, w, 1.4, 0.8, colour, SHINY)
    k.box(0, 0.15, 0.27, w - 0.2, 0.3, 0.05, INK)
    q = k.sub(0, 1.5, 0.15, R=tilt(-1.15))
    q.soft(0, 0, 0, w + 0.1, 0.95, 0.14, shade(colour, 0.2), SHINY, e=0.15)
    _buttons(q, -w * 0.33, 0.1, 0.075, 6, 4, 0.13, 0.04, kind=GLOW)
    _buttons(q, w * 0.33, -0.15, 0.075, 6, 2, 0.13, 0.035, kind=GLOW)
    for i in range(4):
        x = -0.32 + 0.2 * i
        q.box(x, 0, 0.075, 0.04, 0.6, 0.012, INK)
        q.box(x, 0.2 * sin(2.3 * i + 0.8 * t), 0.1, 0.13, 0.08, 0.06, (RED, WHITE, GOLD, WHITE)[i], SHINY)
    for i in range(2):
        q.can(w * 0.25 + 0.42 * i, 0.22, 0.07, 0.13, 0.02, WHITE, SHINY, R=FRONT, n=21)
        a = 1.2 * sin(t + 2 * i)
        q.rod((w * 0.25 + 0.42 * i, 0.22, 0.1), (w * 0.25 + 0.42 * i + 0.1 * sin(a), 0.22 + 0.1 * cos(a), 0.1), 0.008, RED, n=5)
    k.box(0, 2.45, -0.45, w, 1.15, 0.2, INK, SHINY)
    n = max(2, round(w / 1.1))
    for i in range(n):
        x = (i - (n - 1) / 2) * w / n
        _screen(k, x, 2.45, -0.34, w / n - 0.12, 0.95, ("#7af0a0", "#ffd257", "#7ac8ff")[i % 3], seed=i + int(3 * t))
        k.box(x, 1.95, -0.33, w / n - 0.2, 0.02, 0.02, STEEL, SHINY)
    k.rod((w / 2 - 0.2, 1.4, 0.35), (w / 2 - 0.15, 1.85, 0.5), 0.03, STEEL, SHINY)
    k.ball(w / 2 - 0.15, 1.9, 0.51, 0.08, RED, SHINY)
    k.solid(0, -0.05, w, 1.2, 3.0, name="control panel")


@prop("science", t=0.0)
def robot(k, t=0.0, colour="#6fb8d0", mood="happy", wave=0.0):
    """A friendly robot, 2.7 high, looks to +Z. wave 0..1 lifts its left arm; it bobs with t."""
    y = 0.02 * sin(3 * t)
    for s in (-1, 1):
        k.soft(0.32 * s, 0.13, 0.08, 0.38, 0.26, 0.62, IRON, SHINY, e=0.4)
        for j in range(3):
            k.can(0.32 * s, 0.25 + 0.14 * j, 0, 0.12, 0.1, (STEEL, GREY)[j % 2], SHINY, n=17)
    k.soft(0, 1.1 + y, 0, 1.15, 1.0, 0.8, colour, SHINY, e=0.35, n=33, rows=17)
    k.soft(0, 1.12 + y, 0.39, 0.72, 0.5, 0.08, "#e8ebf2", SHINY, e=0.3)
    _screen(k, -0.13, 1.18 + y, 0.445, 0.36, 0.24, "#ff7a9a", seed=int(3 * t))
    _buttons(k, 0.22, 1.18 + y, 0.44, 2, 3, 0.1, 0.03, kind=GLOW)
    for i in range(4):
        k.box(-0.13 + 0.08 * i - 0.05, 0.98 + y, 0.435, 0.05, 0.05, 0.02, INK)
    k.can(0, 1.58 + y, 0, 0.16, 0.16, GREY, SHINY, n=19)
    h = k.sub(0, 1.72 + y, 0, 0.12 * sin(1.1 * t))
    h.soft(0, 0.38, 0, 1.0, 0.76, 0.76, colour, SHINY, e=0.4, n=33, rows=17)
    h.soft(0, 0.38, 0.33, 0.82, 0.52, 0.14, "#14202c", SHINY, e=0.4)
    blink = 0.12 if (t % 3.1) > 2.95 else 1
    for s in (-1, 1):
        h.ball(0.2 * s, 0.45, 0.39, (0.085, 0.1 * blink, 0.03), "#8af0ff", GLOW)
        h.can(0.5 * s, 0.38, 0, 0.13, 0.1, RED, SHINY, R=align(V(s, 0, 0)), n=19)
    d = dict(happy=-0.07, sad=0.06, neutral=0.0)[mood]
    h.path([(-0.14, 0.27 - d / 2, 0.4), (0, 0.27 + d / 2, 0.41), (0.14, 0.27 - d / 2, 0.4)], 0.018, "#8af0ff", GLOW, n=7, bend=True)
    h.path([(0, 0.74, 0), (0.03 * sin(5 * t), 0.95, 0), (0, 1.05, 0)], 0.018, STEEL, SHINY, bend=True)
    h.ball(0, 1.08, 0, 0.075, "#ff5a4a", GLOW)
    for s in (-1, 1):
        k.ball(0.63 * s, 1.4 + y, 0, 0.15, IRON, SHINY)
        up = wave if s > 0 else 0.0
        e = V(0.95 * s, 1.0 + 0.55 * up + y, 0.12)
        g = V((0.85 + 0.2 * up + 0.12 * up * sin(9 * t)) * s, 0.62 + 1.6 * up + y, 0.3)
        k.path([(0.66 * s, 1.4 + y, 0), tuple(e), tuple(g)], 0.075, GREY, SHINY, n=11, bend=True)
        for v in np.linspace(0.15, 0.85, 5):
            p = (1 - v) ** 2 * V(0.66 * s, 1.4 + y, 0) + 2 * v * (1 - v) * (1.0 * e + 0.0) + v * v * g
        k.ball(*g, 0.12, colour, SHINY)
        w = (g - e) / np.linalg.norm(g - e)
        for j in (-1, 1):
            k.path([g + 0.08 * w, g + 0.2 * w + V(0.09 * j, 0, 0), g + 0.32 * w + V(0.03 * j, 0, 0)], 0.035, IRON, SHINY, n=9, bend=True)
    k.solid(0, 0, 1.5, 0.9, 2.7, name="robot")


@prop("science", t=0.0)
def alien(k, t=0.0, colour="#8fd36a"):
    """A small three-eyed visitor, 2.1 high."""
    y = 0.03 * sin(3 * t)
    k.turn(0, 0.35 + y, 0, [0.001, 0.22, 0.3, 0.26, 0.14, 0.1], [0, 0.02, 0.2, 0.5, 0.75, 0.85], colour, SHINY, n=29, round=True)
    k.ball(0, 0.6 + y, 0.12, (0.19, 0.24, 0.2), shade(colour, 0.45), SHINY)
    for s in (-1, 1):
        k.path([(0.13 * s, 0.45 + y, 0), (0.17 * s, 0.2, 0.03), (0.17 * s, 0.05, 0.05)], [0.09, 0.07, 0.07], colour, SHINY, n=11, bend=True)
        k.ball(0.18 * s, 0.06, 0.13, (0.11, 0.06, 0.17), shade(colour, -0.15), SHINY)
        h = V(0.55 * s, 0.75 + 0.35 * (s > 0) * (1 + sin(5 * t)) + y, 0.18)
        k.path([(0.2 * s, 1.05 + y, 0), (0.42 * s, 0.85 + y, 0.05), tuple(h)], [0.06, 0.05, 0.045], colour, SHINY, n=11, bend=True)
        for j in range(3):
            k.path([h, h + V(0.05 * s + 0.05 * (j - 1), 0.08, 0.03)], [0.035, 0.028], colour, SHINY, n=8)
            k.ball(*(h + V(0.05 * s + 0.05 * (j - 1), 0.09, 0.03)), 0.036, shade(colour, 0.3), SHINY, n=9, rows=7)
        k.path([(0.2 * s, 1.85 + y, 0), (0.3 * s, 2.05 + y, 0.02), (0.38 * s + 0.03 * sin(4 * t), 2.15 + y, 0.02)], 0.025, colour, SHINY, n=8, bend=True)
        k.ball(0.39 * s + 0.03 * sin(4 * t), 2.17 + y, 0.02, 0.06, "#ffd257", GLOW, n=13, rows=9)
    k.ball(0, 1.55 + y, 0, (0.5, 0.42, 0.42), colour, SHINY, n=37, rows=25)
    for x, z, q in ((-0.23, 1.6, 0.12), (0.23, 1.6, 0.12), (0, 1.74, 0.14)):
        d = V(x, z - 1.55, 0.4)
        k.ball(x, z + y, 0.35 - 0.3 * abs(x), (q, q * (0.1 if (t % 2.7) > 2.58 else 1.1), 0.09), WHITE, SHINY)
        k.ball(x * 0.92, z + y, 0.425 - 0.3 * abs(x), (0.5 * q, 0.6 * q, 0.035), "#3a2a6a", SHINY, n=13, rows=9)
        k.ball(x * 0.92 + 0.03, z + 0.03 + y, 0.45 - 0.3 * abs(x), 0.02, WHITE, GLOW, n=7, rows=5)
    k.path([(-0.16, 1.36 + y, 0.37), (0, 1.3 + y, 0.4), (0.16, 1.36 + y, 0.37)], 0.022, "#3f7a3a", n=7, bend=True)
    for i in range(9):
        a = 2.4 * i
        k.ball(0.3 * cos(a), 1.6 + 0.25 * sin(a) + y, -0.33, (0.07, 0.07, 0.03), shade(colour, -0.2), SHINY, n=9, rows=6)
    k.solid(0, 0, 0.9, 0.7, 2.0, name="alien")


@prop("science")
def satellite(k, colour=GOLD):
    """Hangs in space; about 5 wide."""
    k.soft(0, 0, 0, 0.9, 1.1, 0.9, colour, SHINY, e=0.2)
    for y in (-0.35, 0, 0.35):
        k.box(0, y, 0, 0.93, 0.03, 0.93, shade(colour, -0.3), SHINY)
    k.turn(0, 0.0, 0.45, [0.05, 0.08, 0.35, 0.55, 0.57], [0, 0.1, 0.2, 0.42, 0.44], WHITE, SHINY, R=FRONT, n=33)
    k.rod((0, 0, 0.5), (0, 0, 1.0), 0.025, STEEL, SHINY)
    k.ball(0, 0, 1.02, 0.06, RED, SHINY)
    for s in (-1, 1):
        k.rod((0.45 * s, 0, 0), (0.85 * s, 0, 0), 0.05, STEEL, SHINY)
        for j in range(2):
            x = (1.3 + 0.95 * j) * s
            k.box(x, 0, 0, 0.88, 1.2, 0.05, STEEL, SHINY)
            for a in range(3):
                for b in range(4):
                    k.box(x - 0.28 + 0.28 * a, -0.42 + 0.28 * b, 0.03, 0.25, 0.25, 0.015, ("#2f4f9a", "#3a5fb0")[(a + b) % 2], SHINY)
    k.path([(0, 0.55, 0), (0.1, 1.1, 0)], 0.015, STEEL, SHINY)
    k.ball(0.1, 1.12, 0, 0.035, "#ff5a4a", GLOW, n=11, rows=8)
    k.can(0.25, -0.6, 0, 0.12, 0.06, IRON, SHINY, R=roll(pi), n=17)


@prop("science", ring=True)
def planet(k, r=1.6, colour="#e8a05a", ring=True, seed=0):
    """A toy or a far world; the place is its centre."""
    k.ball(0, 0, 0, r, colour, SHINY, n=61, rows=41)
    for i, y in enumerate((-0.6, -0.32, -0.05, 0.25, 0.52, 0.74)):
        w = np.sqrt(1 - y * y)
        a = np.linspace(0, 2 * pi, 61)
        k.path(np.stack((w * r * np.cos(a), y * r + 0.012 * r * np.sin(5 * a + i), w * r * np.sin(a)), 1) * 0.955, (0.055 + 0.012 * (i % 3)) * r, shade(colour, (0.3, -0.2, 0.15, -0.12, 0.35, -0.25)[i]), SHINY, n=9)
    if ring:
        a = np.linspace(0, 2 * pi, 73)
        R = roll(0.35) @ tilt(0.25)
        for q0, q1, c in ((1.35, 1.55, "#f2d9a8"), (1.58, 1.86, "#d9a86a"), (1.9, 2.05, "#f2d9a8")):
            rows = [np.stack((q * r * np.cos(a), 0 * a + h, q * r * np.sin(a)), 1) @ R.T for q, h in ((q0, -0.02 * r), (q0, 0.02 * r), (q1, 0.02 * r), (q1, -0.02 * r), (q0, -0.02 * r))]
            k.sheet(np.stack(rows), c, SHINY)


# ---------- the sea ----------
@prop("sea", a=0.0)
def ship_wheel(k, a=0.0):
    """A ship's wheel on its post, looks to +Z; a turns it."""
    k.box(0, 0.06, -0.2, 1.0, 0.12, 0.7, DARKWOOD)
    k.turn(0, 0.1, -0.2, [0.26, 0.24, 0.14, 0.17, 0.12, 0.17, 0.2], [0, 0.1, 0.3, 0.8, 1.2, 1.6, 1.95], WOOD, SHINY, n=21, round=True)
    k.can(0, 1.85, -0.3, 0.12, 0.42, GOLD, SHINY, R=FRONT, n=19)
    q = k.sub(0, 1.85, 0.12, R=roll(a))
    _ring(q, 0, 0, 0, 0.72, 0.065, WOOD, SHINY, 41)
    _ring(q, 0, 0, 0.055, 0.72, 0.02, GOLD, SHINY, 41)
    _ring(q, 0, 0, 0, 0.3, 0.035, WOOD, SHINY, 25)
    q.can(0, 0, -0.08, 0.17, 0.18, DARKWOOD, SHINY, R=FRONT, n=21)
    q.ball(0, 0, 0.12, (0.1, 0.1, 0.04), GOLD, SHINY)
    for i in range(8):
        b = i * pi / 4
        q.turn(0.1 * cos(b), 0.1 * sin(b), 0, [0.03, 0.04, 0.025, 0.045, 0.03, 0.028, 0.045, 0.036, 0.001], [0, 0.1, 0.2, 0.35, 0.52, 0.68, 0.8, 0.9, 0.94], WOOD, SHINY, R=align(V(cos(b), sin(b), 0)), n=11, round=True)
    k.solid(0, -0.05, 1.7, 0.9, 2.7, name="ship wheel")


@prop("sea")
def anchor(k, colour=IRON):
    """Leans on nothing: stands upright, 2.4 high."""
    k.rod((0, 0.3, 0), (0, 2.05, 0), 0.075, colour, SHINY)
    _ring(k, 0, 2.22, 0, 0.17, 0.045, colour, SHINY)
    k.rod((-0.5, 1.75, 0), (0.5, 1.75, 0), 0.055, DARKWOOD, SHINY)
    for s in (-1, 1):
        k.ball(0.5 * s, 1.75, 0, 0.085, DARKWOOD, SHINY, n=15, rows=11)
        k.path([(0, 0.22, 0), (0.45 * s, 0.3, 0), (0.78 * s, 0.62, 0), (0.86 * s, 0.95, 0)], [0.1, 0.085, 0.07, 0.04], colour, SHINY, bend=True)
        k.sheet([[(0.86 * s, 1.15, z)] * 2 if j == 0 else [(0.62 * s, 0.86, z), (1.0 * s, 0.78, z)] for j, z in ((0, 0.0), (1, 0.05), (1, -0.05), (0, 0.0))], colour, CLOTH)
    k.ball(0, 0.2, 0, 0.13, colour, SHINY)
    p = [(0.17 * cos(3.6 * u + 1.2) + 0.55 * u * u, 2.3 - 2.24 * u + 0.1 * sin(8 * u), 0.16 + 0.35 * u) for u in np.linspace(0, 1, 13)]
    for i in range(12):
        a, b = V(*p[i]), V(*p[i + 1])
        k.path([a, b], 0.045, "#c9a87a", CLOTH, n=8)
        k.ball(*b, 0.05, "#b8945f", CLOTH, n=9, rows=7)
    k.path([(0.7 + 0.3 * cos(a), 0.06 + 0.008 * a, 0.55 + 0.25 * sin(a)) for a in np.linspace(2, 15, 50)], 0.045, "#c9a87a", CLOTH, n=8)
    k.solid(0, 0.1, 1.9, 0.6, 2.3, name="anchor")


@prop("sea")
def lifebuoy(k, colour=RED, r=0.6):
    """Faces +Z; the place is its centre."""
    for i in range(8):
        a = np.linspace(i * pi / 4, (i + 1) * pi / 4, 9) + pi / 8
        k.path([(r * cos(b), r * sin(b), 0) for b in a], 0.15 * r / 0.6, (colour, WHITE)[i % 2], SHINY, n=17)
    for i in range(4):
        a = np.linspace(0, pi / 2, 9) + i * pi / 2 + pi / 8 + pi / 4
        k.path([((r + 0.17 + 0.09 * sin(2 * (b - a[0]))) * cos(b), (r + 0.17 + 0.09 * sin(2 * (b - a[0]))) * sin(b), 0) for b in a], 0.022, "#e2c98a", CLOTH, n=7)
        b = a[0]
        k.box(r * cos(b), r * sin(b), 0, 0.36 * r / 0.6, 0.09, 0.34 * r / 0.6, "#e2c98a", CLOTH, roll(b))


@prop("sea", t=0.5)
def jolly_roger(k, t=0.0, h=3.2):
    """A pirate flag on a pole."""
    k.rod((0, 0, 0), (0, h, 0), 0.05, DARKWOOD, SHINY)
    k.ball(0, h + 0.05, 0, 0.09, GOLD, SHINY)
    w, d = 2.0, 1.3
    wave = lambda u: 0.13 * u * np.sin(5 * u - 5 * t)
    u, v = np.meshgrid(np.linspace(0, 1, 25), np.linspace(0, 1, 9))
    k.sheet(np.stack((0.05 + w * u, h - 0.1 - d * v - 0.12 * u * np.sin(3 * u), wave(u * w)), 2), "#1d1b25")
    for side in (1, -1):
        def on(x, y, z=0.02):
            return (0.05 + x, h - 0.1 - y - 0.06 * x * sin(1.5 * x), wave(x) + z * side)
        for s in (-1, 1):
            k.path([on(1.0 + 0.45 * s * q, 0.95 - 0.3 * q) for q in np.linspace(-1, 1, 7)], 0.04, WHITE, n=7)
            for q in (-1, 1):
                for e in (-0.05, 0.05):
                    k.ball(*on(1.0 + 0.47 * s * q + 0.5 * e, 0.95 - 0.31 * q - e, 0.03), 0.06, WHITE, n=9, rows=7)
        k.ball(*on(1.0, 0.45), (0.27, 0.25, 0.05), WHITE, n=21, rows=13)
        k.soft(*on(1.0, 0.7), 0.27, 0.17, 0.09, WHITE, e=0.5)
        for s in (-1, 1):
            k.ball(*on(1.0 + 0.11 * s, 0.47, 0.06), (0.075, 0.085, 0.02), "#1d1b25", n=13, rows=9)
            k.box(*on(1.0 + 0.055 * s, 0.73, 0.055), 0.018, 0.1, 0.02, "#1d1b25")
        k.ball(*on(1.0, 0.59, 0.06), (0.03, 0.045, 0.02), "#1d1b25", n=9, rows=6)
        k.box(*on(1.0, 0.73, 0.055), 0.018, 0.1, 0.02, "#1d1b25")


@prop("sea", s=1.0)
def surfboard(k, colour=TEAL, flat=False):
    """Stands on its tail, 3.6 high, the deck looks to +Z; flat=True lies along Z."""
    q = k.sub(0, 0.12 if flat else 0, 0, R=tilt(-pi / 2 + pi) if flat else None)
    v = np.linspace(0.005, 0.995, 25)
    w = 0.46 * np.sin(pi * v**0.8) ** 0.55
    a = np.linspace(0, 2 * pi, 25)
    y = 3.6 * v - (1.8 if flat else 0)
    q.sheet(np.stack([np.stack((r * np.cos(a), 0 * a + h, 0.07 * np.sin(a) * min(1, r / 0.2) + 0.12 * ((h / 3.6 - 0.5) ** 2 if not flat else 0)), 1) for r, h in zip(w, y)])[::-1], colour, SHINY)
    y0 = -1.8 if flat else 0
    for i, (x, c) in enumerate(((-0.12, GOLD), (0.0, WHITE), (0.12, RED))):
        q.path([(x, y0 + 0.35 + 0.3 * j, 0.085) for j in range(10)], [0.004] + [0.028] * 8 + [0.004], c, SHINY, n=7)
    for x in (-0.13, 0, 0.13):
        q.sheet([[(x, y0 + 0.2, -0.06), (x, y0 + 0.5, -0.06)], [(x, y0 + 0.12, -0.26), (x, y0 + 0.22, -0.26)]], INK)
    for i in range(5):
        q.box(0, y0 + 0.4 + 0.1 * i, 0.078, 0.42, 0.03, 0.03, INK, CLOTH)


# ---------- holidays and fear ----------
@prop("holiday", t=0.2)
def pumpkin(k, face=True, r=0.55, t=0.0, colour="#f0832a"):
    """A pumpkin; face=True cuts a glowing grin that looks to +Z."""
    a = np.linspace(0, 2 * pi, 81)
    b = np.linspace(-pi / 2, pi / 2, 25)
    lobes = 1 - 0.1 * np.abs(np.cos(5 * a))
    rows = [np.stack((r * lobes * cos(q) * np.cos(a), 0 * a + 0.78 * r * (1 + sin(q)), r * lobes * cos(q) * np.sin(a)), 1) for q in b]
    k.sheet(np.stack(rows)[::-1], colour, SHINY)
    k.path([(0, 1.5 * r, 0), (0.03 * r, 1.7 * r, 0), (0.18 * r, 1.88 * r, 0)], [0.13 * r, 0.09 * r, 0.075 * r], "#5f7a3a", bend=True)
    k.path([(0.05 * r, 1.55 * r, 0), (0.5 * r, 1.65 * r, 0.2 * r), (0.8 * r, 1.4 * r, 0.3 * r), (0.95 * r, 1.45 * r, 0.1 * r)], 0.025 * r + 0.004, GREEN, n=6, bend=True)
    k.leaves(0.45 * r, 1.6 * r, 0.15 * r, 0.12 * r, GREEN, 5, 0.45 * r, 1)
    if face:
        glow = ("#ffd84a", "#ffc93c", "#ffe27a")[int(9 * t) % 3]
        for s in (-1, 1):
            k.path([(0.3 * s * r, 0.92 * r, 0.93 * r), (0.3 * s * r, 1.06 * r, 0.86 * r), (0.3 * s * r, 1.2 * r, 0.76 * r)], [0.17 * r, 0.11 * r, 0.004], glow, GLOW, n=3)
        k.path([(0, 0.76 * r, 0.93 * r), (0, 0.88 * r, 0.92 * r)], [0.09 * r, 0.004], glow, GLOW, n=3)
        u = np.linspace(-1, 1, 13)
        k.path([(0.52 * r * v, (0.42 + 0.2 * v * v) * r, r * (0.98 - 0.22 * v * v)) for v in u], np.r_[0.01, np.full(11, 0.085), 0.01] * r, glow, GLOW, n=8)
        for i, v in enumerate((-0.55, -0.1, 0.4)):
            k.box(0.52 * r * v, (0.47 + 0.2 * v * v - 0.1 * (i % 2)) * r, r * (1.03 - 0.22 * v * v), 0.12 * r, 0.12 * r, 0.08 * r, colour, SHINY)


@prop("holiday", t=0.3)
def ghost(k, t=0.0, mood="boo"):
    """Floats, 2.2 high; mood boo, happy or sad."""
    y0 = 0.35 + 0.12 * sin(2 * t)
    a = np.linspace(0, 2 * pi, 73)
    rows = []
    for v in np.linspace(0, 1, 21):
        r = 0.62 * (1 + 0.25 * (1 - v) ** 2) if v < 0.6 else 0.62 * np.sqrt(max(0.0, 1 - ((v - 0.6) / 0.4) ** 2)) + 0.002
        fold = 0.09 * (1 - v) ** 1.5 * np.sin(7 * a + 3 * t)
        h = 1.9 * v + 0.16 * (1 - v) ** 3 * np.sin(5 * a - 4 * t)
        rows.append(np.stack(((r + fold) * np.cos(a) + 0.12 * (1 - v) ** 2 * sin(2.5 * t), y0 + h, (r + fold) * np.sin(a)), 1))
    k.sheet(np.stack(rows), "#f4f6ff")
    for s in (-1, 1):
        k.ball(0.2 * s, y0 + 1.42, 0.54, (0.1, 0.15, 0.06), "#23212c", SHINY)
        k.ball(0.2 * s + 0.03, y0 + 1.48, 0.6, 0.03, WHITE, GLOW, n=9, rows=6)
        k.ball(0.33 * s, y0 + 1.2, 0.52, (0.08, 0.045, 0.02), "#f4a9b8", CLOTH, n=13, rows=8)
        k.path([(0.55 * s, y0 + 1.1, 0.1), (0.85 * s, y0 + 1.25 + 0.08 * sin(3 * t), 0.35), (0.95 * s, y0 + 1.4 + 0.08 * sin(3 * t), 0.5)], [0.17, 0.12, 0.05], "#f4f6ff", CLOTH, n=13, bend=True)
    if mood == "boo":
        k.ball(0, y0 + 1.12, 0.58, (0.12, 0.16, 0.05), "#23212c", SHINY)
        k.ball(0, y0 + 1.04, 0.62, (0.07, 0.05, 0.03), "#e0506a", SHINY, n=13, rows=8)
    else:
        d = -0.06 if mood == "happy" else 0.06
        k.path([(-0.13, y0 + 1.15 - d / 2, 0.6), (0, y0 + 1.15 + d / 2, 0.63), (0.13, y0 + 1.15 - d / 2, 0.6)], 0.02, "#23212c", bend=True)


@prop("holiday", t=0.0)
def skeleton(k, t=0.0, sway=0.0):
    """A standing skeleton, 3 high: school lab, haunted house, treasure island."""
    B = "#f4efe0"
    k.turn(0, 1.35, 0, [0.03, 0.045, 0.03], [0, 0.05, 0.1], B, n=11)
    for i in range(9):
        k.ball(0, 1.42 + 0.085 * i, -0.02, (0.05, 0.036, 0.05), B, SHINY, n=11, rows=8)
    for i in range(5):  # ribs
        w = 0.27 - 0.022 * abs(i - 1.5)
        for s in (-1, 1):
            k.path([(0, 2.08 - 0.1 * i, -0.04), (w * s, 2.05 - 0.1 * i, -0.02), (0.85 * w * s, 1.98 - 0.1 * i, 0.16), (0.04 * s, 1.97 - 0.09 * i, 0.2)], 0.022, B, SHINY, n=8, bend=True)
    k.soft(0, 1.83, 0.2, 0.07, 0.4, 0.035, B, SHINY, e=0.5)
    for s in (-1, 1):
        k.path([(0.02 * s, 2.14, 0.12), (0.34 * s, 2.15, 0)], 0.026, B, SHINY)
        k.path([(0.05 * s, 1.3, -0.02), (0.2 * s, 1.42, -0.02), (0.22 * s, 1.25, 0.03), (0.07 * s, 1.18, 0.05)], [0.045, 0.06, 0.055, 0.03], B, SHINY, bend=True)
        hip, knee, foot = V(0.19 * s, 1.25, 0), V(0.21 * s, 0.68, 0.03), V(0.2 * s, 0.1, 0)
        sh = V(0.36 * s, 2.12, 0)
        el, hand = sh + V(0.12 * s, -0.48, 0.02), sh + V(0.2 * s + 0.1 * sway * s, -0.92 + 0.35 * sway, 0.18 + 0.2 * sway)
        for a, b, r in ((hip, knee, 0.034), (sh, el, 0.028)):
            k.path([a, a + 0.15 * (b - a), a + 0.85 * (b - a), b], [1.6 * r, r, r, 1.6 * r], B, SHINY, n=9)
        for a, b, r in ((knee, foot, 0.022), (el, hand, 0.018)):
            for d in (-1, 1):
                k.path([a + V(0.022 * d, 0, 0), b + V(0.022 * d, 0, 0)], r, B, SHINY, n=8)
        k.ball(*(knee + V(0, 0, 0.05)), 0.055, B, SHINY, n=11, rows=8)
        for j in range(4):
            k.path([foot + V(0, -0.03, -0.03), foot + V((0.03 * j - 0.045), -0.055, 0.22 - 0.02 * abs(j - 1.5))], [0.024, 0.016], B, SHINY, n=7)
            d = hand - el
            d = d / np.linalg.norm(d)
            k.path([hand, hand + 0.1 * d + V(0.025 * (j - 1.5), 0, 0), hand + 0.2 * d + V(0.035 * (j - 1.5), 0, 0.02)], [0.018, 0.014, 0.011], B, SHINY, n=7)
    h = k.sub(0, 2.24, 0.02, 0.15 * sin(t))
    h.ball(0, 0.42, -0.02, (0.33, 0.33, 0.35), B, SHINY, n=33, rows=21)
    h.soft(0, 0.14, 0.14, 0.36, 0.2, 0.26, B, SHINY, e=0.55)
    jaw = 0.05 + 0.05 * abs(sin(4 * t)) * (t > 0)
    h.soft(0, 0.06 - jaw, 0.13, 0.32, 0.1, 0.24, shade(B, -0.06), SHINY, e=0.55)
    for s in (-1, 1):
        h.ball(0.125 * s, 0.38, 0.27, (0.095, 0.1, 0.07), "#23212c", CLOTH)
        h.ball(0.125 * s, 0.37, 0.335, 0.02, "#ffd84a", GLOW, n=8, rows=6)
    h.path([(0, 0.21, 0.32), (0, 0.29, 0.3)], [0.045, 0.004], "#23212c", CLOTH, n=5)
    for i in range(6):
        h.box(-0.11 + 0.044 * i, 0.105, 0.265, 0.036, 0.055, 0.02, WHITE, SHINY)
        h.box(-0.1 + 0.04 * i, 0.09 - jaw + 0.01, 0.25, 0.033, 0.045, 0.02, WHITE, SHINY)
    k.solid(0, 0, 0.9, 0.5, 2.9, name="skeleton")


@prop("holiday", text="ТУТ БУВ Я")
def gravestone(k, text="Р.І.П.", colour="#9a9ca8", flowers=True):
    a = np.linspace(0, pi, 21)
    e = np.r_[[[0.6, 0]], np.c_[0.6 * np.cos(a), 1.25 + 0.6 * np.sin(a)], [[-0.6, 0], [0.6, 0]]]
    c = V(0, 0.9, 0)[:2]
    k.sheet(np.stack([np.c_[c + (e - c) * f, 0 * e[:, 0] + z] for f, z in ((0.01, -0.15), (1, -0.15), (1, 0.12), (0.95, 0.15), (0.01, 0.15))]), colour, SHINY)
    k.path([(0.5 * cos(b), 1.25 + 0.5 * sin(b), 0.155) for b in a], 0.014, shade(colour, -0.3), n=6)
    k.label(0, 1.2, 0.16, 0.95, 0.34, text, colour)
    for i in range(3):
        k.box(0, 0.88 - 0.13 * i, 0.153, 0.7 - 0.14 * i, 0.03, 0.012, shade(colour, -0.35))
    k.path([(0.55, 1.5, 0.155), (0.42, 1.35, 0.157), (0.47, 1.2, 0.157), (0.36, 1.05, 0.157)], [0.012, 0.009, 0.007, 0.002], "#3a3844", n=5)
    k.soft(0, 0.06, 0.05, 1.6, 0.18, 0.7, shade(colour, -0.12), SHINY, e=0.3)
    k.ball(0, 0.0, 1.1, (0.75, 0.2, 1.05), "#6a5040", LEAF, n=33, rows=15)
    g = np.random.default_rng(2)
    for i in range(34):
        x, z = g.uniform(-0.7, 0.7), g.uniform(0.3, 1.9)
        k.ball(x, 0.2 * np.sqrt(max(0.02, 1 - (x / 0.75) ** 2 - ((z - 1.1) / 1.05) ** 2)), z, g.uniform(0.02, 0.05), ("#6a5040", "#8a6a52", "#57442f")[i % 3], n=7, rows=5)
    if flowers:
        bouquet(k.m, k.at(0.1, 0.28, 1.0), R=k.R @ rot(0.5) @ tilt(1.35), s=0.9 * k.s)
    k.solid(0, 0.6, 1.6, 2.3, 1.8, name="grave")


@prop("holiday", open=0.7)
def coffin(k, open=0.0, colour="#8a5a3a", sleeper=False):
    """Lies along Z, head at -Z; open 0..1 moves the lid aside."""
    e = np.array([(-0.42, -1.5), (0.42, -1.5), (0.72, -0.75), (0.42, 1.5), (-0.42, 1.5), (-0.72, -0.75), (-0.42, -1.5)])
    k.sheet(np.stack([np.c_[e[:, 0] * f, 0 * e[:, 0] + y, e[:, 1] * f] for f, y in ((0.01, 0.05), (0.92, 0.05), (1.0, 0.75), (0.93, 0.75), (0.86, 0.2), (0.01, 0.2))])[::-1], colour, WOODEN)
    k.sheet(np.stack([np.c_[e[:, 0] * f, 0 * e[:, 0] + y, e[:, 1] * f] for f, y in ((0.93, 0.745), (0.84, 0.45), (0.01, 0.42))]), "#8f2a4a")
    k.soft(0, 0.5, -1.1, 0.62, 0.16, 0.4, WHITE, CLOTH, e=0.6)
    q = k.sub(0.95 * open, 0.76, 0.25 * open, R=rot(0.25 * open) @ roll(-0.35 * open))
    q.sheet(np.stack([np.c_[e[:, 0] * f, 0 * e[:, 0] + y, e[:, 1] * f] for f, y in ((0.01, 0.0), (1.03, 0.0), (1.03, 0.08), (0.8, 0.2), (0.01, 0.2))])[::-1], colour, WOODEN)
    q.path(np.c_[e[:, 0] * 0.81, 0 * e[:, 0] + 0.2, e[:, 1] * 0.81], 0.02, GOLD, SHINY)
    q.box(0, 0.215, -0.25, 0.09, 0.03, 1.1, GOLD, SHINY)
    q.box(0, 0.215, -0.5, 0.5, 0.03, 0.09, GOLD, SHINY)
    for s in (-1, 1):
        for z in (-0.6, 0.5):
            w = 0.69 if z < 0 else 0.55
            k.path([(w * s, 0.5, z - 0.18), ((w + 0.1) * s, 0.42, z - 0.15), ((w + 0.1) * s, 0.42, z + 0.15), (w * s, 0.5, z + 0.18)], 0.025, GOLD, SHINY, bend=True)
    for i in range(5):
        for s in (-1, 1):
            q.ball(0.5 * s * (1 - 0.1 * i), 0.12, -1.1 + 0.55 * i, 0.03, GOLD, SHINY, n=8, rows=6)
    k.solid(0.3 * open, 0, 1.5 + 0.7 * open, 3.1, 0.95, name="coffin")


@prop("holiday")
def cobweb(k, r=1.2, spider=True):
    """A web in a corner: it hangs from the place to the right and down, faces +Z."""
    n = 7
    spokes = [(cos(a), sin(a)) for a in np.linspace(-pi / 2, 0, n)]
    for x, y in spokes:
        k.path([(0, 0, 0), (r * x, r * y, 0)], [0.012, 0.007], WHITE, CLOTH, n=5)
    for q in np.linspace(0.18, 0.95, 7) * r:
        for (a, b), (c, d) in zip(spokes, spokes[1:]):
            m = V(a + c, b + d, 0) * 0.44 * q
            k.path([(q * a, q * b, 0), tuple(m), (q * c, q * d, 0)], 0.0065, WHITE, CLOTH, n=4, bend=True)
    if spider:
        x, y = 0.62 * r, -0.95 * r
        k.rod((x, -0.5 * r, 0.02), (x, y, 0.02), 0.005, WHITE, n=4)
        k.ball(x, y - 0.08, 0.02, (0.11, 0.12, 0.1), "#23212c", SHINY)
        k.ball(x, y - 0.22, 0.04, 0.075, "#23212c", SHINY, n=15, rows=11)
        for s in (-1, 1):
            k.ball(x + 0.035 * s, y - 0.21, 0.11, 0.028, WHITE, SHINY, n=11, rows=8)
            k.ball(x + 0.035 * s, y - 0.215, 0.135, 0.013, INK, n=7, rows=5)
            for j in range(4):
                h = 0.09 * (j - 1.2)
                k.path([(x + 0.07 * s, y - 0.12 + 0.02 * j, 0.03), (x + 0.2 * s, y - 0.02 + h, 0.05), (x + 0.28 * s, y - 0.2 + h, 0.05)], 0.012, "#23212c", n=6, bend=True)


@prop("holiday", t=0.3)
def cauldron(k, t=0.0, colour="#7af05a", fire=True):
    """A witch's pot over a fire."""
    from .effects import fire as flames

    for i in range(3):
        a = i * 2 * pi / 3 + 0.4
        k.path([(0.55 * cos(a), 0.75, 0.55 * sin(a)), (0.75 * cos(a), 0.35, 0.75 * sin(a)), (0.72 * cos(a), 0, 0.72 * sin(a))], [0.09, 0.07, 0.08], INK, SHINY, bend=True)
    k.turn(0, 0.42, 0, [0.001, 0.4, 0.78, 0.86, 0.7, 0.62, 0.74, 0.76, 0.66, 0.6, 0.001], [0, 0.03, 0.3, 0.62, 0.95, 1.05, 1.14, 1.2, 1.2, 1.0, 1.0], "#2b2937", SHINY, n=41, round=False)
    k.can(0, 1.42, 0, 0.64, 0.07, colour, SHINY, n=33)
    for i in range(12):
        u = (0.7 * t + i * 0.618) % 1
        a, r = 2.4 * i, 0.5 * np.sqrt((i + 0.5) / 12)
        k.ball(r * cos(a), 1.49 + 0.03 * u, r * sin(a), 0.03 + 0.09 * sin(pi * u), shade(colour, 0.25), SHINY, n=13, rows=9)
        v = (0.4 * t + i * 0.38) % 1
        k.ball(0.35 * sin(3 * i), 1.6 + 1.0 * v, 0.3 * cos(5 * i), 0.05 * (1 - v) + 0.002, shade(colour, 0.5), GLOW, n=8, rows=6)
    for s in (-1, 1):
        _ring(k.sub(0.86 * s, 1.1, 0, pi / 2), 0, -0.06, 0, 0.13, 0.028, IRON, SHINY)
    k.path([(0.25, 1.45, 0.1), (0.6, 2.2, 0.2), (0.7, 2.45, 0.22)], 0.04, WOOD)
    for i in range(6):
        a = i * pi / 3
        k.rod((0.62 * cos(a), 0.06, 0.62 * sin(a)), (0.05 * cos(a), 0.17, 0.05 * sin(a)), 0.07, DARKWOOD)
    if fire:
        for i in range(5):
            a = i * 2 * pi / 5
            flames(k.m, k.at(0.34 * cos(a), 0.08, 0.34 * sin(a)), t + 0.7 * i, s=0.42 * k.s, n=4)
    k.solid(0, 0, 1.9, 1.9, 1.7, name="cauldron")



# ---------- beasts: all look to +X; walk=True moves the legs with t ----------
def _look(k, x, y, z, r, iris=INK, lid=None):
    """Both eyes of a cartoon animal that looks to +X; z is half the distance between them."""
    for s in (-1, 1):
        k.ball(x, y, z * s, (0.6 * r, 1.15 * r, r), WHITE, SHINY, rot(-0.35 * s), 15, 11)
        k.ball(x + 0.42 * r, y - 0.05 * r, (z + 0.1 * r) * s, (0.35 * r, 0.75 * r, 0.6 * r), iris, SHINY, rot(-0.35 * s), 13, 9)
        k.ball(x + 0.72 * r, y + 0.25 * r, (z + 0.02 * r) * s + 0.1 * r, 0.2 * r, WHITE, GLOW, n=7, rows=5)
        if lid:
            k.path([(x + 0.1 * r, y + 1.1 * r, (z - 0.9 * r) * s), (x + 0.45 * r, y + 1.35 * r, z * s), (x + 0.1 * r, y + 1.2 * r, (z + 0.9 * r) * s)], 0.17 * r, lid, n=7, bend=True)


def _four(k, x0, x1, w, h, r, colour, foot, t=0.0, walk=False, toe=None, thick=1.35):
    """Four legs with paws. x0 hind, x1 front."""
    for i, (x, s) in enumerate(((x0, -1), (x1, 1), (x0, 1), (x1, -1))):
        a = 0.45 * sin(6 * t + (0 if i < 2 else pi)) if walk else 0.0
        lift = 0.12 * h * max(0, cos(6 * t + (0 if i < 2 else pi))) if walk else 0.0
        f = V(x + h * sin(a) * 0.8, r * 0.55 + lift, w * s)
        k.path([(x, h, 0.85 * w * s), (x + 0.4 * h * sin(a) + 0.05 * h, 0.55 * h, w * s), tuple(f)], [thick * r, r, 0.92 * r], colour, SHINY, n=13, bend=True)
        k.ball(f[0] + 0.3 * r, f[1], f[2], (1.35 * r, 0.62 * r, 1.05 * r), foot, SHINY, n=15, rows=9)
        if toe:
            for j in (-1, 0, 1):
                k.ball(f[0] + 1.5 * r, f[1] - 0.15 * r, f[2] + 0.5 * r * j, (0.28 * r, 0.3 * r, 0.25 * r), toe, SHINY, n=8, rows=6)


def _smile(k, x, y, w, drop=0.05, r=0.014):
    k.path([(x - 0.35 * w, y + drop, -w), (x, y, -0.45 * w), (x + 0.02, y + 0.5 * drop, 0), (x, y, 0.45 * w), (x - 0.35 * w, y + drop, w)], r, INK, n=6, bend=True)


@prop("beasts")
def lion(k, colour="#e2a84a", mane="#a5562a", t=0.0, walk=False):
    """The king of beasts, 2.3 high."""
    _four(k, -0.75, 0.65, 0.3, 0.95, 0.15, colour, shade(colour, 0.12), t, walk, CREAM)
    k.ball(-0.05, 1.2, 0, (1.05, 0.44, 0.42), colour, SHINY, n=33, rows=21)
    k.ball(0.6, 1.3, 0, (0.5, 0.52, 0.45), colour, SHINY)
    k.ball(0.1, 0.95, 0, (0.8, 0.22, 0.3), shade(colour, 0.35), SHINY)
    k.path([(-1.05, 1.35, 0), (-1.45, 1.2, 0.1 * sin(3 * t)), (-1.65, 1.6, 0.25 * sin(3 * t)), (-1.55, 2.0, 0.3 * sin(3 * t))], [0.07, 0.055, 0.05, 0.045], colour, SHINY, bend=True)
    k.ball(-1.52, 2.08, 0.3 * sin(3 * t), (0.13, 0.19, 0.13), mane, CLOTH)
    h = k.sub(1.0, 1.75, 0)
    for j, (n, r, c) in enumerate(((17, 0.66, shade(mane, -0.2)), (15, 0.55, mane), (13, 0.43, shade(mane, 0.12)))):
        for i in range(n):
            a = i * 2 * pi / n + 0.2 * j
            h.path([(-0.28 + 0.13 * j, 0.45 * r * cos(a), 0.45 * r * sin(a)), (-0.2 + 0.14 * j, 0.95 * r * cos(a), 0.95 * r * sin(a)), (-0.32 + 0.12 * j, 1.22 * r * cos(a) - 0.05, 1.22 * r * sin(a))], [0.12, 0.13, 0.01], c, CLOTH, n=8, bend=True)
    h.ball(0.02, 0, 0, (0.38, 0.4, 0.4), colour, SHINY, n=31, rows=21)
    h.ball(0.32, -0.12, 0, (0.2, 0.17, 0.23), shade(colour, 0.45), SHINY)
    h.ball(0.5, -0.02, 0, (0.06, 0.055, 0.09), "#5a2a2a", SHINY, n=15, rows=9)
    h.path([(0.51, -0.06, 0), (0.505, -0.15, 0)], 0.014, INK, n=6)
    _smile(h, 0.49, -0.19, 0.15)
    _look(h, 0.3, 0.12, 0.15, 0.085, "#6a3a1a", shade(mane, -0.2))
    for s in (-1, 1):
        h.ball(0.0, 0.36, 0.28 * s, (0.08, 0.13, 0.12), colour, SHINY, n=15, rows=11)
        h.ball(0.06, 0.36, 0.28 * s, (0.05, 0.08, 0.075), PINK, SHINY, n=13, rows=9)
        for i in range(3):
            h.path([(0.42, -0.12 + 0.03 * i, 0.15 * s), (0.4, -0.12 + 0.08 * (i - 0.7), 0.42 * s)], [0.006, 0.002], INK, n=4)
    k.solid(-0.1, 0, 2.9, 1.0, 2.3, name="lion")


@prop("beasts", t=0.0)
def bear(k, colour="#8a5a3a", t=0.0, stand=False, walk=False):
    """On four paws, or up on two (3.1 high) with stand=True."""
    light = shade(colour, 0.4)
    if stand:
        for s in (-1, 1):
            k.path([(0, 1.0, 0.28 * s), (0.02, 0.5, 0.34 * s), (0.02, 0.18, 0.34 * s)], [0.33, 0.26, 0.22], colour, SHINY, n=17, bend=True)
            k.ball(0.14, 0.12, 0.35 * s, (0.33, 0.13, 0.21), shade(colour, -0.2), SHINY)
            y = 1.75 + 0.45 * (s > 0) * (0.5 + 0.5 * sin(4 * t))
            k.path([(0, 2.05, 0.45 * s), (0.18, 1.6 + 0.3 * (y - 1.75), 0.78 * s), (0.5, y, 0.72 * s)], [0.22, 0.19, 0.17], colour, SHINY, n=15, bend=True)
            for j in range(3):
                k.path([(0.58, y + 0.09 * (j - 1), 0.72 * s), (0.72, y + 0.09 * (j - 1) + 0.03, 0.7 * s)], [0.04, 0.008], CREAM, SHINY, n=7)
        k.ball(0, 1.45, 0, (0.55, 0.85, 0.62), colour, SHINY, n=33, rows=23)
        k.ball(0.2, 1.35, 0, (0.4, 0.62, 0.45), light, SHINY)
        h = k.sub(0.08, 2.55, 0)
    else:
        _four(k, -0.7, 0.7, 0.36, 0.95, 0.22, colour, shade(colour, -0.2), t, walk, CREAM)
        k.ball(-0.05, 1.25, 0, (1.15, 0.62, 0.58), colour, SHINY, n=33, rows=23)
        k.ball(0.5, 1.45, 0, (0.55, 0.52, 0.5), colour, SHINY)
        k.ball(-1.17, 1.4, 0, 0.13, colour, CLOTH)
        h = k.sub(1.15, 1.62, 0)
    h.ball(0, 0, 0, (0.45, 0.44, 0.48), colour, SHINY, n=31, rows=21)
    h.ball(0.4, -0.1, 0, (0.25, 0.2, 0.22), light, SHINY)
    h.ball(0.62, 0.0, 0, (0.07, 0.07, 0.1), INK, SHINY, n=15, rows=11)
    _smile(h, 0.6, -0.15, 0.13)
    _look(h, 0.34, 0.13, 0.17, 0.07, INK, shade(colour, -0.35))
    for s in (-1, 1):
        h.ball(-0.05, 0.4, 0.33 * s, (0.09, 0.16, 0.16), colour, SHINY)
        h.ball(0.02, 0.4, 0.33 * s, (0.05, 0.1, 0.1), light, SHINY, n=15, rows=11)
    k.solid(0, 0, 1.3 if stand else 2.7, 1.3, 3.0 if stand else 2.0, name="bear")


@prop("beasts", t=0.0)
def fox(k, colour="#e8782e", t=0.0, walk=False, chest="#fbf4e6"):
    """1.5 high. colour="#8a8f9c" makes a wolf (give it s=1.3)."""
    _four(k, -0.5, 0.45, 0.17, 0.6, 0.075, colour, "#3a2a2a", t, walk)
    k.ball(0, 0.75, 0, (0.68, 0.25, 0.23), colour, SHINY, n=31, rows=19)
    k.ball(0.47, 0.78, 0, (0.24, 0.29, 0.21), chest, SHINY)
    v = np.linspace(0, 1, 7)
    p = [(-0.6 - 0.95 * u, 0.8 + 0.15 * sin(3 * u) + 0.35 * u * u, 0.22 * u * sin(3 * t + 2 * u)) for u in v]
    k.path(p, [0.07, 0.14, 0.2, 0.23, 0.2, 0.13, 0.03], colour, CLOTH, n=17, bend=True)
    k.path(p[4:], [0.215, 0.145, 0.02], chest, CLOTH, n=17, bend=True)
    h = k.sub(0.75, 1.15, 0)
    h.ball(0, 0, 0, (0.27, 0.25, 0.28), colour, SHINY, n=29, rows=19)
    h.turn(0.12, -0.06, 0, [0.21, 0.17, 0.08, 0.03, 0.001], [0, 0.1, 0.26, 0.34, 0.36], colour, SHINY, align(V(1, -0.18, 0)), 21, round=True)
    for s in (-1, 1):
        h.ball(0.13, -0.11, 0.14 * s, (0.17, 0.1, 0.12), chest, SHINY)
        h.path([(-0.03, 0.14, 0.16 * s), (-0.03, 0.33, 0.2 * s), (-0.02, 0.48, 0.21 * s)], [0.11, 0.08, 0.004], colour, SHINY, n=11)
        h.path([(0.035, 0.17, 0.16 * s), (0.03, 0.31, 0.195 * s), (0.02, 0.41, 0.205 * s)], [0.07, 0.05, 0.003], "#3a2a2a", CLOTH, n=9)
    h.ball(0.49, -0.12, 0, 0.045, INK, SHINY, n=13, rows=9)
    _look(h, 0.2, 0.07, 0.12, 0.055, "#3a2a1a", "#3a2a2a")
    k.solid(-0.25, 0, 2.2, 0.6, 1.5, name="fox")


@prop("beasts", t=0.0)
def elephant(k, colour="#9aa3b5", t=0.0, walk=False):
    """3.6 high."""
    _four(k, -0.95, 0.9, 0.5, 1.6, 0.36, colour, shade(colour, -0.1), t * 0.6, walk, CREAM, 1.15)
    k.ball(-0.1, 2.15, 0, (1.55, 0.98, 0.9), colour, SHINY, n=39, rows=27)
    h = k.sub(1.45, 2.6, 0)
    h.ball(0, 0, 0, (0.72, 0.8, 0.68), colour, SHINY, n=33, rows=23)
    w = sin(1.6 * t)
    p = [(0.45, -0.1, 0), (0.95, -0.45, 0.04 * w), (1.05, -1.1, 0.12 * w), (1.0, -1.6, 0.2 * w), (1.25, -1.9, 0.24 * w), (1.5, -1.75, 0.25 * w)]
    h.path(p, [0.4, 0.3, 0.23, 0.18, 0.14, 0.13], colour, SHINY, n=19, bend=True)
    for i in range(8):
        u = 0.6 + 0.42 * i
        j = int(u)
        q = V(*p[j]) + (u - j) * (V(*p[j + 1]) - V(*p[j]))
        h.ball(*q, (0.27 - 0.02 * i, 0.03, 0.27 - 0.02 * i), shade(colour, -0.12), SHINY, n=15, rows=7)
    for s in (-1, 1):
        a = np.linspace(-1.9, 1.9, 25)
        flap = 0.35 + 0.18 * sin(2.2 * t)
        rim = np.stack((-0.25 - 0.75 * np.cos(a) * sin(flap) * 1.0, 0.05 + 0.85 * np.sin(a) * (1 - 0.15 * np.sin(a)), s * (0.45 + 0.95 * (np.cos(a) + 0.35) * cos(flap))), 1)
        root = np.stack((0 * a - 0.02, 0.35 * np.sin(a) + 0.05, 0 * a + 0.55 * s), 1)
        for x, c in ((0.0, colour), (0.05, "#d8a8b0")):
            f = 1.0 if x == 0 else 0.84
            h.sheet(np.stack([root * (1 - v) + (root + (rim - root) * f) * v + V(x + 0.06 * sin(pi * v), 0, 0) for v in np.linspace(0, 1, 7)]), c)
        h.path(rim, 0.035, colour, SHINY, n=7)
        h.path([(0.5, -0.4, 0.28 * s), (0.85, -0.75, 0.36 * s), (1.3, -0.7, 0.38 * s)], [0.1, 0.08, 0.012], "#fbf4e2", SHINY, n=13, bend=True)
    _look(h, 0.58, 0.18, 0.33, 0.1, INK, shade(colour, -0.3))
    k.path([(-1.6, 2.4, 0), (-1.85, 1.9, 0.08 * w), (-1.85, 1.4, 0.16 * w)], [0.08, 0.05, 0.035], colour, SHINY, bend=True)
    k.ball(-1.85, 1.3, 0.17 * w, (0.07, 0.14, 0.07), INK, CLOTH)
    k.solid(0.4, 0, 4.6, 2.2, 3.4, name="elephant")


@prop("beasts", t=0.0)
def giraffe(k, colour="#eab85a", t=0.0, walk=False, spots="#a5622e"):
    """5.4 high."""
    _four(k, -0.6, 0.6, 0.26, 1.9, 0.13, colour, "#5a3a2a", t * 0.7, walk)
    k.ball(0, 2.3, 0, (0.98, 0.56, 0.48), colour, SHINY, n=33, rows=21)
    sw = 0.06 * sin(1.5 * t)
    n0, n1 = V(0.65, 2.45, 0), V(1.35 + sw, 4.7, 0)
    k.path([n0, V(0.95, 3.2, 0), V(1.2 + 0.5 * sw, 4.0, 0), n1], [0.42, 0.28, 0.22, 0.19], colour, SHINY, n=19, bend=True)
    for i in range(13):
        u = i / 12
        q = n0 + u * (n1 - n0) + V(-0.36 + 0.13 * u, 0.12, 0)
        k.ball(*q, (0.1, 0.13, 0.05), spots, CLOTH, n=10, rows=7)
    for i in range(26):
        h = 1 - 2 * (i + 0.5) / 26
        a = 2.4 * i
        d = V(np.sqrt(1 - h * h) * cos(a), 0.9 * h, np.sqrt(1 - h * h) * sin(a))
        q = d * V(0.96, 0.55, 0.47)
        if d[1] > -0.65:
            n = d / V(0.98, 0.56, 0.48)
            k.ball(*(q + V(0, 2.3, 0)), (0.15, 0.035, 0.12), spots, SHINY, align(n / np.linalg.norm(n)), 9, 6)
    for i in range(16):
        u = (i + 0.7) / 16.5
        c = n0 + u * (n1 - n0) + V(0.1 * sin(pi * u) * -0.6, 0, 0)
        a, r = 2.0 * i + 0.6, 0.33 - 0.15 * u
        d = V(cos(a) * 0.95, -0.3 * cos(a), sin(a))
        k.ball(*(c + d * r), (0.1, 0.03, 0.085), spots, SHINY, align(d), 9, 6)
    h = k.sub(1.5 + sw, 4.95, 0)
    h.ball(0, 0, 0, (0.33, 0.27, 0.26), colour, SHINY, n=27, rows=17)
    h.path([(0.1, -0.03, 0), (0.42, -0.14, 0), (0.62, -0.18, 0)], [0.21, 0.17, 0.15], shade(colour, 0.35), SHINY, n=17, bend=True)
    _smile(h, 0.72, -0.24, 0.1)
    for s in (-1, 1):
        h.ball(0.74, -0.12, 0.06 * s, 0.022, "#5a3a2a", n=8, rows=6)
        h.path([(-0.05, 0.2, 0.1 * s), (-0.08, 0.45, 0.12 * s)], 0.04, colour, SHINY)
        h.ball(-0.085, 0.49, 0.12 * s, 0.07, "#5a3a2a", CLOTH, n=13, rows=9)
        h.path([(-0.12, 0.1, 0.2 * s), (-0.2, 0.16, 0.38 * s), (-0.25, 0.14, 0.52 * s)], [0.06, 0.09, 0.01], colour, SHINY, n=11, bend=True)
    _look(h, 0.17, 0.12, 0.18, 0.075, INK, "#5a3a2a")
    k.path([(-0.92, 2.5, 0), (-1.15, 2.0, 0.1 * sin(2 * t)), (-1.15, 1.6, 0.14 * sin(2 * t))], [0.05, 0.03, 0.025], colour, SHINY, bend=True)
    k.ball(-1.15, 1.5, 0.15 * sin(2 * t), (0.06, 0.13, 0.06), "#5a3a2a", CLOTH)
    k.solid(0.2, 0, 2.9, 1.0, 4.5, name="giraffe")


@prop("beasts", t=0.0)
def camel(k, colour="#d3a566", t=0.0, walk=False, saddle=RED):
    """Two humps with a saddle between them; seat height 2.35."""
    _four(k, -0.75, 0.75, 0.3, 1.45, 0.15, colour, shade(colour, -0.25), t * 0.8, walk)
    k.ball(0, 1.85, 0, (1.15, 0.55, 0.5), colour, SHINY, n=33, rows=21)
    for x in (-0.55, 0.5):
        k.ball(x, 2.3, 0, (0.34, 0.52, 0.32), colour, SHINY, n=27, rows=19)
        k.ball(x, 2.7, 0, (0.18, 0.17, 0.17), shade(colour, -0.3), CLOTH)
    k.path([(0.95, 1.95, 0), (1.5, 1.7, 0), (1.75, 2.2, 0), (1.75, 2.85, 0)], [0.32, 0.25, 0.2, 0.19], colour, SHINY, n=17, bend=True)
    h = k.sub(1.85, 3.0, 0)
    h.ball(0, 0, 0, (0.32, 0.24, 0.23), colour, SHINY, n=27, rows=17)
    h.path([(0.1, -0.02, 0), (0.42, -0.08, 0), (0.62, -0.12, 0)], [0.19, 0.16, 0.14], shade(colour, 0.2), SHINY, n=17, bend=True)
    _smile(h, 0.72, -0.17, 0.09)
    _look(h, 0.16, 0.11, 0.16, 0.07, INK, shade(colour, -0.4))
    for s in (-1, 1):
        h.ball(-0.15, 0.2, 0.16 * s, (0.05, 0.1, 0.05), colour, SHINY, n=13, rows=9)
        h.ball(0.74, -0.05, 0.05 * s, 0.02, INK, n=8, rows=6)
    if saddle:
        u, v = np.meshgrid(np.linspace(-0.2, 0.2, 9), np.linspace(-1.9, 1.9, 25))
        k.sheet(np.stack((u - 0.03, 1.87 + 0.575 * np.cos(v), 0.54 * np.sin(v)), 2), saddle)
        for s in (-1, 1):
            k.path([(0.2 * s - 0.03, 1.87 + 0.585 * cos(b), 0.55 * sin(b)) for b in np.linspace(-1.9, 1.9, 21)], 0.02, GOLD, CLOTH, n=6)
            for i in range(5):
                k.turn(-0.19 + 0.08 * i, 1.55, 0.53 * s, [0.03, 0.025, 0.012], [0, 0.07, 0.13], GOLD, CLOTH, n=8)
        k.soft(-0.03, 2.42, 0, 0.42, 0.14, 0.6, shade(saddle, 0.15), CLOTH, e=0.5)
    k.path([(-1.1, 2.0, 0), (-1.35, 1.7, 0), (-1.38, 1.35, 0.08 * sin(3 * t))], [0.06, 0.04, 0.03], colour, SHINY, bend=True)
    k.ball(-1.38, 1.27, 0.08 * sin(3 * t), (0.05, 0.11, 0.05), shade(colour, -0.4), CLOTH)
    k.solid(0.35, 0, 3.6, 1.1, 2.7, name="camel")


@prop("beasts", t=0.0)
def monkey(k, colour="#8a5a3a", t=0.0, hang=False):
    """Sits, 1.7 high. hang=True hangs from the place by one arm."""
    face = "#f0c49a"
    q = k.sub(0, -2.25 if hang else 0, 0)
    q.ball(0, 0.58, 0, (0.3, 0.42, 0.33), colour, SHINY, n=27, rows=19)
    q.ball(0.13, 0.55, 0, (0.21, 0.31, 0.24), face, SHINY)
    for s in (-1, 1):
        q.path([(0, 0.35, 0.2 * s), (0.42, 0.45, 0.33 * s), (0.38, 0.1, 0.33 * s)], [0.12, 0.1, 0.075], colour, SHINY, n=11, bend=True)
        q.ball(0.47, 0.07, 0.34 * s, (0.17, 0.065, 0.09), face, SHINY, n=15, rows=9)
        g = V(0.05, 2.2, 0.12) if hang and s > 0 else V(0.42, 0.75 + 0.12 * sin(5 * t + s), 0.3 * s)
        m = V(0.05, 1.5, 0.42) if hang and s > 0 else V(0.15, 0.55, 0.5 * s)
        q.path([(0, 0.85, 0.24 * s), tuple(m), tuple(g)], [0.09, 0.07, 0.065], colour, SHINY, n=11, bend=True)
        q.ball(*g, 0.085, face, SHINY, n=15, rows=11)
    q.path([(-0.25, 0.3, 0), (-0.6, 0.2, 0), (-0.8, 0.6, 0.1 * sin(2 * t)), (-0.6, 0.95, 0.1 * sin(2 * t)), (-0.5, 0.75, 0.1 * sin(2 * t))], [0.05, 0.045, 0.04, 0.036, 0.03], colour, SHINY, bend=True)
    h = q.sub(0.05, 1.3, 0)
    h.ball(0, 0, 0, (0.36, 0.36, 0.38), colour, SHINY, n=29, rows=21)
    for s in (-1, 1):
        h.ball(0.24, 0.07, 0.12 * s, (0.14, 0.17, 0.15), face, SHINY)
        h.ball(0, 0.02, 0.38 * s, (0.07, 0.14, 0.12), colour, SHINY, n=15, rows=11)
        h.ball(0.04, 0.02, 0.39 * s, (0.05, 0.09, 0.08), face, SHINY, n=13, rows=9)
    h.ball(0.28, -0.13, 0, (0.16, 0.14, 0.22), face, SHINY)
    _smile(h, 0.43, -0.17, 0.14)
    _look(h, 0.35, 0.09, 0.11, 0.055, INK, shade(colour, -0.3))
    for i in range(5):
        h.path([(-0.05, 0.33, 0.05 * (i - 2)), (0.02 + 0.03 * (i % 2), 0.48, 0.07 * (i - 2))], [0.04, 0.006], colour, CLOTH, n=7)
    if not hang:
        k.solid(0.1, 0, 1.1, 0.9, 1.6, name="monkey")


@prop("beasts", s=1.6)
def hedgehog(k, apple=True, t=0.0):
    k.ball(0, 0.25, 0, (0.36, 0.25, 0.27), "#6a4a3a", CLOTH, n=25, rows=17)
    n = 150
    for i in range(n):
        h = 1 - 1.25 * (i + 0.5) / n
        w = np.sqrt(max(0, 1 - h * h))
        d = V(w * cos(2.4 * i), h, w * sin(2.4 * i))
        if d[0] > 0.72:
            continue
        b = V(0, 0.25, 0) + d * V(0.35, 0.24, 0.26)
        k.path([b, b + 0.17 * (d + V(-0.35, 0.1, 0))], [0.02, 0.002], ("#4a3428", "#8a6a52", "#5f4434")[i % 3], CLOTH, n=5)
    k.turn(0.24, 0.2, 0, [0.17, 0.15, 0.08, 0.035, 0.001], [0, 0.08, 0.19, 0.26, 0.27], "#e2bd94", SHINY, align(V(1, -0.12, 0)), 21, round=True)
    k.ball(0.51, 0.17, 0, 0.035, INK, SHINY, n=13, rows=9)
    _look(k, 0.38, 0.25, 0.075, 0.032, INK)
    for s in (-1, 1):
        k.ball(0.25, 0.36, 0.12 * s, (0.03, 0.05, 0.045), "#c99a72", SHINY, n=11, rows=8)
        for x in (-0.17, 0.17):
            k.ball(x + 0.03 * sin(9 * t + x * 9 + s), 0.035, 0.15 * s, (0.07, 0.035, 0.05), "#c99a72", SHINY, n=11, rows=7)
    if apple:
        k.ball(-0.05, 0.6, 0.02, (0.11, 0.1, 0.11), RED, SHINY)
        k.path([(-0.05, 0.68, 0.02), (-0.03, 0.75, 0.02)], 0.01, DARKWOOD)
        k.leaves(0.0, 0.73, 0.02, 0.02, GREEN, 2, 0.1)


@prop("beasts", s=1.5, t=0.3)
def frog(k, colour="#6fb84a", t=0.0, crown=False, pad=True):
    """Sits on a lily leaf."""
    if pad:
        a = np.linspace(0.25, 2 * pi - 0.25, 41)
        k.sheet(np.stack([np.stack((r * np.cos(a), 0 * a + h, r * np.sin(a)), 1) for r, h in ((0.02, 0.03), (0.4, 0.03), (0.52, 0.055))]), "#3f9a5a")
        for i in range(9):
            b = 0.4 + 0.68 * i
            k.path([(0, 0.035, 0), (0.47 * cos(b), 0.045, 0.47 * sin(b))], 0.006, "#8fd07a", n=4)
    y = 0.04 if pad else 0
    p = 1 + 0.12 * max(0, sin(5 * t))
    k.ball(0, 0.22 + y, 0, (0.27, 0.2, 0.24), colour, SHINY, n=27, rows=19)
    k.ball(0.14, 0.17 + y, 0, (0.17 * p, 0.15 * p, 0.18 * p), "#e8f0b8", SHINY)
    k.ball(0.12, 0.38 + y, 0, (0.21, 0.13, 0.22), colour, SHINY, n=27, rows=17)
    k.path([(0.17, 0.4 + y, -0.21), (0.3, 0.355 + y, -0.12), (0.335, 0.35 + y, 0), (0.3, 0.355 + y, 0.12), (0.17, 0.4 + y, 0.21)], 0.011, "#2f6a2a", n=6, bend=True)
    for s in (-1, 1):
        k.ball(0.14, 0.5 + y, 0.13 * s, 0.085, colour, SHINY)
        k.ball(0.195, 0.52 + y, 0.14 * s, (0.045, 0.065, 0.06), "#ffe27a", SHINY, n=15, rows=11)
        k.ball(0.232, 0.52 + y, 0.145 * s, (0.018, 0.028, 0.045), INK, SHINY, n=11, rows=8)
        k.path([(-0.1, 0.16 + y, 0.17 * s), (0.12, 0.2 + y, 0.32 * s), (-0.15, 0.04 + y, 0.3 * s)], [0.1, 0.08, 0.05], colour, SHINY, n=11, bend=True)
        k.path([(0.16, 0.2 + y, 0.17 * s), (0.25, 0.1 + y, 0.23 * s), (0.27, 0.02 + y, 0.2 * s)], [0.05, 0.04, 0.035], colour, SHINY, n=9, bend=True)
        for j in (-1, 0, 1):
            k.path([(0.27, 0.02 + y, 0.2 * s), (0.37, 0.015 + y, 0.2 * s + 0.06 * j)], [0.022, 0.026], colour, SHINY, n=7)
            k.path([(-0.12, 0.03 + y, 0.3 * s), (0.02, 0.02 + y, 0.33 * s + 0.06 * j)], [0.022, 0.026], colour, SHINY, n=7)
    for i in range(7):
        k.ball(-0.12 + 0.03 * i * cos(i), 0.4 + y - 0.03 * (i % 3), 0.12 * sin(2 * i), (0.035, 0.012, 0.035), shade(colour, -0.25), SHINY, n=9, rows=5)
    if crown:
        for i in range(7):
            b = i * 2 * pi / 7
            k.path([(0.09 + 0.08 * cos(b), 0.5 + y, 0.08 * sin(b)), (0.09 + 0.09 * cos(b), 0.64 + y, 0.09 * sin(b))], [0.035, 0.004], GOLD, SHINY, n=5)


@prop("beasts", t=0.0)
def penguin(k, t=0.0, scarf=RED):
    """1.5 high; waddles with t."""
    k = k.sub(0, 0, 0, R=tilt(0.08 * sin(5 * t)))
    dark = "#262a3a"
    k.ball(0, 0.68, 0, (0.36, 0.6, 0.38), dark, SHINY, n=31, rows=23)
    k.ball(0.12, 0.62, 0, (0.28, 0.5, 0.3), WHITE, SHINY, n=27, rows=19)
    k.ball(0.02, 1.27, 0, (0.27, 0.26, 0.28), dark, SHINY, n=27, rows=19)
    for s in (-1, 1):
        k.ball(0.13, 1.24, 0.1 * s, (0.155, 0.17, 0.13), WHITE, SHINY)
        k.path([(0, 0.98, 0.3 * s), (0.02, 0.7, (0.5 + 0.06 * sin(5 * t)) * s), (0.0, 0.42, (0.52 + 0.1 * sin(5 * t)) * s)], [0.09, 0.1, 0.02], dark, SHINY, n=13, bend=True)
        k.ball(0.17, 0.05, 0.16 * s, (0.22, 0.055, 0.13), ORANGE, SHINY)
        for j in (-1, 0, 1):
            k.ball(0.36, 0.04, 0.16 * s + 0.07 * j, (0.06, 0.035, 0.035), ORANGE, SHINY, n=9, rows=6)
    k.turn(0.25, 1.2, 0, [0.08, 0.06, 0.02, 0.001], [0, 0.06, 0.16, 0.18], ORANGE, SHINY, align(V(1, -0.1, 0)), 15, round=True)
    _look(k, 0.24, 1.32, 0.09, 0.045)
    if scarf:
        k.path([(0.02 + 0.27 * cos(a), 1.03 + 0.02 * sin(3 * a), 0.28 * sin(a)) for a in np.linspace(0, 2 * pi, 25)], 0.065, scarf, CLOTH, n=11)
        k.soft(0.27, 0.86, 0.16, 0.07, 0.34, 0.13, scarf, CLOTH, tilt(0.1), 0.5)
        for i in range(3):
            k.box(0.31, 0.78 + 0.07 * i, 0.165, 0.012, 0.025, 0.125, WHITE, CLOTH, tilt(0.1))
    k.solid(0, 0, 0.8, 0.9, 1.5, name="penguin")


@prop("beasts", s=1.4)
def duck(k, colour="#f7f4ea", t=0.0, swim=False):
    """swim=True drops it to the water line."""
    k = k.sub(0, -0.17 if swim else 0.0, 0)
    k.ball(0, 0.36, 0, (0.4, 0.24, 0.26), colour, SHINY, n=29, rows=19)
    k.path([(-0.3, 0.42, 0), (-0.45, 0.55, 0), (-0.5, 0.68, 0)], [0.15, 0.09, 0.015], colour, SHINY, n=13, bend=True)
    k.path([(0.25, 0.45, 0), (0.36, 0.65, 0), (0.36, 0.82, 0)], [0.15, 0.1, 0.1], "#2f8f6a" if colour != "#ffd23a" else colour, SHINY, n=15, bend=True)
    k.path([(0.34 + 0.11 * cos(a), 0.64, 0.105 * sin(a)) for a in np.linspace(0, 2 * pi, 17)], 0.018, WHITE, SHINY, n=7)
    k.ball(0.4, 0.9, 0, (0.17, 0.155, 0.15), "#2f8f6a" if colour != "#ffd23a" else colour, SHINY)
    k.soft(0.6, 0.86, 0, 0.2, 0.05, 0.14, ORANGE, SHINY, roll(0.08), 0.7)
    k.soft(0.58, 0.825, 0, 0.16, 0.035, 0.12, shade(ORANGE, -0.15), SHINY, roll(-0.05), 0.7)
    _look(k, 0.5, 0.95, 0.075, 0.03)
    for s in (-1, 1):
        for j in range(3):
            k.ball(-0.06 - 0.09 * j, 0.42 - 0.035 * j, (0.235 + 0.01 * j) * s, (0.24, 0.11, 0.045), shade(colour, -0.05 * (j + 1)), SHINY, roll(-0.2), 17, 11)
        k.rod((0.03, 0.2, 0.1 * s), (0.05, 0.04, 0.11 * s), 0.02, ORANGE)
        for j in (-1, 0, 1):
            k.path([(0.05, 0.03, 0.11 * s), (0.18, 0.02, 0.11 * s + 0.06 * j)], [0.025, 0.02], ORANGE, SHINY, n=7)


@prop("beasts", t=0.2)
def snake(k, colour="#6fae45", t=0.0, length=3.0):
    """Crawls along X with its head up."""
    n = 46
    u = np.linspace(0, 1, n)
    x = -length * 0.62 + length * u
    z = 0.28 * np.sin(9 * u - 4 * t) * (1 - 0.7 * u**3)
    y = 0.1 + 0.62 * np.clip((u - 0.78) / 0.2, 0, 1) ** 1.6
    x = x - 0.32 * np.clip((u - 0.86) / 0.14, 0, 1)
    r = 0.105 * np.clip(u / 0.35, 0.05, 1)
    p = np.stack((x, y, z), 1)
    k.path(p, r, colour, SHINY, n=13)
    for i in range(3, n - 1, 2):
        k.ball(p[i, 0], p[i, 1] + 0.6 * r[i], p[i, 2], (0.06, 0.55 * r[i], 0.75 * r[i]), (GOLD, RED)[i // 2 % 2], SHINY, n=10, rows=7)
    h = k.sub(*(p[-1] + V(0.06, 0.05, 0)))
    h.ball(0.04, 0, 0, (0.2, 0.12, 0.15), colour, SHINY)
    _look(h, 0.12, 0.09, 0.075, 0.045, INK)
    q = 0.12 * max(0, sin(7 * t + 1.2))
    h.path([(0.2, -0.03, 0), (0.24 + q, -0.03, 0)], 0.01, RED, n=5)
    for s in (-1, 1):
        h.path([(0.24 + q, -0.03, 0), (0.3 + q, -0.02, 0.035 * s)], 0.007, RED, n=5)


@prop("beasts", t=0.0)
def crocodile(k, colour="#5f8f4a", t=0.0, mouth=0.5):
    """4 long, lies on its belly; mouth 0..1."""
    v = np.linspace(0, 1, 9)
    k.path([(-0.5 - 1.7 * u, 0.32 - 0.12 * u, 0.35 * u * sin(2 * t + 2.5 * u)) for u in v], 0.33 * (1 - v) ** 0.8 + 0.02, colour, SHINY, n=15, bend=True)
    k.ball(0, 0.36, 0, (0.85, 0.32, 0.42), colour, SHINY, n=31, rows=19)
    k.ball(0.05, 0.25, 0, (0.8, 0.23, 0.37), "#dfe0a8", SHINY)
    for i in range(15):
        x = 0.7 - 0.19 * i
        h = 0.66 - 0.03 * abs(i - 4) if x > -0.6 else 0.6 - 0.22 * (-0.6 - x)
        z = 0.35 * max(0, (-x - 0.5) / 1.7) * sin(2 * t + 2.5 * max(0, (-x - 0.5) / 1.7))
        for s in (-1, 1):
            k.path([(x + 0.05, h - 0.07, z + 0.1 * s), (x - 0.04, h + 0.05, z + 0.11 * s)], [0.06, 0.006], shade(colour, -0.25), SHINY, n=6)
    for s in (-1, 1):
        for x in (-0.5, 0.5):
            k.path([(x, 0.32, 0.32 * s), (x + 0.05, 0.22, 0.58 * s), (x + 0.18, 0.06, 0.6 * s)], [0.12, 0.1, 0.07], colour, SHINY, n=11, bend=True)
            for j in (-1, 0, 1):
                k.path([(x + 0.18, 0.05, 0.6 * s), (x + 0.34, 0.03, 0.6 * s + 0.07 * j)], [0.04, 0.012], colour, SHINY, n=7)
    h = k.sub(0.85, 0.45, 0)
    h.ball(-0.02, 0.02, 0, (0.3, 0.22, 0.3), colour, SHINY)
    for up_, a in ((1, 0.42 * mouth), (0, -0.12 * mouth)):
        q = h.sub(0.05, 0.02 if up_ else -0.08, 0, R=roll(a))
        q.soft(0.5, 0.04 if up_ else -0.02, 0, 1.15, 0.16 if up_ else 0.11, 0.42, colour if up_ else shade(colour, -0.12), SHINY, e=0.55, n=29, rows=13)
        q.soft(0.5, -0.04 if up_ else 0.03, 0, 1.0, 0.05, 0.34, "#e0707a", SHINY, e=0.5)
        for i in range(7):
            for s in (-1, 1):
                x = 0.2 + 0.125 * i
                q.path([(x, -0.04 if up_ else 0.03, 0.17 * s), (x, -0.14 if up_ else 0.12, 0.17 * s)], [0.032, 0.003], WHITE, SHINY, n=6)
        if up_:
            for s in (-1, 1):
                q.ball(0.98, 0.13, 0.08 * s, (0.05, 0.035, 0.045), shade(colour, -0.2), SHINY, n=11, rows=8)
                q.ball(0.03, 0.2, 0.15 * s, 0.1, colour, SHINY)
            _look(q, 0.07, 0.24, 0.15, 0.065, INK, shade(colour, -0.35))
    k.solid(-0.1, 0, 4.0, 1.4, 0.8, name="crocodile")


@prop("beasts", t=0.0)
def shark(k, colour="#7f93ab", t=0.0, fin_only=False):
    """Swims; the place is its middle. fin_only=True shows the fin over the water."""
    if fin_only:
        for f, c in ((1.0, colour), (0.5, shade(colour, 0.2))):
            k.path([(-0.1, -0.1, 0), (-0.15, 0.35 * f, 0), (-0.35, 0.75 * f, 0)], [0.32 * f, 0.18 * f, 0.01], c, SHINY, n=4)
        for s in (-1, 1):
            k.path([(0.4, 0.02, 0.05 * s), (-0.5, 0.02, 0.4 * s), (-1.4, 0.02, 0.8 * s)], [0.03, 0.045, 0.005], WHITE, CLOTH, n=7, bend=True)
        return
    w = lambda u: 0.22 * np.clip(-u, 0, 2) * np.sin(4 * t + 1.5 * u)
    x = np.linspace(-1.7, 1.3, 17)
    r = 0.5 * np.sin(np.linspace(0.12, pi - 0.25, 17)) ** 0.8
    a = np.linspace(0, 2 * pi, 33)
    rows = np.stack([np.stack((0 * a + q, 1.05 * p * np.cos(a), 0.85 * p * np.sin(a) + w(q)), 1) for q, p in zip(np.r_[-1.75, x, 1.42], np.r_[0.005, r, 0.005])])
    k.sheet(rows[::-1], colour, SHINY)
    k.ball(0.15, -0.14, 0, (1.05, 0.38, 0.36), WHITE, SHINY)
    for s in (-1, 1):
        k.sheet([[(0.5, -0.12, 0.35 * s), (0.05, -0.15, 0.36 * s)], [(0.0, -0.4, 0.95 * s), (-0.25, -0.38, 0.8 * s)]], shade(colour, -0.12))
        for i in range(3):
            k.path([(0.62 - 0.1 * i, 0.14, 0.385 * s), (0.58 - 0.1 * i, -0.08, 0.4 * s)], 0.012, shade(colour, -0.4), n=5)
    z = float(w(-1.7))
    for y in (0.75, -0.55):
        k.sheet([[(-1.6, 0.08, z), (-1.7, -0.08, z)], [(-2.0, 0.55 * y, z * 1.2), (-1.95, 0.3 * y, z * 1.2)], [(-2.3, y, z * 1.4), (-2.2, 0.9 * y, z * 1.4)]], shade(colour, -0.1))
    k.path([(0.05, 0.4, 0), (-0.1, 0.75, 0), (-0.35, 1.05, 0)], [0.28, 0.16, 0.01], shade(colour, -0.08), SHINY, n=4)
    k.path([(0.72, -0.18, -0.33), (1.05, -0.26, -0.2), (1.18, -0.25, 0), (1.05, -0.26, 0.2), (0.72, -0.18, 0.33)], 0.05, "#7a2a3a", SHINY, n=9, bend=True)
    for i in range(11):
        b = -1.25 + 0.25 * i
        k.path([(0.72 + 0.47 * cos(b), -0.2, 0.31 * sin(b)), (0.73 + 0.47 * cos(b), -0.3, 0.31 * sin(b))], [0.035, 0.003], WHITE, SHINY, n=5)
    _look(k, 0.9, 0.14, 0.27, 0.075, INK, shade(colour, -0.4))


@prop("beasts", t=0.3)
def whale(k, colour="#4f7fb8", t=0.0, spout=True):
    """7 long; the place is the water line under its middle."""
    a = np.linspace(0, 2 * pi, 41)
    x = np.linspace(-1, 1, 25)
    rows = []
    for q in x:
        r = 1.35 * np.sqrt(max(0.0004, 1 - q * q)) if q > 0 else 1.35 * (0.12 + 0.88 * (1 + q) ** 1.1) * (q > -0.999) + 0.002
        lift = 1.5 * max(0, -q) ** 2.2
        rows.append(np.stack((0 * a + 2.5 * q - 0.5, 0.55 + lift + 0.95 * r * np.cos(a), r * np.sin(a)), 1))
    k.sheet(np.stack(rows)[::-1], colour, SHINY)
    k.ball(0.35, 0.2, 0, (1.75, 1.0, 1.23), "#dfeaf2", SHINY, n=35, rows=21)
    for i in range(9):
        b = -1.05 + 0.26 * i
        k.path([(1.75 - 0.35 * abs(b), 0.2 - 0.75 * cos(b) * 0.6, 1.1 * sin(b)), (0.6, 0.2 - 1.0 * cos(b), 1.24 * sin(b)), (-0.6, 0.24 - 0.83 * cos(b), 1.0 * sin(b))], 0.02, "#a9bccb", n=5, bend=True)
    for s in (-1, 1):
        k.path([(-2.9, 2.0, 0), (-3.3, 2.45 + 0.1 * sin(2 * t), 0.55 * s), (-3.75, 2.6 + 0.2 * sin(2 * t), 1.15 * s)], [0.22, 0.24, 0.02], colour, SHINY, n=13, bend=True)
        k.path([(0.4, 0.1, 1.15 * s), (0.0, -0.15, 1.75 * s), (-0.5, -0.1 + 0.15 * sin(2 * t), 2.2 * s)], [0.25, 0.22, 0.03], colour, SHINY, n=13, bend=True)
        k.path([(1.8, 0.62, 0.72 * s), (1.35, 0.5, 1.08 * s), (1.05, 0.62, 1.24 * s)], 0.03, INK, n=6, bend=True)
        k.ball(1.18, 0.9, 1.13 * s, (0.11, 0.14, 0.07), WHITE, SHINY, rot(-0.4 * s), 15, 11)
        k.ball(1.22, 0.9, 1.19 * s, (0.06, 0.09, 0.04), INK, SHINY, rot(-0.4 * s), 13, 9)
    if spout:
        for i in range(9):
            b = i * 2 * pi / 9
            g = 1 + 0.12 * sin(7 * t + i)
            k.path([(0.5, 1.75, 0), (0.5 + 0.2 * cos(b), 2.8 * g, 0.2 * sin(b)), (0.5 + 0.75 * cos(b), 3.1 * g, 0.75 * sin(b)), (0.5 + 1.0 * cos(b), 2.45, 1.0 * sin(b))], [0.07, 0.08, 0.07, 0.01], "#a9e4f2", SHINY, n=8, bend=True)
    k.solid(-0.6, 0, 6.2, 2.9, 2.4, name="whale")


@prop("beasts", t=0.3)
def octopus(k, colour="#d86a9a", t=0.0):
    k.ball(0, 1.0, 0, (0.55, 0.65, 0.55), colour, SHINY, n=33, rows=23)
    k.ball(0, 0.55, 0, (0.45, 0.3, 0.45), colour, SHINY)
    for i in range(8):
        a = i * pi / 4 + 0.39
        d = V(cos(a), 0, sin(a))
        e = V(-sin(a), 0, cos(a))
        p = [V(0, 0.5, 0) + 0.3 * d, V(0, 0.2, 0) + 0.75 * d + 0.1 * sin(3 * t + i) * e, V(0, 0.1, 0) + 1.15 * d - 0.15 * sin(3 * t + i) * e, V(0, 0.32 + 0.1 * sin(2 * t + i), 0) + 1.45 * d + 0.12 * sin(3 * t + i) * e, V(0, 0.5, 0) + 1.3 * d + 0.2 * e]
        k.path(p, [0.2, 0.15, 0.11, 0.075, 0.03], colour, SHINY, n=13, bend=True)
        for j in range(3):
            q = p[1] + (p[2] - p[1]) * j / 2.5
            k.ball(*(q + 0.09 * e + V(0, -0.05, 0)), 0.04, shade(colour, 0.5), SHINY, n=9, rows=6)
    _look(k, 0.42, 1.02, 0.2, 0.15, INK, shade(colour, -0.3))
    _smile(k, 0.5, 0.72, 0.13)
    for i in range(8):
        k.ball(-0.15 * cos(i) + 0.05, 1.5 - 0.05 * (i % 4), 0.35 * sin(2.4 * i) * 0.8, (0.08, 0.03, 0.07), shade(colour, 0.25), SHINY, n=10, rows=6)
    k.solid(0, 0, 2.2, 2.2, 1.6, name="octopus")


@prop("beasts", s=1.4, t=0.2)
def crab(k, colour="#e0523a", t=0.0):
    """Looks to +X; it walks sideways, along Z."""
    k.ball(0, 0.3, 0, (0.3, 0.19, 0.42), colour, SHINY, n=27, rows=17)
    k.ball(0.05, 0.24, 0, (0.27, 0.13, 0.36), shade(colour, 0.5), SHINY)
    for s in (-1, 1):
        for i in range(4):
            x = -0.2 + 0.13 * i
            y = 0.03 + 0.06 * max(0, sin(9 * t + 1.6 * i + s))
            k.path([(x, 0.28, 0.33 * s), (1.3 * x, 0.42, 0.58 * s), (1.6 * x, y, 0.75 * s)], [0.045, 0.036, 0.008], colour, SHINY, n=8)
        k.path([(0.2, 0.32, 0.3 * s), (0.42, 0.38, 0.5 * s), (0.55, 0.62, 0.42 * s)], [0.055, 0.055, 0.06], colour, SHINY, n=9)
        q = k.sub(0.57, 0.68, 0.4 * s, R=tilt(-0.3 * s))
        w = 0.05 + 0.03 * sin(5 * t + s)
        q.path([(0, 0, 0), (0.02, 0.15, -0.09 - w), (0.02, 0.32, -0.02 - w)], [0.08, 0.075, 0.008], colour, SHINY, n=11, bend=True)
        q.path([(0, 0, 0), (0.02, 0.13, 0.07 + w), (0.02, 0.26, 0.02 + w)], [0.07, 0.055, 0.008], shade(colour, -0.1), SHINY, n=11, bend=True)
        k.rod((0.22, 0.42, 0.11 * s), (0.27, 0.6, 0.13 * s), 0.025, colour, SHINY)
    _look(k, 0.27, 0.66, 0.13, 0.075)
    _smile(k, 0.33, 0.27, 0.11)


@prop("beasts", s=1.3, t=0.1)
def butterfly(k, colour="#f0912a", t=0.0):
    """Floats at the place; flaps with t."""
    f = 0.25 + 0.95 * abs(sin(7 * t))
    a = np.linspace(0, 2 * pi, 33)
    for s in (-1, 1):
        q = k.sub(0, 0, 0, R=tilt(-s * f))
        for cx, cz, rx, rz, tw, c in ((0.17, 0.3, 0.2, 0.3, 0.35, colour), (-0.15, 0.22, 0.15, 0.2, -0.3, shade(colour, 0.25))):
            for g, y, col in ((1.0, 0, INK), (0.84, 0.006, c), (0.4, 0.012, "#fff3b0")):
                x = cx + g * (rx * np.cos(a) * cos(tw) - rz * np.sin(a) * sin(tw))
                z = cz + g * (rx * np.cos(a) * sin(tw) + rz * np.sin(a) * cos(tw))
                for up_ in (1, -1):
                    q.sheet(np.stack([np.stack((cx + (x - cx) * v, 0 * a + y * up_, s * (cz + (z - cz) * v)), 1) for v in (0.02, 0.5, 1)]), col)
        k.path([(0.17, 0.03, 0.02 * s), (0.3, 0.15, 0.08 * s), (0.36, 0.2, 0.13 * s)], 0.007, INK, n=5, bend=True)
        k.ball(0.36, 0.2, 0.13 * s, 0.018, INK, n=8, rows=6)
    k.ball(0, 0, 0, (0.19, 0.04, 0.04), INK, SHINY, n=15, rows=10)
    k.ball(0.19, 0.02, 0, 0.055, INK, SHINY, n=13, rows=9)


@prop("beasts", s=1.5, t=0.05)
def bee(k, t=0.0):
    """Hovers at the place."""
    y = 0.03 * sin(9 * t)
    k.ball(0, y, 0, (0.26, 0.17, 0.17), "#ffc62e", SHINY, n=27, rows=17)
    for x in (-0.13, 0.0, 0.12):
        w = 0.176 * np.sqrt(1 - (x / 0.26) ** 2)
        k.path([(x, y + w * cos(a), w * sin(a)) for a in np.linspace(0, 2 * pi, 25)], 0.022, INK, CLOTH, n=7)
    k.ball(0.27, y + 0.03, 0, 0.13, "#ffd257", SHINY)
    _look(k, 0.34, y + 0.06, 0.055, 0.04)
    _smile(k, 0.385, y - 0.03, 0.05, 0.02, 0.008)
    k.path([(-0.25, y, 0), (-0.36, y - 0.02, 0)], [0.03, 0.002], INK, n=7)
    for s in (-1, 1):
        f = 0.9 + 0.5 * sin(60 * t)
        k.ball(-0.02, y + 0.2 + 0.08 * f, 0.17 * s, (0.1, 0.012, 0.19), "#dff0fa", GLASS, tilt(-s * 0.8 * f), 17, 9)
        k.path([(0.3, y + 0.14, 0.04 * s), (0.38, y + 0.25, 0.07 * s)], 0.008, INK, n=5)
        k.ball(0.385, y + 0.26, 0.07 * s, 0.02, INK, n=8, rows=6)
        for x in (-0.08, 0.02, 0.12):
            k.path([(x, y - 0.14, 0.08 * s), (x + 0.02, y - 0.23, 0.1 * s)], 0.01, INK, n=5)


@prop("beasts", t=0.0)
def owl(k, colour="#9a6f4a", t=0.0, branch=True):
    """Sits on a branch; 1.2 high."""
    y = 0.12 if branch else 0
    if branch:
        k.path([(0, 0, -1.0), (0.03, 0.05, 0), (0, 0.0, 0.95)], [0.09, 0.1, 0.05], DARKWOOD, bend=True)
        k.leaves(0, 0.08, 0.95, 0.12, GREEN, 7, 0.25)
    k.ball(0, 0.45 + y, 0, (0.32, 0.43, 0.36), colour, SHINY, n=27, rows=19)
    k.ball(0.12, 0.42 + y, 0, (0.24, 0.35, 0.28), shade(colour, 0.45), SHINY)
    for i in range(12):
        k.ball(0.33 - 0.05 * abs(i % 4 - 1.5), 0.3 + 0.12 * (i // 4) + y, -0.15 + 0.1 * (i % 4), (0.02, 0.035, 0.03), colour, CLOTH, n=8, rows=6)
    h = k.sub(0, 0.95 + y, 0, 0.5 * sin(0.9 * t))
    h.ball(0, 0, 0, (0.3, 0.27, 0.34), colour, SHINY, n=27, rows=19)
    for s in (-1, 1):
        h.can(0.22, 0.03, 0.145 * s, 0.16, 0.06, shade(colour, 0.6), SHINY, R=align(V(1, 0, 0.12 * s)), n=23)
        h.ball(0.285, 0.03, 0.15 * s, (0.03, 0.115, 0.115), "#ffc62e", SHINY)
        h.ball(0.31, 0.03, 0.15 * s, (0.02, 0.06 * (0.1 if t % 2.9 > 2.78 else 1), 0.06), INK, SHINY, n=13, rows=9)
        h.ball(0.33, 0.06, 0.17 * s, 0.018, WHITE, GLOW, n=7, rows=5)
        h.path([(0.05, 0.2, 0.2 * s), (0.02, 0.38, 0.3 * s)], [0.08, 0.006], shade(colour, -0.2), CLOTH, n=8)
        for j in range(3):
            k.ball(-0.04 - 0.06 * j, 0.45 - 0.09 * j + y, 0.32 * s, (0.17, 0.3 - 0.04 * j, 0.07), shade(colour, -0.1 * (j + 1)), SHINY, n=17, rows=11)
        for j in (-1, 0, 1):
            k.path([(0.12, 0.05 + y, 0.12 * s + 0.04 * j), (0.2, 0.02 + y, 0.12 * s + 0.045 * j), (0.19, -0.05 + y, 0.12 * s + 0.045 * j)], 0.02, ORANGE, SHINY, n=7, bend=True)
    h.turn(0.27, -0.03, 0, [0.05, 0.035, 0.001], [0, 0.08, 0.14], ORANGE, SHINY, align(V(0.5, -1, 0)), 11)


@prop("beasts", t=0.0)
def parrot(k, colour=RED, t=0.0, perch=True):
    """On a stand 2.6 high; with perch=False the place is under its feet (a shoulder)."""
    y = 0
    if perch:
        y = 2.0
        k.turn(0, 0, 0, [0.001, 0.35, 0.37, 0.1, 0.04], [0, 0, 0.05, 0.1, 0.25], GOLD, SHINY, n=25)
        k.rod((0, 0.2, 0), (0, 1.95, 0), 0.035, GOLD, SHINY)
        k.rod((0, 1.96, -0.45), (0, 1.96, 0.45), 0.04, WOOD)
        for s in (-1, 1):
            k.turn(0, 1.98, 0.42 * s, [0.001, 0.07, 0.09, 0.08], [0, 0, 0.09, 0.09], STEEL, SHINY, n=15)
        k.solid(0, 0, 0.8, 0.9, 2.7, name="parrot stand")
    b = k.sub(0, y, 0, R=roll(0.05 * sin(3 * t)))
    b.ball(0, 0.27, 0, (0.16, 0.26, 0.16), colour, SHINY, roll(0.25), 23, 17)
    b.ball(0.09, 0.58, 0, (0.15, 0.15, 0.14), colour, SHINY)
    b.turn(0.2, 0.62, 0, [0.075, 0.065, 0.03, 0.001], [0, 0.06, 0.13, 0.17], "#2b2937", SHINY, align(V(0.75, -0.65, 0)), 15, round=True)
    for s in (-1, 1):
        b.ball(0.15, 0.6, 0.095 * s, (0.07, 0.075, 0.045), WHITE, SHINY, n=15, rows=11)
        b.ball(0.175, 0.62, 0.135 * s, 0.022, INK, SHINY, n=9, rows=7)
        for j, c in enumerate((GOLD, GREEN, BLUE)):
            b.ball(-0.06 - 0.05 * j, 0.3 - 0.09 * j, 0.15 * s, (0.09, 0.2 - 0.02 * j, 0.035), c, SHINY, roll(0.35), 15, 11)
        for j in (-1, 1):
            b.path([(0.02, 0.05, 0.07 * s), (0.06, 0.0, 0.07 * s + 0.02 * j), (0.05, -0.05, 0.07 * s + 0.02 * j)], 0.014, GREY, SHINY, n=6)
    for j, c in enumerate((BLUE, RED, GOLD, BLUE)):
        b.path([(-0.08, 0.1, 0.03 * (j - 1.5)), (-0.22, -0.2, 0.035 * (j - 1.5)), (-0.3, -0.5 + 0.05 * (j % 2), 0.04 * (j - 1.5))], [0.035, 0.03, 0.012], c, CLOTH, n=8, bend=True)
    for j in range(3):
        b.path([(0.04 - 0.03 * j, 0.7, 0), (-0.05 - 0.05 * j, 0.82 - 0.03 * j, 0)], [0.03, 0.005], colour, CLOTH, n=7)


@prop("beasts", s=1.8, t=0.0)
def mouse(k, colour="#a9a5b5", t=0.0, cheese=True):
    k.ball(0, 0.15, 0, (0.22, 0.15, 0.14), colour, SHINY, n=25, rows=17)
    k.ball(0.2, 0.22, 0, (0.14, 0.115, 0.115), colour, SHINY)
    k.turn(0.28, 0.2, 0, [0.075, 0.05, 0.02, 0.001], [0, 0.05, 0.1, 0.105], colour, SHINY, align(V(1, -0.1, 0)), 15, round=True)
    k.ball(0.385, 0.19, 0, 0.022, "#f08a9a", SHINY, n=11, rows=8)
    _look(k, 0.27, 0.26, 0.055, 0.03)
    for s in (-1, 1):
        k.ball(0.14, 0.35, 0.1 * s, (0.03, 0.095, 0.09), colour, SHINY, n=17, rows=11)
        k.ball(0.16, 0.35, 0.1 * s, (0.02, 0.065, 0.062), PINK, SHINY, n=15, rows=9)
        for x in (-0.1, 0.12):
            k.ball(x, 0.02, 0.08 * s, (0.05, 0.022, 0.03), PINK, SHINY, n=10, rows=7)
        for i in range(3):
            k.path([(0.35, 0.19 + 0.01 * i, 0.025 * s), (0.34, 0.17 + 0.03 * i, 0.14 * s)], [0.003, 0.001], INK, n=4)
    k.path([(-0.2, 0.12, 0), (-0.4, 0.05, 0.05), (-0.55, 0.12, 0.1 * sin(3 * t)), (-0.7, 0.05, 0.0)], [0.02, 0.016, 0.012, 0.004], PINK, SHINY, n=7, bend=True)
    if cheese:
        e = np.array([(-0.13, 0), (0.15, -0.11), (0.15, 0.11), (-0.13, 0)])
        q = k.sub(0.62, 0, 0.0, pi)
        c = e[:-1].mean(0)
        q.sheet(np.stack([np.c_[c[0] + (e[:, 0] - c[0]) * f, 0 * e[:, 0] + h, c[1] + (e[:, 1] - c[1]) * f] for f, h in ((0.01, 0.0), (1, 0), (1, 0.16), (0.01, 0.16))])[::-1], "#f7cf4e", SHINY)
        for x, h, z in ((0.05, 0.16, 0.0), (0.1, 0.16, 0.05), (0.152, 0.08, 0.03), (0.152, 0.05, -0.05), (0.03, 0.08, 0.065)):
            q.ball(x, h, z, 0.022, "#d9a52e", n=9, rows=6)


@prop("beasts", t=0.0)
def deer(k, colour="#b5743e", t=0.0, walk=False, antlers=True, nose=INK):
    """2.9 high with its antlers; nose=RED for the winter holidays."""
    _four(k, -0.55, 0.5, 0.19, 1.15, 0.075, colour, "#3a2a26", t, walk)
    k.ball(0, 1.35, 0, (0.75, 0.34, 0.3), colour, SHINY, n=31, rows=19)
    k.ball(0.02, 1.2, 0, (0.6, 0.22, 0.24), CREAM, SHINY)
    k.path([(0.5, 1.45, 0), (0.75, 1.75, 0), (0.88, 2.0, 0)], [0.24, 0.16, 0.13], colour, SHINY, n=15, bend=True)
    k.ball(-0.75, 1.5, 0, (0.09, 0.14, 0.08), WHITE, CLOTH, roll(0.5))
    for i in range(12):
        k.ball(-0.45 + 0.08 * i, 1.6 - 0.06 * (i % 3) + 0.03 * sin(i), 0.17 * (-1) ** i, (0.035, 0.02, 0.03), CREAM, SHINY, tilt(0.7 * (-1) ** i), 9, 6)
    h = k.sub(0.95, 2.08, 0)
    h.ball(0, 0, 0, (0.23, 0.19, 0.18), colour, SHINY, n=25, rows=17)
    h.path([(0.08, -0.02, 0), (0.28, -0.09, 0), (0.4, -0.12, 0)], [0.14, 0.11, 0.085], shade(colour, 0.25), SHINY, n=15, bend=True)
    h.ball(0.49, -0.09, 0, 0.055 if nose != RED else 0.085, nose, GLOW if nose == RED else SHINY)
    _look(h, 0.13, 0.07, 0.11, 0.055, INK, "#5a3a26")
    for s in (-1, 1):
        h.path([(-0.08, 0.1, 0.13 * s), (-0.12, 0.17, 0.28 * s), (-0.14, 0.15, 0.4 * s)], [0.05, 0.065, 0.006], colour, SHINY, n=11, bend=True)
        if antlers:
            p = [(-0.03, 0.15, 0.08 * s), (-0.15, 0.4, 0.22 * s), (-0.1, 0.7, 0.36 * s), (0.05, 0.95, 0.36 * s)]
            h.path(p, [0.04, 0.036, 0.03, 0.01], "#e2cba0", SHINY, n=9, bend=True)
            for a, b in ((1, (0.1, 0.55, 0.26 * s)), (2, (-0.3, 0.92, 0.5 * s)), (2, (0.12, 0.8, 0.52 * s))):
                h.path([p[a], b], [0.03, 0.006], "#e2cba0", SHINY, n=8)
    k.solid(0.1, 0, 2.0, 0.7, 2.3, name="deer")


@prop("beasts", t=0.3)
def dragon(k, colour="#4f9a5a", t=0.0, fire=False, belly="#f2d98a"):
    """A plump friendly dragon, 3.6 high; fire=True breathes to +X."""
    v = np.linspace(0, 1, 9)
    k.path([(-0.5 - 2.0 * u, 0.75 - 0.6 * u + 0.9 * u**3, 0.5 * sin(2.5 * u + t)) for u in v], 0.55 * (1 - v) ** 0.9 + 0.05, colour, SHINY, n=17, bend=True)
    k.path([(-2.45, 1.0, 0.5 * sin(2.5 + t)), (-2.7, 1.3, 0.5 * sin(2.5 + t)), (-2.85, 1.65, 0.5 * sin(2.5 + t))], [0.05, 0.2, 0.01], RED, SHINY, n=4)
    k.ball(0, 1.2, 0, (0.8, 0.95, 0.75), colour, SHINY, n=35, rows=25)
    k.ball(0.22, 1.1, 0, (0.65, 0.82, 0.58), belly, SHINY, n=31, rows=21)
    for i in range(6):
        k.path([(0.86 - 0.05 * abs(i - 2) ** 1.5, 0.55 + 0.23 * i, 0.4 * u) for u in np.linspace(-1, 1, 7)], 0.014, shade(belly, -0.25), n=5)
    for s in (-1, 1):
        k.path([(0, 0.8, 0.45 * s), (0.25, 0.45, 0.62 * s), (0.2, 0.15, 0.6 * s)], [0.32, 0.26, 0.2], colour, SHINY, n=15, bend=True)
        k.ball(0.35, 0.12, 0.6 * s, (0.34, 0.13, 0.22), colour, SHINY)
        g = V(0.95, 1.4 + 0.12 * sin(3 * t + s), 0.5 * s)
        k.path([(0.35, 1.75, 0.55 * s), (0.6, 1.35, 0.75 * s), tuple(g)], [0.17, 0.13, 0.11], colour, SHINY, n=13, bend=True)
        for j in (-1, 0, 1):
            k.path([(0.62, 0.1, 0.6 * s + 0.12 * j), (0.78, 0.05, 0.6 * s + 0.13 * j)], [0.06, 0.006], CREAM, SHINY, n=7)
            k.path([g + V(0.05, 0.07 * j, 0), g + V(0.2, 0.08 * j, 0)], [0.04, 0.005], CREAM, SHINY, n=7)
        f = 0.25 * sin(3 * t)
        root, tip = V(-0.45, 1.9, 0.4 * s), V(-1.1, 3.0 + f, 2.0 * s)
        ends = [V(-1.6, 2.3 + f, 2.0 * s), V(-1.55, 1.75 + 0.7 * f, 1.5 * s), V(-1.2, 1.4 + 0.4 * f, 0.85 * s)]
        k.path([root, 0.5 * (root + tip) + V(0.1, 0.35, 0), tip], [0.09, 0.07, 0.03], colour, SHINY, n=9, bend=True)
        last = tip
        for e in ends:
            mid = 0.5 * (last + e) * 0.86 + 0.14 * root
            k.sheet([np.stack([root + (a - root) * u for a in (last, mid, e)]) for u in np.linspace(0.05, 1, 5)], ORANGE)
            k.path([root, e], [0.05, 0.015], colour, SHINY, n=7)
            last = e
    k.path([(0.15, 1.9, 0), (0.35, 2.35, 0), (0.4, 2.7, 0)], [0.45, 0.34, 0.3], colour, SHINY, n=17, bend=True)
    h = k.sub(0.5, 2.9, 0)
    h.ball(0, 0, 0, (0.5, 0.42, 0.44), colour, SHINY, n=31, rows=21)
    h.ball(0.5, -0.12, 0, (0.38, 0.26, 0.33), shade(colour, 0.15), SHINY, n=27, rows=17)
    _smile(h, 0.84, -0.22, 0.24, 0.1, 0.02)
    _look(h, 0.33, 0.2, 0.2, 0.12, "#6a2a1a", shade(colour, -0.35))
    for s in (-1, 1):
        h.ball(0.84, 0.0, 0.12 * s, (0.05, 0.05, 0.06), shade(colour, -0.3), SHINY, n=13, rows=9)
        h.path([(-0.15, 0.3, 0.2 * s), (-0.3, 0.6, 0.3 * s), (-0.25, 0.85, 0.32 * s)], [0.1, 0.07, 0.008], CREAM, SHINY, n=11, bend=True)
        h.path([(0.79, -0.25, 0.17 * s), (0.8, -0.38, 0.17 * s)], [0.04, 0.004], WHITE, SHINY, n=7)
    for i, (x, y) in enumerate(((0.25, 3.3), (-0.05, 3.0), (-0.12, 2.55), (-0.45, 2.15), (-0.78, 1.7), (-1.1, 1.05), (-1.55, 0.7))):
        d = V(-0.6, 0.8 if i < 1 else 0.45, 0)
        z = 0.5 * sin(2.5 * max(0, (-x - 0.5) / 2) + t) if x < -0.6 else 0
        k.path([(x, y, z), tuple(V(x, y, z) + 0.36 * d)], [0.16, 0.01], RED, SHINY, n=4)
    if fire:
        for i in range(24):
            u = (1.4 * t + i / 24) % 1
            k.ball(1.4 + 2.4 * u, 2.75 + 0.35 * u * sin(5 * i), 0.35 * u * cos(7 * i), 0.09 + 0.26 * sin(pi * u) ** 0.8, ("#fff3b0", "#ffc93c", "#ff8a1f", "#e8451f")[min(3, int(4 * u))], GLOW, n=11, rows=8)
    k.solid(-0.5, 0, 3.4, 1.9, 3.2, name="dragon")


# ---------- transport ----------
@prop("transport", lights=True)
def police_car(k, colour=WHITE, lights=True, text="ПОЛІЦІЯ", t=0.0):
    """Nose at +Z like the car; the beacon blinks with t."""
    from .props import car

    car(k.m, k.o, R=k.R, s=k.s, colour=colour)
    b = k.sub(0, 2.34, -0.1)
    b.box(0, 0.05, 0, 1.3, 0.09, 0.36, IRON, SHINY)
    on = int(6 * t) % 2
    for s, c in ((-1, "#ff3a3a"), (1, "#3f7bff")):
        b.soft(0.38 * s, 0.18, 0, 0.5, 0.2, 0.3, c, GLOW if lights and ((s > 0) == bool(on) or t == 0) else SHINY, e=0.4)
        k.box(1.272 * s, 0.98, 0.1, 0.02, 0.3, 4.3, BLUE, SHINY)
        k.box(1.274 * s, 0.8, 0.1, 0.02, 0.06, 4.3, GOLD, SHINY)
        k.label(1.29 * s, 0.99, 0.0, 1.5, 0.3, text, BLUE, R=rot(s * pi / 2))
    b.box(0, 0.17, 0, 0.22, 0.16, 0.26, WHITE, SHINY)


@prop("transport", t=0.0)
def helicopter(k, colour=RED, t=0.0, fly=True):
    """Along X, nose at +X, 6 long; the place is under its skids."""
    k.ball(0.4, 1.6, 0, (1.45, 0.95, 0.9), colour, SHINY, n=39, rows=25)
    k.ball(1.0, 1.75, 0, (0.98, 0.76, 0.8), "#31486b", GLASS, n=31, rows=21)
    for z in (-0.42, 0.42):
        k.path([(1.0 + 0.985 * cos(a), 1.75 + 0.77 * sin(a) * 0.95, z * (0.6 + 0.4 * sin(a))) for a in np.linspace(-0.3, 1.9, 15)], 0.03, colour, SHINY, n=7)
    k.path([(-0.6, 1.8, 0), (-2.0, 2.05, 0), (-3.6, 2.3, 0)], [0.5, 0.26, 0.13], colour, SHINY, n=17, bend=True)
    k.sheet([[(-3.2, 2.3, 0), (-3.75, 2.3, 0)], [(-3.75, 3.3, 0), (-4.1, 3.3, 0)]], shade(colour, -0.15))
    k.box(-3.1, 2.25, 0, 0.45, 0.05, 1.5, WHITE, SHINY)
    k.path([(-0.3, 1.72, 0.88), (-1.1, 1.8, 0.55)], 0.05, WHITE, SHINY)
    for s in (-1, 1):
        k.box(0.0, 1.25, 0.865 * s, 1.0, 0.12, 0.04, WHITE, SHINY, rot(0.0))
        k.path([(1.7, 0.4, 0.75 * s), (1.35, 0.07, 0.8 * s), (-0.9, 0.07, 0.8 * s), (-1.1, 0.12, 0.8 * s)], 0.055, IRON, SHINY)
        for x in (0.9, -0.4):
            k.rod((x, 0.85, 0.5 * s), (x, 0.07, 0.8 * s), 0.045, IRON, SHINY)
        k.ball(0.1, 1.75, 0.83 * s, (0.4, 0.4, 0.07), "#31486b", GLASS, rot(0), 21, 13)
    k.soft(0, 2.55, 0, 1.3, 0.35, 0.7, shade(colour, -0.2), SHINY, e=0.5)
    k.rod((0.1, 2.6, 0), (0.1, 3.1, 0), 0.08, STEEL, SHINY)
    k.can(0.1, 3.02, 0, 0.17, 0.12, IRON, SHINY, n=17)
    a = 21 * t if fly else 0.4
    for i in range(4):
        q = k.sub(0.1, 3.12, 0, a + i * pi / 2)
        q.soft(1.55, 0, 0, 2.9, 0.035, 0.26, INK, SHINY, tilt(0.12), 0.25)
        q.box(2.85, 0.0, 0, 0.28, 0.04, 0.265, GOLD, SHINY, tilt(0.12))
    q = k.sub(-3.85, 2.75, 0.14)
    q.can(0, 0, -0.05, 0.08, 0.12, STEEL, SHINY, R=FRONT, n=15)
    for i in range(4):
        b = 27 * t * fly + i * pi / 2
        q.path([(0, 0, 0.05), (0.55 * cos(b), 0.55 * sin(b), 0.05)], [0.05, 0.06], INK, SHINY, n=6)
    k.ball(1.75, 1.0, 0, (0.13, 0.1, 0.16), "#fff2b8", GLOW)
    k.ball(-0.2, 0.68, 0, 0.07, "#ff5a4a", GLOW, n=11, rows=8)
    k.solid(-0.9, 0, 6.2, 1.9, 3.2, name="helicopter")


@prop("transport", t=0.0)
def spaceship(k, colour=STEEL, trim=RED, t=0.0, fire=False):
    """A small ship with one cabin, along X, 6 long, on three legs."""
    a = np.linspace(0, 2 * pi, 41)
    x = np.linspace(-1, 1, 25)
    r = 0.78 * np.clip(1 - np.clip(x, 0, 1) ** 2.2, 0.002, 1) ** 0.75 * np.clip(0.62 + 0.38 * np.sin((x + 1) * 1.7), 0, 1)
    k.sheet(np.stack([np.stack((0 * a + 3.0 * q, 1.7 + 0.72 * p * np.cos(a), p * np.sin(a)), 1) for q, p in zip(np.r_[-1.0, x], np.r_[0.002, r])])[::-1], colour, SHINY)
    for q, w in ((-0.75, 0.05), (-0.35, 0.035), (0.35, 0.035), (0.72, 0.05)):
        p = float(np.interp(q, x, r))
        k.path([(3 * q, 1.7 + 0.73 * p * cos(b), 1.015 * p * sin(b)) for b in np.linspace(0, 2 * pi, 37)], w, trim, SHINY, n=8)
    k.ball(0.65, 2.15, 0, (0.95, 0.52, 0.5), "#6fb8d8", GLASS, n=33, rows=21)
    k.path([(0.65 + 0.97 * cos(b), 2.15 + 0.53 * sin(b), 0) for b in np.linspace(0, pi, 21)], 0.03, WHITE, SHINY, n=7)
    for s in (-1, 1):
        k.sheet(np.array([[(0.4, 1.6, 0.7 * s), (-2.2, 1.6, 0.6 * s)], [(-1.3, 1.45, 2.3 * s), (-2.6, 1.45, 2.3 * s)]], float), trim)
        k.sheet(np.array([[(0.4, 1.53, 0.7 * s), (-2.2, 1.53, 0.6 * s)], [(-1.3, 1.4, 2.3 * s), (-2.6, 1.4, 2.3 * s)]], float), shade(trim, -0.2))
        k.turn(-2.7, 1.43, 2.3 * s, [0.001, 0.13, 0.16, 0.12, 0.03, 0.001], [0, 0, 0.6, 1.3, 1.9, 1.92], WHITE, SHINY, align(V(1, 0, 0)), 19, round=True)
        k.turn(-2.6, 1.7, 0.42 * s, [0.2, 0.26, 0.31, 0.27], [0, 0.25, 0.6, 0.6], IRON, SHINY, align(V(-1, 0, 0)), 23)
        k.ball(-3.12, 1.7, 0.42 * s, (0.05, 0.22, 0.22), "#7ae0ff", GLOW)
        if fire:
            for w, c, L in ((0.24, "#ff8a1f", 1.7), (0.15, "#fff3b0", 1.1)):
                g = 1 + 0.15 * sin(31 * t + s)
                k.path([(-3.1, 1.7, 0.42 * s), (-3.1 - 0.4 * L, 1.7, 0.42 * s), (-3.1 - L * g, 1.7, 0.42 * s)], [w, 0.8 * w, 0.005], c, GLOW, n=13, bend=True)
        k.path([(-1.6, 1.3, 0.4 * s), (-1.8, 0.6, 0.85 * s), (-1.8, 0.1, 0.95 * s)], 0.06, STEEL, SHINY)
        k.turn(-1.8, 0, 0.95 * s, [0.001, 0.2, 0.2, 0.08], [0, 0, 0.05, 0.12], IRON, SHINY, n=17)
        for i in range(3):
            k.ball(-1.0 + 0.55 * i, 1.75, 0.8 * s * (1 - 0.03 * i), (0.13, 0.13, 0.05), "#ffd98a", GLOW, n=17, rows=11)
    k.path([(1.6, 1.3, 0), (1.75, 0.6, 0), (1.75, 0.1, 0)], 0.06, STEEL, SHINY)
    k.turn(1.75, 0, 0, [0.001, 0.2, 0.2, 0.08], [0, 0, 0.05, 0.12], IRON, SHINY, n=17)
    k.sheet([[(-1.2, 2.2, 0), (-2.7, 2.15, 0)], [(-2.3, 3.2, 0), (-3.0, 3.2, 0)]], trim)
    k.rod((-0.5, 2.2, 0.3), (-0.6, 3.0, 0.35), 0.015, STEEL, n=5)
    k.ball(-0.6, 3.02, 0.35, 0.04, "#ff5a4a", GLOW, n=10, rows=7)
    k.solid(-0.1, 0, 6.2, 4.6, 2.9, name="spaceship")


@prop("transport")
def stroller(k, colour=TEAL, baby=True):
    """A pram, looks to +X; its handle is at (-1.0, 1.75)."""
    for x in (-0.5, 0.5):
        for s in (-1, 1):
            q = k.sub(x, 0.33, 0.36 * s)
            _ring(q, 0, 0, 0, 0.3, 0.035, RUBBER, CLOTH, 29)
            _ring(q, 0, 0, 0, 0.25, 0.015, STEEL, SHINY, 25)
            for i in range(10):
                q.rod((0, 0, 0), (0.25 * cos(i * pi / 5), 0.25 * sin(i * pi / 5), 0), 0.007, STEEL, SHINY, 5)
            q.ball(0, 0, 0.02 * s, 0.05, GOLD, SHINY, n=11, rows=8)
        k.rod((x, 0.33, -0.36), (x, 0.33, 0.36), 0.025, STEEL, SHINY)
    for s in (-1, 1):
        k.path([(-0.5, 0.33, 0.3 * s), (0.3, 0.85, 0.3 * s)], 0.025, STEEL, SHINY)
        k.path([(0.5, 0.33, 0.3 * s), (-0.45, 0.95, 0.3 * s), (-0.95, 1.7, 0.3 * s)], 0.03, STEEL, SHINY)
    k.rod((-0.97, 1.72, -0.36), (-0.97, 1.72, 0.36), 0.045, INK)
    a = np.linspace(0, pi, 21)
    b = np.linspace(-pi / 2, pi / 2, 13)
    k.sheet(np.stack([np.stack((0.78 * np.cos(a) * cos(q) ** 0.4, 1.35 - 0.52 * np.sin(a) * cos(q) ** 0.5, 0 * a + 0.38 * sin(q)), 1) for q in b]), colour)
    k.path([(0.78, 1.35, -0.3), (0.78, 1.35, 0.3)], 0.03, WHITE, CLOTH)
    h = np.linspace(pi / 2 - 0.1, pi, 9)
    for i in range(len(h) - 1):  # the hood
        k.sheet(np.stack([np.stack((-0.02 + 0.76 * np.cos([h[i], h[i + 1]]) * cos(q) ** 0.4, 1.35 + 0.72 * np.sin([h[i], h[i + 1]]) * cos(q) ** 0.4, [0.4 * sin(q)] * 2), 1) for q in b]), shade(colour, (0.12, -0.08)[i % 2]))
    k.soft(0.2, 1.32, 0, 1.0, 0.16, 0.66, CREAM, CLOTH, e=0.5)
    for i in range(5):
        k.ball(0.62, 1.37, -0.26 + 0.13 * i, 0.07, WHITE, CLOTH, n=10, rows=7)
    if baby:
        k.ball(-0.3, 1.5, 0, 0.16, SKIN, SHINY)
        k.ball(-0.35, 1.53, 0, (0.155, 0.155, 0.165), PINK, CLOTH)
        _look(k, -0.17, 1.52, 0.055, 0.025)
        k.can(-0.15, 1.44, 0, 0.035, 0.03, RED, SHINY, R=align(V(1, 0, 0)), n=11)
    k.solid(-0.15, 0, 1.8, 0.95, 1.9, name="stroller")


@prop("transport")
def sleigh(k, colour=RED, bag=True):
    """Santa's sleigh along X, seat at 1.15; hitch deer in front of +X."""
    for s in (-1, 1):
        k.path([(-1.7, 0.08, 0.5 * s), (1.2, 0.08, 0.5 * s), (1.9, 0.3, 0.5 * s), (2.05, 0.8, 0.5 * s), (1.75, 0.95, 0.5 * s), (1.65, 0.75, 0.5 * s)], 0.055, GOLD, SHINY, bend=True)
        for x in (-1.0, 0.0, 0.9):
            k.path([(x, 0.08, 0.5 * s), (x + 0.05, 0.4, 0.45 * s), (x, 0.65, 0.42 * s)], 0.045, GOLD, SHINY, bend=True)
        p = np.array([(-1.6, 0.65), (1.3, 0.65), (1.7, 1.0), (1.75, 1.6), (1.45, 1.55), (1.1, 1.15), (0.3, 1.1), (-0.3, 1.45), (-1.0, 2.1), (-1.65, 2.5), (-1.9, 2.4), (-1.75, 1.5), (-1.6, 0.65)])
        c = V(-0.4, 1.1, 0)[:2]
        k.sheet(np.stack([np.c_[c + (p - c) * f, 0 * p[:, 0] + z * s] for f, z in ((0.01, 0.58), (1, 0.58), (1, 0.48), (0.01, 0.48))])[::-s], colour, SHINY)
        k.path([(x, y, 0.55 * s) for x, y in p], 0.035, GOLD, SHINY, n=8)
        for i in range(4):
            _star5(k, -1.1 + 0.62 * i, 1.05 + 0.15 * (i == 0), 0.6 * s, 0.13, GOLD, R=rot(0 if s > 0 else pi))
    k.box(-0.2, 0.68, 0, 3.0, 0.08, 1.0, colour, SHINY)
    k.soft(-0.55, 1.05, 0, 0.9, 0.24, 0.95, GREEN, CLOTH, e=0.4)
    k.soft(-1.25, 1.65, 0, 0.24, 1.3, 0.95, GREEN, CLOTH, roll(0.25), 0.4)
    k.box(1.45, 1.1, 0, 0.1, 0.9, 1.0, colour, SHINY, roll(-0.25))
    if bag:
        k.turn(0.6, 0.72, 0, [0.001, 0.42, 0.5, 0.45, 0.22, 0.27], [0, 0, 0.4, 0.85, 1.15, 1.3], "#b5442e", CLOTH, n=27, round=True)
        k.path([(0.6 + 0.24 * cos(a), 1.85, 0.24 * sin(a)) for a in np.linspace(0, 2 * pi, 21)], 0.035, GOLD, CLOTH, n=7)
        for i, c in enumerate((TEAL, GOLD, BLUE)):
            q = k.sub(0.5 + 0.12 * i, 2.02 + 0.08 * (i % 2), -0.12 + 0.12 * i, 0.5 * i)
            q.box(0, 0, 0, 0.24, 0.24, 0.24, c, SHINY)
            q.box(0, 0, 0, 0.05, 0.25, 0.25, WHITE, SHINY)
            q.box(0, 0, 0, 0.25, 0.25, 0.05, WHITE, SHINY)
    k.solid(0, 0, 3.9, 1.25, 2.3, name="sleigh")


@prop("transport", t=0.0)
def scooter(k, colour=TEAL, t=0.0):
    """A kick scooter along X; stand on the deck at 0.24, the handlebar is 1.95 high at x = 0.62."""
    for x in (-0.65, 0.72):
        q = k.sub(x, 0.17, 0)
        _ring(q, 0, 0, 0, 0.13, 0.045, RUBBER, CLOTH, 25)
        q.can(0, 0, -0.03, 0.1, 0.06, STEEL, SHINY, R=FRONT, n=19)
        for i in range(5):
            b = i * 2 * pi / 5 - 9 * t
            q.box(0.06 * cos(b), 0.06 * sin(b), 0, 0.03, 0.03, 0.07, INK, R=roll(b))
    k.soft(-0.05, 0.21, 0, 1.0, 0.06, 0.32, colour, SHINY, e=0.3)
    k.box(-0.05, 0.245, 0, 0.85, 0.012, 0.25, INK, CLOTH)
    for i in range(5):
        k.box(-0.35 + 0.15 * i, 0.255, 0, 0.03, 0.006, 0.2, GOLD)
    k.path([(-0.5, 0.26, 0), (-0.65, 0.36, 0), (-0.82, 0.28, 0)], 0.035, STEEL, SHINY, bend=True)
    k.path([(0.42, 0.22, 0), (0.6, 0.42, 0), (0.62, 1.95, 0)], [0.045, 0.045, 0.036], STEEL, SHINY, bend=True)
    k.path([(0.72, 0.17, 0.06), (0.62, 0.45, 0.04)], 0.025, STEEL, SHINY)
    k.path([(0.72, 0.17, -0.06), (0.62, 0.45, -0.04)], 0.025, STEEL, SHINY)
    k.can(0.62, 0.9, 0, 0.055, 0.12, colour, SHINY, n=15)
    k.rod((0.62, 1.95, -0.42), (0.62, 1.95, 0.42), 0.03, STEEL, SHINY)
    for s in (-1, 1):
        k.rod((0.62, 1.95, 0.27 * s), (0.62, 1.95, 0.47 * s), 0.045, colour)
        for i in range(4):
            k.path([(0.62, 1.95, 0.47 * s), (0.55 - 0.03 * i, 1.85, 0.53 * s), (0.5 + 0.03 * i, 1.7, 0.52 * s)], 0.008, (RED, GOLD, WHITE, BLUE)[i], CLOTH, n=5, bend=True)
    k.ball(0.66, 2.0, 0.12, 0.05, STEEL, SHINY, n=13, rows=9)


for _f in (wand, drumstick, gavel, kitchen_tool):  # plain in life; looked at on the sheet
    _f.simple = True
