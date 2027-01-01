// The two fighters: elastic IK skeleton in 3D, drawn with a brush in 2D.
import { W, H, TAU, clamp, lerp, seg, ss, hash, h2, rng, vn, sn, add, sub, mul, mad, dot, cross, len, nrm, l3, rotAx, c, mix, css, jit, X, B, path, fill, clipTo, stroke, contour, hatch, hull, dab, cr, offAll, INK, PIX, g1 } from './engine.js';

// ---- poses: [pelvis, chest-from-pelvis, handR, handL, footR, footL, head(yaw,pitch,roll), chestTwist, hipTwist]
const mkp = (pel, ch, rh, lh, rf, lf, hd = [0, 0, 0], tw = 0, hw = 0) => [...pel, ...ch, ...rh, ...lh, ...rf, ...lf, ...hd, tw, hw];
export const POSE = {
  stand: mkp([0, .95, 0], [0, .46, .01], [-.27, .86, .08], [.27, .88, .06], [-.11, 0, -.06], [.12, 0, .1]),
  regal: mkp([0, .96, 0], [0, .47, -.02], [-.34, .78, .12], [.25, .9, -.02], [-.07, 0, -.08], [.1, 0, .12], [0, -.03, 0], .15),
  crouch: mkp([0, .48, -.05], [0, .34, .3], [-.35, .5, .3], [.3, .5, .35], [-.28, 0, -.25], [.28, 0, .3], [0, -.25, 0]),
  deep: mkp([0, .36, -.1], [0, .24, .36], [-.45, .35, .1], [.35, .3, .4], [-.32, 0, -.35], [.3, 0, .28], [0, -.45, 0]),
  leap: mkp([0, .95, 0], [0, .44, .17], [-.42, 1.5, .25], [.45, 1.2, .0], [-.14, .55, .34], [.12, .05, -.55], [0, -.1, 0]),
  dive: mkp([0, .9, 0], [0, .3, .36], [-.5, 1.2, .5], [.5, 1.3, .3], [-.14, .85, -.72], [.14, .5, -.6], [0, -.5, 0]),
  lunge: mkp([0, .62, .05], [0, .4, .24], [-.25, .95, .6], [.35, .9, -.25], [-.2, 0, -.72], [.15, 0, .62], [0, -.1, 0]),
  slide: mkp([0, .5, -.1], [0, .42, -.14], [-.5, .9, -.1], [.5, .85, .2], [-.2, 0, .75], [.2, 0, -.15], [0, .15, 0]),
  tuck: mkp([0, .9, 0], [0, .33, .28], [-.3, .8, .5], [.3, .8, .5], [-.11, .6, .32], [.11, .68, .28], [0, -.35, 0]),
  arch: mkp([0, .95, .05], [0, .4, -.3], [-.55, 1.5, -.55], [.6, 1.4, -.45], [-.1, .12, -.42], [.1, .35, -.62], [0, .5, 0]),
  split: mkp([0, .95, 0], [0, .46, .1], [-.6, 1.35, -.1], [.6, 1.4, .1], [-.12, .55, -.8], [.1, .75, .78]),
  limbo: mkp([0, .6, .22], [0, .1, -.46], [-.6, .5, -.3], [.55, .35, -.45], [-.2, 0, .3], [.22, 0, -.02], [0, .45, 0]),
  hover: mkp([0, 1, 0], [0, .47, -.06], [-.45, 1.0, .1], [.48, 1.15, .02], [-.05, .28, -.2], [.06, .06, -.04], [0, -.08, 0], .1),
  kneel: mkp([0, .5, 0], [0, .44, .1], [-.4, .5, .3], [.4, .75, -.1], [-.12, 0, -.45], [.14, 0, .28], [0, -.1, 0]),
  slash: mkp([0, .85, .05], [0, .44, .12], [-.1, 1.3, .58], [.5, 1.15, -.35], [-.16, .02, -.5], [.14, 0, .42], [0, 0, 0], .3),
  wind: mkp([0, .8, -.05], [0, .44, .05], [-.45, 1.55, -.3], [.4, 1.25, .3], [-.18, 0, -.4], [.16, 0, .35], [0, 0, 0], -.5),
};
export const run = (ph, lean = .28, amp = 1) => { // running cycle
  const f = a => { const s = Math.sin(a), k = Math.cos(a); return [.62 * k * amp, Math.max(0, s) * .5 * amp + (k < 0 && s > 0 ? .12 : 0)]; };
  const r = f(ph), l = f(ph + Math.PI), bob = Math.abs(Math.sin(ph)) * .07;
  return mkp([0, .8 + bob, 0], [0, .42, lean], [-.33, .95 + .1 * Math.cos(ph), .1 - .38 * Math.cos(ph)], [.33, .95 - .1 * Math.cos(ph), .1 + .38 * Math.cos(ph)], [-.1, r[1], r[0]], [.1, l[1], l[0]], [0, -.1, 0], .25 * Math.cos(ph), -.15 * Math.cos(ph));
};
export const pm = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

const DIM = { W: { s: 1, th: .48, sh: .48, ua: .3, fa: .28, sw: .185, hw: .09, bk: 1, R: .118 }, K: { s: 1.2, th: .47, sh: .46, ua: .33, fa: .3, sw: .25, hw: .11, bk: 1.38, R: .116 } };
function ik(a, t, l1, l2, pole) {
  let d = sub(t, a), L = len(d) || 1e-6; if (L > (l1 + l2) * .995) { const k = L / (l1 + l2) * 1.006; l1 *= k; l2 *= k; }
  const u = mul(d, 1 / L), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = sub(pole, mul(u, dot(pole, u))); p = nrm(p); return add(mad(a, u, x), mul(p, h));
}
// st: {who,pos,yaw,pose,spin:[x,y,z,angle],sw:{d,n}(local dir, plane normal), two, look(world), ex, air}
export function solve(st) {
  const D = DIM[st.who], p = st.pose, s = D.s * (st.k || 1), v = i => [p[i], p[i + 1], p[i + 2]], pv = v(0);
  const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), sp = st.spin, ax = sp ? nrm([sp[0], sp[1], sp[2]]) : null;
  const rd = q => { if (sp) q = rotAx(q, ax, sp[3]); return [q[0] * cy + q[2] * sy, q[1], -q[0] * sy + q[2] * cy]; };
  const loc = q => { let r = rd(sub(q, pv)); return [st.pos[0] + (r[0] + pv[0] * cy + pv[2] * sy) * s, st.pos[1] + (r[1] + pv[1]) * s, st.pos[2] + (r[2] - pv[0] * sy + pv[2] * cy) * s]; };
  const ch = add(pv, v(3)), up = nrm(v(3)), tw = p[21], hw = p[22];
  const X0 = [Math.cos(tw), 0, -Math.sin(tw)], Yc = up, Zc = nrm(cross(X0, Yc)), Xc = nrm(cross(Yc, Zc));
  const Xh = [Math.cos(hw), 0, -Math.sin(hw)];
  const J = { st, D, s, pel: loc(pv), chest: loc(ch), X: nrm(rd(Xc)), Y: nrm(rd(Yc)), Z: nrm(rd(Zc)), Xh: nrm(rd(Xh)), fwd: rd([0, 0, 1]), rd, loc };
  const shR = add(ch, add(mul(Xc, -D.sw), mul(Yc, .05))), shL = add(ch, add(mul(Xc, D.sw), mul(Yc, .05)));
  let hR = v(6), hL = v(9); if (st.two && st.sw) hL = mad(hR, st.sw.d, -.2);
  const ep = [0, -.8, -.6], eR = ik(shR, hR, D.ua, D.fa, [-.7, -.6, -.5]), eL = ik(shL, hL, D.ua, D.fa, [.7, -.6, -.5]);
  const hipR = mad(pv, Xh, -D.hw), hipL = mad(pv, Xh, D.hw), fR = add(v(12), [0, .075, 0]), fL = add(v(15), [0, .075, 0]);
  const kR = ik(hipR, fR, D.th, D.sh, [-.12, .25, 1]), kL = ik(hipL, fL, D.th, D.sh, [.12, .25, 1]);
  Object.assign(J, { shR: loc(shR), shL: loc(shL), eR: loc(eR), eL: loc(eL), hR: loc(hR), hL: loc(hL), hipR: loc(hipR), hipL: loc(hipL), kR: loc(kR), kL: loc(kL), aR: loc(fR), aL: loc(fL) });
  const toe = (k, f, y) => nrm(l3([0, 0, 1], nrm(sub(f, k)), clamp((y - .08) * 2.4 + (st.air || 0), 0, .8)));
  J.tR = rd(toe(kR, fR, p[13])); J.tL = rd(toe(kL, fL, p[16]));
  const nk = mad(ch, Yc, .15); J.neck = loc(nk);
  let hz = rotAx(rotAx(Zc, Yc, p[18]), Xc, -p[19]); hz = nrm(rd(hz)); let hy = J.Y;
  if (st.look) { const want = nrm(sub(st.look, J.chest)); hz = nrm(l3(hz, want, st.lk ?? .8)); }
  let hx = nrm(cross(hy, hz)); hy = cross(hz, hx); hx = rotAx(hx, hz, p[20]); hy = rotAx(hy, hz, p[20]);
  const lean = l3(J.Y, hy, .5); J.hx = hx; J.hy = hy; J.hz = hz; J.R = D.R * s; J.head = mad(mad(J.neck, lean, .165 * s), hz, .03 * s);
  if (st.sw) { J.wd = nrm(rd(st.sw.d)); J.wn = nrm(rd(st.sw.n || [0, 1, 0])); }
  return J;
}
export const bladeAt = (J, u) => mad(J.hR, J.wd, (J.st.who === 'K' ? .2 + 2.1 * u : .1 + .98 * u) * J.s / J.D.s * (J.D.s > 1 ? 1.08 : 1));

// swing helper: hands + sword orbiting the chest in a tilted plane. phi>0 → character's left; tilt 90° → overhead
export function swing(pose, phi, tilt, lag = 0, reach = .46, twk = .55) {
  const q = pose.slice(), ct = Math.cos(tilt), st = Math.sin(tilt), dir = a => [ct * Math.sin(a), st * Math.sin(a), Math.cos(a)];
  const d = dir(phi), ch = [q[0] + q[3], q[1] + q[4], q[2] + q[5]], h = mad(add(ch, [0, -.04, 0]), d, reach);
  q[6] = h[0]; q[7] = h[1]; q[8] = h[2]; q[21] = pose[21] + clamp(phi * ct, -1.5, 1.5) * twk; q[22] = pose[22] + clamp(phi * ct, -1.5, 1.5) * twk * .35;
  const n = nrm(cross(dir(0), dir(1.2))); return { pose: q, sw: { d: dir(phi + lag), n }, two: true };
}

// ---- colour models -----------------------------------------------------------
const m3 = (l, s, n, h) => ({ l: c(l), s: c(s), n: c(n), h: c(h) });
export const PAL = {
  sun: {
    light: nrm([.35, .5, .8]), W: { plate: m3('#f3e6d8', '#9a8fbb', '#3b3159', '#fffdf2'), dark: m3('#b9aec9', '#6c6294', '#332a50', '#f7e6d6'), cloth: m3('#fff3e2', '#b69fc6', '#4a3b66', '#ffffff'), skin: m3('#fbdcc6', '#d6979a', '#6b3a4e', '#fff1e2'), hair: m3('#fffaf0', '#b5a9d2', '#57497c', '#ffffff'), gold: m3('#f2c77e', '#a46a5a', '#4a2c44', '#fff0c0') },
    K: { plate: m3('#453a4b', '#1b1524', '#09070f', '#e59a66'), dark: m3('#2c2331', '#120d19', '#07050b', '#b5694e'), cloth: m3('#3b2934', '#170f1b', '#08060c', '#8c4b41'), skin: m3('#dd9a6c', '#84433f', '#2c1119', '#ffcf9c'), hair: m3('#2a2136', '#0e0a15', '#050308', '#8a6c94'), iron: m3('#8f8894', '#4b4453', '#120e18', '#ffdcb0'), arm: m3('#77707f', '#332c3c', '#0c0911', '#ffcf9a') },
  },
  dusk: null,
  cos: {
    light: nrm([-.45, .6, .1]), W: { plate: m3('#e8f0ff', '#6a78b6', '#12143a', '#ffffff'), dark: m3('#9fb0dd', '#434e8c', '#0e1030', '#eef4ff'), cloth: m3('#f3f7ff', '#8494cf', '#1a1f52', '#ffffff'), skin: m3('#f6e6ea', '#a593c6', '#2f2355', '#ffffff'), hair: m3('#ffffff', '#93a8e2', '#27306e', '#ffffff'), gold: m3('#cfe2ff', '#5a6cb4', '#141a44', '#ffffff') },
    K: { plate: m3('#454a78', '#171733', '#05040d', '#ff6a6a'), dark: m3('#2f3058', '#101024', '#05040d', '#e8485a'), cloth: m3('#4a2f4e', '#1c1024', '#07040c', '#d23a52'), skin: m3('#cf8878', '#5c2a42', '#1b0716', '#ffb09a'), hair: m3('#332c56', '#0e0c1e', '#04030a', '#d0588a'), iron: m3('#7d84a4', '#2f3352', '#07081a', '#ff8f88'), arm: m3('#5f6486', '#22243f', '#05060f', '#ff8a84') },
  },
};
PAL.dusk = { light: PAL.sun.light };
if (INK) { // White is the paper itself; Black is the loaded brush
  const t = (l, s, n, h) => ({ l: g1(l), s: g1(s), n: g1(n), h: g1(h) }); const W_ = { plate: t(255, 206, 38, 255), dark: t(222, 158, 38, 250), cloth: t(255, 220, 52, 255), skin: t(253, 226, 50, 255), hair: t(255, 212, 62, 255), gold: t(190, 130, 46, 230) }, K_ = { plate: t(54, 16, 6, 176), dark: t(40, 12, 5, 140), cloth: t(66, 20, 6, 128), skin: t(236, 160, 26, 255), hair: t(28, 9, 4, 120), iron: t(146, 74, 12, 240), arm: t(108, 46, 9, 200) };
  for (const k of ['sun', 'cos']) { PAL[k].W = W_; PAL[k].K = K_; } }
if (PIX) Object.assign(PAL.cos.K, { plate: { l: c('#4b4453'), s: c('#1b1426'), n: c('#0b0710'), h: c('#ff7a6a') }, dark: { l: c('#332748'), s: c('#1b1426'), n: c('#0b0710'), h: c('#c8485a') } });
const mm = (a, b, t) => { const o = {}; for (const k in a) o[k] = { l: mix(a[k].l, b[k].l, t), s: mix(a[k].s, b[k].s, t), n: mix(a[k].n, b[k].n, t), h: mix(a[k].h, b[k].h, t) }; return o; };
const pc = new Map();
export const palMix = t => { t = Math.round(clamp(t) * 20) / 20; let p = pc.get(t); if (!p) { p = { light: nrm(l3(PAL.sun.light, PAL.cos.light, t)), W: mm(PAL.sun.W, PAL.cos.W, t), K: mm(PAL.sun.K, PAL.cos.K, t) }; pc.set(t, p); } return p; };
const flatM = (l, s, n) => ({ l, s, n, h: l });

// ---- cel painting --------------------------------------------------------------
let LT = [0, -1], LW = 1;
const shiftP = (p, x, y) => p.map(q => [q[0] + x, q[1] + y]);
const chaikin = p => { const o = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; o.push([a[0] * .78 + b[0] * .22, a[1] * .78 + b[1] * .22], [a[0] * .22 + b[0] * .78, a[1] * .22 + b[1] * .78]); } return o; };
function cel(pts, M, sh, o = {}) { // fill + hard shadow + hard highlight + brush contour
  if (!pts || pts.length < 3 || offAll(pts)) return; let sm = o.smooth ?? true; if (sm) { pts = chaikin(pts); if (pts.length < 40) pts = chaikin(pts); sm = false; }
  fill(pts, M.l, 1, sm);
  if (sh > 1.2) {
    X.save(); path(pts, sm); X.clip();
    const sub2 = (q, col) => { X.beginPath(); X.rect(-9e3, -9e3, 2.4e4, 2.4e4); const n = q.length; X.moveTo(q[0][0], q[0][1]); for (let i = 1; i < n; i++) X.lineTo(q[i][0], q[i][1]); X.closePath(); X.fillStyle = css(col); X.fill('evenodd'); };
    sub2(shiftP(pts, LT[0] * sh, LT[1] * sh), M.s); if (o.hi !== 0) { const hs = Math.max(sh * (o.hi || .22), 1.7); sub2(shiftP(pts, -LT[0] * hs, -LT[1] * hs), M.h); }
    if (o.in) o.in(); X.restore();
  } else if (o.in) { X.save(); path(pts, sm); X.clip(); o.in(); X.restore(); }
  if (o.line !== 0) contour(pts, LW * (o.line || 1), M.n, { seed: o.seed || 3, gap: .22, k: o.k, loose: o.loose ?? (LW > 2 ? LW * 1.3 : 0) });
}
const CIR = [...Array(12)].map((_, i) => [Math.cos(i / 12 * TAU), Math.sin(i / 12 * TAU)]);
function blob(cam, S) { const o = []; for (const [p, r] of S) { const q = cam.p(p); if (q[3] < cam.near) return null; for (const k of CIR) o.push([q[0] + k[0] * r * q[2], q[1] + k[1] * r * q[2]]); } return hull(o); }
function limb(cam, a, b, r0, r1, r2, M, o = {}) {
  const A = cam.p(a), Z = cam.p(b); if (A[3] < cam.near || Z[3] < cam.near) return;
  let dx = Z[0] - A[0], dy = Z[1] - A[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; const nx = -dy, ny = dx, w0 = r0 * A[2], w2 = r2 * Z[2], wm = r1 * (A[2] + Z[2]) / 2, bs = o.bias || 0;
  const at = (u, w) => [A[0] + dx * L * u + nx * w, A[1] + dy * L * u + ny * w], cap = Math.min(w0, w2) * .0;
  const P = [[A[0] - dx * w0 * .8, A[1] - dy * w0 * .8], at(0, w0), at(.3, wm * (1 + bs)), at(.65, lerp(wm, w2, .55) * (1 + bs * .6)), at(1, w2), [Z[0] + dx * w2 * .6, Z[1] + dy * w2 * .6], at(1, -w2), at(.65, -lerp(wm, w2, .55) * (1 - bs * .6)), at(.3, -wm * (1 - bs)), at(0, -w0)];
  cel(P, M, Math.max(w0, w2) * .75, { seed: o.seed, line: o.line, in: () => { if (INK && w0 > 5 && M.l[0] < 120) for (let i = 0; i < 7; i++) { const v = -.75 + 1.3 * hash(o.seed + i * 3), u = hash(o.seed * 2 + i) * .5; stroke([at(u, w0 * v), at(u + .22, w0 * v * .95), at(Math.min(1, u + .3 + .3 * hash(i)), w2 * v)], Math.max(.9, w0 * .07 * (.4 + hash(i + o.seed))), g1(i % 3 ? 190 : 235), { seed: o.seed + i, a: .75, in: .1, out: .8, dry: 0 }); }
    if (o.bands && w0 > 7) for (const u of o.bands) { stroke([at(u, w0 * 1.1), at(u + .04, 0), at(u, -w0 * 1.1)], LW * .7, M.n, { seed: o.seed + u * 90, in: 0, out: .2 }); }
    if (o.plate && w0 > 9) stroke([at(.12, w0 * .15), at(.5, wm * .2), at(.88, w2 * .1)], LW * 1.1, M.h, { seed: o.seed + 9 });
    if (w0 > 22) hatch(at(.25, -LT[0] * nx * w0 > 0 ? w0 * .3 : -w0 * .3), at(.8, -LT[0] * nx * w0 > 0 ? w2 * .3 : -w2 * .3), [nx * (LT[0] * nx > 0 ? -1 : 1) * .9 + dx * .4, ny * (LT[0] * nx > 0 ? -1 : 1) * .9 + dy * .4], 5, w0 * .6, LW * .5, M.n, o.seed, .7);
  } });
  return { A, Z, at, w0, w2, L };
}
// trailing chain: samples the anchor's own past, so follow-through is physical and repeatable
function chain(anch, n, sl, rest, o) {
  const pts = [anch(0)], d = o.dt || .028; let prev = pts[0];
  for (let i = 1; i <= n; i++) {
    const a = anch((i - 1) * d), b = anch(i * d), v = mul(sub(b, a), 1 / sl), vl = len(v), vv = vl > 5 ? mul(v, 5 / vl) : v, k = (o.stiff || 0) * Math.pow(1 - (i - 1) / n, o.sp || 1);
    let g = add(mul(rest, k), [o.wind[0], o.wind[1] - (o.g ?? .8), o.wind[2]]); g = add(g, mul(vv, o.vk || .9)); const ph = o.ph || 0, fl = (o.fl ?? .25) * (.5 + Math.min(vl, 2) * .5) * i / n;
    g = add(g, [Math.sin(o.t * 9 - i * .9 + ph) * fl, Math.cos(o.t * 11 - i * 1.1 + ph * 2) * fl * .7, Math.sin(o.t * 8 - i * .8 + ph * 3) * fl]);
    prev = mad(prev, nrm(g), sl); if (o.col) prev = o.col(prev, i); pts.push(prev);
  } return pts;
}

// ---- cloth ------------------------------------------------------------------------
function cape(cam, J, past, M, E, torn, seed) {
  const s = J.s, NC = torn ? 7 : 6, NR = 8, sl = (torn ? .165 : .17) * s, cols = [];
  for (let k = 0; k < NC; k++) { const u = k / (NC - 1) * 2 - 1, an = d => { const q = past(d); return mad(mad(mad(q.chest, q.X, u * q.D.sw * .98), q.Y, .07 * q.s), q.Z, -(.07 + .05 * (1 - u * u)) * q.s); };
    const g = chain(an, NR, sl * (torn ? .85 + .5 * hash(k + 40) : 1 + .12 * (1 - Math.abs(u))), add(mul(J.Z, -.8), mul(J.X, u * .6)), { stiff: .9, sp: 2, g: .75, wind: E.wind, t: J.st.t, ph: k * .7 + seed, fl: .4, dt: .03, vk: .8 }); cols.push(g.map(q => cam.p(q))); }
  if (cols.some(l => l.some(q => q[3] < cam.near * 1.5))) return;
  const hem = []; for (let k = 0; k < NC; k++) { const a = cols[k][NR]; hem.push(a); if (k < NC - 1) { const b = cols[k + 1][NR], m = torn ? cols[k][NR - 2 - (hash(k + seed) * 2 | 0)] : cols[k][NR - 1], m2 = torn ? cols[k + 1][NR - 2] : cols[k + 1][NR]; hem.push([(a[0] + b[0] + m[0] + m2[0]) / 4, (a[1] + b[1] + m[1] + m2[1]) / 4]); } }
  const out = [...cols[0].slice(0, NR), ...hem, ...cols[NC - 1].slice(0, NR).reverse(), ...cols.slice(1, -1).reverse().map(l => l[0])];
  const sc = cols[0][0][2] * s;
  cel(out, M, 0, { smooth: false, line: 0 });
  for (let k = 0; k < NC - 1; k++) { // folds as broad graphic shadow masses
    const a = cols[k], b = cols[k + 1], q = [], r = []; const k0 = (k % 2 ? .12 : .45); for (let i = 1; i <= NR; i++) { const w = i / NR; q.push([lerp(a[i][0], b[i][0], k0 - .1 * w), lerp(a[i][1], b[i][1], k0 - .1 * w)]); r.push([lerp(a[i][0], b[i][0], k0 + .5 * w + .1), lerp(a[i][1], b[i][1], k0 + .5 * w + .1)]); }
    if (torn) { q.length = r.length = NR - 2; } fill([...q, ...r.reverse()], M.s, 1, false); if (sc > 60) stroke(q, LW * .8, M.n, { seed: seed + k * 7, smooth: false }); }
  contour(out, LW * 1.15, M.n, { seed: seed + 70, gap: .2, k: 6, loose: LW });
  if (torn && sc > 70) for (let k = 0; k < NC; k += 2) { const e = cols[k][NR], d = cols[k][NR - 1]; for (let j = 0; j < 3; j++) stroke([e, [e[0] + (e[0] - d[0]) * .5 + sn(k * 7 + j + B.n) * 9, e[1] + (e[1] - d[1]) * .5 + sn(k * 9 + j * 3 + B.n) * 9]], LW * .6, M.n, { seed: k * 11 + j, in: 0, out: .9 }); }
}

// ---- hair ---------------------------------------------------------------------------
const LOCKS = { W: [], K: [] };
{ const r = rng(77); // white curls: [dir on skull, length, width, curl amplitude, phase, hang dir]
  for (let i = 0; i < 40; i++) { const a = (i / 39 * 2 - 1) * 2.1 + Math.PI, y = -.1 + .95 * r(), R_ = Math.sqrt(Math.max(.05, 1 - y * y * .95)); LOCKS.W.push({ p: [Math.sin(a) * R_ * .9, y * .98, Math.cos(a) * R_ * .92], l: 2.6 + r() * 2.0, w: .36 + r() * .2, c: .1 + r() * .1, ph: r() * 6, r: [Math.sin(a) * .5, -.55, Math.cos(a) * .5 - .35] }); }
  for (const [x, y, z, l, w, cu, ph, wisp, rx, ry] of [[.3, .93, .3, 3.3, .5, .13, 0, 0, 1.3, -.2], [.62, .74, .3, 3.2, .46, .14, 1.5, 0, 1, -.6], [.84, .4, .22, 3.0, .42, .15, 3, 0, .6, -1], [-.06, .97, .3, 3.1, .5, .13, 2, 0, -1.3, -.15], [-.5, .82, .32, 3.2, .46, .14, 4, 0, -1, -.5], [-.82, .46, .22, 3.0, .42, .15, 5.2, 0, -.6, -1], [.12, .96, .36, 2.1, .2, .16, 3.6, .46, .9, -.5], [.5, .84, .36, 2.4, .2, .18, 2.4, .7, .8, -.8]]) LOCKS.W.push({ p: [x, y, z], l, w, c: cu, ph, r: [rx, ry, .5], f: 1, wisp });
  const q = rng(31);
  for (let i = 0; i < 46; i++) { const a = q() * TAU, y = -.35 + 1.3 * q(), R_ = Math.sqrt(Math.max(.04, 1 - Math.min(.97, y * y))), x = Math.sin(a) * R_, z = Math.cos(a) * R_; if (z > .55 && y < .55) continue; LOCKS.K.push({ p: [x * .9, y * .92, z * .88], l: .75 + q() * .75, w: .34 + q() * .16, c: 0, ph: q() * 6, r: [x * 1.1, y * .9 + .35, z * .75 - .45] }); }
  for (const [x, y, z, l, rx, ry] of [[.1, .88, .6, .8, -.25, -.35], [-.2, .88, .58, .92, -.5, -.3], [.42, .78, .6, .95, .35, -.5], [-.52, .72, .56, 1.05, -.6, -.55], [.7, .55, .5, 1.0, .7, -.55], [-.76, .48, .44, .95, -.8, -.5], [.24, .92, .52, 1.15, .5, .6], [-.05, .97, .4, 1.2, -.2, .9]]) LOCKS.K.push({ p: [x, y, z], l: x === .42 ? 1.35 : l, w: x === .42 ? .46 : .38, c: 0, ph: x * 9, r: [rx, ry, .75], f: 1, streak: x === .42 });
}
function locks(cam, J, past, M, E, front, R) {
  const wh = J.st.who === 'W', N = wh ? 8 : 4, L = LOCKS[J.st.who], lod = R < 9 ? 3 : R < 22 ? 2 : 1, out = [];
  const view = nrm(sub(cam.pos, cam.mir ? [J.head[0], -J.head[1], J.head[2]] : J.head)); if (cam.mir) view[1] *= -1;
  const hw = (p, q) => mad(mad(mad(q.head, q.hx, p[0] * q.R), q.hy, p[1] * q.R), q.hz, p[2] * q.R);
  L.forEach((k, i) => {
    if (lod > 1 && !k.f && i % lod) return; const nw = add(add(mul(J.hx, k.p[0]), mul(J.hy, k.p[1])), mul(J.hz, k.p[2])), d = dot(nw, view); const fr = k.f ? d > -.45 : d > .18; if (fr !== front) return;
    const rs = nrm(add(add(mul(J.hx, k.r[0]), mul(J.hy, k.r[1])), mul(J.hz, k.r[2]))), sl = k.l * J.R / N;
    const col = wh ? (p, i) => { const d = sub(p, J.head), q = [dot(d, J.hx) / J.R, dot(d, J.hy) / J.R, dot(d, J.hz) / J.R], sg = Math.sign(k.p[0] + .02) || 1, rr = Math.hypot(q[0], q[1] * .95, q[2]); if (rr < 1.07 && q[1] > -.8) { const m = 1.07 / rr; q[0] *= m; q[1] *= m; q[2] *= m; } const kx = k.wisp || .8; if (q[2] > .1 && q[1] < .55 && q[1] > -1.5 && q[0] * sg < kx) q[0] = sg * lerp(q[0] * sg, kx, .8); return hw(q, J); } : null;
    const g = chain(dd => hw(k.p, past(dd)), N, sl, rs, wh ? { col, stiff: k.f ? 1.7 : 1.1, sp: 1.3, g: .62, wind: [E.wind[0], Math.min(.3, E.wind[1]), E.wind[2]], t: J.st.t, ph: k.ph, fl: .35, dt: .022, vk: .75 } : { stiff: 3.2, sp: .35, g: .1, wind: mul(E.wind, .8), t: J.st.t, ph: k.ph, fl: .35, dt: .018, vk: .5 });
    const P = g.map(q => cam.p(q)); if (P.some(q => q[3] < cam.near)) return; out.push({ k, P, d, i });
  });
  out.sort((a, b) => a.d - b.d);
  for (const { k, P, d, i } of out) {
    const n = P.length, A = [], Z = [], w = k.w * R * (lod > 1 ? 1.5 : 1), t = J.st.t; let q = cr(P, wh ? (R > 40 ? 6 : 4) : 2); if (wh) { const sb = (q.length - 1) / (n - 1), q0 = q, nn = q.length; q = q0.map((p, j) => { const a = q0[Math.max(0, j - 2)], b = q0[Math.min(nn - 1, j + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = j / sb, o = Math.sin(u * 1.35 + k.ph - t * 3) * k.c * R * Math.min(1, u * u / 9) * (1 + u / n * .9); return [p[0] - dy / l * o, p[1] + dx / l * o]; }); }
    const m = q.length, mid = [];
    for (let j = 0; j < m; j++) { const a = q[Math.max(0, j - 1)], b = q[Math.min(m - 1, j + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1, u = j / (m - 1), h = w * .5 * (wh ? Math.pow(Math.sin(Math.PI * Math.min(1, .07 + u * .93)), .62) * (1 - u * .3) : (1 - u) * (1.1 - .1 * u)); dx /= l; dy /= l; A.push([q[j][0] - dy * h, q[j][1] + dx * h]); Z.push([q[j][0] + dy * h, q[j][1] - dx * h]); mid.push([q[j][0] + dy * h * .25, q[j][1] - dx * h * .25]); }
    const Mx = k.streak ? { l: [244, 240, 240], s: [150, 140, 168], n: M.n } : M, base = front || k.f ? Mx.l : mix(Mx.s, Mx.l, wh ? .12 : 0), shp = [...A, ...Z.reverse()]; fill(shp, base);
    if (R > 7) { const sd = (LT[0] * (A[3][1] - Z[m - 4][1]) >= 0); const e = (k.ph * 10 | 0) % 2 ? A : Z.slice().reverse(); if (front || k.f) fill([...e, ...mid.slice().reverse()], Mx.s); }
    if (R > 11) { const lw = LW * (wh ? .62 : .7); stroke(A, lw, M.n, { seed: i * 7 + 1, smooth: false }); stroke(Z, lw, M.n, { seed: i * 7 + 2, smooth: false, in: .5 }); }
    if (R > 60) { stroke(mid, LW * .35, mix(M.n, M.s, .35), { seed: i * 9, smooth: false, in: .4, out: .5 }); if (wh && R > 120) stroke(mid.slice(3, -4).map(p => [p[0] + w * .13, p[1] - w * .05]), LW * .28, mix(M.n, M.s, .5), { seed: i * 9 + 4, smooth: false, in: .5, out: .5 }); if (!wh) stroke(mid.slice(1, 6), LW * .9, M.h, { seed: i * 5, smooth: false, in: .5, out: .6, a: .75 }); }
  }
}

// ---- head --------------------------------------------------------------------------
const WID = { W: [[1, .2], [.85, .55], [.6, .75], [.25, .84], [-.05, .83], [-.35, .77], [-.62, .65], [-.88, .47], [-1.14, .26], [-1.36, .07]], K: [[1, .2], [.85, .56], [.6, .8], [.25, .9], [-.05, .9], [-.35, .88], [-.62, .84], [-.88, .74], [-1.1, .56], [-1.28, .3]] };
const BKS = { W: [-.45, -.75, -.92, -.97, -.93, -.6, -.1, .3, .54, .68], K: [-.45, -.75, -.92, -.97, -.93, -.7, -.3, .1, .35, .55] };
function head(cam, J, past, M, E) {
  const st = J.st, wh = st.who === 'W', ex = Object.assign({ lid: 1, look: [0, 0], mouth: 0, rage: wh ? 0 : .7, lum: 0, cuts: 0, sweat: 0 }, st.ex), C0 = cam.p(J.head); if (C0[3] < cam.near * 2) return; const R = J.R * C0[2];
  const lw0 = LW; LW = clamp(R * (R > 120 ? .03 : .05), .9, 13);
  locks(cam, J, past, M.hair, E, false, R);
  // neck
  limb(cam, mad(J.neck, J.Y, -.05 * J.s), mad(J.head, J.hy, -.55 * J.R), .052 * J.s * J.D.bk, .05 * J.s * J.D.bk, .05 * J.s * J.D.bk, { l: mix(M.skin.l, M.skin.s, .55), s: M.skin.s, n: M.skin.n, h: M.skin.s }, { seed: 5 });
  const BK = BKS[st.who], wd = WID[st.who], op = ex.mouth, wy = y => { let i = 0; while (i < wd.length - 2 && wd[i + 1][0] > y) i++; const a = wd[i], b = wd[i + 1]; return lerp(a[1], b[1], clamp((a[0] - y) / (a[0] - b[0]))); };
  const drop = y => y < -.66 ? y - op * .5 * ss((-.66 - y) / .35) : y;
  const zs = (x, y) => { let z = .97 * Math.sqrt(Math.max(.03, 1 - Math.pow(x / .98, 2) * .92)); if (y > .3) z *= 1 - .55 * Math.pow((y - .3) / .7, 2); else if (y < -.3) z *= 1 - .17 * Math.pow((-y - .3), 1.3); return z; };
  const w3 = (x, y, z) => mad(mad(mad(J.head, J.hx, x * J.R), J.hy, y * J.R), J.hz, z * J.R), f = (x, y, dz = 0) => cam.p(w3(x, drop(y), zs(x, y) + dz)), F = a => a.map(q => f(q[0], q[1], q[2] || 0));
  const pts = []; wd.forEach(([y, w], i) => { const zf = zs(0, y), zb = BK[i], yy = drop(y); for (let j = 0; j < 14; j++) { const a = j / 14 * TAU, sz = Math.sin(a), z = sz > 0 ? sz * zf : -sz * zb; pts.push(cam.p(w3(Math.cos(a) * w, yy, sz > 0 ? z : lerp(0, zb, -sz)))); } });
  const hl = hull(pts), view = nrm(sub(cam.pos, cam.mir ? [J.head[0], -J.head[1], J.head[2]] : J.head)); if (cam.mir) view[1] *= -1;
  const fz = dot(J.hz, view), fx = dot(J.hx, view), sk = M.skin, lit = LT[0] * 1, yawS = Math.sign(fx) || 1;
  // ears
  const capf = () => { const g = (a, e) => { const ce = Math.cos(e), x = Math.sin(a) * ce, y = Math.sin(e), z = Math.cos(a) * ce; return [x, y, z]; }, hlY = (x, z) => z > .1 ? (wh ? .62 - .55 * Math.pow(Math.abs(x - .1), 1.6) : .6 - .5 * x * x) : -.55, NA = R > 60 ? 44 : 20, NE = R > 60 ? 22 : 9, col = mix(M.hair.l, M.hair.s, wh ? .55 : .5); X.fillStyle = css(col); X.strokeStyle = css(col); X.lineWidth = 1.5;
    const lo = a => { for (let e = -.6; e < 1.5; e += .03) { const m = g(a, e); if (m[1] >= hlY(m[0], m[2])) return e; } return 1.5; }; let L0 = lo(0); for (let i = 0; i < NA; i++) { const a0 = i / NA * TAU, a1 = (i + 1) / NA * TAU, L1 = lo(a1); for (let j = 0; j < NE; j++) { const q = f => [lerp(L0, 1.57, f), lerp(L1, 1.57, f)], [e0, f0] = q(j / NE), [e1, f1] = q((j + 1) / NE), m = g((a0 + a1) / 2, (e0 + e1) / 2), n = add(add(mul(J.hx, m[0]), mul(J.hy, m[1])), mul(J.hz, m[2])); if (dot(n, view) < -.05) continue; path([g(a0, e0), g(a1, f0), g(a1, f1), g(a0, e1)].map(v => cam.p(w3(v[0] * .97, v[1] * 1.05, v[2] * 1.0)))); X.fill(); X.stroke(); } L0 = L1; } };
  if (R > 14) for (const s of [-1, 1]) if (s * fx > -.25) { const e = [[.86, -.02, .02], [.98, .06, -.08], [1.02, -.12, -.12], [.95, -.36, -.06], [.86, -.42, .02]].map(q => cam.p(w3(q[0] * s, q[1], q[2]))); cel(e, sk, R * .1, { seed: 8, line: .8 }); }
  if (fz > -.15 && fz < .55) { const np = [[.0, -.05, 0], [0, -.3, .1], [0, -.5, wh ? .27 : .24], [0, -.57, wh ? .24 : .2], [0, -.63, .0], [0, -.7, .06], [0, -.79, .09], [0, -.86, .06], [0, -.92, .1], [0, -1.0, .02]].map(q => f(...q)); np.push(f(-yawS * .0, -.5, -.3)); fill(np, sk.l); stroke(np.slice(0, 10), LW * .8, sk.n, { seed: 71 }); }
  cel(hl, sk, R * .0, { seed: 12, line: 0 });
  // broad shadow mass: the cheek turned from the light
  X.save(); path(hl, true); X.clip();
  const sd = LT[0] * (J.hx[0] * cam.r[0] + J.hx[1] * cam.r[1] + J.hx[2] * cam.r[2]) > 0 ? -1 : 1, e0 = wh ? .62 : .5;
  const sh = [[sd * .5, 1.1], [sd * (e0 + .04), .45], [sd * (e0 + .1), .1], [sd * (e0 - .02), -.1], [sd * (e0 + .1), -.34], [sd * (e0 - .08), -.58], [sd * (e0 - .22), -.86], [sd * .2, -1.16], [sd * .05, -1.4]].map(q => f(...q)), far = [[sd * 1.02, -1.5, -.9], [sd * 1.3, -.4, -1.1], [sd * 1.1, 1.2, -.9]].map(q => cam.p(w3(...q)));
  fill([...sh, ...far], sk.s, 1, false);
  if (R > 45) { stroke(sh.slice(1, 8), LW * .28, sk.n, { seed: 13, a: .45 }); hatch(f(sd * (e0 - .06), -.3), f(sd * (e0 - .2), -.86), [(sh[4][0] - f(0, -.34)[0]) / R * .5 + .2, .62], wh ? 6 : 11, R * (wh ? .13 : .2), LW * .3, sk.n, 21, .65); }
  // hair shadow on forehead
  fill((wh ? [[-.95, .2], [-.7, .22], [-.5, .46], [-.16, .52], [.08, .58], [.32, .5], [.6, .36], [.95, .1], [1.0, 1.2], [-1.0, 1.2]] : [[-.95, .5], [-.6, .36], [-.42, .5], [-.16, .34], [.08, .5], [.32, .36], [.62, .48], [.95, .34], [1.0, 1.2], [-1.0, 1.2]]).map(q => f(...q)), sk.s, 1, false);
  if (fz > -.2) {
    const eyeOK = s => fz * .93 + s * fx * .36 > .12;
    // ---- nose
    const ns = -sd; fill(F([[0, -.5, .24], [sd * .13, -.58, .05], [0, -.64, .1], [-sd * .06, -.6, .14]]), sk.s);
    if (R > 10) { stroke(F([[-.07, -.6, .1], [0, -.645, .15], [.08, -.6, .1]]), LW * .5, sk.n, { seed: 31 }); if (R > 30) { if (Math.abs(fx) > .16) stroke(F([[yawS * -.07, .02, .02], [yawS * -.075, -.22, .08], [yawS * -.03, -.47, .24], [yawS * -.05, -.55, .22]]), LW * (.3 + .35 * clamp(Math.abs(fx) * 1.4)), sk.n, { seed: 32, in: .5, out: .2, a: .85 }); stroke(F([[sd * .14, -.52, .03], [sd * .15, -.6, .03], [sd * .1, -.63, .05]]), LW * .4, sk.n, { seed: 33 }); } }
    if (R > 10) for (const s of [-1, 1]) if (eyeOK(s)) wh ? eyeW(f, F, s, ex, sk, M, R, fx) : eyeK(f, F, s, ex, sk, M, R);
    else ; else for (const s of [-1, 1]) if (eyeOK(s) && R > 4) stroke(F([[s * .2, -.2], [s * .55, -.14]]), R * .12, sk.n, { seed: 40 + s });
    wh ? mouthW(f, F, ex, sk, R) : mouthK(f, F, ex, sk, R);
    if (!wh && R > 18) rage(f, F, ex, sk, R);
    // cuts
    if (ex.cuts && R > 9) { const CT = [[[.2, -.5], [.44, -.56], [.66, -.5]], [[-.66, -.42], [-.5, -.62], [-.3, -.74]], [[-.1, .2], [.1, .12], [.34, .14]]]; for (let i = 0; i < ex.cuts; i++) { stroke(F(CT[i]), LW * .9, c('#c4102a'), { seed: 60 + i }); if (R > 60) { const d = F([CT[i][1], [CT[i][1][0] + .01, CT[i][1][1] - .2]]); stroke(d, LW * .55, c('#a80d22'), { seed: 66 + i, in: 0 }); } } }
  }
  X.restore(); contour(hl, LW * .95, sk.n, { seed: 14, gap: .15, k: 4, loose: R > 60 ? LW * .9 : 0 });
  if (R > 40) { stroke(hl.filter(q => 1).slice(0, 5), LW * .3, sk.n, { seed: 19, a: .5 }); }
  if (R > 14) for (const s_ of [-1, 1]) if (s_ * fx > .3) { const e = [[.9, .0, .0], [1.0, .08, -.12], [1.03, -.12, -.16], [.95, -.38, -.06], [.88, -.4, .04]].map(q => cam.p(w3(q[0] * s_, q[1], q[2]))); cel(e, sk, R * .1, { seed: 8, line: .8 }); stroke([e[0], e[2], e[3]], LW * .4, sk.n, { seed: 9 }); }
  capf(); locks(cam, J, past, M.hair, E, true, R);
  LW = lw0;
}
function eyeW(f, F, s, ex, sk, M, R, fx) {
  const o = clamp(ex.lid, 0, 1.5) * .74, lum = ex.lum, up = -.2 + .165 * o, lo = -.2 - .08 * Math.min(1, o + .2), lx = ex.look[0], ly = ex.look[1], ln = mix(sk.n, c('#1b1a3a'), .5);
  const U = [[s * .14, -.262], [s * .23, -.2 + (up + .2) * .62], [s * .37, up], [s * .53, up + .0], [s * .67, -.105]], D = [[s * .58, lo + .06], [s * .42, lo], [s * .25, lo - .005]], sh = F([...U, ...D]);
  fill(F([[s * .1, -.28], [s * .2, .0], [s * .4, .06], [s * .62, -.02], [s * .68, -.16], [s * .5, -.16], [s * .3, -.14]]), mix(sk.s, sk.l, .35), .8, true); // soft lid plane
  fill(sh, c('#eef3fb'), 1, true);
  if (o > .12) { clipTo(sh, true);
    const ic = [s * .375 + lx * .13, -.19 + ly * .07], rx = .112, ry = .138, ring = (k, dx = 0, dy = 0) => [...Array(14)].map((_, i) => f(ic[0] + dx + Math.cos(i / 14 * TAU) * rx * k, ic[1] + dy + Math.sin(i / 14 * TAU) * ry * k));
    const a = mix(c('#3f8fdc'), c('#8fe6ff'), lum), b = mix(c('#9fdcff'), c('#ffffff'), lum * .8);
    fill(ring(1.08), mix(c('#173a78'), c('#2b8fe8'), lum), 1, true); fill(ring(.94), a, 1, true); fill(ring(.68, 0, -.035), b, 1, true); fill(ring(.36), mix(c('#10234f'), c('#1b57b0'), lum), 1, true);
    if (R > 90) for (let i = 0; i < 16; i++) { const q = i / 16 * TAU + .2; stroke([f(ic[0] + Math.cos(q) * rx * .42, ic[1] + Math.sin(q) * ry * .42), f(ic[0] + Math.cos(q) * rx * .9, ic[1] + Math.sin(q) * ry * .9)], LW * .22, i % 2 ? c('#e8fbff') : c('#1d4c98'), { seed: i + 300, a: .8 }); }
    fill(F([[s * .1, .1], [s * .7, .1], [s * .7, -.08], [s * .1, up - .06]]), c('#8fa0cf'), .5); // cast shadow of the lid
    fill(ring(.2, -.05, .06), [255, 255, 255], 1, true); fill(ring(.11, .05, -.07), [255, 255, 255], .9, true); X.restore(); }
  stroke(F(U), LW * 1.15, ln, { seed: 80 + s, in: .35, out: .1 }); stroke(F([D[0], D[1], D[2]]), LW * .28, sk.n, { seed: 83 + s }); stroke(F([[s * .2, up + .0], [s * .38, up + .085], [s * .58, up + .03]]), LW * .3, sk.n, { seed: 84 + s, a: .8 });
  const nl = R > 60 ? 13 : 5; // white lashes, set off by the darker lid
  if (R > 24) for (let i = 0; i < nl; i++) { const u = i / (nl - 1), k = u * 3.99, j = Math.min(3, k | 0), a = U[j], b = U[j + 1], x = lerp(a[0], b[0], k - j), y = lerp(a[1], b[1], k - j), L = .07 + .12 * u; const t = [f(x, y), f(x + s * L * (.15 + .55 * u), y + L * (.7 - .25 * u), .07), f(x + s * L * (.5 + .9 * u), y + L * (.9 - .4 * u), .12)]; if (R > 90) stroke(t, LW * .5, sk.s, { seed: 90 + i, in: 0, out: .8 }); stroke(t, LW * .36, [255, 255, 255], { seed: 90 + i, in: 0, out: .8 }); }
  stroke(F([[s * .1, .045], [s * .3, .15], [s * .52, .2], [s * .74, .13]]), LW * 1.1, mix(M.hair.s, M.hair.n, .5), { seed: 110 + s, in: .2, out: .5 }); if (R > 60) stroke(F([[s * .14, .065], [s * .34, .165], [s * .6, .19]]), LW * .35, M.hair.l, { seed: 112 + s });
}
function mouthW(f, F, ex, sk, R) { const o = ex.mouth * .5; if (R < 9) return;
  if (o > .05) fill(F([[-.13, -.86], [0, -.85], [.13, -.86], [.07, -.88 - o * .2], [-.07, -.88 - o * .2]]), c('#7a2f4a'), 1, true);
  stroke(F([[-.17, -.862], [-.05, -.85], [0, -.86], [.05, -.85], [.17, -.862]]), LW * .5, sk.n, { seed: 120, in: .3, out: .3 }); if (R > 30) { fill(F([[-.12, -.855], [-.04, -.82], [0, -.835], [.04, -.82], [.12, -.855]]), mix(sk.s, c('#d8707e'), .35), .65, true); stroke(F([[-.07, -.945 - o * .2], [0, -.955 - o * .2], [.07, -.945 - o * .2]]), LW * .36, sk.n, { seed: 122, a: .7 }); } }
function eyeK(f, F, s, ex, sk, M, R) {
  const g = ex.rage, BR = c('#0d0812');
  fill(F([[s * .08, -.06], [s * .3, .08], [s * .66, .1], [s * .7, -.2], [s * .5, -.34], [s * .2, -.34]]), mix(sk.s, sk.l, .12), 1, true);
  if (s < 0) { // right eye: shut for good, simple vertical scar
    stroke(F([[-.16, -.24], [-.34, -.29], [-.5, -.27], [-.62, -.2]]), LW * .9, sk.n, { seed: 140 }); if (R > 30) { stroke(F([[-.2, -.16], [-.4, -.14], [-.58, -.12]]), LW * .35, sk.n, { seed: 141, a: .8 }); hatch(f(-.24, -.3), f(-.54, -.29), [-.15, .9], 5, R * .07, LW * .35, sk.n, 142); }
    stroke(F([[-.37, .34], [-.395, .05], [-.385, -.25], [-.41, -.58]]), LW * .95, mix(sk.s, c('#7a1f2c'), .5), { seed: 143, in: .2, out: .3 }); stroke(F([[-.36, .3], [-.38, 0], [-.37, -.5]]), LW * .35, sk.h, { seed: 144 });
  } else {
    const o = clamp(ex.lid, 0, 1.3), up = -.2 + .15 * o, sh = F([[.14, -.3], [.24, -.17], [.4, up + .0], [.56, up + .02], [.66, -.12], [.58, -.27], [.42, -.33 - .02 * o], [.26, -.33]]);
    fill(sh, c('#f4ece4'), 1, true); if (o > .1) { clipTo(sh, true); const ic = [.4 + ex.look[0] * .12, -.2 + ex.look[1] * .06], k = 1 - g * .25, ring = (r, dx = 0, dy = 0) => [...Array(12)].map((_, i) => f(ic[0] + dx + Math.cos(i / 12 * TAU) * .105 * r * k, ic[1] + dy + Math.sin(i / 12 * TAU) * .12 * r * k));
      if (R > 90) for (let i = 0; i < 9; i++) { const a = hash(i + 5) * TAU; stroke([f(.4 + Math.cos(a) * .24, -.22 + Math.sin(a) * .14), f(.4 + Math.cos(a + .2) * .17, -.22 + Math.sin(a + .3) * .1), f(.4 + Math.cos(a) * .13, -.21 + Math.sin(a) * .07)], LW * .2, c('#c43a3e'), { seed: 150 + i, a: .8 }); }
      fill(ring(1.1), BR, 1, true); fill(ring(.82), mix(c('#4a2320'), c('#a51822'), ex.lum), 1, true); fill(ring(.45), c('#050205'), 1, true); fill(ring(.24, -.035, .05), [255, 250, 240], 1, true); fill(F([[.1, .1], [.75, .1], [.7, -.06], [.1, -.22]]), sk.n, .4); X.restore(); }
    stroke(F([[.12, -.31], [.24, -.17], [.4, up], [.56, up + .02], [.68, -.1]]), LW * 1.25, sk.n, { seed: 145, in: .2, out: .2 }); stroke(F([[.64, -.15], [.56, -.29], [.4, -.345], [.24, -.34]]), LW * .5, sk.n, { seed: 146 }); if (R > 45) { stroke(F([[.16, -.36], [.34, -.42], [.58, -.36]]), LW * .4, sk.n, { seed: 147, a: .8 }); hatch(f(.24, -.38), f(.56, -.38), [-.35, .8], 6, R * .09, LW * .32, sk.n, 148); }
  }
  const bi = .0 - g * .1, bo = .22 + g * .06; fill(F([[s * .07, bi - .05], [s * .12, bi + .11], [s * .42, bo - .0], [s * .72, bo - .05], [s * .8, bo - .14], [s * .45, bo - .14], [s * .2, bi - .06]]), BR, 1, false); if (R > 60) hatch(f(s * .16, bi + .07), f(s * .66, bo - .04), [s * .5, -.75], 9, R * .1, LW * .5, BR, 155);
}
function mouthK(f, F, ex, sk, R) {
  const o = ex.mouth, D = c('#1c050c');
  if (o < .08) { stroke(F([[-.32, -.9], [-.12, -.84], [.1, -.85], [.34, -.92]]), LW * .9, sk.n, { seed: 160 }); if (R > 30) { fill(F([[-.24, -.875], [.0, -.845], [.26, -.885], [.2, -.94], [-.18, -.935]]), c('#e8dccb'), 1, false); for (let i = 0; i < 6; i++) stroke(F([[-.18 + i * .075, -.86], [-.18 + i * .075, -.935]]), LW * .3, sk.n, { seed: 161 + i }); stroke(F([[-.14, -1.04], [0, -1.02], [.14, -1.04]]), LW * .5, sk.n, { seed: 170 }); } return; }
  const k = .3 + .7 * o, L = (x, y) => [x, y], top = [[-.42 * k, -.8], [-.3, -.72], [-.1, -.7], [.1, -.7], [.3, -.72], [.44 * k, -.79]], bot = [[.44 * k, -.92], [.34, -1.03], [.12, -1.09], [-.12, -1.09], [-.33, -1.03], [-.43 * k, -.93]], m = F([...top, ...bot]);
  fill(m, D, 1, false); clipTo(m, false);
  fill(F([[-.24, -1.15], [-.2, -.99], [-.05, -.955], [.06, -.975], [.2, -.955], [.26, -1.0], [.28, -1.15]]), c('#8f2b38'), 1, true); if (R > 40) stroke(F([[.02, -.98], [0, -1.04], [.01, -1.1]]), LW * .5, D, { seed: 171 });
  fill(F([[-.4, -.7], [.42, -.7], [.37, -.775], [.27, -.765], [.25, -.8], [.16, -.775], [0, -.78], [-.16, -.775], [-.24, -.8], [-.27, -.765], [-.37, -.775]]), c('#f5e9d8')); fill(F([[-.34, -1.12], [-.33, -1.0], [-.24, -1.035], [-.2, -1.01], [-.1, -1.045], [.1, -1.045], [.2, -1.01], [.25, -1.035], [.34, -1.0], [.36, -1.12]]), c('#dccbb8'));
  if (R > 30) for (let i = 0; i < 9; i++) { const x = -.32 + i * .08; stroke(F([[x, -.69], [x, -.772]]), LW * .28, sk.n, { seed: 180 + i }); stroke(F([[x, -1.04], [x, -1.11]]), LW * .28, sk.n, { seed: 190 + i }); }
  if (R > 80) for (const x of [-.27, .22]) stroke(F([[x, -.79], [x + .02, -.9], [x - .01, -1.01]]), LW * .18, c('#f5e9e0'), { seed: 200 + x, a: .7 });
  X.restore(); contour(m, LW * .9, sk.n, { seed: 172, k: 4, gap: .1 });
  if (R > 30) { for (const s of [-1, 1]) { fill(F([[s * .84, -.3], [s * .58, -.5], [s * .5, -.78], [s * .56, -1.0], [s * .7, -.92], [s * .86, -.6]]), sk.s, 1, false); stroke(F([[s * .16, -.55, .03], [s * .34, -.6], [s * .47, -.72], [s * .5, -.84]]), LW * .85, sk.n, { seed: 174 + s, in: .2, out: .6 }); hatch(f(s * .46, -.66), f(s * .57, -.95), [s * .8, .35], 6, R * .14, LW * .4, sk.n, 176 + s); } stroke(F([[-.16, -1.19], [0, -1.165], [.17, -1.19]]), LW * .6, sk.n, { seed: 178 }); }
}
function rage(f, F, ex, sk, R) {
  const g = ex.rage; if (g < .2) return; for (const s of [-1, 1]) { stroke(F([[s * .05, .14, .03], [s * .055, .0, .03], [s * .1, -.08, .03]]), LW * .7, sk.n, { seed: 210 + s }); if (R > 30) { stroke(F([[s * .04, -.14, .06], [s * .12, -.2, .05], [s * .16, -.3, .03]]), LW * .45, sk.n, { seed: 212 + s }); stroke(F([[s * .05, -.3, .12], [s * .14, -.36, .08], [s * .24, -.38, .02]]), LW * .4, sk.n, { seed: 214 + s }); } }
  if (R > 45) { stroke(F([[-.34, .46], [-.1, .4], [.14, .42], [.38, .48]]), LW * .4, sk.n, { seed: 216, a: .8 }); stroke(F([[-.26, .6], [.02, .55], [.28, .61]]), LW * .35, sk.n, { seed: 217, a: .7 }); stroke(F([[.56, .62], [.6, .5], [.54, .42], [.62, .3]]), LW * .55, mix(sk.s, sk.n, .4), { seed: 218 }); hatch(f(-.5, -.5), f(-.62, -.85), [.5, .6], 8, R * .14, LW * .35, sk.n, 220); }
}

// ---- weapons ---------------------------------------------------------------------------
export function sword(cam, J, M) {
  const k = J.s / J.D.s, g = J.hR, d = J.wd, n = J.wn, w = nrm(cross(n, d)), pt = (a, b, t) => mad(mad(mad(g, d, a * k), w, b * k), n, t * k);
  if (J.st.who === 'W') {
    const q = [], r = [], bl = 1.02; for (let i = 0; i <= 7; i++) { const u = i / 7, b = Math.pow(u, 2) * .07; q.push(pt(.09 + bl * u, b + .016 * (1 - u * .9), 0)); r.push(pt(.09 + bl * u, b - .016 * (1 - u), 0)); }
    const A = q.map(p => cam.p(p)), Z = r.map(p => cam.p(p)); if (A.some(p => p[3] < cam.near) || Z.some(p => p[3] < cam.near)) return; const s = A[0][2];
    const mid = A.map((a, i) => [(a[0] + Z[i][0]) / 2, (a[1] + Z[i][1]) / 2]); stroke(mid, Math.max(2.6, s * .05), M.plate.n, { seed: 400, smooth: false, in: 0, out: .3, boil: .4 }); stroke(mid, Math.max(1.7, s * .03), M.plate.h, { seed: 400, smooth: false, in: 0, out: .3, boil: .4 });
    limb(cam, pt(-.12, 0, 0), pt(.07, 0, 0), .017, .016, .017, M.dark, { seed: 401 }); const gd = [pt(.07, -.09, .0), pt(.1, -.03, 0), pt(.1, .03, 0), pt(.06, .1, 0), pt(.05, .02, 0), pt(.05, -.02, 0)].map(p => cam.p(p)); cel(gd, M.gold, s * .02, { seed: 402, smooth: false }); return;
  }
  // the slab: taller than he is, nearly chest-wide
  const a0 = .24, a1 = 2.05, a2 = 2.36, hw = .23, th = .05, prof = [[a0, -hw], [a1, -hw], [a2, hw * .25], [a1 + .12, hw], [a0, hw]], top = prof.map(p => pt(p[0], p[1], th)), bot = prof.map(p => pt(p[0], p[1], -th));
  const vw = sub(cam.pos, cam.mir ? [g[0], -g[1], g[2]] : g); if (cam.mir) vw[1] *= -1; const face = dot(n, vw) > 0 ? 1 : -1, I = M.iron;
  const pa = cam.poly(top, 4), pb = cam.poly(bot, 4); if (!pa || !pb) return; const sil = hull([...pa, ...pb]), sc = cam.p(pt(1, 0, 0))[2];
  fill(sil, I.s); contour(sil, LW * 1.5, I.n, { seed: 410, k: 6, gap: .12, loose: LW * 1.5 });
  const fc = face > 0 ? pa : pb, ft = face * th; clipTo(sil); fill(fc, I.l);
  const q = (a, b) => cam.p(pt(a, b, ft)), sh = b => b * 1; const facing = Math.abs(dot(nrm(vw), n));
  const Ps = [[a0, -hw], [a1, -hw], [a2, hw * .25], [a1 + .05, -hw * .35], [a0, -hw * .45]].map(p => cam.p(pt(p[0], p[1], ft))); fill(Ps, mix(I.s, I.l, .25)); fill([[a0, hw], [a1 + .12, hw], [a2, hw * .25], [a1 + .1, hw * .66], [a0, hw * .7]].map(p => cam.p(pt(p[0], p[1], ft))), I.h);
  if (sc > 26) { stroke([q(a0, -hw * .45), q(1.2, -hw * .42), q(a1 + .05, -hw * .35), q(a2, hw * .25)], LW * .7, I.n, { seed: 411 }); stroke([q(a0, hw * .7), q(1.2, hw * .68), q(a1 + .1, hw * .66)], LW * .5, I.n, { seed: 412, a: .7 });
    for (let i = 0; i < 12; i++) { const a = .4 + hash(i + 3) * 1.8, b = (hash(i + 9) - .35) * .3, l = .08 + hash(i * 5) * .3; stroke([q(a, b), q(a + l, b + .03 * sn(i * 7))], LW * (.3 + .4 * hash(i)), i % 3 ? I.s : I.h, { seed: 420 + i, a: .8 }); } if (sc > 150) for (let i = 0; i < 5; i++) { const a = .4 + i * .42; hatch(q(a, -hw * .5), q(a + .3, -hw * .5), [q(a, 0)[0] - q(a - .06, -hw)[0] > 0 ? .8 : -.8, .3], 8, sc * .07, LW * .4, I.n, 440 + i, .6); } }
  X.restore();
  limb(cam, pt(-.42, 0, 0), pt(.18, 0, 0), .026, .024, .028, M.dark, { seed: 430, bands: [.2, .35, .5, .65, .8] }); const gd = blob(cam, [[pt(.2, -hw * 1.15, 0), .035], [pt(.2, hw * 1.15, 0), .035], [pt(.25, 0, 0), .05]]); if (gd) cel(gd, M.plate, sc * .04, { seed: 431 });
}

const mid3 = (a, b) => l3(a, b, .5);
// ---- whole figure ------------------------------------------------------------------------
export function fighter(cam, st, E, o = {}) {
  const J = solve(st), memo = new Map(), past = d => { if (d <= 0 || !st.at) return J; const k = Math.round(d * 1000); let q = memo.get(k); if (!q) { q = solve(st.at(d)); memo.set(k, q); } return q; };
  const P0 = cam.p(J.chest); if (P0[3] < cam.near * 1.2) return J; if ((P0[0] < -1500 || P0[0] > W + 1500 || P0[1] < -1500 || P0[1] > H + 1500) && P0[2] < 400) return J;
  const wh = st.who === 'W', M = o.flat ? null : E.pal[st.who], MM = o.flat ? new Proxy({}, { get: () => o.flat }) : M, s = J.s, bk = J.D.bk, sd = cam.sdir(E.pal.light); LT = [sd[0], sd[1]]; if (sd[2] > .55) LT = [sd[0] * .8, sd[1] * .8];
  LW = clamp(P0[2] * .0125 * (o.lw || 1), 1.05, 9) * (INK ? 1.5 : 1);
  // squash and stretch along on-screen motion
  const el = st.el || 0; cam.warp = null; if (el && st.vel) { const c0 = cam.p(J.pel), c1 = cam.p(mad(J.pel, st.vel, .02)); let ux = c1[0] - c0[0], uy = c1[1] - c0[1]; const l = Math.hypot(ux, uy); if (l > .5) cam.warp = { x: c0[0], y: c0[1], ux: ux / l, uy: uy / l, st: 1 + el, pq: 1 / Math.sqrt(1 + el) }; }
  if (o.halo) { for (const [a, r] of [[J.chest, .62], [J.pel, .6], [J.head, .42], [mid3(J.kR, J.kL), .55]]) { const q = cam.p(a), R_ = r * s * q[2]; const g = X.createRadialGradient(q[0], q[1], 0, q[0], q[1], R_ * 1.5); g.addColorStop(0, css(o.halo, .5)); g.addColorStop(.5, css(o.halo, .3)); g.addColorStop(1, css(o.halo, 0)); X.fillStyle = g; X.fillRect(q[0] - R_ * 1.5, q[1] - R_ * 1.5, R_ * 3, R_ * 3); } }
  const parts = [], dz = p => cam.v(p)[2], pu = (z, f) => parts.push([z, f]), mid = (a, b) => l3(a, b, .5);
  const view = nrm(sub(cam.pos, cam.mir ? [J.chest[0], -J.chest[1], J.chest[2]] : J.chest)); if (cam.mir) view[1] *= -1; const front = dot(J.Z, view);
  const leg = (h, k, a, t, sg) => {
    pu(dz(mid(h, k)), () => limb(cam, h, k, .082 * s * bk, .09 * s * bk, .058 * s * bk, MM.dark, { seed: 20 + sg, bands: wh ? [.55, .75] : [.5, .7, .85], bias: .08 }));
    pu(dz(mid(k, a)) - .02, () => { limb(cam, k, a, .06 * s * bk, .07 * s * bk, .042 * s * bk, MM.plate, { seed: 24 + sg, plate: 1, bands: [.16, .9], bias: -.12 });
      const kn = mad(k, J.fwd, .03 * s), b = blob(cam, [[kn, .055 * s * bk], [mad(kn, nrm(sub(h, k)), .07 * s), .03 * s * bk]]); if (b) cel(b, MM.plate, .05 * s * P0[2], { seed: 26 + sg });
      const ft = blob(cam, [[mad(a, t, -.045 * s), .046 * s * (wh ? 1 : 1.3)], [mad(mad(a, t, .17 * s * (wh ? 1 : 1.1)), [0, -1, 0], t[1] > -.3 ? .035 * s : 0), .03 * s * (wh ? .9 : 1.5)], [mad(a, [0, 1, 0], .0), .05 * s * (wh ? 1 : 1.25)]]); if (ft) cel(ft, wh ? MM.plate : MM.dark, .05 * s * P0[2], { seed: 28 + sg }); });
  };
  leg(J.hipR, J.kR, J.aR, J.tR, 1); leg(J.hipL, J.kL, J.aL, J.tL, 2);
  const arm = (sh, e, h, sg) => { const iron = !wh && sg === 2, bare = !wh && sg === 1;
    pu(dz(mid(sh, e)) - .03, () => { limb(cam, sh, e, .062 * s * bk, .064 * s * bk, .047 * s * bk, bare ? MM.skin : MM.dark, { seed: 40 + sg, bias: .1 }); if (bare && st.ex && st.ex.cuts > 1) { const q = u => cam.p(l3(sh, e, u)); stroke([q(.4), q(.6)], LW * 1.3, c('#c4102a'), { seed: 48 }); } });
    pu(dz(mid(e, h)) - .05, () => { limb(cam, e, h, .052 * s * bk, .056 * s * bk, .036 * s * bk, iron ? MM.arm : bare ? MM.skin : MM.plate, { seed: 44 + sg, bands: iron ? [.1, .3, .5, .7, .9] : wh ? [.12, .85] : [.8], plate: wh || iron, bias: .1 }); const dr = nrm(sub(h, e)), b = blob(cam, [[h, .043 * s * (wh ? .9 : 1.45)], [mad(h, dr, .045 * s), .036 * s * (wh ? .9 : 1.5)]]); if (b) cel(b, iron ? MM.arm : wh ? MM.plate : MM.skin, .035 * s * P0[2], { seed: 46 + sg, in: P0[2] > 220 ? () => { const H0 = cam.p(h), r = .05 * s * P0[2]; for (let i = -1; i < 3; i++) stroke([[H0[0] + i * r * .35 - r * .2, H0[1] - r * .1], [H0[0] + i * r * .35, H0[1] + r * .7]], LW * .6, MM.plate.n, { seed: 50 + i }); } : null }); });
    pu(dz(sh) - .09, () => { // pauldron
      const out = mul(J.X, sg === 1 ? -1 : 1), q = mad(mad(sh, out, .035 * s), J.Y, .02 * s), b = blob(cam, [[q, .07 * s * bk], [mad(q, out, .035 * s * bk), .062 * s * bk], [mad(q, nrm(sub(e, sh)), .08 * s), .058 * s * bk]]);
      if (wh && P0[2] > 40) for (let i = 3; i >= 0; i--) { const d0 = nrm(add(mul(out, .9 - i * .12), add(mul(J.Y, .55 - i * .42), mul(J.Z, -.45)))), r = mad(q, out, .02 * s), t = mad(r, d0, (.26 - i * .025) * s), wv = mul(nrm(cross(d0, view)), .034 * s), m = mad(r, d0, .13 * s); cel([add(r, wv), add(m, mul(wv, 1.15)), t, sub(m, mul(wv, .9)), sub(r, wv)].map(p => cam.p(p)), MM.plate, .02 * s * P0[2], { smooth: false, seed: 52 + i + sg * 8, line: .8 }); }
      if (b) cel(b, MM.plate, .09 * s * P0[2] * bk, { seed: 56 + sg, in: P0[2] > 60 ? () => { const a = cam.p(mad(q, J.Y, .03 * s)), r = .09 * s * bk * P0[2]; stroke([[a[0] - r, a[1] + r * .5], [a[0], a[1] + r * .15], [a[0] + r, a[1] + r * .55]], LW * .7, MM.plate.n, { seed: 58 + sg }); } : null }); }); };
  arm(J.shR, J.eR, J.hR, 1); arm(J.shL, J.eL, J.hL, 2);
  pu(dz(mid(J.pel, J.chest)), () => {
    const ws = l3(J.pel, J.chest, .42), q = (b, x, y, z) => mad(mad(mad(b, J.X, x * s * bk), J.Y, y * s), J.Z, z * s * bk);
    const lo = blob(cam, [[mad(J.pel, J.Xh, .055 * s * bk), .098 * s * bk], [mad(J.pel, J.Xh, -.055 * s * bk), .098 * s * bk], [ws, .09 * s * bk]]); if (lo) cel(lo, MM.dark, .1 * s * P0[2], { seed: 60 });
    const up = blob(cam, [[q(J.chest, .095, .02, .0), .105 * s * bk], [q(J.chest, -.095, .02, 0), .105 * s * bk], [q(J.chest, 0, .0, .045), .1 * s * bk], [ws, .092 * s * bk]]);
    if (up) cel(up, MM.plate, .12 * s * P0[2], { seed: 62, in: P0[2] > 45 ? () => {
      if (front > -.1) { const g = (x, y, z = .145) => cam.p(q(J.chest, x, y, z * (1 - x * x * 14))); stroke([g(0, .1), g(0, -.05, .155), g(0, -.28, .1)], LW * .8, MM.plate.n, { seed: 63 }); stroke([g(-.17, .0), g(-.08, -.09), g(0, -.06), g(.08, -.09), g(.17, .0)], LW * .9, MM.plate.n, { seed: 64 }); if (wh) for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) stroke([g(i * .055 - .025, -.13 - r * .07), g(i * .055, -.175 - r * .07), g(i * .055 + .025, -.13 - r * .07)], LW * .6, MM.plate.n, { seed: 65 + r * 5 + i }); else { stroke([g(-.16, .06), g(.14, -.2)], LW * 2.6, MM.dark.n, { seed: 69 }); stroke([g(-.15, -.16), g(.15, -.16)], LW * .8, MM.plate.n, { seed: 70 }); } }
    } : null });
    // tassets / feathered skirt plates
    const n = wh ? 5 : 4; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2.5, dr = add(mul(J.Xh, Math.sin(a)), mul(J.fwd, Math.cos(a))); if (dot(dr, view) < -.35) continue; const r = mad(mad(J.pel, dr, .1 * s * bk), J.Y, .05 * s), t = mad(mad(r, [0, -1, 0], (wh ? .25 : .2) * s), dr, .07 * s), wv = mul(nrm(cross(dr, J.Y)), (wh ? .048 : .075) * s * bk), m = l3(r, t, .55); cel((wh ? [add(r, wv), add(m, mul(wv, 1.1)), t, sub(m, mul(wv, 1.1)), sub(r, wv)] : [add(r, wv), add(t, mul(wv, 1.1)), sub(t, mul(wv, 1.1)), sub(r, wv)]).map(p => cam.p(p)), MM.plate, .04 * s * P0[2], { smooth: false, seed: 72 + i, line: .9 }); }
    const bt = [-.12, 0, .12].map(x => cam.p(mad(mad(mad(J.pel, J.Xh, x * s * bk), J.Y, .07 * s), J.fwd, (.1 - Math.abs(x) * .3) * s * bk))); if (dot(J.fwd, view) > 0) stroke(bt, LW * 2, wh ? MM.gold.l : MM.dark.n, { seed: 80, in: 0, out: 0 });
  });
  pu(dz(J.neck) - .03, () => { const cl = blob(cam, wh ? [[mad(J.neck, J.X, .035 * s), .05 * s], [mad(J.neck, J.X, -.035 * s), .05 * s], [mad(J.neck, J.Z, .03 * s), .05 * s]] : [[mad(mad(J.neck, J.X, .13 * s), J.Y, -.05 * s), .07 * s], [mad(mad(J.neck, J.X, -.13 * s), J.Y, -.05 * s), .07 * s], [mad(mad(J.neck, J.Z, .1 * s), J.Y, -.07 * s), .075 * s], [mad(J.neck, J.Z, -.06 * s), .08 * s]]); if (cl) cel(cl, wh ? MM.plate : MM.cloth, .05 * s * P0[2], { seed: 90, in: !wh && P0[2] > 90 ? () => { for (let i = 0; i < 5; i++) { const a = cam.p(mad(mad(J.neck, J.X, (-.16 + i * .06) * s), J.Z, .08 * s)), b = cam.p(mad(mad(mad(J.neck, J.X, (-.1 + i * .06) * s), J.Z, .15 * s), J.Y, -.12 * s)); stroke([a, [(a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2], b], LW * .9, MM.cloth.n, { seed: 91 + i }); } } : null }); });
  if (!o.noHead) pu(dz(J.head) - .06, () => head(cam, J, past, MM, E));
  if (st.sw && !o.noSword) { const sg = dz(mad(J.hR, J.wd, .8 * s)); pu(Math.min(dz(J.hR) - .01, lerp(dz(J.hR), sg, .5)), () => { const w = cam.warp; cam.warp = null; sword(cam, J, MM); cam.warp = w; }); }
  const cp = () => cape(cam, J, past, MM.cloth, E, !wh, wh ? 300 : 340); if (!o.noCape) { const dc = dz(J.chest), off = front > 0 ? 1.2 : -.07; pu(dc + off * s, cp); }
  parts.sort((a, b) => b[0] - a[0]); for (const p of parts) p[1](); cam.warp = null; return J;
}
