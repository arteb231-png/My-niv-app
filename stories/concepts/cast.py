"""A cast written from scratch for the three concepts: own bodies, own clothes, own hair and headgear built in Kit."""
from math import pi, sin, cos
import numpy as np
from engine import props as P
from engine.characters import head_form, load, measure
from engine.core import V, rot, tilt, roll
from engine.kit import Kit, GLOW, SHINY, CLOTH, GLASS, shade
from engine.moves import act
INK = P.INK


def who(name, body, shape, skin, hair, face, top, bottom, shoes, *wear):
    return load(dict(name=name, body=body, head=dict(shape=shape, skin=skin, hair=hair), face=face,
                     clothes=dict(top=top, bottom=bottom, shoes=shoes), accessories=list(wear)))

plain = dict(band=False, panel=False, cuffs=False, emblem=None, stripes=False, dots=False)
tee = lambda c, **p: dict(type="tee", color=c, pattern=dict(plain, **p))
none = dict(style="none", color="#3a2a20")

DWAYNE = who("Dwayne", dict(torso=.34, torsoW=.82, thigh=.31, shin=.31, upperArm=.23, foreArm=.23), "tallOval", "#eec39c",
    dict(style="short", color="#a8763e"), dict(eyes="button", brows="thin", extras=[]), dict(type="hoodie", color="#1f8f8a"), dict(type="trousers", color="#1f8f8a"), dict(type="sneakers", color="#f4f0e6"))
MARLENE = who("Marlene", dict(torso=.31, torsoW=1.2, thigh=.25, shin=.24), "wide", "#8a5636", none,
    dict(eyes="sleepy", brows="thin", extras=[]), dict(type="jacket", color="#d8a032"), dict(type="skirt", color="#6b2f4a", length=.4), dict(type="shoes", color="#6b2f4a"))
EARL = who("Earl", dict(torso=.36, torsoW=1.55, thigh=.25, shin=.24, limbW=1.2), "square", "#e9b48e", dict(style="short", color="#7a3f22"),
    dict(eyes="dot", brows="bushy", browColor="#7a3f22", extras=["beard"]), tee("#8e3b32", stripes="#31476b"), dict(type="trousers", color="#4f6484"), dict(type="boots", color="#6b4a2e"))
KAYLA = who("Kayla", dict(torso=.28, torsoW=.86, thigh=.29, shin=.28), "egg", "#f2cfae", dict(style="twobuns", color="#e46fa4"),
    dict(eyes="oval", brows="thin", extras=["freckles"]), dict(type="hoodie", color="#b9a5dc"), dict(type="shorts", color="#3d3d55"), dict(type="boots", color="#efe9dc"))
DOT = who("Dot", dict(torso=.28, torsoW=1.3, thigh=.2, shin=.2, upperArm=.19, foreArm=.19), "circle", "#f0cfb2", dict(style="short", color="#e9e4f0"),
    dict(eyes="dot", brows="thin", browColor="#b9a9b5", extras=["wrinkles"]), dict(type="dress", color="#3fa7a0", pattern=dict(plain, dots="#f7e6b0")), dict(type="none"), dict(type="shoes", color="#f08ab0"))
BRAD = who("Brad", dict(torso=.35, torsoW=1.05, thigh=.3, shin=.3), "tallOval", "#f0b893", dict(style="balding", color="#5a4030"),
    dict(eyes="oval", brows="brush", browColor="#5a4030", extras=["moustache-small"]), tee("#f0d264", stripes="#fbf6e6"), dict(type="shorts", color="#8aa0b8"), dict(type="sneakers", color="#fbf8f0"))
MILO = who("Milo", dict(torso=.23, torsoW=.95, thigh=.18, shin=.17, upperArm=.16, foreArm=.16), "circle", "#b9794e", dict(style="curls", color="#2a1a14"),
    dict(eyes="button", brows="brush", extras=["freckles"]), dict(type="hoodie", color="#c3c8d2"), dict(type="trousers", color="#c3c8d2"), dict(type="boots", color="#e8622c"))
HANK = who("Hank", dict(torso=.31, torsoW=1.32, thigh=.235, shin=.225, limbW=1.15), "egg", "#dfa57f", dict(style="balding", color="#f2efe8"),
    dict(eyes="dot", brows="bushy", browColor="#f2efe8", extras=["wrinkles", "beard"]), tee("#b8503a"), dict(type="trousers", color="#3f5878"), dict(type="boots", color="#5a3c28"))


def gear(m, spec, r):
    """Kit in the frame of the head: one unit is the half height of the skull."""
    h = head_form(spec).reshape(-1, 3).max(0) * measure(spec).skull
    w = float((h[0] + h[2]) / 2) * 1.03
    return Kit(m, r.head, R=r.axes @ np.diag([1, 1 + 0.8 * (h[1] / w - 1), 1]), s=w)


def bandana(k, c="#c2303a"):
    u = np.linspace(-1, 1, 21)
    rows = []
    for v in np.linspace(0, 1, 9):
        a = u * (1.5 - 0.55 * v)
        rows.append(np.stack((0.93 * np.sin(a), np.full(21, -0.02 - 0.98 * v) + 0.1 * np.abs(u) * (1 + 2.5 * v), 1.0 * np.cos(a) * (1 - 0.1 * v) + 0.06 + 0.02 * np.sin(9 * u + 4 * v)), 1))
    k.sheet(rows, c, CLOTH)
    for i in range(13):
        a, v = -1.0 + 0.5 * (i % 5) + 0.25 * (i // 5 % 2), 0.16 + 0.27 * (i // 5)
        k.ball(0.94 * np.sin(a), -0.02 - 0.98 * v + 0.07, 1.01 * np.cos(a) + 0.07, 0.045, "#fbf3e4", n=9, rows=7)
    for s in (-1, 1):
        k.path([(0.25 * s * i / 2, -0.15 - 0.22 * i, -1.05 - 0.07 * i) for i in range(3)], [0.11, 0.13, 0.05], c, CLOTH, bend=True)


def beehive(k, c="#b5472a"):
    for i in range(7):  # coils of hair
        y, q = 0.52 + 0.27 * i, (1.06, 1.1, 1.05, 0.95, 0.8, 0.6, 0.34)[i]
        k.ball(0.03 * (-1) ** i, y, -0.14, (q, 0.24, q * 0.95), shade(c, 0.07 * (i % 2)), n=33)
    k.ball(0, 0.2, -0.3, (1.06, 0.85, 0.85), c)
    for s in (-1, 1):
        k.path([(0.92 * s, 0.5, 0.25), (1.03 * s, 0.05, 0.28), (0.95 * s, -0.28, 0.33)], [0.13, 0.1, 0.03], c, bend=True)
        k.ball(1.02 * s, -0.5, 0.1, 0.12, "#f5c542", SHINY)
        q = [(0.1 * s, 0.14, 1.06), (0.62 * s, 0.1, 0.93), (0.86 * s, 0.38, 0.75), (0.5 * s, 0.36, 1.0), (0.1 * s, 0.28, 1.07), (0.1 * s, 0.14, 1.06)]
        k.path(q, 0.045, "#1f9fa0", SHINY)
    k.rod((-0.1, 0.24, 1.07), (0.1, 0.24, 1.07), 0.04, "#1f9fa0", SHINY)
    k.rod((0.45, 1.5, 0.55), (1.25, 2.2, 0.5), 0.05, "#f2c53d")  # a pencil kept in the hair


def trucker(k, c="#e8e2d2", brim="#2f6b52"):
    k.ball(0, 0.5, 0, (1.04, 0.72, 1.04), brim)
    k.soft(0, 0.82, 0.62, 1.35, 0.82, 0.6, c, e=0.5)
    k.label(0, 0.84, 0.93, 0.95, 0.42, "HONK", c)
    k.soft(0, 0.42, 1.2, 1.45, 0.1, 0.95, brim, e=0.5)
    k.ball(0, 1.22, 0, 0.09, brim)


def curlers(k):
    for j, (y, z, n) in enumerate(((0.98, 0.3, 3), (1.08, -0.15, 3), (0.72, 0.68, 3))):
        for i in range(n):
            x = (i - 1) * 0.62
            q = k.sub(x, y - 0.16 * abs(i - 1), z, R=roll(-0.35 * (i - 1)) @ roll(pi / 2))
            q.can(0, -0.27, 0, 0.21, 0.54, "#f08ab0", SHINY, n=17)
            for e in (-1, 1):
                q.can(0, 0.25 * e - 0.02, 0, 0.235, 0.05, "#c65a86", SHINY, n=17)
            q.can(0, -0.3, 0, 0.12, 0.6, "#e9e4f0", n=13)
    for s in (-1, 1):
        k.path([(s * 0.42 + 0.33 * cos(a), 0.06 + 0.3 * sin(a), 1.0 - 0.12 * abs(s * 0.42 + 0.33 * cos(a))) for a in np.linspace(0, 2 * pi, 25)], 0.045, "#c2303a", SHINY)


def visor(k, c="#f6f3ea"):
    k.turn(0, 0.42, 0, [1.0, 1.06, 1.03, 0.97], [0, 0.02, 0.26, 0.28], c, CLOTH, depth=1.04)
    k.soft(0, 0.46, 1.25, 1.6, 0.08, 1.0, "#2f9a63", SHINY, e=0.5)
    k.label(0, 0.58, 1.1, 0.7, 0.22, "HOA", c)


def box_helmet(k):
    """A space helmet made of a cardboard box, foil and two kitchen sieves."""
    C = "#b98a58"
    for s in (-1, 1):
        k.box(1.22 * s, 0.12, 0, 0.08, 2.5, 2.4, C)
        k.can(1.26 * s, 0.1, 0, 0.36, 0.12, "#c9ccd6", SHINY, R=roll(-s * pi / 2))
        k.ball(1.38 * s, 0.1, 0, 0.16, "#c2303a", SHINY)
    k.box(0, 1.36, 0, 2.5, 0.08, 2.4, shade(C, 0.08))
    k.box(0, 0.12, -1.2, 2.5, 2.5, 0.08, C)
    for x, y, w, h in ((0, 1.16, 2.5, 0.46), (0, -0.98, 2.5, 0.3), (-1.06, 0.1, 0.38, 2.4), (1.06, 0.1, 0.38, 2.4)):
        k.box(x, y, 1.2, w, h, 0.08, shade(C, 0.05))
    for x, y, w, h in ((0, 0.93, 1.9, 0.1), (0, -0.83, 1.9, 0.1), (-0.89, 0.05, 0.1, 1.8), (0.89, 0.05, 0.1, 1.8)):
        k.box(x, y, 1.27, w, h, 0.05, "#d5d9e2", SHINY)
    k.label(0, 1.18, 1.25, 1.5, 0.34, "NASA-ish", C)
    k.box(-0.7, 1.41, 0.2, 0.5, 0.03, 1.9, "#d5d9e2", SHINY)
    k.path([(0.75, 1.4, 0), (0.75, 2.0, 0), (0.85, 2.3, 0)], 0.035, "#8f939f", SHINY)
    k.ball(0.86, 2.36, 0, 0.14, "#c2303a", SHINY)
    k.path([(0.9, -0.95, 1.1), (1.25, -1.5, 1.3), (1.1, -2.1, 0.9), (0.85, -2.3, -0.3)], 0.15, "#c9ccd6", SHINY, bend=True)


def clipboard(k):
    k.box(0, 0, 0, 0.62, 0.85, 0.04, "#8a5836")
    k.box(0, -0.03, 0.03, 0.54, 0.72, 0.02, "#fdfbf2")
    k.soft(0, 0.4, 0.04, 0.3, 0.1, 0.06, "#8f939f", SHINY)
    for i in range(6):
        k.box(0, 0.24 - 0.1 * i, 0.043, 0.42, 0.018, 0.005, "#8a8594")


def iced(k):
    k.can(0, -0.2, 0, 0.13, 0.46, "#a9754a", SHINY, top=0.18)
    k.can(0, 0.26, 0, 0.19, 0.05, "#f4f4f0", SHINY)
    k.rod((0.03, 0.2, 0), (0.1, 0.62, 0), 0.025, "#2f9a63", SHINY)


def straps(m, r, spec, c="#b0392f"):
    pass
LOU = who("Lou", dict(torso=.34, torsoW=1.45, thigh=.25, shin=.24, limbW=1.1), "wide", "#c98a5e", dict(style="balding", color="#3a2a22"),
    dict(eyes="dot", brows="bushy", browColor="#3a2a22", extras=["moustache-small"]), tee("#3f8fd0", stripes="#fbf6e6"), dict(type="shorts", color="#c9a36a"), dict(type="sneakers", color="#f4f0e6"))
NORA = who("Nora", dict(torso=.3, torsoW=.95, thigh=.29, shin=.29), "egg", "#7a4a30", dict(style="bun", color="#1f1614"),
    dict(eyes="oval", brows="thin", extras=[]), tee("#e46fa4"), dict(type="trousers", color="#3d3d55"), dict(type="sneakers", color="#9fe0d0"))


def glitter(k, seed=4, n=70):
    """Pink sparkles stuck all over a head."""
    g = np.random.default_rng(seed)
    for i in range(n):
        a, y = g.uniform(-2.2, 2.2), g.uniform(-0.55, 0.98)
        r = 1.05 * np.sqrt(max(0.05, 1 - min(1, abs(y)) ** 2.4))
        k.box(r * np.sin(a), y, r * np.cos(a), 0.085, 0.085, 0.03, ("#ff6fb5", "#ffd0e6", "#ffe27a", "#f0419a")[i % 4], SHINY, R=roll(g.uniform(0, 3)) @ tilt(g.uniform(-0.6, 0.6)))


def kid(name, skin, hair, face, top, bottom, shoes):
    return who(name, dict(torso=.23, torsoW=.95, thigh=.18, shin=.17, upperArm=.16, foreArm=.16), "circle", skin, hair, face, top, bottom, shoes)


TIN = kid("Tin", "#f2c9a8", dict(style="short", color="#c98a3e"), dict(eyes="button", brows="thin", extras=["freckles"]), dict(type="hoodie", color="#9aa3b5"), dict(type="trousers", color="#7d8698"), dict(type="boots", color="#5a6274"))
FIN = kid("Fin", "#8a5636", dict(style="curls", color="#1f1614"), dict(eyes="oval", brows="brush", extras=[]), dict(type="hoodie", color="#6f8fae"), dict(type="trousers", color="#6f8fae"), dict(type="sneakers", color="#f4f0e6"))
PICO = kid("Pico", "#d9a070", dict(style="short", color="#2a1a14"), dict(eyes="button", brows="thin", extras=[]), tee("#c2452f"), dict(type="trousers", color="#7a4a2c"), dict(type="sneakers", color="#f2c53d"))


def tin_head(k):
    """A robot made of a cooking pot, bolts and a bulb."""
    C = "#aab2c2"
    k.turn(0, 0.28, 0, [1.12, 1.16, 1.14, 0.9, 0.001], [0, 0.1, 0.95, 1.08, 1.1], C, SHINY, n=41)
    k.turn(0, 0.26, 0, [1.13, 1.22, 1.22, 1.13], [0, 0.02, 0.14, 0.16], "#8f98aa", SHINY, n=41)
    for i in range(14):
        a = 2 * pi * i / 14
        k.ball(1.2 * np.sin(a), 0.34, 1.2 * np.cos(a), 0.06, "#e8c65a", SHINY, n=9, rows=6)
    for s in (-1, 1):
        k.can(1.1 * s, -0.05, 0, 0.34, 0.2, "#e0793a", SHINY, R=roll(-s * pi / 2))
        k.can(1.28 * s, -0.05, 0, 0.14, 0.14, "#8f98aa", SHINY, R=roll(-s * pi / 2))
    k.rod((0, 1.35, 0), (0, 1.75, 0), 0.05, "#8f98aa", SHINY)
    k.ball(0, 1.85, 0, 0.16, "#ff5a4a", GLOW)
    for i in range(3):
        k.box(-0.3 + 0.3 * i, 0.82, 1.13, 0.16, 0.16, 0.06, ("#ff6a5a", "#ffd84a", "#6fd08a")[i], GLOW)


def tin_chest(k):
    """The box on the chest: dials, a grille, a strip of tape."""
    k.soft(0, 0, 0, 0.78, 0.72, 0.6, "#aab2c2", SHINY, e=0.12)
    k.box(0, 0.1, 0.305, 0.6, 0.34, 0.02, "#5a6274", SHINY)
    for i in range(3):
        k.can(-0.19 + 0.19 * i, 0.16, 0.31, 0.065, 0.03, ("#ffd84a", "#6fd08a", "#ff6a5a")[i], GLOW, R=tilt(pi / 2), n=17)
    for i in range(4):
        k.box(0, 0.05 - 0.04 * i, 0.32, 0.5, 0.014, 0.02, "#2a2d38")
    k.box(0.05, -0.22, 0.31, 0.5, 0.09, 0.012, "#e6e9f0", R=roll(0.06))


def shark_head(k):
    """A hood with a fin, eyes and two rows of felt teeth."""
    C = "#6f8fae"
    u = np.linspace(-pi * 0.78, pi * 0.78, 41)
    rows = [np.stack((r * np.sin(u), np.full(41, y) + 0.0 * u, -r * np.cos(u) * 1.0), 1) for y, r in ((-0.95, 0.95), (-0.5, 1.1), (0.0, 1.17), (0.5, 1.1))]
    k.sheet(np.stack(rows), C, CLOTH)
    k.turn(0, 0.5, 0.08, [1.12, 1.08, 0.86, 0.5, 0.001], [0, 0.3, 0.66, 0.84, 0.9], C, CLOTH, n=41)
    k.soft(0, 0.82, 0.78, 1.7, 0.6, 0.9, C, CLOTH, e=0.7)
    for i in range(9):
        a = -0.95 + 1.9 * i / 8
        k.turn(1.06 * np.sin(a), 0.62, 1.16 * np.cos(a), [0.12, 0.001], [0, 0.26], "#fbf6e6", CLOTH, R=tilt(pi), n=5)
    for s in (-1, 1):
        k.ball(0.66 * s, 1.0, 0.86, 0.17, "#fbf6e6", SHINY); k.ball(0.7 * s, 1.0, 1.0, 0.09, "#26242e", SHINY)
        for i in range(3):
            k.box(1.15 * s, 0.1 - 0.0 * i, -0.3 - 0.16 * i, 0.03, 0.4, 0.05, "#4f6f8e", R=tilt(0.3))
    k.sheet([[(0.06 * q, 1.2 + 0.95 * v, -0.55 * v * v + 0.35 * (1 - v) * w) for w in (1, -1.6)] for q in (-1, 1) for v in np.linspace(0, 1, 5)][:5], C, CLOTH)
    for q in (-0.07, 0.07):
        k.sheet([[(q * (1 - v), 1.25 + 0.95 * v, 0.45 * (1 - v) - 0.65 * v), (q * (1 - v), 1.15 + 1.05 * v, -0.75 * (1 - v) - 0.75 * v)] for v in np.linspace(0, 1, 7)], C, CLOTH)


def taco(k):
    """The shell, the lettuce, the cheese. The kid is the filling."""
    a = np.linspace(-0.28, pi + 0.28, 33)
    for s in (-1, 1):
        rows = [np.stack((1.02 * r0 * np.cos(a), 1.06 * r0 * np.sin(a), np.full(33, s * (0.26 + 0.24 * r0 ** 1.5))), 1) for r0 in np.linspace(0.02, 1, 7)]
        k.sheet(np.stack(rows), "#e8b04a", CLOTH)
        k.path([(1.02 * np.cos(b), 1.06 * np.sin(b), s * 0.5) for b in a], 0.04, "#d99a34", CLOTH)
        g = np.random.default_rng(3 + s)
        for i in range(16):
            b, q = g.uniform(0.1, 3.0), g.uniform(0.2, 0.9)
            k.ball(q * np.cos(b), q * np.sin(b), s * (0.275 + 0.24 * q ** 1.5), (0.045, 0.045, 0.02), "#c98a2a", n=7, rows=5)


def taco_hat(k):
    """Lettuce, cheese and a tomato round the head."""
    for i in range(26):
        a = 2 * pi * i / 26
        k.ball(1.0 * np.sin(a), 0.62 + 0.1 * np.sin(5 * a), 1.0 * np.cos(a), (0.24, 0.13, 0.24), ("#7fb84a", "#9fd05a", "#5f9a3a")[i % 3], CLOTH, n=13, rows=7)
    for i in range(16):
        a = 2 * pi * i / 16 + 0.2
        k.box(0.8 * np.sin(a), 0.86, 0.8 * np.cos(a), 0.09, 0.07, 0.6, "#f7c83a", CLOTH, R=rot(a) @ tilt(0.5))
    for i in range(6):
        a = 2 * pi * i / 6
        k.ball(0.55 * np.sin(a), 1.0, 0.55 * np.cos(a), (0.22, 0.14, 0.22), "#d8402f", SHINY)
    k.ball(0, 1.02, 0, (0.55, 0.22, 0.55), "#8a4a2c", CLOTH)
