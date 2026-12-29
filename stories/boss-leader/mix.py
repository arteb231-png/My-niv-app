"""Sound of the boss and leader film: the upper line sits a little left, the lower one right. Everything comes from the sound library.

python mix.py [library]
"""
import runpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from sound import Mix  # noqa: E402

SOURCES = {
    "folk": "Музика/Козак із дверима — Легка народна комедія з бандурою",
    "feast": "Музика/Зірка — Урочистий різдвяний оркестр",
    "meadow": "Звуки/What if шорти 9-10/Літній луг",
    "wind": "Звуки/Чотири відсотки/Вітер над дахами",
    "rain": "Звуки/Чотири відсотки/Проливний дощ",
    "morning": "Звуки/What if 5 мультфільмів/Сонячний ранок",
    "horn": "Звуки/What if 5 мультфільмів/Крик у мегафон",
    "boots": "Звуки/Козак із дверима/Кроки чобіт по дорозі",
    "creak": "Звуки/Зірка/Комічне похитування скрип",
    "rope": "Звуки/Чотири відсотки/Скрип мотузки",
    "slurp": "Звуки/What if 5 мультфільмів/Велетень випиває криницю",
    "gulp": "Звуки/Кутя/Кумедний ковток",
    "drop": "Звуки/Кутя/Краплі меду",
    "splash": "Звуки/What if шорти/Велика крапля плюх",
    "thud": "Звуки/What if 5 мультфільмів/Падіння з пилом",
    "spark": "Звуки/Тиша/Чарівна іскорка",
    "thunder": "Звуки/Козак із дверима/Раптовий удар грому",
    "far": "Звуки/Маяк/Далекий грім над морем",
    "mud": "Звуки/Чотири відсотки/Стає на коліна в багнюку",
    "whoosh": "Звуки/What if шорти/Величезний глибокий вжух",
    "hooray": "Звуки/Зірка/Четверо радіють надворі",
    "crowd": "Звуки/What if 5 мультфільмів/Радість і оплески",
    "clap": "Звуки/Готель і ліфт (без назви)/Радісні оплески",
    "bell": "Звуки/What if 5 мультфільмів/Дзвін міського годинника",
    "shine": "Звуки/Зірка/Дзвін чарівної зірки",
}

if __name__ == "__main__":
    g = runpy.run_path(str(HERE / "scene.py"))
    L, C, FREE, SLIP = g["LEN"], g["CUTS"], g["FREE"], g["SLIP"]
    x = Mix(HERE, SOURCES, L)
    x.bed("meadow", 0, C[2] + 0.3, -34)
    x.bed("wind", C[1], FREE + 0.6, -36)
    x.bed("rain", 16.4, C[3] + 0.1, -30, 2, edge=0.5)
    x.bed("rain", C[3], L, -37, 5)                            # the boss stays in the rain, quietly
    x.bed("morning", FREE + 0.3, L, -33, 1, edge=0.6)
    # the road
    x.put("boots", 0.0, -19, "start", cut=(0, 4.95), pan=0.1)
    x.put("creak", 0.1, -22, "start", cut=(0, 2.9), pan=-0.2)
    x.put("creak", 2.6, -23, "start", cut=(0, 2.4), pan=0.2)
    x.put("horn", 0.55, -9, "start", pan=-0.25)
    x.put("horn", 3.0, -9, "start", pan=-0.25)
    # the halt
    x.put("slurp", 6.0, -14, "start", pan=-0.25)
    x.put("splash", 6.4, -22, "start", cut=(0, 1.2), pan=0.25)
    x.put("gulp", 7.6, -14, pan=-0.25)
    x.put("gulp", 8.5, -18, pan=0.25)
    x.put("drop", 9.15, -13, "start", cut=(0, 0.45), pan=-0.25)
    x.put("gulp", 9.75, -18, pan=0.3)
    # the fall
    x.put("thud", SLIP + 0.12, -9)
    x.put("splash", SLIP + 0.16, -8)
    x.put("horn", 11.55, -12, "start", pan=-0.3)
    x.put("horn", 13.6, -14, "start", pan=-0.3)
    x.put("spark", 12.4, -16, "start", pan=0.25)
    x.put("mud", 12.9, -16, pan=0.2)
    # the storm
    x.put("far", 16.1, -13, "start")
    x.put("horn", 16.5, -14, "start", pan=-0.3)
    x.put("horn", 18.75, -15, "start", pan=-0.3)
    x.put("boots", 17.0, -22, "start", cut=(0, 4.6), pan=-0.35)
    x.put("thunder", g["LEAVE"][1], -9, "start", cut=(0, 2.2), pan=-0.1)
    for i in range(3):
        x.put("rope", 16.55 + 1.2 * i, -15, "start", pan=0.3)
        x.put("mud", 16.75 + 1.2 * i, -19, pan=0.25)
    x.put("whoosh", FREE - 0.05, -13, "start", cut=(0, 1.4), pan=0.1)
    x.put("splash", FREE + 0.08, -6, pan=0.15)
    x.put("hooray", FREE + 0.45, -12, "start", pan=0.2)
    # the bell
    for i, r in enumerate(g["RINGS"]):
        x.put("bell", r, -7 - 0.6 * i, "start", cut=(0.3, 2.9), pan=0.1)
    x.put("shine", g["RINGS"][0], -17, "start")
    x.put("crowd", 23.2, -15, "start", pan=0.2)
    x.put("clap", 26.5, -17, "start", pan=0.2)
    x.put("far", 23.4, -20, "start", pan=-0.35)
    x.put("horn", 25.1, -27, "start", cut=(0, 1.1), pan=-0.4)
    # the folk tune walks along and holds its breath before the wheel comes out; there the orchestra opens
    x.tune("folk", [(0, 0), (0.05, 0.95), (10.4, 0.95), (10.8, 0.6), (16.0, 0.8), (16.6, 0.5), (19.2, 0.45), (19.85, 0), (L, 0)])
    x.tune("feast", [(0, 1.0), (22.4, 1.05), (23.0, 0.85), (L - 1.0, 1.1), (L - 0.02, 0)], at=FREE - 0.45)
    x.done()
