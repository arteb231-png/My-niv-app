"""Small tools for all three episodes: placing people, sound-free props, posing in the air."""

from functools import lru_cache
from math import cos, pi, sin

import numpy as np
from engine.characters import SOLID, _ink, _tube, measure, pose
from engine.core import Mesh, V, align, ease, eye3, lerp, roll, rot, sat, tilt, unit, up

FLAT, GLOW = 88, 89


def fixed(o):
    return lambda t: np.broadcast_to(np.asarray(o, float), (*np.shape(t), 3))


def moved(m, n, R, o, s=1.0):
    """Copy mesh n into m: scale, turn, move."""
    for v, i in zip(n.v, n.i):
        v = v.copy()
        if s > 3:  # a giant needs a thinner ink line
            v[:, :3] -= np.where(v[:, 9:10] == 3, 0.017, 0.0) * v[:, 3:6]
        v[:, :3] = s * v[:, :3] @ R.T + o
        v[:, 3:6] = v[:, 3:6] @ R.T
        m.v.append(v)
        m.i.append(i + m.count)
    m.count += n.count


def child(m):
    n = Mesh()
    n.materials = m.materials
    for k in ("air", "eye", "shot", "uniforms"):
        if hasattr(m, k):
            setattr(n, k, getattr(m, k))
    return n


def placed(m, R, o, draw, s=1.0):
    """Draw a person at the origin, then scale, turn and move them. Returns head and its axes."""
    n = child(m)
    head, H = draw(n)
    moved(m, n, R, np.asarray(o, float), s)
    return s * R @ head + o, R @ H


def turned(m, R, o, draw, s=1.0):
    n = child(m)
    draw(n)
    moved(m, n, R, np.asarray(o, float), s)


@lru_cache(None)
def _model(draw):
    n = Mesh()
    draw(n)
    return np.vstack(n.v), np.concatenate([i.reshape(-1) for i in n.i])


def stamp(m, draw, o, R=eye3, s=1.0):
    v, i = _model(draw)
    v = v.copy()
    v[:, :3] = s * v[:, :3] @ R.T + o
    v[:, 3:6] = v[:, 3:6] @ R.T
    m.v.append(v)
    m.i.append(i + m.count)
    m.count += len(v)


def cube(m, p, size, colour, R=eye3, k=SOLID):
    m.box(np.asarray(p, float), V(*size), k, _ink(colour), R)


def orb(m, p, size, colour, R=eye3, n=21, k=SOLID):
    m.ball(np.asarray(p, float), V(*np.broadcast_to(size, 3)), k, _ink(colour), R=R, n=n, m=n * 2 // 3)


def tube(m, pts, radii, colour, k=SOLID, n=9, **kw):
    pts = np.asarray(pts, float)
    _tube(m, pts, np.broadcast_to(np.asarray(radii, float), len(pts)), k, _ink(colour), n=n, **kw)


def turnery(m, p, r, h, colour, R=eye3, n=33, k=SOLID, depth=1):
    m.shape(np.asarray(p, float), r, h, k, _ink(colour), R=R, n=n, depth=depth)


def person(m, t, spec, p, yaw=0.0, id=None, hands=None, **kw):
    """pose() with hands given in the body's own frame, for its size."""
    p = np.asarray(p, float)
    size, A = measure(spec).size, rot(yaw)
    if hands is not None:
        hands = [None if h is None else p + size * (A @ np.asarray(h, float)) for h in hands]
    return pose(m, t, spec, p, yaw, hands=hands, id=id or spec.name, **kw)


def reach(o, yaw, spec, h, s=1.0):
    return np.asarray(o, float) + s * measure(spec).size * (rot(yaw) @ np.asarray(h, float))


def mix(a, b, u):
    return [lerp(np.asarray(x, float), np.asarray(y, float), u) for x, y in zip(a, b)]


def turned_body(a):
    return rot(a[0]) @ tilt(a[1]) @ roll(a[2])


def afloat(m, t, spec, p, R, hands, face, s=1.0, kick=0.0, spread=0.24, bend=0.0, turn=0.0, nod=0.0, id=None):
    """Somebody in the air: p is the middle of the body, R turns all of it."""
    z = measure(spec).size
    w = 9 * t
    feet = [(z * V(-spread, 0.10 + bend + 0.13 * kick * sin(w), -0.12 - 0.5 * bend + 0.36 * kick * sin(w)), None),
            (z * V(spread, 0.10 + bend - 0.13 * kick * sin(w), -0.12 - 0.5 * bend - 0.36 * kick * sin(w)), None)]
    return placed(m, R, np.asarray(p, float) - R @ V(0, 1.5 * z * s, 0),
                  lambda n: person(n, t, spec, (0, 0, 0), 0.0, id, hands, feet=feet, expression=face, turn=turn, nod=nod), s)


def wings(t, k=1.0, y=2.05):
    return [V(-1.0, y + 0.22 * k * sin(13 * t), 0.15 + 0.15 * k * cos(11 * t)), V(1.0, y + 0.22 * k * sin(13 * t + 1.7), 0.15 + 0.15 * k * cos(11 * t + 1))]


def facing(take, t, late=0.3):
    """Yaw and pitch that follow the camera a little late."""
    k = len(take.anchors)
    a, b = take.dials(np.array([t - late, t]))[:, k + 3 : k + 5]
    return a[0], -(0.5 * a[1] + 0.5 * b[1]), 0.0


def veil(m, colour, a):
    m.uniforms["veil"] = (*colour, float(sat(a)))


def glow(m, p, a):
    m.uniforms.update(flash=float(a), burst=tuple(float(x) for x in p))


def reset(m, **kw):
    """Uniforms keep their last value on the card, so every frame starts from here."""
    base = dict(space=0.0, murk=(0.0, 0.0, 0.0, 0.0), veil=(0.0, 0.0, 0.0, 0.0), level=-0.7, frost=0.0, crack=0.0, lamps=1.0, power=1.0, flash=0.0, burst=(0.0, 0.0, 0.0))
    base.update(kw)
    m.uniforms.update(base)


def pop(m, t, t0, p, r=1.0, seed=1, colours=("#ffe36b", "#ff6f91", "#59d5e0", "#fbfbf0")):
    """The click of the remote: a burst of small stars."""
    s = t - t0
    if 0 < s < 0.7:
        a = np.random.default_rng(seed).random((4, 22))
        for i in range(22):
            d = unit(V(a[0, i] - 0.5, a[1, i] - 0.35, a[2, i] - 0.5))
            q = p + d * r * (0.4 + 3.4 * (1 - (1 - s / 0.7) ** 2)) * (0.6 + 0.6 * a[3, i])
            orb(m, q, r * 0.13 * (1 - s / 0.7) * (0.6 + a[3, i]), colours[i % len(colours)], n=9)
