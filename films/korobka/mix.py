#!/usr/bin/env python3
"""Music + SFX for «Порожня коробка» (56 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 56.0; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(17)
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
# ---------- music: a sneaky minor pizzicato (the eraser rules), turning to a warm major at the call («Тож герої просять тебе») ----------
def pickpat(t0, t1, bpm, chords, gain, fn=pluck):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        ch = chords[(b // 8) % len(chords)]; m = [ch[0] - 12, ch[2], ch[1], ch[2], ch[0], ch[2], ch[1], ch[2] + 12][b % 8]
        if b % 8 != 3: place(music, fn(note(m), 0.5), t, gain * (1.0 if b % 4 == 0 else 0.55))
        t += beat / 2 if fn is pluck else beat; b += 1
pickpat(0.05, C('SO') - 0.3, 116, [[57, 60, 64], [53, 57, 60], [52, 56, 59], [57, 60, 64]], 0.55)          # Am F E Am, staccato
for k in range(int((C('ERASER') - C('REJECT')) / 0.5)): place(music, tom(70, 0.4), C('REJECT') + 0.6 + k * 0.5, 0.35)   # the threat: a slow heartbeat
pickpat(C('SO'), DUR, 132, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], 0.5, epiano)        # C G Am F
place(music, S(*[bell(note(72 + d), 2.0) for d in (0, 4, 7)]) / 3, C('FILM'), 0.6)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.04                                                                       # a hall's air
def rubs(f0, f1):                                                                                        # the eraser squeaks back and forth
    for t in np.arange(F(f0), F(f1), 0.23): place(sfx, band(noise(0.18), 0.15, 0.5) * env(int(0.18 * SR), 0.02, 0.08) + tone(900 + rs.uniform(-80, 80), 0.18) * 0.25, t, 0.32)
rubs(22, 92); rubs(342, 378); rubs(1568, 1612)
place(sfx, whoosh(0.5, True), F(0), 0.5); place(sfx, whoosh(0.5), C('FILM'), 0.6); place(sfx, whoosh(0.5, True), F(1545), 0.5)
for k in ('FIFTEEN', 'REJECT', 'IKEA'): place(sfx, S(tom(90, 0.3), band(noise(0.08), 0.2, 0.6) * 0.5), C(k), 0.45)   # the stamps
place(sfx, band(noise(1.0), 0.05, 0.4) * env(int(SR), 0.2, 0.6), C('NOSEA'), 0.3)                       # the sea drains to sand
for i in range(7): place(sfx, S(tom(260, 0.12), click(1.0)), F(CUE['PEOPLE'] + 14 + i * 22 + 17), 0.35)  # wardrobe panels click in
place(sfx, S(bell(note(88), 0.8), bell(note(93), 0.8)) * 0.5, C('PCT'), 0.3)                            # +63 % ding
for k in range(36):                                                                                     # typing
    t = F(CUE['WRITE'] + 4 + k / 0.75)
    if t < C('LIKES'): place(sfx, click(0.7), t, 0.25)
for k in range(12): place(sfx, tone(1500 + k * 40, 0.05) * 0.3, C('LIKES') + k * 0.12, 0.12)            # likes pop
def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.073[m];  [2:a]volume=0.45[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=7,volume=0.6dB,alimiter=limit=0.84:level=false[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
