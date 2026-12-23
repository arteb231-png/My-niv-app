"""Kapa the water drop and everybody she meets. All designs are original to this story."""
from math import cos, pi, sin

import numpy as np

from engine.characters import DETAIL, SOLID, _slab, _tube
from engine.characters import _ink as _pack
from engine.core import V, ease, eye3, lathe, lerp, normals, roll, rot, roundmesh, smooth, tilt, unit, up

GLOW, CLOUD, LIQUID, WATER, PIPE, WHITE, SHELL = 80, 84, 85, 86, 87, 89, 3


def ink(c):
    """Packed colour that survives the shader's +.5 (a blue of ff would carry into green)."""
    r, g, b = (int(c[i : i + 2], 16) for i in (1, 3, 5))
    return _pack(f"#{r:02x}{g:02x}{min(b, 0xFC) & 0xFE:02x}")


SHADER = """
void deform(inout vec3 p,inout vec3 n){}
void paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit){
    vec3 t=mix(vec3(1.),vec3(.249,.363,.647),storm);
    float era=floor((p.x+500.)/1000.);
    if(k==20||((k==24)&&era==2.)){
        float L=clamp(dot(col,vec3(.3,.5,.2)),0.,1.);
        vec3 grass=mix(vec3(.06,.2,.24),vec3(.62,.84,.3),L)+.16*(a-.5);
        if(era==0.)col=grass;
        if(era==1.)col=mix(vec3(.07,.2,.25),vec3(.74,.86,.3),L)+vec3(.25,.12,-.05)*(a-.5);
        if(era==2.)col=mix(col,grass,smoothstep(104.,140.,p.z+18.*(a-.5)));
        if(era==3.)col=mix(vec3(.3,.15,.3),vec3(1.12,.74,.28),L)+.2*(a-.5);
        if(era==4.)col=mix(vec3(.1,.12,.2),vec3(.5,.55,.68),L);
    }
    if(k==46&&era==4.)col=vec3(1.5,1.05,.5)/t-vec3(1.91,.824,.103)*(.73+.41*storm)*.55/t;
    if(k==80)col=vec3(1.75,1.22,.5)/t;
    if(k==84)col=mix(vec3(.70,.77,.97),vec3(1.06,1.03,1.02),smoothstep(-.55,.55,nl+.35*n.y))/mix(vec3(1.),t,.35);
    if(k==85){
        float u=smoothstep(9.62,9.84,sec);
        vec3 tea=vec3(.62,.27,.07),lake=vec3(.08,.52,.60);
        if(sec>30.)u=0.;
        col=mix(tea,lake,u)*(1.+.25*(a-.5));
    }
    if(k==86){
        float w=sin(p.x*1.3+sec*2.2+3.*a)*sin(p.z*1.1-sec*1.7);
        col=mix(vec3(.04,.36,.55),vec3(.2,.78,.85),.5+.5*w*.6);
        if(w>.82)col=vec3(1.05);
        col/=mix(vec3(1.),t,.5);
    }
    if(k==87)col=vec3(.17,.2,.3)/t;
    if(k==88)col=vec3(.42,.5,.66)/t;
    if(k==89)col=vec3(.985,.99,1.0)/t;
}
"""


def moved(m, start, R=eye3, p=(0, 0, 0), s=1.0):
    for a in m.v[start:]:
        a[:, :3] = (a[:, :3] * s) @ R.T + np.asarray(p)
        a[:, 3:6] = a[:, 3:6] @ R.T


def facing(o, eye, most=1.0):
    """Rotation whose +Z looks from o to the eye, pitch limited."""
    d = unit(np.asarray(eye) - o)
    return rot(np.arctan2(d[0], d[2])) @ tilt(-np.clip(np.arcsin(d[1]), -most, most))


def fat(m, pts, radii, c, w=0.08, n=25, flat=1.0, R=None):
    """Big tube with a thick ink outline."""
    radii = np.asarray(radii, float)
    _tube(m, pts, radii, SOLID, ink(c), n=n, flat=flat, R=R)
    _tube(m, pts, radii + w, SHELL, 0, n=n, flat=flat, R=R)


def blob(m, p, size, c, w=0.08, R=eye3, n=33, r=21):
    m.ball(p, size, SOLID, ink(c), R, n, r)
    m.ball(p, np.asarray(size) * np.ones(3) + w, SHELL, 0, R, n, r)


# ---------- Kapa ----------
def kapa(m, o, R=eye3, s=1.0, t=0.0, mood="happy", squash=0.0, tint=0.0, hat=None, arms=(0.0, 0.0), flake=0.0, blink=0.0, look=(0.0, 0.0), blush=1.0):
    """Drop of radius .5 s. o is the middle of her round part. squash > 0 flattens. arms: 0 down .. 1 up."""
    i = len(m.v)
    body = np.array([0.35, 0.72, 0.98]) * (1 - tint) + np.array([0.86, 0.52, 0.2]) * tint if tint >= 0 else np.array([0.35, 0.72, 0.98]) * (1 + tint * np.array([1.0, 0.5, 0.25]))
    if flake:
        body = lerp(body, np.array([0.8, 0.93, 1.0]), flake)
    c = ink("#" + "".join(f"{int(255 * x):02x}" for x in body))
    v = np.linspace(-1, 1, 33)
    tip = 1.35 * (1 - 0.3 * flake)
    y = np.where(v < 0.25, 0.5 * np.sin(v * pi / 2), 0.0)
    q0 = 0.5 * sin(0.25 * pi / 2)
    u = np.clip((v - 0.25) / 0.75, 0, 1)
    y = np.where(v < 0.25, y, q0 + (tip - 0.5 - q0 + 0.12) * u)
    r = np.where(v < 0.25, 0.5 * np.cos(v * pi / 2), 0.5 * cos(0.25 * pi / 2) * (1 - u) ** 0.8 * (1 + 0.5 * u * (1 - u)))
    p = lathe(np.maximum(r, 0.002), y, 41)
    bend = 0.16 * sin(5 * t)
    p[:, :, 0] += bend * np.clip(p[:, :, 1], 0, 2) ** 2
    n = normals(p)
    m.add(p, SOLID, c, n=n, uv=p)
    m.add(p + 0.045 * n, SHELL, n=n)
    m.ball(V(-0.2, 0.24, 0.36), (0.07, 0.11, 0.03), DETAIL, ink("#fbffff"), roll(-0.5) @ rot(-0.5), 11, 8)
    dark = ink("#14233f")

    def on(x, y):
        return V(x, y, np.sqrt(max(0.01, 0.25 - x * x - y * y)))

    shut = blink > 0.5 or mood in ("joy", "strain")
    for d in (-1, 1):
        e = on(0.17 * d, 0.06)
        B = rot(0.36 * d) @ tilt(-0.1)
        if shut:
            a = np.linspace(0.2, pi - 0.2, 7)
            sg = 1 if mood == "joy" else -0.5
            _tube(m, [e + B @ V(0.085 * cos(b), sg * (0.07 * sin(b) - 0.03), 0.02) for b in a], np.full(7, 0.017), DETAIL, dark, n=7)
        else:
            big = 1.35 if mood == "shock" else 1.0
            m.ball(e, V(0.105, 0.135, 0.03) * big, DETAIL, ink("#fffffa"), B, 17, 11)
            g = B @ V(0.025 * look[0] - 0.012 * d, 0.03 * look[1], 0.024 * big + 0.004 * (big > 1))
            k = 0.5 if mood == "shock" else 0.78
            m.ball(e + g, V(0.085, 0.108, 0.018) * k * big, DETAIL, dark, B, 15, 10)
            m.ball(e + g + B @ V(0.02, 0.035, 0.018), V(0.026, 0.03, 0.01), DETAIL, ink("#fffffa"), B, 9, 7)
            if mood == "meh":
                m.ball(e + B @ V(0, 0.085, 0.012), (0.125, 0.075, 0.045), DETAIL, c, B, 13, 9)
        slope = dict(angry=-1, meh=-0.2, shock=0.5, sad=1).get(mood, 0.25)
        b0, b1 = on(0.09 * d, 0.25 + 0.05 * slope), on(0.25 * d, 0.25 - 0.05 * slope)
        _tube(m, [b0 * 1.05, (b0 + b1) / 2 * 1.1 + up * 0.015, b1 * 1.05], [0.014, 0.02, 0.012], DETAIL, dark, n=7)
        m.ball(on(0.29 * d, -0.08), V(0.06, 0.04, 0.02) * (0.5 + 0.5 * blush), DETAIL, ink("#ff8fb0"), rot(0.6 * d), 11, 8)
        # Little arms and feet.
        up_ = arms[(d + 1) // 2]
        h = V((0.8 - 0.12 * up_) * d, lerp(-0.3, 0.5, up_) + 0.05 * sin(11 * t + d) * up_, 0.12)
        _tube(m, [V(0.45 * d, -0.06, 0.05), V(0.68 * d, lerp(-0.16, 0.08, up_), 0.08), h], [0.04, 0.034, 0.03], SOLID, dark, n=9)
        m.ball(h, 0.06, SOLID, dark, n=11, m=8)
        m.ball(V(0.17 * d, -0.52, 0.08), (0.11, 0.06, 0.15), SOLID, dark, n=11, m=8)
    if mood in ("joy", "shock", "happy"):
        w, h = dict(joy=(0.13, 0.1), shock=(0.065, 0.1), happy=(0.085, 0.055))[mood]
        e = on(0, -0.15)
        m.ball(e, (w, h, 0.025), DETAIL, ink("#3a1030"), tilt(0.25), 17, 11)
        m.ball(e + V(0, -0.45 * h, 0.012), (0.62 * w, 0.42 * h, 0.02), DETAIL, ink("#ff7f9c"), tilt(0.25), 13, 9)
    else:
        x = np.linspace(-0.09, 0.09, 7)
        g = dict(meh=0.0, angry=-4.0, sad=-5.0, strain=0.0).get(mood, 4.0)
        zig = 0.018 * np.cos(np.arange(7) * pi) if mood == "strain" else 0
        _tube(m, [on(a, -0.15 + g * (a * a - 0.004) + z) * 1.02 for a, z in zip(x, np.broadcast_to(zig, 7))], np.full(7, 0.014), DETAIL, dark, n=7)
    # Era costumes.
    if hat == "old":
        for j in range(7):
            a = (j - 3) * 0.32
            L = 0.34 - 0.03 * abs(j - 3)
            b = on(0.3 * sin(a), -0.24)
            _tube(m, [b, b + V(0.05 * sin(a), -0.5 * L, 0.05), b + V(0.02 * sin(5 * t + j), -L, 0.02)], [0.07, 0.06, 0.015], SOLID, ink("#f2f0ff"), n=9)
        for d in (-1, 1):
            _tube(m, [on(0.03 * d, -0.09) * 1.05, on(0.13 * d, -0.12) * 1.1, on(0.25 * d, -0.06) * 1.12], [0.035, 0.045, 0.01], SOLID, ink("#f2f0ff"), n=9)
        m.shape(V(0.05, 0.62, 0), [0.24, 0.17, 0.09, 0.01], [0, 0.18, 0.36, 0.54], SOLID, ink("#ff5f8f"), roll(-0.12), 17)
        m.ball(V(0.12, 1.17, 0), 0.07, SOLID, ink("#ffd23f"), n=11, m=8)
    if hat == "leaf":
        for a in (-0.7, 0.1, 0.9):
            _tube(m, [V(0.02, 0.62, 0), V(0.25 * sin(a), 0.92, 0.1), V(0.6 * sin(a), 0.86 + 0.1 * cos(a), 0.2)], [0.02, 0.1, 0.015], SOLID, ink("#62b04a"), n=9, flat=0.35)
    if hat == "scarf":
        a = np.linspace(0, 2 * pi, 17)
        _tube(m, np.stack((0.45 * np.sin(a), -0.27 + 0 * a, 0.45 * np.cos(a)), 1), np.full(17, 0.075), SOLID, ink("#ff5a4f"), n=9)
        _tube(m, [V(0.22, -0.3, 0.42), V(0.5, -0.25, 0.1), V(0.75, -0.18 + 0.12 * sin(13 * t), -0.4), V(0.9, -0.1 + 0.18 * sin(13 * t - 1), -0.9)], [0.07, 0.08, 0.08, 0.06], SOLID, ink("#ff5a4f"), n=9, flat=0.5)
    if hat == "carrot":
        m.shape(V(0, 0.56, 0), [0.01, 0.34, 0.36, 0.34, 0.01], [0, 0, 0.05, 0.1, 0.1], SOLID, ink("#ff8a2b"), roll(0.18), 21)
        for d in (-1, 1):
            _tube(m, [on(0.02 * d, -0.06) * 1.04, on(0.16 * d, -0.1) * 1.12, on(0.3 * d, -0.2) * 1.25], [0.03, 0.05, 0.012], SOLID, ink("#3a2418"), n=9)
    if hat == "umbrella":
        h = V(0.68, 0.5, 0.12)
        m.rod(h - up * 0.1, h + up * 0.95, 0.022, SOLID, ink("#4a3040"), 7)
        for j in range(8):
            a = np.linspace(j * pi / 4, (j + 1) * pi / 4, 7)
            v_ = np.linspace(0, 1, 6)[:, None]
            q = np.stack((0.95 * np.sin(v_ * 1.35) * np.sin(a), 0.5 * np.cos(v_ * 1.35) + 0 * a, 0.95 * np.sin(v_ * 1.35) * np.cos(a)), 2)
            m.add(q + h + up * 0.5, SOLID, ink("#ffd23f" if j % 2 else "#ff5a7a"), uv=q, closed=False)
    if hat == "lemon":
        lemon(m, V(0, 0.64, 0), roll(0.2) @ tilt(0.35), 0.42)
    if flake > 0.02:
        ice = ink("#eefaff")
        for j in range(6):
            A = roll(j * pi / 3 + 0.4 * sin(t))
            L = 1.15 * flake
            m.rod(A @ V(0, 0.42, -0.06), A @ V(0, 0.42 + 0.62 * L, -0.06), 0.045, SOLID, ice, 9)
            m.ball(A @ V(0, 0.42 + 0.62 * L, -0.06), 0.075 * flake, SOLID, ice, n=9, m=7)
            for d in (-1, 1):
                b = V(0, 0.42 + 0.33 * L, -0.06)
                m.rod(A @ b, A @ (b + V(0.24 * d, 0.2, 0) * flake), 0.035, SOLID, ice, 7)
    sq = np.diag([1 + 0.5 * squash, 1 - squash, 1 + 0.5 * squash])
    for a in m.v[i:]:
        a[:, :3] = a[:, :3] @ sq
    moved(m, i, R, o, s)


def lemon(m, p, R=eye3, r=0.42):
    m.shape(p, [0.01, r, 1.04 * r, r, 0.01], [-0.06, -0.06, 0, 0.06, 0.06], SOLID, ink("#ffd21f"), R, 29)
    for side in (-1, 1):
        m.ball(p + R @ V(0, 0.062 * side, 0), (0.86 * r, 0.012, 0.86 * r), DETAIL, ink("#fff6c0"), R, 25, 7)
        for j in range(8):
            A = R @ rot(j * pi / 4)
            m.ball(p + A @ V(0, 0.072 * side, 0.5 * r), (0.14 * r, 0.012, 0.3 * r), DETAIL, ink("#ffe45c"), A, 11, 7)


def mist(m, o, t, r=1.0, n=9, up_=0.0):
    """Toon steam puffs hugging a point."""
    for j in range(n):
        a = j * 2.4 + 1.2 * t
        u = (j / n + 0.7 * t) % 1
        q = V(r * (0.5 + 0.6 * u) * cos(a), -r * (0.35 + 1.5 * u) * (1 if up_ else 0.6), r * (0.5 + 0.6 * u) * sin(a))
        m.ball(o + q, r * 0.42 * sin(pi * (0.12 + 0.8 * u)), CLOUD, n=13, m=9)


# ---------- dinosaur ----------
SKIN, SPOT, BELLY = "#ff8d5c", "#d9486a", "#ffe0a8"


def dino(m, spine, radii, t, look=None, mood="calm", mouth=0.0, blink=0.0, w=0.12, lump=None, legs=True):
    """Long-neck in sunset coral with raspberry plates. spine runs tail tip -> head. lump: (index position, size)."""
    pts, rad = np.asarray(spine, float), np.asarray(radii, float).copy()
    tt = np.arange(len(pts))
    fine = np.linspace(0, len(pts) - 1, 7 * (len(pts) - 1) + 1)
    curve = smooth(np.column_stack((tt * 1.0, pts)), 0.28)
    P = curve(fine)
    P[0], P[-1] = pts[0], pts[-1]
    r = np.interp(fine, tt, rad)
    if lump:
        r = r + lump[1] * np.exp(-(((fine - lump[0]) / 0.32) ** 2))
    fat(m, P[::2], r[::2], SKIN, w, 25)
    ax = np.gradient(P, axis=0)
    for i in range(6, len(P) - 6, 4):  # soft round plates down the back
        d = unit(ax[i])
        n = unit(up - d * (up @ d) + V(1e-6, 0, 0))
        k = 0.34 * r[i] + 0.16
        m.ball(P[i] + n * (r[i] + 0.1 * k), V(0.28 * k + 0.05, 1.0 * k, 0.8 * k), SOLID, ink(SPOT), np.column_stack((np.cross(n, d), n, d)), 13, 9)
    if legs:
        for x, z, ph in legs:
            j = int(np.argmin(np.abs(P[:, 0] - x) + (np.abs(P[:, 1] - 6.5) > 3) * 99))
            top = P[j] + V(0, -0.35 * r[j], z * 0.62 * r[j])
            foot = V(top[0], 0.35, top[2] * 1.15)
            fat(m, [top, (top + foot) / 2, foot], [0.95, 0.8, 0.85], SKIN, w, 19)
            for d in (-0.5, 0, 0.5):
                m.ball(foot + V(-0.75, -0.1, d), 0.24, SOLID, ink(BELLY), n=11, m=8)
    head = P[-1]
    f = unit(ax[-1]) if look is None else unit(np.asarray(look, float))
    H = np.column_stack((unit(np.cross(up, f)), np.cross(f, unit(np.cross(up, f))), f))
    k = rad[-1] / 0.85
    at = lambda x, y, z: head + H @ (V(x, y, z) * k)
    blob(m, at(0, 0.25, 0.35), V(1.05, 0.95, 1.15) * k, SKIN, w * 0.8, H)
    blob(m, at(0, -0.05, 1.3), V(0.92, 0.62, 0.98) * k, "#ffa274", w * 0.8, H)
    if mouth > 0.03:
        blob(m, at(0, -0.42 - 0.4 * mouth, 1.05), V(0.8, 0.3, 0.95) * k, SKIN, w * 0.7, H @ tilt(0.45 * mouth))
        m.ball(at(0, -0.32 - 0.2 * mouth, 1.3), V(0.72, 0.12 + 0.36 * mouth, 0.8) * k, SOLID, ink("#5a1530"), H, 19, 13)
        m.ball(at(0, -0.42 - 0.38 * mouth, 1.35), V(0.48, 0.12, 0.66) * k, SOLID, ink("#ff7f9c"), H, 15, 9)
    else:
        a = np.linspace(-1.15, 1.15, 11)
        _tube(m, [at(0.9 * sin(b), -0.24 + 0.16 * sin(b) ** 2, 1.33 + 0.98 * cos(b)) for b in a], np.full(11, 0.045 * k), DETAIL, ink("#3a1424"), n=7)
    for d in (-1, 1):
        m.ball(at(0.3 * d, 0.28, 2.1), V(0.1, 0.13, 0.08) * k, DETAIL, ink("#7a2540"), H, 11, 8)
        e, B = at(0.74 * d, 0.72, 0.95), H @ rot(0.55 * d)
        if blink > 0.5 or mood == "happy" or (mood == "wink" and d > 0):
            m.ball(e, V(0.36, 0.44, 0.24) * k, SOLID, ink("#f57f50"), B, 21, 15)
            a = np.linspace(0.2, pi - 0.2, 8)
            _tube(m, [e + B @ (V(0.27 * cos(b), 0.22 * sin(b) - 0.1, 0.02 + 0.24 * np.sqrt(max(0, 1 - (0.75 * cos(b)) ** 2 - (0.5 * sin(b) - 0.23) ** 2))) * k) for b in a], np.full(8, 0.05 * k), DETAIL, ink("#2a1020"), n=8)
        else:
            m.ball(e, V(0.36, 0.44, 0.24) * k, SOLID, ink("#fffaf0"), B, 21, 15)
            gx, gy = dict(shy=(0.1, 0.14), wow=(0, -0.05)).get(mood, (0.02 * d, -0.05))
            m.ball(e + B @ (V(gx, gy, 0.2) * k), V(0.21, 0.27, 0.07) * k * (0.75 if mood == "wow" else 1), DETAIL, ink("#2a1020"), B, 17, 11)
            m.ball(e + B @ (V(gx + 0.07, gy + 0.1, 0.265) * k), V(0.07, 0.08, 0.025) * k, DETAIL, ink("#fffffa"), B, 9, 7)
        m.ball(at(0.88 * d, 0.0, 1.35), V(0.1, 0.16, 0.24) * k * (1.6 if mood == "shy" else 1), DETAIL, ink("#ff4f6e" if mood == "shy" else "#ff7a6a"), H @ rot(0.2 * d), 13, 9)
        _tube(m, [at(0.45 * d, 1.05, -0.1), at(0.55 * d, 1.5, -0.2), at(0.62 * d, 1.75, -0.1)], [0.13 * k, 0.1 * k, 0.16 * k], SOLID, ink(SPOT), n=9)
    return P, r, at


# ---------- mammoth ----------
def mammoth(m, o, t, itch=0.0, inhale=0.0, sneeze=0.0, trunk=None):
    """Plum mammoth with a caramel fringe. Faces +Z. Returns the trunk tip."""
    i = len(m.v)
    wool, dark, light = "#8a4f6d", "#5c3150", "#e8a15c"
    br = 1 + 0.02 * sin(2.2 * t) + 0.07 * inhale - 0.06 * sneeze
    shake = 0.05 * itch * sin(44 * t)
    blob(m, V(0, 4.3, -3.2), V(3.0, 3.1, 3.7) * br, wool, 0.11, n=41, r=27)
    for x, z in ((-1.7, -5.2), (1.7, -5.2), (-1.8, -1.2), (1.8, -1.2)):
        fat(m, [V(x, 3, z), V(x, 1.6, z), V(x, 0.35, z)], [1.05, 0.95, 0.98], dark, 0.1, 19)
        for d in (-0.5, 0, 0.5):
            m.ball(V(x + d, 0.25, z + 0.85), 0.24, SOLID, ink("#f3dfc0"), n=11, m=8)
    for j in range(26):  # long skirt of wool
        a = j / 26 * 2 * pi
        b = V(2.85 * sin(a), 3.4, -3.2 + 3.55 * cos(a)) * V(br, 1, 1)
        _tube(m, [b + V(0, 0.5, 0), b + V(0.12 * sin(a), -0.7, 0.12 * cos(a)), b + V(0.08 * sin(3 * t + j), -1.75 - 0.3 * sin(j * 1.9), 0)], [0.34, 0.42, 0.05], SOLID, ink(dark if j % 2 else wool), n=9)
    h = V(shake, 6.3 + 0.35 * inhale - 0.7 * sneeze, 0.9 - 0.7 * inhale + 0.9 * sneeze)
    H = tilt(-0.28 * inhale + 0.4 * sneeze)
    at = lambda x, y, z: h + H @ V(x, y, z)
    blob(m, h, (1.9, 2.0, 1.75), wool, 0.1, H, 37, 23)
    blob(m, at(0, 1.55, -0.15), (1.25, 0.95, 1.1), light, 0.09, H)
    for j in range(9):
        x = (j - 4) * 0.3
        _tube(m, [at(0.5 * x, 2.2, 0.5), at(0.95 * x, 1.75, 1.35), at(1.15 * x + 0.05 * sin(4 * t + j), 0.95 - 0.08 * (j % 2), 1.72)], [0.2, 0.25, 0.03], SOLID, ink(light), n=9)
    for d in (-1, 1):
        flap = 0.2 * sin(2.4 * t) + 0.5 * inhale + 0.9 * sneeze
        E = H @ rot(d * (0.5 - 0.4 * flap))
        blob(m, at(1.95 * d, 0.35, -0.3), (0.95, 1.15, 0.25), dark, 0.08, E, 21, 13)
        m.ball(at(1.98 * d, 0.3, -0.14), (0.62, 0.8, 0.22), SOLID, ink("#e58fa0"), E, 17, 11)
        e, B = at(0.68 * d, 0.42, 1.55), H @ rot(0.28 * d)
        closed = sneeze > 0.05 or inhale > 0.75
        if closed:
            _tube(m, [e + B @ V(-0.3 * d, 0.16, 0.16), e + B @ V(0.12 * d, 0.0, 0.2), e + B @ V(-0.3 * d, -0.16, 0.16)], [0.06, 0.07, 0.06], DETAIL, ink("#2a1020"), n=8)
        else:
            m.ball(e, (0.42, 0.5 + 0.06 * itch, 0.25), SOLID, ink("#fffaf0"), B, 23, 15)
            g = V(-0.17 * d * (0.4 + 0.6 * itch), -0.2, 0.2)  # cross-eyed at the tip of his own trunk
            m.ball(e + B @ g, V(0.2, 0.25, 0.07) * (1 - 0.35 * itch), DETAIL, ink("#2a1020"), B, 17, 11)
            m.ball(e + B @ (g + V(0.06, 0.09, 0.065)), (0.065, 0.075, 0.025), DETAIL, ink("#fffffa"), B, 9, 7)
            m.ball(e + B @ V(0, 0.4, 0.03), (0.47, 0.17, 0.27), SOLID, ink(wool), B, 15, 9)
        fat(m, [at(0.95 * d, -0.75, 1.2), at(1.5 * d, -1.7, 2.2), at(1.75 * d, -1.65, 3.5), at(1.35 * d, -0.75, 4.3)], [0.33, 0.33, 0.26, 0.05], "#fff0cf", 0.07, 17)
        m.ball(at(1.15 * d, -0.35, 1.45), (0.3, 0.2, 0.1), DETAIL, ink("#ff7f8f"), B, 13, 9)
    tip = V(0.1 * itch * sin(17 * t) + shake, 3.7 + 0.12 * itch * sin(23 * t) + 1.3 * inhale - 0.4 * sneeze, 7.4 - 1.5 * inhale + 1.6 * sneeze)
    pts = [at(0, -0.2, 1.35), at(0, -1.7, 2.2), V(0.5 * tip[0], tip[1] - 1.0 + 0.6 * sneeze, lerp(h[2] + 2.6, tip[2], 0.45)), V(tip[0], tip[1] - 0.55 + 0.5 * sneeze, tip[2] - 0.75), tip]
    fat(m, pts, [0.82, 0.62, 0.48, 0.42, 0.44 + 0.12 * inhale + 0.2 * sneeze], wool, 0.08, 23)
    q = unit(tip - pts[3])
    m.ball(tip + q * 0.32, V(0.34, 0.34, 0.12), SOLID, ink("#e58fa0"), np.column_stack((V(1, 0, 0), np.cross(q, V(1, 0, 0)), q)), 17, 9)
    moved(m, i, eye3, o)
    return np.asarray(o) + tip


# ---------- kitchen things ----------
def cup(m, o, fill=1.0, R=eye3, s=1.0, surface=True):
    """Mug, radius .42, height .8; o is the middle of its base."""
    i = len(m.v)
    c = ink("#ff6b57")
    m.shape(V(0, 0, 0), [0.01, 0.34, 0.4, 0.42, 0.43, 0.44, 0.38, 0.36, 0.33, 0.01], [0, 0, 0.05, 0.3, 0.76, 0.8, 0.8, 0.3, 0.08, 0.07], SOLID, c, n=37)
    for j in range(9):
        a = j * 2 * pi / 9
        m.ball(V(0.43 * sin(a), 0.42 + 0.09 * (-1) ** j, 0.43 * cos(a)), (0.055, 0.055, 0.02), DETAIL, ink("#fff3dc"), rot(a), 11, 8)
    a = np.linspace(-1.25, 1.25, 9)
    _tube(m, np.stack((0.4 + 0.3 * np.cos(a), 0.42 + 0.26 * np.sin(a), 0 * a), 1), np.full(9, 0.055), SOLID, c, n=11)
    if surface:
        m.shape(V(0, 0.08 + 0.6 * fill, 0), [0.001, 0.2, 0.375], [0, 0, 0], LIQUID, n=33)
    moved(m, i, R, o, s)


def teapot(m, o, R=eye3, s=1.0):
    """Spout along -X; its mouth is at (-1.1, .32, 0)."""
    i = len(m.v)
    c = "#3f8fb5"
    blob(m, V(0, 0, 0), (0.62, 0.55, 0.62), c, 0.035)
    _tube(m, [V(-0.4, -0.15, 0), V(-0.75, 0.0, 0), V(-0.95, 0.24, 0), V(-1.1, 0.32, 0)], [0.24, 0.19, 0.15, 0.17], SOLID, ink(c), n=17)
    a = np.linspace(-1.2, 1.2, 9)
    _tube(m, np.stack((0.5 + 0.42 * np.cos(a), 0.05 + 0.4 * np.sin(a), 0 * a), 1), np.full(9, 0.07), SOLID, ink("#2b3550"), n=11)
    m.shape(V(0, 0.48, 0), [0.32, 0.3, 0.12, 0.01], [0, 0.06, 0.13, 0.14], SOLID, ink("#2b3550"), n=21)
    m.ball(V(0, 0.68, 0), 0.09, SOLID, ink("#ffd23f"))
    for j in range(8):
        a = j * pi / 4 + 0.3
        m.ball(V(0.6 * sin(a), 0.05, 0.6 * cos(a)), (0.09, 0.09, 0.03), DETAIL, ink("#fff3dc"), rot(a), 11, 8)
    moved(m, i, R, o, s)


def cauldron(m, o, t, s=1.0, fire=True):
    i = len(m.v)
    m.shape(V(0, 0, 0), [0.01, 0.6, 1.0, 1.15, 1.08, 1.0, 1.08, 1.1, 0.96, 0.9, 0.01], [-0.85, -0.8, -0.5, 0, 0.35, 0.5, 0.56, 0.62, 0.6, 0.35, 0.3], SOLID, ink("#3a3548"), n=41)
    m.shape(V(0, 0.42, 0), [0.001, 0.5, 0.94], [0.05, 0.04, 0], SOLID, ink("#f2b84b"), n=37)
    r = np.random.default_rng(3)
    for j in range(15):
        a, b = r.uniform(0, 2 * pi), 0.82 * np.sqrt(r.random())
        m.ball(V(b * cos(a + 0.25 * t), 0.47 + 0.02 * sin(4 * t + j), b * sin(a + 0.25 * t)), V(0.13, 0.05, 0.11), SOLID, ink(("#ff8a2b", "#fff3dc", "#7fbf4d")[j % 3]), rot(a), 11, 8)
    for d in (-1, 1):  # two forked posts and a bar: nothing between the lens and the pot
        m.rod(V(2.0 * d, -1.7, 0), V(2.0 * d, 2.9, 0), 0.085, SOLID, ink("#7a4a2c"), 9)
        m.rod(V(2.0 * d, 2.6, 0), V(2.0 * d, 3.2, 0.35), 0.06, SOLID, ink("#7a4a2c"), 9)
        m.rod(V(2.0 * d, 2.6, 0), V(2.0 * d, 3.2, -0.35), 0.06, SOLID, ink("#7a4a2c"), 9)
    m.rod(V(-2.4, 2.98, 0), V(2.4, 2.98, 0), 0.075, SOLID, ink("#8a5636"), 9)
    a = np.linspace(-0.05, pi + 0.05, 13)
    _tube(m, np.stack((1.08 * np.cos(a), 0.5 + 1.25 * np.sin(a), 0 * a), 1), np.full(13, 0.04), SOLID, ink("#23202e"), n=8)
    m.rod(V(0, 1.7, 0), V(0, 3.0, 0), 0.03, SOLID, ink("#23202e"), 7)
    if fire:
        for j in range(6):
            a = j * pi / 3
            m.rod(V(0.95 * sin(a), -1.5, 0.95 * cos(a)), V(-0.2 * sin(a), -1.2, -0.2 * cos(a)), 0.13, SOLID, ink("#6b3f28"), 9)
        for j in range(9):
            a = j * 2.4
            h = 0.55 + 0.25 * sin(11 * t + j * 1.7)
            q = V(0.5 * sin(a) * (j % 3) / 2, -1.35, 0.5 * cos(a) * (j % 3) / 2)
            _tube(m, [q, q + V(0.05 * sin(9 * t + j), 0.5 * h, 0), q + V(0.12 * sin(8 * t + j), 1.1 * h, 0)], [0.2, 0.15, 0.01], GLOW if j % 2 else 61, 0, n=9)
    moved(m, i, eye3, o, s)


def cloud(m, o, r, seed=0, n=13, flat=0.62, hollow=False):
    q = np.random.default_rng(seed)
    m.ball(o, V(1, flat, 1) * r, CLOUD, n=31, m=19)
    for j in range(n):
        a, b = j * 2.4, q.uniform(-0.45, 0.65)
        c = np.sqrt(max(0, 1 - b * b))
        w, size = (1.0, q.uniform(0.2, 0.3)) if hollow else (0.82, q.uniform(0.3, 0.52))  # hollow: room for the lens inside
        m.ball(o + V(w * r * c * cos(a), flat * r * b, w * r * c * sin(a)), r * size, CLOUD, n=21, m=13)
