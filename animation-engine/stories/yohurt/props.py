"""Props and the creature of the lantern academy. Everything here is original to this story."""
from math import cos, pi, sin

import numpy as np

from engine.characters import DETAIL, SOLID, _slab, _tube
from engine.characters import _ink as _pack
from engine.core import V, eye3, lathe, rot, roundmesh, tilt, roll, unit, up

GLOW, PORTAL, SHELL = 80, 82, 3


def _ink(c):
    """Packed colour. Above 2^23 the shader's +.5 rounds up, so a blue of ff would carry into green."""
    r, g, b = (int(c[i : i + 2], 16) for i in (1, 3, 5))
    return _pack(f"#{r:02x}{g:02x}{min(b, 0xFC) & 0xFE:02x}")

# Emissive kinds plus the blackout: every fixed lamp dies in a wave from the courtyard and returns the same way.
SHADER = """
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    vec3 t=mix(vec3(1.),vec3(.249,.363,.647),storm);
    float d=length(p.xz);
    float off=step(30.9+.028*d,sec)*(1.-step(53.35+.025*d,sec));
    if(k==46&&off>.5)col=(vec3(.05,.07,.15)-vec3(1.91,.824,.103)*(.73+.34*dawn+.41*storm))/t;
    if(k==50)col*=1.+1.7*storm;
    if(k==80)col=vec3(1.75,1.22,.5)/t;
    if(k==81)col=vec3(.55,1.35,1.3)/t;
    if(k==82){
        float r=length(p.xy-floor(p.xy/40.+.5)*40.);
        float s=sin(p.y*3.+sin(p.x*2.6+sec*3.)*1.6-sec*5.);
        col=mix(vec3(.25,.85,1.35),vec3(1.25,.5,1.5),.5+.5*s)/t;
    }
}
"""


def moved(m, start, R=eye3, p=(0, 0, 0), s=1.0):
    """Turn, scale and place everything added to the mesh since `start`."""
    for a in m.v[start:]:
        a[:, :3] = (a[:, :3] * s) @ R.T + np.asarray(p)
        a[:, 3:6] = a[:, 3:6] @ R.T


def lamp(m, hand, lit, s=1.0, metal="#2b2540", sway=0.0):
    """Hand lantern hanging from `hand`. lit 0..1."""
    i = len(m.v)
    c = _ink(metal)
    m.shape(V(0, -0.72, 0), [0.01, 0.2, 0.21, 0.19, 0.01], [0, 0, 0.05, 0.08, 0.08], SOLID, c, n=13)
    glass = [0.15, 0.185, 0.185, 0.14]
    if lit > 0.5:
        m.shape(V(0, -0.64, 0), glass, [0, 0.08, 0.26, 0.36], GLOW, n=13)
    else:
        m.shape(V(0, -0.64, 0), glass, [0, 0.08, 0.26, 0.36], SOLID, _ink("#54708f"), n=13)
    for a in range(4):
        d = rot(a * pi / 2 + 0.6) @ V(0.19, 0, 0)
        m.rod(d + up * -0.66, d + up * -0.28, 0.016, SOLID, c, 6)
    m.shape(V(0, -0.3, 0), [0.01, 0.22, 0.2, 0.09, 0.05, 0.01], [0, 0, 0.04, 0.13, 0.17, 0.18], SOLID, c, n=13)
    a = np.linspace(-0.3, pi + 0.3, 7)
    _tube(m, np.stack((0.1 * np.cos(a), -0.1 + 0.1 * np.sin(a), 0 * a), 1), np.full(7, 0.016), SOLID, c, n=7)
    moved(m, i, roll(sway), hand, s)


def yogurt(m, p, s=1.0, R=eye3, spoon=False, full=True):
    """The heroic strawberry yogurt; p is the middle of the cup."""
    i = len(m.v)
    m.shape(V(0, -0.24, 0), [0.01, 0.15, 0.2, 0.22, 0.225, 0.2], [0, 0, 0.4, 0.44, 0.47, 0.47], SOLID, _ink("#fffaf0"), n=21)
    m.shape(V(0, -0.24, 0), [0.168, 0.2], [0.1, 0.34], SOLID, _ink("#ff6fa0"), n=21)
    m.ball(V(0, -0.02, 0.185), (0.075, 0.085, 0.03), SOLID, _ink("#d92b3f"))
    m.ball(V(0, 0.05, 0.195), (0.05, 0.02, 0.03), SOLID, _ink("#3fa05a"))
    if full:
        m.ball(V(0, 0.215, 0), (0.19, 0.06, 0.19), SOLID, _ink("#ffd3e2"))
    if spoon:
        m.rod(V(0.02, 0.1, 0), V(0.17, 0.55, 0), 0.018, SOLID, _ink("#c9d3e6"), 7)
        m.ball(V(0.19, 0.61, 0), (0.06, 0.09, 0.025), SOLID, _ink("#c9d3e6"))
    moved(m, i, R, p, s)


def fridge(m, o, yaw=0.0, door=0.0, s=1.0, R=None, hinge=1):
    """Kitchen fridge with a magic portal inside. Front is +Z, door 0..1, hinge on the +X (1) or -X (-1) side."""
    i = len(m.v)
    mint = _ink("#a9dcd0")
    _slab(m, V(0, 2.1, -0.12), V(0.98, 2.1, 0.72), SOLID, mint, rot(pi), e=0.16)
    m.box(V(0, 2.1, 0.61), (1.72, 3.9, 0.04), PORTAL)
    if door > 0.02:
        for y in (1.25, 2.3, 3.25):
            m.box(V(0, y, 0.68), (1.7, 0.05, 0.22), SOLID, _ink("#eaf6ff"))
        for x, y, c in ((-0.5, 1.5, "#e8a12a"), (0.1, 1.48, "#d23a2e"), (0.5, 1.52, "#5aa84f"), (-0.4, 3.5, "#ff6fa0"), (0.3, 2.5, "#8d6bd6")):
            m.ball(V(x, y, 0.7), (0.17, 0.2, 0.12), SOLID, _ink(c))
    j = len(m.v)
    _slab(m, V(-0.98 * hinge, 2.1, 0.12), V(0.98, 2.1, 0.13), SOLID, mint, rot(pi), e=0.16)
    m.rod(V(-1.75 * hinge, 1.8, 0.36), V(-1.75 * hinge, 3.0, 0.36), 0.055, SOLID, _ink("#5b6b80"), 9)
    for x, y, c in ((0.6, 3.3, "#d23a2e"), (0.95, 3.0, "#f2b632"), (0.5, 2.7, "#5b7fe0")):
        m.ball(V(-x * hinge, y, 0.26), (0.11, 0.11, 0.05), SOLID, _ink(c))
    moved(m, j, rot(1.95 * hinge * door), V(0.98 * hinge, 0, 0.62))
    moved(m, i, rot(yaw) if R is None else R, o, s)


def chips_bag(m, p, R=eye3, s=1.0):
    """A crisps bag of light, labelled by the first sign."""
    i = len(m.v)
    m.box(V(0, 0, 0), (1.5, 1.0, 0.34), 50)
    m.box(V(0, -0.72, 0), (1.5, 0.45, 0.34), SOLID, _ink("#f2b632"))
    for y in (0.56, -0.99):
        for x in range(9):
            m.ball(V(-0.67 + x * 0.168, y, 0), (0.09, 0.1, 0.1), SOLID, _ink("#f2b632"), n=9, m=7)
    for x in (-0.45, -0.1, 0.3, 0.52):
        chip(m, V(x, 0.7 + 0.1 * sin(9 * x), 0.02), roll(x) @ tilt(0.4))
    moved(m, i, R, p, s)


def chip(m, p, R=eye3, r=0.2):
    q = roundmesh(15, 9) * V(r, 0.045, r * 0.8)
    q[:, :, 1] += 1.6 * q[:, :, 0] ** 2
    m.add(q @ R.T + p, GLOW, uv=q)


def _outlined(m, p, c, w):
    from engine.core import normals

    n = normals(p)
    m.add(p, SOLID, _ink(c), n=n, uv=p)
    m.add(p + n * w, SHELL, n=n)


def sutin(m, t, o, yaw=0.0, s=1.0, mouth=0.1, eyes="moon", lid=0.0, look=(0, 0), belly=0.0, tongue=0.0,
          brow=0.0, stretch=0.0, arms=0.0, pupil=1.0, dark=False):
    """Сутінь: a gumdrop hill of dusk-coloured moss with crescent horns, moon eyes and a tummy full of star freckles.
    mouth 0..1, eyes moon | happy | shut, brow <0 angry .. >0 pleading. Returns the world position of the mouth."""
    i = len(m.v)
    fur, deep, pale = "#6d55b8", "#43317f", "#a994ea"
    a = np.linspace(0, 2 * pi, 91)
    v = np.linspace(-1, 1, 46)
    # Gumdrop outline with overlapping rows of pointed tufts.
    h = 1.75 + 1.75 * v
    r = 1.95 * np.sqrt(np.clip(1 - np.abs(v) ** 2.7, 0, 1)) * (1 - 0.13 * v)
    row = (v + 1) * 4.5
    tuft = 0.1 * (row % 1) * np.clip(1.2 - np.abs(v), 0, 1)
    zig = np.abs(((a[None] * 13 / pi + np.floor(row)[:, None]) % 2) - 1)
    front = np.clip(np.cos(a), 0, 1)[None] ** 2 * np.exp(-((v[:, None] - 0.15) / 0.55) ** 2)
    rad = r[:, None] + (tuft[:, None] * (0.3 + zig)) * (1 - 0.92 * front) + 0.03 * sin(2.4 * t)
    p = np.stack((rad * np.sin(a), np.broadcast_to(h[:, None], rad.shape), 0.92 * rad * np.cos(a)), 2)
    p[:, :, 1] *= 1 + 0.025 * sin(2.4 * t) + stretch
    _outlined(m, p, fur, 0.07)

    def skin(x, y, lift=0.0):
        q = np.clip((y - 1.75) / 1.75, -0.98, 0.98)
        rr = 1.95 * np.sqrt(1 - abs(q) ** 2.7) * (1 - 0.13 * q)
        return V(x, y * (1 + stretch), 0.92 * np.sqrt(max(0.02, rr**2 - x**2)) + lift)

    # Tummy with freckles which light up when he is fed.
    m.ball(skin(0, 0.95, -0.42), (0.98, 0.72, 0.5), SOLID, _ink(pale), n=29, m=17)
    for j, (x, y) in enumerate(((-0.5, 1.05), (-0.2, 0.72), (0.12, 1.12), (0.42, 0.78), (0.6, 1.12), (-0.62, 0.7), (0.1, 0.55))):
        lit = belly * 7 > j
        z = 0.92 * 1.74 - 0.42 + 0.5 * np.sqrt(max(0.05, 1 - (x / 0.98) ** 2 - ((y - 0.95) / 0.72) ** 2))
        m.ball(V(x, y * (1 + stretch), skin(0, 0.95, -0.42)[2] + 0.5 * np.sqrt(max(0.05, 1 - (x / 0.98) ** 2 - ((y - 0.95) / 0.72) ** 2))),
               V(1, 1, 0.5) * (0.085 if lit else 0.06), GLOW if lit else DETAIL, 0 if lit else _ink("#fff0b8"), n=9, m=7)
    top = 3.42 * (1 + stretch)
    for d in (-1, 1):
        # Crescent horns, moss ears, arms, feet.
        _tube(m, [V(0.75 * d, top - 0.45, 0), V(1.28 * d, top + 0.05, 0), V(1.35 * d, top + 0.62, 0.05), V(1.0 * d, top + 1.02, 0.1)],
              [0.25, 0.22, 0.15, 0.03], SOLID, _ink("#f3dfae"), n=15)
        w = 0.14 * sin(3 * t + d)
        _tube(m, [V(1.6 * d, 2.35, 0), V(2.15 * d, 2.3 + w, 0.05), V(2.5 * d, 1.9 + w, 0.1)], [0.26, 0.24, 0.05], SOLID, _ink(deep), n=13)
        hand = V(1.35 * d - 0.75 * d * arms, 1.15 + 0.42 * arms + 0.05 * sin(5 * t + d), 1.55 + 0.35 * arms)
        _tube(m, [V(1.6 * d, 1.55, 0.6), V(1.85 * d - 0.3 * d * arms, 1.2, 1.2), hand], [0.26, 0.25, 0.24], SOLID, _ink(deep), n=15)
        m.ball(V(0.85 * d, 0.2, 1.2), (0.5, 0.27, 0.62), SOLID, _ink(deep), n=21, m=13)
        for x in (-0.22, 0, 0.22):
            m.ball(V(0.85 * d + x, 0.14, 1.78), (0.1, 0.1, 0.09), SOLID, _ink("#f3dfae"), n=9, m=7)
        # Eyes.
        e = skin(0.62 * d, 2.42, -0.16)
        if eyes == "happy":
            b = np.linspace(0.15, pi - 0.15, 9)
            _tube(m, np.stack((e[0] + 0.36 * np.cos(b), e[1] - 0.1 + 0.3 * np.sin(b), np.full(9, e[2] + 0.27)), 1), np.full(9, 0.055), SOLID, _ink("#1d1433"), n=9)
        else:
            open_ = 0.06 if eyes == "shut" else 1 - 0.8 * lid
            m.ball(e, (0.5, 0.52 * open_, 0.36), GLOW if dark else SOLID, _ink("#fff3c4"), n=25, m=17)
            if open_ > 0.2:
                # Pupil and highlights lie on the eyeball, turned along its surface.
                size = V(0.5, 0.52 * open_, 0.36)

                def on_eye(x, y, lift):
                    x, y = np.clip(x, -0.4, 0.4), np.clip(y, -0.42 * open_, 0.42 * open_)
                    q = V(x, y, 0.36 * np.sqrt(max(0.05, 1 - (x / size[0]) ** 2 - (y / size[1]) ** 2)))
                    n = unit(q / size**2)
                    return e + q + n * lift, rot(np.arctan2(n[0], n[2])) @ tilt(-np.arcsin(n[1]))

                k = 0.25 * pupil
                gx, gy = look[0] * 0.17 - 0.05 * d, look[1] * 0.15 * open_
                q, B = on_eye(gx, gy, 0.0)
                m.ball(q, (k, k * min(1.12, 1.5 * open_), 0.05), DETAIL, _ink("#1d1433"), B, 21, 13)
                q, B = on_eye(gx + 0.08, gy + 0.11 * open_, 0.05)
                m.ball(q, V(0.085, 0.085, 0.02) * pupil, DETAIL, _ink("#fffffa"), B, 11, 8)
                q, B = on_eye(gx - 0.09, gy - 0.1 * open_, 0.05)
                m.ball(q, V(0.04, 0.04, 0.015) * pupil, DETAIL, _ink("#fffffa"), B, 9, 7)
        y0 = 3.02 + 0.06 * abs(brow)
        inner, outer = V(0.33 * d, y0 + 0.17 * brow, 0), V(0.95 * d, y0 - 0.12 * brow, 0)
        for q in (inner, outer):
            q[2] = skin(q[0], q[1])[2] + 0.06
            q[1] *= 1 + stretch
        _tube(m, [inner, (inner + outer) / 2 + V(0, 0.05, 0.05), outer], [0.06, 0.09, 0.05], SOLID, _ink("#2a1d55"), n=9)
        m.ball(skin(1.0 * d, 1.92, -0.03), (0.2, 0.12, 0.07), SOLID, _ink("#d987c4"), n=13, m=9)
    for x in (-0.18, 0.02, 0.2):
        _tube(m, [V(x * 0.5, top - 0.05, 0), V(x * 1.4, top + 0.35, 0), V(x * 2.4 + 0.08 * sin(4 * t), top + 0.5, 0)], [0.12, 0.09, 0.02], SOLID, _ink(deep), n=9)
    c = skin(0, 1.72, 0.0)
    if mouth > 0.12:
        w, hh = 0.42 + 0.35 * mouth, 0.1 + 0.52 * mouth
        m.ball(c + V(0, 0, -0.08), (w, hh, 0.2), SOLID, _ink("#2b1038"), n=27, m=17)
        m.ball(c + V(0, -0.5 * hh, 0.03), (0.6 * w, 0.42 * hh, 0.12), SOLID, _ink("#ff7fa6"), n=17, m=11)
        for d in (-1, 1) if mouth > 0.3 else ():
            m.ball(c + V(0.42 * w * d, 0.78 * hh, 0.09), (0.09, 0.12, 0.05), SOLID, _ink("#fffaf0"), n=11, m=8)
    else:
        x = np.linspace(-0.42, 0.42, 9)
        bend = 0.9 if brow >= -0.2 else -0.5
        _tube(m, np.stack((x, c[1] - 0.16 * bend + bend * x**2, np.full(9, c[2] + 0.06)), 1), np.full(9, 0.045), SOLID, _ink("#1d1433"), n=9)
    if tongue > 0.02:
        q = c + V(0.62 * sin(6 * t), -0.02, 0.2)
        _tube(m, [c + V(0, -0.05, 0.05), (c + q) / 2 + V(0, -0.12, 0.12), q + V(0, 0.18 * tongue, 0)], [0.13, 0.15, 0.1], SOLID, _ink("#ff7fa6"), n=11)
    moved(m, i, rot(yaw), o, s)
    return np.asarray(o) + rot(yaw) @ (c * s), rot(yaw)
