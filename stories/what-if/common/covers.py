"""Covers for the three episodes: scenes staged for one picture, with a big title.

Run from the engine folder: xvfb-run -a python <this file> <1-moon|2-ant|3-sun> <picture.jpg> [540|1080|2160]
"""

import runpy
import sys
from math import cos, pi, sin
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(Path.cwd())]
from acting import NS, ZS, zoia, zoia_air
from cast import ZENON, robot
from city import _ship, eyes, moon
from engine.camera import Shot
from engine.characters import pose
from engine.core import V, eye3, roll, rot, tilt, unit
from engine.export import _font
from engine.lighting import SUNS
from engine.scene import Scene
from kit import GLOW, child, orb, placed, reset, stamp, tube
from winter import breath, earmuffs, scarf, sun, turned_to, zzz

T = 1.0  # any moment without a blink


def shoes(p, yaw):
    return [(p + ZS * (rot(yaw) @ V(0.23 * d, 0, 0.056 * d)), 0, rot(yaw)) for d in (-1, 1)]


def sky_spot(eye, x, y, far=60.0):
    """A point far behind the roof: x to the right, y up, as seen from the camera."""
    return np.asarray(eye, float) + far * unit(V(-x, y, 1.0))


def sling_scarf(m, p, R, s, c):
    a = np.linspace(0, 2 * pi, 25)
    tube(m, [p + s * (R @ V(0.62 * cos(x), -0.52, 0.60 * sin(x))) for x in a], 0.11, c, n=11)
    tube(m, [p + s * (R @ V(0.30, -0.52, 0.58)), p + s * (R @ V(0.36, -0.95, 0.76))], [0.10, 0.13], c, n=11)


# ---------- 1 ----------
def moon_cover(ep):
    her = ep["HER"]
    eye, aim = her + V(0.2, 1.35, -4.3), her + V(0.05, 2.35, 0)

    def act(m, t):
        reset(m, level=14.0, lamps=1.0, storm=0.42)
        c = sky_spot(eye, 0.0, 0.60)
        r = 21.5
        G = turned_to(c, eye)
        moon(m, c, r, G)
        eyes(m, c, r, G, "shock", t, (0.0, -0.8), 1.15)
        hold = (V(0.98, 2.15, 0.45), V(0.25, 1.0, 0.1), V(-0.1, 0.0, 1.0))
        zoia(m, t, her, hold, "joy", pi - 0.10, 1.0, V(-0.95, 2.45, 0.25), nod=-0.10, feet=shoes(her, pi))
        robot(m, t, her + V(1.35, 2.0, 0.9), rot(pi + 0.25) @ roll(-0.12), "shock", 0.72, [V(-0.95, 0.75, 0.3), V(0.95, 0.75, 0.3)])
        for i, (x, z, a) in enumerate(((-22, 46, 0.4), (15, 60, 2.6))):
            stamp(m, _ship, her * V(1, 0, 1) + V(x, 13.4, z), rot(a) @ roll(0.16 - 0.3 * i), 1.3)

    return act, Shot("cover", 0.0, [(0, eye, aim, 62, -4), (2, eye, aim, 62, -4)], light="cover_night", shadow=((0, 14, -8), 42)), ("МІСЯЦЬ", "БЛИЖЧЕ?")


# ---------- 2 ----------
def ant_cover(ep):
    surf, big, stand, ant = ep["SURF"], ep["BIG"], ep["STAND"], ep["ant"]
    her = surf + V(0.3, 0, -1.2)
    eye, aim = her + V(-0.3, 1.5, -4.9), her + V(-0.3, 1.5, -4.9) + 5.6 * unit(V(0.3, 0.12, 4.9))

    def act(m, t):
        reset(m, lamps=1.0, level=-500.0)
        head, H = zoia_air(m, t, her + V(0, 0.15, 0), rot(pi - 0.1), (V(0.80, 2.45, 0.45), V(0.2, 1, 0.1), V(0, 0, 1)), V(-0.95, 2.5, 0.35), "shock", nod=-0.05)
        for i in range(7):
            a = 0.9 * i
            orb(m, head + H @ V(0.34 * sin(a), 0.46 + 0.03 * (i % 2), 0.30 * cos(a)), (0.20, 0.11, 0.18), "#ecd2ae", n=11)
        for i in range(16):
            a = 2.4 * i
            orb(m, her + V((1.3 + 0.35 * (i % 4)) * sin(a), 0.02, (1.3 + 0.35 * (i % 4)) * cos(a)), 0.09 + 0.04 * (i % 3), "#ecd2ae", n=11)
        q = surf + V(2.25, -0.2, 1.5)
        stamp(m, ep["_sugar"], q, rot(0.5) @ tilt(0.12), 0.8)
        ant(m, t, q + V(0, 1.45, 0), pi - 0.3, 1.0)
        ep["cup"](m, ep["CUP"], rot(-0.6), ep["CUP_S"], 0.86)
        spot = eye + 88 * unit(V(0.05, 0.385, 1.0))  # where his head has to be

        def body(n):
            A = rot(pi)
            return pose(n, t, ZENON, V(0, 0, 0), pi, lean=0.30, nod=0.40, hands=[NS * (A @ V(-0.75, 2.5, 0.6)), NS * (A @ V(0.75, 2.5, 0.6))], id="zenon", expression="shock")

        head = body(child(m))[0]
        placed(m, eye3, spot - big * head, body, big)

    return act, Shot("cover", 0.0, [(0, eye, aim, 66, 0), (2, eye, aim, 66, 0)], light="kitchen", shadow=((0, 30, 20), 110)), ("МАЛА,", "ЯК МУРАХА?")


# ---------- 3 ----------
def sun_cover(ep):
    her = ep["HER"]
    eye, aim = her + V(0.2, 1.35, -4.3), her + V(0.05, 2.35, 0)

    def act(m, t):
        reset(m, lamps=1.0, frost=1.0, storm=0.80, power=0.55)
        c = sky_spot(eye, 0.03, 0.47)
        r = 12.0
        G = turned_to(c, eye)
        sun(m, t, c, r, G, "sleep", cap=1.0, rays=0.0)
        zzz(m, t, c, r, G)
        hold = (V(0.98, 1.65, 0.55), V(0.15, 1.0, 0.0), V(-0.1, 0.1, 1.0))
        head, H = zoia(m, t, her, hold, "scared", pi - 0.10, 0.0, V(-0.50, 1.75, 0.75), feet=shoes(her, pi))[:2]
        earmuffs(m, head, H)
        scarf(m, head, H, "#22b8c4", t)
        breath(m, t, head, H)
        p, R = her + V(1.35, 2.0, 0.9), rot(pi + 0.25) @ roll(-0.12)
        robot(m, t, p, R, "worry", 0.72, [V(-0.55, -0.1, 0.75), V(0.55, -0.1, 0.75)])
        sling_scarf(m, p, R, 0.72, "#f04e6e")
        rng = np.random.default_rng(12)
        for x, y, z, s in rng.uniform((-0.36, -0.2, 2.6, 0.5), (0.36, 1.0, 9.0, 1.0), (150, 4)):
            if y > 0.36 or x > 0.24:  # snow, but not on her face
                orb(m, eye + z * V(-x, y, 1.0), 0.012 * z ** 0.6 * s, "#e6eefa", n=11, k=GLOW)

    return act, Shot("cover", 0.0, [(0, eye, aim, 62, 4), (2, eye, aim, 62, 4)], light="cover_night", shadow=((0, 14, -8), 42)), ("ВИМКНУТИ", "СОНЦЕ?")


COVERS = {"1-moon": moon_cover, "2-ant": ant_cover, "3-sun": sun_cover}


# ---------- the title ----------
def words(size, lines, top=0.655, width=0.90):
    """White question, big yellow answer, all inside the part of the picture that no app covers."""
    W, H = size
    out = Image.new("RGBA", size)
    y = top * H
    for text, colour, share in (("А ЩО, ЯКЩО…", "#ffffff", 0.62), *((s, "#ffe23d", width) for s in lines)):
        font = _font(200, text)
        px = min(200 * share * W / font.getlength(text), 0.105 * H)
        font = _font(int(px), text)
        box = font.getbbox(text)
        w = int(0.085 * px) + int(0.004 * W)
        x = (W - font.getlength(text)) / 2
        shade = Image.new("RGBA", size)
        ImageDraw.Draw(shade).text((x + 0.03 * px, y - box[1] + 0.07 * px), text, font=font, fill="#130d1c", stroke_width=w, stroke_fill="#130d1c")
        out.alpha_composite(shade)
        ImageDraw.Draw(out).text((x, y - box[1]), text, font=font, fill=colour, stroke_width=w, stroke_fill="#130d1c")
        y += box[3] - box[1] + 0.17 * px + w
    return out.rotate(2.5, Image.BICUBIC, center=(W / 2, (y + top * H) / 2))


def main(name, dest, width="2160"):
    from engine.renderer import Renderer

    SUNS["cover_night"] = ((0.45, 0.45, -0.75), 0.0, 0.94)
    ep = runpy.run_path(str(HERE.parent / name / "scene.py"))
    act, shot, lines = COVERS[name](ep)
    old = ep["scene"]
    scene = Scene(length=2.0, fps=30, shots=[shot], world=old.world, animate=act, cast=old.cast, signs=old.signs, shader=old.shader)
    im = Renderer(scene, int(width)).draw(round(T * 30), still=True)
    im = Image.fromarray(im[:, :, ::-1]).resize((1080, 1920) if int(width) > 540 else (540, 960), Image.LANCZOS)
    im = im.convert("RGBA")
    im.alpha_composite(words(im.size, lines))
    im.convert("RGB").save(dest, quality=95, subsampling=0)


if __name__ == "__main__":
    main(*sys.argv[1:])
