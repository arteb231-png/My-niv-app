"""Реквізит: LED-текст, байки, дрони, сокира, ланцюги, шолом, телефони. Матеріали 90-109 описано в city.glsl."""

from functools import lru_cache
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine.characters import measure, pose
from engine.core import V, eye3, lerp, roll, rot, tilt, triangles, unit, up

CYAN, PINK, GREEN, WHITE, RED, AMBER = range(90, 96)
GLASS, GUN, STEEL, STONE, PLASTER, SLATE, TIMBER, SCREEN, BLOOD, TEAL, OLDWOOD, BLACK, SACK, NAVY, WINDOW = range(96, 111)
FONTS = Path(__file__).parent / "fonts"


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


@lru_cache(None)
def glyphs(text, font="Oswald", rows=22):
    """Рядок тексту -> прямокутники (x0,x1,y0,y1) при висоті 1, та ширина."""
    f = ImageFont.truetype(str(FONTS / f"{font}.ttf"), rows)
    x0, y0, x1, y1 = f.getbbox(text or " ")
    asc, desc = f.getmetrics()
    im = Image.new("L", (max(1, x1 + 2), asc + desc))
    ImageDraw.Draw(im).text((0, 0), text, font=f, fill=255)
    a = np.array(im) > 110
    open_, out = {}, []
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


def text(m, s, pos, h, k, ex=V(1, 0, 0), ey=up, font="Oswald", align=0.5, rows=22, clip=None):
    """LED-текст: pos це середина рядка (align=0.5), h висота. clip=(низ, верх) уздовж ey."""
    r, w = glyphs(s, font, rows)
    if not len(r):
        return 0
    r = r * h
    y0, y1 = r[:, 2] - h / 2, r[:, 3] - h / 2
    x0, x1 = r[:, 0] - align * w * h, r[:, 1] - align * w * h
    if clip is not None:
        base = np.dot(pos, ey)
        lo, hi = clip[0] - base, clip[1] - base
        y0, y1 = np.clip(y0, lo, hi), np.clip(y1, lo, hi)
        keep = y1 - y0 > 1e-4
        x0, x1, y0, y1 = x0[keep], x1[keep], y0[keep], y1[keep]
    q = [np.outer(x, ex) + np.outer(y, ey) + pos for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))]
    quads(m, np.stack(q, 1), k, np.cross(ex, ey))
    return w * h


@lru_cache(None)
def fake_qr(seed=5, n=25):
    """Лише схоже на QR: випадкова сітка, нічого не кодує."""
    a = np.random.default_rng(seed).random((n, n)) > 0.52
    for y, x in ((0, 0), (0, n - 7), (n - 7, 0)):
        a[max(0, y - 1) : y + 8, max(0, x - 1) : x + 8] = False
        a[y : y + 7, x : x + 7] = True
        a[y + 1 : y + 6, x + 1 : x + 6] = False
        a[y + 2 : y + 5, x + 2 : x + 5] = True
    return [(x, y) for y, x in np.argwhere(a)], n


def qr(m, pos, size, k, ex, ey=up):
    cells, n = fake_qr()
    s = size / n
    c = np.array(cells, float) * s - size / 2
    q = [np.outer(c[:, 0] + dx * s, ex) - np.outer(c[:, 1] + dy * s, ey) + pos for dx, dy in ((0, 1), (1, 1), (0, 0), (1, 0))]
    quads(m, np.stack(q, 1), k, np.cross(ex, ey))


def torus(m, o, R, r, tube, k, n=22, s=8, arc=2 * pi):
    """Кільце у площині XZ системи R."""
    a, b = np.meshgrid(np.linspace(0, arc, n), np.linspace(0, 2 * pi, s))
    q = np.stack(((r + tube * np.cos(b)) * np.sin(a), tube * np.sin(b), (r + tube * np.cos(b)) * np.cos(a)), 2)
    m.add(q @ R.T + o, k, uv=q)


def bar(m, a, b, r, k, n=6):
    m.rod(np.asarray(a, float), np.asarray(b, float), r, k, 0, n)


# --- Байк --------------------------------------------------------------------
SIDE = roll(pi / 2)  # вісь колеса вздовж X


def bike(m, o, R, spin, body=TEAL, glow=CYAN, shield=False, box=None):
    P = lambda *a: o + R @ V(*a)
    for z in (-1.12, 1.18):
        W = R @ tilt(spin) @ SIDE
        torus(m, P(0, 0.54, z), W, 0.42, 0.125, BLACK, 20, 8)
        for x in (-0.115, 0.115):
            torus(m, P(x, 0.54, z), W, 0.35, 0.022, glow, 22, 5)
        for j in range(3):
            d = W @ V(sin(j * pi / 3), 0, cos(j * pi / 3)) * 0.36
            bar(m, P(0, 0.54, z) - d, P(0, 0.54, z) + d, 0.03, GUN, 5)
    m.ball(P(0, 1.13, 0.28), (0.25, 0.25, 0.56), body, R=R @ tilt(-0.12), n=16, m=10)
    m.ball(P(0, 0.74, 0.0), (0.24, 0.3, 0.5), GUN, R=R, n=14, m=8)
    m.box(P(0, 1.16, -0.62), (0.34, 0.13, 0.95), BLACK, 0, R @ tilt(0.10))
    m.box(P(0, 1.24, -1.2), (0.22, 0.10, 0.42), body, 0, R @ tilt(0.35))
    m.box(P(0, 1.25, -1.43), (0.30, 0.07, 0.04), RED, 0, R)
    for d in (-1, 1):
        bar(m, P(0.15 * d, 0.54, 1.18), P(0.13 * d, 1.42, 0.78), 0.04, STEEL)
        bar(m, P(0.13 * d, 0.54, -1.12), P(0.15 * d, 0.92, -0.1), 0.045, GUN)
        bar(m, P(0.27 * d, 0.46, 0.3), P(0.30 * d, 0.62, -1.35), 0.065, STEEL, 8)
        bar(m, P(0.30 * d, 0.62, -1.35), P(0.30 * d, 0.64, -1.42), 0.05, AMBER, 8)
    bar(m, P(-0.46, 1.5, 0.62), P(0.46, 1.5, 0.62), 0.035, BLACK)
    m.ball(P(0, 1.22, 1.02), (0.24, 0.27, 0.22), body, R=R, n=14, m=8)
    m.ball(P(0, 1.2, 1.2), (0.14, 0.12, 0.07), WHITE, R=R, n=12, m=8)
    if shield:  # геральдичний щит на обтічнику
        q = np.array([[-0.34, 0.36], [0, 0.42], [0.34, 0.36], [0.32, 0.0], [0, -0.42], [-0.32, 0.0]])
        c = P(0, 1.62, 1.0)
        S = R @ tilt(-0.35)
        for i in range(6):
            a, b = q[i], q[(i + 1) % 6]
            quads(m, [[c, c + S @ V(*a, 0.02), c + S @ V(*b, 0.02), c + S @ V(*b, 0.02)]], NAVY if i % 2 else STEEL, S[:, 2])
    if box:
        m.box(P(0, 1.72, -1.05), (0.78, 0.72, 0.72), body, 0, R)
        for d in (-1, 1):
            text(m, box, P(0.395 * d, 1.72, -1.05), 0.3, WHITE, R @ V(0, 0, -d), R @ up)


def rider(m, T, spec, o, R, name, expression="neutral", lean=0.62, turn=0.0, nod=-0.1, hands=None):
    """Сидить на байку з тією ж системою координат."""
    b = measure(spec)
    yaw = np.arctan2(R[0, 2], R[2, 2])
    bank = np.arcsin(np.clip(-R[0, 1] * cos(yaw) + R[2, 1] * sin(yaw), -1, 1))
    hip = o + R @ V(0, 1.42, -0.42)
    feet = [(o + R @ V(0.30 * d, 0.60, -0.38), None, R @ tilt(0.25)) for d in (-1, 1)]
    grip = [o + R @ V(0.44 * d, 1.53, 0.55) for d in (-1, 1)]
    if hands is not None:
        grip = [g if h is None else h for g, h in zip(grip, hands)]
    return pose(m, T, spec, hip - V(0, b.hip, 0), yaw=yaw, bank=bank, lean=lean, nod=nod, turn=turn, feet=feet, hands=grip, expression=expression, id=name)


def helm(m, head, H):
    """Глухий шолом із червоним візором."""
    m.shape(head, [0.01, 0.42, 0.485, 0.50, 0.49, 0.42, 0.40], [0.50, 0.47, 0.38, 0.05, -0.28, -0.50, -0.56], STEEL, R=H, n=22)
    m.box(head + H @ V(0, 0.06, 0.465), (0.62, 0.055, 0.10), RED, 0, H)
    m.box(head + H @ V(0, -0.20, 0.475), (0.05, 0.42, 0.09), GUN, 0, H)
    for d in (-1, 1):
        for j in range(4):
            m.ball(head + H @ V(0.13 * d, -0.13 - 0.08 * j, 0.475), (0.022, 0.022, 0.03), BLACK, n=6, m=5)


def beak(m, head, H):
    """Маска чумного лікаря з підсвіченими лінзами."""
    m.shape(head + H @ V(0, -0.04, 0.30), [0.24, 0.20, 0.11, 0.015], [0, 0.18, 0.55, 0.98], TIMBER, R=H @ tilt(pi / 2 + 0.22), n=14)
    for d in (-1, 1):
        torus(m, head + H @ V(0.17 * d, 0.10, 0.385), H @ tilt(pi / 2), 0.105, 0.03, STEEL, 16, 6)
        m.ball(head + H @ V(0.17 * d, 0.10, 0.37), (0.10, 0.10, 0.04), GREEN, R=H, n=12, m=8)


def phone(m, hand, R, live=True, k=WHITE):
    """Телефон камерою вперед (+Z системи R), екраном до власника."""
    c = hand + up * 0.16
    m.box(c, (0.24, 0.44, 0.035), BLACK, 0, R)
    m.box(c - R[:, 2] * 0.022, (0.20, 0.38, 0.006), CYAN if live else GLASS, 0, R)
    m.box(c + R @ V(0.06, 0.14, 0.022), (0.045, 0.045, 0.01), k, 0, R)


# --- Дрони --------------------------------------------------------------------
def drone(m, o, R, t, aim=None):
    P = lambda *a: o + R @ V(*a)
    m.ball(o, (0.36, 0.17, 0.46), GUN, R=R, n=12, m=8)
    m.ball(P(0, -0.05, 0.42), (0.11, 0.11, 0.08), RED, R=R, n=10, m=7)
    for x in (-1, 1):
        for z in (-1, 1):
            e = P(0.78 * x, 0.12, 0.68 * z)
            bar(m, P(0.2 * x, 0.04, 0.2 * z), e, 0.04, BLACK, 5)
            torus(m, e, R, 0.37, 0.03, GUN, 16, 5)
            d = R @ rot(t * 47 + x + z) @ V(0.34, 0.02, 0)
            bar(m, e - d, e + d, 0.022, STEEL, 4)
            m.ball(e + R @ V(0, 0.05, 0), (0.05, 0.05, 0.05), RED if z < 0 else CYAN, n=6, m=5)
    # арбалет під черевом
    bar(m, P(0, -0.26, -0.45), P(0, -0.26, 0.62), 0.05, OLDWOOD, 6)
    bow = [P(0.62 * s, -0.26, 0.52 - 0.34 * s * s) for s in np.linspace(-1, 1, 7)]
    for a, b in zip(bow, bow[1:]):
        bar(m, a, b, 0.03, STEEL, 5)
    bar(m, bow[0], P(0, -0.26, -0.1), 0.01, WHITE, 4)
    bar(m, bow[-1], P(0, -0.26, -0.1), 0.01, WHITE, 4)


def bolt(m, p, d):
    d = unit(d)
    bar(m, p - d * 0.55, p + d * 0.45, 0.028, OLDWOOD, 5)
    m.shape(p + d * 0.45, [0.07, 0.001], [0, 0.24], STEEL, R=_frame(d), n=6)
    bar(m, p - d * 2.4, p - d * 0.6, 0.012, RED, 4)


def _frame(y):
    x = unit(np.cross(y, V(0.13, 0.2, 1)))
    return np.column_stack((x, y, np.cross(x, y)))


# --- Сокира й ланцюги ----------------------------------------------------------
def axe(m, grip, axis, edge, length=2.15):
    """grip: середина хвату; axis: уздовж ратища до леза; edge: куди дивиться лезо."""
    axis = unit(axis)
    edge = unit(edge - axis * (edge @ axis))
    n = np.cross(axis, edge)
    B = np.column_stack((edge, axis, n))
    P = lambda *a: grip + B @ V(*a)
    bar(m, P(0, -0.55, 0), P(0, length - 0.55, 0), 0.052, OLDWOOD, 8)
    for y in (-0.5, 0.0, 0.42):
        bar(m, P(0, y - 0.05, 0), P(0, y + 0.05, 0), 0.066, BLACK, 8)
    top = length - 0.82
    m.box(P(0.02, top, 0), (0.26, 0.42, 0.17), GUN, 0, B)
    # лезо: клин із дугою
    y = np.linspace(-1, 1, 13)
    inner = np.stack((np.full(13, 0.12), top + 0.2 * y, np.zeros(13)), 1)
    outer = np.stack((0.86 - 0.20 * y**2, top + 0.60 * y - 0.05, np.zeros(13)), 1)
    mid = inner * 0.35 + outer * 0.65
    for s in (-1, 1):
        rows = np.stack((inner + V(0, 0, 0.06 * s), mid + V(0, 0, 0.045 * s), outer))
        nn = np.broadcast_to(B @ V(0.10, 0, s), rows.shape)
        m.add(rows[:2] @ B.T + grip, GUN, n=nn[:2], closed=False)
        m.add(rows[1:] @ B.T + grip, STEEL, n=nn[1:], closed=False)
    m.shape(P(-0.10, top, 0), [0.10, 0.08, 0.004], [0, 0.18, 0.44], GUN, R=B @ roll(pi / 2), n=8)
    for z in (-0.092, 0.092):  # світлодіодна вставка
        m.box(P(0.02, top, z), (0.05, 0.32, 0.01), RED, 0, B)
    return P(0.80, top, 0)


def link(m, p, d, turn, k=STEEL, s=1.0):
    F = _frame(unit(d)) @ rot(turn)
    a = np.linspace(0, 2 * pi, 11)
    ring = np.stack((0.058 * s * np.sin(a), 0.105 * s * np.cos(a), 0 * a), 1) @ F.T + p
    for q, r in zip(ring, ring[1:]):
        bar(m, q, r, 0.021 * s, k, 5)


def chain(m, a, b, sag=0.15, s=1.0, k=STEEL):
    a, b = np.asarray(a, float), np.asarray(b, float)
    L = np.linalg.norm(b - a) + 1.6 * sag
    n = max(2, int(L / (0.155 * s)))
    pts = [lerp(a, b, i / n) - up * sag * 4 * (i / n) * (1 - i / n) for i in range(n + 1)]
    for i in range(n):
        link(m, (pts[i] + pts[i + 1]) / 2, pts[i + 1] - pts[i], (i % 2) * pi / 2, k, s)


def cuff(m, p, axis):
    torus(m, p, _frame(unit(axis)), 0.115, 0.042, STEEL, 16, 7)


def crate(m, p, R, s=0.7, k=OLDWOOD):
    m.box(p, (s, s, s), k, 0, R)
    for d in (-1, 1):
        m.box(p + R @ V(0, 0.42 * s * d, 0), (1.06 * s, 0.12 * s, 1.06 * s), TIMBER, 0, R)
