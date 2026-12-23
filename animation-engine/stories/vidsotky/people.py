"""Grown-up people of a living woodcut: sculpted heads, real hands, cloth. All designs are original to this story."""
from functools import lru_cache
from math import cos, pi, sin
from types import SimpleNamespace as NS

import numpy as np
from scipy.interpolate import PchipInterpolator

from engine.characters import _loft, _slab, _tube, two_bone
from engine.core import V, align, ease, eye3, lathe, lerp, normals, roll, rot, roundmesh, sat, tilt, unit, up

CLOTH, FACE, HAIR, STEEL, WOOD, PLASTER, ROOF, STONE, GROUND, STRAW = range(120, 130)
GLASS, ASPHALT, PAINT, SIGN, GRASS = 132, 133, 134, 135, 136
LIGHT, PAGE, PORTAL, WATER = 160, 161, 162, 164


@lru_cache(None)
def C(c):
    r, g, b = (int(c[i : i + 2], 16) for i in (1, 3, 5))
    return float((r << 16) + (g << 8) + (min(b, 0xFC) & 0xFE))


def rgb(c):
    return [int(c[i : i + 2], 16) / 255 for i in (1, 3, 5)]


def bump(x, sx, y, sy):
    return np.exp(-((x / sx) ** 2) - (y / sy) ** 2)


# ---------- the head ----------
YS = [-0.250, -0.243, -0.215, -0.170, -0.120, -0.060, 0.000, 0.060, 0.120, 0.180, 0.225, 0.255, 0.270]
HALF = [0, 0.052, 0.094, 0.126, 0.149, 0.166, 0.176, 0.181, 0.180, 0.161, 0.126, 0.076, 0]
FRONT = [0, 0.118, 0.163, 0.172, 0.172, 0.176, 0.176, 0.185, 0.184, 0.162, 0.121, 0.070, 0]
BACK = [0, 0.030, 0.060, 0.085, 0.115, 0.150, 0.180, 0.205, 0.212, 0.196, 0.160, 0.100, 0]
NOSE = PchipInterpolator([-0.096, -0.082, -0.066, -0.040, 0.0, 0.040, 0.075], [0, 0.046, 0.060, 0.048, 0.030, 0.013, 0.001])
half, front, back = (PchipInterpolator(YS, a) for a in (HALF, FRONT, BACK))


def head_point(a, y, w=1.0, jaw=1.0):
    """The bare skull at angle a (0 = nose) and height y."""
    a, y = np.broadcast_arrays(a, y)
    j = lerp(1.0, jaw, np.clip((-0.02 - y) / 0.12, 0, 1))
    c = np.cos(a)
    return np.stack((half(y) * w * j * np.sin(a), y * 1.0, np.where(c > 0, front(y), back(y)) * c), -1)


@lru_cache(None)
def head_form(w=1.0, jaw=1.0, nose=1.0, n=57, m=43):
    s = np.linspace(-pi, pi, n)
    a = (s - 0.40 * np.sin(s))[None]
    y = (-0.25 + 0.52 * (0.5 - 0.5 * np.cos(pi * np.linspace(0, 1, m))))[:, None]
    p = head_point(a, y, w, jaw)
    x, z = np.abs(p[..., 0]), p[..., 2]
    f = np.clip(z / 0.09, 0, 1)
    d = -0.018 * bump(x - 0.080, 0.036, y - 0.030, 0.026) + 0.011 * bump(x, 0.11, y - 0.080, 0.018)
    d += 0.011 * bump(x, 0.050, y + 0.146, 0.030) + 0.014 * bump(x, 0.042, y + 0.222, 0.026)
    ridge = np.clip(NOSE(np.clip(y, -0.096, 0.075)), 0, None) * ((y > -0.096) & (y < 0.075))
    d += nose * ridge * np.exp(-((x / np.interp(y, [-0.09, -0.06, 0.06], [0.026, 0.022, 0.013])) ** 2))
    d += nose * 0.014 * bump(x - 0.024, 0.012, y + 0.073, 0.013)
    p[..., 2] += f * d
    p[..., 0] *= 1 + 0.055 * f * bump(x - 0.120, 0.045, y + 0.035, 0.034) - 0.05 * bump(x - 0.13, 0.05, y + 0.105, 0.032)
    return p, normals(p)


def put(m, at, H, p, k, c, n=None, q=None, closed=True):
    m.add(p @ H.T + at, k, c, None if n is None else n @ H.T, p if q is None else q, closed)


def hair(m, at, H, look, low=False):
    """A cap of hair on the skull; `top` leaves a tonsure."""
    h = look.hair
    if not h:
        return
    n, r = (29, 7) if low else (53, 13)
    a = np.linspace(-pi, pi, n)[None]
    b = np.abs(a)
    line = np.interp(b, [0, 0.55, 0.95, 1.25, 1.62, 1.95, pi], h.get("line", [0.178, 0.170, 0.120, 0.045, -0.030, -0.085, -0.130]))
    s = np.linspace(0, 1, r)[:, None]
    y = lerp(line, h.get("top", 0.268), s**0.85)
    p = head_point(a, y, look.w, 1.0)
    seed = h.get("seed", 0)
    tuft = 0.5 + 0.5 * np.sin(a * h.get("tufts", 9) + 5 * s + seed) * np.sin(a * 5.3 + 11 * s + seed * 2)
    thick = h.get("thick", 0.030) * np.sin(np.clip(s * 1.9, 0, 1) * pi / 2) ** 0.6 * (0.62 + 0.7 * tuft)
    if h.get("top", 0.268) < 0.25:
        thick = thick * np.clip((1 - s) * 5, 0, 1)
    d = unit(p + V(0, 0.06, 0.02))
    p = p + d * (thick + 0.004)[..., None]
    p[..., 1] += h.get("up", 0.0) * np.clip(np.cos(a), 0, 1) * s * (0.4 + tuft)
    put(m, at, H, p, HAIR, C(h["c"]))
    if h.get("quiff") and not low:
        for i, x in enumerate(np.linspace(-0.105, 0.105, 7)):
            z = 0.150 - 5 * x * x
            q = np.array([[x, 0.190, z - 0.02], [x * 1.12 + 0.015, 0.232 + 0.012 * sin(i * 2.3), z + 0.028], [x * 1.2 + 0.045, 0.222 + 0.016 * sin(i * 4.1), z + 0.055 + 0.012 * sin(i * 3.1)]])
            _tube(m, q @ H.T + at, [0.032, 0.026, 0.006], HAIR, C(h["c"]), n=9, flat=0.6, uv=None)


def beard(m, at, H, look, jaw_open=0.0, low=False):
    b = look.beard
    if not b:
        return
    n, r = (21, 6) if low else (41, 11)
    a = np.linspace(-1.55, 1.55, n)[None]
    x = np.abs(a)
    hi = np.interp(x, [0, 0.30, 0.52, 0.80, 1.15, 1.55], [-0.182, -0.176, -0.118, -0.075, -0.045, 0.015])
    s = np.linspace(0, 1, r)[:, None]
    y = np.maximum(lerp(hi, -0.246, np.clip(s * 1.35, 0, 1)), -0.246)
    p = head_point(a, y, look.w, look.jaw)
    long, t = b.get("long", 0.05), b.get("thick", 0.028)
    d = unit(p * V(1, 0.35, 1) + V(0, 0, 0.02))
    wave = 0.5 + 0.5 * np.sin(a * 13 + 4 * s) * np.sin(a * 7 + 9 * s)
    p = p + d * (t * np.sin(np.clip(s * 2.2, 0.05, 1) * pi / 2) * (0.75 + 0.5 * wave))[..., None]
    drop = np.clip((s - 0.55) / 0.45, 0, 1) ** 1.3 * long * (0.35 + 0.65 * np.cos(np.clip(a, -1.45, 1.45)) ** 0.7) * (0.86 + 0.28 * wave)
    p[..., 1] -= drop + jaw_open * 0.055 * np.clip(np.cos(a), 0, 1) * s**0.3
    p[..., 0] *= 1 - 0.45 * np.clip((s - 0.6) / 0.4, 0, 1) * min(1, long / 0.12)
    p[..., 2] += 0.02 * s
    put(m, at, H, p, HAIR, C(b["c"]), closed=False)
    q = p.copy()
    q[..., 2] -= 0.045
    q[..., 0] *= 0.94
    put(m, at, H, q[::-1], HAIR, C(b["c"]), closed=False)
    if b.get("lip", 1) and not low:
        for e in (-1, 1):
            q = np.array([[0.004 * e, -0.104, 0.196], [0.030 * e, -0.110, 0.196], [0.060 * e, -0.128, 0.176], [0.082 * e, -0.156, 0.146]])
            _tube(m, q @ H.T + at, [0.012, 0.017, 0.013, 0.004], HAIR, C(b["c"]), n=9)


def face_row(look, e):
    """Eight texels for the face painter. `e` is an expression: numbers, mixed freely."""
    g = dict(NEUTRAL)
    g.update(e)
    r = np.zeros((9, 4), "f4")
    r[0] = *rgb(look.skin), look.stubble
    r[1] = *rgb(look.browc), look.brow
    shut = 1 - g["blink"]
    r[2] = g["lid"] * shut + g["wink"] * 0, g["lid"] * shut, g["gx"], g["gy"]
    r[3] = g["bi"], g["bo"], g["frown"], g["pupil"]
    r[4] = g["mw"] * look.mouth, g["open"], g["smile"], g["teeth"]
    r[5] = *rgb(look.iris), look.eye
    r[6] = look.wrinkles, look.bags, max(look.dirt, g["soot"]), g["sweat"]
    r[7] = *rgb(look.lip), g["smirk"]
    r[8] = look.mask, g["glow"], 0, 0
    return r


NEUTRAL = dict(lid=1.0, blink=0.0, wink=0.0, gx=0.0, gy=0.0, bi=0.0, bo=0.0, frown=0.0, pupil=1.0, mw=0.052, open=0.0, smile=0.0, teeth=0.0, smirk=0.0, sweat=0.0, soot=0.0, glow=0.0)
MOODS = dict(
    calm={}, tired=dict(lid=0.72, bi=0.004, bo=-0.006, smile=-0.25),
    fear=dict(lid=1.36, bi=0.026, bo=0.002, frown=0.35, pupil=0.72, open=0.42, mw=0.047, teeth=0.7, smile=-0.6, sweat=0.7),
    dread=dict(lid=1.25, bi=0.022, bo=-0.004, frown=0.55, pupil=0.75, mw=0.047, smile=-0.45, sweat=0.9),
    smug=dict(lid=0.70, bi=-0.004, bo=0.012, smirk=1.0, smile=0.55, mw=0.058),
    focus=dict(lid=0.80, bi=-0.010, bo=0.004, frown=0.9, smile=-0.25, gy=-0.55),
    awe=dict(lid=1.42, bi=0.026, bo=0.020, pupil=1.25, open=0.55, mw=0.036),
    grin=dict(lid=0.84, bi=0.006, bo=0.010, smile=1.3, open=0.30, mw=0.064, teeth=1.0),
    peace=dict(lid=0.86, bi=0.008, bo=0.004, smile=0.75, mw=0.057),
    rage=dict(lid=1.12, bi=-0.024, bo=0.018, frown=1.6, open=0.85, mw=0.060, teeth=1.2, smile=-0.9),
    grim=dict(lid=0.85, bi=-0.017, bo=0.010, frown=1.3, smile=-0.7, mw=0.054),
    pain=dict(lid=0.30, bi=0.020, bo=-0.012, frown=1.4, open=0.62, mw=0.062, teeth=1.2, smile=-0.6, sweat=0.8),
    shock=dict(lid=1.45, bi=0.032, bo=0.026, pupil=0.7, open=0.95, mw=0.040),
    sour=dict(lid=0.78, bi=-0.012, bo=-0.006, frown=1.1, smile=-1.5, mw=0.056),
    puff=dict(lid=1.10, bi=0.012, bo=0.018, open=0.72, mw=0.034),
    shout=dict(lid=1.15, bi=-0.012, bo=0.012, frown=1.1, open=1.0, mw=0.056, teeth=1.0),
    hope=dict(lid=1.12, bi=0.022, bo=0.004, smile=0.35, mw=0.050, open=0.10),
)


def feel(t, track, fade=0.16, blinks=()):
    """Ease between moods: feel(t, [(0, "fear"), (2.6, "calm", dict(gx=.5))])."""
    def full(x):
        return {**NEUTRAL, **MOODS[x[1]], **(x[2] if len(x) > 2 else {})}

    e = full(track[0])
    for x in track[1:]:
        k = ease(x[0], x[0] + fade, t)
        if k > 0:
            n = full(x)
            e = {i: lerp(e[i], n[i], k) for i in e}
    e["blink"] = max([1 - ease(0.035, 0.10, abs(t - b)) for b in blinks] + [0])
    return e


# ---------- hands ----------
def hand(m, w, R, side, c, curl=0.35, spread=0.0, thumb=0.35, s=1.0, k=CLOTH, point=0.0, low=False, tip=None):
    """w: wrist. R columns: x to the thumb (side +1), y along the fingers, z out of the back of the hand."""
    c = C(c)
    R = R @ np.diag([side, 1, 1])
    at = lambda *q: w + R @ (np.array(q) * s)
    if low:
        m.ball(at(0, 0.12, -0.02), V(0.062, 0.125, 0.045) * s, k, c, R, 11, 8)
        return
    _slab(m, at(0.0, 0.082, 0), V(0.060, 0.086, 0.025) * s, k, c, R, 0.55)
    for i, (x, l) in enumerate(((0.043, 0.132), (0.015, 0.150), (-0.014, 0.140), (-0.041, 0.112))):
        q, a, pts = np.array([x, 0.150 - 0.012 * abs(i - 1.2), 0.004]), 0.0, []
        f = curl * (1 - point) if i == 0 else lerp(curl, 1.0, point)
        for u, bend in ((0, 0.75), (0.42, 1.25), (0.33, 0.95), (0.25, 0)):
            q = q + np.array([spread * (1.5 - i) * 0.32 * u * l, u * l * cos(a), -u * l * sin(a)])
            pts.append(at(*q))
            a += bend * f * 1.25
        _tube(m, pts, np.array([0.0200, 0.0190, 0.0172, 0.0140]) * s, k, c, n=9)
    d = np.array([0.050, 0.030, -0.006])
    e = np.array([lerp(0.058, 0.012, thumb), 0.056, lerp(-0.012, -0.055, thumb)])
    f = np.array([lerp(0.020, -0.030, thumb), 0.052, lerp(-0.006, -0.018, thumb)])
    pts = [at(*(d - e * 0.15)), at(*(d + e)), at(*(d + e + f))]
    if tip is not None:  # the thumb lies on a chosen point, e.g. a key on the glass
        pts[2] = np.asarray(tip, float)
        pts[1] = lerp(pts[0], pts[2], 0.52) + R @ V(0.030, 0, -0.012) * s
    _tube(m, pts, np.array([0.029, 0.0225, 0.0160]) * s, k, c, n=11)


def grip(axis, side_dir):
    """Hand frame for holding a stick: fingers wrap round `axis`."""
    x = unit(np.asarray(axis, float))
    z = unit(np.cross(x, np.cross(side_dir, x)))
    return np.column_stack((x, np.cross(z, x), z))


# ---------- bodies ----------
BASE = dict(
    s=1.0, wide=1.0, belly=0.0, skin="#c99a78", stubble=0.0, brow=1.0, browc="#2c211d", iris="#5b4a35", eye=1.0, mouth=1.0, lip="#a4604f", wrinkles=0.0, bags=0.6,
    dirt=0.0, mask=0.0, w=1.0, jaw=1.0, nose=1.0, hair=None, beard=None, top="#6d5a44", sleeve=None, cuff=None, legs="#4b4038", shoes="#2f2620", belt="#2a1d16", skirt=0.55, hem=None,
    hat=None, cloak=None, arms=1.0, bare=0.0, kind=CLOTH, collar=None, extra=(),
)


def look(**a):
    d = {**BASE, **a}
    d["sleeve"] = d["sleeve"] or d["top"]
    return NS(**d)


def limb(m, a, j, b, ra, rj, rb, k, c, n=13, low=False):
    mid1, mid2 = lerp(a, j, 0.55), lerp(j, b, 0.42)
    pts = [a, mid1, j, mid2, b]
    _tube(m, pts if not low else [a, j, b], [ra, (ra + rj) / 2 * 1.04, rj, (rj + rb) / 2 * 1.10, rb] if not low else [ra, rj, rb], k, c, n=n if not low else 7)


def folds(a, s, seed=0.0, amount=1.0):
    return amount * (0.55 * np.sin(a * 8 + seed) + 0.30 * np.sin(a * 13 + 2.1 + seed * 1.7) + 0.15 * np.sin(a * 21 + seed)) * s


def shoe(m, ankle, F, c, s, kind, low):
    sole = ankle - F @ V(0, 0.115 * s, 0)
    if kind == "sneaker" and not low:
        rows = lambda g, lo, hi: [(-0.125, lo, lo + (hi - lo) * 0.9, 0.050 + g), (-0.10, lo, hi, 0.070 + g), (0.02, lo, hi * 0.92, 0.074 + g), (0.14, lo, lerp(lo, hi, 0.62), 0.082 + g), (0.23, lo, lerp(lo, hi, 0.46), 0.066 + g), (0.268, lo, lerp(lo, hi, 0.30), 0.030 + g)]
        fit = lambda r: [tuple(x * s for x in y) for y in r]
        _loft(m, fit(rows(0, 0.030, 0.150)), CLOTH, C(c), F, sole)
        _loft(m, fit([(z * 1.04, 0.0, 0.046, w * 1.10) for z, _, _, w in rows(0, 0, 0.1)]), CLOTH, C("#f4f1e8"), F, sole)
        for z in (0.045, 0.082, 0.118):
            y = 0.130 - (z - 0.045) * 0.42
            _tube(m, [sole + F @ (V(x, y - 5 * x * x, z) * s) for x in (-0.050, 0, 0.050)], [0.009 * s] * 3, CLOTH, C("#f4f1e8"), n=7)
        _loft(m, fit([(0.150, 0.030, 0.098, 0.080), (0.225, 0.030, 0.082, 0.068), (0.262, 0.030, 0.066, 0.036)]), CLOTH, C("#f4f1e8"), F, sole)
    else:
        r = [(-0.12, 0, 0.10, 0.045), (-0.095, 0, 0.145, 0.068), (0.02, 0, 0.14, 0.075), (0.13, 0, 0.09, 0.080), (0.23, 0, 0.066, 0.062), (0.285, 0.008, 0.040, 0.022)]
        _loft(m, [tuple(x * s for x in y) for y in r], CLOTH, C(c), F, sole, n=11 if low else 21)


def person(m, k, p, yaw=0.0, lean=0.0, bank=0.0, twist=0.0, drop=0.0, shift=(0, 0), feet=None, hands=None, elbows=None, head=(0, 0, 0), face=None, slot=0, sway=0.0, low=False, headless=False, sit=None, nohands=False, hood_up=False):
    """One body. feet: ((pos, yaw[, pitch]), ...) or None; hands: ((wrist, R or None, dict), ...) in the world. Left (d=-1), right (d=+1)
    are the person's own right and left as seen from the front: d=+1 is at +x of the body frame, which looks along +z."""
    s, A = k.s, rot(yaw)
    p = np.asarray(p, float)
    pel = p + A @ V(shift[0] * s, 0, shift[1] * s) + up * ((1.56 - drop) * s if sit is None else sit)
    n = 15 if low else 33
    # spine: rings of cloth that turn from the pelvis to the neck
    ys = np.array([-0.15, -0.06, 0.05, 0.18, 0.33, 0.50, 0.66, 0.79, 0.88, 0.94, 0.99])
    w = np.array([0.12, 0.205, 0.215, 0.207, 0.208, 0.246, 0.292, 0.308, 0.262, 0.165, 0.098]) * k.wide
    d = np.array([0.09, 0.150, 0.158, 0.150, 0.142, 0.160, 0.168, 0.150, 0.118, 0.092, 0.085]) * (0.5 + 0.5 * k.wide)
    fwd = k.belly * np.interp(ys, [-0.1, 0.12, 0.30, 0.55, 0.8], [0.4, 1, 1, 0.45, 0])
    u = np.clip(ys / 0.9, 0, 1)
    ring, o, prev, frames = [], pel.copy(), ys[0], []
    o = o + up * ys[0] * s
    a = np.linspace(0, 2 * pi, n)
    for i, y in enumerate(ys):
        R = A @ rot(twist * u[i]) @ tilt(lean * u[i]) @ roll(-bank * u[i])
        o = o + R[:, 1] * (y - prev) * s
        prev = y
        frames.append((o.copy(), R))
        e = 0.86
        x, z = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** e, np.sign(np.cos(a)) * np.abs(np.cos(a)) ** e
        dz = np.where(z > 0, d[i] + fwd[i] * 0.95, d[i] + fwd[i] * 0.12)
        q = np.stack((x * (w[i] + 0.38 * fwd[i]), 0 * x, z * dz), 1) * s
        ring.append(o + q @ R.T)
    ring = np.array(ring)
    uv = np.broadcast_to(np.stack((np.sin(a) * 0.3, 0 * a, np.cos(a) * 0.3), 1), ring.shape).copy()
    uv[..., 1] = ys[:, None]
    m.add(ring, k.kind, C(k.top), uv=uv)
    chest, B = frames[7]
    neck, Bn = frames[-1]
    J = NS(pel=pel, A=A, B=B, chest=chest, neck=neck, s=s, frames=frames)
    # legs
    J.feet, J.knees = [], []
    for i, e in enumerate((-1, 1)):
        hip = pel + A @ V(0.105 * e * k.wide, -0.02, 0) * s
        f = feet[i] if feet else (p + A @ V(0.15 * e, 0, 0.0) * s, yaw + 0.22 * e)
        F = rot(f[1]) @ tilt(f[2] if len(f) > 2 else 0)
        ank = np.asarray(f[0], float) + F @ V(0, 0.115, 0) * s
        knee = two_bone(hip, ank, 0.74 * s, 0.72 * s, F[:, 2] + 0.12 * e * A[:, 0])
        J.feet.append((ank, F))
        J.knees.append(knee)
        if k.skirt < 1.2:
            limb(m, hip, knee, ank + F[:, 1] * 0.02 * s, 0.128 * s, 0.092 * s, 0.062 * s, CLOTH, C(k.legs), low=low)
            if k.shoes == "sneaker":
                m.shape(ank + F @ V(0, 0.0, 0) * s, np.array([0.088, 0.090, 0.082]) * s, np.array([-0.02, 0.03, 0.10]) * s, CLOTH, C(k.legs), F, n=17)
            else:
                _tube(m, [lerp(knee, ank, 0.42), ank], [0.092 * s, 0.078 * s], CLOTH, C(k.shoes), n=7 if low else 13)
        shoe(m, ank, F, "#33506b" if k.shoes == "sneaker" else k.shoes, s, "sneaker" if k.shoes == "sneaker" else "boot", low)
    # skirt of a tunic, robe or gown
    if k.skirt > 0:
        r = 5 if low else 13
        t = np.linspace(0, 1, r)[:, None]
        kn, an = np.mean(J.knees, 0), np.mean([f[0] for f in J.feet], 0)
        L = k.skirt
        low_c = lerp(pel, kn, min(1, L / 0.74)) if L < 0.74 else lerp(kn, an, min(1, (L - 0.74) / 0.72))
        side = A.T @ (J.feet[1][0] - J.feet[0][0]) if L > 0.74 else A.T @ (J.knees[1] - J.knees[0])
        g = min(1, L / 0.74)
        spread_x, spread_z = abs(side[0]) / 2 * g, abs(side[2]) / 2 * g
        c0 = pel + up * 0.05 * s
        path = lerp(c0, low_c, t[:, 0, None] if False else t)
        path = path[:, None, :]
        flare = k.hem or 0.10 + 0.10 * L
        rx = lerp(0.222 * k.wide + 0.38 * k.belly * 0.8, 0.150 * k.wide + spread_x + flare, t) * s if False else (lerp(0.222 * k.wide + 0.3 * k.belly, 0.150 * k.wide + flare, t) * s + t * spread_x)
        rz = lerp(0.168 * k.wide + 0.4 * k.belly, 0.130 * k.wide + flare, t) * s + t * spread_z
        aa = a[None]
        f = 1 + folds(aa, t, k.s * 7 + sway * 3, 0.11)
        q = np.stack((rx * f * np.sin(aa), np.zeros((r, n)), rz * f * np.cos(aa) + 0.42 * k.belly * s * (1 - t) * np.clip(np.cos(aa), 0, 1)), 2)
        q[..., 2] += sway * 0.12 * t * s
        P = path + q @ A.T
        uu = np.stack((np.broadcast_to(np.sin(aa) * 0.35, P.shape[:2]), np.broadcast_to(-t * L, P.shape[:2]), np.broadcast_to(np.cos(aa) * 0.35, P.shape[:2])), 2)
        m.add(P[::-1], k.kind, C(k.top), uv=uu[::-1])
        q = P.copy()
        q = lerp(path, P, 0.93)
        m.add(q, k.kind, C(k.legs), uv=uu)
    if k.belt:
        o, R = frames[2]
        x = np.stack((np.sin(a) * (0.226 * k.wide + 0.38 * fwd[2]) * s, 0 * a, np.cos(a) * np.where(np.cos(a) > 0, d[2] + 0.012 + fwd[2] * 0.95, d[2] + 0.012 + 0.12 * fwd[2]) * s), 1)
        band = np.array([x * 0.99 + V(0, -0.045, 0) * s, x * 1.04 + V(0, -0.035, 0) * s, x * 1.04 + V(0, 0.035, 0) * s, x * 0.99 + V(0, 0.045, 0) * s])
        m.add(band @ R.T + o, CLOTH, C(k.belt), uv=band)
    # neck and head
    J.H = B @ rot(head[0]) @ tilt(-head[1]) @ roll(head[2])
    J.head = neck + Bn[:, 1] * 0.015 * s + J.H @ V(0, 0.285, 0.040) * s
    if not headless:
        _tube(m, [neck - Bn[:, 1] * 0.06 * s, J.head - J.H @ V(0, 0.14, 0.03) * s], [0.098 * s, 0.082 * s], CLOTH, C(k.skin), n=7 if low else 15)
        the_head(m, k, J.head, J.H, s, face or {}, slot, low)
    # arms
    J.hands, J.elbows, J.shoulders = [], [], []
    for i, e in enumerate((-1, 1)):
        o, R = frames[7]
        sh = o + R @ V(0.300 * e * k.wide, 0.0, -0.005) * s
        h = hands[i] if hands and hands[i] is not None else (sh + R @ V(0.10 * e, -1.02, 0.12) * s, None, {})
        tgt = np.asarray(h[0], float)
        pole = (np.asarray(elbows[i], float) if elbows and elbows[i] is not None else R @ V(0.75 * e, -0.55, -0.75))
        el = two_bone(sh, tgt, 0.56 * s, 0.52 * s, pole)
        t_ = unit(tgt - el)
        HR = h[1]
        if HR is None:
            z = unit(np.cross(np.cross(t_, R @ V(e, 0.1, 0.35)), t_))
            HR = np.column_stack((np.cross(t_, z), t_, z))
            if HR[:, 0] @ (R @ V(0, 0, 1)) * 1 < 0:
                pass
        J.shoulders.append(sh); J.elbows.append(el); J.hands.append((tgt, HR))
        bare = k.bare
        ar = k.arms
        m.ball(sh + R @ V(-0.015 * e, 0.0, 0) * s, V(0.126, 0.126, 0.124) * s * ar, k.kind if not bare else CLOTH, C(k.sleeve if not bare else k.skin), R, 9 if low else 19, 7 if low else 13)
        limb(m, sh, el, tgt - t_ * 0.02 * s, 0.114 * s * ar, 0.088 * s * ar, 0.062 * s * (0.6 + 0.4 * ar), k.kind if not bare else CLOTH, C(k.sleeve if not bare else k.skin), low=low)
        if k.cuff and not low:
            _tube(m, [tgt - t_ * 0.15 * s, tgt - t_ * 0.005 * s], [0.074 * s, 0.070 * s], CLOTH, C(k.cuff), n=13)
        if not nohands:
            hand(m, tgt - t_ * 0.01 * s, HR, e, h[2].get("c", k.skin), **{a_: b_ for a_, b_ in h[2].items() if a_ != "c"}, s=s, low=low)
    if k.collar:
        fur(m, frames[8][0], frames[8][1], s, k.collar, k.wide, low)
    if k.cloak:
        cloak(m, J, k, sway, low)
    for x in k.extra:
        x(m, J, k, low)
    return J


def the_head(m, k, at, H, s, face, slot, low=False):
    Hs = H * s
    p, n = head_form(k.w, k.jaw, k.nose, *((25, 19) if low else (57, 43)))
    if m.table is None:
        m.table = np.zeros((32, 32, 4), "f4")
    m.table[slot, :9] = face_row(k, face)
    m.add(p @ Hs.T + at, FACE, slot, n @ H.T, p)
    if not k.mask:
        for e in (-1, 1):
            m.ball(at + Hs @ V(0.180 * k.w * e, -0.006, -0.012), V(0.020, 0.046, 0.032) * s, CLOTH, C(k.skin), H @ rot(-0.35 * e) @ roll(-0.12 * e), 9 if low else 15, 7 if low else 11)
        hair(m, at, Hs, k, low)
    beard(m, at, Hs, k, face.get("open", 0), low)
    if k.hat:
        k.hat(m, at, Hs, k, low)


def fur(m, o, R, s, c, wide, low):
    a = np.linspace(0, 2 * pi, 15 if low else 41)
    b = np.linspace(0, 2 * pi, 7 if low else 11)[:, None]
    tuft = 1 + 0.10 * np.sin(a * 17) * np.sin(b * 3)
    r = 0.080 * tuft
    q = np.stack(((0.185 * wide + r * np.cos(b)) * np.sin(a), 0.02 + r * 1.05 * np.sin(b) - 0.07 * np.cos(a) - 0.05 * np.abs(np.sin(a)) * 0, (0.135 * wide + r * np.cos(b)) * np.cos(a)), 2) * s
    m.add(q @ R.T + o, HAIR, C(c), uv=q)


def cloak(m, J, k, sway, low):
    c, L, lining = k.cloak[:3]
    s, n, r = J.s, 13 if low else 41, 6 if low else 17
    a = np.linspace(0.62, 2 * pi - 0.62, n)[None]
    t = np.linspace(0, 1, r)[:, None]
    o, R = J.frames[8]
    top = np.stack((0.235 * k.wide * np.sin(a), 0.03 + 0 * a, 0.150 * k.wide * np.cos(a)), 2) * s
    top = (top @ R.T + o)[0]
    g = J.pel + up * (-L + 0.55) * s
    f = 1 + folds(a, 1.0, k.s * 3 + sway, 0.12)
    bot = np.stack(((0.40 * k.wide + 0.25 * k.belly) * np.sin(a) * f, 0 * a, (0.34 * k.wide + 0.30 * k.belly) * np.cos(a) * f - 0.10 - 0.25 * sway), 2) * s
    bot = (bot @ J.A.T + g)[0]
    e = t**0.8
    P = top[None] * (1 - e[..., None]) + bot[None] * e[..., None]
    sh = np.sin(np.clip(t * 5, 0, 1) * pi / 2)
    out = unit((top - o) * V(1, 0, 1))[None]
    P = P + out * (0.075 * sh * (1 - t * 0.4) * s)[..., None]
    uv = np.stack((np.broadcast_to(a * 0.2, P.shape[:2]), np.broadcast_to(-t * L, P.shape[:2]), 0 * P[..., 0]), 2)
    m.add(P[::-1], CLOTH, C(c), uv=uv[::-1], closed=False)
    m.add(P - out * 0.018 * s, CLOTH, C(lining), uv=uv, closed=False)
    if len(k.cloak) > 3 and not low:
        for q in (P[-1], P[:, 0], P[:, -1]):
            _tube(m, q[:: max(1, len(q) // 12)], np.full(len(q[:: max(1, len(q) // 12)]), 0.042 * s), HAIR, C(k.cloak[3]), n=9)


# ---------- things on heads ----------
def cap_shell(m, at, H, k, c, kind=CLOTH, line=None, grow=0.022, top=0.268, low=False, peak=0.0, back=0.0):
    a = np.linspace(-pi, pi, 21 if low else 45)[None]
    b = np.abs(a)
    y0 = np.interp(b, [0, 0.55, 0.95, 1.25, 1.62, 1.95, pi], line)
    t = np.linspace(0, 1, 6 if low else 13)[:, None]
    y = lerp(y0, top, t**0.8)
    q = head_point(a, y, k.w, 1.0)
    q = q + unit(q + V(0, 0.05, 0)) * grow
    q[..., 1] += peak * t**3
    q[..., 2] -= back * t**2
    put(m, at, H, q, kind, C(c))
    return q


def coif(c):
    def f(m, at, H, k, low):
        cap_shell(m, at, H, k, c, line=[0.150, 0.140, 0.085, -0.02, -0.12, -0.16, -0.19], grow=0.026, low=low)
        for e in (-1, 1):
            _tube(m, np.array([[0.165 * e, -0.04, 0.03], [0.12 * e, -0.19, 0.08], [0.0, -0.262, 0.09]]) @ H.T + at, [0.010] * 3, CLOTH, C(c), n=7)
    return f


def hood(c, collar=True, up_=True):
    """A medieval hood with a shoulder cape."""
    def f(m, at, H, k, low):
        n, r = (21, 9) if low else (49, 21)
        a = np.linspace(0, 2 * pi, n)
        t = np.linspace(0, 1, r)[:, None]
        # tube of cloth from the face opening back over the skull
        z = lerp(0.175, -0.27, t)
        g = np.sin(np.clip(t * 1.02, 0, 1) * pi) ** 0.45 * 0.10 + 0.155
        g = np.where(t > 0.75, g * np.sqrt(np.clip(1 - ((t - 0.75) / 0.25) ** 2, 0, 1)), g)
        q = np.stack((g * 1.06 * k.w * np.sin(a), 0.015 + g * 1.18 * np.cos(a) - 0.03 * (np.cos(a) < 0) * 0, np.broadcast_to(z, (r, n)) + 0.035 * np.cos(a) * (1 - t)), 2)
        q[..., 1] += np.where(np.cos(a) < -0.2, -0.06, 0) * (1 - t) ** 0.5
        put(m, at, H, q[::-1], CLOTH, C(c))
        inner = q * V(0.93, 0.93, 1) - V(0, 0, 0.006)
        put(m, at, H, inner[: r // 2], CLOTH, C(shade(c, 0.5)))
        if collar:
            b = np.linspace(0, 1, 4 if low else 9)[:, None]
            rx, rz = lerp(0.15, 0.40, b**0.8), lerp(0.13, 0.30, b**0.8)
            q = np.stack((rx * np.sin(a) * (1 + 0.05 * np.sin(a * 9) * b), np.broadcast_to(-0.20 - 0.30 * b**1.4, (len(b), n)), rz * np.cos(a) * (1 + 0.05 * np.sin(a * 9) * b)), 2)
            R = H.copy()
            put(m, at, R, q[::-1], CLOTH, C(c))
    return f


def shade(c, k):
    return "#" + "".join(f"{int(min(255, x * 255 * k)):02x}" for x in rgb(c))


def straw_hat(c="#b99a5b"):
    def f(m, at, H, k, low):
        r = np.array([0.0, 0.10, 0.155, 0.185, 0.20, 0.33, 0.37, 0.36, 0.20, 0.10])
        y = np.array([0.335, 0.325, 0.29, 0.21, 0.165, 0.125, 0.100, 0.092, 0.135, 0.14])
        q = lathe(r, y, 17 if low else 37)
        q[..., 1] += 0.02 * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 3) * (r[:, None] > 0.25)
        put(m, at, H, q[::-1], STRAW, C(c))
    return f


def kerchief(c):
    def f(m, at, H, k, low):
        cap_shell(m, at, H, k, c, line=[0.158, 0.135, 0.060, -0.05, -0.16, -0.24, -0.27], grow=0.030, low=low)
        a = np.linspace(-pi, pi, 17 if low else 37)
        t = np.linspace(0, 1, 4 if low else 8)[:, None]
        r = lerp(0.135, 0.20, t)
        q = np.stack((r * np.sin(a), np.broadcast_to(-0.17 - 0.15 * t, (len(t), len(a))), r * 0.82 * np.cos(a) - 0.02), 2)
        put(m, at, H, q[::-1], CLOTH, C(c))
    return f


def crown(m, at, H, k, low=False):
    a = np.linspace(0, 2 * pi, 49)
    pts = 0.075 * np.abs(np.cos(a * 4)) ** 3
    y = np.stack((0 * a + 0.130, 0 * a + 0.128, 0.225 + pts, 0.223 + pts), 0)
    r = np.array([0.196, 0.206, 0.214, 0.204])[:, None]
    q = np.stack((r * np.sin(a), y, r * 1.10 * np.cos(a) - 0.012), 2)
    put(m, at, H, q, STEEL, C("#c79a35"))
    put(m, at, H, q[::-1] * V(0.985, 1, 0.985), STEEL, C("#8a6420"))
    for i in range(8):
        b = i * pi / 4
        m.ball(at + H @ V(0.212 * sin(b), 0.312, 0.232 * cos(b) - 0.012), 0.017, STEEL, C("#dfb552"), eye3, 9, 7)
        m.ball(at + H @ V(0.214 * sin(b + pi / 8), 0.170, 0.234 * cos(b + pi / 8) - 0.012), 0.016, CLOTH, C("#8e1c24" if i % 2 else "#22527a"), eye3, 9, 7)


def helmet(visor=0.0):
    """Visor 0 = open (up), 1 = shut."""
    def f(m, at, H, k, low):
        q = cap_shell(m, at, H, k, "#9aa3ad", STEEL, line=[0.120, 0.115, 0.060, -0.05, -0.17, -0.20, -0.22], grow=0.040, low=low, peak=0.03)
        a = np.linspace(-1.42, 1.42, 25)[None]
        t = np.linspace(0, 1, 13)[:, None]
        yv = lerp(0.125, -0.235, t)
        r = 0.235 + 0.075 * np.sin(t * pi) ** 1.2 * np.cos(a) ** 6
        p = np.stack(np.broadcast_arrays(0.232 * np.sin(a) * k.w, yv, r * np.cos(a) + 0.005), 2)
        p[..., 0] *= lerp(1.0, 0.72, np.clip((t - 0.5) * 2, 0, 1))
        R = tilt(-2.02 * (1 - visor))
        piv = V(0, 0.06, 0.0)
        p2 = (p - piv) @ R.T + piv
        put(m, at, H, p2[::-1], STEEL, C("#a9b2bb"), closed=False)
        put(m, at, H, (p * V(0.96, 1, 0.96) - piv) @ R.T + piv, STEEL, C("#3b4048"), closed=False)
        dark = C("#0c0b10")
        for y, w_ in ((0.045, 0.155), (0.030, 0.155)):
            z = [(x, y, sqrt_(0.262**2 - (x * 1.05) ** 2)) for x in np.linspace(-w_, w_, 9)]
            _tube(m, ((np.array(z) - piv) @ R.T + piv) @ H.T + at, [0.0085] * 9, CLOTH, dark, n=7)
        for i in range(-3, 4):
            for j in range(3):
                x, y = i * 0.026, -0.085 - 0.03 * j
                q = (V(x, y, 0.298 - 3.2 * x * x - 0.012 * j * j) - piv) @ R.T + piv
                m.ball(at + H @ q, 0.0062, CLOTH, dark, eye3, 7, 5)
        for e in (-1, 1):
            m.ball(at + H @ V(0.232 * k.w * e, 0.06, 0), V(0.018, 0.030, 0.030), STEEL, C("#c9a24a"), H, 11, 7)
        _tube(m, np.array([[0, 0.30, -0.02], [0, 0.42, -0.10], [0, 0.40, -0.26], [0.02, 0.22, -0.36], [0.03, 0.02, -0.38]]) @ H.T + at, [0.018, 0.05, 0.062, 0.05, 0.012], HAIR, C("#8f1f22"), n=11)
    return f


def sqrt_(x):
    return float(np.sqrt(max(0, x)))


def toothcloth(m, at, H, k, low=False):
    """The bandage of a man with a toothache."""
    a = np.linspace(0, 2 * pi, 41)
    c = np.stack((0.205 * k.w * np.sin(a), 0.012 + 0.285 * np.cos(a), 0.035 + 0 * a), 1)
    n = unit(c - V(0, 0.01, 0.035))
    q = np.array([c + V(0, 0, z) + n * g for z, g in ((-0.045, 0.0), (-0.040, 0.012), (0.0, 0.016), (0.040, 0.012), (0.045, 0.0))])
    put(m, at, H, q, CLOTH, C("#e6dcc6"))
    for e in (-1, 1):
        _tube(m, np.array([[0, 0.300, 0.035], [0.075 * e, 0.375, 0.04], [0.135 * e, 0.350, 0.05]]) @ H.T + at, [0.020, 0.040, 0.012], CLOTH, C("#e6dcc6"), n=9, flat=0.5)


# ---------- clothes that need more than a colour ----------
def hoodie(m, J, k, low):
    s = J.s
    c, dark = C(k.top), C(shade(k.top, 0.72))
    o, R = J.frames[8]
    # the hood lies on the shoulders behind the neck
    a = np.linspace(0, 2 * pi, 37)[None]
    b = np.linspace(0, 2 * pi, 15)[:, None]
    th = 0.060 + 0.055 * np.clip(-np.cos(a), 0, 1)
    q = np.stack(((0.135 + th * np.cos(b)) * np.sin(a) * 1.22, 0.075 + th * 1.0 * np.sin(b) - 0.075 * np.clip(np.cos(a), 0, 1) - 0.11 * np.clip(-np.cos(a), 0, 1) ** 2, (0.125 + 1.15 * th * np.cos(b)) * np.cos(a) - 0.02), 2) * s
    m.add(q @ R.T + o, CLOTH, c, uv=q)
    if low:
        return
    o, R = J.frames[6]
    for e in (-1, 1):
        _tube(m, np.array([[0.055 * e, 0.235, 0.150], [0.062 * e, 0.12, 0.185], [0.066 * e, -0.03 - 0.03 * e, 0.190]]) * s @ R.T + o, [0.0085 * s] * 3, CLOTH, C("#ece7db"), n=7)
        m.ball(o + R @ (V(0.066 * e, -0.045 - 0.03 * e, 0.190) * s), V(0.010, 0.020, 0.010) * s, STEEL, C("#8a8f96"), R, 9, 7)
    o, R = J.frames[3]
    q = np.array([[(x, y, 0.166 - 1.1 * x * x) for x in np.linspace(-w, w, 11)] for y, w in ((-0.12, 0.150), (-0.02, 0.150), (0.06, 0.118), (0.10, 0.090))]) * s
    m.add(q[::-1] @ R.T + o, CLOTH, dark, uv=q[::-1], closed=False)


def ribbed(m, J, k, low):
    if low:
        return
    o, R = J.frames[1]
    a = np.linspace(0, 2 * pi, 41)
    x = np.stack((np.sin(a) * 0.222 * J.s * k.wide, 0 * a, np.cos(a) * 0.170 * J.s), 1)
    band = np.array([x * 0.96 - V(0, 0.07, 0) * J.s, x * 1.03 - V(0, 0.05, 0) * J.s, x * 1.03 + V(0, 0.02, 0) * J.s, x * 0.98 + V(0, 0.035, 0) * J.s])
    m.add(band @ R.T + o, CLOTH, C(shade(k.top, 0.72)), uv=band)


def apron(c="#3a2519"):
    def f(m, J, k, low):
        s = J.s
        o, R = J.frames[4]
        cols = np.linspace(-1, 1, 13)
        rows = []
        for (oo, RR), y, w, z in ((J.frames[7], 0, 0.150, 0.185), (J.frames[6], 0, 0.175, 0.195), (J.frames[4], 0, 0.200, 0.180 + k.belly), (J.frames[2], 0, 0.235, 0.185 + k.belly)):
            rows.append([oo + RR @ (V(x * w * k.wide, y, (z - 0.09 * x * x)) * s) for x in cols])
        kn = np.mean(J.knees, 0)
        for t in (0.35, 0.7, 1.05):
            q = lerp(J.pel, kn, t)
            rows.append([q + J.A @ (V(x * (0.25 + 0.05 * t) * k.wide, 0, 0.235 + k.belly * (1 - t) + 0.05 * t - 0.10 * x * x + 0.02 * sin(x * 9)) * s) for x in cols])
        P = np.array(rows)
        m.add(P[::-1], CLOTH, C(c), uv=P[::-1] - J.pel, closed=False)
        m.add(P - J.A @ V(0, 0, 0.012), CLOTH, C(shade(c, 0.6)), uv=P - J.pel, closed=False)
        if not low:
            for e in (-1, 1):
                _tube(m, [rows[0][0 if e < 0 else -1], J.frames[9][0] + J.frames[9][1] @ V(0.115 * e, 0.02, 0.02) * s, J.frames[8][0] + J.frames[8][1] @ V(0.06 * e, 0.02, -0.14) * s], [0.020 * s] * 3, CLOTH, C(c), n=7, flat=0.5)
    return f


def plate(m, J, k, low):
    """Armour over the body: breastplate, shoulders, elbows, knees."""
    s, st, dk = J.s, C("#99a2ac"), C("#6d757f")
    o, R = J.frames[6]
    m.ball(o + R @ (V(0, 0.0, 0.03) * s), V(0.300 * k.wide, 0.265, 0.205) * s, STEEL, st, R, 33, 21)
    a = np.linspace(-1.6, 1.6, 21)
    for i, y in enumerate((-0.02, -0.12, -0.22)):
        q = np.array([[(x_ * sin(b), y + dy, x_ * 0.78 * cos(b) + 0.01) for b in a] for x_, dy in ((0.232 + 0.02 * i, 0.06), (0.262 + 0.02 * i, -0.05))]) * s
        m.add(q[::-1] @ J.frames[2][1].T + J.frames[2][0], STEEL, dk if i % 2 else st, uv=q, closed=False)
    for i, e in enumerate((-1, 1)):
        sh, el, (w, HR), kn = J.shoulders[i], J.elbows[i], J.hands[i], J.knees[i]
        for j, r in enumerate((0.168, 0.150)):
            q = sh + R @ (V(0.03 * e, 0.035 - 0.085 * j, 0) * s)
            m.ball(q, V(r, r * 0.72, r) * s, STEEL, st if j == 0 else dk, R @ roll(-0.35 * e), 23, 13)
        m.ball(el, 0.105 * s, STEEL, st, eye3, 17, 11)
        _tube(m, [lerp(el, w, 0.22), lerp(el, w, 0.97)], [0.098 * s, 0.086 * s], STEEL, st, n=15)
        m.ball(kn + J.A @ V(0, 0, 0.03) * s, 0.125 * s, STEEL, st, eye3, 17, 11)


def tabard(c, c2):
    def f(m, J, k, low):
        s = J.s
        cols = np.linspace(-1, 1, 13)
        for z in (1, -1):
            rows = []
            for i, w, d in ((7, 0.20, 0.232), (5, 0.21, 0.245), (3, 0.225, 0.235), (1, 0.24, 0.225)):
                oo, RR = J.frames[i]
                rows.append([oo + RR @ (V(x * w, 0, z * (d - 0.07 * x * x)) * s) for x in cols])
            for t in (0.4, 0.85):
                q = lerp(J.pel, np.mean(J.knees, 0), t)
                rows.append([q + J.A @ (V(x * 0.26, 0, z * (0.25 + 0.03 * t - 0.07 * x * x) + 0.015 * sin(x * 8)) * s) for x in cols])
            P = np.array(rows)
            Q = P if z < 0 else P[::-1]
            m.add(Q, CLOTH, C(c), uv=Q - J.pel, closed=False)
            m.add(Q[::-1] - z * J.A @ V(0, 0, 0.01), CLOTH, C(shade(c, 0.6)), uv=Q - J.pel, closed=False)
            if z > 0:  # a plain charge: a pale bend
                q = [lerp(P[0, 2], P[0, 3], 0.5), P[1, 5], P[2, 7], P[3, 10]]
                _tube(m, [x + J.A @ V(0, 0, 0.012) for x in q], [0.045 * s] * 4, CLOTH, C(c2), n=9, flat=0.25, R=J.A)
    return f


# ---------- the cast ----------
HERO = look(
    skin="#d0a283", stubble=0.55, brow=1.05, browc="#33251f", iris="#4d6b52", bags=0.75, eye=0.93, hair=dict(c="#3a2a22", thick=0.040, tufts=11, up=0.012, quiff=1), top="#3f6f78", cuff="#335a62",
    legs="#2d3850", shoes="sneaker", belt=None, skirt=0, lip="#a96a5a", extra=(hoodie, ribbed), dirt=0.25,
)
KING = look(
    s=1.06, wide=1.24, belly=0.150, w=1.07, jaw=1.14, nose=1.25, skin="#cf9a80", browc="#5a3d2a", brow=1.4, eye=0.88, iris="#4a5a68", wrinkles=0.8, bags=1.0, hair=dict(c="#6b4a33", thick=0.045, line=[0.185, 0.175, 0.13, 0.03, -0.12, -0.19, -0.23]),
    beard=dict(c="#6b4a33", long=0.17, thick=0.040), top="#4a1f2c", sleeve="#6d2430", cuff="#c79a35", legs="#2c1d22", shoes="#3d2519", belt="#c79a35", skirt=1.05, cloak=("#8c1f27", 2.0, "#d9cdb6", "#e8dfcc"), collar="#e8dfcc", hat=crown,
)
HEADSMAN = look(
    s=1.17, wide=1.20, belly=0.04, w=1.10, jaw=1.2, skin="#b98a6c", mask=1.0, brow=0, iris="#3d2f22", top="#2b211e", bare=1.0, arms=1.28, legs="#241d1f", shoes="#1a1413", belt="#5b3a22", skirt=0.50, extra=(apron(),), wrinkles=0.0,
)
KNIGHT = look(s=1.10, wide=1.10, skin="#c08f72", browc="#8a5a35", eye=0.86, iris="#53657a", beard=dict(c="#9b6438", long=0.02, thick=0.022), top="#5d6570", sleeve="#5d6570", legs="#5d6570", shoes="#7a828c", belt="#3a2519", skirt=0, kind=STEEL, extra=(plate, tabard("#274a63", "#d8c48a")), hat=helmet(0.0), wrinkles=0.4)
MONK = look(s=0.97, wide=1.05, belly=0.05, w=1.04, skin="#d2a88c", browc="#77695c", iris="#5b6f82", wrinkles=1.0, bags=1.0, hair=dict(c="#8d7f70", thick=0.030, top=0.205, line=[0.150, 0.148, 0.11, 0.03, -0.05, -0.10, -0.14]), top="#5a4433", legs="#3a2c22", shoes="#4a3526", belt="#c9b58c", skirt=1.36)


def moved(m, start, R=eye3, p=(0, 0, 0), s=1.0):
    """Turn and shift everything added since `start` = len(m.v)."""
    for a in m.v[start:]:
        a[:, :3] = (a[:, :3] * s) @ R.T + np.asarray(p)
        a[:, 3:6] = a[:, 3:6] @ R.T
