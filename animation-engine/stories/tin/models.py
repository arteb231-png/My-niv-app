"""The Shadow and everybody in her town. All designs are original to this story."""
from math import cos, pi, sin

import numpy as np

from engine.characters import DETAIL, SOLID, _slab, _tube
from engine.characters import _ink as _pack
from engine.core import V, ease, eye3, lathe, lerp, roll, rot, sat, tilt, unit, up

SHELL, WALL, OPEN, FLAT, INDOOR, GLOW, PANE, LAMP = 3, 76, 77, 78, 79, 80, 90, 91


def ink(c):
    """Packed colour that survives the shader's +.5."""
    r, g, b = (int(c[i : i + 2], 16) for i in (1, 3, 5))
    return _pack(f"#{r:02x}{g:02x}{min(b, 0xFC) & 0xFE:02x}")


SHADER = """
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    vec3 t=mix(vec3(1.),vec3(.249,.363,.647),storm);
    if(k==20){
        float L=clamp(dot(col,vec3(.3,.5,.2)),0.,1.);
        col=mix(vec3(.05,.22,.25),vec3(.60,.84,.32),L)+.14*(a-.5);
    }
    if(k==21){
        float L=clamp(dot(col,vec3(.3,.5,.2)),0.,1.);
        col=mix(vec3(.16,.36,.42),vec3(.62,.82,.50),L);
    }
    if(k==76&&n.y>.9&&p.y<.2&&p.y>-.2){   // paving stones
        vec2 g=p.xz*.62;g.x+=.5*mod(floor(g.y),2.);
        vec2 r=abs(fract(g)-.5);
        col*=1.-.11*smoothstep(.455,.485,max(r.x,r.y));
        col*=.95+.1*fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.);
    }
    if(k==80)col=vec3(1.75,1.22,.5)/t;
    if(k==90){                             // window panes: sky by day, lamplight by evening
        float u=smoothstep(.45,.95,max(dawn*.95,storm));
        float s=smoothstep(.0,.03,fract((p.x+p.y+p.z)*.23)-.55);
        col=mix(vec3(.42,.68,.92)+.16*s,vec3(1.35,.92,.38)/t,u);
    }
    if(k==91)col=vec3(1.35,1.12,.62)/t;
}
"""


def moved(m, start, R=eye3, p=(0, 0, 0), s=1.0):
    for a in m.v[start:]:
        a[:, :3] = (a[:, :3] * s) @ R.T + np.asarray(p)
        a[:, 3:6] = a[:, 3:6] @ R.T


def fat(m, pts, radii, c, w=0.06, n=21, flat=1.0, R=None, k=SOLID):
    radii = np.asarray(radii, float)
    _tube(m, pts, radii, k, ink(c), n=n, flat=flat, R=R)
    _tube(m, pts, radii + w, SHELL, 0, n=n, flat=flat, R=R)


def blob(m, p, size, c, w=0.06, R=eye3, n=27, r=17):
    m.ball(p, size, SOLID, ink(c), R, n, r)
    m.ball(p, np.asarray(size) * np.ones(3) + w, SHELL, 0, R, n, r)


# ---------- where a shadow can lie: (u, v, lift) -> points ----------
def plane(o, ex, ey):
    o, ex, ey = (np.asarray(a, float) for a in (o, ex, ey))
    n = np.cross(ex, ey)
    return lambda u, v, h: o + u[..., None] * ex + v[..., None] * ey + h * n


def profile(o, ex, pts, soft=0.12):
    """Feet at o, body following a polyline (offsets from o) upwards; it bends where the ground meets the wall."""
    o, ex, pts = np.asarray(o, float), np.asarray(ex, float), np.asarray(pts, float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
    d0, d1 = pts[1] - pts[0], pts[-1] - pts[-2]
    s, pts = np.r_[s[0] - 50, s, s[-1] + 50], np.vstack([pts[0] - 50 * unit(d0), pts, pts[-1] + 50 * unit(d1)])

    def at(v):
        return np.stack([np.interp(v, s, pts[:, j]) for j in range(3)], -1)

    def f(u, v, h):
        a = at(v)
        tangent = unit(at(v + soft) - at(v - soft))
        return o + a + u[..., None] * ex + h * np.cross(np.broadcast_to(ex, tangent.shape), tangent)

    return f


def draped(f, bump):
    """Push a surface out where something stands in front of it: bump(points) -> distance along +z."""

    def g(u, v, h):
        p = f(u, v, h)
        q = p.copy()
        q[..., 2] += bump(p) + 2.6 * h * np.clip(bump(p) / .2, 0, 1)
        return q

    return g


def between(f, g, w):
    """A leap: the flat cut-out flies from one surface to the other."""
    if w <= 0:
        return f
    if w >= 1:
        return g
    return lambda u, v, h: lerp(f(u, v, h), g(u, v, h), w)


# ---------- the Shadow ----------
BODY, EDGE, EYE, MOUTH = ink("#2b1c52"), ink("#8f7cf0"), ink("#fffff6"), ink("#ff86a8")


def shade(m, f, t, run=None, mood="joy", face=1, blink=0.0, look=(0.0, 0.0), arms=None, size=(1.0, 1.0), lean=0.0, sit=0.0, jaw=0.0, wob=0.03, edge=1.0, leg=1.0):
    """A flat boy-shaped silhouette in a cap, 3.1 tall. f maps (across, up, lift) to the world. run is the stride phase in steps."""
    sx, sy = size
    fine = int(np.ceil(max(1, sy * max(1, leg) / 1.2)))  # a giant needs more rows to fold cleanly over a corner

    def put(u, v, k, c, h):
        u, v = np.asarray(u, float), np.asarray(v, float)
        u = u + wob * np.sin(2.3 * v + 5 * t) + lean * v
        v = np.where(v < 0.9, v * leg, 0.9 * leg + v - 0.9)  # low sun: long legs, noon: short ones
        n = np.zeros((*u.shape, 3)) + up
        m.add(f(u * sx, v * sy, h * (sy if sy < 1 else 1 + .7 * (sy - 1))), k, c, n=n)

    def stroke(pts, w, c=None, h=0.05):
        """A bent limb; the pale edge first, the dark body above it."""
        pts = np.asarray(pts, float)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        q = np.linspace(0, s[-1], 14 * fine + 1)
        r = np.interp(q, s, w)
        c0 = np.stack([np.interp(q, s, pts[:, j]) for j in (0, 1)], 1)
        for _ in range(fine * fine):
            c0[1:-1] = (c0[:-2] + 2 * c0[1:-1] + c0[2:]) / 4
        d = unit(np.gradient(c0, axis=0))
        nn = np.stack((-d[:, 1], d[:, 0]), 1)
        for grow, col, lift in ((0.06 * edge, EDGE, h - 0.025), (0.0, BODY if c is None else c, h)):
            if grow == 0.06 * edge and c is not None:
                continue
            x = np.linspace(-1, 1, 4 * fine + 1)[None, :, None]
            put(*np.moveaxis(c0[:, None] + nn[:, None] * x * (r + grow)[:, None, None], -1, 0), FLAT, col, lift)
            for e, dd, rr in ((c0[0], -d[0], r[0]), (c0[-1], d[-1], r[-1])):
                disc(e, (rr + grow, rr + grow), col, lift)

    def disc(c, size, col, h, a0=0.0, a1=2 * pi, tilt_=0.0, rows=6):
        a = np.linspace(a0, a1, 33)
        r = np.linspace(0, 1, rows + 3 * (fine - 1))[:, None]
        x, y = size[0] * np.cos(a) * r, size[1] * np.sin(a) * r
        put(c[0] + x * cos(tilt_) - y * sin(tilt_), c[1] + x * sin(tilt_) + y * cos(tilt_), FLAT, col, h)

    bob = 0.0
    hip = V(0, 1.02 - 0.55 * sit)
    if run is None:
        feet = [V(-0.27, 0.08), V(0.27, 0.08)]
        knees = [V(-0.24 - 0.35 * sit, 0.55), V(0.24 + 0.35 * sit, 0.55)]
    else:
        feet, knees = [], []
        bob = 0.13 * abs(sin(pi * run))
        for i in (0, 1):
            p = pi * run + pi * i
            feet.append(V(0.78 * cos(p) * face, 0.1 + 0.5 * max(0, -sin(p))))
            knees.append(V((0.4 * cos(p) + 0.26) * face, 0.62 + 0.24 * max(0, -sin(p))))
    hip = hip + V(0, bob)
    chest = hip + V(0.1 * face * (run is not None), 0.72)
    if arms is None:
        s = cos(pi * run) if run is not None else 0.0
        arms = [(-0.72 * s + 0.1 * face, -0.42 + 0.3 * abs(s)), (0.72 * s + 0.1 * face, -0.42 + 0.3 * abs(s))] if run is not None else [(-0.58, -0.62), (0.58, -0.62)]
    for i in (0, 1):
        stroke([hip + V(0.1 * (2 * i - 1), 0.05), knees[i], feet[i]], [0.17, 0.13, 0.11])
        d = face if run is not None else 2 * i - 1
        stroke([feet[i] + V(-0.06 * d, -0.01), feet[i] + V(0.2 * d, -0.02)], [0.12, 0.1])
        h = chest + V(*arms[i])
        mid = (chest + h) / 2 + V(0.16 * (2 * i - 1) * (run is None), -0.1)
        stroke([chest + V(0.12 * (2 * i - 1), 0.0), mid, h], [0.11, 0.09, 0.09])
        disc(h, (0.15 + 0.05 * edge, 0.15 + 0.05 * edge), EDGE, 0.025)
        disc(h, (0.15, 0.15), BODY, 0.05)
    stroke([hip, (hip + chest) / 2, chest + V(0, 0.12)], [0.3, 0.33, 0.24])
    head = chest + V(0.06 * face * (run is not None), 0.84)
    for g, c, h in ((0.055 * edge, EDGE, 0.03), (0, BODY, 0.055)):
        disc(head, (0.66 + g, 0.58 + g), c, h, rows=9)
        disc(head + V(0, 0.1), (0.7 + g, 0.62 + g), c, h, 0, pi, rows=9)  # cap
        disc(head + V(0, 0.72), (0.09 + g, 0.07 + g), c, h)
        stroke_v = head + V(0.62 * face, 0.13)
        disc(stroke_v, (0.42 + g, 0.09 + g), c, h, tilt_=-0.12 * face)  # visor
    e0 = head + V(0.12 * face, -0.06)
    big = 1.25 if mood in ("shock", "scared") else 1.0
    shut = blink > 0.5 or mood in ("sleep", "laugh", "yawn")
    for d in (-1, 1):
        c = e0 + V(0.23 * d, 0)
        if shut:
            a = np.linspace(0.15, pi - 0.15, 9)
            g = 1 if mood == "laugh" else -1
            q = np.stack((c[0] + 0.13 * np.cos(a), c[1] + g * (0.1 * np.sin(a) - 0.05)), 1)
            stroke(q, np.full(9, 0.026), EYE, 0.075)
            continue
        disc(c, (0.145 * big, 0.19 * big), EYE, 0.075)
        p = c + V(0.05 * look[0], 0.06 * look[1])
        k = 0.55 if mood in ("shock", "scared") else 0.85
        disc(p, (0.085 * k, 0.115 * k), BODY, 0.09)
        disc(p + V(0.03, 0.04), (0.028, 0.034), EYE, 0.1)
        if mood in ("angry", "tired", "shy"):
            y = dict(angry=0.17, tired=0.11, shy=0.2)[mood]
            g = -0.1 * d if mood == "angry" else 0.07 * d  # inner ends down for anger, up for guilt
            q = [c + V(-0.2, y + g), c + V(0.2, y - g)]
            if mood == "tired":
                q = [c + V(-0.19, 0.13), c + V(0.19, 0.13)]
            stroke(q, [0.1, 0.1] if mood != "shy" else [0.03, 0.03], BODY if mood != "shy" else EYE, 0.105)
    q = e0 + V(0.02 * face, -0.33)
    if mood == "sleep":
        disc(q, (0.07, 0.085), EYE, 0.075)
    elif mood in ("joy", "laugh", "shock", "scared", "yawn", "angry"):
        w, h = dict(joy=(0.2, 0.13), laugh=(0.23, 0.17), shock=(0.1, 0.14), scared=(0.15, 0.09), yawn=(0.12, 0.17), angry=(0.24, 0.11))[mood]
        h *= 1 + jaw
        disc(q, (w, h), EYE, 0.075)
        disc(q + V(0, -0.35 * h), (0.62 * w, 0.5 * h), MOUTH, 0.09)
        if mood == "angry":
            for j in range(4):
                x = -0.15 + 0.1 * j
                stroke([q + V(x, h * 0.6), q + V(x + 0.03, -h * 0.2)], [0.035, 0.008], BODY, 0.1)
    else:
        g = dict(smile=1.0, sleep=0.3, tired=-0.4, shy=0.6).get(mood, 0.5)
        x = np.linspace(-0.13, 0.13, 9)
        stroke(np.stack((q[0] + x, q[1] + g * (6 * x * x - 0.05)), 1), np.full(9, 0.024), EYE, 0.075)
    if mood in ("shy", "laugh", "smile", "joy"):
        for d in (-1, 1):
            disc(e0 + V(0.4 * d, -0.2), (0.08, 0.05), ink("#a45cc8"), 0.07)
    return head


# ---------- dog ----------
def dog(m, o, R, t, gait=None, mood="calm", growl=0.0, turn=0.0, squash=0.0):
    """A shaggy ginger yard dog, 2 tall, nose along +z of R."""
    i = len(m.v)
    fur, dark, pale = "#e08a3c", "#a9562a", "#ffe3b8"
    y = 1.05 - 0.25 * squash - 0.12 * growl
    blob(m, V(0, y + 0.05, -0.2), (0.58, 0.56, 1.16), fur, R=tilt(0.08 * growl), n=33, r=21)
    blob(m, V(0, y - 0.22, 0.75), (0.42, 0.42, 0.32), pale)
    for a, b in ((-0.33, -0.95), (0.33, -0.95), (-0.33, 0.6), (0.33, 0.6)):
        p = 0 if gait is None else sin(2 * pi * gait + (pi if a * b > 0 else 0))
        lift = 0 if gait is None else max(0, cos(2 * pi * gait + (pi if a * b > 0 else 0))) * 0.35
        k = V(a, 0.55, b + 0.3 * p)
        fat(m, [V(a, y - 0.2, b), k, V(a, 0.12 + lift, b + 0.6 * p)], [0.22, 0.17, 0.15], fur, 0.05, 13)
        blob(m, V(a, 0.12 + lift, b + 0.6 * p + 0.1), (0.19, 0.13, 0.25), pale, 0.04, n=15, r=9)
    w = 0.5 * sin(9 * t) * (1 - growl)
    fat(m, [V(0, y + 0.2, -1.4), V(0.3 * w, y + 0.75 - 0.5 * growl, -1.75), V(0.7 * w, y + 1.15 - 1.1 * growl, -1.6)], [0.16, 0.2, 0.08], dark, 0.05, 13)
    j = len(m.v)
    h = V(0, 0, 0)
    blob(m, h, (0.62, 0.55, 0.55), fur)
    blob(m, h + V(0, -0.18, 0.5), (0.36, 0.27, 0.36), pale)
    blob(m, h + V(0, -0.02, 0.84), (0.15, 0.11, 0.1), "#2a1a22", 0.02, n=15, r=9)
    for d in (-1, 1):
        fat(m, [h + V(0.42 * d, 0.38, -0.05), h + V(0.74 * d, 0.2 + 0.25 * (mood == "shock"), 0.0), h + V(0.78 * d, -0.22 + 0.75 * (mood == "shock"), 0.06)], [0.16, 0.2, 0.1], dark, 0.045, 13, flat=0.5)
        e = h + V(0.22 * d, 0.14, 0.49)
        B = rot(0.3 * d)
        big = 1.45 if mood == "shock" else 1.0
        if mood == "sleep":
            _tube(m, [e + V(-0.1, 0, 0), e + V(0, -0.05, 0.04), e + V(0.1, 0, 0)], np.full(3, 0.024), DETAIL, ink("#2a1a22"), n=7)
        else:
            m.ball(e, V(0.13, 0.15, 0.05) * big, DETAIL, ink("#fffffa"), B, 15, 9)
            m.ball(e + V(0, 0, 0.045 * big), V(0.065, 0.08, 0.03) * (0.6 if mood == "shock" else 1), DETAIL, ink("#2a1a22"), B, 11, 7)
        s = growl - 0.6 * (mood == "shock")
        _tube(m, [e + V(-0.15 * d, 0.17 - 0.1 * s, 0.06), e + V(0.15 * d, 0.19 + 0.08 * s, 0.0)], [0.035, 0.03], DETAIL, ink("#6b2f1a"), n=7)
    if growl > 0.2:
        m.ball(h + V(0, -0.33, 0.68), (0.27, 0.07 + 0.05 * growl, 0.16), DETAIL, ink("#5a1428"), n=15, m=9)
        for q in range(6):
            m.shape(h + V(-0.2 + 0.08 * q, -0.26, 0.82 - 0.012 * abs(q - 2.5)), [0.032, 0.02, 0.002], [0, -0.05, -0.11], DETAIL, ink("#fffffa"), n=7)
    elif mood in ("shock", "joy"):
        m.ball(h + V(0, -0.36, 0.66), (0.17, 0.15, 0.12), DETAIL, ink("#5a1428"), n=15, m=9)
        m.ball(h + V(0, -0.42, 0.74), (0.1, 0.09, 0.08), DETAIL, ink("#ff7f9c"), n=13, m=8)
    moved(m, j, rot(turn) @ tilt(0.12 * growl) @ roll(0.05 * sin(30 * t) * growl), V(0, y + 0.72 - 0.5 * growl - 0.55 * squash, 1.0))
    fat(m, [V(-0.3, y + 0.34 - 0.2 * growl, 0.8), V(0, y + 0.08 - 0.2 * growl, 1.22), V(0.3, y + 0.34 - 0.2 * growl, 0.8)], [0.07, 0.09, 0.07], "#3d7ad6", 0.03, 11)
    moved(m, i, R, o)


# ---------- snail ----------
def snail(m, o, R, t, s=1.0):
    i = len(m.v)
    w = 0.12 * sin(5 * t)
    fat(m, [V(0, 0.12, -0.95 - w), V(0, 0.2, -0.3), V(0, 0.22, 0.45), V(0, 0.75, 0.85 + 0.5 * w)], [0.06, 0.24, 0.27, 0.24], "#ffc27a", 0.04, 17)
    for j in range(15):  # a spiral shell
        a = 0.62 * j
        r = 0.62 * 0.86 ** j
        m.ball(V(0.0, 0.85, -0.25) + V(0, 0.62 * 0.8 ** (j * 0.62) * sin(a) * 0.75, 0.62 * 0.8 ** (j * 0.62) * cos(a) * 0.75), (0.34 + 0.012 * j, 0.42 * 0.93 ** j, 0.42 * 0.93 ** j), SOLID, ink("#ff6b8b" if j % 2 else "#ffd23f"), n=17, m=11)
    m.ball(V(0, 0.85, -0.25), (0.38, 0.82, 0.82), SHELL, n=25, m=15)
    m.ball(V(0, 0.85, -0.25), (0.33, 0.77, 0.77), SOLID, ink("#e8506f"), n=25, m=15)
    h = V(0, 0.92, 0.95 + 0.5 * w)
    blob(m, h, (0.27, 0.27, 0.27), "#ffc27a", 0.035, n=17, r=11)
    for d in (-1, 1):
        e = h + V(0.17 * d, 0.55 + 0.05 * sin(6 * t + d), 0.1)
        _tube(m, [h + V(0.1 * d, 0.2, 0), e], [0.05, 0.04], SOLID, ink("#ffc27a"), n=9)
        m.ball(e, 0.13, DETAIL, ink("#fffffa"), n=13, m=9)
        m.ball(e, 0.155, SHELL, n=13, m=9)
        m.ball(e + V(0.02 * d, 0, 0.085), (0.06, 0.075, 0.06), DETAIL, ink("#2a1a22"), n=9, m=7)
    _tube(m, [h + V(-0.12, -0.02, 0.24), h + V(0, -0.1, 0.27), h + V(0.12, -0.02, 0.24)], np.full(3, 0.022), DETAIL, ink("#2a1a22"), n=7)
    moved(m, i, R, o, s)


def clock(m, o, R, t, ring=0.0, hour=8.0):
    """A tin alarm clock with two bells."""
    i = len(m.v)
    R = R @ roll(0.16 * sin(60 * t) * ring)
    m.shape(V(0, 0.42, 0), [0.01, 0.4, 0.43, 0.4, 0.01], [-0.14, -0.14, 0, 0.14, 0.14], SOLID, ink("#ff5c4d"), tilt(pi / 2), 33)
    m.shape(V(0, 0.42, 0.02), [0.33, 0.01], [0.13, 0.145], SOLID, ink("#fffaf0"), tilt(pi / 2), 33)
    for a, l in ((hour * pi / 6, 0.18), (hour * 2 * pi, 0.26)):
        m.rod(V(0, 0.42, 0.18), V(l * sin(a), 0.42 + l * cos(a), 0.18), 0.022, DETAIL, ink("#26365e"), 7)
    for d in (-1, 1):
        m.ball(V(0.24 * d, 0.88, 0), (0.17, 0.13, 0.17), SOLID, ink("#ffd23f"), roll(-0.5 * d), 17, 11)
        m.rod(V(0.22 * d, 0.12, 0), V(0.32 * d, 0, 0), 0.04, SOLID, ink("#26365e"), 7)
    moved(m, i, R, np.asarray(o) + V(0.03 * sin(71 * t), 0.05 * abs(sin(50 * t)), 0) * ring)
