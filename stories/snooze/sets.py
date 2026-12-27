"""Спальня з вікном-часом, мікрохвильовка-вічність і реквізит оператора часу. Квартира та сама, що в «Забув, навіщо прийшов»."""

import importlib.util
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places
from engine import props as P
from engine.core import V, ease, roll, rot, tilt
from engine.kit import CLOTH, GLASS, GLOW, SHINY, Kit, shade

_spec = importlib.util.spec_from_file_location("undo_sets", Path(__file__).parents[1] / "undo" / "sets.py")
flat = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(flat)

WOOD, INK, IRON, CREAM = flat.WOOD, flat.INK, flat.IRON, flat.CREAM
GOLD, RED, GREEN, BLUE, TEAL, WHITE, STEEL = flat.GOLD, flat.RED, flat.GREEN, flat.BLUE, flat.TEAL, flat.WHITE, flat.STEEL
BX, BW = flat.BX, flat.BW
BED = V(-4.3, 0, -1.9)
CLOCK = V(-2.62, 1.12, -2.75)
WINDOW = V(-2.45, 2.75, -4.46)
WW, WH = 2.2, 1.9
PEDAL = V(-1.12, 1.55, -0.95)  # кнопка перемотки на тринозі
MICRO, MS = V(3.75, 1.42, -1.0), 1.3
flat.PIXELS |= {"0": "01110 10001 10011 10101 11001 10001 01110", "2": "01110 10001 00001 00110 01000 10000 11111", "3": "01110 10001 00001 00110 00001 10001 01110",
                "9": "01110 10001 10001 01111 00001 10001 01110", ":": "0 0 1 0 1 0 0", " ": "00 00 00 00 00 00 00"}


def bedroom(m):
    k = Kit(m, V(BX, 0, 0))
    flat.shell(k, BW, 9, 5.6, "#a9bcd9", "#7f95bd", skip=1)
    P.bed(m, BED, colour="#e0723a")
    P.window(m, WINDOW, w=WW, h=WH, scene="day", curtain="#8d63c9")
    P.cupboard(m, V(CLOCK[0], 0, CLOCK[2]), w=0.85, h=1.12, d=0.8, colour=WOOD)
    P.table(m, k.at(-2.6, 0, -3.6), w=2.5, d=1.2)
    P.laptop(m, k.at(-2.75, 1.6, -3.6))
    P.desk_lamp(m, k.at(-1.75, 1.6, -3.7))
    P.chair(m, k.at(-2.6, 0, -2.4), pi, colour=WOOD)
    P.rug(m, V(-2.3, 0, 1.2), w=3.6, d=2.0, colours=("#8d63c9", CREAM, GOLD))
    medallion(m, V(-2.3, 0, 1.2), 3.6, 2.0, ("#8d63c9", CREAM, GOLD))
    medallion(m, V(3.1, 0, 0.75), 3.2, 1.9, (TEAL, CREAM, GOLD))
    P.picture(m, V(-4.55, 3.75, -4.48), w=1.2, h=0.85)
    P.guitar(m, k.at(5.15, 1.15, -4.05), s=1.0)
    P.ball(m, k.at(-0.6, 0, 1.0), 0.38)
    P.backpack(m, k.at(-0.75, 0, -4.0), 0.2, s=0.8, colour=TEAL)
    P.ceiling_lamp(m, k.at(-0.4, 5.6, -0.9), drop=0.5, colour="#8d63c9")
    places._bulbs(k, (-5.4, 5.1, -4.3), (0.1, 5.1, -4.3), 0.3, 14)
    places._bulbs(k, (0.1, 5.1, -4.3), (5.4, 5.1, -4.3), 0.3, 14)
    places._socket(k, 4.75, 0.75, -4.46)
    for i, (x, z, c) in enumerate(((-3.1, 1.9, RED), (-1.0, -3.6, BLUE))):
        k.soft(x - BX, 0.05, z, 0.34, 0.09, 0.17, c, CLOTH, R=rot(0.8 * i), e=0.7)
        k.soft(x - BX + 0.12, 0.08, z + 0.1, 0.16, 0.12, 0.2, shade(c, 0.2), CLOTH, R=rot(0.8 * i), e=0.7)


def medallion(m, place, w, d, colours):
    """Ромб у центрі килима трохи вище за ворс: у рушія він лежить у тій самій площині й мерехтить."""
    k = Kit(m, place)
    a, b, c = colours
    for i, (q, colour) in enumerate(((1, b), (0.8, a), (0.55, b), (0.35, c))):
        x, z, e = q * (w / 2 - 0.55) * 0.8, q * (d / 2 - 0.55) * 0.95, 0.054 + 0.006 * i
        k.sheet([[(0, e, -z), (x, e, 0)], [(-x, e, 0), (0, e, z)]], colour, CLOTH)


def world(m):
    flat.kitchen(m)
    P.cupboard(m, V(MICRO[0], 0, MICRO[2]), w=2.5, h=MICRO[1], d=1.3, colour=RED)
    bedroom(m)
    flat.divider(m)


def sky(m, hour, rush=0.0, t=0.0):
    """Живе вікно: сонце йде дугою, хмари женуться. hour від 7 до 9; rush розтягує хмари."""
    k = Kit(m, WINDOW)
    q = min(1.0, max(0.0, (hour - 7) / 2))
    z = 0.068
    top, low = [np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)]) for c in ("#f7a56f", "#8fd0f5")]
    mixc = lambda a, b, w: "#%02x%02x%02x" % tuple(int(v) for v in a + (b - a) * w)  # noqa: E731
    k.box(0, WH * 0.6, z, WW, WH * 0.8, 0.004, mixc(top, low, ease(0, 0.7, q)), GLOW)
    k.box(0, WH * 0.42, z + 0.002, WW, WH * 0.36, 0.004, mixc(np.array([255, 214, 138]), np.array([196, 232, 250]), ease(0, 0.8, q)), GLOW)
    a = pi * (0.9 - 0.62 * q)
    x, y = 0.86 * cos(a), 0.42 + 1.2 * sin(a)
    for i in range(10):
        b = i * pi / 5 + 0.7 * t
        k.box(x + 0.27 * cos(b), y + 0.27 * sin(b), z + 0.006, 0.1, 0.03, 0.004, "#fff0a8", GLOW, R=roll(b))
    k.ball(x, y, z + 0.006, (0.19, 0.19, 0.006), "#fff6c4", GLOW, n=21, rows=7)
    for i in range(4):  # хмари
        u = (0.29 * i + 0.012 * t + 2.6 * (hour - 7)) % 1
        cx = (u - 0.5) * (WW - 0.55)
        for dx, dy, r in ((-0.13, 0, 0.1), (0, 0.04, 0.14), (0.13, 0, 0.1)):
            k.ball(cx + dx * (1 + 0.6 * rush), WH * (0.62 + 0.09 * (i % 3)) + dy, z + 0.01, (r * (1 + 0.6 * rush), 0.55 * r, 0.005), "#ffffff", GLOW, n=13, rows=7)
    for x0, r, h, c in ((0.5, 0.62, 0.36, "#8fc46a"), (-0.52, 0.66, 0.3, "#6fae45")):
        k.ball(x0, WH * 0.12, z + 0.014, (r, h, 0.004), shade(c, -0.15 * (1 - q)), GLOW, n=25, rows=9)
    k.box(0, WH * 0.07, z + 0.016, WW, WH * 0.14, 0.004, shade("#5f9f3e", -0.15 * (1 - q)), GLOW)
    for i in range(4):
        x = -0.85 + 0.2 * i
        k.box(x, WH * 0.2, z + 0.018, 0.03, 0.16, 0.004, "#6b452e", GLOW)
        k.ball(x, WH * 0.3, z + 0.02, (0.1, 0.14, 0.004), ("#4c8f45", "#5fa544")[i % 2], GLOW, n=11, rows=7)
    for x, c in ((0.35, "#f0dcb8"), (0.72, "#e2a88a")):
        k.box(x, WH * 0.2, z + 0.018, 0.24, 0.24, 0.004, c, GLOW)
        k.box(x, WH * 0.27, z + 0.017, 0.2, 0.2, 0.004, "#b5543c", GLOW, R=roll(pi / 4))
        k.box(x, WH * 0.2, z + 0.021, 0.07, 0.08, 0.004, "#ffd257", GLOW)


# ---------- час ----------
def minute(m, place, R=None, s=1.0, spin=0.0):
    """Золота хвилина: монета-годинничок зі стрілками."""
    k = Kit(m, place, 0, s, (np.eye(3) if R is None else R) @ rot(spin))
    k.can(0, 0, -0.03, 0.15, 0.06, GOLD, SHINY, R=tilt(pi / 2), n=19)
    k.can(0, 0, -0.035, 0.118, 0.07, "#fff6d8", GLOW, R=tilt(pi / 2), n=19)
    for i in range(4):
        a = i * pi / 2
        k.box(0.092 * cos(a), 0.092 * sin(a), 0.037, 0.022, 0.012, 0.004, INK, R=roll(a))
    k.box(0, 0.035, 0.038, 0.014, 0.08, 0.005, INK)
    k.box(0.026, 0, 0.038, 0.056, 0.014, 0.005, RED)
    k.ball(0, 0, 0.04, 0.012, INK, n=7, rows=5)
    a = np.linspace(0, 2 * pi, 21)
    k.path(np.stack((0.135 * np.cos(a), 0.135 * np.sin(a), 0 * a + 0.034), 1), 0.012, shade(GOLD, 0.35), SHINY, n=5)
    k.can(0, 0.15, 0, 0.03, 0.05, shade(GOLD, -0.2), SHINY, n=9)


def time_jar(m, place, R=None, s=1.0, fill=0.0, lid=1.0, t=0.0, tint=0.0):
    """Банка з хвилинами: скло у ребрах, наліпка з годинником. fill 0..1, lid 0 знята, 1 закрита, більше 1 підскакує."""
    k = Kit(m, place, 0, s, R)
    k.turn(0, 0, 0, [0.001, 0.36, 0.41, 0.41], [0, 0, 0.03, 0.07], "#bfe3ee", SHINY, n=33)
    a = np.linspace(0, 2 * pi, 33)
    for y, r in ((0.09, 0.41), (0.78, 0.41), (0.86, 0.34), (0.95, 0.34)):
        k.path(np.stack((r * np.cos(a), 0 * a + y, r * np.sin(a)), 1), 0.018, "#e6f8ff", SHINY, n=7)
    for i in range(12):
        b = i * pi / 6 + 0.26
        k.path([(0.41 * cos(b), 0.07, 0.41 * sin(b)), (0.41 * cos(b), 0.78, 0.41 * sin(b)), (0.34 * cos(b), 0.87, 0.34 * sin(b)), (0.34 * cos(b), 0.95, 0.34 * sin(b))], 0.012, "#ffffff", GLASS, n=5)
    n = int(round(34 * fill))
    for i in range(n):
        lay, j = divmod(i, 7)
        b = 2 * pi * j / 6 + 0.5 * lay
        r = 0.23 if j < 6 else 0.0
        hop = 0.03 * abs(sin(9 * t + i))
        minute(m, k.at(r * cos(b), 0.13 + 0.145 * lay + hop, r * sin(b)), k.R @ rot(pi / 2 - b) @ tilt(-0.5 + 0.3 * sin(i)), 0.95 * s)
    if fill > 0.08:
        k.can(0, 0.06, 0, 0.13, 0.62 * fill, "#ffd24a", GLOW, n=17)
    k.sheet([[(0.425 * sin(q), y, 0.425 * cos(q)) for q in np.linspace(-0.62, 0.62, 15)] for y in (0.6, 0.24)][::-1], CREAM, CLOTH)
    for y in (0.25, 0.59):
        k.sheet([[(0.428 * sin(q), y + e, 0.428 * cos(q)) for q in np.linspace(-0.6, 0.6, 15)] for e in (0.012, -0.012)][::-1], RED, CLOTH)
    k.label(0, 0.42, 0.435, 0.46, 0.2, "ЧАС", CREAM)
    if lid > 0.02:
        up = 0.955 + max(0.0, lid - 1)
        g = k.sub(0, up, 0, R=roll(0.5 * max(0.0, lid - 1)))
        g.turn(0, 0, 0, [0.37, 0.39, 0.39, 0.34, 0.001], [0, 0.01, 0.1, 0.14, 0.14], RED, SHINY, n=33)
        for i in range(24):
            b = i * pi / 12
            g.box(0.392 * cos(b), 0.055, 0.392 * sin(b), 0.012, 0.085, 0.03, shade(RED, -0.2), SHINY, R=rot(-b))
        g.ball(0, 0.16, 0, 0.055, GOLD, SHINY, n=13, rows=9)


def arrows(k, x, y, z, s, colour=WHITE, n=2):
    """Значок перемотки: трикутники вправо."""
    for i in range(n):
        x0 = x + s * (0.62 * i - 0.31 * n)
        for j in range(9):
            h = s * 0.78 * (1 - (j + 0.5) / 9)
            k.box(x0 + s * 0.62 * (j + 0.5) / 9 + 0.02, y - 0.02, z - 0.012, s * 0.62 / 9 * 1.05, h + 0.05, 0.02, INK)
            k.box(x0 + s * 0.62 * (j + 0.5) / 9, y, z, s * 0.62 / 9 * 1.05, h, 0.03, colour, GLOW)


def pedal(m, press=0.0, glow=0.0, t=0.0):
    """Величезна кнопка перемотки на тринозі, як камера на знімальному майданчику."""
    R = rot(-0.12) @ tilt(-0.2)
    flat.big_button(m, PEDAL, R, 0.86, " ", GOLD, press, glow)
    k = Kit(m, PEDAL, 0, 0.86, R)
    arrows(k, 0.0, 0.02, 0.275 - 0.13 * press, 0.66, "#ffffff")
    f = Kit(m, V(PEDAL[0], 0, PEDAL[2] - 0.2))
    f.rod((0, 0.55, 0), (0, PEDAL[1] - 0.4, 0), 0.06, IRON, SHINY)
    f.ball(0, 0.62, 0, 0.11, STEEL, SHINY)
    for i in range(3):
        a = i * 2 * pi / 3 + pi / 2
        f.rod((0, 0.66, 0), (0.42 * cos(a), 0.03, 0.42 * sin(a)), 0.035, IRON, SHINY)
        f.ball(0.42 * cos(a), 0.04, 0.42 * sin(a), 0.05, RED, CLOTH, n=11, rows=8)


def clock(m, hour, ring=0.0, t=0.0):
    shake = ring > 0.3
    P.alarm_clock(m, CLOCK, 0.12, s=1.55, hour=hour, t=t, ring=shake)
    if ring > 0.05:
        k = Kit(m, CLOCK + V(0, 0.75, 0.1))
        for s in (-1, 1):
            for i in range(3):
                r = 0.62 + 0.17 * i + 0.05 * sin(40 * t + i)
                k.path([(s * r * cos(a), r * sin(a), 0) for a in np.linspace(0.35, 1.0, 7)], 0.024 * ring, "#ffe45c", GLOW, n=6)


def quilt(m, up, kick=0.0, t=0.0):
    """Ковдра поверх ніг: up = 1, коли під нею хтось лежить; kick підкидає її."""
    x, z = np.meshgrid(np.linspace(-1, 1, 45), np.linspace(-0.55, 2.42, 45))
    X = x * 1.27
    edge = np.clip((np.abs(x) - 0.86) / 0.14, 0, 1) ** 2
    along = np.clip((z + 0.6) / 0.35, 0, 1) * (1 - 0.35 * np.clip((z - 0.1) / 1.6, 0, 1)) * np.clip((2.35 - z) / 0.3, 0, 1)
    breath = 1 + 0.05 * sin(1.7 * t)
    y = 1.19 + up * 0.55 * breath * np.exp(-((X + 0.0) / 0.56) ** 2) * along + 0.03 * np.sin(5 * X + 1) * np.cos(4 * z) - 0.5 * edge
    y = y + kick * (0.75 * np.sin(np.clip((z + 0.6) / 3, 0, 1) * pi) + 0.12 * np.sin(6 * z + 20 * t))
    k = Kit(m, BED)
    k.sheet(np.stack((X, y, z), 2)[::-1], "#e0723a", CLOTH)
    k.sheet(np.stack((X[:7], y[:7] + 0.03, z[:7]), 2)[::-1], "#ffd9a8", CLOTH)
    for i in range(1, 5):  # шви
        for line in (np.stack((X[:, 9 * i], y[:, 9 * i] + 0.012, z[:, 9 * i]), 1), np.stack((X[9 * i], y[9 * i] + 0.012, z[9 * i]), 1)):
            k.path(line, 0.012, "#b8521f", CLOTH, n=5)
    for i in range(4):
        for j in range(4):
            a, b = 9 * j + 13, 9 * i + 4
            if a < 45:
                k.ball(X[a, b], y[a, b] + 0.02, z[a, b], (0.07, 0.022, 0.07), "#ffb27a" if (i + j) % 2 else "#fff0c8", CLOTH, n=11, rows=6)


def pillows(m):
    """Гірка подушок, на якій він напівлежить."""
    k = Kit(m, BED)
    k.soft(0, 1.4, -1.95, 1.5, 0.5, 0.95, WHITE, CLOTH, e=0.62, n=33, rows=15, R=tilt(-0.35))
    k.soft(0.05, 1.8, -2.15, 1.4, 0.46, 0.95, "#cfe0f6", CLOTH, e=0.62, n=33, rows=15, R=tilt(-0.8))
    a = np.linspace(0, 2 * pi, 41)
    for y, z, w, d, ang, c in ((1.4, -1.95, 0.74, 0.46, -0.35, BLUE), (1.8, -2.15, 0.69, 0.46, -0.8, WHITE)):  # канти й ґудзики
        g = k.sub(0, y, z, R=tilt(ang))
        e = lambda v: np.sign(v) * np.abs(v) ** 0.55  # noqa: E731
        g.path(np.stack((w * e(np.cos(a)), 0 * a, d * e(np.sin(a))), 1), 0.022, c, CLOTH, n=6)
        for x in (-0.4, 0, 0.4):
            g.ball(x, 0.02, d + 0.01, 0.04, c, SHINY, n=9, rows=7)


# ---------- кухня ----------
def microwave(m, text="0:30", lit=1.0, door=0.0, turn=0.0, ice=0.0, bird=0.0, t=0.0, shake=0.0, blink=True):
    """Мікрохвильовка з живим табло: усередині на тарілці каша (і хтось на ній). door 0..1 відчиняє дверцята."""
    k = Kit(m, MICRO + V(0.02 * sin(43 * t) * shake, 0.03 * abs(sin(37 * t)) * shake, 0), 0, MS, roll(0.03 * sin(31 * t) * shake))
    glow = shade("#ffb950", 0.25 * lit) if lit > 0.3 else "#5a4a52"
    k.box(0, 0.05, 0, 1.6, 0.1, 0.9, STEEL, SHINY)
    k.box(0, 0.84, 0, 1.6, 0.1, 0.9, STEEL, SHINY)
    k.box(-0.76, 0.45, 0, 0.08, 0.74, 0.9, STEEL, SHINY)
    k.box(0.53, 0.45, 0, 0.54, 0.74, 0.9, STEEL, SHINY)
    k.box(-0.24, 0.45, -0.38, 0.98, 0.72, 0.06, glow, GLOW)
    k.box(-0.24, 0.11, 0.0, 0.98, 0.03, 0.8, shade(glow, -0.15), GLOW)
    k.box(-0.24, 0.785, 0.0, 0.98, 0.02, 0.8, shade(glow, -0.25), GLOW)
    k.box(-0.71, 0.45, 0.0, 0.02, 0.7, 0.8, shade(glow, -0.2), GLOW)
    k.box(0.25, 0.45, 0.0, 0.02, 0.7, 0.8, shade(glow, -0.2), GLOW)
    for x in (-0.62, 0.62):
        for z in (-0.32, 0.32):
            k.can(x, -0.03, z, 0.06, 0.05, INK, n=11)
    q = k.sub(-0.24, 0.125, 0.04, turn, s=0.86)
    q.can(0, 0, 0, 0.4, 0.025, "#dff2fa", SHINY, n=33)
    q.turn(0, 0.025, 0, [0.001, 0.13, 0.15, 0.27, 0.3, 0.27, 0.001], [0, 0, 0.03, 0.17, 0.24, 0.215, 0.2], BLUE, SHINY, n=33)
    for i in range(12):
        a = i * pi / 6
        q.ball(0.245 * cos(a), 0.14, 0.245 * sin(a), 0.022, WHITE, SHINY, n=9, rows=6)
    q.ball(0, 0.215, 0, (0.265, 0.06, 0.265), "#f6e3b4", CLOTH, n=25, rows=9)
    for i in range(9):
        a = 2.4 * i
        q.ball(0.06 * i ** 0.5 * cos(a), 0.265, 0.06 * i ** 0.5 * sin(a), (0.03, 0.018, 0.03), shade("#f6e3b4", -0.15), CLOTH, n=7, rows=5)
    q.path([(0.1, 0.24, 0.05), (0.3, 0.42, 0.08), (0.36, 0.5, 0.09)], [0.02, 0.016, 0.022], STEEL, SHINY)
    if ice > 0.02:
        for i in range(12):
            a = i * pi / 6 + 0.2
            q.turn(0.27 * cos(a), 0.24, 0.27 * sin(a), [0.028, 0.02, 0.001], [0, -0.07 * ice, -(0.12 + 0.05 * (i % 3)) * ice], "#cdeeff", SHINY, n=7)
        q.ball(0, 0.25, 0, (0.24 * ice, 0.05, 0.24 * ice), "#f2fbff", CLOTH, n=21, rows=8)
    if bird > 0.02:
        P.penguin(m, k.at(-0.24, 0.33, 0.04), -1.35 + 0.3 * sin(3 * t), s=0.26 * bird * MS, t=t)
    # Дверцята: рама, скло з решіткою, ручка; завіса ліворуч.
    d = k.sub(-0.78, 0.45, 0.46, -2.0 * door)
    for x, y, w, h in ((0.53, 0.33, 1.06, 0.1), (0.53, -0.33, 1.06, 0.1), (0.05, 0, 0.1, 0.62), (1.01, 0, 0.1, 0.62)):
        d.box(x, y, 0, w, h, 0.07, INK, SHINY)
    for i in range(5):
        d.box(0.53, -0.2 + 0.1 * i, 0.0, 0.9, 0.006, 0.01, "#6b5a50")
    d.path([(0.97, -0.24, 0.03), (0.97, -0.22, 0.11), (0.97, 0.22, 0.11), (0.97, 0.24, 0.03)], 0.03, STEEL, SHINY)
    k.box(0.54, 0.45, 0.46, 0.48, 0.74, 0.05, shade(INK, 0.15))
    k.box(0.54, 0.66, 0.49, 0.44, 0.24, 0.02, "#0f2a24", SHINY)
    if blink:
        flat.pixels(k, 0.54, 0.66, 0.5, text, 0.022, "#7dff9a")
    for i in range(9):
        k.box(0.42 + 0.12 * (i % 3), 0.46 - 0.09 * (i // 3), 0.495, 0.085, 0.06, 0.02, CREAM, SHINY)
    k.box(0.47, 0.17, 0.495, 0.19, 0.09, 0.02, GREEN, SHINY)
    k.box(0.66, 0.17, 0.495, 0.12, 0.09, 0.02, RED, SHINY)
    for i in range(6):
        k.box(0.805, 0.3 + 0.06 * i, 0, 0.01, 0.025, 0.4, INK)


def snail(m, u, t=0.0):
    """Равлик, що перетинає мікрохвильовку швидше, ніж іде таймер. u від 0 до 1 вздовж даху."""
    if u is None:
        return
    k = Kit(m, MICRO + V((-0.75 + 1.5 * u) * MS, 0.93 * MS, 0.38))
    w = 1 + 0.08 * sin(9 * t)
    k.path([(-0.24 * w, 0.03, 0), (0, 0.045, 0), (0.2 * w, 0.06, 0), (0.29 * w, 0.17, 0), (0.33 * w, 0.24, 0)], [0.02, 0.055, 0.06, 0.055, 0.06], "#f0c48a", SHINY, bend=True)
    for i, (r, c) in enumerate(((0.17, "#c9542f"), (0.12, "#f2b34a"), (0.065, "#c9542f"))):
        k.ball(-0.03, 0.2, 0.012 * i + 0.03 * i, (r, r, 0.1), c, SHINY, n=17, rows=11)
    for z in (-0.035, 0.035):
        k.rod((0.33 * w, 0.27, z), (0.4 * w, 0.4, 1.6 * z), 0.012, "#f0c48a", SHINY)
        k.ball(0.4 * w, 0.41, 1.6 * z, 0.032, WHITE, SHINY, n=9, rows=7)
        k.ball(0.424 * w, 0.413, 1.6 * z + 0.012, 0.016, INK, SHINY, n=7, rows=5)


def web(m, grow, t=0.0):
    """Павутина між мікрохвильовкою і хлопцем: час стоїть."""
    if grow > 0.02:
        P.cobweb(m, MICRO + V(0.78 * MS, 0.8 * MS, 0.62), s=0.62 * grow, r=1.2)


def knitting(m, a, b, length, t, floor=0.0):
    """Спиці в руках a, b і шарф, що сповзає на підлогу й росте. length у метрах."""
    k = Kit(m, V(0, 0, 0))
    a, b = np.asarray(a, float), np.asarray(b, float)
    c = (a + b) / 2 + V(0, 0.05, 0.12)
    w = 0.05 * sin(14 * t)
    k.rod(a + V(-0.1, -0.1, 0.02), c + V(0.22, 0.3 + w, 0.05), 0.022, WOOD, SHINY)
    k.rod(b + V(0.1, -0.1, 0.02), c + V(-0.22, 0.3 - w, 0.05), 0.022, WOOD, SHINY)
    for p in (c + V(0.22, 0.3 + w, 0.05), c + V(-0.22, 0.3 - w, 0.05)):
        k.ball(*p, 0.04, RED, SHINY, n=11, rows=8)
    # Шлях шарфа: вниз від спиць, через коліна, по підлозі вліво до глядача хвилями.
    drop = c[1] - 0.06
    n = max(6, int(9 * length))
    s = np.linspace(0, length, n * 3)
    pts, side = [], []
    for u in s:
        if u < drop:
            pts.append(c + V(0, -0.02 - u, 0.12 + 0.32 * min(1, u / 0.6)))
            side.append(V(1, 0, 0))
        else:
            v = u - drop
            p = V(c[0] - 0.55 * v, 0.05 + 0.05 * abs(sin(3.1 * v)), c[2] + 0.44 + 0.38 * sin(1.35 * v) + 0.12 * v)
            q = V(0.35, 0, 0.94)
            r = min(1, v / 0.5)
            pts.append(p)
            side.append(V(1, 0, 0) * (1 - r) + q * r)
    pts, side = np.array(pts), np.array(side)
    W = 0.23
    for i in range(0, len(s) - 3, 3):
        rows = [pts[i : i + 4] + side[i : i + 4] * W * e + V(0, 0.012 * cos(pi * e), 0) for e in np.linspace(-1, 1, 7)]
        col = (RED, CREAM, GOLD)[(i // 3) % 3]
        k.sheet(rows, col, CLOTH)
        k.sheet(rows[::-1], shade(col, -0.1), CLOTH)
        for e in (-0.66, 0, 0.66):
            k.ball(*(pts[i + 1] + side[i + 1] * W * e + V(0, 0.02, 0.012)), 0.018, shade(col, -0.2), CLOTH, n=6, rows=5)
    for e in np.linspace(-1, 1, 7):
        p = pts[-1] + side[-1] * W * e
        k.rod(p, p + V(-0.14, -0.02, 0.05), 0.014, RED, CLOTH, n=5)


def yarn(m, place, t=0.0, colour=RED):
    k = Kit(m, place, 0, 1.0, roll(-0.8 * t))
    k.ball(0, 0, 0, 0.27, colour, CLOTH, n=23, rows=15)
    a = np.linspace(0, 2 * pi, 25)
    for i in range(9):
        r = 0.272 * cos(0.22 * (i - 4))
        g = k.sub(0, 0, 0, R=rot(0.7 * i) @ roll(0.5 * i))
        g.path(np.stack((r * np.cos(a), 0 * a + 0.27 * sin(0.22 * (i - 4)), r * np.sin(a)), 1), 0.018, shade(colour, 0.12 if i % 2 else -0.12), CLOTH, n=5)
    Kit(m, place).path([(-0.2, -0.24, 0.1), (-0.5, -0.25, 0.25), (-0.75, -0.25, 0.1), (-1.1, -0.25, 0.3)], 0.02, colour, CLOTH, n=6, bend=True)


def beard(m, head, H, size, grow, t=0.0, colour="#7a4522"):
    """Борода від вух до пояса: пасма, що виростають із grow, і вуса."""
    if grow < 0.02:
        return
    k = Kit(m, head, 0, size, H)
    long = 0.25 + 1.45 * grow
    for lay, (dz, f, tone) in enumerate(((0.0, 1.0, -0.12), (0.07, 0.86, 0.0), (0.13, 0.62, 0.1))):
        n = 11 - 2 * lay
        for i in range(n):
            e = -1 + 2 * i / (n - 1)
            top = V(0.62 * e * f, -0.36 - 0.2 * (1 - e * e), 0.42 + 0.3 * (1 - e * e) + dz)
            ln = long * f * (1 - 0.55 * abs(e) ** 1.6)
            sway = 0.05 * sin(2.2 * t + i)
            pts = [top, top + V(-0.06 * e, -0.35 * ln, 0.1), top + V(-0.2 * e + sway * 0.5, -0.7 * ln, 0.08), top + V(-0.36 * e * f + sway + 0.05 * (-1) ** i, -ln, 0.02)]
            w = min(1.0, 3 * grow)
            k.path(pts, [0.09 * w, 0.115 * w, 0.085 * w, 0.004], shade(colour, tone + 0.05 * (i % 2)), CLOTH, n=9, bend=True)
    for s in (-1, 1):
        k.path([(0.03 * s, -0.2, 0.86), (0.2 * s, -0.24, 0.86), (0.38 * s, -0.36, 0.74), (0.5 * s, -0.3, 0.7)], [0.05 * min(1, 3 * grow), 0.075 * min(1, 3 * grow), 0.05 * min(1, 3 * grow), 0.006], shade(colour, 0.08), CLOTH, n=9, bend=True)


# ---------- думка: спокійний ранок ----------
def morning_plan(k, t, on):
    """Три справи з галочками: подушка, каша, прогулянка. on = три числа 0..1."""
    k.box(0, 0.0, 0.142, 2.42, 1.5, 0.01, "#fff3d6", GLOW)
    for i, x in enumerate((-0.78, 0.0, 0.78)):
        g = k.sub(x, -0.12, 0.26, s=max(1e-3, on[i]))
        g.soft(0, 0.02, -0.08, 0.7, 0.8, 0.04, ("#bcd6f7", "#ffd9a8", "#bfe6c0")[i], CLOTH, e=0.25, n=25)
        if i == 0:
            g.soft(0, -0.08, 0.05, 0.5, 0.28, 0.2, WHITE, CLOTH, e=0.62, n=25, rows=11, R=roll(0.08 * sin(3 * t)))
            g.path([(-0.16, 0.14, 0.05), (-0.02, 0.14, 0.05), (-0.16, 0.02, 0.05), (-0.02, 0.02, 0.05)], 0.02, BLUE, n=6)
            g.path([(0.06, 0.32, 0.05), (0.2, 0.32, 0.05), (0.06, 0.18, 0.05), (0.2, 0.18, 0.05)], 0.024, BLUE, n=6)
        elif i == 1:
            g.turn(0, -0.24, 0.1, [0.001, 0.1, 0.12, 0.22, 0.25, 0.22, 0.001], [0, 0, 0.03, 0.14, 0.2, 0.18, 0.17], BLUE, SHINY, n=27)
            g.ball(0, -0.06, 0.1, (0.22, 0.06, 0.2), "#f6e3b4", CLOTH, n=21, rows=8)
            for j in range(3):
                g.path([(-0.12 + 0.12 * j + 0.03 * sin(5 * t + 6 * v + j), 0.06 + 0.26 * v, 0.1) for v in np.linspace(0, 1, 7)], 0.016, WHITE, GLOW, n=6)
        else:
            P.sneaker(g.m, g.at(-0.05, -0.2, 0.08), s=0.8 * g.s, R=g.R @ rot(-pi / 2)) if hasattr(P, "sneaker") else shoe(g)
            for j in range(3):
                g.rod((-0.3, -0.05 + 0.1 * j, 0.06), (-0.2 + 0.02 * j, -0.05 + 0.1 * j, 0.06), 0.012, INK, n=5)
        q = ease(0.6, 1.0, on[i])
        if q > 0.02:
            g.path([(-0.02, 0.5, 0.12), (0.07, 0.41, 0.12), (0.07 + 0.2 * q, 0.41 + 0.24 * q, 0.12)], 0.045, GREEN, GLOW, n=8)


def shoe(g):
    """Кросівка збоку, без поспіху."""
    g.soft(0.03, -0.2, 0.06, 0.52, 0.09, 0.2, WHITE, SHINY, e=0.4, n=25)
    g.ball(0.13, -0.11, 0.06, (0.17, 0.1, 0.1), RED, CLOTH, n=21, rows=11)
    g.soft(-0.1, -0.03, 0.06, 0.26, 0.28, 0.19, RED, CLOTH, e=0.5, n=25)
    g.soft(-0.1, 0.1, 0.06, 0.22, 0.05, 0.16, CREAM, CLOTH, e=0.6)
    for j in range(3):
        g.rod((0.0 + 0.055 * j, 0.0 - 0.04 * j, 0.14), (0.07 + 0.055 * j, 0.01 - 0.04 * j, 0.12), 0.013, WHITE, n=5)
