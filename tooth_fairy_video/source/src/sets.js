// Декорації «Зубна фея»: клас, спальня Соні, мамин офіс, вітальня з кухнею, фінальна картка (§4).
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

const pinkWallTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#f4c4d0'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.22)'; for (let k = 0; k < w; k += 64) x.fillRect(k, 0, 20, h);
  for (let i = 0; i < 18; i++) { const px = (i % 6) * 85 + 42, py = Math.floor(i / 6) * 170 + 60 + (i % 2) * 85; x.save(); x.translate(px, py); x.beginPath(); x.moveTo(0, 9); x.bezierCurveTo(-20, -6, -9, -20, 0, -9); x.bezierCurveTo(9, -20, 20, -6, 0, 9); x.fillStyle = 'rgba(220,90,140,0.35)'; x.fill(); x.restore(); }
  noise(x, w, h, 5000, 0.1, ['#000', '#fff']); }), 5, 2);
const giftTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#9a5ad8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = i % 2 ? '#f2d43a' : '#ffffff'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 6 + rnd() * 6, 0, 7); x.fill(); } }));
const linoTex = () => tex(cv(512, 512, (x, w, h) => { x.fillStyle = '#c8b48a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? 'rgba(120,90,50,0.12)' : 'rgba(255,255,255,0.06)'; x.fillRect(c * 64, r * 64, 64, 64); } noise(x, w, h, 9000, 0.15, ['#000', '#fff']); }), 4, 4);
const drawingTex = (k) => tex(cv(256, 192, (x, w, h) => { x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, w, h); x.lineWidth = 8; x.lineCap = 'round';
  if (k === 0) { x.fillStyle = '#f2d43a'; x.beginPath(); x.arc(200, 45, 28, 0, 7); x.fill(); x.fillStyle = '#4aa35a'; x.fillRect(0, 150, w, 42); x.fillStyle = '#d6453a'; x.fillRect(60, 90, 80, 60); x.beginPath(); x.moveTo(50, 92); x.lineTo(100, 50); x.lineTo(150, 92); x.fill(); }
  else { x.strokeStyle = '#e86a9a'; x.beginPath(); x.arc(90, 80, 34, 0, 7); x.stroke(); x.strokeStyle = '#3f7fc9'; x.beginPath(); x.moveTo(90, 114); x.lineTo(90, 170); x.moveTo(60, 135); x.lineTo(120, 135); x.stroke(); x.strokeStyle = '#2fb5b0'; x.beginPath(); x.arc(180, 100, 26, 0, 7); x.stroke(); x.beginPath(); x.moveTo(180, 126); x.lineTo(180, 170); x.stroke(); } }), 1, 1);
const sofaTex = () => tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#4a6a9a'; x.fillRect(0, 0, w, h); noise(x, w, h, 8000, 0.18, ['#000', '#fff']); }), 2, 2);

// мала ялинка/кущ за вікном
function tree(parent, x, z, s = 1) { cyl(0.08 * s, 1.2 * s, std({ color: '#6a4a2a' }), x, 0.6 * s, z, parent, 8); const c = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 14, 10), std({ color: '#4a8a4a', roughness: 1 })); c.position.set(x, 1.6 * s, z); parent.add(c); }
function city(scene, list, mat, side) { for (const [x, z, w, h, d] of list) { const b = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), [mat, mat, side, side, mat, mat]); b.position.set(x, h / 2 - 6, z); scene.add(b); } }
// подарунок: коробка з бантом
function giftBox(parent) {
  const g = new THREE.Group(); parent.add(g);
  box(0.2, 0.12, 0.16, std({ map: giftTex(), roughness: 0.5 }), 0, 0.06, 0, g, 0.008);
  const rib = std({ color: '#f2d43a', metalness: 0.3, roughness: 0.35 });
  box(0.205, 0.125, 0.03, rib, 0, 0.06, 0, g); box(0.03, 0.125, 0.165, rib, 0, 0.06, 0, g);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 8, 16), rib); b.position.set(s * 0.028, 0.135, 0); b.rotation.set(0, 0, s * 0.5); b.scale.set(1, 0.7, 1); g.add(b); }
  return g;
}
// зуб: молочний зубчик
function toothMesh(parent) { const g = new THREE.Group(); parent.add(g); const m = std({ color: '#fbfaf4', roughness: 0.3 });
  const c = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m); c.scale.set(0.012, 0.011, 0.01); c.position.y = 0.012; g.add(c);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.014, 8), m); r.position.set(s * 0.005, 0.0, 0); r.rotation.x = Math.PI; g.add(r); } return g; }

// ---------- побудова ----------
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(140); moonSpr.position.set(-3000, 1590, 1060); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(800); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), std({ color: '#3a4a3a', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -6, 0); scene.add(ground);
  S.winMat = std({ color: '#2a2e3e', emissive: '#ffffff', emissiveMap: cityWinTex(), emissiveIntensity: 1.6, roughness: 0.9 });
  city(scene, [[-14, -6, 5, 22, 5], [-13, 1.5, 4, 16, 4], [-18, 6, 6, 26, 5], [-22, -12, 7, 30, 6], [-11, 8, 3, 12, 3], [-26, 0, 8, 34, 8],
    [15, -11, 4, 16, 4], [19, -15, 7, 28, 6], [24, -12, 5, 20, 5], [12, -40, 8, 34, 7], [2, -20, 6, 26, 6]], S.winMat, S.bldMat = std({ color: '#1a1e2e' }));
  const H = 2.7, white = std({ color: '#f4f0e6', roughness: 0.6 }), wood = std({ map: woodTex('#8a5a3a'), roughness: 0.6 });
  const room = (g, wallMat, floorMat, holesL, holesB, frontCol) => {          // кімната 3.8×4.8: стіни, підлога, стеля, плінтуси
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.8), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.2); floor.receiveShadow = true; g.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.8), std({ color: '#e8e4dc' })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 0.2); g.add(ceil);
    const bw = wallWithHoles(3.8, H, 0.08, holesB || [], wallMat); bw.position.set(0, 0, -2.24); g.add(bw);
    const lw = wallWithHoles(4.8, H, 0.08, holesL || [], wallMat); lw.rotation.y = Math.PI / 2; lw.position.set(-1.94, 0, 0.2); g.add(lw);
    box(0.08, H, 4.8, wallMat, 1.94, H / 2, 0.2, g); box(3.8, H, 0.08, std({ color: frontCol, roughness: 0.95 }), 0, H / 2, 2.64, g);
    for (const [x, z, ry, l] of [[0, -2.19, 0, 3.8], [-1.89, 0.2, Math.PI / 2, 4.8], [1.89, 0.2, Math.PI / 2, 4.8]]) { const sk = box(l, 0.09, 0.02, std({ color: '#f4f0e6' }), x, 0.045, z, g); sk.rotation.y = ry; }
  };
  const winFrame = (g, len, y0, y1, side) => {                            // рама вікна в стіні (вздовж локальної осі)
    const t = new THREE.Group(); g.add(t); box(0.1, 0.06, len + 0.02, white, 0, y0, 0, t, 0.012); box(0.1, 0.06, len + 0.02, white, 0, y1, 0, t, 0.012);
    box(0.1, y1 - y0, 0.06, white, 0, (y0 + y1) / 2, -len / 2, t, 0.012); box(0.1, y1 - y0, 0.06, white, 0, (y0 + y1) / 2, len / 2, t, 0.012); box(0.05, y1 - y0, 0.04, white, 0, (y0 + y1) / 2, 0, t);
    box(0.24, 0.04, len + 0.2, white, 0.08 * side, y0 - 0.03, 0, t, 0.01); return t; };

  // ===== 1. спальня Соні (0,0,0) =====
  const W = new THREE.Group(); scene.add(W); S.W = W;
  room(W, std({ map: pinkWallTex(), color: '#ffffff', roughness: 0.9 }), std({ map: plankTex(), color: '#c89a6a', roughness: 0.7 }), [[-0.3, 1.2, 0.95, 2.25]], [], '#a88aa6');
  { const g = new THREE.Group(); g.position.set(-1.9, 0, -0.25); W.add(g); winFrame(g, 1.5, 0.95, 2.25, 1); box(0.05, 0.04, 1.5, white, 0, 1.75, 0, g);
    const cur = std({ map: paperTex('#f2a0b8', 'rgba(255,255,255,0.25)'), roughness: 0.95 }); cur.map.repeat.set(1, 1);
    S.curtains = [box(0.08, 1.75, 0.42, cur, 0.12, 1.45, -1.0, g, 0.01), box(0.08, 1.75, 0.42, cur, 0.12, 1.45, 1.0, g, 0.01)];
    cyl(0.018, 2.5, std({ color: '#f4f0e6' }), 0.16, 2.38, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) box(0.08, 0.45, 0.05, white, 0.12, 0.5, -0.5 + i * 0.125, g, 0.008); }
  S.BWIN = V3(-1.9, 1.7, -0.25);                                          // центр вікна спальні
  const bwood = std({ map: woodTex('#f0e0c8'), roughness: 0.6 });
  const bed = new THREE.Group(); bed.position.set(-0.2, 0, -1.1); W.add(bed); S.bed = bed;
  box(1.16, 0.3, 2.1, bwood, 0, 0.2, 0, bed, 0.012); box(1.1, 0.2, 2.02, std({ color: '#f4f0e6' }), 0, 0.45, 0, bed, 0.01);
  box(1.26, 1.08, 0.08, bwood, 0, 0.54, -1.08, bed, 0.012); box(1.26, 0.62, 0.07, bwood, 0, 0.31, 1.07, bed, 0.012);
  { const hs = sign('★', 0.5, 0.36, { bg: '#e86a9a', fg: '#ffffff' }); hs.position.set(0, 0.8, -1.035); bed.add(hs); }
  for (const s of [-1, 1]) { cyl(0.05, 1.14, bwood, s * 0.6, 0.57, -1.08, bed, 14, 0.01); cyl(0.045, 0.7, bwood, s * 0.6, 0.35, 1.07, bed, 14, 0.01); const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), std({ color: '#e86a9a' })); k.position.set(s * 0.6, 1.17, -1.08); bed.add(k); }
  const pillowGeo = new THREE.SphereGeometry(1, 24, 14), pmat = std({ color: '#fdf0f4', roughness: 0.95 });
  S.pillowBack = new THREE.Mesh(pillowGeo, pmat); S.pillowBack.scale.set(0.42, 0.11, 0.22); S.pillowBack.position.set(-0.2, 0.78, -2.02); S.pillowBack.rotation.x = 0.9; S.pillowBack.castShadow = S.pillowBack.receiveShadow = true; W.add(S.pillowBack);
  S.pillow = new THREE.Mesh(pillowGeo, pmat); S.pillow.scale.set(0.42, 0.09, 0.2); S.pillow.position.set(-0.2, 0.62, -1.82); S.pillow.rotation.x = 0.25; S.pillow.castShadow = S.pillow.receiveShadow = true; W.add(S.pillow);
  { const po = new THREE.Mesh(pillowGeo, inkMat); po.scale.setScalar(1.03); S.pillow.add(po); const po2 = new THREE.Mesh(pillowGeo, inkMat); po2.scale.setScalar(1.03); S.pillowBack.add(po2); }
  const quilt = std({ map: quiltTex(), roughness: 0.95 });
  S.blanket = box(1.16, 0.12, 1.36, quilt, -0.2, 0.6, -0.74, W, 0.012); S.blanket.rotation.x = -0.05;
  S.flap = new THREE.Group(); S.flap.position.set(-0.2, 0.69, -1.41); W.add(S.flap);
  { const q2 = std({ map: quiltTex(), roughness: 0.95 }); box(1.18, 0.05, 0.3, [q2, q2, q2, std({ color: '#f8f6f0' }), q2, q2], 0, 0.035, 0.15, S.flap, 0.01); box(1.19, 0.06, 0.12, std({ color: '#f8f6f0', roughness: 0.9 }), 0, 0.04, 0.02, S.flap, 0.01); }
  // тумбочка, лампа, будильник
  const ns = new THREE.Group(); ns.position.set(0.68, 0, -1.92); W.add(ns); S.ns = ns; S.NS_TOP = 0.56;
  box(0.5, 0.56, 0.4, std({ map: woodTex('#f0e0c8'), roughness: 0.6 }), 0, 0.28, 0, ns, 0.012); box(0.42, 0.18, 0.02, std({ color: '#e86a9a' }), 0, 0.38, 0.205, ns, 0.008);
  { const g = new THREE.Group(); g.position.set(0.16, 0.56, -0.12); ns.add(g);
    cyl(0.07, 0.03, std({ color: '#e86a9a' }), 0, 0.015, 0, g, 18, 0.008); cyl(0.012, 0.26, std({ color: '#d0d4da', metalness: 0.6 }), 0, 0.15, 0, g, 8);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.14, 20, 1, true), std({ color: '#f2d48a', side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 0 })); sh.position.y = 0.3; sh.castShadow = true; g.add(sh); S.lampShade = sh.material; S.LAMP = V3(0.68 + 0.16, 0.56 + 0.3, -1.92 - 0.12); }
  { const g = new THREE.Group(); g.position.set(-0.08, 0.56, 0.06); g.rotation.y = -0.35; ns.add(g); S.clock = g;
    box(0.2, 0.1, 0.08, std({ color: '#f4f0e6', roughness: 0.5 }), 0, 0.05, 0, g, 0.008);
    const cc = cv(256, 112, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }); S.clockCanvas = cc; S.clockTex = tex(cc);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.074), std({ color: '#000000', emissive: '#ffffff', emissiveMap: S.clockTex, emissiveIntensity: 2.2, roughness: 0.4 })); scr.position.set(0, 0.05, 0.041); g.add(scr); S.clockMat = scr.material; }
  // подарунок і зуб (ховаються/з'являються в main)
  S.gift = giftBox(scene); S.gift.visible = false; S.tooth = toothMesh(scene); S.tooth.visible = false;
  // стіл, стілець, полиця з іграшками, шафа, двері, килим, постери
  { const g = new THREE.Group(); g.position.set(1.3, 0, 2.2); W.add(g);
    box(0.9, 0.04, 0.55, bwood, 0, 0.6, 0, g, 0.01); for (const [x, z] of [[-0.41, -0.24], [0.41, -0.24], [-0.41, 0.24], [0.41, 0.24]]) box(0.04, 0.58, 0.04, bwood, x, 0.29, z, g, 0.008);
    for (let i = 0; i < 5; i++) box(0.04 + rnd() * 0.02, 0.2 + rnd() * 0.06, 0.16, std({ color: PAL[i * 2] }), 0.3 + i * 0.05, 0.73, 0.1, g, 0.006);
    for (let i = 0; i < 6; i++) { const c = cyl(0.01, 0.16, std({ color: PAL[i] }), -0.2 + i * 0.03, 0.7, -0.1, g, 8); c.rotation.z = 0.2 * (i - 3); } }
  { const g = new THREE.Group(); g.position.set(-1.2, 1.9, 2.48); W.add(g); box(1.0, 0.04, 0.24, bwood, 0, 0, 0, g, 0.01);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), std({ color: PAL[(i * 3) % PAL.length] })); b.position.set(-0.36 + i * 0.18, 0.09, 0); b.scale.set(1, 1.2, 1); g.add(b);
      const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), b.material); h2.position.set(-0.36 + i * 0.18, 0.2, 0); g.add(h2); } }
  box(0.6, 2.1, 1.2, std({ map: woodTex('#f0e0c8'), roughness: 0.6 }), 1.6, 1.05, -0.3, W, 0.014); box(0.02, 1.9, 0.01, std({ color: '#2a1d17' }), 1.295, 1.05, -0.3, W);
  for (const z of [-0.36, -0.24]) box(0.03, 0.16, 0.02, std({ color: '#d0b060', metalness: 0.6 }), 1.29, 1.1, z, W);
  { box(0.05, 2.05, 0.86, std({ color: '#f4f0e6' }), 1.9, 1.025, 1.55, W, 0.012); const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), std({ color: '#d0b060', metalness: 0.6 })); k.position.set(1.86, 1.0, 1.25); W.add(k); }
  const poster = (txt, bg, fg, w, h, x, y, z, ry, par = W) => { const p = sign(txt, w, h, { bg, fg, border: '#2a1d17' }); p.position.set(x, y, z); p.rotation.y = ry; par.add(p); return p; };
  poster('ЄДИНОРІГ', '#9a5ad8', '#f2d43a', 0.6, 0.4, -1.0, 1.75, -2.195, 0); poster('♥', '#e86a9a', '#ffffff', 0.36, 0.36, 0.75, 1.4, -2.195, 0);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), std({ map: drawingTex(0) })); p.position.set(1.895, 1.55, 0.6); p.rotation.y = -Math.PI / 2; W.add(p); }
  { const r = new THREE.Mesh(new THREE.CircleGeometry(0.6, 40), std({ map: rugTex(), roughness: 1 })); r.rotation.x = -Math.PI / 2; r.scale.set(1, 1.4, 1); r.position.set(0.75, 0.004, -0.6); r.receiveShadow = true; W.add(r); }
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), std({ color: '#f6a8c8' })); t.scale.set(0.04, 0.03, 0.09); t.position.set(0.5 + s * 0.06, 0.03, -0.75); t.rotation.y = s * 0.2; t.castShadow = true; W.add(t); }
  { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, 7, 0, 1.6), std({ color: '#f4f0e6', emissive: '#ffe6c0', emissiveIntensity: 0, side: THREE.DoubleSide })); sh.position.set(0, H - 0.02, 0.2); sh.rotation.x = Math.PI; W.add(sh); S.ceilMat = sh.material; }

  // ===== 2. клас (0,0,12): дошка на задній стіні, вікно ліворуч =====
  const CL = new THREE.Group(); CL.position.set(0, 0, 12); scene.add(CL); S.CL = CL;
  room(CL, std({ map: wallTex('#e8dca8'), roughness: 0.9 }), std({ map: linoTex(), roughness: 0.8 }), [[-1.4, 1.4, 0.9, 2.3]], [], '#c8bc90');
  { const g = new THREE.Group(); g.position.set(-1.9, 0, 0.2); CL.add(g); winFrame(g, 2.8, 0.9, 2.3, 1); box(0.05, 0.04, 2.8, white, 0, 1.75, 0, g); }
  for (const [x, z, s] of [[-7, -2, 1.3], [-8, 2, 1.1], [-9, 5, 1.4], [-6.5, 6, 1.0]]) tree(CL, x, z, s);
  { const gr = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), std({ color: '#6aa05a', roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(-9, -0.02, 1); CL.add(gr); }
  { const bc = cv(1024, 512, (x, w, h) => { x.fillStyle = '#2f5a44'; x.fillRect(0, 0, w, h); noise(x, w, h, 6000, 0.2, ['#fff', '#000']); x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = '700 72px "DejaVu Serif", serif'; x.textAlign = 'left';
      x.fillText('11 грудня', 60, 110); x.fillText('Класна робота', 60, 220); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 6;
      x.save(); x.translate(780, 300); x.beginPath(); x.moveTo(-60, -70); x.quadraticCurveTo(0, -110, 60, -70); x.quadraticCurveTo(70, 20, 30, 90); x.lineTo(10, 20); x.lineTo(-10, 20); x.lineTo(-30, 90); x.quadraticCurveTo(-70, 20, -60, -70); x.stroke();
      x.font = '900 120px Inter, sans-serif'; x.fillText('?', 100, 40); x.restore(); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), std({ map: tex(bc), roughness: 0.9 })); b.position.set(0.2, 1.5, -2.19); CL.add(b); box(2.1, 1.1, 0.03, std({ map: woodTex('#7a5434') }), 0.2, 1.5, -2.215, CL, 0.01); box(2.0, 0.05, 0.1, std({ map: woodTex('#7a5434') }), 0.2, 0.95, -2.15, CL, 0.006); }
  poster('АБВГҐД', '#f4f0e6', '#d6453a', 0.9, 0.3, 0.2, 2.3, -2.19, 0, CL); poster('1-Б', '#3f7fc9', '#ffffff', 0.4, 0.3, 1.9 - 0.01, 1.7, -0.6, -Math.PI / 2, CL);
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), std({ map: drawingTex(1) })); p.position.set(1.895, 1.6, 0.2); p.rotation.y = -Math.PI / 2; CL.add(p); }
  const desk = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); CL.add(g); box(1.1, 0.04, 0.5, std({ map: woodTex('#c8a070') }), 0, 0.64, 0, g, 0.01); for (const s of [-1, 1]) box(0.04, 0.62, 0.45, std({ color: '#3f7fc9', metalness: 0.3 }), s * 0.5, 0.31, 0, g, 0.006);
    box(0.24, 0.02, 0.17, std({ color: PAL[(x * 7 | 0) & 7] }), -0.2, 0.67, 0.05, g, 0.004); return g; };
  desk(-0.9, -0.6); desk(0.9, -0.6); desk(-0.9, 0.7);
  { const bag = box(0.3, 0.34, 0.14, std({ color: '#e86a9a' }), 1.3, 0.17, 0.3, CL, 0.01); bag.rotation.y = -0.4; }

  // ===== 3. вітальня з кухнею (8,0,0) =====
  const LV = new THREE.Group(); LV.position.set(8, 0, 0); scene.add(LV); S.LV = LV;
  room(LV, std({ map: wallTex('#d8e4d0'), roughness: 0.9 }), std({ map: plankTex(), color: '#b08a60', roughness: 0.7 }), [[0.7, 1.6, 0, 2.1]], [[0.8, 1.7, 1.05, 2.15]], '#8a9a8a');
  { const g = new THREE.Group(); g.position.set(1.25, 0, -2.24); g.rotation.y = Math.PI / 2; LV.add(g); winFrame(g, 0.9, 1.05, 2.15, -1); }
  S.KWIN = V3(9.25, 1.6, -2.24);                                          // кухонне вікно (світові)
  // вхідні двері ліворуч (відчиняються)
  { const pv = new THREE.Group(); pv.position.set(-1.92, 0, -1.4); LV.add(pv); S.door = pv; const d = box(0.05, 2.08, 0.9, std({ map: woodTex('#8a5a3a'), roughness: 0.6 }), 0, 1.04, 0.45, pv, 0.01);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), std({ color: '#d0b060', metalness: 0.6 })); k.position.set(0.05, 1.0, 0.8); pv.add(k);
    box(0.1, 2.14, 0.06, white, 0, 1.07, -0.02, LV, 0.008).position.set(-1.9, 1.07, -1.43); box(0.1, 2.14, 0.06, white, 0, 1.07, 0, LV, 0.008).position.set(-1.9, 1.07, -0.47); box(0.1, 0.06, 1.0, white, -1.9, 2.12, -0.95, LV, 0.008);
    const out = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), std({ color: '#3a3a44', emissive: '#ffe0a8', emissiveIntensity: 0.2 })); out.position.set(-2.2, 1.1, -0.95); out.rotation.y = Math.PI / 2; LV.add(out); S.hallMat = out.material; }
  // вішак
  box(0.5, 0.05, 0.08, wood, -1.88, 1.75, 0.4, LV, 0.006).rotation.y = Math.PI / 2;
  // диван біля задньої стіни ліворуч
  const sofa = new THREE.Group(); sofa.position.set(-0.6, 0, -1.75); LV.add(sofa); const sm = std({ map: sofaTex(), roughness: 0.95 });
  box(1.8, 0.42, 0.8, sm, 0, 0.21, 0, sofa, 0.012); box(1.8, 0.55, 0.22, sm, 0, 0.62, -0.32, sofa, 0.012); for (const s of [-1, 1]) box(0.2, 0.62, 0.8, sm, s * 0.86, 0.31, 0, sofa, 0.012);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), std({ color: s < 0 ? '#f2d43a' : '#e86a9a' })); c.scale.set(0.17, 0.15, 0.06); c.position.set(s * 0.62, 0.62, -0.17); c.rotation.z = s * 0.3; sofa.add(c); }
  S.SEAT = V3(8 - 0.6, 0.42, -1.6);
  // журнальний столик, торшер, годинник, телевізор
  box(0.9, 0.04, 0.5, wood, -0.6, 0.4, -0.75, LV, 0.01); for (const [x, z] of [[-1.0, -0.95], [-0.2, -0.95], [-1.0, -0.55], [-0.2, -0.55]]) box(0.04, 0.38, 0.04, wood, x, 0.19, z, LV);
  { cyl(0.012, 1.5, std({ color: '#2a2a30' }), -1.65, 0.75, -1.9, LV, 8); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.24, 20, 1, true), std({ color: '#f2e0b0', side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 0 })); sh.position.set(-1.65, 1.55, -1.9); LV.add(sh); S.floorShade = sh.material; S.FLOOR = V3(8 - 1.65, 1.5, -1.9); }
  { const wc = cv(256, 256, (x, w, h) => { x.fillStyle = '#fbf8f0'; x.beginPath(); x.arc(128, 128, 120, 0, 7); x.fill(); x.lineWidth = 10; x.strokeStyle = INK; x.stroke(); x.fillStyle = INK; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.fillRect(128 + Math.cos(a) * 100 - 5, 128 + Math.sin(a) * 100 - 5, 10, 10); } });
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), std({ map: tex(wc) })); f.position.set(-0.6, 1.85, -2.19); LV.add(f);
    const hand = (l, w) => { const pv = new THREE.Group(); pv.position.set(-0.6, 1.85, -2.18); LV.add(pv); const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.005), std({ color: INK })); m.position.y = l / 2; pv.add(m); return pv; };
    S.clockH = hand(0.08, 0.016); S.clockM = hand(0.12, 0.01); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), std({ map: drawingTex(0) })); p.position.set(0.2, 1.6, -2.19); LV.add(p); }
  // кухня праворуч: шафки під вікном, кавоварка, холодильник з малюнками
  const cab = std({ color: '#f4f0e6', roughness: 0.5 }), top = std({ color: '#7a6a5a', roughness: 0.4 });
  box(1.4, 0.86, 0.6, cab, 1.2, 0.43, -1.92, LV, 0.01); box(1.44, 0.04, 0.64, top, 1.2, 0.88, -1.92, LV, 0.008);
  for (const x of [0.75, 1.2, 1.65]) box(0.02, 0.6, 0.01, std({ color: '#c8c4bc' }), x, 0.45, -1.615, LV);
  box(0.6, 0.5, 0.34, cab, 0.6, 2.3, -2.02, LV, 0.01);
  { const g = new THREE.Group(); g.position.set(0.7, 0.9, -1.98); LV.add(g); box(0.18, 0.3, 0.2, std({ color: '#2a2a30', metalness: 0.4, roughness: 0.4 }), 0, 0.15, 0, g, 0.008); cyl(0.05, 0.08, std({ color: '#d0d4da', metalness: 0.6 }), 0, 0.05, 0.12, g, 14);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.01, 10), std({ color: '#000', emissive: '#40ff80', emissiveIntensity: 3 })); led.position.set(0.05, 0.24, 0.101); g.add(led); }
  for (const [x, c] of [[1.55, '#d6453a'], [1.7, '#f2d43a']]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), std({ color: c })); f.position.set(x, 0.95, -1.95); LV.add(f); }
  { const fr = box(0.7, 1.9, 0.65, std({ color: '#e8eef6', metalness: 0.2, roughness: 0.35 }), 1.55, 0.95, -0.9, LV, 0.012); box(0.02, 0.02, 0.6, std({ color: '#888' }), 1.2, 1.25, -0.9, LV);
    for (const [k, z, y] of [[0, -1.05, 1.5], [1, -0.72, 1.1]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.21), std({ map: drawingTex(k) })); p.position.set(1.195, y, z); p.rotation.y = -Math.PI / 2; LV.add(p); } }
  // ноутбук (екран — світиться) і сумка
  { const g = new THREE.Group(); scene.add(g); S.laptop = g; box(0.34, 0.015, 0.24, std({ color: '#8a8e98', metalness: 0.5, roughness: 0.4 }), 0, 0.008, 0, g, 0.006);
    const lid = new THREE.Group(); lid.position.set(0, 0.015, -0.12); g.add(lid); S.lapLid = lid; box(0.34, 0.22, 0.01, std({ color: '#8a8e98', metalness: 0.5 }), 0, 0.11, 0, lid, 0.006);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), std({ color: '#000', emissive: '#bcd8ff', emissiveIntensity: 1.2 })); sc.position.set(0, 0.11, 0.006); lid.add(sc); S.lapMat = sc.material; }
  S.bag = box(0.34, 0.26, 0.12, std({ color: '#7a3a2a', roughness: 0.5 }), 0, 0, 0, scene, 0.01);
  S.mug = new THREE.Group(); scene.add(S.mug); { cyl(0.04, 0.1, std({ color: '#f4f0e6', roughness: 0.4 }), 0, 0.05, 0, S.mug, 18, 0.005); const h = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 14), std({ color: '#f4f0e6' })); h.position.set(0.05, 0.05, 0); S.mug.add(h);
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), std({ color: '#4a2a14', roughness: 0.2 })); c.rotation.x = -Math.PI / 2; c.position.y = 0.09; S.mug.add(c); }

  // ===== 4. мамин офіс (16,0,0): велике вікно на нічне місто =====
  const OF = new THREE.Group(); OF.position.set(16, 0, 0); scene.add(OF); S.OF = OF;
  room(OF, std({ map: wallTex('#c8ccd4'), roughness: 0.9 }), std({ color: '#5a6070', roughness: 0.95 }), [], [[-1.5, 1.5, 0.7, 2.4]], '#8a8e98');
  { const g = new THREE.Group(); g.position.set(0, 0, -2.24); g.rotation.y = Math.PI / 2; OF.add(g); winFrame(g, 3.0, 0.7, 2.4, -1); }
  { const g = new THREE.Group(); g.position.set(0, 0, -0.6); OF.add(g); box(1.6, 0.04, 0.75, std({ color: '#e8e4dc' }), 0, 0.74, 0, g, 0.01); for (const s of [-1, 1]) box(0.04, 0.72, 0.7, std({ color: '#2a2a30' }), s * 0.76, 0.36, 0, g, 0.006);
    box(1.5, 0.5, 0.02, std({ color: '#3a3a44' }), 0, 0.45, 0.34, g, 0.006);
    for (const [x, n] of [[-0.6, 9], [-0.42, 6], [0.55, 11], [0.38, 5]]) for (let i = 0; i < n; i++) { const p = box(0.26, 0.012, 0.32, std({ color: i % 3 ? '#fbfaf4' : '#f2e8c8' }), x + (rnd() - 0.5) * 0.02, 0.766 + i * 0.013, 0.08 + (rnd() - 0.5) * 0.02, g); p.rotation.y = (rnd() - 0.5) * 0.2; }
    const mg = new THREE.Group(); mg.position.set(-0.45, 0.76, -0.1); mg.rotation.y = Math.PI - 0.6; g.add(mg);
    box(0.6, 0.36, 0.03, std({ color: '#2a2a30', metalness: 0.4 }), 0, 0.34, 0, mg, 0.008); cyl(0.02, 0.18, std({ color: '#2a2a30' }), 0, 0.09, -0.02, mg, 8);
    const ms = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), std({ color: '#000', emissive: '#ffffff', emissiveMap: tex(cv(256, 160, (x, w, h) => { x.fillStyle = '#e8f0ff'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f7fc9'; x.fillRect(0, 0, w, 18); for (let i = 0; i < 9; i++) { x.fillStyle = i % 3 ? '#9aa6b8' : '#d6453a'; x.fillRect(16, 32 + i * 13, 80 + rnd() * 140, 7); } })), emissiveIntensity: 1.3 }));
    ms.position.set(0, 0.34, 0.016); mg.add(ms); S.monMat = ms.material;
    const lp = new THREE.Group(); lp.position.set(0.66, 0.76, -0.15); g.add(lp); cyl(0.06, 0.02, std({ color: '#2a2a30' }), 0, 0.01, 0, lp, 14); const arm = cyl(0.01, 0.4, std({ color: '#2a2a30' }), 0.0, 0.2, 0, lp, 6); arm.rotation.z = 0.25;
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 16, 1, true), std({ color: '#2a2a30', side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 0.6 })); sh.position.set(-0.08, 0.4, 0.04); lp.add(sh); S.ofShade = sh.material;
    S.OFLAMP = V3(16 + 0.58, 0.76 + 0.32, -0.6 - 0.11);
    cyl(0.04, 0.1, std({ color: '#d6453a' }), 0.22, 0.81, 0.15, g, 14, 0.005); }
  { const ch = new THREE.Group(); ch.position.set(0.1, 0, -1.4); OF.add(ch); box(0.5, 0.08, 0.5, std({ color: '#2a2a30' }), 0, 0.5, 0, ch, 0.008); box(0.5, 0.7, 0.08, std({ color: '#2a2a30' }), 0, 0.95, -0.24, ch, 0.008); cyl(0.03, 0.46, std({ color: '#888', metalness: 0.6 }), 0, 0.23, 0, ch, 8); }
  { const pl = new THREE.Group(); pl.position.set(1.5, 0, -1.8); OF.add(pl); cyl(0.16, 0.36, std({ color: '#c96a2a' }), 0, 0.18, 0, pl, 14, 0.008); for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std({ color: '#3a7a3a' })); l.scale.set(0.5, 1.6, 0.5); l.position.set((i - 3) * 0.05, 0.6, 0); l.rotation.z = (i - 3) * 0.3; pl.add(l); } }
  S.OFSEAT = V3(16.1, 0.54, -1.4);

  // ===== 5. фінальна картка: подяка авторці історії (0,1.5,-30) =====
  { const c = cv(720, 1280, () => {}); S.cardCanvas = c; S.cardTex = tex(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), std({ color: '#000', emissive: '#ffffff', emissiveMap: S.cardTex, emissiveIntensity: 1.0, roughness: 1 })); m.position.set(0, 1.6, -30); scene.add(m); S.cardMat = m.material; S.CARD = V3(0, 1.6, -30); }
  return S;
}
