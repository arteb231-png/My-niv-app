"""Обкладинка 1080x1920: власний кадр без субтитрів і великий заголовок.

cover.py <story> [width]     <story>/cover.py дає frame(shoot) -> BGR-кадр і TITLE; результат - <story>/<story>-cover.jpg
"""
import dataclasses
import runpy
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, "/root/animation-engine")
import engine  # noqa: E402
from engine.renderer import Renderer  # noqa: E402

FONT = Path(engine.__file__).parent / "fonts" / "Nunito.ttf"


def font(size):
    f = ImageFont.truetype(str(FONT), round(size))
    f.set_variation_by_axes([1000])
    return f


def plate(text, size, fill, angle=0.0, stroke=0.13, ink=(22, 16, 30), glow=None):
    """Рядок заголовка: товстий контур, тінь знизу, легкий нахил. RGBA."""
    f, s = font(size), round(size * stroke)
    x0, y0, x1, y1 = f.getbbox(text, stroke_width=s)
    pad = round(size * 0.35)
    im = Image.new("RGBA", (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), (0, 0, 0, 0))
    at = (pad - x0, pad - y0)
    soft = im.copy()
    ImageDraw.Draw(soft).text((at[0], at[1] + size * 0.09), text, font=f, fill=glow or (0, 0, 0, 190), stroke_width=s, stroke_fill=glow or (0, 0, 0, 190))
    im = Image.alpha_composite(im, soft.filter(ImageFilter.GaussianBlur(size * 0.07)))
    d = ImageDraw.Draw(im)
    d.text((at[0], at[1] + size * 0.055), text, font=f, fill=ink, stroke_width=s, stroke_fill=ink)
    d.text(at, text, font=f, fill=fill, stroke_width=s, stroke_fill=ink)
    d.text(at, text, font=f, fill=fill)
    return im.rotate(angle, Image.BICUBIC, expand=True)


def stick(frame, im, cx, cy):
    """RGBA-картинка центром у точці кадру (частки ширини й висоти)."""
    base = Image.fromarray(frame[:, :, ::-1]).convert("RGBA")
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    layer.paste(im, (round(cx * base.width - im.width / 2), round(cy * base.height - im.height / 2)))
    frame[:] = np.asarray(Image.alpha_composite(base, layer).convert("RGB"))[:, :, ::-1]


def hook(frame, *lines):
    """Питання-гачок на перші секунди Shorts: рядки (текст, розмір, висота 0..1), останній жовтий."""
    u = frame.shape[1] / 1080
    for i, (text, size, y) in enumerate(lines):
        stick(frame, plate(text, size * u, (255, 209, 46) if i == len(lines) - 1 else (255, 255, 255)), 0.5, y)


if __name__ == "__main__":
    folder = Path(sys.argv[1]).resolve()
    width = int(sys.argv[2]) if len(sys.argv) > 2 else 1080
    space = runpy.run_path(str(folder / "scene.py"))

    def shoot(animate, shot):
        s = dataclasses.replace(space["scene"], length=1.0, shots=[shot], animate=animate, max_cuts=0, cues=())
        return np.ascontiguousarray(Renderer(s, width, []).draw(0, still=True))

    tools = dict(plate=plate, stick=stick, font=font, W=width, U=width / 1080)
    frame = runpy.run_path(str(folder / "cover.py"))["frame"](space, shoot, tools)
    frame = cv.resize(frame, (1080, 1920), interpolation=cv.INTER_AREA)
    dest = folder / f"{folder.name}-cover.jpg"
    cv.imwrite(str(dest), frame, [cv.IMWRITE_JPEG_QUALITY, 95])
    print(dest)
