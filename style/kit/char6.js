// STYLE3 [Р6] — персонаж-«наліпка»: чібі ≈ 2.7 H, колір шкіри, cel-тінь, контур #2a1d17.
// Усі координати — у висотах голови (H). Початок координат — між ступнями на лінії землі, y вгору від'ємний.
// Використання: const c = charCanvas('major', 220, { ex: 'smile', light: 'left' });  → canvas 2.5S × 3.45S.

export const LINE = '#2a1d17';
export const LW = 0.042;     // контур: ≈ 1.5 % зросту (референс: 2–4 px при зрості 128 px)
export const INNER = 0.55;   // внутрішні лінії — частка контуру
export const SKIN = { light: '#f8c7a3', mid: '#e3b18c', tan: '#b57c57', dark: '#6e4630' };

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const TINT = hex('#5a3a5c');
/** тінь: темніше і трохи холодніше (теплі світла / холодні тіні) */
export const dk = (h, k = 0.78) => toHex(hex(h).map((v, i) => v * k * 0.86 + TINT[i] * 0.14));
export const lt = (h, k = 0.3) => toHex(hex(h).map((v) => v + (255 - v) * k));
const mixc = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };

// ---------------------------------------------------------------- примітиви
function newR(g, S, ox, oy, light) {
  const t = document.createElement('canvas'); t.width = g.canvas.width; t.height = g.canvas.height;
  const R = { g, t, tg: t.getContext('2d'), S, ox, oy, light, lx: light === 'right' ? 1 : -1, off: 0.075, soft: Math.max(0.5, S * 0.012), M: new DOMMatrix() };
  R.setT = (c) => c.setTransform(new DOMMatrix([S, 0, 0, S, ox, oy]).multiply(R.M));
  /** виконати fn у додатковій трансформації (нахил голови, зсув тулуба сидячи) — part() її враховує */
  R.with = (m, fn) => { const old = R.M; R.M = old.multiply(m); R.setT(R.g); fn(); R.M = old; R.setT(R.g); };
  R.setT(g);
  return R;
}
/** Деталь: контур «під» заливкою (виходить назовні на LW), заливка з cel-тінню від світла, фактура всередині. */
function part(R, shape, base, o = {}) {
  const { g, tg, t } = R;
  if (!o.noLine) { g.save(); shape(g, 'grow', LW * (o.lw ?? 1), LINE); g.restore(); }
  tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'source-over'; tg.filter = 'none';
  tg.clearRect(0, 0, t.width, t.height); R.setT(tg);
  shape(tg, 'fill', 0, o.flat ? base : (o.shade || dk(base, o.dk ?? 0.78)));
  if (!o.flat) {
    tg.globalCompositeOperation = 'source-atop'; tg.filter = `blur(${R.soft}px)`;
    const k = o.k ?? 1; tg.save(); tg.translate(R.lx * R.off * k, -R.off * k); shape(tg, 'fill', 0, base); tg.restore();
    tg.filter = 'none';
  }
  tg.globalCompositeOperation = 'source-atop';
  if (o.tex) { tg.save(); o.tex(tg); tg.restore(); }
  tg.globalCompositeOperation = 'source-over';
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); g.restore();
}
const P = (fn) => (c, mode, lw, col) => {
  c.beginPath(); fn(c);
  if (mode === 'grow') { c.fillStyle = c.strokeStyle = col; c.lineWidth = lw * 2; c.lineJoin = 'round'; c.fill(); c.stroke(); }
  else { c.fillStyle = col; c.fill(); }
};
function curve(c, pts) {
  c.moveTo(...pts[0]);
  if (pts.length === 3) { const [a, b, d] = pts; c.quadraticCurveTo(2 * b[0] - (a[0] + d[0]) / 2, 2 * b[1] - (a[1] + d[1]) / 2, d[0], d[1]); }
  else pts.slice(1).forEach((p) => c.lineTo(...p));
}
const T = (pts, w) => (c, mode, lw, col) => {
  c.beginPath(); curve(c, pts); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col;
  c.lineWidth = w + (mode === 'grow' ? lw * 2 : 0); c.stroke();
};
function ln(c, fn, w = INNER, col = LINE) { c.beginPath(); fn(c); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = LW * w; c.stroke(); }
function dot(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
function gloss(c, x, y, w = 0.05, h = 0.018, a = 0.8) { c.save(); c.translate(x, y); c.rotate(-0.5); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.fillStyle = `rgba(255,255,255,${a})`; c.fill(); c.restore(); }
function softDot(c, x, y, r, col, a) { const gr = c.createRadialGradient(x, y, 0, x, y, r); const [R, G, B] = hex(col); gr.addColorStop(0, `rgba(${R},${G},${B},${a})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
function text(c, s, x, y, size, col, weight = 900) { c.save(); c.font = `${weight} ${size}px Montserrat, Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); c.restore(); }
/** «Значок» з власним контуром (ґудзик, медаль, бейдж) */
function badge(R, fn, col, o = {}) { part(R, P(fn), col, { lw: o.lw ?? 0.6, k: 0.4, tex: o.tex }); }

// ---------------------------------------------------------------- вирази
// eyes: dot | small | happy | half | shut | big | saucer | spiral; brows: [кут (+ = злість), підйом] або [[ліва],[права]]
export const EX = {
  calm: { eyes: 'dot', brows: [0, 0], mouth: 'line', blush: 0.35 },
  smile: { eyes: 'dot', brows: [-0.2, 0.02], mouth: 'smile', blush: 0.45 },
  laugh: { eyes: 'happy', brows: [-0.35, 0.05], mouth: 'open', blush: 0.6 },
  angry: { eyes: 'small', brows: [1, -0.01], mouth: 'frown', blush: 0, skinMix: ['#e0604a', 0.14] },
  scared: { eyes: 'small', brows: [-1, 0.05], mouth: 'wavy', blush: 0, sweat: true },
  surprise: { eyes: 'big', brows: [-0.3, 0.08], mouth: 'O', blush: 0.3 },
  sly: { eyes: 'half', brows: [[0.6, 0], [-0.6, 0.07]], mouth: 'smirk', blush: 0.3 },
  tired: { eyes: 'half', brows: [-0.7, -0.02], mouth: 'line', blush: 0, bags: true },
  saucer: { eyes: 'saucer', brows: [-0.4, 0.12], mouth: 'O', blush: 0, shock: true },
  dizzy: { eyes: 'spiral', brows: [-0.4, 0.04], mouth: 'wavy', blush: 0.2 },
  rage: { eyes: 'small', brows: [1.4, -0.01], mouth: 'grit', blush: 0, skin: '#e2654f', steam: true },
  pale: { eyes: 'dot', brows: [-0.8, 0.04], mouth: 'wavy', blush: 0, skin: '#d4dccb', sweat: true },
  // [Р7] вирази для гри
  boo: { eyes: 'small', brows: [1.1, -0.01], mouth: 'boo', blush: 0 },
  confused: { eyes: 'dot', brows: [[0.5, 0], [-0.6, 0.07]], mouth: 'wavy', blush: 0.2 },
  sad: { eyes: 'half', brows: [-1.0, 0.0], mouth: 'frown', blush: 0 },
  hopeful: { eyes: 'big', brows: [-0.5, 0.08], mouth: 'smile', blush: 0.4 },
  proud: { eyes: 'happy', brows: [-0.2, 0.05], mouth: 'smile', blush: 0.5 },
  sigh: { eyes: 'shut', brows: [-0.8, 0.02], mouth: 'O', blush: 0 },
  wink: { eyes: ['happy', 'dot'], brows: [[-0.3, 0.05], [0.1, 0.0]], mouth: 'smirk', blush: 0.5 },
  squint: { eyes: 'shut', brows: [0.6, 0.0], mouth: 'line', blush: 0 },
  realize: { eyes: 'big', brows: [-0.3, 0.1], mouth: 'O', blush: 0.3 },
  talk: { eyes: 'dot', brows: [-0.2, 0.03], mouth: 'open', blush: 0.45 },
};
const EYX = 0.19, EYY = -2.09;
const eyeType = (e, s) => (Array.isArray(e.eyes) ? e.eyes[s < 0 ? 0 : 1] : e.eyes);

function eye(R, x, y, t, look = [0, 0]) {
  const g = R.g, lx = R.lx;
  if (t !== 'happy' && t !== 'shut' && t !== 'spiral') { x += look[0]; y += look[1]; }
  const hl = (r) => dot(g, x + lx * r * 0.9, y - r * 1.6, r, '#ffffff');
  const el = (rx, ry, col = LINE) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = col; g.fill(); };
  if (t === 'dot') { el(0.046, 0.064); hl(0.016); }
  else if (t === 'small') { el(0.034, 0.046); hl(0.012); }
  else if (t === 'happy') ln(g, (c) => { c.moveTo(x - 0.055, y + 0.012); c.quadraticCurveTo(x, y - 0.065, x + 0.055, y + 0.012); }, 1.0);
  else if (t === 'shut') ln(g, (c) => { c.moveTo(x - 0.05, y); c.quadraticCurveTo(x, y + 0.045, x + 0.05, y); }, 1.0);
  else if (t === 'half') {
    g.save(); g.beginPath(); g.rect(x - 0.1, y - 0.006, 0.2, 0.2); g.clip(); el(0.046, 0.064); g.restore();
    dot(g, x + lx * 0.012, y + 0.012, 0.011, '#ffffff');
    ln(g, (c) => { c.moveTo(x - 0.068, y - 0.01); c.quadraticCurveTo(x, y - 0.03, x + 0.068, y - 0.004); }, 1.0);
  } else if (t === 'big' || t === 'saucer') {
    const r = t === 'big' ? 0.075 : 0.115;
    g.beginPath(); g.ellipse(x, y, r, r * (t === 'big' ? 1.15 : 1), 0, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = LINE; g.lineWidth = LW * 0.75; g.stroke();
    g.save(); g.translate(look[0] * 0.8, look[1] * 0.8); el(t === 'big' ? 0.035 : 0.028, t === 'big' ? 0.046 : 0.03); hl(0.011); g.restore();
  } else if (t === 'spiral') {
    ln(g, (c) => { for (let a = 0; a < 14; a += 0.25) { const r = 0.006 * a; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; a ? c.lineTo(px, py) : c.moveTo(px, py); } }, 0.6);
  }
}
function brow(R, s, b, col) {
  const [a, up] = b, by = -2.25 - up, xi = s * 0.1, xo = s * 0.28;
  R.g.beginPath(); R.g.moveTo(xi, by + a * 0.05); R.g.quadraticCurveTo(s * 0.19, by - 0.04, xo, by - a * 0.035 + 0.012);
  R.g.strokeStyle = col; R.g.lineWidth = LW * 1.3; R.g.lineCap = 'round'; R.g.stroke();
}
function mouth(R, m) {
  const g = R.g, dark = '#6a2a24';
  if (m === 'line') ln(g, (c) => { c.moveTo(-0.055, -1.895); c.quadraticCurveTo(0, -1.884, 0.055, -1.895); }, 0.9);
  else if (m === 'smile') ln(g, (c) => { c.moveTo(-0.085, -1.918); c.quadraticCurveTo(0, -1.845, 0.085, -1.918); }, 0.9);
  else if (m === 'frown') ln(g, (c) => { c.moveTo(-0.07, -1.868); c.quadraticCurveTo(0, -1.93, 0.07, -1.868); }, 0.9);
  else if (m === 'smirk') ln(g, (c) => { c.moveTo(-0.07, -1.9); c.quadraticCurveTo(0.02, -1.888, 0.09, -1.94); }, 0.9);
  else if (m === 'wavy') ln(g, (c) => { c.moveTo(-0.08, -1.89); for (let k = 0; k < 4; k++) c.quadraticCurveTo(-0.06 + k * 0.04, k % 2 ? -1.875 : -1.905, -0.04 + k * 0.04, -1.89); }, 0.8);
  else if (m === 'boo') { g.beginPath(); g.ellipse(0, -1.87, 0.08, 0.1, 0, 0, 7); g.fillStyle = dark; g.fill(); g.strokeStyle = LINE; g.lineWidth = LW * 0.85; g.stroke(); g.save(); g.beginPath(); g.ellipse(0, -1.87, 0.08, 0.1, 0, 0, 7); g.clip(); g.beginPath(); g.ellipse(0, -1.79, 0.055, 0.04, 0, 0, 7); g.fillStyle = '#e57a70'; g.fill(); g.restore(); }
  else if (m === 'O') { g.beginPath(); g.ellipse(0, -1.875, 0.042, 0.056, 0, 0, 7); g.fillStyle = dark; g.fill(); g.strokeStyle = LINE; g.lineWidth = LW * 0.8; g.stroke(); }
  else if (m === 'open') {
    const pth = () => { g.beginPath(); g.moveTo(-0.105, -1.93); g.lineTo(0.105, -1.93); g.quadraticCurveTo(0.1, -1.79, 0, -1.79); g.quadraticCurveTo(-0.1, -1.79, -0.105, -1.93); g.closePath(); };
    g.save(); pth(); g.fillStyle = dark; g.fill(); g.clip();
    g.beginPath(); g.ellipse(0, -1.79, 0.075, 0.05, 0, 0, 7); g.fillStyle = '#e57a70'; g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(-0.1, -1.935, 0.2, 0.03); g.restore();
    pth(); g.strokeStyle = LINE; g.lineWidth = LW * 0.8; g.stroke();
  } else if (m === 'grit') {
    g.beginPath(); g.roundRect(-0.1, -1.94, 0.2, 0.075, 0.03); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = LINE; g.lineWidth = LW * 0.75; g.stroke();
    ln(g, (c) => { c.moveTo(-0.1, -1.902); c.lineTo(0.1, -1.902); for (let k = -2; k <= 2; k++) { c.moveTo(k * 0.035, -1.94); c.lineTo(k * 0.035, -1.865); } }, 0.45);
  }
}
function extras(R, e) {
  const g = R.g;
  if (e.sweat) { const x = -R.lx * 0.44, y = -2.36; part(R, P((c) => { c.moveTo(x, y - 0.1); c.quadraticCurveTo(x + 0.06, y, x, y + 0.03); c.quadraticCurveTo(x - 0.06, y, x, y - 0.1); }), '#9fd3f0', { lw: 0.6, k: 0.3, tex: (c) => gloss(c, x - 0.01, y - 0.02, 0.02, 0.035) }); }
  if (e.bags) for (const s of [-1, 1]) ln(g, (c) => { c.moveTo(s * EYX - 0.045, EYY + 0.075); c.quadraticCurveTo(s * EYX, EYY + 0.1, s * EYX + 0.045, EYY + 0.075); }, 0.45, '#9a6a5a');
  if (e.shock) for (const s of [-1, 1]) ln(g, (c) => { for (let k = -1; k <= 1; k++) { const a = (s > 0 ? 0 : Math.PI) + k * 0.4; c.moveTo(Math.cos(a) * 0.68, -2.25 + Math.sin(a) * 0.68); c.lineTo(Math.cos(a) * 0.82, -2.25 + Math.sin(a) * 0.82); } }, 0.8);
  if (e.steam) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) part(R, P((c) => c.arc(s * (0.62 + k * 0.09), -2.55 - k * 0.1, 0.06 + k * 0.015, 0, 7)), '#f2f2f2', { lw: 0.55, k: 0.4 });
}

// ---------------------------------------------------------------- голова
function headPath(c) {
  const a = 0.54, b = 0.5, n = 2.5, cy = -2.18;
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
    let x = a * Math.sign(co) * Math.abs(co) ** (2 / n); const y = b * Math.sign(si) * Math.abs(si) ** (2 / n);
    if (si > 0) x *= 1 - 0.1 * si;
    i ? c.lineTo(x, cy + y) : c.moveTo(x, cy + y);
  }
  c.closePath();
}
function head(R, d, e) {
  if (R.tilt && !R._inTilt) { R._inTilt = true; R.with(new DOMMatrix().translate(0, -1.72).rotate(R.tilt).translate(0, 1.72), () => head(R, d, e)); R._inTilt = false; return; }
  let skin = e.skin || d.skin; if (e.skinMix) skin = mixc(skin, ...e.skinMix);
  d.hairBack?.(R);
  for (const s of [-1, 1]) part(R, P((c) => c.ellipse(s * 0.555, -2.07, 0.085, 0.115, 0, 0, 7)), skin, { k: 0.5, tex: (c) => ln(c, (cc) => cc.arc(s * 0.565, -2.07, 0.045, s > 0 ? -1.2 : Math.PI - 1.2 + 0.0, s > 0 ? 1.2 : Math.PI + 1.2), 0.5) });
  part(R, P(headPath), skin, {
    tex: (c) => {
      if (d.hatShadow != null) { c.filter = `blur(${R.soft * 2}px)`; c.beginPath(); c.ellipse(R.lx * -0.06, d.hatShadow, 0.62, 0.09, 0, 0, 7); c.fillStyle = dk(skin, 0.8); c.fill(); c.filter = 'none'; }
      const bl = (e.blush ?? 0.35) * (d.blushK ?? 1);
      if (bl > 0) for (const s of [-1, 1]) softDot(c, s * 0.31, -1.97, 0.1, d.blushCol || '#f0857c', bl);
      if (d.freckles) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) dot(c, s * (0.26 + (k % 2) * 0.05), -1.99 + Math.floor(k / 2) * 0.035 + (k % 2) * 0.012, 0.009, dk(skin, 0.7));
      if (d.stubble) { for (let k = 0; k < 26; k++) dot(c, -0.25 + (k % 9) * 0.0625, -1.8 + Math.floor(k / 9) * 0.035 - Math.abs((k % 9) - 4) * 0.006, 0.008, d.stubble); }
      ln(c, (cc) => { cc.moveTo(0.012, -2.035); cc.quadraticCurveTo(0.05, -1.995, 0.004, -1.978); }, 0.75);
    },
  });
  if (d.age) for (const s of [-1, 1]) ln(R.g, (c) => { c.moveTo(s * 0.27, -2.11); c.lineTo(s * 0.31, -2.125); c.moveTo(s * 0.27, -2.08); c.lineTo(s * 0.31, -2.075); }, 0.4);
  for (const s of [-1, 1]) eye(R, s * EYX, EYY, R.blink && !['happy', 'shut'].includes(eyeType(e, s)) ? 'shut' : eyeType(e, s), R.look);
  for (const s of [-1, 1]) brow(R, s, Array.isArray(e.brows[0]) ? e.brows[s < 0 ? 0 : 1] : e.brows, d.brow || LINE);
  mouth(R, e.mouth);
  d.mustache?.(R);
  if (R.noHat && d.hairCol) hairShort(d.hairCol, R); else d.hairFront?.(R);
  if (!R.noHat) d.hat?.(R);
  extras(R, e);
}

// ---------------------------------------------------------------- тіло
export const ARM = {
  down: [[0.36, -1.66], [0.47, -1.36], [0.49, -1.06]],
  hold: [[0.36, -1.66], [0.53, -1.38], [0.4, -1.2]],
  hip: [[0.36, -1.66], [0.66, -1.36], [0.43, -1.08]],
  up: [[0.36, -1.66], [0.62, -1.84], [0.64, -2.12]],
  out: [[0.36, -1.66], [0.57, -1.46], [0.76, -1.42]],
  look: [[0.36, -1.66], [0.56, -1.72], [0.17, -1.98]],
  clap: [[0.36, -1.66], [0.5, -1.4], [0.09, -1.42]],      // долоні разом перед грудьми
  open: [[0.36, -1.66], [0.55, -1.5], [0.62, -1.55]],      // долоня вгору: «чому?»
  dance: [[0.36, -1.66], [0.7, -1.85], [0.56, -2.18]],
  read: [[0.36, -1.66], [0.6, -1.4], [0.46, -1.32]],          // обидві кисті тримають газету перед грудьми
  knock: [[0.36, -1.66], [0.66, -1.7], [0.6, -2.08]],     // стукає у вікно/двері на рівні обличчя
  give: [[0.36, -1.66], [0.56, -1.5], [0.66, -1.62]],      // передає / приймає предмет перед собою
  wave: [[0.36, -1.66], [0.62, -1.72], [0.62, -2.02]],   // обидві кисті біля очей (бінокль, долоні)
  salute: [[0.36, -1.66], [0.74, -2.02], [0.62, -2.5]],  // кисть біля краю убору (віддає честь, поправляє капелюх), обличчя відкрите
};
function torsoPath(c, d) {
  const t = -1.76, b = d.bottom ?? -0.82, wt = 0.37, wb = d.flare ?? 0.41, r = 0.14;
  c.moveTo(-wt + r * 0.6, t); c.lineTo(wt - r * 0.6, t); c.quadraticCurveTo(wt + 0.05, t, wt + 0.03, t + r);
  c.lineTo(wb, b - 0.06); c.quadraticCurveTo(wb, b, wb - 0.06, b); c.lineTo(-wb + 0.06, b); c.quadraticCurveTo(-wb, b, -wb, b - 0.06);
  c.lineTo(-wt - 0.03, t + r); c.quadraticCurveTo(-wt - 0.05, t, -wt + r * 0.6, t); c.closePath();
}
function hand(R, x, y, s, type, skin, pose) {
  if (type === 'fist') {
    part(R, P((c) => c.ellipse(x - s * 0.035, y - 0.07, 0.05, 0.032, -s * 0.3, 0, 7)), skin, { k: 0.4 });
    part(R, P((c) => c.roundRect(x - 0.088, y - 0.075, 0.176, 0.155, 0.07)), skin, { k: 0.5, lw: 0.85, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 3; k++) { cc.moveTo(x + s * 0.005, y - 0.025 + k * 0.035); cc.lineTo(x + s * 0.07, y - 0.025 + k * 0.035); } }, 0.5) });
  } else {
    // відкрита «рукавичка»: 4 пальці горбиками по краю, великий палець збоку до тіла
    const up = pose === 'up' ? -1 : 1;
    part(R, P((c) => c.ellipse(x - s * 0.078, y - up * 0.0, 0.032, 0.058, s * 0.55 * up, 0, 7)), skin, { k: 0.4, lw: 0.85 });
    const pth = (c) => {
      c.moveTo(x - 0.075, y - up * 0.07);
      c.quadraticCurveTo(x - 0.085, y + up * 0.03, x - 0.07, y + up * 0.075);
      for (let k = 0; k < 4; k++) { const fx = x - 0.056 + k * 0.037; c.arc(fx, y + up * 0.078, 0.019, up > 0 ? Math.PI : 0, up > 0 ? 0 : Math.PI, up < 0); }
      c.quadraticCurveTo(x + 0.085, y + up * 0.03, x + 0.075, y - up * 0.07);
      c.quadraticCurveTo(x, y - up * 0.1, x - 0.075, y - up * 0.07); c.closePath();
    };
    part(R, P(pth), skin, { k: 0.5, lw: 0.85, tex: (c) => ln(c, (cc) => { for (let k = 1; k < 4; k++) { const fx = x - 0.0745 + k * 0.037; cc.moveTo(fx, y + up * 0.075); cc.lineTo(fx, y + up * 0.035); } }, 0.5) });
  }
}
function person(R, d, e, o) {
  const skin = e.skin || d.skin;
  d.back?.(R);
  // ноги: stand | walk1 | walk2 (§2.6: дві пози ніг, що перемикаються)
  const LEG = { stand: [[0.17, -0.17], [0.17, -0.17]], walk1: [[0.11, -0.29], [0.21, -0.17]], walk2: [[0.21, -0.17], [0.11, -0.29]], sit: [[0.24, -0.17], [0.24, -0.17]] }[o.sit != null ? 'sit' : (o.leg || 'stand')];
  // [Р7] сидячи: стегна на висоті сидіння o.sit (у H від підлоги), коліна розведені, ступні на підлозі (або звисають)
  // низ тулуба лягає на сидіння: (bottom + dy) = −sit
  const dy = o.sit != null ? -o.sit - (d.bottom ?? -0.82) : 0;
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const [axs, ay] = LEG[i];
    const ax = s * axs, hip = [s * 0.15, -0.95 + dy], knee = o.sit != null ? [s * 0.21, -o.sit + 0.1] : [(hip[0] + ax) / 2 + s * 0.01, (hip[1] + ay) / 2];
    part(R, T([hip, knee, [ax, ay]], 0.27), d.legs, { tex: d.legTex && ((c) => d.legTex(c, s)) });
    if (d.boots) part(R, T([[ax, d.boots.top], [ax, ay]], 0.3), d.boots.c, { tex: (c) => gloss(c, ax + R.lx * 0.06, d.boots.top + 0.08, 0.025, 0.12, 0.5) });
    part(R, P((c) => c.ellipse(ax + s * 0.03, ay + 0.08, 0.16, 0.09, s * 0.12, 0, 7)), d.shoe, { tex: (c) => { ln(c, (cc) => { cc.moveTo(ax - s * 0.14, ay + 0.125); cc.lineTo(ax + s * 0.2, ay + 0.135); }, 0.8); gloss(c, ax + s * 0.07 + R.lx * 0.04, ay + 0.02, 0.06, 0.02, 0.6); } });
    // [Р7] сидячи: коліно, що виступає до глядача (стегно в ракурсі) — читається як «сидить»
    if (o.sit != null) (o._knees ||= []).push(() => part(R, P((c) => c.ellipse(s * 0.2, -o.sit + 0.06 - dy, 0.17, 0.13, 0, 0, 7)), d.knee || d.legs, { k: 0.6, tex: (c) => { softDot(c, s * 0.2 + R.lx * -0.04, -o.sit + 0.02 - dy, 0.09, '#ffffff', 0.18); if (d.kneeHem) { c.fillStyle = d.kneeHem; c.fillRect(s * 0.2 - 0.2, -o.sit - 0.08 - dy, 0.4, 0.09); ln(c, (cc) => { cc.moveTo(s * 0.2 - 0.2, -o.sit + 0.01 - dy); cc.lineTo(s * 0.2 + 0.2, -o.sit + 0.01 - dy); }, 0.5); } } }));
  }
  R.with(new DOMMatrix().translate(0, dy), () => upper(R, d, e, o, skin));
}
function upper(R, d, e, o, skin) {
  if (o.sit == null) d.hips?.(R);   // сидячи шорти/поділ видно на колінах (kneeHem)
  part(R, P((c) => torsoPath(c, d)), d.top, { tex: d.topTex });
  d.topDetail?.(R);
  (o._knees || []).forEach((f) => f());   // [Р7] коліна сидячого — поверх одягу (стегна в ракурсі до глядача)
  head(R, d, e);
  const poses = { l: o.l || d.arms.l, r: o.r || d.arms.r };
  for (const [side, s] of [['l', -1], ['r', 1]]) {
    const pts = ARM[poses[side]].map(([x, y]) => [s * x, y]);
    const sleeve = d.sleeve || d.top;
    if (d.rolled) {
      const m = [(pts[0][0] + pts[1][0] * 2) / 3, (pts[0][1] + pts[1][1] * 2) / 3];
      part(R, T([pts[1], pts[2]], 0.16), skin, { k: 0.5 });
      part(R, T([pts[0], m], 0.22), sleeve, { tex: d.sleeveTex });
      part(R, T([[m[0] - (pts[1][0] - pts[0][0]) * 0.18, m[1] - (pts[1][1] - pts[0][1]) * 0.18], m], 0.25), lt(sleeve, 0.12), { k: 0.4 });
    } else {
      part(R, T(pts, 0.21), sleeve, { tex: d.sleeveTex });
    }
    d.armDetail?.(R, s, pts);
    const prop = d.props?.[side];
    prop?.(R, pts[2], s);
    hand(R, pts[2][0], pts[2][1], s, prop || poses[side] === 'hold' || poses[side] === 'hip' ? 'fist' : 'open', skin, poses[side]);
  }
}

// ---------------------------------------------------------------- волосся й убори
function hairShort(col, R) {
  part(R, P((c) => {
    c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.1);
    [[0.5, -2.3], [0.38, -2.4], [0.3, -2.32], [0.14, -2.45], [0.0, -2.36], [-0.16, -2.46], [-0.3, -2.34], [-0.45, -2.38], [-0.52, -2.22]].forEach((p) => c.lineTo(...p));
    c.closePath();
  }), col, { tex: (c) => { ln(c, (cc) => { cc.moveTo(-0.2, -2.7); cc.quadraticCurveTo(-0.1, -2.55, -0.16, -2.46); cc.moveTo(0.18, -2.7); cc.quadraticCurveTo(0.2, -2.55, 0.14, -2.45); cc.moveTo(0.42, -2.6); cc.quadraticCurveTo(0.45, -2.45, 0.38, -2.4); }, 0.5); gloss(c, -0.18 * -R.lx, -2.66, 0.14, 0.04, 0.35); } });
}
function sideburns(R, col) { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.43, -2.46); c.lineTo(s * 0.535, -2.46); c.quadraticCurveTo(s * 0.545, -2.32, s * 0.5, -2.21); c.quadraticCurveTo(s * 0.45, -2.3, s * 0.43, -2.46); c.closePath(); }), col, { k: 0.5, lw: 0.8 }); }

// ---------------------------------------------------------------- герої «Армії проти ему»
const OLIVE = '#77803f', KHAKI = '#9a8358';
export const PEOPLE = {
  // Майор: оливковий френч, кашкет з червоним околишем і кокардою, вуса щіточкою, бейдж «МАЙОР», медалі; бінокль
  major: {
    skin: SKIN.light, brow: '#3f2a1c', hairCol: '#4a3324', legs: '#6a7238', shoe: '#4a2c18', boots: { top: -0.55, c: '#5a3520' },
    top: OLIVE, bottom: -0.8, arms: { l: 'hip', r: 'hold' }, hatShadow: -2.47,
    hairFront: (R) => sideburns(R, '#4a3324'),
    mustache: (R) => part(R, P((c) => c.roundRect(-0.095, -1.975, 0.19, 0.06, 0.025)), '#4a3324', { k: 0.4, lw: 0.8 }),
    hat: (R) => {
      part(R, P((c) => { c.moveTo(-0.47, -2.55); c.lineTo(-0.6, -2.84); c.quadraticCurveTo(0, -3.02, 0.6, -2.84); c.lineTo(0.47, -2.55); c.closePath(); }), OLIVE, { tex: (c) => ln(c, (cc) => { cc.moveTo(-0.55, -2.83); cc.quadraticCurveTo(0, -2.9, 0.55, -2.83); }, 0.5) });
      part(R, P((c) => c.roundRect(-0.48, -2.66, 0.96, 0.14, 0.03)), '#b3261e', { k: 0.5 });
      part(R, P((c) => { c.moveTo(-0.48, -2.53); c.quadraticCurveTo(0, -2.34, 0.48, -2.53); c.quadraticCurveTo(0, -2.46, -0.48, -2.53); }), '#2c2420', { k: 0.4, tex: (c) => gloss(c, R.lx * 0.18, -2.47, 0.16, 0.02, 0.7) });
      badge(R, (c) => c.arc(0, -2.62, 0.075, 0, 7), '#e0b23a', { tex: (c) => { ln(c, (cc) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; cc.moveTo(Math.cos(a) * 0.03, -2.62 + Math.sin(a) * 0.03); cc.lineTo(Math.cos(a) * 0.06, -2.62 + Math.sin(a) * 0.06); } }, 0.35, '#8a6418'); gloss(c, R.lx * 0.025, -2.645, 0.03, 0.014); } });
    },
    topTex: (c) => {
      ln(c, (cc) => { cc.moveTo(0.03, -1.7); cc.lineTo(0.03, -0.8); cc.moveTo(-0.38, -0.96); cc.lineTo(0.42, -0.96); }, 0.55);
      ln(c, (cc) => { for (const s of [-1, 1]) { cc.moveTo(s * 0.33, -1.15); cc.lineTo(s * 0.33, -0.98); cc.moveTo(s * 0.1, -1.6); cc.quadraticCurveTo(s * 0.25, -1.4, s * 0.37, -1.6); } }, 0.45);
    },
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.03, -1.76); c.lineTo(s * 0.2, -1.76); c.lineTo(s * 0.06, -1.6); c.closePath(); }), OLIVE, { k: 0.4 });
      for (const s of [-1, 1]) badge(R, (c) => c.roundRect(s * 0.14 - 0.035, -1.74, 0.07, 0.06, 0.015), '#b3261e');
      part(R, T([[0.3, -1.72], [-0.34, -0.97]], 0.065), '#6b3f1f', { k: 0.4 });
      part(R, P((c) => c.roundRect(-0.42, -1.01, 0.84, 0.1, 0.02)), '#6b3f1f', { k: 0.4 });
      badge(R, (c) => c.roundRect(-0.06, -1.03, 0.12, 0.14, 0.02), '#e0b23a', { tex: (c) => gloss(c, -0.02, -1.0, 0.04, 0.015) });
      for (const s of [-1, 1]) badge(R, (c) => c.roundRect(s * 0.22 - 0.1, -1.24, 0.2, 0.17, 0.03), OLIVE, { tex: (c) => ln(c, (cc) => { cc.moveTo(s * 0.22 - 0.1, -1.19); cc.lineTo(s * 0.22 + 0.1, -1.19); }, 0.45) });
      for (let k = 0; k < 4; k++) badge(R, (c) => c.arc(0.07, -1.62 + k * 0.17, 0.025, 0, 7), '#e0b23a', { lw: 0.45, tex: (c) => gloss(c, 0.065, -1.628 + k * 0.17, 0.015, 0.008) });
      [['#2f5fa0', 0.17], ['#e0b23a', 0.23], ['#b3261e', 0.29]].forEach(([col, x]) => badge(R, (c) => c.rect(x - 0.03, -1.56, 0.06, 0.05), col, { lw: 0.45 }));
      [0.2, 0.29].forEach((x) => { badge(R, (c) => c.arc(x, -1.44, 0.035, 0, 7), '#d9a02a', { lw: 0.45, tex: (c) => gloss(c, x - 0.01, -1.452, 0.02, 0.008) }); });
      badge(R, (c) => c.roundRect(-0.36, -1.62, 0.32, 0.12, 0.025), '#b3261e', { tex: (c) => text(c, 'МАЙОР', -0.2, -1.558, 0.07, '#fff6e0') });
    },
    props: {
      r: (R, [x, y], s) => {
        for (const dx of [-0.075, 0.075]) part(R, P((c) => c.roundRect(x + dx - 0.065, y - 0.2, 0.13, 0.26, 0.04)), '#2e2e2c', { k: 0.5, tex: (c) => { ln(c, (cc) => { cc.moveTo(x + dx - 0.065, y - 0.13); cc.lineTo(x + dx + 0.065, y - 0.13); }, 0.45); gloss(c, x + dx + R.lx * 0.03, y - 0.05, 0.03, 0.1, 0.4); } });
        for (const dx of [-0.075, 0.075]) badge(R, (c) => c.ellipse(x + dx, y - 0.2, 0.06, 0.025, 0, 0, 7), '#9fc3d6', { lw: 0.5, tex: (c) => gloss(c, x + dx - 0.02, y - 0.205, 0.03, 0.01) });
      },
    },
  },
  // Кулеметник: пісочна сорочка в смужку з закатаними рукавами, капелюх із загнутим крисом, нашивка «2», патронташ; диск кулемета
  gunner: {
    skin: SKIN.mid, brow: '#7a4f28', legs: KHAKI, shoe: '#3e2818', top: '#cdb07a', bottom: -0.8, rolled: true, freckles: true,
    arms: { l: 'down', r: 'hold' }, hatShadow: -2.5,
    legTex: (c, s) => { c.fillStyle = '#7d6a45'; c.fillRect(s * 0.17 - 0.2, -0.55, 0.4, 0.4); ln(c, (cc) => { for (let k = 0; k < 6; k++) { cc.moveTo(s * 0.17 - 0.16, -0.5 + k * 0.065); cc.lineTo(s * 0.17 + 0.16, -0.54 + k * 0.065); } }, 0.4); ln(c, (cc) => { cc.moveTo(s * 0.17 - 0.16, -0.55); cc.lineTo(s * 0.17 + 0.16, -0.55); }, 0.5); },
    sleeveTex: (c) => { c.strokeStyle = 'rgba(140,105,55,0.55)'; c.lineWidth = 0.012; for (let x = -1; x < 1; x += 0.055) { c.beginPath(); c.moveTo(x, -2); c.lineTo(x, -0.7); c.stroke(); } },
    topTex: (c) => {
      c.strokeStyle = 'rgba(140,105,55,0.55)'; c.lineWidth = 0.012; for (let x = -0.5; x < 0.5; x += 0.055) { c.beginPath(); c.moveTo(x, -1.8); c.lineTo(x, -0.8); c.stroke(); }
      c.beginPath(); c.moveTo(-0.12, -1.76); c.lineTo(0, -1.58); c.lineTo(0.12, -1.76); c.closePath(); c.fillStyle = '#e8dcc0'; c.fill();
      ln(c, (cc) => { cc.moveTo(-0.12, -1.76); cc.lineTo(0, -1.58); cc.lineTo(0.12, -1.76); cc.moveTo(0, -1.58); cc.lineTo(0, -0.8); }, 0.55);
      ln(c, (cc) => { for (const s of [-1, 1]) { cc.roundRect(s * 0.2 - 0.09, -1.55, 0.18, 0.16, 0.03); cc.moveTo(s * 0.2 - 0.09, -1.5); cc.lineTo(s * 0.2 + 0.09, -1.5); } }, 0.45);
    },
    hairFront: (R) => sideburns(R, '#a0703a'),
    hat: (R) => {
      part(R, P((c) => { c.moveTo(-0.36, -2.5); c.quadraticCurveTo(0.2, -2.42, 0.82, -2.5); c.quadraticCurveTo(0.84, -2.6, 0.5, -2.62); c.lineTo(-0.36, -2.62); c.closePath(); }), '#8a6a3f', { k: 0.5 });
      part(R, P((c) => { c.moveTo(-0.42, -2.56); c.bezierCurveTo(-0.44, -3.02, 0.44, -3.02, 0.42, -2.56); c.closePath(); }), '#8a6a3f', { tex: (c) => ln(c, (cc) => { cc.moveTo(-0.2, -2.92); cc.quadraticCurveTo(0, -2.84, 0.2, -2.92); }, 0.5) });
      part(R, P((c) => c.roundRect(-0.44, -2.7, 0.88, 0.12, 0.03)), '#c9b48a', { k: 0.5, tex: (c) => { c.fillStyle = '#6b5a3a'; for (let k = 0; k < 3; k++) c.fillRect(-0.45, -2.69 + k * 0.04, 0.9, 0.012); } });
      part(R, P((c) => { c.moveTo(-0.33, -2.52); c.lineTo(-0.5, -3.0); c.quadraticCurveTo(-0.62, -3.02, -0.66, -2.92); c.lineTo(-0.56, -2.5); c.closePath(); }), '#8a6a3f', { k: 0.6, shade: '#6e5230' });
      badge(R, (c) => { c.moveTo(-0.62, -2.8); c.arc(-0.55, -2.8, 0.07, Math.PI, 0); c.closePath(); }, '#e0b23a', { lw: 0.5, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 5; k++) { const a = Math.PI + (k + 0.5) * Math.PI / 5; cc.moveTo(-0.55, -2.8); cc.lineTo(-0.55 + Math.cos(a) * 0.065, -2.8 + Math.sin(a) * 0.065); } }, 0.3, '#8a6418') });
    },
    topDetail: (R) => {
      part(R, T([[-0.3, -1.72], [0.36, -0.86]], 0.11), '#6b4a2a', { k: 0.4, tex: (c) => { for (let k = 0; k < 6; k++) { const t = 0.12 + k * 0.14, x = -0.3 + 0.66 * t, y = -1.72 + 0.86 * t; c.save(); c.translate(x, y); c.rotate(-0.92); c.fillStyle = '#d9a83a'; c.fillRect(-0.02, -0.045, 0.04, 0.09); c.fillStyle = '#fff2c0'; c.fillRect(-0.012, -0.04, 0.01, 0.05); c.strokeStyle = LINE; c.lineWidth = LW * 0.35; c.strokeRect(-0.02, -0.045, 0.04, 0.09); c.restore(); } } });
      part(R, P((c) => c.roundRect(-0.42, -0.96, 0.84, 0.09, 0.02)), '#5a3a20', { k: 0.4 });
    },
    armDetail: (R, s, pts) => { if (s > 0) { const x = (pts[0][0] * 2 + pts[1][0]) / 3, y = (pts[0][1] * 2 + pts[1][1]) / 3; badge(R, (c) => c.arc(x, y, 0.055, 0, 7), '#b3261e', { lw: 0.5, tex: (c) => text(c, '2', x, y + 0.004, 0.075, '#fff6e0') }); } },
    props: {
      r: (R, [x, y]) => {
        badge(R, (c) => c.arc(x - 0.02, y - 0.05, 0.19, 0, 7), '#4a4a46', { lw: 0.9, tex: (c) => { ln(c, (cc) => { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; cc.moveTo(x - 0.02 + Math.cos(a) * 0.07, y - 0.05 + Math.sin(a) * 0.07); cc.lineTo(x - 0.02 + Math.cos(a) * 0.17, y - 0.05 + Math.sin(a) * 0.17); } }, 0.4); gloss(c, x - 0.02 + R.lx * 0.1, y - 0.15, 0.08, 0.02, 0.5); } });
        badge(R, (c) => c.arc(x - 0.02, y - 0.05, 0.055, 0, 7), '#8a8a84', { lw: 0.6, tex: (c) => gloss(c, x - 0.035, y - 0.065, 0.03, 0.012) });
      },
    },
  },
  // Фермер: червона клітчаста сорочка, солом'яний капелюх із синьою стрічкою, бейдж «ФЕРМЕР», сивина, щетина; сніп пшениці
  farmer: {
    skin: '#dea47c', brow: '#9a9389', legs: '#6b4a2e', shoe: '#4a3020', top: '#b8392b', bottom: -0.8, age: true, stubble: 'rgba(120,110,100,0.55)',
    arms: { l: 'up', r: 'out' }, hatShadow: -2.49,
    hairFront: (R) => sideburns(R, '#b9b2a6'),
    mustache: null,
    topTex: plaid, sleeveTex: plaid,
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, T([[s * 0.24, -1.74], [s * 0.26, -0.84]], 0.07), '#3f5f86', { k: 0.4 });
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.02, -1.77); c.lineTo(s * 0.18, -1.77); c.lineTo(s * 0.05, -1.62); c.closePath(); }), '#b8392b', { k: 0.4, tex: plaid });
      part(R, P((c) => c.roundRect(-0.42, -0.96, 0.84, 0.15, 0.02)), '#6b4a2e', { k: 0.4 });
      badge(R, (c) => c.roundRect(0.05, -1.56, 0.3, 0.11, 0.025), '#f2cf47', { tex: (c) => text(c, 'ФЕРМЕР', 0.2, -1.502, 0.055, LINE) });
    },
    hat: (R) => {
      const straw = '#e2c070';
      const weave = (c) => { c.strokeStyle = 'rgba(150,110,40,0.55)'; c.lineWidth = 0.01; for (let x = -1; x < 1; x += 0.05) { c.beginPath(); c.moveTo(x, -3); c.lineTo(x + 0.4, -2.3); c.moveTo(x, -3); c.lineTo(x - 0.4, -2.3); c.stroke(); } };
      part(R, P((c) => c.ellipse(0, -2.56, 0.84, 0.14, 0, 0, 7)), straw, { k: 0.5, tex: (c) => { weave(c); ln(c, (cc) => { for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; cc.moveTo(Math.cos(a) * 0.84, -2.56 + Math.sin(a) * 0.14); cc.lineTo(Math.cos(a) * 0.8, -2.56 + Math.sin(a) * 0.125); } }, 0.35); } });
      part(R, P((c) => { c.moveTo(-0.42, -2.58); c.bezierCurveTo(-0.44, -3.0, 0.44, -3.0, 0.42, -2.58); c.quadraticCurveTo(0, -2.53, -0.42, -2.58); }), straw, { tex: weave });
      part(R, P((c) => { c.moveTo(-0.43, -2.66); c.quadraticCurveTo(0, -2.62, 0.43, -2.66); c.lineTo(0.425, -2.58); c.quadraticCurveTo(0, -2.53, -0.425, -2.58); c.closePath(); }), '#2f5fa0', { k: 0.4 });
    },
    props: {
      r: (R, [x, y], s) => {
        const stalks = [-0.09, -0.05, -0.01, 0.03, 0.07, 0.1];
        part(R, (c, mode, lw, col) => { c.beginPath(); stalks.forEach((dx) => { c.moveTo(x + dx * 0.4, y + 0.3); c.lineTo(x + dx * 1.6, y - 0.42); }); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 0.025 + (mode === 'grow' ? lw * 1.2 : 0); c.stroke(); }, '#c9a14a', { k: 0.3 });
        stalks.forEach((dx, k) => badge(R, (c) => c.ellipse(x + dx * 1.7, y - 0.47 - (k % 2) * 0.03, 0.03, 0.08, dx * 1.2, 0, 7), '#e3b34a', { lw: 0.45, tex: (c) => ln(c, (cc) => { for (let j = 0; j < 4; j++) { cc.moveTo(x + dx * 1.7 - 0.025, y - 0.52 + j * 0.03); cc.lineTo(x + dx * 1.7 + 0.025, y - 0.505 + j * 0.03); } }, 0.3, '#a0762a') }));
        part(R, P((c) => c.roundRect(x - 0.08, y - 0.08, 0.16, 0.05, 0.02)), '#a0522d', { k: 0.3, lw: 0.6 });
      },
    },
  },
  // Кухар: білий двобортний кітель, високий ковпак зі складками, червона хустка, вуса-завитки, штани «гусяча лапка»; сковорідка
  chef: {
    skin: SKIN.light, brow: '#2e2018', hairCol: '#2e2018', legs: '#3a3a3a', shoe: '#1f1c1a', top: '#f4f1ea', bottom: -0.8,
    arms: { l: 'hip', r: 'out' }, hatShadow: -2.5,
    hairFront: (R) => sideburns(R, '#2e2018'),
    mustache: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(0, -1.975); c.quadraticCurveTo(s * 0.1, -2.0, s * 0.16, -1.95); c.quadraticCurveTo(s * 0.2, -1.92, s * 0.17, -1.9); c.quadraticCurveTo(s * 0.12, -1.94, 0, -1.925); c.closePath(); }), '#2e2018', { k: 0.4, lw: 0.8 }); },
    legTex: (c) => { c.fillStyle = 'rgba(240,236,228,0.55)'; for (let y = -1; y < 0; y += 0.06) for (let x = -0.5; x < 0.5; x += 0.06) if ((Math.round(x / 0.06) + Math.round(y / 0.06)) % 2 === 0) c.fillRect(x, y, 0.03, 0.03); },
    topTex: (c) => {
      ln(c, (cc) => { cc.moveTo(0.16, -1.72); cc.lineTo(0.16, -0.8); cc.moveTo(-0.38, -1.05); cc.quadraticCurveTo(0, -1.0, 0.42, -1.05); }, 0.5);
      for (const x of [-0.06, 0.24]) for (let k = 0; k < 4; k++) { dot(c, x, -1.58 + k * 0.15, 0.028, '#d9d2c4'); c.beginPath(); c.arc(x, -1.58 + k * 0.15, 0.028, 0, 7); c.strokeStyle = LINE; c.lineWidth = LW * 0.4; c.stroke(); }
    },
    topDetail: (R) => {
      part(R, P((c) => { c.moveTo(-0.22, -1.78); c.lineTo(0.22, -1.78); c.lineTo(0.0, -1.58); c.closePath(); }), '#c8322a', { k: 0.4, lw: 0.8 });
      badge(R, (c) => c.arc(0.02, -1.72, 0.045, 0, 7), '#c8322a');
      part(R, P((c) => c.roundRect(-0.33, -1.5, 0.22, 0.1, 0.02)), '#f4f1ea', { k: 0.3, lw: 0.6, tex: (c) => text(c, 'ШЕФ', -0.22, -1.448, 0.06, '#c8322a') });
    },
    hat: (R) => {
      const W = '#f7f5ef';
      part(R, P((c) => { c.moveTo(-0.44, -2.55); c.bezierCurveTo(-0.75, -2.9, -0.62, -3.38, -0.34, -3.34); c.bezierCurveTo(-0.2, -3.6, 0.2, -3.6, 0.32, -3.36); c.bezierCurveTo(0.62, -3.4, 0.76, -2.9, 0.44, -2.55); c.closePath(); }), W,
        { dk: 0.86, tex: (c) => ln(c, (cc) => { for (const x of [-0.24, 0.0, 0.24]) { cc.moveTo(x, -2.7); cc.quadraticCurveTo(x * 1.25, -3.05, x * 1.1, -3.33); } }, 0.5) });
      part(R, P((c) => c.roundRect(-0.46, -2.72, 0.92, 0.2, 0.05)), W, { dk: 0.86, k: 0.5, tex: (c) => ln(c, (cc) => { for (let x = -0.4; x < 0.45; x += 0.1) { cc.moveTo(x, -2.7); cc.lineTo(x, -2.54); } }, 0.4) });
    },
    props: {
      r: (R, [x, y], s) => {
        part(R, T([[x, y - 0.01], [x + s * 0.28, y - 0.03]], 0.05), '#3a2a1e', { k: 0.3 });
        badge(R, (c) => c.ellipse(x + s * 0.52, y - 0.05, 0.27, 0.09, 0, 0, 7), '#2b2b2b', { lw: 0.9, tex: (c) => { c.beginPath(); c.ellipse(x + s * 0.52, y - 0.065, 0.22, 0.06, 0, 0, 7); c.fillStyle = '#4a4a48'; c.fill(); gloss(c, x + s * 0.52 + R.lx * 0.12, y - 0.1, 0.1, 0.018, 0.5); } });
      },
    },
  },
  // Листоноша: синій кітель із жовтим кантом і ґудзиками, кашкет з емблемою-конвертом, гулька, шкіряна сумка через плече; лист у руці
  postwoman: {
    skin: SKIN.tan, brow: '#1e1610', hairCol: '#1e1610', legs: '#2a3550', shoe: '#5a3520', top: '#2f5f9a', bottom: -0.78, blushCol: '#c0605a', blushK: 1.2,
    arms: { l: 'down', r: 'out' }, hatShadow: -2.49,
    hairBack: (R) => { part(R, P((c) => c.arc(-0.48, -2.5, 0.17, 0, 7)), '#1e1610', { k: 0.5, tex: (c) => gloss(c, -0.52, -2.58, 0.1, 0.03, 0.35) }); part(R, P((c) => { c.moveTo(-0.58, -2.6); c.quadraticCurveTo(-0.66, -2.2, -0.56, -1.98); c.lineTo(0.56, -1.98); c.quadraticCurveTo(0.66, -2.2, 0.58, -2.6); c.closePath(); }), '#1e1610', { k: 0.5 }); },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.56, -2.15); c.quadraticCurveTo(-0.6, -2.62, -0.1, -2.62); c.quadraticCurveTo(-0.3, -2.45, -0.5, -2.12); c.closePath(); c.moveTo(0.56, -2.15); c.quadraticCurveTo(0.6, -2.62, 0.05, -2.62); c.quadraticCurveTo(0.32, -2.42, 0.5, -2.12); c.closePath(); }), '#1e1610', { k: 0.5 }),
    hat: (R) => {
      const B = '#2f5f9a';
      part(R, P((c) => { c.moveTo(-0.45, -2.56); c.lineTo(-0.5, -2.86); c.quadraticCurveTo(0, -2.96, 0.5, -2.86); c.lineTo(0.45, -2.56); c.closePath(); }), B, { tex: (c) => { c.fillStyle = '#f2c230'; c.fillRect(-0.6, -2.66, 1.2, 0.03); } });
      part(R, P((c) => { c.moveTo(-0.46, -2.55); c.quadraticCurveTo(0, -2.36, 0.46, -2.55); c.quadraticCurveTo(0, -2.47, -0.46, -2.55); }), '#1f2c40', { k: 0.4, tex: (c) => gloss(c, R.lx * 0.18, -2.48, 0.16, 0.02, 0.6) });
      badge(R, (c) => c.roundRect(-0.08, -2.82, 0.16, 0.11, 0.015), '#f2c230', { tex: (c) => ln(c, (cc) => { cc.moveTo(-0.08, -2.82); cc.lineTo(0, -2.76); cc.lineTo(0.08, -2.82); }, 0.4) });
    },
    topTex: (c) => {
      c.fillStyle = '#f2c230'; c.fillRect(-0.02, -1.62, 0.04, 0.82);
      ln(c, (cc) => { cc.moveTo(-0.02, -1.62); cc.lineTo(-0.02, -0.8); cc.moveTo(0.02, -1.62); cc.lineTo(0.02, -0.8); }, 0.4);
      for (let k = 0; k < 4; k++) dot(c, 0.08, -1.52 + k * 0.16, 0.026, '#e0b23a');
    },
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.02, -1.77); c.lineTo(s * 0.2, -1.77); c.lineTo(s * 0.05, -1.6); c.closePath(); }), '#f2c230', { k: 0.4, lw: 0.7 });
      part(R, T([[0.3, -1.74], [-0.32, -1.06]], 0.06), '#7a4a26', { k: 0.4 });
      part(R, P((c) => c.roundRect(-0.6, -1.2, 0.36, 0.3, 0.05)), '#8a5530', { tex: (c) => { ln(c, (cc) => { cc.moveTo(-0.6, -1.1); cc.quadraticCurveTo(-0.42, -1.04, -0.24, -1.1); }, 0.5); c.fillStyle = '#f4efe0'; c.fillRect(-0.55, -1.24, 0.2, 0.08); gloss(c, -0.5, -1.15, 0.06, 0.02, 0.5); } });
      badge(R, (c) => c.arc(-0.42, -1.08, 0.025, 0, 7), '#e0b23a', { lw: 0.45 });
      badge(R, (c) => c.roundRect(0.1, -1.6, 0.27, 0.1, 0.02), '#f2c230', { tex: (c) => text(c, 'ПОШТА', 0.235, -1.548, 0.058, LINE) });
    },
    props: {
      r: (R, [x, y], s) => part(R, P((c) => c.roundRect(x + s * 0.02 - 0.02, y - 0.2, 0.26, 0.18, 0.015)), '#f7f2e4', { k: 0.4, lw: 0.8, tex: (c) => { ln(c, (cc) => { cc.moveTo(x + s * 0.02 - 0.02, y - 0.2); cc.lineTo(x + s * 0.02 + 0.11, y - 0.11); cc.lineTo(x + s * 0.02 + 0.24, y - 0.2); }, 0.45); c.fillStyle = '#c8322a'; c.fillRect(x + s * 0.02 + 0.16, y - 0.18, 0.05, 0.05); } }),
    },
  },
  // Пожежник: червоний шолом із золотим гербом і довгим заднім крисом, пісочна бойовка зі світловідбивними смугами; брандспойт
  firefighter: {
    skin: SKIN.mid, brow: '#5a3a24', hairCol: '#5a3a24', legs: '#c99a3a', shoe: '#1f1c1a', boots: { top: -0.5, c: '#1f1c1a' }, top: '#d6a33a', bottom: -0.78,
    arms: { l: 'down', r: 'out' }, hatShadow: -2.48,
    hairFront: (R) => sideburns(R, '#5a3a24'),
    legTex: (c, s) => { c.fillStyle = '#e8e4d8'; c.fillRect(s * 0.17 - 0.2, -0.66, 0.4, 0.05); c.fillStyle = '#f2d23a'; c.fillRect(s * 0.17 - 0.2, -0.645, 0.4, 0.02); },
    sleeveTex: (c) => { c.fillStyle = '#e8e4d8'; c.fillRect(-1, -1.34, 2, 0.05); c.fillStyle = '#f2d23a'; c.fillRect(-1, -1.325, 2, 0.02); },
    topTex: (c) => {
      for (const y of [-1.4, -1.0]) { c.fillStyle = '#e8e4d8'; c.fillRect(-0.5, y, 1, 0.06); c.fillStyle = '#f2d23a'; c.fillRect(-0.5, y + 0.02, 1, 0.02); }
      ln(c, (cc) => { cc.moveTo(0, -1.72); cc.lineTo(0, -0.8); for (let k = 0; k < 4; k++) { cc.moveTo(-0.05, -1.62 + k * 0.17); cc.lineTo(0.05, -1.62 + k * 0.17); } }, 0.5);
    },
    topDetail: (R) => { part(R, P((c) => c.roundRect(-0.42, -0.9, 0.84, 0.08, 0.02)), '#2a2420', { k: 0.4, lw: 0.7 }); badge(R, (c) => c.roundRect(-0.06, -0.915, 0.12, 0.11, 0.02), '#c0c4c8', { tex: (c) => gloss(c, -0.02, -0.89, 0.04, 0.015) }); },
    hat: (R) => {
      const red = '#cf2a22';
      part(R, P((c) => { c.moveTo(-0.62, -2.5); c.quadraticCurveTo(0, -2.36, 0.62, -2.5); c.quadraticCurveTo(0.72, -2.56, 0.6, -2.6); c.lineTo(-0.6, -2.6); c.quadraticCurveTo(-0.72, -2.56, -0.62, -2.5); c.closePath(); }), red, { k: 0.5 });
      part(R, P((c) => { c.moveTo(-0.47, -2.56); c.bezierCurveTo(-0.5, -3.08, 0.5, -3.08, 0.47, -2.56); c.closePath(); }), red, { tex: (c) => { ln(c, (cc) => { cc.moveTo(0, -2.97); cc.lineTo(0, -2.6); cc.moveTo(-0.24, -2.92); cc.quadraticCurveTo(-0.3, -2.75, -0.3, -2.6); cc.moveTo(0.24, -2.92); cc.quadraticCurveTo(0.3, -2.75, 0.3, -2.6); }, 0.5); gloss(c, R.lx * 0.22, -2.9, 0.16, 0.035, 0.6); } });
      badge(R, (c) => { c.moveTo(0, -2.86); c.lineTo(0.1, -2.8); c.lineTo(0.08, -2.62); c.lineTo(0, -2.57); c.lineTo(-0.08, -2.62); c.lineTo(-0.1, -2.8); c.closePath(); }, '#e0b23a', { tex: (c) => { text(c, '2', 0, -2.71, 0.12, '#cf2a22'); gloss(c, -0.04, -2.8, 0.04, 0.015); } });
    },
    props: {
      r: (R, [x, y], s) => {
        part(R, T([[x - s * 0.02, y + 0.02], [x - s * 0.1, y + 0.3], [x - s * 0.05, y + 0.9]], 0.07), '#8a2a1e', { k: 0.3 });
        part(R, P((c) => { c.moveTo(x + s * 0.02, y - 0.05); c.lineTo(x + s * 0.32, y - 0.09); c.lineTo(x + s * 0.32, y + 0.01); c.lineTo(x + s * 0.02, y + 0.05); c.closePath(); }), '#d9a42a', { k: 0.4, tex: (c) => { gloss(c, x + s * 0.17, y - 0.04, 0.12, 0.015, 0.7); ln(c, (cc) => { cc.moveTo(x + s * 0.12, y - 0.065); cc.lineTo(x + s * 0.12, y + 0.03); }, 0.45); } });
      },
    },
  },
  // Будівельник: жовта каска з ребром, помаранчевий сигнальний жилет на синій сорочці, джинси; без предмета (махає)
  builder: {
    skin: SKIN.light, brow: '#7a4a24', hairCol: '#7a4a24', legs: '#3f5f8a', shoe: '#6b4a2e', top: '#3f6fae', bottom: -0.8, freckles: true,
    arms: { l: 'hip', r: 'up' }, hatShadow: -2.48,
    hairFront: (R) => sideburns(R, '#7a4a24'),
    legTex: (c) => ln(c, (cc) => { for (const x of [-0.2, 0.2]) { cc.moveTo(x, -0.95); cc.lineTo(x, -0.2); } }, 0.35, 'rgba(240,230,200,0.7)'),
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.07, -1.76); c.lineTo(s * 0.33, -1.76); c.lineTo(s * 0.41, -1.4); c.lineTo(s * 0.41, -0.82); c.lineTo(s * 0.07, -0.82); c.lineTo(s * 0.1, -1.5); c.closePath(); }), '#f07a1e', { tex: (c) => { c.fillStyle = '#e8e4d8'; c.fillRect(-0.5, -1.2, 1, 0.07); c.fillRect(-0.5, -0.98, 1, 0.07); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-0.5, -1.18, 1, 0.02); } });
      badge(R, (c) => c.roundRect(0.13, -1.62, 0.2, 0.12, 0.02), '#f4efe0', { tex: (c) => { c.fillStyle = '#3f6fae'; c.fillRect(0.16, -1.59, 0.14, 0.02); c.fillRect(0.16, -1.55, 0.1, 0.02); } });
    },
    hat: (R) => {
      const Y = '#f2c52a';
      part(R, P((c) => { c.moveTo(-0.6, -2.52); c.quadraticCurveTo(0, -2.42, 0.6, -2.52); c.lineTo(0.56, -2.6); c.lineTo(-0.56, -2.6); c.closePath(); }), Y, { k: 0.5 });
      part(R, P((c) => { c.moveTo(-0.48, -2.56); c.bezierCurveTo(-0.5, -3.04, 0.5, -3.04, 0.48, -2.56); c.closePath(); }), Y, { tex: (c) => gloss(c, R.lx * 0.22, -2.88, 0.16, 0.035, 0.6) });
      part(R, P((c) => c.roundRect(-0.06, -2.99, 0.12, 0.42, 0.05)), Y, { k: 0.4, lw: 0.8 });
    },
  },
  // Машиніст: смугастий кашкет, червона хустка, джинсовий комбінезон з нагрудником і шлейками на білій сорочці
  engineer: {
    skin: SKIN.dark, brow: '#1a120c', hairCol: '#1a120c', legs: '#3a5f8f', shoe: '#2a1e16', top: '#f2eee4', bottom: -0.8, blushCol: '#c0605a', blushK: 1.2,
    arms: { l: 'down', r: 'up' }, hatShadow: -2.49,
    hairFront: (R) => sideburns(R, '#1a120c'),
    sleeveTex: (c) => { c.strokeStyle = 'rgba(90,120,170,0.45)'; c.lineWidth = 0.012; for (let x = -1; x < 1; x += 0.06) { c.beginPath(); c.moveTo(x, -2); c.lineTo(x, -0.7); c.stroke(); } },
    topDetail: (R) => {
      part(R, P((c) => { c.moveTo(-0.3, -1.45); c.lineTo(0.3, -1.45); c.lineTo(0.41, -0.82); c.lineTo(-0.41, -0.82); c.closePath(); }), '#3a5f8f', { tex: (c) => { ln(c, (cc) => { cc.roundRect(-0.12, -1.38, 0.24, 0.16, 0.02); cc.moveTo(0, -1.0); cc.lineTo(0, -0.82); }, 0.5); } });
      for (const s of [-1, 1]) { part(R, T([[s * 0.27, -1.47], [s * 0.3, -1.76]], 0.07), '#3a5f8f', { k: 0.4 }); badge(R, (c) => c.arc(s * 0.27, -1.46, 0.035, 0, 7), '#e0b23a', { lw: 0.45 }); }
      part(R, P((c) => { c.moveTo(-0.24, -1.78); c.lineTo(0.24, -1.78); c.lineTo(0.02, -1.56); c.closePath(); }), '#c8322a', { k: 0.4, lw: 0.8, tex: (c) => { for (let k = 0; k < 6; k++) dot(c, -0.15 + k * 0.06, -1.74 + (k % 2) * 0.04, 0.012, '#f4efe0'); } });
    },
    hat: (R) => {
      const stripes = (c) => { for (let x = -0.7; x < 0.7; x += 0.09) { c.fillStyle = '#f4efe4'; c.fillRect(x, -3.1, 0.045, 0.6); } };
      part(R, P((c) => { c.moveTo(-0.46, -2.56); c.bezierCurveTo(-0.62, -3.0, 0.62, -3.0, 0.5, -2.56); c.closePath(); }), '#3a5f9a', { tex: stripes });
      part(R, P((c) => { c.moveTo(-0.46, -2.55); c.quadraticCurveTo(0.05, -2.38, 0.5, -2.55); c.quadraticCurveTo(0.05, -2.48, -0.46, -2.55); }), '#2a3550', { k: 0.4, tex: (c) => gloss(c, R.lx * 0.18, -2.49, 0.14, 0.02, 0.5) });
    },
  },
  // [Р7] Турист-тато: гавайська сорочка з квітами, панамка, шорти, сандалі; фотоапарат зі спалахом
  tourist: {
    skin: SKIN.light, brow: '#6a4a2a', hairCol: '#6a4a2a', legs: SKIN.light, kneeHem: '#c9a46a', shoe: '#8a5a32', top: '#2fa8a0', bottom: -0.84, flare: 0.44,
    arms: { l: 'down', r: 'hold' }, hatShadow: -2.5, stubble: 'rgba(110,80,60,0.35)',
    hairFront: (R) => sideburns(R, '#6a4a2a'),
    hips: (R) => part(R, P((c) => c.roundRect(-0.41, -1.0, 0.82, 0.42, 0.06)), '#c9a46a', { tex: (c) => ln(c, (cc) => { cc.moveTo(0, -0.84); cc.lineTo(0, -0.6); cc.moveTo(-0.2, -0.6); cc.lineTo(-0.2, -0.66); }, 0.45) }),
    topTex: (c) => {
      const fl = (x, y, col) => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; c.beginPath(); c.ellipse(x + Math.cos(a) * 0.035, y + Math.sin(a) * 0.035, 0.03, 0.018, a, 0, 7); c.fillStyle = col; c.fill(); } dot(c, x, y, 0.016, '#f2c52a'); };
      [[-0.25, -1.6], [0.12, -1.48], [-0.05, -1.2], [0.28, -1.05], [-0.3, -0.98], [0.3, -1.6], [-0.18, -1.36]].forEach(([x, y], i) => fl(x, y, i % 2 ? '#f4efe0' : '#f07a8a'));
      ln(c, (cc) => { cc.moveTo(0, -1.62); cc.lineTo(0, -0.84); }, 0.5);
    },
    sleeveTex: (c) => { for (let k = 0; k < 6; k++) dot(c, -0.6 + k * 0.25, -1.55 + (k % 2) * 0.12, 0.03, k % 2 ? '#f4efe0' : '#f07a8a'); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.03, -1.77); c.lineTo(s * 0.2, -1.77); c.lineTo(s * 0.05, -1.58); c.closePath(); }), '#2fa8a0', { k: 0.4, lw: 0.8 }); part(R, T([[-0.3, -1.72], [0.36, -1.24]], 0.035), '#2a2420', { k: 0.3, lw: 0.7 }); },
    hat: (R) => {
      const C = '#efe3c4';
      part(R, P((c) => c.ellipse(0, -2.56, 0.74, 0.12, 0, 0, 7)), C, { k: 0.5 });
      part(R, P((c) => { c.moveTo(-0.42, -2.58); c.bezierCurveTo(-0.46, -2.98, 0.46, -2.98, 0.42, -2.58); c.quadraticCurveTo(0, -2.54, -0.42, -2.58); }), C, { tex: (c) => { c.fillStyle = '#3a2a1e'; c.fillRect(-0.5, -2.69, 1, 0.07); } });
    },
    props: {
      r: (R, [x, y], s) => {
        part(R, P((c) => c.roundRect(x - 0.16, y - 0.2, 0.32, 0.22, 0.04)), '#2e2e30', { k: 0.4, tex: (c) => { c.fillStyle = '#c9c4b8'; c.fillRect(x - 0.16, y - 0.2, 0.32, 0.05); } });
        badge(R, (c) => c.arc(x, y - 0.08, 0.075, 0, 7), '#4a5a6a', { tex: (c) => { dot(c, x, y - 0.08, 0.045, '#1a2a3a'); gloss(c, x - 0.02, y - 0.1, 0.03, 0.015); } });
        badge(R, (c) => c.roundRect(x + 0.04, y - 0.25, 0.1, 0.05, 0.01), '#f4f4f0', { lw: 0.5 });
      },
    },
  },
  // [Р7] Дівчинка: два хвостики з гумками, чубчик, жовта сукня, білі шкарпетки, червоні туфельки (у 3D — картка 0.8)
  girl: {
    skin: SKIN.mid, brow: '#5a3a24', hairCol: '#5a3a24', legs: SKIN.mid, kneeHem: '#f2c52a', shoe: '#d8302a', top: '#f2c52a', bottom: -0.6, flare: 0.52, blushK: 1.3,
    arms: { l: 'down', r: 'down' },
    legTex: (c, s) => { c.fillStyle = '#f7f4ee'; c.fillRect(s * 0.2 - 0.25, -0.36, 0.5, 0.4); ln(c, (cc) => { cc.moveTo(s * 0.2 - 0.25, -0.36); cc.lineTo(s * 0.2 + 0.25, -0.36); }, 0.4); },
    hairBack: (R) => { for (const s of [-1, 1]) { part(R, P((c) => c.ellipse(s * 0.68, -2.32, 0.15, 0.24, s * 0.5, 0, 7)), '#5a3a24', { k: 0.5, tex: (c) => ln(c, (cc) => { cc.moveTo(s * 0.62, -2.42); cc.quadraticCurveTo(s * 0.72, -2.3, s * 0.66, -2.16); }, 0.45) }); badge(R, (c) => c.arc(s * 0.56, -2.4, 0.05, 0, 7), '#e8352a', { lw: 0.6 }); } },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.1); [[0.5, -2.32], [0.36, -2.38], [0.22, -2.36], [0.08, -2.4], [-0.08, -2.36], [-0.22, -2.4], [-0.36, -2.36], [-0.5, -2.3]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#5a3a24', { tex: (c) => gloss(c, -0.2, -2.66, 0.14, 0.04, 0.35) }),
    topTex: (c) => { for (let k = 0; k < 9; k++) dot(c, -0.4 + k * 0.1, -0.68, 0.025, '#f4efe0'); ln(c, (cc) => { cc.moveTo(-0.5, -0.74); cc.lineTo(0.5, -0.74); }, 0.45); dot(c, 0, -1.62, 0.04, '#e8352a'); },
  },
  // [Р7] Екскурсоводка: гулька, синій жакет з лацканами, біла блуза, бейдж «ГІД»; прапорець на паличці
  guide: {
    skin: SKIN.tan, brow: '#2a1a10', hairCol: '#2a1a10', legs: '#2a3550', shoe: '#2a1e16', top: '#2f4f9a', bottom: -0.8, blushCol: '#c0605a',
    arms: { l: 'down', r: 'up' },
    hairBack: (R) => part(R, P((c) => c.arc(0, -2.82, 0.2, 0, 7)), '#2a1a10', { k: 0.5, tex: (c) => gloss(c, -0.05, -2.9, 0.12, 0.03, 0.35) }),
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.05); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.05); c.quadraticCurveTo(0.5, -2.45, 0.1, -2.5); c.quadraticCurveTo(-0.45, -2.48, -0.57, -2.05); c.closePath(); }), '#2a1a10', { tex: (c) => gloss(c, -0.25, -2.66, 0.14, 0.04, 0.3) }),
    topTex: (c) => { c.beginPath(); c.moveTo(-0.13, -1.77); c.lineTo(0, -1.4); c.lineTo(0.13, -1.77); c.closePath(); c.fillStyle = '#f7f4ee'; c.fill(); ln(c, (cc) => { cc.moveTo(-0.13, -1.77); cc.lineTo(0, -1.4); cc.lineTo(0.13, -1.77); cc.moveTo(0, -1.4); cc.lineTo(0, -0.8); }, 0.5); dot(c, 0.05, -1.2, 0.025, '#e0b23a'); dot(c, 0.05, -1.0, 0.025, '#e0b23a'); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.13, -1.77); c.lineTo(s * 0.3, -1.74); c.lineTo(s * 0.06, -1.42); c.closePath(); }), '#2f4f9a', { k: 0.4, lw: 0.8 }); badge(R, (c) => c.roundRect(0.12, -1.6, 0.22, 0.11, 0.02), '#f2c52a', { tex: (c) => text(c, 'ГІД', 0.23, -1.545, 0.07, LINE) }); },
    props: { r: (R, [x, y]) => flagProp(R, x, y) },
  },
  // [Р7] Астроном: окуляри, борідка, фіолетовий берет, шарф із зірками, светр
  astronomer: {
    skin: SKIN.light, brow: '#6a6a70', hairCol: '#8a8a90', legs: '#5a4030', shoe: '#2a1e16', top: '#4a6a8a', bottom: -0.82, age: true,
    arms: { l: 'down', r: 'down' }, hatShadow: -2.52,
    hairFront: (R) => sideburns(R, '#9a9aa0'),
    mustache: (R) => {
      part(R, P((c) => { c.moveTo(-0.14, -1.86); c.quadraticCurveTo(0, -1.66, 0.14, -1.86); c.quadraticCurveTo(0, -1.8, -0.14, -1.86); }), '#9a9aa0', { k: 0.4, lw: 0.8 });
      for (const s of [-1, 1]) { R.g.beginPath(); R.g.arc(s * 0.19, -2.09, 0.1, 0, 7); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 0.9; R.g.stroke(); R.g.fillStyle = 'rgba(200,225,255,0.18)'; R.g.fill(); }
      ln(R.g, (c) => { c.moveTo(-0.09, -2.1); c.quadraticCurveTo(0, -2.14, 0.09, -2.1); }, 0.8);
    },
    topTex: (c) => { ln(c, (cc) => { for (let y = -1.6; y < -0.85; y += 0.12) { cc.moveTo(-0.4, y); cc.lineTo(0.4, y); } }, 0.3, 'rgba(30,50,70,0.35)'); },
    topDetail: (R) => {
      const star = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#f2d23a'; c.fill(); };
      part(R, P((c) => { c.moveTo(-0.36, -1.8); c.quadraticCurveTo(0, -1.66, 0.36, -1.8); c.lineTo(0.32, -1.64); c.quadraticCurveTo(0, -1.5, -0.32, -1.64); c.closePath(); }), '#6a3aa8', { k: 0.5, tex: (c) => { star(c, -0.2, -1.7, 0.04); star(c, 0.15, -1.68, 0.035); } });
      part(R, P((c) => c.roundRect(0.1, -1.66, 0.16, 0.62, 0.05)), '#6a3aa8', { k: 0.5, tex: (c) => { star(c, 0.18, -1.45, 0.04); star(c, 0.17, -1.2, 0.035); c.fillStyle = '#f2d23a'; for (let k = 0; k < 4; k++) c.fillRect(0.12 + k * 0.035, -1.08, 0.02, 0.06); } });
    },
    hat: (R) => {
      part(R, P((c) => { c.moveTo(-0.5, -2.52); c.bezierCurveTo(-0.72, -2.95, 0.5, -3.08, 0.6, -2.62); c.quadraticCurveTo(0.1, -2.46, -0.5, -2.52); }), '#6a3aa8', { tex: (c) => gloss(c, -0.1, -2.86, 0.18, 0.03, 0.35) });
      badge(R, (c) => c.arc(0.05, -3.0, 0.05, 0, 7), '#6a3aa8');
    },
  },
  // [Р7] Поліцейський: кашкет із кокардою, темно-синя форма, золотий жетон, вуса; ліхтарик
  police: {
    skin: SKIN.mid, brow: '#3a2414', hairCol: '#3a2414', legs: '#1e2a4a', shoe: '#14100c', top: '#24407a', bottom: -0.8,
    arms: { l: 'down', r: 'out' }, hatShadow: -2.48,
    hairFront: (R) => sideburns(R, '#3a2414'),
    mustache: (R) => part(R, P((c) => { c.moveTo(-0.16, -1.94); c.quadraticCurveTo(0, -2.0, 0.16, -1.94); c.quadraticCurveTo(0.12, -1.88, 0, -1.92); c.quadraticCurveTo(-0.12, -1.88, -0.16, -1.94); }), '#3a2414', { k: 0.4, lw: 0.8 }),
    topTex: (c) => { ln(c, (cc) => { cc.moveTo(0, -1.7); cc.lineTo(0, -0.8); for (const s of [-1, 1]) { cc.roundRect(s * 0.21 - 0.09, -1.55, 0.18, 0.15, 0.02); } }, 0.5); for (let k = 0; k < 4; k++) dot(c, 0.05, -1.6 + k * 0.18, 0.025, '#e0b23a'); },
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.03, -1.77); c.lineTo(s * 0.2, -1.77); c.lineTo(s * 0.06, -1.6); c.closePath(); }), '#24407a', { k: 0.4, lw: 0.8 });
      badge(R, (c) => { c.moveTo(-0.21, -1.6); c.lineTo(-0.13, -1.62); c.lineTo(-0.13, -1.48); c.quadraticCurveTo(-0.17, -1.42, -0.21, -1.48); c.closePath(); }, '#e0b23a', { tex: (c) => gloss(c, -0.18, -1.57, 0.03, 0.012) });
      part(R, P((c) => c.roundRect(-0.42, -0.97, 0.84, 0.09, 0.02)), '#14100c', { k: 0.4, lw: 0.7 });
    },
    hat: (R) => {
      const N = '#1e2a4a';
      part(R, P((c) => { c.moveTo(-0.47, -2.55); c.lineTo(-0.56, -2.82); c.quadraticCurveTo(0, -2.98, 0.56, -2.82); c.lineTo(0.47, -2.55); c.closePath(); }), N, {});
      part(R, P((c) => c.roundRect(-0.48, -2.66, 0.96, 0.12, 0.03)), '#14100c', { k: 0.4, tex: (c) => { c.fillStyle = '#e0b23a'; c.fillRect(-0.5, -2.62, 1, 0.025); } });
      part(R, P((c) => { c.moveTo(-0.48, -2.54); c.quadraticCurveTo(0, -2.36, 0.48, -2.54); c.quadraticCurveTo(0, -2.47, -0.48, -2.54); }), '#14100c', { k: 0.4, tex: (c) => gloss(c, R.lx * 0.18, -2.48, 0.16, 0.02, 0.6) });
      badge(R, (c) => { c.moveTo(0, -2.86); c.lineTo(0.07, -2.78); c.lineTo(0.05, -2.68); c.lineTo(-0.05, -2.68); c.lineTo(-0.07, -2.78); c.closePath(); }, '#e0b23a', { tex: (c) => gloss(c, -0.02, -2.8, 0.03, 0.012) });
    },
    props: { r: (R, [x, y], s) => {
      part(R, P((c) => c.roundRect(x - 0.04, y - 0.06, s * 0.36 + (s < 0 ? 0.0 : 0), 0.12, 0.04)), '#2a2a2e', { k: 0.4, tex: (c) => gloss(c, x + s * 0.15, y - 0.04, 0.12, 0.015, 0.5) });
      badge(R, (c) => c.ellipse(x + s * 0.34, y, 0.05, 0.085, 0, 0, 7), '#fff2b0', { lw: 0.7 });
    } },
  },
  // [Р7] Нотаріус: лисина з сивим вінцем, окуляри на кінчику носа, чорний костюм, червоний метелик; тека заповіту
  notary: {
    skin: SKIN.light, brow: '#8a8a90', hairCol: '#b8b8be', legs: '#24242c', shoe: '#14100c', top: '#2a2a34', bottom: -0.8, age: true,
    arms: { l: 'down', r: 'hold' },
    hairFront: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.4, -2.5); c.quadraticCurveTo(s * 0.62, -2.42, s * 0.56, -2.08); c.lineTo(s * 0.46, -2.2); c.quadraticCurveTo(s * 0.44, -2.38, s * 0.4, -2.5); c.closePath(); }), '#c8c8ce', { k: 0.4, lw: 0.8 }); },
    mustache: (R) => { for (const s of [-1, 1]) { R.g.beginPath(); R.g.roundRect(s * 0.19 - 0.09, -2.04, 0.18, 0.1, 0.03); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 0.9; R.g.stroke(); R.g.fillStyle = 'rgba(200,225,255,0.15)'; R.g.fill(); } ln(R.g, (c) => { c.moveTo(-0.1, -2.0); c.lineTo(0.1, -2.0); }, 0.8); },
    topTex: (c) => { c.beginPath(); c.moveTo(-0.12, -1.77); c.lineTo(0, -1.42); c.lineTo(0.12, -1.77); c.closePath(); c.fillStyle = '#f4f4f0'; c.fill(); ln(c, (cc) => { cc.moveTo(-0.12, -1.77); cc.lineTo(0, -1.42); cc.lineTo(0.12, -1.77); cc.moveTo(0, -1.42); cc.lineTo(0, -0.8); }, 0.5); for (let k = 0; k < 2; k++) dot(c, 0.05, -1.25 + k * 0.2, 0.025, '#5a5a66'); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.12, -1.77); c.lineTo(s * 0.3, -1.74); c.lineTo(s * 0.04, -1.38); c.closePath(); }), '#2a2a34', { k: 0.4, lw: 0.8 }); part(R, P((c) => { c.moveTo(0, -1.7); c.lineTo(-0.12, -1.76); c.lineTo(-0.12, -1.64); c.closePath(); c.moveTo(0, -1.7); c.lineTo(0.12, -1.76); c.lineTo(0.12, -1.64); c.closePath(); }), '#b8232a', { k: 0.3, lw: 0.7 }); },
    props: { r: (R, [x, y]) => part(R, P((c) => c.roundRect(x - 0.34, y - 0.36, 0.42, 0.52, 0.02)), '#6a2a2a', { k: 0.4, tex: (c) => { c.fillStyle = '#e0b23a'; c.fillRect(x - 0.31, y - 0.2, 0.36, 0.14); text(c, '50 000 000', x - 0.13, y - 0.13, 0.05, '#4a2a10'); ln(c, (cc) => { cc.moveTo(x - 0.3, y - 0.3); cc.lineTo(x + 0.04, y - 0.3); }, 0.4); } }) },
  },
  // [Р7] Син: худі, кучма, щетина, капці; тарілка суші
  son: {
    skin: SKIN.mid, brow: '#3a2414', hairCol: '#3a2414', legs: '#4a5a6a', shoe: '#c8b090', top: '#6a7a5a', bottom: -0.8, stubble: 'rgba(60,40,30,0.45)',
    arms: { l: 'down', r: 'out' },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.66, -2.85, 0, -2.84); c.quadraticCurveTo(0.66, -2.85, 0.57, -2.1); [[0.52, -2.36], [0.4, -2.3], [0.34, -2.48], [0.2, -2.36], [0.08, -2.52], [-0.06, -2.38], [-0.2, -2.52], [-0.32, -2.36], [-0.44, -2.48], [-0.54, -2.28]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#3a2414', { tex: (c) => gloss(c, -0.2, -2.7, 0.14, 0.04, 0.3) }),
    topTex: (c) => { ln(c, (cc) => { cc.moveTo(-0.14, -1.76); cc.lineTo(-0.12, -1.45); cc.moveTo(0.14, -1.76); cc.lineTo(0.12, -1.45); cc.roundRect(-0.26, -1.15, 0.52, 0.24, 0.05); }, 0.5); },
    topDetail: (R) => part(R, P((c) => { c.moveTo(-0.38, -1.74); c.quadraticCurveTo(0, -1.58, 0.38, -1.74); c.quadraticCurveTo(0.3, -1.84, 0, -1.84); c.quadraticCurveTo(-0.3, -1.84, -0.38, -1.74); }), '#5a6a4a', { k: 0.4, lw: 0.8 }),
    props: { r: (R, [x, y], s) => { badge(R, (c) => c.ellipse(x + s * 0.22, y - 0.06, 0.32, 0.08, 0, 0, 7), '#f4f2ec', { lw: 0.8 }); [-0.12, 0.04, 0.2].forEach((dx, i) => badge(R, (c) => c.roundRect(x + s * 0.22 + dx - 0.06, y - 0.17, 0.12, 0.1, 0.03), '#2a3a2a', { lw: 0.5, tex: (c) => { c.beginPath(); c.arc(x + s * 0.22 + dx, y - 0.13, 0.035, 0, 7); c.fillStyle = i === 1 ? '#f07a5a' : '#f4f2ec'; c.fill(); } })); } },
  },
  // [Р7] Донька-блогерка: рожевий костюм, білявий хвіст, окуляри на голові; селфі-палиця з телефоном
  blogger: {
    skin: SKIN.light, brow: '#a07a4a', hairCol: '#e8c87a', legs: '#f4c8d8', shoe: '#f4f4f4', top: '#f07aa8', bottom: -0.8, blushK: 1.3,
    arms: { l: 'hip', r: 'up' },
    hairBack: (R) => part(R, P((c) => { c.moveTo(0.3, -2.7); c.quadraticCurveTo(0.95, -2.75, 0.8, -1.9); c.quadraticCurveTo(0.7, -2.3, 0.4, -2.5); c.closePath(); }), '#e8c87a', { k: 0.5, tex: (c) => ln(c, (cc) => { cc.moveTo(0.5, -2.6); cc.quadraticCurveTo(0.8, -2.5, 0.78, -2.0); }, 0.45) }),
    hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.1); c.quadraticCurveTo(0.45, -2.5, 0.0, -2.5); c.quadraticCurveTo(-0.45, -2.5, -0.57, -2.1); c.closePath(); }), '#e8c87a', { tex: (c) => gloss(c, -0.2, -2.66, 0.14, 0.04, 0.35) }); for (const s of [-1, 1]) part(R, P((c) => c.ellipse(s * 0.2, -2.66, 0.15, 0.08, 0, 0, 7)), '#2a2a32', { k: 0.3, lw: 0.8, tex: (c) => gloss(c, s * 0.2 - 0.04, -2.68, 0.06, 0.02, 0.6) }); },
    topTex: (c) => { ln(c, (cc) => { cc.moveTo(0, -1.7); cc.lineTo(0, -0.8); }, 0.5); dot(c, 0.05, -1.3, 0.03, '#f4f4f4'); dot(c, 0.05, -1.1, 0.03, '#f4f4f4'); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.04, -1.77); c.lineTo(s * 0.22, -1.74); c.lineTo(s * 0.06, -1.5); c.closePath(); }), '#f4a0c4', { k: 0.4, lw: 0.8 }); },
    props: { r: (R, [x, y], s) => { part(R, T([[x, y + 0.05], [x + s * 0.05, y - 0.7]], 0.04), '#2a2a2e', { k: 0.3, lw: 0.7 }); part(R, P((c) => c.roundRect(x + s * 0.05 - 0.11, y - 0.95, 0.22, 0.32, 0.04)), '#1e1e22', { k: 0.3, tex: (c) => { c.fillStyle = '#7ab8f0'; c.fillRect(x + s * 0.05 - 0.09, y - 0.92, 0.18, 0.26); dot(c, x + s * 0.05, y - 0.82, 0.03, '#f07aa8'); } }); } },
  },
  // [Р7] Племінник-юрист: сірий костюм-трійка, прилизаний проділ, синя краватка; договір
  lawyer: {
    skin: SKIN.tan, brow: '#1e140c', hairCol: '#1e140c', legs: '#5a5e66', shoe: '#2a1a10', top: '#6a6e78', bottom: -0.8, blushCol: '#c0605a',
    arms: { l: 'hold', r: 'out' },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.12); c.quadraticCurveTo(-0.62, -2.82, 0.05, -2.8); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.12); c.quadraticCurveTo(0.5, -2.42, -0.15, -2.5); c.quadraticCurveTo(-0.45, -2.45, -0.57, -2.12); c.closePath(); }), '#1e140c', { tex: (c) => { gloss(c, 0.1, -2.68, 0.3, 0.05, 0.55); ln(c, (cc) => { cc.moveTo(-0.18, -2.78); cc.quadraticCurveTo(-0.2, -2.62, -0.15, -2.5); }, 0.5); } }),
    topTex: (c) => { c.beginPath(); c.moveTo(-0.13, -1.77); c.lineTo(0, -1.45); c.lineTo(0.13, -1.77); c.closePath(); c.fillStyle = '#f4f4f0'; c.fill(); c.fillStyle = '#7a7e88'; c.beginPath(); c.moveTo(-0.2, -1.6); c.lineTo(0.2, -1.6); c.lineTo(0.16, -0.95); c.lineTo(-0.16, -0.95); c.closePath(); c.fill(); for (let k = 0; k < 3; k++) dot(c, 0.0, -1.35 + k * 0.15, 0.022, '#3a3a44'); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.13, -1.77); c.lineTo(s * 0.3, -1.74); c.lineTo(s * 0.06, -1.42); c.closePath(); }), '#6a6e78', { k: 0.4, lw: 0.8 }); part(R, P((c) => { c.moveTo(-0.04, -1.72); c.lineTo(0.04, -1.72); c.lineTo(0.07, -1.3); c.lineTo(0, -1.22); c.lineTo(-0.07, -1.3); c.closePath(); }), '#2f5fa0', { k: 0.3, lw: 0.7, tex: (c) => { if (R.inkTie) { c.fillStyle = '#14141a'; c.beginPath(); c.ellipse(0, -1.38, 0.07, 0.06, 0, 0, 7); c.fill(); [[-0.07, -1.47], [-0.025, -1.5], [0.025, -1.5], [0.07, -1.47]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 0.026, 0, 7); c.fill(); }); } } }); },
    props: { r: (R, [x, y], s) => { part(R, P((c) => c.roundRect(x + s * 0.02, y - 0.34, 0.3, 0.38, 0.015)), '#f7f4ea', { k: 0.3, lw: 0.8, tex: (c) => { ln(c, (cc) => { for (let k = 0; k < 5; k++) { cc.moveTo(x + s * 0.02 + 0.04, y - 0.28 + k * 0.05); cc.lineTo(x + s * 0.02 + 0.26, y - 0.28 + k * 0.05); } }, 0.3); text(c, 'ДОГОВІР', x + s * 0.02 + 0.15, y - 0.31, 0.04, '#2a1d17'); } }); }, l: (R, [x, y]) => { part(R, P((c) => c.roundRect(x - 0.2, y - 0.05, 0.4, 0.3, 0.03)), '#5a3420', { k: 0.4, tex: (c) => { gloss(c, x - 0.1, y, 0.12, 0.02, 0.4); c.fillStyle = '#d9a42a'; c.fillRect(x - 0.04, y - 0.02, 0.08, 0.05); } }); } },
  },
  // [Р7] «Він» (38): міська куртка, светр, джинси, щетина, сумка через плече
  hero: {
    skin: SKIN.light, brow: '#4a3020', hairCol: '#4a3020', legs: '#3a4a62', shoe: '#2a1e16', top: '#5a6470', bottom: -0.82, stubble: 'rgba(70,45,30,0.5)',
    arms: { l: 'down', r: 'down' },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.82, 0, -2.8); c.quadraticCurveTo(0.62, -2.82, 0.57, -2.1); [[0.5, -2.32], [0.36, -2.42], [0.2, -2.38], [0.02, -2.5], [-0.18, -2.42], [-0.34, -2.46], [-0.5, -2.3]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#4a3020', { tex: (c) => gloss(c, -0.2, -2.68, 0.14, 0.04, 0.3) }),
    topTex: (c) => { c.fillStyle = '#c8b8a0'; c.beginPath(); c.moveTo(-0.16, -1.77); c.lineTo(0, -1.5); c.lineTo(0.16, -1.77); c.closePath(); c.fill(); ln(c, (cc) => { cc.moveTo(0.02, -1.6); cc.lineTo(0.02, -0.82); cc.roundRect(-0.36, -1.15, 0.16, 0.2, 0.03); cc.roundRect(0.22, -1.15, 0.16, 0.2, 0.03); }, 0.5); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.06, -1.78); c.lineTo(s * 0.3, -1.74); c.lineTo(s * 0.12, -1.48); c.closePath(); }), '#5a6470', { k: 0.4, lw: 0.8 }); part(R, T([[0.3, -1.74], [-0.34, -1.0]], 0.05), '#3a2a1e', { k: 0.3, lw: 0.7 }); part(R, P((c) => c.roundRect(-0.6, -1.1, 0.38, 0.32, 0.05)), '#6a4a30', { tex: (c) => { ln(c, (cc) => { cc.moveTo(-0.6, -1.0); cc.quadraticCurveTo(-0.41, -0.94, -0.22, -1.0); }, 0.5); } }); },
  },
  // [Р7] «Він» у 17 (спогад): худі, рюкзак, без щетини
  heroYoung: {
    skin: SKIN.light, brow: '#4a3020', hairCol: '#4a3020', legs: '#2a3a5a', shoe: '#e8e8e8', top: '#b83a3a', bottom: -0.8, blushK: 1.2,
    arms: { l: 'down', r: 'down' },
    back: (R) => part(R, P((c) => c.roundRect(-0.48, -1.7, 0.96, 0.8, 0.12)), '#2a5a8a', { k: 0.5 }),
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.66, -2.86, 0, -2.84); c.quadraticCurveTo(0.66, -2.86, 0.57, -2.1); [[0.52, -2.36], [0.38, -2.5], [0.2, -2.4], [0.04, -2.56], [-0.14, -2.42], [-0.32, -2.54], [-0.5, -2.34]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#4a3020', { tex: (c) => gloss(c, -0.2, -2.7, 0.14, 0.04, 0.3) }),
    topTex: (c) => { ln(c, (cc) => { cc.moveTo(-0.14, -1.76); cc.lineTo(-0.12, -1.45); cc.moveTo(0.14, -1.76); cc.lineTo(0.12, -1.45); cc.roundRect(-0.26, -1.15, 0.52, 0.24, 0.05); }, 0.5); },
    topDetail: (R) => { for (const s of [-1, 1]) part(R, T([[s * 0.28, -1.74], [s * 0.32, -1.25]], 0.06), '#1e3a5a', { k: 0.4 }); },
  },
  // [Р7] Мама (для фото): хустка з квітами, кофта
  mother: {
    skin: SKIN.light, brow: '#8a7a6a', hairCol: '#8a8a8a', legs: '#4a3a3a', shoe: '#2a1e16', top: '#7a5a8a', bottom: -0.8, age: true, blushK: 1.2,
    arms: { l: 'down', r: 'down' },
    hat: (R) => part(R, P((c) => { c.moveTo(-0.58, -2.0); c.quadraticCurveTo(-0.66, -2.95, 0, -2.92); c.quadraticCurveTo(0.66, -2.95, 0.58, -2.0); c.quadraticCurveTo(0.5, -2.42, 0, -2.48); c.quadraticCurveTo(-0.5, -2.42, -0.58, -2.0); c.closePath(); }), '#c8323a', { tex: (c) => { for (let k = 0; k < 9; k++) { const x = -0.45 + (k % 5) * 0.22, y = -2.8 + Math.floor(k / 5) * 0.2 + (k % 2) * 0.05; for (let p = 0; p < 5; p++) dot(c, x + Math.cos(p * 1.26) * 0.03, y + Math.sin(p * 1.26) * 0.03, 0.022, '#f4e8c8'); dot(c, x, y, 0.018, '#f2c22a'); } } }),
  },
  // [Р7] «Покупець» (≈35): зелена куртка-пуховик на блискавці, шапка-біні, джинси
  shopper: {
    skin: SKIN.light, brow: '#3a2818', hairCol: '#3a2818', legs: '#34507a', shoe: '#2a1e16', top: '#3f7a5a', bottom: -0.8, stubble: 'rgba(70,45,30,0.4)',
    arms: { l: 'down', r: 'down' }, hatShadow: -2.5,
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.12); c.quadraticCurveTo(-0.6, -2.5, -0.4, -2.52); c.lineTo(0.4, -2.52); c.quadraticCurveTo(0.6, -2.5, 0.57, -2.12); c.quadraticCurveTo(0.4, -2.32, 0.2, -2.3); c.lineTo(-0.2, -2.32); c.quadraticCurveTo(-0.45, -2.3, -0.57, -2.12); c.closePath(); }), '#3a2818'),
    hat: (R) => { part(R, P((c) => { c.moveTo(-0.62, -2.42); c.quadraticCurveTo(-0.64, -3.02, 0, -3.0); c.quadraticCurveTo(0.64, -3.02, 0.62, -2.42); c.closePath(); }), '#e0a030', { tex: (c) => { ln(c, (cc) => { for (let k = -5; k <= 5; k++) { cc.moveTo(k * 0.1, -2.95); cc.lineTo(k * 0.11, -2.6); } }, 0.35); gloss(c, -0.25, -2.85, 0.14, 0.04, 0.3); } }); part(R, P((c) => c.roundRect(-0.66, -2.6, 1.32, 0.2, 0.08)), '#d08a20', { k: 0.4, tex: (c) => ln(c, (cc) => { for (let k = -6; k <= 6; k++) { cc.moveTo(k * 0.1, -2.58); cc.lineTo(k * 0.1, -2.42); } }, 0.3) }); part(R, P((c) => c.arc(0, -3.04, 0.12, 0, 7)), '#f2d070', { k: 0.4 }); },
    topTex: (c) => { ln(c, (cc) => { cc.moveTo(0, -1.78); cc.lineTo(0, -0.82); for (let k = 0; k < 4; k++) { cc.moveTo(-0.58, -1.55 + k * 0.2); cc.quadraticCurveTo(0, -1.5 + k * 0.2, 0.58, -1.55 + k * 0.2); } }, 0.45); c.fillStyle = '#c8c8c0'; c.fillRect(-0.02, -1.78, 0.04, 0.12); },
    topDetail: (R) => part(R, P((c) => { c.moveTo(-0.3, -1.8); c.quadraticCurveTo(0, -1.66, 0.3, -1.8); c.lineTo(0.28, -1.68); c.quadraticCurveTo(0, -1.56, -0.28, -1.68); c.closePath(); }), '#356a4e', { k: 0.4, lw: 0.8 }),
  },
  // [Р7] «Покупець» удома: той самий, без куртки й шапки — светр
  shopperHome: {
    skin: SKIN.light, brow: '#3a2818', hairCol: '#3a2818', legs: '#34507a', shoe: '#2a1e16', top: '#8a5a8a', bottom: -0.8, stubble: 'rgba(70,45,30,0.4)',
    arms: { l: 'down', r: 'down' },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.82, 0, -2.8); c.quadraticCurveTo(0.62, -2.82, 0.57, -2.1); [[0.48, -2.34], [0.3, -2.44], [0.1, -2.38], [-0.1, -2.46], [-0.3, -2.38], [-0.5, -2.3]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#3a2818', { tex: (c) => gloss(c, -0.2, -2.68, 0.14, 0.04, 0.3) }),
    topTex: (c) => ln(c, (cc) => { cc.moveTo(-0.26, -1.78); cc.quadraticCurveTo(0, -1.6, 0.26, -1.78); for (let k = 0; k < 3; k++) { cc.moveTo(-0.55, -1.3 + k * 0.14); cc.lineTo(0.55, -1.3 + k * 0.14); } }, 0.4),
  },
  // [Р7] Дружина: руде волосся в гульці з олівцем, домашній светр, окуляри на маківці
  wife: {
    skin: SKIN.light, brow: '#8a3a1a', hairCol: '#b8502a', legs: '#4a5a6a', shoe: '#e8d8c8', top: '#e8b84a', bottom: -0.8, blushK: 1.2,
    arms: { l: 'down', r: 'down' },
    hairBack: (R) => { part(R, P((c) => c.arc(0.05, -2.86, 0.26, 0, 7)), '#b8502a', { k: 0.5, tex: (c) => ln(c, (cc) => { cc.moveTo(-0.1, -2.95); cc.quadraticCurveTo(0.05, -2.75, 0.22, -2.9); }, 0.4) }); part(R, T([[-0.25, -3.1], [0.32, -2.66]], 0.035), '#f2c52a', { k: 0.3, lw: 0.7 }); },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.6, -1.95); c.quadraticCurveTo(-0.66, -2.82, 0, -2.8); c.quadraticCurveTo(0.66, -2.82, 0.6, -1.95); c.quadraticCurveTo(0.52, -2.42, 0.1, -2.5); c.quadraticCurveTo(-0.3, -2.4, -0.42, -2.3); c.quadraticCurveTo(-0.5, -2.1, -0.6, -1.95); c.closePath(); }), '#b8502a', { tex: (c) => gloss(c, -0.25, -2.66, 0.14, 0.04, 0.35) }),
    topTex: (c) => ln(c, (cc) => { cc.moveTo(-0.24, -1.78); cc.quadraticCurveTo(0, -1.62, 0.24, -1.78); cc.moveTo(-0.55, -0.95); cc.lineTo(0.55, -0.95); }, 0.45),
  },
  // [Р7] Касирка: синя форма-жилет з бейджем «КАСА», хвіст, втомлені очі (бачила все)
  cashier: {
    skin: SKIN.mid, brow: '#2a1a10', hairCol: '#2a1a10', legs: '#2a2a3a', shoe: '#2a1e16', top: '#f4f4f0', bottom: -0.8,
    arms: { l: 'down', r: 'down' },
    hairBack: (R) => part(R, P((c) => { c.moveTo(0.4, -2.6); c.quadraticCurveTo(0.95, -2.5, 0.8, -1.9); c.quadraticCurveTo(0.7, -2.3, 0.35, -2.4); c.closePath(); }), '#2a1a10', { k: 0.5 }),
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.82, 0, -2.8); c.quadraticCurveTo(0.62, -2.82, 0.57, -2.1); c.quadraticCurveTo(0.45, -2.5, -0.1, -2.52); c.quadraticCurveTo(-0.45, -2.45, -0.57, -2.1); c.closePath(); }), '#2a1a10', { tex: (c) => gloss(c, -0.25, -2.66, 0.14, 0.04, 0.3) }),
    topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.2, -1.8); c.lineTo(s * 0.62, -1.7); c.lineTo(s * 0.62, -0.82); c.lineTo(s * 0.08, -0.82); c.lineTo(s * 0.08, -1.4); c.closePath(); }), '#2f6ab8', { k: 0.4, lw: 0.8 }); badge(R, (c) => c.roundRect(0.1, -1.52, 0.3, 0.13, 0.02), '#f4f4f0', { tex: (c) => text(c, 'КАСА', 0.25, -1.45, 0.06, '#2f6ab8') }); },
  },
  // [Р8] Лікар: білий халат із лацканами, блакитна сорочка, стетоскоп на шиї, окуляри, сивіючі скроні, бейдж «ЛІКАР»
  doctor: {
    skin: SKIN.light, brow: '#4a4040', hairCol: '#5a5250', legs: '#3a4a5a', shoe: '#2a1e16', top: '#f6f6f2', bottom: -0.78,
    arms: { l: 'down', r: 'down' },
    hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.82, 0, -2.8); c.quadraticCurveTo(0.62, -2.82, 0.57, -2.1); c.quadraticCurveTo(0.52, -2.44, 0.2, -2.5); c.lineTo(-0.1, -2.42); c.quadraticCurveTo(-0.45, -2.5, -0.57, -2.1); c.closePath(); }), '#5a5250', { tex: (c) => { gloss(c, -0.2, -2.68, 0.14, 0.04, 0.3); c.fillStyle = '#b8b4b0'; c.fillRect(-0.58, -2.3, 0.08, 0.2); c.fillRect(0.5, -2.3, 0.08, 0.2); } }),
    mustache: (R) => { for (const s of [-1, 1]) { R.g.beginPath(); R.g.roundRect(s * 0.19 - 0.1, -2.2, 0.2, 0.14, 0.04); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 0.9; R.g.stroke(); R.g.fillStyle = 'rgba(200,225,255,0.18)'; R.g.fill(); } ln(R.g, (c) => { c.moveTo(-0.09, -2.15); c.lineTo(0.09, -2.15); }, 0.8); },
    topTex: (c) => { c.beginPath(); c.moveTo(-0.16, -1.77); c.lineTo(0, -1.4); c.lineTo(0.16, -1.77); c.closePath(); c.fillStyle = '#9ac0e0'; c.fill(); ln(c, (cc) => { cc.moveTo(0, -1.4); cc.lineTo(0, -0.8); cc.roundRect(0.14, -1.1, 0.2, 0.16, 0.02); }, 0.5); dot(c, 0.04, -1.2, 0.022, '#c8c8c0'); dot(c, 0.04, -1.0, 0.022, '#c8c8c0'); },
    topDetail: (R) => {
      for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.16, -1.77); c.lineTo(s * 0.32, -1.74); c.lineTo(s * 0.06, -1.36); c.closePath(); }), '#e8e8e2', { k: 0.4, lw: 0.8 });
      part(R, P((c) => { c.moveTo(-0.3, -1.74); c.quadraticCurveTo(-0.36, -1.4, -0.16, -1.3); c.lineTo(-0.13, -1.34); c.quadraticCurveTo(-0.3, -1.42, -0.25, -1.72); c.closePath(); c.moveTo(0.3, -1.74); c.quadraticCurveTo(0.34, -1.5, 0.22, -1.42); c.lineTo(0.19, -1.46); c.quadraticCurveTo(0.28, -1.52, 0.25, -1.72); c.closePath(); }), '#2a2a34', { k: 0.3, lw: 0.6 });
      badge(R, (c) => c.arc(-0.14, -1.27, 0.07, 0, 7), '#c8ccd4', { tex: (c) => gloss(c, -0.16, -1.29, 0.03, 0.012, 0.8) });
      badge(R, (c) => c.roundRect(0.12, -1.6, 0.26, 0.11, 0.02), '#f4f4f0', { tex: (c) => text(c, 'ЛІКАР', 0.25, -1.545, 0.055, '#2f6ab8') });
    },
  },
  // Манекен для конструкції
  dummy: { skin: SKIN.light, brow: '#4a3324', legs: '#7d8794', shoe: '#3d3a38', top: '#a7b0bb', arms: { l: 'down', r: 'down' }, hairFront: (R) => hairShort('#5a3a24', R) },
};
// [Р7] варіанти героїв (той самий манекен, інший костюм або предмет)
PEOPLE.girlLight = { ...PEOPLE.girl, props: { r: (R, [x, y]) => {
  // нічник-місяць: півмісяць на підставці, світиться
  part(R, P((c) => c.roundRect(x - 0.1, y - 0.06, 0.2, 0.1, 0.03)), '#8a6ad0', { k: 0.4, lw: 0.8 });
  part(R, P((c) => { c.arc(x, y - 0.28, 0.2, Math.PI * 0.35, Math.PI * 1.65); c.arc(x + 0.09, y - 0.3, 0.15, Math.PI * 1.55, Math.PI * 0.45, true); c.closePath(); }), '#ffe27a', { k: 0.3, tex: (c) => { softDot(c, x - 0.05, y - 0.3, 0.16, '#ffffff', 0.5); } });
} } };
PEOPLE.tourist2 = { ...PEOPLE.tourist, skin: SKIN.tan, brow: '#2a1a10', hairCol: '#2a1a10', legs: SKIN.tan, top: '#e8963a', topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.03, -1.77); c.lineTo(s * 0.2, -1.77); c.lineTo(s * 0.05, -1.58); c.closePath(); }), '#e8963a', { k: 0.4, lw: 0.8 }); }, hairFront: (R) => sideburns(R, '#2a1a10'), stubble: null, props: {} , arms: { l: 'down', r: 'down' } };
PEOPLE.tourist3 = { ...PEOPLE.tourist, skin: SKIN.dark, brow: '#1a120c', hairCol: '#1a120c', legs: SKIN.dark, top: '#8a5ad0', blushCol: '#c0605a', topDetail: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.03, -1.77); c.lineTo(s * 0.2, -1.77); c.lineTo(s * 0.05, -1.58); c.closePath(); }), '#8a5ad0', { k: 0.4, lw: 0.8 }); }, hairFront: (R) => sideburns(R, '#1a120c'), stubble: null, props: {}, arms: { l: 'down', r: 'down' } };

PEOPLE.notaryPaper = { ...PEOPLE.notary, props: { r: (R, [x, y]) => part(R, P((c) => c.roundRect(-0.52, y - 0.55, 1.04, 0.72, 0.02)), '#efeadc', { k: 0.3, lw: 0.9, tex: (c) => { text(c, 'НОВИНИ', 0, y - 0.47, 0.09, '#2a1d17'); ln(c, (cc) => { cc.moveTo(-0.48, y - 0.4); cc.lineTo(0.48, y - 0.4); for (let k = 0; k < 6; k++) { cc.moveTo(-0.46, y - 0.32 + k * 0.07); cc.lineTo(-0.04, y - 0.32 + k * 0.07); cc.moveTo(0.04, y - 0.32 + k * 0.07); cc.lineTo(0.46, y - 0.32 + k * 0.07); } }, 0.3); c.fillStyle = '#b8b0a0'; c.fillRect(0.06, y - 0.32, 0.38, 0.18); } }) } };
PEOPLE.lawyerInk = { ...PEOPLE.lawyer };
function plaid(c) {
  c.save();
  c.fillStyle = 'rgba(110,25,18,0.45)'; for (let x = -1; x < 1; x += 0.14) c.fillRect(x, -3, 0.06, 3);
  for (let y = -2.2; y < 0; y += 0.14) c.fillRect(-1, y, 2, 0.06);
  c.fillStyle = 'rgba(240,215,180,0.45)'; for (let x = -0.97; x < 1; x += 0.14) c.fillRect(x, -3, 0.008, 3);
  for (let y = -2.17; y < 0; y += 0.14) c.fillRect(-1, y, 2, 0.008);
  c.restore();
}

// ---------------------------------------------------------------- ему-ватажок (тварина в тій самій системі)
function emu(R, e, o) {
  const body = '#6e5c49', neck = '#7f9fb8', leg = '#8a7f74', by = -1.18;
  for (const s of [-1, 1]) {
    const ax = s * 0.22;
    part(R, T([[s * 0.18, -0.85], [s * 0.26, -0.48], [ax, -0.13]], 0.15), leg, { k: 0.5, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 5; k++) { cc.moveTo(ax - 0.06, -0.42 + k * 0.06); cc.lineTo(ax + 0.06, -0.4 + k * 0.06); } }, 0.35) });
    for (const [dx, dy] of [[-0.15, -0.02], [0.0, 0.0], [0.17, -0.03]]) part(R, T([[ax, -0.11], [ax + dx * s, dy]], 0.07), leg, { k: 0.3 });
  }
  const fur = (c) => { for (let k = 0; k < 110; k++) { const a = (k * 2.399) % (Math.PI * 2), r = 0.12 + ((k * 37) % 46) / 100; const x = Math.cos(a) * r * 1.15, y = by + Math.sin(a) * r * 0.9; ln(c, (cc) => { cc.moveTo(x, y); cc.quadraticCurveTo(x + 0.03, y + 0.05, x + 0.01, y + 0.1); }, 0.5, k % 3 ? '#4a3c2e' : '#a8937a'); } };
  part(R, T([[0.06, by - 0.35], [0.04, -1.9], [0.1, -2.12]], 0.24), neck, { tex: (c) => ln(c, (cc) => { for (let k = 0; k < 5; k++) { cc.moveTo(-0.02 + (k % 2) * 0.09, by - 0.45 - k * 0.09); cc.lineTo(0.01 + (k % 2) * 0.09, by - 0.42 - k * 0.09); } }, 0.45, '#3f5468') });
  part(R, P((c) => {
    for (let i = 0; i <= 40; i++) { const t = Math.PI + (i / 40) * Math.PI; const x = Math.cos(t) * 0.7, y = by + Math.sin(t) * 0.5; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    for (let i = 0; i <= 18; i++) { const t = (i / 18) * Math.PI; const r = i % 2 ? 1.1 : 0.97; c.lineTo(Math.cos(t) * 0.7 * r, by + Math.sin(t) * 0.48 * r); }
    c.closePath();
  }), body, { tex: fur });
  part(R, P((c) => { for (let i = 0; i <= 10; i++) { const x = -0.18 + i * 0.04, y = by - 0.42 + (i % 2) * 0.1; i ? c.lineTo(x + 0.06, y) : c.moveTo(x + 0.06, y); } c.lineTo(0.3, by - 0.3); c.lineTo(-0.12, by - 0.3); c.closePath(); }), '#5c4c3c', { k: 0.4 });
  // голова — «чібі»: велика, як у людей; дзьоб убік, очі анфас
  const hx = 0.1, hy = -2.3;
  part(R, P((c) => c.ellipse(hx, hy, 0.36, 0.31, 0, 0, 7)), neck, { tex: (c) => softDot(c, hx + 0.2, hy + 0.1, 0.1, '#f0857c', 0.3) });
  part(R, P((c) => { for (let k = 0; k <= 10; k++) { const x = hx - 0.26 + k * 0.052, y = hy - 0.24 - (k % 2 ? 0.12 : 0.03); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineTo(hx + 0.26, hy - 0.16); c.quadraticCurveTo(hx, hy - 0.1, hx - 0.26, hy - 0.16); c.closePath(); }), '#3a3028', { k: 0.4 });
  part(R, P((c) => { c.moveTo(hx + 0.26, hy + 0.0); c.quadraticCurveTo(hx + 0.6, hy - 0.03, hx + 0.64, hy + 0.06); c.quadraticCurveTo(hx + 0.46, hy + 0.14, hx + 0.26, hy + 0.11); c.closePath(); }), '#c9ae94', { k: 0.4, tex: (c) => ln(c, (cc) => { cc.moveTo(hx + 0.28, hy + 0.06); cc.quadraticCurveTo(hx + 0.46, hy + 0.065, hx + 0.62, hy + 0.055); }, 0.5) });
  const sly = e.eyes === 'half', big = e.eyes === 'big' || e.eyes === 'saucer';
  for (const [ex, sc] of [[hx - 0.08, 0.9], [hx + 0.13, 1]]) {
    const r = big ? 1.25 : 1;
    part(R, P((c) => c.ellipse(ex, hy - 0.03, 0.07 * sc * r, 0.078 * sc * r, 0, 0, 7)), '#ffffff', { lw: 0.6, k: 0.2 });
    R.g.save(); if (sly) { R.g.beginPath(); R.g.rect(ex - 0.12, hy - 0.04, 0.24, 0.2); R.g.clip(); }
    dot(R.g, ex + 0.012, hy - 0.022, 0.042 * sc, '#d9822b'); dot(R.g, ex + 0.016, hy - 0.022, 0.022 * sc, LINE); R.g.restore();
    dot(R.g, ex + R.lx * 0.014 + 0.014, hy - 0.048, 0.011, '#ffffff');
    if (sly) ln(R.g, (c) => { c.moveTo(ex - 0.075 * sc, hy - 0.045); c.lineTo(ex + 0.075 * sc, hy - 0.035); }, 1.0);
  }
  ln(R.g, (c) => { c.moveTo(hx - 0.17, hy - 0.15); c.lineTo(hx - 0.03, hy - 0.125 + (sly ? 0.025 : 0)); c.moveTo(hx + 0.07, hy - 0.13 - (sly ? 0.045 : 0)); c.lineTo(hx + 0.22, hy - 0.15); }, 1.2);
  if (o.cap) {
    const k = 0.72, sub = newR(R.g, R.S * k, R.ox + hx * R.S, R.oy + (-2.52 + k * 2.5) * R.S, R.light);
    PEOPLE.major.hat(sub); R.setT(R.g);
  }
}

/** Кисть крупно для аркуша/довідки: type 'fist' | 'open' | 'up' */
export function drawHand(g, type, { S, ox, oy, skin = SKIN.light, light = 'left', s = 1 } = {}) {
  const R = newR(g, S, ox, oy, light);
  hand(R, 0, 0, s, type === 'fist' ? 'fist' : 'open', skin, type === 'up' ? 'up' : 'down');
  g.setTransform(1, 0, 0, 1, 0, 0);
}


// ---------------------------------------------------------------- [Р7] привид (та сама система: лінія, cel-тінь, обличчя-маска)
function flagProp(R, x, y) {
  part(R, T([[x, y + 0.12], [x, y - 1.05]], 0.04), '#6b4a2e', { k: 0.3, lw: 0.7 });
  part(R, P((c) => { c.moveTo(x, y - 1.05); c.quadraticCurveTo(x + 0.2, y - 1.12, x + 0.45, y - 1.02); c.lineTo(x + 0.45, y - 0.72); c.quadraticCurveTo(x + 0.2, y - 0.8, x, y - 0.74); c.closePath(); }), '#d8302a', { k: 0.4, tex: (c) => { c.fillStyle = '#f4efe0'; const bx = x + 0.12, by = y - 0.97; c.fillRect(bx, by + 0.06, 0.2, 0.12); for (let k = 0; k < 3; k++) c.fillRect(bx + k * 0.08, by + 0.02, 0.04, 0.05); } });
  badge(R, (c) => c.arc(x, y - 1.07, 0.035, 0, 7), '#e0b23a', { lw: 0.5 });
}
const GHOST = { body: '#eef2fc', shade: '#a2b2dc', blush: '#f2a0b8' };
function ghost(R, e, o) {
  const B = GHOST.body, sit = o.sit != null;
  const bodyPath = (c) => {
    // купол голови (як у людей) → простирадло розширюється → хвилястий низ (сидячи — рівний, лежить на сидінні)
    c.moveTo(-0.55, -2.18); c.bezierCurveTo(-0.6, -2.95, 0.6, -2.95, 0.55, -2.18);
    c.bezierCurveTo(0.56, -1.6, 0.72, -1.0, 0.74, -0.5);
    if (sit) { c.quadraticCurveTo(0.76, -0.42, 0.66, -0.42); c.lineTo(-0.66, -0.42); c.quadraticCurveTo(-0.76, -0.42, -0.74, -0.5); }
    else { const n = 4; for (let k = 0; k < n; k++) { const x0 = 0.74 - (k * 1.48) / n, x1 = 0.74 - ((k + 1) * 1.48) / n; c.quadraticCurveTo((x0 + x1) / 2, -0.3 + (k % 2) * 0.05, x1, -0.5); } }
    c.bezierCurveTo(-0.72, -1.0, -0.56, -1.6, -0.55, -2.18); c.closePath();
  };
  const arms = { down: [[0.5, -1.62], [0.66, -1.3], [0.7, -1.05]], up: [[0.5, -1.7], [0.8, -2.0], [0.82, -2.35]], shake: [[0.5, -1.66], [0.82, -1.7], [0.92, -1.98]], hold: [[0.5, -1.66], [0.66, -1.4], [0.48, -1.2]], hip: [[0.5, -1.62], [0.78, -1.36], [0.56, -1.1]], open: [[0.5, -1.62], [0.7, -1.5], [0.78, -1.58]], look: [[0.5, -1.62], [0.62, -1.62], [0.3, -1.72]], salute: [[0.5, -1.66], [0.84, -2.02], [0.66, -2.4]], clap: [[0.5, -1.62], [0.6, -1.42], [0.12, -1.42]] };
  // рука позаду тіла не потрібна: обидві поверх
  part(R, P(bodyPath), B, { shade: GHOST.shade, tex: (c) => {
    ln(c, (cc) => { cc.moveTo(-0.3, -1.5); cc.quadraticCurveTo(-0.36, -1.0, -0.3, -0.55); cc.moveTo(0.22, -1.35); cc.quadraticCurveTo(0.3, -0.95, 0.26, -0.55); }, 0.4, 'rgba(120,140,190,0.6)');
    for (const s of [-1, 1]) softDot(c, s * 0.31, -1.97, 0.1, GHOST.blush, (e.blush ?? 0.35) * 0.9);
  } });
  R.with(new DOMMatrix().translate(0, -2.05).rotate(R.tilt || 0).translate(0, 2.05), () => {   // нахил «голови» привида — обличчя
  for (const s of [-1, 1]) eye(R, s * EYX, EYY, R.blink && !['happy', 'shut'].includes(eyeType(e, s)) ? 'shut' : eyeType(e, s), R.look);
    for (const s of [-1, 1]) brow(R, s, Array.isArray(e.brows[0]) ? e.brows[s < 0 ? 0 : 1] : e.brows, '#6a7aa8');
    mouth(R, e.mouth); extras(R, e);
  });
  if (o.pose === 'guide') badge(R, (c) => c.roundRect(0.12, -1.55, 0.26, 0.12, 0.02), '#f2c52a', { tex: (c) => text(c, 'ГІД', 0.25, -1.49, 0.075, LINE) });
  for (const [side, s] of [['l', -1], ['r', 1]]) {
    const pts = (arms[o[side] || (side === 'l' ? 'down' : 'down')] || arms.down).map(([x, y]) => [s * x, y]);
    part(R, T(pts, 0.2), B, { shade: GHOST.shade });
    const [hx, hy] = pts[2];
    part(R, P((c) => { c.ellipse(hx, hy, 0.085, 0.085, 0, 0, 7); }), B, { shade: GHOST.shade, k: 0.4, tex: (c) => ln(c, (cc) => { cc.moveTo(hx - 0.03, hy + 0.04); cc.lineTo(hx - 0.03, hy + 0.08); cc.moveTo(hx + 0.02, hy + 0.04); cc.lineTo(hx + 0.02, hy + 0.08); }, 0.45) });
    if (side === 'r' && o.pose !== 'guide') { // ланцюг на зап'ясті: ланки звисають до землі
      for (let k = 0; k < 7; k++) { const lx = hx + Math.sin(k * 0.6) * 0.03 * (o.r === 'shake' ? 3 : 1), ly = hy + 0.1 + k * 0.1; R.g.beginPath(); R.g.ellipse(lx, ly, k % 2 ? 0.025 : 0.04, k % 2 ? 0.05 : 0.035, 0, 0, 7); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 1.3; R.g.stroke(); R.g.strokeStyle = '#9aa0aa'; R.g.lineWidth = LW * 0.6; R.g.stroke(); }
      badge(R, (c) => c.arc(hx + 0.02, hy + 0.85, 0.09, 0, 7), '#5a5e66', { tex: (c) => gloss(c, hx - 0.01, hy + 0.82, 0.04, 0.02) });
    }
    if (side === 'r' && o.pose === 'guide') flagProp(R, hx, hy);
  }
}


// ---------------------------------------------------------------- [Р7] кіт (та сама система: велика голова, обличчя-маска, cel-тінь)
const CATS = { ginger: { fur: '#f0a040', stripe: 'rgba(180,90,30,0.55)', belly: '#fbe6c8', pink: '#f0909a', brow: '#a0521e' },
  baron: { fur: '#a9aebb', stripe: null, belly: '#eef0f5', pink: '#e8a0b0', brow: '#5a5e6c', fluff: true, collar: true },
  dog: { fur: '#b8925e', stripe: null, belly: '#e8dcc4', pink: '#2a1d17', brow: '#7a6a5a', dog: true, muzzle: '#d8d0c4' } };
let CAT = CATS.ginger;
function catBody(R, e, o) {
  const loaf = o.pose === 'loaf', F = CAT.fur;
  const stripes = (c, y0, y1) => { if (!CAT.stripe) return; c.fillStyle = CAT.stripe; for (let y = y0; y < y1; y += 0.14) { c.beginPath(); c.ellipse(-0.42, y, 0.16, 0.035, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(0.42, y, 0.16, 0.035, -0.3, 0, 7); c.fill(); } };
  // хвіст гачком (позаду)
  part(R, T(loaf ? [[0.4, -0.15], [-0.2, -0.05], [-0.62, -0.18]] : [[0.38, -0.2], [0.78, -0.55], [0.62, -1.05]], CAT.fluff ? 0.22 : 0.15), F, { tex: (c) => { if (!CAT.stripe) return; c.fillStyle = CAT.stripe; for (let k = 0; k < 4; k++) c.fillRect(loaf ? -0.6 + k * 0.28 : 0.58, loaf ? -0.25 : -1.0 + k * 0.22, loaf ? 0.08 : 0.24, loaf ? 0.22 : 0.07); } });
  // тулуб: сидить (груша) або «буханець»
  const top = loaf ? -0.72 : -1.38, wb = loaf ? 0.62 : 0.5;
  part(R, P((c) => { c.moveTo(-0.3, top); c.quadraticCurveTo(0, top - 0.08, 0.3, top); c.bezierCurveTo(0.5, top + 0.3, wb + 0.04, -0.25, wb - 0.05, -0.04); c.quadraticCurveTo(0, 0.02, -wb + 0.05, -0.04); c.bezierCurveTo(-wb - 0.04, -0.25, -0.5, top + 0.3, -0.3, top); c.closePath(); }), F, { tex: (c) => { stripes(c, top + 0.15, -0.1); c.beginPath(); c.ellipse(0, (top - 0.04) / 2 - 0.04, 0.22, (-top) * 0.36, 0, 0, 7); c.fillStyle = CAT.belly; c.fill(); } });
  // задні лапи: стегна й ступні
  for (const s of [-1, 1]) { part(R, P((c) => c.ellipse(s * (wb - 0.12), -0.26, 0.2, 0.24, s * 0.2, 0, 7)), F, { k: 0.5, tex: (c) => stripes(c, -0.4, -0.1) }); part(R, P((c) => c.ellipse(s * (wb - 0.02), -0.05, 0.14, 0.07, 0, 0, 7)), CAT.belly, { k: 0.4, lw: 0.8, tex: (c) => ln(c, (cc) => { cc.moveTo(s * (wb - 0.02) - 0.04, -0.06); cc.lineTo(s * (wb - 0.02) - 0.04, -0.01); cc.moveTo(s * (wb - 0.02) + 0.03, -0.06); cc.lineTo(s * (wb - 0.02) + 0.03, -0.01); }, 0.4) }); }
  return top;
}
function cat(R, e, o) {
  CAT = CATS[o.palette || 'ginger'];
  const top = catBody(R, e, o), loaf = o.pose === 'loaf';
  const hy = loaf ? -1.15 : -1.82;   // центр голови
  const arms = { down: [[0.24, -1.2], [0.24, -0.6], [0.2, -0.1]], up: [[0.24, -1.25], [0.5, -1.8], [0.55, -2.55]], hold: [[0.24, -1.2], [0.38, -0.85], [0.14, -0.72]], wave: [[0.24, -1.25], [0.52, -1.5], [0.6, -1.95]], knock: [[0.24, -1.25], [0.55, -1.35], [0.66, -1.65]], give: [[0.24, -1.25], [0.52, -1.32], [0.72, -1.48]] };
  // голова (велика, чібі): вуха, щоки-пушок, смужки на лобі
  const H2 = (dy) => new DOMMatrix().translate(0, dy);
  if (CAT.dog) for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.3, hy - 0.46); c.quadraticCurveTo(s * 0.78, hy - 0.5, s * 0.74, hy + 0.12); c.quadraticCurveTo(s * 0.7, hy + 0.34, s * 0.56, hy + 0.22); c.quadraticCurveTo(s * 0.5, hy - 0.1, s * 0.3, hy - 0.46); c.closePath(); }), '#8a6a42', { k: 0.5 });
  if (!CAT.dog) for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.18, hy - 0.42); c.quadraticCurveTo(s * 0.42, hy - 0.92, s * 0.56, hy - 0.78); c.quadraticCurveTo(s * 0.62, hy - 0.42, s * 0.5, hy - 0.26); c.closePath(); }), CAT.fur, { k: 0.5, tex: (c) => { c.beginPath(); c.moveTo(s * 0.28, hy - 0.46); c.quadraticCurveTo(s * 0.43, hy - 0.8, s * 0.5, hy - 0.7); c.quadraticCurveTo(s * 0.53, hy - 0.46, s * 0.45, hy - 0.36); c.closePath(); c.fillStyle = CAT.pink; c.fill(); } });
  const headPath = (c) => { if (!CAT.fluff) { c.ellipse(0, hy, 0.64, 0.56, 0, 0, 7); return; } for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, side = Math.abs(Math.cos(a)) > 0.55 && Math.sin(a) > -0.3; const r = 1 + (side && i % 2 ? 0.1 : 0); const x = Math.cos(a) * 0.66 * r, y = hy + Math.sin(a) * 0.57 * (side && i % 2 ? 1.04 : 1); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  part(R, P(headPath), CAT.fur, { tex: (c) => {
    if (CAT.stripe) { c.fillStyle = CAT.stripe; [[-0.12, 0.2], [0, 0.24], [0.12, 0.2]].forEach(([x, h]) => { c.beginPath(); c.ellipse(x, hy - 0.42, 0.035, h / 2, 0, 0, 7); c.fill(); }); }
    if (CAT.fluff) { ln(c, (cc) => { for (let k = 0; k < 7; k++) { const a = -0.5 + k * 0.35; cc.moveTo(Math.cos(a + 3.14) * 0.5, hy - 0.2 + k * 0.05); cc.lineTo(Math.cos(a + 3.14) * 0.6, hy - 0.18 + k * 0.05); } }, 0.35, 'rgba(90,95,110,0.5)'); }
    c.beginPath(); c.ellipse(0, hy + 0.2, 0.34, 0.26, 0, 0, 7); c.fillStyle = CAT.muzzle || CAT.belly; c.fill();
    if (CAT.dog) { c.fillStyle = 'rgba(230,226,218,0.7)'; c.beginPath(); c.ellipse(-0.24, hy - 0.2, 0.1, 0.06, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(0.24, hy - 0.2, 0.1, 0.06, -0.3, 0, 7); c.fill(); }
    for (const s of [-1, 1]) softDot(c, s * 0.34, hy + 0.12, 0.11, '#f0857c', (e.blush ?? 0.35) * 1.1);
  } });
  // обличчя-маска людей, зсунуте на голову кота; ніс-трикутник, рот «ω», вуса
  R.with(H2(hy + 2.06).translate(0, -2.05).rotate(R.tilt || 0).translate(0, 2.05), () => {
    for (const s of [-1, 1]) eye(R, s * EYX * 1.15, EYY, R.blink && !['happy', 'shut'].includes(eyeType(e, s)) ? 'shut' : eyeType(e, s), R.look);
    for (const s of [-1, 1]) brow(R, s, Array.isArray(e.brows[0]) ? e.brows[s < 0 ? 0 : 1] : e.brows, CAT.brow);
    if (['line', 'smile', 'smirk'].includes(e.mouth)) ln(R.g, (c) => { c.moveTo(-0.11, -1.9); c.quadraticCurveTo(-0.055, -1.84, 0, -1.9); c.quadraticCurveTo(0.055, -1.84, 0.11, -1.9); }, 0.9);
    else mouth(R, e.mouth);
    if (CAT.dog) { R.g.beginPath(); R.g.ellipse(0, -1.995, 0.075, 0.05, 0, 0, 7); R.g.fillStyle = '#1e1612'; R.g.fill(); dot(R.g, -0.02, -2.01, 0.015, '#ffffff'); if (['smile', 'laugh', 'proud', 'sigh'].includes(R.exName)) { R.g.beginPath(); R.g.ellipse(0.02, -1.83, 0.045, 0.07, 0.1, 0, 7); R.g.fillStyle = '#e8707a'; R.g.fill(); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 0.6; R.g.stroke(); } }
    else { R.g.beginPath(); R.g.moveTo(-0.05, -1.99); R.g.lineTo(0.05, -1.99); R.g.lineTo(0, -1.94); R.g.closePath(); R.g.fillStyle = CAT.pink; R.g.fill(); R.g.strokeStyle = LINE; R.g.lineWidth = LW * 0.6; R.g.stroke();
    for (const s of [-1, 1]) ln(R.g, (c) => { for (const dy of [-0.03, 0.03]) { c.moveTo(s * 0.26, -1.95 + dy); c.lineTo(s * 0.58, -1.97 + dy * 2.2); } }, 0.45); }
    extras(R, e);
  });
  // нашийник із медальйоном — поверх підборіддя (видно попри пухнасті щоки)
  if (CAT.collar && !loaf) { part(R, P((c) => { c.moveTo(-0.34, hy + 0.48); c.quadraticCurveTo(0, hy + 0.62, 0.34, hy + 0.48); c.lineTo(0.32, hy + 0.58); c.quadraticCurveTo(0, hy + 0.72, -0.32, hy + 0.58); c.closePath(); }), '#d9a42a', { k: 0.4, lw: 0.8, tex: (c) => gloss(c, -0.15, hy + 0.55, 0.12, 0.02, 0.7) }); badge(R, (c) => c.arc(0, hy + 0.76, 0.1, 0, 7), '#e8b83a', { tex: (c) => { gloss(c, -0.035, hy + 0.72, 0.045, 0.016); text(c, 'Б', 0, hy + 0.77, 0.1, '#8a5a10'); } }); }
  if (loaf) return;
  // передні лапи
  for (const [side, s] of [['l', -1], ['r', 1]]) {
    const pts = (arms[o[side]] || arms.down).map(([x, y]) => [s * x, y]);
    part(R, T(pts, 0.17), CAT.fur, { tex: (c) => { if (!CAT.stripe) return; c.fillStyle = CAT.stripe; for (let k = 0; k < 3; k++) { const u = 0.25 + k * 0.22, x = pts[0][0] + (pts[2][0] - pts[0][0]) * u, y = pts[0][1] + (pts[2][1] - pts[0][1]) * u; c.fillRect(x - 0.1, y - 0.02, 0.2, 0.04); } } });
    const [hx, hy2] = pts[2];
    part(R, P((c) => c.ellipse(hx, hy2, 0.1, 0.085, 0, 0, 7)), CAT.belly, { k: 0.4, lw: 0.85, tex: (c) => ln(c, (cc) => { cc.moveTo(hx - 0.03, hy2 + 0.01); cc.lineTo(hx - 0.03, hy2 + 0.07); cc.moveTo(hx + 0.03, hy2 + 0.01); cc.lineTo(hx + 0.03, hy2 + 0.07); }, 0.4) });
  }
}

// ---------------------------------------------------------------- вхід
export const NAMES = ['major', 'gunner', 'farmer', 'emu'];
/** Малює героя на g (початок у ox, oy — пікселі; S — пікселів на висоту голови). */
export function drawCharacter(g, name, { S, ox, oy, ex = 'calm', light = 'left', l, r, cap, noHat, leg, sit, look, blink, tilt, talk, pose } = {}) {
  const R = newR(g, S, ox, oy, light); R.noHat = !!noHat; R.look = look || [0, 0]; R.blink = !!blink; R.tilt = tilt || 0;
  let e = typeof ex === 'string' ? EX[ex] : ex;
  if (talk) e = { ...e, mouth: talk === 2 ? 'O' : 'open' };   // [Р7] рот у ритм складів поверх виразу
  if (name === 'emu') emu(R, e, { cap });
  else if (name === 'ghost') ghost(R, e, { l, r, sit, pose });
  else if (name === 'cat') cat(R, e, { l, r, pose });
  else if (name === 'baron') cat(R, e, { l, r, pose, palette: 'baron' });
  else if (name === 'dog') { R.exName = typeof ex === 'string' ? ex : ''; cat(R, e, { l, r, pose, palette: 'dog' }); }
  else { R.inkTie = name === 'lawyerInk'; person(R, PEOPLE[name], e, { l, r, leg, sit }); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
/** Окреме полотно w·S × 3.45S (w = 2.5 за замовчуванням), ноги на висоті 3.3S — для текстури картки в 3D. */
export function charCanvas(name, S, opts = {}) {
  const c = document.createElement('canvas'); c.width = Math.round((opts.w || 2.5) * S); c.height = Math.round(3.45 * S);
  drawCharacter(c.getContext('2d'), name, { ...opts, S, ox: c.width / 2, oy: 3.3 * S });
  return c;
}
/** Лише головний убір героя (для «предмета, що летить»): полотно 1.8S × 1S, низ убору на 0.82S. */
export function hatCanvas(name, S, { light = 'left' } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(1.8 * S); c.height = Math.round(1.0 * S);
  const R = newR(c.getContext('2d'), S, c.width / 2, 0.82 * S + 2.42 * S, light);
  PEOPLE[name].hat(R); return c;
}
// [Миколай] Святий Миколай: біла митра із золотом і червоним хрестом, довга біла борода, червона риза із золотою облямівкою, білий омофор із хрестами, золотий посох
PEOPLE.mykolai = {
  skin: SKIN.light, brow: '#e8e4dc', hairCol: '#f4f2ee', legs: '#b8261e', shoe: '#4a2a1a', top: '#c8302a', bottom: -0.36, flare: 0.62, age: true, blushK: 1.4,
  arms: { l: 'hold', r: 'down' },
  hairFront: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(s * 0.42, -2.5); c.quadraticCurveTo(s * 0.66, -2.45, s * 0.6, -2.0); c.quadraticCurveTo(s * 0.5, -2.2, s * 0.42, -2.5); c.closePath(); }), '#f4f2ee', { k: 0.5, lw: 0.8 }); },
  mustache: (R) => {
    part(R, P((c) => { c.moveTo(-0.56, -2.08); c.quadraticCurveTo(-0.66, -1.5, -0.2, -1.22); c.quadraticCurveTo(0, -1.08, 0.2, -1.22); c.quadraticCurveTo(0.66, -1.5, 0.56, -2.08); c.quadraticCurveTo(0.42, -1.9, 0.2, -1.86); c.quadraticCurveTo(0, -1.76, -0.2, -1.86); c.quadraticCurveTo(-0.42, -1.9, -0.56, -2.08); c.closePath(); }), '#f6f4f0',
      { k: 0.45, tex: (c) => ln(c, (cc) => { for (const s of [-1, 1]) { cc.moveTo(s * 0.32, -1.75); cc.quadraticCurveTo(s * 0.3, -1.5, s * 0.14, -1.32); cc.moveTo(s * 0.12, -1.72); cc.quadraticCurveTo(s * 0.12, -1.5, s * 0.04, -1.3); } }, 0.35, '#c8c4bc') });
    for (const s of [-1, 1]) part(R, P((c) => c.ellipse(s * 0.13, -1.945, 0.13, 0.045, s * 0.25, 0, 7)), '#f6f4f0', { k: 0.4, lw: 0.7 });
  },
  hat: (R) => {
    part(R, P((c) => { c.moveTo(-0.5, -2.46); c.lineTo(-0.54, -2.95); c.quadraticCurveTo(-0.3, -3.24, 0, -3.27); c.quadraticCurveTo(0.3, -3.24, 0.54, -2.95); c.lineTo(0.5, -2.46); c.quadraticCurveTo(0, -2.52, -0.5, -2.46); c.closePath(); }), '#f6f0e0',
      { tex: (c) => { c.fillStyle = '#e0b23a'; c.fillRect(-0.55, -2.62, 1.1, 0.1); c.fillRect(-0.04, -3.25, 0.08, 0.65); text(c, '✚', 0, -2.86, 0.22, '#c8302a'); gloss(c, -0.3, -3.0, 0.14, 0.04, 0.5); } });
  },
  topTex: (c) => { c.fillStyle = '#e0b23a'; c.fillRect(-0.7, -0.5, 1.4, 0.08); for (let k = 0; k < 8; k++) dot(c, -0.48 + k * 0.14, -0.7, 0.025, '#f2d27a'); },
  topDetail: (R) => {
    part(R, P((c) => { c.moveTo(-0.36, -1.74); c.quadraticCurveTo(0, -1.5, 0.36, -1.74); c.lineTo(0.12, -1.3); c.lineTo(0.12, -0.45); c.lineTo(-0.12, -0.45); c.lineTo(-0.12, -1.3); c.closePath(); }), '#f6f0e0',
      { k: 0.4, lw: 0.8, tex: (c) => { [-1.0, -0.72].forEach((y) => text(c, '✚', 0, y, 0.14, '#c8302a')); } });
  },
  props: { l: (R, [x, y]) => { part(R, T([[x, y - 0.95], [x, y + 1.05]], 0.06), '#e0b23a', { k: 0.4, lw: 0.7 }); part(R, P((c) => { c.arc(x - 0.1, y - 1.02, 0.11, -0.2, Math.PI * 1.25, true); }), '#e0b23a', { k: 0.4, lw: 0.7 }); badge(R, (c) => c.arc(x, y - 0.92, 0.05, 0, 7), '#f2d27a'); } },
};
// [Миколай] Кіра й Міра (2.5 року): хвостики, сукенки різних кольорів, на сукні — перша літера імені
PEOPLE.kira = { ...PEOPLE.girl, top: '#f07aa8', kneeHem: '#f07aa8', shoe: '#c8306a', topTex: (c) => { for (let k = 0; k < 9; k++) dot(c, -0.4 + k * 0.1, -0.68, 0.025, '#fde4ee'); text(c, 'К', 0, -1.2, 0.3, '#ffffff'); dot(c, 0, -1.62, 0.04, '#e8352a'); } };
PEOPLE.mira = { ...PEOPLE.girl, top: '#5ab8d8', kneeHem: '#5ab8d8', shoe: '#2f6ab8', topTex: (c) => { for (let k = 0; k < 9; k++) dot(c, -0.4 + k * 0.1, -0.68, 0.025, '#e4f6fd'); text(c, 'М', 0, -1.2, 0.3, '#ffffff'); dot(c, 0, -1.62, 0.04, '#f2c52a'); } };


// [Р9] Ліна (ліцеїстка): довге темно-русе волосся, бузкове худі в плямах фарби, навушники на шиї, джинси, кеди
PEOPLE.lina = {
  skin: SKIN.light, brow: '#4a2e1c', hairCol: '#5a3a24', legs: '#3f5f8a', shoe: '#f4f4f0', top: '#9a7ad8', bottom: -0.8, blushK: 1.2,
  arms: { l: 'down', r: 'down' },
  hairBack: (R) => part(R, P((c) => { c.moveTo(-0.62, -2.5); c.quadraticCurveTo(-0.82, -1.9, -0.7, -1.45); c.lineTo(-0.36, -1.5); c.lineTo(-0.45, -2.2); c.lineTo(0.45, -2.2); c.lineTo(0.36, -1.5); c.lineTo(0.7, -1.45); c.quadraticCurveTo(0.82, -1.9, 0.62, -2.5); c.closePath(); }), '#5a3a24', { k: 0.5, tex: (c) => ln(c, (cc) => { for (const s of [-1, 1]) { cc.moveTo(s * 0.62, -2.2); cc.quadraticCurveTo(s * 0.72, -1.9, s * 0.62, -1.55); } }, 0.4) }),
  hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.6, -1.95); c.quadraticCurveTo(-0.66, -2.84, 0, -2.82); c.quadraticCurveTo(0.66, -2.84, 0.6, -1.95); c.quadraticCurveTo(0.5, -2.36, 0.05, -2.5); c.quadraticCurveTo(-0.35, -2.42, -0.5, -2.28); c.quadraticCurveTo(-0.56, -2.1, -0.6, -1.95); c.closePath(); }), '#5a3a24', { tex: (c) => gloss(c, -0.22, -2.66, 0.15, 0.04, 0.35) }); badge(R, (c) => c.roundRect(0.22, -2.62, 0.2, 0.07, 0.03), '#f2c52a', { lw: 0.6 }); },
  topTex: (c) => { [[-0.3, -1.2, '#f2c52a'], [0.25, -1.0, '#3ac0a0'], [-0.1, -0.9, '#e8357a'], [0.32, -1.4, '#5ab8f0'], [-0.38, -1.5, '#f07a3a']].forEach(([x, y, col]) => { dot(c, x, y, 0.06, col); dot(c, x + 0.06, y + 0.05, 0.025, col); }); ln(c, (cc) => { cc.roundRect(-0.26, -1.05, 0.52, 0.22, 0.05); }, 0.45); },
  topDetail: (R) => { part(R, P((c) => { c.moveTo(-0.42, -1.78); c.quadraticCurveTo(0, -1.5, 0.42, -1.78); c.lineTo(0.34, -1.7); c.quadraticCurveTo(0, -1.6, -0.34, -1.7); c.closePath(); }), '#3a3a48', { k: 0.4, lw: 0.8 }); for (const s of [-1, 1]) part(R, P((c) => c.ellipse(s * 0.38, -1.72, 0.1, 0.12, 0, 0, 7)), '#e8357a', { k: 0.4, lw: 0.8 }); },
};
// [Р9] Молодший брат (≈4 роки): світла скуйовджена чуприна, зелена футболка з динозавриком, шорти
PEOPLE.bro = { ...PEOPLE.girl, skin: SKIN.light, legs: SKIN.light, brow: '#8a6a3a', hairCol: '#a07a4a', top: '#4aa86a', kneeHem: '#3a5f9a', shoe: '#2f6ab8', bottom: -0.62, flare: 0.4,
  hairBack: null,
  hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.66, -2.85, 0, -2.84); c.quadraticCurveTo(0.66, -2.85, 0.57, -2.1); [[0.52, -2.36], [0.4, -2.3], [0.34, -2.48], [0.2, -2.36], [0.08, -2.52], [-0.06, -2.38], [-0.2, -2.52], [-0.32, -2.36], [-0.44, -2.48], [-0.54, -2.28]].forEach((p) => c.lineTo(...p)); c.lineTo(-0.57, -2.1); c.closePath(); c.moveTo(0.05, -2.84); c.lineTo(0.12, -3.0); c.lineTo(0.18, -2.83); }), '#a07a4a', { tex: (c) => gloss(c, -0.2, -2.7, 0.14, 0.04, 0.3) }),
  topTex: (c) => { c.beginPath(); c.ellipse(0, -1.2, 0.2, 0.12, 0, 0, 7); c.fillStyle = '#2f8a4a'; c.fill(); c.beginPath(); c.arc(0.2, -1.32, 0.07, 0, 7); c.fill(); for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-0.1 + k * 0.1, -1.32); c.lineTo(-0.06 + k * 0.1, -1.4); c.lineTo(-0.02 + k * 0.1, -1.32); c.fillStyle = '#f2c52a'; c.fill(); } dot(c, 0.22, -1.34, 0.015, '#fff'); },
};

// Ліна з предметами: гребінець-мікрофон, флаєр, віник, тарілки, пензлик із палітрою, зошит
const micBrush = (R, [x, y], s) => { part(R, T([[x, y + 0.08], [x - s * 0.02, y - 0.22]], 0.07), '#e8357a', { k: 0.3, lw: 0.7 }); part(R, P((c) => c.ellipse(x - s * 0.03, y - 0.32, 0.09, 0.12, 0, 0, 7)), '#f07aa8', { k: 0.3, lw: 0.7, tex: (c) => { for (let k = 0; k < 6; k++) dot(c, x - s * 0.03 + ((k % 2) - 0.5) * 0.06, y - 0.4 + Math.floor(k / 2) * 0.06, 0.014, '#2a1d17'); } }); };
const flyerP = (col, label) => (R, [x, y], s) => part(R, P((c) => { c.save(); c.translate(x + s * 0.05, y - 0.32); c.rotate(s * 0.12); c.roundRect(-0.2, -0.26, 0.4, 0.52, 0.03); c.restore(); }), '#fbf8f0', { k: 0.3, lw: 0.8, tex: (c) => { c.save(); c.translate(x + s * 0.05, y - 0.32); c.rotate(s * 0.12); c.fillStyle = col; c.fillRect(-0.2, -0.26, 0.4, 0.13); c.beginPath(); c.arc(0, 0.04, 0.1, 0, 7); c.fill(); c.fillStyle = '#2a1d17'; c.font = '900 0.07px Montserrat, Inter, sans-serif'; c.textAlign = 'center'; c.fillText(label, 0, 0.21); c.restore(); } });
const broomP = (R, [x, y], s) => { part(R, T([[x + s * 0.02, y - 0.55], [x + s * 0.12, y + 1.0]], 0.045), '#c8964a', { k: 0.3, lw: 0.7 }); part(R, P((c) => { c.moveTo(x + s * 0.02, y + 0.9); c.lineTo(x + s * 0.24, y + 0.9); c.lineTo(x + s * 0.34, y + 1.1); c.lineTo(x - s * 0.08, y + 1.1); c.closePath(); }), '#e8c25a', { k: 0.4, lw: 0.7, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 5; k++) { cc.moveTo(x + s * (0.04 + k * 0.05), y + 0.92); cc.lineTo(x + s * (-0.04 + k * 0.08), y + 1.08); } }, 0.35) }); };
const platesP = (R, [x, y], s) => { for (let k = 0; k < 4; k++) part(R, P((c) => c.ellipse(x - s * 0.3, y - 0.02 - k * 0.07, 0.3, 0.06, 0, 0, 7)), k % 2 ? '#8ac0d8' : '#fbf8f0', { k: 0.3, lw: 0.7 }); };
const paletteP = (R, [x, y], s) => part(R, P((c) => c.ellipse(x + s * 0.1, y - 0.05, 0.24, 0.16, s * 0.3, 0, 7)), '#e8c896', { k: 0.3, lw: 0.7, tex: (c) => [['#e8357a', -0.08, -0.05], ['#2f8ab8', 0.04, -0.09], ['#f2c52a', 0.14, -0.02], ['#3ac0a0', 0.06, 0.06]].forEach(([col, dx, dy]) => dot(c, x + s * (0.1 + dx), y - 0.05 + dy, 0.035, col)) });
const bookP = (R, [x, y], s) => part(R, P((c) => { c.moveTo(x - s * 0.02, y - 0.3); c.lineTo(x - s * 0.36, y - 0.36); c.lineTo(x - s * 0.36, y + 0.02); c.lineTo(x - s * 0.02, y + 0.06); c.closePath(); }), '#fbf8f0', { k: 0.3, lw: 0.7, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 4; k++) { cc.moveTo(x - s * 0.08, y - 0.24 + k * 0.07); cc.lineTo(x - s * 0.3, y - 0.29 + k * 0.07); } }, 0.3) });
PEOPLE.linaMic = { ...PEOPLE.lina, props: { r: micBrush } };
PEOPLE.linaVolley = { ...PEOPLE.lina, props: { r: flyerP('#f07a3a', 'ВОЛЕЙБОЛ') } };
PEOPLE.linaSing = { ...PEOPLE.lina, props: { r: flyerP('#8a5ad0', 'ВОКАЛ') } };
PEOPLE.linaBroom = { ...PEOPLE.lina, props: { r: broomP } };
PEOPLE.linaPlates = { ...PEOPLE.lina, props: { r: platesP } };
PEOPLE.linaPaint = { ...PEOPLE.lina, props: { r: (R, [x, y], s) => part(R, T([[x, y + 0.05], [x + s * 0.12, y - 0.32]], 0.04), '#c8964a', { k: 0.3, lw: 0.6, tex: (c) => dot(c, x + s * 0.12, y - 0.33, 0.04, '#e8357a') }), l: paletteP } };
PEOPLE.linaBook = { ...PEOPLE.lina, props: { r: bookP } };
PEOPLE.linaPoster = { ...PEOPLE.lina, props: { r: (R, [x, y], s) => part(R, T([[x, y + 0.02], [x + s * 0.02, y - 0.12]], 0.05), '#d8d8d8', { k: 0.3, lw: 0.6 }) } };
PEOPLE.momPhone = { ...PEOPLE.wife, props: { r: (R, [x, y], s) => part(R, P((c) => c.roundRect(x - 0.06, y - 0.22, 0.13, 0.22, 0.03)), '#1e1e22', { k: 0.3, tex: (c) => { c.fillStyle = '#7ab8f0'; c.fillRect(x - 0.045, y - 0.2, 0.1, 0.18); } }) } };
PEOPLE.dadPhone = { ...PEOPLE.shopperHome, props: PEOPLE.momPhone.props };

// [Р9] «Ожили»: Марко (11), прапрадід-козак, лицар, печерна людина, римлянин
const glasses = (R, col = '#2a2a32') => { for (const s of [-1, 1]) { R.g.beginPath(); R.g.arc(s * 0.19, -2.09, 0.11, 0, 7); R.g.strokeStyle = col; R.g.lineWidth = LW * 1.0; R.g.stroke(); R.g.fillStyle = 'rgba(200,225,255,0.15)'; R.g.fill(); } R.g.beginPath(); R.g.moveTo(-0.08, -2.1); R.g.quadraticCurveTo(0, -2.15, 0.08, -2.1); R.g.stroke(); };
PEOPLE.marko = {
  skin: SKIN.light, brow: '#6a3a1a', hairCol: '#8a4a22', legs: '#3a4a62', shoe: '#e8e8e8', top: '#e0a030', bottom: -0.8, blushK: 1.3, freckles: true,
  arms: { l: 'down', r: 'down' }, mustache: (R) => glasses(R),
  hairFront: (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.66, -2.88, 0, -2.86); c.quadraticCurveTo(0.66, -2.88, 0.57, -2.1); [[0.52, -2.36], [0.4, -2.3], [0.34, -2.5], [0.18, -2.38], [0.06, -2.56], [-0.1, -2.4], [-0.24, -2.54], [-0.36, -2.38], [-0.48, -2.46], [-0.55, -2.28]].forEach((p) => c.lineTo(...p)); c.closePath(); c.moveTo(-0.05, -2.86); c.quadraticCurveTo(0.1, -3.1, 0.2, -2.85); }), '#8a4a22', { tex: (c) => gloss(c, -0.2, -2.7, 0.14, 0.04, 0.3) }),
  topTex: (c) => { ln(c, (cc) => { cc.moveTo(-0.14, -1.76); cc.lineTo(-0.12, -1.45); cc.moveTo(0.14, -1.76); cc.lineTo(0.12, -1.45); cc.roundRect(-0.26, -1.15, 0.52, 0.24, 0.05); }, 0.5); c.fillStyle = '#2a2a32'; c.beginPath(); c.arc(0, -1.35, 0.09, 0, 7); c.fill(); c.fillStyle = '#e0a030'; c.beginPath(); c.arc(0, -1.35, 0.05, 0, 7); c.fill(); c.strokeStyle = '#2a2a32'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.06, -1.29); c.lineTo(0.13, -1.21); c.stroke(); },
};
const noteP = (R, [x, y], s) => part(R, P((c) => c.roundRect(x - s * 0.02 - 0.16, y - 0.42, 0.32, 0.42, 0.03)), '#f4e8c0', { k: 0.3, lw: 0.8, tex: (c) => { c.fillStyle = '#c8302a'; c.fillRect(x - s * 0.02 - 0.16, y - 0.42, 0.32, 0.07); ln(c, (cc) => { for (let k = 0; k < 4; k++) { cc.moveTo(x - s * 0.02 - 0.11, y - 0.28 + k * 0.06); cc.lineTo(x - s * 0.02 + 0.11, y - 0.28 + k * 0.06); } }, 0.3); } });
PEOPLE.markoNote = { ...PEOPLE.marko, props: { r: noteP } };
PEOPLE.kozak = {
  skin: SKIN.mid, brow: '#3a2a1a', hairCol: '#3a2a1a', legs: '#c8302a', shoe: '#6a3a1a', boots: { top: -0.5, c: '#6a3a1a' }, top: '#f4efe4', bottom: -0.8, flare: 0.5, blushK: 1.1,
  arms: { l: 'hip', r: 'hold' },
  hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.57, -2.15); c.quadraticCurveTo(-0.6, -2.82, 0, -2.8); c.quadraticCurveTo(0.6, -2.82, 0.57, -2.15); c.quadraticCurveTo(0.3, -2.45, 0, -2.45); c.quadraticCurveTo(-0.3, -2.45, -0.57, -2.15); c.closePath(); }), SKIN.mid, { k: 0.4, lw: 0.7, tex: (c) => gloss(c, -0.15, -2.66, 0.16, 0.04, 0.4) }); part(R, P((c) => { c.moveTo(-0.05, -2.8); c.quadraticCurveTo(-0.35, -3.05, -0.55, -2.7); c.quadraticCurveTo(-0.6, -2.5, -0.5, -2.4); c.quadraticCurveTo(-0.45, -2.62, -0.3, -2.76); c.quadraticCurveTo(-0.15, -2.85, 0.08, -2.78); c.closePath(); }), '#3a2a1a', { k: 0.4 }); },
  mustache: (R) => { for (const s of [-1, 1]) part(R, P((c) => { c.moveTo(0, -1.94); c.quadraticCurveTo(s * 0.2, -2.02, s * 0.3, -1.9); c.quadraticCurveTo(s * 0.42, -1.75, s * 0.4, -1.6); c.quadraticCurveTo(s * 0.32, -1.78, s * 0.18, -1.86); c.quadraticCurveTo(s * 0.08, -1.9, 0, -1.88); c.closePath(); }), '#3a2a1a', { k: 0.4, lw: 0.7 }); },
  topTex: (c) => { for (let k = 0; k < 6; k++) { const y = -1.7 + k * 0.08; c.fillStyle = k % 2 ? '#2a2a32' : '#c8302a'; c.fillRect(-0.07, y, 0.14, 0.04); } for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#c8302a' : '#2a2a32'; c.beginPath(); c.moveTo(s * 0.45, -1.6 + k * 0.1); c.lineTo(s * 0.5, -1.55 + k * 0.1); c.lineTo(s * 0.45, -1.5 + k * 0.1); c.lineTo(s * 0.4, -1.55 + k * 0.1); c.fill(); } c.fillStyle = '#2f6ab8'; c.fillRect(-0.55, -0.98, 1.1, 0.14); },
  props: { r: (R, [x, y], s) => { part(R, P((c) => c.roundRect(x - 0.11, y - 0.26, 0.22, 0.26, 0.04)), '#e8e2d4', { k: 0.3, lw: 0.7, tex: (c) => { c.fillStyle = '#8a5a32'; c.fillRect(x - 0.09, y - 0.24, 0.18, 0.05); } }); part(R, P((c) => c.arc(x + s * 0.14, y - 0.13, 0.06, 0, 7)), '#e8e2d4', { k: 0.3, lw: 0.6 }); } },
};
PEOPLE.knight = {
  skin: SKIN.light, brow: '#5a4030', hairCol: '#5a4030', legs: '#9aa0aa', shoe: '#6a707a', top: '#a8aeb8', bottom: -0.82, blushK: 1.0,
  arms: { l: 'down', r: 'hold' }, sleeve: '#9aa0aa',
  hat: (R) => { part(R, P((c) => { c.moveTo(-0.62, -1.95); c.quadraticCurveTo(-0.7, -3.0, 0, -2.98); c.quadraticCurveTo(0.7, -3.0, 0.62, -1.95); c.lineTo(0.48, -1.95); c.lineTo(0.48, -2.42); c.lineTo(-0.48, -2.42); c.lineTo(-0.48, -1.95); c.closePath(); }), '#b8bec8', { tex: (c) => { gloss(c, -0.25, -2.8, 0.2, 0.05, 0.6); ln(c, (cc) => { cc.moveTo(0, -2.98); cc.lineTo(0, -2.42); }, 0.5); } }); part(R, P((c) => { c.moveTo(0.05, -2.98); c.quadraticCurveTo(0.5, -3.35, 0.8, -3.0); c.quadraticCurveTo(0.45, -3.1, 0.1, -2.9); c.closePath(); }), '#c8302a', { k: 0.4 }); },
  topTex: (c) => { c.fillStyle = '#f4f0e4'; c.fillRect(-0.32, -1.6, 0.64, 0.62); c.fillStyle = '#c8302a'; c.fillRect(-0.06, -1.55, 0.12, 0.52); c.fillRect(-0.24, -1.38, 0.48, 0.1); },
  props: { r: (R, [x, y], s) => { part(R, P((c) => c.roundRect(x - 0.1, y - 0.22, 0.2, 0.24, 0.03)), '#fbf8f0', { k: 0.3, lw: 0.7, tex: (c) => { c.fillStyle = '#6a3a1a'; c.fillRect(x - 0.1, y - 0.12, 0.2, 0.06); } }); } },
};
PEOPLE.caveman = {
  skin: SKIN.tan, brow: '#2a1a10', hairCol: '#2a1a10', legs: SKIN.tan, shoe: SKIN.tan, top: '#a8743a', bottom: -0.7, flare: 0.5, blushK: 1.0, stubble: 'rgba(40,25,15,0.6)',
  arms: { l: 'down', r: 'up' },
  hairFront: (R) => part(R, P((c) => { c.moveTo(-0.66, -1.8); c.quadraticCurveTo(-0.8, -3.0, 0, -2.95); c.quadraticCurveTo(0.8, -3.0, 0.66, -1.8); c.lineTo(0.55, -2.1); c.lineTo(0.5, -2.35); [[0.35, -2.42], [0.2, -2.32], [0.05, -2.46], [-0.12, -2.34], [-0.28, -2.46], [-0.45, -2.32]].forEach((p) => c.lineTo(...p)); c.lineTo(-0.55, -2.1); c.closePath(); }), '#2a1a10', { tex: (c) => ln(c, (cc) => { for (let k = 0; k < 5; k++) { cc.moveTo(-0.5 + k * 0.25, -2.85); cc.lineTo(-0.45 + k * 0.25, -2.6); } }, 0.35) }),
  topTex: (c) => { for (let k = 0; k < 10; k++) dot(c, -0.4 + (k % 5) * 0.2, -1.4 + Math.floor(k / 5) * 0.35, 0.05, '#6a4420'); },
  props: { r: (R, [x, y], s) => part(R, P((c) => { c.moveTo(x - 0.04, y + 0.1); c.lineTo(x + 0.04, y + 0.1); c.lineTo(x + s * 0.12, y - 0.6); c.quadraticCurveTo(x + s * 0.02, y - 0.75, x - s * 0.1, y - 0.6); c.closePath(); }), '#8a5a32', { k: 0.4 }) },
};
PEOPLE.roman = {
  skin: SKIN.mid, brow: '#3a2414', hairCol: '#3a2414', legs: SKIN.mid, shoe: '#8a5a32', top: '#f4efe4', bottom: -0.55, flare: 0.62, blushK: 1.0,
  arms: { l: 'down', r: 'out' },
  hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.1); [[0.45, -2.42], [0.25, -2.4], [0.05, -2.44], [-0.15, -2.4], [-0.35, -2.44], [-0.5, -2.3]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#3a2414', {}); for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.15); part(R, P((c) => c.ellipse(Math.cos(a) * 0.6, -2.4 + Math.sin(a) * 0.42, 0.09, 0.04, a + 1.6, 0, 7)), '#5a9a3a', { k: 0.3, lw: 0.5 }); } },
  topTex: (c) => { c.fillStyle = '#a8302a'; c.beginPath(); c.moveTo(0.3, -1.76); c.quadraticCurveTo(-0.1, -1.2, -0.45, -0.6); c.lineTo(-0.25, -0.58); c.quadraticCurveTo(0.05, -1.15, 0.42, -1.7); c.fill(); ln(c, (cc) => { cc.moveTo(-0.2, -1.6); cc.quadraticCurveTo(0, -1.2, 0.2, -0.7); }, 0.35); },
};

// [Р9] «Капусточка»: Валєрчік (болотяний велетень), щур-кухар Тьоп, кролик Петрик, снігова принцеса Сніжана — власні персонажі
PEOPLE.valerchik = {
  skin: '#9ac46a', brow: '#5a3a1a', hairCol: '#6a4422', legs: '#3a5a8a', shoe: '#5a3a1a', boots: { top: -0.45, c: '#5a3a1a' }, top: '#c8483a', bottom: -0.86, flare: 0.5, blushK: 1.0, blushCol: '#d88a6a',
  arms: { l: 'down', r: 'down' },
  hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.6, -2.3); c.quadraticCurveTo(-0.66, -2.86, 0, -2.84); c.quadraticCurveTo(0.66, -2.86, 0.6, -2.3); c.quadraticCurveTo(0.45, -2.55, 0, -2.55); c.quadraticCurveTo(-0.45, -2.55, -0.6, -2.3); c.closePath(); }), '#5a7a3a', { tex: (c) => { for (let k = 0; k < 6; k++) dot(c, -0.45 + k * 0.18, -2.7 + (k % 2) * 0.06, 0.05, '#7aa04a'); } }); part(R, P((c) => { c.moveTo(0.18, -2.84); c.lineTo(0.22, -3.05); c.lineTo(0.3, -3.05); c.lineTo(0.32, -2.82); c.closePath(); }), '#f4efe0', { k: 0.4, lw: 0.6 }); part(R, P((c) => c.ellipse(0.26, -3.08, 0.17, 0.09, 0, Math.PI, 0)), '#d8302a', { k: 0.4, lw: 0.6, tex: (c) => { dot(c, 0.2, -3.12, 0.025, '#fff'); dot(c, 0.32, -3.11, 0.02, '#fff'); } }); },
  mustache: (R) => part(R, P((c) => { c.moveTo(-0.5, -2.05); c.quadraticCurveTo(-0.55, -1.55, 0, -1.45); c.quadraticCurveTo(0.55, -1.55, 0.5, -2.05); c.quadraticCurveTo(0.3, -1.8, 0.16, -1.9); c.quadraticCurveTo(0, -1.98, -0.16, -1.9); c.quadraticCurveTo(-0.3, -1.8, -0.5, -2.05); c.closePath(); }), '#6a4422', { k: 0.4, tex: (c) => ln(c, (cc) => { cc.moveTo(-0.2, -1.7); cc.lineTo(-0.15, -1.55); cc.moveTo(0.2, -1.7); cc.lineTo(0.15, -1.55); }, 0.35) }),
  topTex: (c) => { c.strokeStyle = 'rgba(40,20,20,0.35)'; c.lineWidth = 0.04; for (let k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(k * 0.1, -1.8); c.lineTo(k * 0.1, -0.8); c.stroke(); c.beginPath(); c.moveTo(-0.6, -1.7 + (k + 6) * 0.08); c.lineTo(0.6, -1.7 + (k + 6) * 0.08); c.stroke(); } c.fillStyle = '#3a5a8a'; c.fillRect(-0.32, -1.3, 0.64, 0.5); c.fillRect(-0.3, -1.78, 0.08, 0.5); c.fillRect(0.22, -1.78, 0.08, 0.5); dot(c, -0.26, -1.3, 0.035, '#e0b23a'); dot(c, 0.26, -1.3, 0.035, '#e0b23a'); },
};
PEOPLE.valerchikSpoon = { ...PEOPLE.valerchik, props: { r: (R, [x, y], s) => { part(R, T([[x, y + 0.1], [x + s * 0.05, y - 0.55]], 0.05), '#c8964a', { k: 0.3, lw: 0.6 }); part(R, P((c) => c.ellipse(x + s * 0.06, y - 0.62, 0.08, 0.1, 0, 0, 7)), '#c8964a', { k: 0.3, lw: 0.6 }); } } };
PEOPLE.tiop = {
  skin: '#a8a4b0', brow: '#5a5660', hairCol: '#a8a4b0', legs: '#5a5660', shoe: '#e8a0a8', top: '#f4f4f0', bottom: -0.78, blushCol: '#e88a9a', blushK: 1.4,
  arms: { l: 'hip', r: 'down' },
  hairBack: (R) => { for (const s of [-1, 1]) part(R, P((c) => c.arc(s * 0.58, -2.65, 0.26, 0, 7)), '#a8a4b0', { k: 0.5, tex: (c) => dot(c, s * 0.58, -2.65, 0.15, '#f0a8b8') }); },
  hat: (R) => part(R, P((c) => { c.moveTo(-0.42, -2.55); c.lineTo(-0.38, -2.8); c.quadraticCurveTo(-0.6, -3.15, -0.25, -3.3); c.quadraticCurveTo(0, -3.5, 0.25, -3.3); c.quadraticCurveTo(0.6, -3.15, 0.38, -2.8); c.lineTo(0.42, -2.55); c.closePath(); }), '#fbfbf6', { tex: (c) => ln(c, (cc) => { cc.moveTo(-0.4, -2.75); cc.lineTo(0.4, -2.75); cc.moveTo(-0.12, -3.05); cc.lineTo(-0.1, -2.8); cc.moveTo(0.12, -3.05); cc.lineTo(0.1, -2.8); }, 0.35) }),
  mustache: (R) => { part(R, P((c) => c.ellipse(0, -1.98, 0.07, 0.05, 0, 0, 7)), '#e8708a', { k: 0.3, lw: 0.6 }); ln(R.g, (cc) => { for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { cc.moveTo(s * 0.12, -1.96 + k * 0.03); cc.lineTo(s * 0.42, -1.98 + k * 0.08); } }, 0.3); },
  topTex: (c) => { c.fillStyle = '#d8302a'; for (let k = 0; k < 5; k++) c.fillRect(-0.32, -1.4 + k * 0.12, 0.64, 0.05); ln(c, (cc) => cc.roundRect(-0.34, -1.45, 0.68, 0.62, 0.06), 0.4); },
  back: (R) => part(R, P((c) => { c.moveTo(0.35, -0.9); c.quadraticCurveTo(0.9, -0.8, 0.85, -0.3); c.quadraticCurveTo(0.8, -0.1, 0.95, 0.0); c.quadraticCurveTo(0.7, 0.0, 0.75, -0.3); c.quadraticCurveTo(0.8, -0.7, 0.35, -0.82); c.closePath(); }), '#e8a0b0', { k: 0.4 }),
};
PEOPLE.tiopNote = { ...PEOPLE.tiop, props: { r: (R, [x, y], s) => part(R, P((c) => c.roundRect(x - 0.15, y - 0.4, 0.3, 0.38, 0.03)), '#f4e8c0', { k: 0.3, lw: 0.7, tex: (c) => ln(c, (cc) => { for (let k = 0; k < 4; k++) { cc.moveTo(x - 0.1, y - 0.3 + k * 0.07); cc.lineTo(x + 0.1, y - 0.3 + k * 0.07); } }, 0.3) }) } };
PEOPLE.petryk = {
  skin: '#eae4dc', brow: '#8a7a6a', hairCol: '#eae4dc', legs: '#eae4dc', shoe: '#eae4dc', top: '#f08a3a', bottom: -0.78, blushCol: '#f0a0b0', blushK: 1.5,
  arms: { l: 'down', r: 'down' },
  hairBack: (R) => { for (const s of [-1, 1]) part(R, P((c) => c.ellipse(s * 0.26, -3.15, 0.15, 0.48, s * 0.12, 0, 7)), '#eae4dc', { k: 0.5, tex: (c) => softDot(c, s * 0.26, -3.15, 0.12, '#f4a8b8', 0.9) }); },
  mustache: (R) => { part(R, P((c) => { c.moveTo(-0.07, -1.95); c.lineTo(0.07, -1.95); c.lineTo(0.07, -1.82); c.lineTo(-0.07, -1.82); c.closePath(); }), '#ffffff', { k: 0.3, lw: 0.6, tex: (c) => ln(c, (cc) => { cc.moveTo(0, -1.95); cc.lineTo(0, -1.82); }, 0.3) }); part(R, P((c) => c.ellipse(0, -2.0, 0.06, 0.04, 0, 0, 7)), '#f07a9a', { k: 0.3, lw: 0.5 }); },
  topTex: (c) => { ln(c, (cc) => { cc.moveTo(-0.14, -1.76); cc.lineTo(-0.12, -1.45); cc.moveTo(0.14, -1.76); cc.lineTo(0.12, -1.45); cc.roundRect(-0.26, -1.15, 0.52, 0.24, 0.05); }, 0.5); c.fillStyle = '#3a8a3a'; c.beginPath(); c.arc(0, -1.35, 0.1, 0, 7); c.fill(); c.fillStyle = '#7ac04a'; c.beginPath(); c.arc(0, -1.35, 0.06, 0, 7); c.fill(); },
};
PEOPLE.snizhana = {
  skin: SKIN.light, brow: '#2a1a10', hairCol: '#2a1a10', legs: '#e8f0fa', shoe: '#8ab0e0', top: '#c8b8f0', bottom: -0.5, flare: 0.66, blushK: 1.2,
  arms: { l: 'down', r: 'out' },
  hairFront: (R) => { part(R, P((c) => { c.moveTo(-0.62, -1.85); c.quadraticCurveTo(-0.7, -2.85, 0, -2.82); c.quadraticCurveTo(0.7, -2.85, 0.62, -1.85); c.lineTo(0.48, -1.85); c.quadraticCurveTo(0.5, -2.35, 0.2, -2.45); c.lineTo(-0.2, -2.45); c.quadraticCurveTo(-0.5, -2.35, -0.48, -1.85); c.closePath(); }), '#2a1a10', { tex: (c) => gloss(c, -0.25, -2.66, 0.16, 0.04, 0.4) }); part(R, P((c) => { c.moveTo(-0.42, -2.72); [[-0.32, -3.05], [-0.2, -2.8], [0, -3.2], [0.2, -2.8], [0.32, -3.05], [0.42, -2.72]].forEach((p) => c.lineTo(...p)); c.closePath(); }), '#e4f0ff', { k: 0.3, lw: 0.7, tex: (c) => { dot(c, 0, -2.95, 0.05, '#7ac0f0'); dot(c, -0.28, -2.86, 0.03, '#7ac0f0'); dot(c, 0.28, -2.86, 0.03, '#7ac0f0'); } }); },
  topTex: (c) => { const flake = (x, y, r) => ln(c, (cc) => { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; cc.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); cc.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } }, 0.35, '#ffffff'); [[-0.25, -1.4, 0.08], [0.2, -1.2, 0.1], [-0.1, -0.9, 0.07], [0.32, -0.75, 0.08], [-0.4, -0.65, 0.07]].forEach((f) => flake(...f)); c.fillStyle = '#f4f8ff'; c.fillRect(-0.6, -0.62, 1.2, 0.1); },
};
// Кіра — світлі кучері; Міра — блондинка з хвостиками
const KIRA_H = '#e6bf6a', MIRA_H = '#f2d888';
PEOPLE.kira.skin = SKIN.light; PEOPLE.kira.legs = SKIN.light; PEOPLE.kira.brow = '#b08848'; PEOPLE.kira.hairCol = KIRA_H;
PEOPLE.kira.hairBack = (R) => { for (let k = 0; k <= 12; k++) { const a = Math.PI * (0.95 + k * 1.1 / 12), x = Math.cos(a) * 0.64, y = -2.32 + Math.sin(a) * 0.52; part(R, P((c) => c.arc(x, y, 0.14, 0, 7)), KIRA_H, { k: 0.5, lw: 0.7 }); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) part(R, P((c) => c.arc(s * (0.64 + (k % 2) * 0.05), -2.15 + k * 0.15, 0.11, 0, 7)), KIRA_H, { k: 0.5, lw: 0.7 }); };
PEOPLE.kira.hairFront = (R) => { part(R, P((c) => { c.moveTo(-0.57, -2.15); c.quadraticCurveTo(-0.62, -2.8, 0, -2.8); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.15); c.lineTo(0.5, -2.45); c.lineTo(-0.5, -2.45); c.closePath(); }), KIRA_H, { lw: 0.6 }); [[-0.46, -2.42], [-0.26, -2.47], [-0.06, -2.44], [0.14, -2.48], [0.34, -2.44], [0.5, -2.36], [-0.56, -2.25], [0.58, -2.2]].forEach(([x, y]) => part(R, P((c) => c.arc(x, y, 0.105, 0, 7)), KIRA_H, { k: 0.4, lw: 0.6, tex: (c) => ln(c, (cc) => { cc.arc(x, y, 0.06, 0.5, 3.6); }, 0.35) })); [[-0.3, -2.68], [0.0, -2.74], [0.3, -2.68]].forEach(([x, y]) => part(R, P((c) => c.arc(x, y, 0.12, 0, 7)), KIRA_H, { k: 0.4, lw: 0.6, tex: (c) => gloss(c, x - 0.04, y - 0.04, 0.05, 0.02, 0.35) })); badge(R, (c) => c.arc(0.42, -2.62, 0.07, 0, 7), '#e8357a', { lw: 0.6 }); };
PEOPLE.mira.skin = SKIN.light; PEOPLE.mira.legs = SKIN.light; PEOPLE.mira.brow = '#c8a060'; PEOPLE.mira.hairCol = MIRA_H;
PEOPLE.mira.hairBack = (R) => { for (const s of [-1, 1]) { part(R, P((c) => c.ellipse(s * 0.7, -2.28, 0.15, 0.27, s * 0.45, 0, 7)), MIRA_H, { k: 0.5, tex: (c) => ln(c, (cc) => { cc.moveTo(s * 0.64, -2.4); cc.quadraticCurveTo(s * 0.74, -2.26, s * 0.68, -2.1); }, 0.45) }); badge(R, (c) => c.arc(s * 0.57, -2.4, 0.05, 0, 7), '#2f8ab8', { lw: 0.6 }); } };
PEOPLE.mira.hairFront = (R) => part(R, P((c) => { c.moveTo(-0.57, -2.1); c.quadraticCurveTo(-0.62, -2.8, 0, -2.78); c.quadraticCurveTo(0.62, -2.8, 0.57, -2.1); c.quadraticCurveTo(0.52, -2.4, 0.3, -2.42); c.lineTo(-0.3, -2.42); c.quadraticCurveTo(-0.52, -2.4, -0.57, -2.1); c.closePath(); }), MIRA_H, { tex: (c) => { gloss(c, -0.2, -2.66, 0.16, 0.04, 0.5); ln(c, (cc) => { for (const x of [-0.25, -0.08, 0.1, 0.27]) { cc.moveTo(x, -2.66); cc.lineTo(x * 1.1, -2.4); } }, 0.3); } });
