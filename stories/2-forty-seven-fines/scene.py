"""47 Fines. One take on Maple Drive. She never wanted to win: she wanted his signature."""
import sys
from math import cos, pi, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "concepts"))

import numpy as np
import sets as S
from cast import BRAD, DOT, LOU, NORA, clipboard, curlers, gear, glitter, visor
from tools import Voice, fx, path, pivot

from engine import props as P
from engine.animation import mood
from engine.animation.react import beat
from engine.camera import Shot
from engine.core import V, ease, lerp, roll, rot, tilt
from engine.framing import direct
from engine.kit import CLOTH, GLOW, SHINY, Kit, shade
from engine.life import hopscotch, living, steam
from engine.lips import Lips
from engine.moves import act
from engine.scene import Scene

v = Voice(__file__)
at, done = v.at, v.done
LENGTH = done("quit") + 0.45
lips = Lips(__file__)

# --- the moments
STREET, GRASS, BOX = at("fear") - 0.25, at("grass"), at("grass", "ugly")
STAB, LEAP = at("flamingo", "plants") + 0.25, at("fifty") - 0.45
NAIL, TEN = at("ten", "frames"), at("ten", "ten")
RUN = at("perbird") - 0.42
BOOM = done("cannon") + 0.02
FAST, SLIP, SIGN47 = at("faster"), at("blind") + 0.75, at("blind", "without")
FOLD, SHOW = at("noframe") + 0.35, at("quit", "resigned") - 0.35

# --- the places
D0, B0 = V(-0.72, 0, 2.5), V(0.98, 0, 2.6)
D1, BIRD0 = V(-1.3, 0, 2.3), V(-2.3, 0, 2.9)
B1 = V(1.3, 0, 2.75)
D2, NAILED = V(-0.75, 0, -2.9), V(-1.9, 2.35, -3.93)
B2 = V(-2.95, 0, 2.3)
MAIL, TUFT = V(-8.05, 0, 4.75), V(-10.25, 0, 4.75)
LOUS, MOWER = V(-14.6, 0, 1.34), V(-14.5, 0, 2.95)
FENCE = V(8.0, 0, 1.7)
BIRDS = [V(-4.05, 0, 2.6), V(-1.75, 0, 1.3), V(-3.1, 0, 0.9), V(-4.3, 0, 0.5), V(2.45, 0, 1.3), V(3.3, 0, 2.2), V(3.4, 0, 0.4), V(-1.75, 0, -0.5), V(1.85, 0, -0.5), V(-5.2, 0, 1.7)]
TURNED = (0.6, 0.2, -0.3, 0.9, -0.6, -0.9, -0.2, 0.5, -0.5, 1.1)
SLOTS = [V(-4.56 + 0.76 * c, 1.1 + 0.88 * r, -3.93) for c in range(13) for r in range(4) if r == 3 or abs(-4.56 + 0.76 * c) > 1.45]
g = np.random.default_rng(6)
SLOTS = [NAILED] + [p for p in (SLOTS[i] for i in g.permutation(len(SLOTS))) if np.hypot(*(p - NAILED)[:2]) > 0.72]


def hung(t):
    """How many framed fines are on the wall. The film begins near its end."""
    if t < STREET + 0.45:
        return 46
    if t < NAIL + 0.1:
        return 0
    if t < at("mind"):
        return 1
    return int(1 + 11 * (t >= at("mind")) + 34 * ease(FAST, done("faster"), t))


def world(m):
    k = S.suburb(m, porch=False)
    S.bass(k.sub(*MAIL, -0.5))
    S.mower(Kit(m, MOWER, 0.25))
    P.fence(m, FENCE, w=5.0, h=1.5)
    P.hedge(m, V(5.0, 0, 2.3), pi / 2, w=3.2, h=1.1)
    gr = np.random.default_rng(3)
    for i in range(46):  # the criminal tuft of grass
        a, r = gr.uniform(0, 2 * pi), 0.3 * gr.uniform() ** 0.5
        x, z = TUFT[0] + r * cos(a), TUFT[2] + r * sin(a)
        k.path([(x, 0, z), (x + 0.06 * cos(a), 0.5, z + 0.06 * sin(a)), (x + 0.28 * cos(a), gr.uniform(0.75, 1.15), z + 0.28 * sin(a))], [0.03, 0.025, 0.004], ("#6fae45", "#4f8f3a", "#8cc25a")[i % 3], CLOTH)
    hopscotch(k, 3.4, 5.2, 0.9, yaw=pi / 2)  # chalk, a garden hose, a gnome: somebody lives here
    k.path([(-3.7 + 0.5 * cos(a), 0.1 + 0.012 * a, -1.0 + 0.4 * sin(a)) for a in np.linspace(0, 6 * pi, 60)], 0.045, "#3f9a63", SHINY)
    k.turn(3.55, 0.0, -1.0, [0.2, 0.24, 0.16], [0, 0.3, 0.5], "#3f6aa8")
    k.ball(3.55, 0.62, -1.0, 0.17, "#f0c8a8"); k.turn(3.55, 0.7, -1.0, [0.2, 0.001], [0, 0.45], "#c2303a", CLOTH)
    k.ball(3.55, 0.52, -0.87, (0.12, 0.16, 0.06), "#fbf6e6", CLOTH)

    def life(m, t):
        q = Kit(m)
        for s in (-1, 1):  # the neighbour's curtains snap shut when Brad comes
            x0 = -14.5 + 3.3 * s
            shut = ease(at("fear", "fears") - 0.25 + 0.12 * (s > 0), at("fear", "fears") + 0.1 + 0.12 * (s > 0), t)
            for d in (-1, 1):
                q.box(x0 + d * lerp(0.82, 0.4, shut), 2.6, -6.1, lerp(0.16, 0.82, shut), 1.7, 0.05, "#e0793a", CLOTH)
        x = -24 + 2.6 * t  # a cloud of one butterfly pair over the lawn
        P.butterfly(m, V(-2.0 + 1.5 * sin(0.5 * t), 2.6 + 0.3 * sin(1.7 * t), -0.6 + 0.6 * cos(0.6 * t)), t, s=0.6)
        sp = q.sub(13.0, 0.1, 1.0)  # a sprinkler next door
        for i in range(7):
            u = (1.4 * t + i / 7) % 1
            a = 0.9 * sin(1.1 * t)
            sp.ball(2.4 * u * sin(a), 1.9 * u * (1 - u) * 2 + 0.1, 2.4 * u * cos(a), 0.05, "#bfe4f2", SHINY, n=9, rows=6)

    living(m, life)


def person(m, t, who, parts):
    """parts: [(from, place, yaw, track, more), ...]: off the picture a person changes place."""
    now = [p for p in parts if t >= p[0]][-1]
    _, o, yaw, track, more = now
    if isinstance(yaw, tuple):
        return pivot(m, t, who, track, o, *yaw, hold=False, **more)
    return act(m, t, who, track, o, yaw(t) if callable(yaw) else yaw, hold=False, **more)


def animate(m, t):
    k = Kit(m)
    # --- the wall
    n = hung(t)
    for i, p in enumerate(SLOTS[:n]):
        hit = NAIL + 0.1 if i == 0 and t < at("mind") else None
        big = 1.35 if i == 0 else 1.0
        born = 0.0
        if t > FAST:
            born = FAST + (done("faster") - FAST) * max(0.0, (i - 11) / 34) ** 1
        pop = 1 + 0.25 * max(0.0, sin(pi * min(1, (t - born) / 0.25))) if t > FAST and i > 11 and t - born < 0.25 else 1
        S.fine(k.sub(*p), amount=("$50", "$75", "$100")[i % 3], R=roll(0.06 * ((7 * i) % 5 - 2)), s=big * pop)
    # --- flamingos
    if t < STREET + 0.45 or t >= STAB - 0.9:
        y = 0.0 if t < STREET + 0.45 else 0.62 * (1 - ease(STAB - 0.22, STAB, t)) + 0.25 * (1 - ease(STAB - 1.0, STAB - 0.5, t))
        S.flamingo(Kit(m, BIRD0 + V(0, y, 0), 0.5, 0.92))
    for i, (p, a) in enumerate(zip(BIRDS, TURNED)):
        born = TEN - 0.25 + 0.085 * i
        u = (t - born) / 0.28
        if t < STREET + 0.45 or u > 0:
            u = 1.0 if t < STREET + 0.45 else min(1.0, u)
            shake = 0.0
            for hit, j in ((at("perbird") + 0.25, 0), (at("perbird", "hundred") + 0.1, 1)):
                if j == i and 0 <= t - hit < 0.6:
                    shake = 0.25 * sin(26 * (t - hit)) * (1 - (t - hit) / 0.6)
            S.flamingo(Kit(m, p + V(0, -2.3 * (1 - ease(0, 0.8, u)) + 0.22 * sin(pi * u), 0), a, 0.92 + 0.05 * (i % 3), R=rot(a) @ roll(shake)))
            fx(m, "dust", p + V(0, 0.1, 0), t - born, 0.9)
    # --- Brad
    hot = BOOM + 0.05 < t
    bf = mood(t, [(0, "scared"), (STREET, "stern" if False else "smug"), (GRASS + 0.3, "squint"), (at("grass", "ticket") - 0.1, "smug"), (BOX, "disgust" if False else "angry"), (at("grass", "ticket", 1), "smug"),
                  (LEAP, "rage"), (at("sign") + 0.3, "surprised"), (at("sign", "sign"), "squint"), (TEN, "shock"), (RUN, "rage"), (at("cannon"), "surprised"), (BOOM, "shock"), (FAST + 0.2, "rage"),
                  (at("faster", "and", 1), "determined"), (SLIP - 0.5, "angry"), (FOLD - 0.2, "smug"), (at("nofine") + 0.4, "surprised"), (at("quit") - 0.2, "scared"), (SHOW + 0.25, "shock")])
    face = lips(t, bf, who="brad")
    tuft, boxh = TUFT + V(0, 0.9, 0), MAIL + V(0.1, 2.25, 0.75)
    march = (BOX - 0.05, BOX + 0.62)
    leap = lambda s: path(s, (LEAP, (6.2, 0, 2.4)), (LEAP + 0.5, tuple(B1))) + V(0, 2.1 * sin(pi * np.clip((s - LEAP) / 0.5, 0, 1)), 0)
    bird_hit = [at("perbird") + 0.25, at("perbird", "hundred") + 0.1, at("perbird", "bird") - 0.05]
    eyes_bird = B1 + V(3.0, 2.0, 2.0)
    b = person(m, t, BRAD, [
        (-1, B0, -0.45, [(0, "shrug"), (1.0, "gasp")], dict(expression=face, react=[beat(0.5, to=D0 + V(0, 2.2, 0.8)), beat(1.5, to="front")])),
        (STREET + 0.45, V(-20.1, 0, 5.3), pi / 2, [(STREET + 0.1, "march"), (GRASS - 0.15, "kneel"), (BOX - 0.35, "idle"), (march[0], "march"), (march[1], "idle"), (at("grass", "ticket", 1) + 0.5, "hips")],
         dict(expression=face, reach=[(GRASS + 0.25, GRASS + 1.0, "b", tuft + V(-0.25, 0.1, 0.05), "pinch"), (at("grass", "ticket") - 0.15, at("grass", "ticket") + 0.3, "b", tuft + V(-0.15, 0, 0), "flat"), (at("grass", "ticket", 1) - 0.12, at("grass", "ticket", 1) + 0.4, "b", boxh, "flat")],
              react=[beat(STREET + 1.6, to=LOUS + V(0, 1.6, 0)), beat(GRASS, to=tuft), beat(BOX, to=MAIL + V(0, 2, 0))])),
        (at("flamingo") + 0.3, leap(t), lambda s: lerp(-pi / 2, -0.55, ease(LEAP + 0.2, LEAP + 0.48, s)), [(0, "idle"), (LEAP, "jump"), (LEAP + 0.5, "argue"), (done("fifty") + 0.1, "write"), (TEN - 0.3, "gasp")],
         dict(expression=face, react=[beat(LEAP + 0.5, to=D1 + V(0, 2.2, 0.8)), beat(at("sign") + 0.1, to=V(0.0, 2.1, 2.9)), beat(at("sign", "here") + 0.2, to=V(0.9, 1.6, 3.4)), beat(TEN - 0.2, to=V(-3, 1.2, 1.6))])),
        (RUN, B1, -pi / 2, [(0, "idle"), (RUN, "run")], dict(expression=face)),
        (RUN + 0.9, B2 + V(0, 0, 0.45), (-pi / 2, 0.1, RUN + 0.9, RUN + 1.14), [(0, "argue"), (bird_hit[2] + 0.25, "facepalm")],
         dict(expression=face, reach=[(bird_hit[0] - 0.05, bird_hit[0] + 0.35, "a", BIRDS[0] + V(0.1, 1.95, 0.3), "flat"), (bird_hit[1] - 0.05, bird_hit[1] + 0.35, "b", BIRDS[1] + V(-0.1, 1.95, 0.4), "flat")],
              react=[beat(bird_hit[0] - 0.25, to=BIRDS[0] + V(0, 2, 1)), beat(bird_hit[1] - 0.25, to=BIRDS[1] + V(0, 2, 1)), beat(bird_hit[2] - 0.1, to="front")])),
        (at("mind") + 0.5, B1 + V(0.15, 0, 0), (-0.95, -0.3, FAST - 0.05, FAST + 0.23), [(0, "write"), (at("cannon") + 0.6, "gasp"), (BOOM, "cover_ears"), (FAST - 0.05, "write"), (FOLD - 0.3, "hips"), (at("nofine") + 0.3, "idle"), (at("quit") + 0.1, "scratch_head"), (SHOW + 0.25, "gasp")],
         dict(expression=face, react=[beat(at("cannon") + 0.2, to=V(-2.5, 1.4, 3.6)), beat(FAST + 0.1, to=V(1.3, 1.5, 4.2)), beat(SLIP - 0.5, to=eyes_bird), beat(FOLD, to=D0 + V(0.5, 2.1, 0.8)), beat(SHOW, to=V(0.4, 2.4, 3.6))])),
    ])
    gb = gear(m, BRAD, b)
    drop = ease(SHOW + 0.45, SHOW + 0.75, t)
    jump = 0.25 * max(0.0, sin(pi * np.clip((t - LEAP - 0.45) / 0.3, 0, 1)))
    visor(gb.sub(0, jump - 0.5 * drop, 0.05 * drop, R=tilt(0.28 * drop)))
    if hot:
        glitter(gb)
    if t > bird_hit[2] and t < at("mind") + 0.5:  # his own forehead
        S.ticket(gb.sub(0.05, 0.1, 1.12, R=roll(0.2), s=2.2), "$100")
    writing = [(-1, STREET + 0.45), (STREET + 0.45, GRASS - 0.1), (LEAP + 0.5, TEN), (at("mind") + 0.5, BOOM), (FAST - 0.05, FOLD - 0.25)]
    yb = float(b.yaw)
    if not (RUN <= t < at("mind") + 0.5) and not GRASS - 0.1 < t < BOX:
        board = Kit(m, b.a + V(0, 0.14, 0) + rot(yb) @ V(-0.1, 0.02, 0.27), yb, 1.0, R=rot(yb) @ tilt(-0.9))
        if t > SHOW + 0.25:  # it slips out of his hand
            u = min(1.0, (t - SHOW - 0.25) / 0.45)
            board = Kit(m, lerp(B1 + V(-0.25, 1.9, 0.75), B1 + V(0.1, 0.06, 1.15), u * u), -0.3, 1.0, R=rot(-0.3 - u) @ tilt(-0.9 - 0.67 * u))
        clipboard(board)
        if SLIP + 0.25 < t < FOLD - 0.3:
            S.resign(board.sub(0, -0.02, 0.05, s=0.66), text=False)
    if done("fifty") < t < TEN or FAST < t < FOLD - 0.35:
        q = Kit(m, b.b + V(0, 0.08, 0), yb, 1.0, R=rot(yb) @ roll(-0.35))
        S.pen(q)
    # tickets he leaves behind
    if t > at("grass", "ticket"):
        S.ticket(Kit(m, tuft + V(-0.05, 0, 0.18), -0.25, 1.2))
    if t > at("grass", "ticket", 1):
        S.ticket(Kit(m, MAIL + V(-0.18, 2.25, 0.93), -0.5, 1.3))
    if GRASS + 0.15 < t < at("grass", "ticket") - 0.1:  # the ruler
        r = Kit(m, TUFT + V(-0.35, 0, 0.3), -0.2)
        r.box(0, 0.65, 0, 0.13, 1.3, 0.03, "#f2c53d")
        for i in range(12):
            r.box(0.03, 0.1 + 0.1 * i, 0.018, 0.06 if i % 2 else 0.1, 0.012, 0.005, "#26242e")
    for hit, j, c in ((bird_hit[0], 0, "$75"), (bird_hit[1], 1, "$100")):
        if t > hit:
            S.ticket(Kit(m, BIRDS[j] + V(0.0, 1.05, 0.5), TURNED[j], 1.1), c)
            fx(m, "hit", BIRDS[j] + V(0, 1.9, 0.5), t - hit, 0.5)
    fx(m, "hit", b.head + V(0, 0.1, 0.9), t - bird_hit[2], 0.5)
    for s in (LEAP + 0.6, bird_hit[0] - 0.3):
        fx(m, "anger", b.head, t - s, 1.6)
    fx(m, "sweat", b.head, t - at("quit") + 0.1, 1.2)
    # pages fly, the pen smokes
    if FAST + 0.3 < t < done("faster") + 0.9:
        gp = np.random.default_rng(9)
        for i in range(34):
            born, d = FAST + 0.35 + 4.1 * (i / 34) ** 0.75, gp.uniform(-1, 1, 3)
            u = t - born
            if 0 < u < 1.3:
                p = b.a + V(0.1 + 1.5 * d[0] * u, 0.25 + 2.9 * u - 1.9 * u * u, 0.15 + 0.8 * abs(d[1]) * u)
                S.ticket(Kit(m, p, 3 * d[2] * u, 1.0, R=rot(3 * d[2] * u) @ tilt(4 * d[0] * u)), ("$50", "$75", "$100")[i % 3])
        if t > at("faster", "and"):
            steam(m, t, b.b + V(0, 0.15, 0), 1.1)
    # --- Dot
    feather = V(0.12, 2.0, 3.05)
    chest = lambda s: D1 + V(0.45, 1.5, 0.95)
    df = mood(t, [(0, "joy"), (2.5, "happy"), (STAB - 1.0, "determined"), (STAB + 0.1, "joy"), (at("sign") - 0.1, "happy"), (NAIL - 0.2, "joy"), (at("cannon"), "determined"), (BOOM, "laugh"), (SLIP - 0.6, "happy"), (SIGN47 + 0.5, "smug"), (FOLD, "smug"), (at("nofine"), "happy"), (SHOW, "smug")])
    df = lips(t, df, who="dot")
    c_x = lambda s: -6.5 + 1.197 * (min(s, done("cannon") - 0.1) - at("cannon") + 0.35)
    end = D0 + V(0.28, 0, 0.1)
    offer = V(1.0, 1.62, 3.35)
    shown = V(-0.42, 1.47, 3.3)
    d = person(m, t, DOT, [
        (-1, D0, 0.45, [(0, "talk")], dict(expression=df, reach=[(0.0, 1.0, "b", lambda s: B0 + V(-0.5, 1.95 + 0.06 * sin(16 * s), 0.25), "grip"), (1.35, 2.3, "b", lambda s: B0 + V(-0.5, 1.95 + 0.06 * sin(16 * s), 0.25), "grip")], react=[beat(0.0, to=B0 + V(0, 3.2, 0.5))])),
        (STREET + 0.45, D1, (-0.45, 0.45, STAB + 0.2, STAB + 0.5), [(0, "idle"), (STAB - 1.2, "lift"), (STAB + 0.25, "big_wave"), (LEAP + 0.55, "gasp"), (LEAP + 1.4, "clap"), (at("sign") - 0.1, "talk"), (done("sign"), "clap")],
         dict(expression=df, reach=[(STAB - 1.0, STAB + 0.06, "a", lambda s: BIRD0 + V(0.05, 1.5 + 0.62 * (1 - ease(STAB - 0.22, STAB, s)), 0.2), "grip"), (STAB - 1.0, STAB + 0.06, "b", lambda s: BIRD0 + V(0.2, 1.25 + 0.62 * (1 - ease(STAB - 0.22, STAB, s)), 0.1), "grip"),
                                    (at("sign") + 0.35, at("sign", "here") + 0.25, "b", feather, "pinch")], react=[beat(STAB - 1.1, to=BIRD0 + V(0, 1.4, 0.3)), beat(STAB + 0.2, to=V(5, 2.8, 4)), beat(LEAP + 0.5, to=B1 + V(0, 3.2, 0.6))])),
        (at("sign", "sweetie") + 0.9, D2, -1.15, [(0, "hammer"), (NAIL + 0.9, "hips"), (at("mind"), "hammer")], dict(expression=df, react=[beat(0, to=NAILED)])),
        (at("cannon") - 0.45, V(-6.5, 0, 3.6), pi / 2, [(at("cannon") - 0.35, "push_cart"), (done("cannon") - 0.1, "cover_ears"), (BOOM + 0.5, "cheer")], dict(expression=df)),
        (done("faster") - 0.3, end, 0.5, [(0, "idle"), (SLIP - 0.6, "give"), (SIGN47 - 0.2, "idle"), (at("nofine") - 0.1, "talk"), (done("nofine"), "hips"), (at("quit") - 0.05, "idle")],
         dict(expression=df, reach=[(SLIP - 0.25, SLIP + 0.3, "b", offer, "pinch"), (FOLD - 0.55, FOLD - 0.3, "b", offer, "pinch"), (FOLD - 0.1, SHOW - 0.25, "b", end + V(0.31, 1.5, 0.66), "pinch"), (FOLD - 0.1, SHOW - 0.25, "a", end + V(-0.23, 1.5, 0.66), "pinch"),
                                    (SHOW, LENGTH + 1, "b", shown + V(0.42, 0, 0.0), "pinch"), (SHOW, LENGTH + 1, "a", shown + V(-0.42, 0, 0.0), "pinch")],
              react=[beat(SLIP - 0.7, to=B1 + V(-0.3, 1.7, 0.8)), beat(SIGN47, to=B1 + V(0, 3.1, 0.6)), beat(FOLD, to=V(0.3, 1.5, 4)), beat(FOLD + 1.3, to="front"), beat(at("nofine"), to=B1 + V(0.1, 3.3, 0.9)), beat(SHOW + 0.5, to="front")])),
    ])
    curlers(gear(m, DOT, d))
    if t < STREET + 0.45:  # she hugs a fine in a gold frame
        S.fine(Kit(m, d.a + V(0.08, 0.16, 0.16), 0.25, 1.15, R=rot(0.25) @ roll(0.1)), amount="$100")
    if at("sign") - 0.05 < t < at("sign", "here") + 0.3 and t < done("fifty") + 5:
        S.pen(Kit(m, d.b + V(0.02, 0.1, 0), 0.2, 1.15))
    if at("sign", "sweetie") + 0.9 < t < at("cannon") - 0.45:
        P.hammer(m, d.b + V(0, 0.0, 0), -1.15, s=0.55, R=rot(-1.15) @ tilt(0.8))
    fx(m, "dust", BIRD0 + V(0, 0.1, 0), t - STAB, 0.9)
    fx(m, "hit", NAILED + V(0, 0.45, 0.2), t - NAIL - 0.1, 0.5)
    # the paper
    if SLIP - 0.35 < t < SLIP + 0.26:
        S.resign(Kit(m, d.b + V(0.05, 0.1, 0.03), 0.1, 0.66, R=rot(-0.2) @ tilt(-0.9)), text=False)
    if t >= FOLD - 0.3:
        u = ease(SHOW - 0.3, SHOW + 0.1, t)
        fold = 1 - ease(FOLD + 0.2, FOLD + 0.9, t) + ease(SHOW - 0.1, SHOW + 0.25, t)
        p = lerp(d.b + V(-0.12, 0.05, 0.1), (d.a + d.b) / 2 + V(0, 0.05, 0.06), ease(FOLD - 0.1, FOLD + 0.25, t))
        S.resign(Kit(m, p, 0.1, lerp(0.66, 1.2, u), R=rot(0.12) @ tilt(lerp(-0.25, -0.05, u))), open_=fold, text=t > SHOW - 0.15)
    # --- the cannon
    if at("cannon") - 0.45 < t < done("faster") - 0.3:
        kickb = 0.35 * ease(0, 0.06, t - BOOM) * (1 - ease(0.1, 0.7, t - BOOM))
        cx = c_x(t) + 1.95 - kickb
        P.cannon(m, V(cx, 0, 3.6), 0.12, s=0.95, colour="#e46fa4")
        mouth = V(cx + 1.5, 1.2, 3.45)
        fx(m, "bang", mouth + V(0.6, 1.5, 0.1), t - BOOM, 1.1, text="BOOM!")
        u = t - BOOM
        if 0 < u < 2.2:
            gg = np.random.default_rng(12)
            for i in range(170):
                q = gg.uniform(-1, 1, 3)
                e = 1 - np.exp(-3.4 * u)
                p = mouth + V((1.5 + 1.1 * q[0]) * e * 1.5, (0.9 + 0.9 * q[1]) * e * 1.3 - 0.75 * u * u, (-0.25 + 0.9 * q[2]) * e * 1.3)
                if p[1] > 0.04:
                    k.box(*p, 0.075, 0.075, 0.015, ("#ff6fb5", "#ffd0e6", "#ffe27a", "#f0419a")[i % 4], SHINY, R=rot(5 * u * q[0]) @ tilt(6 * u * q[1]))
    # --- the neighbours
    lf = mood(t, [(0, "happy"), (at("fear", "fears") - 0.2, "scared"), (at("mind"), "squint"), (at("noframe"), "surprised"), (SHOW + 0.2, "joy")])
    l = person(m, t, LOU, [
        (-1, LOUS, 0.1, [(0, "push"), (at("fear", "fears") + 0.1, "crouch")], dict(expression=lf, react=[beat(at("fear", "fears") - 0.3, to=V(-17, 3, 5)), beat(at("fear", "brad"), to=V(-12, 3, 5))])),
        (at("flamingo"), FENCE + V(-0.75, 0, -0.75), 0.25, [(0, "whisper"), (at("mind") + 1.0, "idle")], dict(expression=lf, reach=[(at("mind") + 0.9, done("mind") + 0.1, "b", lambda s: FENCE + V(-0.2 + 0.09 * cos(9 * s), 2.75 + 0.09 * sin(9 * s), -0.35), "point")], react=[beat(at("mind"), to=V(0, 2, 0)), beat(at("mind") + 0.9, to=FENCE + V(0.8, 2.7, 0.2))])),
        (done("faster"), V(-2.75, 0, 0.35), 0.5, [(0, "idle"), (SHOW + 0.15, "cheer")], dict(expression=lf, react=[beat(FOLD, to=D0 + V(0, 2, 0.4))])),
    ])
    nf = mood(t, [(0, "surprised"), (at("mind") + 0.9, "scared"), (at("noframe"), "surprised"), (SHOW + 0.25, "laugh")])
    person(m, t, NORA, [
        (-1, FENCE + V(0.85, 0, -0.75), -0.25, [(0, "gasp"), (at("mind") + 1.2, "shrug")], dict(expression=nf, react=[beat(at("mind"), to=V(0, 2, 0)), beat(at("mind") + 1.0, to=FENCE + V(-0.7, 2.7, 0.2))])),
        (done("faster"), V(2.75, 0, -0.2), -0.5, [(0, "gasp"), (FOLD + 1, "idle"), (SHOW + 0.2, "cheer")], dict(expression=nf, react=[beat(FOLD, to=D0 + V(0.5, 2, 0.4))])),
    ])
    fx(m, "confetti", V(0.2, 1.2, 1.0), t - SHOW - 0.2, 3.0, burst=True, n=70)


d_, b_, l_, n_ = "Dot", "Brad", "Lou", "Nora"
BEATS = [
    (0.0, "full", (d_, b_)),
    (STREET + 0.75, "medium", b_),
    (at("fear", "fears") + 0.1, "full", (b_, l_)),
    (GRASS + 0.1, "medium", (b_, TUFT + V(0, 0.9, 0))),
    (BOX + 0.55, "medium", (b_, MAIL + V(0, 1.9, 0.3))),
    (at("flamingo") + 0.2, "medium", (d_, BIRD0 + V(0, 1.5, 0))),
    (LEAP + 0.3, "medium", (d_, b_)),
    (at("fifty", "dollars") + 0.1, "close", b_),
    (at("sign") + 0.15, "medium", (d_, V(0.12, 2.2, 3.05))),
    (at("sign", "sweetie") + 0.1, "close", b_),
    (NAIL - 0.02, "medium", (d_, NAILED), {"side": -8}),
    (TEN - 0.05, "full", (b_, BIRDS[0] + V(0, 1.5, 0), BIRDS[1] + V(0, 1.5, 0))),
    (at("perbird") + 0.15, "medium", (b_, BIRDS[0] + V(0, 1.6, 0), BIRDS[1] + V(0, 1.6, 0))),
    (at("perbird", "per"), "close", b_),
    (at("mind") + 0.15, "medium", (l_, n_)),
    (at("cannon") + 0.1, "full", (d_, V(-2.6, 1.2, 3.6))),
    (BOOM - 0.25, "full", (b_, V(-2.6, 1.4, 3.6))),
    (FAST + 0.25, "close", b_),
    (at("faster", "and") + 0.1, "full", (b_, V(-1.8, 2.6, -3.9))),
    (at("faster", "and", 1) + 0.15, "medium", b_),
    (at("blind") + 0.1, "medium", (d_, b_)),
    (SIGN47 - 0.1, "close", (b_, V(1.2, 2.0, 3.3)), {"side": 26}),
    (FOLD - 0.2, "medium", (d_, b_)),
    (at("noframe", "doesn") - 0.1, "close", d_),
    (at("nofine") + 0.05, "medium", (d_, b_)),
    (at("quit") + 0.0, "close", d_),
    (SHOW + 0.15, "medium", (d_, b_)),
]
keys = direct(world, animate, BEATS, LENGTH, fly=0.8)
scene = Scene(LENGTH, [Shot("street", 0, keys, light="day", shadow=("follow", 22), sd=0.12)], world, animate, cast=(DOT, BRAD, LOU, NORA), music=0)
