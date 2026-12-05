#!/usr/bin/env python3
"""Music + SFX for «Зірочка» (56 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 56.0; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(18)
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
# ---------- music: a music-box waltz (bells over a soft e-piano), F major; it swells at the wish, hushes for the note ----------
def box(t0, t1, bpm, chords, gain):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        ch = chords[(b // 3) % len(chords)]
        place(music, epiano(note(ch[0] - 12), 0.9) if b % 3 == 0 else epiano(note(ch[1 + (b % 3) % 2]), 0.5), t, gain * (1.0 if b % 3 == 0 else 0.45))
        mel = [ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[2] + 14][b % 6]
        if b % 3 != 1: place(music, bell(note(mel), 0.9), t, gain * 0.35)
        t += beat; b += 1
box(0.05, C('SAID'), 108, [[65, 69, 72], [62, 65, 69], [70, 74, 77], [60, 64, 67]], 0.45)          # F Dm Bb C
box(C('SAID'), C('VANISH') + 0.5, 108, [[65, 69, 72], [70, 74, 77], [62, 65, 69], [60, 64, 67]], 0.6)
box(C('MORNING') + 0.3, DUR, 100, [[65, 69, 72], [62, 65, 69], [70, 74, 77], [60, 64, 67]], 0.4)
place(music, pad([note(65), note(69), note(72)], 4.0, 1.5, 1.5), C('FLASH') - 0.5, 0.5)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.03                                                                       # room air
def jingle(t, g=0.3):
    for k, m in enumerate([84, 88, 91, 96]): place(sfx, bell(note(m), 0.8), t + k * 0.06, g)
jingle(C('DZEN') + 0.05, 0.35); jingle(C('STAR') + 0.1, 0.3); jingle(C('SPOKE'), 0.2)
for k in range(5): place(sfx, band(noise(0.12), 0.1, 0.5) * env(int(0.12 * SR), 0.02, 0.08), F(CUE['UNTIE'] + 6 + k * 5), 0.25)   # the ribbon rustles
place(sfx, whoosh(0.5), F(CUE['INSIDE'] - 6), 0.3)                                                      # the lid
for k, key in enumerate(['DOLL', 'GIFTS', 'CANDY']): place(sfx, S(tone(900 + 200 * k, 0.08), tone(1350 + 300 * k, 0.08)) * 0.5, C(key) + 0.2, 0.25)   # daydream pops
place(sfx, whoosh(0.4, True), C('SAID') + 0.1, 0.25)
place(sfx, sweep(400, 1800, 1.4) * 0.3, C('FLASH'), 0.25)                                                # the flare
for k in range(10): place(sfx, bell(note(96 - k), 0.4), C('VANISH') + k * 0.05, 0.12)                    # twinkle away
place(sfx, band(noise(0.5), 0.05, 0.3) * env(int(0.5 * SR), 0.05, 0.3), C('PILLOW') + 0.2, 0.3)         # the pillow
place(sfx, band(noise(0.3), 0.2, 0.6) * env(int(0.3 * SR), 0.02, 0.2), C('NOTE') + 0.1, 0.25)            # paper
jingle(C('THANKS') + 0.1, 0.25)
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
