"""Звук «Привид, якого ніхто не боявся»: музика (моторошний вальс → полька «туристи танцюють» → теплий фінал) + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 52.5
N = int(SR * DUR)
rng = np.random.default_rng(21)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']
norm = lambda s: re.sub(r'[!?,.…:«»]', '', s).lower()


def wt(text, nth=0):
    return [w['start'] for w in W if norm(w['text']) == text.lower()][nth]


T = dict(uuu=wt('у-у-у'), selfi=wt('селфі'), trysta=wt('триста'), shkala=wt('шкала'), nul=wt('нуль'), bere=wt('бере'), hrymyt=wt('гримить'),
         muzyka=wt('музика'), tants=wt('танцюють'), svichky=wt('свічки'), hromom=wt('громом'), pleskaye=wt('плескає'), shche2=wt('ще', 1),
         ozhyv=wt('оживляє'), oblad=wt('обладунки'), ekskursovod=wt('екскурсовод'), chomu=wt('то'), svitytsya=wt('світиться'), nichnyk=wt('нічник'),
         syda=wt('сідає'), krislo=wt('крісло'), hlyp=wt('глип'), dzerkalo=wt('дзеркало'), zlitaye=wt('злітає'), stelyu=wt('стелю'),
         teper2=wt('тепер', 1), cherha=wt('черга'), pyatsot=wt("п'ятсот"), strashno2=wt('страшно', 1))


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
    if kind == 'organ':
        w = w + 0.5 * np.sin(4 * np.pi * f * x) + 0.3 * np.sin(8 * np.pi * f * x)
        return w * np.minimum(1, x / 0.05) * np.minimum(1, (dur - x) / 0.2)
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


def waltz(t0, t1, bpm, mel, bass, gain=0.08, kind='pluck', tr=0):
    beat = 60 / bpm; k = 0; t = t0
    while t < t1:
        if k % 3 == 0:
            place(tone(midi(bass[(k // 3) % len(bass)] + tr), 0.5, 0.25), t, gain * 1.6, mus)
        else:
            place(add(tone(midi(bass[(k // 3) % len(bass)] + 12 + tr), 0.2, 0.08), tone(midi(bass[(k // 3) % len(bass)] + 15 + tr), 0.2, 0.08)), t, gain * 0.5, mus)
        place(tone(midi(mel[k % len(mel)] + tr), 0.45, 0.2, kind), t, gain, mus)
        t += beat; k += 1


def polka(t0, t1, bpm, mel, bass, gain=0.09):
    beat = 60 / bpm; k = 0; t = t0
    while t < t1:
        place(tone(midi(bass[(k // 4) % len(bass)] - (0 if k % 2 == 0 else -7)), 0.25, 0.1), t, gain * 1.6, mus)
        place(tone(midi(mel[k % len(mel)]), 0.25, 0.12, 'pluck'), t + beat / 2, gain, mus)
        t += beat; k += 1


# ---- музика
SPOOK = [69, 72, 76, 75, 72, 69, 68, 71, 74, 72, 71, 68]
waltz(0, T['muzyka'] - 0.2, 132, SPOOK, [45, 45, 44, 40], kind='bell')
polka(T['muzyka'] - 0.2, T['svichky'], 150, [72, 76, 79, 76, 74, 77, 81, 77], [48, 43])           # туристи танцюють
waltz(T['svichky'], T['ozhyv'] - 0.4, 120, SPOOK, [45, 44, 40, 41], gain=0.065, kind='bell')
waltz(T['ozhyv'] - 0.4, T['chomu'], 140, [57, 60, 64, 62, 60, 57], [33, 33, 31, 28], gain=0.08, kind='organ')
waltz(T['chomu'], T['syda'] - 1.0, 96, [76, 79, 84, 83, 79, 76, 74, 77], [48, 45, 41, 43], gain=0.07, kind='bell')   # тепло
waltz(T['syda'] - 1.0, T['teper2'], 112, SPOOK, [45, 44, 40, 41], gain=0.065, kind='bell')
waltz(T['teper2'], DUR - 0.3, 138, [72, 76, 79, 84, 79, 76, 74, 77, 81, 77, 74, 71], [48, 43, 45, 41], gain=0.09, kind='pluck')
for i, m in enumerate([60, 64, 67, 72, 76]):
    place(add(tone(midi(m), 2.2, 0.9, 'pluck'), 0.3 * tone(midi(m) * 2, 1.6, 0.7)), DUR - 2.3 + i * 0.03, 0.1, mus)

# ---- ефекти
# S0: проліт привида, «клац» і спалах
place(lp(noise(1.6, 0.8), 5) * np.sin(np.linspace(0, np.pi, int(1.6 * SR))) * 0.7, 0.2, 0.7)
place(sweep(300, 900, 0.8, 0.12), T['uuu'] - 0.6)
place(add(lp(noise(0.05, 0.01), 2) * 1.2, tone(2400, 0.04, 0.01)), T['selfi'] - 0.02, 0.8)
place(sweep(3000, 800, 0.25, 0.1), T['selfi'])
# S1: орган «триста років», стрілка тремтить у червоному, падає на «нуль»
for i, m in enumerate([45, 52, 57, 60]):
    place(tone(midi(m), 2.4, 1.0, 'organ'), T['trysta'] + i * 0.02, 0.06)
t = T['shkala']
while t < T['nul']:
    place(tone(1800, 0.02, 0.008), t, 0.12); t += 0.07
place(sweep(900, 120, 0.5, 0.3), T['nul'] - 0.02)
place(add(tone(80, 0.3, 0.12), lp(noise(0.1, 0.03), 10)), T['nul'] + 0.42, 0.8)
place(sweep(500, 260, 0.9, 0.12), T['nul'] + 0.6)                                      # «сумний тромбон»
# S2: ланцюги
t = T['hrymyt'] - 0.05
while t < T['hrymyt'] + 0.95:
    for k in range(3):
        place(add(tone(2600 + rng.random() * 1200, 0.08, 0.03, 'bell'), lp(noise(0.03, 0.01), 2) * 0.3), t + k * 0.03, 0.18)
    t += 0.12
# S3: свічки гаснуть (пф-пф-пф), грім, оплески
for k in range(9):
    place(lp(noise(0.12, 0.04), 4) * 0.6, T['svichky'] + k * 0.05, 0.5)
n = int(2.2 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 60) * (np.exp(-x / 0.6) + 0.5 * np.exp(-np.maximum(0, x - 0.3) / 0.9) * (x > 0.3)) * 3.0, T['hromom'] + 0.02, 1.0)
place(add(lp(noise(0.15, 0.05), 2) * 1.5, tone(60, 0.4, 0.2)), T['hromom'] + 0.02, 0.8)
t = T['pleskaye']
while t < T['shche2'] + 0.7:
    place(lp(noise(0.05, 0.012), 2) * 1.1, t, 0.55); t += 0.19
# S4: обладунки — скрип, брязкіт кроків, голос екскурсоводки (у голосі), її кроки
place(sweep(180, 120, 0.7, 0.15), T['ozhyv'] - 0.05)
for k in range(3):
    st = T['oblad'] - 0.6 + (k + 0.5) * (1.5 / 3)
    place(add(tone(160, 0.25, 0.1), add(tone(1900, 0.2, 0.08, 'bell'), lp(noise(0.08, 0.03), 4))), st, 0.6)
t = T['ekskursovod'] - 0.7
while t < T['ekskursovod'] + 0.25:
    place(add(lp(noise(0.05, 0.02), 6), tone(150, 0.05, 0.02)), t, 0.4); t += 0.16
# S5: «світиться» — мерехтіння; нічник — дзвіночки
for k in range(10):
    place(tone(midi(84 + (k % 5) * 3), 0.5, 0.25, 'bell'), T['svitytsya'] + k * 0.07, 0.05)
for i, m in enumerate([88, 91, 96]):
    place(tone(midi(m), 0.7, 0.35, 'bell'), T['nichnyk'] + i * 0.08, 0.08)
# S6: проліт до крісла, «пф» подушки, «глип» (дзинь-боінг), страшний акорд дзеркала, злёт, БЕМЦ + брязкіт люстри
place(lp(noise(1.0, 0.5), 6) * np.sin(np.linspace(0, np.pi, int(1.0 * SR))) * 0.5, T['syda'] - 0.9, 0.6)
place(add(lp(noise(0.2, 0.06), 12) * 1.2, tone(110, 0.2, 0.08)), T['krislo'] + 0.15, 0.7)
place(sweep(700, 1100, 0.15, 0.12), T['hlyp'] - 0.05); place(sweep(700, 1100, 0.15, 0.12), T['hlyp'] + 0.22)
for i, m in enumerate([45, 51, 56, 60]):
    place(add(tone(midi(m), 1.2, 0.6, 'organ'), 0.4 * tone(midi(m + 1), 1.0, 0.5, 'organ')), T['dzerkalo'] + 0.45 + i * 0.01, 0.09)
place(sweep(400, 1600, 0.6, 0.2), T['zlitaye'] - 0.05)
place(add(tone(90, 0.35, 0.12), add(tone(1200, 0.5, 0.3, 'bell'), lp(noise(0.12, 0.04), 3))), T['stelyu'] + 0.1, 1.0)
for k in range(8):
    place(tone(2200 + (k % 4) * 300, 0.2, 0.1, 'bell'), T['stelyu'] + 0.15 + k * 0.11, 0.12 * (1 - k / 9))
# S7: черга — гомін, лічильник, «дзинь» на п'ятсот, сміх-підморг
n = int(4.0 * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 40) * 0.25 * np.minimum(1, x / 0.5), T['teper2'], 0.5)
t = T['cherha']
while t < T['pyatsot'] + 0.15:
    place(tone(1500, 0.025, 0.01), t, 0.15); t += 0.045
for i, m in enumerate([84, 88, 91]):
    place(tone(midi(m), 0.6, 0.3, 'bell'), T['pyatsot'] + 0.2 + i * 0.05, 0.14)
place(sweep(900, 1500, 0.18, 0.15), T['strashno2'] + 0.1)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
