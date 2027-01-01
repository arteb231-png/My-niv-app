// 16-bit presentation: 320x180 indexed picture, Bayer-dithered skies, outlined sprites, mosaic cuts and a battle HUD.
import { W, H, mk, setX, X, clamp, hash, lerp, seg } from './engine.js';
const w = 320, h = 180, K = W / w, hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const base = '#0b0710 #1b1426 #332748 #54457a #8878ac #b9addb #ebe4fa #ffffff #84433f #dd9a6c #fbdcc6 #c8283c #3aa0e8 #4b4453 #8f8894'.split(' ');
const sun = '#3f4590 #5d5aa6 #8a5fa0 #b8669a #d9788a #f0906e #f8b070 #ffd08a #ffedb8 #5a3350 #8a4a58 #b0645c #d08a70 #e6b58e #77608f #4f8f8a #86b89a'.split(' ');
const cos = '#060822 #0e1040 #1d2260 #2e3f9e #4c5fd0 #5a6cc0 #8fb0f4 #cfe0ff #2a0a1e #5a1428 #8a1c38 #ff5a3c #ff9a5a #ffe0b8 #40205c #7a3a9a #b45fc4 #e58ab8 #1a5a78 #2f9aa8 #7fe0d0'.split(' ');
const PALS = [[...base, ...sun], [...base, ...sun, ...cos], [...base, ...cos]].map(l => l.map(hex)), LUT = [];
function lut(k) { if (LUT[k]) return LUT[k]; const p = PALS[k], t = new Uint8Array(32768); for (let i = 0; i < 32768; i++) { const r = (i >> 10) * 8 + 4, g = (i >> 5 & 31) * 8 + 4, b = (i & 31) * 8 + 4; let bd = 1e9, bi = 0; for (let j = 0; j < p.length; j++) { const q = p[j], rm = (r + q[0]) / 2, dr = r - q[0], dg = g - q[1], db = b - q[2], d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (3 - rm / 256) * db * db; if (d < bd) { bd = d; bi = j; } } t[i] = bi; } return LUT[k] = t; }
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const sm = (() => { let q; return () => { if (!q) { q = [0, 1, 2, 3].map(() => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; return { cv, x }; }); } return q; }; })();
let SKY = null, L = null, TR = {}; export const reset = () => { SKY = null; TR = {}; };
const down = (cv, s) => { s.x.globalCompositeOperation = 'copy'; s.x.drawImage(cv, 0, 0, w, h); return s.x.getImageData(0, 0, w, h); };
export const snapSky = cv => { SKY = down(cv, sm()[0]).data; };
export function track(cam, wh, J) { const p = cam.p([J.head[0], J.head[1] + .25, J.head[2]]); if (p[3] > .3) TR[wh ? 'W' : 'K'] = [p[0] / K, p[1] / K, p[2] / K]; }
// draw a figure on its own layer, snap it to the grid and give it a one-pixel outline
export function sprite(fn, ol) {
  if (!L) L = mk(); const main = setX(L.x); L.x.setTransform(1, 0, 0, 1, 0, 0); L.x.clearRect(0, 0, W, H); const J = fn(); setX(main); const im = down(L.cv, sm()[1]), d = im.data, o = hex(ol), m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, k = i * 4; if (m[i]) { d[k + 3] = 255; continue; } const e = (x && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y && m[i - w]) || (y < h - 1 && m[i + w]); if (e) { d[k] = o[0]; d[k + 1] = o[1]; d[k + 2] = o[2]; d[k + 3] = 255; } else d[k + 3] = 0; }
  const s = sm()[2]; s.x.putImageData(im, 0, 0); X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.imageSmoothingEnabled = false; X.drawImage(s.cv, 0, 0, W, H); X.imageSmoothingEnabled = true; X.restore(); return J;
}
const GL = { A: '010101111101101', B: '110101110101110', C: '011100100100011', E: '111100110100111', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', M: '10001110111010110001 10001'.replace(' ', ''), P: '110101110100100', S: '011100010001110', T: '111010010010010', W: '1000110001101011101110001', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110' };
const put = (d, x, y, q) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; };
const text = (d, s, x, y, q, o) => { const go = (ox, oy, cl) => { let cx = x; for (const ch of s) { const g = GL[ch], gw = g.length / 5; for (let i = 0; i < g.length; i++) if (g[i] === '1') put(d, cx + i % gw + ox, y + (i / gw | 0) + oy, cl); cx += gw + 1; } }; if (o) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) go(a, b, o); go(0, 0, q); };
const tw = s => [...s].reduce((a, ch) => a + GL[ch].length / 5 + 1, -1);
// every sweep Black throws is a MISS; only White's cuts take hit points
const MISS = [4.62, 9.44, 11.16, 11.8, 16.3, 16.9, 17.42, 18.55, 20.6, 21.18, 21.8, 25.3, 31.06, 31.62, 32.12, 36.82, 37.24, 37.78], HIT = [[9.72, 128], [17.72, 164], [33.9, 212], [34.35, 187], [34.8, 240], [35.25, 265], [35.62, 311], [35.84, 298], [36.04, 342]], MAX = 3200;
const INKC = hex('#0b0710'), WH = hex('#ffffff'), GR = hex('#332748');
function hud(d, t) {
  const a = t < 7 ? seg(t, 4.1, 4.4) : 1, oy = Math.round(lerp(-18, 0, 1 - Math.pow(1 - a, 3))), bar = (x, nm, f, lag, col, hi, rt) => { const bw = 92, y = 7 + oy; text(d, nm, rt ? x + bw - tw(nm) : x, y, WH, INKC); for (let j = -1; j < 6; j++) for (let i = -1; i <= bw; i++) { const ed = j < 0 || j > 4 || i < 0 || i >= bw, u = rt ? 1 - (i + .5) / bw : (i + .5) / bw; put(d, x + i, y + 8 + j, ed ? (j < 0 || i < 0 ? WH : hex('#b9addb')) : u < f ? (j < 2 ? hi : col) : u < lag ? WH : GR); } for (let i = -2; i <= bw + 1; i++) { put(d, x + i, y + 6, INKC); put(d, x + i, y + 14, INKC); } for (let j = -2; j < 7; j++) { put(d, x - 2, y + 8 + j, INKC); put(d, x + bw + 1, y + 8 + j, INKC); } };
  let hp = MAX, lg = MAX; for (const [T, v] of HIT) { if (t >= T) hp -= v; if (t >= T + .45) lg -= v; } bar(10, 'BLACK', hp / MAX, lg / MAX, hex('#c8283c'), hex('#f0906e')); bar(218, 'WHITE', 1, 1, hex('#3aa0e8'), hex('#cfe0ff'), 1);
  const pop = (T, s, p, q) => { const u = t - T; if (u < 0 || u > .5 || !p || p[0] < -6 || p[0] > w + 6 || p[1] < 0 || p[1] > h) return; const n = Math.floor(u * 24), dy = [0, 4, 7, 9, 10, 9, 8, 8, 8, 8, 8, 8, 8][n] || 8; if (u > .38 && n % 2) return; const x = clamp(p[0] - tw(s) / 2, 4, w - tw(s) - 4), y = clamp(p[1] - 8 - dy, 24, h - 12); text(d, s, x | 0, y | 0, q, INKC); };
  for (const T of MISS) pop(T, 'MISS', TR.W, WH); for (const [T, v] of HIT) pop(T, String(v), TR.K, hex('#ffd08a'));
}
const CUTS = [14, 22, 38];
export function present(cv, ctx, t, m, sh) {
  const s = sm()[3], im = down(cv, s), d = im.data, k = m < .08 ? 0 : m < .9 ? 1 : 2, T = lut(k), p = PALS[k], sp = sh && sh.draw;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; let r = d[i], g = d[i + 1], b = d[i + 2]; if (SKY && !sp && Math.abs(SKY[i] - r) + Math.abs(SKY[i + 1] - g) + Math.abs(SKY[i + 2] - b) < 4) { const e = BY[(y & 3) * 4 + (x & 3)] * (k === 2 ? 22 : 30); r = clamp(r + e, 0, 255); g = clamp(g + e, 0, 255); b = clamp(b + e, 0, 255); } const q = p[T[(r >> 3) << 10 | (g >> 3) << 5 | b >> 3]]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; }
  for (const c of CUTS) { const f = Math.round(Math.abs(t + 1 / 48 - c) * 24 - .5), z = [10, 6, 3][f]; if (z) { const o = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (Math.min(h - 1, (y / z | 0) * z + (z >> 1)) * w + Math.min(w - 1, (x / z | 0) * z + (z >> 1))) * 4, i = (y * w + x) * 4; d[i] = o[a]; d[i + 1] = o[a + 1]; d[i + 2] = o[a + 2]; } } }
  if (sh && sh.W && sh.B && !sp && !(t > 4.86 && t < 5.42) && t < 42.9) hud(d, t);
  s.x.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'copy'; ctx.drawImage(s.cv, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true;
}
