"""«Сир пішов сам»: a giant cheese rolls down a seaside town, everybody runs away from it, baba Paraska runs after it.

One take of 35.9 s along a street that goes downhill to the sea. The camera rides with the cheese.
C(t) is where the cheese is along the street; people, camera and gags are placed relative to it, at the times of words.json.
"""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine import places, props
from engine.animation import mood
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import cake_boy, cake_dad, granny, halia, hero, kozak, lev, petro, wife
from engine.core import V, ease, lerp, roll, rot, tilt, up
from engine.kit import CLOTH, GLASS, PLANKS, SHINY, WATER, Kit, shade
from engine.lighting import SUNS
from engine.lips import Lips
from engine.scene import Scene
from engine.staging import Actor, Dash, bump, pop, put, stamp

lips = Lips(__file__)
LENGTH = 35.9
E_ = pi / 2
RED, GOLD, CREAM, INK, TEAL, BLUE = "#d23a2e", "#eab02e", "#fff3d6", "#211712", "#2f8f8a", "#2f4a7a"
CHEESE, RIND, HOLE, WOOD, IRON, STEEL = "#ffd24a", "#e8962a", "#d99a1c", "#8a5a34", "#4a4d5c", "#c9ccd6"
SUNS.setdefault("street", ((0.44, 0.74, 0.51), 0.0, 0.0))  # the sun over the sea: it looks up the street into the faces

# ---------- cast ----------
plain = dict(band=False, stripes=False, dots=False, emblem=None, panel=False, cuffs=False)
baba = granny.remix(
    "baba",
    body=dict(torso=0.26, thigh=0.24, shin=0.24, torsoW=0.95),
    head=dict(shape="egg", skin="#efc9a6", hair=dict(style="bun", color="#cfc8c2")),
    face=dict(eyes="oval", brows="brush", browColor="#8a7f78", blush=1.5, extras=["wrinkles"]),
    clothes=dict(top=dict(type="tee", color="#fbf1df", pattern={**plain, "dots": "#d23a2e", "cuffs": True}), bottom=dict(type="skirt", color="#2f8f8a", length=0.34, flare=0.12, band=True), shoes=dict(type="sneakers", color="#f04f6d")),
    accessories=[dict(type="headscarf", color="#d23a2e", dots="#fff3d6")],
)
policai = hero.remix(
    "policai",
    body=dict(torso=0.31, thigh=0.29, shin=0.29, torsoW=1.05),
    head=dict(shape="tallOval", skin="#f1cfae", hair=dict(style="short", color="#3a241a")),
    face=dict(eyes="oval", brows="bushy", browColor="#3a241a", blush=0.9, extras=["moustache"]),
    clothes=dict(top=dict(type="jacket", color="#2c4f9e", shirt="#dfe9f7", pattern=plain), bottom=dict(type="trousers", color="#20304f"), shoes=dict(type="shoes", color="#1d1a22")),
    accessories=[dict(type="cap", color="#20304f", dark="#131d33")],
)
sylach = kozak.remix(
    "sylach",
    body=dict(torso=0.35, thigh=0.27, shin=0.26, torsoW=1.75, limbW=1.6, handSize=1.4),
    head=dict(shape="square", skin="#e2a987", hair=dict(style="none", color="#2a1c14")),
    face=dict(eyes="dot", brows="bushy", browColor="#2a1c14", blush=1.0, extras=["moustache"]),
    clothes=dict(top=dict(type="tee", color="#fff6e6", pattern={**plain, "stripes": "#d23a2e"}), bottom=dict(type="shorts", color="#d23a2e", length=0.2, flare=0.02), shoes=dict(type="boots", color="#2c1e1a")),
    accessories=[dict(type="sash", color="#eab02e")],
)
pozhezhnyk = cake_dad.remix(
    "pozhezhnyk",
    body=dict(torso=0.3, thigh=0.26, shin=0.26, torsoW=1.15, limbW=1.05),
    head=dict(shape="circle", skin="#edc4a0", hair=dict(style="short", color="#8a4a22")),
    face=dict(eyes="button", brows="brush", browColor="#8a4a22", blush=1.0, extras=["freckles"]),
    clothes=dict(top=dict(type="jacket", color="#8c5a2c", shirt="#eab02e", pattern=plain), bottom=dict(type="trousers", color="#6d4522"), shoes=dict(type="boots", color="#26222a")),
    accessories=[],
)
onuk = cake_boy.remix(
    "onuk",
    head=dict(shape="bean", skin="#f3cfa8", hair=dict(style="tufts", color="#7a3f1d")),
    face=dict(eyes="button", brows="thin", blush=1.6, extras=["freckles"]),
    clothes=dict(top=dict(type="tee", color="#3fae6a", pattern={**plain, "emblem": "star"}), bottom=dict(type="shorts", color="#2f4a7a", length=0.3, flare=0.05), shoes=dict(type="sneakers", color="#fff3d6")),
    accessories=[dict(type="panama", color="#f2c94c")],
)
pekar = petro.remix(
    "pekar",
    head=dict(shape="wide", skin="#f3d3b3", hair=dict(style="short", color="#b9722f")),
    face=dict(eyes="oval", brows="brush", browColor="#b9722f", blush=1.4, extras=["moustache-small"]),
    clothes=dict(top=dict(type="tee", color="#ffffff", pattern=plain), bottom=dict(type="trousers", color="#7f93ad"), shoes=dict(type="shoes", color="#5a3a2a")),
    accessories=[dict(type="beret", color="#ffffff")],
)
pani = wife.remix(
    "pani",
    head=dict(shape="egg", skin="#e9b996", hair=dict(style="long", color="#7a2f1c")),
    clothes=dict(top=dict(type="dress", color="#f4a53a", pattern={**plain, "dots": "#fff3d6"}), bottom=dict(type="none"), shoes=dict(type="shoes", color="#7a2f1c")),
    accessories=[dict(type="sunhat", color="#f7e3b0")],
)
student = lev.remix(
    "student",
    head=dict(shape="tallOval", skin="#c98d63", hair=dict(style="curls", color="#1e1512")),
    clothes=dict(top=dict(type="hoodie", color="#8d63c9", pattern=plain), bottom=dict(type="trousers", color="#e9dcc0"), shoes=dict(type="sneakers", color="#ffffff")),
    accessories=[dict(type="glasses", style="round", color="#211712")],
)
rybalka = halia.remix(
    "rybalka",
    head=dict(shape="circle", skin="#f2c9a5", hair=dict(style="braid", color="#e0a93b")),
    clothes=dict(top=dict(type="tee", color="#ffffff", pattern={**plain, "stripes": "#2f62c4"}), bottom=dict(type="shorts", color="#d23a2e", length=0.3, flare=0.04), shoes=dict(type="sneakers", color="#2f4a7a")),
    accessories=[],
)
FOLK = (pekar, pani, student, rybalka)
CAST = (baba, policai, sylach, pozhezhnyk, onuk, *FOLK)


# ---------- the hill and the way of the cheese ----------
_z = np.arange(-60, 420, 0.05)
_h = PchipInterpolator([-60, -20, 0, 20, 45, 56, 68, 90, 105, 112, 124, 129, 131, 146, 165, 177, 184, 420], [34, 29.4, 26.3, 23.4, 18.9, 17.4, 16.2, 12.4, 9.8, 9.0, 7.5, 7.2, 4.7, 4.2, 1.7, 0.15, 0, 0])(_z)
H = lambda z: np.interp(z, _z, _h)

RIM = 2.0  # radius of the cheese
BAR, STALL, NET, MAN, RAMP, SPLASH, LAND, FRAME = 48.4, 61.4, 92.3, 112.3, 129.0, 137.0, 144.0, 183.5
_t = [-1.0, 0.0, 5.9, 7.45, 9.95, 15.35, 18.72, 18.95, 19.85, 20.35, 21.9, 23.62, 25.3, 27.7, 29.4, 30.6, 31.3, 37.0]
_c = [-2.5, 3.5, 38.8, 46.3, 59.4, 90.2, 109.3, 109.5, 109.5, 110.0, 117.0, 129.0, 144.0, 160.0, 171.6, 181.0, 187.0, 230.0]
_T = np.arange(-1, 37, 0.005)
_C = PchipInterpolator(_t, _c)(_T)
C = lambda t: float(np.interp(t, _T, _C))
WHEN = lambda z: float(np.interp(z, _C, _T))
_vary = lambda table: (lambda f: lambda t: float(f(np.clip(t, table[0][0], table[-1][0]))))(PchipInterpolator(*zip(*table)))
TOP = float(H(RAMP)) + 1.75


def road(z):
    """Height of the way: the street, the ramp, the flight over the fountain and the bounces after it."""
    if z < RAMP:
        return float(H(z)) + 1.75 * max(0.0, (z - RAMP + 5.5) / 5.5) ** 1.7
    if z < LAND:
        u = (z - RAMP) / (LAND - RAMP)
        return lerp(TOP, float(H(LAND)), u) + 11.5 * u * (1 - u)
    u = (z - LAND) / 5.0
    return float(H(z)) + (0.75 * sin(pi * u) if u < 1 else 0.0)


def wheel(t):
    """Middle of the cheese and its turn."""
    z = C(t)
    hop = 0.1 * abs(sin(4.1 * z / RIM)) * (z < RAMP - 6 or z > LAND + 5) * (1 - bump(t, 18.6, 20.4))
    push = 0.05 * sin(60 * t) * ease(18.75, 18.85, t) * ease(19.8, 19.7, t)
    return V(0.12 * sin(0.31 * z), road(z) + RIM + hop, z + push), rot(0.05 * sin(0.31 * z + 1)) @ roll(0.05 * sin(0.47 * z)) @ tilt(z / RIM)


# ---------- new props ----------
def cheese(m, place, yaw=0.0):
    """A wheel of cheese as tall as a gate, its axis along X: rind, holes, red labels."""
    k = Kit(m, place, yaw)
    A = roll(E_)
    w = 0.72
    k.turn(0, 0, 0, [0.001, 1.55, 1.86, 1.97, 2.0, 2.0, 1.97, 1.86, 1.55, 0.001], [-w, -w, -w + 0.05, -w + 0.17, -w + 0.34, w - 0.34, w - 0.17, w - 0.05, w, w], CHEESE, R=A, n=73)
    for s in (-1, 1):
        for r in (1.82, 1.5):
            k.turn(s * (w + 0.005), 0, 0, [r - 0.05, r - 0.03, r + 0.03, r + 0.05], [0, 0.035, 0.035, 0], RIND, R=roll(-E_ * s), n=61)
        k.turn(s * w, 0, 0, [0.98, 0.98, 0.94, 0.001], [0, 0.05, 0.07, 0.07], RED, R=roll(-E_ * s), n=49)
        k.turn(s * (w + 0.07), 0, 0, [0.84, 0.86, 0.8, 0.78], [0, 0.02, 0.02, 0], CREAM, R=roll(-E_ * s), n=49)
        k.label(s * (w + 0.085), 0.12, 0, 1.4, 0.62, "СИР", RED, R=rot(E_ * s))
        k.label(s * (w + 0.085), -0.36, 0, 0.8, 0.24, "300 КГ", RED, R=rot(E_ * s))
        for i in range(12):
            a = i * pi / 6
            k.ball(s * (w + 0.075), 0.91 * cos(a), 0.91 * sin(a), (0.02, 0.035, 0.035), GOLD, n=8, rows=6)
    g = np.random.default_rng(7)
    for i in range(17):  # holes in the sides
        a, r, q = 2.4 * i, g.uniform(1.12, 1.4), g.uniform(0.07, 0.17)
        for s in (-1, 1):
            k.ball(s * (w - 0.005), r * cos(a + s), r * sin(a + s), (0.035, q, q), shade(HOLE, -0.12), n=17, rows=9)
            k.ball(s * (w + 0.018), r * cos(a + s) - 0.02, r * sin(a + s), (0.02, 0.78 * q, 0.78 * q), shade(HOLE, -0.38), n=15, rows=7)
    for i in range(30):  # and around the rim
        a, x, q = 2.4 * i, g.uniform(-0.42, 0.42), g.uniform(0.09, 0.24)
        R = tilt(-a)
        o = R @ V(0, 0, 1.985)
        k.ball(x, o[1], o[2], (q, q, 0.035), shade(HOLE, -0.1), R=R, n=19, rows=9)
        o = R @ V(0, -0.02, 2.005)
        k.ball(x, o[1], o[2], (0.78 * q, 0.78 * q, 0.025), shade(HOLE, -0.38), R=R, n=17, rows=7)


def salad(m, place, yaw=0.0):
    """What sticks to the rim after the market: lettuce, tomato halves, cucumber and onion rings."""
    k = Kit(m, place, yaw)
    g = np.random.default_rng(12)
    for i in range(34):
        a, x = i * 2 * pi / 34 + g.uniform(-0.05, 0.05), g.uniform(-0.48, 0.48)
        R = tilt(-a)
        at = lambda y, z: k.at(0, 0, 0) * 0 + R @ V(0, y, z)
        o = at(0, 2.05)
        if i % 3 == 0:
            u = np.linspace(-1, 1, 11)
            for j in range(3):
                S = R @ roll(j * 2.1)
                k.sheet([[tuple(o * V(0, 1, 1) + V(x, 0, 0) + S @ V(0.42 * p, 0.42 * q + 0.1, 0.05 + 0.09 * j + 0.07 * sin(7 * p + 3 * q) + 0.1 * (p * p + q * q))) for p in u * (1 - 0.35 * q * q)] for q in np.linspace(-1, 1, 7)], ("#6cc24a", "#8fd65c", "#4f9f3c")[j], CLOTH)
        elif i % 3 == 1:
            k.ball(x, o[1], o[2], (0.27, 0.27, 0.13), "#e2382c", SHINY, R=R, n=21, rows=11)
            o = at(0, 2.17)
            k.ball(x, o[1], o[2], (0.2, 0.2, 0.03), "#ff8a70", R=R, n=17, rows=7)
            for j in range(5):
                p = at(0.1 * sin(1.26 * j), 2.2)
                k.ball(x + 0.1 * cos(1.26 * j), p[1], p[2], (0.02, 0.035, 0.012), "#ffe9b0", R=R, n=7, rows=5)
        else:
            for c, r, h in (("#3f9446", 0.21, 0.0), ("#dff2b8", 0.18, 0.03)):
                p = at(0, 2.03 + h)
                k.turn(x, p[1], p[2], [0.001, r, r, 0.001], [0, 0, 0.08, 0.08], c, R=R @ tilt(E_), n=21)


def netting(m, place, yaw=0.0, w=3.4, h=2.5, rows=8, cols=17):
    """A rope net with a thick edge."""
    k = Kit(m, place, yaw)
    p = lambda i, j: (-w / 2 + w * i / cols, h * j / rows - 0.32 * sin(pi * i / cols) * (0.4 + 0.6 * j / rows), 0.12 * sin(1.3 * i + j))
    for j in range(rows + 1):
        k.path([p(i, j) for i in range(cols + 1)], 0.05 if j in (0, rows) else 0.022, "#c9662a" if j in (0, rows) else "#f3e2b8", CLOTH, n=6)
    for i in range(cols + 1):
        k.path([p(i, j) for j in range(rows + 1)], 0.05 if i in (0, cols) else 0.022, "#c9662a" if i in (0, cols) else "#f3e2b8", CLOTH, n=6)
        for j in range(1, rows):
            k.ball(*p(i, j), 0.038, "#e0c48a", CLOTH, n=7, rows=5)


def wrapped(m, place, yaw=0.0):
    """The same net wound round the cheese."""
    k = Kit(m, place, yaw)
    a = np.linspace(0, 2 * pi, 61)
    for i in range(7):
        x = -0.84 + 0.28 * i
        r = 2.1 if abs(x) < 0.8 else 1.95
        k.path([(x + 0.05 * sin(9 * u + i), r * cos(u), r * sin(u)) for u in a], 0.045 if i in (0, 6) else 0.022, "#c9662a" if i in (0, 6) else "#f3e2b8", CLOTH, n=6)
    for i in range(30):
        u = i * pi / 15
        k.path([(x, r * cos(u + 0.06 * sin(5 * x)), r * sin(u + 0.06 * sin(5 * x))) for x, r in ((-0.84, 1.95), (-0.5, 2.1), (0, 2.12), (0.5, 2.1), (0.84, 1.95))], 0.022, "#f3e2b8", CLOTH, n=6)
        for x in (-0.28, 0.28):
            k.ball(x, 2.12 * cos(u), 2.12 * sin(u), 0.045, "#e0c48a", CLOTH, n=7, rows=5)


def barrier(m, place, yaw=0.0):
    """A striped police barrier with a STOP sign and two lamps."""
    k = Kit(m, place, yaw)
    for y in (0.75, 1.45):
        for i in range(8):
            k.box(-1.93 + 0.55 * i, y, 0.09, 0.552, 0.36, 0.09, RED if i % 2 else CREAM, SHINY)
        k.box(0, y + 0.2, 0.09, 4.42, 0.05, 0.12, WOOD)
        k.box(0, y - 0.2, 0.09, 4.42, 0.05, 0.12, WOOD)
    for s in (-1, 1):
        for d in (-1, 1):
            k.rod((1.75 * s, 0, 0.5 * d), (1.75 * s, 1.8, 0.02 * d), 0.055, WOOD)
            k.ball(1.75 * s, 0.04, 0.5 * d, (0.09, 0.05, 0.09), INK, n=11, rows=7)
        k.rod((1.75 * s, 0.5, -0.36), (1.75 * s, 0.5, 0.36), 0.035, IRON)
        k.can(1.75 * s, 1.84, 0, 0.14, 0.08, IRON, SHINY)
        k.ball(1.75 * s, 2.0, 0, (0.15, 0.18, 0.15), "#ff9a2e", SHINY)
    k.turn(0, 1.12, 0.15, [0.001, 0.56, 0.56, 0.001], [0, 0, 0.05, 0.05], RED, SHINY, R=tilt(E_), n=9)
    k.label(0, 1.12, 0.215, 0.86, 0.32, "СТОП", RED)


def scooter(m, place, yaw=0.0, colour="#f04f6d"):
    """A kick scooter; the place is the ground under its deck, the front looks to +Z."""
    k = Kit(m, place, yaw)
    k.soft(0, 0.27, 0, 0.42, 0.09, 1.5, colour, SHINY, e=0.3)
    k.box(0, 0.325, -0.05, 0.32, 0.02, 1.1, INK, CLOTH)
    for i in range(9):
        k.box(0, 0.34, -0.5 + 0.11 * i, 0.3, 0.015, 0.035, IRON)
    for z in (-0.85, 1.0):
        k.turn(0, 0.2, z, [0.12, 0.2, 0.21, 0.2, 0.12], [-0.05, -0.05, 0, 0.05, 0.05], INK, R=roll(E_), n=25)
        k.turn(0, 0.2, z, [0.001, 0.12, 0.12, 0.001], [-0.06, -0.06, 0.06, 0.06], CREAM, SHINY, R=roll(E_), n=19)
        for i in range(5):
            a = i * 0.4 * pi
            k.rod((0.062, 0.2, z), (0.062, 0.2 + 0.11 * cos(a), z + 0.11 * sin(a)), 0.014, GOLD, n=6)
    k.path([(0, 0.42, -0.62), (0, 0.46, -0.85), (0, 0.4, -1.05)], 0.05, colour, SHINY)
    k.rod((0, 0.22, 1.0), (0, 2.0, 0.72), 0.05, STEEL, SHINY)
    k.rod((0, 0.3, 0.72), (0, 0.55, 0.94), 0.06, colour, SHINY)
    k.path([(-0.45, 2.02, 0.64), (-0.2, 2.03, 0.72), (0.2, 2.03, 0.72), (0.45, 2.02, 0.64)], 0.04, STEEL, SHINY, bend=True)
    for s in (-1, 1):
        k.rod((0.34 * s, 2.025, 0.68), (0.56 * s, 2.015, 0.6), 0.062, TEAL, CLOTH)
        for j in range(4):  # ribbons on the handles
            k.path([(0.56 * s, 2.0, 0.6), (0.68 * s, 1.92 - 0.04 * j, 0.42), (0.7 * s, 1.75 - 0.05 * j, 0.2 - 0.05 * j)], 0.014, (RED, GOLD, CREAM, TEAL)[j], CLOTH, n=5, bend=True)
    k.ball(0.18, 2.1, 0.72, (0.07, 0.05, 0.07), GOLD, SHINY, n=15, rows=9)


def fire_helmet(m, place, yaw=0.0, s=1.0):
    """The place is the middle of the head."""
    k = Kit(m, place, yaw, s)
    k.turn(0, 0, -0.02, [0.56, 0.57, 0.5, 0.32, 0.001], [0.14, 0.36, 0.56, 0.68, 0.71], "#e8b52c", SHINY, n=41, round=True)
    k.turn(0, 0, -0.05, [0.54, 0.76, 0.78, 0.55], [0.17, 0.1, 0.13, 0.2], "#c98f18", SHINY, n=41, depth=1.12)
    k.path([(0, 0.2, -0.62), (0, 0.55, -0.5), (0, 0.77, -0.1), (0, 0.68, 0.32), (0, 0.4, 0.55)], 0.05, RED, SHINY, bend=True)
    for d in (-1, 1):
        k.path([(0.34 * d, 0.24, -0.46), (0.36 * d, 0.55, -0.1), (0.3 * d, 0.42, 0.42)], 0.022, "#c98f18", SHINY, bend=True)
        k.path([(0.55 * d, 0.12, 0), (0.5 * d, -0.25, 0.1), (0.2 * d, -0.5, 0.22)], 0.022, INK, CLOTH, n=7, bend=True)
        k.ball(0.55 * d, 0.16, 0, 0.05, IRON, SHINY, n=11, rows=7)
    k.turn(0, 0.42, 0.53, [0.001, 0.19, 0.19, 0.001], [0, 0, 0.04, 0.04], RED, SHINY, R=tilt(1.35), n=25)
    k.label(0, 0.43, 0.59, 0.26, 0.2, "01", RED, R=tilt(-0.2))


def ramp(m, place, yaw=0.0):
    """A mason's plank ramp on barrels: the end of the upper street. The place is where it begins, it rises to +Z."""
    k = Kit(m, place, yaw)
    z = np.linspace(0, 5.5, 12)
    y = lambda q: 1.75 * (q / 5.5) ** 1.7 + float(H(RAMP - 5.5 + q) - H(RAMP - 5.5))
    for i in range(7):
        x = -2.4 + 0.8 * i
        for a, b in zip(z, z[1:]):
            c = (a + b) / 2
            k.box(x, y(c) - 0.05, c, 0.77, 0.1, 0.52, shade("#c99557", 0.09 * ((i * 3 + 1) % 3) - 0.09), PLANKS, R=tilt(-np.arctan2(y(b) - y(a), b - a)))
    for q in (2.4, 3.9, 5.2):
        for x in (-2.5, 0, 2.5):
            k.can(x, -1.0, q, 0.32, y(q) + 0.9, "#8f939f" if x else RED, SHINY)
        k.box(0, y(q) - 0.2, q, 5.7, 0.16, 0.2, WOOD)
    for s in (-1, 1):
        k.path([(2.82 * s, y(q) + 0.02, q) for q in z], 0.07, RED)


def harp(m, place, yaw=0.0):
    """Two posts, a beam with a lunch sign and a roller for the wires; the way goes along Z."""
    k = Kit(m, place, yaw)
    for s in (-1, 1):
        k.box(2.75 * s, 2.75, 0, 0.32, 5.5, 0.4, "#a9713f", PLANKS)
        k.box(2.75 * s, 0.2, 0, 0.7, 0.4, 1.3, WOOD, PLANKS)
        for d in (-1, 1):
            k.rod((2.75 * s, 1.5, 0), (2.75 * s, 0.3, 0.75 * d), 0.07, WOOD)
        for y in (0.9, 2.4, 3.9):
            k.box(2.75 * s, y, 0, 0.38, 0.14, 0.46, IRON, SHINY)
        k.turn(2.98 * s, 5.05, 0, [0.05, 0.24, 0.24, 0.05], [0, 0, 0.1, 0.1], IRON, SHINY, R=roll(-E_ * s), n=21)
    k.box(0, 5.55, 0, 6.3, 0.34, 0.5, "#a9713f", PLANKS)
    k.rod((-2.6, 5.05, 0), (2.6, 5.05, 0), 0.13, STEEL, SHINY)
    for z, R in ((0.33, rot(0)), (-0.33, rot(pi))):
        k.box(0.75, 6.25, 0.72 * z, 3.5, 0.95, 0.1, RED)
        k.label(0.75, 6.25, 1.0 * z, 3.2, 0.75, "ОБІД О 12:00", RED, R=R)
    for s in (-1, 1):
        k.rod((0.75 + 1.4 * s, 5.7, 0), (0.75 + 1.4 * s, 6.0, 0), 0.06, IRON)
        k.ball(3.05 * s, 5.85, 0, 0.16, GOLD, SHINY)


def wires(m, place, yaw=0.0):
    """The strings of the harp, 5 units long, hanging down from the place."""
    k = Kit(m, place, yaw)
    for i in range(15):
        k.rod((-2.45 + 0.35 * i, 0, 0), (-2.45 + 0.35 * i, -4.95, 0), 0.016, STEEL, SHINY, n=6)
    for j in range(13):
        k.rod((-2.5, -0.35 - 0.38 * j, 0.03), (2.5, -0.35 - 0.38 * j, 0.03), 0.013, STEEL, SHINY, n=6)
    for i in range(15):
        k.ball(-2.45 + 0.35 * i, -4.98, 0, (0.09, 0.09, 0.09), GOLD, SHINY, n=11, rows=7)
        k.ball(-2.45 + 0.35 * i, -2.63, 0.02, 0.035, IRON, SHINY, n=9, rows=5)
    k.rod((-2.55, -4.98, 0), (2.55, -4.98, 0), 0.06, RED, SHINY)


def lump(m, place, yaw=0.0):
    """One piece of the cut cheese: becomes a slice on a sandwich."""
    k = Kit(m, place, yaw)
    k.soft(0, 0, 0, 0.62, 0.52, 0.52, CHEESE, e=0.18, n=27, rows=15)
    for i in range(6):
        a = 2.4 * i
        k.ball(0.2 * cos(a), 0.262, 0.17 * sin(a), (0.05, 0.012, 0.045), shade(HOLE, -0.25), n=11, rows=6)
        k.ball(0.18 * sin(a), 0.15 * cos(a), 0.262, (0.045, 0.04, 0.012), shade(HOLE, -0.25), n=11, rows=6)
    for s in (-1, 1):
        k.box(0.313 * s, 0, 0, 0.015, 0.4, 0.4, RIND)


def sandwich(m, place, yaw=0.0, s=1.0, cheese_on=True):
    """Bread, lettuce, tomato and a slice of the cheese."""
    k = Kit(m, place, yaw, s)
    k.soft(0, 0.09, 0, 0.86, 0.18, 0.62, "#d99a55", e=0.4)
    k.soft(0, 0.13, 0, 0.8, 0.14, 0.56, "#f6dfae", e=0.4)
    u = np.linspace(-1, 1, 15)
    k.sheet([[(0.46 * p, 0.215 + 0.03 * sin(9 * p + 4 * q), 0.34 * q) for p in u] for q in (-1, -0.5, 0, 0.5, 1)], "#7cc653", CLOTH)
    for i in range(3):
        k.turn(-0.24 + 0.24 * i, 0.235, 0.05 * (-1) ** i, [0.001, 0.16, 0.16, 0.001], [0, 0, 0.04, 0.04], "#e2382c", SHINY, n=21)
    if cheese_on:
        k.box(0, 0.3, 0, 0.82, 0.05, 0.6, CHEESE, R=rot(0.12))
        for i in range(7):
            a = 2.4 * i
            k.ball(0.28 * cos(a), 0.327, 0.2 * sin(a), (0.05, 0.006, 0.045), HOLE, n=11, rows=5)


def long_table(m, place, yaw=0.0, L=13.0):
    """The lunch table along Z with a striped cloth, jugs and breads in two rows."""
    k = Kit(m, place, yaw)
    n = 26
    for i in range(n):
        z = L * (i + 0.5) / n
        k.box(0, 1.52, z, 1.9, 0.07, L / n + 0.002, RED if i % 2 else CREAM, CLOTH)
        for s in (-1, 1):
            k.box(0.955 * s, 1.36, z, 0.02, 0.36 + 0.05 * (i % 2), L / n + 0.002, RED if i % 2 else CREAM, CLOTH)
    for i in range(6):
        for s in (-1, 1):
            k.box(0.75 * s, 0.75, 0.4 + (L - 0.8) * i / 5, 0.14, 1.5, 0.14, WOOD, PLANKS)
    for i in range(4):
        z = 1.7 + 3.2 * i
        k.turn(0, 1.55, z, [0.001, 0.16, 0.21, 0.13, 0.15], [0, 0, 0.24, 0.42, 0.5], TEAL, SHINY, n=21)
        k.path([(0.14, 2.0, z), (0.32, 1.95, z), (0.2, 1.68, z)], 0.03, TEAL, SHINY, bend=True)


BREADS = [V(0.5 * s, 1.55, 188.0 + 0.92 * i) for i in range(13) for s in (-1, 1)]


# ---------- the town ----------
PASTEL = ("#f2c078", "#e98a6b", "#f6dfa4", "#8fc3b0", "#f0a6a0", "#a9c7e8", "#f7efe0", "#d98f5c", "#c9d68a")


def town(k):
    m = k.m
    places.ground(m, "cobble", 34, 330, o=(0, 0, 95), height=lambda x, z: H(z), step=1.0)
    signs = {2: "ПЕКАРНЯ", 5: "КАВА", 9: "КНИГИ", 13: "КВІТИ", 17: "РИБА", 20: "МОРОЗИВО"}
    for side in (-1, 1):
        for i in range(21):
            z = -6 + 8.35 * i
            j = i * 2 + (side > 0)
            q = V(6.7 * side, H(z), z)
            shop = signs.get(j)
            places.building(m, q, -E_ * side, w=8.2, floors=3 + (j * 5 % 3 == 0), colour=PASTEL[(j * 4 + j // 9) % 9], shop=shop, awning=((RED, CREAM), (TEAL, CREAM), (BLUE, CREAM))[j % 3], roof=("#c0603f", "#a9543f", "#cf7a4a")[j % 3], balcony=j % 2 == 0)
            b = k.sub(q[0], q[1], q[2], yaw=-E_ * side)
            b.box(0, -1.6, -2.95, 8.2, 3.3, 6.0, "#b7a99c")
            for x in (-3.6, 3.6):
                b.box(x, -0.35, 0.18, 0.9, 1.5, 0.34, "#cbbfb2")
            if j % 3 == 1 and not 118 < z < 150:
                places._planter(k.sub(5.75 * side, H(z + 2.6), z + 2.6, yaw=E_), 0, 0, 1.7, "summer", j)
    for side in (-1, 1):  # gutters down the hill
        z = np.arange(-20, 176, 1.5)
        k.path([(4.95 * side, H(q) + 0.02, q) for q in z], 0.13, "#d9d0c4", n=7)
        k.path([(4.6 * side, H(q) + 0.0, q) for q in z], 0.07, "#8f8791", n=6)
    g = np.random.default_rng(5)
    for i in range(170):  # worn stones
        x, z = g.uniform(-4.4, 4.4), g.uniform(-4, 212)
        k.ball(x, H(z) - 0.01, z, (g.uniform(0.14, 0.34), 0.03, g.uniform(0.12, 0.26)), ("#cfc4b8", "#a89fa6", "#ddd2c2")[i % 3], n=11, rows=5)
    for i, z in enumerate(np.arange(8, 172, 13.5)):
        y = H(z) + 9.2
        a, b = V(-6.6, y, z), V(6.6, y + 0.4, z + 1.0)
        if i % 2:
            places._bulbs(k, a, b, 1.1, 18)
            for j in range(15):  # paper flags
                u = (j + 0.5) / 15
                p = lerp(a, b, u) - up * 4 * 1.1 * u * (1 - u)
                k.sheet([[(p[0] - 0.28, p[1], p[2]), (p[0] + 0.28, p[1], p[2])], [(p[0] - 0.02, p[1] - 0.62, p[2] + 0.1), (p[0] + 0.02, p[1] - 0.62, p[2] + 0.1)]], (RED, GOLD, TEAL, CREAM, "#8d63c9")[j % 5], CLOTH)
        else:  # laundry
            places._wire(k, a, b, 0.7, 0.025)
            for j in range(7):
                u = 0.14 + 0.12 * j
                p = lerp(a, b, u) - up * 4 * 0.7 * u * (1 - u)
                w, h = (0.75, 1.15) if j % 3 else (1.15, 0.9)
                q = np.linspace(0, 1, 9)
                k.sheet([[(p[0] - w / 2 + w * x, p[1] - h * y, p[2] + 0.07 * sin(7 * x + 2 * y + j) * y) for x in q] for y in np.linspace(0, 1, 5)], ("#ffffff", "#f4b6c8", "#a9c7e8", "#ffe08a", RED, "#bfe3c8", "#ffffff")[j], CLOTH)
                for s in (-1, 1):
                    k.box(p[0] + 0.4 * w * s, p[1] + 0.03, p[2], 0.05, 0.16, 0.06, WOOD)
    put_on = lambda f, x, z, yaw=0.0, **o: getattr(props, f)(m, V(x, H(z), z), yaw, **o)
    for i, z in enumerate((4, 29, 54, 80, 106, 155)):
        put_on("street_lamp", (5.5, -5.5)[i % 2], z + 1.5, (pi, 0)[i % 2])
    for f, x, z, yaw, o in (("bicycle", 5.8, 14, E_, {}), ("barrel", -5.8, 36.6, 0, {}), ("barrel", -5.7, 37.8, 0, dict(fill="#d23a2e")), ("bench", -5.6, 33, E_, {}), ("cart", 5.6, 41, 0.2, {}), ("post_box", -5.7, 52, E_, {}),
                            ("bench", 5.6, 75, -E_, {}), ("bicycle", -5.8, 84, E_, {}), ("barrel", 5.7, 98, 0, {}), ("bush", -5.7, 102, 0, {}), ("cat", -5.4, 114, 0.6, {}), ("flowers", 5.7, 151, E_, {}), ("bench", -5.6, 160, E_, {})):
        put_on(f, x, z, yaw, **o)
    for x, z, text, goods, c in ((-5.35, 56.5, "ФРУКТИ", ("apple", "orange", "lemon"), (TEAL, CREAM)), (-5.35, 66.5, "РИБА", ("lemon", "onion", "cucumber"), (BLUE, CREAM)), (5.35, 68, "МЕД", ("lemon", "plum", "apple"), (GOLD, CREAM))):
        put_on("stall", x, z, -E_ * np.sign(x), text=text, goods=goods, colours=c)
    # the ledge with the ramp and the fountain below
    ramp(m, V(0, H(RAMP - 5.5), RAMP - 5.5))
    for i in range(12):
        x = -6.05 + 1.1 * i
        for j in range(5):
            k.box(x + 0.27 * (-1) ** j, 4.95 + 0.48 * j, RAMP + 0.55, 1.07, 0.46, 0.7, ("#c9bcae", "#b5a89c", "#d8ccbd")[(i + 2 * j) % 3])
    places.fountain(k.sub(0, H(SPLASH), SPLASH))
    m.solids.pop()  # the basin is open, people can sit in the water: only the rim and the column are solid
    k.sub(0, H(SPLASH), SPLASH).solid(0, 0, 0.5, 0.5, 1.9, name="fountain column")
    for i in range(12):
        a = i * pi / 6
        k.sub(2.52 * sin(a), H(SPLASH), SPLASH + 2.52 * cos(a), yaw=a).solid(0, 0, 1.3, 0.3, 0.75, name="fountain rim")
    # the square by the sea
    for i, (x, z, yaw) in enumerate(((-13.5, 178, E_), (13.5, 178, -E_), (-13.5, 187, E_), (13.5, 187, -E_), (-13.5, 196, E_), (13.5, 196, -E_), (-13.5, 205, E_), (13.5, 205, -E_))):
        places.building(m, V(x, 0, z), yaw, w=8.8, floors=3, colour=PASTEL[(i * 2 + 3) % 9], shop=("ГОТЕЛЬ", "АПТЕКА", "ПОШТА", "КАВА")[i % 4] if i in (2, 3) else None, fine=i > 1)
    for s in (-1, 1):
        k.box(10.2 * s, 5.5, 172.9, 7.2, 11.2, 0.6, PASTEL[2 if s > 0 else 0])
        for z in (190, 199, 208):
            props.palm(m, V(8.6 * s, 0, z), h=7.0)
        props.street_lamp(m, V(7.4 * s, 0, 203), 0 if s < 0 else pi)
        for z in (182, 194):
            props.umbrella(m, V(9.4 * s, 2.5, z), colour=(RED, TEAL)[z > 190])
            props.round_table(m, V(9.4 * s, 0, z))
    harp(m, V(0, 0, FRAME))
    long_table(m, V(0, 0, 187.5))
    for i, p in enumerate(BREADS):
        sandwich(m, p, 0.2 * sin(3 * i), cheese_on=False)
    for i in range(27):  # the parapet and the sea
        k.turn(-13 + i, 0, 213, [0.1, 0.16, 0.09, 0.16, 0.1], [0, 0.3, 0.6, 0.9, 1.1], "#efe6d6", n=13)
    k.box(0, 1.16, 213, 27, 0.16, 0.5, "#efe6d6")
    k.box(0, -3.6, 330, 700, 0.2, 232, "#3fa7d6", WATER)
    for x, z in ((-16, 250), (12, 268), (30, 240)):
        places.boat(k.sub(x, -3.4, z, yaw=0.4), colour=(RED, BLUE, GOLD)[x % 3], sail=True)
    # the gate that the cheese came out of
    for s in (-1, 1):
        k.box(3.4 * s, H(-1) + 2.6, -1.2, 0.8, 5.6, 0.9, "#cbbfb2")
        k.box(2.55 * s, H(-1) + 2.3, 0.6, 0.16, 4.4, 2.1, WOOD, PLANKS)
    k.box(0, H(-1) + 5.7, -1.2, 7.8, 1.0, 1.0, "#cbbfb2")
    k.label(0, H(-1) + 5.7, -0.67, 5.6, 0.8, "СИРОВАРНЯ", RED)


def world(m):
    town(Kit(m, V(0, 0, 0)))


# ---------- who runs where ----------
def person(m, actor, t, face="neutral", left=None, right=None, lift=0.0, **kw):
    """An Actor on the hill: drawn on the flat, then every point goes up with the street under it."""
    y = lambda z: H(z) + lift
    flat = lambda goal: None if goal is None else (goal[0] - up * float(y(goal[0][2])), goal[1])
    n, c, b, s = len(m.v), len(m.contacts), len(m.bodies), len(m.soles)
    head, A, hands = actor.draw(m, t, face, flat(left), flat(right), **kw)
    raise_all(m, n, c, b, s, y, f"{actor.spec.name}_{id(actor) % 99991}")
    return head + up * float(y(head[2])), A, [h + up * float(y(h[2])) for h in hands]


def raise_all(m, n, c, b, s, y, name):
    hill = lambda p: np.asarray(p) + up * float(y(p[2]))
    for a in m.v[n:]:
        a[:, 1] += y(a[:, 2])
    m.contacts[c:] = [(name, d, plant, hill(p), hill(q)) for who, d, plant, p, q in m.contacts[c:]]
    m.bodies[b:] = [(name, hill(p), hill(q), [(hill(i), hill(j)) for i, j in f]) for who, p, q, f in m.bodies[b:]]
    m.soles[s:] = [(hill(p), hill(q)) for p, q in m.soles[s:]]


def loose(m, t, spec, o, yaw=0.0, feet=None, hands=None, face="neutral", name=None, who=None, power=1.0, **kw):
    """A pose without a route: in the air, on the belly, on top of the cheese."""
    return pose(m, t, spec, o, yaw, feet=feet, hands=hands, expression=lips(t, face, who=who, power=power) if who else face, id=name or spec.name, **kw)


bx = _vary([(0, 2.5), (6, 2.5), (8.5, 2.7), (12.5, 2.2), (14, 1.9), (15.2, 2.0), (16.0, 4.6), (16.7, 4.8), (17.6, 3.2), (18.5, 2.3), (20, 2.4), (21.6, 3.0), (22.5, 3.1), (23.3, 2.2), (26, 2.3), (28.5, 2.5), (29.6, 4.6), (30.3, 4.9), (30.9, 4.4), (31.6, 3.45)])
bd = _vary([(0, -5.6), (2.1, -4.0), (3.4, -2.2), (4.6, -0.6), (6, -1.4), (7.5, -3.6), (9, -3.2), (12, -1.6), (14, 1.6), (15.3, -0.6), (16.5, -1.6), (18.7, -1.8), (20, -1.2), (21.0, 0.4), (22.3, 1.6), (23.5, 0.5), (25.3, -0.4), (27.7, -0.4), (28.6, 0.4), (29.4, 2.2)])
_bz = _vary([(29.4, C(29.4) + 2.2), (30.0, 179.0), (30.5, 183.8), (31.0, 188.3), (31.6, 191.7)])
B_AT = lambda t: (bx(t), C(t) + bd(t) if t < 29.4 else _bz(t))
HOP_ON, HOP_OFF = 22.42, 31.6

paraska = Actor(baba, B_AT(-0.5), 0.0, lips=lips)
paraska.routes = [Dash(baba, -0.5, 18.75, B_AT, 0, 0, step=1.9), Dash(baba, 19.6, HOP_ON, lambda t: B_AT(18.75) if t < 19.61 else tuple(lerp(np.array(B_AT(18.75)), np.array(B_AT(t)), ease(19.6, 20.6, t))), 0, 0, step=1.6)]

ostap = Actor(policai, (-0.9, 50.2), pi - 1.1, lips=lips)
_p1 = [(9.0, -3.4, 50.6), (10.2, -3.2, 55.0), (12.0, -2.8, 65.0), (15.4, -2.7, 84.0), (18.0, -2.6, 101.5), (19.0, -2.6, 105.0), (20.2, -2.8, 105.6), (22.0, -3.8, 113.0), (23.7, -4.6, 123.5)]
_p2 = [(24.8, 4.9, 141.0), (25.4, 4.0, 144.2), (27.7, 3.9, 160.2), (28.3, 4.0, 163.6), (29.2, 4.6, 170.0), (30.0, 5.2, 177.5), (30.65, 5.0, 184.6), (31.4, 1.55, 191.6)]
_run = lambda table: (lambda x, z: lambda t: (x(t), z(t)))(_vary([(t, x) for t, x, _ in table]), _vary([(t, z) for t, _, z in table]))
ostap.routes = [Dash(policai, 9.0, 23.7, _run(_p1), 0.4, 0, step=1.9)]  # he stays above the ledge, out of sight, and
ostap2 = Actor(policai, (4.9, 141.0), 0.0, lips=lips)  # comes out of the side street below
ostap2.routes = [Dash(policai, 24.8, 31.4, _run(_p2), 0, 0.55, step=1.9)]

START = [(-2.6, 3.6, -5.3, 25.5, 0), (-1.65, 6.2, -5.0, 29.0, 1), (1.6, 5.2, -5.1, 27.2, 2), (2.75, 4.6, 5.2, 21.0, 3), (3.7, 2.6, 5.3, 18.5, 0), (-3.4, 7.8, -5.2, 33.5, 2)]
runners = []
for i, (x, dz, xe, ze, who) in enumerate(START):
    a = Actor(FOLK[who], (x, dz), 0.0)
    t1 = 2.6 + 0.16 * i
    way = _vary([(-0.5, 3.5 + dz - 3.0), (0, 3.5 + dz), (1.6, min(ze - 1.2, 3.5 + dz + 10.4)), (t1, ze)])
    side = _vary([(-0.5, x), (0.85, x), (t1 - 0.3, xe), (t1, xe)])
    a.routes = [Dash(FOLK[who], -0.5, t1, lambda t, way=way, side=side: (side(t), way(t)), 0, -E_ * np.sign(xe) + pi * 0.15, step=1.8)]
    runners.append(a)
CROWD = [Actor(FOLK[j % 4], (-1.95 - 0.12 * (j % 2), 188.3 + 1.7 * j), E_ + 0.25 * (-1) ** j) for j in range(7)]
grandson = Actor(onuk, (3.75, 184.6), pi - 0.55)
firemen = [Actor(pozhezhnyk, (2.4 * s, NET - 0.15), -s * 1.0) for s in (-1, 1)]


# ---------- flying bits ----------
def debris(m, t, t0, pieces, o, push=5.0, seed=0, spread=(1.6, 1.4, 0.6), life=3.2, high=6.5):
    """Pieces thrown from o at t0, with gravity, one bounce and a rest on the street."""
    u = t - t0
    if not 0 <= u < life:
        return
    g = np.random.default_rng(seed)
    for piece in pieces:
        a, b, c, d, e, f, h, r = g.random(8)
        v = V(6.5 * (a - 0.5) * 2, high * (0.5 + 0.75 * b), push * (0.55 + 0.8 * c))
        p0 = np.asarray(o) + V(spread[0] * (d - 0.5) * 2, spread[1] * e, spread[2] * (f - 0.5) * 2)
        p = p0 + v * u - up * 9.0 * u * u
        p[0] = np.clip(p[0], -4.9, 4.9)
        z = p[2]
        floor = float(H(z)) + 0.14
        if p[1] < floor:
            hit = (v[1] + np.sqrt(max(0.0, v[1] ** 2 + 36 * max(0.05, p0[1] - floor)))) / 18
            q = max(0.0, u - hit)
            p = p0 + v * hit
            p[0], p[2] = np.clip(p[0] + 0.35 * v[0] * min(q, 0.5), -4.9, 4.9), p[2] + 0.4 * v[2] * min(q, 0.8)
            p[1] = float(H(p[2])) + 0.14 + (max(0.0, 0.9 * sin(pi * q / 0.45)) if q < 0.45 else 0)
            u = hit + min(q, 0.6)
        size = min(1.0, (life - (t - t0)) / 0.4)
        put(m, piece, p, R=rot(9 * a * u) @ tilt(11 * h * u) @ roll(7 * r * u), s=size)


def plank(m, place, yaw=0.0):
    """A broken end of the barrier: painted stripes on a wooden rail, bolts, splinters."""
    k = Kit(m, place, yaw)
    for i in range(3):
        k.soft(-0.36 + 0.36 * i, 0, 0, 0.362, 0.3, 0.1, RED if i % 2 else CREAM, SHINY, e=0.15, n=19, rows=11)
        for y in (-0.08, 0.08):
            k.ball(-0.36 + 0.36 * i, y, 0.05, (0.025, 0.025, 0.015), STEEL, SHINY, n=11, rows=7)
    for y in (-0.17, 0.17):
        k.box(0, y, 0, 1.1, 0.05, 0.12, WOOD, PLANKS)
    for i in range(5):
        k.rod((0.52, -0.13 + 0.06 * i, 0), (0.62 + 0.05 * (i * 3 % 4), -0.14 + 0.065 * i, 0.02), 0.018, "#d9a866", n=7)


def board(m, place, yaw=0.0):
    """A broken board with nails and an iron corner."""
    k = Kit(m, place, yaw)
    k.soft(0, 0, 0, 1.6, 0.18, 0.1, WOOD, PLANKS, e=0.15, n=29, rows=15)
    for s_ in (-1, 1):
        k.box(0.72 * s_, 0, 0, 0.12, 0.2, 0.12, IRON, SHINY)
        for y in (-0.05, 0.05):
            k.ball(0.55 * s_, y, 0.05, (0.022, 0.022, 0.014), STEEL, SHINY, n=11, rows=7)
            k.ball(0.72 * s_, y, 0.06, (0.022, 0.022, 0.014), GOLD, SHINY, n=11, rows=7)
    for i in range(6):
        k.rod((0.78, -0.07 + 0.028 * i, 0), (0.88 + 0.05 * (i * 3 % 4), -0.08 + 0.032 * i, 0.01), 0.014, "#d9a866", n=7)


def rag(m, place, yaw=0.0):
    """A piece of the striped canopy with its scalloped hem."""
    k = Kit(m, place, yaw)
    u = np.linspace(-1, 1, 15)
    wave = lambda x, z: 0.13 * sin(3.1 * x + 2.2 * z)
    for i in range(5):
        x = 0.5 * i - 1.0
        k.sheet([[(x + 0.25 * p, wave(x + 0.25 * p, q), 0.8 * q) for p in u] for q in np.linspace(-1, 1, 9)], RED if i % 2 else CREAM, CLOTH)
        k.sheet([[(x + 0.25 * p, wave(x + 0.25 * p, 1) - q * 0.26 * np.sqrt(max(0.0, 1 - 0.9 * p * p)), 0.8 + 0.02 * q) for p in u] for q in np.linspace(0, 1, 5)], CREAM if i % 2 else RED, CLOTH)
        k.path([(x + 0.25 * p, wave(x + 0.25 * p, 1) + 0.01, 0.81) for p in u[::3]], 0.022, GOLD, CLOTH, n=6)
    k.rod((-1.2, 0.02, -0.82), (1.2, -0.02, -0.82), 0.04, WOOD, PLANKS)


GOODS = [stamp("food", kind=kind, fine=0) for kind in ("tomato", "cabbage", "carrot", "cucumber", "onion", "tomato", "cabbage", "tomato")]


# ---------- the cheese ----------
CUT = WHEN(FRAME - RIM)
CELLS = [(y, z) for y in np.arange(-1.56, 1.7, 0.52) for z in np.arange(-1.56, 1.7, 0.52) if y * y + z * z < 3.4]
CELLS = sorted(CELLS, key=lambda c: -c[1])


def the_cheese(m, t):
    p, R = wheel(t)
    if t < CUT:
        squash = 0.16 * bump(t, 18.72, 19.05) + 0.2 * bump(t, 25.28, 25.62) - 0.1 * bump(t, 23.5, 24.3)
        S = np.diag([1 + 0.4 * squash, 1 - squash, 1 + 0.5 * squash])
        v, i, *_ = stamp(cheese)
        put(m, (v, i), p - up * RIM * squash, R=S @ R)
        if t > 9.98:
            put(m, stamp(salad), p - up * RIM * squash, R=S @ R)
        if t > 15.42:
            put(m, stamp(wrapped), p - up * RIM * squash, R=S @ R)
        z = p[2]
        on_ground = z < RAMP - 5 or z > LAND
        if on_ground and not 18.8 < t < 20.1:  # dust under it, at places it has already passed
            for j in range(5):
                q = (np.floor(z / 1.6) - j) * 1.6
                x = 0.6 * (-1) ** (int(q / 1.6) % 2)
                m.air.powder(V(x, float(H(q)) + 0.15, q - 1.0), (z - q) / 8.5, 0.75)
        if t > 25.28:
            for j in range(3):
                m.air.powder(V(1.3 * (j - 1), float(H(LAND)) + 0.3, LAND), (t - 25.28 - 0.04 * j) / 0.9, 1.7)
        return
    # Behind the wires it is only pieces: each one flies on to its own bread.
    for i, (y, z) in enumerate(CELLS):
        t0 = float(np.interp(FRAME - z, _C, _T))
        c = V(0, road(C(min(t, t0))) + RIM + y, C(min(t, t0)) + z)
        if t < t0:
            put(m, stamp(lump), c, s=(2.3, 1.0, 1.0))
            continue
        for d in (-1, 1):
            j = (2 * i + (d > 0)) % len(BREADS)
            goal = BREADS[(j * 7) % len(BREADS)] + V(0, 0.32 + 0.06 * (2 * i // len(BREADS)), 0)
            T = 0.42 + 0.035 * (goal[2] - FRAME) + 0.1 * ((i * 5) % 7) / 7
            u = min(1.0, (t - t0) / T)
            q = lerp(c + V(0.36 * d, 0, 0), goal, u) + up * (2.6 + 0.12 * (i % 5)) * 4 * u * (1 - u) * 0.6
            w = ease(0.0, 0.7, u)
            spin = 0 if u == 1 else 9 * u * d
            put(m, stamp(lump), q, R=rot(spin + 0.3 * sin(i) * (u == 1)) @ tilt(spin), s=(lerp(1.12, 1.25, w), lerp(1.0, 0.11, w), lerp(1.0, 1.1, w)))
            if u == 1:
                m.air.powder(goal, (t - t0 - T) / 0.35, 0.22)
    m.air.powder(V(0, 2.2, FRAME + 0.4), (t - CUT - 0.05) / 0.7, 1.6)
    m.air.powder(V(0, 1.4, FRAME + 0.8), (t - CUT - 0.3) / 0.7, 1.7)


def things(m, t):
    if t < 7.42:
        put(m, stamp(barrier), V(0, H(BAR), BAR), yaw=pi)
    else:
        debris(m, t, 7.42, [stamp(plank), stamp(board), stamp(plank)] * 4, V(0, H(BAR) + 0.6, BAR), seed=3, push=7)
    if t < 9.93:
        put(m, stamp("stall", text="ОВОЧІ", goods=("tomato", "cabbage", "carrot")), V(0, H(STALL), STALL + 0.6), yaw=pi)
    else:
        debris(m, t, 9.93, GOODS * 6, V(0, H(STALL) + 1.4, STALL), seed=5, push=8, high=8.5)
        debris(m, t, 9.93, [stamp(board), stamp("crate"), stamp(rag)] * 3, V(0, H(STALL) + 2.2, STALL), seed=8, push=6, high=7.5)
        m.air.powder(V(0, H(STALL) + 1, STALL), (t - 9.93) / 0.8, 2.2)
    if 9.0 < t < 15.42:
        tight = pop(t, 12.75, 0.4)
        put(m, stamp(netting), V(0, H(NET) + 0.35 - 0.25 * (1 - tight), NET), yaw=pi, s=(0.9 + 0.1 * tight, 0.55 + 0.45 * tight, 1))
    # the strings of the harp: rolled up until the rope is pulled
    if t > 26:
        fall = ease(30.06, 30.3, t)
        shake = 0.05 * sin(50 * t) * ease(CUT + 0.9, CUT, t) * (t > 30.3)
        put(m, stamp(wires), V(shake, 5.05, FRAME), s=(1, max(0.03, fall), 1))
        k = Kit(m, V(0, 0, 0))
        hand = V(3.55, 1.75 - 0.75 * ease(30.0, 30.22, t), 184.2)
        k.path([(2.95, 5.05, FRAME), (3.3, 3.5, 183.9), tuple(hand), (3.7, 0.7, 184.35), (3.95, 0.05, 184.0)], 0.035, "#f3e2b8", CLOTH, n=8, bend=True)
    if t < 1.0:
        debris(m, t, -0.45, [stamp(board)] * 9, V(0, H(0) + 1.6, 0.5), seed=2, push=9, high=6)
    for i in range(9):  # pigeons take off in front of it
        for z, at in ((14, 1.5), (72, 11.6), (152, 26.0)):
            u = t - at - 0.05 * i
            if -4 < u < 1.8:
                g = np.random.default_rng(i + int(z)).random(3)
                p = V(-3.6 + 7.2 * g[0], 0, z + 4 * g[1])
                fly = max(0.0, u)
                q = p + V((g[0] - 0.5) * 9 * fly, float(H(p[2])) + 5.5 * fly * fly + 1.2 * fly, 3.5 * fly)
                put(m, stamp("bird", t=round(((t * 5 + 0.3 * i) % 1) * 6) / 6 if u > 0 else None), q, yaw=5 * g[2] if u <= 0 else 0.6 * (g[0] - 0.5))
    fountain_life(m, t)


def fountain_life(m, t):
    if 24.75 < t < 27:
        for j in range(4):
            m.air.powder(V(0.9 * (-1) ** j, H(SPLASH) + 0.7, SPLASH - 0.4 + 0.5 * (j > 1)), (t - 24.85 - 0.08 * j) / 0.8, 1.6)


# ---------- people ----------
def people(m, t):
    if t < 5.2:
        for i, a in enumerate(runners):
            s = a.now(t)
            o, A = s["o"], rot(s["yaw"])
            w = ease(2.9, 2.4, t)
            y = float(H(o[2]))
            arms = [(o + up * y + A @ V(0.42 * d + 0.12 * sin(17 * t + i + d), 2.75 + 0.18 * cos(15 * t + 2 * i + d), 0.35), w) for d in (-1, 1)]
            person(m, a, t, mood(t, [(-1, ("fear", "shock", "scared")[i % 3]), (3.4, "surprised")]), *arms, turn=0.5 * sin(5 * t + i) * w)
    baba_paraska(m, t)
    police(m, t)
    fire_brigade(m, t)
    strongman(m, t)
    if t > 27.0:
        pull = ease(29.98, 30.2, t)
        s = grandson.now(t)
        hand = V(3.55, 1.75 - 0.75 * pull, 184.2)
        joy = ease(31.0, 31.3, t)
        face = mood(t, [(27, "determined"), (30.2, "joy")], blinks=(28.8, 32.4, 34.6))
        l = (hand + V(-0.02, 0.16, 0), 1 - joy) if joy < 1 else None
        r = (hand + V(0.04, -0.12, 0), 1.0) if joy < 0.5 else (V(4.2, 2.6 + 0.1 * sin(12 * t), 184.4), joy)
        person(m, grandson, t, face, l, r, lean=0.25 * pull * (1 - joy), bob=0.25 * abs(sin(8 * t)) * joy)
    if t > 25.5:
        for j, a in enumerate(CROWD):
            eat = ease(31.7 + 0.13 * j, 32.0 + 0.13 * j, t)
            o = a.now(t)["o"]
            A = rot(a.now(t)["yaw"])
            chew = 0.04 * sin(14 * t + j)
            up_ = o + A @ V(0.12, 2.02 + chew, 0.66)
            fork = [(o + A @ V(0.34 * d, 1.75 + 0.22 * abs(sin(6 * t + j)), 0.62), 1 - eat) if d < 0 or eat < 0.02 else (lerp(o + A @ V(0.34, 1.75, 0.62), up_, eat), 1.0) for d in (-1, 1)]
            face = mood(t, [(20, ("happy", "smile", "joy", "smug")[j % 4]), (30.7, "surprised"), (31.8 + 0.13 * j, ("joy", "happy")[j % 2])], blinks=(27.5 + 0.2 * j, 33.1 + 0.3 * j))
            _, _, hands = person(m, a, t, face, *fork, nod=0.12 * sin(14 * t + j) * eat)
            if eat > 0.3:
                put(m, stamp(sandwich), hands[1] + V(0, 0.02, 0) + A @ V(0, 0, 0.05), yaw=a.now(t)["yaw"], s=0.62)


def baba_paraska(m, t):
    x, z = B_AT(t)
    talk = lips.speaking(t, "baba")
    face = mood(t, [(-1, "determined"), (4.0, "angry"), (5.9, "determined"), (7.6, "joy"), (9.4, "determined"), (10.9, "happy"), (13.6, "angry"), (15.6, "smug"), (18.7, "shock"), (20.2, "determined"), (22.5, "joy"), (25.7, "determined"), (27.7, "happy"), (29.5, "determined"), (30.8, "joy"), (32.2, "smug"), (34.3, "happy")], blinks=(1.2, 3.3, 6.4, 8.8, 12.1, 16.3, 19.3, 21.5, 26.5, 29.2, 32.5, 34.1))
    if t < HOP_ON:
        o = paraska.now(t)["o"]
        g = o + up * float(H(o[2]))
        left = right = None
        shout = ease(4.05, 4.25, t) * ease(6.0, 5.8, t)
        wave = ease(13.7, 13.9, t) * ease(15.6, 15.4, t)
        turn = 0.0
        if shout:
            left, right = ((g + V(0.62 * d, 2.35 + 0.28 * sin(15 * t + d), 0.6), shout) for d in (-1, 1))
        if wave:
            right = (g + V(0.6 + 0.4 * sin(14 * t), 2.6, 0.5), wave)
            left = (g + V(-0.2, 1.85, 0.75), wave)
        hands_on_knees = ease(19.0, 19.2, t) * ease(20.0, 19.8, t)
        grab = ease(22.0, 22.35, t)
        if grab:
            q = scooter_at(t)
            left, right = ((q + V(0.45 * d, 2.02, 0.64), grab) for d in (-1, 1))
        person(m, paraska, t, face, left, right, turn=turn - 0.45 * ease(18.9, 19.1, t) * ease(20.1, 19.9, t), nod=-0.1 * talk + 0.04 * sin(9 * t) * talk, lean=0.12 * hands_on_knees, power=1.4)
        if t > 20.4:
            put(m, stamp(scooter), scooter_at(t))
        return
    q = scooter_at(t)
    ride = ease(HOP_OFF, HOP_OFF - 0.25, t)
    air = bump(t, 23.75, 25.25)
    if t < HOP_OFF:
        yaw = scooter_yaw(t)
        A = rot(yaw)
        kick = 0.5 + 0.5 * sin(9 * t)
        on = ease(22.42, 22.7, t)
        ground = (1 - air) * ease(23.7, 23.5, t) + (1 - air) * ease(25.3, 25.5, t)
        o = q + up * (0.32 + 0.16 * (1 - on))
        push = q + A @ V(0.42, 0.06 + 0.3 * kick, -0.9 + 1.2 * kick)
        fly = q + A @ V(0.5, 0.95 + 0.15 * sin(7 * t), -1.25)
        feet = [(q + A @ V(-0.06, 0.34, 0.12), None, A), (lerp(fly, push, np.clip(ground, 0, 1)), None, A)]
        point = ease(27.9, 28.1, t) * ease(29.2, 29.0, t)
        hands = [q + A @ V(0.45 * d, 2.05, 0.62) for d in (-1, 1)]
        hands[1] = lerp(hands[1], q + A @ V(0.7, 2.75 + 0.25 * sin(12 * t), 0.7), point)
        loose(m, t, baba, o, yaw, feet, hands, face, who="baba", power=1.5, lean=0.2 + 0.18 * air, nod=-0.14 - 0.1 * air, bob=0.05 * abs(sin(9 * t)))
        put(m, stamp(scooter), q, yaw=yaw)
        return
    # by the table: a sandwich, a bite, the answer
    o = q
    yaw = 0.12  # she has turned before she steps down: the feet stay where they are
    A = rot(yaw)
    take = ease(31.75, 32.0, t)
    bite = ease(32.12, 32.3, t) * ease(32.85, 32.62, t)
    thumb = ease(34.2, 34.45, t)
    hold = lerp(o + A @ V(-0.35, 1.55, 0.8), o + A @ V(-0.06, 2.02, 0.7), bite)
    left = hold
    right = lerp(lerp(o + A @ V(0.5, 1.2, 0.3), hold + A @ V(0.36, 0, 0), bite), o + A @ V(1.0, 2.5 + 0.08 * sin(11 * t), -0.15), thumb)
    count = ease(33.4, 33.6, t) * ease(34.25, 34.1, t)
    right = lerp(right, o + A @ V(0.55, 2.0 + 0.1 * sin(12 * t), 0.75), count)
    hop = 0.12 * abs(sin(10 * t)) * bite
    head, hh = loose(m, t, baba, o, yaw, None, [left, right], face, who="baba", power=1.5, nod=0.07 * sin(16 * t) * bite + 0.04 * sin(8 * t) * talk, lean=0.05, turn=-0.12 * thumb, bank=0.05 * sin(5 * t) * talk, bob=0.02 * hop)
    if take > 0.2:
        put(m, stamp(sandwich), left + V(0.16, 0.05, 0.02), yaw=yaw, s=0.85 * take)
    put(m, stamp(scooter), V(4.6, 0, 191.2), yaw=0.5)


def scooter_yaw(t):
    a, b = np.array(B_AT(t + 0.06)), np.array(B_AT(t - 0.06))
    return float(np.arctan2(a[0] - b[0], max(0.05, a[1] - b[1]))) * ease(22.4, 22.8, t) * ease(31.6, 31.3, t) + 0.12 * ease(31.3, 31.6, t)


def scooter_at(t):
    if t < 22.35:  # it leans on the wall until she takes it
        x, z = B_AT(22.35)
        return V(x, float(H(z)), z)
    x, z = B_AT(t)
    return V(x, road(z) if t < 28.6 else float(H(z)), z)


def police(m, t):
    talk = lips.speaking(t, "policai")
    face = mood(t, [(-1, "determined"), (5.9, "angry"), (7.25, "shock"), (8.9, "angry"), (12.5, "scared"), (18.8, "surprised"), (20.6, "shock"), (25.4, "scared"), (27.8, "fear"), (30.8, "shock"), (31.4, "surprised"), (32.7, "neutral"), (34.6, "happy")], blinks=(5.4, 6.6, 9.6, 14.2, 17.3, 21.2, 26.4, 28.6, 32.0, 33.7, 35.2))
    if 3.0 < t < 9.0:
        knock = ease(7.42, 7.85, t)
        o = lerp(V(-0.9, 0, 50.2), V(-3.4, 0, 50.6), knock)
        spin = 7.0 * 2 * pi * ease(7.42, 8.95, t) * 0.5
        yaw = lerp(pi - 1.1, 0.4 + 2 * pi, knock) + spin
        lift = 1.5 * bump(t, 7.42, 7.9)
        A = rot(yaw)
        y = float(H(o[2])) + lift
        halt = ease(5.9, 6.05, t) * ease(7.4, 7.3, t)
        docs = ease(6.6, 6.75, t)
        rest = [o + A @ V(0.55 * d, 1.35, 0.25) + up * y for d in (-1, 1)]
        dizzy = [o + A @ V(1.05 * d, 2.2, 0) + up * y for d in (-1, 1)]
        right = lerp(rest[1], o + A @ V(0.35, 2.3 + 0.08 * sin(14 * t) * talk, 1.0) + up * y, halt)
        left = lerp(rest[0], o + A @ V(-0.4, 1.9, 0.9 + 0.12 * sin(12 * t)) + up * y, halt * docs)
        w = ease(7.42, 7.55, t) * ease(9.0, 8.8, t)
        feet = [(o + A @ V(0.2 * d, 0.0, 0.05 * d) + up * float(H(o[2] + (A @ V(0.2 * d, 0, 0.05 * d))[2])) + up * lift, None if 7.3 < t else 0, A) for d in (-1, 1)]
        loose(m, t, policai, o + up * y, yaw, feet, [lerp(left, dizzy[0], w), lerp(right, dizzy[1], w)], face, who="policai", power=1.4, nod=0.06 * sin(12 * t) * talk, lean=0.1 * halt, bank=0.12 * sin(9 * t) * w)
    elif t >= 9.0:
        man = ostap if t < 24.8 else ostap2
        s = man.now(t)
        o = s["o"]
        A = rot(s["yaw"])
        g = o + up * float(H(o[2]))
        left = right = None
        turn = 0.0
        if 25.5 < t < 28:
            w = ease(25.6, 25.8, t) * ease(27.7, 27.4, t)
            turn = -0.55 * w * ease(26.6, 26.3, t)
            right = (g + A @ V(0.45, 2.1 + 0.12 * sin(13 * t), 1.05), w)
        if t > 31.1:
            w = ease(31.25, 31.45, t) * ease(33.0, 32.7, t)
            left, right = ((g + A @ V(0.75 * d, 1.85 + 0.08 * sin(12 * t), 0.55), w) for d in (-1, 1))
            turn = 0.62 * ease(31.2, 31.4, t)
            eat = ease(34.3, 34.6, t)
            if eat > 0:
                left = (g + A @ V(-0.02, 1.95, 0.7), eat)
        _, _, hands = person(m, man, t, face, left, right, turn=turn, nod=0.05 * sin(10 * t) * talk, power=1.4)
        if t > 34.35:
            put(m, stamp(sandwich), hands[0] + V(0.1, 0.05, 0), yaw=s["yaw"], s=0.75 * ease(34.35, 34.5, t))


LET_GO = 24.1


def fire_brigade(m, t):
    if not 9.0 < t < 27.5:
        return
    for i, (a, s) in enumerate(zip(firemen, (-1, 1))):
        face = mood(t, [(5, "determined"), (14.0, "surprised"), (15.3, "shock"), (18.8, "scared"), (20.4, "laugh"), (23.4, "fear"), (25.2, "surprised")], blinks=(11 + 0.2 * s, 13.2 + 0.1 * s, 17.1, 21.7, 26.1))
        if t < 15.42:
            o = a.now(t)["o"]
            g = o + up * float(H(o[2]))
            pull = pop(t, 12.75, 0.4)
            left, right = ((V(1.7 * s, H(NET) + 0.45 + (1.85 if d * s < 0 else 0.9) * (0.55 + 0.45 * pull), NET + 0.02), 1.0) for d in (1, -1))
            head, A, _ = person(m, a, t, face, left, right, lean=-0.12 * pull, bank=0.07 * s * pull, turn=0.35 * s * ease(13.8, 14.0, t))
            put(m, stamp(fire_helmet), head, R=A)
            continue
        # on the belly behind the cheese, holding the ends of the net
        down = ease(15.42, 15.95, t)
        close = 1.0 * bump(t, 18.72, 20.9)
        z = C(t) - 4.8 + close
        x = s * (1.25 + 0.35 * sin(3.1 * t + 2 * i))
        start = V(2.4 * s, H(NET), NET - 0.15)
        if t < LET_GO:
            belly = V(x, float(H(z)) + 0.42 + 0.1 * abs(sin(11 * t + i)), z)
            z2 = C(LET_GO) - 4.8
        else:
            u = t - LET_GO
            z0 = C(LET_GO) - 4.8
            T = 0.85 + 0.1 * i
            v = min(1.0, u / T)
            belly = lerp(V(s * 1.25, float(H(z0)) + 0.5, z0), V(1.5 * s, H(SPLASH) + 0.6, SPLASH + 0.75), v) + up * 7.5 * v * (1 - v)
        sit = ease(LET_GO + 0.7, LET_GO + 0.95, t)
        lying = V(0, 0, 0)
        hip = lerp(start + up * measure(pozhezhnyk).hip + up * 1.6 * sin(pi * down), belly, down)
        o = hip - up * measure(pozhezhnyk).hip
        yaw = lerp(-1.0 * s, 0.0, down) if t < LET_GO else 0.35 * sit * s
        A = rot(yaw)
        lean = 1.42 * down * (1 - sit)
        back = lerp(A @ V(0, -1.25, 0), A @ V(0, 0.0, -1.35), down * (1 - sit))
        front = A @ V(0, 0.0, 0.62)
        feet = [(hip + A @ V(0.24 * d, 0, 0) + lerp(back, front, sit) + up * 0.14 * sin(16 * t + 2 * d + i), None, A) for d in (-1, 1)]
        wheel_p, _ = wheel(t)
        rope = wheel_p + V(0.8 * s, -0.4, -1.7)
        reach = hip + A @ V(0, 0.15, 1.75)
        if t < LET_GO:
            hands = [reach + V(0.14 * d, 0, 0) for d in (-1, 1)]
            k = Kit(m, V(0, 0, 0))
            mid = (rope + reach) / 2 - up * 0.12
            k.path([tuple(reach - V(0, 0, 0.2)), tuple(reach), tuple(mid), tuple(rope)], 0.045, "#c9662a", CLOTH, n=7)
        else:
            hands = [hip + A @ V(0.85 * d, 1.35 + 0.25 * sin(15 * t + d), 0.3) for d in (-1, 1)]
        head, A2 = loose(m, t, pozhezhnyk, o, yaw, feet, hands, face, name=f"pozhezhnyk{i}", lean=lean, nod=-1.0 * down * (1 - sit))
        put(m, stamp(fire_helmet), head, R=A2)
        if t < LET_GO and down > 0.6 and not 18.9 < t < 20.2:
            for j in range(3):
                q = (np.floor(z / 1.5) - j) * 1.5
                m.air.powder(V(x, float(H(q)) + 0.12, q), (z - q) / 5.5, 0.5)


def strongman(m, t):
    if not 12.0 < t:
        return
    face = mood(t, [(5, "smug"), (18.6, "determined"), (18.8, "rage"), (19.35, "smug"), (19.82, "shock"), (20.6, "fear"), (22.4, "scared"), (23.6, "shock"), (25.6, "fear"), (30.4, "shock"), (31.4, "joy")], blinks=(16.6, 18.2, 21.1, 22.9, 26.9, 29.3, 32.2, 34.0))
    b = measure(sylach)
    p, _ = wheel(t)
    if t < 19.85:
        slip = 0.28 * ease(18.72, 19.0, t)
        o = V(0, 0, MAN + slip)
        A = rot(pi)
        y = float(H(o[2]))
        flex = ease(16.8, 17.2, t) * ease(18.45, 18.3, t)
        shove = ease(18.35, 18.65, t)
        shaky = 0.03 * sin(60 * t) * ease(18.72, 18.8, t)
        hands = []
        for d in (-1, 1):
            rest = o + A @ V(1.0 * d, 1.3, 0.2) + up * y
            muscle = o + A @ V(1.25 * d, 2.75 + 0.06 * sin(8 * t), 0.25) + up * y
            hold = V(-0.5 * d + shaky, float(H(MAN)) + 1.75, p[2] + 2.02)
            hands.append(lerp(lerp(rest, muscle, flex), hold, shove))
        feet = [(o + A @ V(0.42 * d, 0, 0.1 - 0.75 * shove * (d > 0) + 0.25 * shove * (d < 0)) + up * float(H(o[2] - (0.1 - 0.75 * shove * (d > 0)))), None, A) for d in (-1, 1)]
        loose(m, t, sylach, o + up * (y - 0.12 * shove), pi, feet, hands, face, who="sylach", power=1.3, lean=0.3 * shove, bank=0.02 * sin(50 * t) * shove, nod=-0.05, turn=-1.15 * ease(18.95, 19.15, t))
        if t > 18.72:
            m.air.powder(V(0, y + 0.1, MAN + 0.6), (t - 18.72) / 0.8, 1.1)
        return
    top = p + up * RIM
    if t < 30.42:  # on the top of the cheese, as on a barrel
        u = ease(19.85, 20.4, t)
        a = V(0, float(H(MAN)), MAN + 0.28)
        o = lerp(a, top, u) + up * 3.4 * u * (1 - u)
        yaw = pi * (1 - u)
        A = rot(yaw)
        rate = 15 if t < 23.62 or t > 25.3 else 22
        feet = [(o + A @ V(0.36 * d, 0.5 * max(0.0, sin(rate * t + (0 if d < 0 else pi))) - 0.03, 0.42 * cos(rate * t + (0 if d < 0 else pi))), None, A) for d in (-1, 1)]
        wob = 0.17 * sin(3.4 * t)
        hands = [o + A @ V(1.35 * d, 2.15 + 0.75 * sin(7 * t + (1.6 if d > 0 else 0)), 0.15) for d in (-1, 1)]
        loose(m, t, sylach, o - up * 0.12, yaw, feet, hands, face, who="sylach", lean=0.12 * sin(5 * t), bank=wob * u, bob=0.05 * abs(sin(rate * t)))
        return
    # jumps off onto the beam of the harp and sits there
    u = ease(30.42, 30.95, t)
    a = wheel(30.42)[0] + up * RIM
    seat = V(-1.95, 5.72, FRAME)
    hip = lerp(a + up * b.hip, seat + up * 0.4, u) + up * 1.5 * sin(pi * u)
    feet = [(lerp(a + V(0.36 * d, 0, 0), seat + V(0.36 * d, -0.85, 0.85 + 0.2 * sin(6 * t + 2 * d)), u), None, rot(0)) for d in (-1, 1)]
    wave = ease(31.4, 31.7, t)
    hands = [hip + V(1.25 * d, lerp(1.9, 0.2 if d < 0 else 1.9 + 0.25 * sin(11 * t), wave), 0.25) for d in (-1, 1)]
    loose(m, t, sylach, hip - up * b.hip, 0.0, feet, hands, face, lean=0.05, turn=0.2)


def animate(m, t):
    the_cheese(m, t)
    things(m, t)
    people(m, t)


# ---------- the camera rides with the cheese ----------
# time, eye and aim: x, height over the street, z ahead of the cheese; the field of view
RIDE = [
    (-1.0, (0.3, 2.1, 15.4), (0.0, 2.2, 1.0), 56),
    (0.0, (0.3, 2.1, 15.0), (0.0, 2.2, 1.0), 56),  # "Усе місто": they run at us
    (1.4, (0.5, 1.8, 13.4), (0.1, 2.1, 1.0), 53),  # "сиру"
    (2.3, (3.6, 1.8, 8.0), (0.9, 1.9, -0.8), 53),  # "баба Параска"
    (3.3, (4.4, 1.9, 4.6), (1.5, 1.7, -2.4), 52),
    (4.4, (3.9, 1.9, 4.6), (1.95, 1.8, -0.9), 47),  # "Не чіпайте!"
    (5.4, (4.3, 2.3, 7.0), (1.5, 1.9, 0.6), 50),
]
PLACED = [  # the same, but z is a place in the street
    (6.15, (3.6, 2.3, 47.9), (-0.7, 2.0, 49.9), 48),  # "Стояти!"
    (7.0, (3.8, 2.3, 48.4), (-0.6, 1.95, 49.8), 50),
    (7.6, (4.3, 2.5, 50.0), (-0.6, 2.0, 49.0), 54),  # the barrier flies
]
RIDE2 = [
    (8.45, (3.75, 2.6, 9.6), (0.0, 1.9, 0.4), 54),  # round the stall
    (8.85, (3.3, 2.5, 12.6), (0.0, 2.1, 1.0), 54),
    (9.4, (1.3, 2.3, 12.9), (0.0, 2.3, 1.5), 54),  # the stall in front of the lens
    (10.0, (1.7, 2.5, 12.2), (0.1, 2.5, 1.0), 55),  # "базар"
    (11.0, (3.4, 2.4, 7.4), (0.2, 2.1, 0.0), 50),  # "салатом"
]
NETTED = [
    (12.0, (0.9, 3.4, 97.0), (0.0, 2.1, 88.0), 58),  # over the net, before it is up
    (12.6, (0.3, 2.3, 101.0), (0.0, 2.2, 92.0), 58),  # "натягують"
    (13.4, (0.3, 2.2, 100.4), (0.1, 2.1, 91.0), 56),  # "сітку"
    (14.0, (0.1, 2.2, 98.4), (0.9, 2.1, 88.0), 46),  # "Геть сітку!"
    (14.9, (0.2, 2.2, 97.2), (1.2, 2.1, 89.5), 46),  # "Запізнимося!"
]
RIDE2B = [
    (15.35, (1.5, 2.3, 7.6), (1.4, 2.0, 0.4), 50),
    (15.85, (3.4, 2.9, 6.0), (0.7, 1.6, -2.0), 52),
    (16.45, (4.3, 3.0, 2.6), (0.75, 1.2, -4.4), 50),  # "пожежники їдуть"
    (17.0, (4.4, 2.8, 2.2), (0.2, 1.8, 0.5), 53),
]
PLACED2 = [
    (17.4, (3.7, 2.2, 107.4), (0.2, 2.3, 111.7), 52),  # "Я його зупиню!"
    (18.4, (4.6, 2.3, 107.6), (0.0, 2.3, 110.9), 54),
    (19.2, (5.4, 2.5, 113.0), (0.0, 2.3, 111.7), 68),  # "на пів секунди"
    (19.9, (4.6, 2.2, 114.0), (0.0, 3.0, 110.2), 56),
]
RIDE3 = [
    (20.6, (2.5, 1.9, 10.4), (0.0, 4.0, 0.3), 56),  # "І біжить"
    (21.4, (1.7, 1.8, 9.4), (0.3, 3.8, 0.2), 56),  # "зверху"
    (22.3, (4.8, 1.9, 6.4), (2.0, 2.2, 0.9), 54),  # "хапає самокат"
    (23.0, (4.6, 2.0, 6.6), (1.6, 2.4, 0.6), 54),
    (23.7, (4.8, 2.6, 8.8), (0.9, 4.0, 0.8), 58),
]
PLACED3 = [
    (24.4, (4.7, 1.9, 143.5), (0.6, 6.6, 136.5), 62),  # "над фонтаном": it flies over
    (25.0, (4.6, 1.9, 148.4), (0.8, 4.0, 141.8), 58),
]
RIDE4 = [
    (25.8, (3.9, 2.1, 7.0), (2.6, 2.1, -0.2), 50),  # "Бабцю"
    (26.6, (4.4, 2.2, 6.2), (2.9, 2.1, -0.2), 48),
    (27.4, (3.4, 2.3, 7.0), (2.4, 2.1, 0.0), 50),  # "людей"
    (28.3, (3.5, 2.2, 6.2), (2.45, 2.2, 0.2), 45),  # "Знаю!"
    (29.0, (3.2, 2.3, 7.2), (2.7, 2.2, 0.8), 48),
    (29.35, (2.8, 2.4, 9.0), (2.3, 2.3, 1.0), 51),
]
PLACED4 = [
    (29.7, (1.8, 2.6, 187.5), (1.7, 2.4, 179.5), 54),
    (30.05, (1.9, 2.8, 191.8), (1.9, 2.4, 184.0), 52),  # "смикає"
    (30.7, (2.0, 3.3, 197.4), (0.7, 2.5, 185.0), 52),  # the cheese goes through the strings
    (31.3, (2.9, 2.6, 199.0), (1.7, 2.1, 191.0), 49),  # "То ви це"
    (32.0, (3.2, 2.4, 198.6), (2.6, 2.05, 191.6), 46),
    (33.0, (3.5, 2.25, 197.7), (2.75, 2.1, 191.7), 42),  # "Кур'єр"
    (34.2, (3.6, 2.25, 197.6), (2.7, 2.15, 191.7), 43),  # "гірка"
    (35.9, (4.6, 3.3, 201.2), (1.0, 2.1, 191.0), 56),  # the whole table eats
    (37.0, (4.7, 3.35, 201.4), (1.0, 2.1, 191.0), 56),
]


def camera():
    rows = []
    for table, rides in ((RIDE, 1), (PLACED, 0), (RIDE2, 1), (NETTED, 0), (RIDE2B, 1), (PLACED2, 0), (RIDE3, 1), (PLACED3, 0), (RIDE4, 1), (PLACED4, 0)):
        for t, e, a, f in table:
            c = C(t) if rides else 0.0
            rows.append((t, e[0], e[1], e[2] + c - C(t), a[0], a[1], a[2] + c - C(t), f))
    rows = np.array(rows)
    way = PchipInterpolator(rows[:, 0], rows[:, 1:])
    keys = []
    for t in np.arange(rows[0, 0], rows[-1, 0], 0.1):
        x, y, z, u, v, w, f = way(t)
        z, w = z + C(t), w + C(t)
        ground = lambda q: float(np.mean(H(q + np.linspace(-2, 2, 9))))
        keys.append((float(t), (x, ground(z) + y, z), (u, ground(w) + v, w), float(f)))
    return keys


take = Shot("street", 0, camera(), light="street", shadow=((0, 8, 98), 125), sd=0.17)
scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=())
