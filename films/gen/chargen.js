// Генератор персонажів кодом з нуля (книга правил р13, §2).
// Стиль — як на референсних аркушах: чібі-пропорції, теплий контур #2a1d17, великі очі з двома
// відблисками, маленький ніс, рум'янець, волосся в 3 тони, одяг з фактурою й однотонною cel-тінню.
// Персонаж — маріонетка: корінь → таз → тулуб → голова, руки й ноги з двох сегментів.
// Кути — радіани; додатний кут відводить кінець сегмента вліво (до −x) у площині полотна.
export const INK = '#2a1d17';
const TAU = Math.PI * 2;

// ---------- колір ----------
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const shade = (h, k = 0.8) => mix(toHex(hx(h).map((v) => v * k)), '#3c2450', 0.12); // тінь холодніша
export const light = (h, k = 0.35) => mix(h, '#fff6e6', k);

// ---------- візерунки тканини ----------
function patternCanvas(type, c1, c2, s) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const R = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(11);
  if (type === 'stripes') { c.width = 8; c.height = s; g.fillStyle = c1; g.fillRect(0, 0, 8, s); g.fillStyle = c2; g.fillRect(0, 0, 8, s * 0.45); }
  else if (type === 'plaid') { c.width = c.height = s; g.fillStyle = c1; g.fillRect(0, 0, s, s); g.globalAlpha = 0.55; g.fillStyle = c2; g.fillRect(0, s * 0.35, s, s * 0.3); g.fillRect(s * 0.35, 0, s * 0.3, s); g.globalAlpha = 0.8; g.fillRect(0, s * 0.47, s, s * 0.06); g.fillRect(s * 0.47, 0, s * 0.06, s); g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; g.fillRect(0, s * 0.1, s, s * 0.04); g.fillRect(s * 0.1, 0, s * 0.04, s); }
  else if (type === 'knit') { c.width = s; c.height = s * 0.9; g.fillStyle = c1; g.fillRect(0, 0, s, s); g.strokeStyle = c2; g.lineWidth = s * 0.09; g.lineCap = 'round';
    for (const x of [s * 0.25, s * 0.75]) { g.beginPath(); g.moveTo(x - s * 0.17, s * 0.15); g.lineTo(x, s * 0.5); g.lineTo(x + s * 0.17, s * 0.15); g.stroke(); g.beginPath(); g.moveTo(x - s * 0.17, s * 0.6); g.lineTo(x, s * 0.95); g.lineTo(x + s * 0.17, s * 0.6); g.stroke(); } }
  else if (type === 'denim') { c.width = c.height = s; g.fillStyle = c1; g.fillRect(0, 0, s, s); g.strokeStyle = c2; g.lineWidth = 1;
    for (let i = -s; i < s * 2; i += 3) { g.globalAlpha = 0.25 + R() * 0.2; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); }
    for (let k = 0; k < s * 3; k++) { g.globalAlpha = R() * 0.25; g.fillStyle = R() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(R() * s, R() * s, 1.2, 1.2); } }
  else if (type === 'dots') { c.width = c.height = s; g.fillStyle = c1; g.fillRect(0, 0, s, s); g.fillStyle = c2; for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) { g.beginPath(); g.arc(x * s, y * s, s * 0.12, 0, TAU); g.fill(); } }
  else { c.width = c.height = s; g.fillStyle = c1; g.fillRect(0, 0, s, s); // тканина: дрібне зерно
    for (let k = 0; k < s * s * 0.06; k++) { g.globalAlpha = 0.05 + R() * 0.06; g.fillStyle = R() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(R() * s, R() * s, 1.5, 1.5); } }
  return c;
}
function fabric(g, type, color, alt, s) {
  const sc = shade(color), sa = alt ? shade(alt) : sc;
  return { base: g.createPattern(patternCanvas(type, color, alt || color, s), 'repeat'), shade: g.createPattern(patternCanvas(type, sc, sa, s), 'repeat'), flat: color };
}

// ---------- малювання: групи з контуром-об'єднанням і cel-тінню ----------
const P = () => new Path2D();
function ell(p, x, y, rx, ry, a = 0) { p.moveTo(x + rx * Math.cos(a), y + ry * Math.sin(a)); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; }
function seg(p, a, b, w0, w1) { // трапеція-сегмент з круглими кінцями
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  p.moveTo(a[0] - nx * w0 / 2, a[1] - ny * w0 / 2); p.lineTo(b[0] - nx * w1 / 2, b[1] - ny * w1 / 2);
  p.lineTo(b[0] + nx * w1 / 2, b[1] + ny * w1 / 2); p.lineTo(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2); p.closePath();
  ell(p, a[0], a[1], w0 / 2, w0 / 2); ell(p, b[0], b[1], w1 / 2, w1 / 2); return p;
}
function flatSeg(p, a, b, w0, w1) { // сегмент з пласким кінцем (рукав, штанина)
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  p.moveTo(a[0] - nx * w0 / 2, a[1] - ny * w0 / 2); p.lineTo(b[0] - nx * w1 / 2, b[1] - ny * w1 / 2);
  p.lineTo(b[0] + nx * w1 / 2, b[1] + ny * w1 / 2); p.lineTo(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2); p.closePath();
  ell(p, a[0], a[1], w0 / 2, w0 / 2); return p;
}
const LIGHT = [-1, -0.75]; // світло зліва згори (у координатах полотна)
// items: [{p, fill, shade, off}] — off: зсув тіні у частках «товщини» в пікселях полотна
function group(g, items, ol) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = ol * 2;
  for (const it of items) { g.fill(it.p); g.stroke(it.p); }
  const inv = g.getTransform().inverse(), o0 = inv.transformPoint(new DOMPoint(0, 0));
  for (const it of items) {
    g.fillStyle = it.fill; g.fill(it.p);
    if (it.shade) {
      const k = it.off ?? 14, w = inv.transformPoint(new DOMPoint(LIGHT[0] * k, LIGHT[1] * k));
      g.save(); g.clip(it.p); g.fillStyle = it.shade; g.fill(it.p);
      g.translate(w.x - o0.x, w.y - o0.y); g.fillStyle = it.fill; g.fill(it.p); g.restore();
    }
    if (it.after) it.after(g);
  }
  g.restore();
}
function stroke(g, pts, w, col = INK, close = false) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath();
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
function curve(g, a, c, b, w, col = INK) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...c, ...b); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }

// ---------- анімація ----------
const EASE = {
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  back: (u) => { const c1 = 1.3, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
  lin: (u) => u, out: (u) => 1 - Math.pow(1 - u, 3), in: (u) => u * u * u,
};
export class Track {
  constructor(base) { this.base = base; this.k = {}; }
  key(n, f, v, e = 'io') { (this.k[n] ??= []).push([f, v, e]); this.k[n].sort((a, b) => a[0] - b[0]); return this; }
  val(n, f) {
    const ks = this.k[n]; if (!ks) return this.base[n];
    if (f <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (f <= ks[i][0]) { const [f0, v0] = ks[i - 1], [f1, v1, e] = ks[i]; return v0 + (v1 - v0) * EASE[e]((f - f0) / Math.max(1e-6, f1 - f0)); }
    return ks[ks.length - 1][1];
  }
  // рух до пози з підготовкою (антиципація) і перельотом; part-затримки дають рознесення в часі
  move(f, dur, targets, antic = 0.12) {
    const lag = { 'torso': 0, 'lean': 0, 'headRot': -2, 'headTurn': -2, 'gx': -4, 'gy': -4, 'sh': 1, 'el': 3, 'hd': 5, 'hip': 0, 'knee': 1 };
    for (const [n, v] of Object.entries(targets)) {
      const d = lag[n.split('.').pop()] ?? 0, s = Math.max(0, f + d), cur = this.val(n, s);
      if (!this.k[n]) this.key(n, 0, cur);
      if (typeof v !== 'number') continue;
      this.key(n, s, cur);
      if (antic && Math.abs(v - cur) > 0.05) { this.key(n, s + 4, cur - (v - cur) * antic, 'io'); this.key(n, s + 4 + dur, v, 'back'); }
      else this.key(n, s + dur, v, 'io');
    }
    return this;
  }
}
export const BASE = {
  rootX: 0, rootY: 0, lean: 0, squash: 1, torso: 0, breath: 1, headRot: 0, headTurn: 0, turn: 0, gx: 0, gy: 0,
  'armL.sh': 0.12, 'armL.el': 0.08, 'armL.hd': 0.05, 'armR.sh': -0.12, 'armR.el': -0.08, 'armR.hd': -0.05,
  'legL.hip': 0.03, 'legL.knee': 0, 'legR.hip': -0.03, 'legR.knee': 0,
  browUp: 0, browTilt: 0, mouthOpen: 0, smile: 0.45, mouthW: 1, happy: 0, blink: 0, winkL: 0, winkR: 0, blushUp: 0, surprise: 0,
  hairSwing: 0, hemSwing: 0, handL: 'relax', handR: 'relax',
};

// ---------- персонаж ----------
export class Character {
  constructor(spec) {
    const age = spec.age || 'adult';
    const d = {
      child: { heads: 2.8, headW: 1.06, eye: 1.22, sw: 0.36, hw: 0.3, limb: 0.17 },
      teen: { heads: 3.1, headW: 1.0, eye: 1.12, sw: 0.4, hw: 0.32, limb: 0.18 },
      adult: { heads: 3.35, headW: 0.98, eye: 1.0, sw: 0.45, hw: 0.36, limb: 0.2 },
      elder: { heads: 3.2, headW: 1.0, eye: 0.95, sw: 0.44, hw: 0.38, limb: 0.2 },
    }[age];
    this.s = Object.assign({ build: 1, sex: 'm', skin: '#fccfa4', H: 270, heightM: 1.7 }, d, spec);
    const s = this.s, H = s.H;
    s.ol = H * 0.016;
    const body = s.heads - 1 - 0.05; s.torsoL = body * 0.44; s.legsL = body * 0.56;
    this.CW = Math.round(H * 4.8); this.CH = Math.round(H * (s.heads + 1.9)); this.footY = this.CH - H * 0.3;
    this.c = document.createElement('canvas'); this.c.width = this.CW; this.c.height = this.CH; this.g = this.c.getContext('2d');
    const g = this.g, U = H * 0.16;
    this.top = s.top && fabric(g, s.top.pattern || 'grain', s.top.color, s.top.alt, s.top.pattern === 'knit' ? U * 0.45 : U);
    this.bot = s.bottom && fabric(g, s.bottom.pattern || (s.bottom.type === 'jeans' || s.bottom.type === 'overalls' ? 'denim' : 'grain'), s.bottom.color, s.bottom.alt || shade(s.bottom.color, 0.7), U * 0.9);
    this.outer = s.outer && fabric(g, s.outer.pattern || 'grain', s.outer.color, s.outer.alt, s.outer.pattern === 'knit' ? U * 0.45 : U);
    this.skinSh = shade(s.skin, 0.86);
    if (s.hair) { s.hair.sh = shade(s.hair.color, 0.72); s.hair.hi = light(s.hair.color, 0.38); }
    this.rnd = ((seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(s.seed || 7);
    this.hairLobes = this.makeLobes();
  }
  get feetCanvas() { return [this.CW / 2, this.footY]; }
  makeLobes() { const R = this.rnd, L = []; for (let i = 0; i < 40; i++) L.push([R(), R(), R()]); return L; }

  draw(st) {
    const s = this.s, g = this.g, H = s.H;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.CW, this.CH);
    // корінь: стопи (0,0), y угору від'ємний
    g.translate(this.CW / 2 + st.rootX * H, this.footY + st.rootY * H); g.rotate(st.lean);
    g.scale(1 / Math.sqrt(st.squash), st.squash);
    const hipY = -s.legsL * H, hipW = s.hw * H * s.build;
    this.M = { root: g.getTransform() };
    // таз/тулуб
    g.save(); g.translate(0, hipY); g.rotate(st.torso); g.scale(1, st.breath); this.M.torso = g.getTransform(); g.restore();
    const T = s.torsoL * H, neckY = hipY - T;
    // голова (обчислюємо матрицю заздалегідь, бо зачіска-зад малюється першою)
    g.save(); g.setTransform(this.M.torso); g.translate(0, -T + H * 0.04); g.rotate(st.headRot); g.translate(0, -H * 0.46); this.M.head = g.getTransform(); g.restore();
    const back = st.turn < -0.25 ? 'R' : st.turn > 0.25 ? 'L' : null;
    // 1. задні шари
    g.save(); g.setTransform(this.M.torso); this.backLayer(st); g.restore();
    g.save(); g.setTransform(this.M.head); this.hairBack(st); g.restore();
    if (back) { g.save(); g.setTransform(this.M.torso); this.arm(back, st); g.restore(); }
    // 2. ноги
    const legs = st.legOrder || ['L', 'R'];
    for (const L of legs) this.leg(L, st, hipW);
    // 3. тулуб і одяг
    g.save(); g.setTransform(this.M.torso); this.torso(st); g.restore();
    // 4. руки спереду
    for (const A of ['L', 'R']) if (A !== back) { g.save(); g.setTransform(this.M.torso); this.arm(A, st); g.restore(); }
    // 5. голова
    g.save(); g.setTransform(this.M.head); this.head(st); g.restore();
  }

  // ---------- ноги ----------
  leg(L, st, hipW) {
    const s = this.s, g = this.g, H = s.H, side = L === 'L' ? -1 : 1;
    const hip = st[`leg${L}.hip`], knee = st[`leg${L}.knee`];
    const thigh = s.legsL * H * 0.5, shin = s.legsL * H * 0.5 - H * 0.09;
    const w = s.limb * H * s.build * 1.15;
    g.save(); g.setTransform(this.M.root);
    const p0 = [side * hipW * 0.55, -s.legsL * H];
    const p1 = [p0[0] - thigh * Math.sin(hip), p0[1] + thigh * Math.cos(hip)];
    const b = hip + knee, p2 = [p1[0] - shin * Math.sin(b), p1[1] + shin * Math.cos(b)];
    const B = s.bottom || { type: 'none' }, long = ['pants', 'jeans', 'overalls'].includes(B.type);
    const skinLeg = !long;
    const items = [];
    if (skinLeg) items.push({ p: seg(seg(P(), p0, p1, w, w * 0.92), p1, p2, w * 0.92, w * 0.8), fill: s.skin, shade: this.skinSh, off: w * 0.22 });
    if (s.socks) { const q = [p2[0] + H * 0.16 * Math.sin(b), p2[1] - H * 0.16 * Math.cos(b)];
      items.push({ p: flatSeg(P(), p2, q, w * 0.86, w * 0.86), fill: s.socks, shade: shade(s.socks, 0.85), off: w * 0.2 }); }
    if (long) {
      const ww = w * (B.wide || 1.35);
      items.push({ p: flatSeg(seg(P(), [p0[0], p0[1] - H * 0.05], p1, ww * 1.08, ww), p1, [p2[0] - H * 0.02 * Math.sin(b), p2[1] + H * 0.02 * Math.cos(b)], ww, ww * 0.95), fill: this.bot.base, shade: this.bot.shade, off: ww * 0.2,
        after: (g) => { // складки й шов
          curve(g, [p1[0] - ww * 0.25, p1[1] - H * 0.04], [p1[0], p1[1] + H * 0.02], [p1[0] + ww * 0.25, p1[1] - H * 0.04], s.ol * 0.5, 'rgba(40,25,30,0.45)');
          stroke(g, [[p0[0] + side * ww * 0.1, p0[1] + H * 0.05], [p1[0] + side * ww * 0.12, p1[1]], [p2[0] + side * ww * 0.12, p2[1] - H * 0.12]], s.ol * 0.4, 'rgba(40,25,30,0.35)');
          if (B.cuff) { const c0 = [p2[0] + H * 0.11 * Math.sin(b), p2[1] - H * 0.11 * Math.cos(b)]; const cp = flatSeg(P(), c0, [p2[0] - 3 * Math.sin(b), p2[1] + 3 * Math.cos(b)], ww * 1.02, ww * 1.0);
            g.fillStyle = light(B.color, 0.25); g.fill(cp); g.lineWidth = s.ol * 0.9; g.strokeStyle = INK; g.stroke(cp); } } });
    }
    if (B.type === 'shorts' || B.type === 'skirtShorts') {
      const e = [p0[0] - thigh * 0.62 * Math.sin(hip), p0[1] + thigh * 0.62 * Math.cos(hip)], ww = w * 1.7;
      items.push({ p: flatSeg(P(), [p0[0], p0[1] - H * 0.06], e, ww, ww * 0.98), fill: this.bot.base, shade: this.bot.shade, off: ww * 0.2,
        after: (g) => { if (B.cuff !== false) { const c0 = [e[0] + H * 0.08 * Math.sin(hip), e[1] - H * 0.08 * Math.cos(hip)]; const cp = flatSeg(P(), c0, e, ww * 1.06, ww * 1.06); g.fillStyle = light(B.color, 0.3); g.fill(cp); g.lineWidth = s.ol * 0.9; g.strokeStyle = INK; g.stroke(cp); } } });
    }
    group(g, items, s.ol);
    // взуття
    g.translate(...p2); g.rotate(-b * 0.25); this.shoe(side, st, w); g.restore();
  }
  shoe(side, st, w) {
    const s = this.s, g = this.g, H = s.H, S = s.shoes || { type: 'sneaker', color: '#c8352c' };
    const dir = Math.abs(st.turn) > 0.25 ? Math.sign(st.turn) : side * 0.35; // носок
    const L = H * 0.2, h = H * 0.12, x0 = dir * L * 0.3;
    const p = P(); p.moveTo(x0 - L * 0.62, h * 0.55); p.bezierCurveTo(x0 - L * 0.72, -h * 0.4, x0 - L * 0.1, -h * 0.75, x0 + L * 0.15, -h * 0.5);
    p.bezierCurveTo(x0 + L * 0.6, -h * 0.3, x0 + L * 0.78, h * 0.1, x0 + L * 0.7, h * 0.55); p.closePath();
    const fill = S.color, items = [{ p, fill, shade: shade(fill, 0.8), off: H * 0.035 }];
    if (S.type === 'sneaker' || S.type === 'boot') {
      const so = P(); so.moveTo(x0 - L * 0.68, h * 0.35); so.lineTo(x0 + L * 0.76, h * 0.35); so.lineTo(x0 + L * 0.74, h * 0.68); so.quadraticCurveTo(x0, h * 0.78, x0 - L * 0.68, h * 0.68); so.closePath();
      items.push({ p: so, fill: S.sole || '#f4f0ea', shade: shade(S.sole || '#f4f0ea', 0.88), off: H * 0.02 });
    }
    if (S.type === 'boot') { const sh = P(); sh.rect(-w * 0.5, -H * 0.2, w, H * 0.22); items.unshift({ p: sh, fill, shade: shade(fill, 0.8), off: w * 0.2 }); }
    group(g, items, s.ol);
    if (S.type === 'sneaker') { // шнурки й носок
      for (let i = 0; i < 3; i++) stroke(g, [[x0 - L * 0.2 + i * L * 0.12 * Math.sign(dir || 1), -h * 0.48 + i * h * 0.12], [x0 + L * 0.05 + i * L * 0.12 * Math.sign(dir || 1), -h * 0.36 + i * h * 0.12]], s.ol * 0.9, '#ffffff');
      const toe = P(); ell(toe, x0 + dir * L * 0.42, h * 0.12, L * 0.24, h * 0.32); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill(toe);
    }
    g.beginPath(); g.ellipse(x0 - dir * L * 0.25, -h * 0.25, L * 0.14, h * 0.12, -0.3, 0, TAU); g.fillStyle = 'rgba(255,240,220,0.35)'; g.fill();
  }

  // ---------- тулуб ----------
  torsoPath(T, sw, ww, hw, bottom = 0) {
    const H = this.s.H, p = P();
    p.moveTo(-H * 0.1, -T); p.lineTo(H * 0.1, -T);
    p.bezierCurveTo(sw * 0.6, -T + H * 0.01, sw, -T + H * 0.03, sw, -T + H * 0.14);
    p.bezierCurveTo(sw * 1.0, -T * 0.55, ww, -T * 0.4, hw, bottom);
    p.lineTo(-hw, bottom);
    p.bezierCurveTo(-ww, -T * 0.4, -sw, -T * 0.55, -sw, -T + H * 0.14);
    p.bezierCurveTo(-sw, -T + H * 0.03, -sw * 0.6, -T + H * 0.01, -H * 0.1, -T); p.closePath(); return p;
  }
  torso(st) {
    const s = this.s, g = this.g, H = s.H, T = s.torsoL * H, b = s.build;
    const sw = s.sw * H * b, hw = s.hw * H * b * 1.05, ww = (s.sex === 'f' && s.age !== 'elder' ? 0.86 : 1.02) * hw;
    const top = s.top || { type: 'tee', color: '#ffffff' }, dx = st.turn * H * 0.07;
    // шия
    group(g, [{ p: flatSeg(P(), [0, -T - H * 0.1], [0, -T + H * 0.08], H * 0.2, H * 0.21), fill: s.skin, shade: this.skinSh, off: H * 0.05 }], s.ol);
    g.save(); g.beginPath(); g.ellipse(0, -T + H * 0.0, H * 0.12, H * 0.05, 0, 0, Math.PI); g.fillStyle = 'rgba(120,60,50,0.25)'; g.fill(); g.restore();
    // таз (низ одягу) — штани/шорти
    const B = s.bottom || {};
    if (B.type && B.type !== 'dress') {
      const pel = P(); pel.moveTo(-hw * 1.02, -H * 0.12); pel.lineTo(hw * 1.02, -H * 0.12); pel.lineTo(hw * 1.04, H * 0.12); pel.quadraticCurveTo(0, H * 0.2, -hw * 1.04, H * 0.12); pel.closePath();
      group(g, [{ p: pel, fill: this.bot.base, shade: this.bot.shade, off: H * 0.06, after: (g) => stroke(g, [[dx, -H * 0.1], [dx, H * 0.12]], s.ol * 0.5, 'rgba(40,25,30,0.4)') }], s.ol);
    }
    // спідниця / сукня (поділ гойдається)
    if (B.type === 'skirt' || top.type === 'dress') {
      const len = (top.type === 'dress' ? top.len : B.len) || 0.45, hem = H * s.legsL * len, sw2 = st.hemSwing * H * 0.12;
      const fl = (top.type === 'dress' ? top.flare : B.flare) || 1.5, col = top.type === 'dress' ? this.top : this.bot, colHex = top.type === 'dress' ? top.color : B.color;
      const p = P(); p.moveTo(-hw * 0.95, -H * 0.18); p.lineTo(hw * 0.95, -H * 0.18);
      p.quadraticCurveTo(hw * fl * 0.85, hem * 0.5, hw * fl + sw2, hem);
      const n = 5; for (let i = n; i > 0; i--) { const x0 = (hw * fl + sw2) - (2 * hw * fl) * (n - i) / n, x1 = (hw * fl + sw2) - (2 * hw * fl) * (n - i + 1) / n; p.quadraticCurveTo((x0 + x1) / 2, hem + H * 0.05 * (i % 2 ? 1 : 0.4), x1 + (i === 1 ? 0 : 0), hem); }
      p.quadraticCurveTo(-hw * fl * 0.85, hem * 0.5, -hw * 0.95, -H * 0.18); p.closePath();
      group(g, [{ p, fill: col.base, shade: col.shade, off: H * 0.1, after: (g) => { for (const k of [-0.5, 0, 0.5]) curve(g, [k * hw * 0.8, H * 0.05], [k * hw * 1.1, hem * 0.6], [k * hw * fl * 0.9 + sw2 * 0.6, hem - H * 0.02], s.ol * 0.45, 'rgba(40,20,30,0.35)');
        if ((top.type === 'dress' ? top.trim : B.trim)) { g.save(); g.clip(p); stroke(g, [[-hw * fl * 1.2, hem - H * 0.05], [hw * fl * 1.2 + sw2, hem - H * 0.05]], H * 0.05, top.trim || B.trim); g.restore(); } } }], s.ol);
    }
    // верх
    const tBottom = top.type === 'dress' ? -H * 0.1 : top.long ? H * 0.12 : H * 0.02;
    const tp = this.torsoPath(T, sw, ww, hw * 1.04, tBottom);
    const tItems = [{ p: tp, fill: this.top.base, shade: this.top.shade, off: H * 0.12, after: (g) => this.topDetails(g, st, T, sw, hw, dx, tBottom) }];
    group(g, tItems, s.ol);
    // комбінезон / нагрудник
    if (B.type === 'overalls') {
      const bib = P(); bib.moveTo(-hw * 0.62 + dx, -T * 0.55); bib.lineTo(hw * 0.62 + dx, -T * 0.55); bib.lineTo(hw * 1.02, -H * 0.05); bib.lineTo(-hw * 1.02, -H * 0.05); bib.closePath();
      group(g, [{ p: bib, fill: this.bot.base, shade: this.bot.shade, off: H * 0.07, after: (g) => {
        const pk = P(); pk.rect(-hw * 0.3 + dx, -T * 0.45, hw * 0.6, T * 0.17); g.lineWidth = s.ol * 0.6; g.strokeStyle = INK; g.stroke(pk);
        g.setLineDash([s.ol * 0.8, s.ol * 0.8]); g.strokeStyle = light(B.color, 0.5); g.lineWidth = s.ol * 0.35; g.strokeRect(-hw * 0.26 + dx, -T * 0.43, hw * 0.52, T * 0.13); g.setLineDash([]); } }], s.ol);
      for (const sd of [-1, 1]) { const st2 = flatSeg(P(), [sd * sw * 0.55, -T + H * 0.02], [sd * hw * 0.5 + dx, -T * 0.52], H * 0.075, H * 0.075);
        group(g, [{ p: st2, fill: this.bot.base, shade: this.bot.shade, off: 3 }], s.ol);
        g.beginPath(); g.arc(sd * hw * 0.5 + dx, -T * 0.54, H * 0.03, 0, TAU); g.fillStyle = B.buckle || '#d7a940'; g.fill(); g.lineWidth = s.ol * 0.6; g.strokeStyle = INK; g.stroke(); }
    }
    // верхній одяг: кардиган / піджак / пальто (дві поли)
    if (s.outer) {
      const O = s.outer, len = O.type === 'coat' ? H * s.legsL * 0.62 : O.type === 'vest' ? -H * 0.02 : H * 0.12, gap = (O.open ?? 0.36) * hw;
      for (const sd of [-1, 1]) {
        const p = P(); p.moveTo(sd * H * 0.11 + dx * 0.3, -T - H * 0.01);
        p.bezierCurveTo(sd * sw * 0.6, -T + H * 0.0, sd * sw * 1.02, -T + H * 0.02, sd * sw * 1.02, -T + H * 0.15);
        p.bezierCurveTo(sd * sw * 1.03, -T * 0.5, sd * hw * 1.1, -T * 0.2, sd * hw * 1.12 + (O.type === 'coat' ? sd * H * 0.06 + st.hemSwing * H * 0.08 : 0), len);
        p.lineTo(sd * gap * 0.25 + dx + (O.type === 'coat' ? st.hemSwing * H * 0.06 : 0), len + H * 0.01);
        p.lineTo(sd * gap * 0.3 + dx, -T * 0.55); p.quadraticCurveTo(sd * H * 0.15 + dx * 0.5, -T * 0.8, sd * H * 0.11 + dx * 0.3, -T - H * 0.01); p.closePath();
        const sd2 = sd;
        group(g, [{ p, fill: this.outer.base, shade: this.outer.shade, off: H * 0.1, after: (g) => {
          if (O.pockets !== false) { const px = sd2 * hw * 0.62 + dx * 0.6, py = O.type === 'coat' ? -H * 0.05 : -T * 0.25; const pk = P(); pk.rect(px - hw * 0.25, py, hw * 0.5, T * 0.18); g.lineWidth = s.ol * 0.6; g.strokeStyle = INK; g.stroke(pk); stroke(g, [[px - hw * 0.25, py + T * 0.03], [px + hw * 0.25, py + T * 0.03]], s.ol * 0.4, 'rgba(40,25,40,0.4)'); }
          if (O.trim) stroke(g, [[sd2 * gap * 0.3 + dx + sd2 * H * 0.025, -T * 0.55], [sd2 * gap * 0.25 + dx + sd2 * H * 0.025, len]], H * 0.035, O.trim);
          if (sd2 === 1 && O.buttons !== false) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(sd2 * gap * 0.3 + dx + H * 0.06, -T * 0.42 + i * T * 0.17, H * 0.022, 0, TAU); g.fillStyle = O.button || shade(O.color, 0.6); g.fill(); g.lineWidth = s.ol * 0.5; g.strokeStyle = INK; g.stroke(); }
          if (O.type !== 'vest') { // лацкан
            curve(g, [sd2 * H * 0.13 + dx * 0.3, -T + H * 0.02], [sd2 * H * 0.22 + dx * 0.5, -T * 0.78], [sd2 * gap * 0.3 + dx, -T * 0.56], s.ol * 0.55, 'rgba(40,25,40,0.55)'); }
        } }], s.ol);
      }
    }
    // ремінь
    if (s.belt) { const bp = P(); bp.rect(-hw * 1.04, -H * 0.16, hw * 2.08, H * 0.07); group(g, [{ p: bp, fill: s.belt, shade: shade(s.belt, 0.8), off: 3 }], s.ol);
      const bk = P(); bk.rect(-H * 0.05 + dx, -H * 0.175, H * 0.1, H * 0.09); g.lineWidth = s.ol * 1.2; g.strokeStyle = '#d9b250'; g.stroke(bk); }
    // рюкзак — лямки
    if (s.backpack) for (const sd of [-1, 1]) { const p = flatSeg(P(), [sd * sw * 0.62, -T - H * 0.02], [sd * sw * 0.72, -T * 0.42], H * 0.08, H * 0.08); group(g, [{ p, fill: s.backpack, shade: shade(s.backpack, 0.75), off: 3 }], s.ol); }
  }
  topDetails(g, st, T, sw, hw, dx, tBottom) {
    const s = this.s, H = s.H, top = s.top, ol = s.ol, c = top.color, rib = light(c, 0.15), ink = 'rgba(40,25,35,0.45)';
    const ribs = (y, h, w) => { g.fillStyle = rib; g.fillRect(-w, y, w * 2, h); g.lineWidth = ol * 0.6; g.strokeStyle = INK; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); for (let x = -w; x < w; x += H * 0.035) stroke(g, [[x, y + h * 0.15], [x, y + h * 0.85]], ol * 0.35, ink); };
    if (top.type === 'tee' || top.type === 'dress') { g.beginPath(); g.ellipse(dx * 0.5, -T + H * 0.01, H * 0.13, H * 0.065, 0, 0, Math.PI); g.lineWidth = H * 0.025; g.strokeStyle = shade(c, 0.88); g.stroke(); g.lineWidth = ol * 0.7; g.strokeStyle = INK; g.stroke(); }
    if (top.type === 'sweater' || top.type === 'hoodie') { ribs(tBottom - H * 0.08, H * 0.08, hw * 1.08); g.beginPath(); g.ellipse(dx * 0.5, -T + H * 0.0, H * 0.14, H * 0.07, 0, 0, Math.PI); g.lineWidth = H * 0.04; g.strokeStyle = rib; g.stroke(); g.lineWidth = ol * 0.6; g.strokeStyle = INK; g.stroke(); }
    if (top.type === 'hoodie') {
      const kp = P(); kp.moveTo(-hw * 0.55 + dx, tBottom - H * 0.09); kp.lineTo(-hw * 0.42 + dx, -T * 0.32); kp.lineTo(hw * 0.42 + dx, -T * 0.32); kp.lineTo(hw * 0.55 + dx, tBottom - H * 0.09);
      g.lineWidth = ol * 0.7; g.strokeStyle = INK; g.stroke(kp); stroke(g, [[-hw * 0.42 + dx, -T * 0.32], [-hw * 0.52 + dx, -T * 0.08]], ol * 0.45, ink); stroke(g, [[hw * 0.42 + dx, -T * 0.32], [hw * 0.52 + dx, -T * 0.08]], ol * 0.45, ink);
      for (const sd of [-1, 1]) { stroke(g, [[sd * H * 0.07 + dx, -T + H * 0.04], [sd * H * 0.08 + dx, -T + H * 0.3]], ol * 0.9, top.cord || '#f3efe8'); g.beginPath(); g.arc(sd * H * 0.08 + dx, -T + H * 0.31, H * 0.016, 0, TAU); g.fillStyle = '#d0c8bc'; g.fill(); }
    }
    if (top.type === 'shirt') {
      stroke(g, [[dx, -T + H * 0.06], [dx, tBottom]], H * 0.05, shade(c, 0.92)); stroke(g, [[dx - H * 0.025, -T + H * 0.06], [dx - H * 0.025, tBottom]], ol * 0.45, ink);
      for (let y = -T + H * 0.14; y < tBottom - H * 0.05; y += T * 0.2) { g.beginPath(); g.arc(dx, y, H * 0.016, 0, TAU); g.fillStyle = '#f4efe6'; g.fill(); g.lineWidth = ol * 0.4; g.strokeStyle = INK; g.stroke(); }
      for (const sd of [-1, 1]) { const cp = P(); cp.moveTo(dx, -T + H * 0.06); cp.lineTo(sd * H * 0.16 + dx * 0.6, -T - H * 0.005); cp.lineTo(sd * H * 0.11 + dx, -T + H * 0.11); cp.closePath(); group(g, [{ p: cp, fill: light(c, 0.08), shade: shade(c, 0.9), off: 2 }], ol * 0.8); }
      const pk = P(); pk.rect(-hw * 0.62 + dx, -T * 0.72, hw * 0.4, T * 0.2); g.lineWidth = ol * 0.55; g.strokeStyle = INK; g.stroke(pk);
    }
    if (top.badge) { g.save(); g.translate(hw * 0.4 + dx, -T * 0.66); top.badge(g, H, ol); g.restore(); }
    if (top.type === 'tee' && top.print) { g.save(); g.translate(dx, -T * 0.55); top.print(g, H, ol); g.restore(); }
    // складки під пахвами
    for (const sd of [-1, 1]) curve(g, [sd * sw * 0.78, -T * 0.72], [sd * sw * 0.62, -T * 0.6], [sd * sw * 0.66, -T * 0.48], ol * 0.45, ink);
  }
  backLayer(st) {
    const s = this.s, g = this.g, H = s.H, T = s.torsoL * H, sw = s.sw * H * s.build;
    if (s.backpack) { const p = P(); p.roundRect(-sw * 1.02, -T * 0.95, sw * 2.04, T * 0.8, H * 0.12); group(g, [{ p, fill: s.backpack, shade: shade(s.backpack, 0.75), off: H * 0.1 }], s.ol); }
    if (s.top && s.top.type === 'hoodie') { const p = P(); p.ellipse(0, -T - H * 0.06, H * 0.36, H * 0.16, 0, 0, TAU); group(g, [{ p, fill: shade(s.top.color, 0.85), shade: shade(s.top.color, 0.7), off: H * 0.05 }], s.ol); }
  }

  // ---------- руки ----------
  arm(A, st) {
    const s = this.s, g = this.g, H = s.H, T = s.torsoL * H, side = A === 'L' ? -1 : 1;
    const sh = st[`arm${A}.sh`], el = st[`arm${A}.el`];
    const sw = s.sw * H * s.build, up = T * 0.5, fore = T * 0.46, w = s.limb * H * s.build * 0.82;
    const p0 = [side * (sw - w * 0.35), -T + H * 0.13];
    const p1 = [p0[0] - up * Math.sin(sh), p0[1] + up * Math.cos(sh)], b = sh + el, p2 = [p1[0] - fore * Math.sin(b), p1[1] + fore * Math.cos(b)];
    const top = s.top || {}, O = s.outer, sleeveCol = O && O.type !== 'vest' ? this.outer : this.top, sleeveHex = O && O.type !== 'vest' ? O.color : top.color;
    const sleeve = O && O.type !== 'vest' ? 'long' : top.sleeves || (top.type === 'tee' || top.type === 'dress' ? 'short' : 'long');
    const items = [];
    if (sleeve === 'long') {
      const ws = w * 1.45;
      items.push({ p: seg(seg(P(), p0, p1, ws * 1.08, ws), p1, p2, ws, ws * 0.95), fill: sleeveCol.base, shade: sleeveCol.shade, off: ws * 0.22,
        after: (g) => { const c0 = [p2[0] + H * 0.08 * Math.sin(b), p2[1] - H * 0.08 * Math.cos(b)]; const cp = flatSeg(P(), c0, [p2[0] - 2 * Math.sin(b), p2[1] + 2 * Math.cos(b)], ws * 0.98, ws * 0.92);
          g.fillStyle = light(sleeveHex, 0.12); g.fill(cp); g.lineWidth = s.ol * 0.8; g.strokeStyle = INK; g.stroke(cp);
          curve(g, [p1[0] - ws * 0.3, p1[1] - H * 0.02], [p1[0], p1[1] + H * 0.03], [p1[0] + ws * 0.3, p1[1] - H * 0.02], s.ol * 0.45, 'rgba(40,25,35,0.4)'); } });
    } else {
      items.push({ p: seg(seg(P(), p0, p1, w, w * 0.94), p1, p2, w * 0.94, w * 0.86), fill: s.skin, shade: this.skinSh, off: w * 0.22 });
      const e = [p0[0] - up * 0.62 * Math.sin(sh), p0[1] + up * 0.62 * Math.cos(sh)];
      items.push({ p: flatSeg(P(), [p0[0] + side * w * 0.1, p0[1] - H * 0.02], e, w * 1.9, w * 1.75), fill: sleeveCol.base, shade: sleeveCol.shade, off: w * 0.35,
        after: (g) => stroke(g, [[e[0] - w * 0.75 * Math.cos(sh), e[1] - w * 0.75 * Math.sin(sh) - H * 0.025], [e[0] + w * 0.75 * Math.cos(sh), e[1] + w * 0.75 * Math.sin(sh) - H * 0.025]], s.ol * 0.45, 'rgba(40,25,35,0.4)') });
    }
    group(g, items, s.ol);
    if (s.watch && A === 'L') { g.save(); g.translate(...p2); g.rotate(b); const wp = P(); wp.rect(-w * 0.55, -H * 0.06, w * 1.1, H * 0.05); group(g, [{ p: wp, fill: s.watch, shade: shade(s.watch, 0.7), off: 2 }], s.ol * 0.7); g.restore(); }
    g.save(); g.translate(...p2); g.rotate(b + st[`arm${A}.hd`]); this.hand(st[`hand${A}`], side, w); g.restore();
  }
  hand(form, side, w) {
    const s = this.s, g = this.g, H = s.H, k = H * 0.0049, sk = s.skin, ss = this.skinSh, th = -side; // великий палець — до тіла
    const items = [];
    const finger = (p, x, y, a, l, fw) => seg(p, [x, y], [x - l * Math.sin(a), y + l * Math.cos(a)], fw, fw * 0.9);
    if (form === 'open' || form === 'wave') {
      const p = P(); ell(p, 0, 15 * k, 15 * k, 14 * k);
      [-10, -3.5, 3.5, 10].forEach((x, i) => finger(p, x * k, 18 * k, (x / 10) * 0.28 * -1, [24, 28, 27, 21][i] * k, 7.5 * k));
      finger(p, th * 12 * k, 10 * k, -th * 1.0, 18 * k, 9 * k);
      items.push({ p, fill: sk, shade: ss, off: 4 });
    } else if (form === 'fist') {
      const p = P(); p.roundRect(-15 * k, 2 * k, 30 * k, 30 * k, 12 * k); items.push({ p, fill: sk, shade: ss, off: 4, after: (g) => { for (const x of [-6, 1, 8]) stroke(g, [[x * k, 22 * k], [x * k, 31 * k]], s.ol * 0.45); curve(g, [th * 13 * k, 10 * k], [th * 2 * k, 14 * k], [-th * 6 * k, 12 * k], s.ol * 0.55); } });
    } else if (form === 'point') {
      const p = P(); p.roundRect(-14 * k, 2 * k, 28 * k, 26 * k, 11 * k); finger(p, -th * 6 * k, 20 * k, 0, 30 * k, 8 * k); items.push({ p, fill: sk, shade: ss, off: 4, after: (g) => { for (const x of [2, 8]) stroke(g, [[th * x * k, 20 * k], [th * x * k, 27 * k]], s.ol * 0.45); } });
    } else { // relax: «рукавичка» з контуром пальців
      const p = P(); p.moveTo(13 * k, 0); p.lineTo(13 * k, 28 * k); p.quadraticCurveTo(13 * k, 42 * k, 0, 43 * k); p.quadraticCurveTo(-13 * k, 42 * k, -14 * k, 28 * k); p.lineTo(-13 * k, 0); p.closePath();
      finger(p, th * 11 * k, 6 * k, -th * 0.3, 20 * k, 9 * k);
      items.push({ p, fill: sk, shade: ss, off: 4, after: (g) => { for (const x of [-6, 0, 6]) stroke(g, [[x * k, 31 * k], [x * k, 41 * k]], s.ol * 0.4, 'rgba(60,30,20,0.6)'); } });
    }
    group(g, items, s.ol * 0.9);
  }

  // ---------- голова ----------
  headPath(t) {
    const s = this.s, H = s.H, w = s.headW * H * 0.5, p = P(), j = s.jaw ?? 0.26;
    const L = w * (1 - 0.06 * t), R = w * (1 + 0.06 * t);
    p.moveTo(0, -H * 0.5);
    p.bezierCurveTo(R * 0.62, -H * 0.5, R * 1.0, -H * 0.32, R * 1.0, -H * 0.04);
    p.bezierCurveTo(R * 1.0, H * 0.24, R * 0.62, H * 0.47, R * j - t * w * 0.08, H * 0.5);
    p.quadraticCurveTo(-t * w * 0.08, H * 0.52, -L * j - t * w * 0.08, H * 0.5);
    p.bezierCurveTo(-L * 0.62, H * 0.47, -L * 1.0, H * 0.24, -L * 1.0, -H * 0.04);
    p.bezierCurveTo(-L * 1.0, -H * 0.32, -L * 0.62, -H * 0.5, 0, -H * 0.5); p.closePath(); return p;
  }
  head(st) {
    const s = this.s, g = this.g, H = s.H, w = s.headW * H * 0.5, t = st.headTurn + st.turn * 0.6, ol = s.ol;
    // вуха
    for (const sd of [-1, 1]) { const vis = 1 - Math.max(0, sd * t) * 0.9; if (vis < 0.15) continue;
      const ex = sd * w * (1.0 - 0.06 * sd * t) - t * w * 0.05, p = P(); ell(p, ex, H * 0.06, w * 0.15 * vis, H * 0.12);
      group(g, [{ p, fill: s.skin, shade: this.skinSh, off: 4, after: (g) => { curve(g, [ex + sd * w * 0.02, H * 0.0], [ex + sd * w * 0.1 * vis, H * 0.06], [ex + sd * w * 0.02, H * 0.12], ol * 0.6, 'rgba(150,80,60,0.8)');
        if (s.earrings) { g.beginPath(); g.arc(ex, H * 0.19, H * 0.03, 0, TAU); g.fillStyle = s.earrings; g.fill(); g.lineWidth = ol * 0.6; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(ex - H * 0.01, H * 0.18, H * 0.009, 0, TAU); g.fillStyle = '#fff8e0'; g.fill(); } } }], ol);
    }
    const hp = this.headPath(t);
    group(g, [{ p: hp, fill: s.skin, shade: this.skinSh, off: H * 0.06 }], ol);
    if (s.facial && s.facial.beard) this.beard(st, t, w);
    this.face(st, t, w);
    this.hairFront(st, t, w);
    if (s.hat) this.hat(st, t, w);
    if (s.glasses) this.glasses(st, t, w);
  }
  face(st, t, w) {
    const s = this.s, g = this.g, H = s.H, ol = s.ol, F = s.facial || {}, dx = t * w * 0.24;
    const ey = H * (s.age === 'child' ? 0.06 : 0.03), ex = w * (s.age === 'child' ? 0.4 : 0.38), er = H * 0.085 * s.eye, eyH = H * 0.105 * s.eye;
    // рум'янець
    if (s.blush !== false) for (const sd of [-1, 1]) { const x = sd * w * 0.6 + dx * 0.8, y = ey + H * 0.16, r = H * 0.09;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); const a = (s.blush ?? 0.3) + st.blushUp; gr.addColorStop(0, `rgba(240,130,120,${a})`); gr.addColorStop(1, 'rgba(240,130,120,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, TAU); g.fill(); }
    if (F.freckles) { g.fillStyle = 'rgba(170,90,50,0.55)'; for (const sd of [-1, 1]) for (const [a, b] of [[0.48, 0.12], [0.58, 0.16], [0.52, 0.2], [0.66, 0.12], [0.42, 0.18]]) { g.beginPath(); g.arc(sd * w * a + dx, ey + H * b, H * 0.011, 0, TAU); g.fill(); } }
    // ніс
    const nx = dx * 1.25 + (st.noseTwitch || 0) * H * 0.012 * Math.sin((st.t || 0) * 55), ny = ey + H * 0.15 - (st.noseTwitch || 0) * H * 0.006;
    curve(g, [nx - H * 0.015 * (1 - t), ny - H * 0.035], [nx + H * 0.035 + t * H * 0.02, ny], [nx - H * 0.01, ny + H * 0.025], ol * 0.65, '#c27657');
    g.beginPath(); g.arc(nx - H * 0.012, ny - H * 0.012, H * 0.008, 0, TAU); g.fillStyle = 'rgba(255,240,225,0.8)'; g.fill();
    // очі
    for (const sd of [-1, 1]) {
      const far = Math.max(0, sd * t), x = sd * ex * (1 - 0.18 * Math.abs(t)) + dx, rx = er * (1 - 0.28 * far), wink = sd < 0 ? st.winkL : st.winkR;
      this.eye(x, ey, rx, eyH * (1 + st.surprise * 0.12), sd, Math.max(st.blink, wink), st);
    }
    // брови
    for (const sd of [-1, 1]) {
      const x0 = sd * ex * 0.45 + dx, x1 = sd * ex * 1.35 + dx, y = ey - eyH * 1.55 - st.browUp * H * 0.006 - st.surprise * H * 0.03, tilt = st.browTilt * sd * 0 + st.browTilt;
      const yi = y + tilt * H * 0.035, yo = y - tilt * H * 0.01;
      g.beginPath(); g.moveTo(x0, yi); g.quadraticCurveTo((x0 + x1) / 2, Math.min(yi, yo) - H * 0.025, x1, yo);
      g.lineWidth = H * 0.022 * (s.browW || 1); g.strokeStyle = s.browCol || (s.hair ? shade(s.hair.color, 0.75) : '#5a3a28'); g.lineCap = 'round'; g.stroke();
    }
    if (F.wrinkles) { for (const sd of [-1, 1]) { const x = sd * ex * 1.45 + dx; stroke(g, [[x, ey - H * 0.01], [x + sd * H * 0.03, ey - H * 0.025]], ol * 0.4, 'rgba(150,80,60,0.6)'); stroke(g, [[x, ey + H * 0.02], [x + sd * H * 0.03, ey + H * 0.035]], ol * 0.4, 'rgba(150,80,60,0.6)'); }
      curve(g, [-ex * 0.5 + dx, ey - eyH * 2.05], [dx, ey - eyH * 2.15], [ex * 0.5 + dx, ey - eyH * 2.05], ol * 0.35, 'rgba(150,80,60,0.45)'); }
    if (st.pin > 0.01) { // дерев'яна прищепка на носі
      g.save(); g.translate(nx + H * 0.005, ny - H * 0.01); g.scale(st.pin, st.pin); g.rotate(-0.12);
      const a = P(); a.roundRect(-H * 0.11, -H * 0.03, H * 0.22, H * 0.06, H * 0.02); const b = P(); b.roundRect(-H * 0.1, H * 0.02, H * 0.2, H * 0.05, H * 0.02);
      group(g, [{ p: b, fill: '#d9a86a', shade: '#b8844c', off: 2 }, { p: a, fill: '#e7bb7f', shade: '#c4925a', off: 2 }], s.ol * 0.8);
      g.beginPath(); g.arc(H * 0.04, H * 0.02, H * 0.022, 0, TAU); g.lineWidth = s.ol * 0.8; g.strokeStyle = '#9aa3ad'; g.stroke(); g.restore(); }
    if (F.moustache) this.moustache(st, dx, ny, w);
    this.mouth(st, dx, ey + H * 0.28, w);
    if (F.stubble) { g.fillStyle = 'rgba(70,50,40,0.18)'; g.beginPath(); g.ellipse(dx, ey + H * 0.36, w * 0.55, H * 0.12, 0, 0, Math.PI); g.fill(); }
  }
  eye(x, y, rx, ry, side, shut, st) {
    const s = this.s, g = this.g, H = s.H, ol = s.ol;
    if (st.happy > 0.5 && shut < 0.9) { g.beginPath(); g.moveTo(x - rx, y + ry * 0.3); g.bezierCurveTo(x - rx * 0.5, y - ry * 0.7, x + rx * 0.5, y - ry * 0.7, x + rx, y + ry * 0.3); g.lineWidth = ol * 1.3; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); return; }
    const c = Math.min(1, shut);
    if (c > 0.97) { g.beginPath(); g.moveTo(x - rx, y + ry * 0.1); g.quadraticCurveTo(x, y + ry * 0.55, x + rx, y + ry * 0.1); g.lineWidth = ol * 1.2; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); return; }
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = '#fffdf8'; g.fill(); g.clip();
    const ix = x + st.gx * rx * 0.32, iy = y + ry * 0.08 + st.gy * ry * 0.2, irx = rx * 0.74 * (1 - st.surprise * 0.15), iry = ry * 0.86 * (1 - st.surprise * 0.15);
    const ec = s.eyeColor || '#3e2414', gr = g.createLinearGradient(0, iy - iry, 0, iy + iry); gr.addColorStop(0, shade(ec, 0.55)); gr.addColorStop(0.55, ec); gr.addColorStop(1, light(ec, 0.35));
    g.beginPath(); g.ellipse(ix, iy, irx, iry, 0, 0, TAU); g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(ix, iy + iry * 0.05, irx * 0.52, iry * 0.52, 0, 0, TAU); g.fillStyle = '#140a06'; g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ix + irx * 0.32, iy - iry * 0.4, irx * 0.36, 0, TAU); g.fill();
    g.beginPath(); g.arc(ix - irx * 0.36, iy + iry * 0.45, irx * 0.15, 0, TAU); g.fill();
    const k = ry * 1.35 - c * ry * 1.9; // повіка
    g.beginPath(); g.moveTo(x - rx - 3, y); g.bezierCurveTo(x - rx, y - k, x + rx, y - k, x + rx + 3, y); g.lineTo(x + rx + 3, y - ry - 6); g.lineTo(x - rx - 3, y - ry - 6); g.closePath(); g.fillStyle = s.skin; g.fill();
    g.restore();
    g.beginPath(); g.moveTo(x - rx * 1.02, y + 2); g.bezierCurveTo(x - rx, y - k, x + rx, y - k, x + rx * 1.02, y + 2); g.lineWidth = ol * (s.sex === 'f' ? 1.45 : 1.2); g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
    if (s.sex === 'f') { const ex = x + side * rx, ey2 = y - Math.max(0, k) * 0.3; stroke(g, [[ex, ey2], [ex + side * H * 0.03, ey2 - H * 0.025]], ol * 0.8); stroke(g, [[ex, ey2 + H * 0.015], [ex + side * H * 0.032, ey2 + H * 0.005]], ol * 0.65); }
    if (s.age === 'elder' && c < 0.5) curve(g, [x - rx * 0.8, y - ry * 1.15], [x, y - ry * 1.4], [x + rx * 0.8, y - ry * 1.15], ol * 0.4, 'rgba(150,80,60,0.55)');
  }
  mouth(st, x, y, w) {
    const s = this.s, g = this.g, H = s.H, ol = s.ol, mw = H * 0.17 * st.mouthW, o = st.mouthOpen, sm = st.smile;
    const L = [x - mw / 2, y - sm * H * 0.02], R = [x + mw / 2, y - sm * H * 0.02];
    if (o < 0.08) { g.beginPath(); g.moveTo(...L); g.quadraticCurveTo(x, y + sm * H * 0.05, ...R); g.lineWidth = ol * 0.95; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke(); return; }
    const top = y - sm * H * 0.01 + H * 0.005, bot = y + H * 0.03 + o * H * 0.12 + Math.max(0, sm) * H * 0.02;
    const p = P(); p.moveTo(...L); p.quadraticCurveTo(x, top, ...R); p.quadraticCurveTo(x + mw * 0.12, bot, x, bot); p.quadraticCurveTo(x - mw * 0.12, bot, ...L); p.closePath();
    g.save(); g.fillStyle = '#7b2a22'; g.fill(p); g.clip(p);
    g.fillStyle = '#ea8a90'; g.beginPath(); g.ellipse(x + H * 0.01, bot, mw * 0.32, H * 0.02 + o * H * 0.03, 0, 0, TAU); g.fill();
    if (sm > 0.3) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(L[0], L[1] - H * 0.02); g.quadraticCurveTo(x, top - H * 0.02, R[0], R[1] - H * 0.02); g.lineTo(R[0], R[1] + H * 0.012); g.quadraticCurveTo(x, top + H * 0.03, L[0], L[1] + H * 0.012); g.fill(); }
    g.restore(); g.lineWidth = ol * 0.85; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(p);
  }
  moustache(st, x, y, w) {
    const s = this.s, g = this.g, H = s.H, c = s.hair ? s.hair : { color: '#5a3a28', sh: '#3a2418' }, col = s.facial.color || c.color;
    const items = []; for (const sd of [-1, 1]) { const p = P(); p.moveTo(x, y + H * 0.04); p.bezierCurveTo(x + sd * H * 0.06, y + H * 0.0, x + sd * H * 0.16, y + H * 0.03, x + sd * H * 0.2, y + H * 0.1 - st.smile * H * 0.02);
      p.bezierCurveTo(x + sd * H * 0.13, y + H * 0.1, x + sd * H * 0.05, y + H * 0.1, x, y + H * 0.075); p.closePath(); items.push({ p, fill: col, shade: shade(col, 0.8), off: 4 }); }
    group(g, items, s.ol * 0.8);
  }
  beard(st, t, w) {
    const s = this.s, g = this.g, H = s.H, col = s.facial.color || s.hair.color, dx = t * w * 0.2, len = s.facial.beard === 'long' ? H * 0.45 : H * 0.22;
    const p = P(); p.moveTo(-w * 0.96, H * 0.0); p.quadraticCurveTo(-w * 0.95, H * 0.42 + len * 0.4, dx, H * 0.48 + len);
    p.quadraticCurveTo(w * 0.95, H * 0.42 + len * 0.4, w * 0.96, H * 0.0); p.quadraticCurveTo(w * 0.7, H * 0.32, dx, H * 0.36); p.quadraticCurveTo(-w * 0.7, H * 0.32, -w * 0.96, H * 0.0); p.closePath();
    group(g, [{ p, fill: col, shade: shade(col, 0.78), off: H * 0.06, after: (g) => { g.save(); g.clip(p); for (let i = 0; i < 14; i++) { const x = -w * 0.8 + i * w * 0.125; curve(g, [x, H * 0.3], [x + H * 0.01, H * 0.4 + len * 0.5], [x * 0.7 + dx, H * 0.4 + len], s.ol * 0.4, 'rgba(255,255,255,0.22)'); } g.restore(); } }], s.ol);
  }

  // ---------- зачіски ----------
  hairBack(st) {
    const s = this.s, g = this.g, H = s.H, hr = s.hair; if (!hr) return;
    const w = s.headW * H * 0.5, sw = st.hairSwing * H * 0.1, t = st.headTurn + st.turn * 0.6, items = [];
    const col = hr.color, sh = hr.sh;
    if (hr.style === 'bob' || hr.style === 'long' || hr.style === 'wavy') {
      const len = hr.style === 'bob' ? H * 0.46 : H * 1.05, wd = w * (hr.style === 'bob' ? 1.22 : 1.18);
      const p = P(); p.moveTo(-wd * 0.95, -H * 0.15); p.quadraticCurveTo(-wd, -H * 0.62, 0, -H * 0.62); p.quadraticCurveTo(wd, -H * 0.62, wd * 0.95, -H * 0.15);
      const n = hr.style === 'bob' ? 4 : 6;
      p.quadraticCurveTo(wd * 1.02 + sw * 0.5, len * 0.5, wd * 0.98 + sw, len);
      for (let i = 0; i < n; i++) { const x0 = wd * 0.98 + sw - (i + 1) * (2 * wd * 0.98) / n; p.quadraticCurveTo(x0 + (wd * 0.98) / n + sw * 0.3, len + H * 0.06 * (i % 2 ? 0.5 : 1.1), x0 + sw, len - (i === n - 1 ? 0 : H * 0.03)); }
      p.quadraticCurveTo(-wd * 1.02 + sw * 0.5, len * 0.5, -wd * 0.95, -H * 0.15); p.closePath();
      items.push({ p, fill: col, shade: sh, off: H * 0.07 });
    }
    if (hr.style === 'ponytail') { const p = P(); const bx = -t * w * 0.3; p.moveTo(bx - H * 0.08, -H * 0.42); p.quadraticCurveTo(bx + H * 0.32 + sw, -H * 0.2, bx + H * 0.22 + sw * 1.6, H * 0.45); p.quadraticCurveTo(bx + H * 0.1 + sw, H * 0.15, bx + H * 0.06, -H * 0.4); p.closePath(); items.push({ p, fill: col, shade: sh, off: H * 0.04 }); }
    if (hr.style === 'pigtails') for (const sd of [-1, 1]) { const x = sd * w * 1.0, p = P(); p.moveTo(x, -H * 0.12); p.bezierCurveTo(x + sd * H * 0.32, -H * 0.1, x + sd * H * 0.3 + sw, H * 0.3, x + sd * H * 0.12 + sw * 1.4, H * 0.42);
      p.bezierCurveTo(x + sd * H * 0.2 + sw, H * 0.15, x + sd * H * 0.05, H * 0.02, x, -H * 0.0); p.closePath(); items.push({ p, fill: col, shade: sh, off: H * 0.04 }); }
    if (items.length) group(g, items, s.ol);
  }
  hairFront(st, t, w) {
    const s = this.s, g = this.g, H = s.H, hr = s.hair; if (!hr) return;
    const col = hr.color, sh = hr.sh, hi = hr.hi, ol = s.ol, R = this.hairLobes, dx = t * w * 0.18, sw = st.hairSwing * H * 0.04;
    const items = [];
    const cap = (rx, ry, cy, lobes, r, jit, from = 1.05, to = 1.95) => { // шапка з «пелюсток»
      const p = P(), cx = dx * 0.3; p.moveTo(cx - rx, cy); p.ellipse(cx, cy, rx, ry, 0, Math.PI, TAU); p.quadraticCurveTo(cx + rx * 0.5, cy - ry * 0.32, cx, cy - ry * 0.3); p.quadraticCurveTo(cx - rx * 0.5, cy - ry * 0.32, cx - rx, cy); p.closePath();
      for (let i = 0; i < lobes; i++) { const a = Math.PI * (from + (to - from) * i / (lobes - 1)), j = R[i % 40];
        ell(p, Math.cos(a) * rx + dx * 0.3, cy + Math.sin(a) * ry, r * (0.8 + j[0] * jit), r * (0.75 + j[1] * jit), a); }
      return p; };
    const bang = (p, x, y, len, wid, bend) => { p.moveTo(x + wid / 2, y); p.quadraticCurveTo(x + bend * 0.5 + wid * 0.6, y + len * 0.5, x + bend + sw, y + len); p.quadraticCurveTo(x + bend * 0.5 - wid * 0.3, y + len * 0.6, x - wid / 2, y); p.closePath(); return p; };
    const st_ = hr.style;
    let p;
    if (st_ === 'messy' || st_ === 'curly') {
      const curly = st_ === 'curly';
      p = cap(w * 1.02, H * 0.47, -H * 0.12, curly ? 16 : 11, curly ? H * 0.12 : H * 0.15, 0.5, curly ? 0.85 : 1.0, curly ? 2.15 : 2.0);
      if (!curly) { for (let i = 0; i < 5; i++) { const x = -w * 0.62 + i * w * 0.31 + dx, j = R[i + 20]; bang(p, x, -H * 0.4, H * (0.2 + j[0] * 0.08), H * 0.17, (j[1] - 0.5) * H * 0.12 + (i < 2 ? -H * 0.03 : H * 0.03)); }
        for (let i = 0; i < 3; i++) { const x = -w * 0.35 + i * w * 0.35 + dx * 0.3, j = R[i + 30]; p.moveTo(x - H * 0.07, -H * 0.55); p.quadraticCurveTo(x + (j[0] - 0.5) * H * 0.1, -H * 0.72 - j[1] * H * 0.05, x + (j[2] - 0.5) * H * 0.15, -H * 0.66 - j[1] * H * 0.06); p.quadraticCurveTo(x + H * 0.05, -H * 0.62, x + H * 0.08, -H * 0.55); p.closePath(); } }
      else for (let i = 0; i < 6; i++) { const x = -w * 0.62 + i * w * 0.25 + dx; ell(p, x, -H * 0.34 + (i % 2) * H * 0.03, H * 0.1, H * 0.09); }
    } else if (st_ === 'short' || st_ === 'neat') {
      p = cap(w * 1.02, H * 0.44, -H * 0.12, 9, H * 0.1, 0.3, 1.02, 1.98);
      const part = P(); part.moveTo(-w * 0.85, -H * 0.3); part.quadraticCurveTo(0, -H * 0.64, w * 0.86, -H * 0.3); part.lineTo(w * 0.97 + dx * 0.3, -H * 0.15); part.quadraticCurveTo(w * 0.7 + dx, -H * 0.3, w * 0.25 + dx, -H * 0.36); part.quadraticCurveTo(-w * 0.4 + dx, -H * 0.45, -w * 0.95 + dx * 0.3, -H * 0.18); part.closePath(); p.addPath(part);
      for (const sd of [-1, 1]) { const sb = P(); sb.rect(sd * w * 0.98 - (sd > 0 ? w * 0.1 : 0), -H * 0.2, w * 0.1, H * 0.22); p.addPath(sb); }
    } else if (st_ === 'bob' || st_ === 'long' || st_ === 'wavy' || st_ === 'ponytail' || st_ === 'pigtails' || st_ === 'bun') {
      p = cap(w * 1.04, H * 0.46, -H * 0.1, 9, H * 0.1, 0.25, 1.0, 2.0);
      const fringe = hr.fringe ?? (st_ === 'bob' ? 'full' : 'side');
      if (fringe === 'full') for (let i = 0; i < 5; i++) { const x = -w * 0.64 + i * w * 0.32 + dx; bang(p, x, -H * 0.42, H * 0.22, H * 0.2, (i - 2) * H * 0.012); }
      else { const sw2 = P(); sw2.moveTo(-w * 0.85, -H * 0.3); sw2.quadraticCurveTo(0, -H * 0.66, w * 0.86, -H * 0.3); sw2.lineTo(w * 0.92 + dx * 0.4, -H * 0.18); sw2.bezierCurveTo(w * 0.1 + dx, -H * 0.45, -w * 0.8 + dx, -H * 0.4, -w * 0.96 + dx * 0.4, -H * 0.05); sw2.closePath(); p.addPath(sw2);
        bang(p, -w * 0.25 + dx, -H * 0.38, H * 0.2, H * 0.24, -H * 0.12); }
      for (const sd of [-1, 1]) if (st_ !== 'bun' && st_ !== 'ponytail' || hr.sideLocks) { const sl = P(); if (sd > 0) { sl.moveTo(sd * w * 0.98 + dx * 0.3, -H * 0.2); sl.quadraticCurveTo(sd * w * 1.06, H * 0.12, sd * w * 0.86 + sw, H * 0.3); sl.quadraticCurveTo(sd * w * 0.88, H * 0.0, sd * w * 0.82, -H * 0.18); } else { sl.moveTo(sd * w * 0.82, -H * 0.18); sl.quadraticCurveTo(sd * w * 0.88, H * 0.0, sd * w * 0.86 + sw, H * 0.3); sl.quadraticCurveTo(sd * w * 1.06, H * 0.12, sd * w * 0.98 + dx * 0.3, -H * 0.2); } sl.closePath(); p.addPath(sl); }
      if (st_ === 'bun') { ell(p, dx * 0.4, -H * 0.62, H * 0.2, H * 0.17); }
    } else if (st_ === 'bald') {
      p = P(); for (const sd of [-1, 1]) { for (let i = 0; i < 4; i++) ell(p, sd * w * (0.92 + (i % 2) * 0.05) + dx * 0.2, -H * 0.18 + i * H * 0.07, H * 0.08, H * 0.07); }
      g.beginPath(); g.ellipse(-w * 0.3 + dx, -H * 0.36, w * 0.22, H * 0.06, -0.4, 0, TAU); g.fillStyle = 'rgba(255,245,230,0.6)'; g.fill();
    }
    if (!p) return;
    items.push({ p, fill: col, shade: sh, off: H * 0.08, after: (g) => {
      g.save(); g.clip(p);
      for (let i = 0; i < 9; i++) { const x = -w * 0.8 + i * w * 0.2 + dx * 0.5; curve(g, [x * 0.3, -H * 0.56], [x * 0.9, -H * 0.4], [x * 1.05 + sw, -H * 0.12], ol * 0.45, sh); }
      g.lineCap = 'round'; g.strokeStyle = hi;
      for (const [a0, a1, k] of [[1.22, 1.38, 0.82], [1.46, 1.58, 0.86], [1.28, 1.36, 0.7]]) { g.beginPath(); g.ellipse(dx * 0.35, -H * 0.1, w * k, H * 0.42 * k, 0, Math.PI * a0, Math.PI * a1); g.lineWidth = H * 0.028; g.stroke(); }
      g.restore(); } });
    group(g, items, ol);
    if (st_ === 'pigtails' || st_ === 'ponytail' || st_ === 'bun') { const tie = hr.tie || '#e2574c';
      const spots = st_ === 'pigtails' ? [[-w * 1.02, -H * 0.08], [w * 1.02, -H * 0.08]] : st_ === 'bun' ? [[dx * 0.4, -H * 0.48]] : [[-t * w * 0.3 + H * 0.02, -H * 0.42]];
      for (const [x, y] of spots) { const tp = P(); ell(tp, x, y, H * 0.05, H * 0.04); group(g, [{ p: tp, fill: tie, shade: shade(tie, 0.8), off: 2 }], ol * 0.8); } }
  }
  hat(st, t, w) {
    const s = this.s, g = this.g, H = s.H, h = s.hat, dx = t * w * 0.15, ol = s.ol;
    if (h.type === 'cap') {
      const c = P(); c.moveTo(-w * 1.02 + dx * 0.3, -H * 0.18); c.bezierCurveTo(-w * 1.05, -H * 0.66, w * 1.05, -H * 0.66, w * 1.02 + dx * 0.3, -H * 0.18); c.closePath();
      const b = P(); b.moveTo(-w * 1.05 + dx, -H * 0.2); b.quadraticCurveTo(dx, -H * 0.3, w * 1.05 + dx, -H * 0.2); b.quadraticCurveTo(w * 1.3 + dx * 2, -H * 0.12, w * 0.9 + dx * 2, -H * 0.08); b.quadraticCurveTo(dx, -H * 0.16, -w * 0.9 + dx * 2, -H * 0.08); b.quadraticCurveTo(-w * 1.3 + dx * 2, -H * 0.12, -w * 1.05 + dx, -H * 0.2); b.closePath();
      group(g, [{ p: c, fill: h.color, shade: shade(h.color, 0.78), off: H * 0.07, after: (g) => { g.beginPath(); g.arc(dx * 0.3, -H * 0.62, H * 0.03, 0, TAU); g.fillStyle = shade(h.color, 0.7); g.fill(); for (const sd of [-0.5, 0.5]) curve(g, [dx * 0.3, -H * 0.6], [sd * w * 0.8, -H * 0.45], [sd * w * 1.0 + dx * 0.3, -H * 0.2], ol * 0.45, 'rgba(30,20,30,0.4)'); if (h.logo) h.logo(g, H, dx); } }, { p: b, fill: h.brim || shade(h.color, 0.9), shade: shade(h.brim || h.color, 0.7), off: H * 0.03 }], ol);
    } else if (h.type === 'beanie') {
      const c = P(); c.moveTo(-w * 1.04, -H * 0.2); c.bezierCurveTo(-w * 1.06, -H * 0.72, w * 1.06, -H * 0.72, w * 1.04, -H * 0.2); c.closePath(); ell(c, dx * 0.3, -H * 0.66, H * 0.09, H * 0.08);
      const rim = P(); rim.roundRect(-w * 1.08, -H * 0.3, w * 2.16, H * 0.13, H * 0.05);
      group(g, [{ p: c, fill: h.color, shade: shade(h.color, 0.78), off: H * 0.07, after: (g) => { g.save(); g.clip(c); for (let x = -w; x < w; x += H * 0.05) curve(g, [x, -H * 0.3], [x * 0.9, -H * 0.5], [x * 0.5, -H * 0.62], ol * 0.4, 'rgba(30,20,30,0.3)'); g.restore(); } }, { p: rim, fill: light(h.color, 0.1), shade: shade(h.color, 0.85), off: 3 }], ol);
    }
  }
  glasses(st, t, w) {
    const s = this.s, g = this.g, H = s.H, ol = s.ol, dx = t * w * 0.24, ey = H * (s.age === 'child' ? 0.06 : 0.03), ex = w * (s.age === 'child' ? 0.4 : 0.38);
    const r = H * 0.12 * s.eye, gl = s.glasses;
    g.lineWidth = ol * 1.2; g.strokeStyle = gl.color || '#2b2b2e';
    for (const sd of [-1, 1]) { const x = sd * ex * (1 - 0.18 * Math.abs(t)) + dx;
      g.beginPath(); if (gl.shape === 'round') g.arc(x, ey, r, 0, TAU); else g.roundRect(x - r * 1.1, ey - r * 0.82, r * 2.2, r * 1.64, r * 0.35);
      g.fillStyle = 'rgba(210,235,255,0.12)'; g.fill(); g.stroke();
      g.save(); g.clip(); g.beginPath(); g.moveTo(x - r * 0.5, ey - r); g.lineTo(x + r * 0.2, ey + r); g.lineWidth = r * 0.22; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.stroke(); g.restore();
      g.lineWidth = ol * 1.2; g.strokeStyle = gl.color || '#2b2b2e'; stroke(g, [[x + sd * r * (gl.shape === 'round' ? 1 : 1.1), ey - r * 0.2], [sd * w * 0.98 + dx * 0.3, ey - r * 0.35]], ol * 1.0, gl.color || '#2b2b2e'); }
    curve(g, [-ex * 0.62 + dx, ey - r * 0.25], [dx, ey - r * 0.5], [ex * 0.62 + dx, ey - r * 0.25], ol * 1.1, gl.color || '#2b2b2e');
  }
}
