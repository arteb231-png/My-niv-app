// Декорації «Незручне перше побачення»: кав'ярня «Дві чашки» на розі засніженої вулиці (§4, Додаток А.11).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK } from './chars.js';

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
export function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function noise(x, w, h, n, a, cols) { for (let i = 0; i < n; i++) { x.globalAlpha = a * rnd(); x.fillStyle = cols[(rnd() * cols.length) | 0]; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } x.globalAlpha = 1; }
const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75 }, o));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
function box(w, h, d, mat, x, y, z, parent, outline = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  if (outline) { const o = new THREE.Mesh(new THREE.BoxGeometry(w + outline, h + outline, d + outline), inkMat); m.add(o); }
  return m;
}
function cyl(r, h, mat, x, y, z, parent, seg = 20, outline = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m);
  if (outline) m.add(new THREE.Mesh(new THREE.CylinderGeometry(r + outline, r + outline, h + outline, seg), inkMat));
  return m;
}
// текстова табличка (canvas → площина)
export function sign(text, w, h, o = {}) {
  const px = 256, c = cv(Math.round(px * w), Math.round(px * h), (x, W, H) => {
    x.fillStyle = o.bg || '#ffffff'; x.fillRect(0, 0, W, H);
    if (o.border) { x.strokeStyle = o.border; x.lineWidth = 10; x.strokeRect(6, 6, W - 12, H - 12); }
    x.fillStyle = o.fg || INK; x.textAlign = 'center'; x.textBaseline = 'middle';
    const lines = text.split('\n'), fs = o.size || H / (lines.length * 1.25);
    x.font = `900 ${fs}px Inter, sans-serif`; lines.forEach((l, i) => x.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  });
  const t = tex(c); const mat = o.emissive ? std({ color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: o.emissive, map: t }) : std({ map: t, roughness: 0.6 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m;
}

// ---------- текстури ----------
const tileTex = () => tex(cv(512, 512, (x, w, h) => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#d9d6cc' : '#9aa3a0'; x.fillRect(c * 64, r * 64, 64, 64); } x.strokeStyle = 'rgba(60,60,60,0.5)'; x.lineWidth = 2; for (let k = 0; k <= 512; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 512); x.moveTo(0, k); x.lineTo(512, k); x.stroke(); } noise(x, w, h, 9000, 0.18, ['#555', '#fff']); for (let i = 0; i < 25; i++) { x.fillStyle = 'rgba(80,70,60,0.12)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 30, 6 + rnd() * 14, rnd() * 3, 0, 7); x.fill(); } }), 6, 5);
const wallTex = (base) => tex(cv(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 80 + rnd() * 80); g.addColorStop(0, 'rgba(90,80,60,0.10)'); g.addColorStop(1, 'rgba(90,80,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } noise(x, w, h, 8000, 0.2, ['#6a6050', '#ffffff']); x.fillStyle = 'rgba(70,60,50,0.18)'; x.fillRect(0, h - 40, w, 40); }), 3, 1);
const brickTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#5a3a30'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { x.fillStyle = `hsl(${8 + rnd() * 12},${35 + rnd() * 15}%,${30 + rnd() * 12}%)`; x.fillRect(c * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } noise(x, w, h, 6000, 0.25, ['#000', '#c98']); }), 4, 3);
const woodTex = (base = '#7b5532') => tex(cv(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { x.strokeStyle = `rgba(40,22,10,${0.12 + rnd() * 0.2})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const py = rnd() * h; x.moveTo(0, py); x.bezierCurveTo(w * 0.3, py + 8, w * 0.6, py - 8, w, py + 3); x.stroke(); } noise(x, w, h, 2000, 0.2, ['#000', '#fff']); }));
const labelTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.0)'; x.fillStyle = '#f4f0e6'; x.fillRect(0, h * 0.32, w, h * 0.36); x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.28, h * 0.12, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillRect(w * 0.1, h * 0.8, w * 0.8, h * 0.05); }));
const snowTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#dfe6f2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 30 + rnd() * 60); g.addColorStop(0, 'rgba(160,175,205,0.25)'); g.addColorStop(1, 'rgba(160,175,205,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } noise(x, w, h, 8000, 0.3, ['#9fb0cc', '#ffffff']); }), 10, 10);
const asphaltTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#3a3c44'; x.fillRect(0, 0, w, h); noise(x, w, h, 20000, 0.35, ['#111', '#777']); x.fillStyle = 'rgba(230,235,245,0.7)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 60, 8 + rnd() * 20, rnd(), 0, 7); x.fill(); } }), 8, 2);

// ---------- небо ----------
function sky(scene) {
  const g = new THREE.SphereGeometry(4000, 48, 24);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { day: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float day; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.1, 1.); vec3 n = mix(vec3(0.16,0.2,0.42), vec3(0.03,0.05,0.16), pow(max(h,0.),0.6));
        vec3 d = mix(vec3(0.95,0.85,0.7), vec3(0.45,0.66,0.92), pow(max(h,0.),0.5)); gl_FragColor = vec4(mix(n, d, day), 1.); }` });
  const s = new THREE.Mesh(g, m); scene.add(s);
  const sp = []; for (let i = 0; i < 1400; i++) { const a = rnd() * Math.PI * 2, e = Math.asin(0.05 + rnd() * 0.95); sp.push(Math.cos(a) * Math.cos(e) * 3800, Math.sin(e) * 3800, Math.sin(a) * Math.cos(e) * 3800); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: new THREE.Color(1.4, 1.4, 1.6), fog: false, transparent: true }));
  scene.add(stars); return { dome: s, mat: m, stars };
}
export function glowTex(soft = 2) { return tex(cv(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25 / soft, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); }

// стіна вздовж X з прорізами [x0,x1,y0,y1]
function wallWithHoles(len, hgt, th, holes, mat) {
  const g = new THREE.Group(); const add = (x0, x1, y0, y1) => { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return; const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, th), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); };
  let cx = -len / 2; for (const [x0, x1, y0, y1] of holes.slice().sort((a, b) => a[0] - b[0])) { add(cx, x0, 0, hgt); add(x0, x1, 0, y0); add(x0, x1, y1, hgt); cx = x1; }
  add(cx, len / 2, 0, hgt); return g;
}

// товари: злиті геометрії за кольором (менше об'єктів для експорту в Blender)
const PAL = ['#d6453a', '#e8a33a', '#3f7fc9', '#4aa35a', '#8a4fb5', '#f2d43a', '#e86a9a', '#2fb5b0', '#c96a2a', '#f4f0e6'];
function products(parent, slots) {   // slots: [{x,y,z,w,d,h,dir}] полиці; наповнює коробками/банками/пляшками
  const groups = PAL.map(() => []), label = labelTex();
  for (const s of slots) {
    let u = -s.w / 2 + 0.02;
    while (u < s.w / 2 - 0.08) {
      const kind = rnd(), ci = (rnd() * PAL.length) | 0; let g, wdt;
      if (kind < 0.45) { const bw = 0.08 + rnd() * 0.1, bh = 0.12 + rnd() * 0.16, bd = 0.06 + rnd() * 0.08; g = new THREE.BoxGeometry(bw, bh, bd); g.translate(0, bh / 2, 0); wdt = bw; }
      else if (kind < 0.75) { const r = 0.035 + rnd() * 0.012, hh = 0.1 + rnd() * 0.04; g = new THREE.CylinderGeometry(r, r, hh, 14); g.translate(0, hh / 2, 0); wdt = 2 * r; }
      else { const r = 0.032 + rnd() * 0.01, hh = 0.2 + rnd() * 0.08; const b = new THREE.CylinderGeometry(r, r, hh * 0.7, 14); b.translate(0, hh * 0.35, 0); const n = new THREE.CylinderGeometry(r * 0.35, r, hh * 0.3, 14); n.translate(0, hh * 0.85, 0); g = mergeGeometries([b.toNonIndexed(), n.toNonIndexed()]); wdt = 2 * r; }
      const rows = s.d > 0.25 ? 2 : 1;
      for (let k = 0; k < rows; k++) { const gg = g.clone(); const q = new THREE.Matrix4().makeRotationY(s.dir || 0); gg.applyMatrix4(q);
        const off = V3(u + wdt / 2, 0, (k - (rows - 1) / 2) * 0.13).applyMatrix4(q); gg.translate(s.x + off.x, s.y, s.z + off.z); groups[ci].push(gg.index ? gg.toNonIndexed() : gg); }
      u += wdt + 0.012;
    }
  }
  groups.forEach((gs, i) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), std({ color: PAL[i], map: label, roughness: 0.45 })); m.castShadow = m.receiveShadow = true; parent.add(m); });
}
function shelfUnit(parent, x, z, w, h, d, levels, dir = 0, col = '#c9ccd2') {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = dir; parent.add(g);
  const mat = std({ color: col, metalness: 0.4, roughness: 0.5 });
  box(0.03, h, d, mat, -w / 2, h / 2, 0, g); box(0.03, h, d, mat, w / 2, h / 2, 0, g); box(w, h, 0.02, mat, 0, h / 2, -d / 2, g);
  const slots = [];
  for (let i = 0; i < levels; i++) { const y = 0.12 + i * (h - 0.2) / levels; box(w, 0.025, d, mat, 0, y, 0, g); box(w, 0.06, 0.01, std({ color: i % 2 ? '#f2d43a' : '#ffffff' }), 0, y + 0.01, d / 2 + 0.006, g); slots.push({ x: 0, y: y + 0.013, z: 0, w, d, dir: 0 }); }
  products(g, slots); return g;
}

// ---------- магазин ----------
// ---------- текстури майстерні ----------
const logTex = () => tex(cv(512, 512, (x, w, h) => { for (let r = 0; r < 8; r++) { const y = r * 64; const g = x.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, '#5a3620'); g.addColorStop(0.2, '#9a6a3e'); g.addColorStop(0.55, '#a8784a'); g.addColorStop(0.9, '#6a4428'); g.addColorStop(1, '#3a2214'); x.fillStyle = g; x.fillRect(0, y, w, 64);
  for (let i = 0; i < 6; i++) { x.strokeStyle = `rgba(50,28,12,${0.15 + rnd() * 0.2})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const py = y + 10 + rnd() * 44; x.moveTo(0, py); x.bezierCurveTo(w * 0.3, py + 4, w * 0.6, py - 4, w, py + 2); x.stroke(); } } noise(x, w, h, 6000, 0.2, ['#000', '#fff']); }), 2, 2);
const plankTex = () => tex(cv(512, 512, (x, w, h) => { for (let c = 0; c < 8; c++) { x.fillStyle = `hsl(${24 + rnd() * 8},${42 + rnd() * 10}%,${28 + rnd() * 8}%)`; x.fillRect(c * 64, 0, 64, h); x.fillStyle = 'rgba(20,10,4,0.6)'; x.fillRect(c * 64, 0, 3, h);
  for (let i = 0; i < 10; i++) { x.strokeStyle = `rgba(30,15,6,${0.1 + rnd() * 0.2})`; x.lineWidth = 1 + rnd() * 2; x.beginPath(); const px = c * 64 + 6 + rnd() * 52; x.moveTo(px, 0); x.bezierCurveTo(px + 5, h * 0.3, px - 5, h * 0.6, px + 2, h); x.stroke(); } const cut = rnd() * h; x.fillStyle = 'rgba(20,10,4,0.6)'; x.fillRect(c * 64, cut, 64, 3); } noise(x, w, h, 6000, 0.2, ['#000', '#fff']); }), 3, 3);
const stoneTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#4a4440'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) { x.fillStyle = `hsl(${20 + rnd() * 20},${8 + rnd() * 10}%,${36 + rnd() * 16}%)`; x.beginPath(); x.roundRect(c * 110 + (r % 2) * 50 - 20 + 4, r * 64 + 4, 100, 56, 18); x.fill(); } noise(x, w, h, 8000, 0.25, ['#000', '#ddd']); }), 1, 1);
const snowTex2 = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#dfe7f4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 30 + rnd() * 70); g.addColorStop(0, 'rgba(150,170,210,0.22)'); g.addColorStop(1, 'rgba(150,170,210,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } noise(x, w, h, 9000, 0.3, ['#9fb0cc', '#ffffff']); }), 6, 6);
const rugTex = () => tex(cv(512, 512, (x, w, h) => { const cols = ['#a8232f', '#f2c94c', '#2f6a4a', '#f4f0e6', '#a8232f', '#2f6a4a', '#f2c94c']; cols.forEach((c, i) => { x.beginPath(); x.arc(256, 256, 250 - i * 34, 0, 7); x.fillStyle = c; x.fill(); }); x.fillStyle = '#f4f0e6'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.beginPath(); x.arc(256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180, 10, 0, 7); x.fill(); } noise(x, w, h, 9000, 0.25, ['#000', '#fff']); }));
// серце (для «вчинків»)
function heartGeo(s = 0.05, d = 0.02) { const sh = new THREE.Shape(); sh.moveTo(0, -s); sh.bezierCurveTo(-s * 1.6, -s * 0.1, -s * 0.9, s * 1.1, 0, s * 0.45); sh.bezierCurveTo(s * 0.9, s * 1.1, s * 1.6, -s * 0.1, 0, -s); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; }
// аркуш листа з текстом (ручне письмо)
function letterCanvas(lines, w = 512, h = 680, o = {}) { return cv(w, h, (x, W, H) => { x.fillStyle = o.bg || '#fbf5e6'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(120,150,200,0.45)'; x.lineWidth = 2; for (let y = 90; y < H; y += o.lh || 70) { x.beginPath(); x.moveTo(24, y + 14); x.lineTo(W - 24, y + 14); x.stroke(); }
  x.fillStyle = o.ink || '#2a3a7a'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `italic 700 ${o.fs || 46}px "DejaVu Serif", serif`; lines.forEach((l, i) => { x.save(); x.translate(o.x || 40, (o.y0 || 96) + i * (o.lh || 70)); x.rotate((rnd() - 0.5) * 0.03); x.fillText(l, 0, 0); x.restore(); });
  if (o.draw) o.draw(x, W, H); noise(x, W, H, 1500, 0.08, ['#7a6a4a']); }); }

// ---------- побудова ----------
const checkTex = () => tex(cv(512, 512, (x, w, h) => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? '#e8dcc4' : '#3a2a22'; x.fillRect(c * 64, r * 64, 64, 64); } noise(x, w, h, 9000, 0.14, ['#000', '#fff']); }), 6, 6);
const paperTex = (base, stripe) => tex(cv(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = stripe; for (let k = 0; k < w; k += 64) x.fillRect(k, 0, 26, h); noise(x, w, h, 6000, 0.12, ['#000', '#fff']); }), 6, 1);
const clothTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#f6f2ea'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(190,60,60,0.35)'; for (let k = 0; k < w; k += 32) { x.fillRect(k, 0, 10, h); x.fillRect(0, k, w, 10); } }), 3, 3);
const awningTex = () => tex(cv(256, 64, (x, w, h) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f4efe4' : '#2a7a72'; x.fillRect(k * 32, 0, 32, h); } }), 4, 1);

const quiltTex = () => tex(cv(512, 512, (x, w, h) => { const cols = ['#e8a33a', '#d6453a', '#f2d43a', '#3f7fc9', '#e86a9a', '#4aa35a']; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = cols[(r * 3 + c * 5) % cols.length]; x.fillRect(c * 128, r * 128, 128, 128);
  x.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(c * 128 + 20 + rnd() * 88, r * 128 + 20 + rnd() * 88, 6 + rnd() * 8, 0, 7); x.fill(); } }
  x.strokeStyle = 'rgba(255,248,230,0.9)'; x.setLineDash([12, 10]); x.lineWidth = 5; for (let k = 0; k <= 512; k += 128) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 512); x.moveTo(0, k); x.lineTo(512, k); x.stroke(); } noise(x, w, h, 4000, 0.15, ['#000', '#fff']); }), 2, 2);
const wallpaperTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#8fb0d4'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.16)'; for (let k = 0; k < w; k += 64) x.fillRect(k, 0, 22, h);
  for (let i = 0; i < 18; i++) { const px = (i % 6) * 85 + 42, py = Math.floor(i / 6) * 170 + 60 + (i % 2) * 85; x.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 6 : 14; x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.closePath(); x.fillStyle = 'rgba(255,240,190,0.5)'; x.fill(); }
  noise(x, w, h, 5000, 0.12, ['#000', '#fff']); }), 5, 2);
const cityWinTex = () => tex(cv(256, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = 0; c < 6; c++) { if (rnd() < 0.4) continue; x.fillStyle = rnd() < 0.7 ? '#ffcf7a' : '#bfe0ff'; x.fillRect(c * 42 + 8, r * 32 + 8, 24, 16); } }), 1, 1);

// ---------- побудова: спальня Дениса ----------
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(140); moonSpr.position.set(-3000, 1590, 1060); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(800); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];
  const W = new THREE.Group(); scene.add(W); S.W = W;
  const H = 2.7;
  // місто за вікном
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std({ color: '#2a3048', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(-60, -6, 0); scene.add(ground);
  S.winMat = std({ color: '#1a1e2e', emissive: '#ffffff', emissiveMap: cityWinTex(), emissiveIntensity: 1.6, roughness: 0.9 });
  for (const [x, z, w, h, d] of [[-14, -6, 5, 22, 5], [-13, 1.5, 4, 16, 4], [-18, 6, 6, 26, 5], [-22, -12, 7, 30, 6], [-11, 8, 3, 12, 3], [-26, 0, 8, 34, 8]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), [S.winMat, S.winMat, std({ color: '#1a1e2e' }), std({ color: '#1a1e2e' }), S.winMat, S.winMat]); b.position.set(x, h / 2 - 6, z); scene.add(b); }
  // підлога, стеля, стіни
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.8), std({ map: plankTex(), color: '#c89a6a', roughness: 0.7 })); floor.material.map.repeat.set(3, 2); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.2); floor.receiveShadow = true; W.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.8), std({ color: '#e8e4dc' })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 0.2); W.add(ceil);
  const wp = std({ map: wallpaperTex(), color: '#ffffff', roughness: 0.9 });
  box(3.8, H, 0.08, wp, 0, H / 2, -2.24, W);
  const lw = wallWithHoles(4.8, H, 0.08, [[-0.3, 1.2, 0.95, 2.25]], wp); lw.rotation.y = Math.PI / 2; lw.position.set(-1.94, 0, 0.2); W.add(lw);
  box(0.08, H, 4.8, wp, 1.94, H / 2, 0.2, W);
  S.frontWall = box(3.8, H, 0.08, std({ color: '#7f8ea6', roughness: 0.95 }), 0, H / 2, 2.64, W);
  for (const [x, z, ry, l] of [[0, -2.19, 0, 3.8], [0, 2.59, 0, 3.8], [-1.89, 0.2, Math.PI / 2, 4.8], [1.89, 0.2, Math.PI / 2, 4.8]]) { const sk = box(l, 0.09, 0.02, std({ color: '#f4f0e6' }), x, 0.045, z, W); sk.rotation.y = ry; }
  // вікно з фіранками
  const white = std({ color: '#f4f0e6', roughness: 0.6 });
  { const g = new THREE.Group(); g.position.set(-1.9, 0, -0.25); W.add(g);
    box(0.1, 0.06, 1.62, white, 0, 0.95, 0, g, 0.012); box(0.1, 0.06, 1.62, white, 0, 2.25, 0, g, 0.012); box(0.1, 1.36, 0.06, white, 0, 1.6, -0.78, g, 0.012); box(0.1, 1.36, 0.06, white, 0, 1.6, 0.78, g, 0.012);
    box(0.05, 1.3, 0.04, white, 0, 1.6, 0, g); box(0.05, 0.04, 1.5, white, 0, 1.75, 0, g);
    box(0.24, 0.04, 1.8, white, 0.08, 0.92, 0, g, 0.01);
    const cur = std({ map: paperTex('#d8a040', 'rgba(255,255,255,0.18)'), roughness: 0.95 }); cur.map.repeat.set(1, 1);
    S.curtains = [box(0.08, 1.75, 0.42, cur, 0.12, 1.45, -1.0, g, 0.01), box(0.08, 1.75, 0.42, cur, 0.12, 1.45, 1.0, g, 0.01)];
    cyl(0.018, 2.5, std({ color: '#7a5434' }), 0.16, 2.38, 0, g).rotation.x = Math.PI / 2;
    // батарея
    for (let i = 0; i < 9; i++) box(0.08, 0.45, 0.05, white, 0.12, 0.5, -0.5 + i * 0.125, g, 0.008); }
  // ліжко
  const wood = std({ map: woodTex('#8a5a3a'), roughness: 0.6 });
  const bed = new THREE.Group(); bed.position.set(-0.2, 0, -1.1); W.add(bed); S.bed = bed;
  box(1.16, 0.3, 2.1, wood, 0, 0.2, 0, bed, 0.012);
  box(1.1, 0.2, 2.02, std({ color: '#f4f0e6' }), 0, 0.45, 0, bed, 0.01);
  box(1.26, 1.08, 0.08, wood, 0, 0.54, -1.08, bed, 0.012); box(1.26, 0.62, 0.07, wood, 0, 0.31, 1.07, bed, 0.012);
  for (const s of [-1, 1]) { cyl(0.05, 1.14, wood, s * 0.6, 0.57, -1.08, bed, 14, 0.01); cyl(0.045, 0.7, wood, s * 0.6, 0.35, 1.07, bed, 14, 0.01); const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), wood); k.position.set(s * 0.6, 1.17, -1.08); bed.add(k); }
  const pillowGeo = new THREE.SphereGeometry(1, 24, 14), pmat = std({ color: '#f8f6f0', roughness: 0.95 });
  S.pillowBack = new THREE.Mesh(pillowGeo, pmat); S.pillowBack.scale.set(0.42, 0.11, 0.22); S.pillowBack.position.set(-0.2, 0.78, -2.02); S.pillowBack.rotation.x = 0.9; S.pillowBack.castShadow = S.pillowBack.receiveShadow = true; W.add(S.pillowBack);
  S.pillow = new THREE.Mesh(pillowGeo, pmat); S.pillow.scale.set(0.42, 0.09, 0.2); S.pillow.position.set(-0.2, 0.62, -1.82); S.pillow.rotation.x = 0.25; S.pillow.castShadow = S.pillow.receiveShadow = true; W.add(S.pillow);
  { const po = new THREE.Mesh(pillowGeo, inkMat); po.scale.setScalar(1.03); S.pillow.add(po); const po2 = new THREE.Mesh(pillowGeo, inkMat); po2.scale.setScalar(1.03); S.pillowBack.add(po2); }
  // ковдра: основа + відкидний край (шарнір біля грудей)
  const quilt = std({ map: quiltTex(), roughness: 0.95 });
  S.blanket = box(1.16, 0.12, 1.36, quilt, -0.2, 0.6, -0.74, W, 0.012); S.blanket.rotation.x = -0.05;
  const flap = new THREE.Group(); flap.position.set(-0.2, 0.69, -1.41); W.add(flap); S.flap = flap;
  { const q2 = std({ map: quiltTex(), roughness: 0.95 }); const a = box(1.18, 0.05, 0.3, [q2, q2, q2, std({ color: '#f8f6f0' }), q2, q2], 0, 0.035, 0.15, flap, 0.01);
    box(1.19, 0.06, 0.12, std({ color: '#f8f6f0', roughness: 0.9 }), 0, 0.04, 0.02, flap, 0.01); S.flapMesh = a; }
  // приліжкова тумбочка
  const ns = new THREE.Group(); ns.position.set(0.68, 0, -1.92); W.add(ns); S.ns = ns; S.NS_TOP = 0.56;
  box(0.5, 0.56, 0.4, std({ map: woodTex('#b07a4a'), roughness: 0.6 }), 0, 0.28, 0, ns, 0.012); box(0.42, 0.18, 0.02, std({ map: woodTex('#c08a5a') }), 0, 0.38, 0.205, ns, 0.008);
  { const k = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), std({ color: '#d0b060', metalness: 0.6, roughness: 0.4 })); k.position.set(0, 0.38, 0.22); ns.add(k); }
  // лампа
  { const g = new THREE.Group(); g.position.set(0.16, 0.56, -0.12); ns.add(g);
    cyl(0.07, 0.03, std({ color: '#3f7fc9' }), 0, 0.015, 0, g, 18, 0.008); cyl(0.012, 0.26, std({ color: '#d0d4da', metalness: 0.6 }), 0, 0.15, 0, g, 8);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.14, 20, 1, true), std({ color: '#f2d48a', side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 0 })); sh.position.y = 0.3; sh.castShadow = true; g.add(sh); S.lampShade = sh.material; S.LAMP = V3(0.68 + 0.16, 0.56 + 0.3, -1.92 - 0.12); }
  // електронний будильник: табло — canvas
  { const g = new THREE.Group(); g.position.set(0.15, 0.56, 0.1); g.rotation.y = -0.35; ns.add(g); S.clock = g;
    box(0.2, 0.1, 0.08, std({ color: '#2a2a30', roughness: 0.5 }), 0, 0.05, 0, g, 0.008);
    const cc = cv(256, 112, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }); S.clockCanvas = cc; S.clockTex = tex(cc);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.074), std({ color: '#000000', emissive: '#ffffff', emissiveMap: S.clockTex, emissiveIntensity: 2.2, roughness: 0.4 })); scr.position.set(0, 0.05, 0.041); g.add(scr); S.clockMat = scr.material;
    for (const s of [-1, 1]) { const b = cyl(0.022, 0.03, std({ color: '#c0392b', metalness: 0.5, roughness: 0.4 }), s * 0.06, 0.115, 0, g, 14); b.rotation.x = Math.PI / 2; } }
  // склянка води
    // проєктор (на краю тумбочки, біля подушки)
  { const g = new THREE.Group(); g.position.set(0.0, 0.56, -0.06); ns.add(g); S.projector = g;
    box(0.17, 0.08, 0.2, std({ color: '#d8dce4', roughness: 0.4 }), 0, 0.045, 0, g, 0.008); box(0.17, 0.012, 0.2, std({ color: '#3f7fc9' }), 0, 0.09, 0, g);
    const lens = cyl(0.032, 0.05, std({ color: '#2a2a30', roughness: 0.3, metalness: 0.4 }), 0.02, 0.045, 0.12, g, 18, 0.006); lens.rotation.x = Math.PI / 2;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), std({ color: '#000', emissive: '#fff4d8', emissiveIntensity: 0 })); glass.position.set(0.02, 0.045, 0.146); g.add(glass); S.lensMat = glass.material;
    const btn = cyl(0.014, 0.012, std({ color: '#d6453a' }), -0.05, 0.1, -0.05, g, 12); S.btn = btn; S.lens = glass;
    g.rotation.y = Math.atan2(0 - 0.68, 2.6 + 1.98); }
  // попкорн (тримає Мозок)
  { const g = new THREE.Group(); scene.add(g); S.popcorn = g; g.visible = false;
    const st = tex(cv(128, 32, (x) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f4f0e6' : '#d6453a'; x.fillRect(k * 16, 0, 16, 32); } }));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.09, 20, 1, true), std({ map: st, side: THREE.DoubleSide })); b.castShadow = true; g.add(b);
    const pm = std({ color: '#fff3c8', roughness: 0.9 }); for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.012 + rnd() * 0.006, 8, 6), pm); const a = rnd() * 7, r = rnd() * 0.035; p.position.set(Math.cos(a) * r, 0.045 + rnd() * 0.02, Math.sin(a) * r); g.add(p); }
    S.kernels = []; for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), pm); p.visible = false; scene.add(p); S.kernels.push(p); } }
  // екран: проєкція на стіну
  { const sc = cv(640, 480, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }); S.scrCanvas = sc; S.scrTex = tex(sc);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), std({ color: '#000000', emissive: '#ffffff', emissiveMap: S.scrTex, emissiveIntensity: 0, roughness: 1 })); m.position.set(0, 1.58, 2.595); m.rotation.y = Math.PI; W.add(m); S.scrMat = m.material; S.SCR = V3(0, 1.58, 2.595); }
  // стіл, стілець з одягом, полиця
  { const g = new THREE.Group(); g.position.set(1.3, 0, 2.2); W.add(g);
    box(0.9, 0.04, 0.55, wood, 0, 0.74, 0, g, 0.01); for (const [x, z] of [[-0.41, -0.24], [0.41, -0.24], [-0.41, 0.24], [0.41, 0.24]]) box(0.04, 0.72, 0.04, wood, x, 0.36, z, g, 0.008);
    const lp = new THREE.Group(); lp.position.set(-0.05, 0.76, 0.05); g.add(lp); box(0.34, 0.015, 0.24, std({ color: '#8a8e98', metalness: 0.5, roughness: 0.4 }), 0, 0.008, 0, lp, 0.006);
    const scr = box(0.34, 0.22, 0.01, std({ color: '#8a8e98', metalness: 0.5 }), 0, 0.12, 0.12, lp, 0.006); scr.rotation.x = -0.2;
    for (let i = 0; i < 5; i++) box(0.04 + rnd() * 0.02, 0.22 + rnd() * 0.06, 0.16, std({ color: PAL[i * 2] }), 0.3 + i * 0.05, 0.88, 0.1, g, 0.006);
    const ch = new THREE.Group(); ch.position.set(-0.1, 0, -0.55); ch.rotation.y = 0.4; g.add(ch);
    box(0.42, 0.04, 0.42, std({ color: '#3f7fc9' }), 0, 0.45, 0, ch, 0.01); box(0.42, 0.45, 0.04, std({ color: '#3f7fc9' }), 0, 0.7, -0.2, ch, 0.01); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.03, 0.45, 0.03, std({ color: '#2a2a30' }), x, 0.22, z, ch);
    const cloth = std({ color: '#d6453a', roughness: 1 }); const c1 = box(0.46, 0.08, 0.3, cloth, 0, 0.51, 0.02, ch, 0.008); c1.rotation.z = 0.1; const c2 = box(0.12, 0.5, 0.06, std({ color: '#4a5a7a', roughness: 1 }), 0.12, 0.66, -0.17, ch, 0.008); c2.rotation.z = -0.2; }
  { const g = new THREE.Group(); g.position.set(-1.2, 1.9, 2.48); W.add(g); box(1.0, 0.04, 0.24, wood, 0, 0, 0, g, 0.01);
    for (let i = 0; i < 9; i++) { const b = box(0.05 + rnd() * 0.03, 0.2 + rnd() * 0.08, 0.17, std({ color: PAL[(i * 3) % PAL.length] }), -0.4 + i * 0.08, 0.13, 0, g, 0.006); b.rotation.z = i === 8 ? 0.35 : 0; }
    const pot = cyl(0.06, 0.1, std({ color: '#c96a2a' }), -0.6, 0.07, 0, g, 14, 0.006); for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: '#4aa35a' })); l.scale.set(0.5, 1.2, 0.5); l.position.set(-0.6 + (i - 2) * 0.03, 0.2, 0); l.rotation.z = (i - 2) * 0.4; g.add(l); } }
  // шафа й двері праворуч, постери, килим
  box(0.6, 2.1, 1.2, std({ map: woodTex('#c8a070'), roughness: 0.6 }), 1.6, 1.05, -0.3, W, 0.014); box(0.02, 1.9, 0.01, std({ color: '#2a1d17' }), 1.295, 1.05, -0.3, W);
  for (const z of [-0.36, -0.24]) box(0.03, 0.16, 0.02, std({ color: '#d0b060', metalness: 0.6 }), 1.29, 1.1, z, W);
  { const d = box(0.05, 2.05, 0.86, std({ color: '#f4f0e6' }), 1.9, 1.025, 1.55, W, 0.012); const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), std({ color: '#d0b060', metalness: 0.6 })); k.position.set(1.86, 1.0, 1.25); W.add(k); }
  const poster = (txt, bg, fg, w, h, x, y, z, ry) => { const p = sign(txt, w, h, { bg, fg, border: '#2a1d17' }); p.position.set(x, y, z); p.rotation.y = ry; W.add(p); };
  poster('КОСМОС', '#2a2a5a', '#f2d43a', 0.5, 0.7, -1.0, 1.75, -2.195, 0); poster('★', '#d6453a', '#ffffff', 0.36, 0.36, 0.75, 1.35, -2.195, 0); poster('ГОЛ!', '#4aa35a', '#ffffff', 0.5, 0.36, 1.895, 1.65, 0.8, -Math.PI / 2);
  { const r = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), std({ map: rugTex(), roughness: 1 })); r.rotation.x = -Math.PI / 2; r.scale.set(1, 1.4, 1); r.position.set(0.75, 0.004, -0.6); r.receiveShadow = true; W.add(r); }
  // тапки
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), std({ color: '#e86a9a' })); t.scale.set(0.05, 0.035, 0.12); t.position.set(0.55 + s * 0.07, 0.03, -0.75); t.rotation.y = s * 0.2; t.castShadow = true; W.add(t); }
  // стельовий світильник
  { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, 7, 0, 1.6), std({ color: '#f4f0e6', emissive: '#ffe6c0', emissiveIntensity: 0, side: THREE.DoubleSide })); sh.position.set(0, H - 0.02, 0.2); sh.rotation.x = Math.PI; W.add(sh); S.ceilMat = sh.material; }
  return S;
}
