"""Ready objects for a scene. Every prop is called the same way: name(m, place, yaw=0, s=1, ...).

The place is on the ground (or on the table top) and the front faces +Z. `python -m engine catalog` draws them all.
Things people hold keep their origin where the hand grips them.
"""

from functools import wraps
from math import cos, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

from .core import V, align, roll, rot, roundmesh, tilt
from .kit import ink as _ink
from .kit import BRICK, CLOTH, GLASS, GLOW, LEAF, PLANKS, PLASTER, SHINY, TILES, WATER, WOODEN, Kit, shade

CATALOG = {}
WOOD, DARKWOOD, INK, IRON, CREAM = "#b9804a", "#7a4a2c", "#211712", "#4a4d5c", "#fff3d6"
RED, BLUE, GREEN, GOLD, TEAL = "#d23a2e", "#2f62c4", "#4f9a4a", "#eab02e", "#2f8f8a"


def prop(group, **shown):
    """Register a prop. `shown` holds arguments for the catalogue picture."""

    def register(f):
        @wraps(f)
        def draw(m, o=(0, 0, 0), yaw=0.0, s=1.0, R=None, **kw):
            return f(Kit(m, o, yaw, s, R), **kw)  # R turns it any way, for things in a moving hand

        CATALOG[f.__name__] = (group, draw, shown)
        return draw

    return register


def _legs(k, w, d, h, r=0.06, colour=WOOD):
    for x in (-1, 1):
        for z in (-1, 1):
            k.box(x * (w / 2 - r), h / 2, z * (d / 2 - r), 2 * r, h, 2 * r, colour)


def _wheel(k, x, y, z, r, w=0.24, hub="#d8d8de"):
    """A tyre with tread, a rim with five spokes and a cap on both sides. The axle is X."""
    R = roll(pi / 2)
    k.turn(x, y, z, [0.62 * r, 0.8 * r, 0.96 * r, r, r, 0.96 * r, 0.8 * r, 0.62 * r], [-w / 2, -w / 1.85, -w / 2.1, -w / 3, w / 3, w / 2.1, w / 1.85, w / 2], "#2b2733", CLOTH, R=R)
    for i in range(22):
        a = i * 2 * pi / 22
        k.box(x, y + r * cos(a), z + r * sin(a), w * 0.72, 0.05 * r, 0.09 * r, "#1c1922", R=tilt(a))
    k.turn(x, y, z, [0.001, 0.62 * r, 0.62 * r, 0.001], [-w / 3, -w / 3, w / 3, w / 3], shade(hub, -0.45), R=R)
    for s in (-1, 1):
        a = x + s * w / 2.3
        k.path([(a, y + 0.6 * r * cos(b), z + 0.6 * r * sin(b)) for b in np.linspace(0, 2 * pi, 21)], 0.06 * r, hub, SHINY, n=7)
        for i in range(5):
            b = i * 2 * pi / 5
            k.rod((a, y, z), (a, y + 0.58 * r * cos(b), z + 0.58 * r * sin(b)), 0.075 * r, hub, SHINY, n=8)
        k.ball(a, y, z, (0.06, 0.19 * r, 0.19 * r), hub, SHINY, n=13, rows=9)


# ---------- street ----------
def _bolts(k, points, r=0.03, colour=IRON):
    """Screw heads that face +Z."""
    for x, y, z in points:
        k.ball(x, y, z, (r, r, 0.6 * r), colour, SHINY, n=9, rows=6)


def _ring(k, x, y, z, r, t, colour, kind=80, n=25, a=0.0, b=2 * pi):
    """A ring that faces +Z, or a part of it from angle a to b."""
    k.path([(x + r * cos(q), y + r * sin(q), z) for q in np.linspace(a, b, n)], t, colour, kind, n=8)


def _slats(k, x, y, z, w, h, n, colour, gap=0.03, depth=0.06):
    """Boards side by side, each a little different."""
    for i in range(n):
        k.box(x - w / 2 + w * (i + 0.5) / n, y, z, w / n - gap, h, depth, shade(colour, (0.0, -0.09, 0.06)[(i * 5) % 3]))


@prop("street", colour="#d23a2e")
def car(k, colour=RED, roof=None, taxi=False):
    """A small city car along Z, 5.6 long. The nose is at +Z."""
    dark = shade(colour, -0.25)
    chrome = "#c9ccd6"
    k.soft(0, 0.95, 0, 2.5, 1.0, 5.6, colour, SHINY, e=0.34, n=41, rows=21)
    k.soft(0, 1.72, -0.25, 2.15, 1.25, 3.1, roof or colour, SHINY, e=0.42, n=41, rows=21)
    k.soft(0, 1.75, -0.25, 2.22, 0.72, 2.35, "#31486b", GLASS, e=0.3, n=29, rows=13)
    k.soft(0, 1.72, -0.25, 1.75, 0.74, 3.2, "#31486b", GLASS, e=0.36, n=29, rows=13)
    k.box(0, 0.62, 0, 2.52, 0.12, 4.9, dark)
    k.soft(0, 1.42, 1.95, 1.7, 0.12, 1.3, shade(colour, 0.08), SHINY, e=0.4)  # the bonnet
    for x in (-1, 1):
        # Pillars, door gaps, handles, a mirror, a side strip, arches over the wheels.
        for z in (-0.3, 0.95):
            k.box(1.115 * x, 1.75, z - 0.05, 0.06, 0.76, 0.12, roof or colour, SHINY)
        for z in (-1.35, -0.3, 1.0):
            k.box(1.252 * x, 0.98, z, 0.02, 0.72, 0.035, "#2a1c1c")
        for z in (-0.62, 0.68):
            k.rod((1.29 * x, 1.18, z - 0.13), (1.29 * x, 1.18, z + 0.13), 0.035, chrome, SHINY)
        k.rod((1.05 * x, 1.45, 1.05), (1.36 * x, 1.52, 1.05), 0.03, INK)
        k.soft(1.42 * x, 1.56, 1.05, 0.26, 0.24, 0.13, colour, SHINY, e=0.5)
        k.box(1.262 * x, 0.86, 0, 0.03, 0.07, 3.6, chrome, SHINY)
        for z in (-1.7, 1.7):
            k.path([(1.23 * x, 0.5 + 0.63 * sin(a), z + 0.63 * cos(a)) for a in np.linspace(0.1, pi - 0.1, 13)], 0.055, dark, SHINY, n=8)
        k.rod((0.55 * x - 0.1, 1.45, 1.22), (0.12 * x + 0.1, 1.56, 1.17), 0.018, INK, n=6)
    for z in (-1, 1):
        k.soft(0, 0.55, 2.72 * z, 2.3, 0.28, 0.3, chrome, SHINY)
        for x in (-1, 1):
            _wheel(k, 1.08 * x, 0.5, 1.7 * z, 0.5, 0.34)
            k.turn(0.83 * x, 1.03, 2.64 * z, [0.3, 0.32, 0.27], [0, 0.1, 0.13], chrome, SHINY, R=tilt(pi / 2 * z), n=25, depth=0.72)
            k.ball(0.83 * x, 1.03, 2.72 * z, (0.24, 0.17, 0.1), "#fff2b8" if z > 0 else "#ff5a44", GLOW)
            k.ball(1.08 * x, 0.76, 2.6 * z, (0.13, 0.07, 0.1), "#ff9a2e", SHINY, n=11, rows=8)
    k.soft(0, 0.98, 2.76, 0.95, 0.3, 0.1, INK, e=0.3, n=17, rows=9)
    for i in range(3):
        k.rod((-0.42, 0.89 + 0.09 * i, 2.82), (0.42, 0.89 + 0.09 * i, 2.82), 0.02, chrome, SHINY, 7)
    k.ball(0, 1.22, 2.7, (0.1, 0.1, 0.05), chrome, SHINY, n=13, rows=9)
    k.box(0, 0.6, 2.88, 0.9, 0.26, 0.03, INK)
    k.label(0, 0.6, 2.9, 0.8, 0.2, "КИТ 25", "#ffffff")
    k.rod((-0.8, 0.38, -2.6), (-0.8, 0.38, -2.95), 0.06, IRON, SHINY)
    k.rod((0.7, 2.3, -1.2), (0.78, 3.0, -1.6), 0.014, INK, n=5)
    if taxi:
        k.soft(0, 2.46, -0.25, 0.9, 0.3, 0.34, GOLD)
        k.label(0, 2.46, -0.07, 0.84, 0.24, "ТАКСІ", GOLD)
        for x in (-1, 1):
            for i in range(12):
                k.box(1.266 * x, 1.02 + 0.1 * (i % 2), -1.2 + 0.2 * i, 0.012, 0.1, 0.2, INK)
    k.solid(0, 0, 2.5, 5.6, 2.3, name="car")


@prop("street")
def bus(k, colour="#eab02e", route="7", to="ЦЕНТР"):
    """A city bus along X, 9 long. Its doors and side face +Z."""
    dark = shade(colour, -0.35)
    k.soft(0, 2.05, 0, 9, 3.1, 2.7, colour, SHINY, e=0.16, n=49, rows=21)
    k.box(0, 0.9, 0, 8.7, 0.3, 2.74, dark)
    k.box(0, 3.72, 0, 7.6, 0.2, 2.0, CREAM)
    for x in (-2.4, 1.6):
        k.soft(x, 3.86, 0, 1.6, 0.3, 1.3, shade(CREAM, -0.12), e=0.3)
    for z in (-1, 1):
        k.box(0, 1.72, 1.345 * z, 8.6, 0.16, 0.05, CREAM)
        k.box(0, 3.24, 1.33 * z, 8.6, 0.05, 0.06, dark)
    for x in (-3.55, -2.3, -0.1, 2.35, 3.6):
        for z in (-1, 1):
            k.soft(x, 2.55, 1.34 * z, 1.18, 1.25, 0.08, INK, e=0.22, n=25, rows=11)
            k.soft(x, 2.55, 1.35 * z, 1.06, 1.13, 0.12, "#31486b", GLASS, e=0.22, n=25, rows=11)
            k.box(x, 2.88, 1.41 * z, 1.02, 0.035, 0.02, INK)
    for x in (-1.2, 1.12):
        k.soft(x, 1.85, 1.33, 1.05, 2.65, 0.1, INK, e=0.15)
        for s in (-1, 1):
            k.soft(x + 0.24 * s, 1.95, 1.35, 0.42, 2.2, 0.12, "#31486b", GLASS, e=0.18)
            k.rod((x + 0.07 * s, 1.4, 1.45), (x + 0.07 * s, 2.2, 1.45), 0.025, GOLD, SHINY, 7)
        k.box(x, 0.62, 1.42, 1.0, 0.07, 0.18, IRON)
    k.soft(4.42, 2.5, 0, 0.2, 1.4, 2.3, "#31486b", GLASS)
    k.box(0.1, 3.4, 1.36, 3.4, 0.4, 0.08, INK)
    k.label(0.1, 3.4, 1.42, 3.3, 0.36, f"{route}  {to}", "#2a1c10")
    for x in (-3, 3):
        for z in (-1, 1):
            _wheel(k.sub(x, 0, 1.15 * z, pi / 2), 0, 0.55, 0, 0.55, 0.4)
            k.path([(x + 0.7 * cos(a), 0.55 + 0.7 * sin(a), 1.37 * z) for a in np.linspace(0.05, pi - 0.05, 15)], 0.05, dark, n=8)
    k.soft(4.46, 0.75, 0, 0.3, 0.3, 2.6, IRON, e=0.3)
    for z in (-1, 1):
        k.ball(4.45, 1.1, 0.95 * z, (0.13, 0.22, 0.25), "#c9ccd6", SHINY)
        k.ball(4.49, 1.1, 0.95 * z, (0.12, 0.17, 0.2), "#fff2b8", GLOW)
        k.path([(4.4, 3.1, 1.25 * z), (4.75, 3.15, 1.45 * z), (4.78, 2.85, 1.5 * z)], 0.035, INK, bend=True)
        k.soft(4.78, 2.65, 1.5 * z, 0.1, 0.5, 0.26, INK, e=0.4)
    k.rod((4.53, 1.8, -0.8), (4.52, 2.5, -0.1), 0.025, INK, n=6)
    k.solid(0, 0, 9, 2.7, 3.6, name="bus")


@prop("street")
def tram(k, colour=RED, route="1"):
    """An old city tram along X, 8.4 long, side to +Z."""
    k.soft(0, 1.35, 0, 8.4, 1.5, 2.5, colour, SHINY, e=0.2, n=49, rows=15)
    k.soft(0, 2.75, 0, 8.2, 1.9, 2.4, CREAM, SHINY, e=0.2, n=49, rows=15)
    k.soft(0, 3.8, 0, 7.6, 0.4, 2.0, shade(colour, -0.2))
    k.soft(0, 4.02, 0, 5.4, 0.26, 1.2, shade(colour, -0.3), e=0.3)
    for i in range(7):
        for z in (-1, 1):
            x = -3.3 + 1.1 * i
            k.soft(x, 2.72, 1.16 * z, 0.97, 1.17, 0.12, WOOD, e=0.2)
            k.soft(x, 2.72, 1.18 * z, 0.83, 1.03, 0.14, "#31486b", GLASS, e=0.2)
            k.box(x, 3.02, 1.26 * z, 0.8, 0.045, 0.02, WOOD)
            k.box(x, 1.35, 1.25 * z, 0.86, 0.85, 0.05, shade(colour, 0.1), SHINY)
    for z in (-1, 1):
        for y in (2.0, 0.82):
            k.box(0, y, 1.27 * z, 8.0, 0.08, 0.06, GOLD)
    for x in (-3.3, 3.3):  # folding doors with a step and a rail
        k.box(x, 1.85, 1.29, 0.9, 2.5, 0.05, shade(colour, -0.3))
        for s in (-1, 1):
            k.soft(x + 0.21 * s, 2.3, 1.32, 0.36, 1.3, 0.05, "#31486b", GLASS, e=0.2)
        k.rod((x - 0.5, 1.2, 1.38), (x - 0.5, 2.6, 1.38), 0.03, GOLD, SHINY)
        k.box(x, 0.5, 1.35, 0.95, 0.07, 0.35, IRON)
    k.label(2.2, 1.35, 1.29, 0.7, 0.7, route, shade(colour, 0.1))
    for s in (-1, 1):
        k.path([(-0.9, 4.1, 0.5 * s), (0.1, 4.9, 0.5 * s), (-0.8, 5.9, 0.5 * s)], 0.045, IRON)
        k.ball(4.2 * s, 1.35, 0, (0.12, 0.24, 0.24), "#fff2b8" if s > 0 else "#ff5a44", GLOW)
        k.soft(4.12 * s, 2.75, 0, 0.12, 1.1, 1.7, "#31486b", GLASS, e=0.25)
        k.soft(4.2 * s, 0.6, 0, 0.25, 0.24, 2.0, IRON, e=0.3)
    for x in (-0.86, -0.74):
        k.rod((x, 5.92, -0.8), (x, 5.92, 0.8), 0.04, IRON)
    k.box(0, 0.45, 0, 6.2, 0.4, 1.9, IRON)
    for x in (-2.2, 2.2):
        for z in (-1, 1):
            for d in (-0.5, 0.5):
                q = k.sub(x + d, 0, 0.95 * z, pi / 2)
                q.turn(0, 0.42, 0, [0.001, 0.3, 0.36, 0.44, 0.42, 0.001], [-0.1, -0.1, 0.02, 0.02, 0.09, 0.09], "#8f939f", SHINY, R=roll(pi / 2))
            k.box(x, 0.45, 1.1 * z, 1.7, 0.16, 0.1, INK)
    k.solid(0, 0, 8.4, 2.5, 4, name="tram")


@prop("street")
def bicycle(k, colour=TEAL):
    """Along X, the handlebar at +X."""
    for x in (-1.05, 1.05):
        a = np.linspace(0, 2 * pi, 33)
        k.path([(x + 0.67 * cos(b), 0.72 + 0.67 * sin(b), 0) for b in a], 0.05, INK, CLOTH, n=9)
        k.path([(x + 0.6 * cos(b), 0.72 + 0.6 * sin(b), 0) for b in a], 0.026, "#c9ccd6", n=6)
        for i in range(14):
            b = i * pi / 7
            k.rod((x, 0.72, 0.04 * (-1) ** i), (x + 0.6 * cos(b), 0.72 + 0.6 * sin(b), 0), 0.009, "#c9ccd6", n=5)
        k.rod((x, 0.72, -0.13), (x, 0.72, 0.13), 0.055, IRON, SHINY)
        k.path([(x + 0.76 * cos(b), 0.72 + 0.76 * sin(b), 0) for b in np.linspace(0.5, 2.9, 13)], 0.045, shade(colour, 0.3), SHINY, n=8)
    for a, b in [((-0.1, 0.72), (-0.48, 1.75)), ((-0.42, 1.5), (0.78, 1.55)), ((-0.1, 0.72), (0.8, 1.45))]:
        k.rod((*a, 0), (*b, 0), 0.055, colour, SHINY)
    for z in (-0.09, 0.09):
        for a, b in [((-1.05, 0.72), (-0.1, 0.72)), ((-1.05, 0.72), (-0.42, 1.5)), ((1.05, 0.72), (0.82, 1.4))]:
            k.rod((*a, z), (*b, 0.4 * z), 0.032, colour, SHINY)
    k.rod((0.86, 1.35, 0), (0.74, 1.95, 0), 0.06, colour, SHINY)
    k.soft(-0.6, 1.83, 0, 0.32, 0.17, 0.36, "#5a3420", e=0.6)
    k.soft(-0.4, 1.83, 0, 0.36, 0.13, 0.16, "#5a3420", e=0.7)
    k.path([(0.45, 1.98, -0.5), (0.68, 2.0, -0.4), (0.76, 1.98, 0), (0.68, 2.0, 0.4), (0.45, 1.98, 0.5)], 0.032, "#c9ccd6", SHINY, bend=True)
    for z in (-0.5, 0.5):
        k.rod((0.42, 1.98, z), (0.6, 1.995, 0.9 * z), 0.05, DARKWOOD)
    # Chain ring, chain, pedals, a lamp, a bell, a wicker basket and a rack.
    _ring(k, -0.1, 0.72, 0.1, 0.17, 0.02, IRON, SHINY)
    for y in (0.55, 0.88):
        k.rod((-1.05, 0.72 + 0.35 * (y - 0.72), 0.1), (-0.1, y, 0.1), 0.013, IRON, n=5)
    for s in (-1, 1):
        k.rod((-0.1, 0.72, 0.12 * s), (-0.1 + 0.2 * s, 0.72 - 0.14 * s, 0.15 * s), 0.026, IRON)
        k.box(-0.1 + 0.2 * s, 0.72 - 0.14 * s, 0.23 * s, 0.17, 0.05, 0.14, INK)
    k.turn(0.92, 1.68, 0, [0.03, 0.1, 0.1], [0, 0.1, 0.14], "#c9ccd6", SHINY, R=roll(-pi / 2), n=17)
    k.ball(1.05, 1.68, 0, (0.04, 0.09, 0.09), "#fff2b8", GLOW, n=11, rows=8)
    k.ball(0.68, 2.06, 0.2, 0.06, "#c9ccd6", SHINY, n=11, rows=8)
    for i in range(4):
        k.rod((-1.45, 1.52, -0.15 + 0.1 * i), (-0.7, 1.52, -0.15 + 0.1 * i), 0.018, IRON, n=6)
    k.rod((-1.35, 1.52, 0.14), (-1.05, 0.75, 0.13), 0.018, IRON, n=6)
    k.ball(-1.52, 1.42, 0, (0.04, 0.06, 0.08), "#ff5a44", GLOW, n=9, rows=7)
    k.solid(0, 0, 3.2, 0.4, 1.9, name="bicycle")


@prop("street")
def street_lamp(k, h=6.0, lit=False, colour=IRON):
    k.turn(0, 0, 0, [0.001, 0.34, 0.34, 0.26, 0.26, 0.17, 0.2, 0.11, 0.09, 0.075, 0.06, 0.001], [0, 0, 0.16, 0.2, 0.5, 0.62, 0.7, 0.8, 1.5, 2.5, h, h], colour)
    for i in range(8):
        a = i * pi / 4
        k.rod((0.27 * cos(a), 0.2, 0.27 * sin(a)), (0.25 * cos(a), 0.52, 0.25 * sin(a)), 0.03, colour, n=7)
    for y in (1.5, 0.62 * h, h - 0.55):
        k.turn(0, y, 0, [0.08, 0.13, 0.13, 0.08], [0, 0.04, 0.08, 0.12], colour, n=17)
    k.path([(0, h - 0.1, 0), (0.12, h + 0.25, 0), (0.5, h + 0.42, 0), (0.95, h + 0.3, 0)], 0.055, colour, bend=True)
    k.path([(0.0, h - 0.5, 0), (0.3, h - 0.42, 0), (0.42, h - 0.1, 0), (0.25, h + 0.08, 0), (0.14, h - 0.08, 0)], 0.03, colour, bend=True)
    k.ball(0, h + 0.1, 0, (0.09, 0.14, 0.09), GOLD, SHINY, n=13, rows=9)
    k.turn(0.95, h - 0.12, 0, [0.44, 0.45, 0.34, 0.16, 0.1, 0.05, 0.001], [-0.03, 0.03, 0.16, 0.24, 0.36, 0.44, 0.46], colour, n=33)
    k.ball(0.95, h - 0.14, 0, (0.3, 0.26, 0.3), "#ffe6a0", GLOW if lit else SHINY)
    for i in range(4):
        a = i * pi / 2 + 0.4
        k.path([(0.95 + 0.4 * cos(a), h - 0.12, 0.4 * sin(a)), (0.95 + 0.3 * cos(a), h - 0.35, 0.3 * sin(a)), (0.95, h - 0.45, 0)], 0.016, colour, n=5, bend=True)
    k.box(0, 1.1, 0.1, 0.17, 0.3, 0.05, shade(colour, 0.2))
    k.solid(0, 0, 0.5, 0.5, h, name="street lamp")


@prop("street", light="green")
def traffic_light(k, light="red", h=4.4):
    k.can(0, 0, 0, 0.09, h, IRON)
    k.turn(0, 0, 0, [0.001, 0.26, 0.26, 0.13, 0.1], [0, 0, 0.1, 0.18, 0.4], IRON)
    for a in range(4):
        k.can(0.2 * cos(a * pi / 2 + 0.8), 0.1, 0.2 * sin(a * pi / 2 + 0.8), 0.03, 0.05, "#c9ccd6", n=9)
    for y in (-0.5, 0.5):
        k.turn(0, h + y, -0.02, [0.12, 0.12], [-0.05, 0.05], IRON)
        k.box(0, h + y, -0.2, 0.14, 0.1, 0.3, IRON)
    k.box(0, h, -0.06, 0.92, 1.95, 0.05, "#1c1a24")  # the backing board
    k.soft(0, h, 0, 0.62, 1.65, 0.5, "#2c2a36", e=0.25)
    for i, (name, c) in enumerate([("red", "#ff3b2f"), ("yellow", "#ffc62e"), ("green", "#3fdc6a")]):
        y = h + 0.5 - 0.5 * i
        k.turn(0, y, 0.22, [0.235, 0.235, 0.19, 0.19], [0, 0.07, 0.07, 0.02], INK, R=tilt(pi / 2), n=29)
        u = np.linspace(-0.25, pi + 0.25, 13)
        k.sheet([[(0.22 * cos(a), y + 0.22 * sin(a), 0.26 + e * (0.45 + 0.55 * max(0, sin(a)))) for a in u] for e in (0, 0.3)], INK, CLOTH)
        on = name == light
        k.ball(0, y, 0.25, (0.185, 0.185, 0.08), c if on else shade(c, -0.68), GLOW if on else SHINY)
    # A button box for people on foot.
    k.soft(0, 1.35, 0.12, 0.26, 0.42, 0.16, GOLD, e=0.25)
    k.ball(0, 1.3, 0.21, (0.07, 0.07, 0.04), RED, SHINY, n=13, rows=9)
    k.solid(0, 0, 0.4, 0.4, h, name="traffic light")


@prop("street", text="СТОП")
def road_sign(k, text="СТОП", colour=RED, shape="round", h=2.9):
    k.can(0, 0, 0, 0.05, h, "#a9adba")
    k.turn(0, 0, 0, [0.001, 0.2, 0.19, 0.06], [0, 0, 0.06, 0.16], "#a39b98")
    if shape == "round":
        R = tilt(pi / 2)
        k.turn(0, h + 0.3, 0.02, [0.001, 0.62, 0.62, 0.001], [0, 0, 0.05, 0.05], "#8f939f", R=R, n=41)
        k.turn(0, h + 0.3, 0.05, [0.001, 0.63, 0.63, 0.55, 0.55], [0, 0, 0.08, 0.08, 0.05], CREAM, R=R, n=41)
        k.turn(0, h + 0.3, 0.07, [0.001, 0.55, 0.55, 0.001], [0, 0, 0.05, 0.05], colour, R=R, n=41)
        k.label(0, h + 0.3, 0.127, 0.86, 0.34, text, colour)
        for y in (0.42, -0.42):
            _bolts(k, [(0, h + 0.3 + y, 0.13)], 0.035, "#c9ccd6")
    else:
        w = max(1.2, 0.3 * len(text))
        k.soft(0, h + 0.2, 0.03, w + 0.16, 0.68, 0.09, CREAM, e=0.15)
        k.soft(0, h + 0.2, 0.06, w + 0.04, 0.56, 0.07, colour, e=0.15)
        k.label(0, h + 0.2, 0.1, w, 0.5, text, colour)
        _bolts(k, [(s * (w / 2 - 0.05), h + 0.2, 0.1) for s in (-1, 1)], 0.03, "#c9ccd6")
    for y in (-0.05, 0.6):
        k.turn(0, h + 0.3 + y - 0.3, 0, [0.075, 0.075], [0, 0.08], "#8f939f", n=13)
    k.solid(0, 0, 0.25, 0.25, h, name="road sign")


@prop("street", text="ВОКЗАЛ")
def pointer(k, text="ВОКЗАЛ", other=None, colour=WOOD):
    """A wooden finger-post."""
    k.can(0, 0, 0, 0.1, 3.3, DARKWOOD)
    k.turn(0, 3.3, 0, [0.14, 0.15, 0.07, 0.09, 0.001], [0, 0.06, 0.12, 0.2, 0.3], DARKWOOD, n=17)
    for i in range(5):
        a = i * 1.26
        k.soft(0.17 * cos(a), 0.06, 0.17 * sin(a), 0.2, 0.18, 0.17, "#9a9aa6", R=rot(a), e=0.65, n=9, rows=7)
    for i, word in enumerate([w for w in (text, other) if w]):
        y, d = 2.8 - 0.62 * i, 1 - 2 * i
        w = max(1.3, 0.27 * len(word))
        k.box(d * w * 0.32, y, 0.1, w, 0.44, 0.09, colour)
        k.box(d * w * 0.82, y, 0.1, 0.31, 0.31, 0.088, colour, R=roll(pi / 4))
        for s in (-1, 1):
            k.box(d * w * 0.32, y + 0.2 * s, 0.13, w - 0.04, 0.03, 0.06, shade(colour, -0.25))
        k.label(d * w * 0.32, y, 0.15, w * 0.94, 0.36, word, colour)
        _bolts(k, [(0, y + 0.13, 0.15), (0, y - 0.13, 0.15)], 0.03)
    k.solid(0, 0, 0.3, 0.3, 3.3, name="pointer")


@prop("street")
def bench(k, colour=WOOD, w=3.0):
    """Seat height 0.95, room for two or three."""
    for i in range(4):
        k.box(0, 0.905, -0.31 + 0.2 * i, w, 0.09, 0.175, shade(colour, 0.05 * (i % 2)))
    for i in range(3):
        k.box(0, 1.22 + 0.22 * i, -0.47 - 0.04 * i, w, 0.18, 0.08, shade(colour, 0.05 * (i % 2)), R=tilt(-0.17))
    for x in (-w / 2 + 0.3, w / 2 - 0.3):
        k.path([(x, 0.02, 0.46), (x, 0.1, 0.36), (x, 0.5, 0.26), (x, 0.82, 0.3), (x, 0.83, -0.38), (x, 1.2, -0.52), (x, 1.8, -0.64)], 0.05, IRON, bend=True)
        k.path([(x, 0.82, -0.36), (x, 0.4, -0.36), (x, 0.02, -0.58)], 0.05, IRON, bend=True)
        k.path([(x, 0.3, 0.28), (x, 0.42, 0.0), (x, 0.3, -0.36)], 0.03, IRON, bend=True)
        k.path([(x, 1.3, -0.52), (x, 1.36, -0.1), (x, 1.32, 0.28), (x, 1.2, 0.36), (x, 1.14, 0.27), (x, 0.85, 0.26)], 0.04, IRON, bend=True)
        for z in (0.44, -0.56):
            k.box(x, 0.02, z, 0.16, 0.05, 0.2, IRON)
        for i in range(4):
            k.ball(x, 0.955, -0.31 + 0.2 * i, (0.028, 0.012, 0.028), "#c9ccd6", SHINY, n=8, rows=6)
        for i in range(3):
            k.ball(x, 1.22 + 0.22 * i, -0.42 - 0.04 * i, 0.026, "#c9ccd6", SHINY, n=8, rows=6)
    k.rod((-w / 2 + 0.3, 0.36, -0.36), (w / 2 - 0.3, 0.36, -0.36), 0.03, IRON)
    k.solid(0, -0.06, w, 0.8, 0.94, name="bench")
    k.solid(0, -0.55, w, 0.2, 1.8, name="bench back")


@prop("street")
def bin(k, colour=GREEN):
    k.turn(0, 0, 0, [0.001, 0.34, 0.36, 0.4, 0.4, 0.36, 0.36, 0.001], [0, 0, 0.06, 1.0, 1.04, 1.04, 0.95, 0.95], shade(colour, -0.25))
    for i in range(18):  # slats
        a = i * 2 * pi / 18
        k.box(0.405 * sin(a), 0.54, 0.405 * cos(a), 0.105, 0.94, 0.045, shade(colour, 0.06 * (i % 2)), R=rot(a) @ tilt(0.05))
    for y, r in ((0.16, 0.39), (0.86, 0.445)):
        k.turn(0, y, 0, [r, r + 0.035, r + 0.035, r], [0, 0, 0.07, 0.07], IRON, SHINY)
    k.turn(0, 1.0, 0, [0.4, 0.48, 0.5, 0.47, 0.38], [0, 0.0, 0.05, 0.1, 0.09], IRON, SHINY)
    k.ball(0.08, 1.0, 0.05, (0.2, 0.15, 0.18), CREAM, CLOTH)
    k.box(-0.14, 1.06, 0.06, 0.16, 0.28, 0.12, RED, R=roll(0.5))
    k.path([(-0.05, 1.05, -0.15), (0.03, 1.15, -0.2), (0.17, 1.12, -0.24)], 0.035, GOLD, bend=True)
    k.solid(0, 0, 0.85, 0.85, 1.1, name="bin")


@prop("street")
def hydrant(k, colour=RED):
    k.turn(0, 0, 0, [0.001, 0.34, 0.34, 0.24, 0.24, 0.31, 0.31, 0.27, 0.22, 0.12, 0.001], [0, 0, 0.12, 0.16, 0.95, 0.98, 1.08, 1.1, 1.24, 1.36, 1.38], colour, SHINY)
    k.turn(0, 0.45, 0, [0.24, 0.27, 0.27, 0.24], [0, 0.01, 0.07, 0.08], colour, SHINY)
    k.turn(0, 1.36, 0, [0.09, 0.09, 0.001], [0, 0.12, 0.12], shade(colour, -0.2), SHINY, n=6)
    for i in range(8):
        a = i * pi / 4
        k.can(0.295 * cos(a), 0.12, 0.295 * sin(a), 0.028, 0.05, "#c9ccd6", n=7)
        k.can(0.27 * cos(a), 1.07, 0.27 * sin(a), 0.026, 0.05, "#c9ccd6", n=7)
    for d in (-1, 1):
        k.turn(0, 0.75, 0, [0.11, 0.11, 0.16, 0.16, 0.13, 0.13, 0.06, 0.06, 0.001], [0, 0.3, 0.3, 0.36, 0.36, 0.42, 0.42, 0.48, 0.48], shade(colour, -0.1), SHINY, R=roll(-d * pi / 2), n=17)
        k.path([(0.4 * d, 0.62, 0), (0.42 * d, 0.52, 0.06), (0.34 * d, 0.45, 0.12), (0.22 * d, 0.5, 0.18)], 0.018, IRON, n=6, bend=True)
    k.turn(0, 0.75, 0, [0.14, 0.14, 0.2, 0.2, 0.17, 0.17, 0.07, 0.07, 0.001], [0, 0.28, 0.28, 0.34, 0.34, 0.4, 0.4, 0.47, 0.47], shade(colour, -0.15), SHINY, R=tilt(pi / 2), n=21)
    k.solid(0, 0, 0.7, 0.7, 1.4, name="hydrant")


@prop("street")
def post_box(k, colour="#f2c21f", text="ПОШТА"):
    k.can(0, 0, 0, 0.08, 1.2, IRON)
    k.turn(0, 0, 0, [0.001, 0.3, 0.3, 0.1], [0, 0, 0.06, 0.12], IRON)
    k.box(0, 1.12, 0, 0.5, 0.1, 0.4, IRON)
    k.soft(0, 1.72, 0, 1.0, 1.24, 0.72, colour, e=0.16)
    k.soft(0, 2.36, 0, 1.12, 0.16, 0.86, shade(colour, -0.15), e=0.3)
    k.box(0, 2.06, 0.365, 0.76, 0.17, 0.05, shade(colour, -0.25))
    k.box(0, 2.05, 0.39, 0.62, 0.06, 0.03, INK)
    k.box(0, 2.15, 0.43, 0.8, 0.05, 0.16, shade(colour, 0.1), R=tilt(0.35))
    k.box(0, 1.42, 0.35, 0.8, 0.62, 0.05, shade(colour, 0.12))  # the door
    k.box(0, 1.76, 0.36, 0.86, 0.32, 0.05, "#2f62c4")
    k.label(0, 1.76, 0.39, 0.8, 0.28, text, "#2f62c4")
    k.box(0, 1.46, 0.38, 0.4, 0.26, 0.02, CREAM)
    for i in range(3):
        k.box(-0.02, 1.53 - 0.07 * i, 0.392, 0.3 - 0.06 * i, 0.02, 0.01, "#8a8594")
    k.can(0.3, 1.36, 0.37, 0.05, 0.03, IRON, R=tilt(pi / 2), n=13)
    k.box(0.3, 1.355, 0.405, 0.012, 0.05, 0.01, INK)
    for y in (1.25, 1.6):
        k.rod((-0.41, y - 0.05, 0.37), (-0.41, y + 0.05, 0.37), 0.025, IRON)
    k.solid(0, 0, 1.0, 0.75, 2.4, name="post box")


@prop("street", text="ПРЕСА")
def kiosk(k, text="КАВА", colour=TEAL):
    """A street kiosk, 3.4 wide, the window faces +Z at counter height."""
    dark = shade(colour, -0.2)
    k.box(0, 0.1, 0, 3.56, 0.2, 2.56, "#a39b98")
    k.box(0, 1.0, 0, 3.4, 2.0, 2.4, colour, PLANKS)
    for i in range(3):
        k.box(-1.1 + 1.1 * i, 1.02, 1.2, 0.98, 1.35, 0.07, shade(colour, 0.1))
        k.box(-1.1 + 1.1 * i, 1.02, 1.23, 0.74, 1.1, 0.05, shade(colour, -0.08))
    k.box(0, 1.02, 1.27, 0.62, 0.62, 0.02, CREAM)  # a painted cup
    k.turn(-0.03, 0.86, 1.29, [0.001, 0.1, 0.15, 0.16], [0, 0, 0.12, 0.26], RED, depth=0.2, n=17)
    k.path([(0.13, 1.07, 1.29), (0.21, 1.03, 1.29), (0.12, 0.93, 1.29)], 0.02, RED, n=6, bend=True)
    for x in (-1.6, 1.6):
        for z in (-1.1, 1.1):
            k.box(x, 2.75, z, 0.2, 1.6, 0.2, dark)
        k.box(x, 2.9, 0, 0.06, 1.2, 2.1, "#8fc4dc", GLASS)
    k.box(0, 2.75, -1.1, 3.2, 1.5, 0.1, shade(colour, -0.1))
    k.box(0, 2.02, 0.1, 3.6, 0.1, 2.8, WOOD)
    k.box(0, 1.94, 0.1, 3.5, 0.08, 2.7, dark)
    for y in (2.72, 3.12):
        k.box(0, y, -0.95, 3.0, 0.05, 0.3, WOOD)
    for i in range(9):
        c = (RED, GOLD, BLUE, CREAM, TEAL)[i % 5]
        x = -1.28 + 0.32 * i
        k.can(x, 2.745, -0.95, 0.1, 0.28, c, SHINY, n=13)
        k.can(x, 3.02, -0.95, 0.105, 0.03, GOLD, n=13)
        k.box(x, 3.27, -0.95, 0.22, 0.26, 0.12, shade(c, 0.2))
    # On the counter: a coffee machine, cups, a cake under a glass, a menu.
    k.soft(-0.75, 2.45, -0.35, 1.0, 0.75, 0.6, "#c9ccd6", e=0.2)
    k.box(-0.75, 2.36, -0.03, 0.8, 0.3, 0.1, INK)
    for x in (-0.98, -0.52):
        k.can(x, 2.34, 0.08, 0.05, 0.12, INK, n=11)
        k.rod((x, 2.4, 0.05), (x, 2.38, 0.3), 0.025, DARKWOOD)
        k.can(x, 2.08, 0.08, 0.07, 0.12, CREAM, n=13)
    for i in range(5):
        k.can(0.1 + 0.18 * (i % 3) + 0.09 * (i // 3), 2.07 + 0.13 * (i // 3), 0.25, 0.075, 0.13, CREAM, n=13)
    k.can(1.0, 2.07, 0.35, 0.3, 0.05, CREAM)
    k.turn(1.0, 2.12, 0.35, [0.001, 0.2, 0.2, 0.001], [0, 0, 0.18, 0.2], "#8a5230")
    for i in range(6):
        k.ball(1.0 + 0.14 * cos(i * 1.05), 2.33, 0.35 + 0.14 * sin(i * 1.05), 0.045, CREAM, n=8, rows=6)
    k.box(0, 3.6, 0, 3.8, 0.12, 2.9, dark)
    k.box(0, 3.71, 0, 3.95, 0.12, 3.05, CREAM)
    k.box(0, 4.1, 1.1, 3.0, 0.72, 0.14, CREAM)
    for s in (-1, 1):
        k.box(0, 4.1 + 0.37 * s, 1.12, 3.16, 0.09, 0.2, GOLD)
        k.box(1.54 * s, 4.1, 1.12, 0.09, 0.8, 0.2, GOLD)
        for i in range(8):
            k.ball(-1.4 + 0.4 * i, 4.1 + 0.37 * s, 1.23, 0.04, "#ffe6a0", GLOW, n=8, rows=6)
    k.label(0, 4.1, 1.18, 2.9, 0.62, text, CREAM)
    awning_strip(k, 0, 3.45, 1.45, 3.6, 1.0, (RED, CREAM))
    k.solid(0, 0.1, 3.6, 2.7, 3.6, name="kiosk")


def awning_strip(k, x, y, z, w, d, colours=(RED, CREAM), n=9, drop=0.5):
    """A striped canopy hanging from height y, sloping toward +Z, on a frame, with a scalloped hem that has thickness."""
    a = np.linspace(0, 1, 7)
    for i in range(n):
        x0, x1 = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n
        mid = (x0 + x1) / 2
        sag = lambda u: 0.035 * sin(pi * u)
        rows = [[(x0, y - drop * u**1.3, z + d * u), (mid, y - drop * u**1.3 - sag(u) - 0.02, z + d * u), (x1, y - drop * u**1.3, z + d * u)] for u in a]
        k.sheet(rows, colours[i % len(colours)], CLOTH)
        c = np.linspace(0, pi, 9)
        for e in (0.0, 0.025):
            top = [(lerp1(x0, x1, b / pi), y - drop, z + d + e) for b in c]
            low = [(lerp1(x0, x1, b / pi), y - drop - 0.2 * sin(b) - 0.05, z + d + 0.02 + e) for b in c]
            k.sheet([top, low], colours[i % len(colours)] if e else shade(colours[i % len(colours)], -0.2), CLOTH)
        k.path([(lerp1(x0, x1, b / pi), y - drop - 0.2 * sin(b) - 0.05, z + d + 0.035) for b in c], 0.014, CREAM, n=5)
    k.rod((x - w / 2, y - drop - 0.02, z + d), (x + w / 2, y - drop - 0.02, z + d), 0.035, IRON)
    k.rod((x - w / 2, y + 0.03, z + 0.02), (x + w / 2, y + 0.03, z + 0.02), 0.06, shade(colours[0], -0.3))
    for s in (-1, 1):
        k.path([(x + s * (w / 2 - 0.04), y - 0.02, z + 0.02), (x + s * (w / 2 - 0.04), y - drop - 0.02, z + d)], 0.025, IRON, n=7)


def lerp1(a, b, t):
    return a + (b - a) * t


@prop("street")
def bus_stop(k, text="ЗУПИНКА", colour=BLUE):
    """A glass shelter with a bench inside, open to +Z, 4.4 wide."""
    for x in (-2.1, 2.1):
        for z in (-0.8, 0.7):
            k.can(x, 0, z, 0.07, 3.6, IRON)
            k.turn(x, 0, z, [0.001, 0.16, 0.16, 0.08], [0, 0, 0.05, 0.12], IRON, n=17)
        k.path([(x, 3.0, 0.7), (x, 3.3, 0.45), (x, 3.6, 0.1)], 0.035, IRON, bend=True)
        k.box(x, 2.1, -0.4, 0.04, 2.2, 0.75, "#8fc4dc", GLASS)
    k.soft(0, 3.72, 0, 4.8, 0.2, 2.1, colour, e=0.2)
    k.box(0, 3.6, 0, 4.5, 0.08, 1.8, CREAM)
    k.box(0, 3.72, 1.04, 4.0, 0.34, 0.08, shade(colour, -0.15))
    k.label(0, 3.72, 1.09, 2.8, 0.26, text, shade(colour, -0.15))
    for x in (-1.7, 1.7):
        k.ball(x, 3.72, 1.08, (0.1, 0.1, 0.04), GOLD, SHINY, n=13, rows=9)
    for i in range(3):
        k.box(-1.38 + 1.38 * i, 2.0, -0.82, 1.3, 2.6, 0.05, "#8fc4dc", GLASS)
        if i:
            k.box(-2.07 + 1.38 * i, 2.0, -0.82, 0.07, 2.7, 0.09, IRON)
    for y in (0.7, 3.32):
        k.box(0, y, -0.82, 4.2, 0.09, 0.1, IRON)
    k.box(1.2, 2.3, -0.76, 1.0, 1.4, 0.06, IRON)
    k.box(1.2, 2.3, -0.735, 0.88, 1.28, 0.04, CREAM)
    k.label(1.2, 2.72, -0.71, 0.8, 0.26, "7  12  25", CREAM)
    for i in range(5):
        k.box(0.98, 2.46 - 0.13 * i, -0.71, 0.3, 0.035, 0.01, colour)
        k.box(1.38, 2.46 - 0.13 * i, -0.71, 0.34, 0.03, 0.01, "#8a8594")
    for i in range(4):
        k.box(-0.5, 0.92, -0.65 + 0.155 * i, 2.5, 0.09, 0.13, shade(WOOD, 0.05 * (i % 2)))
    for x in (-1.5, 0.5):
        k.path([(x, 0.02, -0.16), (x, 0.75, -0.28), (x, 0.84, -0.42), (x, 0.75, -0.58), (x, 0.02, -0.68)], 0.05, IRON, bend=True)
    k.solid(-0.5, -0.42, 2.5, 0.62, 0.94, name="shelter bench")
    k.solid(0, -0.82, 4.3, 0.16, 3.4, name="shelter wall")


@prop("street")
def billboard(k, text="НОВИНИ", line="", colour="#f2c21f"):
    for x in (-1.8, 1.8):
        k.can(x, 0, 0, 0.11, 3, IRON)
        k.turn(x, 0, 0, [0.001, 0.3, 0.28, 0.13], [0, 0, 0.1, 0.2], "#a39b98")
        k.rod((x, 1.4, 0), (x * 0.45, 2.95, 0), 0.05, IRON)
    k.box(0, 4.3, -0.02, 5.4, 2.7, 0.2, IRON)
    k.box(0, 4.3, 0.1, 5.1, 2.4, 0.1, colour)
    for s in (-1, 1):
        k.box(0, 4.3 + 1.28 * s, 0.13, 5.5, 0.17, 0.16, WOOD)
        k.box(2.68 * s, 4.3, 0.13, 0.17, 2.7, 0.16, WOOD)
        k.box(1.72 * s, 4.3, 0.151, 0.015, 2.3, 0.004, shade(colour, -0.2))
        k.path([(1.5 * s, 5.6, 0.05), (1.5 * s, 5.95, 0.35), (1.5 * s, 5.85, 0.75)], 0.035, IRON, bend=True)
        k.turn(1.5 * s, 5.68, 0.8, [0.2, 0.09, 0.001], [0, 0.17, 0.2], IRON, R=tilt(-0.4), n=17)
        k.ball(1.5 * s, 5.69, 0.78, 0.09, "#ffe6a0", GLOW, n=11, rows=8)
    k.box(0, 2.9, 0.45, 5.0, 0.06, 0.6, IRON)  # a catwalk
    k.box(0, 4.3 - 1.05, 0.155, 4.9, 0.1, 0.02, shade(colour, -0.3))
    k.label(0, 4.3 + (0.35 if line else 0), 0.17, 4.7, 1.3, text, colour)
    if line:
        k.label(0, 3.55, 0.17, 4.5, 0.55, line, colour)
    for x in (-1.8, 1.8):
        k.solid(x, 0, 0.3, 0.3, 4, name="billboard post")


@prop("street", w=5)
def fence(k, w=6.0, h=1.6, colour="#f4ead2", kind="picket"):
    """Along X. Kinds: picket, wattle, iron."""
    if kind == "picket":
        n = max(2, round(w / 0.36))
        for i in range(n):
            x, e = -w / 2 + w * (i + 0.5) / n, 0.04 * sin(4.1 * i)
            c = shade(colour, (0.0, -0.06, 0.2)[(i * 5) % 3])
            R = roll(0.02 * sin(7.3 * i))
            k.box(x, h / 2 + e / 2, 0, 0.24, h + e, 0.07, c, R=R)
            k.box(x, h + e, 0, 0.17, 0.17, 0.068, c, R=roll(pi / 4))
            _bolts(k, [(x, h * y, 0.04) for y in (0.3, 0.72)], 0.02)
        for y in (0.3, 0.72):
            k.box(0, h * y, -0.07, w, 0.13, 0.07, shade(colour, -0.15))
        for i in range(max(2, round(w / 2.4) + 1)):
            x = -w / 2 + w * i / max(1, round(w / 2.4))
            k.box(x, h * 0.55, -0.13, 0.17, h * 1.1, 0.17, shade(colour, -0.2))
    elif kind == "wattle":
        n = max(3, round(w / 0.7) + 1)
        for j in range(10):
            y = 0.09 + (h - 0.2) * j / 9
            p = [(-w / 2 + w * i / (n - 1), y + 0.03 * sin(3 * i + j), 0.085 * (-1) ** (i + j)) for i in range(n)]
            k.path(p, 0.055 + 0.012 * sin(5 * j), shade("#a9794a", 0.1 * (j % 3) - 0.12), n=7, bend=n < 12)
        for i in range(n):
            t = 0.16 + 0.09 * sin(5 * i)
            k.can(-w / 2 + w * i / (n - 1), 0, 0, 0.055, h + t, DARKWOOD, n=11)
            k.can(-w / 2 + w * i / (n - 1), h + t, 0, 0.045, 0.012, "#e2b983", n=11)
            if i % 4 == 2:  # a clay jug on a post
                x = -w / 2 + w * i / (n - 1)
                k.turn(x, h + t - 0.1, 0, [0.12, 0.2, 0.24, 0.13, 0.1, 0.001], [0, 0.03, 0.2, 0.36, 0.42, 0.42], "#b5653a", n=21, round=False)
                k.turn(x, h + t + 0.09, 0, [0.243, 0.243], [0, 0.03], CREAM, n=21)
    else:
        n = max(2, round(w / 0.32))
        for i in range(n + 1):
            x = -w / 2 + w * i / n
            k.rod((x, 0, 0), (x, h, 0), 0.03, colour, n=8)
            k.turn(x, h - 0.02, 0, [0.03, 0.06, 0.05, 0.001], [0, 0.03, 0.1, 0.24], colour, n=9)
            if i < n:
                _ring(k, x + w / n / 2, h - 0.33, 0, 0.1, 0.016, colour, n=13)
        for y in (0.2, h - 0.2, h - 0.46):
            k.box(0, y, 0, w, 0.06, 0.07, colour)
        for x in (-w / 2, w / 2):
            k.box(x, h * 0.55, 0, 0.16, h * 1.1, 0.16, colour)
            k.ball(x, h * 1.1 + 0.08, 0, 0.12, colour)
    k.solid(0, 0, w, 0.25, h, name="fence")


@prop("street", w=3)
def crosswalk(k, w=4.0, d=3.2):
    """White stripes across a road that runs along X."""
    n = max(2, round(w / 0.8))
    for i in range(n):
        k.box(-w / 2 + w * (i + 0.5) / n, 0.012, 0, 0.42, 0.02, d, "#f3efe6")


@prop("street")
def cone(k, colour="#f2762a"):
    k.soft(0, 0.05, 0, 0.8, 0.1, 0.8, shade(colour, -0.15), e=0.2)
    for x in (-0.3, 0.3):
        for z in (-0.3, 0.3):
            k.box(x, 0.02, z, 0.16, 0.05, 0.16, INK)
    k.turn(0, 0.08, 0, [0.36, 0.35, 0.3, 0.075, 0.06, 0.04, 0.04], [0, 0.03, 0.06, 1.0, 1.02, 1.02, 0.94], colour)
    k.turn(0, 0.42, 0, [0.235, 0.174], [0, 0.25], CREAM, SHINY)
    k.turn(0, 0.78, 0, [0.151, 0.124], [0, 0.11], CREAM, SHINY)
    k.solid(0, 0, 0.6, 0.6, 1, name="cone")


# ---------- nature ----------
@prop("nature")
def tree(k, h=6.5, colour="#5fa544", trunk="#7a4a2c", seed=0, thick=1.0):
    """A round leafy tree. Autumn: colour="#e08a2e"; blossom: "#f4b6c8". thick is the number of loose leaves: 0.3 is enough far away."""
    leaf = 0.055 * h / max(thick, 0.25) ** 0.5
    r = np.random.default_rng(seed)
    k.path([(0, 0, 0), (0.01 * h, 0.05 * h, 0), (0.027 * h, 0.28 * h, 0), (0, 0.6 * h, 0)], [0.07 * h, 0.05 * h, 0.036 * h, 0.022 * h], trunk, n=15, bend=True)
    for i in range(5):  # roots
        a = i * 1.257 + seed
        k.path([(0.03 * h * cos(a), 0.05 * h, 0.03 * h * sin(a)), (0.075 * h * cos(a), 0.012 * h, 0.075 * h * sin(a)), (0.12 * h * cos(a), -0.015 * h, 0.12 * h * sin(a))], [0.024 * h, 0.02 * h, 0.008 * h], trunk)
    for i in range(3):
        a = i * 2.1 + seed
        k.rod((0.02 * h, 0.33 * h, 0), (0.17 * h * cos(a), 0.55 * h, 0.17 * h * sin(a)), 0.016 * h, trunk)
    k.crown(0, 0.7 * h, 0, V(0.25, 0.24, 0.25) * h, shade(colour, -0.1), leaf, 0.5 * thick, seed)
    for i in range(7):
        a = i * 2 * pi / 7 + r.uniform(-0.3, 0.3)
        y = 0.61 + 0.16 * (i % 2) + r.uniform(-0.03, 0.03)
        q = r.uniform(0.135, 0.18) * h
        k.crown(0.2 * h * cos(a), y * h, 0.2 * h * sin(a), (q, 0.88 * q, q), shade(colour, 0.06 - 0.12 * (i % 3) / 2), leaf, thick, 10 * seed + i)
    k.crown(0.05 * h, 0.9 * h, 0, 0.13 * h, shade(colour, 0.1), leaf, thick, seed + 99)
    k.solid(0, 0, 0.11 * h, 0.11 * h, 0.5 * h, name="tree")


@prop("nature", h=7)
def poplar(k, h=9.0, colour="#4c8f45", thick=1.0):
    k.path([(0, 0, 0), (0.02, 0.1 * h, 0), (0, 0.4 * h, 0)], [0.04 * h, 0.028 * h, 0.02 * h], DARKWOOD, bend=True)
    leaf = 0.036 * h / max(thick, 0.25) ** 0.5
    for i, (y, r) in enumerate([(0.2, 0.075), (0.31, 0.105), (0.43, 0.115), (0.55, 0.11), (0.67, 0.092), (0.79, 0.07), (0.9, 0.045)]):
        k.crown(0.012 * h * sin(2.3 * i), y * h, 0.012 * h * cos(2.3 * i), (r * h, 0.095 * h, r * h), shade(colour, 0.08 * (i % 2) - 0.03), leaf, thick, i)
    k.solid(0, 0, 0.6, 0.6, 3, name="poplar")


@prop("nature")
def birch(k, h=7.0, colour="#8fbf4d", seed=0, thick=1.0):
    r = np.random.default_rng(seed + 5)
    k.path([(0, 0, 0), (0.03, 0.06 * h, 0), (0.05, 0.5 * h, 0), (0, 0.9 * h, 0)], [0.032 * h, 0.025 * h, 0.018 * h, 0.006 * h], "#f1ece2", n=15, bend=True)
    for i in range(16):
        a = r.uniform(0, 6.28)
        y = 0.03 + 0.032 * i
        q = 0.024 * h * (1 - 0.35 * y)
        k.soft(0.05 * min(1, 2 * y) + q * sin(a), h * y, q * cos(a), r.uniform(0.1, 0.24), r.uniform(0.03, 0.08), 0.05, INK, R=rot(a), e=0.8, n=9, rows=6)
    for i in range(6):
        a, y = i * 2.4 + 0.4, 0.42 + 0.07 * i
        k.path([(0.04, y * h, 0), (0.05 * h * cos(a), (y + 0.06) * h, 0.05 * h * sin(a)), (0.13 * h * cos(a), (y + 0.07) * h, 0.13 * h * sin(a))], [0.008 * h, 0.006 * h, 0.003 * h], "#d9d0c4", n=7, bend=True)
    leaf = 0.036 * h / max(thick, 0.25) ** 0.5
    for i in range(9):
        a, y = i * 2.4, 0.48 + 0.05 * i
        q = h * (0.15 - 0.01 * i)
        k.crown(0.11 * h * (1.2 - 0.09 * i) * cos(a), y * h, 0.11 * h * (1.2 - 0.09 * i) * sin(a), (q * 0.9, q, q * 0.9), shade(colour, 0.12 * (i % 2)), leaf, 0.8 * thick, 10 * seed + i)
    k.solid(0, 0, 0.5, 0.5, 3, name="birch")


@prop("nature")
def fir(k, h=7.0, colour="#2f7a5a", thick=1.0, seed=0):
    """A summer fir (engine.environments.pine is the snowy one)."""
    k.can(0, 0, 0, 0.035 * h, 0.3 * h, "#6b452e", top=0.028 * h)
    k.turn(0, 0.12 * h, 0, [0.17 * h, 0.001], [0, 0.84 * h], shade(colour, -0.35), LEAF, n=17)
    g = np.random.default_rng(seed)
    tiers = 9 if thick > 0.6 else 6
    for i in range(tiers):
        u = i / (tiers - 1)
        y, r = h * (0.13 + 0.74 * u), h * (0.25 - 0.205 * u)
        n = max(5, int((17 if thick > 0.6 else 10) * (1 - 0.55 * u)))
        for j in range(n):  # drooping boughs, each a ridged leaf with a ragged rim
            a = (j + 0.5 * (i % 2)) * 2 * pi / n + g.uniform(-0.12, 0.12)
            L = r * g.uniform(0.9, 1.1)
            t = np.linspace(0, 1, 6)
            half = 0.62 * r * sin(pi / n) * np.array([1.0, 1.5, 1.25, 1.35, 0.85, 0.0]) + 0.02
            mid = np.stack((L * t * cos(a), y + 0.09 * h * (1 - u * 0.5) * (1 - t) - 0.035 * h * t**2 + 0.02 * h * t**5, L * t * sin(a)), 1)
            side = V(-sin(a), 0, cos(a)) * half[:, None]
            sink = V(0, -0.35, 0) * half[:, None]
            k.sheet(np.stack((mid - side + sink, mid, mid + side + sink), 1), shade(colour, 0.05 * i / 2 + 0.1 * (j % 2) - 0.06), CLOTH)
    k.turn(0, 0.9 * h, 0, [0.03 * h, 0.001], [0, 0.1 * h], shade(colour, 0.15), LEAF, n=9)
    k.solid(0, 0, 0.6, 0.6, 3, name="fir")


@prop("nature")
def palm(k, h=6.5):
    p = [(0.9 * (u**2) * 1.1, h * u, 0) for u in np.linspace(0, 1, 15)]
    k.path(p, np.linspace(0.23, 0.14, 15), "#a87b4f")
    for i in range(1, 15):  # rings left by old leaves
        q = 0.255 - 0.0065 * i
        k.turn(*p[i], [q * 0.8, q * 1.12, q * 0.86], [-0.13, 0.03, 0.06], shade("#a87b4f", 0.1 * (i % 2) - 0.08), R=roll(-0.13 * i / 7), n=17)
    x = p[-1][0]
    for i in range(11):
        a = i * 2 * pi / 11 + 0.2 * (i % 2)
        u = np.linspace(0, 1, 15)
        L, up = 2.7 - 0.3 * (i % 3), 0.75 + 0.5 * (i % 3)
        mid = np.stack((x + L * u * cos(a), h + up * u - (1.4 + up) * u**2.2, L * u * sin(a)), 1)
        k.path(mid, np.linspace(0.05, 0.012, 15), "#8fae4a", n=6)
        side = V(-sin(a), 0, cos(a))
        out = V(cos(a), 0, sin(a))
        for s in (-1, 1):  # separate fingers along the rib
            for j in range(1, 14):
                q = 0.62 * np.sin(pi * np.clip(u[j] * 0.88 + 0.1, 0, 1)) ** 0.6
                tip = mid[j] + side * s * q + out * 0.34 * q + V(0, -0.42 * q, 0)
                w = out * 0.085
                m = (mid[j] + tip) / 2 + V(0, 0.05, 0)
                k.sheet([[mid[j] - w, mid[j] + w], [m - 0.9 * w, m + 0.9 * w], [tip, tip]], shade("#4f9a4a", 0.09 * ((i + j) % 3) - 0.05), CLOTH)
    for i in range(4):
        k.ball(x + 0.22 * cos(1.6 * i), h - 0.16, 0.22 * sin(1.6 * i), (0.17, 0.2, 0.17), DARKWOOD)
    k.solid(0, 0, 0.5, 0.5, 3, name="palm")


@prop("nature")
def bush(k, colour="#5fa544", berries=None, seed=0):
    r = np.random.default_rng(seed)
    for i in range(6):
        a = i * 1.05
        q = r.uniform(0.42, 0.6)
        k.crown(0.55 * cos(a), 0.42 + 0.12 * (i % 2), 0.42 * sin(a), (q, 0.9 * q, q), shade(colour, 0.08 * (i % 2)), 0.25, 1.0, seed + i)
    k.crown(0, 0.85, 0, 0.55, shade(colour, 0.08), 0.25, 1.0, seed + 7)
    for i in range(4):
        k.rod((0, 0, 0), (0.4 * cos(1.6 * i), 0.4, 0.4 * sin(1.6 * i)), 0.035, DARKWOOD, n=7)
    if berries:
        for i in range(22):
            a, y = i * 2.4, 0.36 + 0.045 * i
            q = 1.12 - 0.035 * i
            k.ball(q * cos(a), y, 0.88 * q * sin(a), 0.075, berries, SHINY, n=11, rows=8)
    k.solid(0, 0, 1.7, 1.5, 1.1, name="bush")


@prop("nature", w=4)
def hedge(k, w=6.0, h=1.5, colour="#4c8f45"):
    k.soft(0, h * 0.48, 0, w, h * 0.92, 0.88, shade(colour, -0.2), LEAF, e=0.2, n=33, rows=13)
    n = max(2, round(w / 0.62))
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n
        for j, y in enumerate((0.27, 0.62, 0.86)):
            c = shade(colour, (0.0, 0.08, -0.05)[(i + j) % 3])
            k.leaves(x, y * h, 0.05 * sin(3 * i + j), (0.4, 0.3 * h / 1.5, 0.52), c, 52, 0.24, 9 * i + j)
    k.solid(0, 0, w, 0.95, h, name="hedge")


@prop("nature")
def flowers(k, colours=(RED, GOLD, "#f4b6c8", "#8d63c9"), n=12, w=2.0, d=1.0, seed=0):
    r = np.random.default_rng(seed)
    for i in range(n):
        x, z, h = r.uniform(-w / 2, w / 2), r.uniform(-d / 2, d / 2), r.uniform(0.38, 0.7)
        c = colours[i % len(colours)]
        e, b = r.uniform(-0.08, 0.08), r.uniform(0, 6.28)
        k.path([(x - e, 0, z), (x - 0.2 * e, 0.5 * h, z), (x, h, z)], 0.02, "#4f8f3d", n=6)
        for s in (-1, 1):
            q = k.sub(x - 0.4 * e, h * (0.18 + 0.1 * s), z, b + pi / 2 * s)
            q.sheet([[(0, 0, 0), (0, 0, 0)], [(-0.045, 0.13, 0.09), (0.045, 0.13, 0.09)], [(-0.035, 0.18, 0.19), (0.035, 0.18, 0.19)], [(0, 0.14, 0.28), (0, 0.14, 0.28)]], "#5fa544", CLOTH)
        q = k.sub(x, h + 0.02, z, R=rot(0.5 * sin(3.1 * i)) @ tilt(0.35 * cos(1.7 * i) - 0.1))
        for j in range(7):
            a = j * 2 * pi / 7
            q.ball(0.095 * cos(a), 0.095 * sin(a), 0.012 * (j % 2), (0.078, 0.046, 0.022), shade(c, 0.12 * (j % 2)), R=roll(a), n=9, rows=6)
        q.ball(0, 0, 0.03, (0.055, 0.055, 0.035), GOLD if c != GOLD else DARKWOOD, n=9, rows=7)
    if n >= 5 and w > 1.5:
        for i in range(int(3 * n)):
            a, H = r.uniform(0, 6.28), r.uniform(0.2, 0.42)
            x, z = r.uniform(-w / 2, w / 2), r.uniform(-d / 2, d / 2)
            k.turn(x, 0, z, [0.03, 0.024, 0.001], [0, 0.5 * H, H], shade("#5fa544", 0.12 * (i % 3) - 0.1), R=rot(a) @ tilt(0.35), n=5)


@prop("nature")
def sunflower(k, h=2.7, face=0.0):
    k.path([(0, 0, 0), (0.05, 0.6 * h, 0), (0, h, 0.02)], [0.06, 0.05, 0.045], "#5b9140", n=9, bend=True)
    for i, y in enumerate((0.22, 0.36, 0.5, 0.64, 0.76)):
        q = k.sub(0.03, y * h, 0, 2.2 * i + 0.9)
        L = 0.62 - 0.07 * i
        q.rod((0, 0, 0), (0, 0.1, 0.16), 0.018, "#5b9140", n=6)
        rows = [[(-s * L * 0.42, 0.1 + b - 0.04, 0.12 + L * u), (0, 0.1 + b, 0.12 + L * u), (s * L * 0.42, 0.1 + b - 0.04, 0.12 + L * u)] for u, s, b in ((0, 0.25, 0), (0.25, 1, 0.07), (0.5, 0.85, 0.07), (0.8, 0.45, -0.03), (1, 0.0, -0.16))]
        q.sheet(rows, shade("#5fa544", 0.08 * (i % 2)), CLOTH)
    q = k.sub(0, h, 0.05, face, R=rot(face) @ tilt(0.12))
    q.ball(0, 0, -0.03, (0.36, 0.36, 0.09), "#5b9140", n=17, rows=9)
    for j in range(34):
        a, back = j * 2 * pi / 34, j % 2
        q.ball((0.44 + 0.03 * back) * cos(a), (0.44 + 0.03 * back) * sin(a), 0.02 - 0.035 * back, (0.2, 0.055, 0.022), shade(GOLD, -0.12 if back else 0.1), R=roll(a), n=9, rows=6)
    q.ball(0, 0, 0.02, (0.34, 0.34, 0.11), "#5a3420")
    for i in range(46):  # seeds in a spiral
        a, r = i * 2.4, 0.045 * (i + 0.6) ** 0.5
        q.ball(r * cos(a), r * sin(a), 0.02 + 0.11 * (1 - (r / 0.34) ** 2) ** 0.5, 0.022, "#8a5a2e" if i > 20 else "#3a2318", n=6, rows=5)


@prop("nature")
def tuft(k, colour="#6fae45", h=0.6, seed=0):
    r = np.random.default_rng(seed)
    for i in range(20):
        a, q = i * 2.4, r.uniform(0.5, 1) * h
        x, z = 0.02 * i**0.7 * cos(a), 0.02 * i**0.7 * sin(a)
        b = r.uniform(0.15, 0.45) * q
        w = 0.032
        rows = [[(x + (b * u * u) * cos(a) - s * w * sin(a) * e, q * u, z + (b * u * u) * sin(a) + s * w * cos(a) * e) for s in (-1, 0, 1)] for u, e in ((0, 1), (0.35, 0.95), (0.7, 0.65), (1, 0.02))]
        k.sheet(rows, shade(colour, 0.12 * (i % 3) - 0.1), CLOTH)


@prop("nature")
def mushroom(k, colour=RED, h=0.8):
    k.turn(0, 0, 0, [0.001, 0.13 * h, 0.18 * h, 0.13 * h, 0.12 * h], [0, 0, 0.1 * h, 0.3 * h, 0.7 * h], CREAM, round=True)
    k.turn(0, 0.44 * h, 0, [0.12 * h, 0.21 * h, 0.23 * h, 0.13 * h], [0.09 * h, 0.03 * h, 0, 0.1 * h], shade(CREAM, 0.4), CLOTH, n=29)  # a skirt
    k.turn(0, 0.58 * h, 0, [0.001, 0.47 * h, 0.5 * h, 0.4 * h, 0.2 * h, 0.001], [0.06 * h, 0, 0.07 * h, 0.27 * h, 0.4 * h, 0.43 * h], colour, SHINY, round=True, n=33)
    for i in range(22):  # gills
        a = i * 2 * pi / 22
        k.rod((0.12 * h * cos(a), 0.625 * h, 0.12 * h * sin(a)), (0.44 * h * cos(a), 0.585 * h, 0.44 * h * sin(a)), 0.012 * h, "#e8d6b4", n=4)
    for i in range(15):
        a = i * 2.4
        q = 0.46 - 0.028 * i
        k.ball(q * h * cos(a), float(np.interp(q, [0, 0.2, 0.4, 0.5], [1.01, 0.99, 0.87, 0.66])) * h, q * h * sin(a), (0.035 + 0.03 * (i % 3) / 2) * h, CREAM, n=9, rows=7)
    for i in range(6):
        k.turn(0.2 * h * cos(i), 0, 0.2 * h * sin(i), [0.025, 0.001], [0, 0.3 * h], "#5fa544", R=rot(i) @ tilt(0.4), n=5)


@prop("nature")
def rock(k, r=0.9, colour="#9a9aa6", seed=0):
    g = np.random.default_rng(seed)
    for i in range(3):
        q = r * (1 - 0.27 * i)
        # A faceted boulder: a rough ball cut by random planes.
        n, m = 25, 17
        p = roundmesh(n, m)
        p = p / np.linalg.norm(p, axis=2, keepdims=True)
        R = np.ones(p.shape[:2])
        for _ in range(16):
            c = g.normal(size=3)
            c /= np.linalg.norm(c)
            d = p @ c
            R = np.where(d > 1e-3, np.minimum(R, g.uniform(0.74, 0.94) / np.maximum(d, 1e-3)), R)
        p = p * R[..., None] * V(q, 0.62 * q, 0.82 * q)
        o = k.at(0.7 * r * i * (-1) ** i, 0.42 * q, 0.15 * i)
        k.m.add(p * k.s @ (k.R @ rot(g.uniform(0, 3)) @ roll(g.uniform(-0.2, 0.2))).T + o, 80, _ink(shade(colour, 0.05 * i)), uv=p)
    k.leaves(-0.35 * r, 0.72 * r, 0.1 * r, (0.5 * r, 0.16 * r, 0.4 * r), "#7fae48", 40, 0.12 * r, seed)  # moss
    for i in range(9):
        a = i * 0.7
        k.turn(1.05 * r * cos(a), 0, 0.8 * r * sin(a), [0.03, 0.001], [0, 0.32], shade("#6fae45", 0.1 * (i % 2)), R=rot(a) @ tilt(0.3), n=5)
    k.solid(0, 0, 1.7 * r, 1.4 * r, 0.8 * r, name="rock")


@prop("nature")
def log(k, w=3.0):
    """Lies along X. People can sit on it, seat height 0.75."""
    k.turn(-w / 2, 0.38, 0, [0.34, 0.37, 0.37, 0.34], [0, 0.03, w - 0.03, w], DARKWOOD, R=roll(-pi / 2))
    for i in range(16):  # ridges of bark
        a = i * 2 * pi / 16
        p = [(-w / 2 + 0.05 + (w - 0.1) * u, 0.38 + 0.372 * cos(a + 0.05 * sin(7 * u + i)), 0.372 * sin(a + 0.05 * sin(7 * u + i))) for u in np.linspace(0, 1, 9)]
        k.path(p, 0.022, shade(DARKWOOD, -0.15 if i % 2 else 0.1), n=5)
    for s in (-1, 1):
        for j, c in enumerate(("#e2b983", "#c99a60", "#ecc894", "#c99a60", "#e2b983")):
            r = 0.34 - 0.065 * j
            k.turn(s * (w / 2 + 0.004 * j), 0.38, 0, [0.001, r, r, 0.001], [0, 0, 0.012, 0.012], c, R=roll(-pi / 2 * s), n=29)
    k.path([(w * 0.2, 0.6, 0), (w * 0.24, 0.9, 0.05), (w * 0.3, 1.1, 0.1)], [0.1, 0.08, 0.06], DARKWOOD, bend=True)
    k.leaves(w * 0.3, 1.13, 0.1, 0.12, "#5fa544", 7, 0.22)
    k.leaves(-w * 0.25, 0.6, 0.12, (0.5, 0.15, 0.26), "#7fae48", 46, 0.11)
    for i in range(3):
        mushroom(k.m, k.at(w * (0.05 + 0.05 * i), 0.0, 0.46 + 0.04 * i), i, k.s, colour="#c9743a", h=0.2 + 0.06 * i)
    k.solid(0, 0, w, 0.76, 0.74, name="log")


@prop("nature")
def stump(k):
    """Seat height 0.85."""
    k.turn(0, 0, 0, [0.001, 0.62, 0.5, 0.47, 0.44, 0.001], [0, 0, 0.25, 0.81, 0.85, 0.85], DARKWOOD)
    for i in range(14):
        a = i * 2 * pi / 14
        root = 0.62 + 0.24 * (i % 3 == 0)
        k.path([(0.47 * cos(a), 0.8, 0.47 * sin(a)), (0.49 * cos(a), 0.3, 0.49 * sin(a)), (root * cos(a), 0.02, root * sin(a))], [0.045, 0.06, 0.05 + 0.05 * (i % 3 == 0)], shade(DARKWOOD, 0.1 * (i % 2) - 0.08), n=7, bend=True)
    for j, c in enumerate(("#e2b983", "#c99a60", "#ecc894", "#c99a60", "#e2b983", "#b5803f")):
        k.can(0, 0.838 + 0.004 * j, 0, 0.43 - 0.072 * j, 0.012, c)
    k.box(0.15, 0.862, 0.2, 0.02, 0.006, 0.34, "#8a5a2e", R=rot(0.6))
    k.leaves(-0.4, 0.35, 0.35, (0.16, 0.3, 0.16), "#7fae48", 30, 0.1)
    k.solid(0, 0, 0.95, 0.95, 0.84, name="stump")


@prop("nature")
def campfire(k, t=0.0):
    k.can(0, 0, 0, 0.66, 0.05, "#3a3136")
    for i in range(11):
        a = i * 2 * pi / 11
        k.soft(0.74 * cos(a), 0.12, 0.74 * sin(a), 0.4 + 0.05 * (i % 2), 0.28 + 0.06 * (i % 3), 0.34, shade("#9a9aa6", 0.12 * (i % 3) - 0.14), R=rot(a) @ roll(0.2 * sin(i)), e=0.6, n=13, rows=9)
    for i in range(6):
        a = i * pi / 3 + 0.4
        k.rod((0.55 * cos(a), 0.09, 0.55 * sin(a)), (-0.08 * cos(a), 0.62, -0.08 * sin(a)), 0.08, DARKWOOD)
        k.can(0.55 * cos(a), 0.09, 0.55 * sin(a), 0.07, 0.012, "#e2b983", R=rot(-a) @ roll(0.85), n=13)
        k.ball(0.28 * cos(a + 0.5), 0.09, 0.28 * sin(a + 0.5), (0.1, 0.06, 0.08), "#ff6a2a", GLOW, n=9, rows=7)
    for i in range(13):
        ring = 0 if i < 6 else 1 if i < 10 else 2
        a, q = i * 2.4, (0.3, 0.2, 0.09)[ring]
        h = ((0.7, 1.0, 1.15)[ring] + 0.3 * (i % 2)) * (1 + 0.14 * sin(t * 13 + i * 2))
        sway = 0.06 * sin(t * 9 + i)
        x, z = q * cos(a), q * sin(a)
        c = ("#ff5a1f", "#ff9a2a", "#ffd64e")[ring]
        k.path([(x, 0.16, z), (x + sway, 0.16 + 0.35 * h, z), (x * 0.6 - sway, 0.16 + 0.7 * h, z * 0.6), (x * 0.4 + 2 * sway, 0.16 + h, z * 0.4)], [0.09, 0.16, 0.09, 0.012], c, GLOW, n=11, bend=True)
    for i in range(5):
        u = (0.5 * t + 0.2 * i) % 1
        k.ball(0.25 * sin(5 * i + 3 * u), 1.1 + 1.2 * u, 0.2 * cos(4 * i), 0.03 * (1 - u) + 0.004, "#ffc93e", GLOW, n=6, rows=5)
    k.solid(0, 0, 1.6, 1.6, 0.6, name="campfire")


@prop("nature")
def tent(k, colour="#f2762a"):
    """Opens to +Z, 3 wide."""
    z = np.linspace(-1.7, 1.7, 9)
    for d in (-1, 1):
        rows = [[(d * 1.6 * u, 2.3 * (1 - u) - 0.1 * sin(pi * u), q + 0.0 * u) for q in z] for u in np.linspace(0, 1, 7)]
        k.sheet(rows, colour, CLOTH)
        for q in (-1.7, 0, 1.7):  # seams
            k.path([(d * (1.6 * u + 0.012), 2.31 * (1 - u) - 0.1 * sin(pi * u), q) for u in np.linspace(0, 1, 7)], 0.022, CREAM, n=6)
        rows = [[(x0 * d, y, z0), (x1 * d, y, z1)] for x0, x1, y, z0, z1 in ((0, 0.02, 2.28, 1.67, 1.67), (0.24, 0.42, 1.6, 1.72, 1.7), (0.62, 0.86, 0.95, 1.8, 1.7), (0.78, 1.16, 0.55, 1.86, 1.7), (0.95, 1.55, 0, 1.95, 1.68))]
        k.sheet(rows, shade(colour, 0.25), CLOTH)
        k.can(d * 0.8, 0.72, 1.8, 0.07, 0.12, CREAM, n=11)
        for q in (-1.7, 1.7):  # guy ropes and pegs
            k.rod((d * 0.8, 1.1, q), (d * 2.2, 0.05, q * 1.35), 0.014, CREAM, n=5)
            k.rod((d * 2.2, 0, q * 1.35), (d * 2.27, 0.2, q * 1.35), 0.03, WOOD)
        k.box(d * 1.62, 0.04, 0, 0.09, 0.08, 3.4, shade(colour, -0.3))
        k.rod((0, 2.36, 1.72 * d), (1.0 * 0, 0.05, 3.3 * d), 0.012, CREAM, n=5) if d < 0 else None
    k.sheet([[(0, 2.3, -1.68), (0, 2.3, -1.68)], [(-1.6, 0, -1.68), (1.6, 0, -1.68)]], shade(colour, -0.2), CLOTH)
    k.box(0, 0.03, 0, 3.0, 0.05, 3.3, "#5a4a63")
    k.soft(0.35, 0.16, 0.3, 0.8, 0.22, 2.3, BLUE, CLOTH, e=0.4)  # a sleeping bag
    k.soft(0.35, 0.24, -0.75, 0.7, 0.2, 0.4, CREAM, CLOTH, e=0.55)
    k.rod((0, 0, 1.72), (0, 2.42, 1.72), 0.04, WOOD)
    k.ball(0, 2.46, 1.72, 0.06, GOLD, SHINY, n=11, rows=8)
    k.solid(0, 0, 3.1, 3.3, 2, name="tent")


@prop("nature")
def cloud(k, s=1.0, colour="#ffffff"):
    for x, y, r in [(-1.5, 0, 0.8), (-0.6, 0.45, 1.05), (0.6, 0.3, 1.15), (1.6, 0, 0.75), (0, -0.1, 1.0)]:
        k.ball(x * s, y * s, 0, V(r, 0.8 * r, 0.7 * r) * s, colour)


# ---------- village ----------
@prop("village")
def hut(k, walls="#fbf4e6", roof="#d9b061", trim=BLUE, w=6.0):
    """A whitewashed Ukrainian hut, thatched, with painted shutters. The door faces +Z."""
    d = 4.4
    k.box(0, 1.7, 0, w, 3.4, d, walls, PLASTER)
    k.box(0, 0.2, 0, w + 0.2, 0.4, d + 0.2, trim)
    k.box(0, 0.42, 0, w + 0.1, 0.06, d + 0.1, shade(trim, 0.35))
    for i in range(int(w / 0.9)):  # beam ends under the eaves
        k.rod((-w / 2 + 0.4 + 0.9 * i, 3.2, d / 2 - 0.2), (-w / 2 + 0.4 + 0.9 * i, 3.2, d / 2 + 0.75), 0.09, DARKWOOD)
    # Thatch in five layers: a body, then a ragged fringe of straw along every lower edge.
    for j in range(5):
        u = j / 5
        y, q = 3.2 + 2.6 * u, 1 - 0.78 * u
        W, D, c = (w + 1.7) * (1 - 0.42 * u), (d + 1.9) * q, shade(roof, 0.05 * (j % 2) - 0.03 * j)
        k.soft(0, y + 0.2, 0, W, 0.78, D, c, CLOTH, e=0.3, n=37, rows=13)
        g = np.random.default_rng(j)
        n = int(W / 0.13)
        for z in (-1, 1):
            for i in range(n):
                x = -W / 2 * 0.96 + W * 0.96 * (i + 0.5) / n
                L = g.uniform(0.32, 0.5)
                k.rod((x, y + 0.3, z * (D / 2 - 0.1)), (x + g.uniform(-0.05, 0.05), y + 0.3 - L, z * (D / 2 + 0.06)), 0.05, shade(c, 0.04 * float(g.integers(-4, 5))), CLOTH, n=5)
        for x in (-1, 1):
            for i in range(int(D / 0.16)):
                z = -D / 2 * 0.94 + D * 0.94 * (i + 0.5) / int(D / 0.16)
                k.rod((x * (W / 2 - 0.1), y + 0.3, z), (x * (W / 2 + 0.06), y - g.uniform(0.04, 0.2), z), 0.05, shade(c, 0.04 * float(g.integers(-4, 5))), CLOTH, n=5)
    k.soft(0, 6.0, 0, (w + 1.7) * 0.6, 0.34, 0.5, shade(roof, -0.25), CLOTH)
    for i in range(7):  # crossed poles on the ridge
        x = (i - 3) * (w + 1.7) * 0.085
        for s in (-1, 1):
            k.rod((x, 5.75, 0.42 * s), (x, 6.42, -0.16 * s), 0.045, DARKWOOD)
    k.box(1.6, 5.9, -0.6, 0.7, 1.7, 0.7, walls, PLASTER)
    k.box(1.6, 6.75, -0.6, 0.86, 0.16, 0.86, trim)
    k.box(1.6, 6.86, -0.6, 0.5, 0.1, 0.5, INK)
    # The door: boards, straps, a porch roof on carved posts, a mat, a horseshoe.
    _slats(k, 0, 1.5, d / 2 + 0.05, 1.46, 2.95, 5, DARKWOOD, 0.02, 0.1)
    for y in (0.8, 2.3):
        k.box(-0.1, y, d / 2 + 0.12, 1.1, 0.12, 0.04, IRON)
        _bolts(k, [(-0.55 + 0.3 * i, y, d / 2 + 0.15) for i in range(4)], 0.03)
    for x in (-0.84, 0.84):
        k.box(x, 1.55, d / 2 + 0.05, 0.2, 3.1, 0.24, trim)
        for y in (0.9, 1.6, 2.3):
            k.ball(x, y, d / 2 + 0.18, (0.06, 0.06, 0.03), CREAM, n=9, rows=7)
    k.box(0, 3.1, d / 2 + 0.05, 1.9, 0.2, 0.24, trim)
    _ring(k, 0, 2.78, d / 2 + 0.14, 0.13, 0.028, "#8f939f", SHINY, 13, pi - 0.5, 2 * pi + 0.5)
    k.ball(0.5, 1.5, d / 2 + 0.15, 0.075, GOLD, SHINY)
    for x in (-w * 0.33, w * 0.33):
        z = d / 2
        k.box(x, 1.95, z + 0.02, 0.98, 1.08, 0.08, "#31486b", GLASS)
        for s in (-1, 1):
            k.box(x + s * 0.52, 1.95, z + 0.07, 0.13, 1.3, 0.16, trim)
            k.box(x, 1.95 + s * 0.58, z + 0.07, 1.16, 0.13, 0.16, trim)
            u = np.linspace(0, 1, 9)
            k.sheet([np.stack((x + s * (0.45 - q * u), np.full(9, y), z + 0.07 + 0.012 * np.sin(u * 16)), 1) for q, y in ((0.4, 2.44), (0.3, 2.0), (0.16, 1.5))], CREAM, CLOTH)
            for i in range(3):
                k.rod((x + s * (0.2 + 0.09 * i), 2.38 - 0.24 * i, z + 0.092), (x + s * (0.2 + 0.09 * i) + 0.05, 2.33 - 0.24 * i, z + 0.092), 0.014, RED, n=5)
            a = x + s * 0.8
            k.box(a, 1.95, z + 0.07, 0.4, 1.26, 0.08, shade(trim, 0.15))
            for y in (1.62, 2.28):
                k.box(a, y, z + 0.12, 0.28, 0.5, 0.03, shade(trim, 0.32))
                for j in range(5):
                    b = j * 2 * pi / 5
                    k.ball(a + 0.065 * cos(b), y + 0.065 * sin(b), z + 0.14, (0.045, 0.045, 0.015), RED, n=8, rows=6)
                k.ball(a, y, z + 0.145, (0.035, 0.035, 0.02), GOLD, n=8, rows=6)
        k.box(x, 1.95, z + 0.09, 0.06, 1.05, 0.05, CREAM)
        k.box(x, 2.08, z + 0.09, 0.95, 0.06, 0.05, CREAM)
        k.box(x, 2.66, z + 0.1, 1.36, 0.12, 0.26, trim)
        k.box(x, 2.78, z + 0.09, 0.8, 0.12, 0.18, trim)
        k.box(x, 1.24, z + 0.16, 1.2, 0.2, 0.32, WOOD)
        flowers(k.m, k.at(x, 1.3, z + 0.17), 0, k.s * 0.7, n=8, w=1.45, d=0.2)
    k.box(0, 0.12, d / 2 + 0.5, 2.0, 0.24, 0.9, "#a9a3a6", BRICK)
    k.box(0, 0.25, d / 2 + 0.55, 1.0, 0.03, 0.5, RED, CLOTH)
    k.solid(0, 0, w, d, 6, name="hut")


def _pail(k, x, y, z, r, h, colour, fill=None):
    """A bucket: staves in wood, a rolled rim in metal."""
    k.turn(x, y, z, [0.001, 0.72 * r, r, 0.93 * r, 0.66 * r, 0.001], [0, 0, h, h, 0.05, 0.05], colour, SHINY)
    k.turn(x, y + h - 0.03, z, [r, 1.07 * r, 1.07 * r, 0.95 * r], [0, 0, 0.05, 0.05], IRON, SHINY)
    k.turn(x, y + 0.22 * h, z, [0.77 * r, 0.82 * r, 0.84 * r, 0.8 * r], [0, 0, 0.05, 0.05], IRON, SHINY)
    for s in (-1, 1):
        k.ball(x + s * r, y + 0.93 * h, z, 0.045, IRON, SHINY, n=9, rows=7)
    if fill:
        k.can(x, y + 0.84 * h, z, 0.92 * r, 0.02, fill, WATER)


@prop("village")
def well(k, t=None):
    """A log well with a roof and a bucket."""
    for y in range(4):
        for i in range(4):
            K = k.sub(0, 0, 0, i * pi / 2)
            Y = 0.17 + 0.3 * y + 0.08 * (i % 2)
            K.rod((-0.95, Y, 0.72), (0.95, Y, 0.72), 0.15, shade(WOOD, -0.1 * (y % 2)), n=17)
            for s in (-1, 1):
                for j, c in enumerate(("#e2b983", "#c99a60", "#e2b983")):
                    K.can(s * (0.95 + 0.004 * j), Y, 0.72, 0.125 - 0.04 * j, 0.008, c, R=roll(-pi / 2 * s), n=17)
    k.can(0, 1.0, 0, 0.66, 0.02, "#26476e", WATER)
    for x in (-0.82, 0.82):
        k.box(x, 1.75, 0, 0.17, 2.6, 0.17, DARKWOOD)
        for d in (-1, 1):
            k.rod((x, 2.35, 0), (x, 2.95, 0.55 * d), 0.055, DARKWOOD)
        k.box(x, 2.25, 0, 0.23, 0.3, 0.23, IRON)
    k.rod((-0.95, 2.25, 0), (1.2, 2.25, 0), 0.1, WOOD, n=17)
    k.path([(-0.22 + 0.44 * u, 2.25 + 0.115 * cos(50 * u), 0.115 * sin(50 * u)) for u in np.linspace(0, 1, 56)], 0.02, CREAM, n=5)
    k.path([(1.2, 2.25, 0), (1.27, 2.2, 0), (1.27, 1.9, 0), (1.32, 1.88, 0), (1.4, 1.88, 0)], 0.04, IRON)
    k.rod((1.38, 1.88, 0), (1.62, 1.88, 0), 0.06, DARKWOOD)
    for d in (-1, 1):  # shingles in rows
        q = k.sub(0, 3.15, 0.45 * d, R=tilt(0.72 * d))
        q.box(0, -0.03, 0, 2.3, 0.06, 1.2, DARKWOOD)
        for j in range(5):
            for i in range(11):
                x = -1.1 + 0.22 * i + 0.11 * (j % 2) - 0.05
                q.box(x, 0.05, d * (-0.5 + 0.25 * j), 0.205, 0.05, 0.32, shade("#c9543a", 0.07 * ((i * 3 + j) % 4) - 0.12), R=tilt(0.13 * d))
    k.rod((-1.2, 3.56, 0), (1.2, 3.56, 0), 0.09, DARKWOOD)
    drop = 0.25 if t is None else 0.25 + 0.2 * sin(t)
    k.rod((0, 2.2, 0), (0, 2.1 - drop, 0), 0.022, CREAM, n=6)
    k.path([(0.24 * cos(a), 1.94 - drop + 0.17 * sin(a), 0) for a in np.linspace(0, pi, 11)], 0.018, IRON, n=6)
    _pail(k, 0, 1.53 - drop, 0, 0.27, 0.42, WOOD)
    for i in range(7):  # stones and grass at the foot
        a = i * 0.9
        k.soft(1.12 * cos(a), 0.06, 1.12 * sin(a), 0.3, 0.2, 0.24, shade("#9a9aa6", 0.1 * (i % 3) - 0.1), R=rot(a), e=0.65, n=9, rows=7)
    k.solid(0, 0, 1.9, 1.9, 1.4, name="well")


@prop("village")
def windmill(k, t=0.0, h=8.0):
    """The sails turn with t."""
    k.turn(0, 0, 0, [2.05, 2.05, 1.95], [0, 0.5, 0.55], "#a39b98", BRICK, n=9)
    k.turn(0, 0.4, 0, [1.88, 1.35, 1.2], [0, 0.65 * h - 0.4, 0.72 * h - 0.4], "#d8b27c", PLANKS, n=9)
    for y, r in ((0.3 * h, 1.72), (0.66 * h, 1.42)):
        k.turn(0, y, 0, [r, r + 0.09, r + 0.09, r], [0, 0, 0.12, 0.12], DARKWOOD, n=9)
    k.turn(0, 0.72 * h, 0, [1.35, 1.62, 1.6, 0.9, 0.001], [-0.05, 0, 0.08, 0.17 * h, 0.27 * h], "#b9473a", TILES, n=9)
    k.ball(0, 0.995 * h, 0, 0.14, GOLD, SHINY)
    k.rod((0, h, 0), (0, h + 0.55, 0), 0.025, IRON)
    k.box(0.2, h + 0.5, 0, 0.5, 0.14, 0.03, IRON)
    _slats(k, 0, 1.55, 1.72, 1.2, 2.5, 5, DARKWOOD, 0.02, 0.2)
    for s in (-1, 1):
        k.box(0.68 * s, 1.55, 1.74, 0.17, 2.7, 0.3, CREAM)
        k.box(0.42 * s, 0.5 * h, 1.45, 0.1, 0.95, 0.2, CREAM)
    k.box(0, 2.92, 1.74, 1.55, 0.18, 0.34, CREAM)
    for i in range(3):
        k.box(0, 0.08 + 0.15 * i, 2.35 - 0.24 * i, 1.6, 0.16, 0.5, "#a39b98")
    k.box(0, 0.5 * h, 1.4, 0.7, 0.8, 0.2, "#31486b", GLASS)
    k.box(0, 0.5 * h, 1.5, 0.06, 0.8, 0.06, CREAM)
    for s in (-1, 1):
        k.box(0, 0.5 * h + 0.44 * s, 1.46, 0.95, 0.1, 0.2, CREAM)
    k.rod((0, 0.76 * h, 0.6), (0, 0.76 * h, 2.0), 0.14, DARKWOOD)
    k.ball(0, 0.76 * h, 2.03, 0.2, IRON, SHINY)
    for i in range(4):
        q = k.sub(0, 0.76 * h, 1.9, R=roll(t * 0.8 + i * pi / 2))
        q.box(0, 0.23 * h, 0, 0.13, 0.46 * h, 0.1, DARKWOOD)
        for j in range(9):
            q.box(0.36, (0.1 + 0.0425 * j) * h, 0, 0.74, 0.05, 0.05, WOOD)
        for x in (0.38, 0.72):
            q.box(x, 0.27 * h, 0.03, 0.045, 0.36 * h, 0.04, WOOD)
        u = np.linspace(0, 1, 9)
        q.sheet([[(x, (0.1 + 0.34 * v) * h, -0.04 - b * sin(pi * v)) for v in u] for x, b in ((0.06, 0.0), (0.38, 0.12), (0.71, 0.0))], CREAM, CLOTH)
    k.solid(0, 0, 3.4, 3.4, h, name="windmill")


@prop("village")
def haystack(k, h=2.6, colour="#e2bd5c"):
    k.turn(0, 0, 0, [0.001, 0.62 * h, 0.66 * h, 0.55 * h, 0.3 * h, 0.05 * h, 0.001], [0, 0, 0.2 * h, 0.55 * h, 0.85 * h, h, 1.01 * h], shade(colour, -0.1), CLOTH, n=33, round=True)
    g = np.random.default_rng(2)
    for i in range(420):  # straw all over
        a, y = i * 2.399963, 0.02 + 0.93 * (i / 420) ** 1.15
        r = float(np.interp(y, [0, 0.2, 0.55, 0.85, 1.0], [0.62, 0.66, 0.55, 0.3, 0.05])) + 0.004
        L = g.uniform(0.09, 0.17)
        b = a + g.uniform(-0.12, 0.12)
        r2 = float(np.interp(max(0, y - L), [0, 0.2, 0.55, 0.85, 1.0], [0.62, 0.66, 0.55, 0.3, 0.05])) + g.uniform(0.012, 0.05)
        k.rod((r * h * cos(a), y * h, r * h * sin(a)), (r2 * h * cos(b), max(0.01, y - L) * h, r2 * h * sin(b)), 0.017 * h / 2.6 + 0.004, shade(colour, 0.04 * float(g.integers(-5, 7))), CLOTH, n=4)
    k.rod((0, 0.9 * h, 0), (0, 1.2 * h, 0), 0.05, DARKWOOD)
    for i in range(3):  # a fork left leaning on it
        k.path([(0.5 * h + 0.06, 0.55 * h, 0.35 * h + 0.09 * (i - 1)), (0.46 * h, 0.72 * h, 0.33 * h + 0.09 * (i - 1))], 0.016, IRON, n=6)
    k.rod((0.72 * h, 0, 0.45 * h), (0.5 * h + 0.06, 0.55 * h, 0.35 * h), 0.035, WOOD)
    k.rod((0.5 * h + 0.06, 0.55 * h, 0.35 * h - 0.1), (0.5 * h + 0.06, 0.55 * h, 0.35 * h + 0.1), 0.024, IRON)
    k.solid(0, 0, 1.2 * h, 1.2 * h, 0.8 * h, name="haystack")


@prop("village")
def scarecrow(k):
    straw = "#e2bd5c"
    k.rod((0, 0, 0), (0, 2.6, 0), 0.07, DARKWOOD)
    k.rod((-1.15, 1.9, 0), (1.15, 1.9, 0), 0.06, DARKWOOD)
    k.turn(0, 0.88, 0, [0.5, 0.42, 0.4, 0.38, 0.2, 0.001], [0, 0.25, 0.6, 0.95, 1.18, 1.2], "#c9543a", CLOTH, depth=0.6)
    for j in range(3):  # a checked shirt
        k.turn(0, 1.05 + 0.32 * j, 0, [0.425 - 0.02 * j, 0.42 - 0.02 * j], [0, 0.07], shade("#c9543a", -0.3), CLOTH, depth=0.6)
    for i in range(4):
        k.ball(0, 1.15 + 0.22 * i, 0.26 - 0.01 * i, (0.04, 0.04, 0.02), CREAM, n=9, rows=7)
    for d in (-1, 1):
        k.path([(0.28 * d, 1.92, 0), (0.7 * d, 1.88, 0), (1.05 * d, 1.86, 0)], [0.19, 0.16, 0.18], "#c9543a", CLOTH, bend=True)
        for i in range(9):
            a = i * 0.7
            k.rod((1.02 * d, 1.87, 0), (1.32 * d, 1.87 + 0.15 * cos(a), 0.15 * sin(a)), 0.02, shade(straw, 0.08 * (i % 3) - 0.08), n=5)
        for i in range(2):
            k.rod((0.13 * d - 0.045, 2.68 + 0.09 * i, 0.345), (0.13 * d + 0.045, 2.77 - 0.09 * i, 0.345), 0.018, INK, n=6)
        k.path([(0.2 * d, 2.02, 0.2), (0.17 * d, 1.5, 0.27), (0.22 * d, 0.95, 0.31)], 0.045, BLUE, CLOTH)
    k.turn(0, 0.5, 0, [0.44, 0.4], [0, 0.45], BLUE, CLOTH, depth=0.62)
    for i in range(26):
        a = i * 2 * pi / 26
        k.rod((0.36 * cos(a), 0.62, 0.22 * sin(a)), (0.44 * cos(a), 0.36, 0.28 * sin(a)), 0.018, shade(straw, 0.08 * (i % 3) - 0.08), n=4)
        k.rod((0.2 * cos(a), 2.38, 0.2 * sin(a)), (0.32 * cos(a), 2.2, 0.32 * sin(a)), 0.017, shade(straw, 0.08 * (i % 3) - 0.08), n=4)
    k.box(0.19, 1.35, 0.25, 0.26, 0.26, 0.03, GOLD, CLOTH, R=roll(0.2))
    k.path([(0.19 + 0.13 * a, 1.35 + 0.13 * b, 0.27) for a, b in ((-1, -0.8), (-0.8, 1), (1, 0.8), (0.8, -1), (-1, -0.8))], 0.01, INK, n=4)
    k.ball(0, 2.66, 0, 0.37, "#ecd29a", CLOTH)
    k.turn(0, 2.3, 0, [0.15, 0.2, 0.3], [0, 0.05, 0.1], RED, CLOTH)
    k.turn(0, 2.62, 0.34, [0.055, 0.001], [0, 0.2], "#f2812c", R=tilt(pi / 2), n=11)
    k.path([(-0.17, 2.52, 0.33), (0, 2.46, 0.355), (0.17, 2.52, 0.33)], 0.018, INK, n=6, bend=True)
    for i in range(5):
        x = -0.14 + 0.07 * i
        k.rod((x, 2.46 + 6 * x * x * 0.4, 0.35), (x, 2.54 + 6 * x * x * 0.3, 0.35), 0.01, INK, n=4)
    k.turn(0, 2.84, 0, [0.3, 0.5, 0.68, 0.69, 0.5, 0.37, 0.35, 0.24, 0.001], [0.0, -0.02, -0.06, -0.03, 0.03, 0.06, 0.28, 0.4, 0.42], "#d9b061", CLOTH, R=roll(0.08))
    k.turn(0, 2.92, 0, [0.38, 0.375], [0, 0.09], RED, CLOTH, R=roll(0.08))
    k.solid(0, 0, 0.8, 0.5, 2, name="scarecrow")


@prop("village")
def beehive(k, colour=GOLD):
    _legs(k, 0.95, 0.85, 0.35, 0.05, DARKWOOD)
    k.box(0, 0.37, 0.12, 1.06, 0.07, 1.25, WOOD)
    for i, (y, h, c) in enumerate(((0.58, 0.36, colour), (0.95, 0.36, shade(colour, 0.12)), (1.32, 0.34, CREAM))):
        k.box(0, y, 0, 1.0, h - 0.02, 0.9, c, PLANKS)
        k.box(0, y + h / 2 - 0.01, 0, 1.03, 0.03, 0.93, shade(c, -0.3))
        for s in (-1, 1):
            k.box(0.51 * s, y, 0, 0.03, 0.08, 0.3, shade(c, -0.35))
    k.box(0, 1.55, 0, 1.2, 0.12, 1.1, TEAL)
    k.box(0, 1.65, 0, 1.1, 0.1, 1.0, shade(TEAL, 0.15))
    k.soft(0.2, 1.78, 0.1, 0.32, 0.2, 0.26, "#9a9aa6", e=0.6)
    k.box(0, 0.45, 0.46, 0.55, 0.06, 0.04, INK)
    for j in range(6):
        a = j * pi / 3
        k.ball(0.09 * cos(a), 0.95 + 0.09 * sin(a), 0.455, (0.055, 0.055, 0.02), "#e2912a", n=9, rows=6)
    for i, (x, y, z) in enumerate([(0.2, 0.52, 0.62), (-0.3, 0.8, 0.75), (0.45, 1.05, 0.8), (-0.1, 0.42, 0.6), (-0.55, 1.4, 0.7)]):
        k.ball(x, y, z, (0.055, 0.038, 0.038), GOLD, n=9, rows=7)
        k.turn(x, y, z, [0.041, 0.041], [-0.01, 0.01], INK, R=roll(pi / 2), n=9)
        for s in (-1, 1):
            k.ball(x, y + 0.05, z + 0.025 * s, (0.025, 0.04, 0.012), "#dfeffb", n=7, rows=5)
    k.solid(0, 0, 1.1, 1.0, 1.6, name="beehive")


@prop("village")
def barn(k, colour="#b9473a", w=7.0):
    d, h = 5.0, 3.6
    k.box(0, h / 2, 0, w, h, d, colour, PLANKS)
    k.box(0, 0.2, 0, w + 0.16, 0.4, d + 0.16, "#a39b98", BRICK)
    p = [(-w / 2 - 0.4, h - 0.2), (-w * 0.3, h + 1.6), (0, h + 2.5), (w * 0.3, h + 1.6), (w / 2 + 0.4, h - 0.2)]
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        L = np.hypot(x1 - x0, y1 - y0)
        a = np.arctan2(y1 - y0, x1 - x0)
        q = k.sub((x0 + x1) / 2, (y0 + y1) / 2, 0, R=roll(a))
        q.box(0, 0, 0, L + 0.12, 0.16, d + 0.8, "#6f6a78", TILES)
        for z in (-1, 1):
            q.box(0, -0.03, z * (d / 2 + 0.4), L + 0.16, 0.3, 0.1, CREAM)
        for i in range(9):
            q.box(0, 0.1, -d / 2 + (d / 8) * i, L + 0.1, 0.05, 0.06, "#837d8c")
    n = 22
    for i in range(n):
        x = -w / 2 + w * (i + 0.5) / n
        top = np.interp(x, [a for a, _ in p], [b for _, b in p]) - 0.14
        k.box(x, (h + top) / 2, 0, w / n - 0.015, top - h + 0.05, d - 0.02, shade(colour, 0.06 * (i % 2)))
    z = d / 2
    k.box(0, h, z + 0.02, w + 0.04, 0.16, 0.1, CREAM)
    for s in (-1, 1):
        k.box(s * (w / 2 - 0.06), h / 2, z + 0.02, 0.2, h, 0.12, CREAM)
    _slats(k, 0, 1.5, z + 0.04, 3.0, 3.0, 12, shade(colour, -0.2), 0.015, 0.1)
    for x in (-0.75, 0.75):
        for s in (-1, 1):
            k.box(x, 1.5, z + 0.12, 0.14, 3.2, 0.06, CREAM, R=roll(0.46 * s))
        k.rod((x * 0.2, 1.25, z + 0.2), (x * 0.2, 1.75, z + 0.2), 0.035, IRON, SHINY)
        for y in (0.5, 2.5):
            k.box(x * 1.75, y, z + 0.17, 0.42, 0.13, 0.03, IRON)
    for x in (-1.5, 0, 1.5):
        k.box(x, 1.5, z + 0.12, 0.15, 3.0, 0.09, CREAM)
    for y in (0.08, 3.0):
        k.box(0, y, z + 0.12, 3.14, 0.15, 0.09, CREAM)
    k.box(0, h + 0.95, z + 0.02, 1.1, 1.0, 0.08, INK)
    for s in (-1, 1):
        k.box(0.6 * s, h + 0.95, z + 0.06, 0.13, 1.2, 0.12, CREAM)
        k.box(0, h + 0.95 + 0.55 * s, z + 0.06, 1.3, 0.13, 0.12, CREAM)
        x = s * w * 0.36
        k.box(x, 2.0, z + 0.03, 0.75, 0.85, 0.06, "#31486b", GLASS)
        k.box(x, 2.0, z + 0.07, 0.06, 0.85, 0.05, CREAM)
        k.box(x, 2.0, z + 0.07, 0.75, 0.06, 0.05, CREAM)
        for e in (-1, 1):
            k.box(x + 0.42 * e, 2.0, z + 0.07, 0.12, 1.05, 0.1, CREAM)
            k.box(x, 2.0 + 0.47 * e, z + 0.07, 0.95, 0.12, 0.1, CREAM)
    g = np.random.default_rng(1)
    for i in range(40):  # hay in the loft
        x = g.uniform(-0.5, 0.5)
        k.rod((x, h + 0.5 + g.uniform(0, 0.25), z + 0.05), (x + g.uniform(-0.15, 0.15), h + 0.3 + g.uniform(0, 0.1), z + 0.2), 0.018, shade("#e2bd5c", 0.04 * float(g.integers(-4, 5))), n=4)
    k.box(0, h + 2.0, z + 0.45, 0.17, 0.17, 1.0, DARKWOOD)
    k.rod((0, h + 1.95, z + 0.85), (0, h + 1.45, z + 0.85), 0.018, CREAM, n=5)
    _ring(k, 0, h + 1.38, z + 0.85, 0.07, 0.02, IRON, SHINY, 11)
    k.solid(0, 0, w, d, h, name="barn")


# ---------- animals ----------
@prop("animals")
def dog(k, colour="#c98a4b", t=0.0, sit=False):
    """Looks to +X. The tail wags with t."""
    dark = shade(colour, -0.35)
    if sit:
        k.ball(-0.2, 0.55, 0, (0.42, 0.55, 0.34), colour, R=roll(-0.45))
        k.ball(0.06, 0.72, 0, (0.24, 0.4, 0.25), CREAM, R=roll(-0.3))
        for z in (-0.2, 0.2):
            k.path([(0.16, 0.85, z), (0.24, 0.45, z), (0.25, 0.08, z)], [0.13, 0.1, 0.085], colour, bend=True)
            k.ball(-0.15, 0.2, 1.3 * z, (0.34, 0.2, 0.14), colour)
            k.ball(0.17, 0.08, 1.45 * z, (0.17, 0.08, 0.1), CREAM)
            k.ball(0.31, 0.07, z, (0.15, 0.08, 0.11), CREAM)
            for i in (-1, 0, 1):
                k.ball(0.43, 0.06, z + 0.05 * i, (0.025, 0.03, 0.014), dark, n=7, rows=5)
        hx, hy = 0.28, 1.38
        tail = (-0.55, 0.2)
    else:
        k.soft(0, 0.8, 0, 1.4, 0.62, 0.58, colour, e=0.72, n=29, rows=15)
        k.ball(0.38, 0.8, 0, (0.38, 0.38, 0.32), colour)
        k.ball(0.46, 0.66, 0, (0.28, 0.26, 0.24), CREAM)
        k.ball(-0.12, 1.02, 0.02, (0.42, 0.12, 0.25), dark)
        for x in (-0.5, 0.5):
            for z in (-0.18, 0.18):
                if x < 0:
                    k.ball(x, 0.66, z, (0.24, 0.27, 0.13), colour)
                    k.path([(x, 0.6, z), (x + 0.07, 0.4, z), (x - 0.08, 0.25, z), (x, 0.08, z)], [0.13, 0.1, 0.075, 0.075], colour, bend=True)
                else:
                    k.path([(x, 0.7, z), (x - 0.02, 0.4, z), (x, 0.08, z)], [0.12, 0.085, 0.075], colour, bend=True)
                k.ball(x + 0.05, 0.07, z, (0.15, 0.08, 0.11), CREAM)
                for i in (-1, 0, 1):
                    k.ball(x + 0.17, 0.06, z + 0.05 * i, (0.025, 0.03, 0.014), dark, n=7, rows=5)
        k.path([(0.45, 0.88, 0), (0.6, 1.05, 0), (0.78, 1.22, 0)], [0.26, 0.23, 0.2], colour, bend=True)
        hx, hy = 0.85, 1.35
        tail = (-0.68, 0.92)
    a = 0.5 * sin(t * 11)
    k.path([(*tail, 0), (tail[0] - 0.2, tail[1] + 0.2, 0.1 * a), (tail[0] - 0.33, tail[1] + 0.42, 0.28 * a), (tail[0] - 0.3, tail[1] + 0.66, 0.5 * a)], [0.08, 0.1, 0.1, 0.025], dark, bend=True)
    k.ball(hx, hy, 0, (0.38, 0.35, 0.35), colour)
    k.ball(hx + 0.12, hy + 0.13, 0, (0.24, 0.23, 0.08), CREAM)
    k.ball(hx + 0.35, hy - 0.08, 0, (0.27, 0.15, 0.19), CREAM)
    k.ball(hx + 0.31, hy - 0.2, 0, (0.22, 0.08, 0.14), "#8a3a34")
    k.ball(hx + 0.42, hy - 0.24, 0.02, (0.13, 0.025, 0.07), "#f08a8a", R=roll(-0.4))
    k.ball(hx + 0.59, hy + 0.0, 0, (0.08, 0.07, 0.1), INK, SHINY)
    k.path([(hx + 0.6, hy - 0.06, 0), (hx + 0.575, hy - 0.14, 0), (hx + 0.47, hy - 0.18, 0.1)], 0.013, INK, n=5)
    for z in (-1, 1):
        k.ball(hx + 0.26, hy + 0.13, 0.165 * z, (0.06, 0.09, 0.065), "#ffffff", SHINY, n=13, rows=9)
        k.ball(hx + 0.295, hy + 0.125, 0.172 * z, (0.04, 0.065, 0.045), INK, SHINY, n=11, rows=8)
        k.ball(hx + 0.33, hy + 0.155, 0.165 * z, 0.014, "#ffffff", GLOW, n=6, rows=5)
        k.path([(hx + 0.25, hy + 0.25, 0.12 * z), (hx + 0.23, hy + 0.27, 0.2 * z)], 0.02, dark, n=6)
        k.path([(hx - 0.05, hy + 0.26, 0.24 * z), (hx - 0.1, hy + 0.17, 0.38 * z), (hx - 0.07, hy - 0.06, 0.42 * z), (hx - 0.02, hy - 0.24, 0.38 * z)], [0.05, 0.11, 0.13, 0.05], dark, bend=True)
        for i in range(3):
            k.ball(hx + 0.48, hy - 0.07 - 0.03 * i, (0.13 - 0.015 * i) * z, 0.01, dark, n=5, rows=4)
    k.turn(hx - 0.05, hy - 0.4, 0, [0.23, 0.27, 0.28, 0.27, 0.23], [0, 0.0, 0.05, 0.1, 0.1], RED, SHINY)
    k.can(hx + 0.24, hy - 0.45, 0, 0.065, 0.02, GOLD, SHINY, R=roll(-pi / 2), n=15)


@prop("animals")
def cat(k, colour="#8d8794", t=0.0, sit=True):
    """Looks to +X."""
    light, dark = shade(colour, 0.6), shade(colour, -0.32)
    s = 0.13 * sin(2.2 * t)
    if sit:
        k.ball(0, 0.42, 0, (0.32, 0.46, 0.27), colour, R=roll(-0.2))
        k.ball(-0.1, 0.24, 0, (0.32, 0.25, 0.31), colour)
        k.ball(0.17, 0.5, 0, (0.18, 0.3, 0.17), light)
        for z in (-0.1, 0.1):
            k.path([(0.17, 0.6, z), (0.25, 0.35, z), (0.27, 0.07, z)], [0.09, 0.065, 0.06], colour, bend=True)
            k.ball(0.31, 0.05, z, (0.1, 0.055, 0.07), light, n=13, rows=9)
            k.ball(0.12, 0.06, 2.4 * z, (0.15, 0.06, 0.08), light, n=13, rows=9)
        for i in range(4):  # stripes on the back
            a = np.linspace(-1.1, 1.1, 9)
            y = 0.32 + 0.13 * i
            r = 0.33 - 0.03 * i
            k.path([(-0.02 - 0.05 * (i - 1.5) * -0.3 - r * cos(b) * (0.98 if i else 0.95) + 0.045 * i, y, r * 0.86 * sin(b)) for b in a], 0.02, dark, n=5)
        hx, hy, tx = 0.18, 1.02, -0.25
    else:
        k.soft(0, 0.56, 0, 1.0, 0.4, 0.38, colour, e=0.75, n=25, rows=13)
        k.ball(0, 0.45, 0, (0.4, 0.13, 0.14), light)
        for x in (-0.36, 0.36):
            for z in (-0.11, 0.11):
                k.path([(x, 0.55, z), (x + 0.03 * (1 if x > 0 else 2), 0.3, z), (x, 0.06, z)], [0.1, 0.065, 0.055], colour, bend=True)
                k.ball(x + 0.04, 0.05, z, (0.1, 0.055, 0.065), light, n=13, rows=9)
        for i in range(5):
            x = -0.34 + 0.15 * i
            k.path([(x, 0.56 + 0.205 * cos(b), 0.2 * sin(b)) for b in np.linspace(-1.2, 1.2, 9)], 0.02, dark, n=5)
        k.path([(0.4, 0.6, 0), (0.6, 0.82, 0)], [0.17, 0.14], colour)
        hx, hy, tx = 0.6, 0.86, -0.47
    y = 0.12 if sit else 0.65
    p = [(tx, y, 0), (tx - 0.3, y + 0.05, 0.1), (tx - 0.42, y + 0.4, 0.1 + s), (tx - 0.3, y + 0.7, 0.1 + 2 * s)]
    k.path(p, [0.07, 0.075, 0.07, 0.045], colour, bend=True)
    k.ball(tx - 0.3, y + 0.71, 0.1 + 2 * s, (0.055, 0.075, 0.055), light, n=11, rows=8)
    k.ball(hx, hy, 0, (0.29, 0.27, 0.32), colour)
    for z in (-1, 1):
        k.ball(hx + 0.24, hy - 0.09, 0.055 * z, (0.075, 0.065, 0.08), light, n=13, rows=9)
        k.ball(hx + 0.235, hy + 0.07, 0.13 * z, (0.05, 0.08, 0.068), "#b9d84a", SHINY, n=13, rows=9)
        k.ball(hx + 0.275, hy + 0.07, 0.135 * z, (0.02, 0.062, 0.022), INK, n=9, rows=7)
        k.ball(hx + 0.29, hy + 0.1, 0.12 * z, 0.012, "#ffffff", GLOW, n=6, rows=5)
        k.turn(hx, hy + 0.17, 0.18 * z, [0.125, 0.07, 0.001], [0, 0.15, 0.27], colour, R=tilt(0.25 * z), n=11, depth=1.0)
        k.turn(hx + 0.05, hy + 0.19, 0.185 * z, [0.08, 0.001], [0, 0.19], "#f0a9a9", R=tilt(0.25 * z), n=9)
        k.path([(hx + 0.33, hy - 0.06, 0), (hx + 0.32, hy - 0.11, 0.03 * z), (hx + 0.29, hy - 0.115, 0.09 * z)], 0.01, INK, n=5, bend=True)
        for d in (-1, 0, 1):
            k.rod((hx + 0.29, hy - 0.08, 0.09 * z), (hx + 0.27, hy - 0.08 + 0.07 * d, 0.42 * z), 0.008, CREAM, n=5)
            k.path([(hx + 0.06 * d + 0.02, hy + 0.265 - 0.03 * abs(d), 0.04 * z), (hx + 0.06 * d - 0.02, hy + 0.23 - 0.03 * abs(d), 0.17 * z)], 0.016, dark, n=5)
    k.ball(hx + 0.33, hy - 0.03, 0, (0.03, 0.028, 0.04), "#e88a8a", n=9, rows=7)
    k.turn(hx - 0.02, hy - 0.29, 0, [0.17, 0.2, 0.2, 0.17], [0, 0, 0.06, 0.06], RED, n=21)
    k.ball(hx + 0.18, hy - 0.3, 0, 0.05, GOLD, SHINY, n=11, rows=8)


@prop("animals")
def hen(k, colour="#f6efe2", t=0.0, peck=False):
    """Looks to +X. peck=True lowers the head in time."""
    k.ball(0, 0.5, 0, (0.4, 0.32, 0.3), colour)
    k.ball(0.16, 0.5, 0, (0.27, 0.3, 0.26), shade(colour, 0.2))
    for i in range(7):  # the tail as a fan
        a = (i - 3) * 0.2
        k.ball(-0.42 - 0.05 * (3 - abs(i - 3)), 0.72 + 0.04 * (3 - abs(i - 3)), 0.32 * sin(a), (0.24, 0.075, 0.04), shade(colour, -0.12 * (1 + i % 2)), R=rot(-a) @ roll(-0.85), n=11, rows=7)
    for z in (-1, 1):
        for i in range(5):  # rows of feathers on the wing
            for j in range(4 - i // 2):
                k.ball(0.1 - 0.12 * i, 0.62 - 0.07 * j - 0.012 * i, (0.285 - 0.012 * i) * z, (0.11, 0.05, 0.035), shade(colour, -0.08 - 0.07 * ((i + j) % 3)), R=roll(0.35), n=9, rows=6)
        k.ball(0.0, 0.28, 0.12 * z, (0.11, 0.13, 0.09), shade(colour, -0.08))
        k.rod((0.02, 0.25, 0.11 * z), (0.02, 0.03, 0.11 * z), 0.024, "#e8912a", n=7)
        for a in (-0.5, 0, 0.5, pi):
            L = 0.17 if abs(a) < 1 else 0.09
            k.rod((0.02, 0.025, 0.11 * z), (0.02 + L * cos(a), 0.015, 0.11 * z + L * sin(a)), 0.018, "#e8912a", n=6)
    a = 0.5 - 0.5 * cos(6 * t) if peck else 0
    hx, hy = 0.36 + 0.2 * a, 0.92 - 0.6 * a
    k.path([(0.2, 0.58, 0), (0.6 * hx + 0.09, 0.5 * hy + 0.28, 0), (hx, hy, 0)], [0.23, 0.17, 0.12], colour, bend=True)
    k.ball(hx, hy, 0, 0.16, colour)
    k.turn(hx + 0.12, hy - 0.02, 0, [0.055, 0.001], [0, 0.16], "#e8912a", SHINY, R=roll(-pi / 2 - 0.5 * a), n=9)
    for i in range(4):
        k.ball(hx - 0.1 + 0.06 * i, hy + 0.17 - 0.015 * abs(i - 1.5), 0, (0.043, 0.075, 0.03), RED, n=9, rows=7)
    for z in (-1, 1):
        k.ball(hx + 0.12, hy - 0.14, 0.025 * z, (0.035, 0.07, 0.025), RED, n=9, rows=7)
        k.ball(hx + 0.07, hy + 0.035, 0.125 * z, (0.05, 0.05, 0.03), "#f0b03a", n=9, rows=7)
        k.ball(hx + 0.08, hy + 0.04, 0.142 * z, 0.026, INK, SHINY, n=9, rows=7)


@prop("animals")
def cow(k, colour="#fbf6ec", spots="#4a3a3c", t=0.0):
    """Looks to +X, 3 long."""
    pink = "#f2b0ab"
    k.soft(0, 1.55, 0, 2.5, 1.35, 1.15, colour, e=0.6, n=37, rows=19)
    k.ball(-0.85, 1.72, 0, (0.45, 0.55, 0.52), colour)
    k.ball(0.8, 1.6, 0, (0.5, 0.62, 0.5), colour)
    for x, y, z, r in [(-0.5, 1.8, 0.5, 0.42), (0.55, 1.4, 0.52, 0.32), (-0.2, 1.7, -0.5, 0.45), (0.7, 1.85, -0.45, 0.3), (0.05, 2.13, 0.2, 0.33), (-0.95, 1.45, 0.42, 0.24)]:
        k.ball(x, y, z, (r, 0.8 * r, 0.14), spots)
        k.ball(x + 0.55 * r, y - 0.3 * r, z, (0.55 * r, 0.5 * r, 0.14), spots)
    for x in (-0.85, 0.85):
        for z in (-0.35, 0.35):
            k.path([(x, 1.3, z), (x + (0.05 if x > 0 else 0.1), 0.72, z), (x - (0 if x > 0 else 0.05), 0.55, z), (x, 0.18, z)], [0.25, 0.15, 0.13, 0.12], colour, bend=True)
            k.ball(x + 0.02, 0.62, z, (0.15, 0.13, 0.145), colour)
            for s in (-1, 1):
                k.turn(x + 0.03, 0, z + 0.065 * s, [0.001, 0.105, 0.09, 0.001], [0, 0, 0.19, 0.2], spots, SHINY, n=13)
    k.ball(-0.45, 0.95, 0, (0.34, 0.24, 0.3), pink)
    for x in (-0.56, -0.34):
        for z in (-0.12, 0.12):
            k.rod((x, 0.8, z), (x, 0.65, z), 0.04, shade(pink, -0.12), n=8)
    k.path([(0.95, 1.8, 0), (1.25, 2.0, 0), (1.55, 2.17, 0)], [0.46, 0.37, 0.29], colour, bend=True)
    k.soft(1.65, 2.2, 0, 0.85, 0.62, 0.58, colour, e=0.75, n=25, rows=13)
    k.ball(1.72, 2.3, 0.2, (0.25, 0.22, 0.14), spots)
    k.soft(2.04, 2.04, 0, 0.44, 0.46, 0.62, pink, e=0.8, n=21, rows=13)
    k.path([(2.22, 1.94, 0.16), (2.26, 1.9, 0), (2.22, 1.94, -0.16)], 0.018, shade(pink, -0.45), n=6, bend=True)
    k.turn(1.32, 1.86, 0, [0.37, 0.4, 0.4, 0.37], [0, 0, 0.1, 0.1], RED, R=roll(-0.75), n=29)
    k.turn(1.5, 1.45, 0, [0.14, 0.13, 0.08, 0.001], [0, 0.03, 0.17, 0.2], GOLD, SHINY, n=17)
    for z in (-1, 1):
        k.ball(2.24, 2.1, 0.12 * z, (0.03, 0.05, 0.045), shade(pink, -0.55), n=9, rows=7)
        k.ball(1.86, 2.38, 0.25 * z, (0.075, 0.1, 0.06), "#ffffff", SHINY, n=13, rows=9)
        k.ball(1.88, 2.37, 0.285 * z, (0.05, 0.075, 0.04), INK, SHINY, n=11, rows=8)
        k.ball(1.91, 2.41, 0.315 * z, 0.016, "#ffffff", GLOW, n=6, rows=5)
        for i in range(3):
            k.rod((1.8 + 0.05 * i, 2.46, 0.29 * z), (1.79 + 0.06 * i, 2.53, 0.34 * z), 0.01, INK, n=4)
        k.ball(1.42, 2.42, 0.46 * z, (0.09, 0.13, 0.26), spots, R=tilt(0.25 * z))
        k.ball(1.47, 2.41, 0.47 * z, (0.05, 0.08, 0.17), pink, R=tilt(0.25 * z))
        k.path([(1.45, 2.5, 0.2 * z), (1.45, 2.75, 0.32 * z), (1.5, 2.9, 0.27 * z)], [0.07, 0.05, 0.02], "#e2cf9f", bend=True)
    for i in range(4):
        k.ball(1.5 + 0.07 * i, 2.52 - 0.01 * i, 0.05 * (-1) ** i, (0.1, 0.06, 0.07), spots, n=9, rows=7)
    w = 0.3 * sin(2.6 * t)
    k.path([(-1.2, 1.95, 0), (-1.38, 1.8, 0.2 * w), (-1.44, 1.3, 0.6 * w), (-1.42, 0.8, w)], [0.06, 0.045, 0.035, 0.03], colour, bend=True)
    k.turn(-1.42, 0.5, w, [0.001, 0.06, 0.09, 0.03], [0, 0.06, 0.2, 0.34], spots, CLOTH, round=True, n=13)


@prop("animals")
def bird(k, colour="#8a92a8", t=None):
    """A pigeon looking to +X; with t it flaps its wings."""
    k.ball(0, 0.24, 0, (0.24, 0.16, 0.15), colour, R=roll(0.15))
    k.path([(0.1, 0.27, 0), (0.17, 0.35, 0), (0.2, 0.42, 0)], [0.13, 0.1, 0.085], "#5f8f86", SHINY, bend=True)
    k.ball(0.2, 0.42, 0, 0.11, shade(colour, -0.2))
    k.turn(0.29, 0.41, 0, [0.035, 0.03, 0.001], [0, 0.04, 0.1], GOLD, R=roll(-pi / 2 - 0.15), n=8)
    k.ball(0.295, 0.435, 0, (0.03, 0.02, 0.03), CREAM, n=8, rows=6)
    for i in range(5):
        a = (i - 2) * 0.17
        k.ball(-0.31, 0.22, 0.1 * sin(a) * 1.5, (0.17, 0.016, 0.035), shade(colour, -0.3 if i % 2 else -0.15), R=rot(-a), n=9, rows=6)
    a = 0.15 if t is None else 0.9 * sin(t * 26)
    for z in (-1, 1):
        k.ball(0.25, 0.45, 0.085 * z, 0.026, "#e8912a", n=8, rows=6)
        k.ball(0.258, 0.452, 0.103 * z, 0.014, INK, SHINY, n=7, rows=5)
        if t is None:
            k.ball(0.0, 0.28, 0.13 * z, (0.2, 0.11, 0.04), shade(colour, 0.2), R=roll(0.12))
            for i in range(4):
                k.ball(-0.11 - 0.05 * i, 0.285 - 0.028 * i, (0.142 - 0.008 * i) * z, (0.13, 0.026, 0.022), shade(colour, (-0.35, 0.05, -0.25, 0.0)[i]), R=roll(0.12), n=9, rows=6)
            k.rod((0.03, 0.12, 0.05 * z), (0.03, 0.015, 0.05 * z), 0.013, "#e8755a", n=6)
            for b in (-0.5, 0, 0.5, pi):
                k.rod((0.03, 0.012, 0.05 * z), (0.03 + 0.06 * cos(b), 0.008, 0.05 * z + 0.06 * sin(b)), 0.009, "#e8755a", n=5)
        else:
            q = k.sub(0, 0.3, 0.1 * z, R=tilt(-a * z))
            q.ball(0, 0, 0.17 * z, (0.13, 0.03, 0.2), shade(colour, 0.2))
            for i in range(6):
                q.ball(0.06 - 0.055 * i, 0, (0.4 - 0.035 * i) * z, (0.035, 0.012, 0.15), shade(colour, -0.3 if i % 2 else -0.1), R=rot(-0.3 * z * i * 0.4), n=8, rows=5)


# ---------- market and food ----------
FOOD = {
    "apple": (0.13, "#d23a2e"), "tomato": (0.13, "#e0442e"), "onion": (0.13, "#b5682c"), "potato": (0.14, "#c19a63"),
    "orange": (0.13, "#f0912a"), "cabbage": (0.24, "#9cc765"), "melon": (0.3, "#3f8a4a"), "pumpkin": (0.33, "#ee8a2a"),
    "carrot": (0.1, "#f2812c"), "beet": (0.14, "#8f2748"), "cucumber": (0.09, "#5a9a45"), "egg": (0.1, "#f6ead6"),
    "lemon": (0.12, "#f4d544"), "plum": (0.1, "#5c3f86"),
}


@prop("market", kind="pumpkin", s=2)
def food(k, kind="apple", fine=1.0):
    """One fruit or vegetable: apple tomato onion potato orange cabbage melon pumpkin carrot beet cucumber egg lemon plum.

    fine=0.5 leaves out the smallest marks (inside a heap), fine=0 is a plain shape for a far stall."""
    r, c = FOOD[kind]
    if fine == 0:
        long = kind in ("carrot", "cucumber")
        k.ball(0, r, 0, (3 * r if long else r, r, r), c, SHINY, n=11, rows=8)
        if kind in ("tomato", "beet", "pumpkin", "carrot"):
            k.ball(2.6 * r if long else 0, r if long else 1.95 * r, 0, (0.5 * r, 0.25 * r, 0.5 * r), "#5fa544", n=7, rows=5)
        return
    leaf = "#5fa544"
    if kind == "carrot":
        k.turn(0, r, 0, [0.001, 0.12 * r, 0.6 * r, r, 0.85 * r, 0.3 * r, 0.001], [-0.36, -0.33, -0.12, 0.16, 0.25, 0.29, 0.29], c, R=roll(-pi / 2) @ rot(0.4), n=13, round=False)
        for i in range(5):
            x = -0.18 + 0.09 * i
            q = r * (0.5 + 0.12 * i)
            k.path([(x, r + q * cos(b), q * sin(b)) for b in np.linspace(-1.1 + 0.5 * (i % 2), 0.6 + 0.5 * (i % 2), 4)], 0.006, shade(c, -0.25), n=4)
        for i in range(5):
            a = i * 1.26
            k.path([(0.28, r, 0), (0.4, r + 0.04 * cos(a) + 0.02, 0.05 * sin(a)), (0.55, r + 0.1 * cos(a), 0.12 * sin(a))], [0.018, 0.014, 0.022], shade(leaf, 0.1 * (i % 2)), n=6)
        return
    if kind == "cucumber":
        k.path([(-0.3, r, 0.03), (-0.1, r, 0), (0.1, r, 0), (0.3, r, 0.03)], [0.5 * r, r, r, 0.55 * r], c, SHINY, n=15, bend=True)
        for i in range(12):
            a, x = i * 2.4, -0.24 + 0.043 * i
            k.ball(x, r + 0.95 * r * cos(a), 0.95 * r * sin(a), 0.012, shade(c, 0.35), n=6, rows=5)
        k.rod((0.3, r, 0.03), (0.37, r + 0.02, 0.04), 0.014, leaf, n=6)
        return
    if kind == "pumpkin":
        for i in range(10):
            a = i * pi / 5
            k.ball(0.46 * r * cos(a), 0.78 * r, 0.46 * r * sin(a), (0.56 * r, 0.78 * r, 0.56 * r), shade(c, 0.07 * (i % 2) - 0.03), SHINY)
        k.path([(0, 1.45 * r, 0), (0.03, 1.75 * r, 0), (0.12, 1.95 * r, 0.03)], [0.075, 0.05, 0.055], "#6f7a3a", bend=True)
        for i in range(5):
            a = i * 1.26
            k.path([(0, 1.6 * r, 0), (0.1 * cos(a), 1.5 * r, 0.1 * sin(a))], [0.04, 0.02], "#6f7a3a", n=7)
        k.path([(0.02, 1.6 * r, 0)] + [(0.1 + 0.1 * u, 1.55 * r - 0.1 * u + 0.05 * cos(9 * u), 0.12 + 0.05 * sin(9 * u)) for u in np.linspace(0, 1.4, 13)], 0.01, leaf, n=5)
        return
    if kind == "cabbage":
        k.ball(0, 0.95 * r, 0, 0.85 * r, shade(c, 0.35))
        for i in range(9):  # wrapped leaves with a rolled edge and ribs
            a, up = i * 2.4, i / 9
            u, w = np.meshgrid(np.linspace(0, 1, 6), np.linspace(-1, 1, 7), indexing="ij")
            b, e = a + w * 0.75, -1.3 + (1.9 + 0.75 * up) * u
            R = r * (0.93 + 0.13 * (1 - up) + 0.16 * (1 - up) * u**3 + 0.025 * np.sin(9 * w + i) * u)
            q = np.stack((R * np.cos(e) * np.cos(b), 0.95 * r + R * np.sin(e), R * np.cos(e) * np.sin(b)), 2)
            k.sheet(q, shade(c, 0.12 * (i % 3) - 0.04), CLOTH)
            k.path(q[:, 3] * 1.0, [0.022, 0.018, 0.014, 0.01, 0.008, 0.005], shade(c, 0.5), n=5)
        return
    sq = {"tomato": 0.85, "potato": 0.8, "egg": 1.25, "beet": 0.95}.get(kind, 0.95)
    shiny = SHINY if kind in ("apple", "tomato", "plum", "orange", "lemon", "melon", "onion") else 80
    if kind in ("apple", "beet", "onion", "lemon"):
        p, y = {
            "apple": ([0.001, 0.45, 0.85, 1.0, 0.86, 0.4, 0.12, 0.001], [0.12, 0.0, 0.42, 1.15, 1.68, 1.86, 1.7, 1.62]),
            "beet": ([0.001, 0.08, 0.6, 1.0, 0.8, 0.3, 0.001], [-0.25, 0.0, 0.3, 1.0, 1.6, 1.85, 1.87]),
            "onion": ([0.001, 0.4, 0.95, 1.0, 0.6, 0.16, 0.1, 0.001], [0, 0.03, 0.55, 1.0, 1.6, 1.95, 2.25, 2.27]),
            "lemon": ([0.001, 0.22, 0.75, 1.0, 0.75, 0.22, 0.001], [-0.35, -0.2, 0.35, 0.95, 1.55, 2.1, 2.25]),
        }[kind]
        R = roll(pi / 2) if kind == "lemon" else tilt(0)
        k.turn(0.95 * r if kind == "lemon" else 0, 0.95 * r if kind == "lemon" else (0.25 * r if kind == "beet" else 0), 0, [q * r for q in p], [q * r for q in y], c, shiny, R=R, n=21, round=True)
    else:
        k.ball(0, sq * r, 0, (r * (1.25 if kind == "potato" else 1), sq * r, r), c, shiny, n=21, rows=13)
    if kind == "apple":
        k.ball(0.45 * r, 1.1 * r, 0.45 * r, (0.62 * r, 0.75 * r, 0.62 * r), shade(c, 0.12), SHINY)
        k.path([(0, 1.66 * r, 0), (0.02, 2.0 * r, 0), (0.05, 2.35 * r, 0)], [0.012, 0.014, 0.02], "#6b4a2c", n=6, bend=True)
        k.sheet([[(0.02, 1.98 * r, 0), (0.02, 1.98 * r, 0)], [(0.07, 2.15 * r, -0.035), (0.07, 2.15 * r, 0.035)], [(0.17, 2.05 * r, 0), (0.17, 2.05 * r, 0)]], leaf, CLOTH)
    elif kind == "tomato":
        for i in range(5):
            a = i * 1.26
            k.path([(0, 1.7 * r, 0), (0.35 * r * cos(a), 1.72 * r, 0.35 * r * sin(a)), (0.75 * r * cos(a), 1.6 * r, 0.75 * r * sin(a))], [0.022, 0.024, 0.006], leaf, n=6)
        k.rod((0, 1.68 * r, 0), (0.015, 2.05 * r, 0), 0.016, leaf, n=6)
    elif kind == "onion":
        for i in range(8 if fine == 1 else 4):
            a = i * pi / 4
            k.path([(1.012 * r * q * cos(a), y * r, 1.012 * r * q * sin(a)) for q, y in ((0.4, 0.05), (0.95, 0.55), (1.0, 1.0), (0.62, 1.6), (0.17, 1.95))], 0.006, shade(c, -0.25), n=4)
        for i in range(6):
            k.rod((0.02 * cos(i), 0.02, 0.02 * sin(i)), (0.055 * cos(i), 0.0, 0.055 * sin(i)), 0.006, CREAM, n=4)
    elif kind == "beet":
        for i in range(5):
            a = i * 1.26
            k.path([(0, 2.0 * r, 0), (0.05 * cos(a), 2.7 * r, 0.05 * sin(a)), (0.1 * cos(a), 3.3 * r, 0.1 * sin(a))], [0.02, 0.013, 0.01], "#c9406a", n=6, bend=True)
            k.ball(0.1 * cos(a), 3.4 * r, 0.1 * sin(a), (0.05, 0.09, 0.025), leaf, R=rot(-a), n=9, rows=6)
    elif kind == "potato":
        k.ball(0.35 * r, 0.95 * r, 0.1 * r, (0.8 * r, 0.7 * r, 0.75 * r), shade(c, 0.05))
        for i in range(8):
            a, h = i * 2.4, 0.5 - 0.12 * i
            q = (1 - h * h) ** 0.5
            k.ball(1.24 * r * q * cos(a), 0.8 * r + 0.78 * r * h, 0.98 * r * q * sin(a), 0.014, shade(c, -0.35), n=6, rows=5)
    elif kind == "melon":
        for i in range(9):
            a = i * pi / 9
            q = np.linspace(0, 2 * pi, 33)
            k.path([(1.002 * r * sin(b) * cos(a + 0.05 * sin(11 * b)), 0.95 * r + 0.953 * r * cos(b), 1.002 * r * sin(b) * sin(a + 0.05 * sin(11 * b))) for b in q], 0.02 if i % 2 else 0.013, "#27602f", n=5)
        k.path([(0, 1.88 * r, 0), (0.03, 2.05 * r, 0), (0.09, 2.08 * r, 0.03)], 0.018, "#6f7a3a", n=6, bend=True)
    elif kind == "orange":
        for i in range(30 if fine == 1 else 0):
            a, h = i * 2.4, 1 - 2 * (i + 0.5) / 30
            q = (1 - h * h) ** 0.5
            k.ball(0.995 * r * q * cos(a), 0.95 * r + 0.945 * r * h, 0.995 * r * q * sin(a), 0.007, shade(c, -0.22), n=5, rows=4)
        k.ball(0, 1.88 * r, 0, (0.025, 0.012, 0.025), "#5f7a3a", n=7, rows=5)
    elif kind == "plum":
        k.path([(r * 1.004 * sin(b), 0.95 * r + 0.955 * r * cos(b), 0) for b in np.linspace(0.1, 2.6, 13)], 0.008, shade(c, -0.35), n=5)
        k.rod((0, 1.85 * r, 0), (0.02, 2.4 * r, 0), 0.01, "#6b4a2c", n=5)


def heap(k, kind, w, d, y=0.0, layers=2, fine=0.5):
    """A pile of food filling w x d."""
    r, _ = FOOD[kind]
    step = 1.86 * r * (1.3 if kind in ("carrot", "cucumber") else 1)
    for j in range(layers):
        nx, nz = max(1, int(w / step) - j), max(1, int(d / step) - j)
        for a in range(nx):
            for b in range(nz):
                food(k.m, k.at((a - (nx - 1) / 2) * step, y + 1.45 * r * j, (b - (nz - 1) / 2) * step), 0.7 * a + 1.9 * b + float(np.arctan2(k.R[0, 2], k.R[2, 2])), k.s, kind=kind, fine=fine)


@prop("market", kind="tomato")
def crate(k, kind=None, w=1.3, d=0.9, h=0.5, colour=WOOD, layers=2, fine=0.5):
    """A slatted box, with food if you name it."""
    for i in range(4):
        k.box(0, 0.04, -d / 2 + d * (i + 0.5) / 4, w, 0.05, d / 4 - 0.03, shade(colour, -0.2))
    for j, y in enumerate((0.2, 0.52, 0.84)):
        for z in (-1, 1):
            k.box(0, h * y, z * (d / 2 + 0.005), w, h * 0.25, 0.05, shade(colour, 0.05 * (j % 2)), R=roll(0.008 * (j - 1)))
        for x in (-1, 1):
            k.box(x * (w / 2 + 0.005), h * y, 0, 0.05, h * 0.25, d, shade(colour, -0.07))
    for x in (-1, 1):
        for z in (-1, 1):
            k.box(x * (w / 2 - 0.05), h / 2, z * (d / 2 - 0.05), 0.09, h + 0.04, 0.09, shade(colour, -0.2))
        _bolts(k, [(x * (w / 2 - 0.05), h * y, d / 2 + 0.032) for y in (0.2, 0.52, 0.84)], 0.018)
    if kind:
        heap(k, kind, w - 0.16, d - 0.16, h * 0.62, layers, fine)
    k.solid(0, 0, w, d, h + 0.2, name="crate")


@prop("market", text="ОВОЧІ")
def stall(k, text="ОВОЧІ", goods=("tomato", "cabbage", "carrot"), colours=(RED, CREAM), price="20 грн", w=4.4, fine=True):
    """A market stall: the seller stands behind it at z = -1.6, buyers in front at z = 1.7. The counter is 1.55 high. fine=False is enough for a far row."""
    c = shade(colours[0], -0.12)
    k.box(0, 0.72, 0, w, 1.44, 1.4, shade(c, -0.25))
    _slats(k, 0, 0.72, 0.71, w, 1.36, round(w / 0.3), c, 0.02, 0.08)
    for y in (0.2, 1.25):
        k.box(0, y, 0.77, w + 0.04, 0.12, 0.05, shade(c, 0.18))
    k.box(0, 1.49, 0, w + 0.2, 0.1, 1.7, WOOD)
    k.box(0, 1.43, 0.83, w + 0.2, 0.1, 0.06, DARKWOOD)
    if fine:  # a scalloped cloth under the edge
        n = round(w / 0.4)
        for i in range(n):
            x = -w / 2 + w * (i + 0.5) / n
            a = np.linspace(-1, 1, 9)
            k.sheet([[(x + 0.5 * w / n * b, 1.38, 0.875) for b in a], [(x + 0.5 * w / n * b, 1.36 - 0.26 * (1 - b * b) ** 0.5, 0.885) for b in a]], colours[i % 2], CLOTH)
    for x in (-w / 2, w / 2):
        k.box(x, 2.4, 0.72, 0.14, 4.8 - 0.74, 0.14, DARKWOOD)
        k.box(x, 2.5, -0.72, 0.14, 5.0, 0.14, DARKWOOD)
        k.rod((x, 3.9, 0.72), (x * 0.8, 4.5, 0.72), 0.05, DARKWOOD)
        k.rod((x, 4.0, -0.7), (x, 4.6, 0.3), 0.045, DARKWOOD)
    for z in (-0.72, 0.72):
        k.box(0, 4.42 if z > 0 else 4.9, z, w, 0.12, 0.12, DARKWOOD)
    awning_strip(k, 0, 5.05, -0.95, w + 0.7, 2.5, colours, 10, 0.85)
    k.box(0, 4.75, 0.74, w, 0.62, 0.1, CREAM)
    for s in (-1, 1):
        k.box(0, 4.75 + 0.31 * s, 0.77, w + 0.1, 0.07, 0.1, WOOD)
        k.box(s * w / 2, 4.75, 0.77, 0.08, 0.68, 0.1, WOOD)
    k.label(0, 4.75, 0.8, w - 0.4, 0.52, text, CREAM)
    n = len(goods)
    q = w / n
    for i, kind in enumerate(goods):
        x = -w / 2 + q * (i + 0.5)
        crate(k.m, k.at(x, 1.55, 0.12), float(np.arctan2(k.R[0, 2], k.R[2, 2])), k.s, kind=kind, w=q - 0.12, d=1.1, h=0.4, layers=2, fine=0.5 if fine else 0)
        k.m.solids.pop()
        k.box(x, 2.32, 0.76, 0.05, 0.6, 0.04, DARKWOOD)
        k.box(x, 2.62, 0.775, 0.86, 0.4, 0.04, DARKWOOD)
        k.box(x, 2.62, 0.79, 0.8, 0.34, 0.04, CREAM)
        k.label(x, 2.62, 0.815, 0.76, 0.3, price, CREAM)
    if fine:
        # Hanging from the beam: garlic and onion plaits, a lamp, paper bags.
        for x, c, m in ((-w * 0.36, "#f3ead9", 8), (w * 0.38, "#b5682c", 7)):
            k.rod((x, 4.4, 0.6), (x, 3.95, 0.6), 0.015, CREAM, n=5)
            for i in range(m):
                a = i * 2.2
                k.turn(x + 0.075 * cos(a), 3.93 - 0.1 * i, 0.6 + 0.075 * sin(a), [0.001, 0.07, 0.085, 0.03, 0.001], [-0.08, -0.05, 0, 0.07, 0.1], c, SHINY, n=11)
        k.rod((0, 4.4, 0.35), (0, 3.85, 0.35), 0.012, INK, n=5)
        k.turn(0, 3.6, 0.35, [0.26, 0.2, 0.06, 0.001], [0, 0.12, 0.25, 0.27], IRON, n=21)
        k.ball(0, 3.62, 0.35, 0.1, "#ffe6a0", GLOW, n=13, rows=9)
        for i in range(3):
            k.box(w * 0.4, 1.62 + 0.03 * i, -0.62, 0.42, 0.028, 0.3, "#c9a46a", R=rot(0.2 * i))
    k.solid(0, 0, w + 0.2, 1.6, 2.2, name="stall")


@prop("market")
def barrel(k, colour=WOOD, fill=None):
    k.turn(0, 0, 0, [0.001, 0.46, 0.56, 0.59, 0.56, 0.47, 0.44, 0.42, 0.001], [0, 0, 0.35, 0.65, 0.95, 1.3, 1.3, 1.18, 1.18], shade(colour, -0.35), n=33)
    for i in range(18):  # staves
        a = i * 2 * pi / 18
        h = np.linspace(0, 1.3, 9)
        r = 0.485 + 0.125 * np.sin(pi * h / 1.3) ** 0.8
        b = np.array([-0.92, -0.7, 0.7, 0.92]) * pi / 18
        rise = np.array([-0.014, 0, 0, -0.014])
        q = np.stack(((r[:, None] + rise) * np.cos(a - b), np.repeat(h[:, None], 4, 1), (r[:, None] + rise) * np.sin(a - b)), 2)
        k.m.add(q * k.s @ k.R.T + k.o, WOODEN, _ink(shade(colour, (0.0, -0.1, 0.08)[i * 5 % 3])), uv=q[..., [0, 1, 2]] + V(0.7 * i, 1.3 * i, 0), closed=False)
    for y, r in ((0.12, 0.535), (0.4, 0.61), (0.82, 0.61), (1.1, 0.535)):
        k.turn(0, y, 0, [r - 0.03, r + 0.012, r + 0.012, r - 0.03], [0, 0, 0.09, 0.09], IRON, SHINY, n=33)
        for a in (0.9, 1.05):
            k.ball((r + 0.012) * cos(a), y + 0.045, (r + 0.012) * sin(a), 0.02, "#c9ccd6", SHINY, n=8, rows=6)
    k.turn(0, 0.24, 0.55, [0.05, 0.05, 0.035, 0.001], [0, 0.12, 0.14, 0.14], DARKWOOD, R=tilt(pi / 2), n=13)
    k.rod((0, 0.24, 0.62), (0, 0.36, 0.62), 0.02, DARKWOOD)
    if fill:
        k.can(0, 1.2, 0, 0.43, 0.03, fill, WATER)
        for i in range(5):
            k.ball(0.25 * cos(2.4 * i), 1.23, 0.25 * sin(2.4 * i), (0.1, 0.035, 0.045), "#5a8a3a", SHINY, R=rot(i), n=11, rows=8)
    k.solid(0, 0, 1.15, 1.15, 1.3, name="barrel")


@prop("market", kind="potato")
def sack(k, colour="#d3b27c", kind=None, text=None, h=1.5):
    """Open and full if you name the food, otherwise tied."""

    def bag(radii, heights, c, fold, n=49):
        """A turned shape with soft folds."""
        q = np.linspace(0, 1, len(radii))
        u = np.linspace(0, 1, 17)
        r, y = PchipInterpolator(q, radii)(u), PchipInterpolator(q, heights)(u)
        a = np.linspace(0, 2 * pi, n)
        wave = 1 + fold * u[:, None] ** 1.5 * (np.sin(9 * a) + 0.6 * np.sin(14 * a + 1)) + 0.02 * np.sin(3 * a + 5 * u[:, None])
        k.sheet(np.stack((r[:, None] * wave * np.cos(a), np.repeat(y[:, None], n, 1), r[:, None] * wave * np.sin(a)), 2), c, CLOTH)

    if kind:
        bag([0.001, 0.42 * h, 0.46 * h, 0.4 * h, 0.3 * h], [0, 0.02 * h, 0.3 * h, 0.62 * h, 0.8 * h], colour, 0.03)
        for j in range(2):  # the rolled mouth
            a = np.linspace(0, 2 * pi, 29)
            k.path([(0.32 * h * cos(b) * (1 + 0.03 * sin(7 * b + j)), (0.8 + 0.045 * j) * h, 0.32 * h * sin(b) * (1 + 0.03 * sin(7 * b + j))) for b in a], 0.045 * h, shade(colour, 0.15 - 0.1 * j), CLOTH, n=9)
        k.can(0, 0.78 * h, 0, 0.29 * h, 0.03, shade(FOOD[kind][1], -0.3))
        heap(k, kind, 0.44 * h, 0.44 * h, 0.8 * h, 2)
    else:
        bag([0.001, 0.42 * h, 0.46 * h, 0.38 * h, 0.1 * h], [0, 0.02 * h, 0.3 * h, 0.62 * h, 0.82 * h], colour, 0.045)
        bag([0.09 * h, 0.12 * h, 0.2 * h], [0.82 * h, 0.9 * h, 1.02 * h], shade(colour, 0.08), 0.1)
        for y in (0.81, 0.845):
            k.turn(0, y * h, 0, [0.1 * h, 0.125 * h, 0.125 * h, 0.1 * h], [0, 0, 0.03 * h, 0.03 * h], RED, n=17)
        for s in (-1, 1):
            k.path([(0, 0.84 * h, 0.12 * h), (0.09 * h * s, 0.78 * h, 0.17 * h), (0.12 * h * s, 0.66 * h, 0.27 * h)], 0.014 * h, RED, n=6, bend=True)
    for i in range(7):  # stitches of the side seam
        y = (0.1 + 0.08 * i) * h
        r = float(np.interp(y / h, [0, 0.02, 0.3, 0.62, 0.8], [0.38, 0.42, 0.465, 0.41, 0.3])) * h
        k.rod((r * 1.01, y, -0.02 * h), (r * 1.01, y + 0.03 * h, 0.02 * h), 0.008 * h, shade(colour, -0.4), n=4)
    if text:
        k.label(0, 0.38 * h, 0.485 * h, 0.55 * h, 0.2 * h, text, colour)
    k.solid(0, 0, 0.85 * h, 0.85 * h, 0.9 * h, name="sack")


@prop("market", kind="apple")
def basket(k, kind=None, colour="#c08a4a", r=0.5):
    """The handle top is 0.95 high at r=0.5."""
    k.turn(0, 0.02, 0, [0.001, 0.7 * r, 0.98 * r], [0, 0, 0.45], shade(colour, -0.35), CLOTH)
    n = 20
    for i in range(7):  # woven rods go in and out around the uprights
        a = np.linspace(0, 2 * pi, 2 * n + 1)
        y = 0.05 + 0.062 * i
        q = (0.73 + 0.045 * i) * r
        k.path([((q + 0.02 * cos(n * b + pi * (i % 2))) * cos(b), y, (q + 0.02 * cos(n * b + pi * (i % 2))) * sin(b)) for b in a], 0.031, shade(colour, 0.1 * (i % 2)), CLOTH, n=6)
    for i in range(n):
        a = i * 2 * pi / n
        k.rod((0.72 * r * cos(a), 0.02, 0.72 * r * sin(a)), (1.02 * r * cos(a), 0.46, 1.02 * r * sin(a)), 0.02, shade(colour, -0.15), n=5)
    for j in range(2):  # a twisted rim and handle
        k.path([(1.03 * r * cos(b), 0.47 + 0.018 * sin(12 * b + pi * j), 1.03 * r * sin(b)) for b in np.linspace(0, 2 * pi, 49)], 0.03, shade(colour, 0.14 * j - 0.04), CLOTH, n=6)
        k.path([(r * cos(a) + 0.022 * cos(a) * cos(9 * a + pi * j), 0.42 + 0.95 * r * sin(a), 0.026 * sin(9 * a + pi * j)) for a in np.linspace(0, pi, 37)], 0.026, shade(colour, 0.14 * j - 0.04), CLOTH, n=6)
    if kind:
        heap(k, kind, 1.35 * r, 1.35 * r, 0.3, 2)


@prop("market")
def scales(k, tip=0.0):
    """Old shop scales with two pans. tip from -1 to 1."""
    k.soft(0, 0.08, 0, 0.95, 0.16, 0.55, "#c9543a", SHINY, e=0.3)
    k.soft(0, 0.2, 0, 0.6, 0.14, 0.36, "#c9543a", SHINY, e=0.3)
    k.box(0, 0.19, 0.185, 0.34, 0.09, 0.02, GOLD, SHINY)
    k.turn(0, 0.22, 0, [0.12, 0.06, 0.045, 0.07, 0.045, 0.04, 0.08, 0.001], [0, 0.06, 0.2, 0.25, 0.3, 0.52, 0.58, 0.66], GOLD, SHINY)
    a = 0.3 * tip
    k.path([(0.62 * x * cos(a), 0.8 - 0.62 * x * sin(a) + 0.07 * (1 - x * x) - 0.03, 0) for x in np.linspace(-1, 1, 11)], [0.022 + 0.022 * (1 - abs(x)) for x in np.linspace(-1, 1, 11)], GOLD, SHINY)
    k.rod((0, 0.86, 0), (0.12 * sin(a), 0.86 - 0.3 * cos(a), 0.06), 0.014, INK, n=6)
    _ring(k, 0, 0.62, 0.05, 0.13, 0.012, GOLD, SHINY, 13, pi, 2 * pi)
    for d in (-1, 1):
        x, y = 0.62 * d * cos(a), 0.8 - 0.62 * d * sin(a)
        k.ball(x, y, 0, 0.05, GOLD, SHINY, n=11, rows=8)
        for i in range(3):
            b = i * 2 * pi / 3 + 0.5
            k.rod((x, y, 0), (x + 0.27 * cos(b), y - 0.34, 0.27 * sin(b)), 0.01, IRON, n=5)
        k.turn(x, y - 0.44, 0, [0.001, 0.18, 0.3, 0.32, 0.31, 0.28, 0.16, 0.001], [0, 0.005, 0.08, 0.1, 0.115, 0.095, 0.03, 0.025], GOLD, SHINY)
    for i, h in enumerate((0.09, 0.07, 0.055)):  # weights
        k.turn(-0.3 + 0.62 * (0 if i < 1 else 1) - 0.02 * i, 0.165, 0.2 - 0.1 * (i == 2), [0.001, 0.5 * h, 0.5 * h, 0.2 * h, 0.3 * h, 0.001], [0, 0, h, 1.1 * h, 1.3 * h, 1.45 * h], IRON, SHINY, n=13)


@prop("market")
def cart(k, colour=WOOD, wheel=RED):
    """A hand cart along X, its handles toward +X."""
    for i in range(6):
        k.box(0, 0.95, -0.7 + 1.4 * (i + 0.5) / 6, 2.6, 0.09, 1.4 / 6 - 0.02, shade(colour, 0.05 * (i % 2)))
    for x in (-1.0, 0.0, 1.0):
        k.box(x, 0.87, 0, 0.13, 0.1, 1.45, DARKWOOD)
        for z in (-0.74, 0.74):
            k.box(x, 1.18, z * 1.03, 0.1, 0.56, 0.06, DARKWOOD)
            _bolts(k, [(x, y, z * 1.03 + 0.035 * (1 if z > 0 else -1)) for y in (1.08, 1.32)], 0.022)
    k.rod((-0.3, 0.72, -0.95), (-0.3, 0.72, 0.95), 0.06, IRON)
    for z in (-0.7, 0.7):
        for j in range(2):
            k.box(0, 1.1 + 0.23 * j, z, 2.6, 0.2, 0.07, shade(colour, 0.05 * j))
        a = np.linspace(0, 2 * pi, 33)
        Z = z * 1.25
        k.path([(-0.3 + 0.68 * cos(b), 0.72 + 0.68 * sin(b), Z) for b in a], 0.06, wheel, n=9)
        k.path([(-0.3 + 0.735 * cos(b), 0.72 + 0.735 * sin(b), Z) for b in a], 0.028, IRON, n=6)
        k.turn(-0.3, 0.72, Z, [0.001, 0.13, 0.15, 0.13, 0.001], [-0.12, -0.12, 0, 0.12, 0.12], wheel, R=tilt(pi / 2), n=17)
        k.turn(-0.3, 0.72, Z, [0.07, 0.07, 0.001], [-0.15, 0.15, 0.15], IRON, SHINY, R=tilt(pi / 2), n=13)
        for i in range(10):
            b = i * pi / 5
            k.rod((-0.3 + 0.1 * cos(b), 0.72 + 0.1 * sin(b), Z), (-0.3 + 0.66 * cos(b), 0.72 + 0.66 * sin(b), Z), 0.03, wheel, n=7)
        k.path([(1.2, 0.9, z * 0.8), (1.9, 1.1, z * 0.8), (2.5, 1.35, z * 0.8)], 0.05, DARKWOOD, bend=True)
        k.rod((2.42, 1.32, z * 0.8), (2.62, 1.4, z * 0.8), 0.062, INK)
        k.rod((1.1, 0.9, z * 0.8), (1.1, 0, z * 0.8), 0.05, DARKWOOD)
    k.box(-1.3, 1.2, 0, 0.08, 0.42, 1.4, colour)
    for i in range(3):  # a load: sacks and a blanket
        sack(k.m, k.at(-0.9 + 0.75 * i, 0.99, 0.18 * (-1) ** i), 0.4 * i, k.s, h=0.85 - 0.08 * (i % 2), colour=("#d3b27c", "#c9a46a")[i % 2])
        k.m.solids.pop()
    k.solid(0.1, 0, 2.9, 1.9, 1.4, name="cart")


@prop("market")
def shopping_cart(k, kind=None):
    """Pushed toward +X."""
    c = "#b9bdc9"
    for i, y in enumerate((0.85, 1.02, 1.2, 1.38, 1.55)):
        w, x, r = 1.2 + 0.3 * i / 4, 0.08 * i / 4, 0.03 if i in (0, 4) else 0.014
        for z in (-0.4, 0.4):
            k.rod((x - w / 2, y, z), (x + w / 2, y, z), r, c, SHINY, 7)
        for d in (-1, 1):
            k.rod((x + d * w / 2, y, -0.4), (x + d * w / 2, y, 0.4), r, c, SHINY, 7)
    for i in range(13):
        u = i / 12
        for z in (-0.4, 0.4):
            k.rod((-0.6 + 1.2 * u, 0.85, z), (-0.67 + 1.5 * u, 1.55, z), 0.012, c, SHINY, 5)
        if i < 10:
            k.rod((-0.6 + 1.2 * i / 9, 0.85, -0.4), (-0.6 + 1.2 * i / 9, 0.85, 0.4), 0.012, c, SHINY, 5)
    for i in range(8):
        z = -0.4 + 0.8 * i / 7
        k.rod((-0.6, 0.85, z), (0.6, 0.85, z), 0.012, c, SHINY, 5)
        k.rod((0.6, 0.85, z), (0.83, 1.55, z), 0.012, c, SHINY, 5)
        k.rod((-0.6, 0.85, z), (-0.67, 1.55, z), 0.012, c, SHINY, 5)
    for z in (-0.36, 0.36):
        k.path([(-0.6, 0.85, z), (-0.62, 0.5, z), (-0.5, 0.24, z), (0.6, 0.24, z)], 0.035, c, SHINY, bend=True)
        k.path([(0.55, 0.85, z), (0.3, 0.55, z), (0.2, 0.24, z)], 0.028, c, SHINY)
        for x in (-0.45, 0.55):
            k.box(x, 0.18, z, 0.06, 0.13, 0.1, IRON)
            k.turn(x, 0.1, z, [0.001, 0.1, 0.1, 0.001], [-0.035, -0.03, 0.03, 0.035], INK, R=tilt(pi / 2), n=17)
            k.turn(x, 0.1, z, [0.001, 0.045, 0.045, 0.001], [-0.045, -0.045, 0.045, 0.045], c, SHINY, R=tilt(pi / 2), n=13)
        k.rod((-0.67, 1.55, z), (-0.92, 1.75, z), 0.03, c, SHINY)
    for i in range(6):
        k.rod((-0.45 + 0.2 * i, 0.26, -0.36), (-0.45 + 0.2 * i, 0.26, 0.36), 0.014, c, SHINY, 5)
    k.rod((-0.92, 1.75, -0.44), (-0.92, 1.75, 0.44), 0.05, RED, n=17)
    for z in (-0.44, 0.44):
        k.rod((-0.92, 1.75, z - 0.03), (-0.92, 1.75, z + 0.03), 0.065, INK, n=15)
    if kind:
        heap(k, kind, 1.0, 0.7, 0.88, 2)
    k.solid(0, 0, 1.6, 0.9, 1.5, name="shopping cart")


@prop("market", s=2)
def bread(k, kind="loaf"):
    """loaf, bun or pampushka."""
    if kind == "loaf":
        k.soft(0, 0.15, 0, 0.86, 0.32, 0.42, "#c9803a", e=0.7, n=29, rows=15)
        k.soft(0, 0.06, 0, 0.8, 0.12, 0.38, "#e2b06a", e=0.6)
        for i in range(4):
            x = -0.27 + 0.18 * i
            a = np.linspace(-0.85, 0.85, 9)
            top = 0.315 - 0.5 * x * x
            k.path([(x + 0.09 * b, 0.13 + (top - 0.13) * cos(b), 0.2 * sin(b)) for b in a], [0.004 + 0.034 * cos(b) for b in a], "#f4d9a4", n=8)
            k.path([(x + 0.09 * b - 0.035, 0.135 + (top - 0.13) * cos(b), 0.2 * sin(b)) for b in a], [0.004 + 0.012 * cos(b) for b in a], "#9a5a26", n=6)
    else:
        k.ball(0, 0.12, 0, (0.22, 0.15, 0.22), "#d99a4e", SHINY)
        k.ball(0, 0.185, 0, (0.17, 0.1, 0.17), "#fbf4e6" if kind == "pampushka" else "#e9b468")
        for i in range(18):
            a, r = i * 2.4, 0.035 * (i + 0.5) ** 0.5
            y = 0.185 + 0.1 * max(0, 1 - (r / 0.17) ** 2) ** 0.5
            k.ball(r * cos(a), y, r * sin(a), (0.014, 0.007, 0.009), "#5fa544" if kind == "pampushka" else "#fbf1d8", R=rot(a), n=6, rows=5)


@prop("market", s=2)
def fish(k, colour="#7fa3bd"):
    """Along X, lying on its side at half height."""
    k.turn(-0.4, 0.16, 0, [0.03, 0.09, 0.17, 0.185, 0.13, 0.05, 0.001], [0, 0.12, 0.35, 0.52, 0.72, 0.84, 0.86], colour, SHINY, R=roll(-pi / 2), depth=0.65, round=True, n=25)
    k.ball(0.02, 0.09, 0, (0.38, 0.1, 0.085), shade(colour, 0.6), SHINY)
    for s in (-1, 1):  # tail, fins with rays
        k.sheet([[(-0.36, 0.16 - 0.03, 0), (-0.36, 0.16 + 0.03, 0)], [(-0.5, 0.16 + 0.03 * s, 0), (-0.52, 0.16 + 0.13 * s, 0.01)], [(-0.6, 0.16 + 0.05 * s, 0), (-0.72, 0.16 + 0.22 * s, 0)]], shade(colour, -0.2), CLOTH)
        for i in range(4):
            k.rod((-0.38, 0.16 + 0.01 * s, 0), (-0.6 - 0.035 * i, 0.16 + (0.06 + 0.045 * i) * s, 0.004), 0.006, shade(colour, -0.45), n=4)
        k.sheet([[(0.12, 0.13, 0.115 * s), (0.12, 0.1, 0.115 * s)], [(-0.04, 0.14, 0.16 * s), (-0.02, 0.04, 0.16 * s)]], shade(colour, -0.1), CLOTH)
        k.path([(0.2, 0.28, 0.07 * s), (0.17, 0.16, 0.118 * s), (0.21, 0.05, 0.07 * s)], 0.01, shade(colour, -0.4), n=5, bend=True)
        k.ball(0.31, 0.2, 0.078 * s, (0.04, 0.04, 0.03), CREAM, n=11, rows=8)
        k.ball(0.315, 0.2, 0.1 * s, (0.022, 0.022, 0.014), INK, SHINY, n=9, rows=7)
        for i in range(6):  # scales
            for j in range(3):
                x, y = 0.08 - 0.075 * i + 0.037 * (j % 2), 0.24 - 0.065 * j
                w = 0.115 * max(0, 1 - ((y - 0.16) / 0.19) ** 2) ** 0.5 * (1 - 1.1 * max(0, -x - 0.1))
                k.path([(x + 0.03 * cos(b), y + 0.03 * sin(b), (w + 0.004) * s) for b in np.linspace(1.9, 4.4, 6)], 0.005, shade(colour, -0.3), n=4)
    k.sheet([[(-0.14 + 0.09 * i, 0.32 + 0.01 * (i in (1, 2)), 0) for i in range(5)], [(-0.18 + 0.08 * i, 0.46 - 0.028 * i, 0) for i in range(5)]], shade(colour, -0.2), CLOTH)
    k.path([(0.45, 0.14, 0.02), (0.4, 0.125, 0.06)], 0.01, INK, n=5)


@prop("market", s=3)
def cup(k, colour=RED, drink="#5a3420"):
    k.turn(0, -0.0, 0, [0.001, 0.1, 0.2, 0.215, 0.2, 0.1, 0.001], [0, 0, 0.02, 0.034, 0.034, 0.016, 0.016], shade(colour, 0.35), SHINY)
    k.turn(0, 0.016, 0, [0.001, 0.075, 0.08, 0.125, 0.14, 0.145, 0.13, 0.12, 0.001], [0, 0, 0.02, 0.06, 0.16, 0.24, 0.24, 0.19, 0.19], colour, SHINY)
    k.turn(0, 0.2, 0, [0.1435, 0.1455], [0, 0.02], CREAM)
    k.can(0, 0.2, 0, 0.122, 0.008, drink, SHINY)
    k.path([(0.13, 0.2, 0), (0.2, 0.21, 0), (0.225, 0.15, 0), (0.19, 0.09, 0), (0.115, 0.075, 0)], [0.018, 0.018, 0.02, 0.018, 0.016], colour, SHINY, n=9, bend=True)
    k.rod((-0.05, 0.05, 0.19), (0.12, 0.045, 0.16), 0.008, "#c9ccd6", SHINY, 6)
    k.ball(0.14, 0.047, 0.155, (0.032, 0.01, 0.022), "#c9ccd6", SHINY, n=9, rows=6)


@prop("market", s=2)
def paper_cup(k, text="", colour="#f6efe2"):
    k.turn(0, 0, 0, [0.001, 0.08, 0.09, 0.125, 0.001], [0.01, 0.01, 0, 0.32, 0.32], colour)
    n = 28
    for i in range(n):  # a ribbed sleeve
        a = i * 2 * pi / n
        k.rod((0.107 * cos(a), 0.09, 0.107 * sin(a)), (0.124 * cos(a), 0.235, 0.124 * sin(a)), 0.009, shade("#a9713f", 0.08 * (i % 2)), n=5)
    k.turn(0, 0.09, 0, [0.104, 0.121], [0, 0.145], "#a9713f")
    k.turn(0, 0.31, 0, [0.12, 0.142, 0.142, 0.13, 0.125, 0.11, 0.108, 0.001], [0, 0.0, 0.022, 0.028, 0.062, 0.066, 0.05, 0.05], DARKWOOD)
    k.box(0.07, 0.365, 0, 0.035, 0.01, 0.05, INK)
    if text:
        k.label(0, 0.17, 0.13, 0.14, 0.07, text, "#a9713f")


@prop("market", s=2)
def cake(k, colour="#f4b6c8", candles=3, t=0.0):
    k.turn(0, 0, 0, [0.001, 0.2, 0.62, 0.66, 0.64, 0.001], [0, 0, 0.02, 0.05, 0.06, 0.045], CREAM, SHINY)
    for i, r in enumerate((0.5, 0.34)):
        c, o = (colour, CREAM)[i], (CREAM, colour)[i]
        y = 0.05 + 0.3 * i
        k.turn(0, y, 0, [0.001, r, r, r - 0.03, 0.001], [0, 0, 0.26, 0.3, 0.3], c, n=41)
        for j in range(18):  # icing that runs down, a piped foot, rosettes on the rim
            a = j * pi / 9
            L = 0.05 + 0.07 * abs(sin(2.7 * j + i))
            k.path([((r - 0.03) * cos(a), y + 0.3, (r - 0.03) * sin(a)), ((r + 0.012) * cos(a), y + 0.27, (r + 0.012) * sin(a)), ((r + 0.018) * cos(a), y + 0.24 - L, (r + 0.018) * sin(a))], [0.045, 0.05 * r / 0.5 + 0.005, 0.03], o, SHINY, n=8, bend=True)
            k.ball((r + 0.015) * cos(a), y + 0.02, (r + 0.015) * sin(a), 0.036, o, n=9, rows=7)
        for j in range(8 if i == 0 else 6):
            a = j * 2 * pi / (8 if i == 0 else 6)
            q = r - 0.075
            k.turn(q * cos(a), y + 0.3, q * sin(a), [0.06, 0.055, 0.03, 0.001], [0, 0.025, 0.05, 0.08], o, n=11)
            k.ball(q * cos(a), y + 0.4, q * sin(a), 0.036, RED, SHINY, n=11, rows=8)
    for i in range(candles):
        x = 0.13 * (i - (candles - 1) / 2)
        c = (BLUE, GOLD, RED)[i % 3]
        k.can(x, 0.64, 0, 0.02, 0.2, CREAM, n=9)
        k.path([(x + 0.021 * cos(b), 0.65 + 0.012 * b, 0.021 * sin(b)) for b in np.linspace(0, 15, 31)], 0.006, c, n=4)
        k.rod((x, 0.84, 0), (x, 0.87, 0), 0.004, INK, n=4)
        k.turn(x + 0.006 * sin(17 * t + i), 0.86, 0, [0.001, 0.025, 0.022, 0.001], [0, 0.03, 0.05, 0.1], "#ffd257", GLOW, n=9, round=True)


@prop("market", s=2)
def ice_cream(k, colours=("#f4b6c8", CREAM)):
    """Held by the cone."""
    k.turn(0, -0.2, 0, [0.001, 0.12, 0.13, 0.001], [0, 0.38, 0.41, 0.41], "#d99a4e", n=17)
    for s in (-1, 1):  # waffle lines
        for i in range(6):
            a = i * pi / 3
            k.path([((0.003 + 0.12 * u) * cos(a + 1.7 * s * u), -0.195 + 0.37 * u, (0.003 + 0.12 * u) * sin(a + 1.7 * s * u)) for u in np.linspace(0, 1, 9)], 0.006, "#a9682c", n=4)
    k.turn(0, 0.17, 0, [0.125, 0.145, 0.145, 0.12], [0, 0.0, 0.05, 0.05], "#c98a40", n=21)
    for i, c in enumerate(colours):
        r, y = 0.15 - 0.012 * i, 0.27 + 0.18 * i
        k.ball(0, y, 0, r, c, SHINY)
        for j in range(9):  # a ragged skirt under each scoop
            a = j * 0.7
            k.ball(r * 0.9 * cos(a), y - 0.09, r * 0.9 * sin(a), (0.045, 0.03 + 0.01 * (j % 3), 0.045), c, n=9, rows=7)
        for j in range(12):
            a, h = j * 2.4, 0.95 - 0.07 * j
            q = (1 - h * h) ** 0.5
            k.rod((r * q * cos(a), y + r * h, r * q * sin(a)), (r * q * cos(a) + 0.02 * sin(j), y + r * h + 0.004, r * q * sin(a) + 0.02 * cos(j)), 0.006, (RED, BLUE, GOLD, GREEN)[j % 4], n=5)
    y = 0.27 + 0.18 * len(colours) - 0.02
    k.ball(0, y, 0, 0.045, RED, SHINY)
    k.path([(0, y + 0.03, 0), (0.015, y + 0.08, 0), (0.05, y + 0.11, 0)], 0.006, "#5f7a3a", n=5, bend=True)
    k.box(-0.07, y - 0.0, 0.0, 0.035, 0.2, 0.05, "#c98a40", R=roll(0.35))


@prop("market", s=1.5)
def pizza(k, eaten=0):
    """Flat on the table, eight slices; eaten of them are gone."""
    k.turn(0, 0, 0, [0.001, 0.72, 0.74, 0.72, 0.001], [0, 0, 0.015, 0.03, 0.03], WOOD, n=41)
    k.box(0.88, 0.015, 0, 0.36, 0.03, 0.14, WOOD)
    for i in range(8 - eaten):
        a = np.linspace(i * pi / 4 + 0.025, (i + 1) * pi / 4 - 0.025, 7)
        c = a[3]
        tip = (0.03 * cos(c), 0.075, 0.03 * sin(c))
        k.sheet([[(x, 0.035, z) for x, _, z in [tip] * 7], [(0.6 * cos(b), 0.035, 0.6 * sin(b)) for b in a]], "#d99a4e")
        mid = lambda r, y: [(r * cos(b), y + 0.008 * sin(17 * b + 9 * r), r * sin(b)) for b in a]
        k.sheet([[tip] * 7, mid(0.2, 0.078), mid(0.4, 0.08), mid(0.57, 0.08)], "#f2c14e", SHINY)
        for b in (a[0], a[-1]):
            k.sheet([[(0.03 * cos(c), 0.075, 0.03 * sin(c)), (0.58 * cos(b), 0.078, 0.58 * sin(b))], [(0.03 * cos(c), 0.033, 0.03 * sin(c)), (0.58 * cos(b), 0.033, 0.58 * sin(b))]], "#d98a3e")
        k.path([(0.61 * cos(b), 0.075 + 0.008 * sin(23 * b), 0.61 * sin(b)) for b in a], [0.05 + 0.007 * sin(31 * b) for b in a], "#c9803a", n=10)
        for r, d in ((0.26, 0.05), (0.45, 0.2), (0.44, -0.17)):
            x, z = r * cos(c + d), r * sin(c + d)
            k.turn(x, 0.08, z, [0.001, 0.055, 0.06, 0.052, 0.001], [0, 0, 0.012, 0.018, 0.012], RED, SHINY, n=13)
        for j in range(4):
            r, d = 0.2 + 0.11 * j, 0.22 * (-1) ** j
            k.ball(r * cos(c + d), 0.088, r * sin(c + d), (0.03, 0.01, 0.014), ("#5fa544", "#2d2330")[j % 2], R=rot(j + i), n=8, rows=5)


# ---------- home ----------
def _front(k, x, y, z, w, h, colour, knob=None):
    """A framed cupboard door or drawer that faces +Z: a board, a raised frame, a sunk panel."""
    t = min(0.13, 0.24 * min(w, h))
    k.box(x, y, z, w, h, 0.05, colour)
    for s in (-1, 1):
        k.box(x + s * (w - t) / 2, y, z + 0.03, t, h, 0.04, shade(colour, 0.07))
        k.box(x, y + s * (h - t) / 2, z + 0.03, w - 2 * t, t, 0.04, shade(colour, 0.07))
    k.box(x, y, z + 0.02, w - 2.7 * t, h - 2.7 * t, 0.04, shade(colour, 0.04))
    if knob:
        k.turn(x + knob[0], y + knob[1], z + 0.05, [0.02, 0.02, 0.05, 0.045, 0.001], [0, 0.03, 0.05, 0.085, 0.1], GOLD, SHINY, R=tilt(pi / 2), n=15)


@prop("home")
def table(k, w=2.6, d=1.5, h=1.6, colour=WOOD, cloth=None):
    n = max(2, round(d / 0.36))
    for i in range(n):
        k.box(0, h - 0.055, -d / 2 + d * (i + 0.5) / n, w, 0.11, d / n - 0.008, shade(colour, 0.04 * (i % 2)))
    for s in (-1, 1):
        k.box(0, h - 0.21, s * (d / 2 - 0.14), w - 0.4, 0.2, 0.06, shade(colour, -0.12))
        k.box(s * (w / 2 - 0.16), h - 0.21, 0, 0.06, 0.2, d - 0.4, shade(colour, -0.12))
        for z in (-1, 1):
            x, q, H = s * (w / 2 - 0.17), z * (d / 2 - 0.17), h - 0.1
            k.box(x, H - 0.14, q, 0.16, 0.28, 0.16, shade(colour, -0.15))
            k.turn(x, 0, q, [0.001, 0.05, 0.06, 0.045, 0.075, 0.08, 0.055, 0.075, 0.075], [0, 0, 0.07, 0.12, 0.45 * H, 0.75 * H, H - 0.33, H - 0.3, H - 0.26], shade(colour, -0.15), n=17)
    if w > 2.2 and not cloth:
        _front(k, 0, h - 0.21, d / 2 - 0.1, 0.8, 0.18, colour, (0, 0))
    if cloth:
        k.box(0, h + 0.01, 0, w + 0.06, 0.02, d + 0.06, cloth, CLOTH)
        W, D = w / 2 + 0.04, d / 2 + 0.04
        run = [(-W, D), (W, D), (W, -D), (-W, -D), (-W, D)]
        p = np.concatenate([np.stack((np.linspace(a[0], b[0], 40), np.linspace(a[1], b[1], 40)), 1) for a, b in zip(run, run[1:])])
        s = np.arange(len(p)) * 0.33
        out = p / np.maximum(np.abs(p[:, :1]) / W, np.abs(p[:, 1:]) / D)
        out = out / np.linalg.norm(out, axis=1, keepdims=True)
        rows = [np.stack((p[:, 0] + e * out[:, 0] * (1 + np.sin(s)), np.full(len(p), y) + (0.03 * np.sin(0.5 * s) if y < h - 0.3 else 0), p[:, 1] + e * out[:, 1] * (1 + np.sin(s))), 1) for y, e in ((h + 0.015, 0.0), (h - 0.1, 0.012), (h - 0.28, 0.03), (h - 0.46, 0.045))]
        k.sheet(rows, cloth, CLOTH)
        low = rows[-1] + V(0, 0.05, 0)
        k.sheet([low + V(0, 0.05, 0) + 0.004 * np.c_[out[:, 0], 0 * s, out[:, 1]], low + 0.004 * np.c_[out[:, 0], 0 * s, out[:, 1]]], RED, CLOTH)
    k.solid(0, 0, w, d, h if h < 1.2 else 0.35, 0 if h < 1.2 else h - 0.35, name="table")


@prop("home")
def round_table(k, r=0.8, h=1.6, colour=CREAM, leg=IRON):
    k.turn(0, h - 0.09, 0, [0.001, 0.92 * r, r, r, 0.97 * r, 0.001], [0, 0, 0.03, 0.07, 0.09, 0.09], colour, n=41)
    k.turn(0, h - 0.085, 0, [r, r + 0.018, r + 0.018, r], [0, 0.0, 0.045, 0.045], leg, SHINY, n=41)
    k.turn(0, 0.2, 0, [0.09, 0.06, 0.05, 0.08, 0.05, 0.05, 0.13], [0, 0.1, 0.5, 0.56, 0.62, h - 0.45, h - 0.29], leg)
    for i in range(3):
        a = i * 2 * pi / 3 + 0.5
        c, s = cos(a), sin(a)
        k.path([(0.05 * c, 0.42, 0.05 * s), (0.24 * c, 0.3, 0.24 * s), (0.36 * c, 0.1, 0.36 * s), (0.5 * c, 0.035, 0.5 * s)], [0.04, 0.045, 0.04, 0.045], leg, bend=True)
        k.path([(0.05 * c, h - 0.45, 0.05 * s), (0.2 * c, h - 0.25, 0.2 * s), (0.45 * c, h - 0.1, 0.45 * s)], 0.028, leg, bend=True)
    k.solid(0, 0, 1.6 * r, 1.6 * r, 0.35, h - 0.35, name="round table")


@prop("home")
def chair(k, colour=WOOD, seat=None):
    """Seat height 0.95. Who sits looks to +Z."""
    k.box(0, 0.83, 0, 0.88, 0.1, 0.84, shade(colour, -0.12))
    k.soft(0, 0.905, 0.01, 0.96, 0.09, 0.92, seat or shade(colour, 0.05), CLOTH if seat else 80, e=0.25, n=25, rows=11)
    for x in (-0.4, 0.4):
        k.turn(x, 0, 0.36, [0.001, 0.035, 0.05, 0.045, 0.062, 0.05, 0.06], [0, 0, 0.1, 0.3, 0.5, 0.7, 0.8], colour, n=13)
        k.path([(x, 0, -0.44), (x, 0.5, -0.38), (x, 1.0, -0.39), (x, 1.6, -0.43), (x, 2.2, -0.5)], [0.045, 0.055, 0.058, 0.05, 0.045], colour, bend=True)
        k.turn(x, 2.19, -0.5, [0.03, 0.06, 0.05, 0.001], [0, 0.04, 0.1, 0.13], colour, n=13)
        k.rod((x, 0.3, 0.36), (x, 0.3, -0.4), 0.03, colour)
    k.rod((-0.4, 0.42, 0.36), (0.4, 0.42, 0.36), 0.03, colour)
    u = np.linspace(-1, 1, 9)
    for y, z, h in ((2.02, -0.48, 0.2), (1.24, -0.4, 0.1)):  # curved rails with thickness
        for e in (0, 0.05):
            k.sheet([[(0.38 * q, y + s * h / 2 + (0.05 * (1 - q * q) if s > 0 and h > 0.15 else 0), z - 0.03 * (1 - q * q) + e) for q in u] for s in (1, -1)], shade(colour, 0.08), CLOTH)
        for s in (1, -1):
            k.path([(0.38 * q, y + s * h / 2 + (0.05 * (1 - q * q) if s > 0 and h > 0.15 else 0), z - 0.03 * (1 - q * q) + 0.025) for q in u], 0.03, shade(colour, 0.08), n=8)
    for i in range(4):
        x = -0.24 + 0.16 * i
        k.rod((x, 1.24, -0.41), (x, 1.95, -0.48), 0.026, colour)
    k.solid(0, 0, 0.95, 0.9, 0.94, name="chair")
    k.solid(0, -0.42, 0.95, 0.12, 2.2, name="chair back")


@prop("home")
def stool(k, colour=RED, h=0.95):
    k.turn(0, h - 0.17, 0, [0.001, 0.4, 0.42, 0.42, 0.001], [0, 0, 0.03, 0.08, 0.08], WOOD)
    k.turn(0, h - 0.1, 0, [0.001, 0.41, 0.45, 0.43, 0.32, 0.001], [0, 0, 0.04, 0.08, 0.1, 0.1], colour, CLOTH, round=True, n=33)
    k.turn(0, h - 0.075, 0, [0.44, 0.462, 0.44], [0, 0.015, 0.03], shade(colour, -0.3), n=33)
    k.ball(0, h, 0, (0.05, 0.014, 0.05), shade(colour, -0.25), n=11, rows=7)
    for i in range(4):
        a, b = i * pi / 2 + pi / 4, (i + 1) * pi / 2 + pi / 4
        k.path([(0.26 * cos(a), h - 0.15, 0.26 * sin(a)), (0.35 * cos(a), 0.35, 0.35 * sin(a)), (0.4 * cos(a), 0, 0.4 * sin(a))], [0.045, 0.055, 0.035], WOOD, bend=True)
        y = 0.3 + 0.12 * (i % 2)
        q = 0.36
        k.rod((q * cos(a), y, q * sin(a)), (q * cos(b), y, q * sin(b)), 0.028, WOOD)
    k.solid(0, 0, 0.8, 0.8, h - 0.01, name="stool")


@prop("home")
def sofa(k, colour=TEAL, w=4.2, pillows=(GOLD, RED)):
    """Seat height 0.95. An armchair is w=2."""
    dark = shade(colour, -0.12)
    k.soft(0, 0.5, 0, w, 0.62, 1.7, dark, CLOTH, e=0.25, n=37)
    k.rod((-w / 2 + 0.2, 0.27, 0.8), (w / 2 - 0.2, 0.27, 0.8), 0.03, shade(colour, 0.2), CLOTH)
    n = max(1, round((w - 0.7) / 1.5))
    q = (w - 0.7) / n
    for i in range(n):
        x = -w / 2 + 0.35 + q * (i + 0.5)
        k.soft(x, 0.8, 0.12, q - 0.03, 0.34, 1.42, colour, CLOTH, e=0.4, n=29, rows=13)
        k.soft(x, 1.45, -0.56, q - 0.03, 1.15, 0.42, colour, CLOTH, R=tilt(-0.12), e=0.45, n=29, rows=15)
        for s in (-1, 1):  # piping round the cushions and buttons in the back
            a, b = (q - 0.03) / 2 - 0.05, 0.71 - 0.05
            c = [(x + a * np.sign(cos(t)) * abs(cos(t)) ** 0.4, 0.8 + 0.1 * s, 0.12 + b * np.sign(sin(t)) * abs(sin(t)) ** 0.4) for t in np.linspace(0, 2 * pi, 41)]
            k.path([(u * 0.997 + x * 0.003, y, v) for u, y, v in c], 0.02, shade(colour, 0.22), CLOTH, n=6)
            for y in (1.3, 1.65):
                k.ball(x + 0.24 * s * (q - 0.03), y, -0.34 - 0.12 * (y - 1.45), (0.045, 0.045, 0.025), shade(colour, -0.3), n=11, rows=8)
    k.soft(0, 1.2, -0.8, w - 0.2, 1.7, 0.3, dark, CLOTH, e=0.25, n=37)
    for x in (-1, 1):
        a = x * (w / 2 - 0.17)
        k.soft(a, 0.75, 0.02, 0.38, 1.0, 1.7, shade(colour, -0.06), CLOTH, e=0.35)
        k.turn(a, 1.2, -0.8, [0.001, 0.2, 0.235, 0.235, 0.2, 0.001], [0, 0, 0.05, 1.62, 1.68, 1.68], shade(colour, -0.02), CLOTH, R=tilt(pi / 2), n=25)
        k.ball(a, 1.2, 0.885, (0.09, 0.09, 0.02), shade(colour, -0.35), n=17, rows=9)
        _ring(k, a, 1.2, 0.875, 0.18, 0.018, shade(colour, 0.22), CLOTH, 21)
        for z in (-0.65, 0.65):
            k.turn(x * (w / 2 - 0.3), 0, z, [0.001, 0.05, 0.055, 0.09, 0.08], [0, 0, 0.03, 0.14, 0.22], DARKWOOD, n=15)
    for i, c in enumerate(pillows):
        x = (-1) ** i * (w / 2 - 0.85)
        if abs(x) > 0.3:
            R = roll(0.2 * (-1) ** i) @ tilt(-0.25)
            k.soft(x, 1.35, -0.22, 0.8, 0.75, 0.3, c, CLOTH, R=R, e=0.62, n=25, rows=13)
            g = k.sub(x, 1.35, -0.22, R=R)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    g.ball(0.37 * sx, 0.345 * sy, 0, 0.045, shade(c, 0.35), CLOTH, n=9, rows=7)
            for j in range(3):
                g.path([(-0.3 + 0.6 * u, -0.17 + 0.17 * j, 0.155 - 0.2 * (u - 0.5) ** 2 - 0.1 * abs(j - 1) * 0.3) for u in np.linspace(0, 1, 7)], 0.014, shade(c, 0.4), CLOTH, n=5)
    k.solid(0, 0, w, 1.7, 0.94, name="sofa")
    k.solid(0, -0.72, w, 0.4, 2.0, name="sofa back")


@prop("home")
def bed(k, colour=BLUE, w=2.4, frame=WOOD):
    """The head is at -Z, 5 long. The mattress top is 1.05 high."""
    k.box(0, 0.42, 0, w, 0.36, 4.9, frame)
    for z, h in ((-2.45, 2.3), (2.45, 1.2)):
        for s in (-1, 1):
            k.box(s * (w / 2 + 0.02), h / 2, z, 0.17, h, 0.2, shade(frame, -0.12))
            k.turn(s * (w / 2 + 0.02), h, z, [0.06, 0.11, 0.12, 0.08, 0.001], [0, 0.03, 0.09, 0.17, 0.2], shade(frame, -0.12), n=17)
        k.box(0, h - 0.12, z, w, 0.2, 0.14, frame)
        k.box(0, 0.42, z, w, 0.3, 0.12, frame)
        q = round(w / 0.4)
        f = 0.05 if z > 0 else 0.06
        for i in range(q):
            k.box((i - (q - 1) / 2) * (w - 0.2) / q, (h + 0.35) / 2, z, (w - 0.2) / q - 0.05, h - 0.75, f, shade(frame, 0.07 * (i % 2)))
    k.soft(0, 0.82, 0, w - 0.06, 0.5, 4.7, CREAM, CLOTH, e=0.2, n=33)
    # A quilt: raised squares between seams, falling over the sides.
    x, z = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-0.95, 2.36, 49))
    X = x * (w / 2 + 0.05)
    edge = np.clip((np.abs(x) - 0.9) / 0.1, 0, 1) ** 2
    y = 1.12 + 0.045 * np.abs(np.sin(X * pi / 0.6) * np.sin(z * pi / 0.6)) ** 0.5 + 0.03 * np.sin(1.7 * z + 2 * x) - 0.55 * edge
    k.sheet(np.stack((X, y, z), 2)[::-1], colour, CLOTH)
    for i in range(int(w / 0.6) + 1):
        for j in range(5):
            if (i + j) % 2 == 0:
                a, b = (i - w / 1.2) * 0.6 + 0.3, -0.6 + 0.6 * j
                if abs(a) < w / 2 - 0.2:
                    for e in range(5):
                        k.ball(a + 0.08 * cos(e * 1.26), 1.175 + 0.03 * sin(1.7 * b), b + 0.3 + 0.08 * sin(e * 1.26), (0.055, 0.012, 0.055), shade(colour, 0.5), CLOTH, n=8, rows=5)
    k.soft(0, 1.08, -1.05, w + 0.07, 0.3, 0.5, shade(colour, 0.55), CLOTH, e=0.45, n=29)
    for s in (-1, 1) if w > 2 else (0,):
        k.soft(s * w * 0.23, 1.18, -1.85, w * 0.45 if s else w * 0.7, 0.36, 0.8, "#ffffff", CLOTH, e=0.62, n=29, rows=13, R=rot(0.06 * s))
        k.path([(s * w * 0.23 - 0.2 * w + 0.4 * w * u, 1.33 + 0.02 * sin(9 * u), -1.85 + 0.03 * sin(7 * u)) for u in np.linspace(0, 1, 9)], 0.01, "#c9cede", CLOTH, n=5)
    k.solid(0, 0, w, 4.9, 1.1, name="bed")


@prop("home")
def wardrobe(k, colour=WOOD, w=2.4, h=4.4, open=0.0):
    """open from 0 to 1 swings the doors."""
    k.box(0, h / 2, -0.5, w, h, 0.08, shade(colour, -0.3))
    for x in (-1, 1):
        k.box(x * w / 2, h / 2, 0, 0.1, h, 1.05, colour)
        k.turn(x * (w / 2 - 0.1), 0, 0.42, [0.001, 0.08, 0.11, 0.08], [0, 0, 0.07, 0.14], DARKWOOD, n=13)
        q = k.sub(x * (w / 2 - 0.02), 0, 0.53, x * 1.9 * open)
        W = w / 2 - 0.04
        _front(q, -x * w / 4, h * 0.66, 0, W, h * 0.56, shade(colour, 0.07))
        _front(q, -x * w / 4, h * 0.24, 0, W, h * 0.27, shade(colour, 0.07))
        q.box(-x * w / 4, h * 0.5, -0.02, W, h - 0.35, 0.05, shade(colour, 0.02))
        q.rod((-x * (w / 2 - 0.1), h * 0.44, 0.13), (-x * (w / 2 - 0.1), h * 0.53, 0.13), 0.025, GOLD, SHINY)
        for y in (h * 0.44, h * 0.53):
            q.ball(-x * (w / 2 - 0.1), y, 0.1, 0.04, GOLD, SHINY, n=11, rows=8)
        for y in (h * 0.2, h * 0.8):
            q.rod((0, y - 0.09, 0.03), (0, y + 0.09, 0.03), 0.03, GOLD, SHINY)
    for y, e, t in ((0.12, 0.08, 0.16), (h - 0.05, 0.1, 0.12), (h + 0.05, 0.22, 0.09), (h + 0.13, 0.32, 0.07)):
        k.box(0, y, 0.0, w + e, t, 1.06 + e, colour if t > 0.1 else shade(colour, 0.08))
    k.rod((-w / 2, h * 0.84, 0), (w / 2, h * 0.84, 0), 0.03, IRON)
    for i in range(5):
        x, c = -w * 0.36 + w * 0.18 * i, (RED, GOLD, BLUE, GREEN, CREAM)[i]
        k.soft(x, h * 0.62, 0, 0.2, 1.6, 0.7, c, CLOTH, e=0.45, n=17, rows=11)
        k.path([(x, h * 0.84 - 0.03, 0.03), (x, h * 0.84 + 0.05, 0), (x, h * 0.84 - 0.08, 0)], 0.012, "#c9ccd6", n=5, bend=True)
        k.path([(x, h * 0.8 - 0.1, -0.32), (x, h * 0.8, 0), (x, h * 0.8 - 0.1, 0.32)], 0.02, WOOD, n=6)
    k.soft(0.3, h + 0.33, 0.05, 1.1, 0.36, 0.7, "#8f5a3a", e=0.25)  # a suitcase on top
    for x in (0.0, 0.6):
        k.box(x, h + 0.33, 0.05, 0.08, 0.38, 0.72, DARKWOOD)
    k.solid(0, 0, w, 1.1, h, name="wardrobe")


BOOKS = (RED, GOLD, BLUE, GREEN, CREAM, TEAL, "#8d63c9", "#e08a2e")


@prop("home")
def bookshelf(k, w=2.4, h=4.2, colour=WOOD, seed=0):
    r = np.random.default_rng(seed)
    n = max(2, round(h / 0.95))
    k.box(0, h / 2, -0.33, w, h, 0.05, shade(colour, -0.25))
    for x in (-1, 1):
        k.box(x * w / 2, h / 2, 0, 0.1, h, 0.72, colour)
        k.box(x * w / 2, h / 2, 0.36, 0.14, h - 0.3, 0.05, shade(colour, 0.08))
    for y, e, t in ((0.12, 0.1, 0.18), (h + 0.02, 0.14, 0.1), (h + 0.1, 0.26, 0.07)):
        k.box(0, y, 0.0, w + e, t, 0.74 + e, shade(colour, 0.05))
    for i in range(n + 1):
        y = 0.08 + (h - 0.14) * i / n
        k.box(0, y, 0, w, 0.08, 0.72, colour)
        k.box(0, y, 0.36, w, 0.1, 0.03, shade(colour, 0.08))
        if i == n:
            break
        x = -w / 2 + 0.1
        while x < w / 2 - 0.25:
            b = r.uniform(0.1, 0.17)
            t = r.random()
            y0 = y + 0.04
            if t < 0.1 and x < w / 2 - 0.5:  # a vase, a globe or a plant between the books
                c = BOOKS[r.integers(8)]
                if t < 0.035:
                    k.turn(x + 0.17, y0, 0.05, [0.001, 0.09, 0.15, 0.13, 0.06, 0.09], [0, 0, 0.14, 0.26, 0.38, 0.46], c, SHINY, round=True, n=21)
                elif t < 0.07:
                    k.ball(x + 0.17, y0 + 0.2, 0.05, 0.15, c, SHINY)
                    k.turn(x + 0.17, y0, 0.05, [0.001, 0.1, 0.03], [0, 0, 0.06], GOLD, SHINY, n=15)
                else:
                    k.turn(x + 0.17, y0, 0.05, [0.001, 0.09, 0.13, 0.11], [0, 0, 0.18, 0.18], "#c9643a", n=17)
                    k.leaves(x + 0.17, y0 + 0.3, 0.05, 0.12, "#5fa544", 20, 0.15, int(100 + x * 9 + i))
                x += 0.38
                continue
            q, c = r.uniform(0.5, 0.68), BOOKS[r.integers(8)]
            z = r.uniform(-0.02, 0.05)
            lean = 0.16 if t > 0.94 else 0.0
            g = k.sub(x + b / 2 + (0.05 if lean else 0), y0, z, R=roll(-lean))
            # A spine with bands, boards that stand out over the pages.
            g.box(0, q / 2, 0, b - 0.045, q - 0.03, 0.42, "#efe4cb")
            for s in (-1, 1):
                g.box(s * (b / 2 - 0.018), q / 2, 0, 0.022, q, 0.45, c)
            g.turn(0, 0, 0.19, [b / 2 - 0.007] * 2, [0, q], c, n=13, depth=0.75)
            for e in (0.14, 0.8) if r.random() < 0.7 else (0.5,):
                g.turn(0, q * e, 0.192, [b / 2 - 0.003] * 2, [0, 0.03], GOLD if c != GOLD else DARKWOOD, n=13, depth=0.75)
            x += b + (0.12 if lean else 0)
    k.solid(0, 0, w, 0.72, h, name="bookshelf")


@prop("home")
def floor_lamp(k, colour=GOLD, lit=True, h=3.4):
    k.turn(0, 0, 0, [0.001, 0.36, 0.38, 0.34, 0.12, 0.05, 0.04], [0, 0, 0.03, 0.06, 0.1, 0.16, 0.3], IRON)
    k.can(0, 0.2, 0, 0.033, h - 0.4, IRON)
    for y in (0.9, 0.5 * h, h - 0.85):
        k.turn(0, y, 0, [0.03, 0.065, 0.065, 0.03], [0, 0.03, 0.07, 0.1], GOLD, SHINY, n=17)
    k.turn(0, h - 0.7, 0, [0.52, 0.3], [0, 0.72], colour, GLOW if lit else CLOTH, n=33)
    for i in range(16):  # pleats
        a = i * pi / 8
        k.rod((0.525 * cos(a), h - 0.7, 0.525 * sin(a)), (0.305 * cos(a), h + 0.02, 0.305 * sin(a)), 0.012, shade(colour, -0.2), CLOTH, n=5)
    for y, r in ((h - 0.7, 0.53), (h + 0.02, 0.31)):
        k.turn(0, y - 0.03, 0, [r, r + 0.015, r + 0.015, r], [0, 0, 0.06, 0.06], shade(colour, -0.35), CLOTH, n=33)
    for i in range(34):  # a fringe
        a = i * 2 * pi / 34
        k.rod((0.53 * cos(a), h - 0.72, 0.53 * sin(a)), (0.53 * cos(a), h - 0.84, 0.53 * sin(a)), 0.014, shade(colour, -0.2 if i % 2 else 0.1), CLOTH, n=5)
    k.rod((0.12, h - 0.72, 0.05), (0.12, h - 1.05, 0.05), 0.008, GOLD, n=5)
    k.ball(0.12, h - 1.08, 0.05, 0.03, GOLD, SHINY, n=9, rows=7)
    k.solid(0, 0, 0.6, 0.6, h, name="floor lamp")


@prop("home", s=2)
def desk_lamp(k, colour=RED, lit=True):
    k.turn(0, 0, 0, [0.001, 0.2, 0.21, 0.17, 0.05], [0, 0, 0.03, 0.06, 0.08], colour, SHINY)
    for z in (-0.02, 0.02):
        k.path([(0, 0.06, z), (-0.14, 0.42, z), (0.12, 0.72, z)], 0.014, "#c9ccd6")
    for x, y in ((0, 0.08), (-0.14, 0.42), (0.12, 0.72)):
        k.turn(x, y, -0.04, [0.001, 0.035, 0.035, 0.001], [0, 0, 0.08, 0.08], IRON, SHINY, R=tilt(pi / 2), n=15)
    k.path([(-0.09 - 0.05 * sin(40 * u) * 0.25 + 0.2 * u, 0.44 + 0.22 * u, 0.01 * cos(40 * u)) for u in np.linspace(0, 1, 41)], 0.006, IRON, n=4)
    q = k.sub(0.12, 0.72, 0, R=roll(0.5))
    q.turn(0, 0, 0, [0.19, 0.21, 0.2, 0.12, 0.07, 0.055, 0.03], [-0.24, -0.26, -0.25, -0.12, -0.04, 0.03, 0.05], colour, SHINY)
    q.ball(0, -0.18, 0, 0.09, "#ffe6a0", GLOW if lit else SHINY)
    q.can(0, 0.04, 0, 0.022, 0.05, IRON, n=11)


@prop("home", lit=True)
def ceiling_lamp(k, colour=RED, lit=True, drop=1.6):
    """The place is the ceiling."""
    k.turn(0, -0.12, 0, [0.03, 0.12, 0.2, 0.2], [0, 0.03, 0.09, 0.12], CREAM, n=25)
    k.rod((0, 0, 0), (0, -drop, 0), 0.02, INK, n=6)
    k.turn(0, -drop - 0.03, 0, [0.09, 0.1, 0.06, 0.03], [0, 0.06, 0.13, 0.18], GOLD, SHINY, n=17)
    k.turn(0, -drop - 0.45, 0, [0.62, 0.55, 0.3, 0.08, 0.001], [0, 0.16, 0.38, 0.47, 0.47], colour, SHINY, n=33, round=True)
    k.turn(0, -drop - 0.44, 0, [0.6, 0.53, 0.28], [0, 0.15, 0.36], CREAM, CLOTH, n=33, round=True)
    k.turn(0, -drop - 0.475, 0, [0.6, 0.64, 0.64, 0.6], [0, 0, 0.05, 0.05], shade(colour, -0.25), SHINY, n=33)
    k.ball(0, -drop - 0.42, 0, 0.2, "#ffe6a0", GLOW if lit else SHINY)


@prop("home", w=3)
def rug(k, w=3.4, d=2.2, colours=(RED, CREAM, BLUE)):
    a, b, c = (tuple(colours) * 3)[:3]
    for i, (e, col) in enumerate(((0, a), (0.13, b), (0.19, a), (0.42, c), (0.48, b), (0.53, c))):
        k.box(0, 0.014 + 0.004 * i, 0, w - 2 * e, 0.024, d - 2 * e, col, CLOTH)
    y = 0.05
    for s in (-1, 1):  # a row of diamonds along the border
        for axis, L in ((0, w - 0.6), (1, d - 0.6)):
            n = max(3, round(L / 0.3))
            for i in range(n):
                u = (i - (n - 1) / 2) * L / n
                x, z = (u, s * (d / 2 - 0.305)) if axis == 0 else (s * (w / 2 - 0.305), u)
                k.box(x, y - 0.018, z, 0.11, 0.024, 0.11, b if i % 2 else c, CLOTH, R=rot(pi / 4))
    W, D = w / 2 - 0.55, d / 2 - 0.55
    for i, (q, col) in enumerate(((1, b), (0.8, a), (0.55, b), (0.35, c))):  # a medallion
        p = [(q * W * 0.8, 0), (0, q * D * 0.95), (-q * W * 0.8, 0), (0, -q * D * 0.95)]
        e = y - 0.008 + 0.004 * i
        k.sheet([[(p[3][0], e, p[3][1]), (p[0][0], e, p[0][1])], [(p[2][0], e, p[2][1]), (p[1][0], e, p[1][1])]], col, CLOTH)
    for sx in (-1, 1):
        for sz in (-1, 1):
            for j in range(4):
                t = j * pi / 2 + pi / 4
                k.ball(sx * W * 0.82 + 0.09 * cos(t), y - 0.002, sz * D * 0.75 + 0.09 * sin(t), (0.08, 0.006, 0.045), (a, b)[j % 2], CLOTH, R=rot(-t), n=9, rows=5)
    n = round(d / 0.08)
    for x in (-1, 1):
        for i in range(n):
            z = -d / 2 + d * (i + 0.5) / n
            k.path([(x * w / 2, 0.02, z), (x * (w / 2 + 0.1), 0.022, z + 0.015 * sin(5 * i)), (x * (w / 2 + 0.2), 0.012, z + 0.03 * sin(3 * i))], 0.014, colours[1], CLOTH, n=5)


@prop("home", text="КІНО")
def tv(k, text=None, colour="#3d6fb5", w=2.4, on=True):
    """A flat set on its stand. The origin is the middle of its foot."""
    h = w * 0.58
    k.soft(0, 0.04, 0, w * 0.4, 0.07, 0.45, INK, SHINY, e=0.3)
    k.turn(0, 0.06, 0, [0.12, 0.06, 0.06], [0, 0.05, 0.25], INK, SHINY)
    y = 0.28 + h / 2
    k.soft(0, y, 0, w, h, 0.12, INK, SHINY, e=0.08, n=33, rows=13)
    k.soft(0, y, -0.09, w * 0.6, h * 0.6, 0.16, "#2c2a36", e=0.25)
    k.box(0, y + 0.015, 0.06, w - 0.12, h - 0.14, 0.02, colour if on else "#1c1a24", GLOW if on else GLASS)
    k.ball(w / 2 - 0.12, 0.28 + 0.035, 0.065, 0.014, RED if not on else "#3fdc6a", GLOW, n=7, rows=5)
    k.box(0, 0.28 + 0.03, 0.062, 0.16, 0.02, 0.01, "#8f939f")
    if text and on:
        k.label(0, y, 0.09, w * 0.75, h * 0.36, text, colour)
    elif on:  # a landscape on the screen
        k.ball(-w * 0.17, y - h * 0.3, 0.071, (w * 0.24, h * 0.16, 0.004), "#6fae45", GLOW)
        k.ball(w * 0.18, y - h * 0.32, 0.072, (w * 0.25, h * 0.12, 0.004), "#4c8f45", GLOW)
        k.ball(w * 0.24, y + h * 0.2, 0.071, (0.12, 0.12, 0.004), "#ffe487", GLOW)
        for x in (-0.3, -0.24, -0.17):
            k.ball(x * w, y + h * 0.18 + 0.03 * (x == -0.24), 0.071, (0.12, 0.07, 0.004), "#ffffff", GLOW)


@prop("home")
def fridge(k, colour="#d9e6e4", open=0.0):
    """open from 0 to 1. Food stands inside."""
    for x in (-0.72, 0.72):
        k.box(x, 2.0, 0, 0.12, 4.0, 1.4, colour)
        k.can(x * 0.85, 0, 0.55, 0.06, 0.05, INK, n=11)
    k.box(0, 2.0, -0.66, 1.5, 4.0, 0.1, "#ffffff")
    for y in (0.06, 1.2, 2.0, 2.75, 3.94):
        k.box(0, y, 0, 1.4, 0.1 if y in (0.06, 3.94) else 0.05, 1.3, colour if y in (0.06, 3.94) else "#cfe3ea")
    if open > 0.02:
        for i, (x, y, c) in enumerate([(-0.4, 1.23, GREEN), (0.1, 1.23, RED), (0.45, 1.23, GOLD), (-0.35, 2.03, CREAM), (0.3, 2.03, "#f0912a"), (0, 2.78, BLUE), (0.4, 2.78, RED)]):
            h = 0.36 + 0.09 * (i % 3)
            k.turn(x, y, 0.1, [0.001, 0.14, 0.15, 0.15, 0.08, 0.08, 0.001], [0, 0, 0.03, 0.7 * h, 0.85 * h, h, h], c, SHINY, n=17)
            k.turn(x, y + 0.2 * h, 0.1, [0.153, 0.153], [0, 0.35 * h], CREAM, n=17)
        for x in (-0.34, 0.34):
            k.box(x, 0.62, 0.45, 0.6, 0.55, 0.05, "#bfe0ea", GLASS)
        k.box(0, 3.87, 0.2, 0.7, 0.05, 0.4, "#fff6d8", GLOW)
    q = k.sub(0.78, 0, 0.72, 1.9 * open)
    for y, h in ((1.34, 2.62), (3.35, 1.26)):  # two doors with a rubber seal between them
        q.soft(-0.78, y, 0.06, 1.56, h, 0.22, colour, SHINY, e=0.12, n=29, rows=13)
        q.box(-0.78, y, -0.05, 1.5, h - 0.03, 0.05, "#5a5f70")
    q.box(-0.78, 2.69, 0.02, 1.52, 0.1, 0.14, "#5a5f70")
    for y, h in ((1.95, 0.55), (2.95, 0.45)):
        q.path([(-1.36, y, 0.15), (-1.36, y + 0.03, 0.27), (-1.36, y + h - 0.03, 0.27), (-1.36, y + h, 0.15)], 0.035, "#8f939f", SHINY, bend=True)
    q.box(-0.4, 3.75, 0.175, 0.34, 0.09, 0.015, "#8f939f", SHINY)
    # Magnets, a note and a drawing.
    q.box(-0.7, 3.25, 0.178, 0.32, 0.4, 0.008, "#fff8c9", R=roll(0.06))
    for i in range(4):
        q.box(-0.7, 3.36 - 0.07 * i, 0.186, 0.22 - 0.04 * (i % 2), 0.014, 0.004, "#6a7bb0", R=roll(0.06))
    q.ball(-0.69, 3.43, 0.19, (0.04, 0.04, 0.025), RED, SHINY, n=11, rows=8)
    q.box(-0.52, 1.95, 0.178, 0.5, 0.4, 0.008, "#ffffff", R=roll(-0.05))
    q.ball(-0.6, 2.03, 0.186, (0.06, 0.06, 0.004), GOLD, n=13, rows=7)
    q.box(-0.45, 1.88, 0.186, 0.14, 0.12, 0.004, RED, R=roll(-0.05))
    q.box(-0.45, 1.94, 0.187, 0.11, 0.11, 0.004, BLUE, R=roll(pi / 4))
    q.ball(-0.52, 2.13, 0.19, (0.035, 0.035, 0.025), GREEN, SHINY, n=11, rows=8)
    k.solid(0, 0, 1.56, 1.6, 4.0, name="fridge")


@prop("home")
def stove(k, colour=CREAM, lit=False):
    k.box(0, 1.0, 0, 1.6, 1.86, 1.36, colour)
    k.box(0, 0.06, -0.05, 1.45, 0.12, 1.2, INK)
    k.box(0, 0.88, 0.7, 1.44, 1.06, 0.07, shade(colour, 0.1))
    k.box(0, 0.83, 0.735, 1.14, 0.76, 0.03, "#26232e", SHINY)
    k.box(0, 0.83, 0.75, 0.98, 0.6, 0.02, "#ff9a3a" if lit else "#3a3644", GLOW if lit else GLASS)
    for y in (0.72, 0.92):
        for i in range(2):
            k.rod((-0.45, y, 0.764), (0.45, y, 0.764), 0.008, "#8f939f", n=5)
    k.rod((-0.56, 1.32, 0.84), (0.56, 1.32, 0.84), 0.035, "#c9ccd6", SHINY)
    for x in (-0.48, 0.48):
        k.rod((x, 1.32, 0.72), (x, 1.32, 0.84), 0.028, "#c9ccd6", SHINY)
    k.box(0, 0.24, 0.7, 1.44, 0.2, 0.07, shade(colour, 0.1))
    k.rod((-0.2, 0.25, 0.77), (0.2, 0.25, 0.77), 0.022, "#c9ccd6", SHINY)
    k.box(0, 1.68, 0.7, 1.56, 0.32, 0.08, "#c9ccd6", SHINY)
    for i in range(5):
        x = -0.6 + 0.3 * i
        k.turn(x, 1.68, 0.73, [0.1, 0.1, 0.075, 0.07, 0.001], [0, 0.02, 0.03, 0.09, 0.09], INK, SHINY, R=tilt(pi / 2), n=21)
        k.box(x, 1.72, 0.825, 0.014, 0.07, 0.01, CREAM)
        k.ball(x + 0.1, 1.77, 0.745, 0.012, RED, GLOW if lit else SHINY, n=6, rows=5)
    k.box(0, 1.93, 0, 1.62, 0.06, 1.42, "#3a3744", SHINY)
    for i in range(4):
        x, z = -0.38 + 0.76 * (i % 2), -0.3 + 0.62 * (i // 2)
        k.turn(x, 1.95, z, [0.001, 0.15, 0.15, 0.1, 0.001], [0, 0, 0.025, 0.035, 0.035], "#8f939f", n=21)
        if lit:
            for j in range(12):
                a = j * pi / 6
                k.ball(x + 0.16 * cos(a), 1.985, z + 0.16 * sin(a), (0.022, 0.03, 0.022), "#4aa3ff", GLOW, n=7, rows=5)
        for j in range(4):  # iron grates
            a = j * pi / 2 + pi / 4
            k.path([(x + 0.07 * cos(a), 2.01, z + 0.07 * sin(a)), (x + 0.27 * cos(a), 2.01, z + 0.27 * sin(a)), (x + 0.28 * cos(a), 1.96, z + 0.28 * sin(a))], 0.018, INK, n=6)
        k.path([(x + 0.23 * cos(a), 2.0, z + 0.23 * sin(a)) for a in np.linspace(0, 2 * pi, 21)], 0.014, INK, n=6)
    k.box(0, 2.25, -0.66, 1.6, 0.6, 0.07, shade(colour, 0.1))
    k.turn(0, 2.32, -0.62, [0.14, 0.14, 0.115, 0.001], [0, 0.03, 0.03, 0.02], "#c9ccd6", SHINY, R=tilt(pi / 2), n=25)
    k.turn(0, 2.32, -0.6, [0.115, 0.001], [0, 0.001], CREAM, R=tilt(pi / 2), n=25)
    for a, L in ((0.6, 0.06), (-0.9, 0.09)):
        k.rod((0, 2.32, -0.585), (L * sin(a), 2.32 + L * cos(a), -0.585), 0.008, INK, n=5)
    k.solid(0, 0, 1.6, 1.4, 1.95, name="stove")


@prop("home")
def cupboard(k, colour="#6fa8a0", w=1.6, h=1.96, top=WOOD, sink=False, d=1.4):
    """A kitchen unit with a worktop. Several stand side by side; hang one on the wall with a raised place."""
    k.box(0, h / 2, 0, w, h - 0.1, d, shade(colour, -0.08))
    z = d / 2 + 0.02
    n = 2 if w > 1.2 else 1
    drawer = 0.36 if top and h > 1.5 else 0.0
    H = h - 0.3 - drawer
    for i in range(n):
        x = (i - (n - 1) / 2) * w / n
        side = (0.5 - i) * (w / n - 0.26) * (n - 1)
        up = 0.32 if top else -0.32
        _front(k, x, 0.17 + H / 2, z, w / n - 0.05, H - 0.02, colour, (side, up * H))
        if drawer:
            _front(k, x, h - 0.13 - drawer / 2, z, w / n - 0.05, drawer - 0.05, colour, (0, 0))
        for y in (0.17 + 0.18 * H, 0.17 + 0.82 * H):
            k.rod((x - np.sign(side or 1) * (w / n / 2 - 0.02), y - 0.05, z + 0.04), (x - np.sign(side or 1) * (w / n / 2 - 0.02), y + 0.05, z + 0.04), 0.018, GOLD, SHINY, 9)
    if top:
        k.box(0, 0.08, -0.04, w, 0.14, d, INK)
        k.box(0, h - 0.045, 0.02, w, 0.09, d + 0.1, top)
        k.box(0, h + 0.05, -d / 2 + 0.03, w, 0.12, 0.05, top)
    else:
        for y, e in ((h - 0.02, 0.05), (h + 0.05, 0.11)):
            k.box(0, y, 0.02, w, 0.08, d + e, shade(colour, 0.12))
        k.box(0, 0.06, 0, w, 0.06, d, shade(colour, 0.12))
    if sink:
        k.soft(0, h + 0.006, 0.05, w * 0.62, 0.035, 0.84, "#c9ccd6", SHINY, e=0.2)
        k.soft(0, h + 0.012, 0.05, w * 0.52, 0.03, 0.66, "#6d7482", SHINY, e=0.2)
        k.can(0, h + 0.026, 0.05, 0.06, 0.008, INK, n=15)
        k.turn(0, h, -0.5, [0.09, 0.08, 0.05], [0, 0.04, 0.08], "#c9ccd6", SHINY, n=17)
        k.path([(0, h, -0.5), (0, h + 0.5, -0.5), (0, h + 0.68, -0.36), (0, h + 0.6, -0.12), (0, h + 0.46, -0.1)], 0.04, "#c9ccd6", SHINY, bend=True)
        for s, c in ((-1, BLUE), (1, RED)):
            k.can(0.2 * s, h, -0.5, 0.035, 0.12, "#c9ccd6", SHINY, n=13)
            for j in (0, 1):
                k.box(0.2 * s, h + 0.13, -0.5, 0.15 if j else 0.035, 0.03, 0.035 if j else 0.15, "#c9ccd6", SHINY)
            k.ball(0.2 * s, h + 0.15, -0.5, (0.022, 0.012, 0.022), c, SHINY, n=8, rows=6)
        k.turn(w * 0.38, h, -0.42, [0.001, 0.07, 0.075, 0.03, 0.03, 0.001], [0, 0, 0.17, 0.23, 0.29, 0.29], "#8fc97a", SHINY, n=15)
        k.box(w * 0.37, h + 0.04, -0.12, 0.16, 0.07, 0.11, GOLD, CLOTH)
    k.solid(0, 0, w, d, h, name="cupboard")


@prop("home")
def washer(k, t=0.0, colour="#eef0f2"):
    """The drum turns with t."""
    k.soft(0, 0.97, 0, 1.5, 1.84, 1.35, colour, SHINY, e=0.1, n=33, rows=17)
    for x in (-0.6, 0.6):
        k.can(x, 0, 0.5, 0.07, 0.08, INK, n=13)
    k.box(0, 1.41, 0.675, 1.48, 0.02, 0.01, "#a9adba")
    R = tilt(pi / 2)
    k.turn(0, 0.83, 0.66, [0.58, 0.58, 0.53, 0.45, 0.42], [0, 0.06, 0.1, 0.1, 0.0], "#9aa0ae", SHINY, R=R, n=37)
    k.turn(0, 0.83, 0.68, [0.47, 0.47, 0.42], [0, 0.1, 0.1], INK, R=R, n=37)
    k.ball(0, 0.83, 0.66, (0.43, 0.43, 0.1), "#3f5f86", GLASS)
    for i in range(4):
        a = i * 1.6 + 5 * t
        k.soft(0.21 * cos(a), 0.83 + 0.21 * sin(a), 0.72, 0.28, 0.2, 0.09, (RED, GOLD, CREAM, TEAL)[i], CLOTH, e=0.8, R=roll(a), n=15, rows=9)
    for i in range(9):
        a = i * 2.4 + 2 * t
        q = 0.12 + 0.03 * i
        k.ball(q * cos(a), 0.83 + q * sin(a), 0.765, 0.025 + 0.008 * (i % 3), "#e4f3fb", SHINY, n=9, rows=7)
    k.box(0.57, 0.83, 0.76, 0.1, 0.24, 0.06, "#c9ccd6", SHINY)
    k.box(-0.44, 1.62, 0.675, 0.5, 0.26, 0.03, shade(colour, -0.08))
    k.box(-0.44, 1.56, 0.7, 0.22, 0.05, 0.03, "#8f939f")
    k.turn(0.05, 1.62, 0.66, [0.12, 0.12, 0.1, 0.09, 0.001], [0, 0.03, 0.04, 0.11, 0.11], "#c9ccd6", SHINY, R=R, n=25)
    k.box(0.05, 1.67, 0.775, 0.016, 0.07, 0.01, RED)
    k.box(0.44, 1.65, 0.68, 0.4, 0.16, 0.02, INK)
    k.label(0.44, 1.65, 0.695, 0.34, 0.12, "0:40", INK)
    for i in range(3):
        k.ball(0.32 + 0.12 * i, 1.51, 0.68, (0.03, 0.03, 0.015), "#8f939f", SHINY, n=9, rows=7)
    k.box(-0.5, 0.18, 0.675, 0.26, 0.2, 0.02, shade(colour, -0.1))
    k.solid(0, 0, 1.5, 1.35, 1.9, name="washer")


@prop("home")
def door(k, colour=TEAL, open=0.0, frame=CREAM):
    """A door in its frame, 1.7 x 3.5, hinge on the left. open from 0 to 1. Put it on a wall."""
    for x in (-1, 1):
        k.box(x * 0.93, 1.8, 0, 0.2, 3.6, 0.3, frame)
        k.box(x * 1.0, 1.8, 0.05, 0.1, 3.7, 0.3, shade(frame, -0.06))
        k.box(x * 0.95, 0.17, 0.03, 0.27, 0.34, 0.34, frame)
    k.box(0, 3.63, 0, 2.06, 0.2, 0.3, frame)
    k.box(0, 3.75, 0.05, 2.3, 0.09, 0.38, shade(frame, -0.06))
    k.box(0, 0.02, 0.04, 1.7, 0.04, 0.34, WOOD)
    if open > 0.02:
        k.box(0, 1.76, -0.02, 1.66, 3.5, 0.02, "#2a2433")
    q = k.sub(-0.83, 0, 0.08, -1.75 * open)
    q.box(0.83, 1.77, 0, 1.64, 3.46, 0.1, colour)
    for x in (0.47, 1.19):
        for y, h in ((0.62, 0.72), (1.95, 1.4), (3.08, 0.52)):
            for s in (-1, 1):  # a moulding, a sunk field, a raised middle
                q.box(x + 0.29 * s, y, 0.06, 0.06, h, 0.05, shade(colour, 0.16))
                q.box(x, y + s * (h / 2 - 0.03), 0.06, 0.6, 0.06, 0.05, shade(colour, 0.16))
            q.box(x, y, 0.052, 0.54, h - 0.08, 0.01, shade(colour, -0.12))
            q.box(x, y, 0.06, 0.38, h - 0.26, 0.05, shade(colour, 0.06))
    q.soft(1.5, 1.55, 0.06, 0.14, 0.42, 0.04, GOLD, SHINY, e=0.4)
    q.turn(1.5, 1.63, 0.07, [0.035, 0.03, 0.075, 0.08, 0.05, 0.001], [0, 0.05, 0.08, 0.11, 0.15, 0.155], GOLD, SHINY, R=tilt(pi / 2), n=19)
    q.ball(1.5, 1.47, 0.085, (0.018, 0.026, 0.01), INK, n=8, rows=6)
    for y in (0.5, 1.8, 3.1):
        q.rod((0.0, y - 0.1, 0.05), (0.0, y + 0.1, 0.05), 0.035, GOLD, SHINY)


@prop("home", scene="day")
def window(k, w=2.0, h=2.0, scene="day", frame=CREAM, curtain=None):
    """The place is its bottom middle on the wall. scene: day, dusk, night or snow."""
    sky, land = dict(day=("#8fd0f5", "#6fae45"), dusk=("#ffb27a", "#7a5a86"), night=("#27376b", "#1b2546"), snow=("#b9d6f2", "#f6f8ff"))[scene]
    k.box(0, h / 2, 0.02, w, h, 0.04, sky, GLOW)
    k.box(0, h * 0.8, 0.021, w, h * 0.4, 0.04, shade(sky, -0.1 if scene != "dusk" else 0.15), GLOW)
    # Far hills, near hills, houses and trees, as on a painted card.
    k.ball(w * 0.2, h * 0.2, 0.042, (w * 0.29, h * 0.17, 0.008), shade(land, 0.35 if scene != "night" else 0.12), GLOW)
    k.box(0, h * 0.1, 0.045, w, h * 0.2, 0.02, land, GLOW)
    k.ball(-w * 0.22, h * 0.2, 0.05, (w * 0.27, h * 0.12, 0.015), shade(land, 0.1), GLOW)
    lamp = "#ffd257" if scene in ("night", "dusk") else "#5f86ad"
    for i, (x, c) in enumerate(((0.12, "#f0dcb8"), (0.27, "#e2a88a"), (0.38, "#cfd8e2"))):
        c = c if scene in ("day", "snow") else shade(land, 0.12)
        k.box(x * w, h * 0.25, 0.058, 0.11 * w, h * 0.14, 0.01, c, GLOW)
        k.box(x * w, h * 0.32, 0.057, 0.09 * w, 0.09 * w, 0.01, "#b5543c" if scene == "day" else shade(land, 0.3), GLOW, R=roll(pi / 4))
        k.box(x * w, h * 0.25, 0.064, 0.03 * w, h * 0.045, 0.006, lamp, GLOW)
    for i in range(5):
        x = (-0.44 + 0.095 * i) * w
        c = shade(("#4c8f45", "#5fa544")[i % 2], 0.0) if scene == "day" else shade(land, 0.12 * (i % 2) + (0.08 if scene != "snow" else -0.15))
        k.box(x, h * 0.27, 0.062, 0.02, h * 0.1, 0.008, "#6b452e" if scene == "day" else shade(land, -0.3), GLOW)
        for a, b in ((0, 0.03), (-0.03, 0), (0.03, 0)):
            k.ball(x + a * w, h * (0.34 + b), 0.064, (0.042 * w, 0.05 * h, 0.008), c, GLOW, n=11, rows=7)
    if scene == "day":
        k.ball(w * 0.24, h * 0.78, 0.045, (0.17, 0.17, 0.01), "#fff0a8", GLOW)
        for cx, cy in ((-0.24, 0.76), (0.1, 0.56)):
            for x, y, r in ((-0.09, 0, 0.12), (0, 0.03, 0.16), (0.09, 0, 0.11)):
                k.ball((cx + x) * w, h * (cy + y), 0.05, (r, 0.55 * r, 0.008), "#ffffff", GLOW, n=13, rows=7)
    if scene in ("night", "dusk"):
        k.ball(w * 0.24, h * 0.78, 0.045, (0.16, 0.16, 0.01), "#fff3d0", GLOW)
        for i in range(14):
            k.ball(w * (0.44 * sin(i * 2.4)), h * (0.46 + 0.036 * i), 0.045, 0.012 + 0.008 * (i % 2), "#ffffff", GLOW, n=6, rows=5)
    if scene == "snow":
        for i in range(30):
            k.ball(w * 0.46 * sin(i * 2.4), h * (0.3 + 0.022 * i), 0.05, 0.022, "#ffffff", GLOW, n=6, rows=5)
    c2 = shade(frame, -0.08)
    for x in (-w / 2, w / 2):  # an architrave, sashes, bars, a sill
        k.box(x * 1.0, h / 2, 0.08, 0.2, h + 0.24, 0.17, frame)
        k.box(x * 1.0 + 0.07 * np.sign(x), h / 2, 0.11, 0.07, h + 0.3, 0.18, c2)
    for y in (0, h):
        k.box(0, y, 0.08, w + 0.2, 0.18, 0.17, frame)
    k.box(0, h + 0.14, 0.12, w + 0.4, 0.1, 0.26, c2)
    k.box(0, h + 0.21, 0.13, w + 0.5, 0.05, 0.32, frame)
    for s in (-1, 1):
        x = s * w / 4
        for e in (-1, 1):
            k.box(x + e * (w / 4 - 0.05), h / 2, 0.09, 0.075, h - 0.12, 0.09, frame)
            k.box(x, h / 2 + e * (h / 2 - 0.11), 0.09, w / 2 - 0.1, 0.075, 0.09, frame)
        k.box(x, h * 0.62, 0.085, w / 2 - 0.12, 0.05, 0.06, frame)
    k.rod((0.0, h * 0.42, 0.14), (0.0, h * 0.52, 0.17), 0.022, GOLD, SHINY)
    k.box(0, -0.1, 0.2, w + 0.45, 0.08, 0.42, frame)
    k.box(0, -0.18, 0.13, w + 0.3, 0.09, 0.24, c2)
    if curtain:
        k.rod((-w * 0.74, h + 0.36, 0.3), (w * 0.74, h + 0.36, 0.3), 0.04, DARKWOOD)
        for s in (-1, 1):
            k.ball(s * w * 0.76, h + 0.36, 0.3, 0.075, GOLD, SHINY)
            u = np.linspace(0, 1, 49)
            fold = 0.055 * np.sin(u * 34)
            rows = []
            for y, a, q in ((h + 0.3, 0.36, 0.9), (h * 0.75, 0.33, 1.0), (h * 0.42, 0.24, 1.0), (h * 0.27, 0.13, 0.75), (h * 0.12, 0.15, 0.9), (-0.25, 0.2, 1.1), (-0.6, 0.22, 1.2)):
                rows.append(np.stack((s * (w * 0.72 - u * w * a), np.full(49, y), 0.29 + q * fold), 1))
            q = [np.asarray(r) for r in rows]
            v = np.linspace(0, len(q) - 1, 25)
            k.sheet(PchipInterpolator(np.arange(len(q)), np.stack(q))(v), curtain, CLOTH)
            for i in range(6):
                _ring(k.sub(s * w * (0.7 - 0.065 * i), h + 0.34, 0.3, pi / 2), 0, 0, 0, 0.055, 0.012, GOLD, SHINY, 11)
            k.path([(s * w * 0.725, h * 0.27, 0.22), (s * w * 0.66, h * 0.25, 0.38), (s * w * 0.585, h * 0.27, 0.3)], 0.045, shade(curtain, 0.35), CLOTH, bend=True)
            k.sheet([rows[-1] + V(0, 0.09, 0.006), rows[-1] + V(0, 0.03, 0.006)], shade(curtain, 0.35), CLOTH)


@prop("home", text="МИ")
def picture(k, w=1.0, h=0.8, text=None, colour="#8fd0f5", frame=GOLD):
    """The place is its middle on the wall."""
    k.box(0, 0, 0.02, w + 0.1, h + 0.1, 0.04, DARKWOOD)
    for t, z, e, c in ((0.08, 0.06, 0.05, frame), (0.035, 0.08, 0.075, shade(frame, 0.25)), (0.03, 0.055, 0.0, shade(frame, -0.25))):
        for s in (-1, 1):
            k.box(s * (w / 2 + e), 0, z, t, h + 2 * e + t, 0.07, c, SHINY if frame == GOLD else 80)
            k.box(0, s * (h / 2 + e), z, w + 2 * e + t, t, 0.07, c, SHINY if frame == GOLD else 80)
    k.box(0, 0, 0.045, w, h, 0.03, CREAM if not text else colour)
    if text:
        k.label(0, 0, 0.065, w * 0.9, h * 0.5, text, colour)
        return
    # A painted landscape: sky, sun, hills, a river, a hut and trees.
    W, H, z = w - 0.12, h - 0.12, 0.062
    k.box(0, 0, 0.05, W, H, 0.025, colour)
    dab = lambda x, y, a, b, c, i: k.ball(x * W, y * H, z + 0.0015 * i, (a * W, b * H, 0.006), c, n=17, rows=7)
    dab(0.24, 0.26, 0.09, 0.09 * W / H, GOLD, 0)
    for x, y in ((-0.3, 0.3), (-0.22, 0.34), (-0.14, 0.3)):
        dab(x, y, 0.07, 0.05, "#ffffff", 1)
    dab(0.17, -0.08, 0.3, 0.13, "#7f9fc4", 1)
    dab(-0.18, -0.12, 0.3, 0.17, "#8fbf5a", 2)
    dab(0.2, -0.22, 0.28, 0.13, "#6fae45", 3)
    k.box(0, -0.37 * H, z + 0.002, W, 0.24 * H, 0.012, "#5b9a40")
    k.path([(0.05 * W, -0.16 * H, z + 0.01), (0.14 * W, -0.26 * H, z + 0.01), (0.02 * W, -0.36 * H, z + 0.01), (0.12 * W, -0.47 * H, z + 0.01)], [0.012 * w, 0.022 * w, 0.034 * w, 0.055 * w], "#4aa3dc", n=8, bend=True)
    k.box(-0.24 * W, -0.17 * H, z + 0.012, 0.14 * W, 0.13 * H, 0.01, CREAM)
    k.box(-0.24 * W, -0.09 * H, z + 0.01, 0.11 * W, 0.11 * W, 0.01, "#d9b061", R=roll(pi / 4))
    k.box(-0.24 * W, -0.19 * H, z + 0.018, 0.035 * W, 0.08 * H, 0.006, BLUE)
    for x in (-0.4, 0.34, 0.42):
        k.box(x * W, -0.2 * H, z + 0.01, 0.014 * W, 0.12 * H, 0.008, "#6b452e")
        dab(x, -0.07, 0.055, 0.1, "#3f7a3a", 8)


@prop("home", hour=10.15)
def clock(k, hour=10.15, r=0.45, colour=RED):
    """A wall clock, the place is its middle. hour=7.5 is half past seven."""
    R = tilt(pi / 2)
    k.turn(0, 0, 0, [0.001, 0.97 * r, 1.02 * r, r, 0.93 * r, 0.88 * r, 0.86 * r], [0, 0, 0.05, 0.12, 0.145, 0.13, 0.08], colour, SHINY, R=R, n=41)
    k.turn(0, 0, 0.07, [0.001, 0.88 * r, 0.001], [0, 0.01, 0.02], CREAM, R=R, n=41)
    _ring(k, 0, 0, 0.092, 0.84 * r, 0.012 * r, shade(colour, -0.2), n=41)
    for i in range(60):
        a = i * pi / 30
        if i % 5 == 0:
            big = i % 15 == 0
            k.box(0.72 * r * sin(a), 0.72 * r * cos(a), 0.093, (0.075 if big else 0.045) * r, (0.17 if big else 0.13) * r, 0.018, INK, R=roll(-a))
        else:
            k.box(0.785 * r * sin(a), 0.785 * r * cos(a), 0.092, 0.014 * r, 0.05 * r, 0.01, "#6a6070", R=roll(-a))
    for turns, length, w in ((hour / 12, 0.45, 0.08), (hour % 1, 0.66, 0.055)):
        a = -2 * pi * turns
        q = k.sub(0, 0, 0.11 + 0.006 * (w < 0.07), R=roll(a))
        q.box(0, 0.36 * length * r, 0, w * r, 0.86 * length * r, 0.016, INK)
        q.box(0, 0.8 * length * r, 0, 0.09 * r, 0.09 * r, 0.016, INK, R=roll(pi / 4))
        q.box(0, 0.94 * length * r, 0, 0.35 * w * r, 0.2 * length * r, 0.016, INK)
    k.rod((0.12 * r, -0.16 * r, 0.125), (-0.42 * r, 0.52 * r, 0.125), 0.011 * r, RED if colour != RED else GOLD, n=5)
    k.ball(0, 0, 0.125, 0.06 * r, colour, SHINY, n=13, rows=9)


@prop("home")
def plant(k, colour="#5fa544", pot="#c9643a", h=1.6):
    """A leafy pot plant."""
    k.turn(0, 0, 0, [0.001, 0.26 * h, 0.3 * h, 0.29 * h, 0.001], [0, 0, 0.03 * h, 0.045 * h, 0.03 * h], shade(pot, -0.12), n=33)
    k.turn(0, 0.02 * h, 0, [0.001, 0.19 * h, 0.255 * h, 0.255 * h, 0.29 * h, 0.29 * h, 0.25 * h, 0.24 * h, 0.001], [0, 0, 0.24 * h, 0.26 * h, 0.26 * h, 0.33 * h, 0.33 * h, 0.29 * h, 0.29 * h], pot, n=33)
    for i in range(14):  # a painted zigzag
        a, b = i * pi / 7, (i + 1) * pi / 7
        r, y = 0.238 * h, (0.12 + 0.05 * (i % 2)) * h
        k.rod((r * sin(a), y, r * cos(a)), (r * sin(b), (0.17 - 0.05 * (i % 2)) * h, r * cos(b)), 0.01 * h, CREAM, n=5)
    k.can(0, 0.305 * h, 0, 0.24 * h, 0.01 * h, "#4a3226")
    for i in range(9):
        k.ball(0.17 * h * cos(2.4 * i), 0.32 * h, 0.17 * h * sin(2.4 * i), 0.02 * h, "#8a7a70", n=7, rows=5)
    for i in range(15):
        a, u = i * 2.4, np.linspace(0, 1, 9)
        L, q = h * (0.42 + 0.016 * i), h * 0.085 * np.sin(pi * np.clip(0.02 + 0.98 * u, 0, 1)) ** 0.8
        q = q + 0.006 * h * (1 - u)
        r = L * (0.78 - 0.045 * i) * u
        mid = np.stack((r * cos(a), 0.3 * h + L * (0.6 + 0.04 * i) * u - 0.3 * L * (1 - i / 17) * u**3, r * sin(a)), 1)
        side = q[:, None] * V(-sin(a), 0, cos(a))
        up = V(0, 0.35, 0) * q[:, None]
        c = shade(colour, 0.14 * (i % 3) - 0.1)
        k.sheet(np.stack((mid - side + up, mid - 0.5 * side + 0.3 * up, mid, mid + 0.5 * side + 0.3 * up, mid + side + up), 1), c, CLOTH)
        k.path(mid + V(0, 0.004 * h, 0), np.linspace(0.011, 0.003, 9) * h, shade(c, 0.35), n=5)
    k.solid(0, 0, 0.6 * h, 0.6 * h, 0.35 * h, name="plant")


@prop("home")
def mirror(k, w=1.1, h=2.2, frame=GOLD):
    """The place is its middle on the wall."""
    k.ball(0, 0, 0.03, (w / 2 + 0.1, h / 2 + 0.1, 0.06), frame, SHINY, n=41)
    k.ball(0, 0, 0.06, (w / 2, h / 2, 0.05), "#a9d3e6", GLASS, n=41)
    a = np.linspace(0, 2 * pi, 49)
    k.path([((w / 2 + 0.06) * cos(b), (h / 2 + 0.06) * sin(b), 0.08) for b in a], 0.05, frame, SHINY)
    k.path([((w / 2 - 0.005) * cos(b), (h / 2 - 0.005) * sin(b), 0.095) for b in a], 0.018, shade(frame, 0.35), SHINY, n=6)
    for i in range(28):
        b = i * 2 * pi / 28
        k.ball((w / 2 + 0.115) * cos(b), (h / 2 + 0.115) * sin(b), 0.06, 0.035, shade(frame, 0.15), SHINY, n=9, rows=7)
    for s in (-1, 1):  # a crest of scrolls
        k.path([(0.02 * s, h / 2 + 0.12, 0.09), (0.16 * s, h / 2 + 0.24, 0.09), (0.3 * s, h / 2 + 0.16, 0.09), (0.24 * s, h / 2 + 0.07, 0.09), (0.18 * s, h / 2 + 0.13, 0.09)], [0.045, 0.04, 0.035, 0.03, 0.03], frame, SHINY, bend=True)
        k.path([(s * w * 0.2, h * 0.2, 0.1), (s * w * 0.2 + 0.12, h * 0.33, 0.085)], 0.008, "#ffffff", GLOW, n=5)
    k.ball(0, h / 2 + 0.24, 0.09, (0.07, 0.1, 0.05), frame, SHINY)


@prop("home")
def fireplace(k, t=0.0, colour="#b5543c"):
    for s in (-1, 1):
        k.box(1.18 * s, 1.35, 0, 0.66, 2.7, 0.9, colour, BRICK)
        k.box(1.18 * s, 0.14, 0.06, 0.78, 0.28, 1.0, "#d6cfc4")
        k.box(1.18 * s, 2.52, 0.06, 0.78, 0.18, 1.0, "#d6cfc4")
    k.box(0, 2.2, 0, 1.75, 1.0, 0.9, colour, BRICK)
    k.box(0, 0.9, -0.4, 1.75, 1.7, 0.1, "#3a2622", BRICK)
    for i in range(9):  # an arch of wedge stones
        a = pi * (i + 0.5) / 9
        k.box(0.86 * cos(a), 1.52 + 0.3 * sin(a), 0.47, 0.17, 0.27, 0.1, shade("#d6cfc4", 0.12 * (i % 2)), R=roll(a - pi / 2))
    k.box(0, 0.06, 0.45, 3.0, 0.12, 1.7, "#8f8a90", BRICK)
    k.box(0, 2.72, 0.06, 3.25, 0.1, 1.08, shade(DARKWOOD, 0.1))
    k.box(0, 2.82, 0.1, 3.5, 0.13, 1.24, DARKWOOD)
    k.box(0, 4.2, -0.12, 2.0, 2.7, 0.65, colour, BRICK)
    for i, (y, z, r) in enumerate(((0.3, 0.22, 0.1), (0.3, 0.42, 0.1), (0.46, 0.32, 0.09))):
        k.rod((-0.62 + 0.06 * i, y, z), (0.62 - 0.05 * i, y, z), r, DARKWOOD, n=15)
        for s in (-1, 1):
            k.can(s * (0.62 - 0.05 * i), y, z, 0.8 * r, 0.012, "#e2b983", R=roll(-pi / 2 * s), n=13)
    for x in (-0.45, 0.45):  # fire dogs
        k.box(x, 0.2, 0.35, 0.05, 0.05, 0.6, INK)
        k.rod((x, 0.12, 0.62), (x, 0.52, 0.62), 0.03, INK)
        k.ball(x, 0.56, 0.62, 0.055, GOLD, SHINY, n=11, rows=8)
    for i in range(10):
        q = i % 2
        h = (0.75 + 0.3 * sin(2.1 * i) ** 2 - 0.15 * q) * (1 + 0.15 * sin(13 * t + 2 * i))
        x, z = -0.45 + 0.1 * i, 0.26 + 0.1 * q
        s = 0.05 * sin(9 * t + i)
        k.path([(x, 0.34, z), (x + s, 0.34 + 0.35 * h, z), (x - s, 0.34 + 0.7 * h, z), (x + 2 * s, 0.34 + h, z)], [0.06, 0.12, 0.07, 0.008], ("#ff6a1f", "#ffc93e")[q], GLOW, bend=True)
    # On the mantelpiece: a clock, candles, a vase.
    k.box(0, 3.08, 0.15, 0.5, 0.42, 0.24, DARKWOOD)
    k.turn(0, 3.27, 0.03, [0.25, 0.25, 0.001], [0, 0.24, 0.24], DARKWOOD, R=tilt(pi / 2), n=25)
    clock(k.m, k.at(0, 3.14, 0.27), float(np.arctan2(k.R[0, 2], k.R[2, 2])), k.s, r=0.17, colour=GOLD)
    for s in (-1, 1):
        k.turn(1.0 * s, 2.88, 0.25, [0.001, 0.12, 0.04, 0.035, 0.08, 0.05], [0, 0, 0.05, 0.2, 0.24, 0.27], GOLD, SHINY, n=17)
        k.can(1.0 * s, 3.13, 0.25, 0.04, 0.3, CREAM, n=13)
        k.turn(1.0 * s, 3.44, 0.25, [0.001, 0.03, 0.026, 0.001], [0, 0.03, 0.06, 0.13 + 0.01 * sin(11 * t + s)], "#ffd257", GLOW, n=9)
    k.turn(1.45, 2.88, 0.2, [0.001, 0.1, 0.16, 0.07, 0.11], [0, 0, 0.18, 0.36, 0.44], BLUE, SHINY, round=True, n=21)
    k.rod((-1.72, 0.12, 0.7), (-1.62, 1.3, 0.45), 0.02, INK)
    k.ball(-1.61, 1.35, 0.44, 0.045, GOLD, SHINY, n=9, rows=7)
    k.solid(0, 0.2, 3.0, 1.5, 2.8, name="fireplace")


# ---------- school and office ----------
@prop("school")
def school_desk(k, colour="#d99a4e", legs=TEAL):
    """The pupil sits at z = -1.0 and looks to +Z. The top is 1.55 high."""
    k.soft(0, 1.5, 0, 2.3, 0.1, 1.1, colour, e=0.15, n=33)
    k.soft(0, 1.485, 0, 2.34, 0.06, 1.14, shade(colour, -0.3), e=0.15, n=33)
    k.box(0, 1.552, 0.44, 0.9, 0.008, 0.07, shade(colour, -0.35))
    k.rod((-0.3, 1.57, 0.44), (0.12, 1.57, 0.44), 0.022, GOLD, n=6)
    k.turn(-0.3, 1.57, 0.44, [0.022, 0.001], [0, 0.06], "#ecd29a", R=roll(pi / 2), n=6)
    k.box(0, 1.2, -0.05, 2.0, 0.05, 0.8, shade(colour, -0.2))
    k.box(0, 1.32, 0.36, 2.0, 0.26, 0.05, shade(colour, -0.2))
    for i in range(3):
        k.box(-0.45 + 0.02 * i, 1.24 + 0.05 * i, -0.1, 0.5, 0.045, 0.6, (RED, BLUE, GOLD)[i])
    for x in (-1, 1):
        k.path([(x, 1.45, 0.4), (x, 0.09, 0.45), (x, 0.03, 0.38), (x, 0.03, -0.38), (x, 0.09, -0.45), (x, 1.45, -0.4)], 0.045, legs, SHINY)
        for z in (-0.38, 0.38):
            k.box(x, 0.02, z, 0.12, 0.04, 0.16, INK)
        k.path([(x, 1.1, -0.42), (x * 1.0, 0.9, 0), (x, 1.1, 0.42)], 0.03, legs, SHINY, bend=True)
        k.rod((x * 1.08, 1.3, 0.1), (x * 1.16, 1.3, 0.1), 0.02, IRON)
    k.rod((-1, 0.35, 0.44), (1, 0.35, 0.44), 0.035, legs, SHINY)
    k.solid(0, 0, 2.3, 1.1, 0.35, 1.18, name="school desk")


@prop("school", text="2 + 2 = 4")
def blackboard(k, text="", line="", w=5.0, h=2.3, colour="#2f6b52"):
    """The place is its bottom middle on the wall."""
    k.box(0, h / 2, 0.03, w + 0.1, h + 0.1, 0.08, shade(WOOD, -0.2))
    k.box(0, h / 2, 0.075, w, h, 0.03, colour)
    for s in (-1, 1):
        k.box(s * (w / 2 + 0.06), h / 2, 0.09, 0.15, h + 0.27, 0.12, WOOD)
        k.box(0, h / 2 + s * (h / 2 + 0.06), 0.09, w + 0.27, 0.15, 0.12, WOOD)
        _bolts(k, [(s * (w / 2 + 0.06), y, 0.155) for y in (0, h)], 0.03, GOLD)
    for i in range(7):  # traces of the last lesson
        k.box(-w * 0.36 + w * 0.12 * i, h * (0.25 + 0.1 * (i * 3 % 5)), 0.0905, w * 0.17, 0.09, 0.001, shade(colour, 0.07), R=roll(0.25 * sin(3 * i)))
    if text:
        k.label(0, h * (0.66 if line else 0.5), 0.11, w * 0.86, h * 0.4, text, colour)
    if line:
        k.label(0, h * 0.25, 0.11, w * 0.86, h * 0.26, line, colour)
    k.box(0, -0.1, 0.22, w * 0.92, 0.05, 0.26, WOOD)
    k.box(0, -0.06, 0.345, w * 0.92, 0.08, 0.03, shade(WOOD, 0.1))
    for i, c in enumerate(("#ffffff", GOLD, "#f4b6c8", "#ffffff", "#8fd0f5")):
        k.rod((-0.9 + 0.3 * i, -0.05, 0.22 + 0.03 * sin(i)), (-0.74 + 0.3 * i, -0.05, 0.22), 0.026, c)
    k.box(w * 0.32, -0.02, 0.22, 0.42, 0.1, 0.17, WOOD)
    k.box(w * 0.32, -0.065, 0.22, 0.42, 0.05, 0.18, CREAM, CLOTH)


@prop("school", s=2)
def globe(k, t=0.0):
    """Turns with t."""
    k.turn(0, 0, 0, [0.001, 0.25, 0.26, 0.2, 0.09, 0.05, 0.035, 0.05, 0.03], [0, 0, 0.03, 0.05, 0.07, 0.12, 0.16, 0.19, 0.24], DARKWOOD)
    q = k.sub(0, 0.55, 0, R=roll(-0.41) @ rot(t))
    # Land and sea are one ball: raised coasts from smooth noise.
    a, b = np.meshgrid(np.linspace(0, 2 * pi, 73), np.linspace(0, pi, 37))
    d = np.stack((np.sin(b) * np.sin(a), np.cos(b), np.sin(b) * np.cos(a)), 2)
    g = np.random.default_rng(5)
    land = sum(np.sin(f * (d @ u) * 3.1 + p) / f**0.7 for f, u, p in ((f, v / np.linalg.norm(v), g.uniform(0, 6)) for f in (1, 1.4, 2.1, 3.1) for v in g.normal(size=(2, 3))))
    q.ball(0, 0, 0, 0.32, "#4aa3dc", SHINY, n=41, rows=25)
    r = 0.312 + 0.016 * np.clip((land - 0.5) * 2.2, 0, 1)
    q.sheet(d * r[..., None], "#6fae45")
    for y in (-1, 1):
        q.ball(0, 0.3 * y, 0, (0.1, 0.03, 0.1), "#f6f8ff", n=17, rows=9)
    for y in (-0.16, 0, 0.16):
        c = (0.323**2 - y * y) ** 0.5
        q.path([(c * cos(e), y, c * sin(e)) for e in np.linspace(0, 2 * pi, 41)], 0.0035, "#dff0fb", n=4)
    n = V(sin(0.41), cos(0.41), 0) * 1.0
    for s in (-1, 1):
        k.rod((0.31 * s * n[0], 0.55 + 0.31 * s * n[1], 0), (0.4 * s * n[0], 0.55 + 0.4 * s * n[1], 0), 0.014, GOLD, SHINY)
        k.ball(0.4 * s * n[0], 0.55 + 0.4 * s * n[1], 0, 0.028, GOLD, SHINY, n=11, rows=8)
    k.path([(0.37 * sin(e), 0.55 + 0.37 * cos(e), 0) for e in np.linspace(0.41, 0.41 + pi, 25)], 0.018, GOLD, SHINY, n=8)


@prop("school", s=2)
def book(k, colour=RED, open=False, text=None):
    """Lies flat. An open one faces the reader at +Z."""
    if open:
        for s in (-1, 1):
            k.box(0.29 * s, 0.02, 0, 0.58, 0.022, 0.76, colour, R=roll(0.05 * s))
            u = np.linspace(0, 1, 11)
            for i in range(4):  # a stack of leaves
                y = 0.035 + (0.03 + 0.02 * i) * np.sin(pi * np.clip(u, 0, 1) ** 0.6) + 0.012 * u
                top = np.stack((s * (0.52 - 0.008 * i) * u, y, 0 * u), 1)
                k.sheet([top + V(0, 0, -0.34), top + V(0, 0, 0.34)][:: s], shade(CREAM, 0.1 * (i % 2)), CLOTH)
            for i in range(8):
                k.path([(s * (0.09 + 0.36 * e), 0.038 + 0.09 * sin(pi * ((0.09 + 0.36 * e) / 0.5) ** 0.6) + 0.012, -0.25 + 0.07 * i) for e in np.linspace(0, 1 if i % 4 != 3 else 0.6, 5)], 0.006, "#8a8594", n=4)
        k.path([(0, 0.05, -0.36), (0.03, 0.09, 0), (0.02, 0.06, 0.36), (0.05, 0.01, 0.5)], 0.012, RED if colour != RED else GOLD, CLOTH, n=5, bend=True)
    else:
        k.box(0, 0.016, 0, 0.58, 0.026, 0.76, colour)
        for i in range(5):
            k.box(0.012, 0.045 + 0.023 * i, 0, 0.52, 0.019, 0.7, shade(CREAM, -0.06 * (i % 2)))
        k.box(0, 0.168, 0, 0.58, 0.026, 0.76, colour)
        k.turn(-0.275, 0.092, -0.38, [0.001, 0.088, 0.088, 0.001], [0, 0, 0.76, 0.76], colour, R=tilt(pi / 2), n=17)
        for z in (-0.25, 0.25):
            k.turn(-0.275, 0.092, z - 0.015, [0.088, 0.096, 0.096, 0.088], [0, 0, 0.03, 0.03], GOLD if colour != GOLD else DARKWOOD, R=tilt(pi / 2), n=17)
        for s in (-1, 1):  # a gilt border and corners
            k.box(0.02, 0.182, 0.32 * s, 0.44, 0.004, 0.014, GOLD if colour != GOLD else DARKWOOD)
            k.box(0.02 + 0.22 * s, 0.182, 0, 0.014, 0.004, 0.64, GOLD if colour != GOLD else DARKWOOD)
            k.box(0.25, 0.17, 0.34 * s, 0.09, 0.034, 0.09, GOLD if colour != GOLD else DARKWOOD, SHINY)
        k.sheet([[(0.12, 0.09, 0.34), (0.17, 0.09, 0.34)], [(0.12, 0.085, 0.42), (0.17, 0.085, 0.42)], [(0.125, 0.02, 0.47), (0.175, 0.02, 0.47)]], RED if colour != RED else BLUE, CLOTH)
        if text:
            k.label(0.02, 0.184, -0.05, 0.42, 0.2, text, colour, R=tilt(-pi / 2))


@prop("school", s=1.5)
def backpack(k, colour=BLUE, accent=GOLD):
    """Stands on the ground."""
    dark = shade(colour, -0.25)
    k.soft(0, 0.55, 0, 0.85, 1.1, 0.5, colour, CLOTH, e=0.45, n=33, rows=19)
    k.soft(0, 0.37, 0.25, 0.64, 0.5, 0.24, accent, CLOTH, e=0.45, n=25, rows=13)
    k.soft(0, 0.55, 0.33, 0.68, 0.15, 0.12, shade(accent, -0.15), CLOTH, e=0.5)
    k.rod((-0.24, 0.5, 0.385), (0.24, 0.5, 0.385), 0.012, INK, n=6)
    k.box(0.22, 0.46, 0.4, 0.03, 0.08, 0.02, "#c9ccd6", SHINY)
    k.path([(-0.425 * abs(cos(a)) ** 0.45 * np.sign(cos(a)), 0.57 + 0.5 * abs(sin(a)) ** 0.45, 0.12) for a in np.linspace(0, pi, 25)], 0.016, INK, n=6)
    for x in (-0.12, 0.12):
        k.box(x + 0.05, 1.05, 0.15, 0.03, 0.09, 0.02, "#c9ccd6", SHINY)
    k.path([(-0.12, 1.06, -0.08), (-0.09, 1.22, -0.1), (0.09, 1.22, -0.1), (0.12, 1.06, -0.08)], 0.028, INK, n=8, bend=True)
    for s in (-1, 1):
        k.path([(0.22 * s, 1.0, -0.2), (0.28 * s, 0.88, -0.36), (0.29 * s, 0.55, -0.4), (0.26 * s, 0.25, -0.28)], [0.05, 0.065, 0.055, 0.03], accent, CLOTH, n=9, bend=True)
        k.soft(0.43 * s, 0.34, 0.02, 0.14, 0.42, 0.34, dark, CLOTH, e=0.5)
    k.turn(0.45, 0.3, 0.02, [0.001, 0.07, 0.07, 0.035, 0.035, 0.001], [0, 0, 0.42, 0.5, 0.56, 0.56], TEAL, SHINY, n=15)
    k.ball(0, 0.82, 0.24, (0.11, 0.11, 0.02), CREAM, n=17, rows=9)  # a smiling badge
    for s in (-1, 1):
        k.ball(0.035 * s, 0.85, 0.262, (0.012, 0.02, 0.006), INK, n=7, rows=5)
    k.path([(-0.05, 0.8, 0.262), (0, 0.775, 0.264), (0.05, 0.8, 0.262)], 0.008, INK, n=5, bend=True)
    k.rod((-0.3, 0.72, 0.24), (0.3, 0.72, 0.24), 0.009, shade(colour, 0.4), n=5)


@prop("school")
def lockers(k, n=4, colour=TEAL):
    k.box(0, 0.1, -0.03, 0.95 * n, 0.2, 0.84, INK)
    k.box(0, 4.03, 0, 0.95 * n + 0.08, 0.1, 0.98, shade(colour, -0.25))
    for i in range(n):
        x = (i - (n - 1) / 2) * 0.95
        c = colour if i % 2 else shade(colour, 0.15)
        k.box(x, 2.08, 0, 0.94, 3.8, 0.86, shade(c, -0.25))
        k.box(x, 2.08, 0.44, 0.84, 3.7, 0.05, c)
        for y0 in (3.5, 0.5):
            for j in range(5):  # louvres
                k.box(x, y0 + 0.085 * (j - 2), 0.475, 0.5, 0.055, 0.035, shade(c, -0.2), R=tilt(0.6))
        k.box(x, 2.0, 0.468, 0.56, 1.5, 0.012, shade(c, 0.08))
        k.box(x + 0.32, 2.0, 0.475, 0.12, 0.46, 0.03, "#8f939f", SHINY)
        k.box(x + 0.32, 2.06, 0.5, 0.05, 0.2, 0.05, "#c9ccd6", SHINY)
        k.path([(x + 0.32 + 0.035 * cos(a), 1.85 + 0.05 * sin(a), 0.505) for a in np.linspace(0, pi, 9)], 0.01, "#c9ccd6", SHINY, n=6)
        k.box(x + 0.32, 1.81, 0.51, 0.1, 0.09, 0.05, GOLD, SHINY)
        k.box(x, 2.92, 0.47, 0.4, 0.28, 0.02, CREAM)
        k.label(x, 2.92, 0.482, 0.34, 0.24, str(i + 1), CREAM)
        for y in (0.5, 2.0, 3.6):
            k.rod((x - 0.42, y - 0.08, 0.47), (x - 0.42, y + 0.08, 0.47), 0.022, "#8f939f", SHINY, 8)
        if i % 3 == 1:
            k.ball(x - 0.12, 2.35, 0.478, (0.09, 0.09, 0.01), RED, n=13, rows=7)
            k.box(x + 0.05, 1.5, 0.478, 0.22, 0.28, 0.008, GOLD, R=roll(0.12))
    k.solid(0, 0, 0.95 * n, 0.9, 4.0, name="lockers")


@prop("school")
def computer(k, text=None, colour="#3d6fb5"):
    """Screen, keyboard and mouse for a desk."""
    k.soft(0, 0.02, -0.15, 0.56, 0.035, 0.36, INK, SHINY, e=0.4)
    k.path([(0, 0.03, -0.2), (0, 0.3, -0.24), (0, 0.6, -0.2)], [0.06, 0.05, 0.05], INK, SHINY, bend=True)
    k.soft(0, 0.8, -0.15, 1.38, 0.88, 0.09, INK, SHINY, e=0.1, n=33, rows=13)
    k.soft(0, 0.78, -0.21, 0.8, 0.5, 0.1, "#2c2a36", e=0.3)
    k.box(0, 0.82, -0.105, 1.28, 0.74, 0.02, colour, GLOW)
    k.box(0, 0.405, -0.104, 0.12, 0.015, 0.01, "#8f939f")
    k.ball(0.6, 0.405, -0.1, 0.01, "#3fdc6a", GLOW, n=6, rows=5)
    if text:
        k.label(0, 0.82, -0.09, 1.0, 0.3, text, colour)
    else:  # a program: a bar, a side panel, lines, a chart
        k.box(0, 1.16, -0.094, 1.28, 0.06, 0.004, shade(colour, -0.4), GLOW)
        for i, c in enumerate((RED, GOLD, GREEN)):
            k.ball(-0.59 + 0.05 * i, 1.16, -0.09, (0.014, 0.014, 0.004), c, GLOW, n=8, rows=5)
        k.box(-0.52, 0.79, -0.094, 0.22, 0.66, 0.004, shade(colour, -0.25), GLOW)
        for i in range(6):
            k.box(-0.52, 1.05 - 0.1 * i, -0.091, 0.15, 0.03, 0.003, shade(colour, 0.35), GLOW)
            k.box(-0.13 - 0.03 * (i % 3), 1.06 - 0.075 * i, -0.092, 0.42 - 0.06 * (i % 3), 0.03, 0.003, "#dcebff", GLOW)
        for i in range(5):
            h = (0.12, 0.2, 0.16, 0.3, 0.38)[i]
            k.box(0.24 + 0.08 * i, 0.52 + h / 2, -0.092, 0.055, h, 0.003, (GOLD, "#ff8a6a")[i % 2], GLOW)
    k.soft(-0.08, 0.02, 0.35, 0.98, 0.035, 0.36, "#d5d6dd", e=0.15)
    for j in range(4):
        n = 13 if j < 3 else 0
        for i in range(n):
            k.box(-0.08 - 0.42 + 0.07 * i, 0.045, 0.23 + 0.07 * j, 0.057, 0.025, 0.055, "#f4f4f6" if 0 < i < 12 else "#a9adba")
    for x, w in ((-0.4, 0.2), (-0.08, 0.38), (0.24, 0.2)):
        k.box(x, 0.045, 0.44, w, 0.025, 0.055, "#f4f4f6")
    k.ball(0.55, 0.03, 0.36, (0.07, 0.05, 0.11), "#e6e6ea", SHINY)
    k.rod((0.55, 0.079, 0.29), (0.55, 0.076, 0.325), 0.012, INK, n=7)
    k.path([(0.55, 0.03, 0.26), (0.5, 0.015, 0.1), (0.35, 0.012, -0.02), (0.2, 0.02, -0.12)], 0.009, INK, n=5, bend=True)


@prop("school", s=1.5)
def laptop(k, text=None, colour="#3d6fb5", open=1.0):
    """The user is at +Z. open from 0 to 1."""
    k.soft(0, 0.03, 0, 0.95, 0.045, 0.65, "#c9ccd6", SHINY, e=0.12, n=33)
    k.box(0, 0.052, -0.08, 0.82, 0.004, 0.3, "#5a5f70")
    for j in range(4):
        for i in range(13):
            if j == 3 and 3 < i < 9:
                continue
            k.box(-0.36 + 0.06 * i, 0.058, -0.19 + 0.066 * j, 0.05, 0.012, 0.052, INK)
    k.box(0, 0.058, 0.008, 0.29, 0.012, 0.052, INK)
    k.box(0, 0.053, 0.19, 0.27, 0.004, 0.17, "#a9adba")
    k.rod((-0.36, 0.05, -0.32), (0.36, 0.05, -0.32), 0.022, IRON, SHINY)
    q = k.sub(0, 0.05, -0.32, R=tilt((1 - open) * pi / 2 - 0.22 * open))
    q.soft(0, 0.32, -0.005, 0.95, 0.64, 0.035, "#c9ccd6", SHINY, e=0.12, n=33)
    q.box(0, 0.325, 0.012, 0.9, 0.59, 0.01, INK)
    q.box(0, 0.325, 0.018, 0.84, 0.52, 0.006, colour, GLOW)
    q.ball(0, 0.603, 0.018, 0.008, "#5a7a9a", SHINY, n=6, rows=5)
    if text:
        q.label(0, 0.32, 0.03, 0.74, 0.24, text, colour)
    else:
        q.box(0, 0.555, 0.022, 0.84, 0.04, 0.003, shade(colour, -0.4), GLOW)
        for i in range(5):
            q.box(-0.18 - 0.02 * (i % 2), 0.48 - 0.07 * i, 0.023, 0.36 - 0.05 * (i % 3), 0.025, 0.003, "#dcebff", GLOW)
        q.box(0.24, 0.36, 0.023, 0.26, 0.24, 0.003, shade(colour, 0.35), GLOW)
        q.ball(0.24, 0.38, 0.025, (0.07, 0.07, 0.003), GOLD, GLOW, n=13, rows=5)


@prop("school")
def office_chair(k, colour="#3a4a6b", yaw_seat=0.0):
    """Seat height 0.95, looks to +Z."""
    for i in range(5):
        a = i * 2 * pi / 5
        c, s = cos(a), sin(a)
        k.path([(0, 0.24, 0), (0.25 * c, 0.2, 0.25 * s), (0.5 * c, 0.13, 0.5 * s)], [0.06, 0.045, 0.035], INK, SHINY, bend=True)
        for d in (-0.03, 0.03):
            k.turn(0.5 * c - d * s, 0.065, 0.5 * s + d * c, [0.001, 0.065, 0.065, 0.001], [-0.018, -0.018, 0.018, 0.018], "#2b2733", R=align(V(-s, 0, c)), n=15)
    k.turn(0, 0.2, 0, [0.09, 0.08, 0.06, 0.06, 0.045, 0.045], [0, 0.05, 0.08, 0.28, 0.28, 0.55], IRON, SHINY)
    k.box(0, 0.75, 0, 0.46, 0.07, 0.46, INK)
    k.rod((0.2, 0.75, 0.1), (0.5, 0.73, 0.1), 0.018, INK)
    k.soft(0, 0.86, 0, 1.0, 0.18, 0.95, colour, CLOTH, e=0.45, n=33, rows=13)
    k.path([(0.485 * np.sign(cos(a)) * abs(cos(a)) ** 0.45, 0.855, 0.46 * np.sign(sin(a)) * abs(sin(a)) ** 0.45) for a in np.linspace(0, 2 * pi, 41)], 0.016, shade(colour, 0.35), CLOTH, n=6)
    u, v = np.meshgrid(np.linspace(-1, 1, 17), np.linspace(0, 1, 15))  # a curved back, front and rear skins
    for s, c in ((0, colour), (1, shade(colour, -0.3))):
        W = 0.45 * (1 - 0.12 * v**2) * (1 - 0.0 * u)
        e = np.clip((np.maximum(np.abs(u), np.abs(2 * v - 1)) - 0.85) / 0.15, 0, 1) ** 2
        z = -0.42 - 0.16 * v - 0.05 * np.sin(pi * v) + 0.11 * u**2 - (0.13 if s else 0) + (0.065 * e if s else -0.065 * e)
        k.sheet(np.stack((W * u, 1.15 + 1.22 * v, z), 2), c, CLOTH)
    for y in (1.45, 1.75, 2.05):
        t = (y - 1.15) / 1.22
        k.path([(0.4 * q, y, -0.415 - 0.16 * t - 0.05 * sin(pi * t) + 0.11 * q * q) for q in np.linspace(-1, 1, 9)], 0.01, shade(colour, -0.35), CLOTH, n=5)
    k.path([(0, 0.8, -0.3), (0, 0.85, -0.55), (0, 1.35, -0.64)], [0.05, 0.05, 0.04], INK, SHINY, bend=True)
    for x in (-0.52, 0.52):
        k.path([(x * 0.8, 0.78, -0.1), (x, 0.8, -0.1), (x, 1.05, -0.1), (x, 1.27, 0.02)], 0.035, INK, SHINY, bend=True)
        k.soft(x, 1.3, 0.05, 0.12, 0.06, 0.52, "#2b2733", e=0.5)
    k.solid(0, 0, 0.9, 0.9, 0.94, name="office chair")
    k.solid(0, -0.48, 0.9, 0.12, 2.3, name="office chair back")


@prop("school", text="ПЛАН")
def flipchart(k, text="ПЛАН", line=""):
    for x, z in ((-0.7, 0.1), (0.7, 0.1), (0, -0.7)):
        k.rod((x, 0.03, z), (x * 0.3, 3.5, -0.1), 0.04, IRON)
        k.ball(x, 0.04, z, 0.06, INK, n=11, rows=8)
        k.ball(x * 0.8, 1.0, z * 0.8 - 0.01, 0.06, INK, n=11, rows=8)
    k.ball(0, 3.52, -0.1, (0.24, 0.08, 0.1), INK, SHINY)
    q = k.sub(0, 2.4, 0.1, R=tilt(-0.06))
    q.box(0, 0, -0.02, 1.86, 2.26, 0.05, "#c9ccd6")
    q.box(0, 0, 0.015, 1.76, 2.14, 0.03, "#ffffff")
    q.box(0, 1.1, 0.03, 1.5, 0.12, 0.08, IRON, SHINY)
    for x in (-0.55, 0.55):
        q.ball(x, 1.1, 0.08, 0.04, "#c9ccd6", SHINY, n=11, rows=8)
    q.sheet([[(-0.88 + 0.22 * i, -1.0, 0.034), (-0.88 + 0.22 * i, -1.07, 0.05 + 0.05 * sin(1.1 * i))] for i in range(9)], "#f2efe6", CLOTH)
    q.box(0, -1.17, 0.06, 1.5, 0.05, 0.16, IRON)
    for i, c in enumerate((RED, BLUE, GREEN)):
        q.rod((-0.5 + 0.35 * i, -1.12, 0.07), (-0.28 + 0.35 * i, -1.12, 0.07), 0.03, c, SHINY)
        q.rod((-0.28 + 0.35 * i, -1.12, 0.07), (-0.24 + 0.35 * i, -1.12, 0.07), 0.018, INK)
    k.label(0, 2.85, 0.112, 1.5, 0.55, text, "#ffffff", R=tilt(-0.06))
    q.path([(-0.55 + 1.1 * u, 0.13 + 0.015 * sin(9 * u), 0.033) for u in np.linspace(0, 1, 11)], 0.014, RED, n=5)
    if line:
        k.label(0, 2.2, 0.148, 1.5, 0.4, line, "#ffffff", R=tilt(-0.06))
    for i in range(3):
        y = -0.42 - 0.17 * i
        _ring(q, -0.62, y, 0.032, 0.045, 0.01, BLUE, n=13)
        q.box(-0.02 - 0.08 * (i % 2), y, 0.032, 0.95 - 0.16 * (i % 2), 0.035, 0.004, "#8a94b8")
    k.solid(0, -0.2, 1.7, 0.9, 3.4, name="flipchart")


# ---------- play ----------
@prop("play")
def swing(k, t=0.0, amplitude=0.0, colour=RED):
    """Two seats that hang at 0.95 and move along Z."""
    for x in (-2.1, 2.1):
        for z in (-1.0, 1.0):
            k.rod((x, 0, z), (x * 0.93, 4.0, 0), 0.08, colour, SHINY)
            k.turn(x, 0, z, [0.001, 0.2, 0.18, 0.1], [0, 0, 0.06, 0.12], "#a39b98", n=17)
            k.rod((x * 0.985, 0.85, z * 0.79), (x * 0.98, 1.1, z * 0.73), 0.09, CREAM)
        k.rod((x * 0.965, 2.0, -0.5), (x * 0.965, 2.0, 0.5), 0.055, colour, SHINY)
        k.ball(x * 0.95, 4.0, 0, 0.14, colour, SHINY)
    k.rod((-2.1, 4.0, 0), (2.1, 4.0, 0), 0.08, GOLD, SHINY)
    for i, x in enumerate((-0.9, 0.9)):
        a = amplitude * sin(2.1 * t + 2 * i)
        for s in (-0.36, 0.36):
            k.turn(x + s - 0.05, 4.0, 0, [0.08, 0.115, 0.115, 0.08], [0, 0, 0.1, 0.1], IRON, SHINY, R=roll(-pi / 2), n=15)
        q = k.sub(x, 4.0, 0, R=tilt(-a))
        for s in (-0.36, 0.36):
            for j in range(26):  # a chain, link by link
                y = -0.12 - 0.112 * j
                r = [(0.022 * cos(b), 0.066 * sin(b)) for b in np.linspace(0, 2 * pi, 9)]
                q.path([(s + (u if j % 2 else 0), y + v, 0 if j % 2 else u) for u, v in r], 0.009, "#8f939f", n=4)
            q.rod((s, -1.75, 0), (s, -2.25, 0), 0.035, BLUE, n=9)
        q.box(0, -3.07, 0, 0.92, 0.07, 0.4, BLUE)
        for z in (-0.14, 0, 0.14):
            q.box(0, -3.03, z, 0.86, 0.02, 0.1, shade(BLUE, 0.2))
    for x in (-2.0, 2.0):
        k.solid(x, 0, 0.3, 2.1, 4, name="swing post")


@prop("play")
def slide(k, colour=GOLD, frame=BLUE):
    """The ladder is at -X, the child comes down to +X."""
    for z in (-0.5, 0.5):
        k.rod((-1.7, 0, z), (-1.1, 3.3, z), 0.07, frame, SHINY)
        k.rod((-0.3, 0, z), (-0.3, 3.3, z), 0.07, frame, SHINY)
        k.path([(-1.1, 3.25, z), (-1.0, 3.45, z), (-0.7, 3.52, z), (-0.4, 3.45, z), (-0.3, 3.25, z)], 0.07, frame, SHINY, bend=True)
        k.rod((-1.15, 3.0, z), (-0.3, 3.0, z), 0.045, frame, SHINY)
        for i in range(4):
            k.rod((-0.98 + 0.19 * i, 2.6, z), (-0.98 + 0.19 * i, 3.0, z), 0.028, GOLD, SHINY)
        k.rod((-1.4, 1.6, z), (-0.3, 0.8, z), 0.04, frame, SHINY)
        for x in (-1.7, -0.3):
            k.can(x, 0, z, 0.13, 0.06, "#a39b98", n=17)
    for i in range(6):
        k.box(-1.6 + 0.09 * i, 0.4 + 0.4 * i, 0, 0.24, 0.07, 1.0, RED)
        for z in (-0.5, 0.5):
            k.ball(-1.62 + 0.075 * i, 0.4 + 0.4 * i, 1.12 * z, 0.05, GOLD, SHINY, n=9, rows=7)
    k.box(-0.72, 2.55, 0, 0.9, 0.1, 1.0, RED)
    # A small roof over the platform.
    for s in (-1, 1):
        for x in (-1.08, -0.32):
            k.rod((x, 3.2, 0.5 * s), (x, 4.0, 0.5 * s), 0.05, frame, SHINY)
        q = k.sub(-0.7, 4.22, 0.33 * s, R=tilt(0.62 * s))
        for i in range(6):
            q.box(-0.5 + 0.2 * i, 0, 0, 0.19, 0.07, 0.95, (RED, CREAM)[i % 2])
    u = np.linspace(0, 1, 25)
    x, y = -0.3 + 3.3 * u, 2.55 * (1 - u) ** 1.35 + 0.3 * u
    row = [np.stack((x, y + dy, np.full(25, z)), 1) for dy, z in ((0.38, -0.52), (0.1, -0.5), (0.02, -0.42), (0, -0.2), (0, 0.2), (0.02, 0.42), (0.1, 0.5), (0.38, 0.52))]
    k.sheet(row, colour, CLOTH)
    k.sheet([r - V(0, 0.045, 0) for r in row[2:6]], shade(colour, -0.25), CLOTH)
    for z in (-0.52, 0.52):
        k.path(np.stack((x, y + 0.38, np.full(25, z)), 1), 0.05, shade(colour, -0.15), SHINY, n=9)
    for a in (0.45, 0.93):
        X, Y = -0.3 + 3.3 * a, 2.55 * (1 - a) ** 1.35 + 0.3 * a
        for z in (-0.42, 0.42):
            k.rod((X, 0, z), (X, Y, z), 0.05, frame, SHINY)
        k.rod((X, Y - 0.07, -0.45), (X, Y - 0.07, 0.45), 0.045, frame, SHINY)
    k.solid(0.6, 0, 4.8, 1.1, 2.4, name="slide")


@prop("play")
def sandbox(k, w=3.0):
    n = 33
    x, z = np.meshgrid(np.linspace(-1, 1, n) * (w / 2 - 0.08), np.linspace(-1, 1, n) * (w / 2 - 0.08), indexing="ij")
    y = 0.22 + 0.035 * np.sin(3.1 * x + 1) * np.sin(2.7 * z) + 0.016 * np.sin(9 * x + 4 * z) + 0.26 * np.exp(-((x + 0.5) ** 2 + (z - 0.2) ** 2) / 0.12)
    k.sheet(np.stack((x, y, z), 2)[:, ::-1], "#f0d08c", CLOTH)
    for i in range(4):
        c = (RED, GOLD, BLUE, GREEN)[i]
        q = k.sub(0, 0, 0, i * pi / 2)
        for j in range(2):
            q.box(0, 0.1 + 0.19 * j, w / 2, w + 0.2, 0.175, 0.16, shade(c, 0.1 * j))
        q.box(0, 0.4, w / 2, w + 0.3, 0.06, 0.34, shade(c, 0.2))
        q.turn(w / 2, 0, w / 2, [0.001, 0.13, 0.13, 0.17, 0.12, 0.001], [0, 0, 0.42, 0.46, 0.58, 0.6], CREAM, n=17)
        _bolts(q, [(s * w * 0.4, 0.2, w / 2 + 0.085) for s in (-1, 1)], 0.03)
    # Toys: a bucket with a handle, a spade, sand cakes, a toy lorry.
    _pail(k, 0.6, 0.2, -0.3, 0.22, 0.34, RED)
    k.path([(0.6 + 0.23 * cos(a), 0.52 + 0.1 * sin(a), -0.3 + 0.2 * sin(a)) for a in np.linspace(0, pi, 11)], 0.014, CREAM, n=6)
    k.rod((0.45, 0.32, 0.62), (0.75, 0.42, 0.52), 0.03, BLUE)
    k.soft(0.35, 0.28, 0.65, 0.24, 0.04, 0.18, BLUE, R=rot(0.3) @ roll(0.3), e=0.4)
    k.rod((0.75, 0.42, 0.45), (0.77, 0.43, 0.6), 0.028, BLUE)
    for i in range(3):
        k.turn(-0.75 + 0.36 * i, 0.22, 0.95, [0.15, 0.12, 0.001], [0, 0.15, 0.15], "#e8c47a", CLOTH, n=9)
    k.rod((-0.5, 0.45, 0.2), (-0.5, 0.78, 0.2), 0.012, WOOD, n=6)
    k.sheet([[(-0.5, 0.77, 0.2), (-0.5, 0.63, 0.2)], [(-0.3, 0.72, 0.22), (-0.3, 0.68, 0.22)]], RED, CLOTH)
    q = k.sub(-0.55, 0.2, -0.85, 0.5)
    q.box(-0.1, 0.17, 0, 0.42, 0.18, 0.26, GOLD)
    q.box(0.2, 0.19, 0, 0.17, 0.24, 0.25, GREEN)
    for a in (-0.22, 0.18):
        for s in (-1, 1):
            q.turn(a, 0.08, 0.15 * s, [0.001, 0.08, 0.08, 0.001], [-0.03, -0.03, 0.03, 0.03], INK, R=tilt(pi / 2), n=15)
    k.solid(0, 0, w + 0.2, w + 0.2, 0.38, name="sandbox")


@prop("play")
def seesaw(k, tip=0.3, colour=RED):
    """Along X. tip from -1 to 1 lifts the +X end."""
    for z in (-0.24, 0.24):
        k.path([(-0.45, 0, 1.5 * z), (0, 0.78, z), (0.45, 0, 1.5 * z)], 0.055, BLUE, SHINY)
    k.rod((0, 0.78, -0.32), (0, 0.78, 0.32), 0.075, GOLD, SHINY)
    k.rod((-0.26, 0.33, 0), (0.26, 0.33, 0), 0.035, BLUE, SHINY)
    q = k.sub(0, 0.8, 0, R=roll(0.24 * tip))
    q.box(0, 0.05, 0, 5.0, 0.11, 0.42, colour)
    for z in (-0.2, 0.2):
        q.box(0, 0.05, z, 5.04, 0.14, 0.05, shade(colour, -0.2))
    q.box(0, 0.115, 0, 0.5, 0.03, 0.44, IRON, SHINY)
    for s in (-1, 1):
        q.soft(2.18 * s, 0.13, 0, 0.55, 0.1, 0.46, GOLD, e=0.4)
        q.path([(1.75 * s, 0.1, -0.2), (1.75 * s, 0.6, -0.2), (1.75 * s, 0.72, 0), (1.75 * s, 0.6, 0.2), (1.75 * s, 0.1, 0.2)], 0.035, IRON, SHINY, bend=True)
        for z in (-0.2, 0.2):
            q.rod((1.75 * s, 0.56, z), (1.75 * s, 0.56, 1.75 * z), 0.045, INK)
        k.turn(2.25 * s, 0, 0, [0.22, 0.22, 0.12, 0.12], [0, 0.13, 0.13, 0.0], "#2b2733", CLOTH, n=21)
        for i in range(3):
            q.box((0.55 + 0.35 * i) * s, 0.108, 0, 0.12, 0.008, 0.36, CREAM)
    k.solid(0, 0, 4.8, 0.5, 0.8, name="seesaw")


@prop("play")
def ball(k, colours=(RED, CREAM, BLUE), r=0.4, spin=0.0):
    q = k.sub(0, r, 0, R=roll(-spin))
    for i in range(6):
        a = np.linspace(i * pi / 3, (i + 1) * pi / 3, 9)
        b = np.linspace(0.01, pi - 0.01, 25)[:, None]
        p = np.stack((r * np.sin(b) * np.cos(a), np.broadcast_to(r * np.cos(b), (25, 9)), r * np.sin(b) * np.sin(a)), 2)
        q.m.add(p * q.s @ q.R.T + q.o, SHINY, _ink(colours[i % len(colours)]), n=p / r @ q.R.T, uv=p, closed=False)
        c = i * pi / 3
        q.path([(1.0 * r * sin(e) * cos(c), r * cos(e), 1.0 * r * sin(e) * sin(c)) for e in np.linspace(0.25, pi - 0.25, 17)], 0.012 * r / 0.4, shade(colours[i % len(colours)], -0.35), n=5)
    for s in (-1, 1):
        q.ball(0, 0.975 * r * s, 0, (0.24 * r, 0.05 * r, 0.24 * r), GOLD, SHINY, n=21, rows=9)
    q.ball(0, 1.015 * r, 0, (0.05 * r, 0.02 * r, 0.05 * r), INK, n=9, rows=6)


@prop("play")
def balloon(k, colour=RED, t=0.0, length=1.6):
    """Held by the lower end of the string."""
    x = 0.12 * sin(1.7 * t)
    k.path([(0, 0, 0), (0.06 + 0.4 * x, 0.3 * length, 0.02), (-0.03 + 0.5 * x, 0.65 * length, 0), (x, length, 0)], 0.011, CREAM, n=6, bend=True)
    k.turn(x, length, 0, [0.02, 0.07, 0.08, 0.03, 0.03, 0.2, 0.4, 0.455, 0.42, 0.28, 0.001], [0.0, -0.02, 0.0, 0.045, 0.06, 0.2, 0.46, 0.72, 0.92, 1.07, 1.13], colour, SHINY, round=True, n=37)
    k.ball(x - 0.17, length + 0.86, 0.33, (0.07, 0.13, 0.03), shade(colour, 0.75), GLOW, R=rot(-0.45) @ tilt(-0.35) @ roll(-0.35), n=13, rows=9)
    k.ball(x - 0.08, length + 1.0, 0.27, (0.03, 0.03, 0.015), shade(colour, 0.75), GLOW, R=tilt(-0.7), n=9, rows=7)


@prop("play")
def kite(k, colour=RED, t=0.0):
    """The place is the middle of the kite."""
    q = k.sub(0, 0, 0, R=roll(0.2 * sin(1.3 * t)) @ tilt(-0.3))
    c = (0, 0.15)
    for i, (a, b) in enumerate([((0, 0.9), (0.62, 0.15)), ((0.62, 0.15), (0, -1.0)), ((0, -1.0), (-0.62, 0.15)), ((-0.62, 0.15), (0, 0.9))]):
        u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 9), indexing="ij")
        x = c[0] + u * ((a[0] * (1 - v) + b[0] * v) - c[0])
        y = c[1] + u * ((a[1] * (1 - v) + b[1] * v) - c[1])
        z = 0.05 * (1 - u) + 0.07 * np.sin(pi * v) * np.sin(pi * u * 0.9) - 0.02 * u
        q.sheet(np.stack((x, y, z), 2), (colour, GOLD)[i % 2], CLOTH)
        q.path([(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, -0.015) for e in np.linspace(0, 1, 5)], 0.02, shade(colour, -0.3), CLOTH, n=6)
    q.rod((0, 0.92, 0.03), (0, -1.02, 0.03), 0.018, WOOD)
    q.path([(-0.64, 0.15, 0.0), (0, 0.17, 0.05), (0.64, 0.15, 0.0)], 0.016, WOOD, bend=True)
    for s in (-1, 1):  # a face
        q.ball(0.17 * s, 0.35, 0.1, (0.055, 0.085, 0.02), INK, n=13, rows=9)
        q.ball(0.17 * s + 0.015, 0.38, 0.118, (0.018, 0.025, 0.008), "#ffffff", GLOW, n=7, rows=5)
    q.path([(-0.17, 0.02, 0.12), (0, -0.07, 0.11), (0.17, 0.02, 0.12)], 0.02, INK, n=7, bend=True)
    p = [(0.16 * sin(2.4 * i + 4 * t), -1.0 - 0.3 * i, 0.1 * cos(2 * i + 3 * t)) for i in range(7)]
    q.path(p, 0.013, CREAM, n=6, bend=True)
    for i, r in enumerate(p[1:]):
        for s in (-1, 1):
            q.sheet([[(r[0], r[1] - 0.012, r[2]), (r[0], r[1] + 0.012, r[2])], [(r[0] + 0.1 * s, r[1] - 0.05, r[2] + 0.02), (r[0] + 0.1 * s, r[1] + 0.05, r[2] + 0.02)], [(r[0] + 0.19 * s, r[1] - 0.075, r[2]), (r[0] + 0.19 * s, r[1] + 0.075, r[2])]], (BLUE, GOLD, colour)[i % 3], CLOTH)
        q.ball(*r, 0.028, CREAM, n=9, rows=7)


@prop("play")
def gift(k, colour=TEAL, ribbon=RED, s2=1.0, open=0.0):
    k.box(0, 0.4, 0, 1.0, 0.8, 1.0, colour)
    light = shade(colour, 0.45)
    for f in range(4):  # printed stars on every side
        q = k.sub(0, 0, 0, f * pi / 2)
        for x, y in ((-0.3, 0.6), (0.3, 0.6), (-0.3, 0.22), (0.3, 0.22)):
            for j in range(3):
                q.box(x, y, 0.502, 0.13, 0.022, 0.006, light, R=roll(j * pi / 3 + 0.3))
        q.box(0, 0.4, 0.503, 0.2, 0.8, 0.016, ribbon, CLOTH)
        for s in (-1, 1):
            q.box(0.085 * s, 0.4, 0.512, 0.014, 0.8, 0.006, shade(ribbon, 0.45))
    q = k.sub(0, 0.8 + 0.5 * open, -0.1 * open, R=tilt(-0.9 * open))
    q.box(0, 0.09, 0, 1.12, 0.2, 1.12, shade(colour, 0.12))
    for a, b in ((0.2, 1.145), (1.145, 0.2)):
        q.box(0, 0.09, 0, a, 0.225, b, ribbon, CLOTH)
    for s in (-1, 1):  # a bow made of real ribbon loops
        for turn in (0.35, -0.55):
            g = q.sub(0, 0.2, 0, turn)
            u = np.linspace(0, 1, 17)
            X, Y = s * 0.42 * np.sin(pi * u) ** 0.8, 0.02 + 0.27 * np.sin(2 * pi * u) * np.sin(pi * u) + 0.12 * np.sin(pi * u)
            w = 0.05 + 0.055 * np.sin(pi * u)
            g.sheet([np.stack((X, Y, e * w), 1) for e in (-1, 0, 1)], shade(ribbon, 0.06 if turn > 0 else -0.08), CLOTH)
        g = q.sub(0, 0.2, 0, 0.9 * s + 0.4)
        g.sheet([[(0, 0.02, -0.05), (0, 0.02, 0.05)], [(s * 0.25, 0.07, -0.07), (s * 0.25, 0.07, 0.07)], [(s * 0.45, 0.015, -0.09), (s * 0.4, 0.015, 0.0)]], ribbon, CLOTH)
        g.sheet([[(s * 0.25, 0.07, -0.07), (s * 0.25, 0.07, 0.07)], [(s * 0.4, 0.016, 0.0), (s * 0.45, 0.016, 0.09)]], ribbon, CLOTH)
    q.ball(0, 0.25, 0, (0.09, 0.075, 0.09), shade(ribbon, -0.1), CLOTH)
    q.box(0.33, 0.21, 0.36, 0.26, 0.012, 0.16, CREAM, R=rot(0.4))
    k.solid(0, 0, 1.0, 1.0, 1.0, name="gift")


# ---------- things for the hand: the origin is the grip ----------
@prop("hand", s=2)
def phone(k, text=None, colour="#3d6fb5", on=True):
    """The screen looks to +Z."""
    k.soft(0, 0.12, 0, 0.27, 0.52, 0.045, "#8f939f", SHINY, e=0.16, n=33, rows=13)
    k.soft(0, 0.12, 0.004, 0.258, 0.508, 0.045, INK, SHINY, e=0.16, n=33, rows=13)
    k.box(0, 0.12, 0.024, 0.236, 0.476, 0.006, colour if on else "#24222e", GLOW if on else GLASS)
    k.soft(0, 0.337, 0.028, 0.06, 0.016, 0.004, INK, e=0.6, n=11, rows=7)
    for y in (0.2, 0.26):
        k.box(0.136, y, 0, 0.008, 0.045, 0.016, "#8f939f")
    k.soft(-0.07, 0.3, -0.026, 0.1, 0.12, 0.02, "#2c2a36", e=0.35, n=15, rows=9)
    for y in (0.275, 0.325):
        k.turn(-0.07, y, -0.03, [0.024, 0.024, 0.001], [0, 0.012, 0.012], "#4a7ab0", SHINY, R=tilt(-pi / 2), n=13)
    if text and on:
        k.label(0, 0.16, 0.029, 0.21, 0.12, text, colour)
    elif on:  # a clock line, icons, a dock
        k.box(-0.0, 0.29, 0.028, 0.12, 0.03, 0.003, "#ffffff", GLOW)
        for i in range(12):
            k.box(-0.075 + 0.05 * (i % 4), 0.2 - 0.055 * (i // 4), 0.028, 0.036, 0.036, 0.003, (GOLD, "#ff7a6a", "#7fdc8a", "#ffffff", "#b79bf0")[(i * 3) % 5], GLOW)
        k.box(0, -0.08, 0.028, 0.2, 0.05, 0.002, shade(colour, 0.35), GLOW)
        for i in range(4):
            k.box(-0.069 + 0.046 * i, -0.08, 0.03, 0.034, 0.034, 0.003, ("#7fdc8a", "#ffffff", GOLD, "#ff7a6a")[i], GLOW)


@prop("hand")
def umbrella(k, colour=RED, open=1.0):
    """The stick goes up from the hand."""
    k.path([(0.15, -0.28, 0), (0.13, -0.41, 0), (0.04, -0.44, 0), (0, -0.34, 0), (0, -0.12, 0)], 0.032, DARKWOOD, n=11, bend=True)
    k.rod((0, -0.14, 0), (0, -0.1, 0), 0.04, GOLD, SHINY)
    k.rod((0, -0.12, 0), (0, 1.75, 0), 0.02, "#8f939f", SHINY)
    if open < 0.1:
        a = np.linspace(0, 2 * pi, 49)
        rows = []
        for y, r in ((0.35, 0.03), (0.37, 0.1), (0.6, 0.14), (1.0, 0.11), (1.4, 0.06), (1.66, 0.022)):
            q = r * (1 + 0.28 * np.sin(8 * a))
            b = a + 0.9 * (y - 0.35)
            rows.append(np.stack((q * np.cos(b), np.full(49, y), q * np.sin(b)), 1))
        k.sheet(rows, colour, CLOTH)
        k.turn(0, 0.72, 0, [0.135, 0.16, 0.16, 0.13], [0, 0, 0.05, 0.05], shade(colour, -0.3), CLOTH)
        k.rod((0, 1.66, 0), (0, 1.86, 0), 0.02, GOLD, SHINY)
        return
    n, r = 8, 1.35 * open
    dome = lambda u: 1.72 - 0.62 * u**2
    for i in range(n):
        a = np.linspace(i * 2 * pi / n, (i + 1) * 2 * pi / n, 9)
        u = np.linspace(0, 1, 13)[:, None]
        dip = 0.09 * np.sin(np.linspace(0, pi, 9))
        p = np.stack((r * u * (1 - dip * u) * np.cos(a), np.broadcast_to(dome(u) + 0.09 * u * np.sin(np.linspace(0, pi, 9)), (13, 9)), r * u * (1 - dip * u) * np.sin(a)), 2)
        c = colour if i % 2 else shade(colour, 0.22)
        k.sheet(p, c, CLOTH)
        k.path(p[-1], 0.012, shade(colour, -0.3), CLOTH, n=5)
        b = a[0]  # a rib, its stretcher and the tip
        k.path([(r * v * cos(b), dome(v) - 0.015, r * v * sin(b)) for v in np.linspace(0.02, 1, 9)], 0.01, "#8f939f", SHINY, n=5)
        k.rod((0, 1.18, 0), (0.52 * r * cos(b), dome(0.52) - 0.02, 0.52 * r * sin(b)), 0.009, "#8f939f", SHINY, 5)
        k.ball(1.01 * r * cos(b), dome(1), 1.01 * r * sin(b), 0.022, GOLD, SHINY, n=9, rows=7)
    k.turn(0, 1.13, 0, [0.03, 0.045, 0.045, 0.03], [0, 0, 0.09, 0.09], INK, n=13)
    k.turn(0, 1.68, 0, [0.09, 0.05, 0.022, 0.02, 0.001], [0, 0.05, 0.07, 0.2, 0.22], GOLD, SHINY)


@prop("hand", text="ЛИСТ")
def letter(k, text=None, colour="#fff8e8"):
    """An envelope facing +Z."""
    k.box(0, 0.1, 0, 0.62, 0.42, 0.024, colour)
    dark = shade(colour, -0.09)
    z = 0.0135
    k.sheet([[(-0.31, 0.31, z), (0.31, 0.31, z)], [(-0.02, 0.06, z + 0.012), (0.02, 0.06, z + 0.012)]], shade(colour, 0.2), CLOTH)
    for s in (-1, 1):
        k.path([(0.305 * s, 0.305, z), (0.02 * s, 0.062, z + 0.012)], 0.005, shade(colour, -0.4), n=5)
        k.path([(0.3 * s, -0.1, z), (0.08 * s, 0.09, z + 0.004)], 0.004, shade(colour, -0.28), n=5)
    for s in (-1, 1):  # a striped air-mail border
        for i in range(12):
            k.box(-0.285 + 0.052 * i, 0.1 + 0.2 * s, z + 0.001, 0.03, 0.018, 0.003, (RED, BLUE)[i % 2], R=roll(-0.4))
    k.turn(0, 0.075, 0.018, [0.001, 0.06, 0.066, 0.05, 0.048, 0.001], [0, 0, 0.01, 0.022, 0.016, 0.016], RED, SHINY, R=tilt(pi / 2), n=21)
    for i in range(5):
        k.ball(0.022 * cos(1.26 * i), 0.075 + 0.022 * sin(1.26 * i), 0.036, (0.015, 0.015, 0.006), shade(RED, 0.2), SHINY, n=8, rows=6)
    if text:
        k.label(0, -0.04, 0.02, 0.34, 0.1, text, colour)
    k.box(0, 0.1, -0.013, 0.6, 0.4, 0.004, dark)


@prop("hand", s=1.5)
def money(k, amount="100", n=1, colour="#8fc49a"):
    """A banknote, or a fan of n."""
    for i in range(n):
        R = roll(-0.25 * (i - (n - 1) / 2))
        q = k.sub(0, 0, 0.012 * i, R=R)
        dark = shade(colour, -0.35)
        q.box(0, 0.22, 0, 0.3, 0.52, 0.008, colour)
        q.box(0, 0.22, 0.004, 0.26, 0.48, 0.003, shade(colour, 0.4))
        for s in (-1, 1):
            q.box(0.122 * s, 0.22, 0.006, 0.006, 0.46, 0.002, dark)
            q.box(0, 0.22 + 0.23 * s, 0.006, 0.25, 0.006, 0.002, dark)
            for j in range(9):
                q.ball(0.108 * s, 0.03 + 0.0475 * j, 0.0065, (0.006, 0.006, 0.002), dark, n=6, rows=4)
        q.ball(0, 0.33, 0.006, (0.068, 0.082, 0.003), colour, n=21, rows=7)  # a sunflower for a portrait
        for j in range(12):
            a = j * pi / 6
            q.ball(0.036 * cos(a), 0.33 + 0.036 * sin(a), 0.01, (0.018, 0.007, 0.003), shade(GOLD, 0.1), R=roll(a), n=7, rows=5)
        q.ball(0, 0.33, 0.011, (0.024, 0.024, 0.004), DARKWOOD, n=11, rows=6)
        q.label(0, 0.17, 0.009, 0.21, 0.1, amount, shade(colour, 0.4))
        for j in range(4):
            q.box(0, 0.09 - 0.018 * j, 0.006, 0.17 - 0.03 * (j % 2), 0.005, 0.002, dark)


@prop("hand", s=3)
def coin(k, text="1", spin=0.0):
    q = k.sub(0, 0.12, 0, spin)
    R = tilt(pi / 2)
    q.turn(0, 0, -0.02, [0.001, 0.112, 0.114, 0.13, 0.13, 0.114, 0.112, 0.001], [0.005, 0.005, 0, 0, 0.04, 0.04, 0.034, 0.034], GOLD, SHINY, R=R, n=41)
    for i in range(40):
        a = i * pi / 20
        q.rod((0.13 * cos(a), 0.13 * sin(a), -0.017), (0.13 * cos(a), 0.13 * sin(a), 0.017), 0.0035, shade(GOLD, -0.3), n=4)
    for i in range(18):
        a = i * pi / 9
        q.ball(0.099 * cos(a), 0.099 * sin(a), 0.015, 0.0055, shade(GOLD, 0.35), SHINY, n=6, rows=5)
    q.label(0, 0, 0.018, 0.13, 0.11, text, GOLD)


@prop("hand", s=2)
def key(k, colour=GOLD):
    for i in range(3):  # a clover bow
        a = i * 2 * pi / 3 + pi / 2 + pi
        k.path([(0.062 * cos(a) + 0.055 * cos(b), -0.03 + 0.062 * sin(a) + 0.055 * sin(b), 0) for b in np.linspace(0, 2 * pi, 17)], 0.02, colour, SHINY, n=9)
    k.turn(0, 0.04, 0, [0.03, 0.045, 0.045, 0.028, 0.026, 0.04, 0.026, 0.026, 0.001], [0, 0.0, 0.03, 0.04, 0.09, 0.105, 0.12, 0.48, 0.49], colour, SHINY, n=17)
    for y, L in ((0.36, 0.13), (0.41, 0.08), (0.47, 0.15)):
        k.box(L / 2 + 0.01, y, 0, L, 0.034, 0.03, colour, SHINY)
    k.box(0.1, 0.415, 0, 0.03, 0.13, 0.03, colour, SHINY)
    k.path([(0, -0.14, 0), (-0.03, -0.22, 0.02), (0.0, -0.3, 0), (0.02, -0.22, -0.02), (0, -0.14, 0)], 0.007, RED, CLOTH, n=5, bend=True)
    k.turn(0, -0.42, 0, [0.035, 0.03, 0.018, 0.001], [0, 0.09, 0.12, 0.13], RED, CLOTH, n=13)


@prop("hand")
def suitcase(k, colour="#b5543c", w=1.3):
    """Hangs from the hand, 0.95 tall; stand it with its place at 0.95."""
    k.path([(-0.18, -0.12, 0), (-0.15, -0.02, 0), (0, 0, 0), (0.15, -0.02, 0), (0.18, -0.12, 0)], [0.028, 0.034, 0.04, 0.034, 0.028], INK, n=11, bend=True)
    for s in (-1, 1):
        _ring(k, 0.18 * s, -0.115, 0, 0.035, 0.012, GOLD, SHINY, 13)
    k.soft(0, -0.54, 0, w, 0.84, 0.42, colour, e=0.18, n=37, rows=17)
    k.path([(w / 2 * 1.002 * np.sign(cos(a)) * abs(cos(a)) ** 0.18, -0.54 + 0.421 * np.sign(sin(a)) * abs(sin(a)) ** 0.18, 0) for a in np.linspace(0, 2 * pi, 81)], 0.014, INK, n=6)
    for x in (-0.3, 0.3):
        k.box(x * w, -0.54, 0, 0.1, 0.862, 0.44, DARKWOOD)
        for s in (-1, 1):
            k.box(x * w + 0.043 * s, -0.54, 0, 0.008, 0.864, 0.442, shade(DARKWOOD, 0.35))
        k.box(x * w, -0.32, 0.225, 0.16, 0.13, 0.02, GOLD, SHINY)
        k.box(x * w, -0.32, 0.235, 0.09, 0.07, 0.02, DARKWOOD)
        k.rod((x * w, -0.33, 0.245), (x * w, -0.24, 0.245), 0.01, GOLD, SHINY, 6)
        for i in range(3):
            k.ball(x * w, -0.5 - 0.09 * i, 0.223, (0.012, 0.012, 0.005), INK, n=6, rows=5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.soft(sx * (w / 2 - 0.07), -0.54 + sy * 0.35, 0, 0.17, 0.17, 0.44, shade(DARKWOOD, 0.1), e=0.3, n=17, rows=9)
            _bolts(k, [(sx * (w / 2 - 0.07), -0.54 + sy * 0.35, 0.222)], 0.016, GOLD)
    for x, y, c, a in ((0.0, -0.45, CREAM, 0.15), (0.06, -0.72, TEAL, -0.2)):  # travel stickers
        k.box(x, y, 0.213, 0.26, 0.18, 0.006, c, R=roll(a))
        k.ball(x, y, 0.217, (0.055, 0.055, 0.004), RED if c == CREAM else GOLD, n=15, rows=6)


@prop("hand", text="БАЗАР")
def bag(k, colour=GOLD, text=None, kind=None):
    """A shopping bag that hangs from the hand, 1.2 tall."""
    dark = shade(colour, -0.3)
    for z in (-0.12, 0.12):
        k.path([(-0.2, -0.46, z), (-0.17, -0.2, 0.7 * z), (-0.05, -0.02, z * 0.3), (0.05, -0.02, z * 0.3), (0.17, -0.2, 0.7 * z), (0.2, -0.46, z)], 0.02, dark, CLOTH, n=8, bend=True)
    a = np.linspace(0, 2 * pi, 57)
    c, s = np.cos(a), np.sin(a)
    rows = []
    for u in np.linspace(0, 1, 15):  # a square bottom, a softer mouth, folds between them
        e = 0.3 + 0.25 * u
        x, z = 0.4 * np.sign(c) * np.abs(c) ** e, 0.18 * np.sign(s) * np.abs(s) ** e
        f = 1 + 0.035 * np.sin(5 * a + 5 * u) * np.sin(pi * u)
        y = -1.18 + 0.79 * u + (0.02 * np.cos(2 * a) if u == 1 else 0)
        rows.append(np.stack((x * f * (1 - 0.06 * u), np.broadcast_to(y, a.shape), z * f * (1 - 0.1 * u)), 1))
    k.sheet(rows, colour, CLOTH)
    k.box(0, -1.175, 0, 0.76, 0.02, 0.33, dark)
    k.sheet([rows[-1] + V(0, 0.004, 0), rows[-1] * V(1.02, 1, 1.04) - V(0, 0.07, 0)], shade(colour, 0.25), CLOTH)
    for z in (-1, 1):
        for x in (-0.2, 0.2):
            k.box(x, -0.47, 0.172 * z, 0.09, 0.11, 0.012, dark)
    if text:
        k.box(0, -0.8, 0.178, 0.68, 0.34, 0.012, shade(colour, 0.3))
        k.label(0, -0.8, 0.19, 0.62, 0.28, text, shade(colour, 0.3))
    if kind:
        heap(k, kind, 0.6, 0.25, -0.46, 1)


@prop("hand", s=1.5)
def camera(k, flash=0.0):
    """The lens looks to +Z."""
    k.soft(0, 0.1, 0, 0.5, 0.32, 0.17, "#3a3744", CLOTH, e=0.2, n=33, rows=13)
    for y, h in ((0.235, 0.07), (-0.035, 0.05)):
        k.soft(0, y, 0, 0.505, h, 0.175, "#c9ccd6", SHINY, e=0.2, n=33, rows=9)
    k.soft(-0.2, 0.09, 0.07, 0.1, 0.24, 0.09, INK, CLOTH, e=0.4)
    k.turn(0.02, 0.09, 0.08, [0.135, 0.14, 0.14, 0.12, 0.12, 0.115, 0.115, 0.1, 0.09, 0.001], [0, 0.0, 0.035, 0.04, 0.06, 0.06, 0.13, 0.13, 0.1, 0.09], IRON, SHINY, R=tilt(pi / 2), n=33)
    for i in range(24):
        a = i * pi / 12
        k.box(0.02 + 0.141 * cos(a), 0.09 + 0.141 * sin(a), 0.1, 0.012, 0.008, 0.026, INK, R=roll(a))
    k.ball(0.02, 0.09, 0.175, (0.092, 0.092, 0.03), "#4a5ab0", GLASS)
    k.ball(-0.012, 0.122, 0.2, (0.02, 0.014, 0.006), "#ffffff", GLOW, n=9, rows=6)
    k.soft(0.02, 0.31, 0, 0.17, 0.11, 0.14, "#c9ccd6", SHINY, e=0.35)
    k.box(0.02, 0.315, 0.067, 0.12, 0.06, 0.02, "#fff6d8", GLOW if flash > 0 else SHINY)
    k.can(-0.18, 0.265, 0, 0.03, 0.03, RED, SHINY, n=15)
    k.can(0.18, 0.265, 0, 0.045, 0.035, "#8f939f", SHINY, n=19)
    for s in (-1, 1):
        k.path([(0.25 * s, 0.22, 0), (0.33 * s, 0.1, -0.04), (0.28 * s, -0.12, -0.08), (0.1 * s, -0.24, -0.08), (0, -0.26, -0.08)], 0.014, DARKWOOD, n=6, bend=True)


@prop("hand", s=1.5)
def magnifier(k):
    k.turn(0, -0.2, 0, [0.001, 0.03, 0.042, 0.036, 0.046, 0.036, 0.03, 0.03], [0, 0, 0.03, 0.12, 0.25, 0.38, 0.43, 0.45], DARKWOOD, n=19)
    k.turn(0, 0.22, 0, [0.034, 0.045, 0.045, 0.026, 0.024], [0, 0, 0.035, 0.045, 0.09], GOLD, SHINY, n=19)
    a = np.linspace(0, 2 * pi, 41)
    for z, r, t in ((0, 0.215, 0.028), (0.018, 0.205, 0.014), (-0.018, 0.205, 0.014)):
        k.path([(r * cos(b), 0.52 + r * sin(b), z) for b in a], t, GOLD, SHINY, n=9)
    k.ball(0, 0.52, 0, (0.2, 0.2, 0.03), "#bfe3f2", GLASS)
    k.path([(0.14 * cos(b), 0.52 + 0.14 * sin(b), 0.024) for b in np.linspace(1.9, 2.9, 9)], [0.002, 0.007, 0.01, 0.012, 0.012, 0.012, 0.01, 0.007, 0.002], "#ffffff", GLOW, n=6)


@prop("hand", s=1.5)
def hammer(k):
    k.turn(0, -0.17, 0, [0.001, 0.045, 0.05, 0.04, 0.036, 0.034, 0.034], [0, 0, 0.04, 0.2, 0.4, 0.7, 0.98], WOOD, n=17, depth=1.25)
    for i in range(5):
        k.turn(0, -0.12 + 0.05 * i, 0, [0.046, 0.053, 0.046], [0, 0.018, 0.036], RED, n=17, depth=1.25)
    k.box(0, 0.79, 0, 0.13, 0.15, 0.14, "#8f939f", SHINY)
    k.turn(0.05, 0.79, 0, [0.055, 0.045, 0.045, 0.085, 0.09, 0.08, 0.001], [0, 0.03, 0.07, 0.09, 0.17, 0.185, 0.185], "#8f939f", SHINY, R=roll(-pi / 2), n=21)
    for z in (-1, 1):  # the claw
        k.path([(-0.05, 0.81, 0.03 * z), (-0.15, 0.82, 0.04 * z), (-0.25, 0.76, 0.05 * z), (-0.31, 0.67, 0.055 * z)], [0.05, 0.036, 0.028, 0.012], "#8f939f", SHINY, bend=True)
    k.box(0, 0.872, 0, 0.05, 0.012, 0.07, WOOD)


@prop("hand")
def broom(k):
    """The brush is below the hand by 1.6."""
    k.rod((0, 0.9, 0), (0, -1.1, 0), 0.036, WOOD, n=15)
    k.ball(0, 0.92, 0, 0.045, RED, SHINY, n=13, rows=9)
    k.path([(0, 0.92, 0), (0.04, 1.02, 0), (0, 1.09, 0), (-0.04, 1.02, 0), (0, 0.92, 0)], 0.009, CREAM, n=5, bend=True)
    straw = "#e2bd5c"
    k.turn(0, -1.63, 0, [0.38, 0.33, 0.12, 0.05], [0, 0.18, 0.46, 0.6], shade(straw, -0.25), CLOTH, depth=0.42)
    g = np.random.default_rng(3)
    for i in range(130):
        a, r = i * 2.4, 0.15 + 0.85 * ((i + 0.5) / 130) ** 0.5
        x, z = r * cos(a), r * sin(a)
        L = -1.65 + g.uniform(-0.05, 0.05)
        k.path([(0.05 * x, -1.05, 0.035 * z), (0.17 * x, -1.24, 0.08 * z), (0.36 * x, -1.42, 0.16 * z), (0.43 * x, L, 0.19 * z)], [0.011, 0.012, 0.012, 0.007], shade(straw, 0.05 * float(g.integers(-4, 5))), n=4)
    for y, w in ((-1.16, 0.13), (-1.28, 0.23)):
        k.turn(0, y, 0, [w, w + 0.02, w + 0.02, w], [0, 0.0, 0.045, 0.045], RED, CLOTH, depth=0.55)
    k.turn(0, -1.1, 0, [0.07, 0.05, 0.04], [0, 0.06, 0.12], IRON, SHINY, n=17)


@prop("hand")
def bucket(k, colour="#8f939f", fill=None):
    """Hangs from the hand, 0.95 tall."""
    k.path([(0.37 * cos(a), -0.42 + 0.42 * sin(a), 0) for a in np.linspace(0, pi, 21)], 0.018, IRON, SHINY, n=8)
    k.rod((-0.09, 0, 0), (0.09, 0, 0), 0.035, DARKWOOD)
    k.turn(0, -0.98, 0, [0.001, 0.26, 0.275, 0.29, 0.3, 0.315, 0.325, 0.37, 0.35, 0.26, 0.001], [0.03, 0.0, 0.0, 0.18, 0.2, 0.2, 0.38, 0.57, 0.57, 0.08 if fill is None else 0.47, 0.08 if fill is None else 0.47], colour, SHINY, n=41)
    k.path([(0.372 * cos(a), -0.41, 0.372 * sin(a)) for a in np.linspace(0, 2 * pi, 41)], 0.018, shade(colour, 0.25), SHINY, n=7)
    for s in (-1, 1):
        k.soft(0.35 * s, -0.47, 0, 0.05, 0.13, 0.11, shade(colour, -0.2), SHINY, e=0.5, n=13, rows=9)
        for z in (-0.028, 0.028):
            k.ball(0.378 * s, -0.5, z, 0.012, IRON, SHINY, n=7, rows=5)
    if fill:
        k.can(0, -0.5, 0, 0.34, 0.02, fill, WATER)


@prop("hand")
def guitar(k, colour="#d98a3c"):
    """The neck points to +X, the strings to +Z; the grip is where the right hand plays."""

    def outline(q):
        """The figure of eight, q shrinks it."""
        a = np.linspace(0, 2 * pi, 65)
        x = -0.04 + 0.66 * np.cos(a)
        w = np.interp(x, np.linspace(-0.7, 0.62, 12), [0.0, 0.33, 0.45, 0.48, 0.45, 0.36, 0.285, 0.29, 0.34, 0.355, 0.28, 0.0])
        s = np.sin(a)
        y = np.sign(s) * np.minimum(w, np.abs(s) * 0.9) * 1.0
        return np.stack((-0.04 + (x + 0.04) * q, y * q), 1)

    o = outline(1.0)
    side = shade(colour, -0.4)
    ring = lambda p, z: np.c_[p, np.full(len(p), z)]
    k.sheet([ring(o, -0.1), ring(o, 0.1)], side, CLOTH)
    for z, c in ((-0.1, side), (0.1, colour)):
        k.sheet([ring(outline(q), z + 0.012 * (1 - q) * np.sign(z)) for q in (1.0, 0.85, 0.6, 0.3, 0.01)], c, SHINY if z > 0 else CLOTH)
        k.path(ring(o, z), 0.013, CREAM, n=6)
    k.turn(0.12, 0, 0.1, [0.001, 0.115, 0.115, 0.001], [0, 0, 0.012, 0.012], INK, R=tilt(pi / 2), n=33)
    for r, c in ((0.125, DARKWOOD), (0.145, CREAM), (0.16, DARKWOOD)):
        _ring(k, 0.12, 0, 0.11, r, 0.008, c, n=33)
    k.soft(1.0, 0, 0.05, 1.35, 0.12, 0.1, DARKWOOD, e=0.4)
    k.box(0.93, 0, 0.115, 1.5, 0.125, 0.03, shade(DARKWOOD, -0.4))
    for i in range(14):
        x = 1.68 - 1.35 * (1 - 0.943 ** (i + 1)) / (1 - 0.943**15) * 1.0
        k.rod((x, -0.06, 0.132), (x, 0.06, 0.132), 0.006, "#c9ccd6", SHINY, 5)
        if i in (3, 5, 7, 11):
            k.ball(x + 0.035, 0, 0.13, (0.014, 0.014, 0.004), CREAM, n=8, rows=5)
    k.box(1.7, 0, 0.13, 0.025, 0.13, 0.03, CREAM)
    k.box(1.88, 0, 0.055, 0.34, 0.21, 0.05, DARKWOOD, R=rot(0.12))
    for s in (-1, 1):
        for i in range(3):
            x = 1.79 + 0.09 * i
            k.can(x, 0.06 * s, 0.07, 0.013, 0.03, GOLD, SHINY, R=tilt(pi / 2), n=9)
            k.rod((x, 0.1 * s, 0.05), (x, 0.14 * s, 0.05), 0.01, GOLD, SHINY, 6)
            k.ball(x, 0.16 * s, 0.05, (0.028, 0.024, 0.014), CREAM, SHINY, n=9, rows=7)
    k.box(-0.4, 0, 0.12, 0.08, 0.34, 0.03, DARKWOOD)
    k.box(-0.385, 0, 0.138, 0.018, 0.2, 0.02, CREAM)
    for i in range(6):
        y = -0.045 + 0.018 * i
        k.rod((-0.4, 1.3 * y, 0.142), (1.7, y, 0.145), 0.0035, "#e6e2d4", n=4)
        k.rod((1.7, y, 0.145), (1.79 + 0.09 * (i % 3), 0.06 * (-1 if i < 3 else 1), 0.095), 0.003, "#e6e2d4", n=4)
        k.ball(-0.415, 1.3 * y, 0.14, 0.01, CREAM, n=7, rows=5)
    k.ball(-0.71, 0, 0, 0.025, CREAM, n=9, rows=7)


@prop("hand")
def bottle(k, colour="#4f9a6a", label=None):
    """Stands on its place."""
    k.turn(0, 0, 0, [0.001, 0.1, 0.14, 0.15, 0.15, 0.13, 0.065, 0.05, 0.05, 0.062, 0.062, 0.05], [0.02, 0.0, 0.0, 0.03, 0.42, 0.5, 0.6, 0.66, 0.74, 0.745, 0.775, 0.78], colour, GLASS, n=33)
    k.turn(0, 0.74, 0, [0.045, 0.045, 0.052, 0.05, 0.001], [0, 0.05, 0.06, 0.11, 0.115], "#c9a46a", n=17)
    c = label or CREAM
    k.turn(0, 0.12, 0, [0.151, 0.154, 0.154, 0.151], [0, 0.0, 0.24, 0.24], c, n=33)
    for y in (0.14, 0.33):
        k.turn(0, y, 0, [0.155, 0.156, 0.155], [0, 0.007, 0.014], RED if c != RED else GOLD, n=33)
    k.ball(0, 0.24, 0.153, (0.05, 0.05, 0.006), GOLD, n=15, rows=7)
    for i in range(3):
        k.ball(0.022 * cos(2.1 * i + 0.5), 0.24 + 0.022 * sin(2.1 * i + 0.5), 0.158, (0.016, 0.016, 0.005), "#8d63c9", n=8, rows=6)
    k.turn(0, 0.62, 0, [0.055, 0.06, 0.054], [0, 0.02, 0.06], RED if c != RED else GOLD, n=21)
    k.path([(-0.125, 0.06, 0.085), (-0.125, 0.1, 0.085)], 0.006, "#ffffff", GLOW, n=5)


@prop("hand", s=2)
def jar(k, colour=RED, lid=GOLD):
    """Jam or pickles, stands on its place."""
    k.turn(0, 0, 0, [0.001, 0.16, 0.185, 0.19, 0.19, 0.16, 0.15], [0, 0, 0.02, 0.05, 0.29, 0.35, 0.37], colour, SHINY, n=33)
    a = np.linspace(0, 2 * pi, 65)
    # A cloth cap tied with string over the lid.
    rows = [np.stack((r * (1 + f * np.sin(12 * a)) * np.cos(a), np.full(65, y) + 0.4 * f * np.cos(12 * a) * 0.2, r * (1 + f * np.sin(12 * a)) * np.sin(a)), 1) for r, y, f in ((0.001, 0.452, 0), (0.1, 0.45, 0), (0.162, 0.435, 0), (0.17, 0.4, 0.015), (0.165, 0.375, 0.03), (0.2, 0.35, 0.06), (0.235, 0.31, 0.08))]
    k.sheet(rows[::-1], lid, CLOTH)
    k.path([(0.174 * cos(b), 0.378, 0.174 * sin(b)) for b in np.linspace(0, 2 * pi, 33)], 0.009, CREAM, n=5)
    for s in (-1, 1):
        k.path([(0, 0.378, 0.178), (0.06 * s, 0.41, 0.2), (0.085 * s, 0.37, 0.215), (0, 0.378, 0.18)], 0.006, CREAM, n=5, bend=True)
        k.path([(0, 0.378, 0.178), (0.05 * s, 0.31, 0.235)], 0.006, CREAM, n=5)
    b = np.linspace(-0.62, 0.62, 13)
    k.sheet([[(0.194 * sin(q), y, 0.194 * cos(q)) for q in b] for y in (0.25, 0.09)][::-1], CREAM, CLOTH)
    k.ball(0, 0.17, 0.195, (0.045, 0.045, 0.008), colour, n=13, rows=7)
    k.path([(0, 0.21, 0.197), (0.015, 0.235, 0.197)], 0.005, GREEN, n=5)


@prop("hand", s=1.5)
def pot(k, colour=BLUE, lid=True):
    k.turn(0, 0, 0, [0.001, 0.33, 0.37, 0.385, 0.385, 0.4, 0.4, 0.365, 0.35, 0.001], [0, 0, 0.03, 0.08, 0.42, 0.43, 0.455, 0.455, 0.08, 0.08], colour, SHINY, n=41)
    k.turn(0, 0.02, 0, [0.36, 0.378], [0, 0.03], INK, n=41)
    for i in range(16):  # a painted belt of flowers
        a = i * pi / 8
        x, z = 0.386 * sin(a), 0.386 * cos(a)
        k.ball(x, 0.24, z, (0.035, 0.035, 0.008), CREAM if i % 2 else shade(colour, 0.55), R=rot(a), n=9, rows=6)
    for s in (-1, 1):
        k.path([(0.375 * s, 0.36, -0.1), (0.47 * s, 0.375, -0.08), (0.49 * s, 0.38, 0), (0.47 * s, 0.375, 0.08), (0.375 * s, 0.36, 0.1)], 0.024, INK, SHINY, n=9, bend=True)
        for z in (-0.1, 0.1):
            k.ball(0.38 * s, 0.36, z, (0.02, 0.035, 0.035), INK, n=9, rows=7)
    if lid:
        k.turn(0, 0.45, 0, [0.4, 0.405, 0.37, 0.24, 0.1, 0.001], [0, 0.015, 0.045, 0.1, 0.125, 0.13], shade(colour, 0.15), SHINY, n=41)
        k.turn(0, 0.57, 0, [0.03, 0.025, 0.06, 0.065, 0.04, 0.001], [0, 0.03, 0.05, 0.075, 0.1, 0.105], INK, SHINY, n=19)


@prop("hand")
def pan(k):
    """The handle is the grip, the pan is toward +X."""
    k.path([(-0.16, 0.01, 0), (0, 0, 0), (0.2, -0.01, 0), (0.32, 0.0, 0)], [0.035, 0.038, 0.03, 0.026], DARKWOOD, n=13, bend=True)
    k.rod((0.3, 0, 0), (0.44, 0.02, 0), 0.02, "#8f939f", SHINY)
    _ring(k.sub(-0.19, 0.012, 0, R=tilt(pi / 2)), 0, 0, 0, 0.03, 0.009, "#8f939f", SHINY, 13)
    k.turn(0.78, -0.05, 0, [0.001, 0.31, 0.34, 0.385, 0.39, 0.365, 0.325, 0.001], [0, 0, 0.015, 0.105, 0.115, 0.112, 0.028, 0.028], "#3a3744", SHINY, n=41)
    for z in (-0.03, 0.03):
        k.ball(0.425, 0.035, z, 0.013, "#c9ccd6", SHINY, n=7, rows=5)
    k.ball(0.8, -0.018, 0.02, (0.2, 0.014, 0.17), "#fffaf0", SHINY, n=29, rows=9)  # a fried egg
    k.ball(0.68, -0.019, -0.09, (0.11, 0.012, 0.1), "#fffaf0", SHINY, n=21, rows=9)
    k.ball(0.8, -0.002, 0.03, (0.075, 0.04, 0.075), "#f7b52c", SHINY)


@prop("hand", s=1.5)
def alarm_clock(k, hour=7.0, t=0.0, ring=False, colour=RED):
    """Stands on its place; ring=True shakes it with t."""
    q = k.sub(0.02 * sin(60 * t) * ring, 0, 0, R=roll(0.12 * sin(47 * t) * ring))
    clock(q.m, q.at(0, 0.4, -0.06), float(np.arctan2(q.R[0, 2], q.R[2, 2])), q.s, hour=hour, r=0.3, colour=colour)
    q.turn(0, 0.4, -0.16, [0.001, 0.2, 0.28, 0.3], [0, 0.0, 0.03, 0.12], colour, SHINY, R=tilt(pi / 2), n=33)
    for s in (-1, 1):
        g = q.sub(0.17 * s, 0.7, -0.05, R=roll(-0.5 * s))
        g.turn(0, 0, 0, [0.125, 0.125, 0.1, 0.05, 0.001], [-0.02, 0.0, 0.06, 0.095, 0.1], GOLD, SHINY, n=25)
        g.rod((0, -0.08, 0), (0, 0.12, 0), 0.012, IRON, SHINY, 7)
        g.ball(0, 0.125, 0, 0.02, IRON, SHINY, n=9, rows=7)
        q.path([(0.13 * s, 0.17, -0.05), (0.18 * s, 0.08, -0.05), (0.22 * s, 0.015, -0.05)], [0.035, 0.026, 0.03], IRON, SHINY, bend=True)
        q.path([(0.05 * s, 0.72, -0.06), (0.06 * s, 0.86, -0.06), (0, 0.9, -0.06)], 0.014, IRON, SHINY, n=7, bend=True)
    q.rod((0, 0.7, -0.05), (0, 0.78, -0.05), 0.01, IRON, n=6)
    q.rod((-0.035, 0.785, -0.05), (0.035, 0.785, -0.05), 0.022, IRON, SHINY)
    q.can(0.1, 0.4, -0.19, 0.03, 0.04, GOLD, SHINY, R=tilt(-pi / 2), n=13)


@prop("hand")
def megaphone(k, colour=RED):
    """Speaks toward +X."""
    R = roll(-pi / 2)
    k.turn(0.05, 0.12, 0, [0.001, 0.085, 0.09, 0.075, 0.09, 0.13, 0.21, 0.42, 0.4, 0.19, 0.1], [-0.31, -0.31, -0.27, -0.2, -0.02, 0.1, 0.35, 0.72, 0.71, 0.33, 0.2], CREAM, SHINY, R=R, n=41)
    k.turn(0.73, 0.12, 0, [0.4, 0.44, 0.45, 0.44, 0.4], [0, 0.01, 0.035, 0.06, 0.06], colour, SHINY, R=R, n=41)
    k.turn(0.05, 0.12, 0, [0.135, 0.17, 0.18, 0.15], [0.08, 0.09, 0.2, 0.2], colour, SHINY, R=R, n=33)
    k.turn(0.35, 0.12, 0, [0.001, 0.08, 0.07, 0.001], [0, 0, 0.12, 0.17], colour, SHINY, R=R, n=21)
    k.turn(-0.26, 0.12, 0, [0.09, 0.115, 0.115, 0.09], [0, 0, 0.05, 0.05], INK, R=R, n=21)
    k.path([(0.02, 0.05, 0), (0.0, -0.08, 0), (-0.04, -0.23, 0)], [0.045, 0.05, 0.045], INK, bend=True)
    k.path([(0.06, 0.0, 0), (0.12, -0.05, 0), (0.09, -0.12, 0), (0.02, -0.13, 0)], 0.014, INK, n=7, bend=True)
    k.box(0.05, -0.05, 0, 0.03, 0.06, 0.03, colour)
    k.path([(-0.15, 0.03, 0), (-0.2, -0.25, 0.05), (0.0, -0.45, 0.06), (0.2, -0.25, 0.05), (0.2, 0.0, 0)], 0.014, colour, CLOTH, n=6, bend=True)


@prop("hand", colours=(BLUE, GOLD))
def flag(k, colours=("#2f6fd0", "#f7cf2e"), t=0.0, w=1.7, h=1.1, pole=2.6):
    """Waves with t. The pole goes up from the grip."""
    k.rod((0, -0.4, 0), (0, pole, 0), 0.036, WOOD, n=15)
    k.turn(0, pole - 0.02, 0, [0.04, 0.06, 0.06, 0.035, 0.05, 0.001], [0, 0, 0.05, 0.07, 0.12, 0.27], GOLD, SHINY, n=17)
    for y in (pole - 0.1, pole - h - 0.05):
        k.turn(0, y, 0, [0.036, 0.052, 0.036], [0, 0.02, 0.04], CREAM, n=13)
    u = np.linspace(0, 1, 41)
    n = len(colours)
    wave = lambda v: np.stack((0.04 + w * u * (1 - 0.02 * np.cos(9 * u - 6 * t)), pole - 0.08 - h * v + 0.05 * u * np.sin(6 * u - 5 * t), 0.2 * u**0.8 * np.sin(8 * u - 6 * t + 0.7 * v) + 0.03 * u * np.sin(17 * u - 8 * t + 3 * v)), 1)
    for i, c in enumerate(colours):
        k.sheet([wave((i + j) / n) for j in np.linspace(0, 1, 7)], c, CLOTH)
    for v, i in ((0.0, 0), (1.0, -1)):
        k.path(wave(v), 0.012, shade(colours[i], -0.25), CLOTH, n=5)
    k.path([wave(v)[-1] for v in np.linspace(0, 1, 9)], 0.012, shade(colours[-1], -0.25), CLOTH, n=5)


@prop("hand", text="ТАК!")
def placard(k, text="ТАК!", colour=CREAM, w=1.6):
    """A sign on a stick; the board is above the hand."""
    k.box(0, 0.55, 0, 0.09, 1.95, 0.06, WOOD)
    k.box(0, 1.5, 0.05, w, 0.9, 0.05, colour)
    for s in (-1, 1):
        k.box(0, 1.5 + 0.43 * s, 0.075, w + 0.04, 0.05, 0.03, shade(colour, -0.25))
        k.box(s * w / 2, 1.5, 0.075, 0.05, 0.9, 0.03, shade(colour, -0.25))
        _bolts(k, [(0, 1.5 + 0.35 * s, 0.08)], 0.022)
        k.box(s * (w / 2 - 0.06), 1.5 + 0.4 * s, 0.085, 0.26, 0.09, 0.006, "#d9d0b0", R=roll(-0.75))
    k.label(0, 1.5, 0.085, w * 0.9, 0.7, text, colour)


@prop("hand", s=1.5)
def lightbulb(k, on=True):
    """An idea: put it over a head."""
    k.turn(0, -0.03, 0, [0.001, 0.04, 0.05, 0.05], [0, 0, 0.03, 0.05], INK, n=17)
    k.path([((0.082 + 0.004 * u) * cos(25 * u), 0.02 + 0.125 * u, (0.082 + 0.004 * u) * sin(25 * u)) for u in np.linspace(0, 1, 81)], 0.013, "#c9ccd6", SHINY, n=6)
    k.can(0, 0.01, 0, 0.08, 0.15, "#8f939f", SHINY)
    k.turn(0, 0.14, 0, [0.09, 0.1, 0.13, 0.22, 0.25, 0.2, 0.1, 0.001], [0, 0.03, 0.09, 0.2, 0.32, 0.45, 0.52, 0.54], "#ffe487", GLOW if on else GLASS, round=True, n=33)
    if on:
        k.ball(-0.09, 0.53, 0.19, (0.03, 0.055, 0.012), "#ffffff", GLOW, R=rot(-0.4) @ roll(-0.4), n=11, rows=7)
        for i in range(9):  # rays
            a = -0.6 + (pi + 1.2) * i / 8
            k.rod((0.36 * cos(a), 0.44 + 0.36 * sin(a), 0), ((0.45 + 0.05 * (i % 2)) * cos(a), 0.44 + (0.45 + 0.05 * (i % 2)) * sin(a), 0), 0.014, GOLD, GLOW, 8)


@prop("hand", s=1.5)
def trophy(k):
    k.box(0, 0.045, 0, 0.46, 0.09, 0.46, DARKWOOD)
    k.box(0, 0.13, 0, 0.38, 0.1, 0.38, DARKWOOD)
    k.box(0, 0.13, 0.192, 0.24, 0.06, 0.008, GOLD, SHINY)
    k.turn(0, 0.18, 0, [0.15, 0.15, 0.06, 0.035, 0.065, 0.035, 0.05, 0.16, 0.24, 0.265, 0.31, 0.315, 0.29, 0.22, 0.001], [0, 0.02, 0.05, 0.12, 0.16, 0.2, 0.25, 0.32, 0.42, 0.58, 0.7, 0.72, 0.72, 0.45, 0.4], GOLD, SHINY, n=41)
    k.path([(0.262 * cos(a), 0.7, 0.262 * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.012, shade(GOLD, 0.4), SHINY, n=6)
    for s in (-1, 1):
        k.path([(0.27 * s, 0.78, 0), (0.4 * s, 0.82, 0), (0.47 * s, 0.7, 0), (0.36 * s, 0.55, 0), (0.2 * s, 0.5, 0)], [0.022, 0.03, 0.03, 0.026, 0.02], GOLD, SHINY, n=11, bend=True)
        k.path([(0.4 * s, 0.82, 0), (0.45 * s, 0.88, 0), (0.41 * s, 0.9, 0)], [0.022, 0.018, 0.012], GOLD, SHINY, n=8, bend=True)
    for i in range(5):  # a star on the front
        a = i * 2 * pi / 5 + pi / 2
        k.path([(0, 0.72, 0.262), (0.075 * cos(a), 0.72 + 0.075 * sin(a), 0.268)], [0.028, 0.004], RED, SHINY, n=8)


@prop("hand", s=1.5)
def heart(k, colour=RED):
    """Floats; the place is its tip."""
    a = np.linspace(0, 2 * pi, 65)
    x, y = 0.0195 * 16 * np.sin(a) ** 3, 0.0195 * (13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)) + 0.33
    rows = [np.stack((x * q, 0.33 + (y - 0.33) * q, np.full(65, z)), 1) for q, z in ((max(0.004, cos(b)), 0.17 * sin(b)) for b in np.linspace(-pi / 2, pi / 2, 25))]
    k.sheet(rows[::-1], colour, SHINY)
    k.path([(-0.2, 0.42, 0.105), (-0.215, 0.5, 0.085), (-0.16, 0.555, 0.08)], [0.012, 0.024, 0.012], shade(colour, 0.75), GLOW, n=9, bend=True)
    k.ball(-0.1, 0.565, 0.085, (0.018, 0.016, 0.01), shade(colour, 0.75), GLOW, n=9, rows=6)


from .props_more import *  # noqa: E402,F401,F403  the second half of the catalogue; it needs the helpers above


from .props_extra import *  # noqa: E402,F401,F403  the third part
