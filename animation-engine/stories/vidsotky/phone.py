"""The phone: its pages (drawn here, no real services) and its body."""
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from engine.core import V, eye3, lerp
from people import C, CLOTH, LIGHT, PAGE, PORTAL, STEEL

W, H = 1080, 2340
FONTS = Path(__file__).parent / "fonts"
LOW, FORUM, CHESS, PARK, ECLIPSE, FIRE, CALL, ARTICLE, TYPE, YESTERDAY, OFF, ATLAS, LOW3, LOW2, LOW1, BOOK = range(16)
RED, AMBER, INK, PAPER, GREY, BLUE = "#ff3b2a", "#ffb02e", "#14161c", "#f5f3ee", "#7d818b", "#2f6fe4"


@lru_cache(None)
def F(size, w=500):
    return ImageFont.truetype(str(FONTS / (f"Rubik-{w}.ttf" if w < 900 else "Oswald-Bold.ttf")), size)


def page(bg):
    im = Image.new("RGB", (W, H), bg)
    return im, ImageDraw.Draw(im)


def text(d, xy, s, size, c, w=500, a="lm", **k):
    d.text(xy, s, font=F(size, w), fill=c, anchor=a, **k)


def wrap(d, x, y, s, size, c, w=500, width=880, gap=1.22):
    f, line = F(size, w), ""
    for word in s.split():
        if f.getlength(line + " " + word) > width and line:
            text(d, (x, y), line, size, c, w)
            y, line = y + size * gap, word
        else:
            line = (line + " " + word).strip()
    text(d, (x, y), line, size, c, w)
    return y + size * gap


def status(d, percent, dark=False):
    """The clock always says 13:42."""
    c = "#ffffff" if dark else INK
    text(d, (70, 70), "13:42", 54, c, 500)
    hot = RED if percent <= 4 else c
    text(d, (W - 178, 72), f"{percent} %", 58, hot, 700, "rm")
    d.rounded_rectangle((W - 160, 46, W - 72, 94), 12, outline=hot, width=6)
    d.rounded_rectangle((W - 68, 60, W - 60, 80), 4, fill=hot)
    d.rounded_rectangle((W - 150, 56, W - 150 + max(6, int(68 * percent / 100)), 84), 5, fill=hot)
    x, y = W - 400, 92
    for r, a in ((46, 90), (30, 90), (14, 90)):
        d.arc((x - r, y - r, x + r, y + r), 225, 315, fill=c, width=8)
    d.ellipse((x - 5, y - 10, x + 5, y), fill=c)


def search(d, s, y=190):
    d.rounded_rectangle((50, y, W - 50, y + 130), 65, fill="#ffffff", outline="#d6d3cb", width=4)
    d.ellipse((92, y + 40, 134, y + 82), outline=GREY, width=8)
    d.line((128, y + 78, 148, y + 98), fill=GREY, width=9)
    text(d, (178, y + 66), s, 62, INK, 500)


def card(d, box, r=44, fill="#ffffff"):
    d.rounded_rectangle((box[0] + 4, box[1] + 10, box[2] + 4, box[3] + 14), r, fill="#dedbd2")
    d.rounded_rectangle(box, r, fill=fill)


def low(n=4, line="Батарея сідає", small="Знайдіть зарядку", button="Де?!"):
    im, d = page("#0a0608")
    status(d, n, True)
    d.rounded_rectangle((330, 1050, 720, 1240), 44, outline="#f3ece6", width=18)
    d.rounded_rectangle((734, 1108, 762, 1182), 12, fill="#f3ece6")
    d.rounded_rectangle((358, 1078, 362 + 9 * n, 1212), 3 + 3 * n, fill=RED)
    glow = Image.new("RGB", (W, H), "#000000")
    text(ImageDraw.Draw(glow), (W // 2, 640), f"{n} %", 560, "#b01008", 900, "mm")
    im = Image.fromarray(np.maximum(np.asarray(im), np.asarray(glow.filter(ImageFilter.GaussianBlur(44)))))
    d = ImageDraw.Draw(im)
    text(d, (W // 2, 640), f"{n} %", 560, RED, 900, "mm")
    text(d, (W // 2, 1370), line, 92, "#ffffff", 700, "mm")
    text(d, (W // 2, 1480), small, 64, "#a59b99", 400, "mm")
    d.rounded_rectangle((250, 1600, 830, 1740), 70, fill="#2a2024")
    text(d, (W // 2, 1670), button, 68, "#ffffff", 500, "mm")
    return im


def forum():
    im, d = page("#eceae3")
    status(d, 31)
    search(d, "болить зуб без лікаря")
    card(d, (50, 380, W - 50, 900))
    d.ellipse((100, 430, 200, 530), fill="#6b8f71")
    text(d, (150, 480), "К", 60, "#ffffff", 700, "mm")
    text(d, (226, 455), "король_у_відчаї", 46, INK, 700)
    text(d, (226, 510), "питання", 38, GREY, 400)
    wrap(d, 100, 615, "Болить зуб. Стоматологів ще не винайшли. Що робити?", 74, INK, 700, 880, 1.2)
    card(d, (50, 960, W - 50, 1830), fill="#e6f4e4")
    d.rounded_rectangle((100, 1010, 640, 1086), 38, fill="#2e8b4f")
    text(d, (370, 1049), "НАЙКРАЩА ПОРАДА", 44, "#ffffff", 700, "mm")
    y = wrap(d, 100, 1190, "Нитка. Зуб. Арбалет.", 116, INK, 700, 860, 1.14)
    y = wrap(d, 100, y + 30, "Перевірено на тестеві.", 66, "#4c5560", 400, 860)
    text(d, (100, 1745), "+12 408", 60, "#2e8b4f", 700)
    text(d, (W - 100, 1745), "архів · 2009", 46, GREY, 400, "rm")
    card(d, (50, 1890, W - 50, 2250))
    text(d, (100, 1960), "майстер_Гюнтер", 46, INK, 700)
    wrap(d, 100, 2050, "Дякую, зуба немає. Стіни теж.", 62, INK, 400, 860)
    return im


def chess():
    im, d = page("#23262b")
    status(d, 27, True)
    text(d, (60, 230), "Шаховий рушій", 70, "#ffffff", 700)
    text(d, (60, 312), "глибина 42 · перевага +99", 48, "#9aa3ad", 400)
    n, x0, y0 = 120, 60, 420
    pieces = {(6, 0): "Кр", (5, 0): "Т", (5, 1): "п", (6, 1): "п", (3, 5): "Ф", (2, 6): "С", (6, 7): "Кр", (5, 6): "П", (6, 6): "П", (7, 6): "П"}
    for r in range(8):
        for f in range(8):
            c = "#e9dcc0" if (r + f) % 2 == 0 else "#8a6a4c"
            if (f, r) in ((7, 1), (3, 5)):
                c = "#f2b134"
            d.rectangle((x0 + f * n, y0 + r * n, x0 + f * n + n, y0 + r * n + n), fill=c)
    for (f, r), s in pieces.items():
        if s:
            dark = r < 3
            cx, cy = x0 + f * n + n // 2, y0 + r * n + n // 2
            d.ellipse((cx - 48, cy - 48, cx + 48, cy + 48), fill="#1b1a1e" if dark else "#ffffff", outline="#1b1a1e", width=5)
            text(d, (cx, cy + 2), s, 50, "#ffffff" if dark else INK, 700, "mm")
    a, b = np.array([x0 + 3.5 * n, y0 + 5.5 * n]), np.array([x0 + 7.5 * n, y0 + 1.5 * n])
    q = (b - a) / np.linalg.norm(b - a)
    p = np.array([-q[1], q[0]])
    d.line((*a, *(b - q * 40)), fill="#ff5a36", width=26)
    d.polygon([tuple(b + q * 24), tuple(b - q * 60 + p * 50), tuple(b - q * 60 - p * 50)], fill="#ff5a36")
    d.rounded_rectangle((60, 1470, W - 60, 1880), 50, fill="#2e8b4f")
    text(d, (W // 2, 1560), "НАЙКРАЩИЙ ХІД", 56, "#d8f0dc", 500, "mm")
    text(d, (W // 2, 1720), "Ферзь h7. Мат", 122, "#ffffff", 700, "mm")
    text(d, (W // 2, 2010), "Суперник у шоломі", 58, "#9aa3ad", 400, "mm")
    return im


def strip_page(percent, top, bottom, small):
    im, d = page("#101216")
    status(d, percent, True)
    text(d, (W // 2, 160), top, 52, "#ffffff", 500, "mm")
    text(d, (W // 2, 2205), bottom, 60, "#ffffff", 700, "mm")
    text(d, (W // 2, 2280), small, 42, "#aeb4bd", 400, "mm")
    return im


def eclipse():
    im, d = page("#eceae3")
    status(d, 3)
    search(d, "затемнення сонця 1342")
    card(d, (50, 390, W - 50, 1700))
    d.ellipse((330, 470, 750, 890), fill="#ffb02e")
    for i in range(24):
        a = i * np.pi / 12
        c, s = np.cos(a), np.sin(a)
        d.line((540 + 225 * c, 680 + 225 * s, 540 + (262 + 14 * (i % 2)) * c, 680 + (262 + 14 * (i % 2)) * s), fill="#ffb02e", width=14)
    d.ellipse((350, 462, 742, 854), fill="#191a22")
    text(d, (W // 2, 1040), "Останнє велике затемнення:", 60, GREY, 500, "mm")
    text(d, (W // 2, 1170), "7 липня 1339", 138, INK, 700, "mm")
    d.rounded_rectangle((100, 1300, W - 100, 1600), 44, fill="#fde1dc")
    text(d, (W // 2, 1385), "Ви запізнилися", 84, "#c0271a", 700, "mm")
    text(d, (W // 2, 1500), "на 3 роки", 84, "#c0271a", 700, "mm")
    card(d, (50, 1770, W - 50, 2220))
    text(d, (100, 1850), "Наступне велике", 56, GREY, 500)
    text(d, (100, 1960), "17 вересня 1354", 96, INK, 700)
    text(d, (100, 2080), "Нагадати?", 60, BLUE, 700)
    return im


def fire():
    im, d = page("#eceae3")
    status(d, 2)
    search(d, "як загасити багаття")
    card(d, (50, 390, W - 50, 1760))
    text(d, (100, 480), "ВІДПОВІДЬ", 52, GREY, 700)
    y = wrap(d, 100, 610, "Викличте пожежників", 128, INK, 700, 880, 1.16)
    wrap(d, 100, y + 30, "Не гасіть вогонь самотужки. Особливо якщо ви до нього прив'язані.", 60, "#4c5560", 400, 870, 1.28)
    d.rounded_rectangle((100, 1420, W - 100, 1670), 125, fill="#e0301e")
    text(d, (W // 2, 1545), "Дзвонити 101", 104, "#ffffff", 700, "mm")
    card(d, (50, 1830, W - 50, 2230))
    text(d, (100, 1915), "Схожі запитання", 52, GREY, 500)
    text(d, (100, 2010), "чи боляче горіти", 64, INK, 500)
    text(d, (100, 2120), "кат: графік роботи", 64, INK, 500)
    return im


def call():
    im, d = page("#1a1216")
    status(d, 2, True)
    text(d, (W // 2, 420), "101", 300, "#ffffff", 700, "mm")
    text(d, (W // 2, 640), "Пожежна служба", 72, "#c9c2c4", 400, "mm")
    d.rounded_rectangle((70, 820, W - 70, 1420), 60, fill="#33232a")
    text(d, (W // 2, 930), "Ви в черзі. Час очікування:", 60, "#c9c2c4", 400, "mm")
    text(d, (W // 2, 1130), "684 роки", 178, AMBER, 700, "mm")
    text(d, (W // 2, 1320), "Ваш дзвінок дуже важливий", 58, "#c9c2c4", 400, "mm")
    d.ellipse((400, 1760, 680, 2040), fill="#e0301e")
    d.rounded_rectangle((460, 1870, 620, 1930), 30, fill="#ffffff")
    return im


ART = (190, 640, 890, 1884)  # where the old picture sits on the page of the article: 9:16


def article():
    im, d = page("#f7f1e2")
    status(d, 1)
    search(d, "22 липня 1342")
    text(d, (W // 2, 415), "Повінь святої Марії", 88, INK, 700, "mm")
    text(d, (W // 2, 520), "Магдалини", 88, INK, 700, "mm")
    d.rectangle((ART[0] - 16, ART[1] - 16, ART[2] + 16, ART[3] + 16), fill="#2a211b")
    d.rectangle(ART, fill="#d9cba8")
    text(d, (W // 2, 1975), "Найбільша повінь тисячоліття", 64, INK, 700, "mm")
    text(d, (W // 2, 2065), "Середня Європа, липень 1342 року.", 50, "#5b5348", 400, "mm")
    text(d, (W // 2, 2140), "З літопису: «А він казав»", 44, "#8d8373", 400, "mm")
    return im


KEYS = ["йцукенгшщзхї", "фівапролджє", "ячсмитьбю"]


def typing():
    im, d = page("#eceae3")
    status(d, 1)
    search(d, "22 липня 1342", 300)
    text(d, (100, 560), "сьогоднішня дата", 58, GREY, 400)
    text(d, (100, 760), "Історія пошуку", 52, GREY, 700)
    for i, s in enumerate(("як загасити багаття", "затемнення сонця 1342", "чи горить бавовна", "болить зуб без лікаря")):
        text(d, (100, 860 + 100 * i), s, 58, "#5c6069", 400)
        d.line((100, 910 + 100 * i, W - 100, 910 + 100 * i), fill="#d8d5cc", width=3)
    d.rectangle((0, 1370, W, H), fill="#cfd2d8")
    rows = ["1234567890"] + KEYS
    for r, row in enumerate(rows):
        n = len(row)
        w = (W - 40) / max(n, 11)
        x0 = (W - w * n) / 2
        for i, ch in enumerate(row):
            x = x0 + i * w
            d.rounded_rectangle((x + 5, 1400 + r * 165, x + w - 5, 1400 + r * 165 + 142), 16, fill="#ffffff")
            text(d, (x + w / 2, 1400 + r * 165 + 70), ch, 62, INK, 500, "mm")
    d.rounded_rectangle((260, 2065, 820, 2200), 20, fill="#ffffff")
    text(d, (540, 2132), "пробіл", 48, INK, 400, "mm")
    d.rounded_rectangle((840, 2065, W - 25, 2200), 20, fill=BLUE)
    text(d, (948, 2132), "пошук", 52, "#ffffff", 700, "mm")
    return im


def off():
    return page("#030305")[0]


# parts of the atlas page: name -> (x0, y0, x1, y1) in pixels
PARTS = dict(parking=(0, 0, 540, 900), shop=(0, 900, 1080, 1140), board=(540, 0, 1080, 900), plate1=(0, 1140, 540, 1260), plate2=(540, 1140, 1080, 1260), ticket=(0, 1260, 540, 1800), banner=(540, 1260, 1080, 2340), chronicle=(0, 1800, 540, 2340))


def atlas():
    im, d = page("#888888")
    d.rectangle(PARTS["parking"], fill="#1f58b8")
    d.rounded_rectangle((18, 18, 522, 882), 30, outline="#ffffff", width=10)
    text(d, (270, 270), "P", 470, "#ffffff", 700, "mm")
    text(d, (270, 580), "Замкова", 96, "#ffffff", 700, "mm")
    d.rounded_rectangle((60, 670, 480, 820), 20, fill="#ffffff")
    text(d, (270, 745), "40 грн/год", 70, "#1f58b8", 700, "mm")
    d.rectangle(PARTS["shop"], fill="#d9482b")
    text(d, (540, 1020), "ПРОДУКТИ 24/7", 116, "#ffffff", 700, "mm")
    d.rectangle(PARTS["board"], fill="#6a4a2c")
    d.rectangle((570, 30, 1050, 870), fill="#efe3c6")
    y = 130
    for s, z, w in (("Тут стояв", 74, 500), ("королівський", 62, 700), ("замок", 74, 700), ("XIV століття", 56, 400)):
        text(d, (810, y), s, z, "#3a2a1c", w, "mm")
        y += 95
    d.rectangle((640, 520, 980, 760), outline="#3a2a1c", width=8)
    d.polygon([(640, 520), (640, 470), (690, 470), (690, 520), (760, 520), (760, 470), (860, 470), (860, 520), (930, 520), (930, 470), (980, 470), (980, 520)], fill="#3a2a1c")
    text(d, (810, 815), "мийка за рогом", 46, "#8b6a48", 400, "mm")
    for n, s in (("plate1", "АО 1342 КТ"), ("plate2", "ВЕ 2026 НМ")):
        x0, y0, x1, y1 = PARTS[n]
        d.rectangle(PARTS[n], fill="#f6f6f2")
        d.rectangle((x0, y0, x0 + 54, y1), fill="#2a62c4")
        d.rectangle((x0, y0 + 60, x0 + 54, y1), fill="#f6c51d")
        text(d, ((x0 + x1) // 2 + 26, (y0 + y1) // 2), s, 72, "#111111", 700, "mm")
    d.rectangle(PARTS["ticket"], fill="#fffdf4")
    text(d, (270, 1330), "ШТРАФ", 104, "#c0271a", 700, "mm")
    text(d, (270, 1440), "за трон", 80, INK, 700, "mm")
    text(d, (270, 1530), "у смузі для авто", 50, INK, 400, "mm")
    text(d, (270, 1680), "340 грн", 110, INK, 700, "mm")
    x0, y0, x1, y1 = PARTS["banner"]
    d.rectangle(PARTS["banner"], fill="#7d1f26")
    d.rectangle((x0 + 30, y0, x0 + 60, y1), fill="#d2a544")
    d.rectangle((x1 - 60, y0, x1 - 30, y1), fill="#d2a544")
    cx, cy = (x0 + x1) // 2, y0 + 430
    d.polygon([(cx - 150, cy + 110), (cx - 170, cy - 110), (cx - 80, cy - 10), (cx, cy - 160), (cx + 80, cy - 10), (cx + 170, cy - 110), (cx + 150, cy + 110)], fill="#d2a544")
    d.rectangle((cx - 150, cy + 130, cx + 150, cy + 165), fill="#d2a544")
    x0, y0, x1, y1 = PARTS["chronicle"]
    d.rectangle(PARTS["chronicle"], fill="#e9d9b2")
    rng = np.random.default_rng(3)
    text(d, (x0 + 50, y0 + 70), "Року 1342", 66, "#8e1c24", 700)
    for i in range(6):
        y, x = y0 + 160 + 58 * i, x0 + 50
        while x < x1 - 90 - (120 if i == 5 else 0):
            w = int(rng.uniform(26, 80))
            d.line((x, y, x + w, y + rng.uniform(-3, 3)), fill="#3a2a1c", width=9)
            x += w + 18
    return im


BOOK_PARTS = dict(now=(0, 0, 1080, 1396), left=(0, 1396, 540, 2094), later=(540, 1396, 1080, 2094))
WRITE = [(118, 566, "Спалено чаклуна"), (118, 690, "з чорною дошкою")]
PEN = 80  # the lines the monk is writing while we look


def old(size):
    return ImageFont.truetype(str(FONTS / "RuslanDisplay.ttf"), size)


def book():
    """Pages of the chronicle: tonight, the leaf before, and the morning after."""
    im, d = page("#e6d5ac")
    rng = np.random.default_rng(8)
    a = np.asarray(im, float)
    stain = np.asarray(Image.fromarray((rng.random((26, 13)) * 255).astype("uint8")).resize((W, H), Image.BICUBIC), float) / 255
    a = a * (0.90 + 0.14 * stain[..., None]) + rng.normal(0, 2.2, a.shape)
    im = Image.fromarray(np.clip(a, 0, 255).astype("uint8"))
    d = ImageDraw.Draw(im)
    ink, red = "#33211a", "#9b1c1f"

    def leaf(x0, y0, x1, y1, k):
        d.rectangle((x0 + 60 * k, y0 + 60 * k, x1 - 60 * k, y1 - 60 * k), outline="#b98d55", width=max(2, int(5 * k)))

    leaf(0, 0, 1080, 1396, 1)
    d.text((110, 118), "Року 1342", font=old(168), fill=red)
    d.text((114, 312), "липня, 22 дня", font=old(112), fill=ink)
    d.line((114, 474, 960, 474), fill="#b98d55", width=5)
    for x, y, s in WRITE:
        d.text((x, y), s, font=old(PEN), fill=ink, anchor="lm")
    x0, y0, _, _ = BOOK_PARTS["left"]
    leaf(*BOOK_PARTS["left"], 0.5)
    for i, (s, c) in enumerate((("Учора", red), ("вирвав зуб королю", ink), ("арбалетом.", ink), ("Лицар програв", ink), ("у шахи. Плакав.", ink), ("Король питав", ink), ("про майбутнє.", ink), ("Дарма.", red))):
        d.text((x0 + 58, y0 + 100 + 66 * i), s, font=old(42 if i else 62), fill=c, anchor="lm")
    x0, y0, _, _ = BOOK_PARTS["later"]
    leaf(*BOOK_PARTS["later"], 0.5)
    d.text((x0 + 55, y0 + 58), "Року 1342", font=old(82), fill=red)
    for i, s in enumerate(("Спалено чаклуна", "Вода взяла місто.", "Люди живі.", "А він казав.")):
        d.text((x0 + 58, y0 + 235 + 92 * i), s, font=old(48), fill=ink, anchor="lm")
    d.line((x0 + 50, y0 + 238, x0 + 480, y0 + 226), fill=red, width=7)
    return im


def book_part(name):
    x0, y0, x1, y1 = BOOK_PARTS[name]
    return x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H, BOOK


def pages():
    out = [low(), forum(), chess(), strip_page(24, "Карта · вулиця Замкова", "Ви тут. Через 700 років", "фото з вулиці"), eclipse(), fire(), call(), article(), typing(), strip_page(4, "Галерея", "Учора", "відео · 0:08"), off(), atlas(), low(3, "Енергозбереження", "Світ став темнішим", "Гаразд"), low(2, "Дуже мало", "Закрийте зайве", "Усе зайве"), low(1, "Прощавайте", "Було приємно", "Зачекай"), book()]
    ims = []
    corner = Image.new("L", (W, H), 0)
    ImageDraw.Draw(corner).rounded_rectangle((0, 0, W - 1, H - 1), 96, fill=255)
    for i, im in enumerate(out):
        if i not in (ATLAS, BOOK):
            im = Image.composite(im, Image.new("RGB", (W, H), "#000000"), corner)
        ims.append(np.asarray(im))
    return tuple(ims)


# ---------- the body ----------
PW, PH, PT = 0.164, 0.164 * H / W, 0.0105  # half thickness
LIVE = PW * 16 / 9  # height of the live part of the screen


def quad(m, p, R, x0, y0, x1, y1, z, k, c, uv):
    q = np.array([[[x0, y0, z], [x1, y0, z]], [[x0, y1, z], [x1, y1, z]]])
    n = np.broadcast_to(R[:, 2], (2, 2, 3))
    u = np.array([[[uv[0], uv[1], uv[4]], [uv[2], uv[1], uv[4]]], [[uv[0], uv[3], uv[4]], [uv[2], uv[3], uv[4]]]], float)
    m.add(q @ R.T + p, k, c, n=n, uv=u, closed=False)


def part(name):
    x0, y0, x1, y1 = PARTS[name]
    return x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H, ATLAS


def screen_xy(x, y):
    """Page pixels -> coordinates on the glass."""
    return (x / W - 0.5) * PW, (0.5 - y / H) * PH


def phone(m, p, R, screen=LOW, live=None, cover=(), glow=1.0, card=None):
    """R: x to the right on the screen, y up, z out of the glass. `live`: (x0, y0, x1, y1) in page pixels where another shot plays.
    `card`: (page, how far 0..1, (x, y) in page pixels it grows from, live): the next page opens over this one, as apps do."""
    p = np.asarray(p, float)
    a = np.linspace(0, 2 * np.pi, 41)
    w, h, r = PW / 2 + 0.005, PH / 2 + 0.005, 0.022
    ring = np.stack((np.clip(np.cos(a) * 9, -1, 1) * (w - r) + r * np.cos(a), np.clip(np.sin(a) * 9, -1, 1) * (h - r) + r * np.sin(a)), 1)
    rows = [(0.02, -PT), (0.93, -PT), (0.985, -PT * 0.75), (1.0, -PT * 0.2), (1.0, PT * 0.4), (0.985, PT * 0.85), (0.96, PT), (0.02, PT)]
    q = np.stack([np.c_[ring * g, np.full(41, z)] for g, z in rows])
    m.add(q[::-1] @ R.T + p, STEEL, C("#30343c"), uv=q)
    for x, y, s in ((-0.050, 0.140, 0.017), (-0.050, 0.098, 0.017)):
        q = np.stack([np.c_[np.stack((x + g * np.cos(a), y + g * np.sin(a)), 1), np.full(41, -PT - z)] for g, z in ((s, 0), (s, 0.006), (s * 0.7, 0.006), (0.001, 0.003))])
        m.add(q @ R.T + p, STEEL, C("#15171c"), uv=q)
    quad(m, p, R, -PW / 2, -PH / 2, PW / 2, PH / 2, PT + 0.0004, PAGE, glow, (0, 0, 1, 1, screen))
    if live:
        (x0, y1), (x1, y0) = screen_xy(live[0], live[1]), screen_xy(live[2], live[3])
        quad(m, p, R, x0, y0, x1, y1, PT + 0.0030, PORTAL, 0, (0, 0, 1, 1, 0))
    for box, c in cover:
        (x0, y1), (x1, y0) = screen_xy(box[0], box[1]), screen_xy(box[2], box[3])
        quad(m, p, R, x0, y0, x1, y1, PT + 0.0020, LIGHT, C(c), (0, 0, 1, 1, 0))

    if card:
        page_, k, spot, live_ = card
        g = lerp(0.10, 1.0, k)
        mid = lerp(np.array(spot, float), np.array((W / 2, H / 2)), k)
        at = lambda x, y: screen_xy(*(mid + (np.array((x, y)) - (W / 2, H / 2)) * g))
        (x0, y1), (x1, y0) = at(0, 0), at(W, H)
        quad(m, p, R, x0, y0, x1, y1, PT + 0.0034, PAGE, glow, (0, 0, 1, 1, page_))
        if live_:
            (x0, y1), (x1, y0) = at(live_[0], live_[1]), at(live_[2], live_[3])
            quad(m, p, R, x0, y0, x1, y1, PT + 0.0060, PORTAL, 0, (0, 0, 1, 1, 0))


FULL = (0, (H - W * 16 / 9) / 2, W, (H + W * 16 / 9) / 2)  # the whole picture of another shot between the two bars
