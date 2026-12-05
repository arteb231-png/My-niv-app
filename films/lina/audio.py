"""Звук історії Ліни: тепле піаніно, сумний мінор (відмови), рішучий біт, нічна скринька, домашній концерт.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 71.0
N = int(SR * DUR)
rng = np.random.default_rng(9)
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





def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)
def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)
def clink(at, g=0.1):
    place(add(tone(2600 + rng.random() * 900, 0.25, 0.12, 'bell'), tone(4100 + rng.random() * 600, 0.15, 0.06)), at, g)
def thud(at, g=0.25, f=90):
    place(add(lp(noise(0.12, 0.05), 8) * 0.8, tone(f, 0.18, 0.1)), at, g)
def plop(at, g=0.2):
    thud(at, g * 0.6, 140); clink(at + 0.02, g * 0.5)
def sting(at, g=0.09):
    for i, m in enumerate([67, 72, 76, 79]):
        place(tone(midi(m), 0.6, 0.35, 'pluck'), at + i * 0.07, g, mus)
def babble(t0, t1, g=0.06, f0=260):
    k = 0
    while t0 + k * 0.12 < t1:
        if rng.random() < 0.78: place(lp(tone(f0 + rng.random() * 120, 0.1, 0.05, 'pluck'), 3), t0 + k * 0.12, g)
        k += 1



def tick(at, g=0.06):
    place(add(lp(noise(0.015, 0.004), 2), tone(3200, 0.015, 0.005)), at, g)
def snore(at, g=0.12, dur=0.9):
    n = int(dur * SR); x = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 25) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * x)) * np.sin(np.pi * x / dur) ** 2
    place(s, at, g)
def baa(at, g=0.12, f=520):
    n = int(0.35 * SR); x = np.arange(n) / SR
    place(np.sin(2 * np.pi * (f + 25 * np.sin(2 * np.pi * 14 * x)) * x) * env(n, 0.02, 0.25) * (1 + 0.4 * np.sin(2 * np.pi * 2 * f * x)), at, g)
def sproing(at, g=0.1):
    place(sweep(300, 900, 0.12, 0.3), at, g)

# ---- музика: колискова в холодному початку й на кільці; лоу-фай удень; паніка — швидкий свінг


T = {k: wt(*v) if isinstance(v, tuple) else wt(v) for k, v in dict(
    sto='сто', maliuie='малює', spivaie='співає', tantsiuie='танцює', vyhaduie='вигадує', uroky='уроки', posud='посуд', kimnata='кімната', nikhto='ніхто',
    brata='брата', kubyk2=('кубик', 1), aploduiut='аплодують', znaishla='знайшла', voleibol='волейбол', daleko='далеко', pizno='пізно', studiia='студія',
    daleko2=('далеко', 1), pizno2=('пізно', 1), mohla='могла', ale2=('але', 1), tut='тут', hrebinets='гребінець', nich='ніч', kimnata2=('кімната', 1),
    subotu='суботу', kontsert='концерт', pershym='першим', pryviv='привів', zaspivala='заспівала', telefony='телефони', lino='ліно', ya='я', yakshcho2=('якщо', 1),
    hasny='гасни', svity='світи').items()}
NIGHT0, NIGHT1 = T['nich'] - 0.1, T['kimnata2'] - 0.1


def twinkle(at, g=0.05, base=84):
    for i, m in enumerate([0, 4, 7, 12, 16]):
        place(tone(midi(base + m), 0.5, 0.25, 'bell'), at + i * 0.045, g)


def piano(t0, t1, bpm, prog, gain=0.05, arp=True):
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 4 == 0: place(lp(tone(midi(ch[0] - 12), 2.2, 1.1, 'piano'), 4), t, gain * 1.1, mus)
        if arp: place(tone(midi(ch[1 + k % 3]), 0.9, 0.5, 'piano'), t, gain * 0.55, mus)
        t += beat; k += 1


def pop(t0, t1, bpm, prog, mel, gain=0.05):
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 2 == 0: place(add(tone(55, 0.2, 0.09), lp(noise(0.05, 0.02), 30) * 0.4), t, gain * 1.6, mus)
        else: place(lp(noise(0.12, 0.05), 3) * 0.6, t, gain * 0.9, mus); place(tone(midi(ch[0] - 12), 0.4, 0.2, 'pluck'), t, gain * 0.8, mus)
        place(lp(noise(0.03, 0.01), 2) * 0.25, t + beat / 2, gain * 0.6, mus)
        if k % 4 == 0:
            for m in ch[1:]: place(lp(tone(midi(m), 1.6, 0.8, 'piano'), 4), t, gain * 0.35, mus)
        m = mel[k % len(mel)]
        if m: place(tone(midi(m), beat * 0.9, 0.3, 'bell'), t, gain * 0.55, mus)
        t += beat; k += 1


C, G, Am, F = [48, 64, 67, 72], [43, 62, 67, 71], [45, 64, 69, 72], [41, 65, 69, 72]
Dm, Em = [38, 62, 65, 69], [40, 64, 67, 71]
# 1) світле піаніно — Ліна й ідеї
piano(0.1, T['nikhto'] - 0.3, 96, [C, G, Am, F], 0.05)
# 2) сумно: ніхто не помічає
piano(T['nikhto'] - 0.2, T['znaishla'] - 0.2, 72, [Am, F, C, G], 0.045)
# 3) надія — і відмови (мінорні акорди на «далеко й пізно»)
piano(T['znaishla'] - 0.1, T['mohla'] - 0.2, 104, [F, G, C, Am], 0.04)
for at in (T['daleko'], T['daleko2']):
    place(add(lp(tone(midi(45), 1.6, 0.9, 'piano'), 4), lp(tone(midi(48), 1.6, 0.9, 'piano'), 4)), at, 0.08, mus); place(sweep(500, 180, 0.5, 0.08), at - 0.05)
    place(add(tone(70, 0.25, 0.1), lp(noise(0.08, 0.04), 20)), at + 0.02, 0.35)        # печатка
# 4) могла б здатися — тиша й одна нота
place(lp(tone(midi(57), 2.2, 1.4, 'piano'), 4), T['mohla'], 0.06, mus)
# 5) але не здалася — рішучий біт → монтаж
pop(T['ale2'] - 0.05, NIGHT0, 116, [Am, F, C, G], [0, 69, 0, 72, 0, 76, 74, 72], 0.05)
# ніч — музична скринька
bt = 0.36; t = NIGHT0
for m in [76, 79, 84, 79, 81, 77, 76, 72] * 2:
    if t >= NIGHT1: break
    place(tone(midi(m + 12), 0.8, 0.5, 'bell'), t, 0.035, mus); t += bt
pop(NIGHT1, T['subotu'] - 0.15, 116, [C, G, Am, F], [72, 0, 76, 0, 79, 0, 76, 74], 0.05)
# 6) субота, концерт
piano(T['subotu'] - 0.1, T['zaspivala'] - 0.15, 104, [C, F, G, C], 0.045)
MEL = [72, 74, 76, 79, 76, 74, 72, 0, 76, 77, 79, 84, 81, 79, 76, 0]
pop(T['zaspivala'] - 0.1, DUR - 1.2, 108, [C, G, Am, F], MEL, 0.06)
# «спів» Ліни — м'яка вокальна лінія (а-а) поверх концерту
bt = 60 / 108; t = T['zaspivala'] - 0.1; i = 0
while t < T['lino'] - 0.2:
    m = MEL[i % len(MEL)]
    if m:
        n = int(bt * 0.95 * SR); x = np.arange(n) / SR; f = midi(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * x))
        v = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.35 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(6 * np.pi * np.cumsum(f) / SR)
        place(lp(v * np.minimum(1, x / 0.04) * np.minimum(1, (bt * 0.95 - x) / 0.08), 3), t, 0.045, mus)
    t += bt; i += 1

# --- ефекти
for i, k in enumerate(['maliuie', 'spivaie', 'tantsiuie', 'vyhaduie']): twinkle(T[k] - 0.05, 0.05, 84 + i * 2); whoosh(T[k] - 0.12, 0.08)
for i in range(5): plop(T['sto'] - 0.1 + i * 0.12, 0.08)                               # ідеї вискакують
for k in ['uroky', 'posud', 'kimnata']: whoosh(T[k] - 0.15, 0.08); place(tone(midi(88), 0.3, 0.15, 'bell'), T[k] + 0.5, 0.08)   # галочки
for k in range(4): clink(T['posud'] + 0.1 + k * 0.08, 0.05)
for k in range(4): place(lp(noise(0.2, 0.08), 6), T['kimnata'] + 0.2 + k * 0.3, 0.05)          # віник
place(sweep(700, 300, 0.4, 0.05), T['nikhto'] + 0.4)
thud(T['kubyk2'] + 0.1, 0.12, 300)
for k in range(14): place(lp(noise(0.05, 0.02), 4), T['aploduiut'] + 0.05 + k * 0.09 + rng.random() * 0.04, 0.09)   # оплески
twinkle(T['aploduiut'] + 0.1, 0.05, 88)
whoosh(T['znaishla'] - 0.1, 0.1); whoosh(T['studiia'] - 0.15, 0.1)
place(add(tone(midi(45), 1.2, 0.8, 'piano'), tone(midi(52), 1.2, 0.8, 'piano')), T['ale2'], 0.06, mus); twinkle(T['ale2'], 0.06, 84)
plop(T['tut'], 0.15)
place(sweep(400, 1600, 0.4, 0.05), T['hrebinets'])
twinkle(T['subotu'] - 0.1, 0.05, 86); plop(T['kontsert'] - 0.25, 0.12)
for k in range(8): click(T['pershym'] + k * 0.13, 0.06)                                             # біжить брат
for k in range(2): clink(T['telefony'] + 0.45 + k * 0.15, 0.08); thud(T['telefony'] + 0.5 + k * 0.15, 0.05, 200)   # телефони на стіл
twinkle(T['ya'], 0.04, 88)
for k in range(30): place(lp(noise(0.05, 0.02), 4), T['yakshcho2'] + k * 0.1 + rng.random() * 0.05, 0.07)     # оплески родини
for i in range(5): twinkle(T['hasny'] + i * 0.7, 0.04, 84 + (i % 3) * 3)
n = int(DUR * SR)
place(lp(rng.standard_normal(n), 60) * 0.2, 0.0, 0.2)
fade = np.ones(N); fade[-int(1.2 * SR):] = np.linspace(1, 0, int(1.2 * SR)); mus *= fade

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
