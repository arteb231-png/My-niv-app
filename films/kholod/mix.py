#!/usr/bin/env python3
"""Music + SFX for «Холодильник, який бреше» (65.5 s), mixed under the narration (STYLE §9).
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
# ---------- music: night lo-fi → jackpot → error stop → question → studio arpeggio → calm → lullaby → eerie music box ----------
groove(0.0, F(964), 84, 0.85)
music += lp(rs.standard_normal(N) * (rs.random(N) < 0.0009), 0.5) * 5 * (T < F(1027))                     # vinyl crackle
for k, m in enumerate([72, 76, 79, 84, 88, 91]): place(music, bell(note(m), 0.9), F(966) + k * 0.09, 0.3)   # jackpot run
groove(F(970), F(1027), 120, 0.9, inst='bell', bar0=0)
place(music, S(sweep(900, 80, 0.45)) * 0.6 + hp(noise(0.45), 0.2) * env(int(0.45 * SR), 0.005, 0.3) * 0.4, F(1027), 0.5)   # record scratch: the music stops
music += pad([note(53), note(56), note(60)], DUR, 0.4, 0.4) * ramp(F(1069), F(1075), 0, 0.3) * (T < F(1135))
for i, m in enumerate([72, 71, 68, 67]): place(music, pluck(note(m), 0.4), F(1075) + i * 0.38, 0.4)
def arp(t0, t1, bpm, gain):
    step = 60 / bpm / 4; t = t0; i = 0
    while t < t1:
        ch = CH[(i // 16) % 4]; m = ch[[0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + 12
        n = int(step * 1.6 * SR); tt = np.arange(n) / SR; saw = 2 * ((tt * note(m)) % 1) - 1
        place(music, lp(saw, 0.18) * np.exp(-tt * 9) * env(n, 0.002, 0.03), t, 0.32 * gain)
        if i % 4 == 0: place(music, tom(50, 0.35), t, 0.6 * gain)
        if i % 8 == 4: place(music, hp(noise(0.15), 0.4) * env(int(0.15 * SR), 0.002, 0.12), t, 0.3 * gain)
        t += step; i += 1
arp(F(1135), F(1634), 100, 1.0)
music += pad([note(41), note(48), note(57)], DUR, 0.6, 0.5) * ramp(F(1135), F(1150), 0, 0.3) * (T < F(1634))
groove(F(1635), F(1779), 80, 0.7, drums=False)
for k in range(8): place(music, bell(note([72, 76, 79, 76, 74, 72, 67, 72][k] + 12), 1.0), F(1729) + k * 0.2, 0.12)   # lullaby
music += pad([note(50), note(53), note(57), note(61)], DUR, 0.8, 0.5) * ramp(F(1779), F(1800), 0, 0.35)                # eerie
for k, m in enumerate([81, 77, 74, 76, 81, 80, 76, 73, 74]): place(music, bell(note(m), 1.2), F(1800) + k * 0.42, 0.14)  # music box
# ---------- SFX ----------
sfx += lp(noise(DUR), 0.01) * 0.2                                                                             # room tone
fhum = (np.sin(2 * np.pi * 50 * T) * 0.6 + np.sin(2 * np.pi * 100 * T) * 0.3 + band(noise(DUR), 0.01, 0.05) * 0.5)
sfx += fhum * (((T < F(1069)) | ((T > F(1635)) & (T < F(1729))) | (T > F(1779))) * 0.05)                      # fridge hum
from timeline_cues import CUE
def pop_open(sec): place(sfx, S(tom(260, 0.08), hp(noise(0.06), 0.4) * 0.5), sec, 0.5); place(sfx, S(sweep(420, 300, 0.5)) * 0.4, sec + 0.05, 0.15); place(sfx, click(1.2), sec + 0.25, 0.6)
def thud(sec, g=0.6): place(sfx, S(tom(80, 0.3), lp(noise(0.1), 0.1)), sec, g)
pop_open(F(CUE['OPEN'][0])); pop_open(F(CUE['REOPEN'][0])); thud(F(CUE['CLOSE'][1]))
place(sfx, lp(noise(1.1), 0.05) * env(int(1.1 * SR), 0.2, 0.7), F(81), 0.45)                                   # the bulb sighs
for f in CUE['STEPS']: place(sfx, S(lp(noise(0.09), 0.2), tom(150, 0.08) * 0.4), F(f), 0.4)
place(sfx, whoosh(0.35), F(CUE['BACK']) - 0.1, 0.35)
for f in (334, 352): place(sfx, S(sweep(400, 1100, 0.12)), F(f), 0.25)
n = int(0.5 * SR); tt = np.arange(n) / SR; place(sfx, np.sin(2 * np.pi * np.cumsum(650 + 200 * np.sin(tt * 9) - tt * 300) / SR) * env(n, 0.05, 0.2), F(356), 0.12)  # meow
for f in range(560, CUE['N11'], 3): place(sfx, click(0.8), F(f), 0.35)                                         # magnets clack
place(sfx, S(tom(300, 0.1), *[tone(note(84 + d), 0.4, 0.005, 0.3) for d in (0, 7)]), F(CUE['N11']), 0.35)
for f in range(625, 660, 4): place(sfx, click(0.7), F(f), 0.3)
for k, m in enumerate([67, 66, 65, 64]): place(sfx, tone(note(m - 12), 0.32 if k < 3 else 0.7, 0.01, 0.1), F(CUE['N0']) + k * 0.28, 0.3)  # womp-womp
for f in range(690, CUE['MSG'], 3): place(sfx, click(0.4), F(f), 0.2)                                          # typing
place(sfx, S(sweep(600, 1500, 0.15)), F(CUE['MSG']), 0.25)
for f in CUE['PHOTOS']: place(sfx, S(tone(1318, 0.09), tone(1760, 0.12) * 0.7), F(f), 0.3)
for k in range(2): place(sfx, tone(2000, 0.07), F(880) + k * 0.15, 0.2)                                      # microwave beep
place(sfx, band(noise(0.6), 0.05, 0.3) * env(int(0.6 * SR), 0.05, 0.3), F(CUE['DRAWER'][0]), 0.45); place(sfx, whoosh(0.8), F(CUE['DRAWER'][0]) + 0.3, 0.3)
for k in range(14): place(sfx, S(tone(2600 + 400 * (k % 3), 0.06), click(0.5)), F(CUE['JACKPOT']) + 0.1 + k * 0.08, 0.15)   # coins
place(sfx, S(tone(110, 0.6, 0.01, 0.1), tone(116, 0.6, 0.01, 0.1)), F(CUE['ERR']), 0.35)                       # error buzzer
sfx += band(noise(DUR), 0.05, 0.4) * ramp(F(1090), F(1134), 0, 0.45) * (T < F(1140))                           # riser into the light
place(sfx, S(*[tone(note(72 + d), 1.2, 0.3, 0.6) for d in (0, 7, 12)]) / 3, F(1128), 0.25)
for f in (1158, 1161, 1164): place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.002, 0.04), F(f), 0.4)   # neon flicker
place(sfx, S(tom(60, 0.5), *[tone(note(60 + d), 0.6, 0.005, 0.4) for d in (0, 7)]), F(CUE['TITLE']), 0.4)
for i, f in enumerate(CUE['ROW']):
    place(sfx, S(tom(240, 0.07), hp(noise(0.04), 0.4) * 0.4), F(f), 0.35)
    if i == CUE['WIN']: place(sfx, S(*[bell(note(84 + d), 0.8) for d in (0, 4, 7)]) / 3, F(f) + 0.15, 0.4)
    else: place(sfx, tone(196, 0.15, 0.005, 0.1), F(f) + 0.15, 0.15)
for f in range(1287, 1350, 6): place(sfx, tone(1200, 0.04), F(f), 0.12)
place(sfx, S(sweep(200, 1600, 0.4)), F(CUE['DOPA']), 0.35); place(sfx, S(*[tone(note(76 + d), 0.8, 0.01, 0.6) for d in (0, 4, 7)]) / 3, F(CUE['DOPA']) + 0.35, 0.2)
pop_open(F(CUE['EMPTY'])); place(sfx, S(sweep(300, 120, 0.6)), F(CUE['EMPTY']) + 0.2, 0.25)
for f in (1466, 1469, 1472): place(sfx, hp(noise(0.05), 0.4) * env(int(0.05 * SR), 0.002, 0.04), F(f), 0.4)
place(sfx, S(tom(70, 0.5), bell(note(79), 0.9)), F(CUE['MAYBE']), 0.4)
place(sfx, S(band(noise(0.3), 0.1, 0.5) * env(int(0.3 * SR), 0.01, 0.2), tom(120, 0.2)), F(CUE['LEVER']), 0.5)
for k in range(30): place(sfx, click(0.5), F(CUE['LEVER']) + 0.3 + k * 0.05, 0.18)
for f in range(1558, 1586, 9): place(sfx, whoosh(0.18), F(f), 0.15)
pop_open(F(1592))
place(sfx, S(lp(noise(0.12), 0.3), tom(200, 0.06)), F(CUE['NOTE']), 0.6)                                       # the note slapped on
for k in range(3): place(sfx, lp(noise(1.2), 0.04) * env(int(1.2 * SR), 0.5, 0.6), F(1735) + k * 1.4, 0.25)   # soft snoring
cr = int((F(CUE['CREAK'][1]) - F(CUE['CREAK'][0])) * SR); place(sfx, S(sweep(300, 220, cr / SR), sweep(610, 470, cr / SR) * 0.4) * (1 + 0.5 * np.sin(np.arange(cr) / SR * 2 * np.pi * 7)) * 0.4, F(CUE['CREAK'][0]), 0.25)
place(sfx, click(1.0), F(CUE['CREAK'][0]) + 0.6, 0.6)                                                          # the bulb clicks on by itself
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
