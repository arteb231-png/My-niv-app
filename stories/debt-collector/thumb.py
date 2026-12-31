"""The YouTube cover, 16:9. python thumb.py <out.png> <second of the pose> [tall]

With "tall" it is 9:16."""

import sys
from pathlib import Path

import cv2 as cv
import fast
import numpy as np
from fast import Fast, base
from town import *  # noqa: F403

# The engine draws 9:16; for the cover its lens becomes 16:9.
_project, _source = base.project, base._code


def wide_project(spline):
    eye, basis, lens, vp, focus = _project(spline)
    return eye, basis, lens, np.array(vp) * np.array([81 / 256, 1, 1, 1])[:, None], focus


TALL = "tall" in sys.argv
if not TALL:
    base.project = wide_project
    base._code = fast._code = lambda *a, **k: _source(*a, **k).replace("vec2(.5625,1.)", "vec2(1.7778,1.)")

seq = Seq("street")
C, G = V(-.72, 0, -8.1), V(2.55, -.25, -9.0)
EYE, LOOK, FOV = V(.45, 2.75, -3.7), V(1.2, 3.02, -9), 42
if TALL:
    C, G = V(-.6, 0, -8.2), V(.74, -.1, -9.7)
    EYE, LOOK, FOV = V(.9, 2.7, -1.3), V(0, 3.62, -8.2), 45
who = {"him", "greg"}


def world(m):
    avenue(m, 5.0)


def animate(m, t):
    night(m, t, snow=.35)
    if "him" in who:
        collector(m, t, [(-2, "ledger_talk")], C, .32, face="smug", react=[beat(-1, to=lambda q: m.eye, face="smug")])
    if "greg" in who:
        act(m, t, cast.greg, [(-2, "gasp")], G, -.55, id="greg", expression="fear", react=[beat(-1, to=C + V(1.2, 3.6, 2.6), face="fear")])


cam = [(x, EYE, LOOK, FOV, -2.0) for x in (0.0, 3.0)]
lamps = [(-.4, 3.8, -5.9, 5.0, 1.0, .74, .42), (3.0, 3.0, -7.0, 3.6, .8, .55, .32)] + list(street_glow())


def stage(place):
    return seq.scene([Shot("cover", 0, cam, light="moonlit", shadow=((0, 0, -9), 12), sd=.3)], place, animate, [cast.collector, cast.greg], lamps)


def words(im, lines, x, y, w):
    """Fat letters with a dark edge and a hard shadow, each line as wide as w."""
    from PIL import Image, ImageDraw, ImageFont
    pic = Image.fromarray(im[:, :, ::-1])
    for text, colour in lines:
        def font(size):
            f = ImageFont.truetype(str(Path(base.__file__).parent.parent / "fonts" / "Montserrat.ttf"), size)
            f.set_variation_by_axes([900])
            return f
        size = int(100 * w / font(100).getlength(text))
        f = font(size)
        edge = max(8, size // 13)
        a, b, c, d = f.getbbox(text)
        for dx, dy, fill, e in ((0, 14, "#0b0820", edge + 4), (0, 0, "#140f2e", edge), (0, 0, colour, 0)):
            ImageDraw.Draw(pic).text((x - a + dx, y - b + dy), text, font=f, fill=fill, stroke_width=e, stroke_fill="#140f2e" if e == edge else "#0b0820")
        y += d - b + int(size * .22)
    return np.array(pic)[:, :, ::-1].copy()


if __name__ == "__main__":
    size = (1080, 1920) if TALL else (1920, 1080)
    big = tuple(2 * x for x in size)  # drawn twice as large for smooth lines
    f = round(float(sys.argv[2]) * 30)
    full = Fast(stage(world), [], big, size, False).draw(f).astype(float)
    bare = Fast(stage(lambda m: None), [], big, size, False)  # no ground, so no shadows: a clean outline of the people
    near = bare.draw(f).astype(float)
    who.clear()
    near = (np.abs(near - bare.draw(f)).max(2) > 10).astype("u1")
    near = cv.morphologyEx(near, cv.MORPH_CLOSE, np.ones((21, 21), "u1"))
    near = cv.morphologyEx(near, cv.MORPH_OPEN, np.ones((11, 11), "u1")).astype(float)
    # The street goes a little darker and softer; a thin warm light stands round the people.
    a = cv.GaussianBlur(near, (0, 0), 1.3)[..., None]
    rim = cv.GaussianBlur(cv.dilate(near, np.ones((9, 9), "u1")), (0, 0), 14)[..., None]
    street = cv.GaussianBlur(full, (0, 0), 1.4) * .86
    street = 255 - (255 - street) * (1 - rim * np.array([.06, .36, .72]))
    im = (255 * (full / 255) ** .86) * a + street * (1 - a)
    im = np.clip(im, 0, 255).astype("u1")
    cv.imwrite(sys.argv[1].replace(".png", "-plain.png"), im)
    im = words(im, [("YOU OWE", "#ffffff"), ("1 PROMISE", "#ffc93a")], *((75, 190, 930) if TALL else (872, 62, 990)))
    cv.imwrite(sys.argv[1], im)
    cv.imwrite(sys.argv[1].replace(".png", ".jpg"), im if TALL else cv.resize(im, (1280, 720), interpolation=cv.INTER_AREA), [cv.IMWRITE_JPEG_QUALITY, 94])
