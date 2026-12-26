"""«Трейлер»: the family gives his house to the brother and him a trailer in the yard.

One take of 46.3 s through a house that is cut open like a doll's house. From left to right: two bedrooms, the living
room with a kitchen, the yard with the trailer. The evening comes inside the take: `m.uniforms` eases it.
Every time below is taken from words.json; the comment after a time names the word it belongs to.
"""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine import places, props
from engine.animation import mood, steps
from engine.camera import Shot
from engine.characters import measure, pose
from engine.characters.presets import cake_boy, cake_sis, petro, role, zoriana
from engine.core import Mesh, V, ease, lerp, roll, rot, tilt, up
from engine.effects import EFFECTS
from engine.kit import CLOTH, GLASS, GLOW, SHINY, Kit, shade
from engine.lips import Lips
from engine.moves import act, move
from engine.places_big import _between, _cell, _put, _roof, _terrain, _tree
from engine.scene import Scene

lips = Lips(__file__)
LENGTH = 46.3
RED, GOLD, CREAM, INK, TEAL, BLUE, GREEN, WOOD, IRON = "#d23a2e", "#eab02e", "#fff3d6", "#211712", "#2f8f8a", "#2f4a7a", "#4f9a4a", "#b9804a", "#4a4d5c"
PINK, STEEL, PAPERY = "#f4b6c8", "#c9ccd6", "#fbf4e2"

# ---------- cast ----------
hero = role("student").remix("me", accessories=[], clothes={"top": {"type": "hoodie", "color": "#e0862f"}, "bottom": {"type": "trousers", "color": "#3f5a8a"}, "shoes": {"type": "sneakers", "color": "#f6efe2"}}, face={"extras": []})
veiled = hero.remix("me_veil", accessories=[{"type": "veil"}])
mama = role("wife").remix("mama", clothes={"top": {"type": "jacket", "color": "#b8437a", "shirt": "#f6efe2", "tie": None}, "bottom": {"type": "skirt", "color": "#5a3f7a", "length": 0.4, "flare": 0.08}, "shoes": {"type": "shoes", "color": "#6b3a2a"}}, head={"hair": {"style": "bun", "color": "#8a4a2c"}})
old_mama = mama.remix("mama_old", head={"hair": {"style": "bun", "color": "#c9c4c0"}}, accessories=[{"type": "headscarf", "color": "#7a8fb8"}, {"type": "glasses", "style": "round", "color": "#3a2a24"}, {"type": "scarf", "color": "#8a94b8"}])
tato = role("boss").remix("tato", accessories=[], clothes={"top": {"type": "jacket", "color": "#4f7a5a", "shirt": "#f6f3ec", "tie": "#c8452f"}, "bottom": {"type": "trousers", "color": "#4a4a5e"}, "shoes": {"type": "shoes", "color": "#2a2422"}})
old_tato = tato.remix("tato_old", head={"hair": {"style": "balding", "color": "#dcd6cc"}}, accessories=[{"type": "panama", "color": "#e8dcae", "band": "#8a5a33"}, {"type": "scarf", "color": "#b8663a"}, {"type": "cane"}])
valer = petro.remix("valer", clothes={"top": {"type": "tee", "color": "#3f9fc4"}, "bottom": {"type": "shorts", "color": "#7a5a3a"}, "shoes": {"type": "shoes", "color": "#d23a2e"}}, accessories=[])
wifey = zoriana.remix("wifey")
boy, girl = role("boy").remix("boy"), role("little_girl").remix("girl")
lad, sis = cake_boy.remix("lad"), cake_sis.remix("sis")
KIDS = (boy, girl, lad, sis)
CAST = (hero, veiled, mama, old_mama, tato, old_tato, valer, wifey, *KIDS)


# ---------- moves that hold the things of this story ----------
@move("hands", "happy")
def show_right(t):
    k = ease(0, 0.3, t)
    return dict(b=(0.44 + 0.34 * k, 1.05 + 1.05 * k, 0.13 + 0.55 * k), nod=0.03 * sin(5 * t))


@move("hands", "happy")
def show_both(t):
    k = ease(0, 0.25, t)
    return dict(a=(-0.44 - 0.3 * k, 1.05 + 1.0 * k, 0.13 + 0.6 * k), b=(0.44 + 0.3 * k, 1.05 + 1.0 * k, 0.13 + 0.6 * k), nod=0.03 * sin(5 * t))


@move("hands", "happy")
def raise_right(t):
    k = ease(0, 0.28, t)
    return dict(b=(0.44 + 0.3 * k, 1.05 + 1.95 * k, 0.13 + 0.3 * k), a=(-0.44 + 0.04 * k, 1.05 + 0.45 * k, 0.1), bob=0.05 * abs(sin(6 * t)), nod=-0.08 * k)


@move("hands", "happy")
def arms_out(t):
    k = ease(0, 0.3, t)
    return dict(a=(-0.44 - 0.02 * k, 1.05 + 0.55 * k, 0.13 + 0.8 * k), b=(0.44 + 0.02 * k, 1.05 + 0.55 * k, 0.13 + 0.8 * k), nod=0.04 * sin(4 * t))


@move("hands", "determined")
def measure_up(t):
    k = ease(0, 0.3, t)
    return dict(a=(-0.44 - 0.4 * k, 1.05 + 1.35 * k, 0.13 + 0.5 * k), b=(0.44 - 0.1 * k, 1.05 + 0.65 * k, 0.13 + 0.45 * k), nod=-0.08 * k)


@move("talk", "rage")
def accuse(t):
    k, h = ease(0, 0.22, t), 0.09 * sin(13 * t)
    return dict(b=(0.44 + 0.46 * k, 1.05 + 1.05 * k + h, 0.13 + 0.62 * k), a=(-0.44 - 0.2 * k, 1.05 + 0.8 * k, 0.13 + 0.6 * k), lean=0.12 * k, turn=0.3 * k)


@move("talk", "sad")
def old_back(t):
    """Bent, a hand on the cane, the other on the small of the back."""
    k = ease(0, 0.35, t)
    return dict(b=(0.44 + 0.2 * k, 1.05 + 0.18 * k + 0.02 * sin(23 * t), 0.13 + 0.5 * k), a=(-0.44 + 0.1 * k, 1.05 + 0.35 * k, 0.13 - 0.3 * k), lean=0.3 * k, nod=-0.18 * k, bank=0.02 * sin(9 * t))


@move("talk", "sad")
def old_heart(t):
    """Bent, a palm on the heart, the other on the temple."""
    k = ease(0, 0.35, t)
    return dict(a=(-0.44 + 0.3 * k, 1.05 + 0.8 * k, 0.13 + 0.3 * k), b=(0.44 + 0.1 * k, 1.05 + 1.5 * k, 0.13 + 0.1 * k), lean=0.16 * k, bank=0.12 * k + 0.02 * sin(8 * t), nod=0.06 * k)


@move("floor", "smug")
def lounge(t):
    """Legs stretched on the bed, a phone at the ear, the other arm behind the head."""
    return dict(seat=0.02, legs=(0.95, 0.0), b=(0.5, 2.46, 0.2), a=(-0.7, 2.5, -0.15), lean=-0.2, turn=0.05 * sin(1.2 * t))


@move("floor", "smug")
def lounge_shrug(t):
    k = ease(0.0, 0.3, t) * ease(2.6, 2.2, t)
    return dict(seat=0.02, legs=(0.95, 0.0), b=(0.5 + 0.35 * k, 2.46 - 0.6 * k, 0.2 + 0.2 * k), a=(-0.7 - 0.15 * k, 2.5 - 0.65 * k, -0.15 + 0.5 * k), lean=-0.2, bank=0.05 * sin(5 * t) * k, nod=-0.05 * k)


@move("hands", "neutral")
def call_offer(t):
    """A phone at the ear, the other hand holds something out. For a seat too."""
    k = ease(1.35, 1.7, t)
    return dict(b=(0.52, 2.46, 0.16), a=(-0.5 - 0.22 * k, 1.5 + 0.6 * k, 0.45 + 0.25 * k), turn=0.1 * sin(1.3 * t), bank=-0.04)


# ---------- small tools ----------
def tau(t, a, b):
    return ease(a, b, t)


def bump(t, a, b):
    """0 - 1 - 0 between two times."""
    return sin(pi * ease(a, b, t))


def pop(t, a, d=0.38):
    """0..1 with one overshoot, for things that spring up."""
    u = np.clip((t - a) / d, 0, 1)
    return float(1 - (1 - u) ** 2 * cos(2.2 * pi * u)) if u < 1 else 1.0


def wrap(a):
    return (a + pi) % (2 * pi) - pi


@lru_cache(None)
def stamp(name, **options):
    """A prop drawn once at the origin; put() copies it. Leaves and pleats are too many to rebuild in every exposure."""
    m = Mesh()
    f = globals().get(name) or getattr(props, name)
    f(m, V(0, 0, 0), **options)
    return (*m.pack(), m.solids)


def put(m, packed, o=(0, 0, 0), yaw=0.0, s=1.0, R=None):
    v, i, *solids = packed
    s = np.broadcast_to(np.asarray(s, float), 3)
    if R is None:
        R = rot(yaw)
        m.solids += [(n, np.asarray(o) + R @ (p * s), yaw + a, w * s[0], d * s[2], h * s[1]) for n, p, a, w, d, h in (solids[0] if solids and s.min() > 0.5 else ())]
    a = v.copy()
    a[:, :3] = (v[:, :3] * s) @ R.T + np.asarray(o)
    n = (v[:, 3:6] / np.maximum(s, 1e-3)) @ R.T
    a[:, 3:6] = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    m.v.append(a)
    m.i.append(i + m.count)
    m.count += len(a)


# ---------- new props ----------
def trailer(m, place, yaw=0.0, colour=TEAL, sag=0.0):
    """An old round travel trailer, 7.4 long along X, the door side to +Z: windows, awning, steps, patches, a flat tyre."""
    k = Kit(m, place, R=rot(yaw) @ roll(0.05 * sag))
    k.soft(0, 2.15, 0, 7.0, 3.0, 2.7, "#f5ead0", SHINY, e=0.34, n=45, rows=23)
    k.soft(0, 1.28, 0, 7.05, 1.3, 2.75, colour, SHINY, e=0.3, n=45, rows=15)
    k.soft(0, 1.98, 0, 7.08, 0.12, 2.8, CREAM, SHINY, e=0.3, n=45, rows=9)
    k.soft(0, 2.12, 0, 7.06, 0.08, 2.78, RED, SHINY, e=0.3, n=45, rows=9)
    k.box(0, 0.6, 0, 6.6, 0.16, 2.3, "#4a4d5c")
    for x in np.linspace(-3.0, 3.0, 17):  # rivets along the seams
        k.ball(x, 3.32, 1.27, 0.03, STEEL, SHINY, n=7, rows=5)
        k.ball(x, 0.78, 1.33, 0.03, STEEL, SHINY, n=7, rows=5)
    for x, w in ((-2.15, 1.35), (2.2, 1.5)):
        q = k.sub(x, 2.62, 1.33)
        q.soft(0, 0, 0, w + 0.24, 1.16, 0.12, CREAM, SHINY, e=0.25)
        q.soft(0, 0, 0.05, w, 0.92, 0.06, "#31486b", GLASS, e=0.2)
        for s in (-1, 1):
            u = np.linspace(0, 1, 11)
            q.sheet([np.stack((s * (w / 2 - 0.03 - e * u), np.full(11, y), 0.09 + 0.015 * np.sin(18 * u)), 1) for e, y in ((0.45 * w, 0.42), (0.3 * w, 0.0), (0.2 * w, -0.42))], ("#f3c9a0", "#e9a0a0")[x > 0], CLOTH)
        q.box(0, 0, 0.1, 0.05, 0.92, 0.04, CREAM)
        q.box(0, -0.68, 0.18, w + 0.3, 0.2, 0.3, WOOD)
        for i in range(7):
            a = -w / 2 + w * (i + 0.5) / 7
            q.leaves(a, -0.48, 0.2, (0.13, 0.12, 0.13), GREEN, 9, 0.16, i)
            q.ball(a, -0.4 + 0.04 * (i % 2), 0.28, 0.06, (RED, PINK, GOLD)[i % 3], n=9, rows=7)
    q = k.sub(0.1, 0, 1.36)  # the door
    q.soft(0, 1.95, 0, 1.3, 2.6, 0.1, CREAM, SHINY, e=0.2)
    q.soft(0, 1.95, 0.04, 1.1, 2.4, 0.08, "#d9683a", SHINY, e=0.2)
    q.can(0, 2.55, 0.06, 0.34, 0.06, CREAM, SHINY, R=tilt(pi / 2))
    q.can(0, 2.55, 0.09, 0.26, 0.06, "#31486b", GLASS, R=tilt(pi / 2))
    q.box(0, 1.45, 0.1, 0.8, 0.7, 0.03, "#c55a30")
    q.ball(0.4, 1.9, 0.13, 0.07, GOLD, SHINY, n=13, rows=9)
    q.label(0, 1.45, 0.12, 0.7, 0.36, "1/2", "#c55a30")
    for i in range(3):
        q.box(0, 0.12 + 0.2 * i, 0.95 - 0.3 * i, 1.2, 0.09, 0.34, WOOD)
        for s in (-1, 1):
            q.box(0.52 * s, 0.06 + 0.1 * i, 0.95 - 0.3 * i, 0.08, 0.2 * i + 0.12, 0.3, IRON)
    n = 12  # a striped awning on two poles
    for i in range(n):
        a, b = -2.0 + 4.2 * i / n, -2.0 + 4.2 * (i + 1) / n
        c = (RED, CREAM)[i % 2]
        k.sheet([[(a, 3.5, 1.2), (b, 3.5, 1.2)], [(a, 3.42, 2.0), (b, 3.42, 2.0)], [(a, 3.2, 2.9), (b, 3.2, 2.9)], [((a + b) / 2 - 0.13, 2.98, 2.92), ((a + b) / 2 + 0.13, 2.98, 2.92)]], c)
    for x in (-1.95, 2.15):
        k.rod((x, 0, 2.85), (x, 3.2, 2.85), 0.05, STEEL, SHINY)
        k.can(x, 0, 2.85, 0.14, 0.05, IRON)
    for x, flat in ((-1.5, 0.0), (1.7, 1.0)):  # wheels, the right one is flat
        for z in (-1.15, 1.2):
            r = 0.52 * (1 - 0.18 * flat * min(1, 0.4 + sag))
            k.turn(x, r, z - 0.14, [0.3, 0.46, 0.52, 0.52, 0.46, 0.3], [0, 0, 0.06, 0.22, 0.28, 0.28], "#2b2a33", R=tilt(pi / 2), n=33)
            k.turn(x, r, z + 0.1, [0.001, 0.32, 0.3, 0.12, 0.001], [0.08, 0.05, 0.0, 0.1, 0.1], STEEL, SHINY, R=tilt(pi / 2), n=25)
            for j in range(5):
                k.ball(x + 0.2 * cos(j * 1.257), r + 0.2 * sin(j * 1.257), z + 0.18, 0.03, IRON, SHINY, n=7, rows=5)
        k.path([(x - 0.72, 0.72, 1.36), (x - 0.5, 1.12, 1.4), (x, 1.28, 1.42), (x + 0.5, 1.12, 1.4), (x + 0.72, 0.72, 1.36)], 0.07, CREAM, SHINY, bend=True)
    k.path([(3.4, 0.62, 0.7), (4.5, 0.62, 0), (3.4, 0.62, -0.7)], 0.07, IRON)  # the hitch, a jack, a gas bottle
    k.rod((4.3, 0.0, 0), (4.3, 0.95, 0), 0.05, STEEL, SHINY)
    k.can(4.3, 0, 0, 0.16, 0.05, IRON)
    k.soft(3.75, 1.02, 0, 0.44, 0.8, 0.44, RED, SHINY, e=0.55)
    k.can(3.75, 1.4, 0, 0.09, 0.12, GOLD, SHINY, n=13)
    k.box(-1.2, 3.72, -0.2, 0.9, 0.16, 0.8, STEEL)  # the roof: a hatch, a chimney, an aerial
    k.can(1.6, 3.6, -0.3, 0.12, 0.5, IRON)
    k.can(1.6, 4.08, -0.3, 0.2, 0.08, IRON, top=0.02)
    k.path([(2.7, 3.5, -0.3), (2.7, 4.5, -0.3)], 0.02, INK, n=6)
    for i in range(4):
        k.rod((2.7 - 0.3 + 0.05 * i, 4.05 + 0.13 * i, -0.3), (2.7 + 0.3 - 0.05 * i, 4.05 + 0.13 * i, -0.3), 0.014, INK, n=6)
    for x, y, a in ((-3.0, 1.25, 0.5), (-2.8, 1.35, -0.6), (0.98, 2.95, 0.3)):  # sticky tape and a plaster on old wounds
        k.box(x, y, 1.39, 0.62, 0.15, 0.02, "#b9bdc9", CLOTH, R=roll(a))
    k.path([(-0.85, 3.05, 1.37), (-0.95, 2.8, 1.385), (-0.8, 2.6, 1.385), (-0.92, 2.35, 1.38)], 0.014, "#8a5a33", n=5)
    for i in range(11):  # a string of lamps along the awning
        x = -2.0 + 4.2 * i / 10
        k.ball(x, 2.84 - 0.1 * abs(sin(i * pi / 2)), 2.93, 0.065, ("#ffd76a", "#ff7a5c", "#7fd0ff")[i % 3], GLOW, n=9, rows=7)
    k.path([(-2.0 + 4.2 * u, 2.92 - 0.08 * abs(sin(u * 5 * pi)), 2.93) for u in np.linspace(0, 1, 31)], 0.012, INK, n=5)
    k.solid(0, 0, 7.2, 2.8, 3.6, name="trailer")


def poster(m, place, yaw=0.0, w=1.75, h=1.5, text="ЧУДОВИЙ ТРЕЙЛЕР", opened=1.0):
    """A paper on two wooden sticks, held at the ends of the upper one; the picture is a trailer in the sun."""
    k = Kit(m, place, yaw)
    H = max(0.06, h * opened)
    for y in (0, -H):
        k.rod((-w / 2 - 0.12, y, 0), (w / 2 + 0.12, y, 0), 0.05, WOOD)
        for s in (-1, 1):
            k.ball(s * (w / 2 + 0.14), y, 0, 0.075, GOLD, SHINY, n=13, rows=9)
    u, v = np.linspace(-0.5, 0.5, 15), np.linspace(0, 1, 9)
    k.sheet([[(w * a, -H * b, 0.02 * sin(7 * b + 2 * a)) for a in u] for b in v], PAPERY)
    if opened < 0.3:
        return
    q = Kit(m, k.at(0, -H / 2, 0.035), R=k.R, s=1.0)
    f = opened
    q.box(0, -0.02 * f, 0, w - 0.16, (h - 0.18) * f, 0.012, "#8fd0f5")
    q.box(0, -0.47 * f, 0.008, w - 0.16, 0.34 * f, 0.012, "#7fc06a")
    q.ball(0.58, 0.13 * f, 0.01, (0.14, 0.14 * f, 0.014), GOLD, n=21, rows=7)
    for i in range(9):
        q.box(0.58 + 0.2 * cos(i * 0.7), (0.13 + 0.2 * sin(i * 0.7)) * f, 0.012, 0.07, 0.02, 0.008, GOLD, R=roll(i * 0.7))
    q.soft(-0.12, -0.16 * f, 0.02, 0.95, 0.5 * f, 0.05, CREAM, SHINY, e=0.4)
    q.soft(-0.12, -0.27 * f, 0.03, 0.96, 0.2 * f, 0.05, TEAL, SHINY, e=0.35)
    for x in (-0.38, 0.14):
        q.soft(x, -0.08 * f, 0.045, 0.22, 0.17 * f, 0.02, "#31486b", GLASS, e=0.25, n=13, rows=7)
        q.ball(x + 0.02, -0.42 * f, 0.035, (0.085, 0.085 * f, 0.02), INK, n=17, rows=7)
        q.ball(x + 0.02, -0.42 * f, 0.05, (0.04, 0.04 * f, 0.012), STEEL, SHINY, n=13, rows=7)
    q.soft(-0.11, -0.15 * f, 0.045, 0.15, 0.34 * f, 0.02, "#d9683a", SHINY, e=0.2, n=13, rows=7)
    for x, y in ((-0.68, 0.12), (-0.62, -0.02)):
        q.ball(x, (y + 0.1) * f, 0.01, (0.1, 0.05 * f, 0.012), "#ffffff", n=13, rows=7)
    q.label(0, 0.5 * f, 0.02, w - 0.22, 0.26 * f, text, RED)


def calendar(m, place, yaw=0.0, day="П'ЯТНИЦЯ"):
    """A big tear-off calendar, held at the bottom: rings, a red day, a circle round it, little squares."""
    k = Kit(m, place, yaw)
    k.soft(0, 0.62, -0.03, 1.36, 1.3, 0.09, "#7a4a2c", e=0.12)
    for i in range(3):
        k.box(0.012 * i, 0.6 - 0.012 * i, 0.03 + 0.014 * i, 1.24, 1.14, 0.012, ("#e9dfc8", "#f2ead6", "#ffffff")[i])
    k.box(0.02, 1.06, 0.068, 1.24, 0.24, 0.02, RED, SHINY)
    for i in range(6):
        x = -0.48 + 0.2 * i
        k.path([(x, 1.1, 0.07), (x, 1.16, 0.12), (x, 1.24, 0.08), (x, 1.26, -0.02)], 0.022, STEEL, SHINY, n=7, bend=True)
    k.label(0.02, 0.77, 0.068, 1.16, 0.34, day, "#ffffff")
    for i in range(7):
        for j in range(3):
            last = i == 4 and j == 1
            k.box(-0.44 + 0.155 * i, 0.48 - 0.15 * j, 0.068, 0.11, 0.1, 0.008, RED if last else PINK if i > 4 else "#c9d6e6")
    a = np.linspace(0, 2 * pi, 25)
    k.path([(0.18 + 0.13 * cos(u), 0.33 + 0.11 * sin(u), 0.085) for u in a], 0.017, RED, n=6)
    k.path([(0.62, 0.05, 0.07), (0.56, 0.1, 0.1), (0.5, 0.04, 0.13)], 0.03, "#ffffff", CLOTH, n=7, bend=True)


def contract(m, place, yaw=0.0, long=1.0):
    """A long paper that unrolls down from the hands: the owner, the loan, a seal and a signature."""
    k = Kit(m, place, yaw)
    w, L = 1.5, 2.1 * max(0.08, long)
    v = np.linspace(0, 1, 13)
    z = lambda b: 0.05 * sin(5 * b) * 0.6
    k.sheet([[(w * a, -L * b, z(b)) for a in np.linspace(-0.5, 0.5, 9)] for b in v], PAPERY)
    k.rod((-w / 2 - 0.06, 0, 0), (w / 2 + 0.06, 0, 0), 0.055, GOLD, SHINY)
    k.turn(0, -L, 0.05, [0.04, 0.09, 0.09, 0.04], [-w / 2 - 0.02, -w / 2, w / 2, w / 2 + 0.02], shade(PAPERY, -0.08), CLOTH, R=roll(pi / 2))
    rows = [(0.2, "ДІМ", BLUE, 0.3, 0.7), (0.52, "ІПОТЕКА: Я", PAPERY, 0.27, 1.3), (0.88, "ВЛАСНИК: Я", PAPERY, 0.27, 1.3)]
    for y, text, c, h, ww in rows:
        if L > y + 0.2:
            if c == BLUE:
                k.box(0, -y, z(y / L) + 0.02, ww + 0.1, h + 0.04, 0.012, c)
            k.label(0, -y, z(y / L) + 0.035, ww, h, text, c)
    for i in range(4):
        y = 1.14 + 0.1 * i
        if L > y + 0.1:
            k.box(-0.12 - 0.06 * (i % 2), -y, z(y / L) + 0.03, 1.0 - 0.12 * (i % 2), 0.025, 0.008, "#8a94b8")
    if L > 1.9:
        k.ball(0.42, -1.72, 0.04, (0.2, 0.2, 0.035), RED, SHINY, n=25, rows=9)
        for i in range(12):
            k.ball(0.42 + 0.2 * cos(i * pi / 6), -1.72 + 0.2 * sin(i * pi / 6), 0.04, 0.045, shade(RED, -0.1), SHINY, n=9, rows=7)
        k.ball(0.42, -1.72, 0.07, (0.11, 0.11, 0.02), shade(RED, 0.2), SHINY, n=17, rows=7)
        k.path([(-0.55 + 0.62 * u, -1.74 + 0.07 * sin(16 * u) * (1 - u), 0.045) for u in np.linspace(0, 1, 33)], 0.012, BLUE, n=5)


def towels(m, place, yaw=0.0, n=5):
    """A pile of folded towels tied with a ribbon: stripes, folds, fringes, a price tag."""
    k = Kit(m, place, yaw)
    for i in range(n):
        q = k.sub(0.03 * (-1) ** i, 0.1 + 0.19 * i, 0, yaw=0.07 * sin(3 * i))
        c = (PINK, "#8fd0f5", CREAM, "#b6e0a0", "#f3cf62")[i % 5]
        for e in (-0.045, 0.045):
            q.soft(0, e, 0, 1.15, 0.1, 0.78, c, CLOTH, e=0.5, n=29, rows=9)
        q.rod((-0.53, 0, 0.36), (0.53, 0, 0.36), 0.06, shade(c, -0.08), CLOTH)
        for x in (-0.4, -0.32, 0.32, 0.4):
            q.box(x, 0, 0.4, 0.035, 0.18, 0.045, shade(c, -0.35), CLOTH)
        for j in range(9):
            q.path([(-0.58, -0.02, -0.3 + 0.07 * j), (-0.66, -0.07, -0.3 + 0.07 * j)], 0.012, shade(c, 0.3), CLOTH, n=5)
    top = 0.19 * n + 0.02
    for a, b in (((0, 0.0, 0.45), (0, top, 0.45)), ((0, top, 0.45), (0, top, -0.4)), ((-0.6, top, 0), (0.6, top, 0))):
        k.path([a, b], 0.03, RED, SHINY)
    for s in (-1, 1):
        k.path([(0, top, 0), (0.12 * s, top + 0.16, 0.02), (0.28 * s, top + 0.13, 0), (0.12 * s, top + 0.03, 0.02), (0, top, 0)], 0.035, RED, SHINY, bend=True)


def bill(m, place, yaw=0.0, grow=1.0):
    """A bill for the rent, held at the bottom: a stamp, lines, and a red arrow that climbs out of the paper."""
    k = Kit(m, place, yaw)
    n = 14
    edge = [(-0.65 + 1.3 * i / n, 1.56 + 0.04 * (i % 2), 0) for i in range(n + 1)]
    k.sheet([edge, [(x, 0.0, 0.0) for x, *_ in edge]], "#ffffff")
    k.box(0, 0.78, -0.02, 1.26, 1.5, 0.02, "#e9e2d0")
    k.box(0, 1.32, 0.012, 1.3, 0.36, 0.012, BLUE)
    k.label(0, 1.32, 0.022, 1.2, 0.32, "ОРЕНДА", BLUE)
    for i in range(5):
        k.box(-0.26, 0.98 - 0.13 * i, 0.012, 0.55 - 0.1 * (i % 2), 0.035, 0.008, "#8a94b8")
        k.box(0.42, 0.98 - 0.13 * i, 0.012, 0.22, 0.035, 0.008, "#d98a7a")
    for i in range(9):
        k.ball(-0.6 + 0.15 * i, 0.12, 0.01, (0.03, 0.03, 0.006), "#c9c2b0", n=9, rows=5)
    a = np.linspace(0, 2 * pi, 21)
    k.path([(0.36 + 0.17 * cos(u), 0.33 + 0.17 * sin(u), 0.012) for u in a], 0.014, RED, n=5)
    g = max(0.02, grow)
    way = [(-0.4, 0.3, 0.07), (0.1, 0.3 + 0.38 * g, 0.1), (0.4, 0.3 + 0.26 * g, 0.12), (0.86, 0.3 + 1.6 * g, 0.16)]
    k.path(way, 0.075, RED, SHINY)
    tip = k.sub(0.86, 0.3 + 1.6 * g, 0.16, R=roll(-0.36))
    tip.turn(0, -0.02, 0, [0.001, 0.24, 0.001], [0, 0, 0.4], RED, SHINY, depth=0.5)


def lanyard(m, place, yaw=0.0, stamps=2):
    """A pass on a red ribbon; the place is the chest, the ribbon goes round the neck."""
    k = Kit(m, place, yaw)
    for s in (-1, 1):
        k.path([(0.04 * s, -0.12, 0.05), (0.15 * s, 0.06, 0.03), (0.2 * s, 0.17, -0.12), (0.17 * s, 0.2, -0.3)], 0.03, RED, CLOTH, bend=True)
    k.can(0, -0.2, 0.05, 0.05, 0.1, GOLD, SHINY, n=13)
    k.path([(0, -0.18, 0.06), (0.05, -0.24, 0.09), (0, -0.3, 0.08), (-0.05, -0.24, 0.07), (0, -0.18, 0.06)], 0.018, STEEL, SHINY, n=7)
    q = k.sub(0, -0.7, 0.1)
    q.soft(0, 0, 0, 1.12, 0.88, 0.06, STEEL, SHINY, e=0.16)
    q.box(0, 0, 0.03, 1.04, 0.8, 0.02, "#ffffff")
    q.box(0, 0.27, 0.042, 1.04, 0.26, 0.012, BLUE)
    q.label(0, 0.27, 0.052, 0.98, 0.22, "ПЕРЕПУСТКА", BLUE)
    for i, (text, c) in enumerate((("ДУШ", TEAL), ("КУХНЯ", "#e0862f"))):
        y = -0.0 - 0.24 * i
        q.box(0, y, 0.042, 0.98, 0.2, 0.01, shade(c, 0.75))
        if stamps > i:
            q.label(-0.12, y, 0.052, 0.66, 0.19, text, shade(c, 0.75))
            q.path([(0.27, y, 0.055), (0.33, y - 0.06, 0.055), (0.45, y + 0.08, 0.055)], 0.025, GREEN, SHINY, n=7)
    for x in (-0.46, 0.46):
        q.ball(x, 0.37, 0.04, 0.025, IRON, SHINY, n=9, rows=6)


def tape(m, place, yaw=0.0, long=2.5, rise=0.0):
    """A tape measure in the hand; the yellow ribbon goes to -X, bent up at its end by rise."""
    k = Kit(m, place, yaw)
    k.soft(0.12, 0, 0, 0.42, 0.42, 0.2, "#e0862f", SHINY, e=0.35)
    for s in (-1, 1):
        k.can(0.12, 0, 0.1 * s - 0.01 * (s < 0), 0.13, 0.03, INK, SHINY, R=tilt(pi / 2), n=21)
        k.ball(0.12, 0, 0.125 * s, (0.06, 0.06, 0.02), GOLD, SHINY, n=13, rows=7)
    k.box(0.12, 0.23, 0, 0.12, 0.06, 0.1, RED, SHINY)
    L = max(0.15, long)
    at = lambda u: (-0.08 - L * u, -0.12 + rise * u + 0.1 * sin(pi * u), 0.0)
    u = np.linspace(0, 1, 21)
    k.sheet([[at(a)[:2] + (0.0,) for a in u], [(at(a)[0], at(a)[1] + 0.13, 0.03) for a in u]], "#ffd23a", CLOTH)
    for i in range(int(L / 0.16)):
        x, y, _ = at((i + 0.5) * 0.16 / L)
        big = i % 5 == 0
        k.box(x, y + (0.055 if big else 0.035), 0.022, 0.022, 0.1 if big else 0.06, 0.006, RED if big else INK)
    x, y, _ = at(1.0)
    k.box(x - 0.02, y + 0.04, 0.02, 0.04, 0.26, 0.1, STEEL, SHINY)


def badge(m, place, yaw=0.0, text="30", colour=RED, r=0.62):
    """A round fair badge with rays, a rim with lamps and a big number."""
    k = Kit(m, place, yaw, s=r)
    for i in range(16):
        k.turn(0, 0, -0.06, [0.2, 0.13, 0.001], [0.85, 1.0, 1.28], (GOLD, CREAM)[i % 2], SHINY, R=roll(i * pi / 8), n=9, depth=0.35)
    k.turn(0, 0, -0.09, [0.001, 1.0, 1.04, 1.0, 0.94, 0.94, 0.001], [0, 0, 0.08, 0.16, 0.16, 0.12, 0.12], CREAM, SHINY, R=tilt(pi / 2), n=45)
    k.ball(0, 0, 0.02, (0.93, 0.93, 0.07), colour, SHINY, n=41, rows=11)
    for i in range(16):
        k.ball(0.985 * cos(i * pi / 8), 0.985 * sin(i * pi / 8), 0.08, 0.045, "#ffe9a8", GLOW, n=8, rows=6)
    n = max(len(p) for p in text.split("|"))
    parts = text.split("|")
    for i, p in enumerate(parts):
        h = 0.9 if len(parts) == 1 and n < 4 else 0.62
        k.label(0, (0.5 * (len(parts) - 1) - i) * 0.56, 0.1, 1.5 if n > 2 else 1.25, h, p, colour)


def cottage(m, place, yaw=0.0, text="МІЙ ДІМ"):
    """A model of the house on a round stand, held under the stand."""
    k = Kit(m, place, yaw)
    k.turn(0, 0, 0, [0.001, 0.2, 0.62, 0.66, 0.62, 0.001], [0, 0, 0.06, 0.1, 0.14, 0.14], WOOD, n=37)
    k.can(0, 0.13, 0, 0.58, 0.03, GREEN, CLOTH)
    k.box(0, 0.45, 0, 0.72, 0.58, 0.56, "#f0dfb8")
    k.box(0, 0.2, 0, 0.76, 0.09, 0.6, "#a98f7a")
    for s in (-1, 1):
        for i in range(5):
            u = (i + 0.5) / 5
            k.box(0, 0.75 + 0.4 * u, s * 0.4 * (1 - u), 0.92, 0.045, 0.16, shade("#c8452f", 0.06 * (i % 2)), R=tilt(s * 0.78))
    k.sheet([[(0.37, 1.13, 0)] * 2, [(0.37, 0.74, 0.29), (0.37, 0.74, -0.29)]], "#f0dfb8")
    k.sheet([[(-0.37, 1.13, 0)] * 2, [(-0.37, 0.74, -0.29), (-0.37, 0.74, 0.29)]], "#f0dfb8")
    k.box(0.22, 1.1, -0.12, 0.13, 0.34, 0.13, "#a9543f")
    k.box(0, 0.4, 0.29, 0.17, 0.36, 0.03, "#7a4326")
    k.ball(0.05, 0.4, 0.315, 0.018, GOLD, SHINY, n=9, rows=6)
    for x in (-0.23, 0.23):
        k.box(x, 0.5, 0.285, 0.17, 0.2, 0.02, CREAM)
        k.box(x, 0.5, 0.298, 0.13, 0.16, 0.012, "#ffd98a", GLOW)
        k.box(x, 0.5, 0.306, 0.016, 0.16, 0.01, CREAM)
        k.leaves(x, 0.24, 0.36, (0.1, 0.07, 0.07), GREEN, 14, 0.08, int(9 * x + 5))
    k.box(0, 0.05, 0.66, 0.9, 0.2, 0.04, BLUE)
    k.label(0, 0.05, 0.685, 0.86, 0.18, text, BLUE)


def bow(m, place, yaw=0.0):
    """A huge gift bow: loops, tails, a knot, stitches."""
    k = Kit(m, place, yaw)
    for s in (-1, 1):
        k.path([(0, 0, 0), (0.4 * s, 0.42, 0.05), (0.85 * s, 0.4, 0), (0.85 * s, 0.05, 0), (0.4 * s, -0.06, 0.05), (0, 0, 0)], [0.07, 0.13, 0.15, 0.15, 0.12, 0.07], GOLD, SHINY, bend=True)
        k.path([(0.05 * s, -0.05, 0.05), (0.35 * s, -0.4, 0.12), (0.45 * s, -0.85, 0.05)], [0.08, 0.11, 0.05], shade(GOLD, -0.12), SHINY, bend=True)
        for i in range(5):
            k.ball((0.3 + 0.12 * i) * s, 0.5, 0.12, 0.022, CREAM, n=7, rows=5)
    k.ball(0, 0.03, 0.05, (0.2, 0.18, 0.16), shade(GOLD, 0.1), SHINY)
    k.path([(-0.12, 0.16, 0.16), (0, 0.18, 0.2), (0.12, 0.16, 0.16)], 0.02, RED, n=6)


def planboard(m, place, yaw=0.0, a="БРАТУ: ДІМ", b="ТОБІ: ТРЕЙЛЕР", page=2):
    """The flip chart of the family council: the first line, then the second."""
    props.flipchart(m, place, yaw=yaw, text="ПЛАН")
    k = Kit(m, place, yaw)
    q = k.sub(0, 2.4, 0.1, R=tilt(-0.06))
    q.box(0, -0.42, 0.03, 1.62, 1.0, 0.02, "#ffffff")
    if page > 0:
        q.label(0, -0.16, 0.05, 1.56, 0.42, a, "#ffffff")
    if page > 1:
        q.box(0, -0.66, 0.045, 1.6, 0.46, 0.012, "#ffe08a")
        q.label(0, -0.66, 0.058, 1.56, 0.42, b, "#ffe08a")


# ---------- walking and sitting ----------
class Route:
    """From t0 to t1 along points; both feet stand still before and after, and a foot on the ground never slides."""

    def __init__(self, spec, t0, t1, points, yaw0, yaw1, step=0.8, run=False, back=False):
        self.t0, self.t1, self.run = t0, t1, run
        self.size = measure(spec).size
        p = np.array([(x, 0, z) for x, z in points], float)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        u = np.linspace(0, d[-1], 240)
        self.way = PchipInterpolator(d, p)(u)
        self.arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(self.way, axis=0), axis=1))]
        self.stop = max(1, round(self.arc[-1] / (step * self.size)))
        self.n, self.stride = self.stop + 1, self.arc[-1] / self.stop
        tan = np.gradient(self.way, axis=0)
        yaw = np.unwrap(np.arctan2(tan[:, 0], tan[:, 2])) + (pi if back else 0)
        yaw += 2 * pi * round((yaw0 - yaw[0]) / (2 * pi))
        yaw1 = yaw[-1] + wrap(yaw1 - yaw[-1])
        j = self.arc / self.stride
        a, b = np.array([ease(0.0, 1.0, x) for x in j]), np.array([ease(self.stop - 1.0, self.stop, x) for x in j])
        self.yaw = lerp(lerp(yaw0, yaw, a), yaw1, b)

    def _at(self, table, j):
        s = np.clip(j, 0, self.stop) * self.stride
        return np.array([np.interp(s, self.arc, table[:, i]) for i in range(3)]) if table.ndim == 2 else float(np.interp(s, self.arc, table))

    def phase(self, t):
        u = np.clip((t - self.t0) / (self.t1 - self.t0), 0, 1)
        a = 0.16  # a soft start and stop
        v = 1 / (1 - a)
        p = v * u * u / (2 * a) if u < a else 1 - v * (1 - u) ** 2 / (2 * a) if u > 1 - a else v * (u - a / 2)
        return self.n * p

    def here(self, t):
        q = self.phase(t)
        j = q - np.logaddexp(0, 7 * (q - self.stop)) / 7
        return self._at(self.way, j), self._at(self.yaw, q - 0.4)

    def state(self, t):
        q = self.phase(t)
        o, yaw = self.here(t)

        def heading(j):
            return self._at(self.yaw, j + 0.5)

        def at(j, d):
            return self._at(self.way, j + 0.5) + rot(heading(j)) @ V(0.2 * self.size * d, 0, 0)

        moving = ease(0, 0.8, q) * (1 - ease(self.stop - 0.4, self.n, q))
        return dict(o=o, yaw=yaw, phase=q, moving=moving, feet=steps(q, at, heading, 0.69 if self.run and 0 < q < self.n else 1.0), run=self.run)


class Actor:
    """A character with routes one after another and with seats between them."""

    def __init__(self, spec, start, yaw, routes=(), seats=()):
        self.spec, self.b = spec, measure(spec)
        self.routes, p, y = [], start, yaw
        for r in routes:
            r = dict(r)
            to, y1 = r.pop("to"), r.pop("yaw")
            t0, t1 = r.pop("t")
            self.routes.append(Route(spec, t0, t1, [p, *to], y, y1, **r))
            p, y = to[-1], y1
        if not routes:
            self.routes.append(Route(spec, 1e3, 1e3 + 1, [p, (p[0] + 1e-3, p[1])], y, y))
        self.seats = seats  # (down start, down end, up start, up end, seat point)

    @staticmethod
    def front(spec, seat):
        """Where to stand to sit down on a seat that faces +Z."""
        b = measure(spec)
        return seat[0], seat[2] + 0.92 * b.thigh + 0.275 * b.shin

    def now(self, t):
        r = next((r for r in reversed(self.routes) if t >= r.t0 - 0.02), self.routes[0])
        s = r.state(t)
        s["sit"], s["seat"] = 0.0, None
        for a, b, c, d, seat in self.seats:
            u = ease(a, b, t) * (1 - ease(c, d, t))
            if u > 0:
                s["sit"], s["seat"] = u, seat
        return s

    def draw(self, m, t, face="neutral", left=None, right=None, lean=0.0, bank=0.0, bob=0.0, power=1.0, **kw):
        """left and right are (world point, weight) for the hands; returns head, axes and the two hands."""
        s, b, name = self.now(t), self.b, self.spec.name
        o, yaw, mv, q = s["o"], s["yaw"], s["moving"], s["phase"]
        A = rot(yaw)
        swing = cos(q * pi) * mv
        run = s["run"] * mv
        hands = [o + b.size * (A @ V(0.42 * d, 1.13 + 0.42 * run + 0.13 * swing**2, 0.12 + d * swing * (0.48 + 0.15 * run))) for d in (-1, 1)]
        feet = s["feet"]
        rise = (0.07 + 0.07 * run) * sin(q * pi) ** 2 * mv + bob
        lean += (0.043 + 0.15 * run) * mv
        if (u := s["sit"]) > 0:
            seat = V(*s["seat"])
            floor = max(0.0, seat[1] - 0.9 * b.shin)
            down = V(seat[0], 0, seat[2])
            ahead = np.linalg.norm((o - down) * V(1, 0, 1))
            if floor > 0.05:
                feet = [(lerp(p, down + A @ V(0.2 * d * b.size, floor, 0.92 * b.thigh + 0.2) + up * 0.55 * sin(pi * u) + A @ V(0, 0, 0.1 * d * sin(4 * t)), u), None, *r) for d, (p, _, *r) in zip((-1, 1), feet)]
            knees = [down + A @ V(d * 0.3 * b.size, seat[1] + 0.24, 0.72 * b.thigh) for d in (-1, 1)]
            hands = [lerp(h, k, u) for h, k in zip(hands, knees)]
            o = lerp(o, down, u)
            rise += u * (seat[1] + 0.17 * b.width - b.hip) / b.size
            rise += 0.45 * sin(pi * u) / b.size * (floor > 0.05)
            lean += 0.32 * sin(pi * u) * (1 if ahead > 0 else 0)
        for i, goal in enumerate((left, right)):
            if goal is not None:
                p = goal[0](o, A) if callable(goal[0]) else goal[0]
                hands[i] = lerp(hands[i], p, goal[1])
        head, H = pose(m, t, self.spec, o, yaw, feet=feet, hands=hands, bob=rise, lean=lean, bank=bank + 0.05 * swing, expression=lips(t, face, who=name, power=power), id=name, **kw)
        return head, H, hands


# ---------- the plan of the set ----------
E_ = pi / 2
TRAILER = V(22.6, 0, -2.4)
SOFA = V(3.2, 0, -2.5)
CHAIR = V(-3.7, 0, 0.1)
BOARD_AT = V(-1.55, 0, -1.7)
BED = V(-11.9, 0, -2.3)


# ---------- the place ----------
def world(m):
    k = Kit(m, V(0, 0, 0))
    H = 5.6
    _terrain(k.sub(4, -0.12, 0), "grass", "summer", size=(150, 110), flat=(46, 34), step=2.2)
    places.ground(m, "paving", 13.0, 6.6, V(14.4, -0.015, 0.9))
    places.ground(m, "cobble", 9.0, 5.0, V(23.0, -0.03, 0.2))
    cells = [(-22, -15, "#bfe0c9", "boards", "#7fb08f"), (-15, -8, "#a9c4d9", "boards", "#7f95bd"), (-8, 8, "#f3d9a4", "boards", "#c98f6b")]
    for x0, x1, wall, floor, panel in cells:
        _cell(k, x0, x1, wall, floor, panel, front=4.6)
    walls = [c[2] for c in cells]
    for i in range(2):
        _between(k, cells[i][1], walls[i], walls[i + 1], leaf=(CREAM, None)[i], z1=4.5)
    _between(k, 8, walls[2], "#f3e3c2", z1=4.5, outside=1)
    _between(k, -22, "#f3e3c2", walls[0], z1=4.5, outside=-1)
    _roof(k, -22.6, 8.6, H + 0.2, -5.2, 5.2, 3.4)
    g = k.sub(8.3, 0, 0, E_)  # the porch
    g.box(0, 4.75, 0.9, 4.4, 0.2, 2.1, "#a9543f", R=tilt(0.3))
    for e in (-1, 1):
        g.ball(1.75 * e, 2.9, 0.25, (0.15, 0.2, 0.15), "#ffe6a0", GLOW, n=13, rows=9)
        g.path([(1.7 * e, 4.4, 0.1), (1.7 * e, 4.2, 0.9), (1.7 * e, 4.6, 1.6)], 0.06, WOOD, bend=True)
    places._window(g, -3.1, 2.6, 1.2, 1.7, "#f3e3c2", 2, True, 2)
    g.box(-2.05, 3.55, 0.12, 0.62, 0.36, 0.06, BLUE)
    g.label(-2.05, 3.55, 0.155, 0.56, 0.3, "30", BLUE)

    # Living room: the sofa under the window, shelves, a corner of the kitchen on the left.
    _put(k, props.sofa, SOFA[0], SOFA[2] - 0.35, colour=TEAL, w=4.4, pillows=(GOLD, RED))
    _put(k, props.window, 3.2, -4.48, y=3.0, w=2.8, h=1.9, scene="day", curtain=RED)
    _put(k, props.floor_lamp, 6.35, -3.3, lit=True, colour=GOLD, h=3.5)
    _put(k, props.bookshelf, -0.5, -4.05, w=2.0)
    _put(k, props.plant, 7.2, -3.8, h=1.9)
    _put(k, props.rug, 2.7, 0.7, w=5.6, d=2.8, colours=(RED, CREAM, BLUE))
    _put(k, props.clock, 6.4, -4.45, y=4.4, r=0.42)
    _put(k, props.ceiling_lamp, 3.0, -0.9, y=H, drop=0.8, colour=RED)
    _put(k, props.ceiling_lamp, -4.2, -0.9, y=H, drop=0.8, colour=TEAL)
    for i, (x, y, w, h) in enumerate(((0.95, 3.6, 0.8, 1.0), (5.35, 3.7, 0.7, 0.8), (5.4, 2.6, 0.75, 0.6))):
        _put(k, props.picture, x, -4.48, y=y, w=w, h=h, colour=(PINK, "#8fd0f5", "#c9e0a0")[i], frame=(WOOD, GOLD, "#7a4a2c")[i])
    k.box(-4.8, 2.55, -4.42, 5.9, 1.1, 0.06, "#bfd9d2")
    for i, x in enumerate((-2.55, -4.15)):
        _put(k, props.cupboard, x, -3.75, sink=i == 1, colour="#e08a5a")
    for x in (-2.55, -5.8):
        _put(k, props.cupboard, x, -4.05, y=3.4, h=1.3, d=0.8, top=None, colour="#e08a5a")
    _put(k, props.window, -4.15, -4.46, y=3.4, w=1.5, h=1.3, scene="day", curtain=GOLD)
    _put(k, props.stove, -5.8, -3.75)
    _put(k, props.pot, -6.1, -4.0, y=2.02, s=0.8, colour=RED)
    _put(k, props.kettle, -5.4, -4.0, y=2.02, s=0.8, colour=TEAL)
    _put(k, props.fridge, -7.12, -3.7, s=0.84)
    _put(k, props.jar, -2.3, -3.8, y=1.98, s=0.9)
    _put(k, props.bread, -3.0, -3.7, y=1.98)
    _put(k, props.chair, CHAIR[0], CHAIR[2] - 0.1, 0.35, colour=WOOD, seat=RED)

    # The bedroom of the hero.
    _put(k, props.bed, BED[0], BED[2], E_, colour=BLUE, w=2.4)
    _put(k, props.window, -11.4, -4.46, y=3.3, w=2.0, h=1.7, scene="day", curtain=TEAL)
    _put(k, props.picture, -14.0, -4.48, y=3.5, w=0.9, h=1.0, colour=GOLD, frame=GOLD)
    _put(k, props.picture, -9.2, -4.48, y=3.3, w=0.9, h=0.7, colour="#c9e0a0", frame=WOOD)
    _put(k, props.guitar, -8.75, -3.9, -0.2, y=0.9)
    _put(k, props.rug, -11.6, 1.2, w=4.4, d=2.2, colours=(TEAL, CREAM, GOLD))
    _put(k, props.ceiling_lamp, -11.5, -0.6, y=H, drop=0.8, colour=GOLD)

    # The second bedroom: a desk and shelves.
    _put(k, props.table, -18.2, -3.4, w=2.6, d=1.4, colour=WOOD)
    _put(k, props.computer, -18.2, -3.6, y=1.6)
    _put(k, props.office_chair, -18.0, -2.0, pi)
    _put(k, props.bookshelf, -20.7, -4.05, w=2.0, seed=4)
    _put(k, props.window, -16.1, -4.46, y=3.0, w=1.4, h=1.7, scene="day", curtain=GREEN)
    _put(k, props.telescope, -16.2, -2.6, 0.4)
    _put(k, props.globe, -20.4, 0.6, s=1.4)
    _put(k, props.rug, -18.4, 1.2, w=4.0, d=2.2, colours=(GREEN, CREAM, RED))
    _put(k, props.ceiling_lamp, -18.4, -0.6, y=H, drop=0.8, colour=GREEN)

    # The yard.
    for i in range(5):
        _put(k, props.fence, 11.5 + 5.0 * i, -6.4, w=5.0, kind="picket")
    _put(k, props.fence, 34.0, -4.0, E_, w=5.0, kind="picket")
    for i, (x, z) in enumerate(((10.2, -9.5), (15.2, -10.5), (19.4, -9.0), (25.5, -10.5), (30.0, -9.0), (32.2, -2.8), (37, -7), (40, 1), (-26, -4), (-30, -9), (-10, -11), (0, -12), (-20, -12))):
        _tree(k, x, -0.1, z, "summer", i, ("tree", "birch")[i % 2], 7, thick=0.45)
    for i, x in enumerate((10.4, 16.6, 28.0)):
        _put(k, props.flowers, x, -5.4, y=-0.08, n=16, w=2.8, d=0.9, seed=i)
        _put(k, props.bush, x + 2.4, -5.6, y=-0.08, seed=i)
    _put(k, props.post_box, 17.6, -4.4, y=-0.08)
    _put(k, props.street_lamp, 17.0, -5.3, y=-0.08, h=5.4)
    _put(k, props.wheelbarrow, 28.4, 0.6, 0.5, y=-0.08)
    _put(k, props.dog, 27.4, 2.4, -0.9, y=-0.05, sit=True)
    places.lawn(k.sub(14, -0.1, 0), [(-15.0, 0, 34, 10.5), (0.4, 0.9, 13.2, 6.8), (9.0, 0.2, 9.4, 5.2)], 2300, x=22, z=(-9, 10), seed=5)
    places.lawn(k.sub(-10, -0.1, 0), [(3, 0, 36, 10.5)], 1000, x=20, z=(5, 12), seed=8)


# ---------- people of one beat ----------
def play(m, t, spec, track, o, yaw=0.0, face="neutral", blinks=(), rise=0.0, power=1.1, **kw):
    """act() with scene times and with lips that follow the voice."""
    t0 = track[0][0]
    rows = [(r[0] - t0, *r[1:]) for r in track]
    look = mood(t, face, blinks=blinks) if isinstance(face, list) else face
    return act(m, t - t0, spec, rows, o, yaw, expression=lips(t, look, who=spec.name.split("_")[0], power=power), id=spec.name, rise=rise, hold=kw.pop("hold", False), **kw)


def hop(t, a, b, p, q, h=0.8):
    """From p to q in one jump: the ground point and the height."""
    u = ease(a, b, t)
    return lerp(np.asarray(p, float), np.asarray(q, float), u), h * sin(pi * u)


def sign(m, t, at, text, colour, o, r=0.62, end=99.0):
    """A badge springs up on its word and shrinks away."""
    g = pop(t, at - 0.06, 0.4) * ease(end + 0.2, end, t)
    if g > 0.02:
        put(m, stamp("badge", text=text, colour=colour, r=r), V(*o), R=roll(0.35 * (1 - min(g, 1)) + 0.03 * sin(3 * t)), s=g)


def fall(m, t, at, packed, o, yaw=0.0, s=1.0, high=9.0, d=0.42, dust=1.0, **kw):
    """A heavy thing falls from the sky and lands at `at` with a squash."""
    if t < at - d:
        return
    u = np.clip((t - at + d) / d, 0, 1)
    q = 1 - 0.18 * bump(t, at, at + 0.2) + 0.06 * bump(t, at + 0.16, at + 0.45)
    put(m, packed, V(*o) + up * high * (1 - u * u), yaw=yaw, s=(s, s * q, s), **kw)
    if t > at:
        EFFECTS["dust"].draw(m, V(*o), t - at, s=dust)


# ---------- 0-3 s: away from his own house ----------
carry_tato = Actor(tato, (10.4, 1.9), E_, routes=[dict(t=(-1.2, 2.3), to=[(17.7, 1.9)], yaw=E_, step=0.62)])
carry_mama = Actor(mama, (14.0, 1.9), -E_, routes=[dict(t=(-1.2, 2.3), to=[(21.3, 1.9)], yaw=-E_, step=0.62, back=True)])
invade = [Actor(s, (x, z), -E_, routes=[dict(t=(a, b), to=[(9.6, 0.25), (5.0, 0.0)], yaw=-E_, step=1.05, run=True)])
          for s, x, z, a, b in ((valer, 14.4, -0.9, -1.0, 2.1), (boy, 15.4, -0.7, -0.9, 1.9), (girl, 16.3, -1.1, -0.7, 2.2), (lad, 17.4, -0.8, -0.6, 2.5), (sis, 18.4, -1.1, -0.4, 2.8))]


def hook(m, t):
    if t > 3.6:
        return
    x = float(carry_tato.now(t)["o"][0]) + 1.8
    land = ease(2.36, 2.52, t)
    sway = 0.05 * sin(11 * t) * (1 - land)
    y = 0.62 * (1 - land) + 0.04 * abs(sin(11 * t)) * (1 - land)
    o = V(x, y, 1.9)
    put(m, stamp("sofa", colour=GOLD, w=2.1, pillows=()), o, R=roll(sway))
    if t > 2.5:
        EFFECTS["dust"].draw(m, V(x, 0, 2.6), t - 2.5, s=0.9)
    r = act(m, t + 1, hero, [(0, "sit"), (3.3, "gasp")] if False else "sit", V(x, 0, 1.98), 0.0, seat=0.97, rise=y, id="me",
            expression=mood(t, [(-1, "shock"), (1.2, "scared"), (2.2, "shock")], blinks=()), turn=0.45 * sin(5 * t) * ease(2.3, 1.6, t) + 0.7 * ease(1.9, 2.3, t), hold=False)
    put(m, stamp("cup", colour=RED), r.b + V(0, -0.02, 0.1), R=roll(0.25 * sin(9 * t)), s=1.15)
    for a, s, f in ((carry_tato, 1, "determined"), (carry_mama, -1, "joy")):
        q = a.now(t)["o"]
        hands = [(V(x - 1.02 * s, 0.85 + y, 1.9 + 0.5 * d), 1 - ease(2.6, 2.9, t)) for d in ((1, -1) if s > 0 else (-1, 1))]
        a.draw(m, t, f, *hands, lean=0.12 * (1 - land), turn=-0.55 * s * ease(0.2, 0.5, t) * ease(1.6, 1.3, t))
        if s > 0 and 0.2 < t < 2.2:
            EFFECTS["sweat"].draw(m, q + up * 3.0, t - 0.2)
    for i, a in enumerate(invade):
        s = a.now(t)
        A = rot(s["yaw"])
        lift = a.b.size * (A @ V(0.55, 1.0 + 0.1 * abs(sin(9 * t + i)), 0.1)) + s["o"]
        _, _, hands = a.draw(m, t, "joy" if i else "laugh", None, (lift, 0.8), turn=0.5 * (i == 0) * ease(0.1, 0.4, t))
        put(m, stamp("suitcase", colour=("#b5543c", "#2f8f8a", "#e8508a", "#eab02e", "#8d63c9")[i], w=1.3), hands[1], yaw=0.15 * sin(8 * t + i), s=1.0 if i == 0 else 0.62)
    wob = 0.6 * ease(2.45, 2.6, t) + 0.25 * bump(t, 2.6, 2.95)
    put(m, stamp("trailer", sag=0.0), TRAILER, R=roll(-0.045 * wob + 0.008 * sin(26 * t) * ease(2.35, 2.5, t)))
    if t > 2.45:
        EFFECTS["dust"].draw(m, TRAILER + V(1.7, 0, 1.8), t - 2.45, s=1.0)
    sign(m, t, 2.27, "ТВІЙ|ДІМ", RED, (21.0, 4.55, 0.4), r=0.72)


# ---------- 3-9.4 s: Friday; a poster with a trailer ----------
def council(m, t):
    if not 2.7 < t < 10.4:
        return
    sofa = V(2.5, 0, -2.42)
    # The hero on the sofa, with a cup.
    if t < 9.36:
        r = play(m, t, hero, [(2.7, "sit"), (5.5, "sit"), (8.2, "sit")], sofa, 0.12, [(2.7, "happy"), (3.6, "surprised"), (4.6, "shock"), (6.4, "sad"), (7.7, "surprised"), (8.4, "squint"), (9.2, "angry")], blinks=(3.3, 5.6, 7.1, 8.6), seat=0.97,
                 turn=0.62 * ease(3.0, 3.3, t) - 0.35 * bump(t, 6.0, 7.2), nod=-0.1 * ease(4.4, 4.7, t) * ease(5.4, 5.2, t))
        put(m, stamp("cup", colour=RED), r.b + V(0, -0.02, 0.1), yaw=0.4, s=1.1)
    # Mama with the calendar, then with the poster.
    o = V(4.4, 0, -0.5)
    r = play(m, t, mama, [(2.7, "show_right"), (4.5, "show_both"), (5.45, "point", {"flip": True}), (7.35, "show_both"), (9.5, "gasp")], o, -0.32,
             [(2.7, "smile"), (4.4, "joy"), (5.5, "smug"), (7.4, "joy"), (8.8, "happy"), (9.5, "shock")], blinks=(3.9, 6.5, 8.0))
    if t < 5.75:
        g = pop(t, 3.6, 0.35) * ease(5.7, 5.45, t)
        if g > 0.02:
            put(m, stamp("calendar"), r.b + V(0.12, 0.0, 0.1), yaw=-0.12, s=0.98 * g)
        g = pop(t, 4.52, 0.35) * ease(5.7, 5.45, t)
        if g > 0.02:
            put(m, stamp("badge", text="2|СПАЛЬНІ", colour=TEAL, r=0.56), r.a + V(-0.05, 1.45, 0.05), R=roll(0.1 * sin(6 * t)), s=g)
    if 7.45 < t < 10:
        grow = ease(7.55, 8.0, t) * ease(9.75, 9.5, t)
        mid = (r.a + r.b) / 2 + V(0, 0.18, 0.12)
        put(m, stamp("poster", opened=round(max(0.05, grow) * 12) / 12), mid, yaw=-0.12, s=1.05)
        if t < 9.5:
            EFFECTS["sparkles"].draw(m, mid + V(0, -0.7, 0.2), t - 8.1, r=1.2)


# ---------- 9.4-15.2 s: he bought it himself ----------
def bought(m, t):
    if not 9.36 <= t < 15.9:
        return
    o, y = hop(t, 9.36, 9.8, (2.5, 0, -2.42), (2.4, 0, 0.9), 1.1)
    r = play(m, t, hero, [(9.36, "sit", {"seat": 0.97}), (9.42, "hips"), (9.62, "raise_right"), (11.42, "show_both"), (13.05, "show_both")], o, 0.0,
             [(9.36, "angry"), (9.8, "determined"), (10.8, "happy"), (11.6, "joy"), (13.2, "smug"), (14.4, "determined")], blinks=(10.3, 11.3, 12.9, 14.1), rise=y,
             nod=0.05 * sin(6 * t) * ease(13.2, 13.4, t))
    if t > 9.8:
        EFFECTS["dust"].draw(m, V(2.4, 0, 1.0), t - 9.8, s=0.7)
    g = pop(t, 9.6, 0.35) * ease(13.15, 12.95, t)
    if g > 0.02:
        hand = r.b if t < 11.45 else lerp(r.b, r.b, 0)
        put(m, stamp("key"), hand + V(0, -0.1, 0.1), R=roll(-0.2 + 0.12 * sin(7 * t)), s=(1.9 if t < 11.45 else 1.55) * g)
        EFFECTS["sparkles"].draw(m, hand + up * 0.8, t - 9.7, r=0.7, n=10)
    sign(m, t, 9.72, "30", RED, (1.0, 3.45, 0.5), end=10.3)
    # Ten years of coins.
    if t < 13.6:
        pig = V(1.0, 0, 1.6)
        go = ease(13.1, 13.35, t)
        fall(m, t, 10.44, stamp("piggy_bank"), pig, yaw=0.5, s=1.55 * (1 - go) + 0.01, dust=0.8)
        for i in range(12):
            a = 10.62 + 0.09 * i
            u = (t - a) / 0.34
            if 0 < u < 1:
                put(m, stamp("coin"), pig + V(0.1, 1.6 + 2.6 * (1 - u * u), 0.0), yaw=9 * t + i, s=1.3)
        sign(m, t, 10.46, "10|РОКІВ", GREEN, (1.15, 3.3, 2.0), r=0.5, end=11.4)
    g = pop(t, 11.5, 0.4) * ease(13.15, 12.95, t)
    if g > 0.02:
        put(m, stamp("cottage"), r.a + V(-0.32, -0.35, 0.1), yaw=0.25 + 0.3 * sin(2 * t), s=1.12 * g)
    sign(m, t, 12.36, "3 РОКИ|ТОМУ", BLUE, (3.55, 3.85, 0.0), end=13.0)
    # The contract.
    if t > 13.05:
        L = ease(13.2, 13.62, t) * ease(15.6, 15.3, t)
        mid = (r.a + r.b) / 2 + V(0, 0.12, 0.14)
        put(m, stamp("contract", long=round(max(0.04, L) * 14) / 14), mid, s=0.98)
        EFFECTS["sparkles"].draw(m, mid + V(0.4, -1.6, 0.2), t - 14.7, r=0.6, n=10)


# ---------- 15.2-19.4 s: the brother ----------
def paper_rain(m, o, t, n=90):
    """Bright confetti that shoots up behind the pair and turns while it falls."""
    g = np.random.default_rng(4)
    k = Kit(m, o)
    for i in range(n):
        x, z, v, f, p = g.uniform(-1, 1), g.uniform(-1, 1), g.uniform(3.6, 7.2), g.uniform(3, 7), g.uniform(0, 6)
        y = v * (1 - np.exp(-2.6 * t)) / 1.2 - 0.9 * t * t
        if y > 0.03:
            k.box(3.4 * x * (1 - np.exp(-3 * t)) + 0.15 * sin(f * t), y, 1.5 * z, 0.13, 0.19, 0.012, (RED, GOLD, TEAL, "#e8508a", CREAM, "#8d63c9")[i % 6], GLOW, R=rot(f * t + p) @ tilt(0.8 * f * t + p))


HOPS = ((girl, 16.70, (12.75, 1.3)), (boy, 16.86, (16.35, 1.2)), (sis, 17.02, (13.0, 2.1)), (lad, 17.18, (15.45, 2.3)))


def brother(m, t):
    if not 14.9 < t < 20.1:
        return
    shake = 0.12 * bump(t, 18.32, 18.6) + 0.1 * bump(t, 18.92, 19.2)
    r = play(m, t, valer, [(14.9, "scratch_head"), (16.3, "shrug"), (18.0, "hips"), (18.85, "cheer")], V(14.2, 0, 0.3), 0.0,
             [(14.9, "neutral"), (16.0, "smug"), (17.8, "happy"), (18.4, "joy")], blinks=(15.6, 16.6, 17.6), rise=0.0)
    if t < 16.3:
        put(m, stamp("burger"), r.a + V(0, 0, 0.12), s=1.3)
    sign(m, t, 15.68, "31", BLUE, (12.75, 3.5, 0.0), end=17.7)
    if t > 15.95:
        o, y = hop(t, 15.98, 16.36, (14.5, 0, -1.3), (15.75, 0, -0.1), 0.9)
        play(m, t, wifey, [(15.98, "idle"), (16.3, "wave"), (17.7, "clap"), (18.9, "cheer")], o, -0.15, [(15.9, "smile"), (17.9, "joy")], blinks=(17.1,), rise=y)
    for i, (s, a, p) in enumerate(HOPS):
        if t > a - 0.1:
            o, y = hop(t, a - 0.1, a + 0.24, (14.2, 0, -0.4), (p[0], 0, p[1]), 1.5)
            play(m, t, s, [(a - 0.1, "jump"), (a + 0.3, ("wave", "cheer", "cheer", "wave")[i]), (17.9, "jump"), (18.4, "cheer")], o, 0.0, [(15, "joy"), (17.5, "laugh")], rise=y)
    car = V(10.75, 0, -0.6)
    fall(m, t, 18.32, stamp("car", colour=RED), car, yaw=0.42, s=0.9, dust=1.6)
    fall(m, t, 18.32, stamp("bow"), car + V(-0.05, 2.25, 0.0), yaw=0.3, s=1.25, dust=0.01)
    fall(m, t, 18.92, stamp("wedding_arch", w=4.4, h=5.0), (14.95, 0, -1.4), dust=1.3)
    if t > 18.9:
        paper_rain(m, V(14.0, 0, 1.0), t - 18.9)


# ---------- 19.4-21.6 s: towels ----------
def gift_day(m, t):
    if not 19.2 < t < 22.3:
        return
    hit = 20.86
    down = 0.1 * bump(t, hit, hit + 0.3)
    r = play(m, t, hero, [(19.2, "arms_out"), (hit, "slump")], V(2.4, 0, 0.9), 0.0,
             [(19.2, "joy"), (20.5, "joy"), (hit + 0.02, "shock"), (21.25, "sad")], blinks=(19.9, 21.6), nod=-0.32 * ease(19.4, 19.7, t) * ease(hit + 0.1, hit, t) - 0.38 * ease(hit, hit + 0.2, t))
    g = pop(t, 19.8, 0.4)
    if g > 0.02:
        k = Kit(m, V(2.4, 3.95, 0.35), s=min(g, 1.05))
        for i in range(9):
            x = -1.9 + 3.8 * i / 8
            y = -0.35 * cos(1.0 * x * 0.8)
            k.sheet([[(x - 0.19, y, 0), (x + 0.19, y, 0)], [(x - 0.01, y - 0.42, 0.03), (x + 0.01, y - 0.42, 0.03)]], (RED, GOLD, TEAL)[i % 3])
        k.path([(-2.1 + 4.2 * u, -0.35 * cos(0.8 * (-2.1 + 4.2 * u)), 0) for u in np.linspace(0, 1, 15)], 0.018, INK, n=5)
        k.box(0, 0.38, -0.02, 2.9, 0.52, 0.05, RED)
        k.label(0, 0.38, 0.01, 2.75, 0.46, "НОВОСІЛЛЯ", RED)
    top = r.head + V(0, 0.42, 0.02)
    if t > hit - 0.4:
        u = np.clip((t - hit + 0.4) / 0.4, 0, 1)
        q = 1 - 0.3 * bump(t, hit, hit + 0.2) + 0.1 * bump(t, hit + 0.18, hit + 0.42)
        put(m, stamp("towels"), top + V(0, 5.5 * (1 - u * u), 0), yaw=0.15, R=roll(0.07 * sin(9 * t) * ease(hit, hit + 0.1, t)), s=(1.05, 1.05 * q, 1.05))
        if t > hit:
            EFFECTS["hit"].draw(m, top + up * 0.3, t - hit, s=1.2)
            EFFECTS["dust"].draw(m, top, t - hit, s=0.8, colour="#ffffff")


# ---------- 21.6-24.4 s: mama counts the rooms ----------
count_mama = Actor(mama, (-3.6, 1.0), 0.0, routes=[dict(t=(22.75, 25.2), to=[(-6.6, 0.3), (-9.5, 0.4), (-13.0, 1.3), (-15.4, 0.2), (-19.0, 1.0)], yaw=0.0, step=1.05, run=True)])


def rooms(m, t):
    if not 21.3 < t < 25.0:
        return
    if t < 22.74:
        r = play(m, t, mama, [(21.3, "show_right"), (22.35, "raise_right")], V(-3.6, 0, 1.0), 0.0, [(21.3, "surprised"), (22.3, "shock"), (22.7, "determined")], blinks=(21.8,))
        g = ease(22.0, 22.5, t)
        put(m, stamp("bill", grow=round(g * 12) / 12), r.b + V(0.0, -0.15 - 0.55 * ease(22.35, 22.6, t), 0.12), yaw=-0.1, s=1.12)
    else:
        s = count_mama.now(t)
        o, A = s["o"], rot(s["yaw"])
        _, _, hands = count_mama.draw(m, t, "determined", (o + A @ V(-0.45, 2.7, 0.75), 1), (o + A @ V(0.25, 1.75, 0.7), 1))
        put(m, stamp("planboard_small"), hands[1], yaw=s["yaw"] + 2.7, s=1.0)
    sign(m, t, 23.26, "1", RED, (-12.0, 3.4, 2.6), r=1.1)
    sign(m, t, 23.62, "2", GOLD, (-17.9, 3.4, 2.6), r=1.1)


def planboard_small(m, place, yaw=0.0):
    """A clipboard with a list and ticks, held by its middle."""
    k = Kit(m, place, yaw)
    k.soft(0, 0.1, 0, 0.72, 0.95, 0.05, WOOD, e=0.15)
    k.box(0, 0.06, 0.03, 0.62, 0.8, 0.012, "#ffffff")
    k.box(0, 0.52, 0.04, 0.3, 0.09, 0.05, STEEL, SHINY)
    k.ball(0, 0.59, 0.04, 0.05, STEEL, SHINY, n=13, rows=9)
    for i in range(4):
        y = 0.32 - 0.17 * i
        k.box(0.08, y, 0.04, 0.34, 0.035, 0.008, "#8a94b8")
        k.box(-0.2, y, 0.04, 0.1, 0.1, 0.008, CREAM)
        k.path([(-0.24, y, 0.05), (-0.2, y - 0.04, 0.05), (-0.13, y + 0.06, 0.05)], 0.015, RED, SHINY, n=6)
    k.rod((0.38, -0.2, 0.04), (0.38, 0.35, 0.04), 0.025, GOLD, SHINY)


# ---------- 24.4-33.2 s: the plan, the pass, the square metres ----------
raid = [Actor(s, (x, z), -E_, routes=[dict(t=(a, b), to=[(3.5, z), (-1.0, 2.5 + 0.25 * i), (-6.0, 1.3), (-7.6, 0.2), (-9.6, 0.2)], yaw=-E_, step=1.1, run=True)])
        for i, (s, x, z, a, b) in enumerate(((boy, 5.4, 1.5, 24.55, 26.9), (sis, 6.0, 1.2, 24.65, 27.2), (girl, 6.6, 1.6, 24.8, 27.5), (lad, 7.2, 1.3, 24.95, 27.8)))]


def plan(m, t):
    if not 24.0 < t < 38.4:
        return
    page = 0 if t < 24.95 else 1 if t < 25.9 else 2
    put(m, stamp("planboard", page=page), BOARD_AT, yaw=-0.12)
    if t > 36.0:
        return
    # Kids with suitcases run through the middle of the talk.
    if t < 28:
        for i, a in enumerate(raid):
            s = a.now(t)
            lift = s["o"] + a.b.size * (rot(s["yaw"]) @ V(0.5, 3.6, 0.2))
            _, _, hands = a.draw(m, t, "laugh", None, (lift, 1))
            put(m, stamp("suitcase", colour=("#2f8f8a", "#eab02e", "#e8508a", "#8d63c9")[i], w=1.3), hands[1] + up * 0.35, yaw=0.1 * sin(9 * t + i), s=0.6)
    # The hero: a chair, then on his feet.
    chair = V(CHAIR[0], 0, CHAIR[2] - 0.02)
    face = [(24, "sad"), (25.0, "shock"), (26.1, "neutral"), (26.6, "shock"), (27.6, "squint"), (28.5, "sad"), (29.18, "angry"), (30.2, "determined"), (31.2, "smug"), (31.5, "rage"), (33.4, "shock"), (34.6, "squint")]
    if t < 29.2:
        r = play(m, t, hero, [(24, "sit")], chair, 0.35, face, blinks=(24.7, 25.8, 27.3, 28.3), seat=0.97, turn=0.45 * ease(24.6, 24.9, t) * ease(27.4, 27.1, t) - 0.35 * bump(t, 25.1, 25.9), nod=0.35 * bump(t, 27.7, 28.9))
    elif t < 34.2:  # later he sits here again in evening()
        o, y = hop(t, 29.2, 29.5, chair + rot(0.35) @ V(0, 0, 0.62), (-3.6, 0, 1.2), 1.3)
        r = play(m, t, hero, [(29.2, "cross_arms"), (31.45, "accuse"), (33.35, "hips")], o, 0.25, face, blinks=(30.4, 31.1, 32.95, 34.3), rise=y, turn=0.35 * ease(29.9, 30.2, t) * ease(31.5, 31.2, t) + 0.35 * ease(33.2, 33.5, t))
    sign(m, t, 29.4, "НІ!", RED, (-2.45, 3.6, 0.9), end=30.3)
    # The pass on his neck.
    if 27.45 < t < 29.6:
        u = ease(27.5, 27.8, t)
        gone = ease(29.25, 29.5, t)
        chest = r.hip + r.R @ V(0, 0.9, 0.36)
        n = (t > 28.05) + (t > 28.47)
        if gone < 1:
            put(m, stamp("lanyard", stamps=n), lerp(chest + V(0, 2.2, 0.3), chest, u) + V(-3.0, 1.5, 0.5) * gone, R=rot(r.yaw) @ roll(3 * gone) @ tilt(-0.12), s=0.8)
    for at, name, side, kw in ((28.05, "rubber_duck", -1, {}), (28.47, "pot", 1, {"colour": RED})):
        g = pop(t, at, 0.35) * (ease(28.8, 28.62, t) if side < 0 else ease(29.2, 29.0, t))
        if g > 0.02:
            put(m, stamp(name, **kw), V(-3.6 + 1.12 * side, 3.1 + 0.07 * sin(5 * t + side), 1.0), yaw=0.5 * side, R=roll(0.15 * sin(6 * t)), s=(1.05 if side < 0 else 0.75) * g)
    # The parents.
    old = t >= 33.3
    mo = V(-2.3, 0, 0.5) if t < 29.0 else V(1.35, 0, 0.35)
    if t < 29.0:
        if t > 26.9:
            k = ease(27.0, 27.4, t)
            q, y = hop(t, 27.0, 27.4, (-6.6, 0, -0.6), (-5.05, 0, -0.35), 0.4) if t < 28.6 else hop(t, 28.68, 28.98, (-5.05, 0, -0.35), (-6.9, 0, -0.6), 0.4)
            play(m, t, mama, [(26.9, "raise_right"), (27.75, "clap")], q, 0.5, [(26.9, "joy"), (28.2, "happy")], blinks=(28.0,), rise=y)
    else:
        play(m, t, old_mama if old else mama, [(29.0, "hips"), (31.75, "gasp"), (33.3, "old_heart")], mo, -0.4, [(29, "smug"), (31.8, "shock"), (33.3, "sad"), (34.3, "cry")], blinks=(30.6, 33.9), turn=0.0)
    to = V(0.35, 0, -0.55) if t < 29.1 else V(-0.55, 0, 0.75)
    if t < 29.1:
        a = play(m, t, tato, [(24, "point", {"flip": True}), (26.15, "show_right"), (28.4, "hips")], to, -0.25, [(24, "smug"), (25.6, "happy"), (26.5, "joy")], blinks=(24.9, 26.3))
        g = pop(t, 26.25, 0.4)
        if g > 0.02:
            put(m, stamp("trailer"), a.b + V(0.05, 0.06, 0.15), yaw=0.2 * sin(3 * t), s=0.21 * g)
            EFFECTS["sparkles"].draw(m, a.b + V(0, 0.5, 0.2), t - 26.3, r=0.8, n=12)
    else:
        a = play(m, t, old_tato if old else tato, [(29.1, "measure_up"), (31.6, "gasp"), (33.3, "old_back")], to, -0.35, [(29, "determined"), (31.7, "shock"), (33.3, "sad"), (34.4, "smug")], blinks=(30.1, 32.7, 34.1), power=1.5)
        if t < 31.9:
            L = 0.2 + 2.55 * ease(29.9, 30.35, t) * ease(31.75, 31.55, t)
            goal = r.head + V(0.1, 0.75, 0.1)
            d = goal - a.a
            L = min(L, float(np.hypot(d[0], d[1])))
            put(m, stamp("tape", long=round(L, 1)), a.a + V(0, 0.1, 0.1), R=roll(-float(np.arctan2(d[1], -d[0]))))
        sign(m, t, 30.62, "м² : 7|ЛЮДЕЙ", BLUE, (-1.95, 3.7, 0.5), r=0.72, end=31.45)
    if 33.3 < t < 34.4:
        for p in (mo, to):
            for j in range(3):
                m.air.powder(p + V(0.5 * (j - 1), 0.8 + 0.7 * j, 0.5), (t - 33.3) / 0.9, 0.9)
    # "Then give yours": the house of the parents.
    g = pop(t, 31.95, 0.35) * ease(33.3, 33.05, t)
    if g > 0.02:
        put(m, stamp("cottage", text="ВАШ ДІМ"), r.a + V(-0.1, 0.05, 0.12), yaw=0.3 + 0.1 * sin(5 * t), s=1.12 * g)
    if t > 31.6:
        EFFECTS["anger"].draw(m, r.head + V(0.35, 0.1, 0.1), t - 31.6) if t < 33.2 else None


# ---------- 35.2-46.3 s: the evening ----------
def evening(m, t):
    e = ease(34.7, 35.7, t)
    m.uniforms["storm"] = 0.5 * e
    m.uniforms["dawn"] = 0.32 * e
    bed = ease(38.0, 38.7, t)
    m.uniforms["burst"] = (-3.6 - 8.2 * bed, 3.4, 2.6 - 0.6 * bed)
    m.uniforms["flash"] = (0.16 + 0.12 * bed) * e
    if t < 34.2:
        return
    # He sits on the same chair and rings off with money in his hand.
    if t < 38.75:
        chair = V(CHAIR[0], 0, CHAIR[2] - 0.02)
        r = play(m, t, hero, [(34.2, "sit_show")], chair, 0.35, [(35, "surprised")], blinks=(35.3,)) if t < 35.9 else \
            sit_call(m, t, chair)
        ring = ease(35.45, 35.55, t) * ease(35.95, 35.9, t)
        hand = r.b + V(0, 0.0, 0.08)
        if t < 35.92:
            hand = hand + V(0.0, 0.12, 0.05)
            put(m, stamp("phone", text="БРАТ"), hand, R=roll(0.25 * sin(60 * t) * ring), s=1.35)
            if ring > 0:
                EFFECTS["notes"].draw(m, hand + up * 0.5, t - 35.3)
        else:
            put(m, stamp("phone"), hand + V(-0.06, -0.12, -0.02), R=rot(1.5), s=1.0)
        g = pop(t, 36.85, 0.4)
        if g > 0.02:
            put(m, stamp("money", amount="1000", n=3), r.a + V(0, 0.02, 0.1), R=roll(0.06 * sin(6 * t)), s=1.7 * g)
            sign(m, t, 37.05, "3000", GREEN, (-4.75, 3.75, 0.2), r=0.55)
    for x, y, w, h, c in ((-4.15, 3.4, 1.5, 1.3, GOLD), (-11.4, 3.3, 2.0, 1.7, TEAL)):  # the sky in the windows
        if t > 34.5:
            put(m, stamp("window", w=w, h=h, scene="night", curtain=c), V(x, y, -4.42), s=(1.015, 1.015, 1.0))
    if t > 37.9:
        bedroom(m, t)


@move("floor", "neutral")
def sit_offer(t, seat=0.97):
    d = call_offer(t)
    return dict(d, seat=seat)


@move("floor", "surprised")
def sit_show(t, seat=0.97):
    return dict(seat=seat, b=(0.62, 2.05, 0.6), turn=0.3, nod=0.04 * sin(9 * t))


def sit_call(m, t, chair):
    return play(m, t, hero, [(35.88, "sit_offer")], chair, 0.35, [(35, "surprised"), (36.0, "neutral"), (36.7, "smile"), (37.8, "happy")], blinks=(36.5, 37.6))


def bedroom(m, t):
    seat = V(-13.15, 0, -2.2)
    r = play(m, t, valer, [(37.9, "lounge"), (43.45, "lounge_shrug")], seat, 0.95, [(37.9, "smug"), (40.2, "happy"), (41.5, "neutral"), (43.4, "smug"), (45.4, "joy")], blinks=(39.4, 41.2, 42.4, 44.9), rise=1.12, power=1.7, turn=-0.25 + 0.4 * ease(41.4, 41.8, t))
    put(m, stamp("phone"), r.b + V(-0.05, -0.12, 0.02), R=rot(2.2), s=1.0)
    # The jumping kids.
    for i, (s, x, z, a) in enumerate(((boy, -11.75, -2.8, 0.0), (girl, -10.95, -2.0, 0.45), (sis, -10.2, -2.6, 0.2))):
        u = ((t + a) / 0.72) % 1
        y = 1.15 + 1.05 * 4 * u * (1 - u)
        calm = ease(43.0, 43.4, t)
        q = lerp(y, 1.15, calm)
        play(m, t, s, [(37.9, "cheer"), (43.2, "idle")], V(x, 0, z), 0.2 * (-1) ** i, [(37.9, "joy"), (39.9, "laugh"), (43.3, "smile")], rise=q)
    for i, (s, x, z) in enumerate(((lad, -11.6, 0.5),)):
        q = play(m, t, s, [(37.9, "dance"), (43.2, "cheer")], V(x, 0, z), -0.3 + 0.6 * (i == 0), [(37.9, "laugh"), (43, "joy")])
        k = Kit(m, q.b + V(0, 0.1, 0.15), R=roll(0.5 * sin(7 * t + i)))
        k.soft(0, 0.2, 0, 0.75, 0.55, 0.26, ("#ffffff", PINK)[i], CLOTH, e=0.6)
    if 38.2 < t < 43:
        EFFECTS["petals"].draw(m, V(-11.5, 1.0, -0.6), t - 38.2, colours=("#ffffff", "#f6efe2")) if "petals" in EFFECTS else None
    # The hero in the doorway.
    if t > 38.9:
        yes = t >= 44.2
        take_key = ease(45.0, 45.25, t)
        h = play(m, t, veiled if yes else hero, [(38.9, "show_right"), (44.15, "gasp"), (45.05, "arms_out")], V(-9.3, 0, 0.8), -0.5,
                 [(38.9, "shock"), (41.5, "scared"), (43.4, "surprised"), (44.2, "shock"), (45.55, "squint")], blinks=(41.9, 43.2, 45.6), turn=0.0 + 0.5 * ease(45.35, 45.7, t))
        if yes:
            EFFECTS["sparkles"].draw(m, h.head + up * 0.3, t - 44.2, r=0.8)
            for j in range(3):
                if t < 44.9:
                    m.air.powder(h.head + V(0.3 * (j - 1), 0.4, 0.1), (t - 44.2) / 0.7, 0.6)
        put(m, stamp("key"), lerp(h.b + V(0, -0.1, 0.1), r.a + V(0, 0.1, 0.1), take_key) + up * 1.4 * sin(pi * take_key), R=roll(-0.15 + 6.28 * take_key), s=1.7)
        g = pop(t, 45.1, 0.4)
        if g > 0.02:
            put(m, stamp("trailer"), (h.a + h.b) / 2 + V(0, -0.42, 0.12), yaw=-0.25, s=0.2 * g)
            EFFECTS["dust"].draw(m, (h.a + h.b) / 2, t - 45.15, s=0.6)


def animate(m, t):
    evening(m, t)
    hook(m, t)
    council(m, t)
    bought(m, t)
    brother(m, t)
    gift_day(m, t)
    rooms(m, t)
    plan(m, t)


take = Shot(
    "house",
    0,
    [
        (-1.0, (11.6, 2.5, 11.8), (12.6, 2.2, 0.9), 50),
        (0.0, (13.0, 2.5, 11.6), (13.75, 2.2, 0.9), 50),  # the family carries him out of his house
        (1.2, (17.0, 2.5, 11.4), (17.5, 2.2, 0.9), 50),
        (2.2, (19.9, 2.6, 12.0), (20.6, 2.35, 0.4), 51),  # "трейлер"
        (2.8, (20.7, 2.7, 12.6), (21.3, 2.45, 0.0), 51),
        (3.0, (20.6, 2.7, 12.4), (21.2, 2.45, 0.0), 51),
        (3.55, (4.9, 2.8, 9.4), (4.1, 2.2, -1.0), 49),  # "до п'ятниці"
        (5.2, (4.3, 2.6, 8.2), (4.0, 2.25, -1.0), 49),
        (6.1, (2.4, 3.9, 9.0), (3.1, 1.7, -2.0), 50),  # "одному стільки місця"
        (7.3, (2.6, 3.6, 8.4), (3.2, 1.8, -1.8), 49),
        (8.2, (4.5, 2.4, 6.6), (4.05, 2.0, -0.6), 47),  # "трейлер"
        (9.1, (4.5, 2.3, 6.2), (4.0, 1.95, -0.7), 47),
        (9.8, (2.1, 1.8, 8.6), (2.2, 2.2, 0.6), 49),  # "Мені тридцять"
        (11.3, (1.9, 1.9, 8.8), (2.05, 2.1, 0.8), 49),
        (12.6, (2.3, 2.1, 9.0), (2.4, 2.25, 0.8), 49),
        (13.5, (2.4, 2.0, 7.0), (2.4, 1.65, 0.9), 47),  # the contract
        (15.0, (2.4, 1.9, 6.5), (2.4, 1.5, 0.9), 46),
        (15.6, (13.4, 2.4, 9.4), (13.8, 2.15, 0.2), 48),  # "брата Валерчіка"
        (16.4, (14.0, 2.5, 11.0), (14.2, 2.1, 0.4), 48),
        (17.5, (14.0, 2.7, 12.4), (14.1, 2.1, 0.6), 48),
        (18.3, (13.2, 3.0, 14.6), (13.4, 2.45, -0.2), 50),  # the car, the arch
        (19.15, (13.5, 3.0, 14.6), (13.75, 2.6, -0.2), 50),
        (19.35, (13.6, 3.0, 14.4), (13.8, 2.6, -0.2), 50),
        (19.9, (2.6, 2.3, 9.0), (2.4, 2.45, 0.6), 48),  # "новосілля"
        (20.8, (2.5, 2.3, 8.0), (2.4, 2.5, 0.8), 47),
        (21.4, (2.4, 2.3, 7.0), (2.4, 2.4, 0.9), 46),
        (22.0, (-2.6, 2.5, 8.4), (-3.1, 2.25, 0.9), 47),  # the rent
        (22.75, (-3.0, 2.6, 8.6), (-3.2, 2.3, 0.8), 48),
        (23.6, (-14.6, 4.4, 21.5), (-15.0, 3.0, 0.0), 49),  # "мої кімнати"
        (24.15, (-14.4, 4.2, 20.6), (-14.9, 2.9, 0.0), 49),
        (25.0, (-2.0, 2.8, 10.0), (-1.6, 2.15, -0.6), 49),  # "План"
        (26.0, (-1.6, 2.7, 9.4), (-1.3, 2.15, -0.6), 48),
        (26.7, (0.2, 2.5, 7.8), (0.35, 2.15, -0.4), 47),  # the little trailer
        (27.0, (-0.2, 2.5, 7.6), (0.0, 2.1, -0.4), 47),
        (27.7, (-3.2, 2.4, 7.2), (-3.75, 1.85, 0.2), 47),
        (28.9, (-3.4, 2.3, 6.9), (-3.65, 1.85, 0.4), 47),  # the pass
        (29.6, (-2.9, 2.4, 8.2), (-3.1, 2.25, 0.9), 48),  # "відмовився"
        (30.5, (-2.0, 2.6, 9.9), (-2.05, 2.25, 0.6), 49),
        (31.3, (-2.0, 2.6, 9.7), (-2.1, 2.25, 0.6), 49),
        (32.0, (-3.0, 2.3, 8.0), (-3.5, 2.2, 0.9), 48),  # "віддайте свій"
        (32.8, (-2.6, 2.3, 8.2), (-3.0, 2.2, 0.8), 48),
        (33.7, (0.2, 2.3, 8.4), (0.3, 1.95, 0.6), 47),  # "застарі"
        (34.85, (0.1, 2.2, 7.8), (0.2, 1.9, 0.6), 46),
        (35.6, (-3.1, 2.3, 6.8), (-3.6, 1.95, 0.3), 47),  # the phone
        (37.0, (-3.5, 2.4, 7.4), (-4.05, 2.3, 0.4), 47),
        (37.95, (-3.7, 2.4, 7.2), (-4.05, 2.3, 0.4), 47),
        (38.75, (-11.9, 2.9, 5.6), (-12.65, 2.25, -1.9), 47),  # "те саме"
        (39.6, (-12.0, 2.8, 5.2), (-12.75, 2.2, -1.9), 47),
        (40.4, (-11.6, 3.0, 8.6), (-12.0, 2.3, -1.6), 49),  # "дітям"
        (41.2, (-11.4, 3.0, 8.8), (-11.8, 2.3, -1.4), 49),
        (41.95, (-10.4, 2.4, 6.8), (-9.5, 2.2, 0.5), 46),  # "з моїм будинком"
        (43.0, (-10.3, 2.4, 6.4), (-9.5, 2.2, 0.5), 45),
        (43.75, (-11.2, 2.9, 11.0), (-11.35, 2.2, -0.4), 50),  # "колись"
        (45.2, (-11.0, 2.8, 10.6), (-11.15, 2.2, -0.3), 50),
        (45.75, (-10.2, 2.4, 6.9), (-9.6, 2.1, 0.6), 46),  # "переїдеш"
        (46.4, (-10.1, 2.4, 6.2), (-9.5, 2.1, 0.6), 45),
        (47.5, (-10.1, 2.4, 6.1), (-9.5, 2.1, 0.6), 45),
    ],
    light="day",
    shadow=((2, 0, 0), 29),
    sd=0.24,
)

scene = Scene(length=LENGTH, shots=[take], world=world, animate=animate, cast=CAST, music=0, cues=())
