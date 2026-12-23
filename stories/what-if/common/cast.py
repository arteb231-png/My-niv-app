"""The new heroes: Zoia with the remote, the robot Hvyntyk, the neighbour Zenon with his coffee."""

from math import cos, pi, sin

import numpy as np
from engine.animation import gesture
from engine.characters import _ink, load, measure
from engine.core import V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from kit import FLAT, GLOW, cube, orb, stamp, tube, turned, turnery

ZOIA = load({
    "name": "zoia",
    "body": {"torso": 0.24, "upperArm": 0.18, "foreArm": 0.18, "thigh": 0.19, "shin": 0.19, "headR": 0.21, "torsoW": 0.95, "limbW": 0.95, "handSize": 1.0},
    "head": {"shape": "circle", "skin": "#f7dcc0", "hair": {"style": "twobuns", "color": "#ff7a3c", "ribbon": "#22b8c4"}},
    "face": {"eyes": "button", "brows": "brush", "blush": 1.5, "extras": ["freckles"]},
    "clothes": {"top": {"type": "hoodie", "color": "#ffd02e", "pattern": {"emblem": "star"}}, "bottom": {"type": "shorts", "color": "#1fa3ad"},
                "shoes": {"type": "sneakers", "color": "#f04e6e"}},
    "accessories": [],
})
ZENON = load({
    "name": "zenon",
    "body": {"torso": 0.36, "upperArm": 0.25, "foreArm": 0.25, "thigh": 0.32, "shin": 0.32, "headR": 0.19, "torsoW": 1.12, "limbW": 0.85},
    "head": {"shape": "egg", "skin": "#f0cfae", "hair": {"style": "balding", "color": "#8d8fa3"}},
    "face": {"eyes": "sleepy", "brows": "bushy", "blush": 0.8, "extras": ["moustache", "wrinkles"]},
    "clothes": {"top": {"type": "dress", "color": "#7b4bb3", "pattern": {"band": True, "dots": True}}, "bottom": {"type": "none", "length": 0.34, "flare": 0.08},
                "shoes": {"type": "shoes", "color": "#ff8fae"}},
    "accessories": [],
})


# ---------- the robot ----------
def _shell(m):
    turnery(m, (0, 0, 0), [0.01, 0.42, 0.66, 0.74, 0.70, 0.52, 0.01], [-0.62, -0.56, -0.32, 0.0, 0.34, 0.56, 0.62], "#eef3f7", n=41)
    turnery(m, (0, 0, 0), [0.70, 0.765, 0.765, 0.70], [-0.20, -0.17, -0.08, -0.05], "#22b8c4", n=41)
    # A bolt: six-sided head with a slot on top, a thread below.
    turnery(m, (0, 0.55, 0), [0.01, 0.50, 0.56, 0.56, 0.50, 0.01], [0.0, 0.0, 0.05, 0.24, 0.30, 0.30], "#8fa3b8", n=7)
    cube(m, (0, 0.86, 0), (0.80, 0.05, 0.14), "#3a4458")
    for i in range(4):
        r = 0.36 - 0.075 * i
        turnery(m, (0, -0.68 - 0.17 * i, 0), [0.6 * r, r, r, 0.6 * r], [-0.08, -0.03, 0.03, 0.08], "#8fa3b8", n=25)
    orb(m, (0, -1.32, 0), (0.07, 0.12, 0.07), "#8fa3b8", n=11)
    m.ball(V(0, 0.08, 0.30), V(0.60, 0.42, 0.50), 18, _ink("#1c2438"), n=33, m=21)  # screen
    for d in (-1, 1):
        orb(m, (0.76 * d, 0.05, 0), (0.12, 0.18, 0.18), "#ff8a3c", n=15)


def robot(m, t, p, R=eye3, face="calm", s=1.0, hands=None, talk=0.0, look=(0.0, 0.0), id=None):
    """Hovers at p (middle of the body), screen towards local +Z."""
    p = np.asarray(p, float)
    stamp(m, _shell, p, R, s)
    at = lambda *q: p + s * (R @ V(*q))
    lit = "#7df6ff" if face not in ("shock", "alarm") else "#ffcf5a"
    bx, by = 0.07 * look[0], 0.05 * look[1]
    shut = (t * 0.37) % 1 < 0.035
    z = 0.775

    def spot(x, y, w, h, turn=0.0, c=lit):
        q = V(x + bx, y + by, 0)
        q[2] = 0.30 + 0.50 * np.sqrt(max(0.05, 1 - (q[0] / 0.60) ** 2 - ((q[1] - 0.08) / 0.42) ** 2))
        m.ball(p + s * (R @ q), s * V(w, h, 0.035), GLOW, _ink(c), R=R @ rot(0.55 * q[0]) @ tilt(-0.55 * (q[1] - 0.08)) @ roll(turn), n=17, m=11)

    for d in (-1, 1):
        x = 0.23 * d
        if shut and face != "shock":
            spot(x, 0.15, 0.095, 0.018)
        elif face == "happy":
            for i in range(5):
                a = lerp(-1.1, 1.1, i / 4)
                spot(x + 0.09 * sin(a), 0.11 + 0.08 * cos(a), 0.028, 0.028)
        elif face == "flat":
            spot(x, 0.13, 0.10, 0.05)
            spot(x, 0.21, 0.11, 0.018, 0.0)
        elif face == "worry":
            spot(x, 0.13, 0.075, 0.095)
            spot(x, 0.27, 0.09, 0.018, -0.35 * d)
        elif face in ("shock", "alarm"):
            spot(x, 0.14, 0.115, 0.145)
        else:
            spot(x, 0.14, 0.075, 0.105)
    if talk > 0.05:
        spot(0, -0.12, 0.12, 0.02 + 0.055 * talk * abs(sin(17 * t)))
    elif face == "happy":
        for i in range(5):
            a = lerp(-1.0, 1.0, i / 4)
            spot(0.13 * sin(a), -0.05 - 0.08 * cos(a), 0.025, 0.025)
    elif face in ("shock", "alarm"):
        spot(0, -0.13, 0.055, 0.065)
    elif face == "worry":
        for i in range(5):
            a = lerp(-1.0, 1.0, i / 4)
            spot(0.11 * sin(a), -0.18 + 0.07 * cos(a), 0.022, 0.022)
    else:
        spot(0, -0.13, 0.10, 0.018)
    # propeller
    m.rod(at(0, 0.85, 0), at(0, 1.20, 0), 0.045 * s, 18, _ink("#3a4458"), n=9)
    for i in range(2):
        B = R @ rot(31 * t + i * pi / 2)
        m.ball(at(0, 1.20, 0), s * V(0.80, 0.025, 0.085), 18, _ink("#ff8a3c"), R=B, n=17, m=9)
    orb(m, at(0, 1.22, 0), 0.075 * s, "#f04e6e", n=11)
    if hands is None:
        w = 0.06 * sin(2.3 * t)
        hands = [V(-1.02, -0.32 + w, 0.18), V(1.02, -0.32 - w, 0.18)]
    for d, h in zip((-1, 1), hands):
        a, b = at(0.80 * d, 0.02, 0), at(*h)
        c = 0.5 * (a + b) + s * (R @ V(0.16 * d, -0.10, 0))
        tube(m, [a, c, b], 0.055 * s, "#5d6b80", n=9)
        orb(m, b, 0.125 * s, "#ff8a3c", n=13)
    return p


# ---------- things in their hands ----------
def _remote(m):  # lies along +Y, buttons on +Z, origin in the grip
    cube(m, (0, 0.28, 0), (0.46, 0.95, 0.20), "#39406b")
    cube(m, (0, 0.28, 0.02), (0.38, 0.87, 0.20), "#4f59a0")
    turnery(m, (0, 0.47, 0.10), [0.17, 0.17, 0.01], [0, 0.05, 0.05], "#fbfbf0", R=tilt(pi / 2), n=25)
    for i in range(6):
        orb(m, (0.12 * (i % 3 - 1), 0.17 - 0.14 * (i // 3), 0.12), 0.042, ("#ffe36b", "#59d5e0", "#7ee081")[i % 3], n=9)
    tube(m, [(0.14, 0.74, 0), (0.17, 1.10, 0)], 0.018, "#c9d2e0", n=7)
    orb(m, (0.17, 1.12, 0), 0.055, "#ff8a3c", n=11)


def remote(m, p, R, press=0.0, s=1.0):
    p = np.asarray(p, float)
    stamp(m, _remote, p, R, s)
    m.ball(p + s * (R @ V(0, 0.47, 0.155 - 0.05 * press)), s * V(0.135, 0.135, 0.075), 18, _ink("#ff2f45"), R=R, n=21, m=13)


def _cup(m):  # radius 1 at the rim, height 1.5, handle on +X, origin at the bottom
    turnery(m, (0, 0, 0), [0.01, 0.62, 0.70, 0.92, 1.0, 0.94, 0.86, 0.62, 0.01], [0, 0, 0.08, 0.75, 1.5, 1.5, 0.75, 0.16, 0.12], "#fbfbf0", n=49)
    turnery(m, (0, 0, 0), [0.905, 0.945, 0.975, 0.935], [0.72, 0.72, 1.02, 1.02], "#f04e6e", n=49)
    a = np.linspace(-1.35, 1.35, 9)
    tube(m, np.stack((0.90 + 0.62 * np.cos(a), 0.80 + 0.42 * np.sin(a), 0 * a), 1), 0.11, "#fbfbf0", n=11)


def cup(m, p, R=eye3, s=0.3, coffee=0.92, ice=False):
    p = np.asarray(p, float)
    stamp(m, _cup, p, R, s)
    if coffee > 0:
        y = 1.5 * coffee
        r = np.linspace(0.02, 0.86 + 0.10 * coffee, 5)[:, None]
        a = np.linspace(0, 2 * pi, 41)
        q = np.stack((r * np.sin(a), 0 * r * a + y, r * np.cos(a)), 2)
        n = np.broadcast_to(R @ up, q.shape)
        m.add(p + s * q @ R.T, FLAT if ice else 94, _ink("#a87450") if ice else 0, n=n, uv=np.stack((r * np.sin(a), 0 * r * a, r * np.cos(a)), 2))
