"""cover.py <story> [draft]: the YouTube Shorts cover, 1080x1920, to <story>/cover.jpg (under 2 MB).

<story>/cover.py stages one still with the cast of the film: animate, KEY (eye, aim, fov), LINES [(text, size, colour, y, tilt)].
"""
import runpy
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, "/root/animation-engine")
from engine.camera import Shot  # noqa: E402
from engine.export import _font  # noqa: E402
from engine.renderer import Renderer  # noqa: E402
from engine.scene import Scene  # noqa: E402

folder, draft = Path(sys.argv[1]).resolve(), "draft" in sys.argv
c = runpy.run_path(str(folder / "cover.py"))
film = c["film"]
eye, aim, fov = c["KEY"]
base = film["scene"].shots[0]
shot = Shot("cover", 0, [(t, eye, aim, fov) for t in (-1, 0, 1, 2, 3)], light=base.light, shadow=c.get("SHADOW", base.shadow), rim=base.rim)
scene = Scene(length=1.0, shots=[shot], world=film["world"], animate=c["animate"], cast=c.get("CAST", film["CAST"]), shader=film["SHADER"])
im = Renderer(scene, 1080 if draft else 2160).draw(0, still=True)
im = cv.resize(im, (1080, 1920), interpolation=cv.INTER_AREA)[:, :, ::-1].astype(np.float32)
H, W = im.shape[:2]

# A dark top for the title and a soft vignette: the face stays the brightest place.
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
top = np.clip(1 - y / (0.40 * H), 0, 1) ** 1.1 * c.get("TOP_DARK", 0.55)
edge = np.clip(np.hypot((x / W - 0.5) * 1.5, (y / H - 0.55) * 1.25) - 0.55, 0, 1) * 0.7
im = im * (1 - np.maximum(top, 0))[:, :, None] + np.array(c.get("TOP_COLOUR", (20, 12, 34)), np.float32) * top[:, :, None]
im *= (1 - edge)[:, :, None]
grey = im.mean(2, keepdims=True)
im = np.clip(grey + (im - grey) * c.get("SATURATION", 1.12), 0, 255)
page = Image.fromarray(im.astype("u1")).convert("RGBA")


def words(text, size, colour, cy, tilt):
    """Thick letters with a side, an ink outline and a soft shadow, as wide as the page allows."""
    font = _font(size, text)
    stroke = max(10, size // 11)
    while font.getlength(text) + 2 * stroke > 0.93 * W:
        size -= 4
        font, stroke = _font(size, text), max(10, size // 11)
    tile = Image.new("RGBA", (W + 400, size * 2), (0, 0, 0, 0))
    at = (tile.width // 2, size)
    d = ImageDraw.Draw(tile)
    deep = size // 13
    for i in range(deep, -1, -1):
        d.text((at[0], at[1] + i), text, font=font, fill="#130d1c", stroke_width=stroke, stroke_fill="#130d1c", anchor="mm")
    light, dark, side = colour
    for i in range(deep, 0, -1):
        d.text((at[0], at[1] + i), text, font=font, fill=side, anchor="mm")
    mask = Image.new("L", tile.size)
    ImageDraw.Draw(mask).text(at, text, font=font, fill=255, anchor="mm")
    box = mask.getbbox()
    u = np.clip((np.arange(tile.height) - box[1]) / (box[3] - box[1]), 0, 1)[:, None, None]
    a, b = (np.array(Image.new("RGB", (1, 1), q).getpixel((0, 0)), np.float32) for q in (light, dark))
    face = np.broadcast_to(a * (1 - u) + b * u, (tile.height, tile.width, 3)).astype("u1")
    tile.paste(Image.fromarray(face), (0, 0), mask)
    tile = tile.rotate(tilt, Image.Resampling.BICUBIC, expand=True)
    pos = (W // 2 - tile.width // 2, round(cy * H) - tile.height // 2)
    layer = Image.new("RGBA", page.size)
    layer.paste(tile, pos, tile)
    dim = Image.new("RGBA", page.size, (10, 6, 20, 0))
    dim.putalpha(layer.getchannel("A").filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * 0.65)))
    return Image.alpha_composite(dim, layer)


for line in c["LINES"]:
    page = Image.alpha_composite(page, words(*line))
page = page.convert("RGB")
dest = folder / ("out/cover-draft.jpg" if draft else "cover.jpg")
q = 95
page.save(dest, quality=q, subsampling=0)
while dest.stat().st_size > 1_900_000:
    q -= 3
    page.save(dest, quality=q, subsampling=0)
print(dest, page.size, f"{dest.stat().st_size / 1e6:.2f} MB, quality {q}")
