"""«Двері-портали»: 37,6 с. Кадри прив'язані до часу слів у words.json."""

import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import sets as S  # noqa: E402

from engine import props as P  # noqa: E402
from engine.animation import mood  # noqa: E402
from engine.camera import Shot  # noqa: E402
from engine.characters import pose  # noqa: E402
from engine.characters.presets import hero, role, wife  # noqa: E402
from engine.core import V, ease, roll, rot, tilt  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.kit import CLOTH, GLOW, SHINY, Kit  # noqa: E402
from engine.lighting import SUNS  # noqa: E402
from engine.moves import act  # noqa: E402
from engine.scene import Scene  # noqa: E402

LENGTH = 37.6
SUNS["sea"] = ((-0.3, 0.45, -0.84), 0.0, 0.0)  # світло з води в передпокій, щоб пес було видно
SNOW, FRIDGE, PORCH, SHIP, DOG, FISH, HALL = 1.3, 4.72, 9.4, 11.55, 15.9, 19.35, 21.95

PJ = "#8fb4ea"
sleepy = hero.remix(
    "Сплюх",
    head={"hair": {"style": "tufts", "color": "#5a3a24"}},
    face={"eyes": "oval", "brows": "brush", "blush": 0.8, "extras": ["beard-stubble"]},
    clothes={"top": {"type": "tee", "color": PJ, "pattern": {"stripes": "#f4f8ff", "band": False, "emblem": None, "cuffs": False}}, "bottom": {"type": "trousers", "color": PJ}, "shoes": {"type": "shoes", "color": "#e8788a"}},
    accessories=[{"type": "santa", "color": "#4a78c8"}],
)
woman = wife.remix("Жінка", head={"hair": {"style": "twobuns", "color": "#b5502c"}}, clothes={"top": {"type": "hoodie", "color": "#f08fb0"}, "bottom": {"type": "trousers", "color": "#b48ae0"}}, accessories=[])
astro, pirate, courier = role("astronaut"), role("pirate"), role("courier")
skipper = role("captain").remix("Капітан", clothes={"top": {"type": "jacket", "color": "#3a2f6a", "shirt": "#f6f3ec"}}, accessories=[{"type": "pirate"}, {"type": "sash", "color": "#d23a2e"}])
mate = role("pirate").remix("Юнга", head={"shape": "egg", "skin": "#f0c8a0", "hair": {"style": "short", "color": "#c8642c"}}, clothes={"top": {"type": "tee", "color": "#f4f4f4", "pattern": {"stripes": "#2f62c4", "band": False, "emblem": None, "cuffs": False}}}, face={"extras": []}, accessories=[{"type": "headband", "color": "#d23a2e"}, {"type": "eyepatch"}])
recruit = courier.remix("Кур'єр-пірат", accessories=[{"type": "pirate"}, {"type": "eyepatch"}, {"type": "backpack", "color": "#f0a01c"}])


def go(t, *keys):
    """Число (або точка) за ключами (час, значення) з м'яким ходом."""
    for (a, p), (b, q) in zip(keys, keys[1:]):
        if t < b:
            return p + (q - p) * ease(a, b, t) if t > a else p
    return keys[-1][1]


def bump(t, a, b, c, d):
    return ease(a, b, t) * (1 - ease(c, d, t))


def drift(m, t, center, wind, n=70, box=(3, 3, 3), size=0.05, seed=0, fade=1.0):
    """Сніжинки летять із отвору за вітром."""
    r = np.random.default_rng(seed)
    p, v, q = r.uniform(-0.5, 0.5, (n, 3)), r.uniform(0.7, 1.4, n), r.uniform(0, 1, n)
    k = Kit(m, center)
    for i in range(n):
        u = (q[i] + 0.55 * t * v[i]) % 1
        at = p[i] * box * (0.35 + 0.9 * u) + np.asarray(wind) * u + V(0.2 * sin(5 * t + i), 0.15 * cos(4 * t + 2 * i) - 0.9 * u * u, 0)
        a = size * v[i] * min(1, 6 * u) * min(1, 5 * (1 - u)) * fade
        if a > 0.004:
            k.ball(*at, a, "#ffffff", GLOW, n=11, rows=7)


# ---------- 1. Ванна ----------
def bath(m, t):
    at = S.HALL + V(S.BATH, 0, 0)
    o = go(t, (-1, 0.42), (0.05, 0.42), (0.5, 1.0))
    S.leaf(m, at + V(0, 0, 0.05), open=o, colour="#e8f0f4")
    drift(m, t + 3, at + V(0, 2.0, -0.6), (0.8, -0.4, 5.2), 120, (1.7, 3.2, 1.0), 0.035, 1)
    z = go(t, (-1, 1.75), (0.35, 1.75), (1.35, -0.6))
    step = t * 7
    walking = ease(0.35, 0.5, t)
    place = at + V(0.12, 0, z)
    feet = [(place + V(0.19 * s, max(0, sin(step + (s > 0) * pi)) * 0.28 * walking, -0.42 * cos(step + (s > 0) * pi) * walking), None, rot(pi)) for s in (1, -1)]
    grip = S.handle(at + V(0, 0, 0.05), o) if t < 0.3 else None
    reach = place + V(0.62, 1.75, -0.35)
    hand = reach if grip is None else reach + (grip - reach) * (1 - ease(0.05, 0.3, t))
    pose(m, t, sleepy, place, go(t, (0.3, pi - 1.05), (0.75, pi - 0.25)), turn=go(t, (0, -0.95), (0.6, -0.75), (1.1, -0.3)), nod=0.12 + 0.08 * sin(3 * t), feet=feet, lean=0.06 + 0.1 * walking, bank=0.05 * sin(step) * walking,
         hands=[None, hand], expression={"sad": 0.35, "blink": 0.62, "mouthOpen": 0.75 * bump(t, -0.3, 0.1, 0.5, 0.9)})
    m.air.snow(m.eye, t, count=60, span=10)


# ---------- 2. Єті ----------
def snow(m, t):
    u = t - SNOW
    door = S.SNOW + V(-1.5, 0.05, -0.9)
    EFFECTS["portal"].draw(m, door + V(0, 0.15, -0.12), t, s=1.02)
    S.leaf(m, door + V(0, 0, 0.13), open=1.0, colour="#e8f0f4")
    act(m, u + 0.12, sleepy, [(0, "trip"), (1.35, "trip")] if u < 1.3 else [(0, "trip")], S.SNOW + V(-1.35, 0.04, go(u, (0, -0.6), (0.5, 0.85))), 0.12, id="fallen",
        expression=mood(t, [(0, "shock"), (2.5, "surprised")]), nod=go(u, (0.9, 0.0), (1.35, -0.75)))
    if u > 0.4:
        m.air.powder(S.SNOW + V(-1.2, 0.1, 2.3), np.clip((u - 0.42) / 0.9, 0, 0.99), size=1.5)
        EFFECTS["dust"].draw(m, S.SNOW + V(-1.2, 0.1, 2.2), u - 0.42, s=1.2, colour="#ffffff")
    sip = bump(t, 3.0, 3.45, 4.3, 4.6)
    S.yeti(m, S.SNOW + V(1.55, 0, 0.75), -0.35, 1.0, t, sip=sip, shock=go(t, (1.4, 0.0), (1.75, 1.0), (2.75, 1.0), (3.05, 0.1)), look=go(t, (1.5, -0.25), (2.6, -0.35), (3.1, 0.12)),
           look_down=go(t, (1.5, 0.1), (1.8, 0.34), (2.7, 0.34), (3.05, -0.05 - 0.12 * sip)), blink=bump(t, 2.5, 2.57, 2.6, 2.68) + bump(t, 3.55, 3.7, 4.2, 4.35))
    mug = S.SNOW + V(2.2, 2.6 + sip, 2.1)
    for i in range(4):
        q = (0.8 * t + 0.25 * i) % 1
        m.air.emit(mug + V(0.1 * sin(6 * q + i), 0.35 + 0.8 * q, 0), 0.1 + 0.18 * q, 0.35 * (1 - q), 2, i)
    EFFECTS["exclaim"].draw(m, S.SNOW + V(1.3, 5.0, 1.1), t - 1.75)
    m.air.snow(m.eye, t, count=380, span=16)


# ---------- 3. Холодильник ----------
def fridge(m, t):
    F, s = S.FRIDGE, 1.28
    S.space_fridge(m, F, 0, s, open=go(t, (4.9, 0.0), (5.45, 1.0)), t=t)
    empty = ease(6.85, 7.05, t)
    # Молоко пливе в невагомості, потім його хапає рука в рукавиці.
    pop = go(t, (7.0, 0.0), (7.42, 1.12), (7.62, 1.0))
    face = {"happy": 1.0, "blink": bump(t, 8.9, 8.98, 9.02, 9.1)}
    base = F + V(0.02, -3.6 + 3.75 * pop, 0.15)
    wave = 0.32 * sin(13 * t)
    left, right = base + V(-0.95 + 0.5 * (1 - pop), 2.15, 0.95), base + V(0.98 + wave, 3.35, 0.75)
    if t > 6.95:
        pose(m, t, astro, base, turn=-0.35 + 0.12 * sin(4 * t), bank=0.1 * sin(3 * t), lean=0.14, hands=[left, right], feet=[(base + V(-0.2, 0, 0), None), (base + V(0.2, 0, 0), None)], expression=face, id="astro")
    drift_ = F + V(-0.25 + 0.2 * sin(1.6 * t), 2.5 + 0.18 * sin(2.3 * t), 0.35 + 0.35 * ease(5.4, 6.4, t))
    bottle = drift_ + (left + V(0, 0.2, 0.1) - drift_) * ease(7.0, 7.4, t)
    if t > 5.0:
        S.milk(m, bottle, R=roll(0.5 * sin(1.3 * t) + 2.6 * bump(t, 6.75, 7.0, 7.1, 7.45)) @ tilt(0.3 * sin(1.7 * t)), s=1.35, level=1 - empty)
        k = Kit(m, F)
        for i in range(9):  # краплі пливуть кульками
            a = 2.4 * i + 0.8 * t
            q = ease(5.4, 5.9, t) * (1 - ease(7.9, 8.5, t))
            k.ball(-0.25 + (0.45 + 0.05 * i) * cos(a), 2.7 + 0.62 * sin(1.3 * a + i), 0.5 + 0.3 * sin(a), (0.035 + 0.012 * (i % 4)) * q + 1e-3, "#ffffff", SHINY, n=11, rows=8)
    w = F + V(-2.05, 0, 1.75)
    handle = F + V(-0.72 - 0.0, 2.75, 1.28)
    pull = bump(t, 4.0, 4.6, 5.2, 5.5)
    grab = bump(t, 5.75, 6.1, 6.95, 7.2)
    hi = ease(8.35, 8.6, t)
    b = w + V(0.75, 1.65, -0.1)
    b = b + (handle - b) * pull + (V(1.2, 2.55, -1.05) + w - b) * grab + (w + V(0.35, 1.5, 0.6) - b) * hi
    a = w + V(-0.05, 1.5, 0.55) + V(0.15, 1.25, -0.15) * bump(t, 6.95, 7.2, 8.2, 8.5)
    a = a + (w + V(0.3 + 0.28 * sin(13 * t), 3.6, -0.75) - a) * hi
    pose(m, t, woman, w, 1.6, turn=go(t, (6.9, -0.3), (7.2, -0.5), (8.6, -0.7)), nod=go(t, (6.9, 0.0), (7.3, -0.1)), lean=0.12 * grab - 0.1 * bump(t, 7.05, 7.3, 8.1, 8.5), hands=[b, a],
         expression=mood(t, [(0, "neutral"), (5.3, "surprised"), (5.9, "happy"), (6.9, "shock"), (8.4, "smile")], blinks=(5.0, 8.2)))
    EFFECTS["sparkles"].draw(m, F + V(0, 2.6, 1.0), t - 5.15)
    EFFECTS["question"].draw(m, w + V(0, 3.3, 0.2), t - 6.95)


# ---------- 4. Кур'єр ----------
def box_of_pizza(m, at, yaw=0.0, lid=0.0, R=None):
    k = Kit(m, at, yaw, R=R)
    k.box(0, 0.05, 0, 1.0, 0.1, 1.0, "#e8d0a0")
    q = k.sub(0, 0.11, -0.5, R=tilt(-1.9 * lid))
    q.box(0, 0.015, 0.5, 1.02, 0.03, 1.02, "#f2e2c0")
    q.label(0, 0.0, 0.0, 0.01, 0.01, "ПІЦА", "#f2e2c0")
    for z in (0.2, 0.8):
        q.box(0, 0.034, z, 0.9, 0.008, 0.07, S.RED)
    q.ball(0, 0.034, 0.5, (0.2, 0.01, 0.2), S.RED, n=21, rows=5)
    for i in range(3):
        q.ball(0.1 * cos(2.1 * i), 0.044, 0.5 + 0.1 * sin(2.1 * i), (0.04, 0.008, 0.04), S.GOLD, n=9, rows=5)
    for s in (-1, 1):
        k.box(0.5 * s, 0.06, 0, 0.02, 0.12, 1.0, "#d8bc88")
        k.box(0.4 * s, 0.06, 0.505, 0.06, 0.08, 0.01, "#a9713f")
    if lid > 0.05:
        P.pizza(m, k.at(0, 0.1, 0), R=k.R, s=0.95)


def porch(m, t):
    door = S.STREET + V(-3.2, 0.12, -4.5)
    o = go(t, (10.35, 0.0), (10.7, 1.0))
    if o > 0.02:
        EFFECTS["portal"].draw(m, door + V(0, 0.15, -0.12), t, s=1.03, open=max(0.3, ease(10.3, 10.65, t)))
    S.leaf(m, door + V(0, 0, 0.12), open=o, colour="#7a4a2c")
    pull = ease(10.85, 11.4, t) ** 1.6
    walk = 1 - ease(9.7, 9.9, t)
    x = go(t, (9.2, 1.5), (9.85, 0.28))
    base = door + V(x, -0.12 * (x > 1), 1.75)
    at = base + (door + V(0.05, 0.9, -0.9) - base) * pull
    knock = abs(sin(15 * (t - 9.75))) * bump(t, 9.75, 9.85, 10.3, 10.4)
    s = 8 * t
    if pull < 0.97:
        feet = [(at + V(0.42 * cos(s + (d > 0) * pi) * walk + 0.18 * d, max(0, sin(s + (d > 0) * pi)) * 0.25 * walk, 0) + V(0.15 * d, 0.9 + 0.25 * sin(20 * t + d), 1.35) * min(1, 2.2 * pull), None, rot(pi)) for d in (1, -1)]
        hb = at + V(0.42, 2.3, -0.75 - 0.25 * knock) if t < 10.45 else at + V(0.75, 2.9 + 0.2 * sin(25 * t), 0.2 + 0.4 * pull)
        ha = at + V(-0.5, 1.55, -0.45)
        yaw = go(t, (9.65, -pi / 2), (9.85, -pi - 0.75))
        pose(m, t, courier, at, yaw, turn=go(t, (9.85, 0.0), (10.0, -0.45), (10.5, -0.2), (10.8, -1.1)), lean=0.05 + 0.75 * pull, feet=feet, hands=[ha, hb], expression=mood(t, [(0, "smile"), (10.5, "shock")]), id="courier")
        box_of_pizza(m, at + V(-0.62, 1.5, -0.35), 0.1, R=rot(0.1) @ tilt(0.5 * pull))
    EFFECTS["speed_lines"].draw(m, door + V(0, 1.8, 1.4), t - 10.9, s=1.0)
    if t > 9.75 and t < 10.4:
        i = int((t - 9.75) / 0.21)
        EFFECTS["hit"].draw(m, door + V(0.7, 2.4, 0.35), t - 9.82 - 0.21 * i, s=0.4)


# ---------- 5. Пірати ----------
def ship(m, t):
    O = S.SHIP
    door = O + V(-0.3, 0, -1.9)
    EFFECTS["portal"].draw(m, door + V(0, 0.15, -0.12), t, s=1.02)
    S.leaf(m, door + V(0, 0, 0.13), open=1.0, colour="#7a4a2c")
    party = ease(14.0, 14.3, t)
    # Кур'єр вилітає, піднімає руки, стає своїм.
    z = go(t, (11.4, -1.7), (11.95, 0.75))
    hop = 1.0 * sin(pi * min(1, max(0, (t - 11.45) / 0.5)))
    new = t > 14.86
    who = recruit if new else courier
    track = [(0, "gasp"), (0.9, "panic"), (2.3, "shrug"), (2.95, "idle"), (3.35, "cheer")]
    marks = len(m.contacts)
    act(m, t - 11.55, who, track, O + V(-0.25, 0.0 + hop, z), 0.0, id="courier",
        expression=mood(t, [(0, "shock"), (12.1, "fear"), (13.8, "surprised"), (15.0, "joy")]))
    if t < 11.97:  # ще летить: ноги не на палубі
        del m.contacts[marks:]
    EFFECTS["dust"].draw(m, O + V(-0.25, 0.05, 0.75), t - 11.95, s=0.9)
    EFFECTS["dust"].draw(m, O + V(-0.25, 2.2, 1.1), t - 14.8, s=0.8, colour="#fff6d8", life=0.4)
    EFFECTS["sparkles"].draw(m, O + V(-0.25, 2.8, 0.9), t - 14.86)
    # Пірати: шаблі до кур'єра, потім свято.
    for spec, x, z, yaw, side, name in ((pirate, -2.0, 0.9, 1.3, 1, "p1"), (mate, 0.95, -0.95, -0.7, -1, "p2")):
        at = O + V(x, 0, z)
        threat = 1 - ease(13.6, 13.9, t)
        jab = 0.12 * sin(9 * t + x)
        fwd = V(sin(yaw), 0, cos(yaw))
        right = V(cos(yaw), 0, -sin(yaw))
        up = abs(sin(7.5 * t + x)) * party
        hand = at + (0.55 * side + 0.0) * right + V(0, 2.2, 0) + (0.72 + jab) * fwd
        high = at + 0.62 * side * right + V(0, 3.75 + 0.2 * up, 0) + 0.15 * fwd
        hand = high + (hand - high) * threat
        other = at - 0.62 * side * right + V(0, 1.6 + 2.0 * party, 0) + 0.25 * fwd
        jump = V(0, 0.32 * up, 0)
        feet = [(at + jump + 0.2 * d * right + 0.05 * d * fwd, None if party > 0 else 1, rot(yaw)) for d in (-1, 1)]
        pose(m, t, spec, at + jump, yaw, turn=0.1 * sin(3 * t), lean=0.12 * threat, feet=feet, hands=[other, hand + jump] if side > 0 else [hand + jump, other], id=name,
             expression=mood(t, [(0, "angry"), (13.55, "surprised"), (14.0, "laugh")]))
        P.sword(m, hand + jump, R=rot(yaw) @ tilt(1.35 * threat + 0.1 * (1 - threat)) @ roll(0.2 * side * (1 - threat)))
    # Капітан: спершу хмуриться, на «взяли» забирає піцу.
    C = O + V(1.45, 0, 1.55)
    yaw = go(t, (13.4, -1.0), (14.0, -0.35))
    take = ease(13.45, 13.85, t)
    fwd, right = V(sin(yaw), 0, cos(yaw)), V(cos(yaw), 0, -sin(yaw))
    held = C + V(0, 1.75 + 0.75 * bump(t, 14.0, 14.3, 15.6, 15.9), 0) + 0.85 * fwd
    start = O + V(0.1, 1.55, 1.55) if t > 12.0 else O + V(0.1, 1.55 + hop, z + 0.8)
    pizza = start + (held - start) * take + V(0, 0.5 * sin(pi * take), 0)
    reach = C + V(0, 1.75, 0) + 0.75 * fwd
    folded = [C + 0.3 * right * d + V(0, 1.95, 0) + 0.5 * fwd for d in (1, -1)]
    hands = [folded[i] + (pizza + 0.42 * right * d + V(0, 0.02, 0) - folded[i]) * ease(13.2, 13.5, t) for i, d in enumerate((-1, 1))]
    turning = 13.38 < t < 14.02  # переступає, поки повертається
    feet = [(C + 0.194 * d * right + 0.056 * d * fwd + V(0, 0.14 * max(0, sin(21 * (t - 13.4) + (d > 0) * pi)) * bump(t, 13.4, 13.5, 13.9, 14.0), 0), None if turning else 1, rot(yaw)) for d in (-1, 1)]
    pose(m, t, skipper, C, yaw, feet=feet, turn=0.08 * sin(2 * t), nod=go(t, (13.8, -0.05), (14.1, 0.2), (14.9, 0.0)), hands=hands, id="captain", expression=mood(t, [(0, "angry"), (12.6, "smug"), (13.7, "joy")], blinks=(13.0,)))
    box_of_pizza(m, pizza, yaw if take > 0.5 else 0.0, lid=ease(13.8, 14.15, t))
    EFFECTS["hearts"].draw(m, C + V(0, 3.6, 0.3), t - 13.95)
    if t > 14.0:
        EFFECTS["confetti"].draw(m, O + V(0, 0, 0.5), t - 14.0)


# ---------- 6–7. Собака й океан ----------
FISHES = [(-1.9, 1.2, -3.3, 1.6, "#f29a3a"), (-0.8, 0.75, -3.0, 1.3, "#f0647a"), (0.5, 0.95, -3.4, 1.5, "#ffd84a"), (1.7, 1.35, -3.1, 1.4, "#6ad0b8"), (-1.3, 2.35, -4.3, 1.8, "#b48ae0"), (0.1, 2.0, -4.6, 1.6, "#f47a4a"), (1.5, 2.5, -4.4, 1.9, "#5aa8f0"), (-2.7, 2.9, -5.2, 1.7, "#f2c84a"), (2.7, 3.2, -5.2, 1.6, "#f08fb0")]


def sea_life(m, t):
    """Риби спершу плавають, потім стають рядами перед дверима й дивляться."""
    gather = ease(17.6, 19.3, t)
    for i, (x, y, z, s, c) in enumerate(FISHES):
        a = 0.9 * t + 2.1 * i
        swim = V(3.6 * cos(a), 1.9 + 1.1 * sin(1.7 * i) + 0.3 * sin(2 * a), -4.6 + 1.7 * sin(a))
        seat = V(x + 0.06 * sin(3 * t + i), y + 0.1 * sin(2.4 * t + 1.7 * i), z)
        p = swim + (seat - swim) * gather
        way = np.arctan2(-(-1.7 * cos(a)) * -1, -3.6 * sin(a)) if gather < 0.5 else None
        yaw = -np.arctan2(1.7 * cos(a), -3.6 * sin(a))
        face = -np.arctan2(0.6 - z, -x)
        d = (face - yaw + pi) % (2 * pi) - pi
        P.fish(m, S.HOME + p, yaw + d * gather + 0.12 * sin(9 * t + i), s * 1.15, colour=c)
    P.octopus(m, S.HOME + V(2.3, 0.1 + 0.1 * sin(2 * t), -4.3), -0.6, 0.95, t=t)
    P.popcorn(m, S.HOME + V(1.2, 0.0 + 0.08 * sin(2 * t), -4.9), 0.4, 1.0)
    P.shark(m, S.HOME + V(-7.5 + 0.55 * (t - 16), 5.0 + 0.2 * sin(t), -11), 0.1, 1.0, t=t)
    P.whale(m, S.HOME + V(9 - 0.4 * (t - 16), 7.5, -24), pi, 1.5, t=t, spout=False)
    for i, (x, z) in enumerate(((-3.6, -3.2), (4.6, -4.5), (3.0, -2.2))):
        EFFECTS["bubbles"].draw(m, S.HOME + V(x, 0, z), t + i, s=1.3, height=5.0)


def dog(m, t):
    at = S.HOME + V(0, 0, 0.05)
    o = go(t, (16.95, 0.0), (17.3, 1.0))
    S.leaf(m, at, open=o, colour="#c9603a")
    if o > 0.02:
        S.water_edge(m, t)
        sea_life(m, t)
    up = bump(t, 15.5, 15.8, 16.65, 16.95)
    paw = 0.07 * sin(26 * t) * up
    back = go(t, (16.9, 1.55), (17.35, 2.35))
    R = rot(pi / 2 + 0.12 * sin(30 * t) * bump(t, 16.4, 16.6, 16.9, 17.0)) @ roll(0.62 * up + paw)
    sit = t > 17.75
    P.dog(m, S.HOME + V(0.05, 0.42 * up, back), R=R, s=1.12, t=t * (1.4 if t < 17.2 else 0.5), sit=sit)
    EFFECTS["exclaim"].draw(m, S.HOME + V(0, 1.9, back - 0.4), t - 17.4, s=0.85)


def fish(m, t):
    at = S.HOME + V(0, 0, 0.05)
    S.leaf(m, at, open=1.0, colour="#c9603a")
    S.water_edge(m, t)
    sea_life(m, t)
    tilt_ = 0.32 * bump(t, 20.35, 20.6, 21.1, 21.35) - 0.26 * bump(t, 21.3, 21.55, 22, 23)
    P.dog(m, S.HOME + V(0, 0, 1.15), R=rot(pi / 2) @ tilt(tilt_ * 0.7), s=1.2, t=t * 0.8, sit=True)
    EFFECTS["question"].draw(m, S.HOME + V(0.1, 2.35, 1.0), t - 20.45, s=0.8)


def hero_path(t):
    """Де стоїть герой у коридорі (x, z) і куди дивиться."""
    x = go(t, (21.0, 1.5), (24.1, 2.0), (24.75, 4.72), (25.3, 4.95), (25.6, 5.75), (26.75, 5.75), (27.0, 5.35), (27.6, 5.3), (29.0, 7.95), (29.4, 7.95), (29.75, 7.35), (31.55, 7.5), (31.95, 8.75))
    z = go(t, (24.1, 2.3), (24.75, 1.95), (25.0, 1.95), (25.6, 1.75), (27.6, 2.0), (29.0, 2.75), (31.6, 2.6), (32.25, -1.0))
    yaw = go(t, (21, 0.15), (24.0, 0.2), (24.25, pi / 2), (24.6, pi / 2), (24.85, pi - 0.25), (25.95, pi - 0.25), (26.2, 2 * pi - 0.3), (26.75, 2 * pi - 0.3), (26.98, 3 * pi - 0.25), (27.2, 3 * pi - 0.25), (27.5, 2 * pi + 0.35), (27.75, 2.5 * pi), (28.95, 2.5 * pi), (29.2, 3 * pi + 0.35), (30.15, 3 * pi + 0.35), (30.4, 4 * pi - 0.1), (31.3, 4 * pi - 0.1), (31.55, 5 * pi))
    return x, z, yaw


# ---------- 8. Коридор до кінця ----------
def corridor(m, t):
    H = S.HALL
    # Двері 7 і єті за ними.
    o7 = go(t, (25.02, 0.0), (25.32, 1.0), (27.05, 1.0), (27.22, 0.0))
    S.leaf(m, H + V(S.SEVEN, 0, 0.05), open=o7, colour=S.RED, number="7")
    S.leaf(m, H + V(S.BATH, 0, 0.05), open=0.0, colour="#e8f0f4")
    if o7 > 0.01:
        S.yeti(m, H + V(S.SEVEN + 0.1, -0.1, -1.55), 0.12, 0.74, t, wave=bump(t, 25.35, 25.6, 26.9, 27.2), look=0.15, blink=bump(t, 26.5, 26.58, 26.62, 26.7))
        drift(m, t, H + V(S.SEVEN, 2.0, -0.8), (0.2, -0.4, 3.6), 60, (1.6, 3, 1), 0.035, 3, fade=o7)
    # Шафа.
    oc = go(t, (29.1, 0.0), (29.75, 1.0), (32.22, 1.0), (32.38, 0.0), (35.7, 0.0), (36.0, 0.62), (37.2, 0.62), (37.32, 0.0))
    after = max(0, t - 32.38)
    rattle = sin(60 * after) * np.exp(-6 * after) if t > 32.38 else 0
    late = max(0, t - 37.32)
    rattle += sin(60 * late) * np.exp(-8 * late)
    C = H + V(S.CLOSET, 0, 0)
    S.closet_doors(m, C, oc, shake=2.5 * rattle)
    spin = go(t, (33.25, 0.0), (34.72, 1.0))
    S.flip_sign(m, C + V(0, 4.02 + 0.55, 1.28), angle=5 * pi * spin, wobble=0.09 * rattle + 0.05 * sin(40 * t) * bump(t, 33.0, 33.2, 34.4, 34.75))
    if t > 35.6 and oc > 0.02:  # господар туалету
        sip = bump(t, 36.2, 36.45, 36.95, 37.1)
        S.yeti(m, C + V(0, 0, go(t, (35.88, -1.1), (36.15, 0.35), (37.02, 0.35), (37.22, -1.1))), 0.0, 0.8, t, sip=sip, look=0.05, look_down=0.12 - 0.15 * sip, blink=bump(t, 36.3, 36.45, 36.9, 37.05))
    elif oc > 0.05:
        EFFECTS["sparkles"].draw(m, C + V(0, 2.2, -1.6), t - 29.4, s=1.3)
        k = Kit(m, C + V(0, 2.0, -3.3))
        for i in range(12):  # сяйво навколо унітаза
            a = i * pi / 6 + 0.35 * t
            k.rod((1.15 * cos(a), 1.3 * sin(a), 0), ((1.75 + 0.2 * (i % 2)) * cos(a), (2.0 + 0.2 * (i % 2)) * sin(a), 0), 0.05, "#fff0a8", GLOW, 7)
    if t > 32.38:
        EFFECTS["dust"].draw(m, C + V(0, 0.1, 1.6), t - 32.4, s=1.3)
        EFFECTS["bang"].draw(m, C + V(0, 3.05, 1.7), t - 32.4, text="ГРЮК!", s=1.05, life=0.6)
        drift(m, t, C + V(0, 0.35, 1.15), (-0.4, 0.3, 2.6), 46, (2.0, 0.5, 0.2), 0.04, 7, fade=ease(34.6, 35.2, t))
    r = max(0.0, t - 34.9)
    if r > 0:
        far = 1.55 * ease(0, 1.5, r)
        S.paper_roll(m, C + V(0.2 + 0.0 - far, 0.01, 1.75), turn=far / 0.26, tail=far)
    # Герой.
    if t < 32.3:
        x, z, yaw = hero_path(t)
        o = H + V(x, 0, z)
        move = [ease(24.05, 24.2, t) * (1 - ease(24.65, 24.8, t)), ease(27.55, 27.7, t) * (1 - ease(28.9, 29.05, t)), ease(31.6, 31.7, t)]
        R = rot(yaw)
        need = (1 - ease(24.0, 24.2, t)) + bump(t, 27.3, 27.5, 27.55, 27.7)
        joy = bump(t, 30.3, 30.5, 31.35, 31.5)
        w, sn = sum(move), move[1]
        near = [np.subtract(hero_path(t + e), (x, z, yaw)) for e in (-0.05, 0.05)]
        turning = max(abs(e).max() for e in near) > 1e-4
        swift = min(1.0, max(abs(e[2]) for e in near) / 0.12) * (1 - min(1, w))  # переступає на місці, коли повертається
        ph = (15 if move[2] or move[0] else 9.5) * t
        hop = 0.42 * abs(sin(9.5 * t)) * joy
        jig = 15.5 * t
        feet = []
        for d in (-1, 1):
            q = ph + (d > 0) * pi
            lift = max(0, sin(q)) * (0.3 + 0.12 * sn) * w + max(0, sin(jig + (d > 0) * pi)) * 0.2 * max(need, 0.75 * swift)
            stand = not turning and w < 0.02 and need < 0.02 and joy < 0.02
            feet.append((o + R @ V((0.19 - 0.12 * need) * d, 0, 0.42 * cos(q) * w) + V(0, lift + hop, 0), 9 if stand else None, R))
        base = [R @ V(0.62 * d, 1.45, 0.12) for d in (-1, 1)]
        squeeze = [R @ V(0.1 * d, 1.22, 0.36) for d in (-1, 1)]
        creep = [R @ V(0.42 * d, 2.15 + 0.12 * sin(ph + d), 0.75) for d in (-1, 1)]
        high = [R @ V(0.75 * d, 3.7 + 0.15 * sin(19 * t + d), 0.25) for d in (-1, 1)]
        hands = [o + V(0, hop, 0) + b + (s - b) * min(1, need) + (c - b) * sn + (h - b) * joy for b, s, c, h in zip(base, squeeze, creep, high)]
        hold7 = bump(t, 24.75, 24.98, 25.35, 25.6) + bump(t, 26.75, 27.0, 27.2, 27.35)
        grip = S.handle(H + V(S.SEVEN, 0, 0.05), o7)
        arm = grip - (o + V(0, 2.0, 0))  # рука не довша за справжню: далі двері летять самі
        grip = o + V(0, 2.0, 0) + arm * min(1, 1.3 / np.linalg.norm(arm))
        hands[1] = hands[1] + (grip - hands[1]) * hold7
        knob = bump(t, 28.95, 29.1, 29.3, 29.55)
        hands[1] = hands[1] + (C + V(0.12, 2.15, 1.35) - hands[1]) * knob
        bob = -0.12 * need * (1 + sin(2 * jig)) / 2 - 0.12 * sn + hop / 1.0
        look = go(t, (24.8, 0.0), (25.0, -0.35), (25.9, 0.3), (26.25, 0.0), (26.9, 0.0), (27.2, 0.0), (27.7, -0.5), (28.8, -0.6), (29.2, 0.45), (30.1, 0.5), (30.3, 0.0))
        pose(m, t, sleepy, o + V(0, hop, 0), yaw, turn=look, nod=0.1 * need + 0.06 * sin(4 * t), lean=0.16 * need + 0.2 * sn + 0.22 * (move[0] + move[2]), bank=0.07 * sin(jig) * need, bob=bob - hop, feet=feet, hands=hands, id="sleepy",
             expression=mood(t, [(0, "fear"), (24.2, "determined"), (25.3, "shock"), (26.2, "cry"), (27.3, "rage"), (27.75, "scared"), (29.4, "surprised"), (30.2, "joy")], blinks=(23.4, 28.4)))
        EFFECTS["sweat"].draw(m, o + V(0, 2.7, 0), t - 22.0) if t < 24.4 or 26.2 < t < 28.8 else None
        EFFECTS["hearts"].draw(m, o + V(0, 3.4, 0), t - 30.4)


BY = dict(bath=bath, snow=snow, fridge=fridge, porch=porch, ship=ship, dog=dog, fish=fish, hall=corridor)


def animate(m, t):
    BY[m.shot](m, t)


def at(o, *keys, far=1.0):
    """Ключі камери у координатах місця; far відсуває камеру від точки, на яку вона дивиться."""
    return [(t, tuple(np.asarray(a) + far * (np.asarray(e) - a) + o), tuple(np.asarray(a) + o), *rest) for t, e, a, *rest in keys]


shots = [
    Shot("bath", 0, at(S.HALL + V(S.BATH, 0, 0), (-0.3, (5.2, 2.6, 5.6), (0.15, 2.3, 0.9), 47), (0.45, (4.8, 2.5, 5.3), (0.15, 2.2, 0.7), 47), (1.3, (3.2, 2.3, 4.6), (0.1, 2.0, -0.4), 49), (1.6, (2.6, 2.2, 4.2), (0.1, 1.9, -1.0), 49)),
         light="day", shadow=(tuple(S.HALL + V(S.BATH, 0, 0)), 14), sd=0.16),
    Shot("snow", SNOW, at(S.SNOW, (1.2, (-0.7, 3.4, 8.4), (-0.8, 1.6, 0.4), 50), (1.8, (-0.4, 3.3, 7.8), (0.1, 1.6, 0.8), 50), (2.5, (-0.3, 2.5, 8.2), (0.45, 2.3, 0.8), 52), (3.3, (0.5, 3.0, 6.7), (1.5, 3.1, 0.9), 46), (4.8, (0.9, 3.3, 5.6), (1.6, 3.5, 0.9), 42), far=1.4),
         light="noon", shadow=((0, 0, 0), 16), sd=0.16),
    Shot("fridge", FRIDGE, at(S.FRIDGE, (4.6, (-0.9, 2.9, 7.4), (-0.95, 2.35, 0.4), 49), (5.3, (-0.8, 2.8, 6.8), (-0.8, 2.4, 0.4), 49), (6.6, (-0.6, 2.8, 5.9), (-0.7, 2.6, 0.4), 49), (7.2, (-0.6, 2.8, 6.2), (-0.75, 2.6, 0.4), 49), (9.5, (-0.7, 2.9, 5.7), (-0.75, 2.75, 0.4), 48), far=1.5),
         light="indoor", shadow=(tuple(S.FRIDGE), 12), sd=0.2),
    Shot("porch", PORCH, at(S.STREET + V(-3.2, 0, -4.5), (9.3, (3.4, 2.6, 6.8), (0.6, 2.1, 0.8), 48), (10.3, (2.9, 2.5, 5.8), (0.3, 2.1, 0.6), 47), (10.8, (2.5, 2.4, 5.6), (0.2, 2.1, 0.4), 48), (11.6, (0.9, 2.1, 3.0), (0.05, 1.9, -0.4), 52), far=1.4),
         light="day", shadow=(tuple(S.STREET + V(-3.2, 0, -3)), 14), sd=0.14),
    Shot("ship", SHIP, at(S.SHIP, (11.4, (0.2, 2.0, 7.6), (-0.2, 1.9, 0), 50), (12.2, (-0.6, 2.2, 8.4), (-0.1, 2.1, 0.4), 50), (13.3, (-0.9, 2.4, 7.6), (0.2, 2.2, 0.6), 49), (13.9, (-0.2, 2.5, 6.6), (0.6, 2.3, 0.9), 48), (14.7, (0.4, 2.3, 7.2), (0.0, 2.4, 0.6), 50), (15.95, (0.3, 1.5, 7.9), (-0.1, 2.7, 0.6), 53), far=1.42),
         light="day", shadow=((1200, 0, 0), 15), sd=0.2),
    Shot("dog", DOG, at(S.HOME, (15.7, (2.4, 2.1, 6.6), (0.1, 1.5, 0.8), 46), (16.9, (1.9, 1.9, 6.2), (0.05, 1.6, 0.5), 46), (17.7, (1.2, 2.0, 6.6), (0.0, 1.9, -0.6), 48), (18.6, (0.5, 2.3, 5.4), (0.0, 2.0, -1.5), 49), (19.45, (0.15, 2.45, 3.3), (0.0, 2.2, -3), 52)),
         light="indoor", shadow=((1600, 0, 0), 14), sd=0.18),
    Shot("fish", FISH, at(S.HOME, (19.2, (-2.2, 2.4, -12.5), (0.3, 1.8, -1.0), 50), (20.4, (-1.5, 2.2, -11.2), (0.3, 1.75, -0.6), 46), (22.0, (-0.6, 2.0, -9.8), (0.1, 1.7, 0), 40)),
         light="sea", shadow=((1600, 0, -3), 15), sd=0.22),
    Shot("hall", HALL, at(S.HALL, (21.8, (1.9, 2.3, 10.2), (1.7, 1.9, 1.6), 46), (23.6, (2.0, 2.4, 8.4), (2.0, 2.0, 1.8), 46), (24.7, (4.4, 2.5, 9.2), (4.4, 2.1, 1.0), 47), (25.7, (4.5, 2.5, 8.9), (5.0, 2.2, 0.0), 49), (27.1, (4.7, 2.5, 8.4), (5.0, 2.25, 0.0), 49),
                             (28.0, (7.0, 2.5, 8.0), (6.0, 2.1, 1.8), 47), (29.0, (7.2, 2.6, 8.4), (8.3, 2.3, 1.2), 50), (30.0, (8.7, 2.7, 8.6), (8.1, 2.4, 0.0), 53), (31.4, (8.8, 2.7, 8.4), (8.15, 2.45, 0.0), 53), (32.5, (8.8, 2.8, 8.9), (8.8, 2.75, 1.0), 50),
                             (33.4, (8.8, 4.0, 6.2), (8.8, 4.1, 1.2), 46), (35.0, (8.8, 4.35, 5.9), (8.8, 4.3, 1.2), 44), (35.9, (8.8, 3.6, 7.8), (8.75, 3.15, 1.2), 49), (37.8, (8.8, 3.5, 7.2), (8.75, 3.2, 1.2), 48)),
         light="day", shadow=(tuple(S.HALL + V(6, 0, 0)), 15), sd=0.22),
]

scene = Scene(LENGTH, shots, S.world, animate, cast=(sleepy, woman, astro, courier, pirate, mate, skipper, recruit), cues=(), music=0, max_cuts=8)
