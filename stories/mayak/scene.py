"""«Швидка іскра / Справжній маяк»: два плани одночасно. Верх - 0..16 с сцени, низ - 16..32 с тієї самої сцени.

Рендериться одна сцена з двома лініями; tools/film.py складає кадр f (верх) і f + SPLIT (низ) в один вертикальний.
"""
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props as P
from engine.animation import Route, mood, sit, steps
from engine.camera import Shot, project
from engine.characters import load, measure, pose
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.effects.weather import weather
from engine.kit import CLOTH, GLASS, GLOW, PLANKS, SHINY, WATER, Kit, shade
from engine.lighting import SUNS
from engine.moves import act
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
LEN = 16.0
SPLIT = round(LEN * 30)                                      # на стільки кадрів низ відстає від верху
A, B = V(0, 0, 0), V(400, 0, 0)
SUNS["cold"] = ((-0.4, 0.7, 0.6), 0.0, 0.7)
CREAM, GOLD, RED, INK, STEEL, WOOD, DARKWOOD, BRASS = "#fff3d6", "#f0b92e", "#d23a2e", "#2b2733", "#a9adba", "#b9804a", "#7a4a2c", "#d9a441"
STONE = "#8d8c9c"

# ---------- персонажі ----------
marko = load({"name": "Марко", "body": dict(torso=0.28, upperArm=0.21, foreArm=0.205, thigh=0.25, shin=0.24, headR=0.215, torsoW=1.0),
              "head": dict(shape="egg", skin="#f2c9a2", hair=dict(style="spiky", color="#3a2a30")), "face": dict(eyes="oval", brows="brush", browColor="#2e2430", blush=1.0),
              "clothes": dict(top=dict(type="hoodie", color="#2f6fdc"), bottom=dict(type="trousers", color="#2c3042"), shoes=dict(type="sneakers", color="#e9edf5")), "accessories": []})
grey = load({"name": "Сірий піджак", "body": dict(torso=0.3, upperArm=0.22, foreArm=0.215, thigh=0.27, shin=0.26, headR=0.2, torsoW=1.02),
             "head": dict(shape="egg", skin="#e9c3a0", hair=dict(style="short", color="#4a4650")), "face": dict(eyes="oval", brows="thin", browColor="#4a4650"),
             "clothes": dict(top=dict(type="jacket", color="#c9ced8"), bottom=dict(type="trousers", color="#8d93a3"), shoes=dict(type="shoes", color="#33343f")),
             "accessories": [dict(type="tie", color="#59627a")]})
vira = load({"name": "Віра", "body": dict(torso=0.27, upperArm=0.205, foreArm=0.2, thigh=0.24, shin=0.23, headR=0.21, torsoW=0.96),
             "head": dict(shape="egg", skin="#f4cda8", hair=dict(style="bob", color="#7a3f22")), "face": dict(eyes="oval", brows="thin", browColor="#5a2f1c", blush=1.4),
             "clothes": dict(top=dict(type="hoodie", color="#d9a127"), bottom=dict(type="trousers", color="#4a5a3c"), shoes=dict(type="sneakers", color="#8a4b2c")), "accessories": []})


def way(t, *rows):
    """Точка або число, що плавно переходить між ключами (час, значення)."""
    out = np.asarray(rows[0][1], float)
    for (a, _), (b, q) in zip(rows, rows[1:]):
        if t > a:
            out = lerp(out, np.asarray(q, float), ease(a, b, t)) if t < b else np.asarray(q, float)
    return out


# ---------- час ----------
CLICK = 0.42                                                 # верх: клац ліхтарика
DEAD = 7.75                                                  # верх: батарейка сіла
SLIP, SMASH = 0.3, 0.72                                      # низ: ліхтар вислизнув, розбився
CORE = 9.55                                                  # низ: ядро маяка ввімкнулось
CUTS = (3.0, 7.0, 11.0)


def battery(t):
    """Заряд 0..1 для значка."""
    return float(way(t, (0, 1.0), (1.2, 0.95), (3.0, 0.7), (5.0, 0.32), (6.8, 0.08), (DEAD, 0.0)))


def torch(t):
    """Яскравість ліхтарика: спалах, рівне світло, мерехтіння, темрява."""
    if t < CLICK or t >= DEAD:
        return 0.0
    k = 1.0 + 1.3 * np.exp(-5 * (t - CLICK))
    k *= float(way(t, (2.4, 1.0), (3.2, 0.8), (5.0, 0.5), (6.8, 0.26), (DEAD, 0.2)))
    if t > 3.4:
        n = sin(31 * t) + sin(47.3 * t + 1) + sin(12.7 * t + 2)
        k *= 1 - (0.25 + 0.5 * ease(3.4, 6.8, t)) * (n > 0.9)
    return k


# ---------- новий реквізит ----------
def briefcase(m, place, yaw=0.0, s=1.0, colour="#5b3a29"):
    """Діловий портфель, висить з руки (місце - ручка)."""
    k = Kit(m, place, yaw, s)
    k.path([(-0.15, -0.13, 0), (-0.13, 0, 0), (0.13, 0, 0), (0.15, -0.13, 0)], 0.028, INK, SHINY, bend=True, n=11)
    k.soft(0, -0.43, 0, 0.98, 0.62, 0.25, colour, SHINY, e=0.16, n=33, rows=17)
    k.soft(0, -0.3, 0.02, 1.0, 0.36, 0.27, shade(colour, 0.1), SHINY, e=0.14, n=27, rows=13)
    k.box(0, -0.48, 0.0, 1.0, 0.02, 0.29, shade(colour, -0.35))
    for x in (-0.28, 0.28):
        k.box(x, -0.44, 0.145, 0.13, 0.15, 0.03, GOLD, SHINY)
        k.ball(x, -0.47, 0.165, 0.022, INK, SHINY, n=9, rows=7)
        k.can(x * 0.54, -0.14, 0, 0.05, 0.05, GOLD, SHINY, n=13)
    for x in (-0.45, 0.45):
        for y in (-0.17, -0.7):
            k.ball(x, y, 0.09, (0.06, 0.05, 0.07), shade(colour, -0.25), SHINY, n=11, rows=8)
    for i in range(12):
        k.box(-0.42 + 0.076 * i, -0.68, 0.128, 0.04, 0.012, 0.008, CREAM)


def torch_light(m, place, R, on=1.0, s=1.0):
    """Кишеньковий ліхтарик, світить уздовж +X; without on - порожній корпус."""
    k = Kit(m, place, s=s, R=R)
    q = roll(-pi / 2)
    k.turn(0, 0, 0, [0.001, 0.085, 0.095, 0.095, 0.085, 0.085, 0.15, 0.19, 0.19, 0.165], [-0.42, -0.42, -0.4, -0.3, -0.29, 0.16, 0.28, 0.31, 0.44, 0.44], "#e8492f", SHINY, R=q, n=29)
    for i in range(8):
        k.turn(-0.22 + 0.042 * i, 0, 0, [0.085, 0.096, 0.085], [0, 0.014, 0.028], INK, R=q, n=21)
    for i in range(12):
        a = i * pi / 6
        k.box(0.38, 0.19 * cos(a), 0.19 * sin(a), 0.11, 0.016, 0.026, "#f4f1e6", R=tilt(a))
    k.turn(0.425, 0, 0, [0.165, 0.1, 0.001], [0, 0.014, 0.024], "#fff2b8" if on > 0.05 else "#5c6478", GLOW if on > 0.05 else SHINY, R=q, n=25)
    k.soft(0.12, 0.11, 0, 0.12, 0.045, 0.06, GOLD, SHINY, e=0.5, n=13, rows=7)
    k.path([(-0.42, 0, 0), (-0.52, -0.07, 0), (-0.47, -0.27, 0.02), (-0.38, -0.13, 0), (-0.42, 0, 0)], 0.013, CREAM, n=6, bend=True)


def cell(m, place, R=None, s=1.0):
    """Сіла батарейка."""
    k = Kit(m, place, s=s, R=R)
    k.can(0, 0, 0, 0.085, 0.3, "#3d4356", SHINY, n=21)
    k.can(0, 0.3, 0, 0.086, 0.09, BRASS, SHINY, n=21)
    k.can(0, 0.39, 0, 0.034, 0.03, STEEL, SHINY, n=13)
    k.can(0, 0.04, 0, 0.088, 0.03, RED, SHINY, n=21)
    k.can(0, -0.012, 0, 0.06, 0.014, STEEL, SHINY, n=21)
    for y in (0.1, 0.27):
        k.turn(0, y, 0, [0.086, 0.09, 0.086], [0, 0.007, 0.014], CREAM, SHINY, n=25)
    for i in range(8):                                        # індикатор заряду: усі поділки порожні
        k.box(0.087 * sin(0.3 * (i - 3.5)), 0.185, 0.087 * cos(0.3 * (i - 3.5)), 0.018, 0.09, 0.008, "#23262f", R=rot(0.3 * (i - 3.5)))
    k.box(0, 0.325, 0.088, 0.05, 0.014, 0.008, INK)
    k.box(0, 0.325, 0.088, 0.014, 0.05, 0.008, INK)


def shards(place):
    """Частини старого ліхтаря: (намалювати, місце в цілому ліхтарі, куди відлетить, обертів)."""
    g = np.random.default_rng(6)
    out = []

    def ring(k):
        k.path([(0.075 * sin(u), 0.02 + 0.075 * cos(u), 0) for u in np.linspace(0, 2 * pi, 17)], 0.018, BRASS, SHINY, n=8)

    def cap(k):
        k.turn(0, 0, 0, [0.2, 0.23, 0.17, 0.08, 0.05, 0.001], [0, 0.02, 0.1, 0.17, 0.24, 0.25], BRASS, SHINY, n=21)
        for i in range(8):
            k.ball(0.215 * cos(i * pi / 4), 0.035, 0.215 * sin(i * pi / 4), 0.018, shade(BRASS, -0.3), SHINY, n=9, rows=6)

    def base(k):
        k.turn(0, 0, 0, [0.001, 0.22, 0.24, 0.19, 0.19, 0.001], [0, 0, 0.05, 0.09, 0.13, 0.13], BRASS, SHINY, n=21)
        k.can(0, 0.13, 0, 0.055, 0.09, CREAM, n=17)
        k.rod((0, 0.22, 0), (0.008, 0.25, 0), 0.007, INK, n=6)
        k.turn(0, 0.055, 0, [0.232, 0.24, 0.232], [0, 0.01, 0.02], "#8a5a2a", SHINY, n=25)

    def bar(k):
        k.rod((0, 0, 0), (0, 0.42, 0), 0.018, BRASS, SHINY, n=8)

    def glass(k):
        k.sheet([[(-0.07, 0, 0), (0.07, 0.0, 0.015)], [(-0.05, 0.19, 0.01), (0.075, 0.13, 0.02)]], "#bfe6f4", SHINY)

    out.append((ring, V(0, 0.8, 0), V(0.75, 0.04, 0.35), 3))
    out.append((cap, V(0, 0.55, 0), V(-0.62, 0.02, 0.42), 2))
    out.append((base, V(0, 0, 0), V(0.42, 0.0, -0.3), 1))
    for i in range(4):
        a = pi / 4 + i * pi / 2
        out.append((bar, V(0.17 * cos(a), 0.12, 0.17 * sin(a)), V(1.0 * cos(a + 0.4), 0.03, 0.7 * sin(a + 0.4)), 3))
    for i in range(18):
        a = 2.399 * i
        r = 0.35 + 0.95 * g.random()
        out.append((glass, V(0.17 * cos(a), 0.14 + 0.2 * (i % 2), 0.17 * sin(a)), V(r * cos(a), 0.02, 0.75 * r * sin(a)), 2 + 3 * g.random()))
    return out


PARTS = shards(None)


def old_lantern(m, place, broken=0.0, s=1.0):
    """Старий ліхтар; broken - секунди після удару, 0 - цілий. Місце - низ ліхтаря."""
    for i, (draw, home, away, spin) in enumerate(PARTS):
        if broken <= 0:
            draw(Kit(m, V(*place) + home * s, s=s, R=rot(2.399 * i) if i > 6 else None))
            continue
        life = 0.34 + 0.05 * (i % 5)
        u = min(1.0, broken / life)
        p = lerp(home, away * 1.25, 1 - (1 - u) ** 1.6) + V(0, (0.55 + 0.1 * (i % 4)) * 4 * u * (1 - u), 0)
        p[1] = max(p[1], away[1])
        lie = tilt(pi / 2 * 0.92) if i > 2 else roll(1.2 * (i - 1))
        R = rot(1.7 * i) @ tilt(spin * 2 * pi * u) if u < 1 else rot(1.7 * i) @ lie
        draw(Kit(m, V(*place) * V(1, 0, 1) + p * s, s=s, R=R))


# ---------- скелі ----------
def crag(k, x, y, z, w, h, d, colour=STONE, seed=0, yaw=0.0):
    """Гранована кам'яна брила, повні розміри."""
    g = np.random.default_rng(seed)
    n, r = 23, 15
    u, v = np.meshgrid(np.linspace(0, 2 * pi, n), np.linspace(-pi / 2, pi / 2, r))
    p = np.stack((np.cos(v) * np.cos(u), np.sin(v), np.cos(v) * np.sin(u)), 2)
    R = np.full(p.shape[:2], 9.0)
    axes = [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1), V(0, 0, -1)]
    for c in axes + [q / np.linalg.norm(q) for q in g.normal(size=(9, 3))]:
        a = p @ (c + (g.normal(size=3) * 0.1 if abs(c[1]) < 0.9 else 0))
        R = np.where(a > 1e-3, np.minimum(R, (0.5 if np.count_nonzero(c) == 1 else g.uniform(0.56, 0.68)) / np.maximum(a, 1e-3)), R)
    q = p * R[..., None] * V(w, h, d)
    k.sub(x, y, z, yaw).sheet(q[::-1], colour, 80)


def cliff(m):
    """Верх: плато ліворуч і вузька полиця над прірвою."""
    k = Kit(m, A)
    g = np.random.default_rng(2)
    for i in range(6):                                        # стіна плато, шарами вниз
        for j in range(4):
            w = 2.7 + 0.5 * g.random()
            crag(k, -4.1 - 2.5 * j + 0.5 * (i % 2) - 0.2 * i, -0.75 - 1.5 * i, -1.2 + 0.35 * g.random() - 0.1 * i, w, 1.56, 4.2, shade(STONE, 0.1 * g.random() - 0.1 - 0.03 * i), 10 * i + j, 0.05 * g.normal())
    for j, (x, w, h) in enumerate(((-2.1, 2.3, 1.15), (-0.5, 1.9, 0.9), (0.85, 1.6, 0.66), (1.75, 0.95, 0.42))):   # полиця тоншає до краю
        crag(k, x, -h / 2, -0.15, w, h, 1.75 - 0.18 * j, shade(STONE, 0.05 * (j % 2)), 70 + j)
        crag(k, x - 0.4, -h - 0.3, -0.45, 0.75 * w, 0.7, 1.0, shade(STONE, -0.16), 80 + j)
    for i in range(70):                                       # камінці й трава на плато
        x = -7 + 8.6 * g.random()
        z = -0.75 + 0.3 * g.random() if x > -2.9 else -2.4 + 2.4 * g.random()
        k.soft(x, 0.03, z, 0.09 + 0.12 * g.random(), 0.09, 0.1, shade(STONE, 0.15 * g.random()), e=0.7, n=9, rows=6, R=rot(3 * g.random()))
    for i in range(16):
        x = -7.2 + 4.0 * g.random()
        for a in range(5):
            z = -1.6 - 1.2 * g.random()
            k.turn(x + 0.05 * a, 0, z, [0.02, 0.001], [0, 0.3 + 0.15 * g.random()], "#4f6a5a", R=rot(a) @ tilt(0.35), n=5)
    sea(k, -9.0)
    for i in range(7):                                        # далекі скелі у воді
        crag(k, -34 + 11 * i, -7.2, -46 - 5 * (i % 3), 5 + 2 * (i % 2), 5 + 4 * g.random(), 4, "#5e627a", 200 + i)
    P.fence(m, k.at(-6.6, 0, -2.3), w=4.6)
    board = k.sub(-3.35, 0, -1.35, 0.25)
    board.rod((0, 0, 0), (0, 1.35, 0), 0.055, DARKWOOD)
    board.box(0, 1.15, 0.05, 1.05, 0.5, 0.06, WOOD)
    board.label(0, 1.15, 0.09, 0.95, 0.4, "!", WOOD)


def sea(k, y):
    n = 40
    x, z = np.meshgrid(np.linspace(-240, 240, n), np.linspace(-330, 8, n))
    k.m.add(np.stack((x + k.o[0], 0 * x + y, z), 2), WATER, places.ink("#2f6f9f") if hasattr(places, "ink") else 0, n=np.broadcast_to(V(0, 1, 0), (n, n, 3)), closed=False)


TW = B + V(1.75, 0, -5.4)                                     # вісь вежі
SP = B + V(0.25, 0.13, 0.75)                                  # де лежить іскра
ROCK = B + V(-1.05, 0.62, 0.15)                               # камінь, на якому сидить герой


def cape(m):
    """Низ: кам'янистий мис серед моря."""
    k = Kit(m, B)
    fall = lambda x, z: 0.0 - 0.45 * np.maximum(0, np.hypot((x - B[0]) * 0.8, z + 1.5) - 8.8) ** 1.25
    places.ground(m, "dirt", 40, 36, k.at(0, 0, -2), fall, step=0.8)
    sea(k, -1.5)
    g = np.random.default_rng(9)
    for i in range(34):                                       # обідок мису з брил
        a = i * 2 * pi / 34
        r = 9.0 + 1.2 * g.random()
        x, z = 1.22 * r * cos(a), -1.5 + r * sin(a)
        if z > 5.5:
            continue
        s = 1.0 + 1.1 * g.random()
        crag(k, x, -0.25, z, 1.5 * s, 0.9 * s, 1.3 * s, shade(STONE, 0.12 * g.random() - 0.12), 300 + i, 3 * g.random())
    for i in range(90):
        a, r = 2.399 * i, 0.85 * i**0.5
        x, z = 0.4 + r * cos(a), -1.6 + 0.9 * r * sin(a)
        if np.hypot(x - 1.75, z + 5.4) < 2.7:
            continue
        s = 0.1 + 0.2 * g.random()
        crag(k, x, 0.03, z, s, 0.55 * s, 0.8 * s, shade(STONE, 0.2 * g.random() - 0.1), 400 + i, 3 * g.random())
    for i in range(26):
        x, z = g.uniform(-8, 9), g.uniform(-8.5, -2.6)
        if np.hypot(x - 1.75, z + 5.4) > 2.8:
            for a in range(6):
                k.turn(x + 0.06 * a, 0, z, [0.022, 0.001], [0, 0.3 + 0.2 * g.random()], "#5f7f5a", R=rot(a) @ tilt(0.35), n=5)
    for i in range(290):                                      # черепашки, галька, уламки дерева
        a, d = 2.399 * i + 1, 1.2 + 0.46 * i**0.5
        x, z = 0.4 + d * cos(a), -0.4 + 0.75 * d * sin(a)
        if np.hypot(x - 1.75, z + 5.4) < 2.7:
            continue
        if i % 3 == 0:
            k.turn(x, 0.02, z, [0.075, 0.05, 0.001], [0, 0.03, 0.045], (CREAM, "#e8b9a0", "#c9d3e2")[i // 3 % 3], n=9)
            for j in range(3):
                k.rod((x - 0.03 + 0.03 * j, 0.05, z - 0.03), (x - 0.045 + 0.045 * j, 0.03, z + 0.06), 0.006, "#a8755c", n=5)
        else:
            k.soft(x, 0.025, z, 0.09 + 0.07 * g.random(), 0.05, 0.08, shade(STONE, 0.3 * g.random() - 0.1), e=0.7, n=9, rows=6, R=rot(3 * g.random()))
    for x, z, a in ((-4.1, 1.6, 0.4), (4.6, 1.2, -0.5), (3.6, -1.6, 0.9)):
        k.rod((x - 0.6 * cos(a), 0.06, z - 0.6 * sin(a)), (x + 0.6 * cos(a), 0.09, z + 0.6 * sin(a)), 0.055, WOOD, PLANKS, n=9)
        k.rod((x, 0.08, z), (x + 0.25, 0.3, z - 0.15), 0.03, DARKWOOD, n=7)
    crag(k, ROCK[0] - B[0], 0.3, ROCK[2], 1.15, 0.64, 0.95, shade(STONE, 0.08), 77)
    crag(k, -6.2, 0.35, -7.0, 2.6, 0.9, 1.7, shade(STONE, -0.05), 78)       # виступ, де стоїть сірий піджак
    for i in range(9):                                        # далекий берег із хатами
        x = -88 + 22 * i
        crag(k, x, -1.0, -120 - 9 * (i % 2), 30, 7 + 5 * g.random(), 12, "#4f5a78", 500 + i)
        for j in range(3):
            h = k.sub(x - 6 + 6 * j + g.random(), 2.4 + 1.3 * (i % 2), -112 - 9 * (i % 2))
            h.box(0, 0.8, 0, 2.2, 1.6, 1.6, CREAM)
            h.box(0, 1.9, 0, 2.5, 0.8, 1.9, RED)
            h.box(0, 0.8, 0.85, 0.7, 0.8, 0.1, "#ffcf6a", GLOW)
    for x, z, c in ((-27, -40, RED), (-30, -62, "#2f8f8a"), (24, -58, GOLD)):
        places.boat(Kit(m, B + V(x, -1.6, z), 0.3, 1.5), c, sail=True)


# ---------- маяк ----------
COURSES, HIGH = 12, 0.6


def radius(y):
    return 1.95 - 0.085 * y


def course_time(i):
    """Коли кладеться ряд каменю."""
    return 3.25 + 0.75 * i if i < 5 else 6.95 + 0.33 * (i - 5)


def built(t):
    """Висота готової вежі."""
    return HIGH * sum(float(ease(course_time(i) + 0.15, course_time(i) + 0.75, t)) for i in range(COURSES))


def lighthouse(m, t):
    k = Kit(m, TW)
    for i in range(COURSES):
        c0 = course_time(i)
        if t < c0:
            break
        n = 14
        r = radius(HIGH * (i + 0.5))
        for j in range(n):
            u = ease(c0 + 0.03 * ((5 * j) % n), c0 + 0.38 + 0.03 * ((5 * j) % n), t)
            if u <= 0:
                continue
            a = (j + 0.5 * (i % 2)) * 2 * pi / n
            far = 1 + 1.9 * (1 - u)
            y = HIGH * (i + 0.5) + (1 - u) * (0.9 if i > 4 else 0.35) * (1 + 0.6 * ((3 * j) % 4))
            colour = shade(CREAM if (i // 2) % 2 == 0 else "#c8402f", 0.05 * ((j * 7 + i) % 3) - 0.08)
            k.box(r * far * sin(a), y, r * far * cos(a), 2 * pi * r / n * 0.985, HIGH * 0.965, 0.42, colour, R=rot(a) @ tilt(2.2 * (1 - u)) @ roll(1.1 * (1 - u) * (-1) ** j))
    # двері й віконця
    lit = GLOW if t > CORE else SHINY
    pane = "#ffd57a" if t > CORE else "#5f6f94"
    d = ease(6.2, 6.7, t)
    if d > 0:
        q = k.sub(0, 0, radius(0.8) + 0.12)
        q.box(0, 0.78 * d, 0.06, 1.0, 1.56 * d, 0.2, DARKWOOD)
        q.box(0, 0.74 * d, 0.14, 0.78, 1.4 * d, 0.12, WOOD, PLANKS)
        q.ball(0.26, 0.72 * d, 0.24, 0.05, GOLD, SHINY, n=11, rows=8)
    for i in (4, 7, 10):
        s = ease(course_time(i) + 0.75, course_time(i) + 1.0, t)
        if s > 0:
            y = HIGH * i + 0.15
            q = k.sub(0, y, radius(y) + 0.18, s=float(s))
            q.box(0, 0, 0.02, 0.62, 0.82, 0.14, shade(CREAM, -0.3))
            q.box(0, 0, 0.07, 0.44, 0.64, 0.1, pane, lit)
            q.box(0, 0, 0.125, 0.045, 0.64, 0.03, DARKWOOD)
            q.box(0, 0, 0.125, 0.44, 0.045, 0.03, DARKWOOD)
    # ліхтарна кімната
    s = float(ease(course_time(COURSES - 1) + 0.35, course_time(COURSES - 1) + 0.75, t)) if t > course_time(COURSES - 1) else 0
    if s > 0:
        q = k.sub(0, HIGH * COURSES, 0, s=s)
        q.turn(0, 0, 0, [0.001, 1.5, 1.62, 1.62, 0.001], [0, 0, 0.08, 0.2, 0.2], "#4a5068", SHINY, n=37)
        for j in range(16):
            a = j * pi / 8
            q.rod((1.5 * sin(a), 0.2, 1.5 * cos(a)), (1.5 * sin(a), 0.75, 1.5 * cos(a)), 0.028, "#4a5068", SHINY, n=7)
        for y in (0.5, 0.76):
            q.path([(1.5 * sin(a), y, 1.5 * cos(a)) for a in np.linspace(0, 2 * pi, 33)], 0.032, "#4a5068", SHINY, n=8)
        q.can(0, 0.2, 0, 0.92, 0.22, CREAM, n=33)
        for j in range(8):
            a = (j + 0.5) * pi / 4
            q.rod((0.86 * sin(a), 0.4, 0.86 * cos(a)), (0.86 * sin(a), 1.62, 0.86 * cos(a)), 0.045, BRASS, SHINY, n=9)
        q.turn(0, 1.6, 0, [1.05, 1.12, 0.95, 0.5, 0.14, 0.12, 0.001], [0, 0.08, 0.3, 0.72, 0.92, 1.05, 1.1], "#c8402f", SHINY, n=37)
        q.ball(0, 2.75, 0, 0.13, GOLD, SHINY)
        q.can(0, 0.42, 0, 0.3, 0.12, BRASS, SHINY, n=25)


def core_place(t):
    """Де зараз іскра: на землі, потім росте разом із вежею."""
    if t < CUTS[1]:
        return SP + V(0, 0.05 + 0.02 * sin(4 * t), 0)
    top = V(TW[0], max(0.9, built(t) + 0.35), TW[2])
    return lerp(top, V(TW[0], HIGH * COURSES + 1.02, TW[2]), ease(CORE - 0.35, CORE, t))


def core_power(t):
    if t < SMASH:
        return 1.0 if t < SLIP else 1.0 - 0.3 * (sin(60 * t) > 0)
    if t < CUTS[1]:
        k = float(way(t, (SMASH, 2.0), (SMASH + 0.35, 0.3), (3.0, 0.32), (5.2, 0.55), (7.0, 0.7)))
        return k * (0.88 + 0.12 * sin(9 * t) * sin(5.3 * t + 1))
    return float(way(t, (7.0, 0.7), (CORE - 0.15, 0.9), (CORE + 0.12, 3.2), (CORE + 0.7, 2.2), (CUTS[2], 2.4), (13.0, 3.0)))


def spark(m, p, power):
    k = Kit(m, p)
    r = 0.05 + 0.05 * min(power, 1.2)
    k.ball(0, 0, 0, r * (1.0 if power < 1.3 else 2.6), "#fff0b0", GLOW)
    if power < 1.3:
        for i in range(6):
            a = i * pi / 3
            k.rod((r * cos(a), r * sin(a), 0), (2.1 * r * cos(a), 2.1 * r * sin(a), 0), 0.012, "#ffd257", GLOW, n=6)


def planted(spec, o, yaw):
    """Ступні, що стоять на місці, поки корпус повертається."""
    k = 0.194 * measure(spec).size
    return [(o + rot(yaw) @ V(k * d, 0, 0.056 * d), 0, rot(yaw)) for d in (-1, 1)]


def walk(m, t, spec, origin, yaw, stride, cadence, hands, **kw):
    """Хода з вільними руками."""
    phase, R = t * cadence, rot(yaw)
    feet = steps(phase, lambda j, d: origin + R @ V(0.17 * d, 0, (j + 0.5) * stride), contact=1.0)
    return pose(m, t, spec, origin + R[:, 2] * phase * stride, yaw, feet=feet, hands=hands, bob=0.07 * sin(phase * pi) ** 2, lean=0.1, **kw)


COME = Route([(B[0] + 5.2, -0.3), (B[0] + 1.75, -0.1)], start=2.95, pace=1.95)


# ---------- дія: верх ----------
def perch(m, t, spec, place, yaw=0.0, **kw):
    """Сидить на краю полиці, ноги звисають."""
    b, R = measure(spec), rot(yaw)
    o = V(*place)
    sway = 0.07 * sin(2.1 * t) * kw.pop("swing", 1.0)
    feet = [(o + R @ V(0.2 * d, -0.72, 0.62 + sway * d), None) for d in (-1, 1)]
    return pose(m, t, spec, o, yaw, feet=feet, bob=(0.17 * b.width - b.hip) / b.size, **kw)


def torch_pose(t):
    """Місце й напрям ліхтарика у верхній лінії."""
    if t < CUTS[0]:
        o = A + V(0.55, 0, 0)
        up = ease(0.05, CLICK - 0.08, t)
        p = lerp(o + V(0.55, 1.15, 0.45), o + V(0.72, 1.75, 0.5), up)
        a = float(lerp(-0.5, 0.24, up)) + 0.05 * sin(2.2 * t)
        return p, rot(-0.32) @ roll(a)
    if t < CUTS[1]:
        o = A + V(0.35, 0, 0.45)
        tap = 0.05 * max(0, sin(16 * t)) * (ease(5.2, 5.3, t) * (1 - ease(6.4, 6.5, t)))
        return o + V(0.34, 0.92 + tap, 0.72), rot(-0.55) @ roll(0.16 - 0.3 * ease(3.6, 6.8, t))
    o = A + V(0.35, 0, 0.45)
    drop = ease(8.2, 9.0, t)
    return o + V(0.36, 0.78 - 0.3 * drop, 0.75), rot(-0.5) @ roll(-0.1 - 0.75 * drop)


def upper(m, t):
    p, R = torch_pose(t)
    power = torch(t)
    lens = p + R @ V(0.5, 0, 0)
    m.uniforms["storm"] = float(way(t, (0, 0.62), (3.0, 0.7), (7.0, 0.8), (8.4, 0.88)))
    m.uniforms["flash"], m.uniforms["burst"] = 0.36 * power, lens + R @ V(0.5, 0.1, 0.35)
    torch_light(m, p, R, power)
    grip = p + R @ V(-0.12, -0.06, 0.02)
    if t < CUTS[0]:
        o = A + V(0.55, 0, 0)
        cheer = ease(CLICK + 0.1, CLICK + 0.35, t)
        left = lerp(o + V(-0.6, 0.95, 0.2), o + V(-0.85, 2.35 + 0.1 * sin(11 * t), 0.2), cheer)
        hop = 0.12 * abs(sin(6.5 * (t - CLICK))) * ease(CLICK, CLICK + 0.2, t) * (1 - ease(1.7, 2.2, t))
        pose(m, t, marko, o, 0.3, turn=0.1 * cheer - 0.15, nod=-0.08 * cheer, bob=hop, hands=[left, grip + V(0, hop, 0)], expression=mood(t, [(0, "determined"), (CLICK + 0.08, "shock"), (0.95, "joy")]), id="герой")
        if CLICK <= t < CLICK + 1.3:
            for i in range(3):
                EFFECTS["sparkles"].draw(m, lens + R @ V(0.7 + 0.8 * i, 0.15 * (-1) ** i, 0), t - CLICK - 0.09 * i)
            EFFECTS["hit"].draw(m, lens + R @ V(0.15, 0, 0), t - CLICK)
        s = A + V(-2.15, 0, -0.55)
        hand = s + V(-0.12, 1.02, 0.42)
        pose(m, t, grey, s, 0.95, turn=0.25, nod=0.02, hands=[s + V(-0.2, 1.0, 0.45), s + V(0.52, 1.02, -0.05)], expression=mood(t, [(0, "neutral"), (CLICK + 0.25, "surprised"), (1.5, "smug")]), id="сірий")
        briefcase(m, hand + V(-0.05, -0.04, 0.05), 0.95)
    else:
        o = A + V(0.35, 0, 0.45)
        late = t >= CUTS[1]
        if late:
            face = mood(t, [(0, "sad"), (DEAD + 0.1, "surprised"), (8.7, "sad")])
            nod = float(way(t, (7.0, 0.18), (DEAD, 0.24), (9.2, 0.34), (11.5, 0.2), (12.3, 0.2), (13.4, 0.36)))
            turn = float(way(t, (7.0, 0.2), (9.2, 0.12), (11.6, 0.12), (12.2, -0.35), (13.2, -0.35), (14.0, 0.1)))
            left = way(t, (7.0, p + V(-0.35, 0.05, 0.02)), (8.8, p + V(-0.35, 0.05, 0.02)), (9.6, o + V(-0.42, 0.42, 0.55)))
            cell(m, A + V(1.12, 0.09, 0.3), rot(0.7) @ roll(pi / 2))
        else:
            face = mood(t, [(0, "happy"), (3.7, "surprised"), (4.6, "scared"), (6.3, "sad")])
            nod, turn = 0.14 + 0.03 * sin(5 * t), 0.24
            slap = ease(5.1, 5.3, t) * (1 - ease(6.4, 6.6, t))
            left = lerp(o + V(-0.42, 0.45, 0.6), p + R @ V(0.2, 0.17 + 0.12 * max(0, sin(16 * t + pi)), 0.05), slap)
        perch(m, t, marko, o, 0.12, turn=turn, nod=nod, lean=0.1 + 0.08 * late, hands=[left, grip], expression=face, id="герой", swing=0.25 if late else 1.0)
        if not late:                                          # відходить, щойно світло слабшає
            u = max(0.0, t - 3.55)
            r = act(m, u, grey, "stroll", A + V(-1.95, 0, -0.55), -pi / 2, hold=False, id="сірий", expression="neutral")
            briefcase(m, np.asarray(r.a) + V(0, -0.05, 0), -pi / 2)
    for i in range(9):                                        # туман у прірві
        u = (0.05 * t + i / 9) % 1
        m.air.emit(A + V(-6 + 13 * u, -2.6 - 0.35 * (i % 3), -2.2 - 0.6 * (i % 4)), 1.7, 0.22 * sin(pi * u), 2, i)


# ---------- дія: низ ----------
def fog(m, t, power, wind, clear=0.0):
    """Клуби туману, що тягнуться ліворуч."""
    for i in range(20):
        u = (0.035 * t * wind + 0.618 * i) % 1
        z = -8.5 + 0.36 * i
        m.air.emit(B + V(8 - 16 * u, 0.75 + 0.35 * ((3 * i) % 4), z), 1.5 + 0.3 * (i % 3), power * 0.34 * sin(pi * u), 2, i)


def tilted(m, draw, place, R):
    """Реквізит із довільним нахилом."""
    first = len(m.v)
    draw()
    for v in m.v[first:]:
        v[:, :3] = v[:, :3] @ R.T + place
        v[:, 3:6] = v[:, 3:6] @ R.T


def outline(m, t, power):
    """Перші контури майбутньої вежі - пунктир зі світних порошин."""
    top = HIGH * COURSES
    show = ease(4.6, 6.6, t)
    for s in (-1, 1):
        for i in range(34):
            y = top * i / 33
            if i / 33 < show:
                m.air.emit(TW + V(s * (radius(y) + 0.2), y, 0.3), 0.05, power * (0.55 + 0.35 * sin(5 * t + i)), 0, i)
    for y in (top, top + 1.6):
        if y <= show * (top + 1.6):
            for i in range(15):
                m.air.emit(TW + V((i / 7 - 1) * radius(top) * 1.2, y, 0.3), 0.05, power * 0.7, 0, i)


def lower(m, t):
    p, power = core_place(t), core_power(t)
    m.uniforms["flash"], m.uniforms["burst"] = 0.33 * min(power, 2.0), p + V(0, 0.3, 0.3)
    if t < CUTS[0]:
        weather(m, t, "fog", power=0.55)
        m.uniforms["storm"] = 0.72
        o = B + V(-0.12, 0, -0.25)
        ring = o + V(0.62, 1.62, 0.55)
        start = ring + V(0, -0.85, 0)
        ground = V(SP[0], 0.0, SP[2])
        if t < SMASH:
            u = max(0.0, (t - SLIP) / (SMASH - SLIP))
            old_lantern(m, lerp(start, ground, u) * V(1, 0, 1) + V(0, start[1] * (1 - u * u), 0))
            p = lerp(start, ground, u) * V(1, 0, 1) + V(0, start[1] * (1 - u * u) + 0.3, 0)
            m.uniforms["burst"] = p + V(0, 0.1, 0.4)
        else:
            old_lantern(m, ground, t - SMASH + 1e-3)
            if t < SMASH + 0.5:
                EFFECTS["hit"].draw(m, ground + V(0, 0.25, 0.1), t - SMASH)
        spark(m, p, min(power, 1.2))
        reach = lerp(ring, ground + V(-0.15, 0.95, -0.05), ease(SLIP + 0.05, SMASH, t) * (1 - ease(1.1, 1.5, t)))
        head = o + V(0.62, 2.35, 0.35)
        right = lerp(reach, head, ease(1.1, 1.5, t))
        left = lerp(o + V(-0.6, 0.98, 0.25), o + V(-0.62, 2.3, 0.35), ease(SMASH + 0.1, SMASH + 0.35, t))
        face = mood(t, [(0, "happy"), (SLIP + 0.05, "shock"), (1.7, "sad")])
        pose(m, t, marko, o, 0.28, turn=0.1, nod=float(way(t, (0, 0.0), (SLIP, 0.0), (SMASH, 0.3), (3, 0.34))), lean=float(way(t, (SLIP, 0.0), (SMASH, 0.2), (1.4, 0.08))), hands=[left, right], expression=face, id="герой")
        v = B + V(2.2, 0, -2.4)
        pose(m, t, vira, v, -0.55, turn=-0.1, nod=0.05, hands=[v + V(-0.2, 1.15, 0.5), v + V(0.12, 1.12, 0.5)], expression=mood(t, [(0, "neutral"), (SMASH + 0.15, "surprised"), (1.9, "scared")]), id="віра")
        fog(m, t, 0.55, 1.0)
    elif t < CUTS[1]:
        weather(m, t, "fog", power=float(way(t, (3, 0.7), (7, 0.5))))
        m.uniforms["storm"] = 0.74
        old_lantern(m, V(SP[0], 0, SP[2]), 9.0)
        spark(m, p, power)
        near = ease(5.3, 5.9, t)
        warm = way(t, (3.0, 0.0), (3.9, 1.0))
        hands = [lerp(ROCK + V(d * 0.4, 0.5, 0.6), SP + V(-0.42 + 0.22 * d, 0.62, -0.05 + 0.1 * d), float(warm)) for d in (-1, 1)]
        sit(m, t, marko, ROCK, 0.75, turn=float(way(t, (3, -0.15), (5.1, -0.15), (5.5, 0.35), (6.3, 0.35), (6.7, -0.1))), nod=float(way(t, (3, 0.3), (5.1, 0.28), (5.5, 0.0), (6.3, 0.0), (6.7, 0.2))), lean=0.16, hands=hands,
            expression=mood(t, [(0, "sad"), (4.2, "neutral"), (5.4, "surprised"), (6.0, "smile")]), id="герой")
        # Віра підходить і закриває іскру парасолею від вітру
        at, _ = COME.at(t)                                    # маршрут сам зупиняє її, ступні лишаються на місці
        rest = float(ease(COME.end - 0.2, COME.end + 0.5, t))
        hold = at + V(-0.5, 1.5 + 0.04 * sin(8 * t) * (1 - rest), 0.42)
        COME.walk(m, t, vira, hands=[hold + V(-0.02, -0.12, 0.0), hold + V(0.04, -0.32, 0.02)], turn=0.45 + 0.15 * rest, nod=0.14 * rest, expression=mood(t, [(0, "scared"), (5.7, "smile")]), id="віра")
        shake = 0.05 * sin(13 * t) + 0.04 * sin(7.7 * t)
        lean = float(lerp(-0.25, -0.72, near)) + shake
        tilted(m, lambda: P.umbrella(m, V(0, 0, 0), 0.0, 1.05, colour="#c8402f"), hold, roll(lean))
        lighthouse(m, t)
        outline(m, t, 0.8)
        fog(m, t, 0.75, 3.0)
    elif t < CUTS[2]:
        weather(m, t, "rain", power=1.0)
        m.uniforms["storm"] = float(way(t, (7, 0.84), (CORE - 0.1, 0.84), (CORE + 0.5, 0.66)))
        lighthouse(m, t)
        spark(m, p, power)
        # герой притискає останні камені, Віра тримає підпору
        o = TW + V(-1.75, 0, 2.35)
        push = 0.06 * sin(9 * t) * (t < CORE)
        wall = TW + V(-1.0, 1.75, 1.72)
        joy = ease(CORE + 0.05, CORE + 0.35, t)
        hands = [lerp(wall + V(-0.42, 0.05 + push, 0.12), o + V(-0.95, 2.5 + 0.08 * sin(12 * t), 0.3), joy), lerp(wall + V(0.25, -0.1 + push, 0.1), wall + V(0.25, 0, 0.1), joy)]
        pose(m, t, marko, o, 2.35 - 0.95 * joy, turn=-0.35 - 0.35 * joy, nod=-0.18 - 0.14 * joy, lean=0.14 * (1 - joy), feet=planted(marko, o, 2.0), hands=hands, expression=mood(t, [(0, "determined"), (CORE + 0.05, "surprised"), (CORE + 0.6, "joy")]), id="герой")
        v = TW + V(3.25, 0, 1.5)
        top, foot = TW + V(1.62, 2.5, 1.05), TW + V(3.95, 0.0, 2.2)
        k = Kit(m, V(0, 0, 0))
        k.rod(tuple(foot), tuple(top), 0.115, WOOD, PLANKS, n=13)
        k.box(*top, 0.5, 0.5, 0.14, DARKWOOD, R=rot(1.0))
        mid = lerp(foot, top, 0.52)
        pose(m, t, vira, v, -0.95, turn=-0.15 + 0.1 * joy, nod=0.05 - 0.3 * joy, lean=0.18 + 0.03 * sin(9 * t), hands=[mid + (top - foot) * 0.09, mid - (top - foot) * 0.06], expression=mood(t, [(0, "determined"), (CORE + 0.1, "surprised"), (CORE + 0.6, "joy")]), id="віра")
        g0 = B + V(-7.6, 0, -6.3)                             # сірий піджак пробігає далеко, портфель над головою
        if t < 9.4:
            u = t - 6.9                                       # накрився портфелем від дощу
            c = g0 + V(1.9 * u + 0.1, 3.42 + 0.08 * abs(sin(7 * u)), 0.1)
            walk(m, u, grey, g0, pi / 2, 0.95, 2.0, hands=[c + V(-0.25, -0.12, -0.3), c + V(0.2, -0.12, 0.3)], expression="scared", id="сірий")
            tilted(m, lambda: briefcase(m, V(0, 0, 0)), c + V(0, 0.02, -0.45), tilt(pi / 2))
        fog(m, t, 0.2, 5.0)
    else:
        weather(m, t, "clear")
        u = ease(11.0, 13.2, t)
        m.uniforms["storm"], m.uniforms["dawn"] = float(lerp(0.6, 0.42, u)), float(lerp(0.35, 0.85, u))
        m.uniforms["flash"], m.uniforms["burst"] = 0.36, TW + V(-2.0, 5.5, 5.5)
        lighthouse(m, 30.0)
        spark(m, p, power)
        o, v = B + V(-1.75, 0, 1.9), B + V(-0.3, 0, 1.7)
        breath = 0.02 * sin(2 * t)
        pose(m, t, marko, o, 0.3, turn=float(way(t, (11, 0.75), (12.3, 0.75), (13.0, 0.05))), nod=float(way(t, (11, -0.28), (12.3, -0.28), (13.0, -0.04))), hands=[o + V(-0.6, 0.98 + breath, 0.22), o + V(0.6, 1.0 + breath, 0.25)],
             expression=mood(t, [(0, "surprised"), (11.9, "smile"), (13.1, "happy")]), id="герой")
        look = float(way(t, (11, 0.0), (12.4, 0.0), (13.2, 1.0)))
        pose(m, t, vira, v, float(lerp(-0.35, 0.35, look)), feet=planted(vira, v, 0.0), turn=float(lerp(-0.35, 0.55, look)), nod=float(lerp(0.0, -0.36, look)), hands=[lerp(v + V(-0.62, 1.0, 0.25), o + V(0.42, 1.62, -0.02), ease(11.5, 12.1, t)), v + V(0.6, 1.0 + breath, 0.25)],
             expression=mood(t, [(0, "smile"), (13.3, "happy")]), id="віра")
        s = B + V(-6.2, 0, -7.0)
        act(m, t, grey, "idle", s, 0.7, rise=0.78, hold=False, id="сірий", turn=0.3, expression="surprised")
        briefcase(m, s + V(0.75, 1.75, 0.35), 0.7)
        fog(m, t, 0.1, 1.0)




def world(m):
    cliff(m)
    cape(m)


def animate(m, t):
    name = m.shot if isinstance(m.shot, str) else m.shot.name
    s = next(s for s in shots if s.name == name)
    i = shots.index(s)
    end = shots[i + 1].start - 1e-4 if i + 1 < len(shots) else 2 * LEN
    t = min(max(t, s.start), end)
    upper(m, t) if name[0] == "u" else lower(m, t - LEN)


# ---------- камера: видно лише середню половину кадру ----------
def keys(base, shift, *rows):
    return [(t + shift, tuple(base + V(*e)), tuple(base + V(*a)), f) for t, e, a, f in rows]


still = ((0.1, 1.35, 8.4), (-0.1, 0.72, 0.0), 62)
shots = [
    Shot("u1", 0, keys(A, 0, (-0.3, (0.9, 2.0, 7.4), (-0.15, 1.65, 0), 66), (0.4, (0.8, 2.0, 7.6), (-0.2, 1.6, 0), 66), (3.3, (0.2, 1.9, 8.6), (-0.45, 1.5, 0), 66)), light="cold", shadow=(tuple(A), 11), sd=0.18, rim=0.12),
    Shot("u2", 3.0, keys(A, 0, (2.7, (0.7, 1.9, 7.9), (-0.75, 1.5, 0.1), 68), (5.0, (0.8, 1.75, 6.9), (-0.1, 1.1, 0.2), 64), (7.3, (0.8, 1.6, 6.4), (0.05, 0.95, 0.2), 62)), light="cold", shadow=(tuple(A), 11), sd=0.3, rim=0.12),
    Shot("u3", 7.0, keys(A, 0, (6.7, *still), (11.0, *still), (16.3, *still)), light="cold", shadow=(tuple(A), 11), sd=0.3, rim=0.12),
    Shot("d1", LEN, keys(B, LEN, (-0.3, (-0.4, 2.0, 9.0), (-0.1, 1.5, 0), 72), (0.3, (-0.4, 2.0, 9.0), (-0.1, 1.5, 0), 72), (0.9, (-0.2, 1.95, 8.5), (-0.05, 1.42, 0), 72), (3.3, (-0.1, 1.9, 8.1), (0.0, 1.36, 0), 72)), light="cold", shadow=(tuple(B), 13), sd=0.16, rim=0.12),
    Shot("d2", LEN + 3.0, keys(B, LEN, (2.7, (-0.2, 1.8, 8.2), (0.45, 1.25, -0.5), 70), (4.6, (-0.05, 1.82, 8.45), (0.47, 1.35, -0.7), 70.4), (7.3, (0.3, 1.9, 9.4), (0.55, 1.7, -1.5), 72)), light="cold", shadow=(tuple(B + V(0, 0, -2)), 13), sd=0.3, rim=0.12),
    Shot("d3", LEN + 7.0, keys(B, LEN, (6.7, (-1.9, 1.3, 8.2), (0.9, 3.3, -4), 80), (CORE - 0.3, (-1.7, 1.25, 9.4), (0.75, 4.5, -4), 84), (CORE + 0.5, (-1.7, 1.25, 10.0), (0.75, 4.75, -4), 84), (11.3, (-1.6, 1.3, 10.3), (0.75, 4.75, -4), 84)), light="cold", shadow=(tuple(B + V(0, 0, -3)), 14), sd=0.22, rim=0.12),
    Shot("d4", LEN + 11.0, keys(B, LEN, *[(a, e, tuple(lerp(V(*e), V(*q), 0.72)), 84) for a, e, q in ((10.7, (-0.9, 2.0, 9.8), (0.1, 3.9, -4)), (12.6, (-0.8, 2.2, 10.9), (0.1, 4.25, -4)), (16.3, (-0.5, 2.5, 12.0), (0.15, 4.3, -4)))]), light="cold", shadow=(tuple(B + V(0, 0, -3)), 14), sd=0.4, rim=0.2),
]


# ---------- світло поверх рендера ----------
def _pixels(view, W, H, points):
    q = np.c_[np.asarray(points, float), np.ones(len(points))] @ view[3].T
    w = np.maximum(q[:, 3], 1e-3)
    return np.stack(((q[:, 0] / w * 0.5 + 0.5) * W, (0.5 - q[:, 1] / w * 0.5) * H), 1), q[:, 3]


def shine(frame, t):
    """Промені й сяйво на повному кадрі однієї лінії (t - час сцени 0..32)."""
    import cv2 as cv
    H, W = frame.shape[:2]
    shot = next(s for s in reversed(shots) if s.start <= t + 1e-6)
    view = project(shot.spline(t))
    q = 4
    lay = np.zeros((H // q, W // q, 3), "f4")

    def glow(p, r, colour, gain):
        (c,), (d,) = _pixels(view, W, H, [p])
        px = r * H / (2 * view[2] * max(d, 0.5)) / q
        y, x = np.mgrid[0:H // q, 0:W // q]
        f = np.exp(-(((x - c[0] / q) ** 2 + (y - c[1] / q) ** 2) / (px * px)))
        lay[:] += f[..., None].astype("f4") * np.array(colour[::-1], "f4") * gain

    def beam(p, d, length, r0, r1, colour, gain):
        """Конус світла з м'якими краями, слабшає з відстанню."""
        side = np.cross(d, view[1][:, 2])
        side /= np.linalg.norm(side)
        n = 26
        for soft, k in ((1.0, 0.45), (0.62, 0.35), (0.3, 0.3)):
            im = np.zeros(lay.shape[:2], "f4")
            for i in range(n):
                a, b = i / n, (i + 1) / n
                ends = [p + d * length * a, p + d * length * b]
                quad = [ends[0] - side * lerp(r0, r1, a) * soft, ends[0] + side * lerp(r0, r1, a) * soft, ends[1] + side * lerp(r0, r1, b) * soft, ends[1] - side * lerp(r0, r1, b) * soft]
                xy, depth = _pixels(view, W, H, quad)
                if depth.min() < 0.6:
                    break
                cv.fillConvexPoly(im, np.round(np.clip(xy, -9e4, 9e4) / q * 16).astype("i4"), float((1 - a) ** 1.15), cv.LINE_AA, 4)
            im = cv.GaussianBlur(im, (0, 0), 7 * soft + 2)
            lay[:] += im[..., None] * np.array(colour[::-1], "f4") * gain * k

    warm = (1.0, 0.78, 0.36)
    if t < LEN:
        k = torch(t)
        if k > 0:
            p, R = torch_pose(t)
            lens = p + R @ V(0.5, 0, 0)
            beam(lens, R @ V(1, 0, 0), 7.0, 0.17, 1.5, (1.0, 0.93, 0.66), 1.2 * min(k, 1.6))
            glow(lens, 0.45, (1.0, 0.95, 0.75), 0.75 * min(k, 1.8))
            glow(lens, 1.5, warm, 0.22 * k)
    else:
        u = t - LEN
        p, k = core_place(u), core_power(u)
        if u < SMASH:
            fall = max(0.0, (u - SLIP) / (SMASH - SLIP))
            s = B + V(0.5, 0.77, 0.3)
            p = lerp(s, V(SP[0], 0, SP[2]), fall) * V(1, 0, 1) + V(0, s[1] * (1 - fall * fall) + 0.3, 0)
        if u < CORE - 0.1:
            glow(p, 0.3 + 0.12 * k, (1.0, 0.85, 0.5), 0.7 * min(k, 1.3))
            glow(p, 1.1, warm, 0.3 * k)
        else:
            on = float(ease(CORE - 0.1, CORE + 0.15, u))
            full = float(ease(CUTS[2], 13.0, u)) if u >= CUTS[2] else 0.0
            a = 0.25 + 0.42 * sin(0.75 * (u - CORE))
            d = V(cos(a), 0.03 + 0.16 * (1 - full), -sin(a))
            reach = 42 * float(ease(CORE - 0.05, CORE + 0.45, u))
            for s in (-1, 1):
                beam(p, d * V(s, 1, s) / np.linalg.norm(d), reach, 0.42, 3.3, (1.0, 0.86, 0.48), (1.25 + 0.25 * full) * on)
            glow(p, 0.95, (1.0, 0.95, 0.74), 1.1 * on)
            glow(p, 3.4, warm, (0.42 + 0.2 * full) * on)
            if full > 0:                                       # золота смуга на обрії
                (c,), _ = _pixels(view, W, H, [V(B[0], 0, -300)])
                y = np.arange(H // q)[:, None]
                x = np.arange(W // q)[None]
                band = np.exp(-((y - c[1] / q) / (H / q * 0.055)) ** 2) * (0.72 + 0.28 * np.exp(-((x - W / q * 0.66) / (W / q * 0.45)) ** 2))
                lay[:] += band[..., None].astype("f4") * np.array((0.3, 0.68, 1.0), "f4") * 0.42 * full
    if LEN + 7.45 < t < LEN + 7.75:                            # одна далека блискавка
        lay += np.array((1.0, 0.86, 0.72), "f4") * 0.34 * float(np.exp(-9 * (t - LEN - 7.45)))
    lay = cv.resize(np.minimum(lay, 1.6), (W, H), interpolation=cv.INTER_LINEAR)
    f = frame.astype("f4") / 255
    f = 1 - (1 - f) * np.exp(-1.15 * lay)                      # м'яке накладання без вибитих білих плям
    frame[:] = np.clip(f * 255, 0, 255)


# ---------- підписи ----------
TEXTS = dict(top=("ТВІЙ ПЛАН", "Швидкий вогник", "Сідає, коли треба гріти"), low=("БОЖИЙ ПЛАН", "Болючий збій на старті", "Світло, яке веде крізь ніч"))
_cache = {}


def _font(size):
    from PIL import ImageFont

    import engine
    f = ImageFont.truetype(str(Path(engine.__file__).parent / "fonts" / "Nunito.ttf"), round(size))
    f.set_variation_by_axes([900])
    return f


def _line(text, size, fill, pill=None):
    """Напис з темним контуром або в плашці, RGBA."""
    from PIL import Image, ImageDraw, ImageFilter
    key = (text, size, fill, pill)
    if key not in _cache:
        f = _font(size)
        s = 0 if pill else round(size * 0.12)
        box = f.getbbox(text, stroke_width=s)
        px, py = (round(size * 0.62), round(size * 0.34)) if pill else (round(size * 0.4), round(size * 0.35))
        w, h = box[2] - box[0] + 2 * px, box[3] - box[1] + 2 * py
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        at = (px - box[0], py - box[1])
        if pill:
            d.rounded_rectangle((1, 1, w - 2, h - 2), h // 2, fill=pill)
        else:
            d.text((at[0], at[1] + size * 0.07), text, font=f, fill=(0, 0, 0, 200), stroke_width=s, stroke_fill=(0, 0, 0, 200))
            im = im.filter(ImageFilter.GaussianBlur(size * 0.06))
            d = ImageDraw.Draw(im)
        d.text(at, text, font=f, fill=fill, stroke_width=s, stroke_fill=(20, 16, 32, 255))
        if s:
            d.text(at, text, font=f, fill=fill)
        _cache[key] = np.asarray(im).astype("f4")
    return _cache[key]


def _paste(frame, rgba, cx, cy, scale=1.0, alpha=1.0):
    import cv2 as cv
    H, W = frame.shape[:2]
    w, h = max(2, round(rgba.shape[1] * scale)), max(2, round(rgba.shape[0] * scale))
    im = cv.resize(rgba, (w, h), interpolation=cv.INTER_AREA) if scale != 1 else rgba
    x, y = round(cx - w / 2), round(cy - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1 or alpha <= 0:
        return
    im = im[y0 - y:y1 - y, x0 - x:x1 - x]
    roi = frame[y0:y1, x0:x1]
    a = im[:, :, 3:] / 255 * alpha
    roi[:] = np.clip(roi + a * (im[:, :, 2::-1] - roi), 0, 255)


def titles(frame, t):
    """Підписи на готовому кадрі з двох половин."""
    import cv2 as cv
    H, W = frame.shape[:2]
    q = W / 1080
    half = H // 2
    gold = float(ease(CORE, CORE + 0.4, t))
    frame[half - round(4 * q):half + round(4 * q)] = np.array((74, 190, 255), "f4") * gold + 255 * (1 - gold)
    dead = float(ease(DEAD, DEAD + 0.6, t))
    grey_ = tuple(round(v) for v in lerp(np.array((255, 255, 255)), np.array((168, 178, 205)), round(dead * 8) / 8))
    _paste(frame, _line(TEXTS["top"][0], 50 * q, (30, 32, 48, 255), (*grey_, 240)), 236 * q, 100 * q)
    _paste(frame, _line(TEXTS["low"][0], 50 * q, (46, 28, 8, 255), (255, 206, 84, 245)), 242 * q, half + 96 * q)
    # батарейка
    b = battery(t)
    x, y, w, h = [round(v * q) for v in (442, 71, 104, 58)]
    cv.rectangle(frame, (x + w, y + round(17 * q)), (x + w + round(10 * q), y + h - round(17 * q)), (255, 255, 255), -1, cv.LINE_AA)
    cv.rectangle(frame, (x, y), (x + w, y + h), (38, 28, 26), -1, cv.LINE_AA)
    cv.rectangle(frame, (x, y), (x + w, y + h), (255, 255, 255), max(1, round(6 * q)), cv.LINE_AA)
    c = (92, 208, 98) if b > 0.5 else (46, 178, 250) if b > 0.2 else (58, 62, 232)
    if b > 0.01 and not (b < 0.2 and sin(16 * t) < 0):
        g = round(11 * q)
        cv.rectangle(frame, (x + g, y + g), (x + g + round((w - 2 * g) * max(b, 0.08)), y + h - g), c, -1, cv.LINE_AA)
    if b <= 0.01 and t % 1.0 < 0.6:
        g = round(16 * q)
        cv.line(frame, (x + w // 2 - g, y + h // 2 - g), (x + w // 2 + g, y + h // 2 + g), (70, 70, 240), round(8 * q), cv.LINE_AA)
        cv.line(frame, (x + w // 2 + g, y + h // 2 - g), (x + w // 2 - g, y + h // 2 + g), (70, 70, 240), round(8 * q), cv.LINE_AA)
    for key, y in (("top", 838 * q), ("low", half + 778 * q)):
        first, last = TEXTS[key][1:]
        a = float(ease(0.15, 0.35, t) * (1 - ease(6.6, 6.9, t))) if t > 0.05 else 0.0
        if a > 0:
            _paste(frame, _line(first, 68 * q, (255, 255, 255, 255)), W / 2, y, 0.8 + 0.2 * float(ease(0.15, 0.4, t)), a)
        s = 11.25 if key == "top" else 11.55
        if t > s:
            fill = (196, 208, 236, 255) if key == "top" else (255, 222, 122, 255)
            _paste(frame, _line(last, 68 * q, fill), W / 2, y, 0.8 + 0.2 * float(ease(s, s + 0.3, t)), float(ease(s, s + 0.2, t)))


scene = Scene(length=2 * LEN, fps=30, shots=shots, world=world, animate=animate, cast=(marko, grey, vira), cues=(), music=0, max_cuts=len(shots))
