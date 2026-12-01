#!/usr/bin/env python3
"""Music + SFX for «Серце на горщику» (57.0 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 57.0; N = int(SR * DUR); FPS = 30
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
# ---------- music: lo-fi Rhodes groove (F major, 90 bpm) → grey Monday → synth arpeggio (explanation) → bright finale ----------
CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
def groove(t0, t1, bpm, gain=1.0, drums=True, inst='rh', bar0=0):
    beat = 60 / bpm; t = t0; b = bar0 * 4
    while t < t1:
        ch = CH[(b // 4) % 4]; k = b % 4
        if k == 0:
            place(music, S(*[epiano(note(m), beat * 3.6) for m in ch]) / 4 * (1.0 if inst == 'rh' else 0.8), t, 0.7 * gain)
            place(music, tone(note(ch[0] - 12), beat * 1.8, 0.01, 0.3) * 0.9, t, 0.8 * gain)
        if k == 2: place(music, tone(note(ch[0] - 12 + 7), beat * 0.9, 0.01, 0.2) * 0.7, t, 0.7 * gain)
        if drums:
            if k in (0, 2): place(music, tom(55, 0.3) * 0.9, t, 0.55 * gain)
            if k in (1, 3): place(music, S(hp(noise(0.12), 0.35) * env(int(0.12 * SR), 0.002, 0.1)), t, 0.35 * gain)
            place(music, shaker(0.06), t + beat / 2, 0.18 * gain)
        if inst == 'bell' and k in (0, 2): place(music, bell(note(ch[-1] + 12), 0.9), t + beat * 0.5, 0.18 * gain)
        t += beat; b += 1
def arp(t0, t1, bpm, gain):
    step = 60 / bpm / 4; t = t0; i = 0
    while t < t1:
        ch = CH[(i // 16) % 4]; m = ch[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + 12
        n = int(step * 1.6 * SR); tt = np.arange(n) / SR; saw = 2 * ((tt * note(m)) % 1) - 1
        place(music, lp(saw, 0.18) * np.exp(-tt * 9) * env(n, 0.002, 0.03), t, 0.32 * gain)
        if i % 4 == 0: place(music, tom(50, 0.35), t, 0.6 * gain)
        if i % 8 == 4: place(music, hp(noise(0.15), 0.4) * env(int(0.15 * SR), 0.002, 0.12), t, 0.3 * gain)
        t += step; i += 1
from timeline_cues import CUE
C = lambda k: F(CUE[k])
# ---------- music: curious pluck (bathroom) → heartbeat groove (inside) → hush (the hinge) → slowing beat (Valsalva) → warm morning ----------
def plucks(t0, t1, bpm, notes, gain):
    t = t0; i = 0; st = 60 / bpm / 2
    while t < t1: place(music, pluck(note(notes[i % len(notes)]), 0.45), t, gain); t += st; i += 1
plucks(0.2, F(314), 104, [72, 76, 79, 76, 74, 77, 81, 77], 0.32)
music += pad([note(60), note(64), note(67)], DUR, 0.6, 0.5) * ramp(0, 0.6, 0, 0.22) * (T < F(314))
groove(F(314), F(900), 100, 0.6, drums=False, inst='bell', bar0=0)                                    # inside: tempo = 100 bpm, the heart rate
arp(F(330), F(900), 100, 0.45)
music += pad([note(57), note(60), note(64)], DUR, 0.4, 0.4) * ramp(F(900), F(915), 0, 0.25) * (T < F(1041))   # the hinge: hush
for i in range(8): place(music, tom(70 + i * 6, 0.18), F(930) + i * 0.13, 0.12 + i * 0.03)              # strain drum-roll
groove(F(1041), F(1323), 84, 0.5, drums=False, inst='bell', bar0=1)
music += pad([note(53), note(57), note(60), note(64)], DUR, 0.5, 0.6) * ramp(F(1041), F(1060), 0, 0.22) * (T < F(1323))
plucks(F(1323), F(1421), 120, [79, 83, 86, 83], 0.28)
groove(F(1421), DUR, 96, 0.7, inst='bell', bar0=2)                                                    # a good morning
place(music, S(*[bell(note(72 + d), 1.6) for d in (0, 4, 7, 12)]) / 4, F(1640), 0.5)                  # the wave
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.12
def pop(sec, g=0.25): place(sfx, S(sweep(400, 1100, 0.12)), sec, g)
def lubdub(sec, g=0.5): place(sfx, S(tom(48, 0.22), lp(noise(0.05), 0.08) * 0.3), sec, g); place(sfx, tom(56, 0.16), sec + 0.16, g * 0.7)
def beep(sec, g=0.12): place(sfx, tone(1480, 0.07, 0.002, 0.03), sec, g)
place(sfx, S(tom(200, 0.12), hp(noise(0.06), 0.4) * env(int(0.06 * SR), 0.002, 0.05)), F(4), 0.3)          # plastic potty creak
place(sfx, band(noise(0.9), 0.01, 0.05) * env(int(0.9 * SR), 0.1, 0.3), C('STRAIN'), 0.35)                  # straining «nnngh»
place(sfx, whoosh(0.25), C('GRAB') - 0.1, 0.3); pop(C('ASK') - 0.05, 0.15)
place(sfx, S(sweep(300, 1800, 0.35) * 0.4, band(noise(0.4), 0.1, 0.5) * env(int(0.4 * SR), 0.3, 0.05)), F(306), 0.35)   # into the body (light flash)
t = F(314)
while t < F(900): lubdub(t, 0.42); t += 0.6                                                              # 100 bpm
t = F(385)
while t < F(456): beep(t); t += 0.6
for k in range(4): place(sfx, bell(note(84 + k * 2), 0.5), C('N24') + k * 0.09, 0.12)                   # xylophone ribs
place(sfx, S(sweep(180, 520, 0.25), sweep(520, 200, 0.3)), C('DIA'), 0.35); place(sfx, S(sweep(160, 480, 0.25), sweep(480, 190, 0.3)), C('DIA') + 0.6, 0.25)   # boing
place(sfx, S(band(noise(0.6), 0.05, 0.2) * env(int(0.6 * SR), 0.2, 0.3)), C('ROPES'), 0.3)               # rope creak
for k in range(7): place(sfx, S(sweep(300 + k * 40, 900 + k * 60, 0.08)), C('GUT') + k * 0.22, 0.12)    # gurgle bubbles
place(sfx, S(tom(90, 0.2), lp(noise(0.12), 0.1)), C('NODOOR'), 0.35)                                     # knock on the boarded hatch
pop(C('QM'), 0.25)
place(sfx, band(noise(0.7), 0.05, 0.4) * env(int(0.7 * SR), 0.5, 0.1), C('PUFF') - 0.6, 0.35)            # deep inhale
place(sfx, band(noise(1.3), 0.03, 0.25) * env(int(1.3 * SR), 1.0, 0.2), C('LUNGS'), 0.35)                 # lungs inflate
place(sfx, S(sweep(900, 600, 0.25)) * 0.5, C('SQUEEZE'), 0.25)                                         # squeak of the hug
place(sfx, S(tone(120, 1.2, 0.01, 0.3)) * 0.5 + band(noise(1.2), 0.2, 0.6) * 0.15, C('NAME'), 0.25)      # neon buzz
t = F(1041); bpm = 100
while t < F(1323):
    lubdub(t, 0.4); beep(t, 0.1); f = t * FPS; bpm = 100 if f < CUE['SLOW'] else max(70, 100 - (f - CUE['SLOW']) * 1.5); t += 60 / bpm
place(sfx, S(*[bell(note(79 + d), 1.0) for d in (0, 4, 7)]) / 3, C('HUG'), 0.3)
place(sfx, S(tone(2400, 0.4, 0.001, 0.35) * 0.5, tone(3100, 0.3, 0.001, 0.25) * 0.3), C('WATER'), 0.25)     # glass clink
place(sfx, hp(noise(0.12), 0.25) * env(int(0.12 * SR), 0.002, 0.1), C('APPLE') + 0.2, 0.35)              # apple crunch
for k in range(6): place(sfx, S(sweep(2400 + k * 90, 3600, 0.09), sweep(3600, 2600, 0.08)), F(1430) + k * 0.7, 0.08)   # morning birds
t = F(1576)
while t < DUR - 0.3: lubdub(t, 0.3); t += 60 / 72
place(sfx, whoosh(0.3), C('WAVE') - 0.1, 0.25)
def write(name, x):
    x = np.clip(x, -1, 1); d = (x * 32767).astype(np.int16)
    with wave.open(name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
write('audio/music.wav', music / (np.abs(music).max() + 1e-9) * 0.8)
write('audio/sfx.wav', sfx / (np.abs(sfx).max() + 1e-9) * 0.9)
fc = ('[0:a]aresample=48000,acompressor=threshold=-20dB:ratio=3.5:attack=5:release=80:makeup=4dB[v];'
      '[1:a]volume=0.22[m];[2:a]volume=0.5[s];'
      f'[v][m][s]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={DUR},'
      'loudnorm=I=-14:TP=-1.5:LRA=7,volume=0.6dB[out]')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/voice.wav', '-i', 'audio/music.wav', '-i', 'audio/sfx.wav',
                '-filter_complex', fc, '-map', '[out]', '-ar', '48000', '-ac', '2', '-t', str(DUR), 'audio/mix_tmp.wav'], check=True)
os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
print('ok')
