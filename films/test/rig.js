// Риг-маріонетка (книга правил р12, §2.1.1): частини у вигляді аркуша, шарніри, обличчя малює код.
// Усі координати — пікселі картки аркуша (cards/<id>_1.png, збільшено ×2). Кути — радіани,
// додатний кут повертає кінець сегмента вліво (до −x) у площині картки.
export const INK = '#2a1d17';
const TAU = Math.PI * 2;

// ---------- малювання ----------
function capsule(g, len, w0, w1, fill, shade, ol) {
  g.beginPath();
  g.moveTo(-w0 / 2, 0); g.lineTo(-w1 / 2, len); g.arc(0, len, w1 / 2, Math.PI, 0, true);
  g.lineTo(w0 / 2, 0); g.arc(0, 0, w0 / 2, 0, Math.PI, true); g.closePath();
  const w = Math.max(w0, w1), gr = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  gr.addColorStop(0, fill); gr.addColorStop(0.62, fill); gr.addColorStop(0.62, shade); gr.addColorStop(1, shade);
  g.fillStyle = gr; g.fill(); g.lineWidth = ol; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
}
function tube(g, len, w0, w1, fill, shade, ol, r = 6) { // плаский низ (штанина, рукав)
  g.beginPath(); g.moveTo(-w0 / 2, 0); g.lineTo(-w1 / 2, len - r); g.quadraticCurveTo(-w1 / 2, len, -w1 / 2 + r, len);
  g.lineTo(w1 / 2 - r, len); g.quadraticCurveTo(w1 / 2, len, w1 / 2, len - r); g.lineTo(w0 / 2, 0);
  g.arc(0, 0, w0 / 2, 0, Math.PI, true); g.closePath();
  const w = Math.max(w0, w1), gr = g.createLinearGradient(-w / 2, 0, w / 2, 0);
  gr.addColorStop(0, fill); gr.addColorStop(0.62, fill); gr.addColorStop(0.62, shade); gr.addColorStop(1, shade);
  g.fillStyle = gr; g.fill(); g.lineWidth = ol; g.strokeStyle = INK; g.stroke();
}
function poly(g, pts, fill, ol, shade, x0, x1) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (shade) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, fill); gr.addColorStop(0.6, fill); gr.addColorStop(0.6, shade); gr.addColorStop(1, shade); g.fillStyle = gr; }
  else g.fillStyle = fill;
  g.fill(); if (ol) { g.lineWidth = ol; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); }
}
function line(g, pts, w, col = INK) {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
// кисть: зап'ясток у (0,0), кисть іде вздовж +y; thumb = бік великого пальця (±1)
function hand(g, form, thumb, k, skin, shade, ol) {
  g.save(); g.scale(k, k);
  const fing = (x, a, l, w = 10) => { g.save(); g.translate(x, 20); g.rotate(a); capsule(g, l, w, w * 0.9, skin, shade, ol * 0.8); g.restore(); };
  if (form === 'open') {
    fing(-11, 0.22 * thumb * -1 + 0.1, 30); fing(-3.5, 0.05, 34); fing(4, -0.06, 32); fing(11, -0.2, 26);
    g.save(); g.translate(thumb * 14, 6); g.rotate(-thumb * 0.9); capsule(g, 24, 12, 10, skin, shade, ol * 0.8); g.restore();
    g.beginPath(); g.ellipse(0, 14, 17, 15, 0, 0, TAU); g.fillStyle = skin; g.fill();
    g.beginPath(); g.ellipse(0, 14, 17, 15, 0, 0.35 * Math.PI, 0.65 * Math.PI, true); g.lineWidth = ol * 0.8; g.strokeStyle = INK; g.stroke();
  } else if (form === 'fist') {
    g.beginPath(); g.ellipse(0, 18, 19, 18, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.lineWidth = ol * 0.9; g.strokeStyle = INK; g.stroke();
    for (const x of [-7, 2, 10]) line(g, [[x, 26], [x + 1, 34]], ol * 0.5);
    g.beginPath(); g.arc(thumb * 6, 14, 9, Math.PI * 0.9, Math.PI * 1.9); g.lineWidth = ol * 0.6; g.stroke();
  } else { // relax: «рукавичка» з пальцями
    g.beginPath(); g.moveTo(-15, 0); g.lineTo(-17, 34); g.quadraticCurveTo(-16, 52, 0, 53); g.quadraticCurveTo(16, 52, 16, 34); g.lineTo(15, 0); g.closePath();
    g.fillStyle = skin; g.fill(); g.lineWidth = ol * 0.9; g.strokeStyle = INK; g.stroke();
    for (const x of [-7, 0, 7]) line(g, [[x, 36], [x, 50]], ol * 0.45);
    g.save(); g.translate(thumb * 13, 8); g.rotate(-thumb * 0.25); capsule(g, 24, 11, 10, skin, shade, ol * 0.8); g.restore();
  }
  g.restore();
}

// ---------- анімація ----------
const EASE = {
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  back: (u) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }, // перельот ≈ 7 %
  lin: (u) => u, out: (u) => 1 - Math.pow(1 - u, 3),
};
export class Track {
  constructor(base) { this.base = base; this.k = {}; }
  key(n, f, v, e = 'io') { (this.k[n] ??= []).push([f, v, e]); this.k[n].sort((a, b) => a[0] - b[0]); return this; }
  val(n, f) {
    const ks = this.k[n]; if (!ks) return this.base[n];
    if (f <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++) if (f <= ks[i][0]) {
      const [f0, v0] = ks[i - 1], [f1, v1, e] = ks[i]; return v0 + (v1 - v0) * EASE[e]((f - f0) / (f1 - f0));
    }
    return ks[ks.length - 1][1];
  }
  // жест: підготовка (3–4 кадри в протилежний бік) → рух із перельотом; частини рушають з рознесенням
  gesture(f, dur, targets, antic = 0.1) {
    const order = { lean: 0, torso: 0, headRot: -2, headTurn: -2, gx: -3, sh: 1, el: 3, hd: 5 };
    for (const [n, v] of Object.entries(targets)) {
      const d = order[n.split('.').pop()] ?? 0, s = Math.max(0, f + d), cur = this.val(n, s);
      if (!this.k[n]) this.key(n, 0, cur);
      this.key(n, s, cur);
      if (antic) this.key(n, s + 4, cur - (v - cur) * antic, 'io');
      this.key(n, s + 4 + dur, v, 'back');
    }
    return this;
  }
}

// ---------- маріонетка ----------
export class Puppet {
  constructor(spec, headImg) {
    this.s = spec; this.head = headImg;
    this.lightSide = -1; this.torsoImg = null;
    this.c = document.createElement('canvas'); this.c.width = spec.CW; this.c.height = spec.CH;
    this.g = this.c.getContext('2d');
  }
  // точка картки → піксель полотна
  get feetCanvasY() { return this.s.top + this.s.feetY * this.s.S; }
  draw(st) {
    const s = this.s, g = this.g, ol = s.ol;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.CW, s.CH);
    g.translate(s.CW / 2, s.top); g.scale(s.S, s.S); g.translate(-s.cx, 0);
    // корінь: зсув, нахил і присід навколо стоп (об'єм зберігається)
    g.translate(s.cx + st.rootX, s.feetY + st.rootY); g.rotate(st.lean);
    g.scale(1 / Math.sqrt(st.squash), st.squash); g.translate(-s.cx, -s.feetY);
    // ноги
    for (const L of (st.legOrder || ['L', 'R'])) this.leg(L, st);
    // тулуб
    g.save(); g.translate(s.cx, s.pelvisY); g.rotate(st.torso); g.scale(1, st.breath); g.translate(-s.cx, -s.pelvisY);
    const arms0 = st.armOrder || ['L', 'R'];
    if (this.torsoImg) g.drawImage(this.torsoImg, 0, 0);
    for (const A of arms0) this.arm(A, st);
    // голова
    const [nx, ny] = s.neck; g.save(); g.translate(nx, ny); g.rotate(st.headRot); g.translate(-nx, -ny);
    g.drawImage(this.head, 0, 0);
    this.face(st);
    g.restore(); g.restore();
  }
  // кінцівка — суцільна лінія через суглоби (без швів на згинах): контур, тінь, заливка
  limb(pts, w, fill, shade, ol) {
    const g = this.g, path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    path(); g.lineWidth = w + 2 * ol; g.strokeStyle = INK; g.stroke();
    path(); g.lineWidth = w; g.strokeStyle = shade; g.stroke();
    const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1], L = Math.hypot(x1 - x0, y1 - y0) || 1;
    g.save(); g.translate(-(y1 - y0) / L * w * 0.14 * this.lightSide, (x1 - x0) / L * w * 0.14 * this.lightSide);
    path(); g.lineWidth = w * 0.68; g.strokeStyle = fill; g.stroke(); g.restore();
  }
  chain(x, y, a1, l1, a2, l2) {
    const p1 = [x - l1 * Math.sin(a1), y + l1 * Math.cos(a1)], b = a1 + a2;
    return [[x, y], p1, [p1[0] - l2 * Math.sin(b), p1[1] + l2 * Math.cos(b)], b];
  }
  arm(A, st) {
    const s = this.s, g = this.g, a = s.arm, [x, y] = s.shoulder[A], side = A === 'L' ? 1 : -1;
    const sh = st['arm' + A + '.sh'], el = st['arm' + A + '.el'];
    const [p0, p1, p2, b] = this.chain(x, y, sh, a.up, el, a.fore);
    if (a.sleeveWhole) {
      this.limb([p0, p1, p2], a.w, a.fill, a.shade, s.ol);
      const c0 = [p2[0] + a.cuff * Math.sin(b), p2[1] - a.cuff * Math.cos(b)];
      this.limb([c0, p2], a.w * 0.96, a.cuffFill, a.shade, s.ol * 0.7);
      g.save(); g.translate(...c0); g.rotate(b); for (let i = -2; i <= 2; i++) line(g, [[i * a.w / 6, 2], [i * a.w / 6, a.cuff]], 1.3, 'rgba(70,50,90,0.45)'); g.restore();
    } else {
      this.limb([p0, p1, p2], a.w, s.skin, s.skinShade, s.ol);
      const sl = a.sleeve; g.save(); g.translate(x, y); g.rotate(sh); g.translate(0, -sl.up);
      tube(g, sl.len, sl.w0, sl.w1, sl.fill, sl.shade, s.ol, 7); line(g, [[-sl.w1 / 2 + 4, sl.len - 7], [sl.w1 / 2 - 4, sl.len - 7]], s.ol * 0.4, 'rgba(120,80,0,0.5)'); g.restore();
    }
    g.save(); g.translate(...p2); g.rotate(b + st['arm' + A + '.hd']);
    hand(g, st['hand' + A], side, a.hand, s.skin, s.skinShade, s.ol); g.restore();
  }
  leg(L, st) {
    const s = this.s, g = this.g, l = s.leg, [x, y] = s.hip[L], side = L === 'L' ? 1 : -1;
    const hip = st['leg' + L + '.hip'], knee = st['leg' + L + '.knee'];
    const [p0, p1, p2, b] = this.chain(x, y, hip, l.up, knee, l.low);
    if (l.sock) { const q = [p2[0] + l.sock * Math.sin(b), p2[1] - l.sock * Math.cos(b)];
      this.limb([p0, p1, q], l.w, l.fill, l.shade, s.ol); this.limb([q, p2], l.w * 0.92, '#f6f3ee', '#dcd6cc', s.ol * 0.8);
      g.save(); g.translate(...q); g.rotate(b); for (let i = 1; i < 4; i++) line(g, [[-l.w * 0.42, i * 6], [l.w * 0.42, i * 6]], 1.2, 'rgba(0,0,0,0.2)'); g.restore(); }
    else this.limb([p0, p1, p2], l.w, l.fill, l.shade, s.ol);
    g.save(); g.translate(...p2); g.rotate(-b * 0.15); s.shoe(g, side, s.ol); g.restore();
    if (l.short) { const sh = l.short; g.save(); g.translate(x, y); g.rotate(hip); g.translate(0, -sh.up);
      tube(g, sh.len, sh.w0, sh.w1, sh.fill, sh.shade, s.ol); g.translate(0, sh.len - sh.cuff);
      tube(g, sh.cuff, sh.w1 + 6, sh.w1 + 6, sh.cuffFill, sh.cuffShade, s.ol, 5); g.restore(); }
  }
  face(st) {
    const s = this.s, F = s.face, g = this.g, dx = st.headTurn * F.turnPx;
    g.save(); g.translate(dx, 0);
    // рум'янець
    for (const [x, y] of F.blush) { const r = g.createRadialGradient(x, y, 0, x, y, F.blushR); r.addColorStop(0, `rgba(240,140,130,${F.blushA + st.blushUp})`); r.addColorStop(1, 'rgba(240,140,130,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, F.blushR, F.blushR * 0.55, 0, 0, TAU); g.fill(); }
    F.nose(g);
    // очі
    for (const E of F.eyes) {
      const shut = Math.max(st.blink, E.side < 0 ? st.winkL : st.winkR);
      this.eye(E, st, shut, st.happy);
    }
    // брови: підйом і нахил внутрішнього кінця
    for (const B of F.brows) {
      const up = -st.browUp, t = st.browTilt * B.side;
      const [ix, iy] = B.inner, [ox, oy] = B.outer;
      g.beginPath(); g.moveTo(ix, iy + up - t * 10); g.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) + up - B.arch, ox, oy + up + t * 4);
      g.lineWidth = F.browW; g.strokeStyle = F.browCol; g.lineCap = 'round'; g.stroke();
    }
    if (F.wrinkles) F.wrinkles(g, st);
    this.mouth(st);
    g.restore();
  }
  eye(E, st, shut, happy) {
    const g = this.g, F = this.s.face, { x, y, rx, ry } = E;
    g.lineCap = 'round';
    if (happy > 0.5 && shut < 0.9) { // очі-дужки «^ ^»
      g.beginPath(); g.moveTo(x - rx, y + ry * 0.35); g.bezierCurveTo(x - rx * 0.5, y - ry * 0.75, x + rx * 0.5, y - ry * 0.75, x + rx, y + ry * 0.35);
      g.lineWidth = F.lidW; g.strokeStyle = INK; g.stroke(); return;
    }
    const c = Math.min(1, shut);
    g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = '#fffdf8'; g.fill(); g.clip();
    const ix = x + E.io + st.gx * rx * 0.3, iy = y + ry * 0.06 + st.gy * ry * 0.18;
    const gr = g.createLinearGradient(0, iy - E.iry, 0, iy + E.iry); gr.addColorStop(0, '#24140c'); gr.addColorStop(0.55, '#3e2414'); gr.addColorStop(1, '#7a4c2c');
    g.beginPath(); g.ellipse(ix, iy, E.irx, E.iry, 0, 0, TAU); g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(ix, iy, E.irx * 0.55, E.iry * 0.55, 0, 0, TAU); g.fillStyle = '#140a06'; g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(ix + E.irx * 0.32, iy - E.iry * 0.42, E.irx * 0.36, 0, TAU); g.fill();
    g.beginPath(); g.arc(ix - E.irx * 0.34, iy + E.iry * 0.45, E.irx * 0.15, 0, TAU); g.fill();
    // повіка опускається: шкіра над лінією повіки
    const k = ry * 1.33 - c * ry * 1.85;
    g.beginPath(); g.moveTo(x - rx - 2, y); g.bezierCurveTo(x - rx, y - k, x + rx, y - k, x + rx + 2, y);
    g.lineTo(x + rx + 2, y - ry - 4); g.lineTo(x - rx - 2, y - ry - 4); g.closePath(); g.fillStyle = this.s.skin; g.fill();
    g.restore();
    // лінія верхньої повіки + вії-«хвостик» назовні
    g.beginPath(); g.moveTo(x - rx, y + 1); g.bezierCurveTo(x - rx, y - k, x + rx, y - k, x + rx, y + 1);
    g.lineWidth = F.lidW; g.strokeStyle = INK; g.stroke();
    const o = E.side; // −1 ліве око (зовні ліворуч), +1 праве
    const ex = x + o * rx, ey = y - Math.max(0, k) * 0.35;
    if (F.lash) { line(g, [[ex, ey], [ex + o * 7, ey - 6]], F.lidW * 0.55); line(g, [[ex - o * 1, ey + 4], [ex + o * 7, ey + 2]], F.lidW * 0.45); }
    if (c < 0.6) { g.beginPath(); g.ellipse(x, y + 1, rx * 0.8, ry, 0, Math.PI * 0.3, Math.PI * 0.7); g.lineWidth = 2; g.strokeStyle = 'rgba(160,90,60,0.55)'; g.stroke(); }
  }
  mouth(st) {
    const g = this.g, M = this.s.face.mouth, { x, y } = M, w = M.w * st.mouthW, o = st.mouthOpen, sm = st.smile;
    const L = [x - w / 2, y - sm * 5], R = [x + w / 2, y - sm * 5];
    if (o < 0.08) {
      g.beginPath(); g.moveTo(...L); g.quadraticCurveTo(x, y + 4 + sm * 12, ...R);
      g.lineWidth = M.lw; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
      return;
    }
    const top = y - sm * 3 + 3, bot = y + 8 + o * 34 + sm * 6;
    g.save(); g.beginPath(); g.moveTo(...L); g.quadraticCurveTo(x, top, ...R); g.quadraticCurveTo(x + w * 0.1, bot, x, bot - 2);
    g.quadraticCurveTo(x - w * 0.1, bot, ...L); g.closePath();
    g.fillStyle = '#7b2a22'; g.fill(); g.save(); g.clip();
    g.fillStyle = '#ea8a90'; g.beginPath(); g.ellipse(x + 2, bot - 2, w * 0.3, 6 + o * 10, 0, 0, TAU); g.fill();
    if (sm > 0.35) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(L[0], L[1] - 4); g.quadraticCurveTo(x, top - 4, R[0], R[1] - 4); g.lineTo(R[0], R[1] + 4); g.quadraticCurveTo(x, top + 9, L[0], L[1] + 4); g.fill(); }
    g.restore();
    g.lineWidth = M.lw * 0.85; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.restore();
  }
}

// ---------- характери (паспорти §15) ----------
export const BASE = {
  rootX: 0, rootY: 0, lean: 0, squash: 1, torso: 0, breath: 1, headRot: 0, headTurn: 0, gx: 0, gy: 0,
  'armL.sh': 0.07, 'armL.el': 0.05, 'armL.hd': 0.02, 'armR.sh': -0.07, 'armR.el': -0.05, 'armR.hd': -0.02,
  'legL.hip': 0, 'legL.knee': 0, 'legR.hip': 0, 'legR.knee': 0,
  browUp: 0, browTilt: 0, mouthOpen: 0, smile: 0.5, mouthW: 1, happy: 0, blink: 0, winkL: 0, winkR: 0, blushUp: 0,
  handL: 'relax', handR: 'relax',
};

export const C01 = { // Бабуся
  id: 'C01', heightM: 1.58, S: 1.5, cx: 160, top: 130, feetY: 880, CW: 1180, CH: 1520, ol: 4.2,
  skin: '#fccfa4', skinShade: '#e9b48c', pelvisY: 470, neck: [162, 268],
  shoulder: { L: [44, 336], R: [276, 336] }, hip: { L: [110, 640], R: [210, 640] },
  arm: { up: 120, fore: 112, w: 54, fill: '#b297c6', shade: '#9982b2', sleeveWhole: true, cuff: 22, cuffFill: '#c2aad6', hand: 1.0 },
  leg: { up: 98, low: 92, w: 90, fill: '#ddc4a8', shade: '#c4aa8c' },
  shoe(g, side, ol) { g.beginPath(); g.ellipse(-side * 10, 30, 47, 27, 0, Math.PI, 0); g.lineTo(37 - side * 10, 52); g.quadraticCurveTo(-side * 10, 60, -57 - side * 10, 52); g.closePath();
    g.fillStyle = '#7a5444'; g.fill(); g.lineWidth = ol; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.ellipse(-side * 10 - 8, 22, 16, 6, -0.3, 0, TAU); g.fillStyle = 'rgba(255,225,200,0.35)'; g.fill(); },
  pelvis(g, ol) { poly(g, [[56, 470], [264, 470], [268, 604], [52, 604]], '#dcc6a6', ol, '#c3ab8a', 52, 268); },
  body(g, ol) {
    g.fillStyle = '#fccfa4'; g.fillRect(146, 236, 32, 66); line(g, [[146, 240], [146, 296]], ol); line(g, [[178, 240], [178, 296]], ol);
    poly(g, [[118, 290], [202, 290], [206, 486], [114, 486]], '#f3e2cc', ol, '#dcc6ad', 114, 206);
    line(g, [[132, 292], [160, 306], [188, 292]], ol * 0.7); line(g, [[152, 296], [160, 314], [168, 296]], ol * 0.5);
    const pane = (m, fill, shade) => { const P = [[132, 284], [100, 290], [68, 305], [50, 330], [48, 575], [52, 584], [124, 586], [128, 300]].map(([x, y]) => [m ? 320 - x : x, y]);
      poly(g, P, fill, ol, shade, m ? 192 : 48, m ? 272 : 128);
      const sx = (x) => (m ? 320 - x : x);
      line(g, [[sx(129), 300], [sx(125), 584]], 12, '#c7b0da'); line(g, [[sx(122), 302], [sx(118), 584]], ol * 0.6); line(g, [[sx(135), 290], [sx(131), 584]], ol * 0.8);
      g.save(); g.globalAlpha = 0.9; poly(g, [[sx(50), 570], [sx(124), 572], [sx(124), 586], [sx(52), 584]], '#c7b0da', ol * 0.6); g.restore();
      for (let x = 56; x < 122; x += 7) line(g, [[sx(x), 572], [sx(x), 584]], 1.2, 'rgba(70,50,90,0.45)');
      poly(g, [[sx(62), 492], [sx(114), 492], [sx(114), 560], [sx(62), 560]], fill, ol * 0.7); poly(g, [[sx(62), 492], [sx(114), 492], [sx(114), 503], [sx(62), 503]], '#c7b0da', ol * 0.6);
      line(g, [[sx(56), 420], [sx(62), 470]], ol * 0.35, 'rgba(60,40,80,0.45)'); };
    pane(false, '#b79dca', '#a891c0'); pane(true, '#a891c0', '#9e88b5');
    for (const y of [362, 408, 454]) { g.beginPath(); g.arc(198, y, 5, 0, TAU); g.fillStyle = '#8c76a8'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); }
  },
  face: {
    turnPx: 9, lidW: 5, lash: true, browW: 5, browCol: '#8d8783', blushA: 0.12, blushR: 20,
    blush: [[115, 214], [210, 214]],
    eyes: [{ side: -1, x: 119, y: 176, rx: 17, ry: 19, irx: 13, iry: 16, io: 1 }, { side: 1, x: 201, y: 176, rx: 17, ry: 19, irx: 13, iry: 16, io: -1 }],
    brows: [{ side: -1, inner: [134, 129], outer: [92, 141], arch: 5 }, { side: 1, inner: [186, 128], outer: [230, 139], arch: 5 }],
    nose(g) { g.beginPath(); g.ellipse(163, 205, 8, 6, 0, 0, TAU); g.fillStyle = 'rgba(214,135,105,0.45)'; g.fill(); g.beginPath(); g.arc(160, 201, 2.5, 0, TAU); g.fillStyle = 'rgba(255,235,215,0.8)'; g.fill(); },
    wrinkles(g, st) { line(g, [[91, 186], [84, 190]], 1.6, 'rgba(150,90,60,0.6)'); line(g, [[92, 193], [86, 199]], 1.6, 'rgba(150,90,60,0.6)');
      line(g, [[229, 186], [236, 190]], 1.6, 'rgba(150,90,60,0.6)'); line(g, [[228, 193], [234, 199]], 1.6, 'rgba(150,90,60,0.6)');
      if (st.smile > 0.4) { line(g, [[124, 214], [120, 226]], 1.8, 'rgba(150,90,60,0.55)'); line(g, [[200, 214], [204, 226]], 1.8, 'rgba(150,90,60,0.55)'); } },
    mouth: { x: 162, y: 225, w: 64, lw: 4 },
  },
};

export const C04 = { // Дівчинка в жовтому
  id: 'C04', heightM: 1.2, S: 1.5, cx: 202, top: 150, feetY: 836, CW: 1060, CH: 1460, ol: 4.2,
  skin: '#ffcd9f', skinShade: '#ecb486', pelvisY: 500, neck: [205, 296],
  shoulder: { L: [116, 380], R: [290, 380] }, hip: { L: [168, 600], R: [240, 600] },
  arm: { up: 96, fore: 88, w: 28, hand: 0.92, sleeve: { up: 16, len: 58, w0: 44, w1: 50, fill: '#fdcb3a', shade: '#e8b222' } },
  leg: { up: 98, low: 88, w: 44, fill: '#ffcea3', shade: '#ecb486', sock: 34,
    short: { up: 10, len: 22, w0: 92, w1: 90, fill: '#36658f', shade: '#2d5880', cuff: 22, cuffFill: '#80a1c0', cuffShade: '#6c8fb0' } },
  shoe(g, side, ol) { const o = -side * 12;
    g.beginPath(); g.moveTo(o - 50, 44); g.quadraticCurveTo(o - 54, 18, o - 30, 10); g.lineTo(o + 18, 4); g.quadraticCurveTo(o + 46, 10, o + 48, 40); g.lineTo(o + 48, 50); g.lineTo(o - 50, 50); g.closePath();
    g.fillStyle = '#c8352c'; g.fill(); g.lineWidth = ol; g.strokeStyle = INK; g.stroke();
    poly(g, [[o - 52, 44], [o + 50, 44], [o + 50, 58], [o - 52, 58]], '#f6f3ee', ol);
    g.beginPath(); g.ellipse(o - side * 30, 40, 22, 12, 0, Math.PI, 0); g.fillStyle = '#f6f3ee'; g.fill(); g.lineWidth = ol * 0.7; g.stroke();
    for (let i = 0; i < 3; i++) line(g, [[o - 12 + i * 2, 14 + i * 8], [o + 18 + i * 2, 12 + i * 8]], 3.5, '#ffffff'); },
  pelvis(g, ol) { poly(g, [[114, 496], [292, 496], [296, 566], [110, 566]], '#4c79ab', ol, '#3c6492', 110, 296); line(g, [[203, 508], [203, 560]], ol * 0.5); line(g, [[116, 508], [290, 508]], ol * 0.45, 'rgba(0,0,0,0.35)'); },
  body(g, ol) {
    g.fillStyle = '#ffcd9f'; g.fillRect(188, 280, 34, 66); line(g, [[188, 290], [188, 340]], ol); line(g, [[222, 290], [222, 340]], ol);
    poly(g, [[176, 336], [228, 336], [262, 340], [292, 350], [298, 372], [292, 510], [116, 510], [108, 372], [114, 350], [142, 340]], '#fdcb57', ol, '#e9b33e', 108, 298);
    g.beginPath(); g.moveTo(176, 336); g.quadraticCurveTo(202, 356, 228, 336); g.lineWidth = 8; g.strokeStyle = '#efb43c'; g.stroke(); g.lineWidth = ol * 0.8; g.strokeStyle = INK; g.stroke();
    line(g, [[150, 470], [158, 505]], ol * 0.35, 'rgba(120,80,0,0.45)'); line(g, [[250, 470], [244, 505]], ol * 0.35, 'rgba(120,80,0,0.45)');
  },
  face: {
    turnPx: 10, lidW: 6, lash: true, browW: 5.5, browCol: '#5a3020', blushA: 0.32, blushR: 24,
    blush: [[150, 226], [272, 224]],
    eyes: [{ side: -1, x: 154, y: 185, rx: 26, ry: 27, irx: 17, iry: 24, io: 4 }, { side: 1, x: 262, y: 183, rx: 24, ry: 27, irx: 16, iry: 24, io: -7 }],
    brows: [{ side: -1, inner: [180, 138], outer: [130, 144], arch: 6 }, { side: 1, inner: [238, 130], outer: [286, 137], arch: 6 }],
    nose(g) { g.beginPath(); g.moveTo(223, 207); g.quadraticCurveTo(232, 215, 222, 221); g.lineWidth = 2.6; g.strokeStyle = '#c27657'; g.lineCap = 'round'; g.stroke(); g.beginPath(); g.arc(219, 210, 2.2, 0, TAU); g.fillStyle = 'rgba(255,240,225,0.85)'; g.fill(); },
    mouth: { x: 211, y: 240, w: 58, lw: 4 },
  },
};
