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

def trailer(m):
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
    d = b.sub(-0.8, 2.15, 1.5, R=rot(-1.9))  # the open door
    d.soft(0.75, 0, 0, 1.5, 2.75, 0.1, SIL, SHINY, e=0.2)
    d.soft(0.75, 0.55, 0.05, 0.8, 0.8, 0.04, "#ffd58a", GLOW, e=0.4)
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
    bulbs(k, (-3.8, 4.1, -1.1), (4.6, 4.1, -1.1), 0.28, 22)
    b.can(0.4, 3.8, -0.3, 0.28, 0.35, "#8f939f", SHINY)
    b.path([(3.0, 3.7, 0), (3.0, 5.6, 0)], 0.03, "#8f939f", SHINY)
    for i in range(4):
        b.rod((3.0 - 0.6 + 0.1 * i, 4.6 + 0.28 * i, 0), (3.6 - 0.1 * i, 4.6 + 0.28 * i, 0), 0.02, "#8f939f", SHINY)
    k.sub(0.4, 4.75, -1.0).box(0, 0, 0, 4.9, 0.66, 0.07, "#2b3f7c")
    k.label(0.4, 4.75, -0.95, 4.5, 0.5, "HAPPY 4TH OF JULY", "#2b3f7c")
    S.usa(k, 2.1, 3.3, -0.9, 1.5, R=rot(0.1) @ roll(-0.3))
    # desert life
    P.cactus(m, V(-4.3, 0, 0.6), 0.4, h=4.2); P.cactus(m, V(6.3, 0, -2.0), 1.2, h=5.0); P.cactus(m, V(-9, 0, -8), h=5); P.cactus(m, V(11, 0, -12), h=6)
    for i, (x, z, r) in enumerate([(-2.6, 1.9, .3), (3.6, 1.8, .4), (-3.2, 3.0, .22), (2.3, 3.6, .25), (4.6, 0.3, .5), (-1.9, 4.2, .2)]):
        P.rock(m, V(x, 0, z), r=r, seed=i, colour="#a8654a")
    S.mailbox(k.sub(-2.1, 0, 2.7, 0.3), colour="#e0793a")
    c = k.sub(3.0, 0, 1.0, -0.5)  # a folding chair
    for s in (-1, 1):
        c.path([(0.45 * s, 0, 0.5), (0.45 * s, 1.0, -0.35), (0.45 * s, 1.9, -0.6)], 0.035, SIL, SHINY); c.path([(0.45 * s, 0, -0.45), (0.45 * s, 0.9, 0.45)], 0.035, SIL, SHINY)
    for i in range(5):
        c.box(-0.36 + 0.18 * i, 0.9, 0, 0.14, 0.03, 0.9, ("#2f9a9a", "#f7ecd2")[i % 2]); c.box(-0.36 + 0.18 * i, 1.45, -0.5, 0.14, 0.9, 0.03, ("#2f9a9a", "#f7ecd2")[i % 2], R=tilt(-0.27))
