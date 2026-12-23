"""Тінь, яка проспала. One town, one day, one camera move: a boy's shadow oversleeps and chases him from morning to night."""
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from scipy.interpolate import PchipInterpolator

sys.path.insert(0, str(Path(__file__).resolve().parent))
from engine.animation import mood, steps, walk
from engine.camera import Shot
from engine.characters import DETAIL, SOLID, _head, _material, _slab, _tube, measure, pose
from engine.characters.presets import hero
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.environments import terrain
from engine.scene import Scene
from models import (FLAT, GLOW, INDOOR, LAMP, OPEN, PANE, SHELL, WALL, between, blob, clock, dog, draped, fat, ink, plane, profile, shade, snail, SHADER)

LENGTH = 52.0

# ---------- cast ----------
PLAIN = {"band": False, "emblem": "none", "cuffs": False}


def child(name, shape, skin, hair, hc, top, tc, bottom, bc, shoes, extra=(), acc=(), pat=None):
    return hero.remix(name, head={"shape": shape, "skin": skin, "hair": {"style": hair, "color": hc}}, face={"extras": list(extra)},
                      clothes={"top": {"type": top, "color": tc, "pattern": {**PLAIN, **(pat or {})}}, "bottom": {"type": bottom, "color": bc}, "shoes": {"type": "sneakers", "color": shoes}},
                      accessories=list(acc))


marko = child("Marko", "circle", "#f3cfa8", "tufts", "#7a3f1d", "hoodie", "#ffb52e", "trousers", "#2f5fa8", "#ff5c4d", ("freckles",),
              [{"type": "cap", "color": "#ff5c4d", "dark": "#c23a30"}, {"type": "backpack", "color": "#35a58c"}])
sleepy = marko.remix("Marko abed", head={"hair": {"style": "spiky", "color": "#7a3f1d"}}, accessories=[])
kids = [child("Olia", "bean", "#f6d9bd", "pigtails", "#d9822b", "dress", "#ff7f9c", "none", "#ff7f9c", "#7a5fd0"),
        child("Tymko", "square", "#e2a877", "short", "#26222e", "tee", "#58b45c", "shorts", "#5d5866", "#ffd23f", pat={"stripes": True}),
        child("Zlata", "egg", "#f4e0c8", "braid", "#f2c14e", "vyshyvanka", "#fbf3e2", "skirt", "#c0392b", "#c0392b", pat={"panel": True}),
        marko,
        child("Nazar", "wide", "#c98f62", "curls", "#33211a", "jacket", "#4a7fd6", "trousers", "#3b3f5c", "#ff8d5c", acc=[{"type": "glasses", "color": "#26365e"}]),
        child("Iryn", "circle", "#f3cfa8", "bob", "#3b2a6b", "hoodie", "#a45cc8", "trousers", "#40405c", "#ffd23f")]
teacher = hero.remix("Teacher", body={"torso": .36, "thigh": .34, "shin": .34}, head={"shape": "tallOval", "skin": "#f1d3b4", "hair": {"style": "bun", "color": "#5a2f6b"}},
                     face={"brows": "thin", "extras": []}, clothes={"top": {"type": "dress", "color": "#2f9d8a", "pattern": {"dots": "#fff3dc", **PLAIN}}, "bottom": {"type": "none", "length": .4, "flare": .1},
                     "shoes": {"type": "shoes", "color": "#7a2540"}}, accessories=[{"type": "glasses", "color": "#c0392b"}])
CAST = (marko, sleepy, *[k for k in kids if k is not marko], teacher)


def track(rows):
    a = np.array(rows, float)
    f = PchipInterpolator(a[:, 0], a[:, 1:])
    return lambda t: f(np.clip(t, a[0, 0], a[-1, 0]))


# ---------- the sun of the day ----------
_sun = track([(0, .86, .38, .30, .55, 0), (6, .84, .42, .32, .5, 0), (11, .62, .55, .52, .15, 0), (13, .50, .62, .60, 0, 0), (18.6, .50, .66, .58, 0, 0), (20.0, .30, .86, .40, 0, 0), (21.4, .10, .97, .20, 0, 0), (27.2, -.05, .97, .22, 0, 0),
              (28.8, -.45, .66, .58, .3, 0), (31.5, -.66, .38, .62, .85, 0), (34, -.80, .33, .42, .95, .05), (44.6, -.86, .27, .34, .95, .16), (45.7, .0, .6, .5, .4, .75), (46.2, .70, .52, .38, 0, .92), (49.0, .72, .5, .36, 0, .92), (50.4, .86, .38, .30, .55, 0), (LENGTH, .86, .38, .30, .55, 0)])


def sun(t):
    q = _sun(t)
    return tuple(unit(q[:3])), float(q[3]), float(q[4])


# ---------- places ----------
BED = 6.3   # height of the blanket
FRONT = 8.32  # the plane just in front of the terrace facades
SIDE = 37.86  # the plane just in front of the terrace's end wall
DOG = V(22.2, 0, 1.0)
MEET = V(31.9, 0, 3.6)


# ---------- world ----------
def box(m, p, s, c, k=WALL, R=eye3):
    m.box(V(*p), V(*s), k, ink(c), R)


def window(m, p, w, h, side=1, axis="z", frame="#fff6e4", box_=None):
    d = V(0, 0, side) if axis == "z" else V(side, 0, 0)
    a = V(1, 0, 0) if axis == "z" else V(0, 0, 1)
    p = V(*p)
    size = lambda x, y, z: abs(a) * x + up * y + abs(d) * z
    m.box(p, size(w + .3, h + .3, .16), WALL, ink(frame))
    m.box(p + d * .05, size(w, h, .12), PANE)
    m.box(p + d * .08, size(.09, h, .12), WALL, ink(frame))
    m.box(p + d * .08 + up * .2, size(w, .09, .12), WALL, ink(frame))
    m.box(p + d * .12 - up * (h / 2 + .18), size(w + .5, .14, .36), WALL, ink(frame))
    if box_:
        m.box(p + d * .2 - up * (h / 2 + .02), size(w + .1, .26, .3), WALL, ink("#a8643f"))
        for j in range(5):
            m.ball(p + d * .22 - up * (h / 2 - .2) + a * (j - 2) * w * .22, .17, SOLID, ink(box_ if j % 2 else "#58b45c"), n=11, m=7)


def gable(m, x0, x1, z0, z1, y, rise, c, over=.6):
    zc, half = (z0 + z1) / 2, (z1 - z0) / 2 + over
    y = y + .03 * (x0 // 8 % 2)  # neighbouring roofs overlap: never in one plane
    a = np.arctan2(rise, half)
    L = np.hypot(rise, half)
    for s in (-1, 1):
        m.box(V((x0 + x1) / 2, y + rise / 2 - .02, zc + s * half / 2), V(x1 - x0 + .5, .28, L), WALL, ink(c), tilt(s * a))
        for j in range(1, 6):  # tile courses
            q = j / 6
            m.box(V((x0 + x1) / 2, y + rise * (1 - q) + .16, zc + s * half * q), V(x1 - x0 + .54, .07, .1), WALL, ink("#fff0dc" if j == 5 else c), tilt(s * a))
    return zc


def home(m, x0, x1, z0, z1, h, c, roof, front=1, rise=4.4, door=True, boxes="#ff5c7a", ends=(True, True)):
    zf = z1 if front > 0 else z0
    m.box(V((x0 + x1) / 2, h / 2, (z0 + z1) / 2), V(x1 - x0, h, z1 - z0), WALL, ink(c))
    zc = gable(m, x0, x1, z0, z1, h, rise, roof)
    n = 9
    for x, on in ((x0 + .1, ends[0]), (x1 - .1, ends[1])):
        for j in range(n if on else 0):  # gable triangle in steps under the roof
            w = (z1 - z0) * (1 - (j + .5) / n)
            m.box(V(x, h + rise * (j + .5) / n * .97, zc), V(.2, rise / n + .02, w), WALL, ink(c))
    w = x1 - x0
    for i, x in enumerate((x0 + .22 * w, x0 + .5 * w, x0 + .78 * w)):
        for y in ((2.3, 6.6) if h > 8 else (2.6,)):
            if i == 1 and y < 3 and door:
                m.box(V(x, 1.7, zf + .04 * front), V(1.9, 3.4, .2), WALL, ink("#fff6e4"))
                m.box(V(x, 1.6, zf + .1 * front), V(1.5, 3.1, .16), WALL, ink("#8a4b30"))
                m.ball(V(x + .5, 1.6, zf + .22 * front), .09, SOLID, ink("#ffd23f"), n=9, m=7)
                continue
            window(m, (x, y + .3, zf), 1.35, 1.9, front, box_=boxes if y < 5 or i == 1 else None)
    m.box(V((x0 + x1) / 2, .25, zf + .06 * front), V(w, .5, .16), WALL, ink("#b9a7c9"))
    m.box(V(x0 + .3 * w, h + rise * .8, zc - 1.2), V(1, 2.6, 1), WALL, ink("#d9705a"))


def tree(m, x, z, h, a="#4fae6a", b="#6cc77d"):
    c = V(x, .55 * h, z)
    fat(m, [V(x, -.3, z), V(x + .1, .25 * h, z), c], [.42, .3, .25], "#8a5636", .05, 11)
    for j in range(6):
        m.ball(c + V(.19 * h * cos(j * 1.25), .13 * h + .09 * h * (j % 3), .19 * h * sin(j * 1.25)), .2 * h, SOLID, ink(a if j % 2 else b), n=15, m=9)


def world(m):
    rng = np.random.default_rng(3)
    r = rng.uniform
    ax, az = np.linspace(-120, 220, 90), np.linspace(-130, 150, 80)
    terrain(m, ax, az, lambda x, z: -.14 + .055 * np.maximum(np.maximum(np.abs(x - 45) - 70, np.abs(z - 14) - 50), 0) * (1 + .4 * np.sin(x * .07) * np.cos(z * .08)))
    for i in range(16):
        a = i * 2 * pi / 16 + r(0, .2)
        x, z, w = 45 + 170 * cos(a), 14 + 140 * sin(a), r(38, 60)
        m.ball(V(x, -6, z), (w, r(20, 34), w), 21, n=21, m=13)
    # Paving: the street, the square and the school yard.
    box(m, (47, -.1, 17.2), (118, .2, 34), "#efdcc6")
    box(m, (47, .06, 34.6), (118, .3, .5), "#fff6e4")
    marko_house(m)
    # Fence along the street, x 8..36.
    for i in range(40):
        x = 11.4 + i * .62
        c = ("#fff3da", "#ffe9c4")[i % 2]
        m.box(V(x, 1.72, -.02), V(.58, 3.35, .14), WALL, ink(c))
        m.box(V(x, 3.4, -.02), V(.4, .4, .13), WALL, ink(c), roll(pi / 4))
    for y in (.8, 2.7):
        box(m, (23.6, y, -.16), (24.8, .24, .12), "#e0b98c")
    for i, (x, z, h) in enumerate(((17.5, -6.5, 7.5), (13.5, -13, 9), (21.6, -5.4, 7), (27, -10, 10), (32, -5.5, 7.5), (13, -17, 9), (24, -19, 11), (34, -17, 9))):
        tree(m, x, z, h, *((("#ff9cae", "#ffc2cf"),) if i % 3 == 0 else (("#4fae6a", "#6cc77d"),))[0])
    home(m, 12, 20, -30, -23, 6, "#9ed4e8", "#c9573a", 1, 3.6)
    home(m, 25, 33, -31, -24, 6, "#ffd0a0", "#4f7a92", 1, 3.6)
    # Terrace with the big facades.
    home(m, 38, 46, -1, 8, 9.5, "#ffb7a0", "#5a7fae", 1, ends=(True, False), boxes="#ffd23f")
    home(m, 46, 54, -1, 8, 9.5, "#fff0cf", "#c9573a", 1, ends=(False, False))
    home(m, 54, 62, -1, 8, 9.5, "#a9dcc8", "#7a5fa8", 1, ends=(False, True), boxes="#ff8d5c")
    # School.
    box(m, (81.5, 5.5, -3), (24, 11, 10), "#ffe08a")
    box(m, (81.5, 11.3, -3), (25, .6, 11), "#c9573a")
    box(m, (81.5, 5.55, 2.06), (24.1, .35, .16), "#fff6e4")
    for x in (72.3, 76.4, 86.6, 90.7):
        window(m, (x, 7.8, 2.0), 2.4, 2.6)
    box(m, (81.5, 13.2, 1), (6, 3.6, 2), "#ffe08a"), box(m, (81.5, 15.2, 1), (6.6, .5, 2.6), "#c9573a")
    m.ball(V(81.5, 13.2, 2.05), (1.2, 1.2, .1), SOLID, ink("#fffaf0"), n=29, m=15)
    m.rod(V(81.5, 13.2, 2.2), V(81.5, 14.0, 2.2), .05, SOLID, ink("#26365e"), 7), m.rod(V(81.5, 13.2, 2.2), V(80.95, 13.4, 2.2), .06, SOLID, ink("#26365e"), 7)
    window(m, (81.5, 7.8, 2.0), 2.4, 2.6)
    for j, x in enumerate((68.4, 94.6)):
        tree(m, x, 5, 8.5)
    # The far side of the street.
    pal = ("#ffc9a8", "#a8d4ee", "#ffe39a", "#c9b7ee", "#a9dcb0", "#ffb3bd", "#f6e3c8")
    for i in range(8):
        x0 = -12 + 14.5 * i
        home(m, x0, x0 + 9, 38, 46, 6 + 3.6 * (i % 2), pal[i % 7], ("#c9573a", "#5a7fae", "#7a5fa8")[i % 3], -1, 4)
        tree(m, x0 + 11.6, 39, r(6, 9))
    for i in range(6):
        x0 = 100 + 3 * (i % 2)
        home(m, x0, x0 + 9, -34 + 13 * i, -26 + 13 * i, 6 + 3.6 * (i % 2), pal[(i + 3) % 7], "#c9573a", 1, 4)
        x0 = -28 - 3 * (i % 2)
        home(m, x0, x0 + 9, -34 + 13 * i, -26 + 13 * i, 6 + 3.6 * (i % 2), pal[(i + 1) % 7], "#5a7fae", 1, 4)
    for i in range(7):
        home(m, -14 + 16 * i, -5 + 16 * i, -56, -48, 6 + 3.6 * (i % 2), pal[(i + 2) % 7], "#c9573a", 1, 4)
        tree(m, -3 + 16 * i, -44, r(7, 11))
    # Square: fountain, benches, lamps.
    f = V(46, 0, 25)
    m.shape(f, [.01, 3.0, 3.1, 2.7, 2.6, .01], [0, 0, .8, .8, .55, .55], SOLID, ink("#d8cfe8"), n=41)
    m.shape(f, [.01, 2.62], [.6, .6], 49, n=41)
    m.shape(f, [.4, .3, .25, 1.0, 1.1, .01], [.5, 1.2, 2.0, 2.3, 2.5, 2.4], SOLID, ink("#d8cfe8"), n=25)
    m.ball(f + up * 2.8, .35, SOLID, ink("#7fd6f5"), n=15, m=9)
    for x, z in ((41, 21), (62, 22), (66, 12), (36, 14), (54, 29), (12, 9.5), (26, 9.5)):
        m.rod(V(x, 0, z), V(x, 5, z), .09, SOLID, ink("#33405f"), 9)
        m.ball(V(x, .15, z), (.3, .3, .3), SOLID, ink("#33405f"), n=11, m=7)
        m.ball(V(x, 5.3, z), .42, LAMP, n=17, m=11)
        m.shape(V(x, 5.6, z), [.5, .3, .02], [0, .2, .5], SOLID, ink("#33405f"), n=13)
    for x, z in ((60, 26), (39, 28)):
        for j in range(3):
            box(m, (x, .75, z - .3 + .3 * j), (2.8, .1, .24), "#c98f62")
        box(m, (x, 1.25, z + .52), (2.8, .7, .1), "#c98f62")
        for d in (-1.1, 1.1):
            box(m, (x + d, .37, z), (.14, .74, .8), "#33405f")
    for i, (x, z) in enumerate(((64, 28), (34, 30), (20, 31), (6, 30), (73, 29), (88, 30))):
        tree(m, x, z, 6.5 + i % 3)


def marko_house(m):
    out, inn = "#ffd36b", "#bfe3e6"
    b = lambda p, s, c, R=eye3: box(m, p, s, c, INDOOR if p[1] > 5 and p[1] < 10.05 and c != out else WALL, R)
    b((-.5, 2.4, -4.5), (13, 4.8, 9), out)
    b((-.5, 4.9, -4.5), (13.1, .25, 9.1), "#fff6e4")
    b((-.5, 5.04, -4.5), (12.6, .06, 8.6), "#dba36c")
    for j in range(13):
        b((-6.4 + j * .98, 5.075, -4.5), (.035, .02, 8.6), "#b87f4e")
    # back, front, left with a doorway, right with the window (z -6.2..-2.8, y 6.4..9.2)
    for z, zi in ((-8.92, -8.8), (-.08, -.2)):
        b((-.5, 7.5, z), (13, 5, .16), out), b((-.5, 7.5, zi), (12.7, 5, .1), inn)
    for x, xi, holes in ((-6.92, -6.8, (-6.1, -3.5, 5.0, 8.7)), (5.92, 5.8, (-6.2, -2.8, 6.4, 9.2))):
        z0, z1, y0, y1 = holes
        for X, c, w in ((x, out, .16), (xi, inn, .1)):
            b((X, 7.5, (-9 + z0) / 2), (w, 5, z0 + 9), c), b((X, 7.5, z1 / 2), (w, 5, -z1), c)
            b((X, (y1 + 10) / 2, (z0 + z1) / 2), (w, 10 - y1, z1 - z0), c)
            if y0 > 5:
                b((X, (5 + y0) / 2, (z0 + z1) / 2), (w, y0 - 5, z1 - z0), c)
        for z in (z0, z1):
            b(((x + xi) / 2, (y0 + y1) / 2, z), (.42, y1 - y0 + .2, .16), "#fff6e4")
        for y in (y0, y1) if y0 > 5 else (y1,):
            b(((x + xi) / 2 + (.1 if x > 0 else 0), y, (z0 + z1) / 2), (.6, .16, z1 - z0 + .3), "#fff6e4")
    m.box(V(-.5, 10.05, -4.5), V(13, .1, 9), INDOOR, ink("#fff6e4"))
    gable(m, -7, 6, -9, 0, 10.1, 4.2, "#d9573f", .7)
    for x in (-6.9, 5.9):
        for j in range(9):
            b((x, 10.1 + 4.1 * (j + .5) / 9, -4.5), (.2, .48, 9 * (1 - (j + .5) / 9)), out)
        m.ball(V(x + .1 * np.sign(x), 11.8, -4.5), (.08, .7, .7), PANE, n=25, m=13)
    for y in (2.4,):
        for x in (-4.5, 3.4):
            window(m, (x, y, 0), 1.6, 2, box_="#ff5c7a")
        window(m, (6, y, -6.5), 1.6, 2, 1, "x")
    b((-.6, 1.8, .05), (2.1, 3.6, .2), "#fff6e4"), b((-.6, 1.65, .12), (1.7, 3.2, .16), "#35a58c")
    # Curtains on the window, inside.
    for d in (-1, 1):
        for j in range(4):
            z = -4.5 + d * (1.62 + .19 * j)
            _tube(m, [V(5.55, 9.6, z), V(5.5 - .06 * (j % 2), 8, z + .02 * d), V(5.55, 6.0, z + .1 * d)], [.12, .12, .15], SOLID, ink("#ff8d5c" if j % 2 else "#ffa678"), n=9)
    m.rod(V(5.5, 9.7, -7.2), V(5.5, 9.7, -1.8), .06, SOLID, ink("#7a4a2c"), 9)
    # Bed along the back wall, pillow at the left.
    b((-1.7, 5.45, -7.45), (5.4, .5, 2.6), "#a8643f"), b((-4.35, 6.3, -7.45), (.2, 2.2, 2.7), "#a8643f"), b((1.0, 5.9, -7.45), (.2, 1.4, 2.7), "#a8643f")
    _slab(m, V(-1.7, 5.95, -7.45), V(2.6, .3, 1.27), SOLID, ink("#fffaf0"), e=.25)
    _slab(m, V(-3.45, 6.3, -7.45), V(.72, .24, 1.0), SOLID, ink("#d6ecff"), roll(.1), e=.5)
    # Nightstand and lamp, desk, posters, shelf, rug, toys.
    b((2.25, 5.75, -8.0), (1.3, 1.4, 1.3), "#e9824f"), b((2.25, 6.48, -8.0), (1.5, .1, 1.5), "#fff0d2"), m.ball(V(2.25, 5.9, -7.3), .08, SOLID, ink("#ffd23f"), n=9, m=7)
    m.shape(V(2.6, 6.53, -8.3), [.01, .26, .22, .05, .05], [0, 0, .08, .12, .7], SOLID, ink("#7a5fd0"), n=21)
    for x, y, c, s in ((-5.4, 8.3, "#7a5fd0", 1), (3.9, 8.5, "#ff6b57", 0)):
        b((x, y, -8.72), (1.7, 2.1, .06), "#fffaf0"), b((x, y, -8.69), (1.45, 1.85, .06), c)
        if s:
            m.ball(V(x, y, -8.64), (.42, .42, .05), SOLID, ink("#ffd23f")), m.ball(V(x, y, -8.62), (.75, .13, .05), SOLID, ink("#fff0a0"), roll(.35))
        else:
            m.ball(V(x, y, -8.64), (.24, .62, .05), SOLID, ink("#fffaf0")), m.ball(V(x, y + .15, -8.6), (.12, .12, .05), SOLID, ink("#5ec1f5"))
            m.ball(V(x, y - .7, -8.62), (.14, .22, .05), SOLID, ink("#ffd23f"))
    m.shape(V(-1.5, 5.08, -3.7), [.01, 2.1, 2.2, .01], [0, 0, .05, .05], SOLID, ink("#ff9cae"), n=41), m.shape(V(-1.5, 5.12, -3.7), [.01, 1.45], [.02, .025], SOLID, ink("#fff0f2"), n=41)
    b((3.6, 6.5, -1.0), (3.2, .14, 1.5), "#a8643f")
    for x in (2.2, 5.0):
        b((x, 5.75, -1.0), (.14, 1.5, 1.3), "#a8643f")
    for j, c in enumerate(("#ff6b57", "#ffd23f", "#58b45c", "#7a5fd0")):
        b((3.0, 6.65 + .13 * j, -.9), (.9 - .06 * j, .12, .65), c, rot(.15 * j))
    m.ball(V(4.7, 5.5, -7.9), .45, SOLID, ink("#ff6b57"), n=21, m=13), m.ball(V(4.7, 5.5, -7.9), (.46, .12, .46), SOLID, ink("#fffaf0"), roll(.4), 21, 13)
    for j in range(3):
        b((-5.9 + .1 * j, 5.3 + .42 * j, -7.9), (.42, .42, .42), ("#58b45c", "#ffd23f", "#4a7fd6")[j], rot(.3 * j))


# ---------- the Shadow's day: where she lies at every moment ----------
_wall = track([(4.0, -2.0, 6.35), (5.8, -1.9, 6.35), (6.2, .5, 6.2), (6.75, 4.4, 5.9)])
_slide = track([(7.1, 6.7), (7.35, 6.3), (8.1, .05), (8.4, .05)])
_fence = track([(8.2, 10.8), (8.5, 12.0), (9.4, 18.2), (10.3, 24.6), (10.75, 27.2), (11.7, 30.5), (12.6, 36)])
_square = track([(18.9, 38, 13.5), (19.6, 43.0, 14.5), (20.6, 48.6, 16), (22.2, 51.0, 16.6), (24.4, 52.3, 16.7), (26.0, 53.6, 16.7), (27.3, 54.6, 16.6), (28.4, 56.0, 14.6), (29.4, 57.3, 11.6), (30.3, 56.8, 9.6), (31.2, 53.4, 9.2), (32.1, 47.6, 9.2), (32.8, 43.4, 9.2), (33.8, 41.5, 9.2)])
_size = track([(18.9, 1.0, 1.0), (20.4, .97, .95), (21.5, .52, .42), (27.4, .5, .4), (28.3, .8, 1.0), (29.3, 1.1, 1.5), (30.4, 1.75, 1.7), (31.3, 2.9, 2.3), (32.1, 3.3, 2.7), (33.8, 3.3, 2.7)])  # scale, leg stretch
_grow = track([(38.25, .15, .5), (39.2, 1.1, 1.8), (40.1, 2.5, 2.5), (40.5, 3.1, 2.7), (40.8, 2.95, 2.6), (41.8, 2.95, 2.6), (43.0, 1.7, 2.35), (45.5, 1.7, 2.35)])
_climb = track([(32.75, 0), (33.45, 24)])  # over the roof and gone


def _phase(f, stride, t0, t1):
    """Stride phase in steps, integrated along a track so that the legs match the speed."""
    t = np.linspace(t0, t1, 900)
    p = np.array([f(x) for x in t])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1) / np.array([stride(x) for x in (t[1:] + t[:-1]) / 2]))]
    return lambda x: float(np.interp(x, t, d))


wall_run = _phase(lambda t: _wall(t)[:1], lambda t: 1.35, 4, 7)
fence_run = _phase(_fence, lambda t: 1.5, 8.2, 12.6)
square_run = _phase(_square, lambda t: 1.3 * max(.42, float(_size(t)[0])), 18.9, 33.8)

LYING = plane((.35, BED, -7.4), (0, 0, -1), (-1, 0, 0))


def over_dog(p):
    """She slides over the dog like a cloth."""
    x, y = p[..., 0] - DOG[0] - .15, p[..., 1]
    s = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
    return 1.95 * s((2.7 - np.abs(x)) / 1.1) * (1 - .45 * s((y - 1.9) / 1.5))


def under_blanket(t):
    return ease(45.6, 46.0, t) * (t < 49.8)


def lying(t):
    lump = .6 * under_blanket(t)  # at night she lies on top of the blanket

    def f(u, v, h):
        p = LYING(u, v, h)
        d = np.clip((np.abs(p[..., 2] + 7.4) - .75) / .7, 0, 1)
        p[..., 1] += lump * (1 - .8 * d * d)
        return p

    return f


def shadow(m, t):
    if t < 4.55:  # asleep; then «Агов!»
        hop = ease(4.12, 4.42, t)
        f = between(lying(t), plane((*_wall(t), -8.68), (1, 0, 0), (0, 1, 0)), hop)
        breath = .025 * sin(2.4 * t)
        md = "sleep" if t < 3.95 else "shock"
        shade(m, f, t, mood=md, size=(1 + breath, .95 - breath), arms=[(-.75, .1), (.5, -.75)] if t < 4.1 else [(-.8, .75), (.8, .75)], wob=.05 * (t < 4), sit=.15)
    elif t < 7.12:
        x, y = _wall(t)
        hurry = ease(5.75, 6.0, t)
        f = plane((x, y + .35 * abs(sin(9 * t)) * (4.7 < t < 5.75), -8.68), (1, 0, 0), (0, 1, 0))
        g = plane((8.6, 6.0, -4.6), (.25, 0, -.97), (.2, .98, 0))
        sill = plane((4.9, 6.0, -5.0), (.25, 0, -.97), (0, 1, 0))  # through the middle of the window
        f = between(f, sill, ease(6.55, 6.85, t)) if t < 6.85 else between(sill, g, (t - 6.85) / .27)
        shade(m, f, t, run=wall_run(t) + .5 if hurry > .5 else None, mood="shock" if t < 5.3 else "joy", face=1, arms=[(-.8, .75 + .15 * sin(22 * t)), (.8, .75 - .15 * sin(22 * t))] if hurry < .5 else None, lean=.12 * hurry, size=(1 - .13 * ease(6.55, 6.85, t) * (1 - ease(6.95, 7.12, t)),) * 2)
    elif t < 8.45:  # down the wall like a slide
        g = plane((8.6, 6.0, -4.6), (.25, 0, -.97), (.2, .98, 0))
        w = plane((6.12, float(_slide(t)[0]), -4.6), (0, 0, -1), (0, 1, 0))
        f = between(g, w, ease(7.12, 7.42, t))
        f = between(f, plane((float(_fence(t)[0]), .1, .16), (1, 0, 0), (0, 1, 0)), ease(8.12, 8.42, t))
        shade(m, f, t, mood="laugh", arms=[(-.75, .7), (.75, .7)], sit=.35, size=(1, 1.08), wob=.09)
    elif t < 12.7:
        x = float(_fence(t)[0])
        back = 10.62 < t < 11.45  # «Перепрошую!»
        f = draped(plane((x, .1, .16), (1, 0, 0), (0, 1, 0)), over_dog)
        shade(m, f, t, run=fence_run(t), mood="laugh" if t < 10.4 else "shy" if back else "joy", face=-1 if back else 1, arms=[(-.55, .95 + .1 * sin(14 * t)), (.5, -.3)] if back else None, lean=0 if back else .13)
    elif 18.9 < t < 33.5:
        x, z = _square(t)
        sx, long = _size(t)
        sy = sx
        left = ease(29.9, 30.2, t)
        d = z - FRONT
        f0 = profile((x, .035, z), (1, 0, 0), [(0, 0, 0), (0, 0, -d), (0, 7.6, -d), (0, 9.25, 9.2 - z), (0, 9.8, 9.08 - z), (0, 14.35, 3.6 - z), (0, 9.8, -2.1 - z)], soft=.1 + .1 * sy)
        up_ = float(_climb(t)[0])
        f = lambda u, v, h: f0(u, v + up_, h)
        md = "joy" if t < 20.8 else "shock" if t < 22.3 else "tired" if t < 25.5 else "shock" if t < 26.7 else "tired" if t < 27.7 else "smile" if t < 28.6 else "laugh"
        jog = 1.0 if t < 27.5 or t > 28.9 else 0
        shade(m, f, t, run=square_run(t) if jog else None, mood=md, face=-1 if left > .5 else 1, size=(float(sx), float(sy)), arms=None if jog else [(-.7, .6 + .1 * sin(6 * t)), (.7, .6 + .1 * sin(6 * t + 2))], lean=.1 * (1 - 2 * left) * jog, blink=1 if abs(t - 23.6) < .07 else 0, wob=.03, leg=float(long))
    elif 38.25 < t < 45.75:
        p = marko_at(t)
        sx, long = _grow(t)
        sy = sx
        f = profile((p[0] + .1, .035, p[2]), (0, 0, 1), [(0, 0, 0), (SIDE - p[0] - .1, 0, 0), (SIDE - p[0] - .1, 9.6, 0)], soft=.35)
        fierce = 39.7 < t < 41.75
        md = "sleep" if t < 39.3 else "angry" if fierce else "laugh" if t < 42.7 else "shy" if t < 44.2 else "yawn" if t < 45.0 else "shy"
        arms = [(-.85, .55 + .06 * sin(17 * t)), (.85, .55 - .06 * sin(17 * t))] if t < 41.9 else [(-.6, .15 - .75 * ease(43.9, 44.1, t) + .75 * ease(44.6, 44.8, t)), (.6, .15 + .1 * sin(4 * t))] if t < 44.2 else [(-.7, -.1), (.22, .55)]
        shade(m, f, t, mood=md, size=(float(sx), float(sy)), arms=arms, wob=.02 + .015 * fierce, look=(-.3, -.8) if t > 42 else (0, -.5), leg=float(long))
    elif t > 45.75:
        stand = plane((-1.2, BED + .25, -8.68), (1, 0, 0), (0, 1, 0))
        f = between(stand, lying(t), ease(47.15, 47.85, t))
        md = "smile" if t < 46.9 else "yawn" if t < 47.7 else "sleep"
        breath = .025 * sin(2.4 * (t - LENGTH))
        lie = ease(47.2, 47.9, t)
        a0 = [(-.6, .8 + .12 * sin(12 * t)), (.55, -.6)] if t < 46.8 else [(-.62, .75), (.62, .8)]
        a1 = [(-.75, .1), (.5, -.75)]
        shade(m, f, t, mood=md, size=(1 + breath * lie, .95 - breath * lie), arms=[tuple(lerp(np.array(p), np.array(q), lie)) for p, q in zip(a0, a1)], wob=.03 + .02 * lie, sit=.15 * lie)
    if t < 4.0 or t > 47.9:  # Zzz
        q = t if t < 10 else t - LENGTH
        for j in range(3):
            u = (.42 * q + j / 3) % 1
            c = V(-3.2 + .5 * u + .15 * sin(5 * u + j), BED + .75 + 1.7 * u, -7.1)
            s = (.12 + .16 * u) * sin(pi * u) ** .5
            _tube(m, [c + s * V(*p, 0) for p in ((-1, 1), (.9, 1), (-.9, -1), (1, -1))], np.full(4, .22 * s), FLAT, ink("#7a5fd0"), n=7)


# ---------- Marko ----------
_way = track([(33.0, 0), (36.0, 6.35), (36.6, 6.9), (41.95, 6.9)])
_dir = unit(V(-5.0, 0, -4.4))
_back = track([(42.0, 0), (42.9, 2.3), (46, 2.3)])


def marko_at(t):
    return MEET - _dir * (6.9 - float(_way(t)[0])) + V(float(_back(t)[0]), 0, 0)


def marko_day(m, t):
    if t < 1.5 or t > LENGTH - .75:  # off to school
        q = t if t < 10 else t - LENGTH
        walk(m, q, marko, V(.35, 5.08, -4.75), yaw=-pi / 2, stride=1.25, cadence=4.4, running=True, turn=.75, id="Marko dash", expression={"happy": 1})
    elif 33.0 < t < 45.6:
        o = marko_at(t)
        turn_ = ease(41.95, 42.35, t)
        yaw0 = np.arctan2(_dir[0], _dir[2])
        if t < 41.95:
            stride = .69
            ph = float(_way(t)[0]) / stride
            yaw = lerp(yaw0, -pi / 2, ease(36.1, 36.6, t))
            side = rot(yaw0) @ V(1, 0, 0)
            feet = steps(ph, lambda j, d: MEET - _dir * (6.9 - np.clip((j + .5) * stride, 0, 6.9)) + side * .17 * d)
            bob, lean = .07 * sin(ph * pi) ** 2, .04
        else:
            stride, D = .77, float(_back(t)[0])
            ph = D / stride
            yaw = lerp(-pi / 2, pi / 2, turn_)
            feet = steps(ph, lambda j, d: MEET + V(np.clip((j + .5) * stride, 0, 2.3), 0, .17 * -d * (1 if t > 42.1 else -1)))
            bob, lean = .07 * sin(ph * pi) ** 2, .05
        fear = ease(36.5, 36.8, t) * (1 - ease(41.2, 41.8, t))
        shake = .02 * sin(55 * t) * fear
        e = mood(t, [(33, "neutral"), (34.4, "sad"), (36.4, "scared"), (40.6, "fear"), (41.9, "surprised"), (42.7, "surprised"), (43.1, "angry"), (43.85, "smile"), (44.7, "laugh")], blinks=(34.0, 35.4, 43.9))
        A = rot(yaw)
        hands = None
        if fear > .3:
            hands = [o + A @ V(.28 * d, 1.75 + .03 * sin(40 * t + d), .5) for d in (-1, 1)]
        elif 43.05 < t < 44.0:
            hands = [o + A @ V(.62 * d, 1.75 + .18 * sin(9 * t), .55) for d in (-1, 1)]
        pose(m, t, marko, o + V(shake, 0, 0), yaw, feet=feet, bob=bob, lean=lean - .1 * fear, hands=hands, nod=.12 * ease(33.5, 34.4, t) * (1 - ease(36.3, 36.6, t)) - .16 * ease(42.4, 43, t), id="Marko" if t < 41.95 else "Marko back", expression=e)
    m.soles.clear()


def marko_bed(m, t):
    if not 45.3 < t < 50.0:
        return
    asleep = ease(46.9, 47.3, t)
    e = mood(t, [(45, "smile"), (46.2, "happy"), (46.9, "smile")])
    if asleep > .4:
        e = {"smile": 1, "blink": asleep}
    slot = _material(m, sleepy, e)
    H = tilt(-.95) @ roll(-.12)
    H = np.array([[0, 0, 0]] * 3, float) if False else rot(.35) @ tilt(-.75) @ roll(.75)
    _head(m, V(-3.15, 6.95, -7.35), H, sleepy, slot, t)
    # Blanket with a boy under it.
    b = .02 * sin(2.4 * t)
    _slab(m, V(-.9, 6.18 + b, -7.4), V(1.95, .62 + b, 1.38), SOLID, ink("#4a7fd6"), e=.45)
    _slab(m, V(-2.55, 6.3 + b, -7.4), V(.32, .56 + b, 1.4), SOLID, ink("#fffaf0"), e=.5)


def animate(m, t):
    marko_day(m, t)
    if 11.6 < t < 20.2:
        school_marko(m, t)
    m.no_shadow()  # whoever has lost a shadow casts none: only the boy above this line
    marko_bed(m, t)
    night = 45.6 < t < 50.0
    if not night:  # the blanket he threw off
        _slab(m, V(.25, 6.2, -6.75), V(.62, .3, .62), SOLID, ink("#4a7fd6"), rot(.4) @ roll(.25), e=.55)
        _slab(m, V(.2, 5.75, -6.05), V(.5, .55, .22), SOLID, ink("#4a7fd6"), rot(.2), e=.55)
    on = t > 45.0 and t < 46.72
    m.shape(V(2.6, 7.15, -8.3), [.52, .3], [0, .62], LAMP if on else SOLID, 0 if on else ink("#ffe39a"), n=25)
    if on:
        m.uniforms.update(flash=.3 * ease(45.1, 45.5, t), burst=(2.6, 7.2, -7.6))
    ring = 1.0 if 3.75 < t < 4.7 else 0.0
    q = 8.05 if t < 40 else lerp(21.0, 32.05, ease(48.9, 50.3, t))
    clock(m, V(1.95, 6.53, -7.75), rot(.25), t, ring, q)
    shadow(m, t)
    if 6.5 < t < 20 or 33 < t < 46:
        the_dog(m, t)
    if 11.4 < t < 20.4:
        school(m, t)
    if 24.6 < t < 29.5:
        x = lerp(49.4, 57.2, ease(24.9, 27.4, t) * .9 + .1 * sat((t - 24.9) / 3))
        snail(m, V(x + .9 * max(0, t - 27.2), 0, 18.0), rot(pi / 2), 1.4 * t, .62)
    for j in range(3):  # birds
        a = .35 * t + j * 2.1
        c = V(40 + 26 * cos(a), 21 + 2 * j, 12 + 20 * sin(a))
        d = V(-sin(a), 0, cos(a))
        f = .5 * sin(9 * t + j)
        s = np.cross(d, up)
        for e in (-1, 1):
            _tube(m, [c, c + s * .6 * e + up * .3 * f, c + s * 1.2 * e + up * (.2 * f - .05)], [.1, .08, .02], SOLID, ink("#fffaf0"), n=7, flat=.5)


def the_dog(m, t):
    if t < 20:
        hit = 9.95 < t
        after = ease(9.95, 10.1, t) * (1 - ease(10.45, 10.7, t))
        dog(m, DOG, rot(pi / 2), t, mood="sleep" if not hit else "shock" if t < 11.0 else "calm", squash=.32 * (1 - ease(9.95, 10.12, t)) + .2 * after, turn=.55 * ease(10.05, 10.4, t))
        return
    run = max(0, t - 41.45)
    x = 24.4 + .5 * ease(36.2, 37.0, t) - .6 * ease(40.2, 40.5, t) - 5 * run ** 1.6 * 1.3
    if x < -2:
        return
    flip = ease(41.3, 41.55, t)
    growl = ease(35.9, 36.2, t) * (1 - ease(39.7, 40.0, t))
    hop = .5 * sin(pi * sat((t - 40.3) / .35)) + .35 * abs(sin(11 * t)) * (run > 0)
    dog(m, V(x, hop, 3.6 + 1.0 * ease(41.4, 42.4, t)), rot(pi / 2 + pi * flip), t, gait=2.6 * t if run > 0 else None, mood="shock" if t > 39.7 else "calm", growl=growl, squash=.35 * ease(39.9, 40.2, t) * (1 - flip))


KX = [76 + 2.5 * i for i in range(6)]
KZ = 4.7


def school_marko(m, t):
    e = mood(t, [(11, "neutral"), (15.7, "surprised"), (16.6, "scared"), (17.9, "smug"), (18.5, "happy")], blinks=(13.2, 14.9, 17.5))
    o = V(KX[3], 0, KZ)
    shrug = ease(17.95, 18.2, t) * (1 - ease(18.9, 19.2, t))
    hands = [o + V(lerp(.5, .85, shrug) * d, lerp(.95, 1.72, shrug), .3) for d in (-1, 1)]
    pose(m, t, marko, o, 0, turn=-.35 * ease(16.5, 16.8, t), nod=.1 * ease(15.8, 16.0, t) * (1 - ease(16.5, 16.7, t)), hands=hands, id="Marko class", expression=e, bank=.05 * shrug)


def school(m, t):
    for i, k in enumerate(kids):
        if k is marko:
            continue
        look = lerp(0, .7 * np.sign(KX[3] - KX[i]), ease(15.5 + .05 * i, 15.9 + .05 * i, t))
        count = ease(13.55 + .16 * i, 13.7 + .16 * i, t) * (1 - ease(13.85 + .16 * i, 14.05 + .16 * i, t))
        o = V(KX[i], 0, KZ)
        hands = [None, o + V(.6, 1.2 + 1.9 * count, .25)] if count > .05 else None
        pose(m, t, k, o, 0, turn=look, bob=.12 * count, hands=hands, expression=mood(t, [(11, "smile"), (13.55 + .16 * i, "happy"), (15.7, "surprised"), (18.3 + .05 * i, "laugh")], blinks=(12.9 + .3 * i, 16.4 + .1 * i)))
    o = V(73.6, 0, 7.6)
    a = lerp(1.0, 2.0, ease(13.5, 14.6, t))
    pt = ease(13.3, 13.6, t) * (1 - ease(18.4, 18.8, t))
    A = rot(1.9)
    hands = [o + A @ V(-.45, 1.5, .45), o + A @ V(.35 + .1 * sin(9 * t), 2.2 + .1 * sin(13 * t), lerp(.3, .95, pt))]
    pose(m, t, teacher, o, 1.9, turn=lerp(.35, -.05, ease(13.5, 14.7, t)), hands=hands, expression=mood(t, [(11, "smile"), (15.4, "surprised"), (16.4, "squint"), (18.3, "shock")], blinks=(13.0, 14.7)))


# ---------- the one and only shot ----------
LOOP = (V(2.5, 8.8, -1.9), V(-.7, 7.15, -5.1), 54, 2)


def follow(t, off, aim=(0, 1.7, 0), fov=55, bank=0):
    p = V(float(_fence(t)[0]), 0, 0)
    return t, p + V(*off), p + V(*aim), fov, bank


def kid(t, off, aim=(0, 2, 0), fov=52, bank=0):
    p = marko_at(t)
    return t, p + V(*off), p + V(*aim), fov, bank


def row(t, e, a, fov=55, bank=0):
    return t, V(*e), V(*a), fov, bank


keys = [
    row(-1.5, (2.2, 8.0, -4.4), (5.9, 7.7, -4.5), 54, 0),
    row(-.75, (3.3, 8.4, -2.8), (2.2, 7.4, -7.0), 56, 5),
    (0, *LOOP),
    row(.6, (1.3, 9.0, -2.6), (-1.6, 6.7, -6.4), 52, -2),
    row(1.4, (.1, 9.7, -3.6), (-1.1, 6.3, -7.2), 54, -5),
    row(2.5, (-1.7, 9.5, -4.0), (-1.35, 6.3, -7.3), 53, 0),
    row(3.4, (-3.1, 8.8, -4.2), (-1.6, 6.2, -7.4), 52, 5),
    row(3.95, (-2.7, 8.3, -3.8), (-1.7, 6.0, -7.7), 52, 3),
    row(4.35, (-1.9, 7.8, -3.4), (-1.9, 7.0, -8.4), 53, 2),
    row(4.9, (-.7, 7.6, -3.2), (-1.9, 7.45, -8.6), 52, 0),
    row(5.7, (1.0, 7.7, -3.2), (-1.3, 7.45, -8.6), 54, -4),
    row(6.25, (3.0, 8.0, -3.6), (.9, 7.3, -8.4), 58, -6),
    row(6.6, (5.2, 8.0, -4.2), (3.3, 7.3, -7.0), 66, -3),
    row(6.9, (9.2, 8.1, -4.1), (5.4, 7.3, -5.0), 64, 2),
    row(7.35, (12.6, 7.6, -2.4), (6.8, 6.6, -4.6), 60, 6),
    row(7.75, (13.8, 5.4, 2.4), (6.6, 4.0, -4.2), 56, 8),
    row(8.15, (14.4, 3.2, 5.6), (8.6, 1.9, -1.8), 56, 4),
    row(8.55, (15.0, 2.3, 6.6), (12.6, 1.7, 0), 56, 0),
    follow(9.0, (2.0, 2.0, 5.8), (.3, 1.6, 0), 58, -3),
    follow(9.5, (.6, 1.8, 5.8), (1.0, 1.55, .3), 58, -4),
    follow(9.95, (1.6, 2.3, 7.0), (.6, 1.4, .8), 56, 0),
    follow(10.4, (2.2, 2.6, 7.2), (-1.0, 1.4, .6), 56, 4),
    follow(10.9, (1.8, 2.1, 5.4), (-.5, 1.55, .2), 54, 3),
    follow(11.35, (3.0, 3.2, 6.0), (.2, 1.7, 0), 56, -4),
    row(11.75, (41, 9.5, 14.5), (50, 8.6, 8.5), 62, -9),
    row(12.15, (53, 15.5, 18), (68, 7, 5), 64, -4),
    row(12.6, (66, 10.5, 18.5), (77, 2.8, 4.5), 60, 4),
    row(13.1, (72.8, 4.8, 15.8), (77, 2.0, 4.7), 58, 5),
    row(13.6, (75.6, 3.4, 12.8), (77.2, 1.8, 4.7), 58, 0),
    row(14.4, (86.0, 3.6, 13.0), (85.6, 1.8, 4.7), 58, -3),
    row(15.1, (85.0, 8.4, 25.0), (83.1, 1.3, 4.6), 63, -2),
    row(15.9, (82.6, 7.8, 24.6), (83.0, 1.2, 4.6), 62, 2),
    row(16.6, (82.0, 4.0, 11.6), (83.3, 1.9, 4.6), 52, 2),
    row(17.3, (82.2, 3.1, 9.2), (83.5, 2.1, 4.7), 48, 0),
    row(18.05, (83.9, 2.9, 8.9), (83.5, 2.1, 4.7), 48, -3),
    row(18.55, (84.6, 3.4, 10.4), (83.2, 2.0, 4.9), 52, -4),
    row(19.2, (75.5, 11.0, 20), (56, 2.0, 14), 60, -8),
    row(19.75, (61.5, 11.0, 25), (47.0, 0, 14.6), 56, -4),
    row(20.6, (53.8, 7.4, 23.0), (49.4, 0, 16.4), 52, 0),
    row(21.6, (52.4, 5.4, 20.6), (51.0, 0, 17.0), 48, 3),
    row(22.8, (50.3, 3.6, 18.8), (51.7, -.1, 16.8), 47, 4),
    row(24.2, (54.0, 3.1, 19.0), (52.6, -.1, 16.8), 47, -4),
    row(25.2, (54.6, 3.3, 20.6), (53.0, 0, 17.0), 50, 0),
    row(26.3, (56.4, 3.2, 21.6), (54.4, 0, 17.0), 50, 3),
    row(27.3, (57.4, 3.6, 21.6), (55.4, -.4, 16.6), 50, 2),
    row(28.3, (58.2, 3.4, 21.6), (56.4, .1, 13.0), 54, 0),
    row(29.2, (58.4, 2.4, 22.6), (57.2, 1.3, 9.0), 58, -4),
    row(30.1, (55.6, 2.6, 25.0), (56.4, 2.7, 8.3), 60, -5),
    row(31.0, (49.6, 5.4, 29.0), (53.4, 4.6, 8.0), 60, -3),
    row(31.9, (41.4, 11.0, 31.0), (47.6, 5.6, 8.0), 60, 4),
    row(32.7, (32.6, 14.5, 26.0), (42.0, 5.6, 7.8), 60, 9),
    row(33.4, (27.0, 9.0, 16.0), (36.6, 3.4, 7.6), 56, 6),
    kid(34.1, (-7.4, 3.0, 3.6), (0, 1.6, 0), 48, 2),
    kid(35.0, (-5.4, 2.4, 1.6), (0, 1.75, 0), 48, -2),
    row(35.55, (28.2, 2.6, 7.2), (30.8, 1.6, 4.0), 54, -4),
    row(36.05, (29.6, 2.6, 8.0), (26.0, 1.3, 3.7), 56, 0),
    row(36.9, (29.8, 1.8, 6.4), (25.4, 1.3, 3.6), 52, 4),
    row(37.45, (26.2, 2.4, 8.6), (28.6, 1.5, 3.7), 56, 0),
    row(38.2, (21.8, 3.3, 7.8), (30.6, 1.0, 3.7), 54, -4),
    row(39.1, (20.4, 3.4, 7.2), (31.6, 1.3, 3.7), 56, -3),
    row(40.0, (19.0, 3.2, 6.8), (32.6, 2.3, 3.7), 60, 0),
    row(40.7, (18.4, 3.0, 6.9), (32.8, 2.7, 3.7), 61, 3),
    row(41.2, (20.4, 3.1, 8.6), (28.0, 2.2, 3.8), 58, 3),
    row(41.65, (23.4, 3.2, 9.8), (22.9, 1.3, 4.2), 58, -3),
    row(42.0, (25.0, 3.1, 9.5), (21.4, 1.2, 4.6), 56, -4),
    row(42.35, (26.4, 3.1, 9.0), (18.6, 1.3, 4.4), 54, -3),
    row(43.1, (28.6, 3.0, 7.6), (35.4, 2.2, 3.7), 55, 2),
    row(43.7, (29.8, 2.9, 6.6), (36.4, 2.3, 3.6), 54, 1),
    row(44.3, (29.6, 3.1, 7.2), (36.0, 2.3, 3.5), 54, 3),
    row(44.8, (27.6, 4.6, 7.6), (35.0, 2.6, 2.6), 57, 3),
    row(45.35, (19.0, 10.6, 2.0), (10.0, 7.4, -5.2), 62, -5),
    row(45.75, (11.2, 8.7, -3.8), (4.0, 7.5, -6.0), 62, -6),
    row(46.05, (5.6, 8.1, -4.5), (0, 7.3, -7.4), 60, -4),
    row(46.5, (2.4, 8.2, -3.2), (-1.4, 7.1, -7.8), 57, 0),
    row(47.2, (.6, 8.5, -2.7), (-1.6, 7.1, -7.8), 57, 2),
    row(48.2, (-1.3, 9.4, -3.2), (-2.0, 6.5, -7.4), 53, 0),
    row(48.8, (-.6, 8.6, -4.0), (-.4, 6.8, -7.6), 50, -3),
    row(49.3, (.2, 7.9, -4.7), (2.1, 6.8, -7.9), 48, -2),
    row(49.9, (1.5, 7.9, -4.9), (5.9, 7.6, -4.9), 52, 2),
    row(LENGTH - 1.5, (2.2, 8.0, -4.4), (5.9, 7.7, -4.5), 54, 0),
    row(LENGTH - .75, (3.3, 8.4, -2.8), (2.2, 7.4, -7.0), 56, 5),
    (LENGTH, *LOOP),
    row(LENGTH + .6, (1.3, 9.0, -2.6), (-1.6, 6.7, -6.4), 52, -2)]
shot = Shot("day", 0, keys, "noon", ((0, 0, 0), 44), .11, fast=((0, .9), (6.0, 13.2), (18.6, 20.4), (28.5, 33.6), (35.6, 36.4), (41, 42.4), (44.6, 46.4), (50.2, LENGTH)))

cues = [(.05, "step"), (.3, "step"), (.55, "step"), (1.2, "thump"), (2.4, "wind"), (3.75, "chime"), (3.95, "chime"), (4.15, "whoosh"), (4.4, "thump"), (5.95, "whoosh"), (6.75, "whoosh"), (7.15, "pass"), (7.45, "thump"), (7.6, "ski"), (8.2, "bloop"), (8.4, "pass"), (8.9, "step"), (9.2, "step"), (9.5, "step"),
        (9.95, "bloop"), (10.15, "bloop"), (11.5, "whoosh"), (12.1, "pass"), (12.9, "chime"), *[(13.6 + .16 * i, "click") for i in range(6)], *[(15.1 + .14 * i, "bloop") for i in range(5)], (16.4, "crack"), (18.2, "chime"), (19.0, "whoosh"), (19.6, "pass"), (21.0, "chime"), (21.4, "bloop"), (23.4, "bloop"),
        (25.3, "ski"), (26.6, "chime"), (27.6, "wind"), (28.3, "whoosh"), (29.6, "rumble"), (30.7, "thump"), (31.3, "rumble"), (31.6, "thump"), (32.4, "thump"), (32.6, "whoosh"), (33.5, "wind"), (34.0, "step"), (34.7, "step"), (35.4, "step"), (36.2, "rumble"), (37.0, "crack"), (37.5, "whoosh"), (38.4, "rumble"), (39.4, "rumble"),
        (40.35, "thump"), (40.4, "crack"), (41.4, "whoosh"), (41.6, "step"), (41.8, "step"), (42.0, "step"), (42.2, "step"), (43.0, "bloop"), (44.1, "bloop"), (45.0, "whoosh"), (45.6, "pass"), (46.72, "click"), (47.3, "wind"), (48.9, "click"), (49.2, "click"), (49.5, "click"), (50.1, "chime"), (50.5, "whoosh")]

scene = Scene(length=LENGTH, shots=[shot], world=world, animate=animate, cast=CAST, cues=tuple(sorted(cues)), music=1.1, shader=SHADER, sun=sun)
