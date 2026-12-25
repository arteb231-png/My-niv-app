"""«Спиною до свята»: a boy turns his snowmen to the wall, and only the last three seconds show what they look at.

One take of 47.1 s in a snowy courtyard on Christmas Eve. The camera ends behind the window, where the snowmen have faces.
Every time below is taken from words.json; the comment after a time names the word it belongs to.
"""

from math import cos, pi, sin

import numpy as np

from engine import places, props
from engine.animation import mood, sit
from engine.camera import Shot
from engine.characters.presets import cake_boy, granny, halia, hero, petro
from engine.core import V, ease, lerp, roll, rot, tilt, up
from engine.kit import BRICK, CEILING, CLOTH, GLASS, GLOW, PAPER, PLANKS, SHINY, Kit, shade
from engine.lips import Lips
from engine.scene import Scene
from engine.staging import Actor, bump, pop, put, stamp

lips = Lips(__file__)
LENGTH = 47.1
E_ = pi / 2
RED, GOLD, CREAM, INK, TEAL, BLUE = "#d23a2e", "#eab02e", "#fff3d6", "#211712", "#2f8f8a", "#2f4a7a"
SNOWY, COAL, IRON, WOOD = "#f4f7ff", "#2b2630", "#4a4d5c", "#7a4a2c"

# ---------- cast ----------
plain = dict(band=False, stripes=False, dots=False, emblem=None, panel=False, cuffs=False)
matviy = cake_boy.remix(
    "matviy",
    body=dict(torso=0.2, thigh=0.145, shin=0.145),
    head=dict(shape="circle", skin="#f6d9bd", hair=dict(style="short", color="#c98a3c")),
    face=dict(eyes="button", brows="thin", browColor="#a86f2c", blush=1.6, extras=["freckles"]),
    clothes=dict(top=dict(type="jacket", color="#f0b72e", shirt="#e8532f", pattern=plain), bottom=dict(type="trousers", color="#3d5fa3"), shoes=dict(type="boots", color="#c2412f")),
    accessories=[],
)
dvirnyk = petro.remix(
    "dvirnyk",
    body=dict(torso=0.31, thigh=0.25, shin=0.25, torsoW=1.2),
    head=dict(shape="wide", skin="#eec39c", hair=dict(style="balding", color="#a9a4a0")),
    face=dict(eyes="oval", brows="bushy", browColor="#8b8580", blush=1.1, extras=["moustache", "wrinkles"]),
    clothes=dict(top=dict(type="jacket", color="#e06a25", shirt="#39424f", pattern=plain), bottom=dict(type="trousers", color="#39424f"), shoes=dict(type="boots", color="#2e2a30")),
    accessories=[],
)
roza = halia.remix(
    "roza",
    body=dict(torso=0.29, thigh=0.235, shin=0.23, torsoW=1.05),
    head=dict(shape="egg", skin="#d9a57c", hair=dict(style="curls", color="#3b2320")),
    face=dict(eyes="oval", brows="thin", browColor="#3b2320", blush=1.0, extras=[]),
    clothes=dict(top=dict(type="dress", color="#7d3f97", pattern=plain), bottom=dict(type="none"), shoes=dict(type="boots", color="#4b2a55")),
    accessories=[dict(type="beret", color="#f0c9d8")],
)
yurko = hero.remix(
    "yurko",
    body=dict(torso=0.29, thigh=0.29, shin=0.29, torsoW=0.88),
    head=dict(shape="tallOval", skin="#f3dcc2", hair=dict(style="spiky", color="#2f7f86")),
    face=dict(eyes="sleepy", brows="brush", blush=0.8, extras=[]),
    clothes=dict(top=dict(type="hoodie", color="#5a57a8", pattern=plain), bottom=dict(type="trousers", color="#2c3148"), shoes=dict(type="sneakers", color="#f1f1f4")),
    accessories=[],
)
lida = granny.remix(
    "lida",
    head=dict(shape="circle", skin="#f4dcc6", hair=dict(style="bun", color="#f3f0ec")),
    clothes=dict(top=dict(type="jacket", color="#4f8f7b", shirt="#fff3e2", pattern=plain), bottom=dict(type="skirt", color="#6a4a5c", length=0.4, flare=0.1, band=True), shoes=dict(type="shoes", color="#b85a4a")),
    accessories=[dict(type="glasses", style="round", color="#8a5a33"), dict(type="scarf", color="#f0ddb0", tail=False)],
)
CAST = (matviy, dvirnyk, roza, yurko, lida)


# ---------- new props ----------
def snowman(m, place, yaw=0.0, s=1.0, nose=True):
    """Three rolled balls with prints of mittens; coal eyes, a crooked smile, a carrot, buttons, twigs. The face looks to +Z."""
    k = Kit(m, place, yaw, s)
    for j, (y, r) in enumerate(((0.62, 0.74), (1.5, 0.56), (2.2, 0.42))):
        k.ball(0, y, 0, (r, 0.93 * r, r), shade(SNOWY, -0.02 * j), n=41, rows=25)
        g = np.random.default_rng(j + 3)
        for i in range(16 - 3 * j):  # lumps left by the mittens
            a, h = g.uniform(0, 2 * pi), g.uniform(-0.55, 0.75)
            q = np.sqrt(1 - h * h)
            d = g.uniform(0.18, 0.34)
            k.ball((1.03 - d) * r * q * cos(a), y + (0.96 - d) * r * h, (1.03 - d) * r * q * sin(a), r * d, shade(SNOWY, -0.05 * g.random()), n=11, rows=7)
    k.turn(0, 0.0, 0, [1.0, 0.86, 0.7, 0.001], [0, 0.07, 0.13, 0.13], SNOWY)
    for d in (-1, 1):
        k.ball(0.15 * d, 2.3, 0.385, (0.055, 0.065, 0.04), COAL, SHINY, n=13, rows=9)
        k.ball(0.165 * d, 2.32, 0.42, 0.014, "#ffffff", GLOW, n=7, rows=5)
        k.path([(0.25 * d, 2.4, 0.33), (0.17 * d, 2.465, 0.35), (0.08 * d, 2.475, 0.35)], 0.017, WOOD, n=6)
        k.ball(0.25 * d, 2.15, 0.33, (0.075, 0.05, 0.03), "#f3a6a0", CLOTH, n=11, rows=7)
        k.path([(0.45 * d, 1.62, 0.05), (0.72 * d, 1.75, 0.12), (0.98 * d, 1.98, 0.2)], [0.042, 0.034, 0.022], WOOD, bend=True)
        k.path([(0.8 * d, 1.82, 0.14), (0.92 * d, 1.8, 0.24), (1.02 * d, 1.84, 0.3)], [0.024, 0.018, 0.01], WOOD, n=7)
        k.path([(0.86 * d, 1.87, 0.16), (0.88 * d, 2.02, 0.14), (0.86 * d, 2.12, 0.16)], [0.02, 0.015, 0.008], WOOD, n=7)
    for i in range(7):
        a = -0.62 + 1.24 * i / 6
        k.ball(0.31 * sin(a), 1.985 + 0.24 * a * a, 0.385 - 0.05 * abs(a), 0.028, COAL, SHINY, n=9, rows=7)
    if nose:
        k.turn(0, 2.22, 0.36, [0.075, 0.066, 0.045, 0.001], [0, 0.12, 0.3, 0.48], "#ef7d22", R=tilt(E_), n=15)
        for i in range(4):
            k.turn(0, 2.22, 0.42 + 0.08 * i, [0.068 - 0.011 * i, 0.07 - 0.011 * i], [0, 0.012], "#d9651a", R=tilt(E_), n=15)
    for y, z in ((1.7, 0.53), (1.48, 0.565), (1.26, 0.52)):
        k.ball(0, y, z, (0.05, 0.05, 0.03), COAL, SHINY, n=11, rows=7)


def knit_hat(m, place, yaw=0.0, s=1.0, colour="#d3372c", band="#fff3d6"):
    """A child's knitted hat with a snowflake stripe and a pompon; the place is the middle of the head."""
    k = Kit(m, place, yaw, s)
    y, r = np.linspace(0.14, 0.66, 9), 0.55 * np.sqrt(np.clip(1 - (np.linspace(0.0, 1.0, 9)) ** 2.6, 0, 1)) + 0.002
    k.turn(0, 0, -0.02, list(r), list(y), colour, CLOTH, n=45, round=True)
    for i in range(44):  # a ribbed fold
        a = i * 2 * pi / 44
        k.path([(0.555 * cos(a), 0.1, 0.555 * sin(a) - 0.02), (0.585 * cos(a), 0.18, 0.585 * sin(a) - 0.02), (0.56 * cos(a), 0.3, 0.56 * sin(a) - 0.02)], 0.05, shade(colour, -0.1 * (i % 2)), CLOTH, n=7, bend=True)
    k.turn(0, 0.36, -0.02, [0.545, 0.553, 0.53], [0, 0.03, 0.09], band, CLOTH, n=45)
    for i in range(14):
        a = i * 2 * pi / 14
        k.ball(0.55 * cos(a), 0.4, 0.55 * sin(a) - 0.02, (0.03, 0.03, 0.03), TEAL, CLOTH, n=8, rows=6)
    for i in range(40):
        h = 1 - 2 * (i + 0.5) / 40
        q = np.sqrt(1 - h * h)
        k.ball(0.1 * q * cos(2.4 * i), 0.76 + 0.1 * h, 0.1 * q * sin(2.4 * i) - 0.02, 0.045, shade(band, -0.05 * (i % 3)), CLOTH, n=8, rows=6)


def ushanka(m, place, yaw=0.0, s=1.0, colour="#6b4a38", fur="#c9a27a"):
    """A warm winter hat with ear flaps; the place is the middle of the head."""
    k = Kit(m, place, yaw, s)
    k.turn(0, 0, -0.02, [0.57, 0.58, 0.52, 0.34, 0.001], [0.12, 0.38, 0.58, 0.7, 0.73], colour, CLOTH, n=41, round=True)
    for i in range(6):
        a = i * pi / 3
        k.path([(0.57 * cos(a), 0.4, 0.57 * sin(a) - 0.02), (0.44 * cos(a), 0.655, 0.44 * sin(a) - 0.02), (0.05 * cos(a), 0.745, 0.05 * sin(a) - 0.02)], 0.012, shade(colour, -0.3), CLOTH, n=6, bend=True)
    k.ball(0, 0.745, -0.02, (0.05, 0.03, 0.05), shade(colour, -0.2), CLOTH, n=11, rows=7)
    g = np.random.default_rng(4)
    for i in range(46):  # the fur band
        a = i * 2 * pi / 46
        k.ball(0.58 * cos(a), 0.2 + 0.03 * sin(3 * i), 0.58 * sin(a) - 0.02, (0.085, 0.13, 0.085), shade(fur, g.uniform(-0.12, 0.12)), CLOTH, n=9, rows=7)
    for i in range(7):  # the front flap
        k.ball(-0.27 + 0.09 * i, 0.32 + 0.02 * (i % 2), 0.53 - 0.05 * abs(i - 3) / 3, (0.085, 0.17, 0.07), shade(fur, g.uniform(-0.1, 0.12)), CLOTH, n=9, rows=7)
    for d in (-1, 1):
        k.soft(0.57 * d, -0.13, 0.0, 0.12, 0.52, 0.42, colour, CLOTH, R=roll(0.08 * d), e=0.6)
        for i in range(12):
            a = i * 2 * pi / 12
            k.ball(0.555 * d, -0.13 + 0.23 * sin(a), 0.19 * cos(a), (0.075, 0.075, 0.075), shade(fur, g.uniform(-0.12, 0.1)), CLOTH, n=8, rows=6)
        k.path([(0.57 * d, -0.36, 0.02), (0.56 * d, -0.5, 0.06), (0.53 * d, -0.62, 0.05)], 0.014, INK, CLOTH, n=6, bend=True)


def headphones(m, place, yaw=0.0, s=1.0, colour="#ef5d8f"):
    """Big headphones on the head; the place is the middle of the head."""
    k = Kit(m, place, yaw, s)
    a = np.linspace(-0.12, pi + 0.12, 27)
    k.path([(0.57 * cos(u), 0.02 + 0.63 * sin(u), 0) for u in a], 0.038, "#2c3148", SHINY, n=11)
    k.path([(0.545 * cos(u), 0.01 + 0.6 * sin(u), 0) for u in a[7:-7]], 0.06, colour, CLOTH, n=11)
    for d in (-1, 1):
        R = roll(-E_ * d)
        k.turn(0.5 * d, 0.0, 0, [0.12, 0.21, 0.24, 0.21, 0.12], [0, 0.0, 0.05, 0.1, 0.1], INK, CLOTH, R=R, n=27)
        k.turn(0.58 * d, 0.0, 0, [0.2, 0.21, 0.17, 0.12, 0.001], [0, 0.05, 0.1, 0.12, 0.12], colour, SHINY, R=R, n=27)
        k.turn(0.69 * d, 0.0, 0, [0.09, 0.1, 0.07, 0.001], [0, 0.015, 0.03, 0.03], CREAM, SHINY, R=R, n=21)
        k.box(0.58 * d, 0.2, 0, 0.07, 0.17, 0.09, "#c9ccd6", SHINY)


def scarf(m, place, yaw=0.0, s=1.0, colour="#3fae6a", stripe="#fff3d6"):
    """A long scarf wound round a snow neck, two tails with fringes in front; the place is the middle of the ring."""
    k = Kit(m, place, yaw, s)
    for j in range(2):
        a = np.linspace(0, 2 * pi, 49)
        k.path([((0.4 + 0.03 * j) * cos(u), 0.09 * j + 0.03 * sin(2 * u + j), (0.4 + 0.03 * j) * sin(u)) for u in a], 0.095, shade(colour, -0.08 * j), CLOTH, n=13)
        for i in range(9):
            u = i * 2 * pi / 9 + 0.2 * j
            k.turn((0.4 + 0.03 * j) * cos(u), 0.09 * j + 0.03 * sin(2 * u + j), (0.4 + 0.03 * j) * sin(u), [0.097, 0.103, 0.097], [-0.03, 0, 0.03], stripe, CLOTH, R=rot(-u) @ tilt(E_), n=13)
    for d, h in ((-1, 0.72), (1, 0.52)):
        x = 0.13 * d
        k.soft(x, -h / 2, 0.52, 0.2, h, 0.06, colour, CLOTH, R=roll(0.08 * d) @ tilt(-0.1), e=0.35)
        for i in range(3):
            k.box(x + 0.013 * d * i, -0.2 * h - 0.24 * h * i, 0.545 + 0.012 * i, 0.205, 0.055, 0.045, stripe, CLOTH, R=roll(0.08 * d))
        for i in range(5):
            k.rod((x + 0.03 * d - 0.08 + 0.04 * i, -h + 0.02, 0.56), (x + 0.03 * d - 0.085 + 0.043 * i, -h - 0.12, 0.57), 0.013, stripe, CLOTH, n=5)


def banner(m, place, yaw=0.0, drop=1.0, wave=0.0):
    """A cloth between two poles above the snowmen. The words look to +Z, the other side stays blank."""
    k = Kit(m, place, yaw)
    for d in (-1, 1):
        k.rod((2.15 * d, -0.68, 0), (2.15 * d, 4.55, 0), 0.055, WOOD)
        k.ball(2.15 * d, 4.6, 0, 0.1, GOLD, SHINY, n=15, rows=9)
        k.turn(2.15 * d, -0.68, 0, [0.45, 0.3, 0.001], [0, 0.16, 0.24], SNOWY, n=21)
        for y in (4.42, 4.42 - 1.28 * drop):
            k.turn(2.15 * d, y, 0, [0.07, 0.085, 0.07], [-0.05, 0, 0.05], RED, CLOTH, n=13)
            k.path([(2.15 * d, y, 0), (2.06 * d, y - 0.03, 0), (1.96 * d, y, 0)], 0.018, RED, CLOTH, n=6)
    u, v = np.linspace(-1, 1, 33), np.linspace(0, 1, 9)
    k.sheet([[(1.96 * x, 4.45 - 0.05 * (1 - x * x) - 1.32 * drop * y, 0.02 * sin(5 * x + 2.1 * wave) * y) for x in u] for y in v], "#fff6e2")
    for y in (4.45, 4.45 - 1.32 * drop):
        k.path([(1.96 * x, y - 0.05 * (1 - x * x), 0.0) for x in u], 0.026, RED, CLOTH, n=7)
    if drop > 0.6:
        for z in (0.045,):
            k.label(0, 4.42 - 0.35 * drop, z, 3.7, 0.62 * drop, "З РІЗДВОМ,", "#fff6e2")
            k.label(0, 4.42 - 0.95 * drop, z, 3.5, 0.62 * drop, "БАБУСЮ!", "#fff6e2")
        for d in (-1, 1):
            q = k.sub(1.72 * d, 4.42 - 0.97 * drop, 0.05)
            for e in (-1, 1):
                q.ball(0.055 * e, 0.03, 0, (0.075, 0.075, 0.02), RED, n=13, rows=7)
            q.turn(0, 0.02, 0, [0.115, 0.06, 0.001], [0, -0.09, -0.16], RED, n=13, depth=0.18)


def wheelchair(m, place, yaw=0.0):
    """A wheelchair with big wheels, a plaid on its back; the place is the floor under the seat, the front looks to +Z."""
    k = Kit(m, place, yaw)
    steel, cloth = "#c9ccd6", "#2f5f9a"
    k.soft(0, 0.86, 0, 1.05, 0.14, 0.95, cloth, CLOTH, e=0.3)
    k.soft(0, 1.5, -0.5, 1.02, 1.15, 0.1, cloth, CLOTH, R=tilt(-0.08), e=0.3)
    for d in (-1, 1):
        x = 0.62 * d
        a = np.linspace(0, 2 * pi, 41)
        k.path([(x, 0.72 + 0.7 * sin(u), -0.12 + 0.7 * cos(u)) for u in a], 0.045, INK, n=9)
        k.path([(x + 0.07 * d, 0.72 + 0.6 * sin(u), -0.12 + 0.6 * cos(u)) for u in a], 0.018, steel, SHINY, n=7)
        for i in range(14):
            u = i * 2 * pi / 14
            k.rod((x, 0.72, -0.12), (x, 0.72 + 0.67 * sin(u), -0.12 + 0.67 * cos(u)), 0.007, steel, SHINY, n=5)
        k.turn(x, 0.72, -0.12, [0.001, 0.08, 0.08, 0.001], [-0.06, -0.06, 0.06, 0.06], steel, SHINY, R=roll(E_), n=15)
        k.path([(0.52 * d, 0.86, -0.5), (0.52 * d, 1.98, -0.6), (0.52 * d, 2.08, -0.72), (0.52 * d, 2.08, -0.95)], 0.035, steel, SHINY, bend=True)
        k.rod((0.52 * d, 2.08, -0.8), (0.52 * d, 2.08, -1.02), 0.055, INK, CLOTH)
        k.path([(0.55 * d, 0.9, -0.45), (0.55 * d, 1.28, -0.4), (0.55 * d, 1.28, 0.38), (0.55 * d, 0.86, 0.5), (0.5 * d, 0.2, 0.8)], 0.033, steel, SHINY, bend=True)
        k.soft(0.55 * d, 1.33, 0.0, 0.13, 0.08, 0.62, INK, CLOTH)
        k.path([(0.45 * d, 0.16 + 0.15 * sin(u), 0.62 + 0.15 * cos(u)) for u in a[::2]], 0.035, INK, n=7)
        k.soft(0.25 * d, 0.12, 0.98, 0.4, 0.05, 0.3, steel, SHINY)
    k.soft(0, 1.72, -0.575, 1.1, 0.75, 0.06, "#c8452f", CLOTH, R=tilt(-0.08), e=0.35)
    for i in range(4):
        k.box(-0.42 + 0.28 * i, 1.72, -0.612, 0.05, 0.74, 0.012, "#ffe2a6", CLOTH, R=tilt(-0.08))
        k.box(0, 1.47 + 0.17 * i, -0.612 + 0.014 * (i - 1.5), 1.09, 0.04, 0.014, "#7c2219", CLOTH, R=tilt(-0.08))


def yard_tree(m, place, yaw=0.0, h=7.2):
    """The tall fir of the courtyard: strings of lamps, big balls, a snowflake on the top, a ring of snow at the foot."""
    k = Kit(m, place, yaw)
    props.fir(m, k.at(0, 0, 0), yaw=yaw, h=h, seed=9)
    k.turn(0, 0, 0, [1.7, 1.2, 0.5, 0.001], [0, 0.22, 0.4, 0.42], SNOWY, n=31)
    cone = lambda y: max(0.06, 0.245 * (h - y) + 0.04)
    n = 230
    a, ys = np.linspace(0, 13 * pi, n), np.linspace(1.15, h - 0.5, n)
    k.path([(cone(y) * cos(u), y - 0.06 * sin(5 * u), cone(y) * sin(u)) for u, y in zip(a, ys)], 0.016, "#1c4a35", n=5)
    lamps = ("#ffd76a", "#ff7a5c", "#7fd0ff", "#ffb0e0", "#b6f08a")
    for i in range(76):
        j = int((i + 0.5) * n / 76)
        k.ball((cone(ys[j]) + 0.05) * cos(a[j]), ys[j] - 0.07, (cone(ys[j]) + 0.05) * sin(a[j]), 0.085, lamps[i % 5], GLOW, n=9, rows=7)
    for i in range(30):
        u, y = i * 2.4, 1.3 + (h - 2.2) * ((i * 0.7548) % 1)
        k.ball((cone(y) + 0.1) * cos(u), y - 0.25, (cone(y) + 0.1) * sin(u), 0.17, (RED, GOLD, "#2f62c4", CREAM)[i % 4], SHINY, n=17, rows=11)
        k.can((cone(y) + 0.1) * cos(u), y - 0.1, (cone(y) + 0.1) * sin(u), 0.045, 0.06, GOLD, SHINY, n=9)
    q = k.sub(0, h + 0.25, 0, yaw=-0.9)
    for i in range(6):
        R = roll(i * pi / 3)
        q.rod((0, 0, 0), tuple(R @ V(0, 0.42, 0)), 0.03, "#fff2c0", GLOW, n=7)
        for d in (-1, 1):
            q.rod(tuple(R @ V(0, 0.24, 0)), tuple(R @ V(0.12 * d, 0.36, 0)), 0.022, "#fff2c0", GLOW, n=6)
    q.ball(0, 0, 0, 0.09, "#ffffff", GLOW, n=13, rows=9)


def sled(m, place, yaw=0.0, colour=RED):
    """A child's wooden sled with a rope and a spare carrot box."""
    k = Kit(m, place, yaw)
    for d in (-1, 1):
        k.path([(0.32 * d, 0.05, -0.75), (0.32 * d, 0.05, 0.6), (0.32 * d, 0.16, 0.86), (0.32 * d, 0.4, 0.92)], 0.035, IRON, SHINY, bend=True)
        for z in (-0.5, 0.1, 0.55):
            k.rod((0.32 * d, 0.06, z), (0.28 * d, 0.36, z), 0.028, IRON, SHINY)
    for i in range(5):
        k.soft(-0.28 + 0.14 * i, 0.4, 0.0, 0.125, 0.05, 1.5, colour if i % 2 == 0 else GOLD, SHINY, e=0.2)
    k.box(0, 0.36, 0.55, 0.7, 0.05, 0.1, WOOD)
    k.box(0, 0.36, -0.5, 0.7, 0.05, 0.1, WOOD)
    k.path([(-0.3, 0.4, 0.92), (-0.1, 0.2, 1.3), (0.15, 0.06, 1.6), (0.35, 0.05, 1.35), (0.3, 0.4, 0.92)], 0.018, CREAM, CLOTH, n=7, bend=True)
    k.box(0, 0.55, -0.15, 0.5, 0.24, 0.4, WOOD, PLANKS)
    for i in range(6):
        k.turn(-0.17 + 0.07 * i, 0.66, -0.3 + 0.05 * (i % 3), [0.05, 0.045, 0.001], [0, 0.12, 0.3], "#ef7d22", R=tilt(1.1 + 0.1 * (i % 3)) @ roll(0.2 * (i % 2)), n=11)


# ---------- the plan of the set ----------
WALL = -5.0
MEN = [V(0, 0, -0.75), V(1.6, 0, -0.75), V(-1.6, 0, -0.75), V(0.76, 0, 0.6), V(-0.76, 0, 0.6)]  # in the order they appear
SIZE = [1.08, 0.98, 0.94, 1.12, 1.1]
BORN = [-9, 14.42, 15.12, 29.35, 29.75]
TREE = V(6.4, 0, 3.0)
BANNER = V(0, 0.68, -1.75)
CHAIR = V(-0.86, 0.6, -6.7)

boy = Actor(
    matviy, (-1.38, -1.55), 0.0, lips=lips,
    routes=[
        dict(t=(-0.6, 2.5), to=[(-1.62, -0.85), (-1.5, -0.05)], yaw=0.8, step=0.55),
        dict(t=(13.15, 13.85), to=[(-2.6, 0.55), (-4.0, 0.75)], yaw=1.75, step=1.0, run=True),
        dict(t=(13.9, 15.05), to=[(-3.0, 0.1)], yaw=1.75, step=0.75),
        dict(t=(19.0, 20.6), to=[(-1.9, 0.9), (-0.1, 0.72)], yaw=0.25, step=0.8),
        dict(t=(23.0, 23.45), to=[(0.0, 0.62)], yaw=pi - 0.25, step=0.8),
        dict(t=(25.55, 26.1), to=[(-0.12, 0.72)], yaw=0.95, step=0.8),
        dict(t=(28.75, 29.8), to=[(-1.6, 2.2), (-3.7, 3.2)], yaw=2.2, step=1.0, run=True),
        dict(t=(37.3, 38.25), to=[(-0.25, 2.6)], yaw=1.0, step=1.0, run=True),
        dict(t=(41.7, 44.9), to=[(1.6, 3.4), (3.95, 1.4), (3.9, -2.3), (1.42, -3.0)], yaw=pi + 0.15, step=1.25, run=True),
    ],
)
stepan = Actor(
    dvirnyk, (3.6, -2.5), -0.1, lips=lips,
    routes=[
        dict(t=(6.4, 8.2), to=[(3.1, 0.4), (1.75, 1.35)], yaw=-1.5, step=0.75),
        dict(t=(13.3, 14.4), to=[(3.0, 1.75)], yaw=0.75, step=0.7),
        dict(t=(25.5, 26.8), to=[(1.7, 1.25), (1.05, 0.95)], yaw=-1.3, step=0.75),
        dict(t=(28.75, 29.8), to=[(2.2, 1.7), (3.7, 2.3)], yaw=-2.2, step=0.8),
        dict(t=(37.3, 38.3), to=[(1.1, 2.65)], yaw=-1.15, step=0.8),
        dict(t=(40.2, 40.9), to=[(2.6, 2.1)], yaw=pi, step=0.8),
        dict(t=(42.5, 43.6), to=[(0.75, 2.0)], yaw=pi, step=0.8),
    ],
)
susida = Actor(
    roza, (5.0, 1.8), 1.0, lips=lips,
    routes=[
        dict(t=(16.6, 17.6), to=[(4.3, 1.85)], yaw=-0.8, step=0.6),
        dict(t=(28.4, 31.1), to=[(1.6, 2.7), (-1.4, 2.0), (-2.75, 0.25)], yaw=2.35, step=0.9),
        dict(t=(35.7, 36.4), to=[(-2.85, -0.6)], yaw=2.6, step=0.6),
        dict(t=(42.6, 44.2), to=[(-2.75, 1.3), (-1.8, 1.6)], yaw=pi - 0.1, step=1.0, run=True),
    ],
)
pidlitok = Actor(
    yurko, (5.3, 0.4), 0.55, lips=lips,
    routes=[
        dict(t=(28.5, 30.2), to=[(3.6, 0.3), (2.62, -0.1)], yaw=-2.05, step=0.9),
        dict(t=(35.7, 36.4), to=[(2.85, -0.6)], yaw=-2.6, step=0.6),
        dict(t=(42.6, 44.2), to=[(2.8, 1.4), (1.95, 1.65)], yaw=pi + 0.1, step=1.0, run=True),
    ],
)


# ---------- the place ----------
def lamp_window(k, x, y, w, h, colour="#ffc56b"):
    """A window with somebody at home."""
    k.box(x, y, 0.045, w - 0.1, h - 0.1, 0.03, colour, GLOW)
    for a in (-1, 1):
        u = np.linspace(0, 1, 11)
        k.sheet([np.stack((x + a * (w / 2 - 0.08 - q * u), np.full(11, y + e), 0.07 + 0.012 * np.sin(u * 20)), 1) for q, e in ((0.36 * w, h / 2 - 0.08), (0.26 * w, 0.0), (0.13 * w, -h / 2 + 0.1))], "#f3d9b0", CLOTH)
    k.box(x, y, 0.09, 0.07, h, 0.05, CREAM)
    k.box(x, y + 0.2 * h, 0.09, w, 0.06, 0.05, CREAM)


def house(k):
    """The old brick house: a window with a real room behind it, neighbours above, a porch, pipes, icicles."""
    wall, trim, top = "#b9694c", "#ead9c0", 15.0
    X0, X1, Y0, Y1 = -1.6, 1.6, 1.35, 4.55
    for x, y, w, h in ((-8.3, top / 2, 13.4, top), (8.3, top / 2, 13.4, top), (0, Y0 / 2, 3.2, Y0), (0, (top + Y1) / 2, 3.2, top - Y1)):
        k.box(x, y, -0.15, w, h, 0.3, wall, BRICK)
    k.box(0, 0.35, 0.06, 30, 0.7, 0.2, "#8d8791", BRICK)
    for y, h, z in ((5.35, 0.22, 0.3), (5.55, 0.12, 0.42), (9.0, 0.16, 0.24), (12.4, 0.16, 0.24), (top - 0.2, 0.4, 0.7), (top + 0.1, 0.2, 0.95)):
        k.box(0, y, 0.04, 30, h, z, trim)
    # the window of the ground floor: a deep frame, a sill with icicles, folded-back shutters
    for s in (-1, 1):
        k.box(s * 1.72, 2.95, 0.02, 0.24, 3.66, 0.5, trim)
        k.box(s * 1.56, 2.95, -0.1, 0.09, 3.2, 0.2, CREAM)
        k.box(s * 2.32, 2.95, 0.1, 0.92, 3.3, 0.09, "#3f7a72")
        for j in range(12):
            k.box(s * 2.32, 1.52 + 0.26 * j, 0.16, 0.72, 0.12, 0.05, "#5a988e", R=tilt(0.5))
        for y in (1.9, 4.0):
            k.box(s * 2.0, y, 0.17, 0.34, 0.09, 0.05, IRON, SHINY)
    k.box(0, 4.67, 0.02, 3.68, 0.24, 0.5, trim)
    k.box(0, 4.98, 0.14, 4.1, 0.14, 0.5, trim)
    k.box(0, 4.8, 0.2, 0.5, 0.5, 0.36, "#f6ecd8")
    k.box(0, 4.51, -0.1, 3.2, 0.09, 0.2, CREAM)
    k.box(0, 1.27, 0.2, 3.9, 0.13, 0.75, trim)
    k.soft(0, 1.38, 0.24, 3.7, 0.16, 0.6, SNOWY, e=0.45, n=33, rows=9)
    g = np.random.default_rng(2)
    for i in range(26):
        x = -1.85 + 3.7 * i / 25
        k.turn(x, 1.21, 0.52, [0.035, 0.001], [0, -g.uniform(0.1, 0.36)], "#cfe6ff", SHINY, n=9)
    for i in range(70):
        x = -14.5 + 29 * i / 69
        k.turn(x, 5.27, 0.2, [0.045, 0.001], [0, -g.uniform(0.12, 0.42)], "#cfe6ff", SHINY, n=8)
    # neighbours
    for f in range(4):
        for i, x in enumerate((-11.4, -8.6, -5.6, 5.6, 8.6, 11.4) if f == 0 else (-11.4, -8.6, -5.8, -3.0, 0.0, 3.0, 5.8, 8.6, 11.4)):
            if f == 0 and x == 8.6:
                continue
            y = 2.95 if f == 0 else 3.75 + 3.42 * f
            places._window(k, x, y, 1.35, 2.0, wall, 3, True, i + 3 * f)
            if (i * 5 + f * 3) % 7 in (0, 2, 4) and not (f == 0 and abs(x) < 6):
                lamp_window(k, x, y, 1.35, 2.0, ("#ffc56b", "#ffd894", "#ffb45e")[(i + f) % 3])
                if (i + f) % 2:
                    places._bulbs(k, (x - 0.66, y + 0.82, 0.2), (x + 0.66, y + 0.82, 0.2), 0.12, 9)
            k.soft(x, y - 1.05, 0.3, 1.7, 0.12, 0.42, SNOWY, e=0.45)
    q = k.sub(8.6, 0, 0)
    for i in range(3):
        q.box(0, 0.09 + 0.18 * i, 1.0 - 0.3 * i, 2.6 - 0.25 * i, 0.18, 1.3 - 0.45 * i, "#a7a1aa")
    q.box(0, 2.0, 0.08, 1.7, 3.0, 0.12, "#7a4326")
    for s in (-1, 1):
        for y, h in ((1.2, 0.9), (2.55, 1.2)):
            q.box(0.4 * s, y, 0.16, 0.6, h, 0.06, "#96592f")
        q.box(0.96 * s, 2.0, 0.14, 0.22, 3.2, 0.3, trim)
        q.rod((1.15 * s, 0.4, 1.35), (1.15 * s, 3.8, 1.35), 0.06, IRON, SHINY)
        q.path([(1.15 * s, 0.5, 1.35), (1.15 * s, 1.35, 1.35), (1.15 * s, 1.35, 0.2)], 0.035, IRON, SHINY, bend=True)
    q.ball(0.1, 1.8, 0.24, 0.07, GOLD, SHINY)
    q.box(0, 3.95, 0.75, 2.8, 0.16, 1.6, "#3f7a72")
    q.soft(0, 4.1, 0.78, 2.7, 0.24, 1.5, SNOWY, e=0.4)
    q.ball(0, 3.72, 0.8, 0.15, "#ffe6a0", GLOW)
    q.box(1.5, 2.7, 0.14, 0.5, 0.4, 0.05, BLUE)
    q.label(1.5, 2.7, 0.17, 0.42, 0.32, "24", BLUE)
    places._bulbs(q, (-1.3, 3.85, 1.52), (1.3, 3.85, 1.52), 0.25, 13)
    for x in (-13.6, 4.1, -4.2):  # drainpipes with a frozen tongue
        k.path([(x, top - 0.4, 0.5), (x, top - 0.9, 0.24), (x, 0.5, 0.24), (x, 0.25, 0.55)], 0.1, "#8f939f", SHINY)
        for y in np.arange(1.4, top - 1, 2.4):
            k.can(x, y, 0.24, 0.13, 0.12, IRON, SHINY, n=13)
        k.soft(x, 0.16, 0.72, 0.3, 0.2, 0.5, "#cfe6ff", SHINY, e=0.6)
    k.box(-3.45, 3.0, 0.1, 0.5, 0.7, 0.12, "#8f939f", SHINY)  # a meter box, a bell, a poster
    k.label(-7.1, 2.9, 0.06, 0.9, 1.2, "СВЯТО О 18:00", CREAM)


def room(k):
    """Grandma's room behind the window, seen from its back wall."""
    f = 0.6
    paper = "#e7c391"
    k.box(0, f - 0.05, -3.6, 8.0, 0.1, 6.6, "#a9713f", PLANKS)
    k.box(0, 5.95, -3.6, 8.0, 0.1, 6.6, CREAM, CEILING)
    for s in (-1, 1):
        k.box(4.05 * s, 3.3, -3.6, 0.1, 5.4, 6.6, paper, PAPER)
        k.box(2.85 * s, 3.3, -0.36, 2.4, 5.4, 0.1, paper, PAPER)
        k.box(2.85 * s, f + 0.2, -0.44, 2.4, 0.4, 0.08, CREAM)
        k.box(1.68 * s, 2.95, -0.43, 0.2, 3.5, 0.12, CREAM)
    k.box(0, 3.3, -6.95, 8.0, 5.4, 0.1, paper, PAPER)
    k.box(0, 5.27, -0.36, 3.4, 1.4, 0.1, paper, PAPER)
    k.box(0, 0.95, -0.36, 3.4, 0.76, 0.1, paper, PAPER)
    k.box(0, 4.65, -0.44, 3.7, 0.2, 0.14, CREAM)
    k.box(0, 1.3, -0.55, 3.8, 0.1, 0.55, CREAM, SHINY)
    k.rod((-2.3, 5.0, -0.62), (2.3, 5.0, -0.62), 0.045, GOLD, SHINY)
    for s in (-1, 1):
        k.ball(2.35 * s, 5.0, -0.62, 0.09, GOLD, SHINY)
    places.radiator(k.sub(0.55, f, -0.62, yaw=pi), 1.6)
    props.rug(k.m, k.at(0, f, -2.6), w=4.4, d=2.6, colours=("#8f3a4a", CREAM, "#3f6b62"))
    props.floor_lamp(k.m, k.at(2.75, f, -1.35), colour="#f2b84a", h=3.3)
    props.plant(k.m, k.at(-2.75, f, -1.0), h=1.7)
    props.stool(k.m, k.at(1.55, f, -1.15), colour="#a9713f", h=0.8)
    props.cup(k.m, k.at(1.55, f + 0.8, -1.15), 0.6, s=1.15, colour=TEAL)
    for x, y, w, h, c in ((2.55, 3.7, 0.7, 0.9, "#f4b6c8"), (3.3, 3.3, 0.6, 0.75, "#8fd0f5"), (-2.5, 3.8, 0.75, 0.95, "#c9e0a0"), (-3.3, 3.4, 0.6, 0.7, "#f2d58a")):
        props.picture(k.m, k.at(x, y, -0.43), pi, w=w, h=h, colour=c, frame=GOLD)
    for i, x in enumerate((-1.35, -1.05, 1.1, 1.4)):  # little things on the sill
        k.turn(x, 1.35, -0.58, [0.001, 0.09, 0.12, 0.1], [0, 0, 0.15, 0.17], ("#c9643a", TEAL)[i % 2], n=15)
        k.leaves(x, 1.62, -0.58, (0.14, 0.13, 0.14), "#5fa544", 24, 0.14, i)


def yard(k):
    """The courtyard: trampled snow, benches, lamps, a swing, a parked car under snow, houses around."""
    places.ground(k.m, "snow", 110, 110)
    g = np.random.default_rng(6)
    for i in range(130):  # lumps and footprints
        x, z = g.uniform(-13, 13), g.uniform(-4.2, 13)
        k.ball(x, 0.0, z, (g.uniform(0.08, 0.3), g.uniform(0.03, 0.09), g.uniform(0.08, 0.26)), shade(SNOWY, -0.06 * g.random()), n=11, rows=7)
    for j in range(5):
        a = g.uniform(-0.3, 0.3)
        for i in range(14):
            x, z = -7 + i * 1.05, 5.2 + 1.3 * j + a * i + 0.16 * (-1) ** i
            k.ball(x, 0.012, z, (0.17, 0.014, 0.085), "#b9c9ea", n=11, rows=5)
    for x in np.arange(-13, 14, 2.1):  # a drift along the wall
        k.ball(x, -0.05, WALL + 0.75, (1.5, 0.3 + 0.12 * sin(3 * x), 0.62), SNOWY, n=21, rows=11)
    props.bench(k.m, k.at(-6.6, 0, -2.6), 0.15)
    props.bench(k.m, k.at(10.0, 0, 1.0), -1.2)
    props.street_lamp(k.m, k.at(-5.2, 0, -3.2), lit=True)
    props.street_lamp(k.m, k.at(4.3, 0, -3.4), pi, lit=True)
    props.street_lamp(k.m, k.at(-4.6, 0, 9.5), lit=True)
    props.street_lamp(k.m, k.at(8.6, 0, 8.8), pi, lit=True)
    props.car(k.m, k.at(-10.2, 0, 2.6), 0.5, colour="#5a7ea6")
    props.swing(k.m, k.at(12.5, 0, 6.5), -0.8)
    props.bin(k.m, k.at(-8.9, 0, -3.1))
    sled(k.m, k.at(-5.6, 0, 3.8), 2.2)
    props.dog(k.m, k.at(-5.3, 0, 1.6), 0.2, sit=True, s=0.8)
    for x, z, h, s in ((-13, -1.5, 6.5, 1), (12.8, -1.2, 7.5, 2), (-12, 9, 7, 3), (3.8, 17, 8, 4), (-4.6, 18, 7, 5), (15, 13, 8, 6)):
        props.fir(k.m, k.at(x, 0, z), h=h, seed=s, thick=0.6)
    for x, z, h, s in ((10.6, 4.6, 6, 7), (-8.2, 13, 6, 8), (0.5, 22, 7, 2)):
        props.birch(k.m, k.at(x, 0, z), h=h, seed=s, thick=0.05)
    for x, z, yaw, c, w, f in ((-20, 4, E_, "#d9b27a", 26, 5), (21, 4, -E_, "#9fb0c9", 26, 5), (-8, 29, pi, "#d99a7a", 15, 5), (8, 29, pi, "#c9b48a", 16, 6)):
        places.building(k.m, k.at(x, 0, z), yaw, w=w, floors=f, colour=c, balcony=False, fine=False)
    # the tree and those who look at it
    yard_tree(k.m, k.at(*TREE))
    for i, (x, z, s, c) in enumerate(((4.4, 3.3, 0.7, "#3f7fd0"), (5.2, 5.5, 0.8, "#d23a2e"), (8.3, 5.0, 0.7, "#eab02e"), (8.9, 2.4, 0.85, "#3fae6a"))):
        yaw = np.arctan2(TREE[0] - x, TREE[2] - z)
        snowman(k.m, k.at(x, 0, z), yaw, s)
        scarf(k.m, k.at(x, 1.93 * s, z), yaw, 0.92 * s, c)
        k.solid(x, z, 1.2 * s, 1.2 * s, 2.4 * s, name="snowman")
    a, b, c = V(-5.2, 6.2, -3.2), V(4.3, 6.2, -3.4), V(8.6, 6.2, 8.8)
    places._bulbs(k, a, V(-4.6, 6.2, 9.5), 0.9, 26)
    places._bulbs(k, b, c, 0.9, 26)
    places._bulbs(k, V(-4.6, 6.2, 9.5), c, 1.0, 28)


def world(m):
    k = Kit(m, V(0, 0, 0))
    yard(k)
    house(k.sub(0, 0, WALL))
    room(k.sub(0, 0, WALL))
    wheelchair(m, CHAIR)
    k.solid(0, WALL - 0.2, 30, 0.4, 15, name="house front")  # the room behind it is hollow, grandma lives there
    k.solid(-9.55, WALL - 3.4, 10.9, 6.8, 15, name="house left")
    k.solid(9.55, WALL - 3.4, 10.9, 6.8, 15, name="house right")
    k.solid(0, WALL - 7.0, 30, 0.2, 15, name="house back")


# ---------- time of day ----------
LIGHT = 42.22  # "спалахує": the lamp behind the window


def weather(m, t):
    on = ease(LIGHT, LIGHT + 0.25, t)
    inside = ease(44.9, 45.9, t)
    m.uniforms["warm"] = on
    m.uniforms["dawn"] = 0.42 - 0.3 * ease(12, 30, t)
    m.uniforms["storm"] = 0.4 + 0.24 * ease(10, 38, t) - 0.12 * inside
    lights = ease(31.95, 32.4, t)
    if t < LIGHT:
        w = ease(24, 31, t)
        m.uniforms["burst"] = tuple(lerp(V(5.2, 3.0, 3.4), V(0.0, 3.6, 1.4), w))
        m.uniforms["flash"] = (0.13 * (1 - 0.6 * w) + 0.12 * lights) * (1 - 0.75 * ease(40.6, 41.9, t))
    else:
        m.uniforms["burst"] = (0.4, 3.7, -5.6)
        m.uniforms["flash"] = 0.17 * on
    g = np.random.default_rng(128).random((5, 700))
    span, eye = 17, m.eye
    p = np.stack((g[0] * span + t * 0.35, g[1] * span - t * 1.15, g[2] * span + t * 0.1), 1)
    p = eye + (p - eye) % span - span * 0.5
    dry = p[:, 2] < WALL + 0.4
    m.air.emit(p, 0.012 + 0.034 * g[3] ** 2, (0.5 + 0.43 * g[4]) * ~dry, 0, g[4])


# ---------- the snowmen ----------
def turned(t):
    """The first snowman is turned to the wall in three shoves; "стіни" is at 2.37."""
    a = 0.45
    for b, c in ((-0.35, 0.55), (0.8, 1.45), (1.62, 2.4)):
        a += (pi - 0.45) / 3 * ease(b, c, t)
    return a


def crown(i, t):
    """The top of a snowman: where a hat goes, as the middle of a head and a scale."""
    p, s = MEN[i], SIZE[i]
    return p + V(0, 2.2 * s, 0), 0.86 * s


def snowmen(m, t):
    for i, p in enumerate(MEN):
        if t < BORN[i]:
            continue
        s = SIZE[i]
        yaw = turned(t) if i == 0 else pi
        shake = 0.02 * sin(38 * t) * ease(2.5, 2.3, t) if i == 0 else 0.0
        if i == 0 or t > BORN[i] + 0.7:
            put(m, stamp(snowman), p, yaw=yaw + shake, s=s)
        else:
            g = pop(t, BORN[i], 0.5)
            put(m, stamp(snowman), p, yaw=yaw + 2.2 * (1 - min(1.0, g)), s=(s * (0.6 + 0.4 * g), s * max(0.05, g), s * (0.6 + 0.4 * g)))
        for j in range(3):
            m.air.powder(p + V(0.8 * (j - 1), 0.15, 0.7), (t - BORN[i] - 0.05 * j) / 0.8, 0.8)
    # the ball that he rolls: it becomes the third one
    if 13.8 < t < 15.2:
        o, _ = boy.routes[2].here(t)
        r = 0.42 + 0.3 * ease(13.9, 15.0, t)
        q = o + V(0.62 + r, 0, -0.12)
        k = Kit(m, V(q[0], r, q[2]), R=roll(-(q[0] + 4) / 0.6))
        k.ball(0, 0, 0, (r, 0.96 * r, r), SNOWY, n=33, rows=21)
        for j in range(18):
            h = 1 - 2 * (j + 0.5) / 18
            w = np.sqrt(1 - h * h)
            k.ball(0.95 * r * w * cos(2.4 * j), 0.92 * r * h, 0.95 * r * w * sin(2.4 * j), 0.17 * r, shade(SNOWY, -0.07 * (j % 2)), n=9, rows=7)
        m.air.powder(q + V(0.2, 0.0, 0.3), (2.1 * t) % 1, 0.5)


def cloth_and_lights(m, t):
    if t > 36.05:
        rise = pop(t, 36.1, 0.45)
        drop = 0.06 + 0.94 * ease(36.6, 37.15, t)
        put(m, _banner(drop, t), BANNER + up * 5.2 * (min(rise, 1.0) - 1), yaw=pi)
    if t > 31.3:  # the string of lamps goes over the shoulders on "гірлянду"
        g = ease(31.35, 31.95, t)
        line = [V(-2.45, 2.0, -0.6), MEN[2] + V(0, 1.98, 0.42), MEN[4] + V(0, 1.95, 0.5), V(0, 1.75, 0.55), MEN[3] + V(0, 1.98, 0.5), MEN[1] + V(0, 2.05, 0.42), V(2.4, 2.0, -0.6)]
        k = Kit(m, V(0, 0, 0))
        lamps = ("#ffd76a", "#ff7a5c", "#7fd0ff", "#ffb0e0", "#b6f08a")
        n = 0
        for a, b in zip(line, line[1:]):
            u = np.linspace(0, 1, 9)[:, None]
            p = a * (1 - u) + b * u - V(0, 1, 0) * 0.16 * 4 * u * (1 - u)
            p = p + up * 2.4 * (1 - g)
            k.path(p, 0.014, "#1c4a35", n=5)
            for q in p[::2]:
                lit = t > 31.95 + 0.03 * n
                k.ball(*(q - V(0, 0.07, 0)), 0.062, lamps[n % 5] if lit else "#6d7180", GLOW if lit else SHINY, n=9, rows=7)
                n += 1


def _banner(drop, t):
    return stamp(banner, drop=round(float(drop), 2), wave=round(2 * sin(1.7 * t)) / 2)


# ---------- the window ----------
def window(m, t):
    k = Kit(m, V(0, 0, WALL))
    if t < LIGHT:
        k.box(0, 2.95, -0.2, 3.1, 3.2, 0.03, "#1d2c4a", SHINY)
        for x in (-0.55, 0.55):
            k.box(x, 2.95, -0.16, 0.08, 3.2, 0.06, CREAM)
        k.box(0, 3.75, -0.16, 3.1, 0.08, 0.06, CREAM)
    apart = ease(42.95, 43.55, t)
    hot = "#c8743a" if t > LIGHT else "#5b6a86"
    for s in (-1, 1):
        a, b = 1.72, lerp(0.0, 1.32, apart)
        u = np.linspace(0, 1, 33)
        folds = 0.035 + 0.05 * apart
        k.sheet([np.stack((s * (b + (a - b) * u + 0.05 * apart * sin(5 * y)), np.full(33, y), -0.62 + folds * np.sin(u * 34)), 1) for y in np.linspace(4.98, 1.42, 7)], hot, CLOTH if apart > 0.9 or t < LIGHT else GLOW)


# ---------- people ----------
def hat_on(m, head, H, f, s=1.0, lift=0.0, **options):
    put(m, stamp(f, **options), head + H @ V(0, lift, 0), R=H, s=s)


def throw(a, b, u, h=0.5):
    return lerp(a, b, u) + up * h * sin(pi * u)


def breath(m, head, H, t, cold):
    if cold:
        m.air.breath(head, H, t)


def child(m, t):
    s = boy.now(t)
    o, A = s["o"], rot(s["yaw"])
    left = right = None
    lean = turn = nod = bob = bank = 0.0
    talk = lips.speaking(t, "matviy")
    if t < 2.9:  # pushes the snowman round
        w = ease(2.85, 2.55, t)
        th = np.arctan2(o[0] - MEN[0][0], o[2] - MEN[0][2])
        left, right = ((MEN[0] + rot(th + d) @ V(0, y, 0.72), w) for d, y in ((0.12, 1.25), (0.62, 1.5)))
        lean, turn = 0.28 * w, 0.75 * w
        bob = 0.03 * abs(sin(9 * t)) * w
    if 2.9 <= t < 13.2:
        dust = ease(3.0, 3.2, t) * ease(4.6, 4.4, t)  # claps the snow off his mittens
        c = o + A @ V(0, 1.0, 0.55)
        left, right = ((c + A @ V(d * (0.09 + 0.1 * abs(sin(11 * t))), 0, 0), dust) for d in (-1, 1))
        turn = lerp(lerp(0.0, 0.4, ease(8.7, 9.1, t)), -0.35, ease(10.7, 11.0, t)) * ease(12.3, 12.0, t)
        nod = -0.22 * ease(8.7, 9.1, t) * ease(10.7, 10.4, t) + 0.05 * sin(7 * t) * talk
        no = ease(11.0, 11.15, t) * ease(12.2, 12.0, t)
        turn += 0.32 * sin(10 * (t - 11)) * no
        pat = ease(12.2, 12.45, t) * ease(13.2, 13.0, t)
        if pat > 0:
            right = (MEN[0] + rot(-0.95) @ V(0, 1.45 + 0.07 * sin(16 * t), 0.72), pat)
    if 13.9 < t < 15.2:
        w = ease(13.9, 14.05, t) * ease(15.2, 15.05, t)
        r = 0.42 + 0.3 * ease(13.9, 15.0, t)
        left, right = ((o + V(0.72, 0.5 + 0.9 * r, -0.12 - 0.22 * d), w) for d in (-1, 1))
        lean = 0.42 * w
    if 15.2 <= t < 19.3:
        joy = bump(t, 15.2, 16.2)
        left, right = ((o + A @ V(0.55 * d, 2.35, 0.2), joy) for d in (-1, 1))
        bob = 0.35 * abs(sin(pi * (t - 15.2) / 0.5)) * (15.2 < t < 16.2)
        turn = -0.5 * ease(16.3, 16.7, t)
    # the red hat
    top, big = crown(0, t)
    if 20.7 < t < 28.7:
        hug = ease(20.9, 21.2, t) * ease(22.9, 22.65, t)
        c = o + A @ V(0, 1.02, 0.36)
        left, right = ((c + A @ V(-d * 0.24, 0.03 * sin(40 * t), 0), hug) for d in (-1, 1))
        bank = 0.03 * sin(47 * t) * hug
        off = ease(23.0, 23.4, t) * ease(25.35, 25.1, t)  # "віддає"
        if off > 0:
            q = hat_place(t)
            left, right = ((q + A @ V(0.42 * d, 0.05, 0.05), off) for d in (-1, 1))
            bob = 0.62 * bump(t, 23.95, 24.95)
        nod = -0.2 * ease(24.9, 25.3, t) * ease(27.0, 26.6, t)
        turn = 0.15 * ease(26.2, 26.7, t)  # looks up at the janitor
        nod -= 0.24 * ease(26.3, 26.8, t)
        touch = bump(t, 28.0, 28.9)
        if touch > 0:
            left, right = ((o + A @ V(0.55 * d, 2.0, 0.1), touch) for d in (-1, 1))
    if 28.7 <= t < 40.3:
        glad = bump(t, 31.9, 33.3)
        left, right = ((o + A @ V(0.6 * d, 2.3 + 0.08 * sin(13 * t + d), 0.15), glad) for d in (-1, 1))
        bob = 0.1 * abs(sin(9 * t)) * glad
        turn = 0.15 * ease(37.9, 38.3, t) - 0.5 * ease(39.5, 39.8, t)
        nod = -0.16 * ease(33.6, 34.4, t) - 0.12 * ease(38.0, 38.4, t)
        finger = ease(39.65, 39.95, t) * ease(40.6, 40.3, t)
        right = (o + A @ V(0.12, 1.45, 0.62), finger) if finger > 0 else right
    if t >= 40.3:
        wave = ease(42.9, 43.3, t)
        left = (o + A @ V(-0.72 + 0.17 * sin(9 * t), 2.25, 0.3), wave)
        nod = -0.2 * ease(42.5, 42.9, t)
    face = mood(t, [(-1, "determined"), (2.5, "smile"), (4.2, "happy"), (8.7, "surprised"), (10.6, "neutral"), (12.3, "smile"), (13.9, "determined"), (15.1, "joy"), (16.6, "smile"), (20.9, "sad"), (23.1, "neutral"), (24.7, "happy"), (26.3, "surprised"), (28.0, "joy"), (30.0, "happy"), (34.4, "smile"), (38.3, "neutral"), (39.7, "smug"), (41.0, "smile"), (43.2, "happy"), (44.9, "smile")],
                blinks=(1.5, 3.6, 7.8, 9.9, 13.0, 17.4, 19.8, 22.5, 25.6, 27.5, 33.6, 35.9, 39.2, 42.7, 46.7))
    head, H, hands = boy.draw(m, t, face, left, right, lean=lean, turn=turn, nod=nod, bob=bob, bank=bank, power=1.25)
    if t < 23.3:
        hat_on(m, head, H, knit_hat, lift=0.1)
    elif t < 24.75:
        put(m, stamp(knit_hat), hat_place(t), yaw=pi)
    else:
        put(m, stamp(knit_hat), top, yaw=pi, s=big * (1 + 0.1 * bump(t, 24.75, 25.1)))
    if t > 27.95:
        hat_on(m, head, H, ushanka, lift=0.06, s=1.06 * (1 + 0.12 * bump(t, 27.95, 28.3)))
    if 20.5 < t < 40:
        breath(m, head, H, t * 1.0, True)
    return head


def hat_place(t):
    o = boy.now(t)["o"]
    mine = o + V(0, 1.86, 0)
    top, _ = crown(0, t)
    up_ = mine + V(0, 0.75, -0.1)
    return throw(lerp(mine, up_, ease(23.3, 23.7, t)), top, ease(24.0, 24.75, t), 0.45)


def janitor(m, t):
    s = stepan.now(t)
    o, A = s["o"], rot(s["yaw"])
    talk = lips.speaking(t, "dvirnyk")
    broom_at = None
    left = right = None
    turn = nod = lean = 0.0
    if t < 25.6:  # the broom goes with him
        left = (o + A @ V(-0.72, 1.55, 0.5), 1.0)
        broom_at = o + A @ V(-0.72, 0, 0.5)
    else:
        broom_at = V(4.15, 0, 1.2)
    if 8.0 < t < 13.0:
        point = ease(9.0, 9.3, t) * ease(11.0, 10.7, t)
        right = (o + A @ V(0.35, 1.9 + 0.08 * sin(8 * t) * talk, 1.0), point)
        lean, nod = 0.1 * point, 0.06 * sin(8 * t) * talk
        nod += 0.2 * bump(t, 11.9, 12.9)
        turn = 0.35 * ease(12.4, 12.8, t)
    if 17.9 < t < 25.6:
        shrug = bump(t, 20.0, 21.0)
        right = (o + A @ V(0.75, 1.75, 0.55), shrug)
        nod = 0.1 * bump(t, 19.4, 20.4)
        turn = 0.45 * ease(18.0, 18.3, t) * ease(20.9, 20.6, t) - 1.3 * ease(21.3, 21.9, t)
    give = 0.0
    if 25.6 <= t < 28.75:
        nod = 0.28 * ease(26.7, 27.1, t)
        lean = 0.16 * ease(27.4, 27.8, t) * ease(28.7, 28.4, t)
        give = ease(26.95, 27.25, t) * ease(28.45, 28.2, t)
        if give > 0:
            q = big_hat_place(t)
            left, right = ((q + A @ V(0.5 * d, 0.08, 0.0), give) for d in (-1, 1))
    if 28.75 <= t < 41.6:
        clap = bump(t, 29.2, 30.6)
        c = o + A @ V(0, 1.75, 0.65)
        left, right = ((c + A @ V(d * (0.1 + 0.14 * abs(sin(10 * t))), 0, 0), clap) for d in (-1, 1))
        lean = 0.24 * ease(37.7, 38.1, t) * ease(40.4, 40.1, t)
        nod = 0.2 * ease(37.8, 38.2, t) * ease(40.4, 40.1, t) + 0.05 * sin(8 * t) * talk
        turn = 0.7 * ease(38.7, 38.95, t) * ease(39.6, 39.4, t)
        ask = ease(38.3, 38.55, t) * ease(40.2, 39.95, t)
        if ask > 0:
            right = (o + A @ V(0.7, 1.85, 0.6), ask)
    if t > 42.9:
        heart = ease(43.0, 43.5, t)
        right = (o + A @ V(0.05, 1.72, 0.42), heart)
    face = mood(t, [(-1, "neutral"), (8.0, "squint"), (10.6, "surprised"), (12.9, "neutral"), (18.2, "surprised"), (20.2, "sad"), (22.8, "surprised"), (25.8, "smile"), (28.1, "happy"), (31.9, "joy"), (34.0, "neutral"), (36.8, "surprised"), (39.9, "neutral"), (42.4, "surprised"), (43.8, "happy")], blinks=(6.9, 9.6, 12.2, 19.1, 24.4, 26.5, 29.9, 35.0, 38.7, 41.5, 44.9))
    head, H, hands = stepan.draw(m, t, face, left, right, lean=lean, turn=turn, nod=nod, power=1.4)
    put(m, stamp("broom"), (broom_at if t >= 25.6 else hands[0] * V(1, 0, 1)) + up * (1.55 if t < 25.6 else 1.45), yaw=0.3)
    if t < 27.15:
        hat_on(m, head, H, ushanka, s=1.08)
    elif t < 27.95:
        put(m, stamp(ushanka), big_hat_place(t), yaw=lerp(-1.55, pi, ease(27.4, 27.9, t)), s=1.07)
    if t < 41:
        breath(m, head, H, t + 0.4, True)


def big_hat_place(t):
    a = stepan.now(t)["o"] + V(-0.05, 2.75, 0)
    b = boy.now(t)["o"] + V(0, 1.86, 0)
    return throw(a, b, ease(27.2, 27.95, t), 0.55)


def neighbours(m, t):
    # Roza: whispers, gives her scarf, holds a pole
    s = susida.now(t)
    o, A = s["o"], rot(s["yaw"])
    talk = lips.speaking(t, "roza")
    left = right = None
    lean = turn = nod = 0.0
    if t < 16.6:
        w = 0.5 + 0.5 * sin(1.4 * t)
        right = (o + A @ V(0.35, 2.3 + 0.3 * w, 0.75), 1)
        nod = -0.18
    if 17.8 < t < 28.6:
        hush = ease(18.0, 18.3, t) * ease(20.9, 20.6, t)
        right = (o + A @ V(0.3, 2.1, 0.62), hush)
        lean, nod = 0.13 * hush, 0.06 * sin(8 * t) * talk
        turn = 0.8 * ease(21.4, 22.0, t)
        melt = ease(24.9, 25.4, t)
        c = o + A @ V(0, 1.62, 0.4)
        if melt > 0:
            left, right = ((c + A @ V(0.12 * d, 0, 0), melt) for d in (-1, 1))
    target = MEN[2] + V(0, 1.9 * SIZE[2], 0)
    if 28.6 <= t < 31.9:
        w = ease(28.7, 29.0, t) * ease(31.9, 31.6, t)
        q = scarf_place(t)
        left, right = ((q + A @ V(0.34 * d, 0.03, 0.1), w) for d in (-1, 1))
        lean = 0.15 * bump(t, 31.0, 31.8)
    if 31.9 <= t < 36.2:
        turn, nod = 0.4, 0.0
        c = o + A @ V(0, 1.7, 0.55)
        clap = bump(t, 32.0, 33.6)
        left, right = ((c + A @ V(d * (0.1 + 0.14 * abs(sin(11 * t))), 0, 0), clap) for d in (-1, 1))
    if t >= 36.2:
        left = (BANNER + V(-2.15, 1.6, 0.1), ease(36.2, 36.5, t) * ease(42.8, 42.5, t))
        turn = 0.45 * ease(37.2, 37.6, t) * ease(42.3, 42.0, t)
        nod = -0.1 * ease(42.2, 42.6, t)
        right = (o + A @ V(0.75, 2.75 + 0.1 * sin(9 * t), 0.35), ease(44.2, 44.6, t))
    face = mood(t, [(-1, "happy"), (8.6, "surprised"), (13, "smile"), (17.5, "surprised"), (19.6, "sad"), (22.6, "surprised"), (24.8, "smile"), (28.4, "happy"), (32, "joy"), (34.2, "smile"), (38.4, "surprised"), (42.4, "surprised"), (43.9, "joy")], blinks=(4.6, 7.0, 18.0, 20.9, 24.2, 27.3, 30.4, 35.4, 40.0, 45.6))
    head, H, hands = susida.draw(m, t, face, left, right, lean=lean, turn=turn, nod=nod, power=1.1)
    if t < 28.75:
        put(m, stamp(scarf), head + H @ V(0, -0.58, -0.02), R=H, s=0.82)
    elif t < 31.45:
        put(m, stamp(scarf), scarf_place(t), yaw=lerp(s["yaw"], pi, ease(30.9, 31.4, t)), s=lerp(0.82, 1.0, ease(30.9, 31.4, t)))
    else:
        put(m, stamp(scarf), target, yaw=pi, s=1.0 + 0.08 * bump(t, 31.45, 31.8))
    if 16 < t < 41:
        breath(m, head, H, t + 0.8, True)

    # Yurko: brings a bucket, then leaves his headphones to another one
    s = pidlitok.now(t)
    o, A = s["o"], rot(s["yaw"])
    left = right = None
    lean = turn = nod = 0.0
    top, big = crown(1, t)
    if t < 28.7:
        nod = 0.1 * abs(sin(4.2 * t))
        turn = 0.3 * sin(0.7 * t)
        right = (o + A @ V(0.3, 2.6 + 0.2 * sin(1.3 * t), 0.75), ease(12, 11, t))
    if t < 31:
        q = bucket_place(t)
        w = ease(27.6, 28.3, t) * ease(31.0, 30.75, t)
        left, right = ((q + A @ V(0.33 * d, 0.1, 0), w) if w > 0 else x for d, x in ((-1, left), (1, right)))
        lean = 0.15 * bump(t, 30.1, 30.9)
    if 31.0 <= t < 36.2:
        turn = -0.35
        yes = bump(t, 32.0, 33.4)
        right = (o + A @ V(0.6, 3.1 + 0.1 * sin(12 * t), 0.2), yes)
    if t >= 36.2:
        right = (BANNER + V(2.15, 1.8, 0.1), ease(36.2, 36.5, t) * ease(42.8, 42.5, t))
        turn = -0.4 * ease(37.2, 37.6, t) * ease(42.3, 42.0, t)
        left = (o + A @ V(-0.75, 3.1 + 0.1 * sin(10 * t), 0.35), ease(44.3, 44.7, t))
    face = mood(t, [(-1, "neutral"), (6, "smile"), (21.8, "surprised"), (28.4, "smile"), (30.7, "happy"), (32, "joy"), (34.2, "neutral"), (38.4, "surprised"), (43.9, "happy")], blinks=(5.2, 9.1, 23.9, 29.4, 33.2, 36.8, 41.4, 45.9))
    head, H, hands = pidlitok.draw(m, t, face, left, right, lean=lean, turn=turn, nod=nod)
    hat_on(m, head, H, headphones, s=1.02)
    if 27.5 < t:
        put(m, stamp("bucket", colour="#5f8fc4"), bucket_place(t) + up * -0.12, R=rot(0.4) @ tilt(pi), s=1.15 * (1 + 0.08 * bump(t, 30.75, 31.1)))
    if 28 < t < 41:
        breath(m, head, H, t + 1.1, True)


def scarf_place(t):
    s = susida.now(t)
    o, A = s["o"], rot(s["yaw"])
    neck, hold = o + V(0, 2.05, 0), o + A @ V(0, 1.75, 0.72)
    p = lerp(neck, hold, ease(28.75, 29.15, t))
    return throw(p, MEN[2] + V(0, 1.9 * SIZE[2], 0), ease(30.95, 31.45, t), 0.7)


def bucket_place(t):
    s = pidlitok.now(t)
    p = s["o"] + rot(s["yaw"]) @ V(0, 1.5, 0.75)
    top, _ = crown(1, t)
    return throw(p, top + V(0, 0.2, 0), ease(30.25, 30.75, t), 0.8)


def grandma(m, t):
    if t < LIGHT - 0.1:
        return
    seat = CHAIR + V(0, 0.93, 0.02)
    touched = ease(43.55, 44.0, t)
    c = seat + V(0, 1.3, 0.52)
    left = c + V(-0.3, 0.06 + 0.02 * sin(5 * t), 0)
    right = c + V(0.3, 0.06 + 0.02 * sin(5 * t), 0)
    knees = [seat + V(0.25 * d, 0.24, 0.5) for d in (-1, 1)]
    face = mood(t, [(40, "neutral"), (43.35, "surprised"), (44.35, "happy")], blinks=(43.2, 44.3, 45.6))
    head, H = sit(m, t, lida, tuple(seat), 0.0, hands=[lerp(k, h, touched) for k, h in zip(knees, (left, right))], expression=face, lean=0.1 * touched, turn=0.18 * ease(43.4, 43.8, t), nod=0.05 - 0.05 * touched, id="lida")
    k = Kit(m, seat)
    k.soft(0, 0.2, 0.42, 1.0, 0.16, 0.85, "#8f4a6a", CLOTH, e=0.45)  # a plaid on her knees


def animate(m, t):
    weather(m, t)
    window(m, t)
    snowmen(m, t)
    cloth_and_lights(m, t)
    child(m, t)
    janitor(m, t)
    neighbours(m, t)
    grandma(m, t)


SNOW = """
uniform float warm;
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    if(p.z<-5.45&&p.z>-12.5&&abs(p.x)<4.3&&k!=82&&k!=83){col*=vec3(2.0,1.7,1.18);return;}  // the lit room keeps its own light at night
    if(k<80||k==82||k==83||p.z<-5.6)return;
    // Snow lies on everything that stands in the yard, but not on the place where people carry things about.
    float w=smoothstep(.42,.78,n.y);
    if(k==85||k==95)w=max(w,.5*smoothstep(.05,.6,n.y));
    if(k!=89)col*=mix(vec3(1),vec3(1.75,1.5,1.12),warm*smoothstep(0.,.6,-n.z)*smoothstep(4.5,-2.,p.z));  // the window shines on faces
    vec2 q=abs(p.xz-vec2(.1,1.))-vec2(4.75,3.9);
    if(p.y>.1)w*=smoothstep(-.05,.3,max(q.x,q.y));
    float lum=dot(col,vec3(.3,.59,.11));
    vec3 snow=mix(vec3(.56,.63,.92),vec3(1.1,1.08,1.05),smoothstep(.1,.62,lum))+.03*a;
    col=mix(col,snow,w*smoothstep(.12,.34,noise(p.xz*.9)*.5+noise(p.xz*3.1)*.3+.1));
}
"""

take = Shot(
    "yard",
    0,
    [
        (-1.0, (1.7, 2.0, 6.2), (-0.62, 1.55, -0.8), 47),
        (0.0, (1.6, 2.0, 6.0), (-0.62, 1.55, -0.8), 47),  # "Малий": he turns the snowman
        (2.4, (0.5, 2.15, 6.0), (-0.65, 1.7, -1.4), 48),  # "стіни"
        (3.4, (-1.2, 2.5, 6.8), (1.6, 2.2, 0.6), 50),
        (4.9, (-2.7, 2.7, 7.1), (5.0, 2.7, 3.2), 52),  # "У дворі"
        (6.9, (-1.7, 3.0, 7.3), (5.6, 3.2, 3.3), 53),  # "ялинку"
        (8.0, (0.1, 2.6, 8.8), (0.7, 2.0, 0.6), 50),
        (9.2, (0.1, 2.4, 8.5), (0.15, 1.8, 0.3), 49),  # "за що"
        (10.3, (0.1, 2.3, 8.0), (0.05, 1.8, 0.2), 49),
        (11.3, (-0.6, 1.95, 4.3), (-1.3, 1.6, -0.2), 43),  # "Він не покараний"
        (12.9, (-0.65, 1.95, 4.0), (-1.25, 1.6, -0.3), 43),
        (13.6, (-1.5, 2.5, 8.6), (-2.2, 1.6, -0.2), 50),
        (14.2, (-1.4, 2.7, 9.6), (-1.75, 1.6, -0.2), 50),  # "другого"
        (15.4, (-1.0, 2.7, 9.4), (-1.2, 1.6, -0.3), 50),
        (17.0, (0.2, 2.9, 9.0), (-0.1, 1.75, -0.5), 48),  # "спиною"
        (18.3, (3.3, 2.5, 7.8), (3.65, 2.1, 1.8), 46),  # "Може"
        (20.4, (3.35, 2.45, 7.3), (3.6, 2.15, 1.8), 45),
        (21.4, (0.9, 2.0, 5.2), (0.0, 1.55, 0.3), 43),  # "Мороз"
        (22.9, (0.75, 1.95, 4.8), (0.0, 1.6, 0.3), 43),
        (24.6, (1.7, 2.4, 5.0), (0.0, 1.95, 0.0), 47),  # "сніговикові"
        (26.4, (0.2, 2.2, 6.3), (0.45, 1.95, 0.6), 46),  # "двірник"
        (28.3, (0.15, 2.1, 5.7), (0.4, 1.85, 0.7), 46),
        (29.6, (0.1, 3.4, 9.0), (0.1, 1.7, -0.2), 49),  # "весь двір"
        (30.8, (0.9, 3.1, 7.8), (1.1, 1.9, -0.4), 48),  # "відро"
        (31.8, (-0.6, 3.0, 7.8), (-0.9, 1.8, -0.4), 48),  # "шарф"
        (32.9, (-0.2, 2.9, 8.4), (-0.05, 1.8, -0.3), 49),  # "гірлянду"
        (34.0, (-3.0, 2.3, 6.9), (-0.6, 1.7, -0.3), 46),  # five backs
        (35.7, (2.3, 2.3, 7.0), (0.4, 1.8, -0.4), 46),
        (37.1, (0.5, 2.3, 8.8), (0.1, 2.75, -1.4), 51),  # "полотно"
        (38.4, (0.3, 2.3, 8.7), (0.42, 1.9, 2.5), 46),  # "То на кого"
        (39.9, (0.25, 2.2, 8.3), (0.42, 1.85, 2.5), 45),
        (41.1, (0.35, 4.5, 4.9), (0.1, 3.1, -3.0), 48),
        (42.0, (0.6, 3.75, 1.2), (0.0, 2.95, -5.2), 50),  # "спалахує"
        (42.6, (0.62, 3.55, -1.2), (-0.05, 2.9, -5.4), 52),
        (43.2, (0.5, 3.35, -2.9), (-0.4, 2.75, -6.0), 49),
        (44.2, (0.3, 3.15, -3.5), (-0.8, 2.75, -6.6), 45),  # "бабусю"
        (44.7, (0.45, 3.2, -4.3), (-0.8, 2.8, -6.5), 46),
        (45.2, (1.0, 3.45, -6.1), (-0.6, 2.9, -6.4), 52),
        (45.6, (0.95, 3.7, -8.2), (-0.15, 2.7, -4.6), 58),
        (46.0, (0.4, 3.75, -9.3), (0.12, 2.5, -1.5), 62),  # "може": faces, words, the whole yard
        (47.1, (0.32, 3.75, -9.7), (0.1, 2.5, -1.5), 61),
        (48.5, (0.3, 3.75, -9.9), (0.1, 2.5, -1.5), 61),
    ],
    light="day",
    shadow=((0, 0, 0), 20),
    sd=0.27,
)

scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=(), shader=SNOW)
