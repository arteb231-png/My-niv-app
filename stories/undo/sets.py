"""Квартира (спальня й кухня з дверима між ними) і реквізит мультфільму «Забув, навіщо прийшов»."""

from math import cos, pi, sin

import numpy as np

from engine import places
from engine import props as P
from engine.core import V, ease, roll, rot, tilt
from engine.kit import CEILING, CLOTH, GLASS, GLOW, PAPER, SHINY, Kit, shade

WOOD, DARK, INK, IRON, CREAM = "#b9804a", "#7a4a2c", "#211712", "#4a4d5c", "#fff3d6"
GOLD, RED, GREEN, BLUE, TEAL, WHITE, STEEL = "#e8b93a", "#d23a2e", "#3fae5a", "#2f62c4", "#2f8f8a", "#ffffff", "#c9ccd6"

KX, BX, BW = 7.0, -5.6, 11.2  # осі кухні та спальні, ширина спальні; спільна стіна на x = 0
DOOR = 0.75  # z середини проходу
TABLE = V(KX + 0.2, 1.62, -0.4)


# ---------- кімнати ----------
def shell(k, w, d, h, wall, panel=None, floor="boards", trim=CREAM, beams=None, skip=0):
    """places.room без однієї бічної стіни (skip = -1 ліва, 1 права): там стоїть спільна стіна з дверима."""
    places.ground(k.m, floor, w, d + 12, k.at(0, 0, 6))
    z = -d / 2
    parts = [(0, z - 0.1, w + 0.02, 0.2, 0), (-w / 2 - 0.1, 3, 0.2, d + 6, 1), (w / 2 + 0.1, 3, 0.2, d + 6, 2)]
    for x, q, a, b, i in parts:
        if i and skip == (-1, 1)[i - 1]:
            continue
        k.box(x, h / 2, q, a, h, b, wall if i == 0 else shade(wall, -0.06), PAPER)
        side = V(0, 0, 1) if i == 0 else V(1 if i == 1 else -1, 0, 0)

        def strip(y, t, out, c):
            s = side * (0.1 + out / 2)
            k.box(x + s[0], y, q + s[2], a if i == 0 else out, t, out if i == 0 else b, c, CEILING)

        for y, t, out, c in ((0.17, 0.34, 0.07, trim), (0.37, 0.07, 0.1, trim), (0.03, 0.06, 0.12, trim), (h - 0.07, 0.14, 0.26, trim), (h - 0.2, 0.12, 0.17, trim), (h - 0.32, 0.12, 0.09, trim)):
            strip(y, t, out, c)
        if panel:
            strip(1.05, 1.4, 0.03, panel)
            strip(1.76, 0.12, 0.13, trim)
            strip(1.67, 0.07, 0.08, trim)
            length = (w if i == 0 else d + 5) - 0.3
            n = round(length / 1.35)
            for j in range(n):
                u = (j - (n - 1) / 2) * length / n
                g = k.sub(x, 1.03, q, (0, pi / 2, -pi / 2)[i])
                g.box(u, 0, 0.14, length / n - 0.26, 0.98, 0.05, shade(panel, 0.1))
                g.box(u, 0, 0.165, length / n - 0.46, 0.78, 0.04, shade(panel, -0.04))
        k.solid(x, q, a, b, h, name="wall")
    k.box(0, h + 0.1, 4, w + 0.02, 0.2, d + 8, shade(CREAM, 0.4), CEILING)
    if beams:
        for i in range(round(d / 2.4) + 2):
            k.box(0, h - 0.16, z + 1.3 + 2.4 * i, w, 0.32, 0.36, beams)
        k.box(0, h - 0.2, z + 0.2, w, 0.4, 0.3, beams)


def divider(m, h=5.6):
    """Стіна між спальнею й кухнею в розрізі, з проходом і наличниками; спереду відкрита, як у ляльковому будиночку."""
    k = Kit(m)
    z0, z1, a, b, top = -4.5, 2.25, DOOR - 0.95, DOOR + 0.95, 3.62
    for u, v, y0, y1 in ((z0, a, 0, h), (b, z1, 0, h), (a, b, top, h)):
        c, y = (u + v) / 2, (y0 + y1) / 2
        k.box(-0.06, y, c, 0.12, y1 - y0, v - u, "#a9bcd9", PAPER)
        k.box(0.06, y, c, 0.12, y1 - y0, v - u, "#f0dfb8", PAPER)
        if y0 == 0:
            for s, col in ((-1, "#7f95bd"), (1, CREAM)):
                k.box(0.15 * s, 0.17, c, 0.07, 0.34, v - u, CREAM, CEILING)
                k.box(0.17 * s, 0.37, c, 0.1, 0.07, v - u, CREAM, CEILING)
                if s < 0:
                    k.box(-0.135, 1.05, c, 0.03, 1.4, v - u, col, CEILING)
                    k.box(-0.17, 1.76, c, 0.1, 0.12, v - u, CREAM, CEILING)
            k.solid(0, c, 0.24, v - u, h, name="wall")
        for s in (-1, 1):
            for yy, t, o in ((h - 0.07, 0.14, 0.24), (h - 0.2, 0.12, 0.16)):
                k.box(s * (0.12 + o / 2), yy, c, o, t, v - u, CREAM, CEILING)
    # Торець стіни: цегла в розрізі під дерев'яною лиштвою.
    k.box(0, h / 2, z1 + 0.03, 0.3, h, 0.06, WOOD)
    for i in range(9):
        k.ball(0, 0.4 + 0.6 * i, z1 + 0.065, (0.03, 0.03, 0.012), GOLD, SHINY, n=11, rows=7)
    # Наличники обабіч проходу, поріг, розетки.
    for s in (-1, 1):
        for z in (a, b):
            k.box(0.15 * s, 1.8, z, 0.08, 3.66, 0.24, CREAM)
            k.box(0.2 * s, 1.8, z, 0.05, 3.66, 0.1, shade(CREAM, -0.07))
            k.soft(0.17 * s, 3.68, z, 0.14, 0.32, 0.32, CREAM, e=0.3)
            k.ball(0.25 * s, 3.68, z, (0.03, 0.09, 0.09), GOLD, SHINY, n=13, rows=9)
            k.box(0.17 * s, 0.18, z, 0.14, 0.36, 0.3, CREAM)
        k.box(0.15 * s, 3.68, DOOR, 0.08, 0.22, 1.9, CREAM)
        k.box(0.17 * s, 3.81, DOOR, 0.14, 0.08, 2.3, shade(CREAM, -0.07))
    for z in (a + 0.02, b - 0.02):
        k.box(0, 1.8, z, 0.3, 3.6, 0.05, shade(CREAM, -0.04))
    k.box(0, 3.6, DOOR, 0.3, 0.05, 1.9, shade(CREAM, -0.04))
    k.box(0, 0.02, DOOR, 0.36, 0.05, 1.9, WOOD)


def kitchen(m):
    keep = places.room, P.door, P.chair, P.cup
    places.room = lambda k, w, d, h, wall, **q: shell(k, w, d, h, wall, floor=q["floor"], beams=q["beams"], skip=-1)
    P.door = lambda *a, **q: None
    chair = keep[2]
    P.chair = lambda mm, at, yaw=0, **q: chair(mm, at, yaw, **q) if at[0] > KX + 1 else None  # ліворуч від столу стоятиме хлопець
    P.cup = lambda mm, at, *a, **q: keep[3](mm, at, *a, **q) if at[0] > KX else None  # тут лежатимуть ножиці
    try:
        places.kitchen(m, V(KX, 0, 0))
    finally:
        places.room, P.door, P.chair, P.cup = keep
    k = Kit(m, V(KX, 0, 0))
    charger(m, V(KX - 4.2, 2.0, -3.75), 0.4, s=1.3)
    places._socket(k, -4.75, 2.5, -4.4)
    P.rug(m, V(3.1, 0, 0.75), w=3.2, d=1.9, colours=(TEAL, CREAM, GOLD))
    P.plant(m, V(12.9, 0, 1.6), h=1.9)


def bedroom(m):
    k = Kit(m, V(BX, 0, 0))
    shell(k, BW, 9, 5.6, "#a9bcd9", "#7f95bd", skip=1)
    P.bed(m, k.at(1.3, 0, -1.9), colour="#e0723a")
    P.window(m, k.at(3.95, 2.2, -4.46), w=1.8, scene="day", curtain="#8d63c9")
    P.cupboard(m, k.at(3.3, 0, -3.95), w=1.1, h=1.2, d=0.9, colour=WOOD)
    P.alarm_clock(m, k.at(3.3, 1.2, -3.85))
    P.table(m, k.at(-1.75, 0, -3.6), w=2.5, d=1.2)
    P.laptop(m, k.at(-1.9, 1.6, -3.6))
    P.desk_lamp(m, k.at(-0.85, 1.6, -3.7))
    P.chair(m, k.at(-1.75, 0, -2.4), pi, colour=WOOD)
    P.wardrobe(m, k.at(-4.3, 0, -3.9))
    P.rug(m, k.at(3.35, 0, 1.0), w=3.6, d=2.3, colours=("#8d63c9", CREAM, GOLD))
    P.picture(m, k.at(1.3, 3.6, -4.48), w=1.5, h=1.0)
    P.guitar(m, k.at(4.95, 1.15, -4.05), s=1.0)
    P.ball(m, k.at(-0.6, 0, 1.0), 0.38)
    P.skateboard(m, k.at(-3.4, 0, 0.9), 0.5)
    P.backpack(m, k.at(-3.0, 0, -4.0), 0.2, s=0.8, colour=TEAL)
    P.ceiling_lamp(m, k.at(0.1, 5.6, -0.9), drop=0.5, colour="#8d63c9")
    places._wall_shelf(k.sub(-1.75, 3.35, -4.46), 2.0, 5, ("globe", "books"))
    places._bulbs(k, (-5.4, 5.1, -4.3), (0.1, 5.1, -4.3), 0.3, 14)
    places._bulbs(k, (0.1, 5.1, -4.3), (5.4, 5.1, -4.3), 0.3, 14)
    for i in range(3):
        places._paper(k, -0.35 + 0.55 * (i % 2), 3.9 - 0.75 * (i // 2) - 0.1 * i, -4.46, colour=(CREAM, "#fbe6e0", "#dff0f8")[i], kind=(1, 3, 0)[i], a=0.08 * (i - 1))
    places._socket(k, 4.6, 0.75, -4.46)
    for i, (x, z, c) in enumerate(((2.9, -0.2, RED), (3.1, 0.05, GOLD), (-1.2, 0.4, BLUE))):  # шкарпетки й фантики
        k.soft(x, 0.05, z, 0.34, 0.09, 0.17, c, CLOTH, R=rot(0.8 * i), e=0.7)
        k.soft(x + 0.12, 0.08, z + 0.1, 0.16, 0.12, 0.2, shade(c, 0.2), CLOTH, R=rot(0.8 * i), e=0.7)


def world(m):
    kitchen(m)
    bedroom(m)
    divider(m)


# ---------- реквізит оператора ----------
def big_button(m, place, R=None, s=1.0, text="Ctrl+Z", colour=RED, press=0.0, glow=0.0):
    """Величезна клавіша в металевому корпусі; напис дивиться в +Z, press втискає її."""
    k = Kit(m, place, 0, s, R)
    k.soft(0, 0, -0.16, 1.5, 1.12, 0.26, IRON, SHINY, e=0.22, n=37, rows=15)
    k.soft(0, 0, -0.05, 1.4, 1.02, 0.12, "#2c2f3c", SHINY, e=0.2, n=33)
    for x in (-1, 1):
        for y in (-1, 1):
            k.ball(0.66 * x, 0.47 * y, 0.0, (0.05, 0.05, 0.025), STEEL, SHINY, n=13, rows=8)
            k.box(0.66 * x, 0.47 * y, 0.025, 0.065, 0.012, 0.006, "#5a5f6e", R=roll(0.7 * x))
        for i in range(4):  # смуги безпеки з боків
            k.box(0.725 * x, -0.33 + 0.22 * i, -0.15, 0.06, 0.1, 0.2, GOLD if i % 2 else INK, R=tilt(0.35))
        k.path([(0.75 * x, -0.28, -0.18), (0.95 * x, -0.2, -0.18), (0.95 * x, 0.2, -0.18), (0.75 * x, 0.28, -0.18)], 0.045, STEEL, SHINY, bend=True)
    z = 0.16 - 0.13 * press
    k.soft(0, 0, z - 0.06, 1.22, 0.84, 0.24, shade(colour, -0.18), SHINY, e=0.25, n=37, rows=15)
    k.soft(0, 0.02, z + 0.02, 1.08, 0.72, 0.18, shade(colour, 0.06 * glow), SHINY, e=0.25, n=37, rows=15)
    k.label(0, 0.02, z + 0.115, 0.98, 0.42, text, shade(colour, -0.12))
    k.path([(-0.3, -0.56, -0.2), (-0.34, -0.72, -0.2), (-0.2, -0.86, -0.22), (-0.32, -1.0, -0.2)], 0.028, INK, CLOTH, bend=True)
    k.ball(0.45, 0.545, -0.1, 0.045, "#7dff9a" if glow > 0.5 else "#ff6a5a", GLOW, n=11, rows=8)


def remote(m, place, R=None, s=1.0, press=0.0):
    """Пульт від думок: корпус, 12 кнопок, червона головна, антена з блимавкою."""
    k = Kit(m, place, 0, s, R)
    k.soft(0, 0.1, 0, 0.3, 0.82, 0.12, "#2c2f3c", SHINY, e=0.3, n=33, rows=13)
    k.soft(0, 0.1, 0.02, 0.27, 0.78, 0.11, "#3d4152", SHINY, e=0.3, n=33, rows=13)
    k.box(0, 0.4, 0.075, 0.2, 0.1, 0.012, "#a8dfe0", GLOW)
    k.can(0, 0.24, 0.06 - 0.02 * press, 0.065, 0.045, RED, SHINY, R=tilt(pi / 2), n=21)
    for i in range(12):
        c = (GOLD, STEEL, STEEL, GREEN, STEEL, STEEL, BLUE, STEEL, STEEL, STEEL, GOLD, STEEL)[i]
        k.ball(-0.08 + 0.08 * (i % 3), 0.11 - 0.085 * (i // 3), 0.078, (0.027, 0.027, 0.014), c, SHINY, n=11, rows=7)
    k.rod((0.08, 0.5, 0), (0.12, 0.78, -0.02), 0.012, STEEL, SHINY)
    k.ball(0.12, 0.8, -0.02, 0.035, "#ff6a5a" if press > 0.3 else GOLD, GLOW, n=13, rows=9)
    k.box(0, -0.31, 0.074, 0.16, 0.012, 0.008, STEEL)


def script_page(m, place, R=None, s=1.0, text=None):
    """Аркуш сценарію з рядками, діркою від степлера й написом."""
    k = Kit(m, place, 0, s, R)
    k.box(0, 0, 0, 0.72, 0.96, 0.012, "#fffdf6", CLOTH)
    for i in range(7):
        y = 0.33 - 0.115 * i
        if not (text and -0.12 < y < 0.22):
            k.box(-0.04 * (i % 2), y, 0.008, 0.56 - 0.12 * (i % 2), 0.022, 0.004, "#7f8492")
    if text:
        k.box(0, 0.05, 0.009, 0.66, 0.26, 0.004, "#ffe45c")
        k.label(0, 0.05, 0.014, 0.6, 0.2, text, "#ffe45c")
    k.box(-0.28, 0.44, 0.012, 0.1, 0.014, 0.008, STEEL, SHINY)


def clipboard(m, place, R=None, s=1.0, sheets=1.0, text=None):
    """Планшетка зі сценарієм; sheets = 0, коли всі аркуші розлетілися."""
    k = Kit(m, place, 0, s, R)
    k.soft(0, 0, -0.03, 0.86, 1.16, 0.05, "#a9713f", SHINY, e=0.12, n=29)
    for x in (-1, 1):
        for y in (-1, 1):
            k.ball(0.38 * x, 0.53 * y, 0, (0.03, 0.03, 0.012), GOLD, SHINY, n=11, rows=7)
    k.soft(0, 0.53, 0.03, 0.4, 0.13, 0.07, STEEL, SHINY, e=0.3)
    k.path([(-0.12, 0.58, 0.02), (-0.1, 0.7, 0.02), (0.1, 0.7, 0.02), (0.12, 0.58, 0.02)], 0.02, STEEL, SHINY, bend=True)
    k.rod((-0.17, 0.5, 0.07), (0.17, 0.5, 0.07), 0.018, IRON, SHINY)
    if sheets > 0.05:
        for i in range(3):
            g = k.sub(0.012 * i, -0.04, 0.004 + 0.012 * i, R=roll(0.02 * (i - 1)))
            script_page(m, g.o, g.R, g.s, text if i == 2 else None)
    else:
        k.box(0, -0.02, 0.0, 0.7, 0.95, 0.006, "#8d5a30")
        for i in range(5):
            k.box(-0.05 + 0.03 * i, 0.3 - 0.15 * i, 0.005, 0.3, 0.008, 0.003, "#7a4a2c", R=roll(0.3 * (-1) ** i))


def flying_pages(m, origin, t, n=9, life=2.6):
    """Аркуші вилітають із планшетки й кружляють додолу."""
    r = np.random.default_rng(8)
    for i in range(n):
        u = t - 0.09 * i
        a, b, c = r.uniform(-1, 1), r.uniform(0.5, 1), r.uniform(0, 6)
        if 0 < u < life:
            grow = min(1, 6 * u) * (1 - ease(life - 0.3, life, u))
            p = V(1.5 * a * u ** 0.6 + 0.25 * sin(4 * u + c), 1.9 * b * u - 1.35 * u * u * 0.9, 0.25 + 0.7 * b * u ** 0.7)
            q = np.asarray(origin) + p
            q[1] = max(0.05, q[1])
            flat = ease(0.6, 0.2, q[1])
            script_page(m, q, rot(c + 2.2 * u * (1 - flat)) @ tilt((0.5 + 0.7 * sin(5 * u + c)) * (1 - flat) - pi / 2 * flat) @ roll(0.5 * sin(4 * u + c) * (1 - flat)), 0.62 * grow + 1e-3)


def lampshade(m, head, R, colour=GOLD, lit=1.0, s=1.0):
    """Абажур із торочками, у якому оператор вдає лампу; head це середина голови."""
    k = Kit(m, head, 0, s, R)
    y0, y1, r0, r1 = -0.28, 0.72, 0.98, 0.52
    k.turn(0, 0, 0, [r0, r1], [y0, y1], colour, GLOW if lit > 0.5 else CLOTH, n=41)
    for i in range(20):
        a = i * pi / 10
        k.rod((r0 * 1.005 * cos(a), y0, r0 * 1.005 * sin(a)), (r1 * 1.01 * cos(a), y1, r1 * 1.01 * sin(a)), 0.014, shade(colour, -0.2), CLOTH, n=5)
    for y, r in ((y0, r0), (y1, r1)):
        k.turn(0, y - 0.04, 0, [r, r + 0.022, r + 0.022, r], [0, 0, 0.08, 0.08], shade(colour, -0.35), CLOTH, n=41)
    for i in range(44):
        a = i * 2 * pi / 44
        k.rod((r0 * cos(a), y0 - 0.02, r0 * sin(a)), (r0 * cos(a), y0 - 0.17, r0 * sin(a)), 0.018, shade(colour, -0.2 if i % 2 else 0.12), CLOTH, n=5)
    k.ball(0, y1 + 0.08, 0, 0.075, GOLD, SHINY, n=15, rows=10)
    k.rod((0.62, y0, 0.62), (0.62, y0 - 0.55, 0.62), 0.012, GOLD, n=6)
    k.ball(0.62, y0 - 0.6, 0.62, 0.045, GOLD, SHINY, n=11, rows=8)


# ---------- речі хлопця ----------
def scissors(m, place, yaw=0.0, s=1.0, open=0.35, R=None):
    """Ножиці лежать на столі: леза з фасками, гвинт, червоні кільця."""
    k = Kit(m, place, yaw, s, R)
    for d in (-1, 1):
        g = k.sub(0, 0.02 + 0.015 * (d > 0), 0, 0.5 * open * d)
        x = 0.0
        g.box(x, 0, -0.34, 0.1, 0.018, 0.66, STEEL, SHINY)
        g.box(x - 0.035 * d, 0.006, -0.36, 0.025, 0.016, 0.62, "#f4f7fb", SHINY)
        g.turn(x, 0, -0.66, [0.05, 0.001], [0, 0.16], STEEL, SHINY, R=tilt(-pi / 2), n=9)
        g.path([(0, 0, -0.02), (0.03 * d, 0.01, 0.12), (0.06 * d, 0.02, 0.24)], [0.045, 0.055, 0.05], RED, SHINY, bend=True)
        a = np.linspace(0, 2 * pi, 29)
        g.path(np.stack((0.13 * d + 0.13 * np.cos(a), 0 * a + 0.025, 0.4 + 0.18 * np.sin(a)), 1), 0.042, RED, SHINY, n=11)
        g.path(np.stack((0.13 * d + 0.1 * np.cos(a), 0 * a + 0.03, 0.4 + 0.15 * np.sin(a)), 1), 0.018, shade(RED, 0.3), SHINY, n=7)
    k.can(0, 0.035, 0, 0.045, 0.03, GOLD, SHINY, n=19)
    k.box(0, 0.068, 0, 0.06, 0.006, 0.012, "#8a6a20")


def glass(m, place, R=None, s=1.0, level=1.0, t=0.0):
    """Склянка води з товстим дном, гранями, бульбашками й часточкою лимона."""
    k = Kit(m, place, 0, s, R)
    h = 0.06 + 0.4 * level
    r = 0.163 + 0.036 * h / 0.55
    k.turn(0, 0, 0, [0.001, 0.15, 0.163, 0.163], [0, 0, 0.03, 0.06], "#e6f6fc", SHINY, n=33)
    k.turn(0, 0.06, 0, [0.163, r, 0.001], [0, h - 0.06, h - 0.055], "#54b8ee", SHINY, n=33)  # вода видна крізь скло
    k.turn(0, h, 0, [r, 0.2, 0.205, 0.19, r - 0.012], [0, 0.55 - h, 0.56 - h, 0.55 - h, 0.0], "#dff2fa", SHINY, n=33)
    for i in range(10):
        a = i * 2 * pi / 10
        k.rod((0.158 * cos(a), 0.05, 0.158 * sin(a)), (0.19 * cos(a), 0.4, 0.19 * sin(a)), 0.007, "#ffffff", GLASS, n=5)
        k.ball(0.09 * cos(2.4 * i), 0.1 + (0.31 * i + 0.4 * t) % 1 * (h - 0.12), 0.165 + 0.004 * (i % 3), 0.012, "#ffffff", SHINY, n=7, rows=5)
    a = np.linspace(0, 2 * pi, 29)
    k.path(np.stack((0.2 * np.cos(a), 0 * a + 0.555, 0.2 * np.sin(a)), 1), 0.012, "#ffffff", SHINY, n=7)
    k.can(0.17, 0.5, 0.05, 0.11, 0.025, "#ffe45c", SHINY, R=roll(pi / 2) @ tilt(0.4), n=21)
    k.can(0.183, 0.5, 0.05, 0.085, 0.006, "#fff7b8", SHINY, R=roll(pi / 2) @ tilt(0.4), n=21)


def charger(m, place, yaw=0.0, s=1.0, R=None, coil=True):
    """Зарядка: білий блок із вилкою, порт, скручений кабель зі штекером."""
    k = Kit(m, place, yaw, s, R)
    k.soft(0, 0.2, 0, 0.36, 0.4, 0.3, "#fbfbff", SHINY, e=0.3, n=33, rows=15)
    k.box(0, 0.2, 0.152, 0.13, 0.05, 0.01, INK)
    k.box(0, 0.2, 0.156, 0.1, 0.018, 0.008, BLUE, SHINY)
    k.box(0, 0.33, 0.151, 0.05, 0.03, 0.006, "#7dff9a", GLOW)
    for x in (-1, 1):
        k.can(0.08 * x, 0.4, -0.02, 0.026, 0.17, STEEL, SHINY, n=13)
        k.ball(0.08 * x, 0.57, -0.02, 0.026, STEEL, SHINY, n=11, rows=8)
    if coil:
        a = np.linspace(0, 6 * pi, 91)
        p = np.stack((0.42 + 0.2 * np.cos(a + pi), 0.05 + 0.012 * a / pi, 0.12 + 0.2 * np.sin(a + pi)), 1)
        k.path(np.vstack(([(0, 0.2, 0.17), (0.05, 0.14, 0.28), (0.14, 0.06, 0.24)], p, [(0.72, 0.1, 0.3), (0.82, 0.05, 0.36)])), 0.022, "#f4f4fa", SHINY, n=7)
        k.box(0.42, 0.09, 0.3, 0.07, 0.1, 0.09, INK, CLOTH)
        k.soft(0.92, 0.05, 0.4, 0.17, 0.07, 0.11, "#fbfbff", SHINY, R=rot(-0.4), e=0.3)
        k.soft(1.02, 0.05, 0.44, 0.09, 0.035, 0.07, STEEL, SHINY, R=rot(-0.4), e=0.3)


# ---------- що в голові ----------
def mini(m, place, R, s, draw):
    """Малює звичайних персонажів і предмети, тоді зменшує їх і ставить на екран думки."""
    a, marks = len(m.v), (len(m.soles), len(m.contacts), len(m.bodies), len(m.solids))
    draw()
    for v in m.v[a:]:
        v[:, :3] = (v[:, :3] * s) @ R.T + np.asarray(place)
        v[:, 3:6] = v[:, 3:6] @ R.T
    for q, n in zip((m.soles, m.contacts, m.bodies, m.solids), marks):
        del q[n:]


def thought(m, place, R, grow=1.0, wobble=0.0, tail=None, screen="#22305a", frame="#fffdf6"):
    """Хмара-екран думки 2,9 x 2,0. Повертає Kit, у якому малюють зміст (екран на z = 0,12)."""
    k = Kit(m, place, 0, max(1e-3, grow), R @ roll(0.03 * sin(1.3 * wobble)))
    n = 18
    for z, extra, c in ((-0.1, 0.06, INK), (0.0, 0.0, frame)):
        for i in range(n):
            a = 2 * pi * i / n
            x, y = 1.36 * np.sign(cos(a)) * abs(cos(a)) ** 0.6, 0.9 * np.sign(sin(a)) * abs(sin(a)) ** 0.6
            r = 0.27 + 0.05 * sin(2.4 * i) + 0.012 * sin(3 * wobble + i)
            k.ball(x, y, z, (r + extra, r + extra, 0.16), c, CLOTH, n=17, rows=11)
        k.soft(0, 0, z, 2.86 + 2 * extra, 1.94 + 2 * extra, 0.2, c, CLOTH, e=0.25, n=33, rows=13)
    k.soft(0, 0, 0.09, 2.62, 1.68, 0.08, "#8f939f", SHINY, e=0.14, n=33)
    k.soft(0, 0, 0.105, 2.52, 1.58, 0.07, screen, GLOW, e=0.12, n=33)
    if tail is not None:  # кульки до голови
        d = np.asarray(tail, float) - k.o
        for i, (u, r) in enumerate(((0.8, 0.14), (0.9, 0.1), (0.98, 0.07))):
            p = k.o + d * u + R @ V(0.1 * sin(2 * wobble + i), 0, 0)
            g = Kit(m, p, 0, max(1e-3, grow), R)
            g.ball(0, 0, -0.05, r + 0.04, INK, CLOTH, n=17, rows=11)
            g.ball(0, 0, 0.03, r + 0.012, frame, CLOTH, n=17, rows=11)
    return k


PIXELS = {  # рядки 5 x 7, як на старих екранах
    "L": "10000 10000 10000 10000 10000 10000 11111", "O": "01110 10001 10001 10001 10001 10001 01110", "A": "01110 10001 10001 11111 10001 10001 10001",
    "D": "11110 10001 10001 10001 10001 10001 11110", "I": "111 010 010 010 010 010 111", "N": "10001 11001 11001 10101 10011 10011 10001",
    "G": "01110 10001 10000 10111 10001 10001 01110", ".": "0 0 0 0 0 0 1", "1": "010 110 010 010 010 010 111", "%": "11001 11001 00010 00100 01000 10011 10011",
}


def pixels(k, x, y, z, text, u, colour="#ffffff"):
    """Світний піксельний напис: не тьмяніє в тіні. u це розмір пікселя."""
    glyphs = [PIXELS[c].split() for c in text]
    left = x - u * (sum(len(g[0]) + 1 for g in glyphs) - 1) / 2
    for g in glyphs:
        for r, row in enumerate(g):
            c = 0
            while c < len(row):
                n = len(row[c:]) - len(row[c:].lstrip("1"))
                if n:
                    k.box(left + u * (c + n / 2), y + u * (3 - r), z, u * n * 1.0, u * 1.02, 0.04, colour, GLOW)
                c += n or 1
        left += u * (len(g[0]) + 1)


def loading(k, t):
    """LOADING… зі смужкою, що застрягла на 1 %, і коліщатком."""
    if (t * 1.6) % 1 < 0.72:
        pixels(k, 0, 0.36, 0.2, "LOADING...", 0.046)
    k.soft(0, -0.18, 0.15, 2.0, 0.26, 0.04, "#fffdf6", SHINY, e=0.4, n=29)
    k.soft(0, -0.18, 0.165, 1.93, 0.19, 0.04, "#39497e", SHINY, e=0.4, n=29)
    w = 0.12 + 0.05 * abs(sin(5 * t))
    k.soft(-0.93 + w / 2, -0.18, 0.185, w, 0.15, 0.04, "#7dff9a", GLOW, e=0.4)
    pixels(k, 0.62, -0.52, 0.2, "1%", 0.036, "#7dff9a")
    for i in range(10):
        a = i * 2 * pi / 10
        q = ((i / 10 - 0.9 * t) % 1)
        k.ball(-0.55 + 0.2 * cos(a), -0.55 + 0.2 * sin(a), 0.17, 0.018 + 0.028 * q, shade("#8fb4ff", 0.6 * q - 0.2), GLOW, n=9, rows=7)


def iron_scene(k, t):
    """Праска забута на сорочці: пляма, дим, лампочка."""
    k.box(0, -0.62, 0.17, 2.5, 0.3, 0.06, "#7d5a86")
    k.soft(0, -0.5, 0.3, 2.1, 0.12, 0.36, TEAL, CLOTH, e=0.4, n=29)
    for x in (-0.95, 0.95):
        k.rod((x * 0.75, -0.55, 0.26), (x * 0.95, -0.78, 0.26), 0.03, STEEL, SHINY)
    k.soft(-0.02, -0.42, 0.34, 1.5, 0.08, 0.36, "#f4f8ff", CLOTH, e=0.5, n=29)
    for x in (-1, 1):
        k.soft(0.72 * x, -0.44, 0.36, 0.42, 0.07, 0.24, "#f4f8ff", CLOTH, R=roll(-0.25 * x), e=0.5)
        k.soft(0.13 * x, -0.37, 0.5, 0.2, 0.05, 0.1, BLUE, CLOTH, R=roll(0.2 * x), e=0.4)
    k.ball(0.1, -0.375, 0.42, (0.62, 0.02, 0.2), "#6b3a1c", CLOTH, n=21, rows=7)
    q = k.sub(0.1, -0.36, 0.42, s=1.0)
    a = np.linspace(0, 2 * pi, 41)
    for y0, y1, c, f in ((0, 0.07, STEEL, 1.0), (0.07, 0.34, RED, 0.93)):
        rows = []
        for y, g in ((y0, 0.01), (y0, f), (y1, f * (0.98 if y1 < 0.1 else 0.66)), (y1 + 0.02, 0.01)):
            rows.append(np.stack((g * 0.5 * np.cos(a), 0 * a + y, g * 0.21 * np.sin(a) * (1 - 0.5 * np.cos(a))), 1))
        q.sheet(rows[::-1], c, SHINY)
    q.path([(-0.3, 0.32, 0), (-0.32, 0.58, 0), (0.12, 0.6, 0), (0.26, 0.33, 0)], 0.055, INK, SHINY, bend=True)
    q.can(0.05, 0.35, 0.05, 0.08, 0.04, GOLD, SHINY, n=19)
    q.ball(-0.18, 0.25, 0.16, 0.05, "#ff3a2a" if (3 * t) % 1 < 0.6 else "#7a1a14", GLOW, n=11, rows=8)
    q.path([(-0.32, 0.42, 0), (-0.62, 0.5, 0), (-0.9, 0.2, 0), (-1.25, 0.3, 0)], 0.028, INK, CLOTH, bend=True)
    for i in range(9):  # клуби диму
        u = (0.6 * t + i / 9) % 1
        k.ball(0.1 + 0.32 * sin(5 * u + 2 * i), -0.2 + 1.0 * u, 0.36 + 0.1 * sin(i), (0.05 + 0.16 * u) * min(1, 6 * (1 - u)) + 1e-3, shade("#8a8f9e", 0.5 * u), CLOTH, n=13, rows=9)


def knees_scene(k, t):
    """Пінгвін задирає пір'я, мов спідницю, і бачить власні коліна."""
    k.box(0, -0.62, 0.18, 2.5, 0.32, 0.06, "#eef6ff", CLOTH)
    for i, (x, h) in enumerate(((-1.0, 0.5), (-0.72, 0.3), (1.02, 0.42), (0.8, 0.24))):
        k.turn(x, -0.5, 0.2, [0.26, 0.15, 0.001], [0, 0.55 * h, h], "#c3ddf6", SHINY, n=5)
    up = 0.5 + 0.5 * ease(0.35, 0.8, t)
    lift = 0.34 * ease(0.3, 0.75, t)
    g = k.sub(0, -0.56, 0.4, s=0.78)
    bend = 0.05 * sin(9 * t) * (t > 0.9)
    for s in (-1, 1):
        hip, knee, foot = V(0.13 * s, 0.38 + lift, 0), V((0.19 + bend) * s, 0.06 + 0.62 * lift, 0.1), V(0.16 * s, 0.05, 0)
        g.path([hip, knee, foot], [0.06, 0.07, 0.05], "#f29a3a", SHINY, n=13)
        g.ball(*knee, 0.105, "#ffb45c", SHINY, n=19, rows=12)
        g.path([knee + V(0.05 * cos(a), 0.05 * sin(a), 0.1) for a in np.linspace(0.3, 2.8, 7)], 0.011, "#a85a1c", n=5)
        g.soft(0.17 * s, 0.04, 0.13, 0.2, 0.07, 0.34, "#f0912a", SHINY, e=0.6)
    b = g.sub(0, lift - 0.02, 0, R=rot(-pi / 2) @ rot(0.12 * sin(2 * t)))
    P.penguin(b.m, b.o, R=b.R, s=b.s)
    for i in range(9):  # край «спідниці» з пір'я
        a = -1.25 + 2.5 * i / 8
        g.ball(0.36 * sin(a), 0.28 + lift + 0.06 * up, 0.32 * cos(a), (0.06, 0.11, 0.05), "#ffffff" if abs(a) < 0.9 else "#262a3a", CLOTH, n=11, rows=8)
    if t > 0.75:
        for i in range(8):
            a = i * pi / 4 + 0.6 * t
            k.rod((0.62 * cos(a), -0.42 + 0.36 * sin(a), 0.26), (0.78 * cos(a), -0.42 + 0.48 * sin(a), 0.26), 0.018, "#ffe45c", GLOW, 6)


def charger_scene(k, t):
    """Згадав: зарядка в промінні."""
    for i in range(14):
        a = i * 2 * pi / 14 + 0.5 * t
        r = 0.8 + 0.08 * sin(8 * t + 2 * i)
        k.path([(0.45 * cos(a), 0.4 * sin(a), 0.16), (1.1 * r * cos(a), 0.72 * r * sin(a), 0.16)], [0.03, 0.05], "#fff0a8" if i % 2 else "#ffc93c", GLOW, n=6)
    g = k.sub(-0.22, -0.42, 0.42, s=1.5, R=rot(0.18 * sin(3 * t)))
    charger(g.m, g.o, s=g.s, R=g.R)


def bulb(m, place, R, t, s=1.0, crack=0.0):
    """Лампочка-думка над головою; crack = 1 гасить і розбиває її."""
    k = Kit(m, place, 0, s, R)
    on = crack < 0.02
    if crack < 0.35:
        k.turn(0, 0.14, 0, [0.075, 0.09, 0.17, 0.21, 0.17, 0.001], [0, 0.05, 0.17, 0.3, 0.43, 0.5], "#ffe45c" if on else "#d8dce6", GLOW if on else SHINY, round=True)
        for i in range(4):
            k.turn(0, 0.02 + 0.032 * i, 0, [0.06, 0.082, 0.06], [0, 0.016, 0.032], "#8f939f", SHINY)
    if on:
        for i in range(9):
            b = -2.0 + 4.0 * i / 8
            r = 0.33 + 0.03 * sin(9 * t + 2 * i)
            k.rod((r * sin(b), 0.42 + r * cos(b), 0), ((r + 0.16) * sin(b), 0.42 + (r + 0.16) * cos(b), 0), 0.024, "#ffc93c", GLOW, n=8)
    elif crack < 1:
        for i in range(14):
            a = 2.4 * i
            d = 1.1 * crack ** 0.7
            k.box(d * cos(a), 0.42 + d * sin(a) * 0.8 - 0.5 * crack**2, 0.2 * sin(3 * i), 0.12 * (1 - crack), 0.09 * (1 - crack), 0.02, "#ffe9a0" if i % 2 else "#ffffff", SHINY, R=roll(a + 6 * crack) @ tilt(5 * crack + i))
