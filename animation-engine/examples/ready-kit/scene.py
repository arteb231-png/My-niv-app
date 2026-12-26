"""Everything from the ready base: a place, roles, props, moves, effects and camera moves. Ten seconds, one take.

Swap the names to get another film: `python -m engine catalog` draws all of them.
"""

from engine import places, props
from engine.camera import Shot
from engine.camera.moves import film
from engine.characters.presets import role
from engine.core import V
from engine.effects import EFFECTS
from engine.moves import act
from engine.scene import Scene

BANG = 5.2
SCIENTIST, KNIGHT = V(-1.3, 0, 0.6), V(1.5, 0, 0.5)


def world(m):
    places.laboratory(m)
    props.round_table(m, V(0.1, 0, 1.5), s=0.62)


def animate(m, t):
    # The knight has come to have his sword mended with chemistry.
    a = act(m, t, role("scientist"), [(0, "think"), (2.2, "idea"), (3.6, "magic"), (BANG, "gasp"), (7.0, "shrug")], SCIENTIST, 0.55)
    b = act(m, t, role("knight"), [(0, "tantrum"), (2.4, "cross_arms"), (BANG, "cover_ears"), (7.2, "clap")], KNIGHT, -0.45)
    flask = V(0.1, 0.99, 1.5)
    if t < BANG:
        props.potion(m, flask, colour="#7af0a0", s=1.3)
    else:
        props.crown(m, flask, s=0.8)
        EFFECTS["sparkles"].draw(m, flask + V(0, 0.4, 0), t - BANG)
    EFFECTS["idea"].draw(m, a.head, t - 2.4)
    EFFECTS["explosion"].draw(m, flask + V(0, 0.4, 0), t - BANG, s=0.55)
    EFFECTS["hearts"].draw(m, b.head, t - 7.4)


keys = film(
    0,
    [
        (2.2, "push_in", {"k": 0.8}),
        (1.6, "close", {"on": SCIENTIST, "dist": 4.6}),
        (1.4, "detail", {"on": (0.1, 0, 1.5), "height": 1.6, "dist": 5.2}),
        (0.7, "wide", {"dist": 11}),
        (1.6, "hold"),
        (2.5, "push_in", {"k": 0.55, "on": KNIGHT}),
    ],
    on=(0.1, 0, 0.6),
    side=-6,
    dist=10.5,
)

scene = Scene(10, [Shot("take", 0, keys, light="indoor", shadow=((0, 0, 0), 16), sd=0.25)], world, animate, cues=[(BANG, "boom")])
