"""Cover: the detective behind the raided bowl, two suspects behind her back."""
import runpy
from pathlib import Path

import numpy as np

film = runpy.run_path(str(Path(__file__).with_name("scene.py")))
globals().update({k: v for k, v in film.items() if not k.startswith("__")})
CREAM, HONEYED = ("#fffdf2", "#ffe9b8", "#b98a4e"), ("#ffe65c", "#ffab1f", "#b3551a")
LINES = [("ХТО З’ЇВ", 250, CREAM, 0.105, 2.5), ("КУТЮ?", 360, HONEYED, 0.235, 2.5)]
KEY = ((0.0, 3.2, 4.75), (0.0, 3.2, 0.0), 47)
TOP_DARK = 0.6


def animate(m, _):
    t = 6.9
    o = V(0, 0.95, -0.72)
    P.stool(m, V(0, 0, -0.72), colour="#c8372c")
    hold = o + V(0.36, 1.4, 1.02)
    head, H = pose(m, t, solomiyka, o, 0, id="Соломійка", turn=0.02, nod=-0.17, lean=0.05, hands=[o + V(-0.6, 1.42, 0.62), hold], expression="determined")
    honey_nose(m, head, H, t)
    lens(m, hold, unit(m.eye - hold), 1.02, 1.0, 0.4)
    # the suspects
    p = V(-1.45, 0.12, -2.1)
    A = rot(0.3)
    h, Hh = pose(m, t, panas, p, 0.3, turn=0.15, hands=[p + A @ V(-0.4, 1.4, 0.4), p + A @ V(0.4, 1.4, 0.4)], expression="scared")
    crumbs(m, panas, h, Hh, moustache=True)
    p = V(1.45, 0.66, -2.1)
    A = rot(-0.3)
    left, right = p + A @ V(-0.4, 1.2, 0.4), p + A @ V(0.35, 1.72, 0.62)
    h, Hh = pose(m, t, orysia, p, -0.3, turn=-0.1, hands=[left, right], expression="shock")
    d = unit(head_point(orysia, h, Hh, V(0.02, -0.07, 0.24)) - right)
    X.spoon(m, right - d * 0.12, right + d * 0.42, "#c98a4a", 0.95)
    crumbs(m, orysia, h, Hh)
    X.candle(m, TABLE + V(1.06, TOP, -0.55), t, 1.0, 0.4, 0.95)
    X.fir_tree(m, V(-1.95, 0, -4.05), 2.7, t, 1.0)
    X.garland(m, V(-6.0, 5.7, -4.5), V(-1.6, 5.75, -4.55), 0.4, 7, t)
    X.garland(m, V(1.6, 5.75, -4.55), V(6.0, 5.7, -4.5), 0.4, 7, t)
    m.uniforms.update(candle=tuple(m.flame), fire=(-5.3, 1.1, -2.1), flick=1.0, star=0.0, starDir=(0.0, 0.0, -1.0), spot=0.2, spotAt=(0.0, 3.0, 1.2))
