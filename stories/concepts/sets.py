"""Concept sets: an American suburb and a bank lobby."""
from math import pi, sin, cos
import numpy as np
from engine import props as P
from engine.core import V, rot, tilt, roll
from engine.kit import Kit, GLOW, SHINY, CLOTH, PLANKS, GLASS, shade
from engine.parts import *

CREAM, RED, TEAL, GOLD, IRON, INK, WOOD = P.CREAM, P.RED, P.TEAL, P.GOLD, P.IRON, P.INK, P.WOOD
WHITE = "#f6f3ea"


def usa(k, x, y, z, w=1.7, R=None):
    """The stars and stripes, hung from a slanted pole."""
    q = k.sub(x, y, z, R=R)
    h = w * 0.58
    u = np.linspace(0, 1, 25)
    wave = lambda a, v, e=0.0: np.stack((w * a, -h * v + 0.03 * np.sin(5 * a), 0.07 * np.sin(8 * a + v) + e), 1)
    for i in range(13):
        q.sheet([wave(u, (i + j) / 13) for j in (0, 0.5, 1)], "#c2303a" if i % 2 == 0 else "#fbf8f0", CLOTH)
    for e in (-0.012, 0.012):
        q.sheet([wave(u * 0.42, v, e) for v in np.linspace(0, 7 / 13, 5)], "#2b3f7c", CLOTH)
        for r in range(5):
            for c in range(6):
                a, v = 0.035 + 0.07 * c, 0.055 + 0.105 * r
                p = wave(np.array([a]), v, e * 1.6)[0]
                q.ball(*p, 0.021 * w, "#ffffff", n=7, rows=5)
    q.rod((-0.03, 0.25, 0), (-0.03, -h - 0.9, 0), 0.035, WOOD)
    q.ball(-0.03, 0.3, 0, 0.07, GOLD, SHINY)


def pane(k, x, y, w=1.7, h=2.1, lit=False, shutter="#33506e"):
    k.box(x, y, 0.02, w, h, 0.06, "#ffd98a" if lit else "#31486b", GLOW if lit else GLASS)
    for s in (-1, 1):
        k.box(x + s * (w / 2 + 0.07), y, 0.1, 0.18, h + 0.3, 0.2, WHITE)
        k.box(x, y + s * (h / 2 + 0.07), 0.1, w + 0.32, 0.18, 0.22, WHITE)
        k.box(x + s * (w / 2 + 0.47), y, 0.08, 0.56, h + 0.24, 0.1, shutter)
        for j in range(10):
            k.box(x + s * (w / 2 + 0.47), y - h * 0.45 + h * 0.1 * j, 0.14, 0.42, 0.11, 0.05, shade(shutter, 0.12), R=tilt(0.5))
    k.box(x, y, 0.08, 0.07, h, 0.07, WHITE)
    k.box(x, y, 0.08, w, 0.08, 0.07, WHITE)
    for s in (-1, 1):
        u = np.linspace(0, 1, 11)
        k.sheet([np.stack((x + s * (w / 2 - 0.02 - q * u), np.full(11, y + e), 0.062 + 0.012 * np.sin(u * 20)), 1) for q, e in ((0.36 * w, h / 2), (0.26 * w, 0), (0.15 * w, -h / 2))], "#f3e6d2", CLOTH)


def house(m, o, colour="#dfe6e4", roofc="#5d6470", doorc="#b0392f", lit=False, w=10.0, yaw=0.0, porch=True, door=True, number="47"):
    """A clapboard house. Front wall at local z=0, porch to z=2.5."""
    k = Kit(m, o, yaw)
    h = 5.0
    k.box(0, h / 2, -3, w, h, 6, shade(colour, -0.1))
    k.box(0, 0.25, -3, w + 0.2, 0.5, 6.2, "#8c8580")
    for i in range(15):  # clapboards
        k.box(0, 0.62 + 0.31 * i, 0.03, w, 0.3, 0.07, colour if i % 2 else shade(colour, 0.06), R=tilt(0.1))
    for s in (-1, 1):
        k.box(s * (w / 2), h / 2, 0.06, 0.3, h, 0.2, WHITE)
    roof(k, -w / 2, w / 2, h, -6.6, 0.7, 2.9, roofc)
    k.box(0, h + 0.02, 0.75, w + 1, 0.22, 0.16, WHITE)
    c = k.sub(-w * 0.3, h + 1.4, -2.2)
    c.box(0, 0.8, 0, 0.95, 2.4, 0.8, "#a5573f")
    c.box(0, 2.03, 0, 1.15, 0.16, 1.0, "#cfc5b6")
    g = k.sub(w * 0.24, h + 0.5, -0.9)  # a dormer
    g.box(0, 0.75, 0, 2.2, 1.7, 1.6, colour)
    pane(g.sub(0, 0.8, 0.82), 0, 0, 0.9, 1.0, lit)
    for s in (-1, 1):
        g.box(s * 0.68, 1.95, 0, 1.75, 0.13, 2.0, roofc, R=roll(-s * 0.62))
    for x in (-w * 0.33, w * 0.33):
        pane(k.sub(x, 0, 0.08), 0, 2.6, lit=lit)
    d = k.sub(0, 0.34 if porch else 0, 0.1)
    if door:
        P.door(k.m, k.at(0, 0.34, 0.12), yaw, colour=doorc, frame=WHITE)
    k.label(1.25, 3.0, 0.16, 0.5, 0.34, number, INK)
    k.box(1.3, 2.35, 0.14, 0.22, 0.42, 0.12, INK)  # porch lamp
    k.ball(1.3, 2.3, 0.27, (0.11, 0.17, 0.11), "#ffe2a0", GLOW)
    if porch:
        k.box(0, 0.17, 1.35, w * 0.98, 0.34, 2.6, "#a89a88", PLANKS)
        for i in range(2):
            k.box(0, 0.11 - 0.0 * i, 2.85 + 0.35 * (1 - i), 2.6, 0.22 if i == 0 else 0.3, 0.4, "#b8ab99")
        for x in (-4.6, -1.65, 1.65, 4.6):
            k.box(x, 2.3, 2.4, 0.26, 4.0, 0.26, WHITE)
            k.box(x, 0.55, 2.4, 0.4, 0.5, 0.4, WHITE)
            k.box(x, 4.15, 2.4, 0.42, 0.22, 0.42, WHITE)
        k.box(0, 4.4, 2.4, w * 0.99, 0.32, 0.3, WHITE)
        for i in range(6):
            u = i / 5
            k.box(0, 4.62 + 0.5 * (1 - u), 0.2 + 2.6 * u, w + 0.5, 0.12, 0.66, shade(roofc, 0.05 * (i % 3) - 0.05), R=tilt(0.19))
        for a, b in ((-4.6, -1.65), (1.65, 4.6)):
            for y in (0.6, 1.4):
                k.box((a + b) / 2, y, 2.4, b - a, 0.1, 0.12, WHITE)
            for i in range(9):
                k.box(a + (b - a) * (i + 0.8) / 9.6, 1.0, 2.4, 0.08, 0.8, 0.08, WHITE)
    return k


def suburb(m, lit=False, colour="#dfe6e4", door=True, porch=True):
    k = Kit(m)
    height = hills(k, "grass", "summer", 10, 0.06)
    ground(m, "paving", 90, 2.6, (0, 0.03, 5.2))
    ground(m, "paving", 2.3, 6.0, (0, 0.035, 1.2))
    ground(m, "asphalt", 90, 8, (0, 0.02, 11))
    curb(k, 6.6, h=0.25)
    main = house(m, V(0, 0, -5.2 if porch else -4.1), colour, lit=lit, door=door, porch=porch)
    house(m, V(-14.5, 0, -6.4), "#e6d2a6", "#7d5a48", "#2f6b6a", lit=lit, number="45")
    house(m, V(14.5, 0, -6.4), "#a9bccb", "#4f4a55", "#d9a13a", lit=lit, number="49")
    for x in (-28, 29):
        house(m, V(x, 0, -8), "#d9c3b6", "#66594f", "#4f6a86", lit=lit, number="51")
    for i, (x, z, h) in enumerate([(-7.4, -9, 9), (7.6, -10, 10), (-21, -9, 8), (21.5, -10, 9), (1, -17, 11), (-9, -19, 12), (11, -20, 12)]):
        tree(k, x, 0, z, "summer", i, "tree", h)
    woods(k, height, "summer", 26, 4, 34, 60, ("tree", "fir"))
    for s in (-1, 1):
        for i in range(3):
            P.bush(m, V(s * (2.5 + 1.25 * i), 0, -2.0), seed=i, s=0.62, colour="#4f8a4a")
    P.hydrant(m, V(4.7, 0, 6.0), s=0.9)
    lawn(k, [(0, 1.2, 2.7, 6.4), (0, 5.2, 90, 3.0), (0, -4, 10.6, 5), (0, 11, 90, 9), (-14.5, -6, 11, 7), (14.5, -6, 11, 7)], 5200, h=0.2, seed=2, z=(-9, 7))
    wire(k, (-40, 10, -11), (40, 10.5, -11), 1.2)
    return k


def mailbox(k, colour="#3a5f8a", flag=True):
    """The classic American kerb mailbox."""
    k.box(0, 0.85, 0, 0.16, 1.7, 0.16, WHITE)
    k.box(0, 0.08, 0, 0.34, 0.16, 0.34, "#8c8580")
    k.box(0, 1.74, 0.1, 0.5, 0.08, 1.0, WHITE)
    k.box(0, 1.97, 0.1, 0.5, 0.38, 1.0, colour)
    k.can(0, 2.16, -0.4, 0.25, 1.0, colour, R=tilt(pi / 2))
    k.box(0, 1.97, 0.61, 0.44, 0.36, 0.03, shade(colour, 0.15))
    k.ball(0, 2.2, 0.63, (0.05, 0.05, 0.04), GOLD, SHINY)
    k.box(0.28, 2.25, 0.2, 0.03, 0.5, 0.06, RED)
    k.box(0.28, 2.45, 0.28, 0.03, 0.16, 0.24, RED)


def flamingo(k, colour="#f07aa0"):
    """A plastic lawn flamingo on two wires."""
    for x in (-0.07, 0.07):
        k.rod((x, 0, 0), (x, 0.9, 0), 0.018, IRON)
    k.ball(0, 1.1, -0.05, (0.21, 0.25, 0.4), colour, SHINY)
    for s in (-1, 1):
        k.ball(0.17 * s, 1.13, -0.12, (0.07, 0.18, 0.33), shade(colour, -0.12), SHINY)
    k.turn(0, 1.13, -0.4, [0.15, 0.08, 0.001], [0, 0.18, 0.3], shade(colour, 0.15), SHINY, R=tilt(-1.9))
    k.path([(0, 1.2, 0.25), (0, 1.5, 0.48), (0, 1.8, 0.36), (0, 2.05, 0.3), (0, 2.16, 0.45)], [0.1, 0.075, 0.06, 0.06, 0.07], colour, SHINY, bend=True)
    k.ball(0, 2.16, 0.47, (0.1, 0.11, 0.14), colour, SHINY)
    k.turn(0, 2.13, 0.57, [0.07, 0.055, 0.001], [0, 0.12, 0.27], "#f7e2c0", SHINY, R=tilt(2.1))
    k.ball(0, 1.98, 0.76, 0.045, INK, SHINY)
    for s in (-1, 1):
        k.ball(0.09 * s, 2.2, 0.5, 0.025, INK, SHINY)


def fine(k, text="FINE", amount="$50", R=None, s=1.0):
    """One framed citation."""
    q = k.sub(0, 0, 0, R=R, s=s)
    q.box(0, 0, 0, 0.62, 0.8, 0.05, GOLD, SHINY)
    q.box(0, 0, 0.022, 0.52, 0.7, 0.03, "#fdf3c8")
    q.box(0, 0.22, 0.035, 0.48, 0.2, 0.02, "#c2303a")
    q.label(0, 0.22, 0.05, 0.44, 0.18, text, "#c2303a")
    q.label(0, -0.04, 0.04, 0.44, 0.2, amount, "#fdf3c8")
    for j in range(3):
        q.box(-0.03 * j, -0.19 - 0.05 * j, 0.042, 0.36 - 0.06 * j, 0.016, 0.006, "#8a8594")


def tablet(k):
    """A point-of-sale screen that asks for a tip. Origin at its foot, the screen looks to +Z."""
    k.can(0, 0, 0, 0.42, 0.07, WHITE, SHINY)
    k.path([(0, 0.05, -0.05), (0, 0.4, -0.16), (0, 0.72, -0.1)], 0.075, WHITE, SHINY, bend=True)
    q = k.sub(0, 1.0, 0, R=tilt(-0.2))
    q.soft(0, 0, -0.03, 2.0, 1.42, 0.12, WHITE, SHINY, e=0.16)
    q.box(0, 0, 0.035, 1.84, 1.26, 0.02, "#22324a", SHINY)
    q.label(0, 0.43, 0.05, 1.6, 0.3, "ADD A TIP?", "#22324a")
    for i, c in enumerate(("18%", "20%", "25%")):
        x = -0.58 + 0.58 * i
        q.soft(x, 0.02, 0.05, 0.54, 0.44, 0.03, "#3f8fd0", SHINY, e=0.2)
        q.label(x, 0.02, 0.07, 0.48, 0.3, c, "#3f8fd0")
    q.soft(0, -0.42, 0.05, 1.1, 0.24, 0.03, "#5a6780", SHINY, e=0.2)
    q.label(0, -0.42, 0.07, 0.9, 0.18, "No tip", "#5a6780")


def moneybag(k):
    k.turn(0, 0, 0, [0.001, 0.42, 0.56, 0.5, 0.2, 0.14, 0.26, 0.001], [0, 0.02, 0.35, 0.75, 1.08, 1.16, 1.36, 1.3], "#cdb07c", CLOTH, round=True)
    k.turn(0, 1.1, 0, [0.15, 0.2, 0.15], [0, 0.05, 0.1], "#7a4a2c")
    k.label(0, 0.5, 0.57, 0.5, 0.5, "$", "#cdb07c")
    for i in range(5):
        P.money(k.m, k.at(-0.12 + 0.06 * i, 1.38, 0.02 * i), 0.4 * i, amount="100", s=0.55 * k.s)


def bank(m):
    k = Kit(m)
    room(k, 19, 10, 6.6, "#d9cfb8", panel="#5f4434", floor="marble", trim=CREAM)
    # A vault door, a name board, three teller windows, a rope line, a flag.
    k.box(0, 5.45, -4.86, 7.6, 1.0, 0.12, "#274b45")
    k.label(0, 5.45, -4.78, 7.0, 0.82, "FIRST NATIONAL BANK", "#274b45")
    v = k.sub(-5.9, 2.5, -4.8)
    v.can(0, 0, 0, 1.95, 0.22, "#8f939f", SHINY, R=tilt(pi / 2), n=49)
    v.can(0, 0, 0.2, 1.62, 0.22, "#b9bdc9", SHINY, R=tilt(pi / 2), n=49)
    v.can(0, 0, 0.4, 0.7, 0.1, "#8f939f", SHINY, R=tilt(pi / 2), n=33)
    for i in range(14):
        a = 2 * pi * i / 14
        v.can(1.78 * cos(a), 1.78 * sin(a), 0.2, 0.1, 0.09, GOLD, SHINY, R=tilt(pi / 2), n=13)
    for i in range(5):
        a = 2 * pi * i / 5 + 0.3
        v.rod((0, 0, 0.58), (0.95 * cos(a), 0.95 * sin(a), 0.58), 0.05, GOLD, SHINY)
        v.ball(0.95 * cos(a), 0.95 * sin(a), 0.58, 0.11, GOLD, SHINY)
    c = k.sub(1.3, 0, -1.7)  # the counter
    c.box(0, 0.8, 0, 8.4, 1.55, 1.1, "#7a4a2c")
    for i in range(7):
        c.box(-3.6 + 1.2 * i, 0.82, 0.57, 1.0, 1.1, 0.05, "#8a5836")
        c.box(-3.6 + 1.2 * i, 0.82, 0.6, 0.76, 0.86, 0.04, "#6c4028")
    c.box(0, 1.62, 0.02, 8.7, 0.12, 1.35, "#e6e0d2", SHINY)
    c.box(0, 0.1, 0.05, 8.5, 0.2, 1.16, "#3c2a22")
    for x in (-3.9, 1.25, 3.9):
        c.box(x, 3.0, -0.3, 0.16, 2.7, 0.16, GOLD, SHINY)
    c.box(0, 4.35, -0.3, 8.1, 0.3, 0.3, "#7a4a2c")
    for i, t in enumerate(("TELLER 1", "TELLER 2")):
        c.label((-1.3, 2.6)[i], 4.35, -0.13, 1.8, 0.26, t, "#7a4a2c")
    P.cash_register(m, c.at(2.9, 1.68, -0.1), 0.15, colour="#4a4d5c", total="0.00")
    P.desk_lamp(m, c.at(-3.3, 1.68, -0.05), 0.5, colour="#2f6b52", s=0.9)
    P.plant(m, V(7.9, 0, -3.6), h=2.6, s=1.2)
    P.clock(m, V(6.6, 4.9, -4.82), r=0.6, hour=9.7)
    P.picture(m, V(6.5, 3.1, -4.84), w=1.5, h=1.1)
    for i in range(4):  # the rope line
        p = k.sub(-4.9 + 1.15 * i, 0, 1.9)
    for x in (-3.0, 0, 3.0, 6.0):
        for z in (-2, 2):
            strip_light(k, x * 1.5 - 2, 6.45, z)
    usa(k, 5.0, 4.0, -4.3, 1.5, R=rot(-0.2))
    return k


def rope(k, a, b):
    for x, z in (a, b):
        k.can(x, 0, z, 0.26, 0.07, GOLD, SHINY)
        k.can(x, 0.05, z, 0.05, 1.5, GOLD, SHINY)
        k.ball(x, 1.62, z, 0.1, GOLD, SHINY)
    u = np.linspace(0, 1, 9)
    k.path([(a[0] + (b[0] - a[0]) * v, 1.4 - 1.5 * v * (1 - v), a[1] + (b[1] - a[1]) * v) for v in u], 0.06, "#a3262e", CLOTH)


def deposit(k, cols=8, rows=6, w=0.46, h=0.42, seed=3):
    """A wall of safe deposit boxes: a little door, a number plate, two locks and a handle each; one stands ajar."""
    g = np.random.default_rng(seed)
    k.box(0, 0, -0.05, cols * w + 0.16, rows * h + 0.16, 0.1, "#6b5a3c")
    for i in range(cols):
        for j in range(rows):
            x, y = (i - (cols - 1) / 2) * w, (j - (rows - 1) / 2) * h
            q = k.sub(x, y, 0.02)
            q.soft(0, 0, 0, w - 0.035, h - 0.035, 0.07, ("#c9a24e", "#bd9544", "#d1ac5c")[g.integers(3)], SHINY, e=0.16, n=17, rows=9)
            q.box(0, 0.1, 0.038, 0.17, 0.07, 0.01, "#f1e6c4")
            for s in (-0.1, 0.1):
                q.can(s, -0.04, 0.035, 0.028, 0.014, "#8f939f", SHINY, R=tilt(pi / 2), n=13)
                q.box(s, -0.04, 0.052, 0.008, 0.03, 0.004, "#2a2620")
            q.rod((-0.06, -0.12, 0.05), (0.06, -0.12, 0.05), 0.014, "#8f939f", SHINY)


def leaflets(k):
    """A rack of bank leaflets, a few gone and one crooked."""
    k.box(0, 1.15, -0.1, 1.2, 1.9, 0.06, "#7a4a2c")
    for x in (-0.55, 0.55):
        k.rod((x, 0, 0.12), (x, 2.1, -0.12), 0.035, GOLD, SHINY)
    for j in range(4):
        k.box(0, 0.45 + 0.45 * j, 0.06, 1.14, 0.1, 0.16, "#8a5836")
        for i in range(4):
            if (i, j) in ((2, 1), (0, 3)):
                continue
            q = k.sub(-0.41 + 0.27 * i, 0.64 + 0.45 * j, 0.05, R=tilt(-0.12) @ roll(0.14 * ((i, j) == (1, 2))))
            q.box(0, 0, 0, 0.22, 0.34, 0.03, ("#3f8fd0", "#3f9a63", "#e0793a", "#8a5aa8")[(i + j) % 4])
            q.box(0, 0.08, 0.018, 0.16, 0.08, 0.005, "#fbf6e6")
            for n in range(3):
                q.box(0, -0.02 - 0.04 * n, 0.018, 0.15, 0.012, 0.004, "#fbf6e6")


def coins(k):
    """A tray of coins in rolls and loose ones."""
    k.soft(0, 0.03, 0, 0.62, 0.06, 0.36, "#4a4d5c", SHINY, e=0.3)
    for i in range(5):
        for j in range(4 + (i % 2)):
            k.can(-0.22 + 0.11 * i, 0.06 + 0.025 * j, 0.03, 0.048, 0.022, ("#d9b24a", "#c9ccd6")[i % 2], SHINY, n=17)
    for i in range(5):
        k.can(0.36 + 0.07 * (i % 3), 0.0, 0.1 - 0.09 * i, 0.045, 0.015, ("#d9b24a", "#c9ccd6")[i % 2], SHINY, n=17)


def mower(k):
    """A red push mower with its bag."""
    k.soft(0, 0.36, 0, 0.95, 0.3, 1.15, "#c2303a", SHINY, e=0.4)
    k.can(0, 0.5, 0, 0.27, 0.2, "#3a3f4e", SHINY)
    k.can(0, 0.7, 0, 0.2, 0.08, "#26242e", SHINY)
    for i in range(6):
        k.box(0.29 * cos(i * pi / 3), 0.6, 0.29 * sin(i * pi / 3), 0.05, 0.16, 0.05, "#8f939f", SHINY)
    for x in (-0.55, 0.55):
        for z in (-0.42, 0.42):
            k.can(x - 0.05, 0.22, z, 0.22, 0.1, "#26242e", R=roll(-pi / 2), n=25)
            k.can(x - 0.06, 0.22, z, 0.11, 0.12, "#f2c53d", SHINY, R=roll(-pi / 2), n=17)
    for x in (-0.36, 0.36):
        k.path([(x, 0.45, -0.45), (x, 1.0, -1.0), (x, 1.75, -1.45)], 0.035, "#8f939f", SHINY)
    k.rod((-0.36, 1.75, -1.45), (0.36, 1.75, -1.45), 0.05, "#26242e")
    k.soft(0, 0.72, -0.85, 0.66, 0.6, 0.7, "#4f6a4a", CLOTH, e=0.5)


def bass(k):
    """The ugliest mailbox on the street: a big green fish with teeth."""
    k.box(0, 0.8, 0, 0.16, 1.6, 0.16, "#8a5836")
    k.ball(0, 2.0, 0, (0.42, 0.5, 0.95), "#6f9a3f", SHINY, n=33)
    k.ball(0, 1.86, 0.08, (0.38, 0.4, 0.88), "#d9d68a", SHINY, n=33)
    k.turn(0, 2.0, 0.62, [0.36, 0.34, 0.28, 0.001], [0, 0.18, 0.16, 0.06], "#a5323c", CLOTH, R=tilt(pi / 2), n=29)
    for i in range(12):
        a = 2 * pi * i / 12
        k.turn(0.3 * cos(a), 2.0 + 0.3 * sin(a), 0.84, [0.045, 0.001], [0, 0.12], "#fbf6e6", SHINY, R=tilt(pi / 2), n=9)
    for s in (-1, 1):
        k.ball(0.34 * s, 2.32, 0.42, 0.17, "#fbf6e6", SHINY)
        k.ball(0.42 * s, 2.34, 0.53, 0.075, INK, SHINY)
        k.sheet([[(0.36 * s, 2.0 - 0.1 * v, 0.1 - 0.3 * v), (0.36 * s + 0.45 * s * v, 1.9 - 0.25 * v, -0.15 - 0.3 * v)] for v in np.linspace(0, 1, 5)], "#4f7a2f", SHINY)
    for i in range(7):
        k.box(0, 2.48 - 0.03 * abs(i - 3), 0.35 - 0.16 * i, 0.04, 0.3, 0.12, ("#4f7a2f", "#e0793a")[i % 2], SHINY, R=tilt(-0.5))
    for s in (-1, 1):
        k.ball(0, 2.0 + 0.3 * s, -1.15, (0.07, 0.36, 0.24), "#4f7a2f", SHINY, R=tilt(0.5 * s))
    k.box(0.44, 2.35, -0.3, 0.03, 0.5, 0.06, RED); k.box(0.44, 2.55, -0.2, 0.03, 0.16, 0.24, RED)


def pen(k):
    """A pen with a big pink feather. The nib looks down."""
    k.rod((0, -0.16, 0), (0, 0.2, 0), 0.028, "#2b3f7c", SHINY)
    k.turn(0, -0.24, 0, [0.001, 0.028], [0, 0.08], GOLD, SHINY, n=11)
    for i in range(9):
        u = i / 8
        for s in (-1, 1):
            k.ball(0.07 * s * (1 - 0.5 * u) + 0.1 * u * u, 0.22 + 0.5 * u, 0, (0.08 * (1.1 - 0.6 * u), 0.05, 0.02), ("#ff8fc0", "#ffb3d6")[i % 2], CLOTH, R=roll(-0.7 * s), n=11, rows=7)


def ticket(k, amount="$50"):
    """A little yellow citation."""
    k.box(0, 0, 0, 0.3, 0.42, 0.012, "#f7e27a")
    k.box(0, 0.14, 0.008, 0.28, 0.1, 0.006, "#c2303a")
    k.label(0, 0.0, 0.012, 0.27, 0.15, amount, "#f7e27a")
    for j in range(2):
        k.box(0, -0.11 - 0.05 * j, 0.009, 0.2, 0.014, 0.004, "#8a8594")


def resign(k, open_=1.0, text=True):
    """The paper that is not a fine. open_=0 is folded in half."""
    k.box(0, 0.26, 0, 0.8, 0.52, 0.015, "#fffdf6")
    q = k.sub(0, 0, 0, R=tilt(-pi * 0.96 * (1 - open_)))
    q.box(0, -0.26, 0, 0.8, 0.52, 0.015, "#fffdf6")
    if text and open_ > 0.5:
        k.label(0, 0.3, 0.012, 0.74, 0.26, "I RESIGN", "#fffdf6")
        for j in range(2):
            k.box(0, 0.1 - 0.07 * j, 0.01, 0.6, 0.016, 0.004, "#8a8594")
        q.path([(-0.25 + 0.05 * i, -0.25 + 0.06 * sin(2.4 * i) * (1 - 0.05 * i), 0.014) for i in range(11)], 0.013, "#2b3f9c", bend=True)
        q.box(0, -0.35, 0.01, 0.6, 0.012, 0.004, "#8a8594")
        q.label(0, -0.43, 0.012, 0.4, 0.12, "Brad", "#fffdf6")
