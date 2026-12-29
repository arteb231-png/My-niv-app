"""«Quick Lift / Patchwork»: YOUR PLAN and GOD'S PLAN side by side, in English.

One scene holds both lines: 0..16 s is the upper one (party balloons), 16..32 s the lower one (a balloon sewn from scraps).
tools/film.py stacks frame f and frame f + SPLIT into one vertical picture.
"""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine import places, props as P
from engine.animation import Route, mood, sit
from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.effects import EFFECTS
from engine.effects.weather import weather
from engine.kit import CLOTH, GLASS, GLOW, PLANKS, SHINY, WATER, Kit, shade
from engine.lighting import SUNS
from engine.scene import Scene

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "tools"))
from split import Light, line, paste, planted, turned, walk, way  # noqa: E402

LEN = 16.0
SPLIT = round(LEN * 30)
A, B, C = V(0, 0, 0), V(400, 0, 0), V(800, 0, 0)            # meadow of the upper line, field of the lower one, the sky
SUNS["soft"] = ((-0.4, 0.7, 0.6), 0.0, 0.0)
SUNS["above"] = ((-0.12, 0.93, 0.34), 0.0, 0.0)               # the shadow of the balloon hides under the basket
CREAM, GOLD, RED, INK, STEEL, WOOD, DARKWOOD, BRASS = "#fff3d6", "#f0b92e", "#d23a2e", "#2b2733", "#a9adba", "#b9804a", "#7a4a2c", "#d9a441"
STRAW, TEAL, PINK, PLUM = "#c08a4a", "#2f9f92", "#ef8fb4", "#7f62c4"

# ---------- people ----------
mia = load({"name": "Mia", "body": dict(torso=0.27, upperArm=0.21, foreArm=0.205, thigh=0.24, shin=0.235, headR=0.215, torsoW=0.96),
            "head": dict(shape="egg", skin="#f3c8a0", hair=dict(style="pigtails", color="#5a2f22")), "face": dict(eyes="oval", brows="thin", browColor="#3b2320", blush=1.4),
            "clothes": dict(top=dict(type="hoodie", color="#ee5a3c"), bottom=dict(type="trousers", color="#31507f"), shoes=dict(type="sneakers", color="#f4f1ea")), "accessories": []})
nana = load({"name": "Nana", "body": dict(torso=0.27, upperArm=0.205, foreArm=0.2, thigh=0.215, shin=0.21, headR=0.205, torsoW=1.12),
             "head": dict(shape="wide", skin="#f0c7a2", hair=dict(style="bun", color="#e3e0dc")), "face": dict(eyes="oval", brows="thin", browColor="#b9b4b0", blush=1.3, extras=["wrinkles"]),
             "clothes": dict(top=dict(type="jacket", color="#2f9f92"), bottom=dict(type="skirt", color="#6a4f8f"), shoes=dict(type="shoes", color="#4a2f2a")), "accessories": [dict(type="glasses", color="#7a4a2c")]})
star = load({"name": "Showman", "body": dict(torso=0.3, upperArm=0.22, foreArm=0.215, thigh=0.27, shin=0.26, headR=0.2, torsoW=1.0),
             "head": dict(shape="egg", skin="#e6bf9c", hair=dict(style="short", color="#2a2630")), "face": dict(eyes="oval", brows="thin", browColor="#2a2630"),
             "clothes": dict(top=dict(type="jacket", color="#e9e6f2"), bottom=dict(type="trousers", color="#3a3a4d"), shoes=dict(type="shoes", color="#2a2630")),
             "accessories": [dict(type="tophat", color="#2f2d3d"), dict(type="bowtie", color="#7f62c4")]})
bare = star.remix("Showman, hat gone", accessories=[dict(type="bowtie", color="#7f62c4")])

# ---------- time ----------
CUTS = (3.0, 7.0, 11.0)
LIFT = 0.42                                                  # upper: the feet leave the ground
POPS = (3.55, 4.15, 4.68, 5.12, 5.5, 5.85, 6.2, 6.6, 7.7)    # upper: one balloon after another
DROP = POPS[-1]
RIP = 0.72                                                   # lower: the wind tears the cloth
CORE = 9.5                                                   # lower: the burner roars, the cloth fills
FREE = 10.35                                                 # lower: the basket leaves the ground


def alive(t):
    return sum(t < p for p in POPS)


# ---------- the patchwork ----------
GORES, ROWS = 12, 7
HIGH, WIDE = 6.7, 3.15
_r = PchipInterpolator([0, 0.14, 0.32, 0.5, 0.66, 0.82, 0.93, 1], [0.2, 0.42, 0.74, 0.95, 1.0, 0.8, 0.45, 0.03])
_y = PchipInterpolator([0, 0.14, 0.32, 0.5, 0.66, 0.82, 0.93, 1], [0, 0.12, 0.3, 0.48, 0.65, 0.86, 0.965, 1.0])
OLD = ("#6fb7e6", "#cfe9f6", "#4f97d4")
NEW = ("#e8553f", GOLD, "#f6efe2", TEAL, PINK, PLUM, "#f28c3a")
_g = np.random.default_rng(21)
MEND = _g.random((GORES, ROWS)) < 0.58                       # which patches come from Nana's basket
TINT = _g.integers(0, len(NEW), (GORES, ROWS))
ORDER = np.argsort(np.argsort((_g.random((GORES, ROWS)) * 0.9 + np.abs(np.arange(GORES) - 5.5)[:, None] * 0.12 + 0.14 * np.arange(ROWS)[None]).ravel())).reshape(GORES, ROWS)
FALL = np.stack((_g.uniform(-3.4, 3.9, (GORES, ROWS)), _g.uniform(0.03, 0.07, (GORES, ROWS)), _g.uniform(-1.5, 1.9, (GORES, ROWS))), 2)
SPIN = _g.uniform(0, 6.28, (GORES, ROWS))


def patch_colour(i, j, mended=True):
    if mended and MEND[i, j]:
        return NEW[TINT[i, j]]
    return OLD[(i + j * 0) % 3]


def cloth(a, v, fill=1.0, t=0.0):
    """A point of the balloon: a goes round, v from the mouth to the crown; an empty one is a crumpled sack."""
    f = float(np.clip(fill, 0, 1))
    limp = 1 - f
    folds = 1 + limp * (0.24 * np.sin(5 * a + 3 * v) + 0.16 * np.sin(9 * a - 7 * v + 1)) + 0.012 * np.sin(3 * a + 6 * v + 5 * t)
    r = WIDE * _r(v) * (0.24 + 0.76 * f) * folds
    y = HIGH * _y(v) * (0.42 + 0.58 * f) + limp * 0.14 * np.sin(8 * v + 2 * a + 4 * t)
    return np.stack((r * np.sin(a), y, r * np.cos(a)), -1)


def stitch(k, p, q, colour=CREAM, n=3, r=0.02):
    """A dashed seam between two points."""
    for i in range(n):
        k.rod(tuple(lerp(p, q, (i + 0.22) / n)), tuple(lerp(p, q, (i + 0.78) / n)), r, colour, n=5)


def envelope(m, place, R, s=1.0, fill=1.0, t=0.0, mended=True, heart=True):
    """The whole balloon, gore by gore; the place is its mouth."""
    k = Kit(m, place, s=s, R=R)
    floor = 0.06
    for i in range(GORES):
        a = np.linspace(i, i + 1, 5) * 2 * pi / GORES - pi / GORES
        puff = 1 + 0.045 * np.sin(np.linspace(0, pi, 5)) * fill
        for j in range(ROWS):
            v = np.linspace(j, j + 1, 5) / ROWS
            q = cloth(a[None], v[:, None], fill, t)
            q[..., [0, 2]] *= puff[None, :, None]
            w = q * s @ k.R.T + place
            low = np.maximum(0, floor + 0.02 * ((i + j) % 3) - w[..., 1])
            if low.max() > 0:                                 # lies on the grass, does not sink into it
                w[..., 1] += low
                q = (w - place) @ k.R / s
            k.sheet(q, patch_colour(i, j, mended), CLOTH)
            if mended:
                out = 1.012
                stitch(k, q[0, 0] * out, q[-1, 0] * out, n=3, r=0.024)
                if j:
                    stitch(k, q[0, 0] * out, q[0, -1] * out, n=3, r=0.024)
    rim = cloth(np.linspace(0, 2 * pi, 25), 0.0, max(fill, 0.5), t)
    k.path([tuple(p) for p in rim], 0.05, BRASS, SHINY, n=7)
    if heart and mended:
        u = np.linspace(0, 2 * pi, 25)
        x, y = 0.052 * 16 * np.sin(u) ** 3, 0.052 * (13 * np.cos(u) - 5 * np.cos(2 * u) - 2 * np.cos(3 * u) - np.cos(4 * u))
        rows = []
        for q in (1.0, 0.66, 0.33, 0.01):
            v = np.interp(0.62 * HIGH + q * y, HIGH * _y(np.linspace(0, 1, 60)), np.linspace(0, 1, 60))
            p = cloth(q * x / (WIDE * _r(v)), v, fill, t)
            p[:, [0, 2]] *= 1.07
            rows.append(p)
        k.sheet(rows, "#e2373f", CLOTH)
        edge = rows[0] * V(1.008, 1, 1.008)
        for a, b in zip(edge[:-1], edge[1:]):
            stitch(k, a, b, n=1, r=0.026)


def scrap(m, p, R, colour, size=0.46, wave=0.0):
    """One loose piece of cloth with frayed corners and a hem."""
    k = Kit(m, p, R=R)
    u = np.linspace(-0.5, 0.5, 5)
    x, z = np.meshgrid(u, u)
    y = 0.05 * np.sin(5 * x + wave) + 0.04 * np.sin(6 * z + 1.3 * wave)
    q = np.stack((x * (1 + 0.12 * z), y, z * (1 - 0.1 * x)), 2) * size
    k.sheet(q, colour, CLOTH)
    k.sheet(q[::-1] - V(0, 0.006, 0), shade(colour, -0.12), CLOTH)


def basket(m, place, s=1.0, burn=0.0, t=0.0, frame=True, wide=2.5, deep=1.7):
    """The woven basket with its burner; people stand on its floor at 0.12."""
    k = Kit(m, place, s=s)
    k.box(0, 0.06, 0, wide, 0.12, deep, DARKWOOD)
    for j in range(8):
        for q, (w, d) in enumerate(((wide, deep), (deep, wide), (wide, deep), (deep, wide))):
            g = k.sub(0, 0.2 + 0.14 * j, 0, q * pi / 2)
            n = round(w / 0.25)
            for i in range(n):
                g.soft(-w / 2 + (i + 0.5) * w / n, 0, d / 2 - 0.03 + 0.02 * (-1) ** (i + j), w / n * 1.06, 0.135, 0.07, shade(STRAW, 0.09 * (-1) ** (i + j)), e=0.5, n=9, rows=5)
    a, b, h = wide / 2, deep / 2, 1.33
    k.path([(a, h, b), (-a, h, b), (-a, h, -b), (a, h, -b), (a, h, b)], 0.085, "#8a4b2c", CLOTH)
    for x in (-a * 0.62, 0, a * 0.62):                        # sand bags
        k.rod((x, h, b + 0.05), (x, 0.92, b + 0.1), 0.015, CREAM, n=5)
        k.ball(x, 0.78, b + 0.14, (0.13, 0.18, 0.11), "#d9b87a", CLOTH, n=13, rows=9)
        k.rod((x - 0.05, 0.94, b + 0.12), (x + 0.05, 0.94, b + 0.12), 0.025, RED, n=6)
    if not frame:
        return
    top = MOUTH - 0.1
    for x in (-1, 1):
        for z in (-1, 1):
            k.rod((x * a * 0.97, h, z * b * 0.95), (0.6 * x, top, 0.45 * z), 0.028, CREAM, n=7)
            k.ball(x * a * 0.97, h + 0.03, z * b * 0.95, 0.09, BRASS, SHINY, n=11, rows=8)
    k.path([(0.66 * sin(u), top - 0.5, 0.5 * cos(u)) for u in np.linspace(0, 2 * pi, 21)], 0.035, INK, SHINY, n=7)
    k.can(0, top - 0.66, 0, 0.2, 0.3, STEEL, SHINY, n=21)
    k.can(0, top - 0.38, 0, 0.14, 0.08, BRASS, SHINY, n=21)
    if burn > 0:
        for i, (r, c) in enumerate(((0.3, "#ff8a2a"), (0.2, "#ffc53d"), (0.1, "#fff3b0"))):
            q = burn * (1 + 0.12 * sin(31 * t + i) + 0.08 * sin(47 * t))
            k.turn(0.03 * sin(23 * t + i), top - 0.3, 0.04 * i, [0.4 * r, r, 0.8 * r, 0.3 * r, 0.001], [0, 0.35 * q, 0.8 * q, 1.3 * q, 1.8 * q - 0.3 * i * q], c, GLOW, n=15, round=True)


MOUTH = 4.25


# ---------- party balloons ----------
BUNCH = [(-0.95, 1.75, 0.1), (0.95, 1.7, 0.0), (0.0, 1.55, 0.5), (-0.5, 2.45, -0.15), (0.55, 2.4, -0.1), (-1.35, 2.5, -0.3), (1.4, 2.45, -0.3), (0.05, 3.1, 0.0), (0.02, 2.2, -0.55)]
PARTY = ("#ff5a4d", "#ffc62e", "#3fb6ff", "#ff7fb8", "#57c96a", "#ff9838", "#9a6bff", "#ff5a4d", "#ffc62e")


def party(m, t, hand):
    """The bunch in the fist: each balloon swings, then bursts at its own second."""
    k = Kit(m, V(0, 0, 0))
    left = alive(t)
    for i, (off, c, end) in enumerate(zip(BUNCH, PARTY, POPS)):
        top = ease(0, 1, (9 - left) / 8)                      # the last one hangs right above
        q = hand + lerp(V(*off), V(0.1, 1.35, 0), top if i == 8 else 0.25 * top)
        q = q + V(0.09 * sin(2.3 * t + 1.7 * i), 0.07 * sin(3.1 * t + i), 0.05 * cos(2.0 * t + i))
        if t < end:
            sag = 0.12 * sin(2 * t + i)
            k.path([tuple(hand), tuple(lerp(hand, q, 0.35) + V(sag, 0, 0)), tuple(lerp(hand, q, 0.7) - V(0.5 * sag, 0, 0)), tuple(q - V(0, 0.5, 0))], 0.013, CREAM, n=5, bend=True)
            k.turn(q[0], q[1] - 0.56, q[2], [0.07, 0.03, 0.05], [0, 0.05, 0.1], shade(c, -0.15), SHINY, n=11)
            k.ball(*q, V(0.43, 0.52, 0.43), c, SHINY, n=25, rows=17)
            k.ball(q[0] - 0.16, q[1] + 0.22, q[2] + 0.33, V(0.07, 0.1, 0.03), "#ffffff", GLOW, n=9, rows=7)
        elif t < end + 0.45:
            u = (t - end) / 0.45
            if u < 0.6:
                EFFECTS["hit"].draw(m, q + V(0, 0, 0.2), t - end)
            for j in range(7):
                a = j * 0.9 + i
                scrap(m, q + V(cos(a), sin(a) + 0.4, 0.4 * sin(2 * a)) * (0.25 + 1.0 * u) - V(0, 1.5 * u * u, 0), rot(a + 9 * u) @ tilt(6 * u + a), c, 0.2 * (1 - 0.5 * u))


# ---------- places ----------
def meadow(m, o, seed=1, dirt=False):
    """A round hill meadow with trees, a fence and far hills."""
    k, g = Kit(m, o), np.random.default_rng(seed)
    hills = lambda x, z: 0.22 * np.maximum(0, -z - 13) * (0.7 + 0.45 * np.sin((x - o[0]) * 0.07 + seed)) - 0.015 * np.maximum(0, np.abs(x - o[0]) - 14)
    places.ground(m, "grass", 190, 120, k.at(0, 0, -34), hills, step=2.0)
    places.ground(m, "dirt", 40, 1.7, k.at(0, 0.012, 1.9), step=0.8)
    for i in range(260):
        x, z = g.uniform(-9, 9), g.uniform(-9, 3.6)
        if abs(z - 1.9) < 0.9 and i % 4:
            continue
        for a in range(5):
            k.turn(x + 0.06 * a, 0, z + 0.03 * (a % 2), [0.024, 0.001], [0, 0.2 + 0.2 * g.random()], shade("#6fae45", 0.25 * g.random() - 0.1), R=rot(1.3 * a) @ tilt(0.38), n=5)
    for i in range(130):
        x, z = g.uniform(-9, 9), g.uniform(-8, 3.4)
        if i % 3:
            h, c = g.uniform(0.24, 0.42), ("#ffffff", "#ffd34d", "#f59ac0", "#a78bfa")[i % 4]
            k.rod((x, 0, z), (x + 0.03, h, z), 0.013, "#4f8f3a", n=5)
            for a in range(5):
                k.ball(x + 0.03 + 0.055 * cos(1.257 * a), h, z + 0.055 * sin(1.257 * a), (0.04, 0.02, 0.04), c, n=7, rows=5)
            k.ball(x + 0.03, h + 0.012, z, 0.03, GOLD, n=7, rows=5)
        else:
            k.soft(x, 0.03, z, 0.13 + 0.1 * g.random(), 0.08, 0.11, shade("#9a9aa6", 0.2 * g.random() - 0.1), e=0.7, n=9, rows=6, R=rot(3 * g.random()))
    P.fence(m, k.at(-5.6, 0, -5.2), w=8)
    P.fence(m, k.at(7.4, 0, -5.4), w=6)
    for x, z, h in ((-9.5, -9, 6.5), (9.8, -10.5, 7.5), (-16, -16, 8), (17, -17, 7), (4.5, -21, 7), (-5, -24, 7.5)):
        P.tree(m, k.at(x, float(hills(np.array(x + o[0]), np.array(z))), z), h=h, thick=0.35, seed=int(h * 7 + abs(x)))
    return hills


def puddle(k, x, z, r):
    n = 25
    a = np.linspace(0, 2 * pi, n)
    q = r * (1 + 0.1 * np.sin(3 * a) + 0.06 * np.sin(5 * a + 1))
    k.sheet([[(x + s * c_ * cos(u), 0.03, z + 0.62 * s * c_ * sin(u)) for u, c_ in zip(a, q)] for s in (1.12, 1.0)], "#6b4a33", CLOTH)
    rows = np.array([[(x + s * c_ * cos(u), 0.035, z + 0.62 * s * c_ * sin(u)) for u, c_ in zip(a, q)] for s in (1.0, 0.6, 0.01)])
    k.m.add(rows + k.o, WATER, places.ink("#5b6f8c"), n=np.broadcast_to(V(0, 1, 0), rows.shape), closed=False)


SEAT = A + V(1.45, 0.42, 0.55)                               # where she lands


def world(m):
    h = meadow(m, A, 1)
    k = Kit(m, A)
    P.windmill(m, k.at(-9.5, float(h(np.array(-9.5), np.array(-27))), -27), 0.3, t=0.4, h=8)
    puddle(k, SEAT[0] - A[0] + 0.1, SEAT[2] + 0.45, 1.5)
    k.soft(SEAT[0] - A[0], 0.2, SEAT[2], 1.15, 0.44, 0.8, "#8f8f9c", e=0.35, n=33, rows=17)
    # the lower field
    meadow(m, B, 4)
    k = Kit(m, B)
    for x in (LINE_X - LINE_W / 2 - 0.35, LINE_X + LINE_W / 2 + 0.35):
        k.rod((x, 0, LINE_Z), (x, LINE_TOP + 0.35, LINE_Z), 0.075, DARKWOOD, n=11)
        k.rod((x - 0.35, LINE_TOP + 0.1, LINE_Z), (x + 0.35, LINE_TOP + 0.1, LINE_Z), 0.05, WOOD, n=9)
        k.ball(x, LINE_TOP + 0.38, LINE_Z, 0.1, GOLD, n=13, rows=9)
    P.crate(m, k.at(STOOL[0] - B[0], 0, STOOL[2]), w=0.95, d=0.75, h=0.42, layers=2)
    k.soft(STOOL[0] - B[0], STOOL[1] - 0.05, STOOL[2], 0.98, 0.1, 0.78, PLUM, CLOTH, e=0.4)
    # above the clouds
    k, g = Kit(m, C), np.random.default_rng(8)
    for i in range(120):
        far = (i / 120) ** 1.6
        z = 5 - 150 * far
        x = g.uniform(-1, 1) * (14 + 105 * far)
        s = 1.5 + 5.5 * far + g.random()
        if abs(x + 7.4) < 3.4 and abs(z + 9) < 3:
            continue
        P.cloud(m, k.at(x, -2.6 - 0.45 * s + 0.6 * g.random(), z), g.uniform(-0.5, 0.5), s, colour=("#ffffff", "#fff4ea", "#f7ecff")[i % 3])
    for i in range(7):                                        # a bare peak with the lonely showman
        w = 5.2 - 0.62 * i
        k.soft(PEAK[0] - C[0] + 0.1 * sin(3 * i), PEAK[1] - 4.9 + 0.75 * i, PEAK[2], w, 0.95, 0.8 * w, shade("#8d8c9c", 0.06 * (i % 2) - 0.08), e=0.3, n=21, rows=11, R=rot(0.7 * i))


LINE_X, LINE_Z, LINE_W, LINE_H = 0.75, -1.7, 5.9, 3.3
LINE_TOP = 4.35
STOOL = B + V(-2.3, 0.6, 0.35)
PEAK = C + V(-7.4, 0.0, -9.0)
NANA = Route([(B[0] + 6.1, 0.25), (B[0] + 2.55, 0.35)], start=2.9, pace=2.0)


# ---------- the upper line ----------
def dangle(m, t, spec, o, yaw, kick=0.2, **kw):
    """Hangs in the air by one hand, the legs swing."""
    R = rot(yaw)
    feet = [(o + R @ V(0.2 * d, 0.06 + 0.1 * (d > 0), -0.1 + kick * sin(5 * t + 1.6 * d)), None) for d in (-1, 1)]
    return pose(m, t, spec, o, yaw, feet=feet, **kw)


def height(t):
    """How high her feet are in the upper line."""
    if t < CUTS[0]:
        return float(way(t, (LIFT, 0.0), (1.5, 0.95), (3.2, 1.45))) + 0.05 * sin(3 * t) * float(ease(1.0, 1.6, t))
    if t < CUTS[1]:
        y = 1.55
        for p in POPS[:-1]:
            y -= 0.13 * float(ease(p, p + 0.35, t))
        return y + 0.05 * sin(3.4 * t)
    return max(0.0, 0.5 - 4.9 * max(0.0, t - DROP) ** 2)


def fist(t, o):
    return o + V(0.42, 2.72, 0.3)


def tophat(m, place, R):
    k = Kit(m, place, R=R)
    k.turn(0, 0, 0, [0.001, 0.56, 0.58, 0.56, 0.36], [0, 0, 0.03, 0.05, 0.06], "#2f2d3d", CLOTH, n=29)
    k.turn(0, 0.05, 0, [0.35, 0.345, 0.38, 0.4, 0.38, 0.001], [0, 0.1, 0.45, 0.6, 0.63, 0.63], "#2f2d3d", CLOTH, n=29)
    k.turn(0, 0.07, 0, [0.36, 0.365, 0.36], [0, 0.06, 0.13], PLUM, SHINY, n=29)


def upper(m, t):
    m.uniforms["storm"] = float(way(t, (0, 0.0), (3.0, 0.06), (7.0, 0.42), (8.6, 0.74)))
    m.uniforms["wind"] = 0.15
    gone = 1 - alive(t) / 9
    if t < DROP + 0.33:
        y = height(t)
        o = A + V(float(way(t, (0.4, 0.15), (3.0, 0.55), (6.8, 1.4))) + 0.12 * sin(1.3 * t) * float(ease(LIFT, 1.5, t) * (1 - ease(6, 7, t))), y, 0.35)
        hand = fist(t, o)
        party(m, t, hand)
        up = float(ease(LIFT, LIFT + 0.3, t))
        if t < CUTS[0]:
            face = mood(t, [(0, "determined"), (LIFT + 0.05, "surprised"), (1.05, "joy")])
            left = lerp(o + V(-0.55, 1.0, 0.25), o + V(-0.95, 2.1 + 0.12 * sin(10 * t), 0.35), float(ease(0.7, 1.0, t)))
            nod, turn = -0.12, 0.05
        elif t < CUTS[1]:
            face = mood(t, [(0, "happy"), (POPS[0] + 0.03, "surprised"), (4.7, "scared"), (6.1, "fear")])
            grab = float(ease(4.9, 5.2, t))
            left = lerp(o + V(-0.95, 1.75 + 0.2 * sin(7 * t), 0.3), hand + V(-0.16, -0.22, 0.05), grab)
            nod, turn = -0.2 * float(ease(3.5, 3.7, t)), 0.1 * sin(2 * t)
        else:
            face = mood(t, [(0, "fear"), (DROP, "shock")])
            left, nod, turn = hand + V(-0.16, -0.22, 0.05), -0.15, 0.0
            if t > DROP:
                left, hand = o + V(-0.8, 2.3, 0.4), o + V(0.8, 2.4, 0.4)
        if up < 0.02:
            pose(m, t, mia, o, 0.15, turn=turn, nod=nod, hands=[left, hand], expression=face, id="mia")
        else:
            dangle(m, t, mia, o, 0.15, kick=(0.16 + 0.16 * gone) * up, turn=turn, nod=nod, hands=[left, hand], expression=face, id="mia")
    else:                                                     # she sits in the puddle, nothing changes any more
        u = t - DROP - 0.33
        bump = 0.16 * np.exp(-5 * u) * abs(sin(11 * u))
        seat = SEAT + V(0, bump, 0)
        if u < 0.7:
            EFFECTS["dust"].draw(m, SEAT + V(0, -0.2, 0.3), u)
        string = SEAT + V(0.62, 0.62, 0.72)
        rest = float(ease(0.5, 1.1, u))
        look = float(way(t, (11.6, 0.0), (12.2, 1.0), (13.4, 1.0), (14.1, 0.0)))
        sit(m, t, mia, seat, 0.12, legs=0.85, turn=0.18 - 0.3 * look, nod=0.24 * rest - 0.5 * look, lean=0.12 * rest,
            hands=[SEAT + V(-0.62, 0.1 + 0.05 * rest, 0.35), string], expression=mood(t, [(0, "shock"), (DROP + 1.0, "sad")]), id="mia")
        k = Kit(m, string)                                    # the limp string with a rag of rubber
        k.path([(0, 0, 0), (0.12, 0.12, 0.05), (0.3, -0.1, 0.12), (0.42, -0.42, 0.16), (0.62, -0.92, 0.25), (0.95, -0.98, 0.3)], 0.014, CREAM, n=6, bend=True)
        k.turn(0.95, -1.0, 0.3, [0.05, 0.03, 0.07, 0.11, 0.05], [0, 0.04, 0.1, 0.16, 0.2], "#ffc62e", SHINY, R=roll(-1.2), n=13)
        for i in range(8):                                    # scraps in the grass
            a = 2.4 * i
            scrap(m, A + V(0.4 + (1.5 + 0.2 * i) * cos(a), 0.09, 0.9 + (0.7 + 0.08 * i) * sin(a)), rot(a), PARTY[i], 0.24, i)
    if t < CUTS[0]:                                           # the showman films it
        s = A + V(-2.7, 0, -0.35)
        eye = s + V(0.55, 2.35 + 0.18 * float(ease(LIFT, 2.0, t)), 0.62)
        pose(m, t, star, s, 0.85, turn=0.1, nod=-0.1 - 0.12 * float(ease(LIFT, 1.6, t)), hands=[eye + V(-0.22, -0.12, 0.05), eye + V(0.1, -0.12, -0.12)], expression=mood(t, [(0, "neutral"), (0.8, "joy")]), id="showman")
        P.phone(m, eye, 0.85 + pi, 1.25)
        if 1.35 < t < 1.6:
            EFFECTS["sparkles"].draw(m, eye + V(0.1, 0.3, 0.1), t - 1.35)
    elif t < 6.5 and t < CUTS[1]:
        s = A + V(-2.0, 0, -0.35)
        u = max(0.0, t - 3.75)
        hand = s + V(-1.6 * u, 0, 0) + V(-0.45, 1.75, 0.35)
        walk(m, u, star, s, -pi / 2, 0.85, 1.9, [hand + V(0, 0, 0.0), s + V(-1.6 * u, 0, 0) + V(0.25 * sin(6 * u), 1.1, -0.4)], turn=0.35, nod=0.12, expression="neutral", id="showman")
        P.phone(m, hand + V(-0.02, 0.05, 0.05), -pi / 2 + 0.6, 1.1)


# ---------- the lower line ----------
def cell_time(i, j):
    """When a patch leaves the grass for the clothes line."""
    return 3.35 + 0.05 * ORDER[i, j]


def cell(i, j, t):
    """A place on the line: the sheet waves a little."""
    x = LINE_X + ((i + 0.5) / GORES - 0.5) * LINE_W
    y = LINE_TOP - (j + 0.5) / ROWS * LINE_H - 0.12 * (1 - ((i + 0.5) / GORES * 2 - 1) ** 2)
    return B + V(x, y, LINE_Z + 0.07 * sin(2.4 * t + 0.7 * i) * (j + 1) / ROWS)


def lying(i, j):
    return B + FALL[i, j], rot(SPIN[i, j])


def gather(m, t):
    """The torn pieces climb onto the line one by one and get stitched."""
    k = Kit(m, V(0, 0, 0))
    w, h = LINE_W / GORES, LINE_H / ROWS
    last = None
    k.path([(B[0] + LINE_X + (u - 0.5) * (LINE_W + 0.7), LINE_TOP + 0.02 - 0.12 * (1 - (2 * u - 1) ** 2), LINE_Z) for u in np.linspace(0, 1, 15)], 0.025, CREAM, n=6)
    for i in range(GORES):
        for j in range(ROWS):
            u = (t - cell_time(i, j)) / 0.55
            ground, R0 = lying(i, j)
            if MEND[i, j]:                                    # these fly out of Nana's basket
                ground = V(ORIGIN(t)[0] - 0.3, 1.25, ORIGIN(t)[2] + 0.1)
                if u <= 0:
                    continue
            c = patch_colour(i, j)
            if u <= 0:
                scrap(m, ground, R0, c, 0.46, i)
                continue
            home = cell(i, j, t)
            if u < 1:
                e = float(ease(0, 1, u))
                p = lerp(ground, home, e) + V(0, 1.1 * sin(pi * e), 0.7 * sin(pi * e))
                scrap(m, p, rot(SPIN[i, j] * (1 - e)) @ tilt(pi / 2 * e + 5 * (1 - e) * e), c, 0.46, 6 * t + i)
                last = p
                continue
            q = [[home + V(a * w, b * h, 0.02 * sin(9 * a + 5 * b + 3 * t + i)) for a in (-0.5, 0, 0.5)] for b in (0.5, 0, -0.5)]
            k.sheet(q[::-1], c, CLOTH)
            k.sheet([[p - V(0, 0, 0.01) for p in r] for r in q], shade(c, -0.15), CLOTH)
            f = V(0, 0, 0.03)
            stitch(k, home + V(-w / 2, h / 2, 0) + f, home + V(-w / 2, -h / 2, 0) + f, n=3, r=0.017)
            stitch(k, home + V(-w / 2, h / 2, 0) + f, home + V(w / 2, h / 2, 0) + f, n=3, r=0.017)
            if j == 0:
                k.box(home[0], home[1] + h / 2 + 0.04, home[2] + 0.03, 0.05, 0.16, 0.06, WOOD)
    return last


def ORIGIN(t):
    return NANA.at(min(t, NANA.end))[0]


def needle(m, p, R):
    """A sewing needle as long as a forearm."""
    k = Kit(m, p, R=R)
    k.rod((0, -0.55, 0), (0, 0.42, 0), 0.026, "#e6e9f2", SHINY, n=11)
    k.turn(0, 0.42, 0, [0.026, 0.001], [0, 0.2], "#e6e9f2", SHINY, n=11)
    k.path([(0.05 * sin(u), -0.62 + 0.11 * cos(u), 0) for u in np.linspace(0, 2 * pi, 13)], 0.018, "#e6e9f2", SHINY, n=7)


def sewing_basket(m, p):
    k = Kit(m, p)
    P.basket(m, p, 0.3, 0.95)
    for i, c in enumerate((RED, GOLD, TEAL, PINK, PLUM)):
        a = 1.257 * i
        k.can(0.2 * cos(a), 0.36, 0.2 * sin(a), 0.085, 0.16, c, CLOTH, n=13)
        k.can(0.2 * cos(a), 0.34, 0.2 * sin(a), 0.1, 0.02, WOOD, n=13)
        k.can(0.2 * cos(a), 0.52, 0.2 * sin(a), 0.1, 0.02, WOOD, n=13)


def outline(m, t):
    """The first hint of what it will become: a balloon of sparks above the line."""
    show = float(ease(4.7, 6.6, t))
    mouth = B + V(LINE_X, 2.0, LINE_Z - 1.2)
    for s in (-1, 1):
        for i in range(44):
            v = i / 43
            if v < show:
                m.air.emit(mouth + V(s * 3.0 * float(_r(v)), 5.6 * float(_y(v)), 0), 0.05, 0.62 + 0.35 * sin(5 * t + i), 0, i)


def filled(t):
    return float(way(t, (7.0, 0.05), (CORE - 0.15, 0.5), (CORE + 0.75, 1.0)))


def aloft(t):
    return 1.5 * float(ease(FREE, 11.8, t))


def lower(m, t):
    if t < CUTS[0]:
        weather(m, t, "wind", power=0.55 + 0.5 * float(ease(0.3, 0.7, t)) - 0.45 * float(ease(1.4, 2.4, t)))
        m.uniforms["storm"] = 0.3 + 0.22 * float(ease(0.6, 2.4, t))
        o, spot, s = B + V(-1.05, 0, 0.75), B + V(1.35, 0, -0.9), 0.5
        basket(m, spot, 0.62, burn=0.0, t=t, frame=False)
        mouth = spot + V(0, 1.5, 0)
        shake = 0.07 * sin(24 * t) * float(ease(0.2, 0.6, t))
        R = roll(-0.16 * float(ease(0.1, 0.65, t)) + shake)
        k = Kit(m, V(0, 0, 0))
        if t < RIP:
            envelope(m, mouth, R, s, 1.0, t, mended=False)
            for x in (-1, 1):
                for z in (-1, 1):
                    k.rod(tuple(spot + V(0.72 * x, 0.82, 0.48 * z)), tuple(mouth + R @ V(0.3 * x, 0, 0.2 * z)), 0.018, CREAM, n=6)
        else:
            for i in range(GORES):
                for j in range(ROWS):
                    u = (t - RIP) / (0.85 + 0.6 * ((5 * i + 3 * j) % 7) / 7)
                    a, v = i * 2 * pi / GORES, (j + 0.5) / ROWS
                    home = mouth + R @ (cloth(np.array(a), np.array(v)) * s)
                    ground, R0 = lying(i, j)
                    c = OLD[i % 3]
                    if u >= 1:
                        if not MEND[i, j] or (i + j) % 3 == 0:
                            scrap(m, ground, R0, c, 0.46, i)
                        continue
                    e = 1 - (1 - u) ** 1.7
                    p = lerp(home, ground, e) + V(sin(a), 0.7, cos(a)) * 2.0 * u * (1 - u) + V(0.35 * sin(7 * u + i) * (1 - u), 0, 0)
                    scrap(m, p, R0 @ tilt((1 - u) * (7 + j)) @ roll((1 - u) * 5), c, 0.46, 9 * t + i)
        rope = o + V(0.75, 1.75, 0.15)
        reach = float(ease(RIP - 0.3, RIP + 0.1, t))
        drop = float(ease(1.7, 2.3, t))
        right = lerp(lerp(rope, o + V(0.95, 2.45, 0.15), reach), o + V(0.6, 1.0, 0.25), drop)
        left = lerp(lerp(o + V(0.45, 1.6, 0.4), o + V(-0.6, 2.4, 0.4), reach), o + V(-0.6, 1.0, 0.25), drop)
        if t < RIP + 0.1:
            k.path([tuple(right), tuple(lerp(right, mouth, 0.5) - V(0, 0.18, 0)), tuple(mouth - V(0.28, 0, 0))], 0.02, CREAM, n=6, bend=True)
        pose(m, t, mia, o, 0.62, feet=planted(mia, o, 0.5), turn=0.12, nod=float(way(t, (0, -0.1), (RIP, -0.16), (1.6, -0.1), (2.3, 0.3))), hands=[left, right],
             expression=mood(t, [(0, "joy"), (0.45, "surprised"), (RIP + 0.05, "shock"), (1.75, "sad")]), id="mia")
        n = B + V(3.35, 0, -2.3)
        pose(m, t, nana, n, -0.6, turn=-0.1, nod=0.04, hands=[n + V(-0.25, 1.15, 0.5), n + V(0.12, 1.12, 0.5)], expression=mood(t, [(0, "smile"), (RIP + 0.15, "surprised"), (1.9, "sad")]), id="nana")
    elif t < CUTS[1]:
        weather(m, t, "fog", power=float(way(t, (3, 0.45), (7, 0.3))))
        m.uniforms["storm"] = 0.6
        last = gather(m, t)
        outline(m, t)
        p0 = STOOL
        see = float(way(t, (3.0, 0.0), (4.9, 0.0), (5.4, 1.0)))
        piece = lerp(p0 + V(0.15, 0.55, 0.85), p0 + V(0.6, 0.95, 0.85), float(ease(5.6, 6.1, t)))
        sit(m, t, mia, p0, 0.7, legs=0.4, turn=-0.05 + 0.35 * see, nod=0.32 - 0.42 * see, lean=0.12 - 0.08 * see, hands=[piece + V(-0.22, 0, -0.05), piece + V(0.2, 0, 0.0)],
            expression=mood(t, [(0, "sad"), (4.95, "surprised"), (5.7, "smile"), (6.3, "happy")]), id="mia")
        scrap(m, piece + V(0, 0.02, 0.06), rot(0.7) @ tilt(0.9), OLD[0], 0.5, 2 * t)
        at, yaw = NANA.at(t)
        done = float(ease(NANA.end - 0.2, NANA.end + 0.5, t))
        sew = 0.22 * sin(9 * t) * done
        tip = lerp(at + V(-0.55, 1.45, 0.45), at + V(-0.6, 2.35 + sew, 0.35), done)
        bag = at + V(-0.05, 1.12, 0.62)
        NANA.walk(m, t, nana, hands=[bag + V(-0.1, 0.02, 0.05), tip], turn=0.35 + 0.1 * done, nod=0.06 - 0.12 * done, expression=mood(t, [(0, "smile"), (5.6, "happy")]), id="nana")
        sewing_basket(m, bag - V(0, 0.92, 0))
        R = roll(0.35 + 0.5 * done + 0.5 * sew)
        needle(m, tip, R)
        if last is not None and last[0] < tip[0] - 0.9:                                  # a golden thread runs from the needle to the newest patch
            a = tip + R @ V(0, -0.6, 0)
            Kit(m, V(0, 0, 0)).path([tuple(a), tuple(lerp(a, last, 0.35) + V(0, 0.35 + 0.1 * sin(6 * t), 0.2)), tuple(lerp(a, last, 0.7) - V(0, 0.15, 0)), tuple(last)], 0.022, "#ffd257", GLOW, n=6, bend=True)
    elif t < CUTS[2]:
        weather(m, t, "rain", power=0.9)
        m.uniforms["storm"] = float(way(t, (7, 0.66), (CORE - 0.1, 0.7), (CORE + 0.5, 0.6)))
        f, up = filled(t), aloft(t)
        spot = B + V(0.7, up, -4.6)
        lie = 1 - float(way(t, (7.0, 0.0), (CORE - 0.1, 0.5), (CORE + 0.6, 1.0)))
        mouth = spot + lerp(V(0, MOUTH, 0), V(1.35, 1.25, 0.0), lie ** 0.8)
        R = roll(-1.3 * lie - 0.03 * sin(5 * t))
        burn = float(way(t, (CORE - 0.05, 0.0), (CORE + 0.1, 1.5), (CORE + 0.8, 0.9)))
        envelope(m, mouth, R, 1.0, f, t)
        basket(m, spot, 1.0, burn=burn, t=t)
        m.uniforms["flash"], m.uniforms["burst"] = 0.42 * min(burn, 1.3), mouth + R @ V(0, 2.6, 0)
        joy = float(ease(CORE + 0.1, CORE + 0.45, t))
        pull = 0.09 * sin(8 * t) * (1 - joy)
        k = Kit(m, V(0, 0, 0))
        o, n = B + V(-1.75, 0, -2.3), B + V(3.6, 0, -1.7)
        crown = mouth + R @ (cloth(np.array(-1.3), np.array(0.62), f, t) * 1.0)
        for who, spec, p, yaw, hook, lean, nm in ((-1, mia, o, 2.45, crown, -0.12, "mia"), (1, nana, n, -2.4, spot + V(1.25, 1.3, 0.8), -0.06, "nana")):
            toward = (hook - p) * V(1, 0, 1)
            toward = toward / np.linalg.norm(toward)
            g1 = p + toward * (0.62 + pull) + V(0, 1.62, 0)
            g2 = p + toward * (0.3 + pull) + V(0, 1.4, 0)
            cheer = p + V(-0.75 * who * 0 + 0.75 * (-1 if who < 0 else 1), 2.45 + 0.1 * sin(11 * t), 0.2)
            hands = [g1, g2] if who < 0 else [g2, g1]
            free = 0 if who < 0 else 1
            hands[free] = lerp(hands[free], cheer, joy)
            pose(m, t, spec, p, yaw + 0.55 * who * joy, feet=planted(spec, p, yaw + 0.3 * who), lean=lean * (1 - joy), turn=0.2 * -who * joy, nod=-0.1 - 0.16 * joy, hands=hands,
                 expression=mood(t, [(0, "determined"), (CORE + 0.05, "surprised"), (CORE + 0.6, "joy")]), id=nm)
            keep = hands[1 - free]
            k.path([tuple(keep - toward * 0.5 - V(0, 0.55, 0)), tuple(keep), tuple(lerp(keep, hook, 0.5) - V(0, 0.12 + 0.4 * joy, 0)), tuple(hook)], 0.028, CREAM, n=7, bend=True)
        if t < 9.3:                                           # far away the showman runs after his hat
            u = t - 6.9
            s = B + V(-9.2, 0, -7.6)
            c = s + V(2.0 * u, 0, 0)
            walk(m, u, bare, s, pi / 2, 0.95, 2.1, [c + V(0.95, 1.95, -0.2), c + V(0.75, 1.75, 0.4)], nod=-0.05, turn=-0.3, expression="scared", id="showman")
            tophat(m, c + V(2.0 + 0.5 * u, 2.1 + 0.5 * abs(sin(3.2 * u)) + 0.3 * u, 0.2), roll(-3.5 * u) @ tilt(0.4))
    else:
        t0 = t - CUTS[2]
        u = float(ease(11.0, 13.4, t))
        weather(m, t, "clear")
        m.uniforms["storm"], m.uniforms["dawn"] = float(lerp(0.42, 0.16, u)), float(lerp(0.5, 0.9, u))
        o = C + V(0.9, 0.9 + 0.75 * float(ease(10.6, 15.5, t)) + 0.1 * sin(1.5 * t), 0)
        burn = 0.55 + 0.5 * float(ease(11.3, 11.6, t) * (1 - ease(12.6, 13.2, t)))
        R = roll(0.025 * sin(1.1 * t))
        envelope(m, o + V(0, MOUTH, 0), R, 1.0, 1.0, t)
        basket(m, o, 1.0, burn=burn, t=t)
        m.uniforms["flash"], m.uniforms["burst"] = 0.3, o + V(-1.0, 6.5, 6.0)
        a, b = o + V(-0.62, 0.12, -0.05), o + V(0.6, 0.12, 0.0)
        look = float(way(t, (11.0, 0.0), (12.3, 0.0), (13.1, 1.0)))
        wave = float(ease(12.9, 13.3, t) * (1 - ease(15.0, 15.5, t)))
        pose(m, t, mia, a, 0.12, feet=[(p, None) for p, *_ in planted(mia, a, 0.12)], turn=float(lerp(-0.45, 0.2, look)), nod=float(lerp(-0.12, -0.02, look)), hands=[lerp(a + V(-0.52, 1.36, 0.66), a + V(-0.85, 2.55 + 0.14 * sin(9 * t), 0.4), wave), a + V(0.42, 1.36, 0.8)],
             expression=mood(t, [(0, "surprised"), (11.9, "joy"), (14.6, "happy")]), id="mia")
        pose(m, t, nana, b, -0.12, feet=[(p, None) for p, *_ in planted(nana, b, -0.12)], turn=float(lerp(0.3, -0.42, look)), nod=float(lerp(-0.2, 0.0, look)), hands=[b + V(-0.35, 1.36, 0.8), b + V(0.45, 1.36, 0.7)],
             expression=mood(t, [(0, "smile"), (13.0, "happy")]), id="nana")
        s = PEAK + V(0, 0.42, 0)
        pose(m, t, star, s, 0.75, turn=0.15, nod=-0.22, hands=[s + V(-0.5, 1.0, 0.3), s + V(0.3, 1.0, 0.45)], expression="surprised", id="showman")
        for i in range(10):                                   # shreds of cloud drift past
            w = (0.045 * t0 + 0.618 * i) % 1
            m.air.emit(C + V(9 - 18 * w, 0.2 + 0.9 * ((3 * i) % 5), -3 - (i % 4)), 1.5, 0.3 * sin(pi * w), 2, i)


def animate(m, t):
    name = m.shot if isinstance(m.shot, str) else m.shot.name
    s = next(s for s in shots if s.name == name)
    i = shots.index(s)
    end = shots[i + 1].start - 1e-4 if i + 1 < len(shots) else 2 * LEN
    t = min(max(t, s.start), end)
    upper(m, t) if name[0] == "u" else lower(m, t - LEN)


# ---------- cameras: only the middle half of each frame is seen ----------
def keys(base, shift, *rows):
    return [(t + shift, tuple(base + V(*e)), tuple(base + V(*a)), f) for t, e, a, f in rows]


still = ((0.9, 1.9, 8.3), (0.85, 2.05, 0.0), 71)
shots = [
    Shot("u1", 0, keys(A, 0, (-0.3, (0.0, 2.0, 10.4), (-0.6, 3.3, 0), 77), (0.4, (0.0, 2.0, 10.4), (-0.6, 3.35, 0), 77), (1.6, (0.1, 2.2, 11.0), (-0.5, 4.0, 0), 80), (3.3, (0.2, 2.3, 11.3), (-0.35, 4.4, 0), 80)), light="soft", shadow=(tuple(A), 12), sd=0.2, rim=0.2),
    Shot("u2", 3.0, keys(A, 0, (2.7, (0.9, 2.3, 10.9), (-0.1, 4.5, 0), 79), (4.7, (0.9, 2.22, 10.5), (0.25, 4.3, 0), 78.5), (7.3, (0.9, 1.9, 9.2), (0.8, 3.4, 0), 75)), light="soft", shadow=(tuple(A), 12), sd=0.22, rim=0.2),
    Shot("u3", 7.0, keys(A, 0, (6.7, *still), (11.0, *still), (16.3, *still)), light="soft", shadow=(tuple(A), 12), sd=0.3, rim=0.15),
    Shot("d1", LEN, keys(B, LEN, (-0.3, (0.3, 2.0, 9.4), (0.3, 2.35, -0.4), 72), (0.3, (0.3, 2.0, 9.4), (0.3, 2.35, -0.4), 72), (1.0, (0.3, 1.95, 9.0), (0.3, 2.1, -0.4), 72), (3.3, (0.35, 1.9, 8.5), (0.3, 1.75, -0.4), 72)), light="soft", shadow=(tuple(B), 13), sd=0.18, rim=0.2),
    Shot("d2", LEN + 3.0, keys(B, LEN, (2.7, (-0.2, 2.0, 8.8), (0.3, 1.9, -0.5), 72), (4.6, (0.0, 2.05, 9.1), (0.35, 2.15, -0.7), 72.5), (7.3, (0.3, 2.1, 10.2), (0.45, 3.0, -1.4), 74)), light="soft", shadow=(tuple(B + V(0, 0, -1)), 13), sd=0.3, rim=0.2),
    Shot("d3", LEN + 7.0, keys(B, LEN, (6.7, (-1.2, 1.5, 8.0), (1.0, 3.0, -4), 80), (CORE - 0.3, (-1.1, 1.4, 9.2), (0.75, 4.1, -4), 84), (CORE + 0.6, (-1.1, 1.4, 10.6), (0.6, 5.2, -4), 86), (11.3, (-1.0, 1.4, 11.2), (0.6, 5.8, -4), 86)), light="soft", shadow=(tuple(B + V(0, 0, -3)), 15), sd=0.24, rim=0.15),
    Shot("d4", LEN + 11.0, keys(C, LEN, (10.7, (0.2, 3.2, 6.6), (0.5, 3.4, 0), 74), (11.9, (0.1, 3.3, 7.4), (0.45, 3.7, 0), 76), (13.7, (-0.4, 3.6, 16.4), (-0.5, 5.3, 0), 84), (16.3, (-0.5, 3.8, 17.6), (-0.6, 5.7, 0), 84)), light="above", shadow=(tuple(C), 15), sd=0.42, rim=0.3),
]


# ---------- light over the render ----------
WARM, SUN = (1.0, 0.76, 0.36), (1.0, 0.86, 0.55)


def shine(frame, t):
    if t < LEN:
        return
    u = t - LEN
    L = Light(frame, shots, t)
    veil = None
    if CUTS[1] <= u < CUTS[2]:
        burn = float(way(u, (CORE - 0.05, 0.0), (CORE + 0.1, 1.5), (CORE + 0.8, 0.9)))
        if burn > 0:
            p = B + V(0.7, aloft(u) + MOUTH, -4.6)
            L.glow(p + V(0, 0.2, 0), 0.8, (1.0, 0.9, 0.6), 0.7 * burn)
            L.glow(p + V(0, 3.4, 0), 4.2, WARM, 0.36 * burn)
        if 7.4 < u < 7.75:
            veil = np.array((0.72, 0.86, 1.0)) * 0.34 * float(np.exp(-9 * (u - 7.4)))
    elif u >= CUTS[2]:
        k = float(ease(11.0, 13.2, u))
        sun = C + V(-26, 9 + 5 * k, -120)
        L.glow(sun, 7.5, (1.0, 0.95, 0.76), 0.5 + 0.7 * k)
        L.glow(sun, 34, WARM, 0.22 + 0.3 * k)
        L.rays(sun, SUN, 0.42 * k, n=11, turn=0.22 * u)
        L.band(C + V(0, 0, -200), 0.05, SUN, 0.3 * k)
        L.glow(C + V(0.9, 1.6 + MOUTH, 0), 0.6, (1.0, 0.9, 0.6), 0.5)
    else:
        return
    L.done(veil)


# ---------- words on the picture ----------
TEXTS = dict(top=("YOUR PLAN", "A quick lift", "Gone when you need it most"), low=("GOD’S PLAN", "Torn apart at the start", "Every patch lifts you higher"))


def titles(frame, t):
    import cv2 as cv
    H, W = frame.shape[:2]
    q, half = W / 1080, H // 2
    gold = float(ease(CORE, CORE + 0.4, t))
    frame[half - round(4 * q):half + round(4 * q)] = np.array((74, 190, 255), "f4") * gold + 255 * (1 - gold)
    dead = round(float(ease(DROP, DROP + 0.6, t)) * 8) / 8
    pale = tuple(round(v) for v in lerp(np.array((255, 255, 255)), np.array((168, 178, 205)), dead))
    top, low = line(TEXTS["top"][0], 50 * q, (30, 32, 48, 255), (*pale, 240)), line(TEXTS["low"][0], 50 * q, (46, 28, 8, 255), (255, 206, 84, 245))
    paste(frame, top, 42 * q, 100 * q, left=True)
    paste(frame, low, 42 * q, half + 96 * q, left=True)
    # how many balloons are left
    n = alive(t)
    x, y = 42 * q + top.shape[1] + 46 * q, 96 * q
    c = (74, 90, 255) if n else (150, 140, 140)
    cv.line(frame, (round(x), round(y + 28 * q)), (round(x - 5 * q), round(y + 50 * q)), (255, 255, 255), round(4 * q), cv.LINE_AA)
    cv.ellipse(frame, (round(x), round(y)), (round(27 * q), round(32 * q)), 0, 0, 360, (38, 28, 26), -1, cv.LINE_AA)
    cv.ellipse(frame, (round(x), round(y)), (round(22 * q), round(27 * q)), 0, 0, 360, c, -1, cv.LINE_AA)
    cv.ellipse(frame, (round(x - 8 * q), round(y - 10 * q)), (round(5 * q), round(8 * q)), 25, 0, 360, (255, 255, 255), -1, cv.LINE_AA)
    hit = max((np.exp(-9 * (t - p)) for p in POPS if t >= p), default=0.0)
    paste(frame, line(f"×{n}", 56 * q, (255, 255, 255, 255) if n else (255, 96, 84, 255)), x + 78 * q, 100 * q, 1 + 0.35 * float(hit))
    for key, y in (("top", 838 * q), ("low", half + 778 * q)):
        first, last = TEXTS[key][1:]
        a = float(ease(0.15, 0.35, t) * (1 - ease(6.6, 6.9, t))) if t > 0.05 else 0.0
        if a > 0:
            paste(frame, line(first, 68 * q, (255, 255, 255, 255)), W / 2, y, 0.8 + 0.2 * float(ease(0.15, 0.4, t)), a)
        s = 11.25 if key == "top" else 11.6
        if t > s:
            fill = (196, 208, 236, 255) if key == "top" else (255, 222, 122, 255)
            paste(frame, line(last, 68 * q, fill), W / 2, y, 0.8 + 0.2 * float(ease(s, s + 0.3, t)), float(ease(s, s + 0.2, t)))


scene = Scene(length=2 * LEN, fps=30, shots=shots, world=world, animate=animate, cast=(mia, star, nana, bare), cues=(), music=0, max_cuts=len(shots))
