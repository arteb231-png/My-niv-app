"""Cover: the lighthouse is dark, the storm is on, and Ostap has one candle."""
import runpy
from math import cos, pi, sin
from pathlib import Path

import numpy as np

film = runpy.run_path(str(Path(__file__).with_name("scene.py")))
globals().update({k: v for k, v in film.items() if not k.startswith("__")})
CREAM, FIRE = ("#fffdf2", "#ffe2a6", "#b07b45"), ("#ffe65c", "#ff9a1c", "#a8441a")
LINES = [("МАЯК", 330, CREAM, 0.105, 2.5), ("ПОГАС!", 330, FIRE, 0.235, 2.5)]
ANGLE, FAR = 2.78, 62.0
EYE = V(FAR * sin(ANGLE), 1.7, FAR * cos(ANGLE))
AHEAD = unit(V(-EYE[0], 0, -EYE[2]))
LOOK = unit(rot(np.deg2rad(4.2)) @ AHEAD + V(0, 0.068, 0))
FLAT = unit(V(LOOK[0], 0, LOOK[2]))
SIDE = unit(np.cross(LOOK, up))
KEY = (tuple(EYE), tuple(EYE + LOOK * 7.4), 38)
TOP_DARK, TOP_COLOUR = 0.45, (8, 12, 40)
SHADOW = ((2, 2, 0), 19)
BACK = float(np.arctan2(-LOOK[0], -LOOK[2]))
boat.__globals__["BOAT"] = EYE + FLAT * 34 + SIDE * 3.6 + V(0, SEA - EYE[1], 0)
CREW = boat.__globals__["BOAT"] + V(0, 2, 0)
# The dark tower keeps its red and white stripes in the lightning.
film["SHADER"] = film["SHADER"].replace("vec3(1.)+bl*vec3(1.1,.68,.22)", "vec3(1.)+bl*vec3(.75,.22,-.22)").replace("float bl=boatOn", "if(k>=20&&k!=90&&length(p.xz)<8.)col*=vec3(2.3,1.5,1.0);\n        if(length(p-vec3(CREW))<7.)col*=k<20?vec3(1.75,1.5,1.25):vec3(2.6,2.,1.3);\n        float bl=boatOn").replace("vec3(CREW)", "vec3(%.2f,%.2f,%.2f)" % tuple(CREW))


def animate(m, _):
    t = 14.0
    sea(m, t)
    lens(m, t)
    door(m, t)
    o = EYE + FLAT * 5.7 - SIDE * 0.42 - V(0, 3.0, 0)
    A = rot(BACK)
    c = o + A @ V(0.74, 1.62, 0.7)
    pose(m, t, ostap, o, BACK, turn=0.1, nod=-0.02, lean=0.04, hands=[o + A @ V(-0.62, 1.35, 0.35), c], expression="scared", id="Остап")
    # the boat that cannot see the shore
    k, R = boat(m, t)
    for i, (who, x, z) in enumerate(((hnat, -2.0, 0.0), (yurko, -0.85, 0.35), (marta, 1.5, 0.1), (tymko, 2.45, 0.0))):
        b = 0.75 if who is tymko else 1.0
        p, f = k.at(x, 0.36, z), rot(BACK)
        pose(m, t, who, p, BACK, turn=0.1 * (-1) ** i, feet=[(p + f @ V(0.2 * d * b, 0, 0), None) for d in (-1, 1)], hands=[p + f @ V(0.7 * d * b, 2.7 * b, 0.3) for d in (-1, 1)], expression="scared", id=who.name)
    X.candle(m, c, t, 1.1, 0.44, 1.2)
    m.ball(m.flame - FLAT * 0.09 - V(0, 0.03, 0), V(0.06, 0.13, 0.05), GLOW, ink("#fffdf0"), np.eye(3), 15, 11)
    # lightning beside the tower
    g = np.random.default_rng(12)
    far = EYE + unit(FLAT - SIDE * 0.115) * 50
    pts = [far + SIDE * (1.0 - 0.42 * i + 1.0 * g.uniform(-1, 1)) + V(0, 15.5 - 1.7 * i, 0) for i in range(9)]
    b = Kit(m, V(0, 0, 0))
    b.path([tuple(q) for q in pts], np.linspace(0.17, 0.05, 9), "#ffffff", GLOW, n=6)
    for i, d in ((2, 1), (4, -1), (5, 1)):
        b.path([tuple(pts[i]), tuple(pts[i] + SIDE * 1.1 * d - V(0, 1.2, 0)), tuple(pts[i] + SIDE * 1.5 * d - V(0, 2.6, 0))], [0.09, 0.06, 0.02], "#ffffff", GLOW, n=6)
    weather(m, t)
    m.uniforms.update(room=0.0, candle=(0.0, 2.0, 0.0), lampy=0.0, lampPos=tuple(LENS), beamDir=(0.0, 0.0, 1.0), beam=0.0, star=0.0, bolt=0.3, clear=0.0,
                      boatLamp=tuple(m.flame + A @ V(-0.2, 0.3, 0.9)), boatOn=0.75, flame=tuple(m.flame), halo=0.55)
