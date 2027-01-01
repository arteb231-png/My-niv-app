// Core: maths, seeded noise, travelling camera, brush line, dry-brush stamps.
// ?style=ink  Chinese ink wash · ?style=pixel  16-bit pixel art · default: cel
export const MODE = new URLSearchParams(location.search).get('style') || 'cel', INK = MODE === 'ink', PIX = MODE === 'pixel';
export const W = 1920, H = 1080, TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const eo = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
export const ei = (t, p = 3) => Math.pow(clamp(t), p);
export const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const back = (t, s = 1.8) => { t = clamp(t) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
export const h2 = (a, b) => hash(a * 1.37 + b * 57.31);
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const vn = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
export const sn = x => vn(x) * 2 - 1;

// vectors
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const nrm = a => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };
export const l3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rotAx = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };

// keyframes: [[t, value(number|array), ease?], ...]
export function kf(t, K) {
  if (t <= K[0][0]) return K[0][1];
  const n = K.length; if (t >= K[n - 1][0]) return K[n - 1][1];
  let i = 0; while (t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], u = (b[2] || ss)((t - a[0]) / (b[0] - a[0]));
  return typeof a[1] === 'number' ? lerp(a[1], b[1], u) : a[1].map((v, j) => lerp(v, b[1][j], u));
}
export const lin = t => t;

// colours: arrays 0..255
const hc = new Map();
export const VERM = [176, 46, 34], g1 = v => [v, v, v];      // ink: the one red; a tone
const REDS = new Set(['#c90f2b', '#c4102a', '#c70f30']);      // wounds, and a single impact drawing
const tone = a => { const [r, g, b] = a; if (r === 176 && g === 46 && b === 34) return a; if (Math.abs(r - g) < 13 && Math.abs(g - b) < 13) { const v = (r + g + b) / 3; return [v, v, v]; } const L = .3 * r + .59 * g + .11 * b, v = L > 228 ? 255 : 255 * Math.pow(L / 255, .78); return [v, v, v]; };
export const c = h => { let v = hc.get(h); if (!v && INK && REDS.has(h)) { v = VERM; hc.set(h, v); } if (!v) { v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); hc.set(h, v); } return v; };
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (a, o = 1) => { if (INK) a = tone(a); return `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${o})`; };
export const jit = (a, k, s) => { const d = (hash(s) - .5) * k; return [clamp(a[0] + d, 0, 255), clamp(a[1] + d * .9, 0, 255), clamp(a[2] + d * .8, 0, 255)]; };

// ---- camera -------------------------------------------------------------
export class Cam {
  constructor(pos, tgt, roll = 0, fov = 60, k = .1) {
    this.pos = pos; this.f = nrm(sub(tgt, pos));
    let up = Math.abs(this.f[1]) > .985 ? [0, 0, 1] : [0, 1, 0];
    let r = nrm(cross(this.f, up)), u = cross(r, this.f);
    const a = roll * D2R, cs = Math.cos(a), sn_ = Math.sin(a);
    this.r = add(mul(r, cs), mul(u, sn_)); this.u = add(mul(u, cs), mul(r, -sn_));
    this.fov = fov; this.F = (H / 2) / Math.tan(fov * D2R / 2); this.k = k; this.roll = a;
    this.near = .12; this.mir = false; this.wy = 0; this.warp = null; this.sx = 0; this.sy = 0;
  }
  v(p) { const y = this.mir ? 2 * this.wy - p[1] : p[1]; const d = [p[0] - this.pos[0], y - this.pos[1], p[2] - this.pos[2]]; return [dot(d, this.r), dot(d, this.u), dot(d, this.f)]; }
  vd(d) { if (this.mir) d = [d[0], -d[1], d[2]]; return [dot(d, this.r), dot(d, this.u), dot(d, this.f)]; }
  pv(v) {
    const z = v[2] < .0199 ? this.near : v[2];
    let x = v[0] / z * this.F, y = -v[1] / z * this.F;
    const q = 1 / Math.sqrt(1 + 2 * this.k * (x * x + y * y) / (960 * 960)); x *= q; y *= q;
    let X = x + W / 2 + this.sx, Y = y + H / 2 + this.sy; const w = this.warp;
    if (w) { const dx = X - w.x, dy = Y - w.y, al = dx * w.ux + dy * w.uy, pe = -dx * w.uy + dy * w.ux; const a2 = al * w.st + (w.sk || 0) * al * Math.abs(al), p2 = pe * w.pq; X = w.x + a2 * w.ux - p2 * w.uy; Y = w.y + a2 * w.uy + p2 * w.ux; }
    return [X, Y, this.F / z * q, v[2]];
  }
  p(p) { return this.pv(this.v(p)); }
  dir(az, el) { const ce = Math.cos(el); return this.vd([Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce]); }
  // near-clipped projected polygon
  poly(pts, sub_ = 1) {
    let v = pts.map(p => this.v(p)); const n = .02; let out = [], any = false;
    for (let i = 0; i < v.length; i++) {
      const a = v[i], b = v[(i + 1) % v.length], ia = a[2] > n, ib = b[2] > n;
      if (ia) { out.push(a); any = true; }
      if (ia !== ib) { const t = (n - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), n]); }
    }
    if (!any || out.length < 3) return null;
    if (sub_ > 1) { const o = []; for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; for (let j = 0; j < sub_; j++) o.push(l3(a, b, j / sub_)); } out = o; }
    return out.map(q => this.pv(q));
  }
  line(pts) { // polyline, clipped by dropping/behind splitting; returns longest visible run
    const n = this.near * 1.5; let best = [], cur = [];
    for (let i = 0; i < pts.length; i++) {
      const a = this.v(pts[i]);
      if (a[2] > n) { if (!cur.length && i) { const b = this.v(pts[i - 1]); const t = (n - a[2]) / (b[2] - a[2]); cur.push(this.pv([lerp(a[0], b[0], t), lerp(a[1], b[1], t), n])); } cur.push(this.pv(a)); }
      else { if (cur.length) { const b = this.v(pts[i - 1]); const t = (n - a[2]) / (b[2] - a[2]); cur.push(this.pv([lerp(a[0], b[0], t), lerp(a[1], b[1], t), n])); if (cur.length > best.length) best = cur; cur = []; } }
    }
    return cur.length > best.length ? cur : best;
  }
  // screen direction of a world vector (light etc.)
  sdir(d) { const v = this.vd(d); const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, -v[1] / l, v[2]]; }
}
export const onScreen = (p, m = 200) => p && p.some(q => q[0] > -m && q[0] < W + m && q[1] > -m && q[1] < H + m);
export const offAll = p => { let a = 1, b = 1, d = 1, e = 1; for (const q of p) { if (q[0] > -40) a = 0; if (q[0] < W + 40) b = 0; if (q[1] > -40) d = 0; if (q[1] < H + 40) e = 0; } return a || b || d || e; };

// ---- 2D drawing ------------------------------------------------------------
export let X = null; export const setX = x => { const o = X; X = x; return o; };
export const B = { n: 0, amp: 1 };                 // boil: drawing number, amplitude

export function path(pts, smooth = false) {
  X.beginPath(); const n = pts.length;
  if (!smooth) { X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) X.lineTo(pts[i][0], pts[i][1]); X.closePath(); return; }
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const s = m(pts[n - 1], pts[0]); X.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); X.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } X.closePath();
}
export function fill(pts, col, a = 1, smooth = false) { if (!pts || pts.length < 3) return; path(pts, smooth); X.fillStyle = css(col, a); X.fill(); }
export const clipTo = (pts, smooth) => { X.save(); path(pts, smooth); X.clip(); };

export function cr(pts, sub_ = 5) { // open Catmull-Rom
  const n = pts.length; if (n < 3) return pts; const o = [];
  for (let i = 0; i < n - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(n - 1, i + 2)];
    for (let j = 0; j < sub_; j++) { const t = j / sub_, t2 = t * t, t3 = t2 * t; const f = k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t2 + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t3); o.push([f(0), f(1)]); }
  } o.push(pts[n - 1]); return o;
}
// tapered pressure stroke, redrawn with every drawing number
export function stroke(pts, w, col, o = {}) {
  if (!pts || pts.length < 2) return;
  if (PIX) { // flat one-pixel-or-more line, no boil; anything finer than the grid is left out
    if (w < 2.1 && !o.keep) return; const q = o.smooth === false || pts.length > 9 ? pts : cr(pts, 4), n = q.length; w = Math.max(w, 6.4); if (w < 15) { X.beginPath(); q.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.lineWidth = w; X.lineCap = 'butt'; X.lineJoin = 'round'; X.strokeStyle = css(col, (o.a ?? 1) > .45 ? 1 : o.a); X.stroke(); return; }
    const L = [], R = [], ti = o.in ?? .25, to = o.out ?? .35; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1, u = i / (n - 1), h = w * .5 * Math.min(1, ti ? .15 + u / ti : 1, to ? .1 + (1 - u) / to : 1); L.push([q[i][0] - dy / l * h, q[i][1] + dx / l * h]); R.push([q[i][0] + dy / l * h, q[i][1] - dx / l * h]); } path([...L, ...R.reverse()]); X.fillStyle = css(col, o.a ?? 1); X.fill(); return;
  }
  const s = (o.seed || 1) + (INK ? B.n >> 1 : B.n) * 13.7, amp = (o.boil ?? Math.min(2.6, .5 + w * .28)) * B.amp;
  let q = pts.map((p, i) => [p[0] + sn(s + i * 1.9) * amp, p[1] + sn(s + 50 + i * 2.3) * amp]);
  if (o.smooth !== false) q = cr(q, pts.length > 14 ? 2 : 5);
  const n = q.length, L = [], R = [], ti = o.in ?? .25, to = o.out ?? .35, mn = o.min ?? .08;
  for (let i = 0; i < n; i++) {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const u = i / (n - 1); let pr = Math.min(1, ti ? mn + (u / ti) : 1, to ? mn + ((1 - u) / to) : 1); pr *= .72 + .5 * vn(s * .7 + u * 5); const h = w * .5 * pr;
    L.push([q[i][0] - dy * h, q[i][1] + dx * h]); R.push([q[i][0] + dy * h, q[i][1] - dx * h]);
  }
  if (INK && w > 13 && o.dry !== 0) { // loaded brush running dry: a wet body, then bristle tracks with the paper showing (flying white)
    const sd = (o.seed || 1) * 3.7, k = clamp(Math.round(w / 3.2), 5, 46), m = Math.max(2, Math.round(n * (o.wet ?? .62))); const P = [...L.slice(0, m), ...R.slice(0, m).reverse()]; path(P); X.fillStyle = css(col, (o.a ?? 1) * .96); X.fill(); X.strokeStyle = css(col, o.a ?? 1); X.lineCap = 'round';
    for (let j = 0; j < k; j++) { const v = (j + .5) / k, e = Math.abs(v - .5) * 2, u0 = .02 + .1 * e * hash(sd + j), u1 = 1 - (.1 + .5 * e * e) * hash(sd + j * 1.7); X.lineWidth = Math.max(.8, w / k * (.55 + .7 * hash(sd + j * 2.3))); X.beginPath(); let on = 0; for (let i = Math.floor(u0 * n); i < n; i++) { const u = i / n; if (u > u1) break; const gap = u > .45 && vn(sd + j * 9.1 + u * 7) < (u - .45) * 1.05; if (gap) { on = 0; continue; } const x = lerp(L[i][0], R[i][0], v), y = lerp(L[i][1], R[i][1], v); on ? X.lineTo(x, y) : X.moveTo(x, y); on = 1; } X.stroke(); } return; }
  X.beginPath(); X.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) X.lineTo(L[i][0], L[i][1]); for (let i = n - 1; i >= 0; i--) X.lineTo(R[i][0], R[i][1]); X.closePath();
  X.fillStyle = css(col, o.a ?? 1); X.fill();
}
// sketchy broken contour around a closed shape: several confident overlapping strokes
export function contour(pts, w, col, o = {}) {
  const n = pts.length; if (n < 3) return; if (PIX) { if (w < 2.1) return; path(pts); X.lineWidth = Math.max(w, 6.4); X.lineJoin = 'round'; X.strokeStyle = css(col); X.stroke(); return; } const k = o.k || clamp(Math.round(n / 5), 2, 5), sd = o.seed || 1;
  let per = 0; const acc = [0]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); acc.push(per); }
  if (per < 3) return;
  const at = d => { d = ((d % per) + per) % per; let i = 0; while (i < n - 1 && acc[i + 1] < d) i++; const u = (d - acc[i]) / (acc[i + 1] - acc[i] || 1), a = pts[i], b = pts[(i + 1) % n]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
  const st = clamp(Math.ceil(per / k / 26), 5, 18), jl = INK ? 0 : Math.floor(B.n / 2);
  for (let j = 0; j < k; j++) {
    const a0 = (j / k + (hash(sd + j * 3.1 + jl * .37) - .5) * .05) * per, ln = per / k * (o.gap ? 1 - o.gap * hash(sd * 2 + j + jl) : 1.06), q = [];
    for (let i = 0; i <= st; i++) q.push(at(a0 + ln * i / st));
    stroke(q, w * (INK ? .45 + 1.25 * hash(sd + j * 7.7) : .75 + .5 * hash(sd + j * 7.7)), col, { seed: sd + j * 31, smooth: false, in: INK ? .12 : .2, out: INK ? .75 : .3, a: o.a, boil: o.boil });
  }
  if (o.loose) { const a0 = hash(sd + 9 + jl) * per, q = []; for (let i = 0; i <= st; i++) { const p = at(a0 + per * .3 * i / st); q.push([p[0] + o.loose * (hash(sd) - .5) * 2, p[1] + o.loose * (hash(sd + 1) - .5) * 2]); } stroke(q, w * .4, col, { seed: sd + 99, smooth: false, a: .55 }); }
}
export function hatch(a, b, d, n, l, w, col, seed = 1, al = .8) { // n parallel marks from a to b, direction d (unit), length l
  if (PIX) return;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n + (hash(seed + i) - .5) * .3 / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), k = l * (.6 + .6 * hash(seed + i * 3)); stroke([[x, y], [x + d[0] * k * .5 + 1, y + d[1] * k * .5], [x + d[0] * k, y + d[1] * k]], w, col, { seed: seed + i * 5, in: .1, out: .8, a: al }); }
}
export function hull(P) {
  const p = P.map(q => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr_ = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr_(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr_(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop(); return lo.concat(up);
}
// ---- dry-brush gouache stamps -----------------------------------------------
const SW = 200, SH = 50, NV = 7; const base = []; const tint = new Map();
export function initStamps() {
  for (let v = 0; v < NV; v++) {
    const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const g = cv.getContext('2d'), im = g.createImageData(SW, SH), r = rng(900 + v * 17);
    const rows = []; for (let y = 0; y < SH; y++) { const e = Math.abs(y / SH - .5) * 2; rows.push({ a: 4 + r() * 10 + e * e * e * 34 + vn(y * .4 + v * 9) * 14, b: SW - 3 - r() * 22 - e * e * 46 - vn(y * .3 + v * 5) * 40, d: r() < .2 ? .55 : 1, g: r() * 99 }); }
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const q = rows[y]; let al = x > q.a && x < q.b ? 1 : 0; const u = x / SW; if (al && u > .45 && vn(x * .09 + q.g) < (u - .45) * 1.15) al = 0; if (al) al = q.d * (.86 + .14 * vn(x * .05 + y * .7)); const i = (y * SW + x) * 4; im.data[i + 3] = al * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; }
    g.putImageData(im, 0, 0); base.push(cv);
  }
}
export function dab(x, y, L, Wd, ang, col, a = 1, v = 0) {
  if (L < 1 || x < -L || x > W + L || y < -L || y > H + L) return; if (PIX) { if (Wd < 4 || a < .16) return; const C_ = Math.cos(ang), S_ = Math.sin(ang), h = Wd * .42, l = L * .46; X.beginPath(); for (const [p, q] of [[-1, .1], [-.72, .8], [.55, 1], [1, .2], [.7, -.8], [-.5, -1]]) X.lineTo(x + C_ * p * l - S_ * q * h, y + S_ * p * l + C_ * q * h); X.closePath(); X.fillStyle = css(col, a); X.fill(); return; } v = ((v | 0) % NV + NV) % NV;
  const k = (col[0] >> 3) << 13 | (col[1] >> 3) << 8 | (col[2] >> 3) << 3 | v; let cv = tint.get(k);
  if (!cv) { if (tint.size > 2600) tint.clear(); cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const g = cv.getContext('2d'); g.drawImage(base[v], 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = css(col); g.fillRect(0, 0, SW, SH); tint.set(k, cv); }
  const cs = Math.cos(ang), s = Math.sin(ang), kx = L / SW, ky = Wd / SH; X.globalAlpha = a; X.setTransform(cs * kx, s * kx, -s * ky, cs * ky, x - cs * L / 2 + s * Wd / 2, y - s * L / 2 - cs * Wd / 2); X.drawImage(cv, 0, 0); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1;
}
export const mk = (w = W, h = H) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return { cv, x: cv.getContext('2d') }; };
