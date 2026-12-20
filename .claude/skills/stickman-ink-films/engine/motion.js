// engine/motion.js — MOTION PRIMITIVES (Dec 2026), deterministic from the frame number only.
// Ideas taken from Remotion (everything is a function of the frame: interpolate / spring / seeded random / stagger)
// and from Emil Kowalski's design engineering (custom ease curves, never appear from scale 0, exits faster than
// entrances, ease-out for things that arrive, ease-in-out for things that travel, linear only for endless rotation).
// Pure ES module, no three.js: usable in story.js, main.js, comic.js and in node for tests.
//
//   import { interpolate, spring, springEase, EASE, cubicBezier, random, stagger, enter, presence, secs } from '../../engine/motion.js';
//   interpolate(f, [30, 45, 90], [0, 1.2, 1], {easing:EASE.out})   // multi-point, clamped by default
//   spring(f, 30, {damping:12})                                      // 0 → 1 from frame 30, light overshoot
//   const {scale, alpha} = presence(f, f0, f1)                       // overlay in: 0.94→1 + fade (ease-out), out: faster
//   random('crowd', i)                                               // seeded, same value on every render and every resume
//   f0 + stagger(i, 2)                                               // offset item i by 2 frames
// Docs: docs/MOTION.md.

export const FPS = 30;
export const secs = (s, fps = FPS) => Math.round(s * fps);              // write timing in seconds, not in raw frames
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---- cubic-bezier easing (same maths as CSS) -------------------------------------------------------------------
export function cubicBezier(x1, y1, x2, y2) {
  const ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1;
  const ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-6) break; if (Math.abs(d) < 1e-6) break; t -= e / d; }
    let lo = 0, hi = 1; if (Math.abs(X(t) - x) > 1e-5) { t = x; for (let i = 0; i < 30; i++) { if (X(t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } }
    return Y(t);
  };
}

// ---- springs -----------------------------------------------------------------------------------------------
// spring(f, f0, {fps, damping, stiffness, mass, from, to, overshootClamp}) — physical spring (same parameters as Remotion's).
// With stiffness 100, mass 1: damping 20 = critically damped (no bounce, ~0.6 s); 12 = light bounce (~10 %); 6 = cartoon wobble.
// Larger damping is SLOWER (overdamped), not smoother. For a fixed-length segment use springEase / EASE.spring instead.
export function spring(f, f0 = 0, o = {}) {
  const fps = o.fps || FPS, m = o.mass ?? 1, k = o.stiffness ?? 100, c = o.damping ?? 10, from = o.from ?? 0, to = o.to ?? 1;
  const t = (f - f0) / fps; if (t <= 0) return from;
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m));
  let x;                                                                 // x: progress 0 → 1
  if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); x = 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); }
  else if (z === 1) x = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  else { const r1 = -w0 * (z - Math.sqrt(z * z - 1)), r2 = -w0 * (z + Math.sqrt(z * z - 1)); x = 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1); }
  if (o.overshootClamp) x = Math.min(1, x);
  return from + (to - from) * x;
}
// springEase(zeta) -> an easing t∈[0,1] → progress that settles exactly at t = 1 (for key segments of fixed length).
// zeta 1 = critically damped (no overshoot, fast settle); 0.55 = one soft overshoot (~6 %); 0.35 = cartoon bounce.
export function springEase(zeta = 0.55) {
  const w = 4.6 / Math.max(0.2, zeta), wd = w * Math.sqrt(Math.max(1e-4, 1 - zeta * zeta));
  const raw = t => zeta >= 1 ? 1 - Math.exp(-w * t) * (1 + w * t) : 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  const end = raw(1);
  return t => { t = clamp(t, 0, 1); return raw(t) + (1 - end) * t * t * t; };   // tiny correction so it lands on 1 exactly
}

// ---- easing table ------------------------------------------------------------------------------------------
// Use: out = arrivals (a pose landing, an overlay popping in) · inOut = travel (a hand crossing the body, a prop
// moving across the frame) · drawer = long smooth glide · in = only for things LEAVING fast (exits, falls).
// lin = only for endless rotation / scrolling. spring/springSoft/bounce = arrivals with weight (overshoot then settle).
export const EASE = {
  lin: t => t,
  out: cubicBezier(0.23, 1, 0.32, 1),          // strong ease-out (Emil)
  inOut: cubicBezier(0.77, 0, 0.175, 1),       // strong ease-in-out (Emil)
  drawer: cubicBezier(0.32, 0.72, 0, 1),       // Vaul drawer glide
  in: cubicBezier(0.55, 0, 1, 0.45),           // exits only
  css: cubicBezier(0.25, 0.1, 0.25, 1),        // CSS 'ease' (small colour / light changes)
  spring: springEase(0.55), springSoft: springEase(0.75), bounce: springEase(0.35), settle: springEase(1),
};

// ---- interpolate (Remotion-style) ----------------------------------------------------------------------------
// interpolate(x, [x0,x1,...], [y0,y1,...], {easing, clamp:true|false, extrapolateLeft, extrapolateRight})
export function interpolate(x, inR, outR, o = {}) {
  const n = inR.length, ease = typeof o.easing === 'string' ? EASE[o.easing] : (o.easing || EASE.lin);
  const cl = o.clamp !== false, L = o.extrapolateLeft || (cl ? 'clamp' : 'extend'), R = o.extrapolateRight || (cl ? 'clamp' : 'extend');
  if (x <= inR[0] && L === 'clamp') return outR[0];
  if (x >= inR[n - 1] && R === 'clamp') return outR[n - 1];
  let i = 0; while (i < n - 2 && x > inR[i + 1]) i++;
  const t = (x - inR[i]) / Math.max(1e-9, inR[i + 1] - inR[i]);
  const e = t < 0 || t > 1 ? t : ease(t);
  return outR[i] + (outR[i + 1] - outR[i]) * e;
}

// ---- seeded randomness (never Math.random in a film: a resumed render would get other values) -------------------
export function random(...seed) {
  let h = 2166136261 >>> 0; const s = seed.join('|');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function rng(seed) { let i = 0; return () => random(seed, i++); }   // a stream: const R = rng('floor'); R(), R(), ...

// stagger(i, step=2, max=12): frame offset for item i of a group (30–60 ms per item, whole group ≲ 0.4 s)
export const stagger = (i, step = 2, max = 12) => Math.min(max, Math.round(i * step));

// ---- presence of an overlay / prop / caption ---------------------------------------------------------------------
// enter(f, f0, dur=7, from=0.94): {scale, alpha, t} — arrives from 94 % (never from 0) with ease-out or a spring.
export function enter(f, f0, dur = 7, o = {}) {
  const t = clamp((f - f0) / Math.max(1, dur), 0, 1), from = o.from ?? 0.94;
  const e = (o.spring ? EASE.spring : EASE.out)(t);
  return { t, alpha: clamp(EASE.out(Math.min(1, t * 1.6)), 0, 1), scale: from + (1 - from) * e };
}
// exit(f, f1, dur=5, to=0.96): leaving is faster and simpler than arriving (ease-in, no bounce).
export function exit(f, f1, dur = 5, o = {}) {
  const t = clamp((f1 - f) / Math.max(1, dur), 0, 1), to = o.to ?? 0.96;
  return { t, alpha: EASE.out(t), scale: to + (1 - to) * EASE.out(t) };
}
// presence(f, f0, f1, {fin=7, fout=5, from, spring}) -> {scale, alpha, on}: enter and exit combined.
export function presence(f, f0, f1, o = {}) {
  if (f < f0 || f > f1) return { scale: o.from ?? 0.94, alpha: 0, on: false };
  const a = enter(f, f0, o.fin ?? 7, o), b = exit(f, f1, o.fout ?? 5, o);
  return { scale: a.scale * b.scale, alpha: a.alpha * b.alpha, on: true };
}
