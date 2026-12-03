#!/usr/bin/env python3
"""Music + SFX for «Потім» (56.7 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 56.7; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(15)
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
# ---------- music: a slow nostalgic waltz-like guitar picking (minor), silence at «Ну,», a warm major after the first chord ----------
def pickpat(t0, t1, bpm, chords, gain):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        ch = chords[(b // 6) % len(chords)]; m = [ch[0] - 12, ch[1], ch[2], ch[1] + 12, ch[2], ch[1]][b % 6]
        place(music, pluck(note(m), 0.9), t, gain * (1.0 if b % 6 == 0 else 0.6)); t += beat; b += 1
pickpat(0.1, F(1002), 150, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [52, 56, 59]], 0.5)          # Am F C E — the years
music += pad([note(57), note(60), note(64)], DUR, 0.8, 0.6) * ramp(F(1063), F(1090), 0, 0.15) * (T < F(1300))   # the mechanism: a quiet pad
pickpat(F(1300), DUR, 132, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], 0.5)          # C G Am F — the morning, the grandson
place(music, S(*[bell(note(72 + d), 2.6) for d in (0, 4, 7, 12)]) / 4, C('NOW'), 0.45)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.06
def creak(sec, g=0.2): place(sfx, S(sweep(220, 140, 0.45) * 0.6, band(noise(0.45), 0.05, 0.2) * 0.3) * env(int(0.45 * SR), 0.05, 0.2), sec, g)
def whisper(sec, dur=1.4, g=0.3): place(sfx, band(noise(dur), 0.15, 0.6) * env(int(dur * SR), 0.2, 0.6) * (0.6 + 0.4 * np.sin(np.arange(int(dur * SR)) / SR * 2 * np.pi * 3)), sec, g)
place(sfx, S(tom(90, 0.3), band(noise(0.2), 0.05, 0.3) * 0.4), C('GUITAR') / 1 + 0.6, 0.35)          # the guitar lands in the box (a soft strum)
for k in range(5): place(sfx, pluck(note(52 + k * 5), 0.6), C('GUITAR') + 0.65 + k * 0.03, 0.12)
creak(C('SEE') + 0.2); creak(C('PENSION') + 0.3, 0.3)
for k in range(3): place(sfx, band(noise(0.25), 0.2, 0.6) * env(int(0.25 * SR), 0.01, 0.15), C('TICKET') + k * 0.0, 0.0)
place(sfx, band(noise(0.3), 0.2, 0.6) * env(int(0.3 * SR), 0.01, 0.2), C('TICKET'), 0.2); place(sfx, band(noise(0.3), 0.2, 0.6) * env(int(0.3 * SR), 0.01, 0.2), C('LETTER'), 0.2)   # paper
whisper(C('WHISPER') - 0.2, 1.8, 0.35); whisper(C('SO') + 0.3, 1.5, 0.3)
place(sfx, band(noise(0.6), 0.1, 0.4) * env(int(0.6 * SR), 0.05, 0.4), C('RUSTLE') + 0.3, 0.25)
for k in range(10): place(sfx, band(noise(0.06), 0.3, 0.7) * env(int(0.06 * SR), 0.005, 0.04), F(605) + k * 0.11, 0.12)   # calendar pages
place(sfx, S(tone(1200, 0.4, 0.001, 0.3)) * 0.5, C('MARRY') + 0.2, 0.15)                              # a distant wedding bell
for k in range(6): place(sfx, pluck(note([52, 57, 60, 63, 59, 54][k]), 0.8), C('CHORD') + 0.3 + k * 0.02, 0.25)   # the false chord
for k in range(6): place(sfx, S(tom(260 + k * 20, 0.06)) * 0.4, C('LAUGH') + k * 0.16, 0.15)          # laughter beats
place(sfx, S(tone(900, 0.2)) * 0.4, C('NOW') - 0.6, 0.2)                                              # a marker squeak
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
