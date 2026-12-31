"""11:55. The street, the man with the book, and what he takes."""

from town import *  # noqa: F403

seq = Seq("street")
A = seq.at
CUT1, CUT2, CUT3 = A("s3", -.3), A("s6", -.25), A("s7", -.3)
bare = cast.folk[0].remix("bare", clothes=dict(shoes=dict(type="barefoot")))
joe, ann, bob, eve = cast.folk[0], cast.folk[4], cast.folk[5], cast.folk[2]

# He walks along the pavement and takes things without slowing down.
X = -3.5
TAKE = seq.word("s3", "sneakers", .15), seq.word("s4", "wifi", .1), seq.word("s5", "bag", .05)
WALK0 = [(0, "ledger_walk", dict(stride=.9, cadence=2.0))]
WALK1 = [(CUT1, "ledger_walk", dict(stride=.8, cadence=1.9, grabs=[x - CUT1 for x in TAKE], side=-1))]
him = path(cast.collector, WALK0, V(.15, 0, -40.5), 0)
walker = path(cast.collector, WALK1, V(X, 0, -22), 0)
SPOT = [walker(x)[2] + .45 for x in TAKE]


def world(m):
    avenue(m, 5.0)


def neighbour(m, t):
    # 1: the gym. One moment in sneakers, the next one barefoot in the snow.
    z, s = SPOT[0], t - TAKE[0]
    o = V(-5.0, 0, z)
    him = lambda q: walker(q) + V(0, 2.6, 0)
    r = act(m, t, joe if s < 0 else bare, [(CUT1 - 1, "flex"), (TAKE[0] - .7, "idle"), (TAKE[0], "gasp"), (TAKE[0] + .7, "panic")], o, 1.2, id="joe", expression="smug" if s < -.7 else None,
            react=[beat(TAKE[0] - 1.0, to=him, face="surprised")])
    for i in (-1, 1):
        if s >= 0:
            u = min(1, s / .8)
            a, b = o + V(0, .1, .2 * i), walker(TAKE[0] + .8) + V(0, 1.7, -2.6)
            p = a * (1 - u) + b * u + V(0, 2.6 * sin(pi * u), 0)
            if s < .8:
                sneaker(Kit(m, p, 2 * s + i, 1.15, R=rot(3 * s) @ tilt(9 * s + i)), "#d9573f")
    # 2: the phone loses the Wi-Fi.
    z, s = SPOT[1], t - TAKE[1]
    o = V(-5.0, 0, z)
    r = act(m, t, ann, [(CUT1, "text"), (TAKE[1] + .2, "gasp"), (TAKE[1] + 1.1, "tantrum")], o, 1.15, id="ann", hold=True if s < .2 else ("phone", "b", dict(text="NO WI-FI", colour="#9c2f38"), (.3, pi, 0)),
            react=[beat(TAKE[1] + .1, to=him, face="shock")])
    wifi(m, r.head + V(.1, .75, 0), 1 - ease(-.05, .25, s))
    # 3: the dentist.
    z, s = SPOT[2], t - TAKE[2]
    o = V(-5.0, 0, z)
    at = seq.word("s5", "buddy")
    r = act(m, t, bob, [(CUT1, "hips"), (at - .2, "cover_ears"), (TAKE[2] + .3, "slump")], o, 1.2, id="bob", expression="grin" if False else ("happy" if t < at else "scared"),
            react=[beat(at, to=him, face="scared")])
    if at < t:
        FX["sweat"](m, r.head, t - at)


WOODY = "#b9804a"


def animate(m, t):
    night(m, t, snow=.6)
    if t < CUT1:
        r = collector(m, t, WALK0, V(.15, 0, -40.5), 0, face="neutral")
        sled(Kit(m, r.place - V(0, 0, 2.9)))
    elif t < CUT2:
        r = collector(m, t, WALK1, V(X, 0, -22), 0, flip=False,
                      react=[beat(x - .8, to=V(-5, 2.4, z), face="squint") for x, z in zip(TAKE, SPOT)])
        sled(Kit(m, r.place - V(0, 0, 2.9)), 2)
        k = Kit(m, V(0, 0, 0))
        k.path([r.hip + V(0, 0, -.2), r.place + V(0, .75, -1.0), r.place + V(0, .6, -1.62)], .03, "#c9a05a", CLOTH, bend=True)
        neighbour(m, t)
        g = [x for x in TAKE if -.02 < t - x < .5]
        if g and g[0] == TAKE[1]:
            router(Kit(m, r.b, .6, 1.2), t - g[0] < .15)
        if t - TAKE[2] > -1.3:
            P.sack(m, r.b + V(0, -1.05, 0) if t < TAKE[2] + .5 else r.place + V(0, 1.4, -3.1), 1.2, s=.75, text="FLOSS", colour="#e9dcc0")
        elif t > TAKE[1] + .5:
            router(Kit(m, r.place + V(.2, 1.5, -2.5), .6, 1.0), False)
        if t > TAKE[0] + .8:
            for i in (-1, 1):
                sneaker(Kit(m, r.place + V(.2 * i, 1.5, -2.9 + .2 * i), i, 1.1), "#d9573f")
    elif t < CUT3:
        s = t - CUT2
        z = -30 + 5.6 * s
        rr = 1.6 + .42 * s
        debt_ball(m, V(0, rr * .96, z), rr, 5.6 * s / 2.4)
        for i in range(4):
            FX["dust"](m, V((-1) ** i * rr * .7, .2, z + .3), (s + .22 * i) % .9, s=1.2, colour="#e9eff9")
        for i, p in enumerate((joe, eve, bob, ann)):
            act(m, t, p, [(CUT2 - 1, "run_scared", dict(stride=1.2, cadence=4.4 + .1 * i))], V((-2.6, 2.5, -1.5, 1.35)[i], 0, z + (4.4, 5.2, 6.4, 3.9)[i] - 5.6 * s - 5.3), .06 * (-1) ** i, id=f"run{i}", expression="fear" if i % 2 else "shock")
    else:
        no = seq.word("s7", "accepted")
        r = collector(m, t, [(CUT3, "ledger_walk", dict(stride=.8, cadence=1.8)), (CUT3 + 2.9, "ledger_shut"), (A("s8", -.75), "ledger_read"), (A("s8", -.1), "ledger_talk")], V(1.1, 0, -9.2), -.12,
                      face=seq.say(t, "collector"), react=[beat(no, to=V(-1.2, 2.3, -3.4), face="squint"), beat(A("s8", -.35), to=lambda q: m.eye, face="neutral")])
        k = Kit(m, V(0, 0, 0))
        # "New year, new me": the poster meets the stamp.
        q = V(-1.45, 0, -4.1)
        hit = seq.word("s7", "me", .3)
        e = act(m, t, eve, [(CUT3, "cheer"), (hit, "slump")], q, .5, id="eve", hold=False, expression="joy" if t < hit else "sad", react=[beat(hit - .4, to=lambda u: r.head, face="surprised"), beat(hit + .4, to=q + V(1, .5, 3), face="sad")])
        top = q + V(0, 4.25 - 2.2 * ease(hit, hit + .5, t), .1 + .75 * ease(hit, hit + .5, t))
        b = Kit(m, top, .4, R=rot(.45) @ roll(-.35 * ease(hit, hit + .5, t)))
        b.rod((-.7, -1.3, -.05), (-.7, .4, -.05), .035, WOODY)
        b.box(0, 0, 0, 2.2, 1.0, .06, "#f7e8c4")
        b.label(0, .2, .04, 2.0, .42, "NEW YEAR", "#f7e8c4")
        b.label(0, -.22, .04, 2.0, .42, "NEW ME", "#f7e8c4")
        if t > hit:
            b.box(0, 0, .07, 1.9, .56, .02, "#9c2f38", R=roll(.22))
            b.label(0, 0, .085, 1.8, .5, "DENIED", "#9c2f38", R=roll(.22))


keys0 = flight(0, [
    (0.0, dict(side=4, dist=9.5, eye=12.6, look=13.6, fov=48), V(0, 0, -47)),
    (1.5, dict(side=3, dist=12.5, eye=9.6, look=11.6), V(0, 0, -44)),
    (4.2, dict(side=6, dist=9.0, eye=1.3, look=3.0, fov=50), him),
    (7.0, dict(side=-10, dist=6.2, eye=1.6, look=2.2), him),
    (CUT1 + .2, dict(side=-16, dist=4.4, eye=2.1, look=2.35), him),
], on=V(0, 0, -47))
spot = lambda i, d=0.0: V(-4.0, 0, SPOT[i] + d)
off = lambda d, x=0.0: lambda t: walker(t) + V(x, 0, d)
keys1 = flight(CUT1, [
    (CUT1, dict(side=30, dist=8.8, eye=2.8, look=1.9, fov=50), off(.6, -.4)),
    (TAKE[0], dict(side=20, dist=8.2, eye=2.5, look=1.85), off(0, -.75)),
    (TAKE[0] + 1.2, dict(side=26, dist=8.4, eye=2.4, look=1.8), off(-.9, -.75)),
    (TAKE[1] - .1, dict(side=20, dist=8.2, eye=2.6, look=1.9), off(0, -.7)),
    (TAKE[1] + 1.2, dict(side=26, dist=8.4, eye=2.4, look=1.9), off(-.9, -.75)),
    (TAKE[2] - .2, dict(side=18, dist=7.8, eye=2.5, look=1.9), off(0, -.5)),
    (CUT2 + .3, dict(side=16, dist=7.2, eye=2.3, look=1.9), off(-.3, -.6)),
], on=walker, lean=.03)
ball = lambda t: V(0, 0, -30 + 5.6 * (t - CUT2))
keys2 = [(CUT2 + s, ball(CUT2 + s) + V(1.6 - .3 * s, 1.0 + .1 * s + 5.2 * ease(2.5, 3.7, s), 13.2 - 5.0 * ease(2.7, 5.4, s)), ball(CUT2 + s) + V(0, 2.6, 0), 56, 3.0) for s in np.arange(-.5, 6.6, .5)]
E8 = A("s8")
last = path(cast.collector, [(CUT3, "ledger_walk", dict(stride=.8, cadence=1.8)), (CUT3 + 2.9, "ledger_shut")], V(1.1, 0, -9.2), -.12)(99) + V(-.1, 0, 0)
keys3 = plans(CUT3, [
    (CUT3, dict(side=8, dist=9.2, eye=2.2, look=2.0, fov=48), V(.1, 0, -5.2)),
    (seq.word("s7", "accepted") - .3, dict(side=-12, dist=7.4, eye=2.5, look=2.5), V(-.3, 0, -4.4)),
    (E8 - .35, dict(side=3, dist=4.9, eye=3.0, look=2.85, fov=44), last),
], fly=1.0)
W = ("follow", 26)
scene = seq.scene([Shot("arrival", 0, keys0, light="moonlit", shadow=W, sd=.25), Shot("takes", CUT1, keys1, light="moonlit", shadow=W, sd=.25), Shot("interest", CUT2, keys2, light="moonlit", shadow=W), Shot("evening", CUT3, keys3, light="moonlit", shadow=W, sd=.2)],
                  world, animate, [cast.collector, joe, bare, ann, bob, eve], street_glow())
if __name__ == "__main__":
    print(CUT1, CUT2, CUT3, TAKE, SPOT, him(CUT1), seq.length)
