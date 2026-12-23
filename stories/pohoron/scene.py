"""«Власний похорон». Одна площа, один дубль. Усі часи T це секунди озвучки (voice.mp3)."""

from math import cos, pi, sin
from pathlib import Path

import numpy as np

from engine.animation import gesture, mood, steps
from engine.camera import Shot
from engine.characters import load, measure, pose
from engine.core import V, ease, lerp, normals, rot, tilt, unit, up
from engine.environments import bank, house, lantern, pine, terrain, tower
from engine.scene import Scene

T0 = 64.0  # тестовий фрагмент починається тут; для всього фільму буде 0
END = 81.5

CAST = Path(__file__).parent / "cast"
SEV, STR, PEL, ORE, YUK = (load(CAST / f"{n}.json") for n in ("severyn", "chuzhyi", "pelaheia", "orest", "yukhym"))

# --- Декорації ---------------------------------------------------------------
BIER = V(0.35, 1.0, -0.9)  # точка в труні, де лежать стегна
SLOPE = 0.3
R_BIER = tilt(SLOPE)  # узголів'я (-Z) вище, щоб глядач бачив обличчя
TOWER = V(-0.9, 10.1, -14.0)
CLOCK = TOWER + V(0, -2.61, 2.86)


def world(m):
    a = np.linspace(-60, 60, 120)
    terrain(m, a, a, lambda x, z: np.maximum(-z - 18, 0) * 0.1)
    tower(m, TOWER)
    m.ball(CLOCK - V(0, 0, 0.13), (1.75, 1.75, 0.2), 48, n=40)
    m.ball(CLOCK, (1.55, 1.55, 0.13), 46, n=40)
    for j in range(12):
        s, c = sin(j * pi / 6), cos(j * pi / 6)
        m.rod(CLOCK + V(1.14 * s, 1.14 * c, 0.1), CLOCK + V(1.36 * s, 1.36 * c, 0.07), 0.055 if j % 3 else 0.085, 35, 0, 6)
    house(m, V(-10.5, 0, -11), w=7, h=6, c=0.6)
    house(m, V(9.0, 0, -12), w=7, h=6.5, c=0.25)
    rng = np.random.default_rng(8)
    for i in range(40):
        pine(m, V(rng.uniform(-30, 30), -0.1, rng.uniform(-36, -21)), rng.uniform(6, 13), i)
    for x, z in ((-3.9, -3.0), (4.1, -3.4)):
        m.rod(V(x, 0, z), V(x, 3.0, z), 0.06, 35)
        lantern(m, V(x, 3.3, z))
        bank(m, V(x, 0, z), (0.7, 0.25, 0.6))
    coffin(m)


def coffin(m):
    def box(x, y, z, size, k=31, v=0.0):
        m.box(BIER + R_BIER @ V(x, y, z), size, k, v, R_BIER)

    box(0, -0.2, -0.2, (1.36, 0.1, 3.5))
    for d in (-1, 1):
        box(0.7 * d, 0.08, -0.2, (0.1, 0.6, 3.5))
        box(0.7 * d, 0.4, -0.2, (0.17, 0.08, 3.62), 48)
        box(0, 0.08, -0.2 + 1.75 * d, (1.5, 0.6, 0.1))
        box(0, 0.4, -0.2 + 1.75 * d, (1.58, 0.08, 0.17), 48)
    m.ball(BIER + R_BIER @ V(0, -0.06, -1.35), (0.56, 0.17, 0.36), 32, R=R_BIER, n=24, m=12)
    for z, k in ((-1.45, 1.0), (1.05, 0.36)):  # підставки
        p = BIER + R_BIER @ V(0, -0.25, z)
        for d in (-1, 1):
            m.rod(V(0.5 * d + p[0], 0, p[2] + 0.12), V(0.4 * d + p[0], p[1], p[2]), 0.07, 44)
        m.rod(p - V(0.6, 0.02, 0), p + V(0.6, -0.02, 0), 0.07, 44)


# --- Рух ---------------------------------------------------------------------
class Actor:
    """Стоїть і ходить за списком переходів (t0, t1, куди, кут наприкінці, кроків). Стопи не ковзають."""

    def __init__(self, spec, name, at, yaw, legs=()):
        self.spec, self.name = spec, name
        self.size = measure(spec).size
        self.home, self.yaw0, self.legs = V(*at), yaw, legs

    def place(self, T):
        """(тіло, кут, стопи, коливання)"""
        a, ya, base = self.home, self.yaw0, 0
        for t0, t1, dest, yb, n in self.legs:
            b = V(*dest)
            if T < t1:
                break
            a, ya, base = b, yb, base + 100
        else:
            t0 = t1 = None
        if t0 is None or T <= t0:
            b, yb, n, phase = a, ya, 1, 0.0
        else:
            phase = (n + 1) * (lerp(ease(t0, t1, T), (T - t0) / (t1 - t0), 0.55))
        d = b - a
        way = np.arctan2(d[0], d[2]) if n > 2 else lerp(ya, yb, 0.5)
        way = ya + (way - ya + pi) % (2 * pi) - pi

        def heading(j):
            return ya if j <= 0 else yb if j >= n else way

        def at(j, side):
            j = min(max(j, 0), n)
            return a + d * j / n + rot(heading(j)) @ V(0.194 * side * self.size, 0, 0.056 * side)

        feet = []
        for f in steps(phase, at, heading):
            pid = None if f[1] is None else base + min(max(f[1], -1), n + 1)
            feet.append((f[0], pid, *f[2:]))
        u = min(max((phase - 0.5) / n, 0), 1)
        yaw = np.mean([np.arctan2(f[2][0, 2], f[2][2, 2]) for f in feet])
        walking = 1.0 if 0 < u < 1 and np.linalg.norm(d) > 0.3 else 0.0
        return a + d * u, yaw, feet, walking * 0.05 * sin(phase * pi) ** 2

    def draw(self, m, T, **kw):
        o, yaw, feet, bob = self.place(T)
        hands = kw.pop("hands", None)
        if callable(hands):
            hands = hands(o, rot(yaw), self.size)
        return pose(m, T, self.spec, o, yaw=yaw, feet=feet, bob=bob, hands=hands, id=self.name, **kw)

    def prints(self, T):
        """Сліди, з яких нога вже зійшла."""
        out, a, ya = [], self.home, self.yaw0
        for t0, t1, dest, yb, n in self.legs:
            b, d = V(*dest), V(*dest) - a
            for j in range(0, n):
                if T > t0 + (t1 - t0) * min(1, (j + 1.7) / (n + 1)):
                    for side in (-1, 1) if j == 0 else ((-1,) if j % 2 == 0 else (1,)):
                        y = ya if j == 0 else yb
                        out.append((a + d * j / n + rot(y) @ V(0.2 * side * self.size, 0, 0.1), y))
            a, ya = b, yb
        return out


def star(m, o, yaw, r=0.17, k=35):
    a = yaw + np.arange(11) * pi / 5
    rad = r * np.where(np.arange(11) % 2, 0.42, 1.0)
    ring = np.stack((rad * np.sin(a), np.full(11, 0.014), rad * np.cos(a)), 1)
    q = np.stack((ring * V(0.02, 1, 0.02), ring)) + o
    m.add(q, k, n=np.broadcast_to(up, q.shape), closed=True)


def cuff(m, p, axis, r=0.125, tube=0.045):
    a, b = np.meshgrid(np.linspace(0, 2 * pi, 22), np.linspace(0, 2 * pi, 9))
    q = np.stack(((r + tube * np.cos(b)) * np.sin(a), tube * np.sin(b), (r + tube * np.cos(b)) * np.cos(a)), 2)
    x = unit(np.cross(axis, V(0.01, 0, 1)))
    B = np.column_stack((x, unit(axis), np.cross(x, unit(axis))))
    m.add(q @ B.T + p, 46, uv=q)


# --- Хто де ------------------------------------------------------------------
HERO = Actor(STR, "chuzhyi", (-1.35, 0, 2.3), 0.35, [(49.12, 50.4, (-1.45, 0, 1.15), 0.35, 3)])
PELA = Actor(PEL, "pelaheia", (1.85, 0, -0.35), -0.4)
OREST = Actor(ORE, "orest", (-2.1, 0, -1.9), 0.45, [(74.4, 77.0, (-2.4, 0, 0.6), 0.45, 4)])
YUKH = Actor(YUK, "yukhym", (1.75, 0, -2.3), -0.4)


def severyn(m, T):
    """Лежить, різко сідає на слові «сідає», показує на героя, наприкінці задоволений."""
    up_ = ease(70.35, 70.95, T)
    over = 0.16 * gesture(T, 70.8, 71.5)  # легкий перехльост уперед
    lean = lerp(-pi / 2 + SLOPE, 0.02, up_) + over
    hip = measure(SEV).hip
    o = BIER - V(0, hip, 0)
    feet = [(BIER + R_BIER @ V(0.19 * d, -0.1, 1.22), None, R_BIER @ tilt(-1.15)) for d in (-1, 1)]
    B = tilt(lean)
    b = measure(SEV)
    chest = [BIER + B @ V(0.13 * d, 0.36, 0.3) for d in (-1, 1)]
    rest = BIER + V(0.72, 0.44, 0.28)
    sh = BIER + B @ V(-0.2, b.shoulder, 0)
    o_h, _, _, _ = HERO.place(T)
    aim = sh + unit(o_h + V(0, 2.35, 0) - sh) * 1.02
    point = ease(70.95, 71.3, T) * (1 - ease(75.2, 76.0, T))
    wave = ease(78.7, 79.2, T)
    hello = sh + V(-0.42, 0.62, 0.35) + V(0.13 * sin(13 * T), 0, 0)
    right = lerp(lerp(chest[0], aim, point), hello, wave)
    if T > 75.2:
        right = lerp(lerp(aim, BIER + V(-0.72, 0.44, 0.28), ease(75.2, 76.0, T)), hello, wave)
    left = lerp(chest[1], rest, up_)
    face = mood(T, [(0, "neutral"), (70.5, "angry"), (75.6, "smug"), (78.8, "happy")], blinks=(72.2, 74.5, 77.4))
    if T < 70.6:
        face["blink"] = 1 - ease(70.42, 70.56, T)
    look = -0.5 * ease(70.9, 71.2, T) * (1 - ease(78.2, 78.8, T))
    pose(m, T, SEV, o, feet=feet, lean=lean, nod=lerp(-pi / 2 + SLOPE + 0.12, 0.0, up_) + over * 0.6, turn=look,
         hands=[right, left], expression=face, id="severyn")


def stranger(m, T):
    shock = ease(72.9, 73.2, T)
    caught = ease(77.3, 77.9, T)

    def hands(o, A, s):
        side = [o + A @ V(d * 0.62, 1.05, 0.2) for d in (-1, 1)]
        lift = [o + A @ V(d * 0.78, 1.95 + 0.03 * sin(17 * T + d), 0.55) for d in (-1, 1)]
        tied = [o + A @ V(d * 0.23, 1.83 + 0.03 * sin(9 * T), 0.72) for d in (-1, 1)]
        return [lerp(lerp(side[i], lift[i], shock), tied[i], caught) for i in (0, 1)]

    # Дивиться в труну, потім на годинник, на руку «мерця» і нарешті на нас.
    turn = lerp(1.25, 0.95, ease(70.4, 70.8, T))
    turn = lerp(turn, -0.05, ease(73.3, 73.9, T)) + 0.35 * gesture(T, 74.6, 76.4) - 0.3 * gesture(T, 76.2, 77.6)
    HERO.draw(m, T, turn=turn, nod=0.22 * (1 - ease(67.8, 68.3, T)), hands=hands, lean=-0.07 * shock * (1 - caught),
              expression=mood(T, [(0, "neutral"), (66.3, "surprised"), (70.5, "scared"), (72.9, "shock"), (77.6, "sad"), (79.5, "cry")],
                              blinks=(65.2, 69.4, 75.4, 78.4)))
    if caught > 0.85:
        o, yaw, _, _ = HERO.place(T)
        w = [p + rot(yaw) @ V(0, -0.05, -0.12) for p in hands(o, rot(yaw), 1)]
        fwd = rot(yaw) @ V(0, 0.45, 0.9)
        for p in w:
            cuff(m, p, fwd)
        for i in range(5):
            u = (i + 0.5) / 5
            m.ball(lerp(w[0], w[1], u) - up * (0.1 + 0.07 * sin(pi * u)), (0.05, 0.05, 0.05), 46, n=10, m=7)


def crowd(m, T):
    jump = ease(70.5, 70.8, T)
    turned = ease(73.0, 73.4, T)

    def gasp(k):  # руки до щік
        def f(o, A, s):
            return [lerp(o + A @ V(d * 0.55 * s, 1.1 * s, 0.15), o + A @ V(d * 0.42 * s, 2.0 * s, 0.5 * s), k) for d in (-1, 1)]
        return f

    PELA.draw(m, T, turn=lerp(-0.45, -0.75, turned) * ease(64, 65, T), hands=lambda o, A, s: [None, gasp(jump)(o, A, s)[1]],
              expression=mood(T, [(0, "sad"), (70.55, "shock"), (74.0, "angry"), (78.6, "surprised")], blinks=(66.4, 75.0)))

    def grab(side, t):
        def f(o, A, s):
            k = ease(t, t + 0.5, T)
            h, yaw, _, _ = HERO.place(T)
            shoulder = h + rot(yaw) @ V(side * 0.42, 1.92, 0.1)
            swing = 0.3 * sin(6.5 * T) * (1 if 74.4 < T < t else 0)
            rest = [o + A @ V(d * 0.45, 1.15 * s, 0.12 + d * swing) for d in (-1, 1)]
            i = 0 if side > 0 else 1  # рука, ближча до героя
            rest[i] = lerp(rest[i], shoulder, k)
            return rest
        return f

    OREST.draw(m, T, turn=lerp(0.35, 0.1, turned) + 0.15 * ease(77, 77.5, T), hands=grab(-1, 76.8),
               expression=mood(T, [(0, "sad"), (70.6, "scared"), (73.2, "surprised"), (74.4, "determined"), (78.2, "smug")], blinks=(68.8, 76.0)))
    YUKH.draw(m, T, turn=lerp(-0.4, -0.75, turned), hands=gasp(ease(73.1, 73.5, T)),
              expression=mood(T, [(0, "neutral"), (70.65, "surprised"), (73.3, "shock"), (77.0, "angry")], blinks=(67.4, 72.6)))


def clock_hands(m, T):
    left = 1 - ease(67.0, 68.75, T)  # хвилинна доходить до дванадцятої на слові «дванадцяту»
    tick = 0.02 * sin(40 * T) * gesture(T, 68.7, 69.3)
    for a, l, r in [(-2 * pi / 60 * 4 * left + tick, 1.18, 0.05), (-2 * pi / 720 * 4 * left, 0.76, 0.075)]:
        m.rod(CLOCK + V(0, 0, 0.17), CLOCK + V(l * sin(a), l * cos(a), 0.17), r, 35, 0, 8)
    m.ball(CLOCK + V(0, 0, 0.18), (0.13, 0.13, 0.08), 48)


def animate(m, t):
    T = t + T0
    clock_hands(m, T)
    severyn(m, T)
    stranger(m, T)
    crowd(m, T)
    for p, yaw in HERO.prints(T):
        star(m, p, yaw, 0.21, 46 if T > 52 else 35)
    m.air.snow(m.eye, t)


# --- Камера: один дубль ------------------------------------------------------
KEYS = [
    (63.0, (1.6, 3.0, 6.4), (-0.7, 1.7, 0.4), 46),
    (65.6, (1.5, 3.7, 4.2), (0.1, 1.5, -1.2), 46),
    (67.3, (1.25, 3.75, 3.5), (0.2, 1.65, -1.6), 46),  # обличчя в труні
    (68.9, (0.9, 2.7, 6.6), (-0.25, 3.5, -2.0), 52),  # годинник над труною
    (70.3, (0.8, 2.6, 5.9), (0.0, 2.6, -1.4), 50),
    (71.6, (0.75, 2.55, 6.0), (-0.45, 2.15, -0.3), 48),  # сів і показує
    (73.2, (0.5, 2.45, 6.3), (-0.72, 2.05, 0.4), 47),
    (75.4, (0.3, 2.4, 6.7), (-0.8, 2.0, 0.6), 47),
    (77.8, (0.1, 2.5, 7.3), (-0.8, 2.0, 0.4), 47),  # арешт
    (79.6, (0.05, 2.8, 9.0), (-0.4, 2.5, -0.2), 48),
    (81.6, (0.05, 3.1, 10.4), (-0.25, 2.95, -0.6), 50),  # площа, годинник, задоволений «мрець»
    (82.6, (0.05, 3.1, 10.5), (-0.25, 2.95, -0.6), 50),
]
take = Shot("square", 0, [(k[0] - T0, *k[1:]) for k in KEYS], light="night", shadow=((0, 0, -2), 17), sd=0.38)

CUES = [(68.0, "thump"), (68.0, "chime"), (69.35, "thump"), (69.35, "chime"), (70.4, "crack"), (71.1, "pass"), (73.15, "thump"),
        (77.8, "click"), (77.95, "click"), (78.8, "chime")]
CUES += [(74.5 + 0.5 * i, "step") for i in range(5)]

scene = Scene(length=END - T0, shots=[take], world=world, animate=animate, cast=(SEV, STR, PEL, ORE, YUK),
              cues=sorted((t - T0, c) for t, c in CUES if t >= T0), audio_start=T0)
