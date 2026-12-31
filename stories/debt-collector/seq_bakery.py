"""11:57. Walter's bakery: a tower of cinnamon rolls, a suitcase with a price tag, an oven with manners, a beach."""

from rooms import *  # noqa: F403
from stage import _bump

seq = Seq("bakery")
A, E, W = seq.at, seq.end_of, seq.word
B, BY = V(-1.15, 0, .2), .5
C, CY = V(1.15, 0, .1), -.45
OVEN = V(-2.55, 0, -3.35)
CASE = V(2.75, 0, -3.1)
TAP = W("b7", "taps", .1)
SLAM = W("b7", "slams", .12)
BOX = W("b6", "cereal", -.35)
BEACH, HOME = W("b11", "do", -.1), 999
SEA = V(80, 0, 0)


def roll_(k, s=1.0):
    """A cinnamon roll."""
    k = k.sub(0, 0, 0, s=s)
    k.turn(0, 0, 0, [.001, .2, .23, .22, .15, .001], [0, 0, .06, .14, .17, .17], "#d99a55", CLOTH, n=25)
    k.path([(.19 * (1 - u) * cos(13 * u), .17 + .02 * u, .19 * (1 - u) * sin(13 * u)) for u in np.linspace(0, .95, 40)], .022, "#8a4a26", CLOTH, n=6)
    for i in range(5):
        a = 1.3 * i
        k.soft(.09 * cos(a), .19, .09 * sin(a), .13, .035, .1, "#fbf3e0", SHINY, e=.9, n=11, rows=5)


def trayful(k, layers=3):
    k.box(0, 0, 0, 1.3, .04, .8, "#8f939f", SHINY)
    for s in (-1, 1):
        k.box(.65 * s, .04, 0, .03, .08, .8, "#8f939f", SHINY)
    n = 0
    for j, row in enumerate(((3, 2), (2, 2), (1, 1), (1, 1))[:layers]):
        for a in range(row[0]):
            for b in range(row[1]):
                roll_(k.sub((a - (row[0] - 1) / 2) * .4, .03 + .17 * j, (b - (row[1] - 1) / 2) * .38, n), .9)
                n += 1


def oven(k):
    """A brick oven; its iron door is drawn in animate()."""
    k.box(0, .55, 0, 3.0, 1.1, 1.9, "#9a4f3f", BRICK)
    k.box(0, 1.14, .1, 3.2, .14, 2.2, "#8f8a8f")
    for s in (-1, 1):
        k.box(1.08 * s, 1.95, .1, .85, 1.5, 1.7, "#b0604c", BRICK)
    k.box(0, 2.9, .1, 3.0, .5, 1.7, "#b0604c", BRICK)
    for i in range(9):  # the arch
        a = pi * (i + .5) / 9
        k.box(-.66 * cos(a), 2.0 + .62 * sin(a), .98, .24, .34, .16, ("#d8b08a", "#c99a78")[i % 2], BRICK, R=roll(pi / 2 - a + pi / 2 - pi / 2) @ roll(0))
    k.box(0, 1.9, -.35, 1.35, 1.4, .1, "#2a1a18")
    k.turn(0, 3.1, .0, [1.45, 1.0, .55, .5, .5], [0, .5, .9, 1.2, 3.2], "#b0604c", BRICK, n=4, R=rot(pi / 4), depth=.75)
    k.box(0, 3.2, .98, 3.2, .16, .3, "#6a4228", WOODEN)
    for i in range(4):
        x = -1.1 + .72 * i
        if i % 2:
            k.turn(x, 3.28, .98, [.001, .13, .15, .1, .12], [0, 0, .2, .3, .34], ("#58908a", "#d9a23a")[i // 2], SHINY, n=15)
        else:
            P.jar(k.m, k.at(x, 3.28, .98), 0, s=.7)
    k.box(0, .5, .97, 1.1, .7, .06, "#2a1a18")
    for i in range(5):
        k.can(-.35 + .17 * i, .32 + .14 * (i % 2), 1.0, .09, .5, "#7a4a2c", R=tilt(pi / 2), n=9)
    k.solid(0, 0, 3.2, 2.1, 3.3, name="oven")


def oven_door(m, a, fire, t):
    k = Kit(m, OVEN)
    if fire > .02:
        for i in range(6):
            h = (.35 + .2 * abs(sin(5 * t + 2 * i))) * fire
            k.turn(-.42 + .17 * i, 1.25, .1, [.001, .1, .08, .001], [0, .06, h * .6, h], ("#ff9a3a", "#ffc84a")[i % 2], GLOW, n=9)
        k.box(0, 1.6, -.27, 1.2 * fire, .8 * fire, .02, "#ff8a3a", GLOW)
    q = k.sub(-.66, 0, 1.08, R=rot(-a))
    q.box(.66, 1.75, 0, 1.3, 1.1, .09, "#33313c", SHINY)
    q.turn(.66, 2.28, 0, [.001, .64, .64, .001], [-.045, -.045, .045, .045], "#33313c", SHINY, R=tilt(pi / 2), n=33)
    q.box(.66, 1.85, .055, .9, .08, .03, BRASS, SHINY)
    q.box(.66, 2.35, .055, .5, .28, .02, "#e8d6a8")
    q.label(.66, 2.35, .068, .46, .24, "W", "#e8d6a8")
    q.path([(1.12, 1.6, .06), (1.12, 1.62, .2), (1.12, 1.95, .2), (1.12, 1.97, .06)], .035, BRASS, SHINY, bend=True)
    for y in (1.45, 2.15):
        q.box(.05, y, .05, .26, .09, .05, BRASS, SHINY)


def cereal(k):
    k.box(0, .42, 0, .6, .84, .2, "#d9473a", CEILING)
    k.box(0, .62, .105, .56, .3, .012, "#f7d24a", CEILING)
    k.label(0, .62, .115, .52, .22, "CRUNCH-O'S", "#f7d24a")
    k.turn(0, .13, .11, [.001, .1, .2, .21], [0, 0, .12, .14], "#f4eee2", SHINY, n=19, depth=.35)
    for i in range(6):
        k.ball(-.14 + .055 * i, .29 + .02 * (i % 2), .13, .035, "#e0a552", n=8, rows=6)
    k.label(0, .43, .105, .5, .09, "SURVIVOR SIZE", "#d9473a")


def beach(m):
    k = Kit(m, SEA)
    places.ground(m, "sand", 60, 30, k.at(0, 0, 4))
    k.box(0, -.02, -22, 120, .06, 36, "#3f9fb8", SHINY)
    k.box(0, .0, -4.6, 120, .06, 1.6, "#8fd3d6", SHINY)
    k.box(0, 14, -40, 160, 46, .2, "#8fd0ec", CEILING)
    k.ball(9, 15, -38, 2.2, "#fff0b0", GLOW, n=29, rows=17)
    P.palm(m, k.at(-2.9, 0, -1.6), h=7.0, s=.95)
    P.palm(m, k.at(4.8, 0, -3.4), 1.0, h=6.0, s=.9)
    P.umbrella(m, k.at(2.2, 2.9, -.9), s=2.2, colour="#e0523a")
    k.rod((2.2, 0, -.9), (2.2, 3.2, -.9), .05, "#f4ead2")
    P.suitcase(m, k.at(-1.75, .95, .3), .4, colour="#d99a3a")
    P.surfboard(m, k.at(3.6, 0, -1.8), .3, s=.9)
    P.crab(m, k.at(1.0, 0, 2.2), .5, s=.45)
    for i in range(3):
        P.cloud(m, k.at(-14 + 12 * i, 13 + 2 * (i % 2), -36), s=1.6)
    for i, (x, z) in enumerate(((-.75, 1.75), (-.2, 1.95), (.3, 1.8))):  # loaves of sand
        k.soft(x, .1, z, .48, .3, .28, "#e6c489", CLOTH, e=.7, n=21, rows=11)
        for j in range(3):
            k.box(x - .12 + .12 * j, .25, z, .02, .02, .22, "#c9a268", R=rot(.4))


def world(m):
    k = Kit(m, V(0, 0, 0))
    interior(k, 11.5, 8.4, 5.6, "#e0b878", panel="#8fae9f", holes=[(1.15, 1.9, 1.9, 2.2)], beams="#7a4a2c", floor="tiles")
    outside(k.sub(1.15, 0, -4.2), z=-7, stairs_x=9, moon=False)
    pane(k, 1.15, 3.0, 1.9, 2.2, -4.2, curtain="#b5533a")
    oven(k.sub(*OVEN))
    hour(m, V(-.55, 4.35, -4.1), 3.0, .55)
    # the suitcase that never left, on its own shelf under a beach poster
    k.box(CASE[0], .5, CASE[2], 1.7, 1.0, 1.0, "#8a5a34", WOODEN)
    k.box(CASE[0], 1.02, CASE[2], 1.85, .08, 1.12, "#a5713f", WOODEN)
    P.suitcase(m, CASE + V(0, 2.02, .1), 0, colour="#d99a3a", s=1.0)
    q = k.sub(CASE[0] + .3, 1.62, CASE[2] + .4)
    q.path([(-.1, .3, 0), (0, .1, .03), (0, 0, .04)], .012, "#f4ead2", CLOTH, bend=True)
    q.box(0, -.18, .05, .55, .34, .02, "#fbf3dd", R=roll(-.12))
    q.label(0, -.18, .065, .5, .26, "$49.99", "#fbf3dd", R=roll(-.12))
    p = k.sub(CASE[0] + .2, 3.55, -4.12)
    p.box(0, 0, 0, 1.6, 1.9, .05, "#7ec8dc", CEILING)
    p.box(0, -.62, .03, 1.6, .66, .02, "#f0cf8a", CEILING)
    p.box(0, -.22, .032, 1.6, .2, .02, "#3f9fb8", CEILING)
    p.ball(.45, .3, .03, (.2, .2, .03), "#ffe08a", n=19, rows=9)
    p.path([(-.4, -.5, .05), (-.36, -.1, .05), (-.25, .25, .05)], .04, "#7a4a2c", bend=True)
    for i in range(5):
        a = .3 + .62 * i
        p.path([(-.25, .25, .06), (-.25 + .25 * cos(a), .3 + .22 * sin(a), .06), (-.25 + .42 * cos(a), .2 + .2 * sin(a), .06)], [.035, .04, .005], "#3b8a52", bend=True)
    p.label(0, .75, .035, 1.5, .28, "JULY!", "#7ec8dc")
    # racks of bread on the right wall, a table with flour, sacks
    r = k.sub(5.1, 0, -1.0, -pi / 2)
    for j in range(4):
        r.box(0, .5 + .95 * j, 0, 3.2, .07, .8, "#a5713f", WOODEN)
        for i in range(4):
            P.bread(m, r.at(-1.1 + .74 * i, .54 + .95 * j, 0), -pi / 2, s=.7, kind="loaf" if (i + j) % 3 else "bun")
    for s in (-1, 1):
        r.box(1.62 * s, 1.9, 0, .1, 3.8, .8, "#7a4a2c", WOODEN)
    r.solid(0, 0, 3.4, .9, 3.8, name="rack")
    P.sack(m, V(-4.7, 0, -1.6), .5, s=.85, text="FLOUR", colour="#e9dcc0")
    P.sack(m, V(-4.9, 0, -.5), .8, s=.75, text="FLOUR", colour="#e9dcc0")
    P.stool(m, V(-4.4, 0, 1.0), s=.9, colour="#58908a")
    for x in (-1.0, 2.6):
        P.ceiling_lamp(m, V(x, 5.4, -.9), colour="#58908a", drop=1.0)
    for i in range(14):
        a = 2.4 * i
        k.soft(-1.0 + 1.4 * cos(a) * (i / 14), .012, .6 + .9 * sin(a) * (i / 14), .35, .015, .22, "#f1e8d6", CLOTH, e=.9, n=11, rows=5)
    global sign_
    beach(m)


def animate(m, t):
    sunny = BEACH <= t
    if sunny:
        m.uniforms.update(storm=0.0, white=0.0, wind=.2)
        k = Kit(m, SEA)
        r = act(m, t, cast.baker, [(BEACH - 1, "kneel"), (E("b11", .5), "kneel")], k.at(-.75, 0, .95), .35, id="tourist", hold=False, expression=seq.say(t, "baker"),
                react=[beat(BEACH + .3, to=SEA + V(-.2, .3, 3)), beat(E("b11", .1), to=SEA + V(1.2, 3, 3.5), face="surprised"), beat(A("b12", 1.2), to=SEA + V(0, 2.5, 9), face="happy")])
        u = .5 + .5 * sin(7 * t)
        for i in range(5):
            s = (1.3 * t + .2 * i) % 1
            k.ball(-.35 + .2 * sin(9 * i), .15 + .7 * s - .8 * s * s, 1.75, .03, "#e6c489", n=6, rows=5)
        collector(m, t, [(BEACH - 1, "ledger_shut"), (A("b12", -.15), "ledger_shut")], k.at(1.15, 0, .35), -.3, face=seq.say(t, "collector"), id="collector",
                  react=[beat(BEACH + .5, to=SEA + V(0, 3, 9)), beat(A("b12", -.2), to=SEA + V(-.6, 1.8, 3)), beat(A("b12", 1.1), to=SEA + V(0, 3, 9), face="smug")])
        return
    indoors(m, t, .45)
    s = t - SLAM
    a = 1.95 * (1 - ease(-.22, 0, s) ** 2) + (.06 * abs(sin(22 * s)) * np.exp(-9 * s) if s > 0 else 0)
    oven_door(m, a, 1 - ease(-.05, .12, s), t)
    m.uniforms.update(power=1.0 - .3 * ease(0, .2, s))
    if s > 0:
        FX["dust"](m, OVEN + V(0, 1.5, 1.25), s, s=.7, colour="#cbbfae", n=8)
        u = ease(.25, .6, s)
        q = Kit(m, OVEN + V(.0, 1.72 + .05 * sin(9 * s) * np.exp(-2 * s), 1.2), 0, u + .001)
        q.box(0, 0, 0, 1.15, .5, .05, "#b8412f")
        q.label(0, .08, .03, 1.05, .26, "CLOSED", "#b8412f")
        q.label(0, -.15, .03, 1.05, .15, "1 WEEK", "#b8412f")
    present = ease(A("b2", .2), A("b2", .9), t) * (1 - ease(W("b2", "july", .6), W("b2", "july", 1.2), t))
    down = t > A("b5", .2)
    r = act(m, t, cast.baker, [(-2, "carry"), (A("b2", .1), "carry"), (A("b3", -.05), "carry"), (A("b4", 1.4), "carry"), (A("b5", .15), "argue"), (E("b5", .1), "hips"), (BOX + .2, "scratch_head"), (SLAM + .05, "gasp"), (SLAM + 1.0, "shrug"), (A("b9", -.1), "hips"), (A("b10", .9), "slump"), (A("b11", -.2), "think")], B, BY - .75 * ease(SLAM, SLAM + .4, t) + .75 * ease(A("b8", .1), A("b8", .6), t), hold=False,
            expression=seq.say(t, "baker"), react=[beat(.5, to=V(-.5, 4.3, 0), face="surprised"), beat(A("b2", .1), to=C + V(0, 2.8, 2.5), face="smile"), beat(A("b3", -.2), to=C + V(0, 2.8, 2.5), face="scared"), beat(W("b4", "suitcase", .1), to=CASE + V(0, 1.8, 4.5), face="shock"),
            beat(A("b5", -.1), to=C + V(0, 2.8, 2.5), face="sad"), beat(BOX + .1, to=C + V(-.3, 2.0, 2.0), face="surprised"), beat(TAP, to=C + V(0, 2.2, 2.5), face="squint"), beat(SLAM, to=OVEN + V(1.0, 2, 4.5), face="shock"), beat(A("b8", .2), to=C + V(0, 2.8, 2.5), face="sad"), beat(A("b9", -.15), to=C + V(0, 2.8, 2.5), face="squint"), beat(A("b10", .9), to=V(0, .8, 4), face="sad"), beat(A("b11", -.3), to=CASE + V(0, 3.4, 5), face="neutral")])
    mid = (r.a + r.b) / 2
    fwd = r.R @ V(0, 0, 1)
    table = V(-3.6, 0, .9)
    if not down:
        trayful(Kit(m, mid + fwd * (.12 + .16 * present) + V(0, .06 + .1 * present, 0), R=r.R), 4)
        steam(m, t, mid + V(0, .9, .2), .3)
    else:
        q = B + V(-1.05, 0, .55)
        P.stool(m, q, s=1.0, colour="#58908a")
        trayful(Kit(m, q + V(0, .98, 0), .3, .9), 4)
        steam(m, t, q + V(0, 1.7, .1), .8)
    c = collector(m, t, [(-2, "ledger_shut"), (.6, "ledger_read"), (A("b4", -.1), "ledger_talk"), (W("b4", "suitcase", -.1), "point"), (E("b4", .1), "ledger_read"), (A("b6", -.1), "ledger_talk"), (BOX, "give"), (E("b6", .15), "ledger_shut"), (A("b7", .1), "ledger_read"), (TAP - .1, "ledger_talk"), (SLAM + .5, "ledger_read"), (A("b8", -.1), "ledger_talk"), (E("b9"), "ledger_shut")], C, CY, face=seq.say(t, "collector"),
                  react=[beat(.7, to=V(-.4, 4.3, 1)), beat(A("b2", .5), to=B + V(0, 2.2, 2.5), face="squint"), beat(A("b4", -.2), to=B + V(0, 2.7, 2.5), face="neutral"), beat(A("b6", -.1), to=B + V(0, 2.7, 2.5)), beat(SLAM + .5, to=B + V(0, 2.7, 2.5), face="smug"), beat(A("b10", -.2), to=B + V(0, 2.7, 2.5), face="neutral"), beat(E("b10", .3), to=lambda u: m.eye)])
    if BOX < t < E("b6", .35):
        u = ease(BOX, BOX + .25, t)
        cereal(Kit(m, c.b + V(-.12, -.95, .12), -.1, 1.1 * u))
    if abs(t - TAP) < .4:
        FX["sparkles"](m, c.b, t - TAP + .4, s=.3, r=.6)


mid = V(.05, 0, -.2)
keys = plans(0, [
    (0.0, dict(side=6, dist=3.9, eye=4.1, look=4.35, fov=48), V(-.5, 0, -3.9)),
    (1.9, dict(side=-5, dist=8.4, eye=2.8, look=2.6), mid),
    (A("b2", .1), dict(side=9, dist=6.0, eye=2.6, look=2.25), B + V(.2, 0, 0)),
    (W("b2", "swore", 0), dict(side=-12, dist=7.4, eye=3.1, look=2.5), mid + V(.1, 0, 0)),
    (W("b2", "didnt", -.1), dict(side=16, dist=4.6, eye=2.5, look=2.45), B + V(.1, 0, 0)),
    (A("b4", -.15), dict(side=-10, dist=6.6, eye=2.6, look=2.5), C + V(-.1, 0, 0)),
    (W("b4", "suitcase", .1), dict(side=-10, dist=4.9, eye=2.4, look=2.35), CASE + V(-.15, 0, .4)),
    (A("b5", -.1), dict(side=6, dist=7.6, eye=2.5, look=2.2), mid),
    (BOX - .5, dict(side=-9, dist=5.6, eye=2.5, look=2.4), C + V(-.25, 0, 0)),
    (A("b7", -.1), dict(side=4, dist=7.4, eye=2.6, look=2.3), mid),
    (SLAM - .75, dict(side=-9, dist=4.6, eye=2.2, look=1.95), OVEN + V(.1, 0, .9)),
    (A("b8", -.15), dict(side=-7, dist=7.2, eye=2.5, look=2.35), mid + V(.1, 0, 0)),
    (A("b9", -.1), dict(side=8, dist=5.8, eye=2.4, look=2.25), B + V(.35, 0, 0)),
    (A("b10", -.1), dict(side=-3, dist=7.0, eye=2.4, look=2.25), mid),
    (A("b11", -.25), dict(side=10, dist=4.6, eye=2.5, look=2.35), B),
], fly=.75)
sea = [(BEACH + s, SEA + V(.1 + .1 * s, 2.3 + .02 * s, 9.0 + .12 * s), SEA + V(.2, 2.35, 0), 48, 0.0) for s in np.arange(-.5, 7, .5)]
LAMPS = [(-2.55, 1.9, -1.9, 3.2, 1.0, .5, .2), (-1.0, 3.8, -.6, 4.2, .6, .45, .28), (2.6, 3.8, -.6, 4.0, .6, .45, .28)]
scene = seq.scene([Shot("bakery", 0, keys, light="indoor", shadow=((0, 0, -.5), 11), sd=.15), Shot("beach", BEACH, sea, light="day", shadow=((80, 0, 0), 12), sd=.1)], world, animate, [cast.collector, cast.baker], LAMPS)
if __name__ == "__main__":
    print(*[round(x, 2) for x in (TAP, SLAM, BOX, BEACH)], seq.length)
