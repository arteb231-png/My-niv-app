// Світ фільму: процедурні текстури, бібліотека предметів, локації.
// Одиниця = H (діаметр голови персонажа). Усе середовище — MeshStandard + процедурна текстура + bumpMap.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, std, INKM } from '../personazhi/character.js';

export const ANISO = 8;

// ---------- canvas-текстури ----------
function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function tex(c, rep = [1, 1], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = ANISO;
  return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

export function woodTex(base = '#9a6a44', planks = 6) {
  const [c, g] = cv(512);
  const ph = 512 / planks;
  for (let i = 0; i < planks; i++) {
    g.fillStyle = shade(base, 0.85 + 0.3 * rnd(i)); g.fillRect(0, i * ph, 512, ph);
    for (let k = 0; k < 26; k++) {
      g.strokeStyle = `rgba(60,30,10,${0.06 + 0.1 * rnd(i * 50 + k)})`; g.lineWidth = 1 + 2 * rnd(k + i);
      const y = i * ph + rnd(i * 31 + k) * ph;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 3);
      g.stroke();
    }
    g.fillStyle = 'rgba(40,20,10,0.55)'; g.fillRect(0, i * ph, 512, 3);
    const off = rnd(i * 7) * 512; g.fillRect(off, i * ph, 3, ph);
  }
  return c;
}
export function brickTex(base = '#a8563c') {
  const [c, g] = cv(512);
  g.fillStyle = '#d8c8b0'; g.fillRect(0, 0, 512, 512);
  const bw = 64, bh = 28;
  for (let r = 0; r < 512 / bh + 1; r++) for (let k = -1; k < 512 / bw + 1; k++) {
    const x = k * bw + (r % 2) * bw / 2, y = r * bh;
    g.fillStyle = shade(base, 0.8 + 0.35 * rnd(r * 17 + k));
    g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 3, y + 3, bw - 6, 4);
  }
  return c;
}
export function wallpaperTex(base, line, kind = 'stripes') {
  const [c, g] = cv(256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = line; g.strokeStyle = line;
  if (kind === 'stripes') for (let x = 0; x < 256; x += 32) { g.fillRect(x, 0, 6, 256); g.fillRect(x + 14, 0, 2, 256); }
  if (kind === 'dots') for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { g.beginPath(); g.arc(x + (y % 64 ? 16 : 0), y, 4, 0, 7); g.fill(); }
  if (kind === 'diamond') { g.lineWidth = 2; for (let i = -256; i < 512; i += 42) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke(); } }
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${0.03 * rnd(i)})`; g.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 256, 2, 2); }
  return c;
}
export function noiseTex(base, amp = 0.12, n = 4000, size = 256) {
  const [c, g] = cv(size);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) {
    const v = rnd(i) > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${amp * rnd(i + 9)})`;
    const s = 1 + 3 * rnd(i + 3); g.fillRect(rnd(i + 1) * size, rnd(i + 2) * size, s, s);
  }
  return c;
}
export function pavingTex() {
  const [c, g] = cv(512);
  g.fillStyle = '#6a6460'; g.fillRect(0, 0, 512, 512);
  const s = 64;
  for (let y = 0; y < 512; y += s) for (let x = 0; x < 512; x += s) {
    const k = x * 13 + y * 7;
    g.fillStyle = shade('#8a827a', 0.75 + 0.35 * rnd(k)); g.fillRect(x + 3, y + 3, s - 6, s - 6);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(0,0,0,${0.12 * rnd(k + i)})`; g.fillRect(x + rnd(k + i * 3) * s, y + rnd(k + i * 5) * s, 3, 3); }
  }
  return c;
}
export function facadeTex(base, lit = 0.35, day = false) {
  const [c, g] = cv(512, 1024);
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${0.05 * rnd(i)})`; g.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 1024, 3, 3); }
  let k = 0;
  for (let y = 40; y < 1024; y += 128) for (let x = 30; x < 512; x += 120) {
    k++;
    const on = rnd(k * 3.3) < lit;
    g.fillStyle = day ? '#8fb0c8' : on ? (rnd(k) > 0.4 ? '#ffc97a' : '#ffe2a8') : '#232a40';
    g.fillRect(x, y, 60, 80);
    if (on && !day) { g.fillStyle = 'rgba(120,60,20,0.35)'; g.fillRect(x, y, 14, 80); }
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x - 4, y + 80, 68, 6);
    g.fillStyle = '#3a3030'; g.fillRect(x + 28, y, 4, 80); g.fillRect(x, y + 38, 60, 4);
  }
  return c;
}
export function pcbTex() {
  const [c, g] = cv(1024);
  g.fillStyle = '#1f5a3c'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${0.08 * rnd(i)})`; g.fillRect(rnd(i + 1) * 1024, rnd(i + 2) * 1024, 2, 2); }
  g.strokeStyle = '#c8a24a'; g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    g.lineWidth = 3 + 5 * rnd(i);
    let x = rnd(i * 2) * 1024, y = rnd(i * 3) * 1024;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      if (rnd(i * 7 + s) > 0.5) x += (rnd(i + s) - 0.5) * 400; else y += (rnd(i * 5 + s) - 0.5) * 400;
      g.lineTo(x, y);
    }
    g.stroke();
    g.fillStyle = '#e0bd5a'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
  }
  return c;
}
export function skyNightTex() {
  const [c, g] = cv(1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#0e1430'); gr.addColorStop(0.55, '#243063'); gr.addColorStop(1, '#4a4a78');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + 0.7 * rnd(i)})`; const s = rnd(i + 5) > 0.93 ? 2.5 : 1.2; g.fillRect(rnd(i + 1) * 1024, rnd(i + 2) * 300, s, s); }
  for (let i = 0; i < 7; i++) { // хмари
    g.fillStyle = 'rgba(90,100,150,0.35)';
    const x = rnd(i * 9) * 1024, y = 150 + rnd(i * 4) * 180;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 28, y + Math.sin(k) * 8, 50, 16, 0, 0, 7); g.fill(); }
  }
  return c;
}
export function skyDayTex(top = '#7fb2e8', bottom = '#d8ecff', warm = false) {
  const [c, g] = cv(1024, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = warm ? 'rgba(255,200,160,0.55)' : 'rgba(255,255,255,0.75)';
    const x = rnd(i * 9 + 1) * 1024, y = 80 + rnd(i * 4 + 2) * 250;
    for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + k * 30, y + Math.sin(k * 1.7) * 10, 46, 20, 0, 0, 7); g.fill(); }
  }
  return c;
}

// ---------- матеріали ----------
export function texMat(canvas, rep, o = {}) {
  const t = tex(canvas, rep);
  const b = tex(canvas, rep, false);
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: o.bump ?? 0.04, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, ...(o.extra || {}) });
}

// ---------- предмети ----------
export function rbox(w, h, d, mat, r = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export function add(parent, obj, x = 0, y = 0, z = 0) { obj.position.set(x, y, z); parent.add(obj); return obj; }

export function books(n = 7, seed = 1) {
  const g = new THREE.Group(); let x = 0;
  const cols = ['#2f5fa8', '#d8962a', '#9c2f4a', '#23946a', '#e07a2e', '#7a4fa0', '#f1e6cf', '#4a4f5a'];
  for (let i = 0; i < n; i++) {
    const w = 0.08 + 0.06 * rnd(seed * 10 + i), h = 0.45 + 0.25 * rnd(seed * 20 + i);
    const b = rbox(w, h, 0.32, std(cols[Math.floor(rnd(seed * 3 + i) * cols.length)], { roughness: 0.7 }), 0.012);
    b.position.set(x + w / 2, h / 2, 0); if (rnd(seed + i * 4) > 0.85) b.rotation.z = 0.25;
    g.add(b); x += w + 0.01;
  }
  return g;
}
export function plant(scale = 1, seed = 1, potCol = '#c8703e') {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.4, 20), std(potCol, { roughness: 0.8 }));
  pot.position.y = 0.2; pot.castShadow = true; g.add(pot);
  const leafM = std('#3f8a4a', { roughness: 0.7 }), leafM2 = std('#2f6e3c', { roughness: 0.7 });
  for (let i = 0; i < 9; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), i % 2 ? leafM : leafM2);
    const a = i / 9 * Math.PI * 2 + rnd(seed + i);
    l.scale.set(0.6, 1.4, 0.35);
    l.position.set(Math.cos(a) * 0.16, 0.6 + rnd(seed * 3 + i) * 0.35, Math.sin(a) * 0.12);
    l.rotation.z = -Math.cos(a) * 0.6; l.rotation.x = Math.sin(a) * 0.5;
    l.castShadow = true; g.add(l);
  }
  g.scale.setScalar(scale);
  return g;
}
export function lampShade(col = '#e8c890', bulbHDR = 6) {
  const g = new THREE.Group();
  const shadeM = std(col, { roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color(col), emissiveIntensity: 0.25 });
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 0.42, 24, 1, true), shadeM);
  g.add(s);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(bulbHDR) }));
  bulb.position.y = -0.12; g.add(bulb);
  g.userData.bulb = bulb;
  return g;
}
export function wallClock(radius = 0.55) {
  const [c, g] = cv(256);
  const t = tex(c);
  const draw = (hh, mm) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = '#faf3e2'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
    g.strokeStyle = '#2a1d17'; g.lineWidth = 12; g.stroke();
    g.fillStyle = '#2a1d17'; g.font = 'bold 34px DejaVu Sans, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 88, 128 - Math.cos(a) * 88); }
    const hand = (a, len, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * len, 128 - Math.cos(a) * len); g.stroke(); };
    hand(((hh % 12) + mm / 60) / 12 * Math.PI * 2, 55, 10);
    hand(mm / 60 * Math.PI * 2, 85, 6);
    g.fillStyle = '#d8403a'; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill();
    t.needsUpdate = true;
  };
  draw(2, 0);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.08, 40), [std('#6e3820'), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), std('#6e3820')]);
  mesh.rotation.x = Math.PI / 2;
  const grp = new THREE.Group(); grp.add(mesh); grp.userData.draw = draw;
  return grp;
}
export function garland(len = 4, n = 12) {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(t * len, -Math.sin(t * Math.PI) * 0.35, 0)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 6), INKM));
  const cols = ['#ffd27a', '#ffb86b', '#ffe6a8'];
  g.userData.bulbs = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 3]).multiplyScalar(4) }));
    b.position.set(t * len, -Math.sin(t * Math.PI) * 0.35 - 0.05, 0); g.add(b); g.userData.bulbs.push(b);
  }
  return g;
}
export function tree(h = 7, seed = 1, leaf = '#3a6a3a') {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, h * 0.55, 10), std('#5a3a26', { roughness: 0.95 }));
  trunk.position.y = h * 0.27; trunk.castShadow = true; g.add(trunk);
  const lm = std(leaf, { roughness: 0.9 });
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + 0.5 * rnd(seed + i), 1), lm);
    s.position.set((rnd(seed * 2 + i) - 0.5) * 2.2, h * 0.62 + rnd(seed * 5 + i) * h * 0.3, (rnd(seed * 7 + i) - 0.5) * 2.2);
    s.castShadow = true; g.add(s);
  }
  g.userData.crown = g.children.slice(1);
  return g;
}
export function lampPost(h = 6) {
  const g = new THREE.Group();
  const m = std('#2c2f3a', { roughness: 0.5, metalness: 0.3 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, h, 10), m); p.position.y = h / 2; p.castShadow = true; g.add(p);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.35, 12, 1, true), m); head.position.y = h + 0.05; g.add(head);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb860').multiplyScalar(7) }));
  bulb.position.y = h - 0.1; g.add(bulb);
  return g;
}
export function bench() {
  const g = new THREE.Group();
  const w = std('#8a5a36', { roughness: 0.75 }), mt = std('#2c2f3a', { metalness: 0.3, roughness: 0.5 });
  for (let i = 0; i < 3; i++) g.add(add(g, rbox(2.4, 0.08, 0.22, w, 0.02), 0, 0.85, -0.25 + i * 0.25));
  for (let i = 0; i < 2; i++) g.add(add(g, rbox(2.4, 0.2, 0.06, w, 0.02), 0, 1.25 + i * 0.25, -0.38));
  for (const x of [-1, 1]) g.add(add(g, rbox(0.08, 0.85, 0.6, mt, 0.02), x, 0.42, -0.1));
  return g;
}
export function chair(col = '#6e3820') {
  const g = new THREE.Group(); const m = std(col, { roughness: 0.7 });
  add(g, rbox(0.9, 0.08, 0.9, m, 0.03), 0, 1.0, 0);
  add(g, rbox(0.9, 0.9, 0.08, m, 0.03), 0, 1.5, -0.42);
  for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) add(g, rbox(0.07, 1.0, 0.07, m, 0.02), x, 0.5, z);
  return g;
}
export function cup(col = '#f4efe6') {
  const g = new THREE.Group(); const m = std(col, { roughness: 0.35 });
  g.add(add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.18, 20), m), 0, 0.09, 0));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 14), m); h.position.set(0.12, 0.1, 0); g.add(h);
  g.children.forEach((c) => (c.castShadow = true));
  return g;
}

// повідомлення-бульбашка з текстом
export function bubble(text, { w = 1.8, h = 0.62, col = '#ffffff', ink = '#2a1d17', font = 46, mine = false } = {}) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); const r = h * 0.45;
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const tail = new THREE.Shape(); const tx = mine ? w / 2 - 0.25 : -w / 2 + 0.25;
  tail.moveTo(tx - 0.12, -h / 2 + 0.05); tail.lineTo(tx + (mine ? 0.22 : -0.22), -h / 2 - 0.22); tail.lineTo(tx + 0.12, -h / 2 + 0.05);
  const mat = std(col, { roughness: 0.45, emissive: new THREE.Color(col), emissiveIntensity: 0.25 });
  const body = M(new THREE.ExtrudeGeometry([sh, tail], { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), mat);
  body.position.z = -0.06; g.add(body);
  if (text) {
    const [c, gx] = cv(1024, Math.round(1024 * h / w));
    gx.fillStyle = ink; gx.textAlign = 'center'; gx.textBaseline = 'middle';
    let fsz = Math.round(c.height * 0.62);
    const fits = (f) => { gx.font = `900 ${f}px Montserrat, DejaVu Sans, sans-serif`; const words = text.split(' '); let lines = 1, cur = ''; for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (gx.measureText(tt).width > 940 && cur) { lines++; cur = w; } else cur = tt; } return lines * f * 1.12 <= c.height * 0.82 && words.every((w) => gx.measureText(w).width <= 940); };
    while (fsz > 20 && !fits(fsz)) fsz -= 4;
    gx.font = `900 ${fsz}px Montserrat, DejaVu Sans, sans-serif`;
    wrapText(gx, text, 512, c.height / 2, 940, fsz * 1.12);
    const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: true }));
    plane.position.z = 0.1; g.add(plane);
  }
  return g;
}
export function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
}

// обличчя бота (однакове на обох телефонах)
export function botFace(g, x, y, s, { typing = -1, blink = false } = {}) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#7a4fa0'; roundRect(g, -s / 2, -s / 2, s, s, s * 0.28); g.fill();
  g.fillStyle = '#9c74c4'; roundRect(g, -s / 2 + s * 0.06, -s / 2 + s * 0.06, s * 0.88, s * 0.4, s * 0.2); g.fill();
  g.fillStyle = '#faf6ee';
  if (blink) { g.fillRect(-s * 0.26, -s * 0.06, s * 0.16, s * 0.04); g.fillRect(s * 0.1, -s * 0.06, s * 0.16, s * 0.04); }
  else { g.beginPath(); g.ellipse(-s * 0.18, -s * 0.05, s * 0.08, s * 0.12, 0, 0, 7); g.ellipse(s * 0.18, -s * 0.05, s * 0.08, s * 0.12, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#faf6ee'; g.lineWidth = s * 0.05; g.lineCap = 'round';
  g.beginPath(); g.arc(0, s * 0.12, s * 0.16, 0.2, Math.PI - 0.2); g.stroke();
  g.strokeStyle = '#2a1d17'; g.lineWidth = s * 0.035; roundRect(g, -s / 2, -s / 2, s, s, s * 0.28); g.stroke();
  // антена
  g.beginPath(); g.moveTo(0, -s / 2); g.lineTo(0, -s * 0.68); g.stroke();
  g.fillStyle = '#f2c230'; g.beginPath(); g.arc(0, -s * 0.72, s * 0.06, 0, 7); g.fill(); g.stroke();
  if (typing >= 0) { // «…»
    for (let i = 0; i < 3; i++) {
      const up = Math.max(0, Math.sin((typing - i * 0.18) * Math.PI * 2)) * s * 0.05;
      g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(s * 0.62 + i * s * 0.16, s * 0.3 - up, s * 0.05, 0, 7); g.fill();
    }
  }
  g.restore();
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// екран телефона: canvas 540×1000, перемальовується за станом
export function phoneScreen() {
  const [c, g] = cv(540, 1000);
  const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const draw = (st = {}) => {
    g.fillStyle = st.bg || '#e8f1fb'; g.fillRect(0, 0, 540, 1000);
    g.fillStyle = '#2f5fa8'; g.fillRect(0, 0, 540, 110);
    g.fillStyle = '#ffffff'; g.font = 'bold 40px Montserrat, DejaVu Sans, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(st.title || '♥', 40, 58);
    if (st.mode === 'bot') {
      botFace(g, 270, 430, 300, { typing: st.typing ?? -1, blink: st.blink });
      if (st.caption) { g.fillStyle = '#2a1d17'; g.textAlign = 'center'; g.font = 'bold 44px Montserrat, DejaVu Sans, sans-serif'; g.fillText(st.caption, 270, 720); }
    } else if (st.mode === 'counter') {
      g.fillStyle = '#2a1d17'; g.textAlign = 'center';
      g.font = '900 170px Montserrat, DejaVu Sans, sans-serif'; g.fillText(String(st.n), 270, 470);
      g.font = 'bold 44px Montserrat, DejaVu Sans, sans-serif'; g.fillText('повідомлень', 270, 600);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#2f5fa8' : '#ffffff'; roundRect(g, i % 2 ? 230 : 40, 660 + i * 50, 270, 38, 18); g.fill(); }
    } else if (st.mode === 'heart') {
      g.fillStyle = '#d8403a'; g.font = '900 300px DejaVu Sans, sans-serif'; g.textAlign = 'center'; g.fillText('♥', 270, 520);
    } else { // чат
      const msgs = st.msgs || [];
      let y = 160;
      for (const m of msgs) {
        g.font = 'bold 34px Montserrat, DejaVu Sans, sans-serif';
        const w = Math.min(420, g.measureText(m.t).width + 50);
        const x = m.me ? 500 - w : 40;
        g.fillStyle = m.me ? '#2f5fa8' : '#ffffff'; roundRect(g, x, y, w, 70, 30); g.fill();
        g.fillStyle = m.me ? '#ffffff' : '#2a1d17'; g.textAlign = 'left'; g.fillText(m.t, x + 25, y + 36);
        y += 90;
      }
      if (st.typing >= 0) botFace(g, 110, y + 60, 110, { typing: st.typing });
    }
    if (st.dark) { g.fillStyle = `rgba(10,10,20,${st.dark})`; g.fillRect(0, 0, 540, 1000); }
    t.needsUpdate = true;
  };
  draw();
  return { canvas: c, tex: t, draw };
}
