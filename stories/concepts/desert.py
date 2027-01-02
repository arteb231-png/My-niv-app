"""A silver trailer alone at the end of a desert road."""
from math import pi, sin, cos
import numpy as np
from engine import props as P
from engine.core import V, rot, tilt, roll
from engine.kit import Kit, GLOW, SHINY, CLOTH, PLANKS, GLASS, shade
from engine.parts import *
import sets as S
SIL = "#c9ccd6"

def mesa(k, x, z, r, h, seed=0):
    g = np.random.default_rng(seed)
    q = k.sub(x, -0.5, z, g.uniform(0, 3))
    y, rr = 0, r * 1.5
    for i in range(7):
        t = h * (0.3 if i == 0 else 0.117)
        n = r * (1.06 - 0.035 * i + 0.05 * (i % 2))
        q.turn(0, y, 0, [rr, n, n * 0.985, 0.001] if i == 6 else [rr, n, n * 0.97], [0, t, t * 1.01, t * 1.02] if i == 6 else [0, t, t * 1.02], ("#b5603f", "#c9784e", "#a5523a")[i % 3], n=17 + i % 3, depth=0.7)
        y, rr = y + t, n

def trailer(m, open_=True):
    """open_=False leaves the door to the scene: draw door(m, angle)."""
    k = Kit(m)
    terrain(k, "sand", "summer", flat=(40, 30), slope=0.03)
    ground(m, "dirt", 2.2, 9, (0.0, 0.02, 3.0))
    for i, (x, z, r, h) in enumerate([(-17, -52, 10, 17), (7, -60, 13, 19), (34, -56, 12, 16), (-44, -56, 12, 15)]):
        mesa(k, x, z, r, h, i)
    b = k.sub(0.4, 0, -3.2)
    # the riveted shell
    b.soft(0, 2.15, 0, 9.6, 3.4, 2.9, SIL, SHINY, e=0.42, n=61, rows=33)
    for x in (-3.3, -2.0, -1.15, 1.15, 2.3, 3.4):
        for i in range(13):
            y = 0.75 + 0.235 * i
            zz = 1.45 * max(0.0, 1 - abs((y - 2.15) / 1.7) ** (2 / 0.42)) ** (0.42 / 2)
            b.ball(x, y, zz + 0.01, 0.03, "#8f939f", SHINY, n=8, rows=6)
    b.box(0, 1.05, 1.44, 8.4, 0.1, 0.06, "#2f9a9a", SHINY); b.box(0, 0.88, 1.43, 8.3, 0.1, 0.06, "#e0793a", SHINY)
    for x, w in ((-2.95, 1.7), (2.95, 1.7)):
        b.soft(x, 2.55, 1.42, w + 0.24, 1.2, 0.14, "#8f939f", SHINY, e=0.3)
        b.soft(x, 2.55, 1.46, w, 0.98, 0.12, "#ffd58a", GLOW, e=0.3)
        for s in (-1, 1):
            u = np.linspace(0, 1, 9)
            b.sheet([np.stack((x + s * (w / 2 - 0.05 - q * u), np.full(9, 2.55 + e), 1.54 + 0.012 * np.sin(u * 20)), 1) for q, e in ((0.3 * w, 0.44), (0.16 * w, -0.42))], "#e0793a", CLOTH)
    b.soft(0, 2.15, 1.42, 1.75, 2.95, 0.12, "#8f939f", SHINY, e=0.2)   # the doorway
    b.soft(0, 2.15, 1.46, 1.5, 2.72, 0.1, "#ffcf7a", GLOW, e=0.2)
    if open_:
        door(m, -1.9)
    for x in (-2.6, 2.6):
        b.can(x, 0.5, 1.15, 0.5, 0.3, "#26242e", R=tilt(pi / 2), n=29); b.can(x, 0.5, 1.4, 0.26, 0.08, SIL, SHINY, R=tilt(pi / 2), n=21)
    for i in range(3):
        b.box(0, 0.62 - 0.2 * i, 1.9 + 0.38 * i, 1.9, 0.12, 0.44, "#7a4a2c", PLANKS)
        b.box(0, 0.3 - 0.1 * i, 1.9 + 0.38 * i, 1.7, 0.5 - 0.2 * i, 0.3, "#5a3a28")
    b.box(0, 0.62, 1.7, 2.1, 0.12, 0.7, "#7a4a2c", PLANKS)
    for i in range(14):  # the awning
        x = -4.3 + 8.6 * (i + 0.5) / 14
        c = ("#e0793a", "#f7ecd2")[i % 2]
        b.sheet([[(x - 0.31, 4.55 - 0.25 * v, 0.6 + 1.5 * v), (x + 0.31, 4.55 - 0.25 * v, 0.6 + 1.5 * v)] for v in np.linspace(0, 1, 5)] + [[(x - 0.31, 4.0, 2.14), (x + 0.31, 4.0, 2.14)]], c, CLOTH)
    for x in (-4.2, 4.2):
        b.rod((x, 0, 2.05), (x, 4.3, 2.05), 0.05, "#8f939f", SHINY)
    bulbs(k, (-3.8, 4.5, -0.98), (4.6, 4.5, -0.98), 0.06, 22)
    b.can(0.4, 3.8, -0.3, 0.28, 0.35, "#8f939f", SHINY)
    b.path([(3.0, 3.7, 0), (3.0, 5.6, 0)], 0.03, "#8f939f", SHINY)
    for i in range(4):
        b.rod((3.0 - 0.6 + 0.1 * i, 4.6 + 0.28 * i, 0), (3.6 - 0.1 * i, 4.6 + 0.28 * i, 0), 0.02, "#8f939f", SHINY)
    k.sub(-0.1, 4.78, -1.0).box(0, 0, 0, 3.9, 0.66, 0.07, "#2b3f7c")
    k.label(-0.1, 4.78, -0.95, 3.7, 0.5, "HAPPY 4TH OF JULY", "#2b3f7c")
    S.usa(k, 4.2, 3.3, -0.9, 1.5, R=rot(0.1) @ roll(-0.3))
    # desert life
    P.cactus(m, V(-6.9, 0, 1.9), 0.4, h=4.2); P.cactus(m, V(6.3, 0, -2.0), 1.2, h=5.0); P.cactus(m, V(-17, 0, -7), h=5); P.cactus(m, V(11, 0, -12), h=6)
    for i, (x, z, r) in enumerate([(-2.6, 1.9, .3), (3.6, 1.8, .4), (-3.2, 3.0, .22), (2.3, 3.6, .25), (4.6, 0.3, .5), (-1.9, 4.2, .2)]):
        P.rock(m, V(x, 0, z), r=r, seed=i, colour="#a8654a")
    S.mailbox(k.sub(5.4, 0, 2.7, -0.3), colour="#e0793a")
    c = k.sub(4.5, 0, 0.9, -0.5)  # a folding chair
    for s in (-1, 1):
        c.path([(0.45 * s, 0, 0.5), (0.45 * s, 1.0, -0.35), (0.45 * s, 1.9, -0.6)], 0.035, SIL, SHINY); c.path([(0.45 * s, 0, -0.45), (0.45 * s, 0.9, 0.45)], 0.035, SIL, SHINY)
    for i in range(5):
        c.box(-0.36 + 0.18 * i, 0.9, 0, 0.14, 0.03, 0.9, ("#2f9a9a", "#f7ecd2")[i % 2]); c.box(-0.36 + 0.18 * i, 1.45, -0.5, 0.14, 0.9, 0.03, ("#2f9a9a", "#f7ecd2")[i % 2], R=tilt(-0.27))


def door(m, a=-1.9):
    """The silver door on its hinge: 0 is shut, -1.9 stands wide open."""
    d = Kit(m).sub(0.4, 0, -3.2).sub(-0.8, 2.15, 1.56, R=rot(a))
    d.soft(0.77, 0, 0, 1.56, 2.78, 0.1, SIL, SHINY, e=0.2)
    d.soft(0.77, 0.6, 0.035, 0.86, 0.86, 0.06, "#8f939f", SHINY, e=0.35)
    d.soft(0.77, 0.6, 0.05, 0.72, 0.72, 0.06, "#ffd58a", GLOW, e=0.35)
    d.box(0.77, -0.62, 0.055, 1.1, 0.06, 0.03, "#e0793a", SHINY)
    d.box(0.77, -0.76, 0.055, 1.1, 0.06, 0.03, "#2f9a9a", SHINY)
    d.ball(1.38, -0.1, 0.1, 0.07, "#d9b24a", SHINY)
    for y in (-1.1, 0.0, 1.1):
        d.can(0.0, y, 0.0, 0.05, 0.24, "#8f939f", SHINY)
    for i in range(10):
        for x in (0.1, 1.44):
            d.ball(x, -1.2 + 0.265 * i, 0.055, 0.025, "#8f939f", SHINY, n=8, rows=6)


def candybowl(k):
    """Last year's candy on a stool: full to the brim, dusty, with a cobweb and a sign that asks for nothing much."""
    for s in (-1, 1):
        for q in (-1, 1):
            k.rod((0.3 * s, 0, 0.3 * q), (0.22 * s, 1.0, 0.22 * q), 0.045, "#7a4a2c")
    for y in (0.35, 0.62):
        for s in (-1, 1):
            k.rod((-0.27, y, 0.27 * s), (0.27, y, 0.27 * s), 0.025, "#6c4028")
    k.soft(0, 1.04, 0, 0.86, 0.1, 0.8, "#8a5836", PLANKS, e=0.25)
    k.turn(0, 1.09, 0, [0.001, 0.2, 0.22, 0.36, 0.44, 0.46, 0.43, 0.3], [0, 0, 0.05, 0.16, 0.34, 0.36, 0.34, 0.2], "#e0793a", SHINY, n=41)
    for i in range(9):  # black bats round the bowl
        a = 2 * pi * i / 9
        q = k.sub(0.405 * sin(a), 1.31, 0.405 * cos(a), R=rot(a) @ tilt(-0.25))
        for s in (-1, 1):
            q.ball(0.045 * s, 0.01, 0.0, (0.045, 0.022, 0.01), "#2a2030", n=9, rows=6, R=roll(0.4 * s))
        q.ball(0, 0, 0.0, 0.022, "#2a2030", n=9, rows=6)
    g = np.random.default_rng(5)
    for i in range(54):  # wrapped candy, greyed by a year of dust
        a, r0 = g.uniform(0, 2 * pi), 0.38 * g.uniform() ** 0.5
        y = 1.42 + 0.2 * (1 - (r0 / 0.4) ** 2) + g.uniform(-0.02, 0.03)
        c = ("#b5625e", "#7f9a72", "#c9a862", "#7a86a8", "#a87a9a", "#c98f62")[i % 6]
        q = k.sub(r0 * cos(a), y, r0 * sin(a), R=rot(g.uniform(0, 3)) @ roll(g.uniform(-0.7, 0.7)))
        q.ball(0, 0, 0, (0.065, 0.045, 0.045), c, n=13, rows=9)
        for s in (-1, 1):
            q.turn(0.06 * s, 0, 0, [0.012, 0.045], [0, 0.05], shade(c, 0.15), CLOTH, R=roll(-s * pi / 2), n=9)
    for i in range(7):  # the web over it
        a = 0.35 + i * 0.4
        k.path([(0.45 * cos(a), 1.44, 0.45 * sin(a)), (0.1 * cos(a), 1.7, 0.1 * sin(a)), (-0.42 * cos(a), 1.45, -0.42 * sin(a))], 0.006, "#e9e6e0", CLOTH, n=5)
    for h in (0.12, 0.24, 0.36):
        k.path([(h * cos(a), 1.72 - 0.9 * h * h * 1.6, h * sin(a)) for a in np.linspace(0, 2 * pi, 17)], 0.005, "#e9e6e0", CLOTH, n=5)
    k.ball(0.2, 1.72, 0.18, 0.035, "#26242e", SHINY)
    q = k.sub(-0.02, 2.42, -0.77, R=roll(-0.05))  # the sign, taped to the wall over it
    q.box(0, 0, 0, 1.0, 0.52, 0.03, "#b98a58")
    q.label(0, 0.13, 0.018, 0.92, 0.2, "PLEASE", "#b98a58")
    q.label(0, -0.1, 0.018, 0.92, 0.22, "TAKE TWO", "#b98a58")


def ghost(k, t=0.0, wave=0.0, shut=0.0):
    """A small kid under a big bedsheet."""
    n, rows = 49, []
    a = np.linspace(0, 2 * pi, n)
    for y, r0 in ((2.18, 0.001), (2.15, 0.2), (2.02, 0.4), (1.8, 0.5), (1.5, 0.5), (1.25, 0.46), (0.95, 0.5), (0.6, 0.58), (0.28, 0.68)):
        d = max(0.0, (1.5 - y) / 1.3)
        fold = 1 + 0.13 * d * np.sin(9 * a + 0.5 * sin(1.3 * t)) + 0.05 * d * np.sin(5 * a + 1.1 * t)
        bump = wave * 0.4 * np.exp(-(((a - 0.55 + 0.25 * sin(9 * t)) / 0.22) ** 2)) * np.exp(-((y - 1.38) / 0.3) ** 2)
        rows.append(np.stack((r0 * fold * np.cos(a) + bump * np.cos(a), np.full(n, y) + 0.05 * d * np.sin(9 * a) + 0.6 * bump, r0 * fold * np.sin(a) + bump * np.sin(a)), 1))
    k.sheet(np.stack(rows), "#f4f1ea", CLOTH)
    for s in (-1, 1):
        k.ball(0.17 * s, 1.72, 0.445, (0.1, 0.14 * (1 - 0.92 * shut), 0.05), "#1d1a24", n=21, rows=13)
        k.ball(0.2 * s, 1.77, 0.49, 0.025 * (1 - shut) + 0.001, "#fbfaf5", GLOW, n=9, rows=6)
        k.soft(0.2 * s, 0.1, 0.1, 0.24, 0.2, 0.4, "#c2303a", SHINY, e=0.5)
        k.box(0.2 * s, 0.03, 0.1, 0.26, 0.05, 0.42, "#f4f0e6")
    k.ball(0, 1.5, 0.48, (0.07, 0.05, 0.03), "#1d1a24", n=13, rows=9)
    for x, y, c in ((-0.3, 0.9, "#7fa6c9"), (0.28, 0.75, "#e8b8c8"), (0.02, 1.05, "#a8c98f")):  # flowers of the sheet
        for i in range(5):
            b = 2 * pi * i / 5
            k.ball(x + 0.05 * cos(b), y + 0.05 * sin(b), 0.52, (0.03, 0.03, 0.04), c, CLOTH, n=7, rows=5)
