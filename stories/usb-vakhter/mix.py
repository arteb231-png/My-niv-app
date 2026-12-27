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
    "music": "Музика/What if 5 мультфільмів — Бадьора мультяшна комедія",
    "fly": "Звуки/What if 5 мультфільмів/Кінематографічний вжух камери",
    "zoom": "Звуки/Кутя/Швидке наближення вжух",
    "dive": "Звуки/Чотири відсотки/Занурення вжух",
    "rise": "Звуки/Чотири відсотки/Виринання зворотний вжух",
    "whoosh": "Звуки/Двері-портали/Короткий мультяшний вжух",
    "toon": "Звуки/Бібліотека Animation engine/Мультяшний вжух",
    "wood": "Звуки/Бібліотека Animation engine/Деревʼяне клацання",
    "ratchet": "Звуки/Трейлер/Рулетка",
    "grind": "Звуки/Торішній поїзд/Скрегіт",
    "squeak": "Звуки/Спиною до свята/Скрип",
    "rope": "Звуки/Чотири відсотки/Скрип мотузки",
    "slam": "Звуки/Не відповідай/Металеві двері самі грюкають",
    "clang": "Звуки/Двері-портали/Грюкіт дверцят шафи",
    "clank": "Звуки/Козак із дверима/Брязкіт лицарського обладунку",
    "spark": "Звуки/Тиша/Електрична іскра",
    "laugh": "Звуки/Козак із дверима/Щирий чоловічий сміх",
    "sip": "Звуки/Торішній поїзд/Сьорбання",
    "ok": "Звуки/Таймер чесності/Сигнал успіху",
    "error": "Звуки/Таймер чесності/Сигнал помилки",
    "sigh": "Звуки/Вона видалила його номер/Сумне жіноче зітхання",
    "switch": "Звуки/Ключ від квартири/Клацання вимикача",
    "off": "Звуки/Маяк/Лампа гасне",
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
S1, S2, S3, S4, S5, S6, S7 = g["CUT"]
C1, C2, C3 = g["CRANK1"], g["CRANK2"], g["CRANK3"]
H1, TRY1, TRY2 = g["HITS1"], g["TRY1"], g["TRY2"]
NOD, BOOM, IN, OFF, SIGN, ERROR, SIP, GRAB = (g[k] for k in ("NOD", "BOOM", "IN", "OFF", "SIGN", "ERROR", "SIP", "GRAB"))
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


def turn(c, level):
    """Ручка: тріскачка на весь оберт, скрегіт під нею, глухий стук у кінці."""
    d = c[1] - c[0]
    put("grind", c[0], level - 7, "start", cut=(0.3, 0.3 + d + 0.05))
    n = max(1, round(d / 0.55))
    for i in range(n):
        put("ratchet", c[0] + (i + 0.55) * d / n, level, cut=(0.55, 1.15))
    put("wood", c[1], level + 1)


# 1. проліт у порт
put("fly", 0.45, -9)
turn(C1, -11)
for h in H1:
    put("slam", h, -10, cut=(0.95, 2.0))
    put("spark", h + 0.03, -22, "start", cut=(0.05, 0.45))
put("dive", 4.95, -12)
put("clank", T("who", 4) + 0.3, -20, cut=(1.0, 1.6))          # козиряє
# 2. перша спроба
put("whoosh", S2 + 0.12, -12)
for h in TRY1:
    put("clang", h, -13, pan=0.15)
put("toon", T("flip", 1) + 0.25, -13)
put("zoom", S3 - 0.02, -10)
# 3. вахта
turn(C2, -10)
for h in TRY2:
    put("slam", h, -10, cut=(0.95, 2.0), pan=0.15)
    put("spark", h + 0.03, -22, "start", cut=(0.05, 0.45), pan=0.2)
put("laugh", T("laugh", -1, "e") + 0.1, -17, "start", cut=(0.1, 1.55))
put("sip", SIP + 0.12, -14, "start")
turn(C3, -11)
# 4. утретє
put("whoosh", S4 + 0.02, -15)
put("toon", T("third", 1), -14)
put("zoom", S5 - 0.02, -11)
# 5. шлагбаум
put("squeak", BOOM + 0.02, -15, "start")
put("rise", IN - 0.05, -13)
put("clank", BOOM + 0.5, -16, cut=(1.0, 1.7), pan=0.25)
put("clang", IN, -11, pan=0.1)
put("ok", IN + 0.12, -15, "start")
# 6. помилка
put("sigh", S6 + 0.35, -15, "start", cut=(1.65, 2.9))
put("whoosh", T("relief", 3) + 0.2, -19)
put("error", ERROR, -11, "start")
put("error", ERROR + 0.5, -17, "start")
# 7. обід
put("squeak", OFF - 0.28, -20, "start")
put("switch", OFF, -9, "start")
put("off", OFF + 0.06, -19, "start")
put("wood", SIGN + 0.12, -11)
put("rope", SIGN + 0.75, -20, cut=(0.3, 1.1))

voice = load(HERE / "voice.mp3")
voice = np.vstack([voice, np.zeros((max(0, N - len(voice)), 2))])[:N]
voice *= db(-16.5) / np.sqrt((voice[np.abs(voice).max(1) > 0.02] ** 2).mean())
loud = maximum_filter1d(np.abs(voice).max(1), round(0.25 * SR))
talk = uniform_filter1d((loud > 0.03).astype(float), round(0.22 * SR))

music = load(HERE / "sfx" / "music.mp3")[:N]
music = np.vstack([music, np.zeros((N - len(music), 2))])
music *= db(-22.5) / np.sqrt((music ** 2).mean())
music *= (1 - talk * (1 - db(-7)))[:, None]
when = np.arange(N) / SR
dark = np.interp(when, [0, 0.4, OFF - 0.02, OFF + 0.12, SIGN + 0.1, SIGN + 0.5, LENGTH - 0.9, LENGTH - 0.05], [0, 1, 1, 0.12, 0.12, 0.85, 0.85, 0])
music *= dark[:, None]                                       # світло гасне - музика завмирає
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
