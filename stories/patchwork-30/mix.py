"""Sound of the 30 s English film: the events of the 16 s story at their new seconds plus those of the new scenes.

python mix.py [library]
"""
import runpy
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = ["/root/animation-engine", str(HERE.parent / "tools")]
from sound import Mix  # noqa: E402

first = runpy.run_path(str(HERE.parent / "patchwork" / "mix.py"))
SOURCES = {**first["SOURCES"],
           "bird": "Звуки/Стікмен vik1/Пташки сільський ранок",
           "squeak": "Звуки/What if 5 мультфільмів/Зменшення сумний звук",
           "puff": "Звуки/What if шорти/Чистий повітряний вжух",
           "plop": "Звуки/Сир пішов сам/Сплеск",
           "chime": "Звуки/Три бажання/Чарівне бажання дзвіночки",
           "sigh": "Звуки/Вона видалила його номер/Сумне жіноче зітхання",
           "bells": "Звуки/Зірка/Дзвін чарівної зірки"}

s = runpy.run_path(str(HERE / "scene.py"))
g, L, at = s["g"], s["LEN"], s["film"]
a, b, c = (s["new"](n) for n in "ABC")
end = at(11)
x = Mix(HERE, SOURCES, L)
x.bed("meadow", 0, a + 5, -33)
x.bed("wind", 0, L, -37)
x.bed("rain", at(7), at(11 - 1e-6), -30, 2)
x.bed("rain", b, b + 4.6, -31, 5, edge=0.6)
x.bed("wind", b, b + 5, -31, 2)
x.bed("dawn", c + 0.4, L, -33, 1, edge=0.8)
first["story"](x, g, at)
# A: the bird and the heart
x.put("flutter", a + 0.4, -22, "start", cut=(0, 1.3), pan=-0.1)
x.put("bird", a + s["LAND"] + 0.15, -20, "start", cut=(0.3, 1.6), pan=-0.1)
x.put("cloth", a + 0.35, -20, "start", pan=0.2)
x.put("sew", a + 0.95, -19, "start", cut=(0.2, 2.9), pan=0.25)
for i in range(5):                                            # its beak on the rubber
    x.put("shutter", a + s["PECK"] + 0.1 + 0.2 * i * 0.84, -17, pan=-0.2)
x.put("chime", a + s["BLOOM"], -13, "start", pan=0.2)
# B: three breaths and the escape; the storm
for i, t in enumerate((0.55, 1.2, 1.85)):
    x.put("puff", b + t, -19 + i, "start", cut=(0, 0.6), pan=-0.25)
x.put("squeak", b + s["SLIP"], -13, "start", cut=(0, 1.4), pan=-0.2)
x.put("plop", b + s["FALLEN"], -15, pan=-0.25)
for t in s["FLASHES"]:
    x.put("thunder", b + t + 0.05, -12, "start", cut=(0, 3.0), pan=0.3)
x.put("rope", b + 1.1, -21, pan=0.3)
x.put("flame", b + s["BLAST"], -6, pan=0.1)
x.put("deep", b + s["BLAST"] + 0.2, -15, "start", cut=(0, 1.8), pan=0.1)
# C: the showman passes; the balloon comes out into the light
x.put("steps", c + 0.1, -23, "start", cut=(0, 1.9), pan=-0.3)
x.put("steps", c + 2.0, -25, "start", cut=(0, 1.7), pan=-0.1)
x.put("sigh", c + 2.75, -20, "start", cut=(0, 1.2), pan=-0.25)
x.put("puff", c + s["RISE"] + 0.2, -15, pan=0.15)
x.put("bells", c + 1.0, -17, "start", pan=0.15)
x.put("rise", end + 1.0, -18, "start")
# one tune through the whole film: its swell at the 34th second meets the balloon above the clouds
x.tune("night", [(0, 0), (0.05, 0.85), (a, 0.8), (at(7), 0.7), (at(9.2), 0.5), (at(9.5), 1.1), (b, 0.9), (b + 2.5, 0.85), (b + 3.0, 1.15), (c + 1.5, 1.5), (L - 0.9, 1.55), (L - 0.02, 0)], skip=34.0 - (c + 1.5))
x.done()
