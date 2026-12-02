// «Чих» — 55 с, 9:16. Книга правил р13. Персонажі — генератор chargen.js.
// Час фільму F = час озвучки + 1.0 (до чиху Марка), + 1.9 після нього (вставлені паузи на чихи).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Character, Track, BASE } from './chargen.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 720), H = +(Q.get('h') || 1280), FPS = 30, TOTAL = 1650;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfd6e6, 26, 70);
const camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 120);
const S = H / 1280; // масштаб піксельних товщин

// ---------- утиліти ----------
const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const M = (o) => new THREE.MeshStandardMaterial(o);
function rbox(w, h, d, mat, r = 0.02) {
  r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-3, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
const at = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); parent.add(m); return m; };
const INK = '#2a1d17';
function noiseTex(base, var_, w = 256, rep = [1, 1], spots = 0) {
  return tex(w, w, (g) => { g.fillStyle = base; g.fillRect(0, 0, w, w);
    for (let k = 0; k < w * w * 0.08; k++) { g.globalAlpha = R() * var_; g.fillStyle = R() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(R() * w, R() * w, 2, 2); }
    for (let k = 0; k < spots; k++) { g.globalAlpha = 0.08 + R() * 0.1; g.fillStyle = '#000'; g.beginPath(); g.ellipse(R() * w, R() * w, 6 + R() * 20, 4 + R() * 10, R() * 3, 0, 7); g.fill(); } }, rep);
}
function label(text, { w = 512, h = 160, bg = '#f6e7c1', fg = INK, font = 'bold 96px Inter, sans-serif', border = INK } = {}) {
  return tex(w, h, (g) => { g.fillStyle = bg; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 22); g.fill(); g.lineWidth = 10; g.strokeStyle = border; g.stroke();
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); });
}

// ---------- матеріали ----------
const asphalt = M({ map: tex(512, 512, (g, w) => { g.fillStyle = '#4b4a50'; g.fillRect(0, 0, w, w); for (let k = 0; k < 9000; k++) { g.globalAlpha = R() * 0.25; g.fillStyle = R() < 0.5 ? '#9a98a0' : '#26252a'; g.fillRect(R() * w, R() * w, 2, 2); } g.globalAlpha = 0.25; g.strokeStyle = '#2a292e'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(R() * w, R() * w); for (let j = 0; j < 4; j++) g.lineTo(R() * w, R() * w); g.stroke(); } }, [8, 2]), roughness: 0.9 });
const tiles = M({ map: tex(256, 256, (g, w) => { g.fillStyle = '#b9b0a4'; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(30,${8 + R() * 6}%,${62 + R() * 8}%)`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } }, [20, 2]), roughness: 0.85 });
const grass = M({ map: tex(256, 256, (g, w) => { g.fillStyle = '#6aa64a'; g.fillRect(0, 0, w, w); for (let k = 0; k < 5000; k++) { g.globalAlpha = 0.5; g.fillStyle = R() < 0.5 ? '#8cc45c' : '#4f8a3a'; g.fillRect(R() * w, R() * w, 2, 5); } }, [10, 10]), roughness: 1 });
const curbMat = M({ color: 0xc9c4bc, roughness: 0.8 });

// ---------- ВУЛИЦЯ (z < 0) ----------
const street = new THREE.Group(); scene.add(street);
{ const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), asphalt); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -6.5); road.receiveShadow = true; street.add(road);
  for (let x = -38; x < 38; x += 4) at(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.14), M({ color: 0xf4efe2, roughness: 0.6 })), x, 0.005, -6.5, street).rotation.x = -Math.PI / 2;
  for (const [z0, z1] of [[-3, 0], [-13, -10]]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(80, z1 - z0), tiles); sw.rotation.x = -Math.PI / 2; sw.position.set(0, 0.12, (z0 + z1) / 2); sw.receiveShadow = true; street.add(sw);
    at(rbox(80, 0.14, 0.22, curbMat, 0.03), 0, 0.06, z0 < -5 ? -10 : -3, street); }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), grass); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.11, -54); lawn.receiveShadow = true; street.add(lawn);
}
// будинок (фасад до +z)
const plaster = (c) => M({ map: noiseTex(c, 0.08, 256, [3, 2], 6), roughness: 0.9 });
const roofTiles = (c) => M({ map: tex(256, 256, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 16, y * 32 + 32, 16, Math.PI, 0); g.lineTo(x * 32 + (y % 2) * 16 + 32, y * 32 + 32); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.stroke(); } }, [4, 2]), roughness: 0.75 });
const glass = M({ color: 0x5a7da8, roughness: 0.08, metalness: 0.3, emissive: 0x1a2a44, emissiveIntensity: 0.25 });
const frameMat = M({ color: 0xf6f0e2, roughness: 0.5 });
function window_(g, x, y, z, w = 0.9, h = 1.2, shutter = null, warm = false) {
  at(rbox(w + 0.14, h + 0.14, 0.1, frameMat, 0.02), x, y, z, g);
  const gl = at(new THREE.Mesh(new THREE.PlaneGeometry(w, h), warm ? M({ color: 0xffd28a, emissive: 0xffb050, emissiveIntensity: 0.6 }) : glass), x, y, z + 0.055, g);
  at(rbox(0.05, h, 0.04, frameMat, 0.01), x, y, z + 0.07, g); at(rbox(w, 0.05, 0.04, frameMat, 0.01), x, y + h * 0.15, z + 0.07, g);
  at(rbox(w + 0.3, 0.07, 0.22, frameMat, 0.02), x, y - h / 2 - 0.08, z + 0.08, g);
  if (shutter) for (const sd of [-1, 1]) { const sh = at(rbox(w * 0.45, h + 0.1, 0.05, M({ color: shutter, roughness: 0.6 }), 0.015), x + sd * (w / 2 + w * 0.27), y, z + 0.04, g); for (let i = 0; i < 7; i++) at(rbox(w * 0.4, 0.025, 0.02, M({ color: shutter }), 0.005), 0, -h / 2 + 0.1 + i * h / 7, 0.03, sh); }
  // квіткова скринька
  if (R() < 0.5) { at(rbox(w + 0.1, 0.18, 0.22, M({ color: 0x8a5a3a }), 0.02), x, y - h / 2 - 0.22, z + 0.15, g); for (let i = 0; i < 6; i++) at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M({ color: [0xe8556b, 0xf4d04a, 0xf6f2ea][i % 3] })), x - w / 2 + 0.1 + i * w / 5.5, y - h / 2 - 0.08, z + 0.17, g); }
  return gl;
}
function house(x, z, w, d, h, wall, roof, shutter, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); street.add(g);
  const body = at(rbox(w, h, d, plaster(wall), 0.05), 0, h / 2, -d / 2, g);
  at(rbox(w + 0.2, 0.45, d + 0.2, M({ color: 0x8c8378, roughness: 0.9 }), 0.03), 0, 0.22, -d / 2, g); // цоколь
  at(rbox(w + 0.3, 0.14, 0.3, frameMat, 0.03), 0, h, 0.0, g); // карниз
  // дах (двосхилий)
  const rs = new THREE.Shape(); rs.moveTo(-w / 2 - 0.35, 0); rs.lineTo(0, h * 0.42); rs.lineTo(w / 2 + 0.35, 0); rs.closePath();
  const rg = new THREE.ExtrudeGeometry(rs, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, 0, -d - 0.25);
  const rm = at(new THREE.Mesh(rg, roofTiles(roof)), 0, h + 0.06, 0, g); rm.castShadow = rm.receiveShadow = true;
  at(rbox(0.5, 1.1, 0.5, plaster('#a86450'), 0.03), w * 0.25, h + h * 0.32, -d * 0.5, g); // комин
  const floors = opts.floors || 2, cols = opts.cols || 3;
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    const wx = -w / 2 + (c + 0.5) * w / cols, wy = 1.6 + f * (h - 1.2) / floors;
    if (f === 0 && c === Math.floor(cols / 2) && !opts.noDoor) continue;
    window_(g, wx, wy, 0.0, opts.win || 0.9, 1.15, shutter, opts.warm && R() < 0.3);
  }
  if (!opts.noDoor) { const dx = -w / 2 + (Math.floor(cols / 2) + 0.5) * w / cols;
    at(rbox(1.0, 2.0, 0.12, M({ color: opts.door || 0x6a3c2a, roughness: 0.5 }), 0.03), dx, 1.0 + 0.45, 0.02, g);
    at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), M({ color: 0xd8b04a, metalness: 0.8, roughness: 0.25 })), dx + 0.35, 1.45, 0.12, g);
    at(rbox(1.6, 0.08, 0.8, M({ color: 0x7a4a2c }), 0.02), dx, 2.65, 0.35, g); // козирок
    at(rbox(1.3, 0.2, 0.6, M({ color: 0xbfb4a6 }), 0.02), dx, 0.1, 0.3, g); }
  if (opts.sign) { const t = label(opts.sign, { w: 1024, h: 220, bg: '#f4e2b0', font: 'bold 150px Inter, sans-serif' }); at(new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, w * 0.6 * 220 / 1024), M({ map: t, roughness: 0.5 })), 0, h - 0.55, 0.09, g); }
  return g;
}
// протилежний бік вулиці (фасади на z = -13)
const H1 = house(-1.4, -13.2, 7.2, 6, 6.2, '#f2c98a', '#b8503c', 0x3f7a6a, { cols: 3 });          // зникає першим
house(-10.4, -13.2, 7.6, 6, 6.8, '#a9cbe0', '#5a5f6e', 0xf2f0e6, { cols: 3, door: 0x2f4f7d });
house(13.6, -13.2, 7.0, 6, 6.0, '#e9a3a0', '#6a4a3a', 0xf6f0e2, { cols: 3, door: 0x3a6a4a });
house(-19.2, -13.2, 7.4, 6, 6.4, '#d8e0a0', '#8a3a30', 0x6a4a8a, { cols: 3 });
house(21.8, -13.2, 6.6, 6, 6.6, '#c9b8e6', '#4a5a6a', 0xe8d8a8, { cols: 3 });
// школа за будинками (вища), з вивіскою
const SCHOOL = house(-3.6, -22.5, 12, 7, 9.5, '#e8d3b0', '#7a3a2c', 0x2f5a8a, { floors: 3, cols: 5, sign: 'ШКОЛА №5', door: 0x2f5a8a });
{ const pole = at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 8), M({ color: 0xd0d0d0, metalness: 0.6, roughness: 0.3 })), 4.8, 2 + 9.5, -2, SCHOOL);
  at(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), M({ color: 0x3a7ad0, side: THREE.DoubleSide })), 5.4, 12.9, -2, SCHOOL);
  const clock = at(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 32), M({ color: 0xf6f0e2 })), 0, 7.2, 0.12, SCHOOL); clock.rotation.x = Math.PI / 2; }
// канал і міст у прогалині між будинками (x 3..9)
const canal = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 30), M({ color: 0x3f86b8, roughness: 0.08, metalness: 0.2, emissive: 0x0a2a44, emissiveIntensity: 0.3 })); canal.rotation.x = -Math.PI / 2; canal.position.set(6.4, 0.02, -28); street.add(canal);
for (const sx of [4.0, 8.8]) at(rbox(0.5, 0.5, 30, M({ color: 0xa39a8c }), 0.05), sx, 0.2, -28, street);
const BRIDGE = new THREE.Group(); BRIDGE.position.set(6.4, 0, -21.5); street.add(BRIDGE);
{ const sh = new THREE.Shape(); sh.moveTo(-4.2, 0); sh.lineTo(-4.2, 1.2); sh.quadraticCurveTo(0, 3.4, 4.2, 1.2); sh.lineTo(4.2, 0); sh.lineTo(2.6, 0); sh.quadraticCurveTo(0, 2.4, -2.6, 0); sh.closePath();
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }); bg.translate(0, 0, -1.1);
  const b = new THREE.Mesh(bg, M({ map: noiseTex('#c98a5a', 0.12, 256, [2, 1], 10), roughness: 0.8 })); b.castShadow = b.receiveShadow = true; BRIDGE.add(b);
  for (const sz of [-1.1, 1.1]) for (let i = 0; i <= 10; i++) { const u = -4 + i * 0.8, y = 1.2 + (2.2 * (1 - (u / 4.2) ** 2)) * 0.5 + 0.3; at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), M({ color: 0x3a3a40, metalness: 0.5, roughness: 0.4 })), u, y + 0.35, sz, BRIDGE); }
  for (const sz of [-1.1, 1.1]) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-4.2, 1.9, sz), new THREE.Vector3(0, 4.0, sz), new THREE.Vector3(4.2, 1.9, sz)); at(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 8), M({ color: 0x3a3a40, metalness: 0.5, roughness: 0.4 })), 0, 0, 0, BRIDGE); }
  for (const sx of [-4.4, 4.4]) { at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), M({ color: 0x2a2a30 })), sx, 2.6, 1.0, BRIDGE); at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), M({ color: 0xffe6a8, emissive: 0xffc860, emissiveIntensity: 1.2 })), sx, 3.95, 1.0, BRIDGE); }
}
// дерева, ліхтарі, лавка, урна
function tree(x, z, s = 1, blossom = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); street.add(g);
  const tr = at(new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.4 * s, 10), M({ map: noiseTex('#6a4a32', 0.25, 128, [1, 2]), roughness: 0.9 })), 0, 1.2 * s, 0, g); tr.castShadow = true;
  const cols = blossom ? [0xf3b6c6, 0xf8d3de, 0xe98fa8, 0xfbe7ee] : [0x5f9a48, 0x78b05a, 0x4d8a3c];
  for (let i = 0; i < 34; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.0 * s; const m = at(new THREE.Mesh(new THREE.SphereGeometry((0.32 + R() * 0.22) * s, 14, 10), M({ color: cols[i % cols.length], roughness: 0.8 })), Math.cos(a) * r, (2.5 + R() * 1.2 + (1 - r / s) * 0.4) * s, Math.sin(a) * r * 0.8, g); m.castShadow = true; }
  if (blossom) for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = 0.9 + R() * 0.35; at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M({ color: 0xffffff, emissive: 0xffe0ea, emissiveIntensity: 0.3 })), Math.cos(a) * r * s, (2.6 + R() * 1.3) * s, Math.sin(a) * r * 0.8 * s, g); }
  return g;
}
const TREE = tree(-3.4, -1.8, 1.0, true);
tree(-14, -11.2, 1.1); tree(9.5, -11.2, 1.05); tree(-24, -11.2, 1.0); tree(18, -1.6, 0.95, true);
function lamp(x, z) { at(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 10), M({ color: 0x2f3a40, metalness: 0.5, roughness: 0.4 })), x, 1.8, z, street); at(rbox(0.36, 0.42, 0.36, M({ color: 0x2f3a40 }), 0.05), x, 3.75, z, street); at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), M({ color: 0xfff2d0, emissive: 0xffd28a, emissiveIntensity: 1.2 })), x, 3.62, z, street); }
lamp(5.5, -2.6); lamp(-7.5, -2.6); lamp(-4.5, -10.4); lamp(12, -10.4);
{ const bench = new THREE.Group(); bench.position.set(-6.5, 0.12, -1.2); street.add(bench); for (let i = 0; i < 4; i++) at(rbox(1.8, 0.06, 0.12, M({ color: 0x9a6a3a }), 0.01), 0, 0.45 + (i > 1 ? 0.25 + (i - 2) * 0.16 : 0), -0.2 + (i < 2 ? i * 0.15 : 0.15), bench); for (const sx of [-0.8, 0.8]) at(rbox(0.06, 0.45, 0.4, M({ color: 0x2f3a40 }), 0.01), sx, 0.22, -0.1, bench);
  at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.6, 14), M({ color: 0x3a6a4a, roughness: 0.5 })), -4.9, 0.42, -2.6, street); }
// табло пилку
const POLLEN_BOARD = new THREE.Group(); POLLEN_BOARD.position.set(-5.0, 0, -2.7); street.add(POLLEN_BOARD);
at(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), M({ color: 0x2f3a40, metalness: 0.5 })), 0, 1.1, 0, POLLEN_BOARD);
const boardTex = [label('ПИЛОК: НИЗЬКИЙ', { w: 1024, h: 300, bg: '#2f6a4a', fg: '#e8ffe0', font: 'bold 120px Inter, sans-serif' }), label('ПИЛОК: ВИСОКИЙ!', { w: 1024, h: 300, bg: '#b8302a', fg: '#fff2c0', font: 'bold 120px Inter, sans-serif' })];
const boardMat = new THREE.MeshBasicMaterial({ map: boardTex[0] }); boardMat.color.setScalar(1.6);
at(rbox(1.5, 0.5, 0.08, M({ color: 0x2a2a30 }), 0.03), 0, 2.35, -0.02, POLLEN_BOARD);
at(new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.4), boardMat), 0, 2.35, 0.03, POLLEN_BOARD);
// машина тата (бік до камери)
const CAR = new THREE.Group(); CAR.position.set(-2.2, 0, -6.6); street.add(CAR);
{ const paint = M({ color: 0x2f9aa0, roughness: 0.25, metalness: 0.2 });
  at(rbox(3.6, 0.75, 1.7, paint, 0.25), 0, 0.72, 0, CAR);
  const cab = at(rbox(2.0, 0.75, 1.55, paint, 0.22), -0.15, 1.38, 0, CAR);
  for (const [wx, ww] of [[-0.62, 0.78], [0.3, 0.78]]) at(new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.5), M({ color: 0x9fc8e8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.35 })), wx, 1.42, 0.79, CAR);
  for (const wx of [-1.15, 1.15]) { const wh = at(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 22), M({ color: 0x232327, roughness: 0.8 })), wx, 0.36, 0.72, CAR); wh.rotation.x = Math.PI / 2;
    const hub = at(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 18), M({ color: 0xd8d8dc, metalness: 0.8, roughness: 0.25 })), wx, 0.36, 0.73, CAR); hub.rotation.x = Math.PI / 2; }
  for (const [lx, c] of [[1.78, 0xfff2c0], [-1.78, 0xe0403a]]) at(new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), M({ color: c, emissive: c, emissiveIntensity: 0.6 })), lx, 0.85, 0.55, CAR);
  at(rbox(3.7, 0.12, 1.75, M({ color: 0xd8d8dc, metalness: 0.7, roughness: 0.3 }), 0.05), 0, 0.42, 0, CAR);
  at(rbox(0.03, 0.55, 0.02, M({ color: 0x1f6a70 }), 0.005), -0.15, 0.8, 0.86, CAR); // шов дверей
}
// сонце
const sun = new THREE.DirectionalLight(0xfff0d6, 3.6); sun.position.set(14, 18, 10); sun.target.position.set(0, 0, -6);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 }); scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x7a6a4a, 1.0); scene.add(hemi);
// небо
const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: tex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f9ae0'); gr.addColorStop(0.5, '#a8d0f4'); gr.addColorStop(0.62, '#e6f2fb'); gr.addColorStop(1, '#e6f2fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { const x = R() * w, y = 80 + R() * 150; g.fillStyle = 'rgba(255,255,255,0.92)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 18, y - (k % 2) * 9, 30, 18, 0, 0, 7); g.fill(); } } }) }));
sky.material.color.setScalar(1.15); scene.add(sky);

// ---------- КУХНЯ (z 0..5, x -3.2..3.2) ----------
const kitchen = new THREE.Group(); scene.add(kitchen);
const wallK = M({ map: tex(512, 512, (g, w) => { g.fillStyle = '#f3e2b4'; g.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 64) for (let x = 0; x < w; x += 64) { g.strokeStyle = 'rgba(180,120,60,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 32, y + 32, 10, 0, 7); g.stroke(); g.fillStyle = 'rgba(214,110,80,0.4)'; g.beginPath(); g.arc(x + 32, y + 32, 4, 0, 7); g.fill(); } }, [4, 2]), roughness: 0.9 });
const tileK = M({ map: tex(256, 256, (g, w) => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, w, w); g.fillStyle = '#3a7a9a'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [6, 4]), roughness: 0.4 });
{ const fl = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.2), tileK); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.005, 2.6); fl.receiveShadow = true; kitchen.add(fl);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 5.6), M({ color: 0xf6f0e2 })); ceil.position.set(0, 2.85, 2.6); ceil.castShadow = true; kitchen.add(ceil);
  // передня стіна з вікном x∈[-1.5,1.5], y∈[0.95,2.3]
  const fw = (x0, x1, y0, y1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), wallK); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.1); m.castShadow = m.receiveShadow = true; kitchen.add(m); };
  fw(-3.4, -1.5, 0, 2.9); fw(1.5, 3.4, 0, 2.9); fw(-1.5, 1.5, 0, 0.95); fw(-1.5, 1.5, 2.3, 2.9);
  for (const [w, h, d, x, y, z] of [[6.8, 2.9, 0.2, 0, 1.45, 5.2], [0.2, 2.9, 5.4, -3.3, 1.45, 2.6], [0.2, 2.9, 5.4, 3.3, 1.45, 2.6]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallK); m.position.set(x, y, z); m.receiveShadow = m.castShadow = true; kitchen.add(m); }
  // фартух, плінтус
  at(rbox(6.4, 0.08, 0.06, M({ color: 0x8a5a3a }), 0.01), 0, 0.04, 0.03, kitchen);
  // рама вікна, підвіконня
  at(rbox(3.2, 0.1, 0.32, frameMat, 0.02), 0, 0.92, 0.08, kitchen); at(rbox(3.1, 0.08, 0.12, frameMat, 0.02), 0, 2.32, 0.0, kitchen);
  for (const x of [-1.52, 0, 1.52]) at(rbox(0.08, 1.4, 0.12, frameMat, 0.02), x, 1.62, 0.0, kitchen);
  // фіранки
  const cm = M({ color: 0xe8664a, roughness: 0.95, side: THREE.DoubleSide, map: tex(64, 64, (g) => { g.fillStyle = '#e8664a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f6efe2'; for (const [x, y] of [[16, 16], [48, 48]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }, [4, 6]) });
  for (const cx of [-1.75, 1.75]) { const gg = new THREE.PlaneGeometry(0.55, 1.7, 24, 1); const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 36) * 0.03); gg.computeVertexNormals(); const c = at(new THREE.Mesh(gg, cm), cx, 1.75, 0.12, kitchen); c.castShadow = true; }
  // шафки біля задньої стіни
  const cab = M({ color: 0x4f8a8a, roughness: 0.5 }), top = M({ color: 0xe8e2d6, roughness: 0.35 });
  for (let i = 0; i < 4; i++) { at(rbox(0.9, 0.86, 0.6, cab, 0.02), -1.4 + i * 0.95, 0.43, 4.8, kitchen); at(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6), M({ color: 0xd8b04a, metalness: 0.8, roughness: 0.25 })), -1.4 + i * 0.95, 0.7, 4.49, kitchen);
    at(rbox(0.9, 0.7, 0.35, cab, 0.02), -1.4 + i * 0.95, 2.05, 4.98, kitchen); }
  at(rbox(3.9, 0.06, 0.66, top, 0.01), 0.025, 0.89, 4.78, kitchen);
  // холодильник з магнітами
  at(rbox(0.8, 1.9, 0.7, M({ color: 0xf2efe8, roughness: 0.3 }), 0.06), -2.75, 0.95, 4.55, kitchen);
  for (let i = 0; i < 5; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 12), M({ color: [0xe8556b, 0xf4d04a, 0x3a7ad0, 0x5fa85a, 0xe8954a][i] })), -2.75 + (R() - 0.5) * 0.5, 1.1 + R() * 0.7, 4.19, kitchen).rotation.x = Math.PI / 2;
  // полиця з банками
  at(rbox(1.6, 0.05, 0.25, M({ color: 0x8a5a3a }), 0.01), 2.3, 1.75, 4.95, kitchen).rotation.y = 0;
  for (let i = 0; i < 5; i++) at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 14), M({ color: [0xf4d04a, 0xe8556b, 0x8a5a3a, 0x5fa85a, 0xe8954a][i], roughness: 0.2, transparent: true, opacity: 0.9 })), 1.7 + i * 0.3, 1.89, 4.95, kitchen);
  // годинник, картина
  const clk = at(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 32), M({ color: 0xf6f0e2 })), -2.0, 2.3, 5.08, kitchen); clk.rotation.x = Math.PI / 2;
  // підвісна лампа над столом
  at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 6), M({ color: 0x222222 })), -0.2, 2.45, 2.6, kitchen);
  at(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 24, 1, true), M({ color: 0xe8954a, side: THREE.DoubleSide, emissive: 0xffa050, emissiveIntensity: 0.4 })), -0.2, 2.0, 2.6, kitchen);
  at(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(7) })), -0.2, 1.9, 2.6, kitchen);
}
const kLamp = new THREE.PointLight(0xffc27a, 6, 7, 1.4); kLamp.position.set(-0.2, 1.85, 2.6); kLamp.castShadow = true; kLamp.shadow.mapSize.set(1024, 1024); kLamp.shadow.bias = -0.002; scene.add(kLamp);
const kFill = new THREE.PointLight(0xfff0e0, 3.5, 8, 1.2); kFill.position.set(0, 2.1, 1.0); scene.add(kFill); // світло від вікна
const kKey = new THREE.DirectionalLight(0xfff2dc, 0.0); kKey.position.set(0.5, 2.5, -3); kKey.target.position.set(0, 0.8, 3); scene.add(kKey, kKey.target);
// стіл з картатою скатертиною, тарілка з брокколі
const TABLE = new THREE.Group(); TABLE.position.set(-0.15, 0, 2.6); kitchen.add(TABLE);
{ const cloth = M({ map: tex(128, 128, (g) => { g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(214,64,58,0.75)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 32, 0, 16, 128); g.fillRect(0, i * 32, 128, 16); } }, [3, 2]), roughness: 0.85 });
  at(rbox(1.5, 0.06, 0.95, cloth, 0.015), 0, 0.76, 0, TABLE);
  for (const [dx, dz] of [[-0.65, -0.38], [0.65, -0.38], [-0.65, 0.38], [0.65, 0.38]]) at(rbox(0.06, 0.74, 0.06, M({ color: 0x8a5a3a }), 0.01), dx, 0.37, dz, TABLE);
  at(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.03, 28), M({ color: 0xf6f8fa, roughness: 0.15 })), 0.35, 0.805, 0.1, TABLE);
  at(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 18), M({ color: 0xe8954a, roughness: 0.2 })), -0.4, 0.84, 0.05, TABLE);
  at(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.06, 20), M({ color: 0x5a3a26 })), -0.1, 0.81, -0.25, TABLE);
}
const BROC = new THREE.Group(); BROC.position.set(0.35, 0.83, 0.1); TABLE.add(BROC);
{ const g = M({ color: 0x4f9a3a, roughness: 0.8, flatShading: true }); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.position.set((i - 1) * 0.07, 0, (i % 2) * 0.04); BROC.add(b);
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.09, 8), M({ color: 0x9ac46a })), 0, 0.03, 0, b);
    for (let k = 0; k < 7; k++) at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 0), g), Math.cos(k) * 0.03, 0.09 + (k % 3) * 0.01, Math.sin(k) * 0.03, b); } }
// підвіконня: чарівна квітка і звичайні вазони
const FLOWERPOT = new THREE.Group(); FLOWERPOT.position.set(0.7, 0.98, 0.12); scene.add(FLOWERPOT);
at(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.17, 20), M({ color: 0xc8643c, roughness: 0.6 })), 0, 0.085, 0, FLOWERPOT);
at(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 24), M({ color: 0xb05530 })), 0, 0.17, 0, FLOWERPOT).rotation.x = Math.PI / 2;
const FLOWER = new THREE.Group(); FLOWER.position.set(0, 0.17, 0); FLOWERPOT.add(FLOWER);
{ at(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.32, 8), M({ color: 0x4f8a3a })), 0, 0.16, 0, FLOWER);
  for (const sd of [-1, 1]) { const lf = at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), M({ color: 0x5fa84a, side: THREE.DoubleSide })), sd * 0.05, 0.12, 0, FLOWER); lf.scale.set(1, 0.35, 0.5); lf.rotation.z = sd * 0.5; }
  const head = new THREE.Group(); head.position.y = 0.36; FLOWER.add(head); FLOWER.userData.head = head;
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.02; at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M({ color: [0xff8ac8, 0xffb3dc, 0xd77ad8][i % 3], emissive: 0xff70c0, emissiveIntensity: 0.35, roughness: 0.7 })), Math.cos(a) * r, Math.sin(a * 1.3) * 0.04, Math.sin(a) * r, head); }
  at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M({ color: 0xffe066, emissive: 0xffd040, emissiveIntensity: 2.5 })), 0, 0.02, 0.06, head);
}
for (const [x, c] of [[-1.0, 0x5f9a48], [-0.4, 0x78b05a], [1.25, 0x5f9a48]]) { const p = new THREE.Group(); p.position.set(x, 0.98, 0.12); kitchen.add(p); at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.13, 16), M({ color: 0xd88a5a })), 0, 0.065, 0, p); for (let i = 0; i < 6; i++) { const l = at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M({ color: c })), Math.cos(i) * 0.03, 0.18 + (i % 2) * 0.05, Math.sin(i) * 0.03, p); l.scale.set(0.5, 1.4, 0.2); l.rotation.y = i; } }

// ---------- кіт (намальований у стилі героїв) ----------
const catTex = tex(256, 256, (g) => { g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = '#e8954a';
  const P = new Path2D(); P.ellipse(128, 170, 62, 58, 0, 0, 7); P.moveTo(178, 190); P.ellipse(128, 92, 52, 46, 0, 0, 7);
  P.moveTo(86, 70); P.lineTo(92, 26); P.lineTo(118, 52); P.closePath(); P.moveTo(170, 70); P.lineTo(164, 26); P.lineTo(138, 52); P.closePath();
  g.fill(P); g.stroke(P); g.beginPath(); g.moveTo(184, 196); g.quadraticCurveTo(240, 190, 226, 130); g.lineWidth = 22; g.stroke(); g.lineWidth = 13; g.strokeStyle = '#e8954a'; g.stroke();
  g.fillStyle = '#fff6e6'; g.beginPath(); g.ellipse(128, 190, 32, 30, 0, 0, 7); g.fill();
  for (const x of [108, 148]) { g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(x, 90, 14, 18, 0, 0, 7); g.fill(); g.fillStyle = '#2a1d17'; g.beginPath(); g.ellipse(x, 93, 10, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, 86, 4, 0, 7); g.fill(); }
  g.fillStyle = '#e86a7a'; g.beginPath(); g.moveTo(122, 108); g.lineTo(134, 108); g.lineTo(128, 115); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; for (const s of [-1, 1]) for (const k of [0, 8]) { g.beginPath(); g.moveTo(128 + s * 20, 112 + k); g.lineTo(128 + s * 50, 106 + k * 1.4); g.stroke(); } }, [1, 1]);
const CAT = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), M({ map: catTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); CAT.castShadow = true; street.add(CAT);
// ---------- ефекти: «пуф», іскри, пилок ----------
const puffTex = tex(256, 256, (g) => { const P = new Path2D(); for (const [x, y, r] of [[128, 140, 70], [80, 150, 46], [176, 150, 46], [104, 104, 50], [156, 102, 48], [128, 80, 40]]) { P.moveTo(x + r, y); P.arc(x, y, r, 0, 7); }
  g.fillStyle = INK; g.fill(P); g.save(); g.translate(0, 0); g.lineWidth = 12; g.strokeStyle = INK; g.stroke(P); g.restore(); g.fillStyle = '#ffffff'; g.fill(P); g.fillStyle = 'rgba(180,190,210,0.45)'; g.save(); g.clip(P); g.translate(14, 16); g.fillStyle = 'rgba(160,170,200,0.4)'; g.fill(P); g.restore(); }, [1, 1]);
const starTex = tex(128, 128, (g) => { g.translate(64, 64); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 52, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#ffe36a'; g.fill(); }, [1, 1]);
const dotTex = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,220,1)'); r.addColorStop(0.35, 'rgba(255,230,120,0.9)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }, [1, 1]);
const FX = []; // {t0, dur, obj, upd}
function sprite(map, size, additive = false, hdr = 1) { const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }); m.color.setScalar(hdr); const s = new THREE.Sprite(m); s.scale.setScalar(size); scene.add(s); s.visible = false; return s; }
// «пуф»: хмарки з контуром розлітаються, ростуть і тануть + зірочки
function poof(t0, center, size = 1, n = 9) {
  const parts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + R(), r = size * (0.25 + R() * 0.3); parts.push({ s: sprite(puffTex, size * (0.45 + R() * 0.4)), dir: new THREE.Vector3(Math.cos(a) * r, (Math.sin(a) * 0.6 + 0.4) * r, (R() - 0.5) * r * 0.5), k: 0.8 + R() * 0.6 }); }
  for (let i = 0; i < Math.round(n * 0.8); i++) { const a = R() * Math.PI * 2, r = size * (0.6 + R() * 0.6); parts.push({ s: sprite(starTex, size * (0.12 + R() * 0.1), false, 1.3), dir: new THREE.Vector3(Math.cos(a) * r, Math.abs(Math.sin(a)) * r + 0.3 * size, (R() - 0.5) * r * 0.4), k: 1, star: true, spin: (R() - 0.5) * 8 }); }
  FX.push({ t0, dur: 1.1, upd: (u) => { for (const p of parts) { const e = 1 - Math.pow(1 - Math.min(1, u * 1.6), 3); p.s.visible = u > 0 && u < 1; p.s.position.copy(center).addScaledVector(p.dir, e);
        const sc = p.star ? (u < 0.15 ? u / 0.15 : 1 - Math.max(0, (u - 0.6) / 0.4)) : (0.4 + e * 0.8) * (1 - Math.max(0, (u - 0.55) / 0.45));
        p.s.material.opacity = p.star ? 1 : 1 - Math.max(0, (u - 0.5) / 0.5); p.s.scale.setScalar(Math.max(0.001, sc) * p.base); if (p.star) p.s.material.rotation = p.spin * u; } } });
  for (const p of parts) p.base = p.s.scale.x;
}
// пилок: хмара сяйливих частинок
function pollenCloud(t0, dur, from, to, n, spread, hdr = 3) {
  const parts = []; for (let i = 0; i < n; i++) parts.push({ s: sprite(dotTex, 0.04 + R() * 0.05, true, hdr), o: new THREE.Vector3((R() - 0.5) * spread, (R() - 0.5) * spread, (R() - 0.5) * spread), d: R() * 0.35, w: R() * 6 });
  FX.push({ t0, dur, upd: (u) => { for (const p of parts) { const v = Math.max(0, Math.min(1, (u - p.d) / (1 - p.d))); p.s.visible = u > p.d && u < 1; const e = 1 - Math.pow(1 - v, 2);
      p.s.position.copy(from).lerp(to, e).addScaledVector(p.o, 0.3 + e).add(new THREE.Vector3(Math.sin(u * 9 + p.w) * 0.05, Math.sin(u * 7 + p.w) * 0.04, 0)); p.s.material.opacity = Math.sin(Math.PI * v); } } });
}
// постійний пилок у повітрі (вулиця навесні, кухня біля квітки)
const AIR = []; for (let i = 0; i < 140; i++) AIR.push({ s: sprite(dotTex, 0.03 + R() * 0.04, true, 2.2), p: new THREE.Vector3((R() - 0.5) * 9, 0.4 + R() * 3.2, -0.5 - R() * 7), ph: R() * 6 });
const AIRK = []; for (let i = 0; i < 40; i++) AIRK.push({ s: sprite(dotTex, 0.02 + R() * 0.025, true, 3), p: new THREE.Vector3((R() - 0.5) * 0.7, 0.2 + R() * 0.5, (R() - 0.5) * 0.4), ph: R() * 6 });
// «пуф» зникнення об'єкта: стиск → підстрибує → зменшується з обертом
function vanish(obj, t, t0, back = null) {
  const base = obj.userData.base ??= obj.scale.clone();
  let k = 1; if (t >= t0) { const u = (t - t0) / 0.35; k = u < 0.3 ? 1 + 0.12 * Math.sin(u / 0.3 * Math.PI) : Math.max(0, 1 - (u - 0.3) / 0.7); }
  if (back !== null && t >= back) { const u = Math.min(1, (t - back) / 0.45); const c1 = 1.7, c3 = c1 + 1; k = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }
  obj.visible = k > 0.002; obj.scale.copy(base).multiplyScalar(Math.max(0.002, k));
}
// ---------- лічильник (2D-інфографіка, §3) ----------
const cntCanvas = document.createElement('canvas'); cntCanvas.width = 640; cntCanvas.height = 200;
const cntTex = new THREE.CanvasTexture(cntCanvas); cntTex.colorSpace = THREE.SRGBColorSpace;
const cntMat = new THREE.SpriteMaterial({ map: cntTex, depthTest: false, depthWrite: false, transparent: true }); const COUNTER = new THREE.Sprite(cntMat); COUNTER.renderOrder = 10; scene.add(COUNTER);
let cntLast = '';
function drawCounter(text, accent) { if (text === cntLast) return; cntLast = text; const g = cntCanvas.getContext('2d'); g.clearRect(0, 0, 640, 200);
  g.fillStyle = accent; g.beginPath(); g.roundRect(14, 20, 612, 160, 40); g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#ffffff'; g.font = '900 92px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = INK; g.strokeText(text, 320, 104); g.fillText(text, 320, 104); cntTex.needsUpdate = true; }

// ---------- герої (генератор) ----------
const CAST = {
  sola: { name: 'Соля', age: 'child', sex: 'f', heightM: 1.22, seed: 3, skin: '#fdd0a6', hair: { style: 'pigtails', color: '#c8622e', tie: '#3fae9a' }, eyeColor: '#4a2a18', facial: { freckles: true }, blush: 0.38,
    top: { type: 'tee', color: '#f4f1ea', pattern: 'stripes', alt: '#2f4f7d', sleeves: 'short' }, bottom: { type: 'overalls', color: '#5f9a55', cuff: true, buckle: '#e3b44a' }, socks: '#f2c94c', shoes: { type: 'boot', color: '#e0a02a', sole: '#7a4a2a' } },
  marko: { name: 'Марко', age: 'child', sex: 'm', heightM: 1.32, seed: 5, skin: '#f3c08e', hair: { style: 'curly', color: '#2e2320' }, eyeColor: '#2e1a10', glasses: { shape: 'round', color: '#2b2b2e' },
    top: { type: 'hoodie', color: '#ec7a2f', cord: '#f6efe2' }, bottom: { type: 'jeans', color: '#3d5f8c' }, shoes: { type: 'sneaker', color: '#3f8f6b' } },
  ostap: { name: 'Дід Остап', age: 'elder', sex: 'm', heightM: 1.7, seed: 9, skin: '#f6c9a0', build: 1.08, hair: { style: 'bald', color: '#e7e3dd' }, facial: { moustache: true, wrinkles: true, color: '#eeeae4' }, browCol: '#cfc9c0', browW: 1.5,
    glasses: { shape: 'rect', color: '#6b4a2a' }, top: { type: 'shirt', color: '#c9d6e8', pattern: 'plaid', alt: '#7a96c0' }, outer: { type: 'cardigan', color: '#8a5a3a', pattern: 'knit', alt: '#7a4c30', open: 0.42 },
    bottom: { type: 'pants', color: '#6d6a70' }, shoes: { type: 'flat', color: '#5a3a26' }, watch: '#c9a14a' },
  tato: { name: 'Тато', age: 'adult', sex: 'm', heightM: 1.8, seed: 17, skin: '#f0bf96', build: 1.05, hair: { style: 'short', color: '#7a4a2a' }, facial: { stubble: true },
    top: { type: 'shirt', color: '#f2d36a', pattern: 'plaid', alt: '#c8643c' }, bottom: { type: 'jeans', color: '#36506f' }, shoes: { type: 'boot', color: '#7a5030', sole: '#3a2418' } },
};
const blobTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, [1, 1], false);
class Actor {
  constructor(spec) {
    this.c = new Character(spec); const s = this.c.s; this.mpp = s.heightM / (s.heads * s.H);
    this.tex = new THREE.CanvasTexture(this.c.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const Wm = this.c.CW * this.mpp, Hm = this.c.CH * this.mpp, feet = this.c.footY * this.mpp;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(Wm, Hm).translate(0, feet - Hm / 2, 0), M({ map: this.tex, transparent: true, alphaTest: 0.35, roughness: 0.8, side: THREE.DoubleSide }));
    this.mesh.castShadow = true; this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 }); scene.add(this.mesh);
    this.ao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); this.ao.rotation.x = -Math.PI / 2; scene.add(this.ao);
    this.T = new Track(BASE); this.sp = { v: 0, x: 0, last: 0 };
  }
  hide() { this.mesh.visible = this.ao.visible = false; }
  place(x, y, z, st, faceCam = true) {
    this.mesh.visible = this.ao.visible = true; this.c.draw(st); this.tex.needsUpdate = true;
    this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, faceCam ? Math.atan2(camera.position.x - x, camera.position.z - z) : 0, 0);
    this.ao.position.set(x + st.rootX * this.c.s.H * this.mpp, y + 0.006, z + 0.02); const air = Math.max(0, -st.rootY); this.ao.scale.set(this.c.s.heightM * 0.4 * (1 - air), 0.26 * (1 - air), 1);
  }
}
const A = { sola: new Actor(CAST.sola), marko: new Actor(CAST.marko), ostap: new Actor(CAST.ostap), tato: new Actor(CAST.tato) };
const So = A.sola.T, Ma = A.marko.T, Os = A.ostap.T, Ta = A.tato.T;

// ---------- ТАЙМЛАЙН (секунди фільму) ----------
const f = (s) => Math.round(s * FPS);
// дублі: [початок, локація]
const TAKES = [[0, 'street1'], [5.08, 'kitchen1'], [10.28, 'street2'], [21.0, 'kitchen2']];
// чих героя: вдих (підготовка) → чих (ривок уперед) → відновлення
function sneeze(T, ts, k = 1, keep = {}) {
  const a = f(ts - 0.5), s = f(ts), r = f(ts + 0.5);
  const v = (n) => T.val(n, a);
  T.key('headRot', a, v('headRot')).key('headRot', s - 2, v('headRot') - 0.12 * k, 'io').key('headRot', s + 2, v('headRot') + 0.16 * k, 'out').key('headRot', r, v('headRot'), 'io');
  T.key('lean', a, v('lean')).key('lean', s - 2, v('lean') + 0.05 * k).key('lean', s + 2, v('lean') - 0.08 * k, 'out').key('lean', r, v('lean'));
  T.key('squash', a, 1).key('squash', s - 2, 1.04).key('squash', s + 2, 0.9, 'out').key('squash', r, 1);
  T.key('browUp', a, v('browUp')).key('browUp', s - 3, 9).key('browUp', s + 1, -2).key('browUp', r, v('browUp'));
  T.key('mouthOpen', a, v('mouthOpen')).key('mouthOpen', s - 3, 0.75).key('mouthOpen', s, 0.25).key('mouthOpen', r, v('mouthOpen'));
  T.key('mouthW', a, 1).key('mouthW', s - 3, 0.8).key('mouthW', s + 1, 0.5).key('mouthW', r, 1);
  T.key('blink', a, 0).key('blink', s - 6, 0.5).key('blink', s - 1, 1).key('blink', s + 6, 1).key('blink', s + 10, 0);
  T.key('noseTwitch', a - 10, 0).key('noseTwitch', a, 1).key('noseTwitch', s, 1).key('noseTwitch', s + 2, 0);
  T.key('smile', a, v('smile')).key('smile', s - 3, 0).key('smile', r, keep.smile ?? v('smile'));
}
const blinks = (T, list) => { for (const s of list) { const b = f(s); T.key('blink', b, 0).key('blink', b + 1, 0.55).key('blink', b + 2, 1).key('blink', b + 3, 1).key('blink', b + 4, 0.45).key('blink', b + 5, 0); } };
function speak(T, t0, syl, stress = []) {
  const sh = { a: [0.85, 1], o: [0.6, 0.7], u: [0.35, 0.55], i: [0.45, 1.15], m: [0, 0.9], e: [0.55, 1.1] };
  let fr = f(t0); const r0 = T.val('headRot', fr);
  for (const c of syl) { const [o, w] = sh[c]; T.key('mouthOpen', fr, o).key('mouthW', fr, w); fr += 4; }
  T.key('mouthOpen', fr + 3, 0.1).key('mouthW', fr + 3, 1);
  for (const k of stress) { const s = f(t0) + k * 4; T.key('headRot', s - 2, r0).key('headRot', s + 2, r0 + 0.06).key('headRot', s + 9, r0); }
}
// --- Дубль 1, вулиця: Соля чхає (0.35), будинок зникає (0.55), кіт висить і падає
const SN = { sola1: 0.35, broc: 8.1, school: 13.45, bridge: 15.05, car: 16.75, marko: 39.62, ostap: 53.45 };
So.key('smile', 0, 0.6).key('gx', 0, 0.1).key('browUp', 0, 2);
sneeze(So, SN.sola1, 1.1, { smile: 0.55 });
So.key('happy', f(1.4), 0).key('happy', f(1.5), 0).key('gx', f(1.6), 0.0).key('gx', f(2.0), -0.9).key('headTurn', f(1.8), 0).key('headTurn', f(2.2), -0.3);
So.move(f(2.1), 10, { 'armL.sh': 0.55, 'armL.el': 2.3, 'armR.sh': -0.55, 'armR.el': -2.3 }); // долоні до рота: «ой»
So.key('surprise', f(2.0), 0).key('surprise', f(2.3), 0.8).key('surprise', f(4.5), 0.6).key('mouthOpen', f(2.2), 0.4).key('mouthW', f(2.2), 0.6);
// --- Дубль 2, кухня: брокколі
So.key('surprise', f(5.0), 0).key('mouthOpen', f(5.0), 0).key('mouthW', f(5.0), 1).key('headTurn', f(5.0), 0).key('gx', f(5.0), 0.6).key('gy', f(5.0), 0.6)
  .move(f(5.0), 8, { 'armL.sh': 0.12, 'armL.el': 0.08, 'armR.sh': -0.12, 'armR.el': -0.08 }, 0).key('browTilt', f(5.6), 0).key('browTilt', f(6.0), 0.7).key('smile', f(5.6), 0.5).key('smile', f(6.0), -0.4);
sneeze(So, SN.broc, 1, { smile: 0.9 });
So.key('browTilt', f(8.4), 0).key('gx', f(8.6), 0.6).key('gx', f(9.0), 0).key('gy', f(9.0), 0).key('happy', f(9.0), 0).key('happy', f(9.1), 1).key('happy', f(10.1), 1).key('happy', f(10.2), 0)
  .move(f(9.0), 10, { 'armR.sh': -1.0, 'armR.el': -1.6 }); // «клас!» — великий палець
// --- Дубль 3, вулиця навесні: пилок (12.0), три чихи
So.key('happy', f(10.3), 0).move(f(10.3), 6, { 'armR.sh': -0.12, 'armR.el': -0.08 }, 0).key('smile', f(10.3), 0.6).key('gx', f(10.3), 0.3).key('headTurn', f(10.3), 0.15);
So.key('smile', f(11.6), 0.6).key('smile', f(12.1), -0.2).key('browTilt', f(11.8), 0).key('browTilt', f(12.2), -0.9).key('noseTwitch', f(12.0), 0).key('noseTwitch', f(12.3), 1);
for (const [k, t] of [['school', SN.school], ['bridge', SN.bridge], ['car', SN.car]]) sneeze(So, t, 1.15);
So.key('gx', f(13.6), -0.6).key('headTurn', f(13.7), -0.3).key('gx', f(15.2), 0.7).key('headTurn', f(15.3), 0.35).key('gx', f(17.0), 0.9).key('headTurn', f(17.1), 0.4);
So.move(f(18.0), 10, { 'armL.sh': 0.55, 'armL.el': 2.3, 'armR.sh': -0.55, 'armR.el': -2.3 }).key('surprise', f(18.0), 0).key('surprise', f(18.3), 0.9).key('mouthOpen', f(18.2), 0.45).key('mouthW', f(18.2), 0.6);
// тато в машині → сидить на асфальті, тримає уявне кермо
Ta.key('smile', 0, 0.6).key('gx', 0, -0.4).key('headTurn', 0, -0.2);
Ta.key('armL.sh', 0, 0.5).key('armL.el', 0, 1.4).key('armR.sh', 0, -0.5).key('armR.el', 0, -1.4); // руки на кермі
Ta.key('legL.hip', 0, 1.5).key('legR.hip', 0, -1.5).key('legL.knee', 0, 2.95).key('legR.knee', 0, -2.95); // по-турецьки
Ta.key('surprise', f(17.9), 0).key('surprise', f(18.2), 1).key('smile', f(17.9), 0.6).key('smile', f(18.1), 0).key('mouthOpen', f(18.1), 0.5).key('mouthW', f(18.1), 0.6).key('browUp', f(18.1), 8);
blinks(Ta, [19.5, 19.9]);
Ta.key('gx', f(19.4), -0.4).key('gx', f(19.8), 0.0).key('surprise', f(20.2), 0.7);
// --- Дубль 4, кухня: прищепка (22.5), тиша, шарнір, квітка, Марко, чих (39.62), повернення, брокколі, дід
So.key('surprise', f(20.95), 0).key('mouthOpen', f(20.95), 0).key('mouthW', f(20.95), 1).move(f(20.95), 6, { 'armL.sh': 0.12, 'armL.el': 0.08, 'armR.sh': -0.12, 'armR.el': -0.08 }, 0)
  .key('gx', f(21.0), -0.7).key('headTurn', f(21.0), -0.2).key('browTilt', f(21.0), -0.6).key('noseTwitch', f(21.0), 0.6).key('noseTwitch', f(22.6), 0.8).key('noseTwitch', f(22.9), 0);
So.key('pin', f(22.6), 0).key('pin', f(22.85), 1.15, 'back').key('pin', f(23.0), 1);
So.key('browTilt', f(23.0), -0.6).key('browTilt', f(23.4), 0.4).key('smile', f(23.0), 0.4).key('smile', f(23.5), 0.7).key('mouthW', f(23.5), 0.7); // «качка»
Os.key('turn', 0, 0.2).key('smile', 0, 0.55).key('gx', 0, 0.7).key('headTurn', 0, 0.35).key('browUp', 0, 2);
Os.move(f(21.6), 12, { 'armR.sh': -1.35, 'armR.el': -0.6 }).key('handR', 0, 0).key('browUp', f(21.6), 2).key('browUp', f(22.2), 7).move(f(23.2), 12, { 'armR.sh': -0.12, 'armR.el': -0.08 });
Os.key('smile', f(23.2), 0.55).key('smile', f(23.6), 0.85).key('mouthOpen', f(23.2), 0).key('mouthOpen', f(23.4), 0.3).key('mouthOpen', f(24.2), 0);
// тиша → шарнір: усі переводять погляд на підвіконня
for (const [T, gx] of [[So, 0.8], [Os, 0.9], [Ma, 0.5]]) T.key('gx', f(27.8), T.val('gx', f(27.8))).key('gx', f(28.4), gx).key('gy', f(27.8), 0).key('gy', f(28.4), 0.4).key('headTurn', f(28.0), T.val('headTurn', f(28.0))).key('headTurn', f(28.6), 0.45);
Ma.key('smile', 0, 0.5).key('gx', 0, -0.5).key('headTurn', 0, -0.3).key('turn', 0, -0.25).key('browTilt', f(25.7), 0).key('browTilt', f(26.4), -0.7).key('browTilt', f(28.2), 0);
Ma.move(f(25.8), 12, { 'armR.sh': -2.6, 'armR.el': -2.4 }).move(f(27.4), 12, { 'armR.sh': -0.12, 'armR.el': -0.08 }); // чухає потилицю
// Марко хапає вазон (33.2), тримає перед собою (34.0), пилок в обличчя (36.0), вдих, чих (39.62)
Ma.key('turn', f(32.8), -0.25).key('turn', f(33.4), 0.3).move(f(33.2), 12, { 'armL.sh': 1.0, 'armL.el': 0.9, 'armR.sh': -0.3, 'armR.el': -1.6 });
Ma.move(f(34.0), 14, { 'armL.sh': -0.18, 'armL.el': -0.85, 'armR.sh': 0.18, 'armR.el': 0.85 }).key('gx', f(34.0), 0.2).key('gy', f(34.0), 0.6).key('headTurn', f(34.0), 0.1).key('smile', f(34.0), 0.6).key('browTilt', f(34.2), 0.6);
Ma.key('surprise', f(36.0), 0).key('surprise', f(36.25), 1).key('browUp', f(36.0), 0).key('browUp', f(36.3), 10).key('mouthOpen', f(36.2), 0.4).key('mouthW', f(36.2), 0.6).key('blink', f(36.0), 0);
Ma.key('noseTwitch', f(36.6), 0).key('noseTwitch', f(37.0), 1).key('surprise', f(38.4), 0.4);
Ma.key('headRot', f(37.2), 0).key('headRot', f(38.9), -0.1).key('lean', f(37.2), 0).key('lean', f(38.9), 0.05);
sneeze(Ma, SN.marko, 1.5, { smile: 0.4 });
Ma.key('surprise', f(40.1), 0).key('surprise', f(40.4), 1).key('surprise', f(42.0), 0.3).key('gx', f(40.2), 0.2).key('gy', f(40.2), 0.7);
// повернення: усі дивляться у вікно (42.2), радіють; брокколі (46.5); «Я нічого не бачила!» (49.2)
for (const T of [So, Os, Ma]) T.key('gx', f(41.8), T.val('gx', f(41.8))).key('gx', f(42.3), -0.1).key('gy', f(42.3), -0.3).key('headTurn', f(42.0), T.val('headTurn', f(42.0))).key('headTurn', f(42.5), 0).key('happy', f(44.2), 0).key('happy', f(44.35), 1).key('happy', f(45.6), 1).key('happy', f(45.75), 0).key('smile', f(44.2), 1).key('mouthOpen', f(44.25), 0.6).key('mouthOpen', f(45.6), 0.15);
So.move(f(44.3), 10, { 'armL.sh': 2.7, 'armL.el': 0.3, 'armR.sh': -2.7, 'armR.el': -0.3 }).move(f(46.0), 12, { 'armL.sh': 0.12, 'armL.el': 0.08, 'armR.sh': -0.12, 'armR.el': -0.08 });
So.key('rootY', f(44.4), 0).key('rootY', f(44.7), -0.14, 'out').key('rootY', f(45.0), 0, 'in').key('squash', f(44.35), 0.92).key('squash', f(44.5), 1.05).key('squash', f(45.05), 0.93).key('squash', f(45.2), 1);
Ma.move(f(44.4), 10, { 'armR.sh': -2.9, 'armR.el': -0.2 }).move(f(46.0), 12, { 'armR.sh': -0.3, 'armR.el': -1.6 });
Os.move(f(44.5), 12, { 'armL.sh': 2.5, 'armL.el': 0.4 }).move(f(46.2), 12, { 'armL.sh': 0.12, 'armL.el': 0.08 });
// «Крім брокколі»: усі дивляться на Солю; вона невинно дивиться вгору й свистить
for (const T of [Os, Ma]) T.key('gx', f(46.4), T.val('gx', f(46.4))).key('gx', f(46.8), 0.8).key('gy', f(46.8), 0.2).key('browTilt', f(46.6), 0).key('browTilt', f(47.0), 0.6).key('smile', f(46.6), 1).key('smile', f(47.0), 0.2);
So.key('gx', f(46.6), 0).key('gx', f(47.0), 0.5).key('gy', f(47.0), -0.8).key('smile', f(46.6), 1).key('smile', f(47.0), 0.3).key('mouthOpen', f(47.0), 0.2).key('mouthW', f(47.0), 0.35).key('blushUp', f(46.8), 0).key('blushUp', f(47.3), 0.25);
So.move(f(46.9), 12, { 'armL.sh': -0.35, 'armL.el': -0.3, 'armR.sh': 0.35, 'armR.el': 0.3 }); // руки за спину
So.key('gx', f(49.1), 0.5).key('gx', f(49.3), 0).key('gy', f(49.3), 0).key('mouthW', f(49.2), 1); speak(So, 49.2, ['a', 'i', 'o', 'o', 'e', 'a', 'i', 'a'], [2]);
So.key('pin', f(49.15), 1).key('happy', f(50.6), 0).key('happy', f(50.75), 1).key('smile', f(50.7), 1);
// дід: ніс свербить (50.8), вдих, чих (53.45)
Os.key('gx', f(50.6), Os.val('gx', f(50.6))).key('gx', f(51.0), 0).key('gy', f(51.0), 0.5).key('browTilt', f(50.8), 0).key('browTilt', f(51.2), -0.8).key('noseTwitch', f(50.8), 0).key('noseTwitch', f(51.2), 1);
sneeze(Os, SN.ostap, 1.6);
// кліпання
blinks(So, [3.2, 6.6, 11.0, 25.2, 31.5, 41.0, 48.4]); blinks(Ma, [24.6, 30.1, 35.2, 43.0, 49.8]); blinks(Os, [21.4, 26.0, 31.2, 36.2, 43.4, 48.8]);

// ---------- жива камера: дублі ----------
const CAM = {
  street1: [[0.0, [0.95, 1.05, -0.45], [0.35, 1.0, -2.6], 60], [0.55, [1.0, 1.05, -0.4], [0.2, 1.7, -8], 64], [1.6, [1.1, 1.1, -0.3], [-0.4, 2.4, -12.5], 66], [3.4, [0.95, 1.05, -0.5], [0.35, 0.95, -2.7], 60], [5.08, [0.9, 1.02, -0.65], [0.35, 0.95, -2.6], 58]],
  kitchen1: [[5.08, [0.75, 1.15, 4.7], [0.3, 0.88, 2.9], 58], [7.4, [0.6, 1.08, 4.2], [0.2, 0.88, 2.8], 52], [9.0, [0.75, 1.05, 4.5], [0.35, 0.88, 3.0], 56], [10.28, [0.8, 1.05, 4.6], [0.35, 0.88, 3.0], 56]],
  street2: [[10.28, [-0.4, 1.3, -0.3], [-3.6, 2.6, -2.0], 64], [11.6, [-0.3, 1.3, -0.3], [-3.6, 3.0, -2.2], 66], [12.7, [0.9, 1.05, -0.2], [0.8, 2.3, -20], 68], [13.4, [0.85, 1.05, -0.25], [-0.6, 3.0, -20], 68],
    [14.9, [1.1, 1.2, -0.25], [4.6, 2.4, -20], 68], [16.4, [0.7, 1.02, -0.3], [-1.6, 1.3, -8], 66], [18.3, [0.3, 1.0, -0.6], [-2.0, 0.8, -6.5], 62], [19.4, [-2.15, 0.85, -3.7], [-2.35, 0.45, -6.5], 56], [21.0, [-2.15, 0.85, -3.9], [-2.35, 0.45, -6.5], 54]],
  kitchen2: [[21.0, [0.0, 1.3, 5.0], [-0.05, 0.95, 2.8], 68], [24.4, [-0.1, 1.25, 4.9], [0.0, 0.95, 2.7], 64], [26.2, [0.9, 1.3, 4.3], [0.4, 1.0, 1.5], 60], [28.6, [0.95, 1.2, 1.4], [0.7, 1.25, 0.15], 52],
    [31.6, [0.85, 1.25, 0.95], [0.7, 1.32, 0.15], 46], [33.2, [1.3, 1.25, 3.3], [1.0, 0.95, 1.5], 60], [35.6, [1.15, 1.15, 2.85], [1.02, 0.95, 1.6], 58], [38.8, [1.08, 1.12, 2.75], [1.02, 0.97, 1.6], 54],
    [41.4, [0.4, 1.3, 4.6], [0.0, 1.1, 0.0], 64], [44.0, [0.2, 1.4, 4.4], [0.1, 1.5, -6.0], 64], [46.3, [0.1, 1.25, 5.0], [0.0, 0.95, 2.7], 64], [48.9, [0.6, 1.1, 4.6], [0.4, 0.95, 3.0], 56], [50.8, [-0.3, 1.25, 4.8], [-0.45, 1.25, 2.9], 56], [53.0, [-0.4, 1.32, 4.4], [-0.45, 1.38, 2.9], 50], [55.0, [-0.4, 1.32, 4.35], [-0.45, 1.38, 2.9], 50]],
};
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const V = (a) => new THREE.Vector3(...a);
function camAt(t, take) {
  const K = CAM[take]; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [t0, p0, c0, fv0] = K[i], [t1, p1, c1, fv1] = K[i + 1], u = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const pos = V(p0).lerp(V(p1), u); pos.y += Math.sin(u * Math.PI) * 0.05; const tgt = V(c0).lerp(V(c1), u);
  pos.x += Math.sin(t * 1.3) * 0.008; pos.y += Math.sin(t * 1.7 + 1) * 0.006;
  return { pos, tgt, fov: fv0 + (fv1 - fv0) * u, roll: (i % 2 ? -1 : 1) * 0.022 * Math.sin(u * Math.PI) + Math.sin(t * 0.9) * 0.005 };
}

// ---------- пост ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 2.5, aperture: 0.0006, maxblur: 0.005 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.4, 3.0));
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, white: { value: 0 }, flash: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float white,flash;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);
  float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,1.12);
  c.rgb+=vec3(.012,.004,-.008)*smoothstep(.5,1.,l)-vec3(.008,0.,-.01)*(1.-smoothstep(0.,.4,l));
  vec2 d=vUv-.5;float vg=1.-.14*smoothstep(.25,.85,length(d*vec2(1.,.7)));float hk=smoothstep(.96,1.,max(c.r,max(c.g,c.b)));c.rgb*=mix(vg,1.,hk);
  c.rgb=mix(c.rgb,vec3(1.),flash);
  float r=length(d*vec2(1.,1.78));c.rgb=mix(c.rgb,vec3(1.),(1.-smoothstep(white-.1,white,r))*step(.001,white));
  gl_FragColor=c;}` }); composer.addPass(grade);

// ---------- події ефектів ----------
const H1C = new THREE.Vector3(-1.4, 3.4, -16), SCHC = new THREE.Vector3(-3.6, 5.5, -26), BRC = new THREE.Vector3(6.4, 2.2, -21.5), CARC = new THREE.Vector3(-2.2, 1.0, -6.6);
poof(0.55, H1C, 6, 14); poof(13.95, SCHC, 8, 14); poof(15.55, BRC, 6, 12); poof(17.95, CARC, 2.6, 12);
poof(8.25, new THREE.Vector3(0.2, 0.92, 2.7), 0.35, 8);
pollenCloud(11.9, 1.6, new THREE.Vector3(-3.4, 3.0, -1.8), new THREE.Vector3(0.0, 1.1, -2.4), 70, 1.4);
pollenCloud(30.2, 2.6, new THREE.Vector3(0.7, 1.55, 0.12), new THREE.Vector3(0.7, 1.9, 0.3), 30, 0.3);
pollenCloud(35.9, 1.2, new THREE.Vector3(1.0, 0.95, 1.98), new THREE.Vector3(1.0, 1.12, 1.8), 50, 0.2, 2);
poof(39.8, new THREE.Vector3(1.0, 0.95, 2.0), 0.6, 16);
// повернення (видно у вікно кухні): зірочки на місцях
for (const [t, c, s] of [[44.2, H1C, 5], [45.3, SCHC, 6], [45.95, BRC, 4.5], [46.6, CARC, 2.2]]) poof(t, c, s, 8);

// ---------- кадр ----------
const RET = { h1: 44.2, school: 45.3, bridge: 45.95, car: 46.6 };
function pose(T, fr) { const st = {}; for (const k of Object.keys(BASE)) st[k] = typeof BASE[k] === 'number' ? T.val(k, fr) : BASE[k]; st.pin = T.val('pin', fr) || 0; st.noseTwitch = T.val('noseTwitch', fr) || 0; return st; }
function idle(st, fr, seed) {
  const t = fr / FPS, w = Math.sin(t * 2 * Math.PI / 4.2 + seed);
  st.breath = 1 + 0.008 * Math.sin(t * 2 * Math.PI / 3.2 + seed); st.rootX += 0.01 * w; st.lean += 0.008 * w;
  st['legL.hip'] += 0.02 * w; st['legR.hip'] += 0.02 * w; st.headRot += 0.02 * Math.sin(t * 1.1 + seed) + 0.01 * Math.sin(t * 2.3 + seed * 2);
  st['armL.sh'] += 0.022 * Math.sin(t * 2 * Math.PI / 3.2 + seed); st['armR.sh'] -= 0.022 * Math.sin(t * 2 * Math.PI / 3.2 + seed);
  st['armL.hd'] += 0.05 * Math.sin(t * 1.7 + seed); st['armR.hd'] -= 0.05 * Math.sin(t * 1.5 + seed); st.t = t; return st;
}
function hands(st, over = {}) { for (const a of ['L', 'R']) { const sh = Math.abs(st[`arm${a}.sh`]), el = Math.abs(st[`arm${a}.el`]); st[`hand${a}`] = over[a] || (sh > 1.05 ? 'open' : el > 1.5 ? 'fist' : 'relax'); } return st; }
function follow(sp, drive, k = 0.7) { const a = -(drive - sp.last) * k; sp.last = drive; sp.v = sp.v * 0.8 + a - sp.x * 0.14; sp.x += sp.v; return sp.x; }
const takeAt = (t) => { let k = TAKES[0][1]; for (const [s, n] of TAKES) if (t >= s) k = n; return k; };

window.renderFrame = async (fr) => {
  const t = fr / FPS, take = takeAt(t), inStreet = take.startsWith('street');
  const c = camAt(t, take); camera.position.copy(c.pos); camera.lookAt(c.tgt); camera.rotateZ(c.roll); camera.fov = c.fov; camera.updateProjectionMatrix();
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);
  // світло: на вулиці сонце, в кухні лампи (кухня бачить вулицю крізь вікно)
  kLamp.visible = kFill.visible = !inStreet; renderer.toneMappingExposure = inStreet ? 0.88 : 1.0; hemi.intensity = inStreet ? 1.0 : 0.7;
  // об'єкти, що зникають і повертаються
  vanish(H1, t, 0.45, RET.h1); vanish(SCHOOL, t, 13.85, RET.school); vanish(BRIDGE, t, 15.45, RET.bridge); vanish(CAR, t, 17.85, RET.car);
  vanish(BROC, t, take === 'kitchen1' ? 8.15 : (t < 8.15 ? 1e9 : -1)); if (t > 8.5) BROC.visible = false;
  vanish(FLOWER, t, 39.7); FLOWER.userData.head.rotation.y = t * 0.6; FLOWER.userData.head.scale.setScalar(1 + 0.08 * Math.max(0, Math.sin((t - 35.8) * 9)) * (t > 35.8 && t < 36.3));
  // кіт: сидить на козирку будинку → висить → падає
  CAT.visible = t < 5.08; { const y0 = 2.95, tf = 1.25; let y = y0; if (t > tf) { const u = t - tf; y = Math.max(0.37, y0 - 0.5 * 9.8 * u * u); } CAT.position.set(-1.4, y, -12.6); CAT.rotation.set(0, 0, t > tf && y > 0.4 ? Math.sin((t - tf) * 20) * 0.3 : 0); CAT.lookAt(camera.position.x, CAT.position.y, camera.position.z); }
  // табло пилку
  boardMat.map = t >= 12.25 ? boardTex[1] : boardTex[0];
  // повітряний пилок
  for (const p of AIR) { p.s.visible = take === 'street2' && t > 11.9; p.s.position.set(p.p.x + Math.sin(t * 0.7 + p.ph) * 0.3, p.p.y + Math.sin(t * 0.9 + p.ph) * 0.2, p.p.z); }
  for (const p of AIRK) { p.s.visible = take === 'kitchen2' && t > 28 && t < 39.7; p.s.position.set(0.7 + p.p.x + Math.sin(t * 1.3 + p.ph) * 0.06, 1.3 + p.p.y + ((t * 0.15 + p.ph) % 0.5), 0.12 + p.p.z); }
  for (const e of FX) e.upd((t - e.t0) / e.dur);
  // вазон у руках Марка
  if (t > 33.75) { const u = Math.min(1, (t - 33.75) / 0.6), e = ease(u); FLOWERPOT.position.set(0.7 + (1.0 - 0.7) * e, 0.98 + (0.4 - 0.98) * e + Math.sin(e * Math.PI) * 0.12, 0.12 + (1.98 - 0.12) * e); } else FLOWERPOT.position.set(0.7, 0.98, 0.12);
  // лічильник
  const lost = [0.6, 8.3, 14.0, 15.6, 18.0].filter((x) => t >= x).length - [RET.h1, RET.school, RET.bridge, RET.car].filter((x) => t >= x).length;
  const showC = t >= 0.6 && t < 53.9; COUNTER.visible = showC;
  drawCounter(`ЗНИКЛО: ${lost}`, t > 44.1 ? '#5fb85a' : '#e8564a');
  { const pulse = [0.6, 8.3, 14.0, 15.6, 18.0, RET.h1, RET.school, RET.bridge, RET.car].reduce((m, x) => Math.max(m, t >= x && t < x + 0.35 ? 1 - (t - x) / 0.35 : 0), 0);
    const hh = Math.tan(camera.fov * Math.PI / 360); const off = new THREE.Vector3(0.0, hh * 0.79, -1).applyQuaternion(camera.quaternion); COUNTER.position.copy(camera.position).add(off); const s = hh * 0.62 * (1 + 0.22 * pulse); COUNTER.scale.set(s, s * 200 / 640, 1); }
  // герої
  for (const a of Object.values(A)) a.hide();
  if (take === 'street1') { const s = hands(idle(pose(So, fr), fr, 1.3)); A.sola.place(0.45, 0.12, -2.4, s); }
  if (take === 'kitchen1') { const s = hands(idle(pose(So, fr), fr, 1.3), t > 9.0 ? { R: 'point' } : {}); A.sola.place(0.42, 0, 3.3, s); }
  if (take === 'street2') { const s = hands(idle(pose(So, fr), fr, 1.3)); s.hairSwing = follow(A.sola.sp, s.headRot * 4 + s.lean * 3) * 4; A.sola.place(0.45, 0.12, -2.0, s);
    const d = hands(idle(pose(Ta, fr), fr, 0.7), { L: 'fist', R: 'fist' });
    const yS = -0.05, yG = -0.6; let y = yS; if (t > 17.85) { const u = Math.min(1, (t - 17.85) / 0.32); y = yS + (yG - yS) * u * u; if (u >= 1) y = yG + 0.03 * Math.max(0, Math.sin((t - 18.17) * 30)) * Math.exp(-(t - 18.17) * 8); }
    A.tato.place(-2.35, y, -6.5, d); }
  if (take === 'kitchen2') {
    const s = hands(idle(pose(So, fr), fr, 1.3)); s.hairSwing = follow(A.sola.sp, s.headRot * 4 + s.rootY * 3) * 4; A.sola.place(0.42, 0, 3.3, s);
    const o = hands(idle(pose(Os, fr), fr, 0.4), t > 21.6 && t < 23.4 ? { R: 'point' } : {}); A.ostap.place(-0.42, 0, 3.15, o);
    const m = hands(idle(pose(Ma, fr), fr, 2.4), t > 33.5 && t < 41 ? { L: 'open', R: 'open' } : {}); A.marko.place(t < 33.0 ? 1.45 : 1.45 - Math.min(1, (t - 33.0) / 0.5) * 0.45, 0, t < 33.0 ? 2.1 : 2.1 - Math.min(1, (t - 33.0) / 0.5) * 0.35, m);
    if (t > RET.car) { const d = hands(idle(pose(Ta, fr), fr, 0.7), { L: 'fist', R: 'fist' }); A.tato.place(-2.35, -0.05, -6.5, d); }
  }
  // великий спалах на чиху Марка й білий фінал (дід чхає — зникає камера)
  grade.uniforms.flash.value = Math.max(0, 1 - Math.abs(t - 39.75) / 0.22) * 0.85;
  grade.uniforms.white.value = t < SN.ostap + 0.05 ? 0 : Math.min(1.6, (t - SN.ostap - 0.05) / 0.45 * 1.6);
  composer.render();
  return renderer.domElement.toDataURL('image/png');
};
window.TOTAL = TOTAL; window.ready = true;
