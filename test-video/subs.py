# Субтитри §15 (v3.1): Inter Black, білий, темна обвідка + м'яка тінь, центр рядка на 70 % висоти.
# python3 -I subs.py <кадри_вхід> <кадри_вихід>  — розмір шрифту від висоти кадру (50 px при 1280)
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FPS = 30
# групи слів від таймінгів озвучки (с, після темпу ×1,04)
SUBS = [("Він п'є", .115, .538), ("вже третю", .538, 1.231), ("чашку", 1.231, 1.615), ("кави.", 1.615, 2.269),
        ("Бачите,", 2.269, 2.846), ("кава", 2.846, 3.115), ("не будить.", 3.115, 3.846), ("Вона лише", 3.846, 4.346),
        ("ховає", 4.346, 4.731), ("втому", 4.731, 5.115), ("на потім.", 5.115, 5.885), ("А потім", 5.885, 6.5),
        ("утома", 6.5, 6.962), ("приходить", 6.962, 7.423), ("уся", 7.423, 7.808), ("разом.", 7.808, 8.526),
        ("Тож —", 8.526, 8.936), ("по четверту.", 8.936, 10.2)]
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
cache = {}
def layer(text, w, h):
    if (text, w, h) in cache: return cache[(text, w, h)]
    k = h / 1280; fnt = ImageFont.truetype(FONT, round(50 * k))
    L = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(L)
    cx, cy = w / 2, h * .70
    # тінь
    sh = Image.new('RGBA', (w, h)); ds = ImageDraw.Draw(sh)
    ds.text((cx, cy + 4 * k), text, font=fnt, anchor='mm', fill=(20, 10, 6, 170), stroke_width=round(6 * k), stroke_fill=(20, 10, 6, 170))
    sh = sh.filter(ImageFilter.GaussianBlur(6 * k))
    L.alpha_composite(sh)
    d.text((cx, cy), text, font=fnt, anchor='mm', fill=(255, 255, 255, 255), stroke_width=round(5 * k), stroke_fill=(42, 29, 23, 255))
    cache[(text, w, h)] = L; return L
for p in sorted(glob.glob(os.path.join(src, 'f*.png'))):
    f = int(os.path.basename(p)[1:5]); t = f / FPS
    im = Image.open(p).convert('RGBA')
    for text, a, b in SUBS:
        if a <= t < b:
            L = layer(text, *im.size)
            # поява за 2 кадри: легкий «підскок» масштабу не робимо — лише прозорість (§15)
            al = min(1, (t - a) * FPS / 2 + .5)
            if al < 1: L = L.copy(); L.putalpha(L.getchannel('A').point(lambda v: int(v * al)))
            im.alpha_composite(L); break
    im.convert('RGB').save(os.path.join(dst, os.path.basename(p)))
