"""Чай із динозавром. One unbroken camera flight after a water drop; eras change while the lens is full of tea, cloud or pipe."""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, str(Path(__file__).resolve().parent))
import engine.environments as env
from engine.camera import Shot
from engine.characters import DETAIL, SOLID, _slab, _tube, measure, pose
from engine.characters.presets import hero
from engine.core import Mesh, V, ease, eye3, lathe, lerp, roll, rot, sat, smooth, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene
from models import (CLOUD, GLOW, LIQUID, PIPE, WATER, WHITE, blob, cauldron, cloud, cup, dino, facing, fat, ink, kapa, lemon, mammoth, mist, moved,
                    teapot, SHADER)

LENGTH = 51.8
CUTS = (9.58, 17.25, 33.75, 40.55, 42.3)
LIGHTS = ("noon", "dawn", "alpine", "dusk", "night", "noon")
O = [V(1000 * (i % 5), 0, 0) for i in range(6)]  # home of every era
Q = .45  # the kitchen is smaller than the wild: offsets and Kapa shrink together, so the picture does not change

# ---------- cast ----------
kid = hero.remix("Kid", head={"shape": "circle", "skin": "#f3cfa8", "hair": {"style": "bob", "color": "#26365e"}}, face={"extras": ["freckles"]},
                 clothes={"top": {"type": "hoodie", "color": "#7a5fd0", "pattern": {"band": False, "emblem": "none", "cuffs": False}},
                          "bottom": {"type": "trousers", "color": "#33405f"}, "shoes": {"type": "sneakers", "color": "#ffd23f"}}, accessories=[])
gran = hero.remix("Gran", body={"torso": .3, "thigh": .24, "shin": .23, "torsoW": 1.25}, head={"shape": "wide", "skin": "#f1d3b4", "hair": {"style": "bun", "color": "#e9e4f2"}},
                  face={"brows": "thin", "extras": ["wrinkles"]},
                  clothes={"top": {"type": "dress", "color": "#4fa58c", "pattern": {"dots": "#fff3dc", "band": False, "emblem": "none", "cuffs": False}},
                           "bottom": {"type": "none", "length": .36, "flare": .1}, "shoes": {"type": "shoes", "color": "#c9573a"}},
                  accessories=[{"type": "glasses", "color": "#7a2540"}])
cossack = hero.remix("Cossack", body={"torso": .34, "thigh": .25, "shin": .24, "torsoW": 1.4, "limbW": 1.25, "handSize": 1.2},
                     head={"shape": "egg", "skin": "#e2a877", "hair": {"style": "oseledets", "color": "#8a3b1c"}}, face={"brows": "bushy", "extras": ["moustache"]},
                     clothes={"top": {"type": "vyshyvanka", "color": "#fbf3e2", "pattern": {"panel": True, "cuffs": True, "band": False, "emblem": "none"}},
                              "bottom": {"type": "sharovary", "color": "#2f6fb0"}, "shoes": {"type": "boots", "color": "#c0392b"}},
                     accessories=[{"type": "sash", "color": "#ffb52e"}])
CAST = (kid, gran, cossack)

CUP = V(0, 1.62, .75)  # base of the cup on the table
LOW = V(0, 1.86, .24)  # base of the cup at the lips


def cup_at(t):
    """Cup base: raised for a sip, frozen by «Стій!», put down; the last seconds bring it back up for the loop."""
    down = ease(1.55, 2.5, t) - ease(50.75, 51.6, t)
    return lerp(LOW, CUP, down)


# ---------- the drop's journey, one table per era (local coordinates) ----------
def table(rows, sd=.07):
    return smooth(rows, sd)


SURF = 2.3  # tea level when the cup stands on the table
path = [
    table([(0, 0, 2.0, .75), (3.55, 0, 2.0, .75), (3.95, 0, 2.62, .8), (4.4, .1, 2.62, 1.14), (9.0, .1, 2.62, 1.14), (9.2, .02, 3.05, .95), (9.42, 0, 2.3, .8), (9.5, 0, 1.72, .35), (9.58, 0, 1.3, .08), (9.75, 0, .3, .08), (10.4, 0, -3.6, .17)], .05),
    table([(9.0, -1.0, -9.5, 0), (9.58, -1.0, -5.2, 0), (9.8, -1.0, -3.2, 0), (10.15, -1.0, -.3, 0), (10.33, -1.0, 1.5, 0), (10.5, -.7, 1.2, 0), (10.72, 1.6, .85, 0), (11.0, 2.4, 1.2, 0)], .06),
    None,  # built below
    table([(33.0, 0, 13.2, -92), (33.75, 0, 12.2, -62), (34.4, 0, 9.6, -26), (34.8, 0, 6.2, -8.5), (35.12, 0, 2.2, 0), (35.35, 0, 1.75, 0), (35.75, .1, 2.33, -.35), (39.85, .1, 2.33, -.35), (40.05, .1, 2.9, -.2), (40.3, 0, 14, 0), (40.45, 0, 26, 0), (40.55, 0, 32, 0), (40.65, 0, 35, 0), (40.8, 0, 32, 0), (41.05, .2, 20, 0), (41.45, .6, -6, 0)], .05),
    table([(39.85, .1, 32.33, -.35), (40.05, .1, 32.9, -.2), (40.3, 0, 44, 0), (40.45, 0, 56, 0), (40.55, 0, 62, 0), (40.65, 0, 65, 0), (40.8, 0, 62, 0), (41.05, .2, 50, 0), (41.45, .6, 24, 0), (41.68, 1.0, 13.05, 0), (41.8, .3, 13.9, .1), (41.95, -.9, 12.1, .1), (42.05, -1.7, 11.2, .1), (42.14, -2.7, 10.75, .1), (42.3, -4.8, 10.7, .1), (43, -14, 10.7, .1)], .05),
    table([(41.6, 6.9, 3.24, .75), (42.3, 2.2, 3.24, .75), (42.5, .4, 3.24, .75), (42.6, .02, 3.1, .75), (42.74, -.02, 2.72, .75), (42.95, 0, 2.3, .75), (43.15, 0, 1.95, .75), (43.6, 0, 1.98, .75), (43.95, .1, 2.62, 1.14), (52.5, .1, 2.62, 1.14)], .035),
]


def ice_path():
    rows = [(16.5, 0, 69, 0), (17.25, 0, 63, 0), (17.7, 0, 60, 0), (20.4, .2, 60, .3), (20.75, .3, 55, .5), (21.4, .8, 36, 2)]
    for t in np.arange(21.8, 25.3, .1):  # a snowflake's lazy spiral down to the trunk
        u = (t - 21.8) / 3.5
        r = 5.2 * (1 - u) ** 1.1
        rows.append((t, r * sin(4.4 * u + .4) + .4 * (1 - u), 4.42 + 25 * (1 - u) ** 1.55, 7.5 + r * cos(4.4 * u + .4)))
    rows += [(25.5, 0, 4.42, 7.5), (28.35, 0, 4.42, 7.5), (29.0, 0, 5.85, 6.15), (29.14, 0, 5.8, 6.4), (29.36, 0, 4.9, 11)]
    knots = [(29.8, .4, 6.2, 21), (30.4, 3.4, 4.6, 37), (30.95, -3.6, 4.2, 54), (31.5, 3.5, 3.6, 71), (32.0, .5, 2.6, 87), (32.6, -2.6, 1.9, 108), (33.1, 0, 5.6, 126), (33.45, 0, 11.6, 142), (33.75, 0, 12.2, 154), (34.6, 0, 9.4, 188)]
    return table(rows + knots, .07)


path[2] = ice_path()

# Dinosaur poses: x runs from the tail (behind) to the head at the lake.
TAIL = [(37, 1.6, 5), (31, 2.7, 3), (25.5, 4.6, 1), (20.5, 6.4, 0), (15.5, 6.9, 0), (11.5, 6.3, 0)]
DRINK = [(8.2, 6.2, 0), (5.6, 4.6, 0), (3.9, 2.4, 0), (3.0, 1.15, 0)]
PROUD = [(9.0, 9.4, 0), (8.2, 13.0, 0), (7.4, 16.0, 0), (6.0, 17.0, 0)]
PEEK = [(9.6, 9.6, .8), (10.2, 13.0, 2.4), (12.2, 14.8, 4.6), (15.2, 14.4, 6.4)]
RADII = [.12, .55, 1.25, 2.1, 2.35, 1.6, 1.15, .95, .85, .9]


def dino_pose(t):
    a, b = ease(10.85, 11.55, t), ease(11.9, 12.7, t)
    neck = lerp(lerp(np.array(DRINK, float), np.array(PROUD, float), a), np.array(PEEK, float), b)
    dip = 1 - ease(9.9, 10.4, t)
    neck[2:] += dip * np.array([[.6, 1.0, 0], [.8, 1.7, 0]])
    s = np.vstack((np.array(TAIL, float), neck))
    s[:3, 2] += np.array([1.6, .9, .3]) * sin(1.7 * t)
    return s


def lump_at(t):
    """Index of the swallowed drop along the spine, head (9) to tail base (2.6)."""
    return float(np.interp(t, [10.75, 11.2, 11.75, 12.15, 12.6, 13.1], [9.0, 8.1, 6.6, 5.0, 3.7, 2.7]))


def lump_pos(t):
    s = dino_pose(t)
    return np.array(CubicSpline(np.arange(10), s)(lump_at(t)))


PUDDLE = V(25.6, .32, 7.6)


def after_dino():
    rows = [(13.0, 25.4, .1, 6.4), (13.45, 25.4, .1, 6.4), (13.62, 25.5, 1.4, 7.2), (13.82, *PUDDLE), (14.85, *PUDDLE), (15.15, 25.6, 1.5, 7.6)]
    for t in np.arange(15.4, 16.9, .1):
        u = (t - 15.15) / 1.75
        rows.append((t, 25.6 + 2.4 * sin(5 * u), 1.5 + 44 * u ** 1.45, 7.6 + 2.4 * cos(5 * u) - 2.4))
    rows += [(17.0, 23.4, 50, 6), (17.25, 23.4, 57, 6), (18, 23.4, 78, 6)]
    return table(rows, .06)


path_after = after_dino()


def seg_of(t):
    return sum(t >= c for c in CUTS)


def D(t, k=None):
    k = seg_of(t) if k is None else k
    if k == 1:
        if t > 13.0:
            return path_after(t) + O[1]
        if t > 10.85:
            return lerp(path[1](t), lump_pos(t), ease(10.85, 11.0, t)) + O[1]
    return path[k](t) + O[k]


# ---------- camera ----------
# Around each hidden cut the lens is tied to Kapa by one shared track: (time, offset, aim offset, fov, bank), in wild units.
SHARED = {
    0: [(9.42, (0, 3.0, 1.9), (0, 0, 0), 52, 6), (9.5, (0, 2.6, 1.6), (0, 0, 0), 54, 9), (9.58, (0, 2.3, 1.4), (0, 0, 0), 56, 12), (9.75, (.2, 2.1, 1.7), (0, 0, 0), 58, 16), (9.95, (.8, 1.4, 2.6), (0, .1, 0), 60, 10), (10.1, (1.2, .3, 3.6), (0, .1, 0), 62, 2)],
    1: [(16.95, (1.9, -1.0, 3.2), (0, .1, 0), 60, -8), (17.1, (1.5, -.7, 3.1), (0, .1, 0), 58, -5), (17.25, (1.0, -.3, 3.0), (0, .1, 0), 56, -2), (17.45, (.4, .1, 2.9), (0, .1, 0), 55, 0), (17.6, (.1, .2, 2.9), (0, .1, 0), 55, 0)],
    2: [(33.45, (1.2, .8, -3.6), (0, .1, .8), 66, 6), (33.6, (.8, .8, -3.5), (0, .1, .8), 65, 3), (33.75, (.3, .8, -3.5), (0, .1, .8), 64, 0), (33.9, (-.4, .8, -3.6), (0, .1, .8), 64, -3), (34.1, (-1.1, .9, -3.9), (0, .1, .8), 64, -5)],
    3: [(40.3, (.7, -2.4, -2.6), (0, .3, 0), 62, 10), (40.42, (.6, -1.7, -2.7), (0, .2, 0), 61, 16), (40.55, (.6, -.6, -2.8), (0, .5, 0), 60, 18), (40.68, (.6, .8, -2.7), (0, .8, 0), 60, 14), (40.85, (.5, 2.3, -2.2), (0, .0, 0), 62, 8)],
    4: [(42.12, (2.9, 1.6, .2), (-1, 0, 0), 64, 8), (42.2, (2.7, .7, .1), (-1, 0, 0), 66, 12), (42.3, (2.5, .2, 0), (-1, 0, 0), 68, 16), (42.4, (2.4, .12, 0), (-1, 0, 0), 68, 10), (42.5, (2.3, .1, 0), (-1, 0, 0), 68, 4)],
}


def shared(cut_i, seg):
    a = np.array([[t, *p, *q, f, b] for t, p, q, f, b in SHARED[cut_i]], float)
    f = PchipInterpolator(a[:, 0], a[:, 1:])
    size = Q if seg in (0, 5) else 1
    out = []
    for t in np.arange(a[0, 0], a[-1, 0] + 1e-6, .03):
        r = f(t)
        o = D(t, seg)
        out.append((t, o + size * r[:3], o + size * r[3:6], r[6], r[7]))
    return out


def rel(t, off, aim=(0, 0, 0), fov=55, bank=0, seg=None, size=1):
    o = D(t, seg)
    return t, o + size * V(*off), o + size * V(*aim), fov, bank


def flat(rows):
    out = []
    for r in rows:
        out += r if isinstance(r, list) else [r]
    return sorted(out, key=lambda r: r[0])


def w1(x, y, z):
    return O[1] + V(x, y, z)


def w2(x, y, z):
    return O[2] + V(x, y, z)


def w3(x, y, z):
    return O[3] + V(x, y, z)


LOOP = (V(1.05, 3.0, 3.1), V(0, 2.72, .1), 46, 3)  # first and last picture
keys = [None] * 6
keys[0] = flat([
    (-.25, V(1.0, 3.02, 3.25), V(.05, 2.75, .1), 46, 2), (0, *LOOP), (.35, V(1.5, 2.7, 1.9), V(0, 2.7, .2), 52, 8), (.8, V(2.6, 2.6, 1.0), V(0, 2.6, .15), 50, 3),
    (1.35, V(2.3, 3.1, 2.9), V(0, 2.5, .3), 50, -5), (1.95, V(.4, 3.3, 4.3), V(0, 2.45, .3), 50, -5), (2.55, V(-1.9, 3.6, 3.6), V(0, 2.4, .4), 50, 0),
    (3.05, V(-1.7, 4.2, 2.3), V(0, 2.4, .7), 50, 6), (3.5, V(-.6, 4.15, 1.75), V(0, 2.3, .75), 50, 9), (3.95, V(.35, 3.45, 2.15), V(0, 2.45, .8), 48, 4), (4.5, V(.95, 2.95, 2.4), V(.08, 2.62, 1.05), 44, 0),
    (5.2, V(1.35, 2.65, 1.95), V(.08, 2.62, 1.1), 42, -3), (6.0, V(.6, 2.55, 2.55), V(.08, 2.66, 1.1), 42, -2), (6.8, V(-.75, 2.62, 2.45), V(.08, 2.66, 1.1), 42, 2),
    (7.5, V(-1.25, 2.85, 2.05), V(.1, 2.7, 1.1), 44, 5), (8.2, V(-.6, 2.95, 2.55), V(.1, 2.72, 1.1), 46, 2), (8.8, V(.1, 3.35, 2.45), V(.08, 2.65, 1.05), 48, 0), (9.15, V(.12, 3.9, 2.0), V(.03, 2.7, .95), 50, 2), shared(0, 0)])
keys[1] = flat([
    shared(0, 1),
    (10.3, w1(-1.6, 2.6, 6.2), w1(-.4, .8, 0), 62, 0), (10.55, w1(-2.6, 3.6, 7.6), w1(.7, .8, 0), 60, -5), (10.8, w1(-2.0, 4.6, 8.2), w1(2.2, 2.0, 0), 60, -8),
    *[rel(t, off, aim, fov, bank) for t, off, aim, fov, bank in (
        (11.2, (-5.5, .6, 8.5), (.5, 0, 0), 60, -6), (11.6, (-3.4, 1.2, 8.8), (1.0, -.4, 0), 60, 4), (12.0, (.6, 2.4, 9.0), (1.0, -.2, 0), 60, 9), (12.4, (3.8, 4.2, 9.0), (.4, .2, 0), 61, 6))],
    (12.8, w1(30.5, 10.5, 12.5), w1(20.5, 8.4, 3), 62, 2), (13.1, w1(32.0, 9.0, 14.5), w1(17.6, 9.2, 4), 62, -2), (13.45, w1(31.3, 5.0, 14.4), w1(23, 4.2, 6), 60, -5), (13.8, w1(28.9, 1.7, 11.8), w1(25.4, .2, 7.5), 54, -4),
    (14.2, w1(27.2, .95, 10.4), w1(25.6, .4, 7.6), 48, 0), (14.7, w1(25.0, .75, 10.6), w1(25.6, .25, 7.6), 50, 4),
    *[rel(t, off, aim, fov, bank) for t, off, aim, fov, bank in (
        (15.1, (-1.9, -.5, 3.1), (0, .0, 0), 56, 6), (15.5, (-3.6, -.9, 1.4), (0, .3, 0), 60, 9), (15.9, (-4.0, .9, -1.2), (0, 0, 0), 62, 9), (16.25, (-3.6, 2.4, 1.0), (0, -.3, 0), 64, 4), (16.6, (-1.0, 1.2, 3.8), (0, 0, 0), 62, -4))],
    shared(1, 1)])
keys[2] = flat([
    shared(1, 2),
    *[rel(t, off, aim, fov, bank) for t, off, aim, fov, bank in (
        (18.1, (-1.9, .5, 3.6), (0, .1, 0), 58, 4), (18.8, (-2.9, 1.0, 1.7), (.1, 0, 0), 60, 7), (19.5, (-.4, 1.3, 3.5), (0, .1, 0), 60, -2), (20.1, (1.6, .8, 3.0), (0, 0, 0), 60, -6),
        (20.5, (1.0, 2.4, 2.2), (0, -.2, 0), 62, 0), (20.8, (.3, 2.9, 1.9), (0, -.6, 0), 66, 8), (21.15, (-1.4, 3.6, 3.6), (0, -.9, 0), 68, 10), (21.45, (-3.6, 2.6, 4.3), (0, -.7, 0), 67, 7), (21.8, (-5.4, 2.0, 2.0), (0, -.5, 0), 65, 0),
        (22.2, (-4.8, 1.6, -3.0), (0, -.3, 0), 60, -6), (22.8, (-.4, .8, -4.4), (0, .1, 0), 54, -5), (23.4, (2.6, .2, -2.0), (0, .1, 0), 50, 0), (24.0, (2.4, .9, 2.4), (0, 0, 0), 52, 5), (24.6, (-.6, 1.9, 4.4), (0, -.7, -.8), 56, 3))],
    (25.1, w2(-3.2, 6.4, 15.4), w2(0, 5.0, 6.4), 54, -2), (25.6, w2(-3.9, 5.2, 14.2), w2(0, 4.6, 6.8), 52, -4), (26.3, w2(-2.2, 4.8, 13.0), w2(0, 4.5, 7.0), 48, 0), (27.0, w2(1.0, 4.8, 12.3), w2(0, 4.6, 6.8), 46, 3),
    (27.7, w2(3.0, 5.4, 12.3), w2(0, 4.4, 6.6), 48, 3), (28.35, w2(1.7, 5.7, 13.0), w2(0, 4.7, 5.8), 50, -3), (28.95, w2(.3, 5.5, 14.4), w2(0, 5.3, 5.4), 54, -6), (29.15, w2(.2, 5.4, 15.2), w2(0, 5.3, 6.0), 60, -4),
    *[rel(t, off, aim, fov, bank) for t, off, aim, fov, bank in (
        (29.4, (.8, .7, 6.4), (0, .1, 0), 68, 3), (29.75, (3.6, 1.2, 4.4), (0, .1, 0), 68, 12), (30.15, (3.8, 1.5, -.6), (0, -.1, .5), 68, 10), (30.6, (.7, 1.5, -4.6), (0, -.5, 1.3), 70, -12), (31.05, (-.6, 1.2, -4.4), (0, -.5, 1.4), 71, 14), (31.5, (.6, 1.2, -4.2), (0, -.5, 1.4), 71, -12),
        (32.0, (2.9, 1.6, -3.0), (0, -.4, .8), 69, 5), (32.4, (4.2, 1.0, -.4), (0, -.3, .3), 66, 9), (32.8, (4.0, .8, .4), (0, -.2, 0), 64, 6), (33.15, (2.9, .7, -1.8), (0, -.1, .3), 65, 6))],
    shared(2, 2)])
keys[3] = flat([
    shared(2, 3),
    rel(34.45, (-1.6, 1.4, -5.0), (0, -.2, 1.5), 62, -3), (34.85, w3(-1.4, 6.0, -12.5), w3(0, 3.0, 0), 58, 0), (35.2, w3(-1.0, 4.4, -7.0), w3(0, 2.6, .3), 56, 4), (35.6, w3(.5, 3.7, -4.6), w3(.1, 2.4, -.2), 52, 5),
    (36.2, w3(1.6, 3.15, -3.4), w3(.1, 2.45, -.25), 46, 0), (36.9, w3(-.3, 3.1, -3.5), w3(.1, 2.4, 0), 48, -4), (37.5, w3(-2.4, 3.35, -3.9), w3(-.35, 2.45, .5), 50, -3), (38.2, w3(-1.4, 3.5, -3.6), w3(-.15, 2.45, .8), 50, 2),
    (38.9, w3(1.1, 3.4, -3.9), w3(.05, 2.4, .8), 50, 4), (39.5, w3(1.9, 3.9, -4.3), w3(.05, 2.4, .4), 50, 0), (39.9, w3(.9, 3.3, -3.4), w3(.1, 2.0, -.2), 54, -3), rel(40.13, (.8, -1.2, -3.0), (0, -1.2, 0), 60, 2), shared(3, 3)])
keys[4] = flat([
    shared(3, 4),
    *[rel(t, off, aim, fov, bank, 4) for t, off, aim, fov, bank in (
        (41.05, (.9, 3.8, -2.4), (0, -.8, 0), 68, 0), (41.3, (2.6, 3.6, -3.0), (0, -.8, 0), 70, -8), (41.52, (4.0, 3.0, -2.6), (-.2, -.5, 0), 68, -6), (41.72, (4.0, 2.4, -1.5), (-.3, -.2, 0), 64, 2), (41.95, (3.4, 2.2, -.4), (-.6, -.1, 0), 62, 6))],
    shared(4, 4)])


def around(t, a, r, h, aim, fov, bank=0):
    return t, V(r * sin(a), h, .5 + r * cos(a)), V(*aim), fov, bank


keys[5] = flat([
    shared(4, 5),
    (42.6, V(.9, 3.25, .76), V(-.1, 3.12, .7), 66, 1), (42.7, V(.35, 3.28, .85), V(-.25, 2.95, .55), 67, -1), (42.8, V(.02, 3.38, 1.15), V(-.12, 2.75, .6), 66, -3), (42.95, V(-.2, 3.5, 1.75), V(-.02, 2.5, .68), 60, -5), (43.15, V(-.3, 3.5, 2.4), V(0, 2.4, .78), 54, -4), (43.45, V(.2, 3.25, 2.9), V(0, 2.4, .85), 50, -1), (43.9, V(.7, 2.95, 2.9), V(.05, 2.55, .95), 46, 0),
    *[around(44.6 + 3.2 * u, .25 + 2 * pi * u, 3.0 + 1.0 * sin(pi * u), 3.0 + 1.75 * sin(pi * u), (0, 2.75 - .15 * sin(pi * u), .7), 48 + 4 * sin(pi * u), 5 * sin(2 * pi * u)) for u in np.linspace(0, 1, 11)],
    (48.3, V(1.15, 2.95, 2.55), V(.08, 2.62, 1.05), 42, 0), (48.9, V(.5, 2.9, 2.5), V(.1, 2.68, 1.05), 42, 2), (49.35, V(-.2, 3.0, 3.1), V(.2, 2.8, .4), 46, 0), (49.75, V(-1.0, 3.2, 3.5), V(1.6, 3.5, -4.2), 48, -5), (50.4, V(-.4, 3.25, 2.3), V(1.9, 3.7, -4.4), 45, -2),
    (51.0, V(.5, 3.2, 3.2), V(.7, 3.2, -1), 47, 0), (51.55, V(1.0, 3.02, 3.25), V(.05, 2.75, .1), 46, 2), (51.8, *LOOP), (52.15, V(1.5, 2.7, 1.9), V(0, 2.7, .2), 52, 8)])

NAMES = ("tea", "dinosaur", "snowflake", "stew", "rain", "home")
SD = (.11, .11, .12, .09, .09, .11)
FAST = [((0, .9), (9.2, 9.75)), ((9.75, 11.0), (12.4, 13.6), (15.2, 17.25)), ((20.4, 21.6),), ((33.75, 35.3), (40.0, 40.55)), (), ((42.3, 43.1), (49.4, 49.9))]
RUSH = [(), (), ((29.1, 33.75),), (), ((40.55, 42.3),), ()]
CENTRES = [(V(0, 0, 0), 9), (V(17, 0, 3), 46), (V(0, 0, 70), 120), (V(0, 0, -20), 60), (V(0, 0, 0), 60), (V(0, 0, 0), 9)]
starts = (0, *CUTS)
shots = []
for i in range(6):
    c, size = CENTRES[i]
    k = keys[i]
    if i == 2:
        c, size = V(0, 0, 60), 100
    shots.append(Shot(NAMES[i], starts[i], k, LIGHTS[i], (tuple(O[i] + c), size), SD[i], fast=FAST[i], rush=RUSH[i]))


def light_mix(t):
    """Sun, dawn and storm ease through each hidden cut instead of jumping."""
    for i, c in enumerate(CUTS):
        h = .1 if i == 4 else .16
        if abs(t - c) < h:
            a, b = SUNS[LIGHTS[i]], SUNS[LIGHTS[i + 1]]
            u = ease(c - h, c + h, t)
            return dict(light=unit(lerp(V(*a[0]), V(*b[0]), u) + V(0, 1e-3, 0)), dawn=lerp(a[1], b[1], u), storm=lerp(a[2], b[2], u))
    return {}


VEILS = ((16.8, 17.0, 17.32, 17.72), (20.36, 20.56, 20.7, 21.1), (33.22, 33.5, 33.86, 34.3), (40.2, 40.4, 40.8, 41.22))


def veil(t):
    """Mist that swallows the world round Kapa at the three cloud cuts (and as she drops out of the cloud at 20.6 s), then gives back another place."""
    return max(ease(a, b, t) * (1 - ease(c, d, t)) for a, b, c, d in VEILS)


# ---------- worlds ----------
def ground2(x, z):
    """Ice valley: snow field, forest corridor, river canyon, spring meadow."""
    side = np.maximum(np.abs(x) - 9, 0)
    gorge = np.clip((z - 80) / 6, 0, 1) * np.clip((122 - z) / 8, 0, 1)
    return .22 * side + 1.1 * np.minimum(side, 9) * gorge - 2.2 * gorge * np.clip((6 - np.abs(x)) / 2.5, 0, 1) + .3 * np.sin(x * .4) * np.sin(z * .3) * np.clip(side, 0, 1)


def patch(m, o, x, z, height):
    x, z = np.meshgrid(x, z)
    q = np.stack((x + o[0], np.broadcast_to(height(x, z), x.shape), z + o[2]), 2)
    from engine.core import normals
    m.add(q, 20, n=-normals(q, False))


def ridge(m, o, rng, n, r, h, w=30):
    for i in range(n):
        a = i / n * 2 * pi + .2
        q = lathe([1, .82, .55, .3, .12, .01], [0, .18, .42, .68, .87, 1], 15)
        q[:, :, [0, 2]] *= (1 + rng.uniform(-.16, .16, (6, 15)))[:, :, None]
        q[:, -1] = q[:, 0]
        m.add(q * V(w, rng.uniform(*h), w) + o + V(r * sin(a), -1, r * cos(a)), 21, rng.uniform(.3, .7), uv=q)


def fern(m, o, s, seed, c="#3f9a5a"):
    r = np.random.default_rng(seed)
    for j in range(9):
        a = j * .7 + r.uniform(0, .3)
        L = s * r.uniform(.8, 1.2)
        d = V(cos(a), 0, sin(a))
        _tube(m, [o, o + d * .45 * L + up * .75 * L, o + d * 1.0 * L + up * .55 * L, o + d * 1.3 * L + up * .15 * L], [.05 * s, .15 * s, .13 * s, .01], SOLID, ink(c if j % 2 else "#59b866"), n=9, flat=.4)


def palm(m, o, h, seed):
    r = np.random.default_rng(seed)
    lean = V(r.uniform(-.2, .2), 0, r.uniform(-.2, .2)) * h
    top = o + up * h + lean
    fat(m, [o - up * .3, o + up * .5 * h + .3 * lean, top], [.5, .34, .28], "#a8643f", .06, 13)
    for j in range(9):
        a = j * 2 * pi / 9 + r.uniform(0, .3)
        d = V(cos(a), 0, sin(a))
        _tube(m, [top, top + d * .22 * h + up * .12 * h, top + d * .42 * h - up * .08 * h], [.1, .42, .02], SOLID, ink("#2f9d6a" if j % 2 else "#48b87a"), n=9, flat=.3)


def world(m):
    rng = np.random.default_rng(5)
    r = rng.uniform
    kitchen(m)
    # --- Mesozoic lake ---
    o = O[1]
    patch(m, o, np.linspace(-90, 110, 110), np.linspace(-100, 100, 110), lambda x, z: -16 * np.exp(-((x + 3) ** 2 + z ** 2) / 48) - 1.5 * np.exp(-((x + 6) ** 2 + z ** 2) / 150) + .13 * np.maximum(np.hypot(x - 14, z) - 34, 0) + .12 * np.sin(x * .5) * np.sin(z * .4))
    m.shape(o + V(-6, -.05, 0), [.01, 6, 12.6], [0, 0, 0], WATER, n=49)
    ridge(m, o + V(10, 0, 0), rng, 13, 88, (22, 44))
    for x, z, h, w in ((-46, -52, 40, 34), (52, -66, 33, 28)):  # volcanoes
        q = lathe([1, .7, .42, .24, .2, .14], [0, .3, .62, .97, 1, .9], 21)
        m.add(q * V(w, h, w) + o + V(x, 0, z), 21, .4, uv=q)
        m.ball(o + V(x, h * .93, z), (w * .2, 1.2, w * .2), GLOW, n=17, m=9)
    for i in range(34):
        a = r(0, 2 * pi)
        R = r(20, 58)
        x, z = 12 + R * cos(a), R * sin(a) - 3
        if z > 6 and 10 < x < 42 or np.hypot(x + 6, z) < 15 or abs(z) < 9 and x > 0 and x < 42:
            continue
        palm(m, o + V(x, .1, z), r(7, 13), i)
    for i, (x, z, s) in enumerate(((21.6, 7.6, 1.6), (22.6, 5.0, 2.5), (28.4, 3.6, 1.7), (31.5, 3.8, 1.8), (-3, -13, 2.2), (4, -13, 2.4), (9, 11, 1.8), (-15, 11, 2.0), (3.5, 12.6, 1.4), (33, 9, 2.2), (17, 10, 1.3))):
        fern(m, o + V(x, 0, z), s, i)
    m.shape(o + V(25.6, .13, 7.7), [.01, .8, 1.25], [0, 0, -.02], WATER, n=29)
    # --- Ice age valley, forest, canyon and thaw ---
    o = O[2]
    patch(m, o, np.r_[np.linspace(-110, -20, 30, endpoint=False), np.linspace(-20, 20, 61), np.linspace(23, 110, 30)], np.linspace(-90, 215, 260), ground2)
    ridge(m, o + V(0, 0, 40), rng, 20, 150, (45, 80), 48)
    tt = np.linspace(20.5, 34, 700)
    eyes = np.array([[np.interp(t, [k[0] for k in keys[2]], [k[1][a] - o[a] for k in keys[2]]) for a in range(3)] for t in tt])
    for i in range(250):
        z = r(14, 80) if i < 150 else r(-60, 14)
        x = r(3.2, 26) * (-1) ** i if i < 150 else r(14, 60) * (-1) ** i
        px = path[2](np.interp(z, path[2](np.linspace(29.4, 33.7, 200))[:, 2], np.linspace(29.4, 33.7, 200)))[0] if i < 150 else 0
        if abs(x - px) < 3.6:
            x = px + 3.9 * np.sign(x - px)
        h = r(6, 12)
        if np.hypot(eyes[:, 0] - x, eyes[:, 2] - z).min() > .26 * h + .7:  # never fly the lens through a tree
            env.pine(m, o + V(x, float(ground2(x, z)) - .1, z), h, i)
    for i in range(60):
        z = r(124, 200)
        x = r(8, 45) * (-1) ** i
        env.pine(m, o + V(x, float(ground2(x, z)) - .1, z), r(4, 9), i)
    q = np.stack(np.meshgrid(np.linspace(-6.6, 6.6, 9), np.linspace(79, 124, 30)), 2)
    q = np.stack((q[:, :, 0] + o[0], np.full(q.shape[:2], -.35), q[:, :, 1]), 2)
    m.add(q, WATER, n=np.broadcast_to(up, q.shape))
    for i in range(44):  # canyon rocks and floes
        z = r(80, 121)
        s = r(.7, 2.4)
        x = r(6.8, 9.5) * (-1) ** i
        m.ball(o + V(x, .2, z), (s, 1.3 * s, s), 25, 0, rot(i), 10, 7)
        if i % 3 == 0:
            m.box(o + V(r(-4.6, 4.6), -.3, z), (r(.8, 1.8), .22, r(.8, 1.8)), 24, 0, rot(i))
    for i, (x, z, s) in enumerate(((-7, 3, 1.6), (8, -3, 2.0), (-10, -8, 2.4), (9, 9, 1.4))):
        env.bank(m, o + V(x, 0, z), (1.7 * s, .6 * s, 1.2 * s))
    # --- Steppe ---
    o = O[3]
    patch(m, o, np.linspace(-120, 120, 110), np.linspace(-130, 110, 110), lambda x, z: .07 * np.maximum(np.hypot(x, z) - 16, 0) * (1 + .5 * np.sin(x * .11) * np.sin(z * .09)))
    for x, z, s in ((-17, 26, 1.3), (24, 36, 1.0)):  # windmills
        b = o + V(x, .6, z)
        fat(m, [b, b + up * 4 * s, b + up * 7.4 * s], [2.5 * s, 2.0 * s, 1.5 * s], "#f3e6cd", .09, 17)
        m.shape(b + up * 7.2 * s, [1.9 * s, 1.0 * s, .02], [0, 1.4 * s, 2.3 * s], SOLID, ink("#8a4b30"), n=17)
        for j in range(4):
            A = roll(j * pi / 2 + .5)
            c = b + V(0, 7.6 * s, -1.9 * s)
            m.rod(c, c + A @ V(0, 5.2 * s, 0), .1 * s, SOLID, ink("#6b3f28"), 7)
            m.box(c + A @ V(.5 * s, 3.4 * s, 0), (.95 * s, 3.4 * s, .05), SOLID, ink("#ffe9c4"), A)
    for i in range(70):
        a, R = r(0, 2 * pi), r(4.5, 34)
        x, z = R * sin(a), R * cos(a)
        b = o + V(x, .07 * max(R - 16, 0), z)
        if abs(x) < 3 and z < 0:
            continue
        if i % 3 == 0:  # sunflowers
            h = r(1.5, 2.5)
            m.rod(b, b + up * h, .05, SOLID, ink("#4f8a3f"), 7)
            m.ball(b + up * h + V(0, .05, -.12), (.42, .42, .1), SOLID, ink("#ffc62e"), tilt(-.2), 13, 9)
            m.ball(b + up * h + V(0, .05, -.22), (.2, .2, .08), SOLID, ink("#5a3020"), tilt(-.2), 11, 8)
        else:
            for j in range(4):
                _tube(m, [b + V(.1 * j, 0, 0), b + V(.1 * j + .15 * (j - 1.5), .7, .1), b + V(.1 * j + .4 * (j - 1.5), 1.1, .1)], [.05, .05, .01], SOLID, ink("#e9b04a" if j % 2 else "#c98f3a"), n=6)
    for x, z in ((3.6, 1.3), (-3.6, 1.6)):
        m.rod(o + V(x - .8, .35, z), o + V(x + .8, .35, z + .4), .36, SOLID, ink("#7a4a2c"), 13)
    # --- City at night ---
    o = O[4]
    patch(m, o, np.linspace(-90, 90, 40), np.linspace(-90, 90, 40), lambda x, z: 0 * x)
    pal = ("#58628f", "#7a5a86", "#4f7a92", "#8a6472", "#5d6fa8")
    for i in range(78):
        a, R = i * 2.39996, 10 + 5.6 * np.sqrt(i) + r(0, 2)
        x, z = R * cos(a), R * sin(a)
        w, d, h = r(5, 8), r(5, 8), r(8, 15) + 9 * (R > 32)
        m.box(o + V(x, h / 2, z), (w, h, d), SOLID, ink(pal[i % 5]))
        m.box(o + V(x, h + .15, z), (w + .5, .4, d + .5), SOLID, ink("#333a5c"))
        for y in np.arange(1.6, h - 1, 2.1):
            for j in (-1, 0, 1):
                for sx, sz, W, wx, wz in ((0, 1, d, 1, 0), (0, -1, d, 1, 0), (1, 0, w, 0, 1), (-1, 0, w, 0, 1)):
                    lit = r() > .38
                    m.box(o + V(x + sx * W / 2 + wx * j * w * .3, y, z + sz * W / 2 + wz * j * d * .3), (.06 + wx * 1.0, 1.15, .06 + wz * 1.0), 46 if lit else SOLID, 0 if lit else ink("#2b3358"))
    # Our house: tiled gable, gutter and the pipe.
    m.box(o + V(2.0, 5.2, 0), (6.4, 10.4, 7), SOLID, ink("#e9c9a4"))
    for side in (-1, 1):
        R = roll(-side * .62)
        for j in range(12):
            for u in range(8):
                p = V(2.0 + side * (.25 + u * .5) * cos(.62), 12.75 - (.25 + u * .5) * sin(.62), -3.6 + j * .66)
                m.ball(o + p, (.33, .1, .36), SOLID, ink("#d9573f" if (u + j) % 2 else "#c24a38"), R, 11, 7)
    m.box(o + V(2.0, 11.0, 0), (1.6, 1.8, 6.8), SOLID, ink("#e9c9a4"))
    for side in (-1, 1):
        m.box(o + V(2.0 + side * 1.72, 11.42, 0), (4.3, .12, 7.5), SOLID, ink("#8a3326"), roll(-side * .62))
    for y in (3.0, 6.2, 9.0):
        for z in (-2.1, 0, 2.1):
            m.box(o + V(5.22, y, z), (.08, 1.5, 1.1), 46)
            m.box(o + V(2 + z, y, 3.52), (1.1, 1.5, .08), 46)
    a = np.linspace(0, 2 * pi, 33)
    mouth, tail = V(-2.25, 11.15, .1), V(-26, 10.7, .1)
    q = np.stack([np.stack((np.full(33, x), y + rr * np.cos(a), .1 + rr * np.sin(a)), 1) for x, y, rr in ((-1.7, 11.35, 1.35), (-2.5, 10.95, 1.0), (-3.0, 10.75, .9), (-9, 10.7, .9), (-26, 10.7, .9))])
    m.add(q + o, PIPE)
    m.add(q + o + unit(q - np.stack([np.stack((q[j, :, 0], np.full(33, y), np.full(33, .1)), 1) for j, y in enumerate((11.35, 10.95, 10.75, 10.7, 10.7))])) * .07, 88)
    for x in np.arange(-3.4, -20, -.62):
        b = np.linspace(0, 2 * pi, 9)
        tor = np.stack([np.stack((x + .07 * np.sin(b), 10.7 + (.88 + .05 * np.cos(b)) * cos(g), .1 + (.88 + .05 * np.cos(b)) * sin(g)), 1) for g in np.linspace(0, 2 * pi, 25)], 1)
        m.add(tor + o, 88)


def kitchen(m):
    s = lambda p, size, c, R=eye3: m.box(V(*p), size, SOLID, ink(c), R)
    s((0, -.1, 0), (13, .2, 12.4), "#c98f62")
    for i in range(-6, 7):
        for j in range(-6, 6):
            if (i + j) % 2:
                s((i, .005, j + .5), (.98, .02, .98), "#f0d9b8")
    wall = "#7fc3b8"
    # Back wall with a real window hole: x 0.4..3.6, y 2.4..5.2.
    s((-3.05, 4.9, -4.4), (6.9, 10, .2), wall), s((5.05, 4.9, -4.4), (2.9, 10, .2), wall), s((2, 1.15, -4.4), (3.2, 2.5, .2), wall), s((2, 7.55, -4.4), (3.2, 4.7, .2), wall)
    for y in (2.4, 5.2):
        s((2, y, -4.3), (3.6, .2, .4), "#fff6e4")
    for x in (.4, 3.6):
        s((x, 3.8, -4.3), (.2, 3.0, .4), "#fff6e4")
    for d in (-1, 1):
        for j in range(4):
            _tube(m, [V(2 + d * (1.45 + .17 * j), 5.5, -4.05), V(2 + d * (1.5 + .17 * j), 4, -4.0 + .06 * (j % 2)), V(2 + d * (1.62 + .19 * j), 2.5, -4.05)], [.13, .12, .15], SOLID, ink("#ffd86b" if j % 2 else "#ffc94a"), n=9)
    m.rod(V(-.2, 5.6, -4.0), V(4.2, 5.6, -4.0), .06, SOLID, ink("#7a4a2c"), 9)
    s((-6.5, 4.9, 0), (.2, 10, 12.4), "#74b8ae"), s((6.5, 3.4, 0), (.2, 7, 12.4), "#74b8ae"), s((0, 3.4, 6.2), (13, 7, .2), wall)
    for p, size in (((0, .35, -4.25), (13, .7, .12)), ((0, .35, 6.05), (13, .7, .12)), ((-6.35, .35, 0), (.12, .7, 12.4)), ((6.35, .35, 0), (.12, .7, 12.4))):
        s(p, size, "#fff6e4")
    # Dresser with plates, wall clock, door, pictures.
    s((-3.4, 1.15, -3.7), (3.4, 2.3, 1.2), "#e9824f"), s((-3.4, 2.36, -3.7), (3.6, .16, 1.35), "#fff0d2")
    for x in (-4.2, -2.6):
        s((x, 1.2, -3.08), (1.4, 1.8, .06), "#f3a06a")
        m.ball(V(x + .5, 1.3, -3.0), .07, SOLID, ink("#5a3020"))
    for y in (3.7, 4.9):
        s((-3.4, y, -4.05), (3.2, .1, .6), "#a8643f")
        for j in range(4):
            m.ball(V(-4.5 + j * .75, y + .36, -4.0), (.32, .32, .07), SOLID, ink(("#ff6b57", "#ffd23f", "#fffaf0", "#7a5fd0")[(j + int(y)) % 4]), n=17, m=11)
    m.ball(V(-1.0, 5.2, -4.25), (.55, .55, .08), SOLID, ink("#fffaf0"), n=25, m=13)
    m.rod(V(-1, 5.2, -4.14), V(-1, 5.56, -4.14), .03, SOLID, ink("#26365e"), 7), m.rod(V(-1, 5.2, -4.14), V(-.76, 5.1, -4.14), .035, SOLID, ink("#26365e"), 7)
    s((-3, 2.2, 6.06), (2.3, 4.4, .12), "#e9824f"), m.ball(V(-2.2, 2.2, 5.9), .12, SOLID, ink("#ffd23f"))
    for x, y, z, c, side in ((2.6, 3.9, 6.05, "#ffd23f", 0), (-6.35, 4.0, 1.4, "#ff8d5c", 1), (6.35, 4.0, 1.2, "#7a5fd0", 1), (6.35, 3.9, -2.2, "#ff6b57", 1)):
        A = rot(pi / 2 if side else 0)
        s((x, y, z), (1.9, 1.5, .1), "#7a4a2c", A), s((x, y, z), (1.65, 1.25, .16), c, A)
        for j in range(3):
            m.ball(V(x, y, z) + A @ V(-.45 + .45 * j, -.1 + .18 * (j % 2), 0), (.24, .3, .12), SOLID, ink("#fff6e4"), A, 13, 9)
    s((-6.2, 1.2, 3), (.6, .12, 3), "#a8643f")
    # Table with a cloth, biscuits and a bowl.
    m.shape(V(0, 0, .9), [.1, .5, .35, .18, .18, .4], [0, 0, .12, .3, 1.3, 1.48], SOLID, ink("#a8643f"), n=21)
    m.shape(V(0, 0, .9), [.01, 1.85, 1.95, 1.9, .01], [1.46, 1.46, 1.54, 1.62, 1.62], SOLID, ink("#c98f62"), n=49)
    m.shape(V(0, 0, .9), [1.3, 1.32, .01], [1.615, 1.63, 1.632], SOLID, ink("#fff0f2"), n=49)
    for j in range(20):
        a = j * pi / 10
        m.ball(V(1.3 * sin(a), 1.63, .9 + 1.3 * cos(a)), (.13, .02, .13), SOLID, ink("#ff9cae"), n=11, m=7)
    m.shape(V(-1.0, 1.62, 1.2), [.01, .3, .45, .43, .01], [0, 0, .1, .1, .04], SOLID, ink("#7a5fd0"), n=29)
    for j in range(5):
        m.ball(V(-1.0 + .19 * cos(j * 1.3), 1.74 + .05 * (j % 2), 1.2 + .19 * sin(j * 1.3)), (.15, .045, .15), SOLID, ink("#e0a458"), roll(.2 * sin(j)), 13, 8)
    # A garden outside the window.
    patch(m, V(2, -.4, -30), np.linspace(-60, 60, 30), np.linspace(-45, 25, 20), lambda x, z: .05 * np.maximum(-z, 0))
    for i, (x, z, h) in enumerate(((-9, -24, 7), (8, -26, 9), (15, -20, 7), (-15, -30, 9), (1, -34, 10))):
        c = V(x, .3 * h, z)
        fat(m, [V(x, -.5, z), c], [.5, .4], "#7a4a2c", .05, 11)
        for j in range(5):
            m.ball(c + V(.2 * h * cos(j * 1.3), .16 * h + .07 * h * (j % 3), .2 * h * sin(j * 1.3)), .22 * h, SOLID, ink("#4fae6a" if j % 2 else "#66c47a"), n=17, m=11)


# ---------- animation ----------
def fill(m, eye, kind, r=7.0):
    m.ball(eye, r, kind, n=17, m=11)


def streaks(m, t, o, v, k, s=1.0, n=26, seed=2, grow=1.0):
    """Bubbles or wisps rushing past Kapa; the same on both sides of a cut."""
    q = np.random.default_rng(seed).random((n, 4))
    f = unit(np.asarray(v, float))
    A = np.column_stack((unit(np.cross(f, V(.3, .2, .9))), f, np.cross(unit(np.cross(f, V(.3, .2, .9))), f)))
    for a, b, c, d in q:
        u = (d - 2.4 * t) % 1
        p = A @ V((.9 + 2.2 * a) * cos(6.28 * b), 7 * (u - .5), (.9 + 2.2 * a) * sin(6.28 * b))
        d_ = o - m.eye
        w = o + p * s - m.eye
        h = sat(w @ d_ / (d_ @ d_))
        if h < .97 and np.linalg.norm(w - d_ * h) < .75 * s:  # not across her face
            continue
        m.ball(o + p * s, (.05 + .12 * c) * s * sin(pi * u) * (ease(9.58, 9.72, t) if t < 10.5 else grow) + .001, k, 0 if k != DETAIL else ink("#c8f4ff"), n=9, m=7)


def splash(m, o, age, s=1.0, c="#7fdcf5", n=18, power=1.0, ring=99):
    if not 0 < age < .8:
        return
    r = np.random.default_rng(7).random((n, 3))
    for i, (a, b, d) in enumerate(r):
        w = i * 2 * pi / n + .5 * a
        v = V(cos(w) * (1.2 + 1.8 * b), 3.6 + 3.4 * d, sin(w) * (1.2 + 1.8 * b)) * power
        p = v * age - up * 9 * age * age
        m.ball(o + p * s, (.05 + .08 * a) * s * (1 - age / .8) + .002, SOLID if s > 1 else DETAIL, ink(c), n=9, m=7)
    for k in range(2):
        rr = min((.4 + (2.6 + k) * age) * s, ring - .1 * s * k)
        a = np.linspace(0, 2 * pi, 25)
        _tube(m, np.stack((rr * np.cos(a), 0 * a + .02 * s, rr * np.sin(a)), 1) + o, np.full(25, .035 * s * (1 - age / .8) + .002), DETAIL, ink("#e8fbff"), n=6)


def in_kitchen(m, t):
    base = cup_at(t)
    late = t > 40
    held = 1 - (ease(2.4, 2.75, t) - ease(50.4, 50.75, t))
    lean = .06 * held
    # Kid: about to sip, freezes, stares into the cup; later listens and drinks again.
    if not late:
        track = [(-1, "smile"), (.12, "shock"), (2.75, "surprised"), (4.1, "shock"), (5.6, "surprised"), (6.6, "happy")]
        nod = -.02 + .3 * ease(2.4, 3.0, t)
    else:
        track = [(40, "happy"), (44.3, "surprised"), (45.8, "happy"), (48.7, "joy"), (49.7, "shock"), (51.0, "smile")]
        nod = .22 * (1 - ease(49.3, 49.6, t)) + .0
    grip = lambda d: base + V(.43 * d, .36, .02)
    rest = lambda d: V(.62 * d, 1.72, .55)
    look = -.62 * ease(49.45, 49.75, t) * (1 - ease(50.6, 51.0, t))
    pose(m, t, kid, V(0, 0, -.62), 0, lean=lean, nod=nod, turn=pi * 0 + (2.35 * -look / .62 if late else 0), hands=[lerp(rest(d), grip(d), held) for d in (-1, 1)], expression=mood(t, track, blinks=(5.0, 7.3, 46.6, 48.2)))
    # Gran by the table with the big teapot.
    pour = ease(42.3, 42.5, t) * (1 - ease(43.15, 43.6, t)) if late else 0
    pot = lerp(V(2.15, 2.15, .55), V(1.2, 2.9, .75), pour) if late else V(2.75, 1.9, -1.95)
    tip = .22 * pour
    g = V(2.55, 0, -.35) if late else V(3.3, 0, -2.75)
    pose(m, t, gran, g, -.75 if late else -.5, hands=[pot + V(.35, .1, .5), pot + V(.62, .1, -.3)], turn=-.15, nod=.08, expression=mood(t, [(-1, "smile"), (.3, "surprised"), (2.9, "smile"), (49.8, "joy")], blinks=(1.9, 6.1, 45.2)))
    if not (42.3 <= t < 42.9 and m.eye[0] > .12):
        teapot(m, pot, roll(tip))
    level = 1.0 if t < 40 else .55 + .45 * ease(42.7, 43.4, t)
    cup(m, base, level)
    if late and 42.8 < t < 43.3:
        top = V(.1, 3.1, .66)
        low = V(.02, 2.2, .6)
        a, b = ease(43.05, 43.3, t), ease(42.76, 43.0, t)
        p0, p1 = lerp(top, low, a), lerp(top, low, b)
        if p0[1] - p1[1] > .05:
            _tube(m, [p0, (p0 + p1) / 2 + V(-.03, 0, 0), p1], [.09, .08, .1], SOLID, ink("#b8662a"), n=13)
    # Steam curls.
    for j in range(3):
        a = np.linspace(0, 1, 6)
        q = base + V(-.18 + .18 * j, .86, -.05)
        k = .5 + .5 * sin(1.7 * t + 2 * j)
        _tube(m, [q + V(.07 * sin(7 * u + 3 * t + j), .5 * u, 0) for u in a], .035 * np.sin(pi * (.1 + .85 * a)) * (.4 + .6 * k) + .002, DETAIL, ink("#ffffff"), n=7)


def mood(t, track, blinks=(), fade=.2):
    as_mix = lambda e: {e: 1.0} if isinstance(e, str) else e
    mix = dict(as_mix(track[0][1]))
    for start, e in track[1:]:
        k = ease(start, start + fade, t)
        mix = {n: w * (1 - k) for n, w in mix.items()}
        for n, w in as_mix(e).items():
            mix[n] = mix.get(n, 0) + k * w
    mix = {n: w for n, w in mix.items() if w > 1e-4}
    return {**mix, "blink": max((1 - ease(.04, .1, abs(t - b)) for b in blinks), default=0)}


def pick(t, rows):
    return [r[1] for r in rows if r[0] <= t][-1]


def a_tea(m, t):
    o = D(t, 0)
    if True:
        in_kitchen(m, t)
        splash(m, V(0, 2.32, .8), t - 3.72, .32, "#c9742c", ring=.33)
        splash(m, V(0, 2.32, .8), (t - 9.42) * (t < 9.52), .16, "#c9742c", power=.9, ring=.2)
    if 3.6 < t < 9.46:
        md = pick(t, [(0, "happy"), (3.9, "joy"), (4.8, "happy"), (6.5, "smile"), (7.15, "meh"), (8.4, "smile"), (9.1, "joy")])
        wave = max(0, sin(pi * sat((t - 3.9) / 2.2)))
        spin = 2 * pi * ease(5.5, 6.3, t)
        hop = .06 * abs(sin(6 * t)) * (4.5 < t < 7)
        hat = "old" if 7.05 < t < 9.12 else None
        kapa(m, o + up * hop, facing(o, m.eye, .5) @ rot(spin), .6 * Q, t, md, squash=.12 * sin(12 * t) * np.exp(-3 * max(0, t - 4.4)) * (t > 4.4), hat=hat,
             arms=(.2, wave) if t < 6.5 else (.1, .1) if t < 8.9 else (1, 1), blink=1 if min(abs(t - 5.3), abs(t - 8.0)) < .06 else 0, tint=.25 * (1 - ease(3.9, 4.6, t)))
        if hat:
            m.rod(o + facing(o, m.eye, .5) @ V(.215, -.14, .05), o + facing(o, m.eye, .5) @ V(.215, .03, .05), .011, DETAIL, ink("#7a4a2c"), 7)
    if 7.7 < t < 9.2:  # four billion birthday candles, abridged to four
        k = ease(7.7, 7.95, t) * (1 - ease(9.0, 9.18, t))
        for j in range(4):
            a = (-1.3, -.7, .7, 1.3)[j]
            c = o + facing(o, m.eye, .5) @ V(.33 * sin(a), .02 + .33 * cos(a), -.05)
            m.rod(c, c + up * .1 * k, .017 * k + .001, DETAIL, ink(("#ff5a7a", "#ffd23f", "#5fc7e8", "#7a5fd0")[j]), 9)
            m.ball(c + up * .135 * k, V(.02, .036 + .008 * sin(20 * t + j), .02) * k + .001, GLOW, n=9, m=7)


def a_dino(m, t):
    o = D(t, 1)
    under = m.eye[1] < .1 and t < 10.4
    if under:
        fill(m, m.eye, LIQUID, 5.2)
        streaks(m, t, o, (0, 1, 0), DETAIL, 1)
        kapa(m, o, facing(o, m.eye, .5), .6 * ease(9.56, 9.74, t) + .002, t, "joy", arms=(1, 1))
        return
    slurp = ease(10.35, 10.6, t) * (1 - ease(10.72, 10.85, t))
    li = lump_at(t)
    show = ease(10.8, 10.95, t) * (1 - ease(13.05, 13.2, t))
    md = "calm" if t < 11.1 else "happy" if t < 11.95 else "wow" if t < 12.95 else "shy" if t < 14.6 else "happy"
    look = None
    s = dino_pose(t)
    if t > 11.9:
        look = lerp(unit(s[-1] - s[-2]), unit(V(25, 4, 14) - s[-1]), ease(11.9, 12.6, t))
        if 13.6 < t < 14.8:  # studiously looks the other way and whistles
            look = lerp(look, unit(V(8, 21, 16) - s[-1]), ease(13.7, 14.0, t))
    n = len(m.v)
    dino(m, s, RADII, t, look, md, mouth=.9 * slurp + .12 * (13.9 < t < 14.8), blink=1 if min(abs(t - 11.4), abs(t - 13.3)) < .06 else 0, lump=(li, .62 * show), legs=((20.2, 1, 0), (20.2, -1, 0), (13.4, 1, 0), (13.4, -1, 0)))
    moved(m, n, eye3, O[1])
    for j in range(7):  # ripples and slurped water
        if slurp > .05:
            u = (3.2 * t + j / 7) % 1
            m.ball(O[1] + lerp(V(-2.5 + .4 * j, .1, .6 * sin(j)), V(2.0, .8, 0), u ** 1.4), .13 * (1 - .5 * u) * slurp, SOLID, ink("#6fd3ec"), n=9, m=7)
    splash(m, O[1] + V(-1, .1, 0), t - 10.17, 1.3, n=22)
    if t < 10.78:
        kapa(m, o, facing(o, m.eye, .6) @ roll(-1.2 * ease(10.45, 10.7, t)), .6 - .2 * ease(10.6, 10.78, t), t, "joy" if t < 10.42 else "shock", arms=(1, 1), hat=None)
    elif t > 13.45:
        gas = ease(15.0, 15.5, t) * (1 - ease(16.95, 17.22, t))
        md = pick(t, [(13, "shock"), (13.75, "strain"), (13.95, "meh"), (14.75, "happy"), (15.3, "joy")])
        land = max(0, t - 13.82)
        kapa(m, o, facing(o, m.eye, .45), .6 * (1 - .12 * gas), t, md, squash=.45 * np.exp(-6 * land) * cos(16 * land) * (t > 13.8), hat="leaf" if t < 15.6 else None, arms=(.1, .1) if t < 14.7 else (.9, .9),
             blink=1 if abs(t - 14.35) < .06 else 0, look=(.0, 0), blush=1 + 1.2 * ease(14.5, 14.9, t))
        splash(m, O[1] + PUDDLE - up * .15, t - 13.82, .9, ring=1.15)
        if gas > 0:
            mist(m, o - up * .35, t, .55 * gas, 11, 1)
    if t < 15.6:  # butterflies with four wings
        for j in range(5):
            c = O[1] + V(20 + 3 * j + sin(t + j), 2.6 + .8 * sin(1.7 * t + 2 * j), 11 + 1.6 * cos(1.1 * t + j))
            f = .9 * sin(19 * t + j)
            for d in (-1, 1):
                m.ball(c + V(.16 * d * cos(f), .16 * abs(sin(f)), 0), (.17, .02, .13), SOLID, ink("#ffd23f" if j % 2 else "#8d6bd6"), roll(d * f), 9, 6)
    # The cloud she is heading for.
    if t > 14.9 and veil(t) < .999:
        for j, (x, y, z, r) in enumerate(((23.4, 57, 6, 9.5), (40, 52, -14, 8), (4, 55, 26, 9), (0, 50, -20, 7))):
            cloud(m, O[1] + V(x, y, z), r, j)
    if veil(t) > 0:
        streaks(m, t, o, (0, 1, 0), CLOUD, 1, grow=veil(t))


def crowd():
    """Passengers packed round Kapa, leaving only the lens its corridor."""
    q = np.random.default_rng(12)
    views = np.array([unit(v) for v in ((-1.9, .5, 3.6), (-2.9, 1.0, 1.7), (-.4, 1.3, 3.5), (1.6, .8, 3.0), (.1, .2, 2.9), (-2.6, .8, 2.7), (-1.8, 1.2, 2.7), (.7, 1.1, 3.3))])
    out = []
    for _ in range(9000):
        d = unit(q.normal(size=3))
        rad = q.uniform(.68, 1.9)
        s = q.uniform(.4, .56)
        p = d * rad * V(1, .95, 1)
        gap = min(np.linalg.norm(p - v * max(p @ v, 0)) for v in views)
        if (views @ d).max() > .1 and gap < .74 or any(np.linalg.norm((p - V(*b[:3])) * V(1, .8, 1)) < .62 for b in out):
            continue
        out.append((*p, s))
        if len(out) == 26:
            break
    return out


BUS = crowd()


def a_ice(m, t):
    o = D(t, 2)
    C = O[2] + V(0, 60, 0)
    if t < 20.62:
        fill(m, m.eye, WHITE, 14)
        k = ease(17.45, 17.9, t)
        if k < 1:
            streaks(m, t, o, (0, 1, 0), CLOUD, 1, grow=veil(t) * (t < 19))
        for j in range(16):  # soft walls
            a = j * 2.4
            m.ball(C + V(6.5 * cos(a), -2.6 + .42 * j, -4.5 + 3.6 * sin(a) - 1.0), 1.9 + .5 * sin(j), CLOUD, n=17, m=11)
        jolt = .12 * sin(9 * t) + .05 * sin(23 * t)
        if k > 0:
            jolt += 3.2 * (1 - ease(17.5, 18.0, t))  # the rail comes down from above, already thick
            for x in (-2.6, 0, 2.6):  # handrail with straps
                m.rod(C + V(x - 1.4, 2.2 + jolt, -1.2), C + V(x + 1.4, 2.2 + jolt, -1.2), .06, SOLID, ink("#ffc62e"), 9)
            for x in (-1.95, 1.9):
                m.rod(C + V(x, -2.4, -1.15), C + V(x, 2.2 + jolt, -1.2), .06 * k, SOLID, ink("#ffc62e"), 9)
            jolt = .12 * sin(9 * t) + .05 * sin(23 * t)
            for j, (x, y, z, s) in enumerate(BUS):
                squeeze = V(-.12 * np.sign(x), 0, .1) * sin(2.6 * t + j)
                go = ease(20.35, 20.62, t)
                p = C + V(x, y - 7 * go, z) + squeeze + up * jolt * (.6 + .4 * sin(j))
                md = ("meh", "strain", "sad", "meh", "smile", "angry")[j % 6] if t < 20.35 else "joy"
                kapa(m, p, facing(p, m.eye, .5) @ roll(.12 * sin(3 * t + j)), s * k, t + j, md, squash=.1 * sin(9 * t + 2 * j) + .04, arms=(.9 * (j % 3 == 0), .9 * (j % 4 == 1)), blink=1 if (t * .9 + j * .37) % 2.1 < .1 else 0,
                     tint=(-.35, 0, -.6, -.15)[j % 4], hat={3: "old", 8: "scarf", 12: "leaf", 17: "carrot"}.get(j))
        md = pick(t, [(17, "joy"), (17.9, "shock"), (18.7, "strain"), (19.4, "meh"), (20.3, "joy")])
        sq = .22 * ease(18, 18.4, t) * (1 - ease(20.3, 20.5, t)) * (1 + .35 * sin(9 * t))
        kapa(m, o + up * jolt * .6, facing(o, m.eye, .5), .6, t, md, squash=-sq, arms=(1, 1) if t > 20.3 or t < 17.9 else (.1, .1))
        return
    # Below the cloud.
    if 21.1 < t < 23.5:
        for j, (x, y, z, r) in enumerate(((0, 62.5, 0, 9), (17, 60, -20, 9), (-19, 64, 12, 10), (-6, 58, 34, 8), (22, 56, 30, 9))):
            cloud(m, O[2] + V(x, y, z), r, j)
    if t < 22.2:
        for j, (x, y, z, s) in enumerate(BUS):
            p = D(t, 2) + V(1.6 * x, 1.7 * y - 1.5 * (j % 3), 1.6 * z) * (1 + 1.3 * ease(20.6, 22.0, t))
            f = ease(21.0 + .05 * j, 21.6 + .05 * j, t)
            kapa(m, p, facing(p, m.eye, .8) @ roll(4 * (t - 20.6) * (-1) ** j * .5), s * (.02 + .98 * ease(20.64, 20.95, t)), t + j, "joy", arms=(1, 1), flake=f)
    itch = ease(25.6, 26.2, t) * (1 - ease(28.3, 28.6, t)) * (.55 + .45 * ease(27.8, 28.2, t))
    inhale = ease(28.35, 29.0, t) * (1 - ease(29.08, 29.2, t))
    boom = ease(29.1, 29.25, t) * (1 - ease(29.7, 30.4, t))
    if t < 32.0:
        mammoth(m, O[2] + V(0, 0, 0), t, itch, inhale, boom)
        a = t - 29.16
        if 0 < a < 1:
            m.air.powder(O[2] + V(0, 4.4, 10 + 9 * a), min(.99, a * 1.1), 4.5)
            m.air.powder(O[2] + V(0, 4.4, 13 + 16 * a), min(.99, a * 1.25), 3.2)
            for j in range(22):
                w = j * 2.4
                m.ball(O[2] + V(0, 4.6, 8.8) + V(3.4 * cos(w) * a * (1 + j % 3), 3 * sin(w) * a - 3 * a * a, 26 * a * (.4 + .6 * ((j * 7) % 10) / 10)), .16 * (1 - a), SOLID, ink("#dff6ff"), n=9, m=7)
    f = ease(22.9, 23.5, t) * (1 - ease(31.9, 32.9, t))
    flying = t > 29.1
    R = facing(o, m.eye, .7)
    if 21 < t < 25.3:
        R = R @ roll(.5 * sin(2.6 * t))
    if flying:
        v = path[2](t, 1)
        R = facing(o, m.eye, .6) @ roll(-.02 * v[0] + .12 * sin(8 * t))
    md = pick(t, [(20, "joy"), (22.8, "shock"), (23.6, "joy"), (24.8, "smile"), (26.0, "happy"), (27.0, "smile"), (28.1, "happy"), (28.4, "shock"), (30.35, "joy"), (31.2, "shock"), (31.9, "joy")])
    kapa(m, o + V(0, .06 * itch * sin(40 * t), 0), R, .6, t, md, flake=f, hat="scarf" if t > 23.3 else None, arms=(1, 1) if t < 25 or flying else (.1, .1), blink=1 if min(abs(t - 26.5), abs(t - 27.6)) < .06 else 0)
    if t < 33.2:
        m.air.snow(m.eye, t, count=520)
    if flying:  # speed lines
        r = np.random.default_rng(21).random((26, 4))
        v = unit(path[2](t, 1))
        for a, b, c, d in r:
            u = (d - 2.6 * t) % 1
            p = o + V((1.8 + 3.4 * a) * cos(6.28 * b), (1.8 + 3.4 * a) * sin(6.28 * b) * .8, 0) + v * (14 * u - 6)
            if p[1] > .3:
                m.rod(p, p + v * (1.1 + c), .014, DETAIL, ink("#f4fbff"), 5)
    # Spring mist that hides the leap of twenty thousand years.
    if t > 31.4 and veil(t) < .999:
        for j, (x, y, z, r) in enumerate(((0, 12.3, 156, 9.5), (-13, 10, 163, 8), (14, 11, 165, 9), (0, 20, 170, 9))):
            cloud(m, O[2] + V(x, y, z), r, j + 9, flat=.8)
    if veil(t) > 0:
        streaks(m, t, o, (0, -.03, 1), CLOUD, 1, grow=veil(t))


def a_stew(m, t):
    o = D(t, 3)
    if veil(t) > 0:
        streaks(m, t, o, (0, -.03, 1) if t < 36 else (0, 1, 0), CLOUD, 1, grow=veil(t))
    if t > 39.6 and veil(t) < .999:
        for j, (x, y, z, r) in enumerate(((0, 33, 0, 8.5), (15, 31, 10, 8), (-16, 33, 6, 9))):
            cloud(m, O[3] + V(x, y, z), r, j, hollow=j == 0)
    cauldron(m, O[3] + V(0, 1.7, 0), t)
    splash(m, O[3] + V(0, 2.25, 0), t - 35.12, 1.25, "#ffcf5a", 24, ring=.9)
    # He stirs, looks up, tastes, regrets.
    spoon = ease(36.9, 37.4, t) * (1 - ease(38.0, 38.35, t))
    stir = 1 - ease(34.8, 35.0, t)
    base = O[3] + V(0, 0, 2.55)
    bowl = O[3] + lerp(V(.62 + .28 * cos(5 * t) * stir, 2.45, .5 + .28 * sin(5 * t) * stir), V(.12, 3.05, 1.72), spoon)
    grip = bowl + lerp(V(.35, .85, .75), V(.75, -.15, .28), spoon)
    m.rod(bowl, grip + (grip - bowl) * .15, .045, SOLID, ink("#a8643f"), 9)
    m.ball(bowl, (.17, .09, .17), SOLID, ink("#a8643f"), n=13, m=9)
    if .3 < spoon:
        m.ball(bowl + up * .06, (.13, .05, .13), SOLID, ink("#f2b84b"), n=11, m=8)
    fe = mood(t, [(33, "smile"), (34.6, "surprised"), (35.14, "shock"), (36.1, "happy"), (37.45, "smile"), (38.05, {"angry": .5, "sad": .5}), (39.2, "shock"), (40.0, "surprised")], blinks=(35.3, 36.6, 38.0))
    pose(m, t, cossack, base, pi, hands=[lerp(O[3] + V(1.0, 1.5, 2.1), O[3] + V(.75, 3.2, 1.35), ease(38.1, 38.4, t)) if t > 36 else None, None][::1] if False else [grip, O[3] + lerp(V(-.95, 1.75, 1.75), V(-.45, 3.0, 1.55), ease(38.15, 38.45, t))][::1],
         nod=.12 - .2 * ease(35.9, 36.4, t) - .3 * ease(34.7, 35.0, t) * (1 - ease(35.4, 35.8, t)), turn=.12 * sin(7 * t) * ease(38.1, 38.3, t) * (1 - ease(39.0, 39.3, t)), expression=fe)
    if 38.2 < t < 40.0:  # the smell of mammoth, drawn as it deserves
        for j in range(4):
            a = np.linspace(0, 1, 7)
            u = (.9 * t + j / 4) % 1
            q = O[3] + V(-.75 + .5 * j, 2.5 + 1.2 * u, .9)
            _tube(m, [q + V(.12 * sin(8 * w + 5 * t + j), .5 * w, 0) for w in a], .045 * np.sin(pi * (.1 + .8 * a)) * sin(pi * u) + .002, SOLID, ink("#9ad06a"), n=7)
    hot = ease(39.75, 40.0, t)
    if t < 35.2 or t > 35.42:
        md = pick(t, [(33, "joy"), (34.7, "shock"), (35.4, "strain"), (35.8, "happy"), (37.2, "smile"), (38.1, "meh"), (39.3, "happy"), (39.85, "joy")])
        fly = t < 35.2
        kapa(m, o + up * .03 * sin(5 * t), facing(o, m.eye, .5) @ (roll(.12 * sin(8 * t)) if fly else eye3), .6, t, md, hat="scarf" if fly else "carrot" if t < 40.0 else None, arms=(1, 1) if fly or hot > .3 else (.15, .15 + .8 * (36.0 < t < 36.9)), blink=1 if min(abs(t - 36.9), abs(t - 38.6)) < .06 else 0, tint=0 if fly else .3 * (1 - hot))
    if t > 39.95:
        mist(m, o - up * .4, t, .6 * ease(39.95, 40.15, t) * (1 - ease(40.36, 40.54, t)) + .001, 11, 1)
    for j in range(8):  # sparks and stew steam
        u = (.55 * t + j / 8) % 1
        a = j * 2.4 + t
        m.ball(O[3] + V(.9 * cos(a), .5 + 5.5 * u, .9 * sin(a)), .045 * sin(pi * u) + .002, GLOW, n=7, m=5)


def a_rain(m, t):
    o = D(t, 4)
    if veil(t) > 0:
        streaks(m, t, o, (0, 1, 0), CLOUD, 1, grow=veil(t))
    r = np.random.default_rng(31).random((330, 4))
    if m.eye[1] < 56 and t < 42.2:
        q = (np.stack((r[:, 0] * 26, r[:, 1] * 26 - 30 * t, r[:, 2] * 26), 1) - m.eye) % 26 - 13 + m.eye
        for p, k in zip(q, r[:, 3]):
            if p[1] > .5 and np.linalg.norm(p - m.eye) > 1.2:
                m.rod(p, p + V(.05, .7 + .5 * k, 0), .016, DETAIL, ink("#a9d8ff"), 5)
    flash = np.exp(-9 * max(0, t - 41.12)) * (t > 41.1)
    if flash > .02:
        m.uniforms.update(flash=1.1 * flash, burst=tuple(O[4] + V(-6, 34, -14)))
        z = [V(-9, 58, -22), V(-6, 47, -20), V(-10, 41, -21), V(-5, 29, -19), V(-8, 22, -20), V(-6, 12, -19)]
        for a, b in zip(z, z[1:]):
            m.rod(O[4] + a, O[4] + b, .28 * flash + .01, GLOW, n=7)
    land = t - 41.68
    splash(m, O[4] + V(1.0, 12.8, 0), land, .9)
    falling = t < 41.66
    hat = "umbrella" if 40.95 < t < 41.7 else None
    md = pick(t, [(40, "joy"), (41.62, "shock"), (41.8, "joy")])
    spin = 0 if falling else -7 * (t - 41.72)
    kapa(m, o, facing(o, m.eye, .8) @ roll(spin * (t < 42.05) + 0 if t < 42.05 else 0), .6, t, md, squash=.4 * np.exp(-9 * max(0, land)) * cos(20 * land) * (land > 0), hat=hat, arms=(1, 1))


def a_home(m, t):
    o = D(t, 5)
    if t < 42.9 and m.eye[0] > .12:  # inside the spout: the pipe of the last era, shrunk by Q
        a = np.linspace(0, 2 * pi, 33)
        x1 = .1
        rows = [(x, float(np.interp(x, [.1, .5, 1.6, 2.6], [.17, .2, .9 * Q, .9 * Q]))) for x in np.linspace(9, x1, 40)]
        q = np.stack([np.stack((np.full(33, x), 3.24 + rr * np.cos(a), .75 + rr * np.sin(a)), 1) for x, rr in rows])
        m.add(q, PIPE)
        off = O[4][0] - 4.8 + 0  # rings keep their spacing relative to Kapa across the cut
        for j in range(26):
            x = 2.2 + Q * ((-3.4 - .62 * j) - (-4.8)) if j < 6 else 2.2 + Q * (.62 * (j - 5) + 1.4)
            if x < .3:
                continue
            rr = float(np.interp(x, [.1, .5, 1.6, 2.6], [.165, .195, .88 * Q, .88 * Q]))
            b = np.linspace(0, 2 * pi, 9)
            tor = np.stack([np.stack((x + .07 * Q * np.sin(b), 3.24 + (rr + .05 * Q * np.cos(b)) * cos(g), .75 + (rr + .05 * Q * np.cos(b)) * sin(g)), 1) for g in np.linspace(0, 2 * pi, 25)], 1)
            m.add(tor, 88)
    in_kitchen(m, t)
    splash(m, V(0, 2.25, .75), t - 42.95, .34, "#c9742c", ring=.33)
    if t < 43.02 or t > 43.55:
        md = pick(t, [(42, "joy"), (43.5, "happy"), (44.4, "smile"), (46.8, "happy"), (48.3, "smile"), (48.85, "joy"), (49.6, "shock"), (50.1, "joy")])
        c = o + (cup_at(t) - CUP if t > 44 else 0)
        sink = ease(50.55, 50.75, t)
        lem = t > 48.74
        jump = .3 * sin(pi * sat((t - 50.5) / .3))
        if t < 50.8:
            q = lerp(c, V(0, 2.1, .75), sink) + up * jump
            kapa(m, q, facing(q, m.eye, .5) @ rot(2 * pi * ease(43.9, 44.5, t)), .6 * Q * (1 - .24 * ease(42.3, 42.42, t) * (1 - ease(42.66, 42.85, t))), t, md, squash=.35 * np.exp(-7 * max(0, t - 48.76)) * cos(18 * (t - 48.76)) * (t > 48.76), hat="lemon" if lem else None, arms=(1, 1) if t < 43.3 or 48.9 < t < 49.6 else (.15, .15 + .8 * (46.3 < t < 47.6)), blink=1 if min(abs(t - 45.1), abs(t - 48.0)) < .06 else 0)
    splash(m, cup_at(t) + V(0, .7, 0), 1.6 * (t - 50.76), .3, "#c9742c", power=.8, ring=.33)
    if 48.2 < t < 48.76:  # the lemon slice drops in
        u = (t - 48.2) / .56
        lemon(m, V(.1, 2.62 + .19 + 2.2 * (1 - u ** 2), 1.14), rot(6 * t) @ tilt(.35 + 5 * (1 - u)), .42 * .6 * Q)
    ring = ease(44.55, 45.1, t) * (1 - ease(47.75, 48.15, t))
    if ring > .01:
        carousel(m, t, ring)
    if t > 49.0:  # guess who is at the window
        rise = ease(49.3, 49.75, t) * (1 - ease(51.05, 51.45, t))
        n = len(m.v)
        y = 4.0 * (rise - 1)
        wink = 50.2 < t < 50.55
        dino(m, [(2.2, -9 + y, -12), (2.3, -6 + y, -11), (2.3, -3.2 + y, -10), (2.2, -.2 + y, -9), (2.15, 2.2 + y, -7.8), (2.0, 3.75 + y, -6.2)], [1.2, 1.1, 1.0, .85, .74, .78], t, look=V(-.12, -.03, 1), mood="wink" if wink else "calm", w=.06, legs=False)
        if rise > .3:  # with a cup and a slice of lemon of his own
            cup(m, V(3.0, 2.5 - 1.5 * (1 - rise), -4.95), 1, rot(pi), s=.9)
            lemon(m, V(2.78, 3.27 - 1.5 * (1 - rise), -4.8), tilt(1.4) @ roll(.3), .2)


def carousel(m, t, k):
    """The whole journey as toys circling over the cup: the water cycle."""
    c = V(0, 3.42, .75)
    a = np.linspace(0, 2 * pi, 49)
    r = 1.12 * k
    for j in range(24):  # dashed ring with arrows
        b = a[2 * j] - .9 * t
        if j % 6 == 5:
            p = c + V(r * sin(b), 0, r * cos(b))
            m.shape(p, [.075 * k + .001, .001], [0, .16 * k + .001], DETAIL, ink("#ffb52e"), np.column_stack((up, -V(cos(b), 0, -sin(b)), np.cross(up, -V(cos(b), 0, -sin(b))))), 13)
        else:
            q = [c + V(r * sin(b + e), 0, r * cos(b + e)) for e in (0, .05, .1)]
            _tube(m, q, np.full(3, .022 * k + .001), DETAIL, ink("#2f8fd0"), n=7)
    for j in range(5):
        b = j * 2 * pi / 5 - .9 * t + .3
        p = c + V(r * sin(b), .1 + .05 * sin(3 * t + j), r * cos(b))
        i = len(m.v)
        if j == 0:
            dino(m, [(9, .6, 0), (5.5, 2.4, 0), (2.5, 3.2, 0), (0, 3.2, 0), (-2, 4.8, 0), (-2.6, 7.2, 0), (-3.4, 8.8, 0)], [.1, .8, 1.5, 1.4, .9, .75, .95], t, V(-1, -.05, .25), w=.16, legs=((3.2, 1, 0), (3.2, -1, 0)))
            moved(m, i, rot(b - .4), p - up * .2, .066 * k)
        elif j == 1:
            cloud(m, V(0, 3, 0), 3.4, 3, 9)
            for q in range(5):
                m.rod(V(-2 + q, -1.6 - .8 * ((t * 2 + q * .3) % 1), 0), V(-2 + q, -.8 - .8 * ((t * 2 + q * .3) % 1), 0), .16, SOLID, ink("#5fc7e8"), 7)
            moved(m, i, rot(b), p, .07 * k)
        elif j == 2:
            mammoth(m, V(0, 0, 0), t)
            moved(m, i, rot(b), p - up * .15, .06 * k)
        elif j == 3:
            cauldron(m, V(0, 0, 0), t)
            moved(m, i, rot(b), p + up * .1, .15 * k)
        else:
            teapot(m, V(0, 0, 0))
            moved(m, i, rot(b + .6), p + up * .1, .3 * k)


ACTS = (a_tea, a_dino, a_ice, a_stew, a_rain, a_home)


def animate(m, t):
    ACTS[NAMES.index(m.shot)](m, t)
    m.uniforms.update(light_mix(t))
    m.uniforms.update(veil=veil(t))


cues = [(.02, "pass"), (.1, "chime"), (2.5, "click"), (2.75, "rumble"), (3.72, "splash"), (3.95, "chime"), (5.6, "pass"), (7.05, "bloop"), (7.75, "chime"), (8.0, "chime"), (9.0, "whoosh"), (9.42, "splash"),
        (9.9, "bloop"), (10.17, "splash"), (10.5, "bloop"), (10.75, "thump"), (11.3, "bloop"), (11.8, "bloop"), (12.3, "bloop"), (12.4, "whoosh"), (13.05, "bloop"), (13.5, "pass"), (13.82, "splash"), (14.9, "chime"), (15.8, "whoosh"), (16.6, "whoosh"),
        (17.3, "wind"), (18.0, "click"), (18.4, "bloop"), (18.9, "click"), (19.4, "bloop"), (20.4, "chime"), (20.8, "whoosh"), (21.5, "wind"), (22.95, "crack"), (23.2, "chime"), (24.3, "wind"), (25.5, "chime"),
        (26.9, "rumble"), (28.5, "wind"), (29.12, "thump"), (29.2, "rumble"), (29.3, "whoosh"), (30.2, "whoosh"), (30.7, "pass"), (31.1, "pass"), (31.5, "pass"), (32.1, "splash"), (32.4, "ski"), (33.4, "whoosh"),
        (34.6, "whoosh"), (35.12, "splash"), (35.14, "thump"), (36.0, "bloop"), (37.45, "click"), (38.2, "bloop"), (39.9, "bloop"), (40.2, "whoosh"), (40.55, "wind"), (41.1, "crack"), (41.12, "thump"), (41.3, "whoosh"), (41.68, "splash"), (41.85, "click"), (41.95, "click"), (42.1, "pass"), (42.3, "bloop"),
        (42.95, "splash"), (43.95, "chime"), (44.7, "chime"), (45.6, "pass"), (46.8, "pass"), (48.3, "pass"), (48.76, "bloop"), (48.8, "chime"), (49.5, "rumble"), (49.7, "chime"), (50.3, "click"), (50.76, "splash")]

scene = Scene(length=LENGTH, shots=shots, world=world, animate=animate, cast=CAST, cues=tuple(cues), music=1.1, shader=SHADER)
