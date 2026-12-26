"""Hats, uniforms and gear for roles: doctor, police officer, knight, astronaut and so on.

Each entry is an accessory of the character spec: {"type": "chefhat", "color": "#f6efe2"}. Lengths are metres, as in __init__.
"""

from math import cos, pi, sin

import numpy as np

from ..core import V, align, eye3, lathe, lerp, roll, rot, tilt, unit

HEAD = ("crown hardhat firehat chefhat peaked tophat cowboy pirate wizard santa knight spacehelmet headphones nursecap bunnyears catears "
        "horns halo bow eyepatch headband graduation partyhat sporthelmet goggles mask ninja veil turban").split()
BODY = "apron coat vest tie bowtie medal necklace stethoscope armor badge airtank wings toolbelt lifebelt quiver".split()
# These sit over the crown of the head, so buns and spikes go away.
COVER = "hardhat firehat chefhat peaked tophat cowboy pirate wizard santa knight spacehelmet sporthelmet ninja turban graduation".split()
HIDE = ("ninja", "knight", "spacehelmet", "turban")  # no hair or ears outside


def _two(outer, inner):
    """A shell with an outer and an inner face."""
    return np.concatenate((outer[::-1], inner, outer[-1:]))


def head(m, at, spec, H, sc, t):
    from . import DETAIL, HAIR, KNIT, LEATHER, SHAPES, SOLID, _flower, _ink, _scalp, _sheet, _skin_point, _tube, _turns, tint

    form = SHAPES[spec.data["head"]["shape"]]
    wide, top = max(form[0], 0.94), 0.2 * form[1]

    def ball(p, r, c, R=eye3, k=SOLID, n=21, rows=13):
        m.ball(at(V(*p)), np.broadcast_to(np.multiply(r, sc), 3), k, _ink(c), H @ R, n, rows)

    def turn(r, y, c, R=eye3, o=(0, 0, 0), k=SOLID, stuff=0, n=49, depth=1.0, fit=True):
        q = lathe(np.array(r, float) * (wide if fit else 1), y, n)
        q[:, :, 2] *= depth
        m.add(at(q @ R.T + V(*o)), k, _ink(c), uv=_turns(q, stuff))

    def tube(p, r, c, flat=1.0, k=SOLID, stuff=0, n=11, R=eye3):
        p = np.array(p, float)
        m_r = np.broadcast_to(np.asarray(r, float), len(p)) * sc
        _tube(m, at(p @ R.T), m_r, k, _ink(c), n=n, R=H @ R, flat=flat, stuff=stuff)

    def dome(line, c, scale, stuff=0):
        """A shell over the skull down to (front, side, back)."""
        _scalp(m, at, spec, line, SOLID, _ink(c), scale)

    def skin(x, y, k=1.04):
        return _skin_point(spec, unit(V(x, y, np.sqrt(max(0.002, 0.04 - x * x - y * y)))), k)

    def star(p, r, c, R=eye3):
        a = np.arange(11) * pi / 5
        q = np.stack((np.sin(a), np.cos(a), 0 * a), 1) * np.where(np.arange(11) % 2, 0.45, 1.0)[:, None] * r
        rows = np.stack([q * 0.001 + V(0, 0, 0.5 * r), q * 0.75 + V(0, 0, 0.26 * r), q, q - V(0, 0, 0.1 * r)])
        m.add(at((rows @ R.T + V(*p))[:, ::-1]), DETAIL, _ink(c))

    if a := spec.has("crown"):
        c, gem = a.get("color", "#f0b92e"), a.get("gem", "#d23a4a")
        turn([0.17, 0.2, 0.206, 0.206, 0.2, 0.17], [0.098, 0.096, 0.102, 0.142, 0.148, 0.148], c)
        turn([0.195, 0.214, 0.214, 0.195], [0.099, 0.1, 0.111, 0.112], tint(c, "#8a4a10", 0.35), k=DETAIL)
        for i in range(8):
            g = i * pi / 4
            e = V(sin(g) * wide, 0, cos(g))
            s = V(cos(g) * wide, 0, -sin(g))
            tall = 0.1 if i % 2 == 0 else 0.072
            p = [e * 0.2 + V(0, 0.138, 0), e * 0.207 + V(0, 0.138 + tall * 0.55, 0), e * 0.215 + V(0, 0.138 + tall, 0)]
            q = np.stack([np.stack([o + s * w * x for x in np.linspace(-1, 1, 5)]) for o, w in zip(p, (0.076, 0.034, 0.004))])
            m.add(at(_sheet(q, e * 0.005)), SOLID, _ink(c), closed=False)
            ball(p[-1] + V(0, 0.01, 0), 0.0155, "#fff2c0" if i % 2 else c)
            ball(e * 0.209 + V(0, 0.125, 0), (0.014, 0.014, 0.008), gem if i % 2 == 0 else "#4aa0d8", align(e) @ tilt(pi / 2) @ tilt(-pi / 2) @ tilt(pi / 2), DETAIL)
    if a := spec.has("hardhat"):
        c = a.get("color", "#f2b51f")
        dome((0.1, 0.075, 0.05), c, 1.15)
        for x in (-0.055, 0, 0.055):  # ribs
            b = np.linspace(-1.05, 1.2, 9)
            tube([(x * (1 - 0.1 * abs(q)), top * 1.16 * cos(q) + 0.004, 0.232 * sin(q)) for q in b], [0.004, 0.012, 0.014, 0.014, 0.014, 0.014, 0.014, 0.012, 0.004], c)
        turn([0.2, 0.237, 0.243, 0.232, 0.2], [0.078, 0.076, 0.083, 0.092, 0.092], tint(c, "#8a4a10", 0.14))
        g = np.linspace(-1.1, 1.1, 21)
        s = np.linspace(0, 1, 5)[:, None]
        out = 0.09 * s * np.cos(g * pi / 2.3) ** 0.8
        q = np.stack(((0.232 + 0.2 * out) * np.sin(g) * wide, 0.088 - 0.25 * out, 0.23 * np.cos(g) + out), 2)
        m.add(at(_sheet(q, V(0, 0.006, 0))), SOLID, _ink(c), closed=False)
        if a.get("lamp"):
            turn([0.001, 0.034, 0.038, 0.03, 0.001], [0, 0, 0.03, 0.036, 0.036], "#4a4d5c", tilt(pi / 2), (0, 0.17, 0.215), fit=False)
            ball((0, 0.17, 0.25), (0.026, 0.026, 0.01), "#fff2a8")
    if a := spec.has("firehat"):
        c = a.get("color", "#cf2e26")
        dome((0.1, 0.075, 0.03), c, 1.13)
        q = np.linspace(-1.3, 1.35, 13)
        tube([(0, (top * 1.13 + 0.024 * cos(b)) * cos(b), 0.24 * sin(b)) for b in q], 0.016, tint(c, "#000000", 0.25))
        g = np.linspace(0, 2 * pi, 49)
        s = np.linspace(0, 1, 6)[:, None]
        out = s * (0.055 + 0.075 * np.maximum(-np.cos(g), 0) ** 1.5 + 0.02 * np.maximum(np.cos(g), 0))
        r = 0.222 + out
        q = np.stack((r * np.sin(g) * wide, 0.085 - 0.2 * out - 0.35 * out * np.maximum(-np.cos(g), 0), r * np.cos(g)), 2)
        m.add(at(_sheet(q, V(0, 0.006, 0))), SOLID, _ink(tint(c, "#000000", 0.12)))
        for x, y, w in ((0, 0.178, 0.05),):  # the shield
            v = np.linspace(-1, 1, 9)
            q = np.stack([np.stack([V(w * x1 * (1 - 0.5 * max(0, -y1) ** 2), y + 0.066 * y1, 0.232 - 0.055 * (y1 + 1) / 2 - 0.02 * x1 * x1) for x1 in v]) for y1 in np.linspace(-1, 1, 9)])
            m.add(at(_sheet(q, V(0, 0, 0.006))), SOLID, _ink("#f0b92e"), closed=False)
        star((0, 0.178, 0.222), 0.03, "#cf2e26", tilt(-0.4))
    if a := spec.has("chefhat"):
        c = a.get("color", "#fbf6ea")
        turn([0.18, 0.202, 0.206, 0.206, 0.19], [0.092, 0.09, 0.1, 0.19, 0.2], c)
        n = 97
        b = np.linspace(0, 2 * pi, n)
        rad = np.array([0.18, 0.215, 0.262, 0.285, 0.27, 0.21, 0.11, 0.001])
        y = np.array([0.18, 0.205, 0.25, 0.3, 0.352, 0.385, 0.39, 0.375])
        q = lathe(rad * wide, y, n)
        puff = 1 + 0.055 * np.abs(np.sin(4.5 * b))[None, :] * np.sin(np.linspace(0, pi, 8))[:, None] - 0.02
        q[:, :, [0, 2]] *= puff[:, :, None]
        m.add(at(q + V(0.012 * sin(2 * t), 0, 0) * (y[:, None, None] - 0.18) * 4), SOLID, _ink(c), uv=_turns(q))
        for i in range(16):
            g = i * pi / 8 + 0.1
            tube([(0.208 * sin(g) * wide, 0.105, 0.208 * cos(g)), (0.21 * sin(g) * wide, 0.185, 0.21 * cos(g))], 0.0022, tint(c, "#6e5a8a", 0.3), k=DETAIL, n=6)
    if a := spec.has("peaked"):  # police officer, pilot, captain
        c = a.get("color", "#2c3a63")
        trim = a.get("trim", "#f0b92e")
        turn([0.18, 0.204, 0.206, 0.19], [0.092, 0.09, 0.158, 0.165], a.get("band") or tint(c, "#000000", 0.35))
        turn([0.17, 0.205, 0.268, 0.275, 0.24, 0.12, 0.001], [0.15, 0.155, 0.212, 0.226, 0.242, 0.25, 0.252], c, tilt(-0.09))
        turn([0.262, 0.279, 0.262], [0.213, 0.221, 0.229], trim if a.get("piping", True) else c, tilt(-0.09), k=DETAIL)
        g, s = np.meshgrid(np.linspace(-1.1, 1.1, 27), np.linspace(0, 1, 7))
        out = 0.095 * s * np.cos(g * pi / 2.25) ** 0.75
        q = np.stack((0.204 * np.sin(g) * wide, 0.1 - 0.5 * out, 0.204 * np.cos(g) + out), 2)
        m.add(at(_sheet(q, V(0, 0.005, 0))), SOLID, _ink(tint(c, "#000000", 0.62)), uv=_sheet(np.stack((g, s, np.full_like(s, 100 * LEATHER + 10.5)), 2), V(0, 0, 0)), closed=False)
        g = np.linspace(-1.05, 1.05, 13)
        tube(np.stack((0.209 * np.sin(g) * wide, np.full(13, 0.106), 0.211 * np.cos(g)), 1), 0.0062, trim, k=DETAIL)
        if a.get("badge", "star") == "anchor":
            tube([(0, 0.16, 0.225), (0, 0.205, 0.242)], 0.006, trim, k=DETAIL)
            tube([(-0.026, 0.178, 0.227), (-0.014, 0.16, 0.226), (0.014, 0.16, 0.226), (0.026, 0.178, 0.227)], 0.006, trim, k=DETAIL)
        else:
            ball((0, 0.186, 0.226), (0.03, 0.033, 0.012), trim, tilt(-0.45))
            star((0, 0.186, 0.235), 0.022, c, tilt(-0.45))
    if a := spec.has("tophat"):
        c = a.get("color", "#2a2a3a")
        turn([0.19, 0.2, 0.19, 0.196, 0.214, 0.205, 0.001], [0.1, 0.1, 0.2, 0.32, 0.395, 0.402, 0.402], c)
        turn([0.19, 0.205, 0.201, 0.19], [0.102, 0.102, 0.158, 0.158], a.get("band", "#b8322a"))
        turn([0.01, 0.29, 0.308, 0.298, 0.01], [0.088, 0.098, 0.11, 0.116, 0.11], c)
    if a := spec.has("cowboy"):
        c = a.get("color", "#a9713c")
        n = 73
        g = np.linspace(0, 2 * pi, n)
        q = lathe(np.array([0.185, 0.2, 0.188, 0.165, 0.1, 0.001]) * wide, [0.1, 0.1, 0.22, 0.3, 0.315, 0.29], n)
        q[3:, :, 1] -= 0.05 * np.exp(-((q[3:, :, 0] / 0.05) ** 2))  # the crease
        m.add(at(q), SOLID, _ink(c), uv=_turns(q, LEATHER))
        turn([0.18, 0.205, 0.202, 0.18], [0.104, 0.104, 0.138, 0.138], a.get("band", "#5a3420"))
        r = np.array([0.15, 0.24, 0.32, 0.345, 0.33, 0.24, 0.15])
        q = lathe(r * wide, [0.09, 0.09, 0.09, 0.098, 0.106, 0.106, 0.106], n)
        q[:, :, 1] += 0.09 * np.sin(g)[None, :] ** 4 * np.clip((r[:, None] - 0.2) / 0.14, 0, 1) ** 1.6 - 0.03 * np.cos(g)[None, :] ** 2 * np.clip((r[:, None] - 0.2) / 0.14, 0, 1)
        m.add(at(q), SOLID, _ink(tint(c, "#000000", 0.1)), uv=_turns(q, LEATHER))
    if a := spec.has("pirate"):
        c = a.get("color", "#2b2734")
        dome((0.12, 0.1, 0.08), c, 1.12)
        g = np.linspace(0, 2 * pi, 73)
        s = np.linspace(0, 1, 8)[:, None]
        # Three turned-up sides: corners at the left, right and back.
        lift = 0.5 + 0.5 * np.cos(2 * g)
        rise = np.where(np.cos(g) > 0, 0.17, 0.12) * lift + 0.035
        r = 0.226 + s * (0.035 + 0.17 * (1 - lift) ** 1.5)
        q = np.stack((r * np.sin(g) * wide, 0.1 + s * rise, r * np.cos(g)), 2)
        m.add(at(_sheet(q, V(0, 0.004, 0))), SOLID, _ink(c))
        e = q[-1]
        tube(e[::3], 0.0085, a.get("trim", "#f0b92e"), k=DETAIL)
        bone = "#fbf6ea"
        z = 0.268
        for s1 in (-1, 1):
            tube([(-0.042 * s1, 0.165, z), (0.042 * s1, 0.215, z + 0.002)], 0.0065, bone, k=DETAIL)
        ball((0, 0.212, z + 0.004), (0.03, 0.028, 0.014), bone, k=DETAIL)
        ball((0, 0.19, z + 0.004), (0.018, 0.013, 0.012), bone, k=DETAIL)
        for s1 in (-1, 1):
            ball((0.011 * s1, 0.211, z + 0.016), (0.007, 0.008, 0.004), c, k=DETAIL)
    for name, c0 in (("wizard", "#4a3f9a"), ("santa", "#cf2e26"), ("partyhat", "#e8508a")):
        if not (a := spec.has(name)):
            continue
        c = a.get("color", c0)
        sway = 0.03 * sin(2.3 * t)
        if name == "partyhat":
            R = roll(-0.18)
            turn([0.1, 0.098, 0.05, 0.004], [0.165, 0.165, 0.29, 0.4], c, R, fit=False)
            for i in range(14):
                g, h = 2.4 * i, 0.19 + 0.013 * i
                rr = np.interp(h, [0.165, 0.29, 0.4], [0.1, 0.051, 0.006])
                ball(R @ V(rr * sin(g), h, rr * cos(g)), 0.0095, ("#f7cf2e", "#5bc0de", "#fbf6ea")[i % 3], k=DETAIL, n=9, rows=7)
            for i in range(14):
                g = i * 2 * pi / 14
                ball(R @ V(0.02 * sin(g), 0.4 + 0.014 * cos(3 * g), 0.02 * cos(g)), 0.014, "#f7cf2e", k=DETAIL, n=9, rows=7)
            continue
        # A tall soft cone whose tip bends over.
        u = np.linspace(0, 1, 17)
        long = 0.5 if name == "wizard" else 0.42
        bend = (0.10 if name == "wizard" else 0.3) * u**2.4
        mid = np.stack((bend + sway * u**2, 0.105 + long * (u - (0.0 if name == "wizard" else 0.42) * u**2.6), -0.03 * u - 0.05 * u**2), 1)
        r = 0.208 * wide * (1 - u) ** (0.95 if name == "wizard" else 0.8) + 0.008
        r = r * (1 + 0.03 * np.sin(18 * u))
        d = unit(np.gradient(mid, axis=0))
        g = np.linspace(0, 2 * pi, 41)
        x = unit(np.cross(d, V(0, 0, 1)))
        z = np.cross(x, d)
        q = mid[:, None] + r[:, None, None] * (x[:, None] * np.sin(g)[None, :, None] + z[:, None] * np.cos(g)[None, :, None])
        m.add(at(q), SOLID, _ink(c))
        if name == "wizard":
            turn([0.15, 0.33, 0.35, 0.33, 0.15], [0.085, 0.07, 0.078, 0.086, 0.115], tint(c, "#000000", 0.12))
            turn([0.19, 0.212, 0.206, 0.19], [0.105, 0.105, 0.14, 0.14], a.get("band", "#f0b92e"))
            for i, (g1, h) in enumerate(((0.25, 0.2), (-0.6, 0.27), (0.9, 0.3), (-0.05, 0.36), (2.2, 0.22), (-2.0, 0.3), (3.1, 0.36))):
                j = int(np.argmin(np.abs(mid[:, 1] - h)))
                e = x[j] * sin(g1) + z[j] * cos(g1)
                star(mid[j] + e * (r[j] + 0.002), 0.024 - 0.002 * (i % 3), "#f7cf2e", rot(np.arctan2(e[0], e[2])) @ tilt(-0.3))
        else:
            for i in range(26):  # fur
                g1 = i * 2 * pi / 26
                ball((0.212 * sin(g1) * wide, 0.112 + 0.006 * sin(3 * i), 0.212 * cos(g1)), (0.036, 0.034, 0.03), "#fbf6ea", rot(g1), n=11, rows=9)
            ball(mid[-1], 0.045, "#fbf6ea")
            for i in range(22):
                h = 1 - 2 * (i + 0.5) / 22
                e = V(np.sqrt(1 - h * h) * cos(2.4 * i), h, np.sqrt(1 - h * h) * sin(2.4 * i))
                ball(mid[-1] + e * 0.04, 0.016, "#fbf6ea", k=DETAIL, n=8, rows=6)
    if a := spec.has("knight"):
        c = a.get("color", "#a9b0c0")
        dome((0.085, -0.13, -0.16), c, 1.12)
        for s1 in (-1, 1):  # cheek plates
            g, v = np.meshgrid(np.linspace(0.8, 1.75, 11), np.linspace(0.09, -0.2, 9))
            q = _skin_point(spec, unit(np.stack((np.sin(g) * s1, v / 0.2, np.cos(g)), 2)), 1.13)
            q = q if s1 > 0 else q[:, ::-1]
            m.add(at(_sheet(q[:, ::-1], V(0, 0, 0.004))), SOLID, _ink(c), closed=False)
            ball(_skin_point(spec, V(s1, 0.1, 0.05), 1.15), (0.012, 0.024, 0.024), "#f0b92e")
        for y, k in ((0.1, 1.17), (0.135, 1.165)):
            b = np.linspace(-1.5, 1.5, 17)
            tube([_skin_point(spec, unit(V(sin(x1), y / 0.17, cos(x1))), k) for x1 in b], 0.011, tint(c, "#ffffff", 0.3), k=DETAIL)
        plume = a.get("plume", "#d23a2e")
        for i in range(9):
            u = i / 8
            b = -0.35 - 1.5 * u
            p = V(0, 0.232 * cos(b), 0.232 * sin(b))
            tube([p, p * 1.3 + V(0.01 * sin(3 * t + i), 0.02, -0.03), p * 1.45 + V(0.02 * sin(3 * t + i), 0.0, -0.09)], [0.026, 0.04, 0.006], plume, k=HAIR, stuff=7)
    if a := spec.has("spacehelmet"):
        c = a.get("color", "#f1efe8")
        g, v = np.meshgrid(np.linspace(0.95, 2 * pi - 0.95, 41), np.linspace(0.02, pi - 0.55, 21))
        q = 0.275 * np.stack((np.sin(v) * np.sin(g), np.cos(v), np.sin(v) * np.cos(g)), 2)
        m.add(at(_two(q[::-1], 0.965 * q[::-1])), SOLID, _ink(c), closed=False)
        g = np.linspace(0, 2 * pi, 41)
        rim = np.stack((0.225 * np.cos(g), 0.012 + 0.214 * np.sin(g), 0.158 - 0.02 * np.sin(g)), 1)
        tube(rim, 0.019, a.get("trim", "#f08a2c"), n=13)
        g, v = np.meshgrid(np.linspace(-0.95, 0.95, 21), np.linspace(0.02, 0.75, 9))
        q = 0.275 * np.stack((np.sin(v) * np.sin(g), np.cos(v), np.sin(v) * np.cos(g)), 2)
        m.add(at(_two(q[::-1], 0.965 * q[::-1])), SOLID, _ink(c), closed=False)
        turn([0.17, 0.215, 0.222, 0.2, 0.15], [-0.25, -0.25, -0.225, -0.205, -0.2], tint(c, "#6e7a9a", 0.35), fit=False)
        for s1 in (-1, 1):
            turn([0.001, 0.05, 0.055, 0.045, 0.001], [0, 0, 0.02, 0.035, 0.035], "#8f939f", roll(-s1 * pi / 2), (0.262 * s1, -0.01, -0.03), fit=False)
        tube([(0.2, 0.17, -0.06), (0.22, 0.32, -0.07)], 0.006, "#4a4d5c", k=DETAIL)
        ball((0.22, 0.33, -0.07), 0.016, "#e0463a")
        for x, y0, y1 in ((-0.165, 0.07, 0.13), (-0.185, 0.02, 0.045)):  # light on the glass
            tube([(x, y0, 0.19), (x + 0.018, (y0 + y1) / 2 + 0.01, 0.2), (x + 0.045, y1, 0.195)], [0.002, 0.007, 0.002], "#ffffff", k=DETAIL)
    if a := spec.has("sporthelmet"):
        c = a.get("color", "#2f7fd0")
        dome((0.105, 0.06, 0.02), c, 1.16)
        for x in (-0.09, -0.03, 0.03, 0.09):
            b = np.linspace(-0.95, 1.0, 9)
            k = np.sqrt(max(0.1, 1 - (x / 0.24) ** 2))
            tube([(x, top * 1.17 * cos(q) * k, 0.236 * sin(q) * k) for q in b], [0.003, 0.013, 0.015, 0.015, 0.015, 0.015, 0.015, 0.013, 0.003], a.get("stripe", "#22304e"), k=DETAIL)
        for s1 in (-1, 1):
            tube([_skin_point(spec, unit(V(s1, 0.25, 0.1)), 1.08), _skin_point(spec, unit(V(0.8 * s1, -0.6, 0.35)), 1.05), _skin_point(spec, unit(V(0.05 * s1, -1, 0.35)), 1.05)], 0.0075, "#22304e", flat=0.5, k=DETAIL)
    if a := spec.has("headphones"):
        c = a.get("color", "#e0463a")
        b = np.linspace(-1.5, 1.5, 15)
        tube([(0.225 * wide * sin(q), 0.02 + (top * 1.13 - 0.02) * cos(q), -0.01) for q in b], [0.011] * 2 + [0.017] * 11 + [0.011] * 2, "#2a2a3a", flat=1.6)
        for s1 in (-1, 1):
            o = (0.205 * wide * s1, -0.005, -0.005)
            turn([0.03, 0.056, 0.064, 0.06, 0.03], [0, 0, 0.014, 0.028, 0.03], "#2a2a3a", roll(-s1 * pi / 2), o, stuff=LEATHER, fit=False)
            turn([0.001, 0.05, 0.053, 0.04, 0.001], [0.026, 0.026, 0.042, 0.052, 0.054], c, roll(-s1 * pi / 2), o, fit=False)
        if a.get("mic"):
            tube([(-0.235, -0.02, 0.02), (-0.2, -0.1, 0.13), (-0.09, -0.115, 0.205)], 0.0055, "#2a2a3a", k=DETAIL)
            ball((-0.08, -0.115, 0.208), 0.016, "#2a2a3a", k=DETAIL)
    if a := spec.has("nursecap"):
        c = a.get("color", "#fbf6ea")
        g, s = np.meshgrid(np.linspace(-1.15, 1.15, 25), np.linspace(0, 1, 7))
        q = np.stack((0.2 * np.sin(g) * wide * (1 - 0.12 * s), 0.135 + 0.095 * s * (0.55 + 0.45 * np.cos(g) ** 2) + 0.02 * np.cos(g), (0.165 - 0.05 * s) * np.cos(g) - 0.01), 2)
        m.add(at(_sheet(q, V(0, 0.002, 0.005))), SOLID, _ink(c), closed=False)
        for w, h in ((0.046, 0.015), (0.015, 0.046)):
            m.ball(at(V(0, 0.196, 0.148)), V(w / 2, h / 2, 0.006) * sc, DETAIL, _ink("#d8323a"), H @ tilt(-0.45), 13, 7)
    for name, c0, inner in (("bunnyears", "#fbf6ea", "#f3a6b8"), ("catears", "#3a3340", "#f3a6b8")):
        if a := spec.has(name):
            c = a.get("color", c0)
            b = np.linspace(-1.45, 1.45, 13)
            tube([(0.208 * wide * sin(q), 0.01 + (top * 1.06 - 0.01) * cos(q), 0) for q in b], 0.009, c)
            for s1 in (-1, 1):
                if name == "bunnyears":
                    f = 0.03 * sin(2.7 * t + s1)
                    p = np.array([(0.075 * s1, 0.19, 0), (0.1 * s1, 0.32, -0.01), (0.115 * s1 + f, 0.45, -0.03), (0.12 * s1 + 1.5 * f, 0.51, -0.05)])
                    tube(p, [0.028, 0.046, 0.034, 0.006], c, flat=0.42)
                    tube(p + V(0, 0, 0.014), [0.014, 0.028, 0.02, 0.003], a.get("inner", inner), flat=0.35, k=DETAIL)
                else:
                    p = np.array([(0.115 * s1, 0.135, 0), (0.14 * s1, 0.21, 0), (0.165 * s1, 0.275, -0.005)])
                    tube(p, [0.062, 0.037, 0.003], c, flat=0.5)
                    tube(p + V(-0.002 * s1, -0.004, 0.022), [0.036, 0.02, 0.002], a.get("inner", inner), flat=0.4, k=DETAIL)
    if a := spec.has("horns"):
        for s1 in (-1, 1):
            tube([(0.1 * s1, 0.15, 0.06), (0.14 * s1, 0.225, 0.075), (0.125 * s1, 0.3, 0.09)], [0.032, 0.022, 0.002], a.get("color", "#c0262d"))
    if a := spec.has("halo"):
        b = np.linspace(0, 2 * pi, 33)
        y = top + 0.1 + 0.008 * sin(2 * t)
        tube(np.stack((0.13 * np.sin(b), np.full(33, y), 0.13 * np.cos(b) - 0.01), 1), 0.013, a.get("color", "#ffd84a"), R=tilt(0.1))
    if a := spec.has("bow"):
        c, o = a.get("color", "#e0463a"), V(0.1, 0.19, 0.06)
        for s1 in (-1, 1):
            tube([o, o + V(0.045 * s1, 0.024, 0.004), o + V(0.085 * s1, 0.006, 0)], [0.012, 0.036, 0.03], c, flat=0.5)
        ball(o + V(0, 0, 0.008), (0.02, 0.022, 0.018), tint(c, "#000000", 0.15))
    if a := spec.has("eyepatch"):
        s1 = a.get("side", 1)
        c = a.get("color", "#241d26")
        p = _skin_point(spec, unit(V(0.064 * s1, 0.02, 0.188)), 1.045)
        ball(p, (0.056, 0.06, 0.009), c, align(unit(p)) @ tilt(pi / 2))
        for q0, q1 in ((V(0.064 * s1, 0.06, 0.18), V(-0.9 * s1, 0.75, 0.3)), (V(0.1 * s1, 0.04, 0.17), V(s1, 0.12, -0.2))):
            tube([_skin_point(spec, unit(lerp(unit(q0), unit(q1), u)), 1.045) for u in np.linspace(0, 1, 7)], 0.0062, c, k=DETAIL)
    if a := spec.has("headband"):
        dy = 0.09
        turn([0.19, 0.2, 0.205, 0.199, 0.185], [dy, dy + 0.002, dy + 0.02, dy + 0.038, dy + 0.04], a.get("color", "#e0463a"), stuff=KNIT)
        if a.get("tails"):
            for s1 in (-1, 1):
                w = 0.03 * sin(4 * t + s1)
                tube([(0.01 * s1, 0.11, -0.2), (0.05 * s1 + w, 0.05, -0.29), (0.06 * s1 + 2 * w, -0.06, -0.36)], [0.014, 0.022, 0.018], a.get("color", "#e0463a"), flat=0.4)
    if a := spec.has("graduation"):
        c = a.get("color", "#2a2a3a")
        dome((0.115, 0.09, 0.05), c, 1.08)
        R = roll(-0.08) @ tilt(-0.08)
        q = np.array([[(-1, 0, -1), (1, 0, -1)], [(-1, 0, 1), (1, 0, 1)]], float) * V(0.24, 0, 0.24)
        q = np.stack([np.stack([lerp(lerp(q[0, 0], q[0, 1], x), lerp(q[1, 0], q[1, 1], x), y) for x in np.linspace(0, 1, 7)]) for y in np.linspace(0, 1, 7)]) @ rot(0.6).T
        m.add(at(_sheet(q[::-1] @ R.T + V(0, top * 1.1 + 0.012, 0), V(0, 0.008, 0))), SOLID, _ink(c), closed=False)
        o = R @ V(0, 0.012, 0) + V(0, top * 1.1 + 0.012, 0)
        e = R @ rot(0.6) @ V(0.23, 0.012, 0.1) + V(0, top * 1.1 + 0.012, 0)
        w = 0.012 * sin(3 * t)
        tube([o, e, e + V(w, -0.1, 0.01)], 0.0055, "#f0b92e", k=DETAIL)
        tube([e + V(w, -0.095, 0.01), e + V(1.4 * w, -0.16, 0.01)], [0.01, 0.018], "#f0b92e", k=DETAIL)
        ball(o, 0.014, "#f0b92e", k=DETAIL)
    if a := spec.has("goggles"):  # pushed up on the forehead
        c = a.get("color", "#5a4030")
        turn([0.19, 0.209, 0.209, 0.19], [0.108, 0.109, 0.133, 0.134], c, stuff=LEATHER)
        for s1 in (-1, 1):
            p = V(0.062 * s1, 0.125, 0.19)
            R = rot(0.32 * s1) @ tilt(pi / 2 - 0.55)
            turn([0.04, 0.052, 0.054, 0.044, 0.04], [0, 0, 0.026, 0.03, 0.02], "#c08a3a", R, p, fit=False)
            ball(p + R @ V(0, 0.02, 0), (0.043, 0.009, 0.043), a.get("glass", "#7fd0e0"), R)
            tube([p + R @ V(-0.02, 0.03, 0.012), p + R @ V(-0.002, 0.03, 0.024)], 0.004, "#ffffff", k=DETAIL)
    if a := spec.has("mask"):  # a doctor's mask over the mouth
        c = a.get("color", "#a9dbe0")
        g, v = np.meshgrid(np.linspace(-0.62, 0.62, 17), np.linspace(-0.13, -0.78, 11))
        fold = 1.055 + 0.012 * np.sin((v + 0.1) * 28) + 0.035 * np.exp(-((g / 0.3) ** 2)) * np.exp(-(((v + 0.4) / 0.3) ** 2))
        q = _skin_point(spec, unit(np.stack((np.sin(g), v, np.cos(g)), 2)), 1.0) * fold[:, :, None]
        m.add(at(_sheet(q[::-1], V(0, 0, 0.003))), SOLID, _ink(c), closed=False)
        for s1 in (-1, 1):
            for v0, v1 in ((-0.13, 0.12), (-0.72, -0.18)):
                tube([_skin_point(spec, unit(V(sin(x) * s1, lerp(v0, v1, u), cos(x))), 1.045) for u, x in zip(np.linspace(0, 1, 6), np.linspace(0.6, 1.6, 6))], 0.0032, "#fbf6ea", k=DETAIL, n=7)
    if a := spec.has("ninja"):
        c = a.get("color", "#2b2b3d")
        dome((0.078, 0.07, 0.05), c, 1.085)
        g, v = np.meshgrid(np.linspace(-pi, pi, 61), np.linspace(-0.12, -0.985, 13))
        lift = np.where(np.abs(g) > 1.15, 0.6 * np.clip((np.abs(g) - 1.15) / 0.3, 0, 1), 0) * np.linspace(1, 0, 13)[:, None]
        v = v + lift
        w = np.sqrt(np.maximum(1 - v * v, 0.0004))
        q = _skin_point(spec, np.stack((np.sin(g) * w, v, np.cos(g) * w), 2), 1.0) * (1.075 + 0.01 * np.sin(4 * g + 9 * v))[:, :, None]
        m.add(at(q[::-1]), SOLID, _ink(c))
        turn([0.2, 0.219, 0.223, 0.219, 0.2], [0.084, 0.086, 0.106, 0.128, 0.13], a.get("band", "#c0262d"))
        for s1 in (-1, 1):
            x = 0.03 * sin(4 * t + s1)
            tube([(0.01, 0.11, -0.21), (0.05 * s1 + x, 0.06, -0.31), (0.07 * s1 + 2 * x, -0.03, -0.42)], [0.012, 0.022, 0.016], a.get("band", "#c0262d"), flat=0.4)
    if a := spec.has("veil"):
        c = a.get("color", "#fbf6ea")
        g, s = np.meshgrid(np.linspace(0.9, 2 * pi - 0.9, 41), np.linspace(0, 1, 13))
        r = 0.15 + 0.12 * s**0.4 + 0.12 * s + 0.012 * np.sin(9 * g) * s
        q = np.stack((r * np.sin(g) * wide, 0.19 - 0.78 * s**1.15, r * np.cos(g) - 0.05 * s + 0.02 * s * np.sin(2.5 * t)), 2)
        m.add(at(_two(q[::-1], q[::-1] * V(0.965, 1, 0.965))), SOLID, _ink(c), closed=False)
        for i in range(9):
            g1 = (i - 4) * 0.3
            _flower(m, at, H, sc, V(0.185 * sin(g1), 0.155, 0.17 * cos(g1)), 0.032, ("#fbf6ea", "#f3b6c8")[i % 2], i)
    if a := spec.has("turban"):
        c = a.get("color", "#e08a2c")
        dome((0.1, 0.05, -0.02), c, 1.12)
        for i in range(6):  # wound cloth
            b = np.linspace(0, 2 * pi, 25)
            y = 0.095 + 0.026 * i
            r = 0.232 * np.sqrt(max(0.1, 1 - ((y - 0.08) / 0.2) ** 2))
            tube(np.stack((r * np.sin(b) * wide, y + 0.03 * np.cos(b + 0.4 * i) * (-1) ** i, r * np.cos(b)), 1), 0.024, (c, tint(c, "#fff2dc", 0.2))[i % 2])
        ball((0, 0.16, 0.245), (0.024, 0.03, 0.014), a.get("gem", "#3fa0c8"))
        tube([(0, 0.18, 0.24), (0.01, 0.27, 0.22), (0.03, 0.34, 0.17)], [0.006, 0.024, 0.004], "#fbf6ea", flat=0.4)


def body(m, at, on, spec, B, S, b, t, swing):
    """Clothes over the top. `on(x, y, lift)` gives points on the front of the chest."""
    from . import DETAIL, HAIR, KNIT, LEATHER, SOLID, _ink, _ring, _sheet, _slab, _tube, _turns, tint

    def tube(p, r, c, flat=1.0, k=SOLID, stuff=0, n=11):
        p = np.array(p, float)
        _tube(m, at(p), np.broadcast_to(np.asarray(r, float), len(p)) * S, k, _ink(c), n=n, R=B, flat=flat, stuff=stuff)

    def slab(p, size, c, R=eye3, k=SOLID):
        _slab(m, at(V(*p)), V(*size) * S, k, _ink(c), B @ R)

    def ball(p, r, c, R=eye3, k=SOLID, n=15, rows=11):
        m.ball(at(V(*p)), np.broadcast_to(np.multiply(r, S), 3), k, _ink(c), B @ R, n, rows)

    def wrap(r, y, c, stuff=0, k=SOLID, depth=0.84):
        q = lathe(r, y, 57)
        q[:, :, 2] *= depth
        m.add(at(q), k, _ink(c), uv=_turns(q, stuff))

    def front(x, y, lift, thick, c, k=SOLID, stuff=0):
        """A piece of cloth on the chest: grids of x and y."""
        q = on(x, y, lift)
        uv = np.stack((np.broadcast_to(x, q.shape[:2]), np.broadcast_to(y, q.shape[:2]), np.full(q.shape[:2], 100 * stuff + 10.5)), 2)
        m.add(at(_sheet(q, V(0, 0, thick))), k, _ink(c), uv=np.concatenate((uv[::-1], uv, uv[-1:])), closed=False)

    def star(p, r, c):
        a = np.arange(11) * pi / 5
        q = np.stack((np.sin(a), np.cos(a), 0 * a), 1) * np.where(np.arange(11) % 2, 0.45, 1.0)[:, None] * r
        rows = np.stack([q * 0.001 + V(0, 0, 0.45 * r), q * 0.75 + V(0, 0, 0.25 * r), q, q - V(0, 0, 0.2 * r)])
        m.add(at((rows + p)[:, ::-1]), DETAIL, _ink(c))

    v = np.linspace(0, 1, 9)[:, None]
    lean = min(0.17, swing / S * 0.9)
    if a := spec.has("coat"):  # the long skirts of a doctor's, detective's or wizard's coat, open in front
        c, long = a.get("color") or spec.data["clothes"]["top"]["color"], a.get("length", 0.36)
        gap = a.get("open", 0.2)
        g, u = np.meshgrid(np.linspace(gap, 2 * pi - gap, 61), np.linspace(0, 1, 13))
        r = 0.1125 + 0.07 * u**0.9 + 0.007 * np.cos(9 * g) * u
        deep = np.maximum(0.86, (lean + 0.02) / 0.18 * u + 0.86 * (1 - u))
        q = np.stack((r * np.sin(g), 0.085 - (long + 0.085) * u + 0.004 * sin(3 * t) * u, r * np.cos(g) * deep), 2)
        m.add(at(_two(q, q * V(0.96, 1, 0.96))), SOLID, _ink(c), closed=False)
        dark = tint(c, "#000000", 0.18)
        for s in (0, -1):
            tube(q[::2, s] * V(1.01, 1, 1.01), 0.0045, dark, k=DETAIL, n=7)
        if a.get("belt"):
            wrap([0.1, 0.119, 0.121, 0.119, 0.1], [0.05, 0.051, 0.065, 0.079, 0.08], a["belt"], LEATHER)
            slab((0, 0.065, 0.105), (0.016, 0.017, 0.004), "#e0b040", k=DETAIL)
    if a := spec.has("vest"):  # a bright safety vest with reflecting stripes
        c = a.get("color", "#f08a1c")
        y = np.array([-0.05, -0.049, 0.02, 0.1, 0.21, 0.27, 0.288])
        r = np.array([0.1, 0.123, 0.118, 0.112, 0.112, 0.094, 0.082])
        g = np.linspace(0.13, 2 * pi - 0.13, 57)
        q = np.stack((r[:, None] * np.sin(g), np.broadcast_to(y[:, None], (7, 57)), 0.86 * r[:, None] * np.cos(g)), 2)
        m.add(at(_two(q[:, ::-1], q[:, ::-1] * V(0.96, 1, 0.96))), SOLID, _ink(c), closed=False)
        for h in (0.01, 0.095):
            w = np.interp(h, y, r) + 0.003
            q = np.stack([np.stack((w * np.sin(g), np.full(57, h + e), 0.86 * w * np.cos(g)), 1) for e in (0.014, -0.014)])
            m.add(at(_two(q[::-1, ::-1], q[::-1, ::-1] * V(0.98, 1, 0.98))), DETAIL, _ink("#f4f0dc"), closed=False)
        for s in (-1, 1):
            tube([on(0.055 * s, h, 0.012) for h in (0.105, 0.17, 0.24)], 0.0125, "#f4f0dc", flat=0.3, k=DETAIL)
    if a := spec.has("armor"):
        c = a.get("color", "#a9b0c0")
        wrap([0.09, 0.112, 0.118, 0.124, 0.124, 0.104, 0.07, 0.055], [0.04, 0.04, 0.09, 0.16, 0.215, 0.275, 0.305, 0.31], c, depth=0.92)
        tube([on(0, h, 0.026) for h in (0.06, 0.15, 0.25)], [0.004, 0.009, 0.004], tint(c, "#ffffff", 0.35), k=DETAIL)
        wrap([0.1, 0.123, 0.123, 0.1], [0.034, 0.035, 0.055, 0.056], a.get("trim", "#f0b92e"), depth=0.88)
        for s in (-1, 1):  # shoulder plates
            for i in range(3):
                ball((s * (0.108 + 0.012 * i), 0.268 - 0.026 * i, 0), (0.052 - 0.004 * i, 0.032, 0.058 - 0.004 * i), c if i % 2 == 0 else tint(c, "#000000", 0.12), roll(-0.45 * s))
            ball((s * 0.128, 0.292, 0.0), 0.01, a.get("trim", "#f0b92e"), k=DETAIL)
        g, u = np.meshgrid(np.linspace(0, 2 * pi, 49), np.linspace(0, 1, 7))
        r = 0.116 + 0.03 * u
        q = np.stack((r * np.sin(g), 0.04 - 0.11 * u - 0.014 * np.abs(np.cos(4 * g)) * u, r * np.cos(g) * np.maximum(0.86, 1 + (lean - 0.13) * 5 * u)), 2)
        m.add(at(q[:, ::-1]), SOLID, _ink(tint(c, "#000000", 0.16)))
        if a.get("emblem", True):
            star(on(0, 0.19, 0.03), 0.034, a.get("trim", "#f0b92e"))
    if a := spec.has("apron"):
        c = a.get("color", "#fbf6ea")
        x = np.linspace(-1, 1, 9)[None, :]
        front(x * 0.068, 0.235 - 0.17 * v, 0.008, 0.004, c)
        g, u = np.meshgrid(np.linspace(-1.05, 1.05, 21), np.linspace(0, 1, 11))
        long = a.get("length", 0.3)
        r = 0.121 + 0.035 * u + 0.004 * np.cos(9 * g) * u
        q = np.stack((r * np.sin(g), 0.075 - long * u, r * np.cos(g) * np.maximum(0.9, 0.9 + (lean - 0.1) * 5 * u)), 2)
        m.add(at(_sheet(q[::-1], V(0, 0, 0.004))), SOLID, _ink(c), closed=False)
        wrap([0.1, 0.123, 0.123, 0.1], [0.062, 0.063, 0.079, 0.08], tint(c, "#6e5a8a", 0.25))
        for s in (-1, 1):
            tube([on(0.062 * s, 0.23, 0.01), V(0.052 * s, 0.292, 0.04), V(0.03 * s, 0.315, -0.04)], 0.0065, tint(c, "#6e5a8a", 0.25), flat=0.5, k=DETAIL)
        z = 0.121 + 0.012
        q = np.stack([np.stack([V(x1, y1, 0.93 * np.sqrt(max(0.001, z * z - x1 * x1)) + 0.012) for x1 in np.linspace(-0.05, 0.05, 7)]) for y1 in (0.0, -0.03, -0.06, -0.075)])
        m.add(at(_sheet(q, V(0, 0, 0.004))), DETAIL, _ink(a.get("pocket") or tint(c, "#6e5a8a", 0.14)), closed=False)
    if a := spec.has("tie"):
        c = a.get("color", "#c0262d")
        x = np.array([[-1, -0.3, 0.3, 1]])
        y = np.linspace(0.276, 0.09, 9)[:, None]
        front(x * (0.007 + 0.013 * (0.276 - y) / 0.186), y - 0.008 * (1 - np.abs(x)) * (y < 0.1), 0.009, 0.004, c)
        ball(on(0, 0.283, 0.012), (0.014, 0.0115, 0.008), tint(c, "#000000", 0.12), k=DETAIL)
    if a := spec.has("bowtie"):
        c = a.get("color", "#c0262d")
        o = on(0, 0.29, 0.016)
        for s in (-1, 1):
            tube([o, o + V(0.026 * s, 0.002, 0), o + V(0.046 * s, 0.001, -0.004)], [0.007, 0.018, 0.021], c, flat=0.45, k=DETAIL)
        ball(o + V(0, 0, 0.004), (0.009, 0.011, 0.008), tint(c, "#000000", 0.18), k=DETAIL)
    if a := spec.has("medal"):
        c = a.get("color", "#f0b92e")
        for s in (-1, 1):
            tube([V(0.04 * s, 0.305, 0.03), on(0.03 * s, 0.24, 0.007), on(0.004 * s, 0.165, 0.008)], 0.009, a.get("ribbon", "#2f62c4"), flat=0.35, k=DETAIL)
        o = on(0, 0.145, 0.012)
        ball(o, (0.032, 0.032, 0.008), c)
        star(o + V(0, 0, 0.007), 0.02, tint(c, "#fff8e0", 0.5))
    if a := spec.has("necklace"):
        c = a.get("color", "#f6efe2")
        for i in range(19):
            g = (i - 9) * 0.155
            x, y = 0.066 * sin(g), 0.292 - 0.05 * max(0, cos(g)) ** 1.5
            ball(on(x, y, 0.006) if abs(g) < 1.2 else V(x, 0.3, 0.05 * cos(g)), 0.0085 + 0.002 * cos(g), c, k=DETAIL, n=10, rows=8)
        if a.get("chain"):
            ball(on(0, 0.215, 0.012), (0.026, 0.026, 0.008), c)
    if spec.has("stethoscope"):
        for s in (-1, 1):
            tube([V(0.045 * s, 0.318, -0.03), V(0.062 * s, 0.295, 0.045), on(0.05 * s, 0.22, 0.009), on(0.02 * s, 0.155, 0.01), on(0.005, 0.135, 0.01)], 0.0062, "#2f3a4e", k=DETAIL)
        tube([on(0.005, 0.135, 0.01), on(0.03, 0.09, 0.012), on(0.052, 0.115, 0.012)], 0.0062, "#2f3a4e", k=DETAIL)
        ball(on(0.055, 0.122, 0.014), (0.017, 0.017, 0.008), "#c9ccd6", k=DETAIL)
    if a := spec.has("badge"):
        c = a.get("color", "#f0b92e")
        star(on(0.052, 0.205, 0.008), 0.027, c)
        ball(on(0.052, 0.205, 0.015), (0.01, 0.01, 0.005), tint(c, "#8a4a10", 0.4), k=DETAIL)
    if a := spec.has("toolbelt"):
        c = a.get("color", "#8a5530")
        wrap([0.1, 0.12, 0.122, 0.12, 0.1], [-0.045, -0.044, -0.028, -0.012, -0.011], c, LEATHER)
        slab((0, -0.028, 0.105), (0.02, 0.018, 0.005), "#e0b040", k=DETAIL)
        for g, kind in ((0.75, "hammer"), (-0.75, "pouch"), (1.7, "driver"), (-1.7, "pouch")):
            o, R = V(0.128 * sin(g), -0.06, 0.112 * cos(g)), rot(g)
            slab(o, (0.026, 0.034, 0.014), tint(c, "#000000", 0.15), R)
            if kind == "hammer":
                tube([o + V(0, -0.06, 0), o + V(0, 0.045, 0)], 0.0055, "#c98f55", k=DETAIL)
                slab(o + V(0, 0.05, 0), (0.024, 0.009, 0.009), "#8f939f", R, DETAIL)
            elif kind == "driver":
                tube([o + V(0, 0.02, 0), o + V(0, 0.06, 0)], 0.0085, "#e0463a", k=DETAIL)
    if a := spec.has("airtank"):
        c = a.get("color", "#f1efe8")
        slab((0, 0.16, -0.155), (0.1, 0.14, 0.062), c)
        for s in (-1, 1):
            tube([(0.045 * s, 0.05, -0.215), (0.045 * s, 0.27, -0.215)], 0.032, tint(c, "#6e7a9a", 0.3))
            tube([(0.06 * s, 0.29, -0.09), (0.066 * s, 0.28, 0.05), (0.074 * s, 0.16, 0.098), (0.09 * s, 0.05, 0.03)], 0.012, "#5a6480", flat=0.6)
        slab((0, 0.185, 0.112), (0.044, 0.034, 0.014), "#c9ccd6")
        for i, col in enumerate(("#e0463a", "#f0b92e", "#3f9a5a")):
            ball((-0.024 + 0.024 * i, 0.19, 0.127), 0.0075, col, k=DETAIL, n=9, rows=7)
        tube([(0.044, 0.18, 0.112), (0.13, 0.16, 0.06), (0.1, 0.2, -0.12)], 0.0085, "#f08a2c", k=DETAIL)
    if a := spec.has("wings"):
        c = a.get("color", "#fbf6ea")
        flap = 0.22 * sin(5 * t)
        for s in (-1, 1):
            R = rot(s * (0.35 + flap))
            for i in range(7):
                u = i / 6
                g = 1.25 - 1.75 * u
                L = 0.36 - 0.16 * u
                o = V(0.03 * s, 0.24 - 0.05 * u, -0.1)
                e = R @ V(s * cos(g) * L, sin(g) * L, -0.02)
                tube([o, o + 0.6 * e, o + e], [0.018, 0.034, 0.008], c if i % 2 else tint(c, "#b9c6e8", 0.25), flat=0.35, stuff=0)
    if a := spec.has("lifebelt"):
        c = a.get("color", "#e0463a")
        g = np.linspace(0, 2 * pi, 65)
        h = np.linspace(0, 2 * pi, 15)[:, None]
        for i in range(8):
            j = slice(8 * i, 8 * i + 9)
            q = np.stack(((0.152 + 0.042 * np.cos(h)) * np.sin(g[j]), 0.03 + 0.042 * np.sin(h) + 0 * g[j], (0.142 + 0.042 * np.cos(h)) * np.cos(g[j])), 2)
            m.add(at(q), SOLID, _ink(c if i % 2 else "#fbf6ea"), closed=False)
    if a := spec.has("quiver"):
        R = roll(0.45)
        o = V(-0.02, 0.17, -0.14)
        tube([o + R @ V(0, -0.14, 0), o + R @ V(0, 0.13, 0)], [0.036, 0.044], a.get("color", "#8a5530"), stuff=LEATHER, n=17)
        for i in range(4):
            e = V(0.02 * cos(1.6 * i), 0.13, 0.02 * sin(1.6 * i))
            tube([o + R @ e, o + R @ (e + V(0, 0.1, 0))], 0.004, "#c98f55", k=DETAIL)
            tube([o + R @ (e + V(0, 0.065, 0)), o + R @ (e + V(0, 0.115, 0))], [0.012, 0.008], ("#e0463a", "#fbf6ea")[i % 2], flat=0.3, k=DETAIL)
        tube([(0.07, 0.29, -0.05), (0.03, 0.22, 0.09), (-0.08, 0.05, 0.08), (-0.1, 0.03, -0.05)], 0.009, "#5a3420", flat=0.5)
