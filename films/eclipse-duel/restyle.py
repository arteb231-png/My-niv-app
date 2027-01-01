# python restyle.py ink|pixel in.wav out.wav — the same foley in the sound of the other picture. Still no music.
import sys, json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt
mode, src, dst = sys.argv[1:4]; x, sr = sf.read(src, always_2d=True); n = len(x); rg = np.random.default_rng(4)
ev = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'events.json')))
bp = lambda a, b: butter(2, [a, b], 'bandpass', fs=sr, output='sos')
if mode == 'pixel':                      # console sampler: 16 kHz sample-and-hold, coarse steps that follow the level (so quiet stays clean)
    k = sr // 16000; lo = sosfiltfilt(butter(6, 7000, fs=sr, output='sos'), x, axis=0); h = np.repeat(lo[::k], k, axis=0)[:n]
    env = np.maximum.accumulate(np.abs(h).max(1)[::-1])[::-1] * 0; a = np.abs(h).max(1); b = 256; m = np.pad(a, (0, -n % b)).reshape(-1, b).max(1); m = np.maximum(m, np.maximum(np.r_[m[1:], 0], np.r_[0, m[:-1]])); env = np.repeat(m, b)[:n, None] + 1e-9
    y = np.round(h / env * 20) / 20 * env; y = .8 * y + .2 * h; y = sosfilt(butter(2, 10500, fs=sr, output='sos'), y, axis=0); y[np.abs(x).max(1) < 1e-5] = 0
elif mode == 'ink':                      # brush and paper: darker top, soft hair-on-paper swish under each blade, a wet bloom on the three big cuts
    hi = sosfiltfilt(butter(1, 4200, 'highpass', fs=sr, output='sos'), x, axis=0); y = x - .5 * hi; pk = np.abs(x).max()
    def put(t, s, g, pan):
        i = int(t * sr); s = s[:max(0, n - i)]; y[i:i + len(s)] += s[:, None] * g * pk * np.array([[np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)]])
    for e in ev:
        if e['type'] in ('swing_big', 'swing_fire', 'saber', 'swing_close') and not 43.4 < e['t'] < 44:
            big = e['type'] != 'saber'; L = int(sr * (.42 if big else .24)); u = np.arange(L) / L; s = sosfilt(bp(900, 5200) if big else bp(2200, 8000), rg.standard_normal(L)); grain = .55 + .45 * np.repeat(rg.random(L // 90 + 1), 90)[:L]; s *= np.sin(np.pi * u ** .55) ** 2 * grain; put(e['t'], s / (np.abs(s).max() + 1e-9), .16 if big else .09, float(np.clip(e.get('pan', 0), -.9, .9)))
    for c in (14, 22, 38):
        L = int(sr * .9); u = np.arange(L) / L; s = sosfilt(butter(2, 420, fs=sr, output='sos'), rg.standard_normal(L)) * np.sin(np.pi * u ** .6) ** 2; put(c - .3, s / np.abs(s).max(), .22, 0)
    y[np.abs(x).max(1) < 1e-5] = 0
else: sys.exit('ink or pixel')
assert np.isfinite(y).all() and len(y) == n; sf.write(dst, y * min(1, .97 / np.abs(y).max()), sr, subtype='FLOAT'); print(mode, 'peak', round(float(np.abs(y).max()), 3))
