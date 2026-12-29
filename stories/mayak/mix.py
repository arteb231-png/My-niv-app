"""Звук фільму без голосу: ефекти на подіях сцени (верх трохи ліворуч, низ праворуч) + дві теми музики.

Усі ефекти й музика взяті зі збірки «Зібрані звуки ElevenLabs», нового нічого не згенеровано.
python mix.py [тека збірки]   з текою - ще раз копіює файли у sfx/, без неї бере вже скопійовані
"""
import re
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import uniform_filter1d

HERE = Path(__file__).resolve().parent
SR = 48000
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
}

def load(path, ch=2):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", str(ch), "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, ch).astype(float)


def db(v):
    return 10 ** (v / 20)


if len(sys.argv) > 1:
    (HERE / "sfx").mkdir(exist_ok=True)
    for key, src in SOURCES.items():
        shutil.copyfile(Path(sys.argv[1]) / (src + ".mp3"), HERE / "sfx" / f"{key}.mp3")

sys.path.insert(0, "/root/animation-engine")
g = runpy.run_path(str(HERE / "scene.py"))
LENGTH, CLICK, DEAD, SMASH, CORE, CUTS = (g[k] for k in ("LEN", "CLICK", "DEAD", "SMASH", "CORE", "CUTS"))
WARM = 8.0                                                    # з якої секунди береться тепла тема
N = round(LENGTH * SR)
bus = np.zeros((N, 2))
events = []


def put(key, t, level, at="peak", cut=None, pan=0.0, low=None):
    """at: peak - найгучніше місце на t, start - перший звук на t. level: дБ піку. cut: (від, до) секунд файла."""
    x = load(HERE / "sfx" / f"{key}.mp3")
    if cut:
        x = x[round(cut[0] * SR):round(cut[1] * SR)].copy()
    env = np.sqrt(uniform_filter1d((x ** 2).mean(1), 960))
    i = int(np.argmax(env)) if at == "peak" else int(np.argmax(env > 0.06 * env.max()))
    if at == "start":
        x, i = x[max(0, i - 200):], min(i, 200)
    fade = min(len(x) // 3, round(0.06 * SR))
    x[-fade:] *= np.linspace(1, 0, fade)[:, None]
    if cut:
        x[:480] *= np.linspace(0, 1, 480)[:, None]
    if low:
        x = uniform_filter1d(x, low, axis=0)
    x = x * db(level) / np.abs(x).max() * [min(1, 1 - pan), min(1, 1 + pan)]
    s = round(t * SR) - i
    a, b = max(0, s), min(N, s + len(x))
    bus[a:b] += x[a - s:b - s]
    events.append((round(t, 2), key))


def bed(key, a, b, level, skip=0.0):
    """Тло місця: від a до b з м'якими краями; level - дБ RMS."""
    x = load(HERE / "sfx" / f"{key}.mp3")[round(skip * SR):]
    n = round((b - a) * SR)
    x = np.tile(x, (n // len(x) + 1, 1))[:n]
    x = x * db(level) / np.sqrt((x ** 2).mean())
    e = min(round(0.12 * SR), n // 3)
    x[:e] *= np.linspace(0, 1, e)[:, None]
    x[-e:] *= np.linspace(1, 0, e)[:, None]
    i = round(a * SR)
    n = min(n, N - i)
    bus[i:i + n] += x[:n]


# тло: вітер угорі, туман, шторм, спокійне море
bed("wind", 0, LENGTH, -35)
bed("storm", CUTS[1], CUTS[2] + 0.1, -29, 3)
bed("rain", CUTS[1], CUTS[2] + 0.1, -31, 2)
bed("sea", CUTS[2], LENGTH, -32, 1)
# 0-3: клац і спалах угорі, ліхтар розбивається внизу
put("click", CLICK, -5, "start", pan=-0.2)
put("spark", CLICK + 0.05, -12, "start", pan=-0.2)
put("glass", SMASH, -4, pan=0.2)
put("crunch", SMASH + 0.1, -10, "start", pan=0.2)
put("clink", SMASH + 0.32, -14, "start", pan=0.25)
put("spark", 1.75, -22, "start", pan=0.2)
# 3-7: світло мерехтить, кроки, перші камені
put("steps", 3.55, -24, "start", cut=(0, 1.4), pan=-0.4)
put("steps", 3.1, -23, "start", cut=(0, 2.0), pan=0.4)
put("arc", 4.35, -23, "start", pan=-0.3)
for t in (5.38, 5.77, 6.16):                                   # стукає по корпусу
    put("click", t, -17, pan=-0.3)
put("arc", 6.45, -21, "start", pan=-0.3)
for i in range(g["COURSES"]):                                  # кожен ряд каменю стає на місце, дедалі дзвінкіше
    c = g["course_time"](i)
    put("stone", c + 0.5, -19 + 0.5 * i, pan=0.15)
    put("stone", c + 0.72, -23 + 0.5 * i, pan=0.3)
# 7-11: згасла, гроза, ядро
put("off", DEAD, -11, pan=-0.3)
put("thunder", 7.62, -10, "start", pan=0.3)
put("spot", CORE, -9, pan=0.1)
put("ignite", CORE + 0.12, -8, "start")
# 11-16
put("bell", CUTS[2] + 0.6, -20, "start", pan=0.1)
put("horn", 13.1, -25, "start", pan=0.45)

when = np.arange(N) / SR


def tune(key, points, at=0.0, skip=0.0):
    """Музика з моменту at; points - (час, гучність) огинаючої."""
    x = load(HERE / "sfx" / f"{key}.mp3")[round(skip * SR):]
    y = np.zeros((N, 2))
    i = round(at * SR)
    n = min(N - i, len(x))
    y[i:i + n] = x[:n] * db(-22.5) / np.sqrt((x[:n] ** 2).mean())
    return y * np.interp(when, *zip(*points))[:, None]


E = LENGTH
music = tune("sad", [(0, 0), (0.9, 0), (1.5, 0.8), (6.5, 0.9), (CORE - 0.35, 0.8), (CORE, 0), (E, 0)], at=0.9)
music += tune("warm", [(0, 0), (CORE, 0), (CORE + 0.5, 1.0), (CUTS[2], 1.5), (E - 0.9, 1.5), (E - 0.02, 0)], at=CORE, skip=WARM)
mix = bus + music
mix[-1200:] *= np.linspace(1, 0, 1200)[:, None]

out = HERE / "out"
out.mkdir(exist_ok=True)
raw = out / "raw.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", str(raw)], input=mix.astype("f4").tobytes(), check=True)


def measure(path):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = log[log.rindex("Summary"):]
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail)[1]), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail)[1])


gain = 0.0
for _ in range(3):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-af", f"volume={gain:.2f}dB,aresample=192000,alimiter=limit={db(-1.8):.4f}:attack=3:release=60:level=false,aresample={SR}", "-c:a", "pcm_s24le", str(out / "mix.wav")], check=True)
    lufs, peak = measure(out / "mix.wav")
    gain += -14 - lufs
for e in sorted(events):
    print(*e, end=" | ")


def rms(x):
    return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)


print(f"\n{lufs:.1f} LUFS, true peak {peak:.1f} dBTP")
for a in range(0, 16, 2):
    q = slice(a * SR, (a + 2) * SR)
    print(f"{a}-{a + 2} с: музика {rms(music[q]):.1f}, ефекти {rms(bus[q]):.1f} dB")
