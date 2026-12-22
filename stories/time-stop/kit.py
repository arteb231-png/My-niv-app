"""Tools shared by all shots: stopped time, walking on cue, props."""

from math import cos, pi, sin

import numpy as np
from engine.animation import steps
from engine.characters import SOLID, _ink, _tube, measure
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
