# Звук «Середнього попкорну»: шуми (синтез numpy), музична підкладка, зведення з голосом.
# /tmp/bv/bin/python mix.py  →  audio/mix.wav (48 кГц, стерео, до нормалізації)
import json, math, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
rng = np.random.default_rng(11)

W = json.load(open(os.path.join(HERE, 'audio', 'words.json')))['words']
CUTS = json.load(open(os.path.join(HERE, 'audio', 'cues.json')))['cuts']
NFR = json.load(open(os.path.join(HERE, 'audio', 'cues.json')))['nfr']
DUR = NFR / 30.0


def cue(word, n=1):
    k = 0
    for w in W:
        if w['text'].strip('«»,.!?:—').lower() == word.lower():
            k += 1
            if k == n:
                return w['start']
    raise KeyError(word)


def read_wav(p):
    with wave.open(p) as f:
        a = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if f.getnchannels() == 2:
            a = a.reshape(-1, 2).mean(1)
        assert f.getframerate() == SR
    return a


def tt(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.002, r=0.1):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)


def lp(x, k):
    """Простий однополюсний фільтр низьких частот (k 0..1)."""
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s += k * (x[i] - s); y[i] = s
    return y


def noise(d):
    return rng.standard_normal(int(d * SR)).astype(np.float32)


def lowpass_fft(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)


def bandpass_fft(x, f0, q=2.0):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3
    X *= 1 / (1 + q * q * (f / f0 - f0 / f) ** 2)
    return np.fft.irfft(X, len(x)).astype(np.float32)


# ---------------------------------------------------------------- бібліотека шумів
def s_step():
    d = 0.12; t = tt(d)
    x = lowpass_fft(noise(d), 900) * env(len(t), 0.002, 0.03) + 0.4 * np.sin(2 * np.pi * 90 * t) * env(len(t), 0.001, 0.025)
    return 0.35 * x


def s_thud():
    d = 0.35; t = tt(d)
    f = 120 * np.exp(-t * 8) + 50
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.09)
    x += 0.5 * lowpass_fft(noise(d), 1500) * env(len(t), 0.001, 0.04)
    return 0.8 * x


def s_whoosh(d=0.45, up=True):
    t = tt(d); n = noise(d)
    out = np.zeros_like(n)
    seg = 1024
    for i in range(0, len(n), seg):
        u = i / len(n)
        fc = (400 + 3000 * u) if up else (3400 - 3000 * u)
        out[i:i + seg] = bandpass_fft(n[i:i + seg], fc, 1.2)[:len(out[i:i + seg])]
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return 0.6 * out * e


def s_pop():
    d = 0.12; t = tt(d)
    f = 500 + 900 * np.exp(-t * 40)
    return 0.45 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.001, 0.035)


def s_ding(f0=1760):
    d = 1.2; t = tt(d)
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * (3 + 2 * m)) for m, a in ((1, 1), (2.76, 0.4), (5.4, 0.2)))
    return 0.35 * x


def s_sparkle():
    out = np.zeros(int(0.7 * SR), np.float32)
    for i, f in enumerate((2093, 2637, 3136, 4186)):
        d = s_ding(f) * 0.5
        o = int(i * 0.06 * SR)
        n = min(len(d), len(out) - o); out[o:o + n] += d[:n]
    return out


def s_tick():
    d = 0.03; t = tt(d)
    return 0.25 * np.sin(2 * np.pi * 2400 * t) * env(len(t), 0.0005, 0.006)


def s_slap():
    d = 0.15; t = tt(d)
    return 0.7 * bandpass_fft(noise(d), 1800, 0.8) * env(len(t), 0.0005, 0.02)


def s_flip():
    d = 0.08; t = tt(d)
    return 0.18 * bandpass_fft(noise(d), 3500, 1.0) * env(len(t), 0.002, 0.02)


def s_stamp():
    return s_thud() * 0.6 + np.pad(s_slap(), (0, int(0.35 * SR) - int(0.15 * SR)))


def s_crunch(d=0.25):
    t = tt(d)
    x = bandpass_fft(noise(d), 2500, 0.7) * (rng.random(len(t)) > 0.985).astype(np.float32).cumsum() % 2
    return 0.15 * x * env(len(t), 0.005, 0.1)


def s_crash():
    out = np.zeros(int(1.0 * SR), np.float32)
    for k in range(6):
        th = s_thud() * (0.6 - 0.07 * k)
        o = int(k * 0.09 * SR + rng.uniform(0, 0.03) * SR)
        n = min(len(th), len(out) - o); out[o:o + n] += th[:n]
    return out


def s_boing():
    d = 0.5; t = tt(d)
    f = 180 + 120 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 5)
    return 0.4 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.003, 0.18)


def s_whistle(t0, notes):
    """Касир насвистує: синус із віброто та придихом."""
    total = sum(d for _, d in notes)
    t = tt(total)
    f = np.zeros_like(t); a = np.zeros_like(t)
    pos = 0
    for m, d in notes:
        n = int(d * SR)
        f[pos:pos + n] = 440 * 2 ** ((m - 69) / 12)
        ramp = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (0.02 * SR))
        a[pos:pos + n] = ramp if m > 0 else 0
        pos += n
    f = lowpass_fft(f, 25) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * a
    x += 0.08 * bandpass_fft(noise(total), 2000, 1) * a
    return 0.22 * x


LIB = dict(step=s_step, thud=s_thud, whoosh=s_whoosh, pop=s_pop, ding=s_ding, sparkle=s_sparkle, tick=s_tick,
           slap=s_slap, flip=s_flip, stamp=s_stamp, crunch=s_crunch, crash=s_crash, boing=s_boing)
CACHE = {}

N = int(DUR * SR) + SR
fx = np.zeros(N, np.float32)


def put(name, t, db=0.0, sig=None):
    if sig is None:
        if name not in CACHE:
            CACHE[name] = LIB[name]()
        sig = CACHE[name]
    o = int(t * SR)
    if o < 0:
        sig = sig[-o:]; o = 0
    n = min(len(sig), N - o)
    if n > 0:
        fx[o:o + n] += sig[:n] * 10 ** (db / 20)


# ---------------------------------------------------------------- партитура шумів
T_HALL, T_F2, T_AUD, T_AE = CUTS['hall'], CUTS['foyer2'], CUTS['aud'], CUTS['aud_end']
# 1. гачок: кроки, хитання, перехожий
for k in range(8):
    put('step', 0.2 + k * 0.417, -3 + (k % 2) * -2)
put('whoosh', 3.25, -6)
# меню
for w in (('малий', 2), ('середній', 1), ('великий', 1)):
    put('pop', cue(*w) - 0.05, -2); put('ding', cue(*w) - 0.03, -16)
put('pop', cue('десять') - 0.05, -4)
put('whoosh', cue('вдвічі') - 0.15, -4)
put('thud', cue('вдвічі') + 0.25, 0)
put('boing', cue('вдвічі') + 0.27, -10)
put('sparkle', cue('сяє') - 0.1, -6)
put('pop', cue('кола') - 0.05, -2); put('pop', cue('начос') - 0.05, -2)
t0 = cue('несете', 2) - 0.2
k = 0
while t0 + k * 0.435 < T_HALL - 0.1:
    put('step', t0 + 0.1 + k * 0.435, -6); k += 1
put('sparkle', cue('трофей') - 0.05, -5)
put('whoosh', T_HALL - 0.25, -5)
# 2. зал: хрумтіння, кидок, гора відер, обвал
for k in range(5):
    put('crunch', cue('залі') + 0.25 + k * 0.32, -4)
put('whoosh', cue('решта') - 0.05, -4)
put('thud', cue('решта') + 0.6, -1)
for i in range(1, 26):
    ts = cue('одне') + 0.2 + (i - 1) * (0.22 if i <= 9 else 0.09)
    put('whoosh', ts, -18 - (i > 9) * 6, s_whoosh(0.3))
    put('thud', ts + 0.55, -6 - (i > 9) * 5)
put('crash', cue('великі') + 0.1, -2)
# 3. фойє: рахування купюр, свист, перевертання, гачок
t = T_F2
while t < cue('хто', 2) - 0.1:
    put('flip', t, -4); t += 0.2
mel = [(76, 0.18), (79, 0.18), (84, 0.36), (0, 0.08), (83, 0.18), (79, 0.18), (76, 0.36), (0, 0.1), (74, 0.18), (76, 0.18), (79, 0.5)]
put(None, cue('касир', 2) + 0.9, -2, s_whistle(0, mel))
put('whoosh', cue('ну') - 0.05, -4)
put('stamp', cue('продажу') - 0.05, -4)
put(None, cue('називається') - 0.15, -6, s_whoosh(0.55, up=False))
put('ding', cue('називається') + 0.4, -8)
put('sparkle', cue('ефект') - 0.05, -6)
put('whoosh', T_AUD - 0.27, -10)
# 4. аудиторія
for i in range(0, 100, 4):
    put('tick', cue('сто', 3) + (i % 10) * 0.035 + (i // 10) * 0.035, -6)
put('pop', cue('рекламу') - 0.05, -3)
for w in ('інтернет', 'папір', 'обидва'):
    put('slap', cue(w) - 0.05, -2)
for k in range(12):
    put('tick', cue('окремо') - 0.1 + k * 0.04, -8)
put('whoosh', cue('окремо') - 0.12, -10)
put('pop', cue('нуль') - 0.05, -3); put('pop', cue('вісімдесят') - 0.05, -3)
put('whoosh', cue('прибирають') + 0.1, -3)
for k in range(12):
    put('tick', cue('комплект', 2) - 0.1 + k * 0.04, -8)
put('pop', cue('тридцять', 2) - 0.05, -3)
put('whoosh', cue('приманка') - 0.15, -6)
put('stamp', cue('приманка') + 0.2, -3)
put('sparkle', cue('подарунком') - 0.05, -4)
put('whoosh', T_AE - 0.27, -10)
# 5. фінал
put('whoosh', cue('подає') - 0.3, -5)
put('thud', cue('подає') + 0.5, -1)
put('boing', cue('подає') + 0.52, -6)
put('sparkle', cue('працює') - 0.02, -3)

# ---------------------------------------------------------------- музика: легкий свінг, I–vi–ii–V
BPM = 112
beat = 60 / BPM
mus = np.zeros(N, np.float32)


def note(f, d, amp, kind='ep'):
    t = tt(d)
    if kind == 'ep':
        x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
        x *= np.exp(-t * 2.2)
    elif kind == 'bass':
        x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
        x *= np.exp(-t * 3.0)
    x *= np.minimum(1, t / 0.005)
    tail = np.minimum(1, (d - t) / 0.03)
    return (amp * x * tail).astype(np.float32)


def mput(sig, t):
    o = int(t * SR); n = min(len(sig), N - o)
    if n > 0:
        mus[o:o + n] += sig[:n]


hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = [(48, (60, 64, 67, 71)), (45, (57, 60, 64, 67)), (50, (62, 65, 69, 72)), (43, (55, 59, 62, 65))]
hat = bandpass_fft(noise(0.06), 7000, 0.6) * env(int(0.06 * SR), 0.001, 0.015)
t = 0.0; bar = 0
while t < DUR:
    root, chord = CH[bar % 4]
    for b in range(4):
        tb = t + b * beat
        mput(note(hz(root + (0, 7, 12, 7)[b] - 12), beat * 0.95, 0.30, 'bass'), tb)
        sw = beat * (0.66 if b % 2 else 0.0)
        mput(hat * (0.10 if b % 2 else 0.06), tb); mput(hat * 0.05, tb + beat * 0.66)
    for k, off in enumerate((0.0, 1.66)):
        for m in chord:
            mput(note(hz(m), beat * 1.2, 0.07), t + off * beat + 0.006 * k)
    # мелодійні ноти-підморгування
    if bar % 2 == 1:
        for i, m in enumerate((chord[3] + 12, chord[2] + 12)):
            mput(note(hz(m), beat * 0.5, 0.05), t + (2.66 + i * 0.66) * beat)
    t += 4 * beat; bar += 1
# зал — приглушити й темніше; фінальне згасання
tm = np.arange(N) / SR
g = np.ones(N, np.float32)
g *= np.where((tm > T_HALL) & (tm < T_F2), 0.6, 1.0)
g *= np.clip((DUR - tm) / 0.4, 0, 1)
mus *= g

voice = read_wav(os.path.join(HERE, 'audio', 'voice.wav'))
vo = np.zeros(N, np.float32); vo[:len(voice)] = voice


def rms_db(x):
    x = x[np.abs(x) > 1e-4]
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


# музика на 22 дБ нижче голосу
mus *= 10 ** ((rms_db(vo) - 22 - rms_db(mus)) / 20)
fx *= 10 ** ((rms_db(vo) - 9 - rms_db(fx)) / 20)
print('voice', round(rms_db(vo), 1), 'music', round(rms_db(mus), 1), 'fx', round(rms_db(fx), 1))

# стерео: голос по центру, музика трохи ширша
L = vo + fx + mus * 0.9
Rr = vo + fx + np.roll(mus, int(0.012 * SR)) * 0.9
out = np.stack([L, Rr], 1)[:int(DUR * SR)]
out /= max(1.0, np.abs(out).max() / 0.95)
with wave.open(os.path.join(HERE, 'audio', 'mix.wav'), 'w') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes((out * 32767).astype(np.int16).tobytes())
print('mix', out.shape[0] / SR, 's')
