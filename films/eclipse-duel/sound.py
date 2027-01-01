"""Every sound in the film, synthesised from noise and oscillators. No music, no samples. events.json -> sfx.wav"""
import json, sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000; D = 45.0; HERE = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)
T = lambda d: np.arange(int(round(d * SR))) / SR
def N(d): return rng.standard_normal(int(round(d * SR)))
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def nz(x): return x / (np.abs(x).max() + 1e-9)
def E(d, tau, a=.002): t = T(d); return np.minimum(1, t / a) * np.exp(-t / tau)
def bell(d, pk=.5, s=.2): u = T(d) / d; return np.exp(-((u - pk) / s) ** 2) * np.minimum(1, (1 - u) * 20) * np.minimum(1, u * 20)
def sweep(f0, f1, d, tau=None):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t / (tau or d / 4)); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def svf(x, f, q):                                    # time-varying band-pass, in blocks
    y = np.zeros_like(x); lo = ba = 0.; g = 2 * np.sin(np.pi * np.clip(f, 20, 9000) / SR)
    for i in range(len(x)): lo += g[i] * ba; h = x[i] - lo - q * ba; ba += g[i] * h; y[i] = ba
    return y
def sparse(d, rate, tau=.002, lo=1500, hi=9000):     # random crackle
    x = np.zeros(int(round(d * SR))); k = rng.poisson(rate * d); i = rng.integers(0, max(1, len(x)), k); x[i] = rng.uniform(-1, 1, k) * rng.uniform(.2, 1, k) ** 2
    return bp(fftconvolve(x, np.exp(-T(tau * 8) / tau))[:len(x)], lo, hi)
def mix(*xs): n = max(map(len, xs)); y = np.zeros(n); [y.__setitem__(slice(0, len(x)), y[:len(x)] + x) for x in xs]; return y
def late(x, s): return np.concatenate([np.zeros(int(s * SR)), x])
def metal(d, base, tau, n=14, bright=1.0):           # inharmonic plate modes: resonance, not pitch
    t = T(d); y = np.zeros_like(t); r = [1, 1.47, 2.09, 2.56, 3.14, 3.87, 4.61, 5.43, 6.3, 7.17, 8.21, 9.37, 10.6, 12.1]
    for k in range(n): f = base * r[k] * (1 + rng.uniform(-.03, .03)); y += (f < 20000) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / (tau / (1 + k * .25))) * bright ** k / (1 + .25 * k)
    return nz(y)
def voice(d, f0, vow, rough, br, env):               # glottal source -> formants -> throat distortion
    n = int(round(d * SR)); u = np.linspace(0, 1, n); f = np.interp(u, *zip(*f0)); jit = lp(N(d), 30); jit /= jit.std() + 1e-9; sh = lp(N(d), 90); sh /= sh.std() + 1e-9
    f = f * (1 + .018 * jit); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1; src = np.tanh(2.2 * (saw + rough * np.sign(np.sin(np.pi * ph)) * .7)) * (1 + .35 * rough * sh) + br * N(d)
    y = np.zeros(n)
    for (fa, fb, bw, g) in vow: y += g * svf(src, np.linspace(fa, fb, n), bw)
    y = nz(y); y = np.tanh(y * (2 + 4 * rough)); return nz(hp(lp(y, 7500), 90)) * np.interp(u, *zip(*env))

def scream(d, k):
    hi = 1.15 if k else 1.0
    V = [(560, 900, .16, 1.0), (1000, 1350, .14, .9), (2500, 2850, .12, .75), (3500, 3700, .12, .5)]
    E1 = [(0, 0), (.04, .7), (.14, 1), (.72, .95), (.9, .6), (1, 0)]
    a = voice(d, [(0, 120), (.1, 235 * hi), (.3, 300 * hi), (.62, 275 * hi), (.85, 210), (1, 120)], V, .55 + .15 * k, .5, E1)
    b = voice(d, [(0, 62), (.1, 117 * hi), (.3, 149 * hi), (.62, 138 * hi), (1, 60)], [(400, 620, .2, 1), (900, 1100, .2, .7), (2300, 2500, .2, .4)], .9, .7, E1)
    return nz(a + .6 * b + .25 * bp(N(d), 1800, 6000) * np.interp(np.linspace(0, 1, len(a)), *zip(*E1)))
V_O = [(420, 380, .16, 1), (850, 780, .16, .7), (2300, 2200, .2, .3)]
def air(d, a, b, pk=.55): # blade displacing air
    u = np.linspace(0, 1, int(round(d * SR))); f = a + (b - a) * np.exp(-((u - pk) / .2) ** 2); return nz(svf(N(d), f, .35) * bell(d, pk, .19))
def thunder(d=3.2):
    t = T(d); rum = lp(N(d), 110) * (np.exp(-t / 1.1) * (1 + .7 * nz(lp(N(d), 5)))); cr = hp(N(d), 900) * np.exp(-t / .05); return nz(nz(rum) + .5 * cr + .5 * nz(lp(N(d), 420)) * np.exp(-t / .35))
def splash(d, g, sz):
    t = T(d); body = nz(bp(N(d), 250, 2600 - 900 * sz)) * np.minimum(1, t / .012) * np.exp(-t / (.13 + .22 * sz)); hiss = nz(hp(N(d), 2500)) * np.minimum(1, t / .03) * np.exp(-t / (.2 + .4 * sz)) * .55
    dr = np.zeros_like(t)
    for i in range(int(10 + 50 * sz)):
        s = rng.uniform(.08, d * .85); q = T(.035); f = rng.uniform(700, 2600); b = np.sin(2 * np.pi * (f * q + 9000 * q * q)) * np.exp(-q / .007); k = int(s * SR); dr[k:k + len(b)] += b[:len(dr) - k] * rng.uniform(.1, .5) * np.exp(-s / d)
    return nz(body + hiss + .5 * dr + sz * .9 * sweep(95, 38, d, .09) * np.exp(-t / .22))
def zap(d): t = T(d); b = np.sign(np.sin(2 * np.pi * np.cumsum(90 + 40 * nz(lp(N(d), 60))) / SR)); return nz((nz(hp(N(d), 1500)) * 1.0 + .5 * bp(b, 700, 7000)) * (np.abs(nz(lp(N(d), 120))) ** 1.3) * np.exp(-t / (d * .35)) + 1.6 * nz(hp(N(d), 2000)) * np.exp(-t / .006) + .6 * sparse(d, 260))
def fire(d, lo=60): u = T(d) / d; e = np.minimum(1, u * 8) * np.minimum(1, (1 - u) * 6); return nz((nz(bp(N(d), lo, 420)) * (1 + .6 * nz(lp(N(d), 9))) + .22 * nz(bp(N(d), 600, 3000)) * (1 + nz(lp(N(d), 14))) + .35 * sparse(d, 45, .003)) * e)
def wind(d, a=240, b=900): n = int(round(d * SR)); f = a + (b - a) * (.5 + .5 * nz(lp(N(d), .9))); return nz(svf(N(d), f, .5) * (.6 + .4 * nz(lp(N(d), 1.3))))
def stone(d, g=1): t = T(d); return nz(nz(bp(N(d), 120, 2200)) * np.exp(-t / .09) + 1.0 * sparse(d, 130, .006, 300, 3500) * np.exp(-t / (d * .35)) * 2.2 + .8 * sweep(120, 45, d, .05) * np.exp(-t / .12))
def sub(d, a=88, b=30, tau=.45): return sweep(a, b, d, .12) * E(d, tau, .004)
def cloth(d): return nz(bp(N(d), 300, 3200) * (np.abs(nz(lp(N(d), 24))) ** 1.5) * bell(d, .4, .25))

G = {  # type: (gain, reverb send, maker)
 'wind': (.20, .1, lambda e: wind(e['d'])), 'cosmos': (.10, .3, lambda e: nz(lp(N(e['d']), 90) * np.interp(T(e['d']), [0, 1.5, e['d']], [0, 1, 1]))), 'deep': (.16, .4, lambda e: nz(lp(N(e['d']), 70)) * bell(e['d'], .6, .35)),
 'step_far': (.30, 1.6, lambda e: nz(lp(metal(1.0, 130, .12), 900) + sub(1.0, 70, 40, .14))), 'step_iron': (.50, .5, lambda e: nz(1.2 * sub(.6, 110, 42, .11) + .45 * metal(.6, 310, .05) + .5 * nz(bp(N(.6), 200, 1800)) * E(.6, .03))),
 'step_light': (.22, .3, lambda e: nz(metal(.2, 1500, .02) + nz(hp(N(.2), 1200)) * E(.2, .012))), 'eye': (.12, .1, lambda e: nz(hp(N(.09), 3000)) * bell(.09, .3, .2)), 'cloth': (.24, .2, lambda e: cloth(.5)), 'mantle': (.55, .2, lambda e: nz(cloth(.5) + air(.5, 120, 700) * .8)),
 'stone': (.40, .5, lambda e: stone(1.0)), 'chip': (.22, .3, lambda e: nz(stone(.25) * E(.25, .05))), 'smash': (.75, .5, lambda e: nz(mix(stone(2.0), 1.1 * sub(2.0, 95, 32, .3), .8 * late(nz(sparse(1.6, 70, .008, 200, 2500)) * np.exp(-T(1.6) / .6), .15)))),
 'rush': (.38, .15, lambda e: nz(svf(N(e['d']), np.linspace(260, 1500, int(round(e['d'] * SR))), .5) * (T(e['d']) / e['d']) ** .7 * np.minimum(1, (1 - T(e['d']) / e['d']) * 12))), 'fall': (.38, .2, lambda e: nz(wind(e['d'], 500, 1600)) * (T(e['d']) / e['d'])),
 'swing_big': (.60, .25, lambda e: nz(air(e['d'] + .1, 110, 760) + .5 * air(e['d'] + .1, 60, 260) + .25 * air(e['d'] + .1, 500, 2600, .6))), 'swing_close': (.72, .1, lambda e: nz(air(e['d'], 140, 1500) + .7 * air(e['d'], 60, 300))), 'swing_fire': (.66, .3, lambda e: nz(air(e['d'] + .15, 120, 900) + .9 * fire(e['d'] + .15, 50) * bell(e['d'] + .15, .5, .25))),
 'metal_ring': (.20, .5, lambda e: metal(e['d'], 520, .3)), 'metal_groan': (.32, .4, lambda e: nz(svf(N(e['d']), 210 + 70 * np.sin(T(e['d']) * 5), .03) * bell(e['d'], .4, .3))), 'tap': (.50, .5, lambda e: nz(metal(.9, 880, .16) + .5 * sub(.9, 160, 80, .05))),
 'exhale': (.20, .05, lambda e: nz(bp(N(.16), 900, 5200)) * bell(.16, .25, .18)), 'breath': (.34, .1, lambda e: nz(svf(N(e['d']), np.linspace(500, 1500, int(round(e['d'] * SR))), .5)) * bell(e['d'], .6, .3)),
 'growl': (.42, .2, lambda e: voice(e['d'] + .1, [(0, 70), (.4, 98), (1, 66)], V_O, 1.0, .5, [(0, 0), (.2, 1), (.7, .8), (1, 0)])), 'grunt': (.46, .2, lambda e: voice(.3, [(0, 190), (.2, 165), (1, 80)], [(620, 480, .16, 1), (1150, 950, .16, .7), (2500, 2400, .2, .35)], .7, .5, [(0, 0), (.06, 1), (.4, .6), (1, 0)])),
 'scream': (1.0, .45, lambda e: scream(e['d'], e['k'])), 'launch': (.72, .4, lambda e: nz(sub(1.2, 130, 34, .25) + .8 * stone(1.2) + .5 * air(1.2, 100, 900, .25))), 'flash': (.34, .4, lambda e: nz(nz(hp(N(.25), 2500)) * E(.25, .03) + air(.25, 900, 5200, .25))),
 'saber': (.44, .5, lambda e: nz(metal(.8, 1750, .11) * .8 + air(.8, 1200, 5600, .08) * .9)), 'rip': (.34, .1, lambda e: nz(hp(N(.16), 1400) * np.abs(nz(lp(N(.16), 180))) * bell(.16, .4, .25))), 'feathers': (.17, .3, lambda e: nz(bp(N(e['d']), 700, 3600) * (np.abs(np.sin(2 * np.pi * 13 * T(e['d']) + 2 * nz(lp(N(e['d']), 4)))) ** 4) * bell(e['d'], .35, .3))),
 'clash': (1.0, .8, lambda e: nz(1.5 * sub(3.0, 120, 27, .6) + .9 * metal(3.0, 268, .75, bright=.97) + .6 * metal(3.0, 611, .4) + 1.1 * nz(hp(N(3.0), 500)) * E(3.0, .045) + .6 * nz(lp(N(3.0), 500)) * E(3.0, .25))),
 'thunder': (.55, .5, lambda e: thunder()), 'boom': (.72, .5, lambda e: nz(sub(2.0, 75, 24, .55) + .5 * nz(lp(N(2.0), 200)) * E(2.0, .4))), 'splash': (.40, .3, lambda e: splash(1.0, 1, .35)), 'splash_step': (.24, .2, lambda e: splash(.45, 1, .05)), 'splash_huge': (.70, .5, lambda e: splash(2.4, 1, 1.0)),
 'skid': (.28, .2, lambda e: nz(bp(N(e['d']), 700, 5000)) * np.exp(-T(e['d']) / .3)), 'drips': (.26, .5, lambda e: drips(e['d'], 22)), 'drop': (.34, 1.2, lambda e: drips(.3, 1)), 'rain': (.36, .4, lambda e: nz(nz(hp(N(e['d']), 1800)) * np.exp(-T(e['d']) / .6) * .6 + drips(e['d'], 90))),
 'aura': (.24, .5, lambda e: nz((nz(svf(N(e['d']), 1400 + 500 * np.sin(T(e['d']) * 9), .25)) + .7 * sparse(e['d'], 90)) * bell(e['d'], .55, .3))), 'zap': (.50, .4, lambda e: zap(.4)), 'zap_big': (.66, .4, lambda e: zap(e['d'] + .25)),
 'fire_up': (.48, .3, lambda e: nz(fire(e['d']) * (T(e['d']) / e['d']) ** 1.5)), 'fire': (.34, .3, lambda e: fire(e['d'])), 'fire_spin': (.5, .3, lambda e: nz(fire(e['d']) * (.45 + .55 * np.sin(2 * np.pi * 2 * T(e['d'])) ** 2))), 'ignite': (.72, .5, lambda e: nz(mix(sub(1.6, 90, 28, .4), fire(1.6) * E(1.6, .6, .05) * 1.3, air(1.6, 90, 800, .1)))),
 'heart': (.34, .1, lambda e: nz(mix(sub(.3, 75, 42, .06), late(sub(.3, 65, 40, .05) * .7, .13)))), 'hush': (.13, .3, lambda e: wind(e['d'], 300, 600) * bell(e['d'], .4, .4)), 'suck': (.55, .2, lambda e: nz(svf(N(e['d']), np.linspace(200, 3200, int(round(e['d'] * SR))), .4) * (T(e['d']) / e['d']) ** 3)),
 'explosion': (1.0, .6, lambda e: nz(mix(1.6 * sub(3.0, 90, 22, .9), 1.1 * nz(lp(N(3.0), 700)) * E(3.0, .7, .01), .8 * nz(bp(N(3.0), 500, 7000)) * E(3.0, .5, .004)))), }
def drips(d, n):
    y = np.zeros(int(round(d * SR)) + SR // 10)
    for i in range(n): s = rng.uniform(0, d * .9) if n > 1 else .005; q = T(.07); f = rng.uniform(600, 1900); b = np.sin(2 * np.pi * (f * q + 7000 * q * q)) * np.exp(-q / .013) * rng.uniform(.3, 1); k = int(s * SR); y[k:k + len(b)] += b
    return nz(y[:int(round(d * SR))])
def ir(d, tau, lo):
    t = T(d); return np.stack([lp(N(d), lo) * np.exp(-t / tau) * np.minimum(1, t / .008) for _ in range(2)]) * .02

ev = json.load(open(f'{HERE}/events.json')); M = int(D * SR); dry = np.zeros((2, M + SR * 5)); wet = [np.zeros((2, M + SR * 5)) for _ in range(2)]; missing = set()
CUT = 43.42
bad = []
for e in {e['type']: e for e in ev if e['type'] in G}.values():
    try: assert np.isfinite(G[e['type']][2](e)).all(), 'nan'
    except Exception as q: bad.append((e['type'], str(q)))
assert not bad, bad
for e in ev:
    if e['type'] == 'silence': continue
    if e['type'] not in G: missing.add(e['type']); continue
    g, snd, f = G[e['type']]; x = np.asarray(f(e)) * g * e['g'] * .5; i = int(round(e['t'] * SR)); p = np.clip(e['pan'], -1, 1); L, Rr = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
    if e['t'] < CUT: x = x[:max(0, int(CUT * SR) - i)]
    x = x.copy(); k = min(240, len(x)); x[len(x) - k:] *= np.linspace(1, 0, k); n = min(len(x), dry.shape[1] - i); s = np.stack([x[:n] * L, x[:n] * Rr]); dry[:, i:i + n] += s; wet[e['t'] >= 21.6][:, i:i + n] += s * snd
assert not missing, missing
city, cosm = ir(1.6, .35, 3800), ir(3.5, 1.0, 2800); y = dry.copy()
for w, h in zip(wet, (city, cosm)):
    for c_ in range(2): y[c_] += fftconvolve(w[c_], h[c_])[:y.shape[1]]
y = y[:, :M]; t = np.arange(M) / SR
duck = np.interp(t, [0, 43.40, 43.43, 43.495, 43.5, 43.86, 43.875, 43.985, 44.0, 45], [1, 1, .0, .0, 1, 1, .06, .06, 1, 1]); y *= duck
env = np.sqrt(lp(np.mean(y ** 2, 0), 12).clip(0)) + 1e-6; y *= (1 / (1 + (env / .16) ** 2) ** .28)       # glue, keeps quiet passages quiet
y = np.tanh(y * 1.15); y *= .89 / np.abs(y).max(); k = 240; y[:, -k:] *= np.linspace(1, 0, k)                       # hard cut, click-free
assert np.isfinite(y).all()
sf.write(sys.argv[1], y.T.astype(np.float32), SR, subtype='FLOAT')
print('events', len(ev)); print('rms/s', ' '.join(f'{20*np.log10(np.sqrt(np.mean(y[:, i*SR:(i+1)*SR]**2))+1e-9):.0f}' for i in range(45)))
