"""«Бос / Лідер»: the same crew hauls the same bell twice - for a boss on top of the wagon, and behind a leader on the rope.

One scene holds both lines: 0..30 s is the upper one, 30..60 s the lower one; tools/film.py stacks frame f and frame f + SPLIT.
The picture is rendered without words; film.py join paints them once per language of LANGS.
"""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props as P
from engine.animation import Route, mood, sit, steps
from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.effects.weather import weather
from engine.kit import CLOTH, GLASS, GLOW, SHINY, WATER, Kit, shade
from engine.lighting import SUNS
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
from split import Light, line, paste, planted, way  # noqa: E402

LEN = 30.0
SPLIT = round(LEN * 30)
LANGS = ("uk", "en")
SUNS["side"] = ((0.45, 0.72, 0.55), 0.0, 0.0)
CREAM, GOLD, RED, INK, STEEL, WOOD, DARKWOOD, BRASS = "#fff3d6", "#f0b92e", "#d23a2e", "#2b2733", "#a9adba", "#b9804a", "#7a4a2c", "#e0a83c"
TEAL, MUD, ROPE = "#1f8f88", "#6b4a33", "#e2c58e"

# ---------- places: a long road (start, halt, mud) and the square with the belfry ----------
START, HALT, RUT, C = V(0, 0, 0), V(32, 0, 0), V(66, 0, 0), V(400, 0, 0)
CUTS = (5.0, 10.5, 16.0, 22.0)
SLIP = 10.75                                                 # Dan's feet fly up
LEAVE = (19.6, 18.3, 17.0)                                   # upper: the crew goes, the front one first
LAST = max(LEAVE)
FREE = 20.0                                                  # lower: the wheel comes out
RINGS = (22.9, 24.5, 26.1, 27.7, 29.3)                       # lower: the bell strikes

# ---------- people ----------
BODY = dict(torso=0.3, upperArm=0.215, foreArm=0.215, thigh=0.27, shin=0.265, headR=0.2)


def person(name, skin, hair, top, bottom, shoes="#4a3428", face=None, body=None, shape="egg", wear=()):
    return load({"name": name, "body": {**BODY, **(body or {})}, "head": dict(shape=shape, skin=skin, hair=dict(style=hair[0], color=hair[1])),
                 "face": dict(eyes="oval", brows="thin", browColor=hair[1], blush=1.1, **(face or {})),
                 "clothes": dict(top=dict(type=top[0], color=top[1]), bottom=dict(type=bottom[0], color=bottom[1]), shoes=dict(type="boots", color=shoes)), "accessories": list(wear)})


boss = person("Boss", "#f0c3a0", ("balding", "#5b5560"), ("jacket", "#34365c"), ("trousers", "#34365c"), "#1f1c26", dict(extras=["moustache"]), dict(torsoW=1.42, headR=0.212), "wide", [dict(type="tie", color=RED)])
lead = person("Leader", "#eec09a", ("short", "#2a211f"), ("hoodie", "#f4ead2"), ("trousers", "#4a5a78"), wear=[dict(type="vest", color=TEAL), dict(type="scarf", color="#f28c3a")])
big = person("Bohdan", "#e8b48c", ("short", "#7a4526"), ("hoodie", "#e3a72f"), ("trousers", "#5a4636"), face=dict(extras=["beard"]), body=dict(torsoW=1.3, torso=0.32, headR=0.205), shape="square")
olia = person("Olia", "#f5cfae", ("braid", "#c2542a"), ("hoodie", "#5a9a4e"), ("trousers", "#3f4d6e"), face=dict(extras=["freckles"]), body=dict(torso=0.285, thigh=0.255, shin=0.25))
dan = person("Dan", "#f7d3b2", ("spiky", "#e8c25a"), ("hoodie", "#d8493a"), ("trousers", "#4d6a86"), body=dict(torso=0.265, thigh=0.235, shin=0.23, upperArm=0.2, foreArm=0.195, headR=0.21), wear=[dict(type="glasses", color="#33406a")])
gran = person("Grandpa", "#ecc19c", ("balding", "#e9e6e0"), ("vyshyvanka", "#fbf4e6"), ("trousers", "#6a5a4a"), face=dict(extras=["moustache", "wrinkles"]), wear=[dict(type="hat", color="#d9b45a")])
baker = person("Baker", "#f3c9a4", ("bun", "#5a3524"), ("dress", "#c65b86"), ("skirt", "#c65b86"), wear=[dict(type="apron", color="#fff3d6")])
CREW = (big, olia, dan)
NAMES = ("big", "olia", "dan")
TINTS = ("#e3a72f", "#5a9a4e", "#d8493a")


# ---------- things ----------
def the_bell(m, place, R=None, s=1.0, tongue=0.0):
    """The big golden bell; the place is the middle of its crown, it hangs down from there. 2.35 high."""
    k = Kit(m, place, s=s, R=R)
    k.turn(0, -2.25, 0, [1.02, 1.22, 1.24, 1.16, 1.02, 0.86, 0.76, 0.7, 0.66, 0.6, 0.42, 0.2, 0.001], [0, 0.02, 0.1, 0.24, 0.42, 0.75, 1.1, 1.4, 1.62, 1.8, 1.97, 2.05, 2.06], BRASS, SHINY, n=45)
    k.turn(0, -2.25, 0, [0.001, 0.62, 0.8, 1.02], [1.7, 1.4, 0.6, 0.0], "#7a5220", n=33)
    for y, r, w in ((0.3, 1.13, 0.035), (0.42, 1.03, 0.022), (1.36, 0.725, 0.026), (1.5, 0.7, 0.026)):
        k.path([(r * cos(a), -2.25 + y, r * sin(a)) for a in np.linspace(0, 2 * pi, 41)], w, "#f6cf6a", SHINY, n=7)
    for i in range(12):                                       # a wreath of leaves and berries
        a = i * pi / 6
        k.ball(0.83 * cos(a), -1.36, 0.83 * sin(a), (0.075, 0.13, 0.075), "#f6cf6a", SHINY, n=9, rows=7)
        k.ball(0.84 * cos(a + 0.26), -1.42, 0.84 * sin(a + 0.26), 0.05, "#fbe09a", SHINY, n=9, rows=7)
    for a in (0, pi / 2):                                     # the crown it hangs on
        k.path([(0.2 * cos(b) * cos(a), -0.2 + 0.24 * sin(b), 0.2 * cos(b) * sin(a)) for b in np.linspace(0, pi, 13)], 0.06, "#c98f2c", SHINY, n=8)
    q = roll(tongue)
    k.rod((0, -0.7, 0), tuple(V(0, -0.7, 0) + q @ V(0, -1.45, 0)), 0.05, INK, n=8)
    k.ball(*(V(0, -0.7, 0) + q @ V(0, -1.55, 0)), 0.17, INK, SHINY, n=15, rows=11)


def wheel(k, x, y, z, turn, r=0.8, colour="#c9503a"):
    a = np.linspace(0, 2 * pi, 33)
    k.path([(x + r * cos(b), y + r * sin(b), z) for b in a], 0.075, colour, n=9)
    k.path([(x + (r + 0.07) * cos(b), y + (r + 0.07) * sin(b), z) for b in a], 0.035, INK, n=6)
    k.turn(x, y, z, [0.001, 0.17, 0.2, 0.17, 0.001], [-0.15, -0.15, 0, 0.15, 0.15], GOLD, R=tilt(pi / 2), n=17)
    for i in range(10):
        b = i * pi / 5 + turn
        k.rod((x + 0.14 * cos(b), y + 0.14 * sin(b), z), (x + r * cos(b), y + r * sin(b), z), 0.042, shade(colour, 0.12), n=7)


BED = 1.2


def wagon(m, place, R, rolled, seat=False):
    """The wagon along X with the bell on it. seat: the boss's armchair, his parasol and suitcases; otherwise a barrel of water and bundles."""
    k = Kit(m, place, R=R)
    for i in range(7):
        k.box(0, BED - 0.06, -0.92 + 0.307 * i, 5.0, 0.12, 0.29, shade(WOOD, 0.07 * (-1) ** i))
    for z in (-1.03, 1.03):
        k.box(0, BED + 0.08, z, 5.1, 0.3, 0.1, DARKWOOD)
        for x in np.linspace(-2.3, 2.3, 8):
            k.ball(x, BED + 0.1, z * 1.055, 0.04, STEEL, SHINY, n=9, rows=6)
    for x in (-2.52, 2.52):
        k.box(x, BED + 0.08, 0, 0.1, 0.3, 2.1, DARKWOOD)
    for x in (-1.55, 1.55):
        k.rod((x, 0.87, -1.4), (x, 0.87, 1.4), 0.08, INK, n=9)
        k.box(x, 1.02, 0, 0.3, 0.22, 1.8, DARKWOOD)
        for z in (-1.32, 1.32):
            wheel(k, x, 0.87, z, -rolled / 0.87)
    k.rod((2.5, 1.0, -0.6), (3.15, 1.05, 0), 0.06, DARKWOOD, n=9)
    k.rod((2.5, 1.0, 0.6), (3.15, 1.05, 0), 0.06, DARKWOOD, n=9)
    k.path([(3.2 + 0.12 * cos(a), 1.05, 0.12 * sin(a)) for a in np.linspace(0, 2 * pi, 15)], 0.035, STEEL, SHINY, n=7)
    for z in (-0.98, 0.98):                                   # the frame that carries the bell
        k.rod((-2.2, BED, z), (-1.15, BED + 2.95, z * 0.75), 0.085, DARKWOOD, n=9)
        k.rod((-0.1, BED, z), (-1.15, BED + 2.95, z * 0.75), 0.085, DARKWOOD, n=9)
    k.rod((-1.15, BED + 2.92, -0.95), (-1.15, BED + 2.92, 0.95), 0.11, WOOD, n=11)
    for z in (-0.95, 0.95):
        k.ball(-1.15, BED + 2.92, z, 0.14, GOLD, SHINY, n=11, rows=8)
    the_bell(m, k.at(-1.15, BED + 2.82, 0), R, 1.0)
    if seat:
        k.path([(0.55, BED + 0.4, -0.75), (0.55, BED + 3.6, -0.75)], 0.045, STEEL, SHINY, n=9)
        c = k.sub(0.75, BED + 3.35, -0.6)
        for i in range(10):                                   # the parasol
            a = np.linspace(i, i + 1, 5) * 2 * pi / 10
            u = np.linspace(0.001, 1, 7)[:, None]
            c.sheet(np.stack((1.45 * u * np.cos(a), 0.62 - 0.55 * u ** 2 + 0 * a, 1.45 * u * np.sin(a)), 2), (RED, CREAM)[i % 2], CLOTH)
            c.sheet(np.stack((1.45 * u * np.cos(a), 0.6 - 0.55 * u ** 2 + 0 * a, 1.45 * u * np.sin(a)), 2)[::-1], shade((RED, CREAM)[i % 2], -0.15), CLOTH)
        c.ball(0, 0.68, 0, 0.09, GOLD, SHINY, n=11, rows=8)
        P.sofa(m, k.at(SEAT[0], BED, 0), pi / 2, 0.82, colour="#a8323f", w=2.1, pillows=())
        k.soft(-2.25, BED + 0.55, 0.62, 0.45, 0.75, 0.7, "#8a4b2c", CLOTH, e=0.3)
        k.soft(-2.25, BED + 1.12, 0.6, 0.4, 0.4, 0.6, "#5b3f6e", CLOTH, e=0.3)
    else:
        P.barrel(m, k.at(0.75, BED, -0.35), 0.3, 0.72, fill="#7cc7e8")
        for i, (x, z, c) in enumerate(((1.75, -0.4, "#c9a46a"), (1.7, 0.45, "#5a9a4e"), (0.75, 0.6, "#d8493a"))):
            k.soft(x, BED + 0.27, z, 0.7, 0.5, 0.6, c, CLOTH, e=0.45)
            k.rod((x - 0.33, BED + 0.3, z), (x + 0.33, BED + 0.3, z), 0.03, CREAM, n=6)


SEAT = V(1.25, BED + 0.8, 0.05)                               # where the boss sits, inside the wagon


def mug(m, p, colour=RED):
    P.cup(m, p - V(0, 0.12, 0), 0.4, 1.0, colour=colour)


def jug(m, p, R):
    """The grip is at its handle."""
    k = Kit(m, p, R=R)
    k.turn(0.3, -0.42, 0, [0.001, 0.2, 0.27, 0.3, 0.26, 0.17, 0.15, 0.2, 0.17], [0, 0, 0.1, 0.28, 0.48, 0.64, 0.74, 0.84, 0.82], "#3f7fb8", SHINY, n=25)
    k.path([(0.31 + 0.285 * cos(a), -0.12, 0.285 * sin(a)) for a in np.linspace(0, 2 * pi, 21)], 0.022, CREAM, n=6)
    k.path([(0.12, 0.32, 0), (-0.06, 0.26, 0), (-0.05, 0.0, 0), (0.07, -0.12, 0)], 0.045, "#2f659a", SHINY, n=8, bend=True)
    k.rod((0.45, 0.4, 0), (0.56, 0.44, 0), 0.05, "#3f7fb8", SHINY, n=8)


def lemonade(m, p, R, full):
    k = Kit(m, p, R=R)
    k.turn(0, -0.3, 0, [0.001, 0.2, 0.21, 0.27, 0.25, 0.19], [0, 0, 0.03, 0.8, 0.8, 0.05], "#dff1f5", GLASS, n=25)
    if full > 0.03:
        k.turn(0, -0.29, 0, [0.001, 0.215, 0.22 + 0.06 * full, 0.001], [0, 0, 0.74 * full, 0.74 * full], "#ffc21f", n=25)
    k.path([(0.05, -0.2, 0), (0.1, 0.62, 0), (0.0, 0.82, 0.12)], 0.028, RED, n=7, bend=True)
    k.can(-0.2, 0.47, 0, 0.17, 0.04, "#ffe06a", n=17)


def cord(m, points, r=0.045):
    Kit(m, V(0, 0, 0)).path([tuple(p) for p in points], r, ROPE, CLOTH, n=8, bend=True)


def belfry(m, o, s=1.0, bell=False):
    """Four posts, a deck, a shingled roof with a ball on top."""
    k = Kit(m, o, s=s)
    for i in range(3):
        k.soft(0, 0.12 + 0.2 * i, 0, 6.4 - 0.7 * i, 0.24, 5.0 - 0.6 * i, shade("#a8a4ae", 0.06 * i), e=0.15)
    for x in (-1, 1):
        for z in (-1, 1):
            k.rod((2.35 * x, 0.6, 1.6 * z), (1.75 * x, 7.3, 1.3 * z), 0.17, DARKWOOD, n=13)
            k.rod((1.95 * x, 5.2, 1.36 * z), (0.7 * x, 7.1, 1.3 * z), 0.08, WOOD, n=9)
            k.ball(2.35 * x, 0.65, 1.6 * z, 0.28, "#8f8c98", n=13, rows=9)
    for z in (-1.3, 1.3):
        k.rod((-2.2, 7.25, z), (2.2, 7.25, z), 0.15, WOOD, n=11)
    for x in (-1.75, 0.0, 1.75):
        k.rod((x, 7.25, -1.6), (x, 7.25, 1.6), 0.13, WOOD, n=11)
    for side in range(4):                                     # the roof: rows of shingles
        g = k.sub(0, 7.4, 0, side * pi / 2)
        a, d = (2.9, 2.2) if side % 2 == 0 else (2.2, 2.9)
        for j in range(7):
            u, v = j / 7, (j + 1) / 7
            w = a * (1 - u) + 0.12
            n = max(1, round(2 * w / 0.42))
            for i in range(n):
                x0, x1 = -w + 2 * w * i / n, -w + 2 * w * (i + 1) / n
                k2 = (1 - v) * a / max(w, 0.01)
                g.sheet([[(x0, 2.5 * u - 0.06, d * (1 - u) + 0.1), (x1, 2.5 * u - 0.06, d * (1 - u) + 0.1)], [(x0 * k2, 2.5 * v, d * (1 - v)), (x1 * k2, 2.5 * v, d * (1 - v))]], shade("#b5472f", 0.1 * ((3 * i + 5 * j + side) % 3) - 0.1))
    k.rod((0, 9.8, 0), (0, 10.5, 0), 0.05, GOLD, SHINY, n=9)
    k.ball(0, 10.2, 0, 0.2, GOLD, SHINY, n=17, rows=11)
    if bell:
        the_bell(m, k.at(0, 7.1, 0), None, s)


# ---------- the world ----------
AUTUMN = ("#e8902e", "#d9582e", "#f0b93a", "#c9452f", "#a9a63c")


def hills(x, z):
    return 0.2 * np.maximum(0, -z - 11) * (0.75 + 0.4 * np.sin(x * 0.055 + 1)) + 0.05 * np.maximum(0, -z - 7)


def world(m):
    k, g = Kit(m, START), np.random.default_rng(5)
    places.ground(m, "grass", 260, 130, V(33, 0, -40), hills, step=2.2)
    places.ground(m, "dirt", 220, 6.4, V(33, 0.012, 0), step=1.0)
    for z in (-0.95, 1.25):                                   # the ruts of older wagons
        k.sheet([[(x, 0.022, z + dz + 0.06 * sin(0.7 * x)) for x in np.linspace(-30, 100, 90)] for dz in (0.18, -0.18)], "#7d5a3c", CLOTH)
    places.litter(k.sub(33, 0, 0), "autumn", 2, 900, x=62, z=(-9, 7), stones=170, edge=(-3.3, 3.4))
    for i, o in enumerate((START + V(4, 0, 0), HALT, RUT)):
        places.lawn(k.sub(o[0], 0, 0), [(0, 0, 60, 6.6)], 900, x=15, z=(-11, 6.5), seed=i)
        P.fence(m, o + V(-5.0, 0, -5.6), w=9, kind="wattle")
        P.fence(m, o + V(6.5, 0, -5.9), w=8, kind="wattle")
        P.rock(m, o + V(-7.2, 0, -4.6), 0.5, 0.8, seed=i)
        P.rock(m, o + V(9.6, 0, -4.4), 1.5, 0.6, seed=i + 7)
        P.flowers(m, o + V(1.0, 0, -4.7), n=16, w=4.0, seed=i)
        for j, (x, z, h) in enumerate(((-11, -9, 8), (-4.4, -12, 7), (3.4, -10.5, 8.5), (10.5, -9.5, 7.5), (16.5, -13, 9), (-17, -14, 9))):
            q = o + V(x + 1.3 * sin(5 * i + j), 0, z)
            P.tree(m, q + V(0, float(hills(q[0], q[2])), 0), h=h, colour=AUTUMN[(i * 2 + j) % 5], thick=0.4, seed=7 * i + j)
        for j in range(5):
            q = o + V(-19 + 9.5 * j, 0, -19 - 3 * (j % 2))
            P.fir(m, q + V(0, float(hills(q[0], q[2])) - 0.2, 0), h=8 + 2 * (j % 3), thick=0.3, seed=j)
    q = HALT + V(-2.6, 0, -4.4)                               # the halt has one big old tree
    P.tree(m, q, h=10, colour="#e8902e", thick=0.7, seed=3)
    k.sub(RUT[0], 0, 0)
    puddle(k, RUT[0] + 4.6, 1.75, 2.4)
    puddle(k, RUT[0] + 1.6, 1.4, 1.5)
    square(m)


def puddle(k, x, z, r):
    a = np.linspace(0, 2 * pi, 29)
    q = r * (1 + 0.1 * np.sin(3 * a) + 0.07 * np.sin(5 * a + 1))
    k.sheet([[(x + s * c * cos(u), 0.03, z + 0.5 * s * c * sin(u)) for u, c in zip(a, q)] for s in (1.15, 0.86)], MUD, CLOTH)
    k.sheet([[(x + s * c * cos(u), 0.032, z + 0.5 * s * c * sin(u)) for u, c in zip(a, q)] for s in (0.87, 0.01)], shade(MUD, -0.18), SHINY)
    for i in range(14):
        b = 0.45 * i
        k.soft(x + 1.05 * r * cos(b), 0.04, z + 0.52 * r * sin(b), 0.3, 0.13, 0.22, shade(MUD, 0.08 * (i % 3) - 0.1), e=0.8, n=9, rows=6)


def square(m):
    """The village on the hill: cobbles, the belfry, huts, bunting."""
    k = Kit(m, C)
    places.ground(m, "grass", 180, 120, k.at(0, -0.02, -40), lambda x, z: -0.1 * np.maximum(0, -z - 16), step=2.4)
    places.ground(m, "cobble", 30, 17, k.at(0, 0.01, -1.5), step=1.2)
    belfry(m, k.at(0, 0, -3.4))
    P.hut(m, k.at(-10.5, 0, -9.5), 0.45)
    P.hut(m, k.at(10.8, 0, -9.8), -0.45, roof="#c9a05a", trim=RED)
    P.hut(m, k.at(-19, -0.3, -17), 0.3, roof="#c9a05a")
    P.hut(m, k.at(19.5, -0.3, -18), -0.2)
    P.haystack(m, k.at(-6.4, 0, -7.6), 0.3, 0.7)
    P.barrel(m, k.at(6.3, 0, -5.0), 0.2, 0.9, fill="#d4552e")
    P.crate(m, k.at(7.6, 0, -4.7), 0.2, 0.9)
    for i, (x, z) in enumerate(((-6.5, -3.4), (6.0, -7.4), (-14, -5), (14, -5.5))):
        P.tree(m, k.at(x * 1.25, 0, z - 6), h=7.5, colour=AUTUMN[i], thick=0.4, seed=i)
    for i in range(3):
        P.sack(m, k.at(-4.9 + 0.75 * i, 0, -2.2 - 0.5 * (i % 2)), 0.4 * i, 1.0, colour=("#d3b27c", "#c9a46a")[i % 2])
    places.litter(k, "autumn", 9, 380, x=15, z=(-7, 7), stones=30)
    places.lawn(k, [(0, -1.5, 30, 17)], 700, x=24, z=(-16, 9))
    for side in (-1, 1):                                      # bunting from the belfry to the huts
        a, b = V(1.9 * side, 6.9, -2.0), V(10.5 * side, 4.8, -6.4)
        pts = [lerp(a, b, u) - V(0, 1.1 * 4 * u * (1 - u), 0) for u in np.linspace(0, 1, 17)]
        k.path([tuple(p) for p in pts], 0.02, CREAM, n=5)
        for i, p in enumerate(pts[1:-1]):
            q = p + V(0.0, -0.02, 0.02)
            k.sheet([[tuple(q + V(-0.2, 0, 0)), tuple(q + V(0.2, 0, 0))], [tuple(q + V(-0.01, -0.5, 0.05)), tuple(q + V(0.01, -0.5, 0.05))]], (RED, GOLD, TEAL, "#f6efe2")[i % 4], CLOTH)


# ---------- moves ----------
E = rot(pi / 2)                                               # everybody on the rope looks along X


def tread(base, gone, stride=0.9, first=0.0):
    """Feet of one who has walked `gone` along X from the base."""
    return steps(gone / stride + first, lambda j, d: base + E @ V(0.17 * d, 0, (j + 0.5 - first) * stride), contact=1.0)


def haul(m, t, spec, base, gone, id, first=0.0, lean=0.3, strain=0.0, hands=None, **kw):
    """Pulls the rope along X; standing still when `gone` does not change."""
    o = base + V(gone, 0, 0)
    pull = strain * 0.09 * sin(7.5 * t + 3 * first)
    s = 1 if base[2] > 0 else -1
    if hands is None:
        hands = [o + V(0.62 + pull, 1.52, 0.1 * s + 0.08), o + V(0.3 + pull, 1.4, 0.12 * s - 0.06)]
    phase = gone / 0.9 + first
    pose(m, t, spec, o, pi / 2, feet=tread(base, gone, first=first), hands=hands, lean=lean, bob=0.06 * sin(phase * pi) ** 2, id=id, **kw)
    return (hands[0] + hands[1]) / 2


def soles(route, t):
    """The feet of one who goes along a route, also before its start and after its end."""
    def at(j, d):
        q, a = route.place((j + 0.5) * route.stride)
        return q + rot(a) @ V(0.17 * d, 0, 0)
    return steps(route.phase(t), at, heading=lambda j: route.place((j + 0.5) * route.stride)[1], contact=1.0)


def seated(m, t, spec, seat, floor, yaw, **kw):
    """Sits with the feet on a floor that is not the ground."""
    b, R = measure(spec), rot(yaw)
    o = V(seat[0], floor, seat[2])
    feet = [(o + R @ V(0.24 * d, 0, 0.92 * b.thigh + 0.22), None) for d in (-1, 1)]
    return pose(m, t, spec, o, yaw, feet=feet, bob=(seat[1] - floor + 0.17 * b.width - b.hip) / b.size, **kw)


def tumble(m, t, spec, spot, yaw, up, hop=0.0, **kw):
    """Dan between sitting in the mud (up 0) and standing (up 1); the feet do not move."""
    b, R = measure(spec), rot(yaw)
    ahead = 0.92 * b.thigh + 0.38 * b.shin
    feet = [(spot + R @ V(0.24 * d, 0, ahead), 0, R) for d in (-1, 1)]
    o = lerp(spot, spot + R @ V(0, 0, ahead - 0.06), up) + V(0, hop, 0)
    bob = (0.2 + 0.17 * b.width - b.hip) / b.size * (1 - up)
    pose(m, t, spec, o, yaw, feet=feet, bob=bob, **kw)
    return o


def horn(m, hand, yaw, tip=0.0, s=0.9):
    P.megaphone(m, hand, yaw, s)


def shout(m, p, d, t, power=1.0):
    """Arcs of sound in front of the megaphone."""
    k = Kit(m, V(0, 0, 0))
    side = np.cross(d, V(0, 1, 0))
    side /= np.linalg.norm(side)
    high = np.cross(side, d)
    for i in range(3):
        u = (1.9 * t + i / 3) % 1
        r, fade = 0.45 + 1.15 * u, power * min(1.0, 5 * u) * (1 - u)
        if fade > 0.1:
            k.path([tuple(p + r * (cos(a) * d + sin(a) * high)) for a in np.linspace(-0.62, 0.62, 13)], 0.055 * fade ** 0.7, "#ffd45e", GLOW, n=6)


PULL = ((4.5, 0.62), (6.1, 0.72), (7.7, -0.72))              # places of Bohdan, Olia and Dan on the rope, from the wagon
HEAD = (9.2, -0.45)                                           # the leader's


def rope_end(place, R=np.eye(3)):
    return place + R @ V(3.3, 1.05, 0)


def gone_up(t):
    return 0.85 * t + 0.04 * sin(5 * t)


def gone_low(t):
    return 1.35 * t


# ---------- the upper line: the boss ----------
def boss_seat(m, t, place, R, **kw):
    s = place + R @ SEAT
    seated(m, t, boss, s, float((place + R @ V(1.9, BED, 0))[1]), pi / 2 - kw.pop("aside", 0.0), id="boss", **kw)
    return s


def upper(m, t):
    if t < CUTS[0]:                                           # «Вперед!»
        weather(m, t, "clear")
        m.uniforms["storm"] = 0.0
        x = gone_up(t)
        o = START + V(x, 0.02 * abs(sin(4 * t)), 0)
        R = roll(0.008 * sin(6 * t))
        wagon(m, o, R, x, seat=True)
        yell = float(ease(0.5, 0.75, t) * (1 - ease(2.2, 2.4, t)) + ease(3.0, 3.2, t) * (1 - ease(4.6, 4.8, t)))
        s = o + SEAT
        mouth = s + V(0.92, 1.0, 0.42)
        hand = lerp(s + V(0.65, 0.55, 0.65), mouth, max(yell, float(ease(0.3, 0.6, t))))
        point = s + V(1.15, 1.25 + 0.16 * sin(9 * t) * yell, -0.55)
        boss_seat(m, t, o, R, aside=0.4, nod=0.05, lean=0.1 * yell, hands=[hand, point], expression=mood(t, [(0, "smug"), (0.5, "angry"), (2.4, "smug"), (3.05, "rage")]))
        horn(m, hand, -0.12)
        if yell > 0.1:
            shout(m, hand + V(0.75, 0.12, 0.05), V(0.99, -0.02, 0.12), t, yell)
        grips = [haul(m, t, spec, START + V(px, 0, pz), x, n, first=f, lean=0.42, strain=1.0, nod=0.12, turn=0.12 if pz < 0 else 0.0,
                      expression=mood(t, [(0, "determined"), (0.7 + 0.1 * i, "scared"), (1.6 + 0.2 * i, "sad")])) for i, (spec, n, (px, pz), f) in enumerate(zip(CREW, NAMES, PULL, (0.0, 0.7, 0.35)))]
        cord(m, [rope_end(o), *grips, grips[-1] + V(0.3, -0.25, 0.03), grips[-1] + V(0.36, -0.6, 0.06)])
        for i in range(2):
            EFFECTS["sweat"].draw(m, START + V(PULL[2 * i][0] + x + 0.35, 2.95 - 0.3 * i, PULL[2 * i][1]), t + 0.4 * i, s=0.8)
    elif t < CUTS[1]:                                         # «Спочатку — собі»
        weather(m, t, "clear")
        m.uniforms["storm"] = 0.0
        o, R = HALT, np.eye(3)
        wagon(m, o, R, 0.4, seat=True)
        s = o + SEAT
        full = float(way(t, (5.9, 1.0), (8.4, 0.0)))
        sip = float(ease(5.7, 6.1, t) * (1 - ease(8.5, 8.8, t)))
        over = float(ease(8.7, 9.1, t))
        glass = lerp(lerp(s + V(0.75, 0.75, 0.55), s + V(0.62, 0.72, 0.28), sip), s + V(1.0, 1.0, 0.75), over)
        G = roll(-2.6 * over) @ rot(0.4)
        away = 0.12 * sin(11 * t) * float(ease(8.9, 9.2, t))
        boss_seat(m, t, o, R, aside=0.75, nod=0.05 + 0.1 * sip, turn=0.12 - 0.1 * over, hands=[glass - V(0, 0.05, 0), s + V(0.35 + away, 0.75, -0.72)],
                  expression=mood(t, [(0, "smug"), (6.1, "happy"), (8.6, "smug")]))
        lemonade(m, glass, G, full)
        if over > 0.6:                                        # one last drop
            u = t - 9.0
            q = glass + V(0.35, -0.35, 0) - V(0, 4.0 * max(0.0, u) ** 2, 0)
            if q[1] > 0.1:
                Kit(m, q).ball(0, 0, 0, (0.055, 0.09, 0.055), "#ffcf3a", GLOW, n=11, rows=8)
        p = HALT + V(4.15, 0, 1.5)
        beg = float(way(t, (5.6, 0.0), (6.3, 1.0), (8.9, 1.0), (9.5, 0.0)))
        pose(m, t, dan, p, -pi / 2 + 0.95, turn=-0.25 * beg, nod=lerp(0.25, -0.24, beg), lean=0.05, hands=[lerp(p + V(-0.35, 1.0, 0.45), p + V(-0.7, 1.95 + 0.06 * sin(5 * t), 0.35), beg), p + V(0.35, 1.0, 0.5)],
             expression=mood(t, [(0, "sad"), (6.2, "surprised"), (9.2, "sad")]), id="dan")
        q = HALT + V(5.8, 0.42, -0.7)
        sit(m, t, olia, q, 0.55, legs=0.5, turn=-0.15, nod=0.18 + 0.05 * sin(3 * t), lean=0.22, hands=[q + V(-0.1, 0.35, 0.75), q + V(0.35, 0.4, 0.72)], expression=mood(t, [(0, "sad"), (7.6, "squint"), (9.2, "sad")]), id="olia")
        k = Kit(m, HALT)
        k.soft(5.8, 0.21, -0.75, 1.1, 0.42, 0.8, "#c9a46a", CLOTH, e=0.4)
        r = HALT + V(6.35, 0, -2.3)
        puff = 0.04 * sin(5 * t)
        pose(m, t, big, r, 0.45, nod=-0.1, lean=0.38 + puff, turn=-0.2, hands=[r + V(-0.1, 0.98, 0.62), r + V(0.52, 0.98, 0.4)], expression=mood(t, [(0, "sad"), (7.0, "squint")]), id="big")
        for i, h in enumerate((p + V(-0.2, 3.0, 0.3), r + V(0, 3.35, 0.3))):
            EFFECTS["sweat"].draw(m, h, t + 0.5 * i, s=0.8)
        cord(m, [rope_end(o), o + V(4.2, 0.2, 0.1), o + V(5.2, 0.06, 0.4), o + V(6.6, 0.06, 0.2), o + V(8.4, 0.06, 0.6)])
    elif t < CUTS[2]:                                         # «Хто винен?»
        weather(m, t, "wind", power=0.5)
        m.uniforms["storm"] = 0.18
        o, R = RUT + V(0, -0.1, 0), stuck(0.0)
        wagon(m, o, R, 0.9, seat=True)
        b = o + R @ V(2.2, BED, 0.45)
        rise = float(ease(10.9, 11.4, t))
        shake = 0.13 * sin(13 * t) * float(ease(11.6, 11.9, t))
        yaw = pi / 2 - 0.3
        point = b + lerp(V(0.55, 1.6, 0.35), V(1.15, 1.75 + 0.6 * shake, 0.42), rise)
        low = b + V(0.3, 1.12, -0.72)
        feet = [(p, None, q) for p, _, q in planted(boss, b, yaw)]
        pose(m, t, boss, b, yaw, feet=feet, lean=0.16 * rise + 0.03 * sin(13 * t) * rise, nod=0.12, turn=-0.4, hands=[point, low], expression=mood(t, [(0, "surprised"), (11.1, "rage")]), id="boss")
        aim = MIRE + V(0.2, 1.5, 0.2) - point                 # the pointing finger
        Kit(m, V(0, 0, 0)).rod(tuple(point), tuple(point + 0.3 * aim / np.linalg.norm(aim)), 0.045, "#1c1a22", n=9)
        horn(m, low, -0.45)
        if t > 11.5:
            EFFECTS["anger"].draw(m, b + V(0.75, 3.35, 0.2), t - 11.5, s=0.85)
        slip(m, t, up=0.0, face=[(0, "shock"), (11.6, "fear"), (13.6, "cry")], hands=None)
        for spec, n, (px, pz), face in ((big, "big", (6.9, -0.75), "sad"), (olia, "olia", (8.4, -0.5), "scared")):
            p = RUT + V(px, 0, pz)
            pose(m, t, spec, p, -0.55, turn=-0.35, nod=-0.06, hands=[p + V(-0.3, 1.45, 0.6), p + V(0.3, 1.45, 0.62)], expression=mood(t, [(0, "surprised"), (11.7, face)]), id=n)
        cord(m, [rope_end(o, R), o + V(5.0, 0.35, -0.3), RUT + V(6.6, 1.42, -0.12), RUT + V(7.4, 1.38, -0.05), RUT + V(8.1, 1.42, 0.1), RUT + V(8.75, 1.4, 0.1), RUT + V(9.2, 0.4, 0.2)])
    elif t < CUTS[3]:                                         # «Від боса йдуть»
        weather(m, t, [(0, "wind"), (16.3, "rain")], fade=1.2)
        m.uniforms["storm"] = float(way(t, (16.0, 0.25), (20.0, 0.62)))
        o, R = RUT + V(0, -0.1, 0), stuck(0.0)
        wagon(m, o, R, 0.9, seat=True)
        b = o + R @ V(2.2, BED, 0.4)
        last = float(ease(LAST + 0.3, LAST + 1.0, t))
        yaw = pi / 2 - 0.55
        feet = [(p, None, q) for p, _, q in planted(boss, b, yaw)]
        wave = 0.3 * sin(10 * t) * (1 - last)
        hand = lerp(b + V(0.62, 2.35, -0.3), b + V(0.7, 1.15, 0.1), last)
        pose(m, t, boss, b, yaw, feet=feet, lean=0.08, nod=0.04, turn=0.05, hands=[lerp(b + V(0.6 + 0.4 * wave, 2.75 + wave, 0.95), b + V(0.45, 1.1, 0.85), last), hand],
             expression=mood(t, [(0, "rage"), (LEAVE[1] + 0.4, "surprised"), (LEAVE[1] + 1.1, "rage"), (LAST + 0.5, "shock")]), id="boss")
        horn(m, hand, -0.4)
        if last < 0.4:
            shout(m, hand + V(0.72, 0.12, -0.2), V(0.9, -0.05, 0.38), t, 0.9 * (1 - last))
        grips = []
        for i, (spec, n, way_) in enumerate(zip(CREW, NAMES, GO)):
            p, y = way_.at(t)
            if t < way_.start_:                               # the rope drops first
                q = float(ease(way_.start_ - 0.55, way_.start_ - 0.25, t))
                g = [lerp(p + V(0.5, 1.5, -p[2] * 0.7 + 0.08), p + V(0.12, 0.95, 0.5), q), lerp(p + V(0.22, 1.4, -p[2] * 0.7 - 0.05), p + V(0.2, 0.95, -0.5), q)]
                pose(m, t, spec, p, y, feet=soles(way_, t), hands=g, lean=0.22 * (1 - q), nod=0.16 * (1 - q), turn=-0.35 * q, expression=mood(t, [(0, "sad"), (way_.start_ - 0.5, "determined")]), id=n)
                if q < 0.5:
                    grips.append((g[0] + g[1]) / 2)
            elif t < way_.start_ + 5.2:
                way_.walk(m, t, spec, nod=0.02, expression="determined" if i != 1 else "neutral", id=n)
        cord(m, [rope_end(o, R), *(grips or [o + V(4.4, 0.16, 0.1)]), *([V(grips[-1][0] + 0.5, 0.6, 0.1)] if grips else []), RUT + V(max(5.4, grips[-1][0] - RUT[0] + 0.8 if grips else 0), 0.07, 0.25), RUT + V(9.2, 0.07, 0.5)])
    else:                                                     # «Наказав — і лишився сам»
        weather(m, t, "rain", power=1.0)
        m.uniforms["storm"] = 0.62
        o, R = RUT + V(0, -0.13, 0), stuck(0.0)
        wagon(m, o, R, 0.9, seat=True)
        try_ = float(ease(24.6, 25.1, t) * (1 - ease(26.7, 27.2, t)))
        s = o + R @ SEAT
        hand = lerp(s + V(0.72, 0.35, 0.5), s + V(0.75, 1.2, 0.35), try_)
        boss_seat(m, t, o, R, aside=0.7, turn=float(way(t, (22.4, 0.3), (23.2, -0.25), (24.2, 0.1), (28, 0.1))), nod=float(way(t, (22, 0.0), (24.5, 0.0), (26.9, 0.0), (27.9, 0.26))), lean=float(way(t, (26.9, 0.0), (28.0, 0.16))),
                  hands=[hand, s + V(0.62, 0.32, -0.42)], expression=mood(t, [(0, "surprised"), (24.4, "determined"), (26.9, "sad")]))
        horn(m, hand, -0.5)
        if 25.1 < t < 26.4:
            shout(m, hand + V(0.7, 0.1, 0.3), V(0.85, 0, 0.5), t, 0.42 * (1 - (t - 25.1) / 1.4))
        cord(m, [rope_end(o, R), o + V(4.4, 0.16, 0.1), RUT + V(5.4, 0.07, 0.25), RUT + V(7.0, 0.07, -0.2), RUT + V(9.2, 0.07, 0.5)])


def stuck(out):
    """The wagon leans into the hole with its near front wheel; out 1: it stands straight again."""
    return roll(-0.05 * (1 - out)) @ tilt(0.075 * (1 - out))


def go(i):
    px, pz = PULL[i]
    r = Route([(RUT[0] + px, pz), (RUT[0] + px + 2.4, pz + 1.0), (RUT[0] + 17, 3.4 + 0.5 * i)], start=LEAVE[i], pace=2.5)
    r.start_ = LEAVE[i]
    return r


GO = [go(i) for i in range(3)]
MIRE = RUT + V(4.7, 0, 1.15)                                  # where Dan sits down


def slip(m, t, up, face, hands, yaw=0.45, **kw):
    """Dan falls into the mud at SLIP and stays there while up is 0."""
    fall = float(ease(SLIP - 0.2, SLIP + 0.14, t)) if t < 11.5 else 1.0
    lift = up if t > 11.5 else 1 - fall
    after = max(0.0, t - SLIP - 0.14)
    b, hop = MIRE, 0.09 * float(np.exp(-5 * after)) * abs(sin(11 * after)) * (1 - up)
    if hands is None:
        fly = float(ease(SLIP + 0.3, SLIP + 0.9, t))
        hands = [lerp(b + V(-0.85, 1.9, 0.3), b + V(-0.6, 0.35, 0.1), fly), lerp(b + V(0.9, 1.9, 0.4), b + V(0.62, 0.3, -0.05), fly)]
    o = tumble(m, t, dan, b, yaw, lift, hop=hop, hands=hands, expression=mood(t, face), id="dan", **{"nod": -0.06, **kw})
    if SLIP < t < SLIP + 1.0:
        EFFECTS["splash"].draw(m, MIRE + V(0.1, 0.05, 0.3), t - SLIP, s=0.75, colour="#8a6547")
    return o


# ---------- the lower line: the leader ----------
HELP = Route([(RUT[0] + 9.4, 0.2), (RUT[0] + 7.45, 2.35), (RUT[0] + 6.35, 2.3)], start=10.6, pace=2.6)
JOIN = [Route([(RUT[0] + 17.0 + 1.5 * i, 2.6 - 4.2 * i), (RUT[0] + 8.3 + 1.5 * i, 0.4 - 1.2 * i)], start=16.2, pace=3.2) for i in range(2)]


def cheerer(m, t, spec, p, yaw, id, phase=0.0, up=1.0, face="joy", both=True, **kw):
    """Arms up, on the toes."""
    R = rot(yaw)
    y = 2.75 + 0.22 * sin(9 * t + phase)
    rest = [p + R @ V(0.4 * d, 1.15, 0.45) for d in (-1, 1)]
    high = [p + R @ V(0.75 * d, y - 0.1 * d, 0.3) for d in (-1, 1)]
    hands = [lerp(rest[0], high[0], up if both else 0.0), lerp(rest[1], high[1], up)]
    pose(m, t, spec, p, yaw, feet=planted(spec, p, yaw), hands=hands, bob=0.03 * abs(sin(4.5 * t + phase)) * up, expression=face, id=id, **kw)


def swing(t):
    """The angle of the ringing bell."""
    return 0.5 * float(ease(22.0, 22.9, t)) * sin(2 * pi * (t - RINGS[0]) / (2 * (RINGS[1] - RINGS[0])) + pi / 2)


def lower(m, t):
    if t < CUTS[0]:                                           # «Ходімо!»
        weather(m, t, "clear")
        m.uniforms["storm"] = 0.0
        x = gone_low(t)
        o = START + V(x, 0.02 * abs(sin(5 * t)), 0)
        wagon(m, o, roll(0.008 * sin(6 * t)), x)
        grips = [haul(m, t, spec, START + V(px, 0, pz), x, n, first=f, lean=0.24, strain=0.4, nod=-0.05,
                      expression=mood(t, [(0, "determined"), (1.2 + 0.15 * i, "smile"), (2.3 + 0.15 * i, "happy")])) for i, (spec, n, (px, pz), f) in enumerate(zip(CREW, NAMES, PULL, (0.0, 0.7, 0.35)))]
        p = START + V(HEAD[0] + x, 0, HEAD[1])
        call = float(ease(0.35, 0.7, t) * (1 - ease(2.5, 2.9, t)))
        beck = 0.22 * sin(8 * t) * call
        hands = [lerp(p + V(0.55, 1.52, 0.5), p + V(-0.1 + beck, 2.75 - 0.5 * beck, 1.05), call), p + V(0.28, 1.42, 0.42)]
        haul(m, t, lead, START + V(HEAD[0], 0, HEAD[1]), x, "lead", first=0.5, lean=0.26 - 0.12 * call, hands=hands, turn=-1.0 * call - 0.15, nod=0.02, expression=mood(t, [(0, "determined"), (0.4, "joy"), (2.8, "smile")]))
        cord(m, [rope_end(o), *grips, hands[1], hands[1] + V(0.25, -0.2, 0.03), hands[1] + V(0.3, -0.6, 0.06)])
    elif t < CUTS[1]:                                         # «Спочатку — людям»
        weather(m, t, "clear")
        m.uniforms["storm"] = 0.0
        o = HALT
        wagon(m, o, np.eye(3), 0.4)
        p, l = HALT + V(4.15, 0, 1.5), HALT + V(5.75, 0, 1.65)
        pour = float(ease(6.0, 6.35, t) * (1 - ease(7.7, 8.0, t)))
        drink = float(ease(8.05, 8.45, t) * (1 - ease(9.7, 10.0, t)))
        cup = lerp(p + V(0.72, 1.45, 0.42), p + V(0.38, 2.28, 0.68), drink)
        pose(m, t, dan, p, 0.62, turn=0.2 * (1 - drink), nod=0.1 * (1 - drink) - 0.2 * drink, hands=[p + V(0.1, 1.2, 0.68) if drink < 0.1 else lerp(p + V(0.1, 1.2, 0.68), p + V(0.05, 2.1, 0.72), drink), cup], expression=mood(t, [(0, "surprised"), (6.4, "happy"), (8.1, "smile"), (9.8, "joy")]), id="dan")
        mug(m, cup + V(0, 0.12, 0.02), "#d8493a")
        own = float(ease(8.7, 9.2, t))                        # his own cup comes last
        grip = lerp(p + V(1.42, 1.95 + 0.1 * pour, 0.35), l + V(-0.55, 1.25, 0.5), own)
        J = rot(pi) @ roll(-0.85 * pour)
        mine = lerp(l + V(0.5, 1.15, 0.45), l + V(0.28, 2.3, 0.66), float(ease(9.3, 9.7, t)))
        pose(m, t, lead, l, -0.55, turn=-0.25 * (1 - own) + 0.3 * own, nod=0.1 * (1 - own) - 0.04 * own, hands=[grip, mine], expression=mood(t, [(0, "smile"), (6.5, "happy"), (9.4, "smile")]), id="lead")
        jug(m, grip, J)
        if own > 0.3:
            mug(m, mine + V(0, 0.12, 0.02), TEAL)
        if 0.6 < pour:                                        # the water runs into the cup
            tip = grip + J @ V(0.58, 0.44, 0)
            Kit(m, V(0, 0, 0)).path([tuple(tip), tuple(lerp(tip, cup + V(0, 0.25, 0.02), 0.5) + V(-0.05, 0.1, 0)), tuple(cup + V(0, 0.16, 0.02))], 0.04, "#8fd6f2", GLOW, n=7, bend=True)
        q = HALT + V(7.35, 0.42, -0.45)
        gulp = float(ease(6.6, 7.0, t) * (1 - ease(8.2, 8.6, t)))
        c = lerp(q + V(-0.05, 0.75, 0.75), q + V(0.12, 1.12, 0.62), gulp)
        sit(m, t, olia, q, -0.1, legs=0.5, turn=-0.25, nod=0.05 - 0.1 * gulp, lean=0.05, hands=[c, q + V(0.45, 0.55, 0.6)], expression=mood(t, [(0, "smile"), (8.6, "happy")]), id="olia")
        mug(m, c + V(0, 0.12, 0.02), "#5a9a4e")
        Kit(m, HALT).soft(7.35, 0.21, -0.5, 1.1, 0.42, 0.8, "#c9a46a", CLOTH, e=0.4)
        r = HALT + V(2.9, 0, 2.3)
        toast = float(ease(5.9, 6.3, t) * (1 - ease(7.6, 8.0, t)))
        c = lerp(r + V(0.5, 1.45, 0.6), r + V(0.22, 2.35, 0.76), toast)
        pose(m, t, big, r + V(-0.5, 0, -0.35), 0.6, turn=0.15, nod=0.04 - 0.14 * toast, hands=[r + V(-0.9, 1.05, 0.35), c + V(-0.5, 0, -0.35)], expression=mood(t, [(0, "happy"), (8.2, "joy")]), id="big")
        mug(m, c + V(-0.5, 0.12, -0.33), GOLD)
        cord(m, [rope_end(o), o + V(4.2, 0.2, 0.1), o + V(5.2, 0.06, -0.4), o + V(6.6, 0.06, -0.9), o + V(8.6, 0.06, -0.6)])
    elif t < CUTS[2]:                                         # «Як допомогти?»
        weather(m, t, "wind", power=0.5)
        m.uniforms["storm"] = 0.16
        o, R = RUT + V(0, -0.1, 0), stuck(0.0)
        wagon(m, o, R, 0.9)
        up = float(ease(12.75, 13.55, t))
        take = float(ease(12.05, 12.45, t))
        let = float(ease(13.8, 14.2, t))
        at, yaw = HELP.at(t)
        there = float(ease(HELP.end, HELP.end + 0.35, t))
        clasp = lerp(MIRE + V(1.05, 1.3, 1.05), MIRE + V(1.05, 1.45, 1.05), up)
        side = MIRE + V(0.62, 0.3, -0.05)
        hand = lerp(lerp(side, clasp - V(0.05, 0.02, 0), take), MIRE + V(0.95, 1.05, 1.1), let)
        slip(m, t, up=up, face=[(0, "shock"), (11.2, "sad"), (12.2, "surprised"), (13.2, "happy"), (14.6, "joy")], hands=None if t < SLIP + 0.9 else [lerp(MIRE + V(-0.6, 0.35, 0.1), MIRE + V(-0.25, 1.15, 0.95), up), hand], turn=0.25 * take * (1 - let), lean=0.16 * float(ease(12.5, 12.9, t) * (1 - ease(13.2, 13.7, t))))
        pat = float(ease(14.2, 14.6, t))
        if there < 1e-3:
            HELP.walk(m, t, lead, expression="surprised", id="lead")
        else:
            y = lerp(yaw, -pi / 2 + 0.75, there)
            pull = float(ease(12.6, 13.1, t) * (1 - ease(13.4, 13.9, t)))
            feet = soles(HELP, t)
            reach = float(ease(HELP.end + 0.1, HELP.end + 0.5, t))
            rest = at + V(-0.45, 1.15, 0.45)
            h = lerp(lerp(rest, clasp, reach), lerp(rest, MIRE + V(0.72, 1.98 + 0.06 * abs(sin(6 * t)), 0.72), pat), let)
            pose(m, t, lead, at, float(y), feet=feet, lean=0.26 * reach * (1 - up) - 0.12 * pull, nod=0.12 * reach * (1 - up), turn=0.12,
                 hands=[at + V(0.0, 1.1, 0.65), h], expression=mood(t, [(0, "surprised"), (11.9, "smile"), (13.4, "happy")]), id="lead")
        for spec, n, (px, pz), when in ((big, "big", (3.55, 2.6), 0.0), (olia, "olia", (8.4, -0.5), 0.2)):
            p = RUT + V(px, 0, pz)
            glad = float(ease(13.6 + when, 14.0 + when, t))
            if n == "big":                                    # he looks at the wheel, then lifts a thumb
                pose(m, t, spec, RUT + V(3.0, 0, -1.9), 0.75, turn=0.1, nod=0.0, hands=[RUT + V(3.0, 1.2, -1.25), RUT + V(3.75, lerp(1.2, 2.3, glad), -1.45)], expression=mood(t, [(0, "surprised"), (12.4, "smile"), (13.6, "happy")]), id=n)
            else:
                pose(m, t, spec, p, -0.55, turn=-0.2, nod=0.0, hands=[p + V(-0.3, lerp(1.45, 1.65, glad), 0.6), p + V(0.2, lerp(1.45, 1.65, glad), 0.62)], expression=mood(t, [(0, "surprised"), (12.6, "smile"), (13.8, "joy")]), id=n)
        cord(m, [rope_end(o, R), o + V(5.0, 0.35, -0.5), RUT + V(6.4, 0.1, -0.5), RUT + V(8.0, 0.07, 0.3), RUT + V(9.6, 0.07, 0.2)])
    elif t < CUTS[3]:                                         # «За лідером ідуть»
        weather(m, t, [(0, "rain"), (FREE + 0.05, "clear")], fade=0.9)
        out = float(ease(FREE, FREE + 0.45, t))
        m.uniforms["storm"] = float(way(t, (16.0, 0.5), (FREE, 0.52), (FREE + 0.9, 0.12)))
        m.uniforms["dawn"] = 0.55 * float(ease(FREE + 0.1, FREE + 1.2, t))
        go_ = 0.0 if t < FREE else 1.75 * (t - FREE) * float(ease(FREE - 0.1, FREE + 0.8, t))
        heave = max(0.0, sin(2 * pi * (t - 16.35) / 1.2)) * (1 - out)
        dx = go_ + 0.12 * heave
        o, R = RUT + V(dx, -0.1 * (1 - out) + 0.03 * heave, 0), stuck(max(out, 0.35 * heave))
        wagon(m, o, R, 0.9 + dx)
        glad = [(0, "determined"), (FREE + 0.1, "surprised"), (FREE + 0.5, "joy")]
        lean = 0.3 + 0.13 * heave - 0.14 * out
        for spec, n, base, f, grip in ((lead, "lead", V(-0.62, 0, 2.25), 0.2, (0.85, 1.25, 1.42)), (big, "big", V(-3.75, 0, 0.45), 0.6, (-2.62, 1.45, 0.6))):
            p = RUT + base + V(go_, 0, 0)
            g = RUT + V(*grip) + V(dx, 0.0, 0)
            a = [g + V(0, 0.08, -0.3), g + V(0, -0.05, 0.12)] if n == "big" else [g + V(0.0, 0.2, 0.05), g + V(-0.12, -0.18, 0.0)]
            if n == "lead" and out > 0:                       # lets the wheel go and waves everybody on
                a[0] = lerp(a[0], p + V(0.3, 2.85 + 0.15 * sin(9 * t), 0.75), out)
                a[1] = lerp(a[1], p + V(0.35, 1.2, 0.35), out)
            pose(m, t, spec, p, pi / 2, feet=tread(RUT + base, go_, first=f), hands=a, lean=lean + 0.08 * (1 - out), nod=-0.1 * out, turn=-0.5 * out if n == "lead" else -0.2, bob=-0.07 * (1 - out), expression=mood(t, glad), id=n)
        grips = []
        for spec, n, (px, pz), f in ((olia, "olia", (4.5, 0.62), 0.3), (dan, "dan", (6.1, -0.62), 0.7)):
            grips.append(haul(m, t, spec, RUT + V(px, 0, pz), go_, n, first=f, lean=lean - 0.42 * (1 - out) if False else lean, strain=1 - out, nod=0.05 - 0.1 * out, expression=mood(t, glad)))
        for i, (spec, n) in enumerate(((gran, "gran"), (baker, "baker"))):   # people of the village run up and take the rope
            r = JOIN[i]
            p, y = r.at(t)
            if t < r.end:
                r.walk(m, t, spec, expression="joy", id=n)
            else:
                turn_ = float(ease(r.end, r.end + 0.45, t))
                hold = float(ease(r.end + 0.1, r.end + 0.5, t))
                q = p + V(go_, 0, 0)
                z = -p[2] * 0.8
                a = [lerp(q + V(-0.4, 1.1, 0.5), q + V(0.55, 1.5, z), hold), lerp(q + V(-0.3, 1.1, -0.4), q + V(0.25, 1.4, z), hold)]
                yaw_ = float(lerp(y, pi / 2, turn_) if y > 0 else lerp(y, -3 * pi / 2, turn_))
                pose(m, t, spec, q, yaw_, feet=tread(p, go_) if turn_ > 0.99 else [(a_, None, rot(yaw_)) for a_, _ in tread(p, 0.0)], hands=a, lean=lean * hold, expression=mood(t, [(0, "happy"), (r.end + 0.3, "determined"), (FREE + 0.3, "joy")]), id=n)
                if hold > 0.5:
                    grips.append((a[0] + a[1]) / 2)
        end = grips[-1]
        cord(m, [rope_end(o, R), *grips, end + V(0.5, -0.6, 0.05), V(end[0] + 0.9, 0.07, end[2] + 0.1)])
        w = RUT + V(1.6, 0.1, 1.5)
        if FREE < t < FREE + 1.0:
            EFFECTS["splash"].draw(m, w, t - FREE, s=1.7, colour="#8a6547")
        for i in range(3):
            u = t - (16.65 + 1.2 * i)
            if 0 < u < 0.9 and t < FREE:
                EFFECTS["splash"].draw(m, w, u, s=0.6, colour="#8a6547")
    else:                                                     # «Повів — і дійшли разом»
        weather(m, t, "clear")
        m.uniforms["storm"] = 0.06
        m.uniforms["dawn"] = 0.85
        a = swing(t)
        top = C + V(0, 7.1, -3.4)
        the_bell(m, top, roll(a), 1.15, tongue=-0.9 * a)
        k = Kit(m, V(0, 0, 0))
        pull = 0.42 * sin(2 * pi * (t - RINGS[0]) / (2 * (RINGS[1] - RINGS[0])) + pi / 2) * float(ease(22.0, 22.9, t))
        arm = top + roll(a) @ V(0.95, 0.1, 0)
        k.rod(tuple(top), tuple(arm), 0.07, DARKWOOD, n=9)
        g = C + V(0.95, 2.25 + pull, 0.35)
        cord(m, [arm, C + V(0.95, 5.2, -2.0), g + V(0, 0.5, 0), g, g - V(0, 0.45, 0), C + V(0.95, 1.0, 0.45), C + V(1.15, 0.5, 0.55)])
        low = 0.5 - pull / 0.84
        glad = [(0, "happy"), (22.7, "joy"), (28.0, "happy")]
        p = C + V(1.3, 0, -0.3)                             # Dan rings; the two others help him
        pose(m, t, dan, p, 0.05, feet=planted(dan, p, 0.05), hands=[g + V(-0.06, -0.25, 0), g + V(0.06, 0.02, 0)], nod=-0.12, bob=-0.05 * low, expression=mood(t, [(0, "surprised"), (22.8, "joy")]), id="dan")
        for spec, n, x, y in ((big, "big", 2.6, -0.45), (olia, "olia", -0.35, 0.5)):
            p = C + V(x, 0, -0.1)
            s = 1 if x > 0.95 else -1
            up = float(ease(27.4, 27.9, t))
            free = lerp(p + V(0.45 * s, 1.15, 0.5), p + V(0.7 * s, 2.8 + 0.15 * sin(9 * t), 0.3), max(up, float(ease(23.0, 23.4, t)) if s > 0 else 0.0))
            hold = g + V(-0.08, 0.3, 0) if s < 0 else C + V(1.72, 2.02, 0.05)
            pose(m, t, spec, p, y, feet=planted(spec, p, y), hands=[hold, free] if s > 0 else [free, hold], nod=-0.06, bob=-0.03 * low, expression=mood(t, glad), id=n)
        p = C + V(-2.0, 0, 0.8)                             # the leader stands aside and claps
        clap = 0.2 * abs(sin(7.5 * t))
        toss = float(ease(26.4, 26.8, t))
        pose(m, t, lead, p, 0.42, feet=planted(lead, p, 0.42), turn=0.25 * (1 - toss), hands=[lerp(p + V(0.15 - clap, 1.75, 0.68), p + V(-0.75, 2.8 + 0.14 * sin(8 * t), 0.35), toss), lerp(p + V(0.35 + clap, 1.75, 0.6), p + V(0.75, 2.05, -0.1), toss)], expression=mood(t, [(0, "smile"), (22.9, "happy"), (26.5, "joy")]), id="lead")
        cheerer(m, t, gran, C + V(-3.75, 0, -0.15), 0.35, "gran", 1.0, both=False)
        cheerer(m, t, baker, C + V(3.95, 0, 0.15), -0.35, "baker", 2.2)
        EFFECTS["petals"].draw(m, C + V(0, 0, 0.5), t, area=8.0, height=8.5, n=70, colours=("#f0b93a", "#e8902e", "#d9582e"))
        for r0 in RINGS:                                      # the sound goes out in golden rings
            u = (t - r0) / 1.5
            if 0 < u < 1:
                q = top + V(0, -1.4, 0)
                k.path([tuple(q + V((1.6 + 5.5 * u) * cos(b), (1.6 + 5.5 * u) * sin(b), -0.6)) for b in np.linspace(0, 2 * pi, 49)], 0.075 * (1 - u) ** 1.3 + 0.002, "#ffe39a", GLOW, n=6)


def animate(m, t):
    name = m.shot if isinstance(m.shot, str) else m.shot.name
    s = next(s for s in shots if s.name == name)
    i = shots.index(s)
    end = shots[i + 1].start - 1e-4 if i + 1 < len(shots) else 2 * LEN
    t = min(max(t, s.start), end)
    upper(m, t) if name[0] == "u" else lower(m, t - LEN)


# ---------- cameras: only the middle half of each frame is seen ----------
def keys(base, shift, *rows):
    return [(t + shift, tuple(base + V(*e)), tuple(base + V(*a)), f) for t, e, a, f in rows]


def along(gone, shift, *rows):
    """The camera rides beside the wagon; dense keys, so that it keeps its even pace."""
    out = []
    for t in np.arange(-0.3, CUTS[0] + 0.31, 0.7):
        e, a, f = (way(t, *[(r[0], r[i]) for r in rows]) for i in (1, 2, 3))
        x = V(gone * t, 0, 0)
        out.append((t + shift, tuple(START + x + e), tuple(START + x + a), float(f)))
    return out


def shots_of(n, shift, r1, *rest):
    base = (HALT, RUT, RUT, C if n == "d" else RUT)
    mid = (START + V(6, 0, 0), HALT + V(4, 0, 0), RUT + V(4, 0, 0), RUT + V(3, 0, 0), C if n == "d" else RUT + V(2, 0, 0))
    out = [Shot(n + "1", shift, r1, light="side", shadow=(tuple(mid[0]), 14), sd=0.22, rim=0.2)]
    for i, (b, r) in enumerate(zip(base, rest)):
        out.append(Shot(f"{n}{i + 2}", shift + CUTS[i], keys(b, shift, *r), light="side", shadow=(tuple(mid[i + 1]), 14), sd=0.22, rim=0.2))
    return out


shots = [
    *shots_of("u", 0, along(0.85, 0, (0, (14.4, 3.2, 9.9), (4.1, 2.75, 0), 60), (5, (14.0, 3.1, 9.7), (4.2, 2.8, 0), 60)),
              ((4.7, (9.6, 3.0, 9.0), (4.1, 2.95, 0), 64), (7.6, (9.3, 3.0, 8.7), (4.0, 3.0, 0), 63), (10.8, (9.0, 3.0, 8.4), (3.9, 3.0, 0), 62)),
              ((10.2, (9.4, 2.7, 8.8), (4.6, 2.75, 0), 64), (13.0, (9.1, 2.7, 8.4), (4.4, 2.8, 0), 63), (16.3, (8.8, 2.7, 8.0), (4.2, 2.85, 0), 62)),
              ((15.7, (11.6, 2.9, 9.6), (4.7, 2.7, 0), 65), (19.0, (10.8, 2.9, 9.2), (4.1, 2.75, 0), 64), (22.3, (9.6, 2.9, 8.8), (3.2, 2.8, 0), 64)),
              ((21.7, (6.6, 3.0, 9.4), (1.6, 2.6, 0), 62), (26.0, (6.8, 3.2, 10.4), (1.7, 2.7, 0), 63), (30.3, (7.0, 3.5, 11.6), (1.8, 2.8, 0), 64))),
    *shots_of("d", LEN, along(1.35, LEN, (0, (16.8, 3.2, 9.6), (5.0, 2.55, 0), 60), (5, (16.6, 3.1, 9.4), (5.2, 2.55, 0), 60)),
              ((4.7, (6.4, 2.6, 9.9), (4.8, 2.35, 0.4), 62), (7.6, (6.3, 2.6, 9.6), (4.8, 2.4, 0.4), 62), (10.8, (6.2, 2.6, 9.3), (4.8, 2.45, 0.4), 62)),
              ((10.2, (7.6, 2.5, 10.4), (5.3, 2.3, 0), 60), (13.0, (7.4, 2.5, 10.0), (5.3, 2.35, 0), 60), (16.3, (7.2, 2.5, 9.6), (5.3, 2.4, 0), 60)),
              ((15.7, (17.3, 3.4, 10.7), (5.4, 2.6, 0), 63), (19.6, (17.3, 3.4, 10.6), (5.6, 2.65, 0), 63), (22.3, (20.8, 3.4, 11.2), (9.1, 2.75, 0), 63)),
              ((21.7, (0.3, 2.0, 8.6), (0.3, 4.0, -1.5), 72), (24.6, (0.2, 2.2, 10.6), (0.2, 4.5, -1.5), 76), (30.3, (0.0, 2.4, 12.4), (0.0, 4.8, -1.5), 77))),
]


# ---------- light over the render ----------
WARM, SUN = (1.0, 0.76, 0.36), (1.0, 0.86, 0.55)


def shine(frame, t):
    if t < LEN:
        if LEAVE[1] < t < LEAVE[1] + 0.35 or 23.4 < t < 23.75:
            L = Light(frame, shots, t)
            L.done(np.array((0.72, 0.86, 1.0)) * 0.3 * float(np.exp(-9 * (t - (LEAVE[1] if t < CUTS[3] else 23.4)))))
        return
    u = t - LEN
    if CUTS[2] <= u < CUTS[3] and u > FREE:
        k = float(ease(FREE, FREE + 1.3, u))
        L = Light(frame, shots, t)
        L.glow(RUT + V(-30, 24, -60), 26, WARM, 0.5 * k)
        L.rays(RUT + V(-30, 24, -60), SUN, 0.35 * k, n=9, turn=0.2 * u)
        L.done()
    elif u >= CUTS[3]:
        L = Light(frame, shots, t)
        sun = C + V(-46, 27, -90)
        L.glow(sun, 6.5, (1.0, 0.95, 0.76), 0.85)
        L.glow(sun, 30, WARM, 0.42)
        L.rays(sun, SUN, 0.35, n=11, turn=0.18 * u)
        for r0 in RINGS:
            if 0 <= u - r0 < 1.2:
                L.glow(C + V(0, 5.6, -3.4), 3.0, SUN, 0.5 * float(np.exp(-3.5 * (u - r0))))
        L.done()


# ---------- words on the picture ----------
NAME = dict(uk=("БОС", "ЛІДЕР"), en=("BOSS", "LEADER"))
SAY = dict(                                                   # from, to, upper line, lower line
    uk=((0.6, 4.7, "«Вперед!»", "«Ходімо!»"), (5.4, 10.2, "Спочатку — собі", "Спочатку — людям"), (11.3, 15.7, "«Хто винен?»", "«Як допомогти?»"),
        (16.6, 21.7, "Від боса йдуть", "За лідером ідуть"), (23.3, 99, "Наказав — і лишився сам", "Повів — і дійшли разом")),
    en=((0.6, 4.7, "“Go!”", "“Let’s go!”"), (5.4, 10.2, "Me first", "My team first"), (11.3, 15.7, "“Who’s to blame?”", "“How can I help?”"),
        (16.6, 21.7, "People leave a boss", "People follow a leader"), (23.3, 99, "Gave orders. Ended up alone.", "Led the way. Arrived together.")))


def little(frame, x, y, q, colour, size=1.0, pale=False):
    """A head and shoulders."""
    import cv2 as cv
    c = tuple(int(colour[i:i + 2], 16) for i in (5, 3, 1))
    for grow, col in ((5, (38, 28, 26) if not pale else (120, 112, 112)), (0, c)):
        cv.ellipse(frame, (round(x), round(y + 31 * q * size)), (round((20 * size + grow) * q), round((21 * size + grow) * q)), 0, 180, 360, col, -1, cv.LINE_AA)
        if grow:
            cv.rectangle(frame, (round(x - (20 * size + grow) * q), round(y + 31 * q * size)), (round(x + (20 * size + grow) * q), round(y + (31 * size + grow) * q)), col, -1, cv.LINE_AA)
        cv.circle(frame, (round(x), round(y - 7 * q * size)), round((14 * size + grow) * q), col, -1, cv.LINE_AA)


ASK = dict(en="Who would you follow?", uk="За ким пішли б ви?")       # the Shorts cut asks at both ends, so the loop closes


def fit(text, size, fill, room):
    """The line, made smaller when it is wider than the room."""
    im = line(text, size, fill)
    return im if im.shape[1] <= room else line(text, size * room / im.shape[1], fill)


def titles(frame, t, lang="uk"):
    """lang "shorts-en": the same words kept clear of the YouTube Shorts buttons (right 192 px, bottom 672 px)."""
    shorts, lang = lang.startswith("shorts-"), lang.split("-")[-1]
    H, W = frame.shape[:2]
    q, half = W / 1080, H // 2
    gold = float(ease(FREE, FREE + 0.4, t))
    frame[half - round(4 * q):half + round(4 * q)] = np.array((74, 190, 255), "f4") * gold + 255 * (1 - gold)
    dead = round(float(ease(LAST, LAST + 0.8, t)) * 8) / 8
    pale = tuple(round(v) for v in lerp(np.array((255, 255, 255)), np.array((168, 178, 205)), dead))
    top, low = line(NAME[lang][0], 50 * q, (30, 32, 48, 255), (*pale, 240)), line(NAME[lang][1], 50 * q, (46, 28, 8, 255), (255, 206, 84, 245))
    high, mid, low_y, room = (172, 468, 1172, 860) if shorts else (100, 540, 960 + 778, 1080)
    paste(frame, top, 42 * q, high * q, left=True)
    paste(frame, low, 42 * q, half + 96 * q, left=True)
    for i, c in enumerate(TINTS):                             # who is still with him
        x = 42 * q + top.shape[1] + (48 + 58 * i) * q
        gone = t >= LEAVE[i]
        pop = 1 + 0.3 * float(np.exp(-7 * (t - LEAVE[i]))) if gone else 1.0
        little(frame, x, (high - 10) * q, q, "#8d8f9c" if gone else c, 0.8 * pop if gone else 1.0, gone)
    for i, (c, s) in enumerate((*((c, -1.0) for c in TINTS), ("#fbf4e6", JOIN[0].end + 0.2), ("#c65b86", JOIN[1].end + 0.2))):
        if t >= s:
            little(frame, 42 * q + low.shape[1] + (48 + 58 * i) * q, half + 86 * q, q, c, 1 + 0.35 * float(np.exp(-7 * (t - s))) if s > 0 else 1.0)
    for a, b, up, down in SAY[lang]:
        if a < t < b:
            k = float(ease(a, a + 0.2, t) * (1 - ease(b - 0.3, b, t)))
            last = a > CUTS[3]
            for text, y, fill in ((up, 838 * q, (196, 208, 236, 255) if last else (255, 255, 255, 255)), (down, low_y * q, (255, 222, 122, 255) if last else (255, 255, 255, 255))):
                paste(frame, fit(text, (66 if last else 74) * q, fill, room * q), mid * q, y, 0.8 + 0.2 * float(ease(a, a + 0.25, t)), k)
    if shorts and (t < 2.7 or t > LEN - 2.2):
        k = float(1 - ease(2.4, 2.7, t)) if t < 3 else float(ease(LEN - 2.2, LEN - 1.9, t))
        paste(frame, line(ASK[lang], 62 * q, (30, 32, 48, 255), (255, 255, 255, 255)), mid * q, half, 0.85 + 0.15 * k, k)


scene = Scene(length=2 * LEN, fps=30, shots=shots, world=world, animate=animate, cast=(boss, lead, big, olia, dan, gran, baker), cues=(), music=0, max_cuts=len(shots))
