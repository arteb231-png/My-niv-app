# Subtitles (ASS, 1-2 words) + synthesized music bed and SFX for the Zemmelweis film.
# usage: python3 sound_post.py <outdir>   -> outdir/subs.ass, outdir/bed_sfx.wav
import json, sys, os, re, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
SR = 48000; DUR = 1912 / 30
words = json.load(open(os.path.join(HERE, 'words.json')))['words']

# ---------- subtitles ----------
def clean(w): return re.sub(r'[.,:!?«»—]', '', w)
chunks = []; cur = []
for i, (w, t0, t1) in enumerate(words):
    cur.append((w, t0, t1))
    c = clean(w); end_punct = bool(re.search(r'[.,:!?»—]$', w))
    short = len(c) <= 3
    if end_punct or (len(cur) == 2) or (not short and len(cur) == 1 and i + 1 < len(words) and len(clean(words[i + 1][0])) > 3 and len(c) > 6):
        if short and not end_punct and len(cur) < 2: continue
        chunks.append(cur); cur = []
if cur: chunks.append(cur)

def ts(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'

ev = []
for j, ch in enumerate(chunks):
    t0 = ch[0][1]; t1 = ch[-1][2] + 0.25
    if j + 1 < len(chunks): t1 = min(t1, chunks[j + 1][0][1])
    txt = ' '.join(clean(w) for w, _, _ in ch).strip()
    if txt: ev.append(f'Dialogue: 0,{ts(t0)},{ts(t1)},Sub,,0,0,0,,{{\\an5\\pos(540,1344)\\fscx92\\fscy92\\t(0,90,\\fscx100\\fscy100)}}{txt}')
open(os.path.join(OUT, 'subs.ass'), 'w').write(f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter ExtraBold,104,&H00FFFFFF,&H00FFFFFF,&H00141018,&H80000000,0,0,0,0,100,100,0,0,1,9,3,5,40,40,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(ev) + '\n')
print('subs', len(ev))

# ---------- music bed + sfx ----------
rng = np.random.default_rng(7)
N = int(DUR * SR); t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def note(f): return 440 * 2 ** ((f - 69) / 12)
# soft minor pad: chord changes per take (A minor -> F -> C -> E ... ), darker at the end
chords = [(0, [57, 60, 64]), (3.7, [48, 52, 55]), (11.7, [53, 57, 60]), (16.7, [55, 59, 62]), (20.5, [52, 55, 59]), (25.3, [50, 53, 57]),
          (31.0, [53, 57, 62]), (35.0, [46, 50, 53]), (41.0, [48, 52, 55]), (43.6, [53, 57, 60]), (46.9, [53, 57, 64]), (50.0, [55, 59, 62]), (53.8, [57, 60, 64]), (60.0, [53, 57, 60]), (63.8, [53, 57, 60])]
for k in range(len(chords) - 1):
    a, notes = chords[k]; b = chords[k + 1][0]
    i0, i1 = int(a * SR), min(N, int((b + 0.6) * SR)); tt = t[i0:i1] - a
    env = np.minimum(1, tt / 0.8) * np.minimum(1, np.maximum(0, (b + 0.6 - a - tt)) / 0.8)
    for n_ in notes:
        f = note(n_)
        for det, pan in ((-0.15, 0.3), (0.15, 0.7)):
            s = np.sin(2 * np.pi * (f + det) * tt) + 0.25 * np.sin(2 * np.pi * 2 * (f + det) * tt)
            L[i0:i1] += s * env * (1 - pan) * 0.018; R[i0:i1] += s * env * pan * 0.018
# gentle pluck pulse (music box) on beats, 84 bpm
beat = 60 / 84
for k in range(int(DUR / beat)):
    tb = k * beat; ci = max(i for i, (a, _) in enumerate(chords) if a <= tb)
    n_ = chords[ci][1][k % 3] + 12; f = note(n_); i0 = int(tb * SR); n2 = min(N - i0, int(0.9 * SR))
    tt = np.arange(n2) / SR; s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 5) * 0.022
    L[i0:i0 + n2] += s * 0.8; R[i0:i0 + n2] += s
# room tone (no digital silence)
noise = rng.standard_normal(N); nb = np.convolve(noise, np.ones(40) / 40, 'same') * 0.004
L += nb; R += nb

def add(sig, at, g=1.0, pan=0.5):
    i0 = int(at * SR); n2 = min(len(sig), N - i0)
    if n2 <= 0: return
    L[i0:i0 + n2] += sig[:n2] * g * (1 - pan) * 2; R[i0:i0 + n2] += sig[:n2] * g * pan * 2

def env_(n, a, d): tt = np.arange(n) / SR; return np.minimum(1, tt / a) * np.exp(-tt / d)
def whoosh(d=0.45):
    n = int(d * SR); x = rng.standard_normal(n); tt = np.arange(n) / SR
    k = 1 + (np.sin(np.pi * tt / d) * 30).astype(int); y = np.array([x[max(0, i - k[i]):i + 1].mean() for i in range(n)])
    return y * np.sin(np.pi * tt / d) ** 2 * 0.5
def thud(f=70, d=0.35):
    n = int(d * SR); tt = np.arange(n) / SR; fr = f * (1 + 1.5 * np.exp(-tt * 30))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt * 12) * 0.9 + rng.standard_normal(n) * np.exp(-tt * 60) * 0.2
def clang(f=520, d=1.2):
    n = int(d * SR); tt = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f * m * tt) * np.exp(-tt * (3 + m)) / m for m in (1, 2.76, 5.4, 8.9)) * 0.35
def bell(f=1320, d=0.6): n = int(d * SR); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 2.4 * tt)) * np.exp(-tt * 7) * 0.25
def creak(d=0.7):
    n = int(d * SR); tt = np.arange(n) / SR; fr = 180 + 60 * np.sin(2 * np.pi * 3 * tt)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(fr) / SR)) * 0.08; return np.convolve(s, np.ones(12) / 12, 'same') * np.sin(np.pi * tt / d)
def tick(): n = int(0.05 * SR); tt = np.arange(n) / SR; return rng.standard_normal(n) * np.exp(-tt * 120) * 0.35
def pop(): n = int(0.12 * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * (300 + 900 * tt / 0.12) * tt) * np.exp(-tt * 30) * 0.25
def splash(d=0.5): n = int(d * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n); return np.convolve(x, np.ones(6) / 6, 'same') * np.exp(-tt * 9) * 0.25

F = lambda f: f / 30
def zap(d=0.5, f0=90):
    n = int(d * SR); tt = np.arange(n) / SR; saw = ((tt * f0) % 1) * 2 - 1; buzz = np.sign(np.sin(2 * np.pi * f0 * 2 * tt)) * 0.3
    return (saw * 0.5 + buzz + rng.standard_normal(n) * 0.4 * (rng.random(n) < 0.3)) * np.exp(-tt / (d * 0.5)) * 0.35
def hum(d=1.0, f0=60):
    n = int(d * SR); tt = np.arange(n) / SR; return (np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * f0 * 2 * tt) + 0.3 * np.sin(2 * np.pi * f0 * 3 * tt)) * np.sin(np.pi * tt / d) * 0.12
def tear(d=0.35):
    n = int(d * SR); tt = np.arange(n) / SR; x = rng.standard_normal(n) * (0.5 + 0.5 * (rng.random(n) < 0.4)); return np.convolve(x, [1, -0.9], 'same') * np.exp(-tt * 6) * 0.35
def water(d):
    n = int(d * SR); x = rng.standard_normal(n); y = np.convolve(x, np.ones(25) / 25, 'same'); tt = np.arange(n) / SR; return y * np.minimum(1, tt / 0.6) * np.minimum(1, (d - tt) / 0.6) * 1.6
for c in (107, 1046, 1406, 1499): add(whoosh(), F(c - 4), 1.0, 0.4)          # whip pans
add(creak(), F(340), 0.9, 0.45); add(thud(90, 0.2), F(352), 0.4); add(creak(), F(1606), 0.9, 0.55)   # door wipes
for k in range(4): add(bell(2400, 0.25), F(319 + k * 6), 0.5, 0.6)          # four coins
for c in (444, 659, 1747): add(tick(), F(c), 0.6); add(tick(), F(c + 4), 0.6)   # boards flip
for fr in range(504, 580, 4): add(tick(), F(fr), 0.35)                        # clock races
add(hum(1.9, 70), F(520), 0.9)                                                # dynamo
add(zap(0.6), F(752), 1.0, 0.5); add(whoosh(0.4), F(756), 0.6)             # flash into the war
add(zap(1.2, 110), F(787), 0.7, 0.5); add(thud(70, 0.25), F(826), 0.4)      # face-off
for k in range(5): add(thud(55, 0.2), F(834 + k * 9), 0.35, 0.3)              # Edison runs
add(whoosh(1.2), F(958), 0.6, 0.8); add(hum(2.6, 60), F(958), 0.6, 0.7)     # AC spark flies
add(zap(0.9, 80), F(1108), 1.2, 0.6); add(thud(80, 0.3), F(1118), 0.6)      # the scare flash, crowd jumps
add(thud(50, 0.6), F(1224), 0.7)                                              # lights out
add(clang(300, 0.6), F(1308), 0.8); add(hum(2.5, 55), F(1308), 0.9)          # the switch
for k in range(18): add(pop(), F(1312) + k * 0.09, 0.4, 0.2 + 0.035 * k)     # lamps pop on
for fr in range(1366, 1398, 3): add(tick(), F(fr), 0.3)                       # counter
add(bell(1320, 1.2), F(1398), 0.6)
add(water(3.2), F(1409), 0.5)                                                 # the falls
add(tick(), F(1553), 0.8); add(zap(0.25, 140), F(1553), 0.5, 0.6); add(bell(1760, 0.4), F(1566), 0.5)   # plug + charging chime
add(tear(), F(1651), 1.0, 0.45); add(whoosh(0.6), F(1662), 0.7, 0.6)       # contract torn, money flies
add(whoosh(0.8), F(1784), 1.0, 0.5)                                           # scraps wipe
for k in range(6): add(whoosh(0.08), F(1836) + k * 0.1, 0.4, 0.7)            # pigeon wings
add(clang(220, 2.0), F(1880), 0.3)
mix = np.stack([L, R], 1)
mix /= max(1e-9, np.abs(mix).max()) / 0.5
with wave.open(os.path.join(OUT, 'bed_sfx.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('bed', DUR)
