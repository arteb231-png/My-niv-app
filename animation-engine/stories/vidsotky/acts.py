"""Props, fire, ropes, light and camera tools shared by the shots."""
from math import atan2, cos, exp, pi, sin

import numpy as np
from scipy.interpolate import PchipInterpolator

import phone as ph
import places as pl
from engine.characters import _tube
from engine.core import V, align, ease, eye3, lathe, lerp, roll, rot, sat, tilt, unit, up
from people import *

FLAME, EMBER, SMOKE, RAIN, RING, HALO, MIST, COLD, DUST = range(10, 19)


class Track:
    """Numbers or vectors eased through keys: Track((0, a), (1.2, b), ...)(t)."""

    def __init__(self, *keys):
        self.t = np.array([k[0] for k in keys], float)
        y = np.array([np.ravel(k[1]) for k in keys], float)
        self.one = np.ndim(keys[0][1]) == 0
        self.f = PchipInterpolator(self.t, y, axis=0) if len(keys) > 1 else (lambda t: y[0])

    def __call__(self, t):
        y = self.f(min(max(t, self.t[0]), self.t[-1]))
        return float(y[0]) if self.one else np.asarray(y)


def fly(keys, hz=40, pad=0.5):
    """Dense camera keys. Each key: (t, eye, target, fov[, bank[, anchor]]); an anchor is a function t -> (point, frame) that both are relative to."""
    T = np.array([k[0] for k in keys], float)
    out = []
    for t in np.arange(T[0] - 0.0, T[-1] + 0.5 / hz, 1 / hz):
        i = int(np.clip(np.searchsorted(T, t, "right") - 1, 0, len(T) - 1))
        a, b = max(0, i - 2), min(len(T), i + 4)
        rows = []
        for k in keys[a:b]:
            e, q = np.asarray(k[1], float), np.asarray(k[2], float)
            if len(k) > 5 and k[5]:
                o, R = k[5](t)
                e, q = o + R @ e, o + R @ q
            rows.append(np.r_[e, q, k[3], k[4] if len(k) > 4 else 0])
        y = PchipInterpolator(T[a:b], rows)(t) if b - a > 1 else rows[0]
        out.append((t, y[:3], y[3:6], y[6], y[7]))
    return out


def frame(n, turn=0.0):
    """Phone frame from the direction its glass faces."""
    z = unit(np.asarray(n, float))
    x = unit(np.cross(up, z))
    return np.column_stack((x, np.cross(z, x), z)) @ roll(turn)


def full(fov):
    """How far from the glass the live picture fills the frame."""
    return ph.LIVE / 2 / np.tan(np.radians(fov / 2))


class Lamps:
    def __init__(self):
        self.a, self.c = [], []

    def add(self, p, reach, c, k=1.0):
        self.a.append((*p, reach))
        self.c.append(np.asarray(c, float) * k)

    def send(self, m):
        a, c = np.zeros((16, 4), "f4"), np.zeros((16, 3), "f4")
        n = min(len(self.a), 15)
        if n:
            a[:n], c[:n] = self.a[:n], self.c[:n]
        a[15] = *pl.PARK, 0
        m.uniforms.update(lampAt=a, lampTint=c, lamps=n)


FIRE = (1.55, 0.66, 0.20)


def flicker(t, s):
    return 0.88 + 0.08 * sin(t * 17 + s * 5) + 0.06 * sin(t * 29.3 + s * 9)


def flame(m, p, size, t, seed=0.0, dirn=(0, 1, 0), smoke=0.0, sparks=6, drag=(0, 0, 0)):
    """A fire: paper-cut tongues, sparks, a warm halo."""
    d = unit(np.asarray(dirn, float))
    p = np.asarray(p, float)
    for i, (x, z, r, y) in enumerate(((0, 0, 1.0, 0), (0.30, 0.16, 0.66, -0.10), (-0.32, -0.10, 0.70, -0.08), (0.10, -0.28, 0.55, 0.12))):
        f = 1 + 0.13 * sin(t * (9 + 2 * i) + seed * 7 + i * 2)
        m.air.emit(p + V(x, y, z) * size * 0.8 - np.asarray(drag) * 0.05 * i, size * r * f, 1.0, FLAME, (seed * 0.37 + i * 0.213) % 1)
    m.air.emit(p + up * size * 0.5, size * 3.4, 0.13 * flicker(t, seed), HALO, 0.0)
    if sparks:
        i = np.arange(sparks)
        u = (t * (0.55 + 0.13 * np.sin(i * 7 + seed)) + i / sparks + seed) % 1
        q = p + size * np.stack((0.5 * np.sin(i * 2.4 + 3 * u + seed), 0.5 + 4.6 * u, 0.5 * np.cos(i * 1.7 + 2 * u)), 1) - np.asarray(drag) * u[:, None] * 0.6
        m.air.emit(q, 0.020 + 0.012 * np.sin(i * 5), (1 - u) ** 0.7, EMBER, 0.3)
    if smoke:
        i = np.arange(9)
        u = (t * 0.32 + i / 9 + seed) % 1
        q = p + size * np.stack((0.4 * np.sin(i * 3 + 2 * u) + 1.4 * u, 1.2 + 7 * u, 0.4 * np.cos(i * 2 + u)), 1)
        m.air.emit(q, size * (0.5 + 1.7 * u), smoke * (1 - u) * np.clip(u * 6, 0, 1), SMOKE, (i * 0.17 + seed) % 1)


def torch(m, L, w, R, t, seed=0.0, size=0.34, lamp=1.0, reach=9.0, up_=0.86, lit=1.0, low=False):
    """In a hand frame from grip(): the stick runs along the frame's x. Returns the flame's place."""
    d = R[:, 0]
    g = w + R[:, 1] * 0.10 - R[:, 2] * 0.045
    top = g + d * up_
    if low:
        m.rod(g - d * 0.42, top, 0.034, WOOD, C("#6a4a32"), 7)
    else:
        _tube(m, [g - d * 0.46, g, top], [0.032, 0.036, 0.046], WOOD, C("#6a4a32"), n=9)
        _tube(m, [top - d * 0.16, top + d * 0.02, top + d * 0.13], [0.062, 0.092, 0.060], CLOTH, C("#33241d"), n=11)
    f = top + d * 0.10
    if lit > 0.02:
        flame(m, f + up * size * 0.25, size * lit, t, seed, d, sparks=5)
        if lamp:
            L.add(f + up * 0.35, reach, FIRE, lamp * lit * flicker(t, seed))
    return f


def rope(m, pts, r=0.028, c="#a88a5c", twist=60):
    """A twisted cord."""
    pts = np.asarray(pts, float)
    _tube(m, pts, np.full(len(pts), r), CLOTH, C(c), n=9)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    n = max(3, int(s[-1] * twist / 6))
    q = np.stack([np.interp(np.linspace(0, s[-1], n), s, pts[:, j]) for j in range(3)], 1)
    m.air  # noqa: B018 (the mesh always has air)
    for x in q[1:-1:2]:
        m.ball(x, r * 1.12, CLOTH, C(shade(c, 0.72)), eye3, 7, 5)


def loop(m, c, R, rx, rz, r=0.028, turns=1, pitch=0.06, colour="#a88a5c", low=False):
    a = np.linspace(0, 2 * pi * turns, 9 * turns + 8)
    q = np.stack((rx * np.sin(a), pitch * a / (2 * pi) - pitch * turns / 2, rz * np.cos(a)), 1) @ R.T + c
    _tube(m, q, np.full(len(q), r), CLOTH, C(colour), n=7)


# ---------- the hero with the phone ----------
def hold(P, R, tips=None, curl=0.16):
    """Two hands round a phone: fingers flat behind it, thumbs on the glass. tips: (right, left) points in the phone's own plane."""
    out = []
    for i, e in enumerate((-1, 1)):
        y = unit(R @ V(e * 0.66, 0.74, -0.02))
        z = unit(-R[:, 2] - e * 0.16 * R[:, 0])
        z = unit(z - y * (z @ y))
        w = P + R @ V(-e * 0.150, -0.190, -0.052)
        q = tips[i] if tips else (-e * 0.066, -0.075, 0.020)
        out.append((w, np.column_stack((np.cross(y, z), y, z)), dict(curl=curl, spread=0.55, tip=P + R @ V(*q))))
    return out


def tied(m, J, stake=True, R=eye3, waist=True):
    """Ropes: wrists together, chest and legs to the stake."""
    (a, _), (b, _) = J.hands
    c, d = (a + b) / 2, b - a
    x = unit(d)
    y = unit(up - x * (up @ x))
    A = np.column_stack((x, y, np.cross(x, y)))
    loop(m, c - y * 0.055, A, np.linalg.norm(d) / 2 + 0.076, 0.078, 0.0125, turns=5, pitch=0.026, colour="#94784e")
    if stake:
        for fr, dy in ((5, 0.03), (2, 0.08)):
            o, B = J.frames[fr]
            loop(m, o + B @ V(0, dy, -0.15), B, 0.292, 0.345, 0.0155, turns=5, pitch=0.036, colour="#94784e")
        kn = np.mean(J.knees, 0)
        loop(m, kn + R @ V(0, -0.26, -0.17), R, 0.285, 0.290, 0.0155, turns=4, pitch=0.036, colour="#94784e")


def hero(m, t, base, P, R, face, head=(0, 0, 0), yaw=0.0, tips=None, slot=0, stake=True, headless=False, lean=0.0, glow=1.0, hands=None, bound=True, A=None, **k):
    J = person(m, HERO, base, yaw, lean=lean, hands=hands or hold(P, R, tips), elbows=(V(-0.75, -1.0, -0.15), V(0.75, -1.0, -0.15)) if A is None else None, head=head, face=face, slot=slot, headless=headless, **k)
    if bound:
        tied(m, J, stake)
    return J


def look_at(J_head, target, yaw, limit=0.9):
    """Head turn and nod toward a point, for a body with this yaw."""
    d = rot(yaw).T @ (np.asarray(target, float) - J_head)
    return float(np.clip(atan2(d[0], d[2]), -limit, limit)), float(np.clip(atan2(d[1], np.hypot(d[0], d[2])), -0.6, 0.7)), 0.0


def beam_uniform(m, P, R, k, reach=26.0, edge=0.80, c=(0.75, 0.98, 1.45)):
    m.uniforms.update(beamAt=(*P, reach if k > 0.01 else 0.0), beamDir=(*(R), edge), beamTint=tuple(np.asarray(c) * k))


def rain(m, eye, t, k, n=900, span=17.0, speed=19.0, wind=(1.6, 0, 0.5)):
    if k <= 0.01:
        return
    n = int(n * min(1, k))
    a, b, c, d = np.random.default_rng(4).random((4, 900))[:, :n]
    p = np.stack((a * span + t * wind[0], b * span - t * speed * (0.85 + 0.3 * d), c * span + t * wind[2]), 1)
    q = eye + (p - eye) % span - span / 2
    m.air.emit(q, 0.30 + 0.35 * d, 0.55 * k, RAIN, d)


def splashes(m, eye, t, k, ground=lambda x, z: 0 * x, n=150, span=22.0):
    if k <= 0.01:
        return
    i = np.arange(n)
    rng = np.random.default_rng(9)
    ph_, sp = rng.random(n), rng.uniform(2.2, 3.4, n)
    c = np.floor(t * sp + ph_)
    u = t * sp + ph_ - c
    h = lambda s: np.modf(np.abs(np.sin(i * 12.9898 + c * 78.233 + s)) * 43758.5453)[0]
    x, z = eye[0] + (h(1.0) - 0.5) * span, eye[2] + (h(2.0) - 0.5) * span
    m.air.emit(np.stack((x, ground(x, z) + 0.04, z), 1), 0.06 + 0.26 * u, 0.55 * k * (1 - u), RING, 0)


def lightning(m, a, b, seed, w=0.35):
    rng = np.random.default_rng(seed)
    pts = [np.asarray(a, float)]
    for i in range(1, 12):
        pts.append(lerp(np.asarray(a, float), np.asarray(b, float), i / 11) + rng.uniform(-1, 1, 3) * V(5, 2, 5) * (0 if i == 11 else 1))
    m.rod(pts[0], pts[1], w, LIGHT, C("#f2f7fc"), 5)
    for p, q in zip(pts[1:], pts[2:]):
        m.rod(p, q, w, LIGHT, C("#f2f7fc"), 5)
    for j in (3, 5, 7):
        p = pts[j]
        for _ in range(4):
            q = p + rng.uniform(-1, 1, 3) * V(7, 3, 7) - V(0, 5, 0)
            m.rod(p, q, w * 0.45, LIGHT, C("#d5e4f7"), 5)
            p = q
