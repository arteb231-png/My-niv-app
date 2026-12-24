"""Christmas props for both films, built with the engine's pen (Kit)."""
from math import cos, pi, sin

import numpy as np

from engine.core import V, lathe, roll, rot, tilt
from engine.kit import CLOTH, GLOW, GROUND, LEAF, MATTE, PLANKS, SHINY, Kit, ink, shade

CREAM, GOLD, RED, WOOD, DARK, INK = "#fff3d6", "#eab02e", "#d23a2e", "#a9713f", "#6b4229", "#211712"


def plate(m, o, s=1.0, colour="#f7f1e4", rim="#c0392b", yaw=0.0):
    k = Kit(m, o, yaw, s)
    k.turn(0, 0, 0, [0.001, 0.2, 0.36, 0.37, 0.24, 0.001], [0, 0, 0.07, 0.085, 0.035, 0.03], colour, SHINY, n=29)
    k.turn(0, 0.066, 0, [0.31, 0.345, 0.35, 0.31], [0, 0.012, 0.02, 0.01], rim, n=29)


def spoon(m, a, b, colour="#a9713f", s=1.0):
    """A wooden spoon from the grip a to the bowl b."""
    k = Kit(m)
    a, b = np.asarray(a, float), np.asarray(b, float)
    k.path([a, a + (b - a) * 0.8], 0.032 * s, colour)
    u = (b - a) / np.linalg.norm(b - a)
    from engine.core import align

    m.ball(b, V(0.095, 0.15, 0.045) * s, MATTE, ink(shade(colour, 0.12)), align(u), 13, 9)


def candle(m, o, t=0.0, lit=1.0, h=0.42, s=1.0, holder=True):
    k = Kit(m, o, 0, s)
    if holder:
        k.turn(0, 0, 0, [0.001, 0.2, 0.23, 0.21, 0.1, 0.1, 0.001], [0, 0, 0.05, 0.05, 0.04, 0.12, 0.12], GOLD, SHINY, n=21)
        k.path([(0.2, 0.05, 0), (0.32, 0.1, 0), (0.3, 0.2, 0), (0.19, 0.06, 0)], 0.022, GOLD, SHINY, n=7, bend=True)
    k.can(0, 0.06, 0, 0.075, h, "#fbf3dc", n=15)
    k.ball(0.05, h - 0.02, 0.05, (0.03, 0.07, 0.03), "#fbf3dc", n=9, rows=7)
    k.rod((0, h + 0.05, 0), (0, h + 0.13, 0), 0.012, INK, n=6)
    if lit > 0.02:
        f = lit * (1 + 0.1 * sin(17 * t) + 0.07 * sin(29 * t + 1))
        lean = 0.03 * sin(7 * t)
        k.turn(lean, h + 0.08, 0, [0.001, 0.075, 0.09, 0.045, 0.001], [0, 0.04 * f, 0.13 * f, 0.29 * f, 0.44 * f], "#ffca55", GLOW, n=13, round=True)
        k.ball(lean, h + 0.18 * f, 0.03, (0.055, 0.1 * f, 0.07), "#fff8d8", GLOW, n=11, rows=9)
        m.flame = k.at(lean, h + 0.22, 0)


def kolach(m, o, s=1.0, tiers=2, light=None):
    """Braided Christmas bread rings, optionally with a candle in the middle."""
    k = Kit(m, o, 0, s)
    for j in range(tiers):
        r, y = 0.36 - 0.07 * j, 0.1 + 0.17 * j
        for i in range(12):
            a = i * pi / 6 + 0.25 * j
            k.ball(r * cos(a), y + 0.02 * (i % 2), r * sin(a), (0.13, 0.1, 0.085), ("#c97f35", "#dc9a4a")[i % 2], R=rot(-a + pi / 2) @ roll(0.45), n=13, rows=9)
    if light is not None:
        candle(m, k.at(0, 0.08, 0), light, h=0.55, s=0.85 * s, holder=False)


def bowl(m, o, r=0.3, colour="#b4633a", fill="#8f2748", band=CREAM):
    k = Kit(m, o, 0, r / 0.3)
    k.turn(0, 0, 0, [0.001, 0.15, 0.26, 0.3, 0.27, 0.001], [0, 0, 0.1, 0.24, 0.24, 0.2], colour, SHINY, n=25)
    k.turn(0, 0.13, 0, [0.285, 0.302, 0.304], [0, 0.03, 0.05], band, n=25)
    k.can(0, 0.19, 0, 0.27, 0.02, fill, n=23)


def varenyky(m, o, s=1.0):
    plate(m, o, 1.15 * s, rim="#2f62c4")
    k = Kit(m, o, 0, s)
    for i in range(8):
        a = i * 2.4
        r = 0.2 if i < 6 else 0.04
        k.ball(r * cos(a), 0.1 + 0.07 * (i // 4), r * sin(a), (0.13, 0.055, 0.075), "#f6e8c9", R=rot(a), n=13, rows=9)
        k.ball(r * cos(a), 0.15 + 0.07 * (i // 4), r * sin(a), (0.02, 0.012, 0.02), "#c98a3a", n=7, rows=5)


def fishplate(m, o, yaw=0.0, s=1.0):
    from engine import props

    k = Kit(m, o, yaw, s)
    k.turn(0, 0, 0, [0.001, 0.35, 0.52, 0.5, 0.001], [0, 0, 0.05, 0.06, 0.03], "#f7f1e4", SHINY, n=29, depth=0.6)
    props.fish(m, k.at(0.05, -0.02, 0), yaw, 0.8 * s, colour="#c98a4b")


def didukh(m, o, s=1.0, t=0.0):
    """The Christmas sheaf: wheat tied with an embroidered ribbon."""
    k = Kit(m, o, 0, s)
    for i in range(46):
        a, q = i * 2.4, (i / 45) ** 0.6
        foot = (0.33 * q * cos(a), 0, 0.33 * q * sin(a))
        waist = (0.12 * q * cos(a), 0.85, 0.12 * q * sin(a))
        top = (0.62 * q * cos(a), 1.75 + 0.3 * (1 - q), 0.62 * q * sin(a) + 0.02 * sin(2 * t + i))
        k.path([foot, waist, top], 0.016, ("#e2b84e", "#d3a23c")[i % 2], n=5)
        d = np.array(top) - np.array(waist)
        d = d / np.linalg.norm(d)
        from engine.core import align

        m.ball(k.at(*(np.array(top) + d * 0.1)), V(0.045, 0.17, 0.045) * s, MATTE, ink(("#f0c95c", "#e0b145")[i % 2]), align(d), 7, 7)
    k.turn(0, 0.72, 0, [0.15, 0.18, 0.18, 0.15], [0, 0.02, 0.26, 0.28], RED, CLOTH, n=17)
    k.turn(0, 0.82, 0, [0.183, 0.187, 0.187, 0.183], [0, 0.01, 0.07, 0.08], CREAM, CLOTH, n=17)
    for d in (-1, 1):
        k.path([(0.05 * d, 0.85, 0.17), (0.2 * d, 0.6, 0.27), (0.24 * d, 0.32, 0.3)], [0.03, 0.05, 0.06], RED, CLOTH, bend=True)
    k.solid(0, 0, 0.6, 0.6, 1.6, name="didukh")


def fir_tree(m, o, h=3.0, t=0.0, lights=1.0, star=True, seed=0):
    """A small decorated Christmas tree in a bucket."""
    k = Kit(m, o, 0, h / 3.0)
    k.turn(0, 0, 0, [0.001, 0.26, 0.34, 0.36, 0.3], [0, 0, 0.42, 0.45, 0.42], RED, n=21)
    k.can(0, 0.3, 0, 0.07, 0.5, DARK)
    tiers = [(0.95, 0.55, 1.0), (0.78, 1.1, 0.95), (0.58, 1.62, 0.85), (0.36, 2.1, 0.75)]
    a = np.linspace(0, 2 * pi, 37)
    for j, (r, y, up_) in enumerate(tiers):
        prof_r = np.array([0.05, 0.8, 1.0, 0.72, 0.35, 0.02]) * r
        prof_y = np.array([0.12, 0.02, 0.0, 0.25, 0.6, 1.0]) * up_ * 0.92 + y
        q = lathe(prof_r, prof_y, 37)
        w = np.array([0, 0.6, 1, 0.5, 0.2, 0])[:, None]
        q[:, :, 1] += 0.06 * np.sin(9 * a + j) * w
        q[:, :, [0, 2]] *= (1 + 0.09 * np.cos(9 * a + j) * w)[:, :, None]
        m.add(q * k.s + k.o, LEAF, ink(("#1f7a50", "#25895a", "#2c9864", "#36a870")[j]), uv=q)
        for i in range(7):
            b = i * 2 * pi / 7 + 0.5 * j + seed
            x, z = 0.93 * r * sin(b), 0.93 * r * cos(b)
            if i % 2:
                k.ball(x, y + 0.02, z, 0.07, ("#e0463a", GOLD, "#4f8fd6", "#f6efe2")[(i + j) % 4], SHINY, n=11, rows=9)
            elif lights > 0.02:
                g = lights * (0.75 + 0.25 * sin(5 * t + 2.1 * i + j))
                k.ball(x, y + 0.1, z, 0.045 + 0.018 * g, ("#ffd76a", "#ff9a5a", "#9fe0ff")[(i + j) % 3], GLOW, n=9, rows=7)
    if star:
        five_star(m, k.at(0, 3.02, 0), 0.24 * k.s)
    k.solid(0, 0, 0.9, 0.9, 3, name="tree")


def five_star(m, o, r=0.25, colour="#ffd45a", R=None, k=GLOW, points=5):
    R = np.eye(3) if R is None else R
    a = np.linspace(0, 2 * pi, 2 * points + 1)
    rad = np.where(np.arange(2 * points + 1) % 2 == 0, 1.0, 0.45) * r
    ring = np.stack((rad * np.sin(a), rad * np.cos(a), 0 * a), 1)
    q = np.stack((0 * ring + V(0, 0, 0.28 * r), ring, 0 * ring - V(0, 0, 0.28 * r)))
    m.add(q @ R.T + np.asarray(o, float), k, ink(colour), uv=q)


def gull(m, o, yaw=0.0, s=1.0, laugh=0.0, t=0.0, shock=0.0, look=0.0):
    """A herring gull that looks to +X. laugh 0..1 shakes it and opens the beak."""
    j = laugh * abs(sin(15 * t))
    k = Kit(m, np.asarray(o, float) + V(0, 0.05 * j, 0), yaw, s)
    b = k.sub(0, 0.34, 0, R=roll(0.12 + 0.35 * laugh))
    b.ball(0, 0.18, 0, (0.46, 0.29, 0.27), "#fbfaf4", n=25, rows=15)
    b.turn(-0.36, 0.2, 0, [0.16, 0.1, 0.001], [0, 0.25, 0.42], "#3c4254", R=roll(pi / 2 + 0.1), depth=0.55, n=13)
    for z in (-1, 1):
        flap = 0.25 * j + 0.9 * shock
        b.ball(-0.08, 0.24 + 0.16 * flap, 0.25 * z + 0.12 * flap * z, (0.42, 0.18, 0.07), "#9aa6bd", R=tilt(-0.9 * flap * z), n=17, rows=11)
        k.rod((0.02, 0.36, 0.1 * z), (0.04, 0.02, 0.1 * z), 0.022, "#f08a3c", n=7)
        k.ball(0.09, 0.02, 0.1 * z, (0.11, 0.02, 0.07), "#f08a3c", n=9, rows=6)
    h = b.sub(0.36, 0.5 + 0.05 * j, 0, yaw=look, R=None if not look else rot(look))
    h.ball(-0.04, -0.12, 0, (0.18, 0.26, 0.17), "#fbfaf4")
    h.ball(0, 0.1, 0, (0.24, 0.22, 0.21), "#fbfaf4", n=21, rows=13)
    gape = 0.12 + 0.75 * max(j * laugh, shock)
    for side, up_ in ((1, 1), (-1, -1)):
        h.turn(0.18, 0.05, 0, [0.09, 0.075, 0.05, 0.001], [0, 0.14, 0.26, 0.33], ("#ffb52e", "#f08a24")[up_ < 0], GLOW, R=roll(-pi / 2 + up_ * gape * 0.5), n=11, depth=0.8)
    if gape > 0.3:
        h.ball(0.24, 0.05, 0, (0.09, 0.05 + 0.05 * gape, 0.05), "#b8342c", n=9, rows=7)
    for z in (-1, 1):
        if laugh > 0.5 and shock < 0.3:
            h.path([(0.09, 0.15, 0.175 * z), (0.13, 0.2, 0.17 * z), (0.18, 0.15, 0.145 * z)], 0.018, INK, n=6, bend=True)
        else:
            e = 1 + 0.5 * shock
            h.ball(0.13, 0.16, 0.135 * z, (0.055 * e, 0.07 * e, 0.06 * e), "#ffffff", n=11, rows=8)
            h.ball(0.165, 0.16, 0.155 * z, (0.03, 0.038, 0.035), INK, SHINY, n=9, rows=7)


def lantern(m, o, s=1.0, lit=1.0, t=0.0):
    """A ship's lantern, held by its ring at the place."""
    k = Kit(m, o, 0, s)
    k.path([(-0.13, -0.28, 0), (-0.12, -0.08, 0), (0, 0, 0), (0.12, -0.08, 0), (0.13, -0.28, 0)], 0.018, "#3a3f4e", bend=True, n=7)
    k.turn(0, -0.36, 0, [0.17, 0.15, 0.06, 0.001], [0, 0.03, 0.12, 0.14], "#3a3f4e", SHINY, n=15)
    k.turn(0, -0.78, 0, [0.001, 0.18, 0.18, 0.15], [0, 0, 0.07, 0.09], "#3a3f4e", SHINY, n=15)
    k.can(0, -0.69, 0, 0.12, 0.33, "#ffcf6b" if lit > 0.05 else "#4a4d5c", GLOW if lit > 0.05 else SHINY, n=15)
    for i in range(4):
        a = i * pi / 2 + 0.4
        k.rod((0.15 * cos(a), -0.7, 0.15 * sin(a)), (0.15 * cos(a), -0.35, 0.15 * sin(a)), 0.014, "#3a3f4e", n=6)


def garland(m, a, b, sag=0.35, n=9, t=0.0, on=1.0, colours=("#ffd76a", "#ff8f5a", "#8fd8ff", "#ff6b6b")):
    a, b = np.asarray(a, float), np.asarray(b, float)
    u = np.linspace(0, 1, 4 * n + 1)
    p = a + (b - a) * u[:, None] - V(0, 1, 0) * (4 * sag * u * (1 - u))[:, None]
    k = Kit(m)
    for i in range(len(p) - 1):
        m.rod(p[i], p[i + 1], 0.014, MATTE, ink("#2e4a3a"), 5)
    for i in range(n):
        q = p[4 * i + 2]
        c = colours[i % len(colours)]
        g = on * (0.7 + 0.3 * sin(4 * t + 1.7 * i))
        k.ball(q[0], q[1] - 0.08, q[2], (0.055, 0.08, 0.055), c if g > 0.1 else shade(c, -0.5), GLOW if g > 0.1 else SHINY, n=9, rows=7)


def disc(m, o, r, ground=6, n=49):
    q = lathe(np.linspace(0.001, r, 6), np.zeros(6), n) + np.asarray(o, float)
    m.add(q, GROUND, ground, n=np.broadcast_to(V(0, 1, 0), q.shape))


def shell(m, r, y0, y1, a0, a1, colour, k=MATTE, inward=False, n=40, rows=2, o=(0, 0, 0)):
    """A piece of a round wall: angles from +Z towards +X."""
    a = np.linspace(a0, a1, n)
    rr = np.broadcast_to(np.asarray(r, float), rows)[:, None] if np.ndim(r) == 0 else np.linspace(r[0], r[1], rows)[:, None]
    y = np.linspace(y0, y1, rows)[:, None]
    q = np.stack((rr * np.sin(a), np.broadcast_to(y, (rows, n)), rr * np.cos(a)), 2) + np.asarray(o, float)
    nn = np.stack(np.broadcast_arrays(np.sin(a)[None], np.zeros((rows, n)), np.cos(a)[None]), 2) * (-1 if inward else 1)
    m.add(q, k, ink(colour), n=nn, uv=q, closed=False)


def edge(m, a, r0, r1, y0, y1, colour, face, k=MATTE):
    """The cut face of a wall at an angle; face=+1 looks to growing angles."""
    d, tg = V(sin(a), 0, cos(a)), V(cos(a), 0, -sin(a)) * face
    q = np.array([[d * r0 + V(0, y0, 0), d * r1 + V(0, y0, 0)], [d * r0 + V(0, y1, 0), d * r1 + V(0, y1, 0)]])
    m.add(q, k, ink(colour), n=np.broadcast_to(tg, q.shape), uv=q, closed=False)
