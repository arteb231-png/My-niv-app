"""«Ще п'ять хвилинок»: 37,7 с одним кадром. Останній кадр переходить у перший, тож фільм зациклений.
Час прив'язано до слів у words.json."""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import sets as S  # noqa: E402

from engine import props as P  # noqa: E402
from engine.animation import measure, mood, steps  # noqa: E402
from engine.camera import Shot  # noqa: E402
from engine.characters import pose  # noqa: E402
from engine.characters.presets import hero  # noqa: E402
from engine.core import V, ease, rot, tilt  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.effects.comic import _facing  # noqa: E402
from engine.lips import Lips  # noqa: E402
from engine.scene import Scene  # noqa: E402

L = 1131 / 30  # рівно 12 пі: похитування тіла на стику збігається
lips = Lips(__file__)

boy = hero.remix(
    "Хлопець",
    head={"hair": {"style": "short", "color": "#7a4522"}},
    face={"eyes": "oval", "brows": "brush", "blush": 0.5},
    clothes={"top": {"type": "hoodie", "color": "#f2b632"}, "bottom": {"type": "trousers", "color": "#4f7fc0"}, "shoes": {"type": "sneakers", "color": "#e0463a"}},
    accessories=[],
)
crew = hero.remix(
    "Оператор",
    head={"shape": "egg", "skin": "#f2cfae", "hair": {"style": "none"}},
    face={"eyes": "oval", "brows": "bushy", "extras": ["moustache-small"]},
    clothes={"top": {"type": "hoodie", "color": "#343846"}, "bottom": {"type": "trousers", "color": "#2a2d3a"}, "shoes": {"type": "sneakers", "color": "#454a5c"}},
    accessories=[{"type": "beanie", "color": "#2b2e3b"}, {"type": "headphones", "color": "#e0463a", "mic": True}],
)


def go(t, *keys):
    for (a, p), (b, q) in zip(keys, keys[1:]):
        if t < b:
            return p + (q - p) * ease(a, b, t) if t > a else p
    return keys[-1][1]


def bump(t, a, b, c, d):
    return ease(a, b, t) * (1 - ease(c, d, t))


def mix(a, b, w):
    return a + (b - a) * w


def lids(face, w):
    return face | {"blink": max(face.get("blink", 0), w)}


class Track:
    """Шлях по підлозі: точки (час, x, z), повороти (час, кут) і відрізки ходи (від, до, скільки кроків).
    Кожна ступня стоїть там, де було тіло в мить опори, тому ноги не ковзають."""

    def __init__(self, points, yaws, walks):
        self.p, self.y, self.w = points, yaws, walks
        self.t, self.f = [walks[0][0] - 9], [0]
        for a, b, n in walks:
            self.t += [a, b]
            self.f += [self.f[-1], self.f[-1] + n]

    def yaw(self, t):
        return go(t, *self.y)

    def at(self, t):
        ts = [q[0] for q in self.p]
        run = next(((a, b) for a, b, _ in self.w if a <= t <= b), None)
        near = np.array([t]) if run is None else t + np.linspace(-1, 1, 9) * min(0.16, t - run[0], run[1] - t)
        return V(np.mean(np.interp(near, ts, [q[1] for q in self.p])), 0, np.mean(np.interp(near, ts, [q[2] for q in self.p])))

    def phase(self, t):
        return float(np.interp(t, self.t, self.f))

    def spot(self, n, d):
        for i, (a, b, k) in enumerate(self.w):
            first = self.f[2 * i + 1]
            if n <= first:
                when = a
                break
            if n < first + k:
                when = b if n >= first + k - 1 else a + (n + 0.5 - first) / k * (b - a)
                break
        else:
            when = self.w[-1][1]
        return self.at(when) + rot(self.yaw(when)) @ V(0.18 * d, 0, 0), self.yaw(when)

    def feet(self, t):
        # На початку й наприкінці ходи обидві ступні стоять, тож у спокої нога не висить у повітрі.
        edge = min((abs(self.phase(t) - f) for f in self.f), default=1)
        return steps(self.phase(t), lambda n, d: self.spot(n, d)[0], heading=lambda n: self.spot(n, 1)[1], contact=1 - 0.25 * min(1, edge))

    def going(self, t):
        return min(1.0, abs(self.phase(t + 0.1) - self.phase(t - 0.1)) / 0.4)


# ---------- маршрути ----------
SIDE, STAND = (-2.35, 0.35), (2.0, 0.25)  # біля ліжка; перед мікрохвильовкою
UP, BACK = 5.05, 29.2  # вискакує з ліжка; влітає назад
BOY = Track(
    [(0, *SIDE), (6.6, *SIDE), (7.35, -0.35, 0.78), (8.15, 1.6, 0.55), (8.5, *STAND), (27.62, *STAND), (28.0, 1.0, 0.75), (28.45, -0.35, 0.75), (BACK, *SIDE), (L, *SIDE)],
    [(0, 0.0), (6.35, 0.0), (6.6, pi / 2), (8.3, pi / 2), (8.7, 1.05), (27.4, 1.05), (27.7, pi / 2), (28.9, pi / 2), (BACK, 0.35), (L, 0.35)],
    [(6.35, 8.7, 11), (27.4, BACK, 9)],
)
POST, SEAT = (-1.1, -1.95), (5.6, 0.85)  # за кнопкою; табурет праворуч від мікрохвильовки
OPER = Track(
    [(0, *POST), (12.75, *POST), (13.15, -0.95, -0.35), (13.5, -0.3, 0.75), (13.95, 1.1, 1.75), (14.75, 4.2, 1.45), (15.2, 5.25, 0.1), (18.3, 5.25, 0.1), (18.8, *SEAT), (28.35, *SEAT),
     (28.7, 4.9, 1.2), (29.2, 3.6, 1.5), (29.9, 0.9, 0.85), (30.25, -0.3, 0.72), (30.6, -0.8, -0.4), (31.0, *POST), (L, *POST)],
    [(0, -0.25), (12.75, -0.25), (13.0, 0.75), (13.4, pi / 2), (14.6, pi / 2), (15.1, -pi / 2 - 0.45 + 2 * pi), (18.3, -pi / 2 - 0.45 + 2 * pi), (18.8, 2 * pi - 0.3), (28.35, 2 * pi - 0.3), (28.6, 2 * pi - pi / 2), (30.4, 2 * pi - pi / 2), (30.75, 2 * pi - pi), (31.15, 2 * pi - 0.25), (L, 2 * pi - 0.25)],
    [(12.75, 15.2, 12), (18.3, 18.8, 3), (28.35, 31.15, 13)],
)


def carry(o, A, x, y, z):
    return o + A @ V(x, y, z)


SIZE = measure(boy)
CLOCK_TOP = S.CLOCK + V(-0.05, 1.42, 0.05)


# ---------- година на будильнику й за вікном ----------
def hour(t):
    return 7 + 2 * go(t, (0.45, 0.0), (4.45, 1.0), (27.5, 1.0), (30.0, 0.0))


def hands(t):
    """Стрілки: дванадцять зайвих обертів туди й назад, тож циферблат крутиться, мов вентилятор."""
    return hour(t) + 12 * go(t, (0.45, 0.0), (4.45, 1.0), (27.5, 1.0), (30.0, 0.0))


def ringing(t):
    return max(1 - ease(0.1, 0.2, t), bump(t, 34.5, 34.6, L + 5, L + 6))


# ---------- хлопець ----------
def in_bed(t):
    """1, коли лежить; 0, коли на підлозі."""
    return go(t, (UP, 1.0), (UP + 0.55, 0.0), (BACK, 0.0), (BACK + 0.6, 1.0))


def play_boy(m, t):
    u = t if t < L / 2 else t - L
    bed = in_bed(t)
    going, ph = BOY.going(t), BOY.phase(t)
    swing = cos(ph * pi) * going
    o, yaw = BOY.at(t), BOY.yaw(t)
    A = rot(yaw)
    fast = 1.0 if t > 27 or t < 9 else 0.0
    a, b = (carry(o, A, 0.45 * d, 1.2 + going * (0.45 * fast + 0.12 * swing**2), 0.12 + d * swing * 0.5) for d in (-1, 1))
    lean, nod, turn_, bob = 0.2 * going, 0.0, 0.0, 0.12 * sin(ph * pi) ** 2 * going
    face, hair, whiskers = {"neutral": 1.0}, 0.0, 0.0
    feet = BOY.feet(t)
    if bed > 0.001:  # ліжко й стрибок із нього та назад
        rise = go(t, (4.62, 0.0), (4.82, 1.0), (UP + 1, 1.0), (UP + 1.01, 0.0), (30.0, 0.0), (30.01, 0.0), (30.62, 0.0), (30.85, 0.55), (34.3, 0.55), (34.75, 0.2), (35.3, 0.2), (36.2, 0.0))
        lying, head_up = mix(-0.98, -0.1, rise), mix(-0.2, 0.05, rise)
        spot = S.BED + V(0, 0, -0.42)
        air = 1.35 * 4 * bed * (1 - bed)
        o = mix(o, V(spot[0], 0, spot[2]), bed) + V(0, 0, 0)
        yaw = yaw * (1 - bed)
        A = rot(yaw)
        hip = (1.38 - SIZE.hip) / SIZE.size
        breath = 0.012 * sin(2 * u)
        bob = hip * bed + air / SIZE.size
        lean = lying * bed + 0.25 * bump(t, UP + 0.5, UP + 0.6, UP + 0.7, UP + 0.95)
        nod = head_up * bed + breath
        flat = [V(S.BED[0] + 0.2 * d, 1.22, S.BED[2] + 1.35) for d in (-1, 1)]
        down = [V(SIDE[0], 0, SIDE[1]) + rot(BOY.yaw(t)) @ V(0.18 * d, 0, 0) for d in (-1, 1)]
        feet = [(mix(q, p, bed) + V(0, air * 0.8, 0), None, A) for p, q in zip(flat, down)]
        y0, walk_hands = 2.0 + 0.55 * rise, (a, b)
        a, b = V(-4.95, 1.72, -2.0), V(-3.72, 1.72, -1.95)
        a, b = mix(a, V(-5.0, y0, -1.6), rise), mix(b, V(-3.6, y0, -1.6), rise)
        # Ляпає по будильнику, у фіналі знову тягнеться до нього.
        reach = max(1 - ease(0.55, 0.95, t), ease(36.75, 37.35, t))
        slap = 0.42 * max(bump(u, -0.9, -0.35, -0.02, 0.1), 0.0) + 0.1 * abs(sin(22 * u)) * bump(u, 0.02, 0.05, 0.2, 0.3)
        b = mix(b, CLOCK_TOP + V(0, slap, 0), reach)
        five = bump(t, 35.3, 35.55, 36.6, 36.85)  # «п'ять»: розчепірена долоня
        b = mix(b, V(-3.35 + 0.06 * sin(9 * t), 3.0, -1.9), five)
        if t < UP + 1:
            face = mood(t, [(-9, "sad"), (0.75, "smile"), (4.55, "shock")])
            face = lids(face, 1 - bump(t, 4.5, 4.58, 99, 100))
            turn_ = 0.35 * bump(t, 4.62, 4.75, 5.0, 5.1) + 0.12 * (1 - ease(0.75, 1.2, t))
            up = ease(4.6, 4.78, t)
            a, b = (mix(h, V(o[0] + 0.95 * d, 3.35 + air, o[2] + 0.25), up) for h, d in ((a, -1), (b, 1)))
        else:
            joy = bump(t, 30.62, 30.85, 34.2, 34.6)
            wave = 0.12 * sin(13 * t) * bump(t, 30.62, 30.85, 31.5, 31.8)
            a, b = mix(a, V(-5.15, 3.15 + wave, -1.75), bump(t, 30.62, 30.85, 31.5, 32.0)), mix(b, V(-3.45, 3.15 - wave, -1.75), bump(t, 30.62, 30.85, 31.5, 32.0))
            a, b = mix(walk_hands[0] + V(0, 1.2 + air, 0), a, bed), mix(walk_hands[1] + V(0, 1.2 + air, 0), b, bed)
            nod -= 0.22 * bump(t, 31.4, 31.7, 34.0, 34.4)
            turn_ = 0.15 * joy + 0.55 * bump(t, 34.6, 34.8, 35.3, 35.6) + 0.12 * ease(35.3, 35.6, t)
            face = mood(t, [(0, "shock"), (30.6, "joy"), (31.5, "smile"), (34.6, "surprised"), (35.25, "smile"), (36.9, "sad")], blinks=(30.3, 32.6, 33.9))
            face = lids(face, max(0.45 * ease(35.2, 35.5, t), ease(36.55, 36.95, t)))
    elif t < 9:  # паніка: дев'ята!
        hop = bump(t, 5.4, 5.55, 6.2, 6.35)
        ha, hb = (carry(o, A, mix(0.95, 0.6, ease(5.6, 5.8, t)) * d, 3.35 + 0.1 * sin(24 * t + d) * ease(5.6, 5.8, t), 0.2) for d in (-1, 1))
        a, b = mix(a, ha, hop), mix(b, hb, hop)
        turn_ = 0.5 * sin(11 * t) * hop
        face = mood(t, [(0, "shock"), (6.4, "fear")])
        lean += 0.25 * (1 - ease(5.6, 5.85, t))
    elif t < 27.7:  # біля мікрохвильовки стоїть вічність
        rub = bump(t, 14.0, 14.3, 15.35, 15.6)
        a = mix(a, carry(o, A, -0.05 + 0.1 * sin(8 * t), 1.55, 0.5), rub)
        push = bump(t, 15.45, 15.75, 16.0, 16.3)
        b = mix(b, S.MICRO + V(-0.24 * 1.3 - 0.35, 0.62, 0.95), push)
        press_belly = bump(t, 16.7, 17.1, 22.8, 23.1)
        a, b = mix(a, carry(o, A, -0.42, 1.62, 0.45), press_belly * 0.6), mix(b, carry(o, A, 0.42, 1.62, 0.45), press_belly * 0.6)
        sag = go(t, (17.5, 0.0), (22.5, 1.0), (27.35, 1.0), (27.5, 0.0))
        nod = 0.12 + 0.2 * sag + 0.05 * sin(1.1 * t) * sag
        lean = 0.12 * sag
        turn_ = 0.25 - 0.62 * bump(t, 24.0, 24.3, 24.95, 25.2)
        whiskers = go(t, (23.2, 0.0), (24.35, 1.0), (27.6, 1.0), (28.3, 0.0))
        stroke = bump(t, 24.2, 24.45, 25.0, 25.3)
        a = mix(a, carry(o, A, 0.0, 1.95 - 0.3 * (0.5 + 0.5 * sin(9 * t)), 0.95), stroke)
        face = mood(t, [(0, "smile"), (17.3, "neutral"), (19.0, "sad"), (23.4, "surprised"), (24.4, "squint"), (25.2, "sad"), (27.1, "shock")], blinks=(14.8, 16.9, 18.4, 20.1, 21.9, 22.3, 24.9, 26.3))
        face = lids(face, 0.5 * bump(t, 19.2, 20.0, 23.1, 23.3) + 0.35 * bump(t, 25.6, 26.0, 27.3, 27.36))
        wide = bump(t, 27.36, 27.45, 28, 29)
        a, b = mix(a, carry(o, A, -0.9, 2.5, 0.3), wide), mix(b, carry(o, A, 0.9, 2.5, 0.3), wide)
    else:  # хвилини тягнуть його назад
        whiskers = go(t, (27.6, 1.0), (28.3, 0.0))
        a, b = carry(o, A, -0.7, 2.7 + 0.12 * sin(21 * t), 0.75), carry(o, A, 0.7, 2.7 - 0.12 * sin(21 * t), 0.75)
        lean = 0.42 * bump(t, 27.6, 27.9, 28.9, BACK)
        face = mood(t, [(0, "shock"), (28.5, "laugh")])
    # на стику руки й лице беруться з одних формул, бо u і t описують ту саму мить
    head, H = pose(m, u, boy, o, yaw, turn=turn_, nod=nod, lean=lean, bank=0.05 * swing, bob=bob, feet=feet, hands=[a, b], expression=lips(t, face, who="boy"), id="boy")
    S.beard(m, head, H, 0.62 * SIZE.size, whiskers, t)
    return head, H


# ---------- оператор ----------
JAR_HOME = V(-0.62, 0.0, -2.35)


def fill(t):
    return go(t, (0.75, 0.0), (4.4, 0.8), (8.7, 0.8), (11.3, 1.0), (15.55, 1.0), (16.2, 0.0))


def play_crew(m, t):
    u = t if t < L / 2 else t - L
    o, yaw = OPER.at(t), OPER.yaw(t)
    A = rot(yaw)
    going, ph = OPER.going(t), OPER.phase(t)
    swing = cos(ph * pi) * going
    a, b = (carry(o, A, 0.45 * d, 1.25 + 0.35 * going, 0.15 + d * swing * 0.45) for d in (-1, 1))
    lean, nod, turn_, bank = 0.14 * going, 0.0, 0.0, 0.05 * swing
    bob = 0.1 * sin(ph * pi) ** 2 * going
    face = {"neutral": 1.0}
    feet = OPER.feet(t)
    jar, R, lid = None, rot(yaw), 0.0
    toy = None
    if t < 12.75 or t >= 31.0:  # пост біля кнопки
        press = pressing(t)
        top = S.PEDAL + V(0.12, 0.55 - 0.1 * press, 0.05)
        hug = carry(o, A, -0.55, 1.35, 0.55)  # банка на згині руки
        hold = ease(31.0, 31.3, t) if t > 20 else 1.0
        jar = hug + V(0, 0.05 * abs(sin(16 * t)) * bump(t, 8.9, 9.1, 11.0, 11.2) + 0.02 * abs(sin(12 * t)) * bump(t, 0.9, 1.1, 4.3, 4.5), 0)
        a = jar + A @ V(-0.36, 0.42, 0.22)
        wind = carry(o, A, 0.7, 3.45 + 0.05 * sin(18 * t), 0.35)
        rest = carry(o, A, 0.62, 1.75, 0.6)
        b = rest
        if u < 5:
            b = mix(wind, top, ease(0.3, 0.42, u))
            b = mix(b, rest, ease(4.35, 4.7, u))
            b = mix(b, wind, 0.0)
        if t < 12.75:
            face = mood(t, [(-9, "joy"), (0.42, "laugh"), (4.6, "smug"), (6.6, "smile"), (8.9, "joy"), (11.75, "surprised"), (12.5, "determined")], blinks=(3.3, 5.6, 7.9, 10.4, 12.2))
            nod = 0.2 * bump(t, 0.3, 0.42, 4.2, 4.5) + 0.12 * bump(t, 9.0, 9.2, 11.0, 11.3)
            turn_ = go(t, (0, -0.45), (4.4, -0.45), (4.8, -0.15), (5.8, -0.15), (6.4, 0.3), (11.9, 0.3), (12.1, -0.25), (12.35, 0.75), (12.75, 0.4))
            wave = bump(t, 6.75, 6.95, 7.75, 7.95)
            b = mix(b, carry(o, A, 0.85 + 0.2 * sin(15 * t), 3.0, 0.45), wave)
            b = mix(b, carry(o, rot(yaw + turn_), 0.05, 2.58, 0.86), bump(t, 7.95, 8.15, 8.6, 8.8))  # «тс-с»
            b = mix(b, jar + A @ V(0.38, 0.5, 0.2), bump(t, 8.85, 9.05, 11.7, 11.85))
            b = mix(b, jar + V(0.05, 1.12 + lid_hop(t) - 1, 0.05), bump(t, 11.8, 11.95, 12.7, 13.0))
            lid = go(t, (4.5, 0.0), (4.51, 0.02), (4.75, 1.0)) if t < 11.7 else 1 + 0.32 * abs(sin(10 * t)) * bump(t, 11.7, 11.85, 12.6, 12.75)
        else:
            face = mood(t, [(0, "determined"), (31.1, "shock"), (32.2, "cry"), (34.7, "surprised"), (35.6, "smug"), (36.4, "joy")], blinks=(33.1, 34.3, 35.5))
            grief = bump(t, 31.35, 31.6, 34.4, 34.7)
            b = mix(b, carry(o, A, 0.42, 3.05 + 0.03 * sin(20 * t), 0.25), grief)
            turn_ = go(t, (31.0, 0.0), (31.3, 0.0), (32.3, 0.25), (34.5, 0.25), (34.8, -0.5), (L, -0.45))
            nod = 0.2 * grief + 0.12 * sin(5 * t) * grief
            b = mix(b, wind, ease(36.2, 36.8, t))
            if hold < 1:
                a = mix(carry(o, A, -0.45, 1.6, 0.6), a, hold)
    elif t < 15.2:  # навшпиньки з повною банкою
        jar = carry(o, A, 0.0, 1.5 + 0.1 * abs(sin(ph * pi)) + bob, 0.82)
        jar = mix(carry(o, A, -0.55, 1.35, 0.55), jar, ease(12.75, 13.05, t))
        a, b = mix(a, jar + A @ V(-0.4, 0.4, 0.12), 1.0), mix(b, jar + A @ V(0.4, 0.4, 0.12), 1.0)
        face = mood(t, [(0, "determined"), (14.2, "smug")])
        lid = 1.0
        turn_ = 0.0
    elif t < 18.8:  # перевертає банку в мікрохвильовку
        q = bump(t, 15.2, 15.5, 16.3, 16.6)
        lid = 1.0 if t < 15.25 else 0.0
        over = S.MICRO + V(0.75, 2.05, 0.15)
        jar = mix(carry(o, A, 0.0, 1.5, 0.82), over, q)
        R = rot(yaw) @ tilt(2.35 * q)
        a, b = jar + R @ V(-0.4, 0.4, 0.1), jar + R @ V(0.4, 0.4, 0.1)
        away = ease(17.2, 17.6, t)
        if away > 0:
            jar = mix(jar, V(4.55, 0.0, 0.9), away) + V(0, 0.3 * sin(pi * away), 0)
            a, b = mix(a, carry(o, A, -0.45, 1.25, 0.2), away), mix(b, carry(o, A, 0.45, 1.25, 0.2), away)
            dust = bump(t, 17.45, 17.6, 18.2, 18.35)
            a, b = (mix(h, carry(o, A, 0.12 * d + 0.08 * sin(14 * t + d), 1.95, 0.6), dust) for h, d in ((a, -1), (b, 1)))
            R = rot(0.3)
        lean += 0.12 * q
        face = mood(t, [(0, "smug"), (15.5, "joy"), (17.5, "smug")], blinks=(16.9, 18.8))
        turn_ = 0.35 * ease(17.6, 17.9, t)
    elif t < 28.35:  # в'яже
        jar, R = V(4.55, 0.0, 0.9), rot(0.3)
        face = mood(t, [(0, "smug"), (20.2, "smile"), (24.6, "surprised"), (25.4, "smile"), (27.4, "shock")], blinks=(20.9, 22.4, 23.7, 26.2))
        w = 0.07 * sin(14 * t)
        a, b = carry(o, A, -0.3, 1.72 + w, 0.78), carry(o, A, 0.3, 1.72 - w, 0.78)
        nod = 0.22 - 0.2 * bump(t, 24.4, 24.7, 25.3, 25.6)
        turn_ = -0.5 * bump(t, 24.4, 24.7, 25.3, 25.6) - 0.5 * ease(27.4, 27.6, t)
        down = go(t, (18.8, 0.0), (19.1, 1.0), (27.6, 1.0), (27.85, 0.0))
        bob = (0.92 + 0.17 * SIZE.width - SIZE.hip) / SIZE.size * down
        spot = V(SEAT[0], 0, SEAT[1])
        feet = [(spot + A @ V(0.2 * d, 0, 0.75 * ease(18.8, 19.1, t) * (1 - ease(27.6, 27.95, t))), 1 if 19.15 < t < 27.55 or t > 28.0 or t < 18.75 else None, A) for d in (-1, 1)]
        if t > 27.5:
            q = ease(27.5, 27.8, t)
            a, b = mix(a, carry(o, A, -0.75, 3.2, 0.2), q), mix(b, carry(o, A, 0.75, 3.2, 0.2), q)
        grown = 0.3 + go(t, (19.2, 0.0), (21.2, 1.0), (23.0, 2.6), (27.3, 5.0)) if t > 19.1 else 0.0
        if 19.1 < t < 27.75:
            toy = lambda: S.knitting(m, a, b, grown * ease(19.1, 19.4, t) * (1 - ease(27.5, 27.75, t)) + 0.35, t)  # noqa: E731
    else:  # біжить ловити хвилини порожньою банкою
        q = ease(28.35, 28.6, t)
        jar = mix(V(4.55, 0.0, 0.9), carry(o, A, 0.0, 2.1 + 0.25 * sin(7 * t), 0.95), q)
        R = rot(yaw) @ tilt(0.7 * q)
        if t > 30.7:
            h = ease(30.7, 31.0, t)
            jar, R = mix(jar, carry(o, A, -0.55, 1.35, 0.55), h), rot(yaw) @ tilt(0.7 * (1 - h))
        a, b = mix(a, jar + R @ V(-0.4, 0.4, 0.1), q), mix(b, jar + R @ V(0.4, 0.4, 0.1), q)
        face = mood(t, [(0, "shock"), (28.7, "fear")])
    head, H = pose(m, u, crew, o, yaw, turn=turn_, nod=nod, lean=lean, bank=bank, bob=bob, feet=feet, hands=[a, b], expression=face, id="crew")
    if toy:
        toy()
    if jar is not None:
        S.time_jar(m, jar, R, 0.92, fill(t), lid, t if 0.7 < t < 12.8 else 0.0)
    return head


def lid_hop(t):
    return 1 + 0.32 * abs(sin(10 * t)) * bump(t, 11.7, 11.85, 12.6, 12.75)


def pressing(t):
    u = t if t < L / 2 else t - L
    return ease(0.38, 0.44, u) * (1 - ease(4.4, 4.6, u)) if u > 0 else 0.0


# ---------- потоки хвилин ----------
def stream(m, t, a, b, n, path, life=0.9, s=1.0, seed=1):
    """n хвилин вилітають рівномірно від a до b; path(u, r) дає місце, u від 0 до 1."""
    r = np.random.default_rng(seed)
    for i in range(n):
        q = r.uniform(-1, 1, 3)
        u = (t - a - (b - a) * i / n) / life
        if 0 < u < 1:
            g = min(1, 7 * u, 7 * (1 - u))
            S.minute(m, path(u, q), rot(9 * u + 3 * q[0]) @ tilt(5 * u * q[1]), s * (0.85 + 0.3 * abs(q[2])) * g + 1e-3)


def minutes(m, t):
    if 0.4 < t < 5.6:  # з будильника в банку
        src = S.CLOCK + V(0, 0.75, 0.25)
        dst = carry(V(POST[0], 0, POST[1]), rot(-0.25), -0.55, 2.35, 0.55)
        stream(m, t, 0.45, 4.3, 44, lambda u, q: mix(src, dst, u) + V(0.25 * q[0] * sin(pi * u), 4 * u * (1 - u) * (1.05 + 0.4 * q[1]), 0.5 * abs(q[2]) * sin(pi * u)), life=0.8, seed=2)
    if 11.7 < t < 13.4:  # лізуть з-під кришки
        o, A = OPER.at(t), rot(OPER.yaw(t))
        src = carry(o, A, -0.4, 2.3, 0.6)
        stream(m, t, 11.8, 12.6, 9, lambda u, q: src + V(0.9 * q[0] * u, 1.5 * u - 2.6 * u * u + 0.1, 0.4 + 0.6 * abs(q[2]) * u), life=0.75, seed=5)
    if 15.3 < t < 17.2:  # у мікрохвильовку
        src, dst = S.MICRO + V(0.35, 2.25, 0.3), S.MICRO + V(0.0, 1.05, 0.1)
        stream(m, t, 15.5, 16.25, 26, lambda u, q: mix(src, dst, u**1.4) + V(0.35 * q[0], 0.1 * q[1], 0.3 * q[2]), life=0.42, seed=7)
    if 27.35 < t < 30.6:  # «Дзень!»: вихор назад до будильника
        src, dst = S.MICRO + V(-0.35, 0.6, 0.7), S.CLOCK + V(0, 0.75, 0.3)

        def back(u, q):
            w = u * 1.0
            mid = V(0.3, 2.5, 1.5)
            p = (1 - w) ** 2 * src + 2 * w * (1 - w) * mid + w * w * dst
            e = sin(pi * u) ** 0.7
            return p + e * V(0.7 * q[0], 0.95 * cos(9 * u + 4 * q[1]) + 0.3, 0.6 * sin(9 * u + 4 * q[1]) + 0.3)

        stream(m, t, 27.38, 29.2, 74, back, life=1.35, s=1.15, seed=9)


# ---------- думка над ліжком ----------
def cloud(m, t, head):
    grow = go(t, (31.15, 0.0), (31.4, 1.08), (31.55, 1.0), (34.45, 1.0), (34.65, 0.0))
    if grow < 0.02:
        return
    c = V(-3.45, 4.35, -1.1)
    k = S.flat.thought(m, c + V(0, 0.05 * sin(1.7 * t), 0), _facing(m, c), grow * 0.92, t, tail=head + V(0.1, 0.5, 0.1), screen="#fff3d6")
    S.morning_plan(k, t, [ease(a, a + 0.55, t) for a in (31.4, 32.25, 33.05)])


# ---------- фільм ----------
def animate(m, t):
    t = min(max(t, 0.0), L)
    u = t if t < L / 2 else t - L
    S.sky(m, hour(t), 0.0 if hour(t) in (7, 9) else 1.0, 0.0)
    S.clock(m, hands(t), ringing(t), t if t < L / 2 else t - L)
    S.pillows(m)
    kick = bump(t, 4.75, 5.0, 5.35, 5.75) + 0.8 * bump(t, 29.35, 29.55, 29.7, 30.0)
    S.quilt(m, in_bed(t) ** 2, kick, u)
    press = pressing(t)
    S.pedal(m, press, press)
    head, H = play_boy(m, t)
    boss = play_crew(m, t)
    # Мікрохвильовка: старт о 15,9; одна секунда триває десять.
    on = t > 15.9 and t < 27.4
    ding = bump(t, 27.36, 27.42, 27.9, 28.4)
    door = go(t, (13.9, 0.75), (14.2, 0.75), (14.55, 0.0), (27.38, 0.0), (27.5, 1.0), (30.2, 1.0), (31.5, 0.75))
    text = "0:30" if t < 25.75 else "0:29" if t < 27.38 else "0:00" if t < 31.5 else "0:30"
    S.microwave(m, text, lit=1.0 if on or 27.3 < t < 29.5 else 0.0, door=door, turn=0.5 + 0.09 * max(0.0, min(t, 27.4) - 15.9), ice=ease(23.5, 25.3, t) * (1 - ease(27.4, 27.6, t)), bird=ease(24.9, 25.3, t) * (1 - ease(27.35, 27.45, t)),
                t=t, shake=bump(t, 16.0, 16.1, 16.3, 16.5) + bump(t, 27.1, 27.3, 27.8, 28.0), blink=not (on and 16.6 < t < 25.7 and (t * 0.8) % 1 > 0.88))
    S.web(m, ease(17.6, 19.4, t) * (1 - ease(27.4, 27.6, t)), t)
    S.snail(m, go(t, (15.9, 0.0), (27.3, 1.0)) if 16.6 < t < 27.42 else None, t)
    P.stool(m, V(SEAT[0], 0, SEAT[1]), colour=S.TEAL, h=0.92)
    if 17.0 < t < 28.3:
        S.yarn(m, V(6.35, 0.27, 1.5), min(t, 27.4) * 0.8)
    minutes(m, t)
    cloud(m, t, head)
    EFFECTS["bang"].draw(m, S.PEDAL + V(0.1, -0.85, 0.6), t - 0.4, text="БАМ!", s=0.6, life=0.8)
    if 1.2 < t < 4.5:
        EFFECTS["snore"].draw(m, head + V(-0.1, 0.35, 0.3), t - 1.2, s=0.8 * bump(t, 1.2, 1.5, 4.2, 4.5) + 1e-3)
    EFFECTS["exclaim"].draw(m, head + V(0, 0.15, 0), t - 4.65)
    EFFECTS["question"].draw(m, boss + V(0, 0.15, 0), t - 13.05)
    EFFECTS["shockwave"].draw(m, S.MICRO + V(-0.3, 0.6, 0.7), t - 27.4, s=0.9)
    EFFECTS["dust"].draw(m, V(SIDE[0], 0.1, SIDE[1]), t - (UP + 0.55), s=0.9)
    EFFECTS["dust"].draw(m, S.BED + V(0, 1.2, 0.4), t - 29.8, s=0.9)
    return head


tail = [(35.1, (-2.6, 3.15, 7.2), (-2.72, 2.6, -2.2), 46), (36.2, (-2.55, 3.1, 7.0), (-2.68, 2.5, -2.2), 46), (L, (-2.38, 3.05, 7.3), (-2.42, 2.4, -1.9), 48)]
keys = [(a - L, *q) for a, *q in tail] + [
    (1.6, (-2.4, 3.05, 7.0), (-2.45, 2.45, -2.0), 48), (3.6, (-2.7, 3.1, 6.0), (-2.75, 2.6, -2.3), 47), (4.7, (-3.0, 3.0, 6.0), (-3.2, 2.55, -2.2), 47), (5.7, (-2.5, 2.95, 7.6), (-2.6, 2.5, -1.0), 48), (6.4, (-2.0, 2.8, 7.4), (-1.95, 2.3, -1.0), 47),
    (7.3, (-1.3, 2.9, 5.4), (-1.35, 2.55, -1.8), 45), (8.6, (-1.35, 2.9, 4.5), (-1.35, 2.65, -1.9), 44), (10.2, (-1.4, 2.75, 4.5), (-1.4, 2.4, -1.8), 44), (12.2, (-1.2, 2.8, 5.0), (-1.25, 2.5, -1.7), 45), (13.3, (0.2, 2.8, 8.8), (-0.2, 2.25, 0.1), 48),
    (14.5, (2.8, 2.8, 9.8), (2.9, 2.25, 0.0), 48), (15.6, (3.7, 3.0, 8.4), (3.75, 2.45, -0.5), 48), (16.9, (3.35, 2.9, 7.7), (3.35, 2.35, -0.6), 47), (18.2, (3.7, 2.9, 9.4), (3.7, 2.3, -0.3), 48), (19.5, (3.85, 2.85, 9.4), (3.85, 2.25, -0.3), 48),
    (21.0, (4.75, 2.7, 7.7), (4.85, 1.85, -0.2), 47), (22.7, (4.2, 2.8, 8.3), (4.25, 1.9, -0.3), 47), (24.0, (2.6, 2.75, 6.4), (2.55, 2.25, -0.2), 46), (24.9, (2.7, 2.7, 6.0), (2.75, 2.25, -0.3), 45), (25.8, (3.75, 2.6, 4.3), (3.72, 2.1, -0.8), 43), (26.7, (3.65, 2.65, 4.6), (3.6, 2.15, -0.8), 44),
    (27.6, (3.0, 2.8, 8.0), (2.9, 2.3, -0.3), 48), (28.5, (0.6, 2.9, 9.8), (0.3, 2.4, 0.2), 49), (29.4, (-2.0, 3.0, 9.0), (-2.4, 2.45, -0.8), 48), (30.5, (-2.6, 3.15, 7.3), (-2.8, 2.7, -2.0), 47), (31.7, (-2.6, 3.4, 7.7), (-2.68, 3.1, -1.8), 48), (33.8, (-2.6, 3.4, 7.4), (-2.68, 3.05, -1.9), 48),
] + tail + [(a + L, *q) for a, *q in [(1.6, (-2.4, 3.05, 7.0), (-2.45, 2.45, -2.0), 48)]]

shots = [Shot("take", 0, keys, light="indoor", shadow=("follow", 15), sd=0.24)]
scene = Scene(L, shots, S.world, animate, cast=(boy, crew), cues=(), music=0)
