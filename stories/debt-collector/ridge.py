"""The ridge: a long stair in the snow, a small dark house with one porch light, and the town below like a diorama."""

from rooms import *  # noqa: F403
from scipy.interpolate import RegularGridInterpolator  # noqa: F401

TOP, Z0, Z1 = 5.0, -1.0, -13.5      # the stair goes from (z=-1, y=0) up to (z=-13.5, y=5)
HOME_ = V(0, TOP, -18.6)            # the front wall of Sam's house
DOOR = HOME_ + V(0, .3, 0)
TOWNY = -9.0


def level(z):
    """Height of the stair and of the terraces at both its ends."""
    return TOP * min(1.0, max(0.0, (Z0 - z) / (Z0 - Z1)))


def ground_y(x, z):
    y = np.interp(z, [-40, -22, Z1, Z0, 6, 13, 24, 60], [TOP - 3, TOP, TOP, 0, 0, -3.2, TOWNY, TOWNY])
    side = np.clip((np.abs(x) - 4.5) / 14, 0, 1)
    keep = np.clip((z + 1) / 25, 0, 1)
    return y - side ** 1.4 * (7.0 if True else 0) * (1 - keep) - .12 * np.sin(x * .9 + z * .5) * np.clip(np.abs(x) - 1.4, 0, 1)


def little_house(k, w, h, c, g, tower_=False):
    k.box(0, h / 2, 0, w, h, w * .9, c)
    for e in (-1, 1):
        k.box(w * .27 * e, h + w * .24, 0, w * .74, .2, w * 1.05, "#dfe8f7", CLOTH, R=roll(-.75 * e))
    k.sheet([np.array([[-w / 2, h, w * .45], [w / 2, h, w * .45]]), np.array([[0, h + w * .46, w * .45], [0, h + w * .46, w * .45]])], c, CLOTH)
    k.box(w * .25, h + w * .4, -w * .2, .4, 1.2, .4, "#7a4a44")
    for a in range(2):
        for b in range(int(h / 1.3)):
            on = g.random() < .75
            for face, R in ((w * .455, eye3), (-w * .455, rot(pi))):
                k.box(-w * .22 + w * .44 * a, .9 + 1.25 * b, face, .55, .75, .05, "#ffcf7a" if on else "#26324f", GLOW if on else SHINY)


def town_below(m, minutes, bell=False):
    k = Kit(m, V(0, 0, 0))
    g = np.random.default_rng(11)
    c = ("#7a4a58", "#4b5f8a", "#8a6a4a", "#4f7a78", "#6a5a8a", "#9a5a48")
    n = 0
    for j in range(5):
        for i in range(11):
            x = -27 + 5.4 * i + (2.7 if j % 2 else 0) + g.uniform(-.4, .4)
            z = 27 + 6.2 * j + g.uniform(-.4, .4)
            if abs(x + 3.0) < 6 and j in (1, 2):
                continue
            little_house(k.sub(x, TOWNY, z, g.choice([0, 0, pi / 2, .1])), g.uniform(3.0, 3.9), g.uniform(3.2, 5.4), c[n % 6], g)
            n += 1
    tower(m, V(-3.0, TOWNY, 36), minutes=minutes, s=.72, bell=bell)
    for i in range(9):
        a = 2 * pi * i / 9
        k.turn(-3.0 + 4.4 * cos(a), TOWNY, 36 + 4.4 * sin(a), [.9, .5, .7, .35, .5, .2, .001], [0, 1.0, 1.05, 2.0, 2.05, 2.9, 3.3], "#3b7d5c", n=11)
    for i in range(24):  # street lamps
        x, z = g.uniform(-26, 26), 24 + 6.2 * g.integers(0, 6)
        k.rod((x, TOWNY, z), (x, TOWNY + 2.2, z), .05, "#27323a", n=5)
        k.ball(x, TOWNY + 2.4, z, .24, "#ffdf96", GLOW, n=9, rows=7)


def cottage(k, lit=False):
    """Sam's house: dark windows, a porch, one lamp."""
    TRIM = "#b4b2b4"
    WALL = "#566a82"
    w, h = 6.6, 5.0
    k.box(0, h / 2, -2.6, w, h, 5.2, WALL, CLOTH)
    for i in range(12):
        k.box(0, .3 + .4 * i, .01, w - .1, .37, .06, shade(WALL, .05 * ((i * 5) % 3)), CLOTH, R=tilt(-.07))
    for s in (-1, 1):
        k.box(s * (w / 2 - .1), h / 2, .05, .24, h, .16, TRIM)
        k.box(1.85 * s, h + 1.35, -2.4, 4.4, .18, 6.4, "#5a4a52", TILES, R=roll(-.66 * s))
        k.box(1.9 * s, h + 1.5, -2.4, 4.35, .22, 6.3, "#eef3fb", CLOTH, R=roll(-.66 * s))
        x = 2.2 * s
        k.box(x, 2.0, .06, 1.3, 1.5, .06, "#ffd98a" if lit else "#1f2a48", GLOW if lit else SHINY)
        for a in (-.65, 0, .65):
            k.box(x + a, 2.0, .11, .1, 1.7, .08, TRIM)
        for a in (-.78, 0, .78):
            k.box(x, 2.0 + a, .11, 1.42, .1, .08, TRIM)
        k.soft(x, 1.24, .2, 1.6, .16, .36, "#eef3fb", CLOTH, e=.8, n=17, rows=7)
    k.sheet([np.array([[-w / 2, h, .02], [w / 2, h, .02]]), np.array([[0, h + 2.55, .02], [0, h + 2.55, .02]])], WALL, CLOTH)
    k.can(0, h + .9, .02, .42, .06, TRIM, R=tilt(pi / 2), n=21)
    k.can(0, h + .9, .05, .32, .05, "#ffd98a" if lit else "#1f2a48", GLOW if lit else SHINY, R=tilt(pi / 2), n=21)
    # the porch
    k.box(0, .15, 1.2, 4.4, .3, 2.4, "#8a7a72", PLANKS)
    k.box(0, .08, 2.65, 2.0, .16, .5, "#8a7a72", PLANKS)
    for s in (-1, 1):
        k.box(2.0 * s, 2.45, 2.2, .18, 4.5, .18, TRIM)
        k.box(1.6 * s, .95, 2.2, .9, .1, .12, TRIM)
        for i in range(4):
            k.box((1.25 + .22 * i) * s, .62, 2.2, .06, .65, .06, TRIM)
    k.box(0, 4.75, 1.3, 4.8, .16, 2.6, "#5a4a52", TILES, R=tilt(.12))
    k.box(0, 4.89, 1.3, 4.8, .2, 2.6, "#eef3fb", CLOTH, R=tilt(.12))
    icicles(k, 0, 4.57, 2.55, 4.6, 16, 3)
    k.box(0, .33, 1.0, 1.2, .04, .7, "#7a4a35", CLOTH)
    # the frame of the door; the leaf is drawn in motion
    for s in (-1, 1):
        k.box(.82 * s, 2.05, .1, .22, 3.55, .26, TRIM)
    k.box(0, 3.88, .1, 1.86, .22, .28, TRIM)
    k.path([(1.3, 3.75, .08), (1.3, 4.0, .35), (1.3, 3.85, .5)], .04, "#2b2836", bend=True)
    k.turn(1.3, 3.05, .5, [.001, .2, .24, .2], [0, 0, .04, .08], "#2b2836", n=9)
    k.turn(1.3, 3.13, .5, [.17, .25, .001], [0, .5, .501], "#ffe2a0", GLOW, n=11)
    k.turn(1.3, 3.6, .5, [.33, .3, .16, .05, .001], [0, .06, .2, .28, .3], "#2b2836", n=11)
    P.chair(k.m, k.at(-1.45, .3, .9), .4, s=.9, colour="#6a4a34")
    snowcap(k, -1.45, 1.18, .95, .75, .7, .12)
    k.solid(0, -2.6, w, 5.2, 5, name="house")


def leaf(m, a=0.0, o=None):
    """The front door; a = how far it stands open (it opens inwards). Warm light behind it."""
    o = DOOR if o is None else o
    k = Kit(m, o)
    k.box(0, 1.74, .06, 1.46, 3.5, .02, "#2a1c1a" if a < .02 else "#ffcf8a", CEILING if a < .02 else GLOW)
    q = k.sub(-.7, 0, .12, R=rot(1.35 * a))
    q.box(.7, 1.74, 0, 1.4, 3.46, .09, "#3f6a78")
    for s in (-1, 1):
        for y, h in ((.72, .95), (2.35, 1.75)):
            q.box(.7 + .32 * s, y, .05, .46, h, .04, shade("#3f6a78", .14))
    q.ball(1.24, 1.35, .13, .065, BRASS, SHINY, n=13, rows=9)
    q.box(.7, 1.12, .075, .55, .1, .03, BRASS, SHINY)


def hill(m, minutes=.7, lit=False, prints=True):
    k = Kit(m, V(0, 0, 0))
    xs, zs = np.linspace(-42, 42, 57), np.concatenate([np.linspace(-46, 8, 55), np.linspace(9, 90, 40)])
    X, Z = np.meshgrid(xs, zs)
    k.sheet(np.stack((X, ground_y(X, Z) - .03, Z), 2), "#dbe5f6", CLOTH)
    n = 26
    for i in range(n):  # broad low steps
        z = Z0 + (Z1 - Z0) * (i + .5) / n
        y = level(Z0 + (Z1 - Z0) * (i + .5) / n)
        k.box(0, y - .16, z, 2.7, .32, abs(Z1 - Z0) / n + .04, shade("#9aa0b0", .06 * (i % 3)), BRICK)
        for s in (-1, 1):
            k.soft(1.25 * s, y + .02, z, .6, .16, .6, "#eef3fb", CLOTH, e=.9, n=11, rows=5)
    for s in (-1, 1):
        pts = []
        for i in range(8):
            z = Z0 + (Z1 - Z0) * i / 7
            y = level(z)
            k.rod((1.5 * s, y - .2, z), (1.5 * s, y + 1.25, z), .045, "#2b2836", n=7)
            k.ball(1.5 * s, y + 1.3, z, .08, BRASS, SHINY, n=9, rows=7)
            pts.append((1.5 * s, y + 1.1, z))
        k.path(pts, .04, "#2b2836", n=7)
        lights(k, pts[0], pts[-1], .02, 2) if False else None
    cottage(k.sub(*HOME_), lit)
    b = k.sub(1.9, TOP, Z1 - .3, .2)  # the mailbox
    b.rod((0, 0, 0), (0, 1.3, 0), .06, "#6a4a34")
    b.box(0, 1.5, 0, .85, .42, .5, "#8f5a4a")
    b.label(0, 1.5, .255, .7, .3, "SAM", "#8f5a4a")
    snowcap(b, 0, 1.72, 0, .9, .55, .14)
    for x, z, h in ((-6.0, -17, 5.6), (6.6, -20, 6.4), (-8.0, -21, 6.0), (8.8, -16.5, 4.6)):
        P.fir(m, V(x, float(ground_y(x, z)) - .2, z), h=h, seed=int(h * 3), colour="#2f5f5a")
        for j in range(3):
            pass
    for x, z in ((-4.2, 2.6), (4.4, 3.2)):
        lamp(m, V(x, float(ground_y(x, z)), z), 0, h=4.6, wreath_=False)
    footprints(k, [(.2, 6.5), (-.1, 2.0), (0, -.6)])
    town_below(m, minutes)


RIDGE_LAMPS = [(1.1, TOP + 3.3, HOME_[2] + 1.5, 4.6, 1.5, .95, .5), (-4.2, 3.0, 3.4, 4.4, .95, .6, .32), (4.4, 3.0, 4.0, 4.4, .95, .6, .32), (-3, TOWNY + 8.5, 40, 6, 1.0, .7, .4)]
