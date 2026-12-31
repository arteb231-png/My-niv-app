"""Three minutes: the queue round the square, a portrait, three future favors."""

from rooms import *  # noqa: F403

seq = Seq("square")
A, E, W = seq.at, seq.end_of, seq.word
CUT = A("q2", -.35)           # from the high view to the desk in the snow
CUT2 = A("q12", -.3)
C = V(0, 0, 0)                # the Collector's desk is the lid of a mailbox crate
PT = V(-2.55, 0, .75)
ME = V(2.05, 0, .65)
OUT1 = A("q6", -.25)          # the painter goes, the merchant comes
FRAME = V(-1.5, 0, 1.45)
TOWER = V(0, 0, -21)


def cabinet_portrait(k):
    """His inner warmth."""
    k.box(0, 0, 0, 1.5, 1.9, .08, "#7a4a2c", WOODEN)
    for s in (-1, 1):
        k.box(.75 * s, 0, .03, .12, 2.0, .14, BRASS, SHINY)
        k.box(0, .95 * s, .03, 1.6, .12, .14, BRASS, SHINY)
    k.box(0, 0, .05, 1.36, 1.76, .02, "#e6c79a", CEILING)
    k.box(0, -.62, .063, 1.36, .5, .01, "#b5713f", CEILING)
    k.box(0, -.05, .08, .72, 1.28, .05, "#6f7c8f")
    for i in range(4):
        y = .42 - .31 * i
        k.box(0, y, .11, .64, .27, .03, "#8d9aac")
        k.box(0, y + .04, .135, .2, .05, .03, "#d9dde6", SHINY)
        k.box(0, y - .06, .13, .2, .07, .01, "#f6f0e0")
    k.turn(0, .6, .1, [.3, .3, .16, .16, .001], [0, .03, .03, .27, .28], "#2f2740", n=21, depth=.3)
    k.box(0, .665, .16, .33, .05, .02, BRASS)
    for s in (-1, 1):
        k.path([(0, .33, .16), (.12 * s, .3, .17), (.24 * s, .36, .16)], [.05, .035, .01], "#8d8a92", bend=True)
        k.can(.13 * s, .47, .15, .09, .02, BRASS, SHINY, R=tilt(pi / 2), n=19)
        k.can(.13 * s, .47, .165, .07, .02, "#f6f0e0", R=tilt(pi / 2), n=19)
    k.label(.42, -.8, .08, .4, .13, "Leo '26", "#b5713f")


def easel(k):
    for s in (-1, 1):
        k.rod((.55 * s, 0, .1), (.2 * s, 3.0, -.12), .05, "#a5713f", WOODEN)
    k.rod((0, 0, -.95), (0, 2.8, -.15), .05, "#a5713f", WOODEN)
    k.box(0, .98, .16, 1.5, .08, .22, "#a5713f", WOODEN)


def coupon(k, n):
    k.box(0, 0, 0, .8, .42, .015, "#f7d774", CLOTH)
    k.box(0, 0, .01, .74, .36, .01, "#fbf3dd", CLOTH)
    k.label(0, .06, .018, .7, .17, "1 FAVOR", "#fbf3dd")
    k.label(0, -.1, .018, .7, .11, f"No. {n}", "#fbf3dd")


def booth(k):
    """The Collector's stop: a small stall with a sign and a number machine."""
    k.box(0, .75, 0, 2.0, 1.5, .8, "#4a3a5a", PLANKS)
    k.box(0, 1.54, 0, 2.25, .1, 1.0, "#c9a05a", WOODEN)
    k.box(0, .82, .41, 1.7, .9, .04, "#3b2f4a")
    k.label(0, .98, .435, 1.6, .42, "COLLECTIONS", "#3b2f4a")
    k.label(0, .62, .435, 1.5, .22, "NEXT, PLEASE", "#3b2f4a")
    k.can(.85, 1.6, .15, .1, .05, BRASS, SHINY, n=19)
    k.ball(.85, 1.68, .15, .09, BRASS, SHINY, n=16, rows=11)
    k.solid(0, 0, 2.2, .9, 1.55, name="booth")


def world(m):
    k = Kit(m, V(0, 0, 0))
    places.ground(m, "cobble", 90, 90)
    tower(m, TOWER, minutes=3.0, s=.9)
    for i in range(5):
        x = -22 + 7.2 * i + (3 if i > 1 else 0) + (3 if i > 2 else 0)
        if abs(x) < 5:
            continue
        house(m, V(x, 0, -23), 0, w=6.6, floors=2 + i % 2, seed=i + 2, fine=i in (1, 3), gable=i % 3 != 2)
    for s in (-1, 1):
        for j in range(4):
            house(m, V(15.5 * s, 0, -16 + 7 * j), -pi / 2 * s, w=6.5, floors=2 + (j + (s > 0)) % 2, seed=3 * j + 5 * (s > 0) + 1, fine=j in (1, 2), gable=(j + (s > 0)) % 3 != 0)
    P.christmas_tree(m, V(-5.6, 0, -8.5), h=8.5, s=1.1)
    for i in range(6):
        a = 2 * pi * i / 6
        P.gift(m, V(-5.6 + 2.6 * cos(a), 0, -8.5 + 2.2 * sin(a)), a, s=.8, colour=("#d9573f", "#58b0a4", "#e8b23a")[i % 3], ribbon="#f4ead2")
    for x, z in ((-9, -2), (9, -2), (9.5, -13), (-10.5, -14), (4.8, -6.0)):
        lamp(m, V(x, 0, z), 0)
    P.stall(m, V(6.8, 0, -5.5), -.45, text="HOT COCOA", goods=("apple", "bread", "orange") if False else ("apple", "apple", "apple"), price="$3")
    P.bench(m, V(-8.8, 0, 1.2), .9)
    P.snowman(m, V(7.6, 0, -.6), -.4, s=.9)
    for i in range(7):
        a = 2 * pi * i / 7
        lights(k, (-5.6, 9.4, -8.5), (-5.6 + 14 * cos(a), 6.0, -8.5 + 12 * sin(a)), .9, 14)
    booth(k.sub(0, 0, .9))
    for x, z, w in ((-3.8, 2.2, 3), (4.6, 2.4, 3.2), (-9, -6, 4), (10, -8, 4)):
        drift(k, x, z, w, 1.0, .4, int(9 + x))
    b = k.sub(5.6, 0, -3.2, -.5)   # the bulletin board
    for s in (-1, 1):
        b.rod((.85 * s, 0, 0), (.85 * s, 2.6, 0), .06, "#6a4a34")
    b.box(0, 1.9, 0, 1.9, 1.3, .08, "#a5713f", WOODEN)
    b.label(0, 2.35, .05, 1.7, .26, "OVERDUE", "#a5713f")
    for i in range(6):
        paper(b.sub(-.6 + .6 * (i % 3), 2.0 - .5 * (i // 3), .06, R=roll(.1 * (-1) ** i)), .4, .42, 3)
    snowcap(b, 0, 2.55, 0, 2.0, .3)


MT = [(OUT1 - .5, "swagger", dict(stride=.7)), (A("q7", -.3), "announce"), (W("q7", "no"), "count_money"), (E("q7"), "give"), (A("q8", 1.4), "scratch_head"), (A("q9", -.1), "whisper", dict(flip=True)), (E("q9", .4), "shrug")]
MY = -.62
MS = ME - path(cast.merchant, MT, V(0, 0, 0), MY)(A("q7") + 1)
LINE = []  # the queue: a wide loop round the tree and back to the desk
for i_ in range(16):
    u_ = i_ / 15
    a_ = -1.75 + 5.3 * u_
    LINE.append((V(1.2 + 6.8 * np.cos(a_ + .2) - 1.5, 0, -7.6 - 5.4 * np.sin(a_) * 1.0 + 1.8 * u_), a_))


def queue(m, t, n=16, skip=0):
    names = [cast.folk[j % 8] for j in range(16)]
    for i, (p, a) in enumerate(LINE[:n]):
        if i < skip:
            continue
        nxt = LINE[i - 1][0] if i else V(1.6, 0, -1.2)
        d = nxt - p
        yaw = np.arctan2(d[0], d[2]) + .35 * sin(1.7 * i)
        mv = ("cross_arms", "text", "look_around", "talk", "shiver", "hips", "scratch_head")[i % 7]
        mv2 = ("text", "idle", "talk", "shiver", "yawn", "look_around")[(i * 5) % 6]
        s = (t + 1.7 * i) % 7
        act(m, t, names[i], [(-9, mv), (2.2 + (i * 1.7) % 5, mv2), (9 + (i * 1.3) % 6, mv), (17 + (i * 1.9) % 7, mv2), (28 + (i * 1.1) % 6, mv)], p + V(0, 0, .0), yaw, id=f"q{i}", hold=("phone", "b", dict(text=None), (0, pi, 0)) if False else None or True)


def animate(m, t):
    night(m, t, snow=.65)
    queue(m, t, 16 if t < CUT + .1 else 14 if t > CUT2 else 10, 3 if t > CUT2 else 0)
    end = A("q11", -.2)
    st = W("q8", "nine", -.2)
    tr = [(-2, "ledger_read"), (A("q2", .3), "ledger_shut"), (A("q3", .2), "ledger_shut"), (A("q4", -.1), "ledger_talk"), (E("q4", .3), "ledger_read"), (OUT1, "ledger_read"), (A("q7", 2.0), "ledger_flip"), (A("q8", -.1), "ledger_talk"), (E("q8", .2), "ledger_read"), (A("q10", -.15), "ledger_stamp"), (A("q10", .95), "ledger_shut"), (end, "point"), (E("q11", -.3), "ledger_shut")]
    c = collector(m, t, tr, C, 0, face=seq.say(t, "collector"),
                  react=[beat(A("q2", .6), to=PT + V(.3, 2.8, 2.5), face="squint"), beat(A("q3", 1.3), to=FRAME + V(0, 2, 2), face="squint"), beat(A("q5", .3), to=PT + V(.3, 2.8, 2.5), face="neutral"), beat(A("q6", .3), to=ME + V(0, 2.4, 2.5), face="neutral"),
                         beat(A("q9", .1), to=ME + V(0, 2.4, 2.5), face="squint"), beat(A("q11", -.1), to=V(1, 3, 6), face="determined")])
    if t < CUT:
        return
    if t < CUT2:
        # the painter unveils the portrait
        off = ease(OUT1, OUT1 + .5, t)
        show = A("q3", .55)
        p = act(m, t, cast.painter, [(CUT - 1, "bow"), (A("q3", -.15), "announce"), (show, "magic"), (show + 1.3, "blow_kiss"), (A("q4", .2), "hips"), (E("q4", .15), "cheer"), (OUT1 - .1, "slump")], PT, .5, hold=False,
                expression=seq.say(t, "painter"), react=[beat(A("q3", -.3), to=C + V(0, 2.9, 3), face="smug"), beat(A("q4", .2), to=C + V(0, 2.9, 3), face="surprised"), beat(E("q4", .1), to=C + V(0, 2.9, 3), face="joy"), beat(OUT1, to=V(-1, .5, 5), face="sad")])
        q = FRAME + V(-.95 * off, 0, -.1 * off)
        k = Kit(m, q, .12, .92)
        easel(k)
        cabinet_portrait(k.sub(0, 1.98, .2, R=tilt(-.07)))
        s = t - show
        if s < 1.0:  # the cloth slides off
            u = np.linspace(-1, 1, 11)
            f = ease(0, .8, s)
            rows = [np.stack((u * (.84 + .02 * j) + 1.6 * f * (1 if j < 9 else 1), np.full(11, 3.05 - .27 * j) - 2.6 * f * f + .7 * f, .42 + .06 * np.sin(5 * u + j) + .5 * f + .02 * j), 1) for j in range(8)]
            k.sheet(rows, "#c94f5b", CLOTH)
        FX["sparkles"](m, k.at(0, 2.2, .5), s, s=.8, r=1.1) if 0 < s < 1.8 else None
        if t > OUT1 - .4:
            b = k.sub(0, 1.9, .42, R=roll(.2))
            u = ease(OUT1 - .4, OUT1 - .15, t)
            b.box(0, 0, 0, 1.5 * u, .52 * u, .02, BLOOD)
            if u > .9:
                b.label(0, 0, .016, 1.4, .46, "DENIED", BLOOD)
    # the merchant and his coupons
    if t > OUT1 - .5 and t < CUT2:
        r = act(m, t, cast.merchant, MT, MS, MY, hold=False, expression=seq.say(t, "merchant"),
                react=[beat(A("q7", -.2), to=C + V(0, 2.9, 2), face="joy"), beat(A("q8", .5), to=C + V(0, 2.9, 2), face="surprised"), beat(A("q9", -.2), to=C + V(0, 2.9, 2), face="smug"), beat(A("q10", .4), to=C + V(0, 2.2, 2), face="sad")])
        on = W("q7", "three", -.05)
        for i in range(3):
            u = ease(on + .35 * i, on + .35 * i + .3, t)
            if u > 0:
                gone = ease(A("q10", .4), A("q10", 1.1), t)
                q = r.a + V(-.55 + .45 * i, .55 + .3 * (i == 1), .3) if t < W("q7", "no") else r.b + V(-.25 + .22 * i, .28 + .04 * i, .1)
                q = q + V(.8 * gone * (i - 1), -1.9 * gone, .6 * gone)
                coupon(Kit(m, q, 0, u * 1.1, R=rot(-.1) @ roll(.12 - .12 * i + 2 * gone * (i - 1)) @ tilt(-1.4 * gone)), i + 1)
        # nine other holders lift their own coupons
        if t > st:
            for i in range(9):
                p_, _ = LINE[i]
                u = ease(st + .07 * i, st + .07 * i + .2, t) * (1 - ease(A("q10"), A("q10", .3), t))
                if u > 0:
                    coupon(Kit(m, p_ + V(.2, 3.5, .4), 0, 1.1 * u, R=roll(.1 * (-1) ** i)), i + 4)


k0 = flight(0, [
    (0.0, dict(side=-16, dist=17.5, eye=9.5, look=1.6, fov=54), V(-.3, 0, -5.5)),
    (3.0, dict(side=2, dist=14.5, eye=7.2, look=2.0), V(.2, 0, -5.0)),
    (CUT - 2.2, dict(side=24, dist=11, eye=4.4, look=2.4), V(1.0, 0, -3.0)),
    (CUT + .2, dict(side=10, dist=8.4, eye=2.7, look=2.3), V(.2, 0, 0)),
], on=V(0, 0, -7))
k1 = plans(CUT, [
    (CUT, dict(side=-9, dist=8.2, eye=2.7, look=2.15, fov=48), V(-1.35, 0, .3)),
    (A("q3", .4), dict(side=-3, dist=6.6, eye=2.5, look=2.1), V(-1.75, 0, .9)),
    (A("q4", -.1), dict(side=7, dist=7.2, eye=2.5, look=2.3), V(-.75, 0, .5)),
    (A("q5", -.1), dict(side=-10, dist=5.6, eye=2.5, look=2.4), PT + V(.25, 0, 0)),
    (OUT1 + .2, dict(side=8, dist=8.0, eye=2.6, look=2.2), V(1.0, 0, .3)),
    (A("q7", 1.0), dict(side=12, dist=6.0, eye=2.4, look=2.3), ME + V(-.05, 0, 0)),
    (A("q8", -.15), dict(side=-10, dist=8.2, eye=3.0, look=2.5), V(.75, 0, 0)),
    (A("q9", -.15), dict(side=10, dist=5.6, eye=2.4, look=2.35), ME + V(-.35, 0, 0)),
    (A("q10", -.2), dict(side=0, dist=7.6, eye=2.5, look=2.2), V(.6, 0, .2)),
    (A("q11", -.2), dict(side=-8, dist=5.4, eye=2.3, look=2.75), C + V(.1, 0, 0)),
], fly=.75)
k2 = flight(CUT2, [
    (CUT2, dict(side=18, dist=12, eye=2.0, look=5.0, fov=52), V(0, 0, -10)),
    (CUT2 + 4, dict(side=8, dist=12.5, eye=3.4, look=8.4), V(0, 0, -15)),
    (seq.length + .3, dict(side=2, dist=8.6, eye=9.0, look=11.0, fov=48), V(0, 0, -20)),
], on=V(0, 0, -14))
S = ((0, 0, -1), 17)
LAMPS = [(x, 3.6, z + .8, 4.2, 1.2, .75, .4) for x, z in ((-9, -2), (9, -2), (9.5, -13), (-10.5, -14), (4.8, -6.0))] + [(-5.6, 3, -4.5, 5, 1.1, .75, .4), (6.8, 2.4, -3.8, 3, 1.2, .8, .4), (0, 11, -17, 6, 1.2, .8, .4), (0, 2.6, 3.0, 4, .5, .32, .2)]
scene = seq.scene([Shot("queue", 0, k0, light="moonlit", shadow=((0, 0, -7), 20), sd=.2), Shot("desk", CUT, k1, light="moonlit", shadow=S, sd=.2), Shot("tower", CUT2, k2, light="moonlit", shadow=((0, 0, -10), 20), sd=.2)],
                  world, animate, [cast.collector, cast.painter, cast.merchant, *cast.folk], LAMPS)
if __name__ == "__main__":
    print({x: round(A(x), 1) for x in [f"q{i}" for i in range(1, 13)]}, *[round(x, 2) for x in (CUT, OUT1, CUT2)], seq.length)
