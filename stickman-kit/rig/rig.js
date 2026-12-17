// Stick rig: forward kinematics + hand-inked body drawing on a 2D card canvas.
// Card-local units are metres: x = forward (along facing), y = up, feet on y = 0.
import { drawHead } from '../face/face.js';

export const CARD_M = 2.8, CARD_PX = 1024, PPM = CARD_PX / CARD_M, GROUND_PX = 1004;
export const INK = '#1c1510';
const D2R = Math.PI / 180;
const dir = a => [Math.sin(a * D2R), -Math.cos(a * D2R)];
const lerp = (a, b, t) => a + (b - a) * t;

// pose: angles in degrees. arms [shoulder, elbow] from straight down, + = forward/up.
// legs [hip, knee]; knee bends the shin backwards. y = extra lift (hop), squash = vertical scale.
export const BASE = { lean: 2, head: 0, y: 0, squash: 1, look: 0.6, aN: [10, 12], aF: [-8, 10], lN: [5, 3], lF: [-5, 3], hN: 'fist', hF: 'fist' };

export function solve(p, scale = 1) {
  const pel0 = [0, 0.86];
  const leg = (h, k) => { const a = dir(h), b = dir(h - k); const kn = [a[0] * 0.43, 0.86 + a[1] * 0.43]; return [kn, [kn[0] + b[0] * 0.43, kn[1] + b[1] * 0.43]]; };
  const [kN, fN] = leg(...p.lN), [kF, fF] = leg(...p.lF);
  const lift = -Math.min(fN[1], fF[1]) + (p.y || 0);
  const up = v => [v[0], v[1] + lift];
  const pel = up(pel0), L = p.lean * D2R;
  const neck = [pel[0] + Math.sin(L) * 0.5, pel[1] + Math.cos(L) * 0.5];
  const H = (p.lean + p.head) * D2R;
  const head = [neck[0] + Math.sin(H) * 0.2, neck[1] + Math.cos(H) * 0.2];
  const sh = [neck[0] - Math.sin(L) * 0.04, neck[1] - Math.cos(L) * 0.04];
  const arm = ([s, e]) => { const a = dir(s + p.lean * 0.5), b = dir(s + e + p.lean * 0.5); const el = [sh[0] + a[0] * 0.3, sh[1] + a[1] * 0.3]; return [el, [el[0] + b[0] * 0.28, el[1] + b[1] * 0.28], s + e + p.lean * 0.5]; };
  const [eN, hN, angN] = arm(p.aN), [eF, hF, angF] = arm(p.aF);
  const S = v => [v[0] * scale, v[1] * scale * (p.squash || 1)];
  const o = { pel, neck, head, sh, kN: up(kN), fN: up(fN), kF: up(kF), fF: up(fF), eN, hN, eF, hF };
  for (const k in o) o[k] = S(o[k]);
  o.angN = angN; o.angF = angF; o.headR = 0.165 * scale;
  return o;
}
// clamp joints to plausible ranges (keeps limbs at bone length by construction)
export function safe(p) {
  const c = (v, a, b) => Math.max(a, Math.min(b, v));
  return { ...p, lN: [c(p.lN[0], -60, 110), c(p.lN[1], 0, 150)], lF: [c(p.lF[0], -60, 110), c(p.lF[1], 0, 150)], aN: [p.aN[0], c(p.aN[1], -20, 165)], aF: [p.aF[0], c(p.aF[1], -20, 165)] };
}

// ---------- ink strokes with "boil" ----------
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function stroke(ctx, pts, w, color = INK, seed = 1, wob = 1.4) {
  const r = rng(seed);
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w;
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const jx = (r() - 0.5) * wob, jy = (r() - 0.5) * wob; i ? ctx.lineTo(x + jx, y + jy) : ctx.moveTo(x + jx, y + jy); });
  ctx.stroke();
}
export function sub(pts, k = 4) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k; o.push([lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]); }
  o.push(pts[pts.length - 1]); return o;
}
export function blob(ctx, pts, fill, w, seed) {
  ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
  stroke(ctx, sub([...pts, pts[0]], 3), w, INK, seed, 1.6);
}
export function circ(cx, cy, r, n = 28, sx = 1, sy = 1) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy]); } return o; }
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }

// card-local metres -> canvas px
export function toPx(v, F) { return [CARD_PX / 2 + v[0] * PPM * F, GROUND_PX - v[1] * PPM]; }

// ---------- full character ----------
// opts: {facing, f, talk, emo, cap, frazzle, soot, gaze}
export function drawCharacter(ctx, spec, p, opts) {
  const F = opts.facing || 1, f = opts.f || 0, sc = spec.scale || 1;
  const sk = solve(safe(p), sc);
  const P = v => toPx(v, F);
  const W = 9.5 * sc;
  const boil = Math.floor(f / 3) * 97;
  const sd = k => boil + k * 131 + (spec.seed || 0);
  const skin = spec.skin || '#fbf1e1';
  const limb = (a, b, c, col, k, w = W) => { if (col) stroke(ctx, sub([P(a), P(b), P(c)], 5), w * 2.0, col, sd(k + 50), 0.6); stroke(ctx, sub([P(a), P(b), P(c)], 5), w, INK, sd(k), 1.5); };
  const hand = (pt, shape, ang, k) => {
    const [x, y] = P(pt), r = 0.052 * PPM * sc;
    ctx.save(); ctx.translate(x, y); ctx.rotate((F > 0 ? ang : -ang) * D2R);
    if (shape === 'palm') {
      blob(ctx, circ(0, r * 0.9, r * 1.25, 16, 0.95, 1.15), skin, W * 0.7, sd(k));
      for (let i = -1.5; i <= 1.5; i += 1) stroke(ctx, [[i * r * 0.55, r * 1.6], [i * r * 0.62, r * 2.7]], W * 0.75, INK, sd(k + i * 3));
      stroke(ctx, [[-r * 1.1, r * 0.6], [-r * 2.0, r * 0.2]], W * 0.75, INK, sd(k + 9));
    } else if (shape === 'point') {
      blob(ctx, circ(0, 0, r, 14), skin, W * 0.7, sd(k)); stroke(ctx, [[0, r * 0.6], [0, r * 2.6]], W * 0.8, INK, sd(k + 3));
    } else if (shape === 'pinch') {
      blob(ctx, circ(0, 0, r * 0.85, 14), skin, W * 0.7, sd(k));
      stroke(ctx, [[0, r * 0.6], [-r * 0.45, r * 1.9]], W * 0.7, INK, sd(k + 4)); stroke(ctx, [[0, r * 0.6], [r * 0.45, r * 1.9]], W * 0.7, INK, sd(k + 5));
    } else if (shape !== 'none') blob(ctx, circ(0, 0, r, 14), skin, W * 0.7, sd(k));
    ctx.restore();
  };
  // far side
  limb(sk.pel, sk.kF, sk.fF, spec.pants && shade(spec.pants, 0.82), 1);
  foot(ctx, P(sk.fF), F, W, sd(2), spec.shoe);
  limb(sk.sh, sk.eF, sk.hF, spec.shirt && shade(spec.shirt, 0.82), 3, W * 0.95);
  hand(sk.hF, p.hF, sk.angF, 4);
  if (spec.bag) bag(ctx, P(sk.eF), W, sd(70), spec.bag);
  // torso & clothes
  const L = p.lean * D2R, tn = [Math.cos(L), -Math.sin(L)];
  const at = (t, side) => { const b = [lerp(sk.pel[0], sk.neck[0], t), lerp(sk.pel[1], sk.neck[1], t)]; return [b[0] + tn[0] * side * sc, b[1] + tn[1] * side * sc]; };
  if (opts.gown || spec.gown) blob(ctx, [at(0.95, -0.15), at(0.95, 0.15), [sk.pel[0] + 0.25 * sc, sk.pel[1] - 0.42 * sc], [sk.pel[0] - 0.25 * sc, sk.pel[1] - 0.42 * sc]].map(P), opts.gown || spec.gown, W * 0.9, sd(9));
  if (spec.skirt) { const t0 = at(0.12, 0); blob(ctx, [[t0[0] - 0.12 * sc, t0[1]], [t0[0] + 0.12 * sc, t0[1]], [sk.pel[0] + 0.24 * sc, sk.pel[1] - 0.4 * sc], [sk.pel[0] - 0.24 * sc, sk.pel[1] - 0.4 * sc]].map(P), spec.skirt, W * 0.9, sd(10)); }
  if (spec.shirt && !opts.gown) {
    const w0 = spec.waist || 0.12, w1 = spec.chest || 0.15;
    blob(ctx, [at(0.02, -w0), at(0.02, w0), at(0.62, w1), at(0.97, w1 * 0.8), at(0.97, -w1 * 0.8), at(0.62, -w1)].map(P), spec.shirt, W * 0.9, sd(11));
    if (spec.plaid) for (let i = 1; i < 4; i++) stroke(ctx, [P(at(i / 4.3, -w0 * 0.95)), P(at(i / 4.3, w0 * 0.95))], W * 0.35, shade(spec.shirt, 0.62), sd(20 + i), 0.8);
    if (spec.buttons) for (let i = 1; i < 4; i++) { const b = P(at(0.2 + i * 0.18, 0.02)); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(b[0], b[1], W * 0.4, 0, 7); ctx.fill(); }
  } else if (!opts.gown) stroke(ctx, sub([P(sk.pel), P(sk.neck)], 5), W, INK, sd(13));
  // near leg
  limb(sk.pel, sk.kN, sk.fN, spec.pants, 14);
  foot(ctx, P(sk.fN), F, W, sd(15), spec.shoe);
  // head
  drawHead(ctx, spec, sk, p, opts, P, W, sd, F);
  if (spec.pearls) {
    const nk = P(sk.neck);
    for (let i = -3; i <= 3; i++) { ctx.fillStyle = '#fffaf2'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(nk[0] + i * W * 1.05, nk[1] + 24 - i * i * 0.4, W * 0.5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (spec.cross) { const x = nk[0], y = nk[1] + 38; stroke(ctx, [[x, y], [x, y + 26]], 5, '#c99a2e', 1, 0.2); stroke(ctx, [[x - 9, y + 8], [x + 9, y + 8]], 5, '#c99a2e', 2, 0.2); }
  }
  // near arm on top
  limb(sk.sh, sk.eN, sk.hN, spec.shirt && !opts.gown ? spec.shirt : (opts.gown || null), 16, W * 0.95);
  hand(sk.hN, p.hN, sk.angN, 17);
  return sk;
}
function foot(ctx, [x, y], F, W, seed, col) { stroke(ctx, [[x - 6 * F, y + 2], [x + 30 * F, y + 3]], W * 1.25, col || INK, seed, 0.8); }
function bag(ctx, [x, y], W, seed, col) {
  stroke(ctx, [[x - 20, y + 6], [x, y - 4], [x + 20, y + 6]], 6, INK, seed);
  blob(ctx, [[x - 36, y + 6], [x + 36, y + 6], [x + 42, y + 64], [x - 42, y + 64]], col, W * 0.7, seed + 1);
  ctx.fillStyle = '#e3c15a'; ctx.fillRect(x - 6, y + 14, 12, 10);
}
