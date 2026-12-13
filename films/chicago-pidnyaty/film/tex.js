// Процедурні текстури (canvas) і написи. Масштаб фактури — у світових одиницях (книга §4.3).
import * as THREE from 'three';

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const FONT = '"Montserrat", sans-serif';

function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8;
  t.userData.canvas = c;
  return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

export function planks(base = '#8a5a32', n = 8, vertical = false, rep = [1, 1]) {
  return tex(512, 512, (g, w, h) => {
    const bw = (vertical ? w : h) / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(base, 0.82 + rnd() * 0.3);
      if (vertical) g.fillRect(i * bw, 0, bw, h); else g.fillRect(0, i * bw, w, bw);
      g.strokeStyle = 'rgba(40,20,10,0.25)'; g.lineWidth = 1.5;
      for (let k = 0; k < 7; k++) { // волокна
        g.beginPath();
        const o = rnd() * bw;
        if (vertical) { g.moveTo(i * bw + o, 0); g.bezierCurveTo(i * bw + o + 4, h * 0.3, i * bw + o - 4, h * 0.6, i * bw + o, h); }
        else { g.moveTo(0, i * bw + o); g.bezierCurveTo(w * 0.3, i * bw + o + 4, w * 0.6, i * bw + o - 4, w, i * bw + o); }
        g.stroke();
      }
      g.fillStyle = 'rgba(30,15,8,0.7)';
      if (vertical) g.fillRect(i * bw, 0, 3, h); else g.fillRect(0, i * bw, w, 3);
      if (!vertical) for (let k = 0; k < 2; k++) { const x = rnd() * w; g.fillRect(x, i * bw, 3, bw); g.beginPath(); g.arc(x + 10, i * bw + bw / 2, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x - 10, i * bw + bw / 2, 2.5, 0, 7); g.fill(); }
    }
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(30,15,5,${0.05 + rnd() * 0.08})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 6 + rnd() * 20, rnd() * 3, 0, 7); g.fill(); }
  }, rep);
}

export function bricks(base = '#9a4a32', rep = [1, 1], soot = 0.15) {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = '#6a5a4c'; g.fillRect(0, 0, w, h);
    const bh = 32, bw = 64;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      g.fillStyle = shade(base, 0.75 + rnd() * 0.4);
      g.fillRect(c * bw + (r % 2) * bw / 2 + 2, r * bh + 2, bw - 4, bh - 4);
    }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(20,12,8,${soot})`); gr.addColorStop(1, 'rgba(20,12,8,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(20,15,10,${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 10, 40 + rnd() * 120); } // патьоки
  }, rep);
}

export function cobbles(base = '#6a6660', rep = [1, 1]) {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = '#3a3632'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 17; c++) {
      g.fillStyle = shade(base, 0.7 + rnd() * 0.5);
      g.beginPath(); g.ellipse(c * 32 + (r % 2) * 16, r * 32 + 16, 13 + rnd() * 2, 12 + rnd() * 2, rnd(), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(c * 32 + (r % 2) * 16 - 3, r * 32 + 12, 6, 4, 0, 0, 7); g.fill();
    }
  }, rep);
}

export function plaster(base = '#c8b48e', rep = [1, 1]) {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,250,240' : '60,40,25'},${rnd() * 0.06})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 18, 0, 7); g.fill(); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(70,50,30,0.12)'; g.fillRect(rnd() * w, rnd() * h * 0.5, 8 + rnd() * 14, 60 + rnd() * 200); }
    g.fillStyle = 'rgba(60,40,25,0.25)'; g.fillRect(0, h - 40, w, 40); // цоколь брудніший
  }, rep);
}

export function panel(base = '#6a3a1e', rep = [1, 1]) { // дерев'яні панелі зали
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = 20 + i * 246, y = 20 + j * 246;
      g.fillStyle = shade(base, 1.18); g.fillRect(x, y, 226, 226);
      g.strokeStyle = shade(base, 0.6); g.lineWidth = 6; g.strokeRect(x, y, 226, 226);
      g.strokeStyle = shade(base, 1.45); g.lineWidth = 2; g.strokeRect(x + 12, y + 12, 202, 202);
    }
  }, rep);
}

export function windowsFacade(cols, rows, base, rep = [1, 1], lit = 0.6) {
  return tex(512, 512, (g, w, h) => {
    g.drawImage(plaster(base).userData.canvas, 0, 0);
    const cw = w / cols, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw + cw * 0.25, y = r * rh + rh * 0.2, ww = cw * 0.5, hh = rh * 0.55;
      g.fillStyle = '#3a2a1e'; g.fillRect(x - 6, y - 6, ww + 12, hh + 12);
      const on = rnd() < lit;
      g.fillStyle = on ? '#ffcf7a' : '#2a3448'; g.fillRect(x, y, ww, hh);
      if (on) { g.fillStyle = 'rgba(255,240,200,0.5)'; g.fillRect(x + 4, y + 4, ww - 8, hh * 0.3); }
      g.fillStyle = '#3a2a1e'; g.fillRect(x + ww / 2 - 3, y, 6, hh); g.fillRect(x, y + hh / 2 - 3, ww, 6);
      g.fillStyle = shade(base, 0.7); g.fillRect(x - 10, y + hh + 6, ww + 20, 8); // підвіконня
      if (rnd() < 0.5) { g.fillStyle = shade('#5a6a3a', 0.8 + rnd() * 0.4); g.fillRect(x - 6 - cw * 0.12, y - 6, cw * 0.12, hh + 12); g.fillRect(x + ww + 6, y - 6, cw * 0.12, hh + 12); } // віконниці
    }
  }, rep);
}

export function sign(text, o = {}) { // вивіска / табличка / документ
  const w = o.w || 1024, h = o.h || 256;
  return tex(w, h, (g) => {
    g.fillStyle = o.bg || '#2a1d17'; g.fillRect(0, 0, w, h);
    if (o.border !== false) { g.strokeStyle = o.border || '#d8b04a'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
    g.fillStyle = o.color || '#f1e6cf'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n'); const fs = o.size || h * 0.5 / lines.length;
    g.font = `${o.weight || 800} ${fs}px ${FONT}`;
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
    if (o.after) o.after(g, w, h);
  }, [1, 1]);
}

export function clockFace() {
  return tex(512, 512, (g, w) => {
    g.fillStyle = '#f1e6cf'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
    g.strokeStyle = '#2a1d17'; g.lineWidth = 16; g.stroke();
    g.fillStyle = '#2a1d17'; g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    R.forEach((r, i) => { const a = i / 12 * Math.PI * 2; g.font = `800 ${r.length > 2 ? 40 : 52}px ${FONT}`; g.fillText(r, 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190); });
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.lineWidth = i % 5 ? 3 : 8; g.beginPath(); g.moveTo(256 + Math.sin(a) * 232, 256 - Math.cos(a) * 232); g.lineTo(256 + Math.sin(a) * 244, 256 - Math.cos(a) * 244); g.stroke(); }
  });
}

export function paper(lines, o = {}) { // аркуш з рукописом; reveal 0..1 — частка написаного
  const w = o.w || 512, h = o.h || 640;
  const t = tex(w, h, () => {});
  t.userData.draw = (reveal = 1) => {
    const g = t.userData.canvas.getContext('2d');
    g.fillStyle = o.bg || '#f4ead2'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,100,150,0.35)'; g.lineWidth = 2;
    for (let y = 120; y < h - 20; y += 48) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
    if (o.title) { g.fillStyle = '#2a1d17'; g.font = `800 ${o.titleSize || 44}px ${FONT}`; g.textAlign = 'center'; g.fillText(o.title, w / 2, 80); }
    g.textAlign = 'left'; g.fillStyle = o.ink || '#1f2a55';
    g.font = `italic 600 ${o.size || 34}px ${FONT}`;
    const total = lines.join('').length; let left = Math.floor(total * reveal);
    lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); left -= l.length; g.fillText(s, 40, 160 + i * 48); });
    if (o.after) o.after(g, w, h);
    t.needsUpdate = true;
  };
  t.userData.draw(1);
  return t;
}

export function skyGradient(top, bottom) {
  const t = tex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function radial(inner, outer) {
  const t = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function staves(base = '#7a4a26', n = 10, rep = [1, 1]) { // клепки чана, з плямами пива
  return tex(512, 1024, (g, w, h) => {
    g.drawImage(planks(base, n, true).userData.canvas, 0, 0, w, h);
    for (let k = 0; k < 10; k++) { g.fillStyle = `rgba(120,70,10,${0.08 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h * 0.4, 10 + rnd() * 20, 100 + rnd() * 300); }
  }, rep);
}

// ---------- Чикаго ----------
export function facade(o) { // цегляний / дерев'яний фасад: вікна, вітрина, двері, вивіска
  const W = 512, H = Math.min(1536, Math.round(512 * o.h / o.w));
  return tex(W, H, (g, w, h) => {
    if (o.wood) g.drawImage(planks(o.base, Math.round(o.h * 1.6), false).userData.canvas, 0, 0, w, h);
    else { const b = bricks(o.base, [1, 1], 0.12).userData.canvas; const st = 512 * 3.2 / o.w; for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) g.drawImage(b, x, y, st, st); }
    const rows = o.rows, cols = o.cols, fh = h / rows, cw = w / cols;
    // карниз
    g.fillStyle = shade(o.trim || '#e6d8bc', 0.9); g.fillRect(0, 0, w, h * 0.025);
    for (let r = 0; r < rows; r++) {
      const ground = r === rows - 1;
      if (ground && o.shop) { // вітрина + двері
        const y = r * fh + fh * 0.12;
        g.fillStyle = o.shop; g.fillRect(0, r * fh, w, fh);
        g.fillStyle = '#3a2a1e'; g.fillRect(w * 0.06, y + fh * 0.2, w * 0.5, fh * 0.6);
        g.fillStyle = o.lit ? '#ffd890' : '#a8c0d0'; g.fillRect(w * 0.08, y + fh * 0.23, w * 0.46, fh * 0.54);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.1, y + fh * 0.75); g.lineTo(w * 0.2, y + fh * 0.25); g.lineTo(w * 0.26, y + fh * 0.25); g.lineTo(w * 0.16, y + fh * 0.75); g.fill();
        g.fillStyle = '#3a2a1e'; g.fillRect(w * 0.66, y + fh * 0.08, w * 0.26, fh * 0.8);
        g.fillStyle = shade(o.shop, 0.6); g.fillRect(w * 0.69, y + fh * 0.12, w * 0.2, fh * 0.76);
        g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(w * 0.86, y + fh * 0.5, 6, 0, 7); g.fill();
        if (o.sign) { g.fillStyle = '#2a1d17'; g.fillRect(w * 0.04, r * fh + 6, w * 0.92, fh * 0.2); g.fillStyle = '#f2c230'; g.font = `800 ${Math.min(fh * 0.15, w * 0.9 / Math.max(4, o.sign.length) * 1.6)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign, w / 2, r * fh + 6 + fh * 0.1); }
        continue;
      }
      if (ground && o.door !== false) { // двері по центру
        g.fillStyle = '#3a2a1e'; g.fillRect(w / 2 - cw * 0.3, r * fh + fh * 0.18, cw * 0.6, fh * 0.82);
        g.fillStyle = shade(o.doorC || '#6a3a1e', 1); g.fillRect(w / 2 - cw * 0.25, r * fh + fh * 0.22, cw * 0.5, fh * 0.78);
        g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(w / 2 + cw * 0.15, r * fh + fh * 0.62, 6, 0, 7); g.fill();
      }
      for (let c = 0; c < cols; c++) {
        if (ground && o.door !== false && Math.abs(c + 0.5 - cols / 2) < 0.6) continue;
        const x = c * cw + cw * 0.24, y = r * fh + fh * 0.2, ww = cw * 0.52, hh = fh * 0.58;
        g.fillStyle = shade(o.trim || '#e6d8bc', 0.95); g.fillRect(x - 8, y - 14, ww + 16, 12); g.fillRect(x - 8, y + hh, ww + 16, 10);
        g.fillStyle = '#3a2a1e'; g.fillRect(x - 5, y - 4, ww + 10, hh + 6);
        const on = rnd() < (o.lit || 0.2);
        g.fillStyle = on ? '#ffd890' : '#6a8aa8'; g.fillRect(x, y, ww, hh);
        g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x + 4, y + 4, ww * 0.3, hh - 8);
        g.fillStyle = '#3a2a1e'; g.fillRect(x + ww / 2 - 3, y, 6, hh); g.fillRect(x, y + hh * 0.45, ww, 5);
      }
      if (o.sign && r === 0 && !o.shop) { g.fillStyle = '#2a1d17'; g.fillRect(w * 0.1, h * 0.035, w * 0.8, fh * 0.16); g.fillStyle = '#f2c230'; g.font = `800 ${fh * 0.12}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.sign, w / 2, h * 0.035 + fh * 0.08); }
    }
  });
}

export function mud(rep = [1, 1]) {
  return tex(512, 512, (g, w, h) => {
    g.fillStyle = '#5a4430'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '120,95,65' : '40,28,18'},${0.1 + rnd() * 0.2})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 26, 3 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(35,24,14,0.5)'; g.lineWidth = 7; // колії
    for (const x of [150, 210, 300, 360]) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 20, h * 0.3, x - 20, h * 0.7, x, h); g.stroke(); }
  }, rep);
}

export function wallpaper(a, b, rep = [1, 1]) {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
    for (let x = 0; x < w; x += 64) g.fillRect(x + 20, 0, 24, h);
    g.fillStyle = 'rgba(255,240,200,0.25)';
    for (let y = 16; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.beginPath(); g.arc(x + 32, y, 7, 0, 7); g.fill(); }
  }, rep);
}

export function poster(title, sub, o = {}) {
  return sign(title + (sub ? '\n' + sub : ''), { w: 512, h: 640, bg: o.bg || '#efe2c0', color: o.color || '#8a1e1e', border: '#2a1d17', size: o.size || 96 });
}

export function blueprint() { // креслення Чесбро: перетин вулиці, нова відмітка росте (draw(u))
  const W = 1024, H = 640;
  const t = tex(W, H, () => {});
  t.userData.draw = (u = 1) => {
    const g = t.userData.canvas.getContext('2d');
    g.fillStyle = '#2f5f9a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = '#f1e6cf'; g.fillStyle = '#f1e6cf'; g.lineWidth = 6; g.lineJoin = 'round';
    g.font = `800 44px ${FONT}`; g.textAlign = 'left';
    g.fillText('ВУЛИЦЯ · ПРОЄКТ', 40, 70);
    const y0 = 520; // старий рівень
    g.setLineDash([18, 14]); g.beginPath(); g.moveTo(60, y0); g.lineTo(W - 60, y0); g.stroke(); g.setLineDash([]);
    g.font = `700 30px ${FONT}`; g.fillText('було', W - 150, y0 - 14);
    for (const x of [90, 760]) { g.strokeRect(x, y0 - 230, 170, 230); g.strokeRect(x + 60, y0 - 110, 50, 110); } // будинки
    const y1 = y0 - 200 * u; // нова відмітка
    g.lineWidth = 10; g.strokeStyle = '#f2c230'; g.beginPath(); g.moveTo(270, y1); g.lineTo(750, y1); g.stroke();
    g.fillStyle = '#f2c230'; g.font = `800 34px ${FONT}`; g.fillText('стане', 440, y1 - 18);
    if (u > 0.05) { // стрілка
      g.lineWidth = 8; g.beginPath(); g.moveTo(510, y0 - 6); g.lineTo(510, y1 + 26); g.stroke();
      g.beginPath(); g.moveTo(488, y1 + 36); g.lineTo(510, y1 + 8); g.lineTo(532, y1 + 36); g.fill();
    }
    t.needsUpdate = true;
  };
  t.userData.draw(0);
  return t;
}
