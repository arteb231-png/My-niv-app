"""Реквізит театру: череп, аркуші, яблука, перо, стіл, ліхтарі, ведмідь, коміри. Матеріали 90-110 описано в theatre.glsl."""

from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine.core import Mesh, V, eye3, lerp, roll, rot, tilt, triangles, unit, up

FLAME, EYES, MOON = 95, 94, 93
BONE, IRON, STEEL, STONE, PLASTER, THATCH, TIMBER, PAPER, VELVET, FUR, OLDWOOD, BLACK, STRAW, STARS, WINDOW = range(96, 111)
GROUND, BOARDS = 20, 44  # на цих двох рушій малює контактні тіні від підошов
FONTS = Path(__file__).parent / "fonts"


class Lite(Mesh):
    """Глядачі на відстані: та сама людина, удвічі рідша сітка в кожному напрямку."""

    def add(self, p, k, c=0, n=None, uv=None, closed=True):
        if k == 3:
            return super().add(p, k, c, n, uv, closed)
        r, q = ([*range(0, s - 1, 2), s - 1] if s > 6 else [*range(s)] for s in p.shape[:2])
        w = np.ix_(r, q)
        pick = lambda a: None if a is None else (a[w] if a.shape[:2] == p.shape[:2] else a)
        super().add(p[w], k, c, pick(n), pick(uv), closed)


def quads(m, q, k, n, c=0.0):
    """q: (N,4,3) у порядку 00,10,01,11. Багато плоских прямокутників одним махом."""
    q = np.asarray(q, float)
    if not len(q):
        return
    a = np.empty((len(q) * 4, 11), "f4")
    a[:, :3] = q.reshape(-1, 3)
    a[:, 3:6] = n
    a[:, 6:9] = a[:, :3]
    a[:, 9], a[:, 10] = k, c
    m.v.append(a)
    m.i.append((triangles(2, 2)[None] + 4 * np.arange(len(q), dtype="i4")[:, None]).ravel() + m.count)
    m.count += len(a)


def plane(m, o, ex, ey, k, c=0.0, n=None, cell=2.0):
    """Прямокутник від кута o зі сторонами ex, ey, порізаний на клітинки (для відсікання поза кадром)."""
    o, ex, ey = (np.asarray(x, float) for x in (o, ex, ey))
    a, b = (max(1, int(np.ceil(np.linalg.norm(e) / cell))) for e in (ex, ey))
    i, j = (x.ravel() for x in np.meshgrid(np.arange(a), np.arange(b)))
    f = lambda u, v: o + np.outer(u / a, ex) + np.outer(v / b, ey)
    quads(m, np.stack((f(i, j), f(i + 1, j), f(i, j + 1), f(i + 1, j + 1)), 1), k, unit(np.cross(ex, ey)) if n is None else n, c)


@lru_cache(None)
def glyphs(text, font="Marck", rows=96):
    f = ImageFont.truetype(str(FONTS / f"{font}.ttf"), rows)
    x0, y0, x1, y1 = f.getbbox(text or " ")
    asc, desc = f.getmetrics()
    im = Image.new("L", (max(1, x1 + 2), asc + desc))
    ImageDraw.Draw(im).text((0, 0), text, font=f, fill=255)
    a = np.array(im) > 110
    out = []
    open_ = {}
    for y in range(a.shape[0] + 1):
        runs = set()
        if y < a.shape[0]:
            d = np.diff(np.r_[0, a[y].astype(int), 0])
            runs = set(zip(np.where(d > 0)[0], np.where(d < 0)[0]))
        for r in [r for r in open_ if r not in runs]:
            out.append((r[0], r[1], open_.pop(r), y))
        for r in runs:
            open_.setdefault(r, y)
    out = np.array(out, float).reshape(-1, 4) / rows
    out[:, 2:] = 1 - out[:, [3, 2]]
    return out, a.shape[1] / rows


def text(m, s, pos, h, k, ex, ey, part=1.0, font="Marck", rows=96):
    """Рядок від лівого краю pos; part 0..1 скільки вже написано. Повертає точку кінчика пера."""
    r, w = glyphs(s, font, rows)
    r = r[r[:, 0] < part * w]
    if len(r):
        x1 = np.minimum(r[:, 1], part * w)
        q = [np.outer(x * h, ex) + np.outer(y * h, ey) + pos for x, y in ((r[:, 0], r[:, 2]), (x1, r[:, 2]), (r[:, 0], r[:, 3]), (x1, r[:, 3]))]
        quads(m, np.stack(q, 1), k, np.cross(ex, ey))
    return pos + ex * (part * w * h) + ey * (0.30 * h)


def torus(m, o, R, r, tube, k, n=22, s=8, arc=2 * pi):
    a, b = np.meshgrid(np.linspace(0, arc, n), np.linspace(0, 2 * pi, s))
    q = np.stack(((r + tube * np.cos(b)) * np.sin(a), tube * np.sin(b), (r + tube * np.cos(b)) * np.cos(a)), 2)
    m.add(q @ R.T + o, k, uv=q)


def bar(m, a, b, r, k, n=6, c=0):
    m.rod(np.asarray(a, float), np.asarray(b, float), r, k, c, n)


def _frame(y):
    y = unit(y)
    x = unit(np.cross(y, V(0.13, 0.2, 1)))
    return np.column_stack((x, y, np.cross(x, y)))


# --- Череп: у матеріалі BONE очниці, ніс і проломлену потилицю вирізано просто в шейдері ---------
def skull(m, p, R, s=1.0):
    """Обличчям у +Z системи R. Усередині порожній: крізь очницю справді видно."""
    a = V(0.33, 0.37, 0.40) * s
    m.ball(p, a, BONE, 1, R, 41, 29)
    m.ball(p, a * 0.93, BONE, 2, R, 33, 21)
    P = lambda *q: p + R @ (V(*q) * s)
    for d in (-1, 1):
        m.ball(P(0.20 * d, -0.13, 0.27), V(0.085, 0.055, 0.07) * s, BONE, 0, R, 13, 9)
    m.ball(P(0, -0.27, 0.22), V(0.155, 0.12, 0.13) * s, BONE, 0, R, 19, 11)
    for i in range(6):
        x = (i - 2.5) * 0.043
        z = 0.355 - 1.5 * x * x
        m.box(P(x, -0.335, z), V(0.037, 0.065, 0.03) * s, BONE, 0, R)
        m.box(P(x, -0.415, z - 0.01), V(0.035, 0.055, 0.03) * s, BONE, 0, R)
    u = np.linspace(-1.5, 1.5, 11)
    for q, r in zip(u, u[1:]):
        bar(m, P(0.185 * sin(q), -0.47 + 0.05 * abs(q), 0.05 + 0.27 * cos(q)), P(0.185 * sin(r), -0.47 + 0.05 * abs(r), 0.05 + 0.27 * cos(r)), 0.05 * s, BONE, 8)


# --- Папір, перо, яблуко ----------------------------------------------------------------------
def sheet(m, p, R, w=0.62, h=0.86, curl=0.0, t=0.0, seed=0):
    x, y = np.meshgrid(np.linspace(-0.5, 0.5, 7), np.linspace(-0.5, 0.5, 9))
    z = curl * (x * x * 0.9 + 0.35 * np.sin(5 * y + 3 * x + t * 9 + seed)) * w
    m.add(np.stack((x * w, y * h, z), 2) @ R.T + p, PAPER, 1 + seed % 7, uv=np.stack((x, y, z * 0), 2), closed=False)


def quill(m, tip, d, s=1.0, dirty=True):
    """Перо: кінчик у tip, стрижень іде вздовж d."""
    F = _frame(d)
    P = lambda *q: tip + F @ (V(*q) * s)
    bar(m, P(0, 0.10, 0), P(0, 1.15, 0), 0.013 * s, PAPER, 6)
    m.shape(tip, [0.002, 0.012, 0.015], np.array([0, 0.07, 0.16]) * s, BLACK if dirty else BONE, R=F, n=8)
    y = np.linspace(0, 1, 13)
    wide = 0.115 * np.sin(np.pi * (0.10 + 0.86 * y)) ** 0.7 * (1 - 0.25 * y)
    for e in (-1, 1):
        rows = np.stack([np.stack((e * wide * u * (1 + 0.10 * np.sin(38 * y) * (u == 1)), 0.38 + 0.86 * y - 0.05 * u, 0.09 * y * y - 0.05 * u * u), 1) for u in (0.0, 0.5, 1.0)])
        m.add(rows * s @ F.T + tip, PAPER, 0, closed=False, uv=rows * 0 + 9)


def apple(m, p, R=eye3, s=1.0):
    m.shape(p, np.array([0.01, 0.09, 0.135, 0.15, 0.13, 0.08, 0.02]) * s, np.array([-0.115, -0.12, -0.075, 0.01, 0.09, 0.125, 0.095]) * s, 92, R=R, n=20)
    bar(m, p + R @ V(0, 0.09, 0) * s, p + R @ V(0.02, 0.19, 0) * s, 0.010 * s, OLDWOOD, 5)


def stool(m, p, R, s=1.0):
    P = lambda *q: p + R @ (V(*q) * s)
    m.shape(P(0, 1.02, 0), np.array([0.01, 0.42, 0.44, 0.42, 0.01]) * s, np.array([0, 0, 0.05, 0.1, 0.1]) * s, OLDWOOD, R=R, n=18)
    for i in range(3):
        a = i * 2 * pi / 3
        bar(m, P(0.25 * sin(a), 1.03, 0.25 * cos(a)), P(0.42 * sin(a), 0, 0.42 * cos(a)), 0.05 * s, TIMBER, 6)


def lantern(m, p, lit, s=1.0, swing=0.0):
    """Паперовий весільний ліхтарик на гачку. lit 0..1."""
    R = roll(swing)
    P = lambda *q: p + R @ (V(*q) * s)
    bar(m, p, P(0, -0.30, 0), 0.012, IRON, 5)
    m.shape(P(0, -0.62, 0), np.array([0.10, 0.20, 0.235, 0.20, 0.10]) * s, np.array([-0.30, -0.19, 0, 0.19, 0.30]) * s, WINDOW, lit, R, 16)
    for y in (-0.93, -0.31):
        torus(m, P(0, y, 0), R, 0.105 * s, 0.018 * s, IRON, 14, 5)


def candle(m, p, t, h=0.45, r=0.05, lit=1.0):
    m.rod(p, p + up * h, r, BONE, 0, 10)
    if lit > 0:
        f = 1 + 0.13 * sin(17 * t + 5 * p[0]) + 0.08 * sin(29 * t + p[2])
        m.shape(p + up * (h + 0.02), np.array([0.004, 0.032, 0.036, 0.02, 0.002]) * lit, np.array([0, 0.04, 0.08, 0.15, 0.23 * f]) * lit, FLAME, n=10)


def crown(m, head, H, k=STRAW, s=1.0):
    P = lambda *q: head + H @ (V(*q) * s)
    m.shape(P(0, 0.27, 0), np.array([0.30, 0.335, 0.34, 0.31]) * s, np.array([0, 0, 0.15, 0.15]) * s, k, 1, H @ tilt(-0.08), 22)
    for i in range(7):
        a = i * 2 * pi / 7
        m.shape(P(0.33 * sin(a), 0.42, 0.33 * cos(a)), np.array([0.055, 0.002]) * s, np.array([-0.02, 0.17]) * s, k, 1, H, 6)
        m.ball(P(0.335 * sin(a), 0.60, 0.335 * cos(a)), V(0.028, 0.028, 0.028) * s, 92, n=8, m=6)


def ruff(m, head, H, r=0.40, y=-0.40, waves=15, k=PAPER):
    """Плоєний комір єлизаветинських часів."""
    a = np.linspace(0, 2 * pi, waves * 6 + 1)
    w = 0.055 * np.sin(a * waves)
    rows = [np.stack((q * np.sin(a), y + b + w * f, q * np.cos(a) * 0.94 + 0.01), 1) for q, b, f in ((0.16, 0.03, 0.1), (0.30, 0.045, 0.7), (r, 0.0, 1.0), (r * 0.98, -0.04, 1.0), (0.17, -0.06, 0.1))]
    q = np.stack(rows)
    m.add(q @ H.T + head, k, 0, uv=q * 0 + 9)


def sword(m, hand, d, s=1.0):
    F = _frame(d)
    P = lambda *q: hand + F @ (V(*q) * s)
    bar(m, P(0, -0.14, 0), P(0, 0.12, 0), 0.035, OLDWOOD, 7)
    m.ball(P(0, -0.18, 0), (0.055, 0.055, 0.055), STRAW, 1, n=9, m=7)
    m.box(P(0, 0.14, 0), (0.42, 0.045, 0.07), STRAW, 1, F)
    m.box(P(0, 0.90, 0), (0.075, 1.5, 0.022), STEEL, 0, F)
    m.shape(P(0, 1.65, 0), [0.037, 0.002], [0, 0.18], STEEL, R=F, n=6, depth=0.3)


def goblet(m, p, R):
    m.shape(p, [0.10, 0.10, 0.025, 0.025, 0.09, 0.125, 0.13, 0.115, 0.02], [-0.20, -0.18, -0.15, -0.03, 0.02, 0.10, 0.22, 0.22, 0.06], STRAW, 1, R, 16)


# --- Ведмідь ------------------------------------------------------------------------------------
def bear(m, o, yaw, phase=0.0, rear=0.0, jaw=0.0, s=1.0, look=0.0, gallop=1.0):
    """Величезна темна маса. rear=1 стоїть на задніх лапах, jaw 0..1 паща. Повертає голову."""
    A = rot(yaw)
    g = gallop
    B = A @ tilt(-1.15 * rear + 0.13 * g * sin(phase))
    hip = o + A @ V(0, (1.55 + 0.22 * g * sin(phase + 0.9)) * s, -0.9 * s * (1 - 0.7 * rear))
    P = lambda *q: hip + B @ (V(*q) * s)
    ball = lambda p, r, k=FUR, R=B, n=23, h=15, c=0: m.ball(p, np.multiply(r, s), k, c, R, n, h)
    ball(P(0, 0.05, 0.0), (0.95, 0.92, 1.0))
    ball(P(0, 0.15, 0.95), (1.0, 1.0, 1.15))
    ball(P(0, 0.62, 1.45), (0.80, 0.72, 0.85))
    neck = P(0, 0.55, 2.15)
    ball(neck, (0.72, 0.74, 0.75))
    H = A @ rot(look) @ tilt(0.10 - 0.35 * rear + 0.10 * g * sin(phase + 2))
    h = neck + H @ (V(0, 0.18, 0.55) * s)
    Q = lambda *q: h + H @ (V(*q) * s)
    ball(h, (0.62, 0.56, 0.62), R=H, n=29, h=19)
    J = H @ tilt(0.62 * jaw)
    ball(Q(0, -0.06, 0.62), (0.30, 0.22, 0.42), R=H)
    ball(Q(0, 0.06, 1.0), (0.135, 0.10, 0.09), BLACK, H, 13, 9)
    chin = Q(0, -0.26, 0.10)
    ball(chin + J @ V(0, -0.05, 0.42) * s, (0.24, 0.12, 0.40), R=J)
    if jaw > 0.05:
        ball(chin + J @ V(0, 0.05, 0.40) * s, (0.18, 0.05, 0.33), 91, J, 15, 9)
        for d in (-1, 1):
            m.shape(Q(0.17 * d, -0.20, 0.86), np.array([0.055, 0.002]) * s, np.array([0, -0.26]) * s, BONE, 0, H, 9)
            m.shape(chin + J @ V(0.14 * d, 0.04, 0.70) * s, np.array([0.05, 0.002]) * s, np.array([0, 0.22]) * s, BONE, 0, J, 9)
            for i in range(3):
                m.shape(Q(0.21 * d, -0.19, 0.68 - 0.13 * i), np.array([0.034, 0.002]) * s, np.array([0, -0.12]) * s, BONE, 0, H, 7)
    for d in (-1, 1):
        ball(Q(0.40 * d, 0.45, -0.10), (0.19, 0.21, 0.10), R=H, n=15, h=11)
        ball(Q(0.235 * d, 0.17, 0.50), (0.062, 0.055, 0.05), EYES, H, 11, 8)
        # передні й задні лапи: плече, передпліччя, стопа з кігтями
        for front in (1, 0):
            u = phase + (0.0 if front else 2.4) + 0.5 * d
            z0, y0 = (1.55, -0.15) if front else (-0.15, -0.2)
            a = P(0.66 * d, y0, z0)
            if front and rear > 0.02:
                stand = o + A @ (V(0.8 * d, 0, 0.9) * s)
                foot = lerp(stand, P(0.95 * d, 0.5 + 0.15 * sin(3 * phase + d), 2.95), rear)
            else:
                foot = o + A @ (V(0.62 * d, max(0.0, 0.75 * g * sin(u)), (0.75 if front else -0.95) + 0.95 * g * cos(u)) * s)
            knee = (a + foot) / 2 + A @ (V(0.16 * d, 0.05, 0.22 if front else 0.35) * s)
            for p, q, r0, r1 in ((a, knee, 0.42, 0.30), (knee, foot, 0.30, 0.22)):
                L = np.linalg.norm(q - p)
                m.shape(p, np.array([r0 * 0.7, r0, (r0 + r1) / 2, r1, r1 * 0.6]) * s, [-0.1 * s, 0.05 * s, L * 0.5, L * 0.95, L + 0.08 * s], FUR, 0, _frame(q - p), 15)
            ball(foot + up * 0.13 * s, (0.27, 0.16, 0.36), R=A)
            for i in range(4):
                c = foot + A @ (V((i - 1.5) * 0.13, 0.10, 0.32) * s)
                m.shape(c, np.array([0.035, 0.002]) * s, np.array([0, 0.24]) * s, BONE, 0, _frame(A @ V(0, -0.35, 1)), 6)
    return h, H


# --- Меблі та дрібниці --------------------------------------------------------------------------
def barrel(m, p, s=1.0, R=eye3):
    m.shape(p, np.array([0.01, 0.40, 0.48, 0.52, 0.48, 0.40, 0.36, 0.01]) * s, np.array([0, 0, 0.3, 0.6, 0.9, 1.2, 1.17, 1.17]) * s, OLDWOOD, R=R, n=20)
    for y, r in ((0.2, 0.46), (0.95, 0.475)):
        torus(m, p + R @ V(0, y, 0) * s, R, r * s, 0.028 * s, IRON, 20, 5)


def crate(m, p, R=eye3, s=0.9):
    m.box(p + up * s / 2, (s, s, s), OLDWOOD, 0, R)
    for y in (0.08, 0.92):
        m.box(p + up * s * y, (1.06 * s, 0.10 * s, 1.06 * s), TIMBER, 0, R)


def rope(m, a, b, r=0.035, sag=0.0, k=STRAW, n=8):
    pts = [lerp(a, b, i / n) - up * sag * 4 * (i / n) * (1 - i / n) for i in range(n + 1)]
    for p, q in zip(pts, pts[1:]):
        bar(m, p, q, r, k, 6)
