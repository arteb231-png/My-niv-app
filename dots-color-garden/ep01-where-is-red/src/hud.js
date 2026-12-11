// 2D overlay: narration subtitles, the hanging title sign, the "RED!" action word, the next-episode card
import { voCues, T } from './story.js';
import { clamp, seg, back, ss, eo, TAU, mulberry } from './lib.js';

const INK = '#3a2a24';

export function drawSubs(x, t, dur) {
  for (const { t0, t1, en } of voCues(dur)) {
    const a = Math.min(seg(t, t0 - .15, t0 + .15), 1 - seg(t, t1 + .25, t1 + .55));
    if (a <= 0) continue;
    x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
    x.font = '600 46px Fredoka'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 16;
    x.lineWidth = 9; x.strokeStyle = 'rgba(40,24,16,.85)'; x.strokeText(en, 960, 1010);
    x.shadowBlur = 0; x.fillStyle = '#fffaf0'; x.fillText(en, 960, 1010);
    x.restore();
  }
}
// every text on screen at t, for readcheck
export function texts(t, dur) {
  const out = [];
  for (const { id, t0, t1, en } of voCues(dur)) if (t >= t0 && t <= t1 + .4) out.push({ id, text: en, x0: 300, y0: 960, x1: 1620, y1: 1030 });
  if (t >= T.title[0] && t <= T.title[1]) out.push({ id: 'title', text: "Dot's Color Garden Where Is Red?", x0: 560, y0: 20, x1: 1360, y1: 330 });
  if (t >= T.end[0] - 2.6) out.push({ id: 'next', text: 'Next time: Where Is Blue?', x0: 560, y0: 60, x1: 1360, y1: 220, pass: true });
  return out;
}

// Title: a cardboard sign that drops on two strings and swings
export function drawTitle(x, t) {
  const [t0, t1] = T.title; if (t < t0 || t > t1 + .7) return;
  const kin = seg(t, t0, t0 + .8), kout = seg(t, t1, t1 + .6);
  const drop = (1 - back(kin, 1.4)) * -380 - ss(kout) * 480, sw = Math.sin((t - t0) * 3.0) * .035 * (1 - kin * .6) * (1 - kout);
  x.save(); x.translate(960, 150 + drop); x.rotate(sw);
  x.strokeStyle = '#6b5a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(-330, -40); x.lineTo(-330, -420); x.moveTo(330, -40); x.lineTo(330, -420); x.stroke();
  const w = 820;
  x.fillStyle = 'rgba(40,25,15,.25)'; x.beginPath(); x.roundRect(-w / 2 + 10, -26, w, 200, 22); x.fill();
  x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-w / 2 - 10, -52, w + 20, 226, 28); x.fill();
  x.fillStyle = '#f4e6c8'; x.beginPath(); x.roundRect(-w / 2, -40, w, 202, 22); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  // ribbon
  x.fillStyle = '#d8423a'; x.beginPath(); x.moveTo(-160, -72); x.lineTo(160, -72); x.lineTo(140, -34); x.lineTo(160, 4); x.lineTo(-160, 4); x.lineTo(-140, -34); x.closePath(); x.fill(); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.font = '38px "Lilita One"'; x.fillStyle = '#fff4d6'; x.fillText('Episode 1', 0, -32);
  // "Dot's Color Garden": every letter of "Color" in its own colour
  x.font = '86px "Lilita One"';
  const parts = [["Dot's ", '#ffcf3f'], ['C', '#ff6b6b'], ['o', '#ffb347'], ['l', '#ffd23f'], ['o', '#6fcf6a'], ['r', '#5ab6f0'], [' Garden', '#ffcf3f']];
  const tw = parts.reduce((s, [p]) => s + x.measureText(p).width, 0); let px = -tw / 2;
  x.textAlign = 'left';
  for (const [p, c] of parts) { x.lineWidth = 13; x.strokeStyle = INK; x.strokeText(p, px, 58); x.fillStyle = c; x.fillText(p, px, 58); px += x.measureText(p).width; }
  x.textAlign = 'center'; x.font = 'italic 46px "IM Fell English"'; x.fillStyle = '#6b4a36'; x.fillText('Where Is Red?', 0, 128);
  x.restore();
}

// Action word: italic display, gradient, double stroke, rays
export function drawAction(x, t, list) {
  for (const { t0, text, p, col } of list) {
    if (t < t0 || t > t0 + 1.4 || !p) continue;
    const k = back(seg(t, t0, t0 + .2), 2.5), fo = 1 - seg(t, t0 + 1.0, t0 + 1.4);
    x.save(); x.translate(p[0], p[1] - 40 - seg(t, t0, t0 + 1.4) * 50); x.rotate(-.1); x.scale(k, k); x.globalAlpha = fo;
    const R = mulberry(Math.round(t0 * 10));
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + R() * .3, r0 = 100, r1 = 160 + R() * 60 * eo(seg(t, t0, t0 + .4)); x.strokeStyle = i % 2 ? '#ffe35a' : '#ffffff'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * .6); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * .6); x.stroke(); }
    x.font = 'italic 130px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 30; x.strokeStyle = '#fffaf0'; x.strokeText(text, 0, 0);
    x.lineWidth = 12; x.strokeStyle = INK; x.strokeText(text, 0, 0);
    const g = x.createLinearGradient(0, -55, 0, 55); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]); x.fillStyle = g; x.fillText(text, 0, 0);
    x.restore();
  }
}

// Next-episode card at the very end: a small blue banner
export function drawNext(x, t) {
  const t0 = T.end[0] - 2.4; if (t < t0) return;
  const k = back(seg(t, t0, t0 + .5), 1.8), fo = 1 - seg(t, T.end[1] - .6, T.end[1]);
  x.save(); x.globalAlpha = clamp(fo); x.translate(960, 130); x.scale(k, k);
  x.fillStyle = 'rgba(40,25,15,.25)'; x.beginPath(); x.roundRect(-330 + 8, -62 + 10, 660, 124, 24); x.fill();
  x.fillStyle = '#dff1ff'; x.beginPath(); x.roundRect(-330, -62, 660, 124, 24); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.font = '34px Fredoka'; x.fillStyle = '#3a5a7a'; x.fillText('Next time', 0, -28);
  x.font = '60px "Lilita One"'; x.lineWidth = 10; x.strokeStyle = INK; x.strokeText('Where Is Blue?', 0, 22); x.fillStyle = '#3f9be8'; x.fillText('Where Is Blue?', 0, 22);
  x.restore();
}
