"""Door four: forty books, a lot of dust, one dedication."""

from rooms import *  # noqa: F403

seq = Seq("theo")
A, E, W = seq.at, seq.end_of, seq.word
T, TY = V(-1.0, 0, .35), .45
C, CY = V(1.35, 0, .3), -.5
STACK = V(.35, 0, -2.3)          # the nightstand between the bed and the window
RISE = W("t1", "dust", -.55)
PULL = A("t7", -.9)
LAMPOFF = 999
COL = ("#b5533a", "#58908a", "#e0a92e", "#5a4f86", "#8f2f3a", "#6d8f5a", "#2b4a78", "#c9825a", "#a5707a", "#e9dcc0")


def tome(k, w, h, d, c, i=0):
    """A lying book, its back to +Z."""
    k.box(0, h / 2, 0, w, h, d, c)
    k.box(0, h / 2, -.02, w - .05, h * .76, d + .012 - .05, "#f4e8cc")
    k.box(0, h / 2, d / 2, w, h, .03, shade(c, -.08))
    for s in (-1, 1):
        k.box(s * w * .36, h / 2, d / 2 + .017, .03, h * .9, .006, "#e8c36a", SHINY)
    k.box(0, h / 2, d / 2 + .017, w * .45, h * .4, .006, shade(c, .4))


def tower_of_books(k, n, seed, lean=0.0, wobble=0.0, skip=None):
    g = np.random.default_rng(seed)
    y = 0
    for i in range(n):
        h, w = g.uniform(.09, .19), g.uniform(.62, .86)
        if i != skip:
            tome(k.sub(lean * i * .02 + g.uniform(-.05, .05) + wobble * (i / n) ** 2, y, g.uniform(-.04, .04), g.uniform(-.2, .2)), w, h, .56, COL[(i * 3 + seed) % 10], i)
        y += h
    return y


def world(m):
    k = Kit(m, V(0, 0, 0))
    interior(k, 9.5, 8, 5.4, "#5d6f94", panel="#e3d8c4", holes=[(1.75, 1.95, 2.1, 2.5)], floor="boards")
    outside(k.sub(1.75, 0, -4), z=-7, stairs_x=9)
    pane(k, 1.75, 3.2, 2.1, 2.5, -4, curtain="#a5707a")
    P.bed(m, V(-2.6, 0, -1.55), 0, s=.95, colour="#7a8f6a", w=2.6)
    P.rug(m, V(.2, .01, .5), 0, w=4.6, d=3.0, colours=("#8f4a52", "#e0b878", "#3f4a6a"))
    # the nightstand
    n = k.sub(*STACK)
    n.box(0, .6, 0, 1.9, 1.15, .95, "#8a5a34", WOODEN)
    n.box(0, 1.2, 0, 2.05, .08, 1.08, "#a5713f", WOODEN)
    for y in (.4, .85):
        n.box(0, y, .49, 1.7, .38, .03, "#9a683f", WOODEN)
        n.ball(0, y, .54, .05, BRASS, SHINY, n=13, rows=9)
    n.solid(0, 0, 2.0, 1.1, 5.0, name="nightstand")
    cobweb(k.sub(-4.6, 5.0, -3.85), 1.2)
    cobweb(n.sub(-.98, 1.16, .5), .5)
    # shelves with things that are not books
    for y, x in ((3.3, -2.9), (4.1, -2.5)):
        k.box(x, y, -3.75, 2.0, .08, .5, "#a5713f", WOODEN)
    P.globe(m, V(-3.4, 3.34, -3.7), s=.55)
    P.plant(m, V(-2.4, 3.34, -3.7), s=.45, h=1.2)
    P.vase(m, V(-1.9, 4.14, -3.7), s=.45, h=1.2)
    P.trophy(m, V(-2.9, 4.14, -3.7), s=.5)
    P.floor_lamp(m, V(3.6, 0, -2.6), colour="#c9825a", h=3.6)
    P.chair(m, V(3.7, 0, -.6), -1.2, colour="#6a4a34")
    q = k.sub(3.9, 0, -.7)
    q.soft(-.2, 1.05, .05, .9, .25, .8, "#c94f5b", CLOTH, e=.7, n=17, rows=9)
    p = k.sub(-.35, 4.1, -3.94)
    p.box(0, 0, 0, 1.5, 1.1, .04, "#f3ead8", CEILING)
    p.label(0, .2, .025, 1.4, .3, "READ MORE", "#f3ead8")
    p.label(0, -.15, .025, 1.4, .2, "(2019)", "#f3ead8")
    for i in range(3):
        tower_of_books(k.sub(3.6 - .25 * i, 0, 1.2 + .9 * i, .3 * i), 3 + 2 * i, 20 + i)


def animate(m, t):
    indoors(m, t, .55)
    k = Kit(m, V(0, 0, 0))
    puff = max(0.0, t - RISE)
    w = .05 * sin(1.7 * t) + .13 * sin(7 * puff) * np.exp(-1.6 * puff) * (t > RISE)
    s7 = t - PULL
    if s7 > 0:
        w += .16 * sin(8 * s7) * np.exp(-2.2 * s7)
    n = k.sub(*(STACK + V(0, 1.24, 0)))
    a = tower_of_books(n.sub(-.48, 0, 0), 20, 3, .15, w, 14 if s7 > .25 else None)
    b = tower_of_books(n.sub(.5, 0, .02), 20, 5, -.12, -.8 * w)
    P.alarm_clock(m, n.at(-.48 + .06 + w, a, 0), .1, s=.55, hour=11.97, t=t, colour="#d9573f")
    # dust like snow
    g = np.random.default_rng(4)
    if puff:
        for i in range(4):
            FX["dust"](m, n.at(-.6 + .4 * i, .3 + .9 * (i % 3), .5), puff - .12 * i, s=1.6, colour="#cfd3de", life=1.7)
    if s7 > 0:
        FX["dust"](m, n.at(-.4, 2.0, .4), s7 - .2, s=1.3, colour="#cfd3de", life=1.4)
    for q in g.random((150, 5)):
        s = puff - 1.6 * q[4]
        if s <= 0:
            continue
        y = (1.4 + 4.2 * ease(0, 1.6, s) * (.5 + .5 * q[1]) - .28 * s * (.6 + q[3])) % 5.2
        k.ball((q[0] - .4) * 6 + .3 * sin(.7 * t + 9 * q[3]), y, -2.4 + q[2] * 4.2 + .2 * cos(.6 * t + 5 * q[1]), .016 + .016 * q[3], "#e9ecf4", CLOTH, n=6, rows=5)
    book = t > PULL + .7
    r = act(m, t, cast.theo, [(-1, "cross_arms"), (RISE + .1, "sneeze"), (RISE + 1.5, "look_around"), (A("t2", -.1), "whisper"), (E("t2", .1), "shrug"), (A("t4", -.1), "argue"), (E("t4", .1), "hips"), (A("t6", -.1), "pray"), (E("t6", .2), "scratch_head"), (PULL + .55, "take"), (A("t8", -.15), "read"), (E("t9", .2), "read"), (A("t10", -.1), "point", dict(flip=False)), (E("t10", .4), "read")], T, TY, hold=False,
            expression=seq.say(t, "theo"), react=[beat(RISE, to=STACK + V(-.6, 3, 3.5), face="surprised"), beat(A("t2", -.3), to=C + V(0, 2.8, 2.5), face="smug"), beat(A("t3", .4), to=C + V(0, 2.8, 2.5), face="squint"), beat(A("t5", .3), to=C + V(0, 2.8, 2.5), face="scared"), beat(A("t6"), to=V(0, 4, 5), face="sad"),
            beat(PULL, to=C + V(-.4, 2, 1.8), face="surprised"), beat(A("t8", -.1), to=lambda u: r_[0] + V(0, 0, .3), face="surprised"), beat(A("t9", .2), to=C + V(0, 2.8, 2.5), face="neutral"), beat(A("t10", -.2), to=STACK + V(0, 3, 3), face="scared"), beat(A("t11", .4), to=C + V(0, 2.8, 2.5), face="neutral"), beat(E("t11", .15), to=lambda u: r_[0] + V(0, 0, .3), face="happy")])
    r_[0] = (r.a + r.b) / 2 + V(0, .1, .1)
    c = collector(m, t, [(-1, "ledger_shut"), (A("t2", .5), "ledger_read"), (A("t3", -.1), "ledger_talk"), (E("t3", .2), "ledger_read"), (A("t5", -.1), "ledger_talk"), (E("t5", .1), "ledger_read"), (PULL - .5, "ledger_shut"), (PULL, "take"), (PULL + .55, "give"), (A("t7", 1.2), "ledger_shut"), (A("t9", -.1), "ledger_shut"), (E("t10", .1), "ledger_shut")], C, CY, face=seq.say(t, "collector"),
                  react=[beat(RISE + .3, to=STACK + V(0, 3.4, 3.2), face="squint"), beat(A("t3", -.2), to=T + V(0, 2.6, 2.4), face="neutral"), beat(A("t5", -.2), to=T + V(0, 2.6, 2.4)), beat(E("t6", .1), to=STACK + V(-.3, 3, 3.2)), beat(A("t7", -.2), to=T + V(0, 2.6, 2.4), face="neutral"), beat(A("t11", -.1), to=T + V(0, 2.6, 2.4), face="smile")])
    # one book travels from the stack to the Collector's hand and to Theo
    if s7 > .25:
        spot_ = STACK + V(-.2, 3.2, .1)
        u, v = ease(PULL + .25, PULL + .6, t), ease(PULL + .75, PULL + 1.3, t)
        mine = (r.a + r.b) / 2 + r.R @ V(0, .05, .06)
        p = lerp(lerp(spot_, c.b + V(0, .1, .1), u), mine, v)
        if r.name == "read" and v >= 1:
            q = Kit(m, mine, R=r.R @ tilt(.75))
            for s in (-1, 1):
                q.box(.3 * s, -.02, 0, .6, .035, .8, "#2b4a78", R=roll(.18 * s))
                x = np.linspace(0, 1, 9)
                top = np.stack((s * .57 * x, .03 + .06 * np.sin(pi * x**.6) + .1 * x, 0 * x), 1)
                q.sheet([top + V(0, 0, -.37), top + V(0, 0, .37)][::s], "#fbf3dd", CLOTH)
                for i in range(6 if s > 0 else 2):
                    q.box(.3 * s, .145, -.24 + .09 * i + .1 * (s < 0), .36 - .1 * (i % 2), .012, .018, "#5b4a54", R=roll(.1 * s))
        else:
            q = Kit(m, p, 0, 1.0, R=rot(-.3) @ tilt(.9 + .5 * v) @ roll(6.28 * u))
            tome(q, .7, .14, .52, "#2b4a78")
    if A("t7", .6) < t < A("t8", .1):  # one page
        FX["sparkles"](m, (r.a + r.b) / 2 + V(0, .3, .2), t - A("t7", .6), s=.4, r=.9)


r_ = [T + V(0, 1.8, 1)]
mid = V(.15, 0, .2)
keys = plans(0, [
    (0.0, dict(side=-8, dist=5.2, eye=2.2, look=2.5, fov=50), V(-.55, 0, -.7)),
    (W("t1", "forty", -.3), dict(side=-4, dist=5.0, eye=2.6, look=3.15), STACK + V(.1, 0, .2)),
    (RISE + 1.0, dict(side=6, dist=8.0, eye=2.6, look=2.35), mid),
    (A("t2", -.1), dict(side=12, dist=5.8, eye=2.4, look=2.35), T + V(.25, 0, 0)),
    (A("t3", -.1), dict(side=-9, dist=6.2, eye=2.5, look=2.45), C + V(-.3, 0, 0)),
    (A("t4", -.1), dict(side=4, dist=7.4, eye=2.5, look=2.2), mid),
    (A("t6", -.1), dict(side=12, dist=5.2, eye=2.4, look=2.35), T + V(.15, 0, 0)),
    (PULL - .1, dict(side=-3, dist=7.8, eye=2.6, look=2.45), mid),
    (A("t8", -.1), dict(side=10, dist=5.4, eye=2.5, look=2.2), T + V(.2, 0, 0)),
    (A("t9", -.1), dict(side=-10, dist=5.8, eye=2.5, look=2.45), C + V(-.25, 0, 0)),
    (A("t10", -.1), dict(side=5, dist=7.6, eye=2.6, look=2.5), mid + V(-.1, 0, 0)),
    (A("t11", -.1), dict(side=-12, dist=5.4, eye=2.5, look=2.45), C + V(-.3, 0, 0)),
    (E("t11", -.7), dict(side=8, dist=6.4, eye=2.6, look=2.3), T + V(.45, 0, 0)),
], fly=.7)
LAMPS = [(3.6, 3.4, -1.9, 4.6, .9, .6, .32), (.3, 3.2, -.6, 3.4, .35, .28, .2)]
scene = seq.scene([Shot("books", 0, keys, light="indoor", shadow=((0, 0, -.5), 10), sd=.15)], world, animate, [cast.collector, cast.theo], LAMPS)
if __name__ == "__main__":
    print(round(RISE, 2), round(PULL, 2), seq.length)
