"""Місто Вежин: маршрут погоні, плаха, ринок, брама, стіна з екраном. Усе статичне будується один раз."""

from math import cos, pi, sin

import numpy as np
from scipy.interpolate import CubicSpline

import kit
from engine.core import V, eye3, roll, rot, tilt, unit, up
from engine.environments import terrain
from kit import (WINDOW, AMBER, BLACK, BLOOD, CYAN, GLASS, GREEN, GUN, NAVY, OLDWOOD, PINK, PLASTER, RED, SACK, SCREEN, SLATE, STEEL, STONE,
                 TIMBER, WHITE, bar, quads, text)

# --- Маршрут -----------------------------------------------------------------
WAY = [(5.6, 3.4), (12, 4.2), (20, 4.0), (29, 4.2), (36.5, 2.2), (41, -4), (42, -13), (39, -22), (31, -28.4), (20, -30), (9, -30),
       (2.6, -29.6), (0.3, -26.5), (0, -21), (0, -13.4)]


class Route:
    def __init__(self, pts):
        p = np.array(pts, float)
        u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        spl = CubicSpline(u, p)
        fine = spl(np.linspace(0, u[-1], 4000))
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]
        self.length = s[-1]
        g = np.arange(0, self.length, 0.05)
        q = np.column_stack([np.interp(g, s, fine[:, i]) for i in (0, 1)])
        self.g, self.q = g, q
        self.pos = CubicSpline(g, q)

    def at(self, s):
        c = min(max(s, 0), self.g[-1])
        p, d = self.pos(c), unit(self.pos(c, 1))
        p = p + d * (s - c)
        return V(p[0], 0, p[1])

    def yaw(self, s):
        d = self.pos(min(max(s, 0), self.g[-1]), 1)
        return float(np.arctan2(d[0], d[1]))

    def frame(self, s):
        return self.at(s), rot(self.yaw(s))

    def nearest(self, x, z):
        return float(self.g[np.argmin((self.q[:, 0] - x) ** 2 + (self.q[:, 1] - z) ** 2)])


ROUTE = Route(WAY)
S_BIKE = ROUTE.nearest(28.6, 4.2)
S_GATE = ROUTE.nearest(4.6, -29.9)
S_WALL = ROUTE.length

DECK = 1.6  # висота помосту
BLOCK = V(0.0, DECK, 1.35)
WALL_Z = -7.6
GATE_X = -3.4
BOARD = V(0, 6.6, -3.35)
FIRE_Z = 5.4

LAMPS = []  # (точка, колір)


def lamp(p, c, power=1.0):
    LAMPS.append((np.asarray(p, float), np.asarray(c, float) * power))


WARM, HOT, ICE, ROSE, TOX = (1.35, 0.78, 0.40), (1.9, 0.16, 0.10), (0.12, 0.85, 1.15), (1.3, 0.12, 0.62), (0.2, 1.1, 0.4)


# --- Будинки -----------------------------------------------------------------
def townhouse(m, x, z, yaw, w, d, floors, rng, sign=None):
    A = rot(yaw)
    o = V(x, 0, z)

    def box(px, py, pz, sx, sy, sz, k, c=0.0, R=eye3):
        m.box(o + A @ V(px, py, pz), (sx, sy, sz), k, c, A @ R)

    h0, h = 3.3, 2.9
    box(0, h0 / 2, 0, w, h0, d, STONE)
    front = d / 2
    box(-w * 0.22, 1.25, front + 0.02, 1.25, 2.5, 0.12, TIMBER)
    lit = rng.random() < 0.65
    box(w * 0.2, 1.65, front + 0.02, w * 0.38, 1.5, 0.10, WINDOW if lit else GLASS)
    for j in range(4):
        box(w * (0.2 + 0.38 * (j / 3 - 0.5)), 1.65, front + 0.09, 0.07, 1.6, 0.08, BLACK)
    box(w * 0.2, 2.5, front + 0.1, w * 0.42, 0.1, 0.16, TIMBER)
    y = h0
    out = 0.0
    for f in range(floors):
        out += 0.34
        dd, ww = d + 2 * out, w + 0.12 * f
        k = PLASTER if rng.random() < 0.7 else SACK
        box(0, y + h / 2, 0, ww, h, dd, k)
        zf = dd / 2
        for yy in (y + 0.1, y + h - 0.1, y + h * 0.36):
            box(0, yy, zf + 0.03, ww + 0.08, 0.2, 0.14, TIMBER)
        n = 4 if w > 5.4 else 3
        for j in range(n + 1):
            box(ww * (j / n - 0.5), y + h / 2, zf + 0.03, 0.2, h, 0.15, TIMBER)
        for j in range(n):
            cx = ww * ((j + 0.5) / n - 0.5)
            r = rng.random()
            if r < 0.68:
                on = rng.random()
                kw = WINDOW if on < 0.5 else CYAN if on < 0.56 else GLASS
                box(cx, y + h * 0.63, zf + 0.02, ww / n * 0.62, h * 0.40, 0.1, kw)
                box(cx, y + h * 0.63, zf + 0.08, 0.06, h * 0.40, 0.07, TIMBER)
                box(cx, y + h * 0.63, zf + 0.08, ww / n * 0.62, 0.06, 0.07, TIMBER)
            else:
                box(cx, y + h * 0.66, zf + 0.03, 0.16, h * 0.72, 0.12, TIMBER, 0, roll(0.62 if j % 2 else -0.62))
        for s in (-1, 1):
            for j in (-1, 0, 1):
                box(s * ww / 2, y + h / 2, j * dd * 0.38, 0.14, h, 0.2, TIMBER)
            box(s * ww / 2, y + 0.1, 0, 0.14, 0.2, dd, TIMBER)
            if rng.random() < 0.7:
                box(s * ww / 2, y + h * 0.6, dd * 0.19, 0.1, 1.1, 0.95, WINDOW if rng.random() < 0.5 else GLASS)
        if rng.random() < 0.55:  # кондиціонер
            box(ww * rng.uniform(-0.35, 0.35), y + 0.62, zf + 0.26, 0.8, 0.52, 0.4, STEEL)
        y += h
    # крутий дах фронтоном до вулиці
    dd, ww = d + 2 * out, w + 0.12 * floors
    a = 0.94
    rise = ww / 2 * np.tan(a)
    apex = [V(-ww / 2, y, 0), V(ww / 2, y, 0), V(0, y + rise, 0)]
    for s in (-1, 1):
        tri = [o + A @ (p + V(0, 0, s * dd / 2 * 0.98)) for p in apex]
        quads(m, [[tri[0], tri[1], tri[2], tri[2]]], PLASTER, A @ V(0, 0, s))
        L = rise / sin(a) + 0.55
        c = V(s * (ww / 4 + 0.12), y + rise / 2 - 0.1, 0)
        box(*c, L, 0.22, dd + 0.8, SLATE, 0, roll(-s * a))
        bar(m, o + A @ V(s * (ww / 2 + 0.2), y - 0.2, dd / 2 + 0.36), o + A @ V(0, y + rise + 0.12, dd / 2 + 0.36), 0.1, TIMBER, 6)
    box(0, y + rise * 0.36, dd / 2, 0.8, 0.95, 0.1, WINDOW if rng.random() < 0.4 else GLASS)
    top = y + rise
    r = rng.random()
    if r < 0.45:  # тарілка
        p = o + A @ V(ww * 0.24, y + rise * 0.62, dd * 0.42)
        m.ball(p, (0.62, 0.62, 0.13), STEEL, R=A @ rot(0.5) @ tilt(-0.5), n=16, m=8)
        bar(m, p, p + A @ V(0.2, 0.3, 0.6), 0.03, GUN)
    elif r < 0.8:  # антена
        p = o + V(0, top - 0.2, 0)
        bar(m, p, p + up * 2.6, 0.04, GUN)
        for j in range(3):
            bar(m, p + up * (1.5 + 0.4 * j) - A @ V(0.6 - 0.12 * j, 0, 0), p + up * (1.5 + 0.4 * j) + A @ V(0.6 - 0.12 * j, 0, 0), 0.025, GUN)
        m.ball(p + up * 2.65, (0.07, 0.07, 0.07), RED, n=8, m=6)
    else:
        box(-ww * 0.25, y + rise * 0.72, -dd * 0.2, 0.7, 2.2, 0.7, STONE)
    if sign:  # вертикальна неонова вивіска
        s, k, c = sign
        n = len(s)
        hh = 0.62
        px = ww / 2 - 0.35
        zf = d / 2 + out
        yt = h0 + h * min(floors, 2) - 0.2
        box(px, yt - n * hh / 2 + 0.1, zf + 0.62, 0.12, n * hh + 0.35, 0.86, BLACK)
        for side in (-1, 1):
            for i, ch in enumerate(s):
                text(m, ch, o + A @ V(px + side * 0.07, yt - i * hh - 0.18, zf + 0.62), 0.62, k, A @ V(0, 0, -side), up, "Ruslan")
        lamp(o + A @ V(px, yt - n * hh / 2, zf + 1.5), c, 1.35)
    return o + A @ V(0, h0 + h * 0.5, d / 2 + out)


SIGNS = [("КОРЧМА", AMBER, WARM), ("КРИПТО", CYAN, ICE), ("ЗБРОЯ", RED, HOT), ("ЛОМБАРД", PINK, ROSE), ("VPN", CYAN, ICE), ("АПТЕКА", GREEN, TOX),
         ("КОВАЛЬ", AMBER, WARM), ("WI-FI", CYAN, ICE), ("ТАТУ", PINK, ROSE), ("ТРУНИ", RED, HOT), ("ДОНАТ", PINK, ROSE), ("КРЕДИТ", GREEN, TOX)]


def houses(m):
    rng = np.random.default_rng(21)
    placed, front = [], []

    def free(x, z, r):
        if any((x - a) ** 2 + (z - b) ** 2 < (r + c) ** 2 * 0.80 for a, b, c in placed):
            return False
        if -13.5 < x < 10.5 and -9.8 < z < 13.5:
            return False
        return not (x < 4 and -37 < z < -22.5 and x > -12)

    i = 0
    for side in (-1, 1):
        s = 3.0
        while s < ROUTE.length - 1.5:
            w, d = rng.uniform(5.0, 6.8), rng.uniform(5.0, 6.2)
            half = 5.3 if s < S_BIKE + 2 else 4.5 if s < S_GATE else 3.1
            p, R = ROUTE.frame(s)
            q = p + R @ V(side * (half + d / 2), 0, 0)
            yaw = ROUTE.yaw(s) + (-pi / 2 if side > 0 else pi / 2)
            A = rot(yaw)
            edge = [q + A @ V(a * w / 2, 0, b * d / 2) for a in (-1, 0, 1) for b in (-1, 1)]
            clear = min(np.min(np.hypot(ROUTE.q[:, 0] - e[0], ROUTE.q[:, 1] - e[2])) for e in edge)
            if clear > min(half - 0.6, 3.0) and free(q[0], q[2], 0.5 * max(w, d)):
                sign = SIGNS[i % len(SIGNS)] if rng.random() < 0.8 else None
                i += sign is not None
                front.append(townhouse(m, q[0], q[2], yaw, w, d, int(rng.integers(2, 4)), rng, sign))
                placed.append((q[0], q[2], 0.5 * max(w, d)))
                s += w * 0.55
            s += 0.8
    # площа: будинки за натовпом і з боків
    for x, z, yaw, f in [(-9.5, 18.5, pi, 3), (-16.5, 17.5, pi * 0.9, 2), (9.5, 18.8, pi, 3), (16.8, 17.2, -pi * 0.93, 2), (-17.0, 8.5, pi / 2, 3),
                         (-17.2, 0.8, pi / 2, 2), (-17.0, -7.0, pi / 2, 3), (-10.6, -11.6, 0.0, 3), (10.4, -11.8, 0.0, 3)]:
        if all((x - a) ** 2 + (z - b) ** 2 > (3 + c) ** 2 * 0.72 for a, b, c in placed):
            sign = SIGNS[i % len(SIGNS)]
            i += 1
            townhouse(m, x, z, yaw, 6.2, 5.6, f, rng, sign)
            placed.append((x, z, 3.1))
    return front


# --- Великі споруди ------------------------------------------------------------
def cathedral(m, o, yaw):
    A = rot(yaw)

    def box(x, y, z, a, b, c, k, R=eye3):
        m.box(o + A @ V(x, y, z), (a, b, c), k, 0, A @ R)

    box(0, 8, -6, 10, 16, 16, STONE)
    for d in (-1, 1):
        box(6.2 * d, 11, 0, 4.4, 22, 4.4, STONE)
        for y in (6, 11, 16):
            box(6.2 * d, y, 2.24, 1.1, 3.2, 0.1, WINDOW if y != 11 else GLASS)
            box(6.2 * d, y, 2.3, 0.12, 3.4, 0.12, BLACK)
        for e in (-1, 1):
            for g in (-1, 1):
                m.shape(o + A @ V((6.2 + 2.0 * e) * d, 22, 2.0 * g), [0.42, 0.36, 0.01], [0, 1.2, 3.4], STONE, n=5)
        m.shape(o + A @ V(6.2 * d, 22, 0), [2.5, 1.5, 0.02], [0, 5, 13], SLATE, n=5)
        m.ball(o + A @ V(6.2 * d, 35.2, 0), (0.18, 0.18, 0.18), RED, n=8, m=6)
    quads(m, [[o + A @ V(-5, 16, 2.05), o + A @ V(5, 16, 2.05), o + A @ V(0, 24, 2.05), o + A @ V(0, 24, 2.05)]], STONE, A @ V(0, 0, 1))
    for r, k in ((3.0, PINK), (2.1, CYAN), (1.1, PINK)):
        kit.torus(m, o + A @ V(0, 12, 2.15), A @ tilt(pi / 2), r, 0.09, k, 40, 6)
    for j in range(12):
        a = j * pi / 6
        bar(m, o + A @ V(1.1 * sin(a), 12 + 1.1 * cos(a), 2.15), o + A @ V(3.0 * sin(a), 12 + 3.0 * cos(a), 2.15), 0.05, PINK if j % 2 else CYAN, 5)
    box(0, 3, 2.1, 3.2, 6, 0.2, BLACK)
    text(m, "СПОВІДЬ 49/МІС", o + A @ V(0, 7.4, 2.2), 1.15, AMBER, A @ V(1, 0, 0), up, "Oswald")


def skyline(m):
    rng = np.random.default_rng(5)
    for j in range(26):
        a = j * 2.399
        r = rng.uniform(62, 95)
        x, z = 14 + r * cos(a), -12 + r * sin(a)
        w, h = rng.uniform(5, 9), rng.uniform(18, 44)
        A = rot(a)
        o = V(x, 0, z)
        m.box(o + up * h / 2, (w, h, w), STONE if j % 3 else GUN, 0, A)
        for d in (-1, 1):
            for e in (-1, 0, 1):
                m.box(o + A @ V(d * w * 0.42, h + 0.5, e * w * 0.42), (w * 0.2, 1.2, w * 0.2), STONE, 0, A)
        for y in np.arange(4, h - 2, 3.1):
            for face in range(4):
                if rng.random() < 0.55:
                    F = A @ rot(face * pi / 2)
                    m.box(o + F @ V(rng.uniform(-0.3, 0.3) * w, y, w / 2 + 0.03), (0.8, 1.5, 0.08), WINDOW if rng.random() < 0.75 else CYAN, 0, F)
        if j % 2:
            m.shape(o + up * h, [w * 0.66, w * 0.30, 0.02], [0, h * 0.13, h * 0.34], SLATE, n=5)
        m.ball(o + up * (h * (1.34 if j % 2 else 1.0) + 0.9), (0.28, 0.28, 0.28), RED, n=8, m=6)


def scaffold(m):
    m.box(V(0, DECK - 0.12, 0), (8.4, 0.24, 6.0), OLDWOOD)
    for j in range(13):
        m.box(V(-3.9 + 0.65 * j, DECK + 0.005, 0), (0.60, 0.03, 6.04), OLDWOOD if j % 2 else TIMBER)
    for x in (-3.9, -1.3, 1.3, 3.9):
        for z in (-2.7, 2.7):
            m.box(V(x, 0.7, z), (0.26, 1.5, 0.26), TIMBER)
    m.box(V(0, 0.75, 2.92), (8.2, 1.35, 0.06), BLACK)
    text(m, "ПРАВОСУДДЯ ОНЛАЙН", V(0, 0.78, 2.97), 0.82, RED, V(1, 0, 0), up, "Ruslan", rows=26)
    m.shape(BLOCK, [0.58, 0.56, 0.55, 0.57, 0.50, 0.001], [0, 0.1, 0.55, 0.78, 0.84, 0.84], OLDWOOD, n=22)
    for y in (0.18, 0.62):
        kit.torus(m, BLOCK + up * y, eye3, 0.575, 0.035, GUN, 26, 6)
    # табло на щоглах
    for d in (-1, 1):
        bar(m, V(2.95 * d, DECK, -2.7), V(2.95 * d, 8.6, -3.45), 0.13, GUN, 8)
        bar(m, V(2.95 * d, 3.4, -2.8), V(1.6 * d, 5.0, -3.3), 0.07, GUN, 6)
    m.box(BOARD, (6.6, 3.5, 0.3), BLACK)
    m.box(BOARD + V(0, 0, 0.16), (6.3, 3.2, 0.03), SCREEN)
    lamp(BOARD + V(0, -0.6, 2.4), HOT, 1.2)
    for d in (-1, 1):
        p = V(4.6 * d, 0, FIRE_Z)
        for j in range(3):
            a = j * 2 * pi / 3
            bar(m, p + V(0.5 * sin(a), 0, 0.5 * cos(a)), p + V(-0.25 * sin(a), 1.7, -0.25 * cos(a)), 0.05, BLACK, 6)
        m.shape(p + up * 1.55, [0.18, 0.5, 0.62, 0.58], [0, 0.08, 0.42, 0.42], GUN, n=14)
        lamp(p + V(0, 2.6, 0.2), WARM, 1.7)
        # камери трансляції
        if d > 0:
            continue
        q = V(3.7 * d, DECK, 2.4)
        bar(m, q, q + up * 2.2, 0.04, BLACK, 6)
        m.box(q + up * 2.3, (0.26, 0.26, 0.5), GUN, 0, rot(-0.9 * d + pi))
        m.ball(q + up * 2.48, (0.05, 0.05, 0.05), RED, n=8, m=6)


SCREEN_C = V(0, 4.35, WALL_Z - 0.62)  # екран дивиться у провулок (-Z)
SCREEN_W, SCREEN_H = 5.7, 6.2


def wall(m):
    m.box(V(0, 4.1, WALL_Z), (13.5, 8.2, 1.0), STONE)
    for j in range(9):
        m.box(V(-6.2 + 1.55 * j, 8.6, WALL_Z), (0.85, 0.9, 1.0), STONE)
    for j in range(23):
        m.shape(V(-6.4 + 0.58 * j, 8.2, WALL_Z - 0.35), [0.05, 0.002], [0, 0.95], GUN, n=5)
    m.box(SCREEN_C + V(0, 0, 0.08), (SCREEN_W + 0.36, SCREEN_H + 0.36, 0.14), BLACK)
    m.box(SCREEN_C + V(0, 0, 0.0), (SCREEN_W, SCREEN_H, 0.03), SCREEN)


def gate(m):
    for d in (-1, 1):
        o = V(GATE_X, 0, -29.9 + 5.1 * d)
        m.shape(o, [2.6, 2.45, 2.4, 2.75, 2.8, 2.5], [0, 0.6, 10.6, 11.4, 12.3, 12.3], STONE, n=17)
        for j in range(8):
            a = j * pi / 4
            m.box(o + V(2.55 * sin(a), 12.7, 2.55 * cos(a)), (0.95, 0.9, 0.5), STONE, 0, rot(a))
        for y in (4.2, 8.0):
            m.box(o + V(2.36, y, 0), (0.12, 1.3, 0.3), WINDOW)
        m.shape(o + up * 12.3, [2.2, 1.2, 0.01], [0.2, 2.6, 6.2], SLATE, n=9)
        m.ball(o + up * 18.7, (0.2, 0.2, 0.2), RED, n=8, m=6)
        lamp(V(GATE_X + 3.6, 5.2, -29.9 + 3.6 * d), HOT, 1.7)
    m.box(V(GATE_X, 9.3, -29.9), (3.2, 3.6, 6.4), STONE)
    m.box(V(GATE_X + 1.66, 8.9, -29.9), (0.16, 2.3, 6.0), BLACK)
    for j in range(-1, 2):
        m.box(V(GATE_X, 11.5, -29.9 + 2.1 * j), (3.0, 0.9, 1.1), STONE)
    m.box(V(GATE_X - 1.9, 3.6, -29.9), (0.3, 7.6, 6.6), BLACK)


def portcullis(m, y):
    """Решітка брами: низ на висоті y."""
    x = GATE_X + 1.1
    for j in range(9):
        z = -29.9 - 2.56 + 0.64 * j
        bar(m, V(x, y, z), V(x, y + 7.6, z), 0.075, GUN, 6)
        m.shape(V(x, y, z), [0.001, 0.12], [-0.4, 0], STEEL, n=6)
    for j in range(8):
        bar(m, V(x, y + 0.5 + 0.95 * j, -32.6), V(x, y + 0.5 + 0.95 * j, -27.2), 0.065, GUN, 6)


def stalls(m):
    rng = np.random.default_rng(3)
    names = [("ГРІХИ -30%", PINK, 13.2, 1), ("ЩУРИ ГРИЛЬ", AMBER, 17.6, -1), ("МОЩІ ОРИГІНАЛ", CYAN, 21.0, 1), ("ПРОКЛЯТТЯ 1+1", GREEN, 24.8, -1), ("SIM-КАРТИ", CYAN, 27.6, 1)]
    for s, k, x, side in names:
        c = ROUTE.at(ROUTE.nearest(x, 4))
        z = c[2] + side * 4.0
        A = rot(pi if side > 0 else 0)
        o = V(x, 0, z)

        def box(px, py, pz, a, b, d, kk, R=eye3):
            m.box(o + A @ V(px, py, pz), (a, b, d), kk, 0, A @ R)

        box(0, 0.55, 0, 3.3, 1.1, 1.1, OLDWOOD)
        box(0, 1.13, 0, 3.5, 0.1, 1.3, TIMBER)
        for a in (-1.65, 1.65):
            bar(m, o + A @ V(a, 0, -0.5), o + A @ V(a, 3.3, -0.5), 0.07, TIMBER, 6)
            bar(m, o + A @ V(a, 0, 0.6), o + A @ V(a, 2.8, 0.6), 0.06, TIMBER, 6)
        for j in range(8):
            box(-1.6 + 0.457 * j, 3.05, 0.1, 0.45, 0.06, 1.9, BLOOD if j % 2 else SACK, tilt(0.27))
        box(0, 2.62, 1.0, 3.3, 0.62, 0.08, BLACK)
        text(m, s, o + A @ V(0, 2.62, 1.05), 0.52, k, A @ V(1, 0, 0))
        for j in range(9):
            p = o + A @ V(rng.uniform(-1.5, 1.5), 1.28, rng.uniform(-0.4, 0.4))
            m.ball(p, (0.15, 0.13, 0.15), [BLOOD, SACK, TIMBER, 105][j % 4], n=9, m=6)
        lamp(o + A @ V(0, 2.3, 1.6), WARM if k == AMBER else ROSE if k == PINK else ICE if k == CYAN else TOX, 1.2)
    # великий QR індульгенцій
    p = V(13.2, 0, ROUTE.at(ROUTE.nearest(13.2, 4))[2] + 3.1)
    for kx in (-1.95,):
        c = p + V(kx - 0.4, 1.55, 0)
        m.box(c, (1.5, 1.8, 0.1), BLACK)
        kit.qr(m, c - V(0, -0.08, 0.06), 1.25, WHITE, V(-1, 0, 0))
        bar(m, c - up * 0.9, c - up * 1.55, 0.05, GUN)


def cables(m):
    """Оптоволокно між дахами. Повертає криві для світлових імпульсів."""
    out = []
    rng = np.random.default_rng(11)
    for s in np.arange(6, S_GATE, 6.5):
        p, R = ROUTE.frame(s)
        a, b = p + R @ V(5.4, rng.uniform(7, 9), -1.5), p + R @ V(-5.4, rng.uniform(7, 9), 1.5)
        out.append((a, b))
    for a, b in [(V(-14, 9, 14), V(13, 9.5, 15)), (V(-14, 8.2, 3), V(-2.95, 8.6, -3.4)), (V(2.95, 8.6, -3.4), V(12, 9, 9)), (V(-13, 8.4, -8), V(-2.95, 8.5, -3.4)),
                 (V(-10, 10, 16), V(-2.95, 8.6, -3.4)), (V(10, 10.5, 16), V(2.95, 8.6, -3.4))]:
        out.append((a, b))
    for a, b in out:
        pts = [cable_point(a, b, u) for u in np.linspace(0, 1, 13)]
        for d in (0, 0.13):
            for p, q in zip(pts, pts[1:]):
                bar(m, p - up * d, q - up * d * 1.4, 0.028, BLACK, 4)
    return out


def cable_point(a, b, u):
    return a + (b - a) * u - up * 1.1 * 4 * u * (1 - u)


CABLES = []


def world(m):
    LAMPS.clear()
    a = np.linspace(-120, 140, 90)
    terrain(m, a, a, lambda x, z: 0 * x)
    houses(m)
    cathedral(m, V(0, 0, 36), pi)
    skyline(m)
    scaffold(m)
    wall(m)
    gate(m)
    stalls(m)
    CABLES[:] = cables(m)
    # вуличні ліхтарі вздовж швидкої ділянки
    for i, s in enumerate(np.arange(S_BIKE + 6, S_GATE - 4, 8.5)):
        p, R = ROUTE.frame(s)
        d = 1 if i % 2 else -1
        q = p + R @ V(4.0 * d, 0, 0)
        bar(m, q, q + up * 4.2, 0.07, BLACK, 7)
        bar(m, q + up * 4.2, q + up * 4.4 - R @ V(1.0 * d, 0, 0), 0.05, BLACK, 6)
        e = q + up * 4.25 - R @ V(1.0 * d, 0, 0)
        m.box(e, (0.5, 0.12, 0.3), AMBER, 0, R)
        lamp(e - up * 0.4, WARM, 1.5)
