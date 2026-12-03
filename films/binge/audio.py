"""Звук «Я тільки… подивлюсь одну серію»: нічний lo-fi, серіал у телевізорі, відлік, попкорн, чипси, годинник, «Ви ще дивитесь?», будильник, ранок.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 53.0
N = int(SR * DUR)
rng = np.random.default_rng(29)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']
norm = lambda s: re.sub(r'[!?,.…:«»]', '', s).lower()


def wt(text, nth=0):
    return [w['start'] for w in W if norm(w['text']) == text.lower()][nth]


def env(n, a=0.005, d=0.3):
    x = np.arange(n) / SR
    return np.minimum(1, x / a) * np.exp(-x / d)


def add(a, b):
    n = max(len(a), len(b)); o = np.zeros(n); o[:len(a)] += a; o[:len(b)] += b
    return o


def place(sig, at, gain=1.0, buf=None):
    buf = mix if buf is None else buf
    i = int(at * SR); j = min(N, i + len(sig))
    if i < 0:
        sig = sig[-i:]; i = 0
    if i < N and j > i:
        buf[i:j] += sig[: j - i] * gain


def tone(f, dur, d=0.25, kind='sine'):
    n = int(dur * SR); x = np.arange(n) / SR
    w = np.sin(2 * np.pi * f * x)
    if kind == 'pluck':
        w = w + 0.5 * np.sin(4 * np.pi * f * x) + 0.25 * np.sin(6 * np.pi * f * x)
    if kind == 'bell':
        w = w + 0.4 * np.sin(2 * np.pi * f * 2.76 * x) + 0.2 * np.sin(2 * np.pi * f * 5.4 * x)
    if kind == 'piano':
        w = w + 0.3 * np.sin(4 * np.pi * f * x) + 0.12 * np.sin(6 * np.pi * f * x) + 0.05 * np.sin(8 * np.pi * f * x)
    return w * env(n, 0.003, d)


def noise(dur, d=0.2):
    n = int(dur * SR)
    return rng.standard_normal(n) * env(n, 0.003, d)


def lp(x, k):
    return np.convolve(x, np.ones(k) / k, mode='same')


def sweep(f0, f1, dur, amp=0.3):
    n = int(dur * SR); x = np.arange(n) / SR
    ph = 2 * np.pi * (f0 * x + (f1 - f0) * x * x / (2 * dur))
    return np.sin(ph) * np.sin(np.pi * x / dur) * amp




midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def lofi(t0, t1, bpm, prog, gain=0.05):
    """нічний lo-fi: м'які акорди піаніно, приглушений бочка-снейр, шурхіт платівки"""
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 4 == 0:
            for i, m in enumerate(ch[1:]):
                place(lp(tone(midi(m), 2.4, 1.2, 'piano'), 6), t + i * 0.025, gain * 0.45, mus)
            place(tone(midi(ch[0] - 12), 2.0, 1.0), t, gain * 1.2, mus)
        if k % 2 == 0:
            place(add(tone(55, 0.18, 0.08), lp(noise(0.05, 0.02), 30) * 0.4), t, gain * 1.4, mus)        # бочка
        else:
            place(lp(noise(0.12, 0.05), 5) * 0.5, t, gain * 0.8, mus)                                      # снейр-щітка
        place(lp(noise(0.03, 0.01), 2) * 0.2, t + beat * 0.5, gain * 0.5, mus)
        if k % 8 == 6:
            place(tone(midi(ch[-1] + 12), 0.6, 0.4, 'bell'), t + beat * 0.5, gain * 0.25, mus)
        t += beat; k += 1
    n = int((t1 - t0) * SR)
    cr = (rng.random(n) < 0.0009) * rng.standard_normal(n) * 0.6 + lp(rng.standard_normal(n), 60) * 0.06
    place(cr, t0, gain * 0.6, mus)


def bossa(t0, t1, bpm, prog, gain=0.05):
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 2 == 0:
            place(tone(midi(ch[0] - 12 + (7 if k % 4 == 2 else 0)), 0.5, 0.3, 'pluck'), t, gain * 1.5, mus)
        if k % 4 in (1, 3):
            for m in ch[1:]:
                place(tone(midi(m), 0.3, 0.16, 'piano'), t + beat * 0.5, gain * 0.35, mus)
        place(lp(noise(0.05, 0.015), 2) * 0.25, t, gain * 0.5, mus); place(lp(noise(0.04, 0.01), 2) * 0.15, t + beat / 2, gain * 0.5, mus)
        t += beat; k += 1




T = {k: wt(*v) if isinstance(v, tuple) else wt(v) for k, v in dict(
    odnu='одну', pered='перед', dvadtsyat='двадцять', seriya='серія', naytsik='найцікавішому', nastupna='наступна', piat="п'ять",
    vstyh='встиг', chesno='чесно', druha='друга', tretia='третя', popkorn='попкорн', chypsy='чипси', terpinnia='терпіння',
    opivnochi='опівночі', ostannia='остання', pershiy='першій', tochno='точно', znyk='зник', khtos2=('хтось', 1), bratom='братом',
    brat='брат', sobakoyu='собакою', chetvertiy='четвертій', spytav='спитав', yomu='йому', natysnuv='натиснув', tak='так',
    shostiy='шостій', budylnyk='будильник', sezon='сезон', tezh='теж', vrantsi='вранці', ne=('не', 1), pamyataye2=("пам'ятає", 1),
    yizhak='їжак-терка', dyvyvsia='дивився', chekaye='чекає').items()}
Fm, Db, Ab, Eb = [41, 60, 63, 68], [37, 60, 65, 68], [44, 60, 63, 67], [39, 58, 63, 67]
C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
F, Dm, Gm, C = [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [36, 55, 60, 64]

def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)
def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)
def dun(at, g=0.16, final=True):
    """драматичний «дун-дун-ДУН» із серіалу в телевізорі"""
    seq = [(40, 0.25), (39, 0.25), (36, 1.2)] if final else [(38, 0.5)]
    for i, (m, d) in enumerate(seq):
        place(add(tone(midi(m), d + 0.4, d, 'piano'), tone(midi(m + 12), d + 0.4, d, 'piano')), at + i * 0.26, g, mus)
def chime(at, n, g=0.06):
    for k in range(n):
        place(tone(midi(57), 1.2, 0.7, 'bell'), at + k * 0.42, g)
def crunch(at, g=0.2):
    place(lp(noise(0.08, 0.03), 2) * 0.7, at, g)

# ---- музика: нічний lo-fi, монтаж, повороти, ранок
lofi(0.0, T['seriya'] - 0.1, 78, [Db, Ab, Eb, Fm], 0.045)
lofi(T['druha'] - 0.1, T['opivnochi'] - 0.1, 112, [Fm, Eb, Db, Eb], 0.05)
lofi(T['opivnochi'] - 0.1, T['znyk'] - 0.15, 70, [Db, Ab], 0.04)
lofi(T['chetvertiy'] - 0.1, T['shostiy'] - 0.1, 66, [Fm, Db], 0.04)
bossa(T['vrantsi'] - 0.1, DUR - 1.9, 100, [C7, A7, D7, G7], 0.04)
# серіал у телевізорі: тривожні струнні під «найцікавішим»
n = int((T['nastupna'] - T['seriya'] + 0.3) * SR); x = np.arange(n) / SR; dd = n / SR
place((np.sin(2 * np.pi * midi(50) * x) + np.sin(2 * np.pi * midi(51) * x)) * (0.5 + 0.5 * np.sin(2 * np.pi * 8 * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dd - x) / 0.2) * 0.1, T['seriya'] - 0.1, 1.0, mus)
dun(T['naytsik'])
# відлік «наступна серія»: біп щосекунди
for k in range(5):
    place(tone(midi(76), 0.15, 0.06), T['nastupna'] + 0.3 + k * 0.6, 0.1)
place(add(tone(midi(84), 0.3, 0.15), tone(midi(88), 0.3, 0.15)), T['vstyh'] - 0.15, 0.1)
# повороти сюжету: стінги
for at in [T['znyk'], T['khtos2'], T['bratom'] - 0.05]:
    dun(at, 0.12, False)
dun(T['sobakoyu'] - 0.05, 0.14)
place(add(sweep(700, 1100, 0.15, 0.1), sweep(1100, 700, 0.15, 0.1)), T['sobakoyu'] + 0.2)   # «гав»
# «Ви ще дивитесь?»: пауза-пед
n = int((T['natysnuv'] - T['spytav']) * SR); x = np.arange(n) / SR; dd = n / SR
place((np.sin(2 * np.pi * midi(62) * x) + 0.6 * np.sin(2 * np.pi * midi(69) * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dd - x) / 0.2) * 0.05, T['spytav'], 1.0, mus)
place(add(tone(midi(79), 0.4, 0.2, 'bell'), tone(midi(83), 0.4, 0.2, 'bell')), T['spytav'] + 0.1, 0.08)
# фінал сезону: фанфари
for i, m in enumerate([60, 64, 67, 72, 67, 72, 76]):
    place(tone(midi(m), 0.5, 0.3, 'pluck'), T['sezon'] - 0.05 + i * 0.12, 0.09, mus)
place(add(tone(midi(48), 1.4, 1.0, 'piano'), tone(midi(55), 1.4, 1.0, 'piano')), T['sezon'] + 0.8, 0.08, mus)
place(sweep(600, 150, 0.9, 0.12), T['tezh'])                                                     # «він — теж»: здувся
# тизер
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- ефекти
click(0.4, 0.2); place(sweep(200, 600, 0.3, 0.05), 0.45)                                       # телевізор увімкнувся
place(sweep(500, 250, 0.6, 0.12), T['pered'] + 0.05)                                            # позіх
for k in range(8):
    crunch(0.9 + k * 0.5 + rng.random() * 0.2, 0.12)                                             # хрумкає попкорн
click(T['piat'] - 0.05, 0.3); click(T['piat'] + 0.3, 0.25)                                        # тисне пульт — запізно
whoosh(T['druha'] - 0.08, 0.2); whoosh(T['tretia'] - 0.08, 0.2)
for k in range(6):
    crunch(T['druha'] + 0.1 + k * 0.22, 0.15)
place(sweep(800, 500, 0.15, 0.1), T['popkorn'] + 0.4)                                            # «пусто»
n = int((T['terpinnia'] - T['chypsy']) * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 2) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * x))) * 0.25, T['chypsy'], 0.35)   # шелест пакета
place(add(sweep(300, 1200, 0.2, 0.2), tone(midi(84), 0.25, 0.1)), T['terpinnia'], 0.2)
chime(T['opivnochi'] + 0.05, 3); chime(T['pershiy'] + 0.05, 1); chime(T['chetvertiy'] + 0.05, 2)
for at in [T['ostannia'] - 0.1, T['tochno'] - 0.1]:
    place(tone(midi(84), 0.4, 0.2, 'bell'), at, 0.06)
click(T['natysnuv'] + 0.3, 0.35); place(add(tone(midi(79), 0.2, 0.08), tone(midi(86), 0.3, 0.12)), T['tak'], 0.12)
# будильник
for k in range(12):
    at = T['shostiy'] + 0.2 + k * 0.25
    if at < T['tezh'] - 0.2:
        place(add(tone(midi(88), 0.12, 0.05), tone(midi(93), 0.12, 0.05)), at, 0.12)
    n = int(0.12 * SR); x = np.arange(n) / SR
    if at < T['tezh'] - 0.2:
        place(np.sin(2 * np.pi * 150 * x) * (np.sin(2 * np.pi * 25 * x) > 0) * 0.2, at, 0.25)
# ранок: пташки
for k in range(14):
    at = T['vrantsi'] + 0.1 + k * 0.6 + rng.random() * 0.2
    if at < DUR - 2:
        place(sweep(2600 + rng.random() * 800, 3400 + rng.random() * 600, 0.09, 0.05), at); place(sweep(3000, 2600, 0.07, 0.04), at + 0.1)
place(sweep(240, 330, 0.7, 0.08), T['vrantsi'] - 0.2)                                           # двері рипнули — дружина
place(sweep(500, 900, 0.12, 0.1), T['yizhak'] - 0.1); place(sweep(900, 500, 0.12, 0.1), T['yizhak'] + 0.15)   # зіниці їжака
place(add(sweep(300, 900, 0.25, 0.2), sweep(900, 600, 0.2, 0.1)), T['dyvyvsia'] - 0.1, 0.3)    # думка їжака
place(add(tone(midi(79), 0.2, 0.08), tone(midi(86), 0.3, 0.12)), T['chekaye'], 0.12)             # «нагадаю ✓»
# нічний фон: тиша квартири, гул телевізора
n = int(T['vrantsi'] * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 60) * 0.25 + np.sin(2 * np.pi * 15600 * x) * 0.002, 0.0, 0.3)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
