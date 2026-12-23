"""Captions: condensed capitals in short groups, the spoken word lit up."""
from functools import lru_cache
from pathlib import Path

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = str(Path(__file__).parent / "fonts/Oswald-Bold.ttf")
WHITE, AMBER, RED = "#fbf6ec", "#ffb32c", "#ff4a30"
# (text, first word, last word[, colour]); one list per group
R = "r"
GROUPS = [
    [("ТЕБЕ", 0, 0), ("СПАЛЯТЬ,", 1, 1, R)], [("ЩОЙНО", 2, 2), ("СЯДЕ", 3, 3), ("ТЕЛЕФОН", 4, 4)], [("У ТЕБЕ", 5, 6), ("4 %", 7, 8, R)], [("СЕРЕДНЬОВІЧЧЯ", 9, 9)],
    [("ВИШОК", 10, 10), ("НЕМАЄ,", 11, 11)], [("А", 12, 12), ("ІНТЕРНЕТ", 13, 13), ("Є", 14, 14)], [("НЕ", 15, 15), ("ПИТАЙ", 16, 16)],
    [("УЧОРА", 17, 17), ("ТИ", 18, 18), ("ЩЕ", 19, 19), ("ПРОРОК", 20, 20)], [("ЛІКУЄШ", 21, 21), ("КОРОЛЮ", 22, 22), ("ЗУБ", 23, 23)], [("ПОРАДОЮ", 24, 24), ("З", 25, 25), ("ФОРУМУ", 26, 26)],
    [("СТАВИШ", 27, 27), ("МАТ", 28, 28)], [("ЙОГО", 29, 29), ("ЛИЦАРЮ", 30, 30)], [("А", 31, 31), ("ЩО", 32, 32), ("ТУТ", 33, 33), ("БУДЕ", 34, 34)], [("ЧЕРЕЗ", 35, 35), ("700", 36, 36), ("РОКІВ?", 37, 37)],
    [("ПАРКОВКА", 38, 38)], [("КОРОЛЬ", 39, 39), ("ОБРАЗИВСЯ", 40, 40)], [("АЛЕ", 41, 41), ("ПОКИ", 42, 42)], [("ЕКРАН", 43, 43), ("СВІТИТЬСЯ,", 44, 44)], [("ТЕБЕ", 45, 45), ("БОЯТЬСЯ", 46, 46), ("ЧІПАТИ", 47, 47)],
    [("ТРИ", 48, 48, R), ("ВІДСОТКИ", 49, 49, R)], [("ШУКАЄШ", 50, 50), ("ЗАТЕМНЕННЯ,", 51, 51)], [("ЯК", 52, 52), ("У", 53, 53), ("КІНО", 54, 54)], [("БУЛО", 55, 55)], [("ТРИ", 56, 56), ("РОКИ", 57, 57), ("ТОМУ", 58, 58)], [("ДВА", 59, 59, R)],
    [("ЯК", 60, 60), ("ЗАГАСИТИ", 61, 61), ("БАГАТТЯ?", 62, 62)], [("«ВИКЛИЧТЕ", 63, 63), ("ПОЖЕЖНИКІВ»", 64, 64)], [("ОДИН", 65, 65, R)], [("І", 66, 66), ("ТУТ", 67, 67), ("ДОХОДИТЬ:", 68, 68)],
    [("ДЛЯ", 69, 69), ("ІНТЕРНЕТУ", 70, 70)], [("СЬОГОДНІ", 71, 71), ("ЦЕ", 72, 72), ("ІСТОРІЯ", 73, 73)], [("22", 74, 75), ("ЛИПНЯ", 76, 76)], [("НАЙБІЛЬША", 77, 77), ("ПОВІНЬ", 78, 78)], [("ТИСЯЧОЛІТТЯ!", 79, 79)], [("0 %", 80, 80, R)],
    [("КАТ", 81, 81), ("ПІДНОСИТЬ", 82, 82)], [("СМОЛОСКИП", 83, 83)], [("НА", 84, 84), ("НЕБІ", 85, 85), ("АНІ", 86, 86), ("ХМАРИНКИ", 87, 87)], [("А", 88, 88), ("ТИ", 89, 89), ("ЇМ:", 90, 90)], [("ЗАРАЗ", 91, 91), ("ПОЛЛЄ", 92, 92)],
    [("КРАП", 93, 93)], [("І", 94, 94), ("НЕБО", 95, 95), ("ПРОРВАЛО!", 96, 96)], [("ВСІ", 97, 97), ("НА", 98, 98), ("ГОРУ!", 99, 99)], [("І", 100, 100), ("ВОНИ", 101, 101), ("БІЖАТЬ", 102, 102)], [("УСІ", 103, 103)], [("НАВІТЬ", 104, 104), ("КАТ…", 105, 105)],
    [("РАЗОМ", 106, 106), ("ІЗ", 107, 107), ("ТОБОЮ", 108, 108)], [("УРАНЦІ", 109, 109), ("МІСТА", 110, 110), ("НЕМАЄ", 111, 111)], [("А", 112, 112), ("ЛЮДИ", 113, 113), ("Є", 114, 114)], [("ПРОРОЧЕ…", 115, 115)],
    [("А", 116, 116), ("ЩО", 117, 117), ("БУДЕ", 118, 118), ("ЗАВТРА?", 119, 119)], [("НУ", 120, 120), ("Ж", 121, 121), ("БО…", 122, 122)], [("УВІМКНИСЯ…", 123, 123)],
]
BIG = {"0 %"}


@lru_cache(256)
def tile(g, on):
    """One group with the token `on` lit, drawn for a frame 1080 wide."""
    group = GROUPS[g]
    size = 420 if len(group) == 1 and group[0][0] in BIG else 104
    font = ImageFont.truetype(FONT, size)
    gap, pad = size * 0.24, 44
    w = [font.getlength(x[0]) for x in group]
    full = sum(w) + gap * (len(w) - 1)
    k = min(1, 960 / full)
    if k < 1:
        size = int(size * k)
        font = ImageFont.truetype(FONT, size)
        gap = size * 0.24
        w = [font.getlength(x[0]) for x in group]
        full = sum(w) + gap * (len(w) - 1)
    box = (int(full + 2 * pad), int(size * 1.25 + 2 * pad))
    ink = Image.new("L", box, 0)
    d, x = ImageDraw.Draw(ink), pad
    for (s, *_), n in zip(group, w):
        d.text((x, box[1] / 2), s, font=font, fill=255, anchor="lm", stroke_width=max(5, size // 17), stroke_fill=255)
        x += n + gap
    shadow = ink.filter(ImageFilter.GaussianBlur(13))
    a = np.maximum(np.asarray(ink, float), np.minimum(255, np.asarray(shadow, float) * 0.95))
    im = Image.merge("RGBA", [Image.new("L", box, v) for v in (14, 9, 13)] + [Image.fromarray(a.astype("uint8"))])
    top = Image.new("RGBA", box, (0, 0, 0, 0))
    d, x = ImageDraw.Draw(top), pad
    for i, ((s, _, _, *c), n) in enumerate(zip(group, w)):
        d.text((x, box[1] / 2), s, font=font, fill=RED if c else AMBER if i == on else WHITE, anchor="lm")
        x += n + gap
    im = np.asarray(Image.alpha_composite(im, top), float)
    return im


def draw(frame, t, words):
    t = max(t, words[0]["s"] + 0.10)  # the first line stands in the very first frame: it is also the cover of the film
    g = next((i for i in reversed(range(len(GROUPS))) if words[GROUPS[i][0][1]]["s"] <= t + 0.016), None)
    if g is None:
        return
    group = GROUPS[g]
    start, end = words[group[0][1]]["s"], words[group[-1][2]]["e"]
    if t > end + 0.22:
        return
    on = max(i for i, x in enumerate(group) if words[x[1]]["s"] <= t + 0.016)
    H, W = frame.shape[:2]
    u = (t - start) / 0.10
    pop = 0.90 + 0.10 * (1 - (1 - min(1, max(0, u))) ** 3)
    out = 1 - max(0, t - end - 0.12) / 0.10
    im = tile(g, on)
    k = W / 1080 * pop
    w, h = max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k))
    im = cv.resize(im, (w, h), interpolation=cv.INTER_AREA if k < 1 else cv.INTER_LINEAR)
    x, y = (W - w) // 2, int((0.47 if group[0][0] in BIG else 0.735) * H) - h // 2
    x0, x1 = max(0, x), min(W, x + w)
    roi = frame[y : y + h, x0:x1]
    im = im[:, x0 - x : x1 - x]
    a = im[:, :, 3:] / 255 * min(1, max(0, out)) * min(1, 0.35 + max(0, u))
    roi[:] = (roi + a * (im[:, :, 2::-1] - roi)).astype(frame.dtype) if frame.dtype != np.uint8 else np.clip(roi + a * (im[:, :, 2::-1] - roi) + 0.5, 0, 255).astype("uint8")


def check(words):
    """Every word belongs to exactly one group, in order."""
    n = 0
    for g in GROUPS:
        for _, a, b, *_ in g:
            assert a == n and b >= a, (g, n)
            n = b + 1
    assert n == len(words), n
