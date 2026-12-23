"""Чотири відсотки: a phone, the year 1342 and a stake. One flight; the screen of the phone is the window between times."""
import json, sys
from math import atan2, cos, exp, pi, sin
from pathlib import Path

import numpy as np

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here.parents[1]), str(here)]
import acts as ac
import crowd as cw
import phone as ph
import places as pl
import titles
from acts import *
from engine.characters import _tube
from engine.core import align, roll
from scipy.interpolate import PchipInterpolator

from engine.camera import Shot
from engine.scene import Scene

L = 66.2
WORDS = json.loads((here / "words.json").read_text(encoding="utf-8"))
B = cw.Baked(("idle", "torch", "fist", "point", "recoil", "up", "warm", "seat", "kneel", "run"))
PY = pl.PYRE

# ---------- light ----------
DUSK = dict(skyHigh=(0.10, 0.12, 0.27), skyLow=(0.62, 0.27, 0.25), skyGlow=(1.05, 0.50, 0.20), sunTint=(1.05, 0.62, 0.34), ambUp=(0.27, 0.25, 0.40), ambDown=(0.20, 0.13, 0.13), clouds=0.35, haze=0.0045, wet=0.0, hatch=1.0, bolt=0.0,
            pen=1.0, engraved=0.0, dim=0.0, soft=1.0, warmth=1.06, wind=(0.3, 0.0, 0.1))
EMBERS = dict(DUSK, skyHigh=(0.055, 0.065, 0.19), skyLow=(0.44, 0.17, 0.20), skyGlow=(1.0, 0.38, 0.16), sunTint=(0.92, 0.46, 0.24), ambUp=(0.22, 0.21, 0.36), ambDown=(0.15, 0.10, 0.12), clouds=0.12)
NIGHT = dict(DUSK, skyHigh=(0.022, 0.035, 0.115), skyLow=(0.115, 0.115, 0.25), skyGlow=(0.34, 0.20, 0.27), sunTint=(0.20, 0.25, 0.42), ambUp=(0.20, 0.23, 0.39), ambDown=(0.12, 0.10, 0.15), clouds=0.0, haze=0.0035)
STORM = dict(DUSK, skyHigh=(0.10, 0.12, 0.17), skyLow=(0.22, 0.26, 0.31), skyGlow=(0.25, 0.29, 0.33), sunTint=(0.30, 0.35, 0.44), ambUp=(0.47, 0.53, 0.65), ambDown=(0.27, 0.27, 0.32), clouds=0.95, haze=0.013, wet=1.0, warmth=0.90, wind=(1.6, 0.0, 0.5))
DAWN = dict(DUSK, skyHigh=(0.30, 0.44, 0.60), skyLow=(0.90, 0.66, 0.55), skyGlow=(1.12, 0.80, 0.50), sunTint=(1.10, 0.80, 0.52), ambUp=(0.40, 0.42, 0.50), ambDown=(0.27, 0.22, 0.22), clouds=0.30, haze=0.0055, wet=0.25, warmth=1.0)
INSIDE = dict(DUSK, skyHigh=(0.55, 0.62, 0.74), skyLow=(0.80, 0.80, 0.80), skyGlow=(1.0, 0.92, 0.78), sunTint=(1.25, 1.02, 0.72), ambUp=(0.62, 0.56, 0.55), ambDown=(0.46, 0.37, 0.33), clouds=0.1, haze=0.006, hatch=0.85)
TODAY = dict(DUSK, skyHigh=(0.60, 0.66, 0.73), skyLow=(0.82, 0.84, 0.86), skyGlow=(0.93, 0.93, 0.92), sunTint=(0.34, 0.34, 0.33), ambUp=(0.80, 0.82, 0.86), ambDown=(0.46, 0.46, 0.48), clouds=0.55, haze=0.0035, warmth=0.88, hatch=0.30)
PRINT = dict(STORM, engraved=1.0, wet=0.3, haze=0.008, ambUp=(0.55, 0.55, 0.55), ambDown=(0.30, 0.30, 0.30), sunTint=(0.65, 0.65, 0.65), skyHigh=(0.45, 0.45, 0.45), skyLow=(0.80, 0.80, 0.80), skyGlow=(0.9, 0.9, 0.9), clouds=0.75)
SUN = ((-0.38, 0.170, 1.0), 0, 0)
LATE = ((-0.38, 0.105, 1.0), 0, 0)


def mix_mood(a, b, k):
    return {n: tuple(lerp(np.asarray(a[n], float), np.asarray(b[n], float), k)) if np.ndim(a[n]) else lerp(a[n], b[n], k) for n in a}


# ---------- people of the square ----------
def places_round(n, seed, r0, r1, arc, keep):
    rng, out = np.random.default_rng(seed), []
    for _ in range(9000):
        a, r = rng.uniform(*arc), np.sqrt(rng.uniform(r0 * r0, r1 * r1))
        p = V(r * sin(a), 0, r * cos(a))
        if keep(p) and all(np.hypot(*(p - q)[[0, 2]]) > 1.18 for q in out):
            out.append(p)
            if len(out) == n:
                break
    return out


def free(p):
    x, _, z = p
    return not (abs(x) < 1.7 and 0 < z < 8.6) and not (abs(x - 5.6) < 4.2 and z > 10.2) and not (-5.4 < x < -2.3 and 0.8 < z < 4.4) and all(np.hypot(x - b[0], z - b[2]) > 1.0 for b in pl.BASKETS) and not (0.6 < x < 3.4 and 3.0 < z < 7.4)


TOWNSFOLK = []
_rng = np.random.default_rng(21)
for _i, _p in enumerate(places_round(62, 5, 4.9, 13.5, (-1.9, 1.9), free)):
    TOWNSFOLK.append(dict(j=(_i * 7 + _i // 10) % cw.N, p=_p, yaw=atan2(-_p[0], -_p[2]) + _rng.uniform(-0.12, 0.12), pose=("torch", "idle", "fist", "idle", "point", "idle", "fist")[_i % 7], k=_rng.uniform(0, 6), s=_rng.uniform(0.95, 1.05)))
for _c in TOWNSFOLK:
    if _c["pose"] == "torch" and abs(_c["p"][0]) < 3.2 and _c["p"][2] > 6.5:
        _c["pose"] = "idle"
TORCHES = sorted([c for c in TOWNSFOLK if c["pose"] == "torch"], key=lambda c: np.hypot(c["p"][0], c["p"][2]))


def crowd(m, L_, t, scare=lambda c: 0.0, alarm="recoil", lamps=5, shout=1.0, fire=True, cull=None):
    """The square round the pyre. scare(c): 0..1, how far each person has shrunk back."""
    for i, c in enumerate(TOWNSFOLK):
        if cull is not None and (c["p"] - cull[0]) @ cull[1] < -2.0:
            continue
        w, k = sat(scare(c)), c["k"]
        back = unit(c["p"]) * 0.75 * w
        bob = 0.05 * sin(t * (5.2 + 0.4 * sin(k)) + k) * shout * (1 - w)
        B.put(m, c["j"], c["pose"], alarm, w, p=c["p"] + back + up * max(0, bob), yaw=c["yaw"] + 0.05 * sin(t * 1.3 + k), s=c["s"], pitch=0.05 * sin(t * 2.6 + k) * shout * (1 - w))
    if fire:
        for i, c in enumerate(TORCHES):
            w = sat(scare(c))
            g, R = B.hold(c["j"], c["pose"], alarm, w, c["p"] + unit(c["p"]) * 0.75 * w, c["yaw"], c["s"])
            if cull is not None and (g - cull[0]) @ cull[1] < -2.0:
                continue
            torch(m, L_, g, R, t, seed=i * 0.61, size=0.30, lamp=0.85 if i < lamps else 0, reach=8.0, low=True)


def baskets(m, L_, t, k=1.0):
    for i, b in enumerate(pl.BASKETS):
        flame(m, b + V(0, 3.0, 0), 0.52 * k, t, i * 0.31, sparks=5, smoke=0.22)
        L_.add(b + V(0, 3.5, 0), 11.0, FIRE, 0.95 * k * flicker(t, i))


def step_y(z):
    """The steps of the pyre."""
    return float(np.interp(abs(z), [2.35, 3.75], [PY, 0]))


# ---------- 1. the hook: the pyre at sunset ----------
PH1 = Track((-0.6, (0, 3.74, 0.86, 0, 0.10, -1)), (0.45, (0, 3.74, 0.86, 0, 0.12, -1)), (1.3, (0, 3.50, 0.82, 0, 0.32, -0.95)), (4.0, (0, 3.47, 0.80, 0, 0.38, -0.92)), (7.4, (0, 3.55, 0.84, 0, 0.24, -0.97)), (9.0, (0, 3.55, 0.84, 0, 0.24, -0.97)))


def pose1(t):
    a = PH1(t)
    shake = 0.006 * V(sin(t * 23), sin(t * 31 + 1), 0)
    return a[:3] + shake, frame(a[3:])


AXE1 = Track((-0.6, (-0.10, 2.30)), (0.35, (-0.06, 2.12)), (0.9, (-0.55, 2.7)), (1.7, (-1.75, 4.0)), (4.0, (-1.85, 4.1)), (9.0, (-1.85, 4.1)))
AXE_HAND1 = Track((-0.6, (0.92, 3.55, 2.05, -0.20, 0.80, -0.35)), (0.0, (0.64, 3.42, 1.86, -0.30, 0.62, -0.58)), (0.34, (0.44, 3.40, 1.52, -0.38, 0.62, -0.62)), (0.78, (-0.10, 3.75, 1.95, -0.50, 0.85, -0.10)), (1.7, (-1.05, 3.10, 3.35, 0.10, 1, -0.10)), (9.0, (-1.12, 3.05, 3.42, 0.08, 1, -0.10)))


def headsman(m, L_, t, xz, hand, face, yaw=pi, seed=0.5, lit=1.0, head=(0, 0, 0), **k):
    y = step_y(xz[1])
    p = V(xz[0], y, xz[1])
    d = unit(hand[3:6])
    G = grip(d, V(hand[0] - p[0], 0, hand[2] - p[2]) + 0.001)
    other = p + rot(yaw) @ V(0.62, 1.75, 0.25)
    J = person(m, HEADSMAN, p, yaw, lean=0.10, hands=((hand[:3], G, dict(curl=1.0, c="#4a3526")), (other, None, dict(curl=0.85, c="#4a3526"))), face=face, slot=1, head=head, **k)
    f = torch(m, L_, hand[:3], G, t, seed, size=0.44, reach=8.5, lamp=1.15, lit=lit)
    return J, f


KING_AT = pl.V(5.6, 2.7, 13.4) + rot(pi + 0.32) @ V(0, 0, 0.95)


def king_on_stand(m, t, point=0.0, mood="grim", shield=0.0):
    yaw = pi + 0.36
    A = rot(yaw)
    p = KING_AT
    a = lerp(p + A @ V(-0.75, 1.45, 0.75), p + A @ V(-0.45, 2.72, 1.12), point)
    d = unit(lerp(A @ V(-0.2, -0.2, 1), V(0, 3.4, 0) - a, 0.5 + 0.5 * point))
    G = np.column_stack((np.cross(d, up), d, np.cross(np.cross(d, up), d)))
    return person(m, KING, p, yaw, lean=0.06 + 0.08 * point, hands=((a, G, dict(curl=0.25, point=point)), (p + A @ V(0.55, 1.10, 1.02), None, dict(curl=0.7))), face=feel(t, [(-9, mood)]), slot=2, low=True)


def knight_on_stand(m, t):
    yaw = pi + 0.36
    A = rot(yaw)
    p = KING_AT + A @ V(-1.75, 0, -0.35)
    d = unit(V(0.02, 1, 0.02))
    w = p + A @ V(-0.62, 1.9, 0.45)
    J = person(m, KNIGHT, p, yaw, hands=((w, grip(d, A @ V(-0.5, 0, 1)), dict(curl=1, c="#6d757f")), None), face=feel(t, [(-9, "grim")]), slot=3, low=True)
    m.rod(w - d * 2.0, w + d * 2.9, 0.045, WOOD, C("#6a4a32"), 7)
    q = w + d * 2.9
    m.add(np.array([[q + d * 0.75, q + d * 0.75], [q + A @ V(-0.02, 0, 0.42), q - A @ V(-0.02, 0, 0.42)], [q - d * 0.4, q - d * 0.4]]), STEEL, C("#a9b2bb"), closed=False)
    return J


WRITING = (34.7, 36.3)


def page_xy(x, y):
    """A pixel of the right leaf -> the plane of the open book."""
    return 0.004 + x / 1080 * 0.356, 0.23 - y / 1396 * 0.46


def quill_at(t):
    """Which line is being written, where the tip is and from where on the parchment is still blank."""
    n = [ph.old(ph.PEN).getlength(s) for _, _, s in ph.WRITE]
    (x0, y0, _), (x1, y1, _) = ph.WRITE
    back = 0.15  # seconds for the hand to come back to the left edge
    v = sum(n) * 0.86 / (WRITING[1] - WRITING[0] - back)
    end = WRITING[0] + n[0] / v
    if t < end:
        x = x0 + v * max(0.0, t - WRITING[0])
        return 0, x, y0, x + 8
    if t < end + back:
        k = ease(end, end + back, t)
        return 1, lerp(x0 + n[0], x1, k), lerp(y0, y1, k), 100
    x = x1 + v * (min(t, WRITING[1]) - end - back)
    return 1, x, y1, x + 8


def monk_writes(m, t, p=V(-3.7, 0, 2.6), yaw=2.25, close=False, face=None, leaf="now", eye=None):
    """The chronicler: everything the internet knows about today comes from this page."""
    A = rot(yaw)
    at = lambda *q: p + A @ V(*q)
    b = at(0.02, 2.06, 0.62)
    T = A @ np.column_stack(((-1, 0, 0), (0, 0.62, 0.785), (0, 0.785, -0.62)))
    on = lambda x, y, z: b + T @ V(x, y, z)
    line, px, py, blank = quill_at(t) if leaf == "now" else (1, 700 + 60 * sin(t), 1000, 0)
    x, y = page_xy(px, py)
    q = on(x, y + 0.010 * abs(sin(t * 23)) * (WRITING[0] < t < WRITING[1]), 0.012)
    d = unit(T @ V(0.95, 0.16, 0.62))
    w = q + T @ V(0.115, -0.205, 0.075)
    y_ = unit(q + T @ V(0.02, -0.03, 0.03) - w)
    z_ = unit(T @ V(0.45, -0.25, 1.0))
    z_ = unit(z_ - y_ * (z_ @ y_))
    ly = unit(T @ V(0.45, 1.0, 0.0))
    lz = unit(-T[:, 2])
    J = person(m, MONK, p, yaw, lean=0.10, hands=((w, np.column_stack((np.cross(y_, z_), y_, z_)), dict(curl=0.62, tip=q + d * 0.07)), (on(-0.24, -0.27, -0.05), np.column_stack((np.cross(ly, lz), ly, lz)), dict(curl=0.12, thumb=0.1))),
               head=(-0.08, -0.45, 0.05), face=face or feel(t, [(-9, "focus", dict(gy=-0.8))]), slot=4, low=not close, headless=eye is not None and np.linalg.norm(eye - (p + V(0, 2.86, 0) + A @ V(0, 0, 0.36))) < 0.62)
    ph.quad(m, b, T, -0.36, -0.23, -0.004, 0.23, 0.012, SIGN, 0, ph.book_part("left"))
    ph.quad(m, b, T, 0.004, -0.23, 0.36, 0.23, 0.012, SIGN, 0, ph.book_part(leaf))
    if leaf == "now":  # blank parchment where nothing is written yet
        for i, (_, ly_, _) in enumerate(ph.WRITE):
            if i >= line:
                xa = blank if i == line else 100
                (x0, y1), (x1, y0) = page_xy(xa, ly_ - 58), page_xy(1012, ly_ + 58)
                u0, v0, u1, v1, pg = ph.book_part("now")
                f = lambda a, lo, hi: lerp(lo, hi, a)
                ph.quad(m, b, T, x0, y0, x1, y1, 0.0135, SIGN, 0, (f(xa / 1080, u0, u1), f(1 - (980 + 58) / 1396, v0, v1), f(1012 / 1080, u0, u1), f(1 - (980 - 58) / 1396, v0, v1), pg))
    m.box(b, (0.76, 0.50, 0.016), WOOD, C("#5b2f24"), T)
    m.rod(q, q + d * 0.62, 0.0075, CLOTH, C("#e9e2cf"), 5)
    c = q + d * 0.42
    s = unit(np.cross(d, T[:, 2]))
    m.add(np.array([[c - d * 0.18, c - d * 0.18], [c - s * 0.055, c + s * 0.05], [c + d * 0.26, c + d * 0.26]]), CLOTH, C("#efe9d8"), closed=False)
    m.add(np.array([[c - d * 0.18, c - d * 0.18], [c + s * 0.05, c - s * 0.055], [c + d * 0.26, c + d * 0.26]]), CLOTH, C("#d8d0bb"), closed=False)
    return J, b, T


def floor_(x):
    return float(np.floor(x) % 3)


def scene_hook(m, L_, t, eye):
    P, R = pose1(t)
    m.uniforms.update(DUSK, soft=0.30 + 0.70 * ease(0.7, 1.5, t))
    pl.the_stake(m)
    near = np.linalg.norm(eye - V(0, 3.80, 0.06)) < 0.46
    fc = feel(t, [(-9, "dread"), (1.2, "fear"), (2.0, "fear", dict(gy=-0.7, open=0.15)), (2.55, "dread", dict(gx=-0.5)), (4.2, "dread")], blinks=(3.3,))
    hero(m, t, V(0, PY, 0), P, R, fc, head=(0.04 * sin(t * 2), lerp(0.02, -0.16, ease(0.5, 1.4, t)), 0.03), headless=near)
    screen, live = ph.LOW, None
    if t > 7.0:
        screen, live = ph.YESTERDAY, ph.FULL
    ph.phone(m, P, R, screen, live)
    glow = P + R[:, 2] * 0.22
    L_.add(glow, 1.9, (0.95, 0.30, 0.26) if t < 7 else (0.62, 0.66, 0.70), 0.42)
    headsman(m, L_, t, AXE1(t), AXE_HAND1(t), feel(t, [(-9, "grim", dict(lid=0.86, gy=-0.1)), (1.6, "grim")], blinks=(2.9,)), head=(0.0, 0.05, 0))
    if t < 5.2 or t > 8.2:
        crowd(m, L_, t, lamps=4)
    else:
        crowd(m, L_, t, lamps=2)
    baskets(m, L_, t)
    king_on_stand(m, t, 0.0)
    knight_on_stand(m, t)
    monk_writes(m, t)
    if 4.3 < t < 8.7:
        caw = max(0, sin(pi * ease(7.10, 7.42, t))) + 0.5 * max(0, sin(pi * ease(7.86, 8.06, t)))
        pl.crow(m, pl.SPIRE + V(0.85, 0.05, 0), pi - 0.25 + 0.0, t, caw=min(1, caw), flap=0.55 * ease(7.75, 7.95, t) * (1 - ease(8.05, 8.2, t)), look_=lerp(0.9, 0.05, ease(6.9, 7.2, t)))


def at1(t):
    return pose1(t)


S = pl.SPIRE
CAM1 = fly([
    (-1.10, (0, 0.0, full(62) * 0.80), (0, 0, 0), 62, 0, at1),
    (-0.45, (0, 0.0, full(62) * 0.93), (0, 0, 0), 62, 0, at1),
    (0.00, (0.00, 3.89, 0.27), (0.01, 3.885, 0.95), 62, 0),
    (0.38, (0.08, 3.93, 0.15), (0.01, 3.90, 0.95), 62, -2),
    (0.72, (0.78, 4.02, 0.12), (0.0, 3.78, 1.0), 60, -5),
    (1.02, (1.30, 4.00, 0.78), (-0.06, 3.76, 0.70), 56, -4),
    (1.36, (1.10, 3.90, 1.62), (-0.05, 3.76, 0.35), 50, 0),
    (1.78, (0.48, 3.82, 1.78), (0.0, 3.77, 0.12), 44, 2),
    (2.30, (0.18, 3.80, 1.66), (0.0, 3.76, 0.10), 42, 1),
    (2.72, (0.75, 3.95, 3.30), (-0.10, 3.75, 0.0), 46, 0),
    (3.25, (1.30, 4.80, 8.20), (-0.35, 3.55, -0.2), 50, 0),
    (4.00, (0.90, 6.10, 14.6), (-0.60, 4.30, -1.0), 52, 0),
    (4.60, (1.20, 8.60, 15.0), (-2.2, 10.5, -14.0), 58, 1),
    (5.20, (2.80, 20.0, 8.00), (-7.0, 30.0, -28.0), 60, 3),
    (5.85, (2.20, 42.0, -9.0), (-9.0, 53.0, -31.0), 58, 3),
    (6.42, (-1.80, 59.5, -23.0), (-9.0, 61.5, -31.5), 56, 1),
    (6.90, (-3.60, 64.3, -32.2), (-8.8, 63.8, -31.7), 54, -2),
    (7.30, (-5.95, 65.0, -36.1), (-8.7, 64.1, -31.6), 52, -1),
    (7.90, (-7.35, 64.9, -36.4), (-9.0, 64.1, -31.0), 50, 0),
    (8.12, (-5.8, 57.0, -31.0), (-2.6, 30.0, -8.0), 58, 2),
    # past the stake and the head, not through them; fitted so that the phone ends up in the middle
    (8.25, (0.64, 18.85, -6.25), (-0.74, 3.73, -0.08), 60, 2),
    (8.34, (0.81, 6.63, -0.13), (0.24, 3.39, 0.79), 58, 1),
    (8.40, (0.44, 4.02, 0.83), (0.19, 3.46, 0.94), 55, 0),
    (8.46, (0.17, 4.02, 0.61), (0.01, 3.43, 0.72), 52, 0),
    (8.52, (0.14, 3.85, 0.30), (-0.13, 3.44, 0.81), 50, 0),
    (8.58, (0.02, 3.61, 0.42), (-0.03, 3.52, 0.83), 50, 0),
    (8.64, (-0.12, 3.46, 0.67), (-0.03, 3.48, 0.91), 50, 0),
    (8.72, (0.05, 3.65, 0.50), (-0.02, 3.58, 0.85), 50, 0),
])


def CAM1_AT(t):
    """The first shot's lens at any moment, also before the film starts."""
    k = min(max(t, CAM1[0][0]), CAM1[-1][0])
    i = min(range(len(CAM1)), key=lambda i: abs(CAM1[i][0] - k))
    return CAM1[i][1:]


SHOTS = [Shot("hook", 0.0, CAM1, light=SUN, shadow=((0, 0, 0), 46), sd=0.075, fast=((0.45, 1.5), (4.6, 7.0)), rush=((7.95, 8.65),))]
ACTS = dict(hook=scene_hook)


# ---------- 2. yesterday: the tooth and the knight ----------
HO = pl.HALL
TH = pl.THRONE_AT
BOARD = pl.CHESS_AT + V(0, 1.525, 0)


def sq(f, r):
    """Centre of a square; files run along +z, ranks away from the hero (+x)."""
    return BOARD + V((r - 4.5) * 0.2, 0, (f - 4.5) * 0.2)


MEN = [("K", 7, 8, 0), ("R", 6, 8, 0), ("P", 6, 7, 0), ("P", 7, 7, 0), ("B", 3, 2, 1), ("K", 7, 1, 1), ("P", 6, 2, 1), ("P", 7, 2, 1), ("P", 8, 2, 1), ("P", 1, 6, 0), ("P", 2, 7, 0), ("R", 1, 1, 1)]
KING_WALK = Track((-1, (0.0, 0.75, -10.75)), (12.75, (0.0, 0.75, -10.6)), (13.25, (0.35, 0.25, -7.6)), (13.9, (1.05, 0, -4.2)), (14.3, (1.22, 0, -2.75)), (20, (1.22, 0, -2.75)))
PH2 = Track((7, (-0.78, 2.98, -9.42, -0.30, 0.36, 0.88)), (12.4, (-0.78, 2.98, -9.42, -0.30, 0.36, 0.88)), (12.41, (0.33, 2.62, -0.90, -0.88, 0.46, 0.10)), (13.9, (0.33, 2.62, -0.90, -0.88, 0.46, 0.10)), (15.7, (0.36, 2.80, -1.10, -0.93, 0.34, 0.10)), (20, (0.36, 2.80, -1.10, -0.93, 0.34, 0.10)))
SHOT_T, LAND_T, SLAM_T, VISOR_T = 12.16, 12.78, 13.33, 13.90


def pose2(t):
    a = PH2(t)
    return HO + a[:3], frame(a[3:])


def crossbow(m, p, R, drawn):
    """R: x right, y up, z where it points."""
    m.box(p - R[:, 2] * 0.10, (0.09, 0.12, 1.25), WOOD, C("#5b3d28"), R)
    tip = p + R[:, 2] * 0.46
    pull = lerp(0.02, 0.36, drawn)
    ends = [tip + R @ V(0.56 * e, 0.02, -0.16 - 0.10 * drawn) for e in (-1, 1)]
    _tube(m, [ends[0], tip + R @ V(-0.28, 0.02, -0.02), tip + R @ V(0, 0.02, 0.03), tip + R @ V(0.28, 0.02, -0.02), ends[1]], [0.018, 0.032, 0.040, 0.032, 0.018], STEEL, C("#80878f"), n=9)
    c = tip + R @ V(0, 0.05, -0.16 - pull)
    for e in ends:
        m.rod(e, c, 0.008, CLOTH, C("#d9cdb0"), 5)
    _tube(m, [tip + R @ V(0.10 * cos(a), 0.0, 0.06 + 0.10 * sin(a)) for a in np.linspace(-0.3, pi + 0.3, 7)], [0.014] * 7, STEEL, C("#6d747c"), n=7)
    return c


def bolt(m, p, d):
    m.rod(p - d * 0.30, p + d * 0.30, 0.016, WOOD, C("#8a6a44"), 7)
    m.shape(p + d * 0.30, np.array([0.035, 0.001]), np.array([0, 0.12]), STEEL, C("#8d949c"), align(d), 7)
    s = unit(np.cross(d, up))
    for q in (s, np.cross(s, d)):
        m.box(p - d * 0.26, (0.10, 0.14, 0.006), CLOTH, C("#c23a2c"), np.column_stack((q, d, np.cross(q, d))))


def tooth(m, p, R, s=1.0):
    c = C("#efe6cf")
    m.ball(p, V(0.034, 0.030, 0.032) * s, CLOTH, c, R, 13, 9)
    for x, z in ((-0.016, -0.012), (0.016, -0.012), (0.0, 0.016)):
        _tube(m, [p + R @ (V(x, -0.012, z) * s), p + R @ (V(x * 1.2, -0.050, z * 1.2) * s), p + R @ (V(x * 0.8, -0.078, z) * s)], np.array([0.017, 0.013, 0.004]) * s, CLOTH, c, n=7)
    m.ball(p + R @ (V(0.02, -0.055, 0.01) * s), V(0.016, 0.02, 0.014) * s, CLOTH, C("#a03028"), R, 7, 5)


GUESTS = []
for _e in (-1, 1):
    for _i in range(8):
        for _s in (-1, 1):
            if (_i * 3 + _s + _e) % 4:
                GUESTS.append(dict(j=(_i * 3 + _s + 5 * (_e > 0)) % cw.N, p=HO + V(5.0 * _e + 1.45 * _s, 0, 0.4 + 1.75 * _i), yaw=-pi / 2 * _s, k=_i * 1.7 + _s, up=(_i + _s) % 3 == 0))


def lens(name, t):
    """Where the camera of a shot is and which way it looks."""
    a = next(s for s in SHOTS if s.name == name).spline(t)
    return a[:3], unit(a[3:6])


def scene_hall(m, L_, t, eye):
    m.uniforms.update(INSIDE)
    P, R = pose2(t)
    late = t > 12.4
    # the king
    kp = HO + KING_WALK(t)
    seated = 1 - ease(12.75, 13.05, t)
    walk = ease(12.9, 13.1, t) * (1 - ease(14.05, 14.35, t))
    bend = ease(14.15, 14.55, t)
    u = 1.35 * (t - 12.9)
    kyaw = lerp(0.0, lerp(0.30, 0.0, ease(13.9, 14.4, t)), 1 - seated)
    KA = rot(kyaw)
    drop = lerp(0.03 + 0.03 * sin(4 * pi * u) * walk, 0.62, seated)
    if seated > 0.5:
        feet = [(kp + V(0.26 * e, 0, 0.62), 0.25 * e) for e in (-1, 1)]
        hands = [(TH + V(0.80 * e, 1.44, 0.50), np.column_stack((V(1, 0, 0), V(0, -0.25, 0.97), np.cross(V(1, 0, 0), V(0, -0.25, 0.97)))), dict(curl=0.75)) for e in (-1, 1)]
        jaw = lerp(0.55, 1.0, ease(SHOT_T - 0.05, SHOT_T + 0.05, t))
        fc = feel(t, [(-9, "pain", dict(open=0.55, lid=0.55)), (11.2, "dread", dict(open=0.62, teeth=0.6, gx=0.6)), (11.95, "shock", dict(open=0.7)), (SHOT_T, "pain", dict(open=1.1)), (12.6, "awe")], blinks=(10.7,))
        J = person(m, KING_T, kp + V(0, 0, -0.10), 0.0, lean=lerp(-0.05, 0.22, ease(SHOT_T, SHOT_T + 0.08, t)) - 0.10 * ease(SHOT_T + 0.10, SHOT_T + 0.3, t), sit=1.02, feet=feet, hands=hands, face=fc, slot=2, head=(0.05 * sin(t * 3), 0.10, 0.06 * sin(t * 2.1)))
    else:
        feet = []
        for i, e in enumerate((-1, 1)):
            q = (u + 0.5 * i) % 1
            z = lerp(0.42, -0.42, q / 0.6) if q < 0.6 else lerp(-0.42, 0.42, (q - 0.6) / 0.4)
            feet.append((kp + KA @ V(0.16 * e, 0.20 * sin(pi * max(0, (q - 0.6) / 0.4)) * walk, z * walk + 0.10 * e * (1 - walk)), kyaw + 0.15 * e))
        ask = ease(14.3, 14.6, t)
        cheek = kp + KA @ V(-0.26, 2.62 - 0.30 * bend, 0.42 + 0.75 * bend)
        rest = BOARD + V(-0.62, 0.10, -1.02)
        fing = kp + KA @ V(0.42, 2.45 + 0.05 * sin(t * 9), 1.02)
        point = np.column_stack((KA[:, 0], up, KA[:, 2])) @ rot(-0.4)
        fc = feel(t, [(-9, "awe"), (13.3, "hope"), (14.35, "hope", dict(open=0.35, gx=-0.4)), (14.62, "hope", dict(open=0.12)), (14.8, "awe", dict(open=0.4)), (15.05, "hope", dict(open=0.1)), (15.3, "awe", dict(open=0.5)), (15.6, "hope", dict(open=0.15)), (15.85, "awe", dict(open=0.3)), (16.15, "hope", dict(smile=0.9, gx=-1.2, gy=-0.5))], fade=0.1, blinks=(14.2, 15.45))
        J = person(m, KING_T, kp, kyaw, lean=0.08 + 0.30 * bend, drop=drop, feet=feet, hands=((cheek, None, dict(curl=0.5)), (lerp(kp + KA @ V(0.5, 1.6, 0.3), fing, ask), point, dict(curl=0.9, point=ask))), face=fc, slot=2, head=(-0.28 * ease(15.7, 16.1, t), -0.02 - 0.12 * ease(15.7, 16.1, t), 0.10 * sin(t * 2.2)))
    mouth = J.head + J.H @ V(0.02, -0.16, 0.20)
    # the hero: doctor first, then grandmaster
    if not late:
        hp = HO + V(-1.22, 0.25, -8.62)
        yaw = atan2(0.40, -0.92)
        look_k = ease(11.45, 11.7, t)
        A = rot(yaw)
        fc = feel(t, [(-9, "focus"), (11.45, "smug"), (12.0, "grin")], blinks=(10.5, 11.5))
        wr = hold(P, R)
        thumb_up = hp + A @ V(0.42, 2.60, 0.62)
        other = (lerp(wr[1][0], thumb_up, look_k), lerp(wr[1][1], A @ rot(0.6), look_k) if look_k < 0.5 else A @ rot(0.6), dict(curl=lerp(0.42, 1.0, look_k), thumb=-0.6 * look_k + 0.35))
        hero(m, t, hp, P, R, fc, yaw=yaw, hands=(wr[0], other if look_k > 0.02 else wr[1]), bound=False, head=(lerp(0.0, 0.45, look_k), lerp(-0.22, 0.05, look_k), 0.03))
    else:
        hp = HO + V(-0.42, 0, -1.10)
        yaw = pi / 2
        lift = ease(12.95, 13.2, t) * (1 - ease(SLAM_T - 0.07, SLAM_T, t))
        a, b = sq(4, 3), sq(8, 7)
        q = lerp(a, b, ease(13.02, 13.26, t)) + up * (0.34 * lift)
        back = ease(13.75, 14.1, t)
        w = lerp(q + V(-0.21, 0.40, -0.02), hold(P, R)[1][0], back)
        y = unit(lerp(q + up * 0.16 - w, R @ V(0.26, 0.96, 0.05), back))
        z = unit(lerp(V(-0.35, 0.9, 0.0), -R[:, 2], back))
        z = unit(z - y * (z @ y))
        fc = feel(t, [(-9, "focus"), (12.9, "smug"), (SLAM_T, "grin"), (14.2, "smug", dict(gx=-0.7)), (15.75, "focus"), (16.2, "calm", dict(lid=0.66, gy=-0.6))], blinks=(13.7, 15.7))
        hw = hold(P, R)
        sit = HERO.s * 0.98
        feet = [(hp + rot(yaw) @ V(0.18 * e, 0, 0.55), yaw) for e in (-1, 1)]
        hero(m, t, hp, P, R, fc, yaw=yaw, sit=sit + 0.10, feet=feet, hands=(hw[0], (w, np.column_stack((np.cross(y, z), y, z)), dict(curl=0.55, thumb=0.8))), bound=False, head=(lerp(0.0, 0.55, ease(14.2, 14.5, t) * (1 - ease(15.6, 15.9, t))), -0.20, 0.0), lean=0.10)
        m.box(hp + V(-0.05, 0.42, 0), (0.7, 0.84, 1.0), WOOD, C("#5a3a26"))
        pl.piece(m, q, "Q", "#ece0c6", 1.15)
    # chess
    cap = ease(SLAM_T - 0.02, SLAM_T + 0.25, t)
    for i, (k, f, r, white) in enumerate(MEN):
        hop = 0.05 * abs(sin(pi * ease(SLAM_T, SLAM_T + 0.16, t))) * (1 if i % 2 else 0.6)
        pl.piece(m, sq(f, r) + up * hop, k, "#ece0c6" if white else "#2a1d1a", 1.15)
    if not late:
        pl.piece(m, sq(4, 3), "Q", "#ece0c6", 1.15)
    # the knight at the board
    np_ = HO + V(3.05, 0, -1.2)
    m.box(np_ + V(0.05, 0.42, 0), (0.7, 0.84, 1.1), WOOD, C("#5a3a26"))
    v = ease(VISOR_T - 0.05, VISOR_T + 0.02, t)
    KNIGHT_H.hat = helmet(v)
    fc = feel(t, [(-9, "smug"), (SLAM_T + 0.03, "shock", dict(gx=0.0, gy=-0.6)), (13.75, "sour")], fade=0.1, blinks=(12.95,))
    nod = 0.10 * ease(VISOR_T, VISOR_T + 0.1, t)
    person(m, KNIGHT_H, np_, -pi / 2, lean=0.12 + nod * 0.3, sit=1.0, feet=[(np_ + V(-0.62, 0, 0.22 * e), -pi / 2) for e in (1, -1)][::-1], hands=((BOARD + V(0.86, 0.10, 0.55), None, dict(curl=0.8, c="#6d757f")), (BOARD + V(0.80, 0.10, -0.55), None, dict(curl=0.8, c="#6d757f"))), face=fc, slot=3, head=(0, -0.24 - nod, 0))
    # the executioner has more than one job
    if t < 13.4:
        hp = HO + V(1.95, 0.25, -8.05)
        aim = unit(V(-0.06, 0.03, 1))
        X = np.column_stack((np.cross(up, aim), np.cross(aim, np.cross(up, aim)), aim))
        kick = -0.12 * exp(-8 * max(0, t - SHOT_T)) * (t > SHOT_T)
        cp = hp + V(-0.08, 2.72, 0.72) + aim * kick
        nock = crossbow(m, cp, X, 1 - ease(SHOT_T, SHOT_T + 0.02, t))
        d = V(0, 0, 1)
        person(m, HEADSMAN, hp, 0.0, lean=0.08, hands=((cp - aim * 0.42 - X[:, 1] * 0.16, grip(X[:, 1], aim), dict(curl=0.9, c="#4a3526")), (cp + aim * 0.10 - X[:, 1] * 0.18, tilt(0.9), dict(curl=0.8, c="#4a3526"))), face=feel(t, [(-9, "grim", dict(lid=0.8))]), slot=1, head=(0.25, 0.0, -0.12))
        bp = nock + aim * 0.32 if t < SHOT_T else nock + aim * (0.32 + 26 * (t - SHOT_T))
        if t < 12.7:
            bolt(m, bp, aim)
        tail = bp - aim * 0.28
        # the thread and the tooth
        if t < SHOT_T:
            s = np.linspace(0, 1, 13)[:, None]
            sag = lerp(0.62, 0.10, ease(11.2, 12.0, t))
            pts = mouth + (tail - mouth) * s - up * sag * (4 * s * (1 - s)) + 0.02 * sin(t * 6) * np.sin(s * pi) * V(1, 0, 0)
            _tube(m, pts, np.full(13, 0.0065), CLOTH, C("#efe6d2"), n=5)
    if t >= SHOT_T:
        rest = sq(5, 4.6) + V(0, 0.05, 0.05)
        k = sat((t - SHOT_T) / (LAND_T - SHOT_T))
        if k < 1:
            e, D = lens("hall", t)
            r_ = unit(np.cross(D, up))
            near = e + D * lerp(1.05, 0.80, k) + r_ * (0.03 + 0.10 * k) + np.cross(r_, D) * (0.06 - 0.10 * k)
            q = lerp(lerp(mouth, near, ease(0.0, 0.30, k)), rest, ease(0.80, 1.0, k))
            spin = rot(5.0 * k + 0.5) @ tilt(9.5 * k)
            s_ = np.linspace(0, 1, 9)[:, None]
            tail_ = lerp(mouth, q, 0.55)
            th = q + (tail_ - q) * s_ * 0.8 + (r_ * np.sin(9 * s_ + 26 * t) + up * np.cos(7 * s_ + 21 * t)) * 0.07 * s_
            _tube(m, th, np.full(9, 0.0045), CLOTH, C("#efe6d2"), n=5)
        else:
            b = t - LAND_T
            h = 0.30 * abs(sin(pi * b / 0.22)) * exp(-7 * b) if b < 0.66 else 0
            q, spin = rest + up * h + V(0.10, 0, 0.06) * (1 - exp(-5 * b)), rot(9 + 6 * (1 - exp(-6 * b))) @ tilt(pi / 2)
        tooth(m, q, spin, 1.35)
    scr = ph.FORUM if t < 12.4 else ph.CHESS if t < 14.9 else ph.PARK
    ph.phone(m, P, R, scr, ph.FULL if scr == ph.PARK else None)
    L_.add(P + R[:, 2] * 0.3, 2.4, (0.72, 0.80, 0.95), 0.55)
    for i, (x, z) in enumerate(((5, 4.4), (-5, 4.4), (5, 12.4), (-5, 12.4))):
        for j in (-1, 0, 1):
            flame(m, HO + V(x + 0.26 * j, 2.50, z), 0.085, t, i + j * 0.3, sparks=0)
        L_.add(HO + V(x, 2.9, z), 8.0, FIRE, 0.62 * flicker(t, i))
    flame(m, HO + V(8.35, 0.3, -5.3), 0.62, t, 0.2, sparks=8)
    L_.add(HO + V(7.4, 1.6, -5.3), 11, FIRE, 0.8 * flicker(t, 3))
    L_.add(HO + V(-3.5, 6.8, -6.8), 19, (1.0, 0.93, 0.82), 3.4)
    L_.add(HO + V(-1.5, 6.5, 2.6), 19, (1.0, 0.93, 0.82), 3.2)
    for gst in GUESTS:
        cheer = sat(max(0, sin(t * 1.9 + gst["k"]))) if gst["up"] else 0
        B.put(m, gst["j"], "seat", "fist" if gst["up"] else "up", 0.55 * cheer * (0 if not gst["up"] else 1), p=gst["p"] + V(0, 0.02 * sin(t * 3 + gst["k"]), 0), yaw=gst["yaw"] + 0.25 * sin(t * 0.8 + gst["k"]))
    # dust in the light of the windows
    i = np.arange(120)
    r = np.random.default_rng(2).random((120, 3))
    q = HO + V(-8, 0, -14) + (r * V(12, 9, 30) + V(0.05, -0.04, 0.03) * t * 3) % V(12, 9, 30)
    m.air.emit(q, 0.012 + 0.014 * r[:, 0], 0.55 * r[:, 1], DUST, 0)


from copy import copy as _copy

KNIGHT_H = _copy(KNIGHT)
KING_T = _copy(KING)


def _crown_cloth(m, at, H, k, low=False):
    crown(m, at, H, k, low)
    toothcloth(m, at, H, k, low)


KING_T.hat = _crown_cloth


def at2(t):
    return pose2(t)


h_ = lambda x, y, z: tuple(HO + V(x, y, z))
CAM2 = fly([
    (7.00, h_(0.2, 7.6, 17.0), h_(0.0, 4.2, -6.0), 60, 0),
    (8.40, h_(0.0, 6.9, 13.5), h_(0.0, 3.8, -8.0), 60, 0),
    (9.10, h_(-0.2, 5.0, 6.0), h_(0.0, 3.0, -10.5), 58, 2),
    (9.75, h_(0.1, 3.7, -1.8), h_(-0.3, 3.0, -10.6), 54, 1),
    (10.35, h_(-0.15, 3.45, -6.2), h_(-0.10, 2.85, -10.6), 50, -1),
    (10.92, (0.02, 0.05, 0.62), (0, 0.02, 0), 46, -1, at2),
    (11.45, (0.00, 0.03, 0.47), (0, 0.02, 0), 46, 0, at2),
    (11.85, h_(-0.02, 3.30, -8.55), h_(0.10, 2.92, -10.60), 44, 1),
    (12.18, h_(0.20, 3.32, -7.90), h_(0.08, 2.92, -10.60), 48, 1),
    (12.50, h_(0.25, 3.55, -4.90), h_(0.20, 2.95, -10.4), 54, 0),
    (12.80, h_(-0.60, 3.70, 0.25), h_(1.25, 1.95, -1.50), 56, -3),
    (13.02, h_(-1.32, 3.62, -0.05), h_(1.00, 2.05, -1.10), 52, -2),
    (13.36, h_(-1.00, 3.45, 0.02), h_(1.90, 2.05, -1.10), 50, 0),
    (13.72, h_(-0.20, 3.05, 0.42), h_(2.95, 2.62, -1.22), 42, 1),
    (14.05, h_(-0.05, 3.05, 0.62), h_(2.85, 2.60, -1.45), 42, 1),
    (14.55, h_(0.20, 3.02, 0.95), h_(1.22, 2.62, -2.10), 42, 1),
    (15.50, h_(0.46, 2.98, 0.60), h_(1.22, 2.62, -2.00), 38, -1),
    (15.92, h_(-0.55, 3.22, -0.10), h_(0.75, 2.86, -1.35), 44, -2),
    (16.22, (0.00, 0.03, 0.72), (0, 0, 0), 48, 0, at2),
    (16.50, (0, 0, full(48)), (0, 0, 0), 48, 0, at2),
    (16.80, (0, 0, full(48) * 0.6), (0, 0, 0), 48, 0, at2),
])
SHOTS.append(Shot("hall", 8.6333, CAM2, light=((-0.80, 0.62, 0.22), 0, 0), shadow=(tuple(HO), 24), sd=0.075, fast=((12.2, 13.0), (15.7, 16.0)), rush=((16.0, 16.55),)))
ACTS["hall"] = scene_hall


# ---------- 3. the same place, 700 years later ----------
PO = pl.PARK
KP = PO + V(0, 0, -7.3)


def scene_park(m, L_, t, eye):
    m.uniforms.update(TODAY)
    point = ease(18.72, 18.95, t)
    up_ = ease(18.62, 18.9, t)
    pl.throne(m, KP, 0.0)
    fc = feel(t, [(-9, "awe", dict(open=0.25)), (16.95, "shock", dict(open=0.55, gx=0.6)), (17.45, "calm", dict(lid=1.2, gx=-0.9)), (17.95, "calm", dict(lid=0.9, smile=-0.3)), (18.2, "sour"), (18.72, "rage", dict(open=0.35))], blinks=(17.40, 17.72, 18.12))
    turn = 0.55 * ease(16.85, 17.05, t) * (1 - ease(17.25, 17.45, t)) - 0.75 * ease(17.40, 17.62, t) * (1 - ease(18.05, 18.25, t))
    sh = lerp(KP + V(-0.80, 1.42, 0.50), KP + V(-0.40, 2.36, 1.30), point)
    d = unit(eye - sh)
    G0 = np.column_stack((V(1, 0, 0), V(0, -0.25, 0.97), np.cross(V(1, 0, 0), V(0, -0.25, 0.97))))
    x = unit(np.cross(d, up))
    G1 = np.column_stack((x, d, np.cross(x, d)))
    J = person(m, KING, KP + V(0, 0, -0.10), 0.0, lean=-0.02 + 0.18 * point, sit=1.02 + 0.10 * up_, feet=[(KP + V(0.27 * e, 0, 0.72), 0.25 * e) for e in (-1, 1)],
               hands=((sh, G1 if point > 0.3 else G0, dict(curl=lerp(0.75, 0.3, point), point=point)), (KP + V(0.80, 1.42, 0.50), G0, dict(curl=0.75))), face=fc, slot=2, head=(turn, 0.02, 0.04 * sin(t * 1.7)))
    ph.quad(m, KP + V(0.0, 0.0, 0.0) + V(0.80, 1.02, 0.72), rot(0.12), -0.19, -0.42, 0.19, 0.0, 0.10, SIGN, 0, ph.part("ticket"))
    # a car wants its place back
    z = lerp(7.6, 0.55, ease(16.75, 18.30, t))
    pl.car(m, PO + V(-0.12, 0, z), 0.0, "#caa23a", "plate1", 0)
    for e in (-1, 1):
        m.ball(PO + V(0.86 * e - 0.12, 1.12, z - 3.80), V(0.12, 0.09, 0.05), LIGHT, C("#fff8e0"), eye3, 9, 7)
    # a trolley rolls by
    tx = PO + V(-6.5 + 2.4 * (t - 16.5), 0, -1.6 - 0.35 * (t - 16.5))
    trolley(m, tx, 1.35 + 0.2 * sin(t * 2))
    L_.add(KP + V(0, 4.2, 3.0), 9.0, (0.9, 0.93, 1.0), 0.22)


def trolley(m, p, yaw):
    A = rot(yaw)
    at = lambda *q: p + A @ V(*q)
    st = C("#9aa1a8")
    lo = [at(x, 1.0, z) for x, z in ((-0.36, -0.55), (0.36, -0.55), (0.30, 0.62), (-0.30, 0.62))]
    hi = [at(x, 1.75, z) for x, z in ((-0.46, -0.72), (0.46, -0.72), (0.36, 0.78), (-0.36, 0.78))]
    for i in range(4):
        for a, b in ((lo[i], lo[(i + 1) % 4]), (hi[i], hi[(i + 1) % 4]), (lo[i], hi[i])):
            m.rod(a, b, 0.022, STEEL, st, 5)
        for k in (0.2, 0.4, 0.6, 0.8):
            m.rod(lerp(lo[i], lo[(i + 1) % 4], k), lerp(hi[i], hi[(i + 1) % 4], k), 0.010, STEEL, st, 4)
        for k in (0.33, 0.66):
            m.rod(lerp(lo[i], hi[i], k), lerp(lo[(i + 1) % 4], hi[(i + 1) % 4], k), 0.010, STEEL, st, 4)
    _tube(m, [hi[0], at(-0.46, 1.98, -0.92), at(0.46, 1.98, -0.92), hi[1]], [0.03] * 4, CLOTH, C("#d9482b"), n=7)
    for x in (-0.34, 0.34):
        m.rod(at(x, 1.0, -0.55), at(x, 0.22, -0.62), 0.022, STEEL, st, 5)
        m.rod(at(x, 0.24, -0.66), at(x * 0.85, 0.24, 0.62), 0.022, STEEL, st, 5)
        for z in (-0.62, 0.62):
            m.ball(at(x, 0.10, z), V(0.05, 0.10, 0.10), CLOTH, C("#1c1c20"), A, 9, 7)


o_ = lambda x, y, z: tuple(PO + V(x, y, z))
CAM3 = fly([
    (14.50, o_(0.10, 3.10, -4.10), o_(0.0, 2.82, -7.1), 44, 0),
    (16.45, o_(0.10, 3.05, -4.25), o_(0.0, 2.60, -7.1), 44, 0),
    (16.72, o_(-0.45, 3.20, -2.60), o_(0.1, 2.50, -7.1), 48, 0),
    (17.18, o_(-3.60, 5.20, 5.60), o_(0.75, 2.00, -6.4), 54, 1),
    (17.85, o_(-4.70, 6.30, 9.00), o_(0.35, 1.50, -5.2), 54, 1),
    (18.26, o_(-2.30, 4.10, -0.60), o_(0.1, 2.40, -7.1), 50, 0),
    (18.62, o_(-0.60, 3.10, -4.25), o_(0.0, 2.46, -7.1), 44, -1),
    (19.00, o_(-0.20, 3.00, -4.10), o_(0.0, 2.44, -7.1), 46, 0),
    (20.40, o_(-0.10, 2.98, -3.90), o_(0.0, 2.44, -7.1), 46, 0),
])
SHOTS.append(Shot("park", 16.5333, CAM3, light=((-0.45, 0.80, 0.40), 0, 0), shadow=(tuple(PO), 30), sd=0.075, fast=((16.6, 17.2), (18.1, 18.7))))
ACTS["park"] = scene_park


# ---------- 4. three, two, one ----------
PH4 = Track(
    (18.5, (0, 3.55, 0.84, 0, 0.24, -0.97)), (19.75, (0, 3.55, 0.84, 0, 0.24, -0.97)), (20.15, (-0.10, 3.86, 1.12, -0.62, 0.06, -0.80)), (21.75, (0.14, 3.86, 1.12, 0.66, 0.06, -0.80)), (22.25, (0, 3.52, 0.82, 0, 0.32, -0.95)),
    (24.35, (0, 3.52, 0.82, 0, 0.32, -0.95)), (24.75, (-0.215, 4.100, 0.955, 0.353, -0.0975, -0.930)), (25.45, (-0.215, 4.100, 0.955, 0.353, -0.0975, -0.930)), (25.75, (0, 3.58, 0.84, 0, 0.28, -0.96)),
    (27.95, (0, 3.52, 0.82, 0, 0.32, -0.95)), (28.45, (0, 3.18, 0.76, 0, 0.66, -0.75)), (29.35, (0, 3.18, 0.76, 0, 0.66, -0.75)), (29.85, (0, 3.52, 0.82, 0, 0.32, -0.95)), (31.9, (0, 3.52, 0.82, 0, 0.32, -0.95)), (32.6, (0, 3.24, 0.74, 0, 0.60, -0.80)), (35.9, (0, 3.24, 0.74, 0, 0.60, -0.80)), (36.35, (0, 3.52, 0.82, 0, 0.32, -0.95)), (39.5, (0, 3.52, 0.82, 0, 0.32, -0.95)))
SEE = V(0.010, 4.045, 0.345)  # his eye when he hides the sun behind the phone


def pose4(t):
    a = PH4(t)
    k = 1 - ease(24.3, 24.7, t) * (1 - ease(25.5, 25.8, t))
    return a[:3] + 0.005 * k * V(sin(t * 21), sin(t * 29 + 1), 0), frame(a[3:])


def at4(t):
    return pose4(t)


def close_in(c, k):
    """The ring tightens as the battery runs down."""
    return c["p"] * k


SWEEP = lambda a: 20.12 + 1.6 * (a + 1.05) / 2.1
TYPED = "22 липня 1342"


OPENS = 0.20  # a page opens in six frames
PAGES4 = [  # from when, which page, what plays inside, where it grows from
    (-9, ph.PARK, ph.FULL, None), (19.95, ph.LOW, None, (540, 1170)), (22.50, ph.LOW3, None, (540, 1170)), (25.62, ph.ECLIPSE, None, (540, 1500)), (27.42, ph.LOW2, None, (540, 1170)),
    (28.40, ph.FIRE, None, None), (31.02, ph.CALL, None, (540, 1545)), (31.70, ph.LOW1, None, (540, 1170)), (36.20, ph.TYPE, None, None), (38.02, ph.ARTICLE, ph.ART, (948, 2132)),
]


def page_light(page):
    """What the glass casts on the face: colour and strength."""
    c = {ph.LOW: (0.95, 0.30, 0.26), ph.LOW3: (0.95, 0.30, 0.26), ph.LOW2: (0.95, 0.26, 0.24), ph.LOW1: (0.90, 0.24, 0.22)}.get(page, (0.62, 0.80, 1.05))
    return c, 0.40 if c[2] < 0.5 else 0.80


def typed_cover(text, t, a, b, y, size=62, x0=178, right=1020):
    n = int(np.clip((t - a) / (b - a), 0, 1) * len(text) + 0.001)
    x = x0 + ph.F(size, 500).getlength(text[:n])
    out = [((x + 2, y - 44, right, y + 44), "#ffffff")]
    if (t * 2.6) % 1 < 0.6:
        out.append(((x + 4, y - 38, x + 10, y + 38), "#2f6fe4"))
    return out, n


KEY_AT = {}
for _r, _row in enumerate(["1234567890"] + ph.KEYS):
    _w = (ph.W - 40) / max(len(_row), 11)
    for _i, _c in enumerate(_row):
        KEY_AT[_c] = ((ph.W - _w * len(_row)) / 2 + (_i + 0.5) * _w, 1400 + _r * 165 + 71)
KEY_AT[" "] = (540, 2132)


def tapping(text, t, a, b):
    """Where the thumbs are while the text is typed."""
    rest = [(0.074, -0.115, 0.030), (-0.074, -0.115, 0.030)]
    if not a - 0.15 < t < b + 0.3:
        return rest
    u = (t - a) / (b - a) * len(text)
    n = int(np.clip(u, 0, len(text) - 1))
    x, y = ph.screen_xy(*KEY_AT[text[n]])
    d = 0.016 + 0.022 * abs(cos(pi * np.clip(u - n, 0, 1)))
    i = 0 if x > 0 else 1
    rest[i] = (x, y, d)
    return rest


def crowd2(m, L_, t, lamps=5, near=1.0, scare=lambda c: 0.0, shout=1.0, alarm="recoil", cull=None):
    keep = [c["p"] for c in TOWNSFOLK]
    for c in TOWNSFOLK:
        c["p"] = c["p"] * near
    crowd(m, L_, t, scare, alarm, lamps, shout, cull=cull)
    for c, p in zip(TOWNSFOLK, keep):
        c["p"] = p


AXE4 = Track((18, (-1.85, 4.1)), (20.3, (-1.85, 4.1)), (20.8, (-2.05, 4.7)), (22.5, (-2.0, 4.6)), (27.0, (-1.6, 4.1)), (28.2, (-1.02, 3.62)), (30.0, (-1.02, 3.62)), (31.5, (-1.15, 3.70)), (39, (-1.05, 3.7)))


def scene_pyre(m, L_, t, eye):
    P, R = pose4(t)
    hid = ease(24.55, 24.85, t) * (1 - ease(25.45, 25.65, t))
    m.uniforms.update(mix_mood(EMBERS, dict(EMBERS, sunTint=(0.50, 0.24, 0.14), skyLow=(0.26, 0.10, 0.13), skyGlow=(0.72, 0.26, 0.12), ambUp=(0.13, 0.12, 0.22)), hid))
    soft = 1 - 0.75 * ease(19.6, 20.0, t) * (1 - ease(22.0, 22.4, t))
    m.uniforms.update(soft=soft)
    pl.the_stake(m)
    head_at = V(0, 3.80, 0.06)
    near = np.linalg.norm(eye - head_at) < 0.46
    sweep = lerp(-1.05, 1.05, sat((t - 20.12) / 1.6))
    on = ease(20.02, 20.10, t) * (1 - ease(21.85, 21.95, t))
    fc = feel(t, [(-9, "dread"), (19.95, "shout", dict(open=0.5)), (20.5, "grin", dict(open=0.12)), (22.2, "dread", dict(gy=-0.7)), (23.7, "focus"), (25.7, "awe", dict(open=0.2, gy=-0.6)), (26.4, "sour", dict(gy=-0.6)), (27.4, "fear", dict(gy=-0.6)), (28.4, "fear", dict(gy=-1.0, gx=-0.3)),
                      (29.8, "focus", dict(bi=0.01)), (31.0, "sour", dict(gy=-0.6)), (31.7, "fear", dict(gy=-0.5)), (32.55, "dread", dict(lid=0.95)), (33.10, "calm", dict(lid=1.15, open=0.10)), (33.62, "awe", dict(lid=1.55, open=0.25)), (34.9, "awe", dict(gx=-0.6, open=0.3)), (36.2, "focus", dict(lid=1.1, frown=0.4)), (37.9, "awe", dict(gy=-0.6))], blinks=(22.9, 26.2, 32.95))
    hd = lerp(-0.18, 0.03, ease(32.5, 33.2, t) * (1 - ease(35.8, 36.2, t)))
    hd = lerp(hd, 0.10, on)
    typing = tapping(TYPED, t, 36.62, 37.76) if t > 36 else tapping("ак загасити багаття", t, 28.9, 29.9) if 28.5 < t < 30.2 else None
    hero(m, t, V(0, PY, 0), P, R, fc, head=(lerp(0.0, 0.35 * sweep, on) - 0.30 * ease(34.6, 35.0, t) * (1 - ease(35.8, 36.1, t)), hd, 0.03 * sin(t * 1.3)), headless=near, tips=typing)
    n = max(i for i, x in enumerate(PAGES4) if t >= x[0])
    since, screen, live, _ = PAGES4[n]
    cover = typed_cover(TYPED, t, 36.62, 37.76, 366)[0] if screen == ph.TYPE else []
    k, card, was = 1.0, None, screen
    if n and PAGES4[n][3] and t < since + OPENS:  # the next page grows out of the place the thumb has touched
        k = 1 - (1 - (t - since) / OPENS) ** 3
        card = (screen, k, PAGES4[n][3], live)
        _, was, live, _ = PAGES4[n - 1]
        cover = typed_cover(TYPED, t, 36.62, 37.76, 366)[0][:1] if was == ph.TYPE else []
    ph.phone(m, P, R, was, live, cover, card=card)
    tint, power = (lerp(np.array(a), np.array(b), k) for a, b in zip(page_light(was), page_light(screen)))
    L_.add(P + R[:, 2] * 0.22, 2.0, tint, float(power) * (1 - hid))
    beam_uniform(m, P - R[:, 2] * 0.05, -R[:, 2] + V(0, -0.10, 0), 1.9 * on)
    if on > 0.01:  # the ray itself, seen in the smoke
        i = np.arange(26) / 26
        q = P - R[:, 2] * 0.1 + (-R[:, 2] + V(0, -0.06, 0)) * (0.3 + 9.5 * i[:, None])
        m.air.emit(q, 0.10 + 2.3 * i, 0.085 * on * (1 - i) ** 1.5, COLD, 0)
        m.air.emit(P - R[:, 2] * 0.06, 0.34, 0.9 * on, COLD, 0)
    a4 = AXE4(t)
    y0 = step_y(a4[1])
    blind = ease(20.35, 20.55, t) * (1 - ease(22.2, 22.6, t))
    hnd = np.r_[a4[0] + 0.78 + 0.1 * blind, y0 + 3.05 - 0.25 * blind + 0.03 * sin(t * 2), a4[1] - 0.62 + 0.5 * blind, 0.10 + 0.25 * blind, 1, -0.12]
    _, f = headsman_arm(m, L_, t, a4, hnd, feel(t, [(-9, "grim"), (20.3, "fear", dict(lid=0.7)), (22.6, "grim")], blinks=(20.6, 21.2)), blind)
    cw.faces(m, lambda j, t: feel(t + 0.05 * j, [(-9, ("rage", "shout", "rage", "grim", "shout", "rage", "shout", "fear", "shout", "grim")[j]), (20.5, "fear" if j % 3 else "shock"), (22.7, ("grim", "rage", "shout")[j % 3]), (24.9, "awe"), (25.9, ("rage", "shout", "grim")[j % 3])]), t)
    dark = ease(24.85, 25.05, t) * (1 - ease(25.6, 25.9, t))

    def scare(c):
        a = SWEEP(atan2(c["p"][0], c["p"][2]))
        return max(ease(a, a + 0.18, t) * (1 - ease(a + 1.3, a + 2.3, t)), 0.8 * dark)

    crowd2(m, L_, t, lamps=5, near=lerp(1.0, 0.90, ease(22, 33, t)), scare=scare, shout=0.75 * (1 - 0.8 * ease(32.4, 33.4, t)))
    baskets(m, L_, t)
    king_on_stand(m, t, 1 - ease(20.6, 21.0, t), "rage" if t < 21 else "grim")
    knight_on_stand(m, t)
    monk_writes(m, t, close=34.3 < t < 36.4, eye=eye)


def headsman_arm(m, L_, t, xz, hand_, face, blind):
    """The executioner with the torch; the free arm can shield his eyes."""
    y = step_y(xz[1])
    p = V(xz[0], y, xz[1])
    d = unit(hand_[3:6])
    G = grip(d, V(hand_[0] - p[0], 0, hand_[2] - p[2]))
    A = rot(pi)
    rest, up_ = p + A @ V(0.62, 1.75, 0.25), p + A @ V(0.02, 3.42, 0.62)
    w = lerp(rest, up_, blind)
    y_ = unit(lerp(A @ V(0.1, -1, 0.1), A @ V(-1, 0.25, 0.1), blind))
    z_ = unit(np.cross(np.cross(y_, A @ V(0, -0.3 * blind, 1)), y_))
    J = person(m, HEADSMAN, p, pi, lean=0.08 - 0.22 * blind, hands=((hand_[:3], G, dict(curl=1.0, c="#4a3526")), (w, np.column_stack((np.cross(y_, z_), y_, z_)), dict(curl=lerp(0.85, 0.15, blind), c="#4a3526"))), face=face, slot=1, head=(-0.35 * blind, 0.05 - 0.15 * blind, 0.0))
    return J, torch(m, L_, hand_[:3], G, t, 0.5, size=0.44, reach=8.5, lamp=1.1)


BOOK = dict()


def at_book(t):
    if not BOOK:
        from engine.core import Mesh
        mm = Mesh()
        mm.table = None
        from engine.effects import Air
        mm.air = Air()
        _, b, T = monk_writes(mm, 35.5, close=True)
        BOOK.update(b=b, T=T)
    return BOOK["b"], BOOK["T"]


ART_C = ph.screen_xy(540, (ph.ART[1] + ph.ART[3]) / 2)[1]
ART_D = lambda fov: (ph.ART[3] - ph.ART[1]) / ph.H * ph.PH / 2 / np.tan(np.radians(fov / 2))
CAM4 = fly([
    (18.90, (0, 0, full(50) * 0.70), (0, 0, 0), 50, 0, at4),
    (19.30, (0, 0, full(50) * 0.99), (0, 0, 0), 50, 0, at4),
    (19.62, (0.00, 0.06, 0.66), (0, 0.03, 0), 54, 0, at4),
    (20.00, (-0.62, 4.42, -0.55), (0.10, 3.62, 3.0), 58, -2),
    (20.50, (-1.35, 4.72, -1.15), (0.10, 3.10, 5.2), 58, -2),
    (21.15, (-2.05, 4.60, -0.05), (0.90, 2.70, 6.0), 56, 0),
    (21.75, (-1.62, 4.30, 1.30), (1.20, 2.70, 5.6), 52, 2),
    (22.20, (-0.55, 4.05, 0.10), (0.10, 3.40, 2.2), 52, 1),
    (22.62, (-0.11, 0.07, 0.60), (0, 0, 0), 50, 0, at4),
    (23.55, (0.08, 0.03, 0.49), (0, 0, 0), 48, 0, at4),
    (24.20, (0.10, 0.10, 0.58), (0.02, 0.05, 0), 50, 0, at4),
    (24.72, tuple(SEE), (-0.215, 4.100, 0.955), 50, 0),
    (25.42, tuple(SEE + V(-0.03, 0.008, 0.08)), (-0.215, 4.100, 0.955), 48, 0),
    (25.80, (0.07, 0.03, 0.56), (0, 0, 0), 48, 0, at4),
    (26.30, (0.045, 0.00, 0.47), (0, 0, 0), 46, 0, at4),
    (27.15, (-0.045, -0.02, 0.37), (0, -0.02, 0), 46, 0, at4),
    (27.55, (-0.02, 0.05, 0.48), (0, 0.02, 0), 48, 0, at4),
    (27.88, (0.02, 0.04, 0.58), (0, 0.02, 0), 48, 0, at4),
    (28.12, (0.66, 3.98, 0.46), (0.0, 3.50, 0.80), 52, -4),
    (28.36, (1.55, 3.10, 3.00), (0.0, 2.80, 0.7), 58, -4),
    (28.66, (1.35, 1.20, 5.60), (-0.25, 2.70, 1.2), 64, -2),
    (29.06, (0.62, 0.92, 6.05), (-0.22, 2.85, 1.0), 66, 0),
    (29.38, (1.20, 2.30, 4.00), (0.0, 3.00, 0.5), 60, 3),
    (29.68, (0.82, 3.86, 1.00), (0.0, 3.55, 0.72), 54, 3),
    (29.90, (0.28, 3.90, 0.34), (0.0, 3.54, 0.80), 50, 0),
    (30.08, (0.02, 0.05, 0.55), (0, 0.03, 0), 48, 0, at4),
    (30.50, (0.055, 0.03, 0.46), (0, 0.03, 0), 48, 0, at4),
    (31.60, (-0.05, 0.02, 0.42), (0, 0.02, 0), 48, 0, at4),
    (31.92, (0.02, 0.05, 0.50), (0, 0.03, 0), 48, 0, at4),
    (32.14, (0.36, 3.88, 0.36), (0.02, 3.56, 0.78), 50, 1),
    (32.34, (0.55, 3.94, 0.76), (0.0, 3.60, 0.56), 50, 2),
    (32.54, (0.42, 3.92, 1.18), (0.0, 3.66, 0.22), 46, 2),
    (32.78, (0.30, 3.84, 1.42), (0.0, 3.68, 0.10), 42, 1),
    (33.90, (0.10, 3.83, 1.10), (0.0, 3.75, 0.10), 36, 0),
    (34.55, (-0.55, 3.86, 1.30), (-0.05, 3.74, 0.15), 40, -2),
    (34.98, (0.12, 0.42, 1.36), (0.15, 0.04, 0), 46, 0, at_book),
    (35.32, (0.18, 0.12, 1.00), (0.180, 0.035, 0), 41, 0, at_book),
    (35.95, (0.182, 0.04, 0.91), (0.182, 0.035, 0), 41, 0, at_book),
    (36.12, (-1.95, 3.70, 1.05), (0.0, 3.46, 0.90), 48, 2),
    (36.28, (-0.66, 3.86, 0.42), (0.0, 3.52, 0.80), 48, 1),
    (36.44, (0.05, 0.08, 0.62), (0, 0.01, 0), 48, 0, at4),
    (36.80, (0.06, 0.035, 0.47), (0, 0.035, 0), 48, 0, at4),
    (37.90, (-0.03, 0.030, 0.42), (0, 0.030, 0), 48, 0, at4),
    (38.12, (0.00, ART_C, 0.40), (0, ART_C, 0), 48, 0, at4),
    (38.40, (0.00, ART_C, ART_D(48) * 0.98), (0, ART_C, 0), 48, 0, at4),
    (38.70, (0.00, ART_C, ART_D(48) * 0.55), (0, ART_C, 0), 48, 0, at4),
])
SHOTS.append(Shot("pyre", 19.3, CAM4, light=LATE, shadow=((0, 0, 0), 46), sd=0.075, fast=((19.6, 20.6), (22.0, 22.6), (24.3, 24.8), (25.5, 25.8), (28.0, 28.6), (29.4, 30.1), (32.1, 32.8), (34.5, 35.2), (35.9, 36.5)), rush=((38.1, 38.45),)))
ACTS["pyre"] = scene_pyre


# ---------- 5. the engraving ----------
SIDE = np.cross(up, pl.SUN_STREET)


def wave(m, D, h, t, back=70.0, width=120.0, colour="#5a6a6c", curl=1.0, axis=pl.SUN_STREET, base=0.0):
    """A wall of water: D is how far its foot is from the square along `axis`."""
    side = np.cross(up, axis)
    s = np.linspace(-width, width, 73)
    prof = np.array([(-2.2, 0.0), (-0.6, 0.10), (0.5, 0.32), (0.9, 0.62), (0.4, 0.88), (-0.9 * curl, 1.0), (-0.2 * curl, 1.04), (2.0, 0.98), (6.0, 0.80), (13.0, 0.66), (28.0, 0.60), (back, 0.58)])
    k = 1 + 0.16 * np.sin(s * 0.11 + t * 1.3) + 0.10 * np.sin(s * 0.27 - t * 2.1)
    w = 3.4 * np.sin(s * 0.06 + 1) + 1.6 * np.sin(s * 0.17 + t)
    P = np.array([[axis * (D + d * h * 0.32 + ww) + side * x + up * (base + y * h * kk + 0.25 * sin(x * 0.9 + d + 3 * t)) for x, kk, ww in zip(s, k, w)] for d, y in prof])
    m.add(P, WATER, C(colour), closed=False)
    m.add(P[:, ::-1], WATER, C(colour), closed=False)
    i = np.arange(150)
    r = np.random.default_rng(6).random((150, 4))
    x = (r[:, 0] * 2 - 1) * width * 0.6
    q = axis * D + side * x[:, None] + np.outer(np.interp(x, s, w), axis) + up * (base + h * (0.72 + 0.42 * r[:, 1:2])) - axis * h * 0.32 * (0.2 + 1.2 * ((r[:, 2:3] + t * 1.1) % 1))
    m.air.emit(q, h * (0.05 + 0.10 * r[:, 3]), 0.75, MIST, r[:, 0])


WAVE_D = Track((37.0, 96.0), (38.4, 72.0), (40.2, 26.0), (40.98, -1.0), (41.3, -14.0))


def ink_wave(m, D, h, t, width=80.0):
    """The same wall of water cut in wood: a dark face with ruled lines and a torn white crest."""
    axis = pl.SUN_STREET
    side = np.cross(up, axis)
    s = np.linspace(-width, width, 97)
    prof = np.array([(-1.9, 0.0), (-0.35, 0.10), (0.55, 0.30), (0.95, 0.55), (0.75, 0.78), (0.05, 0.94), (-0.75, 1.00), (-1.15, 0.93), (-0.70, 1.08), (0.6, 1.12), (3.0, 0.98), (8.0, 0.80), (60.0, 0.72)])
    k = 1 + 0.15 * np.sin(s * 0.13 + t * 1.3) + 0.09 * np.sin(s * 0.31 - t * 2.1)
    w = 3.0 * np.sin(s * 0.07 + 1) + 1.5 * np.sin(s * 0.19 + t)
    at = lambda d, y: np.stack([axis * (D + d * h * 0.34 + ww) + side * x + up * (y * h * kk) for x, kk, ww in zip(s, k, w)])
    P = np.stack([at(d, y) for d, y in prof])
    for q in (P, P[:, ::-1]):
        m.add(q, CLOTH, C("#3c474b"), closed=False)
    f = PchipInterpolator(np.arange(7), prof[:7])
    for i, u in enumerate(np.linspace(0.35, 5.6, 17)):
        d, y = f(u)
        q = at(d - 0.03, y)
        a = 6 * ((i * 7) % 5)
        _tube(m, q[a % 9 : 97 - a % 7], np.full(len(q[a % 9 : 97 - a % 7]), 0.10 + 0.05 * (i % 3)), LIGHT, C("#efe4c6") if i % 2 else C("#15100e"), n=5)
    rng = np.random.default_rng(11)
    top, front_ = at(-0.75, 1.00), at(-1.15, 0.93)
    for x, r in zip(np.linspace(-width, width, 190), rng.random((190, 3))):  # claws of foam torn off the crest
        i = min(95, int((x + width) / (2 * width) * 96))
        c = lerp(top[i], front_[i], r[0]) + side * (x - s[i])
        z = h * (0.05 + 0.07 * r[1])
        sway_ = 0.35 * sin(t * 5 + x)
        q = [c + axis * 0.6 * z, c + up * 0.5 * z, c - axis * 0.8 * z + up * 0.35 * z, c - axis * (1.35 + sway_ * 0.3) * z - up * 0.35 * z + side * (r[2] - 0.5) * z]
        _tube(m, q, np.array([0.30, 0.34, 0.24, 0.05]) * z, LIGHT, C("#f6ecd2"), n=6)
    m.air.emit(at(-0.8, 1.05)[::3] + up * 0.6, h * 0.12, 0.8, MIST, np.linspace(0, 5, 33) % 1)


def scene_flood(m, L_, t, eye):
    k = ease(40.80, 40.96, t)
    m.uniforms.update(PRINT, dim=k)
    D = WAVE_D(t)
    ink_wave(m, D, 18.5, t)
    rain(m, eye, t, 0.7, wind=(3.0, 0, -4.0), span=26)
    for i, (x, y, z, w) in enumerate(((-6.6, 12.9, -16.6, 0.4), (17.8, 15.2, 6.0, -1.9), (-16.2, 14.6, 7.0, 1.9), (1.0, 14.9, 19.5, 3.0))):
        B.put(m, (i * 3 + 1) % cw.N, "fist" if i % 2 else "up", "recoil", 0.4 + 0.3 * sin(t * 6 + i), p=V(x, y, z), yaw=w)
    b = V(-4.5, 0.9 + 0.35 * sin(t * 4), 9.0)
    boat(m, b, 0.7 + 0.15 * sin(t * 3), 0.14 * sin(t * 5))
    B.put(m, 2, "point", p=b + V(0, 0.25, 0), yaw=-0.3)
    B.put(m, 4, "recoil", p=b + V(0.9, 0.25, 0.9), yaw=0.6)
    q = np.array([[(x, 0.75 + 0.2 * sin(x * 0.5 + t * 3), z) for x in np.linspace(-90, 90, 37)] for z in np.linspace(90, -90, 37)])
    m.add(q, WATER, C("#5a6a6c"), closed=False)


def boat(m, p, yaw, bank=0.0, c="#6d4d35"):
    R = rot(yaw) @ roll(bank)
    z = np.linspace(-1, 1, 15)
    w = np.sqrt(np.clip(1 - z**2, 0, 1)) ** 0.8
    a = np.linspace(-pi / 2, pi / 2, 13)
    for g, f in ((1.0, 1), (0.93, -1)):
        q = np.array([[(1.0 * g * ww * sin(b), 0.62 + 0.25 * zz * zz - 0.72 * g * cos(b) * (0.35 + 0.65 * ww), 2.6 * zz * g) for b in a] for zz, ww in zip(z, w)])
        m.add((q if f < 0 else q[:, ::-1]) @ R.T + p, WOOD, C(c if f > 0 else shade(c, 0.7)), uv=q, closed=False)


CAM5 = fly([
    (36.60, (16, 46, -46), (-8, 14, 30), 56, 0),
    (38.00, (11, 40, -36), (-10, 12, 34), 56, 0),
    (39.20, (3, 27, -17), (-14, 9, 36), 58, 2),
    (40.20, (-1.5, 13.5, -3), (-11, 9, 30), 60, 3),
    (40.90, (-2.5, 10.0, 2.5), (-9, 9.5, 28), 62, 2),
    (41.40, (-2.8, 9.0, 4.0), (-9, 9.5, 28), 62, 0),
])
SHOTS.append(Shot("flood", 38.4, CAM5, light=((0.55, 0.55, 0.45), 0, 0), shadow=((0, 0, 0), 60), sd=0.09))
ACTS["flood"] = scene_flood


# ---------- 6. zero ----------
PH5 = Track((40, (0, 3.70, 0.86, 0, 0.12, -1)), (43.0, (0, 3.68, 0.86, 0, 0.14, -1)), (44.6, (0, 3.34, 0.78, 0, 0.50, -0.86)), (51, (0, 3.30, 0.76, 0, 0.55, -0.83)))
AXE5 = Track((40, (-0.45, 2.62)), (42.5, (-0.45, 2.62)), (43.7, (-1.05, 3.75)), (48.9, (-1.05, 3.75)), (51, (-1.2, 4.1)))
AXE_HAND5 = Track((40, (0.42, 4.05, 2.30, -0.05, 1, -0.25)), (42.55, (0.42, 4.05, 2.30, -0.05, 1, -0.25)), (43.75, (-0.52, 1.52, 3.62, 0.05, 0.10, -1)), (48.80, (-0.52, 1.52, 3.62, 0.05, 0.10, -1)), (49.25, (-0.40, 2.05, 3.55, 0.02, 0.75, -0.6)), (51, (-0.40, 2.15, 3.55, 0.02, 0.85, -0.5)))
FLAME5 = V(-0.47, 1.68, 2.66)
DROP = 48.82
WATERDROP = 165


def pose5(t):
    a = PH5(t)
    return a[:3], frame(a[3:])


def at5(t):
    return pose5(t)


def flashes(t, times):
    return sum(max(0.0, 1.25 * exp(-9 * (t - a)) + 0.8 * exp(-16 * max(0, t - a - 0.13)) * (t > a + 0.13)) for a in times if t >= a)


def scene_night(m, L_, t, eye):
    P, R = pose5(t)
    turn_ = ease(47.9, 49.8, t)
    m.uniforms.update(mix_mood(NIGHT, dict(STORM, wet=0.0, skyHigh=(0.045, 0.05, 0.085), skyLow=(0.10, 0.10, 0.17), skyGlow=(0.2, 0.17, 0.22), ambUp=(0.24, 0.27, 0.40), ambDown=(0.13, 0.12, 0.16), sunTint=(0.10, 0.12, 0.2)), turn_), dim=1 - ease(41.55, 42.35, t), soft=0.4)
    m.uniforms.update(clouds=1.0 * ease(48.0, 48.45, t), bolt=1.6 * ease(50.02, 50.0667, t))
    pl.the_stake(m)
    near = np.linalg.norm(eye - V(0, 3.80, 0.06)) < 0.46
    fc = feel(t, [(-9, "dread"), (43.0, "fear", dict(gy=-0.9)), (44.3, "dread", dict(gy=0.6)), (46.0, "calm", dict(lid=0.85)), (46.7, "smug", dict(lid=0.80)), (47.08, "smug", dict(open=0.30, smirk=0.8)), (47.24, "smug", dict(open=0.10)), (47.40, "smug", dict(open=0.40, mw=0.040, smirk=0.5)), (47.62, "smug", dict(open=0.05)), (47.78, "peace"), (49.0, "grin", dict(gy=0.7))], fade=0.09, blinks=(45.95, 46.8))
    hero(m, t, V(0, PY, 0), P, R, fc, head=(0, lerp(lerp(0.0, 0.45, ease(44.3, 44.6, t)), 0.02, ease(45.8, 46.2, t)) + 0.35 * ease(48.0, 48.4, t), 0.03), headless=near)
    ph.phone(m, P, R, ph.OFF, glow=0.0)
    a5, hx = AXE5(t), AXE_HAND5(t)
    lit = lerp(1.0, 0.22, ease(DROP, DROP + 0.05, t)) + 0.55 * ease(DROP + 0.30, DROP + 0.62, t)
    y = step_y(a5[1])
    bend = ease(42.8, 43.7, t) * (1 - ease(49.0, 49.5, t))
    p = V(a5[0], y, a5[1])
    d = unit(hx[3:6])
    G = grip(d, V(hx[0] - p[0] + 0.01, 0, hx[2] - p[2]))
    A = rot(pi)
    up5 = ease(49.05, 49.4, t)
    person(m, HEADSMAN, p, pi, lean=0.10 + 0.50 * bend, drop=0.42 * bend, hands=((hx[:3], G, dict(curl=1.0, c="#4a3526")), (p + A @ V(0.55, 1.62 - 0.25 * bend, 0.42), None, dict(curl=0.7, c="#4a3526"))),
           face=feel(t, [(-9, "grim", dict(lid=0.86)), (DROP + 0.05, "shock"), (49.2, "awe", dict(gy=1.0))], blinks=(DROP + 0.35,)), slot=1, head=(0.12 * bend, -0.05 + 0.25 * bend + 0.55 * up5, 0))
    f = torch(m, L_, hx[:3], G, t, 0.5, size=0.44, reach=9.5, lamp=1.35, lit=lit)
    if DROP <= t < DROP + 0.95:  # a hiss: a few curls of steam and sparks thrown aside
        i = np.arange(9)
        w_ = np.clip((t - DROP) / 0.80 - 0.02 * i, 0, 1)
        r_ = 0.13 * (0.5 + 1.8 * w_)
        q = f + np.stack((r_ * np.sin(i * 2.4 + 3 * w_), 0.05 + 1.5 * w_ * (0.45 + 0.55 * np.modf(i * 0.37)[0]), r_ * np.cos(i * 1.9 + 3 * w_)), 1)
        m.air.emit(q, 0.06 + 0.20 * w_, 0.42 * (1 - w_) ** 1.3 * (w_ > 0), MIST, i * 0.13)
        i, w_ = np.arange(12), min(1.0, (t - DROP) / 0.45)
        q = f + np.stack((0.9 * w_ * np.sin(i * 2.1), 0.75 * w_ * (0.6 + 0.4 * np.cos(i * 5)) - 1.3 * w_ * w_, 0.9 * w_ * np.cos(i * 2.1)), 1)
        m.air.emit(q, 0.026, 1 - w_, EMBER, 0.3)
    if 48.20 < t < DROP:  # the first drop: it passes the lens and the lens falls with it
        e, D = lens("night", t)
        r_ = unit(np.cross(D, up))
        near_ = e + D * lerp(9.0, 1.0, ease(48.20, 48.40, t)) + r_ * 0.05 * sin(9 * t) + np.cross(r_, D) * 0.10
        q = lerp(near_, FLAME5 + up * 0.30, ease(48.70, DROP, t))
        a = np.linspace(pi, 0.02, 25)
        m.shape(q, 0.074 * np.sin(a) * np.sin(a / 2) ** 1.6, 0.100 * np.cos(a), WATERDROP, C("#7fb4e0"), eye3, 25)
        m.air.emit(q, 0.26, 0.34, COLD, 0)
        L_.add(e + V(0.4, 0.5, 0), 3.0, (0.8, 0.95, 1.2), 0.9)
    for j, tt in enumerate((49.05, 49.22, 49.36, 49.48, 49.58, 49.66, 49.73)):  # the next drops
        u = (t - tt + 0.35) / 0.35
        if 0 < u < 1:
            q = V(-1.6 + 0.75 * j - 0.5 * (j % 2), 9 * (1 - u) + 0.6, 3.9 + 0.5 * sin(j * 3))
            m.air.emit(q, 0.28, 0.9, RAIN, 0)
    rain(m, eye, t, 0.55 * ease(49.45, 49.85, t))
    cw.faces(m, lambda j, t: feel(t + 0.06 * j, [(-9, ("grim", "rage", "grim", "grim", "dread", "rage", "grim", "dread", "rage", "grim")[j]), (44.6, "calm"), (47.5, ("smug", "calm", "grin", "sour")[j % 4]), (49.1, "awe", dict(gy=1.0))]), t)
    crowd2(m, L_, t, lamps=5, near=0.90, scare=lambda c: 0.95 * ease(49.0 + 0.05 * (c["k"] % 3), 49.5 + 0.05 * (c["k"] % 3), t), shout=0.15, alarm="up")
    baskets(m, L_, t, 0.9)
    king_on_stand(m, t, 0.0)
    knight_on_stand(m, t)
    monk_writes(m, t)


CAM6 = fly([
    (40.60, (0, 0, full(50) * 0.8), (0, 0, 0), 50, 0, at5),
    (41.45, (0, 0.0, full(50) * 0.92), (0, 0, 0), 50, 0, at5),
    (42.10, (0.0, 0.14, 0.62), (0.0, 0.10, -0.2), 58, 0, at5),
    (42.62, (0.62, 3.98, 0.40), (0.05, 3.62, 1.9), 60, 1),
    (43.10, (1.85, 3.20, 1.90), (-0.45, 2.55, 3.2), 60, 4),
    (43.62, (2.15, 1.95, 3.30), (-0.62, 1.75, 3.05), 58, 3),
    (44.12, (1.95, 1.40, 4.40), (-0.35, 2.10, 2.2), 58, 0),
    (44.62, (1.70, 1.05, 5.20), (-0.60, 11.0, -3.0), 64, -4),
    (45.60, (0.10, 0.95, 5.70), (-1.10, 13.6, -4.0), 68, 3),
    (46.02, (0.62, 2.60, 3.10), (0.0, 4.05, 0.1), 54, 1),
    (46.48, (0.38, 3.72, 1.62), (0.0, 3.66, 0.10), 42, 1),
    (47.75, (0.16, 3.78, 1.36), (0.0, 3.68, 0.10), 39, 0),
    (48.00, (0.10, 6.80, 2.10), (-0.10, 12.0, 0.8), 52, 0),
    (48.21, (-0.10, 22.0, 3.10), (-0.45, 26.6, 1.0), 60, 0),
    (48.35, (-0.12, 27.4, 3.90), (-0.50, 27.6, 0.4), 60, 0),
    (48.48, (-0.05, 25.5, 4.30), (-0.52, 20.0, 2.3), 58, 0),
    (48.63, (0.70, 11.5, 3.50), (-0.50, 4.5, 2.7), 56, 0),
    (48.74, (1.25, 2.95, 3.35), (-0.50, 1.36, 2.75), 48, 0),
    (48.92, (1.32, 2.55, 3.40), (-0.50, 1.62, 2.80), 46, 0),
    (49.12, (1.45, 2.05, 3.30), (-0.68, 2.25, 3.30), 48, 0),
    (49.52, (1.50, 1.65, 4.50), (-0.55, 3.10, 2.40), 56, -2),
    (49.95, (0.62, 1.75, 6.00), (-0.10, 4.75, 0.0), 62, -2),
    (50.60, (0.55, 1.85, 6.10), (-0.10, 5.10, 0.0), 62, -2),
])
SHOTS.append(Shot("night", 41.0, CAM6, light=((0.62, 0.62, 0.48), 0, 0), shadow=((0, 0, 0), 46), sd=0.075, fast=((42.4, 43.6), (45.6, 46.4), (48.8, 49.2)), rush=((47.85, 48.80),)))
ACTS["night"] = scene_night


# ---------- 7. the sky breaks ----------
BOLTS = (50.05, 50.72, 51.95, 53.25, 54.62, 55.62, 56.5)
RUN_T0, RUN_V = 51.55, 7.6
RUNNERS = []
_r7 = np.random.default_rng(33)
for _i in range(46):
    _row = _i // 5
    RUNNERS.append(dict(j=(_i * 7 + 3) % cw.N, x=1.6 + 1.9 * _row + _r7.uniform(-0.6, 0.6) - (7.0 if _i % 5 in (0, 4) and _row < 4 else 0), z=(-4.4, -1.95, 0.0, 1.95, 4.4)[_i % 5] + _r7.uniform(-0.3, 0.3), u=_r7.uniform(0, 1), s=_r7.uniform(0.94, 1.05)))
RUNNERS = [c for c in RUNNERS if not (abs(c["z"] - 0.1) < 1.4 and c["x"] < 2.6) and not (abs(c["z"] + 1.5) < 1.0 and 2.4 < c["x"] < 4.4)]


def ran(t):
    """How far the crowd has run toward the hill."""
    a = max(0.0, t - RUN_T0)
    return RUN_V * (a - 0.35 * (1 - exp(-a / 0.35)))


def runner(m, k, slot, p, t, u0, face, v=RUN_V, hands=None, low=False, **a):
    cyc = cw.STRIDE * k.s
    u = (u0 + ran(t) / cyc) % 1
    args = cw.run_args(k.s, u, lean=a.pop("lean", 0.30), arms=hands is None)
    R = rot(-pi / 2)
    args["feet"] = [(np.asarray(p) + R @ f[0], -pi / 2 + f[1], f[2]) for f in args["feet"]]
    args["hands"] = [(np.asarray(p) + R @ h[0], None, h[2]) for h in args["hands"]] if hands is None else hands(u, np.asarray(p), R)
    args.update(a)
    return person(m, k, p, -pi / 2, face=face, slot=slot, low=low, **args), u


def scene_storm(m, L_, t, eye):
    b = min(1.0, flashes(t, BOLTS)) + 3.0 * exp(-max(0.0, t - 50.0667) / 0.028)  # the first one is blinding
    veil = ease(56.72, 57.14, t)
    m.uniforms.update(STORM, bolt=0.75 * b, soft=0.5, veil=veil, veilColor=tuple(lerp(V(0.22, 0.26, 0.31), V(0.80, 0.72, 0.68), ease(56.8, 57.2, t))), veilRange=(lerp(12, 0.05, veil), lerp(40, 0.6, veil)))
    X = -6.5 - ran(t)
    g = lambda x, z: pl.ground(x, z)
    for i, a in enumerate(BOLTS):
        if a <= t < a + 0.20:
            aa, bb = (  # each one stands in the piece of sky the lens sees at that moment
                (V(9, 162, -80), V(20, 97, -114)), (V(34, 142, -107), V(14, 90, -124)), (V(-120, 150, 40), V(-150, 30, 20)), (V(141, 58, -19), V(127, 14, -31)),
                (V(102, 108, -22), V(112, 36, -33)), (V(108, 80, -22), V(112, 24, -10)), (V(114, 32, -30), V(109, 7, -19)))[i]
            lightning(m, aa, bb, i + 3, 0.42 if i else 0.75)
    rain(m, eye, t, 1.0)
    splashes(m, eye, t, 1.0, g, n=170, span=24)
    first = t < 52.0
    # the hero and his bearer
    carried = ease(51.62, 52.1, t)
    go = X - 1.4
    shout_ = feel(t, [(-9, "grin", dict(open=0.75, mw=0.066)), (51.15, "shout"), (52.3, "shout"), (53.6, "fear", dict(open=0.6)), (54.7, "sour", dict(lid=1.0)), (55.5, "sour", dict(lid=0.80, gx=0.0)), (56.1, "calm", dict(lid=0.70, smile=-0.35)), (56.45, "smug", dict(lid=0.75, smirk=0.6))], fade=0.12, blinks=(55.55, 56.05))
    start = len(m.v)
    P0, R0 = V(0, PY + 2.45, 0.78), frame((0, 0.5, -0.86))
    P1, R1 = V(0, 2.02, 0.74), frame((0, 0.75, -0.66))
    if t < 52.05:
        arm = ease(50.0, 50.3, t) * (1 - ease(51.1, 51.35, t))
        pt = ease(51.15, 51.45, t)
        c = lerp(P0, V(0, 4.50, 0.58), arm)
        c = lerp(c, V(-0.62, 4.02, 0.80), pt)
        Rh = frame(lerp(lerp(V(0, 0.5, -0.86), V(0, 0.1, -1), arm), V(0.75, 0.0, -0.66), pt))
        hero(m, t, V(0, PY, 0), c, Rh, shout_, head=(lerp(0, -0.65, pt), 0.30 * arm + 0.05, 0.05 * sin(t * 11)))
        ph.phone(m, c, Rh, ph.OFF, glow=0.0)
        pl.the_stake(m)
        hp = V(-1.35, step_y(3.9), 3.9)
        person(m, HEADSMAN, hp, pi - 0.3, lean=-0.12, hands=((hp + V(0.55, 1.7, -0.3), None, dict(curl=0.8, c="#4a3526")), (hp + V(-0.62, 1.75, -0.25), None, dict(curl=0.8, c="#4a3526"))), face=feel(t, [(-9, "awe", dict(gy=1.0)), (51.3, "shock", dict(gy=0.4))]), slot=1, head=(0.1, lerp(0.55, 0.15, ease(51.1, 51.4, t)), 0))
    else:
        u = (0.15 + ran(t) / (cw.STRIDE * HEADSMAN.s)) % 1
        bob = 0.13 * abs(sin(2 * pi * u))
        bp = V(go + 0.10, 0, 0.74)
        gy = float(g(bp[0], bp[2]))
        bp[1] = gy
        lean = 0.17 + 0.035 * sin(4 * pi * u)
        side = 0.055 * sin(2 * pi * u)
        T = rot(-pi / 2) @ tilt(lean) @ roll(side)
        foot = V(go - 0.62, gy + 1.30 + bob, 0.1)
        hero(m, t, V(0, 0, 0), P1, R1, shout_, head=(0.10 * sin(2 * pi * u), 0.12 - 0.05 * sin(4 * pi * u + 1), 0.09 * sin(2 * pi * u)))
        ph.phone(m, P1, R1, ph.OFF, glow=0.0)
        pl.the_stake(m, V(0, 0, -0.34), eye3, top=4.0, bottom=-0.55)
        moved(m, start, T, foot)
        pole = lambda y: foot + T @ V(0, y, -0.34)

        def hug(uu, p, R):
            d = T[:, 1]
            return ((pole(-0.40) + V(-0.05, 0, 0.10), grip(d, V(-1, 0, 0.2)), dict(curl=0.95, c="#4a3526")), (pole(0.95) + V(-0.34, 0, 0.0), grip(-d, V(-1, 0, 0.5)), dict(curl=0.95, c="#4a3526")))

        runner(m, HEADSMAN, 1, bp, t, 0.15, feel(t, [(-9, "fear", dict(lid=1.0)), (54.7, "shock", dict(lid=1.35)), (55.2, "shock", dict(lid=1.35, gx=-0.9)), (55.8, "dread")], blinks=(55.12, 55.9)), hands=hug, lean=0.06, head=(0.05, 0.12, -0.10))
    if t > 51.5:
        def crown_hold(uu, p, R):
            a = 0.10 * sin(4 * pi * uu)
            return ((p + R @ V(-0.30, 3.42 + a, 0.30), rot(-pi / 2) @ rot(0.5) @ tilt(0.5), dict(curl=0.55)), (p + R @ V(0.42, 1.85, 0.22 + 0.5 * cos(2 * pi * uu)), None, dict(curl=0.9)))

        kp = V(X - 3.1, 0, -2.6)
        kp[1] = float(g(kp[0], kp[2]))
        runner(m, KING, 2, kp, t, 0.4, feel(t, [(-9, "shock"), (53.2, "puff"), (55, "fear")]), hands=crown_hold, sway=-1.0)
        np7 = V(X - 2.4, 0, 2.7)
        np7[1] = float(g(np7[0], np7[2]))
        runner(m, KNIGHT, 3, np7, t, 0.75, feel(t, [(-9, "fear"), (54, "puff")]))
        mp = V(X + 3.4, 0, -1.5)
        mp[1] = float(g(mp[0], mp[2]))

        def book(uu, p, R):
            a = 0.10 * sin(4 * pi * uu)
            return ((p + R @ V(-0.30, 3.12 + a, 0.10), rot(-pi / 2) @ tilt(1.2), dict(curl=0.3)), (p + R @ V(0.30, 3.12 + a, 0.10), rot(-pi / 2) @ tilt(1.2), dict(curl=0.3)))

        J, uu = runner(m, MONK, 4, mp, t, 0.2, feel(t, [(-9, "fear")]), hands=book, low=True)
        m.box(mp + V(0, 3.24 + 0.10 * sin(4 * pi * uu), 0) + V(-0.10, 0, 0), (0.62, 0.07, 0.80), WOOD, C("#5b2f24"))
    cw.faces(m, lambda j, t: feel(t + 0.05 * j, [(-9, "awe", dict(gy=0.8)), (50.4, ("fear", "shock", "fear")[j % 3]), (52, ("shout", "fear", "puff", "shock")[j % 4])]), t)
    if t < 51.55:
        storm_crowd(m, t)
    else:
        for c in RUNNERS:
            x = X + c["x"] + 0.25 * sin(t * 1.7 + 9 * c["u"])
            B.run(m, c["j"], c["u"] + ran(t) / (cw.STRIDE * c["s"]), p=V(x, float(g(x, c["z"])), c["z"]), yaw=-pi / 2 + 0.05 * sin(t * 2 + c["u"] * 9), s=c["s"])
        # the river comes after them
        wave(m, max(-3.0, X + 34 - 0.6 * ran(t)) + 0.0, 7.5, t, back=60, width=26, axis=V(1, 0, 0), base=-0.6)
    L_.add(V(0, 3.4, 1.7) if t < 52.05 else V(go - 2.6, 5.0, 0.4), 7.0, (0.80, 0.90, 1.10), 0.62)
    if t < 52:
        L_.add(V(-1.0, 3.2, 5.2), 6.0, (0.80, 0.90, 1.10), 0.35)
    else:
        L_.add(V(go - 3.4, 2.6, 0.2), 6.5, (0.80, 0.90, 1.10), 0.45)
        for e in (-1, 1):
            L_.add(V(go + 3.5, 5.5, 3.0 * e), 9.0, (0.75, 0.88, 1.10), 0.75)
        L_.add(V(go - 1.5, 4.3, 2.1), 3.6, (0.80, 0.92, 1.15), 0.95)


def storm_crowd(m, t):
    for c in TOWNSFOLK:
        k = c["k"]
        w = 1 - ease(50.3 + 0.12 * (k % 3), 50.7 + 0.12 * (k % 3), t)
        turn_ = ease(51.05 + 0.1 * (k % 2), 51.5 + 0.1 * (k % 2), t)
        B.put(m, c["j"], "recoil", "up", w, p=c["p"] * 0.90 + V(-1.6 * turn_ * ease(51.2, 51.6, t), 0.05 * abs(sin(t * 9 + k)) * (1 - w), 0), yaw=lerp(c["yaw"], -pi / 2 if c["yaw"] < 0 or c["yaw"] < pi / 2 else 1.5 * pi, turn_), s=c["s"])


def carried(t):
    """The prophet's head while the executioner carries him, stake and all."""
    go = -7.9 - ran(t)
    u = (0.15 + ran(t) / (cw.STRIDE * HEADSMAN.s)) % 1
    T = rot(-pi / 2) @ tilt(0.17)
    return V(go - 0.62, float(pl.ground(go, 0.1)) + 1.30 + 0.085, 0.1) + T @ V(0, 2.86, 0.08), eye3


def front(t):
    """The place in front of the running crowd."""
    x = -6.5 - ran(t)
    return V(x, float(pl.ground(x - 3, 0)), 0), eye3


CAM7 = fly([
    (49.60, (0.60, 1.78, 6.02), (-0.10, 4.90, 0.0), 62, -2),
    (50.05, (0.56, 1.84, 6.08), (-0.10, 5.10, 0.0), 62, -2),
    (50.75, (0.35, 2.60, 4.90), (-0.05, 4.55, 0.0), 58, -1),
    (51.22, (0.28, 3.62, 2.95), (-0.04, 3.92, 0.1), 50, 1),
    (51.75, (0.62, 3.95, 2.75), (-0.32, 3.82, 0.1), 50, 2),
    (52.20, (-3.0, 6.4, 3.2), (-11.0, 3.0, 0.2), 60, 3),
    (52.52, (-4.6, 6.9, 2.0), (-20.0, 6.2, 0.0), 62, 0, front),
    (52.80, (-8.4, 6.3, 3.0), (-9.8, 4.0, -2.4), 61, -3, front),
    (53.10, (-9.8, 4.9, 2.9), (-5.4, 2.6, -0.1), 59, -4, front),
    (53.60, (-9.8, 3.6, 0.9), (-1.0, 2.5, -0.1), 56, -2, front),
    (54.45, (-8.6, 2.3, -0.5), (-1.4, 2.9, 0.0), 54, 0, front),
    (54.98, (-3.05, -1.35, 0.90), (0.0, -0.66, 0.36), 52, 1, carried),
    (55.38, (-2.70, -1.05, 0.95), (0.0, -0.58, 0.34), 50, 1, carried),
    (55.80, (-2.60, -0.25, 0.75), (0.0, -0.32, 0.0), 46, 2, carried),
    (56.42, (-2.05, 0.05, 0.25), (0.0, -0.16, 0.0), 42, 0, carried),
    (56.80, (-4.5, 4.2, 0.4), (0.0, 1.4, 0.0), 54, -2, carried),
    (57.20, (-12.0, 26.0, 1.0), (4.0, 22.0, -4.0), 60, 0, front),
    (57.60, (-14.0, 34.0, 1.0), (6.0, 30.0, -4.0), 60, 0, front),
])
SHOTS.append(Shot("storm", 50.0667, CAM7, light=((0.20, 0.90, 0.35), 0, 0), shadow=((-20, 0, 0), 60), sd=0.075, fast=((51.9, 53.6), (56.5, 57.2))))
ACTS["storm"] = scene_storm


# ---------- 8. morning ----------
CAMP = V(-110.0, 0, -4.0)
CAMP[1] = float(pl.ground(CAMP[0], CAMP[2]))
SEA = 13.0
FOLK8 = []
_r8 = np.random.default_rng(17)
for _i in range(46):
    for _ in range(60):
        _a, _d = _r8.uniform(0, 2 * pi), _r8.uniform(2.9, 9.5)
        _p = CAMP + V(_d * sin(_a), 0, _d * cos(_a))
        if all(np.hypot(*(_p - c["p"])[[0, 2]]) > 1.35 for c in FOLK8) and not (-0.2 < (_p - CAMP)[0] < 6.5 and -2.6 < (_p - CAMP)[2] < 2.2):
            break
    _p[1] = float(pl.ground(_p[0], _p[2]))
    FOLK8.append(dict(j=(_i * 7 + 2) % cw.N, p=_p, yaw=atan2(*(CAMP - _p)[[0, 2]]) + _r8.uniform(-0.3, 0.3), pose="warm" if _d < 4.3 else ("idle", "kneel", "warm", "idle")[_i % 4], k=_r8.uniform(0, 6), s=_r8.uniform(0.95, 1.05)))
SEAT8 = CAMP + V(2.55, 0, -0.35)
SEAT8[1] = float(pl.ground(SEAT8[0], SEAT8[2]))
YAW8 = 1.15  # he looks past the fire toward the water
A8 = rot(YAW8)
P8 = Track((56, (0.0, 1.95, 0.78, 0, 0.62, -0.78)), (62.4, (0.0, 1.95, 0.78, 0, 0.62, -0.78)), (63.2, (0.0, 2.12, 0.80, 0, 0.42, -0.90)), (67, (0.0, 2.12, 0.80, 0, 0.42, -0.90)))


KP8 = SEAT8 + A8 @ V(1.28, 0, 1.55)
KP8[1] = float(pl.ground(KP8[0], KP8[2]))


def pose8(t):
    a = P8(t)
    z = unit(A8 @ a[3:])
    x = unit(np.cross(up, z))
    return SEAT8 + A8 @ a[:3], np.column_stack((x, np.cross(z, x), z))


def at8(t):
    return pose8(t)


def scene_dawn(m, L_, t, eye):
    v = 1 - ease(57.25, 58.0, t)
    dark = ease(65.2, 65.6, t)
    m.uniforms.update(DAWN, veil=v, veilColor=(0.86, 0.76, 0.70), veilRange=(lerp(30, 0.05, v), lerp(120, 0.6, v)), dim=dark, soft=0.7)
    q = np.array([[(x, SEA + 0.05 * sin(x * 0.3 + t * 1.4) * cos(z * 0.23 - t), z) for x in np.linspace(-150, 330, 81)] for z in np.linspace(260, -260, 81)])
    m.add(q, WATER, C("#56707a"), closed=False)
    pl.crow(m, pl.SPIRE + V(0.85, 0.05, 0), -pi / 2 + 0.6 * sin(t * 0.9), t, look_=0.5 * sin(t * 1.3))
    for i, (x, z, w) in enumerate(((-30, 8, 0.4), (-52, -22, 1.2), (-18, 26, 2.0), (16, 6, 0.9))):  # what floats
        p = V(x + 0.6 * t % 7, SEA - 0.1 + 0.06 * sin(t * 2 + i), z)
        if i == 1:
            boat(m, p, w, 0.03 * sin(t * 2))
        else:
            m.shape(p, np.array([0.02, 0.5, 0.62, 0.62, 0.5, 0.02]), np.array([0, 0.0, 0.5, 1.1, 1.6, 1.6]) - 0.8, WOOD, C("#6f5038"), rot(w) @ tilt(pi / 2 - 0.1), 15)
    # the fire they saved from the pyre
    f = CAMP + V(0.0, 0, 0)
    for i in range(7):
        a = i * 2 * pi / 7
        _tube(m, [f + V(0.75 * sin(a), 0.08, 0.75 * cos(a)), f + V(0.08 * sin(a), 0.55, 0.08 * cos(a))], [0.085, 0.07], WOOD, C("#5a4030"), n=7)
    flame(m, f + V(0, 0.55, 0), 0.62, t, 0.3, sparks=9, smoke=0.35)
    L_.add(f + V(0, 1.5, 0), 11, FIRE, 1.15 * flicker(t, 1))
    asks = ease(60.7, 61.1, t)
    for c in FOLK8:
        turn_ = asks * (0.9 if np.linalg.norm(c["p"] - SEAT8) < 8 else 0)
        want = atan2(*(SEAT8 - c["p"])[[0, 2]])
        dy = (want - c["yaw"] + pi) % (2 * pi) - pi
        B.put(m, c["j"], c["pose"], p=c["p"] + V(0, 0.012 * sin(t * 2 + c["k"]), 0), yaw=c["yaw"] + dy * turn_ + 0.04 * sin(t + c["k"]), s=c["s"])
    cw.faces(m, lambda j, t: feel(t, [(-9, ("tired", "calm", "peace")[j % 3]), (60.9 + 0.05 * j, "hope"), (63.3, "awe", dict(open=0.12))], blinks=(58.7 + 0.21 * j, 61.4 + 0.17 * j, 64.0)), t)
    # the hero, free
    P, R = pose8(t)
    hp = SEAT8
    press = ease(63.75, 63.9, t) * (1 - ease(64.15, 64.3, t)) + ease(64.75, 64.9, t)
    fc = feel(t, [(-9, "tired", dict(gx=0.3)), (60.9, "calm", dict(gx=0.8)), (61.6, "calm", dict(gx=0.8, bi=0.02)), (62.75, "sour", dict(smile=-0.4)), (63.3, "dread", dict(gy=-0.7)), (64.3, "hope", dict(gy=-0.7))], blinks=(60.3, 62.0, 62.95))
    feet = [(hp + A8 @ V(0.26 * e, 0, 0.72 + 0.12 * e), YAW8 + 0.2 * e) for e in (-1, 1)]
    for x in feet:
        x[0][1] = float(pl.ground(x[0][0], x[0][2]))
    tips = [(0.0885, 0.050, lerp(0.022, 0.006, press)), (-0.074, -0.105, 0.028)]
    J = person(m, HERO_WET, hp, YAW8, lean=0.20, sit=0.92, feet=feet, hands=hold(P, R, tips), elbows=(A8 @ V(-0.75, -1.0, -0.15), A8 @ V(0.75, -1.0, -0.15)), head=(0.45 * asks * (1 - ease(62.6, 63.0, t)), lerp(-0.12, -0.30, ease(62.7, 63.2, t)), 0.02), face=fc, slot=0, headless=np.linalg.norm(eye - (hp + V(0, 2.4, 0) + A8 @ V(0, 0, 0.35))) < 0.42)
    m.ball(hp + V(0, 0.36, -0.1), V(0.85, 0.38, 0.38), WOOD, C("#5d4330"), A8, 19, 11)
    ph.phone(m, P, R, ph.OFF, glow=0.0)
    L_.add(P + R @ V(-1.1, 0.8, 0.3), 2.4, (0.95, 0.85, 0.75), 0.35)
    L_.add(KP8 - A8 @ V(1.0, 0, 1.0) + up * 3.0, 5.0, (1.0, 0.74, 0.46), 1.05)
    # the king asks, on his knees
    kp = KP8
    ky = atan2(*(hp - kp)[[0, 2]])
    KA = rot(ky)
    drop = lerp(0.0, 0.72, ease(60.25, 60.75, t))
    fk = [(kp + KA @ V(-0.18, 0, 0.40), ky), (kp + KA @ V(0.20, 0.03, lerp(0.0, -0.75, drop / 0.72)), ky, 0.95 * drop / 0.72)]
    talk = sum(max(0, 1 - abs(t - a) / 0.09) for a in (60.95, 61.2, 61.75, 62.0, 62.2, 62.45, 62.6))
    fck = feel(t, [(-9, "tired"), (60.7, "hope")], blinks=(60.55, 61.55, 62.8))
    fck["open"] += 0.35 * talk
    person(m, KING_WET, kp, ky, lean=0.14, drop=drop, feet=fk, hands=((kp + KA @ V(-0.16, 2.10 - drop, 0.62), tilt(0.2), dict(curl=0.15)), (kp + KA @ V(0.16, 2.10 - drop, 0.62), tilt(0.2), dict(curl=0.15))), face=fck, slot=2, head=(0.0, 0.26, 0.05))
    hx = hp + A8 @ V(-1.75, 0, -0.75)
    hx[1] = float(pl.ground(hx[0], hx[2]))
    hy = atan2(*(P - hx)[[0, 2]])
    HA = rot(hy)
    person(m, HEADSMAN, hx, hy, lean=0.16, hands=((hx + HA @ V(-0.3, 2.3, 0.62), None, dict(curl=0.5, c="#4a3526")), (hx + HA @ V(0.3, 2.25, 0.66), None, dict(curl=0.5, c="#4a3526"))), face=feel(t, [(-9, "tired"), (61, "hope"), (63.4, "awe", dict(open=0))], blinks=(59.9, 62.3)), slot=1, head=(0, -0.22, 0.08))
    nx = hp + A8 @ V(-2.45, 0, 0.95)
    nx[1] = float(pl.ground(nx[0], nx[2]))
    ny = atan2(*(P - nx)[[0, 2]])
    person(m, KNIGHT, nx, ny, lean=0.14, face=feel(t, [(-9, "tired"), (61, "hope"), (63.4, "awe", dict(open=0.1))], blinks=(61.9,)), slot=3, head=(0, -0.20, -0.06))
    mx = CAMP + V(1.2, 0, 3.1)
    mx[1] = float(pl.ground(mx[0], mx[2]))
    monk_writes(m, t, mx, 2.5, leaf="later")


HERO_WET = _copy(HERO)
HERO_WET.cloak = ("#6a5340", 1.45, "#564332")
HERO_WET.hair = dict(HERO.hair, thick=0.026, quiff=0, tufts=17)
HERO_WET.dirt = 0.8
KING_WET = _copy(KING)
KING_WET.dirt = 0.8
KING_WET.cloak = ("#6e1d24", 2.0, "#b3a78f", "#c4b9a2")
c_ = lambda x, y, z: tuple(CAMP + V(x, y, z))
seat8 = lambda x, y, z: tuple(SEAT8 + A8 @ V(x, y, z))
orbit8 = lambda deg, r, y: seat8(0.5 + r * sin(np.radians(deg)), y, 0.7 + r * cos(np.radians(deg)))  # round the prophet and the king
CAM8 = fly([
    (56.60, (-22.0, 71.0, -44.0), (-8.0, 60.0, -30.0), 58, 0),
    (57.25, (-19.5, 68.0, -41.0), (-8.6, 61.5, -30.5), 58, 0),
    (57.95, (-26.0, 57.0, -36.0), (-2.0, 26.0, -10.0), 62, 1),
    (58.50, (-46.0, 44.0, -27.5), (-14.0, 15.0, 2.0), 62, 0),
    (58.80, (-60.0, 39.0, -23.0), (-61.0, 21.0, 2.0), 61, -2),
    (59.12, (-82.0, 33.0, -15.0), (-105.0, 22.8, -4.0), 60, -3),
    (59.52, c_(10.5, 5.6, -4.9), c_(0.6, 0.9, 0.3), 56, -1),
    (59.95, orbit8(66, 4.9, 4.3), orbit8(0, 0, 1.7), 54, 1),
    (60.24, orbit8(108, 3.8, 4.2), orbit8(0, 0, 1.8), 54, 2),
    (60.50, orbit8(152, 3.0, 4.1), orbit8(20, 0.5, 1.8), 54, 1),
    (60.76, orbit8(183, 2.2, 3.4), tuple(KP8 + V(0, 1.78, 0)), 52, 0),
    (61.00, seat8(0.04, 2.88, -0.80), tuple(KP8 + V(0, 1.82, 0)), 50, 0),
    (61.28, seat8(0.40, 2.70, -0.02), tuple(KP8 + V(0, 1.86, 0)), 48, 0),
    (61.68, seat8(0.24, 2.62, 0.46), tuple(KP8 + V(0, 1.90, 0)), 46, 0),
    (61.98, seat8(0.02, 2.60, 1.08), seat8(1.50, 2.10, 1.00), 48, 1),
    (62.24, seat8(0.22, 2.56, 1.72), seat8(0.80, 2.12, 0.30), 48, 2),
    (62.54, seat8(0.74, 2.46, 2.05), seat8(0.0, 2.06, 0.35), 46, 1),
    (63.05, tuple(SEAT8 + A8 @ V(0.12, 2.50, 1.95)), tuple(SEAT8 + A8 @ V(0.0, 2.04, 0.35)), 46, 0),
    (63.55, tuple(SEAT8 + A8 @ V(-0.72, 2.95, 0.62)), tuple(SEAT8 + A8 @ V(0.0, 2.10, 0.80)), 46, -2),
    (64.05, (-0.08, 0.10, 0.62), (0, 0.02, -0.4), 46, 0, at8),
    (64.95, (0.00, 0.03, 0.46), (0, 0.01, 0), 46, 0, at8),
    (65.65, (0.00, 0.00, full(50) * 0.98), (0, 0, 0), 50, 0, at8),
    (66.30, (0.00, 0.00, full(50) * 0.8), (0, 0, 0), 50, 0, at8),
])
SHOTS.append(Shot("dawn", 57.2, CAM8, light=((0.80, 0.21, 0.42), 0, 0), shadow=(tuple(CAMP), 40), sd=0.075, fast=((58.6, 59.6), (63.2, 63.8))))
ACTS["dawn"] = scene_dawn


# ---------- 9. and again ----------
def scene_again(m, L_, t, eye):
    scene_hook(m, L_, t - L, eye)
    m.uniforms.update(dim=1 - ease(65.72, 65.82, t))


CAM9 = [(t, *CAM1_AT(t - L)) for t in np.arange(65.0, 67.2, 1 / 40)]
SHOTS.append(Shot("again", 65.7, CAM9, light=SUN, shadow=((0, 0, 0), 46), sd=0.075))
ACTS["again"] = scene_again


def animate(m, t):
    L_ = Lamps()
    m.uniforms.update(beamAt=(0, 0, 0, 0))
    m.table = np.zeros((32, 32, 4), "f4")
    cw.faces(m, lambda j, t: feel(t + 0.13 * j, [(-9, ("rage", "shout", "rage", "grim", "shout", "rage", "shout", "fear", "shout", "grim")[j])], blinks=((j * 0.77) % 3 + 0.5, (j * 0.77) % 3 + 3.6)), t)
    ACTS[m.shot](m, L_, t, m.eye)
    L_.send(m)


def window(t, name):
    if name == "hook" and t > 7.0:
        return "hall"
    if name == "hall" and t > 14.9 or name == "pyre" and t < 19.95 + OPENS:
        return "park"
    if name == "pyre" and t >= 38.02:
        return "flood"
    return None


g = lambda n: (here / f"glsl/{n}.glsl").read_text(encoding="utf-8")
titles.check(WORDS)
scene = Scene(length=L, shots=SHOTS, world=pl.world, animate=animate, pages=ph.pages(), window=window, captions=titles.draw,
              glsl=dict(kinds=(120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 132, 133, 134, 135, 136, 160, 161, 162, 164, 165), scene=g("scene"), surface=g("surface"), finish=g("finish"), spray_vert=g("spray_vert"), spray=g("spray")))
