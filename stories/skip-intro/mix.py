"""Звук фільму: голос + ефекти на подіях сцени + музика, що стишується під голосом.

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
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = Path(__file__).resolve().parent
SR = 48000
SOURCES = {
    "music": "Музика/What if шорти — Грайлива комедійна пригода",
    "piano": "Музика/Я прокинувся 18-річним — Ніжне ностальгійне піаніно зі струнними",
    "click": "Звуки/Чотири відсотки/Бічна кнопка телефону",
    "tap": "Звуки/Ключ від квартири/Клацання вимикача",
    "skip": "Звуки/Тиша/Перемотування вперед",
    "whoosh": "Звуки/Двері-портали/Короткий мультяшний вжух",
    "fast": "Звуки/Стікмен тестовий фільм/Дуже швидкий вжух",
    "rewind": "Звуки/Найгірше побачення/Швидке перемотування з годинником",
    "deep": "Звуки/What if шорти/Величезний глибокий вжух",
    "pop": "Звуки/What if шорти/Яскравий дзвіночок",
    "bus": "Звуки/Не обертайся/Салон автобуса",
    "bump": "Звуки/Не обертайся/Автобус потрапляє у яму",
    "sip": "Звуки/Двері-портали/Сьорбання",
    "sigh": "Звуки/Три бажання/Сонне зітхання велетня",
    "steps": "Звуки/Спиною до свята/Кроки",
    "office": "Звуки/Таймер чесності/Ранковий офіс",
    "cheer": "Звуки/What if 5 мультфільмів/Радість і оплески",
    "gull": "Звуки/Маяк/Сміх чайки",
    "park": "Звуки/Тиша/Вечірній парк",
    "tooth": "Звуки/Чотири відсотки/Виривання зуба",
    "teeth": "Звуки/Трейлер 2 Замки/Зуб скаче по дошці",
    "meow": "Звуки/What if 5 мультфільмів/Роздратоване няв",
    "glitch": "Звуки/Тиша/Електрична іскра",
    "sting": "Звуки/Тиша/Мелодраматичний акорд",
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
T, LENGTH = g["T"], g["LENGTH"]
CLICKS, SPAM, LAG, SHOW = g["CLICKS"], g["SPAM"], g["LAG"], g["SHOW"]
C_BED, C_BUS, C_POST, C_MEET, HOME, STOP = (g[k] for k in ("C_BED", "C_BUS", "C_POST", "C_MEET", "HOME", "STOP"))
TEETH, CAT, SWITCH, PARK = g["TEETH"], g["CAT"], g["SWITCH"], g["PARK"]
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


# тло кожного місця
bed("bus", C_BED + LAG, C_BUS + LAG, -31, 2)
bed("office", HOME, C_MEET + LAG, -36, 1)
bed("park", PARK, LENGTH, -36, 1)
# кнопка з'являється
for a, _ in SHOW[1:]:
    put("pop", a + 0.05, -20, "start")
# кліки: клац - перемотка - стрибок
for c in CLICKS[:4]:
    put("click", c, -8)
    put("tap", c, -13, "start")
    put("skip", c + 0.05, -16, "start", cut=(0, 0.75))
    put("whoosh", c + LAG + 0.06, -11)
for i, c in enumerate(SPAM):                                   # спам кнопкою: дедалі гучніше
    put("click", c, -14 + 0.35 * i, pan=0.2 * (-1) ** i)
    put("fast", c + LAG + 0.02, -21 + 0.4 * i, pan=-0.2 * (-1) ** i)
put("rewind", SPAM[6], -17, "start")
put("rewind", SPAM[10], -15, "start")
put("deep", PARK, -10, cut=(0.0, 2.2))
# маршрутка
put("bump", T("mistake", 0) - 0.1, -17)
put("sip", T("bus", 8) + 0.66, -15, "start")
# пошта, вулиця, нарада
put("sigh", C_BUS + 0.55, -19, "start", cut=(0.0, 1.0))
put("steps", C_POST + LAG + 0.05, -20, "start", cut=(0, 1.9))
put("cheer", C_MEET + 0.25, -17, "start")
put("whoosh", STOP, -17)
put("gull", STOP + 0.35, -21, "start", pan=0.3)
# парк
put("tooth", TEETH, -10)
put("teeth", TEETH + 0.2, -13, "start")
put("meow", T("teeth", 7, "e") - 0.12, -11, "start", pan=0.25)
put("glitch", SWITCH - 0.05, -17, "start", cut=(0.05, 0.5))
put("sting", SWITCH + 0.02, -16, "start", cut=(0, 1.6))
put("fast", SHOW[-1][1] + 0.1, -20)

voice = load(HERE / "voice.mp3")
voice = np.vstack([voice, np.zeros((max(0, N - len(voice)), 2))])[:N]
voice *= db(-16.5) / np.sqrt((voice[np.abs(voice).max(1) > 0.02] ** 2).mean())
loud = maximum_filter1d(np.abs(voice).max(1), round(0.25 * SR))
talk = uniform_filter1d((loud > 0.03).astype(float), round(0.22 * SR))

when = np.arange(N) / SR


def tune(key, points, at=0.0, skip=0.0):
    """Музика з моменту at; points - (час, гучність) огинаючої."""
    x = load(HERE / "sfx" / f"{key}.mp3")[round(skip * SR):]
    y = np.zeros((N, 2))
    i = round(at * SR)
    n = min(N - i, len(x))
    y[i:i + n] = x[:n] * db(-22.5) / np.sqrt((x[:n] ** 2).mean())
    return y * np.interp(when, *zip(*points))[:, None]


music = tune("music", [(0, 0), (0.05, 1), (SPAM[0], 1), (SPAM[-1], 1.35), (PARK, 1.35), (PARK + 0.06, 0), (LENGTH, 0)])      # спам наростає, парк обриває
music += tune("piano", [(0, 0), (PARK + 0.3, 0), (PARK + 0.9, 1.1), (SWITCH, 1.1), (SWITCH + 0.05, 0.35), (T("answer") - 0.1, 0.35), (T("answer") + 0.4, 1.35), (LENGTH - 0.8, 1.35), (LENGTH - 0.03, 0)], at=PARK + 0.3)
music *= (1 - talk * (1 - db(-7)))[:, None]
bus *= (1 - 0.25 * talk)[:, None]
mix = voice + bus + music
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


said = talk > 0.9
print(f"\n{lufs:.1f} LUFS, true peak {peak:.1f} dBTP | під голосом: голос {rms(voice[said]):.1f}, музика {rms(music[said]):.1f}, ефекти {rms(bus[said]):.1f} dB")
