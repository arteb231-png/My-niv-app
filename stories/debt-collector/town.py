"""Ledger Square: houses with stoops, the clock tower, lamps and snow. All new, built with the engine's kit."""

import numpy as np

from stage import *  # noqa: F403
from engine.kit import BRICK, PLANKS, TILES

WALLS = ("#a8574a", "#5f7f93", "#d8b46a", "#7a8f6e", "#b98a8f", "#6d6a8f", "#c9825a", "#8aa3a0")
DOORS = ("#2f6b62", "#b8412f", "#2b4a78", "#d49a2c", "#6a3a5a")
TRIM = "#efe6d6"


def wreath(k, x, y, z, r=.34, bow="#c8322c"):
    for i in range(26):
        a = 2 * pi * i / 26
        k.leaves(x + r * cos(a), y + r * sin(a), z, .11, ("#2f6b44", "#3b7d4c")[i % 2], 7, .13, i)
        if i % 4 == 0:
            k.ball(x + r * cos(a) * 1.02, y + r * sin(a) * 1.02, z + .1, .045, ("#d9372c", "#f0c04a")[i % 8 // 4], SHINY, n=9, rows=7)
    for s in (-1, 1):
        k.path([(x, y - r, z + .1), (x + .16 * s, y - r + .09, z + .13), (x + .17 * s, y - r - .07, z + .13), (x, y - r, z + .1)], .035, bow, CLOTH, n=7, bend=True)
        k.path([(x, y - r, z + .1), (x + .07 * s, y - r - .16, z + .11), (x + .12 * s, y - r - .32, z + .1)], .03, bow, CLOTH, n=7, bend=True)
    k.ball(x, y - r, z + .13, .055, bow, CLOTH, n=11, rows=8)


def stoop(k, x, number, door="#2f6b62", lamp=True, fine=True, seed=0, open_=None):
    """Front steps with rails, a panelled door under a small gabled hood, a wreath, a lamp, a brass number."""
    for i in range(3):
        k.box(x, .11 + .2 * i, 1.15 - .34 * i, 2.3, .2, .9, shade("#a9a3a3", .07 * i))
        k.soft(x + .3 * (i - 1), .22 + .2 * i, 1.35 - .34 * i, 1.5, .07, .3, "#eef3fb", CLOTH, e=.8, n=17, rows=7)
    y = .62
    if open_ is None:
        k.box(x, y + 1.45, .05, 1.42, 2.9, .12, door)
        for s in (-1, 1):
            for yy, h in ((.55, .75), (1.75, 1.2)):
                k.box(x + .34 * s, y + yy, .12, .5, h, .05, shade(door, .16))
                k.box(x + .34 * s, y + yy, .15, .34, h - .18, .04, shade(door, -.1))
        k.ball(x + .52, y + 1.25, .22, .065, BRASS, SHINY, n=13, rows=9)
        k.box(x + .52, y + 1.25, .13, .12, .3, .03, BRASS, SHINY)
        k.box(x, y + .95, .16, .5, .1, .03, BRASS, SHINY)
        if fine:
            wreath(k, x, y + 2.05, .22)
    k.box(x, y + 3.13, .05, 1.42, .4, .08, "#31486b", GLASS)
    for a in (-.36, 0, .36):
        k.box(x + a, y + 3.13, .1, .05, .4, .04, TRIM)
    for s in (-1, 1):
        k.box(x + .84 * s, y + 1.72, .13, .24, 3.44, .3, TRIM)
        k.box(x + .84 * s, y + .15, .16, .32, .3, .36, shade(TRIM, -.08))
        k.box(x + .84 * s, y + 3.36, .16, .32, .16, .38, shade(TRIM, -.05))
        k.path([(x + .92 * s, y + 2.7, .2), (x + .92 * s, y + 2.95, .55), (x + .92 * s, y + 3.4, .95)], .06, TRIM, bend=True)
        k.box(x + .62 * s, y + 3.88, .55, 1.5, .1, 1.35, "#5a4a52", TILES, R=roll(-.52 * s))
        k.box(x + .62 * s, y + 3.99, .55, 1.48, .12, 1.36, "#eef3fb", CLOTH, R=roll(-.52 * s))
        # iron rails
        for i in range(3):
            k.rod((x + 1.12 * s, .1 + .2 * i, 1.45 - .34 * i), (x + 1.12 * s, 1.25 + .2 * i, 1.45 - .34 * i), .03, "#2b2836", n=7)
        k.path([(x + 1.12 * s, 1.18, 1.62), (x + 1.12 * s, 1.27, 1.45), (x + 1.12 * s, 1.7, .72)], .045, "#2b2836", bend=True)
        k.ball(x + 1.12 * s, 1.2, 1.66, .08, BRASS, SHINY, n=11, rows=8)
    k.box(x, y + 3.62, 1.12, 1.5, .24, .08, TRIM)
    if fine:
        k.box(x, y + 3.5, .2, .5, .22, .04, "#26324a")
        k.label(x, y + 3.5, .225, .46, .2, str(number), "#26324a")
        k.box(x, .635, .8, 1.1, .035, .55, "#7a4a35", CLOTH)
        icicles(k, x, y + 3.52, 1.17, 1.4, 8, seed)
    if lamp:
        k.path([(x - 1.12, y + 2.3, .08), (x - 1.12, y + 2.55, .3), (x - 1.12, y + 2.42, .42)], .03, "#2b2836", bend=True)
        k.turn(x - 1.12, y + 2.0, .42, [.001, .1, .15, .14, .05, .001], [0, 0, .3, .34, .42, .46], "#2b2836", n=9)
        k.ball(x - 1.12, y + 2.17, .42, (.12, .15, .12), "#ffdf96", GLOW, n=13, rows=9)


def bay(k, x, colour, seed=0, tree=False):
    """A bay window that stands on the pavement, with drapes, a sill of snow and something behind the glass."""
    k.box(x, .7, .45, 2.5, 1.0, .9, shade(colour, -.12), PLANKS)
    k.box(x, 1.24, .48, 2.7, .12, 1.05, TRIM)
    k.box(x, 2.3, .36, 2.2, 2.0, .7, "#ffd98a", GLASS)
    for u in (-1.1, -.37, .37, 1.1):
        k.box(x + u, 2.3, .8, .12, 2.05, .12, TRIM)
    for y in (1.36, 2.72, 3.3):
        k.box(x, y, .8, 2.32, .1, .12, TRIM)
    for s in (-1, 1):
        k.box(x + 1.13 * s, 2.3, .4, .1, 2.05, .8, TRIM)
        u = np.linspace(0, 1, 11)
        k.sheet([np.stack((x + s * (1.06 - q * u), np.full(11, yy), .735 + .012 * np.sin(u * 22)), 1) for q, yy in ((.55, 3.26), (.4, 2.3), (.2, 1.38))], ("#c9685a", "#efe2c8", "#6f9490")[seed % 3], CLOTH)
    k.box(x, 3.45, .46, 2.74, .2, 1.1, TRIM)
    k.box(x, 3.72, .32, 2.6, .12, 1.15, "#5a4a52", TILES, R=tilt(.42))
    k.box(x, 3.83, .33, 2.62, .13, 1.16, "#eef3fb", CLOTH, R=tilt(.42))
    if tree:
        k.turn(x, 1.4, .74, [.42, .3, .36, .2, .26, .1, .001], [0, .4, .42, .85, .87, 1.3, 1.55], "#2f6b44", n=17, depth=.16)
        for i in range(9):
            k.ball(x + .26 * sin(i * 2.4) * (1 - i / 10), 1.5 + .15 * i, .81, .04, ("#d9372c", "#ffd98a", "#8fc4ff")[i % 3], GLOW, n=8, rows=6)
    icicles(k, x, 3.35, .98, 2.6, 13, seed)


def house(m, o, yaw=0.0, w=6.4, floors=3, colour=None, seed=0, d=6.0, fine=True, gable=True, brick=None, number=None, door=None, porch=True, name=None):
    """A narrow town house; the front wall is at the place and looks to +Z."""
    k = Kit(m, o, yaw)
    colour = colour or WALLS[seed % len(WALLS)]
    brick = seed % 2 == 0 if brick is None else brick
    base, step = 4.45, 3.05
    h = base + step * (floors - 1)
    k.box(0, h / 2, -d / 2, w, h, d, colour, BRICK if brick else PLASTER_)
    if not brick:  # clapboards
        n = round(h / .42)
        for i in range(n):
            k.box(0, h * (i + .5) / n, .02, w - .1, h / n - .03, .06, shade(colour, .05 * ((i * 5) % 3)), R=tilt(-.07))
    k.box(0, .27, .06, w + .1, .54, .2, "#8f8a8f", BRICK)
    for s in (-1, 1):
        k.box(s * (w / 2 - .12), h / 2, .06, .28, h, .16, TRIM)
    k.box(0, base - .1, .1, w + .12, .22, .26, TRIM)
    for i in range(round(w / .5)):
        k.box(-w / 2 + .25 + .5 * i, h - .22, .2, .17, .26, .34, TRIM)
    k.box(0, h - .02, .12, w + .34, .2, .62, TRIM)
    k.box(0, h + .1, .14, w + .3, .1, .6, "#eef3fb", CLOTH)
    n = max(2, round(w / 2.2))
    for f in range(1, floors):
        for i in range(n):
            x, y = (i - (n - 1) / 2) * w / n * .96, base + step * (f - .5)
            places._window(k, x, y, 1.12, 1.6, colour, (0, 1, 3, 1)[(seed + i + 2 * f) % 4] if fine else 0, fine, seed + 3 * f + i)
            k.soft(x, y - .92, .26, 1.5, .13, .42, "#eef3fb", CLOTH, e=.8, n=17, rows=7)
            if fine and (seed + i + f) % 3 == 0:
                wreath(k, x, y + .1, .16, .26)
    if gable:
        r = w / 2 + .3
        t = r * .92
        u = np.array([[-w / 2, h, 0], [0, h + t * w / 2 / r, 0], [0, h + t * w / 2 / r, 0]]), np.array([[w / 2, h, 0], [w / 2, h, 0], [0, h + t * w / 2 / r, 0]])
        k.sheet([u[0][[0, 1]], np.array([[w / 2, h, 0], [0, h + t * w / 2 / r, 0]])], colour, CLOTH)
        a = np.arctan2(t, r)
        L = np.hypot(t, r)
        for s in (-1, 1):
            k.box(s * r / 2, h + t / 2 + .06, -d / 2 + .3, L, .16, d + .9, "#5a4a52", TILES, R=roll(-a * s))
            k.box(s * r / 2 + .1 * s * sin(a), h + t / 2 + .2, -d / 2 + .3, L - .1, .16, d + .84, "#eef3fb", CLOTH, R=roll(-a * s))
            k.box(s * r / 2, h + t / 2 - .06, .56, L, .3, .12, TRIM, R=roll(-a * s))
        k.can(0, h + t * .36, -.02, .52, .08, TRIM, R=tilt(pi / 2), n=25)
        k.can(0, h + t * .36, .04, .4, .05, "#ffd98a", GLASS, R=tilt(pi / 2), n=25)
        for a2 in (0, pi / 2):
            k.box(0, h + t * .36, .11, .8, .06, .04, TRIM, R=roll(a2))
        if fine:
            lights(k, (-r + .1, h + .1, .75), (0, h + t, .75), .05, 9)
            lights(k, (0, h + t, .75), (r - .1, h + .1, .75), .05, 9)
    else:
        k.box(0, h + .5, -.1, w + .1, .8, .3, TRIM)
        for i in range(round(w / .7)):
            k.can(-w / 2 + .35 + .7 * i, h + .9, -.1, .13, .3, TRIM, n=11, top=.04)
        k.box(0, h + .3, -d / 2 - .1, w, .3, d - .2, "#eef3fb", CLOTH)
        if fine:
            lights(k, (-w / 2, h - .3, .5), (w / 2, h - .3, .5), .45, 16)
    x = -w * .28
    k.box(x, h + 2.0, -d * .55, .95, 2.6, .8, "#8f4f42", BRICK)
    k.box(x, h + 3.35, -d * .55, 1.15, .18, 1.0, TRIM)
    k.soft(x, h + 3.5, -d * .55, 1.1, .22, .95, "#eef3fb", CLOTH, e=.8, n=17, rows=7)
    if porch:
        side = 1 if seed % 2 else -1
        stoop(k, side * w * .22, number or 11 + seed * 7 % 80, door or DOORS[seed % 5], True, fine, seed)
        bay(k, -side * w * .24, colour, seed, tree=seed % 3 == 1)
    if fine:  # a drainpipe
        x = w / 2 - .4
        k.path([(x, h - .3, .3), (x, h - .7, .22), (x, .4, .22), (x, .2, .5)], .07, "#6f7280")
    k.solid(0, -d / 2, w, d, h, name="house")
    return h


PLASTER_ = __import__("engine.kit", fromlist=["PLASTER"]).PLASTER


def tower(m, o, yaw=0.0, minutes=5.0, s=1.0, bell=True, faces=True):
    """The town clock: a brick shaft with stone corners, four lit faces, an open belfry and a copper hat."""
    k = Kit(m, o, yaw, s)
    k.box(0, 1.0, 0, 7.4, 2.0, 7.4, "#8f8a8f", BRICK)
    k.box(0, 2.1, 0, 7.7, .3, 7.7, TRIM)
    k.box(0, 9.0, 0, 6.0, 14.0, 6.0, "#9a5145", BRICK)
    for x in (-1, 1):
        for z in (-1, 1):
            for j in range(18):
                a = .95 if j % 2 else .65
                k.box(x * (3.02 - a / 2 + .04), 2.6 + .76 * j, z * (3.02 - a / 2 + .04), a, .68, a, shade(TRIM, -.06 * (j % 3)))
    for y in (7.2, 16.0):
        k.box(0, y, 0, 6.5, .35, 6.5, TRIM)
        k.box(0, y + .22, 0, 6.3, .14, 6.3, "#eef3fb", CLOTH)
    for a in range(4):
        q = k.sub(0, 0, 0, a * pi / 2)
        # the door or a tall window below
        for i, x in enumerate((-1.5, 0, 1.5)):
            q.box(x, 5.0, 3.02, .8, 2.6, .1, "#ffd98a", GLASS)
            for e in (-1, 1):
                q.box(x + .46 * e, 5.0, 3.1, .14, 2.9, .22, TRIM)
            q.box(x, 6.4, 3.1, 1.2, .22, .3, TRIM)
            q.box(x, 3.6, 3.14, 1.2, .16, .4, TRIM)
            q.box(x, 5.0, 3.08, .06, 2.6, .06, TRIM)
            for y in (4.4, 5.3):
                q.box(x, y, 3.08, .8, .06, .06, TRIM)
        q.box(0, 12.0, 3.02, 5.0, 5.0, .16, shade("#9a5145", -.14), BRICK)
        if faces:
            hour(q.m, q.at(0, 12.0, 3.1), minutes, 2.05 * s, yaw + a * pi / 2)
        for e in (-1, 1):  # small lamps beside the face
            q.path([(2.55 * e, 9.7, 3.05), (2.55 * e, 9.9, 3.5), (2.55 * e, 10.1, 3.6)], .06, "#2b2836", bend=True)
            q.ball(2.55 * e, 10.25, 3.6, .2, "#ffdf96", GLOW, n=13, rows=9)
        icicles(q, 0, 15.85, 3.2, 6.0, 26, a)
        # belfry arches
        for e in (-1, 1):
            q.box(2.35 * e, 18.1, 2.35, .7, 3.9, .7, TRIM)
        q.path([(-2.0, 19.0, 2.4), (-1.4, 19.75, 2.4), (0, 20.05, 2.4), (1.4, 19.75, 2.4), (2.0, 19.0, 2.4)], .16, TRIM, bend=True)
        q.box(0, 16.75, 2.45, 4.0, .12, .12, "#2b2836")
        for i in range(13):
            q.rod((-1.9 + .32 * i, 16.2, 2.45), (-1.9 + .32 * i, 16.75, 2.45), .035, "#2b2836", n=6)
        lights(q, (-3.2, 16.0, 3.3), (3.2, 16.0, 3.3), .5, 15)
    k.box(0, 20.25, 0, 5.9, .45, 5.9, TRIM)
    k.turn(0, 20.4, 0, [4.3, 3.9, 2.7, 1.5, .75, .3, .001], [0, .3, 1.3, 2.9, 4.8, 7.0, 7.1], "#4f8a7c", SHINY, R=rot(pi / 4), n=5)
    k.turn(0, 20.62, 0, [4.1, 3.75, 2.6, 1.46, .8], [0, .25, 1.25, 2.85, 4.4], "#eef3fb", CLOTH, R=rot(pi / 4), n=5)
    k.ball(0, 27.7, 0, .28, BRASS, SHINY)
    k.rod((0, 27.6, 0), (0, 29.6, 0), .05, "#2b2836")
    k.box(.5, 29.2, 0, 1.2, .34, .05, BRASS, SHINY)
    k.box(-.5, 29.2, 0, .5, .12, .05, BRASS, SHINY)
    if bell:
        town_bell(k.sub(0, 19.4, 0), 0)
    k.solid(0, 0, 7.4, 7.4, 20, name="tower")


def town_bell(k, a=0.0, gears=True):
    """The bell hangs from its beam at the place; `a` swings it."""
    k.box(0, .1, 0, 4.4, .34, .34, "#6b4630")
    q = k.sub(0, 0, 0, R=roll(a))
    q.turn(0, -2.0, 0, [1.12, 1.16, 1.02, .8, .66, .6, .42, .14, .14], [0, .08, .22, .6, 1.05, 1.4, 1.62, 1.7, 2.0], "#c08a34", SHINY, n=33)
    q.turn(0, -2.0, 0, [1.04, .9, .6, .5], [.02, .25, 1.0, 1.5], "#6e4a1e", SHINY, n=33)
    for y in (.3, 1.2):
        q.turn(0, -2.0 + y, 0, [1.0 - .3 * y, 1.02 - .3 * y, .98 - .3 * y], [0, .05, .1], "#e0b050", SHINY, n=33)
    c = q.sub(0, -.6, 0, R=roll(-1.5 * a))
    c.rod((0, 0, 0), (0, -1.35, 0), .06, "#4a4d5c")
    c.ball(0, -1.45, 0, .2, "#4a4d5c", SHINY)


def lamp(m, o, yaw=0.0, h=5.4, wreath_=True):
    """A cast-iron street lamp with two lanterns, a bow and snow on its hats."""
    k = Kit(m, o, yaw)
    c = "#27323a"
    k.turn(0, 0, 0, [.001, .36, .36, .24, .26, .14, .17, .09, .075, .07, .001], [0, 0, .2, .3, .55, .75, .85, 1.0, 2.0, h, h], c, n=17)
    k.soft(0, .08, 0, 1.3, .22, 1.2, "#eef3fb", CLOTH, e=.9, n=21, rows=9)
    for s in (-1, 1):
        k.path([(0, h - .9, 0), (.35 * s, h - .75, 0), (.72 * s, h - .35, 0), (.72 * s, h - .1, 0)], .045, c, bend=True)
        k.path([(0, h - .3, 0), (.2 * s, h - .1, 0), (.4 * s, h - .35, 0), (.55 * s, h - .55, 0)], .025, c, bend=True)
        q = k.sub(.72 * s, h - .1, 0)
        q.turn(0, 0, 0, [.001, .14, .16, .1], [0, 0, .06, .08], c, n=9)
        q.turn(0, .08, 0, [.13, .25, .001], [0, .62, .621], "#ffdf96", GLOW, n=7)
        for i in range(6):
            a = i * pi / 3
            q.rod((.14 * cos(a), .08, .14 * sin(a)), (.26 * cos(a), .7, .26 * sin(a)), .018, c, n=5)
        q.turn(0, .68, 0, [.33, .34, .2, .07, .001], [0, .05, .25, .4, .5], c, n=9)
        q.turn(0, .74, 0, [.31, .24, .1, .001], [0, .16, .3, .34], "#eef3fb", CLOTH, n=13)
    if wreath_:
        wreath(k, 0, h * .56, .12, .34)
    k.solid(0, 0, .6, .6, h, name="lamp")


def drift(k, x, z, w, d=1.0, h=.5, seed=0):
    """A heap of shovelled snow along a wall or a kerb."""
    g = np.random.default_rng(seed)
    n = max(2, int(w / .9))
    for i in range(n):
        u = -w / 2 + w * (i + .5) / n
        k.soft(x + u, h * .2, z + .15 * d * (g.random() - .5), w / n * 1.9, h * (.7 + .6 * g.random()), d * (.8 + .4 * g.random()), "#e9eff9", CLOTH, e=.95, n=21, rows=9)


def footprints(k, points, seed=0):
    g = np.random.default_rng(seed)
    p = np.asarray(points, float)
    for a, b in zip(p, p[1:]):
        L = np.hypot(*(b - a))
        way = (b - a) / L
        for i in range(int(L / .45)):
            q = a + way * (.45 * i)
            s = 1 if i % 2 else -1
            k.soft(q[0] - way[1] * .16 * s, .012, q[1] + way[0] * .16 * s, .17, .02, .34, "#9fb2d0", CLOTH, R=rot(np.arctan2(way[0], way[1])), e=.9, n=11, rows=5)


def sign(k, x, y, z, w, h, text, colour="#26324a", arm=True, light="#ffdf96"):
    """A hanging shop sign on an iron bracket, readable from the street."""
    k.box(x, y, z, w, h, .1, shade(colour, -.2))
    k.box(x, y, z + .045, w - .1, h - .1, .05, colour)
    k.label(x, y, z + .075, w - .22, h - .16, text, colour)
    for s in (-1, 1):
        k.box(x + s * (w / 2 - .03), y, z + .06, .07, h, .06, BRASS, SHINY)
        k.box(x, y + s * (h / 2 - .03), z + .06, w, .07, .06, BRASS, SHINY)
    k.soft(x, y + h / 2 + .07, z, w, .15, .2, "#eef3fb", CLOTH, e=.8, n=17, rows=7)
    if arm:
        for s in (-1, 1):
            k.rod((x + s * w * .32, y + h / 2, z), (x + s * w * .32, y + h / 2 + .4, z), .02, "#2b2836", n=6)


def snowy_ground(m, k, street=None):
    places.ground(m, "cobble", 150, 150)
    if street is None:
        return


def avenue(m, minutes=5.0, far=True):
    """The long street of doors: houses on both sides, the clock tower at its end. We walk along Z."""
    k = Kit(m, V(0, 0, 0))
    places.ground(m, "cobble", 150, 170, V(0, 0, -20))
    z, i = 6.0, 0
    while z > -40:
        for s in (-1, 1):
            w = (6.4, 5.6, 7.0, 6.0)[(i + (s > 0)) % 4]
            house(m, V(7.4 * s, 0, z - 3.2), -pi / 2 * s, w=6.3, floors=2 + (i * 3 + (s > 0) * 2) % 3 // 1 % 2 + (1 if i % 2 else 0), seed=2 * i + (s > 0), fine=z > -22, gable=(i + (s > 0)) % 3 != 1)
        z -= 6.7
        i += 1
    for s in (-1, 1):  # pavements with kerbs and shovelled snow
        for j in range(40):
            k.box(4.65 * s, .06, 8 - 1.3 * j, .3, .2, 1.26, shade("#b9b4b8", -.05 * (j % 3)))
        k.box(6.0 * s, .02, -18, 2.6, .1, 56, "#aeb4c4", PLASTER_)
        for j in range(9):
            q = k.sub(4.15 * s, 0, 6 - 6.2 * j, pi / 2)
            drift(q, 0, 0, 3.4, .9, .5, j + 20 * (s > 0))
        for j in range(5):
            lamp(m, V(4.9 * s, 0, 2.6 - 10.5 * j - (5 if s > 0 else 0)), pi / 2)
    for j in range(5):  # garlands across the street
        zz = 1.0 - 8.5 * j
        lights(k, (-7.0, 7.2, zz), (7.0, 7.2, zz - 1.5), 1.6, 24)
    if far:
        tower(m, V(0, 0, -50), minutes=minutes, s=1.0)
        for s in (-1, 1):
            for j in range(3):
                house(m, V(s * (8 + 7 * j), 0, -47 - 2 * j), 0, seed=9 + j + 4 * (s > 0), fine=False, floors=3, porch=False)
    footprints(k, [(.6, 9), (.2, 0), (-.4, -12), (.3, -30), (0, -44)])
    P.snowman(m, V(-5.5, .05, -4.6), 1.2, s=.75)
    P.hydrant(m, V(5.4, .05, 3.6))
    P.post_box(m, V(-5.6, .05, 3.9), 1.57, colour="#2f55a0", text="MAIL")
    P.bicycle(m, V(5.75, .05, -7.6), 1.57, s=.95)


GLOWS = (1.3, .8, .42)


def street_glow(k=1.0):
    """Warm pools under the lanterns of the avenue, for Scene.lamps."""
    c = [x * k for x in GLOWS]
    out = [(3.4 * s, 2.6, 2.6 - 10.5 * j - (5 if s > 0 else 0), 3.4, *c) for j in range(5) for s in (-1, 1)]
    return out + [(0, 12, -44, 7, *c)]


def sneaker(k, c="#58b0a4"):
    k.soft(0, .05, .02, .24, .1, .62, "#f6efe2", e=.6, n=21, rows=9)
    k.soft(0, .13, .1, .21, .15, .42, c, e=.6, n=21, rows=11)
    k.soft(0, .2, -.13, .2, .24, .28, c, e=.55, n=21, rows=11)
    k.soft(0, .3, -.13, .15, .06, .2, "#2a2330", e=.7, n=15, rows=7)
    for i in range(4):
        k.rod((-.07, .2 + .012 * i, .16 - .06 * i), (.07, .2 + .012 * i, .16 - .06 * i), .012, "#fffaf0", n=6)
    for s in (-1, 1):
        k.path([(0, .25, 0), (.1 * s, .3, .04), (.13 * s, .24, .06), (.02 * s, .24, .02)], .01, "#fffaf0", n=5, bend=True)


def router(k, on=True):
    k.soft(0, .09, 0, .72, .16, .44, "#2b3142", SHINY, e=.4)
    for x in (-.28, 0, .28):
        k.rod((x, .14, -.16), (x * 1.25, .72, -.2), .025, "#1c202c", n=9)
        k.ball(x * 1.25, .73, -.2, .035, "#1c202c", n=9, rows=7)
    for i in range(5):
        k.ball(-.24 + .12 * i, .1, .225, .022, "#7af0a0" if on else "#5b4a54", GLOW if on else SHINY, n=8, rows=6)
    k.path([(.2, .08, -.22), (.3, .05, -.45), (.2, -.3, -.6), (.35, -.7, -.62)], .018, "#d9a23a", n=7, bend=True)
    k.box(.35, -.74, -.62, .08, .12, .08, "#f3ead8")


def wifi(m, o, on=1.0):
    k = Kit(m, o, float(np.arctan2(*(m.eye - o)[[0, 2]])))
    if on > .02:
        k = k.sub(0, 0, 0, s=on)
        k.ball(0, 0, 0, .1, "#8fe0c0", GLOW, n=13, rows=9)
        for i in range(3):
            r = .26 + .22 * i
            k.path([(r * sin(a), r * cos(a), 0) for a in np.linspace(-.8, .8, 11)], .05, "#8fe0c0", GLOW, n=9)


def sled(k, things=0):
    """The Collector's sled: runners, slats, a crate with a brass plate and what he has taken tonight."""
    for s in (-1, 1):
        k.path([(.5 * s, .06, -1.1), (.5 * s, .06, .9), (.5 * s, .2, 1.25), (.5 * s, .5, 1.3), (.5 * s, .6, 1.1)], .045, "#4a4d5c", SHINY, bend=True)
        for z in (-.8, 0, .7):
            k.rod((.5 * s, .06, z), (.45 * s, .4, z), .035, "#7a4a2c", n=7)
    for i in range(5):
        k.box(-.44 + .22 * i, .43, 0, .19, .05, 2.3, "#b9804a")
    k.box(0, .98, -.15, 1.16, 1.0, 1.7, "#7a4a2c", PLANKS)
    for y in (.6, .98, 1.36):
        for s in (-1, 1):
            k.box(.6 * s, y, -.15, .05, .3, 1.76, "#b9804a")
        k.box(0, y, .72, 1.24, .3, .05, "#b9804a")
        k.box(0, y, -1.02, 1.24, .3, .05, "#b9804a")
    for x in (-1, 1):
        for z in (.74, -1.04):
            k.box(.57 * x, .98, z, .12, 1.12, .08, "#4a4d5c", SHINY)
    for s in (-1, 1):
        q = k.sub(.64 * s, .98, -.15, pi / 2 * s)
        q.box(0, 0, 0, 1.3, .36, .03, PLUM)
        q.label(0, 0, .02, 1.22, .3, "COLLECTIONS", PLUM)
    stuff = [lambda q: P.dumbbell(q.m, q.o, .4, R=q.R, s=.8), lambda q: P.guitar(q.m, q.o, R=q.R @ tilt(-.5), s=.6), lambda q: P.racket(q.m, q.o, R=q.R @ tilt(-.4), s=.7),
             lambda q: P.book(q.m, q.o, .3, s=.9, colour="#2f55a0"), lambda q: P.umbrella(q.m, q.o, R=q.R @ tilt(-.7), s=.6, open=0.0), lambda q: P.skateboard(q.m, q.o, R=q.R @ tilt(1.1), s=.7)]
    for i, f in enumerate(stuff[:4 + things]):
        f(k.sub(-.3 + .3 * (i % 3), 1.42 + .08 * (i % 2), .3 - .5 * (i // 3) - .1 * i, .7 * i))


def debt_ball(m, o, r, spin):
    """A snowball of unpaid promises: paper slips, stamps and one honest number."""
    k = Kit(m, o, 0, r, R=tilt(spin))
    k.ball(0, 0, 0, 1.0, "#e9eff9", CLOTH, n=41, rows=25)
    g = np.random.default_rng(4)
    for i in range(60):
        d = unit(g.normal(size=3))
        q = k.sub(*(d * 1.0), R=align(d) @ rot(9 * g.random()) @ tilt(-pi / 2))
        if i < 7:
            q.box(0, 0, 0, .8, .46, .02, "#f7e8c4")
            q.label(0, 0, .02, .76, .4, ("IOU", "+18%", "OVERDUE", "IOU", "LAST NOTICE", "+18%", "IOU")[i], ("#9c2f38", "#f7e8c4")[i % 2])
        else:
            paper(q, .3 + .1 * g.random(), .4, 4, ("#fbf3dd", "#f3dcc0", "#e3ecf4")[i % 3])
