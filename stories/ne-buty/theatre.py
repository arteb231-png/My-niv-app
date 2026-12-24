"""«Глобус», 1601: яма, сцена з люком, три яруси, діра неба, підсцення, лаштунки, Лондон навколо. Усе статичне."""

from math import cos, pi, sin

import numpy as np

import kit
from engine.core import V, eye3, lerp, roll, rot, tilt, unit, up
from kit import (BLACK, BOARDS, BONE, FLAME, GROUND, IRON, MOON, OLDWOOD, PAPER, PLASTER, STARS, STEEL, STONE, STRAW, THATCH, TIMBER, VELVET, WINDOW, bar,
                 plane, quads)

D = 1.7                      # висота сцени
C = V(0, 0, 3.0)             # центр кола
R0, R1 = 11.0, 14.6          # перила і зовнішня стіна галерей
TIERS = (1.0, 5.2, 9.4)
ROOF = 13.4
N = 20                       # граней у колі
WX, WZ = 5.5, -9.0           # пів ширини сцени; площина завіси
TOP = D + 8.2                # «небо» над сценою
CELL = -4.0                  # підлога підсцення
TRAP = V(0.0, D, -5.6)       # люк
TRAP_W = 1.7
LADDER = 118.0 * pi / 180    # напрямок, де стоїть драбина (0 це від глядача, pi це сцена)
OPEN_W, OPEN_H = 2.3, 4.9    # отвір завіси: пів ширини і висота
BACK = -16.6
DESK = V(0.0, D + 1.72, -12.35)
WATER = 90

LAMPS = []  # (точка, колір)
WARM = (1.02, 0.80, 0.58)


def lamp(p, power=1.0, c=WARM):
    LAMPS.append((np.asarray(p, float), np.asarray(c, float) * power))


def ring(r, a, y=0.0):
    return C + V(r * sin(a), y, r * cos(a))


def seg(i):
    return i * 2 * pi / N, (i + 1) * 2 * pi / N


def open_seg(i):
    """Чи є тут галерея: позаду сцени її немає."""
    a, b = seg(i)
    return abs((a + b) / 2 - pi) > 0.66


LADDER_SEG = int(LADDER / (2 * pi / N))


def wall(m, a, b, y0, y1, k, inward, cell=2.2):
    a, b = np.asarray(a, float), np.asarray(b, float)
    plane(m, V(a[0], y0, a[2]), b - a, V(0, y1 - y0, 0), k, n=unit(inward), cell=cell)


def galleries(m):
    for i in range(N):
        a, b = seg(i)
        mid = (a + b) / 2
        inn = -V(sin(mid), 0, cos(mid))
        if open_seg(i):  # позаду сцени кола немає: там лаштунки
            wall(m, ring(R1 + 0.35, a), ring(R1 + 0.35, b), 0, ROOF, PLASTER, -inn, 4)
            for y in (0.2, 4.4, 8.6, 12.9):
                m.box(ring(R1 + 0.4, mid, y) * V(1, 1, 1), (4.7, 0.3, 0.16), TIMBER, 0, rot(mid))
            for j in (-1, 0, 1):
                c = ring(R1 + 0.4, mid + j * 0.105, ROOF / 2)
                m.box(c, (0.24, ROOF, 0.16), TIMBER, 0, rot(mid))
        # солом'яний дах кільцем
        r = [ring(R0 - 0.8, x, ROOF - 0.55) for x in (a, b)] + [ring(12.9, x, ROOF + 2.3) for x in (a, b)] + [ring(R1 + 1.2, x, ROOF - 0.55) for x in (a, b)]
        quads(m, [[r[0], r[1], r[2], r[3]]], THATCH, unit(inn * 0.75 + up * 0.66))
        quads(m, [[r[4], r[5], r[2], r[3]]], THATCH, unit(-inn * 0.75 + up * 0.66))
        quads(m, [[r[0], r[1], ring(R0 - 0.7, a, ROOF - 0.75), ring(R0 - 0.7, b, ROOF - 0.75)]], TIMBER, inn)
        if not open_seg(i):
            continue
        post = ring(R0, a)
        m.box(post + up * ROOF / 2, (0.26, ROOF, 0.26), TIMBER, 0, rot(a))
        wall(m, ring(R1, a), ring(R1, b), 0, ROOF, PLASTER, inn)
        wall(m, ring(R0, a), ring(R0, b), 0, TIERS[0], OLDWOOD, inn)
        for q, y in enumerate(TIERS):
            shaft = i == LADDER_SEG and q < 2
            if not shaft:
                quads(m, [[ring(R0, a, y), ring(R0, b, y), ring(R1, a, y), ring(R1, b, y)]], BOARDS, up)
                quads(m, [[ring(R0, a, y - 0.22), ring(R0, b, y - 0.22), ring(R1, a, y - 0.22), ring(R1, b, y - 0.22)]], OLDWOOD, -up)
            m.box(ring(R0 * cos(pi / N), mid, y - 0.12), (3.5, 0.5, 0.16), TIMBER, 0, rot(mid))
            rail = R0 * cos(pi / N)
            m.box(ring(rail, mid, y + 1.32), (3.45, 0.13, 0.22), TIMBER, 0, rot(mid))
            for j in range(9):
                p = ring(rail, mid, 0) + rot(mid) @ V((j - 4) * 0.38, 0, 0)
                m.shape(p + up * (y + 0.12), [0.05, 0.085, 0.05, 0.075, 0.045], [0, 0.32, 0.55, 0.78, 1.16], OLDWOOD, n=7)
            if q and i % 3 == 0 or q == 1 and i in (4, 5):
                p = ring(R1 - 0.35, mid, y + 2.9)
                kit.candle(m, p, i, 0.3)
                bar(m, p, p + V(sin(mid), 0, cos(mid)) * 0.35, 0.03, IRON, 5)
                lamp(p + up * 0.45 - V(sin(mid), 0, cos(mid)) * 0.3, 1.0)
        for y in (4.35, 8.55, 12.7):  # косі підпори під ярусом
            for e, s in ((a, 1), (b, -1)):
                p = ring(R0, e)
                q = rot(mid) @ V(s * 0.6, 0, 0)
                bar(m, p + up * y, p + q + up * (y + 0.6), 0.07, TIMBER, 5)


def yard(m):
    g = np.arange(-11, 11, 1.0)
    q = []
    for x in g:
        for z in np.arange(-8, 14, 1.0):
            if (x >= -WX - 0.01 and x + 1 <= WX + 0.51 and z < 0) or np.hypot(x + 0.5, z + 0.5 - C[2]) > R0 + 0.8:
                continue
            q.append([V(x, 0, z), V(x + 1, 0, z), V(x, 0, z + 1), V(x + 1, 0, z + 1)])
    quads(m, q, GROUND, up)
    rng = np.random.default_rng(4)
    for _ in range(90):  # солома й горіхова шкаралупа під ногами
        a, r = rng.uniform(0, 2 * pi), rng.uniform(1, 10.4)
        p = ring(r, a, 0.02)
        if p[2] > 0.3:
            d = rot(rng.uniform(0, 7)) @ V(0.22, 0.01, 0)
            bar(m, p - d, p + d, 0.012, STRAW, 4)


def stage(m):
    # помост із діркою під люк
    h = TRAP_W / 2
    for x0, x1, z0, z1 in ((-WX, WX, TRAP[2] + h, 0), (-WX, WX, WZ, TRAP[2] - h), (-WX, -h, TRAP[2] - h, TRAP[2] + h), (h, WX, TRAP[2] - h, TRAP[2] + h)):
        plane(m, V(x0, D, z0), V(x1 - x0, 0, 0), V(0, 0, z1 - z0), BOARDS, n=up)
        plane(m, V(x0, D - 0.16, z0), V(x1 - x0, 0, 0), V(0, 0, z1 - z0), OLDWOOD, n=-up)
    for x in (-WX, WX):
        plane(m, V(x, CELL, WZ), V(0, 0, -WZ), V(0, D - CELL, 0), OLDWOOD, n=V(np.sign(x), 0, 0)) if x < 0 else None
    plane(m, V(-WX, 0, 0), V(2 * WX, 0, 0), V(0, D, 0), OLDWOOD, n=V(0, 0, 1))
    plane(m, V(WX, 0, WZ), V(0, 0, -WZ), V(0, D, 0), OLDWOOD, n=V(1, 0, 0))
    m.box(V(0, D - 0.06, 0.03), (2 * WX + 0.2, 0.2, 0.16), TIMBER)
    for x in np.arange(-5, 5.1, 1.25):  # свічки рампи
        if abs(x - 1.2) > 0.8:
            kit.candle(m, V(x, D, -0.22), x, 0.16, 0.055)
    for x in (-3.7, 0.0, 3.7):
        lamp(V(x, D + 0.55, -0.3), 0.75)
    # стовпи й розмальоване «небо»
    for x in (-4.5, 4.5):
        p = V(x, D, -1.7)
        m.shape(p, [0.46, 0.46, 0.36, 0.30, 0.31, 0.27, 0.36, 0.46, 0.46], [0, 0.35, 0.5, 0.75, 4.2, 7.4, 7.6, 7.75, 8.2], STONE, n=22)
        for y in (0.55, 3.0, 7.5):
            kit.torus(m, p + up * y, eye3, 0.33, 0.055, STRAW, 20, 7)
    plane(m, V(-WX - 0.3, TOP, WZ), V(2 * WX + 0.6, 0, 0), V(0, 0, 8.2), STARS, n=-up)
    for z in (-0.8, -4.6):
        m.box(V(0, TOP - 0.05, z), (2 * WX + 0.8, 0.5, 0.3), TIMBER)
    for x in (-WX - 0.2, 0, WX + 0.2):
        m.box(V(x, TOP - 0.05, -4.9), (0.26, 0.4, 8.2), TIMBER)
    e = V(0, TOP + 2.6, 0)
    quads(m, [[V(-WX - 0.7, TOP + 0.1, -0.4), V(-WX - 0.7, TOP + 0.1, WZ - 1), V(0, TOP + 2.6, -0.4), V(0, TOP + 2.6, WZ - 1)]], THATCH, unit(V(-0.5, 1, 0)))
    quads(m, [[V(WX + 0.7, TOP + 0.1, -0.4), V(WX + 0.7, TOP + 0.1, WZ - 1), V(0, TOP + 2.6, -0.4), V(0, TOP + 2.6, WZ - 1)]], THATCH, unit(V(0.5, 1, 0)))
    quads(m, [[V(-WX - 0.5, TOP + 0.1, -0.5), V(WX + 0.5, TOP + 0.1, -0.5), V(0, TOP + 2.5, -0.5), V(0, TOP + 2.5, -0.5)]], PLASTER, V(0, 0, 1))


def facade(m):
    f, W = V(0, 0, 1), 7.4
    z = WZ
    for x0, x1, y0, y1 in ((-W, -OPEN_W, 0, 14), (OPEN_W, W, 0, 14), (-OPEN_W, OPEN_W, D + OPEN_H, 14)):
        plane(m, V(x0, y0, z), V(x1 - x0, 0, 0), V(0, y1 - y0, 0), PLASTER, n=f)
        plane(m, V(x0, y0, z - 0.3), V(x1 - x0, 0, 0), V(0, y1 - y0, 0), OLDWOOD, n=-f)
    for d in (-1, 1):
        wall(m, V(W * d, 0, WZ), ring(R0 + 0.2, pi - 0.63 * d), 0, ROOF, PLASTER, V(-d, 0, 0.6))
        m.box(V((OPEN_W + 0.14) * d, D + OPEN_H / 2, z), (0.3, OPEN_H, 0.45), TIMBER)
        for x in (4.0, 5.6, 7.1):
            m.box(V(x * d, 6.5, z + 0.05), (0.26, 13, 0.2), TIMBER)
        bar(m, V(2.7 * d, D + 0.1, z + 0.12), V(3.95 * d, D + 4.6, z + 0.12), 0.09, TIMBER, 5)
        bar(m, V(5.6 * d, D + 0.1, z + 0.12), V(4.1 * d, D + 4.6, z + 0.12), 0.09, TIMBER, 5)
        p = V(3.35 * d, D + 3.6, z + 0.4)
        kit.candle(m, p, d, 0.32)
        bar(m, p, V(3.35 * d, D + 3.6, z), 0.035, IRON, 5)
        lamp(p + V(0, 0.5, 0.3), 1.05)
        # різьблені маски сміху й плачу
        q = V(4.9 * d, D + 3.9, z + 0.12)
        m.ball(q, (0.36, 0.48, 0.15), STRAW, 1, n=19, m=13)
        for e in (-1, 1):
            m.ball(q + V(0.13 * e, 0.10, 0.12), (0.07, 0.045, 0.05), BLACK, n=9, m=7)
        for u in np.linspace(-1, 1, 7):
            m.ball(q + V(0.15 * u, -0.20 + d * 0.09 * (u * u - 0.5), 0.12), (0.035, 0.03, 0.04), BLACK, n=7, m=5)
    m.box(V(0, D + OPEN_H + 0.16, z + 0.02), (2 * OPEN_W + 0.9, 0.36, 0.5), TIMBER)
    # балкон над завісою
    y = D + OPEN_H + 0.5
    m.box(V(0, y, z + 0.5), (6.6, 0.2, 1.0), OLDWOOD)
    m.box(V(0, y + 1.1, z + 0.95), (6.6, 0.12, 0.16), TIMBER)
    for x in np.linspace(-3.2, 3.2, 17):
        m.shape(V(x, y + 0.1, z + 0.95), [0.045, 0.08, 0.045, 0.07, 0.04], [0, 0.28, 0.48, 0.7, 1.0], OLDWOOD, n=7)


# Весільні ліхтарики під «небом»: (точка підвісу, мить згасання)
OFF = [55.05, 55.75, 56.45, 57.15, 57.75, 58.35, 59.0, 60.35]
HANG = [V(-4.0, D + 5.35, -1.5), V(3.4, D + 5.3, -2.1), V(-2.6, D + 5.25, -5.0), V(4.0, D + 5.3, -4.9), V(-1.3, D + 5.55, -1.3), V(2.4, D + 5.2, -6.3), V(-0.75, D + 5.15, -6.6), V(1.05, D + 5.45, -1.7)]


def wedding(m):
    """Щасливий фінал, якого не буде: стрічки, гірлянда над завісою."""
    for a, b in ((0, 4), (4, 7), (7, 1), (2, 6), (6, 5), (5, 3)):
        kit.rope(m, HANG[a], HANG[b], 0.022, 0.35, STRAW, 9)
    for p in HANG:
        bar(m, p, V(p[0], TOP, p[2]), 0.018, STRAW, 4)
    pts = [V(OPEN_W * 1.28 * sin(a), D + 3.0 + 2.55 * cos(a), WZ + 0.42) for a in np.linspace(-1.75, 1.75, 40)]
    rng = np.random.default_rng(3)
    for i, p in enumerate(pts):
        for j in range(3):
            q = p + rng.uniform(-0.17, 0.17, 3)
            m.ball(q, V(1, 1, 0.8) * rng.uniform(0.07, 0.15), (BONE, 91, 92, STRAW, 89)[(i + j) % 5], 0, n=8, m=6)


def cellar(m):
    x1, z0, z1 = 11.9, -8.2, -0.25
    plane(m, V(-WX, CELL, z0), V(x1 + WX, 0, 0), V(0, 0, z1 - z0), BOARDS, n=up)
    plane(m, V(-WX, CELL, z0), V(x1 + WX, 0, 0), V(0, -0.02 - CELL, 0), OLDWOOD, n=V(0, 0, 1))
    plane(m, V(-WX, 0, z0), V(2 * WX, 0, 0), V(0, D - 0.16, 0), OLDWOOD, n=V(0, 0, 1))
    plane(m, V(-WX, CELL, z1), V(x1 + WX, 0, 0), V(0, -0.02 - CELL, 0), OLDWOOD, n=V(0, 0, -1))
    plane(m, V(-WX, 0, z1), V(2 * WX, 0, 0), V(0, D - 0.16, 0), OLDWOOD, n=V(0, 0, -1))
    plane(m, V(WX, 0, z0), V(0, 0, z1 - z0), V(0, D - 0.16, 0), OLDWOOD, n=V(-1, 0, 0))
    plane(m, V(x1, CELL, z0), V(0, 0, z1 - z0), V(0, 5.0, 0), PLASTER, n=V(-1, 0, 0))
    plane(m, V(WX, -0.12, z0), V(x1 - WX - 2.6, 0, 0), V(0, 0, z1 - z0), OLDWOOD, n=-up)
    for x in (-3.4, 2.6, 5.4, 8.2):
        for z in (-7.2, -1.1):
            m.box(V(x, (CELL + (D if x < 6 else 0)) / 2 - 0.1, z), (0.28, (D if x < 6 else 0) - CELL, 0.28), TIMBER)
        m.box(V(x, (D - 0.3) if x < 6 else -0.28, -4.2), (0.26, 0.28, 8), TIMBER)
    for x, z, s in ((-2.4, -6.9, 1), (-1.5, -7.4, 0.9), (3.6, -7.2, 1.05), (4.6, -7.3, 0.9), (6.9, -7.0, 1), (3.4, -1.0, 1), (7.2, -1.1, 0.95)):
        kit.barrel(m, V(x, CELL, z), s)
    kit.crate(m, V(2.7, CELL, -7.6), rot(0.3))
    kit.crate(m, V(6.2, CELL, -1.2), rot(-0.4))
    for p, w in ((V(3.2, -0.6, -7.9), 1.8), (V(4.6, -0.9, -0.7), 1.3), (V(7.6, -1.5, -7.9), 1.7)):
        kit.candle(m, p, p[0], 0.25)
        lamp(p + V(0, 0.4, 0.3), w)
    # люк «пекла»: намальоване полум'я на щиті
    for i in range(7):
        m.shape(V(-3.0 + i * 0.35, CELL, -5.2), [0.2, 0.24, 0.12, 0.002], [0, 0.4, 1.1, 1.5 + 0.4 * (i % 2)], 92 if i % 2 else STRAW, 1, n=8, depth=0.2)
    # драбина від підсцення до другого ярусу
    a = LADDER
    side = rot(a) @ V(0.36, 0, 0)
    p0, p1 = ring(R0 + 0.55, a, CELL), ring(R0 + 1.25, a, TIERS[1] + 1.0)
    for d in (-1, 1):
        bar(m, p0 + side * d, p1 + side * d, 0.06, TIMBER, 6)
    for u in np.linspace(0.03, 0.97, 22):
        q = lerp(p0, p1, u)
        bar(m, q - side, q + side, 0.04, OLDWOOD, 6)
    kit.candle(m, ring(R1 - 0.3, a + 0.1, 2.2), 3, 0.25)
    lamp(ring(R1 - 0.7, a, 2.8), 1.4)


def backstage(m):
    H = D + 5.6
    z0, z1 = BACK, WZ - 0.3
    plane(m, V(-WX, D, z0), V(2 * WX, 0, 0), V(0, 0, z1 - z0 + 0.35), BOARDS, n=up)
    plane(m, V(-WX, H, z0), V(2 * WX, 0, 0), V(0, 0, z1 - z0), OLDWOOD, n=-up)
    plane(m, V(-WX, D, z0), V(2 * WX, 0, 0), V(0, H - D, 0), PLASTER, n=V(0, 0, 1))
    for d in (-1, 1):
        plane(m, V(WX * d, D, z0), V(0, 0, z1 - z0), V(0, H - D, 0), PLASTER, n=V(-d, 0, 0))
        for z in (-16.4, -14.2, -12.0, -9.7):
            m.box(V((WX - 0.08) * d, (D + H) / 2, z), (0.26, H - D, 0.26), TIMBER)
    for z in (-15.4, -13.3, -11.2):
        m.box(V(0, H - 0.18, z), (2 * WX, 0.34, 0.3), TIMBER)
    for x in (-5.3, -1.9, 1.9, 5.3):
        m.box(V(x, (D + H) / 2, z0 + 0.06), (0.24, H - D, 0.16), TIMBER)
    m.box(V(0, D + 2.6, z0 + 0.06), (2 * WX, 0.2, 0.14), TIMBER)
    # вішак із костюмами
    for x0, z, yaw in ((-4.6, -14.6, 0.0), (4.7, -13.6, 0.0)):
        bar(m, V(x0, D + 3.9, z - 1.7), V(x0, D + 3.9, z + 1.9), 0.05, IRON, 6)
        for i in range(7):
            q = V(x0, D + 3.75, z - 1.5 + i * 0.52)
            k = (VELVET, 109, STRAW, BLACK, 89, VELVET, 91)[i]
            m.shape(q - up * 2.6, [0.44, 0.36, 0.27, 0.30, 0.08], [0, 0.9, 1.7, 2.3, 2.6], k, 0, n=16, depth=0.45)
    # мотлох: маски, мечі, черепи, діжка, крісло-трон
    kit.barrel(m, V(3.3, D, -15.6), 0.95)
    for i, (a, b) in enumerate(((0.25, 0.1), (-0.2, 0.25), (0.05, -0.3))):
        kit.sword(m, V(3.3 + a * 0.6, D + 1.35, -15.6 + b * 0.6), V(a, 1, b))
    kit.crate(m, V(-3.1, D, -15.7), rot(0.2), 1.1)
    kit.skull(m, V(-3.1, D + 1.55, -15.6), rot(0.5), 0.9)
    kit.crate(m, V(-2.0, D, -15.9), rot(-0.1), 0.8)
    for x, y, s in ((-1.0, 3.7, 1), (0.1, 4.0, -1), (1.1, 3.6, 1)):
        q = V(x, D + y, z0 + 0.2)
        m.ball(q, (0.27, 0.36, 0.13), BONE, 0, n=17, m=11)
        for e in (-1, 1):
            m.ball(q + V(0.10 * e, 0.08, 0.10), (0.05, 0.035, 0.05), BLACK, n=8, m=6)
        for u in np.linspace(-1, 1, 6):
            m.ball(q + V(0.11 * u, -0.15 + s * 0.07 * (u * u - 0.5), 0.10), (0.03, 0.024, 0.04), BLACK, n=6, m=5)
    # стіл
    o = DESK
    m.box(o - up * 0.05, (2.9, 0.10, 1.35), BOARDS)
    for x in (-1.3, 1.3):
        for z in (-0.52, 0.52):
            m.box(V(x, D + 0.84, o[2] + z), (0.16, 1.68, 0.16), TIMBER)
    m.box(o - up * 0.28 + V(0, 0, 0.60), (2.6, 0.34, 0.08), OLDWOOD)
    kit.stool(m, V(-0.55, D, -13.85), eye3, 1.22)
    # лампа, чорнильниця, стоси
    q = o + V(0.98, 0, 0.22)
    m.shape(q, [0.17, 0.17, 0.05, 0.05, 0.13, 0.15], [0, 0.03, 0.07, 0.24, 0.27, 0.32], IRON, n=16)
    kit.candle(m, q + up * 0.30, 1, 0.42, 0.07)
    kit.candle(m, o + V(1.22, 0, -0.1), 2, 0.24, 0.06)
    m.shape(o + V(-0.72, 0, 0.30), [0.01, 0.12, 0.14, 0.12, 0.055, 0.075, 0.05], [0, 0, 0.08, 0.17, 0.21, 0.25, 0.25], IRON, n=16)
    rng = np.random.default_rng(8)
    for i in range(16):
        kit.sheet(m, o + V(-1.12 + rng.uniform(-0.05, 0.05), 0.012 + 0.011 * i, -0.18 + rng.uniform(-0.05, 0.05)), rot(rng.uniform(-0.25, 0.25)) @ tilt(-pi / 2), 0.5, 0.7, 0, 0, i)
    for i in range(26):  # зіжмакані й кинуті аркуші на підлозі
        p = V(rng.uniform(-3.4, 3.4), D + 0.02, rng.uniform(-15.8, -10.6))
        if i % 3:
            kit.sheet(m, p + up * 0.012 * i / 9, rot(rng.uniform(0, 7)) @ tilt(-pi / 2), 0.5, 0.7, 0.10, i, i)
        else:
            m.ball(p + up * 0.10, (0.13, 0.11, 0.12), PAPER, 0, rot(i), 9, 7)
    # вікно з холодним небом
    m.box(V(3.1, D + 3.9, z0 + 0.10), (1.15, 1.3, 0.08), MOON)
    for x in (2.5, 3.1, 3.7):
        m.box(V(x, D + 3.9, z0 + 0.16), (0.08, 1.45, 0.09), TIMBER)
    for y in (3.2, 3.9, 4.6):
        m.box(V(3.1, D + y, z0 + 0.16), (1.35, 0.08, 0.09), TIMBER)


DESK_LAMP = DESK + V(0.98, 0.95, 0.10)


def london(m):
    """Те, що видно з діри неба: дахи Саутварка, Темза, міст, собор Святого Павла."""
    rng = np.random.default_rng(12)
    plane(m, V(-170, -0.2, -170), V(340, 0, 0), V(0, 0, 340), THATCH, n=up, c=2, cell=30)
    plane(m, V(-170, 0.0, -78), V(340, 0, 0), V(0, 0, 38), WATER, n=up, cell=20)
    n = 0
    while n < 210:
        x, z = rng.uniform(-105, 105), rng.uniform(-130, 95)
        if np.hypot(x, z - 3) < 25 or -82 < z < -36:
            continue
        n += 1
        w, d, h = rng.uniform(4, 8), rng.uniform(5, 9), rng.uniform(4, 9)
        A, p = rot(rng.uniform(-0.3, 0.3) + (pi / 2) * rng.integers(2)), V(x, 0, z)
        m.box(p + up * h / 2, (w, h, d), PLASTER, 0, A)
        P = lambda *q: p + A @ V(*q)
        for s in (-1, 1):
            quads(m, [[P(s * w * 0.6, h - 0.4, -d * 0.55), P(s * w * 0.6, h - 0.4, d * 0.55), P(0, h + w * 0.55, -d * 0.55), P(0, h + w * 0.55, d * 0.55)]], THATCH, A @ unit(V(s * 0.8, 0.7, 0)))
            quads(m, [[P(-w / 2, h, s * d / 2), P(w / 2, h, s * d / 2), P(0, h + w * 0.46, s * d / 2), P(0, h + w * 0.46, s * d / 2)]], PLASTER, A @ V(0, 0, s))
            for j in range(rng.integers(1, 4)):
                m.box(P(rng.uniform(-0.35, 0.35) * w, h * rng.uniform(0.35, 0.8), s * (d / 2 + 0.03)), (0.8, 1.0, 0.06), WINDOW, 1.0, A)
        m.box(P(w * 0.22, h + w * 0.5, d * 0.2), (0.7, 2.4, 0.7), STONE, 0, A)
    for i in range(12):  # міст із будинками
        z = -80 + i * 3.8
        m.box(V(46, 1.5, z), (4.4, 3, 1.6), STONE)
        m.box(V(46, 6 + (i * 7 % 5) * 0.6, z), (5.4, 6 + (i * 7 % 5), 3.6), PLASTER)
        m.box(V(43.2, 6.5, z), (0.1, 1.0, 0.8), WINDOW, 1.0)
    m.box(V(46, 3.2, -59), (4.8, 0.6, 46), STONE)
    m.box(V(-22, 11, -98), (34, 22, 12), STONE)
    m.box(V(-22, 11, -98), (11, 22, 30), STONE)
    m.box(V(-22, 26, -98), (7, 20, 7), STONE)
    for x in (-37, -33, -29, -15, -11, -7):
        m.box(V(x, 10, -91.8), (1.3, 9, 0.3), WINDOW, 0.45)
        m.shape(V(x + 2, 22, -92), [0.8, 0.001], [0, 4], STONE, n=5)
    for x in (-25, -19):
        for z in (-101, -95):
            m.shape(V(x, 36, z), [0.9, 0.001], [0, 6], STONE, n=5)
    for i in range(9):
        x, z = rng.uniform(-60, 40), rng.uniform(-72, -46)
        m.ball(V(x, 0.3, z), (0.9, 0.5, 2.6), OLDWOOD, 0, rot(rng.uniform(0, 3)), 12, 7)
        bar(m, V(x, 0.3, z), V(x, 5.2, z), 0.08, TIMBER, 5)
        m.ball(V(x, 1.4, z + 1.6), (0.16, 0.2, 0.16), FLAME, n=7, m=5)


def world(m):
    LAMPS.clear()
    galleries(m)
    yard(m)
    stage(m)
    facade(m)
    wedding(m)
    cellar(m)
    backstage(m)
    london(m)
