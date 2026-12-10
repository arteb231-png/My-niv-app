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

export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(140); moonSpr.position.set(-3000, 1300, -900); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(800); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];
  const snowM = std({ map: snowTex2(), roughness: 0.95 }), darkWood = std({ map: woodTex('#5a3a22'), roughness: 0.7 }), lightWood = std({ map: woodTex('#a8784a'), roughness: 0.65 });
  const metal = std({ color: '#2a2a30', metalness: 0.6, roughness: 0.4 }), brass = std({ color: '#c9a050', metalness: 0.85, roughness: 0.3 }), white = std({ color: '#f6f2ea', roughness: 0.5 });
  const R = new THREE.Group(); scene.add(R); S.room = R;

  // ======================= ВУЛИЦЯ (x < −3.5) =======================
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), snowM); g.rotation.x = -Math.PI / 2; g.position.set(-20, -0.01, 0); g.receiveShadow = true; scene.add(g);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(6, 120), std({ map: (() => { const t = asphaltTex(); t.repeat.set(1.5, 40); return t; })(), roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.set(-8.6, 0.0, 0); road.receiveShadow = true; scene.add(road);
    box(0.25, 0.14, 120, std({ color: '#8a8a90' }), -5.55, 0.07, 0, scene);
    // ліхтарі вздовж тротуару
    S.lampMats = []; S.lampPos = [];
    for (let i = 0; i < 6; i++) { const z = -9 + i * 5.2, lp = new THREE.Group(); lp.position.set(-5.2, 0, z); scene.add(lp);
      cyl(0.05, 3.3, metal, 0, 1.65, 0, lp, 10); box(0.5, 0.05, 0.05, metal, -0.22, 3.28, 0, lp);
      const lm = std({ color: '#fff', emissive: '#ffc070', emissiveIntensity: 5 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), lm); b.position.set(-0.42, 3.15, 0); lp.add(b);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 12), metal); cap.position.set(-0.42, 3.3, 0); lp.add(cap);
      S.lampMats.push(lm); S.lampPos.push(V3(-5.62, 3.1, z)); }
    // будинки навпроти з вікнами
    S.winMat = std({ color: '#000', emissive: '#ffb860', emissiveIntensity: 2.2 }); const offWin = std({ color: '#1a2030', roughness: 0.3, metalness: 0.2 });
    const cols = ['#8a5a4a', '#6a7a8a', '#9a8a6a', '#5a6a5a', '#8a6a7a'];
    for (let i = 0; i < 7; i++) { const z = -15 + i * 5, hgt = 6 + (i % 3) * 1.5, bld = new THREE.Group(); bld.position.set(-13.1, 0, z); scene.add(bld);
      box(3, hgt, 4.9, std({ map: wallTex(cols[i % cols.length]), roughness: 0.9 }), 0, hgt / 2, 0, bld); box(3.2, 0.2, 5.0, snowM, 0, hgt + 0.1, 0, bld);
      for (let fl = 0; fl < 3; fl++) for (let k = 0; k < 3; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), (i * 3 + fl * 2 + k) % 3 ? S.winMat : offWin); w.rotation.y = Math.PI / 2; w.position.set(1.51, 1.4 + fl * 1.9, -1.5 + k * 1.5); bld.add(w); } }
    // машина під снігом
    { const car = new THREE.Group(); car.position.set(-10.2, 0, 1.5); scene.add(car); box(1.7, 0.6, 3.8, std({ color: '#a83a3a', metalness: 0.3, roughness: 0.4 }), 0, 0.5, 0, car); box(1.5, 0.5, 2.0, std({ color: '#203040', metalness: 0.4, roughness: 0.2 }), 0, 1.05, -0.2, car);
      box(1.55, 0.12, 2.1, snowM, 0, 1.34, -0.2, car); box(1.75, 0.1, 1.0, snowM, 0, 0.84, 1.3, car); for (const [x, z] of [[-0.8, 1.2], [0.8, 1.2], [-0.8, -1.2], [0.8, -1.2]]) { const w = cyl(0.3, 0.22, metal, x, 0.3, z, car, 16); w.rotation.z = Math.PI / 2; } }
    // ялинки
    for (let i = 0; i < 8; i++) { const t = new THREE.Group(), hh = 2 + rnd() * 1.5; for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24), hh * 0.45, 10), std({ color: '#2f5a3e' })); c.position.y = hh * (0.28 + k * 0.22); c.castShadow = true; t.add(c);
        const sn = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24) * 0.7, hh * 0.18, 10), snowM); sn.position.y = hh * (0.28 + k * 0.22) + hh * 0.13; t.add(sn); }
      t.position.set(-11.5 - rnd() * 1.2, 0, -14 + i * 4.3 + rnd()); scene.add(t); }
  }

  // ======================= КАВ'ЯРНЯ «ДВІ ЧАШКИ» (x −3.5…3.5, z −3…3, h 3) =======================
  const H = 3, wallM = std({ map: paperTex('#e9d9bc', '#e2cfae'), roughness: 0.9 }), brickM = std({ map: brickTex(), roughness: 0.9 });
  { const f = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), std({ map: checkTex(), roughness: 0.55 })); f.rotation.x = -Math.PI / 2; f.position.y = 0.005; f.receiveShadow = true; R.add(f);
    box(7.3, 0.1, 6.3, std({ color: '#e8dcc4', roughness: 0.9 }), 0, H + 0.05, 0, R);
    box(7.0, H, 0.15, brickM, 0, H / 2, -3.07, R);
    // вітрина в лівій стіні (вздовж Z): проріз z −2.1…1.5, y 0.8…2.5
    const lw = wallWithHoles(6.3, H, 0.15, [[-2.1, 1.5, 0.8, 2.5]], wallM); lw.rotation.y = Math.PI / 2; lw.position.set(-3.57, 0, 0); R.add(lw);
    const rw = wallWithHoles(6.3, H, 0.15, [], wallM); rw.rotation.y = Math.PI / 2; rw.position.set(3.57, 0, 0); R.add(rw);
    // фасад: другий поверх і продовження стін
    const facM = std({ map: wallTex('#b8866a'), roughness: 0.9 });
    box(0.3, 4, 12.5, facM, -3.8, H + 2, 0, scene); box(0.3, H, 3.2, facM, -3.8, H / 2, -4.7, scene); box(0.3, H, 3.2, facM, -3.8, H / 2, 4.7, scene);
    box(0.5, 0.2, 12.6, snowM, -3.8, H + 4.1, 0, scene);
    for (const z of [-4.5, -1.5, 1.5, 4.5]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), z === 1.5 || z === -4.5 ? S.winMat : std({ color: '#1a2030', roughness: 0.3 })); w.rotation.y = -Math.PI / 2; w.position.set(-3.96, H + 1.8, z); scene.add(w);
      box(0.08, 0.08, 1.1, std({ color: '#f4efe4' }), -3.98, H + 1.17, z, scene); }
    // вивіска й маркіза над вітриною
    const sg = sign("ДВІ ЧАШКИ", 2.6, 0.42, { bg: '#2a7a72', fg: '#fff4d6', border: '#f2c94c', emissive: 1.6 }); sg.rotation.y = -Math.PI / 2; sg.position.set(-3.97, 2.78, -0.3); scene.add(sg); S.signMat = sg.material;
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.9), std({ map: awningTex(), side: THREE.DoubleSide, roughness: 0.8 })); aw.rotation.set(0, -Math.PI / 2, 0); aw.rotateX(-0.9); aw.position.set(-4.3, 2.45, -0.3); aw.castShadow = true; scene.add(aw);
    // рама вітрини й скло
    const frM = std({ color: '#2a5a54', roughness: 0.6 });
    box(0.12, 0.1, 3.7, frM, -3.55, 0.8, -0.3, R, 0.01); box(0.12, 0.1, 3.7, frM, -3.55, 2.5, -0.3, R, 0.01);
    for (const z of [-2.1, -0.3, 1.5]) box(0.12, 1.7, 0.08, frM, -3.55, 1.65, z, R, 0.01);
    box(0.4, 0.05, 3.7, lightWood, -3.35, 0.8, -0.3, R);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.7), new THREE.MeshPhysicalMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false })); glass.rotation.y = Math.PI / 2; glass.position.set(-3.6, 1.65, -0.3); R.add(glass);
    // напис на склі
    // гірлянда у вітрині
    S.bulbs = []; { const bm = [std({ color: '#fff', emissive: '#ffcf70', emissiveIntensity: 4 }), std({ color: '#fff', emissive: '#ff9a6a', emissiveIntensity: 4 })]; S.bulbs = bm;
      for (let i = 0; i < 22; i++) { const z = -2.0 + i * 3.4 / 21, y = 2.42 - 0.12 * Math.sin(Math.PI * ((i * 3.4 / 21) % 1.13) / 1.13); const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), bm[i % 2]); b.position.set(-3.45, y, z); R.add(b); } }
    // передня стіна з дверима (z = 3): проріз x 1.4…2.4
    const fw = wallWithHoles(7.0, H, 0.15, [[1.4, 2.4, 0, 2.2], [-2.2, -0.2, 0.9, 2.3]], wallM); fw.position.set(0, 0, 3.07); R.add(fw);
    box(2.0, 0.08, 0.2, frM, -1.2, 0.9, 3.0, R); const fg = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), glass.material); fg.position.set(-1.2, 1.6, 3.07); R.add(fg);
    const dp = new THREE.Group(); dp.position.set(1.42, 0, 3.07); R.add(dp); S.door = dp;
    box(0.96, 2.18, 0.06, frM, 0.48, 1.09, 0, dp, 0.01); const dg = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.2), std({ color: '#1a2a3a', roughness: 0.1, metalness: 0.3 })); dg.position.set(0.48, 1.35, 0.035); dp.add(dg); const dg2 = dg.clone(); dg2.position.z = -0.035; dg2.rotation.y = Math.PI; dp.add(dg2);
    cyl(0.02, 0.3, brass, 0.85, 1.05, -0.08, dp, 8);
    const ds = sign("ВІДЧИНЕНО", 0.5, 0.16, { bg: '#f4efe4', fg: '#2a5a54' }); ds.position.set(0.48, 1.6, -0.04); ds.rotation.y = Math.PI; dp.add(ds);
    // дзвіночок над дверима
    const bell = new THREE.Group(); bell.position.set(1.65, 2.18, 2.98); R.add(bell); S.bell = bell;
    box(0.02, 0.1, 0.02, brass, 0, -0.05, 0, bell); const bd = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 14, 1, true), std({ color: '#d6a84a', metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide })); bd.position.y = -0.14; bell.add(bd);
    // плінтус і стелеві балки
    for (const z of [-1.5, 0, 1.5]) box(7.0, 0.14, 0.18, darkWood, 0, H - 0.07, z, R);
  }
  // ---- стійка з кавоваркою, вітрина з тортами, меню-дошка ----
  { const c = new THREE.Group(); c.position.set(2.05, 0, -2.35); R.add(c);
    box(2.6, 1.0, 0.6, darkWood, 0, 0.5, 0, c, 0.012); box(2.7, 0.05, 0.7, std({ color: '#e8e2d4', roughness: 0.3 }), 0, 1.02, 0, c);
    const mach = new THREE.Group(); mach.position.set(0.55, 1.05, -0.05); c.add(mach); box(0.55, 0.45, 0.4, std({ color: '#c8ccd2', metalness: 0.8, roughness: 0.25 }), 0, 0.225, 0, mach, 0.01); box(0.5, 0.06, 0.3, metal, 0, 0.1, 0.2, mach);
    for (const x of [-0.12, 0.12]) cyl(0.025, 0.08, metal, x, 0.2, 0.25, mach, 10);
    const disp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.45), new THREE.MeshPhysicalMaterial({ color: '#dfefff', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); disp.position.set(-0.55, 1.23, 0); c.add(disp);
    for (const [x, col] of [[-0.75, '#f4d6e0'], [-0.5, '#7a4a2a'], [-0.3, '#f2d43a']]) { cyl(0.1, 0.12, std({ color: col, roughness: 0.6 }), x, 1.12, 0, c, 18); }
    for (let k = 0; k < 6; k++) { const cup = cyl(0.04, 0.07, white, -0.05 + k * 0.09, 1.08, 0.22, c, 12); }
    const menu = sign("МЕНЮ\nкава ... 45\nкапучино ... 55\nчай ... 30\nпиріг ... 60", 1.2, 0.9, { bg: '#24302c', fg: '#f4efe4', border: '#a8784a' }); menu.position.set(2.05, 1.95, -2.98); R.add(menu);
    // кухонні двері з віконцем-ілюмінатором
    const kd = new THREE.Group(); kd.position.set(-0.35, 0, -2.99); R.add(kd); S.kdoor = kd;
    box(0.9, 2.1, 0.05, std({ color: '#8a3a2a', roughness: 0.6 }), 0.45, 1.05, 0, kd, 0.01); const port = cyl(0.14, 0.06, std({ color: '#ffe0a0', emissive: '#ffd090', emissiveIntensity: 1.2 }), 0.45, 1.55, 0, kd, 20); port.rotation.x = Math.PI / 2; S.portMat = port.material;
    const ks = sign("КУХНЯ", 0.5, 0.14, { bg: '#f4efe4', fg: '#8a3a2a' }); ks.position.set(0.45, 2.2, 0.03); kd.add(ks);
    // настінний годинник над столиком
    const ck = new THREE.Group(); ck.position.set(-2.45, 2.42, -2.98); R.add(ck); S.clock = ck;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.24, 40), std({ map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, h); x.fillStyle = INK; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; x.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 10, 8, 20); } })), roughness: 0.6 })); face.position.z = 0.03; ck.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.025, 10, 40), brass); rim.position.z = 0.03; ck.add(rim);
    const hand = (len, w) => { const g = new THREE.BoxGeometry(w, len, 0.01); g.translate(0, len / 2 - 0.02, 0); const m = new THREE.Mesh(g, std({ color: INK })); m.position.z = 0.045; ck.add(m); return m; };
    S.clockH = hand(0.13, 0.025); S.clockM = hand(0.2, 0.016);
    // картини й полички
    for (const [x, y, w, h, col] of [[-1.6, 1.9, 0.5, 0.65, '#c98a5a'], [0.9, 2.0, 0.45, 0.45, '#5a8a9a']]) { const fr = box(w + 0.06, h + 0.06, 0.03, darkWood, x, y, -2.97, R); const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex(cv(128, 160, (x2, W, Hh) => { x2.fillStyle = col; x2.fillRect(0, 0, W, Hh); x2.fillStyle = '#f4efe4'; x2.beginPath(); x2.ellipse(W / 2, Hh * 0.6, W * 0.25, Hh * 0.15, 0, 0, 7); x2.fill(); x2.fillStyle = '#7a4a2a'; x2.beginPath(); x2.ellipse(W / 2, Hh * 0.56, W * 0.19, Hh * 0.08, 0, 0, 7); x2.fill(); x2.strokeStyle = '#f4efe4'; x2.lineWidth = 4; for (const d of [-12, 0, 12]) { x2.beginPath(); x2.moveTo(W / 2 + d, Hh * 0.4); x2.quadraticCurveTo(W / 2 + d + 10, Hh * 0.3, W / 2 + d, Hh * 0.2); x2.stroke(); } })) })); pic.position.set(x, y, -2.95); R.add(pic); }
    // вазони з рослинами
    for (const [x, z] of [[-3.15, 2.6], [3.1, 2.6], [3.1, -1.6]]) { cyl(0.18, 0.4, std({ color: '#c96a3a' }), x, 0.2, z, R, 16); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), std({ color: k % 2 ? '#3f7a4a' : '#4f9a5a' })); l.scale.set(1, 1.6, 0.6); l.position.set(x + (rnd() - 0.5) * 0.25, 0.6 + rnd() * 0.35, z + (rnd() - 0.5) * 0.25); l.rotation.set(rnd(), rnd() * 3, rnd()); l.castShadow = true; R.add(l); } }
    // вішак біля дверей
    { const ch = new THREE.Group(); ch.position.set(2.95, 0, 2.6); R.add(ch); cyl(0.03, 1.8, darkWood, 0, 0.9, 0, ch, 8); for (let k = 0; k < 4; k++) { const p = box(0.25, 0.02, 0.02, darkWood, 0, 1.75, 0, ch); p.rotation.y = k * Math.PI / 4; } const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.6, 6, 12), std({ color: '#7a3a2a' })); coat.position.set(0.12, 1.3, 0); ch.add(coat); }
  }
  // ---- столики й стільці ----
  const chairM = std({ color: '#2a5a54', roughness: 0.6 }), seatM = std({ color: '#b34a3a', roughness: 0.8 });
  function chair(x, z, rot, parent = R) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) cyl(0.018, 0.46, chairM, a, 0.23, b, g, 8);
    box(0.42, 0.05, 0.42, seatM, 0, 0.48, 0, g, 0.008); box(0.42, 0.42, 0.04, chairM, 0, 0.72, -0.2, g, 0.008); return g; }
  function table(x, z, r = 0.42, cloth = false, parent = R) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    cyl(0.04, 0.74, metal, 0, 0.37, 0, g, 10); cyl(0.22, 0.03, metal, 0, 0.015, 0, g, 18); cyl(r, 0.04, lightWood, 0, 0.75, 0, g, 36, 0.01);
    if (cloth) { const cm = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.04, r + 0.12, 0.26, 40, 1, true), std({ map: clothTex(), side: THREE.DoubleSide, roughness: 0.85 })); cm.position.y = 0.65; cm.castShadow = cm.receiveShadow = true; g.add(cm);
      const top = new THREE.Mesh(new THREE.CircleGeometry(r + 0.04, 40), std({ map: clothTex(), roughness: 0.85 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.775; top.receiveShadow = true; g.add(top); }
    return g; }
  S.T = V3(-2.45, 0, -0.6); S.TOP = 0.78;
  table(S.T.x, S.T.z, 0.42, true); S.chairA = chair(-2.93, -0.6, Math.PI / 2); S.chairL = chair(-1.97, -0.6, -Math.PI / 2);
  // свічниця-стаканчик і вазочка на нашому столику (вазочка завжди; свічка — окремо)
  { const v = cyl(0.03, 0.14, new THREE.MeshPhysicalMaterial({ color: '#cfe8f0', transparent: true, opacity: 0.5, roughness: 0.1 }), -2.45, S.TOP + 0.07, -0.88, R, 12); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std({ color: '#e8463a' })); fl.position.set(-2.45, S.TOP + 0.2, -0.88); R.add(fl); cyl(0.004, 0.1, std({ color: '#3f7a4a' }), -2.45, S.TOP + 0.14, -0.88, R, 6); }
  // інші столики
  S.backTable = table(-2.4, -2.3, 0.36); S.upChairs = [chair(-2.85, -2.3, Math.PI / 2), chair(-1.95, -2.3, -Math.PI / 2)];
  table(-0.7, 2.0, 0.36); chair(-1.15, 2.0, Math.PI / 2); chair(-0.25, 2.0, -Math.PI / 2);
  table(0.9, 0.2, 0.38); chair(0.9, -0.3, 0); chair(0.9, 0.7, Math.PI);
  table(0.2, -1.6, 0.36); chair(-0.25, -1.6, Math.PI / 2); chair(0.65, -1.6, -Math.PI / 2);
  // лампи-підвіси
  S.pendMats = []; S.pendPos = [];
  for (const [x, z] of [[-2.45, -0.6], [-2.4, -2.3], [-0.7, 2.0], [0.9, 0.2], [0.2, -1.6], [2.05, -2.2]]) {
    cyl(0.006, 0.75, metal, x, H - 0.375, z, R, 6); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 24, 1, true), std({ color: '#2a5a54', side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 })); sh.position.set(x, H - 0.8, z); sh.castShadow = true; R.add(sh);
    const bm = std({ color: '#fff', emissive: '#ffcf8a', emissiveIntensity: 6 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), bm); b.position.set(x, H - 0.88, z); R.add(b); S.pendMats.push(bm); S.pendPos.push(V3(x, H - 0.95, z)); }
  // бра на правій стіні
  for (const z of [-1.0, 1.2]) { const bm = std({ color: '#fff', emissive: '#ffcf8a', emissiveIntensity: 4 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), bm); b.rotation.x = Math.PI; b.position.set(3.45, 1.9, z); R.add(b); S.pendMats.push(bm); }

  // ======================= РЕКВІЗИТ =======================
  // чашка з блюдцем: група, (0,0,0) — низ блюдця
  function cupGroup() { const g = new THREE.Group(); const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.012, 28), white); sc.position.y = 0.006; sc.castShadow = true; g.add(sc);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 24, 1, true), std({ color: '#f6f2ea', roughness: 0.4, side: THREE.DoubleSide })); c.position.y = 0.047; c.castShadow = true; g.add(c);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), white); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.013; g.add(bot);
    const cof = new THREE.Mesh(new THREE.CircleGeometry(0.042, 24), std({ color: '#4a2a14', roughness: 0.2 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.072; g.add(cof); g.userData.cof = cof;
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 16, Math.PI * 1.3), white); hd.position.set(0.05, 0.05, 0); hd.rotation.z = -Math.PI * 0.65; g.add(hd);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0035, 6, 28), std({ color: '#2a7a72' })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.082; g.add(rim);
    scene.add(g); return g; }
  S.cupA = cupGroup(); S.cupL = cupGroup(); S.cupFly = cupGroup(); S.cupFly.children[0].visible = false; S.cupFly.children[2].visible = false; S.saucerA = null;
  // бризки кави
  S.drops = []; { const dm = std({ color: '#5a3018', roughness: 0.2 }); for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012 + rnd() * 0.01, 8, 6), dm); d.visible = false; scene.add(d); S.drops.push([d, rnd(), rnd(), rnd()]); } }
  // калюжка кави на скатертині (фінал)
  { const pc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), std({ color: '#5a3018', roughness: 0.15, transparent: true, opacity: 0.85 })); pc.rotation.x = -Math.PI / 2; pc.visible = false; scene.add(pc); S.puddle = pc; }
  // серветка (складена)
  { const n = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.16), std({ color: '#fbf8f0', roughness: 0.9 })); n.castShadow = true; scene.add(n); S.napkin = n; }
  // горіховий пиріг на тарілці
  { const g = new THREE.Group(); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.015, 32), white); pl.position.y = 0.008; pl.castShadow = true; g.add(pl);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.09, -0.04); sh.quadraticCurveTo(0.1, 0, 0.09, 0.04); sh.lineTo(0, 0);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); wg.rotateX(-Math.PI / 2); const w = new THREE.Mesh(wg, std({ color: '#c98a4a', roughness: 0.7 })); w.position.set(-0.04, 0.016, 0); w.castShadow = true; g.add(w);
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.085), std({ color: '#8a5a2a' })); cr.position.set(0.05, 0.041, 0); g.add(cr);
    const nm = std({ color: '#7a4a24', roughness: 0.8 }); for (const [x, z] of [[-0.01, 0], [0.02, -0.012], [0.02, 0.014], [0.04, 0]]) { const nut = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), nm); nut.scale.set(1.2, 0.6, 1); nut.position.set(x, 0.068, z); g.add(nut); }
    const fk = box(0.008, 0.003, 0.12, std({ color: '#c8ccd2', metalness: 0.9, roughness: 0.3 }), 0.0, 0.017, 0.085, g); fk.rotation.y = 1.2;
    g.visible = false; scene.add(g); S.pie = g; }
  // свічка в склянці
  { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 20, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); gl.position.y = 0.045; g.add(gl);
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20), std({ color: '#fbf3e4', roughness: 0.7, emissive: '#ffb060', emissiveIntensity: 0.08 })); wax.geometry.translate(0, 0.035, 0); g.add(wax); S.candleWax = wax;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), std({ color: '#fff', emissive: '#ffb040', emissiveIntensity: 4 })); fl.scale.set(1, 2.0, 1); g.add(fl); S.candleFlame = fl;
    g.visible = false; scene.add(g); S.candle = g; }
  // коробочка з каблучкою
  { const g = new THREE.Group(); const bm = std({ color: '#8a1c2a', roughness: 0.5 }); box(0.06, 0.035, 0.06, bm, 0, 0.0175, 0, g, 0.004); const pad = box(0.05, 0.004, 0.05, std({ color: '#f4efe4' }), 0, 0.036, 0, g);
    const hinge = new THREE.Group(); hinge.position.set(0, 0.035, -0.03); g.add(hinge); S.ringLid = hinge; const lid = box(0.06, 0.02, 0.06, bm, 0, 0.01, 0.03, hinge, 0.004);
    const ring = new THREE.Group(); ring.position.set(0, 0.05, 0.0); g.add(ring); const rg = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0025, 10, 24), std({ color: '#f2c94c', metalness: 1, roughness: 0.2 })); ring.add(rg);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.0055), std({ color: '#ffffff', emissive: '#d8ecff', emissiveIntensity: 3, metalness: 0.2, roughness: 0.05 })); gem.position.y = 0.014; ring.add(gem); S.ring = ring; S.gemMat = gem.material;
    g.visible = false; scene.add(g); S.ringBox = g; }
  return S;
}
