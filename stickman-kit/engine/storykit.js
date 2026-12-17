// Story helpers: poses, key interpolation, walks, emotion tracks.
import { BASE, safe } from '../rig/rig.js';
import { EMO } from '../face/face.js';
export { safe };

const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const smooth = t => t * t * (3 - 2 * t);
export const seg = (f, a, b) => Math.min(1, Math.max(0, (f - a) / (b - a)));

export function keyPose(over = {}) { return { ...BASE, ...over }; }
// actor state: world x, z, facing F (+1 right / -1 left), pose overrides
export function mk(x, z, F, over = {}, extra = {}) { return { x, z, F, p: keyPose(over), ...extra }; }
export function blend(a, b, t) {
  const o = {};
  for (const k in a) { const u = a[k], v = b[k] ?? u; o[k] = Array.isArray(u) ? u.map((q, i) => lerp(q, v[i], t)) : typeof u === 'number' ? lerp(u, v, t) : (t < 0.5 ? u : v); }
  for (const k in b) if (!(k in o)) o[k] = b[k];
  return o;
}
// key-pose interpolation; a key may carry `hop` (metres) for an arc between it and the next key
export function keys(f, ks, base = BASE, ez = ease) {
  const P = ks.map(([fr, o]) => [fr, { ...base, ...o }]);
  if (f <= P[0][0]) return P[0][1];
  for (let i = 0; i < P.length - 1; i++) {
    const [f0, p0] = P[i], [f1, p1] = P[i + 1];
    if (f <= f1) { const t = (f - f0) / Math.max(1, f1 - f0), out = blend(p0, p1, ez(t)); if (p0.hop) out.y = (out.y || 0) + Math.sin(t * Math.PI) * p0.hop; return out; }
  }
  return P[P.length - 1][1];
}
// procedural walk: phase follows distance travelled, so feet don't slide
export function walker(f, f0, f1, x0, x1, opts = {}) {
  const { stride = 1.25, amt = 1, over = {}, ez = t => t } = opts;
  const t = ez(seg(f, f0, f1)), x = lerp(x0, x1, t);
  const ph = Math.abs(x - x0) / stride * 2 * Math.PI, s = Math.sin(ph), c = Math.cos(ph);
  const a = f >= f1 ? 0 : amt;
  return {
    x, p: keyPose({
      lean: 6 * a, y: Math.abs(c) * 0.035 * a,
      lN: [24 * s * a, Math.max(0, 38 * Math.sin(ph + 1.9)) * a + 4], lF: [-24 * s * a, Math.max(0, 38 * Math.sin(ph + 1.9 + Math.PI)) * a + 4],
      aN: [-22 * s * a, 18 + 10 * a], aF: [22 * s * a, 18 + 10 * a], ...over,
    }),
  };
}
// facing flips: segs = [[frame, F], ...]
export function segments(f, segs) { let F = segs[0][1]; for (const [fr, v] of segs) if (f >= fr) F = v; return F; }
export function makeEmotionTrack(track, blinks = []) {
  return f => {
    let i = 0; while (i < track.length - 1 && f >= track[i + 1][0]) i++;
    const cur = EMO[track[i][1]], prev = i > 0 ? EMO[track[i - 1][1]] : cur, t = smooth(Math.max(0, Math.min(1, (f - track[i][0]) / 6)));
    const e = {}; for (const k in cur) e[k] = lerp(prev[k], cur[k], t);
    for (const b of blinks) { const d = f - b; if (d >= 0 && d < 5) e.eye *= [0.4, 0.05, 0.05, 0.4, 0.8][d]; }
    return e;
  };
}
