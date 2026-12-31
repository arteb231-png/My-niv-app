"""Sam's kitchen: small, tidy, and every note on the wall is somebody else's errand."""

from rooms import *  # noqa: F403

NOTES = (("WALT", "PIPES", "#f7d774"), ("MAYA", "JFK 5 AM", "#8fd0c0"), ("GREG", "SPOT HIM", "#f0a07a"), ("NIGHT", "SHIFT x3", "#f7d774"), ("IRIS", "LADDER", "#c9b0e0"), ("DALE", "CALL HIM", "#8fd0c0"), ("FEED", "THE CAT", "#f0a07a"), ("THEO", "BOXES", "#f7d774"))
SEAT_S, SEAT_C = V(-1.28, 0, -.35), V(1.28, 0, -.35)
TOPY = 1.63


def kitchen(m, night_town=True):
    k = Kit(m, V(0, 0, 0))
    interior(k, 9.5, 8, 5.3, "#7f93a0", panel="#dcd3c4", trim="#cfc6b8", holes=[(.0, 1.95, 2.2, 2.3)], floor="boards")
    if night_town:  # from up here you can see the roofs and the clock tower
        o = k.sub(0, -7, -4)
        outside(o, z=-10, ridge=False, stairs_x=0)
        tower(m, V(.35, -8.5, -24), minutes=.15, s=.75)
    pane(k, 0, 3.1, 2.2, 2.3, -4, trim="#cfc6b8", curtain="#8a6a5a")
    # stove, sink, shelf
    P.stove(m, V(3.6, 0, -3.2), 0, s=1.0, colour="#cfd6d8")
    P.kettle(m, V(3.35, 1.95, -3.15), .4, s=.8, colour="#58908a")
    P.cupboard(m, V(2.05, 0, -3.25), 0, s=1.0, colour="#8a9a90", sink=True)
    P.fridge(m, V(-3.85, 0, -3.2), .1, s=.95, colour="#cfd6d8")
    P.toolbox(m, V(-3.6, 0, -.9), .5, s=.9, colour="#c9403a")
    P.plant(m, V(4.1, 0, -.6), s=.9, h=1.3)
    k.box(2.9, 3.6, -3.75, 2.6, .08, .5, "#a5713f", WOODEN)
    for i in range(4):
        P.cup(m, V(2.0 + .45 * i, 3.64, -3.72), .3 * i, s=.75, colour=("#e8dcc8", "#8fa3ad", "#c9825a", "#e8dcc8")[i])
    # the wall of notes
    for i, (a, b, c) in enumerate(NOTES):
        x, y = -3.05 + .62 * (i % 2) + (0 if i < 4 else 0), 4.55 - .52 * (i // 2)
        q = k.sub(x + 1.12, y, -3.93, R=roll(.07 * (-1) ** i + .02 * i))
        q.box(0, 0, 0, .52, .46, .02, c, CEILING)
        q.label(0, .08, .014, .48, .16, a, c)
        q.label(0, -.09, .014, .48, .14, b, c)
    P.table(m, V(0, 0, 0), w=2.35, d=1.35, h=1.58, colour="#9a683f")
    P.chair(m, SEAT_S + V(-.12, 0, -.05), .75, s=.95, colour="#7a4a2c")
    P.chair(m, SEAT_C + V(.12, 0, -.05), -.75, s=.95, colour="#7a4a2c")
    P.rug(m, V(0, .01, .9), 0, w=4.2, d=2.0, colours=("#7a4a4a", "#d8b46a", "#4a5a6a"))
    P.ceiling_lamp(m, V(0, 5.1, .1), colour="#c9825a", drop=1.05)
    return k


def mug(k, c="#c9825a"):
    P.cup(k.m, k.o, .6, s=1.25, colour=c)


HOMELY_LAMPS = [(0, 3.5, .5, 4.2, .75, .5, .27)]
