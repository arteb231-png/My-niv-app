"""«Quick Lift / Patchwork», 30 seconds: the whole 16 s film with three new pairs of scenes between its pieces.

A (after 7 s): above - one balloon left, and a bird lands on it; below - Mia and Nana sew the red heart together.
B (after 11 s): above - she tries to blow up a torn balloon; below - the patchwork climbs through the storm.
C: above - the showman walks past with his phone; below - the balloon breaks through the clouds.
"""
import runpy
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from engine import props as P  # noqa: E402
from engine.animation import mood, sit  # noqa: E402
from engine.characters import pose  # noqa: E402
from engine.core import V, ease, lerp, roll, rot, tilt  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.effects.weather import weather  # noqa: E402
from engine.kit import CLOTH, SHINY, Kit, shade  # noqa: E402
from longer import New, longer  # noqa: E402
from split import planted, turned, walk, way  # noqa: E402

g = runpy.run_path(str(HERE.parent / "patchwork" / "scene.py"))
A, B, C, SEAT, MOUTH, CREAM, RED, WARM = (g[k] for k in ("A", "B", "C", "SEAT", "MOUTH", "CREAM", "RED", "WARM"))
mia, star, nana, keys = g["mia"], g["star"], g["nana"], g["keys"]
S = V(1600, 0, 0)                                             # inside the storm cloud


# ---------- A: the last balloon / the heart ----------
LAND, PECK = 1.75, 3.75


def last_balloon(m, u):
    m.uniforms["storm"], m.uniforms["wind"] = 0.36, 0.15
    y = 0.95 - 0.09 * u + 0.05 * sin(3.4 * u) - 0.1 * float(ease(LAND, LAND + 0.3, u) * (1 - ease(LAND + 0.3, LAND + 0.8, u)))
    o = A + V(1.4, y, 0.35)
    hand = g["fist"](0, o)
    tb = 7.06 + 0.12 * u                                      # the bunch at a second when one is left
    g["party"](m, tb, hand)
    top = hand + V(0.1, 1.35, 0) + V(0.09 * sin(2.3 * tb + 13.6), 0.07 * sin(3.1 * tb + 8), 0.05 * cos(2.0 * tb + 8)) + V(0, 0.5, 0)
    fly = float(ease(0.35, LAND, u))
    here = lerp(top + V(3.4, 1.5, -0.6), top, fly) + V(0, 0.35 * sin(pi * fly), 0)
    peck = max(0.0, sin(15 * (u - PECK))) * float(ease(PECK, PECK + 0.05, u) * (1 - ease(4.55, 4.6, u)))
    lean = 0.22 * float(ease(2.6, 3.2, u))                    # it bends down and studies the rubber
    R = rot(pi - 0.55) @ roll(-(lean + 0.75 * peck))
    m0 = Kit(m, here, R=R)
    turned(m, lambda: P.bird(m, V(0, 0, 0), 0.0, 1.45, colour="#f3a23c", t=u if u < LAND else None), here, R)
    del m0
    look = float(ease(0.9, 1.3, u))
    shoo = float(ease(2.35, 2.6, u) * (1 - ease(3.5, 3.7, u)))
    cling = hand + V(-0.16, -0.22, 0.05)
    left = lerp(cling, o + V(-0.55 + 0.25 * sin(13 * u), 2.75, 0.45), shoo)
    g["dangle"](m, u, mia, o, 0.15, kick=0.26, turn=0.12 * look + 0.05 * sin(2 * u), nod=-0.12 - 0.16 * look, hands=[left, hand],
                expression=mood(u, [(0, "scared"), (1.15, "surprised"), (2.4, "angry"), (PECK - 0.1, "fear")]), id="mia")


HEART = B + V(g["LINE_X"], 2.3, g["LINE_Z"] + 0.1)
BLOOM = 3.75


def heart(w, k=1.0):
    return np.stack((0.052 * 16 * np.sin(w) ** 3 * k, 0.052 * (13 * np.cos(w) - 5 * np.cos(2 * w) - 2 * np.cos(3 * w) - np.cos(4 * w)) * k), -1)


def sewing(m, u):
    weather(m, u, "fog", power=0.25)
    m.uniforms["storm"] = 0.5
    g["gather"](m, 9.0 + u)
    k = Kit(m, V(0, 0, 0))
    on = float(ease(0.3, 0.9, u))                             # the heart is pressed to the cloth
    c = HEART + V(0, 0, 0.5 * (1 - on))
    beat = 1 + 0.1 * float(np.exp(-4 * (u - BLOOM)) * abs(sin(9 * (u - BLOOM)))) if u > BLOOM else 1.0
    w = np.linspace(0, 2 * pi, 41)
    wave = lambda q: 0.03 * np.sin(3 * q[..., 0] + 2.4 * u) * (0.4 + 0.6 * on)
    rows = []
    for s in (1.0, 0.75, 0.5, 0.25, 0.01):
        q = heart(w, s * beat)
        rows.append(np.stack((c[0] + q[:, 0], c[1] + q[:, 1], c[2] + wave(q) + 0.05 * (1 - s)), 1))
    k.sheet(rows, "#e2373f", CLOTH)
    n = 34
    show = float(ease(0.95, BLOOM - 0.1, u)) * n              # seam by seam round the edge
    at = c
    for i in range(n):
        if i > show:
            break
        a, b = (heart(np.array(2 * pi * (i + z) / n), 0.9 * beat) for z in (0.18, 0.82))
        p, q = (V(c[0] + z[0], c[1] + z[1], c[2] + float(wave(z)) + 0.06) for z in (a, b))
        k.rod(tuple(p), tuple(q), 0.03, "#fff1c9", n=7)
        at = q
    o, v = B + V(g["LINE_X"] - 1.62, 0, -0.95), B + V(g["LINE_X"] + 1.62, 0, -0.95)
    done = float(ease(BLOOM, BLOOM + 0.35, u))
    dab = 0.16 * abs(sin(7.5 * u)) * (1 - done) * float(ease(0.9, 1.0, u))
    tip = at + V(0.1, 0.05, 0.1 + dab)
    # the needle hand reaches from Nana's side; only its point touches the seam
    fist = lerp(tip + V(0.42, 0.18, 0.2), v + V(-0.55, 1.75, 0.55), done)
    d = tip - fist
    d = d / np.linalg.norm(d)
    side = np.cross(V(0, 0, 1), d)
    side = side / np.linalg.norm(side)
    R = np.column_stack((side, d, np.cross(side, d)))
    if done < 0.5:
        g["needle"](m, fist + d * 0.1, R)
        k.path([tuple(at), tuple(lerp(at, fist, 0.5) - V(0, 0.35, -0.1)), tuple(fist - d * 0.5), tuple(fist - d * 0.62 - V(0, 0.22, 0))], 0.018, "#ffd257", n=6, bend=True)
    if u > BLOOM:
        EFFECTS["sparkles"].draw(m, HEART + V(0, 0.3, 0.3), u - BLOOM)
        if u < BLOOM + 0.9:
            EFFECTS["sparkles"].draw(m, HEART + V(0.4, -0.2, 0.3), max(0.0, u - BLOOM - 0.1))
    hold = c + V(-0.72, 0.12, 0.1)
    pose(m, u, mia, o, 0.95, feet=planted(mia, o, 0.7), turn=0.2 * (1 - done) + 0.05, nod=-0.02, lean=0.05,
         hands=[lerp(c + V(-0.5, -0.32, 0.14), o + V(-0.5, 2.2, 0.45), done), lerp(hold, HEART + V(-0.45, 0.0, 0.2), done)], expression=mood(u, [(0, "sad"), (0.8, "neutral"), (1.8, "smile"), (BLOOM + 0.05, "joy")]), id="mia")
    pose(m, u, nana, v, -0.95, feet=planted(nana, v, -0.7), turn=-0.2 * (1 - done) - 0.05, nod=0.03, lean=0.05,
         hands=[fist, lerp(c + V(0.62, -0.22, 0.14), v + V(0.35, 1.05, 0.45), done)], expression=mood(u, [(0, "smile"), (BLOOM + 0.05, "joy")]), id="nana")


def sewing_light(L, u):
    if u > BLOOM:
        L.glow(HEART + V(0, 0, 0.3), 1.5, WARM, 0.55 * float(np.exp(-1.6 * (u - BLOOM))))
    L.glow(HEART, 2.6, WARM, 0.12)


# ---------- B: no air left / through the storm ----------
SLIP, FALLEN = 2.65, 4.05


def puffs(u):
    """How big the torn balloon is: three breaths, then it escapes."""
    r = 0.1 + sum(0.095 * float(ease(a, a + 0.35, u)) for a in (0.55, 1.2, 1.85))
    return r if u < SLIP else 0.1 + (r - 0.1) * float(1 - ease(SLIP, FALLEN - 0.2, u))


def no_air(m, u):
    m.uniforms["storm"], m.uniforms["wind"] = 0.74, 0.15
    blow = max(float(ease(a, a + 0.12, u) * (1 - ease(a + 0.35, a + 0.5, u))) for a in (0.55, 1.2, 1.85))
    mouth = SEAT + V(0.12, 1.36, 0.72)
    r = puffs(u)
    held = mouth + V(0.02, -0.02, 0.1)
    if u < SLIP:
        ball, R = held + V(0.04, 0.02, r * 0.9), tilt(pi / 2 - 0.2)
    else:                                                     # it whistles away in loops and drops into the puddle
        w = min(1.0, (u - SLIP) / (FALLEN - SLIP))
        loop = 7.5 * w
        ball = held + V(-0.45 * w + 1.15 * sin(loop) * (1 - w) ** 0.4, 0.15 + 0.95 * sin(pi * min(1, 1.15 * w)) - 1.35 * w * w, 0.2 + 0.35 * sin(0.7 * loop))
        ball[1] = max(ball[1], 0.12)
        R = roll(2.2 * loop) @ tilt(1.1)
    k = Kit(m, ball, R=R)
    limp = float(np.clip((0.2 - r) / 0.11, 0, 1))
    k.ball(0, 0, 0, V(r * 0.95, r * (1.15 - 0.45 * limp), r * (1 - 0.4 * limp)), "#ff5a4d", SHINY, n=25, rows=17)
    k.turn(0, -r * 1.15 - 0.07, 0, [0.05, 0.025, 0.045], [0, 0.05, 0.1], "#d8463b", SHINY, n=13)
    k.sheet([[(0.02, r * 0.2, r * 0.8), (0.12 + 0.3 * r, r * 0.4, r * 0.85)], [(0.05, r * 0.65, r * 0.7), (0.16 + 0.3 * r, r * 0.95, r * 0.55)]], "#ff8a7c", CLOTH)   # the tear
    if blow > 0.2 or SLIP < u < FALLEN:                       # air hisses out
        for i in range(5):
            w = (3.1 * u + 0.618 * i) % 1
            m.air.emit(ball + V(0.2 + 0.5 * w, 0.1 + 0.25 * w * (i % 3 - 1), 0.1), 0.07 + 0.06 * w, 0.5 * (1 - w), 2, i)
    if FALLEN < u < FALLEN + 0.5:
        for i in range(12):                                   # a small splash
            w, a = (u - FALLEN) / 0.5, 2.399 * i
            m.air.emit(ball + V(0.5 * w * cos(a), 0.05 + 0.9 * w * (1 - w) * (1 + 0.4 * (i % 3)), 0.35 * w * sin(a)), 0.045, 0.8 * (1 - w), 0, i)
    follow = float(ease(SLIP, SLIP + 0.3, u) * (1 - ease(FALLEN - 0.1, FALLEN + 0.35, u)))
    out = float(ease(SLIP, SLIP + 0.25, u) * (1 - ease(FALLEN, FALLEN + 0.4, u)))
    left = lerp(lerp(held + V(-0.1, -0.05, 0.02), SEAT + V(-0.62, 0.15, 0.35), float(ease(FALLEN - 0.1, FALLEN + 0.4, u))), SEAT + V(-0.78, 1.75, 0.55), out)
    right = lerp(lerp(held + V(0.1, -0.05, 0.02), SEAT + V(0.62, 0.62, 0.72), float(ease(FALLEN - 0.1, FALLEN + 0.4, u))), SEAT + V(0.95, 1.8, 0.5), out)
    sit(m, u, mia, SEAT, 0.12, legs=0.85, turn=0.05 - 0.45 * follow, nod=0.1 - 0.1 * blow - 0.22 * follow + 0.2 * float(ease(FALLEN, FALLEN + 0.4, u)), lean=0.1 - 0.05 * blow, hands=[left, right],
        expression=mood(u, [(0, "determined"), (SLIP, "shock"), (FALLEN + 0.05, "sad")]), id="mia")
    for i in range(8):                                        # the same scraps in the grass
        if i == 0:
            continue
        a = 2.4 * i
        g["scrap"](m, A + V(0.4 + (1.5 + 0.2 * i) * cos(a), 0.09, 0.9 + (0.7 + 0.08 * i) * sin(a)), rot(a), g["PARTY"][i], 0.24, i)


BLAST = 2.7                                                   # the flame grows and the balloon climbs
FLASHES = (0.75, 2.05)


def climb(u):
    """How far the cloud walls have sunk past the basket."""
    return 1.9 * u + 5.5 * float(ease(BLAST, 5.6, u)) * (u - BLAST) / 2.9 if u > BLAST else 1.9 * u


def storm_world(m):
    k, q = Kit(m, S), np.random.default_rng(12)
    for i in range(70):
        far = 0.12 + 0.88 * (i / 70) ** 1.4
        z = -12 - 60 * far
        P.cloud(m, k.at(q.uniform(-1, 1) * (12 + 52 * far), q.uniform(-1, 1) * (12 + 36 * far) + 3, z), q.uniform(-0.6, 0.6), 2.5 + 6 * far, colour=("#6f789a", "#7f88a8", "#626b8e")[i % 3])


def through(m, u):
    weather(m, u, "rain", power=1.0 - 0.5 * float(ease(3.4, 5.0, u)))
    calm = float(ease(BLAST, 4.8, u))
    m.uniforms["storm"] = 0.8 - 0.2 * calm
    rough = 1 - 0.75 * calm
    o = S + V(0.5 + 0.16 * sin(2.6 * u) * rough, 0.9 + 0.12 * sin(3.7 * u) * rough + 0.35 * calm, 0)
    burn = 0.35 + 0.1 * sin(9 * u) * rough + 1.0 * float(ease(BLAST, BLAST + 0.15, u)) - 0.3 * float(ease(BLAST + 0.8, BLAST + 1.6, u))
    R = roll(0.075 * sin(2.6 * u + 0.6) * rough)
    g["envelope"](m, o + V(0, MOUTH, 0), R, 1.0, 1.0, 2 * u)
    g["basket"](m, o, 1.0, burn=burn, t=u)
    m.uniforms["flash"], m.uniforms["burst"] = 0.14 + 0.2 * min(burn, 1.3), o + V(0, MOUTH + 0.2, 2.2)
    k = Kit(m, V(0, 0, 0))
    pull = float(ease(BLAST - 0.35, BLAST - 0.05, u) * (1 - ease(BLAST + 1.1, BLAST + 1.5, u)))
    a, b = o + V(-0.62, 0.12, -0.05), o + V(0.6, 0.12, 0.0)
    cord = o + V(-0.12, 2.95 - 0.28 * pull, 0.35)             # the cord of the burner
    k.path([(o[0], o[1] + MOUTH - 0.75, o[2] + 0.1), tuple(cord)], 0.02, CREAM, n=6)
    k.ball(*cord, 0.07, RED, SHINY, n=13, rows=9)
    duck = max(float(np.exp(-3.2 * (u - f))) if u > f else 0.0 for f in FLASHES)
    joy = float(ease(BLAST + 0.3, BLAST + 0.8, u))
    pose(m, u, mia, a, 0.2, feet=[(p, None) for p, *_ in planted(mia, a, 0.2)], turn=0.1 - 0.15 * joy, nod=0.12 * duck - 0.24 * pull - 0.12 * joy, lean=0.08 * duck, bob=-0.05 * duck,
         hands=[a + V(-0.52, 1.36, 0.66), lerp(a + V(0.42, 1.36, 0.8), cord + V(0, -0.03, 0.02), pull)], expression=mood(u, [(0, "scared"), (BLAST - 0.35, "determined"), (BLAST + 0.4, "surprised"), (BLAST + 1.1, "joy")]), id="mia")
    hug = float(ease(1.0, 1.3, u) * (1 - ease(BLAST + 0.6, BLAST + 1.0, u)))
    pose(m, u, nana, b, -0.25, feet=[(p, None) for p, *_ in planted(nana, b, -0.25)], turn=-0.25 + 0.1 * joy, nod=0.1 * duck - 0.12 * joy, lean=0.06 * duck, bob=-0.04 * duck,
         hands=[lerp(b + V(-0.35, 1.36, 0.8), a + V(0.42, 1.55, 0.42), hug), b + V(0.45, 1.36, 0.7)], expression=mood(u, [(0, "determined"), (1.05, "smile"), (BLAST + 0.4, "happy")]), id="nana")
    q = np.random.default_rng(5)
    for i in range(15):                                       # shreds of cloud rush down past them
        x, z, s, h0 = q.uniform(-7, 8), q.uniform(-9, -3.2), q.uniform(0.8, 1.7), 18 * i / 15
        y = 12 - (h0 + climb(u) * (1.2 + 0.1 * (i % 3))) % 18
        P.cloud(m, S + V(x, y, z), 0.3 * (i % 3 - 1), s, colour=("#8b93b3", "#7b84a6")[i % 2])
    for i in range(12):
        y = 9 - (1.4 * i + 1.6 * climb(u)) % 14
        m.air.emit(S + V(-6 + 1.1 * i, y, 1.0 - 0.5 * (i % 3)), 1.5, 0.16, 2, i)


def through_light(L, u):
    burn = 0.35 + 1.0 * float(ease(BLAST, BLAST + 0.15, u)) - 0.3 * float(ease(BLAST + 0.8, BLAST + 1.6, u))
    p = S + V(0.5, 0.9 + MOUTH, 0)
    L.glow(p, 0.7, (1.0, 0.9, 0.6), 0.5 * burn)
    L.glow(p + V(0, 0.5, 0), 3.0, WARM, 0.32 * burn)
    dawn = float(ease(3.2, 5.0, u))                           # light above the clouds is close
    L.glow(S + V(0, 26, -30), 24, g["SUN"], 0.5 * dawn)
    hit = max((float(np.exp(-9 * (u - f))) if u >= f else 0.0) for f in FLASHES)
    return np.array((0.72, 0.86, 1.0)) * 0.4 * hit


# ---------- C: the showman walks past / above the clouds ----------
def passed_by(m, u):
    m.uniforms["storm"], m.uniforms["wind"] = 0.74, 0.12
    see = float(ease(0.3, 0.7, u) * (1 - ease(2.6, 3.1, u)))
    wave = float(ease(0.7, 1.05, u) * (1 - ease(2.4, 2.9, u)))
    sunk = float(ease(2.6, 3.3, u))
    string = SEAT + V(0.62, 0.62, 0.72)
    sit(m, u, mia, SEAT, 0.12, legs=0.85, turn=float(way(u, (0, 0.1), (0.3, 0.1), (0.8, -0.55), (2.4, 0.35), (3.2, 0.1))), nod=0.24 - 0.24 * see + 0.08 * sunk, lean=0.1 + 0.05 * sunk,
        hands=[lerp(SEAT + V(-0.62, 0.15, 0.35), SEAT + V(-0.75, 2.05 + 0.16 * sin(11 * u), 0.3), wave), string], expression=mood(u, [(0, "sad"), (0.45, "surprised"), (1.0, "smile"), (2.6, "sad")]), id="mia")
    k = Kit(m, string)
    k.path([(0, 0, 0), (0.12, 0.12, 0.05), (0.3, -0.1, 0.12), (0.42, -0.42, 0.16), (0.62, -0.92, 0.25), (0.95, -0.98, 0.3)], 0.014, CREAM, n=6, bend=True)
    k.turn(0.95, -1.0, 0.3, [0.05, 0.03, 0.07, 0.11, 0.05], [0, 0.04, 0.1, 0.16, 0.2], "#ffc62e", SHINY, R=roll(-1.2), n=13)
    s = A + V(-4.6, 0, -2.4)
    w = 2.5 * 0.95 * u
    ear = s + V(w + 0.12, 2.15, 0.62)
    walk(m, u, star, s, pi / 2, 0.95, 2.5, [s + V(w + 0.3 * sin(6 * u), 1.05, -0.4), ear], turn=-0.25, nod=-0.05, expression="smug", id="showman")
    P.phone(m, ear + V(0.02, 0.06, -0.02), pi / 2, 1.1)
    for i in range(1, 8):
        a = 2.4 * i
        g["scrap"](m, A + V(0.4 + (1.5 + 0.2 * i) * cos(a), 0.09, 0.9 + (0.7 + 0.08 * i) * sin(a)), rot(a), g["PARTY"][i], 0.24, i)


RISE = 0.6                                                    # the crown shows above the cloud


def spot_c(u):
    return C + V(0.6, float(way(u, (-0.3, -13.4), (3.7, -0.6))) + 0.1 * sin(1.5 * u), -5.5)


def above(m, u):
    weather(m, u, "clear")
    k = float(ease(0.8, 4.0, u))
    m.uniforms["storm"], m.uniforms["dawn"] = 0.5 - 0.1 * k, 0.32 + 0.18 * k
    o = spot_c(u)
    burn = 1.0 - 0.4 * float(ease(2.8, 3.8, u))
    up30 = V(0, 30, 0)                                        # drawn high and moved down: the cloth never lies on a floor here
    turned(m, lambda: g["envelope"](m, o + V(0, MOUTH, 0) + up30, roll(0.03 * sin(1.7 * u)), 1.0, 1.0, u), -up30, np.eye(3))
    g["basket"](m, o, 1.0, burn=burn, t=u)
    m.uniforms["flash"], m.uniforms["burst"] = 0.26, o + V(-1.0, 6.5, 6.0)
    a, b = o + V(-0.62, 0.12, -0.05), o + V(0.6, 0.12, 0.0)
    for spec, p, d, nm in ((mia, a, -1, "mia"), (nana, b, 1, "nana")):
        pose(m, u, spec, p, -0.12 * d, feet=[(q, None) for q, *_ in planted(spec, p, -0.12 * d)], nod=-0.14, turn=-0.12, hands=[p + V(-0.52 if d < 0 else -0.35, 1.36, 0.7), p + V(0.42, 1.36, 0.75)] if d > 0 else [p + V(-0.75, 2.5 + 0.12 * sin(9 * u), 0.4), p + V(0.42, 1.36, 0.8)],
             expression="joy" if d < 0 else "happy", id=nm)
    s = g["PEAK"] + V(0, 0.42, 0)
    pose(m, u, star, s, 0.75, turn=0.15, nod=-0.1, hands=[s + V(-0.5, 1.0, 0.3), s + V(0.3, 1.0, 0.45)], expression="surprised", id="showman")
    puff = C + V(0.6, -1.6, -4.2)                             # the cloud bursts open round the balloon
    for i in range(26):
        a_ = 2.399 * i
        w = (u - RISE + 0.35 - 0.035 * i) / 2.4
        if 0 < w < 1:
            m.air.emit(puff + V(cos(a_) * (1.2 + 4.2 * w), 0.4 + 2.2 * sin(pi * 0.7 * w), 0.7 * sin(a_) * (1 + 2 * w)), 1.1 + 1.3 * w, 0.34 * sin(pi * w) ** 0.7, 2, i)


def above_light(L, u):
    k = 0.35 * float(ease(0.6, 4.0, u))
    sun = C + V(-26, 9 + 5 * k, -120)
    L.glow(sun, 7.5, (1.0, 0.95, 0.76), 0.5 + 0.7 * k)
    L.glow(sun, 34, WARM, 0.22 + 0.3 * k)
    L.rays(sun, g["SUN"], 0.42 * k, n=11, turn=0.22 * u)
    L.band(C + V(0, 0, -200), 0.05, g["SUN"], 0.3 * k)
    L.glow(spot_c(u) + V(0, MOUTH + 0.6, 0.6), 1.6, (1.0, 0.9, 0.6), 0.4)


def cam(base, *rows):
    return keys(base, 0, *rows)


rest = lambda u: 10.6                                         # the badges of the time when nothing is left
pieces = [
    ("story", 0, 7),
    New("A", 5.0,
        (last_balloon, cam(A, (-0.3, (0.9, 2.3, 10.0), (0.85, 3.15, 0.2), 73), (2.5, (0.9, 2.3, 9.8), (0.85, 3.1, 0.2), 73), (5.3, (0.9, 2.3, 9.5), (0.85, 3.05, 0.2), 73)), None),
        (sewing, cam(B, (-0.3, (0.5, 2.0, 6.2), (0.7, 2.3, -1.4), 63), (2.5, (0.75, 2.0, 5.9), (0.75, 2.32, -1.4), 62.5), (5.3, (1.0, 2.0, 5.6), (0.8, 2.34, -1.4), 62)), sewing_light),
        clock=lambda u: 6.95, words=("Just hold on…", "Stitch by stitch"),
        look={0: dict(shadow=(tuple(A), 12), rim=0.2), 1: dict(shadow=(tuple(B + V(0, 0, -1)), 12), rim=0.2)}),
    ("story", 7, 11),
    New("B", 5.0,
        (no_air, cam(A, (-0.3, (1.75, 1.75, 6.6), (1.35, 1.75, 0.4), 66), (2.5, (1.75, 1.75, 6.6), (1.35, 1.75, 0.4), 66), (5.3, (1.75, 1.75, 6.6), (1.35, 1.75, 0.4), 66)), None),
        (through, cam(S, (-0.3, (-0.5, 2.5, 7.6), (0.35, 3.3, 0), 74), (2.5, (-0.1, 2.3, 7.9), (0.4, 3.6, 0), 75), (5.3, (0.3, 2.1, 8.3), (0.45, 3.95, 0), 76)), through_light),
        clock=rest, words=("No air left", "Through the storm"),
        look={0: dict(shadow=(tuple(A), 12)), 1: dict(shadow=(tuple(S), 14), rim=0.25)}),
    New("C", 4.0,
        (passed_by, cam(A, (-0.3, (-0.3, 2.3, 10.6), (-0.25, 2.2, 0), 68), (2.0, (-0.3, 2.3, 10.6), (-0.25, 2.2, 0), 68), (4.3, (-0.3, 2.3, 10.6), (-0.25, 2.2, 0), 68)), None),
        (above, cam(C, (-0.3, (-0.8, 3.6, 16.0), (-0.5, 4.0, 0), 80), (2.0, (-0.6, 3.8, 16.5), (-0.4, 4.6, 0), 81), (4.3, (-0.4, 4.0, 17.0), (-0.3, 5.2, 0), 82)), above_light),
        clock=rest, words=("And no one stops", "Till the light breaks in"),
        look={0: dict(shadow=(tuple(A), 13)), 1: dict(light="above", shadow=(tuple(C + V(0, 0, -4)), 16), rim=0.3)}),
    ("story", 11, 16),
]
globals().update(longer(g, pieces, storm_world, (mia, star, nana, g["bare"])))
