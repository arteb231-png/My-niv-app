// Тестовий фільм «Бабуся й онука» — 10 с, 720×1280, 30 fps.
// Персонажі — картки з аркушів C01 (бабуся) і C04 (дівчинка в жовтому), §15 книги правил р11.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 720, H = 1280, FPS = 30, TOTAL = 300;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.78;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x2c3f45, 9, 20);
const camera = new THREE.PerspectiveCamera(72, W / H, 0.05, 60);

// ---------- процедурні текстури ----------
const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function tex(w, h, draw, rep = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const woodFloor = tex(1024, 1024, (g, w, h) => {
  const pw = h / 8;
  for (let i = 0; i < 8; i++) {
    const off = (i % 2) * w * 0.43, base = 60 + R() * 22;
    g.fillStyle = `hsl(26,${45 + R() * 10}%,${base * 0.5}%)`; g.fillRect(0, i * pw, w, pw);
    for (let k = 0; k < 70; k++) { // волокна
      g.strokeStyle = `rgba(40,20,8,${0.08 + R() * 0.12})`; g.lineWidth = 1 + R() * 2;
      const y = i * pw + R() * pw; g.beginPath(); g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (R() - .5) * 8, w * 0.6, y + (R() - .5) * 8, w, y + (R() - .5) * 6); g.stroke();
    }
    g.fillStyle = 'rgba(25,12,5,0.9)'; g.fillRect(0, i * pw, w, 3);
    g.fillRect(off % w, i * pw, 3, pw); g.fillRect((off + w * 0.5) % w, i * pw, 3, pw);
    if (R() < 0.6) { g.fillStyle = 'rgba(45,22,8,0.5)'; g.beginPath(); g.ellipse(R() * w, i * pw + pw / 2, 9, 5, 0, 0, 7); g.fill(); }
  }
}, [3, 3]);
const wallpaper = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#3f6f6c'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, 0, 30, h); }
  for (let y = 32; y < h; y += 128) for (let x = 32; x < w; x += 64) { // дрібний квітковий візерунок
    const yy = y + ((x / 64) % 2) * 64;
    g.fillStyle = 'rgba(232,206,150,0.55)';
    for (let p = 0; p < 5; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.256) * 8, yy + Math.sin(p * 1.256) * 8, 6, 3.5, p * 1.256, 0, 7); g.fill(); }
    g.fillStyle = '#d98b5a'; g.beginPath(); g.arc(x, yy, 4, 0, 7); g.fill();
    g.strokeStyle = 'rgba(30,60,55,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yy + 10); g.quadraticCurveTo(x + 12, yy + 30, x + 4, yy + 50); g.stroke();
  }
}, [6, 3]);
const panelTex = tex(512, 256, (g, w, h) => {
  g.fillStyle = '#5a3824'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 128) {
    g.fillStyle = '#4a2c1b'; g.fillRect(x + 14, 30, 100, h - 60);
    g.fillStyle = 'rgba(255,210,160,0.12)'; g.fillRect(x + 14, 30, 100, 4); g.fillRect(x + 14, 30, 4, h - 60);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 14, h - 34, 100, 4);
  }
}, [4, 1]);
const rugTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#8e2f2a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#e2b46a'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
  g.strokeStyle = '#2d4a5c'; g.lineWidth = 16; g.strokeRect(50, 50, w - 100, h - 100);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
    const x = 90 + i * 42, y = 90 + j * 42; g.fillStyle = (i + j) % 2 ? '#e2b46a' : '#c86a3c';
    g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 12, y); g.lineTo(x, y + 12); g.lineTo(x - 12, y); g.fill();
  }
  for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(0,0,0,${R() * 0.08})`; g.fillRect(R() * w, R() * h, 2, 2); }
});
const skyTex = tex(512, 768, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#6f8fc8'); gr.addColorStop(0.45, '#f2b27a'); gr.addColorStop(0.75, '#ffd59a'); gr.addColorStop(1, '#ffe8c0');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,240,220,0.7)';
  for (let i = 0; i < 6; i++) { const x = R() * w, y = 60 + R() * 220; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 22, y + (k % 2) * 6, 34, 16, 0, 0, 7); g.fill(); } }
  for (let row = 0; row < 2; row++) { // силует міста у два ряди
    let x = 0; g.fillStyle = row ? '#3c3446' : '#6a5468';
    while (x < w) {
      const bw = 30 + R() * 50, bh = (row ? 120 : 200) + R() * 160;
      g.fillRect(x, h - bh, bw, bh);
      if (row) for (let wy = h - bh + 12; wy < h - 10; wy += 22) for (let wx = x + 6; wx < x + bw - 8; wx += 14)
        if (R() < 0.45) { g.fillStyle = '#ffd27a'; g.fillRect(wx, wy, 7, 10); g.fillStyle = '#3c3446'; }
      x += bw + 4;
    }
  }
}, [1, 1]);

const M = (o) => new THREE.MeshStandardMaterial(o);
function rbox(w, h, d, mat, r = 0.02) { // коробка з фаскою (§13.2)
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };

// ---------- кімната ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), M({ map: woodFloor, roughness: 0.55 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const wallMat = M({ map: wallpaper, roughness: 0.9 });
// задня стіна з отвором вікна: x [-1.9,-0.5], y [0.95,2.45]
const BZ = -2.2;
function wallPart(x0, x1, y0, y1) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.12), wallMat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, BZ); m.receiveShadow = m.castShadow = true; scene.add(m); }
wallPart(-5, -1.9, 0, 3.6); wallPart(-0.5, 5, 0, 3.6); wallPart(-1.9, -0.5, 0, 0.95); wallPart(-1.9, -0.5, 2.45, 3.6);
const side = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), wallMat); side.position.set(-3.2, 1.8, 0.5); side.rotation.y = Math.PI / 2; side.receiveShadow = true; scene.add(side);
const panelMat = M({ map: panelTex, roughness: 0.6 });
add(rbox(10, 0.85, 0.05, panelMat, 0.01), 0, 0.425, BZ + 0.08);
add(rbox(10, 0.08, 0.07, M({ color: 0x3a2214, roughness: 0.5 }), 0.01), 0, 0.9, BZ + 0.09); // поручень
add(rbox(10, 0.1, 0.04, M({ color: 0x2a170c }), 0.01), 0, 0.05, BZ + 0.1);                 // плінтус
add(rbox(10, 0.12, 0.08, M({ color: 0xe8dcc4, roughness: 0.6 }), 0.01), 0, 3.4, BZ + 0.1);  // карниз
// вікно: рама, підвіконня, штори, небо
const frameMat = M({ color: 0xf1e6d0, roughness: 0.45 });
add(rbox(1.5, 0.08, 0.14, frameMat), -1.2, 0.95, BZ + 0.05); add(rbox(1.5, 0.08, 0.14, frameMat), -1.2, 2.45, BZ + 0.05);
add(rbox(0.08, 1.56, 0.14, frameMat), -1.92, 1.7, BZ + 0.05); add(rbox(0.08, 1.56, 0.14, frameMat), -0.48, 1.7, BZ + 0.05);
add(rbox(0.05, 1.5, 0.08, frameMat), -1.2, 1.7, BZ + 0.05); add(rbox(1.45, 0.05, 0.08, frameMat), -1.2, 1.9, BZ + 0.05);
add(rbox(1.75, 0.06, 0.3, frameMat), -1.2, 0.92, BZ + 0.15); // підвіконня
const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 9 * 1.5), new THREE.MeshBasicMaterial({ map: skyTex, fog: false }));
sky.material.color.setScalar(0.95); sky.position.set(-1.2, 4.6, -7); scene.add(sky);
const sunDisk = new THREE.Mesh(new THREE.CircleGeometry(0.35, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.85, 0.6).multiplyScalar(7), fog: false }));
sunDisk.position.set(-3.1, 1.75, -6.9); /* сонце за кадром: диск світив за головою бабусі */
const curtainMat = M({ color: 0xc9a25c, roughness: 0.95, side: THREE.DoubleSide });
for (const cx of [-2.15, -0.25]) {
  const g = new THREE.PlaneGeometry(0.45, 2.7, 24, 1); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.035);
  g.computeVertexNormals(); const c = new THREE.Mesh(g, curtainMat); c.castShadow = true; add(c, cx, 1.95, BZ + 0.22);
}
add(rbox(2.4, 0.04, 0.04, M({ color: 0xb08a4a, metalness: 0.7, roughness: 0.25 })), -1.2, 3.25, BZ + 0.24);
// полиця з книжками справа
const wood = M({ color: 0x6b4428, roughness: 0.55 });
const shelf = new THREE.Group(); scene.add(shelf); shelf.position.set(1.75, 0, BZ + 0.25);
const sp = (m, x, y, z) => { m.position.set(x, y, z); shelf.add(m); };
sp(rbox(1.1, 2.2, 0.04, wood), 0, 1.1, -0.18); sp(rbox(0.05, 2.2, 0.36, wood), -0.55, 1.1, 0); sp(rbox(0.05, 2.2, 0.36, wood), 0.55, 1.1, 0);
const bookCols = [0x8e2f2a, 0x2d4a5c, 0xd9a441, 0x3f6b3b, 0x6a3f6e, 0xc8643c, 0x1f3e66, 0xe8dcc4];
for (let l = 0; l < 5; l++) {
  sp(rbox(1.1, 0.04, 0.36, wood), 0, 0.05 + l * 0.48, 0);
  if (l === 4) break;
  let x = -0.5;
  while (x < 0.45) {
    const bw = 0.03 + R() * 0.04, bh = 0.26 + R() * 0.14;
    if (R() < 0.1) { x += 0.06; continue; }
    const b = rbox(bw, bh, 0.24, M({ color: bookCols[(R() * 8) | 0], roughness: 0.6 }), 0.005);
    b.rotation.z = R() < 0.08 ? 0.25 : 0; sp(b, x + bw / 2, 0.07 + l * 0.48 + bh / 2, 0.02); x += bw + 0.004;
  }
}
// вазони
function pot(x, z, s = 1) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.28 * s, 24), M({ color: 0xc8643c, roughness: 0.7 }));
  p.position.y = 0.14 * s; p.castShadow = p.receiveShadow = true; g.add(p);
  const leaf = M({ color: 0x3f7a3b, roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 10, 6), leaf);
    l.scale.set(0.35, 1.4, 0.08); const a = i * 2.4, r = 0.06 * s;
    l.position.set(Math.cos(a) * r, (0.38 + R() * 0.3) * s, Math.sin(a) * r);
    l.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); l.castShadow = true; g.add(l);
  }
  g.position.set(x, 0, z); scene.add(g); return g;
}
pot(-2.55, BZ + 0.45, 1.6); pot(1.05, BZ + 0.35, 1.1);
const sillPot = pot(-1.5, BZ + 0.15, 0.6); sillPot.position.y = 0.95;
// торшер — видиме локальне джерело
const brass = M({ color: 0xc49a4a, metalness: 0.8, roughness: 0.25 });
add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 12), brass), 2.6, 0.8, -1.2).castShadow = true;
add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 24), brass), 2.6, 0.015, -1.2);
const shade = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.32, 24, 1, true), M({ color: 0xf3d9a8, emissive: 0xffb860, emissiveIntensity: 1.2, side: THREE.DoubleSide, roughness: 0.9 })), 2.6, 1.68, -1.2);
add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5).multiplyScalar(8) })), 2.6, 1.58, -1.2);
const lamp = new THREE.PointLight(0xffb86b, 9, 6, 1.6); lamp.position.set(2.6, 1.55, -1.2); scene.add(lamp);
// рамки з картинками
function frame(x, y, w, h, col) {
  add(rbox(w, h, 0.04, M({ color: 0xb08a4a, metalness: 0.6, roughness: 0.3 }), 0.01), x, y, BZ + 0.08);
  const pic = tex(128, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f3e3c0'; g.beginPath(); g.arc(80, 44, 18, 0, 7); g.fill(); g.fillStyle = '#2d4a3c'; g.beginPath(); g.moveTo(0, 128); g.lineTo(40, 60); g.lineTo(80, 110); g.lineTo(128, 70); g.lineTo(128, 128); g.fill(); });
  add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), M({ map: pic, roughness: 0.4 })), x, y, BZ + 0.105);
}
frame(0.15, 2.15, 0.5, 0.4, '#e9a66a'); frame(0.75, 2.3, 0.3, 0.4, '#7fa6c9'); frame(0.6, 1.75, 0.34, 0.26, '#c9867f');
// годинник
add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32), brass), -0.15, 2.7, BZ + 0.1).rotation.x = Math.PI / 2;
add(new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), M({ color: 0xf6eedc, roughness: 0.4 })), -0.15, 2.7, BZ + 0.125);
// килим
const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), M({ map: rugTex, roughness: 0.95 }));
rug.rotation.x = -Math.PI / 2; rug.position.set(0.1, 0.004, -0.2); rug.receiveShadow = true; scene.add(rug);
// столик з чашкою й книжкою
add(rbox(0.6, 0.04, 0.45, wood), -2.1, 0.55, -0.6);
for (const [dx, dz] of [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]]) add(rbox(0.04, 0.53, 0.04, wood, 0.01), -2.1 + dx, 0.265, -0.6 + dz);
add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 20), M({ color: 0xf2efe8, roughness: 0.15 })), -2.0, 0.615, -0.55).castShadow = true;
add(rbox(0.2, 0.03, 0.14, M({ color: 0x2d4a5c })), -2.22, 0.585, -0.62);
// капці на підлозі
for (const dx of [0, 0.12]) add(rbox(0.09, 0.05, 0.22, M({ color: 0xc86a8a, roughness: 0.9 }), 0.02), 1.3 + dx, 0.025, 0.35).rotation.y = 0.4;

// ---------- світло (пресет «інтер'єр + золота година», §4.2) ----------
scene.add(new THREE.HemisphereLight(0xa8d0d0, 0x3a2a1a, 0.9));            // заповнення кольором локації
const sun = new THREE.DirectionalLight(0xffc890, 4.2);                       // ключ з вікна
sun.position.set(-3.6, 3.4, -6.5); sun.target.position.set(0.3, 0, 0.8);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 1, far: 16 });
scene.add(sun, sun.target);
const faceFill = new THREE.DirectionalLight(0xffcf9c, 1.6); faceFill.position.set(0.5, 1.8, 4); scene.add(faceFill); // §2.5 [Р8]

// ---------- герої, згенеровані кодом (р13) ----------
import { Character, Track, BASE } from './chargen.js';
import { CAST } from './cast.js';
const blobTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, [1, 1], false);
class Actor {
  constructor(spec) {
    this.c = new Character(spec); const s = this.c.s;
    this.mpp = s.heightM / (s.heads * s.H);
    this.tex = new THREE.CanvasTexture(this.c.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const Wm = this.c.CW * this.mpp, Hm = this.c.CH * this.mpp, feet = this.c.footY * this.mpp;
    const geo = new THREE.PlaneGeometry(Wm, Hm).translate(0, feet - Hm / 2, 0);
    this.mesh = new THREE.Mesh(geo, M({ map: this.tex, transparent: true, alphaTest: 0.35, roughness: 0.85, side: THREE.DoubleSide }));
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5 });
    scene.add(this.mesh);
    this.ao = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    this.ao.rotation.x = -Math.PI / 2; scene.add(this.ao);
    this.T = new Track(BASE); this.spring = { v: 0, x: 0, last: 0 }; this.hem = { v: 0, x: 0, last: 0 };
  }
  place(x, z, st) {
    this.c.draw(st); this.tex.needsUpdate = true;
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
    this.ao.position.set(x + st.rootX * this.c.s.H * this.mpp, 0.006, z + 0.02);
    const air = Math.max(0, -st.rootY) * 2; this.ao.scale.set(this.c.s.heightM * 0.4 * (1 - air * 0.4), 0.28 * (1 - air * 0.4), 1);
  }
}
const sola = new Actor(CAST.sola), marko = new Actor(CAST.marko), ostap = new Actor(CAST.ostap);

// ---------- хореографія: «Дідусю, дивись!» ----------
// 0–1.9 с  Соля вбігає справа і гальмує (нахил назад, поділ рук).
// 0.6 с    Дід Остап і Марко обертаються на звук: погляд → голова → тіло.
// 2.2–3.6  Соля підстрибує і показує у вікно: «Дідусю, дивись!» (вираз — захват).
// 3.4–4.6  Марко поправляє окуляри й дивиться у вікно; дід — теж, брови вгору.
// 4.8–6.6  Марко знизує плечима «що там?»; дід сміється, плечі трусяться.
// 6.8–10   «Веселка!» — усі троє радіють: Соля стрибає, Марко кулак угору, дід махає.
const R0 = (A) => ({ [`arm${A}.sh`]: BASE[`arm${A}.sh`], [`arm${A}.el`]: BASE[`arm${A}.el`] });
const So = sola.T, Ma = marko.T, Os = ostap.T;
// Соля
So.key('turn', 0, -0.7).key('turn', 56, -0.7).key('turn', 70, 0, 'io').key('headTurn', 0, -0.3).key('headTurn', 70, -0.25)
  .key('gx', 0, -0.6).key('gx', 60, -0.8).key('headTurn', 72, -0.25).key('headTurn', 84, -0.45).key('smile', 0, 0.85).key('mouthOpen', 0, 0.25).key('browUp', 0, 4);
So.key('lean', 48, -0.08).key('lean', 54, 0.09, 'out').key('lean', 66, -0.02, 'back').key('lean', 76, 0);
So.key('squash', 52, 1).key('squash', 57, 0.93).key('squash', 66, 1.03).key('squash', 74, 1);
// стрибок і показ у вікно
So.move(66, 10, { 'armL.sh': 2.45, 'armL.el': 0.1 }).key('armL.hd', 70, 0.1);
So.key('squash', 70, 1).key('squash', 74, 0.92).key('squash', 78, 1.05).key('rootY', 74, 0).key('rootY', 82, -0.22, 'out').key('rootY', 88, -0.22).key('rootY', 96, 0, 'in').key('squash', 96, 0.93).key('squash', 104, 1);
So.key('happy', 72, 0).key('happy', 75, 1).key('happy', 112, 1).key('happy', 115, 0);
So.key('headRot', 70, 0).key('headRot', 80, 0.08).key('headRot', 110, 0.05).key('gy', 100, 0).key('gy', 108, -0.6);
So.key('armL.sh', 128, 2.45).key('armL.sh', 140, 2.2).key('gx', 112, -0.8).key('gx', 120, -0.3);
// радість у фіналі: руки вгору, два стрибки
So.move(150, 14, { 'armL.sh': 0.12, 'armL.el': 0.08 }).move(200, 12, { 'armR.sh': -2.8, 'armR.el': -0.3, 'armL.sh': 2.8, 'armL.el': 0.3 }).key('happy', 204, 0).key('happy', 207, 1).key('smile', 204, 1).key('mouthOpen', 206, 0.7);
for (const f0 of [214, 244]) So.key('squash', f0, 1).key('squash', f0 + 5, 0.9).key('squash', f0 + 9, 1.06).key('rootY', f0 + 5, 0).key('rootY', f0 + 13, -0.25, 'out').key('rootY', f0 + 18, -0.25).key('rootY', f0 + 26, 0, 'in').key('squash', f0 + 26, 0.92).key('squash', f0 + 30, 1);
So.key('hemSwing', 0, 0);
// Марко
Ma.key('headTurn', 0, -0.2).key('gx', 10, -0.3).key('gx', 18, 0.9).key('headTurn', 22, 0.55).key('turn', 26, 0).key('turn', 40, 0.3)
  .key('browUp', 16, 0).key('browUp', 24, 6).key('surprise', 16, 0).key('surprise', 22, 0.6).key('surprise', 40, 0.1).key('smile', 16, 0.45).key('smile', 30, 0.6);
Ma.move(100, 12, { 'armL.sh': 0.95, 'armL.el': 2.25 }).key('armL.hd', 110, 0.6).key('handL', 0, 0);
Ma.key('gx', 100, 0.9).key('gx', 108, -0.7).key('gy', 100, 0).key('gy', 108, -0.5).key('headTurn', 104, 0.55).key('headTurn', 116, -0.35).key('headRot', 110, 0).key('headRot', 118, 0.06);
Ma.move(132, 12, { 'armL.sh': 0.12, 'armL.el': 0.08 });
Ma.move(146, 12, { 'armL.sh': 1.25, 'armL.el': -0.9, 'armR.sh': -1.25, 'armR.el': 0.9, torso: 0 }).key('browTilt', 146, 0).key('browTilt', 156, -0.9).key('smile', 146, 0.6).key('smile', 156, -0.2).key('mouthOpen', 150, 0).key('mouthOpen', 158, 0.3).key('mouthW', 158, 0.7)
  .key('headRot', 150, 0.06).key('headRot', 160, -0.1).key('squash', 148, 1).key('squash', 154, 1.03).key('squash', 162, 1);
Ma.move(190, 12, { 'armL.sh': 0.12, 'armL.el': 0.08, 'armR.sh': -0.12, 'armR.el': -0.08 }).key('browTilt', 190, -0.9).key('browTilt', 200, 0);
Ma.move(206, 10, { 'armR.sh': -2.9, 'armR.el': -0.25 }).key('smile', 204, -0.2).key('smile', 212, 1).key('mouthOpen', 206, 0.3).key('mouthOpen', 212, 0.75).key('happy', 210, 0).key('happy', 213, 1).key('gx', 200, -0.7).key('gx', 210, 0);
for (let f = 220; f < 280; f += 14) Ma.key('armR.sh', f, -2.9).key('armR.sh', f + 7, -2.6).key('squash', f, 1).key('squash', f + 7, 0.97);
// Дід Остап
Os.key('headTurn', 0, -0.25).key('gx', 14, -0.2).key('gx', 20, 0.9).key('headTurn', 24, 0.45).key('turn', 30, 0).key('turn', 44, 0.25)
  .key('browUp', 20, 0).key('browUp', 28, 5).key('smile', 20, 0.45).key('smile', 34, 0.7);
Os.key('gx', 104, 0.9).key('gx', 112, -0.4).key('gy', 104, 0).key('gy', 112, -0.6).key('headTurn', 108, 0.45).key('headTurn', 120, -0.25).key('browUp', 108, 4).key('browUp', 118, 9);
// дід сміється: очі-дужки, рот, плечі трусяться
Os.key('happy', 150, 0).key('happy', 153, 1).key('happy', 196, 1).key('happy', 199, 0).key('smile', 150, 0.7).key('smile', 156, 1).key('mouthOpen', 150, 0).key('mouthOpen', 156, 0.65).key('headRot', 150, 0).key('headRot', 158, -0.07).key('lean', 150, 0).key('lean', 158, 0.03);
for (let f = 158; f < 192; f += 6) Os.key('squash', f, 1).key('squash', f + 3, 0.975).key('mouthOpen', f + 3, 0.45).key('mouthOpen', f + 6, 0.7);
Os.key('squash', 196, 1).key('lean', 196, 0).key('headRot', 196, 0).key('mouthOpen', 198, 0.2);
Os.move(150, 10, { 'armR.sh': -0.4, 'armR.el': -1.9 }).move(194, 10, { 'armR.sh': -0.12, 'armR.el': -0.08 }); // рука на живіт від сміху
Os.move(212, 12, { 'armL.sh': 2.6, 'armL.el': 0.4 }).key('smile', 212, 1).key('mouthOpen', 214, 0.6).key('browUp', 212, 6);
for (let f = 228; f < 280; f++) Os.key('armL.hd', f, 0.1 + 0.4 * Math.sin((f - 228) / 30 * 2.4 * 2 * Math.PI), 'lin'); Os.key('armL.hd', 286, 0.05);
// мова: рот за складами (6 форм) і кивок на наголошеному складі
function speak(T, f0, syl, stress = []) {
  const sh = { a: [0.85, 1], o: [0.6, 0.7], u: [0.35, 0.55], i: [0.45, 1.15], m: [0, 0.9], e: [0.55, 1.1] };
  const r0 = T.val('headRot', f0); let f = f0; for (const c of syl) { const [o, w] = sh[c]; T.key('mouthOpen', f, o, 'io').key('mouthW', f, w, 'io'); f += 4; }
  T.key('mouthOpen', f + 3, 0.12).key('mouthW', f + 3, 1);
  for (const k of stress) T.key('headRot', f0 + k * 4 - 2, r0).key('headRot', f0 + k * 4 + 2, r0 + 0.06).key('headRot', f0 + k * 4 + 9, r0);
}
speak(So, 78, ['i', 'i', 'u', 'u', 'm', 'i', 'i', 'i', 'u', 'a'], [2, 7]);   // «Ді-ду-сю, ди-вись!»
speak(Ma, 158, ['a', 'o', 'a', 'a'], [1]);                                    // «А що там?»
speak(So, 208, ['e', 'e', 'e', 'a', 'a'], [2]);                               // «Ве-сел-ка!»
// кліпання (4–5 кадрів, кожні 2.6–4.4 с)
const blinks = (T, list) => { for (const f of list) T.key('blink', f, 0).key('blink', f + 1, 0.55).key('blink', f + 2, 1).key('blink', f + 3, 1).key('blink', f + 4, 0.45).key('blink', f + 5, 0); };
blinks(So, [60, 140, 190, 270]); blinks(Ma, [8, 92, 176, 262]); blinks(Os, [36, 128, 236]);

// біг Солі: цикл 10 кадрів, політ, лікті зігнуті; стопи не ковзають (шлях = довжина кроку × частота)
const RUN_END = 56, CYC = 13, HIP = 0.34;
const runAmp = (f) => (f < RUN_END - CYC ? 1 : Math.max(0, (RUN_END - f) / CYC));
const sLeg = sola.c.s.legsL * sola.c.s.H * sola.mpp;
let solaX = []; { let x = 0; for (let f = 0; f <= 300; f++) { solaX[f] = x; x += runAmp(f) * 2 * 2 * sLeg * Math.sin(HIP) / CYC; } const end = solaX[300]; solaX = solaX.map((v) => 0.58 + end - v); }
function runPose(st, f) {
  const A = runAmp(f); if (A <= 0) return st;
  const p = (f / CYC) * 2 * Math.PI, sw = Math.sin(p);
  st['legL.hip'] += HIP * sw * A; st['legR.hip'] += -HIP * sw * A;
  st['legL.knee'] += -0.9 * Math.max(0, -Math.sin(p - 0.6)) * A - 0.15 * A; st['legR.knee'] += -0.9 * Math.max(0, Math.sin(p - 0.6)) * A - 0.15 * A;
  st['armL.sh'] += -0.55 * sw * A - 0.1 * A; st['armR.sh'] += -0.55 * sw * A + 0.1 * A; st['armL.el'] += -1.3 * A; st['armR.el'] += -1.1 * A;
  st.handL = st.handR = 'fist';
  st.rootY += -0.07 * Math.abs(Math.sin(p)) * A; st.lean += -0.12 * A; st.headRot += 0.03 * Math.cos(2 * p) * A;
  st.legOrder = sw > 0 ? ['R', 'L'] : ['L', 'R'];
  return st;
}
// життя в спокої: дихання, вага з ноги на ногу, дрейф голови й кистей
function idle(st, f, seed) {
  const t = f / FPS, w = Math.sin(t * 2 * Math.PI / 4.2 + seed);
  st.breath = 1 + 0.008 * Math.sin(t * 2 * Math.PI / 3.2 + seed);
  st.rootX += 0.012 * w; st.lean += 0.01 * w; st['legL.hip'] += 0.025 * w; st['legR.hip'] += 0.025 * w; st['legL.knee'] -= 0.03 * Math.max(0, w); st['legR.knee'] -= 0.03 * Math.max(0, -w);
  st.headRot += 0.022 * Math.sin(t * 1.1 + seed) + 0.01 * Math.sin(t * 2.3 + seed * 2);
  st['armL.sh'] += 0.025 * Math.sin(t * 2 * Math.PI / 3.2 + seed); st['armR.sh'] -= 0.025 * Math.sin(t * 2 * Math.PI / 3.2 + seed);
  st['armL.hd'] += 0.06 * Math.sin(t * 1.7 + seed); st['armR.hd'] -= 0.06 * Math.sin(t * 1.5 + seed);
  return st;
}
function pose(T, f) { const st = {}; for (const k of Object.keys(BASE)) st[k] = typeof BASE[k] === 'number' ? T.val(k, f) : BASE[k]; return st; }
function hands(st, over = {}) {
  for (const a of ['L', 'R']) { if (st[`hand${a}`] !== 'relax') continue; const sh = Math.abs(st[`arm${a}.sh`]), el = Math.abs(st[`arm${a}.el`]);
    st[`hand${a}`] = over[a] ? over[a] : sh > 2.0 ? 'open' : sh > 1.05 ? 'open' : el > 1.6 ? 'fist' : 'relax'; }
  return st;
}
// інерція: зачіска й поділ відстають від руху тіла (пружина ζ ≈ 0.35)
function follow(sp, drive, k = 0.6) { const a = -(drive - sp.last) * k; sp.last = drive; sp.v = sp.v * 0.8 + a - sp.x * 0.14; sp.x += sp.v; return sp.x; }

// ---------- жива камера (§5.6): один дубль, ключі з easing ----------
const keys = [ // t, позиція, ціль — один дубль: Соля вбігає → троє → вікно → сміх → загальний
  [0.0, [2.45, 1.12, 1.7], [2.15, 0.72, -0.05]],
  [0.9, [1.6, 1.15, 1.7], [1.3, 0.74, -0.1]],
  [2.0, [0.55, 1.22, 1.75], [0.25, 0.82, -0.15]],
  [3.7, [-0.15, 1.36, 1.45], [-0.45, 1.05, -0.5]],
  [5.6, [-0.45, 1.3, 1.3], [-0.42, 1.0, -0.4]],
  [7.4, [-0.1, 1.32, 2.45], [-0.1, 0.9, -0.3]],
  [10.0, [-0.1, 1.3, 2.2], [-0.1, 0.92, -0.3]],
];
const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const V = (a) => new THREE.Vector3(...a);
function camAt(t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, p0, c0] = keys[i], [t1, p1, c1] = keys[i + 1];
  const u = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const pos = V(p0).lerp(V(p1), u); pos.y += Math.sin(u * Math.PI) * 0.08; // дуга вгору
  const tgt = V(c0).lerp(V(c1), u);
  const moving = Math.sin(u * Math.PI);
  pos.x += Math.sin(t * 1.3) * 0.012; pos.y += Math.sin(t * 1.7 + 1) * 0.008;   // «з рук»
  return { pos, tgt, roll: (i % 2 ? -1 : 1) * 0.026 * moving + Math.sin(t * 0.9) * 0.006 };
}

// ---------- пост ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 2.2, aperture: 0.0009, maxblur: 0.006 });
composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.5, 2.5));
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);
  float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,1.15);
  c.rgb+=vec3(.015,.005,-.01)*smoothstep(.5,1.,l)-vec3(.01,0.,-.012)*(1.-smoothstep(0.,.4,l));
  vec2 d=vUv-.5;float vg=1.-.17*smoothstep(.25,.85,length(d*vec2(1.,.7)));
  float hk=smoothstep(.96,1.,max(c.r,max(c.g,c.b)));c.rgb*=mix(vg,1.,hk);gl_FragColor=c;}` }));

// ---------- кадр ----------
window.renderFrame = async (f) => {
  const t = f / FPS;
  const c = camAt(t); camera.position.copy(c.pos); camera.lookAt(c.tgt); camera.rotateZ(c.roll);
  bokeh.uniforms.focus.value = c.pos.distanceTo(c.tgt);
  // Соля
  const s1 = runPose(idle(pose(So, f), f, 1.3), f);
  if (f >= 70 && f < 150) s1.handL = 'point';
  hands(s1); const vS = (solaX[f] - solaX[Math.max(0, f - 1)]) * 40;
  s1.hairSwing = follow(sola.spring, s1.rootY * 3 + s1.lean * 2 + vS * 0.3, 0.9) * 5;
  sola.place(solaX[f], 0.05, s1);
  // Марко
  const s2 = hands(idle(pose(Ma, f), f, 2.4), f >= 104 && f < 134 ? { L: 'point' } : f >= 212 ? { R: 'fist' } : {});
  s2.hairSwing = follow(marko.spring, s2.headRot * 3 + s2.squash * 2, 0.7) * 3; marko.place(-0.08, -0.2, s2);
  // Дід Остап
  const s3 = hands(idle(pose(Os, f), f, 0.4), f >= 150 && f < 200 ? { R: 'open' } : {});
  ostap.place(-0.72, -0.5, s3);
  shade.material.emissiveIntensity = 1.2 + Math.sin(t * 7) * 0.03;
  composer.render();
  return renderer.domElement.toDataURL('image/png');
};
window.TOTAL = TOTAL; window.ready = true;
