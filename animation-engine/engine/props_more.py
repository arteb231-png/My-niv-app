"""More ready objects: transport, building work, clinic, sport, bathroom, stage, castle, fair, museum. Use them as props.NAME, like the rest."""

from math import cos, pi, sin

import numpy as np

from .core import V, roll, rot, tilt
from .kit import BRICK, CLOTH, GLASS, GLOW, PLANKS, SHINY, WATER, shade
from .props import BLUE, CREAM, DARKWOOD, GOLD, GREEN, INK, IRON, RED, TEAL, WOOD, _bolts, _ring, _wheel, prop

STEEL, GREY, RUBBER, WHITE = "#c9ccd6", "#8f939f", "#2b2733", "#f7f8fb"
FRONT, SIDE = tilt(pi / 2), roll(pi / 2)  # turn an axis from Y to +Z, to X


def _circle(r, n=25, a=0.0, b=2 * pi):
    return [(r * cos(q), r * sin(q)) for q in np.linspace(a, b, n)]


def _eye(k, x, y, z, r, side):
    """An animal's eye that looks to the side z."""
    k.ball(x, y, z, (r, 1.25 * r, 0.6 * r), WHITE, SHINY, n=13, rows=9)
    k.ball(x + 0.2 * r, y, z + 0.4 * r * side, (0.65 * r, 0.9 * r, 0.4 * r), INK, SHINY, n=11, rows=8)
    k.ball(x + 0.4 * r, y + 0.4 * r, z + 0.75 * r * side, 0.2 * r, WHITE, GLOW, n=6, rows=5)


def _castor(k, x, z, r=0.1):
    k.rod((x, 2 * r, z), (x, 3.2 * r, z), 0.3 * r, STEEL, SHINY, 8)
    k.turn(x, r, z, [0.001, r, r, 0.001], [-0.35 * r, -0.35 * r, 0.35 * r, 0.35 * r], INK, R=SIDE, n=17)
    k.turn(x, r, z, [0.001, 0.4 * r, 0.4 * r, 0.001], [-0.45 * r, -0.45 * r, 0.45 * r, 0.45 * r], STEEL, SHINY, R=SIDE, n=11)


# ---------- street ----------
@prop("street")
def motorbike(k, colour=RED):
    """Looks to +X, 3.6 long, on its stand."""
    dark = shade(colour, -0.3)
    for x in (-1.25, 1.3):
        q = k.sub(x, 0, 0, pi / 2)
        _wheel(q, 0, 0.55, 0, 0.55, 0.24, STEEL)
        q.turn(0, 0.55, 0, [0.001, 0.24, 0.24, 0.001], [0.12, 0.12, 0.15, 0.15], GREY, SHINY, R=SIDE, n=25)
    for z in (-0.17, 0.17):
        k.path([(1.3, 0.55, z), (1.05, 1.25, z), (0.86, 1.72, z)], 0.045, STEEL, SHINY, n=9)
        k.path([(-1.25, 0.55, z), (-0.6, 0.62, z)], 0.045, IRON, SHINY)
        k.rod((-1.15, 0.65, z), (-0.85, 1.25, z), 0.05, GOLD, SHINY)
        for i in range(7):
            k.can(-1.12 + 0.036 * i, 0.72 + 0.072 * i, z, 0.075, 0.02, INK, n=11)
    k.path([(-0.95, 1.2, 0), (0.3, 1.32, 0), (0.86, 1.6, 0)], 0.07, INK)
    k.path([(0.8, 1.45, 0), (0.45, 0.5, 0), (-0.5, 0.45, 0), (-0.75, 1.2, 0)], 0.06, INK)
    k.soft(-0.05, 0.62, 0, 0.75, 0.42, 0.42, GREY, SHINY, e=0.4)
    for i in range(6):  # a cylinder with cooling fins
        k.can(0.14 + 0.02 * i, 0.82 + 0.065 * i, 0, 0.21, 0.035, STEEL if i % 2 else GREY, n=21)
    for s in (-1, 1):
        k.can(-0.2, 0.62, 0.19 * s, 0.17, 0.05 * s, STEEL, SHINY, R=FRONT, n=21)
        k.ball(-0.2, 0.62, 0.25 * s, (0.05, 0.05, 0.02), RED, SHINY, n=11, rows=7)
        k.rod((-0.35, 0.36, 0.2 * s), (-0.35, 0.36, 0.42 * s), 0.035, INK)
    k.path([(0.3, 0.95, 0.12), (0.52, 0.7, 0.22), (0.3, 0.38, 0.26), (-0.5, 0.42, 0.28), (-1.5, 0.62, 0.3)], [0.045, 0.045, 0.05, 0.06, 0.085], STEEL, SHINY, bend=True)
    k.soft(0.32, 1.56, 0, 0.95, 0.44, 0.44, colour, SHINY, e=0.6, n=29, rows=15)
    k.can(0.36, 1.76, 0, 0.07, 0.05, STEEL, SHINY, n=15)
    for s in (-1, 1):
        k.soft(0.35, 1.58, 0.2 * s, 0.5, 0.16, 0.05, CREAM, SHINY, e=0.6)
    k.soft(-0.6, 1.5, 0, 1.05, 0.19, 0.42, INK, CLOTH, e=0.55, n=25, rows=11)
    for i in range(4):
        k.box(-0.9 + 0.2 * i, 1.595, 0, 0.016, 0.02, 0.36, shade(INK, 0.3))
    for x, a in ((1.3, 0.25), (-1.25, 0.35)):  # mudguards
        p = np.array([(x + 0.66 * cos(q), 0.55 + 0.66 * sin(q)) for q in np.linspace(a, a + 1.9, 13)])
        k.sheet([[(u, v, z) for u, v in p] for z in (-0.14, 0, 0.14)], colour)
    k.path([(-1.2, 1.25, 0), (-1.75, 1.35, 0)], 0.04, INK)
    k.soft(-1.76, 1.32, 0, 0.1, 0.14, 0.24, "#ff5a44", GLOW, e=0.4)
    k.box(-1.8, 1.05, 0, 0.03, 0.2, 0.34, WHITE)
    k.turn(1.08, 1.52, 0, [0.001, 0.12, 0.19, 0.21, 0.2], [0, 0, 0.08, 0.2, 0.22], STEEL, SHINY, R=roll(-pi / 2), n=25)
    k.ball(1.29, 1.52, 0, (0.05, 0.17, 0.17), "#fff2b8", GLOW)
    k.path([(0.6, 1.98, -0.52), (0.82, 1.95, -0.3), (0.9, 1.8, 0), (0.82, 1.95, 0.3), (0.6, 1.98, 0.52)], 0.03, STEEL, SHINY, bend=True)
    for s in (-1, 1):
        k.rod((0.64, 1.98, 0.4 * s), (0.54, 1.98, 0.66 * s), 0.045, INK, n=11)
        k.rod((0.78, 1.95, 0.36 * s), (0.72, 2.25, 0.5 * s), 0.014, STEEL, SHINY, 6)
        k.ball(0.72, 2.3, 0.52 * s, (0.035, 0.09, 0.12), INK, SHINY, n=15, rows=9)
        k.ball(0.95, 1.55, 0.25 * s, 0.055, "#ff9a2e", SHINY, n=11, rows=8)
    k.can(0.92, 1.82, 0, 0.1, 0.05, IRON, R=roll(0.7), n=19)
    k.rod((-0.2, 0.42, -0.2), (-0.3, 0.02, -0.45), 0.03, INK)
    k.solid(0, 0, 3.6, 0.9, 1.9, name="motorbike")


@prop("street", ambulance=True)
def van(k, colour=WHITE, ambulance=False, text=None, lights=True):
    """A delivery van along X, nose at +X, 6.4 long; ambulance=True adds a red stripe, crosses and beacons."""
    stripe = RED if ambulance else BLUE
    k.soft(-0.75, 2.0, 0, 4.9, 2.9, 2.5, colour, SHINY, e=0.16, n=45, rows=19)
    k.soft(2.2, 1.25, 0, 2.0, 1.35, 2.4, colour, SHINY, e=0.3, n=33, rows=15)
    k.soft(1.65, 2.35, 0, 1.6, 1.75, 2.3, colour, SHINY, e=0.36, n=33, rows=15)
    k.soft(2.02, 2.45, 0, 1.0, 0.95, 2.0, "#31486b", GLASS, e=0.3)
    for z in (-1, 1):
        k.soft(1.62, 2.4, 1.11 * z, 0.95, 0.85, 0.1, "#31486b", GLASS, e=0.22)
        k.box(-0.35, 1.35, 1.255 * z, 5.6, 0.34, 0.03, stripe)
        k.box(-0.35, 1.1, 1.255 * z, 5.6, 0.07, 0.03, GOLD)
        for x in (1.05, 2.15, -0.35, -2.2):
            k.box(x, 1.9, 1.262 * z, 0.022, 2.1, 0.014, "#8a8f9c")
        for x in (0.88, 1.25):
            k.rod((x - 0.12, 1.72, 1.3 * z), (x + 0.12, 1.72, 1.3 * z), 0.03, INK)
        for x in (-2.1, 2.1):
            q = k.sub(x, 0, 1.05 * z, pi / 2)
            _wheel(q, 0, 0.52, 0, 0.52, 0.34)
            k.path([(x + 0.66 * a, 0.52 + 0.66 * b, 1.23 * z) for a, b in _circle(1, 13, 0.1, pi - 0.1)], 0.055, "#8a8f9c", n=8)
        k.rod((2.25, 2.05, 1.05 * z), (2.35, 2.1, 1.4 * z), 0.03, INK)
        k.soft(2.38, 2.2, 1.45 * z, 0.13, 0.42, 0.24, INK, SHINY, e=0.4)
        k.ball(3.16, 1.25, 0.88 * z, (0.09, 0.2, 0.24), "#fff2b8", GLOW)
        k.ball(3.13, 1.0, 0.92 * z, (0.09, 0.07, 0.17), "#ff9a2e", SHINY, n=13, rows=9)
        k.box(-3.2, 1.5, 1.05 * z, 0.06, 0.5, 0.2, "#ff5a44", GLOW)
        if ambulance:
            for a, b in ((0.95, 0.3), (0.3, 0.95)):
                k.box(-1.25, 2.45, 1.265 * z, a, b, 0.03, RED)
    k.soft(3.12, 0.62, 0, 0.3, 0.32, 2.4, IRON, e=0.3)
    k.soft(-3.18, 0.62, 0, 0.25, 0.3, 2.4, IRON, e=0.3)
    for i in range(4):
        k.box(3.2, 0.9 + 0.1 * i, 0, 0.05, 0.05, 1.15, INK)
    k.box(3.29, 0.62, 0, 0.02, 0.24, 0.8, WHITE)
    for z in (-0.35, 0.35):
        k.rod((2.52, 2.08, z), (2.28, 2.6, z + 0.3), 0.018, INK, n=6)
        k.box(-3.215, 2.2, 1.7 * z, 0.03, 1.0, 0.85, "#31486b", GLASS)
        k.rod((-3.25, 1.35, 0.3 * z), (-3.25, 1.9, 0.3 * z), 0.03, INK)
    k.label(-0.75 if not ambulance else 0.15, 2.45 if not ambulance else 2.75, 1.27, 2.6 if not ambulance else 1.35, 0.55 if not ambulance else 0.4, text or ("103" if ambulance else "ДОСТАВКА"), colour)
    k.box(-0.75, 0.5, 0, 5.2, 0.25, 1.9, IRON)
    if ambulance:
        k.box(1.45, 3.3, 0, 0.42, 0.1, 1.7, IRON)
        for z in (-1, 1):
            k.soft(1.45, 3.46, 0.5 * z, 0.36, 0.26, 0.7, "#3f7bff", GLOW if lights else SHINY, e=0.4)
        k.box(1.45, 3.46, 0, 0.34, 0.22, 0.24, WHITE)
    k.solid(0, 0, 6.4, 2.5, 3.4, name="van")


@prop("street")
def fuel_pump(k, colour=RED, price="58.90"):
    k.box(0, 0.1, 0, 1.7, 0.2, 1.1, "#b9b2aa")
    k.soft(0, 1.5, 0, 1.3, 2.6, 0.75, colour, SHINY, e=0.16, n=29, rows=17)
    k.box(0, 0.95, 0.38, 1.05, 1.2, 0.04, shade(colour, 0.14))
    k.box(0, 0.95, 0.4, 0.85, 1.0, 0.03, colour)
    k.box(0, 2.15, 0.38, 1.05, 0.85, 0.05, CREAM)
    for y, t in ((2.35, price), (1.98, "00.00")):
        k.box(0, y, 0.41, 0.88, 0.3, 0.03, INK, SHINY)
        k.label(0, y, 0.43, 0.76, 0.24, t, INK)
    k.soft(0, 3.05, 0, 1.45, 0.5, 0.5, CREAM, SHINY, e=0.3)
    k.label(0, 3.05, 0.255, 1.2, 0.36, "95", CREAM)
    for s, c in ((-1, GREEN), (1, INK)):
        k.box(0.72 * s, 1.75, 0.05, 0.12, 0.6, 0.4, IRON)
        k.path([(0.62 * s, 2.55, 0), (0.95 * s, 2.5, 0.1), (1.12 * s, 1.5, 0.2), (1.02 * s, 0.7, 0.25), (0.86 * s, 1.1, 0.25), (0.86 * s, 1.55, 0.2)], 0.045, INK, bend=True)
        k.soft(0.86 * s, 1.72, 0.16, 0.13, 0.42, 0.2, c, SHINY, e=0.4)
        k.path([(0.86 * s, 1.9, 0.14), (0.86 * s, 2.08, 0.1), (0.8 * s, 2.14, -0.06)], 0.035, STEEL, SHINY, bend=True)
        k.path([(0.86 * s, 1.85, 0.28), (0.86 * s, 1.68, 0.34), (0.86 * s, 1.55, 0.26)], 0.018, STEEL, n=6, bend=True)
    _bolts(k, [(x, y, 0.42) for x in (-0.38, 0.38) for y in (0.52, 1.38)])
    for i in range(3):
        k.box(-0.3 + 0.3 * i, 1.64, 0.41, 0.2, 0.12, 0.03, (GREEN, GOLD, BLUE)[i], SHINY)
    k.solid(0, 0, 1.8, 1.1, 3.3, name="fuel pump")


@prop("street")
def road_barrier(k, text=None):
    """A striped work barrier with a lamp, 2.6 wide."""
    for y in (0.75, 1.35):
        for i in range(8):
            k.box(-1.14 + 0.325 * i, y, 0, 0.325, 0.32, 0.09, RED if i % 2 else WHITE)
        for s in (-1, 1):
            k.box(0, y + 0.17 * s, 0, 2.64, 0.03, 0.12, STEEL)
    for x in (-1.05, 1.05):
        k.box(x, 0.85, -0.08, 0.12, 1.7, 0.09, IRON)
        for s in (-1, 1):
            k.rod((x, 0.7, -0.08), (x, 0.06, 0.5 * s), 0.045, IRON)
            k.soft(x, 0.07, 0.52 * s, 0.24, 0.14, 0.36, INK, e=0.5)
        for y in (0.75, 1.35):
            k.can(x, y, 0.045, 0.045, 0.03, STEEL, SHINY, R=FRONT, n=6)
        k.can(x, 1.7, -0.08, 0.1, 0.08, IRON, n=15)
        k.ball(x, 1.88, -0.08, (0.15, 0.17, 0.1), "#ffab2e", GLOW)
        _ring(k, x, 1.88, -0.08, 0.17, 0.025, INK, n=21)
    if text:
        k.box(0, 1.05, 0.06, 1.6, 0.42, 0.05, GOLD)
        k.label(0, 1.05, 0.09, 1.5, 0.34, text, GOLD)
    k.solid(0, 0, 2.6, 0.8, 1.8, name="road barrier")


@prop("street")
def dumpster(k, colour=GREEN, open=False):
    """A big waste container, 2.8 wide."""
    q = [[(-1.35 * a, y, -0.8 * b), (1.35 * a, y, -0.8 * b), (1.35 * a, y, 0.8 * b), (-1.35 * a, y, 0.8 * b), (-1.35 * a, y, -0.8 * b)] for y, a, b in ((0.3, 0.88, 0.8), (1.6, 1.0, 1.0))]
    k.sheet(q, colour, CLOTH)
    k.box(0, 0.32, 0, 2.35, 0.08, 1.25, shade(colour, -0.25))
    for z in (-0.82, 0.82):
        k.box(0, 1.6, z, 2.85, 0.14, 0.14, shade(colour, 0.12))
        for i in range(5):
            x = -1.05 + 0.525 * i
            k.box(x * 0.95, 0.95, z * 0.91, 0.11, 1.2, 0.1, shade(colour, -0.1), R=tilt(0.12 * (1 if z > 0 else -1)))
    for x in (-1, 1):
        k.box(1.38 * x, 1.6, 0, 0.12, 0.14, 1.7, shade(colour, 0.12))
        k.rod((1.42 * x, 1.25, -0.5), (1.42 * x, 1.25, 0.5), 0.06, IRON)
        for z in (-0.55, 0.55):
            _castor(k, 1.0 * x, z, 0.14)
    for x in (-0.68, 0.68):  # two lids
        a = -1.2 if open and x < 0 else -0.1
        g = k.sub(x, 1.7, -0.8, R=tilt(a))
        g.soft(0, 0.06, 0.82, 1.32, 0.12, 1.68, shade(colour, -0.3), e=0.2)
        for i in range(3):
            g.box(-0.4 + 0.4 * i, 0.13, 0.82, 0.08, 0.05, 1.4, shade(colour, -0.15))
        g.rod((-0.25, 0.1, 1.7), (0.25, 0.1, 1.7), 0.035, INK)
    k.box(0, 1.0, 0.88, 0.7, 0.5, 0.06, WHITE)
    for i in range(3):  # three arrows in a ring
        a = i * 2 * pi / 3 + 0.35
        k.path([(0.15 * cos(q), 1.0 + 0.15 * sin(q), 0.92) for q in np.linspace(a, a + 1.35, 7)], 0.026, GREEN, n=7)
        q = a + 1.35
        k.path([(0.15 * cos(q), 1.0 + 0.15 * sin(q), 0.92), (0.15 * cos(q) - 0.1 * sin(q), 1.0 + 0.15 * sin(q) + 0.1 * cos(q), 0.92)], [0.055, 0.004], GREEN, n=8)
    for x, y, z, c in ((0.9, 1.72, 0.55, INK), (0.55, 1.75, 0.3, "#5a7ea6")) if open else ():
        k.ball(x, y, z, (0.35, 0.28, 0.3), c, CLOTH)
    k.solid(0, 0, 2.9, 1.8, 1.8, name="dumpster")


@prop("street")
def atm(k, colour=BLUE):
    k.soft(0, 1.55, 0, 1.4, 3.1, 1.0, colour, SHINY, e=0.12, n=25, rows=17)
    k.box(0, 2.72, 0.5, 1.2, 0.42, 0.06, shade(colour, -0.3))
    k.label(0, 2.72, 0.54, 1.1, 0.34, "БАНКОМАТ", shade(colour, -0.3))
    k.box(0, 2.02, 0.48, 1.12, 0.8, 0.08, STEEL)
    k.box(0, 2.05, 0.53, 0.8, 0.58, 0.03, "#1d3a5a", SHINY)
    k.label(0, 2.12, 0.55, 0.7, 0.24, "ВІТАЄМО", "#1d3a5a")
    for i in range(3):
        for s in (-1, 1):
            k.box(0.47 * s, 2.22 - 0.18 * i, 0.535, 0.09, 0.09, 0.03, GREY, SHINY)
    g = k.sub(0, 1.42, 0.62, R=tilt(-0.95 + pi / 2 - 0.35))
    g.box(0, 0, -0.03, 1.12, 0.52, 0.09, STEEL)
    for i in range(12):
        g.soft(-0.36 + 0.13 * (i % 3), 0.17 - 0.11 * (i // 3), 0.03, 0.1, 0.085, 0.05, CREAM if i != 9 else RED, e=0.35, n=9, rows=6)
    g.box(0.28, 0.12, 0.025, 0.36, 0.09, 0.03, INK)
    g.box(0.28, 0.12, 0.045, 0.28, 0.025, 0.02, "#7af0a0", GLOW)
    k.box(0, 0.92, 0.5, 0.86, 0.2, 0.06, IRON)
    k.box(0, 0.92, 0.535, 0.72, 0.06, 0.02, INK)
    k.box(0, 0.93, 0.6, 0.5, 0.012, 0.2, "#7fb98a", CLOTH)
    k.box(0, 0.4, 0.5, 1.15, 0.6, 0.04, shade(colour, -0.12))
    k.can(0.42, 0.45, 0.52, 0.045, 0.03, STEEL, SHINY, R=FRONT, n=15)
    k.box(0, 3.14, 0.12, 1.5, 0.12, 1.3, shade(colour, 0.15))
    k.box(0, 3.06, 0.55, 1.1, 0.04, 0.12, "#fff4cf", GLOW)
    k.solid(0, 0, 1.4, 1.1, 3.1, name="atm")


@prop("street")
def vending_machine(k, colour=RED, text="СНЕКИ"):
    k.box(0, 1.8, -0.1, 1.9, 3.5, 1.1, shade(colour, -0.12), SHINY)
    k.box(0, 0.08, -0.1, 1.7, 0.16, 0.95, INK)
    for x in (-0.9, 0.42, 0.9):
        k.box(x, 1.85, 0.47, 0.1, 3.3, 0.16, colour, SHINY)
    for y in (0.28, 3.42):
        k.box(0, y, 0.47, 1.9, 0.3, 0.16, colour, SHINY)
    k.label(-0.2, 3.42, 0.56, 1.3, 0.26, text, colour)
    k.box(-0.24, 1.98, 0.42, 1.24, 2.6, 0.03, "#26232e")
    for j in range(5):
        y = 0.98 + 0.5 * j
        k.box(-0.24, y - 0.03, 0.5, 1.22, 0.05, 0.14, STEEL)
        for i in range(4):
            x, c = -0.7 + 0.31 * i, (RED, GOLD, TEAL, "#8d63c9", GREEN, "#f0912a")[(i + 2 * j) % 6]
            if (i + j) % 3 == 0:
                k.turn(x, y, 0.5, [0.001, 0.09, 0.1, 0.1, 0.04, 0.04, 0.001], [0, 0, 0.02, 0.2, 0.3, 0.36, 0.36], c, SHINY, n=13)
            elif (i + j) % 3 == 1:
                k.soft(x, y + 0.18, 0.5, 0.23, 0.34, 0.1, c, SHINY, e=0.5, n=13, rows=9)
                k.ball(x, y + 0.18, 0.55, (0.07, 0.07, 0.015), CREAM, n=11, rows=7)
            else:
                k.can(x, y, 0.5, 0.085, 0.26, c, SHINY, n=13)
                k.can(x, y + 0.26, 0.5, 0.07, 0.015, STEEL, SHINY, n=13)
            k.box(x, y - 0.03, 0.575, 0.12, 0.05, 0.01, CREAM)
    for x in (-0.84, 0.36):
        k.box(x, 1.98, 0.52, 0.03, 2.6, 0.03, "#fff4cf", GLOW)
    k.box(0.66, 2.0, 0.44, 0.4, 2.9, 0.12, shade(colour, -0.3))
    k.box(0.66, 2.75, 0.51, 0.32, 0.26, 0.03, INK, SHINY)
    k.label(0.66, 2.75, 0.53, 0.28, 0.18, "25", INK)
    for i in range(9):
        k.box(0.56 + 0.1 * (i % 3), 2.42 - 0.12 * (i // 3), 0.52, 0.075, 0.08, 0.04, CREAM, SHINY)
    k.box(0.66, 1.82, 0.51, 0.2, 0.05, 0.03, STEEL, SHINY)
    k.can(0.66, 1.6, 0.5, 0.06, 0.04, GOLD, SHINY, R=FRONT, n=15)
    k.box(-0.24, 0.55, 0.52, 1.1, 0.32, 0.05, INK)
    k.box(-0.24, 0.62, 0.56, 0.9, 0.12, 0.03, STEEL, SHINY, R=tilt(-0.2))
    k.solid(0, 0, 1.9, 1.2, 3.6, name="vending machine")


@prop("street")
def phone_booth(k, colour=RED):
    """A glazed booth with a telephone; the door faces +Z."""
    k.box(0, 0.1, 0, 1.7, 0.2, 1.7, shade(colour, -0.3))
    for x in (-0.76, 0.76):
        for z in (-0.76, 0.76):
            k.box(x, 2.0, z, 0.16, 3.7, 0.16, colour, SHINY)
    for q, side in ((0, 1), (pi / 2, 1), (pi, 0), (-pi / 2, 1)):
        g = k.sub(0, 0, 0, q)
        g.box(0, 0.5, 0.76, 1.4, 0.62, 0.08, colour, SHINY)
        g.box(0, 0.5, 0.81, 1.1, 0.4, 0.03, shade(colour, -0.12))
        if side:
            for i in range(3):
                g.box(-0.35 + 0.35 * i, 2.0, 0.76, 0.05, 2.4, 0.06, colour)
            for i in range(6):
                g.box(0, 0.85 + 0.47 * i, 0.76, 1.4, 0.05, 0.06, colour)
        else:
            g.box(0, 2.0, 0.74, 1.4, 2.4, 0.05, shade(colour, -0.2))
        g.box(0, 3.55, 0.78, 1.6, 0.4, 0.16, colour, SHINY)
        g.box(0, 3.55, 0.87, 1.3, 0.28, 0.02, CREAM)
        g.label(0, 3.55, 0.89, 1.2, 0.24, "ТЕЛЕФОН", CREAM)
    k.box(0, 3.82, 0, 1.75, 0.12, 1.75, shade(colour, 0.12))
    k.turn(0, 3.88, 0, [1.05, 0.85, 0.4, 0.001], [0, 0.14, 0.28, 0.32], colour, SHINY, R=rot(pi / 4), n=25)
    k.rod((0.56, 1.5, 0.84), (0.56, 2.0, 0.84), 0.035, GOLD, SHINY)
    k.box(0, 1.95, -0.6, 0.62, 0.9, 0.24, INK, SHINY)
    k.can(0.08, 1.95, -0.48, 0.17, 0.03, STEEL, SHINY, R=FRONT, n=25)
    for i in range(10):
        a = 0.6 + i * 0.52
        k.ball(0.08 + 0.115 * cos(a), 1.95 + 0.115 * sin(a), -0.445, (0.024, 0.024, 0.01), INK, n=8, rows=5)
    k.rod((-0.2, 1.75, -0.42), (-0.2, 2.2, -0.42), 0.04, RED, SHINY)
    for y in (1.75, 2.2):
        k.ball(-0.2, y, -0.4, (0.07, 0.07, 0.08), RED, SHINY, n=13, rows=9)
    k.path([(-0.2, 1.7, -0.4), (-0.25, 1.25, -0.3), (0.0, 1.15, -0.3), (0.05, 1.5, -0.46)], 0.018, IRON, n=6, bend=True)
    k.box(0, 1.35, -0.55, 1.0, 0.06, 0.35, WOOD)
    k.box(0, 3.3, 0, 0.5, 0.05, 0.5, "#fff4cf", GLOW)
    k.solid(0, 0, 1.75, 1.75, 4, name="phone booth")


# ---------- sky ----------
@prop("sky")
def airplane(k, colour=RED, t=0.0):
    """A small propeller plane that flies to +X, 6 long. The place is the ground under its wheels."""
    k.turn(-3.1, 1.6, 0, [0.001, 0.1, 0.26, 0.52, 0.66, 0.66, 0.52, 0.001], [0, 0.02, 0.8, 2.2, 3.4, 4.6, 5.4, 5.45], CREAM, SHINY, R=roll(-pi / 2), n=37, round=True)
    k.turn(0.9, 1.6, 0, [0.67, 0.68, 0.6, 0.5, 0.2, 0.001], [0, 0.5, 1.2, 1.5, 1.56, 1.56], colour, SHINY, R=roll(-pi / 2), n=37)
    for y in (0.95, 2.5):  # two wings
        k.soft(0.65, y, 0, 1.25, 0.14, 7.2, colour, SHINY, e=0.3, n=33, rows=11)
        for z in (-3.0, 3.0):
            k.box(0.65, y + 0.075, z, 1.05, 0.012, 0.5, CREAM)
    for z in (-2.3, 2.3):
        for x in (0.25, 1.05):
            k.rod((x, 0.95, z), (x, 2.5, z), 0.04, WOOD)
        k.rod((0.25, 0.98, z), (1.05, 2.48, z), 0.012, INK, n=5)
        k.rod((1.05, 0.98, z), (0.25, 2.48, z), 0.012, INK, n=5)
    for z in (-0.4, 0.4):
        k.rod((0.3, 2.1, z), (0.4, 2.5, 1.2 * z), 0.035, IRON)
        k.rod((0.95, 2.1, z), (0.95, 2.5, 1.2 * z), 0.035, IRON)
    k.soft(-2.75, 1.75, 0, 0.75, 0.09, 2.3, colour, SHINY, e=0.3)
    k.soft(-2.85, 2.2, 0, 0.75, 1.1, 0.09, colour, SHINY, e=0.35)
    for i in range(3):
        k.box(-2.85, 1.98 + 0.22 * i, 0, 0.6, 0.1, 0.1, (BLUE, GOLD, BLUE)[i])
    k.turn(-0.45, 2.06, 0, [0.42, 0.45, 0.38], [0, 0.12, 0.16], DARKWOOD, n=25)
    k.can(-0.45, 2.05, 0, 0.38, 0.08, INK)
    k.sheet([[(0.0 - 0.1 * abs(b), 2.15, 0.36 * b) for b in np.linspace(-1, 1, 9)], [(-0.18 - 0.1 * abs(b), 2.48, 0.3 * b) for b in np.linspace(-1, 1, 9)]], "#9fd4ee", CLOTH)
    k.turn(2.42, 1.6, 0, [0.16, 0.16, 0.001], [0, 0.12, 0.34], STEEL, SHINY, R=roll(-pi / 2), n=21)
    for i in range(2):
        g = k.sub(2.52, 1.6, 0, R=tilt(9 * t + 0.5 + pi * i))
        g.soft(0, 0.55, 0, 0.06, 1.05, 0.2, WOOD, e=0.6)
        g.soft(0, 0.98, 0, 0.065, 0.16, 0.19, GOLD, e=0.6)
    for i in range(7):
        a = 2 * pi * i / 7
        k.can(2.12, 1.6 + 0.5 * cos(a), 0.5 * sin(a), 0.1, 0.2, IRON, R=tilt(a), n=11)
    for z in (-0.75, 0.75):
        _wheel(k.sub(1.2, 0, z, pi / 2), 0, 0.34, 0, 0.34, 0.18, colour)
        k.rod((1.2, 0.34, z), (1.0, 1.05, 0.4 * z), 0.05, IRON)
        k.rod((1.2, 0.34, z), (0.4, 1.0, 0.4 * z), 0.035, IRON)
    k.rod((1.2, 0.34, -0.75), (1.2, 0.34, 0.75), 0.035, IRON)
    k.rod((-2.6, 1.4, 0), (-2.8, 1.0, 0), 0.04, IRON)
    k.solid(0, 0, 6, 1.6, 2.6, name="airplane")


@prop("sky")
def rocket(k, colour=RED, fire=False):
    """Stands on its fins, 7 tall."""
    k.turn(0, 0.9, 0, [0.001, 0.62, 0.85, 1.05, 1.05, 0.86, 0.5, 0.001], [0, 0, 0.7, 2.0, 3.2, 4.4, 5.4, 6.1], WHITE, SHINY, n=41, round=True)
    k.turn(0, 5.4, 0, [0.835, 0.72, 0.46, 0.001], [0, 0.35, 0.95, 1.68], colour, SHINY, n=41, round=True)
    for y, r in ((1.5, 0.85), (2.3, 1.02), (4.6, 1.02)):
        k.turn(0, y, 0, [r, r + 0.04, r + 0.04, r], [0, 0, 0.12, 0.12], colour if y != 4.6 else GOLD, SHINY, n=41)
    for i in range(3):
        g = k.sub(0, 0, 0, 2 * pi * i / 3 + pi / 6)
        p = [(0.75, 2.3), (1.35, 1.55), (1.75, 0.5), (1.7, 0.0), (1.45, 0.02), (1.2, 0.75), (0.7, 1.2)]
        for s in (-1, 1):
            g.sheet([[(x, y, 0.09 * s) for x, y in p], [(0.95, 1.4, 0.16 * s)] * 7], colour, CLOTH)
        g.path([(x, y, 0) for x, y in p[:5]], 0.1, shade(colour, -0.15), SHINY, n=9, bend=True)
        g.ball(1.58, 0.06, 0, (0.2, 0.09, 0.16), IRON)
    k.turn(0, 0.45, 0, [0.62, 0.55, 0.42, 0.5], [0, 0.05, 0.4, 0.55], IRON, SHINY, n=33)
    k.can(0, 0.47, 0, 0.5, 0.02, INK)
    for y, r in ((3.9, 0.4), (2.95, 0.27)):
        z = 0.98 if y > 3.5 else 1.03
        k.turn(0, y, z - 0.08, [r + 0.1, r + 0.1, r, r], [0, 0.14, 0.17, 0.1], GOLD, SHINY, R=FRONT, n=33)
        k.ball(0, y, z, (r, r, 0.08), "#5fb8e6", GLASS)
        k.ball(-0.35 * r, y + 0.4 * r, z + 0.07, (0.2 * r, 0.12 * r, 0.02), WHITE, GLOW, n=11, rows=7)
        for i in range(8):
            a = i * pi / 4
            k.ball((r + 0.05) * cos(a), y + (r + 0.05) * sin(a), z + 0.08, 0.022, IRON, SHINY, n=8, rows=5)
    k.box(0, 1.98, 0.98, 0.7, 0.05, 0.05, GREY)
    for i in range(16):
        a = i * pi / 8
        k.ball(1.055 * cos(a), 2.7, 1.055 * sin(a), 0.025, GREY, SHINY, n=7, rows=5)
    k.rod((0, 7.0, 0), (0, 7.5, 0), 0.02, IRON)
    k.ball(0, 7.52, 0, 0.07, GOLD, GLOW, n=13, rows=9)
    if fire:
        k.turn(0, 0.5, 0, [0.42, 0.6, 0.4, 0.001], [0, -0.5, -1.3, -2.4], "#ff8a2e", GLOW, n=25, round=True)
        k.turn(0, 0.5, 0, [0.3, 0.38, 0.2, 0.001], [0.02, -0.4, -0.9, -1.6], "#ffe27a", GLOW, n=25, round=True)
    k.solid(0, 0, 2.6, 2.6, 7, name="rocket")


@prop("sky")
def air_balloon(k, colours=(RED, GOLD, CREAM), text=None):
    """A hot air balloon with a basket, 9 tall; people fit in the basket (its floor is at 0.15)."""
    n = 12
    u = np.linspace(0, 1, 15)
    r = 0.42 + 2.4 * np.sin(pi * u**1.6 * 0.96) ** 0.75 * (1 - 0.14 * u**8)
    r[-1] = 0.3
    y = 3.3 + 5.9 * u
    for i in range(n):  # swelling panels
        a = np.linspace(0, 2 * pi / n, 7) + 2 * pi * i / n
        puff = 1 + 0.035 * np.sin(np.linspace(0, pi, 7))
        q = np.stack((r[:, None] * puff * np.cos(a), np.repeat(y[:, None], 7, 1), r[:, None] * puff * np.sin(a)), 2)
        k.sheet(q[::-1], colours[i % len(colours)], CLOTH)
        b = 2 * pi * i / n
        k.path([(r_ * cos(b), y_, r_ * sin(b)) for r_, y_ in zip(r[::2], y[::2])], 0.022, shade(colours[0], -0.35), n=5)
    k.can(0, 9.16, 0, 0.35, 0.1, colours[0], n=25)
    k.path([(0.44 * a, 3.3, 0.44 * b) for a, b in _circle(1)], 0.04, IRON, n=7)
    for x in (-0.6, 0.6):
        for z in (-0.6, 0.6):
            k.rod((x, 1.3, z), (0.5 * x, 3.3, 0.5 * z), 0.022, WOOD, n=6)
            k.ball(x, 1.34, z, 0.07, DARKWOOD, n=11, rows=8)
    k.can(0, 2.3, 0, 0.13, 0.35, STEEL, SHINY)
    k.turn(0, 2.7, 0, [0.09, 0.15, 0.08, 0.001], [0, 0.15, 0.45, 0.75], "#ffb23e", GLOW, n=17, round=True)
    k.rod((-0.5, 2.3, 0), (0.5, 2.3, 0), 0.025, IRON)
    k.box(0, 0.1, 0, 1.4, 0.12, 1.4, DARKWOOD)
    for j in range(7):  # a woven basket
        for q in range(4):
            g = k.sub(0, 0.24 + 0.15 * j, 0, q * pi / 2)
            for i in range(6):
                g.soft(-0.58 + 0.233 * i, 0, 0.68 + 0.02 * (-1) ** (i + j), 0.25, 0.14, 0.07, shade(WOOD, 0.08 * (-1) ** (i + j)), e=0.5, n=9, rows=5)
    k.path([(0.72, 1.3, 0.72), (-0.72, 1.3, 0.72), (-0.72, 1.3, -0.72), (0.72, 1.3, -0.72), (0.72, 1.3, 0.72)], 0.07, DARKWOOD)
    for i in range(6):
        a = i * pi / 3 + 0.4
        x, z = (0.78, 0.5 * sin(5 * i)) if i % 2 else (-0.78, 0.5 * cos(3 * i))
        k.rod((x, 1.2, z), (x, 0.85, z), 0.012, CREAM, n=5)
        k.ball(x, 0.72, z, (0.1, 0.16, 0.12), "#d9b87a", CLOTH, n=13, rows=9)
    if text:
        k.box(0, 0.75, 0.75, 1.1, 0.4, 0.04, CREAM)
        k.label(0, 0.75, 0.78, 1.0, 0.32, text, CREAM)
    k.solid(0, 0, 1.6, 1.6, 1.4, name="balloon basket")


@prop("sky")
def ufo(k, colour="#8fd36a", beam=False, t=0.0):
    """A flying saucer 5 wide that hovers with its bottom at the place."""
    k.turn(0, 0, 0, [0.001, 0.8, 1.4, 2.45, 2.55, 2.45, 1.3, 1.1], [0, 0.02, 0.25, 0.75, 0.86, 0.95, 1.3, 1.32], STEEL, SHINY, n=49)
    k.turn(0, 0.8, 0, [2.5, 2.62, 2.62, 2.5], [0, 0, 0.12, 0.12], IRON, SHINY, n=49)
    k.turn(0, 1.28, 0, [1.12, 1.18, 1.18, 1.05], [0, 0, 0.12, 0.14], GOLD, SHINY, n=41)
    k.turn(0, 1.35, 0, [1.02, 0.98, 0.75, 0.4, 0.001], [0, 0.35, 0.78, 1.0, 1.08], "#6fc3dd", GLASS, n=41, round=True)
    for i in range(14):
        a = 2 * pi * i / 14
        k.ball(1.95 * cos(a), 1.1, 1.95 * sin(a), 0.12, (colour, GOLD, "#ff7a6a")[(i + int(4 * t)) % 3], GLOW, n=13, rows=9)
        k.can(1.95 * cos(a), 0.99, 1.95 * sin(a), 0.16, 0.05, IRON, n=15)
        k.rod((1.25 * cos(a), 1.33, 1.25 * sin(a)), (2.42 * cos(a), 0.97, 2.42 * sin(a)), 0.015, GREY, n=5) if i % 2 else None
    for i in range(3):
        a = 2 * pi * i / 3 + 0.5
        k.rod((1.3 * cos(a), 0.25, 1.3 * sin(a)), (1.7 * cos(a), -0.35, 1.7 * sin(a)), 0.05, IRON)
        k.can(1.7 * cos(a), -0.42, 1.7 * sin(a), 0.2, 0.08, IRON, n=17)
    k.can(0, -0.04, 0, 0.7, 0.05, "#d8ffc0", GLOW)
    k.rod((0, 2.4, 0), (0, 2.8, 0), 0.025, IRON)
    k.ball(0, 2.85, 0, 0.09, "#ff7a6a", GLOW, n=13, rows=9)
    if beam:  # rings that run down to the ground
        for i in range(6):
            u = (i / 6 + 0.5 * t) % 1
            k.path([((0.75 + 1.1 * u) * a, -0.2 - 4.7 * u, (0.75 + 1.1 * u) * b) for a, b in _circle(1, 41)], 0.05 * (1 - u) + 0.015, "#c8ffb0", GLOW, n=7)


# ---------- building work ----------
@prop("work")
def ladder(k, h=5.0, colour=GOLD, lean=0.22):
    """Leans back against a wall behind it."""
    g = k.sub(0, 0, 0, R=tilt(-lean))
    for x in (-0.42, 0.42):
        g.box(x, h / 2, 0, 0.1, h, 0.17, colour, SHINY)
        g.box(x, h / 2, 0.09, 0.04, h - 0.1, 0.02, shade(colour, -0.2))
        g.soft(x, 0.07, 0, 0.16, 0.16, 0.26, INK, e=0.4)
        g.soft(x, h, 0, 0.13, 0.1, 0.2, INK, e=0.4)
    n = int(h / 0.46)
    for i in range(1, n):
        g.rod((-0.42, i * h / n, 0), (0.42, i * h / n, 0), 0.05, STEEL, SHINY, 11)
        for x in (-1, 1):
            g.can(0.47 * x, i * h / n, 0, 0.06, 0.02 * x, STEEL, SHINY, R=roll(-pi / 2), n=9)
    g.box(0.42, 0.9, 0.1, 0.09, 0.4, 0.01, CREAM)
    k.solid(0, -lean * h / 2 * 0.3, 1.0, 0.5, h * 0.95, name="ladder")


@prop("work")
def toolbox(k, colour=RED, open=True):
    k.soft(0, 0.28, 0, 1.3, 0.52, 0.62, colour, SHINY, e=0.12)
    for x in (-0.66, 0.66):
        k.box(x, 0.28, 0, 0.04, 0.5, 0.6, shade(colour, -0.2))
    k.box(0, 0.5, 0.315, 1.3, 0.05, 0.02, shade(colour, -0.25))
    for x in (-0.4, 0.4):
        k.box(x, 0.46, 0.33, 0.14, 0.2, 0.03, STEEL, SHINY)
        k.ball(x, 0.42, 0.35, 0.02, IRON, n=8, rows=6)
    k.box(0, 0.24, 0.32, 0.5, 0.18, 0.02, CREAM)
    k.label(0, 0.24, 0.335, 0.46, 0.14, "МАЙСТЕР", CREAM)
    if open:
        for s in (-1, 1):  # two trays that fold out
            g = k.sub(0, 0.62, 0.42 * s)
            g.box(0, 0, 0, 1.24, 0.04, 0.34, colour)
            for z in (-0.17, 0.17):
                g.box(0, 0.07, z, 1.24, 0.16, 0.03, colour)
            for x in (-0.62, 0, 0.62):
                g.box(x, 0.07, 0, 0.03, 0.16, 0.34, colour)
                k.rod((x * 0.95, 0.45, 0.25 * s), (x * 0.95, 0.62, 0.42 * s), 0.018, STEEL, SHINY, 6)
            for i in range(9):
                g.ball(-0.5 + 0.045 * (i % 5), 0.05, -0.08 + 0.05 * (i % 4), 0.028, GOLD, SHINY, n=7, rows=5)
            g.rod((0.1, 0.09, -0.04), (0.35, 0.09, -0.04), 0.035, (GOLD, BLUE)[s > 0], SHINY, 9)
            g.rod((0.35, 0.09, -0.04), (0.57, 0.09, -0.04), 0.013, STEEL, SHINY, 7)
            g.rod((0.1, 0.08, 0.08), (0.5, 0.08, 0.08), 0.02, STEEL, SHINY, 7)
        k.box(0, 0.55, 0, 1.2, 0.02, 0.3, "#3a3644")
    for x in (-0.5, 0.5):
        k.rod((x, 0.5, 0), (x, 0.98, 0), 0.025, STEEL, SHINY)
    k.rod((-0.5, 0.98, 0), (0.5, 0.98, 0), 0.05, INK, n=13)
    k.solid(0, 0, 1.4, 0.8, 0.9, name="toolbox")


@prop("work", fill="sand")
def wheelbarrow(k, colour=GREEN, fill=None):
    """Its wheel is at +X; fill is sand, bricks or None."""
    r = [(0.32, 0.42, 0.3), (0.62, 0.62, 0.44), (0.98, 0.95, 0.58)]
    ring = lambda y, a, b: [(a * c * (1.12 if c > 0 else 1.0), y + (0.12 if c > 0 else 0), b * s) for c, s in ((np.sign(p) * abs(p) ** 0.45, np.sign(q) * abs(q) ** 0.45) for p, q in _circle(1, 33))]
    k.sheet([ring(0.6, 0.001, 0.001), ring(0.6, 0.6, 0.38), ring(1.2, 0.98, 0.62)][::-1], colour, CLOTH)
    k.path(ring(1.2, 0.98, 0.62), 0.04, shade(colour, 0.15), SHINY, n=8)
    _wheel(k.sub(1.22, 0, 0, pi / 2), 0, 0.36, 0, 0.36, 0.2, RED)
    for z in (-1, 1):
        k.path([(1.22, 0.36, 0.16 * z), (0.6, 0.52, 0.3 * z), (-0.6, 0.62, 0.42 * z), (-1.7, 1.05, 0.46 * z)], 0.045, WOOD)
        k.rod((-1.45, 0.95, 0.455 * z), (-1.85, 1.11, 0.465 * z), 0.065, INK, n=11)
        k.path([(-0.35, 0.62, 0.4 * z), (-0.5, 0.05, 0.42 * z), (-0.75, 0.05, 0.42 * z)], 0.04, IRON)
        k.rod((-0.5, 0.35, -0.42), (-0.5, 0.35, 0.42), 0.025, IRON)
        k.rod((0.95, 1.15, 0.4 * z), (1.1, 0.5, 0.2 * z), 0.03, IRON)
        for x in (-0.3, 0.3):
            k.ball(x, 0.95, 0.52 * z, 0.03, STEEL, SHINY, n=8, rows=6)
    if fill == "sand":
        k.ball(0.05, 1.12, 0, (0.92, 0.4, 0.55), "#e3c07a", CLOTH)
        g = np.random.default_rng(3)
        for i in range(24):
            a, q = g.uniform(0, 2 * pi), g.uniform(0, 0.8)
            k.ball(0.05 + 0.85 * q * cos(a), 1.12 + 0.4 * (1 - q * q) ** 0.5, 0.5 * q * sin(a), 0.035, shade("#e3c07a", g.uniform(-0.25, 0.2)), n=7, rows=5)
    elif fill:
        for i in range(9):
            k.box(-0.5 + 0.42 * (i % 3), 1.05 + 0.22 * (i // 6), -0.24 + 0.24 * (i // 3 % 3), 0.38, 0.19, 0.2, shade("#b5533a", 0.06 * (i % 3)), BRICK, R=rot(0.2 * (i % 4) - 0.3))
    k.solid(0, 0, 3.0, 1.2, 1.3, name="wheelbarrow")


@prop("work")
def shovel(k, colour=IRON):
    """The grip is in the middle of the handle, the blade is down."""
    k.rod((0, -1.0, 0), (0, 1.1, 0), 0.05, WOOD, n=13)
    k.path([(-0.17, 1.42, 0), (-0.13, 1.18, 0), (0, 1.08, 0), (0.13, 1.18, 0), (0.17, 1.42, 0)], 0.035, IRON, bend=True)
    k.rod((-0.2, 1.42, 0), (0.2, 1.42, 0), 0.05, WOOD, n=13)
    k.turn(0, -1.15, 0, [0.055, 0.075, 0.07], [0, 0.04, 0.4], colour, SHINY, n=15)
    v = np.linspace(0, 1, 11)
    w = np.where(v < 0.65, 0.33, 0.33 * np.sqrt(np.maximum(0.02, 1 - ((v - 0.65) / 0.36) ** 2)))
    for s in (0.0, 0.025):
        k.sheet([[(b * w_, -1.1 - 0.85 * v_, 0.09 * (1 - b * b) * (1 - 0.4 * v_) + s) for b in np.linspace(-1, 1, 11)] for v_, w_ in zip(v, w)][:: -1 if s else 1], colour if s else shade(colour, -0.2), SHINY)
    k.path([(b * 0.33, -1.1, 0.09 * (1 - b * b) + 0.01) for b in np.linspace(-1, 1, 9)], 0.022, STEEL, SHINY, n=7)
    k.path([(0, -1.12, 0.12), (0, -1.45, 0.11), (0, -1.7, 0.08)], [0.05, 0.03, 0.008], colour, SHINY)
    _bolts(k, [(0, -0.95, 0.075), (0, -0.82, 0.073)], 0.022, STEEL)
    for y in (0.35, 0.95):
        k.turn(0, y, 0, [0.052, 0.057, 0.057, 0.052], [0, 0.01, 0.05, 0.06], RED, SHINY, n=15)
    k.turn(0, -0.78, 0, [0.056, 0.075, 0.075, 0.056], [0, 0, 0.05, 0.05], STEEL, SHINY, n=15)


@prop("work")
def saw(k, colour=RED):
    """The hand holds the handle, the blade points to +X."""
    x = np.linspace(0.16, 1.75, 2 * 30 + 1)
    low = -0.17 + 0.035 * (np.arange(len(x)) % 2) + 0.05 * (x - 0.16) / 1.6
    for z in (-0.012, 0.012):
        k.sheet([np.c_[x, 0.22 - 0.1 * (x - 0.16) / 1.6, 0 * x + z], np.c_[x, low, 0 * x + z]][:: 1 if z < 0 else -1], STEEL, SHINY)
        k.path([(0.4, 0.15, 1.2 * z), (1.65, 0.075, 1.2 * z)], 0.006, GREY, n=5)
    k.rod((0.16, 0.22, 0), (1.75, 0.12, 0), 0.016, GREY, SHINY, 7)
    k.label(0.8, 0.05, 0.016, 0.5, 0.12, "ГОСТРА", STEEL)
    k.path([(0.2, 0.2, 0), (-0.02, 0.27, 0), (-0.13, 0.14, 0), (-0.08, 0.0, 0), (-0.13, -0.14, 0), (0.0, -0.25, 0), (0.2, -0.16, 0)], [0.05, 0.055, 0.05, 0.045, 0.05, 0.055, 0.05], WOOD, bend=True)
    k.soft(0.2, 0.02, 0, 0.14, 0.4, 0.07, WOOD, e=0.4)
    for y in (0.12, -0.08):
        for s in (-1, 1):
            k.ball(0.22, y, 0.04 * s, (0.032, 0.032, 0.012), GOLD, SHINY, n=11, rows=7)
    k.box(0.3, 0.02, 0, 0.04, 0.34, 0.05, colour)


@prop("work")
def axe(k, colour=RED):
    """The hand holds the handle near its lower end, the blade points to +X."""
    k.path([(-0.06, -0.38, 0), (0.0, -0.2, 0), (-0.02, 0.4, 0), (0.02, 1.2, 0)], [0.062, 0.045, 0.045, 0.05], WOOD, bend=True)
    k.ball(-0.07, -0.4, 0, (0.08, 0.06, 0.055), DARKWOOD, n=15, rows=9)
    u = np.linspace(0, 1, 9)
    top, low = 1.2 + 0.2 * u**2, 0.94 - 0.24 * u**2
    for s in (-1, 1):
        k.sheet([[(0.62 * a + 0.06 * a * (1 - b * b), t * (1 + b) / 2 + l * (1 - b) / 2, s * (0.075 * (1 - a) + 0.004)) for b in np.linspace(-1, 1, 9)] for a, t, l in zip(u, top, low)][::-s], colour, SHINY)
        k.sheet([[(q * 0.62 + 0.06 * q * (1 - b * b), (1.2 + 0.2 * q**2) * (1 + b) / 2 + (0.94 - 0.24 * q**2) * (1 - b) / 2, s * (0.075 * (1 - q) + 0.01)) for b in np.linspace(-1, 1, 9)] for q in (0.78, 0.9, 1.0)][::-s], STEEL, SHINY)
    k.soft(-0.02, 1.07, 0, 0.24, 0.3, 0.17, colour, SHINY, e=0.3)
    k.box(-0.15, 1.07, 0, 0.06, 0.24, 0.16, IRON, SHINY)
    k.box(0.02, 1.23, 0, 0.12, 0.04, 0.05, DARKWOOD)
    for i in range(5):
        k.turn(-0.012, -0.1 + 0.07 * i, 0, [0.046, 0.058, 0.046], [0, 0.025, 0.05], INK, CLOTH, n=13)


@prop("work")
def concrete_mixer(k, colour="#f0912a", t=0.0):
    """A small mixer on two wheels; the drum opens to +Z."""
    for x in (-0.75, 0.75):
        k.path([(x, 0.1, 0.8), (x, 1.6, 0), (x, 0.35, -0.75)], 0.06, colour)
        k.rod((x, 0.55, 0.55), (x, 0.55, -0.62), 0.045, colour)
        _wheel(k, x * 1.15, 0.35, -0.75, 0.35, 0.18, colour)
        k.can(x, 1.6, 0, 0.12, 0.2 * np.sign(x), IRON, R=roll(-pi / 2), n=17)
        k.soft(x, 0.06, 0.82, 0.2, 0.12, 0.26, INK, e=0.4)
    for z in (0.62, -0.62):
        k.rod((-0.75, 0.55, z), (0.75, 0.55, z), 0.045, colour)
    g = k.sub(0, 1.62, 0, R=tilt(0.75) @ rot(2.5 * t))
    g.turn(0, 0, 0, [0.001, 0.42, 0.72, 0.8, 0.72, 0.42, 0.44, 0.38, 0.3], [-0.72, -0.7, -0.4, 0.0, 0.3, 0.85, 0.9, 0.9, 0.7], "#b9b2aa", SHINY, n=37)
    g.can(0, 0.62, 0, 0.42, 0.03, "#8a8580", CLOTH)
    for i in range(24):
        a = i * pi / 12
        g.box(0.8 * cos(a), -0.02, 0.8 * sin(a), 0.1, 0.12, 0.09, IRON, R=rot(-a))
    g.turn(0, -0.08, 0, [0.79, 0.84, 0.84, 0.79], [0, 0, 0.12, 0.12], IRON, SHINY, n=37)
    for i in range(3):  # ribs inside the mouth
        a = i * 2 * pi / 3
        g.box(0.36 * cos(a), 0.74, 0.36 * sin(a), 0.1, 0.2, 0.04, GREY, R=rot(-a))
    k.soft(-0.98, 1.35, 0.0, 0.42, 0.55, 0.6, colour, SHINY, e=0.3)
    for i in range(5):
        k.box(-1.2, 1.2 + 0.07 * i, 0, 0.02, 0.03, 0.4, INK)
    for z, c in ((-0.1, GREEN), (0.1, RED)):
        k.can(-0.98, 1.6, z, 0.05, 0.05, c, SHINY, n=13)
    _ring(k.sub(0.98, 1.6, 0, pi / 2), 0, 0, 0.12, 0.36, 0.03, IRON)
    for i in range(3):
        a = i * 2 * pi / 3
        k.rod((1.1, 1.6, 0), (1.1, 1.6 + 0.36 * sin(a), 0.36 * cos(a)), 0.02, IRON, n=7)
    k.solid(0, 0, 2.3, 2.0, 2.4, name="concrete mixer")


@prop("work")
def bricks(k, rows=4, colour="#b5533a"):
    """A pile of bricks on a pallet, 1.8 wide."""
    for z in (-0.5, 0, 0.5):
        k.box(0, 0.09, z, 1.8, 0.12, 0.14, WOOD)
    for i in range(6):
        k.box(-0.75 + 0.3 * i, 0.18, 0, 0.24, 0.06, 1.2, shade(WOOD, 0.05 * (-1) ** i))
    g = np.random.default_rng(1)
    for j in range(rows):
        for i in range(4):
            for q in range(4):
                if j == rows - 1 and (i + q) % 3 == 0:
                    continue
                x, z = (-0.64 + 0.425 * i, -0.42 + 0.28 * q)
                k.box(x + 0.02 * (j % 2), 0.31 + 0.2 * j, z, 0.4, 0.19, 0.26, shade(colour, g.uniform(-0.18, 0.14)), R=rot(g.uniform(-0.04, 0.04)))
                if q == 3:
                    for e in (-0.1, 0.0, 0.1):
                        k.can(x + e + 0.02 * (j % 2), 0.31 + 0.2 * j, z + 0.128, 0.026, 0.006, shade(colour, -0.5), R=FRONT, n=9)
    k.box(1.15, 0.1, 0.35, 0.4, 0.19, 0.26, colour, R=rot(0.5))
    k.box(1.2, 0.29, 0.3, 0.4, 0.19, 0.26, shade(colour, 0.1), R=rot(-0.3))
    k.solid(0, 0, 1.9, 1.25, 0.3 + 0.2 * rows, name="bricks")


@prop("work")
def paint_can(k, colour=TEAL, brush=True):
    k.turn(0, 0, 0, [0.001, 0.27, 0.28, 0.265, 0.265, 0.285, 0.285, 0.25, 0.25], [0, 0, 0.02, 0.05, 0.52, 0.54, 0.58, 0.58, 0.52], STEEL, SHINY, n=33)
    k.can(0, 0.1, 0, 0.27, 0.34, CREAM, n=33)
    k.can(0, 0.2, 0, 0.274, 0.15, colour, n=33)
    k.can(0, 0.5, 0, 0.25, 0.03, colour, SHINY, n=33)
    for i, (a, h) in enumerate(((1.4, 0.3), (1.75, 0.16), (1.1, 0.12), (2.3, 0.22))):  # runs of paint
        k.path([(0.286 * cos(a), 0.58, 0.286 * sin(a)), (0.292 * cos(a), 0.58 - h, 0.292 * sin(a))], [0.03, 0.022], colour, SHINY)
        k.ball(0.292 * cos(a), 0.57 - h, 0.292 * sin(a), (0.035, 0.05, 0.035), colour, SHINY, n=11, rows=8)
    k.path([(-0.28, 0.5, 0), (-0.36, 0.28, 0.16), (0, 0.12, 0.34), (0.36, 0.28, 0.16), (0.28, 0.5, 0)], 0.013, IRON, n=6, bend=True)
    for x in (-0.28, 0.28):
        k.ball(x, 0.5, 0, 0.035, IRON, SHINY, n=9, rows=7)
    if brush:
        g = k.sub(0.05, 0.62, 0.0, 0.5, R=roll(-1.35))
        g.path([(0, 0.2, 0), (0, 0.45, 0), (0, 0.8, 0)], [0.05, 0.028, 0.045], RED, SHINY, bend=True)
        g.box(0, 0.12, 0, 0.24, 0.16, 0.09, STEEL, SHINY)
        for i in range(9):
            g.rod((-0.1 + 0.025 * i, 0.04, 0), (-0.11 + 0.0275 * i, -0.2, 0), 0.022, "#e2cf9f" if i % 2 else shade("#e2cf9f", -0.15), CLOTH, 6)
        g.box(0, -0.18, 0, 0.23, 0.12, 0.07, colour)


@prop("work")
def excavator(k, colour=GOLD, reach=0.6):
    """The bucket is at +X; reach from 0 (folded) to 1."""
    for z in (-0.95, 0.95):  # tracks
        k.soft(0, 0.5, z, 3.6, 0.95, 0.6, INK, e=0.55, n=33, rows=13)
        for i in range(17):
            x = -1.6 + 0.2 * i
            for y in (0.0, 0.98):
                k.box(x, y + (0.02 if y == 0 else 0), z, 0.12, 0.09, 0.66, shade(INK, 0.2))
        for x in (-1.25, -0.42, 0.42, 1.25):
            k.turn(x, 0.45, z, [0.001, 0.12, 0.28, 0.28, 0.001], [-0.34, -0.34, -0.3, 0.3, 0.34], GREY, SHINY, R=FRONT, n=21)
    k.box(0, 0.75, 0, 1.8, 0.4, 1.5, IRON)
    k.can(0, 0.95, 0, 0.75, 0.2, IRON)
    k.soft(-0.5, 1.75, 0, 2.7, 1.1, 2.1, colour, SHINY, e=0.2, n=29, rows=13)
    k.soft(-1.6, 1.7, 0, 0.7, 0.95, 2.15, shade(colour, -0.35), e=0.3)
    for i in range(6):
        k.box(-0.95 + 0.14 * i, 1.8, 1.055, 0.06, 0.5, 0.02, INK)
    k.can(-1.1, 2.25, -0.6, 0.08, 0.55, IRON)
    k.soft(0.1, 2.75, 0.45, 1.35, 1.7, 1.15, colour, SHINY, e=0.16)
    k.soft(0.1, 2.85, 0.45, 1.4, 1.15, 0.98, "#31486b", GLASS, e=0.16)
    k.soft(0.1, 2.85, 0.45, 1.12, 1.15, 1.2, "#31486b", GLASS, e=0.16)
    for x in (-0.55, 0.75):
        k.box(x, 2.8, 1.0, 0.09, 1.5, 0.08, shade(colour, -0.2))
    k.box(0.1, 3.62, 0.45, 1.5, 0.1, 1.3, shade(colour, -0.2))
    k.can(-0.2, 3.66, 0.45, 0.11, 0.16, "#ff9a2e", GLOW, n=15)
    b = V(0.9, 1.9, -0.45)
    e = V(2.2 + 0.7 * reach, 4.2 - 0.6 * reach, -0.45)
    w = V(3.1 + 1.3 * reach, 2.4 - 0.4 * reach, -0.45)
    k.path([b, (b + e) / 2 + V(-0.3, 0.45, 0), e], [0.22, 0.24, 0.17], colour, bend=True)
    k.path([e + V(-0.3, 0.25, 0), e, w], [0.13, 0.18, 0.12], colour)
    k.box(b[0] - 0.02, b[1] - 0.3, b[2], 0.4, 0.4, 0.5, IRON)
    for a, c in ((b + V(0.12, -0.3, 0), (b + e) / 2 + V(-0.12, 0.35, 0)), ((b + e) / 2 + V(-0.1, 0.72, 0), e + V(-0.28, 0.3, 0))):
        m = (a + c) / 2
        k.rod(a, m, 0.09, INK)
        k.rod(m, c, 0.05, STEEL, SHINY)
    for p in (b, e, w):
        k.can(p[0], p[1], p[2] - 0.24, 0.13, 0.48, STEEL, SHINY, R=FRONT, n=17)
    g = k.sub(*w, R=roll(-0.35))
    q = np.linspace(0.3, 3.6, 13)
    k_ = [(0.42 * cos(a) - 0.15, -0.45 + 0.45 * sin(a)) for a in -q]
    for s in (-1, 1):
        g.sheet([[(x, y, 0.42 * s) for x, y in k_], [(-0.1, -0.42, 0.42 * s)] * len(k_)], shade(colour, -0.15), CLOTH)
    g.sheet([[(x, y, z) for x, y in k_] for z in (-0.42, 0, 0.42)], shade(colour, -0.25), CLOTH)
    for i in range(5):
        x, y = k_[-1]
        g.turn(x, y, -0.34 + 0.17 * i, [0.05, 0.04, 0.001], [0, 0.1, 0.24], STEEL, SHINY, n=9)
    k.solid(0, 0, 3.7, 2.5, 3.6, name="excavator")


@prop("work")
def workbench(k, w=3.4):
    """A joiner's bench with a vice and tools on it."""
    for i in range(4):
        k.box(0, 1.55, -0.45 + 0.3 * i, w, 0.14, 0.285, shade(WOOD, 0.05 * (-1) ** i))
    for x in (-1, 1):
        for z in (-0.42, 0.42):
            k.box(x * (w / 2 - 0.25), 0.75, z, 0.2, 1.5, 0.2, DARKWOOD)
        k.box(x * (w / 2 - 0.25), 1.3, 0, 0.14, 0.2, 0.9, DARKWOOD)
    k.box(0, 0.42, 0, w - 0.3, 0.08, 0.95, WOOD)
    for z in (-0.5, 0.5):
        k.box(0, 1.34, z, w - 0.5, 0.24, 0.09, DARKWOOD)
    g = k.sub(w / 2 - 0.55, 1.62, 0.35)  # the vice
    g.box(0, 0.06, 0, 0.42, 0.12, 0.42, BLUE, SHINY)
    for z in (0.0, 0.32):
        g.box(0, 0.26, z, 0.5, 0.34, 0.13, BLUE, SHINY)
        g.box(0, 0.38, z + (0.07 if z == 0 else -0.07), 0.44, 0.09, 0.03, STEEL, SHINY)
    g.rod((0, 0.2, 0), (0, 0.2, 0.55), 0.04, STEEL, SHINY)
    g.rod((-0.2, 0.2, 0.55), (0.2, 0.2, 0.55), 0.018, STEEL, SHINY, 7)
    for x in (-0.2, 0.2):
        g.ball(x, 0.2, 0.55, 0.035, IRON, SHINY, n=9, rows=7)
    k.box(-0.9, 1.68, 0.1, 1.2, 0.1, 0.22, "#d9b483", R=rot(0.12))
    k.box(-0.8, 1.76, 0.1, 0.55, 0.1, 0.18, WOOD, R=rot(0.12))  # a plane on the board
    k.path([(-1.0, 1.8, 0.12), (-1.02, 1.95, 0.12), (-0.93, 2.0, 0.12)], 0.035, DARKWOOD, bend=True)
    k.ball(-0.6, 1.86, 0.08, 0.05, DARKWOOD, n=11, rows=8)
    for i in range(7):  # shavings
        a = 1.7 * i
        x, z = -0.4 + 0.12 * i, -0.2 + 0.1 * (i % 3)
        k.path([(x + 0.05 * cos(b + a), 1.67 + 0.045 + 0.045 * sin(b), z + 0.02 * b) for b in np.linspace(0, 5, 11)], 0.012, "#ecd0a0", CLOTH, n=5)
    k.turn(-1.45, 1.62, -0.25, [0.001, 0.12, 0.12, 0.1], [0, 0, 0.28, 0.28], RED, SHINY, n=19)
    for i in range(5):
        a = 1.26 * i
        k.rod((-1.45, 1.66, -0.25), (-1.45 + 0.12 * cos(a), 2.1, -0.25 + 0.12 * sin(a)), 0.02, (GOLD, STEEL, BLUE, DARKWOOD, STEEL)[i], n=7)
    for i in range(3):
        k.soft(-0.9 + 0.65 * i, 0.65, 0, 0.55, 0.4, 0.6, (RED, TEAL, GOLD)[i], e=0.2)
        k.box(-0.9 + 0.65 * i, 0.68, 0.305, 0.25, 0.09, 0.02, CREAM)
    k.solid(0, 0, w, 1.2, 1.6, name="workbench")


@prop("work")
def tyres(k, n=4):
    """A pile of old tyres and one that leans on it."""
    g = np.random.default_rng(4)

    def tyre(q):
        q.turn(0, 0, 0, [0.34, 0.45, 0.62, 0.68, 0.68, 0.62, 0.45, 0.34, 0.33, 0.34], [0.05, 0.0, 0.0, 0.07, 0.25, 0.32, 0.32, 0.27, 0.16, 0.05], RUBBER, CLOTH, n=37)
        for i in range(28):
            a = i * 2 * pi / 28
            q.box(0.68 * cos(a), 0.16, 0.68 * sin(a), 0.05, 0.26, 0.09, shade(RUBBER, -0.3), R=rot(-a + 0.3 * (-1) ** i))
        q.turn(0, 0.318, 0, [0.5, 0.52, 0.54], [0, 0.012, 0], GREY, n=33)

    for i in range(n):
        tyre(k.sub(g.uniform(-0.05, 0.05), 0.325 * i, g.uniform(-0.05, 0.05), g.uniform(0, 3)))
    q = k.sub(1.0, 0.68, 0.2, 0.0, R=roll(-pi / 2 + 0.25))
    tyre(q)
    k.solid(0, 0, 1.4, 1.4, 0.33 * n, name="tyres")
    k.box(-0.3, 0.325 * n + 0.01, 0.15, 0.5, 0.02, 0.4, GOLD, CLOTH, R=rot(0.4))
    k.solid(1.05, 0.2, 0.5, 1.4, 1.3, name="tyre")


# ---------- clinic ----------
@prop("clinic")
def hospital_bed(k, colour="#8fc6d6", back=0.5):
    """Along X with the head at -X, on castors, 4 long. The mattress top is at 1.25."""
    for x in (-1.7, 1.7):
        for z in (-0.7, 0.7):
            _castor(k, x, z, 0.13)
            k.rod((x, 0.4, z), (x, 0.95, z), 0.045, STEEL, SHINY)
    k.box(0, 0.86, 0, 3.8, 0.12, 1.5, STEEL, SHINY)
    k.rod((-1.7, 0.5, 0), (1.7, 0.5, 0), 0.05, STEEL, SHINY)
    k.soft(0.6, 1.08, 0, 2.7, 0.32, 1.55, WHITE, CLOTH, e=0.3)
    g = k.sub(-0.75, 1.08, 0, R=roll(-back))
    g.soft(-0.62, 0.0, 0, 1.35, 0.32, 1.55, WHITE, CLOTH, e=0.3)
    g.soft(-0.75, 0.26, 0, 0.65, 0.26, 1.15, "#e6f2f6", CLOTH, e=0.55)
    k.soft(0.95, 1.2, 0, 2.0, 0.22, 1.66, colour, CLOTH, e=0.35)
    k.soft(0.02, 1.27, 0, 0.35, 0.14, 1.66, WHITE, CLOTH, e=0.5)
    for i in range(5):
        k.path([(0.25 + 0.36 * i, 1.32, -0.7), (0.3 + 0.36 * i, 1.335, 0), (0.22 + 0.36 * i, 1.32, 0.7)], 0.014, shade(colour, -0.15), n=5, bend=True)
    for x, h in ((-1.95, 2.2), (1.95, 1.75)):
        k.path([(x, 0.8, -0.72), (x, h - 0.15, -0.72), (x, h, -0.55), (x, h, 0.55), (x, h - 0.15, 0.72), (x, 0.8, 0.72)], 0.05, STEEL, SHINY)
        k.soft(x, (h + 0.95) / 2 + 0.08, 0, 0.08, h - 1.0, 1.3, colour, SHINY, e=0.25)
    for z in (-0.86, 0.86):  # side rails
        k.path([(-0.5, 0.95, z), (-0.45, 1.65, z), (0.75, 1.65, z), (0.8, 0.95, z)], 0.035, STEEL, SHINY, bend=False)
        for i in range(4):
            k.rod((-0.2 + 0.24 * i, 0.95, z), (-0.2 + 0.24 * i, 1.65, z), 0.02, STEEL, SHINY, 7)
    k.box(2.02, 1.35, 0, 0.03, 0.55, 0.42, CREAM)
    k.path([(2.05, 1.3, -0.12), (2.05, 1.42, -0.04), (2.05, 1.26, 0.04), (2.05, 1.45, 0.13)], 0.014, RED, n=5)
    k.solid(0, 0, 3.9, 1.6, 1.2, name="hospital bed")


@prop("clinic")
def medicine_cabinet(k, colour=WHITE):
    """A glass cupboard full of bottles, 3.8 tall."""
    w, h = 1.9, 3.7
    k.box(0, h / 2, -0.3, w, h, 0.06, "#dbe8ec")
    for x in (-1, 1):
        k.box(x * w / 2, h / 2, 0, 0.1, h, 0.66, colour)
        k.box(x * 0.465, 0.62, 0.33, 0.9, 0.95, 0.06, colour, SHINY)
        k.rod((0.1 * x, 0.5, 0.39), (0.1 * x, 0.78, 0.39), 0.025, STEEL, SHINY)
        for s in (-1, 1):
            k.box(x * 0.46 + 0.42 * s, 2.4, 0.33, 0.07, 2.45, 0.05, colour, SHINY)
            k.box(x * 0.46, 2.4 + 1.19 * s, 0.33, 0.9, 0.08, 0.05, colour, SHINY)
        k.rod((0.1 * x, 2.1, 0.39), (0.1 * x, 2.5, 0.39), 0.025, STEEL, SHINY)
    for y in (0.08, 1.14, 1.78, 2.4, 3.02, h):
        k.box(0, y, 0, w + (0.08 if y in (0.08, h) else 0), 0.08, 0.68 if y in (0.08, h) else 0.6, colour if y in (0.08, h) else "#bfe0ea")
    g = np.random.default_rng(7)
    for j, y in enumerate((1.18, 1.82, 2.44, 3.06)):
        for i in range(6):
            x, c = -0.75 + 0.3 * i, ("#b5622e", TEAL, RED, GREEN, WHITE, BLUE, GOLD)[g.integers(7)]
            r, q = g.uniform(0.08, 0.12), g.uniform(0.26, 0.4)
            if (i + j) % 4 == 3:
                k.box(x, y + q / 2, 0.02, 0.24, q, 0.16, WHITE)
                k.box(x, y + q * 0.7, 0.105, 0.24, 0.06, 0.01, c)
                for a, b in ((0.1, 0.03), (0.03, 0.1)):
                    k.box(x, y + q * 0.35, 0.106, a, b, 0.01, RED)
            else:
                k.turn(x, y, 0.02, [0.001, r, r, 0.5 * r, 0.5 * r, 0.62 * r, 0.62 * r, 0.001], [0, 0, 0.62 * q, 0.78 * q, 0.85 * q, 0.85 * q, q, q], c, SHINY, n=17)
                k.can(x, y + 0.16 * q, 0.02, r + 0.004, 0.32 * q, CREAM, n=17)
    k.can(0, 3.9, 0.3, 0.24, 0.05, WHITE, R=FRONT, n=29)
    _ring(k, 0, 3.9, 0.35, 0.24, 0.02, RED)
    for a, b in ((0.3, 0.09), (0.09, 0.3)):
        k.box(0, 3.9, 0.36, a, b, 0.02, RED)
    k.solid(0, 0, w + 0.1, 0.75, h, name="medicine cabinet")


@prop("clinic")
def stethoscope(k, colour=TEAL):
    """Held by the tubes under the fork; it also hangs on a neck."""
    for s in (-1, 1):
        k.path([(0, -0.05, 0), (0.09 * s, 0.14, 0), (0.2 * s, 0.34, 0), (0.17 * s, 0.56, 0.02), (0.09 * s, 0.7, 0.05)], 0.018, STEEL if s else STEEL, SHINY, bend=True)
        k.ball(0.075 * s, 0.72, 0.055, (0.045, 0.032, 0.032), INK, n=13, rows=9)
        k.path([(0, -0.05, 0), (0.07 * s, 0.11, 0), (0.14 * s, 0.22, 0)], 0.03, colour, CLOTH, bend=True)
    k.ball(0, -0.05, 0, (0.045, 0.055, 0.04), colour, n=13, rows=9)
    k.path([(0, -0.05, 0), (0.02, -0.35, 0.02), (0.16, -0.6, 0.03), (0.34, -0.5, 0.04), (0.36, -0.32, 0.05)], 0.03, colour, CLOTH, bend=True)
    k.turn(0.36, -0.3, 0.03, [0.001, 0.12, 0.13, 0.13, 0.11, 0.06, 0.001], [0.07, 0.07, 0.06, 0.03, 0.0, -0.05, -0.05], STEEL, SHINY, R=FRONT, n=29)
    k.can(0.36, -0.3, 0.1, 0.095, 0.006, "#e6f2f6", R=FRONT, n=25)
    _ring(k, 0.36, -0.3, 0.1, 0.125, 0.012, INK)


@prop("clinic")
def syringe(k, colour="#ff7a9a"):
    """A big cartoon syringe that points to +X; the hand holds its middle."""
    k.turn(-0.5, 0, 0, [0.001, 0.13, 0.13, 0.1, 0.05, 0.05, 0.001], [0, 0, 1.0, 1.06, 1.08, 1.2, 1.2], "#cfe8f0", GLASS, R=roll(-pi / 2), n=25)
    k.turn(-0.05, 0, 0, [0.001, 0.135, 0.135, 0.001], [0, 0, 0.52, 0.55], colour, SHINY, R=roll(-pi / 2), n=25)
    for i in range(9):
        k.path([(-0.38 + 0.1 * i, 0.137 * cos(a), 0.137 * sin(a)) for a in np.linspace(0.6, 1.7 if i % 2 else 2.3, 8)], 0.006, INK, n=4)
    k.rod((0.68, 0, 0), (1.15, 0, 0), 0.012, STEEL, SHINY, 8)
    k.turn(-0.52, 0, 0, [0.001, 0.15, 0.15, 0.001], [-0.03, -0.03, 0.03, 0.03], STEEL, SHINY, R=roll(-pi / 2), n=25)
    k.soft(-0.52, 0, 0, 0.05, 0.56, 0.14, WHITE, SHINY, e=0.5)
    k.rod((-0.95, 0, 0), (-0.1, 0, 0), 0.035, WHITE)
    k.can(-0.12, 0, 0, 0.125, 0.07, INK, R=roll(-pi / 2), n=25)
    k.turn(-1.0, 0, 0, [0.001, 0.16, 0.16, 0.001], [0, 0, 0.06, 0.06], WHITE, SHINY, R=roll(-pi / 2), n=25)
    k.ball(1.2, -0.03, 0, (0.025, 0.035, 0.025), colour, SHINY, n=9, rows=7)


@prop("clinic")
def wheelchair(k, colour=BLUE):
    """The seat is at 1.0 and faces +Z."""
    k.soft(0, 0.96, 0.02, 1.1, 0.14, 1.0, colour, CLOTH, e=0.35)
    k.soft(0, 1.6, -0.52, 1.1, 1.05, 0.12, colour, CLOTH, e=0.3, R=tilt(-0.08))
    for y in (1.35, 1.6, 1.85):
        k.box(0, y, -0.45, 1.0, 0.02, 0.02, shade(colour, -0.3))
    for s in (-1, 1):
        x = 0.72 * s
        _ring(k.sub(x, 0.66, -0.2, pi / 2), 0, 0, 0, 0.6, 0.055, RUBBER, CLOTH, 37)
        _ring(k.sub(x, 0.66, -0.2, pi / 2), 0, 0, 0, 0.54, 0.025, STEEL, SHINY, 37)
        _ring(k.sub(x + 0.09 * s, 0.66, -0.2, pi / 2), 0, 0, 0, 0.5, 0.018, STEEL, SHINY, 37)
        for i in range(14):
            a = i * pi / 7
            k.rod((x, 0.66, -0.2), (x, 0.66 + 0.53 * cos(a), -0.2 + 0.53 * sin(a)), 0.007, STEEL, SHINY, 4)
        k.can(x, 0.66, -0.2, 0.07, 0.08 * s, STEEL, SHINY, R=roll(-pi / 2), n=15)
        x = 0.56 * s
        k.path([(x, 2.2, -0.82), (x, 2.2, -0.6), (x, 0.96, -0.48), (x, 0.42, -0.4)], 0.035, STEEL, SHINY)
        k.rod((x, 2.2, -0.84), (x, 2.2, -0.64), 0.05, INK, n=11)
        k.path([(x, 1.42, -0.5), (x, 1.42, 0.4), (x, 0.96, 0.5), (x, 0.35, 0.66), (x, 0.2, 0.86)], 0.035, STEEL, SHINY)
        k.soft(x, 1.46, -0.05, 0.13, 0.08, 0.6, INK, e=0.4)
        k.box(0.3 * s, 0.17, 0.9, 0.42, 0.04, 0.32, IRON, R=tilt(0.15))
        _castor(k, 0.55 * s, 0.45, 0.13)
        k.rod((x, 0.42, -0.4), (x, 0.42, 0.45), 0.03, STEEL, SHINY)
    k.rod((-0.56, 0.5, -0.2), (0.56, 0.9, -0.2), 0.025, STEEL, SHINY)
    k.rod((0.56, 0.5, -0.2), (-0.56, 0.9, -0.2), 0.025, STEEL, SHINY)
    k.solid(0, 0, 1.6, 1.7, 1.9, name="wheelchair")


@prop("clinic")
def first_aid(k, colour=RED):
    """A case with a cross; the hand holds the handle."""
    g = k.sub(0, -0.56, 0)
    g.soft(0, 0, 0, 1.1, 0.8, 0.42, colour, SHINY, e=0.2, n=29, rows=15)
    g.box(0, 0.14, 0.0, 1.12, 0.03, 0.44, shade(colour, -0.35))
    g.can(0, -0.05, 0.2, 0.24, 0.03, WHITE, R=FRONT, n=33)
    for a, b in ((0.32, 0.11), (0.11, 0.32)):
        g.box(0, -0.05, 0.24, a, b, 0.02, colour)
    for x in (-0.36, 0.36):
        g.box(x, 0.14, 0.22, 0.13, 0.17, 0.04, STEEL, SHINY)
        g.ball(x, 0.1, 0.245, 0.018, IRON, n=8, rows=6)
        for y in (-0.4, 0.4):
            for z in (-0.17, 0.17):
                g.ball(1.47 * x, 0.9 * y, z, 0.06, STEEL, SHINY, n=11, rows=8)
    k.path([(-0.22, -0.17, 0), (-0.22, -0.03, 0), (-0.14, 0.02, 0), (0.14, 0.02, 0), (0.22, -0.03, 0), (0.22, -0.17, 0)], 0.035, INK, bend=False)


@prop("clinic")
def drip(k, colour="#cfe8f0"):
    """A stand with a bag of medicine, 3.6 tall."""
    for i in range(5):
        a = i * 2 * pi / 5
        k.path([(0, 0.32, 0), (0.25 * cos(a), 0.28, 0.25 * sin(a)), (0.55 * cos(a), 0.2, 0.55 * sin(a))], 0.035, STEEL, SHINY)
        _castor(k, 0.55 * cos(a), 0.55 * sin(a), 0.07)
    k.rod((0, 0.3, 0), (0, 3.5, 0), 0.035, STEEL, SHINY)
    k.can(0, 1.9, 0, 0.06, 0.12, INK, n=13)
    for s in (-1, 1):
        k.path([(0, 3.45, 0), (0.3 * s, 3.5, 0), (0.38 * s, 3.42, 0), (0.32 * s, 3.35, 0)], 0.02, STEEL, SHINY, bend=True)
    k.soft(0.34, 2.98, 0, 0.42, 0.66, 0.16, colour, GLASS, e=0.4)
    k.soft(0.34, 2.86, 0, 0.36, 0.38, 0.13, "#8fd0f5", SHINY, e=0.4)
    k.box(0.34, 2.95, 0.085, 0.24, 0.26, 0.01, WHITE)
    for i in range(3):
        k.box(0.34, 3.02 - 0.07 * i, 0.092, 0.17, 0.02, 0.006, BLUE)
    k.can(0.34, 2.38, 0, 0.05, 0.18, colour, GLASS, n=13)
    k.path([(0.34, 2.66, 0), (0.34, 2.36, 0), (0.42, 1.6, 0.1), (0.2, 1.0, 0.15), (0.5, 0.9, 0.2), (0.62, 1.3, 0.2)], 0.014, "#e8f4f8", n=6, bend=True)
    k.box(0, 2.1, 0.08, 0.36, 0.5, 0.18, WHITE, SHINY)
    k.box(0, 2.2, 0.175, 0.26, 0.16, 0.01, INK)
    k.path([(-0.1, 2.2, 0.183), (-0.03, 2.2, 0.183), (0, 2.25, 0.183), (0.03, 2.15, 0.183), (0.06, 2.2, 0.183), (0.1, 2.2, 0.183)], 0.006, "#7af0a0", GLOW, n=4)
    for i in range(3):
        k.can(-0.08 + 0.08 * i, 1.98, 0.17, 0.025, 0.02, (GREEN, GOLD, RED)[i], SHINY, R=FRONT, n=11)
    k.solid(0, 0, 0.9, 0.9, 3.5, name="drip")


# ---------- sport ----------
def _disc(k, x, r, w, colour):
    """A weight on a bar along X."""
    k.turn(x, 0, 0, [0.03, r - 0.04, r, r, r - 0.04, 0.03], [-w / 2, -w / 2, -w / 2 + 0.03, w / 2 - 0.03, w / 2, w / 2], colour, SHINY, R=roll(-pi / 2), n=33)
    for s in (-1, 1):
        q = x + s * (w / 2 + 0.002)
        k.path([(q, 0.72 * r * a, 0.72 * r * b) for a, b in _circle(1, 25)], 0.012, shade(colour, 0.35), n=5)
        k.can(q, 0, 0, 0.09, 0.02 * s, STEEL, SHINY, R=roll(-pi / 2), n=17)


@prop("sport")
def dumbbell(k, colour=RED):
    """The hand holds the bar along X."""
    k.rod((-0.42, 0, 0), (0.42, 0, 0), 0.035, STEEL, SHINY, 13)
    for i in range(9):
        k.turn(-0.12 + 0.027 * i, 0, 0, [0.036, 0.042, 0.036], [0, 0.012, 0.024], IRON, R=roll(-pi / 2), n=13)
    for s in (-1, 1):
        for x, r in ((0.2, 0.2), (0.28, 0.17), (0.35, 0.13)):
            _disc(k, x * s, r, 0.07, colour if r != 0.17 else INK)
        k.can(0.39 * s, 0, 0, 0.055, 0.05 * s, STEEL, SHINY, R=roll(-pi / 2), n=6)


@prop("sport")
def barbell(k, colour=RED, weights=3):
    """The bar runs along X through the place, 4.4 long: hold it in two hands, or put it at y = 0.55 on the floor."""
    k.rod((-2.2, 0, 0), (2.2, 0, 0), 0.04, STEEL, SHINY, 13)
    for s in (-1, 1):
        for i in range(8):
            k.turn(s * (0.45 + 0.05 * i), 0, 0, [0.041, 0.047, 0.041], [0, 0.02, 0.04], GREY, R=roll(-pi / 2), n=11)
        k.rod((1.4 * s, 0, 0), (2.22 * s, 0, 0), 0.065, STEEL, SHINY, 15)
        k.can(1.36 * s, 0, 0, 0.11, 0.05 * s, STEEL, SHINY, R=roll(-pi / 2), n=19)
        for i in range(weights):
            _disc(k, s * (1.5 + 0.15 * i), 0.55 - 0.08 * i, 0.13, (colour, BLUE, GOLD)[i % 3])
        k.can(s * (1.45 + 0.15 * weights), 0, 0, 0.1, 0.07 * s, INK, R=roll(-pi / 2), n=15)


@prop("sport")
def treadmill(k, colour=RED):
    """The runner stands at 0.35 and looks to +Z."""
    k.soft(0, 0.2, 0, 1.6, 0.3, 3.5, IRON, e=0.2)
    k.box(0, 0.345, 0.05, 1.12, 0.03, 3.1, INK, CLOTH)
    for i in range(9):
        k.box(0, 0.362, -1.4 + 0.36 * i, 1.1, 0.006, 0.05, shade(INK, 0.2))
    for x in (-0.68, 0.68):
        k.box(x, 0.38, 0.0, 0.2, 0.08, 3.3, colour, SHINY)
        k.box(x, 0.425, 0.0, 0.08, 0.012, 3.0, STEEL)
        k.path([(x, 0.3, 1.45), (x, 1.9, 1.72), (x, 2.1, 1.6)], 0.075, STEEL, SHINY)
        k.path([(x, 1.75, 1.68), (x, 1.72, 1.2), (x, 1.65, 0.75)], 0.045, INK, bend=True)
        k.turn(x, 0.2, -1.62, [0.001, 0.14, 0.14, 0.001], [-0.1, -0.1, 0.1, 0.1], INK, R=SIDE, n=17)
    k.soft(0, 0.38, 1.55, 1.55, 0.42, 0.6, colour, SHINY, e=0.4)
    g = k.sub(0, 2.15, 1.62, pi, R=rot(pi) @ tilt(-0.5))
    g.soft(0, 0, 0, 1.55, 0.72, 0.2, IRON, e=0.25)
    g.box(0, 0.08, 0.1, 0.72, 0.36, 0.02, "#1d3a5a", SHINY)
    g.path([(-0.3, 0.0, 0.115), (-0.1, 0.14, 0.115), (0.05, 0.05, 0.115), (0.3, 0.2, 0.115)], 0.014, "#7af0a0", GLOW, n=5)
    for i in range(6):
        g.can(-0.62 + 0.14 * (i % 2) if i < 4 else 0.48 + 0.14 * (i % 2), 0.12 - 0.16 * (i // 2 % 2), 0.1, 0.045, 0.02, (GREEN, RED, GOLD, CREAM, BLUE, CREAM)[i], SHINY, R=FRONT, n=13)
    k.solid(0, 0, 1.65, 3.6, 0.45, name="treadmill")
    k.solid(0, 1.6, 1.6, 0.5, 2.3, name="treadmill panel")


@prop("sport")
def punching_bag(k, colour=RED, sway=0.0):
    """Hangs on its own stand, 4.6 tall."""
    k.path([(-0.95, 0.08, -0.9), (0.95, 0.08, -0.9)], 0.07, IRON)
    for x in (-0.95, 0.95):
        k.path([(x, 0.08, 0.9), (x, 0.08, -0.9), (0.0, 0.1, -0.95)], 0.07, IRON)
        k.soft(x, 0.07, 0.92, 0.2, 0.14, 0.22, INK, e=0.4)
    k.path([(0, 0.1, -0.95), (0, 4.3, -0.95), (0, 4.55, -0.7), (0, 4.55, 0.1)], 0.09, IRON)
    k.rod((0, 3.8, -0.95), (0, 4.5, -0.3), 0.05, IRON)
    g = k.sub(0, 4.45, 0, R=roll(sway))
    for i in range(4):
        a = i * pi / 2 + pi / 4
        for j in range(5):
            u = j / 5
            g.ball(0.3 * u * cos(a), -0.05 - 0.62 * u, 0.3 * u * sin(a), (0.028, 0.06, 0.028), STEEL, SHINY, n=8, rows=6)
    g.turn(0, -3.3, 0, [0.001, 0.4, 0.46, 0.46, 0.4, 0.001], [0, 0, 0.08, 2.5, 2.6, 2.6], colour, SHINY, n=37)
    for y in (-2.9, -2.1, -1.25):
        g.turn(0, y, 0, [0.462, 0.475, 0.475, 0.462], [0, 0.01, 0.1, 0.11], INK if y != -2.1 else CREAM, n=37)
    for i in range(12):
        g.ball(0.465 * cos(0.55), -3.1 + 0.2 * i, 0.465 * sin(0.55), 0.016, CREAM, n=6, rows=5)
    g.label(0, -1.72, 0.475, 0.42, 0.22, "БОКС", colour)
    g.path([(0, -0.02, 0), (0, 0.1, 0)], 0.05, STEEL, SHINY)
    k.solid(0, -0.2, 2.1, 2.1, 4.5, name="punching bag")


@prop("sport")
def basketball_hoop(k, colour=RED):
    """A board on a post, the ring at 4.9."""
    k.soft(0, 0.25, -1.5, 1.6, 0.5, 1.5, IRON, e=0.25)
    k.path([(0, 0.4, -1.5), (0, 4.4, -1.5), (0, 5.2, -0.6)], 0.13, colour)
    k.rod((0, 3.9, -1.5), (0, 4.8, -0.5), 0.06, colour)
    k.box(0, 5.6, -0.45, 3.0, 2.0, 0.1, WHITE, SHINY)
    for s in (-1, 1):
        k.box(1.5 * s, 5.6, -0.43, 0.1, 2.05, 0.16, colour)
        k.box(0, 5.6 + 1.0 * s, -0.43, 3.1, 0.1, 0.16, colour)
        k.box(0.42 * s, 5.45, -0.39, 0.07, 0.75, 0.02, colour)
        k.box(0, 5.45 + 0.35 * s, -0.39, 0.9, 0.07, 0.02, colour)
        k.rod((0.12 * s, 4.92, -0.4), (0.12 * s, 4.92, -0.1), 0.035, "#f0762a", SHINY)
    c = V(0, 4.92, 0.32)
    k.path([c + 0.45 * V(a, 0, b) for a, b in _circle(1, 33)], 0.035, "#f0762a", SHINY, n=9)
    for i in range(12):  # a net of crossing cords
        a = i * pi / 6
        for d in (-1, 1):
            k.path([c + V((0.45 - 0.17 * u) * cos(a + 0.55 * d * u), -0.75 * u, (0.45 - 0.17 * u) * sin(a + 0.55 * d * u)) for u in np.linspace(0, 1, 6)], 0.012, WHITE, CLOTH, n=5)
    k.solid(0, -1.5, 1.6, 1.5, 4, name="hoop stand")


@prop("sport")
def skateboard(k, colour=TEAL):
    """Along X, the deck at 0.22."""
    x = np.linspace(-1, 1, 25)
    w = 0.24 * np.sqrt(np.maximum(0.0, 1 - np.maximum(0, np.abs(x) - 0.72) ** 2 / 0.0785))
    y = 0.22 + 0.55 * np.maximum(0, np.abs(x) - 0.68) ** 1.5
    for h, c in ((0.0, colour), (0.035, INK)):
        k.sheet([np.c_[0.95 * x, y + h + 0.02 * abs(b), b * w] for b in np.linspace(-1, 1, 7)], c, CLOTH)
    for s in (-1, 1):
        k.path(np.c_[0.95 * x, y + 0.035, s * w], 0.02, WOOD, n=6)
        k.box(0.55 * s, 0.185, 0, 0.22, 0.04, 0.16, STEEL, SHINY)
        k.rod((0.55 * s, 0.1, -0.2), (0.55 * s, 0.1, 0.2), 0.022, STEEL, SHINY)
        k.turn(0.55 * s, 0.11, 0, [0.05, 0.035, 0.05], [0, 0.04, 0.08], RED, n=13)
        for z in (-0.19, 0.19):
            k.turn(0.55 * s, 0.085, z, [0.001, 0.06, 0.085, 0.085, 0.06, 0.001], [-0.055, -0.055, -0.03, 0.03, 0.055, 0.055], GOLD, SHINY, R=FRONT, n=21)
            k.ball(0.55 * s, 0.085, z + np.sign(z) * 0.055, 0.022, STEEL, SHINY, n=8, rows=6)
        for a in (-0.07, 0.07):
            for b in (-0.05, 0.05):
                k.ball(0.55 * s + a, 0.26, b, (0.014, 0.008, 0.014), STEEL, SHINY, n=7, rows=5)
    k.box(0, 0.205, 0, 0.5, 0.012, 0.2, CREAM)
    k.ball(0, 0.2, 0, (0.13, 0.008, 0.08), RED, n=15, rows=7)


@prop("sport")
def football_goal(k, w=5.0, h=2.6, d=1.5):
    k.path([(-w / 2, 0, 0), (-w / 2, h, 0), (w / 2, h, 0), (w / 2, 0, 0)], 0.09, WHITE, SHINY, n=13)
    for s in (-1, 1):
        k.path([(s * w / 2, h, 0), (s * w / 2, h, -0.6), (s * w / 2, 0.05, -d), (s * w / 2, 0.05, 0)], 0.045, IRON)
    k.rod((-w / 2, 0.05, -d), (w / 2, 0.05, -d), 0.045, IRON)
    k.rod((-w / 2, h, -0.6), (w / 2, h, -0.6), 0.035, IRON)
    n = round(w / 0.28)
    side = [(h, 0), (h, -0.6), (0.05, -d)]
    for i in range(n + 1):  # the net: back and roof
        x = -w / 2 + w * i / n
        k.path([(x, h, 0), (x, h - 0.04, -0.35), (x, h - 0.05, -0.62), (x, h / 2 - 0.05, -(0.6 + d) / 2 - 0.05), (x, 0.05, -d)], 0.012, WHITE, CLOTH, n=4, bend=False)
    for j in range(10):
        u = j / 9
        y, z = (h - 0.04, -0.6 * u * 3) if u < 1 / 3 else (h + (0.05 - h) * (u - 1 / 3) * 1.5, -0.6 - (d - 0.6) * (u - 1 / 3) * 1.5)
        k.rod((-w / 2, y, z), (w / 2, y, z), 0.012, WHITE, CLOTH, 4)
        if u >= 1 / 3:
            for s in (-1, 1):
                k.rod((s * w / 2, y, z), (s * w / 2, y, 0), 0.012, WHITE, CLOTH, 4)
    for s in (-1, 1):
        for i in range(1, 5):
            z = -d * i / 5
            top = h if -z < 0.6 else h * (d + z) / (d - 0.6)
            k.rod((s * w / 2, 0.05, z), (s * w / 2, top, z), 0.012, WHITE, CLOTH, 4)
        k.soft(s * w / 2, 0.05, 0, 0.3, 0.1, 0.3, IRON, e=0.4)
        for y in (0.6, 1.2, 1.8):
            k.turn(s * w / 2, y, 0, [0.092, 0.1, 0.1, 0.092], [0, 0.01, 0.16, 0.17], RED, SHINY, n=17)
        k.solid(s * w / 2, -d / 2, 0.2, d, h, name="goal post")


# ---------- bathroom ----------
@prop("bath")
def bathtub(k, colour=WHITE, water=True, foam=True):
    """A tub on lion feet along X, 4 long, taps at -X."""
    a = np.linspace(0, 2 * pi, 49)
    e = lambda q: np.sign(q) * np.abs(q) ** 0.72
    ring = lambda x, z, y, lift=0.0: np.c_[x * e(np.cos(a)), y + lift * np.maximum(0, np.cos(a)) ** 3, z * e(np.sin(a))]
    k.sheet([ring(1.92, 0.92, 1.38, 0.22), ring(1.85, 0.88, 1.0, 0.1), ring(1.6, 0.72, 0.5), ring(1.1, 0.4, 0.33), ring(0.01, 0.01, 0.33)], colour, SHINY)
    k.sheet([ring(1.86, 0.86, 1.38, 0.22), ring(1.72, 0.76, 0.95, 0.1), ring(1.4, 0.55, 0.55), ring(0.01, 0.01, 0.5)][::-1], shade(colour, -0.04), SHINY)
    k.path(ring(1.9, 0.9, 1.4, 0.22), 0.075, colour, SHINY, n=11)
    for x in (-1.1, 1.1):
        for z in (-0.5, 0.5):
            k.path([(x, 0.55, z), (1.12 * x, 0.3, 1.25 * z), (1.1 * x, 0.1, 1.2 * z)], [0.14, 0.09, 0.08], GOLD, SHINY, bend=True)
            k.ball(1.12 * x, 0.08, 1.25 * z, (0.13, 0.08, 0.13), GOLD, SHINY)
    if water:
        k.sheet([ring(1.74, 0.77, 1.12), ring(0.01, 0.01, 1.12)][::-1], "#6fc3dd", WATER)
        g = np.random.default_rng(2)
        for i in range(70 if foam else 0):
            q, b, r = g.uniform(0, 1) ** 0.5, g.uniform(0, 2 * pi), g.uniform(0.07, 0.19)
            k.ball(1.5 * q * cos(b) + 0.1, 1.15 + 0.4 * r, 0.6 * q * sin(b), r, WHITE if i % 5 else "#dcefff", SHINY, n=11, rows=8)
    for z in (-0.22, 0.22):
        k.rod((-2.02, 1.2, z), (-2.02, 1.75, z), 0.045, GOLD, SHINY)
        for i in range(2):
            k.rod((-2.02 - 0.13 * (i == 0), 1.8, z - 0.13 * (i == 1)), (-2.02 + 0.13 * (i == 0), 1.8, z + 0.13 * (i == 1)), 0.03, GOLD, SHINY)
        k.ball(-2.02, 1.84, z, 0.045, (BLUE, RED)[z > 0], SHINY, n=11, rows=8)
    k.path([(-2.02, 1.65, -0.22), (-2.02, 1.65, 0.22)], 0.05, GOLD, SHINY)
    k.path([(-2.02, 1.65, 0), (-1.95, 2.0, 0), (-1.65, 1.98, 0), (-1.58, 1.75, 0)], 0.055, GOLD, SHINY, bend=True)
    k.solid(0, 0, 4.0, 1.95, 1.4, name="bathtub")


@prop("bath")
def toilet(k, colour=WHITE, open=True):
    """The seat is at 0.98 and faces +Z."""
    k.turn(0, 0, 0.12, [0.001, 0.36, 0.35, 0.26, 0.3, 0.5, 0.56, 0.5, 0.42, 0.001], [0, 0, 0.1, 0.3, 0.45, 0.78, 0.9, 0.93, 0.8, 0.62], colour, SHINY, n=37, depth=1.18)
    k.can(0, 0.76, 0.16, 0.38, 0.02, "#8fd0f5", WATER)
    k.path([(0.46 * a, 0.95, 0.16 + 0.56 * b) for a, b in _circle(1, 37)], 0.075, WOOD, SHINY, n=11)
    k.box(0, 0.55, -0.55, 0.62, 0.8, 0.5, colour, SHINY)
    k.soft(0, 1.48, -0.78, 1.15, 0.95, 0.5, colour, SHINY, e=0.2)
    k.soft(0, 1.98, -0.78, 1.25, 0.12, 0.6, colour, SHINY, e=0.3)
    k.can(0, 2.03, -0.78, 0.1, 0.04, STEEL, SHINY, n=21)
    k.can(0, 2.06, -0.78, 0.07, 0.03, STEEL, SHINY, n=19)
    for x in (-0.22, 0.22):
        k.can(x, 0.93, -0.42, 0.055, 0.1, STEEL, SHINY, n=13)
    if open:
        k.turn(0, 1.48, -0.5, [0.001, 0.46, 0.5, 0.46, 0.001], [0, 0, 0.03, 0.06, 0.06], WOOD, SHINY, R=tilt(pi / 2 - 0.12), n=33)
    else:
        k.turn(0, 1.0, 0.16, [0.001, 0.5, 0.52, 0.46, 0.001], [0, 0, 0.03, 0.07, 0.08], WOOD, SHINY, n=33, depth=1.18)
    for s in (-1, 1):
        k.ball(0.33 * s, 0.09, 0.2, 0.035, GOLD, SHINY, n=9, rows=6)
    k.path([(0.58, 1.3, -0.78), (0.78, 1.25, -0.8), (0.78, 0.4, -0.9)], 0.025, STEEL, SHINY)
    k.can(0.78, 0.9, -0.85, 0.05, 0.09, RED, n=11)
    k.solid(0, 0.1, 1.0, 1.2, 0.98, name="toilet")
    k.solid(0, -0.78, 1.2, 0.5, 2.0, name="toilet tank")


@prop("bath")
def washbasin(k, colour=WHITE, mirror=True):
    """Stands against a wall behind it; the rim is at 1.65."""
    k.turn(0, 0, 0, [0.001, 0.34, 0.33, 0.2, 0.18, 0.26, 0.3], [0, 0, 0.1, 0.25, 0.9, 1.15, 1.25], colour, SHINY, n=33)
    k.turn(0, 1.12, 0.05, [0.001, 0.32, 0.62, 0.78, 0.8, 0.72, 0.5, 0.16, 0.001], [0, 0.02, 0.2, 0.46, 0.55, 0.53, 0.3, 0.2, 0.2], colour, SHINY, n=41, depth=0.78)
    k.box(0, 1.6, -0.5, 1.45, 0.16, 0.32, colour, SHINY)
    k.can(0, 1.32, 0.05, 0.06, 0.012, STEEL, SHINY, n=15)
    k.path([(0, 1.66, -0.46), (0, 2.0, -0.42), (0, 2.02, -0.12), (0, 1.88, -0.06)], 0.045, STEEL, SHINY, bend=True)
    for x, c in ((-0.32, RED), (0.32, BLUE)):
        k.can(x, 1.67, -0.46, 0.06, 0.1, STEEL, SHINY, n=15)
        for a in (0.4, 0.4 + pi / 2):
            k.rod((x - 0.1 * cos(a), 1.8, -0.46 - 0.1 * sin(a)), (x + 0.1 * cos(a), 1.8, -0.46 + 0.1 * sin(a)), 0.024, STEEL, SHINY)
        k.ball(x, 1.82, -0.46, (0.035, 0.02, 0.035), c, SHINY, n=11, rows=7)
    k.turn(0.58, 1.68, -0.42, [0.001, 0.08, 0.09, 0.07], [0, 0, 0.12, 0.26], TEAL, n=19)
    for i, c in enumerate((RED, GOLD)):
        k.rod((0.58, 1.75, -0.42), (0.53 + 0.12 * i, 2.15, -0.42), 0.018, c, SHINY, 7)
        k.box(0.525 + 0.125 * i, 2.16, -0.39, 0.045, 0.13, 0.06, WHITE)
    k.soft(-0.58, 1.72, -0.4, 0.26, 0.09, 0.18, "#f4b6c8", e=0.6)
    if mirror:
        k.turn(0, 3.2, -0.62, [0.001, 0.72, 0.78, 0.74, 0.66], [0, 0, 0.05, 0.1, 0.08], GOLD, SHINY, R=FRONT, n=41, depth=1.0)
        k.turn(0, 3.2, -0.56, [0.67, 0.001], [0, 0.0], "#b8dcea", GLASS, R=FRONT, n=41)
        for a in (-0.2, 0.05):
            k.rod((a - 0.15, 3.0, -0.535), (a + 0.18, 3.42, -0.535), 0.014, WHITE, GLOW, 5)
    k.solid(0, -0.1, 1.6, 1.2, 1.7, name="washbasin")


@prop("bath")
def shower(k, colour=TEAL, on=False):
    """A corner shower with a curtain, 1.9 wide."""
    k.soft(0, 0.12, 0, 1.95, 0.24, 1.95, WHITE, SHINY, e=0.15)
    k.can(0, 0.235, 0, 0.13, 0.02, STEEL, SHINY)
    for i in range(6):
        k.can(0.07 * cos(i * pi / 3), 0.256, 0.07 * sin(i * pi / 3), 0.018, 0.004, INK, n=8)
    k.box(0, 2.2, -1.0, 1.95, 4.0, 0.06, "#8fb0b4")
    k.box(-1.0, 2.2, 0, 0.06, 4.0, 1.95, "#8fb0b4")
    for j in range(10):
        for i in range(5):
            c = colour if j == 7 else ("#dcefef", "#cfe6e6", "#e6f5f5")[(i + 2 * j) % 3]
            k.box(-0.76 + 0.385 * i, 0.45 + 0.39 * j, -0.965, 0.36, 0.365, 0.03, c, SHINY)
            k.box(-0.965, 0.45 + 0.39 * j, -0.76 + 0.385 * i, 0.03, 0.365, 0.36, c, SHINY)
    k.path([(0.3, 1.8, -0.9), (0.3, 3.85, -0.9), (0.3, 3.95, -0.7), (0.3, 3.9, -0.35)], 0.04, STEEL, SHINY)
    k.turn(0.3, 3.72, -0.3, [0.27, 0.28, 0.1, 0.04], [0, 0.04, 0.14, 0.24], STEEL, SHINY, R=tilt(-0.25), n=29)
    k.box(0.3, 1.85, -0.9, 0.55, 0.13, 0.12, STEEL, SHINY)
    for x, c in ((0.06, RED), (0.54, BLUE)):
        k.can(x, 1.85, -0.85, 0.075, 0.1, STEEL, SHINY, R=FRONT, n=15)
        k.ball(x, 1.85, -0.74, (0.03, 0.03, 0.012), c, SHINY, n=9, rows=6)
    if on:
        for i in range(26):
            a, q = 2.4 * i, 0.045 * i**0.5
            k.rod((0.3 + q * cos(a), 3.68, -0.33 + q * sin(a)), (0.3 + 1.7 * q * cos(a), 0.26, -0.2 + 1.7 * q * sin(a)), 0.012, "#a8dff5", GLASS, 4)
    k.rod((-0.98, 4.05, 0.95), (0.98, 4.05, 0.95), 0.035, STEEL, SHINY)
    k.rod((0.98, 4.05, -0.98), (0.98, 4.05, 0.95), 0.035, STEEL, SHINY)
    u = np.linspace(0, 1, 49)
    for a, b in ((0.45, 0.98),):  # a gathered curtain with rings and stripes
        x = a + (b - a) * u
        for i, (y0, y1) in enumerate(zip(np.linspace(3.95, 0.45, 8)[:-1], np.linspace(3.95, 0.45, 8)[1:])):
            k.sheet([np.c_[x, 0 * x + y, 0.95 + 0.09 * np.sin(u * 26) * (1.1 - y / 6)] for y in (y0, (y0 + y1) / 2, y1)], (colour, CREAM)[i % 2], CLOTH)
        for i in range(5):
            q = k.sub(a + (b - a) * (i + 0.5) / 5, 4.03, 0.95, pi / 2)
            _ring(q, 0, 0, 0, 0.065, 0.012, GOLD, SHINY, 13)
    k.box(-0.86, 1.9, -0.6, 0.2, 0.05, 0.5, STEEL, SHINY)
    for i, c in enumerate((GREEN, "#f0912a")):
        k.turn(-0.84, 1.93, -0.72 + 0.22 * i, [0.001, 0.07, 0.07, 0.03, 0.03, 0.001], [0, 0, 0.22, 0.27, 0.33, 0.33], c, SHINY, n=15)
    k.solid(0, -0.95, 1.95, 0.15, 4, name="shower wall")
    k.solid(-0.95, 0, 0.15, 1.95, 4, name="shower wall")


@prop("bath")
def rubber_duck(k, colour="#ffd23a"):
    """Looks to +X, 0.5 long."""
    k.soft(0, 0.13, 0, 0.44, 0.27, 0.34, colour, SHINY, e=0.85, n=25, rows=15)
    k.path([(-0.14, 0.17, 0), (-0.22, 0.24, 0), (-0.26, 0.31, 0)], [0.1, 0.065, 0.012], colour, SHINY, bend=True)
    k.ball(0.1, 0.34, 0, 0.135, colour, SHINY)
    for s in (-1, 1):
        k.soft(-0.04, 0.17, 0.155 * s, 0.24, 0.13, 0.06, shade(colour, -0.08), SHINY, e=0.8, R=roll(0.25))
        k.ball(0.18, 0.385, 0.075 * s, (0.026, 0.034, 0.024), WHITE, SHINY, n=11, rows=8)
        k.ball(0.198, 0.388, 0.085 * s, 0.016, INK, SHINY, n=9, rows=7)
        for i in range(3):
            k.path([(-0.12 - 0.02 * i, 0.15 + 0.035 * i, 0.188 * s), (-0.02 - 0.02 * i, 0.125 + 0.035 * i, 0.192 * s)], 0.006, shade(colour, -0.3), n=4)
    for y, h in ((0.33, 0.026), (0.305, 0.018)):
        k.soft(0.245, y, 0, 0.13, h, 0.12, "#f0762a", SHINY, e=0.7, n=13, rows=7)
    k.path([(0.08, 0.46, 0), (0.05, 0.52, 0), (0.0, 0.53, 0)], [0.03, 0.02, 0.006], colour, SHINY, bend=True)


# ---------- stage ----------
@prop("stage")
def piano(k, colour="#3a2430"):
    """An upright piano; the player sits in front of it at +Z."""
    k.box(0, 1.7, -0.25, 3.3, 3.1, 0.75, colour, SHINY)
    k.box(0, 3.3, -0.22, 3.5, 0.1, 0.9, shade(colour, 0.12), SHINY)
    k.box(0, 0.1, 0, 3.4, 0.2, 1.2, shade(colour, 0.08), SHINY)
    for x in (-1, 1):
        k.box(1.62 * x, 1.0, 0.45, 0.16, 1.7, 0.75, colour, SHINY)
        k.turn(1.62 * x, 0.2, 0.72, [0.1, 0.13, 0.07, 0.11, 0.07, 0.1], [0, 0.1, 0.3, 0.7, 1.1, 1.3], shade(colour, 0.15), SHINY, n=17, round=True)
        k.box(0.85 * x, 2.55, 0.14, 1.35, 1.05, 0.04, shade(colour, 0.14))
        k.box(0.85 * x, 2.55, 0.165, 1.15, 0.85, 0.03, shade(colour, -0.1))
        k.path([(1.2 * x, 2.45, 0.18), (1.2 * x, 2.5, 0.38), (1.2 * x, 2.62, 0.4)], 0.025, GOLD, SHINY, bend=True)
        k.can(1.2 * x, 2.62, 0.4, 0.045, 0.24, CREAM, n=13)
        k.ball(1.2 * x, 2.92, 0.4, (0.03, 0.06, 0.03), "#ffb23e", GLOW, n=11, rows=8)
    k.box(0, 1.0, 0.15, 2.9, 1.0, 0.05, shade(colour, 0.14))
    k.box(0, 1.0, 0.18, 2.6, 0.75, 0.03, shade(colour, -0.1))
    k.box(0, 1.64, 0.48, 3.1, 0.14, 0.7, shade(colour, 0.05), SHINY)
    k.box(0, 1.715, 0.4, 3.0, 0.03, 0.5, RED, CLOTH)
    n = 28
    for i in range(n):
        x = -1.45 + 2.9 * (i + 0.5) / n
        k.box(x, 1.76, 0.56, 2.9 / n - 0.012, 0.07, 0.46, "#fbf6ec", SHINY)
        if i % 7 not in (2, 6) and i < n - 1:
            k.box(x + 1.45 / n, 1.81, 0.46, 0.055, 0.08, 0.28, INK, SHINY)
    k.box(0, 2.1, 0.22, 1.5, 0.06, 0.16, shade(colour, 0.12))
    for s in (-1, 1):
        k.box(0.27 * s, 2.45, 0.22, 0.52, 0.66, 0.02, CREAM, R=rot(0.12 * s) @ tilt(-0.1))
        for j in range(4):
            for q in range(3):
                k.box(0.27 * s, 2.66 - 0.14 * j - 0.02 * q, 0.245 + 0.01 * j * 0, 0.4, 0.005, 0.005, INK, R=rot(0.12 * s))
            for q in range(4):
                k.ball(0.27 * s - 0.15 + 0.1 * q, 2.63 - 0.14 * j + 0.02 * (q * 7 % 3), 0.25, (0.014, 0.011, 0.006), INK, n=7, rows=5)
    for x in (-0.18, 0, 0.18):
        k.soft(x, 0.24, 0.62, 0.09, 0.05, 0.3, GOLD, SHINY, e=0.5)
    k.solid(0, 0.05, 3.5, 1.5, 3.3, name="piano")


@prop("stage")
def drum_kit(k, colour=RED):
    """The drummer sits behind it at -Z."""
    def drum(x, y, z, r, h, R=np.eye(3)):
        g = k.sub(x, y, z, R=R)
        g.turn(0, 0, 0, [r, r], [0, h], colour, SHINY, n=37)
        for q in (0, h):
            g.turn(0, q - 0.03, 0, [r, r + 0.035, r + 0.035, r], [0, 0, 0.06, 0.06], STEEL, SHINY, n=37)
            g.can(0, q - 0.015, 0, r - 0.005, 0.03, CREAM, n=37)
        for i in range(8):
            a = i * pi / 4
            g.rod((1.03 * r * cos(a), 0.03, 1.03 * r * sin(a)), (1.03 * r * cos(a), h - 0.03, 1.03 * r * sin(a)), 0.015, STEEL, SHINY, 6)
            g.ball(1.03 * r * cos(a), h / 2, 1.03 * r * sin(a), 0.035, STEEL, SHINY, n=9, rows=6)
        return g

    g = drum(0, 0.85, 0.1, 0.85, 0.75, tilt(pi / 2))
    g.can(0, 0.77, 0, 0.45, 0.01, INK, n=33)
    k.label(0, 0.85, 0.9, 0.7, 0.3, "ГУРТ", INK)
    for s in (-1, 1):
        k.rod((0.7 * s, 0.6, 0.3), (1.0 * s, 0.02, 0.6), 0.03, STEEL, SHINY)
        k.rod((0.12 * s, 1.6, 0.4), (0.4 * s, 2.0, 0.35), 0.03, STEEL, SHINY)
    drum(-0.48, 1.85, 0.3, 0.38, 0.42, tilt(-0.3))
    drum(0.48, 1.85, 0.3, 0.42, 0.46, tilt(-0.3))
    drum(1.35, 0.55, -0.45, 0.5, 0.75)
    drum(-1.2, 1.2, -0.5, 0.42, 0.26, tilt(-0.1))
    for i in range(3):
        a = i * 2 * pi / 3 + 0.5
        k.rod((1.35 + 0.45 * cos(a), 0.0, -0.45 + 0.45 * sin(a)), (1.35 + 0.5 * cos(a), 0.9, -0.45 + 0.5 * sin(a)), 0.025, STEEL, SHINY, 8)
        k.rod((-1.2 + 0.4 * cos(a), 0.02, -0.5 + 0.4 * sin(a)), (-1.2, 0.5, -0.5), 0.025, STEEL, SHINY, 8)
    k.rod((-1.2, 0.5, -0.5), (-1.2, 1.2, -0.5), 0.035, STEEL, SHINY)
    for x, y, z, r, a in ((-1.75, 2.75, 0.35, 0.62, 0.25), (1.7, 2.9, 0.3, 0.68, -0.25), (-2.0, 1.7, -0.45, 0.45, 0.0)):  # cymbals
        k.rod((x, 0.45, z), (x, y + 0.12, z), 0.028, STEEL, SHINY)
        for i in range(3):
            b = i * 2 * pi / 3
            k.rod((x, 0.6, z), (x + 0.42 * cos(b), 0.02, z + 0.42 * sin(b)), 0.022, STEEL, SHINY, 7)
        q = k.sub(x, y, z, R=roll(a))
        for j in range(2 if r < 0.5 else 1):
            q.turn(0, -0.09 * j, 0, [r, 0.6 * r, 0.22 * r, 0.12 * r, 0.001], [0, 0.03, 0.05, 0.1, 0.11], GOLD, SHINY, n=37)
        for w in (0.45, 0.7, 0.88):
            q.path([(w * r * c, 0.045 * (1 - w) + 0.012, w * r * s) for c, s in _circle(1, 29)], 0.005, shade(GOLD, -0.25), n=4)
    k.can(0.0, 0.95, -1.35, 0.42, 0.16, INK, CLOTH)
    k.rod((0, 0.1, -1.35), (0, 0.95, -1.35), 0.05, STEEL, SHINY)
    for i in range(3):
        a = i * 2 * pi / 3
        k.rod((0, 0.5, -1.35), (0.4 * cos(a), 0.02, -1.35 + 0.4 * sin(a)), 0.03, STEEL, SHINY)
    k.solid(0, 0, 4.2, 1.4, 2.2, name="drum kit")


@prop("stage", stand=True)
def microphone(k, colour=INK, stand=False):
    """Held by the handle; stand=True puts it on a floor stand 2.4 tall with the place on the floor."""
    g = k if not stand else k.sub(0, 2.3, 0.35, R=tilt(0.9))
    g.turn(0, -0.3, 0, [0.001, 0.045, 0.05, 0.075, 0.08], [0, 0, 0.05, 0.42, 0.5], colour, SHINY, n=21)
    g.turn(0, 0.2, 0, [0.08, 0.1, 0.1, 0.08], [0, 0.01, 0.05, 0.06], GOLD, SHINY, n=25)
    g.ball(0, 0.33, 0, (0.125, 0.14, 0.125), GREY, SHINY)
    for i in range(6):
        a = i * pi / 6
        g.path([(0.128 * cos(q) * cos(a), 0.33 + 0.143 * sin(q), 0.128 * cos(q) * sin(a)) for q in np.linspace(0, 2 * pi, 21)], 0.006, STEEL, SHINY, n=4)
    for y in (-0.07, 0, 0.07):
        r = 0.128 * (1 - (y / 0.143) ** 2) ** 0.5
        g.path([(r * a, 0.33 + y, r * b) for a, b in _circle(1, 25)], 0.006, STEEL, SHINY, n=4)
    g.box(0, 0.05, 0.075, 0.035, 0.08, 0.02, RED, SHINY)
    if stand:
        k.turn(0, 0, 0, [0.001, 0.5, 0.52, 0.45, 0.08, 0.05], [0, 0, 0.05, 0.09, 0.13, 0.2], IRON, SHINY, n=33)
        k.rod((0, 0.15, 0), (0, 2.1, 0), 0.035, STEEL, SHINY)
        k.can(0, 1.25, 0, 0.06, 0.16, INK, n=15)
        k.rod((0, 2.05, -0.05), (0, 2.2, 0.2), 0.04, INK)
        k.path([(0, 2.1, 0.08), (0.12, 1.6, 0.1), (0.05, 0.6, 0.08), (0.3, 0.1, 0.3), (0.7, 0.03, 0.2)], 0.018, INK, n=6, bend=True)
        k.solid(0, 0, 0.5, 0.5, 2.3, name="microphone stand")


@prop("stage")
def spotlight(k, colour=INK, light="#ffe9a8", aim=0.35):
    """A theatre lamp on a tripod, shines to +Z."""
    for i in range(3):
        a = i * 2 * pi / 3 + pi / 6
        k.rod((0, 1.0, 0), (0.75 * cos(a), 0.05, 0.75 * sin(a)), 0.04, IRON)
        k.ball(0.75 * cos(a), 0.05, 0.75 * sin(a), 0.07, INK, n=11, rows=8)
        k.rod((0, 0.4, 0), (0.42 * cos(a), 0.45, 0.42 * sin(a)), 0.02, IRON, n=7)
    k.rod((0, 0.35, 0), (0, 2.7, 0), 0.045, STEEL, SHINY)
    for y in (1.0, 1.9):
        k.can(0, y, 0, 0.075, 0.14, IRON, n=15)
        k.rod((0.05, y + 0.07, 0), (0.18, y + 0.07, 0), 0.02, RED)
    k.path([(-0.5, 3.3, 0), (-0.5, 2.8, 0), (0, 2.65, 0), (0.5, 2.8, 0), (0.5, 3.3, 0)], 0.04, IRON, bend=False)
    g = k.sub(0, 3.3, 0, R=tilt(aim))
    g.turn(0, 0, 0, [0.001, 0.26, 0.36, 0.42, 0.44, 0.4], [-0.6, -0.58, -0.35, 0.3, 0.42, 0.42], colour, SHINY, R=FRONT, n=33)
    for i in range(5):
        r = 0.3 + 0.03 * i
        g.path([(r * 1.08 * a, r * 1.08 * b, -0.45 + 0.1 * i) for a, b in _circle(1, 25)], 0.018, IRON, n=6)
    g.turn(0, 0, 0.34, [0.4, 0.3, 0.001], [0, 0.05, 0.09], light, GLOW, R=FRONT, n=33)
    for i in range(4):  # barn doors
        q = g.sub(0, 0, 0.42, R=roll(i * pi / 2))
        q.box(0, 0.5, 0.18, 0.62, 0.03, 0.4, colour, R=tilt(-0.5))
        q.rod((-0.28, 0.42, 0.02), (0.28, 0.42, 0.02), 0.02, STEEL, SHINY, 7)
    for s in (-1, 1):
        g.can(0.42 * s, 0, 0, 0.09, 0.1 * s, STEEL, SHINY, R=roll(-pi / 2), n=15)
    k.solid(0, 0, 1.2, 1.2, 3.6, name="spotlight")


@prop("stage")
def speaker(k, colour=INK, h=3.0):
    """A big loudspeaker, 1.6 wide."""
    k.box(0, h / 2 + 0.06, 0, 1.6, h, 1.1, colour)
    for s in (-1, 1):
        for y in (0.12, h):
            for z in (-0.5, 0.5):
                k.soft(0.77 * s, y, z, 0.16, 0.18, 0.16, STEEL, SHINY, e=0.5, n=11, rows=8)
        k.box(0.81 * s, h * 0.6, 0, 0.03, 0.2, 0.5, IRON)
    k.box(0, h / 2 + 0.06, 0.56, 1.42, h - 0.2, 0.03, shade(colour, 0.14))
    for y, r in ((h * 0.3, 0.56), (h * 0.68, 0.36), (h * 0.88, 0.17)):
        k.turn(0, y, 0.57, [r + 0.07, r + 0.07, r, r, 0.82 * r, 0.4 * r, 0.36 * r], [0, 0.04, 0.06, 0.02, 0.05, -0.12, -0.12], GREY, SHINY, R=FRONT, n=37)
        k.turn(0, y, 0.58, [0.96 * r, 0.8 * r, 0.42 * r], [0.03, 0.05, -0.06], "#3a3644", CLOTH, R=FRONT, n=37)
        k.ball(0, y, 0.55, (0.38 * r, 0.38 * r, 0.24 * r), GOLD, SHINY, n=21, rows=13)
        for i in range(8):
            a = i * pi / 4 + 0.2
            k.ball((r + 0.035) * cos(a), y + (r + 0.035) * sin(a), 0.62, 0.02, STEEL, SHINY, n=7, rows=5)
    k.box(0.5, 0.16, 0.58, 0.3, 0.07, 0.02, GOLD, SHINY)
    k.ball(-0.58, 0.18, 0.59, 0.03, "#7af0a0", GLOW, n=9, rows=6)
    k.solid(0, 0, 1.6, 1.15, h, name="speaker")


# ---------- food and kitchen ----------
@prop("home")
def kettle(k, colour=RED, steam=False):
    k.turn(0, 0, 0, [0.001, 0.4, 0.44, 0.45, 0.36, 0.2, 0.17], [0, 0, 0.05, 0.2, 0.46, 0.58, 0.58], colour, SHINY, n=37, round=True)
    k.turn(0, 0.57, 0, [0.2, 0.2, 0.12, 0.04, 0.001], [0, 0.03, 0.08, 0.1, 0.1], shade(colour, -0.15), SHINY, n=29)
    k.ball(0, 0.71, 0, 0.055, INK, SHINY, n=13, rows=9)
    k.path([(0.38, 0.22, 0), (0.55, 0.34, 0), (0.62, 0.52, 0), (0.7, 0.58, 0)], [0.1, 0.075, 0.055, 0.05], colour, SHINY, bend=True)
    k.can(0.7, 0.575, 0, 0.055, 0.03, STEEL, SHINY, R=roll(-0.6), n=13)
    k.path([(-0.34, 0.42, 0), (-0.42, 0.85, 0), (0, 1.02, 0), (0.42, 0.85, 0), (0.32, 0.46, 0)], 0.03, STEEL, SHINY, bend=True)
    k.path([(-0.24, 0.965, 0), (0, 1.02, 0), (0.24, 0.965, 0)], 0.055, WOOD, bend=True)
    k.turn(0, 0.04, 0, [0.44, 0.455, 0.44], [0, 0.02, 0.04], STEEL, SHINY, n=37)
    for i in range(12):  # painted flowers
        a = i * 2 * pi / 12
        k.ball(0.452 * cos(a), 0.24 + 0.02 * (i % 2), 0.452 * sin(a), 0.028, (CREAM, GOLD)[i % 2], n=8, rows=6)
    if steam:
        for i in range(3):
            k.ball(0.78 + 0.1 * i, 0.72 + 0.16 * i, 0.03 * (-1) ** i, 0.07 + 0.035 * i, WHITE, CLOTH, n=13, rows=9)


@prop("home")
def microwave(k, colour=STEEL, lit=False):
    k.box(0, 0.42, 0, 1.5, 0.78, 0.9, colour, SHINY)
    for x in (-0.6, 0.6):
        for z in (-0.32, 0.32):
            k.can(x, 0, z, 0.05, 0.05, INK, n=11)
    k.box(-0.22, 0.42, 0.46, 1.02, 0.72, 0.05, INK, SHINY)
    k.box(-0.24, 0.42, 0.485, 0.78, 0.5, 0.02, "#ffcf7a" if lit else "#3a3644", GLOW if lit else GLASS)
    for i in range(5):
        k.box(-0.24, 0.24 + 0.09 * i, 0.498, 0.76, 0.008, 0.005, INK)
    k.path([(0.22, 0.2, 0.49), (0.22, 0.22, 0.57), (0.22, 0.62, 0.57), (0.22, 0.64, 0.49)], 0.028, STEEL, SHINY)
    k.box(0.53, 0.42, 0.46, 0.4, 0.72, 0.05, shade(INK, 0.15))
    k.box(0.53, 0.67, 0.49, 0.32, 0.13, 0.02, "#0f2a24")
    k.label(0.53, 0.67, 0.505, 0.28, 0.11, "12:00", "#0f2a24")
    for i in range(9):
        k.box(0.43 + 0.1 * (i % 3), 0.52 - 0.09 * (i // 3), 0.495, 0.075, 0.06, 0.02, CREAM, SHINY)
    k.box(0.48, 0.18, 0.495, 0.17, 0.09, 0.02, GREEN, SHINY)
    k.box(0.64, 0.18, 0.495, 0.1, 0.09, 0.02, RED, SHINY)
    for i in range(6):
        k.box(0.755, 0.3 + 0.06 * i, 0, 0.01, 0.025, 0.4, INK)
    k.solid(0, 0, 1.5, 0.95, 0.85, name="microwave")


@prop("market")
def burger(k):
    """0.7 wide, for a plate or a hand."""
    k.turn(0, 0, 0, [0.001, 0.31, 0.35, 0.34, 0.001], [0, 0, 0.05, 0.12, 0.13], "#d98f3f", n=37, round=True)
    a = np.linspace(0, 2 * pi, 73)
    for y, r, w, c in ((0.13, 0.36, 0.035, "#6fb545"), (0.27, 0.36, 0.03, "#8ac858")):
        ring = lambda q, h: np.c_[q * np.cos(a), y + h * np.sin(11 * a) + 0.012, q * np.sin(a)]
        k.sheet([ring(0.05, 0), ring(0.28, 0.01), ring(r + 0.03, w)][::-1], c, CLOTH)
    k.turn(0, 0.16, 0, [0.001, 0.33, 0.36, 0.33, 0.001], [0, 0, 0.045, 0.09, 0.09], "#6b3a24", n=33)
    for i in range(18):
        b = 2.4 * i
        k.ball(0.355 * cos(b), 0.2 + 0.02 * sin(5 * i), 0.355 * sin(b), 0.025, "#55301f", n=7, rows=5)
    k.box(0, 0.262, 0, 0.56, 0.018, 0.56, "#ffc23a", SHINY, R=rot(0.4))
    for i in range(4):
        b = 0.4 + pi / 4 + i * pi / 2
        k.soft(0.36 * cos(b), 0.235, -0.36 * sin(b), 0.1, 0.09, 0.1, "#ffc23a", SHINY, e=0.7, n=9, rows=7)
        k.turn(0.13 * cos(b + 0.6), 0.29, 0.13 * sin(b + 0.6), [0.001, 0.15, 0.16, 0.15, 0.001], [0, 0, 0.018, 0.036, 0.036], RED, SHINY, n=25)
    k.turn(0, 0.33, 0, [0.001, 0.35, 0.37, 0.33, 0.2, 0.001], [0, 0, 0.06, 0.18, 0.28, 0.31], "#e09a48", SHINY, n=37, round=True)
    for i in range(26):
        q, b = 0.29 * ((i + 0.5) / 26) ** 0.5, 2.4 * i
        k.ball(q * cos(b), 0.635 - 1.35 * q * q - 0.1 * q, q * sin(b), (0.022, 0.01, 0.014), "#fff0c8", R=rot(b), n=7, rows=5)


@prop("market")
def borscht(k, colour=BLUE):
    """A painted bowl of borscht with cream, a spoon beside it."""
    k.turn(0, 0, 0, [0.001, 0.2, 0.21, 0.36, 0.48, 0.5, 0.45, 0.3, 0.001], [0, 0, 0.03, 0.1, 0.27, 0.32, 0.3, 0.13, 0.1], WHITE, SHINY, n=41)
    k.can(0, 0.24, 0, 0.445, 0.012, "#b02038", WATER, n=41)
    for i in range(16):
        a = i * pi / 8
        k.ball(0.465 * cos(a), 0.235, 0.465 * sin(a), 0.026, (colour, RED)[i % 2], n=8, rows=6)
    k.turn(0, 0.3, 0, [0.49, 0.507, 0.49], [0, 0.012, 0.024], colour, SHINY, n=41)
    k.ball(0.04, 0.265, 0.02, (0.16, 0.05, 0.13), WHITE, SHINY)
    k.path([(-0.06, 0.29, 0.0), (0.05, 0.315, 0.05), (0.1, 0.3, -0.04)], [0.05, 0.035, 0.01], WHITE, SHINY, bend=True)
    g = np.random.default_rng(5)
    for i in range(22):
        a, q = g.uniform(0, 2 * pi), g.uniform(0.17, 0.4)
        c = ("#5fa544", "#d8304a", "#f0912a", "#5fa544", "#e8c08a")[i % 5]
        if i % 5 in (0, 3):
            k.path([(q * cos(a), 0.257, q * sin(a)), (q * cos(a) + 0.04, 0.262, q * sin(a) + 0.03)], [0.012, 0.004], c, n=5)
        else:
            k.box(q * cos(a), 0.256, q * sin(a), 0.07, 0.025, 0.045, c, R=rot(a))
    k.ball(0.7, 0.04, 0.12, (0.075, 0.025, 0.11), WOOD, n=17, rows=9)
    k.path([(0.7, 0.045, 0.02), (0.68, 0.05, -0.2), (0.66, 0.05, -0.42)], [0.024, 0.02, 0.028], WOOD, bend=True)
    for x, z in ((-0.62, 0.2), (-0.72, 0.02)):  # garlic buns
        k.ball(x, 0.08, z, (0.13, 0.09, 0.12), "#d98f3f", SHINY)
        for i in range(5):
            k.ball(x + 0.07 * cos(2.4 * i), 0.155, z + 0.06 * sin(2.4 * i), 0.014, "#6fb545", n=6, rows=5)


@prop("market")
def varenyky(k, colour=RED, steam=False):
    """A plate of dumplings with cream."""
    k.turn(0, 0, 0, [0.001, 0.28, 0.3, 0.52, 0.6, 0.6, 0.5, 0.28, 0.001], [0, 0, 0.02, 0.05, 0.11, 0.125, 0.08, 0.04, 0.035], WHITE, SHINY, n=41)
    k.path([(0.57 * a, 0.118, 0.57 * b) for a, b in _circle(1, 41)], 0.014, colour, n=6)
    for i in range(20):
        a = i * pi / 10
        k.ball(0.52 * cos(a), 0.1, 0.52 * sin(a), 0.016, colour if i % 2 else GOLD, n=7, rows=5)
    spots = [(0.3 * cos(i * 1.047), 0.1, 0.3 * sin(i * 1.047), i * 1.047) for i in range(6)] + [(0.13 * cos(2 * i + 1), 0.22, 0.13 * sin(2 * i + 1), 2 * i) for i in range(3)]
    for x, y, z, a in spots:  # half moons with a crimped edge
        g = k.sub(x, y, z, a, R=rot(-a) @ roll(0.15))
        g.soft(0, 0.025, 0, 0.21, 0.17, 0.33, "#f3dba6", SHINY, e=0.9, n=17, rows=9)
        for j in range(9):
            b = -1.35 + 0.3375 * j
            g.ball(0.06 + 0.07 * cos(b), -0.01, 0.17 * sin(b), (0.03, 0.02, 0.034), shade("#e6c786", 0.12 * (j % 2)), SHINY, n=8, rows=6)
    k.ball(0.02, 0.33, 0.02, (0.17, 0.055, 0.15), WHITE, SHINY)
    k.path([(0.1, 0.32, 0.1), (0.2, 0.25, 0.18), (0.25, 0.16, 0.24)], [0.05, 0.035, 0.02], WHITE, SHINY, bend=True)
    for i in range(9):
        k.box(0.02 + 0.09 * cos(2.4 * i), 0.372 - 0.01 * (i % 3), 0.08 * sin(2.4 * i), 0.03, 0.01, 0.012, "#5fa544", R=rot(i))
    if steam:
        for i in range(3):
            k.path([(-0.15 + 0.15 * i, 0.5, 0), (-0.1 + 0.15 * i, 0.65, 0.03), (-0.17 + 0.15 * i, 0.8, 0), (-0.12 + 0.15 * i, 0.95, 0)], [0.012, 0.02, 0.016, 0.004], WHITE, CLOTH, n=6, bend=True)


@prop("market")
def watermelon(k, cut=True):
    """A melon 1.1 long and a slice beside it."""
    g = "#3f8f3f"
    k.soft(0, 0.42, 0, 1.15, 0.84, 0.86, g, SHINY, e=0.92, n=37, rows=21)
    for i in range(9):
        a = i * 2 * pi / 9
        p = []
        for j, u in enumerate(np.linspace(0.12, pi - 0.12, 21)):
            b = a + 0.09 * (-1) ** j
            p.append((-0.578 * cos(u), 0.42 + 0.425 * sin(u) * cos(b), 0.435 * sin(u) * sin(b)))
        k.path(p, 0.022, "#1f5a2c", SHINY, n=6)
    k.path([(-0.56, 0.44, 0), (-0.68, 0.52, 0.02), (-0.72, 0.62, -0.04)], [0.035, 0.025, 0.015], "#8a7a3a", bend=True)
    if cut:
        q = k.sub(0.35, 0.02, 0.75, 0.25)
        for s in (-1, 1):
            for r0, r1, c in ((0.001, 0.36, "#f0445a"), (0.36, 0.4, "#f7e3c0"), (0.4, 0.45, g)):
                q.sheet([[(r * cos(a), 0.45 - r * sin(a) + 0.0, 0.07 * s) for a in np.linspace(0, pi, 21)] for r in (r0, r1)], c, CLOTH)
            for i in range(8):
                a, r = 0.35 + 0.35 * i, 0.27 if i % 2 else 0.18
                q.ball(r * cos(a), 0.45 - r * sin(a), 0.075 * s, (0.014, 0.022, 0.008), INK, SHINY, n=7, rows=5)
        q.sheet([[(0.45 * cos(a), 0.45 - 0.45 * sin(a), z) for a in np.linspace(0, pi, 21)] for z in (-0.07, 0.07)], g, CLOTH)
        q.box(0, 0.45, 0, 0.72, 0.01, 0.14, "#f0445a")


# ---------- castle ----------
@prop("castle", open=0.7)
def chest(k, colour=WOOD, open=0.0, gold=True):
    """A treasure chest; open from 0 to 1."""
    for i in range(4):
        k.box(0, 0.16 + 0.2 * i, 0.44, 1.7, 0.195, 0.09, shade(colour, 0.05 * (-1) ** i))
        k.box(0, 0.16 + 0.2 * i, -0.44, 1.7, 0.195, 0.09, shade(colour, 0.05 * (-1) ** i))
        for x in (-0.82, 0.82):
            k.box(x, 0.16 + 0.2 * i, 0, 0.09, 0.195, 0.86, shade(colour, 0.05 * (-1) ** i))
    k.box(0, 0.06, 0, 1.65, 0.06, 0.85, DARKWOOD)
    for x in (-0.72, 0, 0.72):
        k.box(x, 0.46, 0.49, 0.13, 0.84, 0.03, GOLD, SHINY)
        for y in (0.15, 0.5, 0.78):
            k.ball(x, y, 0.51, 0.028, IRON, SHINY, n=8, rows=6)
    for y in (0.05, 0.86):
        k.box(0, y, 0.49, 1.78, 0.09, 0.03, GOLD, SHINY)
    g = k.sub(0, 0.9, -0.46, R=tilt(-1.9 * open))
    a = np.linspace(0, pi, 9)
    for i in range(8):  # a barrel lid of boards
        b = (a[i] + a[i + 1]) / 2
        g.box(0, 0.4 * sin(b), 0.46 - 0.44 * cos(b), 1.7, 0.07, 0.185, shade(colour, 0.05 * (-1) ** i), R=tilt(-(pi / 2 - b) * 1.0))
    for x in (-0.72, 0, 0.72):
        g.path([(x, 0.44 * sin(b), 0.46 - 0.48 * cos(b)) for b in np.linspace(0, pi, 15)], 0.05, GOLD, SHINY, n=8)
    for x in (-0.82, 0.82):
        g.sheet([[(x, 0.41 * r * sin(b), 0.46 - 0.44 * r * cos(b)) for b in a] for r in (0.001, 1.0)], shade(colour, -0.12), CLOTH)
    g.box(0, 0.02, 0.95, 0.24, 0.26, 0.05, GOLD, SHINY)
    g.ball(0, 0.0, 0.98, (0.03, 0.045, 0.02), INK, n=9, rows=7)
    for s in (-1, 1):
        k.path([(0.87 * s, 0.58, -0.16), (0.97 * s, 0.48, -0.1), (0.97 * s, 0.48, 0.1), (0.87 * s, 0.58, 0.16)], 0.025, IRON, bend=True)
    if gold and open > 0.05:
        k.soft(0, 0.76, 0, 1.5, 0.3, 0.76, GOLD, SHINY, e=0.7)
        r = np.random.default_rng(8)
        for i in range(60):
            x, z = r.uniform(-0.68, 0.68), r.uniform(-0.32, 0.32)
            k.turn(x, 0.915 - 0.07 * (x / 0.7) ** 2 - 0.07 * (z / 0.35) ** 2, z, [0.001, 0.085, 0.085, 0.001], [0, 0, 0.022, 0.022], shade(GOLD, r.uniform(-0.12, 0.3)), SHINY, R=tilt(r.uniform(-0.7, 0.7)) @ roll(r.uniform(-0.7, 0.7)), n=17)
        for x, z, c in ((-0.4, 0.15, RED), (0.35, -0.05, TEAL), (0.05, 0.22, "#8d63c9")):
            k.turn(x, 0.92, z, [0.001, 0.09, 0.05, 0.001], [-0.1, 0, 0.05, 0.05], c, SHINY, n=7)
    k.solid(0, 0, 1.8, 1.0, 1.2, name="chest")


@prop("castle")
def cannon(k, colour=IRON):
    """Points to +X."""
    g = k.sub(0.1, 1.0, 0, R=roll(-pi / 2 + 0.12))
    g.turn(0, 0, 0, [0.001, 0.09, 0.1, 0.34, 0.36, 0.33, 0.33, 0.27, 0.26, 0.31, 0.31, 0.2, 0.19, 0.001], [-1.15, -1.12, -1.0, -0.88, -0.7, -0.66, 0.0, 0.05, 1.25, 1.32, 1.45, 1.45, 0.8, 0.8], colour, SHINY, n=33)
    for y, r in ((-0.6, 0.345), (0.0, 0.34), (0.6, 0.29), (1.2, 0.29)):
        g.turn(0, y, 0, [r - 0.02, r + 0.02, r + 0.02, r - 0.02], [0, 0.01, 0.08, 0.09], GOLD, SHINY, n=33)
    g.can(0, 1.0, 0, 0.19, 0.02, INK)
    k.path([(-0.62, 1.3, 0), (-0.66, 1.5, 0.03), (-0.6, 1.62, 0.08)], 0.018, CREAM, n=6, bend=True)
    k.ball(-0.6, 1.64, 0.08, 0.04, "#ff9a3a", GLOW, n=9, rows=7)
    for z in (-0.42, 0.42):
        for x0, y0, x1, y1 in ((-1.3, 0.28, 0.55, 0.62),):
            k.path([(x0, y0, z), (-0.5, 0.45, z), (x1, y1, z)], [0.1, 0.13, 0.15], WOOD)
        for x, r in ((0.35, 0.55), (-0.95, 0.36)):
            _ring(k, x, r, 1.32 * z, r - 0.05, 0.065, DARKWOOD, n=33)
            _ring(k, x, r, 1.32 * z, r + 0.01, 0.03, IRON, SHINY, 33)
            for i in range(8):
                a = i * pi / 4
                k.rod((x, r, 1.32 * z), (x + (r - 0.06) * cos(a), r + (r - 0.06) * sin(a), 1.32 * z), 0.04, WOOD, n=8)
            k.can(x, r, 1.32 * z - 0.09, 0.11, 0.18, IRON, SHINY, R=FRONT, n=15)
    for x, y in ((0.35, 0.55), (-0.95, 0.36)):
        k.rod((x, y, -0.6), (x, y, 0.6), 0.06, IRON)
    for x, y, z in ((1.6, 0.17, 0.75), (1.95, 0.17, 0.7), (1.77, 0.17, 1.02), (1.77, 0.45, 0.83)):
        k.ball(x, y, z, 0.175, IRON, SHINY)
    k.solid(0.1, 0, 2.9, 1.4, 1.3, name="cannon")


@prop("castle")
def throne(k, colour=RED):
    """The seat is at 1.05 and faces +Z."""
    k.box(0, 0.12, 0.1, 2.1, 0.24, 1.9, DARKWOOD)
    k.box(0, 0.6, 0, 1.6, 0.75, 1.3, GOLD, SHINY)
    k.box(0, 0.6, 0.66, 1.2, 0.5, 0.04, shade(GOLD, -0.25))
    k.soft(0, 0.98, 0.05, 1.35, 0.22, 1.2, colour, CLOTH, e=0.5)
    k.box(0, 2.3, -0.62, 1.6, 2.8, 0.2, GOLD, SHINY)
    k.soft(0, 2.2, -0.5, 1.25, 2.2, 0.2, colour, CLOTH, e=0.3)
    for i in range(12):  # buttons in the padding
        k.ball(-0.4 + 0.4 * (i % 3), 1.5 + 0.47 * (i // 3), -0.4, (0.05, 0.05, 0.025), GOLD, SHINY, n=11, rows=7)
    for s in (-1, 1):
        k.turn(0.82 * s, 0.24, -0.62, [0.12, 0.09, 0.11, 0.09, 0.13], [0, 0.2, 1.6, 3.2, 3.5], GOLD, SHINY, n=19, round=True)
        k.ball(0.82 * s, 3.9, -0.62, 0.17, GOLD, SHINY)
        k.turn(0.82 * s, 0.24, 0.6, [0.12, 0.08, 0.11, 0.08, 0.1], [0, 0.2, 0.7, 1.2, 1.4], GOLD, SHINY, n=19, round=True)
        k.soft(0.82 * s, 1.72, 0.0, 0.26, 0.16, 1.35, colour, CLOTH, e=0.5)
        k.ball(0.82 * s, 1.72, 0.68, 0.16, GOLD, SHINY)
        k.path([(0.75 * s, 3.55, -0.62), (0.5 * s, 3.9, -0.62), (0.22 * s, 3.8, -0.62), (0, 4.2, -0.62)], 0.08, GOLD, SHINY, bend=True)
    k.turn(0, 3.75, -0.5, [0.001, 0.22, 0.24, 0.16, 0.001], [0, 0, 0.03, 0.09, 0.1], GOLD, SHINY, R=FRONT, n=29)
    k.ball(0, 3.75, -0.4, (0.13, 0.13, 0.06), "#3fa0e0", SHINY)
    for i in range(5):
        k.ball(-0.5 + 0.25 * i, 0.6, 0.69, (0.06, 0.09, 0.025), (RED, TEAL)[i % 2], SHINY, n=11, rows=8)
    k.solid(0, 0.1, 1.5, 1.2, 1.0, name="throne")
    k.solid(0, -0.62, 1.9, 0.3, 3.8, name="throne back")


@prop("castle")
def sword(k, colour=RED):
    """The hand holds the hilt, the blade points up."""
    for s in (-1, 1):
        y = np.linspace(0.16, 1.85, 9)
        w = np.r_[np.full(7, 0.085), 0.06, 0.002]
        k.sheet([np.c_[0 * y, y, 0 * y + 0.028 * s], np.c_[w, y, 0 * y]][::-s], STEEL, SHINY)
        k.sheet([np.c_[0 * y, y, 0 * y + 0.028 * s], np.c_[-w, y, 0 * y]][::s], shade(STEEL, 0.4), SHINY)
        k.box(0, 0.75, 0.024 * s, 0.028, 1.1, 0.012, GREY)
    k.path([(-0.3, 0.17, 0), (-0.16, 0.12, 0), (0, 0.13, 0), (0.16, 0.12, 0), (0.3, 0.17, 0)], [0.05, 0.035, 0.05, 0.035, 0.05], GOLD, SHINY, bend=True)
    for s in (-1, 1):
        k.ball(0.32 * s, 0.18, 0, 0.055, GOLD, SHINY, n=13, rows=9)
        k.ball(0, 0.13, 0.045 * s, (0.035, 0.035, 0.02), colour, SHINY, n=11, rows=7)
    for i in range(8):
        k.turn(0, -0.17 + 0.034 * i, 0, [0.036, 0.045, 0.036], [0, 0.017, 0.034], (DARKWOOD, shade(DARKWOOD, 0.15))[i % 2], CLOTH, n=13)
    k.ball(0, -0.23, 0, 0.075, GOLD, SHINY)
    k.ball(0, -0.23, 0.06, (0.035, 0.035, 0.025), colour, SHINY, n=11, rows=7)


@prop("castle")
def shield(k, colour=BLUE, sign=GOLD):
    """Faces +Z, 1.5 tall; the hand holds it from behind."""
    v = np.linspace(0, 1, 15)
    w = 0.58 * np.where(v < 0.45, 1.0, np.sqrt(np.maximum(0.0, 1 - ((v - 0.45) / 0.55) ** 2)))
    y = 0.72 - 1.5 * v
    skin = lambda q, z: [[(b * w_ * q, 0.72 - (0.72 - y_ if q == 1 else (0.72 - y_) * q + 0.75 * (1 - q)), 0.16 * (1 - b * b) * (1 - v_ * v_) + z) for b in np.linspace(-1, 1, 15)] for v_, w_, y_ in zip(v, w, y)]
    k.sheet(skin(1.0, 0.0), IRON, CLOTH)
    k.sheet(skin(0.98, 0.03), colour, CLOTH)
    k.path([(-0.58, 0.72, 0.02), (0, 0.72, 0.17), (0.58, 0.72, 0.02)], 0.045, STEEL, SHINY, bend=True)
    for s in (-1, 1):
        k.path([(s * w_, y_, 0.02) for w_, y_ in zip(w, y)], 0.045, STEEL, SHINY)
        for i in range(5):
            k.ball(s * 0.57 * (1 if i < 3 else 0.9 - 0.25 * (i - 3)), 0.55 - 0.26 * i, 0.06, 0.03, GOLD, SHINY, n=9, rows=6)
    k.box(0, 0.06, 0.19, 0.14, 1.2, 0.05, sign, SHINY, R=tilt(0.05))
    k.box(0, 0.22, 0.17, 1.0, 0.14, 0.05, sign, SHINY)
    k.turn(0, 0.22, 0.19, [0.2, 0.17, 0.08, 0.001], [0, 0.04, 0.1, 0.12], STEEL, SHINY, R=FRONT, n=25)
    k.path([(-0.2, 0.15, 0.0), (-0.2, 0.1, -0.1), (0.2, 0.1, -0.1), (0.2, 0.15, 0.0)], 0.035, DARKWOOD, CLOTH, bend=True)


@prop("castle")
def crown(k, colour=GOLD):
    """0.5 wide with the place at its bottom: put it on a head (y = the top of the head) or on a pillow."""
    k.turn(0, 0, 0, [0.25, 0.27, 0.27, 0.25], [0, 0, 0.1, 0.1], colour, SHINY, n=41)
    k.turn(0, -0.01, 0, [0.24, 0.29, 0.29, 0.24], [0, 0, 0.04, 0.04], WHITE, CLOTH, n=41)
    for i in range(8):
        a = i * pi / 4
        c, s = cos(a), sin(a)
        d = pi / 8
        h = 0.32 if i % 2 == 0 else 0.25
        for q in (0.0, 0.015):
            r = 0.262 - q
            k.sheet([[(r * cos(a - d), 0.1, r * sin(a - d)), (r * c, 0.1, r * s), (r * cos(a + d), 0.1, r * sin(a + d))], [(1.08 * r * c, h, 1.08 * r * s)] * 3], colour, CLOTH)
        k.ball(0.285 * c, h + 0.015, 0.285 * s, 0.034, colour if i % 2 else RED, SHINY, n=11, rows=8)
        k.ball(0.272 * c, 0.06, 0.272 * s, (0.03, 0.034, 0.03), (RED, TEAL, "#8d63c9", BLUE)[i % 4], SHINY, n=11, rows=8)
        k.ball(0.272 * cos(a + d), 0.06, 0.272 * sin(a + d), 0.014, WHITE, SHINY, n=8, rows=6)
    for i in range(20):
        a = i * pi / 10
        k.ball(0.291 * cos(a), 0.01, 0.291 * sin(a), 0.01, INK, n=5, rows=4)


@prop("castle")
def torch(k, lit=True, wall=False, t=0.0):
    """Held by the handle; wall=True adds an iron holder behind it."""
    k.turn(0, -0.45, 0, [0.001, 0.035, 0.05, 0.075, 0.075], [0, 0, 0.1, 0.8, 0.85], DARKWOOD, n=15)
    for i in range(6):
        k.turn(0, 0.2 + 0.045 * i, 0, [0.08, 0.1, 0.08], [0, 0.022, 0.045], ("#e2cf9f", "#cdb585")[i % 2], CLOTH, n=17)
    k.turn(0, 0.44, 0, [0.08, 0.14, 0.15, 0.12], [0, 0.03, 0.12, 0.12], IRON, SHINY, n=21)
    for i in range(4):
        a = i * pi / 2
        k.rod((0.14 * cos(a), 0.5, 0.14 * sin(a)), (0.17 * cos(a), 0.66, 0.17 * sin(a)), 0.014, IRON, n=6)
    if lit:
        for r, h, c in ((0.15, 0.62, "#ff7a2e"), (0.11, 0.45, "#ffb23e"), (0.065, 0.28, "#ffe9a0")):
            w = 0.05 * sin(9 * t + 5 * r)
            k.path([(0, 0.52, 0), (0, 0.56 + 0.25 * h, 0.02 * (h < 0.5)), (w, 0.56 + 0.65 * h, 0.02), (-w, 0.58 + h, 0)], [0.6 * r, r, 0.6 * r, 0.004], c, GLOW, bend=True)
        for i in range(4):
            u = (i / 4 + 0.6 * t) % 1
            k.ball(0.14 * sin(7 * i), 0.9 + 0.5 * u, 0.1 * cos(5 * i), 0.018 * (1 - u) + 0.004, "#ffb23e", GLOW, n=6, rows=5)
    if wall:
        k.box(0, -0.05, -0.32, 0.22, 0.6, 0.05, IRON)
        for y in (-0.2, 0.12):
            k.path([(0, y, -0.3), (0, y, -0.1)], 0.03, IRON)
            k.path([(0.095 * a, y, 0.095 * b) for a, b in _circle(1, 17)], 0.022, IRON, n=7)
        _bolts(k, [(0.06 * s, y, -0.29) for s in (-1, 1) for y in (-0.3, 0.2)], 0.025, STEEL)


# ---------- fair ----------
@prop("fair")
def ferris_wheel(k, r=5.5, n=10, t=0.0, colour=RED):
    """12 tall, in the plane of X and Y."""
    y0 = r + 1.5
    for z in (-0.9, 0.9):
        for s in (-1, 1):
            k.rod((s * 0.48 * r, 0, 1.6 * z), (0, y0, z), 0.13, WHITE, SHINY, 13)
            k.box(s * 0.48 * r, 0.15, 1.6 * z, 0.8, 0.3, 0.8, "#b9b2aa")
            k.rod((s * 0.3 * r, 0.375 * y0, 1.37 * z), (-s * 0.12 * r, 0.75 * y0, 1.15 * z), 0.05, WHITE, n=7)
        k.rod((-0.3 * r, 0.375 * y0, 1.37 * z), (0.3 * r, 0.375 * y0, 1.37 * z), 0.07, WHITE)
        for q, w in ((r, 0.08), (0.72 * r, 0.05), (0.28 * r, 0.06)):
            _ring(k, 0, y0, 0.7 * z, q, w, colour, SHINY, 49)
        k.can(0, y0, 0.62 * z, 0.55, 0.35 * np.sign(z), GOLD, SHINY, R=FRONT, n=29)
    k.can(0, y0, -1.3, 0.2, 2.6, IRON, SHINY, R=FRONT, n=17)
    for i in range(n):
        a = 2 * pi * i / n + 0.25 * t
        c, s = cos(a), sin(a)
        for z in (-0.63, 0.63):
            k.rod((0.3 * c, y0 + 0.3 * s, z), (r * c, y0 + r * s, z), 0.04, WHITE, n=8)
            b = a + pi / n
            k.rod((0.72 * r * cos(b), y0 + 0.72 * r * sin(b), z), (r * c, y0 + r * s, z), 0.028, colour, n=6)
            k.ball(r * cos(b), y0 + r * sin(b), z * 1.15, 0.1, ("#ffe6a0", "#ff9a7a", "#a8e0c0")[i % 3], GLOW, n=11, rows=8)
        k.rod((r * c, y0 + r * s, -0.68), (r * c, y0 + r * s, 0.68), 0.06, IRON)
        g = k.sub(r * c, y0 + r * s, 0)  # a cabin always hangs down
        q = (RED, GOLD, TEAL, BLUE, "#8d63c9")[i % 5]
        g.turn(0, -1.35, 0, [0.001, 0.4, 0.56, 0.6, 0.55, 0.5, 0.001], [0, 0, 0.12, 0.5, 0.52, 0.2, 0.15], q, SHINY, n=25)
        g.turn(0, -0.9, 0, [0.6, 0.63, 0.63, 0.6], [0, 0, 0.07, 0.07], CREAM, n=25)
        g.turn(0, -0.22, 0, [0.72, 0.5, 0.12, 0.001], [0, 0.12, 0.26, 0.3], q, SHINY, n=25)
        for j in range(4):
            b = j * pi / 2 + pi / 4
            g.rod((0.52 * cos(b), -0.85, 0.52 * sin(b)), (0.52 * cos(b), -0.18, 0.52 * sin(b)), 0.025, CREAM, n=6)
    k.box(0, 0.25, 2.2, 3.2, 0.3, 1.5, WOOD, PLANKS)
    for i in range(3):
        k.box(-2.0 - 0.3 * i, 0.25 - 0.08 * i, 2.2, 0.32, 0.3 - 0.15 * i, 1.4, WOOD)
    k.solid(0, 0, r * 1.15, 3.6, 2 * r, name="ferris wheel")


@prop("fair")
def carousel(k, t=0.0, n=6):
    """A merry-go-round with horses, 6 wide and 5.6 tall."""
    k.turn(0, 0, 0, [0.001, 3.1, 3.1, 2.9, 2.9, 0.001], [0, 0, 0.3, 0.3, 0.4, 0.4], RED, SHINY, n=49)
    k.can(0, 0.39, 0, 2.88, 0.03, WOOD, PLANKS, n=49)
    k.turn(0, 0.4, 0, [0.7, 0.75, 0.6, 0.6, 0.8], [0, 0.2, 0.4, 3.3, 3.7], CREAM, SHINY, n=33)
    for i in range(8):
        a = i * pi / 4
        g = k.sub(0, 0, 0, a)
        g.box(0, 2.2, 0.6, 0.36, 2.2, 0.05, "#b8dcea", GLASS)
        for s in (-1, 1):
            g.box(0.2 * s, 2.2, 0.61, 0.05, 2.3, 0.06, GOLD, SHINY)
            g.box(0, 2.2 + 1.13 * s, 0.61, 0.42, 0.06, 0.06, GOLD, SHINY)
    m = 16
    for i in range(m):  # a striped tent roof with scallops and lamps
        a0, a1 = 2 * pi * i / m, 2 * pi * (i + 1) / m
        c = (RED, CREAM)[i % 2]
        k.sheet([[(r * cos(a), y, r * sin(a)) for a in np.linspace(a0, a1, 4)] for r, y in ((0.001, 5.6), (1.2, 4.85), (2.4, 4.3), (3.2, 4.1))], c, CLOTH)
        k.sheet([[(3.2 * cos(a), y - d * sin(pi * u), 3.2 * sin(a)) for u, a in zip(np.linspace(0, 1, 7), np.linspace(a0, a1, 7))] for y, d in ((4.12, 0), (3.8, 0.0), (3.75, 0.22))], (GOLD, RED)[i % 2], CLOTH)
        k.ball(3.22 * cos(a0), 4.1, 3.22 * sin(a0), 0.1, "#ffe6a0", GLOW, n=11, rows=8)
    k.can(0, 5.55, 0, 0.12, 0.3, GOLD, SHINY)
    k.ball(0, 5.98, 0, 0.18, GOLD, SHINY)
    for i in range(n):
        a = 2 * pi * i / n + 0.5 * t
        x, z = 2.2 * cos(a), 2.2 * sin(a)
        lift = 0.25 * sin(1.9 * t + 2.1 * i)
        k.rod((x, 0.4, z), (x, 4.3, z), 0.045, GOLD, SHINY, 11)
        for j in range(12):
            b = j * 0.9
            k.ball(x + 0.05 * cos(b), 0.6 + 0.3 * j, z + 0.05 * sin(b), 0.025, shade(GOLD, -0.2), SHINY, n=6, rows=5)
        horse(k.m, k.at(x, 0.62 + lift, z), float(np.arctan2(k.R[0, 2], k.R[2, 2])) - a - pi / 2, 0.55 * k.s, colour=(CREAM, "#c98f55", "#8f939f")[i % 3], saddle=(RED, TEAL, "#8d63c9")[i % 3], solid=False)
    k.solid(0, 0, 5.6, 5.6, 5, name="carousel")


@prop("fair")
def ticket_booth(k, text="КАСА", colour=RED):
    """A striped booth 2.6 wide, its window to +Z."""
    for i in range(8):
        k.box(-1.14 + 0.325 * i, 0.85, 0.9, 0.325, 1.5, 0.12, colour if i % 2 else CREAM)
        for x in (-1.24, 1.24):
            k.box(x, 0.85, -0.85 + 0.24 * i, 0.1, 1.5, 0.24, colour if i % 2 else CREAM)
    k.box(0, 2.0, -0.92, 2.5, 3.8, 0.1, colour)
    for x in (-1.2, 1.2):
        for z in (-0.88, 0.88):
            k.box(x, 2.0, z, 0.17, 3.9, 0.17, GOLD, SHINY)
    k.box(0, 0.08, 0, 2.7, 0.16, 2.1, DARKWOOD)
    k.box(0, 1.66, 0.98, 2.6, 0.12, 0.5, WOOD)
    k.box(0, 3.55, 0.92, 2.6, 0.7, 0.14, colour)
    k.label(0, 3.55, 1.0, 2.2, 0.56, text, colour)
    for i in range(11):
        for y in (3.18, 3.92):
            k.ball(-1.25 + 0.25 * i, y, 1.0, 0.055, "#ffe6a0", GLOW, n=9, rows=6)
    for i in range(12):  # a tent roof
        a0, a1 = 2 * pi * i / 12, 2 * pi * (i + 1) / 12
        k.sheet([[(r * cos(a), y, r * sin(a)) for a in np.linspace(a0, a1, 4)] for r, y in ((0.001, 5.4), (0.9, 4.6), (1.85, 4.0))], (colour, CREAM)[i % 2], CLOTH)
    k.rod((0, 5.3, 0), (0, 5.9, 0), 0.03, GOLD, SHINY)
    k.sheet([[(0, 5.88, 0), (0, 5.62, 0)], [(0.5, 5.75, 0.05), (0.5, 5.74, 0.05)]], GOLD, CLOTH)
    k.box(0, 1.76, 0.95, 0.5, 0.08, 0.3, IRON)
    for i in range(5):  # a strip of tickets
        k.box(0.62 + 0.0 * i, 1.7 - 0.17 * i if i else 1.73, 1.24 if i else 1.1, 0.2, 0.15 if i else 0.02, 0.02 if i else 0.25, (GOLD, CREAM)[i % 2])
    k.box(-0.8, 2.45, 0.92, 0.05, 1.5, 0.05, GOLD)
    k.box(0.8, 2.45, 0.92, 0.05, 1.5, 0.05, GOLD)
    k.solid(0, 0, 2.7, 2.2, 4, name="ticket booth")


@prop("fair")
def popcorn(k, colour=RED):
    """A striped bucket 0.55 tall, held by its middle."""
    n = 16
    for i in range(n):
        a = np.linspace(2 * pi * i / n, 2 * pi * (i + 1) / n, 4)
        k.sheet([[(r * cos(q), y, r * sin(q)) for q in a] for r, y in ((0.24, 0.26 + 0.02 * (i % 2)), (0.16, -0.26))], (colour, WHITE)[i % 2], CLOTH)
    k.can(0, -0.265, 0, 0.16, 0.012, WHITE, n=25)
    k.path([(0.242 * a, 0.27, 0.242 * b) for a, b in _circle(1, 29)], 0.012, WHITE, n=6)
    g = np.random.default_rng(1)
    for i in range(44):
        q, a = 0.2 * ((i % 30 + 0.5) / 30) ** 0.5, 2.4 * i
        x, y, z = q * cos(a), 0.3 + 0.13 * (1 - (q / 0.2) ** 2) - (0.03 if i > 30 else 0), q * sin(a)
        c = ("#fff6dc", "#ffe9a8", "#fffdf5")[i % 3]
        for j in range(3):
            d = g.normal(size=3) * 0.022
            k.ball(x + d[0], y + d[1], z + d[2], 0.034, c, n=8, rows=6)
    k.box(0, 0.0, 0.2, 0.22, 0.14, 0.01, GOLD, R=tilt(0.15))
    k.label(0, 0.0, 0.212, 0.2, 0.1, "КІНО", GOLD, R=tilt(0.15))


# ---------- animals ----------
@prop("animals")
def horse(k, colour="#a5673a", mane="#3a2430", saddle=None, t=0.0, solid=True):
    """Looks to +X, 3.4 long, its back at 2.5; saddle="#d23a2e" adds a saddle."""
    dark = shade(colour, -0.25)
    k.soft(-0.05, 2.05, 0, 2.3, 1.0, 0.95, colour, e=0.75, n=33, rows=17)
    k.ball(-0.85, 2.1, 0, (0.55, 0.58, 0.52), colour)
    k.ball(0.8, 2.05, 0, (0.5, 0.58, 0.46), colour)
    step = 0.18 * sin(4 * t)
    for i, (x, z) in enumerate(((-0.95, -0.28), (-0.95, 0.28), (0.85, -0.26), (0.85, 0.26))):
        d = step * (1 if i in (0, 3) else -1)
        knee = -0.12 if x < 0 else 0.03
        k.path([(x, 1.85, z), (x + knee + 0.5 * d, 1.05, z), (x + d, 0.55, z), (x + d, 0.22, z)], [0.27, 0.13, 0.085, 0.1], colour, bend=True)
        k.ball(x + knee + 0.5 * d, 1.02, z, (0.13, 0.14, 0.12), colour, n=15, rows=10)
        k.turn(x + d, 0.2, z, [0.1, 0.115, 0.095], [0, 0.04, 0.22], CREAM if i % 2 else colour, n=17)
        k.turn(x + d + 0.02, 0, z, [0.001, 0.16, 0.12, 0.001], [0, 0, 0.2, 0.21], INK, SHINY, n=17)
    k.path([(0.85, 2.2, 0), (1.2, 2.75, 0), (1.42, 3.25, 0)], [0.46, 0.33, 0.24], colour, bend=True)
    k.path([(1.36, 3.32, 0), (1.72, 3.14, 0), (2.08, 2.86, 0)], [0.27, 0.22, 0.17], colour, bend=True)
    k.ball(2.12, 2.84, 0, (0.2, 0.18, 0.18), dark)
    k.path([(1.55, 3.42, 0), (1.85, 3.2, 0), (2.12, 2.98, 0)], [0.03, 0.055, 0.04], CREAM, bend=True)
    for s in (-1, 1):
        _eye(k, 1.62, 3.28, 0.2 * s, 0.075, s)
        k.ball(2.24, 2.88, 0.09 * s, (0.03, 0.04, 0.03), INK, n=9, rows=7)
        k.path([(1.28, 3.48, 0.12 * s), (1.26, 3.65, 0.15 * s), (1.3, 3.8, 0.13 * s)], [0.07, 0.06, 0.012], colour, bend=True)
        k.path([(2.1, 2.74, 0.15 * s), (2.24, 2.74, 0.08 * s)], 0.012, INK, n=5)
    for i in range(13):  # the mane in locks
        u = i / 12
        p = V(1.42, 3.55, 0) * (1 - u) + V(0.72, 2.6, 0) * u + V(-0.12 * sin(pi * u), 0.1 * sin(pi * u), 0)
        s = 1 if i % 2 else -1
        k.path([p, p + V(-0.12, -0.02, 0.17 * s), p + V(-0.12, -0.4 - 0.05 * (i % 3), 0.3 * s)], [0.09, 0.08, 0.012], shade(mane, 0.08 * (i % 3)), CLOTH, n=8, bend=True)
    k.path([(1.45, 3.55, 0), (1.62, 3.52, 0.02), (1.7, 3.3, 0.03)], [0.09, 0.07, 0.01], mane, CLOTH, bend=True)
    w = 0.25 * sin(2.3 * t)
    for i in range(7):
        a = 0.09 * (i - 3)
        k.path([(-1.3, 2.35, 0.3 * a), (-1.62, 2.3, a + 0.4 * w), (-1.75, 1.7, 1.4 * a + 0.8 * w), (-1.68 - 0.03 * i, 1.05, 1.7 * a + w)], [0.05, 0.09, 0.08, 0.012], shade(mane, 0.08 * (i % 3)), CLOTH, n=8, bend=True)
    if saddle:
        k.soft(0.0, 2.52, 0, 0.95, 0.16, 1.02, saddle, CLOTH, e=0.4)
        k.soft(0.0, 2.6, 0, 0.72, 0.18, 0.6, DARKWOOD, SHINY, e=0.6)
        for x in (-0.34, 0.32):
            k.ball(x, 2.7, 0, (0.09, 0.13, 0.22), DARKWOOD, SHINY, n=17, rows=11)
        for s in (-1, 1):
            k.soft(0, 2.25, 0.5 * s, 0.85, 0.55, 0.05, saddle, CLOTH, e=0.3)
            k.path([(-0.4, 2.0, 0.53 * s), (0.4, 2.0, 0.53 * s)], 0.02, GOLD, n=6)
            k.rod((0.02, 2.5, 0.5 * s), (0.02, 1.65, 0.56 * s), 0.025, DARKWOOD)
            _ring(k, 0.02, 1.55, 0.56 * s, 0.1, 0.02, STEEL, SHINY, 17)
        k.path([(1.95, 2.95, 0.19), (1.45, 3.1, 0.25), (0.35, 2.75, 0.15)], 0.018, DARKWOOD, CLOTH, n=6, bend=True)
        k.path([(1.95, 2.95, -0.19), (1.45, 3.1, -0.25), (0.35, 2.75, -0.15)], 0.018, DARKWOOD, CLOTH, n=6, bend=True)
        k.path([(1.95, 2.95 + 0.2 * a, 0.2 * b) for a, b in _circle(1, 17)], 0.02, DARKWOOD, CLOTH, n=6)
    if solid:
        k.solid(0.1, 0, 3.4, 1.1, 2.6, name="horse")


@prop("animals")
def pig(k, colour="#f4a9ae", mud=True, t=0.0):
    """Looks to +X, 2 long."""
    dark = shade(colour, -0.18)
    k.soft(0, 0.85, 0, 1.75, 1.05, 1.0, colour, e=0.88, n=33, rows=17)
    k.ball(0.85, 1.05, 0, (0.46, 0.45, 0.45), colour)
    k.turn(1.18, 1.0, 0, [0.21, 0.23, 0.22, 0.001], [0, 0.06, 0.14, 0.14], dark, SHINY, R=roll(-pi / 2), n=25)
    for s in (-1, 1):
        k.ball(1.325, 1.01, 0.08 * s, (0.012, 0.055, 0.035), INK, n=9, rows=7)
        _eye(k, 1.13, 1.22, 0.26 * s, 0.065, s)
        k.path([(0.82, 1.42, 0.22 * s), (0.9, 1.6, 0.32 * s), (1.08, 1.5, 0.36 * s)], [0.13, 0.11, 0.015], dark, bend=True)
        k.ball(1.08, 0.98, 0.34 * s, (0.08, 0.06, 0.03), "#ff7f8f", n=11, rows=7)
        for x in (-0.5, 0.48):
            k.turn(x, 0.1, 0.28 * s, [0.12, 0.13, 0.17], [0, 0.1, 0.45], colour, n=17)
            for q in (-1, 1):
                k.turn(x + 0.03, 0, 0.28 * s + 0.055 * q, [0.001, 0.08, 0.07, 0.001], [0, 0, 0.13, 0.14], shade(dark, -0.4), SHINY, n=11)
    k.path([(1.22, 0.84, 0.12), (1.3, 0.8, 0), (1.22, 0.84, -0.12)], 0.016, shade(dark, -0.45), n=5, bend=True)
    u = np.linspace(0, 3.6 * pi, 41)
    k.path(np.c_[-0.86 - 0.028 * u, 1.0 + 0.09 * np.sin(u + 0.4 * sin(5 * t)), 0.09 * np.cos(u)], 0.032, dark, n=8)
    if mud:
        for x, y, z, r in ((-0.35, 0.65, 0.47, 0.17), (0.2, 0.55, 0.47, 0.12), (-0.1, 1.3, 0.25, 0.14), (-0.5, 0.95, -0.44, 0.18)):
            k.ball(x, y, z, (r, 0.75 * r, 0.05), "#8a6040", n=13, rows=9)
    for i in range(5):
        k.path([(0.3 - 0.2 * i, 1.36 - 0.02 * i, 0), (0.24 - 0.2 * i, 1.46 - 0.02 * i, 0.02)], [0.02, 0.004], dark, n=5)
    k.solid(0.1, 0, 2.0, 1.0, 1.3, name="pig")


@prop("animals")
def sheep(k, colour="#f6f0e2", face="#3a3138"):
    """Looks to +X, 1.9 long."""
    k.soft(0, 1.05, 0, 1.45, 0.95, 0.95, colour, e=0.85)
    n = 90
    for i in range(n):  # curls of wool
        h = 1 - 2 * (i + 0.5) / n
        a, q = 2.4 * i, (1 - h * h) ** 0.5
        k.ball(0.74 * q * cos(a), 1.07 + 0.5 * h, 0.52 * q * sin(a), 0.155, shade(colour, 0.35 if i % 3 else -0.05), CLOTH, n=11, rows=8)
    k.path([(0.65, 1.3, 0), (0.9, 1.45, 0), (1.18, 1.32, 0)], [0.24, 0.23, 0.15], face, bend=True)
    k.ball(1.17, 1.325, 0, (0.15, 0.14, 0.145), face)
    for i in range(9):
        a = 2.4 * i
        k.ball(0.84 + 0.1 * cos(a), 1.68, 0.1 * i**0.5 * 0.4 * sin(a), 0.1, shade(colour, 0.35 if i % 2 else 0), CLOTH, n=11, rows=8)
    for s in (-1, 1):
        _eye(k, 1.02, 1.48, 0.175 * s, 0.06, s)
        k.ball(0.78, 1.5, 0.33 * s, (0.08, 0.06, 0.17), face, R=tilt(0.35 * s))
        k.ball(1.29, 1.31, 0.05 * s, (0.03, 0.025, 0.02), "#f2b0ab", n=7, rows=5)
        for x in (-0.4, 0.42):
            k.rod((x, 0.15, 0.25 * s), (x, 0.7, 0.25 * s), 0.085, face, n=13)
            k.turn(x + 0.02, 0, 0.25 * s, [0.001, 0.11, 0.09, 0.001], [0, 0, 0.15, 0.16], INK, SHINY, n=13)
    k.ball(-0.82, 1.2, 0, (0.17, 0.15, 0.14), shade(colour, 0.3), CLOTH)
    k.turn(0.66, 1.16, 0, [0.25, 0.28, 0.28, 0.25], [0, 0, 0.07, 0.07], RED, R=roll(-0.8), n=25)
    k.turn(0.92, 0.9, 0, [0.1, 0.09, 0.05, 0.001], [0, 0.03, 0.12, 0.14], GOLD, SHINY, n=15)
    k.solid(0.1, 0, 1.9, 1.0, 1.6, name="sheep")


@prop("animals")
def goat(k, colour="#efe6d6", patch="#a9713f"):
    """Looks to +X, 2 long, with horns and a beard."""
    k.soft(0, 1.25, 0, 1.55, 0.75, 0.68, colour, e=0.78, n=29, rows=15)
    k.ball(-0.45, 1.35, 0, (0.42, 0.4, 0.37), patch)
    k.path([(0.62, 1.35, 0), (0.85, 1.75, 0), (0.95, 2.05, 0)], [0.27, 0.19, 0.17], colour, bend=True)
    k.path([(0.9, 2.12, 0), (1.15, 2.02, 0), (1.38, 1.86, 0)], [0.19, 0.16, 0.11], colour, bend=True)
    k.ball(1.42, 1.85, 0, (0.1, 0.09, 0.1), "#f2b0ab", n=15, rows=10)
    for i in range(5):  # a beard
        k.path([(1.2, 1.85, 0.03 * (i - 2)), (1.2 - 0.02 * i, 1.65, 0.035 * (i - 2)), (1.16, 1.48 - 0.03 * (i % 2), 0.02 * (i - 2))], [0.05, 0.035, 0.005], shade(patch, 0.1 * (i % 2)), CLOTH, n=7, bend=True)
    for s in (-1, 1):
        _eye(k, 1.12, 2.12, 0.14 * s, 0.055, s)
        k.path([(0.88, 2.25, 0.08 * s), (0.8, 2.55, 0.12 * s), (0.55, 2.72, 0.17 * s), (0.36, 2.62, 0.22 * s)], [0.07, 0.06, 0.045, 0.012], "#8a7a6a", bend=True)
        for i in range(5):
            u = i / 5
            k.ball(0.86 - 0.32 * u, 2.36 + 0.36 * u, (0.095 + 0.07 * u) * s, 0.066 - 0.012 * u, "#75665a", n=9, rows=6)
        k.ball(0.8, 2.13, 0.27 * s, (0.07, 0.05, 0.15), patch, R=tilt(0.4 * s), n=15, rows=9)
        k.ball(1.5, 1.88, 0.04 * s, 0.018, INK, n=7, rows=5)
        for x in (-0.5, 0.52):
            k.path([(x, 1.15, 0.2 * s), (x - 0.04, 0.6, 0.2 * s), (x, 0.14, 0.2 * s)], [0.15, 0.08, 0.075], colour if x > 0 else patch, bend=True)
            k.ball(x - 0.035, 0.6, 0.2 * s, 0.09, colour, n=11, rows=8)
            k.turn(x + 0.02, 0, 0.2 * s, [0.001, 0.1, 0.075, 0.001], [0, 0, 0.15, 0.16], INK, SHINY, n=13)
    k.path([(-0.78, 1.5, 0), (-0.95, 1.7, 0), (-0.92, 1.88, 0)], [0.09, 0.07, 0.01], patch, bend=True)
    k.turn(0.74, 1.52, 0, [0.2, 0.225, 0.225, 0.2], [0, 0, 0.07, 0.07], RED, R=roll(-0.55), n=25)
    k.turn(0.95, 1.25, 0, [0.09, 0.08, 0.05, 0.001], [0, 0.03, 0.11, 0.13], GOLD, SHINY, n=15)
    k.solid(0.1, 0, 1.9, 0.75, 2.2, name="goat")


@prop("animals")
def goose(k, colour=WHITE, t=0.0):
    """Looks to +X, 1.6 tall."""
    k.soft(0, 0.62, 0, 1.05, 0.62, 0.62, colour, e=0.9, n=29, rows=15)
    k.path([(-0.4, 0.7, 0), (-0.6, 0.85, 0), (-0.7, 0.98, 0)], [0.22, 0.13, 0.02], colour, bend=True)
    b = 0.05 * sin(3 * t)
    k.path([(0.38, 0.72, 0), (0.6, 0.95, 0), (0.55 + b, 1.25, 0), (0.62 + b, 1.5, 0)], [0.2, 0.12, 0.09, 0.1], colour, bend=True)
    k.ball(0.68 + b, 1.54, 0, (0.17, 0.14, 0.13), colour)
    k.path([(0.8 + b, 1.54, 0), (0.95 + b, 1.51, 0), (1.05 + b, 1.48, 0)], [0.08, 0.065, 0.03], "#f0862a", SHINY, bend=True)
    k.ball(0.83 + b, 1.61, 0, (0.06, 0.05, 0.05), "#f0862a", SHINY, n=11, rows=8)
    for s in (-1, 1):
        k.path([(0.82 + b, 1.51, 0.07 * s), (1.02 + b, 1.475, 0.03 * s)], 0.006, shade("#f0862a", -0.4), n=4)
        _eye(k, 0.74 + b, 1.59, 0.105 * s, 0.035, s)
        for j in range(3):  # wing feathers in rows
            for i in range(5):
                x = 0.2 - 0.14 * i - 0.05 * j
                k.ball(x, 0.78 - 0.1 * j + 0.02 * i, (0.29 + 0.01 * j) * s, (0.14, 0.065, 0.035), shade(colour, -0.06 * (j + i % 2)), R=roll(-0.25), n=11, rows=7)
        k.path([(0.05, 0.4, 0.14 * s), (0.08, 0.2, 0.15 * s), (0.05, 0.04, 0.15 * s)], [0.055, 0.035, 0.035], "#f0862a", bend=True)
        for a in (-0.45, 0, 0.45):
            k.path([(0.05, 0.03, 0.15 * s), (0.05 + 0.2 * cos(a), 0.02, 0.15 * s + 0.2 * sin(a))], [0.03, 0.018], "#f0862a", n=7)
        k.sheet([[(0.06, 0.03, 0.15 * s)] * 5, [(0.05 + 0.19 * cos(a), 0.022, 0.15 * s + 0.19 * sin(a)) for a in np.linspace(-0.45, 0.45, 5)]], "#f0862a", CLOTH)
    k.solid(0.1, 0, 1.4, 0.6, 1.5, name="goose")


@prop("animals")
def rabbit(k, colour="#c9b8a8", t=0.0):
    """Looks to +X, 0.9 tall with its ears."""
    light = shade(colour, 0.6)
    k.path([(-0.24, 0.24, 0), (-0.05, 0.32, 0), (0.12, 0.34, 0)], [0.24, 0.25, 0.17], colour, bend=True)
    k.ball(0.16, 0.25, 0, (0.13, 0.17, 0.14), light)
    k.ball(0.27, 0.56, 0, (0.19, 0.17, 0.165), colour)
    k.ball(0.42, 0.51, 0, (0.085, 0.07, 0.09), light, n=15, rows=10)
    k.ball(0.5, 0.54, 0, (0.025, 0.02, 0.028), "#f07a8a", SHINY, n=9, rows=7)
    k.box(0.46, 0.43, 0, 0.02, 0.05, 0.05, WHITE)
    k.ball(-0.47, 0.27, 0, 0.1, light, CLOTH, n=17, rows=11)
    for s in (-1, 1):
        w = 0.03 * sin(5 * t + s)
        k.path([(0.2, 0.68, 0.07 * s), (0.13 + w, 0.9, 0.1 * s), (0.08 + w, 1.12, 0.12 * s)], [0.05, 0.075, 0.02], colour, bend=True)
        k.path([(0.225, 0.7, 0.078 * s), (0.175 + w, 0.9, 0.11 * s), (0.12 + w, 1.05, 0.125 * s)], [0.025, 0.045, 0.012], "#f2b0ab", bend=True)
        _eye(k, 0.38, 0.62, 0.115 * s, 0.045, s)
        k.ball(-0.2, 0.2, 0.17 * s, (0.2, 0.18, 0.1), colour)
        k.ball(-0.08, 0.05, 0.19 * s, (0.18, 0.05, 0.07), light, n=15, rows=9)
        k.path([(0.17, 0.25, 0.09 * s), (0.22, 0.1, 0.1 * s), (0.27, 0.045, 0.1 * s)], [0.06, 0.045, 0.045], colour, bend=True)
        k.ball(0.29, 0.04, 0.1 * s, (0.07, 0.042, 0.05), light, n=13, rows=9)
        for i in range(3):
            k.rod((0.45, 0.5, 0.05 * s), (0.42, 0.46 + 0.05 * i, 0.27 * s), 0.004, INK, n=4)
    k.solid(0, 0, 0.9, 0.5, 0.6, name="rabbit")


@prop("village")
def tractor(k, colour=RED):
    """Looks to +X, 4 long; the seat is at 2.0."""
    for z in (-1.05, 1.05):
        q = k.sub(-0.85, 0, z, pi / 2)
        _wheel(q, 0, 1.05, 0, 1.05, 0.55, GOLD)
        for i in range(18):  # deep treads
            a = i * pi / 9
            for s in (-1, 1):
                q.box(0.13 * s, 1.05 + 1.05 * cos(a + 0.1 * s), 1.05 * sin(a + 0.1 * s), 0.28, 0.12, 0.12, RUBBER, R=rot(0.0) @ tilt(a + 0.1 * s) @ rot(0.45 * s))
        _wheel(k.sub(1.45, 0, 0.75 * z, pi / 2), 0, 0.55, 0, 0.55, 0.32, GOLD)
        p = [(-0.85 + 1.25 * cos(a), 1.05 + 1.25 * sin(a)) for a in np.linspace(0.15, pi - 0.5, 13)]
        k.sheet([[(x, y, z + d) for x, y in p] for d in (-0.34, 0, 0.34)][::-1], colour, CLOTH)
        k.path([(x, y, z + 0.34 * np.sign(z)) for x, y in p], 0.05, shade(colour, -0.2), SHINY, n=8)
        k.can(1.98, 1.55, 0.42 * z, 0.17, 0.12, STEEL, SHINY, R=roll(-pi / 2), n=21)
        k.ball(2.1, 1.55, 0.42 * z, (0.05, 0.14, 0.14), "#fff2b8", GLOW)
        for i in range(5):
            k.box(0.7 + 0.22 * i, 1.55, 0.42 * np.sign(z), 0.09, 0.42, 0.03, INK)
        k.box(0.95, 1.86, 0.425 * np.sign(z), 1.5, 0.06, 0.02, CREAM)
    k.soft(1.0, 1.55, 0, 1.95, 0.85, 0.84, colour, SHINY, e=0.25, n=29, rows=13)
    k.box(0.4, 0.95, 0, 2.6, 0.4, 0.6, IRON)
    k.rod((1.45, 0.55, -0.75), (1.45, 0.55, 0.75), 0.07, IRON)
    k.rod((-0.85, 1.05, -1.0), (-0.85, 1.05, 1.0), 0.12, IRON)
    for i in range(5):
        k.box(1.985, 1.32 + 0.11 * i, 0, 0.03, 0.05, 0.55, INK)
    k.path([(1.1, 1.9, 0.0), (1.1, 2.9, 0.0), (1.0, 3.05, 0.0)], [0.07, 0.07, 0.06], IRON, bend=True)
    k.can(1.1, 2.2, 0, 0.11, 0.45, STEEL, SHINY, n=17)
    k.box(-0.6, 1.2, 0, 1.5, 0.12, 1.3, IRON)
    k.soft(-0.95, 1.9, 0, 0.75, 0.2, 0.8, INK, CLOTH, e=0.5)
    k.soft(-1.32, 2.3, 0, 0.18, 0.8, 0.8, INK, CLOTH, e=0.5)
    k.box(-0.95, 1.55, 0, 0.4, 0.6, 0.4, IRON)
    k.rod((0.05, 1.85, 0), (-0.25, 2.3, 0), 0.035, IRON)
    g = k.sub(-0.27, 2.32, 0, R=roll(0.6))
    g.path([(0.3 * a, 0, 0.3 * b) for a, b in _circle(1, 25)], 0.035, INK)
    for i in range(3):
        a = i * 2 * pi / 3
        g.rod((0, 0, 0), (0.3 * cos(a), 0, 0.3 * sin(a)), 0.02, STEEL, SHINY, 7)
    for x in (-1.5, 0.1):
        for z in (-0.72, 0.72):
            k.rod((x, 1.3, z), (x, 3.7, z), 0.045, colour, SHINY)
    k.soft(-0.7, 3.78, 0, 2.05, 0.16, 1.75, colour, SHINY, e=0.3)
    k.box(-0.7, 3.88, 0, 1.6, 0.05, 1.3, shade(colour, 0.12))
    k.solid(0, 0, 4.0, 2.7, 3.7, name="tractor")


# ---------- museum ----------
@prop("museum")
def dinosaur(k, colour="#efe4cb"):
    """A skeleton on a plinth, looks to +X, 7 long and 4.6 tall."""
    k.box(-0.3, 0.2, 0, 6.6, 0.4, 2.2, "#6d6a70")
    k.box(-0.3, 0.42, 0, 6.3, 0.06, 1.95, "#8a8580")
    k.box(1.6, 0.24, 1.12, 1.6, 0.26, 0.03, GOLD, SHINY)
    k.label(1.6, 0.24, 1.14, 1.5, 0.2, "ДИНОЗАВР", GOLD)
    p = [(-4.0, 2.2), (-3.2, 2.0), (-2.3, 2.05), (-1.3, 2.35), (-0.4, 2.6), (0.5, 2.75), (1.2, 3.05), (1.6, 3.55), (1.9, 4.0)]
    from scipy.interpolate import CubicSpline

    c = CubicSpline(np.arange(len(p)), np.array(p))
    n = 40
    for i in range(n):  # vertebrae
        u = (len(p) - 1) * i / (n - 1)
        x, y = c(u)
        r = 0.05 + 0.11 * sin(pi * min(1, (u + 0.3) / 6.5)) ** 0.8
        k.ball(x, y, 0, (0.075, r, r), colour, n=13, rows=9)
        k.path([(x, y + 0.6 * r, 0), (x - 0.06, y + 2.2 * r, 0)], [0.04, 0.015], colour, n=6)
    for i in range(9):  # ribs
        u = 3.55 + 0.23 * i
        x, y = c(u)
        h = 0.95 * sin(pi * (i + 1.6) / 11.5)
        for s in (-1, 1):
            k.path([(x, y, 0.06 * s), (x + 0.02, y - 0.15 * h, 0.5 * h * s), (x + 0.1, y - 0.75 * h, 0.52 * h * s), (x + 0.22, y - 1.15 * h, 0.14 * h * s)], [0.05, 0.045, 0.04, 0.02], colour, n=8, bend=True)
    for s in (-1, 1):
        k.soft(-1.25, 2.2, 0.2 * s, 0.75, 0.5, 0.12, colour, e=0.7)
        k.path([(-1.2, 2.15, 0.3 * s), (-0.75, 1.55, 0.42 * s), (-1.15, 0.95, 0.42 * s), (-1.0, 0.52, 0.42 * s)], [0.12, 0.1, 0.075, 0.09], colour, bend=False)
        k.ball(-0.75, 1.55, 0.42 * s, 0.14, colour, n=15, rows=10)
        for a in (-0.35, 0, 0.35):
            k.path([(-1.0, 0.52, 0.42 * s), (-0.72, 0.53, 0.42 * s + 0.5 * a), (-0.5, 0.46, 0.42 * s + 0.8 * a)], [0.07, 0.055, 0.015], colour, n=8)
        k.path([(1.0, 2.6, 0.3 * s), (1.25, 2.25, 0.38 * s), (1.5, 2.35, 0.36 * s)], [0.055, 0.045, 0.035], colour)
        for a in (-0.06, 0.06):
            k.path([(1.5, 2.35, 0.36 * s), (1.65, 2.3 + a, 0.36 * s + a)], [0.03, 0.006], colour, n=6)
    k.soft(2.35, 4.15, 0, 1.25, 0.62, 0.6, colour, e=0.6, n=29, rows=15)
    k.soft(2.75, 4.02, 0, 0.85, 0.42, 0.46, colour, e=0.5)
    k.soft(2.55, 3.62, 0, 1.05, 0.16, 0.44, shade(colour, -0.05), e=0.5, R=roll(-0.28))
    for s in (-1, 1):
        k.ball(2.2, 4.25, 0.27 * s, (0.15, 0.14, 0.07), INK, n=15, rows=10)
        k.ball(2.62, 4.18, 0.24 * s, (0.13, 0.09, 0.05), INK, n=13, rows=9)
        k.ball(3.08, 4.12, 0.15 * s, (0.05, 0.05, 0.05), INK, n=9, rows=7)
        for i in range(8):
            k.turn(2.4 + 0.1 * i, 3.86, 0.2 * s, [0.036, 0.02, 0.001], [0, -0.08, -0.17], "#fffaf0", SHINY, n=8)
            k.turn(2.3 + 0.1 * i, 3.68 - 0.028 * i, 0.18 * s, [0.03, 0.016, 0.001], [0, 0.06, 0.12], "#fffaf0", SHINY, n=8)
    for x, y in ((-2.3, 2.0), (0.5, 2.65)):
        k.rod((x, 0.4, 0), (x, y, 0), 0.045, IRON)
        k.can(x, 0.42, 0, 0.2, 0.05, IRON, n=17)
    k.solid(-0.3, 0, 6.6, 2.2, 4, name="dinosaur")


@prop("museum")
def vase(k, colour="#b5533a", h=1.5):
    """An old painted jar."""
    r = [0.001, 0.2, 0.22, 0.42, 0.52, 0.42, 0.2, 0.17, 0.28, 0.3, 0.24]
    y = [0, 0, 0.05, 0.35, 0.62, 0.95, 1.15, 1.28, 1.45, 1.5, 1.48]
    q = h / 1.5
    k.turn(0, 0, 0, np.array(r) * q, np.array(y) * q, colour, SHINY, n=41, round=True)
    for y0, r0, c in ((0.28, 0.37, INK), (0.5, 0.505, CREAM), (0.78, 0.515, CREAM), (0.98, 0.41, INK), (1.12, 0.24, GOLD)):
        k.turn(0, y0 * q, 0, [r0 * q - 0.02, r0 * q + 0.012, r0 * q + 0.012, r0 * q - 0.02], [0, 0, 0.035, 0.035], c, n=41)
    for i in range(16):  # a running pattern
        a = i * pi / 8
        for d in (-1, 1):
            k.rod((0.527 * q * cos(a), 0.64 * q, 0.527 * q * sin(a)), (0.523 * q * cos(a + 0.19 * d), (0.64 + 0.07 * d) * q, 0.523 * q * sin(a + 0.19 * d)), 0.014, INK, n=5)
        k.ball(0.47 * q * cos(a), 0.88 * q, 0.47 * q * sin(a), 0.026, CREAM, n=8, rows=6)
    for s in (-1, 1):
        k.path([(0.2 * q * s, 1.3 * q, 0), (0.48 * q * s, 1.35 * q, 0), (0.58 * q * s, 1.05 * q, 0), (0.44 * q * s, 0.88 * q, 0)], 0.04 * q, shade(colour, -0.12), SHINY, bend=True)
    k.path([(0.2, 0.75 * q, 0.47 * q), (0.24, 0.6 * q, 0.47 * q), (0.17, 0.5 * q, 0.485 * q)], 0.007, INK, n=4)
    k.solid(0, 0, 1.1 * q, 1.1 * q, h, name="vase")


@prop("museum")
def statue(k, colour="#d9d4cc"):
    """A marble bust on a column, 3.8 tall."""
    dark = shade(colour, -0.12)
    k.box(0, 0.12, 0, 1.3, 0.24, 1.3, dark)
    k.box(0, 0.12, 0.66, 0.7, 0.13, 0.02, GOLD, SHINY)
    k.label(0, 0.12, 0.675, 0.62, 0.1, "ФІЛОСОФ", GOLD)
    k.turn(0, 0.24, 0, [0.58, 0.6, 0.5, 0.44, 0.41, 0.48, 0.58, 0.58], [0, 0.08, 0.16, 0.24, 1.55, 1.62, 1.72, 1.82], colour, n=41)
    for i in range(16):  # flutes
        a = i * pi / 8
        k.path([(0.44 * cos(a), 0.52, 0.44 * sin(a)), (0.415 * cos(a), 1.76, 0.415 * sin(a))], 0.032, shade(colour, 0.25), n=7)
    k.box(0, 2.12, 0, 1.2, 0.12, 1.2, dark)
    k.turn(0, 2.18, 0, [0.001, 0.24, 0.2, 0.26, 0.3], [0, 0, 0.12, 0.2, 0.24], colour, n=29)
    k.soft(0, 2.62, 0, 1.15, 0.6, 0.55, colour, e=0.75, n=29, rows=15)
    k.path([(0, 2.75, 0), (0, 3.05, 0.02)], [0.19, 0.16], colour)
    k.ball(0, 3.34, 0.03, (0.32, 0.4, 0.35), colour)
    k.path([(0, 3.42, 0.36), (0, 3.3, 0.45), (0, 3.25, 0.37)], [0.04, 0.055, 0.04], colour, bend=True)
    k.path([(-0.11, 3.13, 0.33), (0, 3.12, 0.36), (0.11, 3.13, 0.33)], 0.025, dark, n=7, bend=True)
    for s in (-1, 1):
        k.ball(0.13 * s, 3.4, 0.31, (0.06, 0.045, 0.05), shade(colour, 0.35), n=13, rows=9)
        k.path([(0.05 * s, 3.5, 0.35), (0.14 * s, 3.53, 0.33), (0.23 * s, 3.47, 0.26)], 0.03, dark, n=7, bend=True)
        k.ball(0.32 * s, 3.33, 0, (0.05, 0.1, 0.07), colour, n=13, rows=9)
    for i in range(6):  # folds of a robe over one shoulder
        k.path([(0.5 - 0.06 * i, 2.8 + 0.01 * i, 0.12), (0.22 - 0.06 * i, 2.7 - 0.03 * i, 0.29), (-0.12 - 0.05 * i, 2.62 - 0.05 * i, 0.29), (-0.5, 2.56 - 0.035 * i, 0.12)], 0.05, dark if i % 2 else colour, n=8, bend=True)
    for i in range(46):  # curls
        h = 1 - 1.0 * (i + 0.5) / 46
        a, q = 2.4 * i, (1 - h * h) ** 0.5
        if sin(a) * q > 0.62 and h < 0.55:
            continue
        k.ball(0.32 * q * cos(a), 3.4 + 0.38 * h, 0.03 + 0.35 * q * sin(a), 0.085, colour if i % 2 else dark, n=9, rows=7)
    k.solid(0, 0, 1.3, 1.3, 3.6, name="statue")


@prop("museum")
def telescope(k, colour="#c98f3a", up=0.6):
    """On a tripod, looks to +X and up."""
    for i in range(3):
        a = i * 2 * pi / 3 + pi
        k.path([(0.08 * cos(a), 1.75, 0.08 * sin(a)), (0.75 * cos(a), 0.05, 0.75 * sin(a))], [0.07, 0.045], WOOD)
        k.turn(0.75 * cos(a), 0, 0.75 * sin(a), [0.001, 0.06, 0.07], [0, 0, 0.14], GOLD, SHINY, n=11)
        k.rod((0, 0.8, 0), (0.46 * cos(a), 0.8, 0.46 * sin(a)), 0.02, GOLD, SHINY, 7)
    k.can(0, 1.68, 0, 0.16, 0.18, GOLD, SHINY, n=21)
    k.can(0, 1.86, 0, 0.06, 0.2, IRON, n=13)
    g = k.sub(0, 2.15, 0, R=roll(-pi / 2 + up))
    for y0, y1, r in ((-0.15, 1.15, 0.2), (-0.75, -0.1, 0.15), (-1.15, -0.7, 0.1)):
        g.turn(0, 0, 0, [r, r], [y0, y1], colour if r != 0.15 else INK, SHINY, n=29)
        for y in (y0, y1 - 0.07):
            g.turn(0, y, 0, [r - 0.01, r + 0.025, r + 0.025, r - 0.01], [0, 0, 0.07, 0.07], GOLD, SHINY, n=29)
    g.turn(0, 1.1, 0, [0.2, 0.26, 0.26, 0.2], [0, 0.04, 0.22, 0.22], GOLD, SHINY, n=29)
    g.can(0, 1.26, 0, 0.21, 0.03, "#8fd0f5", GLASS, n=29)
    g.can(0, -1.2, 0, 0.09, 0.05, INK, n=17)
    g.rod((0.24, -0.4, 0), (0.24, 0.3, 0), 0.035, GOLD, SHINY)
    for y in (-0.3, 0.2):
        g.rod((0.12, y, 0), (0.24, y, 0), 0.02, IRON, n=7)
    for s in (-1, 1):
        g.can(0, 0, 0, 0.09, 0.27 * s, GOLD, SHINY, R=FRONT, n=17)
    k.solid(0, 0, 1.1, 1.1, 2.2, name="telescope")


# ---------- nature and hand ----------
@prop("nature")
def cactus(k, h=3.2, flowers=True):
    c = "#4f9a4a"

    def arm(points, r):
        k.path(points, r, c, bend=True, n=15)
        p = np.array(points, float)
        for i in range(8):
            a = i * pi / 4
            d = 0.98 * max(r) * V(cos(a), 0, sin(a))
            if len(p) == 2:
                k.path([p[0] + d, p[1] + 0.9 * d - V(0, 0.1, 0)], 0.035 * max(r) / 0.3, shade(c, 0.2), n=6)
        for i in range(int(16 * len(p))):  # spines
            u = (i + 0.5) / (16 * len(p)) * (len(p) - 1)
            j = min(int(u), len(p) - 2)
            q = p[j] + (u - j) * (p[j + 1] - p[j])
            a = 2.4 * i
            t = V(cos(a), 0.25, sin(a))
            k.rod(q + max(r) * t, q + (max(r) + 0.1) * t, 0.008, CREAM, n=4)

    k.turn(0, 0, 0, [0.001, 0.28, 0.34, 0.34, 0.26, 0.001], [0, 0, 0.25 * h, 0.8 * h, 0.95 * h, h], c, n=25, round=True)
    arm([(0, 0.1, 0), (0, 0.9 * h, 0)], [0.33, 0.3])
    arm([(0.2, 0.4 * h, 0), (0.75, 0.42 * h, 0), (0.85, 0.55 * h, 0), (0.85, 0.75 * h, 0)], [0.18, 0.19, 0.19, 0.12])
    arm([(-0.2, 0.28 * h, 0.05), (-0.65, 0.3 * h, 0.08), (-0.75, 0.42 * h, 0.08), (-0.75, 0.6 * h, 0.08)], [0.16, 0.17, 0.17, 0.1])
    for x, y in ((0.85, 0.77 * h), (-0.75, 0.62 * h)):
        k.ball(x, y - 0.04, 0.05, 0.14, c, n=17, rows=11)
    if flowers:
        for x, y, z in ((0, h, 0), (0.85, 0.8 * h, 0.05), (-0.75, 0.65 * h, 0.08)):
            for i in range(7):
                a = i * 2 * pi / 7
                k.ball(x + 0.09 * cos(a), y + 0.03, z + 0.09 * sin(a), (0.075, 0.03, 0.045), "#f07aa0", R=rot(-a), n=9, rows=6)
            k.ball(x, y + 0.05, z, 0.05, GOLD, n=9, rows=7)
    for i in range(7):
        a = 0.9 * i
        k.soft(0.55 * cos(a), 0.05, 0.5 * sin(a), 0.2, 0.13, 0.17, shade("#b9a58a", 0.1 * (-1) ** i), R=rot(a), e=0.7, n=9, rows=7)
    k.solid(0, 0, 0.75, 0.75, h, name="cactus")


@prop("nature")
def snowman(k, hat=INK, scarf=RED):
    snow = "#f4f8ff"
    for y, r in ((0.62, 0.72), (1.62, 0.52), (2.38, 0.38)):
        k.ball(0, y, 0, (r, 0.93 * r, r), snow, CLOTH, n=33, rows=21)
    g = np.random.default_rng(3)
    for i in range(16):
        a = i * pi / 8
        k.ball(0.72 * cos(a), 0.05, 0.72 * sin(a), g.uniform(0.12, 0.24), snow, CLOTH, n=11, rows=8)
    k.turn(0, 2.38, 0.35, [0.07, 0.055, 0.001], [0, 0.12, 0.46], "#f0862a", R=FRONT, n=15)
    for i in range(3):
        k.path([(0.05 * cos(q), 2.38 + 0.05 * sin(q), 0.45 + 0.1 * i) for q in np.linspace(0.3, 1.8, 5)], 0.008, shade("#f0862a", -0.3), n=4)
    for s in (-1, 1):
        k.ball(0.13 * s, 2.5, 0.345, 0.045, INK, SHINY, n=11, rows=8)
        k.path([(0.46 * s, 1.75, 0), (0.85 * s, 2.0, 0.05), (1.2 * s, 2.3, 0.05)], [0.04, 0.032, 0.02], DARKWOOD)
        for d in (-0.16, 0.14):
            k.path([(1.0 * s, 2.12, 0.05), ((1.12 + 0.1 * (d > 0)) * s, 2.18 + d, 0.08)], [0.022, 0.01], DARKWOOD, n=7)
    for i in range(5):
        a = -0.6 + 0.3 * i
        k.ball(0.17 * sin(a), 2.26 - 0.06 * cos(a) + 0.02, 0.345, 0.024, INK, SHINY, n=8, rows=6)
    for i in range(3):
        k.ball(0, 1.42 + 0.22 * i, 0.5 - 0.03 * abs(i - 1), 0.05, INK, SHINY, n=11, rows=8)
    k.turn(0, 1.98, 0, [0.3, 0.4, 0.42, 0.33], [0, 0.03, 0.12, 0.18], scarf, CLOTH, n=33)
    for j in range(7):
        k.box(0.2 + 0.01 * j, 1.95 - 0.1 * j, 0.42 + 0.02 * (j < 4) * j, 0.2, 0.1, 0.05, scarf if j % 2 else CREAM, CLOTH)
    k.turn(0, 2.68, 0, [0.001, 0.46, 0.46, 0.3, 0.29, 0.33, 0.001], [0, 0, 0.05, 0.05, 0.42, 0.5, 0.5], hat, CLOTH, n=33)
    k.turn(0, 2.74, 0, [0.305, 0.305], [0, 0.1], scarf, n=33)
    k.solid(0, 0, 1.45, 1.45, 2.6, name="snowman")


@prop("hand")
def map(k, treasure=True):
    """An unrolled old map, 1.2 wide, held by its lower edge; faces +Z."""
    paper = "#e8cf9a"
    x = np.linspace(-0.58, 0.58, 15)
    for s in (0.0, 0.012):
        k.sheet([np.c_[x, 0 * x + y, 0.03 * np.sin(5 * x) + s] for y in (0.82, 0.55, 0.28, 0.0)], paper if s else shade(paper, -0.15), CLOTH)
    for q in (-0.6, 0.6):
        k.rod((q, -0.03, 0.0), (q, 0.85, 0.0), 0.045, shade(paper, -0.08), CLOTH, 15)
        for y in (-0.05, 0.87):
            k.ball(q, y, 0, (0.045, 0.02, 0.045), DARKWOOD, n=11, rows=7)
    f = lambda a: 0.03 * sin(5 * a) + 0.026
    k.sheet([[(-0.12 + r * 0.33 * cos(a) * (1 + 0.18 * sin(3 * a)), 0.45 + r * 0.25 * sin(a) * (1 + 0.15 * cos(4 * a)), f(-0.12 + r * 0.33 * cos(a)) - 0.006) for a in np.linspace(0, 2 * pi, 29)] for r in (1.0, 0.5, 0.01)], "#9cc27a", CLOTH)
    for i in range(3):
        a = -0.28 + 0.12 * i
        k.sheet([[(a, 0.6 + 0.02 * i, f(a) + 0.004)] * 2, [(a - 0.06, 0.49, f(a) + 0.004), (a + 0.06, 0.49, f(a) + 0.004)]], ("#8a6a4a", "#9a7a56", "#8a6a4a")[i], CLOTH)
    for i in range(11):  # a dashed road to the cross
        u = i / 10
        a, y = -0.45 + 0.8 * u, 0.14 + 0.1 * sin(5 * u) + 0.34 * u * u
        k.ball(a, y, f(a) + 0.004, (0.022, 0.011, 0.006), DARKWOOD, R=roll(0.5), n=7, rows=5)
    if treasure:
        for d in (-1, 1):
            k.rod((0.36, 0.54 - 0.055 * d, f(0.4) + 0.008), (0.46, 0.54 + 0.055 * d, f(0.4) + 0.008), 0.014, RED, n=6)
    g = k.sub(0.4, 0.2, f(0.4) + 0.006)  # a compass rose
    for i in range(8):
        a = i * pi / 4
        r = 0.1 if i % 2 == 0 else 0.055
        g.path([(0, 0, 0), (r * cos(a), r * sin(a), 0)], [0.014, 0.002], RED if i == 2 else INK, n=5)


@prop("hand")
def flashlight(k, colour=GOLD, on=True):
    """Points to +X, held by its middle."""
    R = roll(-pi / 2)
    k.turn(0, 0, 0, [0.001, 0.07, 0.08, 0.08, 0.075, 0.075, 0.13, 0.15, 0.15, 0.13], [-0.38, -0.38, -0.36, -0.28, -0.27, 0.16, 0.26, 0.28, 0.4, 0.4], colour, SHINY, R=R, n=29)
    for i in range(9):
        k.turn(-0.22 + 0.036 * i, 0, 0, [0.075, 0.083, 0.075], [0, 0.012, 0.024], INK, R=R, n=21)
    for i in range(12):
        a = i * pi / 6
        k.box(0.34, 0.15 * cos(a), 0.15 * sin(a), 0.1, 0.012, 0.02, shade(colour, -0.3), R=tilt(a))
    k.turn(0.385, 0, 0, [0.13, 0.08, 0.001], [0, 0.012, 0.02], "#fff2b8", GLOW if on else GLASS, R=R, n=25)
    k.soft(0.13, 0.09, 0, 0.1, 0.035, 0.05, RED, SHINY, e=0.5, n=13, rows=7)
    k.path([(-0.38, 0, 0), (-0.46, -0.06, 0), (-0.42, -0.24, 0.02), (-0.34, -0.12, 0), (-0.38, 0, 0)], 0.01, INK, n=5, bend=True)
    if on:
        for i in range(8):  # short rays
            a = i * pi / 4
            k.rod((0.5, 0.17 * cos(a), 0.17 * sin(a)), (0.72 + 0.1 * (i % 2), 0.29 * cos(a), 0.29 * sin(a)), 0.014, "#ffe27a", GLOW, 7)


@prop("hand")
def fishing_rod(k, colour=RED, catch=True, line=1.6):
    """Held near the reel, the rod points to +X and up; a fish hangs on the line."""
    p = [(-0.35, -0.12, 0), (0.0, 0.0, 0), (0.9, 0.42, 0), (1.8, 0.72, 0), (2.4, 0.68, 0)]
    k.path(p, [0.035, 0.032, 0.022, 0.014, 0.007], colour, SHINY, bend=True)
    k.path([(-0.36, -0.124, 0), (-0.05, -0.015, 0)], 0.045, "#c99a62", CLOTH)
    k.path([(0.1, 0.045, 0), (0.28, 0.13, 0)], 0.042, "#c99a62", CLOTH)
    k.ball(-0.37, -0.13, 0, 0.05, INK, n=11, rows=8)
    k.can(0.04, -0.1, -0.06, 0.09, 0.12, IRON, SHINY, R=FRONT, n=21)
    for z in (-0.065, 0.05):
        k.can(0.04, -0.1, z, 0.115, 0.018, STEEL, SHINY, R=FRONT, n=21)
    k.path([(0.04, -0.1, 0.07), (0.04, -0.1, 0.13), (0.14, -0.16, 0.13)], 0.014, STEEL, SHINY)
    k.ball(0.15, -0.165, 0.15, (0.03, 0.03, 0.04), INK, n=9, rows=7)
    k.rod((0.03, -0.05, 0), (0.03, 0.02, 0), 0.02, IRON)
    for x, y in ((0.55, 0.265), (1.05, 0.485), (1.5, 0.645), (1.95, 0.735)):
        _ring(k.sub(x, y - 0.035, 0, pi / 2), 0, 0, 0, 0.028, 0.006, STEEL, SHINY, 13)
    k.path([(0.04, -0.03, 0), (0.55, 0.23, 0), (1.05, 0.45, 0), (1.5, 0.61, 0), (1.95, 0.7, 0), (2.4, 0.67, 0)], 0.004, WHITE, n=4)
    k.rod((2.4, 0.68, 0), (2.42, 0.68 - line, 0), 0.004, WHITE, n=4)
    y = 0.68 - 0.55 * line
    k.ball(2.41, y, 0, (0.055, 0.075, 0.055), RED, SHINY, n=15, rows=10)
    k.ball(2.41, y - 0.025, 0, (0.056, 0.055, 0.056), WHITE, SHINY, n=15, rows=10)
    if catch:
        g = k.sub(2.42, 0.68 - line, 0, R=roll(1.35))
        g.soft(-0.3, 0, 0, 0.56, 0.24, 0.13, "#5f9fc4", SHINY, e=0.85)
        g.soft(-0.3, -0.05, 0, 0.5, 0.15, 0.125, "#dfeaf0", SHINY, e=0.85)
        g.sheet([[(-0.55, 0.0, 0), (-0.55, 0.0, 0)], [(-0.78, 0.14, 0), (-0.72, 0.0, 0)]], "#3f7fa8", CLOTH)
        g.sheet([[(-0.55, 0.0, 0), (-0.55, 0.0, 0)], [(-0.72, 0.0, 0), (-0.78, -0.14, 0)]], "#3f7fa8", CLOTH)
        for s in (-1, 1):
            _eye(g, -0.13, 0.03, 0.055 * s, 0.028, s)
            for i in range(6):
                g.path([(-0.24 - 0.05 * i, 0.06, 0.063 * s), (-0.255 - 0.05 * i, 0.0, 0.069 * s), (-0.24 - 0.05 * i, -0.05, 0.064 * s)], 0.005, "#3f7fa8", n=4, bend=True)


__all__ = [n for n, f in globals().items() if getattr(f, "__module__", "") == __name__ and hasattr(f, "__wrapped__")]
