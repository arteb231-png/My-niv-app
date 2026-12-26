"""Covers for the four single films: scenes staged for one picture, with a big title.

Run from the engine folder: xvfb-run -a python <this file> <time-stop|earth-brake|no-friction|through-earth> <picture.jpg> [540|2160]
The covers of the series are in what-if/common/covers.py.
"""

import runpy
import sys
from math import sin
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(Path.cwd())]
from cover_title import words
from engine.camera import Shot
from engine.characters import measure
from engine.characters.presets import girl, granny, hero, kozak, teacher, wife
from engine.core import V, eye3, roll, rot, tilt, unit, up
from engine.scene import Scene

T = 1.0  # any moment without a blink


def shot(eye, aim, fov, bank=0.0, **kw):
    return Shot("cover", 0.0, [(0, eye, aim, fov, bank), (2, eye, aim, fov, bank)], **kw)


# ---------- three seconds ----------
def time_stop(ep):
    from film import person
    from kit import placed, snowfall, still, watch

    lane, tau = ep["LANE"], ep["HELD"]
    boy = V(-4.0, 0, 3.0)
    eye, aim = boy + V(-0.52, 1.75, 4.4), boy + V(-0.45, 2.35, 0)

    def act(m, t):
        snowfall(m, tau)
        ep["lump"](m, tau)
        person(m, tau, granny, lane + V(0.2, 0, 0.9), 0.0, hands=[V(-0.52, 1.34, 0.42), V(0.5, 1.2, 0.3)], expression="happy")
        ep["passers"](m, tau)
        hand = V(0.40, 2.82, 0.5)
        size = measure(hero).size
        person(m, t, hero, boy, -0.1, "boy", [V(-0.75, 1.75, 0.45), hand], turn=0.0, nod=-0.05, bank=0.06, expression="joy")
        R = rot(0.05) @ tilt(-0.12)
        placed(m, 1.65 * R, boy + size * (rot(-0.1) @ hand) + V(0.0, 0.42, 0.22), lambda n: watch(n, V(0, 0, 0), eye3, 0.0) or (V(0, 0, 0), eye3))
        still(m, tau, awake=boy, tall=4.8, keep=1.3, ring=False)

    return act, shot(eye, aim, 60, 3, light="dawn", shadow=((-6, 0, 0), 15)), "А ЯКБИ ТИ МІГ", ("ЗУПИНИТИ", "ЧАС?")


# ---------- the brake of the planet ----------
def earth_brake(ep):
    from props import RP, SPACE, knob, lever, on_planet, planet, stamp

    top = SPACE + up * RP * 1.03
    eye, aim = top + V(0.2, 1.6, 5.9), top + V(0.2, 1.75, 0)

    def act(m, t):
        m.uniforms.update(space=1.0)
        planet(m, 0.6)
        for name, lat, lon, s in (("house", 1.24, -2.0, 0.3), ("house2", 1.22, 2.0, 0.3)):
            p, R = on_planet(lat, lon, -0.1)
            stamp(m, name, p, R, s)
        for i in range(14):
            p, R = on_planet(0.75 + 0.3 * ((i * 0.618) % 1), -1.5 + 3 * i / 13, -0.1)
            stamp(m, "pine", p, R, 0.2 + 0.09 * ((i * 0.37) % 1))
        o = top + V(-0.25, -0.05, 0)
        lever(m, 0.4, o)
        K = knob(0.4, o) + V(0, 0, 0.12)
        size = measure(kozak).size
        grip = V(0.0, 3.42, 0.35)
        R = roll(1.05) @ rot(0.15)
        feet = [(size * V(-0.2, 0.05, 0.3), None), (size * V(0.2, 0.05, -0.3), None)]
        ep["placed"](m, R, K - R @ (size * grip), lambda n: ep["person"](n, t, kozak, (0, 0, 0), 0, "petro", [grip - V(0.16, 0, 0), grip + V(0.16, 0, 0)], feet=feet, expression="shock"))
        for i, (spec, x, y, z, a, face) in enumerate(((teacher, -1.5, 4.75, -2.2, 1.2, "shock"), (girl, 1.6, 4.5, -2.0, 1.3, "joy"))):
            ep["fly"](m, t, spec, top + V(x, y, z), a, 0.4, face, k=i)
        for i, (n, x, y, z, s) in enumerate((("hat", 0.45, 4.35, 0, 0.6), ("bun", 1.6, 2.75, 0.8, 1.0), ("bun", -1.3, 2.85, 0.6, 1.0), ("bun", -0.95, 3.55, 0.3, 0.9))):
            ep["tumble"](m, n, top + V(x, y, z), t, 1.3 * i, s)

    return act, shot(eye, aim, 60, -4, light="noon", shadow=(tuple(top), 9)), "КОЗАК ЗУПИНИВ", ("ЦІЛУ", "ПЛАНЕТУ")


# ---------- no friction ----------
def no_friction(ep):
    home, valve_at = ep["HOME"], ep["VALVE"]
    eye, aim = home + V(0.6, 2.0, 4.9), home + V(0.62, 1.95, 0)

    def act(m, t):
        ep["ice"](m, valve_at, 40)
        ep["at_wheel"](m, t, 0.5, "shock", lean=0.0, turn=-0.45, bank=0.10)
        for i, (spec, x, z, yaw, face) in enumerate(((teacher, -2.0, -3.0, 0.7, "shock"), (wife, 2.6, -3.2, -1.0, "scared"))):
            ep["glide"](m, t, spec, home + V(x, 0, z), yaw, i, face)
        for i, (x, y, z) in enumerate(((-0.75, 3.1, 0.3), (-0.2, 3.65, 0.2), (0.55, 3.55, 0.3))):
            ep["bun"](m, home + V(x, y, z), 0.3 * i, i)

    return act, shot(eye, aim, 60, 5, light="noon", shadow=((1, 0, 4), 8)), "КОЗАК ВИМКНУВ", ("ТЕРТЯ", "НА ЗЕМЛІ")


# ---------- through the Earth ----------
def through_earth(ep):
    p = V(0, -190, 0)
    eye, aim = p + V(0.0, 3.4, 2.95), p + V(0, 0.15, -0.1)

    def act(m, t):
        m.uniforms.update(space=0.0, veil=(0.0, 0.0, 0.0, 0.0))
        ep["dusk"](m, ep["depth_light"](m, float(m.eye[1]), 0))
        m.axis = V(0, 0, 0)
        R = ep["turned_body"]((0.1, -0.75, 0.12))
        head, H = ep["body"](m, t, p, R, [V(-0.95, 2.45, 0.5), V(0.95, 2.45, 0.5)], "shock", kick=1.0)
        for d in (-1, 1):  # the ends of the moustache smoke
            tip = head + H @ V(0.235 * d, -0.255, 0.55)
            for i in range(9):
                u = (i + 0.5) / 9
                m.air.emit(tip + 2.0 * u * unit(V(0.1, 1, -0.4)) + 0.12 * u * V(d + sin(9 * u), 0, 0), 0.05 + 0.30 * u, 0.7 * (1 - u), 3, 0.3 + 0.1 * i)
        ep["dust"](m, t, p, 1)
        ep["stamp"](m, "shovel", p + V(-1.15, 0.2, -2.2), roll(0.6) @ tilt(-0.5), 1.0)
        ep["stamp"](m, "bucket", p + V(1.35, 0.3, -2.0), roll(-0.5) @ tilt(0.6), 1.2)
        ep["glow"](m, p + V(0, -6, -2), 0.35)

    return act, shot(eye, aim, 62, -5, light="evening", shadow=(tuple(p), 8)), "КОЗАК ПРОКОПАВ", ("ЗЕМЛЮ", "НАСКРІЗЬ")


COVERS = {"time-stop": time_stop, "earth-brake": earth_brake, "no-friction": no_friction, "through-earth": through_earth}


def main(name, dest, width="2160"):
    from engine.renderer import Renderer

    ep = runpy.run_path(str(HERE / name / "scene.py"))
    act, view, first, lines = COVERS[name](ep)
    old = ep["scene"]
    scene = Scene(length=2.0, fps=30, shots=[view], world=old.world, animate=act, cast=old.cast, signs=old.signs, shader=old.shader)
    im = Renderer(scene, int(width)).draw(round(T * 30), still=True)
    im = Image.fromarray(im[:, :, ::-1]).resize((1080, 1920) if int(width) > 540 else (540, 960), Image.LANCZOS).convert("RGBA")
    im.alpha_composite(words(im.size, first, lines))
    im.convert("RGB").save(dest, quality=95, subsampling=0)


if __name__ == "__main__":
    main(*sys.argv[1:])
