"""«Швидка іскра / Справжній маяк», 30 секунд: увесь перший фільм і три нові пари сцен між його частинами.

A (після 7 с): угорі - береже останню іскру ліхтарика від вітру; внизу - удвох підіймають камінь, якого не підняти самому.
B (після 11 с): угорі - слухає сілу батарейку; внизу - ліхтарна кімната, удвох крутять лінзу.
C: угорі - маленька постать у темряві; внизу - промінь знаходить човен у шторм.
"""
import runpy
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from engine import places  # noqa: E402
from engine.animation import mood  # noqa: E402
from engine.characters import pose  # noqa: E402
from engine.core import V, ease, lerp, roll, rot, tilt  # noqa: E402
from engine.effects import EFFECTS  # noqa: E402
from engine.effects.weather import weather  # noqa: E402
from engine.kit import GLOW, PLANKS, SHINY, Kit, shade  # noqa: E402
from longer import New, longer  # noqa: E402
from split import planted, way  # noqa: E402

g = runpy.run_path(str(HERE.parent / "mayak" / "scene.py"))
A, B, TW, STONE, CREAM, BRASS, INK, WOOD, DARKWOOD = (g[k] for k in ("A", "B", "TW", "STONE", "CREAM", "BRASS", "INK", "WOOD", "DARKWOOD"))
marko, grey, vira, keys = g["marko"], g["grey"], g["vira"], g["keys"]
D = V(1600, 0, 0)                                             # ліхтарна кімната
WARM = (1.0, 0.78, 0.36)


# ---------- A: остання іскра / камінь удвох ----------
def last_glow(u):
    """Ледь жевріє, раз спалахує від надії й знову сідає."""
    k = 0.3 + 0.95 * float(ease(2.1, 2.25, u) * (1 - ease(2.9, 3.5, u))) - 0.1 * float(ease(3.5, 5.0, u))
    n = sin(31 * u) + sin(47.3 * u + 1) + sin(12.7 * u + 2)
    return k * (0.45 if n > 1.1 and not 2.2 < u < 2.9 else 1.0)


def torch_a(u):
    o = A + V(0.35, 0, 0.45)
    knock = 0.05 * max(0.0, sin(17 * u)) * float(ease(1.2, 1.3, u) * (1 - ease(2.0, 2.1, u)))
    return o + V(0.3, 0.84 + knock, 0.82), rot(-0.62) @ roll(-0.06)


def shelter(m, u):
    p, R = torch_a(u)
    k = last_glow(u)
    m.uniforms["storm"], m.uniforms["wind"] = 0.8, 0.5
    m.uniforms["flash"], m.uniforms["burst"] = 0.2 * k, p + R @ V(0.9, 0.1, 0.35)
    g["torch_light"](m, p, R, k)
    grip = p + R @ V(-0.12, -0.06, 0.02)
    knock = float(ease(1.05, 1.25, u) * (1 - ease(2.0, 2.2, u)))
    shield = p + R @ V(0.46, 0.24, 0.16)                       # долоня затуляє скло від вітру
    left = lerp(shield + V(0, 0.02 * sin(9 * u), 0), p + R @ V(0.12, 0.2 + 0.14 * max(0.0, sin(17 * u + pi)), 0.04), knock)
    g["perch"](m, u, marko, A + V(0.35, 0, 0.45), 0.12, turn=0.22, nod=0.26 - 0.12 * float(ease(2.1, 2.3, u) * (1 - ease(3.2, 3.7, u))), lean=0.2, hands=[left, grip],
               expression=mood(u, [(0, "scared"), (1.1, "determined"), (2.18, "surprised"), (2.55, "smile"), (3.5, "sad")]), id="герой", swing=0.3)
    for i in range(12):                                       # туман летить повз
        w = (0.16 * u + 0.618 * i) % 1
        m.air.emit(A + V(-6 + 12 * w, -1.6 + 0.5 * (i % 4), -2.4 - 0.5 * (i % 3)), 1.4, 0.2 * sin(pi * w), 2, i)


Q = B + V(-2.6, 0, -2.4)                                      # низенька стіна з порожнім місцем


def low_wall(m):
    k = Kit(m, Q)
    for j in range(3):
        for i in range(8 - j):
            x = -2.9 + 0.83 * (i + 0.5 * j)
            if j == 2 and abs(x) < 0.7:                       # сюди ляже спільний камінь
                continue
            k.soft(x, 0.25 + 0.5 * j, -0.95, 0.81, 0.49, 0.66, shade(CREAM if (i + j) % 3 else "#c8402f", 0.06 * ((3 * i + j) % 3) - 0.12), e=0.16, n=21, rows=11)


HELP, HEAVE, LAID = 1.75, 2.25, 3.6


def together(m, u):
    weather(m, u, "fog", power=0.5)
    m.uniforms["storm"] = 0.74
    g["lighthouse"](m, 6.38 + 0.11 * u)                     # камені ще поволі злітаються
    core = g["core_place"](7.02)
    g["spark"](m, core, 1.1)
    low_wall(m)
    alone = 0.16 * float(ease(0.4, 0.9, u) * (1 - ease(1.0, 1.25, u)))
    up = float(ease(HEAVE, HEAVE + 0.75, u))
    over = float(ease(HEAVE + 0.65, LAID, u))
    shake = 0.018 * sin(38 * u) * float(ease(0.4, 0.6, u)) * (1 - over)
    c = Q + lerp(V(0, 0.27 + alone + 1.33 * up, 0.12), V(-0.02, 1.25, -0.95), over) + V(0, 0.16 * sin(pi * over) + shake, 0)
    tip = 0.2 * float(ease(0.4, 0.9, u) * (1 - ease(1.0, 1.25, u)))       # сам піднімає лише свій край
    R = roll(-tip)
    k = Kit(m, c, R=R)
    k.soft(0, 0, 0, 1.12, 0.49, 0.62, shade(CREAM, 0.04), e=0.16, n=29, rows=15)
    for i in range(5):
        k.box(-0.4 + 0.2 * i, 0.13 - 0.09 * (i % 3), 0.306, 0.11, 0.014, 0.014, shade(CREAM, -0.35))
    if LAID <= u < LAID + 0.5:
        EFFECTS["dust"].draw(m, Q + V(0, 1.02, -0.6), u - LAID)
    if LAID <= u < LAID + 0.8:
        EFFECTS["sparkles"].draw(m, Q + V(0, 1.75, -0.5), u - LAID)
    done = float(ease(LAID + 0.1, LAID + 0.5, u))
    o, v = Q + V(-1.2, 0, 0.1), Q + V(1.2, 0, 0.1)
    left, right = c + R @ V(-0.55, -0.1, 0.12), c + R @ V(0.55, -0.1, 0.12)
    wipe = float(ease(1.2, 1.45, u) * (1 - ease(1.8, 2.05, u)))
    a = lerp(left, o + V(0.34, 1.95, 0.42), wipe)             # витирає чоло
    bend = float(1 - ease(HEAVE, HEAVE + 0.7, u)) * (1 - 0.7 * wipe)
    five = Q + V(0, 1.95, 0.35)                               # «п'ять» після роботи
    pose(m, u, marko, o, 1.05, feet=planted(marko, o, 1.0), turn=-0.1 + 0.15 * done, nod=0.24 * bend - 0.05, lean=0.42 * bend + 0.12 * over * (1 - done),
         hands=[lerp(a, o + V(-0.2, 1.0, 0.4), done), lerp(c + R @ V(-0.4, -0.12, 0.33), five + V(-0.07, 0, 0), done)],
         expression=mood(u, [(0, "determined"), (1.05, "sad"), (1.95, "surprised"), (HEAVE, "determined"), (LAID + 0.05, "joy")]), id="герой")
    come = float(ease(0.7, HELP, u))
    v0 = v + V(1.35 * (1 - come), 0, 0)
    reach = float(ease(HELP - 0.3, HELP + 0.15, u))
    step = [(v0 + V(0.12 * d, 0.13 * abs(sin(2 * pi * come + (d > 0) * pi / 2)) * (0 < come < 1), 0.19 * d), None if 0 < come < 1 else 0, rot(-1.0)) for d in (-1, 1)]
    pose(m, u, vira, v0, -1.05, feet=step, turn=0.1 - 0.15 * done, nod=0.24 * bend * reach, lean=0.42 * bend * reach + 0.12 * over * (1 - done),
         hands=[lerp(lerp(v0 + V(-0.35, 1.1, 0.5), c + R @ V(0.4, -0.12, 0.33), reach), five + V(0.07, 0, 0), done), lerp(lerp(v0 + V(0.35, 1.0, 0.2), right, reach), v + V(0.2, 1.0, 0.4), done)],
         expression=mood(u, [(0, "scared"), (1.5, "smile"), (HEAVE, "determined"), (LAID + 0.05, "joy")]), id="віра")
    g["fog"](m, u, 0.4, 2.0)


def together_light(L, u):
    L.glow(g["core_place"](7.02), 0.42, (1.0, 0.85, 0.5), 0.8)
    L.glow(g["core_place"](7.02), 1.8, WARM, 0.35)
    if u > LAID:
        L.glow(Q + V(0, 1.4, -0.6), 1.2, WARM, 0.5 * float(np.exp(-3 * (u - LAID))))


def shelter_light(L, u):
    p, R = torch_a(u)
    k, lens = last_glow(u), p + R @ V(0.5, 0, 0)
    L.beam(lens, R @ V(1, 0, 0), 5.0, 0.17, 1.2, (1.0, 0.93, 0.66), 1.1 * k)
    L.glow(lens, 0.45, (1.0, 0.95, 0.75), 0.8 * k)
    L.glow(lens, 1.4, WARM, 0.3 * k)


# ---------- B: сіла батарейка / ліхтарна кімната ----------
def dead_battery(m, u):
    m.uniforms["storm"] = 0.88
    o = A + V(0.35, 0, 0.45)
    p, R = o + V(0.36, 0.5, 0.75), rot(-0.5) @ roll(-0.35)
    g["torch_light"](m, p, R, 0.0)
    lift = float(ease(0.1, 0.7, u) * (1 - ease(2.5, 3.1, u)))
    ear = o + V(-0.72, 1.55 + 0.07 * sin(26 * u) * float(ease(0.8, 0.9, u) * (1 - ease(2.1, 2.2, u))), 0.4)
    left = lerp(o + V(-0.35, 0.72, 0.72), ear, lift)
    g["cell"](m, left + V(0, -0.12, 0.05), roll(0.25 * lift + 0.2 * sin(26 * u) * lift))
    hug = float(ease(3.5, 4.1, u))
    g["perch"](m, u, marko, o, 0.12, turn=float(way(u, (0, 0.0), (0.7, -0.3), (2.4, -0.3), (3.0, -0.1))), nod=float(way(u, (0, 0.3), (0.7, 0.04), (2.3, 0.04), (3.0, 0.38))), lean=0.1 + 0.07 * hug,
               hands=[left, p + R @ V(-0.12, -0.06, 0.02)], expression=mood(u, [(0, "neutral"), (0.8, "surprised"), (2.3, "sad")]), id="герой", swing=0.2)
    for i in range(9):
        w = (0.05 * u + i / 9) % 1
        m.air.emit(A + V(-6 + 13 * w, -2.4 - 0.35 * (i % 3), -2.2 - 0.6 * (i % 4)), 1.7, 0.22 * sin(pi * w), 2, i)


LENS = D + V(0, 2.15, -1.3)


def lamp_room(m):
    """Кругла кімната під куполом: вікна від підлоги, далі нічне море."""
    k = Kit(m, D)
    k.turn(0, -0.5, -1.3, [0.001, 5.6, 5.8, 5.8, 0.001], [0, 0, 0.1, 0.5, 0.5], "#4a5068", SHINY, n=61)
    for i in range(24):                                       # дошки підлоги віялом
        a = i * pi / 12
        k.box(3.1 * sin(a), 0.012, -1.3 + 3.1 * cos(a), 0.7, 0.025, 4.0, shade(WOOD, 0.08 * (i % 3) - 0.16), PLANKS, R=rot(a))
    for i in range(16):                                       # рами вікон позаду
        a = pi / 2 + i * pi / 15
        x, z = 5.0 * sin(a), -1.3 + 5.0 * cos(a)
        k.rod((x, 0, z), (x, 5.4, z), 0.09, "#c8402f", SHINY, n=11)
        k.ball(x, 1.05, z, 0.14, BRASS, SHINY, n=13, rows=9)
    for y, r in ((0.12, 0.13), (1.05, 0.07), (3.3, 0.06), (5.3, 0.16)):
        k.path([(5.0 * sin(a), y, -1.3 + 5.0 * cos(a)) for a in np.linspace(pi / 2, 3 * pi / 2, 31)], r, "#c8402f" if y != 1.05 else BRASS, SHINY, n=9)
    k.turn(0, 5.3, -1.3, [5.3, 5.3, 3.4, 1.0, 0.001], [0, 0.2, 1.1, 1.7, 1.75], "#a8382a", SHINY, n=49)
    # тумба лінзи з болтами
    k.turn(0, 0, -1.3, [0.001, 1.0, 1.05, 0.8, 0.72, 0.72, 0.95, 1.0, 0.001], [0, 0, 0.12, 0.2, 0.3, 0.85, 0.95, 1.05, 1.05], "#3f7f86", SHINY, n=41)
    for i in range(16):
        a = i * pi / 8
        k.ball(1.0 * sin(a), 0.1, -1.3 + 1.0 * cos(a), 0.045, BRASS, SHINY, n=9, rows=7)
    k.box(0, 0.58, -0.56, 0.62, 0.3, 0.05, BRASS, SHINY)
    P = g["P"]
    P.bucket(m, k.at(-2.9, 0, -0.9), 0.3, 0.9)
    P.barrel(m, k.at(3.1, 0, -2.4), 0.2, 0.9)
    g["sea"](Kit(m, D), -10.0)
    for i in range(7):
        g["crag"](k, -60 + 20 * i, -8.0, -70 - 7 * (i % 3), 12, 6 + (i % 3), 6, "#4f5a78", 900 + i)


def lens(m, a, power):
    """Велика лінза з кілець скла, обертається на тумбі."""
    k = Kit(m, LENS)
    k.ball(0, 0, 0, 0.3, "#fff4c4", GLOW)
    for i in range(6):
        w = a + i * pi / 3
        x, z = 0.86 * sin(w), 0.86 * cos(w)
        k.rod((x, -1.05, z), (x, 1.0, z), 0.045, BRASS, SHINY, n=9)
    for y in (-1.05, 1.0):
        k.path([(0.88 * sin(b), y, 0.88 * cos(b)) for b in np.linspace(0, 2 * pi, 33)], 0.07, BRASS, SHINY, n=9)
    for s in (0, 1):                                          # два «ока» лінзи одне проти одного
        q = k.sub(0, 0, 0, a + s * pi)
        for r in (0.2, 0.36, 0.52, 0.68):
            q.path([(r * sin(b), r * cos(b), 0.84) for b in np.linspace(0, 2 * pi, 29)], 0.04, "#ffe9a6", GLOW if r < 0.6 else SHINY, n=8)
    k.turn(0, 1.0, 0, [0.9, 0.7, 0.3, 0.12, 0.001], [0, 0.12, 0.35, 0.42, 0.5], BRASS, SHINY, n=33)


def spin(u):
    return 0.5 + 0.35 * u + 0.9 * float(ease(1.2, 5.2, u))


def lantern_room(m, u):
    weather(m, u, "clear")
    m.uniforms["storm"] = float(way(u, (0, 0.78), (5, 0.68)))
    m.uniforms["flash"], m.uniforms["burst"] = 0.2, LENS + V(0, 0.2, 2.2)
    a = spin(u)
    lens(m, a, 1.0)
    o, v = D + V(-1.75, 0, -0.35), D + V(1.75, 0, -0.35)
    shy = float(1 - ease(0.8, 1.3, u))                        # спершу затуляється від світла
    warm = float(ease(1.3, 1.9, u))
    out = float(ease(3.0, 3.6, u))
    pose(m, u, marko, o, 0.75, feet=planted(marko, o, 0.6), turn=0.35 * (1 - out) - 0.05, nod=-0.1 - 0.05 * warm, lean=-0.05 * shy,
         hands=[lerp(o + V(-0.5, 1.0, 0.35), o + V(-0.7, 2.35 + 0.1 * sin(10 * u), 0.35), out), lerp(o + V(0.55, 2.05, 0.6), LENS + V(-0.98, -0.35 + 0.03 * sin(5 * u), 0.5), warm)],
         expression=mood(u, [(0, "squint"), (1.0, "surprised"), (1.9, "smile"), (3.1, "joy")]), id="герой")
    c = D + V(0.98, 1.15, -0.62)                              # корба збоку тумби
    w = 2.2 * a * 2
    knob = c + V(0.16, 0.3 * cos(w), 0.3 * sin(w))
    k = Kit(m, V(0, 0, 0))
    k.rod(tuple(c - V(0.4, 0, 0)), tuple(c), 0.06, BRASS, SHINY, n=11)
    k.rod(tuple(c), tuple(knob - V(0.16, 0, 0)), 0.04, INK, SHINY, n=9)
    k.rod(tuple(knob - V(0.16, 0, 0)), tuple(knob + V(0.1, 0, 0)), 0.055, "#c8402f", SHINY, n=11)
    pose(m, u, vira, v, -0.75, feet=planted(vira, v, -0.6), turn=-0.3 * (1 - out) + 0.05, nod=-0.05, lean=0.08,
         hands=[knob + V(0.05, 0.0, 0.05), lerp(v + V(0.5, 1.0, 0.35), v + V(0.3, 1.1, 0.5), 0.5)], expression=mood(u, [(0, "smile"), (1.4, "happy"), (3.2, "joy")]), id="віра")


def room_light(L, u):
    a = spin(u)
    for s in (0, 1):
        d = V(sin(a + s * pi), 0.02, cos(a + s * pi))
        L.beam(LENS + 0.8 * d, d, 26, 0.6, 3.4, (1.0, 0.86, 0.48), 0.6)
    L.glow(LENS, 0.7, (1.0, 0.95, 0.74), 0.8)
    L.glow(LENS, 2.6, WARM, 0.3)
    return np.array((0.72, 0.86, 1.0)) * 0.3 * float(np.exp(-9 * (u - 0.55))) if 0.55 < u < 0.9 else None


# ---------- C: сам у темряві / човен знаходить дорогу ----------
def small(m, u):
    g["upper"](m, 9.7 + 0.3 * u)


def boat_at(u):
    return B + V(-18.6 + 0.4 * u + 0.6 * float(ease(2.0, 4.0, u)), -1.5 + 0.1 * sin(2.3 * u), 0.2)


FOUND = 1.35


def aim_at(u):
    """Куди дивиться промінь: проходить повз і повертається до човна."""
    core = TW + V(0, 8.2, 0)
    far = V(-16, -2.0, -15)
    near = boat_at(u) + V(0.2, 1.2, 0) - core
    d = lerp(far, near, float(ease(0.35, FOUND, u)))
    return core, d / np.linalg.norm(d)


def found_boat(m, u):
    weather(m, u, "rain", power=float(way(u, (0, 0.8), (4, 0.35))))
    lit = float(ease(FOUND - 0.35, FOUND + 0.1, u))
    m.uniforms["storm"] = 0.8 - 0.14 * lit
    c = boat_at(u)
    m.uniforms["flash"], m.uniforms["burst"] = 0.24 * lit, c + V(1.6, 3.0, 2.0)
    g["lighthouse"](m, 30.0)
    g["spark"](m, TW + V(0, 8.22, 0), 2.4)
    R = roll(0.07 * sin(2.3 * u + 1))
    places.boat(Kit(m, c, s=1.35, R=R), "#2f8f8a", sail=False)
    # сірий піджак веслує; портфель намок і лежить на носі
    seat = c + V(-0.55, 1.02, 0)
    hope = float(ease(FOUND + 0.1, FOUND + 0.5, u))
    row = sin(4.2 * u)
    face = rot(-0.55)                                         # веслярі сидять спиною до носа
    hand = seat + face @ V(0.12, 0.68 + 0.08 * cos(4.2 * u), 0.62 + 0.16 * row)
    wave = float(ease(FOUND + 0.6, FOUND + 0.95, u))
    g["perch"](m, u, grey, seat, -0.55, swing=0.0, turn=float(way(u, (0, 0.1), (FOUND, 0.1), (FOUND + 0.5, 0.75))), nod=0.14 - 0.26 * hope, lean=0.12 * (1 - hope),
               hands=[hand + face @ V(-0.22, 0.02, 0), lerp(hand + face @ V(0.12, 0, 0), seat + face @ V(0.72, 2.1 + 0.12 * sin(10 * u), 0.25), wave)], expression=mood(u, [(0, "scared"), (FOUND + 0.05, "surprised"), (FOUND + 0.75, "joy")]), id="сірий")
    k = Kit(m, V(0, 0, 0))
    grip, blade = hand + face @ V(-0.3, 0.02, 0), c + V(-0.5 - 0.5 * row, 0.05, 2.0)
    k.rod(tuple(grip), tuple(blade), 0.045, WOOD, PLANKS, n=9)
    k.soft(*blade, 0.16, 0.5, 0.08, WOOD, PLANKS, e=0.4, n=13, rows=8, R=tilt(0.75))
    g["briefcase"](m, c + R @ V(1.35, 1.95, 0), 0.5, 0.75)
    for i in range(14):                                       # піна під бортом
        w = (0.7 * u + 0.618 * i) % 1
        m.air.emit(V(c[0], -1.45, c[2]) + V(2.3 - 5 * w, 0.05 + 0.12 * sin(pi * w), 1.0 + 0.3 * (i % 3)), 0.22, 0.45 * sin(pi * w), 2, i)
    for spec, p, yaw, name in ((marko, B + V(-10.2, 0.05, -2.3), -0.9, "герой"), (vira, B + V(-9.4, 0.05, -0.9), -0.9, "віра")):
        s = 1 if name == "герой" else -1
        pose(m, u, spec, p, yaw, feet=planted(spec, p, yaw), nod=-0.05, hands=[p + V(-0.4, 2.35 + 0.12 * sin(10 * u + s), 0.5 * s), p + V(-0.35, 1.05, 0.4)], expression="joy", id=name)


def sea_light(L, u):
    core, d = aim_at(u)
    lit = float(ease(FOUND - 0.35, FOUND + 0.1, u))
    L.beam(core, d, 24, 0.4, 3.0, (1.0, 0.86, 0.48), 1.25)
    L.beam(core, d * V(-1, -0.2, -1), 20, 0.4, 3.0, (1.0, 0.86, 0.48), 0.7)
    L.glow(core, 0.95, (1.0, 0.95, 0.74), 1.1)
    L.glow(core, 3.2, WARM, 0.45)
    L.glow(boat_at(u) + V(0, 1.6, 0), 2.4, WARM, 0.2 * lit)


def cam(base, *rows):
    return keys(base, 0, *rows)


blink = lambda u: 10.1 + 0.85 * (u % 1.0)                     # перекреслена батарейка блимає
cold = dict(light="cold", rim=0.12)
pieces = [
    ("story", 0, 7),
    New("A", 5.0,
        (shelter, cam(A, (-0.3, (1.3, 1.7, 6.0), (0.35, 1.35, 0.3), 62), (2.5, (1.25, 1.68, 5.7), (0.38, 1.32, 0.3), 61.5), (5.3, (1.2, 1.65, 5.4), (0.42, 1.3, 0.3), 61)), shelter_light),
        (together, cam(Q, (-0.3, (0.5, 1.85, 7.8), (0.0, 1.85, -0.4), 62), (2.6, (0.35, 1.9, 8.05), (0.0, 1.92, -0.4), 62.5), (5.3, (0.2, 1.95, 8.3), (0.0, 2.0, -0.4), 63)), together_light),
        clock=lambda u: 6.92 + 0.08 * u, words=("Ще мить — і згасне", "Камінь за каменем"),
        look={0: dict(cold, shadow=(tuple(A), 11)), 1: dict(cold, shadow=(tuple(Q), 12))}),
    ("story", 7, 11),
    New("B", 5.0,
        (dead_battery, cam(A, (-0.3, (-0.7, 1.6, 6.6), (0.15, 1.22, 0.3), 62), (2.5, (-0.7, 1.6, 6.6), (0.15, 1.22, 0.3), 62), (5.3, (-0.7, 1.6, 6.6), (0.15, 1.22, 0.3), 62)), None),
        (lantern_room, cam(D, (-0.3, (-0.5, 2.0, 7.6), (0.05, 2.15, -0.6), 64), (2.5, (0.0, 2.05, 7.9), (0.05, 2.2, -0.6), 64.5), (5.3, (0.5, 2.1, 8.3), (0.05, 2.25, -0.6), 65)), room_light),
        clock=blink, words=("Навколо — лише темрява", "Уже не згасне"),
        look={0: dict(cold, shadow=(tuple(A), 11)), 1: dict(cold, shadow=(tuple(D), 13), rim=0.15)}),
    New("C", 4.0,
        (small, cam(A, (-0.3, (0.3, 2.2, 15.0), (-0.6, 0.6, 0), 66), (2.0, (0.3, 2.2, 15.0), (-0.6, 0.6, 0), 66), (4.3, (0.3, 2.2, 15.0), (-0.6, 0.6, 0), 66)), None),
        (found_boat, cam(B, (-0.3, (-26.0, 1.2, 6.6), (-18.0, 1.55, 1.0), 64), (2.0, (-25.7, 1.25, 6.6), (-17.7, 1.7, 1.0), 64), (4.3, (-25.3, 1.3, 6.6), (-17.3, 1.86, 1.0), 64)), sea_light),
        clock=blink, words=("І нікому посвітити", "Хтось знайде дорогу додому"),
        look={0: dict(cold, shadow=(tuple(A), 13)), 1: dict(cold, shadow=(tuple(B + V(-15, 0, -1)), 15))}),
    ("story", 11, 16),
]
globals().update(longer(g, pieces, lamp_room, (marko, grey, vira)))
