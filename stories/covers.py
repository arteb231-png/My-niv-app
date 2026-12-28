"""Обкладинки 1080x1920 до мультфільмів: та сама 3D-сцена, але своя камера, без субтитрів і з назвою.
.venv/bin/python ../stories/covers.py portals          (з теки animation-engine; ще undo, snooze)
.venv/bin/python ../stories/covers.py portals draft    (швидка проба в out/cover-draft.jpg)

Назва й обличчя лежать у середніх 3:4 кадру, бо сітка профілю в TikTok та Instagram обрізає верх і низ."""

import runpy
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).parent
sys.path.insert(0, str(ROOT.parent / "animation-engine"))
from engine.camera import Shot  # noqa: E402
from engine.core import V  # noqa: E402
from engine.scene import Scene  # noqa: E402

WHITE, YELLOW, INK = "#ffffff", "#ffd21f", "#130d1c"


def portals(g, m):
    """Сонний герой вийшов з дверей просто до єті."""
    S, o = g["S"], g["S"].SNOW
    door = o + V(-0.62, 0.05, -0.7)
    g["EFFECTS"]["portal"].draw(m, door + V(0, 0.15, -0.12), 2.0, s=1.02)
    S.leaf(m, door + V(0, 0, 0.13), open=1.0, colour="#e8f0f4")
    him, yaw = o + V(-1.5, 0.04, 1.7), 0.45
    A = g["rot"](yaw)
    g["pose"](m, 2.0, g["sleepy"], him, yaw, turn=0.3, nod=-0.1, lean=-0.12, id="sleepy", hands=[him + A @ V(-0.72, 3.0, 0.5), him + A @ V(0.8, 2.95, 0.5)], expression=g["mood"](2.0, [(0, "shock")]))
    S.yeti(m, o + V(1.5, 0, 0.3), -0.38, 0.93, 2.0, look=-0.3, look_down=0.2)
    mug = o + V(2.0, 2.45, 1.6)
    for i in range(4):
        q = (1.6 + 0.25 * i) % 1
        m.air.emit(mug + V(0.1 * np.sin(6 * q + i), 0.35 + 0.8 * q, 0), 0.1 + 0.18 * q, 0.35 * (1 - q), 2, i)
    m.air.snow(m.eye, 2.0, count=260, span=16)


def undo(g, m):
    """У хлопця в голові LOADING, а за спиною оператор із Ctrl+Z."""
    S = g["S"]
    head, _ = g["play_boy"](m, 7.0)
    g["play_crew"](m, 1.0)
    c = V(2.25, 4.36, 0.6)
    S.loading(S.thought(m, c, g["_facing"](m, c), 0.81, 7.0, tail=head + V(-0.1, 0.55, 0), screen="#22305a"), 7.0)


def snooze(g, m):
    """Хвилини летять з будильника в банку, поки хлопець спить."""
    S = g["S"]
    g["animate"](m, 2.05)
    src, dst = S.CLOCK + V(-0.1, 0.85, 0.3), S.CLOCK + V(1.0, 0.75, 0.5)
    for i in range(9):  # дуга над будильником густіша, ніж у русі
        u = (i + 0.5) / 9
        S.minute(m, g["mix"](src, dst, u) + V(0.22 * np.sin(2.4 * i), 5.2 * u * (1 - u) + 0.12 * np.cos(3 * i), 0.25 + 0.15 * np.sin(5 * i)), g["rot"](0.7 * np.sin(2 * i)) @ g["tilt"](0.6 * np.cos(3 * i)), 1.1)


COVERS = {
    # назва: (малюнок, кадр і світло звідки, початок координат, камера: око, ціль, кут; рядки: текст, колір, ширина; верх і нахил назви)
    "portals": (portals, "snow", lambda g: g["S"].SNOW, ((0.05, 3.2, 12.2), (0.05, 3.35, 0.5), 45), [("УСІ ДВЕРІ –", WHITE, 820), ("ПОРТАЛИ!", YELLOW, 900)], 265, 3),
    "undo": (undo, "take", lambda g: V(0, 0, 0), ((2.3, 3.5, 9.6), (2.1, 3.75, 0.4), 47), [("ЗАБУВ, НАВІЩО", WHITE, 900), ("ПРИЙШОВ?", YELLOW, 780)], 262, 3),
    "snooze": (snooze, "take", lambda g: V(0, 0, 0), ((-2.3, 3.1, 7.8), (-2.32, 3.1, -2.0), 48), [("ЩЕ П’ЯТЬ", WHITE, 740), ("ХВИЛИНОК…", YELLOW, 930)], 265, 3),
}


def line(text, colour, width):
    """Рядок назви потрібної ширини: жирна обводка, об'єм знизу й тінь."""
    font = ImageFont.truetype(str(ROOT.parent / "animation-engine/engine/fonts/Nunito.ttf"), 400)
    font.set_variation_by_name("Black")
    box = font.getbbox(text)
    s = width / (box[2] - box[0])
    font = ImageFont.truetype(font.path, round(400 * s))
    font.set_variation_by_name("Black")
    size, x0 = font.size, font.getbbox(text)
    edge, deep = max(10, round(size * 0.085)), round(size * 0.07)
    pad = edge + 40
    w, h = x0[2] - x0[0] + 2 * pad, x0[3] - x0[1] + 2 * pad + deep
    at = pad - x0[0], pad - x0[1]
    tile = Image.new("RGBA", (w, h))
    shade = Image.new("RGBA", (w, h))
    ImageDraw.Draw(shade).text((at[0], at[1] + deep + 12), text, font=font, fill=(10, 4, 20, 150), stroke_width=edge, stroke_fill=(10, 4, 20, 150))
    tile.alpha_composite(shade.filter(ImageFilter.GaussianBlur(12)))
    d = ImageDraw.Draw(tile)
    for i in range(deep, -1, -2):
        d.text((at[0], at[1] + i), text, font=font, fill=INK, stroke_width=edge, stroke_fill=INK)
    d.text(at, text, font=font, fill=colour)
    return tile, pad, x0[3] - x0[1]


def title(picture, rows, top, angle):
    """Назва по центру: рядки один під одним, трохи нахилені."""
    layer = Image.new("RGBA", picture.size)
    y = top
    for text, colour, width in rows:
        tile, pad, high = line(text, colour, width)
        layer.alpha_composite(tile, ((picture.width - tile.width) // 2, y - pad))
        y += high + 62
    layer = layer.rotate(angle, Image.BICUBIC, center=(picture.width // 2, (top + y) // 2))
    picture.alpha_composite(layer)
    box = layer.getchannel("A").point(lambda a: 255 * (a > 200)).getbbox()
    print("назва займає", box)
    return picture


def main():
    name, draft = sys.argv[1], "draft" in sys.argv
    from engine.renderer import Renderer

    draw, shot, place, (eye, aim, fov), rows, top, angle = COVERS[name]
    g = runpy.run_path(str(ROOT / name / "scene.py"))
    film, o = g["scene"], place(g)
    base = next(s for s in film.shots if s.name == shot)
    keys = [(t, tuple(o + V(*eye)), tuple(o + V(*aim)), fov) for t in (-1, 0, 1)]
    one = Shot(shot, 0, keys, light=base.light, shadow=base.shadow, sd=base.sd)
    r = Renderer(Scene(1, [one], film.world, lambda m, t: draw(g, m), cast=film.cast, music=0), 540 if draft else 2160)
    frame = cv.resize(r.draw(0, still=True), (1080, 1920), interpolation=cv.INTER_AREA if not draft else cv.INTER_CUBIC)
    picture = title(Image.fromarray(frame[:, :, ::-1]).convert("RGBA"), rows, top, angle).convert("RGB")
    dest = ROOT / name / ("out/cover-draft.jpg" if draft else "cover.jpg")
    picture.save(dest, quality=90 if draft else 95, subsampling=0, optimize=True)
    print(dest)


if __name__ == "__main__":
    main()
