# Звук «Кота-продавця»: атмосфери + ефекти на кожну дію (§16.3) + тиха нічна музика (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 60.0; N = int(SR * DUR); t = np.arange(N) / SR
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

# ---- атмосфери (§16.5: ніколи не цифрова тиша) ----
out_ = sm(5.4, 5.5, t) * (1 - sm(9.1, 9.5, t))
win = sm(24.3, 24.9, t) * (1 - sm(26.0, 26.1, t))
morning = sm(45.3, 45.5, t) * (1 - sm(49.7, 49.9, t))
back = sm(55.95, 56.1, t)
inside = 1 - out_
for ch in range(2):
    hum = 0.5 * np.sin(2 * np.pi * 100 * t + ch) + 0.25 * np.sin(2 * np.pi * 200 * t) + 0.15 * np.sin(2 * np.pi * 300 * t + 1)
    buzz = bp(rng.standard_normal(N), 4000, 9000) * 0.3
    fridge = lp(rng.standard_normal(N), 140) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.3 * t))
    wind = bp(rng.standard_normal(N), 200, 1200) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.09 * t + ch * 1.7) ** 2)
    room = lp(rng.standard_normal(N), 400)
    amb[ch] = inside * (1 - back) * (hum * 0.012 + buzz * 0.01 + fridge * 0.06 + room * 0.03) + out_ * wind * 0.17 + win * wind * 0.05 + back * (room * 0.04 + hum * 0.006)
for at in np.arange(45.6, 49.6, 1.1):                                  # ранкові пташки
    x = X(0.18); f = 3400 + 900 * np.sin(2 * np.pi * 14 * x); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.02, 0.08)
    put(amb, s, at + rng.uniform(0, 0.4), pan=-0.5, g=0.03)
put(amb, bp(rng.standard_normal(int(2.5 * SR)), 2500, 7000) * env(int(2.5 * SR), 0.2, 0.6), 6.4, pan=0.1, g=0.03)   # гудіння неону
for at in [6.9, 6.98, 7.06, 7.12]: put(fx, bp(rng.standard_normal(int(0.03 * SR)), 1500, 8000), at, pan=0.1, g=0.25)  # неон мигає

# ---- ефекти: кожна дія звучить ----
put(fx, scrape(0.6), 0.2, pan=0.2, g=0.12); put(fx, beep(), 0.84, pan=0.1, g=0.22)                          # молоко по сканеру
for k in range(4): put(fx, tick(), 1.75 + k, pan=0.0, g=0.18 if k < 2 else 0.1)                             # годинник
put(fx, chime(880, 1.4), 3.6, g=0.04)                                                                         # «знає таємницю»
put(fx, whoosh(1.2, 300, 1600, 0.6), 7.6, g=0.22)                                                             # наїзд до дверей
put(fx, creak(0.6, 160), 8.55, pan=0.1, g=0.25); put(fx, shopbell(1.4), 8.75, pan=0.15, g=0.17)              # двері + дзвоник
put(fx, rustle(0.5), 12.95, pan=-0.3, g=0.25)                                                                 # троянди
put(fx, thump(0.25, 150), 13.9, pan=0.1, g=0.35); put(fx, beep(), 13.95, pan=0.2, g=0.18)                    # торт на прилавок
put(fx, rustle(1.0), 14.6, pan=-0.2, g=0.12)                                                                  # руки тремтять
put(fx, clack(1800, 0.08), 16.45, pan=0.1, g=0.3); put(fx, chime(2637, 1.2), 16.55, g=0.05)                  # кришка коробочки
put(fx, steps(4, 0.24, 0.8), 18.35, pan=0.2, g=0.18)
for i in range(12): put(fx, clink(1500 + 300 * rng.random()), 20.5 + i * 0.065, pan=0.15, g=0.13)            # банки
put(fx, beep(), 21.3, pan=0.2, g=0.18)
put(amb, lp(meow(0.6, 640), 1800), 24.9, pan=-0.5, g=0.07); put(amb, lp(meow(0.5, 760), 1800), 25.5, pan=-0.6, g=0.06)   # двір за склом
for at, f in [(27.5, 900), (28.02, 1400), (28.66, 700)]: put(fx, clack(f), at, pan=0.15, g=0.3); put(fx, beep(), at + 0.12, pan=0.2, g=0.14)
put(fx, mrr(0.9), 32.1, pan=0.05, g=0.16)                                                                    # кіт позіхає
put(fx, whoosh(0.3, 700, 3500, 0.5), 32.95, pan=0.0, g=0.35)                                                  # лапа
for k, (at, g) in enumerate([(33.65, 0.45), (33.82, 0.25), (33.93, 0.12)]): put(fx, clack(2200 - 300 * k, 0.07), at, pan=-0.1, g=g)   # ручка на підлозі
put(fx, steps(5, 0.3, 0.8), 35.25, pan=0.15, g=0.18); put(fx, creak(0.5, 160), 35.8, pan=0.2, g=0.2); put(fx, shopbell(1.2), 36.0, pan=0.25, g=0.13)
for k in range(2): put(fx, tick(), 36.95 + k, g=0.28)                                                         # 3:32:59 → 3:33
put(fx, clack(600, 0.1), 37.75, g=0.3)
put(fx, creak(0.4, 190), 38.75, pan=0.2, g=0.25); put(fx, shopbell(1.4), 38.95, pan=0.2, g=0.2)
put(fx, steps(6, 0.2, 1.0), 39.0, pan=0.15, g=0.24); put(fx, slap(), 40.85, pan=-0.1, g=0.4)                 # біжить, долоня в лоб
put(fx, scrape(0.75), 42.0, pan=0.15, g=0.16); put(fx, beep(), 42.45, pan=0.2, g=0.16)                       # свічки
put(fx, shimmer(1.0, 18, 1600, 4200), 43.85, g=0.09); put(fx, chime(1318, 1.6), 43.95, g=0.06)             # «чотири і нуль»
put(fx, chime(988, 1.4), 45.2, g=0.05)                                                                        # у спогад
put(fx, rustle(0.4), 46.7, pan=-0.2, g=0.2); put(fx, pop(), 48.33, pan=0.15, g=0.22)                         # хліб, бульбашка
put(fx, chime(1175, 1.4), 49.65, g=0.05)
put(fx, shimmer(1.2, 22, 2400, 6000), 52.2, pan=-0.1, g=0.07)                                               # блискітки
put(fx, shh(0.8), 54.4, g=0.14)
for k in range(14): put(fx, clink(2400 + 900 * rng.random()) * 0.6, 55.2 + k * 0.05 + rng.uniform(0, 0.03), pan=-0.3, g=0.06)  # штора-намистини
for at in np.arange(56.15, 59.6, 2.2): put(fx, snore(2.2), at, pan=-0.2, g=0.16)                            # хропіння
put(fx, chime(2349, 1.0), 58.15, g=0.045)                                                                     # «уже третій рік»

# ---- музика: нічний лаунж (A мінор), м’які акорди + бас + «скринька» ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(f, d):
    x = X(d); s = sum(np.sin(2 * np.pi * f * m * x + m) / m ** 1.6 for m in range(1, 5)); return s * (1 + 0.06 * np.sin(2 * np.pi * 3.1 * x)) * env(len(x), 0.3, 0.8)
def pluck(f, d=0.9):
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(4 * np.pi * f * x) * np.exp(-x * 6)) * np.exp(-x * 4.0) * np.minimum(1, x / 0.003)
def bass(f, d=0.5):
    x = X(d); return np.sin(2 * np.pi * f * x) * np.exp(-x * 3.5) * np.minimum(1, x / 0.01)
CH = [(0, 5.45, [57, 60, 64, 67]), (5.45, 10.45, [50, 57, 60, 65]), (10.45, 15.0, [57, 60, 64, 67]), (15.0, 19.25, [53, 57, 60, 64]), (19.25, 23.0, [50, 57, 60, 65]),
      (23.0, 26.05, [52, 56, 59, 62]), (26.05, 31.0, [57, 60, 64, 67]), (31.0, 36.9, [53, 57, 60, 64]), (36.9, 39.0, [52, 56, 59, 62]), (39.0, 43.85, [50, 57, 60, 65]),
      (43.85, 45.4, [48, 55, 59, 64]), (45.4, 49.8, [53, 57, 60, 64]), (49.8, 54.2, [57, 60, 64, 67]), (54.2, 60.0, [52, 56, 59, 62])]
for a, b, ns in CH:
    for i, m in enumerate(ns): put(mus, lp(pad(hz(m), b - a + 0.8), 1400), a, pan=(i - 1.5) * 0.25, g=0.022)
    for k, at in enumerate(np.arange(a, b - 0.1, 0.6)):
        if not (36.0 < at < 38.6): put(mus, lp(bass(hz(ns[0] - 12 + (7 if k % 4 == 2 else 0))), 300), at, g=0.11)
MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 72, 69, 72]
for k, at in enumerate(np.arange(0.3, 59.5, 1.2)):
    if 36.0 < at < 38.6: continue
    put(mus, pluck(hz(MEL[k % len(MEL)])), at + 0.3 * (k % 2), pan=0.3 * np.sin(k), g=0.028)
mus *= 1 - 0.75 * sm(36.0, 36.5, t) * (1 - sm(38.6, 39.0, t))                                    # «3:33»: музика стихає
mus = lp(mus, 6000)
mix = amb + fx + mus
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); mix[:, -int(0.5 * SR):] *= np.linspace(1, 0.0, int(0.5 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
