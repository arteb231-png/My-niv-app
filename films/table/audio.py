"""Звук «Я тільки… приберу на столі»: землетрус безладу, перемотка VHS, мийка, шафа-хаос, альбоми, дриль, сусід, їжак.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 48.5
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
    zemletrus='землетрус', prybrav='прибрав', tri='три', vyrishyv='вирішив', desiat='десять', chashku='чашку', pomyty='помити',
    rakovyni='раковині', hora='гора', znachyt='значить', hubka='губка', nova='нова', shafi='шафі', shafi2=('шафі', 1), khaos='хаос',
    rozibraty='розібрати', korobka='коробка', odne='одне', albom='альбом', usi='усі', foto2=('фото', 2), tak2=('таким', 1), dlia='для',
    polytsia='полиця', dryl='дриль', dryl2=('дриль', 1), susida='сусіда', susid='сусід', rozmovamy='розмовами', desiata='десята',
    use='усе', zate='зате', chystyi='чистий', yizhak='їжак-терка', zadovol='задоволений').items()}
RW0, RW1 = T['tri'] - 0.1, T['tri'] + 0.45
C7, A7, D7, G7 = [48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]
F, Dm, Gm, C = [41, 57, 60, 65], [38, 57, 62, 65], [43, 58, 62, 67], [36, 55, 60, 64]
Fm, Db, Ab, Eb = [41, 60, 63, 68], [37, 60, 65, 68], [44, 60, 63, 67], [39, 58, 63, 67]

def click(at, g=0.25):
    place(add(lp(noise(0.02, 0.006), 2), tone(1800, 0.02, 0.008)), at, g)
def whoosh(at, g=0.25, dur=0.25):
    n = int(dur * SR); x = np.arange(n) / SR
    place(lp(rng.standard_normal(n), 6) * np.sin(np.pi * x / dur) ** 2 * 0.4, at, g)
def clink(at, g=0.1):
    place(add(tone(2600 + rng.random() * 900, 0.25, 0.12, 'bell'), tone(4100 + rng.random() * 600, 0.15, 0.06)), at, g)
def thud(at, g=0.25, f=90):
    place(add(lp(noise(0.12, 0.05), 8) * 0.8, tone(f, 0.18, 0.1)), at, g)
def flump(at, g=0.18):
    place(lp(noise(0.16, 0.08), 14), at, g)
def sting(at, g=0.09):
    for i, m in enumerate([67, 72, 76, 79]):
        place(tone(midi(m), 0.6, 0.35, 'pluck'), at + i * 0.07, g, mus)

# ---- музика
bossa(0.0, RW0, 100, [C7, A7], 0.035)
lofi(RW1, T['foto2'] - 0.1, 104, [F, Dm, Gm, C], 0.05)
for k in range(int((T['dlia'] - T['foto2']) / 0.42)):                                            # музична скринька: дитяче фото
    m = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84][k % 12]
    place(tone(midi(m), 0.9, 0.5, 'bell'), T['foto2'] + k * 0.42, 0.06, mus)
    if k % 4 == 0: place(tone(midi([48, 50, 53, 48][(k // 4) % 4]), 1.6, 1.2, 'piano'), T['foto2'] + k * 0.42, 0.05, mus)
lofi(T['dlia'] - 0.06, T['desiata'] - 0.1, 116, [Dm, Gm, C, F], 0.05)
n = int((T['zate'] - T['desiata']) * SR); x = np.arange(n) / SR; dd = n / SR
place((np.sin(2 * np.pi * midi(50) * x) + 0.7 * np.sin(2 * np.pi * midi(57) * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dd - x) / 0.2) * 0.06, T['desiata'], 1.0, mus)
bossa(T['zate'] - 0.05, DUR - 1.9, 100, [C7, A7, D7, G7], 0.04)
for i, m in enumerate([60, 64, 67, 72, 76]):                                                      # тизер
    place(tone(midi(m), 0.9, 0.5, 'bell'), DUR - 1.8 + i * 0.09, 0.08, mus)
for m in [48, 55, 64, 67]:
    place(tone(midi(m), 1.6, 1.4, 'piano'), DUR - 1.45, 0.06, mus)

# ---- холодний початок: «землетрус»
n = int(1.6 * SR); x = np.arange(n) / SR
place((lp(rng.standard_normal(n), 30) * 1.2 + np.sin(2 * np.pi * 38 * x) * 0.6) * np.minimum(1, x / 0.05) * np.exp(-x * 1.8), 0.0, 0.5)
for k in range(10):
    clink(0.03 + k * 0.11 + rng.random() * 0.05, 0.08)
thud(0.05, 0.3, 70); sting(T['prybrav'] - 0.05)
# ---- перемотка VHS: шум стрічки вгору, «вау» зупинки
n = int((RW1 - RW0) * SR); x = np.arange(n) / SR; dd = n / SR
ph = np.cumsum(300 + 2500 * x / dd) / SR
place((lp(rng.standard_normal(n), 3) * 0.5 + np.sign(np.sin(2 * np.pi * ph)) * 0.12) * np.minimum(1, x / 0.04) * np.minimum(1, (dd - x) / 0.03), RW0, 0.32)
place(sweep(900, 120, 0.3, 0.15), RW1 - 0.05); click(RW1 + 0.02, 0.3)
# ---- історія
place(tone(midi(84), 0.5, 0.25, 'bell'), T['desiat'] - 0.05, 0.07)                                # «десять хвилин» ✓
clink(T['chashku'], 0.15)
place(add(tone(midi(38), 0.9, 0.6, 'piano'), tone(midi(37), 0.9, 0.6, 'piano')), T['hora'] - 0.03, 0.12, mus)   # гора
n = int((T['hubka'] + 0.3 - T['pomyty']) * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * x)) * np.minimum(1, x / 0.2) * 0.25, T['pomyty'] + 0.9, 0.18)   # вода
for i in range(8):
    clink(12.7 + i * 0.2 + 0.42, 0.1)
for i in range(5):
    clink(13.3 + i * 0.15 + 0.42, 0.08)
place(add(sweep(1400, 2200, 0.08, 0.1), sweep(2200, 1300, 0.1, 0.08)), T['hubka'] + 0.05)         # писк губки
place(sweep(500, 200, 0.5, 0.1), T['hubka'] + 0.45)
for k in range(5):
    thud(T['shafi2'] + k * 0.11, 0.08, 120)                                                       # шафа тремтить
whoosh(T['khaos'] - 0.1, 0.5, 0.4); thud(T['khaos'], 0.4, 60)
for k in range(14):
    flump(T['khaos'] + 0.35 + k * 0.06 + rng.random() * 0.05, 0.14)
place(add(sweep(1200, 1900, 0.08, 0.08), sweep(1900, 1500, 0.06, 0.06)), T['khaos'] + 0.75)        # їжак визирнув
thud(T['korobka'] + 0.45, 0.3, 80)
for k in range(8):
    place(lp(noise(0.05, 0.02), 5) * 0.4, T['odne'] + 0.1 + k * 0.04, 0.1)                       # фото розсипались
thud(T['albom'] + 0.4, 0.18, 110)
for k in range(9):
    thud(T['usi'] + 0.4 + k * 0.12, 0.13, 100 + k * 6)
for k in range(3):
    place(add(lp(noise(0.06, 0.03), 4) * 0.6, tone(260, 0.12, 0.06, 'pluck')), T['polytsia'] + 0.4 + k * 0.15, 0.2)   # дошки
n = int(0.7 * SR); x = np.arange(n) / SR
place((np.sign(np.sin(2 * np.pi * (380 + 120 * np.sin(2 * np.pi * 3 * x)) * x)) * 0.15 + lp(rng.standard_normal(n), 2) * 0.2) * np.minimum(1, x / 0.05) * np.minimum(1, (0.7 - x) / 0.1), T['dryl2'], 0.14)   # дриль
place(add(tone(midi(76), 0.5, 0.3, 'bell'), tone(midi(72), 0.7, 0.45, 'bell')), T['susida'] - 0.1, 0.0)
place(tone(midi(79), 0.4, 0.25, 'bell'), T['susida'] - 0.05, 0.1); place(tone(midi(72), 0.7, 0.45, 'bell'), T['susida'] + 0.25, 0.1)   # дзвінок у двері
for k in range(int((T['desiata'] - 0.3 - T['susid']) / 0.13)):                                    # «бу-бу-бу» сусіда
    at = T['susid'] + 0.2 + k * 0.13
    if rng.random() < 0.75:
        place(lp(tone(150 + rng.random() * 90, 0.1, 0.05, 'pluck'), 3), at, 0.07)
for k in range(3):
    place(tone(midi(57), 1.2, 0.7, 'bell'), T['desiata'] + 0.05 + k * 0.42, 0.06)                # годинник
for i in range(10):
    clink(T['use'] + 0.35 + i * 0.05, 0.09)
thud(T['use'] + 0.5, 0.25, 75)
sting(T['zate'] - 0.05, 0.08)
place(add(sweep(500, 900, 0.12, 0.1), sweep(900, 500, 0.12, 0.1)), T['yizhak'] - 0.1)
for k in range(4):
    place(sweep(500, 1000, 0.09, 0.09), T['zadovol'] + k * 0.35)                                 # їжак підстрибує
for i, m in enumerate([84, 88, 91]):
    place(tone(midi(m), 0.4, 0.25, 'bell'), T['zadovol'] + 1.2 + i * 0.06, 0.05)
# фон кімнати
n = int(DUR * SR); x = np.arange(n) / SR
place(lp(rng.standard_normal(n), 60) * 0.25, 0.0, 0.28)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
