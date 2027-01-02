"""Add a Tip? One take in a bank. The tip needs a card, the card has a name."""
import json
import sys
from math import sin, cos, pi
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "concepts"))

import numpy as np
import sets as S
from cast import DWAYNE, EARL, KAYLA, MARLENE, bandana, beehive, gear, iced, trucker

from engine import props as P
from engine.animation import mood
from engine.animation.react import beat
from engine.camera import Shot
from engine.core import V, ease, lerp, rot, tilt, roll
from engine.effects import EFFECTS
from engine.framing import direct
from engine.kit import Kit, GLOW, SHINY, GLASS, CLOTH, shade
from engine.life import living, stain, crumbs, steam
from engine.lips import Lips
from engine.moves import act
from engine.scene import Scene

WORDS = json.loads((HERE / "words.json").read_text())


def at(line, word=None):
    """When a line, or a word of it, starts."""
    row = [w for w in WORDS if w["line"] == line]
    return row[0]["s"] if word is None else next(w["s"] for w in row if w["w"].lower().startswith(word))


def done(line):
    return [w for w in WORDS if w["line"] == line][-1]["e"]


LENGTH = at("name") + 3.0
GASP, SPIN, CASH, BACK, TAP, NAME = at("gasp", "gasps"), at("turns", "turns"), at("cash", "cash"), at("card", "card"), at("taps", "slaps"), at("name") - 0.25
ROB, TEL, KAY, BIG = V(-1.12, 0, -0.5), V(1.05, 0, -2.66), V(-2.8, 0, 0.0), V(-4.0, 0, 0.35)
TAB = V(-0.15, 1.68, -1.55)
ALARM = V(1.95, 1.69, -1.95)
READER = V(-0.72, 1.69, -1.2)
SCREEN = TAB + V(0, 0.85, 0.05)
lips = Lips(__file__)


def fx(m, name, p, age, life=1.5, **options):
    """An effect with a beginning and an end."""
    s = ease(0, 0.15, age) * (1 - ease(life - 0.2, life, age))
    if s > 0.02:
        EFFECTS[name].draw(m, p, age, **(options or {"s": s}))


def alarm(k):
    """A big red button under a little glass hood."""
    k.soft(0, 0.07, 0, 0.52, 0.14, 0.42, "#e8b93a", SHINY, e=0.25)
    for i in range(6):
        k.box(-0.21 + 0.084 * i, 0.07, 0.212, 0.03, 0.12, 0.01, "#26242e", R=roll(0.5))
    k.can(0, 0.14, 0, 0.17, 0.03, "#8f939f", SHINY)
    k.turn(0, 0.16, 0, [0.13, 0.135, 0.12, 0.07, 0.001], [0, 0.05, 0.1, 0.125, 0.13], "#d6202a", SHINY)
    for x in (-0.22, 0.22):
        for z in (-0.17, 0.17):
            k.ball(x, 0.145, z, 0.02, "#8f939f", SHINY, n=9, rows=6)
    q = k.sub(0, 0.34, -0.2)
    q.box(0, 0.05, 0, 0.5, 0.2, 0.03, "#d6202a", SHINY)
    q.label(0, 0.05, 0.02, 0.44, 0.15, "ALARM", "#d6202a")
    for x in (-0.18, 0.18):
        q.rod((x, -0.2, 0), (x, 0, 0), 0.014, "#8f939f", SHINY)


def reader(k, on=0.0):
    """The card machine."""
    k.soft(0, 0.08, 0, 0.34, 0.12, 0.5, "#3a3f4e", SHINY, R=tilt(0.12), e=0.3)
    k.box(0, 0.155, -0.11, 0.24, 0.02, 0.13, "#bfe8c8" if on else "#9fc4d6", GLOW, R=tilt(0.12))
    for i in range(3):
        for j in range(3):
            k.soft(-0.08 + 0.08 * i, 0.145, 0.03 + 0.07 * j, 0.055, 0.03, 0.045, ("#e6e3da", "#e6e3da", "#3f9a63")[i], SHINY, e=0.4, n=9, rows=6)
    k.box(0, 0.06, 0.26, 0.26, 0.02, 0.03, "#14151c")


def kids(k):
    """The framed photo of three kids."""
    q = k.sub(0, 0.3, 0, R=tilt(-0.18))
    q.box(0, 0, 0, 0.62, 0.5, 0.05, "#c98f3a")
    q.box(0, 0, 0.028, 0.52, 0.4, 0.012, "#a8d0dc")
    for i, (x, c, h) in enumerate(((-0.16, "#d8a032", "#3a2018"), (0, "#c2506a", "#5a2f1c"), (0.16, "#4f86b0", "#2a1a14"))):
        q.ball(x, -0.12, 0.035, (0.07, 0.07, 0.012), c, n=13, rows=9)
        q.ball(x, 0.01 + 0.03 * (i == 1), 0.045, (0.055, 0.062, 0.012), "#9a6242", n=13, rows=9)
        q.ball(x, 0.05 + 0.03 * (i == 1), 0.043, (0.06, 0.04, 0.012), h, n=13, rows=9)
    k.rod((0, 0.05, -0.16), (0, 0.35, -0.04), 0.014, "#c98f3a")


def cardonly(k):
    q = k.sub(0, 0.17, 0, R=tilt(-0.2))
    q.box(0, 0, 0, 0.66, 0.34, 0.03, "#fbf6e6")
    q.box(0, 0.0, 0.017, 0.6, 0.28, 0.01, "#2b3f7c")
    q.label(0, 0, 0.026, 0.54, 0.2, "CARD ONLY", "#2b3f7c")


def card(k):
    k.soft(0, 0, 0, 0.36, 0.23, 0.018, "#e0793a", SHINY, e=0.15)
    k.box(-0.1, 0.03, 0.011, 0.07, 0.055, 0.004, "#f2cf5a", SHINY)
    for i in range(4):
        k.box(-0.11 + 0.075 * i, -0.04, 0.011, 0.055, 0.016, 0.003, "#fbf6e6")


def cash(k):
    for i in range(7):
        k.box(0.004 * (-1) ** i, 0.02 + 0.035 * i, 0, 0.5, 0.03, 0.24, ("#8fc49a", "#7fb58b")[i % 2])
    k.box(0, 0.13, 0, 0.1, 0.26, 0.25, "#f4efe2")
    k.label(0, 0.13, 0.126, 0.09, 0.09, "$", "#f4efe2")


def screen(m, t):
    """The tablet: it makes one proud turn on the word "turns"."""
    u = ease(SPIN - 0.1, SPIN + 0.85, t)
    k = Kit(m, TAB, -0.3 + 2 * pi * u, 0.92)
    k.can(0, 0, 0, 0.42, 0.07, S.WHITE, SHINY)
    k.path([(0, 0.05, -0.05), (0, 0.4, -0.16), (0, 0.72, -0.1)], 0.075, S.WHITE, SHINY, bend=True)
    q = k.sub(0, 1.0, 0, R=tilt(-0.14))
    q.soft(0, 0, -0.03, 2.0, 1.42, 0.12, S.WHITE, SHINY, e=0.16)
    q.can(0, 0, -0.105, 0.16, 0.02, "#c9ccd6", SHINY, R=tilt(pi / 2))
    q.box(0, 0, 0.035, 1.84, 1.26, 0.02, "#22324a", SHINY)
    if t >= NAME:
        q.box(0, 0, 0.045, 1.84, 1.26, 0.02, "#1f6b4a", SHINY)
        q.label(0, 0.42, 0.065, 1.5, 0.24, "THANK YOU,", "#1f6b4a")
        q.label(0, 0.06, 0.065, 1.76, 0.42, "DWAYNE P.", "#1f6b4a")
        q.label(0, -0.38, 0.065, 1.5, 0.22, "TIP: $40,000", "#1f6b4a")
        return
    q.label(0, 0.43, 0.05, 1.6, 0.3, "ADD A TIP?", "#22324a")
    near = ease(GASP - 1.9, GASP - 0.9, t) * (1 - ease(GASP + 0.1, GASP + 0.5, t))
    for i, c in enumerate(("18%", "20%", "25%")):
        x = -0.58 + 0.58 * i
        on = i == 1 and t > TAP + 0.15
        col = "#3fae68" if on else "#3f8fd0"
        q.soft(x, 0.02, 0.05 + 0.02 * on, 0.54 + 0.05 * on, 0.44 + 0.05 * on, 0.03, col, GLOW if on else SHINY, e=0.2)
        q.label(x, 0.02, 0.075 + 0.02 * on, 0.48, 0.3, c, col)
    col = "#b3402f" if near > 0.5 else "#5a6780"
    q.soft(0, -0.42, 0.05, 1.1 + 0.1 * near, 0.24 + 0.05 * near, 0.03, col, SHINY, e=0.2)
    q.label(0, -0.42, 0.075, 0.9, 0.18, "No tip", col)


def world(m):
    k = S.bank(m)
    S.rope(k, (-5.2, 1.55), (-3.4, 1.2))
    alarm(Kit(m, ALARM, 0.05, 1.05))
    reader(Kit(m, READER, -0.35))
    kids(Kit(m, V(-1.85, 1.69, -1.75), 0.35, 1.05))
    cardonly(Kit(m, V(2.62, 1.69, -1.45), -0.2))
    # a frosted window to the street: at the end red and blue light comes through it
    w = k.sub(0.35, 3.55, -4.86)
    w.box(0, 0, 0, 2.3, 2.2, 0.12, "#7a4a2c")
    w.box(0, 0, 0.05, 2.0, 1.9, 0.06, "#dbe9ee", GLOW)
    for a in (-0.5, 0.5):
        w.box(a, 0, 0.1, 0.07, 1.9, 0.07, "#7a4a2c")
    for b in (-0.45, 0.45):
        w.box(0, b, 0.1, 2.0, 0.07, 0.07, "#7a4a2c")
    P.cup(m, V(0.62, 1.69, -1.95), 0.5, s=0.9, colour="#b5472a")
    for i in range(3):  # lollipops for good customers
        k.rod((3.25 + 0.07 * i, 1.7, -1.35), (3.22 + 0.1 * i, 2.1, -1.33), 0.012, "#fbf6e6")
        k.ball(3.22 + 0.1 * i, 2.14, -1.33, 0.07, ("#d6202a", "#3f9a63", "#f2c53d")[i], SHINY, n=13, rows=9)
    k.can(3.32, 1.69, -1.34, 0.13, 0.26, "#8fc6d6", SHINY)
    S.deposit(k.sub(3.85, 2.95, -4.8))
    S.deposit(k.sub(-9.35, 2.9, -1.2, R=rot(pi / 2)), 7, 6, seed=5)
    S.leaflets(k.sub(-7.9, 0, -4.2, 0.25))
    S.coins(k.sub(0.32, 1.69, -1.1 - 0.95, 0.1))
    P.plant(m, V(-8.3, 0, 1.6), h=2.2, s=1.0)
    crumbs(k, -2.0, 0.02, 1.2, 0.5, 20)
    stain(k, 1.9, 1.2, 0.3, "#b9a98a")
    k.box(-0.9, 0.012, 1.6, 0.34, 0.006, 0.2, "#fdfbf2", R=rot(0.5))  # a dropped slip
    k.box(2.6, 0.012, 0.4, 0.34, 0.006, 0.2, "#fdfbf2", R=rot(-0.8))

    def life(m, t):
        q = Kit(m, V(0.8, 6.3, 0.2))  # a slow fan under the ceiling
        q.can(0, -0.25, 0, 0.16, 0.3, "#8a5836")
        for i in range(4):
            b = q.sub(0, -0.2, 0, 0.9 * t + i * pi / 2)
            b.soft(0.95, 0, 0, 1.5, 0.04, 0.34, "#8a5836", R=tilt(0.12), e=0.3)
        steam(m, t, V(0.62, 2.0, -1.95), 0.5)
        if t > NAME - 0.2:  # the police: two lights behind the frosted glass, and their glow on the wall
            for d, c in ((-1, "#ff3b3b"), (1, "#3b6bff")):
                if d * sin(2 * pi * 1.3 * (t - NAME + 0.2)) > 0:
                    Kit(m, V(0.35 + 0.5 * d, 3.55, -4.765)).box(0, 0, 0, 0.96, 1.86, 0.02, c, GLOW)

    living(m, life)


def animate(m, t):
    screen(m, t)
    # --- Dwayne
    slip = ease(NAME + 0.5, NAME + 0.9, t)
    face = mood(t, [(0, "shock"), (2.3, "scared"), (at("robbing") - 0.2, "angry"), (at("appreciate") + 0.6, "shock"), (at("gasp") + 0.2, "determined"), (GASP + 0.1, "scared"), (CASH - 0.8, "happy"), (BACK, "sad"),
                    (at("earl") + 0.3, "scared"), (at("smile"), "scared"), (at("taps"), "rage"), (TAP + 0.5, "happy"), (NAME + 0.35, "shock")])
    stack = V(0.35, 1.69, -1.12)
    bag = V(-0.25, 0, 0.35)
    button = TAB + V(-0.16, 0.66, 0.26)
    r = act(m, t, DWAYNE, [(0, "gasp"), (2.6, "shiver"), (at("turns") + 1.2, "idle"), (at("robbing") - 0.15, "argue"), (done("robbing") + 0.15, "shrug"), (at("gasp") - 0.1, "idle"), (GASP + 0.25, "shiver"),
                           (CASH - 1.0, "idle"), (BACK + 0.3, "slump"), (at("earl") + 0.2, "gasp"), (at("sweat"), "shiver"), (at("smile"), "scratch_head"), (at("taps") - 0.1, "idle"), (TAP + 0.9, "dab"), (NAME + 0.3, "gasp")],
            ROB, 0.95, expression=lips(t, face, who="dwayne"), hold=False,
            reach=[(GASP - 1.5, GASP + 0.05, "b", button, "point"), (CASH - 0.55, CASH + 0.15, "b", bag + V(-0.15, 1.35, -0.1), "grip"), (CASH + 0.55, CASH + 1.2, "b", V(-0.15, 1.95, -1.0), "flat"),
                   (TAP - 0.75, TAP - 0.35, "b", V(-0.75, 2.5, -0.55), "pinch"), (TAP, TAP + 0.55, "b", READER + V(0, 0.28, 0.1), "pinch")],
            react=[beat(1.3, to=SCREEN), beat(2.6, to=ALARM + V(0, 0.3, 1.0)), beat(SPIN, to=SCREEN), beat(at("robbing") - 0.3, to=TEL + V(0, 2.6, 1.6)), beat(at("gasp"), to=SCREEN), beat(GASP + 0.1, to=KAY + V(0.6, 2.6, 1.6)),
                   beat(CASH - 0.9, to=bag + V(0, 1, 1.0)), beat(CASH + 0.6, to=TEL + V(0, 2.6, 1.6)), beat(at("earl"), to=BIG + V(1.0, 2.7, 2.0)), beat(at("sweat") + 0.2, to="front"), beat(at("sweat") + 1.4, to=V(6, 2.4, 2)),
                   beat(at("taps"), to=READER + V(0, 0, 0.6)), beat(NAME + 0.2, to=SCREEN)])
    g = gear(m, DWAYNE, r)
    bandana(g.sub(0, -0.62 * slip, 0.1 * slip, R=tilt(0.25 * slip)))
    wet = at("sweat") - 0.1
    for start in (0.1, wet, wet + 0.9, at("smile") + 0.2, NAME + 0.5):
        fx(m, "sweat", r.head, t - start)
    # --- the bag: it jumps when he points at it
    hop = at("robbing", "robbing")
    b = Kit(m, bag + V(0, 0.16 * max(0.0, sin(pi * np.clip((t - hop) / 0.32, 0, 1))), 0), -0.1, 0.8)
    S.moneybag(b)
    # --- the cash: bag, hand, counter, and back again
    if t > CASH - 0.1:
        home, there = bag + V(-0.15, 1.3, -0.1), stack
        u = ease(CASH + 0.15, CASH + 0.8, t)
        p = lerp(home, there, u) + V(0, 0.35 * sin(pi * u), 0)
        v = ease(BACK - 0.55, BACK + 0.1, t)
        p = p + V(-0.5 * v, 0, 0.12 * v)
        if t < at("sweat") + 0.5:
            cash(Kit(m, p, 0.2 - 0.5 * v))
    # --- the card: up in the hand, down on the reader
    if t > TAP - 0.85:
        if t < TAP + 0.5:
            card(Kit(m, r.b + V(0.05, 0.1, 0.06), 0.2, R=rot(0.3) @ tilt(-0.5 * ease(TAP - 0.3, TAP, t))))
        else:
            card(Kit(m, READER + V(0, 0.17, 0.1), -0.35, R=rot(-0.35) @ tilt(-1.45)))
        fx(m, "hit", READER + V(0, 0.3, 0.2), t - TAP)
    # --- Marlene: nothing surprises her
    mf = mood(t, [(0, "neutral"), (at("turns"), "smug"), (at("question"), "neutral"), (at("appreciate"), "happy"), (at("gasp"), "neutral"), (BACK, "smug"), (at("smile"), "smug"), (TAP + 0.3, "happy"), (NAME, "smug")])
    file_ = (at("smile") - 0.2, at("taps") - 0.1)
    nails = lambda s: (lambda u: TEL + V(0.2 * s, 2.12 + 0.02 * s * sin(13 * u), 0.55))
    f = act(m, t, MARLENE, [(0, "hips"), (at("turns") + 1.4, "idle"), (at("question") - 0.1, "talk"), (at("appreciate") - 0.1, "talk"), (at("gasp"), "cross_arms"), (at("card") - 0.5, "idle"), (at("earl"), "hips"), (at("smile") - 0.3, "idle"), (at("taps"), "hips"), (NAME - 0.3, "wave")],
            TEL, -0.12, expression=lips(t, mf, who="marlene"), hold=False,
            reach=[(at("alarm") + 0.55, SPIN - 0.75, "b", ALARM + V(0, 0.42, -0.02), "open"), (SPIN - 0.2, SPIN + 0.2, "a", TAB + V(1.05, 0.95, -0.12), "point"), (at("appreciate", "business") - 0.3, at("appreciate", "business") + 0.5, "a", TAB + V(1.06, 0.55, -0.12), "point"),
                   (BACK - 0.5, BACK + 0.1, "a", V(0.35, 1.9, -1.62), "flat"), (BACK + 0.55, BACK + 1.3, "b", V(2.05, 2.25, -1.75), "point"), (*file_, "a", nails(-1), "soft"), (*file_, "b", nails(1), "pinch")],
            react=[beat(0.9, to=ROB + V(0, 2.9, 1.5)), beat(at("alarm") + 0.5, to=ALARM + V(0, 0.2, 0.9)), beat(SPIN - 0.3, to=SCREEN + V(0, 0, 0.5)), beat(at("question") - 0.1, to=ROB + V(0.3, 2.9, 1.9)), beat(CASH + 0.5, to=stack + V(0, 0, 0.8)), beat(BACK + 0.3, to=ROB + V(0.3, 2.9, 1.9)),
                   beat(at("smile"), to=TEL + V(0, 1.9, 1.2)), beat(at("smile") + 1.9, to="front"), beat(TAP, to=ROB + V(0.3, 2.9, 1.9))])
    beehive(gear(m, MARLENE, f))
    if file_[0] - 0.1 < t < file_[1] + 0.2:
        Kit(m, f.b + V(-0.02, 0.05, 0.03), 0.3, R=roll(1.2)).soft(0, 0.18, 0, 0.05, 0.46, 0.02, "#e46fa4", SHINY, e=0.3)
    # --- the line
    kf = mood(t, [(0, "scared"), (4, "surprised"), (at("question"), "neutral"), (GASP - 0.05, "shock"), (at("kayla") - 0.3, "squint"), (CASH, "smug"), (at("earl"), "sad"), (at("taps") + 0.3, "surprised"), (TAP + 0.5, "joy"), (NAME + 0.4, "shock")])
    a = act(m, t, KAYLA, [(0, "idle"), (2.9, "gasp"), (5.5, "drink"), (GASP - 0.1, "gasp"), (at("kayla") - 0.2, "shrug"), (CASH - 0.5, "drink"), (at("earl") + 0.5, "cross_arms"), (TAP + 0.45, "clap"), (NAME + 0.3, "gasp")], KAY if t > 4.5 else V(-4.9, 0, 0.6), 0.7, expression=lips(t, kf, who="kayla"), hold=False,
            react=[beat(1.0, to=ROB + V(0.4, 2.9, 1.2)), beat(SPIN, to=SCREEN), beat(GASP - 0.1, to=ROB + V(0.4, 2.9, 1.2)), beat(at("earl"), to=BIG + V(0.6, 2.7, 1.2)), beat(at("taps"), to=ROB + V(0.4, 2.9, 1.2)), beat(NAME + 0.3, to=SCREEN)])
    drinking = 5.5 < t < GASP or CASH - 0.5 < t < at("earl") + 0.5
    if t < TAP + 0.3:
        iced(Kit(m, a.b + V(0.02, 0.02, 0.03), 0.3, 1.0))
    ef = mood(t, [(0, "scared"), (3, "squint"), (at("question"), "neutral"), (GASP, "shock"), (at("kayla"), "angry"), (at("earl") - 0.1, "sad"), (at("sweat"), "squint"), (TAP + 0.5, "joy"), (NAME + 0.45, "surprised")])
    e = act(m, t, EARL, [(0, "idle"), (3.2, "cross_arms"), (GASP, "gasp"), (at("kayla"), "cross_arms"), (at("earl") - 0.15, "talk"), (done("earl") + 0.2, "cross_arms"), (TAP + 0.55, "clap"), (NAME + 0.4, "scratch_head")], BIG if t > 4.5 else V(-6.3, 0, 0.9), 0.75, expression=lips(t, ef, who="earl"), hold=False,
            reach=[(at("earl") + 0.1, done("earl") + 0.15, "b", V(-3.4, 2.3, 0.8), "point")],
            react=[beat(1.2, to=ROB + V(0.4, 2.9, 1.2)), beat(SPIN + 0.1, to=SCREEN), beat(GASP, to=ROB + V(0.4, 2.9, 1.2)), beat(NAME + 0.4, to=SCREEN)])
    trucker(gear(m, EARL, e))
    for who, s in ((a, GASP), (e, GASP + 0.08)):
        fx(m, "exclaim", who.head + V(0, 0.25, 0), t - s)
    fx(m, "anger", r.head + V(0, 0.2, 0), t - at("robbing", "robbing"))
    fx(m, "confetti", V(-2.0, 0.8, -2.6), t - TAP - 0.35, 3.0, burst=True, n=70)


D, M_, K_, E_ = "Dwayne", "Marlene", "Kayla", "Earl"
BEATS = [
    (0.0, "medium", (D, SCREEN)),
    (at("alarm") + 0.25, "medium", (M_, ALARM)),
    (at("turns") + 0.15, "medium", (M_, SCREEN)),
    (at("question"), "close", M_),
    (at("robbing") - 0.05, "full", (D, bag0 := V(-0.25, 0.6, 0.35))),
    (at("appreciate") - 0.05, "medium", (M_, SCREEN)),
    (at("gasp") + 0.15, "close", (D, TAB + V(0, 0.6, 0.2))),
    (GASP - 0.1, "medium", (D, K_, E_)),
    (at("kayla") + 0.1, "close", K_),
    (CASH - 0.55, "medium", (D, V(0.1, 1.9, -1.1))),
    (at("card") + 0.1, "close", (M_, V(2.62, 1.9, -1.45))),
    (at("earl") + 0.05, "medium", (E_, K_)),
    (at("sweat") + 0.1, "close", D),
    (at("smile") + 0.2, "medium", (M_, ALARM)),
    (at("taps") + 0.1, "medium", (D, SCREEN)),
    (TAP + 0.75, "medium", (D, K_, V(-0.1, 2.9, -1.5))),
    (NAME + 0.05, "medium", (M_, SCREEN, SCREEN - V(0.75, 0, 0))),
    (done("name") + 0.3, "close", (D, SCREEN)),
]
keys = direct(world, animate, BEATS, LENGTH, fly=0.8)
scene = Scene(LENGTH, [Shot("bank", 0, keys, light="indoor", shadow=((-0.5, 0, -0.8), 14), sd=0.12)], world, animate, cast=(DWAYNE, MARLENE, KAYLA, EARL), music=0)
