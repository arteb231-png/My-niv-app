"""Sound of the English split film: effects of the upper line sit a little left, of the lower one right. Nothing is generated anew.

python mix.py [library]
"""
import runpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from sound import Mix  # noqa: E402

SOURCES = {
    "night": "Музика/What if 5 мультфільмів — Чарівна нічна мелодія",
    "meadow": "Звуки/What if шорти 9-10/Літній луг",
    "wind": "Звуки/Чотири відсотки/Вітер над дахами",
    "rain": "Звуки/Чотири відсотки/Проливний дощ",
    "dawn": "Звуки/Чотири відсотки/Світанок біля води",
    "cheer": "Звуки/What if шорти/Радість комашок",
    "shutter": "Звуки/Бібліотека Animation engine/Деревʼяне клацання",
    "gust": "Звуки/Бібліотека Animation engine/Порив гірського вітру",
    "snap": "Звуки/What if шорти/Парашут розкривається",
    "cloth": "Звуки/Не бути/Оксамитова завіса",
    "flutter": "Звуки/Готель і ліфт (без назви)/Вихор паперових листів",
    "pop": "Звуки/What if шорти/Яскравий поп",
    "bubble": "Звуки/What if 5 мультфільмів/Бульбашка поп",
    "fall": "Звуки/What if шорти/Падіння свисток",
    "thud": "Звуки/What if 5 мультфільмів/Падіння з пилом",
    "splash": "Звуки/What if шорти/Велика крапля плюх",
    "steps": "Звуки/Спиною до свята/Кроки",
    "sew": "Звуки/What if 5 мультфільмів/Швейна машинка",
    "spark": "Звуки/Тиша/Чарівна іскорка",
    "tiny": "Звуки/Кутя/Блискітка",
    "thunder": "Звуки/Маяк/Далекий грім над морем",
    "rope": "Звуки/Чотири відсотки/Скрип мотузки",
    "flame": "Звуки/Чотири відсотки/Змах смолоскипа",
    "ignite": "Звуки/Маяк/Чарівне запалення світла",
    "rise": "Звуки/What if 5 мультфільмів/Чарівне сходження місяця",
    "deep": "Звуки/What if шорти/Величезний глибокий вжух",
}


def story(x, g, at=lambda t: t):
    """Every event of the 16 s story; `at` moves story seconds to film seconds."""
    x.put("gust", at(g["LIFT"]), -15, "start", pan=-0.2)
    x.put("cheer", at(0.95), -20, "start", cut=(0, 1.6), pan=-0.25)
    x.put("shutter", at(1.4), -18, pan=-0.35)
    x.put("gust", at(0.3), -14, "start", pan=0.25)
    x.put("snap", at(g["RIP"]), -4, pan=0.2)
    x.put("cloth", at(g["RIP"] + 0.05), -9, "start", pan=0.2)
    x.put("flutter", at(g["RIP"] + 0.15), -14, "start", pan=0.25)
    x.put("steps", at(3.05), -24, "start", cut=(0, 1.9), pan=0.4)
    x.put("steps", at(3.8), -26, "start", cut=(0, 1.4), pan=-0.45)
    for i, p in enumerate(g["POPS"]):
        x.put("pop", at(p), -11 if i < 8 else -6, pan=-0.25 + 0.05 * (i % 3))
    x.put("sew", at(4.95), -19, "start", cut=(0.2, 2.2), pan=0.3)
    for i, t in enumerate((3.95, 4.4, 4.8, 5.3, 5.7, 6.05, 6.4, 6.75)):
        x.put("tiny", at(t), -23 + 0.4 * i, pan=0.25)
    x.put("fall", at(g["DROP"] + 0.02), -17, "start", cut=(0, 0.42), pan=-0.25)
    x.put("thud", at(g["DROP"] + 0.36), -9, pan=-0.25)
    x.put("splash", at(g["DROP"] + 0.42), -13, pan=-0.25)
    x.put("thunder", at(7.42), -11, "start", pan=0.3)
    for t in (7.9, 8.7):
        x.put("rope", at(t), -20, pan=0.3)
    x.put("snap", at(9.2), -13, pan=0.25)
    x.put("flame", at(g["CORE"] + 0.05), -5, pan=0.1)
    x.put("ignite", at(g["CORE"] + 0.1), -9, "start")
    x.put("deep", at(g["FREE"]), -15, "start", cut=(0, 1.6), pan=0.1)
    x.put("flame", at(11.45), -12, pan=0.15)


if __name__ == "__main__":
    g = runpy.run_path(str(HERE / "scene.py"))
    L, C = g["LEN"], g["CUTS"]
    x = Mix(HERE, SOURCES, L)
    x.bed("meadow", 0, 6.0, -33)
    x.bed("wind", 0, L, -37)
    x.bed("rain", C[1], C[2] + 0.1, -30, 2)
    x.bed("dawn", C[2], L, -33, 1)
    story(x, g)
    x.put("rise", 12.0, -18, "start")
    # the tune blossoms at its 34th second: that falls on the roar of the burner
    x.tune("night", [(0, 0), (0.05, 0.85), (6.8, 0.8), (7.4, 0.6), (9.1, 0.5), (g["CORE"], 1.25), (C[2], 1.5), (L - 0.9, 1.5), (L - 0.02, 0)], skip=34.0 - g["CORE"])
    x.done()
