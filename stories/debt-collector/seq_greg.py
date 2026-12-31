"""Door one: a garage gym with one very lonely treadmill."""

from rooms import *  # noqa: F403

seq = Seq("greg")
A, E, W = seq.at, seq.end_of, seq.word
BOOM = W("g7", "boom", .05)
SHAKER, POWDER = W("g7", "shaker", .1), W("g7", "turned", .15)
G, GY = V(-1.15, 0, .55), .62      # Greg
C, CY = V(1.45, 0, -.1), -.55     # the Collector's mark
MILL = V(-3.55, 0, -1.9)
TABLE = V(-.15, 0, -2.75)


def laundry_mill(k):
    P.treadmill(k.m, k.o, .55, s=.95, colour="#58b0a4")
    q = k.sub(0, 0, 0, .55, .95)
    for i, (x, c) in enumerate(((-.68, "#d8642f"), (.68, "#efe8da"))):  # a sweater and a towel on the rails
        u = np.linspace(-.32, .32, 9)
        q.sheet([np.stack((np.full(9, x + e), 1.78 + 0 * u - d, 1.15 + u + .02 * np.sin(20 * u)), 1) for e, d in ((-.12, .7), (-.09, 0), (.09, 0), (.13, .85))], c, CLOTH)
    q.path([(-.4, 2.5, 1.72), (-.2, 2.62, 1.8), (.3, 2.6, 1.8), (.45, 2.45, 1.7)], .05, "#c94f5b", CLOTH, bend=True)
    for x in (-.62, .62):
        cobweb(q.sub(x, 1.72, 1.5, pi if x > 0 else 0), .8)
    cobweb(q.sub(-.05, 2.35, 1.9), .7)
    q.turn(.1, .37, -.3, [.001, .3, .34, .2, .001], [0, 0, .12, .24, .26], "#b9803f", CLOTH, n=17)  # a pizza box pillow
    q.box(-.05, .42, -.35, .8, .08, .8, "#e2c79a", R=rot(.2))
    q.label(-.05, .465, -.35, .6, .3, "PIZZA", "#e2c79a", R=rot(.2) @ tilt(-pi / 2))


def shaker(k, c="#58b0a4"):
    k.turn(0, 0, 0, [.001, .16, .17, .2, .205], [0, 0, .03, .55, .58], c, SHINY, n=25)
    k.turn(0, .56, 0, [.215, .22, .2, .1, .09, .001], [0, .06, .1, .13, .2, .21], "#26222e", SHINY, n=25)
    k.box(0, .3, .185, .2, .26, .02, "#f3ead8")
    for i in range(4):
        k.box(.12, .14 + .1 * i, .165, .05, .015, .02, "#f3ead8")


def tub(k):
    k.turn(0, 0, 0, [.001, .38, .4, .4, .36], [0, 0, .04, .72, .78], "#2c5fc0", SHINY, n=33)
    k.turn(0, .76, 0, [.41, .42, .42, .001], [0, .02, .14, .16], "#1c1f2c", SHINY, n=33)
    k.box(0, .4, .385, .5, .5, .05, "#f6d24a")
    k.label(0, .5, .415, .46, .16, "PRE-", "#f6d24a")
    k.label(0, .34, .415, .46, .16, "WORKOUT", "#f6d24a")


def world(m):
    k = Kit(m, V(0, 0, 0))
    interior(k, 13, 9, 5.8, "#b46a4c", floor="lino", kind=BRICK if False else CEILING, holes=[(2.6, 0, 4.2, 4.1)], boards=True, trim="#e6dcc8")
    outside(k.sub(1.0, 0, -4.6), z=-8.5, stairs_x=1.7)
    for i in range(3):  # the rolled-up garage door
        k.box(2.6, 4.35 + .1 * i, -4.0 + .55 * i, 4.2, .1, .5, "#d8dce4")
    for s in (-1, 1):
        k.box(2.6 + 2.2 * s, 2.6, -4.2, .1, 5.0, .16, "#6f7280", SHINY)
    k.soft(2.6, .02, -4.3, 4.1, .16, 1.0, "#eef3fb", CLOTH, e=.9, n=21, rows=7)
    # mirror, sign, posters
    z = -4.38
    poster(k.sub(-4.9, 3.55, z), 1.7, 2.2, [("NEVER", .24, "#b8412f"), ("SKIP", .24, "#b8412f"), ("LEG", .24, "#b8412f"), ("DAY", .24, "#b8412f")], "#b8412f")
    q = k.sub(-1.35, 4.55, z)
    q.box(0, 0, 0, 3.3, .95, .08, "#26222e", CEILING)
    q.label(0, .0, .05, 3.0, .74, "GREG'S GYM", "#26222e")
    neon(q, [[(-1.55, -.4, .1), (1.55, -.4, .1), (1.6, 0, .1), (1.55, .4, .1), (-1.55, .4, .1), (-1.6, 0, .1), (-1.55, -.36, .1)]], "#ff7a5a", .035)
    c = k.sub(-1.35, 3.0, z)  # the calendar: two Tuesdays with a star
    c.box(0, 0, 0, 1.9, 1.8, .05, "#fbf3dd", CEILING)
    c.box(0, .72, .03, 1.9, .36, .04, "#c94f3a", CEILING)
    c.label(0, .72, .055, 1.7, .32, "JANUARY", "#c94f3a")
    for i in range(7):
        for j in range(5):
            x, y = -.78 + .26 * i, .36 - .27 * j
            c.box(x, y, .032, .22, .22, .012, ("#efe2c4", "#f8d9a0")[i == 2], CEILING)
            if i == 2 and j in (1, 2):
                for a in (-.7, .7):
                    c.box(x, y, .045, .24, .05, .02, "#2f8f5a", R=roll(a))
    # mirror with bulbs on the left wall and dumbbells
    r = k.sub(-6.4, 0, -.6, pi / 2)
    r.box(0, 2.7, .02, 4.4, 2.8, .06, "#9fc4d2", CEILING)
    for s in (-1, 1):
        r.box(2.2 * s, 2.7, .06, .12, 2.9, .12, "#8f939f", SHINY)
        r.box(0, 2.7 + 1.4 * s, .06, 4.5, .12, .12, "#8f939f", SHINY)
    rack = k.sub(-5.6, 0, -3.6)
    for y in (.55, 1.25):
        rack.box(0, y, 0, 1.9, .08, .6, "#4a4d5c")
        for i in range(4):
            P.dumbbell(m, rack.at(-.7 + .47 * i, y + .18, 0), pi / 2, s=.62, colour=("#c94f5b", "#eab02e", "#58b0a4", "#2f62c4")[i])
    for s in (-1, 1):
        rack.box(.92 * s, .7, 0, .1, 1.4, .6, "#4a4d5c")
    rack.solid(0, 0, 2, .7, 1.4, name="rack")
    laundry_mill(k.sub(*MILL))
    # the smoothie bar
    P.table(m, TABLE, w=2.3, d=1.0, h=1.55, colour="#7a4a2c")
    P.fan(m, V(5.6, 0, -3.5), -.5, s=.8, on=False)
    P.barbell(m, V(4.9, .0, 1.6), .5, s=.7, weights=2)
    P.ball(m, V(5.5, .55, -.8), r=.55, colours=("#58b0a4", "#58b0a4", "#4a9a8f"))
    P.punching_bag(m, V(5.3, 0, -2.0), 0, s=.95, colour="#8f2f3a")
    P.rug(m, V(0, .01, .4), .0, w=5.4, d=3.2, colours=("#3a4a6b", "#d8b46a", "#58606f"))
    P.sofa(m, V(-5.4, 0, 1.8), pi / 2 + .1, s=.9, colour="#8a6a4a")
    for i in range(3):
        P.plant(m, V(6.1, 0, 2.6 - .1 * i), s=.0001) if False else None
    for x in (-3.4, 1.8):
        k.box(x, 5.45, -1.0, 2.6, .12, .4, "#e8e8ee")
        k.box(x, 5.36, -1.0, 2.4, .08, .26, "#fff0c8", GLOW)
    global bin_
    P.first_aid(m, V(5.0, 3.0, -4.35), s=.8)
    P.bin(m, V(1.05 - .1, 0, -3.6), s=.8, colour="#4a6a7a")
    g = np.random.default_rng(1)
    for i in range(9):
        k.box(-2.6 + 2.4 * g.random(), .025, 1.4 * g.random() + .8, .16, .01, .1, ("#d9573f", "#e8b23a", "#58b0a4")[i % 3], CLOTH, R=rot(9 * g.random()))


def receipt(m, a, t):
    """It drops out of the ledger, reaches the floor and rolls to Greg's feet."""
    s = t - A("g4", -.1)
    if s < 0 or t > BOOM + .1:
        return
    L = 5.2 * ease(0, 1.0, s)
    end = G + V(.35, .03, .35)
    floor = V(a[0] - .25, .03, a[2] + .25)
    pts = [a + V(-.15, -.05, .15), a + V(-.3, -.5, .3), floor + V(0, .25, 0), floor]
    k = Kit(m, V(0, 0, 0))
    p = [np.asarray(x, float) for x in pts] + [lerp(floor, end, u) + V(0, .03 * abs(sin(7 * u)), 0) for u in (.25, .5, .75, 1.0)]
    d = np.r_[0, np.cumsum([np.linalg.norm(q - r) for q, r in zip(p[1:], p)])]
    u = np.linspace(0, min(L, d[-1]), 26)
    c = np.stack([np.interp(u, d, [q[i] for q in p]) for i in range(3)], 1)
    side = V(.2, 0, .2) * .85
    k.sheet([c - side, c + side], "#fbf6e6", CLOTH)
    for i in range(3, 25):
        if i % 2:
            q = c[i] + V(0, .012, .012)
            k.rod(q - side * .7, q + side * (.1 + .5 * ((i * 7) % 3) / 2), .012, "#9c2f38" if i % 5 == 0 else "#4a4454", n=4)
    if s < 1.2 and L < d[-1]:
        k.can(c[-1][0], c[-1][1] - .05, c[-1][2], .12, .1, "#f0e6cc", CLOTH, R=roll(pi / 2), n=13)


def animate(m, t):
    indoors(m, t)
    flakes(m, t, .5, .1, roofs=[(V(-9, -1, -4.4), V(9, 9, 14))])
    P.fan(m, V(5.6, 0, -3.5), -.5, s=.8, t=t) if False else None
    sit_, up_ = 0, 2.0
    enter = 1.6
    g = act(m, t, cast.greg, [(0, "selfie"), (2.6, "gasp"), (3.4, "cross_arms"), (A("g3", -.15), "argue"), (E("g3", .2), "hips"), (A("g4", .75), "scratch_head"), (A("g5", -.1), "talk"), (W("g5", "treadmill"), "point", dict(flip=True)), (W("g5", "unavailable"), "shrug"),
            (A("g6", .3), "cross_arms"), (BOOM, "gasp"), (POWDER + .15, "panic"), (A("g8", -.1), "kneel"), (E("g8", .55), "slump"), (A("g10", -.15), "idle"), (A("g11", .35), "gasp"), (A("g11", 1.0), "slump")], G, GY + .25 * ease(2.4, 3.0, t),
            expression=seq.say(t, "greg"), react=[beat(2.3, to=lambda q: V(1.6, 3, 2.6), face="surprised"), beat(3.6, to=C + V(0, 3, 3.6), face="smug"), beat(A("g4", .3), to=V(0, .2, 1.2), face="surprised"),
            beat(W("g5", "treadmill", -.3), to=MILL + V(0, 2, 3), face="sad"), beat(A("g6", .2), to=C + V(0, 3, 3.6), face="squint"), beat(BOOM - .1, to=TABLE + V(.6, 2.2, 5.6), face="shock"), beat(A("g8", -.2), to=TABLE + V(1.2, 2, 5.4), face="cry"),
            beat(A("g9"), to=C + V(0, 3, 3.6), face="sad"), beat(A("g11", .2), to=V(3.2, 4.6, 2.6), face="shock")])
    path_ = [(enter, "ledger_walk", dict(stride=.8, cadence=1.8)), (enter + 2.35, "ledger_read"), (A("g2", -.1), "ledger_talk"), (E("g2"), "ledger_read"), (A("g4", -.1), "ledger_talk"), (E("g4", .3), "ledger_shut"), (A("g6", -.1), "ledger_talk"),
             (BOOM - .55, "ledger_stamp"), (BOOM + 1.0, "ledger_read"), (A("g9", -.1), "ledger_talk"), (E("g9", .1), "ledger_read"), (A("g11", -.6), "ledger_shut"), (A("g11", -.15), "point", dict(flip=False))]
    if t > enter:
        r = collector(m, t, path_, C - V(-1.55, 0, 5.1), -.29, face=seq.say(t, "collector"),
                      react=[beat(enter + 2.6, to=G + V(0, 2.9, .8), face="neutral"), beat(A("g3", .3), to=G + V(0, 2.9, .8), face="squint"), beat(A("g6", -.3), to=MILL + V(0, 2.2, 3.5)), beat(A("g6", 1.0), to=G + V(0, 2.9, .8)),
                             beat(BOOM + .9, to=TABLE + V(0, 2, 1.4)), beat(A("g9", -.2), to=G + V(0, 2.6, .8)), beat(A("g11", -.1), to=G + V(0, 2.6, 1.2), face="smug")])
        receipt(m, r.a, t)
    # the missing poster drops onto the treadmill
    s = t - W("g6", "missing", -.15)
    if s > 0:
        k = Kit(m, MILL + V(.95, 2.55 + .5 * (1 - ease(0, .3, s)), 1.55), .55, .95, R=rot(.55) @ roll(.06 * sin(9 * s) * np.exp(-3 * s)))
        poster(k, 1.15, 1.5, [("MISSING", .24, "#b8412f"), ("GREG", .3, None), ("LAST SEEN", .18, None), ("JAN 14", .22, None)], "#fbf3dd")
    # what he takes
    k = Kit(m, V(0, 0, 0))
    a, b = TABLE + V(-.55, 1.6, .1), TABLE + V(.45, 1.6, .05)
    if t < SHAKER:
        shaker(Kit(m, a, .1, 1.15))
    FX["dust"](m, a + V(0, .3, .2), t - SHAKER, s=1.3, colour="#dff0ea")
    if t < POWDER:
        w = .03 * sin(50 * t) * (t > BOOM)
        tub(Kit(m, b, w * 3))
    else:
        s = t - POWDER
        for i in range(3):
            FX["dust"](m, b + V(.3 * (i - 1), .4 + .3 * i, .3), s - .1 * i, s=1.9, colour="#5f9af0", life=1.8)
        k.turn(b[0], b[1], b[2], [.55 * ease(.2, 1.4, s) + .01, .3 * ease(.2, 1.4, s) + .005, .001], [0, .12, .2], "#4f86e0", CLOTH, n=21)
        g2 = np.random.default_rng(2)
        for q in g2.random((90, 4)):
            fall = max(1.6 if q[0] < .5 else .03, 3.6 + q[1] - 1.0 * s * (.6 + q[3])) if s > .2 else 2.4
            p = V(b[0] + (q[0] - .5) * 3.4, fall, b[2] + .4 + q[2] * 2.4)
            k.ball(*p, .025, "#6fa6f5", CLOTH, n=6, rows=5)
    FX["bang"](m, V(.1, 3.2, -.9), t - BOOM, text="BOOM!", s=1.15)


mid = V(.25, 0, .2)
keys = plans(0, [
    (0.0, dict(side=-6, dist=7.2, eye=3.0, look=2.7, fov=50), V(-1.2, 0, -1.0)),
    (2.6, dict(side=-14, dist=8.6, eye=2.4, look=2.0), V(.9, 0, -.6)),
    (W("g1", "twice", -.4), dict(side=30, dist=5.4, eye=3.1, look=3.2), V(-1.2, 0, -3.2)),
    (A("g2", -.1), dict(side=-10, dist=7.6, eye=2.5, look=2.05), mid),
    (W("g2", "two", .1), dict(side=-16, dist=5.4, eye=2.5, look=2.45), C + V(-.35, 0, 0)),
    (A("g3", -.1), dict(side=12, dist=5.2, eye=2.4, look=2.25), G + V(.3, 0, 0)),
    (A("g4", .1), dict(side=8, dist=8.2, eye=2.7, look=1.75), mid),
    (A("g5", .1), dict(side=14, dist=5.6, eye=2.4, look=2.25), G + V(-.35, 0, 0)),
    (A("g6", .15), dict(side=20, dist=7.6, eye=2.5, look=2.15), V(-2.0, 0, -.3)),
    (BOOM - .35, dict(side=0, dist=8.2, eye=2.6, look=2.15), V(.1, 0, -.6)),
    (A("g8", -.15), dict(side=-4, dist=5.6, eye=1.9, look=1.7), G + V(.25, 0, 0)),
    (A("g9", .1), dict(side=-12, dist=7.0, eye=2.3, look=2.1), mid + V(.1, 0, 0)),
    (A("g10", .1), dict(side=6, dist=6.4, eye=2.3, look=2.2), mid + V(-.7, 0, 0)),
    (A("g11", -.1), dict(side=-14, dist=5.4, eye=2.6, look=2.7), C),
    (A("g11", 1.55), dict(side=-3, dist=7.4, eye=1.7, look=4.6, fov=54), V(2.9, 0, -7.6)),
], fly=.85)
scene = seq.scene([Shot("gym", 0, keys, light="indoor", shadow=((0, 0, 0), 12), sd=.18)], world, animate, [cast.collector, cast.greg])
if __name__ == "__main__":
    print({x: round(A(x), 1) for x in [f"g{i}" for i in range(1, 13)]}, round(BOOM, 2), seq.length)
