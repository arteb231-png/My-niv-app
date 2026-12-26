"""One street, three meetings, twelve seconds and no cut. Start new films from this scene.

The story is a walk: the hero leads the camera from place to place, and the camera changes size and side while it follows.
"""

from math import sin

import numpy as np

from engine.animation import gesture, mood, walk
from engine.camera import Shot
from engine.characters import pose
from engine.characters.presets import granny, hero, kozak, zoriana
from engine.core import V
from engine.environments import bank, house, lantern, pine, terrain
from engine.scene import Scene

SPEED = 0.81 * 2.2  # stride x cadence: the hero's steady pace along +X
START = -10.4


def hero_x(t):
    return START + SPEED * t


def world(m):
    terrain(m, np.linspace(-60, 60, 90), np.linspace(-55, 40, 80), lambda x, z: np.maximum(-z - 9, 0) * 0.12)
    house(m, V(-7.5, 0, -6.5), w=7, h=6, c=0.6, shop=True)
    house(m, V(9.5, 0, -7), w=7, h=7, c=0.2)
    rng = np.random.default_rng(4)
    for i in range(46):
        pine(m, V(rng.uniform(-28, 30), -0.1, rng.uniform(-26, -11)), rng.uniform(5, 12), i)
    for i, (x, z, h) in enumerate([(-1.6, -4.6, 5), (2.6, -5.4, 6.5), (4.4, -4.2, 4)]):
        pine(m, V(x, 0, z), h, i)
        bank(m, V(x, 0.05, z), (1.6, 0.5, 1.2))
    lantern(m, V(0.4, 3.2, -2.6))


# The camera starts beside him and slowly swings ahead, so we always see his face and, at the end, the whole street behind him.
# One arc in one direction: it never goes back and forth.
street = Shot(
    "street",
    0,
    [
        (-1.0, (-8.6, 4.8, 11.0), (-10.8, 2.0, -0.4), 44),
        (1.2, (-4.8, 2.9, 7.4), (-7.3, 1.95, -0.7), 43),  # crane down: his face and the shop
        (3.0, (-1.4, 2.4, 6.1), (-4.6, 2.05, -0.8), 43),  # Zoriana greets him
        (5.0, (2.7, 2.3, 6.2), (-0.9, 2.0, -0.6), 43),  # past the trees
        (6.9, (6.6, 2.3, 5.7), (2.1, 1.95, -0.8), 43),  # the granny
        (8.6, (10.4, 2.4, 5.2), (5.2, 2.0, -0.7), 43),
        (10.4, (14.6, 2.7, 4.1), (8.3, 2.1, -0.9), 43),  # the Cossack laughs
        (12.0, (18.6, 3.7, 2.2), (10.2, 2.0, -0.7), 43),  # crane up: everybody is still waving behind him
        (13.0, (20.4, 4.3, 1.4), (11.2, 1.9, -0.7), 43),
    ],
    light="noon",
    shadow=((0, 0, 0), 19),
    sd=0.42,
)


def greet(m, t, who, x, side, meet, face):
    """Somebody by the road who turns to the hero, waves and watches him go."""
    look = 0.62 * np.tanh((hero_x(t) - x) * 0.7)
    w = gesture(t, meet - 1.1, meet + 1.9)
    o = V(x, 0, -2.1)
    size = 1 if who is not granny else 0.8
    lift = V(x + side * (0.75 + 0.12 * sin(15 * t)), 2.55 * size, -1.8)
    rest = V(x + side * 0.55, 1.15 * size, -1.9)
    hands = [None, None]
    hands[(side + 1) // 2] = rest + (lift - rest) * w
    # The feet stay planted: only the head follows him, a turning yaw would slide the shoes.
    pose(m, t, who, o, turn=look, nod=0.06 * w * sin(9 * t), hands=hands,
         expression=mood(t, [(0, "neutral"), (meet - 1.2, face)], blinks=(meet - 1.6, meet + 1.7)))


def animate(m, t):
    walk(
        m, t, hero, V(START, 0, 0), 1.5708, stride=0.81, cadence=2.2,
        # He faces the camera and glances at each neighbour just before they pass.
        turn=-0.35 + 0.75 * (gesture(t, 1.5, 3.1) + gesture(t, 5.2, 6.8) + gesture(t, 8.5, 10.1)),
        wave=gesture(t, 2.4, 4.2) + gesture(t, 9.6, 11.4),
        expression=mood(t, [(0, "neutral"), (2.3, "happy"), (4.6, "smile"), (6.3, "surprised"), (7.6, "smile"), (9.6, "laugh")],
                        blinks=(1.0, 5.2, 8.3)),
    )
    greet(m, t, zoriana, -4.9, -1, 3.0, "happy")
    greet(m, t, granny, 1.9, 1, 6.7, "smug")
    greet(m, t, kozak, 8.2, -1, 10.2, "laugh")
    m.air.snow(m.eye, t)


scene = Scene(
    length=12,
    shots=[street],
    world=world,
    cast=(hero, zoriana, granny, kozak),
    animate=animate,
    signs=("", "", "ПЕКАРНЯ"),
    cues=[(j / 2.2, "step") for j in range(26)],
)
