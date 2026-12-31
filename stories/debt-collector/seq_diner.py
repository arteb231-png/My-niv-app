"""Two minutes. The diner window, the middle pages, a toast, a cat in a box."""

from rooms import *  # noqa: F403
from stage import _bump

seq = Seq("diner")
A, E, W = seq.at, seq.end_of, seq.word
CUT = A("d3", -.3)             # from the street into the diner
C, CY = V(1.25, 0, -.55), -.25
D, DY = V(-1.05, 0, .1), .35
GR, GRY = V(-3.0, 0, -.5), .55
PAGE1, PAGE2, PAGE3 = A("d4", -.35), A("d5", -.3), A("d6", -.3)
PAGE4 = A("d7", -.35)
CAT = A("d12", -.2)
END = A("d13", -.25)
ST = V(0, 0, 11)               # the crowd stands outside, in front of the window
BOOK = V(90, 0, 0)             # the page itself, as large as a room
BOXCAT = V(3.05, 1.72, -1.15)


def counter(k):
    """A long diner counter with chrome bands; stools in front."""
    k.box(0, .8, 0, 8.6, 1.6, 1.0, "#c9403a", SHINY)
    for y in (.35, .7, 1.05):
        k.box(0, y, .52, 8.6, .07, .04, "#d9dde6", SHINY)
    k.box(0, 1.66, 0, 8.9, .12, 1.25, "#f4eee2", SHINY)
    k.box(0, 1.66, .64, 8.9, .13, .05, "#d9dde6", SHINY)
    k.solid(0, 0, 8.8, 1.3, 1.72, name="counter")


def stool(k, c="#58b0a4"):
    k.turn(0, 0, 0, [.001, .34, .36, .1, .06, .06], [0, 0, .05, .1, .2, 1.05], "#d9dde6", SHINY, n=25)
    k.turn(0, 1.0, 0, [.001, .42, .46, .44, .001], [0, 0, .06, .16, .18], c, CLOTH, n=29)
    k.turn(0, 1.02, 0, [.455, .47, .455], [0, .03, .06], "#d9dde6", SHINY, n=29)


def pieplate(k, i=0):
    k.turn(0, 0, 0, [.001, .3, .38, .36, .001], [0, 0, .04, .05, .03], "#f4eee2", SHINY, n=25)
    k.turn(0, .04, 0, [.3, .33, .3, .001], [0, .1, .17, .2], ("#c9823a", "#b5533a")[i % 2], CLOTH, n=25)


def world(m):
    k = Kit(m, V(0, 0, 0))
    # inside
    interior(k, 12, 9, 5.6, "#8fc7bd", panel="#f2ead8", trim="#d9dde6", floor="checker" if False else "tiles", side_kind=None)
    counter(k.sub(.4, 0, -1.5))
    for i, x in enumerate((-2.9, -.2, 2.5, 3.9)):
        if i in (0, 3):
            stool(k.sub(x + .3, 0, -.45), ("#58b0a4", "#e0a92e")[i % 2])
    # the back bar: shelves, coffee, pies, a menu, neon
    k.box(0, 1.0, -4.1, 9.5, 2.0, .8, "#58908a")
    k.box(0, 2.04, -4.1, 9.7, .08, .9, "#d9dde6", SHINY)
    P.coffee_machine(m, V(-1.2, 2.08, -4.0), s=1.05, colour="#c9403a")
    P.cash_register(m, V(3.6, 2.08, -3.95), s=1.0, colour="#58908a", total="$0.00")
    for i in range(4):
        pieplate(k.sub(.35 + .75 * i, 2.08, -3.95), i)
    for i in range(6):
        P.cup(m, V(-3.7 + .3 * i, 2.08, -3.9), s=.7, colour=("#e0a92e", "#c9403a", "#f4eee2")[i % 3])
    b = k.sub(1.35, 3.85, -4.42)
    b.box(0, 0, 0, 3.6, 1.7, .08, "#26222e", CEILING)
    for s in (-1, 1):
        b.box(1.8 * s, 0, .03, .1, 1.8, .1, "#d9dde6", SHINY)
        b.box(0, .85 * s, .03, 3.7, .1, .1, "#d9dde6", SHINY)
    b.label(0, .55, .05, 3.2, .36, "TONIGHT", "#26222e")
    for i, s in enumerate(("PIE ........ $4", "COFFEE ..... $2", "COMPANY .. FREE")):
        b.label(0, .16 - .34 * i, .05, 3.0, .27, s, "#26222e")
    n = k.sub(-2.55, 3.95, -4.36)
    n.box(0, 0, 0, 2.7, 1.35, .06, "#2b3a5a", CEILING)
    n.label(0, .15, .05, 2.4, .62, "LEDGER", "#2b3a5a")
    n.label(0, -.35, .05, 2.0, .42, "DINER", "#2b3a5a")
    neon(n, [[(-1.4, -.72, .1), (1.4, -.72, .1), (1.45, 0, .1), (1.4, .72, .1), (-1.4, .72, .1), (-1.45, 0, .1), (-1.4, -.68, .1)]], "#ff6a7a", .045)
    for x in (-3.4, 0, 3.4):
        P.ceiling_lamp(m, V(x, 5.5, -1.1), colour="#e0a92e", drop=.9)
    lights(k, (-5.8, 5.2, -4.2), (5.8, 5.2, -4.2), .5, 24)
    # booths on the left wall and a jukebox corner
    for z in (1.6,):
        P.sofa(m, V(-5.0, 0, z), pi / 2, s=.8, colour="#c9403a", w=3.0)
    j = k.sub(5.0, 0, -.2, -.9)
    j.turn(0, 0, 0, [.001, .8, .8, .75, .001], [0, 0, 2.0, 2.7, 3.0], "#8a4a2c", SHINY, n=25, depth=.55)
    j.box(0, 1.9, .42, 1.0, .7, .05, "#ffd98a", GLOW)
    j.path([(-.6, .3, .4), (-.62, 2.1, .4), (0, 2.75, .4), (.62, 2.1, .4), (.6, .3, .4)], .05, "#ff8f6a", GLOW, bend=True)
    for i in range(6):
        j.box(-.4 + .16 * i, 1.35, .45, .1, .12, .04, "#f4eee2", SHINY)
    # the front wall with the great window, seen from the street and as the crowd's frame
    f = k.sub(0, 0, 5.2)
    # outside: the street in front, seen only from the inside through the glass
    outside(k.sub(0, 0, 0, pi), z=-14, stairs_x=-6, town=True)
    # the big page
    big_page(k.sub(*BOOK))
    # a separate street front for the crowd
    street_front(m)


STREET = V(-60, 0, 0)


def street_front(m):
    k = Kit(m, STREET)
    places.ground(m, "cobble", 60, 40, k.at(0, 0, 6))
    k.box(0, 3.2, 0, 13, 6.4, .3, "#58908a")
    k.box(0, 6.0, .3, 13.2, .5, .8, "#d9dde6", SHINY)
    snowcap(k, 0, 6.3, .3, 13, .8, .3)
    k.box(0, 2.7, .16, 8.4, 2.9, .06, "#ffd98a", GLASS)
    for x in (-4.25, -1.4, 1.4, 4.25):
        k.box(x, 2.7, .24, .16, 3.1, .16, "#d9dde6", SHINY)
    for y in (1.18, 4.2):
        k.box(0, y, .24, 8.7, .16, .2, "#d9dde6", SHINY)
    k.box(0, .6, .2, 8.6, 1.1, .14, "#c9403a", SHINY)
    for y in (.35, .75):
        k.box(0, y, .28, 8.6, .06, .04, "#d9dde6", SHINY)
    n = k.sub(0, 5.15, .3)
    n.box(0, 0, 0, 5.2, 1.0, .12, "#2b3a5a", CEILING)
    n.label(0, 0, .07, 4.8, .8, "LEDGER DINER", "#2b3a5a")
    neon(n, [[(-2.7, -.55, .12), (2.7, -.55, .12), (2.75, 0, .12), (2.7, .55, .12), (-2.7, .55, .12), (-2.75, 0, .12), (-2.7, -.5, .12)]], "#ff6a7a", .05)
    icicles(k, 0, 5.75, .7, 13, 40, 2)
    lights(k, (-6.4, 6.6, .9), (6.4, 6.6, .9), .4, 26)
    drift(k, -4.8, 1.0, 3.2, .8, .4, 3)
    drift(k, 5.0, 1.0, 3.0, .8, .4, 8)
    # silhouettes behind the glass
    for x, h in ((-2.6, 2.6), (.4, 3.1)):
        k.ball(x, h, .22, (.36, .42, .02), "#7a5a5a", n=21, rows=11)
        k.box(x, h - 1.0, .21, .8, 1.3, .02, "#7a5a5a", CEILING)
        if x > 0:
            k.box(x, h + .55, .215, .62, .62, .02, "#7a5a5a", CEILING)
            k.box(x, h + .27, .215, 1.0, .1, .02, "#7a5a5a", CEILING)
    house(m, k.at(-10, 0, -.4), 0, w=6.4, floors=2, seed=3)
    house(m, k.at(10, 0, -.4), 0, w=6.4, floors=3, seed=6, gable=False)
    lamp(m, k.at(-5.4, 0, 2.2), 0)


def big_page(k):
    """The middle of the ledger: paper with old stains, brass corners."""
    k.box(0, 3, -.4, 16, 12, .3, PLUM)
    k.box(0, 3, -.2, 12, 9, .2, "#f1e2bf", CEILING)
    for s in (-1, 1):
        for y in (-1, 1):
            k.box(5.9 * s, 3 + 4.4 * y, -.1, .9, .9, .3, BRASS, SHINY)
    for x, y, r in ((-1.6, 5.2, .7), (1.5, .9, .5), (1.2, 5.9, .35)):
        k.turn(x, y, -.095, [.82 * r, r, .001 + .82 * r], [0, .004, .001], "#d9bf8c", CLOTH, R=tilt(pi / 2), n=33)


LINES = (("d4", "I'LL CALL TOMORROW.", 4.35), ("d5", "WE'LL CATCH UP NEXT MONTH.", 3.1), ("d6", "I'M FINE.", 1.95))


def animate(m, t):
    if t < CUT:  # the crowd by the window
        night(m, t, snow=.6)
        who_ = [cast.fan, cast.folk[3], cast.folk[6], cast.folk[1], cast.folk[4], cast.folk[7]]
        at = ((-.15, 3.2), (-1.35, 2.2), (1.15, 2.3), (-2.5, 3.0), (2.4, 3.1), (.35, 1.7))
        for i, (s, (x, z)) in enumerate(zip(who_, at)):
            o = STREET + V(x, 0, z)
            face_ = seq.say(t, "fan") if i == 0 else None
            r = act(m, t, s, [(-1 - i * .3, "photograph" if i % 2 else "text"), (2.6 + .4 * i, "photograph"), (A("d2", -.1) if i == 0 else 5 + .3 * i, "jump" if i == 0 else ("laugh" if i % 2 else "clap") if i < 5 else "photograph"), (E("d2", -.1) if i == 0 else 60, "photograph")], o, (.35, .5, -.45, .75, -.7, 0)[i] if i else .25 + 0, id=f"w{i}", hold=False,
                    expression=face_ if i == 0 else "happy", react=[beat(.8 + .3 * i, to=STREET + V(.4, 3, 6), face="joy" if i % 2 else "smile")])
            if r.name in ("photograph", "text"):
                P.phone(m, (r.a + r.b) / 2 + V(0, .1, .06), r.yaw + pi, s=1.05)
                k = Kit(m, (r.a + r.b) / 2 + V(0, .3, 0) + r.R @ V(.12, .02, -.05), r.yaw + pi)
                if (t * 1.3 + .37 * i) % 1.9 < .09:
                    k.ball(0, .08, .1, .16, "#ffffff", GLOW, n=11, rows=7)
        return
    if PAGE1 <= t < PAGE4:  # the page: excuses write themselves
        m.uniforms.update(storm=.25, white=0.0, wind=.05)
        k = Kit(m, BOOK)
        for line, text, y in LINES:
            s, e = A(line, -.05), E(line)
            if t < s:
                continue
            u = ease(s, e, t)
            thin = {"d4": .74, "d5": .66, "d6": .5}[line]  # each excuse is smaller than the one before
            n = max(1, round(len(text) * u))
            two = text.split(" ")
            rows = [text] if len(text) < 12 else [" ".join(two[:(len(two) + 1) // 2]), " ".join(two[(len(two) + 1) // 2:])]
            gone = 0
            tilt_ = {"d4": .03, "d5": -.035, "d6": .05}[line]
            nw, nh = .25 * thin * 1.25 * max(len(r_) for r_ in rows) + .5, .62 * thin * 1.35 * len(rows) + .3
            note = k.sub(0, y + .28 - .31 * (len(rows) - 1) * thin * 1.25, -.09)
            note.box(0, 0, 0, nw, nh, .02, "#fbf4e0", CEILING)
            for sx in (-1, 1):
                note.box(sx * (nw / 2 - .1), nh / 2 - .02, .02, .4, .14, .01, "#d9c98a", CLOTH, R=roll(-.6 * sx))
            for j, row in enumerate(rows):
                part = row[:max(0, n - gone)]
                gone += len(row) + 1
                if part:
                    w = .25 * thin * 1.25 * len(row)
                    if len(part) == len(row):
                        k.label(0, y + .28 - .62 * j * thin * 1.25, -.074, w, .62 * thin, row, "#fbf4e0")
                    else:  # while it is written the ink runs behind the pen
                        k.box(-w / 2 + w * len(part) / len(row) / 2, y + .28 - .62 * j * thin * 1.25 - .02, -.085, w * len(part) / len(row), .035, .01, "#7a2a34", CEILING)
                    x = -w / 2 + w * len(part) / len(row)
                    tip = V(x, y + .28 - .62 * j * thin * 1.25, .05)
            if t < e:
                q = Kit(m, k.at(*(tip + V(.12, .5 + .06 * sin(24 * t), .3))), 0, 3.4, R=tilt(.5) @ roll(-.45 + .05 * sin(24 * t)))
                pen(q)
            a = ease(e + .05, e + .3, t)
            if a > 0:
                note.box(-(nw - .5) / 2 * (1 - a), -nh / 2 + .13, .02, (nw - .5) * a, .03, .01, BLOOD, CEILING)
        return
    # ---------- inside
    indoors(m, t, .5)
    k = Kit(m, V(0, 0, 0))
    toast, crack = A("d9", -.15), W("d9", "to", 0) if False else E("d9", -.55)
    c = collector(m, t, [(CUT - 1, "ledger_flip"), (PAGE4, "ledger_read"), (A("d8", 1.5), "ledger_shut"), (A("d9", 3.2), "ledger_read"), (CAT + .4, "ledger_read"), (END + .25, "ledger_talk"), (E("d13", .1), "ledger_shut")], C, CY + .25 * ease(END - .3, END + .2, t), face=seq.say(t, "collector"),
                  react=[beat(CUT + .8, to=V(0, 2.8, 6), face="neutral"), beat(PAGE4 + 1.0, to=V(0, 2.8, 6), face="sad"), beat(A("d8", 1.6), to=D + V(0, 2.8, 2.5), face="squint"), beat(crack, to=D + V(0, 2.6, 2.4), face="surprised"), beat(A("d11", .5), to=D + V(0, 2.2, 2.4), face="sad"), beat(END - .2, to=BOXCAT + V(-.6, 1.0, 1.6), face="neutral"), beat(E("d13", .1), to=BOXCAT + V(-.6, 1.0, 1.6), face="smile")])
    # the crowd that came in lowers the phones one by one
    if t < A("d8", 1.0):
        for i, (s, x, z, y) in enumerate(((cast.maya, -1.05, .5, .35), (cast.greg, -2.35, .1, .5), (cast.fan, 2.95, .45, -.45), (cast.folk[3], -3.6, -.6, .6), (cast.folk[6], 4.05, .0, -.6))):
            down = PAGE4 + .7 + .55 * i
            r = act(m, t, s, [(CUT - 1, "photograph"), (down, "slump"), (down + 1.2, "idle")], V(x, 0, z), y, id=f"i{i}", hold=False, expression="smile" if t < PAGE4 else None, react=[beat(PAGE4 + .1 + .1 * i, to=C + V(0, 2, 2), face="sad")] if t > PAGE4 - 1 else [])
            P.phone(m, (r.a + r.b) / 2 + V(0, .1, .06) if t < down + .15 else r.b + V(0, -.05, .05), r.yaw + (pi if t < down else 0), s=1.05, on=t < down, R=None)
    else:
        for i, (s, x, z, y) in enumerate(((cast.maya, -3.0, -.3, .55), (cast.greg, 4.1, .3, -.7))):
            act(m, t, s, [(0, "idle"), (toast + 1, "clap" if False else "cross_arms"), (crack, "idle"), (A("d11"), "slump")], V(x, 0, z), y, id=f"j{i}", hold=False, react=[beat(toast + .5 * i, to=D + V(0, 2.8, 2.4), face="surprised"), beat(crack + .2 + .2 * i, to=D + V(0, 2.4, 2.2), face="sad")])
        # Dale: up on a stool with a glass, then the voice breaks
        sat = ease(A("d11", 1.0), A("d11", 1.5), t)
        up = ease(A("d8", 1.2), A("d8", 1.7), t) * (1 - sat)
        track = [(A("d8", .5), "swagger" if False else "idle"), (toast - .5, "announce"), (W("d9", "big", -.1), "cheer"), (W("d9", "everybody", -.1), "announce"), (crack - .15, "slump"), (A("d11", 1.0), "sit", dict(seat=.95)), (E("d11", .2), "eat", )]
        if t < E("d11", 9):
            r = act(m, t, cast.dale, track[:-1], D, DY, hold=False, rise=.62 * up, expression=seq.say(t, "dale", "neutral"),
                    react=[beat(toast - .6, to=V(0, 3, 6), face="joy"), beat(W("d9", "everybody", .1), to=V(.6, 3.2, 6), face="happy"), beat(crack - .35, to=V(-.2, .8, 4), face="sad"), beat(A("d10", .4), to=V(-.4, .5, 4), face="cry"), beat(A("d11", .1), to=G_ + V(.2, 2.3, 2), face="sad"), beat(E("d11", .3), to=V(-1, 1.5, 3), face="smile")])
            box = Kit(m, D + V(0, 0, 0))
            if sat < .5:
                box.box(0, .3, 0, 1.5, .6, 1.1, "#a5713f", WOODEN)
                box.label(0, .3, .56, 1.2, .3, "SODA", "#a5713f")
            else:
                stool(Kit(m, D + V(0, 0, -.12)))
            if sat < .3:
                h = r.b
                g = Kit(m, h + V(0, .02, .05), 0, 1.1, R=roll(.12 * sin(3 * t) + 1.1 * ease(crack, crack + .5, t) * 0 + .35 * ease(crack, crack + .5, t)))
                g.turn(0, 0, 0, [.001, .13, .14, .03, .03, .14, .19, .18], [-.28, -.28, -.25, -.22, .02, .1, .34, .46], "#cfe3f0", GLASS, n=21)
                g.turn(0, .08, 0, [.001, .12, .16, .001], [.02, .04, .26, .27], "#f0c45a", SHINY, n=21)
                if t < crack:
                    for i in range(5):
                        u = (1.1 * t + .2 * i) % 1
                        g.ball(.06 * sin(7 * i), .14 + .22 * u, .06, .012, "#fff6d8", n=6, rows=5)
        # Granny brings a plate
        if t > A("d10", .3):
            s = t - A("d10", .3)
            u = ease(0, 1.5, s)
            p = lerp(G_ + V(-3.2, 0, .5), G_, u)
            give = ease(A("d11", .7), A("d11", 1.2), t)
            q = act(m, t, cast.granny, [(0, "stroll" if False else "carry"), (E("d11", .1), "hips")], p, .75, id="granny", hold=False, expression=seq.say(t, "granny"), rise=.05 * abs(sin(7 * s)) * (u < 1), react=[beat(A("d11", -.3), to=D + V(.2, 2.2, 2), face="smile")])
            tab = V(-.9, 1.05, 1.0)
            from seq_maya import plate
            pl = lerp((q.a + q.b) / 2 + q.R @ V(0, .06, .15), D + V(-.05, 1.42, .72), give)
            plate(Kit(m, pl, .2, 1.05))
            steam(m, t, pl + V(0, .35, 0), .6)
    # the cat: not even pretending
    z = 1 if t > CAT else 0
    b = Kit(m, BOXCAT, -.35)
    b.box(0, .03, 0, 1.25, .05, .85, "#c99a62", CEILING)
    for sx in (-1, 1):
        b.box(.62 * sx, .28, 0, .04, .52, .85, "#c99a62", CEILING)
        b.box(0, .28, .42 * sx, 1.25, .52, .04, "#d3a872", CEILING)
        b.box(.8 * sx, .5, 0, .4, .03, .8, "#d8b07c", CEILING, R=roll(-.55 * sx))
    b.label(0, .28, .445, 1.0, .3, "TAXES", "#d3a872")
    P.cat(m, b.at(0, .1, 0), -.35 - pi / 2 + .35 * sin(.5 * t) * 0, s=.85, colour="#c4622a", t=t)
    if t > CAT + .5:
        FX["snore"](m, b.at(.2, 1.5, .1), t - CAT - .5, s=.6, colour="#58908a") if False else None


G_ = V(-2.35, 0, .55)
k0 = plans(0, [
    (0.0, dict(side=-8, dist=9.2, eye=3.0, look=3.2, fov=52), STREET + V(0, 0, 1.6)),
    (3.0, dict(side=8, dist=7.8, eye=2.7, look=2.5), STREET + V(0, 0, 2.6)),
    (A("d2", -.1), dict(side=6, dist=5.0, eye=2.4, look=2.35), STREET + V(-.05, 0, 3.2)),
], fly=.9)
k1 = plans(CUT, [
    (CUT, dict(side=4, dist=8.0, eye=2.8, look=2.4, fov=50), V(.6, 0, -.3)),
    (CUT + 2.4, dict(side=-4, dist=4.6, eye=3.3, look=2.3), C + V(-.1, 0, .2)),
], fly=.9)
k2 = plans(PAGE1, [
    (PAGE1, dict(side=-4, dist=9.6, eye=4.4, look=4.0, fov=44), BOOK),
    (PAGE2, dict(side=3, dist=9.8, eye=3.6, look=3.4), BOOK),
    (PAGE3, dict(side=0, dist=9.0, eye=2.9, look=2.75), BOOK),
], fly=.8)
k3 = plans(PAGE4, [
    (PAGE4, dict(side=-10, dist=9.0, eye=2.5, look=2.3, fov=50), V(-.75, 0, 0)),
    (PAGE4 + 2.4, dict(side=8, dist=8.2, eye=2.5, look=2.2), V(1.7, 0, 0)),
    (A("d8", .6), dict(side=6, dist=8.0, eye=2.6, look=2.6), D + V(.7, 0, 0)),
    (W("d9", "big", -.1), dict(side=-6, dist=7.0, eye=2.2, look=2.9), D + V(.4, 0, 0)),
    (W("d9", "everybody", -.05), dict(side=8, dist=5.4, eye=2.5, look=2.75), D + V(.15, 0, 0)),
    (A("d11", -.2), dict(side=-3, dist=6.6, eye=2.3, look=2.0), D + V(-.55, 0, .2)),
    (CAT, dict(side=-10, dist=4.6, eye=2.7, look=2.35), BOXCAT * V(1, 0, 1) + V(-.1, 0, 0)),
    (W("d12", "doesnt", -.1), dict(side=-20, dist=3.2, eye=2.6, look=2.5), BOXCAT * V(1, 0, 1)),
    (END, dict(side=-8, dist=5.8, eye=2.7, look=2.55), V(2.15, 0, -.8)),
], fly=.8)
LAMPS = [(x, 4.2, -.4, 4.6, .34, .27, .18) for x in (-3.4, 0, 3.4)] + [(-60, 2.6, 1.8, 5.2, .5, .36, .2), (-60, 5.0, 1.8, 4.5, .4, .18, .18), (-65.4, 3.4, 3.0, 3.2, 1.0, .7, .4)]
IN = ((0, 0, -.5), 11)
scene = seq.scene([Shot("window", 0, k0, light="moonlit", shadow=((-60, 0, 2), 12), sd=.2), Shot("inside", CUT, k1, light="indoor", shadow=IN, sd=.15), Shot("page", PAGE1, k2, light="indoor", shadow=((90, 3, 0), 9), sd=.1), Shot("toast", PAGE4, k3, light="indoor", shadow=IN, sd=.15)],
                  world, animate, [cast.collector, cast.maya, cast.greg, cast.granny, cast.dale, cast.fan, *cast.folk], LAMPS)
if __name__ == "__main__":
    print({f"d{i}": (round(A(f"d{i}"), 1), round(E(f"d{i}"), 1)) for i in range(1, 14)}, *[round(x, 2) for x in (CUT, PAGE1, PAGE4, CAT, END)], seq.length)
