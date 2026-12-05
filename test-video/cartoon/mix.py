"""Звук фільму: голос, музика, шуми й ефекти — усе з одного таймлайну (timing.json + cues.json).
Запуск: python3 mix.py  →  out/mix.wav (48 кГц, стерео, до нормалізації гучності).
Потрібні лише numpy і ffmpeg (для читання WAV з будь-якою частотою)."""
import json, os, subprocess, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
TL = json.load(open(os.path.join(HERE, "timing.json"), encoding="utf-8"))
CU = json.load(open(os.path.join(HERE, "cues.json")))
DUR = TL["DUR"]
N = int(DUR * SR)
rng = np.random.default_rng(7)

L = np.zeros(N); R = np.zeros(N)                 # ефекти (стерео)
BL = np.zeros(N); BR = np.zeros(N)               # підкладка: музика + атмосфера (стерео)
V = np.zeros(N)                                  # голос (моно, по центру)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(HERE, path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def add(buf_l, buf_r, x, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:N - i] * gain
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf_l[i:i + len(x)] += x * gl * 1.414
    if buf_r is not None: buf_r[i:i + len(x)] += x * gr * 1.414


def sfx(x, t, gain=1.0, pan=0.0): add(L, R, x, t, gain, pan)
def bed(x, t, gain=1.0, pan=0.0): add(BL, BR, x, t, gain, pan)
def db(x): return 10 ** (x / 20)
def tt(d): return np.arange(int(d * SR)) / SR


def bandnoise(d, lo, hi, seed=None):
    g = np.random.default_rng(seed) if seed is not None else rng
    n = int(d * SR); X = np.fft.rfft(g.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X *= ((f >= lo) & (f <= hi)) * 1.0
    y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)


def env(n, a, d, shape=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * shape / max(d, 1e-4))
    return e


def sweep(d, f0, f1, wave_="sine"):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) if wave_ == "sine" else (2 * ((ph / (2 * np.pi)) % 1) - 1)


def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X /= np.sqrt(1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))


def pluck(freq, d, bright=0.5, decay=0.996, seed=0):
    """Karplus–Strong (піцикато, щипкові): векторизовано блоками по одному періоду."""
    n = int(d * SR); P = max(2, int(SR / freq)); g = np.random.default_rng(seed)
    y = np.zeros(n + P + 1); y[:P] = lowpass(g.uniform(-1, 1, P * 4), 1500 + 6000 * bright)[:P]
    for k in range(1, (n // P) + 2):
        a, b = k * P, min((k + 1) * P, n + P + 1)
        if a >= len(y): break
        prev = y[a - P:b - P]; prev2 = y[a - P - 1:b - P - 1] if a - P - 1 >= 0 else np.concatenate([[0], y[a - P:b - P - 1]])
        y[a:b] = decay * 0.5 * (prev + prev2)
    y = y[:n] * env(n, 0.002, d, 2.5); return y / (np.abs(y).max() + 1e-9)


def mallet(freq, d, hard=1.0):
    t = tt(d); y = np.sin(2 * np.pi * freq * t) + .35 * np.sin(2 * np.pi * freq * 3.98 * t) * np.exp(-t * 30) * hard + .15 * np.sin(2 * np.pi * freq * 9.1 * t) * np.exp(-t * 60)
    return y * env(len(t), 0.002, d, 5)


def bell(freq, d):
    t = tt(d); parts = [(1, 1), (2.76, .5), (5.4, .3), (8.93, .15)]
    return sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * (3 + r * 1.5)) for r, a in parts) * np.minimum(1, t / .002)


def midi(m): return 440 * 2 ** ((m - 69) / 12)


# ───────────── голос: компресія, щоб пікові склади не стирчали
for ph in TL["phrases"]:
    x = load(ph["file"])
    e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same")) + 1e-6
    gain = np.minimum(1, (e / (np.percentile(e, 90))) ** -0.35)   # м'яке стиснення ~1.5:1 над рівнем 90-го перцентиля
    x = x * gain
    x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * db(-18)
    add(V, None, x, ph["t0"], 1.0)

# ───────────── музика: день (грайливе піцикато + маримба), ніч (крадькома: бас-піцикато + дерев'яний блок)
BPM = 132; BEAT = 60 / BPM; E = BEAT / 2
night0 = CU["dissolve"][0]
F = 53   # фа
day_mel = [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 77, 1), (4, 76, 2), (6, 72, 1), (7, 74, 1),
           (8, 72, 1), (9, 76, 1), (10, 79, 1), (11, 81, 1), (12, 79, 2), (14, 77, 1), (15, 76, 1),
           (16, 74, 1), (17, 77, 1), (18, 81, 1), (19, 79, 1), (20, 77, 2), (22, 76, 1), (23, 74, 1),
           (24, 72, 1), (25, 76, 1), (26, 79, 1), (27, 84, 2), (29, 0, 1), (30, 79, 1), (31, 77, 1)]
bass = [53, 53, 60, 60, 58, 58, 60, 60]
t = 0.0; k = 0
while t < night0 - .05:
    i = k % 32
    for (pos, m, ln) in day_mel:
        if pos == i and m: bed(pluck(midi(m), .35, .55, .993, seed=k), t, db(-34), -.25)
    if i % 2 == 0: bed(pluck(midi(bass[(i // 4) % 8] - 12), .5, .3, .995, seed=500 + k), t, db(-31), .1)
    if i % 4 == 2: bed(mallet(midi(bass[(i // 4) % 8] + 12 + 4), .4), t, db(-39), .3)
    t += E; k += 1
# ніч: крадькома в ре мінорі, на «А потворне…» музика рідшає, перед «ніхто» — тиша
night_bass = [50, 0, 57, 0, 53, 0, 57, 0, 50, 0, 57, 0, 56, 0, 55, 0]
t = night0 + .1; k = 0
while t < CU["leave"] - .1:
    i = k % 16; thin = t > CU["look"]
    m = night_bass[i]
    if m and (not thin or i % 4 == 0): bed(pluck(midi(m - 12), .45, .25, .994, seed=900 + k), t, db(-28), -.1)
    if i % 2 == 1 and not thin: bed(bandnoise(.05, 1800, 4000, seed=k) * env(int(.05 * SR), .001, .04, 6), t, db(-36), .35)   # дерев'яний блок
    if i in (2, 10) and not thin: bed(pluck(midi(74 if i == 2 else 73), .3, .6, .99, seed=k + 40), t, db(-33), .3)
    t += E; k += 1
# фінальний акорд-удар на «ніхто»
for j, m in enumerate([62, 65, 69, 74]): bed(pluck(midi(m), 1.0, .7, .996, seed=3000 + j), CU["glint"] + .1 + j * .025, db(-27), -.3 + j * .2)
bed(pluck(midi(38), 1.0, .3, .997, seed=3100), CU["glint"] + .1, db(-24), 0)

# ───────────── атмосфера: день — вітерець і пташки; ніч — цвіркуни (вступають раніше за наплив: J-cut)
wind = bandnoise(DUR, 120, 900, seed=1) * (0.6 + 0.4 * np.sin(2 * np.pi * .17 * tt(DUR) + 1))
dayk = np.clip((night0 + .15 - tt(DUR)) / .4, 0, 1)
bed(wind * dayk, 0, db(-40), -.2); bed(bandnoise(DUR, 150, 1000, seed=2) * dayk, 0, db(-42), .4)
for tb, f0, pan in [(.55, 3200, .6), (.75, 3600, .6), (1.95, 2900, -.5), (2.8, 3400, .5), (3.9, 3100, -.6)]:
    for j in range(3): bed(sweep(.07, f0, f0 * 1.35) * env(int(.07 * SR), .005, .05, 3), tb + j * .09, db(-38), pan)
cr0 = night0 - .25
tc = cr0
while tc < DUR:
    n = int(.03 * SR); ch = np.sin(2 * np.pi * 4300 * tt(.03)) * (np.sin(np.pi * np.arange(n) / n) ** 2) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 120 * tt(.03))))
    fade = min(1, (tc - cr0) / .5)
    for j in range(3): bed(ch, tc + j * .045, db(-39) * fade, .5 * np.sin(tc * 3))
    tc += .38 + .1 * np.sin(tc * 7)
nightbed = bandnoise(DUR, 80, 500, seed=3) * np.clip((tt(DUR) - cr0) / .5, 0, 1)
bed(nightbed, 0, db(-44), 0)

# ───────────── ефекти (кожна дія на екрані має звук)
def thump(d=.35, f=70): tq = tt(d); return np.sin(2 * np.pi * f * tq * (1 - .3 * tq)) * env(len(tq), .002, d, 7) + .5 * bandnoise(d, 80, 700) * env(len(tq), .001, d * .5, 9)
def dig(): d = .22; return .6 * bandnoise(d, 2000, 6000) * env(int(d * SR), .003, .06, 8) + .8 * bandnoise(d, 100, 900) * env(int(d * SR), .02, .18, 6)
def whoosh(d, lo, hi, peak=.6):
    n = int(d * SR); x = np.arange(n) / n; e = np.where(x < peak, (x / peak) ** 2, ((1 - x) / (1 - peak)) ** 1.5)
    y = np.zeros(n); seg = 8
    for s_ in range(seg):   # полоса, що ковзає вгору: «свист» повітря
        a, b = s_ * n // seg, (s_ + 1) * n // seg; c = lo * (hi / lo) ** (s_ / (seg - 1))
        y[a:b] = bandnoise(d, c * .7, c * 1.4, seed=s_)[a:b]
    return lowpass(y, hi * 1.2) * e
def ting(f=2637): return bell(f, .9) + .6 * bell(f * 1.5, .9)
def pop(): d = .12; return sweep(d, 300, 900) * env(int(d * SR), .002, .08, 5)

c = CU
sfx(bandnoise(.18, 300, 1800, seed=11) * env(int(.18 * SR), .02, .15, 4) * np.sin(2 * np.pi * 9 * tt(.18)) ** 2, c["chestOpen"] - .05, db(-24), -.2)   # скрип кришки
for j, f in enumerate([1568, 2093, 2637, 3136]): sfx(bell(f, .9), c["chestOpen"] + j * .05, db(-26), -.3 + j * .2)     # блиск золота
sfx(thump(.12, 160) * .7, c["chestClose"], db(-22), -.2)                                                                   # клац кришки
sfx(sweep(c["drop"][1] - c["drop"][0], 1400, 380) * env(int((c["drop"][1] - c["drop"][0]) * SR), .01, .3, .4), c["drop"][0], db(-30), -.2)   # свисток падіння
sfx(thump(.45, 62), c["drop"][1], db(-14), -.15)                                                                           # гуп у яму
for d in c["digs"]: sfx(dig(), d - .02, db(-21), -.15)
for d in c["taps"]: sfx(thump(.15, 110) * .6, d, db(-24), -.15)
sfx(whoosh(c["whip1"][1] - c["whip1"][0] + .1, 300, 3500, .55), c["whip1"][0] - .03, db(-17), .2)                        # кидок камери
lm, lf, lf2 = load("audio/laugh_m.wav"), load("audio/laugh_f.wav"), load("audio/laugh_f2.wav")
for x, tl, g, p in [(lm, c["laugh"][0] + .02, -20, -.45), (lf, c["laugh"][0] + .12, -21, 0), (lf2, c["laugh"][0] + .25, -22, .45), (lm, c["laugh"][0] + .95, -24, -.35), (lf, c["laugh"][0] + 1.0, -25, .3)]:
    sfx(x / (np.abs(x).max() + 1e-9), tl, db(g), p)
sfx(whoosh(.45, 200, 1500, .7), c["dissolve"][0] - .1, db(-28), 0)                                                         # наплив
for k in range(5): sfx(thump(.08, 220) * .4 + bandnoise(.08, 1500, 4000, seed=k) * env(int(.08 * SR), .001, .04, 6) * .3, c["robbersIn"][0] + .1 + k * .13, db(-27), -.4 + k * .08)   # навшпиньки
for j, h in enumerate(c["holes"]): sfx(dig(), h - .03, db(-19), -.2 + .07 * j); sfx(thump(.25, 85) * .5, h + .02, db(-24), 0)
for a, b in c["zips"]: sfx(whoosh(b - a + .12, 600, 4000, .4), a - .03, db(-24), .3)
sfx(whoosh(c["flight"][1] - c["flight"][0] + .15, 250, 4500, .55), c["flight"][0] - .05, db(-16), .4)                       # проліт до дерева
for k in range(5): sfx(thump(.07, 200) * .35, c["walk2"][0] + .08 + k * .15, db(-29), .4)
for k in range(5): sfx(thump(.07, 200) * .35, c["leave"] + .05 + k * .16, db(-30), .55)
fu = load("audio/fu.wav"); sfx(fu / (np.abs(fu).max() + 1e-9), c["disgust"] + .3, db(-24), .35)                          # «фу!» під «дерево»
sfx(sweep(.32, 220, 150, "saw") * env(int(.32 * SR), .01, .3, 3), c["disgust"], db(-33), .3)                              # «бвомп»
sfx(bandnoise(.3, 300, 2000, seed=21) * (0.5 + .5 * np.sin(2 * np.pi * 22 * tt(.3))) * env(int(.3 * SR), .02, .25, 3), c["shake"], db(-33), .3)   # мотання головою
sfx(pop(), c["peek"], db(-23), -.4)
sfx(ting(), c["glint"], db(-21), -.4)

# ───────────── зведення
BL *= db(5); BR *= db(5)   # підкладка на 18–24 дБ тихіша за голос (RULEBOOK 2.7)
music = np.stack([L + BL, R + BR], 1); bedm = np.stack([BL, BR], 1)
# приглушення під голос (side-chain): −6 дБ, коли звучить голос
ve = np.convolve(np.abs(V), np.ones(2400) / 2400, "same"); duck = 1 - .5 * np.clip(ve / (ve.max() * .25), 0, 1)
duck = np.convolve(duck, np.ones(4800) / 4800, "same")
mix = music * duck[:, None] + np.stack([V, V], 1)
mix *= 0.9 / (np.abs(mix).max() + 1e-9)
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
with wave.open(os.path.join(HERE, "out", "mix.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
rv = np.sqrt(np.mean(V[np.abs(V) > 1e-3] ** 2)); rm = np.sqrt(np.mean((bedm * duck[:, None]) ** 2) + 1e-12)
print(f"mix.wav {DUR:.2f}s  voice RMS {20*np.log10(rv):.1f} dB, bed (music+ambience) RMS {20*np.log10(rm):.1f} dB → voice/bed {20*np.log10(rv/rm):.1f} dB")
