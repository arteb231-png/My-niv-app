// Тест 2.5D-персонажа (книга стилю, редакція 10). 10 с, 9:16, 30 fps.
// Кадр — чиста функція від часу: window.seek(t). Камера — CAM {fx,fy,fz,dist,yaw,h,roll}.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeToonKit, makeChar25, inked } from '/style/kit/char25.js';

const W = 720, HGT = 1280, DUR = 10, FPS = 30;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, HGT);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#2a1f18');
const camera = new THREE.PerspectiveCamera(72, W / HGT, 0.05, 40);

// ---------- утиліти ----------
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
function box(w, h, d, mat, x, y, z, r = 0.01, parent = scene) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const E = {
  lin: (x) => x,
  sio: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
  io: (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2),
  out: (x) => 1 - (1 - x) ** 3,
  back: (x) => { const c1 = 1.6, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; },
};
// трек: [[час, значення, easing до цієї точки], ...]
function trk(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b[0]) { const e = E[b[2] || 'sio'](clamp((t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * e; }
    }
    return keys[keys.length - 1][1];
  };
}
const step = (keys) => (t) => { let v = keys[0][1]; for (const k of keys) if (t >= k[0]) v = k[1]; return v; };
const pulse = (t, t0, w) => clamp(1 - Math.abs(t - t0) / w);

// ---------- світло (пресет «Інтер'єр» + сонце з вікна як ключ) ----------
const hemi = new THREE.HemisphereLight('#ffe2b8', '#3a2a1a', 1.25); scene.add(hemi);
const key = new THREE.DirectionalLight('#ffc890', 3.2);
key.position.set(-3.2, 3.0, 1.6); key.target.position.set(0.3, 0.8, 0); scene.add(key, key.target);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.0, near: 0.5, far: 9 });
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
const lampLight = new THREE.PointLight('#ffb86b', 2.2, 4, 2); scene.add(lampLight);
const bounce = new THREE.PointLight('#e8a070', 0.5, 3, 2); bounce.position.set(0.2, 0.15, 0.8); scene.add(bounce); // відбите від підлоги

// ---------- кімната (§3.1: три шари, жодної порожньої стіни) ----------
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const n = 8; for (let i = 0; i < n; i++) { const l = 42 + rnd() * 12; g.fillStyle = `hsl(28,42%,${l}%)`; g.fillRect(i * w / n, 0, w / n, h); g.fillStyle = 'rgba(40,20,10,0.5)'; g.fillRect(i * w / n, 0, 3, h); const cut = rnd() * h; g.fillRect(i * w / n, cut, w / n, 3); g.strokeStyle = 'rgba(60,30,15,0.18)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); const x = i * w / n + 10 + rnd() * (w / n - 20); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 4, h); g.stroke(); } }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(30,15,5,${0.05 + rnd() * 0.08})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 4 + rnd() * 10, rnd() * 3, 0, 7); g.fill(); }
}, [3, 3]);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), std('#ffffff', { map: floorTex, roughness: 0.6 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
// килимок під героєм
const rug = new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), std('#ffffff', { map: canvasTex(256, 256, (g) => { g.fillStyle = '#7d3b2c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#d9a845'; g.lineWidth = 8; for (let r = 30; r < 128; r += 26) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }) }));
rug.rotation.x = -Math.PI / 2; rug.scale.set(1, 0.7, 1); rug.position.set(-0.1, 0.003, 0.15); rug.receiveShadow = true; scene.add(rug);

const wallTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#e6c98f'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(190,120,60,0.22)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 22, h);
  for (let y = 32; y < h; y += 64) for (let x = 43; x < w; x += 64) { g.fillStyle = 'rgba(170,70,50,0.35)'; g.beginPath(); g.arc(x, y + ((x / 64) % 2) * 32, 6, 0, 7); g.fill(); }
  for (let k = 0; k < 25; k++) { g.fillStyle = `rgba(90,60,30,${rnd() * 0.06})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 10 + rnd() * 50, 0, 7); g.fill(); }
}, [5, 2.5]);
const wallMat = std('#ffffff', { map: wallTex, roughness: 0.9 });
const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), wallMat); back.position.set(0, 1.6, -1.25); back.receiveShadow = true; scene.add(back);
const right = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(2.0, 1.6, 0.5); right.receiveShadow = true; scene.add(right);
// ліва стіна з вікном (джерело ключа)
const leftG = new THREE.Group(); leftG.position.set(-1.8, 0, 0); leftG.rotation.y = Math.PI / 2; scene.add(leftG);
for (const [w, h, x, y] of [[5, 0.9, 0.5, 0.45], [5, 1.0, 0.5, 2.7], [1.6, 1.3, -1.25, 1.55], [2.1, 1.3, 1.75, 1.55]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat); m.position.set(x, y, 0); m.receiveShadow = true; leftG.add(m); }
const viewTex = canvasTex(512, 512, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#9cc6ff'); s.addColorStop(0.7, '#ffe0a8'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(w * 0.3, h * 0.45, 40, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = `hsl(${95 + rnd() * 30},40%,${30 + rnd() * 12}%)`; g.beginPath(); g.arc(rnd() * w, h * 0.8 + rnd() * 60, 50 + rnd() * 50, 0, 7); g.fill(); } g.fillStyle = '#c96f3a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(40 + i * 85, h * 0.95, 18, 0, 7); g.fill(); } });
const view = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: viewTex })); view.position.set(-0.15, 1.55, -0.4); leftG.add(view);
const frameMat = std('#f4efe2', { roughness: 0.5 });
for (const [w, h, x, y] of [[1.38, 0.07, -0.05, 2.2], [1.38, 0.09, -0.05, 0.9], [0.07, 1.3, -0.72, 1.55], [0.07, 1.3, 0.62, 1.55], [0.05, 1.3, -0.05, 1.55], [1.38, 0.04, -0.05, 1.55]]) box(w, h, 0.08, frameMat, x, y, 0.02, 0.01, leftG);
box(1.5, 0.05, 0.25, frameMat, -0.05, 0.88, 0.12, 0.01, leftG); // підвіконня

// плінтус, панель-вагонка, розетки на задній стіні
box(7, 0.1, 0.03, std('#6b4630'), 0, 0.05, -1.23);
const wains = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#8a5a3c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,20,10,0.35)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); }, [8, 1]);
box(7, 0.8, 0.03, std('#ffffff', { map: wains }), 0, 0.5, -1.235);
box(7, 0.04, 0.05, std('#6b4630'), 0, 0.92, -1.22);
for (const x of [-0.9, 1.45]) box(0.08, 0.12, 0.015, std('#f2eee4'), x, 1.15, -1.24);

// рамки купкою, календар, плакат
function framed(w, h, x, y, draw) { box(w + 0.05, h + 0.05, 0.03, std('#4a3020', { roughness: 0.5 }), x, y, -1.23); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: canvasTex(256, Math.round(256 * h / w), draw), roughness: 0.6 })); p.position.set(x, y, -1.21); scene.add(p); }
framed(0.32, 0.24, -0.75, 1.85, (g, w, h) => { g.fillStyle = '#9fc7d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#5f8a4a'; g.fillRect(0, h * 0.6, w, h); g.fillStyle = '#e07a2f'; g.beginPath(); g.arc(w * 0.5, h * 0.7, 30, 0, 7); g.fill(); });
framed(0.2, 0.26, -0.38, 1.98, (g, w, h) => { g.fillStyle = '#e8d9b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a4a2a'; g.beginPath(); g.arc(w / 2, h * 0.4, 50, 0, 7); g.fill(); g.fillRect(w / 2 - 70, h * 0.62, 140, 120); });
framed(0.24, 0.18, -0.62, 1.55, (g, w, h) => { g.fillStyle = '#c94a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 60px Inter'; g.textAlign = 'center'; g.fillText('ДІМ', w / 2, h * 0.62); });
framed(0.3, 0.4, 1.15, 1.75, (g, w, h) => { g.fillStyle = '#f6efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3412e'; g.fillRect(0, 0, w, 70); g.fillStyle = '#fff'; g.font = 'bold 44px Inter'; g.textAlign = 'center'; g.fillText('ЖОВТЕНЬ', w / 2, 50); g.fillStyle = '#333'; g.font = '22px Inter'; for (let i = 0; i < 30; i++) g.fillText(String(i + 1), 30 + (i % 7) * 33, 110 + Math.floor(i / 7) * 46); g.strokeStyle = '#d9483a'; g.lineWidth = 5; g.beginPath(); g.arc(30 + 3 * 33, 110 + 4 * 46 - 8, 18, 0, 7); g.stroke(); });

// годинник (секундна стрілка живе сама)
const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.16, 48), std('#ffffff', { map: canvasTex(256, 256, (g) => { g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2a1d17'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 8, 8, 16); } }), roughness: 0.4 }));
clockFace.position.set(0.25, 2.25, -1.2); scene.add(clockFace);
const rimC = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 12, 48), std('#b3412e', { roughness: 0.4 })); rimC.position.copy(clockFace.position); rimC.castShadow = true; scene.add(rimC);
const hand = (len, wdt, c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, len), new THREE.MeshBasicMaterial({ color: c })); m.position.y = len / 2 - 0.01; g.add(m); g.position.copy(clockFace.position); g.position.z += 0.005; scene.add(g); return g; };
const hHour = hand(0.08, 0.014, '#2a1d17'); hHour.rotation.z = -2.2; const hMin = hand(0.12, 0.01, '#2a1d17'); hMin.rotation.z = -0.9; const hSec = hand(0.13, 0.004, '#c0392b');

// полиця з банками й книжками
box(1.1, 0.04, 0.24, std('#7a4e30'), 0.95, 1.55, -1.12);
const jarCols = ['#e0a040', '#b3412e', '#7aa35a', '#d9c7a0', '#8a5a3c', '#e07a2f'];
for (let i = 0; i < 9; i++) {
  const x = 0.5 + i * 0.105 + rnd() * 0.02; const h = 0.12 + rnd() * 0.1;
  if (i % 3 === 2) { box(0.05, h + 0.06, 0.16, std(jarCols[(i + 2) % 6]), x, 1.57 + (h + 0.06) / 2, -1.12, 0.005).rotation.z = (rnd() - 0.5) * 0.3; continue; }
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, h, 20), std(jarCols[i % 6], { roughness: 0.3 })); jar.position.set(x, 1.57 + h / 2, -1.1); jar.castShadow = true; scene.add(jar);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.02, 20), std('#c9a24a', { metalness: 0.7, roughness: 0.3 })); lid.position.set(x, 1.58 + h, -1.1); scene.add(lid);
}
// шафка в кутку
box(0.7, 1.9, 0.5, std('#5c7f6e'), 1.62, 0.95, -0.9, 0.02);
box(0.3, 1.6, 0.02, std('#6e9481'), 1.45, 1.0, -0.64, 0.01); box(0.3, 1.6, 0.02, std('#6e9481'), 1.79, 1.0, -0.64, 0.01);
for (const x of [1.56, 1.68]) box(0.02, 0.1, 0.03, std('#d9b15a', { metalness: 0.8, roughness: 0.3 }), x, 1.0, -0.62, 0.005);

// стіл і дрібниці на ньому
const wood = std('#8a5634', { roughness: 0.55 });
const TABLE = { x: 0.85, z: -0.1, y: 0.78 };
box(1.0, 0.06, 0.72, wood, TABLE.x, TABLE.y - 0.03, TABLE.z, 0.02);
for (const [dx, dz] of [[-0.44, -0.3], [0.44, -0.3], [-0.44, 0.3], [0.44, 0.3]]) box(0.06, TABLE.y - 0.06, 0.06, wood, TABLE.x + dx, (TABLE.y - 0.06) / 2, TABLE.z + dz, 0.01);
const cloth = box(0.5, 0.008, 0.72, std('#ffffff', { map: canvasTex(128, 128, (g) => { g.fillStyle = '#f4ecdc'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(179,65,46,0.4)'; for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 12, 128); g.fillRect(0, i, 128, 12); } }, [2, 3]) }), TABLE.x + 0.15, TABLE.y + 0.004, TABLE.z, 0.003);
const cup = new THREE.Group(); scene.add(cup);
{ const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.09, 24), std('#c0392b', { roughness: 0.35 })); c.position.y = 0.045; c.castShadow = true; cup.add(c); const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), std('#c0392b')); hnd.position.set(0.05, 0.05, 0); cup.add(hnd); const tea = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), std('#6b3a1a', { roughness: 0.1 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.08; cup.add(tea); }
const CUP0 = new THREE.Vector3(TABLE.x + 0.3, TABLE.y, TABLE.z + 0.2); cup.position.copy(CUP0);
const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.02, 32), std('#f3f0e8', { roughness: 0.3 })); plate.position.set(TABLE.x + 0.25, TABLE.y + 0.01, TABLE.z - 0.18); plate.castShadow = plate.receiveShadow = true; scene.add(plate);
const bread = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12), std('#c98a4b')); bread.scale.set(1.3, 0.6, 0.8); bread.position.set(TABLE.x + 0.25, TABLE.y + 0.045, TABLE.z - 0.18); bread.castShadow = true; scene.add(bread);
for (let i = 0; i < 3; i++) { const ap = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), std(i === 1 ? '#7aa35a' : '#c0392b', { roughness: 0.4 })); ap.position.set(TABLE.x + 0.38 + i * 0.05, TABLE.y + 0.033, TABLE.z - 0.02 + (i % 2) * 0.05); ap.castShadow = true; scene.add(ap); }
for (let i = 0; i < 3; i++) { const p = box(0.15, 0.003, 0.2, std('#f8f4ea'), TABLE.x - 0.3 + i * 0.01, TABLE.y + 0.002 + i * 0.003, TABLE.z + 0.18 - i * 0.02, 0.001); p.rotation.y = 0.2 * i - 0.2; }
const knife = box(0.18, 0.006, 0.02, std('#cfd6dc', { metalness: 0.9, roughness: 0.2 }), TABLE.x + 0.05, TABLE.y + 0.004, TABLE.z + 0.28, 0.002); knife.rotation.y = 0.4;
const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 20), std('#3f6e8c', { roughness: 0.3 })); vase.position.set(TABLE.x + 0.38, TABLE.y + 0.08, TABLE.z - 0.26); vase.castShadow = true; scene.add(vase);
for (let i = 0; i < 3; i++) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), std(['#f2c94c', '#e07a2f', '#f4efe2'][i])); fl.position.set(TABLE.x + 0.36 + i * 0.025, TABLE.y + 0.24 + (i % 2) * 0.04, TABLE.z - 0.26); scene.add(fl); }

// підвісна лампа над столом (видиме локальне джерело; гойдається сама)
const lamp = new THREE.Group(); lamp.position.set(TABLE.x - 0.05, 2.9, TABLE.z); scene.add(lamp);
{ const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.85, 6), std('#222')); cord.position.y = -0.42; lamp.add(cord); const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 32, 1, true), std('#2f6b5c', { side: THREE.DoubleSide, roughness: 0.4 })); shade.position.y = -0.92; shade.castShadow = true; lamp.add(shade); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff0c8' })); bulb.position.y = -0.98; lamp.add(bulb); }

// передній шар: вазон біля камери
const plant = new THREE.Group(); plant.position.set(-0.62, 0, 0.95); scene.add(plant);
{ const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 24), std('#b5603a')); pot.position.y = 0.16; pot.castShadow = true; plant.add(pot); for (let i = 0; i < 14; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), std(`hsl(${100 + rnd() * 25},45%,${28 + rnd() * 10}%)`, { roughness: 0.6 })); lf.scale.set(0.45, 1.6, 0.18); const a = i / 14 * Math.PI * 2; lf.position.set(Math.cos(a) * 0.12, 0.55 + rnd() * 0.5, Math.sin(a) * 0.12); lf.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); lf.castShadow = true; plant.add(lf); } }
// стілець біля столу
const chair = new THREE.Group(); chair.position.set(TABLE.x + 0.2, 0, TABLE.z + 0.62); chair.rotation.y = 0.3; scene.add(chair);
box(0.42, 0.04, 0.42, wood, 0, 0.45, 0, 0.01, chair); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.035, 0.45, 0.035, wood, dx, 0.225, dz, 0.005, chair); box(0.42, 0.4, 0.03, wood, 0, 0.7, 0.2, 0.01, chair);

// пил у промені (життя в кадрі)
const dustN = 260, dustPos = new Float32Array(dustN * 3), dustSeed = [];
for (let i = 0; i < dustN; i++) dustSeed.push([rnd(), rnd(), rnd(), rnd()]);
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustTex = canvasTex(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.012, map: dustTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); scene.add(dust);
// пара від чашки
const steam = []; const steamTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); scene.add(s); steam.push(s); }

// ---------- атрибут: гарбуз (toon + контур, той самий світ, що й герой) ----------
const kit = makeToonKit(THREE);
const pumpkin = new THREE.Group(); scene.add(pumpkin);
const pumpBody = new THREE.Group(); pumpkin.add(pumpBody);
{
  const g = new THREE.SphereGeometry(1, 64, 40); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const rib = 1 - 0.07 * Math.pow(Math.abs(Math.cos(a * 4)), 0.6) * Math.sqrt(Math.max(0, 1 - y * y)); const fl = y > 0 ? 1 - 0.25 * Math.pow(y, 6) : 1; p.setXYZ(i, x * 0.2 * rib, y * 0.15 * fl, z * 0.2 * rib); }
  g.computeVertexNormals();
  const m = inked(kit, g, kit.toon('#e8792b'), 0.009); m.position.y = 0.15; pumpBody.add(m);
  const stem = inked(kit, new THREE.CylinderGeometry(0.018, 0.026, 0.08, 12), kit.toon('#5a6b2a'), 0.006); stem.position.set(0.005, 0.32, 0); stem.rotation.z = -0.25; pumpBody.add(stem);
  const leaf = inked(kit, new THREE.SphereGeometry(1, 16, 8), kit.toon('#6f8f3a'), 0.005); leaf.scale.set(0.05, 0.008, 0.03); leaf.position.set(0.04, 0.3, 0.02); leaf.rotation.z = 0.3; pumpBody.add(leaf);
}
const PUMP = new THREE.Vector3(TABLE.x - 0.25, TABLE.y, TABLE.z + 0.12);

// ---------- герой ----------
const hero = makeChar25(THREE, kit, { H: 0.6 });
scene.add(hero.root);

// ---------- віньєтка (до −15 % у кутах) ----------
const ovScene = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, map: canvasTex(256, 455, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.62); r.addColorStop(0, 'rgba(20,10,5,0)'); r.addColorStop(1, 'rgba(20,10,5,0.32)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }) })));

// ============ ХРОНОМЕТРАЖ ============
// 0.0–1.7  герой у ¾ дивиться у вікно, дихає, кліпає; камера наїжджає
// 1.69     гарбуз падає згори → 2.35 удар об стіл (стрибають чашка, лампа)
// 2.45→3.1 відіграш: очі → голова → корпус → ступні; take «блюдця» (стиск-розтяг зі збереженням об'єму)
// 3.6→4.5  кліп, погляд у камеру, хитрість (одна брова вгору)
// 4.5→6.5  дуга камери 40° (видно об'єм і паралакс шарів), герой гладить гарбуз (IK, контакт)
// 6.5→10   сміх у камеру, наїзд на великий план
const T_IMPACT = 2.35, T_DROP = T_IMPACT - Math.sqrt(2 * (2.95 - TABLE.y) / 9.8);
const heroYaw = trk([[0, -0.42], [2.72, -0.42], [3.15, 0.62, 'out'], [6.45, 0.62], [6.95, 0.42], [10, 0.42]]);
const spineYaw = trk([[0, -0.05], [2.58, -0.05], [2.78, 0.32, 'out'], [3.2, 0.0], [4.5, 0.0], [4.8, 0.12], [6.45, 0.12], [6.8, 0]]);
const headYaw = trk([[0, -0.4], [1.0, -0.4], [1.5, -0.32], [2.48, -0.32], [2.6, 0.72, 'out'], [3.2, 0.42], [3.62, 0.42], [3.76, -0.32], [4.5, -0.32], [4.64, 0.5], [6.42, 0.5], [6.56, -0.1], [10, -0.06]]);
const headPitch = trk([[0, 0.02], [2.5, 0.02], [2.65, 0.12], [3.2, 0.1], [3.7, -0.02], [4.6, 0.16], [6.4, 0.16], [6.6, -0.05], [10, -0.03]]);
const headRoll = trk([[0, 0.03], [2.6, 0.03], [2.8, -0.05], [3.7, -0.05], [3.85, 0.1], [4.5, 0.1], [4.7, -0.05], [6.5, -0.05], [6.7, 0.06], [10, 0.04]]);
const lean = trk([[0, 0], [2.6, 0], [2.74, -0.14, 'out'], [3.3, -0.03], [4.6, 0.1], [6.4, 0.1], [6.7, -0.12], [9.4, -0.1], [9.8, -0.02]]);
const lookX = trk([[0, -0.8], [2.42, -0.8], [2.47, 0.85], [3.58, 0.7], [3.63, 0], [4.46, 0], [4.5, 0.7], [6.38, 0.7], [6.42, 0.05]]);
const lookY = trk([[0, 0.1], [2.42, 0.1], [2.47, -0.4], [3.58, -0.3], [3.63, 0], [4.46, 0], [4.5, -0.6], [6.38, -0.6], [6.42, 0]]);
const expr = step([[0, 'calm'], [2.62, 'surprise'], [3.75, 'sly'], [4.62, 'smile'], [6.62, 'laugh'], [9.35, 'smile']]);
const BLINKS = [1.15, 3.66, 4.52, 6.52, 8.3, 9.3];
const armLw = trk([[0, 0], [4.62, 0], [5.08, 1, 'io'], [6.42, 1], [6.85, 0, 'io']]);
const PATS = [5.25, 5.6, 5.95];
const handsUp = trk([[0, 0], [2.6, 0], [2.72, 1, 'out'], [3.4, 1], [3.75, 0]]);
const belly = trk([[0, 0], [6.6, 0], [6.9, 1, 'out'], [9.3, 1], [9.7, 0.3]]);
function take(t, t0, amp) { // підготовка 0.12 с → розтяг → осідання з відскоком 0.35 с
  if (t < t0 - 0.12 || t > t0 + 0.6) return 1;
  if (t < t0) return 1 - amp * 0.7 * Math.sin(((t - t0 + 0.12) / 0.12) * Math.PI / 2);
  const u = t - t0; return 1 + amp * Math.exp(-u * 9) * Math.cos(u * 22) - amp * 0.7 * Math.exp(-u * 40);
}
function blink(t) { let b = 0; for (const t0 of BLINKS) b = Math.max(b, pulse(t, t0, 0.07)); return b > 0.3 ? 1 : b * 2; }

// камера: ключі CAM
const CAMK = {
  fx: trk([[0, 0.22], [2.3, 0.3], [2.7, 0.3, 'io'], [3.0, 0.08], [4.4, 0.05], [4.8, 0.32, 'io'], [7.3, 0.32], [7.9, 0.02, 'io'], [10, 0.02]]),
  fy: trk([[0, 1.0], [2.3, 1.02], [2.7, 1.14, 'io'], [3.0, 1.36], [4.4, 1.38], [4.8, 1.14, 'io'], [7.3, 1.14], [7.9, 1.38, 'io'], [10, 1.4]]),
  fz: trk([[0, 0.0], [10, 0.0]]),
  dist: trk([[0, 2.25], [2.3, 1.95], [2.7, 1.65, 'io'], [3.0, 1.42], [4.4, 1.28], [4.8, 1.75, 'io'], [7.3, 1.66], [7.9, 1.28, 'io'], [10, 1.12]]),
  yaw: trk([[0, -0.05], [2.3, 0.08], [2.7, 0.12, 'io'], [4.4, 0.28], [4.8, 0.3, 'io'], [7.3, -0.4], [7.9, 0.05, 'io'], [10, 0.18]]),
  h: trk([[0, 0.46], [2.3, 0.44], [2.7, 0.34, 'io'], [3.0, 0.1], [4.4, 0.08], [4.8, 0.36, 'io'], [7.3, 0.34], [7.9, 0.08, 'io'], [10, 0.06]]),
  roll: trk([[0, 0.03], [2.3, -0.01], [2.7, -0.025], [4.4, 0.02], [7.3, -0.03], [7.9, 0.02], [10, -0.015]]),
};

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
function seek(t) {
  // гарбуз: вільне падіння → удар → відскок → спокій; від кожного «погладжування» — вдавлення 4 %
  let py = PUMP.y, sq = 1, rot = 0;
  if (t < T_DROP) py = 99;
  else if (t < T_IMPACT) { const u = t - T_DROP; py = 2.95 - 0.5 * 9.8 * u * u; sq = 1.06; rot = 0.4 * (1 - u / (T_IMPACT - T_DROP)); }
  else { const u = t - T_IMPACT; py = PUMP.y + Math.max(0, 0.07 * Math.sin(u / 0.22 * Math.PI)) * (u < 0.22 ? 1 : 0); sq = 1 - 0.22 * Math.exp(-u * 14) * Math.cos(u * 30); rot = 0.05 * Math.exp(-u * 5) * Math.sin(u * 18); }
  for (const p of PATS) sq -= 0.04 * pulse(t, p, 0.06);
  pumpkin.position.set(PUMP.x, py, PUMP.z); pumpkin.rotation.set(rot, 0.5, rot * 0.5);
  pumpBody.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  // стіл реагує: чашка підстрибує
  const cu = t - T_IMPACT; cup.position.copy(CUP0); if (cu > 0 && cu < 0.2) cup.position.y += 0.03 * Math.sin(cu / 0.2 * Math.PI); cup.rotation.z = cu > 0 ? 0.08 * Math.exp(-cu * 6) * Math.sin(cu * 25) : 0;
  // лампа гойдається (сильніше після удару)
  const sw = 0.025 * Math.sin(t * 2.1) + (cu > 0 ? 0.06 * Math.exp(-cu * 0.8) * Math.sin(cu * 3.3) : 0);
  lamp.rotation.set(sw, 0, sw * 0.6); lamp.updateMatrixWorld(); lampLight.position.set(0, -1.05, 0).applyMatrix4(lamp.matrixWorld);
  hSec.rotation.z = -Math.floor(t + 23) * Math.PI / 30;
  plant.rotation.z = 0.01 * Math.sin(t * 1.7);
  // пил і пара
  for (let i = 0; i < dustN; i++) { const [a, b, c, d] = dustSeed[i]; const u = (a + t * (0.01 + d * 0.02)) % 1; dustPos.set([-1.5 + u * 2.4 + 0.05 * Math.sin(t + c * 9), 0.4 + b * 1.9 + 0.04 * Math.sin(t * 0.7 + a * 7), -0.9 + c * 1.7], i * 3); }
  dustGeo.attributes.position.needsUpdate = true;
  steam.forEach((s, i) => { const u = ((t * 0.45 + i / steam.length) % 1); s.position.set(CUP0.x + 0.02 * Math.sin(u * 7 + i), CUP0.y + 0.1 + u * 0.3, CUP0.z); s.scale.setScalar(0.04 + u * 0.1); s.material.opacity = 0.45 * Math.sin(u * Math.PI); });

  // ---- герой ----
  const sq2 = take(t, 2.68, 0.08) * take(t, 3.8, 0.025) * take(t, 6.66, 0.05) * (1 + belly(t) * 0.018 * Math.sin((t - 6.6) * 2 * Math.PI / 0.24));
  const stepL = t > 2.8 && t < 2.98 ? Math.sin((t - 2.8) / 0.18 * Math.PI) * 0.35 : 0;
  const stepR = t > 2.95 && t < 3.13 ? Math.sin((t - 2.95) / 0.18 * Math.PI) * 0.35 : 0;
  // погладжування: кисть над гарбузом, на кожному ударі — контакт з верхівкою
  let patLift = 0.07; for (const p of PATS) patLift = Math.min(patLift, 0.07 * clamp(Math.abs(t - p) / 0.17));
  const top = new THREE.Vector3(PUMP.x - 0.02, PUMP.y + 0.3 * (pumpBody.scale.y) + 0.045 + patLift, PUMP.z + 0.02);
  const hu = handsUp(t), bl = belly(t);
  hero.pose({
    x: 0, z: 0, yaw: heroYaw(t), squash: sq2, breathe: Math.sin(t * 2 * Math.PI / 3.2),
    hipsRoll: 0.04, spineRoll: -0.025 + 0.02 * belly(t) * Math.sin((t - 6.6) * 2 * Math.PI / 0.24),
    spineYaw: spineYaw(t), lean: lean(t),
    headYaw: headYaw(t), headPitch: headPitch(t) + bl * 0.05 * Math.sin((t - 6.6) * 2 * Math.PI / 0.24), headRoll: headRoll(t),
    legL: stepL, legR: stepR,
    armL: { x: 0.08 - hu * 0.5, z: 0.14 + hu * 0.7, e: -0.25 - hu * 0.9, target: top, w: armLw(t) },
    armR: { x: 0.12 - hu * 0.5 - bl * 0.55, z: 0.12 + hu * 0.7 - bl * 0.05, e: -0.25 - hu * 0.9 - bl * 1.5 },
  });
  // блік ока — з боку ключа (у просторі голови)
  hero.head.updateWorldMatrix(true, false);
  tmp.copy(key.position).sub(key.target.position).normalize();
  tmp2.copy(tmp).transformDirection(hero.head.matrixWorld.clone().invert());
  hero.face({ ex: expr(t), lx: lookX(t), ly: lookY(t), blink: blink(t), lightSide: tmp2.x < 0 ? -1 : 1, mouth: expr(t) === 'surprise' ? 0.7 : 1 });

  // ---- камера ----
  const c = {}; for (const k in CAMK) c[k] = CAMK[k](t);
  c.yaw += 0.015 * Math.sin(t * 1.3); c.dist *= 1 + 0.015 * Math.sin(t * 0.9); c.roll += 0.006 * Math.sin(t * 1.1);
  const f = new THREE.Vector3(c.fx, c.fy, c.fz);
  camera.position.set(f.x + Math.sin(c.yaw) * c.dist, f.y + c.h, f.z + Math.cos(c.yaw) * c.dist);
  camera.up.set(Math.sin(c.roll) * Math.cos(c.yaw), Math.cos(c.roll), -Math.sin(c.roll) * Math.sin(c.yaw));
  camera.lookAt(f);
  camera.updateMatrixWorld();
  // rim — у view-space з боку ключа
  kit.rim.uRimDir.value.copy(tmp).transformDirection(camera.matrixWorldInverse);

  renderer.autoClear = true; renderer.render(scene, camera);
  renderer.autoClear = false; renderer.render(ovScene, ovCam);
}

window.DURATION = DUR; window.FPS = FPS;
window.seek = seek;
window.frame = (i) => { seek(i / FPS); return renderer.domElement.toDataURL('image/png'); };
// перевірка правил автора: камера ≥ рівня очей героя
window.camCheck = () => { const out = []; for (let i = 0; i < DUR * FPS; i += 3) { seek(i / FPS); const e = hero.eyeY(); if (camera.position.y < e.y - 0.005) out.push([i, +camera.position.y.toFixed(3), +e.y.toFixed(3)]); } return out; };
if (!navigator.webdriver) { const t0 = performance.now(); const loop = () => { seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; loop(); }
seek(0);
window.READY = true;
