"""The tenants of the tall night house. All designs are original to this story."""
from math import cos, pi, sin

import numpy as np

from engine.characters import DETAIL, LIMB, SOLID, _loft, _slab, _tube
from engine.characters import _ink as _pack
from engine.core import V, ease, eye3, lathe, lerp, roll, rot, sat, tilt, unit, up

SHELL, WALL, FLAT, INDOOR = 3, 76, 78, 79
GLOW, ROOM, LIT = 100, 101, 102  # own light: flat, papered wall, softly shaded thing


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
        col=mix(vec3(.10,.30,.34),vec3(.52,.86,.42),L)+.14*(a-.5);
    }
    if(k==21){
        float L=clamp(dot(col,vec3(.3,.5,.2)),0.,1.);
        col=mix(vec3(.16,.36,.42),vec3(.62,.82,.50),L);
    }
    if(k==76){
        // The house is old plaster; every open door spills lamplight on the wall and the steps.
        float r=length(p.xz);
        if(r<9.6&&p.y<40.){
            col=col*mix(vec3(1.),vec3(1.75,1.45,1.05),storm);
            float q=atan(p.x,p.z),g=0.;
            for(int i=0;i<4;i++){
                float d=abs(mod(q-1.9199*float(i)+3.14159,6.28318)-3.14159);
                vec2 e=vec2(d*max(r,4.),p.y-(1.2+6.*float(i))-2.2);
                g+=exp(-dot(e*vec2(.30,.34),e*vec2(.30,.34)))*smoothstep(4.8,5.6,r);
            }
            col+=vec3(.95,.50,.16)/t*g*.62;
        }
    }
    if(k==90)col=vec3(1.35,.92,.38)/t;     // windows of the town
    if(k==100)col*=1.22;
    if(k==101){                            // striped wallpaper, brighter at lamp height
        float q=atan(p.x,p.z)*13.;
        if(abs(n.y)<.5)col*=.95+.07*step(.5,fract(q));
        else{vec2 g=abs(fract(p.xz*vec2(.9,.24)+vec2(0.,.5*floor(p.x*.9)))-.5);col*=1.-.16*smoothstep(.46,.485,max(g.x,g.y));}
        float h=mod(p.y-1.2,6.);
        col*=vec3(1.08,1.0,.90)*(.74+.34*exp(-.22*(h-2.6)*(h-2.6)));
    }
    if(k==102)col*=mix(vec3(.60,.55,.80),vec3(1.12,1.07,.98),smoothstep(-.75,.6,nl));
}
"""


def moved(m, start, R=eye3, p=(0, 0, 0), s=1.0):
    for a in m.v[start:]:
        a[:, :3] = (a[:, :3] * s) @ R.T + np.asarray(p)
        a[:, 3:6] = a[:, 3:6] @ R.T


def fat(m, pts, radii, c, w=0.05, n=17, flat=1.0, R=None, k=SOLID):
    """A thick bent limb with an ink edge."""
    radii = np.asarray(radii, float)
    _tube(m, pts, radii, k, ink(c), n=n, flat=flat, R=R)
    if k not in (SOLID, DETAIL):
        _tube(m, pts, radii + w, SHELL, 0, n=n, flat=flat, R=R)


def blob(m, p, size, c, R=eye3, n=27, r=17, k=SOLID, w=0.05):
    size = np.asarray(size) * np.ones(3)
    m.ball(p, size, k, ink(c), R, n, r)
    if k not in (SOLID, DETAIL):
        m.ball(p, size + w, SHELL, 0, R, n, r)


# ---------- one face kit for everybody who is not a person ----------
class Face:
    """Features laid on an ellipsoid. (az, el) in radians: right and up of the nose line."""

    def __init__(self, m, c, Q, size, skin, k=DETAIL):
        self.m, self.c, self.Q, self.size, self.skin, self.k = m, np.asarray(c, float), Q, np.asarray(size, float), skin, k

    def at(self, az, el, out=0.0):
        d = V(sin(az) * cos(el), sin(el), cos(az) * cos(el))
        n = unit(d / self.size)
        x = unit(np.cross(up, n))
        F = np.column_stack((x, np.cross(n, x), n))
        return self.c + self.Q @ (d * self.size + n * out), self.Q @ F

    def dot(self, az, el, r, c, out=0.0, flat=0.35, turn=0.0, n=19):
        p, F = self.at(az, el, out)
        self.m.ball(p, V(r[0], r[1], flat * min(r)), self.k, ink(c), F @ roll(turn), n, 11)

    def stroke(self, pts, w, c, out=0.02):
        p = [self.at(a, e, out)[0] for a, e in pts]
        _tube(self.m, p, np.broadcast_to(w, len(p)), self.k, ink(c), n=9)

    def eye(self, az, el, r, look=(0, 0), shut=0.0, pupil=0.55, lid=0.0, iris="#2a1a22", angry=0.0):
        if shut > 0.6:
            h = r / self.size[0]
            a = np.linspace(-1, 1, 7)
            return self.stroke([(az + h * x, el - 0.55 * h * (1 - x * x) + 0.2 * h) for x in a], r * 0.13, "#2a1a22", 0.03)
        p, F = self.at(az, el)
        m = self.m
        q = 1 - 0.75 * shut
        m.ball(p, V(r + 0.045, (r * 1.15 + 0.045) * q, 0.30 * r), self.k, ink("#2a1a22"), F, 23, 13)
        m.ball(p + F[:, 2] * 0.05 * r, V(r, r * 1.15 * q, 0.34 * r), self.k, ink("#fffffa"), F, 23, 13)
        o = p + F @ V(0.42 * r * look[0], 0.42 * r * look[1] * q, 0.30 * r)
        m.ball(o, V(pupil * r, pupil * 1.15 * r * q, 0.12 * r), self.k, ink(iris), F, 17, 11)
        m.ball(o + F @ V(0.2 * r, 0.24 * r * q, 0.10 * r), V(0.2 * r, 0.2 * r * q, 0.05 * r), self.k, ink("#fffffa"), F, 11, 7)
        if lid > 0 or angry:
            s = np.sign(az) or 1
            L = F @ roll(0.45 * angry * s)
            m.ball(p + L @ V(0, r * lerp(1.45, 0.62, sat(lid + 0.45 * abs(angry))), 0.10 * r), V(1.22 * r, 0.78 * r, 0.42 * r), self.k, ink(self.skin), L, 21, 11)

    def brow(self, az, el, w, thick, c, tip=0.0, arch=0.05):
        s = np.sign(az) or 1
        h = w / self.size[0]
        self.stroke([(az - s * h, el - tip), (az, el + arch), (az + s * h, el + tip * 0.6)], [thick * 0.8, thick, thick * 0.45], c, 0.05)

    def mouth(self, az, el, w, h, curve=0.0, teeth=False, tongue="#ff7f9c"):
        if h < 0.05:
            a = np.linspace(-1, 1, 7)
            e = w / self.size[0]
            return self.stroke([(az + e * x, el + curve * (x * x - 0.4) * e) for x in a], 0.045 * max(1, w / 0.4), "#2a1a22", 0.02)
        p, F = self.at(az, el)
        m = self.m
        m.ball(p, V(w + 0.04, h + 0.04, 0.2 * w), self.k, ink("#2a1a22"), F, 23, 13)
        m.ball(p + F[:, 2] * 0.03, V(w, h, 0.2 * w), self.k, ink("#6a1a34"), F, 23, 13)
        m.ball(p + F @ V(0, -0.45 * h, 0.12 * w), V(0.62 * w, 0.42 * h, 0.12 * w), self.k, ink(tongue), F, 17, 9)
        if teeth:
            _slab(m, p + F @ V(0, 0.62 * h, 0.13 * w), V(0.62 * w, 0.2 * h, 0.08 * w), self.k, ink("#fffffa"), F, 0.5)


def zzz(m, c, t, s=1.0, col="#bfa8ff", Q=eye3, n=3):
    for j in range(n):
        u = (0.42 * t + j / n) % 1
        p = np.asarray(c) + Q @ (V(0.7 * u + 0.2 * sin(5 * u + j), 1.9 * u, 0.0) * s)
        k = (0.13 + 0.17 * u) * s * max(0.02, sin(pi * u)) ** 0.5
        _tube(m, [p + Q @ V(*q, 0) * k for q in ((-1, 1), (0.9, 1), (-0.9, -1), (1, -1))], np.full(4, 0.24 * k), GLOW, ink(col), n=7)


# ---------- the boots ----------
def boot(m, p, R, s=1.0, squash=0.0, c="#ffc42e", sole="#e8743a"):
    """A rubber boot far too big for its owner. p is the ground under the heel, +z of R is the toe."""
    i = len(m.v)
    h = 1 - 0.35 * squash
    w = 1 + 0.22 * squash
    _loft(m, [(-0.24, 0.03, 0.20, 0.05), (-0.23, 0.02, 0.36, 0.17), (-0.10, 0.02, 0.42, 0.225), (0.08, 0.02, 0.40, 0.235), (0.24, 0.02, 0.34, 0.25), (0.40, 0.02, 0.28, 0.23), (0.52, 0.04, 0.20, 0.13), (0.55, 0.08, 0.14, 0.03)], SOLID, ink(c), eye3, V(0, 0.03, 0))
    _loft(m, [(-0.27, 0, 0.08, 0.08), (-0.25, 0, 0.09, 0.19), (0.0, 0, 0.09, 0.245), (0.26, 0, 0.09, 0.275), (0.45, 0, 0.09, 0.235), (0.58, 0.01, 0.07, 0.07)], SOLID, ink(sole), eye3, V(0, 0, 0), e=0.55)
    q = lathe([0.19, 0.205, 0.225, 0.25, 0.262, 0.262, 0.215, 0.2, 0.19], [0.22, 0.36, 0.55, 0.78, 0.84, 0.88, 0.88, 0.80, 0.3], 25)
    m.add(q + V(0, 0, -0.03), SOLID, ink(c), uv=q)
    q = lathe([0.25, 0.285, 0.285, 0.25], [0.74, 0.745, 0.84, 0.845], 25)
    m.add(q + V(0, 0, -0.03), SOLID, ink(sole), uv=q)
    m.ball(V(0, 0.24, 0.36), (0.13, 0.10, 0.10), DETAIL, ink("#fff0b0"), n=13, m=9)
    for a in m.v[i:]:
        a[:, :3] *= V(w, h, w)
    moved(m, i, R, p, s)


# ---------- second floor: the centipede ----------
SHOES = ("#ff5c7a", "#5ec1f5", "#ffd23f", "#7a5fd0", "#ff8d3c", "#35a58c", "#fff3dc", "#d6455f")


def slipper(m, p, R, c, s=1.0, pom=False):
    i = len(m.v)
    m.ball(V(0, 0.13, 0.08), (0.15, 0.12, 0.27), SOLID, ink(c), n=15, m=9)
    _slab(m, V(0, 0.03, 0.07), V(0.16, 0.04, 0.29), SOLID, ink("#4a2a4e"), e=0.6)
    if pom:
        m.ball(V(0, 0.27, 0.2), 0.1, SOLID, ink("#fffaf0"), n=11, m=7)
    moved(m, i, R, p, s)


def centipede(m, t, talk=0.0, look=(0.0, 0.0), sleep=0.0, upset=0.0, jolt=0.0):
    """Local frame: x along the wall, y up, z out of the door. Three units tall when she rears up."""
    body, belt, skin = "#6fd39a", "#ffe07a", "#a8efbd"
    lie = sleep
    sway = 0.10 * sin(1.7 * t) * (1 - lie)
    path = np.array([(-1.9, 0.62, -3.4), (0.2, 0.62, -3.7), (1.9, 0.62, -2.6), (1.7, 0.62, -1.2), (0.5, 0.66, -0.5), (0.15, 1.3, 0.0), (0.25 + sway * 0.5, 2.1, 0.12), (0.2 + sway, 2.75, 0.3)])
    if lie:
        path = lerp(path, np.array([(-1.9, 0.62, -3.4), (0.2, 0.62, -3.7), (1.9, 0.62, -2.6), (2.0, 0.62, -1.0), (1.2, 0.62, -0.1), (0.4, 0.62, 0.2), (-0.35, 0.66, 0.35), (-1.0, 0.72, 0.45)]), lie)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    q = np.arange(0.2, s[-1], 0.56)
    c = np.stack([np.interp(q, s, path[:, j]) for j in range(3)], 1)
    for _ in range(3):
        c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
    n = len(c)
    d = unit(np.gradient(c, axis=0))
    for i in range(n):
        r = 0.5 + 0.05 * sin(3 * t + 0.8 * i)
        A = np.column_stack((unit(np.cross(d[i], V(0, 0, 1) if abs(d[i][1]) > 0.8 else up)), d[i], V(0, 0, 0)))
        A[:, 2] = np.cross(A[:, 0], A[:, 1])
        m.ball(c[i], (0.50, 0.36, 0.50), SOLID, ink(belt if i % 3 == 1 else body), A, 21, 13)
        steep = sat((abs(d[i][1]) - 0.35) / 0.4)
        for e in (-1, 1):
            a = c[i] + A[:, 0] * 0.42 * e
            ph = 7 * t + 0.9 * i + (e > 0) * 1.5
            foot = V(a[0] + A[0, 0] * 0.42 * e, 0.0 + 0.10 * max(0, sin(ph)) * (1 - lie) + 0.12 * jolt, a[2] + A[2, 0] * 0.42 * e)
            wave = c[i] + V(0.98 * e, 0.12 + 0.20 * sin(ph) * (1 + upset), 0.28 + 0.12 * cos(ph))
            foot = lerp(foot, wave, steep)
            knee = (a + foot) / 2 + V(0, 0.18, 0)
            _tube(m, [a, knee, foot + up * 0.1], [0.07, 0.06, 0.055], LIMB, 0, n=9)
            yaw = np.arctan2(A[0, 0] * e, A[2, 0] * e)
            if i == n - 3 and e < 0:  # the bare one: number thirty-nine
                for j in range(3):
                    m.ball(foot + V(-0.10 - 0.02 * j, 0.10 + 0.09 * (j - 1), 0.05), 0.055, SOLID, ink("#ffb7c5"), n=9, m=7)
                continue
            slipper(m, foot, lerp(rot(yaw), rot(0.5 * e), steep) if steep < 0.5 else rot(0.5 * e) @ tilt(-0.5), SHOES[(2 * i + (e > 0)) % 8], 1.0, i % 4 == 0)
    # The head: curlers, spectacles, a pout.
    h = c[-1] + lerp(V(0, 0.72, 0.18), V(-0.55, 0.30, 0.18), lie)
    Q = rot(0.30 * look[0] * (1 - lie)) @ roll(1.25 * lie + 0.06 * sin(2.3 * t)) @ tilt(-0.14 * upset + 0.05 * sin(9 * t) * talk)
    m.ball(h, (0.74, 0.70, 0.66), SOLID, ink(skin), Q, 33, 21)
    f = Face(m, h, Q, (0.74, 0.70, 0.66), skin)
    for e in (-1, 1):
        f.eye(0.36 * e, 0.12, 0.17, look, max(lie, 1.0 if abs((t % 3.1) - 1.5) < 0.06 else 0), pupil=0.55 - 0.12 * upset, lid=0.25 * (1 - upset))
        p, F = f.at(0.36 * e, 0.12, 0.14)
        a = np.linspace(0, 2 * pi, 17)
        _tube(m, [p + F @ V(0.255 * cos(x), 0.255 * sin(x), 0) for x in a], np.full(17, 0.032), DETAIL, ink("#d6455f"), n=7)
        f.brow(0.36 * e, 0.58, 0.15, 0.04, "#4f9a6e", -0.10 * upset, 0.06)
        f.dot(0.72 * e, -0.22, (0.12, 0.08), "#ff9db0")
        p0 = h + Q @ V(0.28 * e, 0.62, 0.1)
        p1 = h + Q @ V(0.55 * e + 0.05 * sin(6 * t + e), 1.22 + 0.05 * sin(5 * t), 0.15)
        _tube(m, [p0, (p0 + p1) / 2 + Q @ V(-0.05 * e, 0.1, 0), p1], [0.035, 0.03, 0.03], LIMB, 0, n=7)
        m.ball(p1, 0.09, SOLID, ink("#ffd23f"), n=11, m=7)
    _tube(m, [f.at(-0.10, 0.12, 0.20)[0], f.at(0.10, 0.12, 0.20)[0]], [0.028, 0.028], DETAIL, ink("#d6455f"), n=7)
    for j, (x, y, z) in enumerate(((-0.34, 0.60, 0.06), (0, 0.70, 0.12), (0.34, 0.60, 0.06), (-0.2, 0.62, -0.28), (0.2, 0.62, -0.28))):
        _tube(m, [h + Q @ V(x - 0.13, y, z), h + Q @ V(x + 0.13, y, z)], [0.115, 0.115], SOLID, ink("#ff8fb0" if j % 2 else "#ffb7d0"), n=13)
    o = talk
    f.mouth(0, -0.42, 0.13 + 0.03 * o, 0.03 + 0.16 * o if o > 0.08 else 0.0, 0.8 if lie else -0.7)
    return c[n - 3]


# ---------- third floor: the octopus ----------
def plate(m, p, R, c="#fffaf0", s=1.0):
    q = lathe([0.01, 0.22, 0.40, 0.42, 0.22, 0.01], [0, 0, 0.07, 0.09, 0.03, 0.03], 25) * s
    m.add(q @ R.T + p, SOLID, ink(c), uv=q)
    q = lathe([0.27, 0.33], [0.055, 0.075], 25) * s
    m.add(q @ R.T + p + R[:, 1] * 0.012, DETAIL, ink("#5ec1f5"), uv=q)


def octopus(m, t, talk=0.0, look=(0.0, 0.0), sleep=0.0, upset=0.0, jolt=0.0):
    skin, pale = "#ff7a6b", "#ffc3b0"
    w = 1 - sleep
    y = 2.55 - 0.45 * sleep + 0.06 * sin(2.6 * t) + 0.10 * jolt
    c = V(0.15, y + 0.75, 0.1)
    Q = rot(0.28 * look[0] * w) @ roll(0.07 * sin(1.9 * t) * w + 0.16 * sleep) @ tilt(0.10 * sleep - 0.10 * upset)
    size = V(1.12, 1.30, 1.02) * (1 + 0.05 * talk * V(1, -1, 1))
    m.ball(c, size, SOLID, ink(skin), Q, 37, 23)
    m.ball(c + V(0, -1.05, 0), (0.86, 0.6, 0.76), SOLID, ink(skin), Q, 29, 15)
    for x, yy, r in ((-0.55, 0.85, 0.16), (-0.3, 1.12, 0.10), (0.6, 0.95, 0.12)):
        p, F = Face(m, c, Q, size, skin).at(x, yy)
        m.ball(p, (r, r, 0.03), DETAIL, ink("#ff9c8a"), F, 13, 7)
    f = Face(m, c, Q, size, skin)
    for e in (-1, 1):
        f.eye(0.40 * e, 0.0, 0.27, look, max(sleep, 1.0 if abs((t % 2.7) - 1.2) < 0.06 else 0), pupil=0.5 - 0.15 * upset, lid=0.18 * (1 - upset))
        f.brow(0.40 * e, 0.36, 0.22, 0.055, "#a83a3a", (-0.06 if upset < 0.5 else 0.10), 0.05)
        f.dot(0.74 * e, -0.28, (0.17, 0.11), "#ff9db0")
    f.mouth(0.0, -0.40, 0.18 + 0.05 * talk, 0.04 + 0.22 * talk if talk > 0.08 else 0.0, 0.8 if sleep else -0.2)
    # A tea towel tied round the head.
    a = np.linspace(0, 2 * pi, 33)
    band = [c + Q @ (V(1.02 * sin(x), 0.72 + 0.05 * sin(2 * x), 0.94 * cos(x))) for x in a]
    _tube(m, band, np.full(33, 0.11), SOLID, ink("#fff3dc"), n=11, flat=0.7)
    for e in (-1, 1):
        k = c + Q @ V(0.95, 0.78, 0.30)
        _tube(m, [k, k + Q @ V(0.28, 0.18 * e + 0.05, 0.05), k + Q @ V(0.5, 0.28 * e, 0.0)], [0.07, 0.12, 0.05], SOLID, ink("#5ec1f5"), n=9, flat=0.5)

    base = c + V(0, -1.35, 0.05)

    def arm(az, pts, r=0.25):
        p0 = base + V(0.62 * sin(az), 0.15, 0.55 * cos(az))
        q = [p0, *[V(*x) for x in pts]]
        rr = np.linspace(r, 0.07, len(q))
        _tube(m, q, rr, SOLID, ink(skin), n=15)
        return q[-1]

    k = 3.2 * t
    # Four on the floor, two of them curled.
    arm(-1.0, [(-0.95, 0.75, 0.75), (-1.35, 0.22, 1.05), (-1.0, 0.13, 1.35), (-0.75, 0.16, 1.15)])
    arm(-0.25, [(-0.35, 0.65, 0.95), (-0.45, 0.16, 1.45), (-0.05, 0.12, 1.70), (0.20, 0.16, 1.50)])
    arm(0.55, [(0.75, 0.65, 0.95), (0.95, 0.16, 1.45), (1.35, 0.12, 1.50), (1.45, 0.16, 1.25)])
    arm(2.6, [(0.9, 0.55, -0.9), (1.6, 0.18, -1.2), (2.0, 0.14, -0.9)])
    # Four at work: plate, sponge, mug, brush. Asleep, they hang.
    lift = lambda p, q: tuple(lerp(np.array(p, float), np.array(q, float), sleep))
    a1 = arm(-1.35, [lift((-1.25, 2.1, 0.5), (-1.1, 1.0, 0.7)), lift((-1.55, 2.75 + 0.15 * sin(k), 0.75), (-1.55, 0.35, 0.9)), lift((-1.30, 3.35 + 0.18 * sin(k), 0.95), (-1.85, 0.2, 0.6))], 0.22)
    a2 = arm(-0.5, [lift((-0.85, 1.75, 1.0), (-0.7, 0.9, 1.0)), lift((-1.05, 2.25, 1.15), (-1.0, 0.3, 1.5)), lift((-0.98 + 0.10 * sin(4 * k), 2.75 + 0.10 * cos(4 * k), 1.12), (-1.3, 0.2, 1.7))], 0.2)
    a3 = arm(1.2, [lift((1.35, 1.75, 0.5), (1.2, 0.9, 0.7)), lift((1.75, 2.25, 0.6), (1.75, 0.35, 0.8)), lift((1.72, 2.95 + 0.12 * sin(k + 1), 0.75), (2.05, 0.2, 0.5))], 0.22)
    a4 = arm(0.5, [lift((0.95, 1.65, 1.0), (0.8, 0.9, 1.0)), lift((1.25, 1.85, 1.25), (1.1, 0.3, 1.5)), lift((1.35 + 0.08 * sin(3 * k), 1.55 + 0.06 * cos(3 * k), 1.45), (1.4, 0.2, 1.7))], 0.2)
    if sleep < 0.5:
        plate(m, a1 + V(0.10, 0.18, 0.05), rot(k) @ tilt(0.9 + 0.1 * sin(k)))
        _slab(m, a2 + V(0, 0.05, 0.03), V(0.2, 0.13, 0.12), SOLID, ink("#ffd23f"), roll(0.3), 0.5)
        m.shape(a3 + V(0, -0.05, 0.05), [0.01, 0.17, 0.2, 0.2, 0.16, 0.15, 0.01], [0, 0, 0.05, 0.38, 0.38, 0.08, 0.08], SOLID, ink("#7a5fd0"), roll(0.25 * sin(k)), 21)
        m.rod(a4, a4 + V(0.05, 0.55, 0.1), 0.045, SOLID, ink("#c98f62"), 9)
        m.ball(a4 + V(0.05, 0.62, 0.12), (0.10, 0.14, 0.10), SOLID, ink("#fffaf0"), n=11, m=7)
    else:
        plate(m, c + Q @ V(0.1, 1.28, 0.05), Q @ roll(0.1))  # one plate forgotten on his head


def tub(m, p, t, jolt=0.0):
    p = np.asarray(p, float)
    m.shape(p, [0.01, 0.62, 0.72, 0.78, 0.70, 0.62, 0.01], [0, 0, 0.55, 0.72, 0.72, 0.5, 0.5], SOLID, ink("#5a8fd6"), n=33)
    rng = np.random.default_rng(5)
    for j in range(22):
        a, r, s = rng.uniform(0, 2 * pi), 0.62 * rng.uniform() ** 0.5, rng.uniform(0.10, 0.23)
        m.ball(p + V(r * cos(a), 0.74 + 0.30 * (1 - r) + 0.03 * sin(2 * t + j) + 0.25 * jolt * rng.uniform(), r * sin(a)), s, SOLID, ink("#f4fbff" if j % 3 else "#cfe9ff"), n=11, m=7)


def plates(m, p, n, t, jolt=0.0):
    for j in range(n):
        q = 0.03 * j * sin(2.1 * t + 0.25 * j) * (1 + 3 * jolt)
        plate(m, np.asarray(p) + V(q, 0.105 * j + 0.05 * j * jolt, 0.5 * q), rot(j) @ roll(0.4 * q), ("#fffaf0", "#ffe3ec", "#e3f3ff")[j % 3], 0.95)


# ---------- fourth floor: the dragon and the little ones ----------
def dragon(m, t, talk=0.0, look=(0.0, 0.0), sleep=0.0, hush=0.0, jolt=0.0):
    skin, belly, dark = "#58c08a", "#ffe9a8", "#2f8f78"
    w = 1 - sleep
    br = 0.03 * sin(2.2 * t)
    m.ball(V(0.25, 1.55, -0.9), V(1.45 + br, 1.7, 1.25 + br), SOLID, ink(skin), n=37, m=23)
    m.ball(V(0.2, 1.45, -0.32), V(1.05 + br, 1.35, 0.92 + br), SOLID, ink(belly), n=33, m=19)
    fat(m, [V(1.0, 0.6, -1.8), V(2.3, 0.45, -2.2), V(3.0, 0.4, -1.0), V(2.75, 0.45, 0.0)], [0.6, 0.45, 0.28, 0.06], skin)
    h = lerp(V(0.1, 3.65 + 0.05 * sin(2.2 * t) + 0.08 * jolt, 0.35), V(0.75, 2.1 + 0.04 * sin(2.2 * t), 0.75), sleep)
    fat(m, [V(0.25, 2.5, -0.9), lerp(V(0.2, 3.1, -0.7), V(0.6, 2.7, -0.4), sleep), h + V(0, -0.1, -0.35)], [0.85, 0.6, 0.5], skin, n=21)
    Q = rot((0.34 * look[0] - 0.1) * w + 0.35 * sleep) @ tilt(0.16 + 0.10 * sleep + 0.05 * hush) @ roll(0.05 * sin(1.7 * t) + 0.22 * sleep)
    s = V(0.92, 0.76, 0.82)
    m.ball(h, s, SOLID, ink(skin), Q, 33, 21)
    sn = h + Q @ V(0, -0.24, 0.78)
    ss = V(0.66, 0.44 + 0.03 * talk, 0.62)
    m.ball(sn, ss, SOLID, ink("#7fd6a4"), Q, 29, 17)
    f = Face(m, h, Q, s, skin)
    g = Face(m, sn, Q, ss, skin)
    for e in (-1, 1):
        f.eye(0.46 * e, 0.40, 0.23, look, max(sleep, 1.0 if abs((t % 3.3) - 0.9) < 0.06 else 0), pupil=0.5, lid=0.12, iris="#4a2a10")
        f.brow(0.46 * e, 0.86, 0.2, 0.05, dark, 0.10 * hush, 0.04)
        g.dot(0.30 * e, 0.42, (0.075, 0.055), "#1f6a58")
        f.dot(0.95 * e, 0.02, (0.15, 0.10), "#ff9db0")
        fat(m, [h + Q @ V(0.40 * e, 0.60, -0.30), h + Q @ V(0.52 * e, 0.92, -0.62), h + Q @ V(0.50 * e, 1.12, -1.05)], [0.13, 0.10, 0.02], "#ffe07a", n=11)
        for j in range(3):  # a frill of three spikes on each cheek
            b = 0.55 - 0.55 * j + 0.05 * sin(3 * t + j)
            fat(m, [h + Q @ V(0.74 * e, 0.26 - 0.26 * j, -0.25), h + Q @ V(1.06 * e, 0.26 - 0.26 * j + 0.30 * b, -0.42), h + Q @ V((1.42 - 0.08 * j) * e, 0.26 - 0.26 * j + 0.75 * b, -0.62)], [0.13, 0.11, 0.01], "#ff8d5c", n=9, flat=0.45)
        m.shape(sn + Q @ V(0.27 * e, -0.20, 0.44), [0.055, 0.04, 0.004], [0.0, -0.08, -0.20], DETAIL, ink("#fffffa"), Q, 11)
        # Folded wings behind her back.
        flap = 0.10 * sin(1.7 * t)
        wing = [V(0.9, 2.5, -1.5), V(1.7, 4.0 + flap, -1.75), V(2.35, 3.5 + flap, -1.7), V(2.55, 2.5, -1.65), V(1.9, 1.9, -1.55)]
        ribs = [w * V(e, 1, 1) + V(0.25 - 0.25 * e, 0, 0) for w in wing]
        skin_ = np.array([[lerp(ribs[0], lerp(ribs[1 + int(min(2, x))], ribs[2 + int(min(2, x))], x - int(min(2, x))), y) - V(0, 0.22 * y * abs(sin(pi * x)), 0) for x in np.linspace(0, 3, 13)] for y in np.linspace(0, 1, 5)])
        for z in (0.0, 0.05):
            m.add(skin_ + V(0, 0, z), SOLID, ink("#ff9f6b"), closed=False)
        for q in ribs[1:]:
            fat(m, [ribs[0], lerp(ribs[0], q, 0.6) + V(0, 0.08, 0.06), q + V(0, 0, 0.05)], [0.11, 0.08, 0.04], dark, n=9)
    g.mouth(0.0, -0.30, 0.13 + 0.10 * talk + 0.02, 0.10 * talk + 0.05 * hush if max(talk, hush) > 0.08 else 0.0, 0.8 if sleep else 0.5)
    for j in range(5):
        a = -0.35 - 0.42 * j
        m.shape(h + Q @ V(0, 0.76 * cos(a) + 0.02, 0.80 * sin(a)), [0.17, 0.12, 0.005], [-0.04, 0.16, 0.42], SOLID, ink("#ff8d5c"), Q @ tilt(a), 11, 1.0)
    # Arms: one claw at the lips, the other rocks the cradle.
    sh = V(-0.80, 2.45, -0.35)
    lips = sn + Q @ V(-0.02, -0.10, 0.62)
    rest = V(-0.95, 1.35, 0.55)
    p = lerp(rest, lips + V(-0.10, -0.30, 0.10), hush * w)
    fat(m, [sh, lerp(V(-1.35, 1.75, 0.1), V(-1.05, 2.15, 0.65), hush * w), p], [0.30, 0.22, 0.17], skin, n=13)
    m.ball(p, 0.20, SOLID, ink(skin), n=15, m=9)
    if hush * w > 0.3:
        _tube(m, [p + V(0.02, 0.1, 0.05), lips + V(0, 0.16, 0.08)], [0.085, 0.07], SOLID, ink("#7fd6a4"), n=9)
    rock = 0.12 * sin(2.2 * t)
    q = V(1.45, 1.52 + 0.05 * rock, 0.55)
    fat(m, [V(1.15, 2.35, -0.35), V(1.65, 1.95, 0.05), q], [0.30, 0.22, 0.17], skin, n=13)
    m.ball(q, 0.20, SOLID, ink(skin), n=15, m=9)
    for e in (-1, 1):  # bunny slippers
        a = V(0.15 + 0.62 * e, 0.27, 0.55)
        m.ball(a, (0.36, 0.28, 0.50), SOLID, ink("#ffc3d4"), n=21, m=13)
        b = Face(m, a, eye3, (0.36, 0.28, 0.50), "#ffc3d4")
        for d in (-1, 1):
            b.dot(0.35 * d, 0.45, (0.045, 0.06), "#2a1a22", flat=0.6)
            fat(m, [a + V(0.14 * d, 0.2, 0.02), a + V(0.2 * d, 0.5, -0.06), a + V(0.30 * d, 0.62 + 0.05 * sin(5 * t + d), 0.0)], [0.09, 0.11, 0.05], "#fff0f4", n=9, flat=0.6)
        b.dot(0, 0.28, (0.06, 0.045), "#ff5c7a", flat=0.6)


def cradle(m, p, t, jolt=0.0):
    i = len(m.v)
    a = np.linspace(pi, 2 * pi, 15)
    q = np.stack([np.stack((0.85 * z * np.ones(15) * (1 + 0.1 * np.abs(np.cos(a))), 0.75 + 0.60 * np.sin(a), 0.55 * np.cos(a)), 1) for z in (-1, 1)])
    for d in (0.0, 0.05):
        m.add(q * V(1 + d, 1, 1 + d) - V(0, d, 0), SOLID, ink("#c98f62"), closed=False)
    for z in (-1, 1):
        m.shape(V(0.88 * z, 0.75, 0), [0.01, 0.60], [0, 0], SOLID, ink("#e0aa78"), roll(-pi / 2 * z), 25)
        m.shape(V(0.92 * z, 0.75, 0), [0.60, 0.64, 0.64, 0.60], [-0.03, -0.03, 0.03, 0.03], SOLID, ink("#a8643f"), roll(-pi / 2 * z), 25)
    _slab(m, V(0, 0.70, 0), V(0.84, 0.16, 0.50), SOLID, ink("#fff3dc"), e=0.5)
    for j, (x, c) in enumerate(((-0.52, "#ff9c6b"), (0.02, "#8fd0ff"), (0.55, "#c9a0ff"))):
        b = 0.02 * sin(2.6 * t + j) + 0.05 * jolt
        h = V(x, 1.02 + b, 0.02 * (j - 1))
        m.ball(h, (0.26, 0.24, 0.25), SOLID, ink(c), roll(0.2 * (j - 1)), 21, 13)
        f = Face(m, h, tilt(-0.35), (0.26, 0.24, 0.25), c)
        for e in (-1, 1):
            f.eye(0.42 * e, 0.12, 0.055, shut=1)
            m.shape(h + V(0.12 * e, 0.18, 0), [0.05, 0.005], [0, 0.14], SOLID, ink("#ffe07a"), roll(-0.35 * e), 9)
        m.ball(h + V(0, -0.02, 0.24), (0.11, 0.075, 0.09), SOLID, ink(c), n=13, m=9)
        # The egg shell worn as a nightcap.
        m.shape(h + V(0, 0.06, -0.02), [0.265, 0.24, 0.15, 0.01], [0.06, 0.15, 0.24, 0.28], SOLID, ink("#fffaf0"), roll(0.3 * (j - 1)), 17)
    _slab(m, V(0, 0.80, 0.02), V(0.80, 0.14, 0.46), SOLID, ink("#7a9cf0"), e=0.5)
    moved(m, i, roll(0.10 * sin(2.2 * t)), p)


# ---------- above the roof: Thunder ----------
def thunder(m, t, talk=0.0, look=(0.0, 0.0), sleep=0.0, hit=0.0):
    """A storm cloud with a big moustache and a kettledrum. Local frame, face along +z, some six units wide."""
    top, low, pale = "#8f8fd0", "#6468ae", "#fff3dc"
    b = 0.05 * sin(1.8 * t)
    parts = ((0, 0, 0, 1.75), (-1.75, -0.35, -0.25, 1.25), (1.75, -0.35, -0.25, 1.25), (-0.95, 1.05, -0.35, 1.2), (0.95, 1.0, -0.4, 1.25), (0, 1.55, -0.6, 1.15), (-2.8, -0.75, -0.5, 0.8), (2.8, -0.75, -0.5, 0.8), (-0.9, -0.95, -0.3, 1.0), (0.9, -0.95, -0.3, 1.0))
    for j, (x, y, z, r) in enumerate(parts):
        r = r * (1 + 0.03 * sin(2 * t + j) + 0.05 * hit)
        m.ball(V(x, y + b, z), r, SOLID, ink(top if y > 0.3 else low), n=27, m=17)
    f = Face(m, V(0, b, 0), tilt(0.06 * sin(9 * t) * talk), V(1.75, 1.75, 1.78), low)
    for e in (-1, 1):
        f.eye(0.30 * e, 0.20, 0.30, look, max(sleep, 1.0 if abs((t % 2.9) - 0.4) < 0.06 else 0), pupil=0.5, lid=0.1)
        f.brow(0.32 * e, 0.52 + 0.05 * hit, 0.42, 0.13, pale, 0.07, 0.05)
        q = [f.at(0.04 * e, -0.16, 0.10)[0], f.at(0.30 * e, -0.20, 0.20)[0], f.at(0.52 * e, -0.08, 0.26)[0], f.at(0.62 * e, 0.10 + 0.03 * sin(5 * t), 0.24)[0]]
        fat(m, q, [0.17, 0.23, 0.15, 0.03], pale, n=13)
        f.dot(0.62 * e, -0.02, (0.20, 0.12), "#b08ad8")
    p, _ = f.at(0, -0.04, 0.16)
    m.ball(p, (0.26, 0.21, 0.22), SOLID, ink("#a48fe0"), n=19, m=11)
    f.mouth(0, -0.46, 0.22 + 0.12 * talk, 0.05 + 0.26 * talk if talk > 0.08 else 0.0, 0.8 if sleep else 0.3, teeth=True)
    # The drum on his belly and two sticks.
    d = V(0, -1.95 + b, 1.35)
    m.shape(d, [0.01, 0.55, 0.95, 1.05, 1.05], [-0.95, -0.85, -0.4, 0.0, 0.12], SOLID, ink("#d6455f"), tilt(0.35), 33)
    m.shape(d, [0.01, 1.0, 1.02], [0.14 - 0.05 * hit, 0.14, 0.10], SOLID, ink("#fff8e6"), tilt(0.35), 33)
    m.shape(d, [1.04, 1.12, 1.12, 1.04], [0.0, 0.0, 0.12, 0.12], SOLID, ink("#ffd23f"), tilt(0.35), 33)
    for e in (-1, 1):
        beat = max(0, sin(2 * pi * 2.4 * t + (e > 0) * pi)) * (1 - sleep) * sat(talk + hit)
        hand = V(1.45 * e, -1.05 + b + 0.75 * beat, 1.55)
        fat(m, [V(2.0 * e, -0.5 + b, 0.3), V(2.15 * e, -0.9 + b + 0.3 * beat, 1.1), hand], [0.34, 0.28, 0.24], low, n=13)
        m.ball(hand, 0.30, SOLID, ink(top), n=17, m=11)
        end = d + V(0.42 * e, 0.28 + 1.05 * beat, 0.15)
        m.rod(hand + unit(hand - end) * 0.25, end, 0.06, SOLID, ink("#c98f62"), 9)
        m.ball(end, 0.19, SOLID, ink("#fffaf0"), n=15, m=9)


# ---------- the Moon ----------
def moon(m, t, C, Q, r=4.0, talk=0.0, look=(0.0, 0.0), sleep=0.0, grim=0.0, stomp=0.0):
    """The top tenant, who has not slept for three nights. Q's +z is where he looks."""
    skin, shade = "#fff0b8", "#ecd28c"
    m.ball(C, r, LIT, ink(skin), Q, 57, 37)
    m.ball(C, r + 0.07, SHELL, 0, Q, 57, 37)
    f = Face(m, C, Q, V(r, r, r), skin, LIT)
    for a, e, s in ((-1.05, 0.55, 0.62), (0.95, -0.55, 0.50), (-0.75, -0.72, 0.42), (1.25, 0.35, 0.38), (0.2, -1.05, 0.55), (-1.6, -0.1, 0.7), (2.2, 0.3, 0.8), (1.9, -0.6, 0.5)):
        f.dot(a, e, (s, s * 0.9), shade, out=-0.05 * s, flat=0.12, n=25)
    for e in (-1, 1):
        f.dot(0.33 * e, 0.02, (0.62, 0.50), "#d9b4a8", out=-0.03, flat=0.10, n=25)  # tired rings
        f.eye(0.33 * e, 0.12, 0.62, look, max(sleep, 1.0 if abs((t % 3.7) - 2.0) < 0.07 else 0), pupil=0.36, lid=0.55 * (1 - 0.8 * grim), iris="#3a2a4a")
        f.brow(0.33 * e, 0.36, 0.55, 0.12, "#b08a4a", lerp(0.07, -0.09, grim), 0.03)
        f.dot(0.66 * e, -0.20, (0.50, 0.32), "#ffc09a", flat=0.12)
    p, F = f.at(0, -0.08, 0.0)
    m.ball(p, (0.42, 0.36, 0.42), LIT, ink("#ffe39a"), F, 21, 13)
    f.mouth(0, -0.40, 0.45 + 0.30 * talk, 0.06 + 0.62 * talk if talk > 0.08 else 0.0, 0.9 if sleep else -0.5, teeth=talk > 0.4)
    # A pillow pressed on his ears.
    press = 1 - sleep
    g = 0.10 * sin(16 * t) * stomp
    top = C + Q @ V(0, 0, -0.1)
    x = np.linspace(-1, 1, 25)
    z = np.linspace(-1, 1, 13)
    X, Z = np.meshgrid(x, z)
    bend = lerp(0.35, 1.38, press)
    th = 0.92 * (1 - np.abs(X) ** 6) ** 0.5 * (1 - np.abs(Z) ** 3) ** 0.5 * (1 + 0.10 * np.cos(9 * X) * np.cos(5 * Z))
    for s in (1, -1):
        R_ = r + 0.86 + g + s * th * (1 if s > 0 else 0.8)
        P = np.stack((R_ * np.sin(X * bend), R_ * np.cos(X * bend), 2.3 * Z * (1 + 0.10 * X * X)), 2)
        n = unit(np.stack((np.sin(X * bend), np.cos(X * bend), 0 * X), 2)) * s
        m.add(P @ Q.T + top, LIT, ink("#ffc6d6" if s > 0 else "#f0a0ba"), n=n @ Q.T)
        P2 = np.stack(((R_ + 0.07 * s) * np.sin(X * bend * 1.01), (R_ + 0.07 * s) * np.cos(X * bend * 1.01), 2.36 * Z * (1 + 0.10 * X * X)), 2)
        m.add((P2 if s > 0 else P2)[:, ::1] @ Q.T + top, SHELL, 0, n=n @ Q.T)
    for sx in (-1, 1):  # tassels on the four corners
        for sz in (-1, 1):
            q = top + Q @ V((r + 0.86 + g) * sin(sx * bend * 1.02), (r + 0.86 + g) * cos(bend * 1.02), 2.5 * sz)
            m.ball(q, 0.26, LIT, ink("#fff3dc"), n=13, m=9)
            m.ball(q, 0.31, SHELL, 0, n=13, m=9)
    for e in (-1, 1):
        hand = C + Q @ V((r + 1.75 + g) * sin(1.22) * e, (r + 1.6) * cos(1.22) + 0.1, 1.5) if press > 0.5 else C + Q @ V(3.0 * e, -2.9, 2.4)
        root = C + Q @ V(0.80 * r * e, -0.52 * r, 0.42 * r)
        mid = (root + hand) / 2 + Q @ V((1.5 if press > 0.5 else 0.3) * e, -0.5, 0.3)
        fat(m, [root, mid, hand], [0.24, 0.20, 0.18], "#33285a", n=11)
        m.ball(hand, (0.46, 0.50, 0.46), LIT, ink("#fffaf0"), Q, 19, 13)
        m.ball(hand, (0.52, 0.56, 0.52), SHELL, 0, Q, 19, 13)
        for j in range(3):
            q = hand + Q @ V((-0.35 + 0.0 * j) * e, 0.24 - 0.24 * j, 0.32)
            m.ball(q, (0.24, 0.15, 0.17), LIT, ink("#fffaf0"), Q, 13, 9)
            m.ball(q, (0.28, 0.19, 0.21), SHELL, 0, Q, 13, 9)


def ribbon(m, pts, side, w, k, c, lip=0.0, thick=0.14):
    """A band along pts (n x 3); side is the unit vector across it at each point."""
    pts, side = np.asarray(pts, float), np.asarray(side, float)
    d = unit(np.gradient(pts, axis=0))
    nn = unit(np.cross(side, d))
    nn = nn * np.where(nn[:, 1:2] < 0, -1, 1)
    w = np.broadcast_to(np.asarray(w, float).reshape(-1, 1) if np.ndim(w) else w, (len(pts), 1))
    prof = [(-1, lip), (-0.8, 0.02), (0, 0), (0.8, 0.02), (1, lip), (1, lip - thick), (0, -thick), (-1, lip - thick), (-1, lip)]
    q = np.stack([pts + side * w * a + nn * b for a, b in prof], 1)
    m.add(q, k, ink(c))
