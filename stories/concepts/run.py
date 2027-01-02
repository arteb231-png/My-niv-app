import sys
from pathlib import Path
ROOT = Path(sys.argv[1]); sys.path.insert(0, str(ROOT)); HERE = Path(__file__).parent
from math import pi
from engine import props as P
from engine.camera import Shot
from engine.characters.presets import role, hero, girl, granny
from engine.core import V, rot, tilt, roll
from engine.effects import EFFECTS
from engine.kit import Kit
from engine.moves import act
from engine.renderer import Renderer
from engine.review import save
from engine.scene import Scene
import sets as S

def shot(eye, aim, fov, light, sh=16):
    return [Shot("c", 0, [(-1, eye, aim, fov), (3, eye, aim, fov)], light=light, shadow=((aim[0], 0, 0), sh), rim=1)]

from cast import *
import desert
def bank_world(m):
    k = S.bank(m)
    S.tablet(Kit(m, V(1.72, 1.68, -1.4), -0.1, 0.98))
    S.rope(k, (-4.4, 2.3), (-2.3, 1.1))
def bank_anim(m, t):
    r = act(m, t, DWAYNE, [(0, "gasp")], V(-0.75, 0, 0.45), 0.5, expression="shock", hold=False); bandana(gear(m, DWAYNE, r))
    S.moneybag(Kit(m, V(0.55, 0, 1.3), -0.1, 0.8))
    q = act(m, t, MARLENE, [(0, "hips")], V(0.4, 0, -2.9), 0.1, expression="smug", hold=False); beehive(gear(m, MARLENE, q))
    a = act(m, t, KAYLA, [(0, "drink")], V(-1.95, 0, -0.35), 0.5, expression="squint", hold=False); iced(Kit(m, a.b, 0.3, 1.1))
    b = act(m, t, EARL, [(0, "cross_arms")], V(-2.95, 0, -0.9), 0.55, expression="angry", hold=False); trucker(gear(m, EARL, b))
    EFFECTS["sweat"].draw(m, r.head, 0.5)
def hoa_world(m):
    k = S.suburb(m, porch=False)
    for r in range(4):
        for c in range(9):
            x = -4.4 + 1.1 * c
            if abs(x) < 1.2 and r < 3: continue
            S.fine(k.sub(x, 1.15 + 1.08 * r, -3.9), amount=("$50", "$75", "$100")[(r + c) % 3], R=roll(0.05 * ((3 * r + c) % 5 - 2)), s=1.3)
    for x, z, a in [(-2.15, 1.5, 1.0), (-3.0, 0.0, 0.6), (2.5, 0.9, -0.8), (3.1, -0.6, -0.5), (-1.9, -1.3, 0.3), (2.0, -1.5, -0.2)]:
        S.flamingo(Kit(m, V(x, 0, z), a, 1.0))
def hoa_anim(m, t):
    a = act(m, t, DOT, [(0, "give")], V(-1.0, 0, 2.4), 0.55, expression="joy", hold=False); curlers(gear(m, DOT, a))
    b = act(m, t, BRAD, [(0, "write")], V(1.15, 0, 2.7), -0.45, expression="rage", hold=False); visor(gear(m, BRAD, b))
    clipboard(Kit(m, b.a + V(0, 0.12, 0), -0.45, 1.0, R=rot(-0.45) @ tilt(-0.9)))
    S.fine(Kit(m, a.b + V(0.05, 0.3, 0.1), 0.15), amount="$100", s=1.15)
def july_anim(m, t):
    b = act(m, t, MILO, [(0, "give")], V(-0.75, 0.0, 1.1), 1.5, turn=-0.7, expression="happy", hold=False); box_helmet(gear(m, MILO, b))
    a = act(m, t, HANK, [(0, "scratch_head")], V(0.55, 0.68, -1.25), -0.2, expression="surprised", hold=False)
    P.pumpkin(m, b.a + V(0, -0.42, 0), 0.4, s=0.58)
ALL = {
 "1-tip": (bank_world, bank_anim, shot((0.75, 2.9, 11.0), (-0.3, 2.7, -1), 50, "indoor"), (DWAYNE, MARLENE)),
 "2-fines": (hoa_world, hoa_anim, shot((0.5, 2.7, 12.0), (0.0, 2.65, 0), 47, "day"), (DOT, BRAD)),
 "3-july": (desert.trailer, july_anim, shot((1.9, 2.0, 11.0), (0.15, 3.1, -1.5), 50, sys.argv[3] if len(sys.argv) > 4 else "moonlit"), (MILO, HANK)),
}
width = int(sys.argv[2])
for name in sys.argv[-1:]:
    w, a, sh, cast = ALL[name]
    r = Renderer(Scene(2, sh, w, a, cast=cast, music=0), width, [])
    save(HERE / f"{name}.png", r.draw(18, still=True)); r.ctx.release(); print(name, "ok")
