#!/usr/bin/env python3
"""Music + SFX for «Ще 5 хвилин» (65.5 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 65.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(53)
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
# ---------- music ----------
music += pad([note(53), note(57), note(60), note(64)], DUR, 0.8, 0.6) * ramp(0, 0.5, 0, 0.35) * (T < F(419))     # dawn: drowsy pad
groove(F(150), F(419), 76, 0.45, drums=False, inst='bell')                                                       # the button's lullaby
groove(F(419), F(632), 96, 0.75, bar0=1)                                                                          # the deal / the street
def urgency(t0, t1, gain=1.0, step=0.5):
    t = t0; i = 0
    while t < t1:
        place(music, tone(note(41), 0.22, 0.005, 0.15) * 0.9, t, 0.55 * gain)
        if i % 2: place(music, tone(note(53 + (i // 8) % 2), 0.12, 0.003, 0.08) * 0.5, t, 0.35 * gain)
        place(music, hp(noise(0.03), 0.5) * env(int(0.03 * SR), 0.001, 0.02), t + step / 2, 0.25 * gain)
        t += step; i += 1
urgency(F(632), F(722), 1.3, 0.25)                                                                                # 08:40 panic
for i, m in enumerate([72, 71, 68, 67]): place(music, pluck(note(m), 0.4), F(728) + i * 0.33, 0.4)             # the question
arp(F(799), F(1470), 92, 0.85)
music += pad([note(41), note(48), note(57)], DUR, 0.6, 0.5) * ramp(F(799), F(815), 0, 0.3) * (T < F(1470))
groove(F(1470), F(1693), 88, 0.6, drums=False)                                                                    # what helps: calm
groove(F(1693), F(1828), 108, 0.85, inst='bell', bar0=2)                                                          # a good morning
music += pad([note(53), note(57), note(60)], DUR, 0.6, 0.8) * ramp(F(1828), F(1845), 0, 0.3)                     # the button's blues
for i, m in enumerate([67, 65, 64, 60]): place(music, epiano(note(m), 0.9), F(1850) + i * 0.6, 0.35)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.15
def thud(sec, g=0.6): place(sfx, S(tom(80, 0.3), lp(noise(0.1), 0.1)), sec, g)
def pop(sec, g=0.25): place(sfx, S(sweep(400, 1100, 0.12)), sec, g)
def ring(t0, t1, g=0.16):  # twin-bell alarm: a hammer hitting two bells ~22 times a second
    n = int((t1 - t0) * SR)
    if n <= 0: return
    tt = np.arange(n) / SR; am = (np.sin(2 * np.pi * 22 * tt) > 0).astype(float); am = lp(am, 0.05)
    x = (np.sin(2 * np.pi * 2350 * tt) + 0.7 * np.sin(2 * np.pi * 3180 * tt) + 0.4 * np.sin(2 * np.pi * 4420 * tt)) * am * env(n, 0.005, 0.04)
    place(sfx, x, t0, g)
def slap(sec): place(sfx, S(hp(noise(0.05), 0.3) * env(int(0.05 * SR), 0.001, 0.04) * 1.4, tom(120, 0.15)), sec, 0.6); place(sfx, S(sweep(600, 180, 0.18)), sec + 0.02, 0.22)
def step(sec, g=0.3): place(sfx, S(lp(noise(0.08), 0.25), tom(140, 0.06) * 0.4), sec, g)
ring(C('RING0'), C('PRESS1')); slap(C('PRESS1'))
place(sfx, band(noise(0.9), 0.01, 0.06) * (0.6 + 0.4 * np.sin(np.arange(int(0.9 * SR)) / SR * 2 * np.pi * 28)) * env(int(0.9 * SR), 0.05, 0.3), C('GROWL'), 0.6)  # growl
ring(C('RING2'), C('PRESS2')); slap(C('PRESS2')); ring(C('RING3'), C('PRESS3')); slap(C('PRESS3'))
place(sfx, band(noise(0.25), 0.1, 0.5) * env(int(0.25 * SR), 0.01, 0.15), C('SCROLL'), 0.35); pop(C('SCROLL') + 0.05, 0.2)    # paper unrolls
for k in range(6): place(sfx, band(noise(0.06), 0.15, 0.6) * env(int(0.06 * SR), 0.005, 0.04), F(450) + k * 0.1, 0.18)      # pen scribble
place(sfx, whoosh(0.5), C('FLYOUT'), 0.35)
place(sfx, band(noise(F(632) - F(522)), 0.01, 0.08) * 0.6, F(522), 0.35)                                       # street hum
for f in range(524, 600, 8): step(F(f), 0.32)
place(sfx, band(noise(0.4), 0.2, 0.6) * env(int(0.4 * SR), 0.01, 0.3), C('BUS') - 0.3, 0.3)                    # door hiss
n = int(1.6 * SR); place(sfx, S(sweep(70, 140, 1.6)) * 0.8 + band(noise(1.6), 0.02, 0.1) * env(n, 0.05, 0.5), C('BUS'), 0.5)  # drives off
place(sfx, S(tone(392, 0.35, 0.01, 0.1), tone(494, 0.35, 0.01, 0.1)), C('BUS') + 0.4, 0.2)                     # beep-beep
ring(C('RING840'), F(724), 0.2)
place(sfx, whoosh(0.3, True), C('LEAP') - 0.1, 0.35); thud(F(CUE['LEAP'] + 8), 0.45)
for f in range(676, 704, 5): step(F(f), 0.35)
thud(C('SLAM'), 0.9); place(sfx, S(tom(60, 0.4)), C('SLAM'), 0.5)
pop(C('QPOP'), 0.25)
place(sfx, sweep(200, 1600, 0.5) * 0.5 + band(noise(0.5), 0.05, 0.4) * env(int(0.5 * SR), 0.4, 0.05) * 0.6, F(782), 0.35)  # into the light
for f in (CUE['TITLE'], CUE['TITLE'] + 3, CUE['TITLE'] + 6): place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.002, 0.04), F(f), 0.35)
place(sfx, S(tom(60, 0.5), *[tone(note(60 + d), 0.6, 0.005, 0.4) for d in (0, 7)]), F(CUE['TITLE'] + 8), 0.4)
place(sfx, band(noise(F(1470) - F(855)), 0.004, 0.03) * 0.8, F(855), 0.3)                                        # foggy wind
for c in ('FLARE1', 'FLARE2'): place(sfx, S(sweep(300, 2400, 0.4) * 0.4, band(noise(0.6), 0.1, 0.5) * env(int(0.6 * SR), 0.3, 0.2)), C(c), 0.3)
for c in ('CHECK1', 'CHECK2'): place(sfx, S(tone(1318, 0.15), tone(1760, 0.25) * 0.8), C(c), 0.3)
pop(F(1258), 0.2); pop(F(1440), 0.2)
place(sfx, S(sweep(500, 260, 0.6)) * 0.3, F(1340), 0.2)                                                          # contented yawn
for f in range(1502, 1546, 10): step(F(f), 0.3)
place(sfx, S(tom(260, 0.08), click(0.8)), C('PUT'), 0.5)
ring(C('RING4'), C('AWAKE'), 0.14); thud(C('STAND'), 0.4)
for f in range(1640, 1666, 9): step(F(f), 0.3)
place(sfx, click(1.0), C('AWAKE'), 0.6); pop(F(CUE['AWAKE'] + 2), 0.2)
ring(C('RING5'), C('OFF'), 0.14); place(sfx, click(1.0), C('OFF'), 0.6); place(sfx, tom(300, 0.1), F(CUE['OFF'] + 8), 0.35)   # the button tumbles
place(sfx, S(*[bell(note(76 + d), 1.0) for d in (0, 4, 7)]) / 3, C('CRY'), 0.4)
place(sfx, S(sweep(500, 140, 0.9)) * 0.3, C('BTN') - 0.3, 0.2)                                                   # a deflating sigh
place(sfx, S(tom(50, 0.8), tone(note(41), 1.2, 0.005, 0.8)), F(1938), 0.4)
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
