"""The corner: a clockmaker, three small brass gears, a hundred pendulums, one silent bell."""

from rooms import *  # noqa: F403
from stage import _bump

seq = Seq("clock")
A, E, W = seq.at, seq.end_of, seq.word
I, IY = V(-1.0, 0, .3), .5
C, CY = V(1.3, 0, .25), -.5
BELL0, BELL1 = A("c3", -.15), A("c4", -.3)
GIVE = W("c5", "hands", .05)
DROP = W("c5", "hesitates", .1)
BACK = A("c8", -.15)
SKY = V(70, 0, 0)
FACES = ("#f0e2c0", "#f6eedc", "#e8d3a4")


def gear(k, r=.2, n=10, c="#d9a23a"):
    """A brass wheel, its axis is Z."""
    R = tilt(pi / 2)
    k.turn(0, 0, 0, [.35 * r, .35 * r, .82 * r, .82 * r, .35 * r], [-.025, .025, .025, -.025, -.025], c, SHINY, R=R, n=29)
    for i in range(n):
        a = 2 * pi * i / n
        k.box(.88 * r * cos(a), .88 * r * sin(a), 0, .3 * r, .22 * r, .05, c, SHINY, R=roll(a))
    k.turn(0, 0, 0, [.3 * r, .5 * r, .5 * r, .3 * r], [-.035, -.035, .035, .035], shade(c, .2), SHINY, R=R, n=21)
    for i in range(3):
        a = 2 * pi * i / 3
        k.can(.65 * r * cos(a), .65 * r * sin(a), .012, .07 * r, .035, shade(c, -.5), R=R, n=9)


def gears3(m, o, t, R=None, s=1.0, spin=0.0):
    k = Kit(m, o, 0, s, R=R if R is not None else np.eye(3))
    gear(k.sub(-.2, 0, 0, R=roll(spin)), .2, 10)
    gear(k.sub(.16, .1, .03, R=roll(-spin * 1.4 + .2)), .15, 8, "#e8b84a")
    gear(k.sub(.08, -.16, .05, R=roll(spin * 1.8)), .11, 7, "#c98f35")


def dial(k, r, minutes, colour="#f0e2c0", rim=BRASS):
    R = tilt(pi / 2)
    k.turn(0, 0, 0, [.001, r, r * 1.12, r * 1.1, r * .97], [0, 0, .03, .1, .12], rim, SHINY, R=R, n=33)
    k.turn(0, 0, .05, [.001, .96 * r, .001], [0, .01, .015], colour, CEILING, R=R, n=33)
    for i in range(12):
        a = i * pi / 6
        k.box(.8 * r * sin(a), .8 * r * cos(a), .07, .05 * r, (.2 if i % 3 == 0 else .1) * r, .01, "#2a2330", R=roll(-a))
    v = 720 - minutes
    for turns, L, w in ((v / 720, .5, .09), (v / 60, .74, .06)):
        k.sub(0, 0, .085 + .01 * (w < .07), R=roll(-2 * pi * turns)).box(0, .45 * L * r, 0, w * r, L * r, .012, "#2a2330")
    k.ball(0, 0, .1, .06 * r, rim, SHINY, n=11, rows=7)


PEND = []  # (place, length, bob, period, phase): drawn in motion


def case(k, kind, w, minutes, colour, i):
    """One of many kinds of wall clock; the place is the middle of the face."""
    f = FACES[i % 3]
    if kind == "round":
        dial(k, w, minutes, f, colour)
    elif kind == "cuckoo":
        k.box(0, -.05, 0, 1.6 * w, 1.9 * w, .3, colour, WOODEN)
        for s in (-1, 1):
            k.box(.52 * w * s, 1.1 * w, .04, 1.35 * w, .1, .5, shade(colour, -.25), WOODEN, R=roll(-.7 * s))
        k.box(0, .98 * w, .16, .3 * w, .36 * w, .02, "#2a1a18")
        dial(k.sub(0, 0, .15), .58 * w, minutes, f)
        for s in (-1, 1):
            k.rod((.35 * w * s, -w, .05), (.35 * w * s, -1.9 * w - .3 * (s > 0), .05), .012, BRASS, n=5)
            k.turn(.35 * w * s, -2.15 * w - .3 * (s > 0), .05, [.001, .05, .07, .05, .001], [0, .02, .12, .24, .27], "#5a3a22", n=9)
        PEND.append((k.at(0, -.95 * w, .08), .75 * w, .16 * w, .9, i))
    elif kind == "sun":
        for j in range(14):
            a = 2 * pi * j / 14
            k.turn(0, 0, .02, [.09 * w, .001], [.95 * w, (1.75 if j % 2 else 1.45) * w], colour, SHINY, R=roll(a), n=5, depth=.4)
        dial(k, .95 * w, minutes, f, BRASS)
    elif kind == "box":
        k.box(0, -.6 * w, 0, 1.7 * w, 3.3 * w, .32, colour, WOODEN)
        k.box(0, 1.15 * w, .02, 1.95 * w, .14, .42, shade(colour, -.2), WOODEN)
        k.box(0, -2.3 * w, .02, 1.95 * w, .12, .42, shade(colour, -.2), WOODEN)
        k.box(0, -1.35 * w, .165, 1.2 * w, 1.35 * w, .01, "#2a1a18")
        dial(k.sub(0, .05, .16), .72 * w, minutes, f)
        PEND.append((k.at(0, -.7 * w, .2), 1.15 * w, .22 * w, 1.25, i))


def tall(k, minutes):
    """A grandfather clock."""
    k.box(0, .35, 0, 1.35, .7, .8, "#6a3f26", WOODEN)
    k.box(0, 2.0, 0, 1.05, 2.7, .62, "#7a4a2c", WOODEN)
    k.box(0, 2.0, .32, .7, 2.2, .02, "#22151a")
    k.box(0, 3.9, 0, 1.3, 1.25, .75, "#6a3f26", WOODEN)
    k.turn(0, 4.5, 0, [.66, .5, .2, .001], [0, .25, .4, .5], "#6a3f26", n=25, depth=.6)
    k.ball(0, 5.08, 0, .1, BRASS, SHINY)
    dial(k.sub(0, 3.9, .38), .5, minutes)
    PEND.append((k.at(0, 3.0, .38), 1.6, .24, 2.0, 7))
    k.solid(0, 0, 1.4, .9, 4.6, name="tall clock")


def belfry(m):
    """Up there, where the bell hangs without its gears."""
    k = Kit(m, SKY)
    k.box(0, -3.4, 0, 9, .4, 9, "#6b4630", WOODEN)
    for s in (-1, 1):
        for z in (-3.4, 3.0):
            k.box(3.1 * s, -.2, z, .8, 6.4, .8, TRIM, BRICK)
        k.box(3.1 * s, -2.7, -.2, .3, 1.0, 6, "#8f8a8f", BRICK)
        snowcap(k, 3.1 * s, -2.2, -.2, .5, 6)
    k.box(0, -2.7, -3.4, 6, 1.0, .3, "#8f8a8f", BRICK)
    snowcap(k, 0, -2.2, -3.4, 6, .5)
    k.box(0, 2.7, 0, 9, .5, 9, "#6b4630", WOODEN)
    k.path([(-2.7, 1.2, -3.3), (-1.8, 2.1, -3.3), (0, 2.45, -3.3), (1.8, 2.1, -3.3), (2.7, 1.2, -3.3)], .22, TRIM, bend=True)
    town_bell(k.sub(0, 1.6, 0, s=1.15), 0)
    snowcap(k, 0, 1.95, 0, 3.6, .4)
    for s in (-1, 1):
        cobweb(k.sub(.55 * s, 1.55, .3, pi if s < 0 else 0), 1.3)
    cobweb(k.sub(-2.6, 2.3, -2.9), 1.6)
    # the machine with three empty pegs
    q = k.sub(1.75, -2.2, 1.2, -.35)
    q.box(0, .45, 0, 1.5, 1.9, .5, "#4a4d5c")
    gear(q.sub(-.35, .95, .3), .36, 14, "#a5813a")
    for x, y in ((.2, .75), (.42, .3), (0, .2)):
        q.can(x, y, .32, .05, .22, "#c9ccd6", SHINY, R=tilt(pi / 2), n=11)
    P.bird(m, k.at(-1.3, 1.9, .1), .5, s=.8, colour="#8a92a8")
    k.box(0, 8, -40, 110, 60, .2, NAVY, CEILING)
    g = np.random.default_rng(3)
    for i in range(50):
        k.ball(g.uniform(-24, 24), g.uniform(-4, 22), -39, .08, "#dfe8ff", GLOW, n=6, rows=5)
    for i in range(14):
        x, h = -16 + 2.5 * i, 4 + 2 * g.random()
        k.box(x, -14 + h / 2, -14 - 4 * (i % 2), 2.3, h, 2, ("#3b4a78", "#46406f")[i % 2])
        for e in (-1, 1):
            k.box(x + .6 * e, -14 + h + .5, -14 - 4 * (i % 2), 1.6, .2, 2.4, "#c3d0e8", CLOTH, R=roll(-.75 * e))


def world(m):
    PEND.clear()
    k = Kit(m, V(0, 0, 0))
    interior(k, 10.5, 8.4, 5.8, "#4f7a6e", panel="#6a3f26", trim="#8a5a34", holes=[(.1, 1.95, 2.2, 2.9)], beams="#5a3a26")
    o = k.sub(.1, 0, -4.2)
    outside(o, z=-9, ridge=False, town=True, stairs_x=0)
    tower(m, o.at(.2, -6.0, -21), minutes=2.6, s=.72)
    pane(k, .1, 3.4, 2.2, 2.9, -4.2, trim="#8a5a34", rows=3)
    g = ((-1.9, 4.4, "sun", .38, "#d9a23a"), (-1.95, 2.95, "cuckoo", .42, "#8a4a2c"), (-3.0, 3.9, "box", .42, "#7a4a2c"), (-4.2, 4.5, "round", .5, "#58908a"), (-4.15, 3.0, "cuckoo", .42, "#a5603a"),
         (2.05, 4.45, "round", .42, "#b8412f"), (2.1, 3.3, "sun", .3, "#d9a23a"), (3.0, 3.9, "cuckoo", .46, "#7a4a2c"), (4.2, 4.4, "round", .48, "#d9a23a"), (3.05, 5.0, "round", .24, "#58908a"))
    for i, (x, y, kind, w, c) in enumerate(g):
        case(k.sub(x, y, -4.05), kind, w, 2.5, c, i)
    tall(k.sub(4.2, 0, -3.55), 2.5)
    for i, (z, y, kind) in enumerate(((-2.6, 3.9, "box"), (-1.2, 4.3, "round"), (-1.2, 2.9, "cuckoo"), (.4, 3.9, "sun"), (1.8, 3.8, "box"))):
        case(k.sub(-5.1, y, z, pi / 2), kind, .44, 2.5, ("#7a4a2c", "#b8412f", "#a5603a")[i % 3], i + 3)
        case(k.sub(5.1, y, z, -pi / 2), kind, .44, 2.5, ("#58908a", "#7a4a2c", "#d9a23a")[i % 3], i + 5)
    # the bench
    b = k.sub(-2.6, 0, -2.6)
    b.box(0, 1.5, 0, 3.0, .12, 1.3, "#8a5a34", WOODEN)
    for s in (-1, 1):
        for z in (-.5, .5):
            b.box(1.35 * s, .75, z, .16, 1.5, .16, "#6a3f26", WOODEN)
    b.box(.8, 1.2, .1, 1.1, .4, 1.0, "#7a4a2c", WOODEN)
    b.ball(.8, 1.2, .62, .05, BRASS, SHINY)
    P.desk_lamp(m, b.at(-.95, 1.56, -.2), .4, s=1.15, colour="#d9a23a")
    for i in range(7):
        gear(b.sub(-.4 + .28 * i, 1.6, .1 + .12 * (i % 3), R=tilt(-pi / 2)), .08 + .03 * (i % 3), 8, ("#d9a23a", "#a5a9b5")[i % 2])
    b.solid(0, 0, 3.1, 1.4, 1.6, name="bench")
    P.stool(m, V(-3.6, 0, -1.2), s=.9, colour="#7a4a2c")
    P.rug(m, V(.1, .01, .6), 0, w=4.8, d=3.0, colours=("#2f4a6a", "#d9a23a", "#7a3a3a"))
    P.cat(m, V(2.75, 0, -2.6), -1.3, s=.8, colour="#3a3540") if False else None
    P.crate(m, V(3.0, 0, -1.7), .3, s=.8)
    for i in range(3):
        gear(k.sub(2.8 + .2 * i, .62 + .1 * i, -1.6, .3, R=rot(.3) @ tilt(-.3 * i)), .3, 12, ("#a5813a", "#c98f35", "#8f939f")[i])
    P.ceiling_lamp(m, V(.2, 5.4, .1), colour="#d9a23a", drop=.7)
    belfry(m)


def animate(m, t):
    if BELL0 <= t < BELL1:
        night(m, t, snow=0, lie=.5)
        flakes(m, t, .4, .1)
        return
    indoors(m, t, .5)
    k = Kit(m, V(0, 0, 0))
    # all pendulums; they hold their breath when she hands the gears over
    slow = 1.0
    for o, L, bob, T_, ph in PEND:
        a = .32 * sin(2 * pi * t / T_ + ph)
        side = V(1, 0, 0) if abs(o[0]) < 4.8 else V(0, 0, -np.sign(-o[0]))
        q = o + side * L * sin(a) + V(0, -L * cos(a), 0)
        k.rod(tuple(o), tuple(q), .014, BRASS, SHINY, 5)
        k.ball(*q, bob, BRASS, SHINY, n=15, rows=9)
    hold_c = GIVE + .8
    r = act(m, t, cast.iris, [(-1, "give"), (A("c2", -.1), "talk"), (W("c2", "wait"), "shrug"), (BELL1, "listen"), (E("c4", .1), "idle"), (GIVE - .25, "give"), (GIVE + 1.2, "idle"), (A("c7", -.1), "talk"), (E("c7", .1), "idle"), (BACK + .7, "take"), (BACK + 1.6, "carry"), (A("c9", -.1), "carry"), (A("c10", .5), "carry")], I, IY, hold=False,
            expression=seq.say(t, "iris"), react=[beat(.4, to=I + V(.3, 1.6, 2)), beat(A("c2", -.3), to=C + V(0, 2.8, 2.4), face="sad"), beat(BELL1 + .1, to=V(.4, 4.5, 0), face="sad"), beat(GIVE - .4, to=C + V(-.2, 2.2, 2), face="neutral"), beat(DROP + .2, to=C + V(0, 2.8, 2.4), face="surprised"), beat(A("c7", -.2), to=C + V(0, 2.8, 2.4), face="smile"),
            beat(BACK + .4, to=C + V(-.4, 2, 1.8), face="surprised"), beat(A("c9", -.1), to=C + V(0, 2.8, 2.4), face="surprised"), beat(E("c10", -.1), to=C + V(0, 2.8, 2.4), face="joy")])
    freeze = DROP - .5 < t < A("c6", -.1)
    c = collector(m, t if not freeze else DROP - .5 + .12 * (t - DROP + .5), [(-1, "ledger_shut"), (.8, "ledger_read"), (BELL1, "ledger_read"), (GIVE + .15, "take"), (GIVE + 1.1, "ledger_read"), (A("c6", -.1), "ledger_talk"), (E("c6", .2), "ledger_read"), (BACK, "give"), (BACK + 1.0, "ledger_shut"), (A("c10", -.15), "point_up"), (E("c10", .3), "ledger_shut")], C, CY, face=seq.say(t, "collector"),
                  react=[beat(.9, to=I + V(.4, 1.8, 2.2)), beat(A("c4", -.1), to=I + V(0, 2.6, 2.4), face="neutral"), beat(GIVE, to=I + V(.5, 2, 2), face="surprised"), beat(DROP, to=I + V(0, 2.6, 2.4), face="surprised"), beat(A("c6", .2), to=lambda u: V(1.5, .6, 4), face="sad"), beat(A("c7", .3), to=I + V(0, 2.6, 2.4), face="neutral"), beat(BACK - .1, to=I + V(0, 2.6, 2.4), face="smile"), beat(A("c10", -.1), to=I + V(0, 2.6, 2.4), face="smile")])
    # where the gears are
    his, hers = c.b + V(-.05, .16, .12), (r.b if t < BELL0 or GIVE - .4 < t < BACK + 1.5 else (r.a + r.b) / 2) + V(0, .16, .12)
    if t < GIVE + .5:
        u = ease(GIVE + .1, GIVE + .5, t)
        p = lerp(hers, his, u) if t > GIVE - .4 or t < BELL0 else r.b + V(0, .16, .12) if t < BELL0 else r.a + V(0, .1, .1)
        gears3(m, p, t, R=r.R @ rot(-.3), s=1.15, spin=.15 * sin(t))
    elif t < GIVE + 1.15:
        gears3(m, his, t, R=c.R @ rot(.2), s=1.15)
    elif t < BACK:
        gears3(m, c.a + c.R @ V(.32, .32, .22), t, R=c.R @ tilt(-1.1), s=1.1)
    else:
        u = ease(BACK + .75, BACK + 1.25, t)
        p = lerp(his, hers, u) + V(0, .1, 0)
        lift = ease(E("c10"), E("c10", .6), t)
        gears3(m, p + V(0, .5 * lift, .1 * lift), t, R=r.R @ rot(-.3 * (1 - lift)), s=1.15 + .4 * lift, spin=4 * lift * (t - E("c10")))
        if lift > .1:
            FX["sparkles"](m, p + V(0, .5, .2), t - E("c10"), s=.5, r=1.0)
    if freeze:  # a drop of ink hangs from the pen
        s = t - DROP + .5
        k.turn(*(c.b + V(-.1, -.26 - .02 * s, .14)), [.001, .018 + .014 * min(1, s), .012, .001], [-.03, 0, .05, .08], "#7a1f2a", SHINY, n=11)


mid = V(.15, 0, .2)
k1 = plans(0, [
    (0.0, dict(side=-10, dist=7.8, eye=3.2, look=3.0, fov=50), V(-.2, 0, -.8)),
    (1.6, dict(side=10, dist=6.0, eye=2.5, look=2.25), I + V(.3, 0, 0)),
    (W("c1", "three", -.2), dict(side=14, dist=3.7, eye=2.35, look=2.0, fov=46), I + V(.35, 0, .2)),
    (W("c1", "town", -.1), dict(side=-4, dist=7.6, eye=2.6, look=2.4, fov=50), mid),
    (A("c2", -.1), dict(side=11, dist=5.2, eye=2.5, look=2.35), I + V(.25, 0, 0)),
], fly=.8)
k2 = [(BELL0 + s, SKY + V(-2.6 + .35 * s, -1.6 + .1 * s, 8.4 - .5 * s), SKY + V(.25, -.1, 0), 50, 2.0) for s in np.arange(-.5, 5, .5)]
k3 = plans(BELL1, [
    (BELL1, dict(side=16, dist=4.6, eye=2.5, look=2.5, fov=46), I + V(.15, 0, 0)),
    (A("c5", -.15), dict(side=2, dist=7.2, eye=2.5, look=2.25, fov=50), mid),
    (W("c5", "first", -.1), dict(side=-14, dist=4.4, eye=2.75, look=2.3, fov=46), C + V(-.12, 0, .1)),
    (A("c6", -.1), dict(side=-10, dist=5.0, eye=2.5, look=2.5), C + V(-.15, 0, 0)),
    (A("c7", -.1), dict(side=10, dist=5.4, eye=2.4, look=2.35), I + V(.25, 0, 0)),
    (BACK - .1, dict(side=-3, dist=7.2, eye=2.5, look=2.3), mid),
    (A("c9", -.1), dict(side=12, dist=5.0, eye=2.4, look=2.35), I + V(.25, 0, 0)),
    (A("c10", -.15), dict(side=-6, dist=6.6, eye=2.5, look=2.6), mid + V(-.2, 0, 0)),
], fly=.75)
LAMPS = [(.2, 4.2, .6, 4.6, .7, .5, .28), (-3.3, 2.4, -2.0, 3.0, 1.0, .7, .35), (70, -1.0, 2.5, 4.5, .9, .7, .45)]
scene = seq.scene([Shot("workshop", 0, k1, light="indoor", shadow=((0, 0, -.5), 11), sd=.15), Shot("bell", BELL0, k2, light="moonlit", shadow=((70, -2, 0), 9)), Shot("ink", BELL1, k3, light="indoor", shadow=((0, 0, -.5), 11), sd=.15)], world, animate, [cast.collector, cast.iris], LAMPS)
if __name__ == "__main__":
    print(*[round(x, 2) for x in (BELL0, BELL1, GIVE, DROP, BACK)], seq.length)
