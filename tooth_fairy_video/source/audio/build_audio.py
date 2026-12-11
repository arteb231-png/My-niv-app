# Звук «Зубна фея»: атмосфери + ефекти на кожну дію (§16.3) + музика (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 61.6; N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(6)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(n, a, r): e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na); nr = max(1, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def sm(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def put(bus, sig, at, pan=0.0, g=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n <= 0 or i < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    bus[0, i:i + n] += sig[:n] * g * l * 1.414; bus[1, i:i + n] += sig[:n] * g * r * 1.414
fx = np.zeros((2, N)); amb = np.zeros((2, N)); mus = np.zeros((2, N))
X = lambda d: np.arange(int(d * SR)) / SR

# ---- звукові «цеглинки» ----
def whoosh(d, lo, hi, peak=0.6):
    n = int(d * SR); x = np.linspace(0, 1, n); e = np.where(x < peak, (x / peak) ** 2.2, ((1 - x) / (1 - peak)) ** 1.6)
    no = rng.standard_normal(n); out = np.zeros(n); seg = 2048
    for s0 in range(0, n, seg // 2):
        fc = lo * (hi / lo) ** np.sin(np.pi * min(1, s0 / n)); ch = bp(no[s0:s0 + seg], fc * 0.6, min(fc * 1.6, 20000)); out[s0:s0 + len(ch)] += ch * np.hanning(len(ch))
    return out * e
def thump(d=0.35, f=90):
    x = X(d); return (np.sin(2 * np.pi * f * x * (1 - 0.4 * x)) * np.exp(-x * 18) + lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 40) * 0.8)
def jingle(k=6, d=0.9, bright=1.0):
    out = np.zeros(int(d * SR) + SR // 2)
    for j in range(k):
        at = rng.uniform(0, d * 0.5); x = X(0.6); f0 = rng.uniform(2600, 4200) * bright
        s = sum(a * np.sin(2 * np.pi * f0 * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 9), (2.76, 0.5, 14), (5.4, 0.25, 20)])
        i = int(at * SR); out[i:i + len(s)] += s * rng.uniform(0.5, 1) * np.minimum(1, x / 0.001)
    return out
def steps(n, gap, soft=1.0, lo=200, hi=2500):
    out = np.zeros(int((n * gap + 0.3) * SR))
    for k in range(n):
        x = X(0.12); s = bp(rng.standard_normal(len(x)), lo, hi) * np.exp(-x * 45) + np.sin(2 * np.pi * 110 * x) * np.exp(-x * 40) * 0.6
        i = int((k * gap + rng.uniform(-0.01, 0.01)) * SR); i = max(0, i); out[i:i + len(s)] += s * soft * rng.uniform(0.7, 1)
    return out
def creak(d=0.6, f0=170):
    x = X(d); f = f0 + 60 * np.sin(2 * np.pi * 2.5 * x) + 40 * x
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(len(x)) > 0.3); return bp(s.astype(float), 350, 2400) * env(len(x), 0.05, 0.2)
def wood_bang(d=0.5, f=140):
    x = X(d); return (np.sin(2 * np.pi * f * x) * np.exp(-x * 22) + 0.5 * np.sin(2 * np.pi * f * 2.3 * x) * np.exp(-x * 30) + bp(rng.standard_normal(len(x)), 300, 3000) * np.exp(-x * 60))
def chime(f=1568, d=1.6):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 2.4), (2.0, 0.35, 3.5), (3.01, 0.2, 5)]) * np.minimum(1, x / 0.003)
def bell(f=196, d=4.0):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 0.8), (2.0, 0.6, 1.1), (2.4, 0.4, 1.4), (3.0, 0.3, 1.8), (4.2, 0.2, 2.5)]) * np.minimum(1, x / 0.004)
def flutter(d=0.6):
    x = X(d); return bp(rng.standard_normal(len(x)), 300, 2000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 26 * x))) * env(len(x), 0.05, 0.15)
def boing(d=0.55, f=220):
    x = X(d); ph = 2 * np.pi * np.cumsum(f * (1 + 0.5 * np.sin(2 * np.pi * 14 * x) * np.exp(-x * 5))) / SR; return np.sin(ph) * np.exp(-x * 5.5) * np.minimum(1, x / 0.005)
def puff(d=0.7):
    x = X(d); return lp(rng.standard_normal(len(x)), 500) * env(len(x), 0.02, 0.5) + lp(rng.standard_normal(len(x)), 150) * np.exp(-x * 6) * 0.8
def rustle(d=0.4):
    x = X(d); return hp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.55), 2200) * env(len(x), 0.04, 0.2)
def shimmer(d=1.2, n=24, lo=1800, hi=5200):
    out = np.zeros(int((d + 0.8) * SR))
    for k in range(n):
        at = k / n * d; f = lo * (hi / lo) ** (k / n); x = X(0.7); s = np.sin(2 * np.pi * f * x) * np.exp(-x * 6) * np.minimum(1, x / 0.002)
        i = int(at * SR); out[i:i + len(s)] += s * 0.6
    return out


def beep(f=2700, d=0.11):
    x = X(d); return np.sin(2 * np.pi * f * x) * env(len(x), 0.004, 0.02)
def tick(f=3200):
    x = X(0.03); return bp(rng.standard_normal(len(x)), f * 0.7, f * 1.4) * np.exp(-x * 220) + np.sin(2 * np.pi * f * x) * np.exp(-x * 160) * 0.4
def shopbell(d=1.4):
    a = chime(2093, d); n = len(a); b = 0.7 * chime(2637, d)[:n]; c = np.pad(0.5 * chime(3136, d), (int(0.06 * SR), 0))[:n]; return a + b + c
def clink(f=1900):
    x = X(0.25); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 18), (2.4, 0.6, 26), (3.9, 0.3, 34)]) * np.minimum(1, x / 0.001)
def clack(f=900, d=0.12):
    x = X(d); return bp(rng.standard_normal(len(x)), f * 0.6, f * 2.5) * np.exp(-x * 70) + np.sin(2 * np.pi * f * 0.5 * x) * np.exp(-x * 60) * 0.5
def meow(d=0.55, f0=620):
    x = X(d); f = f0 * (1 + 0.35 * np.sin(np.pi * x / d)) ; ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(ph * m) / m ** 1.2 for m in range(1, 7)) * env(len(x), 0.06, 0.25); return bp(s, 400, 4000)
def snore(d=2.2):
    x = X(d); inh = (x < d * 0.45); u = x / (d * 0.45); w = (x - d * 0.45) / (d * 0.55)
    s = np.where(inh, lp(rng.standard_normal(len(x)), 180) * np.sin(np.pi * np.clip(u, 0, 1)) * (1 + 0.8 * np.sign(np.sin(2 * np.pi * 38 * x))),
                 bp(rng.standard_normal(len(x)), 600, 2400) * 0.35 * np.sin(np.pi * np.clip(w, 0, 1)) ** 2)
    return s * env(len(x), 0.05, 0.1)
def shh(d=0.7):
    x = X(d); return hp(rng.standard_normal(len(x)), 2500) * env(len(x), 0.08, 0.35)
def scrape(d=0.8):
    x = X(d); return bp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.4), 500, 3000) * env(len(x), 0.08, 0.2)
def slap():
    x = X(0.15); return bp(rng.standard_normal(len(x)), 500, 5000) * np.exp(-x * 55) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 50) * 0.5
def pop():
    x = X(0.12); return np.sin(2 * np.pi * (500 + 2500 * x) * x) * np.exp(-x * 40)
def mrr(d=0.9):                                                          # котяче позіхання: «мня-а-а»
    x = X(d); f = 380 + 260 * np.sin(np.pi * x / d) - 120 * x; ph = 2 * np.pi * np.cumsum(f) / SR
    return bp(sum(np.sin(ph * m) / m for m in range(1, 6)) * env(len(x), 0.1, 0.4), 250, 3500) + 0.3 * lp(rng.standard_normal(len(x)), 1200) * env(len(x), 0.2, 0.4)

def crackle(d):                                                          # тріск дров
    n = int(d * SR); out = lp(rng.standard_normal(n), 300) * 0.25
    for _ in range(int(d * 9)):
        i = rng.integers(0, n - 2000); k = rng.uniform(0.3, 1); x = X(0.012); out[i:i + len(x)] += bp(rng.standard_normal(len(x)), 1500, 7000) * np.exp(-x * 400) * k
    return out
def bikebell(d=1.2):                                                     # «дзинь» велодзвоника
    x = X(d); return sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * dd) for f, a, dd in [(3150, 1, 3.5), (3420, 0.8, 3.8), (6900, 0.3, 7), (8350, 0.2, 9)]) * np.minimum(1, x / 0.001) * (1 + 0.4 * np.sin(2 * np.pi * 22 * x))
def scale_creak(d=0.5, f0=230):
    x = X(d); f = f0 + 80 * np.sin(np.pi * x / d); s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(len(x)) > 0.45); return bp(s.astype(float), 600, 3000) * env(len(x), 0.05, 0.2)
def metal(f=1250, d=0.8):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 5), (2.76, 0.5, 8), (5.4, 0.25, 12)]) * np.minimum(1, x / 0.001)
def gliss(d=1.0, lo=800, hi=3200, n=14):
    out = np.zeros(int((d + 1.0) * SR))
    for k in range(n): at = k / n * d; f = lo * (hi / lo) ** (k / n); x = X(0.9); s = sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 4), (2, 0.3, 6), (3, 0.15, 9)]) * np.minimum(1, x / 0.002); i = int(at * SR); out[i:i + len(s)] += s * 0.5
    return out
def scribble(d=1.0):
    x = X(d); return bp(rng.standard_normal(len(x)), 2500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 7 * x) ** 2) * env(len(x), 0.05, 0.1)
def yay(d=0.9, f0=520):                                                  # радісний вигук ельфів (синтез голосових формант)
    x = X(d); f = f0 * (1 + 0.25 * np.sin(np.pi * x / d)); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 12))
    return (bp(src, 600, 1100) + 0.7 * bp(src, 1700, 2600)) * env(len(x), 0.04, 0.35)
def hmm(d=2.6, f0=150):
    x = X(d); f = f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.7 * x)); ph = 2 * np.pi * np.cumsum(f) / SR; return lp(sum(np.sin(ph * m) / m ** 1.5 for m in range(1, 8)), 900) * env(len(x), 0.4, 0.8)
def match():
    x = X(0.5); return bp(rng.standard_normal(len(x)), 1500, 6000) * np.exp(-x * 9) * (x < 0.18) + lp(rng.standard_normal(len(x)), 700) * env(len(x), 0.1, 0.3) * 0.6

def splash(d=0.5):                                                       # хлюп рідини
    x = X(d); return bp(rng.standard_normal(len(x)), 300, 2500) * np.exp(-x * 9) * (1 + np.sin(2 * np.pi * 26 * x) * 0.5)
def zap(d=0.3):                                                          # електричне мерехтіння
    x = X(d); return (np.sign(np.sin(2 * np.pi * 100 * x)) * 0.3 + bp(rng.standard_normal(len(x)), 2000, 6000)) * env(len(x), 0.005, 0.1)
def hum(d, f=100):
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * 2 * f * x)) * env(len(x), 0.05, 0.3)
def ding(f=1320, d=1.0):                                                 # «лічильник незручностей»
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 6)) * np.exp(-x * 4) * np.minimum(1, x / 0.002)
def heel(f=1100):
    x = X(0.12); return bp(rng.standard_normal(len(x)), f, f * 3) * np.exp(-x * 60) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 50) * 0.3
def chatter(n):                                                          # гомін кав'ярні: формантні «голоси» без слів
    out = np.zeros(n); tt = np.arange(n) / SR
    for k in range(7):
        f0 = rng.uniform(110, 240); syl = (np.sin(2 * np.pi * rng.uniform(2.5, 4.5) * tt + k) > 0.2) * (np.sin(2 * np.pi * rng.uniform(0.1, 0.25) * tt + k * 2) > -0.3)
        v = np.sin(2 * np.pi * f0 * (1 + 0.04 * np.sin(2 * np.pi * 0.7 * tt + k)) * tt); out += bp(v * syl, 300, 1800) * rng.uniform(0.5, 1)
    return lp(out, 1500)

def laugh(n=5, f0=260, gap=0.16):                                        # «ха-ха-ха» (форманти)
    out = np.zeros(int((n * gap + 0.4) * SR))
    for k in range(n):
        x = X(0.13); f = f0 * (1.1 - 0.03 * k) * (1 + 0.1 * np.sin(np.pi * x / 0.13)); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 10)) + 0.3 * rng.standard_normal(len(x))
        s = (bp(src, 650, 1200) + 0.6 * bp(src, 1600, 2600)) * env(len(x), 0.01, 0.07); i = int(k * gap * SR); out[i:i + len(s)] += s
    return out
def crowd_laugh(d=1.6, k=5):
    out = np.zeros(int((d + 0.6) * SR))
    for j in range(k): s = laugh(int(rng.integers(4, 8)), rng.uniform(200, 420), rng.uniform(0.13, 0.19)); i = int(rng.uniform(0, 0.3) * SR); out[i:i + len(s)] += s[:len(out) - i] * rng.uniform(0.5, 1)
    return out
def baa(d=0.7, f0=330):
    x = X(d); f = f0 * (1 + 0.05 * np.sin(2 * np.pi * 7 * x)) * (1 - 0.08 * x); ph = 2 * np.pi * np.cumsum(f) / SR; src = sum(np.sin(ph * m) / m for m in range(1, 12)) * (1 + 0.5 * np.sin(2 * np.pi * 22 * x))
    return (bp(src, 500, 1000) + 0.5 * bp(src, 1500, 2400)) * env(len(x), 0.04, 0.3)
def trombone(notes=(58, 57, 56, 55), d=0.4):                             # «ва-ва-ва-ва»
    out = np.zeros(int((len(notes) * d + 1.0) * SR))
    for k, m in enumerate(notes):
        dd = d * (2.2 if k == len(notes) - 1 else 1); x = X(dd); f = 440 * 2 ** ((m - 69) / 12) * (1 + 0.02 * np.sin(2 * np.pi * 5.5 * x) * (k == len(notes) - 1)); ph = 2 * np.pi * np.cumsum(f) / SR
        s = lp(sum(np.sin(ph * h) / h ** 0.9 for h in range(1, 12)), 1800) * env(len(x), 0.04, 0.15) * (0.6 + 0.4 * np.minimum(1, x / 0.1)); i = int(k * d * SR); out[i:i + len(s)] += s
    return out
def crunch(d=0.18):
    x = X(d); return bp(rng.standard_normal(len(x)) * (rng.random(len(x)) > 0.7), 1500, 6000) * np.exp(-x * 25)
def chirp(f0=3200):
    x = X(0.09); f = f0 * (1 + 0.5 * np.sin(np.pi * x / 0.09)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.01, 0.04)
def whirr(d, f=58):                                                      # вентилятор і стрекіт проєктора
    x = X(d); clat = bp(rng.standard_normal(len(x)), 1500, 5000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 24 * x))) * 0.35
    return (np.sin(2 * np.pi * f * x) * 0.5 + bp(rng.standard_normal(len(x)), 150, 600) * 0.6 + clat)

# ---- атмосфери (§16.5) ----
cls = 1 - sm(10.2, 10.6, t); morning = sm(40.0, 40.2, t) * (1 - sm(56.4, 56.8, t)); office = sm(24.25, 24.35, t) * (1 - sm(26.35, 26.45, t))
for ch in range(2):
    room = lp(rng.standard_normal(N), 300) * 0.05 * (1 - sm(56.4, 56.8, t))
    amb[ch] = room + chatter(N) * 0.05 * cls + hum(DUR, 100)[:N] * 0.008 * office
for k in range(30): put(amb, chirp(rng.uniform(2600, 4200)), 10.5 + k * 0.18 + rng.uniform(0, 0.1), pan=-0.7, g=0.02)                  # пташки в спогаді-ранку
for k in range(38): put(amb, chirp(rng.uniform(2600, 4200)), 40.2 + k * 0.38 + rng.uniform(0, 0.15), pan=-0.7 + rng.uniform(-0.2, 0.4), g=0.03)
for k in range(8): put(amb, tick(2600), 30.6 + k * 1.0, pan=-0.3, g=0.05)                                                            # настінний годинник уночі
for k in range(3): put(amb, tick(2600), 51.8 + k * 0.75, pan=0.3, g=0.06)                                                            # тиша-заціпеніння: тільки годинник
put(amb, whoosh(2.4, 120, 700, 0.5), 22.0, pan=-0.8, g=0.03); put(amb, whoosh(2.4, 120, 700, 0.5), 16.5, pan=-0.8, g=0.025)

# ---- ефекти: кожна дія звучить ----
put(fx, crowd_laugh(1.6, 3) , 2.2, g=0.07); put(fx, laugh(5, 420, 0.14), 0.15, pan=-0.2, g=0.05)                                           # дівчатка сміються
put(fx, thump(0.25, 160), 5.55, pan=0.3, g=0.1)                                                                                         # «Існує!» — тупнула
put(fx, chime(2637, 1.0), 7.75, pan=0.3, g=0.05); put(fx, shimmer(0.6, 10, 3000, 6000), 7.8, pan=0.3, g=0.02)                          # дірочка на місці зуба
put(fx, rustle(0.5), 10.6, g=0.07)
for k in range(3): put(fx, boing(0.3, 420 + 30 * k), 12.5 + k * 0.38, g=0.035)                     # стрибає з подарунком
put(fx, steps(5, 0.42, 0.25, 300, 1500), 16.15, pan=0.4, g=0.05); put(fx, creak(0.5, 150), 17.0, pan=0.3, g=0.03)                      # навшпиньки
put(fx, rustle(0.5), 18.5, g=0.05); put(fx, puff(0.6), 19.1, g=0.07); put(fx, shh(0.6), 19.95, pan=0.2, g=0.03); put(fx, steps(3, 0.42, 0.2, 300, 1500), 20.3, pan=0.5, g=0.07)
put(fx, chime(3136, 1.2), 21.85, g=0.05); put(fx, shimmer(0.8, 12, 3000, 6500), 21.9, g=0.025)                                      # зубчик сяє
for k in range(26): put(fx, tick(rng.uniform(1800, 2600)), 24.3 + k * 0.038 + rng.uniform(0, 0.02), g=0.05)                         # клавіатура
put(fx, hmm(0.9, 170), 25.45, g=0.04)                                                                                                    # зітхає
put(fx, rustle(0.5), 26.85, g=0.1); put(fx, puff(0.6), 27.4, g=0.06); put(fx, rustle(0.6), 27.85, g=0.1); put(fx, puff(0.6), 28.4, g=0.08)
put(fx, clack(2000, 0.06), 29.3, pan=0.5, g=0.14)                                                                                        # вимикач лампи
put(fx, creak(0.7, 140), 30.65, pan=-0.6, g=0.06); put(fx, clack(900, 0.1), 30.62, pan=-0.6, g=0.08)                                  # двері
put(fx, steps(3, 0.42, 0.5, 900, 3500), 31.0, pan=-0.3, g=0.06); put(fx, thump(0.3, 110), 32.35, pan=-0.2, g=0.12)                    # каблуки, сумка
put(fx, wood_bang(0.4, 120), 32.85, pan=-0.6, g=0.05)
put(fx, puff(0.7), 33.75, g=0.12); put(fx, clack(1400, 0.06), 34.05, g=0.05)                                                            # диван, ноутбук
for k in range(6): put(fx, tick(2200), 34.15 + k * 0.08, g=0.03)
put(fx, snore(2.0), 35.6, g=0.035)
put(fx, gliss(1.5, 1200, 4800, 16), 38.1, pan=-0.5, g=0.05); put(fx, shimmer(1.6, 22, 2500, 6500), 38.2, pan=-0.2, g=0.03); put(fx, chime(2093, 1.4), 39.65, g=0.04)
put(fx, rustle(0.5), 40.65, g=0.09); put(fx, rustle(0.5), 41.7, g=0.09); put(fx, puff(0.6), 41.9, g=0.05)
put(fx, shimmer(1.0, 16, 2500, 6000), 42.3, g=0.05); put(fx, chime(2637, 1.2), 42.35, g=0.05)                                      # подарунок!
put(fx, yay(0.7, 560), 43.95, g=0.04)
for k in range(3): put(fx, boing(0.3, 460), 44.0 + k * 0.45, g=0.03)
put(fx, steps(6, 0.17, 0.5, 400, 2500), 45.6, pan=-0.4, g=0.07)                                                                          # біжить на кухню
put(fx, clink(1900), 46.7, pan=0.2, g=0.03)
put(fx, ding(880, 1.0), 51.72, g=0.05); put(fx, slap(), 51.72, g=0.03)                                                                  # мама завмирає
put(fx, jingle(8, 0.9, 1.3), 54.4, pan=0.4, g=0.04); put(fx, shimmer(1.6, 18, 3000, 7000), 54.8, pan=0.5, g=0.03)                      # фея хихоче й відлітає
put(fx, gliss(1.2, 1500, 5200, 12), 56.7, g=0.035)

# ---- музика ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def keys(f, d=1.2, dk=3.0):
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dk * m ** 0.5) for m, a in [(1, 1), (2, 0.4), (3, 0.15), (4, 0.06)]) * np.minimum(1, x / 0.003)
def mbox(f, d=1.6):                                                      # музична скринька
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dk) for m, a, dk in [(1, 1, 2.2), (3.0, 0.25, 5), (5.2, 0.1, 9)]) * np.minimum(1, x / 0.002)
def bass(f, d=0.6):
    x = X(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 3.0) * np.minimum(1, x / 0.01)
CH = {'F': [41, 60, 65, 69], 'Dm': [38, 62, 65, 69], 'Bb': [46, 62, 65, 70], 'C': [48, 60, 64, 67], 'Gm': [43, 62, 67, 70], 'Am': [45, 60, 64, 69]}
LUL = ['F', 'Dm', 'Bb', 'C']; LMEL = [[77, 76, 74], [74, 72, 69], [70, 72, 74], [72, 67, 72]]
def lullaby(a0, a1, g):
    BAR = 1.8; b = 0
    while a0 + b * BAR < a1 - 0.3:
        a = a0 + b * BAR; ch = CH[LUL[b % 4]]
        for k, m in enumerate(LMEL[b % 4]): put(mus, mbox(hz(m + 12), 1.6), a + k * BAR / 3, pan=0.2, g=0.022 * g)
        put(mus, mbox(hz(ch[1]), 2.0), a, pan=-0.2, g=0.014 * g); put(mus, lp(bass(hz(ch[0] + 12), 1.4), 500), a, g=0.05 * g); b += 1
JPROG = ['F', 'Dm', 'Gm', 'C']; JMEL = [72, 69, 72, 74, 76, 74, 72, 69, 70, 67, 70, 72, 74, 72, 70, 67]
def jaunty(a0, a1, g, bpm=124):                                          # «німе кіно»: умпа-піаніно
    beat = 60 / bpm; k = 0
    while a0 + k * beat < a1 - 0.1:
        a = a0 + k * beat; ch = CH[JPROG[(k // 4) % 4]]
        if k % 2 == 0: put(mus, lp(bass(hz(ch[0]), 0.35), 600), a, g=0.07 * g)
        else: [put(mus, lp(keys(hz(n), 0.25, 9), 3000), a, pan=(i - 1) * 0.3, g=0.012 * g) for i, n in enumerate(ch[1:])]
        put(mus, keys(hz(JMEL[k % 16] + 12), 0.22, 10), a, pan=0.15, g=0.016 * g); k += 1
jaunty(0.0, 10.3, 0.55, 132)
lullaby(10.6, 21.0, 0.4); lullaby(21.4, 30.4, 0.55); lullaby(30.8, 37.9, 0.25)
jaunty(40.3, 51.7, 0.75, 128)
lullaby(54.3, 61.3, 1.0)
mus = lp(mus, 7000)
mix = amb + fx + mus
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); mix[:, -int(0.8 * SR):] *= np.linspace(1, 0.0, int(0.8 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
