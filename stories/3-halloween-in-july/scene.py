"""Halloween in July. One take in the desert. Nobody knocked in October, so they knock now."""
import sys
from math import cos, pi, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "concepts"))

import desert as D
import numpy as np
from cast import FIN, HANK, MILO, PICO, TIN, box_helmet, gear, shark_head, taco, taco_hat, tin_chest, tin_head
from tools import Voice, fx, path, pivot

from engine import props as P
from engine.animation import mood
from engine.animation.react import beat
from engine.camera import Shot
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.framing import direct
from engine.kit import CLOTH, GLOW, SHINY, Kit
from engine.life import living
from engine.lips import Lips
from engine.moves import act
from engine.scene import Scene

v = Voice(__file__)
at, done = v.at, v.done
LENGTH = at("july") + 3.0
lips = Lips(__file__)

KNOCK, OPEN = at("door", "knocks"), done("door") - 0.55
NIGHT, POP, AGAIN = at("ghost") + 0.1, at("ghost", "ghost") - 0.15, at("two") - 0.55
ROBOT, SHARK, TACO = at("robot", "robot") - 0.55, at("robot", "shark") - 0.5, at("robot", "taco") - 0.45
POCKETS, EMPTY = at("candy", "any") - 0.1, at("dontwant", "nobody") + 0.5
POINT, LOOK = at("points", "points") - 0.2, at("points", "dusty") - 0.2
TEAR, SMILE = at("july", "october"), at("july", "so") - 0.1

M = V(-0.95, 0, 0.75)
STEP = V(0.55, 0.68, -1.3)
BOWL = V(2.02, 0, -0.85)
G, R_, S_, T_ = V(-1.95, 0, -0.35), V(-3.45, 0, -0.35), V(-3.3, 0, 0.95), V(-2.15, 0, 1.75)
FAR = V(-7.6, 0, -4.4)
SKY = V(-9, 9, -22)
BURSTS = [(0.05, -7, "#ffd84a"), (1.1, -12, "#ff6a5a"), (2.5, -19, "#6fd0ff"), (3.0, -24, "#ff6a5a"), (3.5, -16, "#ffd84a"), (4.1, -21, "#9aff8a"), (4.7, -26, "#ff9ad0"), (8.4, -9, "#ffd84a"), (12.4, -8, "#6fd0ff"), (18.3, -10, "#ff9ad0"), (22.6, -12, "#9aff8a"),
          (24.3, -8, "#ffd84a"), (29.0, -10, "#ff6a5a"), (at("july") - 0.5, -11, "#ffd84a"), (SMILE - 0.7, -7, "#ff6a5a"), (SMILE - 0.3, -12, "#6fd0ff"), (SMILE, -4.5, "#ffd84a"), (SMILE + 0.35, -9, "#ff9ad0"), (SMILE + 0.7, -14, "#9aff8a")]


def world(m):
    k = Kit(m)
    D.trailer(m, open_=False)
    D.candybowl(Kit(m, BOWL, 0.0, 1.08))
    # quiet traces of somebody who lives alone: one chair, one cup, one boot print line
    P.cup(m, V(4.55, 0.95, 0.9), 0.4, s=0.8, colour="#2f9a9a")
    for i in range(9):
        k.ball(-4.2 + 0.16 * i, 0.02, 3.9 + 0.25 * sin(i), (0.1, 0.012, 0.16), "#8f5a3c")
    gr = np.random.default_rng(2)
    for i in range(90):
        x, z = gr.uniform(-9, 9), gr.uniform(0.9, 7)
        k.ball(x, 0.02, z, gr.uniform(0.03, 0.09) * V(1, 0.6, 1), ("#a8654a", "#c98a62", "#8f5a3c")[i % 3], n=9, rows=6)
    for i in range(16):  # dry tufts
        x, z = gr.uniform(-8, 8), gr.uniform(2.6, 7)
        for j in range(7):
            a = gr.uniform(0, 2 * pi)
            k.path([(x, 0, z), (x + 0.12 * cos(a), 0.25, z + 0.12 * sin(a)), (x + 0.3 * cos(a), gr.uniform(0.3, 0.5), z + 0.3 * sin(a))], [0.02, 0.016, 0.003], ("#b59a5a", "#9a8a4a")[j % 2], CLOTH, n=6)

    def life(m, t):
        k = Kit(m)
        for i in range(8):  # moths round the lamp
            a, h = 2.3 * t + 0.8 * i, 0.3 * sin(1.7 * t + i)
            k.ball(0.5 + 0.55 * cos(a + i), 4.0 + h, -0.75 + 0.35 * sin(1.3 * a), (0.035, 0.012 + 0.02 * abs(sin(19 * t + i)), 0.03), "#efe6d0", CLOTH, n=7, rows=5)
        u = (0.19 * t + 0.1) % 1  # a tumbleweed
        x = -13 + 26 * u
        q = k.sub(x, 0.42 + 0.16 * abs(sin(5 * t)), -6.2 + 0.0 * u, R=roll(-3.1 * t))
        for i in range(9):
            b = i * 0.7
            q.path([0.4 * V(cos(a) * cos(b), sin(a), cos(a) * sin(b)) for a in np.linspace(0, 2 * pi, 13)], 0.018, "#a8864a", CLOTH, n=5)

    living(m, life)


def sparkler(m, p, t, seed):
    k = Kit(m, p)
    k.rod((0, 0, 0), (0, 0.45, 0), 0.012, "#8f939f")
    g = np.random.default_rng(int(t * 15) * 7 + seed)
    k.ball(0, 0.46, 0, 0.05, "#fff3c0", GLOW, n=9, rows=6)
    for i in range(12):
        d = g.normal(size=3)
        d /= np.linalg.norm(d)
        r = g.uniform(0.1, 0.32)
        k.rod(V(0, 0.46, 0) + d * 0.05, V(0, 0.46, 0) + d * r, 0.009, ("#ffe27a", "#fff3c0")[i % 2], GLOW)


def bucket(m, hand, t, yaw=0.3, s=0.56, flip=0.0, seed=0):
    k = Kit(m, hand, yaw, R=rot(yaw) @ roll(pi * flip))
    drop = 0.0
    k.path([(-0.24, -0.16, 0), (-0.18, 0.0, 0), (0, 0.04, 0), (0.18, 0.0, 0), (0.24, -0.16, 0)], 0.015, "#26242e", bend=True)
    P.pumpkin(m, k.at(0, -0.56 * s / 0.58 - 0.06, 0), yaw, s=s, R=rot(yaw) @ roll(pi * flip) if flip > 0.01 else None)


def child(m, t, who, home, side, when, later, yaw, face, **more):
    """Runs in from `side` and stops at home exactly at `when`."""
    go = 0.85
    run = 3.78 * 0.77 * go
    if t < when - go:
        return None
    if t < when:
        return act(m, t, who, [(when - go, "run")], home - V(side * run * 1.0, 0, 0), side * pi / 2, expression="happy", hold=False)
    return pivot(m, t, who, later, home, side * pi / 2, yaw, when, when + 0.27, expression=face, hold=False, **more)


def animate(m, t):
    k = Kit(m)
    m.uniforms["power"] = 0.5  # the bulbs glow, the sand does not burn
    # --- the sky: fireworks, and one whole day that flies by between two nights
    day = ease(NIGHT, NIGHT + 0.45, t) * (1 - ease(NIGHT + 0.65, NIGHT + 1.1, t))
    if 0.001 < day:
        m.uniforms["storm"] = float(0.8 * (1 - day))
        m.uniforms["dawn"] = float(0.8 * 4 * day * (1 - day))
    for i, (s, x, c) in enumerate(BURSTS):
        if 0 <= t - s < 1.8:
            P_ = V(x, 0, -24 - 2 * (i % 3))
            from engine.effects import EFFECTS
            EFFECTS["firework"].draw(m, P_, t - s, s=5.0, colour=c, up=10.5 + 1.6 * (i % 3), seed=i)
    # --- the door
    angle = -2.8 * (ease(OPEN, OPEN + 0.45, t) * (1 - ease(NIGHT - 0.25, NIGHT + 0.15, t)) + ease(AGAIN, AGAIN + 0.4, t))
    rap = sum(0.02 * sin(pi * np.clip((t - s) / 0.09, 0, 1)) for s in (KNOCK, KNOCK + 0.22, KNOCK + 0.44))
    D.door(m, angle - rap)
    # --- Milo
    no = 0.5 * sin(11 * (t - at("bucks", "shakes"))) * ease(at("bucks", "shakes") - 0.1, at("bucks", "shakes") + 0.1, t) * (1 - ease(at("bucks", "head") + 0.15, at("bucks", "head") + 0.45, t))
    no += 0.42 * sin(10 * (t - at("dontwant"))) * ease(at("dontwant"), at("dontwant") + 0.2, t) * (1 - ease(at("dontwant") + 1.1, at("dontwant") + 1.4, t))
    mf = mood(t, [(0, "happy"), (KNOCK - 0.6, "determined"), (at("trick") - 0.1, "joy"), (at("month") + 1.2, "surprised"), (at("bucks", "milo") - 0.1, "determined"), (POP - 0.2, "happy"), (ROBOT, "joy"), (at("candy") + 0.6, "neutral"), (POINT - 0.4, "sad"), (at("july") - 0.2, "sad"), (SMILE, "happy")])
    mf = lips(t, mf, who="milo")
    hold_ = lambda s: M + V(0.45, 1.5 + 0.5 * ease(at("trick") - 0.05, at("trick") + 0.15, s) * (1 - ease(done("trick") + 0.1, done("trick") + 0.5, s)), 0.35)
    door_ = V(0.1, 2.1, -1.35)
    yaw = 0.72
    a = act(m, t, MILO, [(0, "give"), (at("others"), "look_around"), (at("door") - 0.2, "idle"), (at("trick") - 0.15, "give"), (at("month"), "idle"), (POP, "idle"), (at("dontwant") + 1.3, "idle"), (at("july") + 0.2, "shrug"), (SMILE, "give")],
            M, yaw, turn=-0.2 + no, expression=mf, hold=False,
            reach=[(KNOCK - 0.5, KNOCK + 0.7, "b", lambda s: M + V(0.62, 1.75, -0.55) + V(0.14, 0.02, -0.14) * sum(sin(pi * np.clip((s - q) / 0.16, 0, 1)) for q in (KNOCK - 0.05, KNOCK + 0.17, KNOCK + 0.39)), "fist"),
                   (POINT, at("still") + 0.6, "b", lambda s: M + V(0.72, 1.55, -0.3), "point")],
            react=[beat(at("others") + 0.2, to=V(-4, 4.5, 6)), beat(at("door") - 0.1, to="front"), beat(at("month") + 0.2, to=V(3, 4.2, 4)), beat(POINT - 0.3, to=V(4, 2.2, 3.5)), beat(at("july") + 0.1, to=V(3, 3.6, 4)), beat(SMILE + 0.9, to="front")])
    box_helmet(gear(m, MILO, a))
    flip = ease(EMPTY, EMPTY + 0.25, t) * (1 - ease(EMPTY + 1.0, EMPTY + 1.3, t))
    bucket(m, a.a + V(0, 0.02, 0.05), t, 0.4, flip=flip)
    # --- Hank
    hf = mood(t, [(0, "neutral"), (OPEN, "angry"), (at("month") + 0.2, "squint"), (at("bucks"), "neutral"), (at("bucks", "shakes"), "surprised"), (AGAIN, "angry"), (at("two"), "smug"), (ROBOT + 0.3, "surprised"), (TACO + 0.2, "shock"), (at("candy") - 0.1, "angry"), (at("dontwant"), "surprised"),
                  (LOOK, "surprised"), (at("still") + 0.4, "sad"), (at("still", "nobody") - 0.1, "cry"), (TEAR, "cry"), (SMILE + 0.35, "happy")])
    hf = lips(t, hf, who="hank")
    hf["lidSad"] *= 1 + 0.6 * ease(at("still") + 0.4, at("still") + 0.8, t) * (1 - ease(SMILE, SMILE + 0.3, t))
    hf["sweat"] = 0  # a drop of sweat on a bald head reads as a white patch
    inside = STEP - V(0, 0, 0.5)
    bill = lambda s: V(0.02, 2.0, -0.55)
    step = 0.5 / (1.68 * 1.02)
    look_kid = beat
    for start, end in ((OPEN + 0.2, NIGHT), (AGAIN + 0.18, LENGTH + 1)):
        if start <= t < end:
            if t < start + step:
                h = act(m, t, HANK, [(start, "stroll")], inside, 0.0, expression=hf, hold=False)
            else:
                h = pivot(m, t, HANK, [(0, "hips"), (at("month") + 0.1, "scratch_head"), (at("month") + 1.5, "point_up"), (at("bucks") - 0.15, "idle"), (at("bucks", "shakes") + 0.5, "shrug"), (AGAIN, "cross_arms"), (ROBOT + 0.3, "idle"), (TACO + 0.2, "gasp"), (at("candy") - 0.1, "argue"), (POCKETS - 0.2, "shrug"), (at("dontwant"), "idle"),
                                     (at("still") + 0.5, "slump"), (TEAR, "idle"), (SMILE + 0.3, "hips")],
                        STEP, *((0.0, 0.4, LOOK, LOOK + 0.27) if t < SMILE - 0.1 else (0.4, -0.12, SMILE, SMILE + 0.27)), expression=hf, hold=False,
                        reach=[(at("bucks") + 0.25, at("bucks", "shakes") + 0.45, "a", bill, "pinch"), (TEAR - 0.1, SMILE + 0.2, "b", lambda s: STEP + V(0.14, 2.28 + 0.03 * sin(9 * s), 0.52), "soft")],
                        react=[beat(OPEN + 0.7, to=M + V(0, 1.8, 0.4)), beat(at("month") + 0.3, to=V(0.4, 4.7, 0.6)), beat(at("month") + 1.3, to=M + V(0, 1.8, 0.4)), beat(at("two") - 0.2, to=G + V(0, 1.7, 0.5)), beat(at("two", "two"), to=M + V(0, 1.8, 0.4)), beat(ROBOT + 0.3, to=R_ + V(0, 1.7, 0.4)), beat(SHARK + 0.4, to=S_ + V(0, 1.7, 0.4)), beat(TACO + 0.3, to=T_ + V(0, 1.7, 0.4)),
                               beat(at("candy"), to=M + V(0, 1.8, 0.4)), beat(LOOK, to=BOWL + V(0, 1.5, 0.6)), beat(at("still", "nobody") + 0.3, to=V(0.5, 0.2, 1.0)), beat(at("july") - 0.1, to=M + V(0, 1.8, 0.4))])
                if at("bucks") + 0.1 < t < at("bucks", "shakes") + 0.6:
                    P.money(m, h.a + V(-0.05, 0.1, 0.05), 0.2, amount="5", s=0.85)
                if POCKETS < t < at("points"):  # two empty pockets and a moth
                    u = ease(POCKETS, POCKETS + 0.2, t) * (1 - ease(at("points") - 0.4, at("points"), t))
                    for s in (-1, 1):
                        q = Kit(m, h.hip + rot(h.yaw) @ V(0.42 * s, -0.02, 0.12), h.yaw, R=rot(h.yaw) @ roll(s * 0.5))
                        q.turn(0, 0, 0, [0.07, 0.11, 0.1, 0.001], [0, -0.16 * u, -0.28 * u, -0.34 * u], "#fbf6e6", CLOTH, n=15)
                    w = t - POCKETS
                    P.butterfly(m, h.hip + V(-0.5 - 0.5 * w, 0.2 + 0.55 * w + 0.12 * sin(9 * w), 0.5 + 0.3 * w), 1.3 * w, s=0.5)
                if TEAR - 0.3 < t < SMILE + 1.2:
                    w = (t - TEAR + 0.3) / 1.2
                    if w < 1:
                        Kit(m, h.head + rot(h.yaw) @ V(-0.2, 0.0 - 0.45 * w, 0.6)).ball(0, 0, 0, (0.045, 0.065, 0.03), "#9fd8f2", SHINY)
    # --- the ghost
    if t > POP:
        u = t - POP
        hop = 0.45 * max(0.0, sin(pi * min(1, u / 0.35))) if u < 0.35 else 0.0
        grow = min(1.0, 0.3 + 0.7 * ease(0, 0.18, u)) + 0.12 * max(0.0, sin(pi * np.clip(u / 0.35, 0, 1)))
        sway = no * 0.7 if at("dontwant") < t < at("dontwant") + 1.5 else 0.06 * sin(1.9 * t)
        wave = ease(at("two", "two") - 0.1, at("two", "two") + 0.1, t) * (1 - ease(done("two") + 0.1, done("two") + 0.4, t)) + ease(SMILE, SMILE + 0.2, t)
        gyaw = lerp(0.25, 0.5, ease(POP + 0.9, POP + 1.3, t)) + sway
        D.ghost(Kit(m, G + V(0, hop + 0.03 * abs(sin(3 * t)), 0), gyaw, 1.02 * grow), t, wave, shut=1.0 if (t * 0.37) % 1 < 0.045 else 0.0)
        fx(m, "dust", G + V(0, 0.1, 0.2), u - 0.3, 0.8)
    # --- a robot, a shark and a taco
    turn = no * 0.9 if t > at("dontwant") - 0.2 else 0.0
    tail = [(at("dontwant") + 1.4, "idle"), (SMILE, "cheer")]
    look = lambda w: [beat(w + 0.4, to=V(3, 3.8, 4)), beat(POINT + 0.3, to=V(4, 2.2, 3.5)), beat(at("july"), to=V(3, 3.6, 4)), beat(SMILE + 0.5, to="front")]
    sad = lambda first: mood(t, [(0, first), (at("candy") + 0.5, "surprised"), (POINT, "sad"), (SMILE, "joy")])
    r = child(m, t, TIN, R_, 1, ROBOT + 0.35, [(0, "dab"), (ROBOT + 1.5, "idle"), *tail], 0.5, sad("happy"), turn=-0.1 + turn, react=look(ROBOT))
    if r is not None:
        tin_head(gear(m, TIN, r))
        up = r.head - r.hip
        tin_chest(Kit(m, r.hip + up * 0.36, r.yaw, 0.92))
        if t > ROBOT + 1.6:
            bucket(m, r.b + V(0, 0.02, 0.02), t, 0.3, s=0.42, flip=flip)
    r = child(m, t, FIN, S_, 1, SHARK + 0.35, [(0, "flex"), (SHARK + 1.3, "idle"), *tail], 0.6, sad("smug"), turn=-0.2 + turn, react=look(SHARK))
    if r is not None:
        shark_head(gear(m, FIN, r))
        if t > SHARK + 1.4:
            bucket(m, r.b + V(0, 0.02, 0.02), t, 0.3, s=0.42, flip=flip)
    r = child(m, t, PICO, T_, 1, TACO + 0.3, [(0, "twist"), (TACO + 1.0, "idle"), *tail], 0.4, sad("joy"), turn=-0.1 + turn, react=look(TACO))
    if r is not None:
        taco_hat(gear(m, PICO, r))
        up = r.head - r.hip
        taco(Kit(m, r.hip + up * 0.12, r.yaw, 0.82))
    # --- far away: all the other kids, backs to us, sparklers up
    if t < 6.5:
        for i, (who, dx, dz) in enumerate(((FIN, -1.3, 0.2), (PICO, 0.0, -0.5), (TIN, 1.2, 0.1))):
            q = act(m, t, who, "cheer" if i != 1 else "big_wave", FAR + V(dx, 0, dz), pi - 0.25 + 0.25 * i, expression="joy", hold=False)
            sparkler(m, q.b, t, i)


mi, ha, ti, fi, pi_ = "Milo", "Hank", "Tin", "Fin", "Pico"
BEATS = [
    (0.0, "full", (mi, V(-1.95, 4.8, -1.0), V(1.75, 4.8, -1.0))),
    (at("others") + 0.15, "medium", (mi, V(-7.9, 2.0, -4.4)), {"side": 40}),
    (at("door") + 0.1, "medium", mi),
    (OPEN + 0.1, "full", (mi, V(0.5, 3.0, -1.4))),
    (at("trick") + 0.1, "medium", mi),
    (at("month") - 0.05, "medium", ha),
    (at("month", "early") - 0.45, "medium", (ha, mi)),
    (at("bucks", "bucks") - 0.2, "close", (ha, V(0.02, 2.0, -0.5))),
    (at("bucks", "milo") - 0.05, "close", mi),
    (NIGHT + 0.35, "full", (mi, V(-1.85, 1.6, 0))),
    (POP + 0.15, "medium", (mi, G + V(0, 1.7, 0.1))),
    (at("two") + 0.1, "medium", ha),
    (at("two", "two") - 0.1, "full", (ha, mi, G + V(0, 1.7, 0))),
    (ROBOT + 0.45, "full", (mi, R_ + V(0, 1.7, 0))),
    (SHARK + 0.4, "full", (mi, R_ + V(0, 1.7, 0), S_ + V(0, 1.7, 0))),
    (TACO + 0.4, "medium", (pi_, mi)),
    (at("candy") + 0.15, "medium", ha),
    (POCKETS + 0.25, "full", (ha, mi)),
    (at("dontwant") + 0.3, "full", (mi, ti, fi, pi_), {"side": 10}),
    (at("points") + 0.15, "medium", mi),
    (LOOK + 0.1, "medium", (ha, BOWL + V(0, 1.4, 0))),
    (at("still") + 0.05, "close", (BOWL + V(0.1, 2.95, -0.7), BOWL + V(-0.1, 1.25, 0.4)), {"side": 6, "eye": 2.2}),
    (at("still", "candy") + 0.1, "close", ha),
    (at("july") + 0.0, "close", mi),
    (TEAR + 0.25, "medium", (mi, ha)),
    (SMILE + 0.5, "full", (mi, ha, G + V(0, 1.7, 0))),
]
if __name__ != "check":
    keys = direct(world, animate, BEATS, LENGTH, fly=0.8, sides=(-14, 42))
    scene = Scene(LENGTH, [Shot("desert", 0, keys, light="moonlit", shadow=((-0.5, 0, 0), 16), sd=0.12)], world, animate, cast=(MILO, HANK, TIN, FIN, PICO), music=0)
