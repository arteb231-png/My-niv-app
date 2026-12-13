# Звук «Селища без знаків»: шуми з audio/cues.json (синтез numpy), сільський вальс 3/4, зведення з голосом.
# /tmp/bv/bin/python mix3.py  →  audio/mix.wav
import json, math, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
POP = os.path.join(HERE, '..', 'film-popcorn', 'mix.py')
# бібліотека шумів «Середнього попкорну» (усе до партитури)
_src = open(POP).read().split('LIB = dict(')[0]
_g = {'__file__': POP}
exec(_src, _g)
SR = _g['SR']; tt = _g['tt']; env = _g['env']; noise = _g['noise']; lowpass_fft = _g['lowpass_fft']; bandpass_fft = _g['bandpass_fft']
rng = np.random.default_rng(5)

W = json.load(open(os.path.join(HERE, 'audio', 'words.json')))['words']
CQ = json.load(open(os.path.join(HERE, 'audio', 'cues.json')))
CUTS = dict(CQ['cuts'])
DUR = CQ['nfr'] / 30.0


def cue(word, n=1):
    k = 0
    for w in W:
        if w['text'].strip('«»,.!?:—…').lower() == word.lower():
            k += 1
            if k == n:
                return w['start']
    raise KeyError(word)


def s_putt():
    d = 0.09; t = tt(d)
    return 0.35 * (np.sin(2 * np.pi * 70 * t) + 0.6 * lowpass_fft(noise(d), 600)) * env(len(t), 0.002, 0.03)


def s_engine():
    out = np.zeros(int(2.0 * SR), np.float32)
    p = s_putt()
    for k in range(int(2.0 / 0.085)):
        o = int(k * 0.085 * SR)
        n = min(len(p), len(out) - o); out[o:o + n] += p[:n] * (0.9 + 0.2 * rng.random())
    return out * np.minimum(1, np.linspace(2.0, 0, len(out)))


def s_bell():
    d = 0.6; t = tt(d)
    x = sum(a * np.sin(2 * np.pi * 820 * m * t) * np.exp(-t * (6 + 4 * m)) for m, a in ((1, 1), (2.1, 0.5), (3.3, 0.25)))
    return 0.3 * x


def s_moo():
    d = 1.3; t = tt(d)
    f = 150 - 40 * (t / d) + 8 * np.sin(2 * np.pi * 5 * t)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    x = bandpass_fft(saw.astype(np.float32), 500, 0.9) + 0.6 * bandpass_fft(saw.astype(np.float32), 900, 1.5)
    e = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.3)
    return 0.8 * x * e


def s_cluck():
    out = np.zeros(int(0.5 * SR), np.float32)
    for k, (f, o) in enumerate(((900, 0.0), (1100, 0.13), (800, 0.28))):
        d = 0.08; t = tt(d)
        x = np.sin(2 * np.pi * (f + 600 * np.exp(-t * 60)) * t) * env(len(t), 0.002, 0.025)
        x += 0.4 * bandpass_fft(noise(d), f * 2, 1.5) * env(len(t), 0.001, 0.02)
        i = int(o * SR); out[i:i + len(x)] += 0.45 * x
    return out


def s_squeak():
    d = 0.4; t = tt(d)
    f = 2100 + 120 * np.sin(2 * np.pi * 30 * t)
    return 0.12 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.1)


def s_flap():
    out = np.zeros(int(0.8 * SR), np.float32)
    for k in range(7):
        d = 0.07; x = bandpass_fft(noise(d), 1200, 0.7) * env(int(d * SR), 0.004, 0.02)
        i = int(k * 0.1 * SR); out[i:i + len(x)] += 0.5 * x
    return out


LIB = dict(step=_g['s_step'], thud=_g['s_thud'], whoosh=_g['s_whoosh'], pop=_g['s_pop'], ding=_g['s_ding'], sparkle=_g['s_sparkle'],
           tick=_g['s_tick'], slap=_g['s_slap'], flip=_g['s_flip'], stamp=_g['s_stamp'], crash=_g['s_crash'], boing=_g['s_boing'],
           putt=s_putt, engine=s_engine, bell=s_bell, moo=s_moo, cluck=s_cluck, squeak=s_squeak, flap=s_flap)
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


# шуми, що їх розставив сам фільм
for name, t, g in CQ['sfx']:
    if name in LIB:
        put(name, t, g)
# доповнення партитури: кроки, шурхіт склейок, двигун трактора під час руху
for k in range(int((cue('коровою') + 1.2 - cue('справа')) / 0.42)):
    put('step', cue('справа') + 0.1 + k * 0.42, -12)
for k in range(10):
    put('putt', cue('зліва') + k * 0.17, -8)
for nm in ('mine', 'tractor', 'cow', 'hen', 'nod', 'bow', 'board', 'pole', 'quest', 'cafe', 'henend'):
    put(None, CUTS[nm] - 0.12, -20, _g['s_whoosh'](0.3))

# ---------------------------------------------------------------- музика: сільський вальс (акордеон + бас + «ум-па-па»)
BPM = 150
beat = 60 / BPM
mus = np.zeros(N, np.float32)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def tone(f, d, amp, kind):
    t = tt(d)
    if kind == 'acc':   # акордеон: дві трохи розстроєні пилки, фільтр
        ph1 = np.cumsum(np.full(len(t), f)) / SR; ph2 = np.cumsum(np.full(len(t), f * 1.004)) / SR
        x = (2 * (ph1 % 1) - 1) + (2 * (ph2 % 1) - 1)
        x = lowpass_fft(x.astype(np.float32), 2200)
        e = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.04)
    elif kind == 'bass':
        x = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
        e = np.minimum(1, t / 0.005) * np.exp(-t * 3)
    else:   # pluck «па»
        x = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 20)
        e = np.minimum(1, t / 0.003) * np.exp(-t * 9)
    e = e * np.minimum(1, (d - t) / 0.02)
    return (amp * x * e).astype(np.float32)


def mput(sig, t):
    o = int(t * SR); n = min(len(sig), N - o)
    if n > 0 and o >= 0:
        mus[o:o + n] += sig[:n]


# F – C7 – C7 – F – Bb – F – C7 – F
PROG = [(53, (65, 69, 72)), (48, (64, 67, 70)), (48, (64, 67, 70)), (53, (65, 69, 72)),
        (46, (62, 65, 70)), (53, (65, 69, 72)), (48, (64, 67, 70)), (53, (65, 69, 72))]
MEL = [72, 74, 76, 77, 76, 74, 72, 70, 69, 72, 77, 76, 74, 70, 72, 0,
       77, 76, 74, 72, 70, 69, 70, 72, 74, 72, 70, 69, 67, 69, 65, 0]
t = 0.0; bar = 0
while t < DUR:
    root, ch = PROG[bar % 8]
    mput(tone(hz(root - 12), beat * 0.9, 0.32, 'bass'), t)
    for b in (1, 2):
        for m in ch:
            mput(tone(hz(m), beat * 0.6, 0.05, 'pl'), t + b * beat)
    if bar % 16 >= 8 or bar >= 4:
        for i in range(2):
            m = MEL[(bar * 2 + i) % len(MEL)]
            if m:
                mput(tone(hz(m), beat * (1.5 if i == 0 else 1.4), 0.05, 'acc'), t + i * 1.5 * beat)
    t += 3 * beat; bar += 1

tm = np.arange(N) / SR
g = np.ones(N, np.float32)
# стоп-кадр напруги: музика провалюється на «Ви чекаєте удару» й повертається на «киває»
t_in, t_back = CUTS['converge'] + 0.2, cue('киває')
g *= np.where((tm > t_in) & (tm < t_back), 0.08, 1.0)
g *= np.clip(1 - np.clip((tm - (t_in - 0.4)) / 0.4, 0, 1) * ((tm < t_back)), 0.08, 1) if False else 1.0
# спогад: тихіше
g *= np.where((tm > CUTS['flash']) & (tm < CUTS['eyes']), 0.55, 1.0)
g *= np.clip((DUR - tm) / 0.5, 0, 1)
gs = np.convolve(g, np.ones(2400) / 2400, mode='same').astype(np.float32)
mus *= gs
# «тиша напруги»: тягучий низький тон
d = t_back - t_in
drone = (np.sin(2 * np.pi * 55 * tt(d)) * 0.5 + 0.2 * np.sin(2 * np.pi * 82.5 * tt(d))) * np.sin(np.pi * np.arange(int(d * SR)) / (d * SR))
mput(0.12 * drone.astype(np.float32), t_in)
mus[int(DUR * SR):] = 0

voice = _g['read_wav'](os.path.join(HERE, 'audio', 'voice.wav'))
vo = np.zeros(N, np.float32); vo[:len(voice)] = voice


def rms_db(x):
    x = x[np.abs(x) > 1e-4]
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


mus *= 10 ** ((rms_db(vo) - 22 - rms_db(mus)) / 20)
fx *= 10 ** ((rms_db(vo) - 9 - rms_db(fx)) / 20)
print('voice', round(rms_db(vo), 1), 'music', round(rms_db(mus), 1), 'fx', round(rms_db(fx), 1))
L = vo + fx + mus * 0.9
Rr = vo + fx + np.roll(mus, int(0.012 * SR)) * 0.9
out = np.stack([L, Rr], 1)[:int(DUR * SR)]
out /= max(1.0, np.abs(out).max() / 0.95)
with wave.open(os.path.join(HERE, 'audio', 'mix.wav'), 'w') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes((out * 32767).astype(np.int16).tobytes())
print('mix', out.shape[0] / SR, 's')
