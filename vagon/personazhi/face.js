// Обличчя-декаль: canvas 1024², координати голови: x,y ∈ [-0.5, 0.5] (u = x + 0.5, v = y + 0.5).
// Носа немає. Очі Ø 0.17 H, райдужка 0.65, зіниця 0.35, відблиск угорі праворуч.

export const IR = {
  1: '#784e28', 2: '#4a7ab8', 3: '#4f8a4a', 4: '#7a8288', 5: '#9a7a3a', 6: '#3a2a22',
};
const INK = '#2a1d17';
const BLUSH = '#f0aaa0';

export const EXPRESSIONS = [
  'нейтральна', 'усмішка', 'радість', 'регіт', 'хитрість', 'подив', 'шок', 'страх', 'гнів',
  'смуток', 'скепсис', 'втома', 'сон', 'провина', 'закоханість', 'серця', 'блюдця',
];

// Параметри виразу:
// eye: open | happy | squeeze | closed | hearts | saucer
// lid: верхня повіка 0..1 (частка ока, що закрита), lidTilt: нахил повіки (+ зовнішній край нижче)
// irisK: масштаб райдужки, gaze: [dx, dy] у частках радіуса ока
// brow: [dy, tilt] (tilt > 0 — внутрішні кінці вгору), browAsym: dy для правої (екранної) брови
// mouth: neutral | smile | grin | laugh | smirk | o | bigO | wavy | frown | flat | sleep | angry
// blush: 0..1, sweat, tear, bags
const EX = {
  'нейтральна':  { eye: 'open', brow: [0, 0], mouth: 'neutral', blush: 0.35 },
  'усмішка':     { eye: 'open', lowLid: 0.18, brow: [0.01, 0.05], mouth: 'smile', blush: 0.5 },
  'радість':     { eye: 'happy', brow: [0.035, 0.1], mouth: 'grin', blush: 0.75 },
  'регіт':       { eye: 'squeeze', brow: [0.04, 0.15], mouth: 'laugh', blush: 0.85, tear: true },
  'хитрість':    { eye: 'open', lid: 0.45, lidTilt: -0.15, gaze: [0.25, 0], brow: [-0.01, -0.12], browAsym: 0.035, mouth: 'smirk', blush: 0.3 },
  'подив':       { eye: 'open', irisK: 0.8, brow: [0.06, 0.05], mouth: 'o', blush: 0.3 },
  'шок':         { eye: 'open', irisK: 0.55, pupilK: 0.5, brow: [0.09, 0.1], mouth: 'bigO', blush: 0.1, sweat: true },
  'страх':       { eye: 'open', irisK: 0.7, gaze: [-0.2, 0], brow: [0.05, 0.3], mouth: 'wavy', blush: 0.1, sweat: true },
  'гнів':        { eye: 'open', lid: 0.35, lidTilt: 0.35, brow: [-0.035, -0.4], mouth: 'angry', blush: 0.55 },
  'смуток':      { eye: 'open', lid: 0.3, lidTilt: -0.35, gaze: [0, -0.25], brow: [0.02, 0.35], mouth: 'frown', blush: 0.3, tear: true },
  'скепсис':     { eye: 'open', lid: 0.4, gaze: [0.3, 0], brow: [-0.015, -0.05], browAsym: 0.05, mouth: 'flat', blush: 0.2 },
  'втома':       { eye: 'open', lid: 0.55, gaze: [0, -0.2], brow: [-0.01, 0.12], mouth: 'flat', blush: 0.15, bags: true },
  'сон':         { eye: 'closed', brow: [-0.005, 0.05], mouth: 'sleep', blush: 0.4 },
  'провина':     { eye: 'open', lid: 0.2, gaze: [-0.35, -0.35], brow: [0.02, 0.3], mouth: 'wavy', blush: 0.9 },
  'закоханість': { eye: 'open', lid: 0.38, lowLid: 0.15, gaze: [0, 0.1], brow: [0.02, 0.15], mouth: 'smile', blush: 1.0 },
  'серця':       { eye: 'hearts', brow: [0.04, 0.1], mouth: 'grin', blush: 1.0 },
  'блюдця':      { eye: 'saucer', brow: [0.07, 0.08], mouth: 'o', blush: 0.2 },
  // службові для губ під репліку
  'мова':        { eye: 'open', lowLid: 0.12, brow: [0.02, 0.08], mouth: 'o', blush: 0.6 },
  'мова2':       { eye: 'open', lowLid: 0.12, brow: [0.02, 0.08], mouth: 'smile', blush: 0.6 },
};

const S = 1024;
const P = (x, y) => [(x + 0.5) * S, (0.5 - y) * S];
const U = (d) => d * S;

function eyeLayout(ps) {
  if (ps === 2) return { y: -0.05, dx: 0.19 };
  if (ps === 3) return { y: 0.0, dx: 0.15 };
  return { y: -0.025, dx: 0.17 };
}

const LW = U(0.013); // внутрішні лінії: 60 % контуру

export function drawFace(canvas, spec, exprName, opts = {}) {
  let e = EX[exprName] || EX['нейтральна'];
  if (opts.blink && ['open', 'saucer'].includes(e.eye)) e = { ...e, eye: 'closed', lid: 0, lowLid: 0 };
  const ctx = canvas.getContext('2d');
  canvas.width = S; canvas.height = S;
  ctx.clearRect(0, 0, S, S);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = eyeLayout(spec.ps || 1);

  // Рум'янець і веснянки — під усім
  if (e.blush > 0) {
    for (const s of [-1, 1]) {
      const [cx, cy] = P(s * (L.dx + 0.09), L.y - 0.13);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, U(0.085));
      g.addColorStop(0, hexA(BLUSH, 0.75 * e.blush));
      g.addColorStop(1, hexA(BLUSH, 0));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(cx, cy, U(0.1), U(0.065), 0, 0, 7); ctx.fill();
    }
  }
  if (spec.freckles) {
    ctx.fillStyle = hexA('#b8693e', 0.75);
    const pts = [[-0.05, -0.02], [0.0, -0.05], [0.05, 0.0], [-0.03, -0.07], [0.04, -0.06], [0.07, -0.03]];
    for (const s of [-1, 1]) for (const [px, py] of pts) {
      const [cx, cy] = P(s * (L.dx + 0.04 + px), L.y - 0.1 + py);
      ctx.beginPath(); ctx.arc(cx, cy, U(0.009), 0, 7); ctx.fill();
    }
  }
  if (spec.stubble) {
    ctx.fillStyle = hexA('#5a4030', 0.18);
    for (let i = 0; i < 260; i++) {
      const a = Math.PI * (0.15 + 0.7 * rnd(i)), r = 0.3 + 0.17 * rnd(i + 99);
      const x = Math.cos(a) * r * 0.95, y = -Math.sin(a) * r - 0.02;
      if (y > -0.2) continue;
      const [cx, cy] = P(x, y);
      ctx.beginPath(); ctx.arc(cx, cy, U(0.004), 0, 7); ctx.fill();
    }
  }

  // Очі
  for (const side of [-1, 1]) drawEye(ctx, side, L, e, spec);

  // Брови
  for (const side of [-1, 1]) drawBrow(ctx, side, L, e, spec);

  // Рот
  drawMouth(ctx, L, e, spec);

  // Піт / сльоза
  if (e.sweat) {
    const [cx, cy] = P(L.dx + 0.17, L.y + 0.16);
    ctx.fillStyle = '#bfe3ff'; ctx.strokeStyle = INK; ctx.lineWidth = LW * 0.7;
    ctx.beginPath();
    ctx.moveTo(cx, cy - U(0.06));
    ctx.quadraticCurveTo(cx + U(0.035), cy, cx, cy + U(0.025));
    ctx.quadraticCurveTo(cx - U(0.035), cy, cx, cy - U(0.06));
    ctx.fill(); ctx.stroke();
  }
  if (e.tear) {
    for (const side of [-1, 1]) {
      if (exprName === 'смуток' && side === -1) continue;
      const [cx, cy] = P(side * (L.dx + 0.05), L.y - 0.1);
      ctx.fillStyle = '#9fd0f5'; ctx.strokeStyle = INK; ctx.lineWidth = LW * 0.6;
      ctx.beginPath(); ctx.ellipse(cx, cy, U(0.018), U(0.028), 0, 0, 7); ctx.fill(); ctx.stroke();
    }
  }
  return canvas;
}

function drawEye(ctx, side, L, e, spec) {
  const R = U(0.085);
  const [cx, cy] = P(side * L.dx, L.y);
  ctx.strokeStyle = INK; ctx.lineWidth = LW;

  if (e.eye === 'happy') { // ^ ^
    ctx.lineWidth = LW * 1.3;
    ctx.beginPath(); ctx.arc(cx, cy + R * 0.35, R * 0.7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    if (spec.lashes) lashes(ctx, cx, cy - R * 0.1, side, R * 0.8);
    return;
  }
  if (e.eye === 'squeeze') { // > <
    ctx.lineWidth = LW * 1.4;
    const d = -side; // вістря до носа
    ctx.beginPath();
    ctx.moveTo(cx - d * R * 0.6, cy - R * 0.5);
    ctx.lineTo(cx + d * R * 0.5, cy);
    ctx.lineTo(cx - d * R * 0.6, cy + R * 0.5);
    ctx.stroke();
    return;
  }
  if (e.eye === 'closed') { // сон: дуга донизу
    ctx.lineWidth = LW * 1.3;
    ctx.beginPath(); ctx.arc(cx, cy - R * 0.15, R * 0.7, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    if (spec.lashes) lashes(ctx, cx, cy + R * 0.2, side, R * 0.7, true);
    return;
  }
  if (e.eye === 'hearts') {
    ctx.fillStyle = '#d8403a'; ctx.lineWidth = LW;
    heart(ctx, cx, cy + R * 0.05, R * 1.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - R * 0.35, cy - R * 0.3, R * 0.16, 0, 7); ctx.fill();
    return;
  }

  const big = e.eye === 'saucer' ? 1.3 : 1.0;
  const r = R * big;
  // білок
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
  ctx.fillStyle = '#fbf8f2'; ctx.fill();
  ctx.clip();
  if (e.eye === 'saucer') {
    ctx.strokeStyle = hexA(INK, 0.5); ctx.lineWidth = LW * 0.5;
    for (const k of [0.75, 0.5]) { ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, 7); ctx.stroke(); }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, r * 0.13, 0, 7); ctx.fill();
  } else {
    const ik = e.irisK || 1, gz = e.gaze || [0, 0];
    const ix = cx + gz[0] * r * 0.45, iy = cy - gz[1] * r * 0.45;
    const ir = r * 0.65 * ik;
    ctx.fillStyle = IR[spec.ir || 1];
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
    // темніший обідок райдужки
    ctx.strokeStyle = hexA('#000000', 0.25); ctx.lineWidth = LW * 0.45;
    ctx.beginPath(); ctx.arc(ix, iy, ir * 0.93, 0, 7); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(ix, iy, r * 0.35 * ik * (e.pupilK || 1), 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ix + ir * 0.38, iy - ir * 0.42, ir * 0.27, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ix - ir * 0.3, iy + ir * 0.35, ir * 0.1, 0, 7); ctx.fill();
  }
  // повіки (шкіра закриває)
  const skin = spec.skinFace || '#f8d09a';
  const lid = e.lid || 0, tilt = (e.lidTilt || 0) * side * -1;
  if (lid > 0) {
    ctx.fillStyle = skin;
    const yl = cy - r + 2 * r * lid;
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.2, cy - r * 1.2);
    ctx.lineTo(cx + r * 1.2, cy - r * 1.2);
    ctx.lineTo(cx + r * 1.2, yl - tilt * r);
    ctx.lineTo(cx - r * 1.2, yl + tilt * r);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = LW;
    ctx.beginPath(); ctx.moveTo(cx - r * 1.2, yl + tilt * r); ctx.lineTo(cx + r * 1.2, yl - tilt * r); ctx.stroke();
  }
  if (e.lowLid) {
    ctx.fillStyle = skin;
    const yl = cy + r - 2 * r * e.lowLid;
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.2, cy + r * 1.2); ctx.lineTo(cx + r * 1.2, cy + r * 1.2);
    ctx.lineTo(cx + r * 1.2, yl + r * 0.15); ctx.quadraticCurveTo(cx, yl - r * 0.15, cx - r * 1.2, yl + r * 0.15);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // контур ока
  ctx.strokeStyle = INK; ctx.lineWidth = LW;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  if (lid > 0) {
    // перерисувати лінію повіки поверх контуру
    const yl = cy - r + 2 * r * lid;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r + LW / 2, 0, 7); ctx.clip();
    ctx.beginPath(); ctx.moveTo(cx - r * 1.2, yl + tilt * r); ctx.lineTo(cx + r * 1.2, yl - tilt * r);
    ctx.lineWidth = LW * 1.15; ctx.stroke(); ctx.restore();
  }
  if (e.bags) {
    ctx.strokeStyle = hexA(INK, 0.45); ctx.lineWidth = LW * 0.6;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.6, r * 0.8, Math.PI * 0.3, Math.PI * 0.7); ctx.stroke();
  }
  if (spec.lashes) {
    const yTop = lid > 0 ? cy - r + 2 * r * lid : cy - r * 0.95;
    lashes(ctx, cx, yTop, side, r);
  }
  if (spec.glasses) {
    ctx.strokeStyle = INK; ctx.lineWidth = LW * 1.1;
    if (spec.glasses === 'round') { ctx.beginPath(); ctx.arc(cx, cy, r * 1.45, 0, 7); ctx.stroke(); }
    else { roundRect(ctx, cx - r * 1.5, cy - r * 1.25, r * 3, r * 2.5, r * 0.4); ctx.stroke(); }
    if (side === 1) {
      const [bx, by] = P(0, L.y);
      ctx.beginPath(); ctx.moveTo(bx - (L.dx * S - r * 1.45), by); ctx.lineTo(bx + (L.dx * S - r * 1.45), by); ctx.stroke();
    }
  }
}

function lashes(ctx, cx, yTop, side, r, down = false) {
  ctx.strokeStyle = INK; ctx.lineWidth = LW * 0.9;
  const s = side, d = down ? 1 : -1;
  for (let i = 0; i < 3; i++) {
    const a = 0.25 + i * 0.22;
    const x0 = cx + s * r * (0.45 + i * 0.22), y0 = yTop + (down ? 0 : r * (0.05 + i * 0.12));
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + s * r * 0.28 * Math.cos(a), y0 + d * r * 0.3 * Math.sin(a + 0.6));
    ctx.stroke();
  }
}

function drawBrow(ctx, side, L, e, spec) {
  const type = spec.br || 1;
  let [dy, tilt] = e.brow;
  if (side === 1 && e.browAsym) dy += e.browAsym;
  const yC = L.y + 0.145 + dy;
  const xIn = side * (L.dx - 0.07), xOut = side * (L.dx + 0.075);
  const yIn = yC + tilt * 0.06, yOut = yC - tilt * 0.03;
  ctx.strokeStyle = spec.browColor || INK;
  ctx.fillStyle = spec.browColor || INK;
  const [ax, ay] = P(xIn, yIn), [bx, by] = P(xOut, yOut);
  const [mx, my] = P((xIn + xOut) / 2, (yIn + yOut) / 2 + (type === 3 ? 0.03 : 0.01));
  if (type === 5) { // крапки
    ctx.beginPath(); ctx.ellipse((ax + bx) / 2, (ay + by) / 2, U(0.03), U(0.02), 0, 0, 7); ctx.fill();
    return;
  }
  ctx.lineWidth = { 1: LW * 0.9, 2: LW * 1.9, 3: LW * 1.0, 4: LW * 2.4, 6: LW * 1.5 }[type] || LW;
  if (type === 6) { // навскіс: зовнішній кінець вище
    const [bx2, by2] = P(xOut, yOut + 0.03);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke();
    return;
  }
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my - U(0.012), bx, by); ctx.stroke();
  if (type === 4) { // кущисті — короткі штрихи
    ctx.lineWidth = LW * 0.7;
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 4, x = ax + (bx - ax) * t, y = ay + (by - ay) * t - U(0.012);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * U(0.012), y - U(0.022)); ctx.stroke();
    }
  }
}

function drawMouth(ctx, L, e, spec) {
  const rt = spec.rt || 1;
  const W = { 1: 0.07, 2: 0.11, 3: 0.08, 4: 0.09, 5: 0.08, 6: 0.08, 7: 0.085, 8: 0.075 }[rt];
  const y = L.y - 0.22;
  const [cx, cy] = P(0, y);
  const w = U(W);
  ctx.strokeStyle = INK; ctx.lineWidth = LW;
  const lips = rt === 3;
  const mouthFill = '#7a2a2a', tongue = '#e0726a';
  const m = e.mouth;
  const tips = () => { // Рт4 / Рт7 кінчики й ямочки
    if (rt === 4) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * w, cy); ctx.lineTo(cx + s * w * 1.18, cy - U(0.015)); ctx.stroke(); }
    if (rt === 7) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * w * 1.25, cy - U(0.01), U(0.012), Math.PI * 0.3, Math.PI * 1.1); ctx.stroke(); }
  };

  if (m === 'neutral') {
    if (rt === 8) { // котячий
      ctx.beginPath(); ctx.arc(cx - w * 0.5, cy - U(0.005), w * 0.5, 0.1, Math.PI - 0.1); ctx.arc(cx + w * 0.5, cy - U(0.005), w * 0.5, 0.1, Math.PI - 0.1); ctx.stroke();
    } else if (lips) {
      lipsShape(ctx, cx, cy, w, U(0.022), 0.25);
    } else if (rt === 6) {
      ctx.beginPath(); ctx.moveTo(cx - w, cy - U(0.01)); ctx.quadraticCurveTo(cx, cy + U(0.02), cx + w, cy + U(0.012)); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(cx - w, cy - U(0.008)); ctx.quadraticCurveTo(cx, cy + U(0.018), cx + w, cy - U(0.008)); ctx.stroke();
      tips();
    }
  } else if (m === 'smile') {
    if (lips) lipsShape(ctx, cx, cy, w * 1.15, U(0.025), 0.9);
    else { ctx.beginPath(); ctx.moveTo(cx - w * 1.15, cy - U(0.025)); ctx.quadraticCurveTo(cx, cy + U(0.05), cx + w * 1.15, cy - U(0.025)); ctx.stroke(); tips(); }
  } else if (m === 'grin' || m === 'laugh') {
    const ww = w * (m === 'laugh' ? 1.5 : 1.3), hh = U(m === 'laugh' ? 0.12 : 0.075);
    ctx.beginPath();
    ctx.moveTo(cx - ww, cy - U(0.02));
    ctx.quadraticCurveTo(cx, cy - U(0.005), cx + ww, cy - U(0.02));
    ctx.quadraticCurveTo(cx + ww * 0.8, cy + hh, cx, cy + hh);
    ctx.quadraticCurveTo(cx - ww * 0.8, cy + hh, cx - ww, cy - U(0.02));
    ctx.closePath();
    ctx.fillStyle = mouthFill; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = tongue; ctx.beginPath(); ctx.ellipse(cx, cy + hh, ww * 0.55, hh * 0.45, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbf8f2'; ctx.fillRect(cx - ww, cy - U(0.03), ww * 2, U(0.028));
    ctx.restore();
    ctx.stroke(); tips();
  } else if (m === 'smirk') {
    ctx.beginPath(); ctx.moveTo(cx - w * 0.9, cy + U(0.005)); ctx.quadraticCurveTo(cx + w * 0.2, cy + U(0.02), cx + w * 1.1, cy - U(0.035)); ctx.stroke();
    if (rt === 5) tooth(ctx, cx + w * 0.3, cy + U(0.012));
  } else if (m === 'o' || m === 'bigO') {
    const rr = U(m === 'bigO' ? 0.055 : 0.03);
    ctx.fillStyle = mouthFill;
    ctx.beginPath(); ctx.ellipse(cx, cy + rr * 0.4, rr * 0.8, rr, 0, 0, 7); ctx.fill(); ctx.stroke();
  } else if (m === 'wavy') {
    ctx.beginPath(); ctx.moveTo(cx - w, cy);
    for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(cx - w + (i - 0.5) * w / 2, cy + (i % 2 ? -1 : 1) * U(0.018), cx - w + i * w / 2, cy);
    ctx.stroke();
  } else if (m === 'frown') {
    ctx.beginPath(); ctx.moveTo(cx - w, cy + U(0.025)); ctx.quadraticCurveTo(cx, cy - U(0.035), cx + w, cy + U(0.025)); ctx.stroke();
  } else if (m === 'angry') {
    const ww = w * 1.1, hh = U(0.035);
    ctx.fillStyle = mouthFill;
    ctx.beginPath(); ctx.moveTo(cx - ww, cy + hh * 0.6); ctx.quadraticCurveTo(cx, cy - hh * 0.9, cx + ww, cy + hh * 0.6);
    ctx.quadraticCurveTo(cx, cy + hh * 0.2, cx - ww, cy + hh * 0.6); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fbf8f2'; ctx.fillRect(cx - ww, cy - hh, ww * 2, hh * 0.95); ctx.restore();
    ctx.stroke();
  } else if (m === 'flat') {
    ctx.beginPath(); ctx.moveTo(cx - w * 0.8, cy + U(0.005)); ctx.lineTo(cx + w * 0.9, cy - U(0.008)); ctx.stroke();
  } else if (m === 'sleep') {
    ctx.fillStyle = mouthFill;
    ctx.beginPath(); ctx.ellipse(cx, cy + U(0.008), U(0.018), U(0.014), 0, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (rt === 5 && (m === 'neutral' || m === 'smile')) tooth(ctx, cx + w * 0.25, cy + U(0.012));
}

function lipsShape(ctx, cx, cy, w, h, smile) {
  ctx.fillStyle = '#c4554e';
  ctx.beginPath();
  ctx.moveTo(cx - w, cy - smile * h * 0.6);
  ctx.quadraticCurveTo(cx - w * 0.5, cy - h * 1.1, cx, cy - h * 0.55);
  ctx.quadraticCurveTo(cx + w * 0.5, cy - h * 1.1, cx + w, cy - smile * h * 0.6);
  ctx.quadraticCurveTo(cx, cy + h * (1.3 + smile), cx - w, cy - smile * h * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = LW * 0.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - w * 0.95, cy - smile * h * 0.55); ctx.quadraticCurveTo(cx, cy + h * (0.35 + smile * 0.6), cx + w * 0.95, cy - smile * h * 0.55); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(cx + w * 0.3, cy + h * 0.55, w * 0.15, h * 0.18, 0, 0, 7); ctx.fill();
}

function tooth(ctx, x, y) {
  ctx.fillStyle = '#fbf8f2'; ctx.lineWidth = LW * 0.6;
  ctx.beginPath(); ctx.rect(x - U(0.012), y - U(0.004), U(0.024), U(0.022)); ctx.fill(); ctx.stroke();
}

function heart(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.85);
  ctx.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.6, y - r * 1.0, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.6, y - r * 1.0, x + r * 1.3, y - r * 0.1, x, y + r * 0.85);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
