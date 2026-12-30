"""Звук фільму: голос + ефекти на подіях сцени + музика, що стишується під голосом.

Усі ефекти й музика взяті зі збірки «Зібрані звуки ElevenLabs» (попередні чати), нового нічого не згенеровано.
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
    "tense": "Музика/Чотири відсотки — Кінематографічне наростання напруги",
    "key30": "Музика/Ключ від квартири — Емоційна таємнича історія",
    "farewell": "Музика/Не відповідай — Меланхолійне прощання піаніно",
    "nost": "Музика/Я прокинувся 18-річним — Ніжне ностальгійне піаніно зі струнними",
    "night": "Музика/Вона видалила його номер — Тихе нічне меланхолійне піаніно",
    "door": "Звуки/Ключ від квартири/Скрип підлоги і двері кухні",
    "doorslam": "Звуки/Стікмен епізод 1/Грюкіт дверей",
    "doorcreak": "Звуки/Стікмен епізод 1/Скрип дверей",
    "steps": "Звуки/Тиша/Важкі кроки в офісі",
    "steps2": "Звуки/Спиною до свята/Кроки",
    "office": "Звуки/Таймер чесності/Ранковий офіс",
    "evening": "Звуки/Тиша/Пізній вечір в офісі",
    "paper": "Звуки/Торішній поїзд/Папір",
    "page": "Звуки/Три бажання/Перегортання сторінки",
    "newspaper": "Звуки/What if шорти 9-10/Газета шелестить",
    "safe": "Звуки/What if шорти/Двері сейфа",
    "stamp": "Звуки/What if 5 мультфільмів/Удар штампа по столу",
    "cheer": "Звуки/What if 5 мультфільмів/Радість і оплески",
    "chime": "Звуки/What if шорти/Яскравий дзвіночок",
    "whoosh": "Звуки/Записки/Мʼякий вжух перехід",
    "rewind": "Звуки/Найгірше побачення/Швидке перемотування з годинником",
    "tick": "Звуки/Готель і ліфт (без назви)/Цокання секундоміра",
    "heart": "Звуки/Дрібний шрифт/Повільне глухе серцебиття",
    "low": "Звуки/Не бути/Глибокий короткий удар",
    "glass": "Звуки/Маяк/Тарілку ставлять на стіл",
    "sigh": "Звуки/Торішній поїзд/Зітхання",
    "wsigh": "Звуки/Вона видалила його номер/Сумне жіноче зітхання",
    "shimmer": "Звуки/Тиша/Зворушливе чарівне мерехтіння",
    "cafe": "Звуки/Найгірше побачення/Затишне кафе",
    "nail": "Звуки/Готель і ліфт (без назви)/Удар молотка по цвяху",
    "mop": "Звуки/What if 5 мультфільмів/Швабра рипить",
    "chair": "Звуки/Найгірше побачення/Стілець і сердиті кроки",
    "hall": "Звуки/Готель і ліфт (без назви)/Тихе лобі готелю",
    "pour": "Звуки/Стікмен vik1/Рідина виливається",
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
S1, S2, S3, S4, S5, S6 = g["CUTS"]
SLAP, OPEN, GRAB, DUMP, TAKE, UNFOLD, POUR, PUT, MSAY, LEAVE, GO, ATSAFE, UPSON = (g[k] for k in "SLAP OPEN GRAB DUMP TAKE UNFOLD POUR PUT MSAY LEAVE GO ATSAFE UPSON".split())
N = round(LENGTH * SR)
WHEN = np.arange(N) / SR
bus, beds, music = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
events = []


def put(key, t, level, at="peak", cut=None, pan=0.0):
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
    x = x * db(level) / np.abs(x).max() * [min(1, 1 - pan), min(1, 1 + pan)]
    s = round(t * SR) - i
    a, b = max(0, s), min(N, s + len(x))
    bus[a:b] += x[a - s:b - s]
    events.append((round(t, 2), key))


def lay(track, key, a, b, level, start=0.0, fade=(0.6, 0.8)):
    """Довгий звук від a до b секунд фільму; level - середня гучність, дБ. Коротший файл повторюється із перетіканням."""
    x = load(HERE / "sfx" / f"{key}.mp3")
    x = x[round(start * SR):]
    n, q = round((b - a) * SR), round(0.5 * SR)
    while len(x) < n:
        r = np.linspace(0, 1, q)[:, None]
        x = np.vstack([x[:-q], x[-q:] * (1 - r) + x[:q] * r, x[q:]])
    x = x[:n].copy()
    x *= db(level) / np.sqrt((x ** 2).mean())
    i, o = round(fade[0] * SR), round(fade[1] * SR)
    x[:i] *= np.linspace(0, 1, i)[:, None]
    x[-o:] *= np.linspace(1, 0, o)[:, None]
    s = round(a * SR)
    m = min(N - s, n)
    track[s:s + m] += x[:m]


# тло кімнат
lay(beds, "office", 0, S2, -43, fade=(0.1, 0.05))
lay(beds, "office", S3, S4, -43, fade=(0.05, 0.3))
lay(beds, "evening", S4, S5, -42, fade=(0.3, 0.05))
lay(beds, "office", S5, S6, -44, fade=(0.05, 0.1))
lay(beds, "cafe", GO, LENGTH, -36, fade=(0.5, 1.0))

# музика: загадка -> тиша під розмову -> напруга читання -> серце -> прощання -> тепло
READ_END = T("paper", "зобов", "e")
lay(music, "key30", 0, S3 + 0.4, -23, fade=(0.05, 1.0))
lay(music, "night", S3, S4 + 0.8, -24, fade=(0.8, 1.2))
lay(music, "farewell", S4 + 0.2, READ_END - 9.4, -24.5, fade=(1.2, 1.2))
lay(music, "tense", READ_END - 9.95, READ_END + 0.08, -23.5, fade=(1.0, 0.03))
lay(music, "farewell", T("maybe") - 0.3, S5 + 0.2, -23, start=31.0, fade=(1.0, 1.4))
lay(music, "nost", S5 - 0.1, LENGTH, -21.5, start=30.0 - (LENGTH - S5) - 0.1, fade=(0.8, 0.9))

# 1. без попередження
put("doorslam", 0.12, -13)
put("steps", 0.45, -15, "start")
put("paper", T("door", 7), -16)
put("low", T("door", 17) + 0.1, -14)
put("steps2", T("mum", 1), -24, "start", cut=(0, 2.2))
# 2. новини
put("whoosh", T("news", 3), -14)
put("cheer", T("news", 7) + 0.2, -13, "start")
# 3. розмова
put("chair", T("sat", 1) - 0.1, -19, "start", cut=(0.0, 1.2), pan=-0.2)
for i in range(4):
    put("chime", T("sat", 4) + 0.35 * i + 0.06, -20 - i, cut=(0, 0.6))
put("stamp", SLAP, -10)
put("paper", SLAP + 0.02, -14)
put("steps2", UPSON + 0.5, -21, "start", cut=(0, 1.1), pan=0.2)
put("doorcreak", OPEN, -20, "start", pan=0.25)
put("page", GRAB + 0.05, -17)
put("safe", GRAB + 0.85, -14, pan=0.25)
for i in range(6):
    put("paper", DUMP[0] + (DUMP[1] - DUMP[0]) * (i + 0.6) / 6, -17 + i % 2)
# 4. сорок хвилин
put("rewind", S4 + 0.1, -18)
put("tick", S4 + 0.2, -19, "start")
put("tick", T("forty", 4), -21, "start", cut=(0, 2.0))
for i in range(7):
    put("page", S4 + 0.35 + 0.42 * i, -21 - i % 2)
put("newspaper", T("where"), -20, "start", cut=(0, 0.6))
put("low", T("lines", 5) + 0.35, -12)
put("newspaper", UNFOLD - 0.05, -15, "start", cut=(0, 1.4))
for a in ("якщо", "зменшується"):
    put("whoosh", T("paper", a) + 0.15, -20)
put("chime", T("paper", 23) + 0.1, -17)
put("whoosh", T("voice", 3) + 0.1, -21)
lay(bus, "heart", T("voice"), T("child") - 0.1, -22, fade=(0.2, 0.3))
put("page", T("voice", 5) + 0.2, -16)
put("newspaper", T("child") - 0.1, -13, "start", cut=(0, 1.3))
put("paper", T("maybe") + 1.6, -17)
# 5. склянка
put("steps2", T("maybe", 28), -21, "start", cut=(0, 1.4))
lay(bus, "pour", POUR[0], POUR[1] - 0.05, -25, fade=(0.15, 0.15))
put("glass", PUT + 0.28, -11)
put("shimmer", T("glass", 10), -23, "start")
put("wsigh", MSAY - 0.75, -20, "start", cut=(0, 1.2))
put("chair", LEAVE, -19, "start", cut=(0, 1.2))
put("steps", LEAVE + 0.9, -17, "start", pan=-0.3)
put("doorcreak", LEAVE + 1.0, -21, "start", pan=-0.4)
put("doorslam", T("free", 1, "e") + 0.5, -16, pan=-0.4)
put("sigh", T("free", 5), -19, "start")
# 6. рамка й Рашид
hung = T("frame", 4) + 0.35
put("nail", hung, -13, pan=0.2)
put("page", T("frame", 7) + 0.3, -20)
put("chime", T("frame", 7) + 0.6, -19)
put("mop", T("rashid", "швабру") - 0.1, -20, "start", cut=(0, 1.0))
put("doorcreak", T("rashid", "ліжко"), -23, "start")
put("whoosh", GO + 0.25, -15)
put("shimmer", T("rashid", "сином"), -18, "start")
put("chime", T("rashid", "рахунок") + 0.1, -14)

voice = load(HERE / "voice.mp3")
voice = np.vstack([voice, np.zeros((max(0, N - len(voice)), 2))])[:N]
voice *= db(-16.5) / np.sqrt((voice[np.abs(voice).max(1) > 0.02] ** 2).mean())
loud = maximum_filter1d(np.abs(voice).max(1), round(0.25 * SR))
talk = uniform_filter1d((loud > 0.03).astype(float), round(0.22 * SR))

music *= (1 - talk * (1 - db(-6)))[:, None]
bus *= (1 - 0.25 * talk)[:, None]
mix = voice + bus + beds + music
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
print(f"\n{lufs:.1f} LUFS, true peak {peak:.1f} dBTP | під голосом: голос {rms(voice[said]):.1f}, музика {rms(music[said]):.1f}, ефекти {rms(bus[said]):.1f}, тло {rms(beds[said]):.1f} dB")
print("найтихіші місця між словами:", [f"{i / 2:.1f}s {rms(mix[i * SR // 2:(i + 1) * SR // 2]):.0f}" for i in range(int(LENGTH * 2)) if rms(mix[i * SR // 2:(i + 1) * SR // 2]) < -40])
