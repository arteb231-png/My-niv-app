# Звукова доріжка тестового ролика: шуми + ефекти + тиха музика (§16 книги правил).
import numpy as np, wave
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000; DUR = 10.0; N = int(SR * DUR)
rng = np.random.default_rng(7)
t = np.arange(N) / SR

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def db(v): return 10 ** (v / 20)
def env_ar(n, a, r):                       # атака / спад у секундах
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    nr = max(1, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def smooth(x0, x1, x):                     # smoothstep
    u = np.clip((x - x0) / (x1 - x0), 0, 1); return u * u * (3 - 2 * u)
def place(bus, sig, at, pan=0.0, gain=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n <= 0: return
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    bus[0, i:i + n] += sig[:n] * gain * l * 1.414; bus[1, i:i + n] += sig[:n] * gain * r * 1.414

fx = np.zeros((2, N)); amb = np.zeros((2, N)); mus = np.zeros((2, N))
CUT = 3.72
inside = 1 - smooth(CUT - 0.02, CUT + 0.02, t)          # склейка: зсередини → назовні

# ---------- атмосфера: море + вітер (ніколи не цифрова тиша) ----------
for ch in range(2):
    w = rng.standard_normal(N)
    surf = lp(w, 700) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * t + ch * 1.3) ** 2)
    surf_in = lp(w, 260)                                   # приглушене склом лантерни
    sea = inside * surf_in * 0.5 + (1 - inside) * surf
    wind = bp(rng.standard_normal(N), 250, 1400) * (0.35 + 0.3 * np.sin(2 * np.pi * 0.11 * t + ch) ** 2)
    wind *= (0.25 * inside + (1 - inside) * 0.8)
    amb[ch] = sea * 0.22 + wind * 0.07
lap = np.zeros(N)                                          # плескіт біля борту
for k in range(14):
    at = 7.55 + k * 0.18 + rng.uniform(0, 0.12); n = int(0.25 * SR)
    s = bp(rng.standard_normal(n), 300, 1800) * env_ar(n, 0.02, 0.2) * rng.uniform(0.4, 1)
    i = int(at * SR); m = min(n, N - i)
    if m > 0: lap[i:i + m] += s[:m]
amb += np.vstack([lap, lap]) * 0.16 * smooth(7.5, 7.9, t)

# ---------- корба: тріскачка храповика ----------
tt = 0.0; k = 0
while tt < 3.9:
    n = int(0.03 * SR); x = np.arange(n) / SR
    click = (rng.standard_normal(n) * np.exp(-x * 900) + 0.6 * np.sin(2 * np.pi * 3100 * x) * np.exp(-x * 260))
    place(fx, hp(click, 1200), tt, pan=0.18, gain=0.26 * (1 if tt < 3.3 else np.exp(-(tt - 3.3) * 3)))
    k += 1
    tt += 0.11 if tt < 3.3 else 0.11 * np.exp((tt - 3.3) * 4.5)   # корба плавно зупиняється
# металевий удар шестерні
n = int(0.9 * SR); x = np.arange(n) / SR
clank = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(412, 1, 7), (1031, 0.6, 11), (1690, 0.4, 15), (2840, 0.25, 22)])
clank += rng.standard_normal(n) * np.exp(-x * 120) * 0.6
place(fx, clank, 2.24, pan=0.25, gain=0.2)
# швидке цокання годинника
for j, at in enumerate(np.arange(2.20, 3.02, 0.105)):
    n = int(0.02 * SR); x = np.arange(n) / SR
    f = 4200 if j % 2 == 0 else 3500
    tick = np.sin(2 * np.pi * f * x) * np.exp(-x * 500) + rng.standard_normal(n) * np.exp(-x * 1400) * 0.5
    place(fx, tick, at, pan=0.3, gain=0.17)

# ---------- свисти ----------
def whoosh(dur, lo, hi, peak=0.6):
    n = int(dur * SR); x = np.linspace(0, 1, n)
    e = np.where(x < peak, (x / peak) ** 2.2, ((1 - x) / (1 - peak)) ** 1.6)
    noise = rng.standard_normal(n); out = np.zeros(n); seg = 2048
    for s0 in range(0, n, seg // 2):                       # ковзна смуга
        u = min(1, s0 / n); fc = lo * (hi / lo) ** np.sin(np.pi * u)
        chunk = bp(noise[s0:s0 + seg], fc * 0.6, min(fc * 1.6, 20000))
        w = np.hanning(len(chunk)); out[s0:s0 + len(chunk)] += chunk * w
    return out * e
place(fx, whoosh(0.5, 400, 2600, 0.62), CUT - 0.31, pan=-0.2, gain=0.42)       # swish на склейку
place(fx, whoosh(1.30, 250, 3200, 0.55), 6.45, pan=0.1, gain=0.55)               # проліт уздовж променя (пік швидкості ≈ 7,1 с)

# ---------- спалахи маяка: «вумм» ----------
for at in [3.96, 4.24, 5.84, 6.12, 7.72, 8.00, 9.60, 9.88]:
    n = int(0.6 * SR); x = np.arange(n) / SR
    near = 1.0 if at < 7.6 else 0.55                       # біля корабля маяк далеко
    hum = (np.sin(2 * np.pi * 98 * x) + 0.5 * np.sin(2 * np.pi * 196 * x) + 0.18 * np.sin(2 * np.pi * 1174 * x) * np.exp(-x * 9))
    hum *= np.minimum(1, x / 0.025) * np.exp(-x * 5.5)
    place(fx, hum, at - 0.01, pan=-0.1, gain=0.15 * near)

# ---------- корабель: скрип і дзвоник ----------
n = int(0.55 * SR); x = np.arange(n) / SR
creak_f = 180 + 60 * np.sin(2 * np.pi * 3 * x)
creak = np.sign(np.sin(2 * np.pi * np.cumsum(creak_f) / SR)) * (rng.random(n) > 0.35)
creak = bp(creak.astype(float), 400, 2200) * env_ar(n, 0.08, 0.25)
place(fx, creak, 7.78, pan=-0.35, gain=0.08)
n = int(1.6 * SR); x = np.arange(n) / SR
bell = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(1318, 1, 2.2), (3164, 0.4, 4), (4470, 0.2, 6), (659, 0.3, 3)])
place(fx, bell * np.minimum(1, x / 0.003), 7.92, pan=0.4, gain=0.07)
# шелест паперу (карта)
for at in [8.80, 9.28]:
    n = int(0.28 * SR)
    rust = hp(rng.standard_normal(n) * (rng.random(n) > 0.6), 2500) * env_ar(n, 0.03, 0.15)
    place(fx, rust, at, pan=0.05, gain=0.09)

# ---------- музика: тиха підкладка (pad + музична скринька на сітці спалахів) ----------
def note(f, dur, kind='pad'):
    n = int(dur * SR); x = np.arange(n) / SR
    if kind == 'pad':
        s = sum(np.sin(2 * np.pi * f * m * x + m) / m ** 1.3 for m in range(1, 6))
        s *= (1 + 0.1 * np.sin(2 * np.pi * 4.5 * x)); return s * env_ar(n, 0.35, 0.6)
    s = np.sin(2 * np.pi * f * x) + 0.25 * np.sin(2 * np.pi * f * 2.76 * x) * np.exp(-x * 8)
    return s * np.exp(-x * 3.2) * np.minimum(1, x / 0.002)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
chords = [(0.0, 3.9, [50, 54, 57]), (3.9, 5.85, [47, 50, 54]), (5.85, 7.72, [43, 47, 50, 55]), (7.72, 10.0, [45, 50, 54, 57])]
for a, b, ns in chords:
    for i, m in enumerate(ns):
        place(mus, lp(note(hz(m), b - a + 0.5), 1800), a, pan=(i - 1.5) * 0.3, gain=0.05)
box = [74, 78, 81, 78, 74, 81, 83, 81, 78, 74, 76, 78, 81, 86]
for j, at in enumerate(np.arange(0.47, 9.8, 0.94)):       # на сітці 0.47 с, що веде до спалахів 3.96, 5.84 …
    place(mus, note(hz(box[j % len(box)]), 1.4, 'box'), at, pan=0.25 * np.sin(j), gain=0.05)
mus = lp(mus, 6000)

def save(name, x):
    with wave.open(name, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
pk = max(np.max(np.abs(amb + fx)), np.max(np.abs(mus))) * 1.12
save('stem_sfx.wav', (amb + fx) / pk); save('stem_mus.wav', mus / pk)
mix = amb + fx + mus
mix[:, :int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
mix[:, -int(0.25 * SR):] *= np.linspace(1, 0.3, int(0.25 * SR))
mix /= np.max(np.abs(mix)) * 1.12
with wave.open('bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype('<i2').tobytes())
print('bed ok', mix.shape)
