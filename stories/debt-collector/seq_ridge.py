"""Forty seconds. The stairs, the neighbours below, two knocks."""

from ridge import *  # noqa: F403

seq = Seq("ridge")
A, E, W = seq.at, seq.end_of, seq.word
UP, TALK, KNOCK = A("r2", -.25), A("r3", -.25), A("r8", -.9)
WALK = dict(stride=.5, cadence=1.42)
SLOW = dict(stride=.42, cadence=1.4)
SA = path(cast.collector, [(0, "ledger_walk", WALK)], V(0, 0, 1.6), pi)            # climbs away from us
SB = path(cast.collector, [(UP - 1, "ledger_walk", SLOW)], V(0, 0, -2.6), pi)      # the same climb, seen from above
CROWD = ((cast.greg, -1.0, 1.55), (cast.maya, .35, 1.9), (cast.baker, 1.75, 1.35), (cast.granny, -.25, 3.0), (cast.dale, 2.7, 2.6), (cast.fan, -2.4, 2.4), (cast.theo, 1.3, 3.5), (cast.iris, -1.75, 3.7), (cast.folk[1], 3.3, 4.2), (cast.folk[4], -3.3, 4.0), (cast.painter, .5, 4.6), (cast.merchant, -.95, 5.0))
FACE = {"greg": A("r3"), "maya": A("r4"), "baker": A("r5"), "granny": A("r7")}


def world(m):
    hill(m, .66)


def crowd(m, t, up):
    """They stand at the foot of the stair and look up at the porch light."""
    for i, (s, x, z) in enumerate(CROWD):
        base = pi + (.25 * x) * .3
        name = s.name
        tr = [(-1, ("cross_arms", "idle", "pray", "hips", "idle", "shiver")[i % 6]), (6 + i * .4, ("idle", "shiver", "idle", "pray")[i % 4]), (UP + 3 + .5 * i, ("pray", "cross_arms", "shiver", "idle")[i % 4])]
        react = [beat(.6 + .15 * i, to=V(0, 8, -16))]
        if name == "greg":
            tr += [(A("r3", -.1), "whisper", dict(flip=True)), (E("r3", .1), "idle"), (A("r6", -.1), "talk"), (W("r6", "january"), "scratch_head"), (E("r6"), "slump")]
            react += [beat(A("r3", -.2), to=V(.35, 2.4, 1.0), face="surprised"), beat(A("r4", .5), to=V(.35, 2.4, 1.0), face="neutral"), beat(A("r6", -.2), to=V(0, 2.6, -3), face="neutral"), beat(W("r6", "both", -.1), to=V(-.5, 1.0, -2), face="sad"), beat(A("r7", .3), to=V(-.25, 2.0, 3), face="sad")]
        elif name == "maya":
            tr += [(A("r4", -.1), "talk"), (E("r4", .1), "slump")]
            react += [beat(A("r3", .5), to=V(-1.0, 2.4, 1.0), face="neutral"), beat(A("r4", .4), to=V(.5, 1.2, -2), face="sad"), beat(A("r7", .4), to=V(-.25, 2.0, 3), face="sad")]
        elif name == "baker":
            tr += [(A("r5", -.1), "talk"), (E("r5", .1), "slump")]
            react += [beat(A("r4", .6), to=V(.35, 2.4, 1.2), face="surprised"), beat(A("r5", .6), to=V(1.4, 1.2, -2), face="sad"), beat(A("r7", .5), to=V(-.25, 2.0, 3), face="sad")]
        elif name == "granny":
            tr += [(A("r7", -.2), "hips"), (E("r7", .3), "idle")]
            react += [beat(A("r7", -.3), to=V(-.4, 2.6, -2), face="squint"), beat(E("r7", .2), to=V(0, 7, -16), face="sad")]
        else:
            react += [beat(A("r7", .4 + .1 * i), to=V(.3 * x, 1.0, -2), face="sad")]
        # for the talk they turn their backs to nobody: the camera stands on the stair
        act(m, t, s, tr, V(x, float(ground_y(x, z)), z), base, id=f"c{i}", hold=False, expression=seq.say(t, name) if name in FACE else None, react=react)


def animate(m, t):
    night(m, t, snow=.7, wind=.1)
    a = 0.0
    if t < UP:
        p = SA(t)
        collector(m, t, [(0, "ledger_walk", WALK)], V(0, 0, 1.6), pi, rise=level(p[2] - .15))
        crowd(m, t, True)
    elif t < TALK:
        p = SB(t)
        collector(m, t, [(UP - 1, "ledger_walk", SLOW)], V(0, 0, -2.6), pi, rise=level(p[2] - .15))
        crowd(m, t, True)
    else:
        k1, k2 = W("r8", "once", -.35), A("r9", -.35)
        tr = [(TALK - 1, "ledger_shut"), (k1, "knock"), (k1 + .55, "ledger_shut"), (k2, "knock"), (k2 + .55, "ledger_shut")]
        r = collector(m, t, tr, HOME_ + V(-.15, .3, 1.25), pi, react=[beat(KNOCK + .4, to=HOME_ + V(0, 2.4, .1)), beat(k2 + .9, to=HOME_ + V(-.6, 1.6, .1), face="sad")])
        for q in (k1, k2):
            FX["hit"](m, HOME_ + V(.1, 2.35, .25), t - q - .3, s=.45, colour="#fff3d0")
        if t < KNOCK:
            crowd(m, t, False)
        a = .05 * ease(E("r9", .35), E("r9", .85), t)
    leaf(m, a)


k0 = flight(0, [
    (0.0, dict(side=-14, dist=15.5, eye=2.2, look=4.6, fov=54), V(0, 0, -1.5)),
    (4.5, dict(side=-6, dist=13.0, eye=3.0, look=5.6), V(0, 0, -4)),
    (UP + .2, dict(side=4, dist=10.5, eye=5.2, look=6.8), V(0, 0, -9)),
], on=V(0, 0, -6))
k1 = flight(UP, [
    (UP, dict(side=170, dist=8.1, eye=9.6, look=3.0, fov=52), V(0, 0, -7.0)),
    (UP + 5, dict(side=178, dist=7.3, eye=9.4, look=4.0), V(0, 0, -8.0)),
    (TALK + .2, dict(side=185, dist=5.6, eye=7.9, look=6.4), V(0, 0, -10.0)),
], on=V(0, 0, 0))
k2 = plans(TALK, [
    (TALK, dict(side=187, dist=5.6, eye=2.7, look=2.3, fov=48), V(-.35, 0, 1.8)),
    (A("r5", -.15), dict(side=174, dist=5.0, eye=2.7, look=2.3), V(1.35, 0, 1.7)),
    (A("r6", -.1), dict(side=188, dist=4.8, eye=2.7, look=2.3), V(-.95, 0, 1.7)),
    (A("r7", -.15), dict(side=179, dist=6.2, eye=2.9, look=2.1), V(-.25, 0, 2.4)),
], fly=.7)
P0 = HOME_ * V(1, 0, 1)
k3 = plans(KNOCK, [
    (KNOCK, dict(side=-30, dist=6.6, eye=TOP + 2.5, look=TOP + 2.7, fov=50), P0 + V(.1, 0, 1.0)),
    (A("r9", -.5), dict(side=-38, dist=4.8, eye=TOP + 2.7, look=TOP + 2.75), P0 + V(0, 0, .9)),
], fly=.9)
S0 = ("follow", 22)
scene = seq.scene([Shot("stairs", 0, k0, light="moonlit", shadow=((0, 2, -6), 18), sd=.2), Shot("below", UP, k1, light="moonlit", shadow=((0, 2, -4), 16), sd=.2), Shot("talk", TALK, k2, light="moonlit", shadow=((0, 0, 2), 9), sd=.2), Shot("knock", KNOCK, k3, light="moonlit", shadow=((0, TOP, -17), 9), sd=.2)],
                  world, animate, [cast.collector, *[c[0] for c in CROWD]], RIDGE_LAMPS)
if __name__ == "__main__":
    print(SA(0), SA(UP), SB(UP), SB(TALK), KNOCK, seq.length)
