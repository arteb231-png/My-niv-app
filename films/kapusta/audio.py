"""Звук «Капусточка»: весела болотна полька, хрумкання, мороз, фінальний мажор.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 59.0
N = int(SR * DUR)
rng = np.random.default_rng(11)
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



T = {k: wt(*v) if isinstance(v, tuple) else wt(v) for k, v in dict(
    val='валєрчік', druh='друг', myst='мистецтво', petr1='петрику', snizh1='сніжано', pershym='першим', prymchav='примчав', podyv='подивився', tri='три',
    porozh='порожня', petr2=('петрику', 1), lyshe='лише', hyknuv='гикнув', dovelos='довелося', pryishla='прийшла', dopomozhu='допоможу', torkn='торкнулася',
    zamerzla='замерзла', navit=('навіть', 1), val2=('валєрчік', 1), druzi='друзі', moroz='морозиво', petr3=('петрик', 2), zapysav='записав', vybach='вибачалася',
    bo='бо', shedevr='шедевром').items()}
C, G, Am, F = [48, 64, 67, 72], [43, 62, 67, 71], [45, 64, 69, 72], [41, 65, 69, 72]
Dm, E7 = [38, 62, 65, 69], [40, 59, 62, 68]
def polka(t0, t1, bpm, prog, gain=0.05):
    """болотна полька: бас «умпа», акорд на слабку долю, туба-мелодія"""
    beat = 60 / bpm; t = t0; k = 0
    mel = [67, 0, 72, 71, 69, 0, 67, 64, 65, 0, 69, 67, 64, 62, 60, 0]
    while t < t1:
        ch = prog[(k // 4) % len(prog)]
        if k % 2 == 0: place(tone(midi(ch[0] - 12 + (7 if k % 4 == 2 else 0)), 0.3, 0.14, 'pluck'), t, gain * 1.8, mus)
        else:
            for m in ch[1:]: place(tone(midi(m), 0.18, 0.08, 'pluck'), t, gain * 0.35, mus)
            place(lp(noise(0.06, 0.02), 3) * 0.4, t, gain * 0.7, mus)
        m = mel[k % len(mel)]
        if m: place(tone(midi(m), beat * 0.8, 0.22, 'bell'), t, gain * 0.5, mus)
        t += beat; k += 1
def crunch(at, g=0.1):
    place(lp(noise(0.07, 0.025), 2) * (0.6 + rng.random() * 0.4), at, g)
def hic(at, g=0.12):
    place(sweep(500, 1100, 0.09, 0.5), at, g)
def freeze(at, g=0.09):
    for k in range(10): place(tone(2400 + k * 260 + rng.random() * 200, 0.5, 0.25, 'bell'), at + k * 0.05, g * 0.4)
    place(lp(noise(0.9, 0.5), 2), at, g * 0.5)
def crack(at, g=0.12):
    place(add(lp(noise(0.05, 0.015), 1), tone(1800, 0.05, 0.02)), at, g)
# 0) день на болоті: полька
polka(0.0, T['pershym'] - 0.2, 132, [C, G, C, F, C, G, C, C], 0.045)
for k in range(5): place(tone(midi(48), 0.08, 0.05), 0.2 + k * 2.1, 0.03); place(lp(noise(0.05, 0.03), 12), 0.25 + k * 2.1 + 0.3, 0.03)   # бульк
# 1) Петрик — швидкий галоп
pop(T['pershym'] - 0.1, T['petr2'] - 0.1, 150, [C, F, G, C], [72, 76, 79, 76, 72, 76, 79, 84], 0.05)
# 2) скандал — стоп; невинний Петрик — мала тема
for i, m in enumerate([72, 71, 70, 69]): place(tone(midi(m), 0.5, 0.3, 'pluck'), T['petr2'] + 1.0 + i * 0.22, 0.06, mus)
for i, m in enumerate([79, 81, 79, 76]): place(tone(midi(m + 12), 0.5, 0.3, 'bell'), T['lyshe'] + i * 0.3, 0.03, mus)
# 3) нова каструля — полька тихіше; Сніжана — дзвіночки
polka(T['dovelos'] - 0.1, T['pryishla'] - 0.1, 120, [C, G, C, F], 0.035)
for i, m in enumerate([76, 79, 83, 86, 88, 86, 83, 79]): place(tone(midi(m + 12), 1.0, 0.7, 'bell'), T['pryishla'] + i * 0.35, 0.035, mus)
place(lp(add(tone(midi(57), 9.0, 6.0), tone(midi(64), 9.0, 6.0)), 8), T['pryishla'], 0.05, mus)
# 4) куштує… морозиво! — підйом і фінальна полька-мажор
for i, m in enumerate([60, 64, 67, 72]): place(lp(tone(midi(m), 1.6, 1.0, 'piano'), 3), T['val2'] + i * 0.6, 0.05, mus)
pop(T['druzi'] - 0.05, T['bo'] - 0.1, 132, [C, Am, F, G], [76, 79, 84, 79, 81, 79, 76, 72], 0.05)
piano(T['bo'] - 0.1, DUR - 0.8, 96, [F, G, C, C], 0.05)
for m in [60, 64, 67, 72, 76]: place(tone(midi(m), 3.0, 1.6, 'piano'), T['shedevr'] + 0.8, 0.05, mus)

# --- ефекти
for k in range(6): place(lp(noise(0.05, 0.03), 12), 0.4 + k * 0.7, 0.05)                  # мішає ложкою
place(sweep(300, 900, 0.3, 0.06), T['petr1'] - 0.05); place(sweep(400, 1000, 0.3, 0.06), T['snizh1'] - 0.05)
whoosh(T['prymchav'] - 0.1, 0.18, 0.4); thud(T['prymchav'] + 0.35, 0.12)
for k in range(int((T['porozh'] - T['tri']) / 0.09) + 4): crunch(T['tri'] - 0.1 + k * 0.09, 0.12)   # хрум-хрум
place(tone(midi(91), 0.3, 0.12, 'bell'), T['porozh'] + 0.1, 0.06); thud(T['porozh'] + 0.15, 0.08, 200)
place(add(tone(70, 0.25, 0.1), lp(noise(0.08, 0.04), 20)), T['petr2'], 0.2)
hic(T['hyknuv'] + 0.15, 0.15)
place(lp(noise(0.6, 0.3), 3), T['dovelos'] + 0.4, 0.05)                                   # вода в каструлю
twinkle(T['pryishla'], 0.05, 88)
freeze(T['torkn'] + 0.2, 0.1)
for k in range(5): crack(T['zamerzla'] + k * 0.13, 0.1)
crack(T['navit'] + 0.1, 0.12); place(add(tone(midi(84), 0.3, 0.1), tone(midi(83), 0.3, 0.1)), T['navit'] + 0.7, 0.05)   # «бррр»
for k in range(3): place(lp(noise(0.06, 0.03), 3), T['val2'] + 0.6 + k * 0.25, 0.05)       # ложкою по льоду
sting(T['moroz'], 0.1); twinkle(T['moroz'] + 0.3, 0.06, 84)
for k in range(8): crunch(T['petr3'] + 0.5 + k * 0.12, 0.06)
place(lp(noise(0.5, 0.15), 2), T['zapysav'] + 0.1, 0.05)
twinkle(T['shedevr'] + 0.2, 0.06, 88)
n = int(DUR * SR)
place(lp(rng.standard_normal(n), 60) * 0.2, 0.0, 0.2)
fade = np.ones(N); fade[-int(1.2 * SR):] = np.linspace(1, 0, int(1.2 * SR)); mus *= fade

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
