"""Декорації та реквізит мультфільму «Двері-портали», яких нема в каталозі рушія."""

from math import cos, pi, sin

import numpy as np

from engine import places
from engine import props as P
from engine.core import V, roll, rot, tilt
from engine.kit import BLADE, CEILING, CLOTH, GLASS, GLOW, PAPER, SHINY, SPACE, TILES, Kit, ink, shade

WOOD, DARK, INK, IRON, CREAM = "#b9804a", "#7a4a2c", "#211712", "#4a4d5c", "#fff3d6"
RED, BLUE, GREEN, GOLD, TEAL = "#d23a2e", "#2f62c4", "#4f9a4a", "#eab02e", "#2f8f8a"

# Кожне місце далеко від інших, щоб обрії не перетиналися.
SNOW, HALL = V(0, 0, 0), V(0, 0.1, 17)
KITCHEN, STREET, SHIP, HOME = V(400, 0, 0), V(800, 0, 0), V(1200, 0, 0), V(1600, 0, 0)
BATH, SEVEN, CLOSET = -6.0, 4.2, 8.8  # двері коридору за x
FRIDGE = KITCHEN + V(5.2, 0, -3.35)


# ---------- двері ----------
def leaf(m, place, yaw=0.0, open=0.0, colour=TEAL, number=None):
    """Полотно дверей 1,64 x 3,46 із завісою ліворуч; без темної заглушки, тож крізь отвір видно інший світ."""
    k = Kit(m, place, yaw)
    q = k.sub(-0.83, 0, 0.08, -1.9 * open)
    q.box(0.83, 1.77, 0, 1.64, 3.46, 0.1, colour)
    for side in (1, -1):
        for x in (0.47, 1.19):
            for y, h in ((0.62, 0.72), (1.95, 1.4), (3.08, 0.52)):
                for s in (-1, 1):
                    q.box(x + 0.29 * s, y, 0.06 * side, 0.06, h, 0.05, shade(colour, 0.16))
                    q.box(x, y + s * (h / 2 - 0.03), 0.06 * side, 0.6, 0.06, 0.05, shade(colour, 0.16))
                q.box(x, y, 0.06 * side, 0.38, h - 0.26, 0.05, shade(colour, 0.06))
        q.soft(1.5, 1.55, 0.06 * side, 0.14, 0.42, 0.04, GOLD, SHINY, e=0.4)
        q.turn(1.5, 1.63, 0.07 * side, [0.035, 0.03, 0.075, 0.08, 0.05, 0.001], [0, 0.05, 0.08, 0.11, 0.15, 0.155], GOLD, SHINY, R=tilt(side * pi / 2), n=17)
    if number:
        q.soft(0.83, 2.62, 0.1, 0.62, 0.5, 0.05, CREAM, SHINY, e=0.3)
        q.label(0.83, 2.62, 0.135, 0.5, 0.42, number, CREAM)
    for y in (0.5, 1.8, 3.1):
        q.rod((0.0, y - 0.1, 0.05), (0.0, y + 0.1, 0.05), 0.035, GOLD, SHINY)


def handle(place, open=0.0):
    """Де зараз ручка дверей, відчинених на open."""
    return np.asarray(place, float) + V(-0.83, 0, 0.08) + rot(-1.9 * open) @ V(1.5, 1.6, 0.17)


def frame(m, place, yaw=0.0, colour=CREAM, depth=0.42):
    """Одвірок без дверей: наличник, поріг, цвяхи й кутові розетки."""
    k = Kit(m, place, yaw)
    for x in (-1, 1):
        k.box(x * 0.95, 1.8, 0, 0.22, 3.6, depth, colour)
        for s in (-1, 1):
            k.box(x * 1.02, 1.8, s * depth / 2, 0.12, 3.7, 0.08, shade(colour, -0.07))
            k.box(x * 0.97, 0.18, s * depth / 2, 0.3, 0.36, 0.12, colour)
            k.soft(x * 0.98, 3.66, s * depth / 2, 0.32, 0.32, 0.12, colour, e=0.3)
            k.ball(x * 0.98, 3.66, s * (depth / 2 + 0.06), (0.09, 0.09, 0.04), GOLD, SHINY, n=13, rows=9)
            for y in (0.8, 1.9, 3.0):
                k.ball(x * 1.02, y, s * (depth / 2 + 0.045), (0.025, 0.025, 0.012), IRON, SHINY, n=9, rows=6)
    k.box(0, 3.66, 0, 2.1, 0.22, depth, colour)
    for s in (-1, 1):
        k.box(0, 3.79, s * depth / 2, 2.4, 0.09, 0.14, shade(colour, -0.07))
    k.box(0, 0.02, 0, 1.7, 0.05, depth + 0.06, WOOD)


def plate(m, place, yaw=0.0, text="ВАННА", colour=BLUE, w=1.9, h=0.56):
    """Табличка над дверима: рамка з кутиками, внутрішня смужка, гвинти зі шліцами, ланцюжки й напис."""
    k = Kit(m, place, yaw)
    k.soft(0, 0, 0, w + 0.14, h + 0.14, 0.1, GOLD, SHINY, e=0.22, n=33)
    k.soft(0, 0, 0.03, w, h, 0.1, colour, SHINY, e=0.2, n=33)
    pale = shade(colour, 0.45)
    for d in (-1, 1):
        k.box(0, d * (h / 2 - 0.05), 0.083, w - 0.3, 0.016, 0.012, pale)
        k.box(d * (w / 2 - 0.05), 0, 0.083, 0.016, h - 0.2, 0.012, pale)
        k.ball(d * (w / 2 - 0.12), 0, 0.085, (0.04, 0.04, 0.018), "#c9ccd6", SHINY, n=15, rows=8)
        k.box(d * (w / 2 - 0.12), 0, 0.104, 0.052, 0.01, 0.006, "#5a5f6e")
        for q in (-1, 1):
            k.ball(d * (w / 2 + 0.02), q * (h / 2 + 0.02), 0.045, (0.075, 0.075, 0.035), GOLD, SHINY, n=15, rows=8)
        x = d * (w / 2 - 0.3)
        for i in range(3):
            k.ball(x, h / 2 + 0.1 + 0.055 * i, 0.02, (0.022, 0.034, 0.022), "#c9ccd6", SHINY, n=9, rows=6)
        k.ball(x, h / 2 + 0.27, 0.02, (0.045, 0.045, 0.03), GOLD, SHINY, n=13, rows=7)
    k.label(0, 0, 0.09, w * 0.76, h * 0.72, text, colour)


# ---------- єті ----------
def fur_coat(k, x, y, z, r, colour, n, length=0.34, width=0.075, seed=0, lift=0.16):
    """Хутро: довгі вузькі пасма лежать шарами донизу; нормаль бере від тіла, тож шерсть освітлена м'яко."""
    g = np.random.default_rng(seed)
    r = np.broadcast_to(np.asarray(r, float), 3) * k.s
    i = np.arange(n) + 0.5
    h = 1 - 2 * i / n
    a = i * 2.399963
    out = np.stack((np.sqrt(1 - h * h) * np.cos(a), h, np.sqrt(1 - h * h) * np.sin(a)), 1)
    down = np.array([0, -1.0, 0]) + 0.35 * g.normal(size=(n, 3))
    down = down - (down * out).sum(1)[:, None] * out + 1e-4
    down /= np.linalg.norm(down, axis=1)[:, None]
    side = np.cross(down, out)
    L, w = (length * k.s * g.uniform(0.75, 1.25, n))[:, None], width * k.s
    root = out * r * 0.985
    mid = root + 0.5 * L * down + 0.7 * lift * L * out
    tip = root + L * down + lift * L * out
    p = np.stack((root - 0.7 * w * side, root + 0.7 * w * side, mid + w * side, tip, mid - w * side), 1)
    normal = np.repeat((out / r) / np.linalg.norm(out / r, axis=1)[:, None], 5, 1)
    uv = np.broadcast_to(np.array([[-1, 0.62, 0], [1, 0.62, 0], [1, 0.75, 0], [0.4, 0.98, 0], [-1, 0.75, 0]], float), p.shape)
    tone = np.array([ink(shade(colour, q)) for q in (-0.07, -0.03, 0.0, 0.3)])[g.integers(4, size=n)]
    index = (np.arange(n)[:, None] * 5 + np.array([0, 1, 2, 0, 2, 4, 4, 2, 3])).ravel()
    k.m.raw(p.reshape(-1, 3) @ k.R.T + k.at(x, y, z), normal.reshape(-1, 3) @ k.R.T, uv.reshape(-1, 3), BLADE, np.repeat(tone, 5), index)


def yeti(m, place, yaw=0.0, s=1.0, t=0.0, wave=0.0, sip=0.0, shock=0.0, cup=True, look=0.0, look_down=0.0, blink=0.0):
    """Великий білий єті з червоним шарфом. sip підносить чашку до рота, wave махає лапою, shock розширює очі."""
    k = Kit(m, place, yaw, s)
    fur, skin = "#dbe9ff", "#7fb2e0"
    under = "#c6d8f2"
    breath = 0.03 * sin(2.4 * t)
    # Ступні й ноги.
    for x in (-1, 1):
        k.soft(0.55 * x, 0.2, 0.28, 0.78, 0.42, 1.15, skin, e=0.55, n=23, rows=13)
        for i in range(3):
            k.ball(0.55 * x + 0.24 * (i - 1), 0.17, 0.86, (0.14, 0.15, 0.13), shade(skin, 0.18), n=13, rows=9)
        k.ball(0.52 * x, 0.72, 0.02, (0.46, 0.5, 0.44), under, CLOTH)
        fur_coat(k, 0.52 * x, 0.72, 0.02, (0.48, 0.52, 0.46), fur, 260, 0.26, seed=int(4 + x))
    # Тулуб.
    k.ball(0, 2.05 + breath, 0, (1.2, 1.5, 0.96), under, CLOTH)
    fur_coat(k, 0, 2.05 + breath, 0, (1.24, 1.54, 1.0), fur, 1500, 0.4, 0.085, 1)
    # Голова.
    H = k.sub(0, 3.5 + breath, 0.12, R=rot(look + 0.06 * sin(1.3 * t)) @ tilt(look_down))
    H.ball(0, 0.35, 0, (0.98, 0.98, 0.86), under, CLOTH)
    fur_coat(H, 0, 0.35, -0.06, (1.02, 1.03, 0.88), fur, 900, 0.32, 0.075, 3)
    H.soft(0, 0.26, 0.6, 1.36, 1.08, 0.66, skin, e=0.7, n=33, rows=19)
    H.ball(0, 0.0, 0.83, (0.42, 0.3, 0.2), shade(skin, 0.22), n=23, rows=13)
    H.ball(0, 0.2, 1.0, (0.16, 0.1, 0.1), "#3b4a72", SHINY, n=17, rows=11)
    for x in (-1, 1):
        e = 0.2 + 0.05 * shock
        H.ball(0.29 * x, 0.46, 0.86, (e, (e + 0.03) * (1 - 0.93 * blink), 0.12), "#ffffff", SHINY, n=21, rows=13)
        if blink < 0.6:
            H.ball(0.27 * x + 0.04 * look, 0.46 - 0.1 * look_down, 0.965, (0.09 - 0.025 * shock, 0.11 - 0.03 * shock, 0.04), INK, SHINY, n=15, rows=9)
            H.ball(0.3 * x, 0.51, 1.0, 0.024, "#ffffff", GLOW, n=7, rows=5)
        up = 0.16 * shock + 0.03 * sin(1.7 * t)
        H.path([(0.12 * x, 0.76 + up, 0.86), (0.3 * x, 0.85 + up, 0.86), (0.5 * x, 0.77 + up, 0.78)], [0.05, 0.075, 0.045], "#ffffff", CLOTH, bend=True)
        H.turn(0.6 * x, 1.06, 0.05, [0.15, 0.12, 0.07, 0.001], [0, 0.16, 0.34, 0.5], "#6d7396", SHINY, R=roll(-0.45 * x), n=15)
        H.ball(0.98 * x, 0.34, 0, (0.13, 0.22, 0.16), skin, n=15, rows=9)
        H.ball(0.56 * x, 0.1, 0.84, (0.13, 0.08, 0.04), "#f0a0b4", CLOTH, n=13, rows=7)
        H.turn(0.15 * x, -0.1, 0.95, [0.05, 0.04, 0.001], [0, 0.07, 0.13], "#fffdf2", SHINY, n=9)
    # Рот: усмішка або здивоване «о».
    if shock > 0.4:
        H.ball(0, -0.13, 0.97, (0.12, 0.05 + 0.1 * shock, 0.06), "#4a2036", n=15, rows=9)
    else:
        H.path([(-0.24, -0.06, 0.96), (0, -0.15 - 0.03 * wave, 1.02), (0.24, -0.06, 0.96)], 0.026, "#33284a", n=7, bend=True)
    # Шарф.
    a = np.linspace(0, 2 * pi, 31)
    k.path(np.stack((0.86 * np.cos(a), 3.02 + breath + 0.05 * np.sin(2 * a), 0.1 + 0.72 * np.sin(a)), 1), 0.17, RED, CLOTH, n=11)
    k.soft(0.42, 2.55, 0.98, 0.36, 0.95, 0.12, RED, CLOTH, R=roll(0.14) @ tilt(0.12 + 0.05 * sin(3 * t)), e=0.35)
    for i in range(3):
        k.box(0.42 + 0.025 * i, 2.3 + 0.16 * i, 1.05, 0.34, 0.06, 0.05, CREAM, CLOTH, R=roll(0.14))
    for i in range(5):
        k.rod((0.3 + 0.075 * i, 2.1, 1.02), (0.31 + 0.08 * i, 1.94, 1.05), 0.022, RED, CLOTH, 6)
    # Лапи: ліва (від нього права) махає, інша тримає чашку.
    w = sin(9 * t)
    rest, up = V(-1.62, 1.2, 0.35), V(-1.75 + 0.28 * w, 4.15, 0.55)
    hand = rest + (up - rest) * wave
    low, mouth = V(0.92, 2.15, 1.22), V(0.34, 3.32, 1.42)
    mug = low + (mouth - low) * sip
    for x, h, elbow in ((-1, hand, V(-1.72, 2.1 + 0.7 * wave, 0.1)), (1, mug, V(1.62, 1.95 + 0.6 * sip, 0.55))):
        sh = V(1.0 * x, 2.85, 0.05)
        for i, u in enumerate(np.linspace(0, 1, 6)):
            p = (1 - u) ** 2 * sh + 2 * u * (1 - u) * elbow + u * u * h
            k.ball(*p, 0.36 - 0.06 * u, under, CLOTH, n=13, rows=9)
            fur_coat(k, *p, 0.38 - 0.06 * u, fur, 120, 0.27, 0.07, 10 + i)
        k.ball(*h, (0.27, 0.27, 0.22), skin, n=17, rows=11)
        for i in range(3):
            q = h + V(0.15 * (i - 1), 0.2 if x < 0 else 0.03, 0.12 if x < 0 else 0.18)
            k.ball(*q, (0.085, 0.14, 0.085), shade(skin, 0.12), n=11, rows=7)
    if cup:
        q = k.sub(*(mug + V(-0.12, 0.02 + 0.1 * sip, 0.24)), R=tilt(-0.55 * sip), s=2.1)
        P.cup(q.m, q.o, R=q.R, s=q.s, colour=GOLD)


yeti.simple = False


# ---------- холодильник-космос ----------
def space_fridge(m, place, yaw=0.0, s=1.28, open=0.0, t=0.0):
    """Холодильник, у якому замість полиць відкритий космос: зорі, планета з кільцем, магніти на дверцятах."""
    k = Kit(m, place, yaw, s)
    c = "#d9e6e4"
    for x in (-0.76, 0.76):
        k.box(x, 2.0, 0, 0.1, 4.0, 1.4, c)
        k.can(x * 0.85, 0, 0.55, 0.06, 0.05, INK, n=11)
        k.box(x * 0.925, 2.0, -0.02, 0.015, 3.8, 1.32, "#0b0a22", SPACE)
    k.box(0, 3.95, 0, 1.6, 0.12, 1.4, c)
    k.box(0, 0.08, 0, 1.6, 0.14, 1.4, c)
    k.box(0, 2.0, -0.62, 1.42, 3.8, 0.02, "#0b0a22", SPACE)
    k.box(0, 0.16, 0, 1.42, 0.015, 1.3, "#0b0a22", SPACE)
    k.box(0, 3.88, 0, 1.42, 0.015, 1.3, "#0b0a22", SPACE)
    if open > 0.02:
        r = np.random.default_rng(4)
        for i in range(90):
            x, y = r.uniform(-0.66, 0.66), r.uniform(0.25, 3.8)
            z = 0.018 * (1 + 0.6 * sin(5 * t + i))
            k.ball(x, y, -0.6 + 0.02 * (i % 3), z * (0.5 + (i * 0.37) % 1), ("#ffffff", "#ffe9a8", "#a8d8ff", "#ffb8dc")[i % 4], GLOW, n=6, rows=5)
        for i, (x, y, w, col) in enumerate(((-0.3, 1.3, 0.55, "#5a3aa8"), (0.25, 2.2, 0.6, "#3a4fc0"), (-0.1, 3.0, 0.5, "#8a3a98"))):
            k.ball(x, y, -0.605, (w, 0.3, 0.004), col, SPACE, R=roll(0.5 - 0.3 * i), n=21, rows=11)
        k.ball(0.36, 3.12, -0.42, 0.24, "#f0a04a", GLOW, n=25, rows=15)
        a = np.linspace(0, 2 * pi, 41)
        k.path(np.stack((0.36 + 0.42 * np.cos(a), 3.12 + 0.1 * np.sin(a) + 0.12 * np.cos(a), -0.42 + 0.16 * np.sin(a)), 1), 0.02, "#ffe0a0", GLOW, n=6)
        k.ball(-0.44, 2.72, -0.45, 0.11, "#7ac8f0", GLOW, n=17, rows=11)
        k.ball(-0.4, 0.72, -0.45, 0.15, "#d86a8a", GLOW, n=17, rows=11)
    q = k.sub(0.8, 0, 0.72, 1.95 * open)
    for y, h in ((1.34, 2.62), (3.35, 1.26)):
        q.soft(-0.8, y, 0.06, 1.6, h, 0.22, c, SHINY, e=0.12, n=29, rows=13)
        q.box(-0.8, y, -0.05, 1.52, h - 0.03, 0.05, "#5a5f70")
        q.box(-0.8, y, -0.08, 1.36, h - 0.2, 0.03, "#ffffff")
    q.box(-0.8, 2.69, 0.02, 1.54, 0.1, 0.14, "#5a5f70")
    for y in (0.6, 1.5, 3.1):  # полички дверцят із продуктами
        q.box(-0.8, y, -0.2, 1.3, 0.05, 0.24, "#cfe3ea")
        for i in range(4):
            q.turn(-1.25 + 0.3 * i, y + 0.02, -0.2, [0.001, 0.09, 0.1, 0.1, 0.05, 0.001], [0, 0, 0.02, 0.22, 0.3 + 0.04 * (i % 2), 0.32 + 0.04 * (i % 2)], (RED, GOLD, GREEN, BLUE)[(i + int(y * 2)) % 4], SHINY, n=13)
        q.rod((-1.43, y + 0.16, -0.31), (-0.17, y + 0.16, -0.31), 0.015, "#8f939f", SHINY, 7)
    for y, h in ((1.95, 0.55), (2.95, 0.45)):
        q.path([(-1.38, y, 0.15), (-1.38, y + 0.03, 0.27), (-1.38, y + h - 0.03, 0.27), (-1.38, y + h, 0.15)], 0.035, "#8f939f", SHINY, bend=True)
    q.box(-0.7, 3.25, 0.178, 0.32, 0.4, 0.008, "#fff8c9", R=roll(0.06))
    q.ball(-0.69, 3.43, 0.19, (0.04, 0.04, 0.025), RED, SHINY, n=11, rows=8)
    q.box(-0.52, 1.95, 0.178, 0.5, 0.4, 0.008, "#ffffff", R=roll(-0.05))
    q.ball(-0.52, 2.13, 0.19, (0.035, 0.035, 0.025), GREEN, SHINY, n=11, rows=8)


def milk(m, place, R=None, s=1.0, level=1.0):
    """Скляна пляшка молока з крафтовою етикеткою; level показує, скільки лишилося."""
    k = Kit(m, place, 0, s, R)
    body = "#f7f8f4" if level > 0.1 else "#b9dcea"
    k.turn(0, -0.42, 0, [0.001, 0.17, 0.2, 0.2, 0.19, 0.1, 0.09, 0.12, 0.12, 0.001], [0, 0, 0.03, 0.42, 0.5, 0.68, 0.8, 0.82, 0.88, 0.88], body, SHINY if level > 0.1 else GLASS, n=33)
    k.turn(0, 0.44, 0, [0.125, 0.13, 0.13, 0.12, 0.001], [0, 0.01, 0.07, 0.09, 0.09], BLUE, SHINY, n=25)
    k.turn(0, -0.3, 0, [0.202, 0.206, 0.206, 0.202], [0, 0.0, 0.3, 0.3], BLUE, n=33)
    k.label(0, -0.15, 0.215, 0.34, 0.2, "МОЛОКО", BLUE)
    for y in (-0.31, 0.01):
        k.turn(0, y, 0, [0.207, 0.21, 0.207], [0, 0.01, 0.02], CREAM, n=33)
    for i in range(9):
        a = i * 2 * pi / 9
        k.ball(0.125 * cos(a), 0.47, 0.125 * sin(a), 0.012, CREAM, n=6, rows=5)


# ---------- шафа ----------
W, H = 2.6, 4.5


def closet_shell(m, place):
    """Стара шафа біля стіни; задня стінка відсутня, за нею вбиральня."""
    k = Kit(m, place)
    for x in (-1, 1):
        k.box(x * W / 2, H / 2, 0.55, 0.12, H, 1.1, WOOD)
        k.box(x * (W / 2 + 0.05), H / 2, 1.02, 0.14, H - 0.3, 0.14, shade(WOOD, 0.1))
        k.turn(x * (W / 2 - 0.08), 0, 1.0, [0.001, 0.09, 0.13, 0.09], [0, 0, 0.08, 0.16], DARK, n=15)
        for y in (0.7, 1.7, 2.7, 3.7):
            k.ball(x * (W / 2 + 0.05), y, 1.1, (0.05, 0.05, 0.025), GOLD, SHINY, n=11, rows=7)
        k.path([(x * 1.32, 4.75, 1.0), (x * 1.0, 5.02, 1.05), (x * 0.5, 4.98, 1.05), (0, 5.2, 1.05)], [0.05, 0.08, 0.06, 0.09], shade(WOOD, 0.12), bend=True)
    for y, e, t in ((0.1, 0.06, 0.2), (H - 0.04, 0.1, 0.12), (H + 0.06, 0.24, 0.1), (H + 0.15, 0.36, 0.08)):
        k.box(0, y, 0.55, W + e, t, 1.12 + e, shade(WOOD, 0.06))
    k.box(0, H - 0.12, 0.5, W, 0.1, 1.0, DARK)


def closet_doors(m, place, open=0.0, shake=0.0):
    k = Kit(m, place)
    for x in (-1, 1):
        w = W / 2 - 0.062
        q = k.sub(x * (W / 2 - 0.06), 0, 1.1, x * 1.95 * open + 0.02 * shake * x)
        q.box(-x * w / 2, 2.25, 0, w, 4.05, 0.09, shade(WOOD, 0.05))
        for side in (1, -1):
            for y, h in ((1.15, 1.55), (3.15, 1.75)):
                for s in (-1, 1):
                    q.box(-x * w / 2 + s * 0.42, y, 0.06 * side, 0.08, h, 0.06, shade(WOOD, 0.2))
                    q.box(-x * w / 2, y + s * h / 2, 0.06 * side, 0.92, 0.08, 0.06, shade(WOOD, 0.2))
                q.box(-x * w / 2, y, 0.055 * side, 0.6, h - 0.3, 0.05, shade(WOOD, -0.08))
        q.rod((-x * (w - 0.1), 1.95, 0.15), (-x * (w - 0.1), 2.4, 0.15), 0.035, GOLD, SHINY)
        for y in (1.95, 2.4):
            q.ball(-x * (w - 0.1), y, 0.11, 0.055, GOLD, SHINY, n=11, rows=8)
        if x > 0:
            q.box(-w, 2.25, 0.05, 0.1, 4.05, 0.05, shade(WOOD, 0.12))
        for y in (0.8, 3.7):
            q.rod((0, y - 0.13, 0.06), (0, y + 0.13, 0.06), 0.04, GOLD, SHINY)


def flip_sign(m, place, angle=0.0, wobble=0.0):
    """Табличка на осі: спереду «WC», на звороті «ЄТІ. НЕ ТУРБУВАТИ». angle обертає її в радіанах."""
    k = Kit(m, place, R=roll(wobble))
    for x in (-1, 1):  # тримач
        k.box(1.22 * x, 0, -0.12, 0.09, 0.3, 0.4, IRON)
        k.ball(1.22 * x, 0, 0.08, 0.075, GOLD, SHINY, n=13, rows=9)
    q = k.sub(0, 0, 0.06, R=tilt(angle))
    q.rod((-1.22, 0, 0), (1.22, 0, 0), 0.03, IRON, SHINY)
    q.soft(0, 0, 0, 2.3, 0.92, 0.1, GOLD, SHINY, e=0.16, n=33)
    q.soft(0, 0, 0.035, 2.16, 0.79, 0.07, BLUE, SHINY, e=0.16, n=33)
    q.label(0, 0.0, 0.085, 1.5, 0.62, "WC", BLUE)
    b = q.sub(0, 0, 0, R=tilt(pi))
    b.soft(0, 0, 0.035, 2.16, 0.79, 0.07, RED, SHINY, e=0.16, n=33)
    b.label(0, 0.14, 0.085, 1.3, 0.44, "ЄТІ", RED)
    b.label(0, -0.22, 0.085, 1.95, 0.26, "НЕ ТУРБУВАТИ", RED)
    for x in (-1, 1):
        for y in (-1, 1):
            q.ball(1.0 * x, 0.31 * y, 0.085, (0.035, 0.035, 0.015), "#c9ccd6", SHINY, n=9, rows=6)
            b.ball(1.0 * x, 0.31 * y, 0.085, (0.035, 0.035, 0.015), "#c9ccd6", SHINY, n=9, rows=6)


def paper_roll(m, place, turn=0.0, s=1.0, tail=0.0):
    """Рулон туалетного паперу котиться вбік і розмотує хвіст."""
    k = Kit(m, place, 0, s)
    R = tilt(pi / 2) @ rot(turn)
    k.turn(0, 0.26, -0.24, [0.1, 0.25, 0.26, 0.26, 0.25, 0.1], [0, 0, 0.02, 0.46, 0.48, 0.48], "#fffdf6", CLOTH, R=R, n=33)
    k.turn(0, 0.26, -0.245, [0.1, 0.1], [0, 0.49], "#c79a68", R=R, n=21)
    for i in range(5):
        k.path([((0.12 + 0.03 * i) * cos(a), 0.26 + (0.12 + 0.03 * i) * sin(a), 0.243) for a in np.linspace(0, 2 * pi, 25)], 0.005, "#d8d2c4", n=4)
    for i in range(6):
        a = turn + i * pi / 3
        k.ball(0.18 * cos(a), 0.26 + 0.18 * sin(a), 0.243, (0.022, 0.022, 0.004), "#bcd4e8", n=7, rows=5)
    if tail > 0.05:
        x = np.linspace(0, tail, 24)
        w = np.array([-0.23, 0.23])
        k.sheet(np.stack((np.repeat(-x[:, None], 2, 1), np.repeat((0.02 + 0.02 * np.sin(5 * x))[:, None], 2, 1), np.tile(w, (24, 1))), 2)[::-1], "#fffdf6", CLOTH)
        for i in range(int(tail / 0.4)):
            k.box(-0.4 * (i + 1), 0.045, 0, 0.012, 0.006, 0.44, "#cfc8ba")


# ---------- стіна з отворами ----------
def wall(k, x0, x1, h, holes, colour, dado, trim=CREAM, back=None):
    """Стіна вздовж x із передом на z=0; holes: [(x, ширина, висота)]."""
    edges = [x0]
    for x, w, hh in sorted(holes):
        edges += [x - w / 2, x + w / 2]
        k.box(x, (h + hh) / 2, -0.12, w, h - hh, 0.24, colour, PAPER)
    edges.append(x1)
    for a, b in zip(edges[::2], edges[1::2]):
        c, w = (a + b) / 2, b - a
        k.box(c, h / 2, -0.12, w, h, 0.24, colour, PAPER)
        for y, t, out, col in ((0.17, 0.34, 0.07, trim), (0.37, 0.07, 0.1, trim), (1.02, 1.25, 0.03, dado), (1.7, 0.12, 0.13, trim), (1.62, 0.07, 0.08, trim)):
            k.box(c, y, out / 2, w, t, out, col, CEILING)
        n = max(1, round(w / 1.2))
        for j in range(n):
            u = c + (j - (n - 1) / 2) * w / n
            k.box(u, 0.98, 0.05, w / n - 0.24, 0.94, 0.05, shade(dado, 0.1))
            k.box(u, 0.98, 0.075, w / n - 0.42, 0.74, 0.04, shade(dado, -0.05))
        k.solid(c, -0.12, w, 0.2, h, name="wall")
    for y, t, out in ((h - 0.07, 0.14, 0.26), (h - 0.2, 0.12, 0.17), (h - 0.32, 0.12, 0.09)):
        k.box((x0 + x1) / 2, y, out / 2, x1 - x0, t, out, trim, CEILING)


def hall(m):
    """Під'їздний коридор героя: п'ять дверей, гачки, взуття, картини, шафа."""
    k = Kit(m, HALL)
    h = 6.0
    places.ground(m, "boards", 27, 11, HALL + V(1, 0.0, 5.2))
    k.box(1, -0.06, -0.2, 27, 0.1, 0.8, WOOD)
    wall(k, -12, 14, h, [(BATH, 1.95, 3.6), (SEVEN, 1.95, 3.6), (CLOSET, 2.5, 4.4)], "#e2b98a", "#6f8f9a")
    for s, x in ((1, -12.1), (-1, 14.1)):
        k.box(x, h / 2, 5, 0.2, h, 11, shade("#e2b98a", -0.06), PAPER)
    k.box(1, h + 0.1, 5, 27, 0.2, 11, "#fff8e6", CEILING)
    # Двері: ті, що грають, тільки з одвірком.
    for x in (BATH, SEVEN):
        frame(m, HALL + V(x, 0, -0.08))
    for x, n, c in ((-2.6, "5", "#c98a4b"), (0.8, "6", "#7a6aa8")):
        P.door(m, HALL + V(x, 0, 0.06), colour=c)
        plate(m, HALL + V(x, 4.2, 0.08), text=n, w=0.8, colour=c)
    plate(m, HALL + V(BATH, 4.22, 0.1), text="ВАННА", w=2.0, h=0.66)
    plate(m, HALL + V(SEVEN, 4.2, 0.08), text="7", w=0.8, colour=RED)
    # Те, що робить коридор живим.
    P.rug(m, HALL + V(-5.2, 0.01, 2.3), w=5.5, d=2.0)
    P.rug(m, HALL + V(3.2, 0.01, 2.4), w=7.0, d=2.0)
    for x, w, hh, kind in ((-4.3, 0.9, 1.1, 1), (-0.9, 1.0, 0.8, 2), (2.5, 0.8, 1.0, 3), (6.4, 0.9, 1.2, 0)):
        k.box(x, 3.0, 0.05, w + 0.16, hh + 0.16, 0.08, GOLD, SHINY)
        k.box(x, 3.0, 0.08, w, hh, 0.06, ("#9cc7dd", "#e8c9a0", "#c9b8d8", "#a8d0b8")[kind])
        k.ball(x - 0.1, 2.9, 0.11, (0.26 * w, 0.24 * hh, 0.02), (GREEN, RED, TEAL, "#6f8fd0")[kind], n=17, rows=9)
        k.ball(x + 0.2 * w, 3.0 + 0.25 * hh, 0.11, (0.09, 0.09, 0.02), GOLD, n=13, rows=7)
        k.box(x, 3.0 - 0.38 * hh, 0.112, w * 0.92, 0.2 * hh, 0.015, shade(GREEN, -0.1))
    P.plant(m, HALL + V(-9.0, 0, 1.0))
    P.plant(m, HALL + V(12.2, 0, 1.1), s=1.1)
    for x in (-6.0, 0.6, 6.2):
        P.ceiling_lamp(m, HALL + V(x, h, 2.6))
    c = k.sub(6.45, 0, 0.45)  # лавка з взуттям
    c.box(0, 0.62, 0, 1.3, 0.1, 0.6, WOOD)
    for x in (-0.55, 0.55):
        c.box(x, 0.3, 0, 0.09, 0.6, 0.5, DARK)
    for i, col in enumerate((RED, BLUE, "#5a3a28", GREEN)):
        c.soft(-0.42 + 0.28 * i, 0.1, 0.05, 0.2, 0.18, 0.46, col, e=0.6, n=15, rows=9)
        c.box(-0.42 + 0.28 * i, 0.03, 0.05, 0.21, 0.05, 0.48, CREAM)
    u = k.sub(-8.0, 0, 0.55)  # підставка з парасолями
    u.turn(0, 0, 0, [0.001, 0.26, 0.3, 0.27, 0.32, 0.3], [0, 0, 0.35, 0.7, 0.95, 0.95], TEAL, SHINY)
    for i, col in enumerate((RED, GOLD, BLUE)):
        u.path([(0.1 * (i - 1), 0.3, 0), (0.22 * (i - 1), 1.55, 0.02 * i), (0.27 * (i - 1), 1.72, 0.02), (0.38 * (i - 1) + 0.05, 1.68, 0.02)], [0.09, 0.05, 0.03, 0.03], col, CLOTH, bend=True)
    P.clock(m, HALL + V(-0.9, 4.6, 0.08))
    closet_shell(m, HALL + V(CLOSET, 0, 0))
    privy(m, HALL + V(CLOSET, 0, -0.24))


def privy(m, place):
    """Вбиральня за шафою: сяйний кахель, полиця, папір, рідний унітаз."""
    k = Kit(m, place)
    w, d, h = 2.9, 3.4, 4.9
    k.box(0, 0.0, -d / 2, w, 0.12, d, "#cfe6e6", TILES)
    for i in range(7):
        for j in range(8):
            k.box(-w / 2 + w * (i + 0.5) / 7, 0.07, -d * (j + 0.5) / 8, w / 7 - 0.03, 0.03, d / 8 - 0.03, ("#e8f6f4", "#6fbdb8")[(i + j) % 2], SHINY)
    n, r = 7, 11
    for j in range(r):  # кахель на трьох стінах
        y, b = h * (j + 0.5) / r, h / r - 0.03
        c = lambda i: "#fff3c8" if j == 6 else ("#6cc6c4", "#7dd0cc", "#62bcbc")[(i * 5 + j * 3) % 3]
        for i in range(n):
            k.box(-w / 2 + w * (i + 0.5) / n, y, -d, w / n - 0.03, b, 0.05, c(i), GLOW)
        for i in range(8):
            for s in (-1, 1):
                k.box(s * w / 2, y, -d * (i + 0.5) / 8, 0.05, b, d / 8 - 0.03, c(i + 2), SHINY)
    for q in ((0, h / 2, -d - 0.05, w, h, 0.05), (-w / 2 - 0.05, h / 2, -d / 2, 0.05, h, d), (w / 2 + 0.05, h / 2, -d / 2, 0.05, h, d)):
        k.box(*q, "#b8ccc8", CEILING)
    k.box(0, h, -d / 2, w + 0.2, 0.1, d, "#fffbe8", GLOW)
    P.toilet(m, place + V(0, 0.09, -2.3), s=1.12)
    k.box(-0.95, 3.25, -d + 0.2, 0.8, 0.07, 0.36, WOOD)
    for i in range(3):
        k.turn(-1.2 + 0.25 * i, 3.29, -d + 0.2, [0.001, 0.09, 0.1, 0.05, 0.001], [0, 0, 0.2, 0.32, 0.36], (RED, GOLD, GREEN)[i], SHINY, n=15)
    k.rod((1.2, 1.55, -1.7), (1.4, 1.55, -1.7), 0.03, GOLD, SHINY)
    k.turn(1.18, 1.55, -1.85, [0.05, 0.16, 0.16, 0.05], [0, 0, 0.3, 0.3], "#ffffff", CLOTH, R=tilt(pi / 2), n=21)


# ---------- під'їзд ----------
def porch(m, place):
    """Вхід до під'їзду: цегляний портал, дашок, домофон, ліхтар, сходинка, оголошення."""
    k = Kit(m, place)
    for x in (-1, 1):
        k.box(1.45 * x, 2.1, -0.1, 0.75, 4.2, 0.7, "#b5654a")
        for j in range(12):
            for i in range(2):
                k.box(1.45 * x + (0.19 if (i + j) % 2 else -0.19), 0.18 + 0.35 * j, 0.26, 0.34, 0.31, 0.04, shade("#c4745a", 0.12 * ((i * 3 + j * 5) % 4) - 0.18))
    k.box(0, 4.05, -0.1, 3.65, 0.5, 0.72, "#b5654a")
    k.box(0, 4.42, 0.35, 4.1, 0.16, 1.7, "#4a5a6a", SHINY)
    for x in (-1.75, 1.75):
        k.rod((x, 3.7, 0.2), (x, 4.36, 1.05), 0.045, IRON, SHINY)
    for i in range(14):
        k.rod((-1.95 + 0.3 * i, 4.51, -0.45), (-1.95 + 0.3 * i, 4.51, 1.18), 0.035, "#5f7284", SHINY, 7)
    frame(m, place + V(0, 0.12, 0.02), colour="#e8dcc4")
    k.box(0, 0.06, 0.55, 3.3, 0.14, 1.7, "#a9a5a2")
    plate(m, place + V(0, 4.72, 1.2), text="ПІД'ЇЗД № 2", w=3.0, h=0.6)
    q = k.sub(1.45, 2.0, 0.3)  # домофон
    q.soft(0, 0, 0, 0.42, 0.7, 0.1, "#c9ccd6", SHINY, e=0.2)
    for i in range(9):
        q.ball(-0.1 + 0.1 * (i % 3), 0.02 - 0.1 * (i // 3), 0.055, (0.034, 0.034, 0.02), INK, SHINY, n=9, rows=6)
    q.box(0, 0.2, 0.055, 0.28, 0.14, 0.01, "#7af0a0", GLOW)
    n = k.sub(-1.45, 2.1, 0.29)
    n.box(0, 0, 0, 0.5, 0.66, 0.012, "#fffbe6", R=roll(0.05))
    for i in range(5):
        n.box(0, 0.12 - 0.09 * i, 0.01, 0.36 - 0.05 * (i % 2), 0.022, 0.006, "#6a7bb0", R=roll(0.05))
    n.ball(0, 0.27, 0.015, 0.03, RED, SHINY, n=9, rows=6)
    k.ball(0, 4.2, 0.55, (0.17, 0.17, 0.17), "#ffe9a8", GLOW, n=17, rows=11)


# ---------- передпокій і океан ----------
OUT = -0.3  # де починається вода


def ocean_gradient(k, z, x0=-34, x1=34, y0=-3, y1=26, hole=None, n=30, face=1):
    """Вода здалеку: синє полотно, світліше вгорі. hole лишає отвір дверей."""
    top, low = np.array([0x5c, 0xd0, 0xe6]), np.array([0x0c, 0x3c, 0x78])
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        u = max(0.0, ((a + b) / 2) / y1) ** 0.75
        c = "#%02x%02x%02x" % tuple(int(v) for v in low + (top - low) * u)
        spans = [(x0, x1)] if hole is None or a > hole[1] or b < 0.1 else [(x0, -hole[0]), (hole[0], x1)]
        for p, q in spans:
            k.box((p + q) / 2, (a + b) / 2, z, q - p, b - a + 0.01, 0.06, c, GLOW)


def coral(k, x, z, s, colour, seed):
    r = np.random.default_rng(seed)
    q = k.sub(x, -0.1, z, s=s)
    for i in range(7):
        a, h = r.uniform(0, 6.28), r.uniform(0.9, 2.0)
        p = [(0.1 * cos(a), 0, 0.1 * sin(a)), (0.3 * cos(a), 0.45 * h, 0.3 * sin(a)), (0.62 * cos(a + 0.3), h, 0.62 * sin(a + 0.3))]
        q.path(p, [0.13, 0.1, 0.07], colour, bend=True)
        q.ball(*p[2], 0.11, shade(colour, 0.35), n=11, rows=8)
        q.path([p[1], (0.62 * cos(a - 0.7), 0.75 * h, 0.62 * sin(a - 0.7))], [0.08, 0.055], colour)
        q.ball(0.62 * cos(a - 0.7), 0.75 * h, 0.62 * sin(a - 0.7), 0.085, shade(colour, 0.35), n=9, rows=6)


def ocean(m):
    k = Kit(m, HOME)
    x, z = np.meshgrid(np.linspace(-34, 34, 60), np.linspace(-38, OUT, 40))
    y = -0.35 + 0.16 * np.sin(1.1 * x + 0.6 * np.sin(z)) + 0.1 * np.sin(1.7 * z) - 0.35 * np.exp(-((z - OUT) ** 2) / 3)
    k.sheet(np.stack((x, y, z), 2)[::-1], "#ecd9a0")
    ocean_gradient(k, -38)
    ocean_gradient(k, OUT - 0.03, hole=(1.0, 3.72))
    k.box(0, -0.42, OUT - 0.06, 2.5, 0.84, 0.1, "#17508c", GLOW)
    for i, (x, z, s) in enumerate(((-3.0, -6.2, 1.0), (3.4, -7.4, 1.1), (-1.9, -1.5, 0.6), (2.0, -1.4, 0.7))):
        coral(k, x, z, s, ("#f0647a", "#f29a3a", "#f2c84a", "#c86ad8")[i], 40 + i)
    for s in (-1, 1):
        k.box(34 * s, 11, -19, 0.1, 30, 38, "#1f6ea0", GLOW)
    k.box(0, 24, -19, 68, 0.1, 38, "#7fe0ee", GLOW)
    r = np.random.default_rng(8)
    for i in range(26):
        x, z = r.uniform(-15, 15), r.uniform(-24, -3.5)
        if abs(x) < 3.2 and z > -9:
            x += 5 * np.sign(x + 0.01)
        kind = i % 3
        if kind == 0:
            coral(k, x, z, r.uniform(0.7, 1.3), ("#f0647a", "#f29a3a", "#c86ad8", "#f2c84a")[i % 4], i)
        elif kind == 1:
            P.rock(m, HOME + V(x, -0.6, z), r.uniform(0.6, 1.4), 0.7, seed=i)
        else:
            for j in range(7):
                a, h = r.uniform(-0.5, 0.5), r.uniform(1.6, 3.6)
                u = np.linspace(0, 1, 6)
                k.path(np.stack((x + a + 0.22 * np.sin(5 * u + j), -0.3 + h * u, z + 0.4 * r.uniform(-1, 1) + 0 * u), 1), 0.11 * (1 - 0.85 * u), ("#3f9a5a", "#5fb86a", "#2f8a6a")[j % 3], bend=True)
    for i, (x, z) in enumerate(((-2.2, -3.1), (2.5, -4.6), (4.2, -2.8))):  # морські зірки
        for j in range(5):
            a = j * 2 * pi / 5 + i
            k.path([(x, -0.12, z), (x + 0.42 * cos(a), -0.2, z + 0.42 * sin(a))], [0.13, 0.05], "#f0803a")
    for i in range(5):  # промені згори
        k.path([(-12 + 6 * i, 23, -30), (-15 + 6 * i, 3, -31)], [0.5, 1.1], "#5cc2da", GLOW, n=9)


def vestibule(m):
    """Передпокій собаки: стіна з отвором, вішак, миска, килимок."""
    k = Kit(m, HOME)
    h = 5.6
    places.ground(m, "boards", 13, 12, HOME + V(0, 0, 5.8))
    wall(k, -6.4, 6.4, h, [(0, 1.95, 3.6)], "#cfe0c4", "#c98f6b")
    for x in (-6.5, 6.5):
        k.box(x, h / 2, 5.5, 0.2, h, 11.2, "#c2d4b6", PAPER)
    k.box(0, h / 2, 11.4, 13, h, 0.2, "#f2d9a4", GLOW)
    P.sofa(m, HOME + V(0.4, 0, 10.2), pi)
    P.floor_lamp(m, HOME + V(-2.4, 0, 10.2))
    P.picture(m, HOME + V(0.4, 3.0, 11.28), pi)
    k.box(0, h + 0.1, 5.5, 13, 0.2, 11.4, "#fff8e6", CEILING)
    frame(m, HOME + V(0, 0, -0.1))
    P.rug(m, HOME + V(0, 0.01, 1.9), w=2.6, d=1.5)
    P.wardrobe(m, HOME + V(-4.6, 0, 0.75))
    P.plant(m, HOME + V(5.3, 0, 0.8))
    P.ceiling_lamp(m, HOME + V(0, h, 2.4))
    P.picture(m, HOME + V(-2.35, 2.9, 0.04))
    c = k.sub(2.55, 0, 0.0)  # вішак із повідцем
    c.box(0, 2.95, 0.05, 1.7, 0.22, 0.08, WOOD)
    for i in range(4):
        x = -0.63 + 0.42 * i
        c.path([(x, 2.95, 0.08), (x, 2.93, 0.26), (x, 3.04, 0.3)], 0.03, GOLD, SHINY, bend=True)
    c.soft(-0.63, 2.2, 0.2, 0.6, 1.45, 0.22, RED, CLOTH, e=0.5)
    c.path([(0.21, 2.95, 0.28), (0.1, 2.1, 0.26), (0.36, 1.7, 0.26), (0.5, 2.2, 0.26), (0.24, 2.95, 0.3)], 0.03, BLUE, CLOTH, bend=True)
    c.ball(0.63, 2.78, 0.26, (0.24, 0.14, 0.24), GOLD, CLOTH)
    c.turn(0.63, 2.72, 0.26, [0.36, 0.38, 0.36], [0, 0.02, 0.04], GOLD, CLOTH)
    b = k.sub(2.4, 0, 1.0)  # миски
    for x, col in ((-0.35, RED), (0.4, BLUE)):
        b.turn(x, 0, 0, [0.001, 0.32, 0.27, 0.24, 0.001], [0, 0, 0.2, 0.2, 0.12], col, SHINY)
    for i in range(12):
        b.ball(-0.35 + 0.13 * cos(2.4 * i), 0.18, 0.13 * sin(2.4 * i), 0.05, "#8a5a36", n=8, rows=6)


def water_edge(m, t):
    """Край води в дверях: жива світла облямівка, відблиски й бульбашки, крапле на поріг."""
    k = Kit(m, HOME + V(0, 0.05, OUT + 0.1))
    for s in (-1, 1):
        y = np.linspace(0, 3.55, 25)
        k.path(np.stack((s * (0.8 - 0.035 * np.sin(4 * y + 5 * t * s)), y, 0.02 * np.sin(6 * y + 4 * t)), 1), 0.035, "#c9f6ff", GLOW, n=7)
    x = np.linspace(-0.8, 0.8, 15)
    k.path(np.stack((x, 3.5 + 0.03 * np.sin(8 * x + 5 * t), 0 * x), 1), 0.035, "#c9f6ff", GLOW, n=7)
    for i in range(3):
        y0 = 0.7 + 0.95 * i + 0.1 * sin(t + i)
        k.path([(-0.62 + 0.25 * i, y0, 0), (-0.38 + 0.25 * i, y0 + 0.42, 0.0)], [0.012, 0.022], "#ffffff", GLOW, n=6)
    for i in range(5):
        u = (0.9 * t + 0.37 * i) % 1
        k.ball(-0.6 + 0.3 * i, 0.1 + 0.5 * u - 0.6 * u * u, 0.12 + 0.6 * u, (0.03, 0.04, 0.03), "#8fe0f4", SHINY, n=9, rows=6)


def world(m):
    places.mountains(m, SNOW)
    frame(m, SNOW + V(-1.5, 0.05, -0.9), colour="#d8b48a")
    hall(m)
    real, paper = (P.fridge, places._paper)  # на місці звичайного холодильника з малюнками стоїть космічний
    P.fridge, places._paper = lambda *a, **k: None, lambda k, x, *a, **q: None if x > 4.4 else paper(k, x, *a, **q)
    try:
        places.kitchen(m, KITCHEN)
    finally:
        P.fridge, places._paper = real, paper
    real, P.bench = P.bench, lambda *a, **k: None  # лавка стояла б просто перед під'їздом
    try:
        places.street(m, STREET)
    finally:
        P.bench = real
    porch(m, STREET + V(-3.2, 0, -4.6))
    # У будинку справжній отвір дверей: дві стіни обабіч замість суцільного куба.
    door, split = STREET[0] - 3.2, []
    for name, o, yaw, w, d, h in m.solids:
        if name == "building" and abs(yaw) < 0.01 and o[0] - w < door < o[0] + w and abs(o[2] + d - STREET[2] + 4.5) < 1.5:
            for a, b in ((o[0] - w, door - 0.85), (door + 0.85, o[0] + w)):
                split.append((name, V((a + b) / 2, o[1], o[2]), yaw, (b - a) / 2, d, h))
        else:
            split.append((name, o, yaw, w, d, h))
    m.solids[:] = split
    places.pirate_ship(m, SHIP)
    frame(m, SHIP + V(-0.3, 0, -1.9), colour="#e8dcc4")
    vestibule(m)
    ocean(m)
