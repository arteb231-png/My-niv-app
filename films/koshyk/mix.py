#!/usr/bin/env python3
"""Music + SFX for «Кошик» (65.5 s), mixed under the narration (STYLE §9).
All sounds are synthesised here (seeded, deterministic). Cue frames come from src/timeline.js."""
import subprocess, numpy as np, wave, os
from scipy.signal import lfilter

SR = 48000; DUR = 65.5; N = int(SR * DUR); FPS = 30
rs = np.random.default_rng(47)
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
groove(0.0, F(58), 80, 0.6, drums=False)                                                                      # two years ago: soft Rhodes
music += lp(rs.standard_normal(N) * (rs.random(N) < 0.0009), 0.5) * 5 * (T < F(58))                            # vinyl crackle of a memory
groove(F(58), F(222), 96, 0.8, inst='bell', bar0=1)                                                           # the cart: light and silly
def urgency(t0, t1, gain=1.0):                                                                                # ticking pulse under the timer
    t = t0; i = 0
    while t < t1:
        place(music, tone(note(41), 0.22, 0.005, 0.15) * 0.9, t, 0.55 * gain)
        if i % 2: place(music, tone(note(53 + (i // 8) % 2), 0.12, 0.003, 0.08) * 0.5, t, 0.35 * gain)
        place(music, hp(noise(0.03), 0.5) * env(int(0.03 * SR), 0.001, 0.02), t + 0.25, 0.25 * gain)
        t += 0.5; i += 1
urgency(C('BOARD') + 0.2, F(410), 1.0); urgency(F(410), C('ZERO'), 1.15)                                       # morning → the laptop: faster heart
urgency(C('RESTART') + 0.3, F(914), 0.7)
for i, m in enumerate([72, 71, 68, 67]): place(music, pluck(note(m), 0.4), F(916) + i * 0.33, 0.4)            # the question
arp(F(960), F(1453), 100, 1.0)
music += pad([note(41), note(48), note(57)], DUR, 0.6, 0.5) * ramp(F(960), F(975), 0, 0.3) * (T < F(1453))
groove(F(1453), F(1673), 88, 0.65, drums=False)                                                                # the test: calm
groove(F(1673), F(1759), 112, 0.9, inst='bell', bar0=2)                                                        # out for a walk
music += pad([note(53), note(57), note(60)], DUR, 0.6, 0.5) * ramp(F(1759), F(1775), 0, 0.25) * (T < F(1886))
urgency(C('BLINK') + 0.3, DUR, 1.1)
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.15
def thud(sec, g=0.6): place(sfx, S(tom(80, 0.3), lp(noise(0.1), 0.1)), sec, g)
def tick(sec, g=0.25): place(sfx, S(hp(noise(0.015), 0.6) * env(int(0.015 * SR), 0.001, 0.01), tone(3200, 0.02, 0.002, 0.012)), sec, g)
def pop(sec, g=0.25): place(sfx, S(sweep(400, 1100, 0.12)), sec, g)
def buzz(sec, d=0.5, g=0.3): n = int(d * SR); tt = np.arange(n) / SR; place(sfx, np.sign(np.sin(2 * np.pi * 120 * tt)) * 0.4 * env(n, 0.005, 0.1) + band(noise(d), 0.1, 0.4) * env(n, 0.005, 0.1) * 0.5, sec, g)
def flick_sfx(f0): [place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.002, 0.04), F(f), 0.35) for f in (f0, f0 + 3, f0 + 6)]
def siren(t0, t1, g=0.18): n = int((t1 - t0) * SR); tt = np.arange(n) / SR; f = 700 + 300 * np.sin(2 * np.pi * 0.9 * tt); place(sfx, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.05, 0.2), t0, g)
place(sfx, click(1.2), C('CLICK'), 0.7); place(sfx, S(tone(1318, 0.12), tone(1760, 0.2) * 0.7), C('CLICK') + 0.08, 0.3)   # click → added
place(sfx, whoosh(0.3, True), C('DROP') - 0.1, 0.3); thud(F(CUE['DROP'] + 8), 0.6); thud(F(CUE['DROP'] + 13), 0.2)
place(sfx, lp(noise(1.2), 0.03) * env(int(1.2 * SR), 0.3, 0.6), F(86), 0.35)                                   # dust settles
place(sfx, click(1.0), C('LAMP'), 0.6)
n = int(0.45 * SR); place(sfx, band(noise(0.45), 0.05, 0.3) * env(n, 0.02, 0.1) * (0.5 + 0.5 * np.linspace(0, 1, n)), C('FLAM'), 0.5); place(sfx, S(sweep(300, 900, 0.3)), C('FLAM') + 0.15, 0.15)  # inflating squeak
flick_sfx(CUE['BOARD']); place(sfx, S(tone(1760, 0.12), tone(1760, 0.12)), C('BOARD') + 0.35, 0.3)
for f in list(range(CUE['BOARD'] + 30, CUE['ZERO'], 30)) + list(range(CUE['RESTART'] + 30, 914, 30)) + list(range(CUE['BLINK'] + 20, 1965, 30)): tick(F(f), 0.2)
place(sfx, S(whoosh(0.25, True)), C('SIGN') - 0.1, 0.25); place(sfx, S(tom(400, 0.1), tone(900, 0.3, 0.002, 0.25) * 0.5), F(CUE['SIGN'] + 7), 0.4)  # clank + wobble
place(sfx, S(sweep(200, 320, 0.3)) * 0.5, C('OPEN'), 0.2); place(sfx, S(*[tone(note(72 + d), 0.5, 0.01, 0.4) for d in (0, 4, 7)]) / 3, C('OPEN') + 0.4, 0.2)   # laptop opens, chime
for f in CUE['BEAT'] + list(range(916, 946, 10)): place(sfx, S(tom(55, 0.18), tom(60, 0.15) * 0.6), F(f), 0.55); place(sfx, tom(55, 0.15) * 0.6, F(f) + 0.12, 0.4)  # heartbeat
place(sfx, band(noise(0.6), 0.02, 0.2) * env(int(0.6 * SR), 0.1, 0.2), F(500), 0.15)                          # hovering hum
place(sfx, whoosh(0.3), C('CLOSE'), 0.35)
for f in range(585, CUE['ZERO'], 5): tick(F(f), 0.3)
place(sfx, S(tone(880, 0.7, 0.005, 0.2), tone(886, 0.7, 0.005, 0.2)), C('ZERO'), 0.3)
flick_sfx(CUE['RESTART']); place(sfx, S(tone(1760, 0.1)), C('RESTART') + 0.4, 0.3)
pop(C('SPRING') - 0.27)
place(sfx, sweep(200, 1600, 0.5) * 0.5 + band(noise(0.5), 0.05, 0.4) * env(int(0.5 * SR), 0.4, 0.05) * 0.6, F(942), 0.35)  # into the light
flick_sfx(CUE['TITLE']); place(sfx, S(tom(60, 0.5), *[tone(note(60 + d), 0.6, 0.005, 0.4) for d in (0, 7)]), F(CUE['TITLE'] + 8), 0.4)
pop(F(1018), 0.25); siren(C('ALARM'), F(1100)); siren(C('SIREN'), F(1363), 0.14)
place(sfx, whoosh(0.2, True), C('LOSS'), 0.25); place(sfx, S(tom(70, 0.5), tone(220, 0.6, 0.002, 0.5) * 0.5), F(CUE['LOSS'] + 7), 0.55); pop(C('X2'))
place(sfx, whoosh(0.2, True), F(1185), 0.2); place(sfx, S(tone(1500, 0.3, 0.002, 0.25), tom(300, 0.08)), F(1192), 0.3)
flick_sfx(1238); flick_sfx(1271)
place(sfx, S(sweep(200, 900, 0.5)), F(1305), 0.25); place(sfx, S(sweep(700, 150, 0.5)), C('LOGIC'), 0.25)
place(sfx, S(*[bell(note(72 + d), 1.0) for d in (0, 4, 7, 12)]) / 4, C('RELIEF'), 0.45)
place(sfx, S(tom(200, 0.08), click(0.8)), F(CUE['LIDSHUT'] + 10), 0.5)
place(sfx, band(noise(0.18), 0.1, 0.5) * env(int(0.18 * SR), 0.005, 0.12), C('FLIP'), 0.4); pop(F(CUE['FLIP'] + 3), 0.2)
place(sfx, whoosh(0.3), F(1580), 0.2); place(sfx, S(tone(1318, 0.15), tone(1318, 0.15)), F(1611), 0.25)
for k in range(10): place(sfx, tom(180 + rs.uniform(-20, 20), 0.12), C('CURTAIN') - 0.9 + k * 0.07, 0.25)      # drum roll
place(sfx, band(noise(0.5), 0.05, 0.3) * env(int(0.5 * SR), 0.02, 0.3), C('CURTAIN'), 0.4); thud(F(1649), 0.7)
place(sfx, S(tom(200, 0.08), click(0.8)), F(CUE['SHUT'] + 10), 0.5)
for f in range(1712, 1758, 10): place(sfx, S(lp(noise(0.08), 0.25), tom(140, 0.06) * 0.4), F(f), 0.3)        # steps
for k in range(5): place(sfx, S(sweep(2600, 3400, 0.08), sweep(3000, 2400, 0.08)), F(1715) + k * 0.37, 0.08)  # birds
place(sfx, S(sweep(400, 60, 0.6)), C('FREEZE'), 0.25)
place(sfx, lp(noise(1.2), 0.05) * env(int(1.2 * SR), 0.15, 0.8), C('EXHALE'), 0.5)                            # the goods exhale
flick_sfx(CUE['BLINK']); buzz(C('BLINK') + 0.3, 0.35, 0.3); place(sfx, S(tone(1760, 0.1), tone(1760, 0.1)), F(CUE['BLINK'] + 12), 0.3)
place(sfx, S(tom(50, 0.8), tone(note(41), 1.2, 0.005, 0.8)), F(1926), 0.5)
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
