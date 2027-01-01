# python sound.py events.json out.wav: every sound is made here from noise and resonators. No music, no samples.
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; DUR = 45.0; N = int(SR * DUR); R = np.random.default_rng(8); T = lambda d: np.arange(int(SR * d)) / SR; nz = lambda d: R.standard_normal(int(SR * d))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, 23000)], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def env(t, a, d): return np.clip(t / a, 0, 1) * np.exp(-np.maximum(t - a, 0) / d)
def sweep(x, f0, f1, q=1.2, blk=512): # moving band-pass: overlap-add of short filtered grains
    n = len(x); out = np.zeros(n + blk * 2); w = np.hanning(blk * 2); xp = np.pad(x, (0, blk * 2)); fr = np.fft.rfftfreq(blk * 2, 1 / SR) + 1
    for i in range(0, n, blk): c = f0 * (f1 / f0) ** (i / n); g = np.exp(-(np.log(fr / c) * q) ** 2); out[i:i + blk * 2] += np.fft.irfft(np.fft.rfft(xp[i:i + blk * 2] * w) * g)
    return out[:n]
def modes(t, fs, ds, am): return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t / d) for i, (f, d, a) in enumerate(zip(fs, ds, am)))
def thump(d=.5, f=70, drop=2.5): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + drop * np.exp(-t * 28))) / SR) * np.exp(-t / (d * .28))
def grains(d, rate, lo, hi, ln=.012, dens=None): # scattered small hits: drops, chips, tiles
    o = np.zeros(int(SR * d) + 9600)
    for k in range(int(rate * d)):
        u = R.random() if dens is None else min(.999, R.random() ** dens); i = int(u * d * SR); f = lo * (hi / lo) ** R.random(); l = ln * (.5 + R.random()); tt = T(l * 6); g = np.sin(2 * np.pi * f * tt * (1 + .15 * tt / l)) * np.exp(-tt / l) * R.random() ** 1.5; o[i:i + len(g)] += g[:len(o) - i]
    return o[:int(SR * d)]
def brush(d, lo, hi, rough=.5): # hair on paper
    t = T(d); u = t / d; x = bp(nz(d), lo, hi); g = np.repeat(R.random(len(t) // 70 + 2), 70)[:len(t)]; return nrm(x * np.sin(np.pi * u ** .6) ** 1.6 * (1 - rough + rough * g))
def voice(d, f0, rough=.6, op=1., dist=3.): # one throat: uneven pulses, breath, three formants, torn
    t = T(d); n = len(t); u = t / d; k = np.interp(np.arange(n), np.arange(n // 900 + 2) * 900, R.standard_normal(n // 900 + 2) * .035)
    f = f0(u) * (1 + k + .02 * np.sin(2 * np.pi * 5.3 * t)); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1; sub = 2 * ((ph * .5 + .1 * np.sin(2 * np.pi * 31 * t)) % 1) - 1; src = (saw + rough * sub) * (1 - rough * .5 * (R.random(n // 200 + 1).repeat(200)[:n])) + rough * .8 * nz(d)[:n]
    F = [(730 * op, 110, 1.), (1180 * op, 150, .8), (2600, 260, .55), (3500, 400, .3)]; y = sum(a * bp(src, c - w, c + w, 1) for c, w, a in F); y = np.tanh(nrm(y) * dist); return hp(y, 90)
def M(e):
    k, d = e['type'], e.get('d') or 0
    if k == 'wind': t = T(d or 3); return lp(nz(len(t) / SR + .01)[:len(t)], 700) * (.5 + .5 * np.sin(t * 2.1 + 1) * np.sin(t * .9)) * np.sin(np.pi * t / t[-1]) * 2.2
    if k == 'wind_fall': return nrm(sweep(nz(d or .8), 300, 2400)) * np.linspace(.1, 1, int(SR * (d or .8))) ** 1.6
    if k == 'step_far': return lp(thump(.7, 46, 1.4), 300) + .2 * lp(modes(T(.7), [210, 333], [.25, .2], [1, .6]), 500)
    if k == 'land': return nrm(thump(.6, 52, 3) + .5 * lp(nz(.6), 900) * env(T(.6), .002, .07))
    if k == 'stone': return nrm(grains(.9, 130, 260, 1900, .014, 2.4) + .3 * bp(nz(.9), 200, 2200) * env(T(.9), .01, .16))
    if k == 'tiles': return nrm(grains(.6, 90, 900, 4200, .009, 2.) )
    if k == 'crack_big': t = T(1.6); return nrm(lp(nz(1.6), 1300) * env(t, .003, .3) + .8 * thump(1.6, 40, 2) + .5 * grains(1.6, 130, 200, 1500, .02, 1.6))
    if k == 'eye': return nrm(brush(.09, 2600, 9000, .2)) * .6
    if k == 'hair': return brush(.34, 1500, 7000, .4)
    if k == 'cloth': t = T(.42); return nrm(bp(nz(.42), 350, 3200) * (np.abs(np.sin(2 * np.pi * 17 * t * (1 - t * .5))) ** .6) * env(t, .05, .13))
    if k == 'scream': d = d or 1; t = T(d); u = t / d; return voice(d, lambda u: 175 + 150 * np.sin(np.pi * np.clip(u * 1.1, 0, 1)) ** .7, .75, 1.08, 4.5) * np.clip(t / .05, 0, 1) * np.clip((1 - u) * 6, 0, 1)
    if k == 'scream2': d = d or 1.5; t = T(d); u = t / d; return voice(d, lambda u: 150 + 210 * np.clip(u * 3, 0, 1) - 90 * np.clip(u * 1.6 - .8, 0, 1), .95, 1.12, 6) * np.clip(t / .04, 0, 1) * np.clip((1 - u) * 3.5, 0, 1)
    if k == 'growl': t = T(.6); return voice(.6, lambda u: 78 + 14 * u, .9, .75, 3) * np.sin(np.pi * t / .6) ** .7
    if k == 'grunt': t = T(.26); return voice(.26, lambda u: 150 - 60 * u, .7, .9, 3) * env(t, .012, .08)
    if k == 'exhale': t = T(.2); return nrm(bp(nz(.2), 900, 3800) * env(t, .02, .05)) * .7
    if k == 'breath': t = T(.55); return nrm((bp(nz(.55), 500, 2600) + .3 * bp(nz(.55), 200, 600)) * np.sin(np.pi * t / .55) ** 1.5)
    if k in ('sword_big', 'sword_fire', 'sword_close'):
        d = d or .35; d += .18; t = T(d); u = t / d; x = nrm(sweep(nz(d), 140, 900) * np.sin(np.pi * u ** 1.5) ** 2) + .55 * brush(d, 700, 4200, .75); x += .5 * np.sin(2 * np.pi * np.cumsum(60 + 50 * u) / SR) * np.sin(np.pi * u) ** 2
        if k == 'sword_fire': x += .8 * nrm(lp(nz(d), 500)) * np.sin(np.pi * u ** .8) * (.6 + .4 * np.repeat(R.random(len(t) // 1500 + 2), 1500)[:len(t)])
        if k == 'sword_close': x += .7 * nrm(sweep(nz(d), 2600, 500)) * np.sin(np.pi * u) ** 1.2 + .25 * modes(t, [188, 407, 733], [.5, .4, .3], [1, .6, .4]) * np.sin(np.pi * u)
        return nrm(x)
    if k == 'tap': t = T(.3); return nrm(.6 * thump(.3, 120, 1) + .6 * modes(t, [612, 1380, 2210], [.09, .06, .04], [1, .6, .4]))
    if k == 'iron_hum': d = d or 1; t = T(d); return modes(t, [97, 194.6, 263, 411], [.7, .6, .5, .3], [1, .7, .5, .4]) * np.clip(t / .05, 0, 1) * (1 + .3 * np.sin(2 * np.pi * 6.5 * t))
    if k == 'iron_dip': t = T(.5); return np.sin(2 * np.pi * np.cumsum(92 - 30 * np.sin(np.pi * t / .5)) / SR) * np.sin(np.pi * t / .5) + .25 * brush(.5, 300, 1400, .8)
    if k in ('spring', 'launch'): t = T(.5); x = thump(.5, 62 if k == 'launch' else 90, 3) + .6 * nrm(sweep(nz(.5), 250, 2600)) * env(t, .01, .12); return nrm(x)
    if k == 'bell': # struck bronze: partials of a large bell, beating pairs
        d = d or 3.4; t = T(d); f = 82.; P = [(.5, 3.2, .8), (1, 2.6, 1), (1.006, 2.5, .7), (1.19, 1.9, .7), (1.52, 1.3, .5), (2.0, 1.2, .8), (2.012, 1.1, .5), (2.66, .7, .5), (3.01, .6, .4), (4.17, .35, .4), (5.43, .22, .35), (6.8, .15, .3), (8.2, .1, .3)]; return nrm(modes(t, [f * p[0] for p in P], [p[1] for p in P], [p[2] for p in P]) + .5 * bp(nz(d), 800, 6000) * env(t, .001, .012))
    if k == 'bell_fall': t = T(1.4); return nrm(thump(1.4, 44, 3) + .7 * modes(t, [71, 118, 187, 290, 455], [.5, .35, .2, .14, .1], [1, .8, .7, .5, .5]) + .5 * lp(nz(1.4), 1500) * env(t, .002, .2))
    if k == 'metal_hit': t = T(.7); return nrm(modes(t, [433, 917, 1610, 2489, 3770, 5210], [.2, .16, .12, .08, .05, .03], [1, .9, .8, .7, .6, .5]) + .8 * bp(nz(.7), 1500, 9000) * env(t, .001, .018))
    if k == 'rope': return nrm(grains(.35, 60, 500, 2600, .004, 1) + .4 * brush(.35, 600, 3000, .9))
    if k == 'slice': t = T(.5); return nrm(hp(nz(.5), 2800) * env(t, .002, .05) + .7 * brush(.5, 500, 3000, .8) + .25 * modes(t, [2890, 4310], [.2, .15], [1, .7]))
    if k == 'saber': t = T(.45); return nrm(sweep(nz(.45), 1900, 7200)) * env(t, .02, .05) + .3 * modes(t, [3120, 4710, 6350], [.14, .1, .07], [1, .7, .5]) * np.clip(t / .03, 0, 1)
    if k == 'hiss': return nrm(brush(.2, 2200, 9000, .6)) * .7
    if k == 'flash': t = T(.3); return nrm(.7 * thump(.3, 150, 4) * .6 + sweep(nz(.3), 6500, 700) * env(t, .003, .06))
    if k == 'feathers': d = .9; t = T(d); x = np.zeros(len(t)); [x.__setitem__(slice(i, i + 4800), x[i:i + 4800] + brush(.1, 1400, 6000, .5) * R.random()) for i in R.integers(0, len(t) - 4800, 11)]; return nrm(x) * .7
    if k == 'clash': t = T(1.8); return np.tanh(1.5 * nrm(.9 * thump(1.8, 48, 4) + .9 * modes(t, [211, 389, 702, 1187, 1933, 3011, 4409], [.9, .7, .5, .35, .22, .14, .08], [1, .9, .8, .8, .7, .6, .5]) + .9 * nz(1.8) * env(t, .001, .03)))
    if k == 'boom': t = T(1.8); return np.tanh(1.8 * (thump(1.8, 36, 3.4) + .5 * lp(nz(1.8), 380) * env(t, .004, .45)))
    if k in ('splash_step', 'splash_light'): d = .4; t = T(d); g = k == 'splash_step'; return nrm((lp(nz(d), 2600 if g else 5200) * env(t, .006, .06) + .6 * grains(d, 110, 700, 3800, .007, 2) + (.7 * thump(d, 80, 2) if g else 0)))
    if k in ('splash_mid', 'splash_big', 'splash_huge'): d = {'splash_mid': .8, 'splash_big': 1.2, 'splash_huge': 2.2}[k]; t = T(d); big = k == 'splash_huge'; return nrm(.8 * thump(d, 46, 2) + bp(nz(d), 180, 3200) * env(t, .012, d * .2) + .5 * hp(nz(d), 2500) * env(t, .05, d * .22) + .6 * grains(d, 170, 500, 4000, .009, 1.1) * np.linspace(.3, 1, len(t)) * (1.1 if big else .8))
    if k == 'water_rip': d = .7; t = T(d); return nrm(sweep(nz(d), 500, 3800) * np.sin(np.pi * t / d) + .5 * grains(d, 180, 900, 4200, .006))
    if k == 'slide': d = .6; t = T(d); return nrm(bp(nz(d), 1200, 6500) * np.sin(np.pi * (t / d) ** .7) ** 1.3 + .3 * grains(d, 120, 1200, 4000, .005))
    if k in ('drips', 'rain'): d = d or 1.2; return nrm(grains(d, 46 if k == 'drips' else 170, 800, 3600, .013, .8)) * np.linspace(1, .15, int(SR * d))
    if k == 'drip': t = T(.5); return np.sin(2 * np.pi * np.cumsum(950 + 900 * np.clip(t * 18, 0, 1)) / SR) * env(t, .002, .05)
    if k == 'step_water': t = T(.5); return nrm(.5 * thump(.5, 95, 1) + lp(nz(.5), 2600) * env(t, .01, .05) + .6 * grains(.5, 50, 900, 2600, .012, 1.6))
    if k == 'deep': d = d or 3; t = T(d); return nrm(lp(nz(d), 130, 4)) * np.sin(np.pi * t / d) ** 1.2
    if k == 'cosmos': d = d or 6; t = T(d); return (nrm(lp(nz(d), 95, 4)) + .12 * nrm(bp(nz(d), 2200, 5200)) * (.5 + .5 * np.sin(t * 1.7))) * np.sin(np.pi * t / d) ** .7
    if k == 'aura': d = d or 2; t = T(d); return nrm(bp(nz(d), 1500, 5200) * (.55 + .45 * np.sin(2 * np.pi * 2.3 * t + 2 * np.sin(t * 5)))) * np.sin(np.pi * t / d)
    if k in ('fire', 'fire_up'): d = d or 1; t = T(d); fl = np.interp(t, np.linspace(0, d, int(d * 26) + 2), R.random(int(d * 26) + 2)); x = nrm(lp(nz(d), 420)) * (.35 + fl) + .3 * nrm(bp(nz(d), 800, 3600)) * fl ** 2 + .25 * grains(d, 40, 1400, 5000, .003); return nrm(x * (np.clip(t / .06, 0, 1) * np.exp(-t / d * .9) if k == 'fire_up' else np.sin(np.pi * t / d) ** .6) + (.7 * np.pad(thump(.6, 50, 3), (0, max(0, len(t) - int(SR * .6))))[:len(t)] if k == 'fire_up' else 0))
    if k in ('zap', 'zap_big'): d = .32 if k == 'zap' else .55; t = T(d); g = (np.repeat(R.random(len(t) // 160 + 2), 160)[:len(t)] > .45); return nrm(hp(nz(d), 1700) * (.25 + g) * env(t, .001, d * .2) + .5 * np.sign(np.sin(2 * np.pi * 118 * t)) * g * env(t, .001, d * .2) + (.8 * thump(d, 70, 5) if k == 'zap_big' else 0))
    if k == 'thunder': d = 2.4; t = T(d); r = np.interp(t, np.linspace(0, d, 30), R.random(30) ** 1.5); return nrm(hp(nz(d), 900) * env(t, .001, .05) * 1.2 + lp(nz(d), 190, 3) * 5 * r * np.exp(-t / .8) + thump(d, 38, 4))
    if k == 'hush': d = d or 2; t = T(d); return nrm(lp(nz(d), 320)) * np.sin(np.pi * t / d) * .5
    if k == 'heart': t = T(.7); a = thump(.35, 48, .8); x = np.zeros(len(t)); x[:len(a)] += a; i = int(.24 * SR); x[i:i + len(a)] += .7 * a[:len(x) - i]; return x
    if k == 'suck': d = d or .2; t = T(d); return nrm(sweep(nz(d), 300, 5200)) * (t / d) ** 2.5
    if k == 'explosion': d = .96; t = T(d); return np.tanh(2.4 * (thump(d, 32, 4) + .9 * lp(nz(d), 800) * np.exp(-t / .6) + .6 * nz(d) * np.exp(-t / .22) + .5 * nrm(grains(d, 260, 300, 3800, .012))))
    raise KeyError(k)
LV = dict(wind=.16, wind_fall=.5, step_far=.55, land=.75, stone=.34, tiles=.3, crack_big=.7, eye=.22, hair=.25, cloth=.3, scream=.72, scream2=.85, growl=.4, grunt=.42, exhale=.3, breath=.32, sword_big=.62, sword_fire=.7, sword_close=.66, tap=.32, iron_hum=.2, iron_dip=.3, spring=.5, launch=.75, bell=.6, bell_fall=.8, metal_hit=.4, rope=.25, slice=.5, saber=.34, hiss=.26, flash=.44, feathers=.2, clash=.85, boom=.8, splash_step=.4, splash_light=.24, splash_mid=.45, splash_big=.62, splash_huge=.8, water_rip=.4, slide=.32, drips=.18, rain=.2, drip=.22, step_water=.34, deep=.4, cosmos=.3, aura=.17, fire=.4, fire_up=.62, zap=.36, zap_big=.55, thunder=.75, hush=.12, heart=.5, suck=.5, explosion=1.)
WET = dict(bell=.25, clash=.4, boom=.35, scream=.3, scream2=.45, thunder=.4, step_far=.6, land=.25, drip=.9, saber=.35, zap_big=.35, splash_huge=.3, step_water=.5, drips=.5)
if __name__ == '__main__':
    ev = json.load(open(sys.argv[1])); dry = np.zeros((N + SR * 6, 2)); wet = np.zeros_like(dry)
    for e in ev:
        y = nrm(np.nan_to_num(M(e))) * LV[e['type']] * e['g']; m = min(len(y) // 2, 90); y[:m] *= np.linspace(0, 1, m); y[-m * 4:] *= np.linspace(1, 0, len(y[-m * 4:])); i = int(round(e['t'] * SR)); p = np.clip(e.get('pan', 0), -.9, .9); st = y[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.3; j = min(len(st), len(dry) - i); dry[i:i + j] += st[:j]; wet[i:i + j] += st[:j] * WET.get(e['type'], .12)
    t = T(2.6); ir = np.stack([lp(R.standard_normal(len(t)), 4200) * np.exp(-t / .55) for _ in range(2)], 1); ir /= np.sqrt((ir ** 2).sum(0)); x = (dry + .55 * np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1))[:N]
    for a, b in [(11.06, 11.3), (43.96, 44.035)]: # the sheet holds its breath: true zero
        i, j, f = int(a * SR), int(b * SR), int(.012 * SR); x[i:j] = 0; x[i - f:i] *= np.linspace(1, 0, f)[:, None]
    x = np.tanh(x * .8) / .8; x[-120:] *= np.linspace(1, 0, 120)[:, None]; assert np.isfinite(x).all(); sf.write(sys.argv[2], x / max(1, np.abs(x).max() / .97), SR, subtype='FLOAT'); print(len(ev), 'cues; peak', round(float(np.abs(x).max()), 2))
