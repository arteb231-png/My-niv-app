// 2D character cards drawn on canvas, following style/STYLE.md §2.
// Canvas 512×1024, ground line at y=1000. H (head height) = 210 px.
// Proportions: head 1H, torso 1.1H, legs 1.6H; outline #2a1d17, 11 px.

export const INK = '#2a1d17';
export const SKIN = '#f4f1ea';
const LW = 11;
const W = 512, HGT = 1024;
const HEAD = { cx: 256, cy: 300, rx: 120, ry: 108 };     // reference proportions: big head, egg body, long thin legs     // 1H tall, 1.1H wide
const TORSO = { x: 146, y: 372, w: 220, h: 232, r: 95 }; // egg, ~1.1H; legs ≈ 2H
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
  line(ctx, [[lx, HIP_Y], [lx - 8, GROUND - 4], [lx - 36, GROUND - 4]], 10);
  line(ctx, [[rx, HIP_Y], [rx + 8, GROUND - 4], [rx + 36, GROUND - 4]], 10);
}

function arms(ctx, pose, o) {
  const sy = TORSO.y + 66, L = [TORSO.x + 24, sy], R = [TORSO.x + TORSO.w - 24, sy];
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
    case 'spear': { // right hand holds an upright spear
      const hx = R[0] + 48, hy = sy + 70;
      line(ctx, [R, [hx, hy]]); spear(ctx, hx, sy + 330, hx, 40);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150], [hx, hy]);
      break; }
    case 'spearUp': { // spear raised high over the head
      const hx = R[0] + 60, hy = sy - 150;
      line(ctx, [R, [R[0] + 70, sy - 40], [hx, hy]]); spear(ctx, hx - 6, hy + 220, hx + 10, 8);
      line(ctx, [L, [L[0] - 60, sy + 60], [L[0] - 80, sy - 10]]); after.push([L[0] - 80, sy - 10], [hx, hy]);
      break; }
    case 'umbrella': { // right arm straight up: the 3D umbrella handle is attached at UMB_HAND
      line(ctx, [R, [UMB_HAND[0], UMB_HAND[1]]]); after.push(UMB_HAND);
      line(ctx, [L, [L[0] - 70, sy + 40], [L[0] - 100, sy - 30]]); after.push([L[0] - 100, sy - 30]);
      break; }
    case 'cup': {
      line(ctx, [R, [R[0] + 40, sy + 110], [R[0] - 20, sy + 90]]);
      ctx.fillStyle = '#ffffff'; roundRect(ctx, R[0] - 52, sy + 40, 54, 64, 8); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#c8372d'; ctx.fillRect(R[0] - 49, sy + 62, 48, 16);
      for (const k of [0, 1]) curve(ctx, [R[0] - 36 + k * 18, sy + 30], [R[0] - 26 + k * 18, sy + 10], [R[0] - 36 + k * 18, sy - 10], 4);
      after.push([R[0] - 20, sy + 90]);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      break; }
    case 'megaphone': {
      line(ctx, [R, [R[0] + 30, sy + 30], [R[0] + 10, sy - 30]]);
      ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(R[0] - 10, sy - 70); ctx.lineTo(W - 6, sy - 140); ctx.lineTo(W - 6, sy + 10); ctx.lineTo(R[0] - 10, sy - 40); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      after.push([R[0] + 10, sy - 30]);
      line(ctx, [L, [L[0] - 62, sy + 80], [L[0] + 4, sy + 140]]);
      break; }
    case 'bug': { // offers / eats a bug
      line(ctx, [R, [R[0] + 50, sy + 60], [R[0] - 10, sy - 20]]);
      ctx.fillStyle = '#3c8a3a'; ctx.beginPath(); ctx.ellipse(R[0] - 18, sy - 40, 26, 17, -0.4, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      for (let i = -1; i <= 1; i++) { line(ctx, [[R[0] - 18 + i * 12, sy - 40], [R[0] - 30 + i * 14, sy - 66]], 3); line(ctx, [[R[0] - 18 + i * 12, sy - 40], [R[0] - 6 + i * 14, sy - 14]], 3); }
      after.push([R[0] - 10, sy - 20]);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      break; }
    case 'dance':
      line(ctx, [L, [L[0] - 80, sy - 40], [L[0] - 60, sy - 150]]); after.push([L[0] - 60, sy - 150]);
      line(ctx, [R, [R[0] + 90, sy + 30], [R[0] + 150, sy - 20]]); after.push([R[0] + 150, sy - 20]);
      break;
    case 'dance2':
      line(ctx, [L, [L[0] - 90, sy + 30], [L[0] - 150, sy - 20]]); after.push([L[0] - 150, sy - 20]);
      line(ctx, [R, [R[0] + 80, sy - 40], [R[0] + 60, sy - 150]]); after.push([R[0] + 60, sy - 150]);
      break;
    case 'phone':
      line(ctx, [L, [L[0] - 20, sy + 120], [256 - 20, sy + 100]]); line(ctx, [R, [R[0] + 20, sy + 120], [256 + 20, sy + 100]]);
      ctx.fillStyle = '#1b1f24'; roundRect(ctx, 226, sy + 40, 60, 96, 10); ctx.fill(); ctx.fillStyle = '#7ff0ff'; roundRect(ctx, 233, sy + 48, 46, 76, 5); ctx.fill();
      after.push([256 - 20, sy + 100], [256 + 20, sy + 100]);
      break;
    case 'facepalm':
      line(ctx, [R, [R[0] + 40, sy + 60], [256 + 30, HEAD.cy - 18]]); after.push([256 + 30, HEAD.cy - 18]);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      break;
    case 'letter': { // holds an open letter in front of the chest with both hands
      line(ctx, [L, [L[0] - 20, sy + 120], [204, sy + 96]]); line(ctx, [R, [R[0] + 20, sy + 120], [308, sy + 96]]);
      ctx.save(); ctx.translate(256, sy + 70); ctx.rotate(-0.06); ctx.fillStyle = '#fbf8ee'; ctx.fillRect(-70, -50, 140, 100); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(-70, -50, 140, 100);
      ctx.fillStyle = '#5a6a8a'; for (let i = 0; i < 5; i++) ctx.fillRect(-56, -34 + i * 17, 100 - (i % 3) * 22, 5); ctx.restore();
      after.push([204, sy + 96], [308, sy + 96]);
      break; }
    case 'envelope': { // hands an envelope forward (to the right)
      line(ctx, [R, [R[0] + 70, sy + 50], [R[0] + 120, sy + 20]]);
      ctx.fillStyle = '#fbf8ee'; ctx.fillRect(R[0] + 96, sy - 22, 84, 56); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(R[0] + 96, sy - 22, 84, 56);
      line(ctx, [[R[0] + 96, sy - 22], [R[0] + 138, sy + 8], [R[0] + 180, sy - 22]], 4); ctx.fillStyle = '#d94a3a'; ctx.fillRect(R[0] + 160, sy - 16, 14, 14);
      after.push([R[0] + 120, sy + 20]);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      break; }
    case 'write': { // writes on a pad held at the chest
      line(ctx, [L, [L[0] - 20, sy + 130], [200, sy + 120]]);
      ctx.fillStyle = '#fbf8ee'; ctx.save(); ctx.translate(250, sy + 100); ctx.rotate(0.12); ctx.fillRect(-60, -40, 120, 80); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(-60, -40, 120, 80);
      ctx.fillStyle = '#5a6a8a'; for (let i = 0; i < 3; i++) ctx.fillRect(-46, -24 + i * 18, 80 - i * 20, 5); ctx.restore();
      line(ctx, [R, [R[0] + 30, sy + 120], [290, sy + 90]]); line(ctx, [[282, sy + 96], [312, sy + 40]], 6);
      after.push([200, sy + 120], [290, sy + 90]);
      break; }
    case 'receiver': { // field-phone receiver at the ear
      line(ctx, [R, [R[0] + 50, sy + 60], [R[0] + 10, sy - 70]]);
      ctx.fillStyle = '#2b2f38'; roundRect(ctx, R[0] - 14, sy - 150, 34, 120, 14); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      after.push([R[0] + 10, sy - 70]);
      line(ctx, [L, [L[0] - 62, sy + 80], [L[0] + 4, sy + 140]]);
      break; }
    case 'point': // accusing finger to the right
      line(ctx, [R, [R[0] + 160, sy - 30]]); line(ctx, [[R[0] + 160, sy - 30], [R[0] + 196, sy - 40]], 8); after.push([R[0] + 160, sy - 30]);
      line(ctx, [L, [L[0] - 62, sy + 80], [L[0] + 4, sy + 140]]);
      break;
    case 'shake': // right hand forward for a handshake
      line(ctx, [R, [R[0] + 70, sy + 90], [R[0] + 150, sy + 70]]); after.push([R[0] + 150, sy + 70]);
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      break;
    case 'salute':
      line(ctx, [R, [R[0] + 60, sy - 20], [300, HEAD.cy - 68]]); after.push([300, HEAD.cy - 68]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'bike': // both hands forward on handlebars
      line(ctx, [L, [L[0] + 10, sy + 110], [L[0] + 120, sy + 120]]); line(ctx, [R, [R[0] + 40, sy + 110], [R[0] + 150, sy + 110]]);
      after.push([L[0] + 120, sy + 120], [R[0] + 150, sy + 110]);
      break;
    case 'lock': // right hand forward on the door lock, left arm tense
      line(ctx, [R, [R[0] + 70, sy + 70], [R[0] + 140, sy + 40]]); after.push([R[0] + 140, sy + 40]);
      line(ctx, [L, [L[0] - 24, sy + 90], [L[0] - 6, sy + 150]]); after.push([L[0] - 6, sy + 150]);
      break;
    case 'phoneEar': { // smartphone at the right ear
      line(ctx, [R, [R[0] + 70, sy + 50], [R[0] + 56, sy - 60]]);
      ctx.save(); ctx.translate(R[0] + 50, sy - 110); ctx.rotate(0.25); ctx.fillStyle = '#1b1f24'; roundRect(ctx, -20, -56, 40, 112, 9); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = o.screen || '#8fe6ff'; roundRect(ctx, -14, -48, 28, 94, 5); ctx.fill(); ctx.restore();
      after.push([R[0] + 56, sy - 60]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break; }
    case 'phoneLook': { // holds a glowing phone in front of the chest
      line(ctx, [L, [L[0] - 10, sy + 120], [238, sy + 92]]); line(ctx, [R, [R[0] + 10, sy + 120], [274, sy + 92]]);
      ctx.fillStyle = '#1b1f24'; roundRect(ctx, 222, sy + 20, 68, 112, 10); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = o.screen || '#8fe6ff'; roundRect(ctx, 229, sy + 28, 54, 94, 5); ctx.fill();
      after.push([238, sy + 92], [274, sy + 92]);
      break; }
    case 'cover': // both hands over the mouth
      line(ctx, [L, [L[0] - 30, sy + 40], [236, HEAD.cy + 58]]); line(ctx, [R, [R[0] + 30, sy + 40], [276, HEAD.cy + 58]]);
      after.push([236, HEAD.cy + 58], [276, HEAD.cy + 58]);
      break;
    case 'pie': { // holds a cherry pie in front
      line(ctx, [L, [L[0] - 20, sy + 110], [196, sy + 100]]); line(ctx, [R, [R[0] + 20, sy + 110], [316, sy + 100]]);
      ctx.fillStyle = '#d9d2c4'; ctx.beginPath(); ctx.ellipse(256, sy + 96, 92, 30, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#d99a4e'; ctx.beginPath(); ctx.ellipse(256, sy + 88, 78, 24, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a8202c'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(206 + i * 20, sy + 84 + (i % 2) * 8, 7, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#f0c27a'; ctx.lineWidth = 5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(206 + i * 30, sy + 70); ctx.lineTo(226 + i * 30, sy + 106); ctx.stroke(); }
      for (const k of [0, 1]) curve(ctx, [238 + k * 34, sy + 50], [250 + k * 34, sy + 26], [238 + k * 34, sy + 2], 4);
      after.push([196, sy + 100], [316, sy + 100]);
      break; }
    case 'finger': // raised index finger: a warning
      line(ctx, [R, [R[0] + 60, sy + 30], [R[0] + 70, sy - 80]]); line(ctx, [[R[0] + 70, sy - 80], [R[0] + 70, sy - 118]], 8); after.push([R[0] + 70, sy - 80]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'knock': // fist raised forward to knock
      line(ctx, [R, [R[0] + 90, sy + 10], [R[0] + 130, sy - 70]]); after.push([R[0] + 130, sy - 70]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'tuck': // leans over a bed: both hands forward and low
      line(ctx, [L, [L[0] + 30, sy + 120], [L[0] + 120, sy + 170]]); line(ctx, [R, [R[0] + 60, sy + 100], [R[0] + 140, sy + 150]]);
      after.push([L[0] + 120, sy + 170], [R[0] + 140, sy + 150]);
      break;
    case 'switch': // right hand up at a wall switch beside the body
      line(ctx, [R, [R[0] + 70, sy + 40], [R[0] + 118, sy - 34]]); after.push([R[0] + 118, sy - 34]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'torch': { // flashlight raised forward and up (the 3D beam is added in the scene)
      line(ctx, [R, [R[0] + 70, sy + 10], [R[0] + 120, sy - 70]]);
      ctx.save(); ctx.translate(R[0] + 128, sy - 84); ctx.rotate(-0.7); ctx.fillStyle = '#3a3e46'; roundRect(ctx, -14, -46, 28, 74, 6); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = o.torchOn ? '#fff6c8' : '#9aa0a8'; ctx.beginPath(); ctx.ellipse(0, -48, 20, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
      after.push([R[0] + 120, sy - 70]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break; }
    case 'pot': { // red enamel pot of borscht held in front, steam
      line(ctx, [L, [L[0] - 30, sy + 100], [176, sy + 96]]); line(ctx, [R, [R[0] + 30, sy + 100], [336, sy + 96]]);
      ctx.fillStyle = '#c8302c'; roundRect(ctx, 180, sy + 60, 152, 104, 22); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#f2efe6'; for (const [px, py] of [[214, 100], [256, 126], [296, 104]]) { ctx.beginPath(); ctx.arc(px, sy + py, 10, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#e04a40'; ctx.beginPath(); ctx.ellipse(256, sy + 60, 82, 16, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(256, sy + 46, 10, 0, 7); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(256 + k * 40, sy + 34); ctx.quadraticCurveTo(256 + k * 40 + 16, sy + 6, 256 + k * 40, sy - 20); ctx.quadraticCurveTo(256 + k * 40 - 14, sy - 40, 256 + k * 40 + 4, sy - 60); ctx.stroke(); }
      after.push([176, sy + 96], [336, sy + 96]);
      break; }
    case 'crazy': // finger twirling at the temple: «he's lost it»
      line(ctx, [R, [R[0] + 64, sy + 20], [HEAD.cx + HEAD.rx + 12, HEAD.cy - 20]]); after.push([HEAD.cx + HEAD.rx + 12, HEAD.cy - 20]);
      ctx.lineWidth = 5; ctx.strokeStyle = INK; for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(HEAD.cx + HEAD.rx + 46, HEAD.cy - 64, 16 + k * 12, 0.5, 5.2); ctx.stroke(); }
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'suitcase': { // walks away with a suitcase in the right hand
      line(ctx, [R, [R[0] + 30, sy + 150]]); after.push([R[0] + 30, sy + 150]);
      ctx.fillStyle = o.caseColor || '#8a5a33'; roundRect(ctx, R[0] - 20, sy + 160, 110, 84, 10); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#d8b060'; ctx.fillRect(R[0] - 4, sy + 175, 10, 14); ctx.fillRect(R[0] + 64, sy + 175, 10, 14);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break; }
    case 'throw': // both arms flung up: the plate is in the air
      line(ctx, [L, [L[0] - 80, sy - 60], [L[0] - 60, sy - 150]]); after.push([L[0] - 60, sy - 150]);
      line(ctx, [R, [R[0] + 80, sy - 60], [R[0] + 60, sy - 150]]); after.push([R[0] + 60, sy - 150]);
      break;
    case 'reach': // hand stretched forward-low towards a phone, hesitating
      line(ctx, [R, [R[0] + 90, sy + 80], [R[0] + 150, sy + 90]]); after.push([R[0] + 150, sy + 90]);
      line(ctx, [L, [L[0] - 30, sy + 150]]); after.push([L[0] - 30, sy + 150]);
      break;
    case 'armrest': // sitting: forearms on the armrests
      line(ctx, [L, [L[0] - 50, sy + 120], [L[0] - 20, sy + 170]]); after.push([L[0] - 20, sy + 170]);
      line(ctx, [R, [R[0] + 50, sy + 120], [R[0] + 20, sy + 170]]); after.push([R[0] + 20, sy + 170]);
      break;
    case 'smoke': { // cigarette at the lips, other hand under the elbow
      line(ctx, [L, [L[0] + 10, sy + 110], [L[0] + 110, sy + 96]]); after.push([L[0] + 110, sy + 96]);
      const hx = 330, hy = 372; line(ctx, [R, [R[0] + 46, sy + 70], [hx, hy]]); after.push([hx, hy]);
      cig(ctx, 268, 350, -0.32, o.ember ?? 1); break; }
    case 'smokeOut': { // cigarette held away from the face (exhale)
      line(ctx, [L, [L[0] - 30, sy + 140]]); after.push([L[0] - 30, sy + 140]);
      const hx = R[0] + 92, hy = sy + 20; line(ctx, [R, [R[0] + 60, sy + 90], [hx, hy]]); after.push([hx, hy]);
      cig(ctx, hx + 4, hy - 8, -0.6, o.ember ?? 1); break; }
    case 'stub': { // presses the cigarette down into an ashtray in front
      line(ctx, [L, [L[0] - 30, sy + 140]]); after.push([L[0] - 30, sy + 140]);
      const hx = R[0] + 40, hy = sy + 190; line(ctx, [R, [R[0] + 60, sy + 100], [hx, hy]]); after.push([hx, hy]);
      cig(ctx, hx - 4, hy + 10, 1.35, 0); break; }
    case 'oath': // right palm raised, left hand on the heart
      line(ctx, [R, [R[0] + 56, sy - 40], [R[0] + 60, sy - 140]]); after.push([R[0] + 60, sy - 140]);
      line(ctx, [L, [L[0] + 30, sy + 80], [L[0] + 70, sy + 40]]); after.push([L[0] + 70, sy + 40]);
      break;
    case 'rip': { // both fists pull a price tag apart in front of the chest
      line(ctx, [L, [L[0] + 10, sy + 70], [L[0] + 60, sy + 60]]); after.push([L[0] + 60, sy + 60]);
      line(ctx, [R, [R[0] - 10, sy + 70], [R[0] - 60, sy + 60]]); after.push([R[0] - 60, sy + 60]);
      if (o.tagRip !== false) { ctx.save(); ctx.translate(256, sy + 40); ctx.rotate(-0.25); ctx.fillStyle = '#fff6d8'; roundRect(ctx, -26, -18, 52, 36, 6); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = '#d43a2f'; ctx.font = '900 16px Inter'; ctx.textAlign = 'center'; ctx.fillText('₴', 0, 6); ctx.restore(); }
      break; }
    case 'cake': { // a plate with a slice of cake in the right hand, fork in the left
      line(ctx, [R, [R[0] + 40, sy + 100], [R[0] + 70, sy + 80]]); after.push([R[0] + 70, sy + 80]);
      line(ctx, [L, [L[0] + 20, sy + 90], [L[0] + 70, sy + 60]]); after.push([L[0] + 70, sy + 60]);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(R[0] + 78, sy + 66, 62, 14, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#f5d9a8'; ctx.beginPath(); ctx.moveTo(R[0] + 50, sy + 60); ctx.lineTo(R[0] + 110, sy + 60); ctx.lineTo(R[0] + 100, sy + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.moveTo(R[0] + 52, sy + 44); ctx.lineTo(R[0] + 108, sy + 44); ctx.lineTo(R[0] + 106, sy + 34); ctx.lineTo(R[0] + 54, sy + 34); ctx.fill();
      ctx.fillStyle = '#f0f0f0'; ctx.beginPath(); ctx.ellipse(R[0] + 100, sy + 4, 16, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d42a3a'; ctx.beginPath(); ctx.arc(R[0] + 100, sy - 8, 9, 0, 7); ctx.fill(); ctx.stroke();
      line(ctx, [[L[0] + 70, sy + 60], [L[0] + 96, sy + 10]], 6); break; }
    case 'remote': // TV remote pointed forward-right, other arm lazy
      line(ctx, [L, [L[0] - 30, sy + 140]]); after.push([L[0] - 30, sy + 140]);
      line(ctx, [R, [R[0] + 70, sy + 60], [R[0] + 120, sy + 40]]); after.push([R[0] + 120, sy + 40]);
      ctx.save(); ctx.translate(R[0] + 132, sy + 30); ctx.rotate(-0.3); ctx.fillStyle = '#2a2a30'; roundRect(ctx, -10, -40, 26, 70, 8); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#e83a3a'; ctx.beginPath(); ctx.arc(3, -26, 5, 0, 7); ctx.fill(); ctx.restore();
      break;
    case 'slap': // arm flung out sideways-down: hits the snooze button
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      line(ctx, [R, [R[0] + 90, sy + 40], [R[0] + 150, sy + 90]]); after.push([R[0] + 150, sy + 90]);
      break;
    case 'scratch': // hand raised forward to the door, scratching a tally mark
      line(ctx, [L, [L[0] - 30, sy + 140]]); after.push([L[0] - 30, sy + 140]);
      line(ctx, [R, [R[0] + 70, sy - 10], [R[0] + 120, sy - 60]]); after.push([R[0] + 120, sy - 60]);
      break;
    case 'handle': // right arm straight forward at chest height: pulls the fridge handle
      line(ctx, [L, [L[0] - 30, sy + 140]]); after.push([L[0] - 30, sy + 140]);
      line(ctx, [R, [R[0] + 80, sy + 40], [R[0] + 160, sy + 30]]); after.push([R[0] + 160, sy + 30]);
      break;
    case 'bagUp': { // a bag of frozen dumplings raised overhead like a trophy, other fist up
      line(ctx, [L, [L[0] - 60, sy - 50], [L[0] - 50, sy - 140]]); after.push([L[0] - 50, sy - 140]);
      const hx = R[0] + 50, hy = sy - 170; line(ctx, [R, [R[0] + 70, sy - 70], [hx, hy]]); after.push([hx, hy]);
      ctx.save(); ctx.translate(hx + 10, hy - 70); ctx.rotate(0.15);
      ctx.fillStyle = '#e8f2fa'; roundRect(ctx, -58, -60, 116, 120, 16); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#2f6fd0'; ctx.fillRect(-52, -22, 104, 34); ctx.fillStyle = '#ffffff'; ctx.font = '900 17px Inter'; ctx.textAlign = 'center'; ctx.fillText('ПЕЛЬМЕНІ', 0, 2);
      ctx.fillStyle = '#d43a2f'; ctx.font = '900 20px Inter'; ctx.fillText('2025', 0, 40);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-46 + (i * 37) % 92, -50 + (i * 23) % 100, 4, 0, 7); ctx.fill(); }
      ctx.restore(); break; }
    case 'shopUp': { // a paper shopping bag «ПОЛЕГШЕННЯ» raised like a trophy, other fist up
      line(ctx, [L, [L[0] - 60, sy - 50], [L[0] - 50, sy - 140]]); after.push([L[0] - 50, sy - 140]);
      const hx = R[0] + 50, hy = sy - 150; line(ctx, [R, [R[0] + 70, sy - 60], [hx, hy]]); after.push([hx, hy]);
      ctx.save(); ctx.translate(hx + 14, hy - 66); ctx.rotate(0.12);
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -56, 26, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#e8c890'; ctx.beginPath(); ctx.moveTo(-66, -56); ctx.lineTo(66, -56); ctx.lineTo(74, 70); ctx.lineTo(-74, 70); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2fb3a0'; ctx.fillRect(-62, -20, 124, 40); ctx.fillStyle = '#ffffff'; ctx.font = '900 15px Inter'; ctx.textAlign = 'center'; ctx.fillText('ПОЛЕГШЕННЯ', 0, 6);
      ctx.restore(); break; }
    case 'haul': // «Пірат без моря»: hauling a rope over the shoulder — both fists forward-up on one side, leaning
      line(ctx, [L, [L[0] + 30, sy + 40], [R[0] + 70, sy - 40]]); line(ctx, [R, [R[0] + 50, sy + 10], [R[0] + 120, sy - 70]]);
      after.push([R[0] + 70, sy - 40], [R[0] + 120, sy - 70]);
      break;
    case 'wheel': // both hands on a ship's wheel in front of the chest
      line(ctx, [L, [L[0] - 30, sy + 70], [236, sy + 60]]); line(ctx, [R, [R[0] + 30, sy + 70], [276, sy + 54]]);
      after.push([236, sy + 60], [276, sy + 54]);
      break;
    case 'laugh': // holding the belly with both hands
      line(ctx, [L, [L[0] - 50, sy + 90], [226, sy + 130]]); line(ctx, [R, [R[0] + 50, sy + 90], [286, sy + 130]]);
      after.push([226, sy + 130], [286, sy + 130]);
      break;
    case 'sack': // a sack of sand on the shoulder, held by both hands above the head side
      ctx.fillStyle = '#c8a870'; ctx.beginPath(); ctx.ellipse(R[0] + 20, sy - 70, 70, 46, -0.3, 0, 7); ctx.fill(); ctx.lineWidth = LW * 0.8; ctx.strokeStyle = INK; ctx.stroke();
      line(ctx, [L, [L[0] + 20, sy - 40], [R[0] - 20, sy - 80]]); line(ctx, [R, [R[0] + 40, sy - 20], [R[0] + 60, sy - 60]]);
      after.push([R[0] - 20, sy - 80], [R[0] + 60, sy - 60]);
      break;
    case 'grip': // «Серце»: both hands clutch the chest, elbows out (holding the heart in)
      line(ctx, [L, [L[0] - 46, sy + 70], [L[0] + 74, sy + 40]]); line(ctx, [R, [R[0] + 46, sy + 70], [R[0] - 74, sy + 46]]);
      after.push([L[0] + 74, sy + 40], [R[0] - 74, sy + 46]);
      break;
    case 'fists': // «Серце»: straining, fists on the knees
      line(ctx, [L, [L[0] - 40, sy + 90], [L[0] + 10, sy + 170]]); line(ctx, [R, [R[0] + 40, sy + 90], [R[0] - 10, sy + 170]]);
      after.push([L[0] + 10, sy + 170], [R[0] - 10, sy + 170]);
      break;
    case 'knees': // «Серце»: relaxed, hands resting loosely on the knees, palms open
      line(ctx, [L, [L[0] - 26, sy + 100], [L[0] + 30, sy + 176]]); line(ctx, [R, [R[0] + 26, sy + 100], [R[0] - 30, sy + 176]]);
      after.push([L[0] + 30, sy + 176], [R[0] - 30, sy + 176]);
      break;
    case 'glassApple': { // «Серце»: mom offers a glass of water (right) and an apple (left)
      line(ctx, [R, [R[0] + 60, sy + 70], [R[0] + 96, sy - 10]]);
      ctx.fillStyle = 'rgba(190,225,250,0.9)'; roundRect(ctx, R[0] + 70, sy - 96, 54, 82, 8); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#6fb8ef'; ctx.fillRect(R[0] + 73, sy - 62, 48, 45); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(R[0] + 78, sy - 90, 8, 60);
      after.push([R[0] + 96, sy - 10]);
      line(ctx, [L, [L[0] - 60, sy + 70], [L[0] - 96, sy - 6]]);
      ctx.fillStyle = '#d83a32'; ctx.beginPath(); ctx.arc(L[0] - 100, sy - 44, 30, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(L[0] - 110, sy - 56, 8, 5, -0.6, 0, 7); ctx.fill();
      line(ctx, [[L[0] - 100, sy - 74], [L[0] - 94, sy - 90]], 6); ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.ellipse(L[0] - 84, sy - 86, 14, 7, -0.4, 0, 7); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
      after.push([L[0] - 96, sy - 6]);
      break; }
    case 'passportUp': // «Люся і Василь»: right hand raised with the passport (3D prop), left hand on hip
      line(ctx, [L, [L[0] - 62, sy + 80], [L[0] + 4, sy + 140]]);
      line(ctx, [R, [R[0] + 50, sy - 30], [R[0] + 40, sy - 110]]); after.push([R[0] + 40, sy - 110]);
      break;
    case 'lap': // hands folded on the lap (old couple on the bench)
      line(ctx, [L, [L[0] + 10, sy + 120], [256 - 14, sy + 150]]); line(ctx, [R, [R[0] - 10, sy + 120], [256 + 14, sy + 150]]);
      after.push([256 - 14, sy + 150], [256 + 14, sy + 150]);
      break;
    case 'hold': // both hands in front of the chest, carrying something (the 3D prop is placed in the scene)
      line(ctx, [L, [L[0] + 20, sy + 110], [L[0] + 90, sy + 120]]); line(ctx, [R, [R[0] - 20, sy + 110], [R[0] - 70, sy + 120]]);
      after.push([L[0] + 90, sy + 120], [R[0] - 70, sy + 120]);
      break;
    case 'run': // arms pumping, a crumpled contract in the right fist
      line(ctx, [L, [L[0] - 60, sy + 70], [L[0] - 20, sy + 140]]); after.push([L[0] - 20, sy + 140]);
      line(ctx, [R, [R[0] + 60, sy + 40], [R[0] + 110, sy - 30]]); after.push([R[0] + 110, sy - 30]);
      if (o.paper) { ctx.save(); ctx.translate(R[0] + 120, sy - 70); ctx.rotate(0.3); ctx.fillStyle = '#fff8e8'; roundRect(ctx, -34, -40, 68, 80, 6); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#e83a3a'; ctx.font = '900 16px Inter'; ctx.textAlign = 'center'; ctx.fillText('УГОДА', 0, -16); ctx.strokeStyle = '#9a9080'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-24, i * 12); ctx.lineTo(24, i * 12); ctx.stroke(); } ctx.restore(); }
      break;
    case 'stretch': // morning stretch: both arms straight up
      line(ctx, [L, [L[0] - 40, sy - 90], [L[0] - 30, sy - 190]]); line(ctx, [R, [R[0] + 40, sy - 90], [R[0] + 30, sy - 190]]);
      after.push([L[0] - 30, sy - 190], [R[0] + 30, sy - 190]);
      break;
    case 'note': // both hands press a sticky note forward-right onto a door
      line(ctx, [L, [L[0] + 40, sy + 60], [R[0] + 70, sy + 10]]); after.push([R[0] + 70, sy + 10]);
      line(ctx, [R, [R[0] + 70, sy + 70], [R[0] + 110, sy + 30]]); after.push([R[0] + 110, sy + 30]);
      break;
    default: // down
      line(ctx, [L, [L[0] - 34, sy + 150]]); after.push([L[0] - 34, sy + 150]);
      line(ctx, [R, [R[0] + 34, sy + 150]]); after.push([R[0] + 34, sy + 150]);
  }
  return after;
}

function cig(ctx, x, y, rot, ember = 1) { // cigarette: filter, paper, glowing ember, a curl of ash
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = '#e0a050'; roundRect(ctx, -6, -6, 22, 12, 3); ctx.fill(); ctx.fillStyle = '#fbf8f0'; roundRect(ctx, 14, -6, 46, 12, 3); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; roundRect(ctx, -6, -6, 66, 12, 4); ctx.stroke();
  ctx.fillStyle = ember > 0 ? `rgb(255,${Math.round(90 + 60 * (1 - ember))},40)` : '#8a8a8a'; ctx.beginPath(); ctx.arc(62, 0, 7, 0, 7); ctx.fill();
  ctx.restore();
}
function spear(ctx, x0, y0, x1, y1) {
  line(ctx, [[x0, y0], [x1, y1]], 12); ctx.lineWidth = 7; ctx.strokeStyle = '#a8784a'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0); ctx.save(); ctx.translate(x1, y1); ctx.rotate(a);
  ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(-6, -20); ctx.lineTo(-6, 20); ctx.closePath(); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#d94a3a'; ctx.fillRect(-26, -14, 14, 28); ctx.restore();
}
export const UMB_HAND = [395, 300];

function bodyPath(ctx) { // egg: narrow shoulders, round wide bottom
  const { x, y, w, h } = TORSO, cx = x + w / 2; ctx.beginPath(); ctx.moveTo(cx, y);
  ctx.bezierCurveTo(cx + w * 0.4, y, cx + w * 0.52, y + h * 0.42, cx + w * 0.5, y + h * 0.66);
  ctx.bezierCurveTo(cx + w * 0.48, y + h * 1.02, cx - w * 0.48, y + h * 1.02, cx - w * 0.5, y + h * 0.66);
  ctx.bezierCurveTo(cx - w * 0.52, y + h * 0.42, cx - w * 0.4, y, cx, y); ctx.closePath();
}
function torso(ctx, o) {
  const { x, y, w, h, r } = TORSO;
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, shade(o.color, 1.1)); g.addColorStop(0.55, o.color); g.addColorStop(1, shade(o.color, 0.8));
  ctx.fillStyle = g; bodyPath(ctx); ctx.fill();
  ctx.save(); bodyPath(ctx); ctx.clip();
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
  } else if (o.outfit === 'robe') { // sky-city robe: gold hem + cloud emblem
    ctx.fillStyle = '#f2c230'; ctx.fillRect(x, y + h - 40, w, 16); ctx.fillRect(250, y, 12, h);
    ctx.fillStyle = '#ffffff'; for (const [cx2, r] of [[200, 20], [222, 26], [246, 20]]) { ctx.beginPath(); ctx.arc(cx2, y + 80, r, 0, 7); ctx.fill(); }
    ctx.fillRect(184, y + 80, 76, 20);
  } else if (o.outfit === 'tribal') { // zigzag band + belt of leaves
    ctx.fillStyle = o.trim || '#f2e6c8'; ctx.beginPath(); ctx.moveTo(x, y + 90);
    for (let i = 0; i <= 10; i++) ctx.lineTo(x + i * w / 10, y + (i % 2 ? 70 : 110)); ctx.lineTo(x + w, y + 128);
    for (let i = 10; i >= 0; i--) ctx.lineTo(x + i * w / 10, y + (i % 2 ? 108 : 148)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4f8f2f'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(x + 14 + i * 26, y + h - 40, 13, 30, (i - 4) * 0.08, 0, 7); ctx.fill(); }
  } else if (o.outfit === 'post') { // postal jacket: collar, buttons, envelope patch
    ctx.fillStyle = shade(o.color, 0.78); ctx.beginPath(); ctx.moveTo(206, y); ctx.lineTo(256, y + 60); ctx.lineTo(306, y); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(256, y + 90 + i * 40, 7, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fbf8ee'; ctx.fillRect(x + 36, y + 60, 50, 34); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(x + 36, y + 60, 50, 34);
    line(ctx, [[x + 36, y + 60], [x + 61, y + 80], [x + 86, y + 60]], 4);
  } else if (o.outfit === 'pajama') { // vertical stripes, piped collar, buttons, pocket
    ctx.fillStyle = shade(o.color, 1.25); for (let i = 0; i < 8; i++) ctx.fillRect(x + 8 + i * 30, y, 12, h);
    ctx.fillStyle = o.trim || '#f2efe6'; ctx.beginPath(); ctx.moveTo(206, y); ctx.lineTo(256, y + 64); ctx.lineTo(306, y); ctx.lineTo(296, y); ctx.lineTo(256, y + 46); ctx.lineTo(216, y); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f2efe6'; ctx.beginPath(); ctx.arc(256, y + 92 + i * 42, 8, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.fillStyle = shade(o.color, 0.85); roundRect(ctx, x + 136, y + 120, 52, 48, 6); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    if (o.pocketGlow) { ctx.fillStyle = o.pocketGlow; roundRect(ctx, x + 146, y + 112, 32, 16, 4); ctx.fill(); }
  } else if (o.outfit === 'apron') { // house dress + white apron with cherries
    ctx.fillStyle = shade(o.color, 1.2); for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x + (i * 53) % w, y + ((i * 37) % h), 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fbf8f0'; roundRect(ctx, 196, y + 70, 120, h - 70, 24); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#c8202c'; for (const [ax, ay] of [[226, 130], [270, 160], [240, 200], [286, 214]]) { ctx.beginPath(); ctx.arc(ax, y + ay, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(ax + 14, y + ay + 4, 9, 0, 7); ctx.fill(); line(ctx, [[ax, y + ay - 8], [ax + 8, y + ay - 26], [ax + 14, y + ay - 4]], 3); }
  } else if (o.outfit === 'nightgown') { // soft nightgown: polka dots + lace collar
    ctx.fillStyle = shade(o.color, 1.3); for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.arc(x + (i * 47) % w, y + 20 + ((i * 29) % (h - 20)), 6, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fbf8f0'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(196 + i * 15, y + 10 + Math.sin(i / 8 * Math.PI) * 30, 11, 0, 7); ctx.fill(); }
  } else if (o.outfit === 'shawl') { // grandma: flowered shawl with fringe
    ctx.fillStyle = shade(o.color, 0.8); ctx.beginPath(); ctx.moveTo(x - 10, y + 10); ctx.lineTo(x + w + 10, y + 10); ctx.lineTo(256, y + 170); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 14; i++) { const fx = x + 20 + (i * 61) % (w - 40), fy = y + 24 + (i * 23) % 90; ctx.fillStyle = ['#e23b3b', '#f2c230', '#f2efe6'][i % 3]; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(fx + Math.cos(k * 1.26) * 8, fy + Math.sin(k * 1.26) * 8, 6, 0, 7); ctx.fill(); } }
    ctx.strokeStyle = shade(o.color, 0.6); ctx.lineWidth = 3; for (let i = 0; i < 18; i++) { const t = i / 17; ctx.beginPath(); ctx.moveTo(x + t * (256 - x), y + 10 + t * 160); ctx.lineTo(x + t * (256 - x) - 4, y + 30 + t * 160); ctx.stroke(); }
  } else if (o.outfit === 'cardigan') { // knitted cardigan: cable stripes, big buttons, shirt collar
    ctx.strokeStyle = shade(o.color, 0.78); ctx.lineWidth = 6; for (const cx2 of [x + 40, x + 70, x + w - 70, x + w - 40]) { ctx.beginPath(); for (let yy = y; yy < y + h; yy += 14) { ctx.moveTo(cx2 - 8, yy); ctx.lineTo(cx2, yy + 7); ctx.lineTo(cx2 + 8, yy); } ctx.stroke(); }
    ctx.fillStyle = '#e8e2d0'; ctx.beginPath(); ctx.moveTo(220, y); ctx.lineTo(256, y + 70); ctx.lineTo(292, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a9ab8'; ctx.beginPath(); ctx.moveTo(234, y); ctx.lineTo(256, y + 50); ctx.lineTo(278, y); ctx.closePath(); ctx.fill();
    line(ctx, [[256, y + 70], [256, y + h]], 6);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(270, y + 96 + i * 34, 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = shade(o.color, 0.85); roundRect(ctx, x + 40, y + 140, 50, 44, 8); ctx.fill(); roundRect(ctx, x + w - 90, y + 140, 50, 44, 8); ctx.fill();
  } else if (o.outfit === 'housecoat') { // flowered housecoat (халат) with a belt
    for (let i = 0; i < 22; i++) { const fx = x + 10 + (i * 67) % (w - 20), fy = y + 16 + (i * 41) % (h - 20); ctx.fillStyle = ['#f2c230', '#f2efe6', '#e06a7a'][i % 3]; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(fx + Math.cos(k * 1.26) * 7, fy + Math.sin(k * 1.26) * 7, 5.5, 0, 7); ctx.fill(); } ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = shade(o.color, 0.75); ctx.beginPath(); ctx.moveTo(206, y); ctx.lineTo(256, y + 90); ctx.lineTo(306, y); ctx.lineTo(290, y); ctx.lineTo(256, y + 60); ctx.lineTo(222, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(o.color, 0.7); ctx.fillRect(x, y + h * 0.56, w, 20); line(ctx, [[300, y + h * 0.56 + 18], [316, y + h * 0.56 + 70]], 8); line(ctx, [[300, y + h * 0.56 + 18], [282, y + h * 0.56 + 66]], 8);
  } else if (o.outfit === 'disco') { // 1979: shirt with a huge collar, open neck
    ctx.fillStyle = shade(o.color, 1.25); for (let i = 0; i < 7; i++) ctx.fillRect(x, y + 20 + i * 34, w, 10);
    ctx.fillStyle = '#fbf6e6'; ctx.beginPath(); ctx.moveTo(200, y - 4); ctx.lineTo(256, y + 64); ctx.lineTo(222, y + 96); ctx.lineTo(176, y + 14); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(312, y - 4); ctx.lineTo(256, y + 64); ctx.lineTo(290, y + 96); ctx.lineTo(336, y + 14); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.moveTo(236, y); ctx.lineTo(256, y + 62); ctx.lineTo(276, y); ctx.closePath(); ctx.fill();
  } else if (o.outfit === 'dress') { // polka-dot dress with a white collar
    ctx.fillStyle = '#fbf6e6'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x + (i * 53) % w, y + 30 + ((i * 31) % (h - 30)), 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(256 + sx * 30, y + 14, 34, 20, sx * 0.3, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
    ctx.fillStyle = shade(o.color, 0.7); ctx.fillRect(x, y + h * 0.5, w, 14);
  } else if (o.outfit === 'tee') {
    ctx.fillStyle = o.trim || '#ffffff'; ctx.font = '900 46px Inter'; ctx.textAlign = 'center'; ctx.fillText(o.print || 'CREW', 256, y + 130);
  } else if (o.outfit === 'suit') { // «Таблетка правди»: a politician's suit — white shirt V, lapels, a tie, a flag pin
    ctx.strokeStyle = shade(o.color, 1.35); ctx.globalAlpha = 0.35; ctx.lineWidth = 2; for (let px = x + 8; px < x + w; px += 14) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke(); } ctx.globalAlpha = 1; // pinstripes
    ctx.fillStyle = '#f6f4ee'; ctx.beginPath(); ctx.moveTo(222, y + 4); ctx.lineTo(290, y + 4); ctx.lineTo(256, y + 140); ctx.closePath(); ctx.fill();
    ctx.fillStyle = o.tie || '#c8282e'; ctx.beginPath(); ctx.moveTo(246, y + 10); ctx.lineTo(266, y + 10); ctx.lineTo(262, y + 26); ctx.lineTo(272, y + 120); ctx.lineTo(256, y + 140); ctx.lineTo(240, y + 120); ctx.lineTo(250, y + 26); ctx.closePath(); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = shade(o.color, 0.72); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + sx * 34, y + 2); ctx.lineTo(256 + sx * 86, y + 50); ctx.lineTo(256 + sx * 12, y + 150); ctx.closePath(); ctx.fill(); }
    ctx.lineWidth = 3; ctx.strokeStyle = shade(o.color, 0.5); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + sx * 34, y + 2); ctx.lineTo(256 + sx * 86, y + 50); ctx.lineTo(256 + sx * 12, y + 150); ctx.stroke(); }
    for (let i = 0; i < 2; i++) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(256, y + 170 + i * 30, 6, 0, 7); ctx.fill(); }
    ctx.fillStyle = shade(o.color, 0.6); ctx.fillRect(x + 150, y + 175, 40, 8); // pocket
    if (o.pin) { ctx.fillStyle = '#2a6ac8'; ctx.fillRect(196, y + 60, 14, 6); ctx.fillStyle = '#f2c230'; ctx.fillRect(196, y + 66, 14, 6); }
  } else if (o.outfit === 'captain') { // «Пірат без моря»: long captain's coat — white shirt V, wide lapels, gold buttons, belt with a buckle
    ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.moveTo(226, y + 6); ctx.lineTo(286, y + 6); ctx.lineTo(256, y + 120); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(o.color, 0.7); for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(256 + sx * 30, y + 6); ctx.lineTo(256 + sx * 80, y + 40); ctx.lineTo(256 + sx * 8, y + 130); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#3a2416'; ctx.fillRect(x, y + h * 0.62, w, 24); ctx.fillStyle = '#e8b830'; roundRect(ctx, 236, y + h * 0.62 - 4, 40, 32, 5); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { ctx.fillStyle = '#e8b830'; ctx.beginPath(); ctx.arc(256 + sx * 34, y + 150 + i * 30 - (i > 0 ? 0 : 0), 7, 0, 7); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  } else if (o.outfit === 'sailor') { // striped sailor shirt + a rope belt
    ctx.fillStyle = shade(o.color, 0.6); for (let i = 0; i < 6; i++) ctx.fillRect(x, y + 26 + i * 38, w, 15);
    ctx.fillStyle = '#c8a060'; ctx.fillRect(x, y + h * 0.64, w, 14); ctx.strokeStyle = shade('#c8a060', 0.6); ctx.lineWidth = 3; for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(x + i * 20, y + h * 0.64); ctx.lineTo(x + i * 20 + 12, y + h * 0.64 + 14); ctx.stroke(); }
  } else if (o.outfit === 'stripes') {
    ctx.fillStyle = shade(o.color, 0.78);
    for (let i = 0; i < 5; i++) ctx.fillRect(x, y + 30 + i * 46, w, 18);
  }
  ctx.restore();
  ctx.lineWidth = LW; ctx.strokeStyle = INK; bodyPath(ctx); ctx.stroke();
  if (o.wet) { ctx.fillStyle = 'rgba(150,200,235,0.85)'; for (let i = 0; i < 12; i++) { const dx = x + 20 + (i * 47) % (w - 40), dy = y + 40 + (i * 61) % (h - 60); ctx.beginPath(); ctx.ellipse(dx, dy, 5, 12, 0, 0, 7); ctx.fill(); } }
  if (o.necklace) { // teeth necklace
    curve(ctx, [190, y + 12], [256, y + 90], [322, y + 12], 4);
    ctx.fillStyle = '#fbf6e6'; for (let i = 0; i < 7; i++) { const t = i / 6, px = 196 + t * 120, py = y + 16 + Math.sin(t * Math.PI) * 52;
      ctx.beginPath(); ctx.moveTo(px - 7, py); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 24); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
  }
  if (o.scarf) {
    ctx.fillStyle = o.scarf; roundRect(ctx, 176, y - 8, 160, 34, 16); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(300, y + 14); ctx.lineTo(372, y + 50); ctx.lineTo(362, y + 82); ctx.lineTo(290, y + 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (o.bag) { // postal satchel: strap across the chest, bag on the right hip
    ctx.lineWidth = 22; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(176, y + 8); ctx.lineTo(352, y + h - 70); ctx.stroke();
    ctx.lineWidth = 12; ctx.strokeStyle = '#7a4a28'; ctx.stroke();
    ctx.fillStyle = '#8a5a33'; roundRect(ctx, 306, y + h - 110, 120, 104, 14); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#6b4226'; roundRect(ctx, 306, y + h - 110, 120, 48, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbf8ee'; ctx.fillRect(324, y + h - 128, 60, 22); ctx.lineWidth = 4; ctx.strokeRect(324, y + h - 128, 60, 22);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(366, y + h - 64, 9, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (o.badge) { // lanyard + badge
    line(ctx, [[222, y + 6], [256, y + 118], [290, y + 6]], 4);
    ctx.fillStyle = '#ffffff'; roundRect(ctx, 214, y + 112, 84, 58, 8); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#d43a2f'; ctx.fillRect(218, y + 116, 76, 14);
    ctx.fillStyle = INK; ctx.font = '900 17px Inter'; ctx.textAlign = 'center';
    ctx.fillText(o.badge, 256, y + 156);
  }
}

function backHair(ctx, o) {
  const { cx, cy, rx, ry } = HEAD;
  if (o.hair === 'long' || o.hair === 'shag') { // hair mass behind the head, down to the shoulders
    const len = o.hair === 'long' ? 170 : 80; ctx.fillStyle = o.hairColor; ctx.beginPath(); ctx.moveTo(cx - rx - 14, cy - 20);
    ctx.quadraticCurveTo(cx - rx - 30, cy + len * 0.6, cx - rx + 10, cy + len); ctx.lineTo(cx + rx - 10, cy + len); ctx.quadraticCurveTo(cx + rx + 30, cy + len * 0.6, cx + rx + 14, cy - 20);
    ctx.quadraticCurveTo(cx, cy - ry - 70, cx - rx - 14, cy - 20); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = shade(o.hairColor, 0.72); ctx.fillRect(cx + 40, cy - ry - 80, rx + 60, len + ry + 120); ctx.restore();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (o.hair === 'pony') { // high ponytail swinging to the right
    ctx.fillStyle = o.hairColor; ctx.beginPath(); ctx.moveTo(cx + 40, cy - ry + 6); ctx.quadraticCurveTo(cx + 170, cy - ry - 30, cx + 150, cy + 60); ctx.quadraticCurveTo(cx + 120, cy - 20, cx + 70, cy - ry + 30); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = shade(o.hairColor, 0.72); ctx.fillRect(cx + 120, cy - ry - 40, 80, 220); ctx.restore(); ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = o.scrunchie || '#f2c230'; ctx.beginPath(); ctx.ellipse(cx + 58, cy - ry + 12, 20, 14, -0.4, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.stroke();
  }
}
function head(ctx, o) {
  const { cx, cy, rx, ry } = HEAD;
  // hair behind the head
  if (o.hair === 'bun') {
    ctx.fillStyle = o.hairColor; ctx.beginPath(); ctx.arc(cx, cy - ry - 22, 40, 0, 7); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    if (o.pin) { line(ctx, [[cx - 40, cy - ry - 40], [cx + 44, cy - ry - 10]], 6); }
  }
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, '#fbf9f4'); g.addColorStop(1, '#e6e1d6');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  // hair on top
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (o.hair === 'messy' || o.hair === 'bun' || o.hair === 'short' || o.hair === 'long' || o.hair === 'shag' || o.hair === 'pony' || o.hair === 'braid' || o.hair === 'chub') {
    ctx.fillStyle = o.hairColor; ctx.beginPath();
    ctx.moveTo(cx - rx - 5, cy - 10);
    if (o.hair === 'messy') {
      ctx.lineTo(cx - rx + 20, cy - 52); ctx.lineTo(cx - 60, cy - 40); ctx.lineTo(cx - 40, cy - 70);
      ctx.lineTo(cx, cy - 48); ctx.lineTo(cx + 30, cy - 78); ctx.lineTo(cx + 55, cy - 46); ctx.lineTo(cx + rx - 10, cy - 60);
      ctx.lineTo(cx + rx + 5, cy - 10);
    } else if (o.hair === 'long' || o.hair === 'shag' || o.hair === 'pony' || o.hair === 'braid') { // centre parting, fringe over the ears
      ctx.quadraticCurveTo(cx - 60, cy - 70, cx - 6, cy - ry + 10); ctx.lineTo(cx + 6, cy - ry + 10); ctx.quadraticCurveTo(cx + 60, cy - 70, cx + rx + 5, cy - 10);
    } else {
      ctx.quadraticCurveTo(cx, cy - 90, cx + rx + 5, cy - 10);
    }
    ctx.lineTo(cx + rx + 5, cy - ry - 10); ctx.lineTo(cx - rx - 5, cy - ry - 10); ctx.closePath(); ctx.fill();
    if (o.hairColor && o.hairColor[0] === '#') { // 2 tones + a highlight (STYLE §2.3, rev. 4)
      ctx.save(); ctx.clip(); ctx.fillStyle = shade(o.hairColor, 0.72); ctx.fillRect(cx + 30, cy - ry - 20, rx, 140); ctx.restore();
      ctx.lineCap = 'round'; ctx.strokeStyle = shade(o.hairColor, 1.45); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx - 84, cy - 46); ctx.quadraticCurveTo(cx - 64, cy - 82, cx - 26, cy - 92); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  if (o.hat === 'tricorn') { // «Пірат без моря»: black tricorn with gold trim and a small white skull
    const P = () => { ctx.beginPath(); ctx.moveTo(cx - rx - 46, cy - 52); ctx.quadraticCurveTo(cx - rx + 10, cy - ry - 30, cx - 60, cy - ry - 64); ctx.quadraticCurveTo(cx, cy - ry - 20, cx + 60, cy - ry - 64); ctx.quadraticCurveTo(cx + rx - 10, cy - ry - 30, cx + rx + 46, cy - 52); ctx.quadraticCurveTo(cx, cy - 20, cx - rx - 46, cy - 52); ctx.closePath(); };
    ctx.fillStyle = o.hatColor || '#22201e'; P(); ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = '#d8a828'; ctx.save(); P(); ctx.clip(); ctx.beginPath(); ctx.moveTo(cx - rx - 46, cy - 52); ctx.quadraticCurveTo(cx, cy - 20, cx + rx + 46, cy - 52); ctx.stroke(); ctx.restore();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; P(); ctx.stroke();
    ctx.fillStyle = '#f4f0e6'; ctx.beginPath(); ctx.arc(cx, cy - ry - 22, 17, 0, 7); ctx.fill(); ctx.fillRect(cx - 10, cy - ry - 10, 20, 12); ctx.fillStyle = INK; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + sx * 7, cy - ry - 24, 4.5, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#f4f0e6'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx - 26, cy - ry + 6 - (sx > 0 ? 0 : 0)); ctx.lineTo(cx + 26, cy - ry + 6); ctx.stroke(); }
  }
  if (o.hat === 'bandana') { // pirate bandana tied at the back: cloth over the top of the head, dots, a knot with two tails
    const B = () => { ctx.beginPath(); ctx.moveTo(cx - rx - 4, cy - 34); ctx.quadraticCurveTo(cx - rx + 4, cy - ry - 18, cx, cy - ry - 16); ctx.quadraticCurveTo(cx + rx - 4, cy - ry - 18, cx + rx + 4, cy - 34); ctx.quadraticCurveTo(cx, cy - 58, cx - rx - 4, cy - 34); ctx.closePath(); };
    ctx.fillStyle = o.hatColor; B(); ctx.fill(); ctx.save(); B(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(cx - rx + 18 + (i * 47) % (2 * rx - 20), cy - ry + 12 + ((i * 29) % 60), 7, 0, 7); ctx.fill(); } ctx.restore();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; B(); ctx.stroke();
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.ellipse(cx + rx + 4, cy - 44, 18, 14, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.stroke();
    for (const [dx, dy] of [[34, -10], [26, 22]]) { ctx.beginPath(); ctx.moveTo(cx + rx + 14, cy - 44); ctx.quadraticCurveTo(cx + rx + 30, cy - 44 + dy * 0.4, cx + rx + 14 + dx, cy - 44 + dy + 30); ctx.lineTo(cx + rx + dx, cy - 44 + dy + 36); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  if (o.hat === 'kepka') { // «Люся і Василь»: 1960s flat cap (кепка) pushed back, short visor
    const capPath = () => { ctx.beginPath(); ctx.moveTo(cx - rx - 8, cy - 46); ctx.quadraticCurveTo(cx - rx + 6, cy - ry - 52, cx + 10, cy - ry - 50); ctx.quadraticCurveTo(cx + rx + 30, cy - ry - 40, cx + rx + 12, cy - 50); ctx.quadraticCurveTo(cx, cy - 74, cx - rx - 8, cy - 46); ctx.closePath(); };
    ctx.fillStyle = o.hatColor; capPath(); ctx.fill();
    ctx.save(); capPath(); ctx.clip(); ctx.strokeStyle = shade(o.hatColor, 0.78); ctx.lineWidth = 4; for (let i = -6; i < 8; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 22, cy - ry - 60); ctx.lineTo(cx + i * 22 + 40, cy - 40); ctx.stroke(); } // tweed
    ctx.fillStyle = shade(o.hatColor, 0.72); ctx.fillRect(cx + 30, cy - ry - 60, rx, 80); ctx.restore();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; capPath(); ctx.stroke();
    ctx.fillStyle = shade(o.hatColor, 0.6); ctx.beginPath(); ctx.ellipse(cx - 6, cy - 50, rx * 0.72, 17, -0.04, 0, Math.PI); ctx.fill(); ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx + 10, cy - ry - 46, 7, 0, 7); ctx.fill();
  }
  if (o.hair === 'chub') { // forelock (чуб) curling out from under the cap
    ctx.fillStyle = o.hairColor; ctx.beginPath(); ctx.moveTo(cx - 70, cy - 52); ctx.quadraticCurveTo(cx - 108, cy - 20, cx - 82, cy + 4); ctx.quadraticCurveTo(cx - 74, cy - 22, cx - 40, cy - 34); ctx.quadraticCurveTo(cx - 30, cy - 50, cx - 70, cy - 52); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = shade(o.hairColor, 1.5); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 72, cy - 40); ctx.quadraticCurveTo(cx - 92, cy - 22, cx - 84, cy - 8); ctx.stroke();
  }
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
  } else if (o.hat === 'goggles') { // aviator cap + goggles on the forehead
    ctx.fillStyle = o.hatColor || '#8a5a33'; ctx.beginPath(); ctx.ellipse(cx, cy - 26, rx + 8, ry - 4, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    for (const sx of [-1, 1]) { ctx.fillStyle = o.hatColor || '#8a5a33'; ctx.beginPath(); ctx.ellipse(cx + sx * (rx - 4), cy + 6, 22, 46, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#4a3528'; ctx.fillRect(cx - rx - 2, cy - 74, 2 * rx + 4, 18);
    for (const ex of [cx - 44, cx + 44]) { ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(ex, cy - 66, 34, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.stroke();
      ctx.fillStyle = '#9fe0ff'; ctx.beginPath(); ctx.arc(ex, cy - 66, 22, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - 8, cy - 74, 7, 0, 7); ctx.fill(); }
    if (o.feather) feather(ctx, cx + 70, cy - 90, 0.5, o.feather);
  } else if (o.hat === 'feather') {
    ctx.fillStyle = o.hatColor; ctx.fillRect(cx - rx + 4, cy - 70, 2 * rx - 8, 24); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeRect(cx - rx + 4, cy - 70, 2 * rx - 8, 24);
    feather(ctx, cx + 40, cy - 80, 0.35, o.featherColor || '#f2c230');
  } else if (o.hat === 'chief') {
    const cols = ['#d94a3a', '#f2c230', '#2f9bd6', '#f2c230', '#d94a3a', '#f2c230', '#2f9bd6'];
    cols.forEach((c, i) => feather(ctx, cx + (i - 3) * 30, cy - 70, (i - 3) * 0.28, c, 1.25));
    ctx.fillStyle = o.hatColor || '#c8372d'; ctx.fillRect(cx - rx + 2, cy - 76, 2 * rx - 4, 30); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeRect(cx - rx + 2, cy - 76, 2 * rx - 4, 30);
    ctx.fillStyle = '#f2e6c8'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(cx - rx + 26 + i * 36, cy - 61, 7, 0, 7); ctx.fill(); }
  } else if (o.hat === 'post') { // peaked postal cap with an envelope emblem
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.ellipse(cx, cy - ry + 6, rx + 16, 42, 0, Math.PI, 0); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = shade(o.hatColor, 0.72); roundRect(ctx, cx - rx - 6, cy - ry - 4, 2 * rx + 12, 28, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy - ry + 26, rx * 0.75, 14, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#f2c230'; ctx.fillRect(cx - 24, cy - ry - 38, 48, 30); ctx.lineWidth = 4; ctx.strokeRect(cx - 24, cy - ry - 38, 48, 30);
    line(ctx, [[cx - 24, cy - ry - 38], [cx, cy - ry - 20], [cx + 24, cy - ry - 38]], 4);
  } else if (o.hat === 'kerchief') { // headscarf with a flower print, knot under the chin
    ctx.fillStyle = o.hatColor; ctx.beginPath(); ctx.moveTo(cx - rx - 14, cy + 30); ctx.quadraticCurveTo(cx - rx - 10, cy - ry - 40, cx, cy - ry - 30); ctx.quadraticCurveTo(cx + rx + 10, cy - ry - 40, cx + rx + 14, cy + 30); ctx.quadraticCurveTo(cx + rx - 20, cy - 40, cx, cy - 60); ctx.quadraticCurveTo(cx - rx + 20, cy - 40, cx - rx - 14, cy + 30); ctx.closePath(); ctx.fill();
    ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#f2efe6'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(cx - 90 + i * 22, cy - ry - 4 + Math.abs(i - 4) * 9, 6, 0, 7); ctx.fill(); }
  } else if (o.hat === 'beret') {
    ctx.fillStyle = o.hatColor || '#1d1d24'; ctx.beginPath(); ctx.ellipse(cx - 14, cy - ry + 14, rx + 4, 40, -0.12, 0, 7); ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke();
    line(ctx, [[cx - 14, cy - ry - 24], [cx - 4, cy - ry - 44]], 9);
  } else if (o.hat === 'headphones') {
    ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.beginPath(); ctx.ellipse(cx, cy - 10, rx + 6, ry + 4, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    for (const sx of [-1, 1]) { ctx.fillStyle = '#2b2f38'; roundRect(ctx, cx + sx * (rx + 4) - 22, cy - 30, 44, 70, 16); ctx.fill(); ctx.lineWidth = 6; ctx.stroke(); }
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
  if (o.wetHair) { ctx.fillStyle = o.hairColor || '#3a2a22'; for (let i = 0; i < 9; i++) { const sx = cx - 100 + i * 25, len = 90 + ((i * 37) % 5) * 22; ctx.beginPath(); ctx.moveTo(sx - 10, cy - ry + 10); ctx.quadraticCurveTo(sx + (i % 2 ? 8 : -8), cy, sx + 4, cy - ry + 10 + len); ctx.lineTo(sx + 12, cy - ry + 10); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = 'rgba(150,200,235,0.9)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(cx - 70 + i * 34, cy + 40 + (i % 2) * 26, 5, 11, 0, 0, 7); ctx.fill(); } }
  if (o.mustache) {
    ctx.fillStyle = o.hairColor || INK; ctx.beginPath(); ctx.moveTo(cx, cy + 24);
    ctx.quadraticCurveTo(cx - 40, cy + 10, cx - 64, cy + 36); ctx.quadraticCurveTo(cx - 30, cy + 44, cx, cy + 32);
    ctx.quadraticCurveTo(cx + 30, cy + 44, cx + 64, cy + 36); ctx.quadraticCurveTo(cx + 40, cy + 10, cx, cy + 24); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  }
  if (o.beard) { // a big round beard from ear to ear, below the mouth; the mouth stays visible
    ctx.fillStyle = o.beard; ctx.beginPath(); ctx.moveTo(cx - rx + 6, cy + 10); ctx.quadraticCurveTo(cx - rx + 2, cy + ry + 70, cx, cy + ry + 86); ctx.quadraticCurveTo(cx + rx - 2, cy + ry + 70, cx + rx - 6, cy + 10);
    ctx.quadraticCurveTo(cx + 70, cy + 56, cx + 46, cy + 66); ctx.quadraticCurveTo(cx, cy + 82, cx - 46, cy + 66); ctx.quadraticCurveTo(cx - 70, cy + 56, cx - rx + 6, cy + 10); ctx.closePath(); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = shade(o.beard, 0.7); ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { const bx = cx - 80 + i * 20; ctx.beginPath(); ctx.moveTo(bx, cy + 84 + Math.abs(i - 4) * -6); ctx.quadraticCurveTo(bx + 6, cy + 120, bx - 2, cy + ry + 50 - Math.abs(i - 4) * 10); ctx.stroke(); }
    // the mouth must act (STYLE §2.6): a skin window around it, then the features again on top of the beard
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.ellipse(cx, cy + 50, 60, 34, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = shade(o.beard, 0.55); ctx.stroke();
    face(ctx, { ...o, blush: false, flush: 0 });
  }
  if (o.patch) { // eye patch over the left-of-screen eye + strap
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx - rx + 4, cy - 52); ctx.lineTo(cx + rx - 10, cy + 20); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx - 42, cy - 10, 34, 30, -0.2, 0, 7); ctx.fill();
  }
  if (o.bags) { ctx.strokeStyle = 'rgba(120,90,140,0.75)'; ctx.lineWidth = 5; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s2 * 42, cy + 2, 22, 0.35, Math.PI - 0.35); ctx.stroke(); } }
  if (o.curlers) { for (let i = 0; i < 4; i++) { const ax = cx - 78 + i * 52, ay = cy - ry + 8 - Math.sin((i + 0.5) / 4 * Math.PI) * 22; ctx.fillStyle = ['#f08ab0', '#7ac8e8', '#f2c230', '#9ad06a'][i]; roundRect(ctx, ax - 22, ay - 16, 44, 32, 12); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); line(ctx, [[ax - 10, ay - 12], [ax - 10, ay + 12]], 3); line(ctx, [[ax + 10, ay - 12], [ax + 10, ay + 12]], 3); } }
  if (o.headband) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, 7); ctx.clip(); ctx.fillStyle = o.headband; ctx.fillRect(cx - rx - 4, cy - ry + 30, 2 * rx + 8, 26); ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - rx - 4, cy - ry + 40, 2 * rx + 8, 5); ctx.restore(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(cx - rx + 2, cy - ry + 30, 0, 0); }
  if (o.glasses) {
    ctx.lineWidth = 6; ctx.strokeStyle = INK;
    for (const ex of [cx - 42, cx + 42]) { ctx.beginPath(); ctx.arc(ex, cy - 8, 28, 0, 7); ctx.stroke(); }
    line(ctx, [[cx - 14, cy - 10], [cx + 14, cy - 10]], 6);
  }
}

function feather(ctx, x, y, rot, col, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(-34, -60, 0, -130); ctx.quadraticCurveTo(34, -60, 0, 10); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); line(ctx, [[0, 10], [0, -120]], 4); ctx.restore();
}

// [р10] Blink overlay: the eyes close over any expression. An expression is swapped only under a closed blink
// (STYLE §2.6 р10) — that is what makes a change of emotion read as smooth instead of a pop.
function face(ctx, o) {
  faceBase(ctx, o);
  if (o.blink) blinkLids(ctx, o, o.blink);
}
function blinkLids(ctx, o, k) {
  const { cx, cy, rx } = HEAD, ey = cy - 8, dx = 42;
  for (const s of [-1, 1]) {
    const x = cx + s * dx; ctx.save();
    if (k < 1) { ctx.beginPath(); ctx.rect(x - 40, ey - 40, 80, 40 + 1); ctx.clip(); } // half-closed: only the upper lid comes down
    const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, '#fbf9f4'); g.addColorStop(1, '#e6e1d6');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, ey - 2, 30, 25, 0, 0, 7); ctx.fill();
    if (o.flush) { ctx.fillStyle = `rgba(230,70,70,${0.42 * o.flush})`; ctx.fill(); }
    ctx.restore();
    if (k >= 1) curve(ctx, [x - 18, ey], [x, ey + 9], [x + 18, ey], 7); // closed lid
    else line(ctx, [[x - 20, ey + 1], [x + 20, ey + 1]], 7);      // half lid
  }
}

function faceBase(ctx, o) {
  const { cx, cy } = HEAD, ey = cy - 8, dx = 42;
  const dot = (x, y, r = 9) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const e = o.expr || 'neutral';
  if (o.paint) { ctx.fillStyle = o.paint; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.save(); ctx.translate(cx + s * 72, cy + 22 + k * 22); ctx.rotate(s * 0.15); ctx.fillRect(-22, -5, 44, 10); ctx.restore(); } }
  if (o.old) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(42,29,23,0.55)'; ctx.lineWidth = 4; // wrinkles: crow's feet + forehead
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(cx + s * (dx + 30), ey - 6 + k * 12); ctx.lineTo(cx + s * (dx + 46), ey - 12 + k * 18); ctx.stroke(); }
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(cx - 36, cy - 62 + k * 12); ctx.quadraticCurveTo(cx, cy - 70 + k * 12, cx + 36, cy - 62 + k * 12); ctx.stroke(); } }
  if (o.flush) { ctx.fillStyle = `rgba(230,70,70,${0.42 * o.flush})`; ctx.beginPath(); ctx.ellipse(cx, cy + 6, HEAD.rx - 6, HEAD.ry - 6, 0, 0, 7); ctx.fill(); }
  if (e === 'strain') { // «Серце»: eyes squeezed shut (> <), teeth clenched, sweat
    line(ctx, [[cx - dx - 18, ey - 12], [cx - dx + 14, ey], [cx - dx - 18, ey + 12]], 8); line(ctx, [[cx + dx + 18, ey - 12], [cx + dx - 14, ey], [cx + dx + 18, ey + 12]], 8);
    ctx.fillStyle = '#ffffff'; roundRect(ctx, cx - 30, cy + 36, 60, 22, 8); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); line(ctx, [[cx - 30, cy + 47], [cx + 30, cy + 47]], 4);
    ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.moveTo(cx + 96, cy - 64); ctx.quadraticCurveTo(cx + 116, cy - 28, cx + 96, cy - 22); ctx.quadraticCurveTo(cx + 78, cy - 28, cx + 96, cy - 64); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  if (e === 'puff') { // «Серце»: holding breath — round wide eyes, cheeks blown up, lips pressed
    for (const s2 of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx + s2 * dx, ey - 4, 20, 22, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); dot(cx + s2 * dx, ey - 2, 8); }
    for (const s2 of [-1, 1]) { ctx.fillStyle = 'rgba(240,110,110,0.55)'; ctx.beginPath(); ctx.arc(cx + s2 * 70, cy + 36, 30, 0, 7); ctx.fill(); curve(ctx, [cx + s2 * 44, cy + 14], [cx + s2 * 104, cy + 30], [cx + s2 * 50, cy + 66], 6); }
    ctx.fillStyle = '#c85a5a'; ctx.beginPath(); ctx.ellipse(cx, cy + 52, 12, 8, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  if (e === 'terror') { // tiny pupils in huge eyes, wobbly mouth, sweat
    for (const s2 of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx + s2 * dx, ey, 26, 30, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); dot(cx + s2 * dx, ey + 2, 5); }
    line(ctx, [[cx - dx - 20, ey - 44], [cx - dx + 14, ey - 56]], 7); line(ctx, [[cx + dx - 14, ey - 56], [cx + dx + 20, ey - 44]], 7);
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(cx - 34, cy + 52); for (let i = 1; i <= 8; i++) ctx.lineTo(cx - 34 + i * 8.5, cy + 52 + (i % 2 ? -7 : 5)); ctx.stroke();
    ctx.fillStyle = '#8fd3ff'; for (const [sx, sy2] of [[cx + 96, cy - 50], [cx - 100, cy - 30]]) { ctx.beginPath(); ctx.moveTo(sx, sy2 - 26); ctx.quadraticCurveTo(sx + 16, sy2 + 6, sx, sy2 + 10); ctx.quadraticCurveTo(sx - 16, sy2 + 6, sx, sy2 - 26); ctx.fill(); }
    return;
  }
  if (e === 'blank') { // the thing behind the door: two black eyes, no mouth
    for (const s2 of [-1, 1]) { ctx.fillStyle = '#0c0a0a'; ctx.beginPath(); ctx.ellipse(cx + s2 * dx, ey + 4, 16, 22, 0, 0, 7); ctx.fill(); }
    return;
  }
  if (e === 'sleepy') { // half-closed eyes, soft smile
    for (const s2 of [-1, 1]) { line(ctx, [[cx + s2 * dx - 16, ey - 2], [cx + s2 * dx + 16, ey - 2]], 7); dot(cx + s2 * dx, ey + 5, 7); }
    curve(ctx, [cx - 24, cy + 42], [cx, cy + 54], [cx + 24, cy + 42], 6);
    if (o.talk) { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, cy + 48, 14, 10 * o.talk, 0, 0, 7); ctx.fill(); }
    return;
  }
  if (e === 'eyeroll') { // pupils rolled up under half lids, flat mouth
    for (const s2 of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx + s2 * dx, ey, 22, 20, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); dot(cx + s2 * dx + 4, ey - 12, 7); line(ctx, [[cx + s2 * dx - 22, ey - 4], [cx + s2 * dx + 22, ey - 4]], 6); }
    line(ctx, [[cx - 24, cy + 48], [cx + 20, cy + 44]], 7);
    return;
  }
  if (e === 'deadpan') { // heavy lids, unimpressed; talks if o.talk
    for (const s2 of [-1, 1]) { line(ctx, [[cx + s2 * dx - 18, ey - 4], [cx + s2 * dx + 18, ey - 4]], 8); dot(cx + s2 * dx, ey + 5, 7); }
    line(ctx, [[cx - dx - 18, ey - 30], [cx - dx + 16, ey - 28]], 7); curve(ctx, [cx + dx - 16, ey - 34], [cx + dx, ey - 46], [cx + dx + 18, ey - 34], 7);
    if (o.talk) { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx - 6, cy + 48, 18, 4 + 12 * o.talk, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
    else line(ctx, [[cx - 26, cy + 48], [cx + 18, cy + 48]], 7);
    return;
  }
  if (e === 'listen') { // eyes slid to the side, one brow up, mouth tight
    dot(cx - dx + 12, ey); dot(cx + dx + 12, ey);
    line(ctx, [[cx - dx - 16, ey - 30], [cx - dx + 16, ey - 34]], 7); curve(ctx, [cx + dx - 16, ey - 40], [cx + dx, ey - 56], [cx + dx + 18, ey - 42], 7);
    line(ctx, [[cx - 16, cy + 46], [cx + 16, cy + 46]], 7);
    return;
  }
  if (e === 'relief') { // closed happy eyes, exhale
    curve(ctx, [cx - dx - 15, ey], [cx - dx, ey + 12], [cx - dx + 15, ey], 7); curve(ctx, [cx + dx - 15, ey], [cx + dx, ey + 12], [cx + dx + 15, ey], 7);
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, cy + 50, 12, 9, 0, 0, 7); ctx.fill();
    return;
  }
  if (o.talk && (e === 'smile' || e === 'worried' || e === 'neutral')) { // open mouth while speaking a quote
    dot(cx - dx, ey); dot(cx + dx, ey);
    if (e === 'worried') { line(ctx, [[cx - dx - 18, ey - 30], [cx - dx + 16, ey - 42]], 7); line(ctx, [[cx + dx - 16, ey - 42], [cx + dx + 18, ey - 30]], 7); }
    else { line(ctx, [[cx - dx - 16, ey - 34], [cx - dx + 14, ey - 36]], 7); line(ctx, [[cx + dx - 14, ey - 36], [cx + dx + 16, ey - 34]], 7); }
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, cy + 48, 22, 6 + 16 * o.talk, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  if (e === 'love') { // «Люся і Василь»: heart eyes, wide smile, blush
    for (const s2 of [-1, 1]) { const x = cx + s2 * dx, y = ey - 2; ctx.fillStyle = '#e8343c'; ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.bezierCurveTo(x - 34, y - 2, x - 16, y - 30, x, y - 12); ctx.bezierCurveTo(x + 16, y - 30, x + 34, y - 2, x, y + 20); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 9, y - 10, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(240,110,120,0.55)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 72, cy + 30, 22, 13, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.moveTo(cx - 34, cy + 38); ctx.quadraticCurveTo(cx, cy + 82, cx + 34, cy + 38); ctx.closePath(); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#e87a7a'; ctx.beginPath(); ctx.ellipse(cx, cy + 58, 14, 7, 0, 0, 7); ctx.fill();
    return;
  }
  if (e === 'angry') { // [р10] indignant, flustered: brows down to the centre, eyes wide, pout (opens when talking)
    dot(cx - dx, ey + 2, 10); dot(cx + dx, ey + 2, 10);
    line(ctx, [[cx - dx - 20, ey - 40], [cx - dx + 18, ey - 24]], 9); line(ctx, [[cx + dx - 18, ey - 24], [cx + dx + 20, ey - 40]], 9);
    if (o.talk) { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, cy + 50, 20, 6 + 16 * o.talk, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
    else curve(ctx, [cx - 22, cy + 52], [cx, cy + 40], [cx + 22, cy + 52], 7);
    return;
  }
  if (e === 'dreamy') { // [р10] gazing, lids half down, pupils up, soft smile — falling for someone, looking out of the window
    for (const s2 of [-1, 1]) { dot(cx + s2 * dx + 4, ey - 6, 9); line(ctx, [[cx + s2 * dx - 18, ey - 8], [cx + s2 * dx + 18, ey - 10]], 7); }
    curve(ctx, [cx - dx - 14, ey - 40], [cx - dx, ey - 48], [cx - dx + 16, ey - 42], 7); curve(ctx, [cx + dx - 16, ey - 42], [cx + dx, ey - 48], [cx + dx + 14, ey - 40], 7);
    ctx.fillStyle = 'rgba(240,110,120,0.35)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 70, cy + 28, 20, 11, 0, 0, 7); ctx.fill(); }
    curve(ctx, [cx - 24, cy + 44], [cx + 2, cy + 58], [cx + 26, cy + 42], 7);
    return;
  }
  if (e === 'shy') { // happy closed eyes + blush
    curve(ctx, [cx - dx - 15, ey + 6], [cx - dx, ey - 12], [cx - dx + 15, ey + 6], 7); curve(ctx, [cx + dx - 15, ey + 6], [cx + dx, ey - 12], [cx + dx + 15, ey + 6], 7);
    ctx.fillStyle = 'rgba(240,110,120,0.55)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 70, cy + 28, 22, 13, 0, 0, 7); ctx.fill(); }
    curve(ctx, [cx - 22, cy + 42], [cx, cy + 58], [cx + 22, cy + 42], 7);
    return;
  }
  if (e === 'grumpy') { // squint, brows down, pursed mouth (talks if o.talk)
    line(ctx, [[cx - dx - 16, ey], [cx - dx + 16, ey + 2]], 8); line(ctx, [[cx + dx - 16, ey + 2], [cx + dx + 16, ey]], 8);
    line(ctx, [[cx - dx - 20, ey - 34], [cx - dx + 16, ey - 22]], 8); line(ctx, [[cx + dx - 16, ey - 22], [cx + dx + 20, ey - 34]], 8);
    if (o.talk) { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx + 6, cy + 62, 18, 5 + 12 * o.talk, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
    else curve(ctx, [cx - 18, cy + 50], [cx, cy + 42], [cx + 18, cy + 50], 7);
    return;
  }
  if (e === 'yell') { // furious: brows in a V, big square mouth
    dot(cx - dx, ey + 2, 8); dot(cx + dx, ey + 2, 8);
    line(ctx, [[cx - dx - 22, ey - 42], [cx - dx + 18, ey - 22]], 9); line(ctx, [[cx + dx - 18, ey - 22], [cx + dx + 22, ey - 42]], 9);
    ctx.fillStyle = '#5a2a22'; roundRect(ctx, cx - 36, cy + 30, 72, 44, 14); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 28, cy + 33, 56, 9);
    return;
  }
  if (e === 'snore') { // asleep, mouth wide open
    curve(ctx, [cx - dx - 16, ey], [cx - dx, ey + 10], [cx - dx + 16, ey], 7); curve(ctx, [cx + dx - 16, ey], [cx + dx, ey + 10], [cx + dx + 16, ey], 7);
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx + 4, cy + 64, 16, 12 + 8 * (o.talk || 0), 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  if (e === 'sad') {
    dot(cx - dx, ey + 4); dot(cx + dx, ey + 4);
    line(ctx, [[cx - dx - 18, ey - 26], [cx - dx + 16, ey - 38]], 7); line(ctx, [[cx + dx - 16, ey - 38], [cx + dx + 18, ey - 26]], 7);
    curve(ctx, [cx - 28, cy + 54], [cx, cy + 38], [cx + 28, cy + 54], 7);
    return;
  }
  if (e === 'shock') {
    for (const s of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + s * dx, ey, 24, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); dot(cx + s * dx, ey, 8); }
    line(ctx, [[cx - dx - 18, ey - 46], [cx - dx + 16, ey - 52]], 7); line(ctx, [[cx + dx - 16, ey - 52], [cx + dx + 18, ey - 46]], 7);
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, cy + 52, 18, 24, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    return;
  }
  if (e === 'chew') {
    line(ctx, [[cx - dx - 16, ey], [cx - dx + 16, ey + 4]], 7); line(ctx, [[cx + dx - 16, ey + 4], [cx + dx + 16, ey]], 7);
    ctx.fillStyle = 'rgba(240,120,120,0.45)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 66, cy + 36, 26, 20, 0, 0, 7); ctx.fill(); }
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(cx - 30, cy + 48); for (let i = 1; i <= 6; i++) ctx.lineTo(cx - 30 + i * 10, cy + 48 + (i % 2 ? -8 : 0)); ctx.stroke();
    ctx.fillStyle = '#3c8a3a'; ctx.beginPath(); ctx.moveTo(cx + 24, cy + 46); ctx.lineTo(cx + 46, cy + 62); ctx.lineTo(cx + 40, cy + 66); ctx.closePath(); ctx.fill();
    return;
  }
  if (e === 'cry') {
    curve(ctx, [cx - dx - 15, ey + 6], [cx - dx, ey - 14], [cx - dx + 15, ey + 6], 7);
    curve(ctx, [cx + dx - 15, ey + 6], [cx + dx, ey - 14], [cx + dx + 15, ey + 6], 7);
    ctx.fillStyle = '#8fd3ff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * (dx + 6), ey + 40, 9, 26, 0, 0, 7); ctx.fill(); }
    curve(ctx, [cx - 30, cy + 40], [cx, cy + 66], [cx + 30, cy + 40], 7);
    return;
  }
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

// «Люся і Василь»: a thick plait thrown over the left shoulder, down to the waist (o.braidLen px), ribbon bow at the end
export const BRAID_TOP = [196, 352];
export function braidPoints(o) { const n = 11, len = o.braidLen || 330, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([BRAID_TOP[0] - 22 * Math.sin(t * 2.2) + (o.braidSwing || 0) * t * t * 40, BRAID_TOP[1] + t * len]); } return pts; }
function braid(ctx, o) {
  const pts = braidPoints(o), col = o.hairColor, dark = shade(col, 0.7), hi = shade(col, 1.5);
  for (let i = 0; i < pts.length - 1; i++) { // interlocking lobes, alternating lean, thinning to the tip
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = 50 - i * 2.2, side = i % 2 ? 1 : -1;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(side * 0.42);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, (y1 - y0) * 0.72, 0, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(w * 0.2, 4, w * 0.3, (y1 - y0) * 0.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = hi; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(-w * 0.18, -2, w * 0.25, (y1 - y0) * 0.4, 0, 3.6, 5.2); ctx.stroke();
    ctx.restore();
  }
  const [tx, ty] = pts[pts.length - 1]; // ribbon bow + tassel
  ctx.fillStyle = o.ribbon || '#d8282e';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + s * 40, ty - 30, tx + s * 44, ty + 6); ctx.quadraticCurveTo(tx + s * 24, ty + 18, tx, ty); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.beginPath(); ctx.arc(tx, ty, 10, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(tx - 12, ty + 8); ctx.lineTo(tx - 16, ty + 40); ctx.lineTo(tx + 14, ty + 40); ctx.lineTo(tx + 10, ty + 8); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
}
export function drawCharacter(o) {
  const c = document.createElement('canvas'); c.width = W; c.height = HGT;
  const ctx = c.getContext('2d');
  ctx.save();
  if (o.legs !== 'none') legs(ctx, o.legs || 'stand');
  if (o.slippers && o.legs !== 'none') { const run = o.legs === 'walk' || o.legs === 'jump'; const feet = o.legs === 'walk' ? [[160, 990], [306, 990]] : o.legs === 'jump' ? [[200, HIP_Y + 214], [318, HIP_Y + 204]] : [[196, 990], [316, 990]];
    for (const [fx, fy] of feet) { ctx.fillStyle = o.slippers; ctx.beginPath(); ctx.ellipse(fx, fy - 6, 40, 18, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fx + 8, fy - 18, 12, 0, 7); ctx.fill(); } }
  if (o.sneakers && o.legs !== 'none') { const feet = o.legs === 'walk' ? [[150, 990], [316, 990]] : [[190, 990], [322, 990]];
    feet.forEach(([fx, fy], i) => { const d = i ? 1 : -1; if (o.oneSneaker && !i) { ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(fx, fy - 10, 34, 14, 0, 0, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#e83a5a'; ctx.beginPath(); ctx.arc(fx - 20 * d, fy - 12, 6, 0, 7); ctx.fill(); return; } ctx.fillStyle = '#ffffff'; roundRect(ctx, fx - 44, fy - 14, 88, 16, 7); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = o.sneakers; ctx.beginPath(); ctx.moveTo(fx - 42 * d, fy - 14); ctx.quadraticCurveTo(fx - 40 * d, fy - 50, fx - 10 * d, fy - 50); ctx.quadraticCurveTo(fx + 10 * d, fy - 30, fx + 42 * d, fy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8c0b0'; ctx.beginPath(); ctx.arc(fx - 16 * d, fy - 30, 7, 0, 7); ctx.fill(); }); }
  const handsBack = [];
  backHair(ctx, o);
  torso(ctx, o);
  const hs = arms(ctx, o.arms || 'down', o);
  if (o.hair === 'braid') braid(ctx, o);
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

// ---------- «Останній з Неба» cast ----------
export const OREST = { color: '#4fa8ff', outfit: 'robe', hat: 'goggles', hatColor: '#8a5a33', hair: 'messy', hairColor: '#c4622d', scarf: '#d94a3a', expr: 'smile' };
export const SKYFOLK = [
  { color: '#9fd0ff', outfit: 'robe', hair: 'bun', hairColor: '#e0b040', expr: 'smile' },
  { color: '#c8b6ff', outfit: 'robe', hat: 'goggles', hatColor: '#6e4a2f', expr: 'smile' },
  { color: '#ffd1e0', outfit: 'robe', hair: 'short', hairColor: '#5b3a29', expr: 'neutral', glasses: true },
  { color: '#b8f0d8', outfit: 'robe', hair: 'bald', hairColor: '#d8d2c8', mustache: true, expr: 'smile' },
  { color: '#ffe7a8', outfit: 'robe', hair: 'messy', hairColor: '#2a1d17', expr: 'happy' },
];
export const CHIEF = { color: '#c8372d', outfit: 'tribal', trim: '#f2e6c8', hat: 'chief', necklace: true, paint: '#ffffff', expr: 'determined', arms: 'spear', mustache: true, hairColor: '#2a1d17' };
export const TRIBE = [
  { color: '#e0662f', outfit: 'tribal', trim: '#2a1d17', hat: 'feather', hatColor: '#c8372d', featherColor: '#f2c230', paint: '#ffffff', necklace: true, expr: 'determined', arms: 'spear' },
  { color: '#7d4fc2', outfit: 'tribal', trim: '#f2c230', hair: 'bun', hairColor: '#2a1d17', paint: '#f2c230', expr: 'neutral' },
  { color: '#f2c230', outfit: 'tribal', trim: '#c8372d', hat: 'feather', hatColor: '#2f9bd6', featherColor: '#d94a3a', paint: '#c8372d', necklace: true, expr: 'determined', arms: 'spear' },
  { color: '#d94a6a', outfit: 'tribal', trim: '#ffffff', hair: 'short', hairColor: '#3a2418', paint: '#ffffff', expr: 'neutral', arms: 'crossed' },
  { color: '#2f9bd6', outfit: 'tribal', trim: '#f2c230', hat: 'feather', hatColor: '#f2c230', featherColor: '#ffffff', paint: '#f2c230', necklace: true, expr: 'determined', arms: 'spear' },
  { color: '#e84f5f', outfit: 'tribal', trim: '#2a1d17', hair: 'messy', hairColor: '#2a1d17', paint: '#ffffff', expr: 'neutral' },
];
export const DIRECTOR = { color: '#3a6fb0', outfit: 'tee', print: ' ', scarf: '#f2c230', hat: 'beret', hair: 'short', hairColor: '#2a1d17', glasses: true, expr: 'determined', arms: 'megaphone' };
export const CREW = [
  { color: '#2b2f38', outfit: 'tee', print: 'CREW', trim: '#f2c230', hat: 'cap', hatColor: '#2b2f38', expr: 'neutral' },
  { color: '#3a4252', outfit: 'tee', print: 'ЗВУК', trim: '#5ef2ff', hat: 'headphones', hair: 'bun', hairColor: '#8a5a33', expr: 'neutral', arms: 'up' },
  { color: '#2b2f38', outfit: 'tee', print: 'CREW', trim: '#ff7a5a', hair: 'messy', hairColor: '#5b3a29', expr: 'smile', arms: 'clipboard' },
];

// ---------- «Хто хотів миру» cast ----------
// Myroslava the postwoman: teal jacket, satchel, postal cap. The two generals are deliberately identical except for colour.
export const MYRO = { color: '#2f8f86', outfit: 'post', hat: 'post', hatColor: '#25736b', hair: 'bun', hairColor: '#9a4a2a', bag: true, scarf: '#f2c230', expr: 'smile' };
export const GEN_G = { color: '#5b7340', outfit: 'uniform', hat: 'cap', hatColor: '#4c6236', mustache: true, hairColor: '#4a3020', expr: 'smug', arms: 'hips' };
export const GEN_O = { color: '#a8643a', outfit: 'uniform', hat: 'cap', hatColor: '#8e4f2a', mustache: true, hairColor: '#4a3020', expr: 'smug', arms: 'hips' };
export const SOLD_G = [
  { color: '#6b8048', outfit: 'jumpsuit', hat: 'helmet', hatColor: '#4c6236', expr: 'neutral' },
  { color: '#5f7a3e', outfit: 'vest', hat: 'helmet', hatColor: '#566b3a', expr: 'determined' },
  { color: '#71864c', outfit: 'jumpsuit', hat: 'helmet', hatColor: '#4c6236', expr: 'worried', glasses: true },
];
export const SOLD_O = [
  { color: '#b0703f', outfit: 'jumpsuit', hat: 'helmet', hatColor: '#8e4f2a', expr: 'neutral' },
  { color: '#a3613a', outfit: 'vest', hat: 'helmet', hatColor: '#99582e', expr: 'determined' },
  { color: '#b8784a', outfit: 'jumpsuit', hat: 'helmet', hatColor: '#8e4f2a', expr: 'worried', mustache: true, hairColor: '#3a2418' },
];
export const TOWNS = [ // civilians who will ask «за що?»
  { color: '#8a6fb0', outfit: 'coat', hair: 'bun', hairColor: '#b8b0a8', expr: 'worried' },
  { color: '#c8a24a', outfit: 'stripes', hair: 'short', hairColor: '#3a2418', expr: 'determined' },
  { color: '#6f8fa8', outfit: 'hoodie', hat: 'beanie', hatColor: '#8a3a3a', expr: 'worried' },
  { color: '#b06a6a', outfit: 'vest', hair: 'bald', hairColor: '#cfc8bf', mustache: true, expr: 'determined' },
];

// «Не відкривай» cast (STYLE §2.4: pattern + small details on every costume)
export const DENYS = { color: '#3f5f9c', outfit: 'pajama', hair: 'messy', hairColor: '#4a3222', expr: 'worried', arms: 'down' };
export const MOM = { color: '#9c3b4a', outfit: 'coat', hair: 'bun', hairColor: '#6b5a4e', scarf: '#d8a03a', expr: 'smile' };
export const MOM_HOME = { color: '#d87a9a', outfit: 'apron', hair: 'bun', hairColor: '#6b4a3a', expr: 'smile' };
export const MOM_BED = { color: '#7a8ad0', outfit: 'nightgown', hair: 'bun', hairColor: '#6b5a4e', expr: 'sleepy', arms: 'phoneEar' };
export const FAKE = { color: '#5e2a34', outfit: 'coat', hair: 'bun', hairColor: '#3a2a22', scarf: '#7a5a2a', expr: 'neutral', wet: true, wetHair: true };
export const KID = { color: '#f2c230', outfit: 'tee', print: '6', trim: '#d94a3a', hair: 'messy', hairColor: '#4a3222', expr: 'happy' };
export const GRAN = { color: '#5a3f7a', outfit: 'shawl', hat: 'kerchief', hatColor: '#c8302c', hairColor: '#d8d0c8', expr: 'determined', arms: 'finger' };

// ---- «Три спалахи» cast ----
export const PETRO = { color: '#8a6a3e', outfit: 'cardigan', hair: 'bald', hairColor: '#d8d4cc', mustache: true, glasses: true, expr: 'neutral' };
export const GALYA = { color: '#4f8a9c', outfit: 'housecoat', hair: 'bun', hairColor: '#d4cec6', pin: true, expr: 'smile' };
export const PETRO_Y = { color: '#c8642e', outfit: 'disco', hair: 'shag', hairColor: '#5a3418', mustache: true, expr: 'smile' };
export const GALYA_Y = { color: '#3a8a5a', outfit: 'dress', hair: 'long', hairColor: '#8a4a22', expr: 'shy' };
export const PETRO_M = { ...PETRO, hair: 'short', hairColor: '#6a5a4a', color: '#5a6a8a', outfit: 'vest' }; // the 1990s quarrel
export const GALYA_M = { ...GALYA, hairColor: '#7a4a2a', color: '#a04a5a', outfit: 'apron' };
export const BABA1 = { color: '#6a4a7a', outfit: 'shawl', hat: 'kerchief', hatColor: '#3a6a9a', hairColor: '#d8d0c8', expr: 'smug' };
export const BABA2 = { color: '#8a3a2a', outfit: 'coat', hat: 'beret', hatColor: '#5a2a3a', hair: 'bun', hairColor: '#d8d0c8', scarf: '#c8a040', expr: 'neutral' };

// «Совість у шафі»: the girl, her conscience (same face, older habits), her «old» and «new» self
export const OLIA = { color: '#e2557a', outfit: 'hoodie', hair: 'pony', hairColor: '#6a3a22', scrunchie: '#f2c230', expr: 'neutral' };
export const OLIA_PJ = { color: '#7a9ad8', outfit: 'pajama', hair: 'long', hairColor: '#6a3a22', expr: 'sleep' };
export const SOVIST = { color: '#8a7aa8', outfit: 'housecoat', hair: 'bun', hairColor: '#6a3a22', curlers: true, bags: true, badge: 'СОВІСТЬ', slippers: '#e86a8a', expr: 'deadpan', arms: 'smoke' };
export const OLD_ME = { color: '#7a9ad8', outfit: 'pajama', hair: 'long', hairColor: '#6a3a22', badge: 'СТАРА Я', slippers: '#f0c040', expr: 'happy', arms: 'cake' };
export const NEW_ME = { color: '#2fb3a0', outfit: 'tee', print: 'НОВА', trim: '#ffffff', hair: 'pony', hairColor: '#6a3a22', scrunchie: '#ffffff', headband: '#e83a5a', expr: 'determined', arms: 'down' };

// The fridge light: a bulb with a face (deadpan, talks, whispers). 256×384 canvas, base (socket) at the top.
export function drawLamp(o = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 384; const ctx = c.getContext('2d');
  const cx = 128, cy = 230, r = 92;
  ctx.fillStyle = '#b8bcc4'; roundRect(ctx, cx - 40, 18, 80, 86, 10); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  for (let i = 0; i < 4; i++) line(ctx, [[cx - 40, 34 + i * 18], [cx + 40, 42 + i * 18]], 5);
  // glass body
  const path = () => { ctx.beginPath(); ctx.moveTo(cx - 38, 104); ctx.quadraticCurveTo(cx - 42, 148, cx - 82, cy - 50); ctx.arc(cx, cy, r, Math.PI * 1.13, Math.PI * 1.87, true); ctx.quadraticCurveTo(cx + 42, 148, cx + 38, 104); ctx.closePath(); };
  path();
  const g = ctx.createRadialGradient(cx - 20, cy - 20, 10, cx, cy, r * 1.2); const on = o.glow ?? 1;
  g.addColorStop(0, on ? '#ffffff' : '#e8e4da'); g.addColorStop(0.6, on ? '#fff3c8' : '#d8d2c2'); g.addColorStop(1, on ? '#ffd880' : '#b8b0a0');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, r - 22, Math.PI * 1.05, Math.PI * 1.35); ctx.stroke();
  // filament as eyebrows' anchor
  ctx.strokeStyle = 'rgba(200,120,40,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 14, 120); ctx.lineTo(cx - 14, cy - 70); ctx.moveTo(cx + 14, 120); ctx.lineTo(cx + 14, cy - 70); ctx.stroke();
  const e = o.expr || 'deadpan', ey = cy - 10, dx = 34;
  const dot = (x, y, rr = 8) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); };
  if (e === 'deadpan' || e === 'whisper') {
    for (const s of [-1, 1]) { line(ctx, [[cx + s * dx - 16, ey - 4], [cx + s * dx + 16, ey - 4]], 7); dot(cx + s * dx, ey + 5, 7); }
    if (e === 'whisper') { line(ctx, [[cx - dx - 16, ey - 30], [cx - dx + 14, ey - 38]], 6); line(ctx, [[cx + dx - 14, ey - 38], [cx + dx + 16, ey - 30]], 6); }
    else { line(ctx, [[cx - dx - 16, ey - 28], [cx - dx + 14, ey - 26]], 6); curve(ctx, [cx + dx - 14, ey - 32], [cx + dx, ey - 44], [cx + dx + 16, ey - 32], 6); }
  } else if (e === 'shock' || e === 'jackpot') {
    for (const s of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + s * dx, ey, 20, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); dot(cx + s * dx, ey, 7); }
    if (e === 'jackpot') { ctx.fillStyle = '#f2c230'; ctx.font = '900 34px Inter'; ctx.textAlign = 'center'; ctx.fillText('$', cx - dx, ey + 12); ctx.fillText('$', cx + dx, ey + 12); }
  } else if (e === 'facepalm') {
    for (const s of [-1, 1]) curve(ctx, [cx + s * dx - 14, ey + 4], [cx + s * dx, ey + 12], [cx + s * dx + 14, ey + 4], 6);
  } else if (e === 'hope') { // big shiny eyes looking out
    for (const s of [-1, 1]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(cx + s * dx, ey, 13, 17, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx + s * dx + 4, ey - 6, 5, 0, 7); ctx.fill(); }
    line(ctx, [[cx - dx - 14, ey - 30], [cx - dx + 12, ey - 40]], 6); line(ctx, [[cx + dx - 12, ey - 40], [cx + dx + 14, ey - 30]], 6);
  }
  const my = cy + 40, t = o.talk || 0;
  if (e === 'jackpot' || e === 'shock') { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, my, 18, 14 + 8 * t, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (t > 0.05) { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(cx, my, e === 'whisper' ? 10 : 16, 3 + (e === 'whisper' ? 6 : 12) * t, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (e === 'hope') curve(ctx, [cx - 16, my], [cx, my + 8], [cx + 16, my], 6);
  else line(ctx, [[cx - 18, my], [cx + 14, my + 2]], 6);
  if (o.arm) { // a tiny wire arm (facepalm / point)
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath();
    if (o.arm === 'facepalm') { ctx.moveTo(cx + r - 6, cy + 10); ctx.quadraticCurveTo(cx + r + 30, cy + 60, cx + 10, ey); ctx.stroke(); ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(cx + 6, ey - 2, 16, 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.moveTo(cx - r + 6, cy + 10); ctx.quadraticCurveTo(cx - r - 30, cy + 40, cx - r - 20, cy - 30); ctx.stroke(); ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(cx - r - 20, cy - 36, 13, 0, 7); ctx.fill(); ctx.stroke(); }
  }
  return c;
}

// A ginger cat, sitting, unimpressed. 384×384.
export function drawCat(o = {}) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 384; const ctx = c.getContext('2d');
  const col = '#e8913a', dk = shade(col, 0.75);
  ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(290, 330); ctx.quadraticCurveTo(370, 300, 340, 220); ctx.quadraticCurveTo(330, 200, 318, 214); ctx.quadraticCurveTo(340, 280, 280, 300); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(192, 290, 110, 82, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(110, 150); ctx.lineTo(120, 70); ctx.lineTo(160, 120); ctx.lineTo(224, 120); ctx.lineTo(264, 70); ctx.lineTo(274, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(192, 178, 92, 72, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = dk; for (const [x, y] of [[160, 120], [192, 112], [224, 120]]) { ctx.fillRect(x - 5, y, 10, 26); }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(192, 214, 40, 26, 0, 0, 7); ctx.fill();
  for (const s of [-1, 1]) { line(ctx, [[192 + s * 36 - 16, 168], [192 + s * 36 + 16, 168]], 7); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(192 + s * 36, 175, 7, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#e86a7a'; ctx.beginPath(); ctx.moveTo(182, 196); ctx.lineTo(202, 196); ctx.lineTo(192, 206); ctx.closePath(); ctx.fill();
  line(ctx, [[176, 220], [208, 220]], 5);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(192 + s * 46, 206 + k * 8); ctx.lineTo(192 + s * 100, 198 + k * 14); ctx.stroke(); }
  return c;
}

export const DIMA = { color: '#f2a33a', outfit: 'tee', print: 'НЯМ', trim: '#2a1d17', hair: 'messy', hairColor: '#3a2418', bags: true, slippers: '#5a7ad8', expr: 'neutral', arms: 'down' };

// ---------- «Кошик»: the forgotten goods (flat cards with faces) ----------
export const VIKA = { color: '#8a5ad8', outfit: 'hoodie', hair: 'long', hairColor: '#2a1d17', expr: 'neutral', arms: 'down' };
function itemFace(ctx, cx, cy, s, e = 'neutral', talk = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  const dx = 30, dot = (x, y, r = 8) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const eyeW = (x, y, rx, ry, px = 0, py = 0, pr = 7) => { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); dot(x + px, y + py, pr); };
  const mouth = (w, h) => { ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(0, 40, w, h, 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); };
  if (e === 'terror') { for (const k of [-1, 1]) eyeW(k * dx, 0, 20, 24, 0, 2, 4); line(ctx, [[-dx - 16, -34], [-dx + 12, -44]], 6); line(ctx, [[dx - 12, -44], [dx + 16, -34]], 6); mouth(16, 18); }
  else if (e === 'worried') { for (const k of [-1, 1]) eyeW(k * dx, 0, 16, 18, k * -3, 2, 6); line(ctx, [[-dx - 14, -26], [-dx + 12, -36]], 6); line(ctx, [[dx - 12, -36], [dx + 14, -26]], 6); if (talk > 0.05) mouth(12, 3 + 10 * talk); else { ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-18, 42); for (let i = 1; i <= 6; i++) ctx.lineTo(-18 + i * 6, 42 + (i % 2 ? -4 : 3)); ctx.stroke(); } }
  else if (e === 'relief') { curve(ctx, [-dx - 13, 0], [-dx, 10], [-dx + 13, 0], 6); curve(ctx, [dx - 13, 0], [dx, 10], [dx + 13, 0], 6); mouth(10, 8); }
  else if (e === 'sleepy') { for (const k of [-1, 1]) { line(ctx, [[k * dx - 14, -2], [k * dx + 14, -2]], 6); dot(k * dx, 5, 6); } line(ctx, [[-14, 40], [12, 42]], 6); }
  else if (e === 'whisper') { for (const k of [-1, 1]) { dot(k * dx + 8, 0, 8); } line(ctx, [[-dx - 12, -26], [-dx + 12, -30]], 6); line(ctx, [[dx - 12, -32], [dx + 12, -26]], 6); if (talk > 0.05) mouth(8, 3 + 7 * talk); else line(ctx, [[-10, 40], [10, 40]], 6); }
  else if (e === 'hope') { for (const k of [-1, 1]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(k * dx, 0, 11, 14, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(k * dx + 3, -5, 4, 0, 7); ctx.fill(); } curve(ctx, [-14, 38], [0, 48], [14, 38], 6); }
  else if (e === 'angry') { for (const k of [-1, 1]) eyeW(k * dx, 2, 15, 15, 0, 3, 7); line(ctx, [[-dx - 16, -30], [-dx + 14, -18]], 8); line(ctx, [[dx - 14, -18], [dx + 16, -30]], 8);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-24, 30 - 4 * talk, 48, 18 + 10 * talk, 6); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); for (let i = 1; i < 4; i++) line(ctx, [[-24 + i * 12, 30 - 4 * talk], [-24 + i * 12, 48 + 6 * talk]], 3); }
  else if (e === 'yell') { for (const k of [-1, 1]) eyeW(k * dx, -4, 17, 20, 0, 0, 5); line(ctx, [[-dx - 14, -34], [-dx + 12, -40]], 6); line(ctx, [[dx - 12, -40], [dx + 14, -34]], 6); ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.ellipse(0, 44, 20, 10 + 16 * Math.max(talk, 0.4), 0, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#e8606a'; ctx.beginPath(); ctx.ellipse(0, 52 + 8 * talk, 10, 5, 0, 0, 7); ctx.fill(); }
  else if (e === 'smug') { for (const k of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(k * dx, 2, 14, 12, 0, 0, Math.PI); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); line(ctx, [[k * dx - 15, 2], [k * dx + 15, 2]], 7); dot(k * dx + 4, 7, 5); } line(ctx, [[-dx - 12, -22], [-dx + 12, -18]], 5); line(ctx, [[dx - 12, -26], [dx + 12, -30]], 5);
    if (talk > 0.05) mouth(9, 3 + 7 * talk); else curve(ctx, [-16, 40], [6, 50], [20, 34], 6); }
  else if (e === 'joy') { for (const k of [-1, 1]) { curve(ctx, [k * dx - 14, 4], [k * dx, -12], [k * dx + 14, 4], 6); ctx.fillStyle = '#8fd3ff'; ctx.beginPath(); ctx.moveTo(k * dx - 4, 10); ctx.quadraticCurveTo(k * (dx + 14), 40, k * (dx + 6), 60); ctx.quadraticCurveTo(k * (dx - 10), 44, k * dx - 4, 10); ctx.fill(); }
    ctx.fillStyle = '#5a2a22'; ctx.beginPath(); ctx.moveTo(-22, 34); ctx.quadraticCurveTo(0, 66, 22, 34); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (e === 'blank') { for (const k of [-1, 1]) eyeW(k * dx, 0, 14, 14, 0, -6, 5); line(ctx, [[-14, 42], [14, 42]], 6); }
  else if (e === 'press') { for (const k of [-1, 1]) line(ctx, [[k * dx - 14, k * 0 - 6], [k * dx, 4], [k * dx + 14, -6]], 6); curve(ctx, [-16, 36], [0, 52], [16, 36], 6); }
  else { for (const k of [-1, 1]) { line(ctx, [[k * dx - 14, -4], [k * dx + 14, -4]], 6); dot(k * dx, 4, 6); } if (talk > 0.05) mouth(12, 3 + 10 * talk); else line(ctx, [[-16, 40], [14, 41]], 6); }
  ctx.restore();
}
function dust(ctx, w, h, k, y0 = 0) { if (!k) return; ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.6 * k; ctx.fillStyle = '#9a9488'; for (let i = 0; i < 70; i++) { const x = (i * 97) % w, y = y0 + (i * 61) % (h - y0); ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4), 0, 7); ctx.fill(); } ctx.restore(); }
// a pair of trainers: 512×384, soles at y≈360
export function drawSneakers(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  const shoe = (x, y, s, col, flip) => { ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
    ctx.fillStyle = '#ffffff'; roundRect(ctx, -110, -20, 230, 36, 16); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); // sole
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-104, -18); ctx.quadraticCurveTo(-110, -120, -60, -150); ctx.lineTo(-10, -150); ctx.quadraticCurveTo(10, -90, 60, -78); ctx.quadraticCurveTo(116, -66, 116, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-80, -40, 12, 0, 7); ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.lineWidth = 9; // ankle patch
    curve(ctx, [60, -26], [80, -50], [112, -24], 5); // toe cap
    for (let i = 0; i < 3; i++) line(ctx, [[-14 + i * 20, -132 + i * 16], [10 + i * 20, -116 + i * 16]], 5); // laces
    ctx.restore(); };
  shoe(150, 340, 1, o.color || '#f05a4a', false); shoe(360, 344, 1, o.color || '#f05a4a', true);
  itemFace(ctx, 120, 250, 0.75, o.expr, o.talk); itemFace(ctx, 392, 254, 0.75, o.expr2 || o.expr, o.talk2 || 0);
  dust(ctx, 512, 384, o.dust || 0); return c;
}
// a floor lamp (торшер): 256×768, base at y≈750
export function drawFloorLamp(o = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 768; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  ctx.fillStyle = '#3a3440'; ctx.beginPath(); ctx.ellipse(128, 740, 80, 18, 0, 0, 7); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#8a8494'; ctx.fillRect(120, 250, 16, 490); ctx.strokeRect(120, 250, 16, 490);
  const g = ctx.createLinearGradient(0, 40, 0, 270); g.addColorStop(0, o.on ? '#fff2b8' : '#f4d890'); g.addColorStop(1, o.on ? '#ffd860' : '#e8b860');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(70, 40); ctx.lineTo(186, 40); ctx.lineTo(236, 270); ctx.lineTo(20, 270); ctx.closePath(); ctx.fill(); ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = 'rgba(160,110,40,0.4)'; ctx.lineWidth = 4; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(70 + i * 23, 40); ctx.lineTo(20 + i * 43, 270); ctx.stroke(); }
  itemFace(ctx, 128, 165, 0.85, o.expr, o.talk); dust(ctx, 256, 300, o.dust || 0); return c;
}
// an inflatable flamingo ring: 512×512
export function drawFlamingo(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  const pink = '#ff8ab8', dk = '#e8609a';
  ctx.fillStyle = pink; ctx.beginPath(); ctx.ellipse(250, 400, 200, 86, 0, 0, 7); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke(); // ring
  ctx.fillStyle = '#ffd8e8'; ctx.beginPath(); ctx.ellipse(250, 392, 104, 36, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(250, 400, 170, 66, 0, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
  // neck + head (rises from the ring on the left)
  ctx.fillStyle = pink; ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(110, 380); ctx.bezierCurveTo(40, 260, 150, 200, 120, 130); ctx.lineTo(180, 126); ctx.bezierCurveTo(210, 220, 110, 270, 170, 360); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(160, 110, 74, 62, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(220, 96); ctx.quadraticCurveTo(290, 92, 300, 140); ctx.quadraticCurveTo(262, 130, 222, 136); ctx.closePath(); ctx.fill(); ctx.stroke(); // beak
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(272, 104); ctx.quadraticCurveTo(298, 108, 300, 140); ctx.quadraticCurveTo(284, 126, 266, 128); ctx.closePath(); ctx.fill();
  ctx.fillStyle = dk; ctx.beginPath(); ctx.ellipse(380, 350, 60, 30, -0.4, 0, 7); ctx.fill(); // tail feathers
  itemFace(ctx, 150, 104, 0.72, o.expr, o.talk); dust(ctx, 512, 400, o.dust || 0); return c;
}
// the brain: a pink bumpy blob with a face. 512×448, base at y≈430 (two stubby feet)
export function drawBrain(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 448; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  line(ctx, [[210, 360], [200, 425], [170, 425]], 10); line(ctx, [[300, 360], [310, 425], [340, 425]], 10);
  ctx.fillStyle = '#f49ab4'; ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.beginPath();
  const bumps = 14; for (let i = 0; i <= bumps; i++) { const a = Math.PI * 2 * i / bumps, r = 1 + 0.08 * Math.sin(i * 2.7); const x = 256 + Math.cos(a) * 200 * r, y = 210 + Math.sin(a) * 160 * r; if (!i) ctx.moveTo(x, y); else { const am = Math.PI * 2 * (i - 0.5) / bumps; ctx.quadraticCurveTo(256 + Math.cos(am) * 240, 210 + Math.sin(am) * 196, x, y); } }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d8648a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [a, b, cc, d] of [[[120, 120], [170, 80], [220, 120], 0], [[290, 90], [340, 60], [380, 110], 0], [[100, 230], [80, 180], [130, 160], 0], [[400, 200], [440, 250], [390, 290], 0], [[256, 60], [240, 110], [270, 140], 0]]) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], cc[0], cc[1]); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(256, 50); ctx.quadraticCurveTo(236, 120, 256, 170); ctx.stroke();
  itemFace(ctx, 256, 230, 1.25, o.expr, o.talk);
  if (o.sweat) { ctx.fillStyle = '#8fd3ff'; for (const [sx, sy] of [[420, 120], [96, 140]]) { ctx.beginPath(); ctx.moveTo(sx, sy - 26); ctx.quadraticCurveTo(sx + 16, sy + 6, sx, sy + 10); ctx.quadraticCurveTo(sx - 16, sy + 6, sx, sy - 26); ctx.fill(); } }
  return c;
}

// ---------- «Ще 5 хвилин»: the alarm clock and the snooze button ----------
export const DIMA_PJ = { color: '#5aa0d8', outfit: 'pajama', hair: 'messy', hairColor: '#3a2418', expr: 'sleep', arms: 'down' };
export const DIMA_DAY = { color: '#f2a33a', outfit: 'hoodie', hair: 'messy', hairColor: '#3a2418', expr: 'neutral', arms: 'down', sneakers: '#e83a3a' };
export const DIMA_FUT = { color: '#7a8494', outfit: 'coat', hair: 'messy', hairColor: '#3a2418', bags: true, badge: 'Я ЗАВТРА', sneakers: '#e83a3a', expr: 'grumpy', arms: 'run', paper: true };
// a red twin-bell alarm clock: 512×512, feet at y≈500. The dial is the face; a little LED strip below shows the time.
export function drawAlarm(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  const red = o.body || '#e8443a', ring = o.ring || 0, sh = ring ? (ring % 2 ? 1 : -1) : 0;
  // feet
  for (const k of [-1, 1]) { ctx.fillStyle = '#3a3440'; ctx.beginPath(); ctx.ellipse(256 + k * 120, 486, 34, 16, 0, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); line(ctx, [[256 + k * 100, 440], [256 + k * 120, 474]], 14); }
  // bells + hammer
  ctx.save(); ctx.translate(sh * 6, 0);
  for (const k of [-1, 1]) { ctx.save(); ctx.translate(256 + k * 128, 92); ctx.rotate(k * 0.55 + sh * 0.08); ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(0, 0, 66, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = '#ffe890'; ctx.beginPath(); ctx.arc(-24, -30, 12, 0, 7); ctx.fill(); ctx.restore(); }
  line(ctx, [[256, 40], [256 + sh * 40, 96]], 10); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(256 + sh * 40, 30, 16, 0, 7); ctx.fill();
  if (ring) { ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + k * (0.9 + i * 0.35); ctx.beginPath(); ctx.moveTo(256 + Math.cos(a) * 220, 270 + Math.sin(a) * 220); ctx.lineTo(256 + Math.cos(a) * 250, 270 + Math.sin(a) * 250); ctx.stroke(); } }
  // body
  ctx.fillStyle = red; ctx.beginPath(); ctx.arc(256, 270, 190, 0, 7); ctx.fill(); ctx.lineWidth = 11; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(256, 262, 150, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = '#c8b8a8'; ctx.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(256 + Math.cos(a) * 132, 262 + Math.sin(a) * 132); ctx.lineTo(256 + Math.cos(a) * 144, 262 + Math.sin(a) * 144); ctx.stroke(); }
  // LED time strip on the dial
  if (o.time) { ctx.fillStyle = '#1a1418'; roundRect(ctx, 176, 330, 160, 56, 12); ctx.fill(); ctx.fillStyle = o.timeCol || '#ff4a3a'; ctx.font = '900 44px Inter'; ctx.textAlign = 'center'; ctx.fillText(o.time, 256, 374); }
  itemFace(ctx, 256, 232, 1.35, o.expr, o.talk);
  ctx.restore(); return c;
}
// the snooze button: a fat red dome on a little plinth with «ЩЕ 5 ХВ». 384×320, base at y≈312
export function drawButton(o = {}) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 320; const ctx = c.getContext('2d'); ctx.lineJoin = 'round';
  const sq = o.press || 0; // 0..1 squish
  ctx.fillStyle = '#4a4458'; roundRect(ctx, 32, 236, 320, 72, 22); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 40px Inter'; ctx.textAlign = 'center'; ctx.fillText('ЩЕ 5 ХВ', 192, 288);
  const top = 236 - 190 * (1 - 0.45 * sq), g = ctx.createLinearGradient(0, top, 0, 240); g.addColorStop(0, o.dim ? '#c86a74' : '#ff6a6a'); g.addColorStop(1, o.dim ? '#9a4a54' : '#d41e2e');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(52, 240); ctx.bezierCurveTo(52, top - 10, 332, top - 10, 332, 240); ctx.closePath(); ctx.fill(); ctx.lineWidth = 10; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(130, top + 50 * (1 - 0.4 * sq), 30, 14, -0.5, 0, 7); ctx.fill();
  itemFace(ctx, 192, top + 92 * (1 - 0.35 * sq), 1.0, o.expr, o.talk);
  return c;
}

// ---------- «Серце на горщику» ----------
export const TARAS = { color: '#6ab04c', outfit: 'tee', print: '★', trim: '#2a1d17', hair: 'messy', hairColor: '#5a3a22', expr: 'neutral', arms: 'down' };
export const TARAS_PJ = { color: '#f2a33a', outfit: 'pajama', hair: 'messy', hairColor: '#5a3a22', expr: 'neutral', arms: 'down' };
export const MAMA = { color: '#4f8ac8', outfit: 'housecoat', hair: 'bun', hairColor: '#7a4a2a', expr: 'smile', arms: 'hips' };
// the heart: 512×512, bottom tip at y≈490. o.squeeze 0..1 (lungs hug it), o.arms 'down'|'wave'|'hug'|'up', o.beat 0..1 pulse
export function drawHeart(o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const ctx = c.getContext('2d'); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const sq = o.squeeze || 0, bt = o.beat || 0, sx = (1 - 0.24 * sq) * (1 + 0.04 * bt), sy = (1 + 0.06 * sq) * (1 + 0.04 * bt);
  ctx.save(); ctx.translate(256, 300); ctx.scale(sx, sy); ctx.translate(-256, -300);
  // vessel stubs on top (they continue as 3D pipes in the scene)
  ctx.fillStyle = '#d8434e'; roundRect(ctx, 214, 34, 46, 110, 20); ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = '#4a6ad0'; roundRect(ctx, 274, 50, 40, 96, 18); ctx.fill(); ctx.stroke();
  // little arms (behind the body edge)
  const arm = (side, kind) => { const x0 = 256 + side * 168, y0 = 250; let pts;
    if (kind === 'wave' && side > 0) pts = [[x0, y0], [x0 + 60, y0 - 70], [x0 + 46, y0 - 150]];
    else if (kind === 'up') pts = [[x0, y0], [x0 + side * 70, y0 - 80], [x0 + side * 64, y0 - 150]];
    else if (kind === 'hug') pts = [[x0, y0], [x0 + side * 40, y0 + 60], [256 + side * 60, y0 + 110]];
    else pts = [[x0, y0], [x0 + side * 46, y0 + 70], [x0 + side * 30, y0 + 140]];
    ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.quadraticCurveTo(...pts[1], ...pts[2]); ctx.stroke();
    ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(...pts[2], 22, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.stroke(); };
  for (const sd of [-1, 1]) arm(sd, o.arms || 'down');
  // body
  const g = ctx.createRadialGradient(200, 200, 30, 256, 290, 260); g.addColorStop(0, '#ff7a86'); g.addColorStop(0.55, '#e8394a'); g.addColorStop(1, '#b81e34');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(256, 490);
  ctx.bezierCurveTo(120, 400, 40, 310, 60, 210); ctx.bezierCurveTo(78, 120, 196, 96, 256, 180);
  ctx.bezierCurveTo(316, 96, 434, 120, 452, 210); ctx.bezierCurveTo(472, 310, 392, 400, 256, 490); ctx.closePath(); ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(150, 200, 34, 18, -0.7, 0, 7); ctx.fill(); // specular glint (STYLE §4 р7)
  ctx.strokeStyle = 'rgba(150,20,40,0.45)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(300, 200); ctx.quadraticCurveTo(330, 280, 300, 360); ctx.stroke(); // coronary vessel line
  itemFace(ctx, 256, 300, 1.6, o.expr || 'joy', o.talk || 0);
  ctx.restore(); return c;
}

// «Люся і Василь»: a hen on granny's lap — flat card 512x512, pose 0/1 (wings down / flapping), look: -1 left, 1 right
export function drawHen(pose = 0, look = 1) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.lineJoin = 'round';
  g.translate(256, 0); g.scale(look, 1); g.translate(-256, 0);
  g.fillStyle = '#c9772e'; g.beginPath(); g.moveTo(110, 250); g.quadraticCurveTo(70, 150, 140, 170); g.quadraticCurveTo(150, 220, 170, 250); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); // tail
  const body = g.createRadialGradient(240, 290, 20, 250, 320, 170); body.addColorStop(0, '#f3c27a'); body.addColorStop(1, '#c47a34');
  g.fillStyle = body; g.beginPath(); g.ellipse(250, 320, 150, 110, -0.15, 0, 7); g.fill(); g.lineWidth = 11; g.stroke();
  g.beginPath(); g.ellipse(350, 200, 62, 66, 0, 0, 7); g.fill(); g.stroke(); // head
  g.fillStyle = '#d8282e'; g.beginPath(); g.moveTo(320, 150); for (let i = 0; i < 4; i++) { g.quadraticCurveTo(330 + i * 16, 100, 340 + i * 16, 146); } g.closePath(); g.fill(); g.lineWidth = 7; g.stroke(); // comb
  g.beginPath(); g.ellipse(392, 262, 14, 20, 0, 0, 7); g.fill(); g.stroke(); // wattle
  g.fillStyle = '#f2b81e'; g.beginPath(); g.moveTo(406, 200); g.lineTo(456, 214); g.lineTo(406, 228); g.closePath(); g.fill(); g.stroke(); // beak
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(372, 192, 15, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(376, 194, 7, 0, 7); g.fill();
  g.fillStyle = '#b0642a'; g.beginPath(); // wing
  if (pose) { g.moveTo(220, 300); g.quadraticCurveTo(160, 150, 300, 160); g.quadraticCurveTo(280, 230, 300, 300); } else { g.moveTo(180, 300); g.quadraticCurveTo(240, 250, 320, 320); g.quadraticCurveTo(250, 380, 180, 300); }
  g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = '#f2b81e'; g.lineWidth = 10; for (const x of [220, 280]) { g.beginPath(); g.moveTo(x, 420); g.lineTo(x, 470); g.lineTo(x + 24, 486); g.moveTo(x, 470); g.lineTo(x - 20, 486); g.stroke(); }
  return c;
}
export const LYUSYA = { color: '#3f7fc0', outfit: 'dress', hair: 'braid', hairColor: '#7a4a24', braidLen: 330, ribbon: '#d8282e', expr: 'smile', arms: 'hold' };
export const VASYL = { color: '#5a6170', outfit: 'vest', hair: 'chub', hat: 'kepka', hatColor: '#6b6458', hairColor: '#3a2418', expr: 'smile', arms: 'down' };
export const LYUSYA_OLD = { color: '#8a4a6a', outfit: 'cardigan', hair: 'braid', hairColor: '#d4cec6', braidLen: 300, ribbon: '#3f7fc0', old: true, expr: 'smile', arms: 'lap' };
export const VASYL_OLD = { color: '#5a6170', outfit: 'vest', hair: 'chub', hat: 'kepka', hatColor: '#6b6458', hairColor: '#d8d2ca', mustache: true, old: true, expr: 'smile', arms: 'lap' };
export const GRANNY = { color: '#5a3f7a', outfit: 'shawl', hat: 'kerchief', hatColor: '#c8302c', hairColor: '#d8d0c8', old: true, expr: 'smug', arms: 'hold' };
export const MILKMAN = { color: '#4a6a3a', outfit: 'vest', hat: 'kepka', hatColor: '#3a3a40', hair: 'short', hairColor: '#4a3020', mustache: true, expr: 'neutral', arms: 'down' };
export const AUNT = { color: '#b0402e', outfit: 'apron', hat: 'kerchief', hatColor: '#2f6aa8', hairColor: '#4a3020', expr: 'smile', arms: 'hold' };
export const DRIVER = { color: '#3a5068', outfit: 'vest', hat: 'kepka', hatColor: '#2a2a30', hair: 'short', hairColor: '#2a1d17', mustache: true, expr: 'neutral', arms: 'down' };

export function drawParrot(pose = 0, beak = 0) { // «Пірат без моря»: green parrot card 512×512, perched (feet at y≈470); pose 1 = wings up; beak 0..1 open
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = '#2f9a4a'; g.beginPath(); g.moveTo(230, 380); g.lineTo(190, 500); g.lineTo(240, 470); g.lineTo(262, 500); g.lineTo(268, 390); g.closePath(); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); // tail
  g.fillStyle = '#d8282e'; g.beginPath(); g.moveTo(222, 420); g.lineTo(206, 500); g.lineTo(236, 452); g.closePath(); g.fill(); g.lineWidth = 6; g.stroke();
  const body = g.createRadialGradient(250, 300, 20, 260, 320, 150); body.addColorStop(0, '#6fd27a'); body.addColorStop(1, '#27904a');
  g.fillStyle = body; g.beginPath(); g.ellipse(258, 320, 92, 120, 0.12, 0, 7); g.fill(); g.lineWidth = 11; g.stroke();
  g.fillStyle = '#f2c230'; g.beginPath(); g.ellipse(290, 330, 46, 70, 0.15, 0, 7); g.fill(); g.lineWidth = 0.1; // belly
  g.fillStyle = '#3cb05a'; g.beginPath(); g.ellipse(288, 178, 80, 76, 0, 0, 7); g.fill(); g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); // head
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(318, 168, 30, 26, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(326, 168, 11, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(330, 164, 4, 0, 7); g.fill();
  const o = 14 * beak; g.fillStyle = '#f2b81e'; g.beginPath(); g.moveTo(352, 176); g.quadraticCurveTo(410, 170, 400, 228 - o * 0.2); g.quadraticCurveTo(386, 206, 356, 206); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#c8901a'; g.beginPath(); g.moveTo(356, 210 + o * 0.3); g.quadraticCurveTo(380, 214 + o, 386, 232 + o); g.quadraticCurveTo(366, 236 + o, 354, 222 + o * 0.5); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#2a7cc8'; g.beginPath(); // wing
  if (pose) { g.moveTo(200, 300); g.quadraticCurveTo(80, 160, 150, 90); g.quadraticCurveTo(210, 180, 260, 250); } else { g.moveTo(190, 260); g.quadraticCurveTo(170, 380, 230, 430); g.quadraticCurveTo(270, 340, 250, 250); }
  g.closePath(); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = '#7a5a3a'; g.lineWidth = 10; for (const x of [244, 286]) { g.beginPath(); g.moveTo(x, 432); g.lineTo(x, 470); g.moveTo(x - 16, 476); g.lineTo(x + 16, 476); g.stroke(); }
  return c;
}
export const BORODA = { color: '#8a2a24', outfit: 'captain', hat: 'tricorn', hatColor: '#3a322c', hair: 'short', hairColor: '#7a3a1a', beard: '#7a3a1a', patch: false, expr: 'smile', arms: 'down' };
export const PIRATES = [
  { color: '#e8e2d4', outfit: 'sailor', hat: 'bandana', hatColor: '#c8282e', hair: 'short', hairColor: '#3a2418', mustache: true, expr: 'smile', arms: 'down' },
  { color: '#e8e2d4', outfit: 'sailor', hat: 'bandana', hatColor: '#2a5aa8', hair: 'bald', hairColor: '#3a2418', patch: true, expr: 'smile', arms: 'down' },
  { color: '#d8c8a0', outfit: 'vest', hat: 'bandana', hatColor: '#2f8a4a', hair: 'long', hairColor: '#1e1a18', expr: 'smile', arms: 'down' },
  { color: '#e8e2d4', outfit: 'sailor', hat: 'bandana', hatColor: '#e89a20', hair: 'short', hairColor: '#8a5a2a', beard: '#8a5a2a', expr: 'smile', arms: 'down' },
];

export const CANDIDATE = { color: '#40507a', outfit: 'suit', tie: '#c8282e', pin: true, hair: 'short', hairColor: '#4a3020', expr: 'neutral', arms: 'down' };
export const RIVAL = { color: '#5a3a5a', outfit: 'suit', tie: '#e8b830', pin: true, hair: 'bald', hairColor: '#3a2418', mustache: true, expr: 'smug', arms: 'hips' };
export const REPORTER = { color: '#d84a5a', outfit: 'coat', hair: 'pony', hairColor: '#8a4a24', expr: 'determined', arms: 'megaphone' };
export const STAFF = [
  { color: '#e8e2d4', outfit: 'tee', print: 'ШТАБ', trim: '#2a6ac8', hair: 'messy', hairColor: '#3a2418', glasses: true, expr: 'worried', arms: 'tablet' },
  { color: '#3a6a8a', outfit: 'cardigan', hair: 'bun', hairColor: '#6a4a2a', expr: 'worried', arms: 'phoneEar' },
];
export const AUDIENCE = [
  { color: '#5a8ac8', outfit: 'cardigan', hair: 'bun', hairColor: '#8a6a4a', expr: 'neutral', arms: 'lap' },
  { color: '#8a5a3a', outfit: 'vest', hair: 'short', hairColor: '#2a1d17', mustache: true, expr: 'neutral', arms: 'lap' },
  { color: '#c8a040', outfit: 'tee', print: ' ', trim: '#2a1d17', hair: 'messy', hairColor: '#4a3020', glasses: true, expr: 'neutral', arms: 'lap' },
  { color: '#6a9a5a', outfit: 'shawl', hair: 'long', hairColor: '#d8d2ca', old: true, expr: 'neutral', arms: 'lap' },
  { color: '#d86a4a', outfit: 'hoodie', hair: 'pony', hairColor: '#3a2418', expr: 'neutral', arms: 'lap' },
  { color: '#4a4a6a', outfit: 'coat', hair: 'bald', hairColor: '#9a8a7a', expr: 'neutral', arms: 'lap' },
];
export const MYK_Y = { color: '#c8803a', outfit: 'tee', print: ' ', trim: '#2a1d17', hair: 'messy', hairColor: '#5a3a22', expr: 'smile', arms: 'down' };
export const MYK_O = { color: '#7a6a5a', outfit: 'cardigan', hair: 'short', hairColor: '#d8d2ca', mustache: true, old: true, glasses: true, expr: 'neutral', arms: 'down' };
export const WIFE = { color: '#a85a6a', outfit: 'nightgown', hair: 'bun', hairColor: '#c8c0b8', old: true, expr: 'neutral', arms: 'down' };
export const GRANDSON = { color: '#3a8ad0', outfit: 'tee', print: '★', trim: '#f2c230', hair: 'messy', hairColor: '#6a4a2a', expr: 'happy', arms: 'down' };
export const OLYA = { color: '#f4f0f8', outfit: 'dress', hair: 'long', hairColor: '#8a4a24', expr: 'happy', arms: 'down' };
