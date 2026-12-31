"""Door two: a snowy porch, an airport suitcase, a dancing turkey, and Granny's griddle next door."""

from rooms import *  # noqa: F403
from stage import _bump

seq = Seq("maya")
A, E, W = seq.at, seq.end_of, seq.word
M, MY = V(-.1, 0, 3.3), .45
C, CY = V(1.85, 0, 2.95), -.5
G, GY = V(4.55, 0, 2.55), -.3
FAR = V(60, 0, 0)  # Mom's kitchen table
PLATES, BACK = A("m5", -.1), A("m6", -.35)
HIT = W("m7", "stamps", .15)
WHEELS = W("m7", "wheels", -.1)
PAN = W("m7", "granny", -.35)
STEP = W("m11", "half", -.1)
PLATE = W("m12", "eat", -.25)


def turkey(k, t):
    """The really good GIF."""
    j = abs(sin(2 * pi * 1.1 * t))
    k = k.sub(.12 * sin(2 * pi * .55 * t), .16 * j, 0, R=roll(.16 * sin(2 * pi * .55 * t)))
    for i in range(9):
        a = -1.25 + 2.5 * i / 8 + .06 * sin(7 * t + i)
        q = k.sub(0, .5, -.12, R=roll(-a))
        q.soft(0, .5, 0, .24, .62, .06, ("#b5533a", "#e0a92e", "#7a4a2c")[i % 3], CLOTH, e=.8, n=15, rows=9)
        q.soft(0, .72, .02, .15, .16, .05, "#f4ead2", CLOTH, e=.8, n=11, rows=7)
    k.ball(0, .42, 0, (.34, .36, .3), "#8a5a34", n=25, rows=17)
    k.ball(0, .38, .16, (.22, .26, .18), "#b98350", n=19, rows=13)
    k.path([(0, .62, .1), (0, .85, .16), (0, .98, .18)], [.1, .075, .08], "#c96a4a", bend=True)
    k.ball(0, 1.04, .2, .13, "#d57a56", n=19, rows=13)
    k.turn(0, 1.02, .3, [.055, .001], [0, .16], "#e8b23a", R=tilt(pi / 2), n=9)
    k.path([(.02, 1.0, .32), (.05, .9, .35), (.03, .8, .33)], [.03, .04, .02], "#c8322c", bend=True)
    for s in (-1, 1):
        k.ball(.05 * s, 1.09, .3, .03, "#201820", SHINY, n=9, rows=7)
        w = 1.2 * sin(2 * pi * 1.1 * t + s)
        k.soft(.36 * s, .5 + .1 * w * s, .05, .16, .42, .26, "#7a4a2c", CLOTH, R=roll(s * (.5 + .3 * w)), e=.8, n=13, rows=9)
        k.rod((.12 * s, .15, 0), (.14 * s, -.12 - .1 * j, .06), .03, "#e8b23a", n=7)
        k.box(.14 * s, -.12 - .1 * j, .11, .12, .03, .2, "#e8b23a")
    k.turn(0, 1.13, .18, [.13, .1, .05, .001], [0, .1, .24, .34], "#c8322c", CLOTH, R=roll(.2), n=15)
    k.turn(0, 1.12, .18, [.12, .15, .14, .1], [0, .02, .07, .08], "#f6f0e6", CLOTH, R=roll(.2), n=15)
    k.ball(-.08, 1.46, .18, .05, "#f6f0e6", CLOTH, n=11, rows=8)


def gif(m, o, t, up):
    """A message card that hangs over the phone."""
    if up <= .01:
        return
    k = Kit(m, o, .1 + .04 * sin(1.3 * t), up, R=rot(.1) @ roll(.03 * sin(1.1 * t)))
    k.soft(0, 0, -.06, 2.24, 2.5, .12, "#211712", CLOTH, e=.22, n=41, rows=17)
    k.soft(0, 0, 0, 2.12, 2.38, .12, "#fbf6ea", CLOTH, e=.22, n=41, rows=17)
    k.box(0, .16, .05, 1.88, 1.72, .04, "#6fc3b8", CEILING)
    for i in range(9):
        a = 2 * pi * i / 9 + .5 * t
        k.box(.62 * cos(a), .2 + .6 * sin(a), .075, .3, .05, .01, "#a5e0d6", R=roll(a))
    k.label(0, -.92, .07, 1.8, .34, "THINKING OF YOU", "#fbf6ea")
    k.box(.74, .9, .085, .3, .2, .02, "#26222e")
    k.label(.74, .9, .1, .28, .17, "GIF", "#26222e")
    turkey(k.sub(0, -.42, .3, s=.86), t)


def roller(k, wheels=True):
    """A cabin suitcase with a tall handle and stickers."""
    y = .2 if wheels else .02
    P.suitcase(k.m, k.at(0, y + .96, 0), k_yaw(k), colour="#58908a", s=1.0)
    for s in (-1, 1):
        k.rod((.24 * s, y + .8, -.15), (.24 * s, y + 1.62, -.15), .025, "#c9ccd6", SHINY)
        if wheels:
            for z in (-.14, .14):
                k.can(.45 * s, .1, z, .1, .07, "#26222e", SHINY, R=tilt(pi / 2), n=17)
                k.can(.45 * s, .1, z + .005, .05, .08, "#c9ccd6", SHINY, R=tilt(pi / 2), n=11)
    k.rod((-.27, y + 1.62, -.15), (.27, y + 1.62, -.15), .045, "#26222e", SHINY)
    k.box(.34, y + .5, .24, .34, .22, .02, "#f3ead8", R=roll(.12))
    k.label(.34, y + .5, .255, .3, .16, "JFK", "#f3ead8", R=roll(.12))


def k_yaw(k):
    return float(np.arctan2(k.R[0, 2], k.R[2, 2]))


def griddle(k):
    k.box(0, 1.22, 0, 2.3, .2, .95, "#3a3744", SHINY)
    k.box(0, 1.34, 0, 2.2, .05, .86, "#26222e", SHINY)
    k.box(0, .75, .4, 2.2, .8, .08, "#b8412f")
    k.label(0, .8, .45, 2.0, .42, "GRANNY'S", "#b8412f")
    k.label(0, .53, .45, 2.0, .22, "BREAKFAST  24 / 7", "#b8412f")
    for s in (-1, 1):
        for z in (-1, 1):
            k.rod((1.05 * s, 0, .38 * z), (1.05 * s, 1.2, .38 * z), .05, "#3a3744")
        k.can(.55 * s, 1.1, .47, .07, .05, "#e8b23a", SHINY, R=tilt(pi / 2), n=13)
    for i in range(5):
        x, z = -.85 + .38 * i, (.18, -.2)[i % 2]
        k.turn(x, 1.365, z, [.001, .15, .17, .15, .001], [0, 0, .02, .045, .05], ("#e0a552", "#c9823a")[i % 2], CLOTH, n=21)
    for i in range(5):
        k.turn(.92, 1.365 + .055 * i, .1, [.001, .17, .19, .17, .001], [0, 0, .02, .05, .055], ("#e0a552", "#d18f42")[i % 2], CLOTH, n=21)
    k.box(.92, 1.67, .1, .13, .06, .13, "#f7dc7a", SHINY, R=rot(.3))
    k.solid(0, 0, 2.3, .95, 1.3, name="griddle")


def plate(k, food=True):
    k.turn(0, 0, 0, [.001, .24, .34, .36, .2, .001], [0, 0, .035, .05, .02, .02], "#f4eee2", SHINY, n=29)
    k.turn(0, .018, 0, [.29, .3, .3, .29], [.026, .032, .036, .034], "#5f8fb5", n=29)
    if food:
        for i in range(3):
            k.turn(.01 * i, .03 + .05 * i, 0, [.001, .17, .19, .17, .001], [0, 0, .02, .045, .05], ("#e0a552", "#c9823a")[i % 2], CLOTH, n=19)
        k.box(0, .2, 0, .1, .05, .1, "#f7dc7a", SHINY)


def mothers_kitchen(m):
    k = Kit(m, FAR)
    interior(k, 9, 7, 5.2, "#c98f5a", panel="#e6d3b0", holes=[(.2, 2.0, 2.3, 2.2)])
    q = k.sub(.2, 0, -3.5)
    pane(k, .2, 3.1, 2.3, 2.2, -3.5, curtain="#b5533a")
    q.box(0, 3.5, -3, 12, 9, .1, NAVY, CEILING)
    for i in range(3):
        q.box(-1.6 + 1.6 * i, 2.2, -2.6, 1.2, 2.2, .2, "#3b4a78")
        q.box(-1.6 + 1.6 * i, 2.4, -2.48, .4, .5, .05, "#ffcf7a", GLOW)
    P.table(m, k.at(0, 0, 0), w=3.2, d=1.5, h=1.6, cloth="#e9dcc0")
    P.chair(m, k.at(1.0, 0, -1.25), 0, s=.95)
    P.chair(m, k.at(-1.0, 0, -1.25), 0, s=.95)
    for x, f in ((-.9, True), (.95, True)):
        plate(Kit(m, k.at(x, 1.64, .1), 0, 1.15))
        k.rod((x - .52, 1.66, -.1), (x - .52, 1.66, .35), .014, "#c9ccd6", SHINY)
        k.rod((x + .52, 1.66, -.1), (x + .52, 1.66, .35), .014, "#c9ccd6", SHINY)
    P.cup(m, k.at(.35, 1.64, -.35), s=.75, colour="#5f8fb5")
    P.picture(m, k.at(-2.6, 3.4, -3.42), s=1.0, colour="#e0b13c")
    P.christmas_tree(m, k.at(3.3, 0, -2.3), h=4.0, s=.85)
    P.ceiling_lamp(m, k.at(0, 5.2, 0), colour="#b5533a", drop=1.3)
    k.box(1.0, 1.95, -1.42, .5, .3, .03, "#f3ead8")
    k.label(1.0, 1.95, -1.4, .46, .24, "MAYA", "#f3ead8")
    c = k.sub(1.02, 1.62, .55)
    c.box(0, .11, 0, .5, .2, .02, "#fbf3dd", R=tilt(-.25))
    c.label(0, .11, .014, .44, .17, "MAYA", "#fbf3dd", R=tilt(-.25))


def world(m):
    k = Kit(m, V(0, 0, 0))
    places.ground(m, "cobble", 60, 40, V(0, 0, 4))
    house(m, V(0, 0, 0), 0, w=6.6, floors=2, seed=1, number=2, colour="#5f7f93", door="#d49a2c")
    house(m, V(6.8, 0, 0), 0, w=6.4, floors=2, seed=6, number=4, colour="#a8574a", door="#2f6b62", gable=False)
    house(m, V(-6.8, 0, 0), 0, w=6.6, floors=3, seed=4, colour="#c9825a")
    house(m, V(13.4, 0, 0), 0, w=6.4, floors=3, seed=3, fine=False)
    k.box(3, .04, 2.6, 44, .09, 3.6, "#aeb4c4", PLASTER_)
    drift(k, -1.8, 4.6, 3.5, .9, .5, 4)
    drift(k, 6.6, 4.7, 3.2, .9, .45, 5)
    drift(k, -5.6, 1.0, 3.0, .9, .6, 6)
    lamp(m, V(-2.75, 0, 4.0), 0)
    P.christmas_tree(m, V(-2.6, .05, 1.6), h=3.4, s=.8)
    griddle(k.sub(G[0] + .15, .08, G[2] + 1.0, s=.92))
    k.box(G[0], .28, G[2], 1.3, .42, 1.0, "#8a5a34", WOODEN)
    k.box(G[0], .28, G[2] + .51, 1.1, .26, .02, "#a5713f", WOODEN)
    P.sack(m, V(6.6, .08, 2.2), .3, s=.7, text="FLOUR", colour="#e9dcc0")
    P.crate(m, V(6.4, .08, 3.2), .3, s=.7, kind="apple")
    lights(k, (1.6, 5.2, 1.4), (8.4, 5.4, 2.6), .55, 18)
    footprints(k, [(-4.5, 6.4), (-1.4, 5.0), (-.3, 3.6)])
    mothers_kitchen(m)


def animate(m, t):
    far = PLATES <= t < BACK
    if far:
        indoors(m, t, .5)
        m.uniforms.update(white=0.0)
        k = Kit(m, FAR)
        act(m, t, cast.mom, [(PLATES - 2, "sit", dict(seat=.95)), (PLATES + .9, "sit", dict(seat=.95))], k.at(-1.0, 0, -1.0), 0, id="mom", expression="sad", react=[beat(PLATES + .45, to=FAR + V(1.6, 2.0, 0)), beat(PLATES + 1.9, to=FAR + V(.0, 1.6, 1.2), face="sad")])
        for x in (-.9, .95):
            steam(m, t, k.at(x, 1.9, .1), .5, x)
        P.candle(m, k.at(0, 1.64, .25), t=t, s=1.2)
        return
    night(m, t, snow=.55, roofs=[(V(3.9, 0, .1), V(6.6, 4.4, 1.7)), (V(.3, 0, .1), V(2.6, 4.4, 1.7))])
    s = t - WHEELS
    # Maya
    card = ease(W("m1", "thinking", -.2), W("m1", "thinking", .15), t) * (1 - ease(A("m3", .5), A("m3", .8), t))
    pl = t > PLATE + .7
    phone_again = A("m13", .9)
    track = [(0, "text"), (A("m2", -.1), "talk"), (W("m2", "dancing", -.1), "groove"), (A("m3", .3), "scratch_head"), (A("m4", -.1), "argue"), (E("m4", .1), "hips"), (BACK, "idle"), (HIT + .3, "gasp"), (WHEELS + .3, "panic"), (WHEELS + 1.6, "idle"),
             (A("m8", .3), "look_around"), (A("m9", .6), "cross_arms"), (A("m11", .5), "idle"), (PLATE + .5, "eat"), (A("m13"), "eat"), (phone_again, "call")]
    r = act(m, t, cast.maya, track, M, MY + .25 * ease(PAN, PAN + .5, t), hold=False, expression=seq.say(t, "maya"),
            react=[beat(A("m2", -.6), to=C + V(0, 3, 3), face="smile"), beat(A("m3", .4), to=C + V(0, 3, 3), face="surprised"), beat(A("m4", -.1), to=C + V(0, 3, 3), face="smug"), beat(BACK + .2, to=V(.6, .6, 6), face="sad"),
                   beat(HIT - .1, to=C + V(0, 2.4, 2), face="surprised"), beat(WHEELS + .1, to=M + V(-1.1, .3, 1.5), face="shock"), beat(PAN + .2, to=G + V(0, 2.6, 3), face="surprised"), beat(A("m12", -.1), to=G + V(-.5, 2.6, 2.5), face="surprised"),
                   beat(A("m13", -.2), to=G + V(-.5, 2.6, 2.5), face="happy"), beat(phone_again + .1, to=V(1.5, 3.4, 8), face="happy")])
    if t < A("m2", .0) + 2.0 and t < BACK or t > phone_again + .15:
        P.phone(m, r.b, r.yaw + (pi if t < phone_again else -.5) , s=1.0, text=None)
    if t > PLATE + .2 and not pl or pl and t < phone_again + 2:
        u = ease(PLATE + .2, PLATE + .7, t)
        plate(Kit(m, lerp(G + V(-.3, 2.1, .9), r.a + V(.02, .02, .1), u) + V(0, .5 * sin(pi * u), 0)))
    gif(m, V(.05, 4.75, 2.7), t, card)
    # the suitcase: with wheels, then without
    drop = max(0, s)
    q = M + V(-1.1, .08, .35)
    if s < 0:
        roller(Kit(m, q, .3))
    else:
        lean_ = .16 * (1 - np.exp(-5 * drop)) + .1 * sin(16 * drop) * np.exp(-4 * drop)
        roller(Kit(m, q + V(0, .2 * (1 - ease(0, .16, drop)), 0), .3, R=rot(.3) @ roll(lean_)), False)
        FX["dust"](m, q + V(0, .1, .3), drop - .12, s=.95, colour="#e9eff9")
        u = min(1, drop / .75)
        for i in range(4):
            p = lerp(q + V(.3 * (i % 2) - .15, .1, .2), C + V(-.65, 1.9, .9), min(1, max(0, u * 1.25 - .07 * i))) + V(0, 1.4 * sin(pi * min(1, max(0, u * 1.25 - .07 * i))), 0)
            if u < 1:
                kk = Kit(m, p, 0, R=tilt(pi / 2 + 14 * drop) @ roll(i))
                kk.can(0, 0, 0, .11, .08, "#26222e", SHINY, n=17)
                kk.can(0, 0, 0, .055, .09, "#c9ccd6", SHINY, n=11)
    # the Collector
    tr = [(-2, "ledger_shut"), (A("m2", .6), "ledger_read"), (A("m3", -.1), "ledger_talk"), (E("m3", .2), "ledger_read"), (BACK, "ledger_read"), (HIT - .55, "ledger_stamp"), (HIT + .9, "ledger_talk"), (PAN + .2, "ledger_shut"), (A("m9", -.1), "ledger_talk"), (E("m9", .1), "ledger_shut"),
          (STEP, "walk_back", dict(stride=.42, cadence=1.7)), (STEP + 1.0, "ledger_shut"), (A("m14", -.3), "ledger_walk", dict(stride=.8, cadence=1.9))]
    turn_ = CY + 1.35 * ease(PAN + .1, PAN + .7, t) - .55 * ease(A("m12", -.2), A("m12", .4), t) - .1 * ease(A("m14", -.4), A("m14", .1), t)
    c = collector(m, t, tr, C, turn_, face=seq.say(t, "collector"),
                  react=[beat(A("m2", 1.2), to=lambda u: V(.05, 4.2, 5), face="squint"), beat(A("m3", -.2), to=M + V(0, 2.8, 2.5), face="neutral"), beat(BACK, to=M + V(0, 2.7, 3), face="neutral"), beat(PAN, to=G + V(0, 2.7, 2.5), face="surprised"),
                         beat(A("m10", .5), to=G + V(0, 2.5, 2), face="surprised"), beat(STEP - .4, to=lambda u: G + V(-.2, 2.4, 1.2), face="scared"), beat(A("m13", .2), to=M + V(0, 2.8, 2.5), face="smug")])
    if t > HIT:
        FX["ring"](m, c.b, t - HIT) if "ring" in FX else None
    # Granny
    swing = _bump(t, STEP - .5, STEP - .25, STEP + .5, STEP + .9)
    g = act(m, t, cast.granny, [(-1, "cook"), (A("m8", -.2), "hips"), (W("m8", "half"), "talk"), (A("m10", -.1), "shrug"), (E("m10", .2), "cook"), (STEP - .6, "point"), (STEP + .7, "hips"), (PLATE - .1, "give"), (W("m12", "then"), "point_up"), (E("m12", .3), "hips")], G, GY, hold=False, rise=.42,
            expression=seq.say(t, "granny"), react=[beat(PAN - .1, to=C + V(0, 2.8, 2.5), face="squint"), beat(A("m10", -.1), to=C + V(0, 2.8, 2.5), face="smug"), beat(STEP - .5, to=C + V(0, 2.6, 2.5), face="squint"), beat(A("m12", -.2), to=M + V(0, 2.5, 3), face="neutral"), beat(A("m13", .4), to=M + V(0, 2.5, 3), face="happy")])
    if not PLATE - .1 < t < PLATE + .8:
        P.pan(m, g.b, g.yaw - .9 + .3 * sin(5 * t) * (g.name == "cook"), s=1.05, R=g.R @ rot(-.5) @ roll(.35 + .5 * swing + .06 * sin(6 * t)))
    for x in (4.1, 4.9, 5.7):
        steam(m, t, V(x, 1.6, 3.5), .8, x)


a_, b_ = V(.85, 0, 3.1), V(2.0, 0, 3.0)
GM = V(3.35, 0, 2.7)
k1 = plans(0, [
    (0.0, dict(side=-6, dist=8.0, eye=2.3, look=2.3, fov=48), a_ + V(-.35, 0, 0)),
    (W("m1", "promised", .1), dict(side=12, dist=5.4, eye=2.4, look=2.35), M + V(.1, 0, 0)),
    (W("m1", "thinking", -.4), dict(side=4, dist=7.0, eye=3.0, look=3.75), M + V(.2, 0, 0)),
    (W("m1", "airport", -.2), dict(side=-14, dist=6.8, eye=2.2, look=2.5), M + V(-.3, 0, 0)),
    (A("m2", -.1), dict(side=-3, dist=8.6, eye=2.6, look=3.2), a_),
    (A("m3", -.15), dict(side=-10, dist=6.0, eye=2.6, look=2.6), C + V(-.35, 0, 0)),
    (A("m4", -.15), dict(side=8, dist=6.4, eye=2.3, look=2.2), a_ + V(-.35, 0, 0)),
], fly=.8)
k2 = [(PLATES + s, FAR + V(-.5 + .2 * s, 2.75 - .04 * s, 7.2 - .4 * s), FAR + V(-.12 + .05 * s, 2.15, -.2), 45, 0.0) for s in np.arange(-.5, 6, .5)]
k3 = plans(BACK, [
    (BACK, dict(side=10, dist=4.3, eye=2.5, look=2.45, fov=44), M),
    (A("m7", -.3), dict(side=-4, dist=8.0, eye=2.6, look=2.1, fov=48), a_),
    (WHEELS - .45, dict(side=-10, dist=6.4, eye=2.0, look=1.5), V(-.4, 0, 3.4)),
    (PAN, dict(side=6, dist=7.2, eye=2.6, look=2.35), G + V(-.1, 0, 0)),
    (A("m9", -.2), dict(side=-6, dist=9.0, eye=2.6, look=2.3), GM + V(.05, 0, 0)),
    (A("m11", .1), dict(side=-4, dist=8.6, eye=2.1, look=2.45), GM + V(.0, 0, 0)),
    (W("m11", "nobody", -.1), dict(side=14, dist=4.7, eye=2.3, look=2.2), G + V(.25, 0, 0)),
    (A("m12", -.1), dict(side=6, dist=6.0, eye=2.5, look=2.35), G + V(-.15, 0, 0)),
    (PLATE + .75, dict(side=10, dist=6.6, eye=2.4, look=2.25), M + V(.25, 0, 0)),
    (A("m14", -.3), dict(side=2, dist=8.8, eye=2.7, look=2.3), V(1.0, 0, 3.4)),
], fly=.8)
S = ((1.5, 0, 2.5), 15)
LAMPS = [(.3, 3.0, 2.0, 3.6, 1.2, .75, .4), (5.2, 2.2, 3.6, 3.2, 1.5, .75, .35), (-2.7, 3.4, 4.4, 3.4, 1.2, .75, .4), (60, 3.2, 1.0, 5.0, 1.3, .85, .5)]
scene = seq.scene([Shot("porch", 0, k1, light="moonlit", shadow=S, sd=.2), Shot("plates", PLATES, k2, light="indoor", shadow=((60, 0, 0), 8), sd=.1), Shot("pan", BACK, k3, light="moonlit", shadow=S, sd=.2)],
                  world, animate, [cast.collector, cast.maya, cast.granny, cast.mom], LAMPS)
if __name__ == "__main__":
    print({x: round(A(x), 1) for x in [f"m{i}" for i in range(1, 15)]}, *[round(x, 2) for x in (PLATES, BACK, HIT, WHEELS, PAN, STEP, PLATE)], seq.length)
