# Звук «Легенди про золото»: атмосфери + ефекти на кожну дію (§16.3) + тиха музика (§16.4). Голос — окремо.
import numpy as np, wave
from scipy.signal import butter, sosfilt
SR = 48000; DUR = 60.5; N = int(SR * DUR); t = np.arange(N) / SR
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

# ---- атмосфери (§16.5: ніколи не цифрова тиша) ----
ext = sm(-1, 0, t) * (1 - sm(4.0, 4.3, t)) + sm(40.25, 40.45, t) * (1 - sm(50.9, 51.05, t))
day = sm(4.0, 4.3, t) * (1 - sm(16.85, 16.95, t))
nightIn = sm(16.85, 16.95, t) * (1 - sm(40.25, 40.45, t))
space = sm(50.95, 51.05, t) * (1 - sm(52.45, 52.55, t)); room = sm(52.45, 52.6, t)
for ch in range(2):
    wind = bp(rng.standard_normal(N), 200, 1200) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.09 * t + ch * 1.7) ** 2)
    tone = lp(rng.standard_normal(N), 400)
    fire = hp(rng.standard_normal(N) * (rng.random(N) > 0.9985), 1500) * 4 + lp(rng.standard_normal(N), 300) * 0.5
    hiss = bp(rng.standard_normal(N), 3000, 9000)
    amb[ch] = ext * wind * 0.16 + day * tone * 0.05 + nightIn * (tone * 0.04 + fire * 0.10) + space * hiss * 0.02 + room * (tone * 0.04 + wind * 0.03)
for at in np.arange(4.6, 16.5, 1.9):                                  # денні пташки за вікном
    x = X(0.18); f = 3400 + 900 * np.sin(2 * np.pi * 14 * x); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.02, 0.08)
    put(amb, s, at + rng.uniform(0, 0.6), pan=-0.5, g=0.035)

# ---- ефекти: кожна дія звучить ----
put(fx, whoosh(0.45, 500, 2600, 0.5), 0.86, pan=-0.2, g=0.5)          # кидок
put(fx, lp(thump(0.4, 80), 700), 2.22, pan=-0.35, g=0.55); put(fx, lp(jingle(5, 0.4), 3000), 2.24, pan=-0.35, g=0.18)   # глухо за стіною
put(fx, steps(8, 0.11, 1, 300, 3000), 3.42, pan=0.4, g=0.22)          # тікає по снігу
put(fx, chime(1175, 1.4), 4.05, g=0.09)                                # розчинення
put(fx, creak(0.45, 150), 12.26, pan=0.2, g=0.3)                       # кришка скрині
put(fx, flutter(0.62), 12.42, pan=0.1, g=0.3); put(fx, whoosh(0.3, 800, 3000, 0.8), 12.75, g=0.35)
put(fx, rustle(0.5), 15.02, pan=0.2, g=0.25)                           # уклін
put(fx, steps(6, 0.15, 0.9), 16.1, pan=0.3, g=0.2); put(fx, whoosh(0.4, 300, 1500, 0.65), 16.6, g=0.45)   # шторка-спина
for tl, ts0, pan in [(19.42, 17.98, -0.3), (25.2, 24.45, -0.1)]:
    put(fx, whoosh(tl - ts0 + 0.1, 400, 2200, 0.7), ts0, pan=pan, g=0.4)
    put(fx, thump(0.3, 120), tl - 0.01, pan=pan, g=0.5); put(fx, jingle(7, 0.5), tl, pan=pan, g=0.2)
put(fx, chime(1568, 1.6), 21.3, pan=0.2, g=0.06); put(fx, chime(1976, 1.6), 21.45, pan=0.2, g=0.05)    # ранок
put(fx, chime(1318, 1.2), 22.5, pan=0.3, g=0.07); put(fx, chime(1318, 1.2), 26.6, pan=0.3, g=0.07)
put(fx, chime(1046, 1.4), 23.75, g=0.07); put(fx, chime(988, 1.4), 28.35, g=0.07)                      # розчинення
put(fx, steps(4, 0.16, 0.8), 21.9, pan=0.4, g=0.16); put(fx, steps(4, 0.16, 0.8), 26.25, pan=0.4, g=0.16)
put(fx, creak(0.35, 210), 32.78, pan=-0.3, g=0.2); put(fx, wood_bang(0.4, 150), 32.95, pan=-0.35, g=0.55); put(fx, creak(0.3, 240), 32.97, pan=-0.25, g=0.18); put(fx, steps(2, 0.16, 0.6), 32.32, pan=-0.3, g=0.35); put(fx, steps(2, 0.16, 0.6), 33.45, pan=-0.3, g=0.35);  # друга віконниця, кроки батька
put(fx, rustle(0.35), 37.15, pan=-0.4, g=0.4); put(fx, thump(0.2, 160), 37.7, pan=-0.4, g=0.3);  # кіт підстрибує
put(fx, wood_bang(0.5, 130), 33.14, pan=-0.3, g=0.75); put(fx, wood_bang(0.35, 200), 33.29, pan=-0.3, g=0.5)  # віконниці + засув
put(fx, bell(147, 3.6), 34.12, pan=0.4, g=0.11)                        # Північ: далекий дзвін
put(fx, whoosh(0.35, 500, 3500, 0.75), 35.47, g=0.55)                  # віп
put(fx, puff(0.9), 37.05, pan=-0.2, g=0.55); put(fx, jingle(4, 0.25, 1.2), 37.12, pan=-0.2, g=0.32)    # сажа + дзенькіт
put(fx, rustle(0.3), 38.45, pan=-0.1, g=0.2); put(fx, thump(0.25, 160), 38.74, pan=-0.1, g=0.35)
put(fx, thump(0.3, 120), 39.29, g=0.55); put(fx, jingle(7, 0.5), 39.3, g=0.2)
put(fx, boing(0.55, 210), 39.5, pan=0.2, g=0.32)                       # батько підскакує
put(fx, steps(4, 0.1), 39.98, pan=0.3, g=0.3); put(fx, whoosh(0.35, 300, 1600, 0.7), 40.05, g=0.5)
put(fx, wood_bang(0.6, 95), 40.38, pan=0.25, g=0.9); put(fx, creak(0.4, 120), 40.45, pan=0.25, g=0.25)   # двері навстіж
put(fx, steps(5, 0.13, 1, 300, 3000), 40.6, pan=0.2, g=0.25)
put(fx, puff(0.7), 43.95, pan=-0.2, g=0.45)
for k, at in enumerate([48.38, 48.5, 48.62]): put(fx, wood_bang(0.25, 230 + 40 * k), at, pan=-0.5, g=0.3)   # сусіди відчиняють
put(fx, whoosh(1.4, 200, 1800, 0.55), 49.2, g=0.4); put(fx, whoosh(0.5, 600, 4000, 0.7), 50.55, g=0.55)
put(fx, shimmer(1.3, 30, 1400, 5000), 51.75, g=0.12); put(fx, whoosh(0.45, 500, 6000, 0.85), 52.1, g=0.45)
put(fx, chime(1568, 2.0), 52.5, g=0.08); put(fx, rustle(0.35), 53.3, pan=-0.2, g=0.16); put(fx, jingle(3, 0.3), 56.6, pan=0.2, g=0.15)
put(fx, chime(2637, 0.8), 57.78, pan=-0.1, g=0.07)                     # підморгування

# ---- музика: колядкова підкладка (D мінор/дорійський), музична скринька ----
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pad(f, d):
    x = X(d); s = sum(np.sin(2 * np.pi * f * m * x + m) / m ** 1.4 for m in range(1, 6)); return s * (1 + 0.08 * np.sin(2 * np.pi * 4.2 * x)) * env(len(x), 0.4, 0.8)
def box(f, d=1.3):
    x = X(d); return (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(2 * np.pi * f * 2.76 * x) * np.exp(-x * 8)) * np.exp(-x * 3.2) * np.minimum(1, x / 0.002)
CH = [(0, 4.15, [50, 53, 57]), (4.15, 9.0, [53, 57, 60]), (9.0, 13.0, [50, 53, 57]), (13.0, 16.9, [52, 55, 58]), (16.9, 21.4, [50, 53, 57]), (21.4, 23.85, [53, 57, 60]),
      (23.85, 26.3, [50, 53, 57]), (26.3, 28.45, [55, 58, 62]), (28.45, 35.75, [50, 53, 56]), (35.75, 40.3, [49, 52, 55]), (40.3, 46.1, [50, 53, 57]), (46.1, 51.0, [55, 59, 62]),
      (51.0, 52.5, [57, 61, 64]), (52.5, 60.5, [50, 54, 57])]
for a, b, ns in CH:
    for i, m in enumerate(ns): put(mus, lp(pad(hz(m), b - a + 0.8), 1600), a, pan=(i - 1) * 0.35, g=0.04)
MEL = [74, 77, 76, 74, 72, 74, 69, 72, 74, 77, 79, 77, 76, 74, 76, 69]
k = 0
for at in np.arange(0.2, 60.3, 0.6):
    if 35.0 < at < 37.0 or 33.0 < at < 35.0 and k % 2: k += 1; continue                     # «Північ, тиша»: музика рідшає
    put(mus, box(hz(MEL[k % len(MEL)] + (0 if at < 52.5 else 0))), at, pan=0.3 * np.sin(k), g=0.035 if at < 52.5 else 0.045); k += 1
mus *= 1 - 0.85 * sm(34.0, 34.3, t) * (1 - sm(36.9, 37.2, t))                                     # обрив під тишу, повернення під «дзенькає»
mus = lp(mus, 6500)
mix = amb + fx + mus
mix[:, :int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR)); mix[:, -int(0.4 * SR):] *= np.linspace(1, 0.0, int(0.4 * SR)) ** 0.5
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
