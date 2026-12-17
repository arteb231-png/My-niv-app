// Flat hand-inked stickman rig drawn into a 2D canvas (card texture).
// Units: metres in card space, x = forward (facing dir), y = up, feet on ground at y=0.
export const CARD_M = 2.8;          // card covers 2.8 x 2.8 m
export const CARD_PX = 1024;
export const PPM = CARD_PX / CARD_M;
export const GROUND_PX = 1004;      // canvas y of ground line
export const INK = '#1c1510';

const D2R = Math.PI / 180;
const dir = a => [Math.sin(a * D2R), -Math.cos(a * D2R)];

// ---------- poses ----------
export const BASE = {
  lean: 2, head: 0, y: 0, squash: 1, look: 0.6,
  aN: [10, 12], aF: [-8, 10],     // near / far arm: [shoulder, elbow]
  lN: [5, 3], lF: [-5, 3],        // near / far leg: [hip, knee]
  hN: 'fist', hF: 'fist',         // hand shapes: fist | palm | point | pinch | none
};
export function pose(over = {}) { return { ...BASE, ...over }; }

const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const smooth = t => t * t * (3 - 2 * t);
export function mix(p, q, t) {
  const o = {};
  for (const k in p) {
    const a = p[k], b = q[k] ?? a;
    if (Array.isArray(a)) o[k] = a.map((v, i) => lerp(v, b[i], t));
    else if (typeof a === 'number') o[k] = lerp(a, b, t);
    else o[k] = t < 0.5 ? a : b;
  }
  for (const k in q) if (!(k in o)) o[k] = q[k];
  return o;
}
// key-pose interpolation: keys = [[frame, poseOverrides], ...]
export function keys(f, ks, base = BASE, ez = ease) {
  const P = ks.map(([fr, o]) => [fr, { ...base, ...o }]);
  if (f <= P[0][0]) return P[0][1];
  for (let i = 0; i < P.length - 1; i++) {
    const [f0, p0] = P[i], [f1, p1] = P[i + 1];
    if (f <= f1) return mix(p0, p1, ez((f - f0) / Math.max(1, f1 - f0)));
  }
  return P[P.length - 1][1];
}
// procedural walk cycle (phase in cycles)
export function walk(ph, amt = 1, over = {}) {
  const s = Math.sin(ph * 2 * Math.PI), c = Math.cos(ph * 2 * Math.PI);
  return pose({
    lean: 6 * amt, y: Math.abs(c) * 0.035 * amt - 0.02 * amt,
    lN: [24 * s * amt, Math.max(0, 38 * Math.sin(ph * 2 * Math.PI + 1.9)) * amt + 4],
    lF: [-24 * s * amt, Math.max(0, 38 * Math.sin(ph * 2 * Math.PI + 1.9 + Math.PI)) * amt + 4],
    aN: [-22 * s * amt, 18 + 10 * amt], aF: [22 * s * amt, 18 + 10 * amt],
    ...over,
  });
}

// ---------- emotions ----------
const EMO = {
  neutral:    { brow: 0, browY: 0, eye: 1, curve: 0.15, open: 0, smirk: 0, wink: 0 },
  happy:      { brow: -6, browY: 0.01, eye: 0.75, curve: 0.85, open: 0.25, smirk: 0, wink: 0 },
  sad:        { brow: -24, browY: 0.005, eye: 0.85, curve: -0.7, open: 0, smirk: 0, wink: 0 },
  angry:      { brow: 26, browY: -0.012, eye: 0.85, curve: -0.5, open: 0.1, smirk: 0, wink: 0 },
  smug:       { brow: 10, browY: 0, eye: 0.55, curve: 0.45, open: 0, smirk: 0.8, wink: 0 },
  shocked:    { brow: -14, browY: 0.035, eye: 1.45, curve: -0.2, open: 0.9, smirk: 0, wink: 0 },
  determined: { brow: 18, browY: -0.008, eye: 0.9, curve: -0.15, open: 0, smirk: 0, wink: 0 },
  bored:      { brow: 0, browY: -0.005, eye: 0.45, curve: -0.15, open: 0, smirk: 0, wink: 0 },
  sly:        { brow: 8, browY: 0.01, eye: 0.8, curve: 0.6, open: 0, smirk: 1, wink: 1 },
  gossip:     { brow: -10, browY: 0.015, eye: 1.1, curve: 0.3, open: 0.35, smirk: 0.4, wink: 0 },
  yawn:       { brow: -8, browY: 0.01, eye: 0.05, curve: 0, open: 1.2, smirk: 0, wink: 0 },
  proud:      { brow: -4, browY: 0.01, eye: 0.6, curve: 0.9, open: 0.15, smirk: 0, wink: 0 },
};
export function emotionTrack(track, blinks = []) {
  // track: [[frame,'emo'], ...] -> smoothly blends over 6 frames
  return f => {
    let i = 0;
    while (i < track.length - 1 && f >= track[i + 1][0]) i++;
    const cur = EMO[track[i][1]];
    const prev = i > 0 ? EMO[track[i - 1][1]] : cur;
    const t = Math.min(1, (f - track[i][0]) / 6);
    const e = {};
    for (const k in cur) e[k] = lerp(prev[k], cur[k], smooth(Math.max(0, t)));
    for (const b of blinks) { const d = f - b; if (d >= 0 && d < 5) e.eye *= [0.4, 0.05, 0.05, 0.4, 0.8][d]; }
    return e;
  };
}

// ---------- ink strokes with "boil" ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function stroke(ctx, pts, w, color = INK, seed = 1, wob = 1.4) {
  const r = rng(seed);
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = w;
  ctx.beginPath();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const jx = (r() - 0.5) * wob, jy = (r() - 0.5) * wob;
    if (i === 0) ctx.moveTo(x + jx, y + jy); else ctx.lineTo(x + jx, y + jy);
  }
  ctx.stroke();
}
// subdivide a polyline so boil wobble reads as hand-drawn
function sub(pts, k = 4) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) {
    const t = j / k; o.push([lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]);
  }
  o.push(pts[pts.length - 1]); return o;
}
function blob(ctx, pts, fill, w, seed) {
  ctx.fillStyle = fill; ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fill();
  stroke(ctx, sub([...pts, pts[0]], 3), w, INK, seed, 1.6);
}
function circ(cx, cy, r, n = 28, sx = 1, sy = 1) {
  const o = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.push([cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy]); } return o;
}

// ---------- skeleton ----------
export function solve(p) {
  const pel0 = [0, 0.86];
  const leg = (h, k) => { const a = dir(h), b = dir(h - k); const kn = [pel0[0] + a[0] * 0.43, pel0[1] + a[1] * 0.43]; return [kn, [kn[0] + b[0] * 0.43, kn[1] + b[1] * 0.43]]; };
  const [kN, fN] = leg(...p.lN), [kF, fF] = leg(...p.lF);
  const lift = -Math.min(fN[1], fF[1]) + (p.y || 0);
  const up = v => [v[0], v[1] + lift];
  const pel = up(pel0);
  const L = p.lean * D2R;
  const neck = [pel[0] + Math.sin(L) * 0.5, pel[1] + Math.cos(L) * 0.5];
  const H = (p.lean + p.head) * D2R;
  const head = [neck[0] + Math.sin(H) * 0.2, neck[1] + Math.cos(H) * 0.2];
  const sh = [neck[0] - Math.sin(L) * 0.04, neck[1] - Math.cos(L) * 0.04];
  const arm = ([s, e]) => { const a = dir(s + p.lean * 0.5), b = dir(s + e + p.lean * 0.5); const el = [sh[0] + a[0] * 0.3, sh[1] + a[1] * 0.3]; return [el, [el[0] + b[0] * 0.28, el[1] + b[1] * 0.28], s + e + p.lean * 0.5]; };
  const [eN, hN, angN] = arm(p.aN), [eF, hF, angF] = arm(p.aF);
  return { pel, neck, head, sh, kN: up(kN), fN: up(fN), kF: up(kF), fF: up(fF), eN, hN, eF, hF, angN, angF };
}

// ---------- full character drawing ----------
// spec: {kind, shirt, pants, skirt, hair, hairStyle, glasses, pearls, cross, cap, gown, stubble, tie, scale}
// opts: {facing:+1|-1, f, talk 0..1, prop:'box'|'phone'|'handbag'|'diploma'|null, frazzle, soot}
export function drawActor(ctx, spec, p, emo, opts = {}) {
  const F = opts.facing || 1, f = opts.f || 0;
  const S = (spec.scale || 1) * (p.squash || 1);
  const SX = (spec.scale || 1) / Math.sqrt(p.squash || 1);
  const boil = Math.floor(f / 3) * 97;
  const X = v => CARD_PX / 2 + v[0] * PPM * SX * F;
  const Y = v => GROUND_PX - v[1] * PPM * S;
  const P = v => [X(v), Y(v)];
  const sk = solve(p);
  const W = 9.5 * (spec.scale || 1);           // ink line width (px)
  const sd = (k) => boil + k * 131 + (spec.seed || 0);

  const limb = (a, b, c, col, k, w = W) => {
    if (col) stroke(ctx, sub([P(a), P(b), P(c)], 5), w * 2.0, col, sd(k + 50), 0.6);
    stroke(ctx, sub([P(a), P(b), P(c)], 5), w, INK, sd(k), 1.5);
  };
  const hand = (pt, shape, ang, k) => {
    const [x, y] = P(pt); const r = 0.052 * PPM * S;
    ctx.save(); ctx.translate(x, y);
    const a = (F > 0 ? ang : -ang) * D2R;
    ctx.rotate(a);
    ctx.fillStyle = spec.skin || '#fbf1e1';
    if (shape === 'palm') {
      blob(ctx, circ(0, r * 0.9, r * 1.25, 16, 0.95, 1.15), spec.skin || '#fbf1e1', W * 0.7, sd(k));
      for (let i = -1.5; i <= 1.5; i += 1) stroke(ctx, [[i * r * 0.55, r * 1.6], [i * r * 0.62, r * 2.7]], W * 0.75, INK, sd(k + i * 3));
      stroke(ctx, [[-r * 1.1, r * 0.6], [-r * 2.0, r * 0.2]], W * 0.75, INK, sd(k + 9));
    } else if (shape === 'point') {
      blob(ctx, circ(0, 0, r, 14), spec.skin || '#fbf1e1', W * 0.7, sd(k));
      stroke(ctx, [[0, r * 0.6], [0, r * 2.6]], W * 0.8, INK, sd(k + 3));
    } else if (shape !== 'none') {
      blob(ctx, circ(0, 0, r * (shape === 'pinch' ? 0.8 : 1), 14), spec.skin || '#fbf1e1', W * 0.7, sd(k));
      if (shape === 'pinch') { stroke(ctx, [[0, r * 0.6], [-r * 0.5, r * 1.8]], W * 0.7, INK, sd(k + 4)); stroke(ctx, [[0, r * 0.6], [r * 0.5, r * 1.7]], W * 0.7, INK, sd(k + 5)); }
    }
    ctx.restore();
  };

  // ---- far limbs
  const pantsCol = spec.pants;
  limb(sk.pel, sk.kF, sk.fF, pantsCol && shade(pantsCol, 0.82), 1);
  foot(ctx, P(sk.fF), F, W, sd(2), spec.shoe);
  limb(sk.sh, sk.eF, sk.hF, spec.sleeve !== false && spec.shirt && shade(spec.shirt, 0.82), 3, W * 0.95);
  hand(sk.hF, p.hF, sk.angF, 4);
  if (opts.prop === 'handbag') bag(ctx, P(sk.eF), W, sd(70), spec.bag || '#7b3b46');

  // ---- torso / clothes
  const L = p.lean * D2R;
  const tdir = [Math.sin(L), Math.cos(L)], tn = [Math.cos(L), -Math.sin(L)];
  const at = (t, side) => { const b = [lerp(sk.pel[0], sk.neck[0], t), lerp(sk.pel[1], sk.neck[1], t)]; return [b[0] + tn[0] * side, b[1] + tn[1] * side]; };
  if (spec.gown) {
    const g = [at(0.95, -0.15), at(0.95, 0.15), [sk.pel[0] + 0.25, sk.pel[1] - 0.42], [sk.pel[0] - 0.25, sk.pel[1] - 0.42]].map(P);
    blob(ctx, g, spec.gown, W * 0.9, sd(9));
  }
  if (spec.skirt) {
    const top = at(0.12, 0);
    const sk2 = [[top[0] - 0.12, top[1]], [top[0] + 0.12, top[1]], [sk.pel[0] + 0.24, sk.pel[1] - 0.4], [sk.pel[0] - 0.24, sk.pel[1] - 0.4]].map(P);
    blob(ctx, sk2, spec.skirt, W * 0.9, sd(10));
  }
  if (spec.shirt) {
    const w0 = spec.waist || 0.12, w1 = spec.chest || 0.15;
    const body = [at(0.02, -w0), at(0.02, w0), at(0.62, w1), at(0.97, w1 * 0.8), at(0.97, -w1 * 0.8), at(0.62, -w1)].map(P);
    blob(ctx, body, spec.shirt, W * 0.9, sd(11));
    if (spec.tie) { const t0 = at(0.95, 0), t1 = at(0.45, 0); blob(ctx, [P(t0), P([t1[0] + 0.035, t1[1]]), P([t1[0], t1[1] - 0.06]), P([t1[0] - 0.035, t1[1]])], spec.tie, W * 0.6, sd(12)); }
    if (spec.plaid) for (let i = 1; i < 4; i++) { stroke(ctx, [P(at(i / 4.3, -w0 * 0.95)), P(at(i / 4.3, w0 * 0.95))], W * 0.35, shade(spec.shirt, 0.62), sd(20 + i), 0.8); }
    if (spec.buttons) for (let i = 1; i < 4; i++) { const b = P(at(0.2 + i * 0.18, 0.02)); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(b[0], b[1], W * 0.4, 0, 7); ctx.fill(); }
  } else {
    stroke(ctx, sub([P(sk.pel), P(sk.neck)], 5), W, INK, sd(13));
  }
  // near leg
  limb(sk.pel, sk.kN, sk.fN, pantsCol, 14);
  foot(ctx, P(sk.fN), F, W, sd(15), spec.shoe);

  // ---- head
  drawHead(ctx, spec, sk, p, emo, opts, P, W, sd, F, S);

  // ---- near arm & props
  if (opts.prop === 'box') box(ctx, P(sk.hN), P(sk.hF), W, sd(60), F);
  limb(sk.sh, sk.eN, sk.hN, spec.sleeve !== false && spec.shirt, 16, W * 0.95);
  if (opts.prop === 'phone') phone(ctx, P(sk.hN), W, sd(61), F, opts.glow || 0, f);
  if (opts.prop === 'diploma') diploma(ctx, P(sk.hN), W, sd(62));
  hand(sk.hN, p.hN, sk.angN, 17);
  if (opts.prop === 'box') { hand(sk.hN, 'fist', 0, 18); }
  return sk;
}

function drawHead(ctx, spec, sk, p, emo, opts, P, W, sd, F, S) {
  const R = 0.165 * (spec.headScale || 1);
  const hc = sk.head;
  const [cx, cy] = P(hc);
  const r = R * PPM * S;
  const look = p.look;                       // 0 front .. 1 profile-ish (toward facing)
  const ox = look * r * 0.32 * F;
  const tilt = (p.head + p.lean * 0.3) * D2R * F;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  // hair behind
  const hs = spec.hairStyle;
  if (hs === 'bouffant') blob(ctx, circ(0, -r * 0.55, r * 1.25, 24, 1.1, 0.95), spec.hair, W * 0.9, sd(30));
  if (hs === 'ponytail') { blob(ctx, [[-r * 0.8 * F, -r * 0.3], [-r * 1.6 * F, r * 0.2], [-r * 1.5 * F, r * 0.9], [-r * 1.0 * F, r * 0.2]], spec.hair, W * 0.8, sd(31)); }
  if (hs === 'long') blob(ctx, [[-r * 1.05, -r * 0.2], [r * 1.05, -r * 0.2], [r * 1.1, r * 1.1], [-r * 1.1, r * 1.1]], spec.hair, W * 0.8, sd(32));
  // face
  blob(ctx, circ(0, 0, r, 30, 1, 1.03), spec.skin || '#fbf1e1', W, sd(33));
  // hair front
  if (hs === 'messy') {
    const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + i / 8 * 0.9); const rr = r * (i % 2 ? 1.22 : 1.02); pts.push([Math.cos(a) * rr, Math.sin(a) * rr + r * 0.05]); }
    pts.push([r * 0.9, -r * 0.35]); pts.push([-r * 0.9, -r * 0.35]);
    blob(ctx, pts, spec.hair, W * 0.85, sd(34));
  } else if (hs === 'bouffant') {
    blob(ctx, [[-r * 1.02, -r * 0.1], [-r * 0.9, -r * 0.8], [0, -r * 1.12], [r * 0.9, -r * 0.8], [r * 1.02, -r * 0.1], [r * 0.4, -r * 0.55], [-r * 0.3, -r * 0.5]], spec.hair, W * 0.85, sd(35));
    if (opts.frazzle) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i / 9 * 0.9); stroke(ctx, [[Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.3 - r * 0.4], [Math.cos(a) * r * 2.0, Math.sin(a) * r * 1.9 - r * 0.5]], W * 0.6, INK, sd(80 + i)); }
  } else if (hs === 'ponytail' || hs === 'long') {
    blob(ctx, [[-r * 1.02, 0], [-r * 0.8, -r * 0.8], [0, -r * 1.06], [r * 0.8, -r * 0.8], [r * 1.02, 0], [r * 0.3, -r * 0.6], [-r * 0.6, -r * 0.45]], spec.hair, W * 0.85, sd(36));
  } else if (hs === 'short') {
    blob(ctx, [[-r * 1.0, -r * 0.15], [-r * 0.85, -r * 0.82], [0, -r * 1.08], [r * 0.85, -r * 0.82], [r * 1.0, -r * 0.15], [r * 0.6, -r * 0.55], [-r * 0.6, -r * 0.55]], spec.hair, W * 0.85, sd(37));
  } else if (hs === 'bald') {
    stroke(ctx, [[-r * 0.95, -r * 0.1], [-r * 1.08, 0.1 * r]], W * 1.6, spec.hair, sd(38));
    stroke(ctx, [[r * 0.95, -r * 0.1], [r * 1.08, 0.1 * r]], W * 1.6, spec.hair, sd(39));
  }
  if (opts.soot) { ctx.fillStyle = 'rgba(40,30,25,0.35)'; ctx.beginPath(); ctx.arc(ox - r * 0.4, r * 0.35, r * 0.25, 0, 7); ctx.arc(ox + r * 0.5, -r * 0.1, r * 0.18, 0, 7); ctx.fill(); }
  // eyes
  const ex = r * 0.33, ey = -r * 0.02;
  const eo = Math.max(0.03, emo.eye);
  const pupilShift = look * r * 0.09 * F + (opts.gaze || 0) * r * 0.1 * F;
  for (const s of [-1, 1]) {
    const x = ox + s * ex, rx = r * 0.21, ry = r * 0.27 * Math.min(1.5, eo);
    const winkThis = emo.wink > 0.5 && s === F;
    if (eo < 0.12 || winkThis) {
      stroke(ctx, [[x - rx, ey], [x, ey + (winkThis ? -r * 0.08 : r * 0.04)], [x + rx, ey]], W * 0.8, INK, sd(40 + s));
    } else {
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(x, ey, rx, ry, 0, 0, 7); ctx.fill();
      stroke(ctx, circ(x, ey, 1, 18, rx, ry).concat([[x + rx, ey]]), W * 0.6, INK, sd(42 + s), 0.6);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + pupilShift, ey + ry * 0.1, Math.min(rx, ry) * 0.55, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + pupilShift - rx * 0.2, ey - ry * 0.15, rx * 0.16, 0, 7); ctx.fill();
      if (eo < 0.8) { // heavy lids
        ctx.fillStyle = spec.skin || '#fbf1e1'; const lid = ry * 2 * (1 - eo / 0.8) * 0.75;
        ctx.fillRect(x - rx - 2, ey - ry - 2, rx * 2 + 4, lid + 2);
        stroke(ctx, [[x - rx, ey - ry + lid], [x + rx, ey - ry + lid]], W * 0.7, INK, sd(44 + s));
      }
    }
    // brows
    const by = ey - r * 0.42 - emo.browY * PPM - (eo > 1.2 ? r * 0.08 : 0);
    const ang = (emo.brow + (emo.smirk && s === -F ? -14 * emo.smirk : 0)) * D2R * s;
    const bl = r * 0.24;
    stroke(ctx, [[x - Math.cos(ang) * bl, by - Math.sin(ang) * bl * -1], [x + Math.cos(ang) * bl, by + Math.sin(ang) * bl]].map(([a, b]) => [a, b]), W * 0.85, INK, sd(46 + s));
  }
  if (spec.glasses) {
    ctx.lineWidth = W * 0.5; ctx.strokeStyle = INK;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ox + s * ex, ey, r * 0.27, r * 0.25, 0, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(ox - ex + r * 0.27, ey); ctx.lineTo(ox + ex - r * 0.27, ey); ctx.stroke();
  }
  // mouth
  const my = r * 0.5, mw = r * 0.34;
  const talk = opts.talk || 0;
  const open = Math.max(emo.open, talk * 0.9);
  const curve = emo.curve, sm = emo.smirk * F;
  if (open > 0.12) {
    const h = r * 0.32 * open, wv = mw * (emo.open > 0.8 ? 0.6 : 0.85);
    const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([ox + Math.cos(a) * wv, my + Math.sin(a) * h + (Math.sin(a) < 0 ? -curve * r * 0.08 : 0)]); }
    blob(ctx, pts, '#5a1e1a', W * 0.75, sd(50));
    if (open > 0.4) { ctx.fillStyle = '#d46a5c'; ctx.beginPath(); ctx.ellipse(ox, my + h * 0.55, wv * 0.55, h * 0.35, 0, 0, 7); ctx.fill(); }
  } else {
    const ml = [ox - mw, my - curve * r * 0.12 - sm * r * 0.1], mr = [ox + mw, my - curve * r * 0.12 + sm * r * 0.1];
    const mc = [ox + sm * r * 0.05, my + curve * r * 0.16];
    stroke(ctx, sub([ml, mc, mr], 4), W * 0.85, INK, sd(51));
  }
  if (spec.stubble) { ctx.fillStyle = INK; const rr = rng(7); for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(ox + (rr() - 0.5) * r * 1.0, my + r * 0.2 + rr() * r * 0.25, W * 0.18, 0, 7); ctx.fill(); } }
  if (spec.blush) { ctx.fillStyle = 'rgba(230,110,110,0.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ox + s * r * 0.55, r * 0.28, r * 0.15, r * 0.08, 0, 0, 7); ctx.fill(); } }
  if (spec.lipstick && open <= 0.12) { const ml = [ox - mw * 0.7, my - curve * r * 0.1], mr = [ox + mw * 0.7, my - curve * r * 0.1]; stroke(ctx, sub([ml, [ox, my + curve * r * 0.12], mr], 4), W * 0.9, spec.lipstick, sd(52), 0.5); }
  if (opts.cap) { // graduation cap
    blob(ctx, [[-r * 1.3, -r * 0.95], [0, -r * 1.3], [r * 1.3, -r * 0.95], [0, -r * 0.62]], '#26222a', W * 0.7, sd(53));
    blob(ctx, [[-r * 0.6, -r * 0.82], [r * 0.6, -r * 0.82], [r * 0.55, -r * 0.55], [-r * 0.55, -r * 0.55]], '#26222a', W * 0.6, sd(54));
    stroke(ctx, [[0, -r * 0.95], [r * 0.9 * F, -r * 0.7], [r * 0.95 * F, -r * 0.3]], W * 0.45, '#e2b23a', sd(55));
  }
  ctx.restore();
  if (spec.pearls) { // necklace under head
    const nk = P(sk.neck);
    for (let i = -3; i <= 3; i++) { ctx.fillStyle = '#fffaf2'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(nk[0] + i * W * 1.05, nk[1] + 10 + Math.abs(i) * -2 + 14 - i * i * 0.4, W * 0.5, 0, 7); ctx.fill(); ctx.stroke(); }
    if (spec.cross) { const x = nk[0], y = nk[1] + 38; stroke(ctx, [[x, y], [x, y + 26]], 5, '#c99a2e', 1, 0.2); stroke(ctx, [[x - 9, y + 8], [x + 9, y + 8]], 5, '#c99a2e', 2, 0.2); }
  }
}

function foot(ctx, [x, y], F, W, seed, col) {
  stroke(ctx, [[x - 6 * F, y + 2], [x + 30 * F, y + 3]], W * 1.25, col || INK, seed, 0.8);
}
function box(ctx, a, b, W, seed, F) {
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2 + 10;
  const w = 150, h = 105;
  blob(ctx, [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], '#c79a5e', W * 0.8, seed);
  blob(ctx, [[cx - w / 2, cy - h / 2], [cx - w / 2 + 22, cy - h / 2 - 30], [cx + w / 2 - 10, cy - h / 2 - 22], [cx + w / 2, cy - h / 2]], '#b0844c', W * 0.7, seed + 1);
  // stuff poking out: a plant & ruler & apple
  stroke(ctx, [[cx - 30, cy - h / 2 - 5], [cx - 38, cy - h / 2 - 70]], 7, '#3d7a3a', seed + 2);
  ctx.fillStyle = '#4e9a48'; ctx.beginPath(); ctx.ellipse(cx - 46, cy - h / 2 - 66, 16, 9, -0.6, 0, 7); ctx.ellipse(cx - 28, cy - h / 2 - 76, 16, 9, 0.5, 0, 7); ctx.fill();
  blob(ctx, [[cx + 10, cy - h / 2], [cx + 18, cy - h / 2 - 80], [cx + 30, cy - h / 2 - 78], [cx + 24, cy - h / 2]], '#e8c548', W * 0.5, seed + 3);
  blob(ctx, circ(cx + 52, cy - h / 2 - 12, 16, 14), '#d2402f', W * 0.5, seed + 4);
}
function phone(ctx, [x, y], W, seed, F, glow, f) {
  if (glow > 0) {
    const g = ctx.createRadialGradient(x, y - 50, 4, x, y - 50, 170 * glow + 20);
    g.addColorStop(0, `rgba(170,240,255,${0.75 * glow})`); g.addColorStop(1, 'rgba(170,240,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 50, 190, 0, 7); ctx.fill();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + f * 0.02; const r0 = 80 + 8 * Math.sin(f * 0.3 + i), r1 = r0 + 45 * glow; stroke(ctx, [[x + Math.cos(a) * r0, y - 50 + Math.sin(a) * r0], [x + Math.cos(a) * r1, y - 50 + Math.sin(a) * r1]], 5, INK, seed + i, 0.8); }
  }
  // flip phone: bottom half + top half open
  blob(ctx, [[x - 24, y - 4], [x + 24, y - 4], [x + 22, y + 56], [x - 22, y + 56]], '#55606a', W * 0.7, seed);
  blob(ctx, [[x - 24, y - 4], [x + 24, y - 4], [x + 28, y - 92], [x - 20, y - 92]], '#55606a', W * 0.7, seed + 1);
  ctx.fillStyle = glow > 0 ? '#bff3ff' : '#8fa6a8'; ctx.fillRect(x - 13, y - 80, 32, 54);
  if (glow > 0) { // play icon + sound wave
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(x - 3, y - 66); ctx.lineTo(x + 12, y - 56); ctx.lineTo(x - 3, y - 46); ctx.fill();
    for (let i = 0; i < 5; i++) { const h = 6 + 8 * Math.abs(Math.sin(f * 0.5 + i)); ctx.fillRect(x - 10 + i * 6, y - 36 - h / 2, 3, h); }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { ctx.fillStyle = '#d9d2c4'; ctx.fillRect(x - 13 + i * 10, y + 10 + j * 12, 7, 7); }
  stroke(ctx, [[x + 18, y - 92], [x + 20, y - 122]], 6, INK, seed + 3);
}
function bag(ctx, [x, y], W, seed, col) {
  stroke(ctx, [[x - 20, y + 6], [x, y - 4], [x + 20, y + 6]], 6, INK, seed);
  blob(ctx, [[x - 36, y + 6], [x + 36, y + 6], [x + 42, y + 64], [x - 42, y + 64]], col, W * 0.7, seed + 1);
  ctx.fillStyle = '#e3c15a'; ctx.fillRect(x - 6, y + 14, 12, 10);
}
function diploma(ctx, [x, y], W, seed) {
  blob(ctx, [[x - 12, y - 70], [x + 12, y - 70], [x + 12, y + 20], [x - 12, y + 20]], '#f5ecd6', W * 0.6, seed);
  stroke(ctx, [[x - 13, y - 25], [x + 13, y - 25]], 7, '#b8312f', seed + 1, 0.3);
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---------- small crowd sheet (60 tiny graduates) ----------
export function drawCrowd(ctx, w, h, n, f, seed = 3) {
  const r = rng(seed);
  const rows = 4, per = Math.ceil(n / rows);
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < per && row * per + i < n; i++) {
      const x = (i + 0.5 + (row % 2) * 0.5) / (per + 0.5) * w, y = h - 20 - row * (h / rows) * 0.92;
      const s = 0.9 + r() * 0.2, bob = Math.sin(f * 0.25 + i + row) * 2;
      const col = ['#3b3446', '#2e3a52', '#4a3340'][Math.floor(r() * 3)];
      const hr = 15 * s;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 18 * s, y); ctx.lineTo(x + 18 * s, y); ctx.lineTo(x + 11 * s, y - 50 * s); ctx.lineTo(x - 11 * s, y - 50 * s); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fbf1e1'; ctx.beginPath(); ctx.arc(x, y - 50 * s - hr + bob, hr, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - 5 * s, y - 52 * s - hr + bob, 2.2, 0, 7); ctx.arc(x + 5 * s, y - 52 * s - hr + bob, 2.2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 48 * s - hr + bob, 5 * s, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#26222a'; ctx.beginPath(); ctx.moveTo(x - 19 * s, y - 50 * s - hr * 1.8 + bob); ctx.lineTo(x, y - 50 * s - hr * 2.3 + bob); ctx.lineTo(x + 19 * s, y - 50 * s - hr * 1.8 + bob); ctx.lineTo(x, y - 50 * s - hr * 1.35 + bob); ctx.fill();
      // raised arms on some
      if (r() > 0.5) { ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 42 * s); ctx.lineTo(x + 26 * s, y - 78 * s + bob); ctx.stroke(); }
    }
  }
}
