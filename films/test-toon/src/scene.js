// Тестовий ролик «Млинець» — стиль «Пластикові 3D» (style/STYLE-3D-toon.md).
// Детермінований рендер: window.renderFrame(i) малює кадр i (30 fps) і повертає JPEG.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const params = new URLSearchParams(location.search);
const W = +(params.get('w') || 720), H = +(params.get('h') || 1280);
const FPS = 30;

// ---------- утиліти ----------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const easeOut = (u) => 1 - (1 - u) * (1 - u);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// «М'який пластик»: глянець clearcoat, помірна шорсткість, без контуру.
function plastic(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22,
    sheen: 0.25, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.6, ...o,
  });
}
function shadowAll(obj) { obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }

// ---------- рендерер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1410);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;

const camera = new THREE.PerspectiveCamera(72, W / H, 0.05, 50);

// ---------- кухня (палітра: м'ятна плитка + тепле дерево + кремова стіна) ----------
const room = new THREE.Group(); scene.add(room);
const RX = 2.2, RZ0 = -1.6, RZ1 = 3.2, RH = 3.0;

const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  const r = rng(7); const n = 8;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n; let x = -r() * 300;
    while (x < w) {
      const len = 300 + r() * 260; const l = 46 + r() * 12;
      g.fillStyle = `hsl(${26 + r() * 8},${48 + r() * 10}%,${l}%)`; g.fillRect(x, y, len, h / n);
      g.strokeStyle = 'rgba(70,40,20,0.18)'; g.lineWidth = 2;
      for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 10 + r() * (h / n - 20); g.moveTo(x, yy); g.bezierCurveTo(x + len * 0.3, yy + 6, x + len * 0.6, yy - 6, x + len, yy + 2); g.stroke(); }
      g.fillStyle = '#3b2414'; g.fillRect(x, y, 4, h / n); x += len;
    }
    g.fillStyle = '#3b2414'; g.fillRect(0, y, w, 4);
  }
});
floorTex.repeat.set(2.2, 2.4);
const floorBump = floorTex.clone(); floorBump.colorSpace = THREE.NoColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ1 - RZ0),
  new THREE.MeshStandardMaterial({ map: floorTex, bumpMap: floorBump, bumpScale: 2.0, roughness: 0.55 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (RZ0 + RZ1) / 2); floor.receiveShadow = true; room.add(floor);

function wallTex(wm, hm) {
  const ppm = 256; // пікселів на метр
  return canvasTex(Math.round(wm * ppm), Math.round(hm * ppm), (g, w, h) => {
    const r = rng(11);
    g.fillStyle = '#efdcb8'; g.fillRect(0, 0, w, h); // кремова фарба згори
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(150,110,60,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 3, 3); }
    const tileH = 1.25 * ppm, ts = 0.16 * ppm; // м'ятна плитка знизу
    for (let y = h - tileH; y < h; y += ts) for (let x = 0; x < w; x += ts) {
      g.fillStyle = `hsl(${164 + r() * 6},${38 + r() * 8}%,${58 + r() * 6}%)`; g.fillRect(x + 2, y + 2, ts - 4, ts - 4);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 6, y + 6, ts * 0.35, 5);
    }
    g.fillStyle = '#e6ddc8'; g.fillRect(0, h - tileH - 10, w, 14); // бордюр
  });
}
function addWall(wm, hm, pos, rotY) {
  const t = wallTex(wm, hm); const b = t.clone(); b.colorSpace = THREE.NoColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.5, roughness: 0.6 }));
  m.position.copy(pos); m.rotation.y = rotY; m.receiveShadow = true; room.add(m); return m;
}
addWall(RX * 2, RH, V(0, RH / 2, RZ0), 0);
addWall(RZ1 - RZ0, RH, V(-RX, RH / 2, (RZ0 + RZ1) / 2), Math.PI / 2);
addWall(RZ1 - RZ0, RH, V(RX, RH / 2, (RZ0 + RZ1) / 2), -Math.PI / 2);
addWall(RX * 2, RH, V(0, RH / 2, RZ1), Math.PI);
const ceilTex = canvasTex(512, 512, (g, w, h) => { const r = rng(3); g.fillStyle = '#f2e6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,90,50,0.25)'; g.lineWidth = 6; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(120,90,50,${r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); } });
ceilTex.repeat.set(3, 3);
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ1 - RZ0), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.8 }));
ceil.rotation.x = Math.PI / 2; ceil.position.set(0, RH, (RZ0 + RZ1) / 2); ceil.receiveShadow = true; room.add(ceil);

// Вікно на лівій стіні (холодне денне світло — підпорядковане джерело)
{
  const win = new THREE.Group(); win.position.set(-RX + 0.02, 1.65, -0.3); win.rotation.y = Math.PI / 2; room.add(win);
  const sky = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb6ff'); gr.addColorStop(1, '#cfe6ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)'; [[60, 80, 40], [100, 70, 50], [150, 90, 35], [190, 160, 30], [220, 150, 40]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, color: 0xbbbbbb })));
  const frameM = plastic(0xf7f2e8, { roughness: 0.5 });
  [[0, 0.58, 1.12, 0.07], [0, -0.58, 1.12, 0.07], [0.53, 0, 0.07, 1.2], [-0.53, 0, 0.07, 1.2], [0, 0, 0.04, 1.1], [0, 0, 1.0, 0.04]].forEach(([x, y, w, h]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameM); b.position.set(x, y, 0.03); win.add(b); });
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.2), frameM); sill.position.set(0, -0.62, 0.08); win.add(sill);
  const curtM = plastic(0xd94f3d, { roughness: 0.7, clearcoat: 0 });
  [-0.68, 0.68].forEach((x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.5, 16, 1, false), curtM); c.position.set(x, -0.05, 0.12); win.add(c); });
  shadowAll(win);
}

// Стільниця з плитою вздовж задньої стіни (ліворуч)
const props = new THREE.Group(); room.add(props);
{
  const wood = new THREE.MeshStandardMaterial({ color: 0xb06d3b, roughness: 0.5 });
  const top = plastic(0xf3efe6, { roughness: 0.25 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.86, 0.62), wood); cab.position.set(-1.35, 0.43, RZ0 + 0.31); props.add(cab);
  const ct = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.68), top); ct.position.set(-1.35, 0.89, RZ0 + 0.34); props.add(ct);
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.02), plastic(0x2f8f86)); d.position.set(-1.9 + i * 0.55, 0.43, RZ0 + 0.63); props.add(d); const k = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), plastic(0xd9b45a, { metalness: 0.8, roughness: 0.2 })); k.position.set(-1.72 + i * 0.55, 0.62, RZ0 + 0.65); props.add(k); }
  // каструля з парою і чайник
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.2, 24), plastic(0xd94f3d)); pot.position.set(-1.7, 1.02, RZ0 + 0.32); props.add(pot);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 8, 0, 7, 0, 0.5), plastic(0xeeeeee, { metalness: 0.7, roughness: 0.2 })); lid.position.set(-1.7, 1.08, RZ0 + 0.32); props.add(lid);
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), plastic(0xf2c14e)); kettle.scale.set(1, 0.85, 1); kettle.position.set(-1.05, 1.02, RZ0 + 0.3); props.add(kettle);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.16, 12), plastic(0xf2c14e)); spout.position.set(-0.92, 1.07, RZ0 + 0.3); spout.rotation.z = -0.9; props.add(spout);
  // полиця з банками (праворуч)
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.25), wood); shelf.position.set(1.45, 1.55, RZ0 + 0.13); props.add(shelf);
  const shelf2 = shelf.clone(); shelf2.position.y = 2.0; props.add(shelf2);
  const jarCols = [0xe85d4a, 0xf2c14e, 0x5bb36a, 0x4a8fe0, 0xb565d9, 0xf08a3c];
  for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) {
    const h = 0.18 + ((i + s) % 3) * 0.05;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, h, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.55, clearcoat: 1 }));
    jar.position.set(1.07 + i * 0.25, 1.575 + s * 0.45 + h / 2, RZ0 + 0.13); props.add(jar);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, h * 0.7, 16), plastic(jarCols[(i + s * 2) % 6], { roughness: 0.7, clearcoat: 0 })); fill.position.set(jar.position.x, 1.575 + s * 0.45 + h * 0.35, jar.position.z); props.add(fill);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 20), plastic(jarCols[(i + s * 2 + 3) % 6])); cap.position.set(jar.position.x, 1.575 + s * 0.45 + h + 0.02, jar.position.z); props.add(cap);
  }
  // вазон
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 24), plastic(0xe0784a)); vase.position.set(1.6, 0.175, -0.7); props.add(vase);
  const r = rng(5);
  for (let i = 0; i < 9; i++) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), plastic(0x3f9e4f)); leaf.scale.set(0.6, 1.4, 0.35); const a = (i / 9) * Math.PI * 2; leaf.position.set(1.6 + Math.cos(a) * 0.13, 0.55 + r() * 0.25, -0.7 + Math.sin(a) * 0.13); leaf.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); props.add(leaf); }
  // килимок
  const rugTex = canvasTex(512, 512, (g, w) => { for (let i = 8; i > 0; i--) { g.fillStyle = i % 2 ? '#c99a52' : '#9c4a36'; g.beginPath(); g.arc(w / 2, w / 2, (i / 8) * w / 2, 0, 7); g.fill(); } });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, 0.1); rug.receiveShadow = true; props.add(rug);
  // ополоник і лопатки на рейлінгу
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 8), plastic(0xc0c0c0, { metalness: 1, roughness: 0.25 })); rail.rotation.z = Math.PI / 2; rail.position.set(-1.35, 1.75, RZ0 + 0.06); props.add(rail);
  for (let i = 0; i < 4; i++) { const u = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), plastic(0x8a5a32)); u.position.set(-1.8 + i * 0.3, 1.58, RZ0 + 0.07); props.add(u); const hd = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(0.05, 14, 10) : new THREE.BoxGeometry(0.08, 0.1, 0.015), plastic(i % 2 ? 0xc9c9c9 : 0x2f8f86, { metalness: i % 2 ? 0.9 : 0 })); hd.position.set(u.position.x, 1.4, u.position.z); props.add(hd); }
  shadowAll(props); rug.castShadow = false;
}

// Годинник (стрілка крутиться на «наплив часу»)
const clock = new THREE.Group(); clock.position.set(-0.75, 2.15, RZ0 + 0.03); room.add(clock);
const clockHand = new THREE.Group();
{
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 40), plastic(0xfaf6ee)); face.rotation.x = Math.PI / 2; clock.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 12, 40), plastic(0xd94f3d)); clock.add(rim);
  for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.04, 0.01), plastic(0x2a1d17)); const a = (i / 12) * Math.PI * 2; d.position.set(Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.025); d.rotation.z = -a; clock.add(d); }
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.16, 0.01), plastic(0x111111)); hand.position.y = 0.07; clockHand.add(hand); clockHand.position.z = 0.035; clock.add(clockHand);
  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.1, 0.01), plastic(0x111111)); hand2.position.set(0.035, 0.03, 0.03); hand2.rotation.z = -1.1; clock.add(hand2);
  shadowAll(clock);
}

// Табло «ЧЕКАЮ … ХВ» — цифра міняється на слово
const board = new THREE.Group(); board.position.set(0.72, 1.82, RZ0 + 0.04); room.add(board);
const boardCanvas = document.createElement('canvas'); boardCanvas.width = 512; boardCanvas.height = 300;
const boardTex = new THREE.CanvasTexture(boardCanvas); boardTex.colorSpace = THREE.SRGBColorSpace;
let boardValue = null;
function drawBoard(v) {
  if (v === boardValue) return; boardValue = v;
  const g = boardCanvas.getContext('2d');
  g.fillStyle = '#071510'; g.fillRect(0, 0, 512, 300);
  g.fillStyle = '#7dffb0'; g.textAlign = 'center';
  g.font = '900 54px SubFont'; g.fillText('ЧЕКАЮ', 256, 72);
  g.font = '900 150px SubFont'; g.fillText(String(v), 210, 235);
  g.font = '900 60px SubFont'; g.fillText('ХВ', 400, 232);
  boardTex.needsUpdate = true;
}
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.06), plastic(0x2a2f36, { roughness: 0.3 })); board.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.43), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 2.2, roughness: 0.2 }));
  scr.position.z = 0.032; board.add(scr);
  shadowAll(board);
}
const boardLight = new THREE.PointLight(0x7dffb0, 0.6, 2.2, 2); boardLight.position.set(0.72, 1.8, RZ0 + 0.35); room.add(boardLight);

// Підвісна лампа — головне джерело (видиме в кадрі)
const lamp = new THREE.Group(); lamp.position.set(-0.45, RH, 0.35); room.add(lamp);
const lampSwing = new THREE.Group(); lamp.add(lampSwing);
{
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), plastic(0x2a1d17)); cord.position.y = -0.2; cord.scale.y = 0.67; lampSwing.add(cord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 32, 1, true), plastic(0xf2c14e, { side: THREE.DoubleSide })); shade.position.y = -0.42; lampSwing.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 9 })); bulb.position.y = -0.52; lampSwing.add(bulb);
  shade.castShadow = true; cord.castShadow = true;
}
const keyLight = new THREE.SpotLight(0xffc58a, 11, 0, 1.0, 0.65, 2);
keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048); keyLight.shadow.bias = -0.0004; keyLight.shadow.radius = 4; keyLight.shadow.camera.near = 0.1;
scene.add(keyLight); scene.add(keyLight.target);
const bounce = new THREE.PointLight(0xffd9a0, 2.2, 4, 2); scene.add(bounce); // підсвітка стелі від лампи
const hemi = new THREE.HemisphereLight(0xffe2b8, 0x3a2a1a, 0.95); scene.add(hemi);
const windowLight = new THREE.DirectionalLight(0xbcd7ff, 0.65); windowLight.position.set(-3, 2.2, 0.2); scene.add(windowLight);

// ---------- персонаж «Кухар» (м'який пластик, без контуру) ----------
const SKIN = 0xf3c29a;
const skinM = plastic(SKIN, { roughness: 0.48, clearcoat: 0.35 });
const shirtTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#e2502f'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(120,20,10,0.28)'; for (let i = 0; i < w; i += 32) { g.fillRect(i, 0, 12, w); g.fillRect(0, i, w, 12); } });
shirtTex.repeat.set(3, 2);
const shirtM = plastic(0xffffff, { map: shirtTex, roughness: 0.55, clearcoat: 0.3 });
const whiteM = plastic(0xe9e2d4, { roughness: 0.55, clearcoat: 0.35 });
const darkM = plastic(0x3a2418, { roughness: 0.4 });
const blackM = new THREE.MeshPhysicalMaterial({ color: 0x020202, roughness: 0.15, clearcoat: 1 });

const char = new THREE.Group(); scene.add(char);
const charSquash = new THREE.Group(); char.add(charSquash);
// тулуб-«квасолина»
const bodyProfile = [[0.001, 0], [0.22, 0.015], [0.29, 0.12], [0.3, 0.28], [0.27, 0.42], [0.19, 0.53], [0.001, 0.57]].map(([r, y]) => new THREE.Vector2(r, y));
const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 40), shirtM); body.position.y = 0.24; charSquash.add(body);
// фартух спереду
const apronProfile = [[0.232, 0.02], [0.3, 0.12], [0.312, 0.28], [0.285, 0.42]].map(([r, y]) => new THREE.Vector2(r, y));
const apron = new THREE.Mesh(new THREE.LatheGeometry(apronProfile, 30, -1.05, 2.1), plastic(0xfaf7f0, { roughness: 0.6, side: THREE.DoubleSide })); apron.position.y = 0.24; charSquash.add(apron);
const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.02), plastic(0x2f8f86)); pocket.position.set(0, 0.38, 0.305); pocket.rotation.x = 0.1; charSquash.add(pocket);
[-0.06, 0.06].forEach((x) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 10), plastic(0xe8c25a, { metalness: 0.9, roughness: 0.15, clearcoat: 1 })); b.position.set(x, 0.62, 0.285); charSquash.add(b); });
// бейдж ролі
const badgeTex = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#2b6fd6'; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill(); g.fillStyle = '#fff'; g.font = '900 54px SubFont'; g.textAlign = 'center'; g.fillText('КУХАР', w / 2, 68); });
const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.056), plastic(0xffffff, { map: badgeTex, clearcoat: 1, roughness: 0.2 })); badge.position.set(0.11, 0.56, 0.275); badge.rotation.set(-0.15, 0.35, 0); charSquash.add(badge);

// ноги й черевики
const limbGeo = new THREE.CylinderGeometry(1, 1, 1, 16);
function limb(mesh, a, b) { const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.scale.set(mesh.userData.r, d.length(), mesh.userData.r); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
const legs = [-0.11, 0.11].map((x) => { const m = new THREE.Mesh(limbGeo, plastic(0x2b3a5a, { roughness: 0.6 })); m.userData.r = 0.055; charSquash.add(m); const shoe = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), darkM); shoe.scale.set(0.085, 0.06, 0.13); charSquash.add(shoe); return { m, shoe, x }; });
// руки
const arms = [-1, 1].map((s) => { const m = new THREE.Mesh(limbGeo, shirtM); m.userData.r = 0.05; charSquash.add(m); const sh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), shirtM); charSquash.add(sh); const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 14), skinM); charSquash.add(hand); return { m, sh, hand, s }; });

// голова
const head = new THREE.Group(); head.position.y = 1.08; charSquash.add(head);
const skull = new THREE.Mesh(new THREE.SphereGeometry(0.33, 48, 32), skinM); skull.scale.set(1.06, 0.95, 1); head.add(skull);
const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), plastic(0xf0a989, { roughness: 0.4 })); nose.position.set(0, -0.02, 0.325); head.add(nose);
[-1, 1].forEach((s) => { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), new THREE.MeshStandardMaterial({ color: 0xff7f8a, transparent: true, opacity: 0.45, roughness: 0.6 })); ch.scale.set(1, 0.6, 0.3); ch.position.set(s * 0.2, -0.08, 0.255); ch.rotation.y = s * 0.6; head.add(ch); });
// очі: білок + зіниця (справжній чорний) + блік + повіка
const eyes = [-1, 1].map((s) => {
  const g = new THREE.Group(); g.position.set(s * 0.12, 0.05, 0.255); g.scale.set(1, 1.18, 0.6); head.add(g);
  const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.09, 28, 20), plastic(0xffffff, { roughness: 0.15, clearcoat: 1 })); g.add(sclera);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), blackM); pupil.scale.z = 0.35; g.add(pupil);
  const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); g.add(glint);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), skinM); g.add(lid);
  return { g, sclera, pupil, glint, lid, s };
});
const brows = [-1, 1].map((s) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.09, 6, 12), darkM); b.rotation.z = Math.PI / 2; const piv = new THREE.Group(); piv.add(b); piv.position.set(s * 0.12, 0.19, 0.29); head.add(piv); return { piv, s }; });
// рот (перебудовується щокадру)
const mouthG = new THREE.Group(); mouthG.position.set(0, -0.135, 0.3); mouthG.rotation.x = -0.32; head.add(mouthG);
const mouthM = new THREE.MeshStandardMaterial({ color: 0x5a1820, roughness: 0.5, side: THREE.DoubleSide });
const tongueM = new THREE.MeshStandardMaterial({ color: 0xff6f7d, roughness: 0.5, side: THREE.DoubleSide });
const teethM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, side: THREE.DoubleSide });
let mouthMeshes = [];
function buildMouth(curve, open, w, teeth, tongue) {
  mouthMeshes.forEach((m) => { mouthG.remove(m); m.geometry.dispose(); }); mouthMeshes = [];
  const N = 16, th = Math.max(open, 0.014);
  const top = (x) => curve * 0.04 * (x * x) / (w * w) + open * 0.2 * (1 - (x * x) / (w * w));
  const bot = (x) => curve * 0.04 * (x * x) / (w * w) - th * (1 - (x * x) / (w * w)) * (1 + Math.max(curve, 0) * 0.3);
  const sh = new THREE.Shape(); sh.moveTo(-w, top(-w));
  for (let i = 1; i <= N; i++) { const x = -w + (2 * w * i) / N; sh.lineTo(x, top(x)); }
  for (let i = N; i >= 0; i--) { const x = -w + (2 * w * i) / N; sh.lineTo(x, bot(x)); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mouthM); mouthG.add(m); mouthMeshes.push(m);
  if (open > 0.03 && tongue) { const tg = new THREE.Mesh(new THREE.CircleGeometry(1, 24), tongueM); tg.scale.set(w * 0.5, th * 0.38, 1); tg.position.set(0, bot(0) + th * 0.35, 0.002); mouthG.add(tg); mouthMeshes.push(tg); }
  if (open > 0.025 && teeth) { const tt = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, Math.min(0.022, open * 0.4)), teethM); tt.position.set(0, top(0) - Math.min(0.022, open * 0.4) / 2 - 0.002, 0.002); mouthG.add(tt); mouthMeshes.push(tt); }
}
// кухарський ковпак з об'ємом
const hat = new THREE.Group(); hat.position.y = 0.27; head.add(hat);
{
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.25, 0.16, 36), whiteM); band.position.y = 0.06; hat.add(band);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.255, 0.035, 36), plastic(0x2f8f86)); stripe.position.y = 0.02; hat.add(stripe);
  const puffs = [[0, 0.24, 0, 0.17], [0.13, 0.2, 0.03, 0.13], [-0.13, 0.2, 0.03, 0.13], [0.04, 0.2, 0.13, 0.13], [-0.04, 0.2, -0.13, 0.13]];
  puffs.forEach(([x, y, z, r]) => { const p = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), whiteM); p.position.set(x, y, z); hat.add(p); });
}
// крапля поту
const sweat = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 }));
sweat.scale.set(0.8, 1.3, 0.8); head.add(sweat);
// сковорідка в правій руці
const pan = new THREE.Group(); scene.add(pan);
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.045, 32), plastic(0x2c2f35, { metalness: 0.6, roughness: 0.3 })); base.position.z = 0.24; pan.add(base);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 32), plastic(0x15171a, { metalness: 0.5, roughness: 0.35 })); inner.position.set(0, 0.02, 0.24); pan.add(inner);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 12), plastic(0xd94f3d)); handle.rotation.x = Math.PI / 2; handle.position.z = 0.04; pan.add(handle);
  shadowAll(pan);
}
// млинець
const pancakeTex = canvasTex(256, 256, (g, w) => { const r = rng(9); const gr = g.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); gr.addColorStop(0, '#f2b24a'); gr.addColorStop(0.75, '#e79a33'); gr.addColorStop(1, '#b8691f'); g.fillStyle = gr; g.fillRect(0, 0, w, w); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(140,70,20,${0.2 + r() * 0.3})`; g.beginPath(); g.arc(r() * w, r() * w, 2 + r() * 8, 0, 7); g.fill(); } });
const pancake = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.025, 36), [plastic(0xd98c35, { roughness: 0.6, clearcoat: 0.2 }), plastic(0xffffff, { map: pancakeTex, roughness: 0.55, clearcoat: 0.3 }), plastic(0xffffff, { map: pancakeTex, roughness: 0.55, clearcoat: 0.3 })]);
pancake.castShadow = true; scene.add(pancake);
// контактна тінь (AO) під ногами
const aoTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const ao = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })); ao.rotation.x = -Math.PI / 2; ao.position.y = 0.006; scene.add(ao);
// борошняні пухи
const puffM = new THREE.MeshStandardMaterial({ color: 0xfff6e6, transparent: true, roughness: 0.9 });
const puffs = []; { const r = rng(21); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), puffM.clone()); m.visible = false; scene.add(m); puffs.push({ m, dir: V(r() - 0.5, r() * 0.4 - 0.2, r() - 0.5).normalize(), sp: 0.4 + r() * 0.6, sz: 0.03 + r() * 0.04 }); } }
shadowAll(char); ao.castShadow = false; sweat.castShadow = false;

// ---------- вирази ----------
const EX = {
  focus:     { lid: [-0.1, -0.55], ps: 1.0, look: [0.45, -0.55], brow: [-0.01, -0.25, 0.02, 0.1], m: [-0.25, 0.0, 0.06, 0, 0] },
  determined:{ lid: [-0.35, -0.35], ps: 1.0, look: [0.3, -0.2], brow: [-0.025, -0.4, -0.025, 0.4], m: [-0.15, 0.0, 0.055, 0, 0] },
  grin:      { lid: [-0.75, -0.75], ps: 1.0, look: [0, 0.4], brow: [0.025, 0.1, 0.025, -0.1], m: [1, 0.055, 0.095, 1, 0] },
  surprise:  { lid: [-1.45, -1.45], ps: 0.62, look: [0, 0.75], brow: [0.06, 0.15, 0.06, -0.15], m: [0, 0.075, 0.042, 0, 1], big: 1.15 },
  worried:   { lid: [-0.9, -0.9], ps: 0.95, look: [0.1, 0.8], brow: [0.035, 0.38, 0.035, -0.38], m: [-0.7, 0.018, 0.06, 0, 0] },
  hopeful:   { lid: [-1.0, -1.0], ps: 1.1, look: [0, 0.85], brow: [0.04, 0.15, 0.04, -0.15], m: [0.6, 0.03, 0.07, 1, 0] },
  tired:     { lid: [0.35, 0.35], ps: 1.0, look: [0, 0.6], brow: [-0.015, 0.12, -0.015, -0.12], m: [-0.25, 0.0, 0.06, 0, 0] },
  jump:      { lid: [-0.55, -0.55], ps: 1.0, look: [0.2, 0.85], brow: [-0.02, -0.35, -0.02, 0.35], m: [0.2, 0.045, 0.07, 1, 0] },
  yawn:      { lid: [1.45, 1.45], ps: 1.0, look: [0, 0], brow: [0.05, 0.2, 0.05, -0.2], m: [0, 0.11, 0.06, 0, 1] },
  scared:    { lid: [-1.45, -1.45], ps: 0.55, look: [0, 0.9], brow: [0.06, 0.4, 0.06, -0.4], m: [-0.9, 0.05, 0.08, 1, 0], big: 1.15 },
  squeeze:   { lid: [1.5, 1.5], ps: 1.0, look: [0, 0], brow: [-0.03, -0.35, -0.03, 0.35], m: [-0.5, 0.035, 0.09, 1, 0] },
  laugh:     { lid: [1.2, 1.2], ps: 1.0, look: [0, 0], brow: [0.05, 0.2, 0.05, -0.2], m: [1, 0.1, 0.1, 1, 1] },
  happy:     { lid: [-0.85, -0.85], ps: 1.05, look: [0.3, 0.1], brow: [0.04, 0.12, 0.04, -0.12], m: [1, 0.05, 0.095, 1, 1] },
};
const EXT = [[0, 'focus'], [0.5, 'determined'], [0.95, 'grin'], [3.0, 'surprise'], [3.45, 'worried'], [3.9, 'hopeful'], [4.35, 'tired'], [4.8, 'jump'], [5.3, 'yawn'], [5.85, 'surprise'], [6.3, 'scared'], [6.6, 'squeeze'], [6.95, 'laugh'], [7.45, 'happy']];
function exprAt(t) {
  let i = 0; while (i + 1 < EXT.length && EXT[i + 1][0] <= t) i++;
  const cur = EX[EXT[i][1]], prev = EX[EXT[Math.max(0, i - 1)][1]];
  const u = ease(seg(t, EXT[i][0], EXT[i][0] + 0.12)); // зміна пози за ~4 кадри
  const L = (a, b) => lerp(a, b, u);
  return {
    lid: [L(prev.lid[0], cur.lid[0]), L(prev.lid[1], cur.lid[1])], ps: L(prev.ps, cur.ps),
    look: [L(prev.look[0], cur.look[0]), L(prev.look[1], cur.look[1])], big: L(prev.big || 1, cur.big || 1),
    brow: prev.brow.map((v, k) => L(v, cur.brow[k])), m: prev.m.map((v, k) => (k >= 3 ? (u > 0.5 ? cur.m[k] : v) : L(v, cur.m[k]))),
  };
}
function applyExpr(e, t) {
  eyes.forEach((E, k) => {
    E.lid.rotation.x = e.lid[k] + Math.sin(t * 9 + k) * 0.01;
    E.sclera.scale.setScalar(e.big); E.g.scale.set(e.big, 1.18 * e.big, 0.6);
    const px = e.look[0] * 0.032, py = e.look[1] * 0.032;
    E.pupil.position.set(px, py, 0.078); E.pupil.scale.set(e.ps, e.ps, 0.35);
    E.glint.position.set(px + 0.016, py + 0.02, 0.098);
    E.glint.visible = e.lid[k] < 0.9;
  });
  brows.forEach((B, k) => { B.piv.position.y = 0.19 + e.brow[k * 2] + (e.big - 1) * 0.12; B.piv.rotation.z = e.brow[k * 2 + 1]; });
  const [curve, open, w, teeth, tongue] = e.m; buildMouth(curve, open, w, teeth, tongue);
}

// ---------- таймлайн ----------
const SUBS = [[0.0, 'Він'], [0.45, 'підкинув'], [0.95, 'млинець'], [1.45, 'і той'], [1.95, 'прилип', 1], [2.4, 'до стелі.'], [3.0, 'Він'], [3.4, 'чекав'], [3.85, 'хвилину'], [4.35, 'дві'], [4.8, 'десять', 1], [5.3, 'хвилин…'], [5.85, 'і млинець'], [6.3, 'повернувся'], [6.8, 'сам.', 1], [7.3, 'Точно'], [7.65, 'в ціль.']];
const DUR = 8.0;
const LAUNCH = 0.95, HIT = 2.0, DROP = 6.0, LAND = 6.6;
const CEIL_P = V(0.05, RH - 0.016, 0.12);

function rightHand(t) {
  let p = V(0.34, 0.56, 0.2);
  if (t < 3) {
    p.lerp(V(0.34, 0.46, 0.27), ease(seg(t, 0.55, 0.9)));        // замах униз
    p.lerp(V(0.33, 0.86, 0.3), easeOut(seg(t, 0.9, 1.05)));        // ривок угору
    p.lerp(V(0.36, 0.72, 0.25), ease(seg(t, 1.2, 1.5)));
  } else {
    p = V(0.34, 0.58, 0.22);
    p.lerp(V(0.32, 1.1, 0.12), ease(seg(t, 4.75, 4.95)));          // тягнеться сковорідкою вгору
    p.lerp(V(0.34, 0.58, 0.22), ease(seg(t, 5.2, 5.45)));
    p.lerp(V(0.37, 0.95, 0.22), ease(seg(t, 7.3, 7.5)));           // переможно піднімає
  }
  return p;
}
function leftHand(t) {
  const p = V(-0.36, 0.5, 0.1);
  if (t >= 3) {
    p.lerp(V(-0.3, 0.82, 0.18), ease(seg(t, 3.0, 3.12)));          // сплеснув
    p.lerp(V(-0.38, 0.5, 0.08), ease(seg(t, 3.5, 3.7)));
    p.lerp(V(-0.12, 0.96, 0.33), ease(seg(t, 5.25, 5.4)));         // долоня до рота (позіх)
    p.lerp(V(-0.36, 0.5, 0.1), ease(seg(t, 5.75, 5.9)));
    p.lerp(V(-0.42, 0.98, 0.15), ease(seg(t, 7.0, 7.15)));         // радісно махає
  }
  if (t > 7.15) p.x += Math.sin((t - 7.15) * 20) * 0.04;
  return p;
}
function charPose(t) {
  let y = 0, sqY = 1, tilt = 0, footTap = 0;
  if (t > 0.6 && t < 1.1) sqY = 1 - 0.07 * Math.sin(Math.PI * seg(t, 0.6, 1.1));
  if (t >= 4.8 && t < 5.25) { const u = seg(t, 4.8, 5.25); y = 0.32 * Math.sin(Math.PI * u); sqY = 1 + 0.08 * Math.sin(Math.PI * u); }
  if (t >= 4.7 && t < 4.82) sqY = 1 - 0.1 * Math.sin(Math.PI * seg(t, 4.7, 4.82));
  if (t >= 5.25 && t < 5.45) sqY = 1 - 0.14 * Math.sin(Math.PI * seg(t, 5.25, 5.45));
  if (t >= LAND && t < LAND + 0.35) { const u = seg(t, LAND, LAND + 0.35); sqY = 1 - 0.2 * Math.sin(Math.PI * u) * (1 - u * 0.5); }
  if (t >= 6.95 && t < 7.45) tilt = Math.sin((t - 6.95) * 22) * 0.05; // трясеться від сміху
  if (t >= 4.35 && t < 4.75) footTap = Math.abs(Math.sin((t - 4.35) * 24)) * 0.06;
  let headUp = 0;
  if (t >= 1.0 && t < 3) headUp = -0.3 * ease(seg(t, 1.0, 1.2));
  if (t >= 3) headUp = -0.38;
  if (t >= LAND) headUp = lerp(-0.38, 0.05, ease(seg(t, LAND, LAND + 0.1)));
  return { y, sqY, tilt, footTap, headUp };
}
function pancakeAt(t, handP) {
  const onPan = handP.clone().add(V(0, 0.035, 0.24));
  if (t < LAUNCH) return { p: onPan, rx: 0, sc: V(1, 1, 1) };
  if (t < HIT) {
    const u = seg(t, LAUNCH, HIT); const k = easeOut(u);
    const p = V(lerp(onPan.x, CEIL_P.x, u), lerp(0.84, CEIL_P.y, k), lerp(0.5, CEIL_P.z, u));
    return { p, rx: u * Math.PI * 4, sc: V(1, 1, 1) };
  }
  if (t < DROP) {
    const u = seg(t, HIT, HIT + 0.25); const s = 1 + 0.35 * Math.sin(Math.PI * u) * (1 - u);
    let rx = 0; if (t > 5.75) rx = Math.sin((t - 5.75) * 30) * 0.08 * seg(t, 5.75, 6.0);
    return { p: CEIL_P.clone(), rx, sc: V(s, 1 / s, s) };
  }
  const pose = charPose(t);
  const headTop = V(0, (1.08 + 0.27 + 0.42) * pose.sqY + pose.y, 0.02);
  if (t < LAND) { const u = seg(t, DROP, LAND); const p = CEIL_P.clone().lerp(headTop, u * u); return { p, rx: u * 0.6, sc: V(1, 1, 1) }; }
  const u = seg(t, LAND, LAND + 0.2); const s = 1 + 0.3 * Math.sin(Math.PI * u);
  return { p: headTop, rx: 0.18, sc: V(1.25 * s, 0.8, 1.25 * s) };
}

// ---------- камера: три плани, рух у кожному кадрі ----------
function cameraAt(t) {
  let pos, tgt, roll, fov = 72;
  if (t < 1.45) { // A: наїзд + дуга, підкидання
    const u = ease(seg(t, 0, 1.45));
    pos = V(lerp(1.05, 0.55, u), lerp(1.5, 1.45, u), lerp(2.55, 1.95, u));
    tgt = V(lerp(0.05, 0.18, u), lerp(0.95, 1.25, ease(seg(t, 0.9, 1.45))), 0);
    roll = lerp(-0.035, 0.02, u);
  } else if (t < 3.0) { // B: стеля — камера вгорі, дивиться рівно (персонаж знизу, видно згори)
    const u = ease(seg(t, 1.45, 3.0));
    pos = V(lerp(0.75, 0.45, u), lerp(2.55, 2.62, u), lerp(1.35, 1.0, u));
    tgt = V(lerp(-0.05, 0.05, u), lerp(2.55, 2.62, u), 0.0);
    roll = lerp(0.03, -0.02, u); fov = 74;
  } else { // C: безперервний план — чекання, стрибок, падіння, фінал
    const u = ease(seg(t, 3.0, 5.8)), v = ease(seg(t, 5.8, 8.0));
    pos = V(lerp(-0.95, -0.4, u), 1.52, lerp(1.95, 1.7, u));
    tgt = V(lerp(0.15, 0.25, u), 1.18 + 0.1 * Math.sin(Math.PI * seg(t, 4.8, 5.3)), 0);
    pos.lerp(V(-0.15, 1.72, 1.4), v); tgt.lerp(V(0.08, 1.45, 0), v);
    roll = lerp(0.03, -0.025, u) + v * 0.04;
  }
  return { pos, tgt, roll, fov };
}

// ---------- пост-обробка ----------
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 2.0, aperture: 0.0016, maxblur: 0.0045 }); composer.addPass(bokeh);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.45, 0.93));
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c=texture2D(tDiffuse,vUv); vec3 col=c.rgb;
      float l=dot(col,vec3(0.299,0.587,0.114));
      col=mix(vec3(l),col,1.12);                                   // насиченість
      col=col+vec3(0.025,0.01,-0.02)*smoothstep(0.5,1.0,l)          // теплі світла
             +vec3(-0.015,0.0,0.02)*(1.0-smoothstep(0.0,0.35,l));   // холодні тіні
      vec2 d=vUv-0.5; col*=1.0-0.15*smoothstep(0.25,0.75,length(d*vec2(1.0,0.75)));
      gl_FragColor=vec4(clamp(col,0.0,1.0),1.0); }`,
}));

// ---------- субтитри ----------
const out = document.createElement('canvas'); out.width = W; out.height = H;
const octx = out.getContext('2d');
function drawSubs(t, frame) {
  let i = -1; for (let k = 0; k < SUBS.length; k++) if (SUBS[k][0] <= t) i = k;
  if (i < 0) return;
  const [t0, text, punch] = SUBS[i];
  const fs = Math.round(H * 0.032) * (punch && t - t0 < 6 / FPS ? 1.2 : 1);
  octx.font = `900 ${fs}px SubFont`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  octx.lineJoin = 'round'; octx.shadowColor = 'rgba(0,0,0,0.55)'; octx.shadowBlur = fs * 0.25; octx.shadowOffsetY = fs * 0.06;
  octx.lineWidth = fs * 0.24; octx.strokeStyle = '#000'; octx.strokeText(text.toUpperCase(), W / 2, H * 0.7);
  octx.shadowColor = 'transparent'; octx.fillStyle = '#fff'; octx.fillText(text.toUpperCase(), W / 2, H * 0.7);
}

// ---------- кадр ----------
function update(t) {
  const pose = charPose(t);
  char.position.set(0, pose.y, 0);
  charSquash.scale.set(1 / Math.sqrt(pose.sqY), pose.sqY, 1 / Math.sqrt(pose.sqY));
  charSquash.rotation.z = pose.tilt;
  head.rotation.x = pose.headUp;
  ao.scale.setScalar(1 - pose.y * 1.2); ao.material.opacity = 1 - pose.y * 2;

  const rh = rightHand(t), lh = leftHand(t);
  arms.forEach((A) => { const sp = V(A.s * 0.25, 0.68, 0.02); const hp = A.s > 0 ? rh : lh; A.sh.position.copy(sp); A.hand.position.copy(hp); limb(A.m, sp, hp); });
  legs.forEach((L, k) => { const hip = V(L.x, 0.32, 0); const foot = V(L.x * 1.15, 0.07 + (k === 1 ? pose.footTap : 0), 0.03); limb(L.m, hip, foot); L.shoe.position.set(foot.x, foot.y - 0.01, foot.z + 0.05); L.shoe.rotation.x = k === 1 ? -pose.footTap * 4 : 0; });

  // сковорідка в руці (у світових координатах)
  char.updateMatrixWorld(true);
  const rhW = arms[1].hand.getWorldPosition(new THREE.Vector3());
  pan.position.copy(rhW);
  let panTilt = 0; if (t < 3) panTilt = -0.35 * Math.sin(Math.PI * seg(t, 0.9, 1.15)); if (t > 4.75 && t < 5.45) panTilt = -0.5 * Math.sin(Math.PI * seg(t, 4.75, 5.45));
  pan.rotation.set(panTilt, 0, 0);

  const pc = pancakeAt(t, rhW);
  pancake.position.copy(pc.p); pancake.rotation.set(pc.rx, 0, 0); pancake.scale.copy(pc.sc);

  // борошняні пухи на ударах
  const burst = (tb) => t >= tb && t < tb + 0.6;
  const tb = burst(HIT) ? HIT : burst(LAND) ? LAND : null;
  puffs.forEach((P) => {
    if (tb === null) { P.m.visible = false; return; }
    const u = (t - tb) / 0.6; const c = tb === HIT ? CEIL_P : pancake.position;
    P.m.visible = true; P.m.position.copy(c).addScaledVector(P.dir, P.sp * 0.45 * easeOut(u)); if (tb === HIT) P.m.position.y = Math.min(P.m.position.y, RH - 0.02);
    P.m.scale.setScalar(P.sz * (0.6 + u)); P.m.material.opacity = 0.85 * (1 - u);
  });

  // піт
  sweat.visible = (t > 4.4 && t < 4.8) || (t > 6.3 && t < 6.6);
  const st = t > 6 ? t - 6.3 : t - 4.4; sweat.position.set(0.3, 0.12 - st * 0.25, 0.12);

  // лампа гойдається після удару об стелю
  const sw = t > HIT ? 0.16 * Math.exp(-(t - HIT) * 0.9) * Math.sin((t - HIT) * 5.5) : 0;
  lampSwing.rotation.z = sw; lampSwing.rotation.x = sw * 0.4;
  lamp.updateMatrixWorld(true);
  const bulbW = lampSwing.localToWorld(V(0, -0.52, 0));
  keyLight.position.copy(bulbW); keyLight.target.position.set(0.1, 0.4, 0.1);
  bounce.position.copy(bulbW).add(V(0, 0.25, 0));
  const flick = 1 + 0.03 * Math.sin(t * 37);
  keyLight.intensity = 11 * flick;

  // табло й годинник: цифра = слово
  drawBoard(t < 3.85 ? 0 : t < 4.35 ? 1 : t < 4.8 ? 2 : 10);
  const spin = clamp((t - 3.85) / (5.3 - 3.85), 0, 1);
  clockHand.rotation.z = -(0.4 + spin * Math.PI * 2 * 3);

  // вираз
  applyExpr(exprAt(t), t);

  // камера
  const C = cameraAt(t);
  camera.fov = C.fov; camera.updateProjectionMatrix();
  camera.position.copy(C.pos); camera.up.set(0, 1, 0); camera.lookAt(C.tgt); camera.rotateZ(C.roll);
  bokeh.uniforms.focus.value = C.pos.distanceTo(t >= 1.45 && t < 3.0 ? pancake.position : head.getWorldPosition(new THREE.Vector3()));
}

window.renderFrame = (i) => {
  const t = i / FPS;
  update(t);
  composer.render();
  octx.drawImage(renderer.domElement, 0, 0);
  drawSubs(t, i);
  return out.toDataURL('image/jpeg', 0.94);
};
window.DURATION = DUR; window.FPS = FPS;
document.fonts.load('900 40px SubFont').then(() => { window.ready = true; });
