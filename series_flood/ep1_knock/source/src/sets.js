// Декорації «Три удари»: підвал-сховище, двері зі щілиною й засувом, сходи назовні, попіл, картка «Далі буде» (§4).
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

// ---------- текстури підвалу ----------
const concreteTex = (base = '#8a8a86', k = 1) => tex(cv(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 40 + rnd() * 120); g.addColorStop(0, `rgba(50,46,40,${0.12 * k})`); g.addColorStop(1, 'rgba(50,46,40,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.strokeStyle = 'rgba(40,38,34,0.25)'; x.lineWidth = 2; for (let r = 1; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 128); x.lineTo(w, r * 128 + (rnd() - 0.5) * 6); x.stroke(); }
  for (let i = 0; i < 5; i++) { x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (rnd() - 0.5) * 50; py += rnd() * 30; x.lineTo(px, py); } x.stroke(); }
  noise(x, w, h, 26000, 0.3, ['#3a3832', '#b0aca4']); }), 2, 1);
const metalDoorTex = () => tex(cv(256, 512, (x, w, h) => { x.fillStyle = '#4a5a4a'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.25, ['#2a3428', '#6a7a68']);
  for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 10 + rnd() * 40); g.addColorStop(0, 'rgba(140,70,30,0.55)'); g.addColorStop(1, 'rgba(140,70,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.strokeStyle = 'rgba(20,24,20,0.6)'; x.lineWidth = 4; x.strokeRect(20, 20, w - 40, h - 40); x.strokeRect(36, 290, w - 72, h - 330); }), 1, 1);
const crateTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#9a7a4a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) { x.fillStyle = `hsl(${30 + rnd() * 6},${30 + rnd() * 10}%,${38 + rnd() * 8}%)`; x.fillRect(0, r * 64 + 2, w, 60); }
  x.fillStyle = 'rgba(30,20,10,0.6)'; for (let r = 0; r <= 4; r++) x.fillRect(0, r * 64 - 2, w, 4); x.fillStyle = '#2a2a2a'; x.font = '900 30px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('ВОДА', w / 2, 150); noise(x, w, h, 4000, 0.2, ['#000', '#fff']); }), 1, 1);
const mattressTex = (c1, c2) => tex(cv(256, 256, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; for (let k = 0; k < w; k += 32) x.fillRect(k, 0, 12, h); noise(x, w, h, 5000, 0.18, ['#000', '#fff']); }), 2, 2);
const blanketTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#5a6a8a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.14)'; for (let k = 0; k < w; k += 40) { x.fillRect(k, 0, 8, h); x.fillRect(0, k, w, 8); } noise(x, w, h, 5000, 0.2, ['#000', '#fff']); }), 2, 2);
const ashTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#8e8c88'; x.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 30 + rnd() * 80); g.addColorStop(0, 'rgba(200,198,192,0.4)'); g.addColorStop(1, 'rgba(200,198,192,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } noise(x, w, h, 20000, 0.3, ['#55534e', '#c8c6c0']); }), 4, 4);
const drawTex = () => tex(cv(256, 192, (x, w, h) => { x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, w, h); x.lineWidth = 7; x.lineCap = 'round';
  x.fillStyle = '#f2d43a'; x.beginPath(); x.arc(206, 44, 26, 0, 7); x.fill(); x.fillStyle = '#4aa35a'; x.fillRect(0, 150, w, 42);
  const fig = (px, s, col) => { x.strokeStyle = col; x.beginPath(); x.arc(px, 150 - 70 * s, 14 * s, 0, 7); x.stroke(); x.beginPath(); x.moveTo(px, 150 - 56 * s); x.lineTo(px, 150 - 22 * s); x.moveTo(px - 18 * s, 150 - 44 * s); x.lineTo(px + 18 * s, 150 - 44 * s); x.moveTo(px, 150 - 22 * s); x.lineTo(px - 12 * s, 150); x.moveTo(px, 150 - 22 * s); x.lineTo(px + 12 * s, 150); x.stroke(); };
  fig(50, 1.2, '#b4602a'); fig(95, 1.1, '#7a8290'); fig(135, 0.9, '#5a6a3a'); fig(168, 0.65, '#e8b83a'); x.fillStyle = '#2a3a7a'; x.font = '900 22px Inter, sans-serif'; x.fillText('МИ', 18, 34); }), 1, 1);

// ---------- побудова ----------
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(2.2, 2.2, 2.0), fog: false, depthWrite: false })); moonSpr.scale.setScalar(160); moonSpr.position.set(600, 1500, -3200); scene.add(moonSpr);
  S.moon = [moonSpr];
  const ash = std({ map: ashTex(), roughness: 1 }), conc = std({ map: concreteTex(), roughness: 0.95 }), concD = std({ map: concreteTex('#6e6c68', 1.3), roughness: 0.95 });
  const H = 2.4, BZ = -3.0;                                                // висота підвалу, задня стіна
  // підлога, стеля, стіни
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), std({ map: concreteTex('#7a7670', 1.2), roughness: 0.9 })); floor.material.map.repeat.set(3, 3); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.4); floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.4), concD); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -0.4); scene.add(ceil);
  const DOOR = [0.9, 1.8, 0, 2.0], WIN = [-1.7, -0.6, 1.85, 2.28];
  const bw = wallWithHoles(5.2, H, 0.24, [DOOR, WIN], conc); bw.position.set(0, 0, BZ - 0.12); scene.add(bw);
  box(0.2, H, 5.4, conc, -2.6, H / 2, -0.4, scene); box(0.2, H, 5.4, conc, 2.6, H / 2, -0.4, scene); box(5.2, H, 0.2, conc, 0, H / 2, 2.3, scene);
  // труби під стелею, лампочка без світла
  const pipe = std({ color: '#6a5a4a', metalness: 0.6, roughness: 0.5 });
  for (const [z, r] of [[-2.7, 0.06], [-2.45, 0.04]]) cyl(r, 5.2, pipe, 0, H - 0.14, z, scene, 14, 0.008).rotation.z = Math.PI / 2;
  cyl(0.05, 2.2, pipe, 2.42, H - 1.1, -2.2, scene, 14, 0.008);
  cyl(0.004, 0.4, std({ color: '#222' }), 0.3, H - 0.2, -1.0, scene, 6); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), std({ color: '#d8d4c8', roughness: 0.2 })); bulb.position.set(0.3, H - 0.42, -1.0); scene.add(bulb);
  // віконце під стелею з ґратами
  { const g = new THREE.Group(); g.position.set((WIN[0] + WIN[1]) / 2, (WIN[2] + WIN[3]) / 2, BZ); scene.add(g); const fr = std({ color: '#3a3a36', metalness: 0.5, roughness: 0.6 });
    const w = WIN[1] - WIN[0], h = WIN[3] - WIN[2]; box(w + 0.06, 0.04, 0.06, fr, 0, h / 2, 0, g, 0.01); box(w + 0.06, 0.04, 0.06, fr, 0, -h / 2, 0, g, 0.01);
    for (let i = 0; i <= 6; i++) cyl(0.01, h, fr, -w / 2 + i * w / 6, 0, 0, g, 8); S.winGlass = box(w, h, 0.01, std({ color: '#a8b0b8', transparent: true, opacity: 0.18, roughness: 0.1 }), 0, 0, -0.05, g); }
  S.WIN = V3((WIN[0] + WIN[1]) / 2, (WIN[2] + WIN[3]) / 2, BZ);
  // назовні: земля на рівні вікна, приямок і сходи до дверей, руїни
  const og = new THREE.Group(); scene.add(og);
  box(3.6, 1.95, 6, concD, -1.0, 0.975, BZ - 3.24, og); const top1 = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6), ash); top1.rotation.x = -Math.PI / 2; top1.position.set(-1.0, 1.952, BZ - 3.24); og.add(top1);
  box(0.24, 2.2, 3.0, concD, 2.0, 1.1, BZ - 1.6, og); box(1.1, 0.02, 1.0, ash, 1.35, 0.01, BZ - 0.62, og);
  for (let i = 0; i < 10; i++) { const st = box(1.1, 0.2, 0.32, concD, 1.35, 0.1 + i * 0.2, BZ - 1.25 - i * 0.3, og); st.scale.y = 1; box(1.1, 0.012, 0.3, ash, 1.35, 0.205 + i * 0.2, BZ - 1.25 - i * 0.3, og); }
  box(1.1, 2.1, 4, concD, 1.35, -0.85 + 2.0, BZ - 4.9, og);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), ash); far.material = std({ map: ashTex(), roughness: 1 }); far.material.map.repeat.set(60, 60); far.rotation.x = -Math.PI / 2; far.position.set(0, 1.94, -200); scene.add(far);
  S.ruinMat = std({ color: '#4a4a50', roughness: 1 });
  for (const [x, z, w, h, d] of [[-8, -22, 6, 9, 5], [4, -30, 8, 14, 6], [14, -26, 5, 7, 5], [-18, -34, 9, 18, 7], [24, -40, 10, 12, 8], [-3, -48, 7, 20, 6]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), S.ruinMat); b.position.set(x, 1.94 + h / 2, z); b.rotation.y = rnd() * 0.3; scene.add(b);
    const n = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, h * 0.3, d * 0.6), S.ruinMat); n.position.set(x + w * 0.2, 1.94 + h + h * 0.1, z); n.rotation.z = 0.3; scene.add(n); }
  // двері: шарнір на x=0.9; щілина-оглядове віконце; засув
  S.door = new THREE.Group(); S.door.position.set(DOOR[0], 0, BZ + 0.02); scene.add(S.door);
  { const dm = std({ map: metalDoorTex(), metalness: 0.45, roughness: 0.55 }), dw = DOOR[1] - DOOR[0];
    const panel = wallWithHoles(dw, 2.0, 0.06, [[-0.16, 0.16, 1.42, 1.52]], dm); panel.position.set(dw / 2, 0, 0); S.door.add(panel);
    const rim = std({ color: '#2a302a', metalness: 0.6, roughness: 0.4 }); for (const y of [1.405, 1.535]) box(0.36, 0.02, 0.09, rim, dw / 2, y, 0, S.door); for (const x of [-0.17, 0.17]) box(0.02, 0.15, 0.09, rim, dw / 2 + x, 1.47, 0, S.door);
    for (const y of [0.3, 1.7]) box(0.08, 0.12, 0.1, rim, 0.02, y, 0, S.door);
    box(0.04, 0.16, 0.1, rim, dw - 0.1, 1.0, 0.05, S.door);
    // засув: скоби на дверях і на рамі + рухомий брусок
    for (const x of [dw - 0.32, dw - 0.16]) box(0.03, 0.08, 0.06, rim, x, 1.12, 0.05, S.door);
    S.bolt = box(0.36, 0.035, 0.035, std({ color: '#9aa0a4', metalness: 0.8, roughness: 0.3 }), dw - 0.1, 1.12, 0.07, S.door, 0.006); S.BOLT0 = dw - 0.1;
    box(0.05, 0.1, 0.08, rim, dw + 0.06, 1.12, 0.06, S.door); }
  S.SLOT = V3(1.35, 1.47, BZ); S.DOORC = V3(1.35, 1.0, BZ);
  { const fr = std({ color: '#2a302a', metalness: 0.5, roughness: 0.5 }); box(0.06, 2.06, 0.3, fr, DOOR[0] - 0.03, 1.03, BZ, scene); box(0.06, 2.06, 0.3, fr, DOOR[1] + 0.03, 1.03, BZ, scene); box(1.0, 0.06, 0.3, fr, 1.35, 2.03, BZ, scene); }
  // матрац мами вздовж лівої стіни + ковдра
  { const p = std({ map: crateTex(), roughness: 0.9 }); box(0.9, 0.14, 2.0, p, -2.0, 0.07, -1.3, scene, 0.01);
    box(0.86, 0.14, 1.94, std({ map: mattressTex('#c8c0a8', 'rgba(120,140,170,0.35)'), roughness: 0.95 }), -2.0, 0.21, -1.3, scene, 0.01);
    S.momPillow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), std({ color: '#e8e2d4', roughness: 0.95 })); S.momPillow.scale.set(0.3, 0.07, 0.16); S.momPillow.position.set(-2.0, 0.33, -2.1); scene.add(S.momPillow);
    box(0.88, 0.05, 0.5, std({ map: blanketTex(), roughness: 0.95 }), -2.0, 0.305, -0.6, scene, 0.01); }
  // матрац Мії під віконцем
  { box(0.7, 0.12, 1.25, std({ map: mattressTex('#e8b8c8', 'rgba(255,255,255,0.3)'), roughness: 0.95 }), -0.9, 0.06, -2.3, scene, 0.01);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), std({ color: '#f4e8ec', roughness: 0.95 })); pl.scale.set(0.24, 0.06, 0.12); pl.position.set(-0.9, 0.16, -2.8); scene.add(pl); }
  // ведмедик
  S.teddy = new THREE.Group(); scene.add(S.teddy); { const b = std({ color: '#a8743a', roughness: 1 });
    const sp = (r, x, y, z, m = b) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.position.set(x, y, z); S.teddy.add(s); s.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 14, 10), inkMat)); return s; };
    sp(0.07, 0, 0.07, 0); sp(0.055, 0, 0.17, 0); sp(0.022, -0.04, 0.22, 0); sp(0.022, 0.04, 0.22, 0); sp(0.025, 0, 0.16, 0.045, std({ color: '#e8d0a8' })); sp(0.028, -0.07, 0.1, 0.02); sp(0.028, 0.07, 0.1, 0.02); sp(0.03, -0.04, 0.01, 0.03); sp(0.03, 0.04, 0.01, 0.03);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), std({ color: '#111' })); e.position.set(s * 0.02, 0.185, 0.05); S.teddy.add(e); } }
  S.teddy.position.set(-0.75, 0.18, -2.25);
  // ящик-стіл зі свічкою, ящик-стілець
  const crate = std({ map: crateTex(), roughness: 0.85 });
  box(0.55, 0.42, 0.4, crate, 0.15, 0.21, -1.5, scene, 0.012); box(0.4, 0.34, 0.35, crate, 0.55, 0.17, -0.85, scene, 0.012);
  S.CANDLE = V3(0.05, 0.42, -1.48);
  cyl(0.06, 0.012, std({ color: '#9aa0a4', metalness: 0.7, roughness: 0.3 }), S.CANDLE.x, 0.426, S.CANDLE.z, scene, 20);
  S.candle = cyl(0.025, 0.1, std({ color: '#f4ecd8', roughness: 0.6 }), S.CANDLE.x, 0.48, S.CANDLE.z, scene, 16, 0.006);
  S.flameMat = std({ color: '#ffd890', emissive: '#ffb050', emissiveIntensity: 6 }); S.flame = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), S.flameMat); S.flame.scale.set(1, 2.2, 1); S.flame.position.set(S.CANDLE.x, 0.555, S.CANDLE.z); scene.add(S.flame);
  S.FLAME = V3(S.CANDLE.x, 0.56, S.CANDLE.z);
  // на столі: банка, кружка, малюнок Мії
  cyl(0.035, 0.09, std({ color: '#c96a2a', metalness: 0.5, roughness: 0.4 }), 0.3, 0.465, -1.58, scene, 16, 0.005); cyl(0.04, 0.08, std({ color: '#3f7fc9', roughness: 0.5 }), 0.32, 0.46, -1.4, scene, 16, 0.005);
  { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32), std({ map: drawTex(), roughness: 0.8 })); d.position.set(-0.3, 1.3, BZ + 0.005); d.rotation.z = 0.04; scene.add(d); }
  // стелаж: консерви й бутлі з водою (2 повні, 3 порожні)
  const sh = std({ color: '#5a5e62', metalness: 0.5, roughness: 0.5 }), sx = 2.25, sz0 = -0.3;
  box(0.04, 1.7, 0.04, sh, sx - 0.15, 0.85, sz0 - 0.8, scene); box(0.04, 1.7, 0.04, sh, sx - 0.15, 0.85, sz0 + 0.8, scene); box(0.04, 1.7, 0.04, sh, sx + 0.15, 0.85, sz0 - 0.8, scene); box(0.04, 1.7, 0.04, sh, sx + 0.15, 0.85, sz0 + 0.8, scene);
  for (const y of [0.1, 0.7, 1.3]) box(0.34, 0.03, 1.64, sh, sx, y, sz0, scene);
  const can = std({ color: '#b8b0a0', metalness: 0.6, roughness: 0.35 }), canL = std({ color: '#d6453a', roughness: 0.5 });
  for (let i = 0; i < 7; i++) { cyl(0.04, 0.1, i % 3 ? can : canL, sx, 0.765, sz0 - 0.65 + i * 0.12, scene, 14, 0.004); if (i < 4) cyl(0.04, 0.1, can, sx, 1.365, sz0 - 0.3 + i * 0.12, scene, 14, 0.004); }
  const full = std({ color: '#7ab8d8', transparent: true, opacity: 0.75, roughness: 0.1 }), empty = std({ color: '#d8e4ea', transparent: true, opacity: 0.35, roughness: 0.1 });
  for (let i = 0; i < 5; i++) { const m = i < 2 ? full : empty; const j = cyl(0.11, 0.3, m, sx - 0.02, 0.265, sz0 - 0.6 + i * 0.28, scene, 18); cyl(0.03, 0.05, std({ color: '#2a6ad0' }), sx - 0.02, 0.44, sz0 - 0.6 + i * 0.28, scene, 10); if (i >= 2) j.rotation.z = i === 4 ? 1.4 : 0; if (i === 4) j.position.set(sx - 0.3, 0.11, sz0 + 0.55); }
  // рюкзак і каністра біля дверей
  { const b = box(0.3, 0.42, 0.18, std({ color: '#3a4a6a', roughness: 0.9 }), 0.55, 0.21, -2.65, scene, 0.012); b.rotation.y = 0.3; cyl(0.12, 0.36, std({ color: '#d6453a', roughness: 0.5 }), 1.95, 0.18, -2.6, scene, 16, 0.01); }
  // гачок із татовою шапкою, табличка «ВОДИ: 2»
  { const t = sign('ВОДИ: 2', 0.36, 0.14, { bg: '#e8e2d4', fg: '#8a1c1c' }); t.position.set(2.49, 1.55, -0.3); t.rotation.y = -Math.PI / 2; scene.add(t); }

  // ---------- картка «Далі буде» (canvas 720×1280) ----------
  S.cardCanvas = cv(720, 1280, (x) => { x.fillStyle = '#1c1c22'; x.fillRect(0, 0, 720, 1280); });
  S.cardTex = new THREE.CanvasTexture(S.cardCanvas); S.cardTex.colorSpace = THREE.SRGBColorSpace;
  S.cardMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: S.cardTex, emissiveIntensity: 0.95, map: S.cardTex, roughness: 1 });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), S.cardMat); S.CARD = V3(0, 1.6, 30); card.position.copy(S.CARD); card.rotation.y = Math.PI; scene.add(card);
  return S;
}
