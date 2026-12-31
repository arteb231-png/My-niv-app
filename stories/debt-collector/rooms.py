"""Rooms of Ledger Square and what is seen through their doors and windows."""

from town import *  # noqa: F403
from engine.kit import CEILING, PAPER, WOODEN

NAVY = "#1a2650"


def interior(k, w=14.0, d=9.0, h=5.6, wall="#a8574a", trim=TRIM, floor="boards", kind=CEILING, holes=(), panel=None, beams=None, boards=False, side_kind=None):
    """Three walls, open to +Z. holes in the back wall: (x, bottom, width, height). The back wall is at z = -d/2."""
    places.ground(k.m, floor, w + .2, d + 13, k.at(0, 0, 6))
    z = -d / 2
    xs = sorted({-w / 2, w / 2, *[x - a / 2 for x, _, a, _ in holes], *[x + a / 2 for x, _, a, _ in holes]})
    for a, b in zip(xs, xs[1:]):
        c = (a + b) / 2
        hole = next((q for q in holes if abs(q[0] - c) < q[2] / 2), None)
        rows = [(0, h)] if hole is None else [(0, hole[1]), (hole[1] + hole[3], h)]
        for y0, y1 in rows:
            if y1 - y0 > .02:
                k.box(c, (y0 + y1) / 2, z - .12, b - a, y1 - y0, .24, wall, kind)
                if boards:
                    n = max(1, round((y1 - y0) / .5))
                    for i in range(n):
                        k.box(c, y0 + (y1 - y0) * (i + .5) / n, z + .01, b - a, (y1 - y0) / n - .035, .03, shade(wall, .05 * ((i * 5) % 3)), CEILING)
        if hole is None or hole[1] > .5:
            k.box(c, .2, z + .05, b - a, .4, .1, trim, CEILING)
            k.box(c, .43, z + .06, b - a, .07, .14, trim, CEILING)
            if panel:
                k.box(c, 1.05, z + .02, b - a, 1.3, .05, panel, CEILING)
                k.box(c, 1.74, z + .06, b - a, .1, .14, trim, CEILING)
                n = max(1, round((b - a) / 1.2))
                for i in range(n):
                    x = a + (b - a) * (i + .5) / n
                    k.box(x, 1.05, z + .06, (b - a) / n - .22, .95, .04, shade(panel, .12), CEILING)
                    k.box(x, 1.05, z + .085, (b - a) / n - .42, .75, .03, shade(panel, -.05), CEILING)
    for x, b, a, c in holes:
        for s in (-1, 1):
            k.box(x + s * (a / 2 + .07), b + c / 2, z + .04, .2, c + .2, .3, trim, CEILING)
        k.box(x, b + c + .08, z + .05, a + .5, .22, .34, trim, CEILING)
        if b > .3:
            k.box(x, b - .06, z + .14, a + .5, .12, .5, trim, CEILING)
    for s in (-1, 1):
        k.box(s * (w / 2 + .12), h / 2, 3, .24, h, d + 6, shade(wall, -.07), side_kind or kind)
        k.box(s * (w / 2 - .05), .2, 3, .1, .4, d + 6, trim, CEILING)
        k.box(s * (w / 2 - .08), h - .12, 3, .16, .24, d + 6, trim, CEILING)
        if panel:
            k.box(s * (w / 2 - .02), 1.05, 3, .05, 1.3, d + 6, panel, CEILING)
            k.box(s * (w / 2 - .06), 1.74, 3, .14, .1, d + 6, trim, CEILING)
    k.box(0, h - .12, z + .08, w, .24, .18, trim, CEILING)
    k.box(0, h + .1, 4, w + .5, .2, d + 8, shade(wall, -.25) if beams else "#cbbfae", CEILING)
    for i in range(6 if beams else 0):
        k.box(0, h - .16, z + 1.0 + 2.1 * i, w, .34, .32, beams, CEILING)
    k.solid(0, z - .12, w, .24, h, name="wall")


def pane(k, x, y, w, h, z, trim=TRIM, cols=2, rows=2, curtain=None):
    """The bars of a window in a hole of the back wall, frost in the corners, curtains."""
    for i in range(cols + 1):
        k.box(x - w / 2 + w * i / cols, y, z, .08, h, .09, trim, CEILING)
    for i in range(rows + 1):
        k.box(x, y - h / 2 + h * i / rows, z, w, .08, .09, trim, CEILING)
    for sx in (-1, 1):
        for i in range(5):
            k.soft(x + sx * (w / 2 - .1 - .12 * i), y - h / 2 + .1, z - .02, .22, .22 - .03 * i, .05, "#e6eef9", CLOTH, e=.9, n=11, rows=5)
    k.soft(x, y - h / 2 + .02, z - .14, w, .16, .2, "#eef3fb", CLOTH, e=.8, n=17, rows=5)
    if curtain:
        for s in (-1, 1):
            u = np.linspace(0, 1, 15)
            rows_ = [np.stack((x + s * (w / 2 + .16 - q * u), np.full(15, yy), z + .22 + .035 * np.sin(u * 24)), 1) for q, yy in ((.62, y + h / 2 + .22), (.5, y), (.3, y - .1 * h), (.52, y - h / 2 - .35))]
            k.sheet(rows_, curtain, CLOTH)
            k.path([(x + s * (w / 2 + .18), y - .1 * h, z + .28), (x + s * (w / 2 + .0), y - .13 * h, z + .3), (x + s * (w / 2 - .16), y - .1 * h, z + .26)], .03, BRASS, SHINY, n=7, bend=True)
        k.rod((x - w / 2 - .4, y + h / 2 + .26, z + .24), (x + w / 2 + .4, y + h / 2 + .26, z + .24), .04, BRASS, SHINY)
        for s in (-1, 1):
            k.ball(x + s * (w / 2 + .42), y + h / 2 + .26, z + .24, .08, BRASS, SHINY, n=13, rows=9)


def hill_house(k, porch=True, s=1.0):
    """Sam's little house, seen from afar: one porch light."""
    k.box(0, 1.6, 0, 4.2, 3.2, 3.2, "#5b6a86", BRICK)
    for e in (-1, 1):
        k.box(1.15 * e, 3.95, 0, 3.05, .22, 3.8, "#c3d0e8", CLOTH, R=roll(-.72 * e))
    k.box(1.2, 4.6, -.6, .6, 1.4, .6, "#6b5560", BRICK)
    k.box(0, 1.2, 1.63, 1.0, 2.2, .08, "#8a4a3a")
    for e in (-1, 1):
        k.box(1.35 * e, 1.9, 1.63, .8, .9, .06, "#26324f")
        k.box(1.35 * e, 1.9, 1.67, .06, .9, .04, "#93a4c4")
        k.box(1.35 * e, 1.9, 1.67, .8, .06, .04, "#93a4c4")
    if porch:
        k.ball(.75, 2.5, 1.85, .22, "#ffdf96", GLOW, n=13, rows=9)


def outside(k, z=-16.0, ridge=True, town=True, moon=True, stairs_x=1.5):
    """A night backdrop for doors and windows: sky, the ridge with its stairs, roofs with lit windows."""
    k.box(0, 12, z - 26, 110, 50, .2, NAVY, CEILING)
    g = np.random.default_rng(5)
    for i in range(70):
        k.ball(g.uniform(-34, 34), g.uniform(7, 32), z - 25.6, .06 + .07 * g.random(), "#dfe8ff", GLOW, n=6, rows=5)
    places.ground(k.m, "snow", 110, 34, k.at(0, -.06, z - 7), step=3)
    if ridge:
        k.ball(stairs_x + 2, -1.5, z - 15, (17, 13.5, 8), "#5f77ab", CLOTH, n=49, rows=29)
        k.ball(stairs_x - 17, -2, z - 17, (14, 9.5, 7), "#4f669a", CLOTH, n=41, rows=21)
        top = V(stairs_x + 1.2, 11.35, z - 11.5)
        hill_house(k.sub(*top, s=.62))
        n = 50
        for i in range(n):
            u = i / (n - 1)
            x = stairs_x + 1.4 * sin(5 * u) * (1 - .4 * u)
            y = 10.95 * u
            zz = z - 15 + 8.0 * np.sqrt(max(0, 1 - ((y + 1.5) / 13.5) ** 2 - ((x - stairs_x - 2) / 17) ** 2)) + .25
            k.box(x, y, zz, .95, .12, .5, "#d8e2f5")
            if i % 6 == 2:
                k.rod((x + .65, y, zz), (x + .65, y + .8, zz), .03, "#27323a", n=6)
                k.ball(x + .65, y + .88, zz, .11, "#ffdf96", GLOW, n=9, rows=7)
    if town:
        for i in range(16):
            x = -26 + 3.5 * i + g.uniform(-.5, .5)
            if abs(x - stairs_x) < 2.6:
                continue
            h, w = g.uniform(2.6, 4.6), g.uniform(2.4, 3.1)
            c = ("#3b4a78", "#46406f", "#34567a", "#503f66")[i % 4]
            q = k.sub(x, 0, z - 3 - 2 * (i % 2))
            q.box(0, h / 2, 0, w, h, 2, c)
            for e in (-1, 1):
                q.box(w * .27 * e, h + w * .24, 0, w * .72, .2, 2.4, "#c3d0e8", CLOTH, R=roll(-.75 * e))
            for a in range(2):
                for b in range(int(h / 1.3)):
                    on = g.random() < .7
                    q.box(-w * .22 + w * .44 * a, .9 + 1.25 * b, 1.02, .5, .7, .05, "#ffcf7a" if on else "#26324f", GLOW if on else SHINY)
                    q.box(-w * .22 + w * .44 * a, .9 + 1.25 * b, 1.06, .05, .7, .03, c)
    if moon:
        k.ball(-9, 21, z - 24, 1.7, "#fff0c8", GLOW, n=25, rows=15)


def indoors(m, t, night_=.4, power_=1.0):
    m.uniforms.update(storm=night_, wind=.05, power=power_)


def poster(k, w, h, rows, colour="#f3e6c8", tape=True, frame=None):
    """A flat poster of labels: rows of (text, height share, colour)."""
    k.box(0, 0, 0, w, h, .025, colour, CEILING)
    y = h / 2 - .06 * h
    for text, part, c in rows:
        q = part * h
        if text:
            if c and c != colour:
                k.box(0, y - q / 2, .008, w * .96, q * .94, .02, c, CEILING)
            k.label(0, y - q / 2, .024, w * .92, q * .94, text, c or colour)
        y -= q
    if frame:
        for s in (-1, 1):
            k.box(s * w / 2, 0, .02, .08, h + .08, .08, frame)
            k.box(0, s * h / 2, .02, w + .08, .08, .08, frame)
    elif tape:
        for s in (-1, 1):
            k.box(s * w * .42, h * .47, .025, .26, .1, .01, "#d9c98a", CLOTH, R=roll(-.6 * s))


def cobweb(k, r=1.0):
    k2 = k
    for i in range(5):
        a = i * pi / 8
        k2.path([(0, 0, 0), (r * cos(a) * .5, -r * sin(a) * .5 - .02, 0), (r * cos(a), -r * sin(a), 0)], .008, "#e8edf5", n=4)
    for j in (.35, .6, .85):
        k2.path([(r * j * cos(a) * (1 - .06 * (i % 2)), -r * j * sin(a) * (1 - .06 * (i % 2)), 0) for i, a in enumerate(np.linspace(0, pi / 2, 9))], .007, "#e8edf5", n=4)


def neon(k, text_path, colour="#ff6a7a", r=.05):
    for p in text_path:
        k.path(p, r, colour, GLOW, n=9, bend=True)
