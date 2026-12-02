"""Звук «Спадкоємець Барон»: музика (детективний джаз-нуар → піцикато-інтрига → тріумф кота) + ефект на кожну дію.
Час — з words.json. Голос змішує mix.sh. python3 audio.py fx.wav
"""
import json
import re
import sys
import wave

import numpy as np

SR = 48000
DUR = 54.3
N = int(SR * DUR)
rng = np.random.default_rng(41)
mix = np.zeros(N)
mus = np.zeros(N)
W = [w for w in json.load(open('words.json'))['words'] if not re.match(r'^\[.*\]$', w['text']) and w['text'] != '—']
norm = lambda s: re.sub(r'[!?,.…:«»]', '', s).lower()


def wt(text, nth=0):
    return [w['start'] for w in W if norm(w['text']) == text.lower()][nth]


T = dict(pyat=wt("п'ятдесят"), kotu=wt('коту'), notar=wt('нотаріус'), khto=wt('хто'), spadok=wt('спадок'), syn=wt('син'), nyukh=wt('нюхає'), yde=wt('йде'), het=wt('геть'),
         donka=wt('донька-блогерка'), storis=wt('сторіс'), skyd=wt('скидає'), akv=wt('акваріум'), plem=wt('племінник-юрист'), chorn=wt('чорнило'), stavyt=wt('ставить'),
         krav=wt('краватку'), to=wt('то'), tik=wt('тікають'), ydut=wt('йдуть'), pomich2=wt('помічає', 1), hazetu=wt('газету'), stryb=wt('стрибає'), kolina=wt('коліна'),
         murk=wt('муркоче'), notar3=wt('нотаріус', 2), otrym=wt('отримує'), kota=wt('кота', 1), rodychi2=wt('родичі', 1), zapovit=wt('заповіт'), pysav=wt('писав'))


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


def meow(dur=0.45, f0=520):
    n = int(dur * SR); x = np.arange(n) / SR
    f = f0 * (1 + 0.5 * np.sin(np.pi * x / dur)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * x / dur) ** 0.7 * 0.25


def purr(dur):
    n = int(dur * SR); x = np.arange(n) / SR
    return lp(rng.standard_normal(n), 40) * (0.5 + 0.5 * np.sin(2 * np.pi * 26 * x)) * np.minimum(1, x / 0.3) * np.minimum(1, (dur - x) / 0.3)


midi = lambda m: 440 * 2 ** ((m - 69) / 12)


def noir(t0, t1, bpm, gain=0.08):
    """повільний джаз-нуар: контрабас кроком + фортепіанні акорди на відбиток"""
    beat = 60 / bpm; k = 0; t = t0; walk = [38, 41, 43, 44, 45, 43, 41, 40]
    chords = [[62, 65, 69, 72], [60, 64, 67, 71], [58, 62, 65, 69], [57, 61, 64, 67]]
    while t < t1:
        place(tone(midi(walk[k % len(walk)]), 0.5, 0.25, 'pluck'), t, gain * 1.6, mus)
        if k % 2 == 1:
            for m in chords[(k // 4) % 4]:
                place(tone(midi(m), 0.35, 0.18, 'piano'), t + 0.03, gain * 0.35, mus)
        if k % 4 == 3:
            place(lp(noise(0.08, 0.02), 2) * 0.3, t + beat / 2, gain * 0.8, mus)   # щітка
        t += beat; k += 1


def pizz(t0, t1, bpm, gain=0.075):
    beat = 60 / bpm; k = 0; t = t0; seq = [62, 0, 65, 0, 69, 68, 0, 65, 64, 0, 60, 0]
    while t < t1:
        m = seq[k % len(seq)]
        if m:
            place(tone(midi(m), 0.2, 0.08, 'pluck'), t, gain, mus)
        if k % 4 == 0:
            place(tone(midi(38), 0.3, 0.12), t, gain * 1.6, mus)
        t += beat / 2; k += 1


noir(0, T['syn'] - 0.2, 92)
pizz(T['syn'] - 0.2, T['to'] - 0.1, 118)
noir(T['to'] - 0.1, T['notar3'] - 0.2, 84, gain=0.07)
for i, m in enumerate([50, 57, 62, 65, 69]):                                                        # «отримує» — урочисто
    place(tone(midi(m), 2.6, 1.0, 'piano'), T['otrym'] + i * 0.04, 0.09, mus)
noir(T['rodychi2'] - 0.1, DUR - 0.4, 80, gain=0.085)
for i, m in enumerate([50, 53, 57, 60, 63]):                                                        # фінальний «підступний» акорд
    place(tone(midi(m), 2.0, 0.8, 'piano'), DUR - 2.0 + i * 0.03, 0.08, mus)

# ---- ефекти
for i, m in enumerate([86, 90, 93]):
    place(tone(midi(m), 0.6, 0.3, 'bell'), T['pyat'] + 0.1 + i * 0.05, 0.12)                       # «п'ятдесят мільйонів» — дзень касового апарата
place(add(lp(noise(0.06, 0.02), 3), tone(1800, 0.08, 0.03)), T['pyat'] + 0.05, 0.4)
place(sweep(400, 160, 0.6, 0.25), T['kotu'] + 0.05)                                                 # «коту» — тромбон-ой
place(meow(0.4, 600), T['kotu'] + 0.5, 0.6)
place(lp(noise(0.3, 0.1), 2) * 0.3, T['notar'] + 0.4, 0.4)                                          # шелест паперу
place(tone(midi(76), 0.4, 0.2, 'bell'), T['spadok'] + 0.2, 0.08)
t = T['syn'] - 0.1
while t < T['nyukh'] - 0.3:
    place(add(lp(noise(0.05, 0.02), 8) * 0.6, tone(120, 0.05, 0.02)), t, 0.25); t += 0.3                 # капці
for k in range(3):
    place(lp(noise(0.07, 0.02), 2) * 0.4, T['nyukh'] + k * 0.18, 0.35)                                 # нюх-нюх
place(sweep(500, 240, 0.8, 0.12), T['het'] - 0.1)                                                     # сумний тромбон
place(add(lp(noise(0.03, 0.01), 2), tone(2500, 0.04, 0.01)), T['storis'] + 0.1, 0.4)                  # клац камери
place(add(sweep(900, 300, 0.25, 0.2), lp(noise(0.06, 0.02), 3)), T['skyd'] - 0.05, 0.6)               # удар лапою
place(sweep(1200, 600, 0.7, 0.12), T['skyd'] + 0.1)                                                   # телефон летить
place(add(lp(noise(0.4, 0.12), 3) * 1.2, tone(220, 0.25, 0.08)), T['akv'] + 0.05, 0.8)               # бульк
for k in range(8):
    place(tone(900 + (k % 4) * 180, 0.06, 0.03), T['akv'] + 0.3 + k * 0.09, 0.15)                      # бульбашки
place(lp(noise(0.25, 0.08), 2) * 0.3, T['plem'] + 0.2, 0.4)                                            # договір на стіл
place(add(lp(noise(0.1, 0.03), 12), tone(160, 0.1, 0.04)), T['chorn'] + 0.3, 0.4)                      # подушечка
place(add(lp(noise(0.12, 0.03), 6) * 1.2, tone(110, 0.15, 0.05)), T['stavyt'] + 0.05, 0.8)              # шльоп лапою
place(sweep(300, 700, 0.3, 0.18), T['krav'] + 0.2)
place(meow(0.35, 700), T['krav'] + 0.55, 0.5)
place(sweep(400, 650, 0.35, 0.06), T['to'])                                                            # «хм?»
for k in range(3):
    place(add(tone(midi(55), 0.25, 0.1, 'pluck'), lp(noise(0.05, 0.02), 2) * 0.2), T['tik'] + k * 0.12, 0.25)   # «ТРЕБА!» — бум-бум-бум
for i, m in enumerate([79, 83, 86]):
    place(tone(midi(m), 0.6, 0.3, 'bell'), T['ydut'] + 0.2 + i * 0.08, 0.08)
place(lp(noise(0.35, 0.15), 2) * 0.3, T['hazetu'], 0.5)                                                # газета шелестить
place(sweep(300, 1000, 0.45, 0.15), T['stryb'])                                                        # стрибок
place(add(lp(noise(0.15, 0.05), 10), tone(130, 0.15, 0.05)), T['kolina'] + 0.1, 0.5)                   # приземлення
place(purr(T['notar3'] - T['murk'] + 1.0), T['murk'], 0.7)
for k in range(6):
    place(add(tone(2800 + k * 120, 0.05, 0.02, 'bell'), lp(noise(0.03, 0.01), 2) * 0.2), T['otrym'] + 0.4 + k * 0.1, 0.12)   # монети
place(sweep(500, 200, 0.6, 0.2), T['kota'] + 0.05)                                                    # родичі: «о-о»
place(add(tone(midi(74), 0.25, 0.1, 'pluck'), tone(midi(77), 0.25, 0.1, 'pluck')), T['pysav'] + 0.15, 0.3)   # підморгування — «дінь»
place(purr(DUR - T['zapovit'] - 0.3), T['zapovit'], 0.45)

out = np.tanh((mix + mus) * 1.1) / 1.1
st = np.stack([out, out * 0.97], axis=1)
pcm = (st / max(1e-9, np.abs(st).max()) * 0.9 * 32767).astype(np.int16)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'fx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
