# Subtitles (ASS, 1-2 words) + synthesized music bed and SFX for the Zemmelweis film.
# usage: python3 sound_post.py <outdir>   -> outdir/subs.ass, outdir/bed_sfx.wav
import json, sys, os, re, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
SR = 48000; DUR = 1584 / 30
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
chords = [(0, [57, 60, 64]), (4.47, [53, 57, 60]), (12.9, [48, 55, 64]), (14.8, [57, 60, 64]), (21.7, [52, 56, 59]),
          (26.3, [50, 53, 57]), (30.3, [48, 52, 55]), (34, [53, 57, 60]), (40.1, [52, 55, 59]), (45.6, [45, 52, 60]), (52.8, [45, 52, 60])]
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
add(creak(), F(126), 0.9, 0.45); add(thud(90, 0.2), F(140), 0.4)          # door wipe in
add(tick(), F(250), 0.6); add(tick(), F(254), 0.6); add(tick(), F(330), 0.6); add(tick(), F(334), 0.6)  # boards flip
add(whoosh(), F(380), 1.0, 0.3); add(whoosh(), F(903), 1.0, 0.7)        # whip pans
for k in range(4): add(bell(), F(596) + k * 0.16, 0.9, 0.6)              # priest bell
add(tick(), F(683), 0.5); add(thud(60, 0.5), F(748), 0.8)                 # scalpel, friend collapses
add(creak(), F(782), 0.9, 0.55)                                            # door wipe
add(clang(380, 0.8), F(954), 0.6); add(splash(), F(956), 0.6)              # basin on stand
add(tick(), F(1010), 0.6); add(tick(), F(1014), 0.6); add(bell(1760, 0.5), F(1040), 0.6)  # 1 in 100 ding
add(whoosh(0.3), F(1100), 0.5)                                             # huff
add(thud(80, 0.3), F(1204), 0.8); add(whoosh(0.35), F(1210), 0.6)         # thrown out, basin flies
add(clang(620, 1.4), F(1226), 1.0, 0.5); add(bell(2100, 0.4), F(1232), 0.4)  # basin on head + stars
for k in range(10): add(pop(), F(1336) + k * 0.07, 0.6, 0.3 + 0.04 * k)  # microbes burst
add(whoosh(0.8), F(1362), 1.1, 0.5)                                       # effect wipe
add(clang(220, 2.0), F(1540), 0.35)                                        # final low toll

mix = np.stack([L, R], 1)
mix /= max(1e-9, np.abs(mix).max()) / 0.5
with wave.open(os.path.join(OUT, 'bed_sfx.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('bed', DUR)
