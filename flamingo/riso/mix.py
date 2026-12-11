"""«Фламінго» — score, foley and voice → out/mix.wav (48 kHz stereo).
Original score written here in numpy: marimba, plucked upright bass, shaker. Dry, warm, a little lo-fi.
Run with the library's Python: $LIB/.venv/bin/python mix.py"""
import os, subprocess, sys
import numpy as np
import soundfile as sf

LIB = os.environ.get('LIB', os.path.expanduser('~/lemo-opuscar'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, whoosh, thump, clack, pop, compress, limit, add  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = 10.53
CUT = [0, 2.90, 4.83, 7.07, DUR]
rng = np.random.default_rng(3)
mus = np.zeros((int(DUR * SR) + SR, 2)); fx = np.zeros_like(mus); amb = np.zeros_like(mus)
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)


# ---------------------------------------------------------------- instruments
def marimba(m, v=1.0, d=.9):
    tt = t_(d); f = mtof(m)
    x = np.sin(2 * np.pi * f * tt) * env_exp(d, .32) + .35 * np.sin(2 * np.pi * 4 * f * tt) * env_exp(d, .05) \
        + .12 * np.sin(2 * np.pi * 9.9 * f * tt) * env_exp(d, .012)
    x[:96] *= np.linspace(0, 1, 96)
    return x * v


def bass(m, v=1.0, d=.7):
    tt = t_(d); f = mtof(m)
    x = np.sin(2 * np.pi * f * tt) + .45 * np.sin(2 * np.pi * 2 * f * tt) + .2 * np.sin(2 * np.pi * 3 * f * tt)
    x = lp(x * env_exp(d, .28), 900)
    x[:120] *= np.linspace(0, 1, 120)
    return x * v


def shaker(v=1.0):
    d = .07; return hp(noise(d), 5000) * np.sin(np.pi * t_(d) / d) ** 2 * v


# ---------------------------------------------------------------- the score
BEAT = .5                                    # 120 BPM, eighth = .25 s
def bar_notes(t0, t1, chord, arp, bassline, shake=False, hi=0, vel=1.0):
    t, i = t0, 0
    while t < t1 - .01:
        add(mus, marimba(arp[i % len(arp)] + hi, .32 * vel), t, 1, -.25 + .5 * ((i * 3) % 5) / 4)
        if i % 2 == 0: add(mus, bass(bassline[(i // 2) % len(bassline)], .55 * vel), t, 1, 0)
        if shake: add(mus, shaker(.12 if i % 2 else .07), t, 1, .35)
        t += BEAT / 2; i += 1

# A — the painting: C major, marimba arpeggio and bass
bar_notes(.30, CUT[1], 'C', [60, 64, 67, 72, 67, 64], [36, 36, 43, 43])
# B — the laughter: up an octave, shaker joins, walking bass
bar_notes(CUT[1], CUT[2], 'C', [72, 76, 79, 76], [36, 40, 43, 45], shake=True)
add(mus, marimba(84, .45), 3.91, 1, .2); add(mus, marimba(88, .35), 3.91, 1, -.2)   # sting on «Фламінго!»
# C — dawn: A minor, low and sparse, then silence before the turn
bar_notes(CUT[2], 6.30, 'Am', [57, 60, 64, 60], [33, 33, 33, 33], vel=.75)
# (6.30–7.07: music out; only wind and engines)
# D — the flower field: F → G → C, everything returns, final chord rings out on «останнім»
bar_notes(CUT[3], 8.07, 'F', [65, 69, 72, 77], [41, 41, 45, 48], shake=True)
bar_notes(8.07, 9.07, 'G', [67, 71, 74, 79], [43, 43, 47, 50], shake=True)
bar_notes(9.07, 9.42, 'C', [72, 76], [36], shake=True)
for m, v in [(48, .5), (60, .4), (64, .35), (67, .35), (72, .35), (76, .3)]:
    add(mus, marimba(m, v, 1.2), 9.42, 1, -.3 + .12 * (m % 6))
add(mus, bass(36, .7, 1.1), 9.42, 1)

# ---------------------------------------------------------------- foley
def kachunk(v=1.0):                                         # the print drum: feed "shhk" + "ka-chunk"
    sh = bp(noise(.12), 1500, 6000) * np.sin(np.pi * t_(.12) / .12) * .5
    th = thump(1, 62); cl = clack(.7, .6)
    out = np.zeros(int(.4 * SR)); out[:len(sh)] += sh; out[int(.08 * SR):int(.08 * SR) + len(th)] += th[:len(out) - int(.08 * SR)]
    out[int(.09 * SR):int(.09 * SR) + len(cl)] += cl
    return norm(out) * v

add(fx, kachunk(.6), .22, 1, 0)                             # the Pink plate arrives
add(fx, kachunk(.55), 9.34, 1, 0)                           # registration snaps on «останнім»
# the roller: wet squish on every stroke (strokes follow sin(t·13), as in the picture)
for k in range(40):
    t = .35 + k * np.pi / 13
    if t > 1.7: break
    d = .2; s = bp(noise(d), 300, 1400) * np.sin(np.pi * t_(d) / d) ** 2
    add(fx, s * .22, t, 1, .3)
add(fx, whoosh(.4, .5), 2.52, 1, -.2)                       # the pink overprint swallows the frame
add(fx, thump(.7, 90) + 0, 3.88, 1, 0); add(fx, clack(1.1, .5), 3.9, 1, .1)   # «ФЛАМІНГО!» stamped
add(fx, clack(.8, .35), 8.46, 1, 0); add(fx, pop(.45), 8.6, 1, 0)             # hatch, and he pops out

# planes: a propeller drone with a doppler drop, one pass per plane
def engine(d, f0, f1):
    tt = t_(d); f = np.linspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((ph / (2 * np.pi)) % 1) - 1
    x = lp(saw, 900) * (1 + .5 * np.sin(2 * np.pi * 28 * tt)) + .4 * lp(noise(d), 500)
    return x * np.sin(np.pi * tt / d) ** 1.5
for i, (t0, pan) in enumerate([(4.55, .8), (5.0, .6), (5.45, .4)]):
    add(fx, engine(2.2, 120 - i * 6, 82 - i * 5) * .22, t0, 1, pan)
add(fx, whoosh(.6, .35), 5.6, 1, -.5)                       # first dive
add(fx, engine(2.0, 110, 80) * .12, 7.07, 1, -.4)           # far away, flying past the field

# ambience: wind at dawn, birds over the field, a quiet room tone of the press elsewhere
w = lp(brown(CUT[3] - CUT[2] + .3), 500) * .1; w *= np.minimum(1, t_(len(w) / SR) / .3)
add(amb, w, CUT[2], 1, 0)
add(amb, lp(brown(CUT[2]), 250) * .025, 0, 1, 0)
for k in range(9):
    t = 7.5 + k * .33 + rng.random() * .1; d = .09; tt = t_(d); f = 3200 + 900 * np.sin(np.pi * tt / d) + rng.random() * 400
    add(amb, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2 * .06, t, 1, -.6 + rng.random() * 1.2)

# ---------------------------------------------------------------- voice and mix
vpath = os.path.join(HERE, '..', 'voice.mp3')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vpath, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                     stdout=subprocess.PIPE, check=True).stdout
vo = np.frombuffer(raw, np.float32).astype(np.float64)
vo = compress(norm(vo, .9), thr=.3, ratio=3)
voice = np.zeros_like(mus); add(voice, vo, 0, 1, 0)

def rms(x): return np.sqrt(np.mean(x[np.abs(x).sum(1) > 1e-4] ** 2)) if np.any(np.abs(x) > 1e-4) else 1
voice *= .25 / rms(voice)
mus *= (.25 / rms(mus)) * 10 ** (-12 / 20)                  # music ~12 dB under the voice (it talks all the way through)
fx *= (.25 / rms(fx)) * 10 ** (-9 / 20)
amb *= 10 ** (-6 / 20)
mix = voice + mus + fx + amb
mix = mix[:int(DUR * SR)]
mix[-int(.4 * SR):] *= np.linspace(1, 0, int(.4 * SR))[:, None] ** .5
mix = np.stack([limit(mix[:, 0], .89), limit(mix[:, 1], .89)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('out/mix.wav', round(len(mix) / SR, 2), 's')
