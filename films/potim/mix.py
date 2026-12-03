#!/usr/bin/env python3
"""Music + SFX for «Таблетка правди» (60.6 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 60.6; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(14)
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
# ---------- music: a tense TV-news theme (pulsing synth bass + ticking), drops to silence at «Ну,», a light pizzicato for the reveal, a warm major ending ----------
def synth(m, sec, gain=1.0):
    n = int(sec * SR); tt = np.arange(n) / SR; f = note(m); x = np.sign(np.sin(2 * np.pi * f * tt)) * 0.5 + np.sin(2 * np.pi * f * 2 * tt) * 0.3
    return lp(x, 0.06) * env(n, 0.01, 0.12) * gain
def news(t0, t1, bpm, roots, gain):
    beat = 60 / bpm; t = t0; b = 0
    while t < t1:
        r = roots[(b // 8) % len(roots)]; place(music, synth(r - 12, beat * 0.45, 0.9), t, 0.45 * gain)
        if b % 2: place(music, S(tone(1800, 0.03, 0.001, 0.02)) * 0.4, t, 0.25 * gain)     # the ticking
        if b % 8 == 0: place(music, S(*[synth(r + d, beat * 3.6, 0.5) for d in (0, 3, 7)]) / 3, t, 0.3 * gain)
        t += beat; b += 1
news(0.0, F(650), 120, [50, 46, 48, 45], 0.8)                          # live, the pill, the questions
news(F(650), F(884), 132, [45, 41, 43, 40], 0.75)                      # the rating falls, champagne
music += pad([note(45), note(48), note(52)], DUR, 0.8, 0.6) * ramp(F(884), F(910), 0, 0.22) * (T < F(1057))   # the debate: a quiet drone
news(F(1057), F(1177), 128, [50, 55, 57, 50], 0.8)                    # 51 %
for i in range(5): place(music, pluck(note([72, 76, 79, 76, 72][i]), 0.4), F(1260) + i * 0.3, 0.2)   # «ну, ніяк» — the reveal
music += pad([note(60), note(64), note(67)], DUR, 0.6, 0.8) * ramp(F(1399), F(1430), 0, 0.18)       # placebo → the end: warm major
place(music, S(*[bell(note(72 + d), 2.4) for d in (0, 4, 7, 12)]) / 4, C('MINTS'), 0.45)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.06
studioRoom = ((T < F(650)) | ((T >= F(1177)) & (T < F(1248))) | ((T >= F(1399)) & (T < F(1541)))).astype(float)
sfx += band(noise(DUR), 0.01, 0.06) * 0.25 * studioRoom                                              # studio air / murmur
def gasp(sec, g=0.4): place(sfx, band(noise(0.7), 0.1, 0.5) * env(int(0.7 * SR), 0.03, 0.4), sec, g)
gasp(C('LIE') / 1 + 0.35, 0.45); gasp(C('PAY') + 0.6, 0.5)
place(sfx, S(tone(1400, 0.08), tone(2100, 0.06)) * 0.6, C('PILL') - 0.1, 0.3)                      # the pill drops: plink
place(sfx, band(noise(0.3), 0.2, 0.6) * env(int(0.3 * SR), 0.01, 0.2), C('PILL') + 0.05, 0.3)     # into the tea
for k in range(8): place(sfx, S(tone(2200, 0.02, 0.001, 0.015)) * 0.5, C('H24') + k * 0.25, 0.15)  # the clock
place(sfx, S(sweep(900, 300, 0.6)) * 0.3, C('R12'), 0.3); place(sfx, S(sweep(700, 200, 0.6)) * 0.3, C('R7'), 0.3); place(sfx, S(sweep(500, 120, 0.8)) * 0.35, C('R3'), 0.35)   # the rating falls
place(sfx, S(tom(400, 0.06), hp(noise(0.05), 0.4)), C('CHAMP') + 0.2, 0.7)                         # POP
place(sfx, band(noise(1.2), 0.3, 0.8) * env(int(1.2 * SR), 0.01, 0.8), C('CHAMP') + 0.25, 0.25)  # fizz
for k in range(14): place(sfx, band(noise(0.08), 0.2, 0.6) * env(int(0.08 * SR), 0.005, 0.06), C('WIN') - 1.2 + k * 0.11 + 0.05 * np.sin(k), 0.3)   # applause
sfx += band(noise(DUR), 0.05, 0.4) * ramp(F(1092), F(1110), 0, 0.35) * (T < F(1177))               # the hall cheers
place(sfx, S(sweep(400, 900, 0.25)) * 0.3, C('MINT'), 0.35)                                       # «м'ятна» — ting
place(sfx, S(tom(300, 0.06), tone(900, 0.05)), C('BRAIN') + 0.1, 0.5)                             # the switch: CLICK
place(sfx, band(noise(0.3), 0.1, 0.4) * env(int(0.3 * SR), 0.01, 0.2), C('PEOPLE') + 0.3, 0.3)    # a ballot drops
place(sfx, band(noise(0.25), 0.2, 0.7) * env(int(0.25 * SR), 0.01, 0.2), C('POCKET'), 0.3)        # wrapper rustle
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
