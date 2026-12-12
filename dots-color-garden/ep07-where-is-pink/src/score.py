# Original score for "Where Is Pink?" (C major, 96 bpm) → music/score.wav
# Instruments: CC0 samples (VSCO 2 CE, VCSL, FreePats) + modelled music box.
# Usage: LIB=~/lemo-opuscar; $LIB/.venv/bin/python score.py
import os, sys
LIB = os.path.expanduser(os.environ.get('LIB', '~/lemo-opuscar'))
sys.path.insert(0, LIB)
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add

DUR = 77.5
BEAT = .625; BAR = 4 * BEAT
S.seed(7)
E = []
def n(t, inst, p, d, v, pan=0, g=1.0): E.append((round(t, 4), inst, p, d, v, pan, g))

CH = {'C': ['C3', 'E4', 'G4', 'C5'], 'Am': ['A2', 'E4', 'A4', 'C5'], 'F': ['F2', 'F4', 'A4', 'C5'],
      'G': ['G2', 'D4', 'G4', 'B4'], 'Dm': ['D3', 'D4', 'F4', 'A4'], 'Em': ['E3', 'E4', 'G4', 'B4']}
# 2-bar melodic cells, (beat offset, pitch, beats)
MA = [(0, 'E5', 1), (1, 'G5', 1), (2, 'C6', 1.5), (3.5, 'G5', .5), (4, 'A5', 1), (5, 'G5', 1), (6, 'E5', 2)]
MB = [(0, 'F5', 1), (1, 'A5', 1), (2, 'G5', 1), (3, 'E5', 1), (4, 'D5', 1), (5, 'E5', 1), (6, 'C5', 2)]
SAD = [(0, 'E5', 2), (2, 'C5', 2), (4, 'D5', 2), (6, 'B4', 2)]

def mel(t0, cell, inst, v, oct=0, pan=0, g=1.0):
    for b, p, d in cell:
        pp = S.midi(p) + 12 * oct
        n(t0 + b * BEAT, inst, pp, d * BEAT * 1.1, v, pan, g)

def bar(t0, ch, layers):
    """One bar of accompaniment with the given layers."""
    r, *up = CH[ch]
    if 'box' in layers:  # music-box broken chord (beats 1 & 3)
        for k, p in enumerate(up[:3]):
            n(t0 + k * BEAT * .5, 'pluck:music_box', S.midi(p) + 12, 1.2, .35, -.3)
    if 'pizz' in layers:
        n(t0, 'cellos_pizz', r, 1, .6, .2)
        n(t0 + 2 * BEAT, 'cellos_pizz', S.midi(r) + 7, 1, .5, .2)
        for k in (1, 3):
            for p in up[:2]: n(t0 + k * BEAT, 'violins_pizz', p, .5, .4, -.25, .7)
    if 'uke' in layers:
        for k in range(4):
            for j, p in enumerate(up): n(t0 + k * BEAT + j * .018, 'ukulele', p, .5, .45 if k % 2 else .55, .35, .55)
    if 'shaker' in layers:
        for k in range(8): n(t0 + k * BEAT / 2, 'shaker', 'down' if k % 2 == 0 else 'up', None, .25 + .1 * (k % 2 == 0), .4, .5)
    if 'harp' in layers:
        for k, p in enumerate([r] + up): n(t0 + k * .09, 'harp', p, 2.4, .35, -.1, .6)

# ---- 0.5–8.0: intro, music box alone, sparse ----
t = .5
for ch in ['C', 'Am', 'F', 'G']:
    bar(t, ch, {'box'}); t += BAR * .75   # a little faster than the grid for the book opening
mel(.5 + BAR * .75, MA[:4], 'pluck:music_box', .5, 0, 0)
# ---- 8.5–14: "Dot lost her red": sad colour, slower ----
t = 8.5
for ch in ['Am', 'F', 'Dm', 'G']:
    bar(t, ch, {'box'}); n(t, 'pluck:music_box', CH[ch][0], 2, .35); t += BAR * .55
mel(8.5, SAD, 'pluck:music_box', .45, 0, .1)

# ---- 14–37: the search; one new instrument per red thing ----
prog = ['C', 'Am', 'F', 'G']
t = 14.0; i = 0
POP = [20.0, 26.45, 32.65]
while t < 36.4:
    L = {'box'}
    if t >= POP[0] - .5: L.add('pizz')
    if t >= POP[2] - 1.5: L.add('uke')
    bar(t, prog[i % 4], L)
    if i % 2 == 0:
        cell = MA if (i // 2) % 2 == 0 else MB
        mel(t, cell, 'pluck:music_box', .55)
        if t >= POP[1] - .5: mel(t, cell, 'celesta', .3, 0, .3, .5)   # the ice cream brings a sweet celesta
    t += BAR; i += 1
# stings: each find is announced by its new instrument
for k, p in enumerate(['C3', 'G2', 'C3', 'E3']): n(POP[0] + k * .14, 'bassoon_stac', p, .3, .6, -.2)   # pig: bouncy bassoon
for k, p in enumerate(['C4', 'E4', 'G4', 'C5']): n(POP[0] + .5 + k * .06, 'violins_pizz', p, .5, .45, -.2)
for k, p in enumerate(['E5', 'G5', 'C6', 'E6']): n(POP[1] + k * .1, 'celesta', p, 1.4, .5, .3)   # ice cream: sweet celesta
for j, p in enumerate(['C5', 'E5', 'G5', 'C6', 'E6']): n(POP[2] - .1 + j * .09, 'flute', p, .4 if j < 4 else 1.2, .45, -.1)   # flamingo: a flute flutter up
for j, p in enumerate(['C4', 'E4', 'G4', 'C5']): n(POP[2] + .1 + j * .02, 'ukulele', p, 1, .55, .35)

# ---- 36.5–48: "Can you say red?" — thin, leave room for the child ----
n(36.5, 'pluck:music_box', 'C5', 2, .4); n(36.5, 'pluck:music_box', 'G5', 2, .35)
n(39.0, 'pluck:music_box', 'A5', 2, .3)
for k, p in enumerate(['C6', 'E6', 'G6']): n(41.15 + k * .08, 'glockenspiel', p, 1.4, .5, .2)   # "Red! Great job!"
n(41.2, 'cellos_pizz', 'C3', 1, .55); n(41.2, 'ukulele', 'C5', 1, .5, .35)
t = 43.6
for ch in ['Dm', 'G']:  # "Hmm…still needs more red" — unresolved
    bar(t, ch, {'box'}); n(t, 'cellos_pizz', CH[ch][0], 1, .35, .2); t += BAR
n(46.6, 'pluck:music_box', 'B4', 1.4, .3); n(47.2, 'pluck:music_box', 'D5', 1.6, .25)
# 48.0–50.4 silence

# ---- 50.4–55.3: the crayon — a clarinet answers ----
for b, p, d in [(0, 'G4', 1), (1, 'C5', 1), (2, 'E5', 1.5), (3.5, 'D5', .5), (4, 'G5', 3)]:
    n(50.7 + b * BEAT, 'clarinet', p, d * BEAT, .45, -.1)
n(50.7, 'vibraphone', 'C4', 3, .25, .2); n(50.7, 'vibraphone', 'G4', 3, .22, .2)
for k in range(12):  # rising harp as the crayon rolls
    p = ['C', 'D', 'E', 'G', 'A'][k % 5] + str(4 + k // 5)
    n(52.4 + k * .18, 'harp', p, 1.5, .3 + k * .02, -.2 + k * .03)
n(54.6, 'triangle', 'roll', None, .3, .4)
# touch → RED!
for k, p in enumerate(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7']): n(55.3 + k * .05, 'glockenspiel', p, 2, .6, .3)
for p in CH['C']: n(55.35, 'harp', p, 3, .5, -.2)
n(55.35, 'cellos_pizz', 'C2', 1, .7)

# ---- 56–77.5: full ensemble, ends on the fold and the next-time card ----
t = 56.0; i = 0
prog2 = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G']
while t < 74.5:
    L = {'box', 'pizz', 'uke', 'shaker'}
    if t >= 70: L.discard('shaker')
    bar(t, prog2[i % 8], L)
    if i % 2 == 0:
        cell = MA if (i // 2) % 2 == 0 else MB
        mel(t, cell, 'pluck:music_box', .6)
        mel(t, cell, 'glockenspiel', .35, 1, .3, .8)
        if 58 < t < 70: mel(t, cell, 'flute', .3, 0, -.2, .5)
    t += BAR; i += 1
# final cadence: G → C on the end card
for p in CH['G']: n(74.5, 'harp', p, 1, .35, -.1)
for p in ['C3', 'G3', 'E4', 'C5']: n(75.6, 'harp', p, 2.4, .45, -.1)
n(75.6, 'cellos_pizz', 'C2', 1, .6)
for k, p in enumerate(['G5', 'C6', 'E6', 'G6', 'C7']): n(75.65 + k * .09, 'glockenspiel', p, 2, .4, .3)
n(75.6, 'pluck:music_box', 'C6', 2, .5)

E.sort(key=lambda e: e[0])
mix = S.render([e for e in E if not e[1].startswith('pluck:')], dur=DUR, master=False)
for t, inst, p, d, v, pan, g in E:
    if inst.startswith('pluck:'):
        add(mix, P.pluck(inst[6:], p, d, vel=v) * g * .9, t, 1.0, pan)
mix = S.room(mix, size=.4, mix=.16)
fo = int(1.2 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
os.makedirs('music', exist_ok=True)
sf.write('music/score.wav', mix.astype(np.float32), SR, subtype='FLOAT')
used = sorted({e[1] for e in E if not e[1].startswith('pluck:')})
open('music/credits.txt', 'w').write(S.credits(used) if isinstance(S.credits(used), str) else '\n'.join(S.credits(used)))
print('events', len(E), 'instruments', used)
