# Звук «Майстерні Миколая»: атмосфери + ефекти на кожну дію (§16.3) + музика-скринька (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 63.6; N = int(SR * DUR); t = np.arange(N) / SR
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

# ---- атмосфери (§16.5) ----
outA = 1 - sm(3.2, 3.8, t); outB = sm(58.0, 58.8, t); out_ = outA + outB; inside = 1 - out_
quiet = 1 - 0.6 * sm(52.9, 53.3, t) * (1 - sm(55.7, 56.2, t))
for ch in range(2):
    wind = bp(rng.standard_normal(N), 200, 1200) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.09 * t + ch * 1.7) ** 2)
    fire = crackle(DUR)[:N]; room = lp(rng.standard_normal(N), 400)
    amb[ch] = out_ * wind * 0.16 + inside * (fire * 0.05 * (1 + 0.3 * ch) + room * 0.025) * quiet
for at in np.arange(5.0, 52.0, 3.7):                                     # далекі молоточки ельфів
    for k in range(3): put(amb, wood_bang(0.25, 420 + 40 * k) * 0.5, at + k * 0.22 + rng.uniform(0, 0.03), pan=0.6, g=0.035)
put(amb, jingle(8, 2.0, 0.8), 0.6, pan=-0.3, g=0.02)                                         # далекі дзвіночки надворі
put(fx, steps(3, 0.5, 0.5, 150, 1500), 0.2, pan=0.0, g=0.08)                                 # сніг рипить
put(fx, gliss(0.9, 900, 2600, 10), 2.4, g=0.06)                                              # наїзд у вікно

# ---- ефекти: кожна дія звучить ----
put(fx, steps(6, 0.36, 0.6), 4.4, pan=-0.3, g=0.1)                                           # ельф несе лист
put(fx, rustle(0.3), 7.6, pan=-0.1, g=0.18); put(fx, metal(1300, 0.6), 7.72, pan=-0.1, g=0.08); put(fx, scale_creak(0.6, 220), 7.75, g=0.12)
for k in range(3): put(fx, chime([1568, 1976, 2349][k], 1.2), 9.4 + k * 0.18, pan=0.2, g=0.07); put(fx, metal(1500, 0.4), 9.65 + k * 0.18, pan=0.2, g=0.05)
put(fx, scale_creak(0.8, 260), 9.55, g=0.14)
put(fx, rustle(0.45), 10.45, pan=-0.1, g=0.22)                                               # лист Тараса
put(fx, shimmer(1.1, 20, 1800, 5200), 13.95, g=0.07); put(fx, gliss(0.8, 700, 2800, 12), 14.5, g=0.05)
put(fx, steps(6, 0.42, 0.25, 300, 3000), 15.0, pan=0.1, g=0.06)                              # кроки у видінні
for k in range(3): put(fx, boing(0.35, 300 + 60 * k), 19.45 + k * 0.12, pan=-0.3 + 0.3 * k, g=0.03)   # кивки
put(fx, clack(1600, 0.08), 21.3, pan=0.1, g=0.25); put(fx, clack(1900, 0.06), 21.42, pan=0.1, g=0.18) # прикрутили дзвоник
put(fx, bikebell(1.3), 21.95, pan=0.1, g=0.14); put(fx, bikebell(1.4), 22.3, pan=0.1, g=0.12)          # дзинь-дзинь!
put(fx, rustle(0.45), 24.15, pan=-0.1, g=0.22)                                               # лист Соломійки
put(fx, shimmer(1.1, 20, 1800, 5200), 27.5, g=0.07); put(fx, scribble(1.3), 28.2, pan=-0.2, g=0.06)
put(fx, flutter(0.7), 29.6, pan=0.3, g=0.06); put(fx, chime(2093, 1.2), 30.5, g=0.04)
put(fx, creak(0.5, 260), 31.6, pan=0.1, g=0.12); put(fx, gliss(1.0, 1000, 4200, 16), 31.85, g=0.07)    # 100 кольорів
put(fx, rustle(0.5), 33.4, pan=-0.1, g=0.2)                                                  # сувій Остапа
put(fx, whoosh(1.1, 400, 2200, 0.4), 35.3, g=0.2); put(fx, lp(rng.standard_normal(int(1.1 * SR)), 300) * env(int(1.1 * SR), 0.1, 0.3), 35.4, g=0.12)
put(fx, thump(0.4, 80), 36.45, g=0.3)
for k in range(4): put(fx, rustle(0.3), 35.95 + k * 0.12, pan=-0.2, g=0.12)
put(fx, metal(900, 1.0), 36.5, pan=-0.2, g=0.12); put(fx, scale_creak(0.9, 180), 36.4, g=0.16)
put(fx, shimmer(1.0, 16, 1500, 4000), 37.2, g=0.05); put(fx, hmm(2.9, 140), 37.5, g=0.05)  # дзеркало думає
for k in range(9): put(fx, tick(2600 if k % 2 else 3000), 37.6 + k * 0.32, pan=0.3, g=0.06)  # ельф тупцяє
put(fx, chime(2637, 1.4), 40.45, g=0.08); put(fx, whoosh(0.5, 500, 2000, 0.5), 41.1, pan=0.1, g=0.08)
for k in range(5): put(fx, pop(), 43.45 + k * 0.05, pan=(k - 2) * 0.3, g=0.12)               # конфеті
put(fx, yay(0.9, 540), 43.4, pan=-0.3, g=0.05); put(fx, yay(0.8, 620), 43.5, pan=0.3, g=0.05); put(fx, yay(0.85, 700), 43.6, pan=0.0, g=0.04)
put(fx, jingle(10, 1.0, 1.1), 43.45, g=0.05); put(fx, thump(0.3, 140), 43.95, pan=0.2, g=0.2); put(fx, scale_creak(0.8, 250), 44.0, g=0.12)
put(fx, chime(1568, 1.8), 44.6, pan=0.2, g=0.1); put(fx, chime(2349, 1.6), 44.66, pan=0.2, g=0.05)   # медаль
put(fx, rustle(0.4), 45.7, pan=-0.2, g=0.14)                                                 # маленький лист
put(fx, shimmer(1.2, 14, 1200, 3200), 49.25, g=0.04)
put(fx, match(), 55.25, pan=-0.2, g=0.3); put(fx, puff(0.6) * 0.5, 55.85, pan=-0.2, g=0.15)    # сірник, ліхтарик
put(fx, chime(1175, 2.0), 55.95, g=0.05)
put(fx, steps(3, 0.34, 0.7), 56.5, pan=-0.3, g=0.12); put(fx, clack(500, 0.12), 57.62, pan=-0.4, g=0.22)
put(fx, steps(6, 0.42, 0.9, 150, 1600), 58.4, pan=0.2, g=0.12)                              # тато по снігу
put(fx, creak(0.6, 170), 60.4, pan=0.2, g=0.18)
put(fx, steps(4, 0.16, 0.7, 200, 2500), 60.9, pan=0.1, g=0.12); put(fx, puff(0.6), 61.6, g=0.08)
put(fx, chime(1568, 2.5), 62.6, g=0.06); put(fx, chime(2349, 2.5), 62.66, g=0.03)

# ---- музика: скринька-вальс (ре мажор, 3/4) ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(f, d):
    x = X(d); s = sum(np.sin(2 * np.pi * f * m * x + m) / m ** 1.6 for m in range(1, 5)); return s * (1 + 0.06 * np.sin(2 * np.pi * 3.1 * x)) * env(len(x), 0.3, 0.8)
def box(f, d=1.2):                                                       # «музична скринька»
    x = X(d); return sum(a * np.sin(2 * np.pi * f * m * x) * np.exp(-x * dd) for m, a, dd in [(1, 1, 3.2), (2.0, 0.25, 5), (3.0, 0.12, 7), (4.16, 0.08, 9)]) * np.minimum(1, x / 0.002)
def bass(f, d=0.6):
    x = X(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 3.0) * np.minimum(1, x / 0.01)
BAR = 1.875; beat = BAR / 3
CH = {'D': [50, 62, 66, 69], 'Bm': [47, 62, 66, 71], 'G': [43, 62, 67, 71], 'A': [45, 61, 64, 69], 'Em': [40, 59, 64, 67], 'F#m': [42, 61, 66, 69]}
PROG = ['D', 'D', 'Bm', 'Bm', 'G', 'G', 'A', 'A', 'D', 'D', 'Em', 'Em', 'G', 'A', 'D', 'D']
MEL = [74, 76, 78, 81, 78, 76, 74, 73, 71, 73, 74, 76, 78, 76, 74, 69]
thin = lambda a: (37.4 < a < 40.4) or (52.95 < a < 55.9)
for b in range(int(DUR / BAR) + 1):
    a = b * BAR; ch = CH[PROG[b % len(PROG)]]
    if a > DUR - 0.5: break
    g = 0.35 if thin(a) else 1.0
    if a < 3.3: g = 0.5
    put(mus, lp(bass(hz(ch[0])), 400), a, g=0.09 * g)
    for k in (1, 2): [put(mus, lp(box(hz(n), 0.6), 3000), a + k * beat, pan=(i - 1) * 0.3, g=0.012 * g) for i, n in enumerate(ch[1:])]
    if not thin(a): put(mus, box(hz(MEL[b % len(MEL)])), a, pan=0.2 * np.sin(b), g=0.03 * g); put(mus, box(hz(MEL[(b + 5) % len(MEL)] - 12)) * 0.6, a + 2 * beat, pan=-0.2, g=0.025 * g)
    for i, n in enumerate(ch[1:]): put(mus, lp(pad(hz(n), BAR + 0.8), 1200), a, pan=(i - 1) * 0.3, g=0.014 * g * (1.6 if a > 55.9 else 1))
put(mus, lp(pad(hz(62), 3.2), 900), 53.0, g=0.03)                                           # мовчання Миколая — тихий тон
mus *= 1 + 0.5 * sm(59.5, 61.6, t)                                                                # підйом до обіймів
mus = lp(mus, 7000)
mix = amb + fx + mus
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); mix[:, -int(0.8 * SR):] *= np.linspace(1, 0.0, int(0.8 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
