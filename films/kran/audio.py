"""Звук «Я тільки… полагоджу кран»: краплі, ключ, фонтан, магазин, відео, стук знизу, майстер.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 42.0
N = int(SR * DUR)
rng = np.random.default_rng(37)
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
    fontan='фонтан', polahodyv='полагодив', shist='шість', kapav='капав', pidkrutyt='підкрутить', piat="п'ять", pidkrutyv='підкрутив', kapaie='капає',
    znachyt='значить', rozibraty='розібрати', prokladka='прокладка', novoi='нової', mahazyn='магазин', nei=('не', 1), znovu='знову', mahazyn2=('магазин', 1),
    znovu2=('знову', 1), ta2=('та', 1), video='відео', sorok='сорок', kytai='китайською', perekryv='перекрив', netoi=('не', 3), perekryv2=('перекрив', 1),
    pizno='пізно', znyzu='знизу', postukaly='постукали', susid='сусід', mokryi='мокрий', vyklykaly='викликали', maister='майстер', dvi='дві', hotovo='готово',
    teper='тепер', kapaie2=('капає', 1), yizhak='їжак-терка', vidro='відро', pro='про').items()}
RW0, RW1 = T['shist'] - 0.1, T['shist'] + 0.45
C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
F, Dm, Gm, C = [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [36, 55, 60, 64]
Am, E7 = [45, 60, 64, 69], [40, 59, 62, 68]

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


def drip(at, g=0.12, f=1400):
    place(add(sweep(f * 0.6, f * 1.6, 0.06, 0.5), tone(f * 1.2, 0.08, 0.03)), at, g)
def gush(t0, t1, g=0.3):
    n = int((t1 - t0) * SR); x = np.arange(n) / SR
    s = (lp(rng.standard_normal(n), 3) * 0.6 + lp(rng.standard_normal(n), 12) * 0.5) * np.minimum(1, x / 0.08) * np.minimum(1, (x[-1] - x + 1e-3) / 0.15)
    place(s, t0, g)
def squeak(at, g=0.12):
    place(add(sweep(900, 1500, 0.15, 0.3), sweep(1800, 2900, 0.15, 0.1)), at, g)
def knock(at, g=0.35):
    place(add(lp(noise(0.08, 0.03), 10) * 0.9, tone(120, 0.12, 0.06)), at, g)
def bubble(at, g=0.1):
    place(sweep(300 + rng.random() * 200, 900 + rng.random() * 300, 0.08, 0.4), at, g)

# ---- музика: бадьорий кухонний свінг; на «не той кран» — тиша й хаос; наприкінці — легкий лоу-фай
bossa(0.0, RW0, 110, [Am, E7], 0.03)
bossa(RW1, T['mahazyn'] - 0.1, 104, [C, Am, F, G7], 0.045)
bossa(T['mahazyn'] - 0.1, T['video'] - 0.15, 132, [F, G7, C, Am], 0.045)                         # біганина
lofi(T['video'] - 0.15, T['perekryv'] - 0.1, 84, [Dm, Am], 0.04)
lofi(T['postukaly'] + 0.9, T['maister'] - 0.1, 92, [Am, E7, Am, E7], 0.035)
bossa(T['maister'] - 0.1, DUR - 1.9, 108, [C7, A7, D7, G7], 0.045)
for i, m in enumerate([60, 64, 67, 72, 76]):                                                      # тизер
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- холодний початок: фонтан шумить, вода б'є в стелю
gush(0.0, RW0, 0.32)
for k in range(14): drip(0.1 + k * 0.22 + rng.random() * 0.1, 0.05, 900 + rng.random() * 900)
sting(T['polahodyv'] - 0.05)
# ---- перемотка VHS
n = int((RW1 - RW0) * SR); x = np.arange(n) / SR; dd = n / SR
ph = np.cumsum(300 + 2500 * x / dd) / SR
place((lp(rng.standard_normal(n), 3) * 0.5 + np.sign(np.sin(2 * np.pi * ph)) * 0.12) * np.minimum(1, x / 0.04) * np.minimum(1, (dd - x) / 0.03), RW0, 0.32)
place(sweep(900, 120, 0.3, 0.15), RW1 - 0.05); click(RW1 + 0.02, 0.3)
# ---- історія: кап… кап… (раз на 1.2 с, далі — 0.4 с)
t = RW1 + 1.2 * 0.85
while t < T['rozibraty'] + 0.3:
    drip(t, 0.16 if t < T['kapaie'] else 0.2, 1500 if t < T['kapaie'] else 1250)
    t += 1.2 if t < T['kapaie'] - 0.1 else 0.4
place(tone(midi(84), 0.5, 0.25, 'bell'), T['piat'] - 0.05, 0.07)
for k in range(3): squeak(T['pidkrutyv'] + 0.05 + k * 0.28, 0.13)                                 # ключ
place(add(tone(midi(62), 0.3, 0.2, 'pluck'), tone(midi(61), 0.5, 0.3, 'pluck')), T['kapaie'] + 0.1, 0.06, mus)
for k in range(4): clink(T['rozibraty'] + 0.12 + k * 0.12, 0.12)                                   # деталі на стільницю
gush(T['rozibraty'] + 0.3, T['netoi'] + 0.1, 0.05)                                                  # тонка цівка
place(add(sweep(400, 300, 0.4, 0.1), tone(midi(50), 0.6, 0.3, 'piano')), T['novoi'] + 0.1, 0.08)
# магазин ×2: двері, дзвіночок, «бзз» відмова
for k in ['mahazyn', 'mahazyn2']:
    place(add(tone(midi(88), 0.4, 0.2, 'bell'), tone(midi(84), 0.5, 0.3, 'bell')), T[k] - 0.05, 0.07)
    whoosh(T[k] + 0.15, 0.15)
for k in ['nei', 'ta2']:
    place(np.sign(np.sin(2 * np.pi * 110 * np.arange(int(0.3 * SR)) / SR)) * env(int(0.3 * SR), 0.005, 0.2) * 0.15, T[k] + 0.25, 0.25)
# відео: прискорене «бла-бла»
babble(T['video'] + 0.2, T['perekryv'] - 0.2, 0.05, 420)
place(sweep(800, 200, 0.5, 0.1), T['kytai'] + 0.1)
# вентиль: скрип, потім — «не той»: ВИБУХ води
squeak(T['perekryv'] + 0.05, 0.12)
place(add(lp(noise(0.3, 0.12), 6), tone(70, 0.4, 0.25)), T['netoi'] - 0.02, 0.45)
gush(T['netoi'], T['perekryv2'] + 0.45, 0.42)
for k in range(10): bubble(T['netoi'] + 0.15 + k * 0.1, 0.06)
squeak(T['perekryv2'] + 0.1, 0.15)
place(sweep(500, 200, 0.6, 0.08), T['pizno'])
for k in range(6): bubble(T['pizno'] + 0.1 + k * 0.13, 0.08)                                      # бульк у калюжі
# стук знизу
for k in range(3): knock(T['postukaly'] + k * 0.32, 0.4)
place(tone(midi(45), 0.8, 0.5, 'piano'), T['susid'] - 0.05, 0.08, mus)
for k in range(6): drip(T['mokryi'] + k * 0.22, 0.08, 1100)
# майстер: дзвінок, ключ, «дзинь» — готово
place(add(tone(midi(76), 0.15, 0.08), tone(midi(79), 0.15, 0.08)), T['vyklykaly'] + 0.05, 0.08)
place(add(tone(midi(76), 0.15, 0.08), tone(midi(79), 0.15, 0.08)), T['vyklykaly'] + 0.35, 0.08)
for k in range(4): squeak(T['dvi'] + 0.1 + k * 0.16, 0.08)
sting(T['hotovo'] - 0.05, 0.1)
place(add(tone(midi(96), 0.6, 0.3, 'bell'), tone(midi(91), 0.6, 0.3, 'bell')), T['teper'] + 0.15, 0.08)  # блиск
for k in range(4): drip(T['kapaie2'] + 0.2 + k * 0.4, 0.13, 1000)                                  # капає сусід
place(add(sweep(500, 900, 0.12, 0.1), sweep(900, 500, 0.12, 0.1)), T['yizhak'] - 0.1)
place(add(sweep(900, 1400, 0.1, 0.08), tone(midi(88), 0.2, 0.1)), T['pro'] + 0.1, 0.1)
n = int(DUR * SR)
place(lp(rng.standard_normal(n), 60) * 0.25, 0.0, 0.28)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
