// engine/comic.js — hand-inked 2D comic storytelling overlays & flashback beats (stickman-ink-films).
// 100% deterministic from frame f, line-boiled at 12 fps, scaled to W/1080 so draft and full-res match identically.
// API on stage S:
//   S.thoughtBubble(actor, { text, icon, f0, f1, side, scale })
//   S.counter({ from, to, f0, f1, label, pos, style, prefix, suffix, decimals })
//   S.callout({ target, text, f0, f1, dir, color })
//   S.flashback(f0, f1, { sepia, vignette, grain, fade })
export const COMIC_ICONS = ['cake', 'money', 'phone', 'heart', 'skull', 'lightbulb', 'question', 'clock', 'food'];
export const COUNTER_STYLES = ['timer', 'countdown', 'score', 'money', 'badge'];

const INK = '#2a1d1a';
const PAPER = '#f7f0e2';
const SHADOW = 'rgba(42,29,26,0.22)';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / Math.max(1e-5, b - a), 0, 1); return t * t * (3 - 2 * t); };
import { springEase, cubicBezier } from './motion.js';
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// overlay line boil: classic = new offset every 2 frames; clean look (default) = 35 % of it, gliding smoothly every 10 frames (no flicker)
const boil = (seed, f, k = 1) => { const B = globalThis.STICKMAN_CARD_BOIL || { amp: 1, period: 2, step: true };
  const ox = b => hash(seed + b * 13.7) - 0.5, oy = b => hash(seed + 71 + b * 17.3) - 0.5;
  if (B.step) { const b = Math.floor(f / 2); return [ox(b) * 2 * k, oy(b) * 2 * k]; }
  const A = 2 * k * Math.min(1, B.amp / 0.22 * 0.35), t = f / (B.period || 10), b = Math.floor(t), u = t - b, w = u * u * (3 - 2 * u);
  return [(ox(b) + (ox(b + 1) - ox(b)) * w) * A, (oy(b) + (oy(b + 1) - oy(b)) * w) * A]; };

// Pop v2 (Dec 2026, Emil Kowalski's rules): an overlay never grows out of scale 0. It arrives from 86 % with a soft spring
// (one ~6 % overshoot) and fades in over the first frames; it leaves FASTER than it came (ease-out shrink to 92 % + fade).
// globalThis.COMIC_POP_V1 = true restores the old elastic pop from 0.
function popScaleV1(f, f0, f1, fin = 7, fout = 6) {
  if (f < f0 || f > f1) return 0;
  const tin = clamp((f - f0) / Math.max(1, fin), 0, 1);
  const tout = clamp((f1 - f) / Math.max(1, fout), 0, 1);
  const sIn = tin < 1 ? 1 - Math.pow(1 - tin, 3) * Math.cos(tin * Math.PI * 1.4) : 1;
  const sOut = sstep(0, 1, tout);
  return Math.min(sIn, sOut);
}
const POP_IN = springEase(0.6), POP_OUT = cubicBezier(0.23, 1, 0.32, 1);
function popScale(f, f0, f1, fin = 7, fout = 6) {
  if (globalThis.COMIC_POP_V1) return popScaleV1(f, f0, f1, fin, fout);
  if (f < f0 || f > f1) return 0;
  const tin = clamp((f - f0) / Math.max(1, fin + 2), 0, 1), tout = clamp((f1 - f) / Math.max(1, Math.round(fout * 0.7)), 0, 1);
  return (0.86 + 0.14 * POP_IN(tin)) * (0.92 + 0.08 * POP_OUT(tout));
}
function popAlpha(f, f0, f1, fin = 7, fout = 6) {
  if (globalThis.COMIC_POP_V1) return 1;
  if (f < f0 || f > f1) return 0;
  const tin = clamp((f - f0) / Math.max(1, fin * 0.5), 0, 1), tout = clamp((f1 - f) / Math.max(1, Math.round(fout * 0.7)), 0, 1);
  return POP_OUT(tin) * POP_OUT(tout);
}

function drawWobblyCircle(g, cx, cy, rx, ry, f, seed, sc) {
  const N = 24;
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const b = boil(seed + (i % N) * 3, f, 1.4 * sc);
    const x = cx + Math.cos(a) * rx + b[0];
    const y = cy + Math.sin(a) * ry + b[1];
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

function drawCloudPath(g, cx, cy, rx, ry, f, seed, sc) {
  const lobes = 12;
  g.beginPath();
  const pts = [];
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * Math.PI * 2;
    const a1 = ((i + 1) / lobes) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const b0 = boil(seed + i * 7, f, 2.0 * sc);
    const bm = boil(seed + i * 7 + 3, f, 2.5 * sc);
    const x0 = cx + Math.cos(a0) * rx * 0.9 + b0[0];
    const y0 = cy + Math.sin(a0) * ry * 0.88 + b0[1];
    const xm = cx + Math.cos(am) * rx * 1.16 + bm[0];
    const ym = cy + Math.sin(am) * ry * 1.18 + bm[1];
    pts.push({ x0, y0, xm, ym });
  }
  g.moveTo(pts[0].x0, pts[0].y0);
  for (let i = 0; i < lobes; i++) {
    const next = pts[(i + 1) % lobes];
    g.quadraticCurveTo(pts[i].xm, pts[i].ym, next.x0, next.y0);
  }
  g.closePath();
}

function drawWobblyRect(g, x, y, w, h, r, f, seed, sc) {
  const b = (i) => boil(seed + i * 5, f, 1.5 * sc);
  const p = [
    [x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r],
    [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]
  ].map((q, i) => { const d = b(i); return [q[0] + d[0], q[1] + d[1]]; });
  g.beginPath();
  g.moveTo(p[0][0], p[0][1]);
  g.lineTo(p[1][0], p[1][1]); g.quadraticCurveTo(x + w, y, p[2][0], p[2][1]);
  g.lineTo(p[3][0], p[3][1]); g.quadraticCurveTo(x + w, y + h, p[4][0], p[4][1]);
  g.lineTo(p[5][0], p[5][1]); g.quadraticCurveTo(x, y + h, p[6][0], p[6][1]);
  g.lineTo(p[7][0], p[7][1]); g.quadraticCurveTo(x, y, p[0][0], p[0][1]);
  g.closePath();
}

function drawComicIcon(g, icon, cx, cy, r, sc) {
  g.save();
  g.translate(cx, cy);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const lw = Math.max(2, 4.2 * sc);
  g.lineWidth = lw;
  g.strokeStyle = INK;
  if (icon === 'cake') {
    // plate + frosted cake slice + lit candle
    g.fillStyle = '#f2c97d'; g.beginPath(); g.roundRect(-r * 0.72, -r * 0.1, r * 1.44, r * 0.72, 6 * sc); g.fill(); g.stroke();
    g.fillStyle = '#e86f7c'; g.beginPath(); g.roundRect(-r * 0.76, -r * 0.24, r * 1.52, r * 0.34, 8 * sc); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(-r * 0.1, -r * 0.65, r * 0.2, r * 0.44); g.strokeRect(-r * 0.1, -r * 0.65, r * 0.2, r * 0.44);
    g.fillStyle = '#ffbe3b'; g.beginPath(); g.ellipse(0, -r * 0.82, r * 0.14, r * 0.22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  } else if (icon === 'money') {
    g.fillStyle = '#7bbf6a'; g.beginPath(); g.roundRect(-r * 0.85, -r * 0.48, r * 1.7, r * 0.96, 8 * sc); g.fill(); g.stroke();
    g.fillStyle = '#5a994b'; g.beginPath(); g.arc(0, 0, r * 0.32, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = PAPER; g.font = `900 ${Math.round(r * 0.72)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 2 * sc);
  } else if (icon === 'phone') {
    g.fillStyle = '#3b4252'; g.beginPath(); g.roundRect(-r * 0.48, -r * 0.82, r * 0.96, r * 1.64, 12 * sc); g.fill(); g.stroke();
    g.fillStyle = '#9fd3f5'; g.fillRect(-r * 0.36, -r * 0.6, r * 0.72, r * 1.15); g.strokeRect(-r * 0.36, -r * 0.6, r * 0.72, r * 1.15);
    g.fillStyle = PAPER; g.beginPath(); g.arc(0, r * 0.68, r * 0.08, 0, Math.PI * 2); g.fill();
  } else if (icon === 'heart') {
    g.fillStyle = '#e04848'; g.beginPath(); g.moveTo(0, r * 0.75);
    g.bezierCurveTo(-r * 1.05, r * 0.15, -r * 0.95, -r * 0.85, 0, -r * 0.25);
    g.bezierCurveTo(r * 0.95, -r * 0.85, r * 1.05, r * 0.15, 0, r * 0.75);
    g.closePath(); g.fill(); g.stroke();
  } else if (icon === 'skull') {
    g.fillStyle = '#f2ece0'; g.beginPath(); g.arc(0, -r * 0.12, r * 0.68, Math.PI, 0); g.lineTo(r * 0.42, r * 0.62); g.lineTo(-r * 0.42, r * 0.62); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(-r * 0.26, -r * 0.05, r * 0.17, 0, Math.PI * 2); g.arc(r * 0.26, -r * 0.05, r * 0.17, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-r * 0.18, r * 0.38); g.lineTo(-r * 0.18, r * 0.6); g.moveTo(0, r * 0.38); g.lineTo(0, r * 0.6); g.moveTo(r * 0.18, r * 0.38); g.lineTo(r * 0.18, r * 0.6); g.stroke();
  } else if (icon === 'lightbulb') {
    g.fillStyle = '#ffe055'; g.beginPath(); g.arc(0, -r * 0.16, r * 0.56, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#b4b8c2'; g.fillRect(-r * 0.25, r * 0.34, r * 0.5, r * 0.34); g.strokeRect(-r * 0.25, r * 0.34, r * 0.5, r * 0.34);
    g.strokeStyle = '#f0a520'; for (let i = 0; i < 5; i++) { const a = -Math.PI * 0.85 + i * Math.PI * 0.175; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.72, -r * 0.16 + Math.sin(a) * r * 0.72); g.lineTo(Math.cos(a) * r * 0.96, -r * 0.16 + Math.sin(a) * r * 0.96); g.stroke(); }
  } else if (icon === 'question') {
    g.fillStyle = '#d9483b'; g.font = `900 ${Math.round(r * 1.55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText('?', 0, 4 * sc); g.fillText('?', 0, 4 * sc);
  } else if (icon === 'clock') {
    g.fillStyle = '#fff9ec'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.45); g.moveTo(0, 0); g.lineTo(r * 0.34, r * 0.12); g.stroke();
  } else if (icon === 'food') {
    // steaming bowl / drumstick
    g.fillStyle = '#e08b44'; g.beginPath(); g.arc(0, r * 0.08, r * 0.72, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f2d388'; g.beginPath(); g.ellipse(0, r * 0.08, r * 0.72, r * 0.22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    for (const sx of [-0.28, 0, 0.28]) { g.beginPath(); g.moveTo(r * sx, -r * 0.22); g.quadraticCurveTo(r * (sx - 0.12), -r * 0.45, r * sx, -r * 0.68); g.stroke(); }
  }
  g.restore();
}

function wrapText(g, text, maxW) {
  const words = String(text).split(/\s+/);   // (was /s+/: split on the letter s)
  const lines = [];
  let cur = '';
  for (const w of words) {
    const nxt = cur ? cur + ' ' + w : w;
    if (g.measureText(nxt).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = nxt;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function createComic(S) {
  const bubbles = [];
  const counters = [];
  const callouts = [];
  const flashbacks = [];
  const phones = [];
  let canvas = null, ctx = null;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.width = S.W;
    canvas.height = S.H;
    ctx = canvas.getContext('2d');
    if (S.POST && S.POST.setOverlay) S.POST.setOverlay(canvas, drawFrame);
  }

  function resolveScreen(target, yOff = 1.38) {
    if (!target) return [S.W * 0.5, S.H * 0.45];
    if (typeof target.sx === 'number' && typeof target.sy === 'number') return [target.sx * S.W, target.sy * S.H];
    if (Array.isArray(target) && target.length >= 3) return S.project(target);
    // actor from S.loadActors()
    if (target.card) {
      const p = target.card.position;
      const h = (target.man && target.man.prop) ? (target.man.prop.LTH + target.man.prop.LSH + target.man.prop.LT + target.man.prop.HR * 2.1) : yOff;
      return S.project([p.x, Math.max(0.2, p.y - S.CARD_H * 0.5 + h), p.z]);
    }
    return [S.W * 0.5, S.H * 0.45];
  }

  // the actor's head on screen as a box {x,y,w,h} (centre), so labels and bubbles never cover a face
  function headBox(a) { if (!a || !a.card || !a.man || !a.man.prop) return null; const P = a.man.prop, p = a.card.position;
    const top = Math.max(0.2, p.y - S.CARD_H * 0.5 + P.LTH + P.LSH + P.LT + P.HR * 2.1), bot = top - P.HR * 2.3;
    const [x1, y1] = S.project([p.x, top, p.z]), [, y2] = S.project([p.x, bot, p.z]); const h = Math.abs(y2 - y1); return { x: x1, y: (y1 + y2) / 2, w: h * 1.15, h: h * 1.1, head: true }; }
  function thoughtBubble(actor, o = {}) {
    ensureCanvas();
    const item = { actor, text: o.text || '', icon: o.icon || null, f0: o.f0 ?? 0, f1: o.f1 ?? 99999, side: o.side || 'auto', scale: o.scale ?? 1, seed: bubbles.length * 37 + 11 };
    bubbles.push(item);
    return item;
  }

  const EASE_OUT_RISE = t => 1 - Math.pow(1 - t, 3);
  function counter(o = {}) {
    ensureCanvas();
    const item = {
      from: o.from ?? 10, to: o.to ?? 0, f0: o.f0 ?? 0, f1: o.f1 ?? 300,
      label: o.label || '', pos: o.pos || 'top-right', style: o.style || 'countdown',
      prefix: o.prefix ?? (o.style === 'money' ? '$' : ''), suffix: o.suffix ?? '', decimals: o.decimals ?? 0,
      rise: o.rise ?? null,   // frames to reach `to`, then hold (default: the whole f0..f1)
      seed: counters.length * 53 + 101
    };
    counters.push(item);
    return item;
  }

  function callout(o = {}) {
    ensureCanvas();
    const item = {
      target: o.target, text: o.text || '', f0: o.f0 ?? 0, f1: o.f1 ?? 99999,
      dir: o.dir || 'auto', color: o.color || PAPER, seed: callouts.length * 71 + 211
    };
    callouts.push(item);
    return item;
  }

  function phoneScreen(o = {}) {
    ensureCanvas();
    const msgs = (o.messages || []).map(m => typeof m === 'string' ? { text: m, me: false } : m);
    const item = {
      sender: o.sender || 'Повідомлення',
      messages: msgs,
      time: o.time || '18:42',
      f0: o.f0 ?? 0, f1: o.f1 ?? 99999,
      side: o.side || 'center',
      typing: o.typing || false,   // true, or [f0,f1]: the dots show only in that range
      textScale: o.textScale ?? 1,
      fit: !!o.fit,
      y: o.y ?? null,              // centre height as a share of the frame (with avoid:false = pinned there)                // shrink the screen's height to its messages // >1: bigger text in the same frame (Shorts-readable)
      battery: o.battery ?? 84,
      scale: o.scale ?? 1,
      avoid: o.avoid ?? true,
      seed: phones.length * 67 + 307
    };
    phones.push(item);
    return item;
  }

  function flashback(f0, f1, o = {}) {
    const item = { f0, f1, sepia: o.sepia ?? 0.85, vignette: o.vignette ?? 0.72, grain: o.grain ?? 0.55, fade: o.fade ?? 12 };
    flashbacks.push(item);
    return item;
  }

  function applyFlashback(f) {
    if (!S.POST || !S.POST.mat || !S.POST.mat.uniforms.fbSepia) return;
    let sep = 0, vig = 0, gr = 0;
    for (const fb of flashbacks) {
      if (f < fb.f0 - 1 || f > fb.f1 + 1) continue;
      const fd = Math.max(1, fb.fade);
      const w = Math.min(sstep(fb.f0, fb.f0 + fd, f), 1 - sstep(fb.f1 - fd, fb.f1, f));
      sep = Math.max(sep, fb.sepia * w);
      vig = Math.max(vig, fb.vignette * w);
      gr = Math.max(gr, fb.grain * w);
    }
    const U = S.POST.mat.uniforms;
    U.fbSepia.value = sep;
    U.fbVig.value = vig;
    U.fbGrain.value = gr;
  }

  function drawFrame(f) {
    applyFlashback(f);
    if (!ctx) return false;
    const activeB = bubbles.filter(b => f >= b.f0 && f <= b.f1);
    const activeC = counters.filter(c => f >= c.f0 && f <= c.f1);
    const activeA = callouts.filter(a => f >= a.f0 && f <= a.f1);
    const activeP = phones.filter(p => f >= p.f0 && f <= p.f1);
    ctx.clearRect(0, 0, S.W, S.H);
    if (!activeB.length && !activeC.length && !activeA.length && !activeP.length) return false;

    const sc = S.W / 1080;
    const g = ctx;

    // overlays never sit on each other: every placed box is registered here and later ones move out of the way
    const used = [];
    if (S.actorsForOverlay) for (const a of S.actorsForOverlay()) { const hb = headBox(a); if (hb) used.push(hb); }
    const overlap = (x, y, w, h) => used.some(u => Math.abs(u.x - x) < (u.w + w) / 2 + 10 * sc && Math.abs(u.y - y) < (u.h + h) / 2 + 10 * sc);
    // 4. Phone screen close-up overlay (clean Ukrainian chat, clear of 62-78% subtitle band)
    for (const ph of activeP) {
      const ps = popScale(f, ph.f0, ph.f1);
      if (ps <= 0.01) continue;
      g.save();
      g.globalAlpha *= popAlpha(f, ph.f0, ph.f1);
      let pw = Math.min(S.W * 0.68, 560 * sc * ph.scale);
      let phH = Math.min(S.H * 0.44, 680 * sc * ph.scale);
      if (ph.fit) {   // fit the screen's height to its messages (all of them, so the size never jumps while they arrive)
        const ts = ph.textScale || 1; g.save(); g.font = '700 ' + Math.round(22 * sc) + 'px "DejaVu Sans", sans-serif';
        const mbw = (pw / ts - 32 * sc) * 0.78; let need = (48 + 56 + 18 + 22 + 32 + 10) * sc;
        for (const m of ph.messages) { let n = 1, cur = ''; for (const wd of String(m.text || '').split(' ')) { const t = cur ? cur + ' ' + wd : wd; if (g.measureText(t).width > mbw - 28 * sc && cur) { n++; cur = wd; } else cur = t; } need += n * 28 * sc + 30 * sc; }
        if (ph.typing) need += 46 * sc; g.restore(); phH = Math.min(phH, need * ts); }
      let cx = S.W * 0.5;
      if (ph.side === 'left') cx = pw * 0.5 + 40 * sc;
      else if (ph.side === 'right') cx = S.W - pw * 0.5 - 40 * sc;
      let cy = Math.min(S.H * 0.34, S.H * 0.60 - phH * 0.5);
      if (ph.y != null) cy = ph.y * S.H;
      // keep the screen off the actors' heads: try the asked spot, then the other side, then higher, then smaller
      if (ph.avoid !== false && S.actorsForOverlay) {
        const heads = S.actorsForOverlay().map(a => { const [hx, hy] = resolveScreen(a, 1.38); return [hx, hy, 150 * sc]; });
        const hits = (x, y, w, h) => heads.reduce((n, [hx, hy, r]) => n + (Math.abs(hx - x) < w / 2 + r * 0.6 && Math.abs(hy - y) < h / 2 + r * 0.6 ? 1 : 0), 0);
        const L = pw * 0.5 + 40 * sc, Rr = S.W - pw * 0.5 - 40 * sc, top = 120 * sc + phH * 0.5;
        const tries = [[cx, cy, 1], [ph.side === 'left' ? Rr : L, cy, 1], [cx, top, 1], [ph.side === 'left' ? Rr : L, top, 1], [L, top, 0.75], [Rr, top, 0.75]];
        let best = null; for (const [x, y, k] of tries) { const n = hits(x, y, pw * k, phH * k); if (!best || n < best.n) best = { x, y, k, n }; if (n === 0) break; }
        cx = best.x; cy = best.y; ph._k = best.k;
      }
      used.push({ x: cx, y: cy, w: pw * (ph._k || 1) * ps, h: phH * (ph._k || 1) * ps });
      g.translate(cx, cy);
      g.scale(ps * (ph._k || 1), ps * (ph._k || 1));
      { const ts = ph.textScale || 1; if (ts !== 1) { g.scale(ts, ts); pw /= ts; phH /= ts; } }

      g.fillStyle = SHADOW;
      drawWobblyRect(g, -pw / 2 + 10 * sc, -phH / 2 + 12 * sc, pw, phH, 38 * sc, f, ph.seed, sc); g.fill();
      g.fillStyle = '#2d2624'; g.strokeStyle = INK; g.lineWidth = Math.max(3, 6 * sc);
      drawWobblyRect(g, -pw / 2, -phH / 2, pw, phH, 38 * sc, f, ph.seed, sc); g.fill(); g.stroke();

      const pad = 16 * sc, sw = pw - pad * 2, sh = phH - pad * 2;
      g.fillStyle = '#faf4e6'; g.strokeStyle = INK; g.lineWidth = Math.max(2, 3 * sc);
      drawWobblyRect(g, -sw / 2, -sh / 2, sw, sh, 24 * sc, f, ph.seed + 1, sc); g.fill(); g.stroke();

      g.fillStyle = '#2d2624';
      g.beginPath(); g.roundRect(-48 * sc, -sh / 2 + 6 * sc, 96 * sc, 14 * sc, 7 * sc); g.fill();
      g.fillStyle = INK; g.font = '800 ' + Math.round(20 * sc) + 'px "DejaVu Sans", sans-serif';
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(ph.time, -sw / 2 + 18 * sc, -sh / 2 + 28 * sc);
      const bx = sw / 2 - 58 * sc, by = -sh / 2 + 19 * sc;
      g.strokeStyle = INK; g.lineWidth = Math.max(1.5, 2.5 * sc);
      g.strokeRect(bx, by, 34 * sc, 16 * sc);
      g.fillStyle = '#4e9c5a'; g.fillRect(bx + 3 * sc, by + 3 * sc, 28 * sc * (ph.battery / 100), 10 * sc);
      g.fillStyle = INK; g.fillRect(bx + 35 * sc, by + 4 * sc, 4 * sc, 8 * sc);

      const hdrY = -sh / 2 + 48 * sc, hdrH = 56 * sc;
      g.fillStyle = '#efe4cc';
      g.fillRect(-sw / 2 + 2 * sc, hdrY, sw - 4 * sc, hdrH);
      g.strokeStyle = 'rgba(38,28,24,0.35)'; g.lineWidth = Math.max(1.5, 2 * sc);
      g.beginPath(); g.moveTo(-sw / 2 + 4 * sc, hdrY + hdrH); g.lineTo(sw / 2 - 4 * sc, hdrY + hdrH); g.stroke();
      g.fillStyle = '#d97b43'; g.strokeStyle = INK; g.lineWidth = Math.max(1.5, 2.5 * sc);
      g.beginPath(); g.arc(-sw / 2 + 38 * sc, hdrY + hdrH * 0.5, 18 * sc, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fffaf0'; g.font = '900 ' + Math.round(20 * sc) + 'px "DejaVu Sans", sans-serif'; g.textAlign = 'center';
      g.fillText((ph.sender || '?')[0].toUpperCase(), -sw / 2 + 38 * sc, hdrY + hdrH * 0.5 + 1 * sc);
      g.fillStyle = INK; g.font = '900 ' + Math.round(24 * sc) + 'px "DejaVu Sans", sans-serif'; g.textAlign = 'left';
      { let sn = String(ph.sender); const room = sw - 68 * sc - 18 * sc; let fsz = 24 * sc;
        while (fsz > 16 * sc && g.measureText(sn).width > room) { fsz -= 1 * sc; g.font = '900 ' + Math.round(fsz) + 'px "DejaVu Sans", sans-serif'; }
        while (sn.length > 3 && g.measureText(sn).width > room) sn = sn.slice(0, -2) + '…';   // shrink, then ellipsis: never cut by the screen edge
        g.fillText(sn, -sw / 2 + 68 * sc, hdrY + hdrH * 0.5 + 1 * sc); }

      let curY = hdrY + hdrH + 18 * sc;
      const msgFont = Math.round(22 * sc);
      g.font = '700 ' + msgFont + 'px "DejaVu Sans", sans-serif';
      const maxBW = sw * 0.78;
      for (let mi = 0; mi < ph.messages.length; mi++) {
        const m = ph.messages[mi];
        if (m.at != null && f < m.at) continue;
        const mPop = m.at != null ? POP_OUT(clamp((f - m.at + 1) / 6, 0, 1)) : 1;   // ease-out fade (was linear)
        const words = String(m.text || '').split(' ');
        const lines = []; let cur = '';
        for (const wd of words) {
          const test = cur ? cur + ' ' + wd : wd;
          if (g.measureText(test).width > maxBW - 28 * sc && cur) { lines.push(cur); cur = wd; } else cur = test;
        }
        if (cur) lines.push(cur);
        const lh = 28 * sc, bw = Math.min(maxBW, Math.max(...lines.map(l => g.measureText(l).width)) + 30 * sc);
        const bh = lines.length * lh + 18 * sc;
        if (curY + bh > sh / 2 - 22 * sc) break;
        const bx0 = m.me ? (sw / 2 - 16 * sc - bw) : (-sw / 2 + 16 * sc);
        g.save();
        g.globalAlpha *= mPop;
        g.fillStyle = m.me ? '#d7ecd4' : '#ffffff';
        g.strokeStyle = INK; g.lineWidth = Math.max(1.8, 3 * sc);
        drawWobblyRect(g, bx0, curY, bw, bh, 14 * sc, f, ph.seed + 10 + mi, sc); g.fill(); g.stroke();
        g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle';
        lines.forEach((ln, li) => g.fillText(ln, bx0 + 15 * sc, curY + 11 * sc + (li + 0.5) * lh));
        g.restore();
        curY += bh + 12 * sc;
      }

      const typOn = Array.isArray(ph.typing) ? (f >= ph.typing[0] && f < ph.typing[1]) : ph.typing;
      if (typOn && curY + 34 * sc < sh / 2 - 12 * sc) {
        const bx0 = -sw / 2 + 16 * sc, bw = 82 * sc, bh = 34 * sc;
        g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = Math.max(1.5, 2.5 * sc);
        drawWobblyRect(g, bx0, curY, bw, bh, 14 * sc, f, ph.seed + 99, sc); g.fill(); g.stroke();
        for (let d = 0; d < 3; d++) {
          const bounce = Math.sin(f * 0.35 - d * 0.9) * 4 * sc;
          g.fillStyle = INK; g.beginPath(); g.arc(bx0 + (22 + d * 19) * sc, curY + bh * 0.5 + bounce, 4.5 * sc, 0, Math.PI * 2); g.fill();
        }
      }
      g.restore();
    }

    // 3. On-screen timers & counters
    for (const c of activeC) {
      const ps = popScale(f, c.f0, c.f1, 6, 5);
      if (ps <= 0.01) continue;
      const u = c.rise ? EASE_OUT_RISE(clamp((f - c.f0) / Math.max(1, c.rise), 0, 1)) : clamp((f - c.f0) / Math.max(1, c.f1 - c.f0), 0, 1);
      const val = c.from + (c.to - c.from) * u;
      let txt = '';
      if (c.style === 'timer' || c.style === 'countdown') {
        const sec = Math.max(0, Math.ceil(val));
        const mm = Math.floor(sec / 60), ss = sec % 60;
        txt = mm > 0 ? `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `00:${String(ss).padStart(2, '0')}`;
      } else {
        const num = c.decimals > 0 ? val.toFixed(c.decimals) : String(Math.round(val));
        txt = `${c.prefix}${num}${c.suffix}`;
      }
      const urgent = c.style === 'countdown' && val <= 3.1 && c.from > c.to;
      const pulse = urgent ? 1 + 0.07 * Math.abs(Math.sin(f * 0.45)) : 1;

      g.save();
      g.globalAlpha *= popAlpha(f, c.f0, c.f1, 6, 5);
      g.font = `900 ${Math.round(48 * sc)}px "DejaVu Sans", sans-serif`;
      const tw = g.measureText(txt).width;
      const lblH = c.label ? 30 * sc : 0;
      g.font = `800 ${Math.round(22 * sc)}px "DejaVu Sans", sans-serif`; const lw = c.label ? g.measureText(c.label.toUpperCase()).width : 0;
      g.font = `900 ${Math.round(48 * sc)}px "DejaVu Sans", sans-serif`;
      const bw = Math.min(S.W - 96 * sc, Math.max(175 * sc, tw + 56 * sc, lw + 40 * sc)), bh = 78 * sc + lblH;   // the label fits inside the box
      const padX = 48 * sc, padY = 120 * sc; // safe area for Shorts/TikTok UI
      let cx = S.W - padX - bw * 0.5, cy = padY + bh * 0.5;
      if (c.pos === 'top-left') { cx = padX + bw * 0.5; cy = padY + bh * 0.5; }
      else if (c.pos === 'top-center') { cx = S.W * 0.5; cy = padY + bh * 0.5; }
      else if (c.pos === 'bottom-left') { cx = padX + bw * 0.5; cy = S.H - 220 * sc - bh * 0.5; }
      else if (c.pos === 'bottom-right') { cx = S.W - padX - bw * 0.5; cy = S.H - 220 * sc - bh * 0.5; }

      used.push({ x: cx, y: cy, w: bw, h: bh });
      g.translate(cx, cy);
      g.scale(ps * pulse, ps * pulse);
      g.fillStyle = SHADOW; drawWobblyRect(g, -bw / 2 + 6 * sc, -bh / 2 + 7 * sc, bw, bh, 18 * sc, f, c.seed, sc); g.fill();
      g.fillStyle = urgent ? '#ffd6cc' : PAPER;
      g.strokeStyle = urgent ? '#b82a20' : INK;
      g.lineWidth = Math.max(2.5, 5.5 * sc);
      drawWobblyRect(g, -bw / 2, -bh / 2, bw, bh, 18 * sc, f, c.seed, sc); g.fill(); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (c.label) {
        g.fillStyle = '#6b5648'; g.font = `800 ${Math.round(22 * sc)}px "DejaVu Sans", sans-serif`;
        let lt = c.label.toUpperCase(); while (lt.length > 3 && g.measureText(lt).width > bw - 28 * sc) lt = lt.slice(0, -2) + '…';
        g.fillText(lt, 0, -bh * 0.5 + 24 * sc);
      }
      g.fillStyle = urgent ? '#b82a20' : INK;
      g.font = `900 ${Math.round(48 * sc)}px "DejaVu Sans", sans-serif`;
      g.fillText(txt, 0, lblH * 0.42 + 2 * sc);
      g.restore();
    }

    // 1. Thought bubbles
    for (const b of activeB) {
      const ps = popScale(f, b.f0, b.f1);
      if (ps <= 0.01) continue;
      const [hx, hy] = resolveScreen(b.actor, 1.38);
      const side = b.side === 'left' ? -1 : b.side === 'right' ? 1 : (hx > S.W * 0.55 ? -1 : 1);
      const bob = Math.sin(f * 0.14 + b.seed) * 6 * sc;
      const hasIcon = !!b.icon, hasText = !!b.text;
      const rx = (hasText && hasIcon ? 175 : hasText ? 165 : 115) * sc * b.scale;
      const ry = (hasText && hasIcon ? 125 : hasText ? 98 : 95) * sc * b.scale;
      let cx = clamp(hx + side * (rx * 0.72 + 40 * sc), rx + 36 * sc, S.W - rx - 36 * sc);
      let cy = clamp(hy - ry * 1.28 - 55 * sc + bob, ry + 70 * sc, S.H * 0.55);
      if (overlap(cx, cy, rx * 2, ry * 2)) { const ox = clamp(hx - side * (rx * 0.72 + 40 * sc), rx + 36 * sc, S.W - rx - 36 * sc);
        const cands = [[ox, cy]]; for (let yy = ry + 70 * sc; yy < S.H * 0.55; yy += 40 * sc) cands.push([cx, yy], [ox, yy]);
        const ok = cands.find(([x, y]) => !overlap(x, y, rx * 2, ry * 2)); if (ok) { cx = ok[0]; cy = ok[1]; } }
      used.push({ x: cx, y: cy, w: rx * 2, h: ry * 2 });

      g.save();
      g.globalAlpha *= popAlpha(f, b.f0, b.f1);
      // trailing small bubbles from head to cloud
      for (let i = 0; i < 3; i++) {
        const u = 0.22 + i * 0.26;
        const bx = hx + (cx - hx) * u + side * (1 - u) * 18 * sc;
        const by = hy - 20 * sc + (cy + ry * 0.65 - (hy - 20 * sc)) * u;
        const br = (10 + i * 7.5) * sc * b.scale * ps;
        g.fillStyle = SHADOW; drawWobblyCircle(g, bx + 4 * sc, by + 5 * sc, br, br * 0.9, f, b.seed + i * 11, sc); g.fill();
        g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = Math.max(2, 4.5 * sc);
        drawWobblyCircle(g, bx, by, br, br * 0.9, f, b.seed + i * 11, sc); g.fill(); g.stroke();
      }
      // main cloud
      g.translate(cx, cy);
      g.scale(ps, ps);
      g.fillStyle = SHADOW; drawCloudPath(g, 7 * sc, 9 * sc, rx, ry, f, b.seed, sc); g.fill();
      g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = Math.max(2.5, 5.5 * sc);
      drawCloudPath(g, 0, 0, rx, ry, f, b.seed, sc); g.fill(); g.stroke();

      if (hasIcon && hasText) {
        drawComicIcon(g, b.icon, 0, -ry * 0.28, 44 * sc * b.scale, sc);
        g.fillStyle = INK; g.font = `800 ${Math.round(32 * sc * b.scale)}px "DejaVu Sans", sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = wrapText(g, b.text, rx * 1.55);
        lines.slice(0, 2).forEach((ln, idx) => g.fillText(ln, 0, ry * 0.34 + idx * 36 * sc * b.scale));
      } else if (hasIcon) {
        drawComicIcon(g, b.icon, 0, 0, 56 * sc * b.scale, sc);
      } else if (hasText) {
        g.fillStyle = INK; g.font = `800 ${Math.round(36 * sc * b.scale)}px "DejaVu Sans", sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = wrapText(g, b.text, rx * 1.55);
        const lh = 42 * sc * b.scale;
        const y0 = -((lines.length - 1) * lh) * 0.5;
        lines.forEach((ln, idx) => g.fillText(ln, 0, y0 + idx * lh));
      }
      g.restore();
    }

    // 2. Callout arrows & comic labels
    for (const a of activeA) {
      const ps = popScale(f, a.f0, a.f1, 8, 6);
      if (ps <= 0.01) continue;
      let [tx, ty] = resolveScreen(a.target, 0.9);
      let dx = -170 * sc, dy = -165 * sc;
      if (a.dir === 'tr') { dx = 170 * sc; dy = -165 * sc; }
      else if (a.dir === 'bl') { dx = -170 * sc; dy = 155 * sc; }
      else if (a.dir === 'br') { dx = 170 * sc; dy = 155 * sc; }
      else if (a.dir === 'top') { dx = 0; dy = -200 * sc; }
      else if (a.dir === 'bottom') { dx = 0; dy = 190 * sc; }
      else if (a.dir === 'auto') {
        dx = tx > S.W * 0.52 ? -185 * sc : 185 * sc;
        dy = ty > S.H * 0.35 ? -170 * sc : 160 * sc;
      }
      // measure the label first and keep ALL of it inside the frame (the old fixed 145 px margin cut long labels)
      let fs = 34 * sc; g.font = `800 ${Math.round(fs)}px "DejaVu Sans", sans-serif`;
      const maxW = S.W - 2 * 40 * sc - 44 * sc; let tw0 = g.measureText(a.text).width; if (tw0 > maxW) { fs *= maxW / tw0; tw0 = maxW; }
      const bw0 = Math.max(120 * sc, tw0 + 44 * sc), mX = 40 * sc + bw0 / 2 + 8 * sc;
      let lx = clamp(tx + dx, mX, S.W - mX);
      let ly = clamp(ty + dy, 95 * sc, S.H - 120 * sc);
      { const bh0 = Math.max(48 * sc, fs + 30 * sc); if (overlap(lx, ly, bw0, bh0)) {
          const cands = [[clamp(tx - dx, mX, S.W - mX), ly], [lx, clamp(ty - dy, 95 * sc, S.H - 120 * sc)], [clamp(tx - dx, mX, S.W - mX), clamp(ty - dy, 95 * sc, S.H - 120 * sc)]];
          for (let yy = 95 * sc; yy < S.H * 0.6; yy += 40 * sc) cands.push([lx, yy], [clamp(tx - dx, mX, S.W - mX), yy]);
          const ok = cands.find(([x, y]) => !overlap(x, y, bw0, bh0)); if (ok) { lx = ok[0]; ly = ok[1]; } }
        used.push({ x: lx, y: ly, w: bw0, h: bh0 }); }
      // label ended up BELOW the head: point at the chest instead, so the arrow never runs across the face
      if (ly > ty && a.target && a.target.card && a.target.man && a.target.man.prop) { const P = a.target.man.prop, p = a.target.card.position;
        const chest = S.project([p.x, Math.max(0.2, p.y - S.CARD_H * 0.5 + P.LTH + P.LSH + P.LT * 0.55), p.z]); tx = chest[0] + (lx < chest[0] ? -1 : 1) * 30 * sc; ty = chest[1]; }
      const cpx = (lx + tx) * 0.5 + (dy < 0 ? (dx > 0 ? 40 : -40) : 30) * sc;
      const cpy = (ly + ty) * 0.5 - 35 * sc;

      // label box
      g.save();
      g.globalAlpha *= popAlpha(f, a.f0, a.f1, 8, 6);
      g.font = `800 ${Math.round(fs)}px "DejaVu Sans", sans-serif`;
      const tw = tw0;
      const bw = bw0, bh = Math.max(48 * sc, fs + 30 * sc);
      g.translate(lx, ly);
      g.scale(ps, ps);
      g.rotate((dx < 0 ? -0.04 : 0.04));
      g.fillStyle = SHADOW; drawWobblyRect(g, -bw / 2 + 5 * sc, -bh / 2 + 6 * sc, bw, bh, 14 * sc, f, a.seed, sc); g.fill();
      g.fillStyle = a.color; g.strokeStyle = INK; g.lineWidth = Math.max(2.5, 5 * sc);
      drawWobblyRect(g, -bw / 2, -bh / 2, bw, bh, 14 * sc, f, a.seed, sc); g.fill(); g.stroke();
      g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(a.text, 0, 2 * sc);
      g.restore();

      // curved hand-inked arrow from label edge toward target
      const prog = clamp((f - a.f0) / 8, 0, 1);
      const ang0 = Math.atan2(ty - ly, tx - lx);
      const sx = lx + Math.cos(ang0) * 52 * sc, sy = ly + Math.sin(ang0) * 34 * sc;
      const ex = tx - Math.cos(ang0) * 36 * sc, ey = ty - Math.sin(ang0) * 36 * sc;
      const qpt = (u) => [
        (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * cpx + u * u * ex,
        (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * cpy + u * u * ey
      ];
      g.save();
      g.lineCap = 'round'; g.lineJoin = 'round';
      // paper halo behind arrow for readability on any background
      for (const [col, lw] of [[PAPER, 11 * sc], [INK, 5.5 * sc]]) {
        g.strokeStyle = col; g.lineWidth = Math.max(2, lw);
        g.beginPath();
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * prog;
          const [px, py] = qpt(u);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
      }
      if (prog > 0.7) {
        const [hx2, hy2] = qpt(prog), [hx1, hy1] = qpt(Math.max(0, prog - 0.08));
        const ha = Math.atan2(hy2 - hy1, hx2 - hx1);
        const al = 24 * sc;
        for (const [col, lw] of [[PAPER, 11 * sc], [INK, 5.5 * sc]]) {
          g.strokeStyle = col; g.lineWidth = Math.max(2, lw);
          g.beginPath();
          g.moveTo(hx2 - Math.cos(ha - 0.52) * al, hy2 - Math.sin(ha - 0.52) * al);
          g.lineTo(hx2, hy2);
          g.lineTo(hx2 - Math.cos(ha + 0.52) * al, hy2 - Math.sin(ha + 0.52) * al);
          g.stroke();
        }
      }
      g.restore();
    }

    return true;
  }

  return {
    thoughtBubble, counter, callout, flashback, phoneScreen, applyFlashback, drawFrame,
    clear() { bubbles.length = 0; counters.length = 0; callouts.length = 0; flashbacks.length = 0; phones.length = 0; },
    info() { return { bubbles: bubbles.length, counters: counters.length, callouts: callouts.length, flashbacks: flashbacks.length, phones: phones.length }; }
  };
}
