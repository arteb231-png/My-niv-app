// Декорації «Майстерня Миколая»: таємна майстерня під снігом, пагорб зовні, хата Марійки (§4, Додаток А.11).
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
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(140); moonSpr.position.set(-900, 1300, -3000); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(800); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];
  const wood = std({ map: logTex(), roughness: 0.85 }), floorM = std({ map: plankTex(), roughness: 0.8 }), dark = std({ color: '#4a2e1a', roughness: 0.8 });
  const gold = std({ color: '#d6a84a', metalness: 0.85, roughness: 0.3 }), brass = std({ color: '#c9a050', metalness: 0.8, roughness: 0.35 });
  const snowM = std({ map: snowTex2(), roughness: 0.95 });

  // ======================= МАЙСТЕРНЯ (x −3…3, z −3…3, h 3.2) =======================
  const W = new THREE.Group(); scene.add(W); S.work = W;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; W.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), std({ map: plankTex(), color: '#8a6a50', roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; W.add(ceil);
  for (const z of [-2, -0.5, 1, 2.5]) box(6, 0.18, 0.2, dark, 0, 3.08, z, W);
  const back = wallWithHoles(6, 3.2, 0.2, [], wood); back.position.set(0, 0, -3.1); W.add(back);
  const front = wallWithHoles(6, 3.2, 0.2, [[-0.5, 0.5, 0, 2.0]], wood); front.position.set(0, 0, 3.1); W.add(front);
  const left = wallWithHoles(6, 3.2, 0.2, [[0.4, 1.6, 1.0, 1.95]], wood); left.rotation.y = Math.PI / 2; left.position.set(-3.1, 0, 0); W.add(left);   // вікно: z −1.6…−0.4
  const right = wallWithHoles(6, 3.2, 0.2, [], wood); right.rotation.y = -Math.PI / 2; right.position.set(3.1, 0, 0); W.add(right);
  box(0.7, 0.06, 1.4, wood, -2.82, 0.97, -1.0, W, 0.01);                                     // підвіконня
  for (const z of [-1.62, -0.38]) box(0.24, 1.0, 0.06, dark, -3.0, 1.47, z, W); box(0.24, 0.08, 1.3, dark, -3.0, 1.98, -1.0, W); box(0.24, 0.04, 1.2, dark, -3.0, 1.47, -1.0, W); box(0.24, 1.0, 0.04, dark, -3.0, 1.47, -1.0, W);
  S.sill = V3(-2.78, 1.0, -1.0);
  // за вікном: сніг і ялинки
  { const sg = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), snowM); sg.rotation.x = -Math.PI / 2; sg.position.set(-18, 0.6, -1); W.add(sg);
    const fM = std({ color: '#1e4a36', roughness: 0.9 }), sM = std({ color: '#eef3fa', roughness: 0.9 });
    for (let i = 0; i < 14; i++) { const t = new THREE.Group(); const hh = 1.8 + rnd() * 2.2; for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.75 * hh / 2.4 * (1 - k * 0.25), hh * 0.5, 9), k === 2 ? sM : fM); c.position.y = hh * (0.3 + k * 0.22); t.add(c); }
      t.position.set(-5 - rnd() * 9, 0.6, -6 + rnd() * 10); W.add(t); } }
  // килимок, піч, полиці
  { const r = new THREE.Mesh(new THREE.CircleGeometry(1.1, 48), std({ map: rugTex(), roughness: 0.95 })); r.rotation.x = -Math.PI / 2; r.position.set(0.3, 0.005, -0.4); r.receiveShadow = true; W.add(r); }
  { const st = stoneTex(); const sm = std({ map: st, roughness: 0.9 }); const hearth = new THREE.Group(); hearth.position.set(-1.9, 0, -2.75); W.add(hearth);
    box(1.4, 1.3, 0.6, sm, 0, 0.65, 0, hearth); box(0.5, 1.9, 0.45, sm, 0, 2.25, -0.05, hearth); box(1.55, 0.1, 0.7, dark, 0, 1.33, 0.02, hearth, 0.01);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), std({ color: '#000', emissive: '#ff7a2a', emissiveIntensity: 2.6 })); hole.position.set(0, 0.45, 0.305); hearth.add(hole); S.fire = hole.material;
    for (let i = 0; i < 5; i++) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.06 + rnd() * 0.04, 0.22 + rnd() * 0.15, 8), std({ color: '#fff', emissive: i % 2 ? '#ffb030' : '#ff6a1a', emissiveIntensity: 6 })); fl.position.set(-0.25 + i * 0.12, 0.3, 0.2); hearth.add(fl); }
    for (let i = 0; i < 4; i++) cyl(0.04, 0.55, std({ color: '#5a3620' }), -0.2 + i * 0.13, 0.2, 0.15, hearth, 8).rotation.z = Math.PI / 2;
    S.firePos = V3(-1.9, 0.5, -2.3);
    // панчохи над піччю
    for (let i = 0; i < 3; i++) { const sk = new THREE.Group(); sk.position.set(-0.45 + i * 0.45, 1.22, 0.36); hearth.add(sk); const c = ['#a8232f', '#2f6a4a', '#f2c94c'][i];
      box(0.12, 0.26, 0.04, std({ color: c }), 0, -0.1, 0, sk, 0.01); box(0.16, 0.08, 0.045, std({ color: c }), 0.03, -0.24, 0, sk, 0.01); box(0.14, 0.06, 0.05, std({ color: '#ffffff' }), 0, 0.02, 0, sk); } }
  // полиці з іграшками
  const TOY = ['#d6453a', '#f2c94c', '#3f7fc9', '#4aa35a', '#8a4fb5', '#e86a9a', '#2fb5b0', '#f08a2c'];
  function toyShelf(x, z, w, h, levels, dir = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = dir; W.add(g); const pm = std({ map: plankTex(), color: '#c08a5a' });
    box(0.05, h, 0.4, pm, -w / 2, h / 2, 0, g, 0.01); box(0.05, h, 0.4, pm, w / 2, h / 2, 0, g, 0.01);
    const geo = TOY.map(() => []), rib = [];
    for (let i = 0; i < levels; i++) { const y = 0.3 + i * (h - 0.35) / levels; box(w, 0.04, 0.42, pm, 0, y, 0, g, 0.01);
      let u = -w / 2 + 0.06; while (u < w / 2 - 0.2) { const k = rnd(), ci = (rnd() * TOY.length) | 0; let gg, ww;
        if (k < 0.5) { const bw = 0.14 + rnd() * 0.12, bh = 0.12 + rnd() * 0.16; gg = new THREE.BoxGeometry(bw, bh, 0.2); gg.translate(u + bw / 2, y + 0.02 + bh / 2, 0); ww = bw;
          const r1 = new THREE.BoxGeometry(0.025, bh + 0.005, 0.205); r1.translate(u + bw / 2, y + 0.02 + bh / 2, 0); const r2 = new THREE.BoxGeometry(bw + 0.005, 0.025, 0.205); r2.translate(u + bw / 2, y + 0.02 + bh / 2, 0); rib.push(r1, r2.toNonIndexed ? r2 : r2); }
        else if (k < 0.75) { const r = 0.06 + rnd() * 0.03; gg = new THREE.SphereGeometry(r, 16, 12); gg.translate(u + r, y + 0.02 + r, 0); ww = 2 * r; }
        else { const r = 0.06 + rnd() * 0.02, hh = 0.1 + rnd() * 0.06; gg = new THREE.CylinderGeometry(r, r, hh, 16); gg.translate(u + r, y + 0.02 + hh / 2, 0); ww = 2 * r; }
        geo[ci].push(gg.index ? gg.toNonIndexed() : gg); u += ww + 0.03; } }
    geo.forEach((gs, i) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), std({ color: TOY[i], roughness: 0.45 })); m.castShadow = m.receiveShadow = true; g.add(m); });
    const rm = new THREE.Mesh(mergeGeometries(rib.map((r) => r.toNonIndexed())), std({ color: '#f4f0e6', roughness: 0.4 })); g.add(rm);
    return g;
  }
  toyShelf(0.15, -2.75, 1.7, 2.6, 4); toyShelf(2.75, -0.6, 2.2, 2.6, 4, -Math.PI / 2); toyShelf(2.75, 1.9, 1.6, 2.4, 3, -Math.PI / 2);
  // ведмедик і дерев'яний коник на підлозі (розмаїття)
  { const bear = new THREE.Group(); bear.position.set(2.3, 0, -2.2); W.add(bear); const bm = std({ color: '#a8743a', roughness: 0.95 });
    const sp = (r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), bm); m.position.set(x, y, z); m.castShadow = true; bear.add(m); m.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 16, 12), inkMat)); };
    sp(0.16, 0, 0.16, 0); sp(0.11, 0, 0.38, 0.02); sp(0.04, -0.08, 0.47, 0); sp(0.04, 0.08, 0.47, 0); sp(0.05, -0.15, 0.06, 0.08); sp(0.05, 0.15, 0.06, 0.08); }
  // гірлянди під стелею
  { const gl = TOY.map(() => []); for (const z of [-2, -0.5, 1, 2.5]) for (let i = 0; i < 24; i++) { const x = -2.9 + i * 0.25, y = 2.95 - 0.12 * Math.sin(Math.PI * (i % 8) / 8); const g = new THREE.SphereGeometry(0.025, 8, 6); g.translate(x, y, z + 0.12); gl[i % TOY.length].push(g); }
    S.garland = gl.map((gs, i) => { const m = new THREE.Mesh(mergeGeometries(gs), std({ color: '#fff', emissive: TOY[i], emissiveIntensity: 4 })); W.add(m); return m.material; }); }
  // лампи над верстаком
  S.lamps = [];
  for (const x of [0.6, 1.5]) { const g = new THREE.Group(); g.position.set(x, 2.3, 0.35); W.add(g); cyl(0.006, 0.9, INKM(), 0, 0.45, 0, g, 6); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 20, 1, true), std({ color: '#2f6a4a', side: THREE.DoubleSide, roughness: 0.5 })); g.add(sh);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), std({ color: '#fff', emissive: '#ffd59a', emissiveIntensity: 6 })); b.position.y = -0.06; g.add(b); }
  // --- стіл Миколая ---
  const desk = new THREE.Group(); desk.position.set(-1.6, 0, -1.0); W.add(desk); S.desk = desk;
  box(1.2, 0.06, 0.7, std({ map: plankTex(), color: '#b07a4a' }), 0, 0.76, 0, desk, 0.012);
  for (const [x, z] of [[-0.54, -0.3], [0.54, -0.3], [-0.54, 0.3], [0.54, 0.3]]) box(0.06, 0.74, 0.06, dark, x, 0.37, z, desk, 0.01);
  { const pm = std({ color: '#fbf5e6', roughness: 0.9 }); for (let i = 0; i < 9; i++) { const p = box(0.22, 0.012, 0.15, pm, -0.38 + (rnd() - 0.5) * 0.04, 0.8 + i * 0.013, -0.12 + (rnd() - 0.5) * 0.04, desk); p.rotation.y = (rnd() - 0.5) * 0.5; } }
  cyl(0.04, 0.06, std({ color: '#1a1a2a', roughness: 0.3 }), 0.4, 0.82, -0.18, desk, 14, 0.008);
  { const q = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.28, 6), std({ color: '#f4f0e6' })); q.position.set(0.42, 0.94, -0.18); q.rotation.z = -0.4; desk.add(q); }
  // ліхтарик (запалює Миколай)
  { const g = new THREE.Group(); const fm = std({ color: '#2a2a30', metalness: 0.6, roughness: 0.4 });
    for (const [x, z] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) box(0.012, 0.16, 0.012, fm, x, 0.1, z, g);
    box(0.13, 0.02, 0.13, fm, 0, 0.01, 0, g, 0.006); const top = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.07, 4), fm); top.rotation.y = Math.PI / 4; top.position.y = 0.215; g.add(top);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16), fm); rg.position.y = 0.27; g.add(rg);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.1), std({ color: '#fff4d8', transparent: true, opacity: 0.25, roughness: 0.1 })); glass.position.y = 0.1; g.add(glass);
    cyl(0.018, 0.05, std({ color: '#f4f0e6' }), 0, 0.045, 0, g, 12);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), std({ color: '#fff', emissive: '#ffb040', emissiveIntensity: 9 })); fl.scale.set(1, 1.9, 1); fl.position.y = 0.095; g.add(fl);
    S.lantern = g; S.lanternFlame = fl; W.add(g); }
  // сірник
  { const m = new THREE.Group(); cyl(0.003, 0.06, std({ color: '#e8d0a0' }), 0, 0, 0, m, 6); const hd = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), std({ color: '#a8232f' })); hd.position.y = 0.032; m.add(hd);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std({ color: '#fff', emissive: '#ffa030', emissiveIntensity: 9 })); fl.scale.set(1, 1.8, 1); fl.position.y = 0.05; m.add(fl); S.matchFlame = fl; S.match = m; m.visible = false; scene.add(m); }

  // --- терези ---
  const sc = new THREE.Group(); sc.position.set(0.25, 0, -1.35); W.add(sc); S.scales = sc;
  cyl(0.3, 0.08, brass, 0, 0.04, 0, sc, 28, 0.012); cyl(0.05, 1.2, brass, 0, 0.65, 0, sc, 16, 0.01);
  { const orn = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), gold); orn.position.y = 1.3; sc.add(orn); }
  const beam = new THREE.Group(); beam.position.y = 1.2; sc.add(beam); S.beam = beam;
  box(0.95, 0.04, 0.04, brass, 0, 0, 0, beam, 0.012); { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 8), gold); ar.position.y = 0.12; beam.add(ar); }
  S.pans = [];
  for (const s of [-1, 1]) { const p = new THREE.Group(); sc.add(p); S.pans.push(p);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), std({ color: '#c9a050', metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide })); dish.position.y = 0.16; p.add(dish);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), gold); const bx = Math.cos(a) * 0.155, bz = Math.sin(a) * 0.155; ch.position.set(bx / 2, 0.3, bz / 2); ch.rotation.set(bz * 2.0, 0, -bx * 2.0); p.add(ch); }
    const lab = sign(s < 0 ? 'ПРОХАННЯ' : 'ВЧИНКИ', 0.4, 0.09, { bg: s < 0 ? '#f4f0e6' : '#f2c94c', border: INK }); lab.position.set(s * 0.25, 0.22, 0.31); sc.add(lab); }
  S.panAt = (k, tilt) => { const s = k ? 1 : -1; return V3(0.25 + s * 0.45 * Math.cos(tilt), 1.2 + s * 0.45 * Math.sin(tilt) - 0.5, -1.35); };
  // серця-вчинки (по 3 на чашу) та конверти-прохання
  const heartM = std({ color: '#ffd76a', emissive: '#ffb83a', emissiveIntensity: 2.2, metalness: 0.4, roughness: 0.3 }); S.heartMat = heartM;
  S.hearts = []; for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(heartGeo(0.05, 0.025), heartM); h.castShadow = true; h.visible = false; scene.add(h); S.hearts.push(h); }
  S.envs = []; { const ec = cv(256, 170, (x, w, h) => { x.fillStyle = '#f4ead2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b89a6a'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, 0); x.lineTo(w / 2, h * 0.6); x.lineTo(w, 0); x.stroke(); x.fillStyle = '#a8232f'; x.beginPath(); x.arc(w / 2, h * 0.6, 16, 0, 7); x.fill(); });
    const em = std({ map: tex(ec), roughness: 0.85 }); for (let i = 0; i < 4; i++) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.13), em); e.castShadow = true; e.visible = false; scene.add(e); S.envs.push(e); } }

  // --- чарівне дзеркало ---
  const mir = new THREE.Group(); mir.position.set(1.75, 1.5, -2.9); W.add(mir); S.mirror = mir;
  { const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 12, 64), gold); ring.scale.set(0.5, 0.7, 0.6); ring.castShadow = true; mir.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), std({ color: '#a8232f', roughness: 0.5 })); ring2.scale.set(0.56, 0.76, 0.6); ring2.position.z = -0.01; mir.add(ring2);
    for (const [x, y, s] of [[0, 0.8, 0.09], [0, -0.78, 0.07], [-0.5, 0.42, 0.05], [0.5, 0.42, 0.05]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), gold); o.position.set(x, y, 0.02); mir.add(o); }
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), std({ color: '#fff', emissive: '#ffd76a', emissiveIntensity: 3 })); star.position.set(0, 0.9, 0.04); mir.add(star);
    const mc = cv(512, 704, (x, w, h) => { x.fillStyle = '#1a2a4a'; x.fillRect(0, 0, w, h); }); S.mirCanvas = mc; S.mirTex = tex(mc);
    const geo = new THREE.CircleGeometry(1, 64); geo.scale(0.5, 0.7, 1); const surf = new THREE.Mesh(geo, std({ color: '#000', emissive: '#ffffff', emissiveMap: S.mirTex, emissiveIntensity: 0.9, roughness: 0.95, metalness: 0 })); surf.position.z = 0.005; mir.add(surf); S.mirSurf = surf;
    box(0.06, 1.0, 0.06, dark, 0, -1.0, -0.05, mir); }

  // --- верстак ельфів і подарунки ---
  const bench = new THREE.Group(); bench.position.set(1.0, 0, 0.3); W.add(bench); S.bench = bench; S.benchTop = 0.72;
  box(1.6, 0.07, 0.7, std({ map: plankTex(), color: '#c8905a' }), 0, 0.685, 0, bench, 0.012); box(1.7, 0.3, 0.45, std({ map: plankTex(), color: '#8a5a3a' }), 0, 0.15, -0.65, bench, 0.012);
  for (const [x, z] of [[-0.74, -0.3], [0.74, -0.3], [-0.74, 0.3], [0.74, 0.3]]) box(0.07, 0.66, 0.07, dark, x, 0.33, z, bench, 0.01);
  { const hm = new THREE.Group(); hm.position.set(-0.55, 0.735, 0.18); hm.rotation.y = 0.6; bench.add(hm); box(0.2, 0.025, 0.025, std({ color: '#7a5434' }), 0, 0, 0, hm, 0.006); box(0.04, 0.04, 0.08, std({ color: '#5a5a64', metalness: 0.7, roughness: 0.4 }), 0.1, 0.0, 0, hm, 0.006); }
  { const sp = new THREE.Group(); sp.position.set(0.62, 0.72, 0.2); bench.add(sp); for (let i = 0; i < 3; i++) cyl(0.05, 0.08, std({ color: TOY[i * 2] }), (i - 1) * 0.06, 0.04, 0, sp, 14, 0.006); }
  // велосипед
  { const g = new THREE.Group(); const rm = std({ color: '#d6453a', roughness: 0.4, metalness: 0.3 }), tm = std({ color: '#2a2a2e', roughness: 0.7 }), cm = std({ color: '#d0d4da', metalness: 0.7, roughness: 0.5 });
    for (const x of [-0.2, 0.2]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 28), tm); w.position.set(x, 0.12, 0); g.add(w); cyl(0.02, 0.04, cm, x, 0.12, 0, g, 10).rotation.x = Math.PI / 2;
      for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.2, 4), cm); sp.position.set(x, 0.12, 0); sp.rotation.z = k * Math.PI / 6; g.add(sp); } }
    const bar = (a, b, r = 0.012, m = rm) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c); c.add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.006, r + 0.006, a.distanceTo(b), 8), inkMat)); };
    const A = V3(-0.2, 0.12, 0), Bp = V3(0.2, 0.12, 0), Sp = V3(-0.06, 0.3, 0), H = V3(0.15, 0.33, 0), Pd = V3(0, 0.12, 0);
    bar(A, Sp); bar(Sp, H); bar(Pd, Sp); bar(Pd, H); bar(A, Pd); bar(Bp, H); bar(H, V3(0.15, 0.4, 0), 0.012, cm);
    bar(V3(0.15, 0.4, -0.1), V3(0.15, 0.4, 0.1), 0.01, cm); box(0.1, 0.025, 0.05, std({ color: '#2a2a2e' }), -0.07, 0.33, 0, g, 0.008);
    for (const s of [-1, 1]) cyl(0.014, 0.04, std({ color: '#2a2a2e' }), 0.15, 0.4, s * 0.12, g, 8).rotation.x = Math.PI / 2;
    S.bike = g; g.visible = false; scene.add(g); S.bellMount = V3(0.15, 0.415, 0.07); }
  // дзвоник
  { const g = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: '#f2c94c', metalness: 0.8, roughness: 0.3 })); g.add(dome); dome.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), inkMat));
    box(0.03, 0.006, 0.01, std({ color: '#d6453a' }), 0.03, 0.005, 0, g); S.bellToy = g; g.visible = false; scene.add(g); }
  // скринька з фарбами (100 кольорів)
  { const g = new THREE.Group(); const wm = std({ map: plankTex(), color: '#c08a5a' });
    box(0.44, 0.05, 0.3, wm, 0, 0.025, 0, g, 0.008); for (const [x, z, w, d] of [[0, 0.145, 0.44, 0.012], [0, -0.145, 0.44, 0.012], [0.214, 0, 0.012, 0.3], [-0.214, 0, 0.012, 0.3]]) box(w, 0.07, d, wm, x, 0.06, z, g, 0.006);
    const pc = cv(640, 440, (x, w, h) => { x.fillStyle = '#f4f0e6'; x.fillRect(0, 0, w, h); for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const hue = (c * 36 + r * 3.6) % 360, l = 30 + r * 5.5; x.beginPath(); x.arc(32 + c * 64, 22 + r * 44, 19, 0, 7); x.fillStyle = `hsl(${hue},${70 + (r % 3) * 10}%,${l}%)`; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(42,29,23,0.8)'; x.stroke(); } });
    const tray = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), std({ map: tex(pc), roughness: 0.35 })); tray.rotation.x = -Math.PI / 2; tray.position.y = 0.052; g.add(tray);
    const lidP = new THREE.Group(); lidP.position.set(0, 0.095, -0.15); g.add(lidP); S.paintLid = lidP;
    const lc = cv(512, 350, (x, w, h) => { x.fillStyle = '#b07a4a'; x.fillRect(0, 0, w, h); const gr = x.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${i * 60},80%,55%)`); x.fillStyle = gr; x.fillRect(40, 130, w - 80, 90); x.fillStyle = '#fff'; x.font = '900 64px Inter'; x.textAlign = 'center'; x.fillText('100', w / 2, 195); });
    const lid = box(0.44, 0.018, 0.3, std({ map: tex(lc), roughness: 0.6 }), 0, 0.009, 0.15, lidP, 0.008);
    S.paints = g; g.visible = false; scene.add(g); }
  // мандарини: ящик, світний мандарин-вчинок, медаль
  { const g = new THREE.Group(); const wm = std({ map: plankTex(), color: '#d8a870' }); for (const [x, z, w, d] of [[0, 0.12, 0.36, 0.012], [0, -0.12, 0.36, 0.012], [0.174, 0, 0.012, 0.24], [-0.174, 0, 0.012, 0.24]]) box(w, 0.1, d, wm, x, 0.05, z, g, 0.006); box(0.36, 0.01, 0.24, wm, 0, 0.005, 0, g);
    const om = std({ color: '#f08a2c', roughness: 0.6 }); for (let i = 0; i < 12; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), om); o.scale.y = 0.85; o.position.set(-0.12 + (i % 4) * 0.08, 0.06 + Math.floor(i / 8) * 0.05, -0.07 + (Math.floor(i / 4) % 2) * 0.09 + (i >= 8 ? 0.045 : 0)); o.castShadow = true; g.add(o); }
    S.crate = g; g.visible = false; scene.add(g);
    const tg = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), std({ color: '#ffa040', emissive: '#ff8a20', emissiveIntensity: 2.4, roughness: 0.5 })); tg.scale.y = 0.85; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), std({ color: '#3a8a3a' })); lf.scale.set(1.6, 0.4, 0.8); lf.position.y = 0.045; tg.add(lf);
    S.tang = tg; tg.visible = false; scene.add(tg);
    const md = new THREE.Group(); const disc = cyl(0.06, 0.012, std({ color: '#ffd24a', metalness: 0.9, roughness: 0.25, emissive: '#8a6010', emissiveIntensity: 0.6 }), 0, 0, 0, md, 28, 0.006); disc.rotation.x = Math.PI / 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), std({ color: '#fff4c0', metalness: 0.8, roughness: 0.2 })); st.scale.z = 0.3; st.position.z = 0.01; md.add(st);
    for (const s of [-1, 1]) { const rb = box(0.04, 0.16, 0.006, std({ color: s < 0 ? '#3f7fc9' : '#f2d43a' }), s * 0.025, 0.12, 0, md); rb.rotation.z = s * 0.25; }
    S.medal = md; md.visible = false; scene.add(md); }
  // конфеті (площинки)
  { const cm = TOY.map((c) => std({ color: c, side: THREE.DoubleSide, roughness: 0.5 })); S.confetti = []; for (let i = 0; i < 60; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.018), cm[i % cm.length]); p.visible = false; scene.add(p); S.confetti.push([p, rnd(), rnd(), rnd(), rnd()]); } }
  // листи
  const L = {};
  L.l1 = letterCanvas(['Дорогий Миколаю!', 'Хочу велосипед.', '', '          Тарас'], 512, 420, { draw: (x) => { x.strokeStyle = '#d6453a'; x.lineWidth = 6; x.beginPath(); x.arc(150, 330, 36, 0, 7); x.arc(250, 330, 36, 0, 7); x.stroke(); } });
  L.l2 = letterCanvas(['Хочу фарби!', '', '    Соломійка'], 512, 340, { draw: (x) => { for (let i = 0; i < 6; i++) { x.fillStyle = `hsl(${i * 60},80%,55%)`; x.beginPath(); x.arc(330 + i * 26, 250, 13, 0, 7); x.fill(); } } });
  const items = ['робот', 'дрон', 'планшет', 'скейт', 'ролики', 'приставка', 'щеня', 'батут', 'лего-замок', 'телескоп', 'гітара', 'самокат', 'намет', 'ракета', 'квадроцикл'];
  L.l3 = letterCanvas(Array.from({ length: 47 }, (_, i) => `${i + 1}. ${items[i % items.length]}${i >= 15 ? ' (ще один)' : ''}`), 512, 47 * 46 + 120, { fs: 30, lh: 46, y0: 70 });
  L.l4 = letterCanvas(['Мені нічого', 'не треба.', 'Нехай тато', 'повернеться', 'додому.', '', '      Марійка'], 512, 560, { fs: 44, lh: 64, y0: 80, draw: (x) => { x.strokeStyle = '#e86a9a'; x.lineWidth = 5; const hx = 420, hy = 500; x.beginPath(); x.moveTo(hx, hy + 20); x.bezierCurveTo(hx - 40, hy - 5, hx - 20, hy - 35, hx, hy - 12); x.bezierCurveTo(hx + 20, hy - 35, hx + 40, hy - 5, hx, hy + 20); x.stroke(); } });
  S.letters = {};
  for (const [k, c] of Object.entries(L)) { const w = 0.3, h = w * c.height / c.width; const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, -h / 2, 0); const m = new THREE.Mesh(geo, std({ map: tex(c), side: THREE.DoubleSide, roughness: 0.9 })); m.castShadow = true; m.visible = false; scene.add(m); S.letters[k] = m; m.userData.h = h; }
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.31, 18), std({ color: '#fbf5e6', roughness: 0.9 })); r.rotation.z = Math.PI / 2; const g = new THREE.Group(); g.add(r); r.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.315, 18), inkMat)); g.visible = false; scene.add(g); S.scrollRoll = g; }
  { const fc = cv(256, 512, (x, w, h) => { x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(42,58,122,0.55)'; for (let y = 20; y < h; y += 22) x.fillRect(20, y, 60 + rnd() * 150, 7); }); const g = new THREE.PlaneGeometry(0.3, 1); g.translate(0, 0.5, 0); const m = new THREE.Mesh(g, std({ map: tex(fc, 1, 3), roughness: 0.9, side: THREE.DoubleSide })); m.visible = false; m.receiveShadow = true; scene.add(m); S.scrollFlat = m; }

  // ======================= ПАГОРБ ЗОВНІ (дубль 1), x≈60 =======================
  const E = new THREE.Group(); E.position.set(60, 0, 0); scene.add(E); S.hill = E;
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), snowM); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; E.add(g);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), std({ map: snowTex2(), roughness: 0.95 })); mound.scale.set(4.6, 4.2, 3.4); mound.position.set(0, -1.4, -3.2); mound.receiveShadow = mound.castShadow = true; E.add(mound);
    for (const [x, z, sx, sy] of [[-3.2, 0.6, 1.6, 0.9], [3.4, 0.2, 1.8, 1.1], [-1.4, 2.6, 1.0, 0.45], [2.0, 2.4, 1.2, 0.5]]) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), snowM); d.scale.set(sx, sy, sx * 0.8); d.position.set(x, -0.1, z); d.receiveShadow = true; E.add(d); }
    // фасад у схилі
    const fac = new THREE.Group(); fac.position.set(0, 0, 0.75); E.add(fac);
    const sm = std({ map: stoneTex(), roughness: 0.9 });
    box(2.6, 2.1, 0.3, std({ map: logTex(), roughness: 0.85 }), 0, 1.05, -0.15, fac);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.9, 16), std({ map: snowTex2(), roughness: 0.95 })); roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, 1.6); roof.position.set(0, 2.15, 0.05); fac.add(roof);
    for (let i = 0; i < 9; i++) { const ic = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12 + rnd() * 0.18, 6), std({ color: '#dff0ff', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 })); ic.rotation.x = Math.PI; ic.position.set(-1.2 + i * 0.3, 1.94, 0.3); fac.add(ic); }
    // кругле вікно
    const wc = cv(512, 512, (x, w, h) => { const g = x.createRadialGradient(256, 256, 20, 256, 256, 256); g.addColorStop(0, '#ffe2a0'); g.addColorStop(1, '#f09a3a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(90,40,10,0.55)'; for (const [cx, s] of [[150, 1], [330, 0.8], [420, 0.9]]) { x.beginPath(); x.ellipse(cx, 300, 46 * s, 50 * s, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - 40 * s, 270); x.lineTo(cx + 60 * s, 150 - 30 * s); x.lineTo(cx + 40 * s, 270); x.fill(); x.fillRect(cx - 55 * s, 340, 110 * s, 200); }
      x.strokeStyle = '#3a2214'; x.lineWidth = 20; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.moveTo(0, 256); x.lineTo(512, 256); x.stroke(); });
    const win = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), std({ color: '#000', emissive: '#ffffff', emissiveMap: tex(wc), emissiveIntensity: 2.2, map: tex(wc) })); win.position.set(0.55, 1.25, 0.012); fac.add(win); S.hillWin = win.material;
    const wr = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 10, 40), dark); wr.position.set(0.55, 1.25, 0.03); fac.add(wr);
    const dr = new THREE.Group(); dr.position.set(-0.6, 0, 0.01); fac.add(dr); const dm = std({ map: plankTex(), color: '#7a3a2a' });
    box(0.8, 1.25, 0.06, dm, 0, 0.625, 0, dr, 0.012); const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 24, 1, false, 0, Math.PI), dm); arch.rotation.set(Math.PI / 2, 0, Math.PI / 2); arch.position.set(0, 1.25, 0); dr.add(arch);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), gold); knob.position.set(0.26, 0.75, 0.05); dr.add(knob);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 24), std({ color: '#2f6a4a', roughness: 0.8 })); wreath.position.set(0, 1.2, 0.07); dr.add(wreath);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), std({ color: '#d6453a' })); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * 0.16, 1.2 + Math.sin(a) * 0.16, 0.12); dr.add(b); }
    const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), std({ color: '#fff', emissive: '#ffc070', emissiveIntensity: 5 })); lmp.position.set(-1.15, 1.6, 0.25); fac.add(lmp);
    S.hillLamp = V3(58.85, 1.6, 1.0); S.hillWinPos = V3(60.55, 1.25, 0.77);
    // димар
    cyl(0.14, 0.7, sm, 0.9, 2.2, -1.3, E, 12, 0.01);
    // ялинки й поштова скринька
    const fM = std({ color: '#1e4a36', roughness: 0.9 }), sM = std({ color: '#eef3fa', roughness: 0.9 });
    for (let i = 0; i < 22; i++) { const t = new THREE.Group(); const hh = 1.6 + rnd() * 2.8; for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24), hh * 0.5, 10), fM); c.position.y = hh * (0.28 + k * 0.22); c.castShadow = true; t.add(c);
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24) * 0.7, hh * 0.18, 10), sM); s.position.y = hh * (0.28 + k * 0.22) + hh * 0.13; t.add(s); }
      const a = rnd() * Math.PI - Math.PI / 2 - Math.PI / 2, r = 5 + rnd() * 9; t.position.set(Math.cos(a) * r * (i % 2 ? 1 : -1), 0, -2 + Math.sin(a) * r * 0.8 - 1); E.add(t); }
    const mb = new THREE.Group(); mb.position.set(1.8, 0, 1.6); E.add(mb); cyl(0.03, 1.0, dark, 0, 0.5, 0, mb, 8); box(0.3, 0.22, 0.4, std({ color: '#a8232f', roughness: 0.5 }), 0, 1.1, 0, mb, 0.012);
    const ml = sign('ЛИСТИ', 0.28, 0.07, { bg: '#f2c94c', fg: INK }); ml.position.set(0, 1.1, 0.205); mb.add(ml); box(0.32, 0.06, 0.42, sM, 0, 1.24, 0, mb); }

  // ======================= ХАТА МАРІЙКИ (фінал), x≈−60 =======================
  const H = new THREE.Group(); H.position.set(-60, 0, 0); scene.add(H); S.house = H;
  { const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), snowM); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; H.add(g);
    const wallM = std({ color: '#e8dcc4', roughness: 0.9 }), trim = std({ color: '#3f6db3', roughness: 0.6 });
    const hw = wallWithHoles(4.2, 2.6, 0.2, [[-1.5, -0.7, 1.0, 1.8], [0.4, 1.3, 0, 2.0]], wallM); hw.position.set(0, 0, -0.5); H.add(hw);
    box(4.2, 2.6, 0.2, wallM, 0, 1.3, -3.5, H); box(0.2, 2.6, 3.0, wallM, -2.0, 1.3, -2.0, H); box(0.2, 2.6, 3.0, wallM, 2.0, 1.3, -2.0, H);
    box(4.4, 0.35, 3.4, std({ color: '#5a4a3a' }), 0, 0.17, -2.0, H);
    for (const s of [-1, 1]) { const r = box(2.5, 0.12, 3.8, std({ color: '#7a3a2a', roughness: 0.8 }), s * 1.1, 3.25, -2.0, H, 0.012); r.rotation.z = -s * 0.62; const sn = box(2.5, 0.1, 3.8, snowM, s * 1.08, 3.33, -2.0, H); sn.rotation.z = -s * 0.62; }
    box(0.2, 0.9, 0.6, std({ color: '#e8dcc4' }), 0, 2.85, -3.1, H);
    const tri = new THREE.Shape(); tri.moveTo(-2.1, 0); tri.lineTo(2.1, 0); tri.lineTo(0, 1.5); const gab = new THREE.Mesh(new THREE.ShapeGeometry(tri), wallM); gab.position.set(0, 2.6, -0.4); H.add(gab);
    // вікно з рамою і віконницями
    for (const [x, y, w, h] of [[-1.1, 1.0, 0.9, 0.08], [-1.1, 1.8, 0.9, 0.08], [-1.53, 1.4, 0.08, 0.86], [-0.67, 1.4, 0.08, 0.86], [-1.1, 1.4, 0.04, 0.8], [-1.1, 1.4, 0.8, 0.04]]) box(w, h, 0.1, trim, x, y, -0.37, H);
    box(1.0, 0.06, 0.24, trim, -1.1, 0.96, -0.32, H, 0.01);
    for (const s of [-1, 1]) box(0.4, 0.86, 0.05, std({ color: '#3f6db3' }), -1.1 + s * 0.68, 1.4, -0.36, H, 0.01);
    S.houseSill = V3(-61.1, 1.0, -0.55);
    // кімната за вікном
    const room = std({ color: '#f0c890', emissive: '#ff9a40', emissiveIntensity: 0.25, roughness: 0.9 }); box(1.4, 1.6, 0.05, room, -1.1, 1.2, -1.6, H); box(0.05, 1.6, 1.1, room, -1.8, 1.2, -1.05, H); box(0.05, 1.6, 1.1, room, -0.4, 1.2, -1.05, H); box(1.4, 0.05, 1.1, room, -1.1, 2.0, -1.05, H); box(1.4, 0.05, 1.1, room, -1.1, 0.4, -1.05, H);
    // двері
    const dr = new THREE.Group(); dr.position.set(0.4, 0, -0.42); H.add(dr); S.hdoor = dr; box(0.9, 2.0, 0.06, std({ map: plankTex(), color: '#7a4a2a' }), 0.45, 1.0, 0, dr, 0.012); { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), gold); k.position.set(0.78, 1.0, 0.05); dr.add(k); }
    const inl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.0), std({ color: '#000', emissive: '#ffb860', emissiveIntensity: 1.4 })); inl.position.set(0.85, 1.0, -0.9); H.add(inl); box(0.9, 0.05, 0.9, std({ color: '#c08a5a' }), 0.85, 0.02, -0.95, H);
    box(1.1, 0.12, 0.5, std({ map: stoneTex() }), 0.85, 0.06, -0.2, H);
    const dl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), std({ color: '#fff', emissive: '#ffd08a', emissiveIntensity: 5 })); dl.position.set(1.55, 2.2, -0.3); H.add(dl);
    // паркан, стежка зі слідами, ялинки, ліхтар вулиці
    const pm = std({ color: '#6a4a30', roughness: 0.9 }); for (let i = 0; i < 18; i++) { const x = -4.6 + i * 0.32; if (x > 0.2 && x < 1.6) continue; box(0.08, 0.9, 0.05, pm, x, 0.45, 2.8, H, 0.008); box(0.1, 0.06, 0.07, snowM, x, 0.92, 2.8, H); }
    box(4.4, 0.06, 0.04, pm, -2.2, 0.6, 2.82, H); box(2.6, 0.06, 0.04, pm, 3.0, 0.6, 2.82, H);
    const fp = std({ color: '#b8c6dc', roughness: 1 }); for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), fp); p.scale.set(0.8, 1.4, 1); p.rotation.x = -Math.PI / 2; p.position.set(0.85 + (i % 2 ? 0.1 : -0.1), 0.01, 7.5 - i * 0.48); H.add(p); }
    const fM = std({ color: '#1e4a36', roughness: 0.9 }), sM = std({ color: '#eef3fa', roughness: 0.9 });
    for (let i = 0; i < 16; i++) { const t = new THREE.Group(); const hh = 2 + rnd() * 2.6; for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24), hh * 0.5, 10), fM); c.position.y = hh * (0.28 + k * 0.22); c.castShadow = true; t.add(c);
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.8 * hh / 2.6 * (1 - k * 0.24) * 0.7, hh * 0.18, 10), sM); s.position.y = hh * (0.28 + k * 0.22) + hh * 0.13; t.add(s); }
      t.position.set((i % 2 ? 1 : -1) * (3.4 + rnd() * 6), 0, -6 + rnd() * 6 - (i > 10 ? 4 : 0)); H.add(t); }
    const lp = new THREE.Group(); lp.position.set(-3.2, 0, 3.4); H.add(lp); cyl(0.05, 3.2, std({ color: '#2a2a30', metalness: 0.5 }), 0, 1.6, 0, lp, 10); const lb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), std({ color: '#fff', emissive: '#ffc070', emissiveIntensity: 5 })); lb.position.y = 3.25; lp.add(lb);
    S.houseLamp = V3(-63.2, 3.2, 3.4);
    for (let i = 0; i < 5; i++) { const h2 = new THREE.Group(); h2.position.set(-14 + i * 6.5 + rnd(), 0, -14 - rnd() * 4); H.add(h2); box(3, 2.2, 2.6, wallM, 0, 1.1, 0, h2); const r = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 4), sM); r.rotation.y = Math.PI / 4; r.position.y = 2.9; h2.add(r);
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), std({ color: '#000', emissive: '#ffb860', emissiveIntensity: i % 2 ? 2.5 : 0.3 })); wl.position.set(0.4, 1.2, 1.31); h2.add(wl); } }
  return S;
}
function INKM() { return new THREE.MeshStandardMaterial({ color: '#2a1d17', roughness: 0.6 }); }
