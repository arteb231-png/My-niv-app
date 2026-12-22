"""Ink stickman characters on the engine's rig: big inked head, short torso, thin tapered limbs.

Local lengths are the metres of stickman-ink-films (hero = 1.25 m, head radius 0.2). S turns them into engine units.
"""

from functools import lru_cache
from math import cos, pi, sin
from types import SimpleNamespace

import numpy as np
from PIL import ImageColor
from scipy.interpolate import PchipInterpolator

from ..core import V, align, eye3, lathe, lerp, roll, rot, roundmesh, tilt, unit, up
from .presets import SHAPES, face, tint
from .presets import CharacterSpec as CharacterSpec
from .presets import load as load

S = 2.5
HR = 0.2
INK = "#211712"
SKULL, TORSO, HAT, BAND, LIMB, HAIR, SOLID, DETAIL = 4, 5, 6, 7, 8, 17, 18, 19
SLOTS, FIELDS = 18, 32
_index = {
    k: {n: i for i, n in enumerate(v.split())}
    for k, v in dict(
        eyes="oval dot sleepy button",
        brows="none thin brush bushy",
        top="none tee hoodie vyshyvanka jacket dress",
        hat="none cap beanie headscarf panama hat sunhat beret",
        emblem="none sun star heart",
    ).items()
}


@lru_cache(None)
def _rgb(value):
    return tuple(c / 255 for c in ImageColor.getrgb(value)[:3])


@lru_cache(None)
def _ink(value):
    # A solid colour travels in the vertex seed: 24 bits are exact in a float32.
    r, g, b = ImageColor.getrgb(value)[:3]
    return float(r << 16 | g << 8 | b)


def _material(m, spec, expression=None):
    key = (spec, face(spec.expression if expression is None else expression))
    if key not in m.materials:
        m.materials.append(key)
    return m.materials.index(key)


@lru_cache(None)
def _colours(spec):
    d = spec.data
    top, pat, look = d["clothes"]["top"], d["clothes"]["top"].get("pattern", {}), d["face"]
    hats = [a for a in d["accessories"] if a["type"] in _index["hat"]]
    hat = hats[0] if hats else dict(type="none", color="#e8a12a")
    glasses = spec.has("glasses") or {}
    hair, pal, extras = d["head"]["hair"], d["palette"], look.get("extras", [])
    colour = {
        1: d["head"]["skin"],
        2: d["head"]["skinLight"],
        3: d["head"]["skinShade"],
        4: top["color"],
        5: top["dark"],
        6: top["light"],
        7: top["shirt"],
        8: pal["ornament"],
        9: pal["cream"],
        10: hat.get("color") or "#c0392b",
        11: hat.get("dots") or "#f6e7c8",
        12: look["browColor"] or pal["ink"],
        13: hair.get("beard") or hair.get("moustache") or hair["color"],
        14: pat["stripes"] if isinstance(pat.get("stripes"), str) else pal["ornament"],
        15: pat["dots"] if isinstance(pat.get("dots"), str) else pal["cream"],
        16: top["tie"] or top["shirt"],
        17: glasses.get("color") or pal["ink"],
        18: glasses.get("tint") or "#e1f0ff",
        19: pal["ink"],
    }
    a = np.zeros((FIELDS, 4), "f4")
    for i, c in colour.items():
        a[i, :3] = _rgb(c)
    a[18, 3] = 0.8 if glasses.get("tint") else 0.2
    a[20] = _index["eyes"][look["eyes"]], _index["brows"][look["brows"]], look["blush"], _index["top"][top["type"]]
    a[21] = [e in extras for e in ("freckles", "wrinkles", "beard-stubble", "beard")]
    a[22] = "goatee" in extras, 0 if not glasses else 2 if glasses.get("style") == "square" else 1, _index["hat"][
        hat["type"]
    ], _index["emblem"][pat.get("emblem") or "none"]
    dress = top["type"] == "dress"
    a[23] = [bool(x) for x in (pat.get("stripes"), pat.get("dots"), pat.get("band") and not dress, pat.get("panel"))]
    a[24] = bool(top["tie"]), 0, 0, 0
    return a


def _palette(m, cast):
    if len(m.materials) > SLOTS:
        raise ValueError(f"At most {SLOTS} distinct character faces in one frame")
    data = np.zeros((SLOTS, FIELDS, 4), "f4")
    for j, (spec, mood) in enumerate(m.materials):
        data[j] = _colours(spec)
        data[j, 0, 0] = cast.index(spec) + 1 if spec in cast else 0
        data[j, 25:30] = np.reshape((*mood, 0), (5, 4))
    return data


# ---------- mesh helpers ----------
def _tube(m, pts, radii, k, c, n=13, flat=1.0, R=None, uv=None):
    """Tapered brush stroke in 3D through a few points, with round ends."""
    pts, radii = np.asarray(pts, float), np.asarray(radii, float)
    s = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(pts, axis=0), axis=1), 1e-6))]
    u = np.linspace(0, s[-1], 7 * (len(pts) - 1) + 1) if len(pts) > 2 else s
    path = PchipInterpolator(s, pts)(u)
    r = PchipInterpolator(s, radii)(u)
    axis = np.gradient(path, axis=0)
    axis = unit(axis)
    ref = V(0, 0, 1) if R is None else R[:, 2]
    x = np.cross(axis, ref)
    weak = np.linalg.norm(x, axis=1) < 0.05
    x[weak] = np.cross(axis[weak], V(1, 0, 0))
    x = unit(x)
    z = np.cross(x, axis)
    cap = np.array([1.0, 0.8, 0.42, 0.02])
    out = np.array([0.0, 0.6, 0.9, 1.0]) * 0.8
    path = np.vstack((path[0] - axis[0] * r[0] * out[:0:-1, None], path, path[-1] + axis[-1] * r[-1] * out[1:, None]))
    r = np.r_[r[0] * cap[:0:-1], r, r[-1] * cap[1:]]
    x = np.vstack((x[:1],) * 3 + (x,) + (x[-1:],) * 3)
    z = np.vstack((z[:1],) * 3 + (z,) + (z[-1:],) * 3)
    a = np.linspace(0, 2 * pi, n)[None, :, None]
    q = path[:, None] + r[:, None, None] * (x[:, None] * np.sin(a) + flat * z[:, None] * np.cos(a))
    m.add(q, k, c, uv=q if uv is None else uv)


def _ring(m, o, B, y, rx, rz, r, k, c, x0=0.0):
    a = np.linspace(0, 2 * pi, 33)
    b = np.linspace(0, 2 * pi, 9)
    q = np.stack(
        (
            x0 + (rx + r * np.cos(b)[:, None]) * np.sin(a),
            np.broadcast_to(y + r * 1.5 * np.sin(b)[:, None], (9, 33)),
            (rz + r * np.cos(b)[:, None]) * np.cos(a),
        ),
        2,
    )
    m.add(q @ B.T + o, k, c, uv=q)


def _slab(m, p, size, k, c, R=eye3, e=0.42):
    """A soft-cornered box, half sizes."""
    q = roundmesh(29, 17)
    q = np.sign(q) * np.abs(q) ** e * size
    m.add(q @ R.T + p, k, c, uv=q)


def _loft(m, rows, k, c, R, p, n=21, e=0.8):
    """Closed rings along local z: (z, y0, y1, half width)."""
    a = np.linspace(0, 2 * pi, n)
    z, lo, hi, w = np.array(rows, float).T[:, :, None]
    sx, sy = (np.sign(f(a)) * np.abs(f(a)) ** e for f in (np.cos, np.sin))
    q = np.stack((w * sx, (lo + hi) / 2 + (hi - lo) / 2 * sy, np.broadcast_to(z, (len(z), n))), 2)
    m.add(q @ R.T + p, k, c, uv=q)


def _sheet(q, half):
    """Give an open patch thickness: the face on the +half side, then the other one."""
    return np.concatenate((q[::-1] + half, q - half, q[-1:] + half))


def two_bone(a, b, l1, l2, pole):
    """Two bones from a to b, joint toward the pole. Bones stretch when the target is out of reach."""
    d = b - a
    dist = max(np.linalg.norm(d), 1e-6)
    k = max(1.0, dist / (l1 + l2) * 1.0005)
    l1, l2 = l1 * k, l2 * k
    axis = d / dist
    along = np.clip((dist**2 + l1**2 - l2**2) / (2 * dist), -l1, l1)
    side = pole - axis * (pole @ axis)
    return a + axis * along + unit(side) * np.sqrt(max(0, l1**2 - along**2))


# ---------- measures ----------
@lru_cache(None)
def measure(spec):
    b = spec.data["body"]
    return SimpleNamespace(
        hip=S * 0.985 * (b["thigh"] + b["shin"] + 0.03),
        head=S * (b["torso"] + 0.035 + 0.92 * b["headR"]),
        shoulder=S * 0.84 * b["torso"],
        thigh=S * b["thigh"],
        shin=S * b["shin"],
        upper=S * b["upperArm"],
        fore=S * b["foreArm"],
        width=b["torsoW"],
        tall=b["torso"] / 0.30,
        skull=S * b["headR"] / HR,
        limb=b["limbW"],
        taper=b["taper"],
        fist=b["handSize"],
        size=(b["thigh"] + b["shin"] + b["torso"]) / 0.835,
    )


# ---------- head ----------
def _skin_point(spec, d, k=1.0):
    """Unit directions -> points of the skull in the head frame (metres, radius 0.2)."""
    shape = spec.data["head"]["shape"]
    w, hi, lo, front, back = SHAPES[shape]
    d = np.asarray(d, float)
    if shape == "square":
        d = np.sign(d) * np.abs(d) ** 0.84
        d = d / np.maximum(1, np.abs(d).max(-1, keepdims=True))
    x, y, z = np.moveaxis(d, -1, 0)
    if shape == "egg":
        x = x * np.where(y > 0, 1 - 0.13 * y, 1)
    if shape == "bean":  # full cheeks, a soft chin
        x = x * (1 - 0.05 * np.maximum(y, 0) ** 2)
        z = z + 0.05 * np.exp(-(((y + 0.45) / 0.35) ** 2)) * np.maximum(z, 0)
    q = np.stack((x * w, y * np.where(y > 0, hi, lo), z * np.where(z > 0, front, back)), -1)
    return q * HR * k


@lru_cache(None)
def head_form(spec):
    return _skin_point(spec, roundmesh(73, 47))


def _skull(m, head, H, spec, slot):
    q = head_form(spec)
    m.add(q @ H.T * measure(spec).skull + head, SKULL, slot, uv=q)


def _scalp(m, at, spec, line, k, c, scale=1.04, uv=None):
    """Hair or cloth over the skull down to a line (front, side, back heights in metres)."""
    a = np.linspace(0, 2 * pi, 65)
    ca = np.cos(a)
    front, side, back = line
    y = np.where(ca > 0, lerp(side, front, np.maximum(ca, 0) ** 0.8), lerp(side, back, np.maximum(-ca, 0) ** 0.8))
    end = np.arccos(np.clip(y / HR, -0.97, 0.97))
    th = np.linspace(1, 0.001, 18)[:, None] * end
    d = np.stack((np.sin(th) * np.sin(a), np.cos(th), np.sin(th) * np.cos(a)), 2)
    q = _skin_point(spec, d, scale)
    q = np.concatenate((_skin_point(spec, d[:1], 0.93), q))
    m.add(at(q), k, c, uv=q)


def _hair(m, at, spec, H, t, sc):
    hair = spec.data["head"]["hair"]
    st, c = hair["style"], _ink(hair["color"])
    if spec.has("headscarf"):
        return
    ribbon = _ink(hair.get("ribbon") or "#d23a2e")
    covered = any(spec.has(x) for x in ("cap", "hat", "panama", "beanie", "sunhat"))
    lines = dict(
        short=(0.145, 0.02, -0.1),
        bob=(0.1, -0.05, -0.17),
        pigtails=(0.115, 0.03, -0.12),
        long=(0.1, -0.05, -0.17),
        bun=(0.128, 0.05, -0.11),
        twobuns=(0.12, 0.05, -0.11),
        ponytail=(0.13, 0.05, -0.11),
        braid=(0.13, 0.05, -0.11),
        spiky=(0.14, 0.05, -0.08),
        curls=(0.14, 0.03, -0.11),
    )
    if st in lines:
        _scalp(m, at, spec, lines[st], HAIR, c)

    def ball(p, r, k=HAIR, col=c, R=eye3):
        m.ball(at(V(*p)), np.multiply(r, sc), k, col, H @ R, 17, 11)

    def lock(pts, w):
        _tube(m, at(np.array(pts, float)), np.multiply(w, sc), HAIR, c, R=H)

    sway = 0.012 * sin(3.1 * t)
    if st == "tufts":
        for d in (-1, 1):
            for az, y, out, drop in ((2.1, 0.06, 0.07, 0.03), (2.5, 0.03, 0.078, 0.04), (2.85, -0.005, 0.066, 0.045)):
                e = V(sin(az) * d, 0, cos(az))
                lock([e * 0.18 + V(0, y, 0), e * (0.195 + out * 0.5) + V(0, y - 0.01, 0), e * (0.2 + out) + V(0, y - drop, 0)],
                     [0.034, 0.024, 0.002])
    elif st == "bob":
        for d in (-1, 1):
            ball((0.17 * d, -0.06, -0.03), (0.052, 0.125, 0.11))
    elif st == "long":
        lock([(0, 0.0, -0.17), (0, -0.14, -0.2), (sway, -0.33, -0.17)], [0.14, 0.15, 0.09])
        for d in (-1, 1):
            lock([(0.18 * d, 0.03, -0.03), (0.2 * d, -0.13, -0.05), (0.18 * d + sway, -0.31, -0.05)], [0.05, 0.055, 0.02])
    elif st == "pigtails":
        for d in (-1, 1):
            lock([(0.185 * d, 0.04, -0.04), (0.27 * d, -0.01, -0.05), (0.31 * d + sway, -0.13, -0.05)], [0.036, 0.05, 0.012])
            ball((0.2 * d, 0.04, -0.03), (0.022, 0.034, 0.03), SOLID, ribbon)
    elif st == "bun" and not covered:
        ball((0, 0.2, -0.1), (0.075, 0.07, 0.072))
    elif st == "bun":
        ball((0, -0.02, -0.21), (0.075, 0.07, 0.065))
    elif st == "twobuns":
        for d in (-1, 1):
            ball((0.13 * d, 0.2, -0.01), (0.07, 0.068, 0.068))
            ball((0.1 * d, 0.16, -0.005), (0.038, 0.022, 0.038), SOLID, ribbon, roll(-0.7 * d))
    elif st == "ponytail":
        lock([(0, 0.13, -0.17), (0.02, 0.13, -0.27), (0.04 + sway, -0.02, -0.32), (0.05 + 2 * sway, -0.19, -0.28)],
             [0.035, 0.055, 0.058, 0.008])
        ball((0, 0.135, -0.19), (0.034, 0.034, 0.022), SOLID, ribbon)
    elif st == "braid":
        for i in range(7):
            u = i / 6
            ball((-0.165 - 0.035 * u + sway * u, 0.02 - 0.32 * u, -0.1 + 0.05 * u), (0.04 - 0.011 * u, 0.034 - 0.008 * u, 0.036 - 0.01 * u),
                 R=roll(0.5 if i % 2 else -0.5))
        ball((-0.2 + sway, -0.335, -0.05), (0.026, 0.016, 0.026), SOLID, ribbon)
        lock([(-0.2 + sway, -0.34, -0.05), (-0.205 + sway, -0.4, -0.05)], [0.018, 0.024])
    elif st == "curls":
        for i in range(26):
            y = 0.19 - 0.29 * (i / 25) ** 1.2
            a = i * 2.4
            if cos(a) > 0.25 and y < 0.13 or covered and y > 0.05:
                continue
            r = 0.2 * np.sqrt(max(0.02, 1 - (y / 0.21) ** 2))
            ball((1.06 * r * sin(a), y, 1.06 * r * cos(a)), 0.05 + 0.011 * (i * 5 % 3) / 2)
    elif st == "spiky" and not covered:
        for i in range(16):
            a = i * 2.4
            th = 0.25 + 0.9 * (i / 15) ** 0.7
            d = V(sin(th) * sin(a), cos(th), sin(th) * cos(a) - 0.12)
            lock([d * 0.17, d * 0.225, d * (0.27 + 0.014 * (i % 3)) + V(0.02, 0, 0)], [0.052, 0.034, 0.002])
    elif st == "balding":
        for d in (-1, 1):
            ball((0.165 * d, -0.005, -0.085), (0.052, 0.085, 0.1), R=rot(0.35 * d))
        ball((0, -0.03, -0.17), (0.14, 0.08, 0.05))
    elif st == "oseledets":
        lock([(0.0, 0.18, 0.04), (0.06, 0.245, 0.02), (0.17, 0.19, 0.03), (0.235 + sway, 0.03, 0.05), (0.215 + sway, -0.05, 0.06)],
             [0.028, 0.024, 0.023, 0.017, 0.003])


def _headwear(m, at, spec, slot, H, sc, t):
    def ball(p, r, k, c, R=eye3):
        m.ball(at(V(*p)), np.multiply(r, sc), k, c, H @ R, 25, 13)

    def shape(r, y, k, c, R=eye3, o=(0, 0, 0), depth=1.0):
        w = SHAPES[spec.data["head"]["shape"]]
        q = lathe(np.array(r) * max(w[0], 0.94), y, 49)
        q[:, :, 2] *= depth
        m.add(at(q @ R.T + V(*o)), k, c, uv=q)

    top = 0.2 * SHAPES[spec.data["head"]["shape"]][1]
    if a := spec.has("cap"):
        dark = _ink(a.get("dark") or tint(a["color"], "#1a1430", 0.3))
        _scalp(m, at, spec, (0.108, 0.092, 0.06), HAT, slot, 1.075)
        ball((0, top * 1.08, 0), (0.018, 0.011, 0.018), SOLID, _ink(a["color"]))
        # A curved peak: a crescent around the forehead that thins out at the temples.
        a1, s = np.meshgrid(np.linspace(-1.2, 1.2, 33), np.linspace(0, 1, 9))
        out = 0.155 * s * np.cos(a1 * pi / 2.4) ** 0.7
        q = np.stack((0.204 * np.sin(a1), 0.112 - 0.2 * out - 0.022 * (a1 / 1.2) ** 2, 0.206 * np.cos(a1) + out), 2)
        m.add(at(_sheet(q, V(0, 0.01, 0))), SOLID, dark, closed=False)
    if a := spec.has("beanie"):
        c = a.get("color", "#c0392b")
        _scalp(m, at, spec, (0.09, 0.08, 0.05), HAT, slot, 1.12)
        shape([0.18, 0.206, 0.22, 0.226, 0.22, 0.206, 0.18], [0.062, 0.064, 0.076, 0.098, 0.12, 0.132, 0.134], SOLID, _ink(tint(c, "#000000", 0.14)))
        if a.get("pom") is not False:
            ball((0, top * 1.12 + 0.035, 0), 0.047, SOLID, _ink(a.get("pomColor", "#f6efe2")))
    if a := spec.has("beret"):
        R = roll(-(a.get("tilt") or -0.14))
        q = roundmesh(41, 17) * V(0.255, 0.075, 0.25)
        m.add(at((q + V(-0.012, 0.185, -0.015)) @ R.T), HAT, slot, uv=q)
        _tube(m, at(np.array([(-0.01, 0.25, -0.015), (0, 0.3, -0.015)]) @ R.T), np.array([0.009, 0.007]) * sc, LIMB, 0, R=H)
    if a := spec.has("hat"):
        c = a.get("color", "#4a3a32")
        shape([0.19, 0.2, 0.19, 0.165, 0.1, 0.001], [0.1, 0.1, 0.22, 0.285, 0.315, 0.318], HAT, slot)
        shape([0.19, 0.206, 0.203, 0.19], [0.098, 0.098, 0.15, 0.15], SOLID, _ink(a.get("band", "#d23a2e")))
        shape([0.01, 0.32, 0.335, 0.32, 0.01], [0.085, 0.09, 0.1, 0.11, 0.112], SOLID, _ink(tint(c, "#000000", 0.22)))
    if a := spec.has("panama"):
        c = a.get("color", "#e8dcae")
        shape([0.19, 0.205, 0.196, 0.165, 0.09, 0.001], [0.1, 0.1, 0.21, 0.28, 0.305, 0.31], HAT, slot)
        if a.get("band"):
            shape([0.19, 0.21, 0.208, 0.19], [0.104, 0.104, 0.146, 0.146], SOLID, _ink(a["band"]))
        shape([0.19, 0.3, 0.315, 0.205, 0.19], [0.09, 0.055, 0.065, 0.118, 0.118], SOLID, _ink(tint(c, "#6e5a3a", 0.18)))
    if a := spec.has("sunhat"):
        c = a.get("color", "#f0d9a0")
        R = roll(a.get("tilt", 0.08))
        shape([0.17, 0.2, 0.18, 0.13, 0.06, 0.001], [0.11, 0.11, 0.22, 0.27, 0.288, 0.29], HAT, slot, R)
        shape([0.17, 0.206, 0.204, 0.17], [0.118, 0.118, 0.168, 0.168], SOLID, _ink(a.get("band", "#d63a7a")), R)
        shape([0.17, 0.43, 0.45, 0.2, 0.17], [0.09, 0.035, 0.05, 0.125, 0.125], SOLID, _ink(tint(c, "#8a6a3a", 0.12)), R)
        _flower(m, at, H, sc, V(-0.12, 0.15, 0.18), 0.036, a.get("flower", "#f3c04a"), 1)
    if a := spec.has("headscarf"):
        c = _ink(a.get("color", "#c0392b"))
        a1, th = np.meshgrid(np.linspace(0, 2 * pi, 61), np.linspace(pi - 0.001, 0.86, 21))
        d = np.stack((np.sin(th) * np.sin(-a1), np.sin(th) * np.cos(a1), np.cos(th)), 2)
        q = _skin_point(spec, d, 1.13) + V(0, 0.006, 0)
        q = np.concatenate((q, _skin_point(spec, d[-1:], 1.0)))
        m.add(at(q), HAT, slot, uv=q)
        ball((0, -0.225, 0.07), (0.036, 0.03, 0.03), SOLID, c)
        for d in (-1, 1):
            _tube(m, at(np.array([(0.01 * d, -0.225, 0.08), (0.05 * d, -0.29, 0.1), (0.075 * d, -0.35, 0.09)])),
                  np.array([0.014, 0.03, 0.012]) * sc, SOLID, c, R=H, flat=0.5)
    if a := spec.has("wreath"):
        flowers = a.get("flowers") or "#e0463a #f3c04a #e0463a #5b7fd6 #f6efe2 #e0463a #f3c04a #e0463a".split()
        n = 13
        for i in range(n):
            g = 2 * pi * i / n
            p = V(0.205 * sin(g), 0.115 + 0.02 * cos(g), 0.205 * cos(g))
            ball(p + V(0.02 * cos(g), -0.016, -0.02 * sin(g)), (0.036, 0.016, 0.02), SOLID, _ink("#3f7a3a"), rot(g))
            _flower(m, at, H, sc, p, 0.036 + 0.008 * (i % 2), flowers[i % len(flowers)], i)
        for i, c in enumerate(a.get("ribbons") or ["#d23a2e", "#f3c04a", "#2f62c4", "#3f8a4a"]):
            x = -0.11 + 0.07 * i
            w = 0.02 * sin(4 * t + i)
            _tube(m, at(np.array([(x, 0.09, -0.19), (x * 1.3 + w, -0.12, -0.26), (x * 1.5 + 2 * w, -0.34 - 0.03 * i, -0.24)])),
                  np.array([0.014, 0.017, 0.014]) * sc, SOLID, _ink(c), n=9, R=H, flat=0.35)


def _flower(m, at, H, sc, p, r, colour, i):
    N = align(unit(p * V(1, 0.4, 1)))
    for k in range(5):
        b = k * 2 * pi / 5 + i
        m.ball(at(p + N @ V(cos(b), 0.2, sin(b)) * r * 0.55), V(0.5, 0.26, 0.4) * r * sc, SOLID, _ink(colour), H @ N @ rot(-b), 9, 7)
    m.ball(at(p + N @ V(0, 0.45, 0) * r), 0.26 * r * sc, SOLID, _ink("#f3c04a"), n=9, m=7)


def _head(m, head, H, spec, slot, t):
    sc = measure(spec).skull

    def at(q):
        return np.asarray(q) @ H.T * sc + head

    _skull(m, head, H, spec, slot)
    d = spec.data
    st, extras = d["head"]["hair"]["style"], d["face"].get("extras", [])
    if not spec.has("headscarf") and st not in ("bob", "long"):
        w = SHAPES[d["head"]["shape"]][0] * HR
        for s in (-1, 1):
            m.ball(at(V(s * (w + 0.006), -0.012, -0.01)), V(0.022, 0.046, 0.036) * sc, SOLID, _ink(tint(d["head"]["skin"], "#a06a50", 0.14)),
                   H @ rot(0.3 * s), 17, 11)
    beard = _ink(d["head"]["hair"].get("beard") or d["head"]["hair"].get("moustache") or d["head"]["hair"]["color"])
    chin = -HR * SHAPES[d["head"]["shape"]][2]
    if "beard" in extras:
        m.ball(at(V(0, chin + 0.02, 0.075)), V(0.128, 0.068, 0.105) * sc, HAIR, beard, H, 25, 13)
    if "goatee" in extras:
        m.ball(at(V(0, chin + 0.012, 0.115)), V(0.036, 0.045, 0.035) * sc, HAIR, beard, H, 17, 11)
    k = 1 if "moustache" in extras else 0.55 if "moustache-small" in extras else 0
    if k:
        z = _skin_point(spec, unit(V(0, -0.3, 1)))[2]
        for s in (-1, 1):
            q = np.array([(0.004 * s, -0.05, z), (0.05 * k * s, -0.047, z - 0.004), (0.092 * k * s, -0.047 - 0.05 * k, z - 0.024 * k)])
            _tube(m, at(q), np.array([0.012, 0.02 * k + 0.003, 0.004]) * sc, HAIR, beard, n=9, R=H)
    _hair(m, at, spec, H, t, sc)
    _headwear(m, at, spec, slot, H, sc, t)


# ---------- body ----------
_TOP_Y = [-0.056, -0.055, -0.046, 0.03, 0.1, 0.215, 0.285, 0.312, 0.318]
_TOP_R = [0.001, 0.104, 0.109, 0.105, 0.101, 0.103, 0.082, 0.045, 0.001]
_DROP = dict(hoodie=0.015, jacket=0.03, vyshyvanka=0.015)
_FLARE = dict(hoodie=0.03, jacket=0.05, vyshyvanka=0.06)


def _torso(m, hip, B, spec, slot, t, swing=0.0):
    b, d = measure(spec), spec.data
    top, bottom = d["clothes"]["top"], d["clothes"]["bottom"]
    kind = top["type"]

    def at(q):
        return np.asarray(q) * V(b.width, b.tall, b.width) @ B.T * S + hip

    def lath(r, y, k, c, depth=0.84, n=49):
        q = lathe(r, y, n)
        q[:, :, 2] *= depth
        m.add(at(q), k, c, uv=q)

    skirt = kind == "dress" or bottom["type"] == "skirt"
    if not skirt:
        lath([0.001, 0.07, 0.097, 0.1, 0.09], [-0.115, -0.11, -0.075, -0.03, 0.03], SOLID, _ink(bottom["color"]))
    if kind == "none":
        lath([0.001, 0.05, 0.075, 0.05, 0.001], [0, 0.01, 0.17, 0.29, 0.31], SOLID, _ink(d["head"]["skin"]))
    else:
        y, r = np.array(_TOP_Y), np.array(_TOP_R)
        r = r * np.where(y < 0.12, 1 + _FLARE.get(kind, 0) * (0.12 - y) / 0.2, 1)
        y = np.where(y < 0, y - (0 if spec.has("sash") else _DROP.get(kind, 0)), y)
        lath(r, y, TORSO, slot)
    if skirt:
        # The hem opens with the stride, so the legs stay inside the cloth.
        size = bottom.get("length") or 0.36
        flare = 0.1 + (bottom.get("flare") or 0.0) / b.width
        u = np.linspace(0, 1, 9)
        r = lerp(0.1, flare, u**0.85)
        q = lathe(np.r_[0.03, r[::-1], 0.09], np.r_[0.05 - size, (0.07 - size * u)[::-1], 0.075], 49)
        reach = np.maximum(0.84, 0.84 + (swing / (S * b.width * flare) - 0.84) * np.r_[1, u[::-1], 0])
        q[:, :, 2] *= np.minimum(reach, 1.9)[:, None]
        folds = 0.006 * np.r_[1, u[::-1], 0][:, None] * np.cos(np.linspace(0, 2 * pi, 49) * 9)
        q[:, :, [0, 2]] *= (1 + folds / flare)[:, :, None]
        dress = kind == "dress"
        m.add(at(q), TORSO if dress else SOLID, slot if dress else _ink(bottom["color"]), uv=q)
        if (top.get("pattern", {}) if dress else bottom).get("band"):
            p = np.concatenate((q[1:4], q[3:4] * V(0.96, 1, 0.96))) * V(1.025, 1, 1.025)
            p[:, :, 1] = (0.062 - size + np.array([0, 0.018, 0.04, 0.041]))[:, None]
            uv = np.zeros_like(p)
            uv[:, :, 0] = np.linspace(0, 24, 49)
            uv[:, :, 1] = np.array([0, 0.45, 1, 1])[:, None]
            m.add(at(p), BAND, slot, uv=uv)
    m.rod(at(V(0, 0.29, 0)), at(V(0, 0.36 / b.tall + 0.02, 0.01)), 0.026 * S * b.limb, LIMB, 0)
    if kind == "hoodie":
        dark = _ink(top["dark"])
        m.ball(at(V(0, 0.3, -0.075)), V(0.105 * b.width, 0.06, 0.07) * S, SOLID, dark, B, 25, 13)
        _slab(m, at(V(0, 0.0, 0.082)), V(0.062 * b.width, 0.042, 0.018) * S, SOLID, dark, B)
        for s in (-1, 1):
            _tube(m, at(np.array([(0.022 * s, 0.285, 0.077), (0.026 * s, 0.22, 0.092), (0.024 * s, 0.17, 0.09)])),
                  np.array([0.0035, 0.0035, 0.005]) * S, DETAIL, _ink(top["shirt"]), n=8, R=B)
    # Accessories worn on the body.
    if a := spec.has("sash"):
        c = _ink(a.get("color", "#c0262d"))
        lath([0.09, 0.114, 0.119, 0.114, 0.09], [-0.026, -0.024, 0.014, 0.052, 0.054], SOLID, c)
        for i, ln in enumerate((0.15, 0.115)):
            x, w = 0.05 + 0.032 * i, 0.008 * sin(3 * t + i)
            _tube(m, at(np.array([(x, 0.01, 0.1), (x + 0.008 + w, 0.01 - ln * 0.6, 0.112), (x + 0.012 + w, 0.01 - ln, 0.108)])),
                  np.array([0.011, 0.014, 0.017]) * S, SOLID, c, n=9, R=B, flat=0.45)
    if a := spec.has("scarf"):
        c = _ink(a.get("color", "#d23a2e"))
        _ring(m, at(V(0, 0.315, 0)), B, 0, 0.066 * S * b.width, 0.06 * S * b.width, 0.026 * S, SOLID, c)
        w = 0.02 * sin(5 * t)
        _tube(m, at(np.array([(0.04, 0.3, 0.075), (0.055, 0.2, 0.108), (0.05, 0.11, 0.106)])), np.array([0.022, 0.027, 0.024]) * S, SOLID, c, n=9, R=B, flat=0.4)
        if a.get("tail") is not False and not spec.has("backpack") and not spec.has("cape"):
            _tube(m, at(np.array([(-0.03, 0.31, -0.07), (-0.06 + w, 0.24, -0.17), (-0.05 + 2 * w, 0.17, -0.27)])), np.array([0.022, 0.028, 0.026]) * S, SOLID, c, n=9, R=B, flat=0.4)
    if a := spec.has("backpack"):
        c = a.get("color", "#3f7a3a")
        _slab(m, at(V(0, 0.14, -0.14)), V(0.09 * b.width, 0.135 * b.tall, 0.06) * S, SOLID, _ink(c), B)
        _slab(m, at(V(0, 0.08, -0.2)), V(0.06 * b.width, 0.05 * b.tall, 0.022) * S, SOLID, _ink(tint(c, "#000000", 0.15)), B)
        for s in (-1, 1):
            _tube(m, at(np.array([(0.055 * s, 0.29, -0.06), (0.06 * s, 0.275, 0.065), (0.07 * s, 0.16, 0.093), (0.088 * s, 0.05, 0.03)])),
                  np.array([0.012, 0.013, 0.013, 0.01]) * S, SOLID, _ink(a.get("strap") or tint(c, "#000000", 0.25)), n=9, R=B, flat=0.6)
    if a := spec.has("bag"):
        c = a.get("color", "#8d5e31")
        strap = _ink(tint(c, "#000000", 0.3))
        for s in (-1, 1):
            _tube(m, at(np.array([(0.07, 0.29, 0.01), (0.01, 0.19, 0.095 * s), (-0.07, 0.07, 0.083 * s), (-0.115, 0.0, 0.03 * s)])),
                  np.full(4, 0.008) * S, SOLID, strap, n=8, R=B)
        o = V(-0.15, -0.03, 0)
        _slab(m, at(o), V(0.028, 0.075, 0.075) * S, SOLID, _ink(c), B)
        _slab(m, at(o + V(-0.006, 0.035, 0)), V(0.027, 0.034, 0.079) * S, SOLID, _ink(tint(c, "#ffffff", 0.12)), B)
    if a := spec.has("cape"):
        u, s = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(0, 1, 15))
        wave = s * (0.03 * np.sin(5 * u + 4 * t) + 0.02 * np.sin(6 * s - 5 * t))
        q = np.stack((u * (0.085 + 0.13 * s), 0.325 - (a.get("length") or 0.6) * s, -0.075 * (1 - 0.55 * u**2) - 0.14 * s + wave), 2)
        m.add(at(_sheet(q[:, ::-1], V(0, 0, -0.008))), SOLID, _ink(a.get("color", "#b8322a")), closed=False)
        _ring(m, at(V(0, 0.312, 0)), B, 0, 0.06 * S * b.width, 0.055 * S * b.width, 0.012 * S, SOLID, _ink(a.get("color", "#b8322a")))


def _clear(spec, q, d, swing, gap):
    """Push a hand or elbow (body frame, metres) out of the torso, skirt, trousers and bag."""
    b, c = measure(spec), spec.data["clothes"]
    y, w = q[1] / b.tall, 0.11
    deep = 0.092
    if c["top"]["type"] == "dress" or c["bottom"]["type"] == "skirt":
        size = c["bottom"].get("length") or 0.36
        u = np.clip((0.07 - y) / size, 0, 1)
        w = max(w, lerp(0.1, 0.1 + (c["bottom"].get("flare") or 0) / b.width, u**0.85)) if y > 0.02 - size else 0.06
        deep = max(0.84 * w, min(swing / (S * b.width), 1.6 * w) * u)
    elif y < 0:
        w = 0.14 if c["bottom"]["type"] == "sharovary" else 0.115
    if d < 0 and spec.has("bag") and -0.17 < y < 0.11:
        w = max(w, 0.18 / b.width)
    w, deep = w * b.width + gap, deep * b.width + gap
    if abs(q[2]) < deep and y < 0.33:
        side = w * np.sqrt(1 - (q[2] / deep) ** 2)
        if abs(q[0]) < side:
            # The nearer way out: around the side, or forward when the hand is in front.
            front = deep * np.sqrt(max(0, 1 - (q[0] / w) ** 2))
            if q[2] > 0 and front - q[2] < side - q[0] * d:
                return V(q[0], q[1], front)
            return V(side * d, q[1], q[2])
    return q


def outfit(m, hip, B, head, H, spec, expression=None, t=0.0):
    """Torso and head for a custom rig. measure(spec) gives the hip, head and shoulder heights."""
    slot = _material(m, spec, expression)
    _torso(m, hip, B, spec, slot, t)
    _head(m, head, H, spec, slot, t)


def limb(m, a, joint, b, spec=None, arm=False):
    """Black brush-stroke limb: thick at the root, pinched mid-bone, thin at the wrist or ankle."""
    k = measure(spec) if spec else SimpleNamespace(limb=1.0, taper=1.0)
    w = V(0.044, 0.038, 0.042, 0.036, 0.03 * k.taper) if arm else V(0.058, 0.046, 0.052, 0.042, 0.034 * k.taper)
    # Round the joint a little: the ink line bends, it does not break.
    p = np.array([a, lerp(a, joint, 0.55), joint, lerp(joint, b, 0.45), b])
    p[2] = 0.86 * p[2] + 0.07 * (p[1] + p[3])
    _tube(m, p, w * S * k.limb / 2, LIMB, 0, n=11)


def mitten(m, hand, elbow, d, B, spec=None):
    r = S * 0.037 * (measure(spec).fist if spec else 1)
    arm = unit(hand - elbow)
    c = hand + arm * 0.4 * r
    m.ball(c, V(0.95, 1.15, 0.95) * r, LIMB, 2, align(arm), 17, 11)
    side = -B[:, 0] * d * 0.5 + B[:, 2] * 0.7
    side = unit(side - arm * (side @ arm))
    m.ball(c + side * 0.86 * r + arm * 0.1 * r, 0.46 * r, LIMB, 2, n=11, m=8)


def fringe(m, q, B, o, k, c):
    for j in range(6):
        a = lerp(q[-1, 0], q[-1, 1], (j + 0.5) / 6)
        b = a + unit(a - lerp(q[-2, 0], q[-2, 1], (j + 0.5) / 6)) * (0.084 + 0.016 * sin(4 * j))
        m.rod(o + B @ a, o + B @ b, 0.009, k, c, 7)


def _sleeve(m, sh, elbow, hand, B, spec):
    top = spec.data["clothes"]["top"]
    if top["type"] == "none":
        return
    b = measure(spec)
    k, c = np.sqrt(b.width) * S, _ink(top["color"])
    short = top["type"] in ("tee", "dress")
    u1, u2 = unit(elbow - sh), unit(hand - elbow)
    fore = np.linalg.norm(hand - elbow)
    if short:
        end = sh + u1 * min(0.128 * S, 0.8 * np.linalg.norm(elbow - sh))
        _tube(m, [sh - u1 * 0.01, lerp(sh, end, 0.5), end], np.array([0.043, 0.05, 0.051]) * k, SOLID, c, R=B)
        axis, r = u1, 0.051
    else:
        end = elbow + u2 * max(fore * 0.5, fore - 0.055 * S)
        _tube(m, [sh, lerp(sh, elbow, 0.6), elbow, lerp(elbow, end, 0.6), end],
              np.array([0.044, 0.045, 0.043, 0.04, 0.042]) * k, SOLID, c, R=B)
        axis, r = u2, 0.042
    if top.get("pattern", {}).get("cuffs"):
        p = lathe(np.array([0.9, 1.1, 1.1, 0.9]) * r * k, np.array([-0.014, -0.013, 0.005, 0.006]) * S, 17)
        m.add(p @ align(axis).T + end, SOLID, _ink(spec.data["palette"]["ornament"]))


def _trousers(m, thigh, knee, ankle, spec):
    c = spec.data["clothes"]["bottom"]
    kind = c["type"]
    if kind in ("skirt", "none") or spec.data["clothes"]["top"]["type"] == "dress":
        return
    b, col = measure(spec), _ink(c["color"])
    u1, u2 = unit(knee - thigh), unit(ankle - knee)
    w = S * max(1, 0.85 * b.width)
    if kind == "shorts":
        end = thigh + u1 * min(0.158 * S, 0.68 * b.thigh)
        _tube(m, [thigh, lerp(thigh, end, 0.5), end], np.array([0.053, 0.06, 0.066]) * w, SOLID, col)
        m.add(lathe(np.array([0.9, 1.07, 1.07, 0.9]) * 0.066 * w, np.array([-0.02, -0.019, 0.006, 0.007]) * S, 21) @ align(u1).T + end,
              SOLID, _ink(tint(c["color"], "#fff2dc", 0.2)))
    elif kind == "trousers":
        end = ankle - u2 * 0.03 * S
        _tube(m, [thigh, lerp(thigh, knee, 0.6), knee, end], np.array([0.054, 0.053, 0.05, 0.048]) * w, SOLID, col)
    else:
        end = ankle - u2 * 0.085 * S
        _tube(m, [thigh, lerp(thigh, knee, 0.7), lerp(knee, end, 0.5), lerp(knee, end, 0.86), end],
              np.array([0.06, 0.084, 0.09, 0.07, 0.034]) * w, SOLID, col)


def leg(m, thigh, knee, ankle, spec):
    """A limb with its shorts or trouser leg, for custom rigs."""
    limb(m, thigh, knee, ankle, spec)
    _trousers(m, thigh, knee, ankle, spec)


def arm(m, sh, elbow, hand, d, B, spec):
    """A limb with its sleeve and fist, for custom rigs."""
    limb(m, sh, elbow, hand, spec, arm=True)
    mitten(m, hand, elbow, d, B, spec)
    _sleeve(m, sh, elbow, hand, B, spec)


def shoe(m, foot, R, ankle, knee, spec):
    """Shoe lengths follow stickman-ink-films: 6 cm behind the ankle, 11 cm ahead."""
    c = spec.data["clothes"]["shoes"]
    kind = c["type"]
    k = S * (0.86 + 0.14 * min(1.2, measure(spec).size))
    base = _ink(c["color"])

    def rows(a):
        return [(z * k, lo * k, hi * k, w * k) for z, lo, hi, w in a]

    if kind == "barefoot":
        p = np.array([(0, 0.02, -0.03), (0, 0.02, 0.03), (0, 0.016, 0.085)]) * k
        return _tube(m, p @ R.T + foot, np.array([0.019, 0.02, 0.016]) * k, LIMB, 2, R=R)
    upper = dict(
        sneakers=[(-0.062, 0.01, 0.02, 0.006), (-0.06, 0.008, 0.06, 0.028), (-0.04, 0.008, 0.088, 0.036), (-0.008, 0.008, 0.094, 0.038),
                  (0.02, 0.008, 0.08, 0.041), (0.055, 0.008, 0.058, 0.045), (0.09, 0.008, 0.044, 0.041), (0.108, 0.01, 0.03, 0.022), (0.112, 0.014, 0.02, 0.004)],
        shoes=[(-0.056, 0.01, 0.02, 0.006), (-0.054, 0.006, 0.045, 0.026), (-0.032, 0.006, 0.068, 0.034), (0.015, 0.006, 0.06, 0.037),
               (0.06, 0.006, 0.046, 0.041), (0.09, 0.006, 0.034, 0.034), (0.102, 0.01, 0.018, 0.006)],
    )
    upper["boots"] = upper["sneakers"]
    _loft(m, rows(upper[kind]), SOLID, base, R, foot)
    sole = [(-0.068, 0.002, 0.012, 0.012), (-0.064, 0, 0.022, 0.033), (-0.02, 0, 0.022, 0.041), (0.055, 0, 0.022, 0.05), (0.095, 0, 0.022, 0.045), (0.116, 0.002, 0.018, 0.016)]
    dark = tint(c["color"], "#000000", 0.45)
    _loft(m, rows(sole), SOLID, _ink(c["sole"] if kind == "sneakers" else dark), R, foot, e=0.5)
    if kind == "sneakers":
        def at(p):
            return np.array(p) * k @ R.T + foot

        accent = _ink(c.get("accent") or spec.data["clothes"]["top"]["color"])
        cap = spec.has("cap")
        lace = _ink(c.get("lace") or (cap["color"] if cap else "#e8a12a"))
        for s in (-1, 1):
            _tube(m, at([(0.0365 * s, 0.045, -0.035), (0.0405 * s, 0.034, 0.008), (0.0425 * s, 0.045, 0.045)]), np.array([0.003, 0.006, 0.002]) * k, DETAIL, accent, n=7, R=R)
        for i in range(3):
            y, z = 0.09 - 0.012 * i, 0.006 + 0.019 * i
            m.rod(at((-0.017, y, z)), at((0.017, y, z)), 0.0045 * k, DETAIL, lace, 7)
    elif kind == "boots":
        u = unit(knee - ankle)
        w = 0.047 * S * max(1, 0.8 * measure(spec).width)
        _tube(m, [ankle, ankle + u * 0.075 * S, ankle + u * 0.15 * S], [w * 0.86, w * 0.95, w * 1.05], SOLID, base)
        m.add(lathe(np.array([0.9, 1.16, 1.16, 0.9]) * w, np.array([-0.01, -0.009, 0.011, 0.012]) * S, 21) @ align(u).T + ankle + u * 0.16 * S, SOLID, _ink(tint(c["color"], "#000000", 0.3)))


def pose(
    m,
    t,
    spec,
    o,
    yaw=0,
    turn=0,
    nod=0,
    lean=0,
    bank=0,
    feet=None,
    bob=0,
    hands=None,
    id=None,
    expression=None,
):
    slot = _material(m, spec, expression)
    b = measure(spec)
    o = np.asarray(o)
    A = rot(yaw)
    B = A @ roll(bank) @ tilt(lean)
    phase = sum(map(ord, spec.name)) % 13
    H = A @ rot(turn) @ roll(bank * 1.1 + 0.043 * sin(t * 4 + phase)) @ tilt(nod)
    hip = o + A @ V(0.031 * sin(t * 4 + phase), b.hip + 0.014 * sin(t * 6 + phase) + bob * b.size, 0)
    head = hip + B @ V(0, b.head, 0.02 * S)

    def body(x, y, z):
        return hip + B @ V(x, y, z)

    swing = 0.0
    for i, d in enumerate([-1, 1]):
        foot, anchor, *angle = (o + A @ V(0.194 * d * b.size, 0, 0.056 * d), 0) if feet is None else feet[i]
        footA = angle[0] if angle else A
        toe = foot + footA @ V(0.086 * d, 0, 0.205)
        ankle = foot + up * 0.045 * S
        thigh = body(d * 0.046 * S * b.width, 0.0, 0)
        knee = two_bone(thigh, ankle, b.thigh, b.shin, A @ V(0.12 * d, 0, 1))
        swing = max(swing, abs((knee - hip) @ A[:, 2]) * 1.15 + 0.03 * S)
        leg(m, thigh, knee, ankle, spec)
        shoe(m, foot, footA @ rot(0.39 * d), ankle, knee, spec)
        m.soles.append((foot, toe))
        if anchor is not None:
            m.contacts.append((id or spec.name, d, anchor, foot, toe))
    for i, d in enumerate([-1, 1]):
        sh = body(0.088 * S * b.width * d, b.shoulder, 0)
        hand = (
            hands[i]
            if hands is not None and hands[i] is not None
            else body(d * S * (0.1 * b.width + 0.07), b.shoulder - 0.9 * (b.upper + b.fore) + 0.03 * sin(5 * t + d), 0.05 * S)
        )
        fist = 0.045 * b.fist
        hand = hip + B @ _clear(spec, (hand - hip) @ B / S, d, swing, fist) * S
        elbow = two_bone(sh, hand, b.upper, b.fore, B @ V(0.35 * d, -0.35, -1))
        elbow = hip + B @ _clear(spec, (elbow - hip) @ B / S, d, swing, 0.028) * S
        arm(m, sh, elbow, hand, d, B, spec)
        if d == -1 and (a := spec.has("cane")):
            c = _ink(a.get("color", "#8d5e31"))
            tip = hand + A @ V(-0.02, 0, 0.14)
            tip[1] = o[1] + 0.02
            knob = hand + V(0, 0.09, 0)
            _tube(m, [tip, lerp(tip, knob, 0.5), knob], [0.028, 0.03, 0.03], SOLID, c, n=9)
            _tube(m, [knob, knob + A @ V(0, 0.09, 0.05), knob + A @ V(0, 0.07, 0.15), knob + A @ V(0, 0.0, 0.17)], np.full(4, 0.03), SOLID, c, n=9)
    _torso(m, hip, B, spec, slot, t, swing)
    _head(m, head, H, spec, slot, t)
    return head, H
