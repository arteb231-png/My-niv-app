// Декорації «Чашка кави»: кухня й вітальня в одній квартирі, осінній парк, картка-питання (§4).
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

// ---------- текстури квартири ----------
const plasterTex = (base, rx = 3) => tex(cv(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { const g = x.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, 60 + rnd() * 100); g.addColorStop(0, 'rgba(120,100,80,0.06)'); g.addColorStop(1, 'rgba(120,100,80,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  noise(x, w, h, 9000, 0.1, ['#6a6050', '#ffffff']); }), rx, 1);
const parquetTex = () => tex(cv(512, 512, (x, w, h) => { for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { x.fillStyle = `hsl(${26 + rnd() * 8},${36 + rnd() * 10}%,${40 + rnd() * 10}%)`; x.fillRect(c * 128 + (r % 2) * 64, r * 32, 126, 30); }
  for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(60,30,10,${0.08 + rnd() * 0.12})`; x.lineWidth = 1; const py = rnd() * h; x.beginPath(); x.moveTo(rnd() * w, py); x.lineTo(rnd() * w, py + (rnd() - 0.5) * 4); x.stroke(); }
  noise(x, w, h, 6000, 0.15, ['#000', '#fff']); }), 4, 4);
const tileWTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#e8eef0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,140,150,0.6)'; x.lineWidth = 3; for (let k = 0; k <= 256; k += 32) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.moveTo(0, k); x.lineTo(w, k); x.stroke(); } noise(x, w, h, 2000, 0.08, ['#000', '#fff']); }), 6, 2);
const sofaTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#5a7a8a'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.22, ['#3a5a6a', '#8aaaba']); }), 2, 2);
const leafGroundTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#5a6a38'; x.fillRect(0, 0, w, h); noise(x, w, h, 16000, 0.35, ['#3a4a22', '#7a8a4a']);
  const cols = ['#c8642a', '#e09a32', '#a8442a', '#d8b040', '#8a5a2a']; for (let i = 0; i < 260; i++) { x.save(); x.translate(rnd() * w, rnd() * h); x.rotate(rnd() * 7); x.fillStyle = cols[(rnd() * cols.length) | 0]; x.beginPath(); x.ellipse(0, 0, 7 + rnd() * 6, 4 + rnd() * 3, 0, 0, 7); x.fill(); x.restore(); } }), 14, 14);
const pathTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#a89a86'; x.fillRect(0, 0, w, h); noise(x, w, h, 14000, 0.4, ['#6a5e50', '#d8ccb8']);
  const cols = ['#c8642a', '#e09a32', '#a8442a']; for (let i = 0; i < 40; i++) { x.save(); x.translate(rnd() * w, rnd() * h); x.rotate(rnd() * 7); x.fillStyle = cols[(rnd() * 3) | 0]; x.beginPath(); x.ellipse(0, 0, 6, 3.5, 0, 0, 7); x.fill(); x.restore(); } }), 1, 10);
const artTex = () => tex(cv(384, 256, (x, w, h) => { x.fillStyle = '#efe6d6'; x.fillRect(0, 0, w, h); const cols = ['#d88a5a', '#5a8aa8', '#e8c46a', '#8aa878'];
  for (let i = 0; i < 7; i++) { x.globalAlpha = 0.8; x.fillStyle = cols[i % 4]; x.beginPath(); x.arc(40 + rnd() * 300, 40 + rnd() * 170, 30 + rnd() * 60, 0, 7); x.fill(); } x.globalAlpha = 1; }), 1, 1);
// весільне фото: двоє усміхнених, вінок і квіти
const photoTex = () => tex(cv(320, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bcd8ee'); g.addColorStop(1, '#f4e8d8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#8ab878'; x.fillRect(0, 190, w, 66); x.lineWidth = 5; x.strokeStyle = INK;
  const fig = (px, body, hair, dress) => { x.fillStyle = body; x.beginPath(); x.ellipse(px, 200, dress ? 50 : 42, 70, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fbf6ee'; x.beginPath(); x.arc(px, 100, 34, 0, 7); x.fill(); x.stroke(); x.fillStyle = hair; x.beginPath(); x.arc(px, 88, 34, Math.PI, 0); x.fill();
    x.beginPath(); x.arc(px, 106, 14, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); x.fillStyle = INK; for (const s of [-1, 1]) { x.beginPath(); x.arc(px + s * 12, 98, 3.5, 0, 7); x.fill(); } };
  fig(115, '#2c3d5e', '#2e2018', false); fig(205, '#ffffff', '#3a2418', true);
  for (let i = 0; i < 7; i++) { x.fillStyle = ['#e8463a', '#f4c430', '#e86a9a'][i % 3]; x.beginPath(); x.arc(178 + i * 9, 66 - Math.sin(i / 6 * Math.PI) * 8, 7, 0, 7); x.fill(); }
  x.fillStyle = '#f4f0e6'; for (const [px, py] of [[160, 170], [172, 162], [166, 178]]) { x.beginPath(); x.arc(px, py, 8, 0, 7); x.fill(); } }), 1, 1);

// ---------- календар і телефон (canvas, перемальовуються в main) ----------
export const MONTHS = ['ЖОВТЕНЬ', 'ЛИСТОПАД', 'ГРУДЕНЬ', 'СІЧЕНЬ', 'ЛЮТИЙ', 'БЕРЕЗЕНЬ', 'КВІТЕНЬ', 'ТРАВЕНЬ', 'ЧЕРВЕНЬ', 'ЛИПЕНЬ', 'СЕРПЕНЬ', 'ВЕРЕСЕНЬ', 'ЖОВТЕНЬ'];
export function drawCalendar(c, m, mark) {
  const x = c.getContext('2d'), w = c.width, h = c.height; x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#fbf8f2'; x.fillRect(0, 0, w, h); x.fillStyle = m % 2 ? '#3f7fc9' : '#d6453a'; x.fillRect(0, 0, w, 78);
  x.fillStyle = '#ffffff'; x.font = '900 40px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(MONTHS[m], w / 2, 42);
  x.fillStyle = '#2a2a2a'; x.font = '900 22px Inter, sans-serif';
  for (let d = 0; d < 31; d++) { const r = Math.floor((d + 2) / 7), cc = (d + 2) % 7, px = 22 + cc * 36, py = 112 + r * 44; x.fillStyle = cc > 4 ? '#c0392b' : '#3a3a3a'; x.fillText(String(d + 1), px, py);
    if (mark && d === 16) { x.strokeStyle = '#d6453a'; x.lineWidth = 6; x.beginPath(); x.ellipse(px, py, 22, 19, 0.1, 0, 7); x.stroke(); } }
  if (mark) { x.fillStyle = '#d6453a'; x.font = '900 30px Inter, sans-serif'; x.fillText('РІК', w / 2, h - 30); }
}
export function drawPhone(c, mode, k = 1) {
  const x = c.getContext('2d'), w = c.width, h = c.height; x.setTransform(1, 0, 0, 1, 0, 0);
  if (mode === 'off') { x.fillStyle = '#0c0d10'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.06)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.6, 0); x.lineTo(0, h * 0.5); x.fill(); return; }
  const g = x.createLinearGradient(0, 0, w, h); if (mode === 'msg') { g.addColorStop(0, '#1a2448'); g.addColorStop(1, '#3a2a5a'); } else { g.addColorStop(0, '#4a7aa8'); g.addColorStop(1, '#e8a878'); }
  x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 64px Inter, sans-serif'; x.fillText(mode === 'msg' ? '02:14' : '08:10', w / 2, 90);
  if (mode === 'msg') { x.globalAlpha = k; x.fillStyle = 'rgba(255,255,255,0.88)'; x.beginPath(); x.roundRect(14, 170, w - 28, 112, 18); x.fill();
    x.fillStyle = '#d6453a'; x.beginPath(); x.arc(46, 204, 16, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.font = '900 18px Inter, sans-serif'; x.fillText('♥', 46, 205);
    x.textAlign = 'left'; x.fillStyle = '#1a1a1a'; x.font = '900 20px Inter, sans-serif'; x.fillText('Нове повідомлення', 72, 202); x.font = '900 24px Inter, sans-serif'; x.fillText('Сумую. Коли знову? ❤', 26, 250); x.globalAlpha = 1; }
}

// ---------- побудова ----------
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(2.2, 2.2, 2.0), fog: false, depthWrite: false })); moonSpr.scale.setScalar(160); moonSpr.position.set(-900, 1300, -3200); scene.add(moonSpr);
  S.moon = [moonSpr];
  const H = 2.7, BZ = -3.0;
  // ---------- квартира ----------
  const wallK = std({ map: plasterTex('#e8dcc4'), roughness: 0.95 }), wallL = std({ map: plasterTex('#c9d4c8'), roughness: 0.95 }), white = std({ color: '#f2efe8', roughness: 0.6 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.6), std({ map: parquetTex(), roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.2); floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 5.6), std({ color: '#f4f0e8', roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -0.2); scene.add(ceil);
  const WIN = [-2.3, -1.0, 0.95, 2.25];
  { const bwK = wallWithHoles(3.1, H, 0.2, [[WIN[0] + 1.55, WIN[1] + 1.55, WIN[2], WIN[3]]], wallK); bwK.position.set(-1.55, 0, BZ - 0.1); scene.add(bwK); }
  box(3.1, H, 0.2, wallL, 1.55, H / 2, BZ - 0.1, scene);
  box(0.2, H, 5.6, wallK, -3.1, H / 2, -0.2, scene); box(0.2, H, 5.6, wallL, 3.1, H / 2, -0.2, scene);
  for (const [x, w] of [[-1.55, 3.1], [1.55, 3.1]]) box(w, 0.08, 0.03, white, x, 0.04, BZ + 0.015, scene);           // плінтус
  // вікно: рама, підвіконня, вазон
  { const g = new THREE.Group(); g.position.set((WIN[0] + WIN[1]) / 2, (WIN[2] + WIN[3]) / 2, BZ); scene.add(g); const w = WIN[1] - WIN[0], h = WIN[3] - WIN[2];
    for (const s of [-1, 1]) { box(0.06, h, 0.1, white, s * w / 2, 0, 0, g, 0.008); box(w, 0.06, 0.1, white, 0, s * h / 2, 0, g, 0.008); } box(0.04, h, 0.06, white, 0, 0, 0, g, 0.006); box(w, 0.04, 0.06, white, 0, h * 0.18, 0, g, 0.006);
    box(w + 0.2, 0.04, 0.24, white, 0, -h / 2 - 0.02, 0.1, g, 0.008);
    S.winGlass = box(w, h, 0.01, std({ color: '#c8dcec', transparent: true, opacity: 0.12, roughness: 0.05 }), 0, 0, -0.02, g);
    const pot = cyl(0.07, 0.12, std({ color: '#c8643a', roughness: 0.8 }), -0.4, -h / 2 + 0.06, 0.1, g, 16, 0.006);
    for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: '#4a8a4a', roughness: 0.8 })); l.scale.set(0.6, 1.4, 0.4); l.position.set(-0.4 + (i - 3) * 0.025, -h / 2 + 0.2 + (i % 2) * 0.04, 0.1); l.rotation.z = (i - 3) * 0.25; g.add(l); } }
  S.WIN = V3((WIN[0] + WIN[1]) / 2, (WIN[2] + WIN[3]) / 2, BZ);
  // фіранки
  for (const s of [-1, 1]) { const c = box(0.22, 1.55, 0.04, std({ color: '#f4ead8', roughness: 1, transparent: true, opacity: 0.92 }), (WIN[0] + WIN[1]) / 2 + s * 0.8, 1.62, BZ + 0.1, scene); c.castShadow = false; }
  // за вікном: будинки, дерева, небо
  { const bm = [std({ color: '#b8b0a4', roughness: 1 }), std({ color: '#a4aab4', roughness: 1 }), std({ color: '#c8b8a0', roughness: 1 })];
    for (const [x, z, w, h, d, k] of [[-6, -18, 6, 14, 5, 0], [2, -24, 8, 20, 6, 1], [-14, -26, 7, 11, 6, 2], [9, -20, 6, 9, 5, 2], [-3, -34, 9, 26, 7, 1]]) box(w, h, d, bm[k], x, h / 2 - 6, z, scene);
    const tree = std({ color: '#c87a32', roughness: 1 }); for (const [x, z, r] of [[-2.2, -9, 1.6], [0.5, -11, 2.0], [-4.5, -10, 1.8]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), tree); s.position.set(x, 0.3, z); scene.add(s); } }
  // ---- кухня: шафки вздовж лівої стіни, холодильник, кавоварка ----
  { const cab = std({ color: '#8aa594', roughness: 0.55 }), top = std({ map: woodTex('#9a6a3e'), roughness: 0.5 }), hnd = std({ color: '#d8d4cc', metalness: 0.8, roughness: 0.3 });
    box(0.6, 0.88, 2.4, cab, -2.7, 0.44, -1.75, scene, 0.01); box(0.64, 0.04, 2.44, top, -2.7, 0.9, -1.75, scene, 0.008);
    for (let i = 0; i < 4; i++) { const z = -2.8 + i * 0.6 + 0.3; box(0.01, 0.8, 0.56, cab, -2.395, 0.44, z, scene); box(0.02, 0.02, 0.14, hnd, -2.385, 0.78, z, scene); }
    box(0.35, 0.7, 2.4, cab, -2.825, 1.85, -1.75, scene, 0.01); for (let i = 0; i < 4; i++) box(0.02, 0.14, 0.02, hnd, -2.645, 1.6, -2.8 + i * 0.6 + 0.48, scene);
    const tl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.58), std({ map: tileWTex(), roughness: 0.3 })); tl.rotation.y = Math.PI / 2; tl.position.set(-2.995, 1.21, -1.75); scene.add(tl);
    S.fridge = box(0.66, 1.9, 0.64, std({ color: '#e4e6e8', metalness: 0.3, roughness: 0.35 }), -2.68, 0.95, -0.2, scene, 0.012); box(0.02, 0.5, 0.03, hnd, -2.33, 1.2, -0.42, scene);
    const mach = std({ color: '#2a2c30', metalness: 0.5, roughness: 0.4 }); box(0.3, 0.38, 0.3, mach, -2.72, 1.11, -1.3, scene, 0.008); box(0.12, 0.04, 0.12, std({ color: '#888c90', metalness: 0.8, roughness: 0.3 }), -2.62, 0.94, -1.3, scene);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), std({ color: '#40ff60', emissive: '#40ff60', emissiveIntensity: 3 })); led.position.set(-2.565, 1.22, -1.3); scene.add(led);
    // банки, дошка, чайник
    cyl(0.09, 0.2, std({ color: '#d8d4cc', metalness: 0.7, roughness: 0.25 }), -2.72, 1.02, -2.3, scene, 18, 0.008); box(0.03, 0.34, 0.24, std({ map: woodTex('#b4844e') }), -2.95, 1.09, -2.0, scene, 0.006);
    for (const [z, c] of [[-0.8, '#d6453a'], [-0.92, '#f2d43a'], [-1.04, '#4aa35a']]) cyl(0.045, 0.14, std({ color: c, roughness: 0.5 }), -2.8, 0.99, z, scene, 14, 0.005); }
  // ---- кухонний стіл і стільці, лампа над столом ----
  const TBL = V3(-1.4, 0.75, -1.75); S.TBL = TBL;
  { const wd = std({ map: woodTex('#a8784a'), roughness: 0.55 }); box(1.15, 0.045, 0.78, wd, TBL.x, 0.73, TBL.z, scene, 0.01);
    for (const [dx, dz] of [[-0.5, -0.33], [0.5, -0.33], [-0.5, 0.33], [0.5, 0.33]]) box(0.05, 0.71, 0.05, wd, TBL.x + dx, 0.355, TBL.z + dz, scene, 0.006);
    const cl = box(0.9, 0.006, 0.5, std({ map: clothTex(), roughness: 0.9 }), TBL.x, 0.755, TBL.z, scene); cl.castShadow = false;
    const ch = std({ color: '#3a3a40', roughness: 0.6 }), seat = std({ color: '#d8b46a', roughness: 0.8 });
    const chair = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); box(0.42, 0.04, 0.42, seat, 0, 0.46, 0, g, 0.008);
      for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.03, 0.46, 0.03, ch, a, 0.23, b, g); box(0.42, 0.42, 0.03, ch, 0, 0.7, -0.2, g, 0.006); return g; };
    S.chairK = chair(TBL.x, TBL.z - 0.55, 0); S.chairA = chair(TBL.x - 0.78, TBL.z + 0.05, Math.PI / 2);
    cyl(0.005, 0.5, std({ color: '#222' }), TBL.x, H - 0.25, TBL.z, scene, 6);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 24, 1, true), std({ color: '#2a4a5a', roughness: 0.6, side: THREE.DoubleSide })); sh.position.set(TBL.x, H - 0.55, TBL.z); scene.add(sh);
    S.bulbMat = std({ color: '#fff4d8', emissive: '#ffd890', emissiveIntensity: 0 }); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), S.bulbMat); bl.position.set(TBL.x, H - 0.64, TBL.z); scene.add(bl);
    S.PEND = V3(TBL.x, H - 0.7, TBL.z);
    // ключі біля телефона
    const key = std({ color: '#c8a84a', metalness: 0.8, roughness: 0.3 }); cyl(0.022, 0.004, key, TBL.x + 0.42, 0.76, TBL.z + 0.12, scene, 14); box(0.05, 0.004, 0.014, key, TBL.x + 0.46, 0.76, TBL.z + 0.14, scene); }
  // ---- чашка (рухома група) і пара над нею ----
  S.cup = new THREE.Group(); scene.add(S.cup);
  { const cer = std({ color: '#f4f0e8', roughness: 0.3 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.095, 24, 1, true), cer); body.position.y = 0.0475; body.material.side = THREE.DoubleSide; S.cup.add(body);
    body.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.043, 0.1, 24, 1, true), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })));
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.006, 24), cer); bot.position.y = 0.003; S.cup.add(bot);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0462, 0.0432, 0.018, 24, 1, true), std({ color: '#d6453a', roughness: 0.4 })); stripe.position.y = 0.06; S.cup.add(stripe);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 10, 20, Math.PI * 1.2), cer); hd.position.set(0.05, 0.05, 0); hd.rotation.z = -Math.PI * 0.6; S.cup.add(hd);
    S.coffee = new THREE.Mesh(new THREE.CircleGeometry(0.042, 24), std({ color: '#4a2a16', roughness: 0.15 })); S.coffee.rotation.x = -Math.PI / 2; S.coffee.position.y = 0.082; S.cup.add(S.coffee);
    const sau = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.01, 28), cer); sau.position.y = -0.002; S.saucer = sau; S.cup.add(sau); }
  S.steam = []; for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(1.2), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.06); scene.add(s); S.steam.push(s); }
  // ---- телефон (екран — canvas) ----
  S.phoneCanvas = cv(256, 512, (x) => { x.fillStyle = '#0c0d10'; x.fillRect(0, 0, 256, 512); }); S.phoneTex = new THREE.CanvasTexture(S.phoneCanvas); S.phoneTex.colorSpace = THREE.SRGBColorSpace;
  S.phone = new THREE.Group(); scene.add(S.phone);
  { box(0.076, 0.008, 0.156, std({ color: '#1a1a1e', metalness: 0.6, roughness: 0.35 }), 0, 0.004, 0, S.phone, 0.004);
    S.screenMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: S.phoneTex, emissiveIntensity: 1, map: S.phoneTex, roughness: 0.2 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.144), S.screenMat); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0085; S.phone.add(scr); }
  // ---- календар і весільне фото на стіні між кухнею й вітальнею ----
  S.calCanvas = cv(256, 340, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 340); }); S.calTex = new THREE.CanvasTexture(S.calCanvas); S.calTex.colorSpace = THREE.SRGBColorSpace;
  S.CAL = V3(-0.45, 1.55, BZ + 0.012); { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.45), std({ map: S.calTex, roughness: 0.8 })); m.position.copy(S.CAL); scene.add(m); S.calPage = m;
    box(0.36, 0.03, 0.02, std({ color: '#8a8a8a', metalness: 0.7, roughness: 0.3 }), S.CAL.x, S.CAL.y + 0.23, BZ + 0.015, scene); }
  S.PHOTO = V3(0.32, 1.68, BZ + 0.02); { const fr = std({ color: '#c8a46a', roughness: 0.5 }); box(0.52, 0.43, 0.03, fr, S.PHOTO.x, S.PHOTO.y, BZ + 0.015, scene, 0.008);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.35), std({ map: photoTex(), roughness: 0.4 })); p.position.copy(S.PHOTO).add(V3(0, 0, 0.018)); scene.add(p); }
  // ---- вітальня: диван, столик, торшер, полиця, килим, картина ----
  const SOFA = V3(1.75, 0, -2.5); S.SOFA = SOFA;
  { const sm = std({ map: sofaTex(), roughness: 0.95 }); box(2.0, 0.42, 0.9, sm, SOFA.x, 0.21, SOFA.z, scene, 0.012); box(2.0, 0.5, 0.22, sm, SOFA.x, 0.62, SOFA.z - 0.34, scene, 0.012);
    for (const s of [-1, 1]) box(0.2, 0.56, 0.9, sm, SOFA.x + s * 1.0, 0.33, SOFA.z, scene, 0.012);
    for (const s of [-1, 1]) box(0.88, 0.12, 0.66, std({ map: sofaTex(), roughness: 0.95, color: '#e8f0f4' }), SOFA.x + s * 0.46, 0.48, SOFA.z + 0.06, scene, 0.01);
    for (const [dx, c] of [[-0.75, '#e8a33a'], [0.78, '#d6453a']]) { const p = box(0.36, 0.34, 0.12, std({ color: c, roughness: 0.95 }), SOFA.x + dx, 0.68, SOFA.z - 0.18, scene, 0.01); p.rotation.z = dx * 0.12; }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), std({ map: rugTex(), roughness: 1 })); pl.rotation.x = -Math.PI / 2; pl.position.set(SOFA.x, 0.004, -1.5); pl.receiveShadow = true; scene.add(pl);
    const wd = std({ map: woodTex('#6a4a30'), roughness: 0.5 }); box(1.0, 0.04, 0.5, wd, SOFA.x, 0.42, -1.55, scene, 0.01); for (const [dx, dz] of [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]]) box(0.04, 0.4, 0.04, wd, SOFA.x + dx, 0.2, -1.55 + dz, scene);
    cyl(0.1, 0.03, std({ color: '#3f7fc9', roughness: 0.4 }), SOFA.x - 0.3, 0.455, -1.5, scene, 18, 0.006); for (let i = 0; i < 3; i++) box(0.22, 0.03, 0.16, std({ color: ['#d6453a', '#f2d43a', '#4aa35a'][i] }), SOFA.x + 0.25, 0.455 + i * 0.03, -1.6, scene, 0.005);
    // торшер
    const LAMP = V3(2.85, 0, -2.55); S.LAMP = V3(LAMP.x, 1.5, LAMP.z); const mt = std({ color: '#2a2a2a', metalness: 0.6, roughness: 0.4 });
    cyl(0.14, 0.03, mt, LAMP.x, 0.015, LAMP.z, scene, 20); cyl(0.012, 1.45, mt, LAMP.x, 0.73, LAMP.z, scene, 8);
    S.shadeMat = std({ color: '#f4e4c4', emissive: '#ffb860', emissiveIntensity: 0, roughness: 0.9, side: THREE.DoubleSide }); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 24, 1, true), S.shadeMat); sh.position.set(LAMP.x, 1.55, LAMP.z); scene.add(sh);
    // полиця з книжками на правій стіні
    const shm = std({ map: woodTex('#8a5a32'), roughness: 0.6 }); for (const y of [0.9, 1.3, 1.7]) { box(0.28, 0.03, 1.3, shm, 2.85, y, -0.6, scene, 0.008);
      let z = -1.2; while (z < 0.0) { const w = 0.03 + rnd() * 0.04, h = 0.2 + rnd() * 0.12; box(0.2, h, w, std({ color: PAL[(rnd() * PAL.length) | 0], roughness: 0.7 }), 2.86, y + 0.015 + h / 2, z + w / 2, scene); z += w + 0.004; } }
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.72), std({ map: artTex(), roughness: 0.7 })); art.position.set(SOFA.x, 1.65, BZ + 0.03); scene.add(art); box(1.16, 0.78, 0.02, std({ color: '#2a2a2a' }), SOFA.x, 1.65, BZ + 0.005, scene); }
  // ---------- парк (зсунутий по x) ----------
  const PX = 60; S.PX = PX;
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), std({ map: leafGroundTex(), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(PX, 0, -20); gr.receiveShadow = true; scene.add(gr);
    const pa = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 80), std({ map: pathTex(), roughness: 1 })); pa.material.map.repeat.set(1, 30); pa.rotation.x = -Math.PI / 2; pa.position.set(PX, 0.005, -20); pa.receiveShadow = true; scene.add(pa);
    const bark = std({ color: '#4a3424', roughness: 1 }), crowns = ['#d8742a', '#e8a838', '#b8442a', '#c8a03a', '#8a9a3a'].map((c) => std({ color: c, roughness: 0.95 }));
    const trees = []; for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, z = 8 - (i >> 1) * 2.4 - rnd() * 1.2, x = PX + side * (2.2 + rnd() * 4.5 + ((i >> 1) % 3) * 1.4); trees.push([x, z]); }
    for (let i = 0; i < 40; i++) trees.push([PX + (rnd() - 0.5) * 50, -30 - rnd() * 30]);
    for (const [x, z] of trees) { const h = 2.2 + rnd() * 1.6; cyl(0.12 + rnd() * 0.06, h, bark, x, h / 2, z, scene, 10, 0.01);
      for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), crowns[(rnd() * crowns.length) | 0]); const r = 0.9 + rnd() * 0.7; s.scale.set(r, r * 0.9, r); s.position.set(x + (rnd() - 0.5) * 1.0, h + 0.3 + rnd() * 0.8, z + (rnd() - 0.5) * 1.0); s.castShadow = true; scene.add(s); } }
    const bw = std({ map: woodTex('#9a6a3e'), roughness: 0.7 }), bm = std({ color: '#2a2a2a', metalness: 0.5, roughness: 0.5 });
    for (const [z, s] of [[-4, 1], [-12, -1], [3, -1]]) { const g = new THREE.Group(); g.position.set(PX + s * 1.6, 0, z); g.rotation.y = -s * Math.PI / 2; scene.add(g); for (let k = 0; k < 3; k++) box(1.5, 0.04, 0.1, bw, 0, 0.45, -0.12 + k * 0.12, g, 0.006); for (let k = 0; k < 2; k++) box(1.5, 0.08, 0.04, bw, 0, 0.65 + k * 0.14, -0.2, g, 0.006); for (const a of [-0.65, 0.65]) box(0.05, 0.45, 0.4, bm, a, 0.22, 0, g); }
    for (const z of [-1, -9, -17, 5]) { cyl(0.04, 3.0, bm, PX - 1.35, 1.5, z, scene, 10, 0.006); const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), std({ color: '#f4ecd8', roughness: 0.3 })); l.position.set(PX - 1.35, 3.05, z); scene.add(l); } }
  // ---------- картка-питання (canvas 720×1280) ----------
  S.cardCanvas = cv(720, 1280, (x) => { x.fillStyle = '#1c1c22'; x.fillRect(0, 0, 720, 1280); });
  S.cardTex = new THREE.CanvasTexture(S.cardCanvas); S.cardTex.colorSpace = THREE.SRGBColorSpace;
  S.cardMat = new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: S.cardTex, emissiveIntensity: 0.95, map: S.cardTex, roughness: 1 });
  const card = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), S.cardMat); S.CARD = V3(0, 1.6, 30); card.position.copy(S.CARD); card.rotation.y = Math.PI; scene.add(card);
  return S;
}
