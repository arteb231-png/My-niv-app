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
    dict(eyes="dot", brows="bushy", browColor="#f2efe8", extras=["wrinkles", "beard"]), tee("#f4efe2"), dict(type="trousers", color="#3f5878"), dict(type="boots", color="#5a3c28"))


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
