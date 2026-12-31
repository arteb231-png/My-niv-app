"""The last door. One line in red ink."""

from ridge import *  # noqa: F403
from homely import *  # noqa: F403

seq = Seq("sam")
A, E, W = seq.at, seq.end_of, seq.word
OPEN = .35
IN = A("p3", -.45)                              # from the porch to the kitchen table
PAGE, OFF = W("p3", "just", -.35), E("p4", 1.0)  # the page fills the picture
QUIET, IN2 = W("p7", "ten", -.1), W("p7", "the", 1.35)
CLOSE, MUG = W("p7", "closes", 0.0), W("p7", "slides", .1)
HILL = V(200, 0, 0)
LEAF = V(90, 0, 0)
VIG = [W("p1", "covered", -.15), W("p1", "answered", -.12), W("p1", "drove", -.12), W("p1", "showed", -.12)]


def world(m):
    kitchen(m)
    k = Kit(m, LEAF)
    k.box(0, 3, -.4, 16, 12, .3, PLUM)
    k.box(0, 3, -.2, 12, 9, .2, "#f1e2be", CEILING)
    for i in range(13):
        k.box(0, 7.0 - .62 * i, -.098, 9.4, .014, .004, "#cdb98e", CEILING)
    k.box(-3.1, 3, -.097, .02, 9, .004, "#d59a8a", CEILING)
    n = len(m.v)
    old = m.solids[:]
    hill_at(m)


def hill_at(m):
    """The ridge stands far to the side of the kitchen in the same world."""
    import ridge
    for name in ("HOME_", "DOOR"):
        pass
    k = Kit(m, HILL)
    xs, zs = np.linspace(-30, 30, 31), np.linspace(-44, 26, 40)
    X, Z = np.meshgrid(xs, zs)
    k.sheet(np.stack((X, ground_y(X, Z) - .03, Z), 2), "#dbe5f6", CLOTH)
    cottage(k.sub(*HOME_))
    for x, z, h in ((-6.0, -17, 5.6), (6.6, -20, 6.4), (-8.0, -21, 6.0)):
        P.fir(m, k.at(x, float(ground_y(x, z)) - .2, z), h=h, seed=int(h * 3), colour="#2f5f5a")


def memory(m, t, i, u):
    """Small lit cards of what Sam did for the others, over the porch: they come one after another."""


def animate(m, t):
    if t < IN:
        night(m, t, snow=.6, wind=.1)
        o = HILL + HOME_
        a = ease(OPEN, OPEN + 1.0, t)
        leaf(m, 1.0, HILL + DOOR)
        S0 = o + V(.05, .3, .42)
        s = act(m, t, cast.sam, [(-1, "idle"), (2.0, "slump"), (4.4, "idle"), (6.0, "scratch_head"), (8.0, "slump"), (A("p2", -.1), "talk"), (E("p2", .2), "idle")], S0, -.1, hold=False, expression=seq.say(t, "sam"),
                react=[beat(1.0, to=o + V(-.6, 3.0, 3), face="neutral"), beat(4.0, to=o + V(1.5, .5, 3), face="neutral"), beat(6.5, to=o + V(-.6, 3.0, 3)), beat(A("p2", -.3), to=o + V(-.6, 3.0, 3), face="sad")])
        collector(m, t, [(-1, "ledger_shut")], o + V(-1.35, .3, 1.75), pi - .7, react=[beat(1.2, to=o + V(0, 2.8, 0)), beat(E("p2", .1), to=o + V(0, 2.6, 0), face="sad")])
        # what he kept: tags that light up in the air by the lantern
        for i, (at, (a1, a2, c)) in enumerate(zip(VIG, (("COVERED", "3 SHIFTS", "#f7d774"), ("2:14 AM", "I'M HERE", "#8fd0c0"), ("JFK", "5 AM", "#f0a07a"), ("PIPES", "FIXED", "#c9b0e0")))):
            u = ease(at, at + .3, t) * (1 - ease(A("p2", -.5), A("p2", -.1), t))
            if u > 0:
                q = Kit(m, o + V((1.12, 1.2, 1.12, 1.2)[i], (4.0, 3.25, 2.5, 1.75)[i] + .04 * sin(1.5 * t + i), 1.0), .1, u * .95, R=roll(.06 * (-1) ** i))
                q.box(0, 0, 0, 1.05, .62, .03, c, CEILING)
                q.label(0, .13, .02, .98, .24, a1, c)
                q.label(0, -.14, .02, .98, .22, a2, c)
        return
    if PAGE <= t < OFF:
        m.uniforms.update(storm=.3, white=0.0, wind=.05)
        k = Kit(m, LEAF)
        a = ease(PAGE + .7, E("p3"), t)
        for r_ in range(3):  # at first only a pale trace of handwriting
            f = ease(W("p4", ("you", "youd", "before")[r_], -.35), W("p4", ("you", "youd", "before")[r_], 0), t)
            if f < .55 and a > 0:
                n_ = (12, 18, 17)[r_]
                xs_ = np.linspace(-.075 * n_, .075 * n_, 6 * n_)[:max(2, int(6 * n_ * min(1, max(0, 3 * a - r_))))]
                if 3 * a > r_:
                    k.path([(x, 4.45 - .7 * r_ + .13 * sin(x * 19 + r_) * (.55 + .45 * sin(x * 7.3 + 2 * r_)), -.088) for x in xs_], .016, "#dc9f86", CEILING, n=5)
        u = ease(E("p4", -.3), E("p4", .4), t)
        if u > 0:
            k.box(-1.6 + 1.6 * u, 2.62, -.09, 3.2 * u, .035, .006, "#9e1f2a", CEILING)
        rows = (("p4", "you", "YOU PROMISED", 4.45), ("p4", "youd", "YOU'D ASK FOR HELP", 3.75), ("p4", "before", "BEFORE YOU BROKE.", 3.05))
        for line, w, text, y in rows:
            u = ease(W(line, w, -.35), W(line, w, .35), t)
            if ease(W(line, w, -.35), W(line, w, 0), t) >= .55:
                w_ = .18 * len(text)
                z_ = 1 + .16 * (1 - ease(W(line, w, -.15), W(line, w, .2), t))
                k.label(0, y, -.092, w_ * z_, .55 * z_, text, "#f1e2be")
        s = t - E("p4", .2)
        if s > 0:  # one drop falls on the page
            r = .16 * ease(0, .5, s)
            k.turn(1.35, 2.3, -.095, [r, 1.12 * r, r], [0, .006, .01], "#d9c08c", CLOTH, R=tilt(pi / 2), n=25)
        return
    indoors(m, t, .5)
    closed = t > CLOSE + .9
    s = act(m, t, cast.sam, [(IN - 1, "sit", dict(seat=.95)), (OFF, "slump_sit")] if False else [(IN - 1, "sit", dict(seat=.95))], SEAT_S, .85, hold=False, expression=seq.say(t, "sam"),
            nod=.12 * ease(OFF, OFF + .5, t) * (1 - ease(MUG + .5, MUG + 1.2, t)) + .16 * ease(A("p9", .8), A("p9", 1.6), t) * (1 - ease(E("p10", .1), E("p10", .8), t)),
            react=[beat(IN + .8, to=V(1.0, 2.8, 1.2), face="neutral"), beat(OFF + .3, to=V(.2, 1.6, 1.2), face="sad"), beat(A("p5", -.2), to=V(-.2, 1.5, 2), face="sad"), beat(A("p6", .4), to=V(1.0, 2.8, 1.2), face="sad"), beat(QUIET + .3, to=V(.5, 4.0, -1), face="sad"),
                   beat(CLOSE + .2, to=V(.6, 1.7, .6), face="neutral"), beat(MUG + .5, to=V(-.4, 1.7, .5), face="surprised"), beat(A("p8", .5), to=V(1.0, 2.8, 1.2), face="sad"), beat(A("p9", -.4), to=V(-.3, 1.7, .6), face="cry"), beat(A("p10", .5), to=V(1.0, 2.8, 1.2), face="cry"), beat(E("p10", .3), to=V(1.0, 2.8, 1.2), face="smile")])
    push_ = _in_(t, MUG, MUG + .9)
    c = act(m, t, cast.collector, [(IN - 1, "sit", dict(seat=.95))], SEAT_C, -.85, expression=seq.say(t, "collector"), hold=False, nod=.1 * (t < CLOSE) + .06 * ease(A("p10"), A("p10", .4), t),
            react=[beat(IN + .3, to=V(-.8, 2.6, 1.2), face="neutral"), beat(IN + 1.6, to=V(.6, 1.7, .5)), beat(OFF + .1, to=V(-.9, 2.5, 1.0), face="sad"), beat(A("p6", -.2), to=V(-.9, 2.5, 1.0), face="sad"), beat(QUIET + .6, to=V(.5, 4.0, -1), face="neutral"), beat(CLOSE - .2, to=V(.6, 1.7, .5), face="neutral"),
                   beat(MUG + .2, to=V(-.9, 2.5, 1.0), face="neutral"), beat(A("p9", 1.6), to=V(-.9, 2.5, 1.0), face="sad"), beat(A("p10", .1), to=V(-.9, 2.5, 1.0), face="smile")])
    # the hat rests on the table for once; the book lies in front of him
    b = V(.62, TOPY + .06, .15)
    turn_ = (t - IN - 1.0) / 1.0
    q = Kit(m, b, -.25, .95)
    if not closed:
        ledger(q, 1.0 - .96 * ease(CLOSE + .1, CLOSE + .85, t), turn_ if 0 < turn_ < 1 else ((t - IN - 2.2) / 1.0 if 0 < t - IN - 2.2 < 1 else None))
    else:
        ledger_closed(Kit(m, b + V(.05, -.03, 0), -.25, .95))
    mg = lerp(V(.95, TOPY, .5), V(-.38, TOPY, .42), push_)
    if t > CLOSE + 1.0:
        mg = mg if t > MUG else V(.95, TOPY, .5)
    else:
        mg = V(.95, TOPY, .5)
    P.cup(m, mg, .9, s=1.25, colour="#c9825a")
    steam(m, t, mg + V(0, .38, 0), .3 + .5 * push_)
    m.living_mug = None


def _in_(t, a, b):
    return ease(a, b, t)


o_ = HILL + HOME_ * V(1, 0, 1)
k0 = plans(0, [
    (0.0, dict(side=12, dist=7.4, eye=TOP + 2.7, look=TOP + 2.7, fov=50), o_ + V(-.25, 0, .5)),
    (3.0, dict(side=16, dist=6.0, eye=TOP + 2.7, look=TOP + 2.75), o_ + V(.3, 0, .5)),
    (A("p2", -.35), dict(side=8, dist=4.4, eye=TOP + 2.75, look=TOP + 2.65, fov=46), o_ + V(.05, 0, .5)),
], fly=1.2)
k1 = plans(IN, [
    (IN, dict(side=0, dist=8.2, eye=3.0, look=2.35, fov=50), V(0, 0, -.1)),
    (IN + 2.6, dict(side=-12, dist=5.2, eye=3.3, look=2.0), V(.75, 0, -.1)),
    (W("p3", "no", 2.2), dict(side=14, dist=5.0, eye=2.6, look=2.35), V(-.95, 0, -.2)),
], fly=1.4)
k2 = [(PAGE + s, LEAF + V(-.5 + .08 * s, 3.5 - .02 * s, 10.4 - .22 * s), LEAF + V(0, 3.55 - .03 * s, 0), 42, 0.0) for s in np.arange(-.5, 9, .5)]
k3 = plans(OFF, [
    (OFF, dict(side=16, dist=4.4, eye=2.5, look=2.35, fov=46), V(-1.05, 0, -.2)),
    (A("p6", -.2), dict(side=-13, dist=4.9, eye=2.6, look=2.6), V(.95, 0, -.2)),
    (QUIET - .1, dict(side=0, dist=7.4, eye=3.2, look=2.7, fov=50), V(0, 0, -.2)),
    (W("p7", "town", -.1), dict(side=2, dist=5.6, eye=2.9, look=3.05, fov=48), V(0, 0, -1.6)),
    (W("p7", "doesnt", -.45), dict(side=-12, dist=5.0, eye=2.7, look=2.45, fov=46), V(.85, 0, -.1)),
    (CLOSE - .6, dict(side=-8, dist=4.4, eye=3.1, look=1.9, fov=46), V(.45, 0, .1)),
    (MUG + .5, dict(side=6, dist=5.0, eye=2.9, look=2.1), V(-.15, 0, .0)),
    (A("p8", -.2), dict(side=-12, dist=4.9, eye=2.6, look=2.6), V(.9, 0, -.2)),
    (A("p9", -.3), dict(side=16, dist=4.1, eye=2.45, look=2.35), V(-1.05, 0, -.2)),
    (A("p10", -.5), dict(side=0, dist=6.9, eye=2.9, look=2.4, fov=50), V(0, 0, -.2)),
], fly=1.2)
LAMPS = HOMELY_LAMPS + [(200 + x, y, z, r, *c) for x, y, z, r, *c in RIDGE_LAMPS[:1]] + [(200, TOP + 2.2, HOME_[2] + .6, 3.0, .9, .6, .3)]
R_ = ((0, 0, -.3), 9)
scene = seq.scene([Shot("door", 0, k0, light="moonlit", shadow=((200, TOP, -17.5), 9), sd=.15), Shot("table", IN, k1, light="indoor", shadow=R_, sd=.15), Shot("line", PAGE, k2, light="indoor", shadow=((90, 3, 0), 9), sd=.1), Shot("minute", OFF, k3, light="indoor", shadow=R_, sd=.15)],
                  world, animate, [cast.collector, cast.sam], LAMPS)
if __name__ == "__main__":
    print(*[round(x, 2) for x in (IN, PAGE, OFF, QUIET, CLOSE, MUG, *VIG)], seq.length)
