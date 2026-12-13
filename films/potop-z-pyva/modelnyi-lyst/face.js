// Обличчя — 2D-декаль (книга §8.4, §10.1). Полотно = голова 1 H (u = x + 0.5, v = y + 0.5).
export const EXPRESSIONS = [
  'нейтральна', 'усмішка', 'радість', 'регіт', 'хитрість', 'подив', 'шок', 'страх', 'гнів',
  'смуток', 'скепсис', 'втома', 'сон', 'провина', 'закоханість', 'серця', 'блюдця',
];

const INK = '#2a1d17';
const PUPIL = '#120c0a';
const S = 1024;                 // розмір полотна = 1 H
const LINE = 0.6 * 0.045 * S;   // внутрішні лінії 60 % від контуру 4,5 % H

// eye: open | happy | closed | tight | sleep | hearts | saucer
// lid: частка верхньої повіки; lidTilt: нахил повіки (гнів +, смуток −)
// bIn: підйом внутрішнього кінця брів (у H), bDy: зсув брів, bAsym: права брова вище
const P = {
  'нейтральна': { eye: 'open', mouth: 'rest' },
  'усмішка':    { eye: 'open', lid: 0.08, mouth: 'smile', bDy: 0.01 },
  'радість':    { eye: 'happy', mouth: 'bigsmile', bDy: 0.035, blush: 1 },
  'регіт':      { eye: 'tight', mouth: 'laugh', bDy: 0.045, blush: 1 },
  'хитрість':   { eye: 'open', lid: 0.45, px: 0.32, mouth: 'smirk', bAsym: 0.04, bIn: -0.015 },
  'подив':      { eye: 'open', scale: 1.1, mouth: 'o', bDy: 0.06 },
  'шок':        { eye: 'open', scale: 1.22, pupil: 0.55, mouth: 'grid', bDy: 0.08 },
  'страх':      { eye: 'open', scale: 1.1, pupil: 0.6, mouth: 'wavy', bIn: 0.04, bDy: 0.03 },
  'гнів':       { eye: 'open', lid: 0.3, lidTilt: 1, mouth: 'angry', bIn: -0.05, bDy: -0.02 },
  'смуток':     { eye: 'open', lid: 0.22, lidTilt: -1, py: -0.25, mouth: 'frown', bIn: 0.04 },
  'скепсис':    { eye: 'open', lid: 0.4, px: -0.2, mouth: 'flat', bAsym: 0.05 },
  'втома':      { eye: 'open', lid: 0.58, py: -0.15, mouth: 'small', bIn: 0.015, bDy: -0.01 },
  'сон':        { eye: 'sleep', mouth: 'sleepo', bDy: -0.01, zzz: 1 },
  'провина':    { eye: 'open', lid: 0.25, px: -0.3, py: -0.3, mouth: 'wavy', bIn: 0.03, blush: 0.6 },
  'закоханість':{ eye: 'open', pupil: 1.25, bigShine: 1, mouth: 'smile', blush: 1, bDy: 0.02 },
  'серця':      { eye: 'hearts', mouth: 'bigsmile', blush: 1, bDy: 0.03 },
  'блюдця':     { eye: 'saucer', mouth: 'o', bDy: 0.07 },
  // службові: кліпання й позіх (не входять у 17)
  'кліп':       { eye: 'sleep', mouth: 'rest' },
  'позіх':      { eye: 'sleep', mouth: 'o', bIn: 0.02, bDy: 0.02, scale: 1 },
};

const X = (u) => u * S;
const Y = (v) => (1 - v) * S;

function eyeShape(ctx, cx, cy, r) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); }

function heart(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.9);
  ctx.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.7, cy - r * 1.4, cx, cy - r * 0.45);
  ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.4, cx + r * 1.6, cy - r * 0.2, cx, cy + r * 0.9);
  ctx.closePath();
}

function drawEye(ctx, side, p, o) {
  const cx = X(0.5 + side * 0.17), cy = Y(o.eyeV);
  const scale = p.scale || 1;
  const r = 0.085 * S * scale;
  ctx.lineWidth = LINE; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  if (p.eye === 'happy') { // дуга ^
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.35, r * 0.8, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = LINE * 1.3; ctx.stroke(); return;
  }
  if (p.eye === 'tight') { // > <
    const d = r * 0.7; ctx.lineWidth = LINE * 1.3; ctx.beginPath();
    ctx.moveTo(cx - side * d, cy - d * 0.7); ctx.lineTo(cx + side * d * 0.6, cy); ctx.lineTo(cx - side * d, cy + d * 0.7); ctx.stroke(); return;
  }
  if (p.eye === 'sleep') { // дуга вниз
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.4, r * 0.8, Math.PI * 0.2, Math.PI * 0.8); ctx.lineWidth = LINE * 1.3; ctx.stroke(); return;
  }
  if (p.eye === 'hearts') {
    heart(ctx, cx, cy, r * 1.05); ctx.fillStyle = '#d8403a'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx - r * 0.45, cy - r * 0.45, r * 0.17, 0, 7); ctx.fill(); return;
  }
  const saucer = p.eye === 'saucer';
  const R = saucer ? r * 1.35 : r;
  // білок
  eyeShape(ctx, cx, cy, R); ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.save(); eyeShape(ctx, cx, cy, R); ctx.clip();
  // райдужка, зіниця
  const pr = saucer ? 0.22 : (p.pupil || 1);
  const ix = cx + (p.px || 0) * R * 0.35, iy = cy - (p.py || 0) * R * 0.35;
  if (!saucer) { ctx.beginPath(); ctx.arc(ix, iy, R * 0.65 * Math.min(pr, 1.1), 0, 7); ctx.fillStyle = o.iris; ctx.fill(); }
  ctx.beginPath(); ctx.arc(ix, iy, R * 0.35 * pr, 0, 7); ctx.fillStyle = PUPIL; ctx.fill();
  // відблиск угорі праворуч
  const sh = p.bigShine ? 0.24 : 0.14;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ix + R * 0.22, iy - R * 0.25, R * sh, 0, 7); ctx.fill();
  if (p.bigShine) { ctx.beginPath(); ctx.arc(ix - R * 0.2, iy + R * 0.2, R * 0.08, 0, 7); ctx.fill(); }
  // повіка
  const lid = p.lid || 0;
  if (lid > 0) {
    const tilt = (p.lidTilt || 0) * side * R * 0.35; // гнів: внутрішній кут нижче
    const y0 = cy - R + 2 * R * lid;
    ctx.beginPath();
    ctx.moveTo(cx - R - 4, cy - R - 4); ctx.lineTo(cx + R + 4, cy - R - 4);
    ctx.lineTo(cx + R + 4, y0 - tilt); ctx.lineTo(cx - R - 4, y0 + tilt); ctx.closePath();
    ctx.fillStyle = o.skin; ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - R, y0 + tilt); ctx.lineTo(cx + R, y0 - tilt); ctx.stroke();
  }
  ctx.restore();
  eyeShape(ctx, cx, cy, R); ctx.stroke();
  // вії для жіночих облич
  if (o.lashes) {
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + side * (0.55 + k * 0.28);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.lineTo(cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R * 1.35); ctx.stroke();
    }
  }
}

function drawBrow(ctx, side, p, o) {
  const cx = X(0.5 + side * 0.17);
  let cy = Y(o.eyeV + 0.135 + (p.bDy || 0) + (side > 0 ? (p.bAsym || 0) : 0) + ((p.scale || 1) - 1) * 0.08);
  const inner = (p.bIn || 0) * S;          // + підйом внутрішнього кінця
  const w = 0.075 * S;
  const xi = cx - side * w, xo = cx + side * w;
  ctx.strokeStyle = o.browColor; ctx.lineCap = 'round';
  const type = o.brows;
  if (type === 'Бр4') { // кущисті
    ctx.lineWidth = LINE * 2.6;
  } else if (type === 'Бр1') {
    ctx.lineWidth = LINE * 1.1;
  } else ctx.lineWidth = LINE * 1.8;
  ctx.beginPath();
  ctx.moveTo(xi, cy - inner);
  ctx.quadraticCurveTo(cx, cy - inner * 0.4 - (type === 'Бр3' ? 0.03 * S : 0.012 * S), xo, cy + 0.006 * S);
  ctx.stroke();
}

function drawMouth(ctx, p, o) {
  const cx = X(0.5), cy = Y(o.mouthV);
  const w = 0.11 * S;
  ctx.strokeStyle = INK; ctx.lineWidth = LINE; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const dark = '#5a1e1a', tongue = '#e0707a';
  let m = p.mouth;
  if (m === 'rest') m = o.mouthRest;
  const openShape = (fn) => { ctx.beginPath(); fn(); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); ctx.save(); ctx.clip();
    ctx.fillStyle = tongue; ctx.beginPath(); ctx.ellipse(cx, cy + w * 0.55, w * 0.55, w * 0.32, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.stroke(); };
  switch (m) {
    case 'Рт4': // рівний з кінчиками
      ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy); ctx.lineTo(cx + w * 0.7, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w * 0.85, cy - w * 0.12); ctx.lineTo(cx - w * 0.7, cy); ctx.moveTo(cx + w * 0.85, cy - w * 0.12); ctx.lineTo(cx + w * 0.7, cy); ctx.stroke(); break;
    case 'Рт6': // кривий
      ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy + w * 0.08); ctx.quadraticCurveTo(cx, cy + w * 0.1, cx + w * 0.7, cy - w * 0.15); ctx.stroke(); break;
    case 'Рт3': // губи
      ctx.fillStyle = '#c8605a'; ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.45, w * 0.16, 0, 0, 7); ctx.fill(); ctx.stroke(); break;
    case 'smile':
      ctx.beginPath(); ctx.arc(cx, cy - w * 0.55, w * 0.8, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); break;
    case 'bigsmile':
      openShape(() => { ctx.moveTo(cx - w * 0.85, cy - w * 0.15); ctx.quadraticCurveTo(cx, cy - w * 0.05, cx + w * 0.85, cy - w * 0.15); ctx.quadraticCurveTo(cx, cy + w * 1.15, cx - w * 0.85, cy - w * 0.15); }); break;
    case 'laugh':
      openShape(() => { ctx.moveTo(cx - w, cy - w * 0.25); ctx.lineTo(cx + w, cy - w * 0.25); ctx.quadraticCurveTo(cx, cy + w * 1.5, cx - w, cy - w * 0.25); });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - w * 0.8, cy - w * 0.25 + LINE / 2, w * 1.6, w * 0.22); ctx.strokeRect(cx - w * 0.8, cy - w * 0.25 + LINE / 2, w * 1.6, w * 0.22); break;
    case 'smirk':
      ctx.beginPath(); ctx.moveTo(cx - w * 0.55, cy + w * 0.05); ctx.quadraticCurveTo(cx + w * 0.2, cy + w * 0.2, cx + w * 0.75, cy - w * 0.3); ctx.stroke(); break;
    case 'o':
      openShape(() => { ctx.ellipse(cx, cy + w * 0.1, w * 0.3, w * 0.4, 0, 0, 7); }); break;
    case 'grid': {
      const ww = w * 0.9, hh = w * 0.55;
      ctx.beginPath(); ctx.roundRect(cx - ww, cy - hh * 0.6, ww * 2, hh * 1.5, hh * 0.4); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - ww, cy + hh * 0.15); ctx.lineTo(cx + ww, cy + hh * 0.15);
      for (let k = -2; k <= 2; k++) { ctx.moveTo(cx + k * ww * 0.38, cy - hh * 0.6); ctx.lineTo(cx + k * ww * 0.38, cy + hh * 0.9); }
      ctx.lineWidth = LINE * 0.7; ctx.stroke(); break; }
    case 'wavy':
      ctx.beginPath(); ctx.moveTo(cx - w * 0.7, cy);
      for (let k = 1; k <= 4; k++) ctx.quadraticCurveTo(cx - w * 0.7 + (k - 0.5) * w * 0.35, cy + (k % 2 ? -1 : 1) * w * 0.15, cx - w * 0.7 + k * w * 0.35, cy);
      ctx.stroke(); break;
    case 'angry':
      openShape(() => { ctx.moveTo(cx - w * 0.8, cy + w * 0.2); ctx.quadraticCurveTo(cx, cy - w * 0.35, cx + w * 0.8, cy + w * 0.2); ctx.lineTo(cx - w * 0.8, cy + w * 0.2); });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - w * 0.5, cy - w * 0.05, w, w * 0.12); break;
    case 'frown':
      ctx.beginPath(); ctx.arc(cx, cy + w * 0.75, w * 0.7, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke(); break;
    case 'flat':
      ctx.beginPath(); ctx.moveTo(cx - w * 0.6, cy + w * 0.08); ctx.lineTo(cx + w * 0.55, cy - w * 0.08); ctx.stroke(); break;
    case 'small':
      ctx.beginPath(); ctx.moveTo(cx - w * 0.35, cy); ctx.lineTo(cx + w * 0.35, cy); ctx.stroke(); break;
    case 'sleepo':
      openShape(() => { ctx.ellipse(cx, cy + w * 0.05, w * 0.16, w * 0.2, 0, 0, 7); }); break;
  }
}

function drawMustache(ctx, o) {
  const cx = X(0.5), cy = Y(o.mouthV + 0.06), w = 0.15 * S;
  ctx.fillStyle = o.mustache; ctx.strokeStyle = INK; ctx.lineWidth = LINE * 0.8;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx, cy - w * 0.12);
    ctx.quadraticCurveTo(cx + s * w * 0.6, cy - w * 0.35, cx + s * w * 1.05, cy + w * 0.05);
    ctx.quadraticCurveTo(cx + s * w * 0.6, cy + w * 0.05, cx, cy + w * 0.12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

export function drawFace(canvas, name, o) {
  const p = P[name];
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  if (p.blush) { // рум'янець
    ctx.globalAlpha = 0.55 * p.blush; ctx.fillStyle = '#f0aaa0';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(X(0.5 + s * 0.24), Y(o.eyeV - 0.12), 0.07 * S, 0.035 * S, 0, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  for (const s of [-1, 1]) drawEye(ctx, s, p, o);
  for (const s of [-1, 1]) drawBrow(ctx, s, p, o);
  drawMouth(ctx, p, o);
  if (o.mustache) drawMustache(ctx, o);
  if (p.zzz) {
    ctx.fillStyle = INK; ctx.font = `bold ${0.09 * S}px sans-serif`;
    ctx.fillText('z', X(0.74), Y(0.7)); ctx.font = `bold ${0.065 * S}px sans-serif`; ctx.fillText('z', X(0.83), Y(0.8));
  }
  return canvas;
}
