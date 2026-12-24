"""«Не бути». Усі часи T це секунди озвучки. Рендер: python build.py work."""

import sys
from math import cos, pi, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import gaussian_filter1d

import kit
import theatre as th
from engine.animation import gesture, mood, steps
from engine.camera import Shot
from engine.characters import load, measure
from engine.core import Mesh, V, ease, eye3, lerp, roll, rot, sat, tilt, unit, up
from engine.lighting import SUNS
from engine.scene import Scene
from steps_plan import pose, prepare
from kit import BLACK, BONE, FLAME, IRON, OLDWOOD, PAPER, STEEL, STRAW, TIMBER, VELVET, bar, quads
from theatre import BACK, CELL, D, DESK, HANG, LADDER, OFF, R0, R1, TIERS, TRAP, WZ, ring

SUNS["grim"] = ((0.45, 0.62, -0.64), 0.0, 0.62)
CAST = {p.stem: load(p) for p in sorted((HERE / "cast").glob("*.json"))}
KH, HAM, OFE, SHA, MAT, DIA = (CAST[n] for n in ("khlopets", "hamlet", "ofeliia", "shekspir", "maty", "diadko"))
CROWD = [CAST[n] for n in ("yabluchnytsia", "chobotar", "shliakhtych", "pianytsia", "divchyna")]
LENGTH = 80.0
T_CRACK, T_CUT, T_END = 43.5, 70.97, 78.55

# --- Місця -------------------------------------------------------------------------------------
B0 = V(1.1, 0, 4.5)
B1 = V(1.2, D, -1.6)
H0, HW, H1, H2 = V(0, D, -3.0), V(-1.9, D, -3.6), V(-0.22, D, -4.5), V(-0.02, D, -5.72)
G0, K0, O0 = V(-3.3, D, -4.0), V(3.35, D, -4.7), V(-1.75, D, -6.5)
LAND = V(1.35, D, -3.4)
B4, O4 = V(0.60, D, -4.5), V(-0.78, D, -4.5)


# --- Допоміжне ----------------------------------------------------------------------------------
def yaw_to(a, b):
    d = np.asarray(b) - a
    return float(np.arctan2(d[0], d[2]))


def wrap(a):
    return (a + pi) % (2 * pi) - pi


def look_at(head, target, yaw, limit=1.35):
    """Поворот і нахил голови, щоб ніс дивився рівно в точку."""
    d = np.asarray(target) - head
    return float(np.clip(wrap(np.arctan2(d[0], d[2]) - yaw), -limit, limit)), float(-np.arctan2(d[1], np.hypot(d[0], d[2])))


def head_of(spec, o, lean=0.0, yaw=0.0):
    b = measure(spec)
    return o + V(0, b.hip, 0) + rot(yaw) @ tilt(lean) @ V(0, b.head, 0.05)


def track(T, keys):
    """Плавне значення за списком (час, значення)."""
    out = keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if T >= t0:
            out = lerp(a, b, ease(t0, t1, T))
    return out


def lite(m, fn):
    """Намалювати щось рідшою сіткою в той самий кадр."""
    q = kit.Lite()
    q.eye, q.materials, q.contacts, q.soles = m.eye, m.materials, m.contacts, m.soles
    fn(q)
    m.v += q.v
    m.i += [i + m.count for i in q.i]
    m.count += q.count


def talk(T, spans, face):
    """Рот рухається, поки персонаж говорить."""
    on = max((min(ease(a - 0.05, a + 0.05, T), 1 - ease(b - 0.05, b + 0.06, T)) for a, b in spans), default=0)
    if on > 0:
        face = {**face, "mouthOpen": lerp(face.get("mouthOpen", 0.12), 0.42 + 0.42 * abs(sin(10.3 * T)) * (0.6 + 0.4 * sin(4.1 * T + 1)), on)}
    return face


class Path2:
    """Шлях по підлозі з рівною довжиною дуги."""

    def __init__(self, pts, y):
        p = np.array(pts, float)
        u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        fine = (CubicSpline(u, p) if len(p) > 2 else PchipInterpolator(u, p))(np.linspace(0, u[-1], 2000))
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))]
        self.length, self.y = s[-1], y
        g = np.linspace(0, self.length, 400)
        self.pos = CubicSpline(g, np.column_stack([np.interp(g, s, fine[:, i]) for i in (0, 1)]))

    def at(self, s):
        c = min(max(s, 0), self.length)
        p = self.pos(c) + unit(self.pos(c, 1)) * (s - c)
        return V(p[0], self.y, p[1])

    def yaw(self, s):
        d = self.pos(min(max(s, 0), self.length), 1)
        return float(np.arctan2(d[0], d[1]))


def runner(m, T, spec, path, s, name, face, stride=1.42, lean=0.30, turn=0.0, nod=-0.05, hands=None, bounce=1.0, contact=0.62, lane=0.0):
    phase = s / stride

    def at(j, d):
        c = (j + 0.5) * stride
        return path.at(c) + rot(path.yaw(c)) @ V(0.15 * d + lane, 0, 0)

    feet = steps(phase, at, heading=lambda j: path.yaw((j + 0.5) * stride), contact=contact)
    yaw = path.yaw(s)
    A = rot(yaw)
    o = path.at(s) + A @ V(lane, 0, 0)
    sw = cos(phase * pi)
    z = measure(spec).size
    swing = [o + z * (A @ V(0.40 * d, 1.62 + 0.16 * d * sw, 0.18 + d * sw * 0.62 * bounce)) for d in (-1, 1)]
    if hands is not None:
        swing = [a if h is None else h for a, h in zip(swing, hands)]
    h, H = pose(m, T, spec, o, yaw, feet=feet, hands=swing, bob=(0.13 * sin(phase * pi) ** 2 - 0.05) * bounce, lean=lean, bank=0.06 * sw * bounce, turn=turn, nod=nod, expression=face, id=name)
    return o, A, h, H


# --- Глядачі ------------------------------------------------------------------------------------
STATIC, SPLIT = [], []
CLEAR = [(-0.75, 5.0, 0), (2.75, 4.9, 1), (0.35, 6.45, 3), (2.15, 6.5, 2), (-1.6, 3.4, 4)]  # живі сусіди хлопця


def spectators(m, angry):
    rng = np.random.default_rng(17)
    rows = []
    for z in np.arange(1.75, 13.2, 1.42):
        for x in np.arange(-9.5, 9.6, 1.42):
            p = V(x + rng.uniform(-0.24, 0.24), 0, z + rng.uniform(-0.24, 0.24))
            skip = rng.random() < 0.10
            if np.hypot(p[0], p[2] - 3) > 10.0 or skip or (abs(p[0] - 1.1) < 1.15 and p[2] < 5.6) or any(np.hypot(p[0] - a, p[2] - b) < 0.95 for a, b, _ in CLEAR):
                continue
            rows.append((p, 1.0))
    for i in range(th.N):
        if not th.open_seg(i):
            continue
        a, b = th.seg(i)
        for q, y in enumerate(TIERS):
            for u in (0.27, 0.73):
                g = lerp(a, b, u) + rng.uniform(-0.03, 0.03)
                gone = i == th.LADDER_SEG and q < 2 or q == 1 and 0.90 < g < 2.1
                if rng.random() < 0.12 or gone:
                    continue
                rows.append((ring(R0 + 0.62, g, y), 0.6))
    for i, (p, k) in enumerate(rows):
        spec = CROWD[int(rng.integers(5))]
        yaw = yaw_to(p, V(rng.uniform(-1, 1), 0, -3.6))
        A = rot(yaw)
        r = rng.random()
        hands = None
        b = measure(spec).size
        if k < 1:  # на перилах
            hands = [p + A @ V(0.34 * d, 1.45, 0.62) for d in (-1, 1)]
        if angry and r < 0.62:
            fist = p + A @ V(0.42 * (1 if r < 0.35 else -1), b * (2.95 + rng.uniform(-0.2, 0.3)), 0.35)
            hands = [None, fist] if r < 0.35 else [fist, None]
        h, H = pose(m, i * 0.7, spec, p, yaw=yaw, hands=hands, nod=-0.10 if k == 1 else 0.16 + 0.05 * p[1] / 5, turn=rng.uniform(-0.12, 0.12), expression="neutral")
        if spec is CROWD[2]:
            kit.ruff(m, h, H, 0.38)


def world(m):
    """Пласка сцена плюс два варіанти публіки: спокійна і розлючена. Котрий видно, вирішує build.Culled."""
    th.world(m)
    for c in CROWD:  # матеріали залу завжди мають номери 0-4
        pose(kit.Lite(), 0, c, V(0, 0, 0)) if False else None
    crowd = [kit.Lite(), kit.Lite()]
    SPLIT[:] = [m.count]
    for q, angry in zip(crowd, (False, True)):
        q.materials = m.materials
        for c in CROWD:
            pose(Mesh2(q), 0, c, V(0, 0, 0), expression="neutral")
        spectators(q, angry)
        m.v += q.v
        m.i += [i + m.count for i in q.i]
        m.count += q.count
        SPLIT.append(m.count)
    STATIC[:] = [spec for spec, _ in m.materials]


def Mesh2(q):
    """Порожня сітка з тим самим списком матеріалів: лише реєструє обличчя."""
    x = Mesh()
    x.materials = q.materials
    return x


def crowd_group(T):
    """1 спокійна публіка, 2 розлючена, 0 ями вже немає кому заповнити."""
    return 2 if 21.2 < T < 44.4 else 0 if T > 65.9 else 1


def crowd_face(T, i):
    calm = [(0, "neutral"), (2.95 + 0.05 * i, "surprised"), (5.4, "shock"), (7.7, "neutral"), (13.9, "surprised"), (16.7, "fear"), (18.6, "surprised")]
    late = [(21.0, "angry"), (23.4, "rage"), (25.3, "angry"), (28.9, "rage"), (33.2, "neutral"), (43.5, "fear"), (54.0, "neutral"), (57.0, "sad"), (59.5, "fear")]
    return mood(T, calm + late, blinks=(4.6 + 0.3 * i, 8.8, 34.9 + 0.4 * i, 37.2 + 0.3 * i, 40.0))


def neighbours(m, T):
    """Ті, хто стоїть біля хлопця: повертають голови, жбурляють яблука."""
    if T > 44.5:
        return
    boy = boy_point(T)
    ange = ease(21.2, 23.4, T) * (1 - ease(32.8, 33.6, T))
    for i, (x, z, j) in enumerate(CLEAR):
        o = V(x, 0, z)
        spec = CROWD[j]
        base = yaw_to(o, V(0, 0, -3.6))
        k = ease(2.75 + 0.07 * i, 3.15 + 0.07 * i, T)
        h0 = head_of(spec, o)
        goal = lerp(V(0, D + 3, -3), boy + up * 3.0, k)
        yaw = base + 0.55 * float(np.clip(wrap(yaw_to(o, goal) - base), -1.6, 1.6)) * k
        tr, nd = look_at(h0, goal, yaw)
        A = rot(yaw)
        size = measure(spec).size
        wind = 0.0
        if 23.3 < T < 25.6:
            wind = sin(5.2 * (T - 23.3) + i)
        rest = [o + size * (A @ V(0.33 * d, 1.55, 0.35)) for d in (-1, 1)]
        up_ = o + size * (A @ V(0.42, 2.95 + 0.15 * wind, 0.30 + 0.45 * wind))
        hands = [rest[0], lerp(rest[1], up_, ange)]
        calm = {"yabl": 0}
        face = mood(T, [(0, "neutral"), (2.95 + 0.07 * i, "surprised"), (4.3, "shock"), (6.0, "surprised"), (13.8, "surprised"), (21.4, "angry"), (23.4, "rage"), (33.2, "neutral"), (43.5, "fear")], blinks=(2.0 + 0.2 * i, 5.4 + 0.2 * i))
        near = T < 13 or 22.8 < T < 25.4

        def one(q, o=o, spec=spec, yaw=yaw, tr=tr, nd=nd, hands=hands, face=face, j=j, h=None):
            h, H = pose(q, T, spec, o, yaw, turn=tr, nod=nd, hands=hands, expression=face, id=f"g{j}")
            if j == 2:
                kit.ruff(q, h, H, 0.38)
        one(m) if near else lite(m, one)
        if j == 0:  # кошик з яблуками
            c = o + A @ V(-0.35, 1.45, 0.42)
            m.shape(c, [0.02, 0.22, 0.32, 0.34, 0.30], [-0.22, -0.22, 0, 0.12, 0.12], STRAW, n=16)
            for q in range(6):
                kit.apple(m, c + V(0.15 * sin(q), 0.12 + 0.02 * (q % 2), 0.15 * cos(q)), rot(q), 0.75)


# --- Хлопець --------------------------------------------------------------------------------------
P_WALK = Path2([(1.1, 4.5), (1.2, 2.6), (1.2, 0.75)], 0)
P_TRAP = Path2([(1.2, -1.6), (0.9, -3.4), (0.0, -5.6)], D)
P_CELL = Path2([(0.0, -5.6), (2.6, -5.0), (6.2, -3.9), tuple((ring(R0 + 0.55, LADDER) - V(0.75, 0, 0.1))[[0, 2]])], CELL)
A_JUMP = 1.08
P_GAL = Path2([tuple(ring(12.9, a)[[0, 2]]) for a in np.linspace(LADDER - 0.05, A_JUMP, 9)], TIERS[1])
P_FLEE = Path2([(0.0, -9.9), (1.3, -8.1), (0.6, -6.2), (-2.3, -4.4), (-1.6, -2.4), (0.2, -0.75)], D)
P_BEAR = Path2([(1.0, -15.4), (0.95, -11.8), (0.5, -8.4), (-0.6, -5.4), (-1.0, -3.0), (0.2, -0.9)], D)
S_WALK = PchipInterpolator([10.7, 11.1, 12.05], [0, 0.9, P_WALK.length])
S_TRAP = PchipInterpolator([25.35, 25.6, 26.05], [0, 0.95, P_TRAP.length])
S_CELL = PchipInterpolator([26.5, 26.75, 28.0], [0, 1.1, P_CELL.length])
S_GAL = PchipInterpolator([29.05, 29.3, 30.8], [0, 1.2, P_GAL.length])
S_FLEE = PchipInterpolator([66.95, 67.35, 69.3, 70.3], [0, 1.3, 9.2, P_FLEE.length])
S_BEAR = PchipInterpolator([67.2, 67.55, 68.2, 69.4, 70.62], [0, 1.2, 5.0, 10.3, P_BEAR.length])
JUMP0 = ring(R0 - 0.1, A_JUMP, TIERS[1] + 1.35)
ROPE_TOP = V(1.6, 13.0, 0.4)


def swing_at(T):
    u = float(ease(30.95, 32.35, T)) * 0.75 + 0.25 * sat((T - 30.95) / 1.4)
    p = lerp(JUMP0, LAND, u)
    p[1] = lerp(JUMP0[1], LAND[1], u) - 0.25 * sin(pi * u) + 0.5 * sin(pi * sat((u - 0.75) / 0.25))
    return p, u


def boy_point(T):
    """Де стоять ноги хлопця."""
    if T < 10.7:
        return B0
    if T < 12.05:
        return P_WALK.at(float(S_WALK(T)))
    if T < 13.0:
        u = sat((T - 12.05) / 0.95)
        return lerp(V(1.2, 0, 0.75), V(1.2, D, -0.75), ease(0, 1, u)) + up * 0.75 * sin(pi * u)
    if T < 25.35:
        return lerp(V(1.2, D, -0.75), B1, ease(13.0, 13.5, T))
    if T < 26.05:
        return P_TRAP.at(float(S_TRAP(T)))
    if T < 26.5:
        u = (T - 26.05) / 0.45
        return V(0, lerp(D, CELL, u * u), -5.6)
    if T < 28.0:
        return P_CELL.at(float(S_CELL(T)))
    if T < 29.05:
        return ring(R0 + 0.35 + 0.7 * ease(28.0, 29.0, T) + 0.8 * ease(28.8, 29.05, T), LADDER, lerp(CELL, TIERS[1], ease(27.95, 29.0, T)))
    if T < 30.8:
        return P_GAL.at(float(S_GAL(T)))
    if T < 30.95:
        return lerp(P_GAL.at(P_GAL.length), JUMP0, ease(30.8, 30.95, T))
    if T < 32.35:
        return swing_at(T)[0]
    if T < 46:
        return lerp(LAND, B4, ease(35.0, 35.9, T))
    if T < 66.95:
        return track(T, [(46, V(-0.1, D, -8.7)), (48.6, V(-0.1, D, -8.7)), (49.1, V(-0.1, D, -9.3)), (54.6, V(-0.1, D, -9.3)), (55.4, V(0, D, -9.9))])
    if T < 70.3:
        return P_FLEE.at(float(S_FLEE(T)))
    u = min((T - 70.3) / 0.75, 1.4)
    return V(0.2 + 0.3 * u, D + 2.9 * u - 4.4 * u * u, -0.75 + 6.2 * u)


def ticket(m, h, H):
    m.box(h + H @ V(0.20, -0.135, 0.40), (0.19, 0.012, 0.085), STRAW, 0, H @ rot(0.4) @ roll(-0.25))


BOY_TALK = [(2.68, 4.94), (13.42, 17.35), (28.15, 32.91), (35.94, 38.14), (51.64, 52.35), (55.58, 58.48), (65.98, 67.04)]


def boy(m, T):
    if 44.7 < T < 48.4 or T > 71.6:
        return
    o = boy_point(T)
    if T < 10.7:
        yaw = pi
        A = rot(yaw)
        shout = ease(2.6, 2.8, T) * (1 - ease(4.9, 5.3, T))
        hands = [lerp(o + A @ V(-0.32, 1.5, 0.35), o + A @ V(-0.85, 3.15 + 0.12 * sin(9 * T), 0.35), shout),
                 lerp(o + A @ V(0.32, 1.5, 0.35), o + A @ V(0.55, 2.75 + 0.1 * sin(8 * T + 1), 1.0), shout)]
        face = talk(T, BOY_TALK, {**mood(T, [(0, "smile"), (2.6, "laugh"), (5.0, "smug")], blinks=(1.4, 5.6, 9.6)), "tears": 0, "blush": 0})
        h, H = pose(m, T, KH, o, yaw, lean=0.10 * shout, bob=0.06 * shout * abs(sin(7 * T)), nod=-0.22 + 0.10 * (1 - shout), turn=0.12 * sin(5 * T) * shout, hands=hands, expression=face, id="kh")
        return
    if T < 12.05:
        face = {**mood(T, [(0, "smug")]), "blush": 0}
        return runner(m, T, KH, P_WALK, float(S_WALK(T)), "kh", face, 1.05, 0.12, contact=1.0, bounce=0.6)
    if T < 13.0:
        u = sat((T - 12.05) / 0.95)
        A = rot(pi)
        grip = [V(1.2 - 0.45 * d, D + 0.05, -0.02) for d in (-1, 1)]
        hands = [lerp(g, o + A @ V(0.5 * d, 1.7, 0.4), ease(0.6, 0.95, u)) for g, d in zip(grip, (-1, 1))]
        tuck = sin(pi * u)
        feet = [(o + A @ V(0.2 * d + 0.35 * d * tuck, (0.75 if d > 0 else 0.25) * tuck, 0.45 * tuck * (d > 0)), None, A @ tilt(0.35 * tuck)) for d in (-1, 1)]
        pose(m, T, KH, o, pi, lean=0.75 * tuck, feet=feet, hands=hands, expression={**mood(T, [(0, "smug")]), "blush": 0}, id="kh")
        return
    if T < 25.35:
        tgt = track(T, [(13.0, G0), (14.45, G0), (14.85, K0), (15.5, K0), (15.75, H0), (15.95, H0), (16.3, O0), (20.2, O0), (20.7, H0), (23.4, H0), (23.7, V(0, 0, 8)), (24.65, V(0, 0, 8)), (25.0, V(0, D, -8))])
        yaw = track(T, [(13.0, pi), (13.4, yaw_to(o, G0)), (14.45, yaw_to(o, G0)), (14.9, pi - 0.4), (15.5, pi - 0.4), (16.3, pi + 0.35), (23.3, pi + 0.35), (23.75, 2 * pi + 0.05), (24.75, 2 * pi + 0.05), (25.15, pi + 0.1)])
        A = rot(yaw)
        k = ease(13.2, 13.45, T) * (1 - ease(17.4, 17.8, T))
        sh = o + A @ V(0.2, 2.45, 0)
        point = sh + unit(tgt + up * 2.4 - sh) * (1.05 + 0.08 * sin(12 * T))
        duck = gesture(T, 24.3, 24.95)
        guard = ease(23.6, 23.9, T) * (1 - ease(25.0, 25.2, T))
        rest = [o + A @ V(0.42 * d, 1.62 + 0.03 * sin(2 * T), 0.20) for d in (-1, 1)]
        hands = [lerp(rest[0], o + A @ V(-0.30, 2.75 - 1.0 * duck, 0.72), guard), lerp(lerp(rest[1], point, k), o + A @ V(0.42, 2.9 - 1.0 * duck, 0.62), guard)]
        tr, nd = look_at(head_of(KH, o), tgt + up * 3.0, yaw, 1.0)
        face = talk(T, BOY_TALK, {**mood(T, [(0, "smug"), (13.3, "laugh"), (17.5, "smug"), (18.6, "neutral"), (21.4, "surprised"), (23.6, "scared")], blinks=(18.2, 20.4, 22.4)), "blush": 0, "tears": 0})
        pose(m, T, KH, o, yaw, turn=tr, nod=nd + 0.15 * duck, bob=-0.42 * duck, lean=0.08 * k + 0.35 * duck, hands=hands, expression=face, id="kh")
        return
    run = talk(T, BOY_TALK, {**mood(T, [(25, "scared"), (28.05, "laugh"), (30.9, "fear"), (31.5, "laugh"), (32.6, "smug"), (66, "fear")]), "blush": 0, "tears": 0})
    if T < 26.05:
        return runner(m, T, KH, P_TRAP, float(S_TRAP(T)), "kh", run)
    if T < 26.5:
        A = rot(pi + 0.3)
        hands = [o + A @ V(0.75 * d, 3.5 + 0.15 * sin(20 * T + d), 0.1) for d in (-1, 1)]
        feet = [(o + A @ V(0.28 * d, 0.25 + 0.2 * (d > 0), 0.35 * d), None, A @ tilt(0.4)) for d in (-1, 1)]
        pose(m, T, KH, o, pi + 0.3, hands=hands, feet=feet, nod=-0.2, expression={**mood(T, [(0, "shock")]), "sweat": 0}, id="kh")
        return
    if T < 28.0:
        return runner(m, T, KH, P_CELL, float(S_CELL(T)), "kh", run, turn=0.5 * gesture(T, 26.9, 27.6))
    if T < 29.05:
        yaw = LADDER
        A = rot(yaw)
        ph = (o[1] - CELL) / 0.62
        top = ease(28.8, 29.05, T)
        hands, feet = [], []
        for i, d in enumerate((-1, 1)):
            q = ph + i
            y = o[1] + 2.55 + 0.62 * (abs((q % 2) - 1) - 0.5)
            hands.append(lerp(ring(R0 + 0.72 + 0.70 * sat((y - CELL) / 8.6), LADDER, y) + A @ V(0.2 * d, 0, 0), o + A @ V(0.45 * d, 1.7, 0.3), top))
            y = o[1] + 0.35 + 0.7 * (abs(((q + 1) % 2) - 1) - 0.5) * (1 - top) - 0.35 * top
            feet.append((o + A @ V(0.17 * d, y - o[1], 0.18), None, A @ tilt(0.15)))
        back = 0.9 * (1 - top)
        pose(m, T, KH, o, yaw, hands=hands, feet=feet, lean=0.10, turn=0.35 * sin(6 * T) * (1 - top), nod=-0.55 * (1 - top), expression=run, id="kh")
        return
    if T < 30.8:
        A = rot(P_GAL.yaw(float(S_GAL(T))))
        hand = o + A @ V(0.75, 3.1 + 0.2 * sin(13 * T), 0.4)
        return runner(m, T, KH, P_GAL, float(S_GAL(T)), "kh", run, turn=-1.0, hands=[None, hand if T < 30.4 else None], nod=0.02)
    if T < 32.35:
        p, u = swing_at(T) if T >= 30.95 else (o, 0.0)
        d = unit((LAND - JUMP0) * V(1, 0, 1))
        yaw = float(np.arctan2(d[0], d[2])) + 0.34 * ease(0.75, 1, u)
        A = rot(yaw)
        k = ease(30.8, 30.95, T)
        grip = o + up * 3.25 + A @ V(0.36, 0, 0.12)
        rel = ease(32.1, 32.35, T)
        hands = [lerp(o + A @ V(0.4 * e, 1.8, 0.4), lerp(grip + up * 0.11 * e, o + A @ V(0.75 * e, 2.5, 0.2), rel), k) for e in (-1, 1)]
        kick = sin(pi * sat(u * 1.05)) * k
        feet = [(o + A @ V(0.2 * e, 0.45 * kick, (0.95 + 0.25 * e) * kick), None, A @ tilt(-0.5 * kick)) for e in (-1, 1)]
        pose(m, T, KH, o, yaw, lean=-0.35 * kick, hands=hands, feet=feet, turn=float(lerp(0.4, -0.35, ease(0.5, 0.75, u))), expression=run, id="kh")
        if k > 0 and rel < 1:
            kit.rope(m, ROPE_TOP, grip - A @ V(0, 0.8, 0), 0.05)
        return
    if T < 44.7:
        eye = m.eye
        k = ease(35.0, 35.8, T)
        yaw = track(T, [(32.35, 2 * pi - 2.18), (34.6, 2 * pi - 2.18), (35.3, pi + 0.35), (36.2, pi)])
        A = rot(yaw)
        lean = 0.10 * k
        tr, nd = look_at(head_of(KH, o, lean, yaw), lerp(H1 + up * 3, eye, ease(35.4, 35.9, T)), yaw)
        thumb = ease(36.0, 36.3, T) * (1 - ease(38.0, 38.5, T))
        hands = [None, lerp(o + A @ V(0.42, 1.7, 0.2), o + A @ V(0.52, 2.75 + 0.05 * sin(7 * T), 0.72), thumb)]
        flinch = ease(43.45, 43.55, T)
        face = talk(T, BOY_TALK, {**mood(T, [(0, "laugh"), (33.4, "smug"), (38.4, "neutral"), (40.4, "surprised"), (43.45, "fear")], blinks=(33.6, 36.9, 39.6)), "blush": 0, "tears": 0})
        w = float(ease(35.0, 35.9, T))
        path = Path2([tuple(LAND[[0, 2]]), tuple(B4[[0, 2]])], D)
        n = path.length / 3
        feet = None
        if 0 < w < 1 or T <= 35.0:
            pass
        d = unit(B4 - LAND)
        feet = steps(w * 3 - 0.5, lambda j, e: LAND + d * np.clip((j + 0.5) * n, 0, path.length) + A @ V(0.194 * e, 0, 0.05 * e))
        pose(m, T, KH, o, yaw, turn=tr, nod=nd, lean=lean - 0.28 * flinch, bob=0, hands=hands, feet=feet, expression=face, id="kh")
        return
    if T < 66.95:  # лаштунки
        yaw = pi
        A = rot(yaw)
        inn = ease(48.6, 49.1, T)
        out_ = ease(54.6, 55.4, T)
        w = o[2]
        tgt = lerp(V(-0.5, D + 2.75, -13.4), m.eye, ease(65.95, 66.2, T) * 0.55)
        tgt = lerp(tgt, V(0.2, D + 4.7, -15.4), ease(66.45, 66.75, T))
        lean = 0.32 * inn * (1 - out_)
        tr, nd = look_at(head_of(KH, o, lean, yaw), tgt, yaw)
        shrug = ease(51.5, 51.75, T) * (1 - ease(52.6, 53, T))
        ask = ease(56.6, 57.0, T) * (1 - ease(58.6, 59.2, T))
        rest = [o + A @ V(0.40 * d, 1.65, 0.12) for d in (-1, 1)]
        hold = [o + A @ V(0.42 * d, 2.55, 0.42) for d in (-1, 1)]
        chest = [o + A @ V(0.14 * d, 2.35, 0.45 + 0.03 * sin(9 * T)) for d in (-1, 1)]
        hands = [lerp(lerp(r, h, inn * (1 - out_)), c, ask) + up * 0.25 * shrug for r, h, c in zip(rest, hold, chest)]
        face = talk(T, BOY_TALK, {**mood(T, [(0, "neutral"), (51.5, "smile"), (53.2, "neutral"), (54.9, "surprised"), (56.4, "sad"), (57.7, "fear"), (59.3, "sad"), (65.7, "squint"), (66.55, "fear")], blinks=(49.6, 53.6, 55.4, 57.3, 60.2, 63)), "blush": 0})
        pose(m, T, KH, o, yaw, turn=tr, nod=nd, lean=lean, hands=hands, expression=face, id="kh")
        return
    if T < 70.3:
        o, A, h, H = runner(m, T, KH, P_FLEE, float(S_FLEE(T)), "kh", {**run, "mouthOpen": 1.0}, stride=1.5, turn=0.7 * gesture(T, 68.3, 69.0))
        return
    A = rot(0.05)
    hands = [o + A @ V(0.85 * d, 3.0 + 0.2 * sin(20 * T + 2 * d), 0.3) for d in (-1, 1)]
    feet = [(o + A @ V(0.3 * d, 0.25 + 0.3 * (d > 0), -0.5 * d), None, A @ tilt(0.5 * d)) for d in (-1, 1)]
    pose(m, T, KH, o, 0.05, lean=0.35, hands=hands, feet=feet, expression={**mood(T, [(0, "shock")]), "sweat": 0}, id="kh")


# --- Гамлет і череп -----------------------------------------------------------------------------------
SK0 = V(0.135, D + 3.24, -1.72)
HAM_TALK = [(0.45, 2.73), (6.09, 7.3), (34.31, 35.5), (41.34, 42.1)]


def hamlet(m, T):
    if T > 71.0 or 44.9 < T < 54.2:
        return
    if T > 44:
        return bystander(m, T, HAM, H1, "ham")
    walk = ease(39.5, 40.9, T)
    o = track(T, [(0, H0), (21.4, H0), (22.5, HW), (28.6, HW), (29.8, H1), (39.4, H1), (40.9, H2)])
    d = unit(H2 - H1)
    L = np.linalg.norm(H2 - H1)
    yaw = track(T, [(0, 0.0), (13.6, 0), (14.0, -0.5), (15.3, -0.3), (15.65, 0.95), (17.6, 0.95), (18.2, -0.9), (20.5, -0.9), (21.4, 0.0), (33.25, 0.35), (34.25, pi)])
    A = rot(yaw)
    eye = m.eye
    lean = 0.05 + 0.09 * ease(40.4, 41.4, T) - 0.20 * ease(43.45, 43.6, T)
    h0 = head_of(HAM, o, lean, yaw)
    tgt = track(T, [(0, SK0), (2.9, SK0), (3.25, B0 + up * 3), (13.0, B0 + up * 3), (13.6, B1 + up * 3), (14.9, B1 + up * 3), (15.4, K0 + up * 3), (15.9, B1 + up * 3), (17.6, B1 + up * 3), (18.1, O0 + up * 3), (20.4, O0 + up * 3), (21.2, V(1, D + 5, -1)), (23.5, V(0, 2, 7)), (26, V(0, D + 2.3, -1)), (32.9, V(1.4, D + 1.5, -1))])
    tgt = lerp(tgt, eye, ease(33.35, 34.05, T))
    tr, nd = look_at(h0, tgt, yaw, 1.5)
    # череп: перед обличчям, потім опущений, потім об скло
    low = o + A @ V(0.42, 1.95, 0.55)
    s = lerp(lerp(SK0, V(0.40, D + 2.42, -2.05), ease(1.35, 2.2, T)), low, ease(6.2, 6.6, T))
    if T > 20:
        s = low
    if T > 34:
        s = lerp(low, o + A @ V(0.26, 2.42, 0.62), ease(38.8, 39.8, T))
    F = rot(pi) if T < 2.75 else rot(yaw + 0.25) if T < 13 else rot(yaw)  # на початку глядач дивиться зсередини черепа
    if T > 41.9:
        ahead = unit(V(0, D + 2.95, -4) - eye)
        hit = lambda t: gesture(T, t - 0.30, t + 0.18) ** 0.8
        raise_ = ease(41.95, 42.35, T) * (1 - ease(43.6, 43.9, T))
        side = unit(np.cross(up, ahead))
        ready = eye + ahead * 1.35 - side * 0.10 - up * 0.05
        glass = eye + ahead * 0.86 - side * 0.02 + up * 0.06
        s = lerp(s, lerp(ready, glass, max(hit(42.60), hit(43.10), 0.95 * ease(43.38, 43.5, T) * (1 - ease(43.6, 43.8, T)))), raise_)
    kit.skull(m, s, F @ tilt(0.05), 1.0)
    hand = s - up * 0.40 + F @ V(0, 0, -0.06)
    other = o + A @ V(-0.36, 1.62, 0.18)
    chest = o + A @ V(-0.08, 2.25, 0.42)
    other = lerp(other, chest, max(ease(0.2, 0.6, T) * (1 - ease(3, 3.4, T)), ease(6.3, 6.7, T) * (1 - ease(9, 9.6, T))))
    if T > 40.3:
        other = lerp(other, o + A @ V(-0.42, 2.7, 0.62), ease(41.0, 41.5, T) * (1 - ease(42.2, 42.6, T)))
    face = talk(T, HAM_TALK, {**mood(T, [(0, "sad"), (2.95, "surprised"), (4.2, "shock"), (5.6, "fear"), (8, "sad"), (15.7, "shock"), (17.8, "sad"), (21.4, "angry"), (26, "sad"), (33.4, "squint"), (35.8, "surprised"), (38.3, "fear"), (40.4, "squint"), (42.3, "determined"), (43.5, "shock")], blinks=(0.75, 5.2, 7.1, 18.9, 33.9, 37.4, 39.3)), "blush": 0, "sweat": 0})
    feet = steps(float(walk) * 2 - 0.5, lambda j, e: H1 + d * np.clip((j + 0.5) / 2 * L, 0, L) + A @ V(0.194 * e, 0, 0.05 * e)) if T > 34.3 else None
    h, H = pose(m, T, HAM, o, yaw, turn=tr, nod=nd, lean=lean, hands=[other, hand], feet=feet, expression=face, id="ham")
    kit.ruff(m, h, H, 0.43, -0.42)


# --- Решта трупи --------------------------------------------------------------------------------------
def bystander(m, T, spec, o, name, expr="sad"):
    """Після антракту: стоять на сцені, дивляться, як гаснуть ліхтарики. У хвіст погоні їх уже немає."""
    if T > 65.6:
        return

    def one(q):
        yaw = yaw_to(o, V(0, 0, -9))
        i = int(np.argmin([np.linalg.norm(o - p) for p in HANG]))
        tr, nd = look_at(head_of(spec, o), lerp(HANG[i] - up * 0.6, V(0, D + 3, -10), ease(59, 60, T)), yaw)
        h, H = pose(q, T, spec, o, yaw, turn=tr, nod=nd, expression={**mood(T, [(0, "neutral"), (55.2, "surprised"), (57, expr), (62, "fear")]), "blush": 0}, id=name)
        trim(q, spec, h, H)
    lite(m, one)


def trim(m, spec, h, H):
    if spec is HAM:
        kit.ruff(m, h, H, 0.43, -0.42)
    if spec in (MAT, DIA):
        kit.crown(m, h, H, s=1.0 if spec is MAT else 1.1)
        kit.ruff(m, h, H, 0.47, -0.40)


def ofelia(m, T):
    if T > 71 or 44.7 < T < 54.2:
        return
    if T > 44.7:
        return bystander(m, T, OFE, V(-1.5, D, -4.6), "ofe", "cry")
    ACT4 = 33.0
    if T < ACT4:
        o, yaw = O0, track(T, [(0, 0.15), (12.8, 0.15), (13.4, yaw_to(O0, B1)), (20.2, yaw_to(O0, B1)), (21, 0.3)])
        cam = ease(17.75, 18.2, T) * (1 - ease(19.6, 20.1, T))
        tr, nd = look_at(head_of(OFE, o, 0, yaw), lerp(lerp(H0, B1, ease(12.8, 13.3, T)) + up * 3, lerp(B1 + up * 3, m.eye, 0.55), cam), yaw)
        A = rot(yaw)
        sob = ease(18.6, 19.0, T) * (1 - ease(19.8, 20.2, T))
        veil = [o + A @ V(0.12 * d, 2.05 + 0.03 * sin(8 * T), 0.48) for d in (-1, 1)]
        face = talk(T, [(17.8, 19.72)], {**mood(T, [(0, "smile"), (14, "surprised"), (16.5, "shock"), (17.9, "sad"), (18.8, "cry"), (20.3, "angry")], blinks=(3, 7, 11, 17.7, 19.2)), "blush": 0, "sweat": 0})
        h, H = pose(m, T, OFE, o, yaw, turn=tr, nod=nd + 0.05 * sob * sin(14 * T), hands=veil, expression=face, id="ofe")
    else:
        lunge = ease(37.85, 38.2, T) * (1 - ease(39.35, 40.0, T))
        o = lerp(O4, V(-0.14, D, -5.50), lunge)
        yaw = pi - 0.1 * (1 - lunge)
        A = rot(yaw)
        come = ease(36.4, 37.4, T)
        o = lerp(V(-2.6, D, -4.4), o, come)
        lean = 0.10 + 0.12 * lunge - 0.25 * ease(43.45, 43.6, T)
        tr, nd = look_at(head_of(OFE, o, lean, yaw), lerp(H1 + up * 3, m.eye, ease(36.9, 37.5, T)), yaw)
        hands = [o + A @ V(0.30 * d, 2.35 + 0.35 * lunge, 0.50) for d in (-1, 1)]
        face = talk(T, [(38.29, 39.1)], {**mood(T, [(0, "neutral"), (37.2, "surprised"), (38.2, "shock"), (40.3, "fear"), (43.5, "shock")], blinks=(37.6, 39.7, 41.6)), "blush": 0, "sweat": 0})
        k = float(come) + float(lunge)
        feet = [(o + A @ V(0.19 * d, 0, 0.05 * d) + up * 0.05 * sin(pi * k * 3) ** 2, None) for d in (-1, 1)]
        h, H = pose(m, T, OFE, o, yaw, turn=tr, nod=nd, lean=lean, hands=hands, feet=feet, expression=face, id="ofe")


P_CHASE = Path2([(3.35, -4.7), (2.0, -5.0), (0.15, -5.4)], D)


def mother(m, T):
    if T > 71 or 26.6 < T < 32.4 or 44.9 < T < 54.2:
        return
    o = G0 if T < 30 else V(-3.1, D, -2.9)
    if T > 44.9:
        return bystander(m, T, MAT, o, "mat")
    yaw = track(T, [(0, 0.5), (13.0, 0.5), (13.4, yaw_to(o, B1)), (30, yaw_to(o, B1)), (33, pi - 0.7)])
    A = rot(yaw)
    spit = ease(14.0, 14.15, T)
    drink = ease(12.6, 13.2, T) * (1 - ease(13.75, 13.95, T))
    cup = lerp(o + A @ V(0.32, 2.05, 0.55), o + A @ V(0.05, 2.78, 0.52), drink)
    tr, nd = look_at(head_of(MAT, o), B1 + up * 3 if T < 30 else lerp(H1 + up * 3, m.eye, ease(37.5, 38.5, T)), yaw)
    shake = ease(20.3, 21, T) * (T < 30)
    left = lerp(o + A @ V(-0.4, 1.7, 0.25), o + A @ V(-0.5, 3.0 + 0.15 * sin(15 * T), 0.45), shake)
    face = mood(T, [(0, "smug"), (13.75, "shock"), (14.2, "fear"), (17, "scared"), (20.4, "rage"), (33, "neutral"), (38.6, "surprised"), (43.5, "fear")], blinks=(6, 9, 15.2, 18))
    h, H = pose(m, T, MAT, o, yaw, turn=tr, nod=nd - 0.25 * drink, hands=[left, cup if spit < 1 else o + A @ V(0.55, 2.5, 0.6)], expression={**face, "blush": 0, "sweat": 0}, id="mat")
    trim(m, MAT, h, H)
    if spit < 1:
        kit.goblet(m, cup + A @ V(0, 0.12, 0), A @ tilt(-0.9 * drink))
    elif T < 15.4:  # кубок падає
        a = T - 14.05
        p = o + A @ V(0.45 + 0.5 * a, max(0.12, 2.2 + 1.4 * a - 5.5 * a * a), 0.75 + 1.1 * a)
        kit.goblet(m, p, A @ tilt(7 * a) @ roll(4 * a))
        for i in range(14):
            b = a + 0.06 - 0.022 * i
            q = V(sin(i * 2.4) * 0.5, 0.5 + 0.7 * cos(i), 2.4 + 0.8 * sin(i * 1.7)) * b
            if 0.02 < b < 0.5:
                m.ball(h + H @ V(0, -0.20, 0.42) + A @ q - up * 4.5 * b * b, V(0.026, 0.026, 0.05), 91, n=7, m=5)


def uncle(m, T):
    if T > 71 or 44.9 < T < 54.2:
        return
    if T > 44.9:
        return bystander(m, T, DIA, V(3.0, D, -3.1), "dia", "angry")
    if 25.35 < T < 32.4:  # женеться з мечем до люка, там і застрягає
        if T > 27:
            return
        s = float(PchipInterpolator([25.35, 25.7, 26.4, 27], [0, 0.6, 2.6, 2.9])(T))
        A = rot(P_CHASE.yaw(s))
        o = P_CHASE.at(s)
        hand = o + A @ V(0.5, 2.9, 0.3)
        o, A, h, H = runner(m, T, DIA, P_CHASE, s, "dia", {**mood(T, [(0, "rage")]), "blush": 0}, hands=[None, hand])
        kit.sword(m, hand, A @ V(0.1, 1, 0.5))
        return trim(m, DIA, h, H)
    o = K0 if T < 30 else V(2.9, D, -2.6)
    yaw = track(T, [(0, -0.4), (13.0, -0.4), (13.5, yaw_to(o, B1)), (30, yaw_to(o, B1)), (33, pi + 0.6)])
    A = rot(yaw)
    tgt = track(T, [(0, H0 + up * 3), (13.0, H0 + up * 3), (13.4, B1 + up * 3), (15.55, B1 + up * 3), (15.85, H0 + up * 3), (18, H0 + up * 3), (18.5, B1 + up * 3)]) if T < 30 else lerp(H1 + up * 3, m.eye, ease(38, 39, T))
    tr, nd = look_at(head_of(DIA, o), tgt, yaw)
    clutch = ease(15.15, 15.4, T) * (1 - ease(19, 19.6, T))
    draw = ease(20.6, 21.2, T)
    hand = lerp(lerp(o + A @ V(0.45, 1.75, 0.3), o + A @ V(0.10, 2.25, 0.5), clutch), o + A @ V(0.62, 3.0 + 0.1 * sin(9 * T) * (T < 30), 0.4), draw)
    face = mood(T, [(0, "smug"), (14, "surprised"), (15.2, "shock"), (16.4, "fear"), (20.4, "rage"), (33.4, "neutral"), (38.9, "surprised"), (43.5, "fear")], blinks=(5, 10, 17.2))
    h, H = pose(m, T, DIA, o, yaw, turn=tr, nod=nd, hands=[None, hand], expression={**face, "blush": 0, "sweat": 0}, id="dia")
    trim(m, DIA, h, H)
    if draw > 0:
        kit.sword(m, hand, A @ V(0.1, 1, 0.35), float(draw))


# --- Аркуші, яблука, табуретки ---------------------------------------------------------------------
def sheets(m, T):
    if not 19.7 < T < 26.2:
        return
    rng = np.random.default_rng(21)
    src = [H0, G0, K0, O0, V(0, D, -5), V(2, D, -3)]
    for i in range(74):
        a = src[i % 6] + up * rng.uniform(1.8, 3.0)
        t0 = 19.9 + rng.uniform(0, 1.0) + (0.6 if i % 3 == 0 else 0)
        v = V(rng.uniform(-1.9, 1.9), rng.uniform(3.2, 7.2), rng.uniform(-1.4, 2.8))
        r = rng.uniform(0, 7, 3)
        age = T - t0
        if age < 0:
            continue
        slow = 1 - np.exp(-1.35 * age)
        p = a + v * slow / 1.35 + V(0.45 * sin(1.9 * age + r[0]), -0.62 * max(0, age - 0.5) ** 1.25, 0.45 * cos(1.6 * age + r[1]))
        if p[1] < D + 0.03 or p[2] > 0.1:
            p[1] = max(p[1], D + 0.03 + 0.002 * (i % 9)) if p[2] <= 0.1 else p[1]
        lie = 1 - ease(D + 0.05, D + 0.6, p[1])
        R = rot(r[0] + 1.1 * age * (1 - lie)) @ tilt(lerp(r[1] + 2.0 * sin(1.3 * age + r[2]), -pi / 2, lie)) @ roll(r[2] * (1 - lie))
        d = np.linalg.norm(p - m.eye)
        if d < 0.35:
            continue
        kit.sheet(m, p, R, 0.55, 0.76, 0.35 * (1 - lie), T, i)


APPLES = [(23.75, -0.7, 5.0), (23.95, 2.9, 5.2), (24.12, -4.5, 6.5), (24.55, 4.6, 7.0), (24.72, -2.8, 4.4), (24.9, 1.2, 7.5), (25.1, 3.0, 4.0), (25.25, -1.0, 6.0)]
T_LENS = 24.42


def missiles(m, T):
    if not 23.6 < T < 26.6:
        return
    for i, (t0, x, z) in enumerate(APPLES):
        a = T - t0
        if not 0 <= a < 1.1:
            continue
        p0, p1 = V(x, 3.4, z), V(1.2 + 0.7 * sin(i * 2.1), D + 1.2 + (i % 3) * 0.8, -2.6 - 0.8 * (i % 2))
        u = a / 0.62
        p = lerp(p0, p1, u) + up * 1.0 * 4 * u * (1 - u) * 0.6
        if p[1] < D + 0.13 and p[2] < 0:
            p[1] = D + 0.13
        kit.apple(m, p, rot(9 * a) @ tilt(11 * a))
    a = T - T_LENS  # це пролітає повз самий об'єктив
    if -0.5 < a < 0.14:
        q = scene.shots[0].spline(T_LENS)
        f = unit(q[3:6])
        side = unit(np.cross(f, up))
        kit.apple(m, q[:3] + f * 0.30 - side * 0.13 + up * 0.09 - f * a * 13.5 + up * (0.9 * a + -2.2 * a * a), rot(10 * a) @ tilt(14 * a), 1.0)
    for t0, x, z, w in ((24.75, -3, 6, 1.0), (25.0, 3.4, 6.2, -1.4)):
        a = T - t0
        if 0 <= a < 1.3:
            u = a / 0.8
            p = lerp(V(x, 3.6, z), V(w, D + 0.5, -3.4), u) + up * 1.6 * 4 * u * (1 - u) * 0.5
            p[1] = max(p[1], D + 0.25) if p[2] < 0 else p[1]
            kit.stool(m, p, rot(3 * a) @ tilt(min(u, 1.1) * 5.0), 0.8)


def trapdoor(m, T):
    k = ease(25.70, 25.84, T) * (1 - ease(26.75, 27.1, T))
    h = th.TRAP_W / 2
    for d in (-1, 1):
        R = roll(-d * 1.5 * k)
        hinge = TRAP + V(h * d, -0.05, 0)
        m.box(hinge + R @ V(-h / 2 * d, 0, 0), (h - 0.02, 0.10, 2 * h - 0.04), th.BOARDS, 0, R)


# --- Завіса, ліхтарики ------------------------------------------------------------------------------
def curtain_open(T):
    return track(T, [(0, 0.0), (43.52, 0.0), (43.82, 0.62), (44.22, 0.62), (44.62, 0.03), (48.55, 0.03), (48.95, 0.20), (54.3, 0.20), (55.2, 0.80), (67.6, 0.80), (67.95, 0.92)])


def curtain(m, T):
    w = curtain_open(T)
    gust = 1 + 2.5 * gesture(T, 43.7, 44.9) + 3.0 * gesture(T, 67.5, 68.6)
    y = np.linspace(D + 0.03, D + th.OPEN_H, 13)
    for d in (-1, 1):
        u = np.linspace(0, 1, 49)
        x0, x1 = th.OPEN_W * d, th.OPEN_W * d * w
        q = np.empty((13, 49, 3))
        fold = 0.10 + 0.13 * w
        for i, yy in enumerate(y):
            s = (yy - D) / th.OPEN_H
            x = lerp(x0, x1, u) + 0.10 * d * w * (1 - s) * u
            q[i] = np.stack((x, np.full(49, yy), WZ + 0.02 + fold * np.sin(u * 2 * pi * 6.5 + 0.8 * s) + (1 - s) * gust * 0.05 * np.sin(2.6 * T + 5 * u + 2 * s)), 1)
        m.add(q, VELVET, closed=False)
        for i in range(0, 49, 1):
            pass
    m.box(V(0, D + th.OPEN_H - 0.02, WZ + 0.05), (2 * th.OPEN_W, 0.10, 0.10), STRAW)


def glow(T, i):
    f = 0.92 + 0.08 * sin(13 * T + 2.1 * i) * sin(7.7 * T + i)
    t = OFF[i]
    if T > t - 0.30:
        f *= (0.55 + 0.45 * sin(60 * T + i) ** 2) * (1 - ease(t, t + 0.16, T))
    return f


def lanterns(m, T):
    for i, p in enumerate(HANG):
        kit.lantern(m, p, glow(T, i), 1.0, 0.07 * sin(1.7 * T + i) + 0.25 * gesture(T, 68, 70) * sin(9 * T + i))


# --- Лаштунки: Шекспір і папір --------------------------------------------------------------------------
PAGE = DESK + V(0.12, 0.026, -0.08)
EX, EY = V(-1, 0, 0), V(0, 0, 1)         # на аркуші: праворуч для автора, вгору
LINES = [  # текст, лівий край (уздовж EX), низ (уздовж EY), висота, початок, кінець
    ("Фінал:", -0.40, 0.33, 0.165, -9, -8),
    ("весілля", -0.40, 0.14, 0.19, 46.6, 48.0),
    ("усі померли.", -0.40, -0.02, 0.135, 56.2, 58.0),
    ("В. Шекспір", 0.0, -0.50, 0.135, 59.95, 61.05),
    ("Виходить. За ним", -0.41, -0.18, 0.112, 61.9, 64.1),
    ("женеться ведмідь", -0.41, -0.33, 0.112, 64.15, 65.5),
]
STRIKES = [(54.28, 54.48), (54.62, 54.80)]


def page(m, T):
    """Аркуш автора. Повертає, де зараз кінчик пера і чи торкається він паперу."""
    q = [PAGE + EX * x + EY * z for x, z in ((-0.50, -0.57), (0.50, -0.57), (-0.50, 0.56), (0.50, 0.56))]
    quads(m, [q], PAPER, up)
    e = up * 0.004
    tip, down = None, 0.0
    for s, x, z, h, a, b in LINES:
        if T >= a:
            u = sat((T - a) / (b - a))
            end = kit.text(m, s, PAGE + EX * x + EY * z + e, h, BLACK, EX, EY, u)
            if u < 1:
                tip, down = end + EY * h * (0.10 * sin(31 * T) + 0.06 * sin(19 * T)), 1.0
    for i, (a, b) in enumerate(STRIKES):
        if T >= a:
            u = sat((T - a) / (b - a))
            p0 = PAGE + EX * -0.44 + EY * (0.17 + 0.10 * i) + e * 1.3
            p1 = PAGE + EX * 0.32 + EY * (0.25 - 0.07 * i) + e * 1.3
            p = lerp(p0, p1, u)
            n = unit(np.cross(p1 - p0, up)) * 0.012
            quads(m, [[p0 - n, p - n, p0 + n, p + n]], BLACK, up)
            if u < 1:
                tip, down = p, 1.0
    if T >= T_END - 0.20:
        tip, down = PAGE + EX * 0.36 + EY * -0.30, float(ease(T_END - 0.2, T_END - 0.08, T))
    return tip, down


SEAT = V(-0.55, D + 1.42, -13.80)
SHA_TALK = [(49.22, 51.2), (53.14, 54.0), (58.98, 61.1), (61.9, 65.5), (71.52, 73.2), (74.74, 75.7), (77.12, 78.3)]
REST = PAGE + EX * 0.44 + EY * -0.20 + up * 0.10


def shakespeare(m, T, eye):
    if not (43.6 < T):
        return
    tip, down = page(m, T)
    # пісня пера: між рядками рука зависає над аркушем
    nxt = [(a, PAGE + EX * x + EY * (z + 0.3 * h)) for _, x, z, h, a, b in LINES if a > 0] + [(STRIKES[0][0], PAGE + EX * -0.44 + EY * 0.21)]
    prev = [(b, PAGE + EX * (x + kit.glyphs(s)[1] * h) + EY * (z + 0.3 * h)) for s, x, z, h, a, b in LINES if b > 0] + [(STRIKES[1][1], PAGE + EX * 0.32 + EY * 0.22)]
    if tip is None:
        tip = REST + 0.02 * V(sin(1.3 * T), sin(1.9 * T), 0)
        for b, p in prev:
            if b <= T < b + 0.6:
                tip = lerp(p, tip, ease(b, b + 0.45, T))
        for a, p in nxt:
            if a - 0.45 < T < a:
                tip = lerp(tip, p + up * 0.02, ease(a - 0.4, a, T))
        if 71.4 < T < 73.4:
            tip = PAGE + EX * (-0.2 + 0.25 * (T - 71.4)) + EY * -0.30 + up * 0.02 + EY * 0.02 * sin(27 * T)
        if T > T_END - 0.75:
            tip = lerp(tip, PAGE + EX * 0.36 + EY * -0.30 + up * 0.22, ease(T_END - 0.75, T_END - 0.3, T))
    else:
        tip = tip + up * 0.008 * (1 - down) * 20
    write = 1 - max(ease(48.4, 48.9, T) * (1 - ease(53.9, 54.2, T)), ease(58.4, 58.9, T) * (1 - ease(59.6, 59.9, T)), ease(73.9, 74.5, T))
    lean = 0.10 + 0.20 * write
    boy_h = V(-0.1, D + 3.0, -9.6)
    b = measure(SHA)
    h0 = SEAT + tilt(lean) @ V(0, b.head, 0.05)
    tgt = lerp(lerp(boy_h, eye, max(ease(53.0, 53.4, T) * 0.35 * (T < 54), ease(74.0, 74.7, T))), tip, write)
    tr, nd = look_at(h0, tgt, 0.0, 1.2)
    nd = lerp(nd, min(nd, 0.62), write)
    face = talk(T, SHA_TALK, {**mood(T, [(0, "neutral"), (48.8, "squint"), (51.9, "surprised"), (53.0, "smug"), (55, "neutral"), (58.8, "smug"), (62, "neutral"), (74.2, "neutral"), (77.0, "smug")], blinks=(50.2, 52.7, 59.6, 74.05, 76.4)), "blush": 0})
    hand = tip + V(-0.17, 0.15, -0.12)
    rest = V(-0.42, D + 1.80, -13.10)
    feet = [(V(-0.55 + 0.24 * d, D, -13.05 + 0.1 * d), None, eye3) for d in (-1, 1)]
    h, H = pose(m, T, SHA, SEAT - V(0, b.hip, 0), 0, lean=lean, turn=tr, nod=nd, hands=[hand, rest], feet=feet, expression=face, id="sha")
    kit.quill(m, tip, V(-1.0, 0.85, -0.12), 0.85)
    collar = np.linspace(-1.15, 1.15, 9)
    kit.ruff(m, h, H, 0.33, -0.40, 9)
    m.ball(h + H @ V(0.385, -0.145, 0.0), V(0.028, 0.034, 0.028), STRAW, 1, n=9, m=7)  # сережка
    for q in (0, 1, 2):
        m.ball(hand + V(0.03 * q - 0.02, 0.01, 0.085), V(0.03, 0.03, 0.035), BLACK, n=7, m=5)


# --- Ведмідь ---------------------------------------------------------------------------------------------
def beast(m, T):
    if not 66.0 < T < 71.3:
        return
    if T < 67.2:
        rise = ease(66.0, 66.7, T)
        return kit.bear(m, V(1.0, D - 0.9 * (1 - rise), -15.6), 0.0, 1.0, float(0.35 + 0.65 * rise), float(ease(66.75, 66.95, T)), 0.92, gallop=0.12)
    s = float(S_BEAR(T))
    p, yaw = P_BEAR.at(s), P_BEAR.yaw(s)
    vault = gesture(T, 67.42, 68.1)
    p = p + up * 2.15 * vault
    if T > 70.62:
        u = (T - 70.62) / 0.7
        p = V(0.2, D + 2.7 * u - 3.4 * u * u, -0.9 + 7.0 * u)
    kit.bear(m, p, yaw, 2 * pi * (T - 67.3) * 1.9, float(0.9 * (1 - ease(67.2, 67.55, T))), 0.45 + 0.5 * abs(sin(5 * T)), 0.92, gallop=1.0 if vault < 0.2 else 0.5)


def debris(m, T):
    """Ведмідь зносить усе, що стоїть на дорозі."""
    if not 67.5 < T < 71.4:
        return
    rng = np.random.default_rng(5)
    for t0, p, n in ((67.72, DESK + V(0, 0.1, -0.3), 26), (69.2, V(-1.0, D + 0.4, -4.8), 16)):
        a = T - t0
        if not 0 <= a < 1.8:
            continue
        for i in range(n):
            v = V(rng.uniform(-3, 3), rng.uniform(2, 6), rng.uniform(-1, 5))
            q = p + v * a - up * 4.8 * a * a
            R = rot(i + 5 * a) @ tilt(i * 2 + 6 * a)
            if q[1] < D + 0.05:
                continue
            if t0 < 68:
                kit.sheet(m, q + up * 3.6 * a * a * 0.8, R, 0.5, 0.7, 0.3, T, i)
            else:
                m.box(q, (0.09, rng.uniform(0.3, 0.8), 0.07), OLDWOOD, 0, R)


# --- Світло -------------------------------------------------------------------------------------------------
def cold(T):
    return float(np.mean([ease(t, t + 0.2, T) for t in OFF]))


def lights(m, T):
    P = [(p, c * (1 - 0.45 * cold(T) * (p[2] > WZ))) for p, c in th.LAMPS]
    for i, p in enumerate(HANG):
        g = glow(T, i)
        if g > 0.01:
            P.append((p - up * 0.65, np.array([1.02, 0.78, 0.54]) * g * 0.95))
    P.append((th.DESK_LAMP, np.array([1.5, 1.12, 0.76]) * (1.25 + 0.06 * sin(15 * T) * sin(9.1 * T))))
    q = m.eye + unit(scene.shots[0].spline(np.clip(T, 0, LENGTH))[3:6]) * 3.0
    d = np.array([np.linalg.norm(p - q) / (0.4 + c.max()) ** 0.5 for p, c in P])
    o = np.argsort(d)
    edge = d[o[12]] if len(o) > 12 else 1e9
    m.uniforms["lampP"] = [tuple(P[i][0]) for i in o[:12]]
    m.uniforms["lampC"] = [tuple(P[i][1] * float(sat((edge - d[i]) / (0.22 * edge)))) for i in o[:12]]
    m.uniforms["flicker"] = float(0.96 + 0.04 * sin(21 * T) * sin(13 * T))
    m.uniforms["cold"] = cold(T)
    m.uniforms["stir"] = float(track(T, [(0, 0.35), (2.8, 0.35), (3.1, 0.12), (7.5, 0.35), (13.8, 0.7), (21, 0.8), (23.4, 1.7), (32.6, 1.5), (33.3, 0.0), (43.4, 0.0), (43.6, 0.5), (54, 0.3)]))
    m.uniforms["loom"] = (0.0, D + 2.0 + 1.0 * float(ease(65.5, 66.6, T)), 1.3 + 0.9 * float(ease(65.5, 66.7, T)), float(ease(65.35, 65.9, T) * (1 - ease(67.5, 67.8, T))))
    # теплий відблиск рушія освітлює персонажів: де він стоїть і яка в нього сила
    warm = 1 - 0.80 * cold(T)
    if m.eye[2] < WZ - 0.4 or 54.2 < T < 67.4 or T > 74.8:
        p, k = th.DESK_LAMP + V(0, 0.1, 0), 0.17
    elif 26.1 < T < 28.7:
        p, k = V(1.6, 0.4, -7.0) if T < 27.1 else V(9.5, 1.6, -4), 0.10
    else:
        p, k = V(0.6, D + 4.6, -2.0), 0.09 * warm + 0.02
        if T < 13 and m.eye[2] > 1:
            p, k = V(0.8, D + 3.4, 0.4), 0.09
    m.uniforms["burst"], m.uniforms["flash"] = tuple(p), float(k * (0.97 + 0.03 * sin(17 * T)))
    m.uniforms["spill0"] = (*tuple(p), m.uniforms["flash"])


def animate(m, T):
    m.materials.extend([(s, faces(crowd_face(T, i))) for i, s in enumerate(STATIC)])
    front = m.eye[2] > WZ - 1.2 or curtain_open(T) > 0.1
    if front:
        lanterns(m, T)
        if not T > 71:
            neighbours(m, T)
        hamlet(m, T)
        ofelia(m, T)
        mother(m, T)
        uncle(m, T)
        sheets(m, T)
        missiles(m, T)
        trapdoor(m, T)
    boy(m, T)
    curtain(m, T)
    shakespeare(m, T, m.eye)
    beast(m, T)
    debris(m, T)
    if m.eye[1] > 9 or 44 < T:
        pass
    if T < 44 and m.eye[2] > WZ:
        m.air.snow(m.eye, T * 0.10, count=60, span=13)  # порох у світлі свічок
    if 25.98 < T < 27.0:
        m.air.powder(V(0, CELL + 0.2, -5.6), (T - 26.45) / 0.9, 1.4)
    if 32.3 < T < 33.4:
        m.air.powder(LAND, (T - 32.33) / 0.9, 0.9)
    for i, t in enumerate(OFF):  # димок від згаслого ґнота
        if t < T < t + 2.5:
            a = (T - t) / 2.5
            u = np.arange(9) / 9
            m.air.emit(HANG[i] - up * 0.3 + np.stack((0.10 * np.sin(5 * u + 3 * T), (0.2 + 1.3 * u) * min(1, 2 * a), 0.06 * np.cos(4 * u + T)), 1), 0.05 + 0.10 * u, 0.30 * (1 - a) * (1 - u), 3, u)
    if 67.6 < T < 68.6:
        m.air.powder(V(0, D + 0.4, -9.2), (T - 67.6) / 1.0, 1.7)
    lights(m, T)


from engine.characters.presets import face as faces  # noqa: E402

# --- Камера: один політ без склейок ---------------------------------------------------------------------------
KEYS = []


def look(t, eye, aim, fov, bank=0):
    KEYS.append((t, tuple(map(float, eye)), tuple(map(float, aim)), fov, bank))


def rel(t, ahead, side, h, aim_h=2.6, aim_ahead=0.0, fov=60, bank=0, aim_side=0.0):
    """Відносно хлопця, що біжить: ahead попереду нього, side праворуч."""
    o = boy_point(t)
    d = (boy_point(t + 0.06) - boy_point(t - 0.06)) * V(1, 0, 1)
    f = unit(d)
    s = V(f[2], 0, -f[0])
    look(t, o + f * ahead + s * side + up * h, o + f * aim_ahead + s * aim_side + up * aim_h, fov, bank)


y = D
# Очниця
look(-1.0, (0.0, y + 3.235, -1.70), (0.0, y + 3.25, -3.0), 50, 0)
look(0.0, (0.0, y + 3.235, -1.70), (0.0, y + 3.25, -3.0), 50, 0)
look(0.5, (0.0, y + 3.235, -1.62), (0.0, y + 3.25, -3.0), 49, 1)
look(1.0, (0.0, y + 3.24, -1.20), (0.0, y + 3.22, -3.0), 47, 3)
look(1.7, (0.10, y + 3.18, -0.42), (0.05, y + 2.98, -3.0), 46, 1)
look(2.45, (0.18, y + 3.10, 0.05), (0.05, y + 2.95, -3.0), 45, -1)
# У яму
look(2.78, (0.7, 4.75, 0.7), (1.6, 3.6, 0.2), 58, -8)
look(3.0, (1.5, 4.15, 1.7), (1.5, 3.2, 4.4), 60, -7)
look(3.3, (1.35, 3.45, 2.15), (1.05, 3.0, 4.5), 54, 2)
look(4.2, (1.0, 3.25, 2.35), (1.1, 3.0, 4.5), 48, 2)
look(4.95, (0.85, 3.2, 2.45), (1.1, 2.95, 4.5), 47, -1)
look(5.3, (0.45, 3.5, 2.3), (-1.2, 3.8, 1.6), 54, 5)
look(5.7, (0.35, 3.8, 1.6), (0.0, y + 2.9, -3.0), 48, 3)
look(6.5, (0.25, 4.15, 0.55), (0.0, y + 2.95, -3.0), 42, 0)
look(7.45, (0.12, 4.4, -0.25), (0.0, y + 3.0, -3.0), 38, 0)
# Спіраль до діри неба
look(7.75, (0.9, 5.2, 0.9), (1.6, 5.2, -3.5), 52, -5)
for i, u in enumerate(np.linspace(0, 1, 8)):
    a = 2.3 - 4.0 * u
    look(8.0 + 1.2 * u, ring(3.4 + 2.2 * sin(pi * u), a, 5.6 + 11.3 * u**1.15), ring(9.5, a + 2.35, 3.4 + 11.2 * u**1.3), 64, -9 + 3 * u)
look(9.40, (0.3, 21.5, 3.5), (-7.0, 9.0, -30), 62, -3)
look(9.85, (0.2, 22.6, 2.4), (-4.0, 8.0, -34), 60, 0)
look(10.25, (0.5, 18.0, 6.6), (0.6, 6.0, -5.5), 60, 3)
look(10.65, (1.1, 9.0, 9.2), (1.1, 2.6, 2.5), 58, 4)
look(11.0, (1.3, 4.7, 8.2), (1.15, 2.7, 3.0), 54, 1)
look(11.7, (1.35, 4.15, 5.6), (1.2, 2.8, 0.8), 52, -2)
look(12.35, (1.7, 4.0, 3.9), (1.2, 3.2, 0.0), 54, -3)
look(12.95, (2.35, 4.7, 2.3), (0.6, y + 2.6, -1.8), 55, 2)
# Спойлери по колу
look(13.4, (1.9, y + 3.35, 1.15), (-2.6, y + 2.75, -3.6), 48, 4)
look(13.95, (-0.1, y + 3.1, -0.95), (-3.3, y + 2.65, -4.0), 48, 3)
look(14.4, (-0.75, y + 3.0, -2.2), (-3.8, y + 2.6, -4.0), 46, 0)
look(14.80, (0.9, y + 3.1, -2.1), (3.1, y + 2.8, -4.7), 54, -7)
look(15.15, (1.35, y + 3.0, -2.75), (3.4, y + 2.8, -4.75), 49, -3)
look(15.50, (1.75, y + 2.95, -2.95), (3.4, y + 2.85, -4.7), 50, 3)
look(15.72, (2.15, y + 2.98, -2.35), (-0.65, y + 3.0, -3.0), 52, 5)
look(16.0, (2.05, y + 2.98, -2.55), (-0.4, y + 3.0, -2.63), 50, 3)
look(16.38, (1.0, y + 2.95, -3.9), (-1.75, y + 2.75, -6.3), 50, 2)
look(17.2, (0.05, y + 2.95, -4.35), (-1.75, y + 2.75, -6.5), 46, 0)
look(18.2, (-0.45, y + 2.95, -4.70), (-1.75, y + 2.82, -6.5), 41, 0)
look(19.6, (-0.62, y + 2.95, -4.88), (-1.75, y + 2.84, -6.5), 39, -1)
# Крізь аркуші
look(20.15, (0.1, y + 3.3, -4.3), (-0.8, y + 3.3, -6.6), 52, -5)
look(20.8, (1.7, y + 3.9, -2.0), (-0.4, y + 3.0, -5.2), 58, -7)
look(21.5, (0.9, y + 4.3, 0.6), (-0.1, y + 3.0, -4.6), 58, -2)
look(22.1, (-1.9, y + 4.0, -0.3), (0.8, y + 3.0, -3.8), 58, 7)
look(22.7, (-2.2, y + 3.7, -1.6), (0.9, y + 2.9, -1.7), 58, 8)
look(23.25, (-0.7, y + 3.5, -3.5), (0.9, y + 2.9, -0.4), 56, 3)
look(23.8, (0.45, y + 3.2, -4.6), (1.15, y + 2.8, 0.2), 54, -2)
look(24.42, (0.75, y + 3.0, -4.6), (1.2, y + 2.7, 0.0), 52, 0)
look(25.0, (0.6, y + 2.9, -4.75), (1.2, y + 2.3, -1.4), 54, 2)
look(25.35, (0.35, y + 2.7, -5.4), (1.15, y + 2.3, -1.8), 58, 0)
# Люк, підсцення, драбина
look(25.7, (0.0, y + 1.7, -5.75), (0.7, y + 2.5, -3.6), 66, -4)
look(25.95, (0.15, 0.9, -6.15), (0.25, y + 2.4, -5.0), 74, -4)
look(26.2, (0.3, -1.9, -7.7), (0.05, 0.4, -5.6), 72, 5)
look(26.5, (1.5, -1.8, -7.5), (0.2, -1.5, -5.5), 66, 4)
rel(26.85, 3.3, 0.3, 2.3, 2.5, 0.0, 62, -4)
rel(27.3, 3.3, -0.6, 2.5, 2.5, 0.0, 60, 3)
rel(27.7, 3.0, 0.35, 2.9, 2.6, 0.0, 60, -4)
for t_, r_, d_, b_ in ((28.05, 13.6, 1.2, 0), (28.4, 13.9, 1.9, 5), (28.75, 13.3, 1.5, 7)):
    look(t_, ring(r_, LADDER - 0.06, boy_point(t_)[1] + 3.2 + d_), boy_point(t_) + up * 2.9, 62, b_)
# Галерея: камера летить над ямою поруч із ним
gal = lambda t: float(np.arctan2(*(boy_point(t) - th.C)[[0, 2]]))
look(29.05, ring(9.6, gal(29.05) - 0.24, 7.7), ring(12.8, gal(29.05) - 0.135, 7.2), 64, 5)
look(29.45, ring(7.6, gal(29.45) - 0.20, 7.4), ring(12.8, gal(29.45) - 0.02, 7.5), 58, 1)
look(29.95, ring(7.1, gal(29.95) - 0.12, 7.2), ring(12.8, gal(29.95), 7.5), 56, -3)
look(30.45, ring(7.2, gal(30.45) + 0.05, 7.4), ring(12.7, gal(30.45), 7.5), 56, -5)
look(30.85, ring(7.0, A_JUMP + 0.42, 8.0), ring(11.8, A_JUMP, 8.4), 60, -6)
sw = lambda t: swing_at(t)[0]
look(31.2, sw(31.2) + V(-3.6, 2.3, -2.6), sw(31.2) + up * 2.7, 64, -3)
look(31.6, sw(31.6) + V(-3.4, 1.9, -3.1), sw(31.6) + up * 2.5, 64, 4)
look(32.0, (1.0, y + 3.3, -5.4), sw(32.0) + up * 2.4, 62, 5)
look(32.4, (0.55, y + 3.2, -7.0), (1.2, y + 2.6, -3.2), 58, 1)
look(32.95, (0.25, y + 3.12, -7.55), (0.35, y + 2.75, -3.8), 52, 0)
# Стоп. Скло
look(33.5, (0.18, y + 3.10, -7.60), (0.0, y + 2.85, -4.5), 48, 0)
look(34.6, (0.08, y + 3.20, -7.62), (-0.05, y + 2.85, -4.5), 45, 0)
look(35.7, (0.05, y + 3.55, -7.68), (0.12, y + 2.72, -4.5), 49, 0)
look(37.2, (0.02, y + 3.70, -7.72), (0.0, y + 2.65, -4.5), 50, 0)
look(38.4, (0.00, y + 3.62, -7.72), (-0.05, y + 2.68, -4.6), 50, 0)
look(39.8, (0.00, y + 3.60, -7.72), (0.0, y + 2.66, -4.7), 50, 0)
look(41.2, (0.00, y + 3.42, -7.66), (0.0, y + 2.78, -5.2), 49, 0)
look(42.3, (0.00, y + 3.20, -7.62), (0.0, y + 2.95, -5.4), 56, 0)
look(43.42, (0.00, y + 3.14, -7.60), (0.0, y + 2.95, -5.4), 57, 0)
look(43.62, (0.02, y + 3.20, -7.95), (0.0, y + 2.95, -5.4), 52, 3)
# Крізь завісу, над плечем автора
look(43.95, (0.08, y + 3.35, -9.5), (0.0, y + 3.0, -5.5), 60, -4)
look(44.4, (0.35, y + 3.75, -12.4), (0.0, y + 2.9, -8.6), 60, 2)
look(45.0, (0.75, y + 3.95, -15.6), (-0.35, y + 2.55, -12.4), 57, 3)
look(45.9, (0.80, y + 3.75, -15.2), (-0.35, y + 2.3, -12.6), 52, 1)
look(47.0, (0.62, y + 3.25, -13.95), (0.10, y + 1.76, -12.30), 45, -1)
look(48.0, (0.48, y + 3.02, -13.55), (0.14, y + 1.75, -12.28), 43, 0)
look(48.6, (1.45, y + 3.05, -13.35), (-0.2, y + 2.2, -13.0), 48, 4)
look(49.1, (1.75, y + 3.45, -12.25), (-0.5, y + 2.65, -13.4), 48, 2)
look(49.7, (1.35, y + 3.0, -11.40), (-0.5, y + 2.68, -13.55), 43, 0)
look(51.1, (0.90, y + 2.85, -11.45), (-0.5, y + 2.70, -13.55), 41, 0)
look(51.36, (1.15, y + 2.95, -11.6), (-1.6, y + 2.8, -11.7), 50, -4)
look(51.6, (0.95, y + 3.0, -11.90), (-0.12, y + 2.80, -9.65), 46, -2)
look(52.35, (0.80, y + 3.0, -11.75), (-0.12, y + 2.80, -9.65), 43, 0)
look(52.72, (0.95, y + 2.95, -11.65), (-1.4, y + 2.8, -11.8), 50, 4)
look(53.05, (0.90, y + 2.88, -11.45), (-0.5, y + 2.70, -13.55), 42, 1)
look(53.75, (0.72, y + 2.85, -11.55), (-0.5, y + 2.70, -13.55), 39, 0)
# За плечем: ліхтарики гаснуть
look(54.1, (1.05, y + 2.95, -12.9), (0.10, y + 1.85, -12.45), 48, -4)
look(54.45, (0.60, y + 3.02, -13.50), (0.14, y + 1.75, -12.22), 45, -2)
look(54.85, (0.62, y + 3.30, -14.2), (0.05, y + 2.1, -11.6), 48, 0)
look(55.5, (0.55, y + 3.55, -15.1), (0.0, y + 3.35, -8.5), 47, 1)
look(56.6, (0.55, y + 3.45, -14.5), (0.0, y + 3.25, -8.8), 43, 0)
look(57.9, (0.38, y + 3.35, -13.2), (0.0, y + 3.05, -9.6), 41, 0)
look(58.55, (0.62, y + 3.2, -12.6), (0.0, y + 2.95, -9.9), 43, -2)
look(58.95, (1.55, y + 2.95, -12.05), (-0.5, y + 2.70, -13.4), 46, -4)
look(59.55, (1.50, y + 2.95, -12.55), (-0.5, y + 2.62, -13.4), 43, 0)
look(60.05, (0.80, y + 3.10, -13.3), (0.0, y + 1.80, -12.65), 46, 2)
look(60.55, (0.42, y + 3.00, -13.62), (-0.10, y + 1.75, -12.72), 44, 0)
look(61.2, (0.38, y + 2.95, -13.62), (-0.16, y + 1.75, -12.74), 43, 0)
look(61.85, (0.52, y + 2.78, -13.42), (0.30, y + 1.75, -12.56), 44, -2)
look(63.8, (0.34, y + 2.74, -13.42), (0.02, y + 1.75, -12.58), 44, 0)
look(64.3, (0.46, y + 2.76, -13.48), (0.24, y + 1.75, -12.66), 44, -1)
look(65.15, (0.40, y + 2.80, -13.52), (0.02, y + 1.76, -12.70), 45, 0)
look(65.55, (0.55, y + 2.98, -13.45), (0.0, y + 2.25, -11.6), 48, 2)
# Макро пера
look(65.95, (0.55, y + 3.12, -12.75), (0.0, y + 3.05, -9.9), 48, 0)
look(66.42, (0.38, y + 3.08, -12.25), (0.0, y + 3.05, -9.9), 43, 0)
look(66.66, (0.75, y + 3.05, -11.7), (3.0, y + 3.2, -11.9), 56, 6)
look(66.88, (0.45, y + 2.80, -11.2), (0.75, y + 3.6, -15.2), 62, 4)
look(67.36, (0.35, y + 2.75, -10.6), (0.75, y + 3.5, -15.0), 63, 0)
# Погоня назад через сцену
rel(67.75, 3.0, -0.4, 2.7, 2.9, -1.0, 64, -5)
rel(68.15, 3.2, -0.5, 2.1, 2.9, -1.0, 66, 5)
rel(68.6, 3.3, 0.3, 1.8, 2.8, -1.0, 66, -5)
rel(69.05, 3.2, 0.6, 1.9, 2.8, -1.0, 66, -6)
look(69.5, (-0.4, y + 1.6, 1.0), (-1.7, y + 2.5, -3.6), 64, 4)
look(69.9, (0.25, 1.9, 3.1), (-0.7, y + 2.2, -2.2), 64, 2)
look(70.35, (0.35, 1.45, 3.4), (0.2, y + 2.9, -0.7), 66, 0)
look(70.75, (0.35, 1.35, 3.4), (0.3, y + 3.2, 0.2), 68, -2)
look(70.97, (0.35, 1.30, 3.4), (0.2, y + 2.6, -1.0), 66, -2)
# Камера клює вниз разом зі звуком
look(71.18, (0.42, 0.62, 3.3), (0.45, 0.35, -1.0), 62, 15)
look(71.42, (0.38, 0.75, 3.2), (0.3, 1.0, -2.5), 60, 9)
look(71.95, (0.15, 1.9, 2.4), (0.0, y + 2.4, -9.0), 52, 1)
look(72.8, (0.0, y + 2.7, -0.6), (0.0, y + 2.6, -11.0), 46, 0)
look(73.8, (0.0, y + 2.85, -5.4), (-0.5, y + 2.65, -13.0), 43, 0)
look(74.7, (0.0, y + 2.85, -9.0), (-0.5, y + 2.68, -13.5), 41, 0)
look(75.8, (-0.02, y + 2.82, -10.9), (-0.5, y + 2.70, -13.5), 40, 0)
look(77.2, (-0.05, y + 2.80, -11.45), (-0.5, y + 2.71, -13.5), 39, 0)
look(78.6, (-0.07, y + 2.79, -11.75), (-0.5, y + 2.71, -13.5), 38, 0)
look(81.0, (-0.07, y + 2.79, -11.8), (-0.5, y + 2.71, -13.5), 38, 0)

FAST = ((2.6, 3.4), (4.95, 5.8), (7.6, 9.6), (10.0, 11.1), (12.2, 13.5), (14.5, 16.6), (19.9, 23.4), (24.0, 24.7), (25.2, 33.0), (42.4, 45.1), (48.3, 49.4), (51.0, 51.7), (52.45, 53.1), (53.9, 55.3), (58.5, 59.2), (59.7, 60.5), (65.3, 66.0), (66.6, 71.7))
RUSH = ((2.65, 3.15), (8.0, 9.3), (10.2, 10.9), (25.6, 26.6), (28.0, 29.3), (31.0, 32.2), (43.5, 44.3), (51.1, 51.5), (52.55, 52.95), (66.65, 67.2), (67.3, 69.0), (70.95, 71.3))
# (від, до, м'якість): що ширший поворот, то м'якший погляд
WHIPS = ((2.0, 3.6, 0.18), (5.0, 5.7), (7.3, 9.7, 0.18), (10.0, 10.8), (14.4, 16.7, 0.17), (22.3, 23.4), (25.2, 29.4, 0.2), (30.7, 32.4),
         (43.5, 44.5), (48.1, 49.3, 0.17), (52.4, 53.1), (53.6, 54.8, 0.18), (58.6, 59.1), (59.7, 60.3), (65.3, 65.6), (65.9, 67.3, 0.18), (67.6, 70.2, 0.17), (70.9, 71.7))


class SoftTurn:
    """Точка зйомки рухається різко, а погляд повертається м'якше: ривки не смикають глядача."""

    def __init__(self, shot, sd):
        self.path = shot.spline
        t = np.arange(shot.keys[0][0], shot.keys[-1][0], 0.004)
        d = self.path(t)[:, 3:6]
        d /= np.linalg.norm(d, axis=1)[:, None]
        yaw, pitch = np.unwrap(np.arctan2(d[:, 0], d[:, 2])), np.arcsin(np.clip(d[:, 1], -1, 1))
        raw = np.column_stack((yaw, pitch))
        out = raw.copy()
        for a, b, *own in WHIPS:
            u = np.clip(np.minimum(t - a + 0.25, b + 0.25 - t) / 0.25, 0, 1)
            soft = gaussian_filter1d(raw, (own[0] if own else sd) / 0.004, axis=0, mode="nearest")
            out += (u**3 * (u * (6 * u - 15) + 10))[:, None] * (soft - out)
        self.gaze = CubicSpline(t, out)

    def __call__(self, t, nu=0):
        a = np.array(self.path(t, nu))
        if nu == 0:
            yaw, pitch = np.moveaxis(self.gaze(t), -1, 0)
            a[..., 3], a[..., 4], a[..., 5] = np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)
        return a


scene = Scene(
    length=LENGTH,
    shots=[Shot("take", 0, list(KEYS), sd=0.126, fast=FAST, rush=RUSH, light="grim", shadow=((0, 0, 0), 40), rim=0.8)],
    world=world,
    animate=animate,
    cast=(KH, HAM, OFE, SHA),
    shader=(HERE / "theatre.glsl").read_text(encoding="utf-8"),
)
scene.shots[0].spline = SoftTurn(scene.shots[0], 0.15)
