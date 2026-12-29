"""Звук 30-секундного «Маяка»: події першого фільму на нових секундах і звуки нових сцен. Нічого не згенеровано.

python mix.py [тека збірки]
"""
import runpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from sound import Mix  # noqa: E402

SOURCES = {
    "sad": "Музика/Не відповідай — Меланхолійне прощання піаніно",
    "warm": "Музика/Маяк — Ніжна різдвяна казка",
    "click": "Звуки/Ключ від квартири/Клацання вимикача",
    "spot": "Звуки/Не відповідай/Вмикання прожектора",
    "spark": "Звуки/Тиша/Чарівна іскорка",
    "glass": "Звуки/Стікмен епізод 1/Замок і скло",
    "crunch": "Звуки/Стікмен епізод 1/Хрускіт скла",
    "clink": "Звуки/Козак із дверима/Залізний ключ падає на камінь",
    "arc": "Звуки/Тиша/Електрична іскра",
    "off": "Звуки/Маяк/Лампа гасне",
    "wind": "Звуки/Кутя/Зимовий вітер за хатою",
    "storm": "Звуки/Маяк/Нічний зимовий шторм",
    "rain": "Звуки/Чотири відсотки/Проливний дощ",
    "thunder": "Звуки/Маяк/Далекий грім над морем",
    "stone": "Звуки/Дрібний шрифт/Клацання перекидного лічильника",
    "ignite": "Звуки/Маяк/Чарівне запалення світла",
    "sea": "Звуки/What if 5 мультфільмів/Берег моря",
    "bell": "Звуки/What if шорти/Яскравий дзвіночок",
    "steps": "Звуки/Спиною до свята/Кроки",
    "horn": "Звуки/Маяк/Гудок корабля",
    "door": "Звуки/Козак із дверима/Важкі двері ставлять на землю",
    "chime": "Звуки/Три бажання/Чарівне бажання дзвіночки",
    "tick": "Звуки/Бібліотека Animation engine/Деревʼяне клацання",
    "rope": "Звуки/Чотири відсотки/Скрип мотузки",
    "harbour": "Звуки/What if шорти 9-10/Нічна гавань",
    "splash": "Звуки/Сир пішов сам/Сплеск",
    "rise": "Звуки/What if 5 мультфільмів/Чарівне сходження місяця",
}

s = runpy.run_path(str(HERE / "scene.py"))
g, L, at = s["g"], s["LEN"], s["film"]
a, b, c = (s["new"](n) for n in "ABC")
CLICK, DEAD, SMASH, CORE = (g[k] for k in ("CLICK", "DEAD", "SMASH", "CORE"))
x = Mix(HERE, SOURCES, L)
x.bed("wind", 0, L, -35)
x.bed("storm", at(7), b, -29, 3)
x.bed("rain", at(7), b, -31, 2)
x.bed("storm", b, b + 5, -36, 8)                              # за склом ліхтарної кімнати
x.bed("harbour", c, c + 4, -30, 3)
x.bed("rain", c, c + 4, -33, 6)
x.bed("sea", at(11), L, -32, 1)
# перший фільм
x.put("click", CLICK, -5, "start", pan=-0.2)
x.put("spark", CLICK + 0.05, -12, "start", pan=-0.2)
x.put("glass", SMASH, -4, pan=0.2)
x.put("crunch", SMASH + 0.1, -10, "start", pan=0.2)
x.put("clink", SMASH + 0.32, -14, "start", pan=0.25)
x.put("spark", 1.75, -22, "start", pan=0.2)
x.put("steps", 3.55, -24, "start", cut=(0, 1.4), pan=-0.4)
x.put("steps", 3.1, -23, "start", cut=(0, 2.0), pan=0.4)
x.put("arc", 4.35, -23, "start", pan=-0.3)
for t in (5.38, 5.77, 6.16):
    x.put("click", t, -17, pan=-0.3)
x.put("arc", 6.45, -21, "start", pan=-0.3)
for i in range(g["COURSES"]):
    t = g["course_time"](i)
    x.put("stone", at(t + 0.5), -19 + 0.5 * i, pan=0.15)
    x.put("stone", at(t + 0.72), -23 + 0.5 * i, pan=0.3)
x.put("off", at(DEAD), -11, pan=-0.3)
x.put("thunder", at(7.62), -10, "start", pan=0.3)
x.put("spot", at(CORE), -9, pan=0.1)
x.put("ignite", at(CORE + 0.12), -8, "start")
x.put("bell", at(11.6), -20, "start", pan=0.1)
x.put("horn", at(13.1), -25, "start", pan=0.45)
# A: стукає по ліхтарику, той спалахує; камінь удвох
for i in range(3):
    x.put("click", a + 1.3 + 0.27 * i, -17, pan=-0.3)
x.put("spark", a + 2.15, -16, "start", pan=-0.25)
x.put("arc", a + 3.1, -22, "start", pan=-0.3)
x.put("steps", a + 0.75, -24, "start", cut=(0, 1.1), pan=0.4)
x.put("stone", a + 1.15, -20, pan=0.15)                       # сам не втримав
x.put("door", a + s["LAID"], -9, pan=0.15)
x.put("chime", a + s["LAID"] + 0.15, -16, "start", pan=0.2)
# B: трусить батарейку; корба крутить лінзу
for i in range(6):
    x.put("tick", b + 0.85 + 0.24 * i, -21, pan=-0.35)
x.put("click", b + 3.15, -21, pan=-0.3)
x.put("rise", b + 0.5, -19, "start", pan=0.1)
x.put("thunder", b + 0.6, -19, "start", cut=(0, 3.0), pan=0.3)
for i in range(4):
    x.put("rope", b + 1.4 + 0.85 * i, -22 + i, pan=0.3)
# C: весла, гудок човна, промінь
for i in range(3):
    x.put("splash", c + 0.2 + 1.45 * i, -24, pan=0.1)
x.put("ignite", c + s["FOUND"], -14, "start", pan=0.15)
x.put("horn", c + 2.3, -22, "start", pan=0.4)
x.put("bell", c + s["FOUND"] + 0.5, -20, "start", pan=0.1)
core = at(CORE)
x.tune("sad", [(0, 0), (0.9, 0), (1.5, 0.8), (a, 0.9), (core - 0.35, 0.8), (core, 0), (L, 0)], at=0.9)
x.tune("warm", [(0, 0), (core, 0), (core + 0.5, 1.0), (b, 1.05), (c, 1.1), (c + s["FOUND"], 1.3), (at(11), 1.5), (L - 0.9, 1.5), (L - 0.02, 0)], at=core, skip=8.0)
x.done()
