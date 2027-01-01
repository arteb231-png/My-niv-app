// Ink wash: wet wash stamps, and the rice-paper compositor (bleed, pigment pooling at edges, granulation, fibres).
import { W, H, TAU, clamp, lerp, vn, sn, hash, rng, mk, X } from './engine.js';
const NS = 7, SZ = 256; let dark = null, light = null;
function stamps() {
  const mkS = v => [...Array(NS)].map((_, k) => { const s = mk(SZ, SZ), im = s.x.createImageData(SZ, SZ); for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) { const a = (x / SZ - .5) * 2, b = (y / SZ - .5) * 2, an = Math.atan2(b, a), r = Math.hypot(a, b), e = .66 + .2 * sn(Math.cos(an) * 2.1 + k * 7 + 20) + .12 * sn(Math.sin(an) * 3.3 + k * 11 + 40), d = (e - r) / .3, al = clamp(d) * (.62 + .5 * Math.exp(-Math.pow((d - .55) / .28, 2))) * (.8 + .35 * vn(x * .03 + k * 5) * vn(y * .035 + k)); const i = (y * SZ + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255 * clamp(al); } s.x.putImageData(im, 0, 0); return s.cv; });
  dark = mkS(26); light = mkS(255);
}
export function wash(x, y, w, h, ang, a, seed, lift) { if (x < -w || x > W + w || y < -h - w || y > H + h + w || a < .01) return; if (!dark) stamps(); X.save(); X.translate(x, y); X.rotate(ang || 0); X.globalAlpha = clamp(a); X.drawImage((lift ? light : dark)[(seed | 0) % NS], -w / 2, -h / 2, w, h); X.restore(); X.globalAlpha = 1; }

let P = null; // paper: warm tint, cloud mottling, fibres, tooth
function paper() {
  const n = W * H, r = rng(11), tint = new Float32Array(n), tooth = new Float32Array(n), cv = mk(), g = cv.x; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { const x = r() * W, y = r() * H, a = r() * TAU, l = 14 + r() * 70, v = r() < .55 ? 255 : 30; g.strokeStyle = `rgba(${v},${v},${v},${.05 + r() * .13})`; g.lineWidth = .6 + r() * 1.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 14, y + Math.sin(a) * l * .5 + r() * 14, x + Math.cos(a + .4) * l, y + Math.sin(a + .4) * l); g.stroke(); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(70,50,30,${.1 + r() * .25})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r()); }
  const f = g.getImageData(0, 0, W, H).data, cl = mk(96, 54), ci = cl.x.createImageData(96, 54); for (let i = 0; i < 96 * 54; i++) { const v = 128 + 90 * (vn((i % 96) * .13 + 9) * vn(((i / 96) | 0) * .17 + 3) - .25) + 18 * (r() - .5); ci.data[i * 4] = ci.data[i * 4 + 1] = ci.data[i * 4 + 2] = v; ci.data[i * 4 + 3] = 255; } cl.x.putImageData(ci, 0, 0); const big = mk(); big.x.drawImage(cl.cv, 0, 0, W, H); const b = big.x.getImageData(0, 0, W, H).data;
  let s = 5; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const q = s / 2147483647, x = (i % W) / W - .5, y = ((i / W) | 0) / H - .5; tint[i] = 1 + (f[i * 4] - 128) / 255 * .11 + (b[i * 4] - 128) / 255 * .07 - (x * x + y * y) * .1 + (q - .5) * .022; tooth[i] = (f[i * 4] - 128) / 128 * .8 + (q - .5) * .9 + (b[i * 4] - 128) / 128 * .5; } P = { tint, tooth };
}
let S = null, F = null;
export function compose(cv, ctx, t, cut) {
  if (!P) paper(); if (!S) { S = mk(W / 4, H / 4); F = mk(); }
  for (const c of [14, 22, 38]) { const u = 1 - Math.abs(t + 1 / 48 - c) / .17; if (u > 0) for (let i = 0; i < 26; i++) { const r = (260 + 620 * hash(i * 3 + c)) * Math.pow(u, .7), x = W * hash(i * 7 + c), y = H * hash(i * 11 + c); wash(x, y, r * 2, r * 1.8, i, 1, i); wash(x, y, r * 1.2, r * 1.1, i + 2, 1, i + 3); } } // ink blooms across the three big cuts
  if (t < 1 / 48) { const x = 1808, y = 968, r = 38; ctx.fillStyle = 'rgb(176,46,34)'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 27, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgb(176,46,34)'; ctx.beginPath(); ctx.arc(x + 7, y - 5, 21, 0, TAU); ctx.fill(); } // seal: an eclipse
  const src = ctx.getImageData(0, 0, W, H), a = src.data; S.x.filter = 'blur(2.2px)'; S.x.globalCompositeOperation = 'copy'; S.x.drawImage(cv, 0, 0, W / 4, H / 4); S.x.filter = 'none'; F.x.imageSmoothingQuality = 'high'; F.x.globalCompositeOperation = 'copy'; F.x.drawImage(S.cv, 0, 0, W, H); const b = F.x.getImageData(0, 0, W, H).data, { tint, tooth } = P, sh = Math.floor(hash(cut + 1) * H) * W, n = W * H;
  for (let i = 0; i < n; i++) { const k = i * 4, j = (i + sh) % n, R = a[k], G = a[k + 1], Bl = a[k + 2], mx = R > Bl ? (R > G ? R : G) : (Bl > G ? Bl : G), red = R > G + 14 && R > Bl + 14 ? (R - (G + Bl) / 2) / 136 : 0, bm = Math.max(b[k], b[k + 1], b[k + 2]), T = tooth[j], tn = tint[j];
    let d, db; if (red > 0) { const r = red > 1 ? 1 : red, bk = 1 - R / (176 + (255 - 176) * (1 - r)); const g = (1 - .16 * T * .4); d = bk > 0 ? bk : 0; const u = r * g; a[k] = (242 * (1 - u) + 178 * u) * (1 - d * .9) * tn; a[k + 1] = (236 * (1 - u) + 44 * u) * (1 - d * .9) * tn; a[k + 2] = (222 * (1 - u) + 34 * u) * (1 - d * .9) * tn; continue; }
    d = 1 - mx / 255; db = 1 - bm / 255; d = d < .5 ? d * (.62 + .76 * d) : d; db = db < .5 ? db * (.62 + .76 * db) : db; const wet = d < .7 ? .5 : .12, e = d - db;           // washes bleed, burnt lines stay crisp; pigment pools on the inside of an edge
    d = d + (db - d) * wet + (e > 0 && d < .8 ? e * .55 : 0); d *= 1 + T * (.34 * (1 - d) + .04); if (d < 0) d = 0; else if (d > .97) d = .97;
    a[k] = (242 * (1 - d) + 20 * d + 8 * d * (1 - d)) * tn; a[k + 1] = (236 * (1 - d) + 18 * d + 8 * d * (1 - d)) * tn; a[k + 2] = (222 * (1 - d) + 22 * d + 20 * d * (1 - d)) * tn; }
  ctx.putImageData(src, 0, 0);
}
