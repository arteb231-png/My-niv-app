"""«Хто з'їв кутю?» A six-year-old detective, four suspects, one log house in the Carpathians and the first star."""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import xmas as X

from engine import props as P
from engine.animation import mood, sit, steps
from engine.camera import Shot
from engine.characters import SOLID, _ink, _skin_point, load, measure, pose
from engine.core import V, ease, lerp, normals, roll, rot, tilt, unit, up
from engine.kit import CEILING, CLOTH, GLASS, GLOW, MATTE, PLANKS, SHINY, Kit, ink, shade
from engine.lighting import SUNS
from engine.scene import Scene

SUNS["hut"] = ((-0.62, 0.55, 0.42), 0.0, 0.9)

# ---------- cast: all new ----------
GIRL = {
    "name": "Соломійка", "body": dict(torso=0.215, upperArm=0.17, foreArm=0.17, thigh=0.16, shin=0.155, headR=0.205, torsoW=0.95, limbW=0.92),
    "head": dict(shape="circle", skin="#fbdcc0", hair=dict(style="pigtails", color="#8a3f1c", ribbon="#eab02e")),
    "face": dict(eyes="oval", brows="thin", browColor="#7a3516", blush=1.7, extras=["freckles"]),
    "clothes": dict(top=dict(type="dress", color="#c8372c", pattern=dict(dots="#fff3d6")), bottom=dict(type="none", color="#3a2a22"), shoes=dict(type="boots", color="#5a3420")),
    "accessories": [dict(type="hat", color="#9a6a3c", band="#4b2f22"), dict(type="cape", color="#7a5a3a")],
}
solomiyka = load(GIRL)
bare = load({**GIRL, "name": "Соломійка без капелюха", "accessories": [dict(type="cape", color="#7a5a3a")]})
panas = load({
    "name": "Дід Панас", "body": dict(torso=0.32, upperArm=0.215, foreArm=0.21, thigh=0.25, shin=0.245, headR=0.21, torsoW=1.24),
    "head": dict(shape="wide", skin="#efc7a4", hair=dict(style="balding", color="#f1ede6", moustache="#fbf8f2")),
    "face": dict(eyes="oval", brows="bushy", browColor="#f1ede6", blush=1.5, extras=["moustache", "wrinkles"]),
    "clothes": dict(top=dict(type="vyshyvanka", color="#fbf7ee", pattern=dict(panel="#c8372c", cuffs=True)), bottom=dict(type="trousers", color="#3d3550"), shoes=dict(type="boots", color="#3a2a22")),
    "accessories": [],
})
bohdan = load({
    "name": "Тато", "body": dict(torso=0.34, upperArm=0.225, foreArm=0.22, thigh=0.285, shin=0.275, headR=0.2, torsoW=1.12),
    "head": dict(shape="egg", skin="#f0c9a6", hair=dict(style="short", color="#4a2c1a", beard="#4a2c1a")),
    "face": dict(eyes="oval", brows="brush", browColor="#3a2418", blush=1.1, extras=["beard", "moustache-small"]),
    "clothes": dict(top=dict(type="hoodie", color="#2f7a55", shirt="#fff3d6", pattern=dict(stripes="#fff3d6", cuffs=True)), bottom=dict(type="trousers", color="#3f5f8f"), shoes=dict(type="shoes", color="#6b3f24")),
    "accessories": [],
})
orysia = load({
    "name": "Бабуся Орися", "body": dict(torso=0.27, upperArm=0.19, foreArm=0.19, thigh=0.215, shin=0.21, headR=0.21, torsoW=1.3),
    "head": dict(shape="circle", skin="#f4d0b0", hair=dict(style="bun", color="#e9e4dc")),
    "face": dict(eyes="oval", brows="thin", browColor="#b9ada0", blush=1.9, extras=["wrinkles"]),
    "clothes": dict(top=dict(type="vyshyvanka", color="#fbf7ee", pattern=dict(panel="#2f62c4", cuffs=True)), bottom=dict(type="skirt", color="#2f7f6f", band="#eab02e"), shoes=dict(type="boots", color="#8a3324")),
    "accessories": [dict(type="headscarf", color="#2f62c4")],
})
CAST = (solomiyka, bare, panas, bohdan, orysia)
GINGER, STRIPE = "#e58d3c", "#b8602a"

# ---------- places ----------
WX, WZ, WH = 6.3, -5.0, 6.3               # half width, back wall, height
TABLE = V(0, 0, 0.6)
TOP = 1.6
POT = TABLE + V(0, TOP, 0)
WIN = V(0, 4.35, WZ)                      # the window for the first star
SLATE = V(2.42, 3.62, WZ + 0.36)
CAT = V(-3.15, 2.02, -3.05)
STAR = V(-1.2, 5.75, -12.0)
HONEY = "#f2a51e"
T_CUT = 31.92
T_STAR = 35.36

DROPS = [(-2.95, -2.0), (-2.35, -2.35), (-1.6, -2.05), (-0.9, -2.45), (-0.15, -2.2), (0.55, -2.55), (1.2, -2.3), (1.85, -2.45), (2.45, -2.2), (2.95, -2.35)]


def logs(m, a, b, y0, y1, r=0.3, step=0.52, colour="#b97743"):
    """A wall of round logs from the foot a to the foot b."""
    k = Kit(m)
    y, i = y0 + step / 2, 0
    while y < y1 + 0.05:
        k.rod(V(a[0], y, a[1]), V(b[0], y, b[1]), r, shade(colour, (0.05, -0.05, 0.0)[i % 3]), n=13)
        y, i = y + step, i + 1


def flower(k, x, y, z, s=1.0, petal="#c8372c", heart="#eab02e", yaw=0.0):
    for i in range(6):
        a = i * pi / 3
        k.ball(x + 0.13 * s * cos(a), y + 0.13 * s * sin(a), z, (0.085 * s, 0.085 * s, 0.018), petal, n=10, rows=7)
    k.ball(x, y, z + 0.01, (0.07 * s, 0.07 * s, 0.025), heart, n=10, rows=7)


def spray(k, x, y, z, s=1.0, petal="#c8372c", flip=1):
    """A painted flower with leaves, the way stoves are painted in the villages."""
    flower(k, x, y, z, s, petal)
    for i in range(4):
        a = 0.5 + 0.75 * i
        p = (x + flip * 0.42 * s * cos(a) * 0.8, y - 0.36 * s * sin(a) - 0.05)
        k.ball(p[0], p[1], z, (0.13 * s, 0.05 * s, 0.014), "#2f8a56", R=roll(flip * (0.7 - a * 0.8)), n=10, rows=7)
    k.ball(x + flip * 0.34 * s, y + 0.18 * s, z, (0.05 * s, 0.05 * s, 0.016), "#2f62c4", n=8, rows=6)
    k.ball(x + flip * 0.44 * s, y + 0.05 * s, z, (0.04 * s, 0.04 * s, 0.016), "#2f62c4", n=8, rows=6)


def makitra(m):
    """The big clay bowl with kutia and a hole that nobody made."""
    k = Kit(m, POT)
    k.turn(0, 0, 0, [0.001, 0.34, 0.52, 0.66, 0.72, 0.74, 0.7, 0.64, 0.6], [0, 0, 0.2, 0.46, 0.66, 0.74, 0.77, 0.72, 0.5], "#b8623a", SHINY, n=45)
    k.turn(0, 0.5, 0, [0.675, 0.70, 0.705], [0, 0.03, 0.07], "#fff3d6", n=45)
    for i in range(16):
        a = i * pi / 8
        k.ball(0.60 * cos(a), 0.36, 0.60 * sin(a), 0.045, ("#fff3d6", "#f2c14a")[i % 2], n=9, rows=7)
    a, r = np.meshgrid(np.linspace(0, 2 * pi, 57), np.linspace(0.001, 0.64, 26))
    x, z = r * np.sin(a), r * np.cos(a)
    d = np.hypot(x - 0.06, z - 0.05) + 0.03 * np.sin(5 * np.arctan2(z, x))
    dip = np.clip((0.36 - d) / 0.13, 0, 1)
    dip = dip * dip * (3 - 2 * dip)
    y = 0.60 + 0.03 * np.sin(17 * x) * np.cos(15 * z) + 0.05 * np.exp(-((d - 0.4) / 0.05) ** 2) - 0.42 * dip
    q = np.stack((x, y, z), 2) + POT
    m.add(q, MATTE, ink("#e6c78e"), n=-normals(q, False), uv=q, closed=False)
    g = np.random.default_rng(4)
    for i in range(230):
        a, r = g.uniform(0, 2 * pi), 0.6 * g.uniform(0.02, 1) ** 0.5
        x, z = r * sin(a), r * cos(a)
        d = np.hypot(x - 0.06, z - 0.05)
        inn = d < 0.3
        y = (0.62 if not inn else 0.22 + 0.36 * max(0, (d - 0.22) / 0.08) ** 2 * 0.6)
        if inn and i % 3:
            continue
        if i % 9 == 0:
            k.ball(x, y + 0.03, z, (0.055, 0.04, 0.045), "#5a2f3a", SHINY, R=rot(a), n=9, rows=7)       # raisins
        elif i % 13 == 0:
            k.ball(x, y + 0.03, z, (0.075, 0.05, 0.055), "#b07a42", R=rot(2 * a), n=9, rows=7)          # walnuts
        elif i % 2:
            k.ball(x, y + 0.015, z, (0.035, 0.022, 0.025), ("#f3dcae", "#d9b06d")[i % 4 == 1], R=rot(3 * a), n=7, rows=5)
        else:
            k.ball(x, y + 0.02, z, 0.0135, "#241a22", n=6, rows=5)                                      # poppy
    k.turn(0.06, 0.19, 0.05, [0.001, 0.16, 0.2], [0, 0.0, 0.02], HONEY, SHINY, n=21)                     # honey at the bottom of the hole


def stove(m):
    """The painted clay stove with a warm ledge for the cat."""
    k = Kit(m, V(-4.45, 0, -3.72))
    w = "#f7f0e2"
    k.soft(0, 1.0, 0, 3.55, 2.0, 2.45, w, e=0.12, n=41, rows=17)
    k.soft(0, 0.1, 0.03, 3.65, 0.3, 2.55, "#2f62c4", e=0.12)
    k.soft(-0.85, 2.6, -0.1, 1.85, 1.6, 2.1, w, e=0.14, n=33, rows=15)
    k.soft(-0.85, 3.42, -0.1, 2.05, 0.16, 2.3, "#c8372c", e=0.2)
    k.soft(-0.95, 4.9, -0.45, 1.1, 3.0, 1.1, w, e=0.12, n=33, rows=15)
    k.soft(0.95, 1.99, 0.1, 1.55, 0.1, 2.1, "#2f8f8a", CLOTH, e=0.3)
    for i in range(5):
        k.soft(0.38 + 0.29 * i, 2.0, 0.1, 0.09, 0.105, 2.12, ("#eab02e", "#c8372c")[i % 2], CLOTH, e=0.3)
    # mouth
    a = np.linspace(0, pi, 15)
    arch = [(-0.85 + 0.52 * cos(v), 0.98 + 0.52 * sin(v), 1.235) for v in a]
    k.box(-0.85, 0.82, 1.2, 1.04, 0.34, 0.1, "#2a1714")
    k.turn(-0.85, 0.98, 1.2, [0.001, 0.52, 0.52], [0, 0, 0.05], "#2a1714", R=tilt(pi / 2), n=33)
    k.path([(-0.33, 0.62, 1.25)] + arch + [(-1.37, 0.62, 1.25)], 0.075, "#c8372c", n=9)
    k.box(-0.85, 0.6, 1.33, 1.35, 0.1, 0.4, "#b8623a")
    for i, c in enumerate(("#ff8a2a", "#ffb23a", "#ff6a1f")):
        k.ball(-1.1 + 0.25 * i, 0.82 + 0.06 * (i == 1), 1.24, (0.15, 0.19 + 0.07 * (i == 1), 0.03), c, GLOW)
    for x in (-1.08, -0.62):
        k.rod((x - 0.18, 0.68, 1.3), (x + 0.2, 0.72, 1.3), 0.055, "#6b4229", n=9)
    # painting
    spray(k, 0.5, 1.3, 1.235, 1.15, "#c8372c", 1)
    spray(k, 1.25, 0.95, 1.235, 0.95, "#e0713a", -1)
    spray(k, -0.35, 2.75, 0.96, 1.1, "#c8372c", 1)
    spray(k, -1.35, 2.75, 0.96, 1.1, "#2f62c4", -1)
    spray(k, -0.95, 4.35, 0.11, 0.9, "#c8372c", 1)
    P.pot(m, k.at(-1.55, 3.5, 0.45), s=0.75, colour="#b8623a")
    k.solid(0, 0, 3.5, 2.4, 2.0, name="stove")


def world(m):
    k = Kit(m)
    # floor, walls of logs, ceiling with beams
    x, z = np.meshgrid(np.linspace(-WX, WX, 15), np.linspace(WZ, 11, 17))
    q = np.stack((x, 0 * x, z), 2)
    m.add(q, 84, 6, n=np.broadcast_to(up, q.shape), closed=False)
    lo, hi, wx = WIN[1] - 1.12, WIN[1] + 1.12, 1.3
    row = 0.52
    a0, a1 = round(lo / row) * row, round(hi / row) * row
    logs(m, (-WX, WZ), (WX, WZ), 0, a0 - 0.1)
    logs(m, (-WX, WZ), (-wx, WZ), a0, a1 - 0.1)
    logs(m, (wx, WZ), (WX, WZ), a0, a1 - 0.1)
    logs(m, (-WX, WZ), (WX, WZ), a1, WH)
    for s in (-1, 1):
        logs(m, (s * WX, WZ), (s * WX, 10), 0, WH, colour="#b07040")
    k.box(0, WH + 0.1, 2.5, 2 * WX + 0.6, 0.2, 15.6, "#a86c3c", CEILING)
    for zz in (-3.4, -0.6, 2.2, 5.0, 7.8):
        k.box(0, WH - 0.18, zz, 2 * WX, 0.42, 0.42, "#8a5530")
    # window frame, sill, embroidered towel
    for y, h in ((a0 - 0.02, 0.2), (a1 + 0.02, 0.2)):
        k.box(0, y, WZ + 0.15, 2 * wx + 0.5, h, 0.62, "#2f7fa3")
    for xx in (-wx, wx):
        k.box(xx, (a0 + a1) / 2, WZ + 0.15, 0.2, a1 - a0, 0.6, "#2f7fa3")
    k.box(0, (a0 + a1) / 2, WZ, 0.09, a1 - a0, 0.1, "#f8efdf")
    k.box(0, (a0 + a1) / 2 + 0.25, WZ, 2 * wx, 0.09, 0.1, "#f8efdf")
    u = np.linspace(-1, 1, 25)
    for s in (-1, 1):                    # rushnyk over the window
        x0 = s * (wx + 0.18)
        rows = [np.stack((np.full(9, x0) + np.linspace(-0.24, 0.24, 9), np.full(9, y), WZ + 0.5 + 0.03 * np.sin(np.linspace(0, 9, 9) + y * 3)), 1) for y in np.linspace(a0 + 0.15, a1 + 0.35, 7)]
        k.sheet(rows, "#fdf9f0")
        for y, c in ((a0 + 0.25, "#c8372c"), (a0 + 0.42, "#211712"), (a0 + 0.56, "#c8372c"), (a0 + 0.95, "#c8372c")):
            k.box(x0, y, WZ + 0.545, 0.48, 0.055, 0.02, c)
        flower(k, x0, a0 + 0.76, WZ + 0.55, 0.75)
    top = [np.stack((u * (wx + 0.42), a1 + 0.36 - 0.32 * (1 - u**2) + dy, np.full(25, WZ + 0.52)), 1) for dy in (0, -0.36)]
    k.sheet(top[::-1], "#fdf9f0")
    for dy, c in ((-0.33, "#c8372c"), (-0.26, "#211712")):
        k.path([(v * (wx + 0.42), a1 + 0.36 - 0.32 * (1 - v**2) + dy, WZ + 0.54) for v in u], 0.022, c, n=5)
    # under the window: a painted chest with presents
    c = k.sub(0.0, 0, WZ + 0.95)
    c.soft(0, 0.62, 0, 2.5, 1.0, 1.05, "#2f7a55", e=0.1, n=33)
    c.soft(0, 1.2, 0, 2.6, 0.24, 1.15, "#3a9168", e=0.16, n=33)
    for xx in (-1.0, 1.0):
        c.box(xx, 0.62, 0.53, 0.1, 1.0, 0.03, X.GOLD, SHINY)
        c.ball(xx, 0.08, 0.3, 0.12, X.DARK)
    spray(c, -0.35, 0.72, 0.54, 1.0, "#c8372c", -1)
    spray(c, 0.35, 0.72, 0.54, 1.0, "#eab02e", 1)
    c.solid(0, 0, 2.5, 1.05, 1.3, name="chest")
    P.gift(m, c.at(-0.55, 1.32, 0.0), 0.2, colour="#c8372c", ribbon="#fff3d6", s2=0.62)
    P.gift(m, c.at(0.5, 1.32, 0.05), -0.3, colour="#2f62c4", ribbon="#eab02e", s2=0.7)
    stove(m)
    # left: a bench, a woven carpet on the wall
    b = k.sub(-5.35, 0, 0.75, yaw=pi / 2)
    b.box(0, 0.88, 0, 4.2, 0.14, 0.95, "#8a5530", PLANKS)
    b.box(0, 0.97, 0, 3.9, 0.05, 0.85, "#c8372c", CLOTH)
    for i in range(7):
        b.box(-1.65 + 0.55 * i, 0.985, 0, 0.16, 0.05, 0.86, ("#eab02e", "#2f62c4", "#fff3d6")[i % 3], CLOTH)
    for xx in (-1.8, 1.8):
        b.box(xx, 0.42, 0, 0.16, 0.84, 0.8, "#6b4229")
    b.solid(0, 0, 4.2, 0.9, 0.9, name="bench")
    r = k.sub(-WX + 0.34, 3.35, 0.6, yaw=pi / 2)
    r.box(0, 0, 0, 3.9, 2.4, 0.05, "#8f2f3a", CLOTH)
    r.box(0, 0, 0.02, 3.5, 2.0, 0.05, "#f0d9a4", CLOTH)
    r.box(0, 0, 0.04, 3.2, 1.7, 0.05, "#2f5f7f", CLOTH)
    for i in range(3):
        for j, (s, col) in enumerate(((0.62, "#eab02e"), (0.44, "#c8372c"), (0.24, "#fff3d6"))):
            r.box(-1.05 + 1.05 * i, 0, 0.055 + 0.012 * j, s, s, 0.03, col, CLOTH, R=roll(pi / 4))
    for i in range(16):
        r.rod((-1.88 + 0.25 * i, -1.2, 0), (-1.88 + 0.25 * i, -1.42, 0), 0.03, "#f0d9a4", CLOTH, n=6)
    X.didukh(m, V(-5.35, 0, -1.75), 1.25)
    # right: door, coats, a sledge, firewood
    P.door(m, V(WX - 0.3, 0, 1.4), -pi / 2, colour="#2f7fa3")
    h = k.sub(WX - 0.36, 2.9, -1.35, yaw=-pi / 2)
    h.box(0, 0, 0, 2.2, 0.2, 0.1, "#6b4229")
    for i, col in enumerate(("#c8372c", "#eab02e", "#3a7a9a")):
        xx = -0.7 + 0.7 * i
        h.rod((xx, 0, 0), (xx, 0.02, 0.2), 0.04, X.GOLD, SHINY)
        h.soft(xx, -0.75, 0.2, 0.56, 1.4, 0.3, col, CLOTH, e=0.5)
        h.ball(xx, 0.06, 0.24, (0.24, 0.12, 0.16), shade(col, 0.4), CLOTH)
    for i in range(9):
        a = V(WX - 0.75, 0.2 + 0.34 * (i // 4), -3.35 + 0.36 * (i % 4) + 0.18 * (i // 4))
        k.rod(a - V(0.42, 0, 0), a + V(0.42, 0, 0), 0.17, "#8a5530", n=11)
        k.turn(a[0] - 0.42, a[1], a[2], [0.001, 0.15, 0.15], [-0.02, -0.01, 0.01], "#e8c48e", R=roll(pi / 2), n=11)
    # back right: the plate cupboard
    c = k.sub(4.35, 0, WZ + 0.85)
    P.cupboard(m, c.at(0, 0, 0), 0, colour="#2f7fa3", w=2.5, h=1.7, top="#8a5530", d=0.95)
    c.box(0, 3.0, -0.35, 2.5, 2.5, 0.1, "#8a5530", PLANKS)
    for xx in (-1.22, 1.22):
        c.box(xx, 3.0, -0.15, 0.1, 2.5, 0.5, "#6b4229")
    for j in range(3):
        c.box(0, 2.35 + 0.75 * j, -0.12, 2.5, 0.08, 0.5, "#6b4229")
        for i in range(4):
            if j < 2 or i % 2:
                k2 = c.sub(-0.88 + 0.58 * i, 2.66 + 0.75 * j - 0.75 * (j == 2) * 0, -0.16, R=tilt(pi / 2 - 0.16))
                k2.turn(0, 0, 0, [0.001, 0.17, 0.25, 0.26, 0.001], [0, 0, 0.05, 0.06, 0.03], "#f7f1e4", SHINY, n=23)
                k2.turn(0, 0.045, 0, [0.2, 0.235, 0.2], [0, 0.018, 0.02], ("#c8372c", "#2f62c4", "#2f8a56")[(i + j) % 3], n=23)
    P.jar(m, c.at(-0.75, 1.7, 0.05), s=1.15, colour=HONEY)
    X.bowl(m, c.at(0.65, 1.7, 0.1), 0.3, colour="#2f7a55")
    # the slate
    s = Kit(m, SLATE)
    s.box(0, 0, 0, 1.62, 1.5, 0.08, "#a9713f")
    s.box(0, 0, 0.02, 1.42, 1.3, 0.08, "#25302f")
    s.label(0, 0.42, 0.07, 1.3, 0.3, "КУШТУВАЛА", "#25302f")
    s.rod((-0.3, 0.98, 0), (0, 1.16, -0.05), 0.015, "#6b4229", n=5)
    s.rod((0.3, 0.98, 0), (0, 1.16, -0.05), 0.015, "#6b4229", n=5)
    s.rod((-0.3, 0.74, 0), (-0.3, 0.98, 0), 0.015, "#6b4229", n=5)
    s.rod((0.3, 0.74, 0), (0.3, 0.98, 0), 0.015, "#6b4229", n=5)
    # the table
    t = k.sub(*TABLE)
    t.box(0, 1.5, 0, 3.5, 0.14, 1.75, "#a9713f")
    for xx in (-1.5, 1.5):
        for zz in (-0.65, 0.65):
            t.box(xx, 0.74, zz, 0.2, 1.48, 0.2, "#8a5530")
    cl = lambda x0, z0, x1, z1: [[(x0, 1.585, z0), (x1, 1.585, z1)]]
    t.box(0, 1.58, 0, 3.56, 0.03, 1.8, "#fdf9f0", CLOTH)
    a = np.linspace(-1.78, 1.78, 61)
    for zz in (0.9, -0.9):
        t.sheet([np.stack((a, np.full(61, y), zz + np.sign(zz) * w * 0.05 * np.sin(8 * a)), 1) for y, w in ((0.98, 1), (1.3, 0.6), (1.595, 0))], "#fdf9f0")
    b = np.linspace(-0.9, 0.9, 31)
    for xx in (1.78, -1.78):
        t.sheet([np.stack((xx + np.sign(xx) * w * 0.05 * np.sin(8 * b), np.full(31, y), b), 1) for y, w in ((0.98, 1), (1.3, 0.6), (1.595, 0))], "#fdf9f0")
    for y, c_ in ((1.03, "#c8372c"), (1.12, "#211712"), (1.36, "#211712"), (1.44, "#c8372c")):
        t.sheet([np.stack((a, np.full(61, y + d), 0.912 + 0.05 * np.sin(8 * a) * np.interp(y, (0.98, 1.3, 1.595), (1, 0.6, 0))), 1) for d in (0, 0.045)], c_)
    for i in range(12):
        xx = -1.6 + 0.29 * i
        t.box(xx, 1.24, 0.955 + 0.05 * sin(8 * xx) * 0.72, 0.13, 0.13, 0.02, "#c8372c", CLOTH, R=roll(pi / 4))
    t.solid(0, 0, 3.4, 1.7, 1.5, name="table")
    makitra(m)
    X.bowl(m, t.at(-1.25, TOP, -0.35), 0.3, colour="#2f7fa3", fill="#9c2b46")
    X.varenyky(m, t.at(-1.2, TOP, 0.42), 0.8)
    X.fishplate(m, t.at(1.2, TOP, 0.45), 0.25, 0.8)
    X.kolach(m, t.at(1.22, TOP, -0.32), 0.72)
    P.rug(m, V(0.3, 0.02, 0.9), w=7.4, d=4.6, colours=("#8f2f3a", "#f0d9a4", "#2f5f7f"))
    # honey on the floor
    for i, (xx, zz) in enumerate(DROPS):
        r = 0.13 + 0.05 * sin(5.1 * i)
        k.turn(xx, 0.012, zz, [0.001, r, r * 0.92, r * 0.5, 0.001], [0, 0, 0.03, 0.05, 0.055], "#ffb52a", GLOW, n=19, depth=0.8)
        k.ball(xx + 1.5 * r * cos(2 * i), 0.02, zz + 1.4 * r * sin(2 * i), (0.05, 0.03, 0.045), "#ffb52a", GLOW, n=9, rows=6)
        k.ball(xx - 0.3 * r, 0.062, zz + 0.25 * r, (0.025, 0.012, 0.018), "#ffffff", GLOW, n=8, rows=6)
    # outside: snowy mountains, firs and one far house
    x, z = np.meshgrid(np.linspace(-90, 90, 61), np.linspace(-150, -7, 49))
    far = np.clip((-z - 25) / 90, 0, 1)
    y = -0.5 + 1.2 * np.sin(0.2 * x + 1) * np.cos(0.17 * z) + far * (2.5 + 7.5 * np.abs(np.sin(0.052 * x + 0.9)) ** 1.5 + 2.8 * np.abs(np.sin(0.13 * x + 0.05 * z))) + 0.02 * np.maximum(0, -z - 10)
    q = np.stack((x, y, z), 2)
    m.add(q, 20, n=-normals(q, False), closed=False)
    g = np.random.default_rng(12)
    for i in range(26):
        zz = g.uniform(-42, -13)
        xx = g.uniform(-1, 1) * (3 + 0.45 * -zz)
        if abs(xx) < 1.5:
            continue
        yy = float(-0.5 + 1.2 * sin(0.2 * xx + 1) * cos(0.17 * zz) + 0.02 * max(0, -zz - 10))
        P.fir(m, V(xx, yy - 0.2, zz), g.uniform(0, 6), h=g.uniform(4.5, 7.5), colour="#2a5f63")


# ---------- small moving things ----------
def lens(m, p, look, s=1.0, eye=0.0, t=0.0):
    """The detective's glass: p is the hand, look the direction through the glass, eye a huge eye behind it."""
    R = np.column_stack((unit(np.cross(up, look)), up, unit(look)))
    R[:, 1] = np.cross(R[:, 2], R[:, 0])
    k = Kit(m, p, s=s, R=R)
    k.rod((0, -0.14, 0), (0, 0.26, 0), 0.045, "#6b4229")
    k.rod((0, 0.24, 0), (0, 0.32, 0), 0.055, X.GOLD, SHINY)
    c = 0.32 + 0.33
    k.path([(0.33 * cos(a), c + 0.33 * sin(a), 0) for a in np.linspace(0, 2 * pi, 33)], 0.045, X.GOLD, SHINY, n=9)
    if eye > 0.02:
        e = 0.3 * eye
        gx, gy = 0.07 * sin(2.1 * t), 0.03 * sin(3.3 * t)
        k.ball(0, c, 0, (e, e, 0.05), "#fffdf6", n=25, rows=13)
        k.ball(gx, c + gy, 0.035, (0.17 * eye, 0.2 * eye, 0.03), "#3f8f4a", SHINY, n=21, rows=11)
        k.ball(gx, c + gy, 0.05, (0.1 * eye, 0.13 * eye, 0.03), X.INK, SHINY, n=17, rows=9)
        k.ball(gx + 0.05, c + gy + 0.07, 0.07, (0.04 * eye, 0.045 * eye, 0.02), "#ffffff", GLOW, n=9, rows=7)
    else:
        k.path([(0.21 * cos(a), c + 0.21 * sin(a), 0.01) for a in np.linspace(2.0, 2.9, 7)], 0.02, "#dff4ff", GLOW, n=6)
    return k.at(0, c, 0)


def head_point(spec, head, H, q):
    return np.asarray(q) @ H.T * measure(spec).skull + head


def crumbs(m, spec, head, H, moustache=False, amount=1.0):
    """Poppy seeds that give everybody away."""
    z = _skin_point(spec, unit(V(0, -0.3, 1)))[2]
    sc = measure(spec).skull
    g = np.random.default_rng(3)
    if moustache:
        for i in range(18):
            s = 1 if i % 2 else -1
            u = (i // 2 + 0.7) / 9.6
            r = np.interp(u, (0, 0.55, 1), (0.012, 0.023, 0.006))
            c = 0.9 * (1 if (i // 2) % 2 else -1) * g.uniform(0.3, 0.8)
            y = np.interp(u, (0, 0.55, 1), (-0.05, -0.047, -0.092))
            p = V(s * 0.09 * u, y + r * sin(c), z - 0.022 * u * u + r * cos(c) * 0.98)
            m.ball(head_point(spec, head, H, p), 0.0052 * sc, MATTE, ink("#17101a"), np.eye(3), 8, 6)
    else:
        for i in range(int(7 * amount)):
            a = g.uniform(0, 2 * pi)
            d = unit(V(0.42 * cos(a), -0.52 + 0.14 * sin(a), 1))
            m.ball(head_point(spec, head, H, _skin_point(spec, d) * 1.01), 0.0052 * sc, MATTE, ink("#17101a"), np.eye(3), 7, 5)


def honey_nose(m, head, H, t):
    sc = measure(solomiyka).skull
    z = _skin_point(solomiyka, unit(V(0, -0.08, 1)))
    show = ease(28.9, 29.9, t) * (t < T_CUT)
    r = 0.0125 + 0.0155 * show
    m.ball(head_point(solomiyka, head, H, z + V(0, 0, 0.004)), V(r, r * 1.05, r * 0.85) * sc, GLOW, ink("#ffb52a"), H, 15, 11)
    drip = 0.012 + 0.03 * ease(29.9, 31.8, t) * (t < T_CUT)
    m.ball(head_point(solomiyka, head, H, z + V(0.003, -r - drip * 0.6, 0.008)), V(r * 0.45, drip, r * 0.45) * sc, GLOW, ink("#ff9d1c"), H, 11, 9)
    m.ball(head_point(solomiyka, head, H, z + V(-r * 0.4, r * 0.45, r * 0.85)), V(1, 1, 0.5) * 0.0055 * sc, GLOW, ink("#ffffff"), H, 9, 7)
    if show > 0.5:
        for i in range(4):
            a = 0.8 + 1.4 * i
            m.ball(head_point(solomiyka, head, H, z + V(r * 0.75 * cos(a), r * 0.75 * sin(a), r * 0.62)), 0.0042 * sc, MATTE, ink("#17101a"), np.eye(3), 7, 5)


def tom(m, o, yaw, t, eye=0.0, s=1.0):
    """The ginger cat, asleep like a loaf. It looks to +Z; eye 0..1 opens one eye."""
    k = Kit(m, o, yaw, s)
    br = 1 + 0.03 * sin(2.6 * t)
    k.ball(0, 0.36, -0.15, (0.58, 0.40 * br, 0.72), GINGER, n=29, rows=17)
    for i in range(4):
        z = -0.55 + 0.27 * i
        q = [(0.59 * (1 - ((z + 0.15) / 0.74) ** 2) ** 0.5 * sin(a), 0.36 + 0.41 * br * (1 - ((z + 0.15) / 0.74) ** 2) ** 0.5 * cos(a), z) for a in np.linspace(-0.95, 0.95, 9)]
        k.path(q, 0.03, STRIPE, n=6, bend=True)
    k.path([(0.5, 0.12, -0.5), (0.74, 0.1, 0.0), (0.62, 0.11, 0.5), (0.3 + 0.03 * sin(1.5 * t), 0.12, 0.74)], [0.12, 0.12, 0.11, 0.08], GINGER, bend=True, n=11)
    k.ball(0.27, 0.125, 0.76, 0.09, "#fff3d6", n=11, rows=9)
    for x in (-0.2, 0.08):
        k.ball(x, 0.08, 0.6, (0.12, 0.08, 0.14), "#fff3d6", n=13, rows=9)
    h = k.sub(-0.06, 0.52 + 0.015 * sin(2.6 * t), 0.5, R=rot(-0.06) @ roll(0.05) @ tilt(0.08))
    h.ball(0, 0, 0, (0.41, 0.34, 0.33), GINGER, n=27, rows=17)
    for x in (-1, 1):
        h.turn(0.25 * x, 0.2, -0.02, [0.13, 0.075, 0.001], [0, 0.14, 0.27], GINGER, R=roll(-0.28 * x), n=13, depth=0.55)
        h.turn(0.25 * x, 0.21, 0.035, [0.08, 0.045, 0.001], [0, 0.11, 0.2], "#f3a6a0", R=roll(-0.28 * x), n=11, depth=0.4)
        h.ball(0.095 * x, -0.13, 0.27, (0.125, 0.1, 0.1), "#fff3d6", n=15, rows=11)
        for d in (-1, 0, 1):
            h.rod((0.15 * x, -0.11, 0.33), (0.56 * x, -0.1 + 0.08 * d, 0.3), 0.007, "#fff8e8", n=5)
        o_ = eye if x > 0 else 0.0
        if o_ < 0.1:
            h.path([(0.165 * x + 0.085 * cos(a), 0.035 - 0.05 * sin(a), 0.315 - 0.03 * abs(cos(a))) for a in np.linspace(0, pi, 9)], 0.016, X.INK, n=6)
        else:
            h.ball(0.165, 0.045, 0.265, (0.095, 0.105 * o_, 0.075), "#d9e85a", SHINY, n=17, rows=11)
            h.ball(0.165 - 0.02, 0.045, 0.325, (0.035, 0.085 * o_, 0.03), X.INK, SHINY, n=11, rows=9)
            h.ball(0.185, 0.085, 0.35, 0.016, "#ffffff", GLOW, n=7, rows=5)
    for i in range(3):
        h.path([(0.09 * (i - 1), 0.31 - 0.015 * abs(i - 1), 0.12), (0.075 * (i - 1), 0.2, 0.275)], 0.022, STRIPE, n=6)
    h.ball(0, -0.06, 0.365, (0.045, 0.032, 0.03), "#e07a7a", SHINY, n=11, rows=9)
    g = np.random.default_rng(8)
    for i in range(13):                  # the evidence
        a = g.uniform(0, 2 * pi)
        h.ball(0.17 * cos(a), -0.14 + 0.065 * sin(a), 0.345 + 0.02 * (1 - abs(cos(a))), 0.011, "#17101a", n=6, rows=5)
    h.ball(-0.13, -0.18, 0.345, (0.055, 0.04, 0.03), HONEY, SHINY, n=11, rows=8)


def pavuk(m, o, t):
    """A straw «spider» that hangs in the houses at Christmas."""
    k = Kit(m, o, 0.35 * sin(0.5 * t) + 0.4)
    k.rod((0, 0.55, 0), (0, 1.6, 0), 0.01, X.INK, n=5)

    def star(x, y, z, r):
        p = [(x + r * cos(a), y, z + r * sin(a)) for a in np.linspace(0, 2 * pi, 5)[:4]]
        for i in range(4):
            for q in (p[(i + 1) % 4], (x, y + 1.3 * r, z), (x, y - 1.3 * r, z)):
                k.rod(p[i], q, 0.014, "#f0cf72", n=5)

    star(0, 0, 0, 0.42)
    for i in range(4):
        a = i * pi / 2
        star(0.42 * cos(a), -0.42, 0.42 * sin(a), 0.17)
    star(0, -0.85, 0, 0.2)


# ---------- the suspects ----------
def grandpa(m, t):
    if t < T_CUT:
        yaw = 0.92
        A = rot(yaw)
        o = V(-4.72, 0.99, 0.62)
        look = lerp(0.1, -0.22, ease(8.6, 9.0, t))
        rest = [o + A @ V(-0.42, 0.42, 0.62), o + A @ V(0.42, 0.42, 0.62)]
        g = ease(10.3, 10.65, t) * ease(12.6, 12.2, t)
        twirl = o + A @ V(0.36 + 0.03 * sin(9 * t), 1.38 + 0.03 * cos(9 * t), 0.72)
        shrug = o + A @ V(-0.82, 1.02, 0.55)
        hands = [lerp(rest[0], shrug, g), lerp(rest[1], twirl, g)]
        head, H = sit(m, t, panas, o, yaw, turn=look, nod=-0.03, hands=hands,
                      expression=mood(t, [(0, "smile"), (8.6, "surprised"), (9.35, "scared"), (10.35, "smug"), (11.5, "smile")], blinks=(8.4, 9.75, 10.1, 11.9)))
        crumbs(m, panas, head, H, moustache=True)
        return
    family(m, t, panas, V(-1.6, 0, -0.72), 0)


def father(m, t):
    if t < T_CUT:
        o = V(4.25, 0, -0.45)
        spin = ease(13.05, 13.75, t)
        yaw = lerp(-0.55, -2.55, spin)
        A = rot(yaw)
        scratch = ease(14.55, 14.8, t)
        w = sin(19 * t) * scratch
        back = o + A @ V(0.16, 1.5 + 0.17 * w, -0.52)
        other = lerp(o + A @ V(-0.18, 1.42, -0.52), o + A @ V(-0.62, 1.3, 0.2), scratch)
        head, H = pose(m, t, bohdan, o, yaw, turn=lerp(lerp(0.12, -0.25, ease(12.8, 13.1, t)), 1.18, ease(14.4, 14.75, t)), nod=0.02, bob=0.03 * abs(w),
                       feet=[(o + A @ V(0.194 * d, 0.05 * sin(pi * spin) ** 2 * (1 + d), 0.056 * d), None if 0 < spin < 1 else int(spin > 0.5)) for d in (-1, 1)], hands=[other, back],
                       expression=mood(t, [(0, "smile"), (12.7, "neutral"), (13.2, "scared"), (14.5, "happy"), (15.2, "joy"), (16.2, "smug")], blinks=(12.5, 13.6, 15.6)))
        tip = back + A @ V(0.05, 0.86, -0.1 + 0.03 * w)
        X.spoon(m, back - A @ V(0.02, 0.2, 0), tip, "#c98a4a", 1.35)
        m.ball(tip - A @ V(0, 0, 0.05), V(0.09, 0.11, 0.05), MATTE, ink("#e6c78e"), A, 11, 8)
        g = np.random.default_rng(2)
        for i in range(7):
            q = g.uniform(-1, 1, 2)
            m.ball(tip + A @ V(0.06 * q[0], 0.08 * q[1], -0.1), 0.013, MATTE, ink("#17101a"), np.eye(3), 6, 5)
        crumbs(m, bohdan, head, H, amount=0.7)
        return
    family(m, t, bohdan, V(0.55, 0, -1.45), 1)


def granny(m, t):
    if t < T_CUT:
        o = V(3.45, 0, -2.95)
        yaw = lerp(-0.12, -0.35, ease(27.9, 28.4, t))
        A = rot(yaw)
        caught = ease(22.6, 22.85, t)
        eat = 0.05 * sin(11 * t) * (1 - caught)
        mouth = o + A @ V(0.3, 1.78 + eat, 0.62)
        away = ease(23.75, 24.15, t)
        low = o + A @ V(0.66, 1.62 + 0.05 * sin(6 * t), 0.55)
        hide = ease(27.0, 27.4, t)
        right = lerp(lerp(mouth, low, away), o + A @ V(0.5, 1.1, 0.35), hide)
        left = o + A @ V(-0.34, 1.28, 0.5)
        head, H = pose(m, t, orysia, o, yaw, turn=-0.12 * caught, nod=0.05 * (1 - away) + 0.06 * sin(5 * t) * ease(25.4, 25.7, t) * ease(26.4, 26.1, t), hands=[left, right],
                       expression=mood(t, [(0, "happy"), (22.65, "shock"), (23.65, "surprised"), (24.2, "smile"), (25.4, "happy"), (26.9, "smug"), (28.3, "surprised")], blinks=(23.15, 24.9, 26.6, 27.6)))
        X.bowl(m, left + A @ V(0.02, -0.12, 0.12), 0.27, colour="#2f7a55", fill="#e6c78e")
        d = lerp(unit(head_point(orysia, head, H, V(0.02, -0.07, 0.24)) - right), A @ unit(V(0.15, 1, 0.25)), away)
        X.spoon(m, right - d * 0.12, right + d * 0.42, "#c98a4a", 0.95)
        full = ease(24.0, 23.5, t)       # full cheeks until she swallows
        if full > 0.02:
            sc = measure(orysia).skull
            chew = 0.004 * sin(16 * t) * (1 - caught)
            for s in (-1, 1):
                q = _skin_point(orysia, unit(V(0.62 * s, -0.42, 1)))
                m.ball(head_point(orysia, head, H, q * 0.93 + V(0, s * chew, 0)), V(0.052, 0.05, 0.05) * full * sc, SOLID, ink("#f1bfa0"), H, 17, 13)
        crumbs(m, orysia, head, H)
        return
    family(m, t, orysia, V(1.62, 0, -0.72), 2)


def detective(m, t):
    face = mood(t, [(0, "shock"), (2.7, "scared"), (4.75, "sad"), (5.55, "determined"), (8.0, "determined"), (9.9, "squint"), (11.4, "surprised"), (12.2, "determined"), (14.2, "shock"), (15.3, "squint"),
                    (16.6, "squint"), (18.3, "surprised"), (19.0, "squint"), (20.2, "determined"), (26.5, "shock"), (27.5, "squint"), (28.15, "surprised"), (29.0, "neutral"), (29.95, "shock"), (30.9, "scared")],
                blinks=(1.7, 3.3, 5.3, 10.2, 13.6, 15.9, 24.6, 28.9, 30.75))
    if t < 7.75:                         # at the scene of the crime
        o = V(0, 0.95, -0.72)
        P.stool(m, V(0, 0, -0.72), colour="#c8372c")
        up_ = ease(5.5, 6.0, t)
        gasp = ease(0.0, 0.25, t) * ease(0.9, 0.5, t)
        rim = [o + V(0.5 * d, 1.44, 0.76) for d in (-1, 1)]
        cheeks = [o + V(0.36 * d, 1.62, 0.5) for d in (-1, 1)]
        shocked = ease(0.75, 1.1, t) * ease(3.5, 3.1, t)
        L, Rr = [lerp(a, b, shocked) for a, b in zip(rim, cheeks)]
        hold = o + V(0.25, 1.4, 0.66)
        L = lerp(L, o + V(-0.52, 0.95, 0.2), up_)
        Rr = lerp(Rr, hold, up_)
        on = t > 5.62
        L = lerp(L, o + V(-0.2, 2.35, 0.25), ease(5.3, 5.5, t) * ease(5.95, 5.7, t))
        head, H = pose(m, t, solomiyka if on else bare, o, 0, id="Соломійка", turn=0.12 * sin(1.3 * t) * up_, nod=0.34 * (1 - up_) - 0.08 * shocked, lean=0.24 * (1 - up_) * (1 - 0.6 * shocked), bob=0.06 * gasp, hands=[L, Rr], expression=face)
        honey_nose(m, head, H, t)
        if 5.2 < t and not on:
            u = ease(5.2, 5.62, t)
            q = lerp(o + V(-1.1, 1.5, 0.3), head + H @ V(0, 0.3, 0), u) + V(0, 0.75 * sin(pi * u), 0)
            h = Kit(m, q, R=H @ roll(1.2 * (1 - u)))
            h.turn(0, 0, 0, [0.4, 0.92, 0.93, 0.5, 0.46, 0.4, 0.001], [0.05, -0.05, 0.0, 0.1, 0.4, 0.56, 0.5], "#9a6a3c", CLOTH, n=33)
            h.turn(0, 0.1, 0, [0.5, 0.5, 0.47], [0, 0.03, 0.16], "#4b2f22", CLOTH, n=33)
        if t > 5.75:
            c = unit(m.eye - Rr)
            lens(m, Rr, c, 0.95 * ease(5.75, 6.0, t), ease(6.05, 6.4, t), t)
        return
    if t < 12.22:                        # the first suspect
        o = V(-3.12, 0, 1.1)
        yaw = -1.75
        lookat, eye_t = V(-4.28, 2.42, 0.98), 0.0
        pick = ease(8.75, 9.25, t) * ease(12.1, 11.75, t)
        p = lookat + (m.eye - lookat) * 0.16 - V(0, 0.62, 0)
        rest = o + rot(yaw) @ V(0.5, 1.3, 0.4)
        head, H = pose(m, t, solomiyka, o, yaw, turn=0.1, nod=-0.2, bob=0.12 * pick, hands=[o + rot(yaw) @ V(-0.45, 0.95, 0.2), lerp(rest, p, pick)], expression=face)
        honey_nose(m, head, H, t)
        lens(m, lerp(rest, p, pick), unit(m.eye - p), 1.0)
        return
    if t < 16.35:                        # the second
        a, b = V(2.35, 0, 0.35), V(2.75, 0, -2.0)
        t0, t1, n = 12.75, 13.7, 6
        u = np.clip((t - t0) / (t1 - t0), 0, 1)
        way = b - a
        run = float(np.arctan2(way[0], way[2]))
        yaw0, yaw1 = 1.9, 0.72
        yaw = lerp(lerp(yaw0, run, ease(12.6, 12.85, t)), yaw1 - 2 * pi * 0, ease(13.6, 13.95, t))
        o = a + way * u
        ph = u * n
        def at(j, d):
            q = min(1.0, max(0.0, j / n))
            h = yaw0 if j <= 0 else yaw1 if j >= n - 1 else run
            return a + way * (1.0 if j >= n - 1 else q) + rot(h) @ V(0.14 * d, 0, 0.03 * d)
        head_ = lambda j: yaw0 if j <= 0 else yaw1 if j >= n - 1 else run
        A = rot(yaw)
        see = ease(13.8, 14.1, t)
        hand = lerp(o + A @ V(0.42, 1.25, 0.42), o + A @ V(0.3, 1.5, 0.62), see)
        head, H = pose(m, t, solomiyka, o, yaw, turn=0.1, nod=-0.14 * see, lean=0.15 * sin(pi * u), feet=steps(ph, at, head_), bob=0.09 * abs(sin(pi * ph)) * (0 < u < 1), hands=[o + A @ V(-0.45, 1.0, 0.25 * cos(pi * ph)), hand], expression=face)
        honey_nose(m, head, H, t)
        lens(m, hand, unit(V(0.6, 0.1, 1)), 0.95)
        return
    if t < 20.35:                        # the third one is asleep
        o = V(-4.3, 0, -1.72)
        yaw = 2.35
        A = rot(yaw)
        near = ease(17.3, 17.9, t)
        jump = ease(18.3, 18.42, t) * ease(18.75, 18.5, t)
        hand = lerp(o + A @ V(0.4, 1.35, 0.4), V(-3.78, 1.78, -2.02), near)
        head, H = pose(m, t, solomiyka, o - A @ V(0, 0, 0.05), yaw, turn=0.18, nod=-0.12, bob=0.1 * near + 0.06 * jump, hands=[o + A @ V(-0.4, 1.15, 0.42), hand], expression=face)
        honey_nose(m, head, H, t)
        lens(m, hand, unit(V(0.55, 0.12, 1.0)), 0.9)
        return
    if t < T_CUT:                        # the fourth, and then the detective
        o = V(2.05, 0, -3.0)
        back = ease(28.15, 28.6, t)
        yaw = lerp(1.35, 0.05, back)
        A = rot(yaw)
        up_ = ease(26.3, 26.7, t) * (1 - back)
        hand = o + A @ V(0.42, 1.35, 0.5)
        show = ease(28.7, 29.15, t)
        nose = o + V(0.0, 1.78, 0.55)
        front = nose + (m.eye - nose) * 0.3 - V(0, 0.62, 0)
        oops = ease(30.55, 30.9, t)
        head, H = pose(m, t, solomiyka, o, yaw, turn=lerp(0.0, -1.0, up_), nod=lerp(-0.12, 0.0, back) - 0.18 * up_, feet=[(o + A @ V(0.14 * d, 0, 0.03 * d), None) for d in (-1, 1)],
                       hands=[lerp(o + A @ V(-0.42, 1.0, 0.25), o + A @ V(-0.3, 1.42, 0.52), oops), lerp(hand, front, show)], expression=face)
        honey_nose(m, head, H, t)
        lens(m, lerp(hand, front, show), unit(lerp(V(0.2, 0.1, 1), m.eye - front, show)), 0.95)
        return
    family(m, t, solomiyka, V(-0.52, 0.95, -0.72), 3)


def family(m, t, who, o, i):
    """The line-up, the star, and at last supper."""
    small = who is solomiyka
    size = 0.78 if small else 1.0
    if small:
        P.stool(m, V(o[0], 0, o[2]), colour="#c8372c")
    away = ease(34.35 + 0.06 * i, 34.85 + 0.06 * i, t) * ease(37.15, 36.7, t)
    yaw = away * (pi * 0.93) * (1 if o[0] < 0 else -1)
    A = rot(yaw)
    g = ease(32.55 + 0.07 * i, 32.85 + 0.07 * i, t)        # out come the spoons
    star = ease(35.5, 35.9, t) * ease(36.9, 36.6, t)
    dig = ease(37.55, 37.85, t) * ease(38.5, 38.25, t) + ease(39.75, 40.05, t)
    cheer = ease(38.25, 38.5, t) * ease(39.95, 39.65, t)
    hidden = o + A @ V(0.2 * size, 1.25 * size, -0.45)
    shown = o + A @ V(0.52 * size, 1.95 * size + 0.02 * sin(3 * t + i), 0.5)
    high = o + A @ V((0.62 + 0.08 * sin(9 * t + i)) * size, (2.72 if not small else 2.6) * size + 0.1 * abs(sin(6 * t + i)), 0.3)
    s = 0.5 - 0.5 * cos(7.5 * t + 1.7 * i)
    over = POT + V((-0.88, 0.22, 0.88, -0.26)[i], 1.02 - 0.2 * s, (-0.55, -0.75, -0.55, -0.42)[i])
    mouth = o + A @ V(0.24 * size, (2.2 if not small else 1.9) * size, 0.62)
    eat = lerp(over, mouth, ease(0.35, 0.75, 0.5 - 0.5 * cos(3.1 * t + 1.6 * i)))
    if who is bohdan:
        eat = lerp(eat, o + A @ V(0.3, 2.2, 0.75), 0.35)
    right = lerp(lerp(lerp(hidden, shown, g), eat, dig), high, cheer)
    left = lerp(o + A @ V(-0.2 * size, 1.25 * size, -0.45), o + A @ V(-0.55 * size, 1.35 * size, 0.42), g)
    wave = o + A @ V((-0.95 - 0.12 * sin(12 * t + i)) * size, (2.35 if not small else 2.3) * size, 0.3)
    left = lerp(left, wave, cheer * (i != 1))
    track = [(0, "smug" if i else "neutral"), (32.4, ("smile", "scared", "surprised", "scared")[i]), (32.95 + 0.05 * i, ("smug", "happy", "smile", "happy")[i]), (34.4, "surprised"), (37.0, "smile"), (37.65, "joy"), (38.3, ("laugh", "joy", "joy", "laugh")[i])]
    turn = 0.16 * sin(1.8 * t + 2 * i) * (1 - away) * (1 - g)
    side = ease(33.2, 33.45, t) * ease(34.2, 33.95, t)      # they look at each other
    turn = turn + side * (0.55, -0.6, -0.55, 0.5)[i]
    b = measure(who).size
    head, H = pose(m, t, who, o, yaw, turn=turn, nod=-0.22 * away + 0.12 * dig, bob=0.05 * abs(sin(6 * t + i)) * cheer, hands=[left, right],
                   feet=[(o + A @ V(0.194 * d * b, 0, 0.056 * d), None) for d in (-1, 1)],
                   expression=mood(t, track, blinks=(32.1 + 0.11 * i, 33.7 + 0.09 * i, 37.3 + 0.08 * i, 41.2 + 0.1 * i)))
    aim = lerp(A @ unit(V(0.12, 1, 0.12)), unit(V(0, -0.75, 0.25)) if False else unit(POT + V(0, 0.55, 0) - right), dig * ease(0.7, 0.3, float(np.linalg.norm(right - over))))
    aim = unit(aim)
    X.spoon(m, right - aim * 0.16, right + aim * 0.42, "#c98a4a", 1.0)
    crumbs(m, who, head, H, moustache=who is panas)
    if small:
        honey_nose(m, head, H, t)


def animate(m, t):
    detective(m, t)
    grandpa(m, t)
    father(m, t)
    granny(m, t)
    if t < T_CUT:
        peek = ease(18.2, 18.32, t) * ease(18.98, 18.86, t)
        tom(m, CAT, 0.42, t, peek, 0.92)
    else:
        P.stool(m, V(-1.28, 0, 2.25), colour="#2f7fa3")
        P.cat(m, V(-1.28, 0.95, 2.25), lerp(-1.25, 0.9, ease(34.4, 34.8, t) * ease(37.1, 36.8, t)), 0.92, colour=GINGER, t=2.2 * t)
    X.candle(m, TABLE + V(0.78, TOP, 0.05) if t > 0 else TABLE, t, 1.0, 0.4, 0.95)
    lamp = m.flame.copy()
    X.fir_tree(m, V(-1.95, 0, -4.05), 2.7, t, 1.0)
    X.garland(m, V(-6.0, 5.7, -4.5), V(-1.6, 5.75, -4.55), 0.4, 7, t)
    X.garland(m, V(1.6, 5.75, -4.55), V(6.0, 5.7, -4.5), 0.4, 7, t)
    pavuk(m, V(2.0, 4.65, -1.3), t)
    # tally marks: twelve, one by one
    s = Kit(m, SLATE)
    n = 12 * ease(26.3, 27.35, t) if t > 26 else 0
    n = 12 if t > 27.35 else int(n + 0.02)
    for i in range(n):
        g5, j = divmod(i, 5)
        x0, y0 = (-0.42, 0.02) if g5 == 0 else (0.28, 0.02) if g5 == 1 else (-0.32, -0.42)
        if j < 4:
            s.rod((x0 - 0.18 + 0.12 * j, y0 - 0.16, 0.08), (x0 - 0.16 + 0.12 * j, y0 + 0.16, 0.08), 0.022, "#fdfaf0", GLOW, n=6)
        else:
            s.rod((x0 - 0.28, y0 - 0.12, 0.085), (x0 + 0.28, y0 + 0.13, 0.085), 0.022, "#fdfaf0", GLOW, n=6)
    # breath of snow outside
    g = np.random.default_rng(6).random((4, 240))
    p = np.stack((g[0] * 16 - 8 + 0.4 * np.sin(t + 9 * g[3]), 9 - (g[1] * 11 + 0.9 * t) % 11, -6.4 - 12 * g[2]), 1)
    m.air.emit(p, 0.02 + 0.03 * g[3], 0.75, 0, g[3])
    if T_STAR < t < 37.2:                # star dust on the glass
        q = np.random.default_rng(11).random((4, 90))
        u = (q[3] + 0.35 * (t - T_STAR)) % 1
        p = np.stack((q[0] * 2.4 - 1.2, WIN[1] + 1.0 - 2.4 * u, WZ + 0.7 + 2.2 * u * q[2]), 1)
        m.air.emit(p, 0.012 + 0.018 * q[1], np.sin(pi * u) * 0.9 * ease(T_STAR, T_STAR + 0.5, t), 0, q[3])
    flick = 1 + 0.06 * sin(11 * t) + 0.05 * sin(23 * t + 1)
    glow = ease(T_STAR, T_STAR + 0.45, t)
    m.uniforms.update(candle=tuple(lamp), fire=tuple(V(-5.3, 1.1, -2.1)), flick=float(flick), star=float(glow * (0.92 + 0.08 * sin(7 * t))), starDir=tuple(unit(STAR - m.eye)),
                      spot=float(ease(28.4, 28.9, t) * (t < T_CUT)), spotAt=(2.05, 2.0, -1.4))


SHADER = """
uniform vec3 candle,fire,starDir,spotAt;
uniform float flick,star,spot;
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){}
float fall(vec3 p,vec3 l,float r){vec3 d=p-l;return 1./(1.+dot(d,d)/(r*r));}
void tone(inout vec3 col,int k,vec3 p,vec3 n){
    vec3 rd=p-eye;float dist=length(rd);rd/=dist;
    vec3 un=1./mix(vec3(1.),vec3(.249,.363,.647),storm);
    float room=step(-5.35,p.z);
    if(k==82){col*=un*.66;}
    else if(k!=3){
        if(room>.5){
            vec3 lamp=vec3(.4,5.2,3.2);
            float a=fall(p,lamp,5.2)*(.55+.55*max(0.,dot(n,normalize(lamp-p))));
            float b=fall(p,candle,1.9)*(.5+.6*max(0.,dot(n,normalize(candle-p))))*flick;
            float c=fall(p,fire,2.5)*(.35+.8*max(0.,dot(n,normalize(fire-p))))*flick;
            float d=star*fall(p,vec3(0.,4.2,-3.6),3.2)*(.4+.7*max(0.,dot(n,vec3(0.,.2,-.97))));
            float e=spot*fall(p,spotAt,1.5);
            float corner=mix(.72,1.,smoothstep(0.,1.6,p.y))*mix(.8,1.,smoothstep(6.4,4.6,abs(p.x)));
            if(k<20)col*=vec3(1.22,1.02,.88)+a*vec3(.62,.38,.14)+b*vec3(.55,.30,.05)+c*vec3(1.,.45,.02)+d*vec3(.7,.75,.8)+e*vec3(.5,.35,.1);
            else col*=(vec3(1.75,1.22,.70)+a*vec3(2.7,1.72,.72)+b*vec3(2.0,1.05,.2)+c*vec3(6.,2.5,.2)+d*vec3(2.4,2.1,1.7)+e*vec3(2.,1.2,.3))*corner;
        }else{
            if(k==20){col=mix(vec3(.13,.22,.46),vec3(.36,.48,.78),clamp(n.y*.8+.1*noise(p.xz*.5)+.35*n.x,0.,1.));col=mix(col,vec3(.23,.30,.56),smoothstep(20.,130.,-p.z)*.75);}
            else col*=vec3(1.5,1.4,1.25);
            col+=star*vec3(.10,.09,.07);
        }
    }
}
vec3 night(vec3 d){
    float h=d.y;
    vec3 col=mix(vec3(.72,.42,.46),vec3(.30,.30,.58),smoothstep(-.02,.20,h));
    col=mix(col,vec3(.085,.13,.36),smoothstep(.12,.50,h));
    float c=noise(d.xy*vec2(6.,16.)+vec2(tm*.03,0.))*.6+noise(d.xy*vec2(14.,34.))*.4;
    col=mix(col,vec3(.46,.36,.58),smoothstep(.52,.8,c)*.35*smoothstep(.02,.14,h));
    vec2 g=vec2(atan(d.x,-d.z)*30.,asin(clamp(h,-1.,1.))*34.);
    vec2 id=floor(g),f=fract(g)-.5;
    float r=hash(id);
    vec2 o=vec2(hash(id+3.1),hash(id+7.7))-.5;
    float later=smoothstep(.9,1.,star)*smoothstep(35.9,37.6,tm);
    col+=vec3(.95,.97,1.1)*step(.55,r)*exp(-dot(f-o*.7,f-o*.7)*170.)*later*smoothstep(.1,.2,h)*.8;
    if(star>.01){
        vec3 rr=normalize(cross(starDir,vec3(0.,1.,0.))),uu=cross(rr,starDir);
        vec3 e=d-starDir*dot(d,starDir);
        vec2 q=vec2(dot(e,rr),dot(e,uu))/(star*mix(1.,.42,smoothstep(2.,8.5,eye.z)));
        float l=length(q);
        float x=exp(-abs(q.x)*34.-abs(q.y)*420.)+exp(-abs(q.y)*20.-abs(q.x)*420.);
        vec2 z=mat2(.7071,.7071,-.7071,.7071)*q;
        x+=.6*(exp(-abs(z.x)*70.-abs(z.y)*520.)+exp(-abs(z.y)*70.-abs(z.x)*520.));
        col+=star*(vec3(1.,.86,.55)*(.55*exp(-l*13.)+2.2*exp(-l*95.))+vec3(1.3,1.12,.8)*x);
    }
    return col;
}
#define sky night
"""

K1 = [
    (-1.0, (0.45, 4.05, 3.9), (0.0, 2.55, -0.15), 43),
    (0.8, (0.35, 3.95, 3.7), (0.0, 2.58, -0.15), 43),
    (2.7, (0.12, 3.9, 3.35), (0.0, 2.55, -0.1), 43),
    (3.9, (0.0, 4.9, 2.7), (0.02, 2.2, 0.45), 42),       # «дірка»
    (5.0, (0.0, 4.8, 2.6), (0.03, 2.25, 0.4), 41),
    (6.0, (0.15, 3.1, 3.9), (0.0, 2.95, -0.5), 42),      # the detective
    (7.3, (0.1, 3.0, 3.4), (0.0, 2.95, -0.5), 41),
    (8.05, (-3.0, 2.85, 4.5), (-4.5, 2.35, 0.75), 43),   # grandpa
    (9.5, (-3.3, 2.75, 3.7), (-4.45, 2.35, 0.8), 40),
    (11.1, (-3.35, 2.7, 3.45), (-4.45, 2.4, 0.8), 38),
    (11.55, (-3.1, 2.75, 3.8), (-4.3, 2.35, 0.75), 40),
    (12.4, (2.3, 2.95, 5.2), (3.95, 1.85, -0.5), 43),    # dad
    (14.1, (2.9, 2.85, 4.5), (4.15, 1.9, -0.5), 42),
    (16.0, (3.0, 2.75, 4.2), (4.2, 2.0, -0.5), 41),
    (17.05, (-1.6, 3.15, 1.6), (-3.3, 2.15, -2.9), 43),  # the cat
    (18.5, (-1.95, 2.95, 1.0), (-3.3, 2.15, -2.9), 42),
    (19.8, (-2.05, 2.85, 0.7), (-3.25, 2.1, -2.9), 41),
    (20.65, (-1.8, 3.3, 0.0), (-2.0, 0.1, -2.45), 46),  # honey
    (21.75, (1.0, 3.2, -0.1), (1.45, 0.3, -2.6), 46),
    (22.7, (2.3, 2.4, 1.6), (3.2, 1.95, -2.95), 43),     # grandma
    (25.2, (2.35, 2.45, 1.8), (3.0, 2.05, -2.95), 42),
    (26.4, (2.0, 2.85, 2.0), (2.55, 2.75, -3.8), 44),    # twelve
    (27.6, (1.95, 2.85, 1.8), (2.5, 2.75, -3.8), 43),
    (28.5, (1.75, 2.15, 0.7), (2.05, 1.85, -2.9), 38),   # «Стоп»
    (30.4, (1.85, 2.0, 0.15), (2.07, 1.8, -2.85), 36),
    (31.8, (1.88, 1.98, 0.0), (2.07, 1.8, -2.85), 35),
    (33.0, (1.9, 1.96, -0.1), (2.07, 1.8, -2.85), 35),
]
K2 = [
    (30.9, (0.0, 3.5, 9.6), (0.0, 2.4, -0.8), 42),
    (33.5, (0.0, 3.45, 8.9), (0.0, 2.4, -0.8), 42),
    (34.6, (0.0, 4.2, 5.8), (0.0, 3.8, -4.0), 42),
    (35.4, (0.0, 4.35, 1.4), (0.1, 4.85, -6.0), 41),     # the first star
    (36.5, (0.0, 4.35, 0.9), (0.0, 4.9, -6.0), 41),
    (37.5, (0.0, 4.2, 9.0), (0.0, 2.75, -0.8), 43),
    (39.7, (0.0, 4.1, 8.5), (0.0, 2.72, -0.7), 43),
    (41.2, (0.0, 4.1, 9.0), (0.0, 2.95, -0.8), 43),
    (43.2, (0.0, 4.1, 9.7), (0.0, 3.05, -1.0), 43),
]
one = Shot("slidstvo", 0, K1, light="hut", shadow=((0, 1, 0), 17), sd=0.26, fast=((7.3, 8.3), (11.5, 12.6), (16.0, 17.2), (21.9, 22.8), (27.7, 28.6)), rim=0.7)
two = Shot("zirka", T_CUT, K2, light="hut", shadow=((0, 1, 0), 17), sd=0.26, fast=((34.2, 35.6), (36.5, 37.7)), rim=0.7)

scene = Scene(length=42.4, shots=[one, two], world=world, animate=animate, cast=CAST, shader=SHADER)
