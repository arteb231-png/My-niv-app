// Допоміжне: детермінований рандом, canvas-текстури, контурні фігури.
import * as THREE from 'three';

export const OUT = '#2a1d17'; // контур книги §2.2

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = canvas(w, h);
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

export function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, k);
  return '#' + c.getHexString();
}

// --- Фігури з контуром (контур під заливкою, виступає назовні) ---
export function outlined(ctx, path, fill, lw, opts = {}) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); path(ctx);
  ctx.lineWidth = lw * 2; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.fillStyle = fill; ctx.fill();
  if (opts.cel) {
    // cel-тінь: один крок тіні з м'яким краєм з боку, протилежного ключу
    ctx.clip();
    const { color, x0, x1 } = opts.cel;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, color); g.addColorStop(0.7, color); g.addColorStop(1, color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-10, -10, (x1 + 10), 20);
  }
  if (opts.after) { ctx.save(); ctx.clip(); opts.after(ctx); ctx.restore(); }
  ctx.restore();
}

export function inner(ctx, pts, lw, color = OUT) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = color; ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

// Суперeліпс: заокруглений квадрат (голова, предмети)
export function superPath(ctx, cx, cy, a, b, nTop = 2.6, nBot = 2.2, steps = 72) {
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const s = Math.sin(t), c = Math.cos(t);
    const n = s >= 0 ? nTop : nBot;
    const x = cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const y = cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

export function capsule(ctx, x, y0, y1, w0, w1 = w0) {
  // вертикальна капсула від y0 (верх) до y1 (низ), ширина w0→w1
  const r0 = w0 / 2, r1 = w1 / 2;
  ctx.moveTo(x - r0, y0);
  ctx.lineTo(x - r1, y1);
  ctx.arc(x, y1, r1, Math.PI, 0, y1 > y0);
  ctx.lineTo(x + r0, y0);
  ctx.arc(x, y0, r0, 0, Math.PI, y1 > y0);
  ctx.closePath();
}

// Текстура «в метрах»: draw малює в метрах, y угору.
export function meterCanvas(w, h, ox, oy, ppm, draw) {
  const c = canvas(Math.ceil(w * ppm), Math.ceil(h * ppm));
  const ctx = c.getContext('2d');
  ctx.translate(-ox * ppm, (oy + h) * ppm);
  ctx.scale(ppm, -ppm);
  draw(ctx);
  return c;
}

export function easeInOut(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }
export function easeSine(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }
export function easeOutBack(x, s = 1.7) { if (x <= 0) return 0; if (x >= 1) return 1; const y = x - 1; return 1 + y * y * ((s + 1) * y + s); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

// Доріжка ключів: [[t, value], ...] з плавним переходом (sine) між ключами.
export function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1, ease] = keys[i];
        const u = (t - t0) / (t1 - t0);
        const e = ease === 'lin' ? u : ease === 'back' ? easeOutBack(u) : easeSine(u);
        if (Array.isArray(v0)) return v0.map((v, j) => lerp(v, v1[j], e));
        return lerp(v0, v1, e);
      }
    }
    return keys[keys.length - 1][1];
  };
}

// Рух із підготовкою й перельотом (§2.6): з a в b за dur, старт t0
export function antic(a, b, t0, dur, ant = 0.12, over = 0.08) {
  const d = b - a;
  return [
    [t0, a],
    [t0 + dur * 0.22, a - d * ant],
    [t0 + dur * 0.7, b + d * over],
    [t0 + dur, b],
  ];
}
