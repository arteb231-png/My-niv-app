"""How the three of them hold their things."""

from math import cos, pi, sin

import numpy as np
from cast import ZENON, ZOIA, cup, remote, robot
from engine.animation import gesture
from engine.characters import measure
from engine.core import V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from kit import mix, orb, person, placed, reach, tube

ZS, NS = measure(ZOIA).size, measure(ZENON).size


def frame(y, z):
    """Axes with +Y along y and +Z as near as possible to z."""
    y = unit(np.asarray(y, float))
    x = unit(np.cross(y, np.asarray(z, float)))
    return np.column_stack((x, y, np.cross(x, y)))


SHOW = (V(0.46, 1.62, 0.95), V(0.0, 1.0, -0.12), V(0, 0.1, 1.0))  # the remote is shown: hand, its long axis, its front
AIM = (V(0.42, 2.05, 1.00), V(0.05, 0.45, 0.9), V(0, 1.0, -0.4))
REST = (V(0.62, 1.05, 0.55), V(0.1, 0.8, 0.6), V(0, 0.6, 0.8))


def blend(a, b, u):
    return tuple(lerp(np.asarray(x, float), np.asarray(y, float), u) for x, y in zip(a, b))


def zoia(m, t, p, hold, face, yaw=0.0, press=0.0, left=None, s=1.0, scale=1.25, draw=None, **kw):
    """Zoia with the remote in her right hand. hold = (hand, axis, front) in her own frame."""
    h, y, z = hold
    left = V(-0.62, 1.05, 0.35) if left is None else left
    p = np.asarray(p, float)

    def act(n):
        out = person(n, t, ZOIA, (0, 0, 0), 0.0, "zoia", [left, h], expression=face, **kw)
        F = frame(y, z)
        remote(n, ZS * np.asarray(h, float) + F @ V(0, 0.0, 0.06), F, press, scale * ZS / 0.74 * 0.92)
        return out

    if s == 1.0:
        A = rot(yaw)
        if kw.get("feet") is None:  # the body may sway, the shoes stay where they are
            kw["feet"] = [(p + ZS * V(0.23 * d, 0, 0.056 * d), 0, eye3) for d in (-1, 1)]
        out = person(m, t, ZOIA, p, yaw, "zoia", [left, h], expression=face, **kw)
        F = A @ frame(y, z)
        remote(m, p + ZS * (A @ np.asarray(h, float)) + F @ V(0, 0, 0.06), F, press, scale * 0.92)
        return out
    return placed(m, rot(yaw), p, act, s)


def zenon(m, t, p, face, yaw=0.0, cup_at=V(0.42, 1.62, 0.85), tip=0.0, coffee=0.9, left=None, ice=False, spoon=0.0, s=1.0, **kw):
    """Zenon with a cup in his right hand. Returns head, its axes, the cup and its frame."""
    left = V(-0.60, 1.10, 0.35) if left is None else left
    p, A = np.asarray(p, float), rot(yaw)
    grip = np.asarray(cup_at, float) + V(0.30, 0.10, 0.02)
    out = person(m, t, ZENON, p, yaw, "zenon", [left, grip], expression=face, **kw)
    C = A @ tilt(tip)
    q = p + NS * (A @ np.asarray(cup_at, float)) - C @ V(0, 0.18, 0)
    cup(m, q, C, 0.30, coffee, ice)
    return (*out, q, C)


def steam(m, t, q, k=1.0, n=7, r=0.07):
    for i in range(n):
        u = (0.55 * t + i / n) % 1
        m.air.emit(q + V(0.10 * sin(5 * u + i), 0.45 + 1.1 * u, 0.08 * cos(4 * u + 2 * i)), r + 0.16 * u, 0.42 * k * (1 - u) * min(1, 6 * u), 2, 0.13 * i)


def zoia_air(m, t, p, R, hold, left, face, s=1.0, kick=0.0, spread=0.24, bend=0.0, scale=1.0, **kw):
    """Zoia off the ground: p is the middle of her body, R turns all of her."""
    w = 9 * t
    feet = [(ZS * V(-spread, 0.10 + bend + 0.13 * kick * sin(w), -0.12 - 0.5 * bend + 0.36 * kick * sin(w)), None),
            (ZS * V(spread, 0.10 + bend - 0.13 * kick * sin(w), -0.12 - 0.5 * bend - 0.36 * kick * sin(w)), None)]
    h, y, z = hold

    def act(n):
        out = person(n, t, ZOIA, (0, 0, 0), 0.0, "zoia", [left, h], expression=face, feet=feet, **kw)
        F = frame(y, z)
        remote(n, ZS * np.asarray(h, float) + F @ V(0, 0.0, 0.06), F, 0.0, scale * 0.92)
        return out

    return placed(m, R, np.asarray(p, float) - R @ V(0, 1.5 * ZS * s, 0), act, s)
