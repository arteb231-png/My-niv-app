"""«Трейлер 2: Замки»: he comes home on Saturday, and the family has moved in and changed the locks.

One take of 43.9 s along the front of the same house. From left to right: the lawn with the bushes, the window, the door,
the garage, the vehicles of the family. The cast, the tools and several props come from part one (stories/treiler/scene.py).
Every time below is taken from words.json; the comment after a time names the word it belongs to.
"""

import importlib.util
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props
from engine.animation import mood
from engine.camera import Shot
from engine.characters.presets import role
from engine.core import V, ease, lerp, roll, rot, tilt, up
from engine.effects import EFFECTS
from engine.kit import CLOTH, GLASS, GLOW, SHINY, Kit, shade
from engine.lips import Lips
from engine.moves import move
from engine.places_big import _put, _roof, _terrain, _tree
from engine.scene import Scene

_spec = importlib.util.spec_from_file_location("treiler_one", Path(__file__).resolve().parents[1] / "treiler" / "scene.py")
one = sys.modules.get("treiler_one") or importlib.util.module_from_spec(_spec)
if "treiler_one" not in sys.modules:
    sys.modules["treiler_one"] = one
    _spec.loader.exec_module(one)
one.lips = Lips(__file__)  # the lips follow the words of this part
from treiler_one import Actor, bump, fall, hop, play, pop, put, sign, stamp  # noqa: E402

LENGTH = 43.9
RED, GOLD, CREAM, INK, TEAL, BLUE, GREEN, WOOD, IRON = one.RED, one.GOLD, one.CREAM, one.INK, one.TEAL, one.BLUE, one.GREEN, one.WOOD, one.IRON
PINK, STEEL, PAPERY = one.PINK, one.STEEL, one.PAPERY
E_ = pi / 2

# ---------- cast ----------
hero, mama, tato, valer = one.hero, one.mama, one.tato, one.valer
boy, girl, lad, sis = one.KIDS
hero_kid = hero.remix("me_kid", body={"torso": 0.24, "torsoW": 0.85, "thigh": 0.19, "shin": 0.18})
cop = role("policeman").remix("cop")
CAST = (hero, hero_kid, mama, tato, valer, boy, girl, lad, sis, cop)


# ---------- moves that hold the things of this story ----------
@move("hands", "determined")
def tug(t):
    """Both hands in front on one thing, the whole body leans back in jerks."""
    j = abs(sin(9 * t))
    return dict(a=(-0.16, 1.75, 0.85 - 0.1 * j), b=(0.16, 1.75, 0.85 - 0.1 * j), lean=-0.2 - 0.12 * j, nod=0.12, bob=0.03 * j)


@move("hands", "happy")
def present(t):
    k = ease(0, 0.25, t)
    return dict(a=(-0.44 + 0.1 * k, 1.05 + 0.62 * k, 0.13 + 0.7 * k), b=(0.44 - 0.1 * k, 1.05 + 0.62 * k, 0.13 + 0.7 * k), nod=0.04 * sin(4 * t))


@move("hands", "neutral")
def ride(t):
    return dict(a=(-0.3, 1.55, 0.75), b=(0.3, 1.55, 0.75), lean=0.16, bob=0.03 * abs(sin(11 * t)))


@move("hands", "neutral")
def show_paper(t):
    """One sheet held high in front with both hands."""
    k = ease(0, 0.22, t)
    return dict(a=(-0.44 - 0.12 * k, 1.05 + 0.95 * k, 0.13 + 0.62 * k), b=(0.44 + 0.12 * k, 1.05 + 0.95 * k, 0.13 + 0.62 * k), nod=0.04 * sin(5 * t))


@move("hands", "scared")
def hide_pen(t):
    """One hand behind the back, the other open: it was not me."""
    k = ease(0, 0.25, t)
    return dict(a=(-0.44 - 0.5 * k, 1.05 + 0.85 * k + 0.05 * sin(9 * t), 0.13 + 0.45 * k), b=(0.44 + 0.42 * k, 1.05 + 0.75 * k + 0.05 * sin(9 * t + 1), 0.13 + 0.35 * k), bank=0.03 * sin(7 * t), nod=-0.05 * k)


@move("hands", "neutral")
def look_glass(t):
    k = ease(0, 0.25, t)
    return dict(b=(0.44 - 0.4 * k, 1.05 + 0.95 * k, 0.13 + 0.85 * k), a=(-0.44, 1.2, 0.2), lean=0.1 * k, nod=0.03 * sin(2 * t))


# ---------- new props ----------
def truck(m, place, yaw=0.0, colour="#e07a2c", text="ПЕРЕЇЗД"):
    """A removal truck, 6.6 long along X, the cab on the +X side."""
    k = Kit(m, place, yaw)
    k.box(0, 0.75, 0, 6.2, 0.18, 1.7, IRON)
    k.soft(-0.95, 2.5, 0, 4.5, 3.2, 2.7, CREAM, SHINY, e=0.12, n=45, rows=23)
    for x in np.linspace(-3.05, 1.15, 13):  # ribs of the box
        for s in (-1, 1):
            k.box(x, 2.5, 1.36 * s, 0.05, 2.9, 0.05, shade(CREAM, -0.12))
    for y in (1.0, 4.02):
        k.box(-0.95, y, 0, 4.56, 0.14, 2.78, colour)
    k.box(-0.95, 2.55, 1.4, 3.5, 1.0, 0.05, colour)
    k.label(-0.95, 2.55, 1.435, 3.3, 0.8, text, colour)
    for i in range(3):  # a painted house under the word
        k.box(-2.2 + 1.25 * i, 1.55, 1.4, 0.5, 0.42, 0.05, (RED, TEAL, GOLD)[i])
        k.box(-2.2 + 1.25 * i, 1.82, 1.4, 0.44, 0.44, 0.04, shade(RED, -0.1), R=roll(pi / 4))
    k.soft(2.3, 1.75, 0, 1.9, 2.0, 2.5, colour, SHINY, e=0.3, n=37, rows=19)  # the cab
    k.soft(2.15, 2.75, 0, 1.45, 1.1, 2.3, colour, SHINY, e=0.3, n=37, rows=19)
    k.soft(2.25, 2.72, 0, 1.1, 0.78, 2.36, "#31486b", GLASS, e=0.2)
    k.soft(2.72, 2.72, 0, 0.42, 0.75, 1.95, "#31486b", GLASS, e=0.2)
    k.box(2.0, 1.75, 1.27, 0.3, 0.07, 0.06, STEEL, SHINY)
    k.box(3.2, 0.95, 0, 0.18, 0.32, 2.5, STEEL, SHINY)
    for i in range(5):
        k.box(3.25, 1.35 + 0.1 * i, 0, 0.05, 0.05, 1.3, INK)
    for s in (-1, 1):
        k.ball(3.2, 1.45, 0.95 * s, (0.08, 0.17, 0.17), "#ffe6a0", GLOW, n=17, rows=11)
        k.path([(2.8, 2.3, 1.2 * s), (3.0, 2.35, 1.5 * s)], 0.03, INK, n=7)
        k.soft(3.0, 2.45, 1.55 * s, 0.08, 0.4, 0.22, INK, SHINY)
        for x in (-2.3, 2.2):
            q = k.sub(x, 0.52, 1.08 * s, 0 if s > 0 else pi)
            q.can(0, 0, -0.14, 0.52, 0.34, "#26201e", R=tilt(pi / 2), n=33)
            q.can(0, 0, 0.18, 0.3, 0.05, STEEL, SHINY, R=tilt(pi / 2), n=25)
            for a in range(6):
                q.ball(0.18 * cos(a * pi / 3), 0.18 * sin(a * pi / 3), 0.24, 0.035, INK, n=7, rows=5)
    k.solid(0, 0, 6.6, 2.7, 4.1, name="truck")


def padlock(m, place, yaw=0.0, colour=GOLD):
    """A new heavy padlock with a price tag, about 1 high."""
    k = Kit(m, place, yaw)
    k.path([(-0.24, 0.3, 0), (-0.24, 0.62, 0), (0, 0.82, 0), (0.24, 0.62, 0), (0.24, 0.3, 0)], 0.075, STEEL, SHINY, n=15, bend=True)
    k.soft(0, 0, 0, 0.86, 0.78, 0.34, colour, SHINY, e=0.28, n=33, rows=17)
    for y in (-0.24, 0.24):
        k.soft(0, y, 0, 0.9, 0.07, 0.37, shade(colour, -0.2), SHINY, e=0.28)
    for x in (-0.33, 0.33):
        for y in (-0.3, 0.3):
            k.ball(x, y, 0.17, 0.035, STEEL, SHINY, n=9, rows=7)
    k.can(0, 0.04, 0.16, 0.15, 0.04, shade(colour, -0.35), SHINY, R=tilt(pi / 2))
    k.can(0, 0.06, 0.19, 0.055, 0.02, INK, R=tilt(pi / 2), n=17)
    k.box(0, -0.05, 0.2, 0.05, 0.16, 0.02, INK)
    k.path([(0.3, 0.42, 0.05), (0.45, 0.35, 0.16), (0.52, 0.2, 0.2)], 0.012, RED, n=5, bend=True)
    k.box(0.56, 0.02, 0.21, 0.42, 0.26, 0.02, RED, R=roll(-0.15))
    k.label(0.56, 0.02, 0.225, 0.36, 0.2, "НОВИЙ", RED)


def kidney(m, place, yaw=0.0):
    """A cheerful kidney with a bow and a tag, on a silver tray."""
    k = Kit(m, place, yaw)
    k.can(0, 0, 0, 0.62, 0.05, STEEL, SHINY, n=41)
    k.turn(0, 0.04, 0, [0.56, 0.66, 0.66, 0.56], [0, 0.02, 0.06, 0.03], shade(STEEL, 0.3), SHINY, n=41)
    a = np.linspace(-1.9, 1.9, 25)
    c = [(-0.02 + 0.2 * cos(x) - 0.08, 0.5 + 0.25 * sin(x), 0) for x in a]
    k.path(c, 0.23 * np.cos(np.linspace(-1, 1, 25)) ** 0.35, "#b8434a", SHINY, n=25)
    k.path([(-0.1, 0.5, 0.0), (-0.3, 0.48, 0.02), (-0.42, 0.3, 0.05), (-0.46, 0.12, 0.05)], [0.07, 0.06, 0.05, 0.05], "#e9b04a", SHINY, n=13, bend=False)
    for y, col in ((0.58, RED), (0.42, "#4a7fc4")):
        k.path([(-0.1, y, 0.03), (-0.3, y + 0.03, 0.07), (-0.44, y + 0.08, 0.05)], 0.035, col, SHINY, n=9)
    for s in (-1, 1):  # the face
        k.ball(0.12 + 0.1 * s, 0.6, 0.2, (0.055, 0.07, 0.03), "#ffffff", SHINY, n=13, rows=9)
        k.ball(0.12 + 0.1 * s, 0.59, 0.228, (0.026, 0.035, 0.015), INK, n=9, rows=7)
        k.ball(0.12 + 0.17 * s, 0.49, 0.2, (0.04, 0.025, 0.015), PINK, n=9, rows=7)
    k.path([(0.05, 0.48, 0.225), (0.12, 0.445, 0.232), (0.19, 0.48, 0.225)], 0.014, INK, n=7, bend=True)
    for s in (-1, 1):  # the bow on its head
        k.soft(0.05 + 0.15 * s, 0.88, 0, 0.26, 0.18, 0.12, GOLD, CLOTH, R=roll(0.35 * s), e=0.6)
    k.ball(0.05, 0.87, 0.03, 0.065, shade(GOLD, -0.1), CLOTH, n=11, rows=9)
    k.box(0.0, 0.02, 0.74, 0.62, 0.24, 0.03, CREAM)
    k.label(0.0, 0.02, 0.76, 0.54, 0.19, "БРАТУ", CREAM)


def squiggle(k, x, y, z, w=0.6, colour=BLUE, r=0.012, seed=0, n=41):
    """One signature: loops that get smaller, and a line under them."""
    u = np.linspace(0, 1, n)
    h = 0.17 * w
    px = x + w * (u - 0.5) + 0.09 * w * np.sin(26 * u + seed)
    py = y + h * np.cos(26 * u + seed) * (1 - 0.75 * u) + 0.3 * h * sin(seed)
    k.path(np.stack((px, py, np.full(n, z)), 1), r, colour, n=5)
    k.path([(x - 0.4 * w, y - 1.25 * h, z), (x + 0.5 * w, y - 1.0 * h, z)], r, colour, n=5)


def lease(m, place, yaw=0.0):
    """The printed agreement of the brother: 500 dollars a month and a signature in wet ink. It hangs down from y = 0."""
    k = Kit(m, place, yaw)
    w, L = 1.5, 2.0
    z = lambda b: 0.035 * sin(4 * b)
    k.sheet([[(w * a, -L * b, z(b)) for a in np.linspace(-0.5, 0.5, 9)] for b in np.linspace(0, 1, 17)], "#ffffff")
    k.sheet([[(w * a, -L * b, z(b) - 0.012) for a in np.linspace(0.5, -0.5, 9)] for b in np.linspace(0, 1, 17)], "#e9e4da")
    k.box(0, -0.2, 0.03, 1.34, 0.26, 0.012, RED)
    k.label(0, -0.2, 0.04, 1.26, 0.2, "ДОГОВІР ОРЕНДИ", RED)
    k.label(0, -0.58, 0.04, 1.1, 0.34, "500 $", "#ffffff")
    k.label(0, -0.84, 0.045, 0.8, 0.15, "НА МІСЯЦЬ", "#ffffff")
    for i in range(5):
        k.box(-0.08 * (i % 2), -1.03 - 0.08 * i, z(0.5 + 0.04 * i) + 0.012, 1.2 - 0.16 * (i % 2), 0.022, 0.008, "#a9adba")
    k.label(-0.42, -1.62, 0.005, 0.5, 0.15, "ПІДПИС:", "#ffffff")
    squiggle(k, 0.28, -1.58, 0.012, 0.74, r=0.018)
    for i in range(3):  # a coffee stain and a stamp of a potato
        q = np.linspace(0, 2 * pi, 33)
        k.path(np.stack((0.52 + (0.13 + 0.012 * i) * np.cos(q), -1.1 + (0.13 + 0.012 * i) * np.sin(q), np.full(33, 0.025)), 1), 0.006, "#b9804a", n=5)
    k.ball(-0.45, -1.83, 0.0, (0.12, 0.1, 0.012), "#6f8fd0", n=17, rows=7)
    for i, x in enumerate((-0.6, 0.6)):  # tape on the corners
        k.box(x, -0.04, 0.03, 0.3, 0.12, 0.01, "#f0d9a0", R=roll(0.5 - i))


def practice(m, place, yaw=0.0, opened=1.0):
    """A long sheet between two rods where somebody has learned a signature. It hangs down from y = 0."""
    k = Kit(m, place, yaw)
    w, L = 3.1, 2.75 * max(0.05, opened)
    k.sheet([[(w * a, -L * b, 0.04 * sin(5 * b + 3 * a)) for a in np.linspace(-0.5, 0.5, 13)] for b in np.linspace(0, 1, 17)], "#ffffff")
    k.sheet([[(w * a, -L * b, 0.04 * sin(5 * b + 3 * a) - 0.015) for a in np.linspace(0.5, -0.5, 13)] for b in np.linspace(0, 1, 17)], "#e9e4da")
    for y in (0, -L):
        k.rod((-w / 2 - 0.15, y, 0), (w / 2 + 0.15, y, 0), 0.05, WOOD)
        for s in (-1, 1):
            k.ball((w / 2 + 0.17) * s, y, 0, 0.09, GOLD, SHINY, n=13, rows=9)
    if L > 0.5:
        k.box(0, -0.28, 0.06, 2.7, 0.36, 0.015, GOLD)
        k.label(0, -0.28, 0.075, 2.6, 0.3, "ВЧУСЯ ПІДПИСУВАТИ", GOLD)
    for i in range(10):
        x, y = -0.72 + 1.44 * (i % 2), -0.78 - 0.4 * (i // 2)
        if L > -y + 0.15:
            squiggle(k, x, y, 0.07, 0.62 + 0.11 * (i // 2), r=0.016 + 0.002 * (i // 2), seed=2.2 * (9 - i) / 9)
            if i < 9:  # a red cross on the bad ones, a tick on the last
                for s in (-1, 1):
                    k.rod((x + 0.44 - 0.07, y - 0.07 * s, 0.08), (x + 0.44 + 0.07, y + 0.07 * s, 0.08), 0.015, RED, n=6)
            else:
                k.path([(x + 0.4, y, 0.08), (x + 0.5, y - 0.1, 0.08), (x + 0.68, y + 0.16, 0.08)], 0.028, GREEN, n=7)


def big_eye(m, place, yaw=0.0, look=0.0):
    """The eye behind a magnifying glass."""
    k = Kit(m, place, yaw)
    k.turn(0, 0, 0, [0.5, 0.56, 0.62, 0.62, 0.56, 0.5], [-0.05, -0.07, -0.03, 0.05, 0.08, 0.05], INK, SHINY, R=tilt(pi / 2), n=49)
    k.turn(0, 0, 0, [0.51, 0.57, 0.57, 0.51], [0.05, 0.09, 0.11, 0.08], GOLD, SHINY, R=tilt(pi / 2), n=49)
    k.can(0, 0, -0.03, 0.52, 0.04, "#cfe6f2", SHINY, R=tilt(pi / 2), n=41)
    k.ball(0, 0, 0.02, (0.46, 0.4, 0.07), "#ffffff", SHINY, n=41, rows=17)
    k.ball(0.1 * look, -0.02, 0.07, (0.22, 0.22, 0.04), "#6a8f5a", SHINY, n=33, rows=11)
    k.ball(0.1 * look, -0.02, 0.095, (0.13, 0.13, 0.03), INK, SHINY, n=25, rows=9)
    k.ball(0.1 * look + 0.07, 0.07, 0.12, 0.045, "#ffffff", GLOW, n=11, rows=7)
    for i in range(7):
        a = 0.6 + 0.32 * i
        k.path([(0.45 * cos(a), 0.38 * sin(a), 0.07), (0.54 * cos(a), 0.5 * sin(a), 0.1)], 0.016, INK, n=5)
    k.rod((0, -0.6, 0), (0.06, -1.25, 0), 0.075, WOOD)
    k.rod((-0.01, -0.58, 0), (0.0, -0.7, 0), 0.1, GOLD, SHINY)
    k.ball(0.06, -1.27, 0, 0.09, GOLD, SHINY, n=13, rows=9)


def door_leaf(m, place, yaw=0.0):
    """The front door of the house; the hinge is at x = 0 and the leaf goes to +X."""
    k = Kit(m, place, yaw)
    k.box(1.27, 1.93, 0, 2.5, 3.82, 0.14, "#8c3b2e")
    for y, h in ((0.72, 0.95), (1.95, 1.05), (3.1, 0.85)):
        for x in (0.7, 1.84):
            for z in (-1, 1):
                k.box(x, y, 0.075 * z, 0.86, h, 0.05, "#a64a38")
                k.box(x, y, 0.105 * z, 0.62, h - 0.24, 0.04, "#8c3b2e")
    k.can(2.28, 1.85, 0.07, 0.1, 0.03, GOLD, SHINY, R=tilt(pi / 2), n=21)
    k.ball(2.28, 1.85, 0.2, 0.09, GOLD, SHINY, n=17, rows=11)
    k.box(1.27, 2.62, 0.13, 0.5, 0.13, 0.03, GOLD, SHINY)
    k.can(1.27, 3.1, 0.1, 0.05, 0.04, GOLD, SHINY, R=tilt(pi / 2), n=13)
    for y in (0.5, 1.95, 3.4):
        k.rod((0.03, y - 0.15, 0.08), (0.03, y + 0.15, 0.08), 0.045, IRON)


one.__dict__.update(truck=truck, padlock=padlock, kidney=kidney, lease=lease, practice=practice, big_eye=big_eye, door_leaf=door_leaf)

# ---------- the plan of the set ----------
W = -3.0  # the front wall of the house
DOOR = V(0, 0, W + 0.1)
WIN = V(-3.05, 2.65, W)
GARAGE = V(8.2, 0, -5.4)
TRUCK, VAN, CAR = V(15.2, 0, -1.4), V(22.6, 0, -1.4), V(28.6, 0, -1.0)
BUSH = V(-12.2, 0, -2.4)
LAWN = V(-8.7, 0, 1.0)


# ---------- the place ----------
def wall(k, x0, x1, y0, y1, colour="#f3e3c2", solid=True):
    """A piece of the front wall of clapboards."""
    x, w = (x0 + x1) / 2, x1 - x0
    k.box(x, (y0 + y1) / 2, W - 0.15, w, y1 - y0, 0.3, colour)
    for i in range(int(y0 / 0.42), int(y1 / 0.42) + 1):
        y = 0.42 * i + 0.21
        if y0 < y - 0.2 and y + 0.2 < y1:
            k.box(x, y, W + 0.02, w, 0.37, 0.06, shade(colour, 0.12 * (i % 2)), R=tilt(-0.06))
    if solid:
        k.solid(x, W - 0.15, w, 0.3, y1, name="wall")


def world(m):
    k = Kit(m, V(0, 0, 0))
    H = 5.6
    _terrain(k.sub(4, -0.12, 0), "grass", "summer", size=(150, 110), flat=(60, 34), step=2.2)
    places.ground(m, "paving", 52.0, 6.2, V(7.0, -0.015, 0.6))
    # The front of the house, with a real door way and an open window.
    for x0, x1, y0, y1 in ((-6.0, -4.0, 0, H), (-2.1, -1.35, 0, H), (1.35, 5.4, 0, H), (10.9, 11.6, 0, H)):
        wall(k, x0, x1, y0, y1)
    for x0, x1, y0, y1 in ((-4.0, -2.1, 0, 1.6), (-4.0, -2.1, 3.75, H), (-1.35, 1.35, 3.9, H), (5.4, 10.9, 4.3, H)):
        wall(k, x0, x1, y0, y1, solid=False)
    for x in (-6.0, 5.4, 11.6):
        k.box(x, H / 2, W + 0.03, 0.34, H, 0.42, CREAM)
    k.box(2.8, H - 0.12, W + 0.08, 17.8, 0.26, 0.3, CREAM)
    k.box(-0.3, 0.2, W + 0.08, 11.2, 0.4, 0.16, "#b9a58a")
    # The room behind the door and the window.
    places.ground(m, "boards", 11.2, 4.2, V(-0.3, 0.0, W - 2.3))
    k.box(-0.3, H / 2, W - 4.4, 11.2, H, 0.2, "#f3d9a4")
    k.box(-0.3, 0.9, W - 4.28, 11.2, 1.5, 0.05, "#c98f6b")
    for x in (-5.9, 5.3):
        k.box(x, H / 2, W - 2.3, 0.16, H, 4.2, "#f3d9a4")
    k.box(-0.3, H + 0.05, W - 2.3, 11.4, 0.1, 4.6, CREAM)
    _put(k, props.picture, 0.5, W - 4.25, y=3.0, w=1.0, h=1.2, colour="#8fd0f5", frame=GOLD)
    _put(k, props.floor_lamp, -1.0, W - 3.6, lit=True, colour=GOLD, h=3.5)
    _put(k, props.bookshelf, -3.6, W - 3.9, w=2.0)
    _put(k, props.ceiling_lamp, -0.4, W - 1.8, y=H, drop=0.8, colour=RED)
    # Trims of the door way and of the window, a small roof, the number, lamps, a mat.
    for s in (-1, 1):
        k.box(1.45 * s, 1.97, W + 0.1, 0.26, 3.95, 0.24, CREAM)
        k.ball(1.85 * s, 3.1, W + 0.3, (0.15, 0.22, 0.15), "#ffe6a0", GLOW, n=17, rows=11)
        k.box(1.85 * s, 3.42, W + 0.2, 0.3, 0.08, 0.34, IRON)
        k.box(WIN[0] + 1.02 * s, 2.67, W + 0.09, 0.2, 2.35, 0.24, CREAM)
        g = k.sub(WIN[0] + 1.12 * s, 2.67, W + 0.14, 0.45 * s if s < 0 else -0.45)  # shutters
        for i in range(9):
            g.box(0.42 * s, -0.94 + 0.235 * i, 0.03, 0.66, 0.18, 0.05, TEAL, R=tilt(0.4))
        for x in (0.06, 0.78):
            g.box(x * s, 0, 0.03, 0.09, 2.2, 0.08, shade(TEAL, -0.15))
    k.box(0, 4.05, W + 0.1, 3.2, 0.26, 0.26, CREAM)
    k.box(0, 4.75, W + 0.75, 4.3, 0.2, 1.9, "#a9543f", R=tilt(0.32))
    k.box(0, 4.6, W + 0.75, 4.1, 0.08, 1.8, CREAM, R=tilt(0.32))
    for y in (1.56, 3.84):
        k.box(WIN[0], y, W + 0.12, 2.5, 0.18, 0.36, CREAM)
    q = k.sub(WIN[0], 1.4, W + 0.42)
    q.box(0, -0.12, 0, 2.1, 0.32, 0.4, WOOD)
    for i in range(9):
        q.leaves(-0.9 + 0.225 * i, 0.12, 0, (0.17, 0.14, 0.16), GREEN, 10, 0.17, i)
        q.ball(-0.9 + 0.225 * i, 0.24 + 0.05 * (i % 2), 0.13, 0.07, (RED, PINK, GOLD)[i % 3], n=9, rows=7)
    k.box(2.3, 2.15, W + 0.12, 0.62, 0.44, 0.06, BLUE)
    k.label(2.3, 2.15, W + 0.155, 0.56, 0.36, "30", BLUE)
    places._window(k.sub(3.75, 0, W + 0.06), 0, 2.7, 1.5, 1.8, "#f3e3c2", 2, True, 2)
    _put(k, props.rug, 0, W + 0.95, w=2.2, d=1.1, colours=("#8a6a4a", CREAM, RED))
    _roof(k, -6.4, 12.0, H + 0.2, -9.4, W + 0.9, 3.0)
    # The garage with an open gate.
    places.ground(m, "cobble", 5.6, 5.6, V(8.2, 0.0, W - 2.9))
    k.box(8.2, H / 2, W - 5.7, 6.2, H, 0.2, "#c9bda8")
    for x in (5.5, 10.95):
        k.box(x, H / 2, W - 2.9, 0.16, H, 5.6, "#c9bda8")
    k.box(8.2, H, W - 2.9, 6.2, 0.1, 5.6, "#c9bda8")
    for i in range(5):  # the gate, rolled up
        k.box(8.15, 4.25 - 0.05 * i, W - 0.1 - 0.42 * i, 5.4, 0.12, 0.4, shade("#d9a23a", -0.05 * (i % 2)))
    for x in (5.42, 10.88):
        k.box(x, 2.15, W + 0.1, 0.22, 4.3, 0.3, CREAM)
    k.box(8.15, 4.4, W + 0.1, 5.7, 0.26, 0.3, CREAM)
    k.box(8.15, 4.95, W + 0.12, 2.0, 0.5, 0.06, WOOD)
    k.label(8.15, 4.95, W + 0.16, 1.8, 0.4, "ГАРАЖ", WOOD)
    for y in (2.5, 3.5):
        k.box(8.2, y, W - 5.3, 4.8, 0.1, 0.7, WOOD)
        for i in range(5):
            _put(k, (props.paint_can, props.jar, props.toolbox, props.pot, props.paint_can)[(i + int(y)) % 5], 6.3 + 0.95 * i, W - 5.25, y=y + 0.05, s=0.75)
    _put(k, props.tyres, 10.0, W - 4.7, n=4)
    _put(k, props.ladder, 5.95, W - 3.4, E_, h=3.6)
    _put(k, props.ceiling_lamp, 8.2, W - 2.6, y=4.9, drop=0.5, colour=TEAL)
    # The lawn, the street, the trees.
    for i in range(4):
        _put(k, props.fence, -8.6 - 5.0 * i, -5.6, w=5.0, kind="picket")
    for i in range(5):
        _put(k, props.fence, 14.2 + 5.0 * i, -5.6, w=5.0, kind="picket")
    for i, (x, z) in enumerate(((-9.0, -8.6), (-13.4, -9.6), (-18.0, -8.4), (-23.0, -9.4), (15.0, -9.5), (20.0, -8.6), (25.0, -10), (30.5, -8.8), (35.5, -7.0), (-28, -5), (1, -14), (8, -14), (-6, -14))):
        _tree(k, x, -0.1, z, "summer", i, ("tree", "birch")[i % 2], 7, thick=0.45)
    for i, x in enumerate((-7.6, -16.4, -20.6, 18.6, 25.6)):
        _put(k, props.flowers, x, -4.8, y=-0.08, n=16, w=2.4, d=0.9, seed=i)
    for i, (x, z, s) in enumerate(((-13.6, -2.5, 1.75), (-12.2, -2.2, 1.9), (-10.8, -2.5, 1.75), (4.4, -2.35, 0.6), (-5.2, -2.3, 0.7))):
        _put(k, props.bush, x, z, y=-0.08, s=s, seed=i)
    _put(k, props.post_box, 4.75, -1.3, y=-0.02, s=0.9)
    _put(k, props.street_lamp, -7.0, -3.2, y=-0.08, h=5.4)
    _put(k, props.dog, 3.1, -1.75, 0.3, y=0.0, s=0.8, sit=True)
    places.lawn(k.sub(0, -0.1, 0), [(7.0, 0.6, 52.4, 6.4), (2.8, -6.0, 18.4, 7.0)], 4200, x=34, z=(-8, 11), seed=5)


# ---------- 0-2.1 s: a new lock, and the sofa walks away ----------
def hook(m, t):
    if t > 2.7:
        return
    put(m, stamp("door_leaf"), V(-1.27, 0.02, W - 0.02))
    jerk = abs(sin(9 * t + 0.6))
    lock = V(0.35, 1.95, W + 0.42)
    k = Kit(m, V(0, 0, 0))
    k.box(0, 2.45, W + 0.16, 2.6, 0.24, 0.12, IRON)  # a bar over the door
    for x in (-1.1, 1.1):
        k.can(x, 2.45, W + 0.2, 0.09, 0.08, STEEL, SHINY, R=tilt(pi / 2), n=13)
    put(m, stamp("padlock"), lock, R=roll(0.12 * sin(18 * t)), s=1.25)
    o = V(1.75, 0, W + 1.3)
    r = play(m, t + 5, hero, [(0, "tug")], o, -1.05, mood(t, [(-1, "rage"), (1.0, "shock")], blinks=()), turn=0.55 + 0.1 * sin(6 * t), power=0.0)
    hand = (r.a + r.b) / 2
    put(m, stamp("key"), lerp(hand, lock, 0.45) + V(0, 0, 0.12), R=roll(E_ + 0.15 * jerk), s=1.7)
    EFFECTS["sweat"].draw(m, r.head + up * 0.2, (t + 0.3) % 1.2)
    # The sofa on the hands of the children, with the brother on it.
    x = 3.6 + 1.9 * t
    y = 0.62 + 0.07 * abs(sin(10 * t))
    so = V(x, y, 1.9)
    put(m, stamp("sofa", colour=TEAL, w=3.0, pillows=(GOLD, RED)), so, R=roll(0.04 * sin(10 * t)))
    b = play(m, t + 3, valer, [(0, "sit", {"seat": 0.97})], so + V(0.1, 0, 0.05), -0.1, mood(t, [(-1, "smug"), (0.9, "joy")], blinks=(1.4,)), rise=0.0, turn=-0.45, power=0.0)
    put(m, stamp("burger"), b.b + V(0, 0.0, 0.1), s=1.1)
    for a, s in zip(carriers, (1, 1, -1, -1)):
        q = a.now(t)["o"]
        a.draw(m, t, "joy", *[(V(x + 1.5 * s * (-1), 0.75 + y, 1.9 + 0.35 * d), 0.9) for d in (1, -1)], lean=0.08, turn=0.3 * s)
        if q[0] < 4 and 0.1 < t:
            EFFECTS["dust"].draw(m, q, (t * 1.3) % 0.8, s=0.3)


carriers = [Actor(s, (3.6 + dx - 2.85, z), E_, routes=[dict(t=(-1.5, 3.0), to=[(3.6 + dx + 5.7, z)], yaw=E_, step=0.72)]) for s, dx, z in ((boy, -2.15, 2.5), (lad, -2.15, 1.3), (girl, 2.15, 2.5), (sis, 2.15, 1.3))]


# ---------- 2.1-5 s: the family sulks; a kidney for the brother ----------
SULK = ((tato, -13.3), (mama, -11.75), (valer, -10.3))


SEAT = V(-8.5, 0, 0.7)


def HOME(t):
    """From the place with the tray back to his chair."""
    u = ease(5.0, 5.3, t)
    return lerp(LAWN, SEAT, u), lerp(-0.62, -0.12, u)


def sulk(m, t):
    if not 1.9 < t < 5.6:
        return
    for i, (s, x) in enumerate(SULK if t < 5.5 else ()):
        a, b = 5.02 + 0.05 * i, 5.42 + 0.05 * i
        o, y = hop(t, a, b, (x, 0, -0.5), ((-13.6, -12.4, -11.0)[i], 0, -4.0), 1.6)
        yaw = pi - (0.5, 0.0, -0.5)[i]
        r = play(m, t, s, [(1.9, "cross_arms"), (a, "jump")], o, yaw, [(1.9, "angry"), (5, "surprised")], blinks=(3.0,), rise=y, turn=(0.75, -0.6, 0.75)[i] * bump(t, 2.5 + 0.2 * i, 3.4 + 0.2 * i))
        if t < 5.0:
            EFFECTS["anger"].draw(m, r.head + V(0.35, 0.45, 0.2), (t - 1.9 + 0.3 * i) % 1.6 + 0.2)
    if t > 5.35:
        return
    r = play(m, t, hero, [(1.9, "shrug"), (3.35, "present"), (5.0, "sit", {"seat": 0.97})], *HOME(t), 
             [(1.9, "neutral"), (3.4, "smile"), (4.5, "joy"), (5.1, "surprised")], blinks=(2.7, 4.0), turn=0.35 * bump(t, 2.2, 3.2))
    g = pop(t, 3.55, 0.4) * ease(5.25, 5.02, t)
    if g > 0.02:
        q = (r.a + r.b) / 2 + V(-0.2, -0.12, 0.05)
        put(m, stamp("kidney"), q, yaw=0.0, s=(1.32 * g, 1.32 * g * (1 + 0.05 * sin(12 * t)), 1.32 * g))
        EFFECTS["sparkles"].draw(m, q + up * 0.8, t - 4.45, r=0.9)


# ---------- 5-9 s: silence, three in the bushes, off on a scooter ----------
raiders = [Actor(s, (x, -1.0), E_, routes=[dict(t=(a, b), to=[(-6.0, -1.5 + 0.35 * i), (0.4 - 0.9 * i, -1.6 + 0.3 * i)], yaw=pi, step=1.15, run=True)])
           for i, (s, x, a, b) in enumerate(((valer, -11.0, 7.95, 9.3), (mama, -12.4, 8.0, 9.4), (tato, -13.6, 8.05, 9.5)))]


def quiet(m, t):
    if not 4.95 < t < 9.7:
        return
    ride_t = 7.62
    seat = SEAT
    go = 0.5 * 13.0 * max(0.0, t - ride_t) ** 2 + 0.8 * ease(ride_t, ride_t + 0.2, t)
    if t < ride_t - 0.2:
        put(m, stamp("chair", colour=WOOD, seat=RED), seat + V(0, 0, -0.1), s=1.0)
        r = play(m, t, hero, [(5.0, "sit", {"seat": 0.97})], seat, -0.12, [(5.0, "neutral"), (5.6, "smile"), (6.45, "joy"), (7.3, "happy")], blinks=(5.5, 5.9, 6.9), turn=0.12 * sin(1.5 * t), nod=0.2 * bump(t, 6.4, 6.9)) if t > 5.35 else None
        if r is not None:
            put(m, stamp("cup", colour=RED), r.b + V(0, -0.02, 0.1), yaw=0.4, s=1.2)
    else:
        put(m, stamp("chair", colour=WOOD, seat=RED), seat + V(0, 0, -0.1), s=1.0)
        o, y = hop(t, ride_t - 0.2, ride_t, seat + V(0, 0, 0.6), (-7.6, 0, 1.9), 0.7)
        x = o + V(go, 0, 0)
        if x[0] < 10:
            r = play(m, t, hero, [(ride_t - 0.2, "ride")], x, 1.15, [(7.3, "joy")], rise=0.3 + y, turn=-0.5)
            put(m, stamp("scooter", colour=RED), V(x[0] + 0.25, 0, 1.95), yaw=0.0, s=1.05)
            if t > ride_t + 0.05:
                EFFECTS["dust"].draw(m, V(x[0] - 0.8, 0, 1.9), (3 * (t - ride_t)) % 0.8, s=0.6)
    sign(m, t, 7.42, "СУБОТА", BLUE, (-9.6, 4.75, -0.6), r=0.72, end=8.4)
    # Three heads with binoculars come out of the bushes; then they jump out and run.
    for i, a in enumerate(raiders):
        go_t = a.routes[0].t0
        spec = a.spec
        h = pop(t, 5.95 + 0.14 * i, 0.4)
        x = float(a.routes[0].way[0][0])
        if t < go_t:
            q, y = hop(t, go_t - 0.42, go_t, (x, 0, -3.75), (x, 0, -1.0), 1.3)
            low = -2.6 + (3.05, 2.85, 3.1)[i] * h
            r = play(m, t, spec, [(4.9, "look_glass"), (go_t - 0.42, "jump")], q, lerp(0.25, E_, ease(go_t - 0.3, go_t, t)), [(5.0, "squint"), (6.9, "smug"), (7.45, "joy")], blinks=(6.6 + 0.1 * i,), rise=lerp(low, 0.0, ease(go_t - 0.42, go_t, t)) + y, turn=0.45 * ease(go_t - 0.2, go_t - 0.4, t), power=0.0)
            if go_t - t > 0.42 and h > 0.3 and t > 5.6:
                put(m, stamp("binoculars"), r.head + rot(0.6) @ V(0, -0.1, 1.0), yaw=0.6, s=1.7)
        else:
            s = a.now(t)
            A = rot(s["yaw"])
            _, _, hands = a.draw(m, t, "joy", None, (s["o"] + a.b.size * (A @ V(0.5, 2.6, 0.4)), 1), power=0.0)
            put(m, stamp(("suitcase", "padlock", "hammer")[i], **({"colour": "#b5543c"} if i == 0 else {})), hands[1] + V(0, (0.9, 0.35, 0)[i], 0.05), yaw=0.2 * sin(9 * t), s=(0.9, 0.8, 1.6)[i])
    if t > 5.0:
        put(m, stamp("door_leaf"), V(-1.27, 0.02, W - 0.02))


# ---------- 9-12.5 s: the truck, the van, the car ----------
back_run = Actor(hero, (12.7, 1.9), E_, routes=[dict(t=(10.3, 11.75), to=[(22.0, 1.9), (26.0, 2.0)], yaw=0.3, step=1.15, run=True)])


def bounce(t, at):
    """A vehicle that has just braked: it nods on its springs."""
    u = max(0.0, t - at)
    return 0.05 * np.exp(-3.5 * u) * sin(17 * u) if t > at else 0.0


def vehicles(m, t):
    if t < 9.0:
        return
    if t < 13.4 or t > 27.8:
        put(m, stamp("truck"), TRUCK, R=roll(bounce(t, 9.87)))
    if t < 13.4:
        put(m, stamp("van", colour="#5fb3cf", text="ВАЛЕРЧІК"), VAN, R=roll(bounce(t, 10.71)))
        put(m, stamp("car", colour="#3f7a55"), CAR, R=rot(0.75) @ tilt(bounce(t, 11.61)))
        for at, x in ((9.87, 13.2), (10.71, 20.4), (11.61, 28.2)):
            EFFECTS["dust"].draw(m, V(x, 0, 0.8), t - at, s=1.0) if t > at else None
            EFFECTS["exclaim"].draw(m, V(x + 1.4, 4.9, 0.4), t - at) if at < t < at + 0.9 else None
        if t < 12.35:
            back_run.draw(m, t, mood(t, [(9, "shock"), (11.4, "scared")]), *([(back_run.now(t)["o"] + V(d * 0.62, 2.9, 0.25), 0.9) for d in (-1, 1)]), turn=-0.9 * ease(11.9, 11.6, t), power=0.0)
        put(m, stamp("scooter", colour=RED), V(11.6, 0, 2.6), R=roll(-E_ + 0.2) if t > 9.4 else rot(0.2), s=1.05) if t < 12.35 else None


# ---------- 12.5-14 s: the sofa flies into the garage ----------
THROW = ((boy, 6.7, 0.6), (lad, 6.3, -0.9), (girl, 9.9, 0.6), (sis, 10.2, -0.9))


def garage(m, t):
    if t < 11.9:
        return
    fly = ease(13.02, 13.4, t)
    p = lerp(V(8.25, 1.55, 0.1), GARAGE, fly) + up * 1.1 * sin(pi * fly) + up * 0.12 * sin(12 * t) * (1 - fly)
    q = 1 - 0.22 * bump(t, 13.4, 13.6) + 0.08 * bump(t, 13.56, 13.85)
    put(m, stamp("sofa", colour=TEAL, w=3.6, pillows=(GOLD, RED)), p, R=tilt(-0.5 * sin(pi * fly)), s=(1, q, 1))
    if t > 13.4:
        for x in (-1.4, 1.4):
            EFFECTS["dust"].draw(m, GARAGE + V(x, 0, 1.0), t - 13.4, s=1.0)
    if t > 15.0:
        return
    for i, (s, x, z) in enumerate(THROW):
        a, b = 13.42 + 0.09 * i, 13.8 + 0.09 * i
        o, y = hop(t, a, b, (x, 0, z), (7.2 + 0.72 * i, 0, GARAGE[2] + 0.1), 1.7)
        y = y + 1.0 * ease(a, b, t)
        play(m, t, s, [(11.9, "lift"), (13.05, "cheer")], o, (0.5 if x < 8 else -0.5) * (1 - ease(a, b, t)), [(11.9, "determined"), (13.1, "joy")], blinks=(12.4,), rise=y, turn=0.0)


# ---------- 14-26 s: at the door ----------
def leaf_at(t):
    """How far the door is open."""
    return ease(14.02, 14.22, t) * ease(21.62, 21.47, t) + ease(31.28, 31.42, t)


HERO_AT, CLOSE = V(1.95, 0, -0.9), V(0.55, 0, 0.3)


def door(m, t):
    if t < 11.9:
        return
    u = leaf_at(t)
    hit = 0.035 * sin(40 * t) * bump(t, 21.5, 21.85)
    put(m, stamp("door_leaf"), V(-1.27 + hit, 0.02, W - 0.02), yaw=1.75 * u)
    if t < 13.9 or 21.62 < t < 31.0:  # the lock hangs on the shut door
        put(m, stamp("padlock"), V(1.0, 1.95, W + 0.28), R=roll(0.3 * bump(t, 21.5, 22.2) * sin(20 * t)), s=0.62)


def argue(m, t):
    if not 12.6 < t < 26.4:
        return
    # The brother in the door way.
    if 14.0 < t < 21.62:
        deep, front = (0.35, 0, W - 2.8), (-0.12, 0, W + 0.25)  # he comes out behind the opening leaf and goes back before it shuts
        o, y = hop(t, 14.1, 14.34, deep, front, 0.45) if t < 18 else hop(t, 21.08, 21.4, front, deep, 0.45)
        r = play(m, t, valer, [(12.6, "hips"), (14.2, "accuse"), (15.3, "cross_arms"), (16.72, "scratch_head"), (18.0, "shrug"), (19.2, "cross_arms"), (21.0, "wave")], o, 0.5,
                 [(12.6, "angry"), (15.3, "rage"), (16.6, "neutral"), (17.6, "sad"), (18.5, "smug"), (19.4, "squint"), (20.9, "smug")], blinks=(15.2, 16.65, 17.9, 20.2), turn=0.35 * ease(14.2, 14.4, t) - 0.35 * bump(t, 16.8, 18.0), nod=0.1 * sin(9 * t) * bump(t, 15.4, 16.5), rise=y, power=1.4)
        if t < 16.7:
            put(m, stamp("burger"), r.a + V(0, 0.0, 0.1), s=1.0)
        if 15.4 < t < 16.7:
            EFFECTS["anger"].draw(m, r.head + V(0.4, 0.3, 0.2), t - 15.4)
    # The hero knocks, listens, gives ten minutes.
    if t < 24.3:
        kick = 0.35 * ease(21.5, 21.6, t)
        o = lerp(HERO_AT, CLOSE, ease(22.95, 23.3, t))
        r = play(m, t, hero, [(12.6, "knock"), (14.15, "gasp"), (15.4, "arms_out"), (16.8, "hips"), (19.05, "raise_right", {"flip": True}), (20.3, "accuse", {"flip": True}), (21.5, "gasp"), (22.05, "call_offer")], o + V(kick * (t < 23.3), 0, 0.4 * kick * (t < 23.3)), -0.95 + 1.0 * ease(21.9, 22.2, t),
                 [(12.6, "angry"), (14.15, "shock"), (15.5, "angry"), (17.2, "squint"), (18.4, "smug"), (19.0, "determined"), (20.2, "rage"), (21.52, "shock"), (22.1, "determined"), (23.3, "surprised")], blinks=(13.6, 15.0, 16.4, 18.0, 21.3, 22.9),
                 turn=0.55 * bump(t, 17.0, 18.6) + 0.3 * ease(19.0, 19.2, t) * ease(21.4, 21.2, t) - 0.5 * ease(23.3, 23.5, t), rise=0.5 * bump(t, 22.95, 23.3) + 0.35 * bump(t, 21.88, 22.22))
        g = pop(t, 19.12, 0.35) * ease(20.5, 20.3, t)
        if g > 0.02:
            put(m, stamp("hourglass", left=0.6), r.a + V(0, -0.2, 0.1), R=roll(6.28 * ease(19.3, 19.7, t)), s=2.2 * g)
        sign(m, t, 19.46, "10|ХВИЛИН", RED, (2.35, 4.75, -1.0), r=0.56, end=21.0)
        g = pop(t, 22.15, 0.3)
        if g > 0.02:
            put(m, stamp("phone"), r.b + V(-0.05, -0.12, 0.02), R=rot(0.55) @ roll(0.15), s=1.25 * g)
        sign(m, t, 22.5, "102", BLUE, (3.05, 4.1, -0.9), r=0.58, end=23.6)
    else:  # the "grown-ups" have decided
        g = 1 + 0.12 * bump(t, 24.3, 24.6)
        r = play(m, t, hero_kid, [(24.3, "slump")], CLOSE, 0.0, [(24.3, "surprised"), (25.0, "sad")], blinks=(24.9, 25.7), turn=-0.6, nod=-0.25 * g)
        for j in range(3):
            if t < 24.83:
                m.air.powder(CLOSE + V(0.4 * (j - 1), 0.7 + 0.8 * j, 0.6), (t - 24.28) / 0.55, 0.8)
        put(m, stamp("balloon", colour=RED), r.b + V(0.1, 1.3 * pop(t, 24.5, 0.4), 0), yaw=0.0, R=roll(0.08 * sin(3 * t)), s=1.0 * max(0.02, pop(t, 24.45, 0.3)))
    if 21.5 < t < 22.4:
        for x in (-1.0, 1.0):
            EFFECTS["dust"].draw(m, V(x, 0, W + 0.6), t - 21.5, s=1.0)
        EFFECTS["bang"].draw(m, V(0, 2.6, W + 0.6), t - 21.5)


def window_dad(m, t):
    """Tato in the open window: first a facepalm, then an order."""
    if not 15.8 < t < 27.2:
        return
    show = ease(16.8, 17.1, t) * ease(19.4, 19.1, t) + ease(23.0, 23.25, t)
    if show < 0.02:
        return
    lean = ease(23.0, 23.3, t)
    play(m, t, tato, [(15.8, "gasp"), (17.35, "facepalm"), (22.9, "accuse"), (24.2, "hips"), (24.75, "accuse"), (25.6, "cross_arms")], V(WIN[0], 0, W - 0.95 + 0.5 * lean), 0.35 - 0.1 * lean,
         [(15.8, "surprised"), (17.3, "angry"), (22.9, "rage"), (24.3, "smug"), (25.7, "smug")], blinks=(16.7, 18.6, 24.2, 25.4), rise=-1.8 + 2.05 * show, turn=0.35 - 0.2 * lean, power=1.5)


# ---------- 26-28.5 s: mama brings the same trailer ----------
def mother(m, t):
    if t < 25.25:
        return
    x = lerp(-34.0, -10.6, ease(25.3, 26.5, t) ** 0.7)
    b = bounce(t, 26.4) + 0.02 * sin(23 * t) * ease(27.1, 26.6, t)
    if t > 29.6:
        return
    c = V(x, 0, 1.0)
    put(m, stamp("car", colour="#d9669a"), c, R=rot(E_) @ tilt(b))
    r = play(m, t, mama, [(25.6, "big_wave"), (27.2, "cheer"), (28.0, "wave")], c + V(-0.1, 0, 0), 0.55, [(25.6, "joy"), (27.3, "laugh")], blinks=(26.6, 27.9), rise=1.15, power=0.0)
    hop_ = 0.55 * abs(sin(8 * (t - 25.7))) * ease(27.15, 26.7, t) + 0.35 * bump(t, 27.1, 27.4)
    tr = V(x - 6.9, hop_, 0.9)
    put(m, stamp("trailer"), tr, R=roll(0.06 * sin(9 * t) * ease(27.4, 26.9, t) + b))
    put(m, stamp("bow"), tr + V(0, 3.65, 0), s=1.5)
    k = Kit(m, V(0, 0, 0))
    k.path([c + V(-2.8, 0.7, 0), lerp(c + V(-2.8, 0.7, 0), tr + V(3.5, 0.6, 0), 0.5) - up * 0.12, tr + V(3.5, 0.6, 0)], 0.06, IRON, n=7)
    if t < 27.6:
        for i in range(3):
            EFFECTS["dust"].draw(m, V(x - 9 - 1.5 * i, 0, 1.6), (t * 2 + 0.3 * i) % 0.9, s=1.0)
    EFFECTS["hearts"].draw(m, r.head + V(0.5, 0.4, 0.2), t - 27.2) if 27.2 < t < 28.6 else None
    sign(m, t, 27.72, "ТОЙ|САМИЙ", TEAL, (tr[0] + 2.0, 5.35, 1.4), r=0.72, end=28.9)


# ---------- 28.5-31.3 s: the police and the papers ----------
VERDICT = V(2.1, 0, 1.0)  # the hero stands here to the end


def police(m, t):
    if t < 28.0:
        return
    x = lerp(24.0, 8.2, ease(27.85, 28.85, t))
    put(m, stamp("police_car"), V(x, 0, 2.3), R=rot(-E_ - 0.25 * ease(28.5, 28.8, t)) @ tilt(bounce(t, 28.75)))
    for s, c in ((-1, "#ff3b30"), (1, "#3f7cff")):
        on = 0.5 + 0.5 * sin(14 * t + (0 if s < 0 else pi))
        k = Kit(m, V(x, 3.05, 2.3 + 0.45 * s))
        k.ball(0, 0, 0, 0.12 + 0.2 * on, c, GLOW, n=15, rows=9)
    if t > 28.9:
        at_end = t >= 41.4
        o, y = hop(t, 28.95, 29.35, (7.4, 0, 2.0), (4.55, 0, 1.2), 1.0)
        if at_end:  # he comes for tato with the handcuffs
            o, y = hop(t, 41.55, 42.0, (4.55, 0, 1.2), (-1.45, 0, 2.0), 0.9)
        r = play(m, t, cop, [(28.9, "salute"), (30.1, "hips"), (34.9, "look_glass"), (38.05, "hips"), (39.2, "cross_arms"), (41.5, "present")], o, -0.55 - 0.35 * ease(41.5, 41.9, t),
                 [(28.9, "determined"), (30.6, "happy"), (31.6, "surprised"), (33.2, "squint"), (38.4, "shock"), (39.4, "squint"), (41.6, "smug")], blinks=(29.6, 31.2, 33.0, 35.8, 38.0, 40.2, 42.3), rise=y,
                 turn=-0.3 * ease(30.0, 30.3, t) + 0.35 * bump(t, 36.4, 38.1), nod=0.12 * bump(t, 30.7, 31.2) + 0.1 * sin(8 * t) * bump(t, 37.4, 38.0), power=1.5)
        g = pop(t, 34.9, 0.35) * ease(38.15, 37.95, t)
        if g > 0.02:
            put(m, stamp("big_eye", look=round(-0.6 + 0.6 * ease(36.6, 37.0, t), 1)), r.b + V(-0.06, 1.27, 0.0), yaw=-0.2, s=1.0 * g)
        if t > 41.6:
            mid = (r.a + r.b) / 2 + V(0, -0.05, 0.12)
            put(m, stamp("handcuffs"), mid, R=roll(0.25 * sin(13 * t)), s=2.3 * pop(t, 41.75, 0.3) + 0.01)
            EFFECTS["sparkles"].draw(m, mid, t - 42.4, r=0.5, n=8)


def owner(m, t):
    """The hero with his papers, then his answer."""
    if t < 27.8:
        return
    r = play(m, t, hero, [(27.8, "big_wave"), (29.4, "show_both"), (31.55, "gasp"), (33.2, "slump"), (36.5, "idle"), (38.9, "cross_arms"), (41.3, "facepalm")], VERDICT, 0.35 - 0.5 * ease(31.5, 31.8, t) + 0.35 * ease(36.4, 36.7, t) - 0.75 * ease(38.95, 39.3, t),
             [(27.8, "scared"), (29.5, "determined"), (30.8, "joy"), (31.5, "shock"), (33.4, "angry"), (35.5, "shock"), (36.6, "neutral"), (38.95, "squint"), (41.4, "sad")], blinks=(28.9, 30.4, 32.6, 34.0, 36.9, 38.75, 40.3, 42.2),
             turn=0.35 * ease(29.4, 29.7, t) * ease(31.4, 31.2, t) - 0.25 * ease(31.6, 31.9, t) * ease(36.2, 36.0, t) + 0.38 * sin(9.5 * (t - 38.2)) * bump(t, 38.15, 39.0), rise=0.35 * bump(t, 31.48, 31.82) + 0.25 * bump(t, 36.38, 36.72) + 0.3 * bump(t, 38.93, 39.32))
    if 29.5 < t < 31.55:
        L = ease(29.7, 30.1, t) * ease(31.5, 31.3, t)
        mid = (r.a + r.b) / 2 + V(0, 0.12, 0.14)
        put(m, stamp("contract", long=round(max(0.04, L) * 14) / 14), mid, yaw=0.2, s=0.95)
        EFFECTS["sparkles"].draw(m, mid + V(0.4, -1.5, 0.2), t - 30.9, r=0.6, n=10)


# ---------- 31.3-38 s: the tenant ----------
BRO = V(-0.75, 0, 1.0)


def tenant(m, t):
    if t < 31.25:
        return
    o, y = hop(t, 31.33, 31.8, (0.3, 0, W - 2.8), BRO, 1.0) if t < 41 else hop(t, 41.25, 41.6, BRO, (0.0, 0, 0.5), 0.5)
    r = play(m, t, valer, [(31.25, "raise_right"), (31.95, "show_paper"), (39.0, "shrug"), (41.0, "gasp")], o, 0.22 - 0.4 * ease(38.95, 39.2, t),
             [(31.25, "joy"), (32.6, "smug"), (35.8, "happy"), (36.7, "surprised"), (38.4, "shock"), (39.2, "neutral"), (41.2, "scared")], blinks=(32.3, 33.5, 35.0, 37.2, 38.8, 40.6), rise=y, turn=0.12 + 0.2 * sin(3 * t) * bump(t, 32.4, 34.3) - 0.5 * ease(38.95, 39.25, t), power=1.5)
    if 31.8 < t < 38.75:
        g = pop(t, 31.95, 0.3) * ease(38.7, 38.5, t)
        mid = (r.a + r.b) / 2 + V(0.0, 0.1, 0.14)
        still = ease(34.2, 34.5, t)
        put(m, stamp("lease"), mid, yaw=0.12, R=rot(0.12) @ roll(0.05 * sin(7 * t) * (1 - still)), s=1.0 * max(0.02, g))
        if t > 35.0:  # the ink is still wet
            k = Kit(m, mid, 0.12)
            for x, a, L in ((0.02, 35.1, 0.34), (0.3, 35.5, 0.24), (0.5, 35.3, 0.42)):
                d = L * ease(a, a + 1.6, t)
                if d > 0.01:
                    k.rod((x, -1.66, 0.03), (x, -1.66 - d, 0.035), 0.014, BLUE, SHINY, n=7)
                    k.ball(x, -1.66 - d, 0.035, (0.028, 0.04, 0.025), BLUE, SHINY, n=11, rows=9)
    sign(m, t, 32.6, "500 $", GREEN, (0.55, 4.2, 0.4), r=0.66, end=33.9)
    if 32.55 < t < 34.4:
        for i in range(9):
            u = (t - 32.6 - 0.07 * i) / 0.6
            if 0 < u < 1:
                put(m, stamp("coin"), V(-2.9 + 0.35 * i, 0.4 + 4.2 * (1 - u * u), 1.7 - 0.12 * (i % 3)), yaw=9 * t + i, s=1.2)


# ---------- 38-43.9 s: nobody forged anything ----------
def forger(m, t):
    if t < 37.0:
        return
    o = V(-3.05, 0, 1.25)
    r = play(m, t, tato, [(37.0, "hide_pen"), (40.8, "arms_out"), (42.3, "shrug")], o, 0.3, [(37.0, "scared"), (39.4, "joy"), (40.0, "scared"), (40.9, "smile"), (42.4, "joy"), (43.2, "scared")], blinks=(38.6, 39.7, 40.7, 41.6, 42.7), turn=0.2 * sin(5 * t) * ease(41.2, 40.8, t) + 0.25 * ease(42.3, 42.6, t), power=1.7)
    k = Kit(m, V(0, 0, 0))
    for i, h in enumerate((r.a, r.b)):  # ink up to the wrists
        k.ball(*(h + V(0, -0.02, 0)), 0.165, BLUE, SHINY, n=17, rows=11)
        for j in range(4):
            d = 0.16 * ((t * 0.9 + 0.27 * j + 0.4 * i) % 1)
            k.ball(*(h + V(0.13 * cos(2.1 * j), -0.2 - 4 * d * d * 6, 0.1 * sin(2.1 * j))), 0.035, BLUE, SHINY, n=7, rows=5)
    if t < 41.0:
        put(m, stamp("paint_brush"), r.b + V(0.05, 0.1, 0.05), R=roll(-0.5), s=1.4)
        EFFECTS["sweat"].draw(m, r.head + up * 0.2, (t - 38.9) % 1.1 + 0.05) if t > 38.9 else None
    # The children proudly bring his homework.
    if t > 40.85:
        for i, (s, x) in enumerate(((boy, -6.75), (girl, -4.2))):
            q, y = hop(t, 40.9 + 0.05 * i, 41.3 + 0.05 * i, (x - 6.5, 0, -0.9), (x, 0, -0.65), 1.5)
            play(m, t, s, [(40.85, "cheer")], q, 0.15 - 0.3 * i, [(40.8, "joy"), (42.0, "laugh")], blinks=(41.7,), rise=y)
        L = ease(41.25, 41.65, t)
        mx = lerp(-12.0, -5.35, ease(40.92, 41.32, t))
        put(m, stamp("practice", opened=round(max(0.05, L) * 14) / 14), V(mx, 3.95 + 0.9 * bump(t, 40.92, 41.32), -0.3), R=roll(0.015 * sin(7 * t)), s=1.0)


def animate(m, t):
    hook(m, t)
    sulk(m, t)
    quiet(m, t)
    vehicles(m, t)
    garage(m, t)
    door(m, t)
    argue(m, t)
    window_dad(m, t)
    mother(m, t)
    police(m, t)
    owner(m, t)
    tenant(m, t)
    forger(m, t)


take = Shot(
    "street",
    0,
    [
        (-1.0, (2.2, 3.6, 11.6), (2.4, 2.0, 0.0), 48),
        (0.0, (2.4, 3.6, 11.4), (2.75, 1.95, 0.0), 48),  # the lock and the walking sofa
        (1.2, (2.4, 3.5, 10.9), (2.6, 2.05, -0.2), 48),
        (1.95, (2.2, 3.4, 10.6), (2.3, 2.1, -0.2), 48),
        (2.65, (-10.7, 2.8, 12.6), (-10.9, 1.95, 0.0), 49),  # "вони дулися"
        (3.6, (-10.5, 2.7, 12.0), (-10.6, 1.95, 0.0), 49),
        (4.6, (-9.6, 2.5, 9.4), (-9.75, 1.95, 0.2), 48),  # "нирку"
        (5.4, (-10.5, 2.8, 12.8), (-10.6, 2.1, -0.4), 49),  # "тиша"
        (6.5, (-10.7, 2.9, 12.8), (-10.75, 2.15, -0.6), 49),
        (7.2, (-10.4, 2.9, 12.8), (-10.4, 2.2, -0.4), 49),  # "суботу"
        (8.0, (-8.0, 2.8, 12.6), (-7.8, 2.2, 0.0), 50),
        (8.75, (-2.6, 2.8, 12.2), (-2.0, 2.1, -0.4), 50),
        (9.1, (0.2, 2.8, 12.4), (1.0, 2.1, -0.2), 50),
        (9.75, (13.9, 2.7, 12.8), (14.3, 2.15, 0.0), 50),  # "вантажівка"
        (10.35, (15.2, 2.7, 13.0), (15.7, 2.2, 0.0), 50),
        (11.0, (21.4, 2.7, 13.0), (22.0, 2.2, 0.0), 50),  # "мінівен"
        (11.8, (26.8, 2.7, 11.8), (27.4, 2.1, 0.0), 49),  # "авто батька"
        (12.15, (27.0, 2.7, 11.6), (27.5, 2.1, 0.0), 49),
        (12.8, (8.4, 3.0, 11.4), (8.25, 2.1, -1.6), 49),  # "Мій диван"
        (13.55, (8.2, 2.8, 9.4), (8.2, 1.95, -3.6), 48),  # "гаражі"
        (14.1, (1.3, 2.5, 8.8), (0.9, 2.2, -1.6), 48),  # "грюкаєш"
        (15.4, (1.0, 2.4, 7.6), (0.75, 2.2, -1.8), 47),
        (16.5, (0.6, 2.4, 8.2), (0.3, 2.25, -1.8), 47),
        (17.5, (-0.75, 2.6, 11.2), (-0.7, 2.3, -1.8), 48),  # "формально": tato in the window
        (18.6, (-0.65, 2.6, 11.0), (-0.55, 2.3, -1.8), 48),
        (19.4, (1.3, 2.4, 7.6), (1.15, 2.45, -1.2), 48),  # "Десять хвилин"
        (20.9, (1.1, 2.4, 7.8), (0.95, 2.4, -1.4), 48),
        (21.55, (1.0, 2.4, 8.2), (0.8, 2.3, -1.6), 48),  # the door
        (22.5, (2.0, 2.4, 6.6), (2.2, 2.35, -0.8), 47),  # "поліцію"
        (22.95, (1.6, 2.4, 7.0), (1.7, 2.35, -1.0), 47),
        (23.6, (-1.3, 2.6, 10.2), (-1.2, 2.3, -1.4), 48),  # "Сховай телефон"
        (24.6, (-0.9, 2.6, 10.3), (-0.8, 2.2, -1.4), 48),
        (25.6, (-0.95, 2.6, 10.3), (-0.85, 2.2, -1.4), 48),
        (26.4, (-9.4, 2.8, 13.4), (-10.0, 2.5, 0.6), 50),  # "мама"
        (26.95, (-10.4, 2.9, 13.2), (-10.9, 2.5, 0.8), 50),
        (27.65, (-15.8, 2.9, 15.0), (-16.4, 2.4, 0.8), 51),  # "трейлер"
        (28.15, (-16.0, 2.9, 14.6), (-16.6, 2.4, 0.8), 51),
        (28.85, (5.6, 2.7, 14.0), (6.4, 2.1, 1.0), 50),  # "поліція"
        (29.4, (5.2, 2.6, 12.4), (5.1, 2.1, 1.1), 49),
        (30.3, (3.35, 2.4, 9.0), (3.4, 1.95, 1.0), 48),  # "документи"
        (31.1, (3.2, 2.4, 8.8), (3.25, 1.95, 1.0), 48),
        (31.75, (0.9, 2.5, 9.6), (0.75, 2.2, 0.6), 48),  # "орендар"
        (32.9, (0.5, 2.5, 9.2), (0.2, 2.25, 0.8), 48),
        (34.1, (0.2, 2.4, 8.4), (-0.2, 2.1, 1.0), 47),
        (35.1, (-0.5, 1.2, 4.75), (-0.62, 0.75, 1.6), 46),  # "внизу"
        (35.9, (-0.3, 0.85, 4.3), (-0.36, 0.42, 1.7), 45),  # "підпис"
        (36.3, (-0.2, 0.95, 4.4), (-0.28, 0.5, 1.7), 45),
        (36.95, (3.7, 2.7, 7.0), (4.25, 2.65, 1.4), 45),  # "ваш підпис"
        (37.75, (3.7, 2.7, 6.7), (4.2, 2.7, 1.4), 45),
        (38.3, (2.3, 2.6, 6.2), (2.15, 2.65, 1.0), 45),  # "Ні"
        (38.85, (2.2, 2.6, 6.0), (2.1, 2.65, 1.0), 45),
        (39.4, (-2.3, 2.4, 7.6), (-2.75, 2.1, 1.2), 47),  # "ніхто"
        (40.6, (-2.4, 2.4, 7.2), (-2.8, 2.1, 1.2), 47),
        (41.4, (-3.35, 2.7, 13.4), (-3.45, 2.2, 0.4), 49),  # "оформили"
        (42.3, (-3.35, 2.7, 13.8), (-3.4, 2.2, 0.4), 49),
        (43.2, (-3.3, 2.6, 12.9), (-3.35, 2.2, 0.5), 49),
        (43.9, (-3.25, 2.6, 12.4), (-3.3, 2.2, 0.5), 49),
        (45.0, (-3.2, 2.6, 12.1), (-3.25, 2.2, 0.5), 49),
    ],
    light="day",
    shadow=((3, 0, 0), 34),
    sd=0.2,
)

scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=())
