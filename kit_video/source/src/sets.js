// Декорації «Кіт-продавець»: нічний магазин «24», підсобка, вулиця (§4, Додаток А.11).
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
export function buildSets(scene) {
  const S = {}; const glow = glowTex(); S.glow = glow;
  S.sky = sky(scene);
  const moonSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(6), color: new THREE.Color(4, 4, 3.6), fog: false, depthWrite: false })); moonSpr.scale.setScalar(140); moonSpr.position.set(-1200, 1500, 2600); scene.add(moonSpr);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(0.3, 0.38, 0.65), fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(800); halo.position.copy(moonSpr.position); scene.add(halo);
  S.moon = [moonSpr, halo];

  const store = new THREE.Group(); scene.add(store); S.store = store;
  const L = 6, D = 5, Hh = 3, T = 0.15;
  const wallM = std({ map: wallTex('#d8dccf'), roughness: 0.9 }), floorM = std({ map: tileTex(), roughness: 0.35 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, D + 2.6), floorM); floor.rotation.x = -Math.PI / 2; floor.position.z = -1.3; floor.receiveShadow = true; store.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L, D + 2.6), std({ color: '#cfd2cc', roughness: 0.95 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, Hh, -1.3); store.add(ceil);
  // стіни: фронт (вітрина + двері), тил (прохід у підсобку), боки
  const front = wallWithHoles(L + 2 * T, Hh, T, [[-2.7, -0.2, 0.8, 2.5], [0.55, 1.65, 0, 2.25]], wallM); front.position.z = D / 2 + T / 2; store.add(front);
  const back = wallWithHoles(L + 2 * T, Hh, T, [[-1.9, -0.9, 0, 2.2]], wallM); back.position.z = -D / 2 - T / 2; store.add(back);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(T, Hh, D + 2.6 + 2 * T), wallM); w.position.set(s * (L / 2 + T / 2), Hh / 2, -1.3); w.castShadow = w.receiveShadow = true; store.add(w); }
  // плінтус
  for (const [x, z, w, d] of [[0, -D / 2 + 0.02, L, 0.03], [-L / 2 + 0.02, 0, 0.03, D], [L / 2 - 0.02, 0, 0.03, D]]) box(w, 0.1, d, std({ color: '#5a5f66' }), x, 0.05, z, store);
  // вітрина: рама + скло
  const frameM = std({ color: '#3a3f48', metalness: 0.6, roughness: 0.4 }), glassM = new THREE.MeshStandardMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0 });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.7), glassM); win.position.set(-1.45, 1.65, D / 2 + 0.02); store.add(win);
  for (const [x, y, w, h] of [[-1.45, 0.82, 2.56, 0.06], [-1.45, 2.48, 2.56, 0.06], [-2.7, 1.65, 0.06, 1.72], [-0.2, 1.65, 0.06, 1.72], [-1.45, 1.65, 0.05, 1.72]]) box(w, h, 0.08, frameM, x, y, D / 2 + 0.03, store);
  // наклейки на вітрині (з вулиці читаються)
  const st1 = sign('КАВА\n24/7', 0.55, 0.42, { bg: '#e8463a', fg: '#fff8e6' }); st1.position.set(-2.25, 1.15, D / 2 + 0.035); store.add(st1);
  // двері: скляна стулка на петлі x=0.55
  const door = new THREE.Group(); door.position.set(0.55, 0, D / 2 + 0.02); store.add(door); S.door = door;
  box(0.06, 2.25, 0.06, frameM, 0.03, 1.125, 0, door); box(0.06, 2.25, 0.06, frameM, 1.07, 1.125, 0, door); box(1.1, 0.08, 0.06, frameM, 0.55, 2.21, 0, door); box(1.1, 0.25, 0.06, frameM, 0.55, 0.12, 0, door);
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.9), glassM); dg.position.set(0.55, 1.2, 0); door.add(dg);
  box(0.03, 0.4, 0.05, std({ color: '#c9ccd2', metalness: 0.8, roughness: 0.3 }), 0.95, 1.1, -0.06, door);
  const op = sign('ВІДЧИНЕНО', 0.5, 0.14, { bg: '#2fb5b0', fg: '#ffffff' }); op.position.set(0.55, 1.55, -0.035); op.rotation.y = Math.PI; door.add(op);
  // дзвіночок над дверима
  const bellPiv = new THREE.Group(); bellPiv.position.set(1.45, 2.2, D / 2 - 0.12); store.add(bellPiv); S.bell = bellPiv;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 16, 1, true), std({ color: '#e0b84a', metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })); bell.position.y = -0.12; bellPiv.add(bell);
  cyl(0.004, 0.08, std({ color: '#333' }), 0, -0.04, 0, bellPiv);

  // --- прилавок ---
  const counter = new THREE.Group(); store.add(counter); S.counter = counter;
  const ctop = box(2.5, 0.05, 0.62, std({ map: woodTex('#8a5a32'), roughness: 0.45 }), 1.4, 1.0, -0.7, counter, 0.02);
  box(2.4, 0.95, 0.5, std({ color: '#2f6f6a', roughness: 0.6 }), 1.4, 0.475, -0.72, counter, 0.02);
  const ad = sign('СВІЖЕ МОЛОКО', 1.0, 0.32, { bg: '#f4f0e6', fg: '#2f6f6a', border: '#2f6f6a' }); ad.position.set(1.0, 0.62, -0.465); counter.add(ad);
  S.counterTop = 1.025;
  // каса з екраном
  const reg = new THREE.Group(); reg.position.set(2.1, 1.025, -0.85); reg.rotation.y = -0.35; counter.add(reg);
  box(0.36, 0.12, 0.3, std({ color: '#3a3f48', roughness: 0.4 }), 0, 0.06, 0, reg, 0.012);
  const scrC = cv(320, 160, () => {}); S.screenCanvas = scrC; const scrT = tex(scrC);
  S.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), std({ color: '#000', emissive: '#ffffff', emissiveMap: scrT, emissiveIntensity: 1.2, map: scrT }));
  const scrPiv = new THREE.Group(); scrPiv.position.set(0, 0.24, 0.02); scrPiv.rotation.x = -0.2; reg.add(scrPiv);
  box(0.32, 0.18, 0.04, std({ color: '#2a2e36' }), 0, 0, -0.025, scrPiv, 0.01); S.screen.position.z = 0.0; scrPiv.add(S.screen); S.screenTex = scrT;
  box(0.03, 0.14, 0.03, std({ color: '#2a2e36' }), 0, 0.15, -0.02, reg);
  // сканер (скло з червоним променем)
  const scan = box(0.3, 0.02, 0.22, std({ color: '#1e2228', roughness: 0.2 }), 1.55, 1.035, -0.75, counter, 0.01);
  S.scanLight = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.012), std({ color: '#000', emissive: '#ff2a2a', emissiveIntensity: 3 })); S.scanLight.rotation.x = -Math.PI / 2; S.scanLight.position.set(1.55, 1.047, -0.75); counter.add(S.scanLight);
  // стійка з цукерками і ручка в склянці
  const rack = new THREE.Group(); rack.position.set(0.45, 1.025, -0.6); counter.add(rack);
  box(0.36, 0.3, 0.22, std({ color: '#c9ccd2', metalness: 0.5 }), 0, 0.15, 0, rack, 0.012);
  products(rack, [{ x: 0, y: 0.31, z: 0, w: 0.34, d: 0.2 }]);
  const cup = cyl(0.04, 0.1, std({ color: '#e86a9a', roughness: 0.5 }), 0.95, 1.075, -0.55, counter, 18, 0.008);
  const pen = new THREE.Group(); counter.add(pen); S.pen = pen; S.penHome = V3(0.95, 1.1, -0.55);
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.15, 10), std({ color: '#3f7fc9' })); pb.position.y = 0.075; pen.add(pb); pb.add(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 10), inkMat));
  void cup;
  // табурет за прилавком
  const stool = new THREE.Group(); stool.position.set(1.3, 0, -1.4); store.add(stool);
  cyl(0.2, 0.05, std({ color: '#c0392b' }), 0, 0.55, 0, stool, 24, 0.012); cyl(0.025, 0.55, frameM, 0, 0.275, 0, stool);

  // --- задня стіна за касою: полиці, годинник, плакат ---
  shelfUnit(store, 1.4, -2.3, 2.6, 2.0, 0.32, 5, 0, '#b8bcc4');
  const clock = new THREE.Group(); clock.position.set(1.4, 2.45, -2.4); store.add(clock); S.clock = clock;
  cyl(0.24, 0.05, std({ color: '#d6d0c2', roughness: 0.6 }), 0, 0, 0, clock, 40, 0.025).rotation.x = Math.PI / 2;
  const tick = cv(256, 256, (x) => { x.translate(128, 128); x.fillStyle = INK; for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.fillRect(-4, -118, 8, i % 3 ? 16 : 30); x.restore(); } x.font = '900 40px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [n, a] of [[12, 0], [3, 1], [6, 2], [9, 3]]) x.fillText(String(n), Math.sin(a * Math.PI / 2) * 72, -Math.cos(a * Math.PI / 2) * 72); });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.235, 40), std({ map: tex(tick), transparent: true, roughness: 0.5 })); dial.position.z = 0.027; clock.add(dial);
  const hand = (len, w, col) => { const p = new THREE.Group(); p.position.z = 0.033; const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.008), std({ color: col })); m.position.y = len / 2 - 0.02; p.add(m); clock.add(p); return p; };
  S.clockH = hand(0.13, 0.022, INK); S.clockM = hand(0.2, 0.014, INK); S.clockS = hand(0.21, 0.005, '#d6453a');
  const p1 = sign('АКЦІЯ\n2 = 3', 0.6, 0.7, { bg: '#f2d43a', fg: '#c0392b' }); p1.position.set(-0.3, 2.0, -2.42); store.add(p1);
  // --- ліва стіна: холодильник із молоком ---
  const fr = new THREE.Group(); fr.position.set(-2.62, 0, -0.2); fr.rotation.y = Math.PI / 2; store.add(fr); S.fridge = fr;
  box(2.4, 2.1, 0.7, std({ color: '#e6e9ee', roughness: 0.4 }), 0, 1.05, 0, fr, 0.02);
  const frIn = box(2.2, 1.7, 0.05, std({ color: '#f8fbff', emissive: '#dfefff', emissiveIntensity: 0.6 }), 0, 1.1, -0.28, fr); void frIn;
  const milkSlots = []; for (let i = 0; i < 4; i++) { box(2.2, 0.02, 0.6, std({ color: '#ffffff', metalness: 0.3 }), 0, 0.35 + i * 0.42, 0, fr); milkSlots.push({ x: 0, y: 0.36 + i * 0.42, z: 0.02, w: 2.15, d: 0.5 }); }
  products(fr, milkSlots);
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.85), glassM); fg.position.set(0, 1.1, 0.36); fr.add(fg);
  for (const x of [-1.15, 0, 1.15]) box(0.05, 1.9, 0.05, frameM, x, 1.1, 0.37, fr);
  const frSign = sign('МОЛОКО · СОКИ', 1.4, 0.2, { bg: '#3f7fc9', fg: '#ffffff', emissive: 1.4 }); frSign.position.set(0, 2.02, 0.36); fr.add(frSign);
  // --- острівець-стелаж і права стіна ---
  shelfUnit(store, -0.9, 0.5, 1.6, 1.5, 0.45, 4, Math.PI / 2, '#c9ccd2');
  shelfUnit(store, 2.75, 0.9, 2.2, 2.1, 0.4, 5, -Math.PI / 2, '#c9ccd2');
  const p2 = sign('ХЛІБ', 0.6, 0.22, { bg: '#c96a2a', fg: '#fff8e6' }); p2.position.set(2.88, 2.35, 0.9); p2.rotation.y = -Math.PI / 2; store.add(p2);
  // кошик із хлібом біля каси
  const bb = new THREE.Group(); bb.position.set(0.1, 0, -0.15); store.add(bb);
  box(0.5, 0.35, 0.4, std({ color: '#a8763c', map: woodTex('#a8763c') }), 0, 0.175, 0, bb, 0.015);
  for (let i = 0; i < 5; i++) { const lf = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 12), std({ color: '#c9853a', roughness: 0.8 })); lf.rotation.z = Math.PI / 2 + (rnd() - 0.5) * 0.4; lf.rotation.y = rnd(); lf.position.set(-0.12 + (i % 3) * 0.12, 0.38, -0.08 + (i > 2 ? 0.15 : 0)); lf.castShadow = true; bb.add(lf); }
  // лампи денного світла
  S.tubes = [];
  for (const [x, z] of [[1.4, -0.9], [-1.2, 0.2], [1.2, 1.3]]) {
    const fx = new THREE.Group(); fx.position.set(x, Hh - 0.08, z); store.add(fx);
    box(1.3, 0.05, 0.22, std({ color: '#d0d3d8', metalness: 0.4 }), 0, 0.03, 0, fx);
    const tm = std({ color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 4 }); S.tubes.push(tm);
    for (const dz of [-0.05, 0.05]) { const t = cyl(0.018, 1.2, tm, 0, -0.02, dz, fx, 10); t.rotation.z = Math.PI / 2; t.castShadow = false; }
  }
  // підлоговий килимок біля дверей
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), std({ color: '#3a3f48', roughness: 1 })); mat.rotation.x = -Math.PI / 2; mat.position.set(1.1, 0.004, 2.0); mat.receiveShadow = true; store.add(mat);

  // --- підсобка (z −2.5…−5.1) ---
  const br = new THREE.Group(); store.add(br); S.backroom = br;
  const div = new THREE.Mesh(new THREE.BoxGeometry(T, Hh, 2.6), wallM); div.position.set(0.05, Hh / 2, -3.85); div.castShadow = true; br.add(div);
  const bw = new THREE.Mesh(new THREE.BoxGeometry(L, Hh, T), std({ map: wallTex('#bfae8e'), roughness: 0.95 })); bw.position.set(0, Hh / 2, -5.2); br.add(bw);
  // штора з бісеру (дві половини розсуваються)
  S.curtain = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s < 0 ? -1.88 : -0.92, 2.2, -2.5); store.add(piv); S.curtain.push(piv);
    const gs = []; for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(0.012, 0.012, 2.15, 6); g.translate(-s * (0.03 + i * 0.053), -1.075, 0); gs.push(g); }
    const bm = new THREE.Mesh(mergeGeometries(gs), std({ color: s < 0 ? '#c0392b' : '#e8a33a', roughness: 0.4 })); piv.add(bm); }
  // розкладачка, ковдра, подушка
  const cot = new THREE.Group(); cot.position.set(-1.5, 0, -4.55); br.add(cot); S.cot = cot;
  box(1.9, 0.08, 0.75, std({ color: '#55606a', metalness: 0.5 }), 0, 0.4, 0, cot, 0.015);
  for (const [x, z] of [[-0.9, -0.33], [0.9, -0.33], [-0.9, 0.33], [0.9, 0.33]]) cyl(0.02, 0.4, frameM, x, 0.2, z, cot);
  const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.35, 6, 12), std({ color: '#f4f0e6' })); pil.rotation.x = Math.PI / 2; pil.rotation.z = Math.PI / 2; pil.position.set(-0.75, 0.53, 0); pil.scale.set(1, 1, 0.55); pil.castShadow = true; cot.add(pil);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.8, 8, 2, 4), std({ map: tex(cv(256, 256, (x, w, h) => { x.fillStyle = '#3e6a8a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8a33a'; for (let k = 0; k < w; k += 48) x.fillRect(k, 0, 16, h); for (let k = 0; k < h; k += 48) x.fillRect(0, k, w, 10); })), roughness: 1 }));
  blanket.position.set(0.25, 0.53, 0); blanket.castShadow = true; cot.add(blanket); S.blanket = blanket;
  // коробки, лампочка, календар із пилом
  for (let i = 0; i < 7; i++) { const w = 0.35 + rnd() * 0.25; box(w, 0.3 + rnd() * 0.2, w, std({ color: '#b8915a', roughness: 0.95 }), -2.6 + (i % 3) * 0.12, 0.2 + Math.floor(i / 3) * 0.42, -3.0 - (i % 2) * 0.5, br, 0.015).rotation.y = rnd() * 0.4; }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), std({ color: '#fff', emissive: '#ffd08a', emissiveIntensity: 6 })); bulb.position.set(-1.4, 2.55, -3.9); br.add(bulb); S.bulb = bulb.material;
  cyl(0.004, 0.4, std({ color: '#222' }), -1.4, 2.8, -3.9, br);
  const calC = cv(400, 560, (x, w, h) => { x.fillStyle = '#f4f0e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0392b'; x.fillRect(0, 0, w, 110); x.fillStyle = '#fff'; x.font = '900 72px Inter'; x.textAlign = 'center'; x.fillText('2023', w / 2, 80);
    x.fillStyle = INK; x.font = '900 34px Inter'; x.fillText('ГРУДЕНЬ', w / 2, 160); x.font = '700 26px Inter'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const d = r * 7 + c - 3; if (d > 0 && d < 32) x.fillText(String(d), 40 + c * 53, 220 + r * 64); }
    x.fillStyle = 'rgba(120,110,95,0.45)'; x.fillRect(0, 0, w, h); noise(x, w, h, 6000, 0.35, ['#8a8070', '#c8bfae']); });
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.56), std({ map: tex(calC), roughness: 0.95 })); cal.position.set(-0.6, 1.55, -5.12); br.add(cal); S.cal = cal;
  const web = tex(cv(256, 256, (x) => { x.strokeStyle = 'rgba(235,235,235,0.85)'; x.lineWidth = 1.5; x.translate(0, 0); for (let a = 0; a < 7; a++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a * 0.24) * 256, Math.sin(a * 0.24) * 256); x.stroke(); } for (let r = 30; r < 256; r += 28) { x.beginPath(); for (let a = 0; a < 7; a++) { const px = Math.cos(a * 0.24) * r, py = Math.sin(a * 0.24) * r; a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } }), 1, 1);
  const webM = new THREE.MeshStandardMaterial({ map: web, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
  for (const [x, y, z, ry] of [[-0.43, 1.86, -5.1, 0], [-2.9, 2.95, -5.1, Math.PI / 2]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.35), webM); w.position.set(x, y, z); w.rotation.set(0, ry, Math.PI); br.add(w); }
  // «Z-z-z» над сплячим (площини з текстом)
  S.zz = []; for (let i = 0; i < 3; i++) { const z = sign('Z', 0.18, 0.18, { bg: 'rgba(0,0,0,0)', fg: '#f4f0e6' }); z.material = new THREE.MeshBasicMaterial({ map: z.material.map, transparent: true, depthWrite: false }); br.add(z); S.zz.push(z); }

  // --- вулиця: фасад, вивіска «24», ліхтар, сніг, будинки ---
  const ext = new THREE.Group(); scene.add(ext); S.ext = ext;
  const facM = std({ map: brickTex(), roughness: 0.9 });
  const fac = wallWithHoles(18, 8, 0.3, [[-2.7, -0.2, 0.8, 2.5], [0.55, 1.65, 0, 2.25]], facM); fac.position.set(0, 0, D / 2 + 0.3); ext.add(fac);
  // вікна другого поверху (одні темні, одне світиться)
  const litT = tex(cv(128, 166, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffcf8a'); g.addColorStop(1, '#d8803e'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#8a3a2a'; x.fillRect(0, 0, 26, h); x.fillRect(w - 26, 0, 26, h); x.fillStyle = '#2a1a14'; x.fillRect(0, h - 14, w, 14);
    x.beginPath(); x.ellipse(70, h - 40, 20, 26, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(70, h - 74, 14, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(58, h - 82); x.lineTo(60, h - 100); x.lineTo(68, h - 86); x.moveTo(72, h - 86); x.lineTo(80, h - 100); x.lineTo(82, h - 82); x.fill();
    x.lineWidth = 6; x.strokeStyle = '#2a1a14'; x.beginPath(); x.moveTo(88, h - 20); x.quadraticCurveTo(108, h - 30, 100, h - 60); x.stroke(); }));
  for (let i = 0; i < 6; i++) { const lit = i === 3; const w = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.3), std({ color: lit ? '#000' : '#1a2238', emissive: lit ? '#ffffff' : '#000', emissiveMap: lit ? litT : null, emissiveIntensity: lit ? 0.9 : 0, roughness: 0.2 })); w.position.set(-6.5 + i * 2.6, 4.6, D / 2 + 0.48); ext.add(w); box(1.12, 1.42, 0.06, std({ color: '#e6e0d2' }), -6.5 + i * 2.6, 4.6, D / 2 + 0.44, ext); }
  // козирок
  const awn = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 1.0), std({ color: '#2f6f6a' })); awn.position.set(-0.5, 2.85, D / 2 + 0.85); awn.rotation.x = 0.18; awn.castShadow = true; ext.add(awn);
  const awnSnow = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 1.0), std({ color: '#eef2fa', roughness: 0.9 })); awnSnow.position.set(-0.5, 2.92, D / 2 + 0.83); awnSnow.rotation.x = 0.18; ext.add(awnSnow);
  // неонова вивіска «24»
  const neonC = cv(512, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.font = '900 200px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ff4fa0'; x.shadowBlur = 30; x.fillStyle = '#ff5aa8'; x.fillText('24', w * 0.33, h / 2 + 8); x.font = '900 70px Inter'; x.fillStyle = '#5ae8ff'; x.shadowColor = '#5ae8ff'; x.fillText('ГОДИНИ', w * 0.76, h / 2 + 4); });
  const neonT = tex(neonC); S.neonMat = std({ color: '#000', emissive: '#ffffff', emissiveMap: neonT, emissiveIntensity: 5, map: neonT, roughness: 0.4 });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), S.neonMat); neon.position.set(0.6, 3.6, D / 2 + 0.47); ext.add(neon); S.neon = neon;
  box(2.15, 1.1, 0.08, std({ color: '#1a1d22' }), 0.6, 3.6, D / 2 + 0.42, ext);
  // тротуар, дорога, сніг
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(30, 3), std({ map: snowTex(), roughness: 0.9 })); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.01, D / 2 + 1.8); walk.receiveShadow = true; ext.add(walk);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 8), std({ map: asphaltTex(), roughness: 0.7 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, D / 2 + 7.3); road.receiveShadow = true; ext.add(road);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std({ map: snowTex(), roughness: 0.95 })); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.02, 0); far.receiveShadow = true; ext.add(far);
  const curb = box(30, 0.15, 0.25, std({ color: '#9aa0a8' }), 0, 0.075, D / 2 + 3.3, ext);
  void curb;
  // ліхтар
  const lamp = new THREE.Group(); lamp.position.set(-4.2, 0, D / 2 + 3.0); ext.add(lamp); S.lampPos = V3(-4.2, 3.6, D / 2 + 2.6);
  cyl(0.07, 3.8, std({ color: '#2a2e36', metalness: 0.6 }), 0, 1.9, 0, lamp, 12, 0.02);
  box(0.06, 0.06, 0.6, std({ color: '#2a2e36' }), 0, 3.75, -0.3, lamp);
  const lh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), std({ color: '#fff', emissive: '#ffcf8a', emissiveIntensity: 8 })); lh.position.set(0, 3.6, -0.5); lamp.add(lh);
  // будинки навпроти і по боках
  for (let i = 0; i < 7; i++) { const w = 6 + rnd() * 3, h = 6 + rnd() * 8; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), std({ color: ['#6a5a6e', '#4e5a72', '#7a6250', '#5a6a5a'][i % 4], roughness: 0.9 })); b.position.set(-24 + i * 8, h / 2, D / 2 + 16); b.receiveShadow = true; ext.add(b);
    for (let r = 0; r < Math.floor(h / 2.6); r++) for (let c = 0; c < Math.floor(w / 1.8); c++) { const lit = rnd() < 0.18; const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), std({ color: lit ? '#000' : '#1a2032', emissive: lit ? '#ffc070' : '#000', emissiveIntensity: lit ? 1.4 : 0 })); wn.position.set(-24 + i * 8 - w / 2 + 0.9 + c * 1.8, 1.6 + r * 2.6, D / 2 + 12.98); wn.rotation.y = Math.PI; ext.add(wn); } }
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 10), std({ color: '#5a5060', roughness: 0.9 })); b.position.set(s * 13, 5, -1); ext.add(b); }
  // двір-кіт: вуличні коти під ліхтарем (силуети з очима, що світяться)
  S.yardCats = []; const catM = std({ color: '#2a2630', roughness: 0.9 }), eyeM = std({ color: '#000', emissive: '#c8ff5a', emissiveIntensity: 5 });
  for (let i = 0; i < 9; i++) { const c = new THREE.Group(); const sc = 0.7 + rnd() * 0.5; c.scale.setScalar(sc);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), catM); b.scale.set(1, 1.15, 0.8); b.position.y = 0.17; b.castShadow = true; c.add(b);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), catM); hd.position.y = 0.4; c.add(hd);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 8), catM); e.position.set(s * 0.06, 0.5, 0); e.rotation.z = -s * 0.3; c.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeM); ey.position.set(s * 0.035, 0.41, 0.085); c.add(ey); }
    const tl = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 12, Math.PI), catM); tl.position.set(0.12, 0.08, -0.05); tl.rotation.y = Math.PI / 2; c.add(tl);
    c.position.set(-5.2 + (i % 5) * 0.55 + rnd() * 0.2, 0, D / 2 + 1.4 + Math.floor(i / 5) * 0.6 + rnd() * 0.2); c.rotation.y = Math.PI + (rnd() - 0.5) * 0.8; ext.add(c); S.yardCats.push(c); }
  // миски біля котів
  for (let i = 0; i < 4; i++) { const m = cyl(0.09, 0.04, std({ color: '#d6453a' }), -4.9 + i * 0.5, 0.02, D / 2 + 2.3, ext, 16, 0.01); void m; }

  // --- реквізит покупців ---
  S.props = {};
  const P = S.props; const add = (n, g) => { g.visible = false; scene.add(g); P[n] = g; return g; };
  // молоко
  { const g = new THREE.Group(); const b = box(0.09, 0.2, 0.09, std({ map: tex(cv(128, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#3f7fc9'; x.fillRect(0, h * 0.55, w, h * 0.45); x.fillStyle = '#fff'; x.font = '900 34px Inter'; x.textAlign = 'center'; x.fillText('МОЛОКО', w / 2, h * 0.75); })) }), 0, 0.1, 0, g, 0.01);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.065, 0.06, 4), std({ color: '#ffffff' })); roof.rotation.y = Math.PI / 4; roof.position.y = 0.23; roof.scale.z = 0.7; g.add(roof); void b; add('milk', g); }
  // троянди
  { const g = new THREE.Group(); const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 16, 1, true), std({ color: '#f4f0e6', side: THREE.DoubleSide, roughness: 0.6 })); wrap.rotation.x = Math.PI; wrap.position.y = 0.21; g.add(wrap);
    for (let i = 0; i < 7; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), std({ color: '#c0392b', roughness: 0.6 })); const a = i * 0.9; r.position.set(Math.cos(a) * 0.06 * (i ? 1 : 0), 0.44 + (i ? 0 : 0.03), Math.sin(a) * 0.06 * (i ? 1 : 0)); r.castShadow = true; g.add(r); r.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), inkMat)); }
    add('roses', g); }
  // торт у коробці з вікном
  { const g = new THREE.Group(); cyl(0.16, 0.02, std({ color: '#dcdcdc', roughness: 0.3, metalness: 0.4 }), 0, 0.01, 0, g, 32, 0.008);
    cyl(0.13, 0.08, std({ color: '#c47a4a', roughness: 0.7 }), 0, 0.06, 0, g, 32, 0.01); cyl(0.135, 0.035, std({ color: '#f6d6e4', roughness: 0.55 }), 0, 0.115, 0, g, 32, 0.01);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), std({ color: '#c0182e', roughness: 0.3 })); c.position.set(Math.cos(a) * 0.095, 0.142, Math.sin(a) * 0.095); g.add(c); }
    add('cake', g); }
  // коробочка з каблучкою (кишеня)
  { const g = new THREE.Group(); box(0.07, 0.055, 0.07, std({ color: '#b8162e', roughness: 0.35 }), 0, 0, 0, g, 0.01); const lid = new THREE.Group(); lid.position.set(0, 0.028, -0.035); g.add(lid); box(0.07, 0.02, 0.07, std({ color: '#b8162e', roughness: 0.35 }), 0, 0.01, 0.035, lid, 0.01); P.ringLid = lid;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 20), std({ color: '#ffd76a', metalness: 1, roughness: 0.15, emissive: '#ffb000', emissiveIntensity: 0.4 })); ring.position.y = 0.04; g.add(ring);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.009), std({ color: '#e8f6ff', emissive: '#bfe6ff', emissiveIntensity: 2, roughness: 0.05 })); gem.position.y = 0.062; g.add(gem); add('ring', g); }
  // 12 банок котячого корму (піраміда 5+4+3)
  { const g = new THREE.Group(); const lab = tex(cv(256, 128, (x, w, h) => { x.fillStyle = '#f2d43a'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0392b'; x.fillRect(0, h * 0.35, w, h * 0.3); x.fillStyle = '#fff'; x.font = '900 30px Inter'; x.textAlign = 'center'; x.fillText('МЯУ', w / 2, h * 0.58); }));
    const cm = std({ map: lab, roughness: 0.35, metalness: 0.3 }); S.cans = [];
    let k = 0; for (const [n, y] of [[5, 0], [4, 1], [3, 2]]) for (let i = 0; i < n; i++) { const c = cyl(0.04, 0.05, cm, (i - (n - 1) / 2) * 0.085, 0.025 + y * 0.052, 0, g, 18, 0.006); S.cans.push(c); k++; }
    add('cans', g); }
  // клей, блискітки, батарейки
  { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.09, 6, 12), std({ color: '#f4f0e6' })); t.rotation.z = Math.PI / 2; t.position.y = 0.02; g.add(t); t.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 6, 12), inkMat)); const cap = cyl(0.012, 0.03, std({ color: '#d6453a' }), 0.07, 0.02, 0, g); cap.rotation.z = Math.PI / 2; add('glue', g); }
  { const g = new THREE.Group(); cyl(0.03, 0.08, new THREE.MeshStandardMaterial({ color: '#d0e8ff', transparent: true, opacity: 0.5, roughness: 0.1 }), 0, 0.04, 0, g, 18, 0.006); const gl = cyl(0.026, 0.06, std({ color: '#ffffff', emissive: '#e88aff', emissiveIntensity: 1.6, metalness: 0.8, roughness: 0.2 }), 0, 0.032, 0, g, 18); void gl; cyl(0.032, 0.02, std({ color: '#8a4fb5' }), 0, 0.09, 0, g, 18, 0.006); add('glitter', g); }
  { const g = new THREE.Group(); box(0.12, 0.16, 0.02, std({ map: tex(cv(128, 192, (x, w, h) => { x.fillStyle = '#2a2e36'; x.fillRect(0, 0, w, h); x.fillStyle = '#f2d43a'; x.fillRect(0, 0, w, 40); x.fillStyle = INK; x.font = '900 26px Inter'; x.textAlign = 'center'; x.fillText('AA ×4', w / 2, 30); for (let i = 0; i < 4; i++) { x.fillStyle = '#c9a227'; x.fillRect(14 + i * 26, 60, 20, 110); x.fillStyle = '#333'; x.fillRect(14 + i * 26, 60, 20, 18); } })) }), 0, 0.08, 0, g, 0.008); add('batt', g); }
  // свічки-цифри «4» і «0»
  { const g = new THREE.Group(); const cm = std({ color: '#e86a9a', roughness: 0.5 }); S.candleFlames = [];
    const digit = (ch, x) => { const c = sign(ch, 0.16, 0.2, { bg: 'rgba(0,0,0,0)', fg: '#e86a9a' }); const shape = c; void shape; const s = new THREE.Shape();
      if (ch === '4') { s.moveTo(0.03, 0); s.lineTo(0.055, 0); s.lineTo(0.055, 0.04); s.lineTo(0.075, 0.04); s.lineTo(0.075, 0.065); s.lineTo(0.055, 0.065); s.lineTo(0.055, 0.17); s.lineTo(0.03, 0.17); s.lineTo(-0.045, 0.06); s.lineTo(-0.045, 0.04); s.lineTo(0.03, 0.04); s.closePath(); const hl = new THREE.Path(); hl.moveTo(0.03, 0.065); hl.lineTo(-0.012, 0.065); hl.lineTo(0.03, 0.125); hl.closePath(); s.holes.push(hl); }
      else { s.absellipse(0, 0.085, 0.055, 0.085, 0, Math.PI * 2); const hl = new THREE.Path(); hl.absellipse(0, 0.085, 0.028, 0.058, 0, Math.PI * 2, true); s.holes.push(hl); }
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 16 }); geo.translate(0, 0, -0.0175);
      const m = new THREE.Mesh(geo, cm); m.castShadow = true; m.position.x = x; g.add(m); const o = new THREE.Mesh(geo, inkMat); o.scale.setScalar(1.06); o.position.y = -0.005; m.add(o);
      const wick = cyl(0.002, 0.02, std({ color: '#222' }), x + (ch === '4' ? 0.042 : 0), 0.185, 0, g); void wick;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), std({ color: '#fff', emissive: '#ffb040', emissiveIntensity: 8 })); fl.scale.set(1, 1.8, 1); fl.position.set(x + (ch === '4' ? 0.042 : 0), 0.21, 0); g.add(fl); S.candleFlames.push(fl); };
    digit('4', -0.07); digit('0', 0.07); add('candles', g); }
  // хліб у руках мами
  { const g = new THREE.Group(); const lf = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 6, 14), std({ color: '#c9853a', roughness: 0.8 })); lf.rotation.z = Math.PI / 2; lf.castShadow = true; g.add(lf); lf.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.24, 6, 14), inkMat)); add('bread', g); }
  // бульбашка репліки мами
  { const g = new THREE.Group(); const c = cv(640, 300, (x, w, h) => { x.fillStyle = '#ffffff'; x.strokeStyle = INK; x.lineWidth = 12; x.beginPath(); x.roundRect(10, 10, w - 20, h - 80, 60); x.fill(); x.stroke(); x.beginPath(); x.moveTo(140, h - 76); x.lineTo(110, h - 10); x.lineTo(210, h - 76); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(132, h - 84, 84, 16);
      x.fillStyle = INK; x.font = '900 70px Inter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Мені завтра', w / 2, 82); x.fillStyle = '#d6453a'; x.font = '900 100px Inter'; x.fillText('40!', w / 2, 170); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.3), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true })); g.add(m); add('bubble', g); }
  return S;
}
