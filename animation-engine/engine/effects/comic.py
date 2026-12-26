"""Effects made of geometry: signs over a head, impacts, weather, fire, celebrations.

Every function draws one moment: name(m, place, t, ...), t is seconds since the effect began. Outside its life it draws
nothing, so it is safe to call it in every frame. `python -m engine catalog effects` draws them all.
"""

from math import cos, pi, sin
from types import SimpleNamespace

import numpy as np

from ..core import V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit
from ..kit import CLOTH, GLASS, GLOW, MATTE, SHINY, WATER, Kit, shade

EFFECTS = {}
FIRE = ("#fff3b0", "#ffc93c", "#ff8a1f", "#e8451f")
PARTY = ("#e0463a", "#f7cf2e", "#3fa0c8", "#4fb06a", "#e8508a", "#f6efe2")


def effect(group, life=None, show=0.5, **options):
    """life: seconds it takes, None: goes on for ever. show: the moment for the catalogue."""

    def register(f):
        EFFECTS[f.__name__] = SimpleNamespace(draw=f, group=group, life=life, show=show, options=options)
        return f

    return register


def _facing(m, o):
    """A frame at o that looks at the camera, upright."""
    eye = getattr(m, "eye", None)
    d = V(0, 0, 1) if eye is None else np.asarray(eye, float) - o
    return rot(np.arctan2(d[0], d[2]))


def _pop(t, d=0.18):
    """Grows with a small overshoot."""
    u = sat(t / d)
    return ease(0, 1, u) + 0.22 * sin(pi * u) * (u < 1)


def _alive(t, life, out=0.15):
    return 0.0 if t < 0 or t > life else _pop(t) * (1 - ease(life - out, life, t))


def _star(k, x, y, z, r, colour, points=5, inner=0.45, kind=SHINY, R=eye3, thick=0.25, turn=0.0):
    """A solid star that faces +Z."""
    n = 2 * points
    a = np.arange(n + 1) * pi / points + turn
    w = np.where(np.arange(n + 1) % 2, inner, 1.0)[:, None] * r
    q = np.stack((np.sin(a), np.cos(a), 0 * a), 1) * w
    c = V(0, 0, thick * r)
    rows = np.stack([0 * q + c, 0.7 * q + 0.62 * c, q, 0.7 * q - 0.62 * c, 0 * q - c])
    k.sheet(rows @ R.T + V(x, y, z), colour, kind)


def _heart(k, x, y, z, r, colour, R=eye3):
    a = np.linspace(0, 2 * pi, 33)
    q = np.stack((16 * np.sin(a) ** 3, 13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a), 0 * a), 1) / 16 * r
    s = np.sin(np.linspace(0.02, pi - 0.02, 9))[:, None, None]
    d = np.cos(np.linspace(0.02, pi - 0.02, 9))[:, None, None] * V(0, 0, 0.42 * r)
    k.sheet((q[None] * s**0.7 + d) @ R.T + V(x, y, z), colour, SHINY)


# ---------- signs over a head: place is the centre of the head, act(...).head ----------
@effect("signs", 1.4)
def exclaim(m, o, t, colour="#e0463a", life=1.4, s=1.0):
    """A big exclamation mark jumps up."""
    a = _alive(t, life)
    if a:
        k = Kit(m, np.asarray(o, float) + V(0, 0.78 * s + 0.05 * sin(9 * t), 0), s=s * a, R=_facing(m, o) @ roll(0.1 * sin(11 * t)))
        k.turn(0, 0.24, 0, [0.001, 0.06, 0.1, 0.125, 0.09, 0.001], [0, 0.0, 0.2, 0.42, 0.52, 0.54], colour, SHINY, round=True)
        k.ball(0, 0.09, 0, 0.088, colour, SHINY)


@effect("signs", 1.6)
def question(m, o, t, colour="#2f7fd0", life=1.6, s=1.0):
    a = _alive(t, life)
    if a:
        k = Kit(m, np.asarray(o, float) + V(0, 0.78 * s, 0), s=s * a, R=_facing(m, o) @ roll(0.14 * sin(5 * t)))
        k.path([(-0.17, 0.52, 0), (-0.13, 0.66, 0), (0.02, 0.72, 0), (0.16, 0.62, 0), (0.13, 0.46, 0), (0.01, 0.37, 0), (0, 0.25, 0)], [0.07, 0.078, 0.082, 0.082, 0.078, 0.07, 0.055], colour, SHINY, n=15, bend=True)
        k.ball(0, 0.08, 0, 0.08, colour, SHINY)


@effect("signs", 1.8)
def idea(m, o, t, life=1.8, s=1.0):
    """A light bulb lights up."""
    a = _alive(t, life)
    if a:
        k = Kit(m, np.asarray(o, float) + V(0, 0.8 * s, 0), s=s * a, R=_facing(m, o))
        on = t > 0.22
        k.turn(0, 0.14, 0, [0.075, 0.09, 0.17, 0.21, 0.17, 0.001], [0, 0.05, 0.17, 0.3, 0.43, 0.5], "#ffe45c" if on else "#d8dce6", GLOW if on else SHINY, round=True)
        for i in range(4):
            k.turn(0, 0.02 + 0.032 * i, 0, [0.06, 0.082, 0.06], [0, 0.016, 0.032], "#8f939f", SHINY)
        k.ball(0, 0.01, 0, 0.045, "#3a3744", SHINY)
        if on:
            for i in range(9):
                b = -2.0 + 4.0 * i / 8
                r = 0.33 + 0.03 * sin(9 * t + 2 * i)
                k.rod((r * sin(b), 0.42 + r * cos(b), 0), ((r + 0.14) * sin(b), 0.42 + (r + 0.14) * cos(b), 0), 0.022, "#ffc93c", GLOW, n=8)


@effect("signs", None, 0.8)
def hearts(m, o, t, colour="#e8456a", rate=2.6, s=1.0):
    """Hearts rise one after another."""
    R = _facing(m, o)
    for i in range(int(max(0, t * rate - 5)), int(t * rate) + 1):
        u = (t - i / rate) * rate / 5
        if 0 < u < 1:
            x = 0.42 * sin(2.4 * i) + 0.1 * sin(6 * u + i)
            k = Kit(m, np.asarray(o, float) + R @ V(x, 0.45 + 1.15 * u, 0.25) * s, s=s * _pop(u * 1.6) * (1 - ease(0.75, 1, u)), R=R)
            _heart(k, 0, 0, 0, 0.15 + 0.04 * (i % 3), colour, roll(0.3 * sin(4 * u + i)))


@effect("signs", None)
def dizzy_stars(m, o, t, n=5, s=1.0):
    """Stars circle over the head."""
    for i in range(n):
        a = 3.6 * t + i * 2 * pi / n
        p = np.asarray(o, float) + V(0.62 * cos(a), 0.62 + 0.07 * sin(2 * a), 0.62 * sin(a)) * s
        _star(Kit(m, p, s=s, R=_facing(m, p)), 0, 0, 0, 0.12, "#f7cf2e", kind=GLOW, turn=2 * t + i)


@effect("signs", None, 1.6)
def snore(m, o, t, colour="#5b7fd6", s=1.0):
    """Z z z."""
    R = _facing(m, o)
    for i in range(int(max(0, t * 1.1 - 3)), int(t * 1.1) + 1):
        u = (t - i / 1.1) * 1.1 / 3
        if 0 < u < 1:
            r = (0.08 + 0.13 * u) * (1 - ease(0.85, 1, u)) * s
            k = Kit(m, np.asarray(o, float) + R @ V(0.42 + 0.5 * u + 0.05 * sin(9 * u), 0.42 + 1.0 * u, 0.2) * s, s=max(r, 1e-3), R=R @ roll(-0.25 + 0.2 * sin(6 * u)))
            k.path([(-1, 1, 0), (1, 1, 0), (-1, -1, 0), (1, -1, 0)], 0.24, colour, SHINY)


@effect("signs", None)
def anger(m, o, t, colour="#d8262a", s=1.0):
    """The comic vein and puffs of steam from the ears."""
    R = _facing(m, o)
    p = 1 + 0.16 * sin(16 * t)
    k = Kit(m, np.asarray(o, float) + R @ V(0.36, 0.42, 0.34) * s, s=0.13 * p * s, R=R)
    for i in range(4):
        q = rot(0) @ roll(i * pi / 2)
        k.path([q @ V(*c) for c in ((0.3, 1.15, 0), (0.36, 0.36, 0), (1.15, 0.3, 0))], 0.17, colour, SHINY, bend=True)
    for d in (-1, 1):
        for i in range(4):
            u = (1.7 * t + i / 4) % 1
            k = Kit(m, np.asarray(o, float) + R @ V(d * (0.56 + 0.75 * u), 0.05 + 0.3 * u, 0) * s, s=s)
            k.ball(0, 0, 0, (0.05 + 0.13 * u) * (1 - ease(0.7, 1, u)) + 0.001, "#f6f3ee", CLOTH, n=13, rows=9)


@effect("signs", None)
def sweat(m, o, t, s=1.0):
    """Drops fly off a nervous head."""
    R = _facing(m, o)
    for i in range(6):
        u = (1.3 * t + i * 0.37) % 1
        d = -1 if i % 2 else 1
        p = V(d * (0.46 + 0.5 * u), 0.3 + 0.12 * (i % 3) + 0.55 * u - 0.9 * u * u, 0.2)
        k = Kit(m, np.asarray(o, float) + R @ p * s, s=s * sin(pi * u) ** 0.5, R=R @ roll(-d * (0.9 + 1.2 * u)))
        k.turn(0, -0.07, 0, [0.001, 0.045, 0.05, 0.022, 0.001], [0, 0.02, 0.05, 0.12, 0.17], "#6fc3ee", SHINY, n=15, round=True)


@effect("signs", None)
def notes(m, o, t, s=1.0):
    """Music rises."""
    R = _facing(m, o)
    for i in range(int(max(0, 2 * t - 4)), int(2 * t) + 1):
        u = (t - i / 2) / 2
        if 0 < u < 1:
            d = -1 if i % 2 else 1
            k = Kit(m, np.asarray(o, float) + R @ V(d * (0.55 + 0.35 * u) + 0.1 * sin(8 * u), 0.1 + 1.3 * u, 0.2) * s, s=s * _pop(2 * u) * (1 - ease(0.8, 1, u)), R=R @ roll(0.25 * sin(7 * u + i)))
            c = ("#2f62c4", "#d23a2e", "#7a4fa0", "#2f8f8a")[i % 4]
            k.ball(-0.06, 0, 0, (0.09, 0.065, 0.05), c, SHINY, roll(0.35), 15, 11)
            k.rod((0.015, 0.02, 0), (0.015, 0.36, 0), 0.018, c, SHINY)
            if i % 3:
                k.path([(0.015, 0.36, 0), (0.11, 0.29, 0), (0.13, 0.19, 0)], [0.03, 0.03, 0.008], c, SHINY, bend=True)
            else:
                k.ball(0.17, 0.03, 0, (0.09, 0.065, 0.05), c, SHINY, roll(0.35), 15, 11)
                k.rod((0.245, 0.05, 0), (0.245, 0.39, 0), 0.018, c, SHINY)
                k.rod((0.015, 0.35, 0), (0.245, 0.38, 0), 0.034, c, SHINY)


@effect("signs", None)
def gloom(m, o, t, s=1.0, rain=True):
    """A small dark cloud rains on one person."""
    k = Kit(m, np.asarray(o, float) + V(0.05 * sin(1.5 * t), 1.05 * s, 0), s=s, R=_facing(m, o))
    for x, y, r in ((-0.42, 0, 0.24), (-0.14, 0.1, 0.32), (0.2, 0.08, 0.3), (0.46, 0, 0.22), (0, -0.05, 0.28)):
        k.ball(x, y, 0.03 * sin(9 * x), (r, 0.8 * r, 0.9 * r), "#6a7088", CLOTH)
    for i in range(16 if rain else 0):
        u = (1.8 * t + i * 0.618) % 1
        x = -0.5 + (i * 0.377) % 1.0
        k.rod((x, -0.2 - 1.1 * u, 0.3 * sin(5 * i)), (x, -0.34 - 1.1 * u, 0.3 * sin(5 * i)), 0.011, "#6fc3ee", SHINY, n=6)


@effect("signs", 3.0, 0.8, text="Привіт!")
def speech(m, o, t, text="...", life=3.0, s=1.0, side=1, w=None, colour="#fffaf0", thought=False):
    """A speech bubble with text to one side of the head; thought=True has small circles."""
    a = _alive(t, life)
    if not a:
        return
    R = _facing(m, o)
    w = w or min(2.4, max(0.9, 0.15 * len(text) + 0.35))
    k = Kit(m, np.asarray(o, float) + R @ V(side * (0.45 + 0.28 * w), 1.02, 0.25) * s, s=s * a, R=R @ roll(0.03 * sin(3 * t)))
    k.soft(0, 0, -0.05, w + 0.1, 0.72, 0.1, "#211712", CLOTH, e=0.42, n=41, rows=15)
    k.soft(0, 0, 0, w, 0.62, 0.12, colour, CLOTH, e=0.42, n=41, rows=15)
    if thought:
        for i, r in enumerate((0.11, 0.075, 0.05)):
            p = (-side * (0.28 * w + 0.12 * i), -0.42 - 0.15 * i)
            k.ball(*p, -0.05, r + 0.035, "#211712", CLOTH, n=15, rows=9)
            k.ball(*p, 0, r + 0.012, colour, CLOTH, n=15, rows=9)
    else:
        for z, g, c in ((-0.05, 0.05, "#211712"), (0.01, 0.0, colour)):
            x = -side * 0.25 * w
            k.path([(x, -0.2, z), (x - 0.1 * side, -0.42, z), (x - 0.24 * side, -0.56 - 0.5 * g, z)], [0.11 + g, 0.07 + g, 0.004 + 0.4 * g], c, CLOTH, bend=True)
    k.label(0, 0, 0.068, 0.86 * w, 0.42, text, colour)


# ---------- impacts ----------
@effect("impact", 1.1, text="БАХ!")
def bang(m, o, t, text="БАХ!", life=1.1, s=1.0, colour="#f7cf2e", edge="#e0463a"):
    """A comic burst with a word."""
    a = _alive(t, life)
    if a:
        k = Kit(m, o, s=s * a, R=_facing(m, o) @ roll(0.1 + 0.05 * sin(20 * t)))
        _star(k, 0, 0, -0.16, 1.25, "#211712", 13, 0.7, CLOTH, thick=0.03)
        _star(k, 0, 0, -0.1, 1.17, edge, 13, 0.7, CLOTH, thick=0.03)
        _star(k, 0, 0, -0.04, 0.96, colour, 13, 0.72, CLOTH, thick=0.03, turn=0.1)
        k.label(0, 0, 0.03, 1.3, 0.5, text, colour)


@effect("impact", 0.5, 0.18)
def hit(m, o, t, s=1.0, colour="#fff3b0", n=9):
    """Short rays from a blow."""
    if 0 <= t < 0.5:
        u = t / 0.5
        k = Kit(m, o, s=s, R=_facing(m, o))
        for i in range(n):
            a = i * 2 * pi / n + 0.3
            d = V(sin(a), cos(a), 0)
            r0, r1 = lerp(0.12, 0.75, ease(0, 1, u)), lerp(0.3, 0.95, ease(0, 0.7, u))
            k.path([d * r0, d * (r0 + r1) / 2, d * r1], [0.012, 0.055 * (1 - u), 0.004], (colour, "#ffb23c")[i % 2], GLOW, n=7)
        if u < 0.4:
            _star(k, 0, 0, 0, 0.34 * (1 - u), "#ffffff", 8, 0.5, GLOW, thick=0.1)


@effect("impact", 0.9, 0.35)
def dust(m, o, t, s=1.0, colour="#d8c4a0", n=14, life=0.9):
    """Puffs roll out on the ground from a landing or a stop."""
    if 0 <= t < life:
        u = t / life
        for i in range(n):
            a = i * 2 * pi / n + 0.4 * sin(7 * i)
            r = s * (0.2 + (0.85 + 0.3 * sin(3 * i)) * ease(-0.4, 1, u))
            size = s * (0.13 + 0.12 * u + 0.05 * sin(5 * i)) * (1 - ease(0.45, 1, u))
            if size > 0.004:
                Kit(m, o).ball(r * cos(a), size * 0.7 + 0.18 * s * u, r * sin(a), (size, 0.85 * size, size), shade(colour, 0.1 * sin(i)), CLOTH, n=13, rows=9)


@effect("impact", 1.6, 0.3)
def explosion(m, o, t, s=1.0):
    """A fire ball, flying lumps, then smoke. Add m.uniforms["flash"] and the cue "boom"."""
    if not 0 <= t < 1.6:
        return
    g = np.random.default_rng(5)
    k = Kit(m, o, s=s)
    for i in range(46):
        d = unit(g.normal(size=3) * V(1, 0.8, 1) + V(0, 0.35, 0))
        speed, r, late = g.uniform(0.6, 1.5), g.uniform(0.28, 0.5), g.uniform(0, 0.12)
        u = sat((t - late) / 1.35)
        if not 0 < u < 1:
            continue
        p = d * speed * (1 - (1 - u) ** 3) + V(0, 0.7 * u * u, 0)
        size = r * ease(0, 0.18, u) * (1 - ease(0.45, 1, u)) + 0.001
        heat = min(3, int(u * 9 + g.uniform(0, 1)))
        k.ball(*p, size, FIRE[heat] if u < 0.38 else ("#7a6a68", "#5a5058", "#8f8280")[i % 3], GLOW if u < 0.38 else CLOTH, n=13, rows=9)
    for i in range(16):
        d = unit(g.normal(size=3) + V(0, 0.9, 0))
        u = t / 1.2
        if u < 1:
            p = d * 3.2 * u + V(0, -2.4 * u * u, 0)
            k.box(*p, 0.12, 0.09, 0.14, ("#3a3440", "#ff8a1f")[i % 2], GLOW if i % 2 else MATTE, rot(9 * u + i) @ tilt(7 * u))


@effect("impact", 0.7, 0.3)
def shockwave(m, o, t, s=1.0, colour="#fff6d8"):
    """A ring runs out over the ground."""
    if 0 <= t < 0.7:
        u = t / 0.7
        r = s * (0.3 + 2.6 * ease(-0.5, 1, u))
        w = 0.07 * s * (1 - u)
        Kit(m, o).path([(r * cos(a), 0.05 + w, r * sin(a)) for a in np.linspace(0, 2 * pi, 49)], max(w, 0.003), colour, GLOW, n=9)


@effect("impact", 1.0, 0.35)
def splash(m, o, t, s=1.0, colour="#6fc3ee"):
    """A crown of water and drops."""
    if not 0 <= t < 1:
        return
    k = Kit(m, o, s=s)
    h = 0.9 * sin(pi * sat(t / 0.7)) if t < 0.7 else 0
    if h > 0.02:
        a = np.linspace(0, 2 * pi, 49)
        r = 0.4 + 0.75 * ease(0, 0.7, t)
        rows = [np.stack(((r + 0.32 * v * v) * np.cos(a), h * v * (0.75 + 0.25 * np.abs(np.sin(5 * a))), (r + 0.32 * v * v) * np.sin(a)), 1) for v in np.linspace(0, 1, 7)]
        k.sheet(np.stack(rows), colour, CLOTH)
    for i in range(20):
        a = i * 2.4
        p = V(cos(a), 0, sin(a)) * (0.5 + (1.1 + 0.3 * sin(i)) * t) + V(0, (3.4 + sin(3 * i)) * t - 5.2 * t * t, 0)
        if p[1] > 0:
            k.ball(*p, 0.055 + 0.02 * sin(i), colour, SHINY, n=9, rows=7)


@effect("impact", None, 0.4)
def speed_lines(m, o, t, s=1.0, yaw=0.0, colour="#ffffff", n=12):
    """Streaks behind something fast that goes along +Z of yaw."""
    k = Kit(m, o, yaw, s)
    for i in range(n):
        u = (2.6 * t + i * 0.618) % 1
        x, y = 0.75 * sin(2.4 * i), 0.3 + (i * 0.377 % 1) * 2.5
        z, long = -0.6 - 2.2 * u, 0.9 * sin(pi * u)
        k.path([(x, y, z), (x, y, z - long / 2), (x, y, z - long)], [0.004, 0.03, 0.003], colour, GLOW, n=6)


@effect("impact", 0.6, 0.12)
def lightning(m, o, t, top=9.0, s=1.0, seed=0, life=0.6):
    """A bolt from the sky to o; it flickers. Set m.uniforms["flash"] too."""
    if not 0 <= t < life or (0.16 < t < 0.24):
        return
    g = np.random.default_rng(seed + (t > 0.2))
    n = 9
    p = np.stack((np.cumsum(g.uniform(-0.75, 0.75, n)), np.linspace(top, 0, n), np.cumsum(g.uniform(-0.3, 0.3, n))), 1)
    p[:, [0, 2]] -= p[-1, [0, 2]]
    w = 0.13 * s * (1 - 0.8 * ease(0.3 * life, life, t))
    k = Kit(m, o)
    k.path(p, np.linspace(1.2, 0.5, n) * w, "#fffbe0", GLOW, n=7)
    for i in (2, 4, 6):
        d = g.uniform(-1, 1, 3) * V(1.6, 0, 0.6)
        k.path([p[i], p[i] + d * 0.5 + V(0, -0.8, 0), p[i] + d + V(0, -1.3, 0)], [0.6 * w, 0.4 * w, 0.004], "#d8ecff", GLOW, n=6)


# ---------- fire, water, magic ----------
@effect("magic", None)
def fire(m, o, t, s=1.0, n=9):
    """Tongues of flame: a fire place, a burning pan, a rocket (s sets the size; about 1.5 high)."""
    k = Kit(m, o, s=s)
    for i in range(n):
        a, r = 2.4 * i, 0.36 * np.sqrt(i / n)
        h = (1.5 - 2.3 * r) * (0.82 + 0.18 * sin(8.5 * t + 2.1 * i) + 0.08 * sin(15 * t + i))
        w = 0.25 - 0.22 * r
        bend = lambda v: V(r * cos(a) * (1 - 0.35 * v) + 0.13 * v * v * sin(6.5 * t + 1.7 * i - 3 * v), h * v, r * sin(a) * (1 - 0.35 * v) + 0.05 * v * sin(5 * t + i))
        for scale, colour, front in ((1, FIRE[2 + i % 2], 0), (0.66, FIRE[1], 0.1), (0.36, FIRE[0], 0.2)):
            v = np.linspace(0, 1, 9)
            p = np.stack([bend(q * (0.35 + 0.65 * scale)) for q in v]) + V(0, 0, front * w * 2.6)
            k.path(p, np.maximum(w * scale * np.sin(pi * np.clip(0.2 + 0.8 * v, 0, 1)) ** 0.8, 0.003), colour, GLOW, n=11)
    for i in range(8):
        u = (0.8 * t + i * 0.39) % 1
        k.ball(0.4 * sin(5 * i + 3 * u), 1.0 + 1.3 * u, 0.3 * cos(4 * i), 0.026 * (1 - u) + 0.002, "#ffc93c", GLOW, n=6, rows=5)


@effect("magic", None)
def sparkles(m, o, t, s=1.0, n=18, r=1.0, colours=("#fff3b0", "#ffd84a", "#ffffff")):
    """Small stars wink around a place: a new thing, magic, a clean floor."""
    R = _facing(m, o)
    for i in range(n):
        u = (1.1 * t + i * 0.618) % 1
        h = 1 - 2 * (i + 0.5) / n
        w = np.sqrt(1 - h * h)
        p = V(w * cos(2.4 * i), h, w * sin(2.4 * i)) * r * (0.8 + 0.4 * u)
        size = 0.13 * s * sin(pi * u) ** 2
        if size > 0.01:
            _star(Kit(m, np.asarray(o, float) + p * s, R=R), 0, 0, 0, size, colours[i % len(colours)], 4, 0.28, GLOW)


@effect("magic", None)
def portal(m, o, t, s=1.0, colours=("#7a4fd0", "#3fa0f0", "#e06af0"), yaw=0.0, open=1.0):
    """A glowing door into another place, 2.8 high, faces +Z of yaw."""
    k = Kit(m, np.asarray(o, float) + V(0, 1.5 * s, 0), yaw, s * max(open, 0.01))
    for j in range(6):
        r = 1.0 - 0.14 * j
        a = np.linspace(0, 2 * pi, 41)
        w = 1 + 0.05 * np.sin(5 * a + 4 * t * (-1) ** j + j)
        k.path(np.stack((0.92 * r * w * np.cos(a), 1.4 * r * w * np.sin(a), 0 * a - 0.03 * j), 1), 0.085 - 0.006 * j, colours[j % 3], GLOW, n=8)
    a = np.linspace(0, 2 * pi, 41)
    k.sheet(np.stack([np.stack((0.9 * v * np.cos(a), 1.36 * v * np.sin(a), 0 * a - 0.16), 1) for v in np.linspace(0.02, 1, 5)])[::-1], "#1d1440", GLOW)
    for i in range(16):
        u = (0.6 * t + i * 0.618) % 1
        b = 2.4 * i + 3 * u
        k.ball(1.25 * (1 - u) * cos(b), 1.8 * (1 - u) * sin(b), 0.5 * (1 - u), 0.04 * (1 - u) + 0.006, colours[i % 3], GLOW, n=8, rows=6)


@effect("magic", None)
def beam(m, o, t, height=7.0, r=1.4, colour="#bff5d0", s=1.0):
    """The light under a flying saucer: rings slide down a cone of rays."""
    k = Kit(m, o, s=s)
    for i in range(18):
        a = i * 2 * pi / 18 + 0.5 * t
        k.rod((0.28 * r * cos(a), height, 0.28 * r * sin(a)), (r * cos(a), 0.02, r * sin(a)), 0.016, colour, GLOW, n=6)
    for i in range(7):
        u = (0.45 * t + i / 7) % 1
        q = lerp(0.28 * r, r, u)
        k.path([(q * cos(a), height * (1 - u) + 0.03, q * sin(a)) for a in np.linspace(0, 2 * pi, 33)], 0.03, colour, GLOW, n=7)


@effect("magic", None)
def bubbles(m, o, t, s=1.0, n=16, height=3.0, colour="#a9e4f2"):
    """Soap or water bubbles rise."""
    k = Kit(m, o, s=s)
    for i in range(n):
        u = (0.3 * t + i * 0.618) % 1
        x, z = 0.9 * sin(2.4 * i) + 0.12 * sin(3 * t + i), 0.7 * cos(3.1 * i)
        r = (0.06 + 0.09 * (i * 0.37 % 1)) * _pop(6 * u) * (u < 0.97)
        if r > 0.004:
            y = height * u
            k.path([(x + r * cos(a), y + r * sin(a), z) for a in np.linspace(0, 2 * pi, 21)], 0.1 * r, colour, SHINY, n=7)
            k.path([(x + 0.68 * r * cos(a), y + 0.68 * r * sin(a), z + 0.1 * r) for a in np.linspace(1.9, 2.8, 6)], 0.13 * r, "#ffffff", GLOW, n=6)


@effect("magic", None)
def laser(m, o, t, to=(0, 0, 6), colour="#ff3a4a", s=1.0):
    """A ray from o to a point."""
    a, b = np.asarray(o, float), np.asarray(o, float) + np.asarray(to, float)
    k = Kit(m, (0, 0, 0))
    w = 0.035 * s * (1 + 0.25 * sin(50 * t))
    k.rod(a, b, w, colour, GLOW, n=9)
    k.ball(*b, 3 * w, "#ffffff", GLOW, n=11, rows=7)


# ---------- weather and celebrations ----------
@effect("sky", None)
def rain(m, o, t, area=9.0, height=8.0, n=260, colour="#a9d4ee", wind=0.6, splashes=True):
    """Drops around o (a place on the ground, usually under the camera's aim)."""
    g = np.random.default_rng(3)
    k = Kit(m, o)
    x, z, p = g.uniform(-area, area, n), g.uniform(-area, area, n), g.uniform(0, 1, n)
    v = 11.0
    for i in range(n):
        u = (t * v / height + p[i]) % 1
        y = height * (1 - u)
        q = V(x[i] + wind * u, y, z[i])
        k.rod(q, q + V(-0.05 * wind, 0.42, 0), 0.0095, colour, SHINY, n=5)
        if splashes and u > 0.93 and i % 2:
            r = 0.05 + 1.6 * (u - 0.93)
            k.path([(q[0] + r * cos(a), 0.025, z[i] + r * sin(a)) for a in np.linspace(0, 2 * pi, 11)], 0.008, colour, SHINY, n=5)


@effect("sky", None)
def confetti(m, o, t, area=4.0, height=6.0, n=150, colours=PARTY, burst=False):
    """Paper falls and turns. burst=True shoots it up from o and lets it come down once."""
    g = np.random.default_rng(8)
    k = Kit(m, o)
    for i in range(n):
        x, z, p, f = g.uniform(-1, 1), g.uniform(-1, 1), g.uniform(), g.uniform(2, 5)
        if burst:
            d = V(x * 1.7, g.uniform(3.4, 6.2), z * 1.2)
            q = d * V(1, 0, 1) * (1 - np.exp(-2.2 * t)) + V(0, d[1] * (1 - np.exp(-2.4 * t)) / 1.35 - 0.62 * t * t, 0)
            if t < 0 or q[1] < 0.02:
                continue
        else:
            u = (0.2 * t * (0.8 + 0.4 * p) + p) % 1
            q = V(x * area + 0.3 * sin(f * t + i), height * (1 - u), z * area)
        R = rot(f * t + i) @ tilt(1.4 * f * t + 2 * i)
        if i % 5 == 0:
            k.path([q + R @ V(0.045 * cos(a), 0.05 * a - 0.15, 0.045 * sin(a)) for a in np.linspace(0, 9, 13)], 0.012, colours[i % len(colours)], CLOTH, n=5)
        else:
            c = np.array([[(-1, -1, 0), (1, -1, 0)], [(-1, 1, 0), (1, 1, 0)]], float) * V(0.055, 0.085, 1)
            k.sheet(c @ R.T + q, colours[i % len(colours)], CLOTH)


@effect("sky", None)
def petals(m, o, t, area=6.0, height=6.0, n=90, colours=("#f3b6c8", "#f8d6e0", "#fbe9ee")):
    """Blossom, or autumn leaves with colours=("#d9772a", "#c9482a", "#e0a83a")."""
    g = np.random.default_rng(4)
    k = Kit(m, o)
    for i in range(n):
        x, z, p, f = g.uniform(-area, area), g.uniform(-area, area), g.uniform(), g.uniform(1, 2.4)
        u = (0.11 * t * (0.7 + 0.6 * p) + p) % 1
        q = V(x + 0.55 * sin(f * t + i) + 1.4 * u, height * (1 - u), z)
        R = rot(f * t + i) @ tilt(0.9 * sin(f * t)) @ roll(i)
        a = np.linspace(0, 1, 5)
        w = 0.075 * np.sin(pi * a**0.8)
        c = np.stack([np.stack((e * w, 0.02 * np.abs(e) * np.ones(5), 0.2 * (a - 0.5)), 1) for e in (-1.0, 0.0, 1.0)])
        k.sheet(c @ R.T + q, colours[i % len(colours)], CLOTH)


@effect("sky", None)
def money_rain(m, o, t, area=3.2, height=6.0, n=42):
    """Banknotes float down."""
    from .. import props

    g = np.random.default_rng(6)
    for i in range(n):
        x, z, p, f = g.uniform(-area, area), g.uniform(-area, area), g.uniform(), g.uniform(1.4, 2.6)
        u = (0.16 * t * (0.8 + 0.5 * p) + p) % 1
        q = np.asarray(o, float) + V(x + 0.3 * sin(f * t + i), height * (1 - u) + 0.03, z)
        props.money(m, q, s=0.62, R=rot(f * t + i) @ tilt(1.3 + 0.6 * sin(f * t)) @ roll(0.5 * sin(2 * t + i)))


@effect("sky", 1.8, 0.7)
def firework(m, o, t, s=1.0, colour="#ffd84a", up=6.0, seed=0):
    """A rocket goes up in 0.6 s and opens."""
    k = Kit(m, o, s=1.0)
    if 0 <= t < 0.6:
        y = up * ease(-0.5, 0.6, t)
        k.path([(0, y, 0), (0.03 * sin(40 * t), y - 0.5, 0), (0, y - 1.0, 0)], [0.06, 0.035, 0.004], "#fff3b0", GLOW, n=7)
    elif 0.6 <= t < 1.8:
        u = (t - 0.6) / 1.2
        c2 = shade(colour, 0.45)
        for i in range(54):
            h = 1 - 2 * (i + 0.5) / 54
            w = np.sqrt(1 - h * h)
            d = V(w * cos(2.4 * i + seed), h, w * sin(2.4 * i + seed))
            r = 1.9 * s * (1 - (1 - u) ** 2.6)
            tail = 1.9 * s * (1 - (1 - max(0, u - 0.13)) ** 2.6)
            g = V(0, up - 0.75 * u * u, 0)
            k.path([g + d * r, g + d * (r + tail) / 2, g + d * tail], np.array([0.05, 0.03, 0.003]) * s * (1 - u) + 0.002, (colour, c2)[i % 2], GLOW, n=6)


@effect("sky", None)
def balloons(m, o, t, n=12, area=3.0, colours=PARTY, speed=0.7):
    """A flock of balloons floats up."""
    k = Kit(m, o)
    for i in range(n):
        y = (speed * t + 1.1 * i) % 11 - 1.5
        x, z = area * sin(2.4 * i) + 0.2 * sin(1.3 * t + i), 0.6 * area * cos(3.7 * i)
        c = colours[i % len(colours)]
        k.turn(x, y, z, [0.001, 0.1, 0.27, 0.36, 0.33, 0.18, 0.001], [0, 0.03, 0.2, 0.46, 0.7, 0.88, 0.94], c, SHINY, n=25, round=True)
        k.ball(x, y - 0.02, z, 0.045, shade(c, -0.15), SHINY, n=9, rows=7)
        k.path([(x + 0.04 * sin(2 * t + 3 * v + i), y - 0.05 - 1.1 * v, z) for v in np.linspace(0, 1, 6)], 0.008, "#f6efe2", CLOTH, n=5)


@effect("sky", None)
def fog(m, o, t, area=10.0, n=22, colour="#e8ecf2"):
    """Low clouds creep over the ground."""
    g = np.random.default_rng(12)
    k = Kit(m, o)
    for i in range(n):
        x, z, r = g.uniform(-area, area), g.uniform(-area, 0), g.uniform(0.7, 1.5)
        x = (x + 0.25 * t + area) % (2 * area) - area
        k.ball(x, 0.05, z, (1.9 * r, 0.32 * r, 0.9 * r), shade(colour, -0.05 * (i % 3)), CLOTH, n=21, rows=11)
