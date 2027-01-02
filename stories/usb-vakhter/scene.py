"""«Вахтер USB». Усередині порту сидить дід Степанович і щоразу перевертає гніздо.

Два світи стоять в одній сцені: прохідна всередині порту (біля нуля) і кімната Устини (O, за 200 одиниць).
Час кожної дії береться зі слів озвучки: T("try2", 3) - початок четвертого слова репліки try2.
"""
import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine import places, props as P
from engine.animation import mood, sit
from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, ease, eye3, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.kit import CEILING, CLOTH, GLOW, MATTE, PAPER, SHINY, Kit, shade
from engine.lighting import SUNS
from engine.lips import Lips
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
LINES = {}
for _w in WORDS:
    LINES.setdefault(_w["line"], []).append(_w)


def T(line, i=0, edge="s"):
    return LINES[line][i][edge]


LENGTH = 39.0
lips = Lips(__file__)
SUNS["port"] = ((-0.36, 0.78, 0.5), 0.12, 0.0)          # світло прохідної, камера з боку кімнати
SUNS["port_in"] = ((0.34, 0.72, -0.6), 0.12, 0.0)       # те саме, коли дивимось знадвору
SUNS["evening"] = ((-0.42, 0.72, 0.55), 0.25, 0.0)

CREAM, GOLD, BRASS, RED, INK, STEEL, DARK = "#fff3d6", "#f0b92e", "#d9a441", "#d23a2e", "#2b2733", "#a9adba", "#4a4d5c"
BLUE, PCB, PCB2, WOOD = "#2f74d0", "#2f7d57", "#5fb98a", "#b9804a"
YELLOW, SHELL = "#ffc93a", "#8f939f"

# ---------- нові персонажі ----------
vakhter = load({
    "name": "Степанович", "body": dict(torso=0.285, upperArm=0.205, foreArm=0.2, thigh=0.2, shin=0.19, headR=0.225, torsoW=1.22, limbW=1.1),
    "head": dict(shape="wide", skin="#eebf97", hair=dict(style="balding", color="#e6e1d8", moustache="#f1ede4")),
    "face": dict(eyes="oval", brows="bushy", browColor="#e6e1d8", blush=1.5, extras=["moustache", "wrinkles"]),
    "clothes": dict(top=dict(type="hoodie", color="#6f8fb0", shirt="#f3ead8", pattern=dict(stripes="#eaf0f4")), bottom=dict(type="trousers", color="#5b4a3f"), shoes=dict(type="boots", color="#33272a")),
    "accessories": [dict(type="cap", color="#7a5a3c", dark="#4d3727"), dict(type="vest", color="#f07f1c"), dict(type="badge", color="#f0b92e")],
})
ustyna = load({
    "name": "Устина", "body": dict(torso=0.3, upperArm=0.215, foreArm=0.215, thigh=0.28, shin=0.27, headR=0.2, torsoW=0.95),
    "head": dict(shape="bean", skin="#f8d8bd", hair=dict(style="bun", color="#c24a2a")),
    "face": dict(eyes="oval", brows="thin", browColor="#8a3018", blush=1.4, extras=["freckles"]),
    "clothes": dict(top=dict(type="tee", color="#7a4fb5", pattern=dict(stripes="#f3d9ff")), bottom=dict(type="trousers", color="#3d5a7a"), shoes=dict(type="sneakers", color="#f6efe2")),
    "accessories": [dict(type="glasses", color="#2b2733")],
})
CAST = (vakhter, ustyna)


def way(t, *rows):
    """Точка або число, що плавно переходить між ключами (час, значення)."""
    out = np.asarray(rows[0][1], float)
    for (a, _), (b, q) in zip(rows, rows[1:]):
        if t > a:
            out = lerp(out, np.asarray(q, float), ease(a, b, t)) if t < b else np.asarray(q, float)
    return out


# ---------- час ----------
CUT = [0.0, T("try1") - 0.14, T("flip", 3) - 0.05, T("two") - 0.12, T("pass") - 0.14, T("relief") - 0.12, T("error", 2) - 0.02]
S1, S2, S3, S4, S5, S6, S7 = CUT
CRANK1 = (T("inside", 2) + 0.02, T("inside", 5) + 0.05)
CRANK2 = (T("flip", 4) + 0.1, T("flip", 6) + 0.1)
CRANK3 = (T("tea", 4), T("tea", 6) + 0.45)
HITS1 = (T("inside", 5) + 0.22, T("inside", 5) + 0.75)
TRY1 = (T("try1", 1), T("try1", 2) + 0.05, T("try1", 3) + 0.22)
TRY2 = (T("try2", 1), T("try2", 2), T("try2", 4) + 0.05)
GRAB = T("laugh") - 0.35
SIP = T("tea", 2)
NOD, BOOM, IN = T("pass", 1), T("pass", 3) - 0.1, T("pass", 3) + 0.42
ERROR = T("error")
OFF, SIGN = T("error", 3) + 0.55, T("answer", 1)


def gate(t):
    """Кут гнізда: два пів оберти і один повний, просто щоб познущатися."""
    return pi + pi * ease(*CRANK1, t) + pi * ease(*CRANK2, t) + 2 * pi * ease(*CRANK3, t)


def bump(t, hits, d=0.09):
    """0..1 біля кожного удару: швидко вперед, назад повільніше."""
    return max((ease(h - d, h, t) if t < h else 1 - ease(h, h + 2.2 * d, t) for h in hits), default=0.0)


def quake(t):
    """Прохідна здригається від ударів штекера."""
    a = sum(np.exp(-7 * (t - h)) for h in (*HITS1, *TRY2) if t >= h)
    return a * V(0.05 * sin(71 * t), 0.09 * sin(57 * t), 0)


# ---------- реквізит ----------
def flash(m, place, turn=0.0, R=None, s=1.0):
    """Флешка-велетень: метал спереду (+Z), жовтий корпус, смайлик угорі. Нуль - посередині торця штекера."""
    k = Kit(m, place, s=s, R=(eye3 if R is None else R) @ roll(turn))
    w, h, d, b = 3.5, 1.62, 3.2, 0.13
    for y in (-1, 1):
        k.box(0, y * (h - b) / 2, -d / 2, w, b, d, SHELL, SHINY)
        for x in (-0.8, 0.8):
            k.box(x, y * (h / 2 + 0.004), -0.95, 0.52, 0.02, 0.46, INK)
            k.box(x, y * (h / 2 - 0.02), -0.95, 0.6, 0.05, 0.54, "#8f939f")
        k.rod((-w / 2 + 0.1, y * h / 2 * 0.99, -0.03), (w / 2 - 0.1, y * h / 2 * 0.99, -0.03), 0.045, "#e9ecf3", SHINY, n=8)
    for x in (-1, 1):
        k.box(x * (w - b) / 2, 0, -d / 2, b, h, d, SHELL, SHINY)
    k.box(0, 0, -d + 0.2, w - 0.1, h - 0.1, 0.2, INK)
    k.box(0, 0.36, -d / 2 - 0.06, w - 0.3, 0.6, d - 0.3, "#f4f4f8")      # пластик у верхній половині
    for i in range(4):
        k.box(-1.15 + 0.767 * i, 0.045, -1.35, 0.4, 0.03, 2.3, GOLD, SHINY)
    k.soft(0, 0, -d - 0.12, 4.0, 2.05, 0.5, shade(YELLOW, -0.25), SHINY, e=0.35)
    k.soft(0, 0, -d - 3.7, 4.5, 2.5, 7.2, YELLOW, SHINY, e=0.3, n=41, rows=17)
    for z in (-5.0, -5.35, -5.7):
        for x in (-1, 1):
            k.soft(x * 2.2, 0, z, 0.16, 1.5, 0.16, shade(YELLOW, -0.3), e=0.5, n=11, rows=7)
    f = k.sub(0, 1.25, -d - 3.7)                                           # смайлик: цей бік «верх»
    f.turn(0, -0.02, 0, [0.001, 1.35, 1.35, 0.001], [0, 0, 0.06, 0.08], "#fff8e2", n=41)
    for x in (-0.45, 0.45):
        f.ball(x, 0.08, 0.35, (0.16, 0.05, 0.24), INK, SHINY)
    a = np.linspace(-1.15, 1.15, 13)
    f.path([(0.8 * sin(q), 0.09, -0.8 * cos(q)) for q in a], 0.07, INK)
    for x in (-0.85, 0.85):
        f.ball(x, 0.07, -0.2, (0.17, 0.03, 0.12), "#ff9a7a")
    g = k.sub(0, -1.25, -d - 3.7)                                          # низ: сіра наліпка
    g.box(0, 0, 0, 2.6, 0.06, 1.7, "#e8e6ee")
    for i in range(12):
        g.box(-1.0 + 0.18 * i, -0.035, 0, 0.05 + 0.04 * (i % 3), 0.02, 1.1, INK)
    k.path([(-0.7, 0, -d - 7.1), (-0.7, 0, -d - 7.9), (0.7, 0, -d - 7.9), (0.7, 0, -d - 7.1)], 0.17, shade(YELLOW, -0.25), SHINY, bend=True)


def socket(m, place, turn=0.0, s=1.0):
    """Поворотне гніздо: сталевий диск із зубцями, прямокутний отвір і синій язичок у верхній половині."""
    k = Kit(m, place, s=s, R=roll(turn))
    w, h, r = 3.9, 1.95, 2.55
    a = np.linspace(0, 2 * pi, 97)
    c, q = np.cos(a), np.sin(a)
    e = 1 / np.maximum(np.abs(c) / (w / 2), np.abs(q) / (h / 2))           # край прямокутного отвору
    ring = lambda rad, z: np.stack((rad * c, rad * q, np.full_like(a, z)), 1)
    k.sheet([ring(e, 0.16), ring(np.full_like(a, r), 0.16), ring(np.full_like(a, r), -0.16), ring(e, -0.16), ring(e, 0.16)][::-1], "#8f98ad", CLOTH)
    for z in (0.17, -0.17):
        for x0, y0, x1, y1 in ((-w, -h, w, -h), (w, -h, w, h), (w, h, -w, h), (-w, h, -w, -h)):
            k.rod((x0 / 2, y0 / 2, z), (x1 / 2, y1 / 2, z), 0.07, GOLD, SHINY, n=9)
        for i in range(12):
            b = (i + 0.5) * pi / 6
            k.ball(2.3 * cos(b), 2.3 * sin(b), z, (0.09, 0.09, 0.06), "#e9ecf3", SHINY, n=11, rows=7)
        k.path([(2.05 * cos(b), 2.05 * sin(b), z) for b in np.linspace(0, 2 * pi, 49)], 0.03, "#6c7690", n=6)
    for i in range(36):
        b = i * pi / 18
        k.box((r + 0.07) * cos(b), (r + 0.07) * sin(b), 0, 0.26, 0.2, 0.26, BRASS, SHINY, R=roll(b))
    # язичок
    k.box(0, 0.47, -0.72, 3.0, 0.5, 1.75, BLUE, SHINY)
    k.box(0, 0.47, 0.13, 3.86, 0.34, 0.12, shade(BLUE, -0.3))
    for i in range(4):
        k.box(-1.08 + 0.72 * i, 0.205, -0.72, 0.36, 0.04, 1.6, GOLD, SHINY)
        k.box(-1.08 + 0.72 * i, 0.47, -1.6, 0.16, 0.16, 0.02, CREAM)
    k.label(0, 0.47, 0.2, 1.9, 0.3, "ГНІЗДО", BLUE)
    for d, yy in ((-1, "ВЕРХ"), (1, "НИЗ")):
        k.label(0, -d * 1.42, 0.17, 1.25, 0.42, yy, CREAM)
        k.ball(0.95, -d * 1.42, 0.17, 0.07, RED, SHINY, n=9, rows=7)


CX, CY, CZ = -0.35, 1.72, -2.05       # маточина ручки
CR = 0.3


def grip(t):
    a = 3 * gate(t) + 0.7
    return V(CX + CR * sin(a), CY + CR * cos(a), CZ + 0.24)


def crank(m, place, turn=0.0, s=1.0):
    """Корба на чавунній тумбі: колесо зі спицями, шестерні й стрілка."""
    k = Kit(m, place, s=s)
    k.turn(0, 0, -0.18, [0.001, 0.46, 0.44, 0.24, 0.18, 0.17, 0.24, 0.24, 0.001], [0, 0, 0.1, 0.18, 0.4, 1.3, 1.42, 1.5, 1.5], "#3f6f66", SHINY, n=29)
    for i in range(6):
        b = i * pi / 3
        k.ball(0.36 * cos(b), 0.13, -0.18 + 0.36 * sin(b), 0.045, GOLD, SHINY, n=9, rows=7)
    k.soft(0, CY, -0.16, 0.46, 0.5, 0.34, "#3f6f66", SHINY, e=0.35)
    k.rod((0, CY, -0.3), (0, CY, 0.12), 0.075, STEEL, SHINY)
    w = k.sub(0, CY, 0.08, R=roll(-turn - 0.7))
    w.path([((CR + 0.09) * cos(b), (CR + 0.09) * sin(b), 0) for b in np.linspace(0, 2 * pi, 33)], 0.045, RED, SHINY, n=9)
    for i in range(5):
        b = i * 2 * pi / 5 + pi / 2
        w.rod((0, 0, 0), ((CR + 0.08) * cos(b), (CR + 0.08) * sin(b), 0), 0.03, shade(RED, -0.2), SHINY, n=8)
    w.ball(0, 0, 0.03, 0.1, GOLD, SHINY, n=13, rows=9)
    w.rod((0, CR, 0), (0, CR, 0.26), 0.05, WOOD)
    w.ball(0, CR, 0.27, 0.07, "#7a4a2c", n=11, rows=9)
    k.rod((0, CY - 0.1, -0.3), (0, 0.62, -2.35), 0.06, STEEL, SHINY)      # вал до гнізда
    k.box(0, 1.28, 0.03, 0.5, 0.2, 0.03, CREAM)
    k.label(0, 1.28, 0.05, 0.46, 0.17, "ПЕРЕВЕРТАТИ", CREAM)


def barrier(m, place, open=0.0, s=1.0):
    """Шлагбаум: тумба праворуч, смугаста стріла з ліхтариком, противага."""
    k = Kit(m, place, s=s)
    k.soft(0, 0.8, 0, 0.55, 1.6, 0.5, "#e9ecf3", SHINY, e=0.25)
    k.box(0, 0.1, 0, 0.75, 0.2, 0.7, DARK)
    for i in range(3):
        k.box(0, 0.45 + 0.34 * i, 0.255, 0.56, 0.12, 0.02, RED, R=roll(0.5))
    k.box(0, 1.35, 0.26, 0.34, 0.22, 0.03, INK)
    k.ball(0, 1.72, 0, (0.15, 0.17, 0.15), "#ff9a32", GLOW, n=13, rows=9)
    a = k.sub(0, 1.5, 0.34, R=roll(-1.32 * open))
    a.turn(0, 0, 0, [0.001, 0.2, 0.2, 0.001], [-0.08, -0.08, 0.08, 0.08], DARK, SHINY, R=tilt(pi / 2), n=21)
    n = 9
    for i in range(n):
        a.box(-0.28 - 0.5 * (i + 0.5), 0, 0, 0.5, 0.21, 0.13, (RED, "#fbf8f0")[i % 2], SHINY)
    a.box(0.5, 0, 0, 0.55, 0.4, 0.22, DARK)
    for x in (-1.5, -3.0):
        a.ball(x, 0.15, 0, 0.075, "#ff5a3a", GLOW, n=9, rows=7)
    a.ball(-0.28 - 0.5 * n, 0, 0, 0.12, GOLD, SHINY, n=11, rows=9)


def tea(m, place, yaw=0.0, s=1.0):
    """Чай у підстаканнику з ложечкою і лимоном."""
    k = Kit(m, place, yaw, s)
    k.turn(0, 0, 0, [0.001, 0.15, 0.155, 0.165, 0.16], [0, 0, 0.02, 0.2, 0.2], BRASS, SHINY, n=25)
    for i in range(10):
        b = i * pi / 5
        k.ball(0.163 * cos(b), 0.1, 0.163 * sin(b), (0.02, 0.055, 0.02), "#f6d27a", SHINY, n=7, rows=5)
    k.turn(0, 0.02, 0, [0.001, 0.145, 0.15, 0.15, 0.001], [0, 0, 0.3, 0.33, 0.33], "#b4501e", SHINY, n=21)
    k.turn(0, 0.33, 0, [0.15, 0.158, 0.155], [0, 0.05, 0.09], "#dff0f4", SHINY, n=21)
    k.can(0.02, 0.35, 0.02, 0.1, 0.02, "#ffd84a", n=17)
    k.path([(0.16, 0.18, 0), (0.29, 0.17, 0), (0.29, 0.05, 0), (0.16, 0.04, 0)], 0.022, BRASS, SHINY, n=7, bend=True)
    k.rod((-0.05, 0.3, -0.04), (-0.13, 0.62, -0.08), 0.013, STEEL, SHINY, n=6)
    k.ball(-0.135, 0.64, -0.08, (0.03, 0.045, 0.012), STEEL, SHINY, n=9, rows=7)


def lunch_sign(m, place, swing=0.0, s=1.0):
    """Табличка «ОБІД» на мотузці. Нуль - цвях, на якому вона висить."""
    k = Kit(m, place, s=s, R=roll(swing))
    for d in (-1, 1):
        k.rod((0, 0, 0), (0.52 * d, -0.42, 0), 0.018, "#e2c79a", n=6)
        k.ball(0.52 * d, -0.45, 0.04, 0.04, GOLD, SHINY, n=9, rows=7)
    k.box(0, -0.78, 0, 1.4, 0.74, 0.07, "#7a4a2c")
    k.box(0, -0.78, 0.03, 1.28, 0.62, 0.05, CREAM, GLOW)
    k.label(0, -0.78, 0.062, 1.2, 0.5, "ОБІД", CREAM)
    for x in (-0.64, 0.64):
        for y in (-0.47, -1.09):
            k.ball(x, y, 0.045, 0.03, STEEL, SHINY, n=7, rows=5)


def lamp(m, place, on=1.0, pull=0.0, s=1.0):
    """Лампа в бляшаному абажурі на дроті з ланцюжком-вимикачем."""
    k = Kit(m, place, s=s)
    k.rod((0, 0.4, 0), (0, 4.4, 0), 0.025, INK, n=6)
    k.turn(0, 0, 0, [0.62, 0.6, 0.34, 0.14, 0.1, 0.001], [0, 0.05, 0.24, 0.36, 0.52, 0.54], "#2f8f7a", SHINY, n=33)
    k.turn(0, -0.005, 0, [0.58, 0.3, 0.1], [0.02, 0.2, 0.3], CREAM, n=33)
    if on > 0.5:
        k.ball(0, 0.02, 0, (0.17, 0.2, 0.17), "#fff0b0", GLOW, n=17, rows=11)
    else:
        k.ball(0, 0.02, 0, (0.17, 0.2, 0.17), "#6a6a72", SHINY, n=17, rows=11)
    n = 11
    for i in range(n):
        k.ball(0.42, -0.02 - (0.095 + 0.012 * pull) * i, 0, 0.026, GOLD, SHINY, n=7, rows=5)
    k.ball(0.42, -0.04 - (0.095 + 0.012 * pull) * n, 0, (0.06, 0.09, 0.06), RED, SHINY, n=11, rows=9)


LAMP = V(-2.25, 3.72, -1.75)


def chain_end(pull):
    return LAMP + V(0.42, -0.04 - (0.095 + 0.012 * pull) * 11, 0.05)


def signal(m, place, green=0.0, s=1.0):
    """Світлофор над гніздом."""
    k = Kit(m, place, s=s)
    k.soft(0, 0, 0, 1.5, 0.68, 0.3, INK, SHINY, e=0.3)
    for x, c, on in ((-0.35, "#ff4a38", 1 - green), (0.35, "#4fe07a", green)):
        k.turn(x, 0, 0.12, [0.27, 0.29, 0.27], [0, 0.06, 0.1], STEEL, SHINY, R=tilt(pi / 2), n=21)
        k.ball(x, 0, 0.14, (0.23, 0.23, 0.1), c if on > 0.5 else shade(c, -0.7), GLOW if on > 0.5 else SHINY, n=17, rows=11)
        k.path([(x - 0.27, 0.08, 0.2), (x - 0.2, 0.25, 0.36), (x, 0.31, 0.42), (x + 0.2, 0.25, 0.36), (x + 0.27, 0.08, 0.2)], 0.035, DARK, bend=True, n=7)


def chip(m, place, yaw=0.0, w=1.5, d=1.0, h=0.32, text="USB-96", s=1.0):
    """Мікросхема з ніжками."""
    k = Kit(m, place, yaw, s)
    k.box(0, h / 2 + 0.12, 0, w, h, d, "#2d2c38", SHINY)
    n = max(3, int(w / 0.24))
    for i in range(n):
        x = (i - (n - 1) / 2) * w / n
        for z in (-1, 1):
            k.path([(x, 0.26, z * d / 2), (x, 0.25, z * (d / 2 + 0.12)), (x, 0.03, z * (d / 2 + 0.14)), (x, 0.03, z * (d / 2 + 0.26))], 0.035, STEEL, SHINY, n=6)
    k.can(-w / 2 + 0.16, h + 0.12, -d / 2 + 0.16, 0.06, 0.012, "#77768a", n=13)
    k.label(0, h / 2 + 0.12, d / 2 + 0.006, w * 0.8, h * 0.6, text, "#2d2c38")


def capacitor(m, place, h=1.3, r=0.38, colour="#3558a8", s=1.0):
    """Конденсатор-бочка."""
    k = Kit(m, place, s=s)
    k.turn(0, 0, 0, [0.001, r, r, r * 0.93, r, r, r * 0.9, 0.001], [0, 0, h * 0.1, h * 0.14, h * 0.18, h * 0.96, h, h], colour, SHINY, n=29)
    k.turn(0, h, 0, [0.001, r * 0.8, r * 0.82, 0.001], [0, 0, 0.012, 0.012], SHELL, SHINY, n=25)
    for a in (0, pi / 2):
        k.box(0, h + 0.014, 0, r * 1.3, 0.012, 0.03, "#8f939f", R=rot(a))
    k.box(0, h * 0.56, r * 0.93, r * 0.62, h * 0.7, r * 0.2, shade(colour, 0.55))
    for i in range(3):
        k.box(0, h * (0.35 + 0.2 * i), r * 1.035, r * 0.34, 0.05, 0.02, INK)


def resistor(m, place, yaw=0.0, s=1.0, bands=(RED, "#7a4fb5", GOLD)):
    k = Kit(m, place, yaw, s)
    k.path([(-0.95, 0, 0), (-0.95, 0.3, 0), (0.95, 0.3, 0), (0.95, 0, 0)], 0.035, STEEL, SHINY, n=7)
    k.turn(-0.55, 0.3, 0, [0.001, 0.17, 0.22, 0.16, 0.16, 0.22, 0.17, 0.001], [0, 0.0, 0.12, 0.28, 0.82, 0.98, 1.1, 1.1], "#e8c793", R=roll(-pi / 2), n=21, round=False)
    for i, c in enumerate(bands):
        k.turn(-0.2 + 0.2 * i, 0.3, 0, [0.15, 0.172, 0.172, 0.15], [0, 0, 0.09, 0.09], c, R=roll(-pi / 2), n=21)


# ---------- прохідна всередині порту ----------
X0, X1, Z0, Z1, HI = -4.4, 5.2, -5.0, 7.4, 8.2
MID = V(0.4, 2.65, Z0)
GX0, GX1, GY0, GY1, GZ = -3.0, 3.8, -0.35, 5.95, -15.0       # тунель порту
AT = V(-1.25, 0, -2.2)                                        # місце вахтера
STOOL = V(-2.3, 0, -1.75)
WALL, PANEL = "#ecd9a6", "#5f9c8b"


def port_world(m):
    k = Kit(m)
    cx, cz, w, d = (X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0
    # підлога - друкована плата
    k.box(cx, -0.1, cz, w, 0.2, d, PCB)
    g = np.random.default_rng(4)
    for i in range(46):
        x, z = g.uniform(X0 + 0.4, X1 - 0.4), g.uniform(Z0 + 0.4, Z1 - 0.4)
        a, b = g.uniform(0.6, 2.4) * g.choice([-1, 1]), g.uniform(0.5, 1.8) * g.choice([-1, 1])
        x1, z1 = np.clip(x + a, X0 + 0.3, X1 - 0.3), np.clip(z + a, Z0 + 0.3, Z1 - 0.3)
        z2 = np.clip(z1 + b, Z0 + 0.3, Z1 - 0.3)
        k.path([(x, 0.0, z), (x1, 0.0, z1), (x1, 0.0, z2)], 0.03, PCB2, n=5)
        for q in ((x, z), (x1, z2)):
            k.turn(q[0], 0.0, q[1], [0.05, 0.12, 0.12, 0.05], [0, 0, 0.022, 0.022], GOLD, SHINY, n=13)
    # перебірка з круглим отвором
    a = np.linspace(0, 2 * pi, 97)
    c, s = np.cos(a), np.sin(a)
    def edge(zz, out):
        lo, hi = V(X0 if out else GX0, GY0 if not out else 0), V(X1 if out else GX1, HI if out else GY1)
        t = np.minimum(np.where(c > 0, (hi[0] - MID[0]) / np.maximum(c, 1e-6), (lo[0] - MID[0]) / np.minimum(c, -1e-6)), np.where(s > 0, (hi[1] - MID[1]) / np.maximum(s, 1e-6), (lo[1] - MID[1]) / np.minimum(s, -1e-6)))
        return np.stack((MID[0] + t * c, MID[1] + t * s, np.full_like(c, zz)), 1)
    hole = lambda zz, r=2.78: np.stack((MID[0] + r * c, MID[1] + r * s, np.full_like(c, zz)), 1)
    k.sheet([edge(Z0 + 0.2, True), hole(Z0 + 0.2), hole(Z0 - 0.2), edge(Z0 - 0.2, False)], "#8794ad", CEILING)
    for zz in (0.22, -0.22):
        k.path([(MID[0] + 2.9 * cos(b), MID[1] + 2.9 * sin(b), Z0 + zz) for b in np.linspace(0, 2 * pi, 61)], 0.1, BRASS, SHINY, n=9)
    for i in range(20):
        b = i * pi / 10
        if MID[1] + 3.18 * sin(b) > 0.1:
            k.ball(MID[0] + 3.18 * cos(b), MID[1] + 3.18 * sin(b), Z0 + 0.22, (0.1, 0.1, 0.07), "#e9ecf3", SHINY, n=11, rows=7)
    for i in range(16):                                    # смугаста рама зверху
        k.box(X0 + 0.3 + 0.6 * i, 7.55, Z0 + 0.24, 0.62, 0.34, 0.06, (GOLD, INK)[i % 2])
    for x in (X0 + 0.35, X1 - 0.35):
        for i in range(8):
            k.ball(x, 0.5 + i, Z0 + 0.22, (0.09, 0.09, 0.06), "#e9ecf3", SHINY, n=9, rows=7)
    k.box(MID[0], 6.88, Z0 + 0.25, 3.5, 1.02, 0.1, "#7a4a2c", CEILING)
    k.box(MID[0], 6.88, Z0 + 0.29, 3.34, 0.88, 0.06, CREAM, GLOW)
    k.label(MID[0], 7.08, Z0 + 0.33, 3.1, 0.42, "БЕЗ ПЕРЕПУСТКИ", CREAM)
    k.label(MID[0], 6.68, Z0 + 0.33, 3.1, 0.42, "НЕ ВСТАВЛЯТИ", CREAM)
    k.label(-3.55, 4.7, Z0 + 0.23, 1.1, 0.42, "ШТЕКЕР,", CREAM)
    k.label(-3.55, 4.28, Z0 + 0.23, 1.1, 0.42, "СТІЙ!", RED)
    pinion = k.sub(CX, 0.62, Z0 + 0.62)
    pinion.turn(0, 0, 0, [0.001, 0.3, 0.3, 0.001], [-0.1, -0.1, 0.1, 0.1], BRASS, SHINY, R=tilt(pi / 2), n=25)
    for i in range(12):
        b = i * pi / 6
        pinion.box(0.34 * cos(b), 0.34 * sin(b), 0, 0.14, 0.1, 0.2, BRASS, SHINY, R=roll(b))
    # бічні та задня стіни, стеля
    for x, f in ((X0, 1), (X1, -1)):
        k.box(x - 0.1 * f, HI / 2, cz, 0.2, HI, d, WALL, CEILING)
        k.box(x + 0.04 * f, 1.2, cz, 0.08, 2.4, d, PANEL, CEILING)
        k.box(x + 0.08 * f, 2.44, cz, 0.12, 0.1, d, CREAM, CEILING)
        for i in range(5):                                 # пружинні контакти корпусу
            z = Z0 + 1.6 + 2.4 * i
            k.path([(x + 0.02 * f, 7.2, z), (x + 0.5 * f, 5.9, z), (x + 0.02 * f, 4.7, z)], [0.1, 0.2, 0.1], GOLD, SHINY, n=9, bend=True)
        for y, r, co in ((3.6, 0.1, RED), (3.95, 0.07, BLUE), (4.2, 0.05, GOLD)):
            k.rod((x + 0.17 * f, y, Z0 + 0.2), (x + 0.17 * f, y, Z1), r, co, SHINY)
            for i in range(6):
                k.box(x + 0.12 * f, y, Z0 + 1 + 2 * i, 0.2, r * 2.6, 0.1, DARK)
    k.box(cx, HI / 2, Z1 + 0.1, w, HI, 0.2, WALL, PAPER)
    k.box(cx, 1.2, Z1 - 0.04, w, 2.4, 0.08, PANEL, CEILING)
    k.box(cx, 2.44, Z1 - 0.08, w, 0.1, 0.12, CREAM, CEILING)
    k.box(cx, HI + 0.1, cz, w, 0.2, d, "#c9b98c", CEILING)
    for i in range(5):
        k.box(cx, HI - 0.12, Z0 + 1.2 + 2.6 * i, w, 0.24, 0.3, "#8794ad", CEILING)

    # задня стіна: усе, що є в справжнього вахтера
    b = k.sub(0.2, 0, Z1 - 0.1, yaw=pi)
    b.box(0, 6.5, 0.05, 4.9, 1.0, 0.1, "#7a4a2c", CEILING)
    b.label(0, 6.5, 0.12, 4.7, 0.84, "ПРОХІДНА USB", RED)
    carpet(m, b.at(0.75, 4.15, 0.04), pi)
    P.clock(m, b.at(-2.1, 5.15, 0.02), pi, s=1.1, hour=12.97)
    calendar(m, b.at(-2.1, 3.75, 0.03), pi)
    key_board(m, b.at(3.25, 4.1, 0.03), pi)
    P.sofa(m, b.at(0.9, 0, 1.0), pi, w=3.4, colour="#8a4a3a")
    P.table(m, b.at(-2.2, 0, 0.95), pi, w=1.7, d=1.2)
    P.kettle(m, b.at(-2.45, 1.6, 0.85), pi + 0.6, s=1.0, colour="#2f8f7a", steam=False)
    radio(m, b.at(-1.75, 1.6, 0.8), pi + 0.2)
    P.jar(m, b.at(-2.75, 1.6, 1.25), s=0.7)
    # боки
    capacitor(m, k.at(X1 - 0.75, 0, -3.4), 1.7, 0.46, "#8d3fa0")
    capacitor(m, k.at(X1 - 1.55, 0, -3.95), 1.15, 0.34, "#3558a8")
    capacitor(m, k.at(X0 + 0.65, 0, -4.05), 2.0, 0.46, "#2f6f9f")
    capacitor(m, k.at(X0 + 1.4, 0, -4.3), 1.2, 0.3, "#c8642f")
    resistor(m, k.at(3.2, 0, 0.6), 0.5)
    resistor(m, k.at(3.5, 0, 1.4), 0.8, bands=(BLUE, GOLD, RED))
    resistor(m, k.at(-3.3, 0, 1.3), -0.6, bands=("#5fa544", RED, GOLD))
    chip(m, k.at(3.6, 0, -1.2), 0.15, 1.6, 1.1, 0.4, "USB-96")
    chip(m, k.at(-3.4, 0, 3.2), pi / 2, 1.6, 1.1, 0.4, "ВАХТА")
    P.plant(m, k.at(X1 - 0.7, 0, 5.9), h=2.2)
    P.broom(m, k.at(X0 + 0.35, 1.5, 0.2), 0.3)
    P.bin(m, k.at(X0 + 0.7, 0, -2.6), s=0.7, colour="#3f6f66")
    # столик-мікросхема для чаю, цукор і комп'ютерна миша
    st = k.sub(*STOOL)
    capacitor(m, st.at(0, 0, 0), 0.8, 0.3, "#c8642f")
    chip(m, st.at(0, 0.72, 0), 0.1, 0.95, 0.7, 0.14, "ЧАЙ")
    for i in range(3):
        st.box(-0.3 + 0.13 * (i % 2), 1.04 + 0.1 * (i // 2), 0.18, 0.1, 0.09, 0.1, "#ffffff", R=rot(0.3 * i))
    P.mouse(m, k.at(-2.95, 0, -0.9), 0.7, 1.0, cheese=True)
    k.solid(STOOL[0], STOOL[2], 0.5, 0.5, 1.0, name="tea stool")

    # тунель порту зсередини корпусу
    zc, zl = (GZ + Z0) / 2, Z0 - GZ
    for x, f in ((GX0, 1), (GX1, -1)):
        k.box(x - 0.1 * f, (GY0 + GY1) / 2, zc, 0.2, GY1 - GY0, zl, "#8f98ad", CEILING)
        for y in (0.7, 5.0):
            k.box(x + 0.05 * f, y, zc, 0.1, 0.16, zl - 0.6, "#7fe6ff", GLOW)
        for i in range(4):
            k.box(x + 0.08 * f, (GY0 + GY1) / 2, GZ + 1.2 + 2.6 * i, 0.16, GY1 - GY0, 0.3, "#6c7690", CEILING)
    for y, f in ((GY0, 1), (GY1, -1)):
        k.box((GX0 + GX1) / 2, y - 0.1 * f, zc, GX1 - GX0, 0.2, zl, "#9aa3b8", CEILING)
        for i in range(4):
            k.box((GX0 + GX1) / 2, y + 0.08 * f, GZ + 1.2 + 2.6 * i, GX1 - GX0, 0.16, 0.3, "#6c7690", CEILING)
        for i in range(5):
            k.box(GX0 + 0.9 + 1.25 * i, y + 0.04 * f, zc, 0.5, 0.06, zl - 1, GOLD, CEILING)
    # корпус ноутбука зовні
    o = k.sub(0.4, 0, GZ - 0.2)
    for x, y, a_, b_ in ((-13.4, 3, 20, 40), (13.4, 3, 20, 40), (0, 14.95, 6.9, 18), (0, -9.35, 6.9, 18)):
        o.box(x, y, 0, a_, b_, 0.4, "#b9bfd0", CEILING)
    for x in (-1, 1):
        o.rod((3.42 * x, GY0, -0.24), (3.42 * x, GY1, -0.24), 0.14, "#f4f6fb", SHINY)
    for y in (GY0, GY1):
        o.rod((-3.42, y, -0.24), (3.42, y, -0.24), 0.14, "#f4f6fb", SHINY)
    trident(m, o.at(0, 8.2, -0.26), pi, s=1.6)
    # далека кімната за портом
    k.box(0, 0, -75, 160, 120, 1, "#2f5a66", CEILING)
    for i in range(9):
        k.ball(-26 + 6.5 * i, 24 + 3 * sin(i * 2.1), -72, 1.3, (GOLD, "#ff9a7a", "#a8e0c0")[i % 3], GLOW)


def carpet(m, place, yaw=0.0, s=1.0):
    """Килим на стіні, як годиться."""
    k = Kit(m, place, yaw, s)
    k.box(0, 0, 0.03, 3.0, 2.1, 0.06, "#9c2f38", CLOTH)
    for w, h, c in ((2.75, 1.85, CREAM), (2.65, 1.75, "#2f4f7f"), (2.3, 1.42, CREAM), (2.2, 1.32, "#9c2f38")):
        k.box(0, 0, 0.05 + 0.012 * (3 - w), w, h, 0.05, c, CLOTH)
    for i in range(3):
        for r, c in ((0.42, GOLD), (0.32, "#2f4f7f"), (0.2, CREAM), (0.1, RED)):
            k.box(-0.72 + 0.72 * i, 0, 0.075 + 0.03 * (0.5 - r), r, r, 0.05, c, CLOTH, R=roll(pi / 4))
    for i in range(14):
        for x in (-1, 1):
            k.ball(x * 1.27, -0.82 + 0.126 * i, 0.07, (0.035, 0.035, 0.02), GOLD, n=7, rows=5)
    for i in range(24):
        k.rod((-1.45 + 0.126 * i, -1.04, 0.03), (-1.45 + 0.126 * i, -1.24, 0.04), 0.018, CREAM, n=5)


def calendar(m, place, yaw=0.0, s=1.0):
    k = Kit(m, place, yaw, s)
    k.box(0, 0, 0.02, 1.0, 1.3, 0.05, CREAM)
    k.box(0, 0.42, 0.045, 1.0, 0.46, 0.03, RED)
    k.label(0, 0.42, 0.065, 0.92, 0.38, "1996", RED)
    for i in range(28):
        k.box(-0.36 + 0.12 * (i % 7), 0.08 - 0.15 * (i // 7), 0.05, 0.07, 0.08, 0.012, RED if i % 7 > 4 else "#6a6478")
    for x in (-0.3, 0, 0.3):
        k.path([(x, 0.6, 0.04), (x, 0.7, 0.08), (x, 0.7, 0.0)], 0.018, STEEL, SHINY, n=6)
    k.path([(0.2 * cos(q) - 0.0, -0.07 + 0.07 * sin(q), 0.065) for q in np.linspace(0, 6.4, 15)], 0.014, "#2f62c4", n=5)


def key_board(m, place, yaw=0.0, s=1.0):
    k = Kit(m, place, yaw, s)
    k.box(0, 0, 0.04, 1.15, 1.5, 0.08, WOOD)
    k.box(0, 0, 0.06, 1.0, 1.35, 0.08, "#7a4a2c")
    k.label(0, 0.56, 0.11, 0.8, 0.2, "КЛЮЧІ", GOLD)
    for i in range(9):
        x, y = -0.32 + 0.32 * (i % 3), 0.28 - 0.4 * (i // 3)
        k.ball(x, y, 0.13, 0.03, STEEL, SHINY, n=7, rows=5)
        if i != 4:
            P.key(m, k.at(x, y - 0.1, 0.13), yaw + 1.57, s=0.32)


def radio(m, place, yaw=0.0, s=1.0):
    k = Kit(m, place, yaw, s)
    k.soft(0, 0.28, 0, 0.8, 0.52, 0.32, "#7a4a2c", e=0.25)
    k.box(-0.14, 0.28, 0.155, 0.42, 0.38, 0.03, "#e2c79a", CLOTH)
    for i in range(7):
        k.box(-0.14, 0.12 + 0.053 * i, 0.175, 0.4, 0.016, 0.01, "#8a5a36")
    for y in (0.38, 0.18):
        k.turn(0.25, y, 0.16, [0.001, 0.075, 0.065, 0.001], [0, 0, 0.05, 0.05], GOLD, SHINY, R=tilt(pi / 2), n=17)
        k.box(0.25, y + 0.03, 0.215, 0.014, 0.05, 0.01, INK)
    k.rod((0.3, 0.5, -0.08), (0.62, 1.15, -0.1), 0.014, STEEL, SHINY, n=6)
    k.ball(0.62, 1.16, -0.1, 0.03, STEEL, SHINY, n=7, rows=5)
    for x in (-0.3, 0.3):
        k.can(x, 0, 0, 0.05, 0.04, INK, n=9)


def trident(m, place, yaw=0.0, s=1.0, colour="#5a6278"):
    """Знак USB."""
    k = Kit(m, place, yaw, s)
    k.rod((-1.1, 0, 0), (1.05, 0, 0), 0.06, colour)
    k.ball(-1.15, 0, 0, (0.2, 0.2, 0.06), colour)
    k.turn(1.0, 0, 0, [0.17, 0.001], [0, 0.32], colour, R=roll(-pi / 2), n=13)
    k.path([(-0.65, 0, 0), (-0.25, 0.42, 0), (0.3, 0.42, 0)], 0.05, colour)
    k.box(0.4, 0.42, 0, 0.24, 0.24, 0.1, colour)
    k.path([(-0.3, 0, 0), (0.05, -0.42, 0), (0.5, -0.42, 0)], 0.05, colour)
    k.ball(0.6, -0.42, 0, (0.14, 0.14, 0.06), colour)
    for x, y, r in ((-1.15, 0, 0.1), (0.6, -0.42, 0.07), (0.4, 0.42, 0.06), (0.75, 0, 0.05)):
        k.ball(x, y, -0.05, (r, r, 0.05), GOLD, SHINY)
        k.ball(x, y, 0.05, (r, r, 0.05), GOLD, SHINY)
    for x in (-0.8, -0.2, 0.5):
        k.can(x, 0, 0, 0.075, 0.05, STEEL, SHINY, n=11, R=roll(pi / 2))


# ---------- кімната Устини ----------
O = V(200, 0, 0)
LS = 1.5                                      # масштаб ноутбука
BASE = 0.2                                    # товщина нижньої половини
PORT = O + V(-0.3, 1.6 + BASE * 0.5 + 0.015, 0.735)
SEAT = O + V(-1.15, 0.97, 0.45)
FACING = 1.15
FS = 0.075                                    # флешка в людському світі
SW = O + V(0, 1.6 + BASE, 0)


def notebook(m, place, yaw=0.0, s=1.0):
    """Ноутбук із товстим корпусом; праворуч (+X) порт USB, з якого світить лампа вахтера."""
    k = Kit(m, place, yaw, s)
    w, d = 1.47, 1.02
    # корпус із прорізом: усе, крім порту
    pz, pw, ph, y = 0.3, 0.32, 0.135, BASE / 2 + 0.015
    k.box(-0.06, BASE / 2 + 0.01, 0, w - 0.14, BASE - 0.02, d, "#59607a", SHINY)
    x = w / 2 - 0.045
    for a, b in ((-d / 2, pz - pw / 2), (pz + pw / 2, d / 2)):
        k.box(x, BASE / 2 + 0.01, (a + b) / 2, 0.09, BASE - 0.02, b - a, "#59607a", SHINY)
    k.box(x, 0.02 + (y - ph / 2 - 0.02) / 2, pz, 0.09, y - ph / 2 - 0.02, pw, "#59607a", SHINY)
    k.box(x, (y + ph / 2 + BASE) / 2, pz, 0.09, BASE - y - ph / 2, pw, "#59607a", SHINY)
    k.box(x - 0.043, y, pz, 0.01, ph, pw, "#ffb84a", GLOW)
    k.box(x - 0.02, y + 0.028, pz, 0.05, 0.035, pw * 0.8, BLUE)
    for yy in (-1, 1):
        k.rod((x + 0.046, y + yy * ph / 2, pz - pw / 2), (x + 0.046, y + yy * ph / 2, pz + pw / 2), 0.011, "#e9ecf3", SHINY, n=7)
        k.rod((x + 0.046, y - ph / 2, pz + yy * pw / 2), (x + 0.046, y + ph / 2, pz + yy * pw / 2), 0.011, "#e9ecf3", SHINY, n=7)
    trident(m, k.at(x + 0.05, y, pz - 0.3), yaw + pi / 2, s=0.075, colour="#e9ecf3")
    for i in range(7):
        k.box(x + 0.046, y, -0.28 + 0.035 * i, 0.006, 0.09, 0.014, INK)
    k.turn(x + 0.046, y, -0.4, [0.02, 0.034, 0.034], [0, 0, 0.008], "#e9ecf3", SHINY, R=roll(-pi / 2), n=13)
    for a in (-0.6, 0.6):
        for b in (-0.4, 0.4):
            k.can(a, 0, b, 0.05, 0.02, INK, n=11)
    P.laptop(m, k.at(0, BASE - 0.03, 0), yaw, s=s * LS, colour="#3a6fb0")


def fairy_lights(m, place, w=9.0, seed=0):
    k = Kit(m, place)
    n = 22
    pts = [((i / n - 0.5) * w, -0.28 * abs(sin(i / n * 3 * pi)), 0.1) for i in range(n + 1)]
    k.path(pts, 0.014, INK, n=5)
    for i, p in enumerate(pts):
        k.can(p[0], p[1] - 0.06, p[2], 0.025, 0.05, INK, n=7)
        k.ball(p[0], p[1] - 0.13, p[2], (0.05, 0.075, 0.05), ("#ffe6a0", "#ff9a7a", "#a8e0c0", "#ffd257")[i % 4], GLOW, n=9, rows=7)


def home_world(m):
    k = Kit(m, O)
    r = k.sub(0.4, 0, 0)
    places.room(r, 10.5, 8.4, 6.0, "#3f7f8c", "#2d5966", floor="boards", trim="#f1e2c4", paper=True)
    P.window(m, k.at(-0.9, 2.1, -4.12), w=3.0, h=2.9, scene="night", curtain="#e8843a")
    fairy_lights(m, k.at(0.2, 5.35, -4.1), 9.4)
    places.radiator(k.sub(-0.9, 0, -4.12), 2.2)
    P.bookshelf(m, k.at(2.75, 0, -3.75), w=2.1, h=4.3, colour=WOOD, seed=4)
    P.floor_lamp(m, k.at(-3.35, 0, -2.7), colour="#e8843a")
    P.plant(m, k.at(1.15, 0, -3.65), h=2.0, pot="#e8843a")
    P.picture(m, k.at(-3.75, 3.7, -4.12), w=1.1, h=1.4, text=None, colour="#ffb87a")
    P.cat(m, k.at(-0.2, 2.06, -3.85), 0.4, 0.8, colour="#e08a3a")
    P.rug(m, k.at(-0.4, 0.0, 0.6), w=5.2, d=3.6, colours=("#e8843a", CREAM, "#2f6f7f"))
    P.table(m, k.at(0.95, 0, -0.35), w=3.1, d=2.62, colour="#d09a5a")
    P.office_chair(m, SEAT - V(0, 0.97, 0), FACING, colour="#e0584a")
    notebook(m, O + V(0, 1.6, 0), -pi / 2)
    P.cup(m, k.at(0.95, 1.6, 0.6), 0.8, colour="#e8843a")
    P.desk_lamp(m, k.at(1.75, 1.6, -0.75), -2.2, colour="#f0b92e")
    k.box(1.5, 1.63, 0.45, 0.55, 0.05, 0.75, "#7a4fb5", R=rot(0.3))
    k.box(1.52, 1.68, 0.44, 0.5, 0.05, 0.7, CREAM, R=rot(0.15))
    for i, c in enumerate((GOLD, "#f4b6c8", "#a8dfe0")):
        k.box(-0.32 + 0.02 * i, 1.605 + 0.004 * i, -1.0 - 0.22 * i, 0.24, 0.012, 0.24, c, R=rot(0.2 * i))
    k.turn(1.15, 1.6, -1.25, [0.001, 0.12, 0.13, 0.11], [0, 0, 0.3, 0.3], "#2f6f7f", SHINY, n=19)
    for i in range(5):
        k.rod((1.15, 1.64, -1.25), (1.15 + 0.1 * cos(1.3 * i), 2.12 + 0.03 * i, -1.25 + 0.1 * sin(1.3 * i)), 0.018, (RED, BLUE, GOLD, INK, "#5fa544")[i], n=6)
    w = k.sub(5.5, 0, 0.6, yaw=-pi / 2)                     # права стіна: її видно, коли камера заходить за спину
    places._wall_shelf(w.sub(0.9, 3.9, 0.02), 2.4, seed=3, things=("books", "plant", "trophy", "clock"))
    P.picture(m, w.at(-1.2, 3.4, 0.02), -pi / 2, w=1.3, h=1.0, colour="#8fd0f5")
    P.wardrobe(m, w.at(3.4, 0, 0.6), -pi / 2, colour="#d09a5a")
    P.plant(m, w.at(-2.4, 0, 0.7), h=1.9, pot="#7a4fb5")
    places._wall_shelf(k.sub(4.35, 4.0, -4.1), 1.6, seed=6, things=("frame", "jar", "books"))


def world(m):
    port_world(m)
    home_world(m)


# ---------- дія: усередині ----------
def plug_at(t):
    """Торець велетенської флешки і її поворот."""
    clash, far = Z0 - 1.72, -13.5
    if t < S2:
        z = way(t, (0.0, -12.5), (0.95, -9.0), (CRANK1[0], -8.6), (CRANK1[1], -8.4), (HITS1[1] + 0.25, -8.0), (HITS1[1] + 0.75, -24.0))
        z = max(z, lerp(float(z), clash, bump(t, HITS1, 0.13))) if t < HITS1[1] + 0.3 else z
        return V(MID[0], MID[1] - 0.12 - 1.2 * ease(HITS1[1] + 0.3, HITS1[1] + 0.7, t), z), 0.0
    if t < S4:
        z = way(t, (S3, far), (TRY2[0] - 0.55, far + 2), (TRY2[0] - 0.15, -8.4), (TRY2[2] + 0.3, -8.0), (TRY2[2] + 0.9, far), (TRY2[2] + 1.7, -26))
        if TRY2[0] - 0.2 < t < TRY2[2] + 0.3:
            z = lerp(float(z), clash, bump(t, TRY2, 0.12))
        return V(MID[0], MID[1] - 0.12, z), pi * ease(S3 + 0.05, S3 + 0.75, t)
    z = way(t, (S5, -9.2), (BOOM + 0.25, -8.6), (IN, Z0 - 0.12))
    return V(MID[0], MID[1], z), 0.0


def giant(m, t):
    """Око велетенської Устини у дальньому кінці тунелю."""
    first = len(m.v)
    soles, marks, bodies, solids = len(m.soles), len(m.contacts), len(m.bodies), len(m.solids)
    look = mood(t, [(0, "determined"), (T("try2", 3), "angry"), (S5, "determined"), (IN, "happy")])
    head, _ = pose(m, t, ustyna, V(0, 0, 0), 0, expression=look, nod=0.1)
    k, to = 7.5, V(MID[0] + 0.4, 3.6, -33)
    for v in m.v[first:]:
        v[:, :3] = (v[:, :3] - head) * k + to
    del m.soles[soles:], m.contacts[marks:], m.bodies[bodies:], m.solids[solids:]


def planted(yaw):
    """Ступні стоять на місці, коли тулуб повертається."""
    size = measure(vakhter).size
    return [(AT + rot(yaw) @ V(0.194 * d * size, 0, 0.056 * d), 0, rot(yaw)) for d in (-1, 1)]


def old_man(m, t):
    lunch = t >= S7
    if t < S2:                                    # дивиться назовні, на штекер і на нас
        to = m.eye - AT
        yaw = lerp(pi - 0.12, float(np.arctan2(to[0], to[2]) % (2 * pi)) - 0.22, ease(4.9, 5.6, t))
        g = grip(t)
        on = ease(CRANK1[0] - 0.55, CRANK1[0] - 0.05, t) * (1 - ease(4.9, 5.3, t))
        chest = AT + V(0.12, 1.12, -0.52)
        cap = AT + V(0.8, 2.42, -0.62)
        salute = way(t, (T("who", 1), 0.0), (T("who", 1) + 0.35, 1.0), (T("who", 2), 1.0), (T("who", 2) + 0.35, 0.0))
        right = lerp(lerp(chest, g, on), cap, float(salute))
        left = way(t, (0, AT + V(-0.42, 1.05, -0.42)), (T("who", 4) - 0.1, AT + V(-0.42, 1.05, -0.42)), (T("who", 4) + 0.3, AT + V(-0.62, 2.35, -0.35)), (T("who", 6), AT + V(-0.62, 2.35, -0.35)))
        face = mood(t, [(0, "neutral"), (0.7, "smug"), (HITS1[0], "laugh"), (T("who"), "happy"), (T("who", 4), "smug")])
        face["gazeX"] = float(way(t, (0, 0.0), (0.55, 0.0), (0.75, -0.6), (1.6, -0.6), (1.8, 0.0)))
        nod = 0.1 * bump(t, HITS1, 0.2) - 0.06
        lean = 0.1 * (ease(0.5, 0.8, t) - ease(4.8, 5.2, t)) + 0.05 * sin(6 * gate(t)) * on
        pose(m, t, vakhter, AT, yaw, turn=0.0, nod=nod, lean=lean, hands=[right, left], feet=planted(2.93), expression=lips(t, face, who="vakhter"))
        tea(m, STOOL + V(0.12, 0.98, 0.02), 0.6)
        return
    # обличчям до кімнати
    yaw = 0.32 - 0.1 * ease(GRAB, GRAB + 0.4, t) * (t < S5)
    rest = STOOL + V(0.12, 0.98, 0.02)
    b = AT + V(-0.42, 1.0, 0.36)
    laugh = ease(T("laugh") - 0.1, T("laugh") + 0.1, t) * (1 - ease(SIP - 0.25, SIP - 0.05, t))
    shake = 0.05 * sin(27 * t) * laugh
    turn = nod = lean = 0.0
    if t < S4:
        cup = way(t, (S3, rest), (GRAB + 0.1, rest), (GRAB + 0.45, b + V(0, 0.05, 0.1)), (SIP - 0.2, b + V(0, 0.05, 0.1)), (SIP + 0.12, AT + V(-0.03, 1.75, 0.72)), (T("tea", 4) - 0.12, AT + V(-0.03, 1.75, 0.72)), (T("tea", 4) + 0.2, b + V(0, 0.02, 0.1)))
        idle = AT + V(-0.52, 0.95, 0.2)
        hand = way(t, (S3, idle), (GRAB - 0.25, idle), (GRAB + 0.1, rest + V(0.12, 0.1, 0.06)), (GRAB + 0.45, b + V(0, 0.15, 0.1)))
        left = cup + V(-0.12, 0.1, 0.08) if t > GRAB + 0.1 else hand
        right = grip(t)
        turn = float(way(t, (S3, 0.2), (S3 + 0.3, -0.05), (T("try2") - 0.1, -0.05), (T("try2") + 0.25, 0.85), (T("laugh") - 0.35, 0.85), (T("laugh") - 0.05, -0.15), (T("tea", 4), -0.15), (T("tea", 4) + 0.3, 0.1)))
        nod = -0.16 * laugh + float(way(t, (SIP - 0.2, 0.0), (SIP + 0.1, -0.1), (T("tea", 4) - 0.1, -0.12), (T("tea", 4) + 0.2, 0.05)))
        lean = -0.09 * laugh + 0.06 * sin(3 * gate(t)) * (CRANK2[0] < t < CRANK2[1] or CRANK3[0] < t < CRANK3[1])
        face = mood(t, [(0, "smug"), (TRY2[0], "happy"), (T("laugh") - 0.05, "laugh"), (SIP - 0.1, "happy"), (T("tea", 4) - 0.05, "smug")])
        tip = tilt(-0.5 * ease(SIP - 0.1, SIP + 0.15, t) * (1 - ease(T("tea", 4) - 0.2, T("tea", 4), t)))
        k = Kit(m, cup + V(0, shake, 0), R=rot(-0.4) @ tip)
        tea(m, cup + V(0, shake, 0), -0.6) if tip[1, 1] > 0.999 else tilted_tea(m, k)
        for i in range(3):
            m.air.emit(cup + V(0.03 * sin(3 * t + i), 0.5 + 0.17 * ((0.7 * t + i / 3) % 1), 0), 0.07, 0.25 * (1 - (0.7 * t + i / 3) % 1), 2, i)
    elif t < S7:                                   # пропускає
        tea(m, rest, 0.6)
        right = grip(t)
        up = ease(BOOM - 0.35, BOOM, t)
        left = lerp(AT + V(-0.5, 0.98, 0.3), AT + V(-0.72, 2.0, 0.42), up * (1 - 0.6 * ease(IN, IN + 0.4, t)))
        turn = float(way(t, (S5, 0.85), (NOD - 0.1, 0.85), (NOD + 0.2, 0.0), (IN - 0.2, 0.0), (IN + 0.1, 0.35)))
        nod = 0.22 * max(0, sin((t - NOD) * 11)) * ease(NOD, NOD + 0.1, t) * (1 - ease(NOD + 1.1, NOD + 1.3, t))
        face = mood(t, [(0, "neutral"), (S5 + 0.1, "surprised"), (NOD, "happy"), (IN + 0.1, "smug")])
    else:                                          # світло, табличка, обід
        tea(m, rest, 0.6)
        pull = ease(OFF - 0.3, OFF, t) * (1 - ease(OFF + 0.05, OFF + 0.2, t))
        low = AT + V(-0.48, 1.0, 0.3)
        left = way(t, (S7, low), (OFF - 0.35, chain_end(0)), (OFF, chain_end(1)), (OFF + 0.15, chain_end(0)), (OFF + 0.5, low))
        back = AT + V(0.42, 0.9, 0.62)
        hung = NAIL + V(-0.16, -0.16, 0.16)
        right = way(t, (S7, back), (SIGN - 0.55, back), (SIGN + 0.1, hung), (SIGN + 0.3, hung), (SIGN + 0.75, AT + V(0.46, 1.02, 0.3)))
        turn = float(way(t, (S7, -0.55), (OFF, -0.55), (OFF + 0.3, 0.3), (SIGN + 0.35, 0.3), (SIGN + 0.7, -0.25)))
        nod = float(way(t, (S7, -0.2), (OFF, -0.2), (OFF + 0.3, 0.0), (SIGN + 0.8, 0.06)))
        face = mood(t, [(0, "neutral"), (S7 + 0.2, "smug"), (T("answer", 3) + 0.55, "laugh")])
        if t > OFF + 0.05:
            lunch_sign(m, right - (hung - NAIL) if t < SIGN + 0.12 else NAIL, 0.3 * np.exp(-1.3 * max(0, t - SIGN - 0.1)) * sin(6.5 * (t - SIGN - 0.1)) if t > SIGN + 0.1 else 0.0)
    pose(m, t, vakhter, AT, yaw, turn=turn, nod=nod, lean=lean, bob=shake * 0.5, hands=[left, right], feet=planted(0.3), expression=lips(t, face, who="vakhter", power=1.35))


def tilted_tea(m, k):
    """Чай, нахилений до вусів."""
    first = len(m.v)
    tea(m, V(0, 0, 0), 0)
    for v in m.v[first:]:
        v[:, :3] = v[:, :3] @ k.R.T + k.o
        v[:, 3:6] = v[:, 3:6] @ k.R.T


NAIL = V(0.05, 2.66, -1.62)


def port_scene(m, t):
    q = quake(t)
    socket(m, MID + 0.5 * q, gate(t))
    p, turn = plug_at(t)
    flash(m, p, turn)
    crank(m, V(CX, 0, CZ), 3 * gate(t))
    barrier(m, V(2.95, 0, -3.95), ease(BOOM, BOOM + 0.5, t) + 0.05 * sin(18 * (t - BOOM - 0.5)) * np.exp(-6 * max(0, t - BOOM - 0.5)) * (t > BOOM + 0.5))
    lit = 0.0 if t >= OFF else 1.0
    lamp(m, LAMP + 0.8 * q, lit, ease(OFF - 0.3, OFF, t) * (1 - ease(OFF + 0.05, OFF + 0.2, t)))
    signal(m, V(MID[0], 5.95, Z0 + 0.45), float(t > IN))
    k = Kit(m)
    k.path([(CX, 1.9, CZ - 0.2), (CX, 2.7, CZ - 0.2), (NAIL[0], 2.78, NAIL[2]), (NAIL[0], 2.66, NAIL[2] + 0.05)], 0.04, STEEL, SHINY, n=8)
    old_man(m, t)
    giant(m, t)
    if t >= OFF:
        m.uniforms["storm"] = 0.9 * ease(OFF, OFF + 0.07, t)
    for h in (*HITS1, *TRY2):                       # іскри від удару
        if 0 <= t - h < 0.45:
            for j, x in enumerate((-1.2, 0.2, 1.4)):
                EFFECTS["hit"].draw(m, V(MID[0] + x, MID[1] + 0.5 * (-1) ** j, Z0 + 0.45), t - h - 0.03 * j)
    if 0 <= t - IN < 0.9:
        for x in (-1.5, 0, 1.5):
            EFFECTS["sparkles"].draw(m, V(MID[0] + x, MID[1] - 0.6, Z0 + 0.7), t - IN)


# ---------- дія: зовні ----------
AWAY = O + V(-0.42, 2.02, 1.34)                    # флешка перед очима


def stick(t):
    """Торець флешки (точка), поворот навколо осі, напрям: 0 - у порт, 1 - перед обличчям."""
    if t < S3:
        near = PORT + V(0, 0, 0.12)
        p = way(t, (S2, PORT + V(0, 0, 0.42)), (TRY1[0] - 0.05, near), (TRY1[2] + 0.2, near), (T("flip") + 0.3, AWAY), (T("flip", 2) + 0.1, AWAY), (S3, PORT + V(0, 0.03, 0.45)))
        if t < TRY1[2] + 0.25:
            p = lerp(p, PORT + V(0, 0, 0.012), bump(t, TRY1, 0.1))
        up = float(way(t, (TRY1[2] + 0.2, 0.0), (T("flip") + 0.35, 1.0), (T("flip", 2) + 0.1, 1.0), (S3, 0.0)))
        return p, pi * ease(T("flip", 1), T("flip", 1) + 0.6, t), up
    p = way(t, (S4, AWAY + V(0, 0.05, 0)), (T("third", 2) - 0.2, AWAY + V(0, 0.05, 0)), (T("third", 5), PORT + V(0, 0, 0.3)), (S5, PORT + V(0, 0, 0.03)), (S5 + 0.02, PORT + V(0, 0, -0.2)))
    up = float(way(t, (T("third", 2) - 0.25, 1.0), (T("third", 4), 0.0)))
    turn = pi + 0.5 * sin(5 * (t - S4)) * (t < T("third")) * 0.5 if t < T("third") else float(way(t, (T("third"), pi), (T("third", 1) + 0.3, 2 * pi)))
    return p, turn, up


def error_box(m, t):
    """Вікно помилки на екрані ноутбука."""
    if t < ERROR:
        return
    k = Kit(m, SW - V(0, 0.03, 0), -pi / 2, LS).sub(0, 0.05, -0.32, R=tilt(-0.22))
    pop = 0.6 + 0.4 * ease(0, 0.1, t - ERROR) + 0.08 * sin(pi * min(1, (t - ERROR) / 0.22))
    blink = (t - ERROR) % 0.5 < 0.32
    if not blink:
        k.box(0, 0.325, 0.03, 0.84, 0.52, 0.004, "#5a1420", GLOW)
    q = k.sub(0, 0.325, 0.036, s=pop)
    q.box(0, 0, 0, 0.8, 0.42, 0.012, "#fbfaf6", GLOW)
    q.box(0, 0.17, 0.008, 0.8, 0.08, 0.012, RED if blink else "#8a1f1a", GLOW)
    for a in (-1, 1):
        q.box(0.36, 0.17, 0.018, 0.05, 0.011, 0.006, CREAM, GLOW, R=roll(a * pi / 4))
    q.label(0.06, 0.07, 0.012, 0.6, 0.1, "ПРИСТРІЙ USB", "#fbfaf6")
    q.label(0.06, -0.03, 0.012, 0.6, 0.1, "НЕ РОЗПІЗНАНО", "#fbfaf6")
    q.turn(-0.31, 0.02, 0.008, [0.001, 0.065, 0.065, 0.001], [0, 0, 0.01, 0.01], RED if blink else "#ff8a5a", GLOW, R=tilt(pi / 2), n=21)
    for a in (-1, 1):
        q.box(-0.31, 0.02, 0.022, 0.08, 0.017, 0.006, CREAM, GLOW, R=roll(a * pi / 4))
    q.box(0.24, -0.145, 0.01, 0.2, 0.07, 0.012, "#3a6fb0", GLOW)
    q.label(0.24, -0.145, 0.02, 0.15, 0.055, "ОК", "#3a6fb0")


def home_scene(m, t):
    k = Kit(m, O)
    seat, yaw = SEAT, FACING
    side = rot(yaw) @ V(-1, 0, 0)                    # бік камери
    ahead = rot(yaw) @ V(0, 0, 1)
    if t < S6:
        p, turn, up = stick(t)
        R = rot(pi) @ tilt(0.0) @ rot(0.55 * up) @ tilt(0.35 * up)
        flash(m, p, turn, R, FS)
        hand = p - R @ V(0, 0, 1) * 6.6 * FS + V(0, -0.02, 0)
        push = bump(t, TRY1, 0.12) if t < S3 else 0.0
        lean = 0.2 - 0.12 * up + 0.05 * push
        lap = seat + ahead * 0.62 + V(0, 0.72, 0) - side * 0.3
        if t < S3:
            other = lap
            face = mood(t, [(0, "neutral"), (TRY1[1], "surprised"), (TRY1[2] + 0.05, "sad"), (T("flip", 1) + 0.5, "determined")])
            turn_h, nod = float(way(t, (S2, -0.55), (T("flip") + 0.1, -0.55), (T("flip") + 0.4, -0.3), (T("flip", 2) + 0.2, -0.3), (S3, -0.55))), 0.22 - 0.12 * up
        else:
            spread = ease(S4, S4 + 0.25, t) * (1 - ease(T("third") - 0.1, T("third") + 0.4, t))
            other = lerp(lap, seat + ahead * 0.55 - side * 0.35 + V(0, 1.25 + 0.06 * sin(13 * t), 0), spread)
            face = mood(t, [(0, "angry"), (T("two", 4), "surprised"), (T("third", 1), "determined"), (T("third", 5), "scared")])
            turn_h, nod = float(way(t, (S4, -0.35), (T("third", 2), -0.35), (T("third", 4), -0.55))) + 0.09 * sin(9 * t) * spread, 0.2 - 0.14 * up
        sit(m, t, ustyna, seat, yaw, turn=turn_h, nod=nod, lean=lean, hands=[hand, other], expression=lips(t, face, who="ustyna"))
        for h in TRY1:
            if t < S3 and 0 <= t - h < 0.4:
                EFFECTS["hit"].draw(m, PORT + V(0.0, 0.1, 0.1), t - h, s=0.3)
        return
    # після «проходьте»: видих, поворот до екрана, помилка
    flash(m, PORT + V(0, 0, -0.2), 0.0, rot(pi), FS)
    sigh = ease(S6 + 0.1, T("relief", 2), t) * (1 - ease(T("relief", 2) + 0.1, T("relief", 3), t))
    gone = ease(ERROR + 0.12, ERROR + 0.4, t)
    lap = [seat + ahead * 0.6 + s * side * 0.26 + V(0, 0.32, 0) for s in (1, -1)]
    top = [seat + ahead * 0.12 + s * side * 0.62 + V(0, 1.62, 0) for s in (1, -1)]
    wipe = seat + ahead * 0.72 + side * 0.5 + V(0, 1.62, 0)
    h0 = lerp(lap[0], wipe, ease(S6, S6 + 0.4, t) * (1 - ease(T("relief", 2) - 0.1, T("relief", 2) + 0.35, t)))
    hands = [h0, lerp(lap[1], top[1], gone)]          # ближча до камери рука не затуляє вікно
    face = mood(t, [(0, "happy"), (T("relief", 1) + 0.2, "smile"), (T("relief", 3), "happy"), (ERROR + 0.1, "shock")])
    turn_h = float(way(t, (S6, -0.75), (T("relief", 3) - 0.1, -0.7), (T("relief", 4) + 0.1, 0.3)))
    sit(m, t, ustyna, seat, yaw, turn=turn_h, nod=-0.18 * sigh + 0.04, lean=-0.13 * ease(S6, S6 + 0.5, t) + 0.1 * ease(T("relief", 3), T("relief", 5), t) - 0.16 * gone, hands=hands, expression=face)
    if S6 + 0.35 < t < S6 + 1.6:
        u = (t - S6 - 0.35) / 1.25
        for i in range(4):
            m.air.emit(SEAT + V(0.45 + 0.7 * u + 0.1 * i, 1.35 + 0.1 * i * u, 0.55 + 0.35 * u), 0.08 + 0.1 * u, 0.4 * (1 - u), 2, i)
    if ERROR + 0.15 < t:
        EFFECTS["exclaim"].draw(m, SEAT + V(0, 1.45, 0), t - ERROR - 0.15)
    error_box(m, t)


def animate(m, t):
    name = m.shot if isinstance(m.shot, str) else m.shot.name
    t = max(t, CUT[[s.name for s in shots].index(name)])      # розмиття руху не заглядає в попередню сцену
    if name.startswith("home"):
        home_scene(m, t)
    else:
        port_scene(m, t)


# ---------- камера ----------
def keys(*rows, base=(0, 0, 0)):
    b = V(*base)
    return [(t, tuple(b + V(*e)), tuple(b + V(*a)), f, *rest) for t, e, a, f, *rest in rows]


shots = [
    Shot("port_hook", S1, keys(
        (-0.3, (0.9, 5.7, -27.5), (0.3, 2.9, -5), 54),
        (0.0, (0.9, 5.55, -25.5), (0.3, 2.9, -5), 54),
        (0.75, (0.4, 4.5, -11.6), (-0.3, 2.45, -4), 50),
        (1.7, (0.2, 4.0, -9.3), (-0.55, 2.2, -4), 48),
        (2.75, (0.15, 3.95, -9.0), (-0.5, 2.2, -4), 48),
        (3.6, (0.2, 4.2, -10.2), (-0.1, 2.35, -4), 50),
        (4.35, (0.15, 4.0, -9.6), (-0.3, 2.3, -4), 50),
        (5.15, (0.0, 2.3, -5.7), (-1.15, 2.15, -2.2), 54),
        (6.2, (-0.55, 2.5, -4.78), (-1.2, 2.0, -2.2), 60),
        (7.2, (-1.4, 2.7, -4.76), (-1.05, 2.05, -2.2), 63),
        (8.6, (-2.1, 2.8, -4.72), (-0.95, 2.12, -2.2), 64),
    ), light="port_in", shadow=((0, 0, -4), 14), sd=0.16, fast=((0, 0.8), (4.45, 5.5))),
    Shot("home_try", S2, keys(
        (S2 - 0.2, (-0.55, 1.9, 1.95), (-0.32, 1.72, 0.7), 44),
        (S2 + 0.05, (-0.45, 2.0, 2.6), (-0.36, 1.75, 0.7), 44),
        (S2 + 0.75, (0.25, 2.6, 4.7), (-0.6, 2.0, 0.6), 44),
        (TRY1[2], (0.15, 2.55, 4.3), (-0.62, 2.0, 0.6), 44),
        (T("flip", 1), (-0.05, 2.55, 3.95), (-0.72, 2.12, 0.6), 44),
        (T("flip", 2) + 0.2, (-0.1, 2.45, 3.7), (-0.6, 2.05, 0.7), 44),
        (S3 - 0.08, (-0.24, 1.95, 1.75), (-0.3, 1.72, 0.6), 44),
        (S3 + 0.2, (-0.28, 1.8, 1.2), (-0.3, 1.71, 0.4), 44),
    base=O), light="evening", shadow=(tuple(O), 9), sd=0.15, fast=((S2, S2 + 0.5), (S3 - 0.45, S3))),
    Shot("port_gate", S3, keys(
        (S3 - 0.2, (0.4, 3.6, 2.6), (-0.6, 2.7, -4), 52),
        (S3 + 0.1, (0.45, 3.75, 3.6), (-0.6, 2.65, -4), 52),
        (S3 + 0.8, (0.5, 4.0, 5.2), (-0.5, 2.7, -4), 52),
        (T("try2") - 0.1, (0.45, 3.9, 4.8), (-0.55, 2.7, -4), 52),
        (T("try2", 2), (0.55, 3.5, 3.9), (-0.7, 2.55, -4), 52),
        (TRY2[2] + 0.1, (0.4, 3.4, 3.5), (-0.8, 2.5, -4), 52),
        (T("laugh"), (-0.6, 2.6, 1.9), (-1.25, 2.1, -2.0), 48),
        (SIP, (-1.15, 2.45, 1.35), (-1.35, 2.05, -2.0), 46),
        (T("tea", 4) - 0.1, (-0.9, 2.5, 1.45), (-1.25, 2.05, -2.0), 47),
        (T("tea", 5) + 0.15, (0.45, 3.4, 4.3), (-0.65, 2.55, -4), 52),
        (S4 + 0.3, (0.6, 3.6, 4.9), (-0.55, 2.6, -4), 52),
    ), light="port", shadow=((0, 0, -2), 12), sd=0.18, fast=((TRY2[0] - 0.1, TRY2[2] + 0.2),)),
    Shot("home_two", S4, keys(
        (S4 - 0.2, (0.45, 2.75, 3.6), (-0.8, 2.25, 0.6), 42),
        (T("two", 3), (0.2, 2.6, 3.2), (-0.8, 2.25, 0.6), 42),
        (T("third"), (0.0, 2.5, 3.1), (-0.72, 2.15, 0.65), 42),
        (T("third", 3), (0.35, 2.4, 3.3), (-0.5, 1.95, 0.7), 42),
        (T("third", 6), (0.2, 2.15, 2.7), (-0.42, 1.8, 0.8), 42),
        (S5 - 0.05, (0.0, 2.0, 2.15), (-0.32, 1.72, 0.75), 42),
        (S5 + 0.3, (-0.1, 1.9, 1.7), (-0.3, 1.71, 0.6), 42),
    base=O), light="evening", shadow=(tuple(O), 9), sd=0.2),
    Shot("port_pass", S5, keys(
        (S5 - 0.2, (0.0, 2.8, 2.0), (-0.95, 2.15, -2.2), 50),
        (NOD + 0.4, (0.1, 2.85, 2.3), (-0.85, 2.2, -2.2), 50),
        (BOOM - 0.1, (0.45, 3.3, 4.5), (-0.45, 2.6, -3.6), 54),
        (IN, (0.55, 3.6, 5.3), (-0.3, 2.85, -4.0), 54),
        (S6 + 0.3, (0.55, 3.6, 5.0), (-0.3, 2.85, -4.0), 54),
    ), light="port", shadow=((0, 0, -2), 12), sd=0.2),
    Shot("home_error", S6, keys(
        (S6 - 0.2, (0.5, 2.5, 3.9), (-0.85, 2.15, 0.5), 44),
        (T("relief", 1), (0.1, 2.55, 3.8), (-0.95, 2.15, 0.5), 44),
        (T("relief", 2) + 0.2, (-0.9, 2.75, 3.7), (-0.8, 2.15, 0.4), 45),
        (T("relief", 4), (-2.3, 3.0, 2.7), (-0.1, 2.3, 0.1), 46),
        (ERROR, (-1.62, 2.98, 1.36), (0.47, 2.3, 0.0), 44),
        (S7 - 0.4, (-1.45, 2.92, 1.3), (0.52, 2.27, 0.0), 44),
        (S7 + 0.3, (-1.36, 2.88, 1.22), (0.54, 2.27, 0.0), 43),
    base=O), light="evening", shadow=(tuple(O), 9), sd=0.22),
    Shot("port_lunch", S7, keys(
        (S7 - 0.2, (-0.15, 3.0, 3.3), (-0.95, 2.5, -2.2), 48),
        (OFF, (-0.2, 2.9, 3.1), (-0.85, 2.4, -2.2), 48),
        (SIGN + 0.2, (-0.3, 2.6, 4.3), (-0.55, 1.95, -2.0), 47),
        (LENGTH + 0.3, (-0.4, 2.5, 3.9), (-0.55, 1.98, -2.0), 46),
    ), light="port", shadow=((0, 0, -2), 12), sd=0.25),
]

scene = Scene(length=LENGTH, fps=30, shots=shots, world=world, animate=animate, cast=CAST, cues=(), music=0, max_cuts=6)


def titles(frame, t, lang="shorts"):
    """Версія для YouTube Shorts (film.py usb-vakhter dress shorts): питання-гачок на перші дві секунди, титри вже в кадрі."""
    if t < 2.0:
        import sys
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
        from cover import plate, stick as paste_on
        u = frame.shape[1] / 1080
        for text, size, colour, y in (("Чому USB не лізе", 104, (255, 255, 255), 0.17), ("з першого разу?", 108, (255, 209, 46), 0.23)):
            paste_on(frame, plate(text, size * u, colour), 0.5, y)
