"""Tools shared by all shots: stopped time, walking on cue, props."""

from math import cos, pi, sin

import numpy as np
from engine.animation import steps
from engine.animation import gesture
from engine.characters import SOLID, _ink, _tube, measure, pose
from engine.characters.presets import tint
from engine.core import Mesh, V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up


def hold(t, a, b, k=0.03):
    """World clock that stands still between a and b."""
    if t < a:
        return t
    return a + k * (1 - np.exp(-(min(t, b) - a) / k)) + max(0.0, t - b)


def still(m, tau, centre=(0, 0, 0), radius=900.0, awake=(0, -99, 0), tall=2.9, keep=0.75, ring=True):
    """Colder, paler world inside the radius. Whoever stands at `awake` keeps the colours."""
    m.uniforms.update(tm=tau, halt=(*centre, radius), awake=(*awake, tall), awakeR=keep, asleep=(0, 0, 0, 0), calm=0.0 if ring else 1.0)


def spread(t, a, b=1e9):
    """Radius of the wave: leaves at a, is called back at b."""
    if t < a or t > b + 0.06:
        return 0.0
    out = t - a
    r = min(900.0, 26 * out + 260 * out**3)
    return r if t < b - 0.3 else min(r, 60 * (1 - ease(b - 0.3, b + 0.06, t)) ** 1.6)


def placed(m, R, o, draw):
    """Draw upright at the origin, then rotate and move the result."""
    n = Mesh()
    n.materials, n.air = m.materials, m.air
    n.eye, n.shot, n.uniforms = m.eye, m.shot, m.uniforms
    out = draw(n)
    for v, i in zip(n.v, n.i):
        v = v.copy()
        v[:, :3] = v[:, :3] @ R.T + o
        v[:, 3:6] = v[:, 3:6] @ R.T
        m.v.append(v)
        m.i.append(i + m.count)
    m.count += n.count
    head, H = out
    return R @ head + o, R @ H


def solid(colour):
    return _ink(colour)


def cube(m, p, size, colour, R=eye3):
    m.box(np.asarray(p, float), V(*size), SOLID, _ink(colour), R)


def orb(m, p, size, colour, R=eye3, n=21):
    m.ball(np.asarray(p, float), V(*np.broadcast_to(size, 3)), SOLID, _ink(colour), R=R, n=n, m=n * 2 // 3)


def beard(m, head, H, spec, length, colour, t, forward=0.12):
    """A beard of long locks from cheek to cheek. Length in world units."""
    if length <= 0.02:
        return
    sc = measure(spec).skull
    f = unit(H[:, 2] * V(1, 0, 1))
    side = unit(H[:, 0] * V(1, 0, 1))
    for i, x in enumerate(np.linspace(-1, 1, 9)):
        p0 = head + H @ V(0.135 * x, -0.105 - 0.05 * (1 - x * x), 0.175 - 0.075 * x * x) * sc
        L = length * (1 - 0.32 * x * x) * (0.94 + 0.06 * cos(5 * i))
        sway = 0.035 * L * sin(1.9 * t + 0.6 * i)
        pull = -0.28 * x * 0.135 * sc
        pts = [
            p0,
            p0 - up * 0.3 * L + f * (0.1 + forward) + side * 0.3 * pull,
            p0 - up * 0.66 * L + f * (0.08 + forward) + side * (0.7 * pull + 0.5 * sway),
            p0 - up * L + f * (0.03 + forward) + side * (pull + sway),
        ]
        w = 0.135 * (0.75 + 0.25 * min(1, length))
        tone = tint(colour, "#1a1430", 0.13 * (i % 2) + 0.05 * abs(x))
        _tube(m, pts, np.array([0.8, 1.05, 0.85, 0.08]) * w, SOLID, _ink(tone), n=11, R=H)


# ---------- walking on cue ----------
def route(t, legs):
    """Walk through legs (start, end, from, to, steps, yaw before, yaw while walking, yaw after)."""
    now = next((l for l in reversed(legs) if t >= l[0]), legs[0])
    a, b, p, q, n, y0, ym, y1 = now
    p, q = np.asarray(p, float), np.asarray(q, float)
    u = sat((t - a) / (b - a))
    phase = n * (0.35 * u + 0.65 * u * u * (3 - 2 * u))
    index = legs.index(now) * 100

    def share(j):
        return 0.0 if j <= 0 else 1.0 if j >= n - 1 else (j + 0.5) / n

    def yaw_of(j):
        return y0 if j <= 0 else y1 if j >= n - 1 else ym

    def at(j, d):
        return lerp(p, q, share(j)) + rot(yaw_of(j)) @ V(0.17 * d, 0, 0)

    feet = [
        (f, None if k is None else k + index, *r)
        for f, k, *r in steps(phase, at, heading=lambda j: yaw_of(j))
    ]
    # Follow the planted feet so the hips never leave the legs behind.
    body = 0.5 * (feet[0][0] + feet[1][0]) * V(1, 0, 1)
    yaw = lerp(lerp(y0, ym, ease(0, 1.4, phase)), y1, ease(n - 1.6, n, phase))
    going = sin(pi * u) ** 0.5 if 0 < u < 1 else 0.0
    return body, yaw, feet, phase, going


def pivot(o, yaw0, yaw1, u, size, lift=0.16, away=False):
    """Turn on the spot in small steps, one foot at a time. Returns yaw and feet."""
    n = max(1, int(np.ceil(abs(yaw1 - yaw0) / 1.3)))
    feet = []
    for i, d in enumerate((-1, 1)):
        x = sat(u) * n
        k = min(int(x), n - 1)
        w = ease(0.5 * i, 0.5 * i + 0.5, x - k)
        a = lerp(yaw0, yaw1, (k + w) / n)
        moving = away or 0 < w < 1
        p = np.asarray(o, float) + rot(a) @ V(0.194 * d * size, 0, 0.056 * d) + up * lift * sin(pi * w)
        feet.append((p, None if moving else 5000 + k + int(w == 1), rot(a)))
    return lerp(yaw0, yaw1, sat(u)), feet


def watch(m, p, R, t, r=0.21):
    """Brass pocket watch: face along local +Z."""
    F = R @ tilt(pi / 2)
    m.shape(p, np.array([0.01, 0.86, 1, 1, 0.86, 0.01]) * r, [-0.05, -0.05, -0.025, 0.025, 0.05, 0.05], 48, R=F, n=33)
    m.ball(p + R @ V(0, 0, 0.045), (0.8 * r, 0.8 * r, 0.02), 57, R=R, n=29)
    for a, l, w in [(-t * 2 * pi / 3, 0.62, 0.012), (0.9, 0.42, 0.018)]:
        d = R @ roll(a)[:, 1]
        c = p + R @ V(0, 0, 0.072)
        m.rod(c, c + d * l * r, w, 35, n=7)
    m.rod(p + R @ V(0, r, 0), p + R @ V(0, r + 0.07, 0), 0.035, 48)
    m.ball(p + R @ V(0, r + 0.09, 0), 0.05, 48)


def snowfall(m, tau):
    """Big slow flakes, fixed in the world when tau stops."""
    a, b, c, d, e = np.random.default_rng(128).random((5, 900))
    span = 15
    pos = np.stack((a * span + 0.4 * tau + 0.2 * np.sin(tau * 1.3 + 6 * d), b * span - 1.25 * tau, c * span + 0.13 * tau), 1)
    m.air.emit(m.eye + (pos - m.eye) % span - span / 2, 0.016 + 0.034 * d**2, 0.6 + 0.4 * e, 0, e)


# ---------- people ----------
def person(m, t, spec, p, yaw=0.0, id=None, hands=None, **kw):
    """pose() with hands given in the body's own frame, for its size."""
    p = np.asarray(p, float)
    size, A = measure(spec).size, rot(yaw)
    if hands is not None:
        hands = [None if h is None else p + size * (A @ np.asarray(h, float)) for h in hands]
    return pose(m, t, spec, p, yaw, hands=hands, id=id or spec.name, **kw)


def reach(o, yaw, spec, h):
    return np.asarray(o, float) + measure(spec).size * (rot(yaw) @ np.asarray(h, float))


def fly(m, t, spec, p, a=1.35, yaw=0.5, face="shock", id=None, flail=1.0, hands=None, turn=0.0, k=0):
    """Hurled to the right, head first. p is the middle of the body."""
    size = measure(spec).size
    w = 11 * t + 2.1 * k
    feet = [(size * V(-0.2, 0.12 + 0.16 * flail * sin(w), -0.25 + 0.45 * flail * sin(w)), None),
            (size * V(0.2, 0.12 - 0.16 * flail * sin(w), -0.25 - 0.45 * flail * sin(w)), None)]
    if hands is None:
        hands = [V(-0.95, 2.35 + 0.35 * flail * sin(1.2 * w), 0.35 + 0.25 * flail * cos(w)),
                 V(0.95, 2.35 + 0.35 * flail * cos(1.2 * w), 0.35 - 0.25 * flail * sin(w))]
    R = roll(-a) @ rot(yaw)

    def draw(n):
        return person(n, t, spec, (0, 0, 0), 0.0, id, hands, feet=feet, expression=face, turn=turn)

    return placed(m, R, np.asarray(p, float) - R @ V(0, 1.75 * size, 0), draw)


def streaks(m, t, centre, speed=26.0, n=60, span=(16, 8, 9), seed=4, alpha=0.5):
    """Wind lines rushing to the right."""
    a = np.random.default_rng(seed).random((4, n))
    x = (a[0] * span[0] + t * speed) % span[0] - span[0] / 2
    p = np.stack((x, (a[1] - 0.5) * span[1], (a[2] - 0.5) * span[2]), 1) + centre
    if alpha < 0.03:
        return
    edge = np.minimum(1, 4 * (0.5 - abs(p[:, 0] - centre[0]) / span[0]))
    for q, w, e in zip(p[::2], a[3], edge[::2]):
        m.ball(q, V((0.35 + 0.75 * w) * max(e, 0.02), 0.022 * alpha * 2, 0.022 * alpha * 2), 42, n=7, m=5)


def tumble(m, stamp, name, p, t, k=0.0, s=1.0):
    stamp(m, name, np.asarray(p, float), roll(-5 * t - k) @ tilt(0.6 + 1.7 * k), s)


def crown(head, H, spec, lift=0.0):
    sc = measure(spec).skull / 2.5
    return head + H @ V(0, 0.27 * sc + lift, -0.02), H, sc


def tremble(t, a, b, k=0.05):
    return k * gesture(t, a, b) * sin(61 * t)


def plaid(m, o, R):
    """A blanket over the knees."""
    a = np.linspace(-0.62, 0.62, 12)
    side = np.array([(0.35, 1.02), (0.62, 1.12), (0.9, 1.1), (1.12, 0.98), (1.22, 0.72), (1.25, 0.4)])
    for i, (x0, x1) in enumerate(zip(a[:-1], a[1:])):
        x = np.array([x0, x1])[:, None]
        drop = 0.10 * (2 * abs(x) / 1.24) ** 3
        q = np.stack((np.broadcast_to(x, (2, 6)), side[None, :, 1] - drop, np.broadcast_to(side[None, :, 0], (2, 6))), 2)
        for d in (0, 0.05):
            r = (q - V(0, d, d)) @ R.T + o
            m.add(r if d else r[::-1], 18, [0x2F62C4, 0x3D74D8, 0xF0B35C][0 if i % 4 < 2 else 1 if i % 4 == 2 else 2], closed=False)
