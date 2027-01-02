"""«Пропустити заставку»: кнопка із серіалу з'явилась у житті. Дія - функція часу, усі моменти взяті зі слів."""
import json
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline

from engine import places, props as P
from engine.animation import mood, sit
from engine.camera import Shot, project
from engine.characters import load, measure, pose
from engine.characters.presets import role
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.kit import CEILING, CLOTH, GLASS, GLOW, PLANKS, SHINY, Kit, shade
from engine.lips import Lips
from engine.moves import act
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
WORDS = json.loads((HERE / "words.json").read_text(encoding="utf-8"))
LINES = {}
for _w in WORDS:
    LINES.setdefault(_w["line"], []).append(_w)


def T(line, i=0, edge="s"):
    return LINES[line][i][edge]


LENGTH = 40.2
lips = Lips(__file__)
CREAM, GOLD, RED, INK, STEEL, TEAL, WOOD, DARKWOOD = "#fff3d6", "#f0b92e", "#d23a2e", "#2b2733", "#a9adba", "#2f8f8a", "#b9804a", "#7a4a2c"

# ---------- герой у різному одязі й різного віку ----------
BODY = dict(torso=0.29, upperArm=0.215, foreArm=0.21, thigh=0.25, shin=0.24, headR=0.215, torsoW=1.0)


def tymish_as(name, hair="#5a3722", extras=(), skin="#f4cfa8", top=None, bottom=None, shoes=None, wear=(), brow=None):
    return load({
        "name": name, "body": BODY, "head": dict(shape="egg", skin=skin, hair=dict(style="curls", color=hair)),
        "face": dict(eyes="oval", brows="bushy", browColor=brow or hair, blush=1.3, extras=list(extras), beardColor=hair),
        "clothes": dict(top=top or dict(type="hoodie", color="#e2a02c"), bottom=bottom or dict(type="trousers", color="#3b5f7f"), shoes=shoes or dict(type="sneakers", color="#f6efe2")),
        "accessories": list(wear)})


sleepy = tymish_as("Тиміш у піжамі", top=dict(type="tee", color="#5fa8d6", pattern=dict(stripes="#eaf6ff")), bottom=dict(type="trousers", color="#5fa8d6"), shoes=dict(type="barefoot"))
tymish = tymish_as("Тиміш")
clerk = tymish_as("Тиміш на роботі", top=dict(type="jacket", color="#3e6b8f"), wear=[dict(type="tie", color=RED)])
AGES = [tymish,
        tymish_as("Тиміш 35", "#59402f", ["beard-stubble"]),
        tymish_as("Тиміш 45", "#7a6656", ["beard"]),
        tymish_as("Тиміш 55", "#a59c94", ["beard", "wrinkles"])]
old = tymish_as("Дід Тиміш", "#efece6", ["beard", "wrinkles"], skin="#eec39c", wear=[dict(type="glasses", color="#5a4a3a")])
granny = load({"name": "Пасажирка", "body": dict(torso=0.27, thigh=0.2, shin=0.19, headR=0.2, torsoW=1.15), "head": dict(shape="wide", skin="#f0c9a4", hair=dict(style="bun", color="#d9d4cc")),
               "face": dict(eyes="oval", brows="thin", extras=["wrinkles"]), "clothes": dict(top=dict(type="jacket", color="#8a4f7d"), bottom=dict(type="skirt", color="#4b4560"), shoes=dict(type="shoes", color="#33272a")),
               "accessories": [dict(type="beret", color="#c23b5a")]})
boss = role("boss").remix("Шеф")
QUEUE = [role(n).remix(s) for n, s in (("farmer", "Черга 1"), ("student", "Черга 2"), ("painter", "Черга 3"), ("grandpa", "Черга 4"))]
SLEEPERS = [role("gamer").remix("Колега 1"), role("scientist").remix("Колега 2")]
postwoman = role("nurse").remix("Поштарка", accessories=[dict(type="cap", color="#2f74d0", dark="#1f4f94")], clothes=dict(top=dict(type="jacket", color="#2f74d0")))
CAST = (sleepy, tymish, clerk, *AGES[1:], old, granny, boss, *QUEUE, *SLEEPERS, postwoman)


def way(t, *rows):
    """Точка або число, що плавно переходить між ключами (час, значення)."""
    out = np.asarray(rows[0][1], float)
    for (a, _), (b, q) in zip(rows, rows[1:]):
        if t > a:
            out = lerp(out, np.asarray(q, float), ease(a, b, t)) if t < b else np.asarray(q, float)
    return out


# ---------- кліки і сцени ----------
LAG = 0.1                                                    # від кліка до стрибка
C_BED, C_BUS, C_POST, C_MEET = 2.36, T("handy", 1, "e") + 0.02, T("post", 3) + 0.05, T("meet", 2) + 0.05
SPAM = [21.66, 22.12, 22.5, 22.84, 23.14, 23.4, 23.65, 23.89, 24.12, 24.35, 24.58, 24.81, 25.04, 25.3]
HOME = T("meet") - 0.1                                       # з вулиці на нараду: звичайна склейка
STOP = T("want") - 0.08
CLICKS = [C_BED, C_BUS, C_POST, C_MEET, *SPAM]
B, M, Q, S, N, Z = V(0, 0, 0), V(200, 0, 0), V(400, 0, 0), V(600, 0, 0), V(800, 0, 0), V(2000, 0, 0)
STOPS = {s: V(1000 + 200 * i, 0, 0) for i, s in enumerate(("autumn", "winter", "spring", "summer"))}
ORDER = ("autumn", "winter", "spring", "summer")
SHOW = [(-1.0, C_BED), (T("handy") - 0.55, C_BUS), (C_BUS + 0.45, C_POST), (T("meet") + 0.35, C_MEET), (T("want", 5), SPAM[-1]), (T("ask") - 0.1, T("answer") + 0.15)]
SWITCH = T("ask", 3) + 0.22                                  # напис змінюється
TEETH = T("teeth", 2) - 0.02
CAT = T("teeth", 4) - 0.12


# ---------- новий реквізит ----------
def parcel(m, place, yaw=0.0, s=1.0, w=0.95, h=0.62, d=0.7, tag="КРИХКЕ"):
    """Картонна посилка зі скотчем, наклейками й штрихкодом. Місце - низ коробки."""
    k = Kit(m, place, yaw, s)
    card = "#c89458"
    k.box(0, h / 2, 0, w, h, d, card)
    for sx in (-1, 1):
        k.box(sx * w * 0.247, h + 0.008, 0, w * 0.485, 0.018, d + 0.02, shade(card, 0.1))
        k.box(sx * (w / 2 + 0.004), h * 0.62, 0, 0.012, 0.12, 0.22, shade(card, -0.35))
    k.box(0, h + 0.02, 0, 0.13, 0.012, d + 0.03, "#ecd9a8", SHINY)
    for sz in (-1, 1):
        k.box(0, h * 0.8, sz * (d / 2 + 0.006), 0.13, h * 0.42, 0.012, "#ecd9a8", SHINY)
    k.label(-w * 0.2, h * 0.38, d / 2 + 0.012, w * 0.46, h * 0.3, tag, RED)
    k.box(w * 0.27, h * 0.36, d / 2 + 0.01, w * 0.34, h * 0.42, 0.01, "#ffffff")
    for i in range(9):
        k.box(w * (0.14 + 0.033 * i), h * 0.33, d / 2 + 0.018, 0.012 + 0.008 * (i % 3), h * 0.22, 0.006, INK)
    for i in range(3):
        k.box(w * 0.27, h * (0.5 + 0.045 * i), d / 2 + 0.018, w * (0.26 - 0.05 * i), 0.012, 0.006, "#8a8f9e")
    for x in (-w / 2, w / 2):
        for z in (-d / 2, d / 2):
            k.rod((x, 0.02, z), (x, h - 0.02, z), 0.012, shade(card, -0.25), n=7)
    k.path([(-0.3 * w, h + 0.03, -0.12), (-0.05 * w, h + 0.045, 0.02), (0.28 * w, h + 0.03, 0.16)], 0.012, "#8a5a38", n=7, bend=True)


def bus_seat(m, place, yaw=0.0, s=1.0, cover="#7d3f56"):
    """М'яке сидіння маршрутки в чохлі з бахромою і поручнем. Верх подушки 0.95."""
    k = Kit(m, place, yaw, s)
    k.soft(0, 0.8, 0.02, 1.12, 0.32, 1.05, cover, CLOTH, e=0.45, n=27)
    k.soft(0, 1.75, -0.5, 1.1, 1.75, 0.26, cover, CLOTH, e=0.4, n=27, R=tilt(-0.08))
    k.soft(0, 2.72, -0.58, 0.72, 0.42, 0.24, shade(cover, 0.12), CLOTH, e=0.55, n=23)
    k.soft(0, 2.78, -0.57, 0.76, 0.24, 0.27, CREAM, CLOTH, e=0.4, n=21)
    for i in range(3):
        k.soft((i - 1) * 0.33, 1.72, -0.35, 0.25, 1.35, 0.06, shade(cover, 0.18 if i == 1 else 0.08), CLOTH, e=0.5, n=15, rows=9)
        k.soft((i - 1) * 0.33, 0.97, 0.06, 0.25, 0.05, 0.85, shade(cover, 0.18 if i == 1 else 0.08), CLOTH, e=0.5, n=15, rows=7)
    for i in range(11):
        k.rod((-0.5 + 0.1 * i, 0.68, 0.55), (-0.5 + 0.1 * i, 0.52, 0.56), 0.018, GOLD, CLOTH, n=6)
    for x in (-0.42, 0.42):
        k.rod((x, 0, 0.3), (x, 0.66, 0.2), 0.045, STEEL, SHINY)
        k.rod((x, 0, -0.35), (x, 0.66, -0.3), 0.045, STEEL, SHINY)
        k.ball(x, 1.5, -0.33, 0.035, GOLD, SHINY, n=9, rows=7)
    k.path([(-0.5, 2.45, -0.74), (-0.46, 2.72, -0.8), (0.46, 2.72, -0.8), (0.5, 2.45, -0.74)], 0.04, GOLD, SHINY, bend=True)
    k.solid(0, -0.5, 1.1, 0.3, 2.6, name="bus seat")


def swing_handle(m, place, a=0.0, s=1.0):
    """Ремінь-тримач під стелею; a - кут гойдання."""
    k = Kit(m, place, 0, s).sub(0, 0, 0, R=roll(a))
    k.soft(0, -0.04, 0, 0.15, 0.12, 0.14, "#3b3f4c", e=0.4, n=11, rows=7)
    k.box(0, -0.3, 0, 0.075, 0.5, 0.025, "#54443f", CLOTH)
    for y in (-0.12, -0.24, -0.36, -0.48):
        k.box(0, y, 0.015, 0.05, 0.015, 0.006, GOLD)
    k.path([(-0.02, -0.55, 0), (-0.17, -0.78, 0), (-0.13, -0.87, 0), (0.13, -0.87, 0), (0.17, -0.78, 0), (0.02, -0.55, 0)], 0.032, "#f2efe6", SHINY, bend=True, n=11)
    k.ball(0, -0.55, 0, 0.05, RED, SHINY, n=11, rows=8)
    k.can(0, 0.0, 0, 0.1, 0.05, STEEL, SHINY, n=17)
    for x in (-1, 1):
        k.ball(0.055 * x, -0.04, 0.072, 0.014, GOLD, SHINY, n=9, rows=7)
        k.rod((0.032 * x, -0.07, 0.014), (0.032 * x, -0.53, 0.014), 0.005, CREAM, n=6)
    k.soft(0, -0.87, 0, 0.2, 0.07, 0.075, RED, e=0.6, n=17, rows=9)


def queue_board(m, place, number="847", s=1.0):
    """Табло електронної черги."""
    k = Kit(m, place, 0, s)
    k.soft(0, 0, 0, 2.5, 1.35, 0.24, "#343a4c", e=0.12, n=19)
    k.box(0, 0, 0.12, 2.3, 1.15, 0.02, "#151a28")
    k.label(0, 0.33, 0.14, 2.0, 0.3, "ЗАРАЗ ІДЕ НОМЕР", "#151a28")
    k.label(0, -0.17, 0.14, 1.5, 0.66, number, "#5a1712")
    for x in (-0.8, 0.8):
        k.rod((x, 0.66, 0), (x, 1.25, 0), 0.03, STEEL, SHINY)
        k.can(x, 1.2, 0, 0.09, 0.05, STEEL, SHINY, n=13)
        k.ball(x * 1.38, -0.5, 0.13, 0.03, (GOLD, "#5fd08a")[x > 0], GLOW, n=9, rows=7)
    for i in range(7):
        k.box(-1.0 + 0.12 * i, -0.62, 0.128, 0.07, 0.02, 0.01, "#596078")


def day_sheet(m, place, text="ПОНЕДІЛОК", note="", colour=RED, s=1.0):
    """Відривний календар із днем тижня."""
    k = Kit(m, place, 0, s)
    k.box(0, 0, 0, 2.2, 1.7, 0.08, DARKWOOD)
    k.box(0, -0.08, 0.05, 2.02, 1.36, 0.04, "#fffdf5")
    k.box(0, 0.62, 0.08, 2.02, 0.34, 0.03, colour)
    k.label(0, 0.62, 0.1, 2.02, 0.34, note or "СЬОГОДНІ", colour)
    k.label(0, 0.02, 0.08, 1.9, 0.62, text, "#fffdf5")
    for i in range(5):
        for j in range(2):
            k.box(-0.7 + 0.35 * i, -0.45 - 0.17 * j, 0.075, 0.2, 0.09, 0.01, colour if (i + j) % 4 == 0 else "#a9adba")
    for x in (-0.6, 0, 0.6):
        k.path([(x, 0.78, 0.13), (x, 0.92, 0.08), (x, 0.86, -0.02)], 0.028, STEEL, SHINY, bend=True, n=9)
    for i in range(3):
        k.box(0.01 * i, -0.77 - 0.012 * i, 0.03, 2.0, 0.02, 0.05, shade("#fffdf5", -0.06 * i))


def dentures(m, place, yaw=0.0, open=0.3, s=1.0):
    """Вставна щелепа: рожеві ясна і два ряди зубів."""
    k = Kit(m, place, yaw, s)
    for side, a in ((1, -open), (-1, open * 0.4)):
        g = k.sub(0, 0.02 * side, -0.12, R=tilt(a))
        arc = [(0.2 * sin(u), 0.03 * side, 0.12 + 0.17 * cos(u)) for u in np.linspace(-1.75, 1.75, 15)]
        g.path(arc, 0.058, "#ef7f8f", SHINY, n=11)
        g.sheet([[(x * q, 0.06 * side, 0.1 + (z - 0.1) * q) for x, _, z in arc] for q in (0.05, 0.6, 1.0)], "#e36f80", SHINY)
        for i, u in enumerate(np.linspace(-1.55, 1.55, 10)):
            w = 0.036 + 0.008 * (3 < i < 6)
            g.soft(0.205 * sin(u), -0.035 * side, 0.12 + 0.175 * cos(u), 0.062, 0.085, 0.045, "#fffdf2", SHINY, e=0.5, n=9, rows=7, R=rot(u))
            g.ball(0.215 * sin(u), 0.02 * side, 0.12 + 0.185 * cos(u), (w * 0.6, 0.016, 0.02), "#f59aa7", SHINY, n=7, rows=5)


def judge_cat(m, place, yaw=0.0, head=0.0, nod=0.0, lids=0.55, t=0.0, s=1.0, colour="#8d93ad"):
    """Кіт, який засуджує: примружені очі, насуплені брови, голова повертається окремо. Дивиться на +Z."""
    k = Kit(m, place, yaw, s)
    light, dark = "#f4efe6", shade(colour, -0.3)
    k.ball(0, 0.42, 0, (0.28, 0.47, 0.33), colour, R=tilt(0.12))
    k.ball(0, 0.24, -0.08, (0.34, 0.26, 0.34), colour)
    k.ball(0, 0.5, 0.16, (0.17, 0.3, 0.17), light)
    for x in (-0.11, 0.11):
        k.path([(x, 0.6, 0.17), (x, 0.35, 0.25), (x, 0.07, 0.27)], [0.09, 0.066, 0.06], colour, bend=True)
        k.ball(x, 0.05, 0.31, (0.075, 0.055, 0.1), light, n=13, rows=9)
        k.ball(2.4 * x, 0.06, 0.12, (0.09, 0.06, 0.15), light, n=13, rows=9)
        for j in (-1, 1):
            k.rod((x + 0.025 * j, 0.06, 0.4), (x + 0.025 * j, 0.09, 0.39), 0.007, INK, n=5)
    for i in range(4):
        r = 0.34 - 0.03 * i
        k.path([(r * 0.86 * sin(b), 0.34 + 0.13 * i, -0.02 - r * cos(b)) for b in np.linspace(-1.1, 1.1, 9)], 0.02, dark, n=5)
    q = 0.12 * sin(2.6 * t)
    k.path([(0.05, 0.12, -0.3), (0.42, 0.1, -0.28), (0.58, 0.2 + 0.3 * abs(q), -0.05 + q), (0.52, 0.42 + abs(q), 0.05 + q)], [0.075, 0.08, 0.075, 0.05], colour, bend=True)
    k.ball(0.52, 0.45 + abs(q), 0.05 + q, (0.055, 0.075, 0.055), light, n=11, rows=8)
    k.turn(0, 0.74, 0.03, [0.17, 0.21, 0.21, 0.17], [0, 0, 0.065, 0.065], RED, n=21)
    k.ball(0, 0.73, 0.24, 0.055, GOLD, SHINY, n=11, rows=8)
    h = k.sub(0, 1.05, 0.05, R=rot(head) @ tilt(nod))
    h.ball(0, 0, 0, (0.36, 0.3, 0.32), colour)
    h.ball(0, -0.13, 0.17, (0.2, 0.13, 0.15), light)
    h.path([(0, 0.08, 0.298), (0, 0.17, 0.252), (0, 0.25, 0.165), (0, 0.285, 0.08)], [0.012, 0.03, 0.04, 0.02], light, n=9, bend=True)
    for x in (-1, 1):
        h.ball(0.15 * x, 0.045, 0.255, (0.088, 0.098, 0.06), "#cfe05a", SHINY, n=17, rows=11)
        h.ball(0.15 * x, 0.02, 0.3, (0.036, 0.062, 0.022), INK, n=11, rows=8)
        h.ball(0.165 * x, 0.065, 0.318, 0.013, "#ffffff", GLOW, n=6, rows=5)
        a = np.linspace(np.arcsin(1 - 2 * min(lids, 0.98)), pi / 2 - 0.05, 9)
        h.turn(0.15 * x, 0.045, 0.255, [0.098 * cos(b) for b in a], [0.108 * sin(b) for b in a], shade(colour, -0.12), n=25, depth=0.72)
        h.path([(0.045 * x, 0.12, 0.3), (0.14 * x, 0.165, 0.285), (0.24 * x, 0.2, 0.225)], [0.02, 0.026, 0.014], dark, n=8, bend=True)
        h.turn(0.21 * x, 0.18, 0, [0.13, 0.075, 0.001], [0, 0.16, 0.29], colour, R=roll(-0.25 * x), n=11)
        h.turn(0.215 * x, 0.2, 0.05, [0.08, 0.001], [0, 0.19], "#f0a9a9", R=roll(-0.25 * x), n=9)
        h.path([(0, -0.1, 0.325), (0.05 * x, -0.165, 0.31), (0.12 * x, -0.19, 0.27)], 0.012, INK, n=5, bend=True)
        for d in (-1, 0, 1):
            h.rod((0.1 * x, -0.09, 0.29), (0.5 * x, -0.1 + 0.07 * d, 0.22), 0.008, CREAM, n=5)
    h.ball(0, -0.055, 0.33, (0.042, 0.03, 0.03), "#e88a8a", SHINY, n=11, rows=8)


def swim_ring(m, place, R=None, s=1.0):
    """Надувний круг із качечкою на поясі."""
    k = Kit(m, place, s=s, R=R)
    n = 14
    for i in range(n):
        a = np.linspace(i, i + 1, 5) * 2 * pi / n
        k.path([(0.5 * sin(u), 0, 0.46 * cos(u)) for u in a], 0.155, (RED, "#fffdf5")[i % 2], SHINY, n=13)
    k.path([(0, 0.05, 0.55), (0, 0.27, 0.66), (0, 0.42, 0.68)], [0.12, 0.09, 0.085], GOLD, SHINY, bend=True)
    k.ball(0, 0.5, 0.7, (0.15, 0.14, 0.15), GOLD, SHINY)
    k.soft(0, 0.47, 0.87, 0.14, 0.05, 0.13, "#ef7d22", SHINY, e=0.6, n=11, rows=7)
    for x in (-1, 1):
        k.ball(0.075 * x, 0.54, 0.82, 0.025, INK, SHINY, n=9, rows=7)
    k.can(0.32, 0.1, -0.42, 0.03, 0.08, "#fffdf5", SHINY, n=9)


def holiday_case(m, place, yaw, colour):
    """Валіза з табличкою; місце - ручка на висоті 0.95."""
    P.suitcase(m, place, yaw, colour=colour, w=1.15)
    Kit(m, place, yaw).label(0, -0.24, 0.225, 0.52, 0.2, "НА МОРЕ", colour)


def blanket(m, place, s=1.0, colour="#3f63a8"):
    """Ковдра в зірках, під якою лежать ноги."""
    k = Kit(m, place, 0, s)
    x, z = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-0.55, 2.38, 45))
    legs = np.exp(-((x * 1.36 / 0.72) ** 4)) * (0.47 - 0.33 * np.clip((z - 0.15) / 0.7, 0, 1) - 0.14 * np.clip((z - 1.4) / 0.5, 0, 1))
    y = 1.25 + legs + 0.03 * np.sin(5 * z + 3 * x) + 0.02 * np.sin(11 * x) - 0.6 * np.clip((np.abs(x) - 0.88) / 0.12, 0, 1) ** 2
    q = np.stack((x * 1.36, y, z), 2)
    k.sheet(q[::-1], colour, CLOTH)
    g = np.random.default_rng(3)
    for _ in range(46):
        i, j = g.integers(2, 43), g.integers(5, 36)
        p = q[i, j]
        for a in range(5):
            k.ball(p[0] + 0.045 * cos(a * 1.257), p[1] + 0.012, p[2] + 0.045 * sin(a * 1.257), (0.034, 0.012, 0.034), GOLD, CLOTH, n=7, rows=5)
    k.path([(-1.3, 1.29, -0.52), (-0.95, 1.33, -0.54), (-0.6, 1.68, -0.55), (0, 1.76, -0.55), (0.6, 1.68, -0.55), (0.95, 1.33, -0.54), (1.3, 1.29, -0.52)], 0.1, "#eaf2ff", CLOTH, bend=True, n=13)


# ---------- спальня ----------
def bedroom(m):
    k = Kit(m, B)
    places.room(k, 11.5, 8.6, 6.4, "#e9b98a", panel="#b56a4a", floor="boards", trim="#fff0d2")
    P.bed(m, k.at(0, 0, -1.3), colour="#7f9fd8", w=2.7, frame=DARKWOOD)
    P.window(m, k.at(-3.35, 2.1, -4.22), w=2.5, h=2.9, scene="day", curtain=TEAL)
    P.window(m, k.at(3.35, 2.1, -4.22), w=2.5, h=2.9, scene="day", curtain=TEAL)
    P.picture(m, k.at(0, 4.35, -4.22), w=1.9, h=1.25, text="ЩЕ П'ЯТЬ ХВИЛИН", colour="#ffd58a")
    places._bulbs(k, (-5.6, 5.75, -4.1), (0, 5.75, -4.1), 0.35, 13)
    places._bulbs(k, (0, 5.75, -4.1), (5.6, 5.75, -4.1), 0.35, 13)
    P.cupboard(m, k.at(2.35, 0, -3.35), w=1.2, h=1.25, d=0.95, colour=WOOD)
    P.alarm_clock(m, k.at(2.2, 1.25, -3.2), hour=7.0)
    P.cup(m, k.at(2.62, 1.25, -3.1), 0.5, colour=TEAL)
    P.cupboard(m, k.at(-2.35, 0, -3.35), w=1.2, h=1.25, d=0.95, colour=WOOD)
    P.desk_lamp(m, k.at(-2.35, 1.25, -3.4), 0.5, colour=RED)
    P.plant(m, k.at(-4.7, 0, -3.3), h=2.3, pot=TEAL)
    P.bookshelf(m, k.at(4.9, 0, -3.8), w=1.6, h=3.0, colour=WOOD, seed=9)
    P.guitar(m, k.at(4.4, 0.75, -1.9), -0.5)
    P.rug(m, k.at(0.2, 0, 2.4), w=6.0, d=3.0, colours=(TEAL, CREAM, "#e2733c"))
    P.backpack(m, k.at(2.6, 0, 0.4), -0.5, s=0.95, colour="#e2733c")
    P.ball(m, k.at(-2.7, 0, 0.7), 0.38)
    P.skateboard(m, k.at(-3.3, 0.02, -1.0), 0.6)
    for i, x in enumerate((-0.85, 0.95)):
        places._paper(k, x * 1.75, 3.35, -4.2, colour=(CREAM, "#dff0f8")[i], kind=i + 1, a=0.1 * (-1) ** i)
    blanket(m, k.at(0, 0, -1.3))


# ---------- маршрутка ----------
def minibus(m):
    k = Kit(m, M)
    wall, trim = "#e8dcc0", "#c9843c"
    k.box(0, -0.06, -0.5, 5.6, 0.12, 13.5, "#6b6f7f")
    for i in range(22):
        k.box(0, 0.005, -6.8 + 0.6 * i, 5.3, 0.02, 0.05, "#585c6b")
    k.box(-0.0, 0.015, -0.5, 1.0, 0.03, 13.0, "#a5372f", CLOTH)
    for s in (-1, 1):
        k.box(2.72 * s, 0.75, -0.5, 0.16, 1.5, 13.4, wall, PLANKS)
        k.box(2.62 * s, 1.52, -0.5, 0.14, 0.1, 13.4, trim)
        k.box(2.72 * s, 4.3, -0.5, 0.16, 0.9, 13.4, wall)
        k.box(2.62 * s, 3.86, -0.5, 0.12, 0.08, 13.4, trim)
        for i in range(6):
            z = -6.9 + 2.55 * i
            k.box(2.7 * s, 2.7, z, 0.2, 2.5, 0.26, wall)
            k.rod((2.6 * s, 1.6, z), (2.6 * s, 3.8, z), 0.03, STEEL, SHINY)
            if i < 5:                                          # штора з бахромою, фірмовий знак маршрутки
                y, u = np.meshgrid(np.linspace(0, 1, 7), np.linspace(0, 1, 25), indexing="ij")
                for side in (0, 1):
                    c = z + 0.18 + (0.0 if side == 0 else 1.65)
                    k.sheet(np.stack((2.56 * s + 0.05 * np.sin(u * 26), 3.82 - 1.95 * y, c + 0.55 * u + (0.1 * y if side else -0.02)), 2)[:: s], "#b8405a", CLOTH)
                for j in range(12):
                    k.rod((2.55 * s, 3.8, z + 0.25 + 0.19 * j), (2.55 * s, 3.62, z + 0.25 + 0.19 * j), 0.022, GOLD, CLOTH, n=6)
        k.rod((1.15 * s, 4.32, -6.8), (1.15 * s, 4.32, 5.6), 0.05, GOLD, SHINY)
        for i in range(5):
            k.rod((1.15 * s, 4.32, -5.6 + 2.6 * i), (1.15 * s, 4.7, -5.6 + 2.6 * i), 0.035, GOLD, SHINY)
    k.box(0, 4.8, -0.5, 5.6, 0.16, 13.5, "#f3ead6", CEILING)
    for i in range(6):
        k.box(0, 4.7, -6.0 + 2.4 * i, 5.3, 0.06, 0.12, trim, CEILING)
        k.soft(0, 4.68, -4.8 + 2.4 * i, 1.3, 0.1, 0.4, "#fff7d8", GLOW, e=0.5, n=15, rows=7)
    # Задня стінка з вікном, килим і написи.
    k.box(0, 0.95, -7.0, 5.5, 1.9, 0.16, wall, PLANKS)
    k.box(0, 4.35, -7.0, 5.5, 0.9, 0.16, wall)
    for x in (-2.55, 0, 2.55):
        k.box(x, 2.9, -7.0, 0.36 if x else 0.16, 2.2, 0.18, wall)
    k.label(0, 4.33, -6.88, 3.9, 0.52, "ТИХІШЕ СКАЖЕШ — ДАЛІ ДОЇДЕШ", "#a5372f")
    k.label(-1.35, 1.35, -6.88, 1.7, 0.5, "МАРШРУТ № 7", GOLD)
    k.label(1.35, 1.35, -6.88, 1.9, 0.5, "ДВЕРИМА НЕ ГРЮКАТИ", CREAM)
    for x, z, c in ((0, -0.1, "#5a4a86"), (1.4, -0.1, "#7d3f56"), (-1.45, -2.6, "#7d3f56"), (1.4, -2.6, "#5a4a86"), (0, -5.0, "#7d3f56"), (1.4, -5.0, "#5a4a86"), (-1.45, -5.0, "#5a4a86")):
        bus_seat(m, k.at(x, 0, z), cover=c)
    for s in (-1, 1):
        k.rod((0.72 * s, 0, 1.35), (0.72 * s, 4.7, 1.35), 0.055, GOLD, SHINY) if s < 0 else None
    k.box(-1.95, 0.5, 0.2, 0.9, 1.0, 0.9, "#8a8f9e")
    k.box(-1.95, 1.02, 0.2, 0.95, 0.06, 0.95, "#6b6f7f")
    P.sack(m, k.at(-1.95, 1.05, 0.2), 0.3, s=0.75)
    P.food(m, k.at(-1.75, 1.8, 0.35), 0.5, s=0.9, kind="cabbage")


def outside(m, t):
    """Місто, що біжить за вікнами маршрутки."""
    k = Kit(m, M)
    k.box(0, -0.6, -6, 60, 0.1, 46, "#7b7f8c")
    for s in (-1, 1):
        for i in range(8):
            z = (i * 5.2 + 7.5 * t * -1) % 41.6 - 26
            c = ("#e9b87a", "#d98f7a", "#9fc3c9", "#e8d9a8", "#b9a3cf", "#8fbf9a", "#e6a35c", "#c7cfdc")[i]
            k.box(6.6 * s, 2.6, z, 3.0, 6.2 + (i % 3), 4.6, c)
            for a in range(3):
                for b in range(2):
                    k.box((6.6 - 1.52) * s, 1.4 + 1.9 * b, z - 1.4 + 1.4 * a, 0.06, 1.0, 0.7, "#fff0b8" if (a + b + i) % 3 else "#5f86a8")
            k.rod((4.0 * s, -0.5, z + 2.5), (4.0 * s, 2.0, z + 2.5), 0.12, DARKWOOD)
            k.ball(4.0 * s, 2.9, z + 2.5, (0.9, 1.15, 0.9), ("#5fa544", "#77b34c")[i % 2], n=15, rows=10)


# ---------- пошта ----------
def post(m):
    k = Kit(m, Q)
    places.room(k, 13, 10, 6.2, "#f2dca6", panel="#2f74d0", floor="tiles", trim="#fffdf5", paper=False)
    k.box(0.4, 5.25, -4.85, 5.0, 0.95, 0.14, "#2f74d0")
    k.box(0.4, 5.25, -4.77, 4.8, 0.78, 0.04, "#2459a8")
    k.label(0.4, 5.25, -4.73, 4.6, 0.7, "ПОШТА", "#2f74d0")
    places.counter(k.sub(1.9, 0, -2.9), w=4.4, colour="#2f74d0")
    k.label(0.55, 2.02, -2.45, 1.5, 0.62, "ПЕРЕРВА 5 ХВ", RED)
    g = np.random.default_rng(5)
    for i in range(3):                                         # стелажі з посилками
        x = -4.9 + 2.35 * i
        for y in (0.15, 1.35, 2.55, 3.75):
            k.box(x, y, -4.35, 2.2, 0.1, 1.0, WOOD)
        for s in (-1, 1):
            k.box(x + 1.08 * s, 2.0, -4.35, 0.1, 4.0, 1.0, DARKWOOD)
        for y in (0.2, 1.4, 2.6):
            for j in range(2):
                parcel(m, k.at(x - 0.5 + 1.0 * j, y, -4.3), 0.15 * (g.random() - 0.5), w=0.75 + 0.2 * g.random(), h=0.5 + 0.35 * g.random(), tag=("КРИХКЕ", "НЕ КИДАТИ", "ВЕРХ", "ЧЕКАЄ")[(i + j) % 4])
    P.poster(m, k.at(5.0, 3.6, -4.9)) if hasattr(P, "poster") else P.picture(m, k.at(5.0, 3.9, -4.88), w=1.3, h=1.6, text="ПИШІТЬ ЛИСТИ", colour="#ffd58a")
    P.clock(m, k.at(3.75, 4.55, -4.88), hour=11.4, r=0.42)
    queue_board(m, k.at(-1.45, 4.42, -4.25), s=0.66)
    for i in range(4):                                         # стрічка черги
        x, z = -1.45 + 0.1 * i, 1.2 - 1.45 * i
        k.turn(x - 0.6, 0, z, [0.001, 0.26, 0.24, 0.05, 0.045, 0.045, 0.08, 0.001], [0, 0, 0.05, 0.09, 0.1, 1.3, 1.36, 1.42], GOLD, SHINY, n=21)
        if i < 3:
            k.path([(x - 0.6, 1.25, z), (x - 0.55, 1.0, z - 0.72), (x - 0.5, 1.25, z - 1.45)], 0.045, RED, CLOTH, bend=True)
    P.plant(m, k.at(5.4, 0, -3.8), h=2.4, pot=GOLD)
    P.bench(m, k.at(4.9, 0, -0.4), -pi / 2, w=2.4)
    P.scales(m, k.at(3.4, 1.59, -2.9))
    for i in range(4):
        parcel(m, k.at(4.4 + 0.25 * (i % 2), 0.62 * (i // 2), 2.0 - 1.0 * (i % 2)), 0.3 * i, w=0.95, h=0.62, tag="ЧЕКАЄ")


# ---------- кімната нарад ----------
def meeting(m):
    k = Kit(m, N)
    places.room(k, 12.5, 9, 6.0, "#bfd0c4", panel="#54796c", floor="floor", trim="#fbf6e8", paper=False)
    k.box(0.1, 3.75, -4.38, 5.0, 2.9, 0.12, "#33394a")                      # екран
    P.window(m, k.at(4.7, 2.0, -4.42), w=2.0, h=2.9, scene="day", curtain="#e8c04a")
    P.table(m, k.at(0, 0, 0.35), w=5.4, d=2.1, h=1.55, colour="#a8653a")
    for x in (-1.6, 0.0, 1.6):
        P.office_chair(m, k.at(x, 0, -1.25), 0, colour=("#c24a3c", "#3a4a6b", "#c24a3c")[int(x > -1) + int(x > 1)])
    P.plant(m, k.at(-5.3, 0, -3.4), h=2.8, pot="#e8c04a")
    P.flipchart(m, k.at(-4.2, 0, -1.9), 0.5, text="СИНЕРГІЯ", line="ще 264 слайди")
    for x, c in ((-1.75, "#c24a3c"), (1.4, "#3e6b8f")):
        P.cup(m, k.at(x, 1.55, 0.75), 0.6, colour=c)
    P.laptop(m, k.at(-1.95, 1.55, 0.1), pi)
    for i in range(3):                                                       # стоси звітів
        for j in range(4 + 2 * i):
            k.box(1.95 + 0.42 * (i - 1) * 1.5, 1.575 + 0.035 * j, 0.55 - 0.3 * (i % 2), 0.5, 0.03, 0.68, ("#fffdf5", "#eef3ff")[j % 2], R=rot(0.12 * sin(2.3 * j + i)))
    for x in (-2.6, 2.6):
        P.ceiling_lamp(m, k.at(x, 6.0, -0.8), drop=0.9, colour="#e8c04a")
    places.radiator(k.sub(4.7, 0, -4.42), 1.7)
    P.bin(m, k.at(3.5, 0, -3.7))


# ---------- зупинка в чотирьох порах року ----------
def bus_stop(m, season):
    k = Kit(m, STOPS[season])
    snow = season == "winter"
    places.ground(m, "snow" if snow else "paving", 60, 13, k.at(0, 0, -0.5))
    places.ground(m, "asphalt", 60, 8, k.at(0, -0.12, 9.5))
    places._curb(k, 6.0)
    places.building(m, k.at(-5.4, 0, -7.6), w=8, floors=4, colour="#e8a27a", shop="КАВА", awning=(TEAL, CREAM))
    places.building(m, k.at(3.4, 0, -7.6), w=9, floors=3, colour="#9fc3c9", shop="ОПТИКА", awning=(GOLD, CREAM), brick=True)
    for x in (-15, 13):
        places.building(m, k.at(x, 0, -8.5), w=9, floors=4, colour="#e8d9a8", fine=False)
    for i, (x, z) in enumerate(((-3.6, -3.1), (5.6, -2.7), (-9.5, -3))):
        places._tree(k, x, 0, z, season, i + 2, "tree", 5.4)
    P.billboard(m, k.at(0.1, 0.25, -4.1), text="МОРЕ", line="чекає саме тебе", colour="#3fa9d6")
    P.street_lamp(m, k.at(-5.8, 0, -1.2), 0)
    P.bench(m, k.at(-3.0, 0, -1.9), w=2.2)
    P.bin(m, k.at(4.0, 0, -2.4))
    holiday_case(m, k.at(-1.2, 0.95, 0.1), 0.25, "#c4512f")
    if snow:
        for i in range(18):
            a = 2.4 * i
            k.ball(-7 + 0.85 * i, 0.04, -2.6 + 0.8 * sin(a), (0.7, 0.2 + 0.08 * sin(3 * a), 0.5), "#f4f8ff", CLOTH, n=13, rows=8)
        P.snowman(m, k.at(3.0, 0, -1.0), -0.3, s=0.85)
        k.ball(-1.2, 0.86, 0.1, (0.62, 0.1, 0.26), "#f4f8ff", CLOTH)
    else:
        places.litter(k, season, 3, 170, stones=0)
        if season != "autumn":
            P.flowers(m, k.at(-3.6, 0, -3.1), n=26, w=1.7, d=1.4, seed=5, s=1.1)
            P.flowers(m, k.at(5.6, 0, -2.7), n=26, w=1.7, d=1.4, seed=8, s=1.1)
        else:
            P.sack(m, k.at(3.2, 0, -1.3), 0.4)
            k.leaves(3.2, 1.1, -1.3, 0.5, "#e2852c", 50, 0.25)
    if season == "summer":
        P.umbrella(m, k.at(3.1, 1.5, -1.2))
        P.ice_cream(m, k.at(-3.3, 1.15, -1.75), 0.3)


# ---------- парк ----------
SEAT = Z + V(-0.62, 0.95, -0.93)
CATSPOT = Z + V(0.78, 0.98, -0.9)


def the_park(m):
    places.park(m, Z, season="autumn")
    k = Kit(m, Z)
    places.ground(m, "dirt", 15, 4.2, k.at(0, 0.035, -1.9))
    P.bench(m, k.at(0, 0.02, -1.0), w=3.4, colour="#8a5a38")
    holiday_case(m, k.at(-2.3, 0.95, -0.35), 0.35, "#a4583e")
    k.leaves(-2.3, 0.95, -0.35, 0.3, "#d9702c", 16, 0.2)
    P.bird(m, k.at(2.5, 0, 0.9), -2.2)
    for i in range(16):
        a = 2.399 * i
        k.leaves(0.35 * i**0.5 * 1.25 * cos(a) - 0.2, 0.05, 0.6 + 0.3 * i**0.5 * sin(a), 0.1, ("#d9702c", "#e8a83a", "#b8452c")[i % 3], 4, 0.22, seed=i)


def world(m):
    bedroom(m)
    minibus(m)
    post(m)
    places.street(m, S, season="autumn")
    meeting(m)
    for s in ORDER:
        bus_stop(m, s)
    the_park(m)


# ---------- рука і кнопка ----------
BUTTON = (0.5, 0.565)                                       # місце кнопки в кадрі


def shoulder(spec, o, yaw, top=None):
    b = measure(spec)
    hip = b.hip if top is None else top + 0.17 * b.width
    return V(*o) * V(1, 0, 1) + rot(yaw) @ V(0.3, 0, 0.05) + V(0, hip + b.shoulder, 0), 0.97 * (b.upper + b.fore)


def touch(t, spec, o, yaw, rest, top=None, clicks=CLICKS, windows=SHOW):
    """Права рука тягнеться туди, де кнопка висить у кадрі, і тицяє в неї."""
    sh, reach = shoulder(spec, o, yaw, top)
    eye, basis, lens, _, _ = project(SHOT_AT(t).spline(t))
    x, y = 2 * BUTTON[0] - 1 + 0.1, 1 - 2 * BUTTON[1] - 0.05
    d = basis @ V(x * lens * 9 / 16, y * lens, -1)
    d /= np.linalg.norm(d)
    along = (sh - eye) @ d
    near = eye + d * along
    gap = np.linalg.norm(near - sh)
    goal = near - d * np.sqrt(max(0, reach**2 - gap**2)) if gap < reach else sh + (near - sh) / gap * reach
    ready = lerp(sh + V(0.12, -0.35, 0.0), goal, 0.72)
    up = 0.0
    for a, b in windows:
        if a <= t <= b + 0.6:
            first = min((c for c in clicks if a < c <= b + 0.01), default=None)
            if first is not None:
                up = max(up, ease(max(a, first - 0.62), first - 0.16, t))
    jab = max((ease(c - 0.11, c - 0.01, t) * (1 - ease(c + 0.03, c + 0.13, t)) for c in clicks), default=0.0)
    return lerp(np.asarray(rest, float), lerp(ready, goal, jab), up), up


# ---------- дія ----------
def leaf(k, x, y, z, t, i):
    """Листок, що падає й крутиться."""
    c = ("#d9702c", "#e8a83a", "#b8452c")[i % 3]
    R = rot(1.3 * t + i) @ tilt(1.1 * sin(2 * t + i))
    g = k.sub(x, y, z, R=R)
    g.sheet([[(0.13 * u, 0.03 * abs(v) - 0.03 * u * u, 0.075 * v * (1 - u * u) ** 0.7) for v in (-1, 0, 1)] for u in np.linspace(-1, 1, 9)], c, CLOTH)
    g.rod((-0.2, -0.03, 0), (-0.1, -0.01, 0), 0.008, shade(c, -0.3), n=5)


def in_bed(m, t):
    seat = B + V(0, 1.22, -2.35)
    b = measure(sleepy)
    stretch = 1 - ease(0.75, 1.25, t)
    wave = 0.06 * sin(9 * t) * stretch
    sh, _ = shoulder(sleepy, seat, 0, 1.22)
    up = [sh + V(-1.0 + wave, 0.95, 0.1), sh + V(0.45 + wave, 0.95, 0.1)]
    lap = [seat + V(-0.55, 0.66, 0.8), seat + V(0.55, 0.66, 0.8)]
    hands = [lerp(q, p, stretch) for p, q in zip(up, lap)]
    hands[1], _ = touch(t, sleepy, seat, 0, hands[1], top=1.22)
    face = mood(t, [(0, "joy"), (0.62, "surprised"), (1.35, "smug")])
    if t < 0.62:
        face["blink"] = 1.0 - ease(0.4, 0.6, t)
    feet = [(seat * V(1, 0, 1) + V(0.24 * d, 1.12, 1.15), None) for d in (-1, 1)]
    bob = (1.22 + 0.17 * b.width - b.hip) / b.size
    pose(m, t, sleepy, seat * V(1, 0, 1), 0, nod=0.12 * ease(0.6, 0.9, t) - 0.12 * stretch, lean=-0.08 * stretch, bob=bob, feet=feet, hands=hands, expression=face)
    if t < 0.7:
        EFFECTS["snore"].draw(m, seat + V(0.35, 2.1, 0), t + 0.6)


def in_bus(m, t):
    outside(m, t)
    hop = 0.035 * sin(23 * t) * (0.5 + 0.5 * sin(3.1 * t)) + 0.02 * sin(9 * t)
    sway = 0.05 * sin(2.3 * t)
    for i in range(5):
        for s in (-1, 1):
            swing_handle(m, M + V(1.15 * s, 4.28, -4.6 + 2.0 * i), 0.28 * sin(2.3 * t + 0.4 * i) + 0.06 * sin(11 * t + i))
    seat = M + V(0, 0.95 + hop, 0.02)
    sip = ease(T("bus", 8) + 0.05, T("bus", 8) + 0.35, t) * (1 - ease(T("handy") - 0.35, T("handy") - 0.05, t))
    look = ease(T("bus", 4), T("bus", 4) + 0.3, t) * (1 - sip)
    cup = way(t, (C_BED, seat + V(-0.52, 0.75, 0.8)), (T("bus", 7), seat + V(-0.52, 0.75, 0.8)), (T("bus", 7) + 0.3, seat + V(-0.42, 1.0, 0.95)))
    sh, _ = shoulder(tymish, seat, 0, 0.95)
    cup = lerp(cup, seat + V(-0.14, 1.26, 0.8), sip)
    rest = seat + V(0.5, 0.35, 0.8)
    pat = seat + V(0.22, 0.75, 0.55)                           # мацає куртку: коли я встиг одягтися?
    rest = lerp(rest, pat, ease(T("bus"), T("bus") + 0.25, t) * (1 - ease(T("bus", 5), T("bus", 5) + 0.3, t)))
    right, _ = touch(t, tymish, seat, 0, rest, top=0.95)
    face = mood(t, [(0, "shock"), (T("mistake", 1), "surprised"), (T("bus", 7), "happy"), (T("handy") - 0.1, "smug")])
    turn = float(way(t, (0, 0.0), (T("mistake"), 0.0), (T("mistake") + 0.25, 0.5), (T("mistake", 1), 0.5), (T("mistake", 1) + 0.3, -0.5), (T("bus") - 0.1, -0.5), (T("bus") + 0.25, 0.0), (T("bus", 7), 0.0), (T("bus", 7) + 0.25, -0.25), (T("handy") - 0.3, -0.2), (T("handy"), 0.0)))
    nod = 0.22 * ease(T("bus"), T("bus") + 0.25, t) * (1 - ease(T("bus", 5), T("bus", 5) + 0.3, t)) + 0.12 * look * 0 - 0.1 * sip
    sit(m, t, tymish, seat, sway, turn=turn, nod=nod, hands=[cup + V(-0.02, 0.0, 0.0), right], expression=lips(t, face, who="tymish"))
    P.paper_cup(m, cup + V(0.1, -0.12, 0.08), 0.0, text="КАВА", colour="#fff3d6")
    for i in range(3):
        u = (0.7 * t + i / 3) % 1
        m.air.emit(cup + V(0.1 + 0.03 * sin(3 * t + i), 0.28 + 0.4 * u, 0.08), 0.07, 0.3 * (1 - u), 2, i)
    q = M + V(1.4, 0.95 + 0.8 * hop, 0.02)
    sit(m, t, granny, q, sway, turn=-0.75 + 0.1 * sin(t), nod=0.05, hands=[q + V(-0.3, 0.45, 0.65), q + V(0.3, 0.45, 0.65)], expression={"squint": 0.7, "gazeX": -0.7})
    P.bag(m, q + V(0, 0.62, 0.72), 0.1) if hasattr(P, "bag") else None
    s = M + V(-1.45, 0.95 + hop, -2.5)
    sit(m, t, QUEUE[0], s, 0.2, turn=0.3, nod=0.42 + 0.06 * sin(2 * t), lean=0.1, expression={"blink": 1.0})
    EFFECTS["snore"].draw(m, s + V(0.1, 2.0, 0.2), (t * 0.9) % 2.4)
    d = M + V(1.4, 0.95 + hop, -2.5)
    sit(m, t, QUEUE[1], d, -0.1, turn=0.2 * sin(0.8 * t), expression="neutral")


def in_post(m, t):
    o = Q + V(-0.35, 0, 1.1)
    u = t - C_BUS
    right, up = touch(t, tymish, o, 0.12, o + V(0.42, 1.25, 0.3))
    face = mood(t, [(0, "surprised"), (C_BUS + 0.55, "sad"), (C_POST - 0.45, "smug")])
    pose(m, t, tymish, o, 0.12, turn=float(way(t, (C_BUS, 0.6), (C_BUS + 0.55, 0.6), (C_BUS + 0.85, 0.0))), nod=0.1 * up, hands=[o + V(-0.42, 1.2, 0.25), right], expression=face)
    for i, who in enumerate(QUEUE):
        p = Q + V(0.62 + 0.32 * i, 0, -0.05 - 0.57 * i)
        act(m, t + 1.7 * i, who, ("look_around", "idle", "scratch_head", "idle")[i], p, 2.75 - 0.15 * i, id=f"черга{i}", hold=False)
    pose(m, t, postwoman, Q + V(2.2, 0, -4.25), -0.1, nod=0.1, expression="neutral", hands=[Q + V(1.95, 1.75, -3.55), Q + V(2.45, 1.75, -3.55)])
    parcel(m, Q + V(2.2, 1.6, -3.0), 0.2, tag="ЧЕКАЄ")


def in_street(m, t):
    u = t - C_POST
    r = act(m, u + 0.4, tymish, "carry_walk", S + V(-3.6, 0, 0.2), pi / 2, hold=False, turn=-0.75, expression=mood(t, [(0, "surprised"), (C_POST + 0.45, "joy"), (HOME - 0.7, "happy")]))
    a, b = np.asarray(r.a), np.asarray(r.b)
    c = (a + b) / 2
    parcel(m, c + V(0.06, -0.26, 0), pi / 2 - 0.35, tag="ТИМІШ")
    if u > 0.5:
        EFFECTS["notes"].draw(m, r.head, (u - 0.5) % 2.2)
    P.bird(m, S + V(3.4, 0, 1.6), -1.2)


def in_meeting(m, t):
    k = Kit(m, N)
    party = t >= C_MEET + LAG - 1e-6
    P.clock(m, N + V(-3.55, 4.75, -4.4), hour=18.0 if party else 10.1, r=0.62)
    day_sheet(m, N + V(-4.25, 2.9, -4.4), "П'ЯТНИЦЯ" if party else "ПОНЕДІЛОК", colour="#2f8f5a" if party else RED, s=0.95)
    seat = N + V(0, 0.95, -1.2)
    s = k.sub(0.1, 3.75, -4.31)
    if party:
        s.box(0, 0, 0, 4.75, 2.65, 0.02, "#2f8f5a", GLOW)
        s.label(1.02, 0.5, 0.03, 2.5, 0.75, "П'ЯТНИЦЯ", "#2f8f5a")
        s.label(1.02, -0.4, 0.03, 2.3, 1.0, "18:00", "#2f8f5a")
        o = N + V(0, 1.6, 0.2)
        u = t - C_MEET - LAG
        act(m, u, clerk, [(0, "gasp"), (0.42, "disco")], N + V(-0.95, 0, 0.2), 0.0, rise=1.6, hold=False, id="танець", expression=mood(u, [(0, "surprised"), (0.45, "joy")]))
        EFFECTS["confetti"].draw(m, N + V(0, 4.2, 0.6), u - 0.1)
        return
    s.box(0, 0, 0, 4.75, 2.65, 0.02, "#fbfaf4", GLOW)
    s.label(-0.2, 1.05, 0.03, 4.0, 0.42, "КВАРТАЛЬНИЙ ЗВІТ", "#fbfaf4")
    s.label(-1.45, -1.12, 0.03, 1.6, 0.26, "СЛАЙД 48 З 312", "#fbfaf4")
    pts = [(-1.9 + 0.42 * i, -0.75 + 0.12 * i + 0.28 * sin(2.1 * i), 0.04) for i in range(10)]
    for i, p in enumerate(pts):
        s.box(p[0], (p[1] - 0.95) / 2, 0.02, 0.24, p[1] + 0.95, 0.02, ("#e2733c", TEAL, GOLD)[i % 3], GLOW)
    s.path([(x, y + 0.2, 0.05) for x, y, _ in pts], 0.03, RED, GLOW)
    o = N + V(1.02, 0, -3.1)
    k.box(1.02, 0.36, -3.1, 1.5, 0.72, 1.3, "#8a5a38", PLANKS)
    k.box(1.02, 0.74, -3.1, 1.6, 0.06, 1.4, GOLD)
    act(m, t, boss, "talk", o, -0.2, rise=0.77, hold=False, expression="happy", id="шеф")
    elbow = seat + V(-0.35, 0.72, 0.95)
    right, up = touch(t, clerk, seat, 0, seat + V(0.45, 0.72, 0.95), top=0.95)
    sit(m, t, clerk, seat, 0, nod=0.12 - 0.05 * up, bank=0.1 * (1 - up), hands=[elbow, right], expression=mood(t, [(0, "sad"), (C_MEET - 0.5, "smug")]))
    for i, who in enumerate(SLEEPERS):
        q = N + V((-1.6, 1.6)[i], 0.95, -1.2)
        sit(m, t, who, q, 0.0, nod=0.5 + 0.05 * sin(2.4 * t + i), lean=0.16, hands=[q + V(-0.35, 0.7, 0.9), q + V(0.35, 0.7, 0.9)], expression={"blink": 1.0}, id=who.name)
        EFFECTS["snore"].draw(m, q + V(0.2, 1.75, 0.3), (t * 0.9 + i) % 2.4)


def season_at(t):
    n = sum(t >= c + LAG - 1e-6 for c in SPAM[:-1])
    return ORDER[n % 4], n


def at_stop(m, t):
    season, n = season_at(t)
    base = STOPS[season]
    who = AGES[min(3, (n + 1) // 4)]
    o = base + V(0, 0, 0.35)
    right, up = touch(t, who, o, 0.0, o + V(0.62, 1.35, 0.25))
    face = mood(t, [(0, "happy"), (T("want", 3), "sad"), (T("want", 6) + 0.1, "smug"), (SPAM[0], "determined"), (SPAM[2], "joy")])
    turn = float(way(t, (STOP, 0.75), (T("want", 3), 0.75), (T("want", 3) + 0.35, 0.0)))
    beat = max((ease(c - 0.1, c, t) * (1 - ease(c, c + 0.12, t)) for c in SPAM), default=0)
    pose(m, t, who, o, 0.0, turn=turn, nod=0.08 + 0.07 * beat, lean=0.05 * beat, hands=[base + V(-1.0, 1.02, 0.15) if t < SPAM[0] else o + V(-0.72, 1.55 + 0.12 * sin(14 * t), 0.2), right], id="герой", expression=lips(t, face, who="tymish"))
    b = measure(who)
    swim_ring(m, o + V(0, b.hip + 0.24, 0.0), s=1.0)
    if season == "winter":
        m.air.snow(m.eye, t)
    elif season == "spring":
        EFFECTS["petals"].draw(m, o + V(0, 3.4, 0.6), 0.8 + (t * 1.0) % 1.5)
    elif season == "autumn":
        g = np.random.default_rng(4)
        k = Kit(m, base)
        for i in range(22):
            x, z, h, w = g.uniform(-4, 4), g.uniform(-3, 1.6), g.uniform(0, 6), g.uniform(0.6, 1.2)
            y = (h - w * t) % 6
            leaf(k, x + 0.4 * sin(1.7 * t + i), y, z, t, i)


def in_park(m, t):
    seat = SEAT
    side = T("teeth")
    beard = seat + V(0.3, 1.02, 0.72)
    lap = [seat + V(-0.5, 0.32, 0.75), seat + V(0.45, 0.32, 0.75)]
    look = seat + V(0.55, 0.98, 0.95)                          # долоня перед обличчям
    mouth = seat + V(0.05, 1.42, 0.85)
    # Ще тицяє в повітря за звичкою, тоді бачить свою руку.
    jab = max((ease(c - 0.1, c, t) * (1 - ease(c + 0.03, c + 0.14, t)) for c in (25.72, 26.0, 26.3)), default=0)
    air = seat + V(0.45, 1.05, 0.95) + V(0, 0, 0.35) * jab
    right = way(t, (0, air), (T("bench", 3), air), (T("bench", 3) + 0.4, lap[1]), (side - 0.15, lap[1]), (side + 0.2, beard), (TEETH - 0.25, beard), (TEETH + 0.05, look), (CAT + 0.9, look), (CAT + 1.3, mouth), (CAT + 1.55, mouth), (CAT + 1.9, lap[1]))
    left = way(t, (0, lap[0]), (T("answer"), lap[0]), (T("answer") + 0.5, lap[0]))
    face = mood(t, [(0, "smug"), (T("bench", 1), "surprised"), (side, "scared"), (TEETH, "shock"), (CAT + 1.7, "sad"), (T("ask"), "surprised"), (SWITCH + 0.1, "shock"), (T("answer", 2), "sad")])
    turn = float(way(t, (0, 0.0), (T("bench", 1), 0.0), (T("bench", 1) + 0.3, 0.5), (T("bench", 3), 0.5), (T("bench", 3) + 0.35, -0.45), (side - 0.1, -0.45), (side + 0.2, 0.0), (CAT + 0.55, 0.0), (CAT + 0.95, 0.75), (T("ask", 2), 0.75), (SWITCH - 0.1, 0.65), (SWITCH + 0.2, 0.0), (T("answer", 3), 0.0), (T("answer", 3) + 0.5, 0.45)))
    nod = float(way(t, (0, 0.0), (TEETH - 0.05, 0.0), (TEETH + 0.2, 0.25), (CAT + 0.5, 0.2), (CAT + 0.9, 0.05), (T("answer", 1), 0.05), (T("answer", 3), 0.2)))
    sit(m, t, old, seat, 0.12, turn=turn, nod=nod, hands=[left, right], expression=lips(t, face, who="old", power=1.2))
    swim_ring(m, seat * V(1, 0, 1) + V(0, 1.3, 0.02), R=rot(0.12), s=1.0)
    if TEETH < t < CAT + 1.42:                                 # щелепа вистрибує в долоню
        u = ease(TEETH, TEETH + 0.2, t)
        p = lerp(mouth, right + V(0, 0.13, 0.05), u) + V(0, 0.35 * sin(pi * min(1, (t - TEETH) / 0.24)) * (t < TEETH + 0.24), 0)
        dentures(m, p, 0.1, open=0.28 + 0.22 * sin(15 * t) * np.exp(-2.2 * max(0, t - TEETH - 0.2)), s=1.0)
    head = float(way(t, (0, 0.0), (CAT, 0.0), (CAT + 0.75, -0.85), (T("ask", 3), -0.85), (T("answer", 1), -0.85), (T("answer", 1) + 0.7, 0.0)))
    lids = float(way(t, (0, 0.3), (CAT + 0.6, 0.3), (CAT + 1.0, 0.5), (T("answer", 3), 0.5), (T("answer", 4), 1.0), (T("answer", 4) + 0.4, 1.0), (LENGTH - 0.6, 0.5)))
    shake = 0.16 * sin(7 * (t - T("answer", 3))) * ease(T("answer", 3), T("answer", 3) + 0.2, t) * (1 - ease(T("answer", 4) + 0.3, T("answer", 4) + 0.6, t))
    judge_cat(m, CATSPOT, 0.0, head=head + shake, nod=0.08, lids=lids, t=t, s=1.08)
    g = np.random.default_rng(8)
    k = Kit(m, Z)
    for i in range(26):
        x, z, h, w = g.uniform(-5, 5), g.uniform(-5, 0.9), g.uniform(0, 7), g.uniform(0.5, 1.0)
        leaf(k, x + 0.5 * sin(1.4 * t + i), (h - w * t) % 7, z, t, i)


ACTS = dict(bed=in_bed, bus=in_bus, post=in_post, street=in_street, meet=in_meeting, friday=in_meeting, stop=at_stop, park=in_park)


def animate(m, t):
    s = next(s for s in shots if s.name == (m.shot if isinstance(m.shot, str) else m.shot.name))
    i = shots.index(s)
    end = shots[i + 1].start - 1e-4 if i + 1 < len(shots) else LENGTH + 1
    t = min(max(t, s.start), end)                             # розмиття руху не заглядає в сусідню сцену
    ACTS[s.name.split("_")[0]](m, t)


# ---------- камера ----------
def keys(base, *rows):
    return [(t, tuple(base + V(*e)), tuple(base + V(*a)), f, *rest) for t, e, a, f, *rest in rows]


def sampled(base, rows, a, b, step=0.1):
    """Той самий рух камери, зсунутий у декорацію іншої пори року."""
    out = []
    line = CubicSpline([r[0] for r in rows], [[*r[1], *r[2], r[3]] for r in rows], bc_type="natural")
    for t in np.arange(a - 0.3, b + 0.3 + step, step):
        e, p, f = np.split(line(t), [3, 6])
        out.append((float(t), tuple(base + e), tuple(base + p), float(f[0])))
    return out


CUT = [0.0] + [c + LAG for c in (C_BED, C_BUS, C_POST)] + [HOME, C_MEET + LAG, STOP]
D = dict(sd=0.16)
STOPCAM = [(STOP - 0.3, (0.55, 2.7, 7.9), (-0.12, 2.4, -0.6), 50), (T("want", 4), (0.45, 2.6, 7.2), (-0.12, 2.3, -0.4), 50), (SPAM[0], (0.2, 2.5, 6.0), (0.0, 2.15, 0), 48), (SPAM[6], (0.0, 2.45, 4.9), (0.05, 2.15, 0), 48), (SPAM[-1] + 0.3, (0, 2.5, 3.9), (0, 2.3, 0), 48)]
shots = [
    Shot("bed", 0, keys(B,
        (-0.3, (1.1, 3.5, 3.4), (0, 2.25, -2.2), 52),
        (0.0, (1.0, 3.45, 3.25), (0, 2.25, -2.2), 52),
        (1.3, (0.45, 3.1, 2.3), (0, 2.25, -2.2), 50),
        (2.3, (0.2, 2.95, 1.55), (0, 2.25, -2.2), 48),
        (2.7, (0.15, 2.9, 1.0), (0, 2.25, -2.2), 48)), light="indoor", shadow=(tuple(B), 9), **D),
    Shot("bus", CUT[1], keys(M,
        (CUT[1] - 0.2, (0.0, 2.5, 3.3), (0, 2.3, 0), 50),
        (CUT[1] + 0.45, (0.1, 2.75, 5.3), (0.05, 2.2, 0), 50),
        (T("bus"), (-0.7, 2.7, 5.0), (0.1, 2.15, 0), 50),
        (T("bus", 5), (-0.95, 2.7, 4.5), (0.05, 2.2, 0), 50),
        (T("bus", 8), (-0.5, 2.6, 4.0), (0.0, 2.25, 0), 48),
        (T("handy"), (0.15, 2.55, 4.0), (0.05, 2.2, 0), 48),
        (CUT[2] + 0.2, (0.2, 2.5, 3.5), (0.05, 2.2, 0), 48)), light="day", shadow=(tuple(M), 10), sd=0.22, fast=((CUT[1], CUT[1] + 0.35),)),
    Shot("post", CUT[2], keys(Q,
        (CUT[2] - 0.2, (-0.9, 3.1, 7.4), (0.25, 2.5, -0.8), 52),
        (CUT[3] + 0.2, (-0.6, 2.8, 6.0), (0.05, 2.3, -0.6), 52)), light="indoor", shadow=(tuple(Q), 10), **D),
    Shot("street", CUT[3], keys(S, *[(t, (-2.58 + 1.043 * (t - 12.3) + 0.45 + e, 2.6, z), (-2.58 + 1.043 * (t - 12.3) + 0.32, 2.3, 0), 50)
                                     for t, e, z in ((CUT[3] - 0.2, 1.1, 5.6), (CUT[3] + 0.9, 1.3, 6.0), (HOME - 0.7, 1.6, 6.2), (HOME + 0.2, 1.7, 6.3))]), light="day", shadow=(tuple(S), 16), **D),
    Shot("meet", CUT[4], keys(N,
        (CUT[4] - 0.2, (-0.5, 3.5, 6.4), (0.2, 2.35, -2), 52),
        (CUT[5] + 0.2, (-0.25, 3.1, 5.2), (0.12, 2.15, -1.6), 52)), light="indoor", shadow=(tuple(N), 10), **D),
    Shot("friday", CUT[5], keys(N,
        (CUT[5] - 0.2, (0.0, 3.2, 5.2), (0.0, 3.1, -1.4), 54),
        (CUT[5] + 0.7, (0.1, 3.1, 6.3), (0.0, 3.2, -1.2), 56),
        (STOP + 0.2, (0.4, 3.0, 6.0), (0.05, 3.25, -1.2), 56)), light="indoor", shadow=(tuple(N), 10), **D),
]
_edges = [STOP] + [c + LAG for c in SPAM]
for _i, (_a, _b) in enumerate(zip(_edges, _edges[1:])):
    _base = STOPS[ORDER[_i % 4]]
    shots.append(Shot(f"stop_{_i}", _a, sampled(_base, STOPCAM, _a, _b), light="day", shadow=(tuple(_base), 12), sd=0.12))
PARK = SPAM[-1] + LAG
shots.append(Shot("park", PARK, keys(Z,
    (PARK - 0.3, (0.0, 2.6, 6.9), (0.0, 2.0, -0.9), 50),
    (T("bench", 2), (0.05, 2.65, 6.6), (0.0, 1.95, -0.9), 50),
    (T("teeth") - 0.2, (0.1, 2.6, 5.4), (-0.35, 2.0, -0.9), 48),
    (TEETH + 0.1, (0.05, 2.65, 3.9), (-0.5, 2.05, -0.8), 46),
    (CAT, (0.1, 2.6, 3.8), (-0.42, 2.0, -0.8), 46),
    (CAT + 0.65, (0.75, 2.2, 3.4), (0.55, 1.75, -0.9), 44),
    (T("teeth", 7, "e"), (0.7, 2.15, 2.9), (0.6, 1.75, -0.9), 44),
    (T("ask") + 0.45, (0.25, 2.5, 4.4), (0.0, 1.95, -0.9), 47),
    (SWITCH + 0.2, (0.2, 2.5, 4.3), (0.0, 1.95, -0.9), 47),
    (T("answer") + 0.9, (0.1, 2.9, 6.4), (0.0, 2.7, -0.9), 50),
    (LENGTH + 0.3, (0.0, 3.4, 8.2), (0.0, 3.2, -0.9), 52)), light="dusk", shadow=(tuple(Z), 16), sd=0.28))


def SHOT_AT(t):
    return next((s for s in reversed(shots) if s.start <= t + 1e-6), shots[0])


# ---------- накладка: кнопка, спалах стрибка, титри ----------
CREDITS = [("У ГОЛОВНІЙ РОЛІ", "Тиміш"), ("КІТ", "сам себе"), ("РЕЖИСЕР", "Час"), ("МОРЕ", "у титрах не з'явилося")]
_cache = {}


def _font(size):
    from PIL import ImageFont

    import engine
    f = ImageFont.truetype(str(Path(engine.__file__).parent / "fonts" / "Nunito.ttf"), size)
    f.set_variation_by_axes([900])
    return f


def _button(text, W, glow):
    """Кнопка як у стримінгу: темне скло, біла рамка, білий напис і значок «далі». Повертає RGBA."""
    from PIL import Image, ImageDraw, ImageFilter
    key = (text, W, round(glow * 8))
    if key not in _cache:
        q, f = 2 * W / 1080, _font(round(2 * W / 1080 * 47))
        w = f.getlength(text)
        a, h, pad = round(w + 190 * q), round(128 * q), round(40 * q)
        im = Image.new("RGBA", (a + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 6 * q, pad + a, pad + h + 6 * q), 16 * q, fill=(255, 255, 255, round(150 * glow)) if glow > 0.05 else (0, 0, 0, 120))
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(14 * q)))
        d = ImageDraw.Draw(im)
        g = round(26 + 200 * glow)
        d.rounded_rectangle((pad, pad, pad + a, pad + h), 16 * q, fill=(g, g, g + 6 if g < 240 else 255, round(105 + 45 * glow)), outline=(255, 255, 255, 245), width=round(5 * q))
        ink = (255, 255, 255, 255) if glow < 0.5 else (24, 22, 30, 255)
        d.text((pad + 48 * q, pad + h / 2), text, font=f, fill=ink, anchor="lm")
        x, y, r = pad + 48 * q + w + 34 * q, pad + h / 2, 21 * q
        d.polygon([(x, y - r), (x + 1.35 * r, y), (x, y + r)], fill=ink)
        d.rectangle((x + 1.5 * r, y - r, x + 1.5 * r + 8 * q, y + r), fill=ink)
        _cache[key] = np.asarray(im).astype("f4")
    return _cache[key]


def _paste(frame, rgba, cx, cy, scale, alpha):
    import cv2 as cv
    H, W = frame.shape[:2]
    w, h = max(2, round(rgba.shape[1] * scale)), max(2, round(rgba.shape[0] * scale))
    im = cv.resize(rgba, (w, h), interpolation=cv.INTER_AREA)
    x, y = round(cx - w / 2), round(cy - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x0 >= x1 or y0 >= y1:
        return
    im = im[y0 - y:y1 - y, x0 - x:x1 - x]
    roi = frame[y0:y1, x0:x1]
    a = im[:, :, 3:] / 255 * alpha
    roi[:] = np.clip(roi + a * (im[:, :, 2::-1] - roi), 0, 255)


def overlay(frame, t):
    H, W = frame.shape[:2]
    for a, b in SHOW:
        last = b == SHOW[-1][1]
        if a <= t <= b + (0.4 if last else LAG):
            pop = 1 if a < 0 else min(1.0, 0.7 + 0.3 * ease(a, a + 0.12, t)) + 0.05 * sin(pi * min(1, max(0, (t - a - 0.1) / 0.18)))
            alpha = 1.0 if a < 0 else ease(a, a + 0.12, t)
            press = max((ease(c - 0.03, c, t) * (1 - ease(c + 0.05, c + 0.2, t)) for c in CLICKS), default=0)
            text, dx = "ПРОПУСТИТИ ЗАСТАВКУ", 0.0
            if last:
                text = "ФІНАЛЬНІ ТИТРИ" if t >= SWITCH else text
                glitch = max(0.0, 1 - abs(t - SWITCH) / 0.22)
                dx = glitch * 14 * sin(97 * t) * W / 1080
                alpha *= (1 - 0.6 * glitch * (sin(61 * t) > 0)) * (1 - ease(b, b + 0.4, t))
                pop += 0.08 * sin(pi * min(1, max(0, (t - SWITCH) / 0.3)))
            drift = 5 * sin(1.7 * t) * W / 1080
            _paste(frame, _button(text, W, float(press)), BUTTON[0] * W + dx, BUTTON[1] * H + drift, 0.5 * pop * (1 - 0.1 * press), float(alpha))
    for c in CLICKS[:4] + [SPAM[-1]]:                            # короткий м'який спалах лише на поодиноких стрибках
        u = t - c - LAG
        if -0.02 <= u < 0.2:
            frame[:] = np.clip(frame + (255.0 - frame) * 0.62 * (1 - max(0, u) / 0.2) ** 2, 0, 255)
    s = T("answer") + 0.2
    if t > s:
        from PIL import Image, ImageDraw, ImageFilter
        q = W / 1080
        if ("credits", W) not in _cache:
            im = Image.new("RGBA", (W, round(260 * q * len(CREDITS))), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            for i, (small, big) in enumerate(CREDITS):
                y = (40 + 200 * i) * q
                d.text((W / 2, y), small, font=_font(round(36 * q)), fill=(255, 226, 160, 255), anchor="mm")
                d.text((W / 2, y + 66 * q), big, font=_font(round(64 * q)), fill=(255, 255, 255, 255), anchor="mm")
            back = Image.new("RGBA", im.size, (20, 12, 28, 0))
            back.putalpha(im.getchannel("A").filter(ImageFilter.GaussianBlur(9 * q)).point(lambda v: min(255, int(v * 2.2))))
            _cache["credits", W] = np.asarray(Image.alpha_composite(back, im)).astype("f4")
        im = _cache["credits", W]
        top, low = 0.05 * H, 0.47 * H                            # титри повзуть у небі над лавкою
        y = low - (t - s) * 280 * q
        full = np.zeros((H, W, 4), "f4")
        a, b = max(0, round(y)), min(H, round(y) + im.shape[0])
        full[a:b] = im[a - round(y):b - round(y)]
        rows = np.arange(H)
        fade = np.clip((rows - top) / (0.06 * H), 0, 1) * np.clip((low - rows) / (0.06 * H), 0, 1)
        shade_ = 0.32 * ease(s, s + 0.8, t) * np.clip((low + 0.06 * H - rows) / (0.2 * H), 0, 1)
        frame[:] = np.clip(frame * (1 - shade_[:, None, None]), 0, 255)
        k = full[:, :, 3:] / 255 * fade[:, None, None]
        frame[:] = np.clip(frame + k * (full[:, :, 2::-1] - frame), 0, 255)


scene = Scene(length=LENGTH, fps=30, shots=shots, world=world, animate=animate, cast=CAST, cues=(), music=0, max_cuts=len(shots))


def titles(frame, t, lang="shorts"):
    """Версія для YouTube Shorts (film.py skip-intro dress shorts): гачок на перші дві секунди, титри вже в кадрі."""
    if t < 2.0:
        import sys
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
        from cover import hook
        hook(frame, ("Ніколи не тисни", 108, 0.12), ("цю кнопку!", 124, 0.185))
