"""Covers of the films, 1080x1920: a moment of the story from its own camera, with the title.

    python stories/covers.py            (from the engine folder, all films)
    python stories/covers.py syr        (one film) -> stories/syr/cover.jpg

People, title and joke stay inside the middle 3:4, so a profile grid may crop the cover.
"""

import runpy
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from engine.core import unit  # noqa: E402
from engine.renderer import Renderer  # noqa: E402

INK = (28, 18, 32)
# time in the film, eye, aim, field of view, title lines with colours, middle of the title
COVERS = {
    "torishnii": (33.8, (0.2, 2.3, 7.6), (0.32, 1.72, 0.4), 54, (("ТОРІШНІЙ", (255, 246, 226)), ("ПОЇЗД", (255, 196, 46))), 1500),
    "spynoiu": (12.6, (-0.84, 2.0, 6.7), (-0.8, 1.62, -0.4), 55, (("СПИНОЮ", (255, 246, 226)), ("ДО СВЯТА", (255, 196, 46))), 1490),
    "syr": (24.6, (4.4, 5.6, 145.8), (0.95, 9.82, 137.4), 66, (("СИР ПІШОВ", (255, 246, 226)), ("САМ", (255, 210, 60))), 1535),
}


def font(size):
    f = ImageFont.truetype(str(HERE.parent / "engine" / "fonts" / "Nunito.ttf"), size)
    f.set_variation_by_axes([1000])
    return f


def picture(name, t, eye, aim, fov, width=2160):
    scene = runpy.run_path(str(HERE / name / "scene.py"), run_name="scene")["scene"]
    d = np.subtract(aim, eye)
    row = np.r_[eye, unit(d), np.linalg.norm(d), fov, 0.0]
    scene.shot(round(t * scene.fps)).spline = lambda *_: row
    frame = Renderer(scene, width, ()).draw(round(t * scene.fps), still=True)
    return Image.fromarray(cv.resize(frame, (1080, 1920), interpolation=cv.INTER_AREA)[:, :, ::-1])


def lettering(im, lines, middle):
    """Thick letters like the captions of the films: ink outline, a hard shadow, a small tilt."""
    layer, ink = Image.new("RGBA", (1080, 1920)), Image.new("L", (1080, 1920))
    a, b = ImageDraw.Draw(layer), ImageDraw.Draw(ink)
    sizes = []
    for text, _ in lines:
        size = 260
        while font(size).getlength(text) > 900:
            size -= 2
        sizes.append(min(size, 215))
    heights = [0.8 * s for s in sizes]
    y = middle - sum(heights) / 2 - 10
    for (text, colour), size, h in zip(lines, sizes, heights):
        at = (540, y + h / 2)
        b.text(at, text, font=font(size), fill=255, anchor="mm", stroke_width=20)
        a.text(at, text, font=font(size), fill=(*colour, 255), anchor="mm")
        y += h + 14 + 34 * any(c in "ЇЙ" for c in lines[-1][0])  # room for the dots
    turn = lambda x: x.rotate(3, Image.Resampling.BICUBIC, center=(540, middle))
    layer, ink = turn(layer), turn(ink)
    dark = Image.new("RGB", im.size, INK)
    y = np.arange(1920)[:, None]
    shade = np.repeat(np.clip((y - 1080) / 700, 0, 1) ** 1.2 * 120, 1080, 1).astype("u1")
    im = Image.composite(dark, im, Image.fromarray(shade))  # calmer picture under the title
    drop = Image.new("L", im.size)
    drop.paste(ink, (0, 16))
    im = Image.composite(dark, im, drop.filter(ImageFilter.GaussianBlur(1)))
    im = Image.composite(dark, im, ink)
    im.paste(layer, (0, 0), layer)
    return im


if __name__ == "__main__":
    for name in sys.argv[1:] or COVERS:
        *view, lines, middle = COVERS[name]
        lettering(picture(name, *view), lines, middle).save(HERE / name / "cover.jpg", quality=95, subsampling=0)
        print(name)
