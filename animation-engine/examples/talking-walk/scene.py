"""A storyteller walks through the bazaar and his lips follow the voice. One take, a ready place, props that change hands.

Start from this scene when a character talks on camera. What is worth copying:
- places.bazaar(m) builds the square and returns spots to stand on;
- Lips(__file__) reads voice.mp3 and words.json, and moves the mouth only on the words that say "who": "kozak";
- a prop belongs to a hand: both are given the same position;
- every noun is on screen when it is heard: the onion, the sack, the money.
"""

from math import pi, sin

import numpy as np

from engine import places, props
from engine.animation import mood, steps
from engine.camera import Shot
from engine.characters import pose
from engine.characters.presets import halia, kozak, petro
from engine.core import V, ease, lerp, rot, up
from engine.lips import Lips
from engine.scene import Scene

lips = Lips(__file__)

START, STRIDE, PACE, LAST = -6.9, 0.78, 2.2, 10  # he takes ten steps and stops beside the two
SLOW = 3.4  # from here he brakes
HALIA, PETRO = V(2.6, 0, -1.5), V(4.85, 0, -1.5)
DOWN = V(3.75, 0, -1.0)  # where the sack lands


def world(m):
    places.bazaar(m)


def path(t):
    """Steps taken by time t: an even pace, then a soft stop on the last step."""
    left = LAST - PACE * SLOW
    brake = 2 * left / PACE
    u = np.clip((t - SLOW) / brake, 0, 1)
    return PACE * min(t, SLOW) + left * (2 * u - u * u)


def storyteller(m, t):
    phase, stop = path(t), LAST - 1

    def heading(j):
        return lerp(pi / 2, 0.3, ease(stop - 2.5, stop, j))

    def at(j, d):
        return V(START + STRIDE * min(j + 0.5, stop), 0, 0.5) + rot(heading(j)) @ V(0.19 * d, 0, 0)

    here = phase - np.logaddexp(0, 7 * (phase - stop)) / 7
    o, yaw = V(START + STRIDE * here, 0, 0.5), heading(phase - 0.4)
    A = rot(yaw)
    moving = 1 - ease(stop - 1, LAST, phase)
    swing = np.cos(phase * pi) * moving
    show = ease(1.55, 2.0, t) * ease(3.7, 3.1, t)
    ask = ease(12.2, 12.6, t)
    near = V(-0.46, 1.3, 0.34 - 0.36 * swing)
    near = lerp(lerp(near, V(-0.5, 1.95, 1.05), show), V(-0.98, 1.85, 0.42), ask)  # the onion, then a shrug
    far = lerp(V(0.44, 1.15, 0.12 + 0.44 * swing), V(0.98, 1.85, 0.42), ask)
    hands = [o + A @ near, o + A @ far]
    face = mood(t, [(0, "smile"), (1.7, "happy"), (3.4, "surprised"), (4.6, "smile"), (8.2, "smug"), (12.3, "surprised"), (14.35, "laugh")], blinks=(1.35, 5.4, 12.0))
    look = lerp(-0.75, 0.85, ease(3.7, 4.6, t)) if t < 9 else lerp(0.85, 0.12, ease(11.5, 12.2, t))
    pose(m, t, kozak, o, yaw, turn=look, nod=0.05 * sin(7 * t) * lips.speaking(t, "kozak"), feet=steps(phase, at, heading), hands=hands,
         bob=0.07 * sin(phase * pi) ** 2 * moving, lean=0.04 * moving, bank=0.05 * swing, expression=lips(t, face, who="kozak", power=1.35))
    props.food(m, hands[0] + up * 0.02, kind="onion", s=1.15)


def trade(m, t):
    """Petro drops a sack in front of Halia, and a minute later pays her for it."""
    turned = rot(-0.75)
    held = PETRO + turned @ V(0, 0.95, 1.12)
    give, back = ease(5.75, 6.35, t), ease(10.0, 10.8, t)
    out = give * (1 - back)
    sack = lerp(held, DOWN, out) + up * (0.55 * sin(pi * out) + 0.03 * sin(5 * t) * (1 - out))
    squash = 1 - 0.12 * sin(pi * ease(6.33, 6.62, t))
    props.sack(m, sack, yaw=0.2, kind="onion", h=1.25 * squash)

    pay = ease(9.55, 10.15, t)
    offer = ease(8.35, 8.8, t)
    purse = PETRO + turned @ V(0.1, 1.45, 0.8)
    hers = HALIA + rot(0.75) @ V(0.02, 1.4, 0.8) + up * 0.05 * sin(9 * t) * ease(11, 11.4, t)
    middle = V(3.78, 1.55, -0.95)
    note = lerp(lerp(purse, middle, ease(8.8, 9.4, t)), hers, pay)
    if offer > 0:
        props.money(m, note, yaw=0.15, s=1.15 * offer, n=5)

    hug = [sack + turned @ V(d * 0.6, 0.55, -0.1) for d in (-1, 1)]
    rest = [PETRO + turned @ V(d * 0.5, 1.2, 0.2) for d in (-1, 1)]
    hold = max(1 - ease(6.1, 6.4, t), ease(9.95, 10.1, t))
    hands = [lerp(r, h, hold) for r, h in zip(rest, hug)]
    hands[0] = lerp(hands[0], note, offer * (1 - ease(9.75, 9.95, t)))
    pose(m, t, petro, PETRO, -0.75, turn=lerp(-0.2, 0.55, ease(11.7, 12.3, t)), nod=0.07 * sin(8 * t) * ease(3.4, 3.8, t) * ease(6.3, 5.9, t), hands=hands,
         expression=mood(t, [(0, "neutral"), (3.4, "happy"), (6.4, "smug"), (8.3, "neutral"), (9.6, "happy"), (11.1, "shock")], blinks=(2.2, 5.1, 7.7, 12.9)))

    front = rot(0.75)
    right = lerp(HALIA + front @ V(0.36, 1.05, 0.2), HALIA + front @ V(0.55, 1.95, 0.55), ease(6.5, 6.8, t) * ease(8.3, 7.9, t))
    right = lerp(right, note, ease(9.2, 9.6, t))
    left = lerp(HALIA + front @ V(-0.4, 1.05, 0.2), note + up * 0.02 - front[:, 0] * 0.12, ease(10.9, 11.3, t))  # and she counts it
    pose(m, t, halia, HALIA, 0.75, turn=lerp(lerp(0.0, 0.2, ease(5.9, 6.3, t)), -0.65, ease(10.6, 11.1, t)), nod=0.18 * ease(6.2, 6.5, t) * ease(8.0, 7.5, t), hands=[left, right],
         expression=mood(t, [(0, "neutral"), (6.3, "surprised"), (7.5, "smug"), (9.7, "happy"), (11.0, "smug")], blinks=(1.8, 4.6, 7.4, 10.5)))


def animate(m, t):
    storyteller(m, t)
    trade(m, t)


walkabout = Shot(
    "walkabout",
    0,
    [
        (-1.0, (-3.4, 2.7, 5.4), (-7.35, 2.0, 0.3), 42),
        (0.6, (-2.9, 2.6, 5.2), (-5.8, 2.0, 0.3), 42),
        (2.5, (-0.6, 2.4, 5.2), (-2.5, 2.05, 0.2), 42),  # "one onion": it is in his hand
        (4.4, (3.2, 2.5, 6.6), (2.9, 1.75, -1.0), 44),  # past him, to the seller and the customer
        (6.4, (4.5, 2.4, 6.2), (3.7, 1.55, -1.2), 43),  # "sack": it lands
        (8.4, (5.0, 2.5, 5.9), (3.75, 1.7, -1.2), 43),
        (10.2, (4.7, 2.5, 5.7), (3.7, 1.75, -1.2), 43),  # the money crosses
        (11.2, (4.0, 2.3, 4.9), (2.8, 1.85, -1.2), 41),  # "from the granny": her face
        (12.7, (2.9, 2.5, 6.4), (0.6, 1.95, -0.2), 46),  # back to the storyteller, the two stay behind him
        (14.6, (2.7, 2.6, 6.9), (0.8, 1.95, -0.2), 47),
        (16.0, (2.6, 2.7, 7.2), (0.85, 1.95, -0.2), 47),
    ],
    light="day",
    shadow=((0, 0, -1), 17),
    sd=0.4,
)

scene = Scene(
    length=15.2,
    shots=[walkabout],
    world=world,
    cast=(kozak, halia, petro),
    animate=animate,
    music=0.7,
    cues=[(j / PACE, "step") for j in range(9)] + [(6.33, "thump"), (9.6, "pass"), (11.15, "chime")],
)
