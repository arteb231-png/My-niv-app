"""«Забув, навіщо прийшов»: 39,3 с одним кадром. Останній кадр переходить у перший, тож фільм зациклений.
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
from engine.characters.presets import hero, wife  # noqa: E402
from engine.core import V, ease, roll, rot, tilt  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.effects.comic import _facing  # noqa: E402
from engine.kit import CLOTH, GLOW, Kit  # noqa: E402
from engine.lips import Lips  # noqa: E402
from engine.scene import Scene  # noqa: E402

L = 1178 / 30  # 25 чвертей періоду похитування: тіло на стику теж збігається
lips = Lips(__file__)

boy = hero.remix(
    "Хлопець",
    head={"hair": {"style": "short", "color": "#7a4522"}},
    face={"eyes": "oval", "brows": "brush", "blush": 0.5},
    clothes={"top": {"type": "hoodie", "color": "#f2b632"}, "bottom": {"type": "trousers", "color": "#4f7fc0"}, "shoes": {"type": "sneakers", "color": "#e0463a"}},
    accessories=[],
)
kid = boy.remix("Малий", clothes={"top": {"type": "tee", "color": "#f2b632"}}, accessories=[{"type": "backpack", "color": "#d23a2e"}])
miss = wife.remix("Учителька", head={"hair": {"style": "bun", "color": "#4a2f22"}}, clothes={"top": {"type": "jacket", "color": "#2f8f8a", "shirt": "#fffaf0"}, "bottom": {"type": "skirt", "color": "#7a3f6a"}}, accessories=[{"type": "glasses"}])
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
        i = int(np.clip(np.searchsorted(ts, t) - 1, 0, len(ts) - 2))
        run = next(((a, b) for a, b, _ in self.w if a <= t <= b), None)
        if run is None:
            return V(np.interp(t, ts, [q[1] for q in self.p]), 0, np.interp(t, ts, [q[2] for q in self.p]))
        # У межах відрізка швидкість стала, а згини шляху згладжені.
        near = np.clip(t + np.linspace(-0.16, 0.16, 9), *run)
        return V(np.mean(np.interp(near, ts, [q[1] for q in self.p])), 0, np.mean(np.interp(near, ts, [q[2] for q in self.p])))

    def phase(self, t):
        return float(np.interp(t, self.t, self.f))

    def spot(self, n, d):
        for i, (a, b, k) in enumerate(self.w):
            first = self.f[2 * i + 1]
            if n < first:
                when = a
                break
            if n < first + k:
                when = b if n >= first + k - 1 else a + (n + 0.5 - first) / k * (b - a)
                break
        else:
            when = self.w[-1][1]
        return self.at(when) + rot(self.yaw(when)) @ V(0.18 * d, 0, 0), self.yaw(when)

    def feet(self, t):
        return steps(self.phase(t), lambda n, d: self.spot(n, d)[0], heading=lambda n: self.spot(n, 1)[1], contact=0.75)

    def going(self, t):
        return min(1.0, abs(self.phase(t + 0.1) - self.phase(t - 0.1)) / 0.4)


# ---------- маршрути (час біля нуля повторює час біля L) ----------
def loop(keys, after):
    """Додає на початок хвіст циклу: усе, що було після `after`, зсунуте на L назад."""
    return [(k[0] - L, *k[1:]) for k in keys if k[0] >= after] + [k for k in keys if k[0] < after or k[0] <= L + 2]


RUN, STOP = 37.95, L + 0.62
HOME, OPS = (3.15, 1.0), (1.02, -0.15)
bp = [(RUN - 0.1, -2.3, -0.2), (RUN + 0.75, -0.25, 0.75), (STOP, *HOME)]
by = [(RUN - 0.3, pi / 2), (STOP, pi / 2), (STOP + 0.45, 0.22)]
bw = [(RUN, STOP, 8), (STOP, STOP + 0.45, 2)]
BOY = Track(
    [(a - L, *q) for a, *q in bp] + [(26.6, *HOME), (27.35, 4.9, 0.0), (29.95, 4.9, 0.0), (30.6, 3.0, 0.7), (31.55, 0.2, 0.75), (32.75, -2.45, -0.45)] + [(37.6, -2.45, -0.45)] + bp,
    [(a - L, q) for a, q in by] + [(8.75, 0.22), (9.15, -0.85), (11.3, -0.85), (11.65, 0.22), (26.35, 0.22), (26.65, 1.3), (27.35, 1.2), (29.6, 1.2), (30.05, -pi / 2), (32.4, -pi / 2 - 0.25), (32.85, -1.5 * pi), (RUN - 0.31, -1.5 * pi)] + [(a, q - 2 * pi) for a, q in by],
    [(a - L, b - L, n) for a, b, n in bw] + [(8.75, 9.15, 2), (11.3, 11.65, 2), (26.35, 27.35, 4), (29.6, 32.85, 12)] + bw,
)
OGO = 38.3
op = [(OGO, -1.3, -1.7), (OGO + 0.55, -0.75, 0.5), (L + 0.1, 0.25, 0.7), (L + 0.72, *OPS)]
oy = [(OGO, 0.0), (OGO + 0.2, 0.3), (OGO + 0.6, pi / 2), (L + 0.5, pi / 2), (L + 0.75, 0.75)]
ow = [(OGO, L + 0.72, 8)]
OPER = Track(
    [(a - L, *q) for a, *q in op] + [(26.3, *OPS), (27.1, 3.4, -1.9), (28.35, 6.9, -1.75), (30.45, 6.9, -1.75), (31.4, 3.6, -1.85), (31.9, 2.0, 0.45), (32.5, -0.3, 0.72), (33.3, -1.3, -1.7)] + op,
    [(a - L, q) for a, q in oy] + [(11.9, 0.75), (12.2, 0.35), (26.3, 0.35), (26.6, pi / 2), (28.1, pi / 2), (28.4, -0.25), (30.4, -0.25), (30.65, -pi / 2), (32.7, -pi / 2), (33.1, -0.5), (33.5, 0.0)] + oy,
    [(a - L, b - L, n) for a, b, n in ow] + [(11.9, 12.2, 2), (26.3, 28.4, 8), (30.4, 33.4, 12)] + ow,
)


def carry(o, A, x, y, z):
    return o + A @ V(x, y, z)


def mix(a, b, w):
    return a + (b - a) * w


def lids(face, w):
    """Заплющені очі поверх кліпання з mood."""
    return face | {"blink": max(face.get("blink", 0), w)}


def cheer(o, A, t):
    """«Зарядка!»: далека від камери рука з пальцем угорі, ближня радісно махає біля пояса, лице відкрите."""
    return carry(o, A, -0.75, 1.95 + 0.14 * sin(20 * t), 0.75), carry(o, A, 0.6, 3.45 + 0.1 * sin(20 * t + 1), 0.55)


# ---------- хлопець ----------
def play_boy(m, t):
    u = t if t < RUN - 0.4 else t - L  # біг у кінці і на початку це один рух
    going = BOY.going(t)
    ph = BOY.phase(t)
    swing = cos(ph * pi) * going
    o, yaw = BOY.at(t), BOY.yaw(t)
    if 32.85 <= t < 37.4:  # руки рахуються від тіла, що сидить на ліжку
        o = mix(o, V(-3.22, 0, -0.45), go(t, (32.85, 0.0), (33.2, 1.0), (37.05, 1.0), (37.35, 0.0)))
    A = rot(yaw)
    fast = 1.0 if u < 0.7 else 0.0
    zapped = ease(0.5, 0.62, u)
    # Руки: хода.
    a, b = (carry(o, A, 0.45 * d, 1.2 + going * (0.45 * fast + 0.12 * swing**2), 0.12 + d * swing * 0.5) for d in (-1, 1))
    lean, nod, bob, turn_ = (0.05 + 0.16 * fast) * going, 0.0, (0.07 + 0.07 * fast) * sin(ph * pi) ** 2 * going, 0.0
    face = {"neutral": 1.0}
    if u < 1.3:  # «знаю!»: палець угору, тоді скид
        b = mix(b, carry(o, A, 0.6, 3.45 + 0.08 * sin(20 * u), 0.55), 1 - ease(0.8, 1.9, u))
        lean -= 0.28 * bump(u, 0.5, 0.62, 0.72, 1.0)
        glad = 1 - ease(-1.4, -1.15, u)
        ha, hb = cheer(o, A, t)
        a, b = mix(a, ha, glad), mix(b, hb, glad)
        turn_ = -0.75 * (1 - ease(-1.35, -1.05, u))
        face = mood(u, [(-9, "joy"), (0.56, "shock"), (1.0, "neutral")], blinks=(1.35,))
        face["sad"] = 0.4 * ease(1.0, 1.3, u)
    elif t < 8.7:  # порожній погляд
        b = mix(b, carry(o, A, 0.6, 3.45 + 0.08 * sin(20 * u), 0.55), 1 - ease(0.8, 1.9, u))
        face = mood(t, [(0, "neutral")], blinks=(1.35, 1.75, 3.1, 4.6, 5.9, 6.2, 7.7))
        face["sad"] = 0.4
        face["gazeX"] = 0.75 * sin(2 * pi * 0.55 * t) * bump(t, 5.6, 5.9, 8.0, 8.3)
        face["mouthOpen"] = 0.4 * bump(t, 1.4, 1.8, 8.2, 8.5)
        turn_, nod = 0.1 * sin(0.9 * t), -0.1 * bump(t, 5.5, 5.8, 8.2, 8.5)
        scratch = bump(t, 3.7, 4.0, 5.2, 5.5)
        a = mix(a, carry(o, A, -0.45 + 0.05 * sin(18 * t), 3.05, 0.2), scratch)
    elif t < 12:  # озирнувся: нікого, лише лампа
        turn_ = go(t, (8.75, 0.0), (9.1, -0.75), (10.1, -0.75), (10.35, -0.35), (10.6, -0.8), (11.3, -0.8), (11.6, 0.0))
        lean += 0.14 * bump(t, 9.9, 10.2, 11.0, 11.3)
        face = mood(t, [(0, "neutral"), (8.8, "surprised"), (9.8, "squint"), (11.3, "neutral")], blinks=(9.5, 10.8))
        b = mix(b, carry(o, rot(yaw + turn_), 0.42, 3.12 - 0.1, 0.68), bump(t, 9.9, 10.15, 11.0, 11.3))  # долоня дашком
    elif t < 26.2:
        shame, iron, knee = bump(t, 19.75, 20.05, 21.1, 21.35), bump(t, 21.75, 21.95, 23.2, 23.45), bump(t, 24.75, 25.05, 25.85, 26.1)
        ha, hb = (carry(o, A, 0.36 * d, 2.62 + 0.03 * sin(25 * t), 0.52) for d in (-1, 1))
        a, b = mix(a, ha, shame), mix(b, hb, shame)
        ha, hb = (carry(o, A, 0.55 * d, 3.3 + 0.07 * sin(22 * t + d), 0.1) for d in (-1, 1))
        a, b = mix(a, ha, iron), mix(b, hb, iron)
        rub = 0.1 * sin(16 * t) * knee
        ha, hb = (carry(o, A, 0.27 * d + 0.4 * rub, 0.78 + rub * d, 0.62) for d in (-1, 1))
        a, b = mix(a, ha, knee), mix(b, hb, knee)
        bob -= 0.42 * knee
        lean += 0.42 * knee + 0.08 * shame
        nod = 0.35 * shame + 0.25 * knee - 0.3 * bump(t, 17.0, 17.3, 19.4, 19.7) - 0.25 * bump(t, 23.6, 23.8, 24.6, 24.8)
        turn_ = 0.35 * sin(6 * t) * iron + 0.25 * sin(9 * t) * shame
        face = mood(t, [(0, "neutral"), (17.0, "surprised"), (19.6, "fear"), (20.3, "cry"), (21.75, "shock"), (23.5, "squint"), (24.8, "surprised"), (26.0, "neutral")], blinks=(13.2, 15.4, 18.6, 24.4, 26.0))
    elif t < 33.0:  # вода замість ножиць
        shrug = bump(t, 26.15, 26.35, 26.6, 26.8)
        a, b = mix(a, carry(o, A, -0.8, 1.85, 0.6), shrug), mix(b, carry(o, A, 0.8, 1.85, 0.6), shrug)
        nod = 0.12 * bump(t, 27.0, 27.3, 27.6, 27.8) - 0.28 * bump(t, 27.8, 28.05, 28.5, 28.75)
        turn_ = -0.45 * bump(t, 28.5, 28.8, 29.5, 29.7)
        face = mood(t, [(0, "neutral"), (28.6, "happy"), (31.0, "smile")], blinks=(29.3, 30.6, 32.0))
        face = lids(face, bump(t, 27.95, 28.05, 28.45, 28.55))
    elif t < 36.4:  # сидить і нічого не чекає
        face = mood(t, [(0, "smile"), (33.4, "neutral")], blinks=(33.6, 34.7, 35.9))
        turn_ = -0.5 + 0.12 * sin(1.1 * t)
    else:
        turn_ = go(t, (36.4, -0.5), (36.55, -0.95), (37.05, -0.95), (37.4, -0.75))
        face = mood(t, [(0, "neutral"), (36.38, "shock"), (36.95, "joy")])
        ha, hb = cheer(o, A, t)
        up = ease(36.45, 36.65, t)
        a, b = mix(a, ha, up), mix(b, hb, up)
    # Склянка: зі столу в руку, ковток, у спальню, тоді летить від радості на ліжко.
    table = V(5.92, S.TABLE[1], 0.02)
    level = 1 - 0.45 * ease(27.95, 28.5, t)
    held = None
    if 27.3 < t < 36.42:
        low = mix(carry(o, A, 0.5, 1.75, 0.62), carry(o, A, 0.42, 1.62, 0.72), ease(33.0, 33.3, t))
        grab = table + V(-0.17, 0.27, 0.03)
        mouth = carry(o, A, 0.08, 2.42, 0.72)
        hand = mix(mix(b, grab, ease(27.25, 27.5, t)), low, ease(27.55, 27.8, t))
        hand = mix(hand, mouth, bump(t, 27.8, 28.0, 28.5, 28.7))
        b = hand
        held = (hand + rot(yaw) @ V(-0.02, -0.27, 0.17), rot(yaw) @ tilt(-1.0 * bump(t, 27.85, 28.05, 28.45, 28.65))) if t > 27.5 else None
    if t < 27.5 or t > L - 0.3:
        S.glass(m, table, s=1.0, t=t % L / L * 40)
    elif held:
        S.glass(m, held[0], held[1], level=level, t=t)
    else:
        q = min(1.0, (t - 36.42) / 0.8)
        start = V(-2.9, 1.6, -0.1)
        p = mix(start, V(-4.35, 1.24, 0.0), q) + V(0, 7.0 * q * (1 - q), 0)
        S.glass(m, p, roll(4.5 * pi * q), level=level * (1 - q), t=t)
        if q < 1:
            for i in range(12):
                w = q + 0.02 * i
                Kit(m, mix(start, V(-4.6, 0.9, 0.2), w) + V(0.3 * sin(3 * i), 6.2 * w * (1 - w), 0.3 * cos(5 * i))).ball(0, 0, 0, 0.05 * (1 - q) + 0.004, "#54b8ee", n=9, rows=7)
    # Поза: стоїть, сідає, сидить, схоплюється.
    if 32.85 <= t < RUN - 0.02:
        down = go(t, (32.85, 0.0), (33.2, 1.0), (37.05, 1.0), (37.35, 0.0))
        seat = V(-3.22, 1.12, -0.45)
        lipface = lips(t, face, who="boy")
        bounce = 0.35 * abs(sin(11 * (t - 37.3))) * bump(t, 37.3, 37.35, 37.8, 37.92)
        stand = V(-2.45, 0, -0.45) if t < 37.0 else BOY.at(t)
        spot = mix(stand, V(seat[0], 0, seat[2]), down)
        feet = [(V(-2.45, 0, -0.45) + A @ V(0.2 * d, 0, 0) + V(0, bounce, 0), 900 if t < 37.0 else None, A) for d in (-1, 1)]
        size = measure(boy)
        hip = (0.95 + 0.17 * size.width - size.hip) / size.size * go(t, (32.82, 0.0), (33.08, 1.0), (37.12, 1.0), (37.38, 0.0))
        return pose(m, t, boy, spot, yaw, turn=turn_, nod=nod - 0.12 * bump(t, 36.4, 36.6, 37.6, 37.9), lean=0.3 * bump(t, 32.8, 32.95, 33.1, 33.3) + 0.35 * bump(t, 37.0, 37.12, 37.25, 37.4),
                    bob=hip + bounce, feet=feet, hands=[a, b], expression=lipface, id="boy")
    return pose(m, t if t < L / 2 else t - L, boy, o, yaw, turn=turn_, nod=nod, lean=lean, bank=0.05 * swing, bob=bob, feet=BOY.feet(t), hands=[a, b], expression=lips(t, face, who="boy"), id="boy")


# ---------- оператор ----------
def runner_button(o, A, yaw, u, ph, going):
    c = mix(carry(o, A, -0.8, 1.62 + 0.12 * sin(ph * pi) ** 2 * going, 0.6), carry(o, A, 0.12, 1.55, 0.88), ease(0.62, 0.95, u))
    return c, rot(go(u, (-0.3, 0.12), (0.8, 0.45))) @ tilt(-0.12)


def play_crew(m, t):
    u = t if t < OGO else t - L
    o, yaw = OPER.at(t), OPER.yaw(t)
    A = rot(yaw)
    going, ph = OPER.going(t), OPER.phase(t)
    swing = cos(ph * pi) * going
    a, b = (carry(o, A, 0.45 * d, 1.25 + 0.35 * going, 0.15 + d * swing * 0.45) for d in (-1, 1))
    lean, nod, turn_, bank, hop = 0.14 * going, 0.0, 0.0, 0.05 * swing, 0.0
    bob = 0.1 * sin(ph * pi) ** 2 * going
    face = {"neutral": 1.0}
    toy = None  # що намалювати в руках після пози
    pocket = True  # кнопка Ctrl+Z стирчить із кишені
    if u < 2.3:  # біжить із кнопкою і тисне
        pocket = False
        press = bump(u, 0.46, 0.53, 0.75, 1.0)
        c, R = runner_button(o, A, yaw, u, ph, going)
        a = c + R @ V(-0.72, -0.05, -0.12)
        wind = carry(o, A, 0.75, 3.35, 0.35)
        hit = c + R @ V(0.1, 0.36, 0.24)
        b = mix(wind, hit, ease(0.38, 0.5, u)) if u < 0.9 else mix(hit, c + R @ V(0.72, -0.05, -0.12), ease(0.95, 1.25, u))
        face = mood(u, [(-9, "determined"), (0.5, "rage"), (0.75, "smug"), (1.7, "scared")], blinks=(1.5,))
        turn_ = 0.35 * bump(u, 1.1, 1.3, 2.0, 2.3)
        toy = lambda: S.big_button(m, c, R, 0.95, press=press, glow=press)  # noqa: E731
    elif t < 5.6:  # пхає її в кишеню
        pocket = False
        q = ease(2.35, 2.9, t)
        shove = abs(sin(9 * t)) * bump(t, 2.9, 3.0, 4.6, 4.8)
        s = mix(0.95, 0.62, ease(2.6, 4.7, t))
        c = mix(carry(o, A, 0.12, 1.55, 0.88), carry(o, A, 0.66, 1.4 - 0.16 * shove, 0.1), q)
        R = rot(0.45 + 0.35 * q) @ roll(-0.3 * q + 0.12 * sin(17 * t) * shove)
        a = mix(c + R @ V(-0.72, -0.05, -0.12) * s, c + R @ V(-0.35, 0.62, 0.1) * s, q)
        b = mix(c + R @ V(0.72, -0.05, -0.12), c + R @ V(0.4, 0.62, 0.1) * s, q)
        out = ease(4.8, 5.1, t)
        a, b = mix(a, carry(o, A, -0.45, 1.25, 0.15), out), mix(b, carry(o, A, 0.45, 1.25, 0.15), out)
        b = mix(b, carry(o, A, 0.3 - 0.3 * ease(5.05, 5.3, t), 3.02, 0.72), bump(t, 4.9, 5.05, 5.32, 5.55))  # витирає лоба
        lean, bank = 0.22 * q * (1 - out), -0.16 * q * (1 - out)
        nod = 0.35 * q * (1 - out)
        face = mood(t, [(0, "scared"), (2.9, "angry"), (4.8, "smug")], blinks=(4.7,))
        toy = lambda: S.big_button(m, c, R, s)  # noqa: E731
    elif t < 12.0:  # вдає лампу
        on = ease(8.45, 8.7, t) * (1 - ease(11.85, 12.1, t))
        turn_ = go(t, (5.8, 0.0), (6.2, 0.25), (8.2, 0.25), (8.4, 0.55), (8.7, 0.0))
        face = mood(t, [(0, "smug"), (8.3, "shock"), (10.9, "scared")], blinks=(6.6, 7.6))
        shake = 0.02 * sin(40 * t) * bump(t, 9.2, 9.4, 11.2, 11.4)
        tp = bump(t, 5.7, 6.0, 7.9, 8.2)  # задоволено потирає руки
        a, b = (mix(h, carry(o, A, 0.1 * d + 0.05 * sin(14 * t + d), 1.85, 0.6), tp) for h, d in ((a, -1), (b, 1)))
        lift = bump(t, 8.3, 8.45, 8.7, 8.85) + bump(t, 11.75, 11.9, 12.05, 12.25)
        a, b = (mix(h, carry(o, A, 0.95 * d, 3.0, 0.1), min(1, lift)) for h, d in ((a, -1), (b, 1)))
        stiff = bump(t, 8.8, 8.95, 11.6, 11.8)
        a, b = (mix(h, carry(o, A, 0.62 * d, 1.32, 0.0), stiff) for h, d in ((a, -1), (b, 1)))
        bank += shake
    elif t < 15.2:  # гортає сценарій, аркуші розлітаються
        turn_ = 0.0
        c = carry(o, A, -0.05, 1.72, 0.85)
        gone = t > 13.95
        flick = abs(sin(8 * t)) * bump(t, 12.3, 12.5, 13.7, 13.9)
        S_R = rot(yaw) @ tilt(-0.35)
        vis = ease(12.05, 12.35, t) * (1 - ease(14.95, 15.2, t))
        a = mix(a, c + S_R @ V(-0.4, -0.25, 0.05), vis)
        b = mix(b, c + S_R @ V(0.3, 0.1 + 0.35 * flick, 0.12), vis * (1 - ease(14.2, 14.4, t)))
        b = mix(b, carry(o, A, 0.42 + 0.06 * sin(20 * t), 3.15, 0.15), bump(t, 14.25, 14.45, 14.95, 15.2))
        nod = 0.28 * bump(t, 12.2, 12.4, 13.8, 14.0)
        face = mood(t, [(0, "neutral"), (12.3, "determined"), (13.95, "shock"), (14.5, "sad")], blinks=(12.9, 14.9))
        if vis > 0.02:
            toy = lambda: S.clipboard(m, c, S_R, 0.95 * vis, sheets=0.0 if gone else 1.0)  # noqa: E731
    elif t < 26.2:  # пульт
        clicks = (16.86, 21.36, 23.5)
        near = min(clicks, key=lambda q: abs(q - t))
        press = bump(t, near - 0.06, near, near + 0.12, near + 0.3)
        c = carry(o, A, 0.55, 2.35 + 0.12 * press, 0.95 + 0.18 * press)
        show = ease(15.25, 15.6, t) * (1 - ease(25.9, 26.15, t))
        b = mix(b, c, show)
        cover = bump(t, 16.0, 16.25, 17.0, 17.2)  # затуляє очі
        a = mix(a, carry(o, A, -0.1, 2.72, 0.75), cover)
        a = mix(a, carry(o, A, -0.42, 2.9, 0.35), bump(t, 21.8, 22.1, 23.1, 23.3))
        bank = 0.05 * sin(3 * t)
        knee = bump(t, 24.9, 25.15, 25.75, 26.0)
        nod = 0.5 * knee - 0.15 * bump(t, 17.2, 17.5, 20.8, 21.1)
        a = mix(a, carry(o, A, -0.25, 0.95, 0.55), knee)
        lean += 0.3 * knee
        turn_ = 0.4 * bump(t, 17.0, 17.3, 25.0, 25.3)
        face = mood(t, [(0, "sad"), (15.3, "smile"), (16.95, "surprised"), (20.4, "scared"), (21.4, "surprised"), (22.3, "fear"), (23.6, "surprised"), (24.9, "squint")], blinks=(18.4, 25.8))
        face = lids(face, bump(t, 15.95, 16.1, 16.95, 17.08))
        R = rot(yaw + 0.25) @ tilt(0.35 * press)
        toy = lambda: S.remote(m, c + R @ V(0, 0.02, 0.05), R, 0.95 * max(0.02, show), press)  # noqa: E731
    elif t < 30.45:  # показує на ножиці обома руками
        pt = bump(t, 28.3, 28.6, 29.9, 30.1)
        jab = 0.1 * sin(15 * t)
        target = V(6.6, 2.0 + jab, -0.35)
        a, b = mix(a, target + V(-0.32, 0.05, -0.1), pt), mix(b, target + V(0.38, 0.05 - 2 * jab * 0.5, -0.1), pt)
        lean += 0.42 * pt
        nod = 0.1 * pt
        palm = bump(t, 30.0, 30.15, 30.35, 30.5)
        b = mix(b, carry(o, A, 0.05, 2.98, 0.75), palm)
        face = mood(t, [(0, "surprised"), (28.4, "shock"), (29.2, "laugh"), (29.9, "rage")], blinks=(27.4,))
    elif t < 34.75:  # навшпиньки за ним, обмацує кишені
        pat = bump(t, 33.35, 33.55, 34.5, 34.75)
        for_a = carry(o, A, -0.42, 1.25 + 0.55 * (sin(9 * t) > 0), 0.35)
        for_b = carry(o, A, 0.42, 1.8 - 0.55 * (sin(9 * t) > 0), 0.35)
        a, b = mix(a, for_a, pat), mix(b, for_b, pat)
        sneak = bump(t, 30.6, 30.8, 33.0, 33.3)
        a, b = mix(a, carry(o, A, -0.4, 2.1, 0.75), sneak), mix(b, carry(o, A, 0.4, 2.1 + 0.1 * swing, 0.75), sneak)
        nod = 0.3 * pat
        face = mood(t, [(0, "rage"), (30.7, "determined"), (33.3, "sad"), (34.5, "surprised")], blinks=(32.0, 33.9))
    elif t < 37.45:  # RESTORE
        q = ease(34.75, 35.2, t)
        press = bump(t, 36.2, 36.27, 36.6, 36.9)
        joy = bump(t, 36.55, 36.7, 37.2, 37.4)
        hop = 0.45 * abs(sin(10 * (t - 36.5))) * joy
        c = mix(carry(o, A, 0.5, 1.2, 0.2), carry(o, A, -0.05, 1.62, 0.92), q) + V(0, hop, 0)
        R = rot(yaw + 0.05 + 2 * pi * (1 - q)) @ tilt(-0.12)
        s = 0.35 + 0.65 * q
        out = 1 - ease(37.25, 37.45, t)
        a = c + R @ V(-0.72, -0.05, -0.12) * s
        wind = carry(o, A, 0.75, 3.5 + 0.06 * sin(25 * t), 0.35)
        b = mix(c + R @ V(0.72, -0.05, -0.12) * s, wind, ease(35.5, 35.85, t) * (1 - ease(36.12, 36.22, t)))
        b = mix(b, c + R @ V(0.1, 0.36, 0.24), ease(36.12, 36.22, t) * (1 - ease(36.6, 36.75, t)))
        b = mix(b, carry(o, A, 0.8, 3.6, 0.2) + V(0, hop, 0), joy)
        face = mood(t, [(0, "surprised"), (35.1, "joy"), (36.3, "laugh")], blinks=(35.4,))
        toy = lambda: S.big_button(m, c, R, 0.95 * s * max(0.02, out), "RESTORE", S.GREEN, press, 1.0)  # noqa: E731
    else:  # на руку падає аркуш: «НОЖИЦІ»
        fall = ease(37.3, 37.62, t)
        c = mix(V(-0.7, 4.8, -0.9), carry(o, A, 0.02, 2.0, 0.95), fall)
        R = rot(0.05 + 1.6 * (1 - fall)) @ tilt(-0.1) @ roll(0.5 * sin(9 * t) * (1 - fall))
        a = mix(carry(o, A, -0.5, 1.6, 0.4), c + R @ V(-0.36, -0.1, 0.02), fall)
        b = mix(carry(o, A, 0.5, 1.6, 0.4), c + R @ V(0.36, -0.1, 0.02), fall)
        nod = 0.2 * fall * (1 - ease(37.85, 38.0, t))
        b = mix(b, carry(o, A, 0.45, 3.2, 0.2), ease(37.9, 38.1, t))
        turn_ = 0.4 * ease(38.05, 38.25, t)
        face = mood(t, [(0, "laugh"), (37.55, "surprised"), (37.85, "shock")])
        q = ease(38.0, 38.3, t)  # аркуш геть, кнопку з кишені
        cb, Rb = runner_button(o, A, yaw, t - L, ph, going)
        cb = mix(carry(o, A, 0.66, 1.4, 0.1), cb, q)
        a, b = mix(a, cb + Rb @ V(-0.72, -0.05, -0.12), q), mix(b, carry(o, A, 0.75, 3.35, 0.35), q)

        def toy():
            if q < 1:
                S.script_page(m, c + V(-0.5, -1.2, 0.2) * q, R @ roll(2 * q), 0.95 * (1 - q) + 1e-3, "НОЖИЦІ")
            if q > 0:
                S.big_button(m, cb, rot(mix(0.8, 0.13, q)) @ roll(-0.3 * (1 - q)) @ tilt(-0.12 * q), mix(0.62, 0.95, q))
    feet = OPER.feet(t)
    if hop:
        feet = [(p + V(0, hop, 0), None, r) for p, _, r in feet]
    head, H = pose(m, t if t < L / 2 else t - L, crew, o + V(0, hop, 0), yaw, turn=turn_, nod=nod, lean=lean, bank=bank, bob=bob, feet=feet, hands=[a, b], expression=face, id="crew")
    if toy:
        toy()
    if pocket and t <= 38.0:  # Ctrl+Z стирчить із задньої кишені
        S.big_button(m, carry(o, A, 0.66, 1.4 + hop + bob * 0.8, 0.1), rot(0.8 * cos(yaw) + 0.3 * yaw) @ roll(-0.3 + 0.06 * sin(ph * pi)), 0.62)
    if 5.6 < t < 12.4:
        on = ease(8.5, 8.7, t) * (1 - ease(11.85, 12.05, t))
        gone = ease(12.05, 12.35, t)
        if t > 8.25:
            up = V(0, 1.5 * (1 - ease(8.25, 8.6, t)) + 1.0 * ease(11.8, 12.05, t), 0) + V(-1.2, -2.2, -0.4) * gone
            S.lampshade(m, head + up + V(0, 0.12, 0), roll(0.03 * sin(40 * t) * on) @ rot(0.6), lit=1.0 if on > 0.5 else 0.0, s=max(0.02, 0.86 * ease(8.2, 8.4, t) * (1 - gone)))
        if 9.3 < t < 11.6:
            EFFECTS["sweat"].draw(m, head + V(0, 0.15, 0.2), t - 9.3)
    if t > 13.9 and t < 17.5:
        S.flying_pages(m, carry(o, A, 0, 2.1, 0.9), t - 13.95)
    EFFECTS["exclaim"].draw(m, head, t - 37.75)
    return head


# ---------- думка над головою ----------
CLOUD = V(3.1, 4.42, 0.75)


def class_scene(k, t, face_t):
    """Клас 2014 року: малий назвав учительку мамою."""
    m = k.m
    k.box(0, -0.67, 0.16, 2.44, 0.18, 0.05, "#c98f55")
    k.box(0, 0.1, 0.145, 2.44, 1.36, 0.02, "#dfe6c4", GLOW)
    b = k.sub(-0.1, 0.16, 0.17)
    b.box(0, 0.12, 0, 1.3, 0.78, 0.04, "#8a5a38")
    b.box(0, 0.12, 0.02, 1.2, 0.68, 0.03, "#2f6a4f")
    b.label(0, 0.02, 0.2, 0.95, 0.4, "2014", "#2f6a4f")
    b.box(0, -0.29, 0.05, 1.2, 0.04, 0.08, "#8a5a38")
    b.box(0.3, -0.26, 0.07, 0.12, 0.03, 0.03, "#ffffff")
    shock = ease(20.0, 20.25, t)
    hand = V(-0.55, 2.0 + 1.0 * shock, 0.5)
    red = 0.05 * sin(30 * t) * shock

    def her():
        pose(m, t, miss, V(0, 0, 0), 0.55, turn=0.15, lean=-0.1 * shock, hands=[hand, V(0.55, 1.9 + 0.7 * shock, 0.55)], id="teacher", expression=mood(t, [(0, "smile"), (20.0, "shock")]))

    def him():
        pose(m, t, kid, V(red, 0, 0), -0.55, turn=-0.15 + 0.3 * shock, hands=[V(-0.6, 1.4, 0.3) + shock * V(0.3, 1.1, 0.15), V(0.5, 3.3, 0.3) + shock * V(-0.2, -0.75, 0.2)], id="kid",
             expression=mood(t, [(0, "joy"), (19.95, "shock"), (20.6, "cry")]) | {"mouthOpen": 0.8 * bump(t, 18.9, 19.1, 19.9, 20.1)})

    S.mini(m, k.at(-0.82, -0.62, 0.34), k.R, 0.37 * k.s, her)
    S.mini(m, k.at(0.86, -0.62, 0.38), k.R, 0.31 * k.s, him)
    pop = ease(19.55, 19.75, t) + 0.35 * ease(20.35, 20.5, t)
    if pop > 0.02:
        q = k.sub(0.3, 0.68, 0.6, s=pop, R=roll(0.06 * sin(12 * t)))
        q.soft(0, 0, -0.03, 0.96, 0.4, 0.05, "#211712", CLOTH, e=0.45, n=33)
        q.soft(0, 0, 0, 0.9, 0.34, 0.06, "#fffaf0", GLOW, e=0.45, n=33)
        q.path([(0.2, -0.12, 0), (0.3, -0.26, 0), (0.4, -0.34, 0)], [0.07, 0.045, 0.004], "#fffaf0", GLOW, bend=True)
        q.label(0, 0, 0.04, 0.78, 0.26, "МАМО?!", "#fffaf0")


def cloud(m, t, head):
    parts = ((5.55, 8.45, S.loading, "#22305a"), (16.85, 21.4, None, "#dfe6c4"), (21.4, 23.54, S.iron_scene, "#4a2f52"), (23.54, 26.15, S.knees_scene, "#4f9fe0"))
    grow = go(t, (5.5, 0.0), (5.8, 1.06), (5.95, 1.0), (8.3, 1.0), (8.5, 0.0), (16.88, 0.0), (17.1, 1.08), (17.25, 1.0), (26.0, 1.0), (26.2, 0.0))
    c = CLOUD
    if t > 36:
        grow = go(t, (36.3, 0.0), (36.55, 1.1), (36.7, 1.0), (37.55, 1.0), (37.8, 0.0))
        c = V(-2.75, 4.42, -0.1)
        parts = ((36.3, 37.85, S.charger_scene, "#2f62c4"),)
    if grow < 0.02:
        return
    for a, b, draw, colour in parts:
        if a <= t < b or (draw is S.knees_scene and t >= a) or (draw is S.loading and 5 < t < a):
            flash = bump(t, 21.3, 21.36, 21.4, 21.5) + bump(t, 23.44, 23.5, 23.54, 23.64)
            R = _facing(m, c)
            k = S.thought(m, c + V(0, 0.05 * sin(1.7 * t), 0), R, grow, t, tail=head + V(0.1, 0.55, 0), screen=colour)
            if flash > 0.3:  # перемикання каналу
                r = np.random.default_rng(int(t * 60))
                for i in range(40):
                    k.box(r.uniform(-1.15, 1.15), r.uniform(-0.7, 0.7), 0.3, r.uniform(0.1, 0.6), 0.05, 0.02, ("#ffffff", "#8f939f", "#211712")[i % 3], GLOW)
            elif draw is None:
                class_scene(k, t, 0)
            elif draw is S.loading:
                draw(k, t)
            else:
                draw(k, t - a)
            return


# ---------- фільм ----------
def animate(m, t):
    t = min(max(t, -0.05), L + 0.05)
    head, H = play_boy(m, t)
    play_crew(m, t)
    cloud(m, t, head)
    u = t if t < RUN - 0.4 else t - L
    if t > 37.7 or u < 1.3:  # лампочка ідеї: біжить із ним, доки не натиснуть Ctrl+Z
        grow = ease(37.7, 37.95, t) if t > 30 else 1.0
        crack = 0.0 if u < 0.52 else min(1.0, (u - 0.52) / 0.75)
        S.bulb(m, head + V(0, 0.72, 0), _facing(m, head), u, 1.35 * grow + 1e-3, crack)
    EFFECTS["bang"].draw(m, V(1.2, 3.95, 0.9), u - 0.52, text="КЛАЦ!", s=0.75, life=0.9)
    EFFECTS["dust"].draw(m, V(3.2, 0.1, 1.2), u - 0.5, s=0.9)
    S.scissors(m, S.TABLE + V(-0.42, 0.02, 0.5), -pi / 2 - 0.3, 1.2, open=0.35 + 0.25 * abs(sin(9 * t)) * bump(t, 28.5, 28.7, 29.7, 29.9))
    if 28.5 < t < 30.3:
        EFFECTS["sparkles"].draw(m, S.TABLE + V(-0.4, 0.25, 0.5), t - 28.5, s=0.8 * bump(t, 28.5, 28.7, 30.0, 30.3) + 1e-3)
    EFFECTS["question"].draw(m, head + V(0, 0.1, 0), t - 9.15)
    EFFECTS["shockwave"].draw(m, V(-1.3, 2.1, -0.6), t - 36.25, s=0.7)
    EFFECTS["dust"].draw(m, V(-3.2, 1.15, -0.3), t - 33.1, s=0.7)


tail = [(38.4, (-0.9, 2.7, 9.2), (-1.4, 2.25, -0.5), 50), (L, (2.0, 2.7, 9.2), (1.35, 2.3, 0.3), 50), (L + 0.9, (3.2, 2.8, 8.5), (2.45, 2.55, 0.4), 49)]
keys = [(a - L, *q) for a, *q in tail] + [
    (2.3, (3.0, 2.8, 8.1), (2.25, 2.3, 0.3), 47), (4.0, (2.9, 2.7, 7.4), (1.95, 2.1, 0.1), 46), (5.3, (3.1, 3.1, 8.1), (2.7, 2.95, 0.7), 47), (7.9, (3.1, 3.3, 7.5), (3.08, 3.12, 0.9), 47),
    (9.0, (3.2, 2.8, 8.2), (2.1, 2.45, 0.3), 46), (11.2, (2.2, 2.7, 7.0), (1.65, 2.4, 0.0), 45), (13.0, (1.6, 2.6, 6.6), (1.15, 2.15, 0.0), 45), (14.5, (1.3, 2.8, 7.4), (1.05, 2.25, 0.2), 46), (16.4, (1.5, 2.7, 6.0), (1.15, 2.3, 0.0), 44),
    (17.35, (2.7, 3.3, 8.1), (2.85, 3.15, 0.8), 47), (18.8, (3.05, 3.6, 7.3), (3.1, 3.2, 0.9), 46), (20.2, (3.05, 3.6, 7.1), (3.1, 3.18, 0.9), 46), (21.2, (3.1, 3.4, 7.8), (3.08, 3.1, 0.9), 47), (23.2, (3.0, 3.4, 7.6), (3.05, 3.1, 0.9), 47),
    (24.2, (3.1, 3.5, 7.4), (3.08, 3.15, 0.9), 46), (25.2, (3.1, 3.0, 8.9), (2.8, 2.7, 0.8), 48), (26.2, (3.4, 2.9, 8.8), (3.1, 2.5, 0.7), 48), (27.3, (5.4, 2.9, 8.0), (5.3, 2.25, 0.0), 47), (28.2, (5.9, 2.9, 7.0), (5.85, 2.3, 0.0), 46),
    (29.2, (6.5, 4.0, 5.9), (6.45, 1.95, -0.2), 46), (30.0, (5.9, 3.0, 7.2), (5.7, 2.2, -0.2), 47), (31.1, (2.7, 2.8, 9.2), (2.1, 2.2, 0.1), 49), (32.4, (-0.9, 2.8, 9.0), (-1.5, 2.15, -0.2), 49), (33.6, (-1.4, 2.8, 8.0), (-2.05, 2.05, -0.7), 47),
    (34.9, (-1.2, 2.8, 7.2), (-1.8, 2.1, -1.2), 46), (35.9, (-1.4, 2.9, 7.6), (-2.05, 2.3, -1.0), 47), (36.7, (-2.2, 3.3, 8.1), (-2.5, 3.0, -0.4), 48), (37.6, (-1.5, 2.8, 7.8), (-1.75, 2.35, -0.9), 47),
] + tail

shots = [Shot("take", 0, keys, light="indoor", shadow=("follow", 15), sd=0.24)]
scene = Scene(L, shots, S.world, animate, cast=(boy, crew), cues=(), music=0)
