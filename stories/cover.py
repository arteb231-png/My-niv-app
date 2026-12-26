"""Обкладинки до фільмів, 1080×1920: кадр зі сцени з окремою камерою + заголовок.

  /root/animation-engine/film-py cover.py ne-buty            -> ne-buty/cover.jpg
  /root/animation-engine/film-py cover.py ne-buty --draft    швидка проба в половинному розмірі -> ne-buty/out/cover-draft.jpg

Новий фільм: додати рядок у COVERS (секунда фільму, камера, заголовок).
Кадр рендериться у 2160×3840 і зменшується, тому лінії чисті. Заголовок тримається зони
y 180…1560: нижче у стрічці лежать назва й лічильник переглядів.
"""
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ENGINE = Path("/root/animation-engine")
os.environ.setdefault("MESA_SHADER_CACHE_DISABLE", "true")  # старий кеш шейдерів падає на іншому процесорі

name = sys.argv[1]
sys.path[:0] = [str(HERE / name), str(ENGINE)]
os.chdir(HERE / name)

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import engine.renderer as er
from engine.core import unit

WHITE, RED, YELLOW, GREEN = (250, 246, 238), (255, 52, 38), (255, 214, 64), (60, 245, 120)
OSWALD = str(HERE / "ne-buty/fonts/Oswald.ttf")
NUNITO = str(next((ENGINE / "engine/fonts").glob("Nunito*.ttf")))

# t — секунда сцени; eye, look, fov, bank — камера обкладинки;
# lines — (текст, ширина рядка в px, колір, кнопка?), y — верх першого рядка, tilt — нахил заголовка
COVERS = {
    "ne-buty": dict(t=36.5, eye=(0.18, 4.75, -8.6), look=(0.06, 4.96, -4.3), fov=53, bank=-2, font=OSWALD, y=200, tilt=3,
                    lines=[("ГАМЛЕТЕ, СПОЙЛЕР:", 800, WHITE, False), ("ТИ ПОМРЕШ", 980, RED, False)]),
    "dribnyi-shryft": dict(t=61.5, eye=(0.7, 2.3, 4.0), look=(0.1, 3.18, 0.6), fov=64, bank=0, font=OSWALD, y=1165, tilt=2,
                           lines=[("ТИ НАТИСНУВ", 800, WHITE, False), ("ЗГОДЕН", 800, GREEN, True)]),
    "pohoron": dict(t=9.9, eye=(0.35, 2.2, 6.2), look=(-0.74, 2.2, 0.4), fov=50, bank=0, font=NUNITO, y=1190, tilt=2,
                    lines=[("ПРИЙШОВ НА СВІЙ", 860, WHITE, False), ("ПОХОРОН", 960, YELLOW, False)]),
}


def picture(c, width):
    """Кадр без титрів. Персонажі позують за справжньою камерою фільму, міняється лише точка зйомки."""
    f = round(c["t"] * 30)
    if (HERE / name / "build.py").exists():
        import build
        film, r = build.film, build.Renderer(build.film.scene, width)
        build.caption = lambda *a: None
    else:
        import scene as film
        build, r = None, er.Renderer(film.scene, width)
    if hasattr(film, "prepare"):
        film.prepare(film)
    eye, look = np.array(c["eye"], float), np.array(c["look"], float)
    a = np.array([*eye, *unit(look - eye), np.linalg.norm(look - eye), c["fov"], c["bank"]])
    project = er.project
    er.project = lambda _: project(a)
    if build:
        build.project = er.project
    im = r.draw(f, still=True)
    return build.grade(im, f) if build else im


def pop(im):
    """Обкладинку бачать завбільшки з ніготь: трохи світліше й соковитіше за фільм."""
    x = im.astype(np.float32) / 255
    x = x ** 0.86
    y = x @ np.float32([0.0722, 0.7152, 0.2126])
    x = y[..., None] + (x - y[..., None]) * 1.14
    return (np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)


def fit(text, path, width):
    size = 400
    for _ in range(3):
        font = ImageFont.truetype(path, round(size))
        try:
            font.set_variation_by_axes([700 if "Oswald" in path else 900])
        except OSError:
            pass
        size *= width / font.getlength(text)
    return font


def title(c, W, H):
    """Заголовок окремим шаром: товстий контур, тінь, один акцентний колір."""
    k = W / 1080
    layer = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(layer)
    y = c["y"] * k
    for text, width, color, button in c["lines"]:
        font = fit(text, c["font"], width * k)
        l, t, r, b = d.textbbox((0, 0), text, font=font)
        x = (W - (r - l)) / 2 - l
        if button:
            px, py, w = 62 * k, 44 * k, round(13 * k)
            box = (W / 2 - (r - l) / 2 - px, y, W / 2 + (r - l) / 2 + px, y + (b - t) + 2 * py)
            d.rounded_rectangle([box[0] - 9 * k, box[1] - 9 * k, box[2] + 9 * k, box[3] + 9 * k], 30 * k, fill=(4, 8, 10, 255))
            d.rounded_rectangle(box, 22 * k, fill=(8, 30, 20, 255), outline=color, width=w)
            d.text((x, y + py - t), text, font=font, fill=color)
            y = box[3]
        else:
            d.text((x, y - t), text, font=font, fill=color, stroke_width=round(15 * k), stroke_fill=(10, 8, 14))
            y += b - t
        y += 44 * k
    mid = (W / 2, (c["y"] * k + y) / 2)
    layer = layer.rotate(c["tilt"], Image.BICUBIC, center=mid)
    alpha = layer.getchannel("A")
    shade = Image.new("L", (W, H))
    shade.paste(alpha, (0, round(14 * k)))
    halo = alpha.filter(ImageFilter.GaussianBlur(60 * k)).point(lambda v: v * 0.55)
    shade = Image.fromarray(np.maximum(np.array(shade.filter(ImageFilter.GaussianBlur(12 * k))) * 0.85, np.array(halo)).astype(np.uint8))
    return layer, shade


def main():
    draft = "--draft" in sys.argv
    c = COVERS[name]
    W = 540 if draft else 2160
    im = Image.fromarray(pop(picture(c, W))[:, :, ::-1])
    layer, shade = title(c, *im.size)
    im.paste((6, 5, 12), (0, 0), shade)
    im.paste(layer, (0, 0), layer)
    dest = Path("out/cover-draft.jpg" if draft else "cover.jpg")
    if not draft:
        im = im.resize((1080, 1920), Image.LANCZOS)
    im.save(dest, quality=95, subsampling=0)
    print(dest.resolve(), im.size, dest.stat().st_size // 1024, "КБ")


if __name__ == "__main__":
    main()
