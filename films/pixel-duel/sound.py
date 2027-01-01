# python sound.py events.json out.wav: foley from a machine with four voices: shift-register noise, a stepped triangle,
# pulses and a 7-bit converter. No music: nothing here plays a tune, every sound belongs to something on screen.
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; N = SR * 45; rng = np.random.default_rng(5); T = lambda d: np.arange(int(SR * d)) / SR
def reg(n, short=False): # 15-bit linear feedback register, the noise channel of old consoles
    o = np.empty(n); r = 1 + int(rng.integers(1, 32000)); k = 6 if short else 1
    for i in range(n): b = (r ^ r >> k) & 1; r = r >> 1 | b << 14; o[i] = 1 - 2 * (r & 1)
    return o
BANK = reg(70000); BUZZ = reg(4000, True)
def ns(f, short=False): # clocked noise; f = clock rate per sample (array), a falling clock gives the falling whoosh
    B = BUZZ if short else BANK; p = np.cumsum(f) / SR + rng.integers(0, 60000); return B[p.astype(int) % len(B)]
def tri(f): p = np.cumsum(f) / SR % 1; return np.round((4 * np.abs(p - .5) - 1) * 7.5) / 7.5
def pul(f, w=.5): return np.where(np.cumsum(f) / SR % 1 < w, 1., -1.)
def crush(x, bits=7, hold=2): q = 2 ** (bits - 1); x = np.round(np.clip(x, -1, 1) * q) / q; return np.repeat(x[::hold], hold)[:len(x)]
def lp(x, f, o=2): return sosfilt(butter(o, min(f, 22000), fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'bandpass', fs=SR, output='sos'), x)
nrm = lambda x: x / (np.abs(x).max() + 1e-9); dec = lambda t, d, a=.002: np.clip(t / a, 0, 1) * np.exp(-np.maximum(t - a, 0) / d); arc = lambda t, p=1.: np.sin(np.pi * np.clip(t / t[-1], 0, 1) ** p); st = lambda e, k=16: np.round(e * k) / k # envelopes move in steps
def drop(t, a, b, d): return b + (a - b) * np.exp(-t / d)
def kick(d, a, b, k=.05, e=.16): t = T(d); return tri(drop(t, a, b, k)) * st(dec(t, e))
def spray(d, n, lo, hi, l=.012, p=1.): # handfuls of short blips: drops, grit, glass
    o = np.zeros(int(SR * d) + 9000)
    for _ in range(n): i = int(rng.random() ** p * d * SR); f = lo * (hi / lo) ** rng.random(); q = l * (.4 + rng.random()); t = T(q * 5); g = tri(f * (1 + .5 * t / q)) * np.exp(-t / q) * rng.random() ** 1.4; o[i:i + len(g)] += g
    return o[:int(SR * d)]
def iron(t, fs, ds): return sum(pul(np.full(len(t), f), .5 if i % 2 else .25) * np.exp(-t / d) / (1 + i * .55) for i, (f, d) in enumerate(zip(fs, ds)))
def throat(d, f, op=1., rough=.7): # a scream: unsteady pulses torn by noise through three mouth shapes
    t = T(d); u = t / d; j = np.repeat(1 + .05 * rng.standard_normal(len(t) // 700 + 2), 700)[:len(t)]; f0 = f(u) * j * (1 + .025 * np.sin(2 * np.pi * 6.1 * t)); s = pul(f0, .28) + rough * pul(f0 * .5, .4) + rough * ns(np.full(len(t), 5200.)) * (.5 + .5 * pul(f0, .5)); return np.tanh(3.5 * nrm(sum(a * bp(s, c * op * .86, c * op * 1.16, 1) for c, a in [(760, 1.), (1250, .8), (2700, .5), (3700, .25)])))
def M(e):
    k, d = e['type'], e.get('d') or 0; z = lambda q: d or q
    if k == 'wind': t = T(z(3)); return lp(ns(3000 + 1800 * np.sin(t * 1.7) * np.sin(t * .6 + 1)), 900) * arc(t) * (.6 + .4 * np.sin(t * 2.3))
    if k == 'fall_wind': t = T(z(.8)); return ns(1500 + 15000 * (t / t[-1]) ** 2) * (t / t[-1]) ** 1.3
    if k == 'step_far': return lp(kick(.6, 90, 38, .05, .15) + .1 * iron(T(.6), [188, 301], [.16, .1]), 420)
    if k == 'slam': t = T(.5); return kick(.5, 190, 36, .04, .13) + .6 * lp(ns(drop(t, 9000, 900, .05)), 3000) * st(dec(t, .06))
    if k == 'stepk': t = T(.2); return kick(.2, 170, 60, .03, .05) + .4 * ns(drop(t, 6000, 1500, .03)) * dec(t, .025)
    if k == 'rubble': t = T(1); return spray(1, 110, 110, 1300, .016, 1.7) + .35 * lp(ns(drop(t, 5000, 700, .2)), 2200) * st(dec(t, .2))
    if k == 'glass': return hp(spray(.8, 70, 1800, 6500, .03, 1.6), 1200)
    if k == 'tick': t = T(.06); return ns(np.full(len(t), 14000.)) * dec(t, .01)
    if k == 'whip': t = T(.3); return ns(2500 + 13000 * arc(t)) * arc(t, .6) ** 2
    if k == 'cloth': t = T(.4); return lp(ns(5200 + 2600 * np.sin(2 * np.pi * 15 * t)), 4200) * np.abs(np.sin(2 * np.pi * 11 * t)) * dec(t, .13, .04)
    if k == 'scream': d = z(1); t = T(d); return throat(d, lambda u: 165 + 170 * np.sin(np.pi * np.clip(u * 1.05, 0, 1)) ** .6, 1.05, .8) * st(np.clip(t / .03, 0, 1) * np.clip((1 - t / d) * 5, 0, 1))
    if k == 'scream2': d = z(1.5); t = T(d); return throat(d, lambda u: 140 + 240 * np.clip(u * 4, 0, 1) - 130 * np.clip(u * 1.7 - .8, 0, 1), 1.1, 1.1) * st(np.clip(t / .03, 0, 1) * np.clip((1 - t / d) * 3, 0, 1))
    if k == 'scream_s': t = T(.5); return throat(.5, lambda u: 210 + 60 * u, 1., .9) * st(arc(t, .5))
    if k == 'growl': t = T(.6); return throat(.6, lambda u: 72 + 16 * u, .72, 1.) * arc(t, .7)
    if k == 'grunt': t = T(.22); return throat(.22, lambda u: 160 - 70 * u, .9, .7) * st(dec(t, .07, .01))
    if k == 'exhale': t = T(.16); return bp(ns(np.full(len(t), 11000.)), 1200, 4200) * dec(t, .04, .015)
    if k == 'breath': t = T(.5); return bp(ns(7000 + 3000 * arc(t)), 500, 3000) * arc(t) ** 1.5
    if k in ('swing_big', 'swing_fire', 'swing_close'):
        d = z(.35) + .16; t = T(d); a = arc(t, 1.5) ** 1.6; x = lp(ns(900 + 8500 * a), 5200) * st(a) + .7 * tri(44 + 70 * a) * a
        if k == 'swing_fire': x = x + .8 * lp(ns(np.full(len(t), 1500.)), 1400) * arc(t, .8) * np.repeat(.4 + .6 * rng.random(len(t) // 1200 + 2), 1200)[:len(t)]
        if k == 'swing_close': x = x + .35 * iron(t, [151, 226, 407], [.4, .3, .2]) * arc(t) + .5 * ns(drop(t, 15000, 2500, .2)) * arc(t) ** 2
        return x
    if k == 'tap': t = T(.25); return .7 * kick(.25, 320, 120, .02, .05) + .35 * iron(t, [1210, 1930], [.05, .03])
    if k == 'hum': t = T(z(1)); return .5 * tri(98 + 2 * np.sin(2 * np.pi * 7 * t)) * dec(t, .5, .03) + .15 * iron(t, [196, 293], [.5, .3])
    if k == 'dip': t = T(.45); return tri(100 - 42 * arc(t)) * arc(t)
    if k in ('spring', 'launch'): t = T(.5); return kick(.5, 300 if k == 'spring' else 210, 55, .05, .1) + .6 * ns(1500 + 14000 * (t / .5)) * st(dec(t, .1, .01))
    if k == 'clang': t = T(.5); return iron(t, [523, 871, 1453, 2210], [.16, .11, .07, .04]) + .7 * ns(np.full(len(t), 16000.)) * dec(t, .015)
    if k == 'crash': t = T(1.1); return .9 * kick(1.1, 230, 34, .05, .2) + .8 * lp(ns(drop(t, 15000, 800, .14)), 6000) * st(dec(t, .18)) + .4 * iron(t, [167, 281, 463], [.22, .15, .1])
    if k == 'bell': t = T(z(2.4)); return sum(a * tri(np.full(len(t), 131 * r)) * np.exp(-t / q) for r, q, a in [(.5, 1.6, .8), (1, 1.3, 1), (1.19, .9, .6), (1.51, .6, .5), (2.01, .6, .6), (2.73, .3, .4), (4.1, .15, .4)]) * (1 + .15 * np.sin(2 * np.pi * 5 * t))
    if k == 'flash': t = T(.28); return ns(drop(t, 22000, 1200, .06)) * st(dec(t, .07)) + .5 * tri(drop(t, 1400, 160, .04)) * dec(t, .05)
    if k == 'slice': t = T(.5); return hp(ns(drop(t, 24000, 6000, .08)), 2500) * dec(t, .06) + .25 * iron(t, [2790, 4170], [.16, .1])
    if k == 'saber': t = T(.35); return hp(ns(6000 + 16000 * arc(t)), 1800) * dec(t, .05, .02) + .22 * iron(t, [3010, 4490], [.1, .07])
    if k == 'hit': t = T(.25); return kick(.25, 420, 90, .02, .04) + .8 * ns(drop(t, 9000, 2000, .03)) * st(dec(t, .04))
    if k == 'crack_big': t = T(1.3); return kick(1.3, 130, 30, .09, .3) + .9 * lp(ns(drop(t, 7000, 500, .22)), 2600) * st(dec(t, .28)) + .5 * spray(1.3, 90, 140, 1200, .02, 1.5)
    if k == 'clash': t = T(1.5); return 1. * kick(1.5, 260, 32, .07, .3) + .8 * iron(t, [233, 367, 587, 941, 1511, 2417], [.6, .42, .3, .2, .12, .07]) + 1. * ns(np.full(len(t), 21000.)) * dec(t, .03)
    if k == 'boom': t = T(1.6); return 1.2 * kick(1.6, 120, 27, .12, .5) + .6 * lp(ns(drop(t, 3000, 350, .3)), 900) * st(dec(t, .4))
    if k in ('splash_step', 'splash'): d = .32 if k == 'splash_step' else .7; t = T(d); return lp(ns(drop(t, 15000, 3500, d * .25)), 7000) * st(dec(t, d * .17, .006)) + .5 * spray(d, int(70 * d), 700, 3200, .008) + .5 * kick(d, 160, 62, .03, .06)
    if k in ('splash_big', 'splash_huge'): d = 1.2 if k == 'splash_big' else 2.1; t = T(d); return kick(d, 150, 36, .08, .22) + .9 * lp(ns(drop(t, 14000, 2800, d * .3)), 6500) * st(dec(t, d * .22, .02)) + .55 * spray(d, int(170 * d), 600, 3800, .01, .8)
    if k == 'slide': t = T(z(.6)); return hp(ns(9000 + 4000 * arc(t)), 1200) * arc(t, .7)
    if k in ('drips', 'rain'): d = z(1.2); return spray(d, int(d * (34 if k == 'drips' else 130)), 800, 3400, .014) * np.linspace(1, .1, int(SR * d))
    if k == 'drip': t = T(.35); return tri(700 + 1300 * np.clip(t * 14, 0, 1)) * dec(t, .045)
    if k == 'deep': t = T(z(3)); return lp(ns(np.full(len(t), 420.)), 160) * arc(t)
    if k == 'cosmos': t = T(z(6)); return lp(ns(np.full(len(t), 300.)), 120) * arc(t, .7) + .05 * hp(ns(np.full(len(t), 9000.)), 3500) * (.5 + .5 * np.sin(t * 2.2)) * arc(t)
    if k == 'aura': t = T(z(2)); return bp(ns(8000 + 3000 * np.sin(2 * np.pi * 3 * t)), 1800, 6000) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 13 * t)) * .4) * arc(t)
    if k in ('fire', 'fire_up'): d = z(1); t = T(d); f = np.repeat(rng.random(len(t) // 1700 + 2), 1700)[:len(t)]; x = (lp(ns(900 + 1600 * f), 1500) * (.4 + .8 * f) + .3 * hp(ns(np.full(len(t), 700.)), 900) * (f > .6)) * (np.exp(-t / d) if k == 'fire_up' else arc(t, .6)); q = kick(min(d, .7), 180, 36, .09, .2); x[:len(q)] += q * (k == 'fire_up'); return x
    if k in ('zap', 'zap_big'): d = .26 if k == 'zap' else .5; t = T(d); g = np.repeat(rng.random(len(t) // 220 + 2) > .4, 220)[:len(t)]; x = ns(np.full(len(t), 19000.), True) * g * st(dec(t, d * .28)) + .6 * ns(np.full(len(t), 21000.)) * dec(t, .02); return x + (.9 * kick(d, 300, 40, .05, .12) if k == 'zap_big' else 0)
    if k == 'thunder': t = T(2.2); r = np.interp(t, np.linspace(0, 2.2, 26), rng.random(26) ** 1.4); return ns(np.full(len(t), 22000.)) * dec(t, .05) + 1.6 * lp(ns(np.full(len(t), 900.)), 420) * r * np.exp(-t / .8) + kick(2.2, 140, 28, .12, .5)
    if k == 'hush': t = T(z(2)); return lp(ns(np.full(len(t), 900.)), 420) * arc(t) * .6
    if k == 'heart': x = np.zeros(int(SR * .7)); a = kick(.3, 80, 44, .04, .08); x[:len(a)] += a; i = int(.24 * SR); x[i:i + len(a)] += .7 * a; return x
    if k == 'suck': t = T(z(.2)); return ns(2000 + 20000 * (t / t[-1]) ** 2) * (t / t[-1]) ** 2.4
    if k == 'explosion': t = T(.96); return 1.3 * kick(.96, 200, 24, .12, .6) + 1.1 * ns(drop(t, 20000, 1800, .25)) * st(np.exp(-t / .45)) + .5 * spray(.96, 200, 300, 3600, .014)
    raise KeyError(k)
LV = dict(wind=.17, fall_wind=.34, step_far=.6, slam=.72, stepk=.34, rubble=.36, glass=.22, tick=.2, whip=.3, cloth=.24, scream=.7, scream2=.82, scream_s=.5, growl=.4, grunt=.42, exhale=.24, breath=.26, swing_big=.52, swing_fire=.62, swing_close=.56, tap=.34, hum=.22, dip=.3, spring=.48, launch=.7, clang=.34, crash=.8, bell=.4, flash=.32, slice=.4, saber=.24, hit=.4, crack_big=.72, clash=.82, boom=.85, splash_step=.34, splash=.4, splash_big=.58, splash_huge=.72, slide=.22, drips=.16, rain=.18, drip=.26, deep=.42, cosmos=.34, aura=.12, fire=.38, fire_up=.62, zap=.24, zap_big=.42, thunder=.72, hush=.12, heart=.55, suck=.42, explosion=1.)
WET = dict(step_far=.6, scream=.3, scream2=.4, bell=.4, clash=.4, boom=.3, thunder=.4, drip=.9, zap_big=.3, crash=.3, splash_huge=.25, drips=.4)
if __name__ == '__main__':
    E = json.load(open(sys.argv[1])); dry = np.zeros((N + SR * 7, 2)); wet = np.zeros_like(dry)
    for e in E:
        y = crush(nrm(M(e)), 7, 2); m = min(len(y) // 3, 60); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); y = lp(y, 13000) * LV[e['type']] * e['g']; i = round(e['t'] * SR); p = float(np.clip(e['pan'], -.9, .9)); s = y[:, None] * np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]) * 1.3; dry[i:i + len(s)] += s; wet[i:i + len(s)] += s * WET.get(e['type'], .1)
    t = T(1.6); ir = np.zeros((len(t), 2)) # hall made of echoes, like the old sample chips
    for c in (0, 1):
        for q in range(46): j = int((.021 + .0313 * q + .004 * rng.random() + .003 * c) * SR); ir[j:j + 90, c] += (.9 ** q) * np.hanning(90) * (1 if rng.random() < .5 else -1)
    ir /= np.sqrt((ir ** 2).sum(0)); x = (dry + .5 * np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1))[:N]
    for a, b in [(11.08, 11.215), (43.97, 44.035)]: i, j, f = int(a * SR), int(b * SR), 480; x[i:j] = 0; x[i - f:i] *= np.linspace(1, 0, f)[:, None]
    x = hp(x.T, 24).T; x = np.tanh(x * .8) / .8; x[-120:] *= np.linspace(1, 0, 120)[:, None]; assert np.isfinite(x).all(); sf.write(sys.argv[2], x / max(1, np.abs(x).max() / .97), SR, subtype='FLOAT'); print(len(E), 'cues, peak', round(float(np.abs(x).max()), 2))
