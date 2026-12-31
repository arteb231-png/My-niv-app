"""The bell rings. The neighbours climb fifty steps. One debt down."""

from ridge import *  # noqa: F403
from homely import *  # noqa: F403
from stage import _bump
from seq_maya import plate
from seq_bakery import trayful

seq = Seq("midnight")
A, E, W = seq.at, seq.end_of, seq.word
TOWN, HOUSE, PORCH, CLEAR = A("z2", -.2), A("z3", -.45), A("z3c", -.45), A("z3e", -.45)
K0 = V(300, 0, 0)                                # the kitchen stands far to the side
BELL = V(-3.0, TOWNY + 19.4 * .72, 36)
OVER = W("z3", "clipboard", -.25)
GO = A("z5", -1.9)                               # he starts down the stair
WALK = dict(stride=.5, cadence=1.42)
AT = V(0, 0, -14.9)
TRACK = [(CLEAR - 1, "ledger_talk"), (E("z3e", .3), "ledger_read"), (E("z4", -.1), "ledger_shut"), (GO, "ledger_walk", WALK)]
PATH = path(cast.collector, TRACK, AT, 0)
CROWD = ((cast.painter, -1.3, 2.2), (cast.theo, .1, 1.5), (cast.iris, 1.45, 2.0), (cast.fan, -.6, 3.2), (cast.dale, .95, 3.3), (cast.merchant, -2.6, 3.0), (cast.folk[1], 2.6, 3.1), (cast.folk[4], -1.8, 4.4), (cast.folk[6], .2, 4.6), (cast.folk[2], 1.9, 4.5), (cast.folk[5], -3.6, 4.4), (cast.folk[3], 3.6, 4.3))
LATER = ((cast.sam, .0, -17.95, .3, "idle"), (cast.granny, -.95, -17.5, .3, "hips"), (cast.baker, 1.15, -17.45, .3, "big_wave"), (cast.maya, -2.05, -16.9, .3, "wave"), (cast.greg, 2.35, -15.6, 0, "wave"), (cast.iris, 3.2, -16.6, 0, "clap"), (cast.theo, -3.2, -16.4, 0, "big_wave"), (cast.dale, -2.7, -15.2, 0, "wave"), (cast.fan, 3.6, -15.0, 0, "big_wave"))


def world(m):
    hill(m, 0.0, lit=True)
    first, solids = len(m.v), len(m.solids)
    kitchen(m)  # built at the origin, then carried away as a whole
    for i in range(first, len(m.v)):
        m.v[i][:, :3] += K0
    del m.solids[solids:]


def animate(m, t):
    if HOUSE <= t < PORCH:
        return inside(m, t)
    night(m, t, snow=.35, wind=.06)
    leaf(m, 1.0)
    s = t - .5
    a = .62 * sin(2.6 * s) * ease(0, 1.4, s) * (1 - .6 * ease(9, 20, s))
    town_bell(Kit(m, BELL, 0, .72), a)
    if t < PORCH:
        confetti(m, t - .6, V(-1, TOWNY + 1, 33), area=11, height=17, n=300, pace=.9, seed=4)
        if TOWN <= t < 9.5:
            confetti(m, t + 1.5, V(5, TOWNY + 2, 52), area=10, height=17, n=320, pace=.9, seed=12)
        confetti(m, t - 1.0, V(0, 0, 5), area=5, height=8, n=240, pace=.6, seed=9)
    else:
        confetti(m, t - 10, V(0, TOP - 1.0, -14.5), area=6.5, height=7.5, n=330, pace=.55, seed=6)
    if t < PORCH:
        for i, (c, x, z) in enumerate(CROWD):  # they look up at the bell, the light on their faces
            u = .25 * i % 1.1
            act(m, t, c, [(-1, ("idle", "pray", "cross_arms", "shiver")[i % 4]), (1.2 + u, "gasp" if i % 3 == 0 else "idle"), (5.5 + u, ("pray", "idle", "hug" if False else "idle")[i % 3]), (10.5 + u, ("idle", "pray")[i % 2])], V(x, float(ground_y(x, z)), z), -.1 * x + .1, id=f"n{i}", hold=False,
                react=[beat(.5 + .1 * i, to=V(-2 + .3 * x, 9, 30), face="surprised"), beat(5.0 + u, to=V(.4 * x + 1, 7.5, 20), face="smile" if i % 2 else "neutral"), beat(10 + u, to=V(1.5, 5, 18), face="neutral" if i % 5 == 3 else "smile")])
        return
    if t < CLEAR:
        porch(m, t)
        return
    finale(m, t)


def inside(m, t):
    indoors(m, t, .5)
    k = Kit(m, K0)
    s = act(m, t, cast.sam, [(HOUSE - 1, "sit", dict(seat=.95))], K0 + SEAT_S, .75, hold=False, expression=seq.say(t, "sam"),
            react=[beat(HOUSE + .2, to=K0 + V(.6, 2.9, 1.2), face="surprised"), beat(E("z3", .1), to=K0 + V(-.2, 1.7, .6), face="surprised"), beat(A("z3a", -.2), to=K0 + V(.9, 3.0, 1.4), face="sad"), beat(A("z3b", .5), to=K0 + V(1.2, 2.9, 1.2), face="smile"), beat(E("z3b", -.4), to=K0 + V(.3, 1.8, 1.0), face="happy")])
    up = ease(OVER, OVER + .45, t)
    c0, c1 = K0 + SEAT_C, K0 + V(1.95, 0, -1.95)
    collector(m, t, [(HOUSE - 1, "sit", dict(seat=.95)), (OVER, "ledger_shut")], lerp(c0, c1, up), -.45, rise=.7 * _bump(t, OVER, OVER + .2, OVER + .22, OVER + .45), hold_book=t > OVER + .2,
              react=[beat(HOUSE + .3, to=K0 + V(.2, 2.9, 1.0), face="neutral"), beat(OVER, to=K0 + V(.6, 2.6, 1.6), face="surprised"), beat(OVER + 1.2, to=K0 + V(-.6, 2.4, 1.6), face="smile")])
    # Granny comes round the table with a plate
    u = ease(HOUSE - .3, HOUSE + 1.1, t)
    g = lerp(K0 + V(2.9, 0, -1.75), K0 + V(-.02, 0, -1.4), u)
    put = ease(E("z3", -.55), E("z3", .05), t)
    q = act(m, t, cast.granny, [(HOUSE - 2, "carry"), (E("z3", .1), "hips"), (A("z3b", -.2), "idle")], g, .1, hold=False, expression=seq.say(t, "granny"), rise=.06 * abs(sin(9 * t)) * (u < 1),
            react=[beat(HOUSE + .2, to=K0 + V(1.3, 2.4, 1.4), face="determined"), beat(E("z3", -.6), to=K0 + V(-.8, 2.1, 1.2), face="smile"), beat(A("z3b", .1), to=K0 + V(1.0, 2.8, 1.0), face="happy")])
    p = lerp((q.a + q.b) / 2 + q.R @ V(0, .06, .15), K0 + V(-.45, TOPY, .15), put)
    plate(Kit(m, p, .2, 1.1))
    steam(m, t, p + V(0, .35, 0), .6)
    P.cup(m, K0 + V(.05, TOPY, .42), .9, s=1.15, colour="#c9825a")
    # Walter and his rolls
    b0 = A("z3a", .1)
    if t > b0:
        u = ease(b0, b0 + 1.4, t)
        o = lerp(K0 + V(3.9, 0, -1.9), K0 + V(1.0, 0, -1.3), u)
        put = ease(E("z3b", -.9), E("z3b", -.3), t)
        r = act(m, t, cast.baker, [(0, "carry"), (E("z3b", -.2), "hips")], o, -.2, hold=False, expression=seq.say(t, "baker"), rise=.06 * abs(sin(8 * t)) * (u < 1),
                react=[beat(b0 + .3, to=K0 + V(-.6, 2.3, 1.2), face="smile")])
        w = lerp((r.a + r.b) / 2 + r.R @ V(0, .05, .2), K0 + V(.72, TOPY, -.2), put)
        trayful(Kit(m, w, .1, .62), 1)
        steam(m, t, w + V(0, .4, 0), .5, 3)
    # the last ones look in at the side
    if t > E("z3a", -.2):
        u = ease(E("z3a", -.2), E("z3a", 1.0), t)
        act(m, t, cast.maya, [(0, "wave"), (E("z3a", 2.2), "idle")], lerp(K0 + V(-3.6, 0, -1.2), K0 + V(-2.35, 0, -1.45), u), .5, hold=False, rise=.06 * abs(sin(8 * t)) * (u < 1), react=[beat(E("z3a", .1), to=K0 + V(0, 2.4, 2), face="smile")])


GT = [(A("z3d", -1.0), "trudge"), (W("z3d", "fifty", .1), "slump"), (W("z3d", "leg", -.2), "point"), (E("z3d", .1), "slump")]
GO0 = V(.15, 0, -13.4) - path(cast.greg, GT, V(0, 0, 0), pi)(99)
GP = path(cast.greg, GT, GO0, pi)


def porch(m, t):
    o = HOME_ + V(-1.45, .3, 1.35)
    r = act(m, t, cast.maya, [(PORCH - 1, "call"), (E("z3c", .2), "idle")], o, .45, hold=False, expression=seq.say(t, "maya"), grips=("open", None),
            react=[beat(PORCH + .2, to=HOME_ + V(1.0, 3.0, 9), face="smile"), beat(W("z3c", "no", -.1), to=HOME_ + V(-.4, 3.2, 9), face="happy"), beat(W("z3c", "just", -.1), to=HOME_ + V(.6, 2.0, 7), face="cry" if False else "smile"), beat(A("z3d", -.1), to=V(0, TOP + 1.2, -12), face="surprised")])
    P.phone(m, r.b, r.yaw - .5, s=1.0)
    # through the open door: the table is full
    # Greg on the last steps, hands on knees
    s = A("z3d", -.3)
    bent = ease(W("z3d", "fifty", .1), W("z3d", "fifty", .5), t)
    act(m, t, cast.greg, GT, GO0, pi, hold=False, rise=level(GP(t)[2] - .1), expression=seq.say(t, "greg"), nod=.3 * bent * (1 - ease(W("z3d", "does", -.1), W("z3d", "does", .3), t)),
        react=[beat(s + .4, to=V(-1.0, TOP + 1.5, -17), face="fear"), beat(W("z3d", "does", -.1), to=V(-1.3, TOP + 3.0, -17), face="scared"), beat(E("z3d", .1), to=V(-1.3, TOP + 3.0, -17), face="smile")])


def finale(m, t):
    wave_ = GO + .8
    for i, (c, x, z, y, move_) in enumerate(LATER):
        first = ("idle", "cross_arms", "hips", "idle", "slump", "pray", "idle", "shiver", "clap")[i]
        act(m, t, c, [(CLEAR - 1, first), (A("z4", 1.5 + .3 * i), "idle"), (wave_ + .22 * i, move_), (wave_ + 3.6 + .2 * i, "wave" if i % 2 else "big_wave")], V(x, TOP + y, z), -.14 * x, id=f"f{i}", hold=False,
            react=[beat(CLEAR + .2, to=AT + V(.2 * x, TOP + 2.6, 2.5), face="smile" if i % 3 else "neutral"), beat(A("z4", .8 + .2 * i), to=V(.3 * x, TOP + 6, -4), face="smile" if i % 2 else "surprised"), beat(wave_ + .1 * i, to=V(0, TOP + 2, -9), face="happy" if i not in (0, 3) else "smile")])
    P.cup(m, HOME_ + V(-.28, 1.42, .95), .4, s=.8, colour="#c9825a") if False else None
    p = PATH(t)
    clear = W("z4", "debt", 0)
    r = collector(m, t, TRACK, AT, 0, rise=level(p[2] - .1), face=seq.say(t, "collector"),
                  react=[beat(CLEAR + .1, to=AT + V(-.3, TOP + 2.4, 5), face="neutral"), beat(E("z3e", .4), to=AT + V(.1, TOP + 1.5, 1.6), face="neutral"), beat(clear + .5, to=AT + V(.4, TOP + 4.6, 5), face="surprised"), beat(E("z4", .2), to=AT + V(.4, TOP + 2.9, 6), face="smile"), beat(A("z5", -.2), to=V(.3, TOP + 2.0, -2), face="smug"), beat(E("z5", .2), to=V(0, 3.0, 4), face="smile")])
    b = (r.a + r.b) / 2 + V(0, .2, .12)
    if clear - .2 < t < clear + 3.2:  # the red line leaves the book and turns to light
        s = t - clear + .2
        g = np.random.default_rng(2)
        k = Kit(m, b)
        for i in range(34):
            q = g.random(5)
            u = s - 1.1 * q[0]
            if u > 0:
                f = max(0, 1 - u / 2.0)
                k.ball((q[1] - .5) * .9 + .3 * sin(2 * u + 9 * q[2]) * u, .1 + 1.15 * u * (.6 + .5 * q[3]), .1 + .5 * q[4] * u, .055 * f ** .6 + .001, "#ff5a4a" if u < .45 else "#ffd98a", GLOW, n=9, rows=7)
        FX["sparkles"](m, b + V(0, .5, .2), s - .3, s=.8, r=.9)


H = HOME_ * V(1, 0, 1)
k0 = [(0.0, V(-1.0, 5.2, 45.6), V(-2.45, 4.25, 36), 46, 0.0), (2.2, V(-1.1, 5.0, 44.4), V(-2.45, 4.35, 36), 46, 0.0), (TOWN + .1, V(-1.2, 5.0, 43.6), V(-2.45, 4.35, 36), 46, 0.0)]
k0b = [(TOWN - .2, V(11.5, 5.2, 70), V(.5, -2.6, 38), 50, 0.0), (6.4, V(8.5, 3.2, 60), V(.2, -1.6, 32), 50, 0.0), (8.6, V(4.2, 3.6, 35), V(.4, .6, 10), 50, 0.0), (10.6, V(1.0, 2.8, 12.2), V(0, 2.3, 2.6), 50, 0.0), (HOUSE + .1, V(-.5, 2.6, 8.4), V(0, 2.45, 2.2), 50, 0.0)]
k1 = plans(HOUSE, [
    (HOUSE, dict(side=6, dist=8.0, eye=3.0, look=2.35, fov=50), K0 + V(.35, 0, -.2)),
    (OVER + .1, dict(side=-6, dist=6.4, eye=2.9, look=2.35), K0 + V(.75, 0, -.2)),
    (A("z3a", -.25), dict(side=14, dist=4.8, eye=2.6, look=2.3), K0 + V(-.9, 0, -.2)),
    (A("z3b", -.25), dict(side=-4, dist=7.0, eye=3.0, look=2.45), K0 + V(.25, 0, -.4)),
], fly=.8)
k2 = plans(PORCH, [
    (PORCH, dict(side=22, dist=5.6, eye=TOP + 2.8, look=TOP + 2.6, fov=50), H + V(-1.2, 0, 1.3)),
    (W("z3c", "just", -.2), dict(side=14, dist=4.6, eye=TOP + 2.7, look=TOP + 2.65), H + V(-1.3, 0, 1.3)),
], fly=1.0)
GREG = A("z3d", -.35)
k2b = plans(GREG, [
    (GREG, dict(side=196, dist=5.2, eye=TOP + 3.3, look=TOP + 1.2, fov=50), V(.1, 0, -11.9)),
    (W("z3d", "fifty", -.1), dict(side=190, dist=4.4, eye=TOP + 2.7, look=TOP + 1.75), V(.1, 0, -13.2)),
], fly=1.6)
k3 = plans(CLEAR, [
    (CLEAR, dict(side=-10, dist=5.0, eye=TOP + 2.5, look=TOP + 2.35, fov=48), AT),
    (A("z4", .3), dict(side=8, dist=6.6, eye=TOP + 2.3, look=TOP + 2.9, fov=52), AT + V(0, 0, -.3)),
    (W("z4", "first", -.2), dict(side=-12, dist=5.4, eye=TOP + 2.6, look=TOP + 2.55, fov=50), AT),
    (GO - .3, dict(side=0, dist=8.6, eye=TOP + 1.6, look=TOP + 2.2, fov=52), AT + V(0, 0, 1.0)),
], fly=2.0)
k3 = [k for k in k3 if k[0] < GO]
last = k3[-1]
for tt in np.arange(GO + .4, seq.length + .5, .4):   # walks backwards before him, then lets him pass and rises to the house
    p = PATH(tt)
    u = ease(E("z5", .1), seq.length + .2, tt)
    y = level(p[2])
    near = lerp(p[2] + 6.2, p[2] + 9.6, u)
    k3.append((float(tt), V(.5 + .5 * u, y + 2.3 + 1.9 * u, near), V(.05, y + 2.35 + 1.1 * u, p[2] - 1.5 * u), 50 + 2 * u, 0.0))
LAMPS = RIDGE_LAMPS + [(0, TOP + 2.2, HOME_[2] + .9, 3.2, 1.0, .68, .34), (300, 3.5, .5, 4.2, .75, .5, .27)]
scene = seq.scene([Shot("bell", 0, k0, light="moonlit", shadow=((0, 0, 4), 12), sd=.2), Shot("roofs", TOWN, k0b, light="moonlit", shadow=((0, 0, 4), 12), sd=.2), Shot("kitchen", HOUSE, k1, light="indoor", shadow=((300, 0, -.3), 9), sd=.15), Shot("mom", PORCH, k2, light="moonlit", shadow=((0, TOP, -17), 9), sd=.15), Shot("legday", GREG, k2b, light="moonlit", shadow=((0, TOP - 1, -13), 9), sd=.15), Shot("clear", CLEAR, k3, light="moonlit", shadow=((0, TOP - 1, -13.5), 12), sd=.2)],
                  world, animate, [cast.collector, cast.sam, cast.granny, cast.baker, cast.maya, cast.greg, cast.dale, cast.iris, cast.theo, cast.fan, cast.painter, cast.merchant, *cast.folk], LAMPS)
if __name__ == "__main__":
    print(*[round(x, 2) for x in (TOWN, HOUSE, OVER, PORCH, GREG, CLEAR, GO)], GP(GREG), GP(CLEAR), PATH(GO), PATH(seq.length), seq.length)
