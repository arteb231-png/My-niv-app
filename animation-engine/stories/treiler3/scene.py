"""«Трейлер 3: Фінал»: every proof of mine meets a new lie, and two years later a child tells the truth over dinner.

One take of 43.6 s along the front of the same house: the garage gate, the door, the trailer on the lawn, the door again,
the sofa by the garage, the street, a coffee table in the autumn, and a long table before the house in the evening.
The house, the cast and the tools come from part one and part two (stories/treiler, stories/treiler2).
Every time below is taken from words.json; the comment after a time names the word it belongs to.
"""

import importlib.util
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props
from engine.camera import Shot
from engine.characters.presets import role
from engine.core import V, align, ease, lerp, roll, rot, tilt, up
from engine.effects import EFFECTS
from engine.kit import CLOTH, GLASS, GLOW, SHINY, Kit, shade
from engine.lips import Lips
from engine.moves import move
from engine.scene import Scene

HERE = Path(__file__).resolve().parent


def _part(name, folder):
    if name not in sys.modules:
        spec = importlib.util.spec_from_file_location(name, HERE.parent / folder / "scene.py")
        sys.modules[name] = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sys.modules[name])
    return sys.modules[name]


one = _part("treiler_one", "treiler")
two = _part("treiler_two", "treiler2")
one.lips = Lips(__file__)  # the lips follow the words of this part
from treiler_one import Actor, bump, hop, play, pop, put, sign, stamp  # noqa: E402

LENGTH = 43.6
RED, GOLD, CREAM, INK, TEAL, BLUE, GREEN, WOOD, IRON = one.RED, one.GOLD, one.CREAM, one.INK, one.TEAL, one.BLUE, one.GREEN, one.WOOD, one.IRON
PINK, STEEL = one.PINK, one.STEEL
E_, W, WIN = pi / 2, two.W, two.WIN

# ---------- cast ----------
hero, mama, tato, valer, wifey, cop = one.hero, one.mama, one.tato, one.valer, one.wifey, two.cop
boy, girl, lad, sis = one.KIDS
lawyer = role("businessman").remix("lawyer")
CAST = (hero, mama, tato, valer, wifey, boy, girl, lad, sis, cop, lawyer)


# ---------- moves that hold the things of this story ----------
@move("talk", "sad")
def swear(t):
    """A palm on the heart, the other hand on somebody's head beside him."""
    k = ease(0, 0.22, t)
    return dict(a=(-0.44 - 0.62 * k, 1.05 + 1.9 * k, 0.13 + 0.2 * k), b=(0.44 - 0.3 * k, 1.05 + 0.82 * k, 0.13 + 0.45 * k), bank=0.06 * k)


@move("floor", "smile")
def dine(t, seat=0.97, a=(-0.4, 1.72, 0.7), b=(0.4, 1.72, 0.7)):
    """On a chair with both hands where the scene wants them."""
    return dict(seat=seat, a=a, b=b, nod=0.02 * sin(1.6 * t))


@move("hands", "rage")
def crawl_out(t):
    """Out of a window up to the waist: one palm on the frame, a finger at the viewer."""
    k, h = ease(0, 0.25, t), 0.1 * sin(12 * t)
    return dict(a=(-0.44 - 0.4 * k, 1.05 + 0.5 * k, 0.13 + 0.55 * k), b=(0.44 + 0.4 * k, 1.05 + 1.1 * k + h, 0.13 + 0.75 * k), lean=0.42 * k, nod=-0.3 * k)


# ---------- new props ----------
def bigpen(m, place, yaw=0.0, long=5.6):
    """A fountain pen as long as a log. The tip is at the origin, the barrel goes to +Z."""
    k = Kit(m, place, yaw)
    T = tilt(pi / 2)
    k.turn(0, 0, 0, [0.001, 0.05, 0.16, 0.2, 0.12], [0, 0.12, 0.42, 0.62, 0.78], GOLD, SHINY, R=T, n=25)
    k.path([(0, 0.055, 0.1), (0, 0.17, 0.4), (0, 0.215, 0.6)], 0.012, INK, n=5)
    k.ball(0, 0.2, 0.6, 0.035, INK, n=9, rows=7)
    k.turn(0, 0, 0, [0.14, 0.21, 0.25, 0.27], [0.74, 0.78, 1.2, 1.6], INK, SHINY, R=T, n=33)
    for z in (0.86, 0.98, 1.1, 1.22):
        k.turn(0, 0, 0, [0.2, 0.262, 0.2], [z - 0.02, z, z + 0.02], shade(INK, 0.25), SHINY, R=T, n=33)
    k.turn(0, 0, 0, [0.27, 0.31, 0.31, 0.27], [1.58, 1.6, 1.72, 1.74], GOLD, SHINY, R=T, n=33)
    k.turn(0, 0, 0, [0.27, 0.32, 0.34, 0.33, 0.28, 0.16, 0.001], [1.72, 1.9, 3.0, 4.4, long - 0.25, long - 0.05, long], BLUE, SHINY, R=T, n=41)
    for z in (3.3, 3.42):
        k.turn(0, 0, 0, [0.33, 0.355, 0.355, 0.33], [z - 0.03, z - 0.02, z + 0.02, z + 0.03], GOLD, SHINY, R=T, n=41)
    k.path([(0, 0.3, long - 0.35), (0, 0.46, long - 0.4), (0, 0.44, long - 1.2), (0, 0.37, long - 1.75)], [0.06, 0.055, 0.05, 0.06], GOLD, SHINY, bend=True)
    k.ball(0, 0.37, long - 1.75, 0.075, GOLD, SHINY, n=13, rows=9)
    for s in (-1, 1):
        k.label(0.345 * s, 0, 2.55, 1.3, 0.34, "ПІДПИС", BLUE, R=rot(E_ * s))


def gate(m, place, yaw=0.0):
    """The garage gate let down: 5.4 wide, 4.3 high, the middle of its foot is the origin."""
    k = Kit(m, place, yaw)
    for i in range(10):
        k.box(0, 0.215 + 0.43 * i, 0, 5.4, 0.41, 0.09, shade("#fbf1da", -0.03 * (i % 2)))
        k.box(0, 0.43 * i + 0.012, 0.03, 5.4, 0.025, 0.06, "#cdbf9f")
        for x in (-2.55, 2.55):
            k.ball(x, 0.215 + 0.43 * i, 0.055, 0.03, STEEL, SHINY, n=7, rows=5)
    k.box(0, 0.32, 0.09, 0.8, 0.09, 0.08, IRON, SHINY)
    k.box(0, 0.05, 0.03, 5.42, 0.12, 0.12, IRON)


def bigphone(m, place, yaw=0.0, title="СІМ'Я", dark=False):
    """A telephone 3.9 high that stands on its foot; the screen looks to +Z."""
    k = Kit(m, place, yaw)
    k.soft(0, 1.95, 0, 2.3, 3.9, 0.26, STEEL, SHINY, e=0.14, n=49, rows=15)
    k.soft(0, 1.95, 0.02, 2.22, 3.82, 0.26, INK, SHINY, e=0.14, n=49, rows=15)
    k = k.sub(0, 0, 0.045)  # everything of the screen lies on the glass
    k.box(0, 1.95, 0.15, 2.04, 3.56, 0.02, "#24222e" if dark else "#dbe7ee", *([GLASS] if dark else []))
    k.soft(0, 3.62, 0.17, 0.5, 0.1, 0.02, INK, e=0.6, n=17, rows=7)
    for y in (2.6, 3.0):
        k.box(1.16, y, -0.045, 0.05, 0.3, 0.12, STEEL, SHINY)
    if dark:
        for s in (-1, 1):  # crossed eyes and a flat mouth
            for q in (-1, 1):
                k.box(0.42 * s, 2.4, 0.17, 0.42, 0.07, 0.015, "#8f939f", R=roll(q * pi / 4))
        k.box(0, 1.75, 0.17, 0.7, 0.07, 0.015, "#8f939f")
        for p, q, r in (((-0.9, 0.5), (-0.3, 1.1), (-0.5, 1.6)), ((-0.3, 1.1), (0.4, 0.9), (0.9, 1.3)), ((0.4, 0.9), (0.5, 0.5), (0.8, 0.3))):
            k.path([(*p, 0.17), (*q, 0.17), (*r, 0.17)], 0.012, "#c9ccd6", n=5, bend=False)
        return
    k.box(0, 3.4, 0.165, 2.04, 0.44, 0.02, TEAL)
    k.can(-0.74, 3.4, 0.17, 0.16, 0.02, GOLD, R=tilt(pi / 2), n=25)
    k.ball(-0.74, 3.44, 0.19, (0.06, 0.06, 0.02), CREAM, n=11, rows=7)
    k.ball(-0.74, 3.33, 0.19, (0.1, 0.06, 0.02), CREAM, n=11, rows=7)
    k.label(0.14, 3.4, 0.18, 1.3, 0.3, title, TEAL)
    k.soft(-0.14, 0.38, 0.165, 1.6, 0.26, 0.03, "#ffffff", e=0.5, n=25, rows=9)
    k.can(0.84, 0.38, 0.165, 0.14, 0.03, GREEN, R=tilt(pi / 2), n=25)
    k.path([(0.79, 0.31, 0.2), (0.91, 0.38, 0.2), (0.79, 0.45, 0.2)], 0.02, CREAM, n=5)
    for i in range(24):  # a quiet pattern of the wallpaper
        x, y = -0.85 + 0.34 * (i % 6), 0.75 + 0.62 * (i // 6)
        k.ball(x + 0.1 * (i // 6 % 2), y, 0.16, (0.035, 0.035, 0.006), "#c6d6df", n=9, rows=5)


def bubble(m, place, yaw=0.0, text="НІ", colour="#ffffff", w=1.4, h=0.42, side=-1):
    """One message; its middle is the origin, the tail is on the side of the writer."""
    k = Kit(m, place, yaw)
    k.soft(0, 0, 0, w, h, 0.05, shade(colour, -0.18), e=0.3, n=29, rows=9)
    k.soft(0, 0.012, 0.012, w - 0.03, h - 0.03, 0.05, colour, e=0.3, n=29, rows=9)
    x = side * w / 2
    k.sheet([[(x - 0.16 * side, -h / 2 + 0.16, 0.03), (x + 0.14 * side, -h / 2 - 0.05, 0.03)][:: -side], [(x - 0.3 * side, -h / 2 + 0.03, 0.03), (x + 0.14 * side, -h / 2 - 0.05, 0.03)][:: -side]], colour)
    k.label(0, 0.01, 0.042, w * 0.88, h * 0.72, text, colour)
    x, y, q = w / 2 - 0.13, -h / 2 + 0.055, min(1.0, h / 0.42)
    for i in range(2):  # read, read
        k.path([(x - 0.05 + 0.035 * i, y + 0.02 * q, 0.045), (x - 0.03 + 0.035 * i, y, 0.045), (x + 0.015 + 0.035 * i, y + 0.05 * q, 0.045)], 0.006, TEAL, n=5)
    for i in range(3):  # the time of the message
        k.box(x - 0.2 + 0.035 * i, y + 0.02, 0.043, 0.022, 0.025, 0.006, shade(colour, -0.4))
    for j in (-1, 1):  # a pinned corner
        k.ball(side * (w / 2 - 0.05), j * (h / 2 - 0.05), 0.036, 0.014, shade(colour, -0.35), n=9, rows=7)


def cctv(m, place, yaw=0.0):
    """A guard camera on a bracket; the lens looks to +Z."""
    k = Kit(m, place, yaw)
    k.can(0, 0.0, -0.42, 0.17, 0.05, STEEL, SHINY, R=tilt(pi / 2), n=21)
    k.path([(0, 0, -0.4), (0, 0.02, -0.15), (0, 0.16, 0)], 0.045, STEEL, SHINY, bend=True)
    k.soft(0, 0.32, 0.1, 0.36, 0.34, 0.86, CREAM, SHINY, e=0.25, n=33, rows=15)
    k.soft(0, 0.5, 0.14, 0.44, 0.06, 0.98, shade(CREAM, -0.1), SHINY, e=0.3)
    k.turn(0, 0.32, 0.5, [0.001, 0.15, 0.17, 0.17, 0.13, 0.12, 0.001], [0, 0, 0.02, 0.14, 0.14, 0.08, 0.07], INK, SHINY, R=tilt(pi / 2), n=29)
    k.ball(0, 0.32, 0.575, (0.1, 0.1, 0.03), "#31486b", GLASS, n=17, rows=9)
    k.ball(0.04, 0.36, 0.61, 0.022, "#ffffff", GLOW, n=9, rows=7)
    k.ball(0.13, 0.43, 0.545, 0.03, "#ff3b30", GLOW, n=9, rows=7)
    for i in range(4):
        k.box(0.182, 0.32, -0.15 + 0.09 * i, 0.01, 0.16, 0.03, INK)
    k.path([(0, 0.25, -0.33), (0.1, 0.05, -0.42), (0.08, -0.15, -0.44)], 0.018, INK, n=5, bend=True)


def stopboard(m, place, yaw=0.0):
    """The paper of the lawyer on a post: father and brother, stop."""
    k = Kit(m, place, yaw)
    k.box(0, 1.2, -0.06, 0.16, 2.5, 0.12, WOOD)
    k.soft(0, 2.3, 0, 2.3, 1.62, 0.1, CREAM, e=0.1, n=33, rows=9)
    k.box(0, 2.88, 0.055, 2.16, 0.36, 0.02, RED)
    k.label(0, 2.88, 0.07, 2.0, 0.3, "ЗАБОРОНЕНО", RED)
    k.label(0, 2.4, 0.06, 1.9, 0.36, "БАТЬКОВІ", CREAM)
    k.label(0, 2.02, 0.06, 1.9, 0.36, "І БРАТОВІ", CREAM)
    for x in (-1.03, 1.03):
        for y in (1.62, 2.98):
            k.ball(x, y, 0.06, 0.035, IRON, SHINY, n=9, rows=7)
    k.path([(-0.8, 1.72, 0.06), (-0.55, 1.78, 0.06), (-0.35, 1.7, 0.06), (-0.15, 1.76, 0.06), (0.1, 1.72, 0.06)], 0.012, BLUE, n=5, bend=True)
    k.ball(0.75, 1.72, 0.055, (0.17, 0.17, 0.02), "#c8452f", n=25, rows=7)
    k.ball(0.75, 1.72, 0.07, (0.11, 0.11, 0.015), "#e8705a", n=21, rows=7)


def receipt(m, place, yaw=0.0):
    """A long till receipt from the laundry. It hangs down from y = 0."""
    k = Kit(m, place, yaw)
    w, L = 1.0, 1.7
    z = lambda b: 0.05 * sin(5 * b)
    k.sheet([[(w * a, -L * b, z(b)) for a in np.linspace(-0.5, 0.5, 7)] for b in np.linspace(0, 1, 17)], "#ffffff")
    k.sheet([[(w * a, -L * b, z(b) - 0.012) for a in np.linspace(0.5, -0.5, 7)] for b in np.linspace(0, 1, 17)], "#e9e4da")
    k.label(0, -0.22, 0.06, 0.9, 0.24, "ПРАЛЬНЯ", "#ffffff")
    for i in range(6):
        k.box(-0.12, -0.46 - 0.12 * i, z(0.27 + 0.07 * i) + 0.012, 0.52, 0.03, 0.008, "#a9adba")
        k.box(0.34, -0.46 - 0.12 * i, z(0.27 + 0.07 * i) + 0.012, 0.18, 0.03, 0.008, "#7d8090")
    for i in range(16):
        k.box(-0.36 + 0.048 * i, -1.32, z(0.78) + 0.015, 0.012 + 0.014 * (i % 3 == 0), 0.17, 0.008, INK)
    two.squiggle(k, 0.1, -1.53, z(0.9) + 0.015, 0.4, r=0.01)
    for i in range(10):  # a torn edge
        k.box(-0.45 + 0.1 * i, -L, z(1), 0.07, 0.07, 0.006, "#ffffff", R=roll(pi / 4))


def photo_card(m, place, yaw=0.0):
    """The photograph of the forged agreement as a message; its middle is the origin."""
    k = Kit(m, place, yaw)
    k.soft(0, 0, 0, 1.62, 1.86, 0.05, "#bfe3a8", e=0.12, n=33, rows=9)
    k.box(0, 0.05, 0.03, 1.46, 1.62, 0.01, "#ffffff")
    k.box(0, 0.68, 0.04, 1.3, 0.24, 0.01, RED)
    k.label(0, 0.68, 0.05, 1.2, 0.18, "ДОГОВІР ОРЕНДИ", RED)
    for i in range(4):
        k.box(-0.05 * (i % 2), 0.4 - 0.1 * i, 0.038, 1.15 - 0.14 * (i % 2), 0.028, 0.006, "#a9adba")
    two.squiggle(k, 0.0, -0.28, 0.045, 0.78, r=0.018)
    q = np.linspace(0, 2 * pi, 41)
    k.path(np.stack((0.62 * np.cos(q), -0.3 + 0.27 * np.sin(q), np.full(41, 0.05)), 1), 0.022, RED, n=6)
    k.label(0, -0.68, 0.045, 1.1, 0.2, "ПІДРОБКА", "#ffffff")


def podium(m, place, yaw=0.0, high=2.0):
    """Two steps: the first place goes up and down, the second stays."""
    k = Kit(m, place, yaw)
    for x, h, w, c, n in ((0.0, high, 1.7, GOLD, "1"), (1.75, 0.55, 1.5, "#b9bdc9", "2")):
        k.box(x, h / 2, 0, w, h, 1.4, c)
        k.box(x, h - 0.05, 0, w + 0.1, 0.12, 1.5, CREAM)
        k.box(x, 0.06, 0.02, w + 0.06, 0.12, 1.42, shade(c, -0.25))
        for s in (-1, 1):
            for y in np.arange(0.2, h - 0.15, 0.3):
                k.ball(x + (w / 2 - 0.1) * s, y, 0.71, 0.03, CREAM, SHINY, n=7, rows=5)
        if h > 0.35:
            k.label(x, max(0.25, h - 0.55) if h > 1 else h / 2, 0.715, 0.7, min(0.8, 0.75 * h), n, c)


def vase_of_leaves(m, place, yaw=0.0):
    """A little jug with autumn twigs for the coffee table."""
    k = Kit(m, place, yaw)
    k.turn(0, 0, 0, [0.001, 0.09, 0.14, 0.1, 0.06, 0.08], [0, 0, 0.12, 0.24, 0.3, 0.34], BLUE, SHINY, n=25)
    k.turn(0, 0.12, 0, [0.135, 0.147, 0.135], [0, 0.02, 0.04], GOLD, SHINY, n=25)
    for i in range(7):
        a = i * 0.9
        x, z = 0.2 * cos(a), 0.12 * sin(a)
        k.path([(0, 0.3, 0), (0.6 * x, 0.5, 0.6 * z), (x, 0.66 + 0.06 * (i % 3), z)], 0.012, WOOD, n=5, bend=True)
        k.leaves(x, 0.68 + 0.06 * (i % 3), z, (0.09, 0.09, 0.09), ("#d9772a", "#c9482a", "#e0a83a")[i % 3], 7, 0.13, i)


def white_flag(m, place, yaw=0.0):
    """A napkin on a fork: he gives up."""
    k = Kit(m, place, yaw)
    k.rod((0, -0.3, 0), (0, 1.45, 0), 0.035, STEEL, SHINY)
    k.ball(0, 1.5, 0, 0.06, STEEL, SHINY, n=11, rows=9)
    for s, c in ((1, "#ffffff"), (-1, "#e9e4da")):
        k.sheet([[(x, y + 0.03 * sin(7 * x), 0.08 * sin(6 * x) + 0.008 * s) for y in np.linspace(0.75, 1.38, 7)][::s] for x in np.linspace(0.03, 0.95, 13)], c, CLOTH)
    k.path([(0.9, 0.78, 0.0), (0.9, 1.05, -0.02), (0.9, 1.35, 0.0)], 0.012, RED, n=5)
    k.box(0.48, 1.06, 0.045, 0.14, 0.14, 0.01, RED, CLOTH, R=roll(pi / 4))
    for i in range(12):  # stitches along the hem
        x = 0.08 + 0.075 * i
        for y in (0.79, 1.33):
            k.box(x, y + 0.03 * sin(7 * x), 0.08 * sin(6 * x) + 0.02, 0.04, 0.012, 0.012, BLUE, CLOTH)
    for y in (0.78, 1.34):
        k.turn(0, y, 0, [0.036, 0.055, 0.036], [0, 0.025, 0.05], GOLD, SHINY, n=17)
    for x in (-0.09, -0.03, 0.03, 0.09):  # the tines
        k.path([(0, 1.5, 0), (x, 1.6, 0), (x, 1.82, 0)], 0.016, STEEL, SHINY, n=7)


def garland(m, place, yaw=0.0):
    """The evening lamps over the long table: from the wall to the pen that stands as a post."""
    k = Kit(m, place, yaw)
    places._bulbs(k, (-2.6, 5.25, W + 0.4), (-2.6, 4.7, 2.6), 0.5, 11)
    places._bulbs(k, (-2.6, 4.7, 2.6), (5.6, 4.7, 2.6), 0.9, 20)
    places._bulbs(k, (5.6, 4.7, 2.6), (5.4, 5.25, W + 0.4), 0.5, 11)
    places._bulbs(k, (-2.6, 5.3, W + 0.5), (5.4, 5.3, W + 0.5), 0.35, 18)


def feast(m, place, yaw=0.0):
    """The long table before the house, 7.2 long: a cloth, plates, jugs, candles."""
    k = Kit(m, place, yaw)
    props.table(m, V(*place), w=7.2, d=1.5, h=1.6, colour=WOOD)
    k.box(0, 1.615, 0, 7.3, 0.03, 1.56, CREAM, CLOTH)
    k.sheet([[(x, 1.62 - d, 0.79 + 0.05 * (1 + sin(5 * x)) * d / 0.8) for x in np.linspace(-3.65, 3.65, 61)] for d in np.linspace(1.54, 0, 8)], CREAM, CLOTH)
    for i in range(24):
        k.box(-3.5 + 7.0 * i / 23, 0.42, 0.965, 0.13, 0.13, 0.015, (RED, BLUE)[i % 2], CLOTH, R=roll(pi / 4))
    for i in range(17):  # the embroidered band
        x = -3.4 + 6.8 * i / 16
        for a, c in ((0.27, RED), (0.17, CREAM), (0.1, BLUE)):
            k.box(x, 1.0, 0.885 + 0.05 * (0.27 - a), a, a, 0.012, c, CLOTH, R=roll(pi / 4))
        for y in (0.74, 1.26):
            k.box(x + 0.2125, y, 0.875 + 0.05 * (y < 1), 0.09, 0.09, 0.012, BLUE, CLOTH, R=roll(pi / 4))
            k.box(x + 0.2125, y, 0.87 + 0.05 * (y < 1), 0.4, 0.022, 0.012, RED, CLOTH)
    for i in range(6):
        x = -2.88 + 1.15 * i
        if i != 2:
            props.varenyky(m, k.at(x, 1.63, 0.25), colour=(RED, BLUE)[i % 2], s=0.75)
        props.cup(m, k.at(x + 0.5, 1.63, 0.05), colour=(TEAL, RED, GOLD)[i % 3], s=0.9)
    props.varenyky(m, k.at(-0.58, 1.63, 0.22), colour=GOLD, s=0.95)
    props.borscht(m, k.at(1.15, 1.63, -0.32), s=0.85)
    props.bread(m, k.at(-1.2, 1.63, -0.35), s=0.8)
    for x in (-2.3, 2.3):
        props.candle(m, k.at(x, 1.63, -0.3), s=1.3)
        k.ball(x, 2.25, -0.3, (0.05, 0.1, 0.05), "#ffe08a", GLOW, n=11, rows=9)
    k.solid(0, 0.35, 7.2, 0.7, 1.7, name="long table")  # the knees go under it


one.__dict__.update(bigpen=bigpen, gate=gate, bigphone=bigphone, bubble=bubble, cctv=cctv, stopboard=stopboard, receipt=receipt, photo_card=photo_card,
                    podium=podium, vase_of_leaves=vase_of_leaves, white_flag=white_flag, garland=garland, feast=feast)

# ---------- the plan of the set ----------
GATE = V(8.2, 0, W - 0.02)
TRAILER = V(-14.6, 0, -0.1)
SOFA = V(6.55, 0, 0.7)
PHONE = V(9.35, 0, -0.9)
LOT = V(17.0, 0, -0.4)
CAFE = V(27.0, 0, 0.5)
FEAST = V(1.5, 0, 0.9)


# ---------- the place ----------
def world(m):
    """The street of part two; the trees at its far end are already yellow."""
    tree = two._tree

    def seasons(k, x, y, z, season, *rest, **kw):
        tree(k, x, y, z, "autumn" if x > 24 else season, *rest, **kw)

    two._tree = seasons
    try:
        two.world(m)
    finally:
        two._tree = tree
    k = Kit(m, V(0, 0, 0))
    _put = two._put
    _put(k, props.kiosk, 30.0, -3.2, text="КАВА", colour=RED)
    _put(k, props.round_table, CAFE[0], CAFE[2], r=0.8, colour=CREAM)
    for d in (-1, 1):
        _put(k, props.chair, CAFE[0] + 1.6 * d, CAFE[2], -d * 1.1, colour=TEAL, seat=RED)
    places.litter(k.sub(CAFE[0], 0.0, 0), "autumn", seed=4, n=150, x=4.5, z=(-4.0, 4.5), stones=8)
    _put(k, props.street_lamp, 23.4, -3.4, y=-0.08, h=5.4)
    _put(k, props.bench, 33.4, -2.6)


# ---------- 0-2.3 s: four of them sign my gate with a pen as big as a log ----------
SIG = 26.0


def ink(u):
    """The signature on the gate: the same loops as in the forged agreement."""
    return V(8.05 + 3.9 * (u - 0.5) + 0.4 * sin(SIG * u), 2.55 + 0.8 * cos(SIG * u) * (1 - 0.6 * u), W + 0.06)


PEN = V(4.75, 1.5, 1.9) / np.linalg.norm(V(4.75, 1.5, 1.9))  # from the tip to the tail
ram = [Actor(s, (x - 3.4, z), E_, routes=[dict(t=(-2.0, 4.2), to=[(x + 5.2, z)], yaw=E_, step=0.62)]) for s, x, z in ((valer, 8.75, -1.75), (tato, 9.95, -1.3), (mama, 11.15, -0.85))]


def hook(m, t):
    if t > 9.9:
        return
    put(m, stamp("gate"), GATE)
    lead = ram[0].now(min(t, 2.6))["o"][0]
    u = float(np.clip((lead - 7.35) / 3.6, 0.05, 1.0))
    k = Kit(m, V(0, 0, 0))
    n = max(4, round(150 * u))
    k.path([ink(q) for q in np.linspace(0.0, u, n)], 0.085, BLUE, SHINY, n=9)
    if u > 0.98:
        k.path([(6.3, 1.25, W + 0.07), (lerp(6.3, 10.3, ease(1.9, 2.3, t)), 1.4, W + 0.07)], 0.075, BLUE, SHINY, n=9)
    for j, q in enumerate((0.12, 0.36, 0.6, 0.84)):  # the ink runs down
        if u > q:
            p = ink(q)
            d = 0.7 * ease(0, 1.8, (u - q) * 2.2) * (0.6 + 0.4 * (j % 2))
            k.rod(p, p - up * d, 0.035, BLUE, SHINY, n=7)
            k.ball(*(p - up * d), (0.06, 0.08, 0.05), BLUE, SHINY, n=11, rows=9)
    if t > 2.75:
        return
    tip = ink(u) + V(0, 0, 0.05)
    base = V(lead - 1.75, 2.45 + 0.05 * sin(9 * t), W + 0.1)
    d = base + 5.6 * PEN - tip
    d /= np.linalg.norm(d)
    side = np.cross(up, d)
    side /= np.linalg.norm(side)
    R = np.column_stack((side, np.cross(d, side), d))
    put(m, stamp("bigpen"), tip, R=R)
    for i, a in enumerate(ram):
        o = a.now(t)["o"]
        s = (o[0] - tip[0]) / d[0]
        at = lambda e: tip + d * (s + e) + V(0, -0.27, 0.12)
        a.draw(m, t, ("smug", "rage", "joy")[i], (at(0.28), 1), (at(-0.28), 1), lean=-0.1, turn=(-0.5, 0.35, 0.2)[i] * bump(t, 0.2 + 0.3 * i, 1.7 + 0.2 * i))
    # The boy rides on the pen like on a horse.
    q = tip + d * 3.7 + up * 0.3
    play(m, t, boy, [(-1, "sit", {"seat": 0.05})], q - up * 0.12, 0.1, [(-1, "joy"), (1.2, "laugh")], blinks=(0.9,), rise=0.05 * abs(sin(10 * t)))
    EFFECTS["sweat"].draw(m, ram[1].now(t)["o"] + up * 3.2, (t + 0.4) % 1.2)


# ---------- 2.3-11.6 s: my words against theirs ----------
ME, COP = V(4.7, 0, 1.2), V(2.55, 0, 1.05)


def court(m, t):
    if t > 11.75:
        return
    nod = 0.32 * sin(15 * (t - 2.7)) * bump(t, 2.65, 3.7)
    shake = 0.55 * sin(14 * (t - 4.3)) * bump(t, 4.2, 5.05)
    held = ease(2.45, 2.6, t) * ease(5.1, 5.0, t)
    play(m, t, hero, [(-1, "gasp"), (2.4, "cross_arms"), (5.15, "show_both"), (7.4, "hips"), (9.9, "cross_arms")], ME, lerp(0.75, 0.15, ease(2.0, 2.4, t)) - 0.2 * ease(5.2, 5.5, t),
         [(-1, "shock"), (1.2, "rage"), (2.4, "squint"), (3.0, "surprised"), (3.7, "angry"), (5.1, "determined"), (6.8, "smug"), (7.6, "squint"), (8.9, "angry"), (10.2, "smile")], blinks=(0.7, 2.2, 3.75, 5.6, 7.2, 8.6, 10.6),
         turn=0.3 * ease(1.6, 0.4, t) + shake - 0.45 * ease(9.9, 10.2, t) + 0.15 * held, nod=nod, rise=0.25 * bump(t, 2.0, 2.4) + 0.2 * bump(t, 5.2, 5.5))
    # The brother nods and shakes my head with his own hand.
    if 2.2 < t < 5.6:
        o, y = hop(t, 2.25, 2.5, (8.6, 0, 1.0), (6.0, 0, 0.95), 0.9) if t < 4 else hop(t, 5.05, 5.45, (6.0, 0, 0.95), (9.6, 0, 0.6), 0.9)
        r = play(m, t, valer, [(2.2, "swear")], o, 0.0, [(2.2, "sad"), (3.4, "joy"), (3.75, "squint"), (4.4, "angry")], blinks=(2.9, 3.7, 4.7), rise=y, turn=-0.25, power=1.5)
    if t < 1.9 or t > 11.75:
        return
    g = pop(t, 2.4, 0.3)
    r = play(m, t, cop, [(1.9, "write"), (5.4, "look_glass"), (7.3, "write"), (8.75, "scratch_head"), (9.82, "hips"), (10.6, "accuse")], COP, 0.25,
             [(1.9, "squint"), (3.0, "neutral"), (5.3, "surprised"), (6.9, "determined"), (7.5, "squint"), (8.8, "surprised"), (9.8, "determined"), (10.6, "angry")], blinks=(2.8, 4.4, 5.9, 7.7, 9.5, 10.4),
             turn=0.35 * ease(2.0, 2.3, t) * ease(9.9, 9.7, t) + 0.3 * ease(6.9, 7.1, t) * ease(9.8, 9.6, t), power=1.5)
    if t < 5.35 or 7.3 < t < 8.8:
        put(m, stamp("book", colour=BLUE, open=True), r.a + V(0.05, 0.05, 0.05), R=rot(0.35) @ tilt(0.9), s=0.9 * max(0.02, g))
    elif t > 9.75:
        put(m, stamp("book", colour=BLUE), r.a + V(0, 0.05, 0.1), R=rot(0.2) @ roll(0.3), s=0.9)


TELL = V(3.75, 0, -0.9)


def proof(m, t):
    """The correspondence on a telephone as tall as a wardrobe."""
    if not 5.1 < t < 10.6:
        return
    g = pop(t, 5.3, 0.4) * ease(10.5, 10.1, t)
    if g < 0.02:
        return
    o = TELL + up * 0.9
    put(m, stamp("bigphone", title="БРАТ"), lerp(ME + V(-0.6, 1.8, 0.6), o, ease(5.2, 5.55, t)), R=roll(0.5 * (1 - min(1, g))), s=g)
    if t < 5.6:
        return
    for at, text, c, w, h, x, y, side in ((5.62, "ВІДДАЙ ДІМ!", "#ffffff", 1.45, 0.42, -0.22, 2.85, -1), (6.0, "НУ БУДЬ ЛАСКА!", "#ffffff", 1.55, 0.42, -0.18, 2.35, -1), (6.76, "НІ.", "#bfe3a8", 1.6, 1.05, 0.12, 1.42, 1)):
        b = pop(t, at, 0.3) * g
        if b > 0.02:
            put(m, stamp("bubble", text=text, colour=c, w=w, h=h, side=side), o + V(x, y, 0.2), s=b)


def excuse(m, t):
    """Tato covers the screen and pulls a receipt of the laundry out of his jacket."""
    if not 7.0 < t < 11.8:
        return
    o, y = hop(t, 7.05, 7.4, (8.4, 0, 0.6), (3.7, 0, 1.55), 1.5) if t < 9.4 else hop(t, 10.65, 11.0, (3.7, 0, 1.55), (6.6, 0, 1.6), 1.2)
    r = play(m, t, tato, [(7.0, "arms_out"), (8.5, "show_paper"), (10.0, "gasp")], o, 0.0, [(7.0, "scared"), (8.05, "rage"), (8.55, "joy"), (9.7, "scared")], blinks=(7.7, 8.5, 9.4, 10.5), rise=y,
             turn=0.22 * sin(5 * t) * ease(8.6, 8.2, t) - 0.35 * ease(9.8, 10.0, t), power=1.7)
    if 7.4 < t < 10.6:
        EFFECTS["sweat"].draw(m, r.head + up * 0.2, (t - 7.4) % 1.2 + 0.05)
    g = pop(t, 8.6, 0.35) * ease(10.4, 10.1, t)
    if g > 0.02:
        put(m, stamp("receipt"), (r.a + r.b) / 2 + V(0, 0.1, 0.14), R=roll(0.05 * sin(11 * t)), s=1.12 * g)


# ---------- 9.8-14.5 s: out with the things; the wife did not know ----------
def leaf_at(t):
    return ease(10.75, 10.92, t) * ease(16.0, 15.7, t)


BAGS = ((11.02, "suitcase", dict(colour="#b5543c"), (-0.35, 0, 1.75), 0.3), (11.16, "suitcase", dict(colour="#3f7a55"), (1.45, 0, 1.2), -0.4), (11.3, "suitcase", dict(colour=GOLD), (0.6, 0, 2.2), 0.1), (11.42, "floor_lamp", dict(lit=False, colour=RED, h=2.6), (2.35, 0, 0.6), 0.0),
        (11.55, "bag", dict(colour="#5a3f7a"), (-1.55, 0, 2.4), 0.5))


def low(name, **opt):
    """How far a prop reaches under its origin: bags hang from their handle."""
    return -float(stamp(name, **opt)[0][:, 1].min())


def front(m, t):
    """The front door in every scene, and what flies out of it."""
    put(m, stamp("door_leaf"), V(-1.27, 0.02, W - 0.02), yaw=1.75 * leaf_at(t))
    if not 10.7 < t < 14.62:
        return
    for i, (at, name, opt, o, yaw) in enumerate(BAGS):
        a = at - 0.42
        if t < a:
            continue
        p, y = hop(t, a, at, (0, 0.8, W - 2.0), o, 2.0)
        q = 1 - 0.2 * bump(t, at, at + 0.2)
        spin = 6.28 * (1 - ease(a, at, t)) * (-1) ** i
        put(m, stamp(name, **opt), p + up * (y + 1.15 * q * low(name, **opt)), R=rot(yaw) @ roll(spin), s=(1.15, 1.15 * q, 1.15))
        if t > at:
            EFFECTS["dust"].draw(m, V(*o), t - at, s=0.6)


def wife(m, t):
    if not 11.0 < t < 14.62:
        return
    o = V(-1.35, 0, 0.55)
    a = 13.12
    hit = [13.62, 13.98, 14.34]
    swing = sum(bump(t, h - 0.22, h + 0.14) for h in hit)
    r = play(m, t, wifey, [(11.0, "cry"), (a, "accuse", {"flip": True})], o, 0.12 - 0.75 * ease(a, a + 0.2, t), [(11.0, "cry"), (13.0, "shock"), (13.35, "rage")], blinks=(12.95,), turn=-0.2 * ease(a, a + 0.2, t), nod=0.1 * sin(9 * t) * (t < a), rise=0.2 * bump(t, a, a + 0.25))
    if t < 13.2:  # two fountains
        k = Kit(m, r.head, 0.12)
        e = ease(11.2, 11.6, t) * ease(13.2, 13.0, t)
        for s in (-1, 1) if e > 0.02 else ():
            for i in range(9):
                u = (1.9 * t + i / 9) % 1
                k.ball(s * (0.2 + 1.15 * u), 0.05 + 1.5 * u - 2.6 * u * u, 0.45 + 0.35 * u, (0.075 * e, 0.1 * e, 0.075 * e), "#7fc8ef", GLASS, n=11, rows=9)
    brother = V(-3.3, 0, 0.75)
    if t > 13.2:
        put(m, stamp("bag", colour=PINK), r.a + V(-0.25 * swing, 0.45 * swing - 0.1, 0.1), R=roll(1.7 * swing), s=1.25)
    duck = sum(bump(t, h - 0.05, h + 0.3) for h in hit)
    b = play(m, t, valer, [(11.0, "whisper"), (13.15, "gasp"), (13.5, "cover_ears")], brother, 0.35, [(11.0, "smug"), (13.1, "shock"), (13.5, "scared")], blinks=(12.2, 13.4), rise=-0.16 * duck, turn=0.5 * ease(13.2, 13.0, t) - 0.2, nod=0.3 * duck)
    for h in hit:
        EFFECTS["hit"].draw(m, b.head + V(0.45, 0.35, 0.3), t - h) if h < t < h + 0.5 else None
    if t > 13.65:
        EFFECTS["dizzy_stars"].draw(m, b.head, t - 13.65)


# ---------- 14.5-17.4 s: live in it ----------
STEP = V(-16.35, 0, 3.6)
PEEK = ((tato, (-0.75, 2.2, -0.2), 0.15, 16.62), (wifey, (2.45, 2.05, -0.3), -0.1, 16.74), (valer, (0.95, 2.1, -0.3), 0.0, 16.86), (boy, (2.6, 0.72, 1.1), -0.15, 16.96))


def lawn(m, t):
    if not 14.42 < t < 17.45:
        return
    full = sum(bump(t, at, at + 0.35) for *_, at in PEEK)
    s = (1 + 0.035 * full, 1 - 0.03 * full, 1 + 0.03 * full)
    put(m, stamp("trailer"), TRAILER, R=roll(0.02 * sin(22 * t) * min(1, full)), s=s)
    put(m, stamp("bow"), TRAILER + V(-2.6, 3.72, 0.3), s=1.15)
    r = play(m, t, mama, [(14.4, "hips"), (15.35, "shrug"), (16.3, "gasp")], STEP, 0.35, [(14.4, "angry"), (15.4, "surprised"), (16.6, "shock")], blinks=(14.7, 16.0, 17.0), turn=0.3 * ease(15.6, 15.9, t) - 0.35 * bump(t, 14.7, 15.5), power=1.5)
    EFFECTS["question"].draw(m, r.head, t - 15.4) if 15.4 < t < 16.4 else None
    at = V(-14.65, 0, 3.7)
    r = play(m, t, hero, [(14.4, "cross_arms"), (15.95, "give", {"flip": True})], at, -0.35, [(14.4, "neutral"), (15.6, "smile"), (16.5, "smug"), (16.9, "joy")], blinks=(15.2, 16.05, 17.2), turn=-0.25 + 0.35 * ease(16.55, 16.75, t), power=1.4)
    if t > 15.95:
        g = pop(t, 16.0, 0.3)
        put(m, stamp("key"), r.a + V(0, -0.05, 0.12), R=roll(E_ + 0.35 * sin(10 * t)), s=2.3 * g)
        EFFECTS["sparkles"].draw(m, r.a + V(0, 0, 0.2), t - 16.1, r=0.5, n=8)
    for spec, (x, y, z), yaw, a in PEEK:
        h = pop(t, a, 0.32)
        if h > 0.02:
            deep = 1.5 * (1 - min(1.0, h)) if y < 2 else 0.0
            low = 1.8 * (1 - h) if y > 2 else 0.0
            play(m, t, spec, [(16.5, "big_wave" if spec is boy else "gasp")], TRAILER + V(x, y - low, z - deep), yaw, [(16.5, "surprised" if spec is not boy else "joy")], blinks=(17.2,), rise=0.0)


# ---------- 17.4-20.4 s: locks, cameras, a lawyer ----------
LOCKS = ((17.62, 0.72, 1.95), (17.74, -0.55, 2.95), (17.86, 0.55, 0.95), (17.98, -0.5, 1.35), (18.1, 0.1, 2.35))
EYES = ((18.18, -1.5, 4.62, W + 2.1, 0.45), (18.27, 0.0, 4.62, W + 2.1, 0.0), (18.36, 1.5, 4.62, W + 2.1, -0.45), (18.45, -3.05, 4.35, W + 0.75, 0.5), (18.54, 3.0, 4.2, W + 0.75, -0.4))


def fortress(m, t):
    if not 17.3 < t < 20.62:
        return
    for i, (at, x, y) in enumerate(LOCKS):
        g = pop(t, at - 0.05, 0.25)
        if g > 0.02:
            put(m, stamp("padlock", colour=(GOLD, STEEL)[i % 2]), V(x, y, W + 0.3 + 0.9 * (1 - min(1, g))), R=roll(0.25 * bump(t, at, at + 0.5) * sin(24 * t)), s=0.82 * g)
    alarm = ease(19.8, 19.9, t)
    for i, (at, x, y, z, yaw) in enumerate(EYES):
        g = pop(t, at - 0.05, 0.3)
        if g > 0.02:
            look = lerp(yaw + 0.45 * sin(3 * t + i), -1.0 + 0.05 * x, ease(19.35, 19.6, t))
            put(m, stamp("cctv"), V(x, y, z), R=rot(look) @ tilt(0.2), s=1.35 * g)
            if alarm > 0:
                k = Kit(m, V(x, y + 0.95, z))
                k.ball(0, 0, 0, 0.13 + 0.1 * abs(sin(16 * t)), "#ff3b30", GLOW, n=13, rows=9)
    # After 19.4 he is out of the picture: he already sits on his sofa, one hero in one frame.
    r = None if t > 19.4 else play(m, t, hero, [(17.3, "hammer"), (18.15, "point_up"), (18.75, "cross_arms")], V(2.35, 0, -0.7), -0.3, [(17.3, "determined"), (18.1, "joy"), (18.8, "smug")], blinks=(18.0, 19.1, 20.1), turn=-0.4 * ease(18.75, 19.0, t))
    if t < 18.15:
        put(m, stamp("hammer"), r.b, R=roll(-0.6 + 0.8 * sin(16 * t)), s=1.4)
    # The lawyer lands with the paper that keeps two of them out.
    if t > 18.45:
        o, y = hop(t, 18.5, 18.85, (-7.2, 0, 0.2), (-0.1, 0, 0.2), 1.9)
        play(m, t, lawyer, [(18.45, "lift"), (18.95, "hips"), (19.8, "cross_arms")], o, -0.15, [(18.45, "determined"), (19.3, "angry")], blinks=(19.2, 20.2), rise=y, turn=-0.3 * ease(19.2, 19.4, t))
        u = ease(18.7, 18.95, t)
        g = pop(t, 18.62, 0.25)
        if g > 0.02:
            put(m, stamp("stopboard"), V(-2.0, 1.6 * (1 - u) - 0.12 * bump(t, 18.93, 19.15), 0.75), R=roll(0.03 * sin(30 * t) * bump(t, 18.95, 19.4)), s=(g, g, g))
        if t > 18.95:
            EFFECTS["dust"].draw(m, V(-2.0, 0, 0.95), t - 18.95, s=0.9)
    # Father and brother try with one foot.
    for i, (s, x, z) in enumerate(((tato, -3.85, 1.0), (valer, -4.85, 0.5))):
        if t > 19.0 + 0.1 * i:
            back = 19.95 + 0.05 * i
            o, y = hop(t, 19.0 + 0.1 * i, 19.3 + 0.1 * i, (x - 4.0, 0, z), (x, 0, z), 0.5) if t < back - 0.1 else hop(t, back, back + 0.45, (x, 0, z), (x - 5.0, 0, z + 0.6), 1.7)
            play(m, t, s, [(19.0, "crouch"), (back, "panic")], o, 1.2 - 2.2 * ease(back, back + 0.2, t), [(19.0, "smug"), (19.75, "shock")], blinks=(19.6,), rise=y)


# ---------- 20.4-25 s: the family chat ----------
S_ = 1.32  # the telephone of the chat is as tall as the house


def chat(m, t):
    if not 20.3 < t < 25.15:
        return
    dead = t > 24.42
    drop = ease(24.5, 24.85, t) ** 2
    R = rot(-0.12) @ tilt(-1.32 * drop + 0.07 * bump(t, 24.83, 25.05)) @ roll(0.02 * sin(40 * t) * bump(t, 23.3, 23.7))
    put(m, stamp("bigphone", title="СІМ'Я", dark=dead), PHONE, R=R, s=S_)
    at_ = lambda x, y, z=0.0: PHONE + R @ (S_ * V(x, y, 0.23 + z))
    if not dead:
        b = pop(t, 20.5, 0.3) * ease(23.4, 23.2, t)
        if b > 0.02:
            put(m, stamp("bubble", text="ДІМ ДОРОЖЧИЙ?!", colour="#ffffff", w=1.8, h=0.44, side=-1), at_(-0.05, 2.9), R=R, s=S_ * b)
        for i, (at, text) in enumerate(((23.92, "МАМА ВИЙШЛА"), (24.07, "ТАТО ВИЙШОВ"), (24.22, "БРАТ ВИЙШОВ"))):
            b = pop(t, at, 0.22)
            if b > 0.02:
                put(m, stamp("bubble", text=text, colour="#f3d9a4", w=1.7, h=0.32, side=-1), at_(0, 2.0 - 0.36 * i, 0.1), R=R, s=S_ * b)
    fly = ease(23.0, 23.32, t)
    # The brother leans out of the screen until the photograph pushes him back.
    if 20.45 < t < 23.55:
        out = pop(t, 20.5, 0.35) * ease(23.5, 23.3, t)
        if out > 0.05:
            r = play(m, t, valer, [(20.4, "crawl_out"), (22.9, "gasp")], PHONE + V(0.0, 0.35, -1.6 + 1.75 * out), -0.25, [(20.4, "rage"), (22.2, "smug"), (23.0, "shock")], blinks=(21.4, 22.6), turn=0.12 * sin(6 * t) * ease(22.2, 22.0, t), power=1.6)
            put(m, stamp("bubble", text="…", colour="#ffffff", w=1.9, h=1.0, side=-1), at_(0, 0.82, 0.55), R=R, s=S_ * min(1.0, out))  # he stands behind his own message
            if 20.6 < t < 22.2:
                EFFECTS["anger"].draw(m, r.head, t - 20.6)
    # Me on my own sofa.
    put(m, stamp("sofa", colour=TEAL, w=2.5, pillows=(GOLD, RED)), SOFA)
    k = 0.35 * bump(t, 22.95, 23.3)
    r = play(m, t, hero, [(20.3, "dine", {"b": (0.3, 2.0 + k, 0.72), "a": (-0.3, 1.75, 0.6)})], SOFA + V(0, 0, 0.12), 0.1,
             [(20.3, "neutral"), (21.0, "surprised"), (21.9, "squint"), (22.9, "smug"), (24.6, "surprised"), (24.95, "smile")], blinks=(21.2, 22.3, 23.6, 24.3),
             turn=0.55 * bump(t, 20.7, 22.3) + 0.5 * ease(23.2, 23.5, t) * ease(24.95, 24.8, t), nod=0.25 * ease(22.3, 22.5, t) * ease(23.0, 22.85, t))
    hand = r.b + V(0, 0.05, 0.08)
    if t < 23.05:
        put(m, stamp("phone"), hand, R=rot(pi + 0.4) @ tilt(0.4), s=1.15)
    if t > 22.95 and not dead:
        p = lerp(hand + up * 0.3, at_(0.0, 2.28, 0.03), fly) + V(0, 0, 1.3) * sin(pi * fly)
        put(m, stamp("photo_card"), p, R=R @ roll(6.28 * fly), s=S_ * lerp(0.15, 1.1, fly) * (1 + 0.12 * bump(t, 23.32, 23.6)))
    if t > 23.2:
        put(m, stamp("cup", colour=RED), hand + V(-0.05, -0.05, 0.05), yaw=0.4, s=1.25)
    if t > 24.85:
        for x in (-1.6, 0, 1.6):
            EFFECTS["dust"].draw(m, PHONE + V(x, 0, -1.6), t - 24.85, s=1.3)


# ---------- 25-27.9 s: the trailer goes, four thousand dollars too ----------
def sale(m, t):
    if not 24.95 < t < 28.1:
        return
    go = 0.5 * 9.0 * max(0.0, t - 26.35) ** 2
    tr = LOT + V(go, 0.05 * abs(sin(17 * t)) * (t > 26.35), 0)
    if go < 22:
        put(m, stamp("trailer"), tr, R=roll(-0.05 * bump(t, 26.3, 26.7)))
        put(m, stamp("car", colour="#5a6a8a"), tr + V(7.4, 0, 0), yaw=E_)
        sold = pop(t, 25.42, 0.28)
        if sold > 0.02:
            put(m, stamp("placard", text="ПРОДАНО", colour=RED, w=3.0), tr + V(-0.2, 2.75 + 0.8 * (1 - min(1, sold)), 0.9), R=roll(-0.1), s=1.15 * sold)
        if 26.35 < t:
            for i in range(3):
                EFFECTS["dust"].draw(m, tr + V(-3.8, 0, 1.2 - i), (2 * t + 0.3 * i) % 0.9, s=0.9)
    for i, (s, x, z, yaw) in enumerate(((mama, 15.85, 2.9, 0.35), (tato, 18.1, 2.9, -0.3))):
        turn = 0.75 * ease(26.35, 26.6, t) * (1 if i == 0 else 1.0)
        play(m, t, s, [(24.9, "wave" if i else "hips"), (26.2, "gasp"), (27.0, "cry" if i == 0 else "panic")], V(x, 0, z), yaw, [(24.9, "smile"), (25.6, "joy"), (26.25, "shock"), (27.1, "cry" if i == 0 else "scared")], blinks=(25.3 + 0.2 * i, 26.1), turn=turn * ease(27.2, 27.0, t), rise=0.25 * bump(t, 26.25, 26.55))
        if t > 26.25:  # the notes fly up out of their pockets
            for j in range(8):
                u = (t - 26.25 - 0.09 * j - 0.04 * i) / 1.1
                if 0 < u < 1:
                    a = 2.4 * j + i
                    put(m, stamp("money"), V(x + 0.9 * u * cos(a) + 0.8 * u, 1.3 + 4.6 * u, z + 0.4 + 0.5 * sin(a)), R=rot(6 * t + j) @ tilt(5 * t + j) @ roll(j), s=1.7 * min(1, 4 * u) * min(1, 5 * (1 - u)))
    sign(m, t, 26.55, "МІНУС|4000 $", RED, (16.9, 6.15, 1.6), r=0.95, end=28.0)


# ---------- 27.9-33 s: a coffee a year later ----------
def coffee(m, t):
    if not 27.75 < t < 33.2:
        return
    EFFECTS["petals"].draw(m, CAFE + V(0, 0, -0.6), t - 24.0, area=5.0, height=7.0, n=60, colours=("#d9772a", "#c9482a", "#e0a83a"))
    put(m, stamp("vase_of_leaves"), CAFE + V(0, 1.6, -0.35))
    sad = ease(29.95, 30.3, t)
    L, R_ = CAFE + V(-1.6, 0, 0.0), CAFE + V(1.6, 0, 0.0)
    a = play(m, t, tato, [(27.7, "sit", {"seat": 0.97})], L, 0.85, [(27.7, "smile"), (29.9, "sad"), (32.4, "sad"), (32.7, "smile")], blinks=(28.6, 29.8, 31.0, 32.2), turn=-0.25 + 0.3 * ease(28.9, 29.2, t), nod=0.32 * sad * ease(31.2, 30.9, t), power=1.7)
    b = play(m, t, hero, [(27.7, "sit", {"seat": 0.97})], R_, -0.85, [(27.7, "squint"), (30.1, "surprised"), (31.4, "neutral"), (32.45, "smile")], blinks=(28.3, 29.5, 30.6, 32.0), turn=0.2 - 0.3 * ease(31.3, 31.6, t) * ease(32.6, 32.4, t), nod=-0.12 * bump(t, 31.4, 32.4))
    for i, x in enumerate((-0.42, 0.42)):
        g = pop(t, 29.5 + 0.08 * i, 0.3)
        slide = 0.55 * (1 - ease(29.5, 29.75, t)) * (1 if i else -1)
        if g > 0.02:
            put(m, stamp("cup", colour=(TEAL, RED)[i]), CAFE + V(x + slide, 1.6, 0.2), yaw=0.4 - i, s=1.55 * g)
    # The first place of the brother: up for all those years, and down at last.
    if t > 30.95:
        high = 2.55 * pop(t, 31.2, 0.45) * lerp(1.0, 0.2, ease(32.15, 32.45, t)) + 0.05
        o = CAFE + V(-0.85, 0, -2.0)
        podium(m, o, high=round(high, 2))
        if high > 0.4:
            g = ease(31.05, 31.3, t)
            r = play(m, t, valer, [(30.9, "raise_right"), (32.15, "gasp")], o, 0.0, [(30.9, "smug"), (32.15, "shock"), (32.6, "sad")], blinks=(31.7,), rise=0.0 + high / 1.0, turn=0.15 * sin(4 * t)) if g > 0.3 else None
            if r is not None:
                put(m, stamp("crown"), r.head + up * (0.55 + 0.5 * bump(t, 32.15, 32.6)), s=1.0)
                put(m, stamp("trophy"), r.b, s=0.9) if t < 32.2 else None
        if 32.42 < t:
            EFFECTS["dust"].draw(m, o + V(0, 0, 0.8), t - 32.42, s=1.0)


# ---------- 33-43.6 s: dinner two years later ----------
PLACES = dict(tato=-2.88, mama=-1.73, hero=-0.58, boy=0.57, valer=1.72, wifey=2.87)


def evening(m, t):
    e = ease(32.75, 33.35, t)
    if e <= 0:
        return
    m.uniforms["storm"] = 0.42 * e
    m.uniforms["dawn"] = 0.34 * e
    m.uniforms["burst"] = (1.5, 3.2, 2.4)
    m.uniforms["flash"] = 0.2 * e


DOG = -1.05


def dinner(m, t):
    if t < 32.95:
        return
    put(m, stamp("garland"))
    put(m, stamp("bigpen"), V(5.6, 0.0, 2.6), R=tilt(-E_), s=0.95)
    put(m, stamp("feast"), FEAST)
    at = {n: FEAST + V(x, 0, -1.35) for n, x in PLACES.items()}
    stare = ease(38.55, 38.95, t)  # "казав": every head turns to the brother
    calm = ease(40.5, 40.75, t)
    ask = ease(35.45, 35.65, t)
    far = {n: 0.62 * np.sign(PLACES["valer"] - x) for n, x in PLACES.items()}
    eat = lambda i, a: 0.16 * abs(sin(3.4 * t + i)) * ease(a, a - 0.3, t)
    for i, (s, n) in enumerate(((tato, "tato"), (mama, "mama"), (wifey, "wifey"))):
        x = at[n]
        put(m, stamp("chair", colour=WOOD, seat=RED), x)
        talk = 0.35 * sin(1.7 * t + 2 * i) * ease(35.6, 35.3, t)
        look = 0.45 * (1 if n != "wifey" else -1) * ask * (1 - stare)
        r = play(m, t, s, [(32.9, "dine", {"b": (0.38, 1.78 + 0.45 * abs(sin(3.4 * t + i)) * ease(35.4, 35.1, t), 0.72)})], x, 0.0, [(32.9, "joy"), (35.5, "surprised"), (37.0, "scared" if n == "tato" else "squint"), (38.6, "shock" if n == "mama" else "angry" if n == "wifey" else "scared"), (42.9, "squint")],
             blinks=(33.6 + 0.3 * i, 35.2, 36.6 + 0.2 * i, 38.2, 39.7 + 0.2 * i, 41.5 + 0.3 * i), turn=talk + look + far[n] * stare, nod=eat(i, 35.4))
        utensil(m, r.b + V(0, 0.1, 0.05), -0.2, False)
    x = at["hero"]
    put(m, stamp("chair", colour=WOOD, seat=RED), x)
    bite = bump(t, 42.9, 43.4)
    lift = 0.2 * ease(40.85, 41.3, t) + 0.04 * sin(6 * t) * bump(t, 41.2, 42.9)
    r = play(m, t, hero, [(32.9, "dine", {"b": (lerp(0.6, 0.12, bite), 1.72 + lift + 0.2 * bite, 0.8)})], x, 0.0, [(32.9, "smile"), (35.6, "neutral"), (37.1, "squint"), (39.2, "surprised"), (40.45, "neutral"), (42.2, "smile"), (43.0, "smug")], blinks=(34.0, 35.9, 37.8, 39.9, 40.55, 41.6, 43.15),
             turn=0.45 * ask * (1 - calm) + 0.12 * stare * (1 - calm) + 0.18 * ease(42.9, 43.1, t), nod=eat(4, 35.4) + 0.06 * sin(7 * t) * bump(t, 40.7, 42.9), power=1.5)
    utensil(m, r.b + V(0, 0.1, 0.05), lerp(-0.03, 0.1, bite), 40.3 < t < 43.2)
    # The boy asks and points at the house with his fork.
    x = at["boy"]
    put(m, stamp("chair", colour=WOOD, seat=TEAL), x)
    lift = ease(35.45, 35.75, t) * ease(37.1, 36.9, t) + 0.6 * ease(37.8, 38.0, t) * ease(40.2, 40.0, t)
    b = play(m, t, boy, [(32.9, "dine", {"seat": 1.35, "a": (-0.45 - 0.2 * lift, 1.6 + 0.85 * lift, 0.72), "b": (0.35, 1.6, 0.72)})], x, 0.0, [(32.9, "joy"), (35.4, "surprised"), (36.9, "smile"), (37.7, "surprised"), (39.6, "smile"), (40.3, "neutral")], blinks=(33.8, 35.45, 36.95, 38.4, 40.2, 41.9),
             turn=-0.35 * bump(t, 35.5, 36.4) + 0.5 * ease(36.95, 37.15, t) * ease(38.1, 37.9, t) + 0.45 * stare, nod=eat(2, 34.6) - 0.1 * bump(t, 35.7, 36.8), power=1.6)
    utensil(m, b.a + V(0, 0.1, 0.05), 0.15 + 0.25 * lift, 34.0 < t < 40.2)
    # The brother chokes, waves, and slides under the table.
    x = at["valer"]
    sink = ease(39.9, 40.5, t) * 0.55 + 0.75 * ease(42.35, 42.9, t)
    put(m, stamp("chair", colour=WOOD, seat=GOLD), x)
    no = bump(t, 36.98, 37.75)
    w_ = 0.16 * sin(26 * t)
    v = play(m, t, valer, [(32.9, "dine", {"a": (-0.4 - 0.3 * no + w_ * no, 1.75 + 0.75 * no, 0.72), "b": (0.4 + 0.3 * no + w_ * no, 1.75 + 0.75 * no, 0.72)})], x, 0.0, [(32.9, "joy"), (35.7, "surprised"), (36.3, "shock"), (37.0, "scared"), (37.75, "smile"), (38.55, "shock"), (40.0, "scared")],
             blinks=(34.3, 35.5, 36.2, 37.8, 40.7, 41.4), turn=-0.3 * ask * (1 - no) * (1 - stare) + 0.55 * sin(19 * (t - 37.0)) * no + 0.3 * sin(7 * t) * bump(t, 39.0, 40.2), nod=eat(3, 35.6), rise=-sink, power=1.7)
    if 36.2 < t < 37.3:  # a dumpling leaves him
        u = (t - 36.85) / 0.45
        if 0 < u < 1:
            Kit(m, v.head + V(-0.1 - 0.7 * u, -0.1 + 0.9 * u - 1.6 * u * u, 0.6 + 1.5 * u)).ball(0, 0, 0, (0.15, 0.1, 0.09), "#fff3dc", CLOTH, n=15, rows=9)
    if 36.9 < t:
        EFFECTS["sweat"].draw(m, v.head + up * 0.15, (t - 36.9) % 1.2 + 0.05)
    denial(m, t, v)
    # The dog begs in front of the table.
    beg = abs(sin(5 * t)) * (0.12 + 0.2 * bump(t, 40.9, 42.9))
    props.dog(m, V(1.5, 0.2 * beg, 2.15), DOG, t=t, sit=True, s=0.86)
    g = pop(t, 42.95, 0.35)
    if g > 0.02:  # he gives up from under the table
        put(m, stamp("white_flag"), FEAST + V(PLACES["valer"], 0.55 + 0.75 * g, -0.95), R=roll(0.28 * sin(11 * t)), s=1.0)


def utensil(m, p, lean, loaded):
    """A fork held at `p`, a dumpling on it when it is loaded."""
    k = Kit(m, p, R=roll(lean))
    k.path([(0, -0.3, 0), (0, 0.1, 0), (0, 0.3, 0.02)], [0.025, 0.018, 0.022], STEEL, SHINY, n=9)
    for x in (-0.06, -0.02, 0.02, 0.06):
        k.path([(0, 0.3, 0.02), (x, 0.38, 0.03), (x, 0.56, 0.02)], 0.011, STEEL, SHINY, n=6)
    if loaded:
        k.ball(0, 0.55, 0.05, (0.17, 0.1, 0.09), "#fff3dc", CLOTH, n=17, rows=11)
        for i in range(7):
            a = -1.2 + 0.4 * i
            k.ball(0.15 * sin(a), 0.6 + 0.06 * cos(a), 0.06, 0.025, "#f0dfb8", CLOTH, n=7, rows=5)


def denial(m, t, v):
    """Two badges fly from the brother: no, no."""
    if 37.0 < t < 38.3:
        for i, (at, dx) in enumerate(((37.03, -0.75), (37.33, 0.85))):
            g = pop(t, at, 0.25) * ease(38.2, 37.95, t)
            if g > 0.02:
                put(m, stamp("badge", text="НІ", colour=RED, r=0.42), v.head + V(dx, 1.0, 0.2), R=roll(0.2 * sin(12 * t)), s=g)


def animate(m, t):
    evening(m, t)
    front(m, t)
    hook(m, t)
    court(m, t)
    proof(m, t)
    excuse(m, t)
    wife(m, t)
    lawn(m, t)
    fortress(m, t)
    chat(m, t)
    sale(m, t)
    coffee(m, t)
    dinner(m, t)


take = Shot(
    "street",
    0,
    [
        (-1.0, (7.0, 2.9, 11.2), (7.5, 2.4, -1.0), 49),
        (0.0, (7.4, 2.9, 11.0), (7.9, 2.4, -1.0), 49),  # the pen on the gate
        (1.2, (8.2, 2.9, 10.8), (8.6, 2.4, -1.0), 49),
        (1.85, (8.4, 2.8, 10.6), (8.7, 2.4, -1.0), 49),
        (2.5, (5.4, 2.6, 8.6), (5.3, 2.3, 1.0), 48),  # "Він погодився"
        (4.8, (5.35, 2.5, 7.4), (5.25, 2.35, 1.0), 48),
        (5.5, (4.2, 2.8, 10.0), (4.1, 2.7, 0.2), 48),  # "переписку"
        (6.2, (4.0, 3.0, 8.8), (3.9, 2.9, 0.0), 48),
        (6.95, (3.85, 3.0, 6.4), (3.82, 2.75, -0.7), 47),  # "Ні"
        (7.55, (3.5, 2.7, 8.4), (3.55, 2.35, 1.3), 48),  # tato
        (9.5, (3.4, 2.6, 7.6), (3.45, 2.2, 1.3), 48),
        (10.0, (2.5, 2.6, 6.6), (2.55, 2.5, 1.0), 47),  # "Усе ясно"
        (10.55, (2.3, 2.6, 6.8), (2.3, 2.45, 0.9), 47),
        (11.1, (0.6, 2.7, 10.6), (0.45, 2.1, 0.0), 48),  # "речі"
        (11.6, (0.1, 2.7, 10.8), (0.0, 2.0, 0.2), 48),
        (12.3, (-0.75, 2.5, 7.6), (-0.8, 2.15, 0.5), 48),  # "в сльозах"
        (12.95, (-0.85, 2.5, 7.4), (-0.95, 2.15, 0.5), 48),
        (13.5, (-2.15, 2.6, 8.4), (-2.3, 2.2, 0.6), 48),  # "набрехали"
        (14.2, (-2.3, 2.6, 8.2), (-2.4, 2.2, 0.6), 48),
        (14.8, (-15.2, 2.8, 13.4), (-15.4, 2.35, 2.0), 49),  # "трейлер"
        (15.8, (-15.2, 2.7, 11.6), (-15.4, 2.3, 2.4), 48),
        (16.25, (-14.9, 2.7, 11.6), (-15.1, 2.35, 2.4), 48),  # "Живіть"
        (16.75, (-14.3, 3.2, 14.6), (-14.35, 2.9, 1.0), 49),  # "у ньому"
        (17.25, (-14.0, 3.2, 14.4), (-14.1, 2.9, 1.0), 49),
        (17.7, (0.35, 2.7, 8.6), (0.3, 2.3, -2.0), 48),  # "замки"
        (18.0, (0.3, 2.7, 8.4), (0.25, 2.5, -2.0), 48),
        (18.45, (0.1, 2.9, 9.8), (0.0, 3.2, -2.0), 48),  # "Камери"
        (19.0, (-1.4, 2.8, 12.2), (-1.55, 2.55, -0.2), 49),  # "Адвокат"
        (20.1, (-1.95, 2.8, 12.6), (-2.15, 2.55, -0.2), 49),  # "ногою"
        (20.65, (8.0, 3.3, 13.6), (8.1, 2.9, -0.4), 49),  # "Дім тобі"
        (22.1, (8.2, 3.3, 12.0), (8.3, 2.95, -0.4), 48),
        (22.75, (7.1, 2.9, 9.8), (7.1, 2.5, 0.3), 48),  # "мовчки скинув"
        (23.4, (8.4, 3.2, 11.0), (8.5, 2.95, -0.6), 48),  # "договору"
        (24.3, (8.4, 3.2, 10.9), (8.5, 2.9, -0.6), 48),
        (24.8, (8.2, 3.2, 12.4), (8.3, 2.6, -0.6), 48),
        (25.35, (16.6, 2.9, 14.4), (16.8, 2.5, 0.8), 50),  # "Трейлер"
        (26.2, (16.8, 2.9, 14.0), (17.0, 2.6, 0.8), 50),
        (27.5, (17.1, 2.9, 13.2), (17.2, 2.8, 1.0), 50),  # "чотири тисячі"
        (28.2, (26.6, 3.2, 13.4), (26.9, 2.7, 0.2), 49),  # "Через рік"
        (29.7, (26.9, 2.8, 10.4), (27.0, 2.3, 0.4), 48),  # "каву"
        (30.4, (25.9, 2.6, 7.4), (25.75, 2.3, 0.5), 47),  # "Вибач"
        (30.95, (26.0, 2.6, 7.6), (25.85, 2.35, 0.4), 47),
        (31.55, (26.8, 3.4, 11.6), (26.75, 3.2, -0.6), 48),  # "ставили його вище"
        (32.85, (26.8, 3.2, 10.8), (26.8, 2.6, -0.6), 48),
        (33.5, (1.7, 3.6, 15.6), (1.55, 2.7, 0.4), 50),  # "два роки"
        (34.4, (1.6, 3.3, 13.8), (1.5, 2.5, 0.3), 50),  # "Вечеря"
        (35.0, (1.9, 2.9, 9.6), (1.85, 2.5, 0.0), 48),  # "Племінник"
        (35.75, (2.0, 2.7, 6.2), (2.0, 2.55, -0.4), 46),  # "той дім"
        (36.75, (2.1, 2.7, 6.0), (2.15, 2.55, -0.4), 46),
        (37.2, (3.05, 2.7, 6.2), (3.15, 2.65, -0.4), 46),  # "Ні-ні"
        (37.6, (3.0, 2.7, 6.2), (3.05, 2.65, -0.4), 46),
        (38.1, (2.3, 2.7, 6.4), (2.3, 2.55, -0.4), 46),  # "Але ж тато"
        (38.7, (2.0, 2.9, 10.6), (2.0, 2.5, -0.2), 48),  # "казав"
        (39.9, (1.75, 3.0, 12.2), (1.7, 2.5, 0.0), 49),  # "наш"
        (40.4, (1.6, 2.9, 11.0), (1.55, 2.5, 0.0), 48),
        (40.95, (0.95, 2.7, 6.0), (0.98, 2.55, -0.4), 46),  # "Тато тоді"
        (42.3, (1.3, 2.7, 6.2), (1.35, 2.55, -0.4), 46),
        (43.0, (1.9, 2.8, 8.0), (2.0, 2.5, -0.3), 47),  # "казав"
        (43.6, (1.95, 2.8, 8.2), (2.08, 2.5, -0.3), 47),
        (44.6, (1.95, 2.8, 8.4), (2.08, 2.5, -0.3), 47),
    ],
    light="day",
    shadow=((6, 0, 0), 36),
    sd=0.2,
)

scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=())
