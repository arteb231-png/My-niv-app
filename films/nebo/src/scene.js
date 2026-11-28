// «Останній з Неба» — the scene. Follows style/STYLE.md; camera is always at the character's eye level or slightly above (§5.1).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawCharacter, UMB_HAND, OREST, SKYFOLK, CHIEF, TRIBE, DIRECTOR, CREW } from './characters.js';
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
  reset() { this.set({}); this.group.visible = false; this.group.scale.setScalar(this.scale0 || 1); this.mesh.position.set(0, 0, 0); this.mesh.scale.set(1, 1, 1); this.lie = 0; this.tilt = 0; this.contact.visible = true; }
  at(x, y, z) { this.group.position.set(x, y, z); this.group.visible = true; return this; }
}
function billboard(card, cam) {
  const p = card.group.getWorldPosition(new THREE.Vector3());
  const parentQ = card.group.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(card.group.quaternion);
  const want = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(cam.x - p.x, cam.z - p.z));
  if (card.tilt) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), card.tilt));
  if (card.lie) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -card.lie * Math.PI / 2));
  card.mesh.quaternion.copy(parentQ.invert().multiply(want));
}

// ---------- umbrella (3D, held by the card's raised hand) ----------
const umbTex = canvasTex(512, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#d94a3a'; g.fillRect(i * w / 8, 0, w / 8, h); } });
function makeUmbrella() {
  const u = new THREE.Group();
  const handle = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8), std(0x2a1d17), u, V(0, 0.5, 0)); handle.castShadow = true;
  const hook = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 16, Math.PI), std(0x2a1d17), u, V(-0.07, -0.02, 0)); hook.rotation.z = Math.PI;
  const canopy = new THREE.Group(); canopy.position.y = 1.02; u.add(canopy);
  const cg = new THREE.SphereGeometry(0.82, 8, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
  mesh(cg, new THREE.MeshStandardMaterial({ map: umbTex, side: THREE.DoubleSide, roughness: 0.7 }), canopy, V(0, -0.38, 0));
  mesh(new THREE.ConeGeometry(0.03, 0.12, 8), std(0x2a1d17), canopy, V(0, 0.5, 0));
  u.userData.canopy = canopy; return u;
}

// ================= WORLD 1: THE SKY CITY =================
const SKY_X = -400;
const sky = new THREE.Group(); sky.position.set(SKY_X, 0, 0); scene.add(sky);
const island = new THREE.Group(); sky.add(island);
{
  const rockTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a7a5c'; g.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < .5 ? 70 : 150},${r() < .5 ? 50 : 120},40,0.35)`; g.fillRect(0, r() * h, w, 4 + r() * 18); } });
  const rock = mesh(noisy(new THREE.ConeGeometry(13, 15, 48, 12).rotateX(Math.PI), 0.08, 0.5), new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.95 }), island, V(0, -7.8, 0));
  const pave = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#cfc2a6'; g.lineWidth = 4; for (let i = 0; i < w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.strokeStyle = '#7fb6e8'; g.lineWidth = 18; g.beginPath(); g.arc(w / 2, h / 2, w * 0.2, 0, 7); g.stroke(); });
  const top = mesh(new THREE.CylinderGeometry(13.2, 13, 0.6, 72), [new THREE.MeshStandardMaterial({ color: 0x8c6e52, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: pave, roughness: 0.7 }), std(0x8c6e52)], island, V(0, -0.3, 0));
  top.castShadow = false;
  // grass rim
  const rim = mesh(new THREE.TorusGeometry(12.8, 0.35, 8, 96), std(0x6fb043, { roughness: 0.9 }), island, V(0, 0.02, 0)); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.5;
  // railing
  for (let a = 0; a < 64; a++) { const th = a / 64 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), std(0xf2c230, { metalness: 0.5, roughness: 0.4 }), island, V(Math.sin(th) * 12.6, 0.5, Math.cos(th) * 12.6)); }
  const rail = mesh(new THREE.TorusGeometry(12.6, 0.05, 6, 128), std(0xf2c230, { metalness: 0.5, roughness: 0.4 }), island, V(0, 1.0, 0)); rail.rotation.x = Math.PI / 2;
  // buildings
  const wallT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#f7f4ec'; g.fillRect(0, 0, w, h); for (let y = 40; y < h - 40; y += 110) for (let x = 30; x < w; x += 80) { g.fillStyle = '#3d7fc4'; g.beginPath(); g.moveTo(x, y + 70); g.lineTo(x, y + 25); g.arc(x + 20, y + 25, 20, Math.PI, 0); g.lineTo(x + 40, y + 70); g.closePath(); g.fill(); } });
  wallT.wrapS = THREE.RepeatWrapping;
  const dome = std(0x3d7fc4, { roughness: 0.35, metalness: 0.3 });
  const r = rng(42);
  const towers = [[-6, -6, 1.6, 7], [5.5, -7, 1.3, 9], [-9, 1, 1.2, 5], [8.5, 0.5, 1.5, 6.5], [0.5, -10, 2.0, 12], [-4.5, -10, 1.1, 6], [10, -4.5, 1.0, 4.5], [-10.5, -4, 1.0, 4]];
  for (const [x, z, rad, h] of towers) {
    const t = wallT.clone(); t.needsUpdate = true; t.repeat.set(Math.round(rad * 2), h / 5);
    mesh(new THREE.CylinderGeometry(rad, rad * 1.05, h, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), island, V(x, h / 2, z));
    mesh(new THREE.SphereGeometry(rad * 1.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dome, island, V(x, h, z));
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), std(0x2a1d17), island, V(x, h + rad + 0.6, z));
    const flag = mesh(new THREE.PlaneGeometry(0.7, 0.4), std([0xd94a3a, 0xf2c230, 0x4fa8ff][Math.floor(r() * 3)], { side: THREE.DoubleSide }), island, V(x + 0.36, h + rad + 1.1, z)); flag.userData.flag = true;
  }
  for (const [x, z] of [[-3, -3.5], [3.6, -3.4], [-7.5, 5.5], [7, 5.8], [-2.5, 9.5]]) {
    const b = mesh(new THREE.BoxGeometry(2.2, 2.4, 2.2), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.6 }), island, V(x, 1.2, z)); b.rotation.y = r() * 1.5;
    const roof = mesh(new THREE.ConeGeometry(1.8, 1.3, 4), dome, island, V(x, 3.05, z)); roof.rotation.y = b.rotation.y + Math.PI / 4;
  }
  // trees in tubs
  for (const [x, z] of [[-4.2, 3.4], [4.0, 3.6], [-5.6, -1.2], [5.6, -1.0]]) {
    mesh(new THREE.CylinderGeometry(0.4, 0.32, 0.5, 16), std(0xd8cdb4), island, V(x, 0.25, z));
    mesh(noisy(new THREE.SphereGeometry(0.75, 24, 16), 0.08, 2), std(0x5c9e3a), island, V(x, 1.35, z));
  }
}
// engines with propellers; the main one (k=0) faces +z
const engines = [];
for (let k = 0; k < 4; k++) {
  const th = k * Math.PI / 2 + 0.0, e = new THREE.Group(); e.rotation.y = th; island.add(e);
  mesh(new THREE.CylinderGeometry(0.9, 1.1, 3.4, 24).rotateX(Math.PI / 2), std(0xbfc8d2, { metalness: 0.6, roughness: 0.35 }), e, V(0, -1.6, 13.4));
  mesh(new THREE.BoxGeometry(0.5, 1.6, 1.6), std(0x8a96a4, { metalness: 0.5, roughness: 0.4 }), e, V(0, -0.8, 12.2));
  mesh(new THREE.CylinderGeometry(0.55, 0.9, 0.6, 24).rotateX(Math.PI / 2), std(0xd94a3a, { metalness: 0.3, roughness: 0.4 }), e, V(0, -1.6, 15.3));
  const prop = new THREE.Group(); prop.position.set(0, -1.6, 15.7); e.add(prop);
  for (let b = 0; b < 3; b++) { const bl = mesh(new THREE.BoxGeometry(0.34, 2.6, 0.06), std(0x3a4252, { metalness: 0.4 }), prop, V(0, 0, 0)); bl.geometry.translate(0, 1.3, 0); bl.rotation.z = b * Math.PI * 2 / 3; bl.rotation.y = 0.25; }
  mesh(new THREE.SphereGeometry(0.28, 16, 12), std(0xf2c230, { metalness: 0.5 }), prop, V(0, 0, 0.1));
  engines.push({ e, prop });
}
// fuel gauge on the rim, facing out over the main engine
const gauge = new THREE.Group(); gauge.position.set(1.8, 0.0, 12.45); island.add(gauge);
{
  mesh(new THREE.BoxGeometry(0.7, 0.62, 0.5), std(0x8a96a4, { metalness: 0.5, roughness: 0.4 }), gauge, V(0, 0.31, 0));
  const bez = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 40), std(0x3a4252, { metalness: 0.6, roughness: 0.35 }), gauge, V(0, 0.82, 0.22)); bez.rotation.x = Math.PI / 2 - 0.35;
  const face = canvasTex(512, 512, (g, w) => { g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.lineWidth = 22; g.strokeStyle = '#2a1d17'; g.stroke();
    g.lineWidth = 34; g.strokeStyle = '#d94a3a'; g.beginPath(); g.arc(256, 300, 170, Math.PI * 1.05, Math.PI * 1.3); g.stroke();
    g.strokeStyle = '#2a1d17'; g.lineWidth = 10; for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.05 + i * 0.1125); g.beginPath(); g.moveTo(256 + Math.cos(a) * 150, 300 + Math.sin(a) * 150); g.lineTo(256 + Math.cos(a) * 195, 300 + Math.sin(a) * 195); g.stroke(); }
    g.fillStyle = '#2a1d17'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.fillText('E', 110, 250); g.fillText('F', 402, 250); g.font = '900 56px Inter'; g.fillText('ПАЛИВО', 256, 420); });
  const f = mesh(new THREE.CircleGeometry(0.28, 48), new THREE.MeshStandardMaterial({ map: face, color: 0xc8c8c8, roughness: 0.9 }), gauge, V(0, 0.82, 0.22).add(V(0, Math.sin(0.35), Math.cos(0.35)).multiplyScalar(0.042))); f.rotation.x = -0.35;
  const needle = new THREE.Group(); needle.position.copy(f.position).add(V(0, Math.sin(0.35), Math.cos(0.35)).multiplyScalar(0.01)).add(V(0, -0.045 * Math.cos(0.35), 0.045 * Math.sin(0.35))); needle.rotation.x = -0.35; gauge.add(needle);
  const nd = mesh(new THREE.BoxGeometry(0.018, 0.2, 0.01), std(0xd94a3a), needle, V(0, 0.09, 0)); gauge.userData.needle = needle;
  const lamp = mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: 0x401010, emissive: 0xff2a1a, emissiveIntensity: 0 }), gauge, V(0.22, 1.08, 0.15)); gauge.userData.lamp = lamp;
}
// smoke puffs (engine sputter, burnt trousers)
const smokeMat = new THREE.MeshStandardMaterial({ color: 0x55565b, roughness: 1, transparent: true, opacity: 0.8, depthWrite: false });
const puffs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), smokeMat.clone()); m.visible = false; scene.add(m); return m; });
function showPuffs(origin, dir, n, t, { count = 10, size = 0.5, spread = 0.3, period = 0.35, color = 0x55565b } = {}) {
  puffs.forEach((p, i) => {
    if (i >= count) { p.visible = false; return; }
    const ph = ((n / FPS) / period + i / count) % 1, r = rng(i * 13 + 1);
    p.visible = true; p.material.color.set(color); p.material.opacity = 0.75 * (1 - ph);
    p.position.copy(origin).addScaledVector(dir, ph * 2.2).add(V((r() - 0.5) * spread * (1 + ph * 3), (r() - 0.5) * spread, (r() - 0.5) * spread * (1 + ph * 3)));
    p.scale.setScalar(size * (0.4 + ph * 1.4));
  });
}
const hidePuffs = () => puffs.forEach(p => (p.visible = false));

// clouds: lumpy white volumes
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdde7f2, emissiveIntensity: 0.05, color: 0xf2f5fa });
const blobGeo = noisy(new THREE.SphereGeometry(1, 24, 16), 0.05, 1.5);
function cloud(parent, x, y, z, s, seed) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const r = rng(seed);
  const k = 5 + Math.floor(r() * 5);
  for (let i = 0; i < k; i++) { const m = new THREE.Mesh(blobGeo, cloudMat); const rr = s * (0.45 + r() * 0.5); m.scale.set(rr * 1.2, rr * 0.8, rr); m.position.set((r() - 0.5) * s * 2.4, (r() - 0.2) * s * 0.5, (r() - 0.5) * s * 1.4); m.receiveShadow = true; g.add(m); }
  return g;
}
const cloudSea = new THREE.Group(); sky.add(cloudSea);
{ const r = rng(5); for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 10 + r() * 110; cloud(cloudSea, Math.cos(a) * d, -14 - r() * 4, Math.sin(a) * d, 4 + r() * 5, i + 100); } }
const cloudsHigh = new THREE.Group(); sky.add(cloudsHigh);
{ const r = rng(6); for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = 30 + r() * 70; cloud(cloudsHigh, Math.cos(a) * d, -2 + r() * 16, Math.sin(a) * d, 2.5 + r() * 3, i + 300); } }
// clouds that stream up past the falling Orest (local to the float column)
const FLOAT = V(30, 0, 40);
const passClouds = new THREE.Group(); passClouds.position.copy(FLOAT); sky.add(passClouds);
const passList = []; { const r = rng(9); for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 26, z = -8 - r() * 12; const c = cloud(passClouds, x, r() * 60 - 30, z, 1.2 + r() * 1.8, i + 500); c.userData.y0 = c.position.y; passList.push(c); } }

const skyFolk = SKYFOLK.map(o => new Card(o, sky));
const skyTex = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f7ce0'); gr.addColorStop(0.55, '#8cc4ff'); gr.addColorStop(1, '#e8f3ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

// ================= WORLD 2: THE JUNGLE (a film set) =================
const jungle = new THREE.Group(); scene.add(jungle);
const groundTex = canvasTex(1024, 1024, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#9a7448'); gr.addColorStop(0.16, '#8e6d43'); gr.addColorStop(0.24, '#6f8a3a'); gr.addColorStop(1, '#55822f');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(12);
  for (let i = 0; i < 2500; i++) { const x = r() * w, y = r() * h, d = Math.hypot(x - w / 2, y - h / 2) / (w / 2); g.fillStyle = d < 0.2 ? `rgba(60,40,20,${r() * 0.25})` : `rgba(${r() < .5 ? 40 : 120},${90 + r() * 60},30,${r() * 0.3})`; g.beginPath(); g.arc(x, y, 2 + r() * 6, 0, 7); g.fill(); }
});
mesh(new THREE.CircleGeometry(60, 96), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }), jungle, V(0, 0, 0), { cast: false }).rotation.x = -Math.PI / 2;
// grass
const grassTex = canvasTex(128, 128, (g) => { for (let i = 0; i < 14; i++) { const x = 10 + i * 8; g.strokeStyle = i % 2 ? '#6fb043' : '#4f8f2f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + (i - 7) * 2, 60, x + (i - 7) * 5, 8 + (i % 3) * 14); g.stroke(); } });
const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
const tuftGeo = new THREE.PlaneGeometry(0.6, 0.5); tuftGeo.translate(0, 0.25, 0);
const dummy = new THREE.Object3D();
{ const N = 1400, gi = new THREE.InstancedMesh(tuftGeo, grassMat, N * 2), r = rng(3);
  for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 4.8 + Math.pow(r(), 0.7) * 22; const s = 0.6 + r() * 1.0;
    for (let j = 0; j < 2; j++) { dummy.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); dummy.rotation.set(0, r() * 3 + j * 1.57, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); gi.setMatrixAt(i * 2 + j, dummy.matrix); } }
  jungle.add(gi); }
// fern + palm frond texture
const frondTex = canvasTex(128, 512, (g, w, h) => { g.strokeStyle = '#2f6a26'; g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
  for (let y = 20; y < h - 10; y += 22) { const l = (w / 2 - 4) * Math.sin((y / h) * Math.PI) + 10; for (const s of [-1, 1]) { g.fillStyle = (y / 22) % 2 ? '#4f9a35' : '#5fae3e'; g.beginPath(); g.moveTo(w / 2, y + 10); g.quadraticCurveTo(w / 2 + s * l * 0.6, y - 10, w / 2 + s * l, y - 4); g.quadraticCurveTo(w / 2 + s * l * 0.5, y + 10, w / 2, y + 20); g.fill(); } } });
const frondMat = new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
function frondGeo(len, width, droop) { const g = new THREE.PlaneGeometry(width, len, 1, 8); g.translate(0, len / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / len; p.setZ(i, -droop * y * y * len); } g.computeVertexNormals(); return g; }
const barkTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 18) { g.fillStyle = '#5e4229'; g.fillRect(0, y, w, 5); } });
barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping; barkTex.repeat.set(1, 4);
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
function palm(parent, x, z, h, lean, seed) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r() * 6.28; parent.add(g);
  const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(V(Math.sin(t * 1.4) * lean, t * h, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  mesh(new THREE.TubeGeometry(curve, 24, 0.18, 10), barkMat, g);
  const topP = curve.getPoint(1);
  for (let k = 0; k < 9; k++) { const f = mesh(frondGeo(2.6 + r() * 0.8, 0.9, 0.55), frondMat, g, topP); f.rotation.set(-1.0 - r() * 0.3, k * 0.7 + r() * 0.3, 0, 'YXZ'); }
  for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.16, 12, 8), std(0x6b4a2f), g, topP.clone().add(V(Math.cos(k * 2) * 0.2, -0.2, Math.sin(k * 2) * 0.2)));
  return g;
}
function fern(parent, x, z, s, seed) { const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); for (let k = 0; k < 7; k++) { const f = mesh(frondGeo(1.1 * s, 0.5 * s, 0.6), frondMat, g, V(0, 0, 0), { cast: false }); f.rotation.set(-0.5 - r() * 0.5, k * 0.9 + r() * 0.4, 0, 'YXZ'); } return g; }
const canopyMat = std(0x3f7f2e, { roughness: 0.85 });
function bigTree(parent, x, z, h, s, seed) {
  const r = rng(seed), g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.35 * s, 0.7 * s, h, 12), barkMat, g, V(0, h / 2, 0));
  for (let k = 0; k < 6; k++) mesh(noisy(new THREE.SphereGeometry((1.6 + r() * 1.2) * s, 28, 18), 0.07, 1.6), canopyMat, g, V((r() - 0.5) * 3 * s, h + (r() - 0.3) * 1.5 * s, (r() - 0.5) * 3 * s));
  return g;
}
// clearing: fire, huts, totem, drums
const fire = new THREE.Group(); jungle.add(fire);
{ const r = rng(4);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; mesh(new THREE.DodecahedronGeometry(0.17 + r() * 0.06), std(0x8d8a86, { roughness: 0.95 }), fire, V(Math.sin(a) * 0.72, 0.1, Math.cos(a) * 0.72)); }
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 10), barkMat, fire, V(0, 0.22, 0)); l.rotation.set(Math.PI / 2 - 0.45, i * Math.PI / 2, 0, 'YXZ'); }
}
const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { inner: { value: new THREE.Color(0xfff0a0) }, outer: { value: new THREE.Color(0xff5a1a) }, k: { value: 1.6 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 inner; uniform vec3 outer; uniform float k; varying vec2 vUv; void main(){ float a=(1.-vUv.y); vec3 c=mix(outer,inner,pow(a,1.5)); gl_FragColor=vec4(c*a*k,1.); }' });
const flames = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.32 - i * 0.03, 1.0, 16, 1, true), flameMat); m.geometry.translate(0, 0.5, 0); m.position.set(Math.sin(i * 2.4) * 0.16, 0.25, Math.cos(i * 2.4) * 0.16); fire.add(m); return m; });
const fireLight = new THREE.PointLight(0xff8a3a, 14, 14, 1.6); fireLight.position.set(0, 1.0, 0); fireLight.castShadow = false; jungle.add(fireLight);
const embers = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffb060, size: 0.05, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
embers.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)); fire.add(embers);
const strawTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9a45e'; g.fillRect(0, 0, w, h); const r = rng(14); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${r() < .5 ? 120 : 230},${r() < .5 ? 90 : 190},50,0.6)`; g.lineWidth = 2; const x = r() * w; g.beginPath(); g.moveTo(x, r() * h); g.lineTo(x + (r() - 0.5) * 6, r() * h); g.stroke(); } });
strawTex.wrapS = strawTex.wrapT = THREE.RepeatWrapping; strawTex.repeat.set(3, 1);
for (const [deg, d] of [[155, 9.5], [195, 10], [235, 9.4], [120, 10.5], [275, 10.2]]) {
  const a = deg * Math.PI / 180, x = Math.sin(a) * d, z = Math.cos(a) * d, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a + Math.PI; jungle.add(g);
  mesh(new THREE.CylinderGeometry(1.7, 1.8, 1.9, 24), new THREE.MeshStandardMaterial({ map: strawTex, color: 0xd8c09a, roughness: 0.95 }), g, V(0, 0.95, 0));
  mesh(noisy(new THREE.ConeGeometry(2.5, 2.2, 28, 4), 0.03, 3), new THREE.MeshStandardMaterial({ map: strawTex, roughness: 0.95 }), g, V(0, 3.0, 0));
  mesh(new THREE.PlaneGeometry(0.9, 1.3), std(0x2a1d17), g, V(0, 0.65, 1.79), { cast: false });
}
const totemG = new THREE.Group(); totemG.position.set(-4.6, 0, -4.2); jungle.add(totemG);
['#d94a3a', '#f2c230', '#2f9bd6'].forEach((c, i) => {
  const t = canvasTex(256, 256, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); g.fillStyle = '#2a1d17'; for (const x of [80, 176]) { g.beginPath(); g.arc(x, 100, 26, 0, 7); g.fill(); } g.fillRect(70, 170, 116, 26 + i * 10); g.fillStyle = '#ffffff'; for (const x of [80, 176]) { g.beginPath(); g.arc(x - 6, 94, 8, 0, 7); g.fill(); } });
  mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), [std(0x7a5a3a), std(0x7a5a3a), std(0x7a5a3a), std(0x7a5a3a), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), std(0x7a5a3a)], totemG, V(0, 0.45 + i * 0.9, 0));
});
mesh(new THREE.BoxGeometry(2.4, 0.2, 0.4), std(0xf2c230), totemG, V(0, 2.5, 0)); totemG.rotation.y = 0.6;
for (const [x, z] of [[3.6, -3.0], [4.2, -2.2]]) { mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.7, 20), std(0xa0522d), jungle, V(x, 0.35, z)); mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 20), std(0xe8dcc0), jungle, V(x, 0.71, z)); }
// vegetation ring inside the set (r 6–14)
{ const r = rng(21);
  for (let i = 0; i < 16; i++) { const a = r() * 6.283; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75) continue; const d = 7 + r() * 6; palm(jungle, Math.sin(a) * d, Math.cos(a) * d, 5 + r() * 3, 0.6 + r() * 0.8, i + 40); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.283, d = 5.5 + r() * 9; fern(jungle, Math.sin(a) * d, Math.cos(a) * d, 0.8 + r() * 0.9, i + 80); }
  for (const [deg, d, h] of [[100, 13.5, 6], [170, 14, 7], [215, 13.2, 6.5], [260, 13.8, 7.5], [300, 13, 6]]) { const a = deg * Math.PI / 180; bigTree(jungle, Math.sin(a) * d, Math.cos(a) * d, h, 1.1, deg); }
}
// the gap in the backdrop (+z) is filled with real-looking jungle until the reveal
const gapJungle = new THREE.Group(); jungle.add(gapJungle);
{ const r = rng(31);
  for (let i = 0; i < 7; i++) { const a = (r() - 0.5) * 1.5, d = 11 + r() * 5; palm(gapJungle, Math.sin(a) * d, Math.cos(a) * d, 5 + r() * 3, 0.5 + r() * 0.8, i + 140); }
  for (const [a, d, h] of [[-0.5, 15, 7], [0.1, 16.5, 8], [0.6, 15.2, 6.5], [-0.2, 19, 9], [0.35, 20, 8]]) bigTree(gapJungle, Math.sin(a) * d, Math.cos(a) * d, h, 1.3, Math.round(a * 100) + 900);
  for (let i = 0; i < 26; i++) { const a = (r() - 0.5) * 1.6, d = 9 + r() * 10; fern(gapJungle, Math.sin(a) * d, Math.cos(a) * d, 1 + r(), i + 600); }
  const mist = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd0a0'); gr.addColorStop(1, '#4f8a3a'); g.fillStyle = gr; g.fillRect(0, h * 0.25, w, h); const r2 = rng(2); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${50 + r2() * 30},${110 + r2() * 50},${50},1)`; g.beginPath(); g.arc(r2() * w, h * 0.3 + r2() * h * 0.2, 40 + r2() * 70, 0, 7); g.fill(); } });
  const back = mesh(new THREE.PlaneGeometry(60, 18), new THREE.MeshBasicMaterial({ map: mist, transparent: true, alphaTest: 0.1, fog: true }), gapJungle, V(0, 7, 26), { cast: false }); back.rotation.y = Math.PI;
}
// the painted backdrop (cyclorama) — jungle inside, plywood outside
const CYC_R = 16, CYC_H = 11, GAP = 0.72; // radians each side of +z
const cycInTex = canvasTex(4096, 1024, (g, w, h) => {
  const r = rng(77);
  const layers = [['#a9cfa0', 0.15], ['#7fb36e', 0.3], ['#5c9a4c', 0.45], ['#3f7f35', 0.62]];
  for (const [col, y0] of layers) { g.fillStyle = col; for (let x = -60; x < w + 60; x += 40 + r() * 60) { const rr = 60 + r() * 110; g.beginPath(); g.arc(x, h * y0 + r() * 60, rr, 0, 7); g.fill(); } g.fillRect(0, h * y0 + 60, w, h); }
  g.fillStyle = '#5a3f28'; for (let i = 0; i < 40; i++) { const x = r() * w; g.fillRect(x, h * (0.45 + r() * 0.2), 14 + r() * 16, h); }
  g.fillStyle = '#2f6a26'; for (let x = 0; x < w; x += 30 + r() * 40) { g.beginPath(); g.ellipse(x, h * 0.88, 60 + r() * 60, 40 + r() * 40, 0, 0, 7); g.fill(); }
});
const cycIn = mesh(new THREE.CylinderGeometry(CYC_R, CYC_R, CYC_H, 96, 1, true, GAP, Math.PI * 2 - 2 * GAP), new THREE.MeshStandardMaterial({ map: cycInTex, side: THREE.BackSide, roughness: 1, alphaTest: 0.5 }), jungle, V(0, CYC_H / 2, 0), { cast: false });
const plyTex = canvasTex(1024, 256, (g, w, h) => { g.fillStyle = '#c9a67a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a5845a'; g.lineWidth = 6; for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = 'rgba(40,30,20,0.55)'; g.font = '900 60px Inter'; g.fillText('ДЕКОРАЦІЯ №7  ·  ВЕРХ ↑', 40, 140); });
plyTex.wrapS = THREE.RepeatWrapping; plyTex.repeat.set(6, 1);
const cycOut = mesh(new THREE.CylinderGeometry(CYC_R + 0.08, CYC_R + 0.08, CYC_H, 96, 1, true, GAP, Math.PI * 2 - 2 * GAP), new THREE.MeshStandardMaterial({ map: plyTex, side: THREE.FrontSide, roughness: 0.9 }), jungle, V(0, CYC_H / 2, 0));
for (let i = 0; i <= 18; i++) { const a = GAP + (Math.PI * 2 - 2 * GAP) * i / 18; // braces
  const b = mesh(new THREE.BoxGeometry(0.18, CYC_H * 1.08, 0.18), std(0x9a7650), jungle, V(Math.sin(a) * (CYC_R + 1.9), CYC_H * 0.47, Math.cos(a) * (CYC_R + 1.9))); b.rotation.order = 'YXZ'; b.rotation.y = a; b.rotation.x = 0.33; }
for (const s of [-1, 1]) { const a = s * GAP; mesh(new THREE.BoxGeometry(0.3, CYC_H, 0.3), std(0x9a7650), jungle, V(Math.sin(a) * CYC_R, CYC_H / 2, Math.cos(a) * CYC_R)); }

// ---------- the studio (visible only after «Стоп! Знято!») ----------
const studio = new THREE.Group(); jungle.add(studio);
const truss = std(0xb8c0ca, { metalness: 0.7, roughness: 0.35 });
const blackM = std(0x22252c, { roughness: 0.5, metalness: 0.3 });
function trussBeam(a, b) { const d = b.clone().sub(a), l = d.length(); const m = mesh(new THREE.BoxGeometry(0.35, 0.35, l), truss, studio, a.clone().add(b).multiplyScalar(0.5)); m.lookAt(b.clone().add(studio.position)); return m; }
for (const s of [-1, 1]) { const a = s * (GAP + 0.08); trussBeam(V(Math.sin(a) * 15, 0, Math.cos(a) * 15), V(Math.sin(a) * 15, 12.5, Math.cos(a) * 15)); }
{ const a = GAP + 0.08; trussBeam(V(-Math.sin(a) * 15, 12.5, Math.cos(a) * 15), V(Math.sin(a) * 15, 12.5, Math.cos(a) * 15)); }
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5; trussBeam(V(Math.sin(a) * 12, 12.5, Math.cos(a) * 12), V(Math.sin(a + 1.047) * 12, 12.5, Math.cos(a + 1.047) * 12)); }
const lampFace = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 4 });
const hangLamps = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.5 + 0.52; const g = new THREE.Group(); g.position.set(Math.sin(a) * 10.4, 11.6, Math.cos(a) * 10.4); g.lookAt(0, 0, 0); studio.add(g);
  mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.7, 16).rotateX(Math.PI / 2), blackM, g); mesh(new THREE.CircleGeometry(0.33, 20), lampFace, g, V(0, 0, 0.36)); hangLamps.push(g); }
const banner = canvasTex(2048, 320, (g, w, h) => { g.fillStyle = '#c8372d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.fillRect(0, 18, w, 14); g.fillRect(0, h - 32, w, 14); g.fillStyle = '#fff'; g.font = '900 150px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('«СПРАВЖНІ ДИКУНИ» · СЕЗОН 3', w / 2, h / 2 + 6); });
{ const z = Math.cos(GAP + 0.08) * 15; const b = mesh(new THREE.PlaneGeometry(13, 2.0), new THREE.MeshStandardMaterial({ map: banner, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: banner, emissiveIntensity: 0.15 }), studio, V(0, 11.2, z + 0.25)); }
function softbox(x, z, h, aim) { const g = new THREE.Group(); g.position.set(x, 0, z); studio.add(g);
  for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), blackM, g, V(Math.sin(k * 2.09) * 0.35, 0.6, Math.cos(k * 2.09) * 0.35)); l.lookAt(g.position.clone().add(V(0, 1.4, 0))); }
  mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 8), blackM, g, V(0, h / 2, 0));
  const head = new THREE.Group(); head.position.y = h; g.add(head); g.updateMatrixWorld(true); head.lookAt(aim);
  mesh(new THREE.BoxGeometry(1.3, 1.3, 0.5), blackM, head); mesh(new THREE.PlaneGeometry(1.2, 1.2), lampFace, head, V(0, 0, 0.26));
  return g; }
softbox(-7.5, 17.5, 3.2, V(-2, 1.5, 4)); softbox(7.8, 18, 3.4, V(1, 1.5, 3)); softbox(-11, 13.8, 3.0, V(-3, 1.2, 2));
function filmCamera(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; studio.add(g);
  mesh(new THREE.BoxGeometry(1.2, 0.12, 1.6), blackM, g, V(0, 0.25, 0)); for (const [wx, wz] of [[-0.55, -0.7], [0.55, -0.7], [-0.55, 0.7], [0.55, 0.7]]) mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12).rotateZ(Math.PI / 2), blackM, g, V(wx, 0.12, wz));
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.2, 12), truss, g, V(0, 0.9, 0));
  mesh(new THREE.BoxGeometry(0.5, 0.45, 0.8), blackM, g, V(0, 1.7, 0)); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16).rotateX(Math.PI / 2), blackM, g, V(0, 1.7, -0.6));
  mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 0.1, metalness: 0.9 }), g, V(0, 1.7, -0.851)).rotation.y = Math.PI;
  const tally = mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff2010, emissiveIntensity: 3 }), g, V(0.18, 1.98, -0.3));
  return { g, tally }; }
const camA = filmCamera(1.6, 18.6, 0.05), camB = filmCamera(-4.8, 17.4, -0.25);
// monitor with the show logo (R4)
const monTex = canvasTex(800, 480, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3f7f35'); gr.addColorStop(1, '#8a5a33'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, h * 0.3, w, h * 0.42); g.fillStyle = '#f2c230'; g.textAlign = 'center'; g.font = '900 64px Inter'; g.fillText('«СПРАВЖНІ', w / 2, h * 0.47); g.fillText('ДИКУНИ»', w / 2, h * 0.64);
  g.fillStyle = '#ff2a1a'; g.beginPath(); g.arc(70, 64, 22, 0, 7); g.fill(); g.font = '900 44px Inter'; g.textAlign = 'left'; g.fillText('ЗАПИС', 104, 80); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText('00:41:07', w - 40, 80);
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 4; g.strokeRect(30, 30, w - 60, h - 60); });
const monitor = new THREE.Group(); monitor.position.set(2.3, 0, 21.2); monitor.rotation.y = 0.25; studio.add(monitor);
mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 8), blackM, monitor, V(0, 0.65, 0)); mesh(new THREE.BoxGeometry(0.9, 0.58, 0.08), blackM, monitor, V(0, 1.5, 0));
const monScreen = mesh(new THREE.PlaneGeometry(0.82, 0.5), new THREE.MeshStandardMaterial({ map: monTex, emissive: 0xffffff, emissiveMap: monTex, emissiveIntensity: 0.9 }), monitor, V(0, 1.5, 0.045));
// director's chair
const chair = new THREE.Group(); chair.position.set(-0.4, 0, 21.4); chair.rotation.y = 0.1; studio.add(chair);
{ const wood = std(0x6b4a2f); for (const [x, z] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), wood, chair, V(x, 0.55, z));
  mesh(new THREE.BoxGeometry(0.62, 0.04, 0.5), std(0x22252c), chair, V(0, 0.6, 0));
  mesh(new THREE.PlaneGeometry(0.62, 0.28), new THREE.MeshStandardMaterial({ map: label('РЕЖИСЕР', { bg: '#22252c', fg: '#f2c230' }), side: THREE.DoubleSide }), chair, V(0, 1.0, 0.26)); }
// catering: coffee urn (КАВА) + cups
const catering = new THREE.Group(); catering.position.set(-5.2, 0, 21.8); catering.rotation.y = 0.35; studio.add(catering);
{ mesh(new THREE.BoxGeometry(2.2, 0.08, 0.9), std(0xf4f1ea), catering, V(0, 0.9, 0)); for (const x of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.9, 0.8), blackM, catering, V(x, 0.45, 0));
  mesh(new THREE.BoxGeometry(2.24, 0.45, 0.02), std(0xd94a3a), catering, V(0, 0.7, -0.45));
  mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.7, 24), std(0xc8372d, { metalness: 0.4, roughness: 0.35 }), catering, V(-0.5, 1.3, 0));
  mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshStandardMaterial({ map: label('КАВА', { bg: '#2a1608', fg: '#ffcf7a' }), emissive: 0xffffff, emissiveMap: label('КАВА', { bg: '#2a1608', fg: '#ffcf7a' }), emissiveIntensity: 0.6 }), catering, V(-0.5, 1.4, -0.26)).rotation.y = Math.PI;
  for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.13, 12), std(0xffffff), catering, V(0.1 + i * 0.16, 1.0, (i % 2) * 0.15 - 0.05));
  mesh(new THREE.TorusGeometry(0.22, 0.09, 10, 20), std(0xd99a4a), catering, V(0.6, 0.98, 0.2)).rotation.x = Math.PI / 2; }
// props table: gummy bugs
const propsT = new THREE.Group(); propsT.position.set(4.6, 0, 23.0); propsT.rotation.y = Math.PI; studio.add(propsT);
const gummies = [];
{ mesh(new THREE.BoxGeometry(1.8, 0.08, 0.9), std(0x5a4636), propsT, V(0, 0.9, 0)); for (const x of [-0.8, 0.8]) mesh(new THREE.BoxGeometry(0.06, 0.9, 0.8), blackM, propsT, V(x, 0.45, 0));
  const bowl = mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, side: THREE.DoubleSide }), propsT, V(0, 1.27, 0));
  const r = rng(99), cols = [0x3c8a3a, 0xff4a6a, 0xf2c230, 0x8a4fff, 0xff8a2a, 0x3cc8a0];
  for (let i = 0; i < 18; i++) { const m = mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshPhysicalMaterial({ color: cols[i % 6], roughness: 0.15, clearcoat: 1, emissive: cols[i % 6], emissiveIntensity: 0.12 }), propsT, V((r() - 0.5) * 0.4, 1.17 + r() * 0.08, (r() - 0.5) * 0.4)); m.scale.set(1.5, 0.8, 1); m.rotation.y = r() * 3; gummies.push(m); }
  const sign = label('РЕКВІЗИТ: ЖУКИ (МАРМЕЛАД)', { w: 1024, h: 160, bg: '#f4f1ea', fg: '#c8372d' });
  mesh(new THREE.PlaneGeometry(1.2, 0.19), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 }), propsT, V(0, 0.98, -0.46)).rotation.y = Math.PI;
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.7, 6), std(0xa8784a), propsT, V(0.55, 0.95, -0.2 + i * 0.07)); s.rotation.z = Math.PI / 2 - 0.08; } }
// the jib crane that flies Orest in
const jib = new THREE.Group(); jib.position.set(-2.2, 0, 25.5); studio.add(jib);
const JIB_POST = 3.6, JIB_LEN = 16;
mesh(new THREE.CylinderGeometry(0.22, 0.3, JIB_POST, 12), truss, jib, V(0, JIB_POST / 2, 0));
for (let k = 0; k < 3; k++) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), blackM, jib, V(Math.sin(k * 2.09) * 0.8, 0.7, Math.cos(k * 2.09) * 0.8)); l.lookAt(jib.position.clone().add(V(0, 2, 0))); }
const jibArm = new THREE.Group(); jibArm.position.y = JIB_POST; jib.add(jibArm);
mesh(new THREE.BoxGeometry(0.28, 0.28, JIB_LEN + 3).translate(0, 0, -(JIB_LEN - 3) / 2), truss, jibArm, V(0, 0, 0));
mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), blackM, jibArm, V(0, 0, 2.8));
const cable = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, -0.5, 0), std(0x22252c), scene, V(0, 0, 0), { cast: false });
const harness = mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), std(0x22252c), scene, V(0, 0, 0)); harness.rotation.x = Math.PI / 2;
function jibTip(elev) { jibArm.rotation.x = elev; jib.updateMatrixWorld(true); return jibArm.localToWorld(V(0, 0, -JIB_LEN)); }
// studio hangar wall far behind the crew
{ const wallT = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#8a96a4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#76818e'; g.lineWidth = 6; for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = '#f2c230'; g.font = '900 120px Inter'; g.textAlign = 'center'; g.fillText('СТУДІЯ 3', w / 2, 170); g.fillStyle = '#7a8798'; g.fillRect(w * 0.3, h * 0.45, w * 0.4, h * 0.55); });
  const wall = mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.8 }), studio, V(0, 10, 34), { cast: false }); wall.rotation.y = Math.PI;
  for (const [x, z, ry] of [[-11, 28, 0.2], [10, 27.5, -0.3]]) { const tr = new THREE.Group(); tr.position.set(x, 0, z); tr.rotation.y = ry; studio.add(tr);
    mesh(new THREE.BoxGeometry(5, 2.6, 2.2), std(0xe8e4da, { roughness: 0.6 }), tr, V(0, 1.6, 0)); mesh(new THREE.BoxGeometry(5.04, 0.3, 2.24), std(0x2f9bd6), tr, V(0, 1.0, 0));
    for (const wx of [-1.6, 1.6]) mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16).rotateX(Math.PI / 2), blackM, tr, V(wx, 0.35, 1.1)); } }
// boom pole held by the sound operator
const boom = new THREE.Group(); studio.add(boom);
mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.4, 8).rotateZ(Math.PI / 2), blackM, boom, V(1.4, 0, 0));
mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 12).rotateZ(Math.PI / 2), std(0x8a96a4), boom, V(3.1, -0.1, 0));
// clapperboard (E4)
const clapTex = canvasTex(768, 640, (g, w, h) => { g.fillStyle = '#1b1d22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4f1ea'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40);
  g.beginPath(); g.moveTo(20, 230); g.lineTo(w - 20, 230); g.moveTo(20, 420); g.lineTo(w - 20, 420); g.moveTo(w / 2, 230); g.lineTo(w / 2, h - 20); g.stroke();
  g.fillStyle = '#f4f1ea'; g.textAlign = 'center'; g.font = '900 78px Inter'; g.fillText('«СПРАВЖНІ ДИКУНИ»', w / 2, 120); g.font = '800 46px Inter'; g.fillText('СЕЗОН 3 · СЕРІЯ 12', w / 2, 192);
  g.font = '800 44px Inter'; g.fillText('СЦЕНА', w / 4, 290); g.fillText('ДУБЛЬ', w * 0.75, 290); g.font = '900 120px Inter'; g.fillText('7', w / 4, 395); g.fillStyle = '#f2c230'; g.fillText('41', w * 0.75, 395);
  g.fillStyle = '#f4f1ea'; g.font = '800 40px Inter'; g.fillText('РЕЖ.', w / 4, 480); g.fillText('ОПЕР.', w * 0.75, 480); g.font = '700 40px Inter'; g.fillText('Бобренко', w / 4, 560); g.fillText('Пташка', w * 0.75, 560); });
const stripeTex = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1d22'; for (let x = -64; x < w + 64; x += 80) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 40, h); g.lineTo(x + 80, 0); g.lineTo(x + 40, 0); g.closePath(); g.fill(); } });
const clapper = new THREE.Group(); scene.add(clapper);
{ mesh(new THREE.BoxGeometry(0.6, 0.5, 0.02), [blackM, blackM, blackM, blackM, new THREE.MeshStandardMaterial({ map: clapTex, roughness: 0.6 }), blackM], clapper, V(0, 0, 0));
  mesh(new THREE.BoxGeometry(0.6, 0.07, 0.025), new THREE.MeshStandardMaterial({ map: stripeTex }), clapper, V(0, 0.285, 0));
  const hinge = new THREE.Group(); hinge.position.set(-0.3, 0.325, 0); clapper.add(hinge);
  mesh(new THREE.BoxGeometry(0.6, 0.07, 0.025), new THREE.MeshStandardMaterial({ map: stripeTex }), hinge, V(0.3, 0.035, 0)); clapper.userData.hinge = hinge; }

// ---------- jungle cast ----------
const orest = new Card(OREST, scene);
const umbrella = makeUmbrella(); orest.mesh.add(umbrella); umbrella.position.copy(px2local(UMB_HAND[0], UMB_HAND[1])).add(V(0, 0, 0.02));
const chief = new Card(CHIEF, jungle); chief.scale0 = 1.08;
const tribe = TRIBE.map(o => new Card(o, jungle));
const director = new Card(DIRECTOR, jungle);
const crew = CREW.map(o => new Card(o, jungle));
const RING = { chief: [0, -2.6], t: [[-1.9, -1.9], [1.9, -1.9], [-2.7, -0.4], [2.7, -0.4], [-1.0, -3.5], [1.1, -3.4]], orest: [0, 2.4] };
function tribeRing(opts = {}) { chief.at(...[RING.chief[0], 0, RING.chief[1]]); tribe.forEach((c, i) => { c.at(RING.t[i][0], 0, RING.t[i][1]); if (opts[i]) c.set(opts[i]); }); }

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5a6a48, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6c0, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); scene.add(sun, sun.target);
const studioKey = new THREE.SpotLight(0xfff4e0, 110, 40, 0.75, 0.6, 1.4); studioKey.position.set(-6, 9, 15); studioKey.target.position.set(0, 0, 3); studioKey.castShadow = true; studioKey.shadow.mapSize.set(1024, 1024); scene.add(studioKey, studioKey.target);
const studioFill = new THREE.SpotLight(0xe6f0ff, 140, 40, 0.9, 0.7, 1.4); studioFill.position.set(7, 6, 17); studioFill.target.position.set(0, 1, 18); scene.add(studioFill, studioFill.target);
const jungleSky = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f93e0'); gr.addColorStop(0.6, '#bfe0f0'); gr.addColorStop(1, '#f2e6c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

function applyState(st) {
  const isSky = st === 'sky', isStudio = st === 'studio';
  sky.visible = isSky; jungle.visible = !isSky; studio.visible = isStudio; gapJungle.visible = st === 'jungle';
  studioKey.visible = studioFill.visible = isStudio;
  cable.visible = harness.visible = false; clapper.visible = false;
  if (isSky) {
    scene.background = skyTex; scene.fog = new THREE.Fog(0xcfe4fb, 70, 260);
    hemi.color.set(0xd6ecff); hemi.groundColor.set(0xf2f4f8); hemi.intensity = 1.25;
    sun.color.set(0xfff0d8); sun.intensity = 2.7; sun.position.set(SKY_X - 25, 40, 30); sun.target.position.set(SKY_X, 0, 0);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 }); sun.shadow.camera.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.9;
  } else {
    scene.background = jungleSky; scene.fog = new THREE.Fog(isStudio ? 0xcfd8e0 : 0xa8c89a, 26, 80);
    hemi.color.set(isStudio ? 0xe0ecff : 0xd8f0c0); hemi.groundColor.set(0x5a5a40); hemi.intensity = isStudio ? 1.0 : 1.05;
    sun.color.set(0xffd9a0); sun.intensity = isStudio ? 2.6 : 3.0; sun.position.set(-14, 22, 10); sun.target.position.set(0, 0, 2);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26 }); sun.shadow.camera.updateProjectionMatrix();
    renderer.toneMappingExposure = 0.92;
  }
}
const STATE_OF = id => id[0] === 'K' ? 'sky' : (id[0] === 'R' || id[0] === 'E') ? 'studio' : 'jungle';

// ---------- camera ----------
function cam(from, to, tgtFrom, tgtTo, t, fov = 70, off = null) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  if (off) { p.add(off); q.add(off); }
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
}
const SKYO = V(SKY_X, 0, 0);
const camK = (a, b, c, d, t, fov) => cam(a, b, c, d, t, fov, SKYO);
const bob = (n, ph = 0, a = 0.02) => Math.abs(Math.sin(n * 0.21 + ph)) * a;
const OP = V(RING.orest[0], 0, RING.orest[1]);

// ---------- shots ----------
function setupShot(id, n, t) {
  const st = STATE_OF(id); applyState(st);
  cards.forEach(c => c.reset()); umbrella.visible = false; umbrella.userData.canopy.scale.setScalar(1); hidePuffs();
  island.position.set(0, 0, 0); island.rotation.set(0, 0, 0); island.visible = true; cloudsHigh.visible = true; passClouds.visible = false; cloudSea.position.y = 0;
  gauge.userData.needle.rotation.z = 0.9; gauge.userData.lamp.material.emissiveIntensity = 0;
  engines.forEach(({ prop }, k) => (prop.rotation.z = n * 0.9 + k));
  camA.tally.material.emissiveIntensity = 3; jibArm.rotation.x = 0.05;
  boom.visible = false;
  scene.updateMatrixWorld(true);
  const tt = n / FPS;
  switch (id) {
    // ----- hook -----
    case 'H1_tribe': {
      orest.at(-0.2, 0, 2.5).set({ feather: '#f2c230', arms: 'spear', expr: 'determined' });
      [[-1.5, 2.0], [1.0, 2.2], [1.9, 1.4], [-2.4, 1.3], [-0.6, 0.6], [0.6, 0.4]].forEach(([x, z], i) => tribe[i].at(x, 0, z).set({ expr: i % 2 ? 'smug' : 'neutral' }));
      chief.at(0.05, 0, -0.9);
      cards.forEach((c, i) => (c.mesh.position.y = bob(n, i, 0.02)));
      cam(V(0.6, 1.9, 6.7), V(0.2, 1.8, 5.5), V(-0.1, 1.35, 1.6), V(-0.2, 1.4, 1.8), t); break; }
    case 'H2_chief': {
      tribeRing({ 2: { expr: 'smug' } }); chief.set({ expr: 'neutral' });
      cam(V(1.0, 1.85, -0.6), V(0.7, 1.8, -1.1), V(0, 1.62, -2.6), V(0, 1.64, -2.6), t); break; }
    case 'H3_orest': {
      orest.at(...OP.toArray()).set({ feather: t > 0.45 ? '#f2c230' : undefined, arms: t > 0.45 ? 'hips' : 'wave', expr: t > 0.45 ? 'determined' : 'smile' });
      orest.mesh.position.y = t > 0.45 && t < 0.55 ? 0.04 : 0;
      cam(V(-0.55, 1.65, 0.6), V(-0.3, 1.62, 1.0), V(0, 1.45, 2.4), V(0, 1.47, 2.4), t); break; }
    // ----- sky city -----
    case 'K1_city': {
      skyFolk.forEach((c, i) => c.at(-2 + i * 1.1, 0, 1 - (i % 2) * 1.4));
      cam(V(-24, 5.5, 27), V(-18, 4.2, 22), V(0, 1.5, 0), V(0, 1, 0), t, 66, SKYO); break; }
    case 'K2_street': {
      [[-1.8, 0.9], [-0.2, -0.6], [1.5, 0.7], [-0.9, -2.2], [2.5, -1.8]].forEach(([x, z], i) => skyFolk[i].at(x, 0, z).set({ arms: i % 2 ? 'wave' : 'down' }));
      orest.at(SKY_X + 0.5, 0, 2.0).set({ arms: 'wave', expr: 'happy' });
      cards.forEach((c, i) => (c.mesh.position.y = bob(n, i * 1.7, 0.03)));
      camK(V(-2.8, 1.9, 6.0), V(-1.2, 1.8, 5.2), V(0.1, 1.3, 0.4), V(0.4, 1.3, 0.4), t); break; }
    case 'K2b_edge': {
      skyFolk[3].at(8.4, 0, 9.0).set({ arms: 'hips', expr: 'smile' }); skyFolk[0].at(7.0, 0, 8.6).set({ arms: 'wave' });
      camK(V(5.4, 1.9, 7.0), V(6.0, 1.85, 7.6), V(10.4, 0.4, 12.2), V(10.6, 0.2, 12.6), t); break; }
    case 'K3_engine': {
      engines[0].prop.rotation.z = 46 * 0.9 * (t - t * t * 0.46);
      const ex = island.localToWorld(V(0.7, -1.2, 15.0)); showPuffs(ex, V(0.3, 0.9, 0.4).normalize(), n, t, { count: Math.round(4 + t * 8), size: 0.45, color: 0x4a4a50 });
      camK(V(4.2, 0.6, 19.2), V(3.0, 0.1, 18.4), V(0.2, -1.2, 14.6), V(0, -1.4, 14.6), t); break; }
    case 'K4_gauge': {
      gauge.userData.needle.rotation.z = lerp(-0.2, 1.15, smooth(t * 1.4));
      gauge.userData.lamp.material.emissiveIntensity = (n >> 3) % 2 ? 4 : 0.3;
      const g = gauge.localToWorld(V(0, 0.84, 0.26));
      cam(g.clone().add(V(0.22, 0.5, 1.25)), g.clone().add(V(0.1, 0.38, 0.95)), g, g, t, 60); break; }
    case 'K5_fall': {
      const k = t * t; island.position.y = -k * 26; island.rotation.z = k * 0.18; island.rotation.x = k * 0.1;
      engines.forEach(({ prop }, i) => (prop.rotation.z = i + n * 0.05));
      const ex = island.localToWorld(V(0.7, -1.2, 15.0)); showPuffs(ex, V(0, 1, 0), n, t, { count: 8, size: 0.8, color: 0x44454a });
      camK(V(-21, 2.5, 25), V(-19, 1.5, 23), V(0, -2, 0), V(0, -9, 0), t, 70); break; }
    case 'K6_umbrella': case 'K7_float': {
      island.visible = false; passClouds.visible = true; cloudsHigh.visible = false;
      const fall = (n - 435) * 0.06; passList.forEach(c => { c.position.y = ((c.userData.y0 + fall * 1.0 + 30) % 60) - 30; });
      const y = 0.0; const O = FLOAT.clone();
      orest.at(SKY_X + O.x, y, O.z); orest.contact.visible = false; umbrella.visible = true;
      const open = id === 'K6_umbrella' ? smooth((t - 0.1) / 0.3) : 1; umbrella.userData.canopy.scale.set(lerp(0.25, 1, open), lerp(1.5, 1, open), lerp(0.25, 1, open));
      orest.set({ arms: 'umbrella', expr: id === 'K6_umbrella' ? (open < 1 ? 'shock' : 'smile') : 'happy', legs: 'jump' });
      orest.mesh.position.y = Math.sin(n * 0.12) * 0.06; orest.tilt = Math.sin(n * 0.09) * 0.05;
      cloudSea.position.y = -3 + fall * 0.3;
      const c = V(SKY_X + O.x, 0, O.z);
      if (id === 'K6_umbrella') cam(c.clone().add(V(2.2, 2.2, 4.2)), c.clone().add(V(1.6, 2.0, 3.4)), c.clone().add(V(0, 1.7, 0)), c.clone().add(V(0, 1.75, 0)), t, 70);
      else cam(c.clone().add(V(-1.3, 1.75, 1.7)), c.clone().add(V(-0.8, 1.72, 1.4)), c.clone().add(V(0.1, 1.55, 0)), c.clone().add(V(0.15, 1.6, 0)), t, 64);
      break; }
    // ----- jungle -----
    case 'J1_descend': {
      tribeRing(); const y = lerp(6.5, 0.0, smooth(t * 1.05));
      orest.at(OP.x, y, OP.z).set({ arms: 'umbrella', expr: 'smile', legs: y > 0.05 ? 'jump' : 'stand' }); umbrella.visible = true; orest.contact.visible = y < 0.3;
      cam(V(2.6, y + 1.75, 5.6), V(2.2, y + 1.7, 5.0), V(OP.x, y + 1.35, OP.z), V(OP.x, y + 1.4, OP.z), t); break; }
    case 'J2_tribe': {
      tribeRing({ 1: { expr: 'worried' }, 3: { expr: 'smug' } }); cards.forEach((c, i) => (c.mesh.position.y = bob(n, i, 0.015)));
      cam(V(0.5, 1.95, 3.9), V(0.2, 1.85, 3.0), V(0, 1.35, -2.2), V(0, 1.35, -2.3), t); break; }
    case 'J3_chief': {
      tribeRing(); chief.set({ expr: 'neutral' });
      cam(V(-0.7, 1.85, -0.5), V(-0.5, 1.82, -0.95), V(0, 1.64, -2.6), V(0, 1.64, -2.6), t); break; }
    case 'J4_orest': {
      orest.at(...OP.toArray()).set({ expr: 'worried', arms: 'down' }); orest.mesh.rotation.z = 0;
      cam(V(-0.6, 1.68, 0.7), V(-0.4, 1.64, 0.95), V(0, 1.45, 2.4), V(0, 1.45, 2.4), t); break; }
    case 'J5_orest_det': {
      orest.at(...OP.toArray()).set({ expr: 'determined', arms: 'hips', feather: '#f2c230' });
      tribe[2].at(-1.2, 0, 3.4); tribe[3].at(1.3, 0, 3.6);
      cam(V(0.7, 1.72, 0.4), V(0.45, 1.66, 0.85), V(0, 1.45, 2.4), V(0, 1.46, 2.4), t); break; }
    // ----- trials -----
    case 'T1_bug': {
      tribeRing(); chief.at(0.75, 0, 1.35).set({ arms: 'bug', expr: 'smug' });
      orest.at(-0.45, 0, 2.15).set({ feather: '#f2c230', expr: 'shock', arms: 'down' });
      cam(V(2.7, 1.9, 3.9), V(2.25, 1.85, 3.35), V(0.15, 1.4, 1.7), V(0.15, 1.42, 1.7), t); break; }
    case 'T2_chew': {
      orest.at(...OP.toArray()).set({ feather: '#f2c230', expr: t < 0.62 ? 'chew' : 'smile', arms: 'down' });
      orest.mesh.scale.set(1 + Math.sin(n * 0.9) * 0.015, 1 - Math.sin(n * 0.9) * 0.015, 1);
      tribe[0].at(-1.3, 0, 3.6).set({ expr: 'shock' });
      cam(V(-0.65, 1.66, 0.85), V(-0.45, 1.63, 1.15), V(0, 1.45, 2.4), V(0, 1.46, 2.4), t); break; }
    case 'T3_dance': case 'T4_dance_orest': {
      const all = [chief, ...tribe, orest];
      const spin = tt * 0.9;
      all.forEach((c, i) => { const a = spin + i / all.length * Math.PI * 2, rad = 2.5; c.at(Math.sin(a) * rad, 0, Math.cos(a) * rad);
        const step = ((n >> 3) + i) % 2; c.set({ arms: step ? 'dance' : 'dance2', legs: step ? 'walk' : 'stand', expr: 'happy' }); c.mesh.position.y = bob(n * 1.6, i, 0.06); });
      orest.set({ feather: '#f2c230' });
      if (id === 'T3_dance') {
        const a = 0.35 - t * 0.6; cam(V(Math.sin(a) * 6.2, 2.1, Math.cos(a) * 6.2), V(Math.sin(a - 0.1) * 5.6, 2.0, Math.cos(a - 0.1) * 5.6), V(0, 1.1, 0), V(0, 1.1, 0), t);
      } else {
        const fall = smooth((t - 0.74) / 0.12);
        const p = V(0.6, 0, 2.8); orest.at(p.x, 0, p.z);
        if (fall > 0) { orest.set({ arms: 'up', legs: 'stand', expr: 'sleep' }); orest.tilt = -fall * Math.PI / 2; orest.mesh.position.y = 0; orest.contact.visible = false; }
        else { const fr = (n >> 2) % 2; orest.set({ arms: fr ? 'dance' : 'dance2', legs: fr ? 'walk' : 'jump', expr: 'happy' }); orest.tilt = Math.sin(n * 0.8) * 0.12; orest.mesh.position.y = bob(n * 2.2, 0, 0.1); }
        cam(V(1.9, 1.75, 5.4), V(1.7, 1.7, 4.8), V(lerp(0.6, 1.4, fall), lerp(1.35, 0.7, fall), 2.8), V(lerp(0.6, 1.4, fall), lerp(1.35, 0.7, fall), 2.8), t);
      }
      break; }
    case 'T5_jump': {
      tribeRing({ 0: { expr: 'shock' }, 1: { expr: 'shock' }, 4: { expr: 'worried' } }); chief.set({ expr: 'neutral' });
      const run = clamp01((t - 0.42) / 0.5), x = lerp(-3.4, 3.2, run), air = clamp01((x + 1.4) / 2.8);
      const yj = air > 0 && air < 1 ? Math.sin(air * Math.PI) * 1.5 : 0;
      orest.at(x, yj, 0.5).set({ feather: '#f2c230', legs: yj > 0 ? 'jump' : ((n >> 2) % 2 ? 'walk' : 'stand'), arms: yj > 0 ? 'up' : 'dance', expr: yj > 0 ? 'shock' : 'determined' });
      orest.contact.visible = yj < 0.2; orest.tilt = yj > 0 ? -0.25 : 0;
      cam(V(x * 0.55 - 0.4, 1.95 + yj, 5.8), V(x * 0.55, 1.9 + yj, 5.4), V(x * 0.8, 1.2 + yj * 0.6, 0.4), V(x * 0.8, 1.2 + yj * 0.6, 0.4), t); break; }
    case 'T6_smoke': {
      tribeRing({ 0: { expr: 'happy' }, 1: { expr: 'happy' }, 2: { expr: 'happy' }, 3: { expr: 'happy' } }); chief.set({ expr: 'smile' });
      const hop = Math.abs(Math.sin(t * Math.PI * 4)) * 0.18;
      orest.at(3.0, 0, 0.6).set({ feather: '#f2c230', expr: 'shock', arms: 'up', legs: hop > 0.05 ? 'jump' : 'stand' }); orest.mesh.position.y = hop;
      const bum = orest.group.position.clone().add(V(-0.15, 0.85 + hop, -0.12)); showPuffs(bum, V(-0.2, 1, -0.1).normalize(), n, t, { count: 10, size: 0.22, spread: 0.12, period: 0.5, color: 0x5a5a5e });
      cam(V(4.6, 1.85, 3.9), V(4.3, 1.8, 3.4), V(2.7, 1.25, 0.5), V(2.8, 1.3, 0.5), t); break; }
    case 'T7_spear': {
      tribeRing(); chief.set({ arms: t > 0.3 ? 'spearUp' : 'spear', expr: 'determined' });
      orest.at(-1.0, 0, -1.1).set({ feather: '#f2c230', expr: 'cry', arms: 'down' });
      cam(V(1.1, 1.95, 0.9), V(0.75, 1.9, 0.2), V(0, 1.75, -2.6), V(0, 1.8, -2.6), t); break; }
    case 'T8_cry': {
      orest.at(...OP.toArray()).set({ feather: '#f2c230', expr: 'cry', arms: 'down' }); orest.mesh.position.y = Math.sin(n * 0.7) * 0.01;
      cam(V(0.5, 1.64, 1.05), V(0.35, 1.62, 1.25), V(0, 1.47, 2.4), V(0, 1.48, 2.4), t, 62); break; }
    // ----- reveal -----
    case 'R1_director': {
      director.at(0.9, 0, 20.4).set({ arms: 'megaphone', expr: 'determined' }); director.mesh.scale.set(1 + Math.sin(n * 1.4) * 0.02, 1, 1);
      crew[0].at(1.9, 0, 19.0); crew[1].at(-1.4, 0, 19.6);
      cam(V(-0.45, 1.75, 18.6), V(-0.15, 1.72, 18.95), V(0.9, 1.48, 20.4), V(0.9, 1.5, 20.4), t); break; }
    case 'R2_pullback': {
      tribeRing({ 0: { expr: 'smile' }, 3: { expr: 'smile' } }); orest.at(...OP.toArray()).set({ feather: '#f2c230', expr: 'cry', arms: 'down' });
      director.at(1.5, 0, 21.0).set({ arms: 'megaphone' }); crew[0].at(2.4, 0, 19.2); crew[1].at(-2.8, 0, 18.4).set({ arms: 'up' }); crew[2].at(-5.8, 0, 19.4);
      boom.visible = true; boom.position.set(-2.8 + 0.2, 2.15, 18.4); boom.rotation.set(0, Math.PI / 2 + 0.2, -0.45);
      const k = move(t);
      camera.position.set(lerp(0.4, 0.3, k), lerp(1.75, 3.3, k), lerp(5.4, 25.5, k)); camera.lookAt(0, lerp(1.4, 1.6, k), lerp(0, 2, k)); camera.fov = lerp(66, 74, k); camera.updateProjectionMatrix();
      break; }
    case 'R3_crew': {
      tribe[1].at(-4.3, 0, 20.6).set({ arms: 'phone', expr: 'smile' }); tribe[3].at(-3.3, 0, 21.0).set({ arms: 'phone', expr: 'neutral' });
      tribe[0].at(-5.6, 0, 20.4).set({ arms: 'cup', expr: 'smile', hat: undefined, hair: 'short', hairColor: '#2a1d17' });
      tribe[5].at(-2.3, 0, 20.2).set({ arms: 'phone', expr: 'happy' });
      cards.forEach((c, i) => (c.mesh.position.y = bob(n * 0.6, i, 0.015)));
      cam(V(-1.6, 1.8, 24.4), V(-2.4, 1.76, 23.8), V(-4.0, 1.35, 20.6), V(-4.0, 1.35, 20.6), t); break; }
    case 'R4_sign': {
      camA.tally.material.emissiveIntensity = (n >> 3) % 2 ? 4 : 0.6;
      const m = monitor.localToWorld(V(0, 1.5, 0.05));
      cam(m.clone().add(V(-0.05, 0.25, 1.4)), m.clone().add(V(0.05, 0.12, 1.0)), m.clone().add(V(0, 0.1, 0)), m, t, 62); break; }
    case 'R5_coffee': {
      const off = t > 0.3, w = smooth((t - 0.35) / 0.65);
      const p = V(lerp(-1.6, -4.3, w), 0, lerp(18.8, 20.9, w));
      chief.at(p.x, 0, p.z).set(off ? { hat: undefined, hair: 'bald', hairColor: '#2a1d17', arms: 'down', legs: (n >> 3) % 2 && w > 0 && w < 1 ? 'walk' : 'stand', expr: 'smile', paint: undefined } : { arms: 'down', expr: 'neutral' });
      chief.mesh.position.y = off && w < 1 ? bob(n, 0, 0.03) : 0;
      tribe[1].at(-5.8, 0, 21.0).set({ arms: 'phone', expr: 'smile' });
      cam(V(p.x + 1.4, 1.95, p.z + 2.8), V(p.x + 1.2, 1.92, p.z + 2.6), V(p.x - 0.2, 1.55, p.z), V(p.x - 0.4, 1.55, p.z), t); break; }
    case 'R6_gummy': {
      orest.at(4.5, 0, 22.3).set({ feather: '#f2c230', expr: 'shock', arms: 'down' });
      gummies.forEach((g, i) => (g.rotation.y = i + tt * 0.2));
      cam(V(4.95, 1.82, 24.9), V(4.75, 1.76, 24.45), V(4.5, 1.25, 22.8), V(4.5, 1.3, 22.7), t, 62); break; }
    // ----- ending -----
    case 'E1_contract': {
      orest.at(-0.9, 0, 20.3).set({ feather: '#f2c230', badge: 'АКТОР', expr: 'happy', arms: 'clipboard' });
      director.at(0.2, 0, 20.6).set({ arms: 'wave', expr: 'smile' }); crew[2].at(1.3, 0, 21.4);
      orest.mesh.position.y = Math.max(0, Math.sin(t * Math.PI * 3)) * 0.05;
      cam(V(-1.3, 1.85, 23.6), V(-0.8, 1.8, 23.0), V(-0.4, 1.4, 20.4), V(-0.35, 1.42, 20.4), t); break; }
    case 'E2_role': {
      const tip = jibTip(lerp(0.32, 0.3, t)); const y = lerp(3.4, 3.0, t);
      orest.at(tip.x, y, tip.z).set({ feather: '#f2c230', badge: 'АКТОР', arms: 'umbrella', legs: 'jump', expr: 'smug' }); orest.contact.visible = false; umbrella.visible = true;
      orest.tilt = Math.sin(n * 0.11) * 0.06; orest.mesh.position.y = Math.sin(n * 0.13) * 0.04;
      cable.visible = harness.visible = true; cable.position.copy(tip); cable.scale.y = tip.y - (y + 1.62); harness.position.set(tip.x, y + 1.25, tip.z);
      tribeRing(); crew[0].at(1.6, 0, 17.6);
      const c = V(tip.x, y, tip.z);
      cam(c.clone().add(V(2.4, 1.85, 4.0)), c.clone().add(V(1.6, 1.8, 3.4)), c.clone().add(V(0, 1.4, 0)), c.clone().add(V(0, 1.45, 0)), t); break; }
    case 'E3_fall': {
      const tip = jibTip(lerp(0.3, 0.02, smooth(t))); const y = Math.max(0, lerp(3.0, -0.2, smooth(t)));
      orest.at(tip.x, y, tip.z).set({ feather: '#f2c230', arms: 'umbrella', legs: y > 0.05 ? 'jump' : 'stand', expr: 'happy' }); umbrella.visible = true; orest.contact.visible = y < 0.3;
      cable.visible = harness.visible = true; cable.position.copy(tip); cable.scale.y = Math.max(0.01, tip.y - (y + 1.62)); harness.position.set(tip.x, y + 1.25, tip.z);
      tribeRing({ 0: { expr: 'shock' }, 1: { expr: 'shock' } });
      const c = V(tip.x, y, tip.z);
      cam(c.clone().add(V(2.2, 1.85, 4.6)), c.clone().add(V(1.7, 1.8, 3.8)), c.clone().add(V(0, 1.35, 0)), c.clone().add(V(0, 1.4, 0)), t); break; }
    case 'E4_slate': {
      const tip = jibTip(0.02); orest.at(tip.x, 0, tip.z).set({ feather: '#f2c230', arms: 'umbrella', expr: 'happy' }); umbrella.visible = true;
      cable.visible = harness.visible = true; cable.position.copy(tip); cable.scale.y = tip.y - 1.62; harness.position.set(tip.x, 1.25, tip.z);
      tribeRing({ 0: { expr: 'smug' } }); director.at(tip.x + 1.6, 0, tip.z + 1.4).set({ arms: 'facepalm', expr: 'worried' });
      const c = V(tip.x, 0, tip.z);
      cam(c.clone().add(V(0.9, 1.78, 3.4)), c.clone().add(V(0.6, 1.7, 2.5)), c.clone().add(V(0.2, 1.45, 0)), c.clone().add(V(0.25, 1.5, 0)), t, 66);
      // clapper in front of the lens: clap at ~0.22, then drops out of frame
      clapper.visible = true; const fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion);
      const drop = smooth((t - 0.32) / 0.18);
      clapper.position.copy(camera.position).addScaledVector(fwd, 0.62).addScaledVector(up, -0.05 - drop * 0.9); clapper.quaternion.copy(camera.quaternion);
      clapper.userData.hinge.rotation.z = t < 0.22 ? lerp(0.5, 0, smooth(t / 0.22)) : 0;
      break; }
  }
  // per-frame world animation
  if (jungle.visible) {
    flames.forEach((f, i) => { const s = 0.8 + Math.sin(tt * 9 + i * 1.7) * 0.18 + Math.sin(tt * 23 + i) * 0.08; f.scale.set(1 + Math.sin(tt * 7 + i) * 0.1, s * (1.1 - i * 0.06), 1); f.rotation.z = Math.sin(tt * 5 + i * 2) * 0.12; });
    fireLight.intensity = 14 + Math.sin(tt * 13) * 2.5 + Math.sin(tt * 29) * 1.5;
    const pa = embers.geometry.attributes.position; for (let i = 0; i < 60; i++) { const r = rng(i + 7), ph = (tt * (0.3 + r() * 0.4) + r()) % 1; pa.setXYZ(i, (r() - 0.5) * 0.6 + Math.sin(tt * 3 + i) * 0.15 * ph, 0.4 + ph * 3.2, (r() - 0.5) * 0.6); } pa.needsUpdate = true;
  }
  island.traverse(o => { if (o.userData.flag) o.rotation.y = Math.sin(tt * 4 + o.position.x) * 0.35; });
  cards.forEach(c => c.group.visible && billboard(c, camera.position));
  const dbg = P.get('dbg') || '';
  if (dbg.includes('nosun')) sun.visible = false;
  if (dbg.includes('noenv')) scene.environment = null;
  if (dbg.includes('nopass')) { passClouds.visible = false; cloudSea.visible = false; }
}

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
