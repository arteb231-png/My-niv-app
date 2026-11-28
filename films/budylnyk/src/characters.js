// 2D character cards drawn on canvas, following style/STYLE.md §2.
// Canvas 512×1024, ground line at y=1000. H (head height) = 210 px.
// Proportions: head 1H, torso 1.1H, legs 1.6H; outline #2a1d17, 11 px.

export const INK = '#2a1d17';
export const SKIN = '#f4f1ea';
const LW = 11;
const W = 512, HGT = 1024;
const HEAD = { cx: 256, cy: 358, rx: 116, ry: 105 };     // 1H tall, 1.1H wide
const TORSO = { x: 141, y: 433, w: 230, h: 231, r: 95 }; // 1.1H
const HIP_Y = TORSO.y + TORSO.h - 14;
const GROUND = 1000;

function line(ctx, pts, w = LW) {
  ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}
function curve(ctx, a, c, b, w = LW) {
  ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.stroke();
}
function hand(ctx, x, y) {
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = LW * 0.8; ctx.strokeStyle = INK; ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shade(hex, k) { // k<1 darker, >1 lighter
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function legs(ctx, pose) {
  const lx = 222, rx = 290;
  if (pose === 'jump') {
    line(ctx, [[lx, HIP_Y], [lx - 40, HIP_Y + 120], [lx - 10, HIP_Y + 210], [lx - 40, HIP_Y + 215]]);
    line(ctx, [[rx, HIP_Y], [rx + 50, HIP_Y + 110], [rx + 20, HIP_Y + 200], [rx + 50, HIP_Y + 205]]);
    return;
  }
  if (pose === 'walk') {
    line(ctx, [[lx, HIP_Y], [lx - 60, GROUND - 4], [lx - 88, GROUND - 4]]);
    line(ctx, [[rx, HIP_Y], [rx + 30, HIP_Y + 170], [rx + 20, GROUND - 4], [rx + 48, GROUND - 4]]);
    return;
  }
  line(ctx, [[lx, HIP_Y], [lx - 8, GROUND - 4], [lx - 36, GROUND - 4]]);
  line(ctx, [[rx, HIP_Y], [rx + 8, GROUND - 4], [rx + 36, GROUND - 4]]);
}

function arms(ctx, pose, o) {
  const sy = TORSO.y + 62, L = [TORSO.x + 10, sy], R = [TORSO.x + TORSO.w - 10, sy];
  const after = [];
  switch (pose) {
    case 'hips':
      line(ctx, [L, [L[0] - 62, sy + 80], [L[0] + 4, sy + 140]]); line(ctx, [R, [R[0] + 62, sy + 80], [R[0] - 4, sy + 140]]);
      break;
    case 'up':
      line(ctx, [L, [L[0] - 70, sy - 120]]); after.push([L[0] - 70, sy - 120]);
      line(ctx, [R, [R[0] + 70, sy - 120]]); after.push([R[0] + 70, sy - 120]);
      break;
    case 'tablet': // holds a tablet in front of the belly, other hand on hip
      line(ctx, [L, [L[0] - 40, sy + 110], [256 - 30, sy + 150]]);
      line(ctx, [R, [R[0] + 62, sy + 80], [R[0] - 4, sy + 140]]);
      ctx.fillStyle = '#2f3d52'; roundRect(ctx, 176, sy + 105, 120, 85, 12); ctx.fill();
      ctx.lineWidth = LW * 0.8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#7ff0ff'; roundRect(ctx, 188, sy + 116, 96, 62, 6); ctx.fill();
      after.push([256 - 30, sy + 150]);
      break;
    case 'press': // right arm stretched forward/sideways to press a button
      line(ctx, [L, [L[0] - 40, sy + 150]]); after.push([L[0] - 40, sy + 150]);
      line(ctx, [R, [R[0] + 150, sy - 10]]); after.push([R[0] + 150, sy - 10]);
      break;
    case 'shrug':
      line(ctx, [L, [L[0] - 70, sy + 50], [L[0] - 110, sy - 30]]); after.push([L[0] - 110, sy - 30]);
      line(ctx, [R, [R[0] + 70, sy + 50], [R[0] + 110, sy - 30]]); after.push([R[0] + 110, sy - 30]);
      break;
    case 'clipboard':
      line(ctx, [L, [L[0] - 30, sy + 100], [256 - 40, sy + 120]]);
      line(ctx, [R, [R[0] + 40, sy + 70], [R[0] + 70, sy - 40]]); after.push([R[0] + 70, sy - 40]);
      ctx.fillStyle = '#c8a46a'; roundRect(ctx, 170, sy + 60, 110, 140, 10); ctx.fill(); ctx.lineWidth = LW * 0.8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(182, sy + 76, 86, 112); ctx.fillStyle = INK;
      for (let i = 0; i < 5; i++) ctx.fillRect(190, sy + 90 + i * 18, 60 - (i % 2) * 18, 5);
      after.push([256 - 40, sy + 120]);
      break;
    case 'crossed':
      line(ctx, [L, [256 + 40, sy + 70]]); line(ctx, [R, [256 - 40, sy + 85]]);
      after.push([256 + 40, sy + 70], [256 - 40, sy + 85]);
      break;
    case 'wave':
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      line(ctx, [R, [R[0] + 80, sy - 40], [R[0] + 70, sy - 140]]); after.push([R[0] + 70, sy - 140]);
      break;
    default: // down
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      line(ctx, [R, [R[0] + 34, sy + 150]]); after.push([R[0] + 34, sy + 150]);
  }
  return after;
}

function torso(ctx, o) {
  const { x, y, w, h, r } = TORSO;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, shade(o.color, 1.08)); g.addColorStop(1, shade(o.color, 0.88));
  ctx.fillStyle = g; roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip();
  if (o.outfit === 'jumpsuit') { // zip + belt
    ctx.fillStyle = shade(o.color, 0.7); ctx.fillRect(x, y + h * 0.62, w, 18);
    line(ctx, [[256, y + 10], [256, y + h * 0.6]], 6);
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(x + 40, y + 50, 46, 30);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(x + 40, y + 50, 46, 30);
  } else if (o.outfit === 'hoodie') { // pocket + strings
    ctx.fillStyle = shade(o.color, 0.82); roundRect(ctx, x + 45, y + h * 0.58, w - 90, 70, 18); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    line(ctx, [[236, y + 14], [232, y + 95]], 5); line(ctx, [[276, y + 14], [280, y + 95]], 5);
  } else if (o.outfit === 'vest') {
    ctx.fillStyle = shade(o.color, 0.75); ctx.beginPath();
    ctx.moveTo(256, y + 20); ctx.lineTo(220, y + h); ctx.lineTo(292, y + h); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(256, y + 70 + i * 45, 7, 0, 7); ctx.fill(); }
  } else if (o.outfit === 'coat') {
    ctx.fillStyle = shade(o.color, 0.88);
    ctx.beginPath(); ctx.moveTo(256, y + 10); ctx.lineTo(206, y + 110); ctx.lineTo(256, y + h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(256, y + 10); ctx.lineTo(306, y + 110); ctx.lineTo(256, y + h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a78c2'; ctx.beginPath(); ctx.moveTo(236, y + 10); ctx.lineTo(276, y + 10); ctx.lineTo(256, y + 90); ctx.closePath(); ctx.fill();
    line(ctx, [[256, y + 10], [256, y + h]], 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(x + 150, y + 120, 44, 40);
    ctx.fillStyle = '#d43a2f'; ctx.fillRect(x + 160, y + 110, 6, 30); ctx.fillStyle = '#2f62c9'; ctx.fillRect(x + 172, y + 108, 6, 32);
  } else if (o.outfit === 'uniform') {
    ctx.fillStyle = shade(o.color, 0.8); ctx.fillRect(x, y + h * 0.6, w, 18);
    ctx.fillStyle = '#e9c23a'; ctx.fillRect(x + 92, y + h * 0.6, 46, 18);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(256, y + 40 + i * 32, 6, 0, 7); ctx.fill(); }
    const medal = (mx, c) => { ctx.fillStyle = c; ctx.fillRect(mx - 9, y + 40, 18, 16); ctx.fillStyle = '#e9c23a'; ctx.beginPath(); ctx.arc(mx, y + 68, 11, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); };
    medal(x + 50, '#d43a2f'); medal(x + 76, '#2f62c9'); medal(x + 102, '#e9c23a');
    ctx.fillStyle = '#e9c23a'; for (const sx of [x + 6, x + w - 46]) ctx.fillRect(sx, y + 4, 40, 14);
  } else if (o.outfit === 'stripes') {
    ctx.fillStyle = shade(o.color, 0.78);
    for (let i = 0; i < 5; i++) ctx.fillRect(x, y + 30 + i * 46, w, 18);
  }
  ctx.restore();
  ctx.lineWidth = LW; ctx.strokeStyle = INK; roundRect(ctx, x, y, w, h, r); ctx.stroke();
  if (o.badge) { // lanyard + badge
    line(ctx, [[222, y + 6], [256, y + 118], [290, y + 6]], 4);
    ctx.fillStyle = '#ffffff'; roundRect(ctx, 214, y + 112, 84, 58, 8); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#d43a2f'; ctx.fillRect(218, y + 116, 76, 14);
    ctx.fillStyle = INK; ctx.font = '900 17px Inter'; ctx.textAlign = 'center';
    ctx.fillText(o.badge, 256, y + 156);
  }
}

function head(ctx, o) {
  const { cx, cy, rx, ry } = HEAD;
  // hair behind the head
  if (o.hair === 'bun') {
    ctx.fillStyle = o.hairColor; ctx.beginPath(); ctx.arc(cx, cy - ry - 22, 40, 0, 7); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
  }
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, '#fbf9f4'); g.addColorStop(1, '#e6e1d6');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  // hair on top
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (o.hair === 'messy' || o.hair === 'bun' || o.hair === 'short') {
    ctx.fillStyle = o.hairColor; ctx.beginPath();
    ctx.moveTo(cx - rx - 5, cy - 10);
    if (o.hair === 'messy') {
      ctx.lineTo(cx - rx + 20, cy - 52); ctx.lineTo(cx - 60, cy - 40); ctx.lineTo(cx - 40, cy - 70);
      ctx.lineTo(cx, cy - 48); ctx.lineTo(cx + 30, cy - 78); ctx.lineTo(cx + 55, cy - 46); ctx.lineTo(cx + rx - 10, cy - 60);
      ctx.lineTo(cx + rx + 5, cy - 10);
    } else {
      ctx.quadraticCurveTo(cx, cy - 90, cx + rx + 5, cy - 10);
    }
    ctx.lineTo(cx + rx + 5, cy - ry - 10); ctx.lineTo(cx - rx - 5, cy - ry - 10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  if (o.hair === 'messy') { // cowlick
    curve(ctx, [cx + 10, cy - ry + 4], [cx + 30, cy - ry - 50], [cx - 10, cy - ry - 40], 9);
  }
  if (o.hat === 'beanie') {
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.ellipse(cx, cy - ry + 30, rx + 4, 78, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = shade(o.hatColor, 0.8); roundRect(ctx, cx - rx - 6, cy - ry + 18, 2 * rx + 12, 36, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.arc(cx, cy - ry - 52, 20, 0, 7); ctx.fill(); ctx.stroke();
  } else if (o.hat === 'cap') {
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.ellipse(cx, cy - ry + 2, rx + 22, 46, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = shade(o.hatColor, 0.75); roundRect(ctx, cx - rx - 10, cy - ry - 6, 2 * rx + 20, 30, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx + 10, cy - ry + 28, rx * 0.8, 16, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e9c23a'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; ctx.lineTo(cx + Math.cos(a) * r, cy - ry - 30 + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
  } else if (o.hat === 'headband') {
    ctx.fillStyle = o.hatColor; ctx.fillRect(cx - rx + 4, cy - 66, 2 * rx - 8, 24);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeRect(cx - rx + 4, cy - 66, 2 * rx - 8, 24);
  } else if (o.hat === 'helmet') {
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.ellipse(cx, cy - 30, rx + 10, ry - 10, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillRect(cx - rx - 30, cy - 36, 2 * rx + 60, 16); ctx.strokeRect(cx - rx - 30, cy - 36, 2 * rx + 60, 16);
  }
  if (o.hair === 'bald') {
    ctx.fillStyle = o.hairColor;
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * (rx - 6), cy - 30, 22, 34, sx * 0.3, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  }
  face(ctx, o);
  if (o.mustache) {
    ctx.fillStyle = o.hairColor || INK; ctx.beginPath(); ctx.moveTo(cx, cy + 24);
    ctx.quadraticCurveTo(cx - 40, cy + 10, cx - 64, cy + 36); ctx.quadraticCurveTo(cx - 30, cy + 44, cx, cy + 32);
    ctx.quadraticCurveTo(cx + 30, cy + 44, cx + 64, cy + 36); ctx.quadraticCurveTo(cx + 40, cy + 10, cx, cy + 24); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (o.glasses) {
    ctx.lineWidth = 6; ctx.strokeStyle = INK;
    for (const ex of [cx - 42, cx + 42]) { ctx.beginPath(); ctx.arc(ex, cy - 8, 28, 0, 7); ctx.stroke(); }
    line(ctx, [[cx - 14, cy - 10], [cx + 14, cy - 10]], 6);
  }
}

function face(ctx, o) {
  const { cx, cy } = HEAD, ey = cy - 8, dx = 42;
  const dot = (x, y, r = 9) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const e = o.expr || 'neutral';
  if (e === 'sleep') {
    curve(ctx, [cx - dx - 16, ey], [cx - dx, ey + 12], [cx - dx + 16, ey], 7);
    curve(ctx, [cx + dx - 16, ey], [cx + dx, ey + 12], [cx + dx + 16, ey], 7);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx + 6, cy + 48, 12, 9, 0, 0, 7); ctx.fill();
    if (o.drool) { ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.ellipse(cx + 20, cy + 70, 6, 12, 0, 0, 7); ctx.fill(); }
    if (o.blush !== false) { ctx.fillStyle = 'rgba(240,120,120,0.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 70, cy + 28, 18, 10, 0, 0, 7); ctx.fill(); } }
    return;
  }
  if (e === 'happy') {
    curve(ctx, [cx - dx - 15, ey + 6], [cx - dx, ey - 14], [cx - dx + 15, ey + 6], 7);
    curve(ctx, [cx + dx - 15, ey + 6], [cx + dx, ey - 14], [cx + dx + 15, ey + 6], 7);
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.moveTo(cx - 44, cy + 30); ctx.quadraticCurveTo(cx, cy + 105, cx + 44, cy + 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0858a'; ctx.beginPath(); ctx.ellipse(cx, cy + 62, 20, 10, 0, 0, 7); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(cx - 44, cy + 30); ctx.quadraticCurveTo(cx, cy + 105, cx + 44, cy + 30); ctx.closePath(); ctx.stroke();
    line(ctx, [[cx - dx - 18, ey - 36], [cx - dx + 14, ey - 44]], 7); line(ctx, [[cx + dx - 14, ey - 44], [cx + dx + 18, ey - 36]], 7);
    return;
  }
  if (e === 'smug') {
    line(ctx, [[cx - dx - 18, ey - 2], [cx - dx + 18, ey - 2]], 7); dot(cx - dx + 2, ey + 6, 8);
    line(ctx, [[cx + dx - 18, ey - 2], [cx + dx + 18, ey - 2]], 7); dot(cx + dx + 2, ey + 6, 8);
    line(ctx, [[cx - dx - 18, ey - 34], [cx - dx + 16, ey - 30]], 7);
    curve(ctx, [cx + dx - 18, ey - 40], [cx + dx, ey - 62], [cx + dx + 20, ey - 46], 7);
    curve(ctx, [cx - 30, cy + 42], [cx + 10, cy + 56], [cx + 42, cy + 34], 7);
    return;
  }
  if (e === 'determined') {
    dot(cx - dx, ey); dot(cx + dx, ey);
    line(ctx, [[cx - dx - 20, ey - 40], [cx - dx + 16, ey - 28]], 8); line(ctx, [[cx + dx - 16, ey - 28], [cx + dx + 20, ey - 40]], 8);
    line(ctx, [[cx - 26, cy + 44], [cx + 26, cy + 44]], 7);
    return;
  }
  if (e === 'worried') {
    dot(cx - dx, ey); dot(cx + dx, ey);
    line(ctx, [[cx - dx - 18, ey - 30], [cx - dx + 16, ey - 42]], 7); line(ctx, [[cx + dx - 16, ey - 42], [cx + dx + 18, ey - 30]], 7);
    curve(ctx, [cx - 26, cy + 50], [cx, cy + 36], [cx + 26, cy + 50], 7);
    ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.moveTo(cx + 92, cy - 60); ctx.quadraticCurveTo(cx + 112, cy - 24, cx + 92, cy - 18); ctx.quadraticCurveTo(cx + 74, cy - 24, cx + 92, cy - 60); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  // neutral / smile
  dot(cx - dx, ey); dot(cx + dx, ey);
  line(ctx, [[cx - dx - 16, ey - 34], [cx - dx + 14, ey - 36]], 7); line(ctx, [[cx + dx - 14, ey - 36], [cx + dx + 16, ey - 34]], 7);
  if (e === 'smile') curve(ctx, [cx - 34, cy + 36], [cx, cy + 64], [cx + 34, cy + 36], 7);
  else line(ctx, [[cx - 22, cy + 46], [cx + 22, cy + 46]], 7);
}

export function drawCharacter(o) {
  const c = document.createElement('canvas'); c.width = W; c.height = HGT;
  const ctx = c.getContext('2d');
  ctx.save();
  if (o.legs !== 'none') legs(ctx, o.legs || 'stand');
  const handsBack = [];
  torso(ctx, o);
  const hs = arms(ctx, o.arms || 'down', o);
  head(ctx, o);
  for (const [x, y] of hs) hand(ctx, x, y);
  ctx.restore();
  return c;
}

export function drawZ(size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.font = `900 ${size * 0.8}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.12; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  ctx.strokeText('Z', size / 2, size / 2); ctx.fillStyle = '#ffffff'; ctx.fillText('Z', size / 2, size / 2);
  return c;
}

// Crowd presets: warm, saturated clothes that contrast the blue-grey hall (§2.4)
export const CROWD = [
  { color: '#f28c28', outfit: 'jumpsuit', hat: 'beanie', hatColor: '#d94a3a', expr: 'determined' },
  { color: '#d94a3a', outfit: 'vest', hair: 'bun', hairColor: '#5b3a29', expr: 'determined' },
  { color: '#f2c230', outfit: 'stripes', hat: 'helmet', hatColor: '#f28c28', expr: 'determined' },
  { color: '#c2418b', outfit: 'jumpsuit', hair: 'short', hairColor: '#2a1d17', expr: 'neutral', glasses: true },
  { color: '#8cc63f', outfit: 'vest', hat: 'headband', hatColor: '#d94a3a', expr: 'neutral' },
  { color: '#e0662f', outfit: 'stripes', hair: 'short', hairColor: '#8a5a33', expr: 'smile' },
  { color: '#7d4fc2', outfit: 'jumpsuit', hat: 'beanie', hatColor: '#f2c230', expr: 'worried' },
  { color: '#f2a03d', outfit: 'vest', hair: 'bun', hairColor: '#2a1d17', expr: 'neutral' },
  { color: '#e84f5f', outfit: 'jumpsuit', hair: 'short', hairColor: '#4a2f22', expr: 'smile', glasses: true },
];

export const SCIENTIST = { color: '#eef3f6', outfit: 'coat', hair: 'bald', hairColor: '#b9b4ad', glasses: true, expr: 'worried', arms: 'clipboard' };
export const GENERAL = { color: '#5b7340', outfit: 'uniform', hat: 'cap', hatColor: '#4c6236', mustache: true, hairColor: '#4a3020', expr: 'determined', arms: 'hips' };

export function drawDeer(pose = 0) { // flat deer card 768x768, ground at y=740
  const c = document.createElement('canvas'); c.width = c.height = 768; const ctx = c.getContext('2d');
  const body = '#b5743a', belly = '#e9d2b0';
  const leg = (x, k) => line(ctx, [[x, 470], [x + k, 600], [x + k * 0.5, 738]], 12);
  leg(250, pose ? -14 : 6); leg(300, pose ? 10 : -6); leg(470, pose ? 12 : -8); leg(520, pose ? -10 : 6);
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(385, 420, 175, 85, 0, 0, 7); ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = belly; ctx.beginPath(); ctx.ellipse(385, 460, 110, 32, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#f4efe6'; for (const [x, y] of [[320, 390], [370, 375], [430, 392], [470, 370], [350, 425]]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
  ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(215, 400); ctx.lineTo(170, 250); ctx.lineTo(230, 240); ctx.lineTo(275, 380); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head (grazing pose lowers it)
  const hy = pose ? 330 : 220, hx = pose ? 150 : 185;
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(hx, hy, 62, 48, -0.3, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx - 50, hy + 18, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx - 5, hy - 10, 8, 0, 7); ctx.fill();
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(hx + 52, hy - 40, 30, 14, -0.6, 0, 7); ctx.fill(); ctx.stroke();
  line(ctx, [[hx + 10, hy - 40], [hx + 30, hy - 120], [hx + 70, hy - 160]], 10); line(ctx, [[hx + 26, hy - 104], [hx - 10, hy - 150]], 10); line(ctx, [[hx + 45, hy - 138], [hx + 50, hy - 190]], 10);
  ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.ellipse(565, 395, 22, 30, 0.4, 0, 7); ctx.fill(); ctx.stroke();
  return c;
}

export const VITALIK = { color: '#a6d63a', outfit: 'hoodie', hair: 'messy', hairColor: '#3a2418', glasses: true, badge: 'СТАЖЕР' };
