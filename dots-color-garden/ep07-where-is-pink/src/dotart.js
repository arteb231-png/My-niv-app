// Dot's Color Garden: Dot the ladybug (front + back, posable), red finds, pull-tabs, apple tree, crayon wrapper
import { mulberry, TAU, clamp, lerp } from './lib.js';
import { cv, finishCut, sh, blob, crescent, INK, rr } from './paper.js';
import { cut, PPM } from './art.js';

const LW = 9, LW2 = 5;
export const DOT_W = 820, DOT_H = 940;
const RED = '#e8413a', RED_S = '#b92c28', HEAD = '#3b3046', HEAD_S = '#2a2133', LEG = '#3b3046', SPOT = '#2e2433';
const CHEEK = 'rgba(255,120,140,.55)';

function leg(x, hx, ang, lift) {
  x.save(); x.translate(hx, 800); x.rotate(ang);
  rr(x, -17, -6, 34, 86 - lift, 16); sh(x, LEG, LW2 + 1);
  x.beginPath(); x.ellipse(10, 84 - lift, 34, 18, 0, 0, TAU); sh(x, LEG, LW2 + 1);
  x.beginPath(); x.ellipse(2, 78 - lift, 12, 6, -.3, 0, TAU); x.fillStyle = 'rgba(255,255,255,.25)'; x.fill();
  x.restore();
}
function arm(x, sx, ang, side) {
  x.save(); x.translate(sx, 610); x.rotate(ang * side);
  rr(x, -15, -6, 30, 112, 15); sh(x, LEG, LW2 + 1);
  x.beginPath(); x.arc(0, 116, 25, 0, TAU); sh(x, LEG, LW2 + 1);
  x.restore();
}
function eye(x, ex, ey, p) {
  const { blink = 0, eyes = 'open', look = [0, 0] } = p;
  // white of the eye (the head is dark, so Dot gets big white eyes)
  if (eyes === 'happy') { x.beginPath(); x.moveTo(ex - 34, ey + 12); x.quadraticCurveTo(ex, ey - 40, ex + 34, ey + 12); x.lineWidth = 13; x.strokeStyle = '#fffaf0'; x.lineCap = 'round'; x.stroke(); return; }
  if (eyes === 'closed' || blink > .85) { x.beginPath(); x.moveTo(ex - 32, ey + 4); x.quadraticCurveTo(ex, ey + 20, ex + 32, ey + 4); x.lineWidth = 12; x.strokeStyle = '#fffaf0'; x.lineCap = 'round'; x.stroke(); return; }
  const big = eyes === 'wide' ? 1.15 : 1, ry = 52 * big * (1 - blink * .9), rx = 42 * big;
  x.beginPath(); x.ellipse(ex, ey, rx, ry, 0, 0, TAU); sh(x, '#fffaf0', 5);
  if (ry > 18) {
    const px = ex + look[0] * 12, py = ey + look[1] * 14 + 6;
    x.beginPath(); x.ellipse(px, py, rx * .55, ry * .62, 0, 0, TAU); x.fillStyle = '#1f1626'; x.fill();
    x.beginPath(); x.ellipse(px - 8, py - ry * .28, 9 * big, 12 * big, -.2, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.ellipse(px + 9, py + ry * .25, 4, 5, 0, 0, TAU); x.fill();
  }
  if (eyes === 'sad') {   // worried brows: inner ends up
    x.beginPath(); if (ex < 410) { x.moveTo(ex - 36, ey - 60); x.lineTo(ex + 30, ey - 78); } else { x.moveTo(ex - 30, ey - 78); x.lineTo(ex + 36, ey - 60); }
    x.lineWidth = 11; x.strokeStyle = '#fffaf0'; x.lineCap = 'round'; x.stroke();
  }
}
// the red shell (wings closed), seen from the front it sits behind the head like a round cape
function shellPath(x) { x.beginPath(); x.ellipse(410, 640, 300, 250, 0, 0, TAU); }
function spots(x, front) {
  const S = front ? [[205, 600, 46], [615, 600, 46], [245, 760, 40], [575, 760, 40], [410, 820, 34]] : [[300, 520, 52], [520, 520, 52], [250, 690, 46], [570, 690, 46], [410, 800, 44], [410, 610, 40]];
  for (const [sx, sy, r] of S) { blob(x, sx, sy, r, r * .92, .06, sx + sy); sh(x, SPOT, 0); }
}

export function drawDot(x, p = {}) {
  const { walk = 0, stride = 0, armL = .3, armR = .3, mouth = 'smile', lean = 0, ant = 0 } = p;
  x.clearRect(0, 0, DOT_W, DOT_H);
  const W = cv(DOT_W, DOT_H), a = W.getContext('2d');
  a.save(); a.translate(410, 890); a.rotate(lean); a.translate(-410, -890);
  const s = Math.sin(walk) * stride;
  leg(a, 330, s * .5, Math.max(0, -Math.sin(walk)) * stride * 18);
  leg(a, 490, -s * .5, Math.max(0, Math.sin(walk)) * stride * 18);
  // shell
  const shell = () => shellPath(a); crescent(a, shell, RED_S, 40, 30, RED); shell(); sh(a, null, LW + 1);
  a.save(); shell(); a.clip(); spots(a, true); a.restore();
  // belly (the shell parts in front, showing a dark tummy)
  const belly = () => { a.beginPath(); a.ellipse(410, 700, 150, 170, 0, 0, TAU); };
  crescent(a, belly, HEAD_S, 0, 30, HEAD); belly(); sh(a, null, LW);
  a.beginPath(); a.ellipse(370, 660, 40, 26, -.5, 0, TAU); a.fillStyle = 'rgba(255,255,255,.12)'; a.fill();
  arm(a, 285, armL, 1); arm(a, 535, -armR, 1);
  // antennae
  for (const sd of [-1, 1]) {
    const bx = 410 + sd * 70, tx = 410 + sd * (150 + ant * 20), ty = 70 - Math.abs(ant) * 10;
    a.beginPath(); a.moveTo(bx, 250); a.quadraticCurveTo(410 + sd * 90, 140, tx, ty); a.lineWidth = 16; a.strokeStyle = INK; a.lineCap = 'round'; a.stroke(); a.lineWidth = 8; a.strokeStyle = HEAD; a.stroke();
    a.beginPath(); a.arc(tx, ty, 30, 0, TAU); sh(a, RED, LW2 + 1);
  }
  // head
  const head = () => { a.beginPath(); a.ellipse(410, 390, 220, 190, 0, 0, TAU); };
  crescent(a, head, HEAD_S, 30, 24, HEAD); head(); sh(a, null, LW + 1);
  a.beginPath(); a.ellipse(330, 290, 70, 36, -.4, 0, TAU); a.fillStyle = 'rgba(255,255,255,.10)'; a.fill();
  // face
  a.beginPath(); a.ellipse(280, 470, 40, 24, 0, 0, TAU); a.fillStyle = CHEEK; a.fill();
  a.beginPath(); a.ellipse(540, 470, 40, 24, 0, 0, TAU); a.fill();
  eye(a, 335, 385, p); eye(a, 485, 385, p);
  const mx = 410, my = 480; a.lineCap = 'round';
  if (mouth === 'smile') { a.beginPath(); a.moveTo(mx - 36, my - 4); a.quadraticCurveTo(mx, my + 32, mx + 36, my - 4); a.lineWidth = 10; a.strokeStyle = '#fffaf0'; a.stroke(); }
  else if (mouth === 'open') {
    a.beginPath(); a.moveTo(mx - 44, my - 10); a.quadraticCurveTo(mx, my + 74, mx + 44, my - 10); a.closePath(); sh(a, '#8a2a2a', 7, '#fffaf0');
    a.save(); a.clip(); a.beginPath(); a.ellipse(mx, my + 40, 26, 18, 0, 0, TAU); a.fillStyle = '#ef6f7f'; a.fill(); a.restore();
  }
  else if (mouth === 'o') { a.beginPath(); a.ellipse(mx, my + 8, 17, 22, 0, 0, TAU); sh(a, '#8a2a2a', 7, '#fffaf0'); }
  else if (mouth === 'sad') { a.beginPath(); a.moveTo(mx - 32, my + 16); a.quadraticCurveTo(mx, my - 10, mx + 32, my + 16); a.lineWidth = 10; a.strokeStyle = '#fffaf0'; a.stroke(); }
  a.restore();
  x.drawImage(finishCut(W, 16, { grainA: .6 }), 0, 0);
}
export function drawDotBack(x, p = {}) {
  const { walk = 0, stride = 0, armL = .3, armR = .3, ant = 0 } = p;
  x.clearRect(0, 0, DOT_W, DOT_H);
  const W = cv(DOT_W, DOT_H), a = W.getContext('2d');
  const s = Math.sin(walk) * stride;
  leg(a, 330, s * .5, Math.max(0, -Math.sin(walk)) * stride * 18);
  leg(a, 490, -s * .5, Math.max(0, Math.sin(walk)) * stride * 18);
  arm(a, 285, armL, 1); arm(a, 535, -armR, 1);
  for (const sd of [-1, 1]) { const bx = 410 + sd * 70, tx = 410 + sd * (150 + ant * 20), ty = 70; a.beginPath(); a.moveTo(bx, 250); a.quadraticCurveTo(410 + sd * 90, 140, tx, ty); a.lineWidth = 16; a.strokeStyle = INK; a.lineCap = 'round'; a.stroke(); a.lineWidth = 8; a.strokeStyle = HEAD; a.stroke(); a.beginPath(); a.arc(tx, ty, 30, 0, TAU); sh(a, RED, LW2 + 1); }
  const head = () => { a.beginPath(); a.ellipse(410, 390, 220, 190, 0, 0, TAU); };
  crescent(a, head, HEAD_S, -30, 24, HEAD); head(); sh(a, null, LW + 1);
  // the shell from behind: two wing cases with a centre seam, covering the body
  const sp = () => { a.beginPath(); a.ellipse(410, 650, 290, 250, 0, 0, TAU); };
  crescent(a, sp, RED_S, -40, 30, RED); sp(); sh(a, null, LW + 1);
  a.save(); sp(); a.clip(); spots(a, false); a.restore();
  a.beginPath(); a.moveTo(410, 410); a.lineTo(410, 898); a.lineWidth = LW; a.strokeStyle = INK; a.stroke();
  x.drawImage(finishCut(W, 16, { grainA: .6 }), 0, 0);
}

// ---------- red finds ----------
export function apple(rm) {
  return cut(rm * 2.2, rm * 2.5, (x, W, H) => {
    const cx = W / 2, cy = H * .58, r = W * .44;
    const body = () => { x.beginPath(); x.moveTo(cx, cy - r * .62); x.bezierCurveTo(cx + r * .5, cy - r * 1.05, cx + r * 1.08, cy - r * .5, cx + r * .95, cy + r * .2); x.bezierCurveTo(cx + r * .85, cy + r * .8, cx + r * .35, cy + r * 1.0, cx, cy + r * .82); x.bezierCurveTo(cx - r * .35, cy + r * 1.0, cx - r * .85, cy + r * .8, cx - r * .95, cy + r * .2); x.bezierCurveTo(cx - r * 1.08, cy - r * .5, cx - r * .5, cy - r * 1.05, cx, cy - r * .62); x.closePath(); };
    crescent(x, body, '#b92c28', 26, 20, '#e8413a'); body(); sh(x, null, LW);
    x.beginPath(); x.ellipse(cx - r * .45, cy - r * .3, r * .16, r * .26, -.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill();
    x.beginPath(); x.moveTo(cx, cy - r * .55); x.quadraticCurveTo(cx + 6, cy - r * .9, cx + 18, cy - r * 1.05); x.lineWidth = 16; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = 8; x.strokeStyle = '#8a5530'; x.stroke();
    x.beginPath(); x.ellipse(cx + r * .4, cy - r * .9, r * .32, r * .14, -.5, 0, TAU); sh(x, '#5cbf48', LW2);
  }, { border: 10, ay: .5, pad: 24 });
}
export function strawberry(hm) {
  return cut(hm * .8, hm, (x, W, H) => {
    // a little plant: leaves at the base + one big berry on a curved stem
    for (const [dx, ang] of [[-.28, -.5], [.28, .5], [0, 0]]) { x.save(); x.translate(W / 2 + dx * W, H * .97); x.rotate(ang); x.beginPath(); x.ellipse(0, -H * .1, W * .13, H * .12, 0, 0, TAU); sh(x, '#4fae4c', LW2); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -H * .2); x.lineWidth = 4; x.strokeStyle = '#2f7a33'; x.stroke(); x.restore(); }
    x.beginPath(); x.moveTo(W / 2, H * .92); x.quadraticCurveTo(W * .44, H * .6, W / 2, H * .36); x.lineWidth = 14; x.strokeStyle = INK; x.stroke(); x.lineWidth = 7; x.strokeStyle = '#4ea83d'; x.stroke();
    const cx = W / 2, cy = H * .38, r = W * .36;
    const berry = () => { x.beginPath(); x.moveTo(cx - r, cy - r * .15); x.bezierCurveTo(cx - r * 1.05, cy - r * .9, cx + r * 1.05, cy - r * .9, cx + r, cy - r * .15); x.bezierCurveTo(cx + r * .9, cy + r * .6, cx + r * .2, cy + r * 1.25, cx, cy + r * 1.3); x.bezierCurveTo(cx - r * .2, cy + r * 1.25, cx - r * .9, cy + r * .6, cx - r, cy - r * .15); x.closePath(); };
    x.save(); x.translate(0, -r * .5); crescent(x, berry, '#b92c28', 24, 18, '#ef4a42'); berry(); sh(x, null, LW);
    const R = mulberry(4); x.fillStyle = '#ffe680';
    for (let i = 0; i < 16; i++) { const u = (i % 4 - 1.5) / 2.2, v = Math.floor(i / 4) / 4 + R() * .05; x.beginPath(); x.ellipse(cx + u * r * (1.2 - v * .7) + (R() - .5) * 8, cy - r * .3 + v * r * 1.4, 6, 9, 0, 0, TAU); x.fill(); }
    // green crown
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI; x.lineTo(cx + Math.cos(a) * r * .75, cy - r * .62 - Math.sin(a) * r * .05 + (i % 2 ? r * .25 : -r * .05)); } x.closePath(); sh(x, '#5cbf48', LW2);
    x.restore();
  }, { border: 12 });
}
// Apple tree: a big lollipop canopy on a wooden trunk (apples are separate cards)
export function appleTree(hm) {
  return cut(hm * .8, hm, (x, W, H) => {
    const r = W * .46, cy = r + 6;
    rr(x, W / 2 - 22, cy, 44, H - cy, 10); sh(x, '#a8733f', LW2 + 1);
    x.strokeStyle = '#7c5129'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(W / 2 - 8 + (i % 2) * 12, cy + 60 + i * (H - cy) / 6); x.lineTo(W / 2 - 4 + (i % 2) * 8, cy + 100 + i * (H - cy) / 6); x.stroke(); }
    const can = () => { x.beginPath(); const R = mulberry(12); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU - Math.PI / 2, rr2 = r * .32; x.arc(W / 2 + Math.cos(a) * r * .72, cy + Math.sin(a) * r * .66, rr2 * (1 + R() * .15), a - 1.4, a + 1.4); } x.closePath(); };
    crescent(x, can, '#3f9934', 30, 26, '#5cbf4a'); can(); sh(x, null, LW);
    x.strokeStyle = '#3f9934'; x.lineWidth = 7; x.lineCap = 'round'; const R = mulberry(3);
    for (let i = 0; i < 7; i++) { const a = R() * TAU, d = r * (.2 + R() * .45); x.beginPath(); x.arc(W / 2 + Math.cos(a) * d, cy + Math.sin(a) * d, 22, .3, 2.2); x.stroke(); }
  });
}
// Pull-tab: lies flat on the page, its free end sticks out past the page edge
export function pullTab(wm, lm, col = '#fff3dc', arrow = '#e8413a', label = 'PULL') {
  return cut(wm, lm, (x, W, H) => {
    const p = () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H - W / 2); x.arc(W / 2, H - W / 2, W / 2, 0, Math.PI); x.closePath(); };
    crescent(x, p, '#e6d5b4', 0, 18, col); p(); sh(x, null, LW);
    // a thumb hole near the end and an arrow pointing out
    x.beginPath(); x.arc(W / 2, H - W / 2, W * .16, 0, TAU); sh(x, '#d9c39c', LW2);
    x.save(); x.translate(W / 2, H * .45); x.beginPath(); x.moveTo(0, H * .14); x.lineTo(W * .3, -H * .02); x.lineTo(W * .12, -H * .02); x.lineTo(W * .12, -H * .16); x.lineTo(-W * .12, -H * .16); x.lineTo(-W * .12, -H * .02); x.lineTo(-W * .3, -H * .02); x.closePath(); sh(x, arrow, LW2); x.restore();
    x.save(); x.translate(W / 2, H * .17); x.font = `700 ${W * .26}px Fredoka`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#5a3417'; x.fillText(label, 0, 0); x.restore();
  }, { ay: 0, border: 10 });
}
// The crayon's paper wrapper (texture for the 3D crayon): red with dark bands and a label
export function crayonWrap(col = '#d8322c', dark = '#7a1612', label = 'RED', labelCol = '#fff3dc') {
  const c = cv(1024, 256), x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 1024, 256);
  const R = mulberry(5); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .05})`; x.fillRect(R() * 1024, R() * 256, 2 + R() * 30, 1 + R() * 2); }
  x.fillStyle = dark; for (const u of [60, 90, 934, 964]) x.fillRect(u, 0, 12, 256);
  // zig-zag band + label (the label wraps round, so it is drawn twice)
  x.strokeStyle = dark; x.lineWidth = 8; x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(130 + i * 32, i % 2 ? 60 : 30); x.stroke();
  x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(130 + i * 32, i % 2 ? 196 : 226); x.stroke();
  x.font = '900 92px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = labelCol; x.fillText(label, 512, 128);
  return c;
}

// ---------- Ep. 2: blue finds ----------
const BLUE = '#3f7fe0', BLUE_S = '#2a58b0', BLUE_L = '#7fb4f5';
function berry(x, cx, cy, r) {
  x.beginPath(); x.arc(cx, cy, r, 0, TAU); sh(x, BLUE, LW2);
  x.beginPath(); x.arc(cx + r * .2, cy + r * .2, r * .8, .2, 1.9); x.lineWidth = r * .3; x.strokeStyle = BLUE_S; x.stroke();
  x.beginPath(); x.arc(cx - r * .35, cy - r * .35, r * .22, 0, TAU); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill();
  x.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; x.lineTo(cx + Math.cos(a) * r * .32, cy - r * .55 + Math.sin(a) * r * .32 * .6); } x.closePath(); x.fillStyle = '#23406e'; x.fill();
}
export function blueberryBush(wm, hm) {
  return cut(wm, hm, (x, W, H) => {
    const n = 3, pp = () => { const R = mulberry(41); x.beginPath(); x.moveTo(4, H); for (let i = 0; i < n; i++) { const cx = W * (i + .5) / n, r = W / n * (.7 + R() * .08); x.arc(cx, H * .98 - r * .95 - (i % 2 ? H * .14 : 0), r, Math.PI * 1.02, Math.PI * 1.98); } x.lineTo(W - 4, H); x.closePath(); };
    crescent(x, pp, '#3a8a3a', 24, 24, '#4fae4c'); pp(); sh(x, null, LW);
    const R = mulberry(7);
    for (let i = 0; i < 11; i++) { const u = (i % 4 + .5 + (R() - .5) * .4) / 4, v = .32 + Math.floor(i / 4) * .2 + R() * .06; berry(x, W * (.1 + u * .8), H * v, W * (.065 + R() * .015)); }
  }, { border: 12 });
}
export function bluebird(hm, C = {}) {
  const BLUE = C.body || '#3f7fe0', BLUE_S = C.shade || '#2a58b0', BLUE_L = C.wing || '#7fb4f5', BELLY = C.belly || '#ffe9c9';
  return cut(hm * 1.25, hm, (x, W, H) => {
    // legs
    x.lineCap = 'round';
    for (const lx of [.44, .56]) { x.beginPath(); x.moveTo(W * lx, H * .8); x.lineTo(W * lx, H * .97); x.lineTo(W * (lx + .06), H * .97); x.lineWidth = 14; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#f2a03c'; x.stroke(); }
    // tail
    x.beginPath(); x.moveTo(W * .25, H * .55); x.lineTo(W * .02, H * .38); x.lineTo(W * .06, H * .62); x.lineTo(W * .25, H * .7); x.closePath(); sh(x, BLUE_S, LW);
    // body
    const body = () => { x.beginPath(); x.ellipse(W * .5, H * .56, W * .3, H * .28, -.1, 0, TAU); };
    crescent(x, body, BLUE_S, 22, 18, BLUE); body(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .58, H * .66, W * .17, H * .15, -.2, 0, TAU); x.fillStyle = BELLY; x.fill();
    // head
    const head = () => { x.beginPath(); x.arc(W * .7, H * .3, H * .2, 0, TAU); };
    crescent(x, head, BLUE_S, 16, 14, BLUE); head(); sh(x, null, LW);
    // wing
    x.beginPath(); x.ellipse(W * .43, H * .55, W * .16, H * .12, .35, 0, TAU); sh(x, BLUE_L, LW2);
    x.beginPath(); x.moveTo(W * .33, H * .56); x.quadraticCurveTo(W * .43, H * .6, W * .52, H * .52); x.lineWidth = 5; x.strokeStyle = BLUE_S; x.stroke();
    // beak, eye, cheek
    x.beginPath(); x.moveTo(W * .84, H * .27); x.lineTo(W * .98, H * .33); x.lineTo(W * .84, H * .38); x.closePath(); sh(x, '#f2a03c', LW2);
    x.beginPath(); x.arc(W * .74, H * .26, H * .055, 0, TAU); x.fillStyle = INK; x.fill();
    x.beginPath(); x.arc(W * .755, H * .245, H * .018, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.ellipse(W * .72, H * .38, H * .045, H * .028, 0, 0, TAU); x.fillStyle = CHEEK; x.fill();
    // a little crest
    x.beginPath(); x.moveTo(W * .64, H * .13); x.quadraticCurveTo(W * .6, H * .02, W * .7, H * .04); x.quadraticCurveTo(W * .69, H * .1, W * .7, H * .11); x.lineWidth = LW2; x.strokeStyle = INK; x.fillStyle = BLUE; x.fill(); x.stroke();
  }, { border: 12 });
}

// ---------- Ep. 3: yellow finds ----------
const YEL = '#ffd23f', YEL_S = '#e0a81c';
export function banana(wm) {
  return cut(wm, wm * .62, (x, W, H) => {
    x.save(); x.translate(W / 2, H / 2); x.rotate(-.12); x.translate(-W / 2, -H / 2);
    const P = (u, v) => [W * u, H * v];
    const p = () => { x.beginPath(); x.moveTo(...P(.06, .2)); x.bezierCurveTo(...P(.14, .95), ...P(.76, 1.0), ...P(.95, .14)); x.lineTo(...P(.89, .12)); x.bezierCurveTo(...P(.72, .6), ...P(.26, .6), ...P(.12, .16)); x.closePath(); };
    crescent(x, p, '#e8b020', 0, -26, '#ffe14a'); p(); sh(x, null, LW);
    x.beginPath(); x.moveTo(...P(.2, .5)); x.bezierCurveTo(...P(.35, .82), ...P(.65, .84), ...P(.84, .4)); x.lineWidth = 6; x.strokeStyle = 'rgba(170,120,20,.55)'; x.stroke();
    x.beginPath(); x.ellipse(...P(.34, .74), W * .09, H * .04, .35, 0, TAU); x.fillStyle = 'rgba(255,255,255,.5)'; x.fill();
    // stem and dark tip
    x.save(); x.translate(...P(.93, .1)); x.rotate(-.5); rr(x, -W * .035, -H * .16, W * .07, H * .2, 8); sh(x, '#8a6a2a', LW2); x.restore();
    x.beginPath(); x.arc(...P(.085, .19), W * .025, 0, TAU); sh(x, '#5a4020', LW2);
    x.restore();
  }, { border: 12 });
}
export function sunflower(hm) {
  return cut(hm * .62, hm, (x, W, H) => {
    x.beginPath(); x.moveTo(W / 2, H); x.quadraticCurveTo(W * .46, H * .6, W / 2, H * .34); x.lineWidth = 18; x.strokeStyle = INK; x.stroke(); x.lineWidth = 10; x.strokeStyle = '#4ea83d'; x.stroke();
    for (const [dx, y, ang] of [[-.2, .72, -.6], [.2, .58, .6]]) { x.save(); x.translate(W / 2, H * y); x.rotate(ang); x.beginPath(); x.ellipse(dx * W * .9, 0, W * .2, W * .08, 0, 0, TAU); sh(x, '#5cbf48', LW2); x.restore(); }
    const cx = W / 2, cy = H * .27, r = W * .4;
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; x.save(); x.translate(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62); x.rotate(a); x.beginPath(); x.ellipse(0, 0, r * .42, r * .16, 0, 0, TAU); sh(x, i % 2 ? YEL : '#ffc21a', LW2); x.restore(); }
    x.beginPath(); x.arc(cx, cy, r * .45, 0, TAU); sh(x, '#7a4a22', LW);
    const R = mulberry(3); x.fillStyle = '#5a3416'; for (let i = 0; i < 30; i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * .38; x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 4, 0, TAU); x.fill(); }
    // a happy face
    x.lineCap = 'round'; x.strokeStyle = '#f7e2b0'; x.lineWidth = 7;
    x.beginPath(); x.arc(cx - r * .16, cy - r * .05, r * .07, Math.PI * 1.1, Math.PI * 1.9); x.moveTo(cx + r * .23, cy - r * .05); x.arc(cx + r * .16, cy - r * .05, r * .07, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
    x.beginPath(); x.arc(cx, cy + r * .05, r * .17, .3, Math.PI - .3); x.stroke();
  }, { border: 12 });
}

// ---------- Ep. 4: green finds ----------
const GRN = '#5cc24a', GRN_S = '#3a9234', GRN_L = '#9fe07a';
function face(x, cx, cy, s, eyes = true) {   // little dark eyes, a smile and pink cheeks
  if (eyes) for (const d of [-1, 1]) { x.beginPath(); x.ellipse(cx + d * s, cy, s * .22, s * .3, 0, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(cx + d * s + s * .07, cy - s * .1, s * .08, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
  x.beginPath(); x.arc(cx, cy + s * .35, s * .45, .25, Math.PI - .25); x.lineWidth = s * .14; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke();
  for (const d of [-1, 1]) { x.beginPath(); x.ellipse(cx + d * s * 1.35, cy + s * .45, s * .3, s * .18, 0, 0, TAU); x.fillStyle = CHEEK; x.fill(); }
}
export function frog(hm) {
  return cut(hm * 1.3, hm, (x, W, H) => {
    // back legs folded at the sides
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.5 + d * .33), H * .78, W * .17, H * .17, d * .3, 0, TAU); sh(x, GRN_S, LW); }
    // feet
    for (const d of [-1, 1]) for (const k of [0, 1]) { x.beginPath(); x.ellipse(W * (.5 + d * (.16 + k * .27)), H * .95, W * .07, H * .045, 0, 0, TAU); sh(x, GRN, LW2); }
    // body
    const body = () => { x.beginPath(); x.ellipse(W * .5, H * .64, W * .32, H * .3, 0, 0, TAU); };
    crescent(x, body, GRN_S, 20, 18, GRN); body(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .5, H * .74, W * .18, H * .17, 0, 0, TAU); x.fillStyle = '#d9f5b8'; x.fill();
    // big eyes on top
    for (const d of [-1, 1]) {
      const ex = W * (.5 + d * .17), ey = H * .3;
      x.beginPath(); x.arc(ex, ey, H * .15, 0, TAU); sh(x, GRN, LW);
      x.beginPath(); x.arc(ex, ey, H * .1, 0, TAU); x.fillStyle = '#fffaf0'; x.fill();
      x.beginPath(); x.arc(ex + d * H * .01, ey + H * .01, H * .055, 0, TAU); x.fillStyle = INK; x.fill();
      x.beginPath(); x.arc(ex - H * .015, ey - H * .025, H * .02, 0, TAU); x.fillStyle = '#fff'; x.fill();
    }
    // wide smile and cheeks
    x.beginPath(); x.moveTo(W * .3, H * .5); x.quadraticCurveTo(W * .5, H * .68, W * .7, H * .5); x.lineWidth = 8; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke();
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.5 + d * .25), H * .56, W * .045, H * .03, 0, 0, TAU); x.fillStyle = CHEEK; x.fill(); }
    // spots
    for (const [u, v, r] of [[.28, .6, .025], [.72, .62, .02], [.36, .45, .015]]) { x.beginPath(); x.arc(W * u, H * v, W * r, 0, TAU); x.fillStyle = GRN_S; x.fill(); }
  }, { border: 12 });
}
export function turtle(wm) {
  return cut(wm, wm * .62, (x, W, H) => {
    // legs and tail
    for (const u of [.24, .38, .6, .72]) { rr(x, W * (u - .05), H * .66, W * .1, H * .28, 14); sh(x, GRN_L, LW2); }
    x.beginPath(); x.moveTo(W * .14, H * .72); x.lineTo(W * .03, H * .8); x.lineTo(W * .15, H * .82); x.closePath(); sh(x, GRN_L, LW2);
    // head
    const head = () => { x.beginPath(); x.ellipse(W * .84, H * .5, W * .12, H * .17, -.2, 0, TAU); };
    crescent(x, head, '#7ccb5c', 10, 10, GRN_L); head(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .88, H * .44, W * .02, H * .04, 0, 0, TAU); x.fillStyle = INK; x.fill();
    x.beginPath(); x.arc(W * .885, H * .425, W * .007, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.arc(W * .88, H * .55, W * .045, .3, Math.PI - .6); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.ellipse(W * .82, H * .58, W * .02, H * .025, 0, 0, TAU); x.fillStyle = CHEEK; x.fill();
    // shell: a dome with a rim
    const shell = () => { x.beginPath(); x.moveTo(W * .12, H * .74); x.bezierCurveTo(W * .14, H * .02, W * .8, H * .02, W * .8, H * .74); x.closePath(); };
    crescent(x, shell, '#2f7a2c', 24, 22, '#3fa33a'); shell(); sh(x, null, LW);
    // hexagon plates
    x.lineWidth = 6; x.strokeStyle = '#2a6a28'; x.fillStyle = '#6cc552';
    for (const [u, v, r] of [[.46, .4, .1], [.27, .55, .075], [.65, .55, .075], [.46, .64, .06]]) {
      x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x.lineTo(W * u + Math.cos(a) * W * r, H * v + Math.sin(a) * W * r * .9); } x.closePath(); x.fill(); x.stroke();
    }
    rr(x, W * .09, H * .7, W * .74, H * .1, 18); sh(x, '#8fd66a', LW2);
  }, { border: 12 });
}
export function cactus(hm) {
  return cut(hm * .7, hm, (x, W, H) => {
    // pot
    x.beginPath(); x.moveTo(W * .24, H * .78); x.lineTo(W * .76, H * .78); x.lineTo(W * .7, H * .99); x.lineTo(W * .3, H * .99); x.closePath(); sh(x, '#d9773e', LW);
    rr(x, W * .2, H * .74, W * .6, H * .07, 10); sh(x, '#e8915a', LW);
    // arms
    const arm = (d, y0, top) => { x.beginPath(); x.moveTo(W * .5, H * y0); x.lineTo(W * (.5 + d * .3), H * y0); x.lineTo(W * (.5 + d * .3), H * top); x.lineWidth = W * .17; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(); x.lineWidth = W * .17 - LW * 2; x.strokeStyle = GRN; x.stroke(); };
    arm(-1, .5, .3); arm(1, .4, .22);
    // trunk
    const trunk = () => { rr(x, W * .34, H * .08, W * .32, H * .7, W * .16); };
    crescent(x, trunk, GRN_S, 18, 0, GRN); trunk(); sh(x, null, LW);
    x.strokeStyle = GRN_S; x.lineWidth = 5;
    for (const u of [.43, .57]) { x.beginPath(); x.moveTo(W * u, H * .16); x.lineTo(W * u, H * .72); x.stroke(); }
    // little spikes
    x.strokeStyle = '#fff3c4'; x.lineWidth = 4; x.lineCap = 'round';
    const R = mulberry(17); for (let i = 0; i < 16; i++) { const px = W * (.37 + R() * .26), py = H * (.15 + R() * .55), a = R() * TAU; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9); x.stroke(); }
    // a pink flower on top
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; x.beginPath(); x.ellipse(W * .5 + Math.cos(a) * W * .07, H * .075 + Math.sin(a) * W * .07, W * .06, W * .04, a, 0, TAU); sh(x, '#ff7aa8', LW2); }
    x.beginPath(); x.arc(W * .5, H * .075, W * .035, 0, TAU); sh(x, '#ffd23f', LW2);
    face(x, W * .5, H * .3, W * .07);
  }, { border: 12 });
}

// ---------- Ep. 5: orange finds and the fox ----------
const ORG = '#f28a1e', ORG_S = '#c8620e', ORG_L = '#ffb35c', CREAM = '#fff3e0';
export function fox(hm, happy = false) {
  return cut(hm * .82, hm, (x, W, H) => {
    // tail curling round the right side, white tip
    x.beginPath(); x.moveTo(W * .66, H * .9); x.bezierCurveTo(W * 1.02, H * .92, W * 1.0, H * .5, W * .84, H * .44); x.bezierCurveTo(W * .9, H * .6, W * .84, H * .78, W * .62, H * .8); x.closePath(); sh(x, ORG, LW);
    x.beginPath(); x.ellipse(W * .86, H * .47, W * .07, H * .05, -.6, 0, TAU); sh(x, CREAM, LW2);
    // body
    const body = () => { x.beginPath(); x.moveTo(W * .26, H * .96); x.bezierCurveTo(W * .2, H * .62, W * .32, H * .5, W * .5, H * .5); x.bezierCurveTo(W * .68, H * .5, W * .8, H * .62, W * .74, H * .96); x.closePath(); };
    crescent(x, body, ORG_S, 18, 0, ORG); body(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .5, H * .72, W * .13, H * .17, 0, 0, TAU); x.fillStyle = CREAM; x.fill();
    // front paws
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.5 + d * .1), H * .95, W * .07, H * .035, 0, 0, TAU); sh(x, '#4a3226', LW2); }
    // ears
    for (const d of [-1, 1]) {
      x.beginPath(); x.moveTo(W * (.5 + d * .1), H * .14); x.lineTo(W * (.5 + d * .3), H * .01); x.lineTo(W * (.5 + d * .3), H * .22); x.closePath(); sh(x, ORG, LW);
      x.beginPath(); x.moveTo(W * (.5 + d * .17), H * .12); x.lineTo(W * (.5 + d * .28), H * .05); x.lineTo(W * (.5 + d * .28), H * .16); x.closePath(); x.fillStyle = '#4a3226'; x.fill();
    }
    // head: wide, with cream cheeks pointing down
    const head = () => { x.beginPath(); x.moveTo(W * .16, H * .26); x.quadraticCurveTo(W * .5, H * .02, W * .84, H * .26); x.quadraticCurveTo(W * .82, H * .42, W * .5, H * .54); x.quadraticCurveTo(W * .18, H * .42, W * .16, H * .26); x.closePath(); };
    crescent(x, head, ORG_S, 14, 10, ORG); head(); sh(x, null, LW);
    x.beginPath(); x.moveTo(W * .2, H * .3); x.quadraticCurveTo(W * .36, H * .34, W * .5, H * .3); x.quadraticCurveTo(W * .64, H * .34, W * .8, H * .3); x.quadraticCurveTo(W * .7, H * .44, W * .5, H * .53); x.quadraticCurveTo(W * .3, H * .44, W * .2, H * .3); x.closePath(); x.fillStyle = CREAM; x.fill();
    // nose
    x.beginPath(); x.ellipse(W * .5, H * .44, W * .045, H * .028, 0, 0, TAU); x.fillStyle = INK; x.fill();
    // eyes and mouth: sad (worried brows, down mouth) or happy (closed smiling eyes, open smile)
    x.lineCap = 'round'; x.strokeStyle = INK;
    if (happy) {
      for (const d of [-1, 1]) { x.beginPath(); x.arc(W * (.5 + d * .14), H * .3, W * .05, Math.PI * 1.1, Math.PI * 1.9); x.lineWidth = 8; x.stroke(); }
      x.beginPath(); x.moveTo(W * .42, H * .48); x.quadraticCurveTo(W * .5, H * .56, W * .58, H * .48); x.closePath(); x.fillStyle = '#c0394a'; x.fill(); x.lineWidth = 5; x.stroke();
      for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.5 + d * .22), H * .38, W * .045, H * .025, 0, 0, TAU); x.fillStyle = CHEEK; x.fill(); }
    } else {
      for (const d of [-1, 1]) {
        x.beginPath(); x.ellipse(W * (.5 + d * .14), H * .3, W * .035, H * .04, 0, 0, TAU); x.fillStyle = INK; x.fill();
        x.beginPath(); x.arc(W * (.5 + d * .14) + W * .01, H * .29, W * .012, 0, TAU); x.fillStyle = '#fff'; x.fill();
        x.beginPath(); x.moveTo(W * (.5 + d * .08), H * .22); x.lineTo(W * (.5 + d * .2), H * .245); x.lineWidth = 6; x.stroke();
      }
      x.beginPath(); x.arc(W * .5, H * .53, W * .05, Math.PI * 1.15, Math.PI * 1.85); x.lineWidth = 6; x.stroke();
    }
  }, { border: 12 });
}
export function carrot(hm) {
  return cut(hm * .5, hm, (x, W, H) => {
    // leafy top
    for (const [a, l] of [[-.5, .3], [0, .36], [.5, .3]]) { x.save(); x.translate(W * .5, H * .3); x.rotate(a); x.beginPath(); x.ellipse(0, -H * l / 2, W * .1, H * l / 2, 0, 0, TAU); sh(x, '#5cbf48', LW2); x.restore(); }
    const p = () => { x.beginPath(); x.moveTo(W * .18, H * .3); x.quadraticCurveTo(W * .5, H * .22, W * .82, H * .3); x.quadraticCurveTo(W * .7, H * .7, W * .52, H * .98); x.quadraticCurveTo(W * .48, H * .99, W * .46, H * .96); x.quadraticCurveTo(W * .3, H * .7, W * .18, H * .3); x.closePath(); };
    crescent(x, p, ORG_S, 16, 0, ORG); p(); sh(x, null, LW);
    x.strokeStyle = ORG_S; x.lineWidth = 5; x.lineCap = 'round';
    for (const [u, v, l] of [[.3, .45, .14], [.58, .55, .16], [.36, .68, .1], [.55, .78, .08]]) { x.beginPath(); x.moveTo(W * u, H * v); x.lineTo(W * (u + l), H * (v + .01)); x.stroke(); }
    x.beginPath(); x.ellipse(W * .34, H * .38, W * .05, H * .04, -.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill();
  }, { border: 12 });
}
export function pumpkin(wm) {
  return cut(wm, wm * .82, (x, W, H) => {
    // stem and a curly leaf
    rr(x, W * .46, H * .02, W * .08, H * .2, 8); sh(x, '#6b8a2a', LW2);
    x.beginPath(); x.ellipse(W * .64, H * .12, W * .11, H * .06, -.3, 0, TAU); sh(x, '#5cbf48', LW2);
    // ribs from the outside in
    for (const [u, w] of [[.2, .2], [.8, .2], [.34, .22], [.66, .22], [.5, .24]]) {
      const p = () => { x.beginPath(); x.ellipse(W * u, H * .58, W * w, H * .38, 0, 0, TAU); };
      crescent(x, p, ORG_S, w > .21 ? 10 : 14, 8, ORG); p(); sh(x, null, LW);
    }
    x.beginPath(); x.ellipse(W * .42, H * .4, W * .05, H * .07, -.3, 0, TAU); x.fillStyle = 'rgba(255,255,255,.4)'; x.fill();
  }, { border: 12 });
}
export function butterfly(hm) {
  return cut(hm * .8, hm, (x, W, H) => {
    // a thin wire stick holds it up off the page
    x.beginPath(); x.moveTo(W * .5, H); x.quadraticCurveTo(W * .46, H * .75, W * .5, H * .5); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#7a9a3a'; x.stroke();
    const cy = H * .32;
    for (const d of [-1, 1]) {
      // upper and lower wings
      x.beginPath(); x.moveTo(W * .5, cy); x.bezierCurveTo(W * (.5 + d * .2), cy - H * .34, W * (.5 + d * .55), cy - H * .3, W * (.5 + d * .46), cy + H * .02); x.closePath(); sh(x, ORG, LW);
      x.beginPath(); x.moveTo(W * .5, cy + H * .02); x.bezierCurveTo(W * (.5 + d * .44), cy + H * .04, W * (.5 + d * .42), cy + H * .3, W * (.5 + d * .1), cy + H * .2); x.closePath(); sh(x, ORG_L, LW);
      // dark veins and white dots on the edges
      x.strokeStyle = '#4a2a14'; x.lineWidth = 5; x.lineCap = 'round';
      x.beginPath(); x.moveTo(W * .5, cy); x.lineTo(W * (.5 + d * .36), cy - H * .17); x.moveTo(W * .5, cy); x.lineTo(W * (.5 + d * .4), cy - H * .02); x.moveTo(W * .5, cy + H * .03); x.lineTo(W * (.5 + d * .3), cy + H * .15); x.stroke();
      for (const [u, v] of [[.4, -.2], [.46, -.08], [.36, .17]]) { x.beginPath(); x.arc(W * (.5 + d * u), cy + H * v, W * .02, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
    }
    // body, head, antennae
    rr(x, W * .47, cy - H * .12, W * .06, H * .3, 12); sh(x, '#4a2a14', LW2);
    x.beginPath(); x.arc(W * .5, cy - H * .14, W * .05, 0, TAU); sh(x, '#4a2a14', LW2);
    x.lineWidth = 4; x.strokeStyle = INK;
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(W * .5, cy - H * .17); x.quadraticCurveTo(W * (.5 + d * .06), cy - H * .28, W * (.5 + d * .1), cy - H * .29); x.stroke(); x.beginPath(); x.arc(W * (.5 + d * .1), cy - H * .29, 6, 0, TAU); x.fillStyle = INK; x.fill(); }
  }, { border: 12 });
}

// ---------- Ep. 6: purple finds and the paper rainbow ----------
const PUR = '#9b5de5', PUR_S = '#6f3bb0', PUR_L = '#c39bf5';
// a cut-paper rainbow arch: bands from the outside in; card origin = centre of the arch's base
export function rainbowArch(rOut, bw, cols) {
  return cut(rOut * 2, rOut, (x, W, H) => {
    const cx = W / 2, cy = H, s = W / (rOut * 2);
    cols.forEach((c, i) => {
      const r0 = (rOut - i * bw) * s, r1 = (rOut - (i + 1) * bw) * s;
      x.beginPath(); x.arc(cx, cy, r0, Math.PI, 0); x.lineTo(cx + r1, cy); x.arc(cx, cy, r1, 0, Math.PI, true); x.closePath(); sh(x, c, LW2);
      x.beginPath(); x.arc(cx, cy, (r0 + r1) / 2 + (r0 - r1) * .18, Math.PI * 1.08, Math.PI * 1.3); x.lineWidth = (r0 - r1) * .18; x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineCap = 'round'; x.stroke();
    });
  }, { border: 10 });
}
export function grapes(hm) {
  return cut(hm * .75, hm, (x, W, H) => {
    x.beginPath(); x.moveTo(W * .5, H * .2); x.quadraticCurveTo(W * .52, H * .08, W * .6, H * .02); x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#7a5a2a'; x.stroke();
    x.beginPath(); x.ellipse(W * .72, H * .1, W * .16, H * .07, -.4, 0, TAU); sh(x, '#5cbf48', LW2);
    const r = W * .13, rows = [[.28, .5, .72], [.39, .61], [.28, .5, .72], [.39, .61], [.5]];
    rows.forEach((row, j) => row.forEach(u => {
      const cx = W * u, cy = H * (.28 + j * .15);
      x.beginPath(); x.arc(cx, cy, r, 0, TAU); sh(x, PUR, LW2);
      x.beginPath(); x.arc(cx + r * .15, cy + r * .2, r * .75, .3, 1.9); x.lineWidth = r * .25; x.strokeStyle = PUR_S; x.stroke();
      x.beginPath(); x.arc(cx - r * .35, cy - r * .35, r * .22, 0, TAU); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill();
    }));
  }, { border: 12 });
}
export function eggplant(hm) {
  return cut(hm * .62, hm, (x, W, H) => {
    x.save(); x.translate(W / 2, H / 2); x.rotate(.18); x.translate(-W / 2, -H / 2);
    const p = () => { x.beginPath(); x.moveTo(W * .5, H * .2); x.bezierCurveTo(W * .92, H * .22, W * .98, H * .95, W * .5, H * .98); x.bezierCurveTo(W * .02, H * .95, W * .2, H * .45, W * .38, H * .3); x.quadraticCurveTo(W * .42, H * .2, W * .5, H * .2); x.closePath(); };
    crescent(x, p, PUR_S, 22, 10, PUR); p(); sh(x, null, LW);
    x.beginPath(); x.ellipse(W * .4, H * .62, W * .07, H * .16, .2, 0, TAU); x.fillStyle = 'rgba(255,255,255,.45)'; x.fill();
    // green cap and stem
    x.beginPath(); x.moveTo(W * .26, H * .3); x.quadraticCurveTo(W * .36, H * .18, W * .5, H * .17); x.quadraticCurveTo(W * .66, H * .17, W * .74, H * .3); x.quadraticCurveTo(W * .6, H * .24, W * .56, H * .34); x.quadraticCurveTo(W * .5, H * .26, W * .44, H * .34); x.quadraticCurveTo(W * .38, H * .25, W * .26, H * .3); x.closePath(); sh(x, '#5cbf48', LW2);
    rr(x, W * .46, H * .02, W * .08, H * .17, 8); sh(x, '#4ea83d', LW2);
    x.restore();
  }, { border: 12 });
}
export function balloon(hm) {
  return cut(hm * .5, hm, (x, W, H) => {
    // curly string down to the page
    x.beginPath(); x.moveTo(W * .5, H * .56); for (let i = 1; i <= 20; i++) { const v = i / 20; x.lineTo(W * (.5 + Math.sin(v * 9) * .08), H * (.56 + v * .44)); } x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke();
    const p = () => { x.beginPath(); x.ellipse(W * .5, H * .29, W * .44, H * .27, 0, 0, TAU); };
    crescent(x, p, PUR_S, 26, 18, PUR); p(); sh(x, null, LW);
    x.beginPath(); x.moveTo(W * .44, H * .58); x.lineTo(W * .56, H * .58); x.lineTo(W * .5, H * .55); x.closePath(); sh(x, PUR_S, LW2);
    x.beginPath(); x.ellipse(W * .34, H * .18, W * .08, H * .06, -.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill();
    // a happy face
    x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 7;
    for (const d of [-1, 1]) { x.beginPath(); x.arc(W * (.5 + d * .13), H * .28, W * .05, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.beginPath(); x.arc(W * .5, H * .32, W * .1, .3, Math.PI - .3); x.stroke();
  }, { border: 12 });
}

// ---------- Ep. 7: pink finds and the kite ----------
const PNK = '#ff6fa8', PNK_S = '#e0457f', PNK_L = '#ffb3d0';
export function kite(hm) {   // a diamond kite with a smile, a bow-tail below it and its string
  return cut(hm * .7, hm, (x, W, H) => {
    // string down to the left
    x.beginPath(); x.moveTo(W * .5, H * .3); x.quadraticCurveTo(W * .2, H * .55, W * .06, H * .99); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
    // tail: a wavy line with three bows
    x.beginPath(); x.moveTo(W * .5, H * .56); for (let i = 1; i <= 24; i++) { const v = i / 24; x.lineTo(W * (.5 + Math.sin(v * 7) * .14 + v * .12), H * (.56 + v * .42)); } x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    for (const v of [.3, .62, .94]) {
      const bx = W * (.5 + Math.sin(v * 7) * .14 + v * .12), by = H * (.56 + v * .42), s = W * .085;
      for (const d of [-1, 1]) { x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + d * s, by - s * .55); x.lineTo(bx + d * s, by + s * .55); x.closePath(); sh(x, d < 0 ? PNK : PNK_L, LW2); }
      x.beginPath(); x.arc(bx, by, s * .25, 0, TAU); sh(x, PNK_S, LW2);
    }
    // the diamond: four triangles, two shades
    const T0 = [W * .5, H * .02], Lp = [W * .08, H * .24], R = [W * .92, H * .24], Bm = [W * .5, H * .57], C = [W * .5, H * .24];
    [[T0, Lp, PNK], [T0, R, PNK_L], [Bm, Lp, PNK_L], [Bm, R, PNK]].forEach(([a, b, c]) => { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...C); x.closePath(); sh(x, c, LW2); });
    x.beginPath(); x.moveTo(...T0); x.lineTo(...Lp); x.lineTo(...Bm); x.lineTo(...R); x.closePath(); sh(x, null, LW);
    x.beginPath(); x.moveTo(...T0); x.lineTo(...Bm); x.moveTo(...Lp); x.lineTo(...R); x.lineWidth = 6; x.strokeStyle = '#a0305e'; x.stroke();
    x.beginPath(); x.ellipse(W * .36, H * .14, W * .05, H * .025, -.7, 0, TAU); x.fillStyle = 'rgba(255,255,255,.55)'; x.fill();
    face(x, W * .5, H * .3, W * .07);
  }, { border: 12 });
}
export function pig(hm) {
  return cut(hm * 1.35, hm, (x, W, H) => {
    // curly tail
    x.beginPath(); x.moveTo(W * .86, H * .5); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU * 1.2, r = W * .05 * (1 - i / 30); x.lineTo(W * .9 + Math.cos(a) * r, H * .42 + Math.sin(a) * r); } x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = PNK; x.stroke();
    // legs
    for (const u of [.3, .42, .62, .74]) { rr(x, W * (u - .05), H * .7, W * .1, H * .28, 10); sh(x, PNK_S, LW2); rr(x, W * (u - .05), H * .9, W * .1, H * .08, 6); sh(x, '#8a4a5a', LW2); }
    // body
    const body = () => { x.beginPath(); x.ellipse(W * .56, H * .55, W * .34, H * .3, 0, 0, TAU); };
    crescent(x, body, PNK_S, 18, 14, PNK); body(); sh(x, null, LW);
    // head
    const head = () => { x.beginPath(); x.ellipse(W * .27, H * .4, W * .2, H * .27, 0, 0, TAU); };
    for (const d of [-1, 1]) { x.beginPath(); x.moveTo(W * (.27 + d * .06), H * .18); x.lineTo(W * (.27 + d * .16), H * .02); x.lineTo(W * (.27 + d * .17), H * .22); x.closePath(); sh(x, PNK_S, LW2); }
    crescent(x, head, PNK_S, 10, 10, PNK); head(); sh(x, null, LW);
    // snout
    x.beginPath(); x.ellipse(W * .24, H * .5, W * .09, H * .07, 0, 0, TAU); sh(x, PNK_L, LW2);
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.24 + d * .035), H * .5, W * .014, H * .025, 0, 0, TAU); x.fillStyle = INK; x.fill(); }
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.27 + d * .085), H * .33, W * .022, H * .04, 0, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(W * (.27 + d * .085) + W * .006, H * .32, W * .007, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
    for (const d of [-1, 1]) { x.beginPath(); x.ellipse(W * (.27 + d * .15), H * .46, W * .035, H * .03, 0, 0, TAU); x.fillStyle = 'rgba(230,60,110,.5)'; x.fill(); }
  }, { border: 12 });
}
export function iceCream(hm) {
  return cut(hm * .55, hm, (x, W, H) => {
    // cone
    x.beginPath(); x.moveTo(W * .2, H * .5); x.lineTo(W * .8, H * .5); x.lineTo(W * .5, H * .98); x.closePath(); sh(x, '#f0b860', LW);
    x.save(); x.beginPath(); x.moveTo(W * .2, H * .5); x.lineTo(W * .8, H * .5); x.lineTo(W * .5, H * .98); x.closePath(); x.clip();
    x.lineWidth = 5; x.strokeStyle = '#c98a3a'; for (let i = -4; i < 6; i++) { x.beginPath(); x.moveTo(W * (.1 + i * .14), H * .5); x.lineTo(W * (.6 + i * .14), H * 1); x.moveTo(W * (.9 - i * .14), H * .5); x.lineTo(W * (.4 - i * .14), H * 1); x.stroke(); }
    x.restore();
    // two pink scoops with a drippy rim
    for (const [cy, r] of [[.42, .34], [.2, .28]]) {
      const p = () => { x.beginPath(); x.arc(W * .5, H * cy, W * r, Math.PI * .95, Math.PI * 2.05); for (let i = 0; i <= 6; i++) { const u = i / 6; x.lineTo(W * (.5 + r - u * 2 * r), H * cy + (i % 2 ? H * .045 : 0)); } x.closePath(); };
      crescent(x, p, PNK_S, 10, 8, PNK); p(); sh(x, null, LW);
      x.beginPath(); x.ellipse(W * (.5 - r * .45), H * (cy - .06), W * .05, H * .025, -.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill();
    }
    // sprinkles and a cherry
    const R = mulberry(41); for (let i = 0; i < 9; i++) { x.save(); x.translate(W * (.3 + R() * .4), H * (.12 + R() * .32)); x.rotate(R() * 3); rr(x, -W * .035, -W * .01, W * .07, W * .02, 4); x.fillStyle = ['#fff', '#ffd23f', '#6cc3f0', '#7ed97a'][i % 4]; x.fill(); x.restore(); }
    x.beginPath(); x.moveTo(W * .5, H * .0); x.quadraticCurveTo(W * .56, H * .02, W * .58, H * .05); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.arc(W * .5, H * .07, W * .07, 0, TAU); sh(x, '#e8413a', LW2);
    face(x, W * .5, H * .42, W * .06);
  }, { border: 12 });
}
export function flamingo(hm) {
  return cut(hm * .62, hm, (x, W, H) => {
    // one leg down, one folded
    x.lineCap = 'round';
    x.beginPath(); x.moveTo(W * .52, H * .62); x.lineTo(W * .52, H * .97); x.lineWidth = 14; x.strokeStyle = INK; x.stroke(); x.lineWidth = 7; x.strokeStyle = PNK_S; x.stroke();
    x.beginPath(); x.moveTo(W * .48, H * .97); x.lineTo(W * .62, H * .97); x.lineWidth = 14; x.strokeStyle = INK; x.stroke(); x.lineWidth = 7; x.strokeStyle = PNK_S; x.stroke();
    x.beginPath(); x.moveTo(W * .58, H * .62); x.lineTo(W * .66, H * .76); x.lineTo(W * .54, H * .8); x.lineWidth = 14; x.strokeStyle = INK; x.stroke(); x.lineWidth = 7; x.strokeStyle = PNK_S; x.stroke();
    // body
    const body = () => { x.beginPath(); x.moveTo(W * .2, H * .5); x.bezierCurveTo(W * .24, H * .38, W * .7, H * .36, W * .92, H * .44); x.bezierCurveTo(W * .82, H * .5, W * .78, H * .66, W * .5, H * .66); x.bezierCurveTo(W * .3, H * .66, W * .18, H * .6, W * .2, H * .5); x.closePath(); };
    crescent(x, body, PNK_S, 12, 12, PNK); body(); sh(x, null, LW);
    x.beginPath(); x.moveTo(W * .42, H * .48); x.bezierCurveTo(W * .56, H * .44, W * .72, H * .46, W * .8, H * .5); x.bezierCurveTo(W * .66, H * .58, W * .5, H * .58, W * .42, H * .48); x.closePath(); sh(x, PNK_L, LW2);
    // S-shaped neck up to the head
    x.beginPath(); x.moveTo(W * .26, H * .46); x.bezierCurveTo(W * .02, H * .34, W * .5, H * .22, W * .32, H * .1); x.lineWidth = W * .13; x.strokeStyle = INK; x.stroke(); x.lineWidth = W * .13 - 10; x.strokeStyle = PNK; x.stroke();
    x.beginPath(); x.ellipse(W * .32, H * .09, W * .12, H * .07, 0, 0, TAU); sh(x, PNK, LW);
    // beak, bent down, black tip
    x.beginPath(); x.moveTo(W * .4, H * .06); x.quadraticCurveTo(W * .58, H * .06, W * .6, H * .15); x.lineTo(W * .42, H * .12); x.closePath(); sh(x, '#fff3dc', LW2);
    x.beginPath(); x.moveTo(W * .55, H * .1); x.quadraticCurveTo(W * .6, H * .11, W * .6, H * .15); x.lineTo(W * .53, H * .135); x.closePath(); x.fillStyle = INK; x.fill();
    x.beginPath(); x.arc(W * .3, H * .08, W * .025, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(W * .307, H * .074, W * .009, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.ellipse(W * .27, H * .115, W * .03, H * .015, 0, 0, TAU); x.fillStyle = 'rgba(230,60,110,.5)'; x.fill();
  }, { border: 12 });
}
