"""«Маяк». One take: a table for two, a lighthouse cut open, a storm, one candle and seven plates."""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import xmas as X

from engine import props as P
from engine.animation import gesture, mood, sit, steps
from engine.camera import Shot
from engine.characters import load, pose
from engine.core import V, ease, lerp, normals, roll, rot, tilt, unit, up
from engine.kit import CEILING, CLOTH, GLASS, GLOW, MATTE, PLANKS, SHINY, WATER, Kit, ink, shade
from engine.lighting import SUNS
from engine.scene import Scene

SUNS["xmas"] = ((-0.78, 0.55, -0.30), 0.0, 0.9)

# ---------- cast: all new ----------
YELLOW = "#f2b632"
ostap = load({
    "name": "Остап", "body": dict(torso=0.31, upperArm=0.215, foreArm=0.21, thigh=0.255, shin=0.25, headR=0.205, torsoW=1.16),
    "head": dict(shape="egg", skin="#f0d0b2", hair=dict(style="balding", color="#ece8e0", beard="#f4f1ea")),
    "face": dict(eyes="oval", brows="brush", browColor="#d8d2c6", blush=1.3, extras=["beard", "moustache", "wrinkles"]),
    "clothes": dict(top=dict(type="hoodie", color="#2f5f8f", shirt="#f3ead8", pattern=dict(stripes="#f3ead8", cuffs=True)),
                    bottom=dict(type="trousers", color="#4b3f4a"), shoes=dict(type="boots", color="#3a2a22")),
    "accessories": [dict(type="beanie", color="#c8372c", pom=False)],
})
hnat = load({
    "name": "Гнат", "body": dict(torso=0.35, upperArm=0.225, foreArm=0.22, thigh=0.27, shin=0.26, headR=0.21, torsoW=1.42, limbW=1.2),
    "head": dict(shape="wide", skin="#e8b98f", hair=dict(style="short", color="#2a1c18", beard="#2a1c18")),
    "face": dict(eyes="dot", brows="bushy", blush=1.1, extras=["beard", "moustache"]),
    "clothes": dict(top=dict(type="jacket", color=YELLOW, shirt="#3f6f8f"), bottom=dict(type="trousers", color="#33495f"), shoes=dict(type="boots", color="#26333f")),
    "accessories": [dict(type="panama", color=YELLOW)],
})
marta = load({
    "name": "Марта", "body": dict(torso=0.29, upperArm=0.2, foreArm=0.2, thigh=0.265, shin=0.26, headR=0.195, torsoW=1.0),
    "head": dict(shape="bean", skin="#f6d9bd", hair=dict(style="braid", color="#b5532a", ribbon="#2f8f8a")),
    "face": dict(eyes="oval", brows="thin", blush=1.4, extras=["freckles"]),
    "clothes": dict(top=dict(type="jacket", color=YELLOW, shirt="#d8584a"), bottom=dict(type="trousers", color="#3b5a52"), shoes=dict(type="boots", color="#c0392b")),
    "accessories": [dict(type="beanie", color="#2f8f8a", pomColor="#fff3d6")],
})
yurko = load({
    "name": "Юрко", "body": dict(torso=0.35, upperArm=0.24, foreArm=0.24, thigh=0.32, shin=0.31, headR=0.185, torsoW=0.86, limbW=0.9),
    "head": dict(shape="tallOval", skin="#f1cfae", hair=dict(style="tufts", color="#8a4b22", moustache="#8a4b22")),
    "face": dict(eyes="sleepy", brows="brush", browColor="#8a4b22", blush=0.8, extras=["moustache"]),
    "clothes": dict(top=dict(type="jacket", color=YELLOW, shirt="#f3ead8"), bottom=dict(type="trousers", color="#4a4668"), shoes=dict(type="boots", color="#2c2a3a")),
    "accessories": [dict(type="beret", color="#33507a")],
})
tymko = load({
    "name": "Тимко", "body": dict(torso=0.215, upperArm=0.155, foreArm=0.155, thigh=0.165, shin=0.16, headR=0.195, torsoW=0.92, limbW=0.9),
    "head": dict(shape="circle", skin="#fbe0c6", hair=dict(style="tufts", color="#e0a83c")),
    "face": dict(eyes="oval", brows="thin", browColor="#b5802a", blush=1.6, extras=["freckles"]),
    "clothes": dict(top=dict(type="hoodie", color=YELLOW, shirt="#fff3d6"), bottom=dict(type="trousers", color="#5a7a9a"), shoes=dict(type="boots", color="#d8584a")),
    "accessories": [dict(type="scarf", color="#c8372c"), dict(type="cap", color="#2f6f9f")],
})
CAST = (ostap, hnat, marta, yurko, tymko)

# ---------- the set ----------
R0, R1, OPEN = 4.7, 5.15, 1.02          # inner and outer wall, half of the cut in radians
ROOM_H, DECK = 5.3, 8.6                 # ceiling of the room, floor of the lamp gallery
DOOR, HALF = 2.2, 0.29                  # the door in the wall: its angle and half width
LENS = V(0, DECK + 1.75, 0)             # where the flame stands
SEA = -2.5
BOAT = V(34.0, SEA, 12.0)
TABLE = V(0, 0, -0.5)
TOP = 1.6
YOU = V(0.0, TOP, 0.52)                 # the seventh plate, first and last thing we see
STRIPE = ("#c8372c", "#f8efdf")
AIMED = unit(BOAT + V(0, 2.0, 0) - LENS)

T_DARK, T_GRAB, T_SET, T_STAR, T_KNOCK, T_DOOR, T_GUST = 12.82, 16.75, 21.75, 24.45, 26.45, 27.75, 31.52


def wall(k, a, r=R0 - 0.05, y=0.0):
    return k.sub(r * sin(a), y, r * cos(a), yaw=a + pi)


def ground(x, z):
    r = np.hypot((x - 1.2) * 0.86, z)
    bumps = 0.35 * np.sin(1.3 * x + 0.7) * np.cos(1.1 * z) + 0.22 * np.sin(2.7 * z + x) + 0.16 * np.sin(3.7 * x - 1.9 * z)
    far = np.clip((r - 6.4) / 5.2, 0, 1)
    t = far * far * (3 - 2 * far)
    return -0.06 + bumps * np.clip((np.hypot(x, z) - 5.2) / 2, 0, 1) * 0.9 - 6.0 * t


def world(m):
    k = Kit(m)
    ax = np.linspace(-15, 17, 97)
    x, z = np.meshgrid(ax, np.linspace(-15, 15, 91))
    q = np.stack((x, ground(x, z), z), 2)
    m.add(q, 20, n=-normals(q, False))
    r = np.random.default_rng(5)
    for i in range(15):                 # boulders at the water line
        a = r.uniform(0, 2 * pi)
        P.rock(m, V(1.2 + 11.2 * cos(a), SEA + 0.1, 9.9 * sin(a)), r.uniform(0, 6), r.uniform(0.7, 1.5), colour="#5d6278", seed=i)

    # Foundation and floor.
    X.shell(m, R1 + 0.25, -1.2, 0.0, 0, 2 * pi, "#8b8fa3", n=73)
    X.disc(m, (0, 0.02, 0), R1 + 0.25, 6)
    # The room: a wall with a cut in front and a door on the right.
    for a0, a1, y0, y1 in ((OPEN, DOOR - HALF, 0, ROOM_H), (DOOR + HALF, 2 * pi - OPEN, 0, ROOM_H), (DOOR - HALF, DOOR + HALF, 4.2, ROOM_H)):
        n = max(5, int((a1 - a0) * 16))
        X.shell(m, R0, y0, y1, a0, a1, "#e6bd78", CEILING, inward=True, n=n, rows=5)
        X.shell(m, R0 - 0.02, max(y0, 0), 1.5, a0, a1, "#3f7f86", PLANKS, inward=True, n=n) if y0 == 0 else None
        X.shell(m, R0 - 0.06, 1.5, 1.62, a0, a1, "#f8efdf", MATTE, inward=True, n=n) if y0 == 0 else None
        for j in range(3):
            lo, hi = j * ROOM_H / 3, (j + 1) * ROOM_H / 3
            if hi > y0:
                X.shell(m, R1, max(lo, y0), hi, a0, a1, STRIPE[j % 2], n=n)
    for a, f in ((OPEN, -1), (2 * pi - OPEN, 1)):
        for j in range(3):
            X.edge(m, a, R0, R1, j * ROOM_H / 3, (j + 1) * ROOM_H / 3, STRIPE[j % 2], f)
    for d in (-1, 1):
        X.edge(m, DOOR + d * HALF, R0, R1, 0, 4.2, "#8a5a36", -d)
    # The striped neck above the room, whole. A hidden lining keeps the moonlight out of the room.
    X.shell(m, 4.93, 0, ROOM_H + 0.3, DOOR + HALF, 2 * pi - OPEN, "#2a1d1c", n=65)
    X.shell(m, 4.93, 0, ROOM_H + 0.3, OPEN, DOOR - HALF, "#2a1d1c", n=33)
    k.can(0, ROOM_H + 0.06, 0, R1, 0.2, "#2a1d1c", n=65)
    X.shell(m, R1 + 0.12, ROOM_H, ROOM_H + 0.34, 0, 2 * pi, "#f8efdf", n=73)
    q = np.array([[[0, 0, 0]] * 49, X.lathe([R1 + 0.12], [0], 49)[0]]) + V(0, ROOM_H, 0)
    m.add(q, CEILING, ink("#a98254"), n=np.broadcast_to(V(0, -1, 0), q.shape))
    for j in range(2):
        a, b = ROOM_H + 0.34 + 1.45 * j, ROOM_H + 0.34 + 1.45 * (j + 1)
        rr = lambda y: lerp(R1, 3.9, (y - ROOM_H) / (DECK - ROOM_H))
        X.shell(m, (rr(a), rr(b)), a, b, 0, 2 * pi, STRIPE[j % 2], n=73)
    for a in (-0.55, 0.55):
        w = k.sub(4.62 * sin(a), 7.0, 4.62 * cos(a), yaw=a)
        w.turn(0, 0, 0, [0.001, 0.5, 0.5, 0.4], [0, 0, 0.16, 0.16], "#8a5a36", R=tilt(pi / 2), n=25)
        w.turn(0, 0, 0.1, [0.001, 0.4, 0.001], [0, 0.0, 0.02], "#ffc861", GLOW, R=tilt(pi / 2), n=21)
    # Gallery: deck, railing, the lamp house.
    k.turn(0, DECK - 0.3, 0, [0.001, 3.9, 4.75, 4.75, 0.001], [0, 0, 0.12, 0.3, 0.3], "#39435c", n=61)
    X.disc(m, (0, DECK + 0.01, 0), 4.6, 6)
    for y in (0.5, 1.0):
        k.turn(0, DECK + y, 0, [4.5, 4.55, 4.5, 4.45, 4.5], [-0.045, 0, 0.045, 0, -0.045], "#f8efdf", n=61)
    for i in range(26):
        a = i * 2 * pi / 26
        k.rod((4.5 * sin(a), DECK, 4.5 * cos(a)), (4.5 * sin(a), DECK + 1.0, 4.5 * cos(a)), 0.035, "#f8efdf", n=7)
    for i in range(1, 9):              # no post in front of the lens
        a = i * 2 * pi / 10 + pi / 10
        k.rod((2.95 * sin(a), DECK, 2.95 * cos(a)), (2.95 * sin(a), DECK + 4.0, 2.95 * cos(a)), 0.06, "#39435c", n=8)
    for y in (0.35, 4.0):
        k.turn(0, DECK + y, 0, [2.88, 3.04, 3.04, 2.88], [-0.1, -0.1, 0.1, 0.1], "#39435c", n=49)
    X.shell(m, 2.98, DECK, DECK + 0.35, 0, 2 * pi, "#c8372c", n=49)
    k.turn(0, DECK + 4.05, 0, [0.001, 3.45, 3.5, 3.0, 2.2, 1.2, 0.35, 0.3, 0.001], [0, 0, 0.12, 0.62, 1.3, 1.85, 2.15, 2.5, 2.5], "#c8372c", SHINY, n=49, round=False)
    k.ball(0, DECK + 6.75, 0, 0.32, X.GOLD, SHINY)
    k.turn(0, DECK + 4.16, 0, [3.52, 3.56, 3.2], [0, 0.1, 0.42], "#ffffff", 24 - 0, n=49) if False else None
    m.shape(V(0, DECK + 4.13, 0), [3.52, 3.55, 3.05, 2.6], [0.03, 0.12, 0.66, 0.98], 24, n=49)
    k.can(0, DECK, 0, 0.72, 0.9, "#39435c", n=25)
    k.turn(0, DECK + 0.9, 0, [0.72, 0.95, 0.95, 0.001], [0, 0.05, 0.16, 0.16], X.GOLD, SHINY, n=33)

    # ---- furniture ----
    t = k.sub(*TABLE)
    t.can(0, 0, 0, 0.62, 0.12, "#7a4a2c", n=25)
    t.can(0, 0.1, 0, 0.17, 1.4, "#7a4a2c")
    t.can(0, 1.46, 0, 1.5, 0.12, "#a9713f", n=49)
    a = np.linspace(0, 2 * pi, 73)
    skirt = [np.stack((rr * np.sin(a) * (1 + w * 0.05 * np.sin(12 * a)), np.full(73, y), rr * np.cos(a) * (1 + w * 0.05 * np.sin(12 * a))), 1) for rr, y, w in
             ((0.001, 1.595, 0), (1.5, 1.595, 0), (1.56, 1.56, 0.1), (1.6, 1.25, 0.8), (1.63, 0.98, 1.2))]
    t.sheet(skirt[::-1], "#fbf5e8")
    for rr, y, c in ((1.622, 1.04, "#c8372c"), (1.612, 1.14, "#211712"), (1.606, 1.22, "#c8372c")):
        b = [np.stack((rr * np.sin(a) * (1 + 0.05 * np.sin(12 * a)) * 1.004, np.full(73, y + d), rr * np.cos(a) * (1 + 0.05 * np.sin(12 * a)) * 1.004), 1) for d in (0, 0.045)]
        t.sheet(b, c)
    t.solid(0, 0, 2.5, 2.5, 1.5, name="table")
    P.rug(m, V(0, 0.03, -0.3), w=6.0, d=4.6, colours=("#8f2f3a", "#e6c27a", "#2f5f7f"))
    # window over his head
    w = wall(k, pi, y=3.35)
    w.turn(0, 0, 0.0, [0.001, 0.95, 0.95, 0.76], [0, 0, 0.2, 0.2], X.GOLD, SHINY, R=tilt(pi / 2), n=37)
    w.turn(0, 0, 0.1, [0.001, 0.78, 0.001], [0, 0, 0.02], "#1d3566", GLOW, R=tilt(pi / 2), n=33)
    w.ball(-0.25, -0.62, 0.12, (0.62, 0.2, 0.03), "#2c5590", GLOW)
    w.ball(0.35, -0.55, 0.13, (0.45, 0.16, 0.03), "#3b6fae", GLOW)
    w.ball(0.3, 0.3, 0.12, 0.13, "#fff0c0", GLOW)
    for i in range(9):
        w.ball(0.6 * sin(2.4 * i) * (i / 9) ** 0.5, 0.55 * cos(2.4 * i) * (i / 9) ** 0.5, 0.13, 0.025, "#ffffff", GLOW, n=6, rows=5)
    w.box(0, 0, 0.14, 0.07, 1.6, 0.06, X.GOLD)
    w.box(0, 0, 0.14, 1.6, 0.07, 0.06, X.GOLD)
    # Christmas tree, sheaf, stove, ladder, shelves
    X.didukh(m, V(-1.95, 0, -3.55), 1.05)
    st = wall(k, 4.42, 3.9)
    st.can(0, 0.35, 0, 0.62, 1.55, "#343a4c", SHINY, n=29)
    st.can(0, 1.88, 0, 0.72, 0.1, "#4a5268", SHINY, n=29)
    st.can(0, 1.95, 0, 0.17, 3.4, "#343a4c", n=17)
    for i in range(3):
        b = i * 2 * pi / 3
        st.rod((0.45 * cos(b), 0.4, 0.45 * sin(b)), (0.55 * cos(b), 0, 0.55 * sin(b)), 0.06, "#343a4c")
    st.soft(0, 1.0, 0.56, 0.62, 0.62, 0.16, "#23283a", e=0.4)
    st.soft(0, 1.0, 0.62, 0.42, 0.4, 0.1, "#ff9a32", GLOW, e=0.4)
    for i in range(3):
        st.box(-0.12 + 0.12 * i, 1.0, 0.68, 0.035, 0.42, 0.03, "#23283a")
    P.pot(m, st.at(0.05, 1.98, 0.1), s=0.75, colour="#c8372c")
    st.solid(0, 0, 1.2, 1.2, 2, name="stove")
    ld = wall(k, LADDER_A, R0 - 0.35)
    for d in (-1, 1):
        ld.rod((0.42 * d, 0, 0), (0.42 * d, ROOM_H + 0.1, 0), 0.06, "#b9804a")
    for i in range(12):
        ld.rod((-0.42, 0.35 + 0.42 * i, 0), (0.42, 0.35 + 0.42 * i, 0), 0.045, "#d09a5a")
    ld.box(0, ROOM_H - 0.02, 0.15, 1.35, 0.06, 1.3, "#2a1d1c")
    sh = wall(k, 2.72, R0 - 0.2, 2.7)
    for y in (0, 0.95):
        sh.box(0, y, 0, 1.5, 0.08, 0.5, "#8a5a36")
    P.jar(m, sh.at(-0.5, 0.04, 0), s=1.0)
    P.jar(m, sh.at(-0.12, 0.04, 0), s=1.0, colour="#f0912a")
    P.bottle(m, sh.at(0.3, 0.04, 0), s=0.85, colour="#4f9a6a")
    P.book(m, sh.at(-0.3, 0.99, 0), 0.4, s=0.7, colour="#2f5f8f")
    P.alarm_clock(m, sh.at(0.4, 0.99, 0), 2.72 + pi, s=0.9)
    # a life ring and the banner
    lr = wall(k, 3.62, y=3.4)
    b = np.linspace(0, 2 * pi, 33)
    for i in range(8):
        u = np.linspace(i * pi / 4, (i + 1) * pi / 4, 7)
        lr.path([(0.6 * cos(v), 0.6 * sin(v), 0.12) for v in u], 0.14, STRIPE[i % 2], n=11)
    ban = wall(k, pi, R0 - 0.12, 4.72)
    ban.box(0, 0, 0, 3.0, 0.62, 0.05, "#c8372c", CLOTH)
    ban.box(0, 0.27, 0.03, 3.0, 0.05, 0.02, "#f6d27a")
    ban.box(0, -0.27, 0.03, 3.0, 0.05, 0.02, "#f6d27a")
    ban.label(0, 0, 0.05, 2.7, 0.5, "З РІЗДВОМ", "#c8372c")
    # path of stones and a lamp post by the door, a landing on the right
    for i in range(6):
        a = V(5.6 + 0.95 * i, 0, -3.6 + 0.9 * i)
        y = float(ground(a[0], a[2]))
        k.ball(a[0], y + 0.02, a[2], (0.5, 0.12, 0.42), "#9aa0b4")


LADDER_A = 3.98
_ld = V((R0 - 0.35) * sin(LADDER_A), 0, (R0 - 0.35) * cos(LADDER_A))
LADDER = _ld - unit(_ld) * 0.48


# ---------- moving set ----------
SX = np.sinh(np.linspace(-2.6, 2.6, 96)) * 15.0 + 18
SZ = np.sinh(np.linspace(-2.6, 2.6, 92)) * 13.0 + 7
GX, GZ = np.meshgrid(SX, SZ)


def swell(x, z, t, amp=1.0):
    return amp * (0.36 * np.sin(0.42 * x + 1.7 * t) * np.cos(0.31 * z - 0.6 * t) + 0.24 * np.sin(0.77 * z + 0.35 * x - 2.2 * t) + 0.13 * np.sin(1.5 * x - 1.1 * z + 3.1 * t))


def rough(t):
    return 1.35 - 0.75 * ease(24.6, 27.5, t)


def sea(m, t):
    y = SEA + swell(GX, GZ, t, rough(t)) * np.clip(1.2 - np.hypot(GX - 18, GZ) / 170, 0.2, 1)
    q = np.stack((GX, y, GZ), 2)
    m.add(q, WATER, ink("#2b66a6"), n=-normals(q, False), uv=q, closed=False)


def boat(m, t):
    """A fishing boat with a mast and a lantern; returns a frame for the crew."""
    s = 1.0
    p = BOAT + V(-1.5 * ease(24.5, 28, t), swell(BOAT[0], BOAT[2], t, rough(t)) + 0.1, 0)
    R = rot(-0.05) @ roll(0.13 * rough(t) * sin(1.9 * t)) @ tilt(0.1 * rough(t) * sin(1.5 * t + 1))
    k = Kit(m, p, s=s, R=R)
    u = np.linspace(0, pi, 11)
    x = np.linspace(-1, 1, 21)
    w = np.sqrt(np.maximum(0.0, 1 - np.abs(x) ** 2.4))
    rows = lambda g, h: [np.stack((3.6 * x, 1.0 + 0.5 * x**2 - (1.15 + h) * sin(a) * (0.35 + 0.65 * w), (1.35 + g) * w * cos(a)), 1) for a in u]
    k.sheet(rows(0.0, 0.0), "#2f7fa3")
    k.sheet([r + V(0, 0.05, 0) for r in rows(-0.1, -0.12)], "#b9804a")
    for z in (-1, 1):
        k.path([(3.6 * a, 1.02 + 0.5 * a**2, 1.35 * z * b) for a, b in zip(x, w)], 0.09, "#f8efdf", n=9)
        k.path([(3.45 * a, 0.72 + 0.5 * a**2, 1.33 * z * b) for a, b in zip(x, w)], 0.05, "#c8372c", n=7)
    k.box(0, 0.32, 0, 4.6, 0.08, 1.9, "#a9713f", PLANKS)
    k.rod((0.2, 0.3, 0), (0.2, 5.2, 0), 0.08, "#8a5a36")
    k.rod((0.2, 4.7, 0), (3.4, 1.5, 0), 0.02, "#d8cba8", n=5)
    k.rod((0.2, 4.7, 0), (-3.4, 1.5, 0), 0.02, "#d8cba8", n=5)
    k.path([(-2.4, 2.95, 0), (-1.2, 3.15, 0), (0.2, 3.1, 0)], [0.1, 0.17, 0.12], "#f8efdf", CLOTH, n=11, bend=True)
    k.rod((-2.5, 2.8, 0), (0.2, 2.9, 0), 0.05, "#8a5a36")
    for i in range(3):
        a = k.at(0.2 - 0.45 * i, 5.05 - 0.05 * i, 0)
    k.sheet([[(0.2, 5.2, 0), (0.2, 4.8, 0)], [(-0.9, 5.1 + 0.08 * sin(9 * t), 0.2 * sin(7 * t)), (-0.9, 4.95 + 0.08 * sin(9 * t), 0.2 * sin(7 * t))]], "#f7cf2e")
    X.lantern(m, k.at(0.95, 3.75, 0), 1.15, 1.0, t)
    return k, R


def crew(m, t):
    k, R = boat(m, t)
    joy = ease(24.9, 25.4, t)
    look = lerp(0.0, -0.15, joy)
    spots = ((hnat, -2.0, 0.0), (yurko, -0.85, 0.35), (marta, 1.5, 0.1), (tymko, 2.45, 0.0))
    # They look at the lighthouse: from the boat it is on the left of the picture.
    face = -1.35
    for i, (who, x, z) in enumerate(spots):
        o = k.at(x, 0.36, z)
        a = rot(face)
        big = 0.75 if who is tymko else 1.0
        hop = joy * abs(sin(6.5 * t + i)) * 0.18
        wave = 0.16 * sin(13 * t + 2 * i)
        fear = [o + a @ V(d * 0.42 * big, 1.35 * big + 0.05 * sin(9 * t + d), 0.55 * big) for d in (-1, 1)]
        cheer = [o + a @ V(d * (0.75 + wave * d) * big, 2.75 * big, 0.25) for d in (-1, 1)]
        if who is tymko:
            cat_at = o + a @ V(0, 1.0, 0.62)
            fear = cheer = [cat_at + a @ V(0.24 * d, 0.05, 0.02) for d in (-1, 1)]
            P.cat(m, cat_at - V(0, 0.18, 0), face - pi / 2 + 0.7, 0.72, colour="#8d93a8", t=t)
        hands = [lerp(p, q, joy) for p, q in zip(fear, cheer)]
        pose(m, t, who, o, face, turn=look + 0.1 * sin(2 * t + i), feet=[(o + a @ V(0.2 * d * big, 0, 0), None) for d in (-1, 1)], hands=hands, bob=hop, id=who.name,
             expression=mood(t, [(0, "scared"), (24.95 + 0.08 * i, "shock"), (25.35 + 0.08 * i, "joy")], blinks=(14.9, 15.6)))


def lamp_power(t):
    """The old electric lamp, then the candle in the lens."""
    old = 1 - ease(T_DARK, T_DARK + 0.12, t)
    if 12.1 < t < T_DARK + 0.15:
        old *= 0.45 + 0.55 * (sin(43 * t) * sin(17 * t) > -0.15)
    return old


def star_power(t):
    return ease(T_STAR - 0.55, T_STAR + 0.3, t)


def spin(t):
    return 0.95 * t + 1.2


def beam_dir(t):
    if t < 20:
        a = spin(t)
        return unit(V(sin(a), -0.06, cos(a)))
    return AIMED


def lens(m, t):
    """A beehive lens of glass rings, open on his side so that a hand can put a candle in."""
    d = beam_dir(t)
    a = np.arctan2(d[0], d[2])
    k = Kit(m, LENS - V(0, 0.72, 0), a)
    old, new = lamp_power(t), star_power(t)
    lit = max(old, new)
    glass = "#bfeaf0" if lit < 0.5 else "#fff0b8"
    gap = 0.95
    for j in range(8):
        y = 0.12 + 0.24 * j
        r = 0.98 - 0.42 * abs((y - 0.95) / 1.0) ** 2.2
        if abs(y - 0.95) < 0.3:
            continue
        u = np.linspace(pi + gap * 0.62, 3 * pi - gap * 0.62, 27)
        k.path([(r * sin(v), y, r * cos(v)) for v in u], 0.075, glass, GLOW if lit > 0.5 else SHINY, n=7)
    for z in (1,):                      # the bull's eye
        for r, c in ((0.62, glass), (0.45, glass), (0.28, "#ffffff" if lit < 0.5 else "#fffbe0")):
            u = np.linspace(0, 2 * pi, 25)
            k.path([(r * sin(v), 0.95 + r * 0.82 * cos(v), 0.9 + 0.12 * (0.62 - r)) for v in u], 0.055, c, GLOW if lit > 0.5 else SHINY, n=7)
    for v in (1.4, 2.5, -2.5, -1.4):
        k.rod((1.03 * sin(v), 0, 1.03 * cos(v)), (1.03 * sin(v), 1.95, 1.03 * cos(v)), 0.04, X.GOLD, SHINY, n=8)
    k.turn(0, 1.9, 0, [1.08, 1.08, 0.5, 0.001], [0, 0.08, 0.25, 0.3], X.GOLD, SHINY, n=33)
    if t < 20:
        k.ball(0, 0.95, 0, 0.27 + 0.05 * old, "#fff6cf" if old > 0.4 else "#7a7f92", GLOW if old > 0.4 else SHINY)
        k.can(0, 0, 0, 0.12, 0.75, "#39435c")


def small_things(m, t):
    """What stands on the table."""
    c = TABLE + V(0, TOP, 0)
    feast = t > T_GUST
    X.kolach(m, c + V(-0.05, 0, -0.1) if not feast else c + V(0.05, 0, -0.35), 0.82)
    X.bowl(m, c + V(-0.72, 0, -0.42), 0.27, fill="#e7d3a1")
    X.bowl(m, c + V(0.7, 0, -0.35), 0.27, colour="#2f6f8f", fill="#9c2b46")
    if feast:
        X.varenyky(m, c + V(-0.5, 0, 0.12), 0.72)
        X.fishplate(m, c + V(0.55, 0, 0.12), 0.35, 0.72)
        X.lantern(m, c + V(-0.42, 0.70, -0.86), 0.9, 1.0, t)
    X.plate(m, c + V(-0.02, 0, -1.12), 0.72)
    X.spoon(m, c + V(0.42, 0.04, -1.32), c + V(0.4, 0.05, -0.98))


def plates(m, t):
    # The guest's plate slides across the table and stops in front of the empty chair.
    s = min(1.0, max(0.0, (t + 0.35) / 1.0))
    s = 1 - (1 - s) ** 2.4
    p = lerp(V(-0.02, TOP, -1.0), YOU, s)
    X.plate(m, p, 0.86 if t < 30 else 0.92, colour="#fffaf0", rim="#2f62c4")
    X.spoon(m, YOU + V(0.5, 0.03, 0.18), YOU + V(0.46, 0.05, -0.2))
    if t > T_GUST:
        for a in SEATS.values():
            if a is not None and a != pi:
                X.plate(m, TABLE + V(1.13 * sin(a), TOP, 1.13 * cos(a)), 0.72)


SEATS = {"ostap": pi, "hnat": 2.36, "marta": -2.36, "yurko": 1.52, "tymko": -1.52, "cat": -0.72}


def chair(m, a, r=2.62, colour="#b9804a", stool=False):
    p = TABLE + V(r * sin(a), 0, r * cos(a))
    if stool:
        P.stool(m, p, colour=colour)
    else:
        P.chair(m, p, a + pi, colour=colour)


def keeper(m, t):
    """Everything Ostap does until the guests come."""
    home = V(0, 0, -2.75)
    run0, run1, top0 = 17.35, 18.75, 20.35
    face = mood(t, [(0, "smile"), (2.3, "sad"), (5.4, "neutral"), (6.6, "sad"), (12.9, "shock"), (14.0, "fear"), (16.2, "determined"), (20.6, "neutral"), (21.3, "determined"),
                    (22.2, "scared"), (24.3, "shock"), (24.9, "joy"), (26.6, "surprised"), (28.1, "shock"), (28.8, "joy")], blinks=(1.5, 3.1, 4.6, 7.4, 23.3, 27.4, 30.2))
    held = None
    hold = lambda o, yaw, big=1.0: o + rot(yaw) @ V(0.42, 1.95, 0.62)
    if t < run0:
        push = ease(0.55, 0.0, t)
        o = home
        reach = ease(16.3, T_GRAB, t) * ease(17.2, 16.95, t)
        lean = 0.34 * push + 0.34 * reach + 0.05
        rest = [o + V(d * 0.62, 1.68, 0.78) for d in (-1, 1)]
        slide = V(0.12, TOP + 0.12, -1.35 + 0.35 * push)
        stand = V(0.38, TOP + 0.34, -1.35)
        lift = hold(o, 0)
        right = lerp(rest[1], slide, push)
        right = lerp(right, stand, ease(16.25, T_GRAB, t))
        right = lerp(right, lift, ease(T_GRAB + 0.05, 17.15, t))
        sigh = 0.16 * ease(2.3, 2.9, t) * ease(5.2, 4.6, t) + 0.14 * ease(6.5, 7.1, t) * ease(9, 8.4, t)
        pose(m, t, ostap, o, 0, turn=0.0 + 0.75 * ease(12.9, 13.2, t) * ease(16.1, 15.8, t), nod=0.12 * push + sigh, lean=lean, hands=[rest[0], right], expression=face, id="Остап")
        cndl = lerp(V(0.38, TOP, -1.42), right + V(0, -0.02, 0), ease(T_GRAB, T_GRAB + 0.06, t))
        X.candle(m, cndl, t, 1.0, 0.44)
        return
    if t < 18.95:                        # to the ladder
        u = (t - run0) / (18.95 - run0)
        a, b = home, LADDER
        yaw = float(np.arctan2(b[0] - a[0], b[2] - a[2]))
        n = 4
        ph = u * n
        way = b - a
        at = lambda j, d: a + (V(0.194 * d, 0, 0.056 * d) if j <= 0 else way * min(1, (j + 0.35) / n) + rot(yaw) @ V(0.18 * d, 0, 0))
        o = a + way * min(1, u)
        right = lerp(hold(home, 0), hold(o, yaw), ease(0, 0.25, u))
        # He runs facing us a little, so the candle and the face stay in view.
        turned = lerp(0, yaw, ease(0, 0.3, u))
        pose(m, t, ostap, o, turned, turn=0.75, feet=steps(ph, at, lambda j: 0.0 if j <= 0 else yaw), hands=[o + rot(turned) @ V(-0.5, 1.4, 0.3 * cos(pi * ph)), right], bob=0.08 * sin(pi * ph) ** 2, lean=0.12, expression=face, id="Остап")
        X.candle(m, right, t, 0.8, 0.44)
        return
    if t < top0:                         # up the ladder; the striped neck hides the last metres
        u = (t - 18.95) / (top0 - 18.95)
        y = 6.4 * u ** 0.9
        yaw = LADDER_A + pi - pi         # to the wall
        a = rot(LADDER_A)
        o = LADDER + V(0, y, 0)
        s = sin(22 * u)
        feet = [(o + a @ V(0.2 * d, 0.18 * d * s, 0.12), None) for d in (-1, 1)]
        right = o + a @ V(0.95, 2.05, 0.1)
        pose(m, t, ostap, o, LADDER_A, turn=-0.9, feet=feet, hands=[o + a @ V(-0.4, 2.3 + 0.25 * s, 0.48), right], expression=face, id="Остап")
        X.candle(m, right, t, 0.8, 0.44)
        return
    if t < T_KNOCK - 0.05:               # in the lamp house
        u = ease(top0, 20.95, t)
        a, b = V(-1.95, DECK - 2.2, 0.55), V(-1.95, DECK, 0.55)
        o = lerp(a, b, u)
        go = ease(20.9, 21.35, t)
        end = V(-1.5, DECK, 0.75)
        o = lerp(o, end, go)
        yaw = lerp(1.1, 2.0, go)
        put = ease(21.3, T_SET, t)
        back = ease(T_SET + 0.1, 22.4, t)
        inside = LENS - V(0, 0.62, 0) + V(0, 0, 0)
        carry = hold(o, yaw) + V(0.15, 0, 0.1)
        right = lerp(carry, inside + V(-0.08, 0.08, 0.05), put)
        cndl = lerp(carry, inside, put)
        wide = ease(24.4, 24.9, t)
        a3 = rot(yaw)
        right = lerp(right, o + a3 @ V(0.55, 1.35, 0.45), back)
        left = o + a3 @ V(-0.5, 1.35, 0.4)
        right, left = lerp(right, o + a3 @ V(0.95, 2.6, 0.1), wide), lerp(left, o + a3 @ V(-0.95, 2.6, 0.1), wide)
        pose(m, t, ostap, o, yaw, turn=lerp(-0.35, -0.75, back), nod=0.05, lean=0.22 * put * (1 - back), hands=[left, right],
             feet=[(o + a3 @ V(0.2 * d, 0, 0), None) for d in (-1, 1)], expression=face, id="Остап")
        X.candle(m, cndl, t, lerp(0.8, 1.5, star_power(t)), 0.44)
        return
    # back in the room, he hears the knock
    X.candle(m, LENS - V(0, 0.62, 0), t, 1.5, 0.44)
    if t < T_GUST:
        o = V(0.55, 0, -2.85)
        yaw = 0.75
        a = rot(yaw)
        wide = ease(28.5, 28.95, t)
        jump = 0.0
        rest = [o + a @ V(-0.5, 1.35, 0.35), o + a @ V(0.5, 1.35, 0.35)]
        near = [o + a @ V(-0.28, 1.95, 0.6), o + a @ V(0.28, 1.95, 0.6)]
        hug = [o + a @ V(-1.05, 2.25 + 0.06 * sin(9 * t), 0.35), o + a @ V(1.05, 2.25 + 0.06 * sin(9 * t + 1), 0.35)]
        sh = ease(27.85, 28.05, t)
        hands = [lerp(lerp(r, n, sh), h, wide) for r, n, h in zip(rest, near, hug)]
        pose(m, t, ostap, o, yaw, turn=0.45, hands=hands, bob=0.0, expression=face, id="Остап")


def door(m, t):
    """The door hangs on the far side and swings into the storm."""
    w = 2 * (R1 - 0.1) * sin(HALF)
    c = V((R1 - 0.12) * sin(DOOR), 0, (R1 - 0.12) * cos(DOOR))
    tang = V(cos(DOOR), 0, -sin(DOOR))
    knock = 0.0
    for q in (T_KNOCK, T_KNOCK + 0.33, T_KNOCK + 0.66):
        knock += 0.05 * np.exp(-((t - q - 0.03) / 0.045) ** 2)
    swing = ease(T_DOOR, T_DOOR + 0.42, t) * (1.9 - 0.12 * sin(9 * (t - T_DOOR)) * np.exp(-2 * max(0, t - T_DOOR)))
    if t > T_GUST:
        swing = 0
    hinge = c - tang * (w / 2) * 1
    k = Kit(m, hinge, yaw=DOOR + pi + swing + knock)
    # local +X runs from the hinge along the door
    k = Kit(m, hinge, R=rot(DOOR) @ rot(-swing - knock))
    k.box(w / 2, 2.08, 0, w - 0.04, 4.16, 0.16, "#8a4a2c", PLANKS)
    for y in (0.6, 3.5):
        k.box(w / 2, y, -0.1, w - 0.2, 0.2, 0.06, "#5d6278")
    k.ball(w - 0.32, 1.8, -0.14, 0.1, X.GOLD, SHINY)
    k.turn(w / 2, 2.55, -0.09, [0.3, 0.38, 0.3], [-0.03, 0, 0.03], "#2f7a4a", LEAF_, R=tilt(pi / 2), n=25)  # a wreath
    for i in range(6):
        k.ball(w / 2 + 0.33 * cos(i * 1.05), 2.55 + 0.33 * sin(i * 1.05), -0.15, 0.06, "#e0463a", SHINY, n=9, rows=7)


LEAF_ = 85


def guests(m, t):
    """Four fishermen and a cat on the threshold."""
    d = V(sin(DOOR), 0, cos(DOOR))
    s = V(cos(DOOR), 0, -sin(DOOR))
    yaw = DOOR + pi + 0.0
    a = rot(yaw)
    came = ease(T_DOOR + 0.2, T_DOOR + 0.9, t)
    rows = ((tymko, 4.05, 0.0, 0.0), (marta, 5.2, -0.72, 0.06), (yurko, 5.3, 0.78, 0.1), (hnat, 6.1, -0.05, 0.16))
    for i, (who, r, side, late) in enumerate(rows):
        o = d * (r + 3.2 * (1 - came)) + s * side
        gy = 0.0 if np.hypot(o[0], o[2]) < R1 + 0.2 else max(0.0, float(ground(o[0], o[2])))
        o = V(o[0], gy + (0.0 if i < 3 else 0.62), o[2])
        big = 0.72 if who is tymko else 1.0
        w = gesture(t, 28.6 + 0.12 * i, 30.6 + 0.1 * i)
        hop = 0.05 * abs(sin(7 * t + i)) * ease(28.4, 28.8, t)
        hands = [o + a @ V(0.45 * q * big, 1.2 * big, 0.35) for q in (-1, 1)]
        if who is tymko:
            c = o + a @ V(0, 0.95, 0.6)
            hands = [c + a @ V(0.26 * q, 0.1, -0.02) for q in (-1, 1)]
            P.cat(m, c - V(0, 0.2, 0), yaw - pi / 2 + 0.55, 0.78, colour="#8d93a8", t=t)
        elif who is yurko:
            g = o + a @ V(0.62, 2.45, 0.7)
            hands[1] = g
            X.lantern(m, g, 1.1, 1.0, t)
        elif who is marta:
            hands[0] = lerp(hands[0], o + a @ V(-0.72 + 0.14 * sin(14 * t), 2.75, 0.35), w)
        else:
            hands[1] = lerp(hands[1], o + a @ V(1.05 + 0.12 * sin(13 * t), 3.35, 0.35), w)
            fish_at = o + a @ V(-0.62, 1.45, 0.62)
            hands[0] = fish_at + V(0, 0.35, 0)
        pose(m, t, who, o, yaw, turn=0.12 * sin(1.7 * t + i), feet=[(o + a @ V(0.2 * q * big, 0, 0), None) for q in (-1, 1)], hands=hands, bob=hop, id=who.name,
             expression=mood(t, [(0, "smile"), (28.5 + 0.1 * i, "joy" if i % 2 else "happy"), (30.3, "smile" if i else "laugh")], blinks=(28.3 + 0.2 * i, 30.1 + 0.15 * i)))


def feast(m, t):
    """Six at the table and one free chair."""
    chair(m, pi, colour="#b9804a")
    you = ease(35.75, 36.1, t)
    wave = ease(37.15, 37.45, t)
    for i, (name, who) in enumerate((("ostap", ostap), ("hnat", hnat), ("marta", marta), ("yurko", yurko), ("tymko", tymko))):
        a = SEATS[name]
        if name != "ostap":
            chair(m, a, colour=("#c8372c", "#2f7fa3", "#eab02e", "#2f8f8a")[i - 1], stool=True)
        p = TABLE + V(2.62 * sin(a), 0, 2.62 * cos(a))
        high = 0.97 if who is not tymko else 1.3
        if who is tymko:
            Kit(m, p).soft(0, 1.12, 0, 0.8, 0.34, 0.7, "#8f2f3a", e=0.4)
        yaw = a + pi
        A = rot(yaw)
        o = p
        size = 0.72 if who is tymko else 1.0
        cam = (m.eye - p)
        to_cam = np.arctan2(cam[0], cam[2]) - yaw
        to_cam = (to_cam + pi) % (2 * pi) - pi
        chat = 0.35 * sin(1.6 * t + 2.1 * i)
        look = lerp(chat, float(np.clip(to_cam, -1.25, 1.25)), you)
        rest = [o + A @ V(0.42 * d * size, 1.78, 0.95 * size) for d in (-1, 1)]
        far = -1 if who in (hnat, yurko) else 1    # the arm that does not cover a face
        up_ = o + A @ V(far * ((1.25 if who is hnat else 0.95) + 0.13 * sin(13 * t + i)) * size, lerp(2.75, 2.95, i % 2) * (0.92 if who is tymko else 1), 0.35)
        toast = o + A @ V(0.36 * size, 2.15 + 0.12 * sin(5 * t + i), 0.95 * size)
        cheers = ease(32.2 + 0.15 * i, 32.7 + 0.15 * i, t) * ease(34.6, 34.2, t)
        hands = [lerp(rest[0], up_, wave * (far < 0)), lerp(lerp(rest[1], toast, cheers), up_, wave * (far > 0))]
        if name == "ostap":              # he offers the seventh plate
            offer = ease(35.8, 36.25, t) * (1 - wave)
            hands[1] = lerp(hands[1], o + A @ V(0.35, 1.95, 1.3), offer)
            hands[0] = lerp(hands[0], o + A @ V(-0.35, 1.95, 1.3), offer)
        moods = ["joy", "laugh", "happy", "laugh", "joy"]
        sit(m, t, who, (p[0], high, p[2]), yaw, turn=look, nod=0.05 * sin(6 * t + i) * (1 - you) + 0.06 * you, hands=hands, id=who.name,
            expression=mood(t, [(0, moods[i]), (34.4 + 0.06 * i, "smile"), (35.9 + 0.05 * i, "happy"), (37.2, "joy")], blinks=(33.1 + 0.23 * i, 35.3 + 0.11 * i, 38.6 + 0.17 * i)))
        if cheers > 0.02 and name != "ostap" and t < 34.7:
            P.cup(m, hands[1] + V(0, -0.02, 0) + A @ V(0, 0, 0.12), yaw, 1.15, colour=("#c8372c", "#2f7fa3")[i % 2])
    a = SEATS["cat"]
    chair(m, a, 2.2, "#7a4a2c", stool=True)
    p = TABLE + V(2.2 * sin(a), 0.95, 2.2 * cos(a))
    P.cat(m, p, lerp(0.35, -0.75, ease(35.9, 36.3, t)), 1.0, colour="#8d93a8", t=t)


def gull_act(m, t):
    a = 0.62
    p = V(4.5 * sin(a), DECK + 1.04, 4.5 * cos(a))
    if t > 24.4:
        return
    laugh = ease(8.45, 8.7, t) * ease(11.75, 11.3, t)
    shock = ease(T_DARK, T_DARK + 0.12, t)
    if t > 13.6:                         # it leaves in a hurry
        u = t - 13.6
        p = p + V(-1.2 * u, 1.6 * u + 0.5 * sin(18 * t), 3.0 * u)
        if u > 2.0:
            return
    X.gull(m, p, yaw=-0.18, s=1.35, laugh=laugh, t=t, shock=shock, look=-0.25 * laugh)


def weather(m, t):
    """Snow that flies on the wind and never enters the rooms; one gust through the open door wipes the lens."""
    eye = m.eye
    n, span = 900, 22
    a, b, c, d, e = np.random.default_rng(128).random((5, n))
    wind = 5.2 * t if t < 24.6 else 5.2 * 24.6 + 5.2 * (t - 24.6) - 4.1 * max(0, t - 24.6 - 1.0)
    pos = np.stack((a * span + wind, b * span - t * 2.9, c * span + 0.25 * wind), 1)
    q = eye + (pos - eye) % span - span * 0.5
    r = np.hypot(q[:, 0], q[:, 2])
    out = ~((r < R1) & (q[:, 1] < DECK) & (q[:, 1] > -0.2) | (r < 3.0) & (q[:, 1] < DECK + 5))
    front = (abs(q[:, 0]) < 4.4) & (q[:, 2] > 0) & (q[:, 2] < 6) & (q[:, 1] < ROOM_H) & (q[:, 1] > 0)
    out &= ~front
    m.air.emit(q[out], (0.012 + 0.032 * d**3)[out], (0.45 + 0.5 * e)[out], 0, e[out])
    if T_DOOR < t < T_GUST:              # flakes in the doorway
        g = np.random.default_rng(7).random((4, 160))
        u = (g[0] + 0.5 * (t - T_DOOR)) % 1
        dirn = -V(sin(DOOR), 0, cos(DOOR))
        p = V(5.0 * sin(DOOR), 0, 5.0 * cos(DOOR)) + dirn * (3.2 * u)[:, None] + V(cos(DOOR), 0, -sin(DOOR)) * (1.9 * (g[1] - 0.5))[:, None] + up * (3.4 * g[2] * (1 - 0.4 * u))[:, None]
        m.air.emit(p, 0.02 + 0.03 * g[3], 0.85 * (1 - u) * ease(T_DOOR, T_DOOR + 0.3, t), 0, g[3])
    w = ease(T_GUST - 0.42, T_GUST - 0.1, t) * ease(T_GUST + 0.5, T_GUST + 0.12, t)
    if w > 0:
        from engine.camera import project
        g = np.random.default_rng(9).random((4, 130))
        eye_, B, *_ = project(inside.spline(t))
        s = (t - T_GUST) * 5.5
        p = eye_ + B @ np.stack(((g[0] * 5 - 2.5) - 1.0 * s, g[1] * 6.4 - 3.2 + 0.2 * s, -(2.4 + 1.1 * g[2]) + 0 * g[0]))[:, :, None][:, :, 0] if False else (eye_[:, None] + B @ np.stack((g[0] * 5 - 2.5 - 0.7 * s, g[1] * 6.4 - 3.2, -(2.4 + 1.1 * g[2])))).T
        m.air.emit(p, 0.75 + 0.55 * g[3], min(1.0, 1.5 * w), 1, g[3])


def torch(m, t):
    p = getattr(m, "flame", None)
    if p is None:
        return dict(flame=(0.0, -50.0, 0.0), halo=0.0)
    return dict(flame=tuple(p), halo=float((0.75 + 0.05 * sin(13 * t)) * (1 + 0.8 * ease(23.2, 24.2, t)) * ease(T_GUST, T_GUST - 0.1, t)))


def animate(m, t):
    sea(m, t)
    lens(m, t)
    small_things(m, t)
    plates(m, t)
    X.fir_tree(m, V(2.25, 0, -3.05), 2.75, t, 1.0)
    X.garland(m, V(-3.6, 5.0, -2.9), V(-1.55, 5.05, -4.35), 0.45, 5, t)
    X.garland(m, V(1.55, 5.05, -4.35), V(3.6, 5.0, -2.9), 0.45, 5, t)
    if not T_KNOCK - 0.05 <= t < T_GUST:            # the empty chair would stand between us and the door
        chair(m, 0.0, 2.55, "#c8372c")
    door(m, t)
    gull_act(m, t)
    if 11.0 < t < 27.0:
        crew(m, t)
    if T_DOOR - 0.1 < t < T_GUST:
        guests(m, t)
    if t < T_GUST:
        keeper(m, t)
    else:
        X.candle(m, LENS - V(0, 0.62, 0), t, 1.5, 0.44)
        feast(m, t)
    weather(m, t)
    # ---- light ----
    flash = 0.0
    for q in (4.9, 10.35, 13.15, 15.0):
        flash += np.exp(-max(0, t - q) * 9) * (t >= q) + 0.6 * np.exp(-max(0, t - q - 0.16) * 11) * (t >= q + 0.16)
    old, new = lamp_power(t), star_power(t)
    flick = 1 + 0.05 * sin(11 * t) + 0.04 * sin(23 * t + 1)
    cand = V(0.38, TOP + 0.6, -1.42)
    room = 1.0
    if t > 17.0:
        room = lerp(1.0, 0.3, ease(17.2, 19.2, t))
        cand = lerp(cand, V(-2.6, 2.6, -2.0), ease(17.3, 18.9, t))
    if t > 24:
        cand, room = V(-2.6, 1.6, 0.2), 0.62
    lamp2 = ease(T_DOOR + 0.05, T_DOOR + 0.5, t) if t < T_GUST else 0.0
    if lamp2:
        cand = lerp(cand, V(3.3, 2.5, -2.0), lamp2)
        room = lerp(room, 0.95, lamp2)
    if t > T_GUST:
        cand, room = V(0.0, 2.9, -0.3), 1.12
    up_there = max(0.95 * old, 0.5 * ease(20.4, 21.2, t), 1.25 * new)
    m.uniforms.update(room=float(room * flick), candle=tuple(cand), lampy=float(up_there), lampPos=tuple(LENS + V(0, 0.15, 0)), beamDir=tuple(beam_dir(t)),
                      beam=float(0.8 * old + 1.5 * new), star=float(new * (0.9 + 0.1 * sin(6 * t))), bolt=float(flash), clear=float(ease(24.6, 27.5, t)),
                      boatLamp=tuple(BOAT + V(-0.8 - 1.5 * ease(24.5, 28, t), 3.2, 0.7)), boatOn=float(11 < t < 27), **torch(m, t))


SHADER = """
uniform float room,lampy,beam,star,bolt,clear,boatOn;
uniform vec3 candle,lampPos,beamDir,boatLamp,flame;uniform float halo;
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    if(k==20){
        float steep=smoothstep(.86,.66,n.y);
        vec3 rock=mix(vec3(.26,.27,.4),vec3(.62,.62,.74),clamp(.35+nl*.5+grit*.9+(a-.5)*.9,0.,1.));
        col=mix(col*1.05,rock,max(steep,smoothstep(-1.3,-1.9,p.y+grit*.6)));
        col*=mix(.5,1.,smoothstep(-2.4,-1.4,p.y));
    }
}
float fall(vec3 p,vec3 l,float r){vec3 d=p-l;return 1./(1.+dot(d,d)/(r*r));}
vec3 shaft(vec3 ro,vec3 rd,float maxd){
    if(beam<.01)return vec3(0.);
    vec3 w=ro-lampPos;
    float b=dot(rd,beamDir),d=dot(rd,w),e=dot(beamDir,w),den=max(1.-b*b,.004);
    float s=max((e-b*d)/den,0.);
    float t=clamp(dot(lampPos+beamDir*s-ro,rd),0.,maxd);
    s=max(dot(ro+rd*t-lampPos,beamDir),0.);
    float q=length(ro+rd*t-lampPos-beamDir*s);
    float r=.42+.062*s;
    float i=exp(-q*q/(r*r))*exp(-s*.03)/max(sqrt(den),.36)*(.34+.5/(1.+.12*s));
    return beam*vec3(1.,.83,.5)*.52*i;
}
vec3 aura(vec3 ro,vec3 rd,float maxd){
    float t=clamp(dot(flame-ro,rd),0.,maxd+.25);
    float q=length(ro+rd*t-flame);
    return halo*(vec3(1.,.62,.24)*.34*exp(-q*2.6)+vec3(1.,.8,.45)*.8*exp(-q*11.));
}
vec3 flare(vec3 ro,vec3 rd){
    if(star<.01)return vec3(0.);
    vec3 to=lampPos-ro;float far=length(to);
    vec3 d=to/far;
    vec3 rr=normalize(cross(d,vec3(0.,1.,0.))),uu=cross(rr,d);
    vec3 e=rd-d*dot(rd,d);
    float grow=smoothstep(7.,24.,far);
    vec2 q=vec2(dot(e,rr),dot(e,uu))/mix(1.,.62,grow);
    if(dot(rd,d)<0.)return vec3(0.);
    float l=length(q);
    float cross_=exp(-abs(q.x)*13.-abs(q.y)*190.)+exp(-abs(q.y)*8.-abs(q.x)*190.);
    vec2 z=mat2(.7071,.7071,-.7071,.7071)*q;
    cross_+=.55*(exp(-abs(z.x)*26.-abs(z.y)*230.)+exp(-abs(z.y)*26.-abs(z.x)*230.));
    return star*grow*(vec3(1.,.86,.55)*(.5*exp(-l*9.)+1.5*exp(-l*44.))+vec3(1.25,1.08,.75)*cross_);
}
void tone(inout vec3 col,int k,vec3 p,vec3 n){
    vec3 rd=p-eye;float dist=length(rd);rd/=dist;
    vec3 un=1./mix(vec3(1.),vec3(.249,.363,.647),storm);
    if(k==82){col*=un*.64;}
    else if(k!=3){
        float in_=step(length(p.xz),5.14)*step(p.y,5.32)*step(-.3,p.y);
        float porch=(1.-in_)*smoothstep(-1.,2.5,p.z)*step(p.y,1.5)*exp(-.11*max(0.,p.z-3.))*exp(-.1*abs(p.x));
        vec3 l=normalize(candle-p);
        float g=fall(p,candle,3.3)*(.5+.6*max(0.,dot(n,l)))*room*(in_+.55*porch);
        if(k<20)col*=vec3(1.)+g*vec3(1.35,.74,.10);
        else col*=vec3(1.)+g*vec3(8.6,4.1,.45)+in_*vec3(1.1,.55,.12);
        if(k==20||k==24)col*=1.35;
        else if(k>=20&&k!=90)col*=mix(1.75+.7*max(0.,n.z),1.,in_);
        float hi=step(8.3,p.y)*step(length(p.xz),4.9);
        vec3 l2=normalize(lampPos-p);
        float g2=min(lampy*fall(p,lampPos,2.7),k==81?.22:.7)*(.45+.65*max(0.,dot(n,l2)))*hi;
        if(k<20)col*=vec3(1.)+g2*vec3(1.35,.86,.32);
        else col*=vec3(1.)+g2*vec3(8.,4.4,1.1)+hi*min(lampy,1.)*vec3(1.5,.85,.15);
        float bl=boatOn*fall(p,boatLamp,2.6);
        if(k<20)col*=vec3(1.)+bl*vec3(1.1,.68,.22);
        else col*=vec3(1.)+bl*vec3(5.,2.8,.7);
        // what the beam touches
        vec3 w=p-lampPos;float s=dot(w,beamDir);
        float q=length(w-beamDir*s),r=1.5+.085*max(s,0.);
        float hit=beam*step(3.2,s)*exp(-s*.03)*exp(-q*q/(r*r))*(.35+.65*max(0.,-dot(n,beamDir)));
        col*=vec3(1.)+hit*(k<20?vec3(.42,.27,.07):vec3(1.7,1.1,.4));
        if(k==90){
            float h=p.y+2.5;
            vec3 water=mix(vec3(.022,.066,.17),vec3(.09,.26,.45),smoothstep(-.8,.95,h));
            float w1=noise(p.xz*.05+vec2(tm*.02,0.))+.6*noise(p.zx*.13-vec2(0.,tm*.03));
            water+=vec3(.36,.5,.62)*smoothstep(.30,.95,h+1.15*(w1-.8))*.75;
            vec3 hv=normalize(reflect(rd,n));
            water+=vec3(.5,.62,.85)*pow(max(0.,dot(hv,normalize(vec3(-.42,.62,-.66)))),18.)*.35;
            water+=(beam*vec3(1.,.74,.36)*exp(-q*q/(r*r*2.2))*step(0.,s)*.62)*(.4+.6*smoothstep(.55,1.,w1));
            water+=star*vec3(1.,.72,.34)*.75*exp(-abs(dot(normalize(cross(lampPos-eye,vec3(0.,1.,0.))),p-lampPos))*.42)*smoothstep(.68,1.02,w1)*step(length(lampPos.xz-eye.xz),60.);
            float shore=exp(-max(0.,length((p.xz-vec2(1.2,0.))*vec2(.86,1.))-9.3)*.9);
            water=mix(water,vec3(.52,.62,.78),shore*smoothstep(.35,.9,w1+.25*sin(p.x*2.+tm*3.)));
            water+=vec3(1.1,.6,.18)*bl*.55*smoothstep(.5,.9,w1);
            col=water;
        }
    }
    col*=1.+bolt*(k<20?.55:1.5)*vec3(.8,.92,1.2);
    col+=shaft(eye,rd,dist)+aura(eye,rd,dist);
    float gap=length(lampPos-eye);
    if(dist>gap*.86)col+=flare(eye,rd);
}
vec3 night(vec3 d){
    float h=d.y;
    vec3 col=mix(vec3(.115,.205,.42),vec3(.05,.10,.27),smoothstep(-.02,.30,h));
    col=mix(col,vec3(.016,.034,.12),smoothstep(.25,.9,h));
    vec2 p=d.xz/max(h+.12,.06);
    float c=noise(p*.07+vec2(tm*.012,tm*.004))*.62+noise(p*.17+vec2(tm*.02,0.))*.27+noise(p*.4)*.11;
    float cloud=smoothstep(.44,.66,c)*smoothstep(-.03,.12,h);
    vec3 cc=mix(vec3(.075,.12,.25),vec3(.20,.28,.47),smoothstep(.5,.72,c));
    col=mix(col,cc,cloud*mix(.92,.3,clear));
    vec2 g=vec2(atan(d.x,d.z)*26.,asin(clamp(h,-1.,1.))*30.);
    for(int i=0;i<2;i++){
        vec2 id=floor(g),f=fract(g)-.5;
        float r=hash(id+float(i)*17.);
        vec2 o=vec2(hash(id+3.1),hash(id+7.7))-.5;
        float s=length(f-o*.7);
        float tw=.6+.4*sin(tm*(2.+4.*r)+r*50.);
        col+=vec3(.95,.97,1.15)*step(.72,r)*exp(-s*s*mix(260.,90.,step(.965,r)))*tw*(1.-cloud*.8)*mix(.3,1.05,clear)*smoothstep(.02,.16,h);
        g=g*1.73+5.;
    }
    vec3 moon=normalize(vec3(-.46,.42,-.78));
    float l=length(d-moon);
    col+=vec3(.95,.93,.8)*(1.-smoothstep(.055,.059,l))*(1.-.12*noise(d.xy*2.))+vec3(.30,.36,.5)*exp(-l*6.5)*.7;
    col+=bolt*vec3(.42,.5,.72)*(.35+cloud);
    return col+shaft(eye,d,400.)+flare(eye,d)+aura(eye,d,400.);
}
#define sky night
"""

K = [
    # a table for two: over the empty chair
    (-1.0, (0.75, 5.0, 6.1), (0.0, 1.62, -0.85), 44),
    (0.7, (0.70, 4.9, 6.0), (0.0, 1.62, -0.85), 44),
    (2.7, (0.35, 4.2, 6.2), (0.0, 1.75, -1.0), 43),
    (3.5, (0.4, 4.2, 8.0), (0.0, 2.5, -1.0), 43),
    (4.9, (3.0, 7.4, 26.5), (0.3, 5.2, 0.0), 44),        # «маяк»: the whole lighthouse
    (6.4, (5.2, 8.6, 27.5), (0.5, 5.4, 0.0), 43),
    (8.5, (6.2, 10.6, 9.2), (2.3, 10.15, 2.4), 41),      # the gull
    (10.3, (6.5, 10.9, 8.1), (2.3, 10.35, 2.2), 41),
    (12.0, (6.9, 10.7, 9.6), (1.6, 10.35, 1.5), 43),
    (13.3, (8.6, 9.9, 13.8), (1.8, 9.8, 1.2), 44),       # dark
    (13.95, (16.5, 6.0, 20.5), (35.5, 0.0, 12.0), 46),
    (14.65, (23.4, 2.6, 22.3), (34.0, 0.75, 12.0), 43),  # the boat
    (15.6, (24.4, 2.0, 21.9), (33.6, 0.9, 12.0), 41),
    (16.35, (3.6, 4.4, 9.4), (-0.3, 2.2, -1.7), 43),
    (17.0, (1.6, 4.2, 7.2), (0.0, 2.35, -1.7), 42),      # the candle
    (17.6, (0.8, 3.9, 6.9), (-0.7, 2.5, -2.2), 42),
    (18.8, (0.3, 3.8, 7.2), (-2.2, 2.8, -2.4), 43),
    (19.9, (0.0, 7.2, 10.0), (-1.7, 6.4, -1.0), 45),     # up along the stripes
    (20.9, (0.3, 11.2, 8.4), (-0.7, 10.55, 0.3), 43),
    (22.0, (0.9, 11.0, 6.6), (-0.5, 10.4, 0.3), 41),    # behind the glass
    (23.7, (1.7, 10.8, 5.7), (-0.3, 10.3, 0.1), 40),
    (24.35, (3.6, 10.7, 7.4), (0.0, 10.3, 0.1), 42),
    (24.9, (20.0, 7.6, 14.0), (2.6, 9.4, 0.9), 44),
    (25.55, (50.0, 7.0, 24.0), (24.0, 3.1, 8.6), 44),     # «зіркою»: from the sea
    (26.4, (51.5, 6.4, 24.4), (24.0, 2.9, 8.6), 42),
    (27.6, (52.5, 6.2, 24.8), (24.0, 2.9, 8.6), 42),
]
K2 = [
    (25.4, (0.9, 3.7, 8.4), (0.9, 2.2, -2.3), 44),
    (26.4, (0.6, 3.6, 7.6), (1.35, 2.15, -2.4), 44),
    (27.2, (0.1, 3.5, 6.9), (2.05, 2.15, -2.3), 44),     # the knock
    (28.2, (-1.3, 3.1, 4.6), (3.35, 2.2, -2.5), 45),     # «на порозі»
    (29.9, (-1.0, 2.9, 4.1), (3.4, 2.15, -2.5), 44),
    (30.9, (0.3, 2.3, 1.7), (3.2, 1.05, -2.2), 43),    # the cat
    (31.4, (0.2, 3.4, 5.0), (2.2, 2.1, -1.8), 43),
    (32.1, (0.4, 5.6, 11.6), (0.0, 1.85, -0.7), 43),     # the feast
    (34.0, (0.0, 5.6, 10.4), (0.0, 1.85, -0.6), 43),
    (35.9, (-0.1, 5.5, 7.7), (0.0, 1.75, -0.45), 43),    # the seventh plate
    (37.2, (0.0, 5.2, 7.9), (0.0, 2.05, -0.7), 43),
    (39.4, (0.6, 7.4, 25.5), (0.2, 6.2, 0.0), 45),
    (41.0, (0.8, 7.8, 28.5), (0.2, 6.5, 0.0), 45),
]
street = Shot("maiak", 0, K, light="xmas", shadow=((2, 2, 0), 19), sd=0.3, fast=((3.6, 5.0), (13.3, 14.6), (15.6, 16.7), (24.4, 25.6)), rim=0.75)
inside = Shot("stil", T_KNOCK - 0.05, K2, light="xmas", shadow=((2, 2, 0), 19), sd=0.3, fast=((27.3, 28.0), (31.3, 32.2)), rim=0.75)

scene = Scene(length=39.9, shots=[street, inside], world=world, animate=animate, cast=CAST, shader=SHADER)
