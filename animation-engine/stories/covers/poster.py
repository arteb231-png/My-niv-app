"""The words on the posters: python stories/covers/poster.py WIDTH  ->  stories/covers/out/cover-*.jpg (1080 x 1920)

The words and the faces lie inside the middle 3:4 part (240 <= y <= 1680): that is what a profile grid shows.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

here = Path(__file__).resolve().parent
INK, YELLOW, WHITE, RED = "#130d1c", "#ffd23c", "#ffffff", "#d92b22"
NAMES = {
    1: ("cover-1-treiler", "ЧАСТИНА 1", ("ДІМ — БРАТОВІ,", WHITE), ("МЕНІ — ТРЕЙЛЕР!", YELLOW)),
    2: ("cover-2-zamky", "ЧАСТИНА 2", ("ПОМІНЯЛИ", WHITE), ("МОЇ ЗАМКИ!", YELLOW)),
    3: ("cover-3-final", "ЧАСТИНА 3 · ФІНАЛ", ("ПІДРОБИЛИ", WHITE), ("МІЙ ПІДПИС!", YELLOW)),
    4: ("cover-film", "УВЕСЬ ФІЛЬМ", ("ЦЕ МІЙ ДІМ!", YELLOW)),
}
WIDE, HIGH = 960, 148  # the widest line and the tallest letters


def font(size):
    f = ImageFont.truetype(str(here.parents[1] / "engine/fonts/Nunito.ttf"), size)
    f.set_variation_by_name("Black")
    return f


def line(text, colour, size):
    """A line of letters with an ink edge and an ink side below, as if cut from a thick board."""
    f, edge, deep = font(size), round(size * 0.13), round(size * 0.1)
    a, b, c, d = f.getbbox(text, stroke_width=edge)
    im = Image.new("RGBA", (c - a + 4, d - b + deep + 4))
    draw = ImageDraw.Draw(im)
    for y in range(deep, -1, -1):
        draw.text((2 - a, 2 - b + y), text, font=f, fill=INK, stroke_width=edge, stroke_fill=INK)
    draw.text((2 - a, 2 - b), text, font=f, fill=colour)
    return im


def fit(text, colour):
    size = HIGH
    while line(text, colour, size).width > WIDE:
        size -= 2
    return line(text, colour, size)


def pill(text):
    f = font(50)
    a, b, c, d = f.getbbox(text)
    w, h = c - a + 76, 84
    im = Image.new("RGBA", (w * 2, h * 2))
    draw = ImageDraw.Draw(im)
    draw.rounded_rectangle((0, 0, 2 * w - 1, 2 * h - 1), 2 * h // 2, fill=INK)
    draw.rounded_rectangle((14, 14, 2 * w - 15, 2 * h - 15), h, fill=RED)
    im = im.resize((w, h), Image.LANCZOS)
    ImageDraw.Draw(im).text(((w - c + a) // 2 - a, (h - d + b) // 2 - b), text, font=f, fill=WHITE)
    return im


def poster(n, width):
    name, tag, *title = NAMES[n]
    im = Image.open(here / ".cache" / f"plain{n}-{width}.png").convert("RGB").resize((1080, 1920), Image.LANCZOS)
    # A little shade under the words, so that they stand out from the roof and the clouds.
    y = np.linspace(0, 1, 1920)[:, None, None]
    a = np.asarray(im, float) * (1 - 0.28 * np.clip((0.36 - y) / 0.2, 0, 1))
    im = Image.fromarray(a.clip(0, 255).astype("u1")).convert("RGBA")
    words = Image.new("RGBA", im.size)
    p = pill(tag)
    words.alpha_composite(p, ((1080 - p.width) // 2, 266))
    top = 342
    for text, colour in title:
        q = fit(text, colour)
        words.alpha_composite(q, ((1080 - q.width) // 2, top))
        top += round(q.height * 0.8)
    words = words.rotate(2.2, Image.BICUBIC, center=(540, 450))
    glow = Image.new("RGBA", im.size, INK)
    glow.putalpha(words.getchannel("A").filter(ImageFilter.GaussianBlur(16)).point(lambda v: v * 0.55))
    im.alpha_composite(glow, (0, 0))
    im.alpha_composite(words)
    (here / "out").mkdir(exist_ok=True)
    im.convert("RGB").save(here / "out" / f"{name}.jpg", quality=94, subsampling=0)


for n in NAMES:
    poster(n, int(sys.argv[1]))
