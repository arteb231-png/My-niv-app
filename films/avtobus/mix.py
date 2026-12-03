#!/usr/bin/env python3
"""Music + SFX for «Люся і Василь» (64.5 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 64.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(54)
T = np.arange(N) / SR
f2s = lambda f: f / FPS
def at(sec): return int(sec * SR)
def place(buf, snd, sec, gain=1.0):
    i = at(sec)
    if i < 0: snd = snd[-i:]; i = 0
    j = min(N, i + len(snd))
    if i < N: buf[i:j] += snd[:j - i] * gain
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def lp(x, k): return lfilter([k], [1, k - 1], x)
def hp(x, k): return x - lp(x, k)
def noise(sec): return rs.standard_normal(int(sec * SR))
def tone(f, sec, a=0.003, r=0.03):
    n = int(sec * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * env(n, a, r)
def sweep(f0, f1, sec):
    n = int(sec * SR); f = np.linspace(f0, f1, n); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.05)
def whoosh(sec=0.45, rev=False):
    n = int(sec * SR); k = np.linspace(0.02, 0.25, n) ** 1.2; x = noise(sec); y = np.zeros(n); acc = 0.0
    for i in range(n): acc += k[i] * (x[i] - acc); y[i] = acc
    y = y * np.sin(np.linspace(0, np.pi, n)) ** 2 * 3
    return y[::-1] if rev else y
def pluck(freq, sec=0.5):
    n = int(sec * SR); p = max(2, int(SR / freq)); buf = rs.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n): out[i] = buf[i % p]; buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.996
    return out * env(n, 0.002, 0.15)
def tom(f=110, sec=0.35):
    n = int(sec * SR); t = np.arange(n) / SR; fr = f * (1 + 0.6 * np.exp(-t * 30))
    return (np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 9) + lp(noise(sec), 0.2) * np.exp(-t * 40) * 0.3)
def shaker(sec=0.08): return hp(noise(sec), 0.3) * env(int(sec * SR), 0.01, 0.06)
def pad(freqs, sec, a=0.5, r=0.8):
    n = int(sec * SR); tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.3) for f in freqs)
    return x / len(freqs) * env(n, a, r)
note = lambda m: 440 * 2 ** ((m - 69) / 12)
F = lambda fr: fr / FPS
def S(*xs):
    n = max(len(x) for x in xs); return sum(np.pad(x, (0, n - len(x))) for x in xs)
music = np.zeros(N); sfx = np.zeros(N)
def ramp(sec0, sec1, a0, a1):
    e = np.zeros(N); i0, i1 = at(sec0), min(N, at(sec1)); e[i0:i1] = np.linspace(a0, a1, i1 - i0); return e
def band(x, lo, hi): return lp(hp(x, lo), hi)
def bell(f, sec=1.2): n = int(sec * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6) + 0.25 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 12)) * np.exp(-t * 3) * env(n, 0.002, 0.05)
def epiano(f, sec=0.7): n = int(sec * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t + 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 5))) * np.exp(-t * 3.2) * env(n, 0.004, 0.08)
def click(g=1.0): return S(hp(noise(0.012), 0.55) * env(int(0.012 * SR), 0.001, 0.008) * 1.2, tom(900, 0.03) * 0.3) * g

from timeline_cues import CUE
C = lambda k: F(CUE[k])
# ---------- music: a 1960s village waltz on a synthetic accordion (3/4), hush at the hinge, pizzicato «мабуть, так», warm finale ----------
def accordion(m, sec, gain=1.0):
    n = int(sec * SR); tt = np.arange(n) / SR; f = note(m) * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * tt))
    ph = np.cumsum(f) / SR; x = (2 * (ph % 1) - 1) + 0.6 * (2 * ((ph * 1.003) % 1) - 1)   # two slightly detuned reeds
    return lp(x, 0.12) * env(n, 0.03, 0.08) * gain
WCH = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55], [53, 57, 60], [48, 52, 55], [55, 59, 62], [48, 52, 55]]  # C F G C F C G C
MEL = [76, 74, 72, 74, 76, 76, 77, 79, 77, 76, 74, 72, 79, 77, 76, 74, 72, 71, 72, 74, 76, 74, 72, 72]
def waltz(t0, t1, bpm, gain=1.0, melody=True):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        ch = WCH[(b // 3) % len(WCH)]; k = b % 3
        if k == 0: place(music, accordion(ch[0] - 12, beat * 0.9, 0.9), t, 0.5 * gain)
        else: place(music, S(*[accordion(m, beat * 0.6, 0.5) for m in ch]) / 3, t, 0.45 * gain)
        if melody: place(music, accordion(MEL[b % len(MEL)], beat * 0.95, 0.8), t, 0.32 * gain)
        t += beat; b += 1
def plucks(t0, t1, bpm, notes, gain):
    t = t0; i = 0; st = 60 / bpm / 2
    while t < t1: place(music, pluck(note(notes[i % len(notes)]), 0.45), t, gain); t += st; i += 1
waltz(0.1, F(1008), 150, 0.75)                                                       # the bus, the passport, the braid
music += pad([note(57), note(60), note(64)], DUR, 0.5, 0.4) * ramp(F(1008), F(1020), 0, 0.22) * (T < F(1213))   # the hinge: hush
for i in range(6): place(music, pluck(note(84 + (i % 2) * 3), 0.3), F(1109) + i * 0.32, 0.12)   # «ну, як саме…» — music-box
plucks(F(1213), F(1676), 132, [72, 76, 79, 76, 74, 77, 79, 77], 0.3)                  # the imagined scene: playful pizzicato
music += pad([note(48), note(52), note(55)], DUR, 0.5, 0.5) * ramp(F(1434), F(1450), 0, 0.15) * (T < F(1676))
waltz(F(1676), DUR, 120, 0.6)                                                         # the stop, the stamp, the old couple — slower
place(music, S(*[bell(note(72 + d), 2.4) for d in (0, 4, 7, 12)]) / 4, C('BRAIDEND'), 0.45)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.1
def pop(sec, g=0.25): place(sfx, S(sweep(400, 1100, 0.12)), sec, g)
def rustle(sec, g=0.3): place(sfx, band(noise(0.25), 0.15, 0.6) * env(int(0.25 * SR), 0.02, 0.15), sec, g)
def clank(sec, g=0.3): place(sfx, S(tone(1250, 0.4, 0.001, 0.35) * 0.5, tone(1870, 0.3, 0.001, 0.25) * 0.35, tone(2650, 0.2, 0.001, 0.15) * 0.25), sec, g)
def cluck(sec, g=0.25):
    for k in range(3): place(sfx, S(sweep(700, 420, 0.07) * 0.8, band(noise(0.07), 0.2, 0.5) * 0.2), sec + k * 0.13, g)
# engine: inside a low rumble, outside louder with road noise (no engine at the house)
eng = (np.sin(2 * np.pi * 42 * T + 2 * np.sin(2 * np.pi * 0.7 * T)) * 0.5 + lp(noise(DUR), 0.004) * 6) * 0.25
inside = ((T < F(278)) | ((T >= F(424)) & (T < F(1213))) | ((T >= F(1266)) & (T < F(1676)))).astype(float)
outside = (((T >= F(278)) & (T < F(424))) | ((T >= F(1213)) & (T < F(1266)))).astype(float)
sfx += eng * (0.5 * inside + 1.0 * outside) + band(noise(DUR), 0.02, 0.1) * 0.25 * outside
for t in np.arange(0.3, F(1213), 1.7): place(sfx, S(tom(140, 0.08) * 0.3, hp(noise(0.04), 0.5) * 0.2), t + 0.3 * np.sin(t), 0.1)   # rattles
rustle(C('PASSPORT') - 0.2, 0.25); rustle(C('SEE') + 0.1, 0.35)                     # the cover opens
for k in range(3): clank(C('CANS') + k * 0.18, 0.18)
place(sfx, S(tom(300, 0.1) * 0.4, band(noise(0.2), 0.1, 0.4) * 0.2), C('BASKET'), 0.2)   # wicker creak
cluck(C('HEN') + 0.1, 0.3); place(sfx, band(noise(0.3), 0.2, 0.6) * env(int(0.3 * SR), 0.01, 0.2), F(518), 0.2)   # wing flap
place(sfx, S(sweep(2200, 900, 0.5) * 0.25, hp(noise(0.5), 0.5) * 0.15), C('WAIST') - 0.1, 0.3)   # tape zips out
place(sfx, S(bell(note(88), 0.8)), C('METRE'), 0.25); pop(C('CM'), 0.15); place(sfx, S(bell(note(91), 0.8)), C('EIGHT'), 0.25)
for k in range(8): place(sfx, click(0.6), F(930) + k * 0.2, 0.35)                                # the clock races 8 minutes
place(sfx, S(*[pluck(note(72 + d), 0.6) for d in (0, 4, 7, 12, 16)]) / 3, C('LOVE') - 0.1, 0.35)  # harp: in love
pop(F(CUE['VILLAGE'] + 14), 0.25)
place(sfx, S(tom(55, 0.5), lp(noise(0.3), 0.1) * 0.6), C('HOLE'), 0.7)                            # BUMP
for k in range(5): clank(C('HOLE') + 0.1 + k * 0.07, 0.1)
place(sfx, whoosh(0.5), C('FALL') - 0.25, 0.35); place(sfx, S(tom(160, 0.12)) * 0.6, C('FEET'), 0.35)   # flies, lands
rustle(C('PICK'), 0.3); rustle(C('READ') - 0.2, 0.3)
place(sfx, S(sweep(500, 900, 0.3)) * 0.2, C('RED'), 0.25)                                       # blush «whee»
place(sfx, band(noise(0.8), 0.3, 0.8) * env(int(0.8 * SR), 0.05, 0.5), F(1676), 0.3)               # air brakes hiss
place(sfx, S(tom(110, 0.15)), F(1690), 0.3); place(sfx, eng[:int(2 * SR)] * env(int(2 * SR), 0.5, 1.0), F(1700), 1.2)   # door, the bus leaves
for k in range(5): place(sfx, S(sweep(2400 + k * 90, 3600, 0.09), sweep(3600, 2600, 0.08)), F(1690) + k * 0.6, 0.07)   # birds at the stop
place(sfx, S(tom(70, 0.45), lp(noise(0.15), 0.12) * 0.8), C('STAMP'), 0.8)                        # THUNK
t = F(1735)
while t < DUR - 0.2: place(sfx, click(0.5), t, 0.12); t += 1.0                                    # the house clock
def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.073[m];  [2:a]volume=0.45[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=7,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
