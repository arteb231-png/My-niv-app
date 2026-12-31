"""The sound of the film: voice, music and effects from the sound library, -14 LUFS.

python mix.py [library]     the library is needed only once: the files are copied to sfx/
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = Path(__file__).resolve().parent
SR = 48000
TIMES = json.loads((HERE / "times.json").read_text())
WORDS = json.loads((HERE / "words.json").read_text())
STARTS = {n: a for n, a, b in TIMES["seqs"]}
ENDS = {n: b for n, a, b in TIMES["seqs"]}
LEN = TIMES["length"]
W5, WS, W9 = "Звуки/What if 5 мультфільмів/", "Звуки/What if шорти/", "Звуки/What if шорти 9-10/"
M = "Музика/"
SOURCES = {
    # music
    "m_street": M + "What if 5 мультфільмів — Бадьора мультяшна комедія", "m_greg": M + "What if шорти — Грайлива комедійна пригода", "m_maya": M + "What if шорти 9-10 — Ліфт ретро-лаунж босанова",
    "m_square": M + "Готель і ліфт (без назви) — Джаз готельного лобі 1920-х", "m_bakery": M + "What if шорти 9-10 — Пікнік на хмарі", "m_theo": M + "What if 5 мультфільмів — Чарівна нічна мелодія",
    "m_clock": M + "What if шорти 9-10 — Місяць акордеон і челеста", "m_jazz": M + "Найгірше побачення — Комедійний кафе-джаз", "m_diner": M + "Вона видалила його номер — Тихе нічне меланхолійне піаніно",
    "m_ridge": M + "Маяк — Ніжна різдвяна казка", "m_sam": M + "Не відповідай — Меланхолійне прощання піаніно", "m_new": M + "Я прокинувся 18-річним — Ніжне ностальгійне піаніно зі струнними", "m_final": M + "Зірка — Урочистий різдвяний оркестр",
    # air
    "wind": "Звуки/Кутя/Зимовий вітер за хатою", "town": "Звуки/Вона видалила його номер/Нічне місто за вікном", "crowd": W9 + "Натовп на фестивалі", "quiet": "Звуки/Ключ від квартири/Тиха квартира вночі", "cafe": "Звуки/Найгірше побачення/Затишне кафе",
    "hearth": "Звуки/Маяк/Затишна кімната з піччю", "beach": WS + "Тропічний пляж", "clocks": "Звуки/Готель і ліфт (без назви)/Цокання секундоміра", "storm": "Звуки/Чотири відсотки/Вітер над дахами",
    # effects
    "bell": W5 + "Дзвін міського годинника", "bigbell": "Звуки/Дрібний шрифт/Удар соборного дзвона", "stamp": "Звуки/Готель і ліфт (без назви)/Удар штампа", "stamp2": W5 + "Удар штампа по столу", "snow": WS + "Кроки по снігу", "step": "Звуки/Зірка/Крок у снігу",
    "page": "Звуки/Три бажання/Перегортання сторінки", "page2": "Звуки/Торішній поїзд/Перегортання", "quill": "Звуки/Не бути/Перо по пергаменту", "strike": "Звуки/Не бути/Перо закреслює слово", "whoosh": "Звуки/Двері-портали/Короткий мультяшний вжух", "whoosh2": "Звуки/Козак із дверима/Швидкий мʼякий вжух",
    "deep": "Звуки/Дрібний шрифт/Темний кіношний вжух", "pop": WS + "Яскравий поп", "boing": "Звуки/Зірка/Пружний стрибок боїнг", "scratch": "Звуки/Кутя/Зупинка платівки", "boom": "Звуки/Чотири відсотки/Глибокий бас-удар", "hit": "Звуки/Не бути/Глибокий короткий удар", "tada": "Звуки/Кутя/Драматичний акорд тадам",
    "powerdown": "Звуки/Чотири відсотки/Вимкнення телефону", "coins": "Звуки/Стікмен тестовий фільм/Монети і касовий дзвінок", "rattle": "Звуки/Стікмен епізод 1/Ключі", "dust": W5 + "Падіння з пилом", "gasp": "Звуки/Чотири відсотки/Натовп ахнув", "whisper": "Звуки/Чотири відсотки/Тривожний шепіт натовпу",
    "cheer": WS + "Радість невеликого натовпу", "applause": W5 + "Радість і оплески", "laughs": "Звуки/Кутя/Сімейний сміх", "cricket": "Звуки/Кутя/Незручна тиша цвіркун", "blink": "Звуки/Кутя/Кліпання очима", "pan": W5 + "Удар по чавунній сковорідці", "sizzle": W5 + "Яйце на сковорідці", "dish": "Звуки/Маяк/Тарілку ставлять на стіл",
    "sparkle": "Звуки/Кутя/Блискітка", "magic": "Звуки/Тиша/Чарівна іскорка", "shimmer": "Звуки/Тиша/Зворушливе чарівне мерехтіння", "bells": "Звуки/Кутя/Різдвяні дзвіночки", "ding": WS + "Яскравий дзвіночок", "papers": W5 + "Стос паперів падає", "leaves": "Звуки/Готель і ліфт (без назви)/Вихор паперових листів",
    "ovendoor": WS + "Двері сейфа", "click": "Звуки/Бібліотека Animation engine/Деревʼяне клацання", "creak": "Звуки/Стікмен епізод 1/Скрип дверей", "olddoor": "Звуки/Козак із дверима/Скрип старих дверей", "knock": "Звуки/Маяк/Три стуки у двері", "knock2": "Звуки/Двері-портали/Стукіт",
    "meow": "Звуки/Кутя/Нявкання кота", "purr": "Звуки/Кутя/Муркотіння і хропіння кота", "phone": "Звуки/Вона видалила його номер/Вібрація телефону на столі", "ring": "Звуки/Чотири відсотки/Гудки виклику", "tap": "Звуки/Вона видалила його номер/Дотик до екрана", "sigh": "Звуки/Торішній поїзд/Зітхання",
    "heart": "Звуки/Дрібний шрифт/Повільне глухе серцебиття", "gears": "Звуки/Торішній поїзд/Скрегіт", "slide": "Звуки/Стікмен епізод 1/Пляшку совають", "roll": W5 + "Важка куля котиться", "wheels": "Звуки/Спиною до свята/Котіння", "chair": "Звуки/Торішній поїзд/Скрип", "run": "Звуки/Маяк/Біг угору драбиною", "gulp": "Звуки/Кутя/Кумедний ковток",
    "msg": "Звуки/Стікмен епізод 1/Звук повідомлення", "tick": "Звуки/Дрібний шрифт/Клацання перекидного лічильника", "cloth": "Звуки/Торішній поїзд/Килим",
}


def db(v):
    return 10 ** (v / 20)


def load(key):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "sfx" / f"{key}.mp3"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).copy()


CACHE = {}


def get(key):
    if key not in CACHE:
        CACHE[key] = load(key)
    return CACHE[key]


N = round(LEN * SR)
fx, air, music = (np.zeros((N, 2), "f4") for _ in range(3))
now = 0.0
events = []


def seq(name):
    global now
    now = STARTS[name]


def A(line, d=0.0):
    """Start of a line inside the present sequence."""
    return TIMES["lines"][line][0] - now + d


def E(line, d=0.0):
    return TIMES["lines"][line][1] - now + d


def Wd(line, word, d=0.0):
    a, b, _ = TIMES["lines"][line]
    norm = lambda s: re.sub(r"[^a-z]", "", s.lower())  # noqa: E731
    for w in WORDS:
        if a - .06 <= w["s"] <= b + .06 and norm(w["w"]).startswith(word):
            return w["s"] - now + d
    raise KeyError((line, word))


def put(key, t, level, at="peak", cut=None, pan=0.0, speed=1.0):
    """at: the loudest place falls on t (peak), or the first sound does (start). level: peak in dB."""
    x = get(key)
    if cut:
        x = x[round(cut[0] * SR):round(cut[1] * SR)]
    if speed != 1.0:
        n = int(len(x) / speed)
        x = np.stack([np.interp(np.arange(n) * speed, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype("f4")
    env = np.sqrt(uniform_filter1d((x ** 2).mean(1), 960))
    i = int(np.argmax(env)) if at == "peak" else int(np.argmax(env > .06 * env.max()))
    if at == "start":
        x, i = x[max(0, i - 200):], min(i, 200)
    x = x.copy()
    f = min(len(x) // 3, round(.06 * SR))
    x[-f:] *= np.linspace(1, 0, f)[:, None]
    if cut:
        x[:480] *= np.linspace(0, 1, 480)[:, None]
    x *= np.array([min(1, 1 - pan), min(1, 1 + pan)]) * db(level) / np.abs(x).max()
    s = round((now + t) * SR) - i
    a, b = max(0, s), min(N, s + len(x))
    if a < b:
        fx[a:b] += x[a - s:b - s]
        events.append((round(now + t, 2), key))


def bed(key, a, b, level, edge=.5, skip=0.0):
    """The air of a place; level: RMS in dB. The loop is joined with a soft crossing."""
    x = get(key)[round(skip * SR):]
    n = round((b - a) * SR)
    c = min(SR // 2, len(x) // 4)
    y = np.zeros((n + len(x), 2), "f4")
    ramp = np.linspace(0, 1, c)[:, None]
    p = x.copy()
    p[:c] *= np.sqrt(ramp)
    p[-c:] *= np.sqrt(1 - ramp)
    for i in range(0, n, len(x) - c):
        y[i:i + len(x)] += p
    y = y[:n] * db(level) / np.sqrt((x ** 2).mean())
    e = min(round(edge * SR), n // 3)
    y[:e] *= np.linspace(0, 1, e)[:, None]
    y[-e:] *= np.linspace(1, 0, e)[:, None]
    i = round((now + a) * SR)
    n = min(n, N - i)
    air[i:i + n] += y[:n]


def tune(key, a, b, level=-24.0, skip=0.0, points=None, fade=(.25, .8)):
    """Music from a to b of the sequence; points: (time, loudness) on top of the fades."""
    x = get(key)[round(skip * SR):]
    n = min(round((b - a) * SR), len(x))
    if n < round((b - a) * SR) - SR:
        print(f"! {key}: {b - a:.1f} s are wanted, the file has {n / SR:.1f}")
    y = x[:n] * db(level) / np.sqrt((x[:n] ** 2).mean())
    p, q = max(1, round(fade[0] * SR)), max(1, round(fade[1] * SR))
    y[:p] *= np.linspace(0, 1, p)[:, None]
    y[-q:] *= np.linspace(1, 0, q)[:, None]
    if points:
        y *= np.interp(a + np.arange(n) / SR, *zip(*points)).astype("f4")[:, None]
    i = round((now + a) * SR)
    k = min(n, N - i)
    music[i:i + k] += y[:k]


def steps(key, a, b, every, level, pan=0.0):
    i = 0
    while a + i * every < b:
        put(key, a + i * every, level - 1.5 * (i % 2), "start", pan=pan, speed=1 + .04 * ((i * 7) % 3 - 1))
        i += 1


def score():
    # ---- 1 the street
    seq("street")
    L = ENDS["street"] - now
    tune("m_street", 0, L + .3, -23)
    bed("wind", 0, L, -38)
    bed("town", 0, L, -40)
    put("bell", .05, -9, "start")
    put("deep", 0.0, -16)
    steps("step", .5, A("s3", -.4), .52, -21)
    put("page", A("s2", 1.6), -16)
    for t, k in ((12.15, "whoosh"), (15.43, "whoosh"), (20.18, "whoosh")):
        put(k, t, -11)
        put("coins", t + .25, -19, "start", cut=(0, .9))
    put("powerdown", 15.7, -14, "start")
    put("rattle", 20.3, -16, "start")
    put("roll", A("s6", 1.3), -13)
    put("hit", Wd("s6", "interest"), -8)
    put("stamp", Wd("s7", "me", .3), -7)
    put("cricket", E("s7", .25), -18, "start", cut=(0, .8))
    put("page2", A("s8", -.1), -17)
    put("strike", E("s8", .1), -20)
    # ---- 2 Greg
    seq("greg")
    L = ENDS["greg"] - now
    tune("m_greg", 0, L + .3, -23)
    bed("wind", 0, L, -45)
    put("whoosh2", 0, -16)
    put("creak", .15, -20, "start")
    put("page", Wd("g2", "two", -.1), -17)
    put("whoosh", 14.7, -15)
    put("leaves", 14.9, -19, "start", cut=(0, 1.2))
    put("boing", E("g5", .1), -17)
    put("cricket", E("g6", .1), -19, "start", cut=(0, .7))
    put("boom", 23.72, -5)
    put("hit", 23.72, -8)
    put("pop", Wd("g7", "gone", -.15), -11)
    put("dust", Wd("g7", "dust", -.35), -9)
    put("scratch", A("g8", -.15), -15)
    put("stamp", E("g9", .1), -8)
    put("tada", E("g11", .02), -13, "start")
    put("page2", E("g12", -.1), -15)
    # ---- 3 Maya and Granny
    seq("maya")
    L = ENDS["maya"] - now
    PLATES, BACK, HIT, WHEELS, PAN, STEP, PLATE = 19.83, 22.71, 25.07, 27.08, 29.15, 41.8, Wd("m12", "eat", -.25)
    tune("m_maya", 0, L + .3, -23.5, points=[(0, 1), (PLATES - .3, 1), (PLATES + .3, .28), (BACK + .3, .28), (HIT, 1), (PAN - .05, 1), (PAN + .02, 0), (A("m8", .2), 0), (A("m8", 1.2), .95), (STEP - .1, .95), (STEP, .3), (A("m12"), .8), (99, .9)])
    bed("wind", 0, L, -40)
    bed("town", 0, L, -42)
    put("whoosh2", 0, -16)
    put("msg", Wd("m1", "gif", -.25), -15)
    put("boing", A("m2", 1.9), -19)
    put("strike", E("m3", .1), -18)
    put("shimmer", PLATES + .1, -20, "start")
    put("dish", PLATES + .5, -18)
    put("dish", PLATES + 1.0, -18)
    put("sigh", BACK + 1.1, -20, "start")
    put("stamp", HIT, -7)
    put("wheels", WHEELS, -15, "start", cut=(0, 1.2))
    put("pop", WHEELS + .3, -13)
    put("pan", PAN + .05, -5)
    put("scratch", PAN - .05, -11)
    put("sizzle", PAN + .8, -22, "start")
    put("gulp", E("m9", .1), -15)
    put("step", STEP, -12)
    put("cricket", E("m11", .05), -18, "start", cut=(0, .8))
    put("dish", PLATE + .1, -13)
    put("ding", E("m13", .1), -18)
    put("tap", E("m13", .75), -15)
    put("page2", E("m14", -.1), -17)
    # ---- 4 the square
    seq("square")
    L = ENDS["square"] - now
    CUT, OUT1, CUT2 = 7.26, 18.09, 38.48
    tune("m_square", 0, L + .3, -23.5, points=[(0, 1), (CUT2 - .3, 1), (CUT2 + .3, .55), (99, .55)])
    bed("crowd", 0, L, -36)
    bed("wind", 0, L, -42)
    put("bell", .1, -13, "start")
    put("whisper", 1.0, -24, "start", cut=(0, 5))
    put("whoosh2", CUT, -15)
    put("cloth", A("q3", .5), -12)
    put("tada", A("q3", .6), -16, "start")
    put("cricket", E("q4", .02), -17, "start", cut=(0, .7))
    put("sparkle", E("q5", .05), -18)
    put("whoosh", OUT1, -14)
    put("leaves", Wd("q7", "favors", -.1), -16, "start", cut=(0, 1.4))
    put("coins", Wd("q7", "no"), -18, "start")
    put("page", A("q8", .2), -16)
    put("laughs", E("q9", .1), -21, "start", cut=(0, 1.8))
    put("stamp", Wd("q10", "sticks", .25), -8)
    put("hit", E("q10", .1), -14)
    put("deep", CUT2, -13)
    put("clocks", CUT2 + .5, -22, "start")
    # ---- 5 the bakery
    seq("bakery")
    L = ENDS["bakery"] - now
    TAP, SLAM, BOX, BEACH = 27.55, 29.57, 22.35, 40.65
    tune("m_bakery", 0, BEACH + .1, -23.5, points=[(0, .15), (3.0, .2), (A("b2"), 1), (SLAM - .4, 1), (SLAM - .05, 0), (A("b8", -.1), 0), (A("b8", .3), .9), (E("b10"), .9), (A("b11"), .35), (99, .35)])
    tune("m_bakery", BEACH, L + .3, -25, skip=44)
    bed("hearth", 0, BEACH, -36)
    bed("beach", BEACH, L, -27, edge=.2)
    put("bell", Wd("b1", "eleven", -.1), -12, "start")
    put("sigh", E("b2", -.1), -20)
    put("page", A("b4", -.05), -17)
    put("boing", E("b4", .05), -18)
    put("rattle", BOX, -15, "start", cut=(0, .9))
    put("cricket", E("b6", .02), -18, "start", cut=(0, .8))
    put("click", TAP, -12)
    put("ovendoor", SLAM, -8)
    put("click", SLAM + .5, -14)
    put("stamp", E("b8", .05), -9)
    put("pop", A("b10", 1.0), -20)
    put("shimmer", BEACH - .3, -17, "start")
    # ---- 6 Theo
    seq("theo")
    L = ENDS["theo"] - now
    RISE, PULL = 4.79, 17.47
    tune("m_theo", 0, L + .3, -23)
    bed("quiet", 0, L, -44)
    bed("wind", 0, L, -45)
    put("creak", 0, -18, "start")
    put("dust", RISE + .3, -11)
    put("papers", RISE + .4, -20)
    put("whoosh2", A("t2", -.2), -21)
    put("strike", E("t3", .05), -17)
    put("page", A("t4", .3), -17)
    put("cricket", E("t5", .02), -18, "start", cut=(0, .7))
    put("whoosh", PULL, -14)
    put("dust", PULL + .5, -14)
    put("magic", A("t7", .6), -18, "start")
    put("page2", E("t7", .15), -14)
    put("sparkle", A("t9", .2), -20)
    put("papers", A("t11", .3), -18)
    # ---- 7 the clockmaker
    seq("clock")
    L = ENDS["clock"] - now
    B0, B1, GIVE, DROP, BACK = 13.2, 15.89, 19.86, 24.16, 31.67
    tune("m_clock", 0, L + .3, -23.5, points=[(0, 1), (B0 - .2, 1), (B0 + .3, .15), (B1, .2), (B1 + 1, 1), (DROP - .3, 1), (DROP + .1, .15), (A("c6", .5), .2), (A("c7"), .8), (BACK, 1), (99, 1)])
    for i in range(int(L // 2.9) + 1):  # the clocks of the workshop, silent while she shows the bell
        t = i * 2.9
        if not B0 - 2.5 < t < B1 and not DROP - 2.6 < t < E("c6"):
            put("clocks", t, -25, "start")
    bed("storm", B0, B1, -30, edge=.2)
    put("ding", .3, -20)
    put("sparkle", Wd("c1", "three", 0), -17)
    put("deep", B0, -15)
    put("gears", GIVE, -21, "start", cut=(0, .9))
    put("sparkle", GIVE + .2, -17)
    put("scratch", DROP, -20)
    put("heart", DROP + .3, -15, "start", cut=(0, 3))
    put("gears", BACK, -21, "start", cut=(0, .9))
    put("magic", E("c10", 0), -15, "start")
    put("bell", E("c10", .1), -22, "start")
    # ---- 8 the diner
    seq("diner")
    L = ENDS["diner"] - now
    CUT, P1, P4, CAT = 10.13, 16.14, 23.35, 46.08
    tune("m_jazz", 0, CUT + .1, -23.5, fade=(.25, .3))
    bed("crowd", 0, CUT, -31, edge=.2)
    bed("wind", 0, CUT, -40)
    bed("cafe", CUT, L, -39)
    put("bell", .05, -13, "start")
    for i in range(7):
        put("tap", .9 + 1.27 * i, -21, pan=.5 * (-1) ** i)
    put("cheer", E("d2", -.5), -17, "start", cut=(0, 1.8))
    put("scratch", CUT, -10)
    put("leaves", CUT + .8, -17, "start")
    tune("m_diner", CUT + 1.2, CUT + 31.1, -24, fade=(1.0, 1.5), points=[(0, 1), (A("d8", -.2), 1), (A("d8", .3), .35), (E("d9", -.5), .35), (E("d9"), 1), (99, 1)])
    for q in ("d4", "d5", "d6"):
        put("quill", A(q, -.05), -20, "start", cut=(0, max(.8, E(q) - A(q))))
        put("page2", A(q, -.35), -18)
    for i in range(5):
        put("tap", P4 + .7 + .55 * i, -18, pan=(-.3, -.5, .5, -.6, .6)[i])
    put("cheer", A("d9", -.1), -19, "start", cut=(0, 1.6))
    put("ding", Wd("d9", "big", .3), -17)
    put("step", A("d8", 1.6), -17)
    put("heart", E("d9", .05), -16, "start", cut=(0, 2.4))
    put("dish", A("d11", 1.15), -15)
    put("chair", A("d11", 1.2), -20)
    tune("m_theo", CAT - .3, L + .4, -25, skip=20, fade=(1.0, .8))
    put("purr", CAT + .6, -17, "start")
    put("meow", E("d12", .1), -15)
    put("stamp2", E("d13", .15), -13)
    # ---- 9 the ridge
    seq("ridge")
    L = ENDS["ridge"] - now
    KN1, KN2 = Wd("r8", "once", -.05), A("r9", -.05)
    tune("m_ridge", 0, A("r7", .4), -24, points=[(0, 1), (A("r2", 5), 1), (A("r3"), .7), (99, .6)], fade=(.4, 1.6))
    bed("wind", 0, L, -33)
    bed("storm", 0, L, -38)
    put("bell", .05, -18, "start")
    steps("step", .5, A("r3", -.3), .70, -17)
    put("whisper", A("r2", .5), -26, "start", cut=(0, 8))
    put("gasp", Wd("r2", "hammer", -.1), -24, "start")
    put("heart", A("r2", 5), -18, "start", cut=(0, 4.6))
    put("sigh", E("r7", .2), -21)
    put("knock2", KN1, -9, "start", cut=(0, .45))
    put("knock2", KN2, -7, "start", cut=(0, .45))
    put("olddoor", E("r9", .3), -17, "start", cut=(0, 1.2))
    # ---- 10 Sam
    seq("sam")
    L = ENDS["sam"] - now
    IN, PG, OFF, QUIET, CLOSE, MUG = 14.21, 22.79, 31.44, Wd("p7", "ten", -.1), Wd("p7", "closes"), Wd("p7", "slides", .1)
    tune("m_sam", .2, L, -24.5, fade=(1.2, 2.0), points=[(0, .8), (PG - .5, .9), (PG + .5, .45), (E("p4"), .5), (E("p4", 1), 1), (QUIET - .8, .9), (QUIET + .2, 0), (CLOSE, 0), (MUG + 1.5, .7), (A("p9", -.4), .5), (E("p10"), 1), (99, 1)])
    bed("wind", 0, IN, -37)
    bed("quiet", IN, L, -42)
    bed("wind", IN, L, -48)
    put("olddoor", 0, -20, "start", cut=(1.2, 2.6))
    for k, w in (("tick", "covered"), ("msg", "answered"), ("whoosh2", "drove"), ("click", "showed")):
        put(k, Wd("p1", w, -.05), -19)
    put("chair", IN + .2, -20)
    put("page", IN + 1.1, -16)
    put("page2", IN + 2.4, -16)
    put("page", PG - .1, -15)
    put("quill", PG + 1.0, -23, "start", cut=(0, 3.2))
    for w in ("you", "youd", "before"):
        put("hit", Wd("p4", w, -.05), -21)
    put("heart", E("p4", .1), -16, "start", cut=(0, 2.2))
    put("sigh", E("p5", .1), -20)
    for i in range(5):  # ten seconds: only one clock is heard
        put("click", QUIET + .7 + 1.0 * i, -24)
    put("cloth", CLOSE + .85, -18)
    put("slide", MUG, -14, "start")
    put("dish", MUG + .95, -20)
    put("shimmer", E("p10", .1), -21, "start")
    # ---- 11 midnight
    seq("midnight")
    L = ENDS["midnight"] - now
    for i, t in enumerate((.5, 2.9, 5.6, 8.4, 11.3)):
        put("bigbell", t, -5 - 2.6 * i, "start")
        put("bell", t, -9 - 2.6 * i, "start")
    bed("wind", 0, 13.7, -37)
    bed("hearth", 13.7, 24.1, -37)
    bed("wind", 24.1, L, -40)
    tune("m_new", 4.0, 34.0, -23.5, fade=(2.0, 1.6))
    put("bells", 6.0, -22, "start")
    put("creak", A("z3", -.4), -19, "start")
    put("chair", Wd("z3", "clipboard", -.2), -16)
    put("dish", E("z3", .0), -14)
    put("dish", E("z3b", -.35), -15)
    put("laughs", E("z3b", .15), -23, "start", cut=(0, 2.0))
    put("ring", A("z3c", -1.2), -23, "start", cut=(0, 1.1))
    steps("step", A("z3d", -.3), Wd("z3d", "fifty"), .62, -15)
    put("boing", E("z3d", .05), -19)
    put("strike", E("z3e", .05), -14)
    tune("m_final", A("z4", -.35), L, -21.5, fade=(.3, 2.2), points=[(0, .75), (E("z4"), .8), (E("z4", .8), 1.15), (A("z5", -.2), 1.0), (E("z5", .2), 1.25), (99, 1.25)])
    put("shimmer", Wd("z4", "debt", -.1), -14, "start")
    put("magic", Wd("z4", "clears", 0), -14, "start")
    put("applause", E("z4", .7), -20, "start")
    steps("step", A("z5", -1.8), L - .8, .70, -18)
    put("cheer", E("z5", .15), -17, "start")
    put("bells", E("z5", .1), -19, "start")


def main():
    if len(sys.argv) > 1:
        (HERE / "sfx").mkdir(exist_ok=True)
        for key, src in SOURCES.items():
            shutil.copyfile(f"{sys.argv[1]}/{src}.mp3", HERE / "sfx" / f"{key}.mp3")
    score()
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "voice.mp3"), "-af", "highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.6", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, "<f4")[:N]
    v = np.pad(v, (0, N - len(v)))
    env = maximum_filter1d(np.sqrt(np.maximum(uniform_filter1d(v ** 2, 2400), 0)), 14400)[::240]
    said = uniform_filter1d((env > .02).astype("f4"), 50)
    duck = np.interp(np.arange(N), np.arange(len(said)) * 240, said).astype("f4")[:, None]
    m, a, f = music * db(-7.5) ** duck, air * db(-2) ** duck, fx * db(-3.5) ** duck
    mix = v[:, None] + m + a + f
    mix[-2400:] *= np.linspace(1, 0, 2400)[:, None]
    out = HERE / "out"
    out.mkdir(exist_ok=True)
    rw, wav = out / "raw.wav", out / "mix.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_f32le", str(rw)], input=mix.astype("f4").tobytes(), check=True)
    gain = 0.0
    for _ in range(3):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(rw), "-af", f"volume={gain:.2f}dB,aresample=96000,alimiter=limit={db(-1.8):.4f}:attack=3:release=60:level=false,aresample={SR}", "-c:a", "pcm_s24le", str(wav)], check=True)
        log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
        tail = log[log.rindex("Summary"):]
        lufs, peak = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail)[1]), float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail)[1])
        gain += -14 - lufs
    r = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6)  # noqa: E731
    for q in range(0, int(LEN), 10):
        s = slice(q * SR, (q + 10) * SR)
        w = duck[s, 0] > .9
        print(f"{q:3d}: voice {r(v[s][w]) if w.any() else -99:.0f} | under it: music {r(m[s][w]) if w.any() else -99:.0f} effects {r(f[s][w]) if w.any() else -99:.0f} | free: music {r(m[s][~w]) if (~w).any() else -99:.0f} effects {r(f[s][~w]) if (~w).any() else -99:.0f}")
    print(len(events), "effects", f"{lufs:.1f} LUFS, peak {peak:.1f} dBTP")


if __name__ == "__main__":
    main()
