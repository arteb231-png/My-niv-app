// «Хто хотів миру» — the scene. Follows style/STYLE.md; camera is always at the character's eye level or slightly above (§5.1).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawCharacter, MYRO, GEN_G, GEN_O, SOLD_G, SOLD_O, TOWNS } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL } from './timeline.js';

await Promise.all(['900', '800', '700'].map(w => document.fonts.load(`${w} 60px Inter`)));
const P = new URLSearchParams(location.search);
const W = +(P.get('w') || 1080), H = +(P.get('h') || 1920);

// ---------- helpers ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.min(1, Math.max(0, t));
const smooth = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
const move = t => 0.65 * t + 0.35 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); // never a dead stop (§5)
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
function mesh(geo, mat, parent, pos, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat); if (pos) m.position.copy(pos); m.castShadow = cast; m.receiveShadow = receive; if (parent) parent.add(m); return m;
}
function noisy(geo, amp, f = 1) { // lumpy organic surfaces
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + amp * (Math.sin(x * 2.1 * f + y * 1.3 * f) * 0.6 + Math.sin(z * 2.7 * f - y * 1.9 * f) * 0.4); p.setXYZ(i, x * n, y * n, z * n); }
  geo.computeVertexNormals(); return geo;
}
function label(text, { w = 512, h = 128, bg = '#1b1f24', fg = '#ffffff', font = 900, size = 0.62, border } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = h * 0.07; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.1 > 0 ? h - h * 0.1 : h); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = h * size; g.font = `${font} ${fs}px Inter`;
    while (g.measureText(text).width > w * 0.9) { fs -= 2; g.font = `${font} ${fs}px Inter`; }
    g.fillText(text, w / 2, h / 2 + fs * 0.05);
  });
}

// ---------- renderer / post ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, W / H, 0.05, 600);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4;
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.4, 1.6));
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 0.16 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; d.x*=.75; float v=1.-amount*smoothstep(.2,.75,length(d)*1.4); gl_FragColor=vec4(c.rgb*v,c.a); }',
}));

// ---------- character cards (STYLE §2) ----------
const cardNormal = canvasTex(128, 4, (g, w) => { for (let x = 0; x < w; x++) { const nx = (x / (w - 1) - 0.5) * 1.1, nz = Math.sqrt(1 - nx * nx * 0.9); g.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},128,${Math.round((nz * 0.5 + 0.5) * 255)})`; g.fillRect(x, 0, 1, 4); } }, false);
const contactTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(10,8,8,0.7)'); gr.addColorStop(1, 'rgba(10,8,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const texCache = new Map();
function charTex(o) { const k = JSON.stringify(o); if (!texCache.has(k)) { const t = new THREE.CanvasTexture(drawCharacter(o)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(k, t); } return texCache.get(k); }
const CARD_H = 2.3, CARD_W = CARD_H / 2, FOOT = CARD_H * 0.024;
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H); cardGeo.translate(0, CARD_H / 2 - FOOT, 0);
const px2local = (x, y) => V((x - 256) / 512 * CARD_W, CARD_H - FOOT - y / 1024 * CARD_H, 0);
const cards = [];
class Card {
  constructor(opts, parent, { shadow = true } = {}) {
    this.base = opts; this.opts = opts;
    this.mat = new THREE.MeshStandardMaterial({ map: charTex(opts), normalMap: cardNormal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.castShadow = shadow;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.mat.map, alphaTest: 0.5 });
    this.group = new THREE.Group(); this.group.add(this.mesh);
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
    this.contact.rotation.x = -Math.PI / 2; this.contact.position.y = 0.008; this.group.add(this.contact);
    parent.add(this.group); cards.push(this);
  }
  set(o) { this.opts = { ...this.base, ...o }; const t = charTex(this.opts); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } return this; }
  reset() { this.set({}); this.group.visible = false; this.group.scale.setScalar(this.scale0 || 1); this.mesh.position.set(0, 0, 0); this.mesh.scale.set(1, 1, 1); this.lie = 0; this.tilt = 0; this.flip = false; this.contact.visible = true; }
  at(x, y, z) { this.group.position.set(x, y, z); this.group.visible = true; return this; }
}
function billboard(card, cam) {
  const p = card.group.getWorldPosition(new THREE.Vector3());
  const parentQ = card.group.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(card.group.quaternion);
  const want = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(cam.x - p.x, cam.z - p.z));
  if (card.tilt) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), card.tilt));
  if (card.lie) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -card.lie * Math.PI / 2));
  card.mesh.quaternion.copy(parentQ.invert().multiply(want)); card.mesh.scale.x = Math.abs(card.mesh.scale.x) * (card.flip ? -1 : 1);
}

// ================= THE DIVIDED TOWN =================
// The river runs along z (|x| < 7). Left bank (x < 0) = the green side, right bank (x > 0) = the orange side.
const WATER = -3.0, RIV = 7;
const dummy = new THREE.Object3D();
const town = new THREE.Group(); scene.add(town);
const groundTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#7b7a5e'; g.fillRect(0, 0, w, h); const r = rng(12);
  for (let i = 0; i < 2600; i++) { const v = 90 + r() * 40; g.fillStyle = `rgba(${v},${v - 4},${v - 30},${r() * 0.22})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); }
  for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${r() < .5 ? 96 : 70},${r() < .5 ? 110 : 90},60,0.5)`; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 8); g.stroke(); }
  for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, rr = 14 + r() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(40,34,28,0.75)'); gr.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
});
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(10, 22);
const stoneTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#8d8a82'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6c6962'; g.lineWidth = 5; const r = rng(3);
  for (let y = 0; y < h; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 42) % 2 * 40; x < w; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 42); g.stroke(); } }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,58,50,${r() * 0.2})`; g.fillRect(r() * w, r() * h, 6, 6); } });
stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
const stoneMat = (rx, ry) => { const t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
for (const s of [-1, 1]) {
  const bank = mesh(new THREE.BoxGeometry(73, 6, 160), [stoneMat(40, 3), stoneMat(40, 3), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }), std(0x555555), stoneMat(30, 3), stoneMat(30, 3)], town, V(s * (RIV + 36.5), -3, 0));
  bank.castShadow = false;
  // embankment edge stones
  mesh(new THREE.BoxGeometry(0.5, 0.25, 160), std(0x9a968c), town, V(s * (RIV + 0.25), 0.12, 0));
}
mesh(new THREE.BoxGeometry(2 * RIV, 1, 160), std(0x3a3a36), town, V(0, WATER - 2.5, 0), { cast: false });
// water: flowing ripple texture toward +z
const waterTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4d6466'; g.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 220; i++) { g.strokeStyle = `rgba(${r() < .5 ? 160 : 40},${r() < .5 ? 190 : 70},${r() < .5 ? 190 : 75},${0.15 + r() * 0.25})`; g.lineWidth = 2 + r() * 3; const x = r() * w, y = r() * h, l = 20 + r() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + 6, x + l, y); g.stroke(); } });
waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(3, 30);
const water = mesh(new THREE.PlaneGeometry(2 * RIV, 160), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.35, color: 0xb8c8c8 }), town, V(0, WATER, 0), { cast: false });
water.rotation.x = -Math.PI / 2;
// the bridge: stone deck, two piers, arch rings, railings, lamps
const bridge = new THREE.Group(); town.add(bridge);
const deckTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#9b958a'; g.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < h; y += 26) for (let x = (y / 26) % 2 * 18; x < w; x += 36) { { const v = 128 + r() * 34; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; } g.beginPath(); g.ellipse(x, y + 13, 15, 10, 0, 0, 7); g.fill(); } });
deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(9, 2);
mesh(new THREE.BoxGeometry(18.6, 0.5, 3.4), [stoneMat(9, 1), stoneMat(9, 1), new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.9 }), stoneMat(9, 1), stoneMat(9, 1), stoneMat(9, 1)], bridge, V(0, -0.19, 0));
for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(1.0, 3.0, 3.6), stoneMat(1, 2), bridge, V(s * 3.3, WATER + 1.3, 0));
for (const z of [-1.71, 1.71]) {
  const a = mesh(new THREE.TorusGeometry(2.8, 0.22, 8, 40, Math.PI), stoneMat(4, 1), bridge, V(0, WATER + 0.1, z)); a.scale.y = 0.95;
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(1.6, 0.2, 8, 30, Math.PI), stoneMat(3, 1), bridge, V(s * 5.4, WATER + 0.9, z));
  for (let x = -9; x <= 9.01; x += 0.75) mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 8), std(0x3b3d40, { metalness: 0.6, roughness: 0.45 }), bridge, V(x, 0.53, z * 0.95));
  mesh(new THREE.BoxGeometry(18.2, 0.08, 0.1), std(0x3b3d40, { metalness: 0.6, roughness: 0.45 }), bridge, V(0, 1.02, z * 0.95));
}
// sandbar under the middle span (the night meeting place)
mesh(noisy(new THREE.CylinderGeometry(2.4, 2.8, 0.4, 24), 0.06, 1.2), std(0x6f6656, { roughness: 1 }), bridge, V(0, WATER - 0.1, 0.4)).scale.z = 1.6;
const SAND = WATER + 0.1;
const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd88a, emissiveIntensity: 0 });
const bridgeLamps = [];
for (const [x, z] of [[-8.6, 1.62], [8.6, -1.62]]) {
  const g = new THREE.Group(); g.position.set(x, 0, z); bridge.add(g);
  mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.0, 10), std(0x2b2d30, { metalness: 0.6 }), g, V(0, 1.5, 0));
  mesh(new THREE.BoxGeometry(0.3, 0.38, 0.3), std(0x2b2d30, { metalness: 0.6 }), g, V(0, 3.1, 0));
  mesh(new THREE.SphereGeometry(0.13, 14, 10), lampMat, g, V(0, 3.05, 0), { cast: false });
  const L = new THREE.PointLight(0xffc878, 0, 12, 1.6); L.position.set(0, 2.9, 0); g.add(L); bridgeLamps.push(L);
}
// checkpoints: striped barriers that lift
const stripes = (c) => canvasTex(256, 32, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : c; g.fillRect(i * w / 8, 0, w / 8, h); } });
const barriers = {};
for (const [s, c] of [[-1, '#4c7a36'], [1, '#d0702a']]) {
  const post = mesh(new THREE.BoxGeometry(0.25, 1.1, 0.25), std(0x5a5a55), town, V(s * 9.7, 0.55, -1.55));
  const piv = new THREE.Group(); piv.position.set(s * 9.7, 1.0, -1.55); town.add(piv);
  mesh(new THREE.BoxGeometry(0.1, 0.1, 3.1), new THREE.MeshStandardMaterial({ map: stripes(c), roughness: 0.6 }), piv, V(0, 0, 1.55));
  barriers[s] = piv;
}
// sandbag walls, barbed wire, flags
const bagGeo = noisy(new THREE.SphereGeometry(0.32, 12, 8), 0.05, 3); bagGeo.scale(1.3, 0.55, 0.8);
const bagMat = std(0xa69872, { roughness: 1 });
{ const pos = []; for (const s of [-1, 1]) for (const [z0, z1] of [[-22, -4.6], [7.6, 22]]) for (let z = z0; z < z1; z += 0.78) for (let k = 0; k < 3; k++) pos.push([s * 10.8, 0.14 + k * 0.3, z + (k % 2) * 0.38]);
  const im = new THREE.InstancedMesh(bagGeo, bagMat, pos.length); im.castShadow = im.receiveShadow = true; const r = rng(4);
  pos.forEach((p, i) => { dummy.position.set(...p); dummy.rotation.set(0, Math.PI / 2 + (r() - 0.5) * 0.3, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); town.add(im); }
const wireMat = std(0x4a4a48, { metalness: 0.6 });
for (const s of [-1, 1]) for (const [z0, z1] of [[-22, -4.4], [7.4, 22]]) { for (let z = z0; z <= z1; z += 2.4) { const p = mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.0, 6), std(0x6b4a2f), town, V(s * 8.0, 0.5, z)); p.rotation.z = s * 0.15; }
  for (const y of [0.35, 0.65, 0.92]) { const w = mesh(new THREE.CylinderGeometry(0.012, 0.012, z1 - z0, 4), wireMat, town, V(s * 8.0, y, (z0 + z1) / 2), { cast: false }); w.rotation.x = Math.PI / 2; } }
const flags = [];
for (const [s, c] of [[-1, 0x4c7a36], [1, 0xd0702a]]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 8), std(0xb0b0b0, { metalness: 0.7 }), town, V(s * 11.6, 3, -3.2));
  const f = mesh(new THREE.PlaneGeometry(1.8, 1.1, 12, 1), std(c, { side: THREE.DoubleSide, roughness: 0.7 }), town, V(s * 11.6 + 0.92, 5.4, -3.2)); f.userData.base = f.geometry.attributes.position.array.slice(); flags.push(f); }
// houses on both banks — tired pastel walls, dark windows, some ruined
const winTex = (lit) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let y = 30; y < h - 30; y += 76) for (let x = 30; x < w - 20; x += 76) { g.fillStyle = lit && ((x + y) % 3 === 0) ? '#ffd27a' : '#2e3238'; g.fillRect(x, y, 40, 50); } });
const winDay = winTex(false), winNight = winTex(true); winDay.wrapS = winDay.wrapT = winNight.wrapS = winNight.wrapT = THREE.RepeatWrapping;
const houseMats = []; const houseCols = [0xd8c7a0, 0xb9c4c0, 0xd9a98c, 0xc8b8d0, 0xe0d6b8, 0xa9b89a];
{ const r = rng(77);
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) {
    const x = s * (20 + (i % 4) * 6.5 + r() * 2), z = -34 + Math.floor(i / 4) * 17 + r() * 4; if (Math.abs(z + 7) < 6 && Math.abs(x) < 24) continue;
    const ww = 4 + r() * 2, d = 4 + r() * 2, hh = 3.5 + Math.floor(r() * 3) * 2.6, ruined = r() < 0.35;
    const m = new THREE.MeshStandardMaterial({ color: houseCols[Math.floor(r() * 6)], map: winDay, emissive: 0x000000, emissiveMap: winNight, emissiveIntensity: 0, roughness: 0.9 }); m.map = winDay.clone(); m.map.needsUpdate = true; m.map.repeat.set(Math.round(ww / 2), Math.round(hh / 2.6)); m.emissiveMap = winNight.clone(); m.emissiveMap.needsUpdate = true; m.emissiveMap.repeat.copy(m.map.repeat); houseMats.push(m);
    const h = mesh(new THREE.BoxGeometry(ww, ruined ? hh * 0.6 : hh, d), m, town, V(x, (ruined ? hh * 0.6 : hh) / 2, z));
    if (ruined) { for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(ww / 4, r() * hh * 0.4, d * 0.9), m, town, V(x - ww / 2 + ww / 8 + k * ww / 4, hh * 0.6 + r() * 0.5, z)); mesh(new THREE.DodecahedronGeometry(0.9), std(0x8a8072), town, V(x + 2.5, 0.3, z + 2)).scale.y = 0.5; }
    else { const roof = mesh(new THREE.ConeGeometry(Math.max(ww, d) * 0.75, 2, 4), std(0x8a4a3a, { roughness: 0.8 }), town, V(x, hh + 1, z)); roof.rotation.y = Math.PI / 4; }
  } }
// craters + smoke columns
for (const [x, z, rr] of [[-14, 9, 1.6], [13, -14, 2.0], [-22, -18, 1.4], [16, 16, 1.7], [24, 2, 1.2], [-25, 6, 1.8]]) { const c = mesh(new THREE.CircleGeometry(rr, 24), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }), town, V(x, 0.01, z), { cast: false }); c.rotation.x = -Math.PI / 2; c.scale.set(2.2, 2.2, 1); }
const smokeMat = new THREE.MeshStandardMaterial({ color: 0x4e4c4a, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false });
const smokeCols = [];
for (const [x, z] of [[-38, -40], [34, -46], [46, 10], [-50, 18], [12, -70]]) { const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(blobGeo(), smokeMat); g.add(m); } smokeCols.push(g); }
function blobGeo() { return blobGeoCache || (blobGeoCache = noisy(new THREE.SphereGeometry(1, 18, 12), 0.06, 1.5)); }
var blobGeoCache;
// HQ tents with tables, phones, lanterns
const tentT = (c) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 30, 12 + r() * 20, r() * 3, 0, 7); g.fill(); } });
const mapTex = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7aa0b0'; g.fillRect(w * 0.44, 0, w * 0.12, h); g.fillStyle = '#9a958a'; g.fillRect(w * 0.38, h * 0.45, w * 0.24, 22);
  g.lineWidth = 8; g.strokeStyle = '#4c7a36'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.3, 40 + i * 70); g.lineTo(w * 0.5, 60 + i * 70); g.stroke(); } g.strokeStyle = '#d0702a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(w * 0.7, 50 + i * 70); g.lineTo(w * 0.5, 70 + i * 70); g.stroke(); } });
const HQ = {};
const lanterns = [];
for (const [s, c] of [[-1, '#5f6f45'], [1, '#9a6a44']]) {
  const g = new THREE.Group(); g.position.set(s * 17.6, 0, -7); town.add(g); HQ[s] = g;
  const tent = mesh(new THREE.BoxGeometry(4.0, 3.2, 3.2), new THREE.MeshStandardMaterial({ map: tentT(c), roughness: 0.95 }), g, V(0, 0, 0)); tent.rotation.x = Math.PI / 4;
  mesh(new THREE.PlaneGeometry(1.6, 1.5), std(0x1d1a16), g, V(-s * 2.01, 0.75, 0), { cast: false }).rotation.y = -s * Math.PI / 2;
  const table = new THREE.Group(); table.position.set(-s * 3.9, 0, -0.5); g.add(table);
  mesh(new THREE.BoxGeometry(1.3, 0.06, 0.9), std(0x6b4a2f), table, V(0, 0.9, 0)); for (const [tx, tz] of [[-0.55, -0.38], [0.55, -0.38], [-0.55, 0.38], [0.55, 0.38]]) mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), std(0x5a3d26), table, V(tx, 0.45, tz));
  mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.9 }), table, V(-0.15, 0.935, 0.05), { cast: false }).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), std(0x3d4a36), table, V(0.42, 1.03, -0.2)); mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8).rotateZ(Math.PI / 2), std(0x1b1b1b), table, V(0.42, 1.16, -0.2));
  const ln = mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffb050, emissiveIntensity: 0 }), table, V(0.45, 1.05, 0.25));
  const L = new THREE.PointLight(0xffb060, 0, 7, 1.6); L.position.set(0.45, 1.3, 0.25); table.add(L); lanterns.push({ ln, L });
  HQ[s].userData.table = table;
}
// the single phone wire the generals strung across the river that night
const wire = (() => { const a = V(-13.7, 1.1, -7.8), b = V(13.7, 1.1, -7.8); const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30, x = lerp(a.x, b.x, t); pts.push(V(x, 1.1 + 1.2 * Math.sin(t * Math.PI) - (Math.abs(x) < RIV ? 0.6 * Math.cos(x / RIV * Math.PI / 2) : 0), -7.8)); }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.02, 5), std(0x111111), town, null, { cast: false }); })();
for (const s of [-1, 1]) for (const x of [9, 12.5]) mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), std(0x6b4a2f), town, V(s * x, 1.2, -7.8)).userData.wirePole = true;
const wirePoles = []; town.traverse(o => o.userData.wirePole && wirePoles.push(o));
// archive crates (left bank) and graves (right bank)
const archive = new THREE.Group(); archive.position.set(-19.4, 0, -12.2); town.add(archive);
{ const lab = label('АРХІВ · ЦІЛКОМ ТАЄМНО', { w: 512, h: 96, bg: '#c9a46a', fg: '#b3261e', font: 900 }); const crateM = [std(0xb48a54), std(0xb48a54), std(0xb48a54), std(0xb48a54), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.9 }), std(0xb48a54)];
  const r = rng(6); for (let i = 0; i < 11; i++) { const b = mesh(new THREE.BoxGeometry(1.1, 0.7, 0.8), crateM, archive, V((i % 4) * 1.15 - 1.7 + r() * 0.1, 0.35 + Math.floor(i / 4) * 0.71, r() * 0.2)); b.rotation.y = (r() - 0.5) * 0.15; }
  for (let i = 0; i < 6; i++) { const f = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.24), std(0xd9c79a), archive, V(-0.6 + i * 0.25, 2.18, 0.1 + (i % 2) * 0.1)); f.rotation.y = i; } }
const graves = new THREE.Group(); graves.position.set(14.6, 0, 13); town.add(graves);
{ const r = rng(13); for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const x = i * 1.4 + (r() - 0.5) * 0.2, z = j * 1.3 - 5;
    const b = mesh(new THREE.BoxGeometry(0.42, 0.62, 0.06), std(0x8a6a48, { roughness: 0.95 }), graves, V(x, 0.31, z)); b.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.2; b.rotation.z = (r() - 0.5) * 0.1;
    mesh(new THREE.BoxGeometry(0.5, 0.12, 1.0), std(0x5e4a36, { roughness: 1 }), graves, V(x + 0.55, 0.06, z)).castShadow = false; } }
// podiums for the accusations
const podiums = {};
for (const [s, c] of [[-1, '#4c7a36'], [1, '#d0702a']]) { const g = new THREE.Group(); g.position.set(s * 12.2, 0, 4.0); town.add(g); podiums[s] = g;
  mesh(new THREE.BoxGeometry(0.9, 1.05, 0.6), std(0x3a3a3c), g, V(-s * 0.75, 0.52, 0.5));
  mesh(new THREE.PlaneGeometry(0.8, 0.5), std(new THREE.Color(c)), g, V(-s * 0.75, 0.6, 0.81), { cast: false });
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), std(0x222222), g, V(-s * 0.75, 1.26, 0.45)).rotation.x = 0.4;
  mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0x222222), g, V(-s * 0.75, 1.48, 0.55)); }
// mailbox at the left end of the bridge
const mailbox = new THREE.Group(); mailbox.position.set(-10.1, 0, 2.6); town.add(mailbox);
const mailRed = std(0xc8372d, { roughness: 0.45, metalness: 0.2 });
{ mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.8, 8), std(0x2b2d30), mailbox, V(0, 0.4, 0)); mesh(new THREE.BoxGeometry(0.6, 0.75, 0.45), mailRed, mailbox, V(0, 1.15, 0));
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), mailRed, mailbox, V(0, 1.52, 0));
  mesh(new THREE.BoxGeometry(0.36, 0.05, 0.02), std(0x111111), mailbox, V(0, 1.34, 0.23), { cast: false });
  mesh(new THREE.PlaneGeometry(0.46, 0.16), new THREE.MeshStandardMaterial({ map: label('ПОШТА', { bg: '#c8372d', fg: '#ffffff' }) }), mailbox, V(0, 1.12, 0.231), { cast: false });
  const stuck = []; for (let i = 0; i < 3; i++) { const e = mesh(new THREE.PlaneGeometry(0.24, 0.16), undefined, mailbox, V(-0.08 + i * 0.07, 1.36, 0.24 + i * 0.003), { cast: false }); e.rotation.z = (i - 1) * 0.25; stuck.push(e); } mailbox.userData.stuck = stuck; }
// envelopes and the treaty
const envTex = canvasTex(256, 170, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1d17'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(4, 4); g.lineTo(w / 2, h * 0.58); g.lineTo(w - 4, 4); g.stroke(); g.fillStyle = '#d94a3a'; g.fillRect(w - 56, 18, 36, 40); });
const envMat = new THREE.MeshStandardMaterial({ map: envTex, side: THREE.DoubleSide, roughness: 0.9 });
mailbox.userData.stuck.forEach(e => (e.material = envMat));
const envelopes = Array.from({ length: 22 }, () => { const e = mesh(new THREE.PlaneGeometry(0.26, 0.17), envMat, scene, V(0, 0, 0)); e.visible = false; return e; });
const treatyTex = canvasTex(640, 860, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a24a'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
  g.fillStyle = '#2a1d17'; g.textAlign = 'center'; g.font = '900 78px Inter'; g.fillText('ПЕРЕМИР’Я', w / 2, 150); g.fillStyle = '#6a6a6a'; for (let i = 0; i < 10; i++) g.fillRect(80, 220 + i * 40, w - 160 - (i % 3) * 60, 12);
  g.strokeStyle = '#2a1d17'; g.lineWidth = 5; for (const x of [90, 370]) { g.beginPath(); g.moveTo(x, 760); g.lineTo(x + 180, 760); g.stroke(); }
  g.fillStyle = '#4c7a36'; g.fillRect(90, 690, 40, 28); g.fillStyle = '#d0702a'; g.fillRect(370, 690, 40, 28); g.fillStyle = '#2a1d17'; g.font = '700 30px Inter'; g.fillText('підпис', 180, 800); g.fillText('підпис', 460, 800); });
const treatyMat = new THREE.MeshStandardMaterial({ map: treatyTex, roughness: 0.9, side: THREE.DoubleSide });
// the meeting table in the middle of the bridge
const meet = new THREE.Group(); town.add(meet);
const cloth = std(0xf4f1ea, { roughness: 0.85 });
{ mesh(new THREE.BoxGeometry(1.5, 0.05, 0.8), cloth, meet, V(0, 0.82, 0)); mesh(new THREE.BoxGeometry(1.52, 0.3, 0.82), cloth, meet, V(0, 0.68, 0)); for (const [tx, tz] of [[-0.65, -0.32], [0.65, -0.32], [-0.65, 0.32], [0.65, 0.32]]) mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), std(0x5a3d26), meet, V(tx, 0.27, tz));
  for (const s of [-1, 1]) { const ch = new THREE.Group(); ch.position.set(s * 1.05, 0, 0); meet.add(ch); const wood = std(0x6b4a2f); mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), wood, ch, V(0, 0.48, 0));
    for (const [cx, cz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) mesh(new THREE.BoxGeometry(0.04, 0.48, 0.04), wood, ch, V(cx, 0.24, cz));
    mesh(new THREE.BoxGeometry(0.05, 0.6, 0.46), wood, ch, V(s * 0.21, 0.8, 0));
    const fp = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), std(0x888888), meet, V(s * 0.6, 0.99, -0.28));
    mesh(new THREE.PlaneGeometry(0.16, 0.1), std(s < 0 ? 0x4c7a36 : 0xd0702a, { side: THREE.DoubleSide }), meet, V(s * 0.6 + 0.08, 1.08, -0.28)); }
  const paper = mesh(new THREE.PlaneGeometry(0.32, 0.43), treatyMat, meet, V(0, 0.847, 0.02), { cast: false }); paper.rotation.x = -Math.PI / 2;
  const pen = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8), std(0x1b1b1b, { metalness: 0.5 }), meet, V(0.22, 0.855, 0.06)); pen.rotation.set(Math.PI / 2, 0, 0.6); }
const floatPaper = mesh(new THREE.PlaneGeometry(0.42, 0.56), treatyMat, town, V(0, 0, 0), { cast: false }); floatPaper.visible = false;
// the bicycle
const bike = new THREE.Group(); town.add(bike);
{ const frameM = std(0x2f8f86, { metalness: 0.3, roughness: 0.4 }), tyre = std(0x1b1b1b);
  const wheels = [];
  for (const x of [-0.52, 0.52]) { const w = new THREE.Group(); w.position.set(x, 0.33, 0); bike.add(w); mesh(new THREE.TorusGeometry(0.31, 0.03, 8, 32), tyre, w); for (let k = 0; k < 6; k++) mesh(new THREE.BoxGeometry(0.008, 0.6, 0.008), std(0xb0b0b0, { metalness: 0.8 }), w).rotation.z = k * Math.PI / 6; wheels.push(w); }
  const bar = (a, b) => { const d = b.clone().sub(a); const m = mesh(new THREE.CylinderGeometry(0.022, 0.022, d.length(), 8), frameM, bike, a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const P0 = V(-0.52, 0.33, 0), P1 = V(-0.05, 0.36, 0), P2 = V(-0.15, 0.82, 0), P3 = V(0.38, 0.8, 0), P4 = V(0.52, 0.33, 0);
  bar(P0, P1); bar(P1, P2); bar(P2, P3); bar(P1, P3); bar(P0, P2); bar(P3, P4); bar(P3, V(0.42, 1.0, 0));
  mesh(new THREE.BoxGeometry(0.06, 0.03, 0.5), std(0x1b1b1b), bike, V(0.42, 1.0, 0)); mesh(new THREE.BoxGeometry(0.24, 0.05, 0.12), std(0x3a2a20), bike, V(-0.17, 0.86, 0));
  const basket = mesh(new THREE.BoxGeometry(0.32, 0.2, 0.36), std(0x9a7a4a), bike, V(0.6, 0.86, 0)); for (let i = 0; i < 3; i++) mesh(new THREE.PlaneGeometry(0.22, 0.15), envMat, bike, V(0.56 + i * 0.03, 0.98, -0.08 + i * 0.08), { cast: false }).rotation.y = Math.PI / 2;
  bike.userData.wheels = wheels; }
const satchel = mesh(new THREE.BoxGeometry(0.42, 0.34, 0.14), std(0x8a5a33), town, V(0, 0, 0)); satchel.visible = false;

// ---------- shells & explosions ----------
const shellMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, emissive: 0xff7a2a, emissiveIntensity: 1.2 });
const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const shells = Array.from({ length: 6 }, () => { const g = new THREE.Group(); scene.add(g);
  const s = mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8).rotateZ(Math.PI / 2), shellMat, g, V(0, 0, 0), { cast: false });
  const trail = mesh(new THREE.ConeGeometry(0.08, 1.4, 8, 1, true).rotateZ(Math.PI / 2).translate(-0.8, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }), g, V(0, 0, 0), { cast: false });
  const boom = mesh(new THREE.SphereGeometry(1, 16, 12), fireMat.clone(), scene, V(0, 0, 0), { cast: false });
  const smk = mesh(blobGeo(), new THREE.MeshStandardMaterial({ color: 0x3e3c3a, roughness: 1, transparent: true, depthWrite: false }), scene, V(0, 0, 0), { cast: false });
  const L = new THREE.PointLight(0xff8a3a, 0, 30, 1.5); scene.add(L);
  return { g, s, trail, boom, smk, L }; });
// a shell: from A to B, peak height, period (s), phase (0–1)
function runShells(list, tt) {
  shells.forEach((sh, i) => { const c = list[i]; sh.g.visible = sh.boom.visible = sh.smk.visible = false; sh.L.intensity = 0; if (!c) return;
    const p = ((tt / c.T) + c.ph) % 1, fly = 0.7;
    if (p < fly) { const k = p / fly; const pos = V(0, 0, 0).lerpVectors(c.A, c.B, k); pos.y += Math.sin(k * Math.PI) * c.h; sh.g.visible = true; sh.g.position.copy(pos);
      const k2 = Math.min(1, k + 0.01), pos2 = V(0, 0, 0).lerpVectors(c.A, c.B, k2); pos2.y += Math.sin(k2 * Math.PI) * c.h; sh.g.lookAt(pos2); sh.g.rotateY(-Math.PI / 2); }
    else { const k = (p - fly) / (1 - fly); sh.boom.visible = sh.smk.visible = true; sh.boom.position.copy(c.B).add(V(0, 0.6, 0)); sh.boom.scale.setScalar(0.5 + k * 2.4); sh.boom.material.opacity = Math.max(0, 1 - k * 1.6);
      sh.smk.position.copy(c.B).add(V(0, 0.8 + k * 2.5, 0)); sh.smk.scale.setScalar(0.8 + k * 2.2); sh.smk.material.opacity = 0.85 * (1 - k);
      sh.L.position.copy(c.B).add(V(0, 1.5, 0)); sh.L.intensity = 400 * Math.max(0, 1 - k * 2.5); }
  });
}
const SH = (ax, az, bx, bz, h, T, ph) => ({ A: V(ax, 0.5, az), B: V(bx, 0, bz), h, T, ph });
const BARRAGE = [SH(-24, -20, 18, -16, 9, 2.6, 0.1), SH(26, -30, -16, -12, 10, 2.9, 0.55), SH(-30, 6, 22, 9, 11, 3.3, 0.8), SH(28, 10, -20, 18, 8, 2.4, 0.35), SH(-20, -40, 30, -26, 12, 3.6, 0.65), SH(30, -8, -26, -4, 9, 3.1, 0.2)];

// ---------- cast ----------
const myro = new Card(MYRO, scene); myro.scale0 = 0.95;
const genG = new Card(GEN_G, scene), genO = new Card(GEN_O, scene); genG.scale0 = genO.scale0 = 1.04;
const soldG = SOLD_G.map(o => new Card(o, scene)), soldO = SOLD_O.map(o => new Card(o, scene));
const towns = TOWNS.map(o => new Card(o, scene));

// ---------- lights & moods ----------
const hemi = new THREE.HemisphereLight(0xd8e0e8, 0x5a5448, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b8, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); scene.add(sun, sun.target);
const underLamp = new THREE.PointLight(0xffb060, 0, 9, 1.4); scene.add(underLamp);
const lanternMesh = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 12), new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffb050, emissiveIntensity: 3 }), scene, V(0.05, SAND + 0.13, 1.25), { cast: false });
const grad = (stops) => canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const skyDay = grad([[0, '#7f95ad'], [0.55, '#c6c8c4'], [1, '#e2d2b0']]);
const skyNight = grad([[0, '#141d3c'], [0.6, '#2c3766'], [1, '#4a4f78']]);
const skyDawn = grad([[0, '#9aa8b8'], [0.6, '#d7dbe0'], [1, '#eae6dc']]);
function applyMood(m) {
  const night = m === 'night', dawn = m === 'dawn';
  scene.background = night ? skyNight : dawn ? skyDawn : skyDay;
  scene.fog = night ? new THREE.Fog(0x1f2846, 14, 70) : dawn ? new THREE.Fog(0xd2d6da, 4, 32) : new THREE.Fog(0xbdb8aa, 30, 120);
  hemi.color.set(night ? 0x6a7ab0 : dawn ? 0xdfe6ee : 0xd8e0e8); hemi.groundColor.set(night ? 0x1a1a28 : 0x5a5448); hemi.intensity = night ? 0.75 : dawn ? 1.3 : 1.05;
  sun.color.set(night ? 0x8fa6ff : dawn ? 0xe8eef8 : 0xffe2b8); sun.intensity = night ? 0.9 : dawn ? 1.1 : 2.4;
  sun.position.set(night ? 18 : -22, night ? 30 : 26, night ? -10 : 16); sun.target.position.set(0, 0, 0);
  bridgeLamps.forEach(L => (L.intensity = night ? 18 : 0)); lampMat.emissiveIntensity = night ? 4 : 0;
  lanterns.forEach(({ ln, L }) => { ln.material.emissiveIntensity = night ? 3 : 0; L.intensity = night ? 10 : 0; });
  houseMats.forEach(mt => { mt.emissive.set(night ? 0xffffff : 0x000000); mt.emissiveIntensity = night ? 0.9 : 0; });
  wire.visible = night; wirePoles.forEach(p => (p.visible = night));
  underLamp.intensity = 0; lanternMesh.visible = false;
  renderer.toneMappingExposure = night ? 1.15 : dawn ? 0.86 : 0.92;
}
const MOOD = id => (id.startsWith('N') || id === 'H1_night') ? 'night' : id === 'M1_bike' ? 'dawn' : 'day';

// ---------- camera ----------
function cam(from, to, tgtFrom, tgtTo, t, fov = 70) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
}
const bob = (n, ph = 0, a = 0.02) => Math.abs(Math.sin(n * 0.21 + ph)) * a;
const walkLegs = (n, k = 3) => ((n >> k) % 2 ? 'walk' : 'stand');
const EYE = 1.46; // card eye height at scale 1
// envelope layouts
function scatterEnvelopes(center, n, tt, { drift = false } = {}) {
  envelopes.forEach((e, i) => { if (i >= n) { e.visible = false; return; } const r = rng(i * 7 + 3); e.visible = true;
    if (drift && i % 2) { const z = center.z + 1.5 + r() * 6 + tt * (0.35 + r() * 0.2); e.position.set(center.x + (r() - 0.5) * 8, WATER + 0.02, z); e.rotation.set(-Math.PI / 2, 0, r() * 6 + tt * 0.2); }
    else { e.position.set(center.x + (r() - 0.5) * 2.6, center.y + 0.006 + i * 0.0005, center.z + (r() - 0.5) * 2.4); e.rotation.set(-Math.PI / 2, 0, r() * 6); } });
}

// ---------- shots ----------
const DECK = 0.06;
function setupShot(id, n, t) {
  applyMood(MOOD(id));
  cards.forEach(c => c.reset());
  bike.visible = true; bike.position.set(-10.9, 0, 3.4); bike.rotation.set(0, 0.3, 0); bike.userData.wheels.forEach(w => (w.rotation.z = 0));
  satchel.visible = false; floatPaper.visible = false; meet.visible = false; envelopes.forEach(e => (e.visible = false));
  barriers[-1].rotation.x = 0; barriers[1].rotation.x = 0; mailbox.userData.stuck.forEach(e => (e.visible = false)); mailRed.color.set(0xc8372d);
  const tt = n / FPS;
  runShells([], tt);
  scene.updateMatrixWorld(true);
  switch (id) {
    // ----- hook: the night handshake, then the woman who wanted peace -----
    case 'H1_night': case 'N3_shake': {
      underLamp.intensity = 14; underLamp.position.set(0.05, SAND + 0.6, 1.3); lanternMesh.visible = true;
      genG.at(-0.6, SAND, 0.5).set({ arms: 'shake', expr: 'smug' }); genO.at(0.6, SAND, 0.5).set({ arms: 'shake', expr: 'smug' }); genO.flip = true;
      const shake = Math.sin(n * 0.9) * 0.02; genG.mesh.position.y = shake; genO.mesh.position.y = shake;
      const e = SAND + EYE * 1.04;
      if (id === 'H1_night') cam(V(0.9, e + 0.15, 5.2), V(0.5, e + 0.1, 4.0), V(0, e - 0.35, 0.5), V(0, e - 0.3, 0.5), t, 66);
      else cam(V(0.35, e - 0.05, 2.5), V(0.2, e - 0.08, 2.2), V(0, SAND + 1.05, 0.5), V(0, SAND + 1.05, 0.5), t, 58);
      break; }
    case 'H2_myro': {
      runShells(BARRAGE, tt + 1.2);
      myro.at(-2.0, DECK, 0.3).set({ arms: 'letter', expr: 'smile' }); myro.mesh.position.y = bob(n, 0, 0.012);
      bike.position.set(-2.4, DECK, -0.55); bike.rotation.set(0, 0, 0);
      cam(V(-1.05, DECK + 1.62, 2.5), V(-1.3, DECK + 1.58, 2.0), V(-2.0, DECK + 1.35, 0.3), V(-2.0, DECK + 1.38, 0.3), t, 64); break; }
    // ----- the divided town -----
    case 'A1_river': {
      soldG.forEach((c, i) => c.at(-10.2 - i * 0.6, 0, -0.8 + i * 1.3)); soldO.forEach((c, i) => c.at(10.2 + i * 0.6, 0, -0.8 + i * 1.3));
      cam(V(3.0, 4.2, 26), V(1.2, 3.6, 21.5), V(0, 0.5, 0), V(0, 0.6, -2), t, 62); break; }
    case 'A2_shells': {
      runShells(BARRAGE, tt);
      soldG[0].at(-11.3, 0, -5.0).set({ expr: 'worried' }); soldG[1].at(-11.6, 0, -7.4).set({ expr: 'worried' }); soldG[2].at(-11.2, 0, -9.6).set({ expr: 'shock' });
      cam(V(-13.6, 1.85, -3.2), V(-13.0, 1.8, -4.0), V(-4, 2.8, -12), V(-2, 3.2, -13), t, 70); break; }
    case 'A3_walk': {
      runShells(BARRAGE, tt);
      const x = lerp(-7.2, -1.4, t);
      myro.at(x, DECK, 0.25).set({ arms: 'bike', legs: walkLegs(n, 2), expr: 'smile' }); myro.mesh.position.y = bob(n * 1.4, 0, 0.03);
      bike.position.set(x + 0.15, DECK, -0.25); bike.rotation.set(0, 0, 0); bike.userData.wheels.forEach(w => (w.rotation.z = -x / 0.31));
      soldG[0].at(-10.4, 0, -0.6); soldO[0].at(10.4, 0, -0.4);
      cam(V(x + 0.7, 1.62, 3.5), V(x + 0.9, 1.6, 3.3), V(x + 0.3, 1.15, 0), V(x + 0.5, 1.15, 0), t, 64); break; }
    case 'A4_name': {
      myro.at(-0.6, DECK, 0.25).set({ arms: 'wave', expr: 'happy' }); myro.mesh.position.y = bob(n, 0, 0.02);
      bike.position.set(-0.75, DECK, -0.4); bike.rotation.set(0, 0, 0);
      cam(V(0.35, DECK + 1.6, 2.3), V(0.2, DECK + 1.58, 1.95), V(-0.6, DECK + 1.36, 0.25), V(-0.6, DECK + 1.38, 0.25), t, 64); break; }
    // ----- letters -----
    case 'B1_deliver': {
      myro.at(-10.95, 0, 0.45).set({ arms: 'envelope', expr: 'smile' }); soldG[0].at(-9.95, 0, 0.1).set({ arms: 'letter', expr: t > 0.3 ? 'happy' : 'neutral' });
      barriers[-1].rotation.x = -1.2;
      cam(V(-8.3, 1.78, 2.7), V(-8.6, 1.74, 2.35), V(-10.45, 1.35, 0.25), V(-10.45, 1.37, 0.25), t, 64); break; }
    case 'B2_write': {
      myro.at(-10.85, 0, 2.95).set({ arms: 'write', expr: 'smile' }); myro.mesh.position.y = bob(n * 0.5, 0, 0.01);
      bike.position.set(-11.6, 0, 2.3); bike.rotation.set(0, 0.5, 0);
      cam(V(-9.0, 1.72, 5.4), V(-9.4, 1.68, 4.9), V(-10.5, 1.25, 2.8), V(-10.55, 1.28, 2.8), t, 64); break; }
    case 'B3_letter': {
      const tb = HQ[-1].userData.table; const p = tb.localToWorld(V(-0.15, 0.94, 0.05));
      letterQuad.visible = true; letterQuad.position.copy(p).add(V(0.02, 0.004, 0)); letterQuad.rotation.set(-Math.PI / 2, 0, -0.08);
      cam(p.clone().add(V(0.05, 0.95, 0.55)), p.clone().add(V(0.02, 0.82, 0.42)), p.clone().add(V(0.02, 0, 0.02)), p.clone().add(V(0.02, 0, 0.0)), t, 52); break; }
    case 'B4_laugh': case 'N1_phoneG': {
      const night = id === 'N1_phoneG';
      genG.at(-14.6, 0, -7.9).set(night ? { arms: 'receiver', expr: 'smug' } : { arms: 'letter', expr: 'happy' });
      genG.mesh.position.y = night ? 0 : Math.abs(Math.sin(n * 0.55)) * 0.06; genG.tilt = night ? 0 : Math.sin(n * 0.55) * 0.04;
      if (!night) soldG[1].at(-15.6, 0, -5.6).set({ expr: 'smile' });
      cam(V(-10.6, 1.85, -5.6), V(-11.1, 1.8, -6.0), V(-14.6, 1.4, -7.8), V(-14.6, 1.43, -7.8), t, 62); break; }
    case 'B5_read': case 'N2_phoneO': {
      const night = id === 'N2_phoneO';
      genO.at(14.6, 0, -7.9).set(night ? { arms: 'receiver', expr: 'smug' } : { arms: 'letter', expr: 'neutral', glasses: true });
      genO.flip = night;
      cam(V(10.6, 1.85, -5.6), V(11.1, 1.8, -6.0), V(14.6, 1.4, -7.8), V(14.6, 1.43, -7.8), t, 62); break; }
    case 'B6_reply': {
      genG.at(-14.6, 0, -7.9).set({ arms: 'write', expr: 'determined' }); myro.at(-13.4, 0, -6.4).set({ arms: 'down', expr: 'smile' });
      bike.position.set(-14.6, 0, -5.0); bike.rotation.set(0, 0.2, 0);
      cam(V(-10.4, 1.78, -4.6), V(-10.8, 1.75, -5.0), V(-14.0, 1.35, -7.2), V(-14.0, 1.38, -7.2), t, 64); break; }
    // ----- the meeting -----
    case 'C1_agree': {
      myro.at(0, DECK, 0.3).set({ arms: 'up', expr: 'happy', legs: 'jump' }); const hop = Math.abs(Math.sin(t * Math.PI * 3.2)); myro.mesh.position.y = hop * 0.3; myro.contact.scale.setScalar(1 - hop * 0.3);
      if (hop < 0.15) myro.set({ legs: 'stand' });
      barriers[-1].rotation.x = barriers[1].rotation.x = -1.2;
      bike.position.set(-1.4, DECK, -0.6); bike.rotation.set(0, 0, 0);
      cam(V(1.3, DECK + 1.68, 3.4), V(0.9, DECK + 1.66, 2.9), V(0, DECK + 1.3, 0.3), V(0, DECK + 1.34, 0.3), t, 66); break; }
    case 'C2_bridge': {
      meet.visible = true; meet.position.set(0, DECK, 0);
      const k = move(t); genG.at(lerp(-3.9, -1.9, k), DECK, 0.05).set({ arms: 'down', legs: walkLegs(n, 2), expr: 'smug' }); genO.at(lerp(3.9, 1.9, k), DECK, 0.05).set({ arms: 'down', legs: walkLegs(n + 4, 2), expr: 'smug' });
      genG.mesh.position.y = bob(n * 1.3, 0, 0.03); genO.mesh.position.y = bob(n * 1.3, 1.5, 0.03);
      barriers[-1].rotation.x = barriers[1].rotation.x = -1.2;
      cam(V(0.2, 2.0, 11.0), V(0.1, 1.9, 9.6), V(0, 1.15, 0), V(0, 1.15, 0), t, 66); break; }
    case 'C3_table': {
      meet.visible = true; meet.position.set(0, DECK, 0);
      genG.at(-1.25, DECK, -0.25).set({ arms: 'hips', expr: 'smug' }); genO.at(1.25, DECK, -0.25).set({ arms: 'hips', expr: 'smug' }); genO.flip = true;
      cam(V(-0.3, DECK + 1.72, 3.4), V(0.1, DECK + 1.66, 2.8), V(-0.1, DECK + 1.1, -0.1), V(0.0, DECK + 1.05, -0.1), t, 64); break; }
    case 'C4_sign': {
      meet.visible = true; meet.position.set(0, DECK, 0);
      genG.at(-1.25, DECK, -0.25).set({ arms: 'hips', expr: 'smug' }); genO.at(1.25, DECK, -0.25).set({ arms: 'hips', expr: 'smug' }); genO.flip = true;
      myro.at(0.05, DECK, -0.75).set({ arms: 'up', expr: 'happy' }); myro.mesh.position.y = bob(n, 0, 0.03);
      cam(V(0.25, DECK + 1.68, 4.3), V(0.15, DECK + 1.64, 3.8), V(0, DECK + 1.2, -0.3), V(0, DECK + 1.25, -0.3), t, 64); break; }
    // ----- the same thought -----
    case 'D1_think': {
      meet.visible = true; meet.position.set(0, DECK, 0);
      const worried = t > 0.22;
      genG.at(-1.25, DECK, -0.25).set({ arms: worried ? 'down' : 'hips', expr: worried ? 'worried' : 'smug' }); genO.at(1.25, DECK, -0.25).set({ arms: worried ? 'down' : 'hips', expr: worried ? 'worried' : 'smug' }); genO.flip = true;
      myro.at(0.05, DECK, -0.85).set({ arms: 'down', expr: 'smile' });
      const e = DECK + EYE * 1.04;
      cam(V(-0.9, e + 0.08, 1.75), V(0.9, e + 0.08, 1.75), V(-1.25, e - 0.12, -0.25), V(1.25, e - 0.12, -0.25), t, 58); break; }
    case 'D2_ask': {
      genG.at(-12.2, 0, 4.0).set({ arms: 'down', expr: 'worried' }); genG.mesh.position.y = Math.sin(n * 1.3) * 0.006;
      towns.forEach((c, i) => c.at(-13.6 - (i % 2) * 0.9, 0, 2.2 + i * 1.15).set({ expr: i % 2 ? 'determined' : 'worried' }));
      soldG[2].at(-15.2, 0, 3.6).set({ expr: 'worried' });
      cam(V(-9.4, 1.72, 6.2), V(-10.1, 1.68, 5.6), V(-12.6, 1.45, 3.9), V(-12.6, 1.47, 3.9), t, 64); break; }
    case 'D3_graves': {
      genO.at(13.6, 0, 6.6).set({ arms: 'down', expr: 'worried' });
      cam(V(11.7, 1.8, 3.9), V(12.1, 1.76, 4.2), V(16.0, 0.8, 11.5), V(16.2, 0.85, 11.8), t, 62); break; }
    case 'D4_archive': {
      genG.at(-18.0, 0, -10.6).set({ arms: 'down', expr: 'worried' });
      cam(V(-15.2, 1.72, -8.0), V(-15.6, 1.68, -8.5), V(-18.6, 1.4, -11.0), V(-18.6, 1.42, -11.1), t, 62); break; }
    case 'D5_salute': {
      genO.at(13.0, 0, 6.6).set({ arms: 'hips', expr: 'smug' });
      soldO.forEach((c, i) => c.at(13.9 + i * 0.7, 0, 5.4 + i * 0.75).set({ arms: 'salute', expr: 'determined' }));
      cam(V(10.4, 1.8, 9.4), V(10.8, 1.76, 8.9), V(13.9, 1.35, 6.0), V(14.0, 1.38, 6.0), t, 64); break; }
    // ----- the night -----
    case 'N4_empty': {
      bike.position.set(-10.9, 0, 3.4); bike.rotation.set(0, 0.3, 0);
      cam(V(-11.2, 1.9, 6.6), V(-10.6, 1.85, 6.1), V(-4.0, 1.0, 0.3), V(-3.0, 1.0, 0.2), t, 62); break; }
    // ----- the morning -----
    case 'M1_bike': {
      bike.position.set(0.9, DECK + 0.04, 0.3); bike.rotation.set(Math.PI / 2, 0.25, 0); bike.userData.wheels[1].rotation.z = tt * 2.2;
      satchel.visible = true; satchel.position.set(-0.4, DECK + 0.07, 0.8); satchel.rotation.set(0, 0.4, Math.PI / 2);
      scatterEnvelopes(V(0.4, DECK, 0.5), 22, tt, { drift: false });
      cam(V(2.5, 1.55, 1.25), V(2.1, 1.48, 1.15), V(0.5, 0.15, 0.4), V(0.4, 0.2, 0.4), t, 62); break; }
    case 'M2_blameG': {
      genG.at(-12.2, 0, 4.0).set({ arms: 'point', expr: 'determined' }); genG.mesh.position.y = Math.abs(Math.sin(n * 0.7)) * 0.03;
      cam(V(-9.7, 1.75, 6.1), V(-10.0, 1.72, 5.8), V(-11.9, 1.45, 4.1), V(-11.9, 1.47, 4.1), t, 64); break; }
    case 'M3_blameO': {
      genO.at(12.2, 0, 4.0).set({ arms: 'point', expr: 'determined' }); genO.flip = true; genO.mesh.position.y = Math.abs(Math.sin(n * 0.7)) * 0.03;
      cam(V(9.7, 1.75, 6.1), V(10.0, 1.72, 5.8), V(11.9, 1.45, 4.1), V(11.9, 1.47, 4.1), t, 64); break; }
    case 'M4_banks': {
      genG.at(-2.4, DECK, 0.0).set({ arms: 'hips', expr: 'smug' }); genO.at(2.4, DECK, 0.0).set({ arms: 'hips', expr: 'smug' }); genO.flip = true;
      const nod = Math.max(0, Math.sin(t * Math.PI * 2 - 0.5)) * 0.07; genG.tilt = -nod; genO.tilt = nod;
      cam(V(0.1, 1.95, 8.6), V(0.05, 1.9, 7.5), V(0, 1.2, 0), V(0, 1.22, 0), t, 64); break; }
    case 'M5_paper': {
      floatPaper.visible = true; const z = 3.0 + t * 1.6; floatPaper.position.set(1.4, WATER + 0.015, z); floatPaper.rotation.set(-Math.PI / 2, 0, 0.3 + t * 0.25);
      scatterEnvelopes(V(1.0, WATER, 1.5), 10, tt, { drift: true });
      cam(V(1.75, WATER + 1.0, z + 0.85), V(1.6, WATER + 0.9, z + 0.7), V(1.4, WATER, z), V(1.4, WATER, z), t, 52); break; }
    // ----- the end -----
    case 'F1_war': {
      runShells(BARRAGE, tt - 0.6);
      soldG.forEach((c, i) => c.at(-11.3, 0, -4 - i * 2.4).set({ expr: 'determined' })); soldO.forEach((c, i) => c.at(11.3, 0, -4 - i * 2.4).set({ expr: 'determined' }));
      cam(V(-16, 3.4, 10), V(-14.5, 3.2, 8.5), V(4, 2.5, -10), V(6, 2.8, -10), t, 70); break; }
    case 'F2_mailbox': {
      runShells(BARRAGE, tt);
      mailRed.color.set(0x8e3a2c); mailbox.userData.stuck.forEach(e => (e.visible = true));
      const m = mailbox.position.clone();
      cam(m.clone().add(V(0.45, 1.5, 1.35)), m.clone().add(V(1.1, 2.0, 3.6)), m.clone().add(V(0, 1.25, 0)), m.clone().add(V(0.7, 1.35, -0.6)), t, 60); break; }
  }
  if (id !== 'B3_letter') letterQuad.visible = false;
  // per-frame world animation
  waterTex.offset.y = -tt * 0.05;
  flags.forEach((f, k) => { const p = f.geometry.attributes.position, b = f.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3] + 0.9; p.setZ(i, Math.sin(x * 3 - tt * 6 + k) * 0.12 * x); } p.needsUpdate = true; });
  smokeCols.forEach((g, k) => g.children.forEach((m, i) => { const ph = (tt * 0.06 + i / 9) % 1; m.position.set(Math.sin(i * 2 + k) * ph * 2, 1 + ph * 18, Math.cos(i * 3) * ph * 1.5); m.scale.setScalar(1.2 + ph * 4); }));
  cards.forEach(c => c.group.visible && billboard(c, camera.position));
}
// the letter Myroslava wrote (B3)
const letterTex = canvasTex(640, 900, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9d6e6'; g.lineWidth = 3; for (let y = 120; y < h; y += 56) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
  g.fillStyle = '#23408e'; g.font = '700 44px Inter'; g.textAlign = 'left';
  ['Генерале,', 'а ви пам\u2019ятаєте,', 'як ваш дід рибалив', 'з їхнім? Отам,', 'під мостом.'].forEach((s, i) => g.fillText(s, 44, 106 + i * 56));
  g.font = '700 38px Inter'; g.fillText('— Мирослава', 330, 860);
  // a little drawing: bridge, two fishermen, a fish
  g.strokeStyle = '#23408e'; g.lineWidth = 6; const Y = 560; g.beginPath(); g.moveTo(80, Y + 100); g.quadraticCurveTo(320, Y - 30, 560, Y + 100); g.stroke(); g.beginPath(); g.moveTo(60, Y + 40); g.lineTo(580, Y + 40); g.stroke();
  for (const x of [210, 420]) { g.beginPath(); g.arc(x, Y - 40, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, Y - 22); g.lineTo(x, Y + 40); g.stroke(); g.beginPath(); g.moveTo(x, Y - 10); g.lineTo(x + 70, Y - 70); g.stroke(); g.beginPath(); g.moveTo(x + 70, Y - 70); g.lineTo(x + 76, Y + 160); g.stroke(); }
  g.beginPath(); g.ellipse(300, Y + 190, 30, 13, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(330, Y + 190); g.lineTo(350, Y + 175); g.lineTo(350, Y + 205); g.closePath(); g.stroke();
  g.strokeStyle = '#7aa0c8'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(100 + i * 120, Y + 130); g.quadraticCurveTo(130 + i * 120, Y + 120, 160 + i * 120, Y + 130); g.stroke(); } });
const letterQuad = mesh(new THREE.PlaneGeometry(0.455, 0.64), new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.9 }), scene, V(0, 0, 0), { cast: false }); letterQuad.visible = false;

function shotAt(n) { return SHOTS.filter(s => n >= s.f0 && n <= s.f1); }
function renderShot(s, n) { setupShot(s.id, n, (n - s.f0) / (s.f1 - s.f0)); composer.render(); }

// ---------- 2D composite: frame + subtitles (STYLE §8) ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const octx = out.getContext('2d');
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
function drawSub(n) {
  const s = SUBS.find(x => n >= x.f0 && n <= x.f1); if (!s) return;
  const age = n - s.f0, pop = age < 4 ? 1.12 - age * 0.03 : 1, fs = Math.round(H * 0.032 * pop);
  octx.save(); octx.font = `900 ${fs}px Inter`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  octx.lineJoin = 'round'; octx.lineWidth = fs * 0.24; octx.strokeStyle = '#000';
  octx.shadowColor = 'rgba(0,0,0,0.55)'; octx.shadowBlur = fs * 0.25; octx.shadowOffsetY = fs * 0.06;
  const y = H * 0.70; octx.strokeText(s.text, W / 2, y); octx.shadowColor = 'transparent'; octx.fillStyle = '#fff'; octx.fillText(s.text, W / 2, y);
  octx.restore();
}
window.renderFrame = (n, { subs = true } = {}) => {
  const active = shotAt(n);
  if (active.length === 2) { const [a, b] = active; renderShot(a, n); tctx.drawImage(renderer.domElement, 0, 0); renderShot(b, n); const k = (n - b.f0 + 1) / (b.dissolveIn + 1);
    octx.globalAlpha = 1; octx.drawImage(tmp, 0, 0); octx.globalAlpha = k; octx.drawImage(renderer.domElement, 0, 0); octx.globalAlpha = 1; }
  else { renderShot(active[0], n); octx.drawImage(renderer.domElement, 0, 0); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
