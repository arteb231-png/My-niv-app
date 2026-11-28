import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawCharacter, drawZ, drawDeer, CROWD, VITALIK, SCIENTIST, GENERAL } from './characters.js';
const CUT = new URLSearchParams(location.search).get('cut') || 'demo';
const { SHOTS, SUBS, FPS, TOTAL } = CUT === 'full' ? await import('./timeline_full.js') : await import('./timeline.js');

await Promise.all(['900','800','700'].map(w => document.fonts.load(`${w} 60px Inter`)));
const P = new URLSearchParams(location.search);
const W = +(P.get('w') || 1080), H = +(P.get('h') || 1920);

// ---------- deterministic helpers ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = t => Math.min(1, Math.max(0, t));
// mostly-linear ease: always moving, never a dead stop (STYLE §5)
const move = t => 0.65 * t + 0.35 * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}

// ---------- renderer / post ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, W / H, 0.05, 200);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.4, 1.6);
composer.addPass(bloom);
const vignette = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 0.16 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; d.x*=.75; float v=1.-amount*smoothstep(.2,.75,length(d)*1.4); gl_FragColor=vec4(c.rgb*v,c.a); }',
});
composer.addPass(new OutputPass());
composer.addPass(vignette);

// ---------- materials & textures ----------
const floorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#6b7480'; g.fillRect(0, 0, w, h);
  const r = rng(3);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},255,${r() * 0.03})`; g.fillRect(r() * w, r() * h, 3, 3); }
  g.strokeStyle = '#454c56'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  g.fillStyle = '#3d434c'; for (const [x, y] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(13, 40);
const wallTex = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#62738c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#56667d'; g.fillRect(0, 0, w, 60); g.fillRect(0, h - 120, w, 120);
  g.strokeStyle = '#47546a'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#e9b934'; for (let i = -4; i < 12; i++) { g.save(); g.translate(i * 40, h - 60); g.rotate(-0.6); g.fillRect(0, 0, 18, 90); g.restore(); }
});
wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(10, 1);
const metal = new THREE.MeshStandardMaterial({ color: 0xc9d2dc, roughness: 0.35, metalness: 0.6 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x4d596b, roughness: 0.5, metalness: 0.5 });
const podWhite = new THREE.MeshStandardMaterial({ color: 0xbfc8d2, roughness: 0.35, metalness: 0.15 });

// soft "cylinder" normal map so flat cards get a lit side and a shadow side (STYLE §2.5)
const cardNormal = canvasTex(128, 4, (g, w) => {
  for (let x = 0; x < w; x++) { const nx = (x / (w - 1) - 0.5) * 1.1; const nz = Math.sqrt(1 - nx * nx * 0.9);
    g.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},128,${Math.round((nz * 0.5 + 0.5) * 255)})`; g.fillRect(x, 0, 1, 4); }
}, false);

const contactTex = canvasTex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(10,8,8,0.75)'); gr.addColorStop(1, 'rgba(10,8,8,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});

// ---------- cards ----------
const texCache = new Map();
function charTex(opts) {
  const key = JSON.stringify(opts);
  if (!texCache.has(key)) { const t = new THREE.CanvasTexture(drawCharacter(opts)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(key, t); }
  return texCache.get(key);
}
const CARD_H = 2.3, CARD_W = CARD_H / 2;
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H); cardGeo.translate(0, CARD_H / 2 - CARD_H * 0.024, 0); // feet at y=0
class Card {
  constructor(opts, { shadow = true, contact = true } = {}) {
    this.opts = opts;
    this.mat = new THREE.MeshStandardMaterial({ map: charTex(opts), normalMap: cardNormal, normalScale: new THREE.Vector2(1, 1), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, metalness: 0 });
    this.mesh = new THREE.Mesh(cardGeo, this.mat);
    this.mesh.castShadow = shadow;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.mat.map, alphaTest: 0.5 });
    this.group = new THREE.Group(); this.group.add(this.mesh);
    if (contact) {
      this.contact = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
      this.contact.rotation.x = -Math.PI / 2; this.contact.position.y = 0.006; this.group.add(this.contact);
    }
  }
  set(opts) { const o = { ...this.opts, ...opts }; const t = charTex(o); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } }
  face(cam) { const p = this.group.getWorldPosition(new THREE.Vector3()); this.mesh.rotation.y = Math.atan2(cam.x - p.x, cam.z - p.z) - (this.group.parent ? this.group.parent.getWorldQuaternion(new THREE.Quaternion()).angleTo(new THREE.Quaternion()) * 0 : 0); }
}
function billboard(card, cam) { // rotate around Y only, in world space
  const p = card.group.getWorldPosition(new THREE.Vector3());
  const parentQ = card.group.parent.getWorldQuaternion(new THREE.Quaternion());
  const want = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(cam.x - p.x, cam.z - p.z));
  card.mesh.quaternion.copy(parentQ.invert().multiply(want));
}

// ---------- hall ----------
const hall = new THREE.Group(); scene.add(hall);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.25 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -14); floor.receiveShadow = true; hall.add(floor);
const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7, metalness: 0.15 });
for (const s of [-1, 1]) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), wallMat);
  wall.position.set(s * 6.5, 4.5, -14); wall.rotation.y = -s * Math.PI / 2; wall.receiveShadow = true; hall.add(wall);
  for (let z = 6; z > -34; z -= 4) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5), darkMetal); rib.position.set(s * 6.3, 4.5, z); rib.castShadow = rib.receiveShadow = true; hall.add(rib); }
}
const back = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), wallMat); back.position.set(0, 4.5, -34); back.receiveShadow = true; hall.add(back);
const front = new THREE.Mesh(new THREE.PlaneGeometry(13, 9), wallMat); front.position.set(0, 4.5, 6); front.rotation.y = Math.PI; hall.add(front);
// wall sign
const signTex = canvasTex(1024, 192, (g, w, h) => {
  g.fillStyle = '#1b2430'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9b934'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#f3f6f9'; g.font = '900 92px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('КРІОСХОВИЩЕ №1', w / 2, h / 2 + 4);
});
const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.12 }));
sign.position.set(0, 7.2, -33.9); hall.add(sign);
const counterTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#0d1820'; g.fillRect(0, 0, w, h); g.fillStyle = '#5ef2ff'; g.font = '900 60px Inter'; g.textAlign = 'center';
  g.fillText('ЛЮДСТВО', w / 2, 90); g.font = '900 120px Inter'; g.fillText('100', w / 2, 220);
});
const counter = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshStandardMaterial({ map: counterTex, emissive: 0xffffff, emissiveMap: counterTex, emissiveIntensity: 1.1 }));
counter.position.set(-6.45, 4.2, -4); counter.rotation.y = Math.PI / 2; hall.add(counter);

// ceiling panels (some removed later = roof hole)
const ceiling = new THREE.Group(); hall.add(ceiling);
const ceilMat = new THREE.MeshStandardMaterial({ color: 0x5e6b82, roughness: 0.8, metalness: 0.2 });
const holePanels = [];
for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 10; iz++) {
  const x = -4.875 + ix * 3.25, z = 4 - iz * 4;
  const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 3.95), ceilMat); p.position.set(x, 9, z); p.castShadow = true; ceiling.add(p);
  if (((ix === 1 || ix === 2) && (z <= -4 && z >= -12)) || (ix === 3 && (z === 0 || z === -4))) holePanels.push(p);
}
const stripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 3 });
const strips = [];
for (const x of [-3.2, 3.2]) for (let z = 4; z > -34; z -= 4) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 3.2), stripMat); s.position.set(x, 8.8, z); hall.add(s); strips.push(s); }

// ---------- pods ----------
const LED_ON = new THREE.Color(0x39e6ff);
function makePod() {
  const pod = new THREE.Group(), inner = new THREE.Group(); pod.add(inner); inner.rotation.x = -0.16;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.88, 0.36, 40), metal); base.position.y = 0.18; base.castShadow = base.receiveShadow = true; pod.add(base);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x0a1a20, emissive: LED_ON.clone(), emissiveIntensity: 3 });
  const led = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.03, 8, 48), ledMat); led.rotation.x = Math.PI / 2; led.position.y = 0.37; pod.add(led);
  const backShell = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.55, 8, 32), podWhite); backShell.scale.z = 0.42; backShell.position.set(0, 1.62, -0.34); backShell.castShadow = backShell.receiveShadow = true; inner.add(backShell);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 10, 48), metal); rim.scale.y = 1.85; rim.position.set(0, 1.62, -0.1); inner.add(rim);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.7, 0.02), ledMat); strip.position.set(0, 1.62, -0.52); inner.add(strip);
  const hinge = new THREE.Group(); hinge.position.set(0.64, 0, -0.1); inner.add(hinge);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.12, roughness: 0.1, metalness: 0, clearcoat: 0.6, envMapIntensity: 0.35, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CapsuleGeometry(0.64, 1.55, 8, 32), glassMat); glass.scale.z = 0.62; glass.position.set(-0.64, 1.62, 0.12); hinge.add(glass);
  const slot = new THREE.Group(); slot.position.set(0, 0.62, -0.02); inner.add(slot); // card lives here
  pod.userData = { inner, hinge, glassMat, ledMat, slot };
  return pod;
}
function setLid(pod, open) { pod.userData.hinge.rotation.y = 1.95 * open; }
const pods = [];
for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
  const pod = makePod(); pod.position.set(side * 3.3, 0, -1.6 - i * 2.5); pod.rotation.y = -side * Math.PI / 2;
  hall.add(pod); pods.push({ pod, side, i });
}
const podL = i => pods.find(p => p.side === -1 && p.i === i).pod;
const podR = i => pods.find(p => p.side === 1 && p.i === i).pod;

// sleepers in all pods (hidden at the start)
const sleepers = [];
pods.forEach(({ pod }, k) => {
  const base = CROWD[k % CROWD.length];
  const c = new Card({ ...base, expr: 'sleep', arms: 'crossed' }, { contact: false });
  c.group.scale.setScalar(0.92); pod.userData.slot.add(c.group); c.group.visible = false; sleepers.push(c);
  pod.userData.sleeper = c;
});

// ---------- console + alarm screen ----------
const consoleG = new THREE.Group(); consoleG.position.set(1.7, 0, 1.3); consoleG.rotation.y = -0.38; hall.add(consoleG);
const desk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 0.8), darkMetal); desk.position.y = 0.5; desk.castShadow = desk.receiveShadow = true; consoleG.add(desk);
const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.9), new THREE.MeshStandardMaterial({ color: 0x3a4452, roughness: 0.65, metalness: 0.25 })); top.position.set(0, 1.05, 0.05); top.rotation.x = 0.25; consoleG.add(top);
const keyMat = new THREE.MeshStandardMaterial({ color: 0x1a2530, emissive: 0x39e6ff, emissiveIntensity: 0.9 });
const keyHot = new THREE.MeshStandardMaterial({ color: 0x301a1a, emissive: 0xff5040, emissiveIntensity: 2.5 });
const keys = [];
const DIG = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
const keyMats = DIG.map(d => { const t = canvasTex(64, 64, (g) => { g.translate(32, 32); g.rotate(Math.PI); g.translate(-32, -32); g.fillStyle = '#16212b'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#9ff6ff'; g.font = '900 44px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d, 32, 34); });
  return [new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9 }), new THREE.MeshStandardMaterial({ map: t, color: 0xff8070, emissive: 0xff5040, emissiveMap: t, emissiveIntensity: 2.2 })]; });
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.11), [keyMat, keyMat, keyMats[r * 4 + c][0], keyMat, keyMat, keyMat]); k.userData.mats = keyMats[r * 4 + c]; k.position.set(-0.3 + c * 0.2, 1.1 - r * 0.02, -0.12 + r * 0.14); k.rotation.x = 0.25; consoleG.add(k); keys.push(k); }
const stand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 0.16), darkMetal); stand.position.set(0, 1.8, -0.36); stand.castShadow = true; consoleG.add(stand);
const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.66, 0.14), darkMetal); screenFrame.position.set(0, 2.95, -0.34); screenFrame.castShadow = true; consoleG.add(screenFrame);
function screenTex(label, value, old = false) {
  const [num, unit = ''] = value.split(/ (?=[А-ЯІЇЄ])/);
  return canvasTex(860, 760, (g, w, h) => {
    g.fillStyle = old ? '#0a120c' : '#08141c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(0, y, w, 2); }
    const col = old ? '#ffb347' : '#5ef2ff';
    g.fillStyle = col; g.textAlign = 'center'; g.font = '800 72px Inter'; g.fillText(label, w / 2, 130);
    let fs = 230; g.font = `900 ${fs}px Inter`; while (g.measureText(num).width > w * 0.9) { fs -= 8; g.font = `900 ${fs}px Inter`; }
    g.fillText(num, w / 2, 400); g.font = '900 120px Inter'; g.fillText(unit, w / 2, 560);
    if (old) { g.fillStyle = old === 'warn' ? '#ff4a3a' : col; g.font = '900 64px Inter'; g.fillText('⚠ БАТАРЕЯ 3%', w / 2, 690); }
  });
}
const SCREENS = {
  s10: screenTex('ПІДЙОМ ЧЕРЕЗ:', '10 РОКІВ'), s100: screenTex('ПІДЙОМ ЧЕРЕЗ:', '100 РОКІВ'),
  s1000: screenTex('ПІДЙОМ ЧЕРЕЗ:', '1 000 РОКІВ'), s10000: screenTex('ПІДЙОМ ЧЕРЕЗ:', '10 000 РОКІВ'),
  old: screenTex('ДО ПІДЙОМУ:', '9 874 РОКИ', true), warn: screenTex('ДО ПІДЙОМУ:', '9 874 РОКИ', 'warn'),
  blank: screenTex('ПІДЙОМ ЧЕРЕЗ:', '– – РОКІВ'), s1: screenTex('ПІДЙОМ ЧЕРЕЗ:', '1 РІК'),
  off: canvasTex(8, 8, (g) => { g.fillStyle = '#050607'; g.fillRect(0, 0, 8, 8); }),
};
const screenMat = new THREE.MeshStandardMaterial({ map: SCREENS.s10, emissive: 0xffffff, emissiveMap: SCREENS.s10, emissiveIntensity: 1.25, roughness: 0.3 });
const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.52), screenMat); screen.position.set(0, 2.95, -0.26); consoleG.add(screen);
function setScreen(k) { screenMat.map = SCREENS[k]; screenMat.emissiveMap = SCREENS[k]; screenMat.needsUpdate = true; }
// props: crates + cable
for (const [x, z, s] of [[-1.9, 2.8, 0.7], [-2.3, 3.4, 0.5], [2.8, 3.6, 0.6], [-5.3, -8, 0.8], [5.2, -15, 0.7]]) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.8 }));
  b.position.set(x, s / 2, z); b.rotation.y = x * 0.7; b.castShadow = b.receiveShadow = true; hall.add(b);
}
const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(1.7, 0.04, 1.0), V(0.6, 0.04, -0.4), V(-1.2, 0.04, -0.8), V(-2.6, 0.04, -1.6)]), 40, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.6 }));
cable.castShadow = true; hall.add(cable);

// ---------- people ----------
const crowd = []; // standing people for S1/S2
const crowdLayout = [[-0.9, 2.6], [0, 2.3], [0.85, 2.7], [-1.7, 1.2], [1.6, 0.6], [-0.4, 0.4], [0.6, -0.6], [-1.2, -1.6], [1.2, -2.4]];
crowdLayout.forEach(([x, z], k) => { const c = new Card(CROWD[k]); c.group.position.set(x, 0, z); hall.add(c.group); crowd.push(c); });
// far crowd (implied hundred)
const r0 = rng(11);
for (let k = 0; k < 26; k++) { const c = new Card({ ...CROWD[k % 9], expr: k % 3 ? 'neutral' : 'determined' }, { shadow: false }); c.group.position.set((r0() - 0.5) * 3.4, 0, -4 - r0() * 22); hall.add(c.group); crowd.push(c); }
// jumpers for S3 (one per left pod 0..4)
const jumpers = [0, 1, 2, 3, 4].map(i => { const c = new Card({ ...CROWD[(i + 3) % 9], arms: 'up', legs: 'jump', expr: 'smile' }); hall.add(c.group); return c; });
const vitalik = new Card({ ...VITALIK, expr: 'smug', arms: 'tablet' }); vitalik.group.position.set(0.85, 0, 2.55); hall.add(vitalik.group);

// ---------- overgrowth ----------
const nature = new THREE.Group(); scene.add(nature);
const rn = rng(77);
const leafTex = canvasTex(64, 64, (g) => { g.fillStyle = '#5fa83a'; g.beginPath(); g.moveTo(32, 2); g.quadraticCurveTo(62, 30, 32, 62); g.quadraticCurveTo(2, 30, 32, 2); g.fill(); g.strokeStyle = '#3d7a25'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 58); g.stroke(); });
const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
const vineMat = new THREE.MeshStandardMaterial({ color: 0x3f6b2a, roughness: 0.8 });
const leafPositions = [];
function vine(points, r = 0.035, leaves = 26) {
  const curve = new THREE.CatmullRomCurve3(points);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 5), vineMat); m.castShadow = true; nature.add(m);
  for (let i = 0; i < leaves; i++) leafPositions.push(curve.getPoint(rn()));
}
for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { // walls
  const z = 4 - k * 4.2 - rn() * 2, pts = [];
  for (let y = 0; y <= 9; y += 1.5) pts.push(V(side * (6.42 - rn() * 0.05), y, z + Math.sin(y + k) * 0.8));
  vine(pts, 0.04, 40);
}
pods.forEach(({ pod }, k) => { if (k % 2 || k === 0 || k === 12) return; // pods wrapped in ivy (not the hero pods)
  const p = pod.position, pts = []; for (let a = 0; a < 7; a++) { const ang = a * 1.1 + k; pts.push(V(p.x + Math.cos(ang) * 0.85, a * 0.42, p.z + Math.sin(ang) * 0.85)); } vine(pts, 0.03, 30); });
{ // vines over the alarm screen
  const g = new THREE.Group(); consoleG.add(g);
  for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 6; i++) pts.push(V(-1.3 + i * 0.45, 3.6 - Math.sin(i * 0.9 + k) * 0.35 - k * 0.18, -0.18 + k * 0.01));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.03, 5), vineMat); g.add(m);
    for (let i = 0; i < 14; i++) { const lp = new THREE.CatmullRomCurve3(pts).getPoint(rn()); const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), leafMat); lf.position.copy(lp); lf.position.z += 0.03; lf.rotation.z = rn() * 6; g.add(lf); } }
  g.visible = false; consoleG.userData.vines = g;
}
const leafInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.17), leafMat, leafPositions.length);
const dummy = new THREE.Object3D();
leafPositions.forEach((p, i) => { dummy.position.copy(p); dummy.rotation.set(rn() * 6, rn() * 6, rn() * 6); dummy.updateMatrix(); leafInst.setMatrixAt(i, dummy.matrix); });
leafInst.castShadow = true; nature.add(leafInst);
// grass tufts
const grassTex = canvasTex(128, 128, (g) => { for (let i = 0; i < 14; i++) { const x = 10 + i * 8; g.strokeStyle = i % 2 ? '#6fb043' : '#4f8f2f'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + (i - 7) * 2, 60, x + (i - 7) * 5, 8 + (i % 3) * 14); g.stroke(); } });
const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
const tuftGeo = new THREE.PlaneGeometry(0.6, 0.5); tuftGeo.translate(0, 0.25, 0);
const NG = 900, grass = new THREE.InstancedMesh(tuftGeo, grassMat, NG * 2);
for (let i = 0; i < NG; i++) {
  let x, z; if (rn() < 0.45) { const a = rn() * 6.28, rr = rn() * 4.5; x = Math.cos(a) * rr; z = -10 + Math.sin(a) * rr; } else { x = (rn() - 0.5) * 12.6; z = 5 - rn() * 38; }
  const s = 0.6 + rn() * 0.9;
  for (let j = 0; j < 2; j++) { dummy.position.set(x, 0, z); dummy.rotation.set(0, rn() * 3 + j * 1.57, 0); dummy.scale.set(s, s, s); dummy.updateMatrix(); grass.setMatrixAt(i * 2 + j, dummy.matrix); }
}
nature.add(grass);
// moss patches
const mossTex = canvasTex(256, 256, (g, w) => { const r = rng(5); for (let i = 0; i < 400; i++) { const x = w / 2 + (r() - 0.5) * w * 0.8, y = w / 2 + (r() - 0.5) * w * 0.8; const d = Math.hypot(x - w / 2, y - w / 2) / (w * 0.42); g.fillStyle = `rgba(${60 + r() * 40},${110 + r() * 50},${40},${Math.max(0, 0.6 - d * 0.6)})`; g.beginPath(); g.arc(x, y, 6 + r() * 14, 0, 7); g.fill(); } });
for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshStandardMaterial({ map: mossTex, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rn() * 6; m.position.set((rn() - 0.5) * 12, 0.01, 5 - rn() * 38); m.receiveShadow = true; nature.add(m); }
// the tree under the roof hole
const tree = new THREE.Group(); tree.position.set(0, 0, -8); nature.add(tree);
const barkTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#6b4a2f'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(40,25,15,${0.3 + r() * 0.4})`; g.lineWidth = 2 + r() * 4; const x = r() * w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * .3, x - 10, h * .6, x + 5, h); g.stroke(); } });
const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 5.2, 14), barkMat); trunk.position.y = 2.6; trunk.castShadow = trunk.receiveShadow = true; tree.add(trunk);
for (const [ax, az, y, l] of [[0.9, 0.3, 3.6, 2.2], [-1, -0.2, 4.2, 2.0], [0.2, -1, 4.6, 1.8], [-0.3, 1, 3.9, 1.9]]) {
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, l, 8), barkMat); b.position.set(ax * l * 0.35, y + 0.5, az * l * 0.35); b.lookAt(ax * 3, y + 2.2, az * 3); b.rotateX(Math.PI / 2); b.castShadow = true; tree.add(b);
}
const canopyMat = new THREE.MeshStandardMaterial({ color: 0x5c9e3a, roughness: 0.85, flatShading: false });
for (const [x, y, z, r] of [[0, 6.2, 0, 2.2], [1.6, 5.4, 0.4, 1.6], [-1.6, 5.6, -0.3, 1.7], [0.4, 5.3, 1.6, 1.4], [-0.6, 5.2, -1.6, 1.5], [0.9, 6.8, -0.9, 1.3], [-1, 6.9, 0.8, 1.2]]) {
  const g = new THREE.SphereGeometry(r, 40, 28); const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const v = V(pos.getX(i), pos.getY(i), pos.getZ(i)); const n = 1 + Math.sin(v.x * 3.1 + v.y * 2.3) * 0.08 + Math.sin(v.z * 4.2 - v.y) * 0.06; pos.setXYZ(i, v.x * n, v.y * n, v.z * n); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, canopyMat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; tree.add(m);
}
// fallen ceiling panel + rubble
const fallen = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 3.95), ceilMat); fallen.position.set(2.6, 0.5, -12.5); fallen.rotation.set(0.25, 0.5, -0.18); fallen.castShadow = fallen.receiveShadow = true; nature.add(fallen);
for (let i = 0; i < 30; i++) { const s = 0.08 + rn() * 0.25; const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.6, s), ceilMat); b.position.set(-2 + rn() * 5, s * 0.3, -6 - rn() * 8); b.rotation.y = rn() * 3; b.castShadow = true; nature.add(b); }
// god-ray cone through the roof hole
const rayMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { color: { value: new THREE.Color(0xffe2a8) }, strength: { value: 0.22 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
  fragmentShader: 'uniform vec3 color; uniform float strength; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge=pow(abs(dot(vN,vV)),1.6); float fade=smoothstep(0.,.35,vUv.y)*(0.35+0.65*vUv.y); gl_FragColor=vec4(color*edge*fade*strength,1.); }',
});
const rays = new THREE.Group(); nature.add(rays);
for (const [x, z, rt, rb] of [[0.2, -8, 2.0, 3.0], [-0.9, -9.5, 0.8, 1.4], [1.1, -6.6, 0.7, 1.2]]) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, 9.4, 32, 1, true), rayMat);
  c.position.set(x + 0.9, 4.6, z + 0.6); c.rotation.set(0.12, 0, 0.18); rays.add(c);
}
// pollen motes + falling leaves (positions computed per frame)
const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xfff2c8, size: 0.035, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
const NM = 260; const moteSeed = Array.from({ length: NM }, () => [rn(), rn(), rn()]);
motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NM * 3), 3)); nature.add(motes);
const falling = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), leafMat); m.userData.s = [rn(), rn(), rn()]; nature.add(m); return m; });
// moss on pods
const podMossMat = new THREE.MeshStandardMaterial({ map: mossTex, transparent: true, depthWrite: false, roughness: 0.9 });
pods.forEach(({ pod }) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 8, 0, 6.3, 0, 1.2), podMossMat); m.position.y = 0.2; m.scale.set(1, 0.3, 1); pod.add(m); pod.userData.moss = m; });

// Zzz sprites
const zTex = new THREE.CanvasTexture(drawZ()); zTex.colorSpace = THREE.SRGBColorSpace;
const zzz = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); scene.add(s); return s; });

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x2b2f38, 0.6); scene.add(hemi);
const key = new THREE.SpotLight(0xe9f2ff, 200, 45, 0.85, 0.7, 1.6); key.position.set(2.5, 8.6, 7); key.target.position.set(0, 0, -1); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 4; scene.add(key, key.target);
const hallFill = new THREE.SpotLight(0xd8e8ff, 180, 40, 1.0, 0.8, 1.6); hallFill.position.set(0, 8.6, -12); hallFill.target.position.set(0, 0, -18); scene.add(hallFill, hallFill.target);
const consoleGlow = new THREE.PointLight(0x5ef2ff, 6, 4, 2); consoleGlow.position.set(1.4, 2.6, 1.9); scene.add(consoleGlow);
const sun = new THREE.DirectionalLight(0xffe0b0, 5.5); sun.position.set(2.2, 16, -5.4); sun.target.position.set(0.3, 0, -8.5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 22, bottom: -22, near: 1, far: 40 }); sun.shadow.bias = -0.0005; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const skyTex = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa0ff'); gr.addColorStop(0.6, '#bfe0ff'); gr.addColorStop(1, '#fff3da'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
scene.background = skyTex;

function applyState(state) {
  const old = state === 'old';
  nature.visible = old; consoleG.userData.vines.visible = old;
  holePanels.forEach(p => (p.visible = !old));
  strips.forEach((s, i) => (s.visible = !old || i % 5 === 0));
  stripMat.emissiveIntensity = old ? 0.0 : 2.2;
  key.visible = !old; hallFill.visible = !old; sun.visible = old;
  hemi.color.set(old ? 0xcde8b0 : 0xcfe0ff); hemi.groundColor.set(old ? 0x5a6a48 : 0x4a5262); hemi.intensity = old ? 1.1 : 0.9;
  renderer.toneMappingExposure = old ? 0.9 : 0.95;
  scene.fog = old ? new THREE.Fog(0x9fb890, 14, 55) : new THREE.Fog(0x1c2633, 16, 55);
  pods.forEach(({ pod }) => { pod.userData.moss.visible = old; pod.userData.ledMat.emissiveIntensity = old ? 0.8 : 3; pod.userData.glassMat.opacity = old ? 0.32 : pod.userData.glassMat.opacity; });
  consoleGlow.color.set(old ? 0xffb347 : 0x5ef2ff);
}


// ================= FULL CUT ADDITIONS =================
// --- street (apocalypse) far from the hall ---
const X0 = 200;
const street = new THREE.Group(); street.position.set(X0, 0, 0); scene.add(street); street.visible = false;
const asphalt = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#55565b'; g.fillRect(0, 0, w, h); const r = rng(21);
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
  g.strokeStyle = '#2d2e31'; g.lineWidth = 3; for (let i = 0; i < 14; i++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = '#e9c23a'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 6, y + 20, 12, 70);
});
asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping; asphalt.repeat.set(1, 8);
const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 160), new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.z = -50; road.receiveShadow = true; street.add(road);
for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(5, 0.18, 160), new THREE.MeshStandardMaterial({ color: 0xa89f92, roughness: 0.85 })); sw.position.set(sx * 8.5, 0.09, -50); sw.receiveShadow = true; street.add(sw); }
const winTex = canvasTex(256, 512, (g, w, h) => { const r = rng(4); g.fillStyle = '#b98a63'; g.fillRect(0, 0, w, h);
  for (let y = 16; y < h; y += 48) for (let x = 14; x < w; x += 44) { g.fillStyle = r() < 0.15 ? '#ffcf7a' : '#2b2f3a'; g.fillRect(x, y, 28, 32); g.strokeStyle = '#6e4f37'; g.lineWidth = 3; g.strokeRect(x, y, 28, 32); } });
winTex.wrapS = winTex.wrapT = THREE.RepeatWrapping;
{ const r = rng(31); for (const sx of [-1, 1]) for (let z = 12; z > -110; z -= 9) {
  const hgt = 8 + r() * 22, wid = 7 + r() * 3; const tex = winTex.clone(); tex.needsUpdate = true; tex.repeat.set(wid / 6, hgt / 12);
  const b = new THREE.Mesh(new THREE.BoxGeometry(wid, hgt, 8), new THREE.MeshStandardMaterial({ map: tex, color: new THREE.Color().setHSL(0.06 + r() * 0.05, 0.35, 0.55 + r() * 0.2), roughness: 0.85 }));
  b.position.set(sx * (11 + wid / 2), hgt / 2, z); b.castShadow = b.receiveShadow = true; street.add(b); } }
const bbTex = canvasTex(768, 512, (g, w, h) => { g.fillStyle = '#121418'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff4a3a'; g.lineWidth = 26; g.lineCap = 'round';
  for (const r of [70, 130, 190]) { g.beginPath(); g.arc(w / 2, 300, r, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke(); }
  g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(w / 2, 300, 22, 0, 7); g.fill(); g.lineWidth = 30; g.beginPath(); g.moveTo(w / 2 - 210, 90); g.lineTo(w / 2 + 210, 330); g.stroke();
  g.font = '900 82px Inter'; g.textAlign = 'center'; g.fillText('НЕМАЄ МЕРЕЖІ', w / 2, 460); });
const billboard3d = new THREE.Group(); billboard3d.position.set(5.5, 0, -7); billboard3d.rotation.y = -0.5; street.add(billboard3d);
{ const pole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 0.3), darkMetal); pole.position.y = 2.2; billboard3d.add(pole);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.2), darkMetal); fr.position.y = 5.4; fr.castShadow = true; billboard3d.add(fr);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.13), new THREE.MeshStandardMaterial({ map: bbTex, emissive: 0xffffff, emissiveMap: bbTex, emissiveIntensity: 1.3 })); sc.position.set(0, 5.4, 0.11); billboard3d.add(sc); }
// abandoned cars (street2)
const cars = new THREE.Group(); street.add(cars);
for (const [x, z, c, ry] of [[-2.5, -14, 0x3d6fb5, 0.3], [2.8, -26, 0xc0392b, -0.4], [-3.2, -40, 0xe0b040, 0.1]]) {
  const car = new THREE.Group(); car.position.set(x, 0, z); car.rotation.y = ry; cars.add(car);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 4.2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3 })); body.position.y = 0.75; body.castShadow = true; car.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.2, metalness: 0.4 })); cab.position.set(0, 1.45, -0.2); cab.castShadow = true; car.add(cab);
  for (const [wx, wz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 20), darkMetal); wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.38, wz); car.add(wh); }
}
// street grass (street2: nature returning)
const sgrass = new THREE.InstancedMesh(tuftGeo, grassMat, 500); { const r = rng(55);
  for (let i = 0; i < 500; i++) { dummy.position.set((r() - 0.5) * 20, 0.05, 6 - r() * 70); dummy.rotation.set(0, r() * 3, 0); const sc = 0.5 + r(); dummy.scale.set(sc, sc, sc); dummy.updateMatrix(); sgrass.setMatrixAt(i, dummy.matrix); } }
street.add(sgrass);
// meteor
const meteor = new THREE.Group(); meteor.scale.setScalar(2.6); street.add(meteor);
{ const core = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), new THREE.MeshStandardMaterial({ color: 0x331a10, emissive: 0xffb060, emissiveIntensity: 6 })); meteor.add(core);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(4, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); tail.position.y = 20; meteor.add(tail);
  const tail2 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 28, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); tail2.position.y = 14; meteor.add(tail2); }
// street people (sweating)
const streetPeople = [[-1.2, -2.5], [1.0, -1.6], [2.4, -4.5], [-2.6, -5.2], [0.2, -6.5]].map(([x, z], k) => { const c = new Card({ ...CROWD[(k + 2) % 9], expr: 'worried' }); c.group.position.set(x, 0.0, z); street.add(c.group); return c; });
const phoneGuy = new Card({ ...CROWD[5], expr: 'worried', arms: 'tablet' }); phoneGuy.group.position.set(1.6, 0, -4.2); street.add(phoneGuy.group);
const streetSun = new THREE.DirectionalLight(0xffb070, 4.2); streetSun.position.set(X0 - 18, 22, 14); streetSun.target.position.set(X0, 0, -8); streetSun.castShadow = true;
streetSun.shadow.mapSize.set(2048, 2048); Object.assign(streetSun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 }); streetSun.shadow.bias = -0.0005; streetSun.shadow.radius = 3; scene.add(streetSun, streetSun.target); streetSun.visible = false;
const skyHeat = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b8331f'); gr.addColorStop(0.55, '#ff8a3a'); gr.addColorStop(1, '#ffd38a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const skyAfter = canvasTex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f7fc0'); gr.addColorStop(0.6, '#e0b98a'); gr.addColorStop(1, '#f2d7a8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

// --- hall extras: scientist, general, coffee machine, sticky note, deer ---
const scientist = new Card(SCIENTIST); scientist.group.position.set(-1.5, 0, 0.6); hall.add(scientist.group);
const general = new Card(GENERAL); general.group.position.set(-0.5, 0, -0.4); hall.add(general.group);
const coffee = new THREE.Group(); coffee.position.set(2.55, 0, 2.3); coffee.rotation.y = -0.7; hall.add(coffee); coffee.visible = CUT === 'full';
{ const red = new THREE.MeshStandardMaterial({ color: 0xc8372d, roughness: 0.4, metalness: 0.2 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.5), red); b.position.y = 0.575; b.castShadow = b.receiveShadow = true; coffee.add(b);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.04), darkMetal); panel.position.set(0, 0.62, 0.26); coffee.add(panel);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), metal); spout.position.set(0, 0.62, 0.3); coffee.add(spout);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xffffff })); mug.position.set(0, 0.43, 0.3); coffee.add(mug);
  const signT = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#2a1608'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcf7a'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('КАВА', w / 2, h / 2 + 3); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 1.6 })); sg.position.set(0, 1.02, 0.255); coffee.add(sg);
  const led = new THREE.PointLight(0xffb060, 1.5, 2, 2); led.position.set(0, 1.0, 0.5); coffee.add(led); }
const noteTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#ffe066'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 0, w, 60);
  g.fillStyle = '#1d2a6b'; g.textAlign = 'center'; g.font = '900 54px Inter'; g.fillText('ІНСТРУКЦІЯ', w / 2, 120);
  g.font = '800 64px Inter'; g.fillText('10 РОКІВ =', w / 2, 230); g.fillText('натиснути «0»', w / 2, 320);
  g.fillStyle = '#d43a2f'; g.font = '900 84px Inter'; g.fillText('1 РАЗ!', w / 2, 440); g.fillRect(150, 458, 212, 8); });
const note = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: noteTex, color: 0x9a9a9a, roughness: 0.9 }));
note.position.set(0.5, 1.12, 0.06); note.rotation.set(-Math.PI / 2 + 0.25, 0, -0.12); consoleG.add(note);
const deerTex = [0, 1].map(p => { const t = new THREE.CanvasTexture(drawDeer(p)); t.colorSpace = THREE.SRGBColorSpace; return t; });
const deerGeo = new THREE.PlaneGeometry(1.9, 1.9); deerGeo.translate(0, 0.95 - 1.9 * 0.036, 0);
const deer = [[-1.0, -3.4, 0], [1.3, -6.2, 1], [-0.3, -9.0, 1]].map(([x, z, ps]) => {
  const mat = new THREE.MeshStandardMaterial({ map: deerTex[ps], normalMap: cardNormal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const m = new THREE.Mesh(deerGeo, mat); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: deerTex[ps], alphaTest: 0.5 });
  const g = new THREE.Group(); g.add(m); g.position.set(x, 0, z); const cs = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false })); cs.rotation.x = -Math.PI / 2; cs.position.y = 0.01; g.add(cs);
  hall.add(g); return { group: g, mesh: m, mat, ps };
});

const STATE_OF = { S7_forest: 'old', S8_screen_old: 'old', S9_sleeper: 'old', F_tease: 'old', F_deer: 'old', C_battery: 'old', O_heat: 'street', O_meteor: 'street', O_wifi: 'street', O_meteor2: 'street2' };
function applyStreet(state) {
  const on = state === 'street' || state === 'street2';
  street.visible = on; streetSun.visible = on;
  if (!on) { hall.visible = true; scene.background = skyTex; return; }
  hall.visible = false; nature.visible = false; key.visible = hallFill.visible = sun.visible = false; consoleGlow.visible = false;
  const after = state === 'street2';
  scene.background = after ? skyAfter : skyHeat;
  hemi.color.set(after ? 0xd8d2c0 : 0xffb48a); hemi.groundColor.set(after ? 0x6a6050 : 0x7a4a30); hemi.intensity = 1.2;
  streetSun.color.set(after ? 0xffe2b8 : 0xff9a50); streetSun.intensity = after ? 3.6 : 4.2;
  scene.fog = after ? new THREE.Fog(0xe2c9a2, 25, 120) : new THREE.Fog(0xff9a5a, 18, 95);
  renderer.toneMappingExposure = 0.92;
  meteor.visible = false;
  streetPeople.forEach(c => (c.group.visible = !after)); phoneGuy.group.visible = !after; cars.visible = after; sgrass.visible = after;
}

// ---------- shot setups ----------
function podsAsleep(on, except = []) {
  pods.forEach(({ pod }) => { const s = pod.userData.sleeper; s.group.visible = on && !except.includes(pod); setLid(pod, on ? 0 : 1); pod.userData.glassMat.opacity = on ? 0.26 : 0.16; pod.userData.ledMat.emissive.copy(LED_ON); });
}
function crowdVisible(on) { crowd.forEach(c => (c.group.visible = on)); }
function camS(a, b, c, d, t, fov) { const o = V(X0, 0, 0); cam(a.add(o), b.add(o), c.add(o), d.add(o), t, fov); }
function cam(from, to, tgtFrom, tgtTo, t, fov = 72) {
  const k = move(t);
  camera.position.lerpVectors(from, to, k);
  camera.lookAt(new THREE.Vector3().lerpVectors(tgtFrom, tgtTo, k));
  camera.fov = fov; camera.updateProjectionMatrix();
}
const bob = (n, ph = 0, a = 0.02) => Math.abs(Math.sin(n * 0.21 + ph)) * a;

function setupShot(id, n, t) {
  // defaults
  const st = STATE_OF[id] || 'new';
  applyState(st === 'old' ? 'old' : 'new'); consoleGlow.visible = true; key.intensity = 200; applyStreet(st);
  scientist.group.visible = false; general.group.visible = false; deer.forEach(d => (d.group.visible = false));
  screenMat.emissiveIntensity = 1.25;
  jumpers.forEach(j => (j.group.visible = false));
  zzz.forEach(z => (z.visible = false));
  vitalik.group.visible = true; vitalik.set({ expr: 'smug', arms: 'tablet', legs: 'stand' });
  vitalik.group.position.set(0.85, 0, 2.55);
  keys.forEach(k => (k.material[2] = k.userData.mats[0]));
  crowd.forEach((c, k) => { c.group.position.y = 0; c.mesh.scale.set(1, 1, 1); });
  switch (id) {
    case 'S1_wide': {
      crowdVisible(true); podsAsleep(false); setScreen(CUT === 'full' ? 'blank' : 's10'); vitalik.group.visible = false;
      crowd.forEach((c, k) => { c.mesh.position.y = bob(n, k, 0.025); });
      cam(V(0.9, 0.95, 7.6), V(0.1, 0.8, 5.5), V(0.4, 2.8, -8), V(-0.3, 2.5, -8), t);
      break; }
    case 'S2_trio': {
      crowdVisible(true); podsAsleep(false); vitalik.group.visible = false; setScreen(CUT === 'full' ? 'blank' : 's10');
      crowd.forEach((c, k) => { c.mesh.position.y = bob(n, k, 0.02); });
      [0, 1, 2].forEach(k => crowd[k].set({ expr: 'determined', arms: k === 1 ? 'hips' : 'down' }));
      cam(V(0.8, 0.75, 4.7), V(-0.1, 0.8, 4.0), V(0.2, 1.3, 2.4), V(-0.1, 1.3, 2.4), t);
      break; }
    case 'S3_flyby': {
      crowdVisible(false); podsAsleep(false); vitalik.group.visible = false;
      jumpers.forEach((j, i) => {
        j.group.visible = true; const pod = podL(i); const start = V(-1.5, 0, pod.position.z + 0.3); const end = V(-3.2, 0.64, pod.position.z);
        const local = clamp01((t * 1.25 - i * 0.07) * 1.6 - 0.15);
        if (local >= 1) { j.group.visible = false; pod.userData.sleeper.group.visible = true; setLid(pod, 0.85); }
        else { j.group.position.lerpVectors(start, end, local); j.group.position.y += Math.sin(local * Math.PI) * 0.9; j.set({ legs: local > 0.05 ? 'jump' : 'stand', arms: 'up' }); j.mesh.rotation.z = -local * 0.5; }
      });
      cam(V(0.4, 1.3, 0.2), V(0.1, 1.5, -8.8), V(-3.0, 1.2, -1.4), V(-3.0, 1.4, -10.2), t, 74);
      break; }
    case 'S4_lid': {
      crowdVisible(false); podsAsleep(true); vitalik.group.visible = false;
      const pod = podL(0); const c = clamp01((t - 0.12) / 0.45);
      setLid(pod, 1 - (c * c * (3 - 2 * c)));
      pod.userData.glassMat.opacity = lerp(0.14, 0.34, c); pod.userData.glassMat.color.set(0xdff6ff).lerp(new THREE.Color(0xa8e6ff), c);
      pod.userData.ledMat.emissive.set(0xffffff).lerp(LED_ON, c);
      pod.userData.sleeper.set({ ...CROWD[0], expr: 'sleep', arms: 'crossed' });
      pod.userData.sleeper.mesh.position.y = Math.sin(n * 0.12) * 0.01;
      cam(V(-1.3, 1.55, -0.6), V(-1.85, 1.75, -1.15), V(-3.15, 1.95, -1.6), V(-3.15, 1.95, -1.62), t);
      break; }
    case 'S5_vitalik': {
      crowdVisible(false); podsAsleep(true, [podR(0)]); setScreen('s10');
      vitalik.mesh.position.y = Math.sin(n * 0.18) * 0.015;
      cam(V(0.1, 0.55, 4.0), V(0.5, 0.65, 3.5), V(0.85, 1.45, 2.55), V(0.9, 1.45, 2.55), t);
      break; }
    case 'S6a_screen10': case 'S6b_screen100': case 'S6d_screen1000': case 'S6e_screen10000': {
      crowdVisible(false); podsAsleep(true, [podR(0)]);
      const map = { S6a_screen10: 's10', S6b_screen100: 's100', S6d_screen1000: 's1000', S6e_screen10000: 's10000' };
      setScreen(map[id]); vitalik.set({ expr: 'smile', arms: 'press' }); vitalik.group.position.set(0.55, 0, 2.35);
      if (id !== 'S6a_screen10' || t > 0.6) keys[10].material[2] = keys[10].userData.mats[1];
      const sc = consoleG.localToWorld(V(0, 2.95, -0.26)); sc.y -= 0.32;
      if (id === 'S6a_screen10') cam(V(-0.4, 1.5, 4.4), V(-0.1, 1.65, 3.85), sc.clone().add(V(-0.3, -0.4, 0)), sc.clone().add(V(-0.1, -0.3, 0)), t);
      else if (id === 'S6b_screen100') cam(V(0.55, 2.3, 4.0), V(0.75, 2.4, 3.6), sc, sc, t, 66);
      else if (id === 'S6d_screen1000') { cam(V(1.85, 2.0, 3.8), V(1.7, 2.15, 3.4), sc, sc, t, 66); camera.rotateZ(0.1); }
      else { cam(V(1.0, 2.75, 3.85), V(1.15, 2.85, 3.05), sc, sc, Math.min(t, 1.4), 64); }
      break; }
    case 'S6c_happy': {
      crowdVisible(false); podsAsleep(true, [podR(0)]); setScreen('s100');
      vitalik.set({ expr: 'happy', arms: 'press' }); vitalik.group.position.set(0.55, 0, 2.35);
      vitalik.mesh.scale.set(1 + Math.sin(t * 9) * 0.02, 1 - Math.sin(t * 9) * 0.02, 1);
      cam(V(0.05, 1.05, 3.55), V(0.2, 1.15, 3.3), V(0.55, 1.45, 2.35), V(0.55, 1.5, 2.35), t);
      break; }
    case 'S7_forest': {
      crowdVisible(false); podsAsleep(true); setScreen('old'); vitalik.group.visible = false;
      setLid(podR(0), 0); podR(0).userData.sleeper.group.visible = true;
      cam(V(-0.9, 1.0, 5.6), V(0.25, 0.85, 4.3), V(0.2, 3.6, -9), V(-0.1, 3.3, -9), t);
      break; }
    case 'S8_screen_old': {
      crowdVisible(false); podsAsleep(true); setScreen('old'); vitalik.group.visible = false;
      screenMat.emissiveIntensity = 1.0 + (Math.sin(n * 1.7) > 0.93 ? -0.5 : 0);
      const sc = consoleG.localToWorld(V(0, 2.95, -0.26));
      cam(V(0.3, 2.2, 4.3), V(0.6, 2.45, 3.4), sc.clone().add(V(0, -0.1, 0)), sc, t, 66);
      break; }

    // ---------- full-cut shots ----------
    case 'F_tease': { // the empty future, pull-out (hook)
      crowdVisible(false); podsAsleep(true); setScreen('old'); vitalik.group.visible = false;
      cam(V(0.3, 1.3, 0.6), V(-0.2, 1.1, 4.4), V(0, 2.6, -12), V(0.1, 2.8, -12), t); break; }
    case 'O_heat': {
      streetPeople.forEach((c, k) => { c.mesh.position.y = bob(n, k, 0.02); });
      camS(V(-0.6, 0.6, 4.2), V(0.4, 0.75, 2.6), V(-0.2, 1.5, -3), V(0.3, 1.7, -3), t); break; }
    case 'O_meteor': {
      streetPeople.forEach(c => c.set({ expr: 'worried', arms: 'up' }));
      meteor.visible = true; meteor.position.set(lerp(-60, -30, t), lerp(95, 70, t), -140); meteor.rotation.z = -0.55;
      camS(V(0.2, 0.4, 3.2), V(0.0, 0.35, 2.2), V(-3, 4, -10), V(-4, 5.5, -10), t, 78); break; }
    case 'O_wifi': {
      camS(V(3.2, 1.3, 0.2), V(2.4, 1.6, -1.4), V(4.6, 3.6, -7), V(4.8, 4.6, -7), t); break; }
    case 'H_reveal': {
      crowdVisible(true); podsAsleep(false); setScreen('blank'); vitalik.group.visible = false;
      crowd.forEach((c, k) => { c.mesh.position.y = bob(n, k, 0.02); });
      cam(V(0.2, 5.2, 5.4), V(-0.2, 3.0, 1.8), V(0, 1.2, -22), V(0, 1.6, -22), t); break; }
    case 'H_pods': {
      crowdVisible(false); podsAsleep(false); vitalik.group.visible = false;
      cam(V(-0.6, 1.4, -1.2), V(-0.3, 1.5, -9.5), V(3.2, 1.6, -2.4), V(3.2, 1.6, -10.8), t, 74); break; }
    case 'H_counter': {
      crowdVisible(false); podsAsleep(false); vitalik.group.visible = false;
      cam(V(-4.4, 3.3, -2.0), V(-4.9, 3.75, -3.0), V(-6.45, 4.1, -4), V(-6.45, 4.2, -4), t, 66); break; }
    case 'C_screen_blank': {
      crowdVisible(false); podsAsleep(false); setScreen('blank'); vitalik.group.visible = false;
      const sc = consoleG.localToWorld(V(0, 2.95, -0.26)); sc.y -= 0.45;
      cam(V(-0.4, 1.2, 5.4), V(0.4, 1.5, 4.2), sc, sc.clone().add(V(0, 0.1, 0)), t); break; }
    case 'P_scientist': {
      crowdVisible(false); podsAsleep(false); vitalik.group.visible = false; scientist.group.visible = true;
      scientist.mesh.position.y = Math.abs(Math.sin(n * 0.5)) * 0.03; scientist.mesh.rotation.z = Math.sin(n * 0.5) * 0.04;
      cam(V(-2.3, 0.6, 2.7), V(-1.9, 0.65, 2.05), V(-1.5, 1.45, 0.6), V(-1.45, 1.4, 0.6), t); break; }
    case 'P_general': {
      crowdVisible(false); podsAsleep(false); vitalik.group.visible = false; general.group.visible = true;
      cam(V(0.2, 0.35, 1.5), V(-0.2, 0.4, 0.95), V(-0.5, 1.6, -0.4), V(-0.5, 1.5, -0.4), t); break; }
    case 'V_coffee': {
      crowdVisible(false); podsAsleep(false); setScreen('blank'); vitalik.set({ expr: 'worried', arms: 'down' });
      const look = Math.sin(t * Math.PI * 3) * 0.15; vitalik.mesh.rotation.z = look * 0.3;
      cam(V(0.2, 1.0, 4.6), V(1.3, 0.95, 4.3), V(0.85, 1.4, 2.55), V(2.5, 0.9, 2.3), t); break; }
    case 'C_note': {
      crowdVisible(false); podsAsleep(false); setScreen('blank'); vitalik.group.visible = false;
      const np = consoleG.localToWorld(V(0.5, 1.12, 0.06));
      cam(np.clone().add(V(-0.05, 0.75, 0.75)), np.clone().add(V(0.02, 0.55, 0.5)), np, np, t, 60); break; }
    case 'C_keypad': {
      crowdVisible(false); podsAsleep(false); setScreen(t < 0.8 ? 's1' : 's10'); vitalik.set({ expr: 'smile', arms: 'press' }); vitalik.group.position.set(0.55, 0, 2.35);
      if (t > 0.8) keys[10].material[2] = keys[10].userData.mats[1];
      const kp = consoleG.localToWorld(V(0, 1.1, 0));
      cam(kp.clone().add(V(-0.7, 0.55, 1.1)), kp.clone().add(V(-0.45, 0.45, 0.8)), kp, kp.clone().add(V(0, 0.2, -0.3)), t, 62); break; }
    case 'C_stuck': {
      crowdVisible(false); podsAsleep(false); setScreen('s10'); vitalik.set({ expr: 'worried', arms: 'press' }); vitalik.group.position.set(0.55, 0, 2.35);
      keys[10].material[2] = keys[10].userData.mats[(n >> 2) % 2];
      const kp = consoleG.localToWorld(V(0.1, 1.1, 0.05)); const shake = Math.sin(n * 2.1) * 0.006;
      cam(kp.clone().add(V(0.25 + shake, 0.42, 0.42)), kp.clone().add(V(0.18, 0.34, 0.3)), kp, kp, t, 56); break; }
    case 'V_shrug': {
      crowdVisible(false); podsAsleep(true, [podR(0)]); setScreen('s10000'); vitalik.set({ expr: 'smug', arms: 'shrug' });
      vitalik.mesh.position.y = Math.max(0, Math.sin(t * Math.PI * 2)) * 0.04;
      cam(V(-0.2, 0.9, 4.6), V(0.4, 0.8, 3.8), V(0.85, 1.35, 2.55), V(0.85, 1.4, 2.55), t); break; }
    case 'V_smug': {
      crowdVisible(false); podsAsleep(true, [podR(0)]); setScreen('s10000'); vitalik.set({ expr: 'smile', arms: 'hips' });
      cam(V(1.5, 0.45, 3.7), V(1.2, 0.55, 3.35), V(0.85, 1.5, 2.55), V(0.85, 1.5, 2.55), t); break; }
    case 'H_asleep': {
      crowdVisible(false); podsAsleep(true, [podR(0)]); vitalik.group.visible = false; setScreen('s10000');
      cam(V(0.4, 1.4, -0.4), V(0.2, 1.6, -9.0), V(-3.0, 1.6, -1.6), V(-3.0, 1.7, -10.4), t, 74); break; }
    case 'V_lastpod': {
      crowdVisible(false); podsAsleep(true); vitalik.group.visible = false; setScreen('s10000');
      const pod = podR(0); const sl = pod.userData.sleeper; sl.set({ ...VITALIK, expr: 'sleep', arms: 'crossed' });
      const c = clamp01(t / 0.45); setLid(pod, 1 - c * c * (3 - 2 * c));
      const off = clamp01((t - 0.6) / 0.3); stripMat.emissiveIntensity = 2.2 * (1 - off); key.intensity = 200 * (1 - off * 0.85); hallFill.intensity = 180 * (1 - off * 0.85);
      cam(V(1.35, 1.35, -0.2), V(1.95, 1.6, -0.85), V(3.2, 2.0, -1.55), V(3.2, 2.05, -1.6), t); break; }
    case 'O_meteor2': {
      meteor.visible = true; meteor.position.set(lerp(-90, 120, t), lerp(90, 120, t), -170); meteor.rotation.z = Math.PI / 2 + 0.3;
      camS(V(0.0, 0.5, 4.0), V(0.4, 0.6, 2.4), V(0, 9, -30), V(2.5, 11, -30), t, 78); break; }
    case 'F_deer': {
      crowdVisible(false); podsAsleep(true); vitalik.group.visible = false; setScreen('old');
      deer.forEach((d, i) => { d.group.visible = true; const graze = ((n >> 4) + i) % 3 === 0 ? 1 : d.ps; d.mat.map = deerTex[graze]; d.mesh.customDepthMaterial.map = deerTex[graze];
        const p = d.group.getWorldPosition(new THREE.Vector3()); d.mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) * 0.6; });
      cam(V(1.4, 0.55, -0.9), V(0.3, 0.6, -1.8), V(-0.8, 0.9, -5), V(0.3, 0.9, -6.5), t); break; }
    case 'C_battery': {
      crowdVisible(false); podsAsleep(true); vitalik.group.visible = false;
      const dying = t > 0.82; setScreen(dying ? ((n % 4 < 2 && t < 0.92) ? 'warn' : 'off') : ((n >> 3) % 2 ? 'warn' : 'old'));
      const sc = consoleG.localToWorld(V(0, 2.95 - 0.55, -0.26));
      cam(sc.clone().add(V(-0.5, -0.25, 2.6)), sc.clone().add(V(-0.3, -0.15, 2.0)), sc.clone().add(V(0, -0.05, 0)), sc, t, 64); break; }
    case 'S9_sleeper': {
      crowdVisible(false); podsAsleep(true); setScreen('old'); vitalik.group.visible = false;
      const pod = podR(0); const s = pod.userData.sleeper; s.set({ ...VITALIK, expr: 'sleep', drool: true, arms: 'crossed' });
      s.mesh.position.y = Math.sin(n * 0.1) * 0.012; pod.userData.glassMat.opacity = 0.09;
      const head = pod.localToWorld(V(0, 2.25, 0.3));
      zzz.forEach((z, i) => { const ph = ((n * 0.022) + i / 3) % 1; z.visible = true; z.position.copy(head).add(V(-0.25 - ph * 0.3, -0.15 + ph * 0.75, 0.05 + ph * 0.25)); z.scale.setScalar(0.14 + ph * 0.22); z.material.opacity = Math.sin(ph * Math.PI); });
      cam(V(1.15, 1.05, -0.15), V(1.95, 1.4, -0.95), V(3.2, 2.0, -1.55), V(3.2, 2.05, -1.6), t);
      break; }
  }
  // world animation that runs in every shot
  const tt = n / FPS;
  if (nature.visible) {
    const pa = motes.geometry.attributes.position;
    moteSeed.forEach(([a, b, c], i) => { pa.setXYZ(i, 0.8 + (a - 0.5) * 3.6 + Math.sin(tt * 0.6 + i) * 0.15, ((b * 8 + tt * 0.25) % 8) + 0.3, -7.6 + (c - 0.5) * 3.6 + Math.cos(tt * 0.5 + i) * 0.15); });
    pa.needsUpdate = true;
    falling.forEach((m, i) => { const [a, b, c] = m.userData.s; const y = 8.5 - ((tt * 0.7 + b * 8.5) % 8.5); m.position.set(0.6 + (a - 0.5) * 4 + Math.sin(tt * 2 + i) * 0.4, y, -8 + (c - 0.5) * 4); m.rotation.set(tt * 2 + i, tt * 1.3, i); });
  }
  [...crowd, ...jumpers, vitalik, scientist, general, ...streetPeople, phoneGuy].forEach(c => c.group.visible && c.group.parent.visible && billboard(c, camera.position));
}

function shotAt(n) { return SHOTS.filter(s => n >= s.f0 && n <= s.f1); }
function renderShot(s, n) {
  const t = (n - s.f0) / (s.f1 - s.f0);
  setupShot(s.id, n, t);
  composer.render();
}

// ---------- 2D composite: frame + subtitles ----------
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const octx = out.getContext('2d');
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
function drawSub(n) {
  const s = SUBS.find(x => n >= x.f0 && n <= x.f1); if (!s) return;
  const age = n - s.f0, pop = age < 4 ? 1.12 - age * 0.03 : 1;
  const fs = Math.round(H * 0.032 * pop);
  octx.save(); octx.font = `900 ${fs}px Inter`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  octx.lineJoin = 'round'; octx.lineWidth = fs * 0.24; octx.strokeStyle = '#000';
  octx.shadowColor = 'rgba(0,0,0,0.55)'; octx.shadowBlur = fs * 0.25; octx.shadowOffsetY = fs * 0.06;
  const y = H * 0.70;
  octx.strokeText(s.text, W / 2, y); octx.shadowColor = 'transparent'; octx.fillStyle = '#fff'; octx.fillText(s.text, W / 2, y);
  octx.restore();
}
window.renderFrame = (n, { subs = true } = {}) => {
  const active = shotAt(n);
  if (active.length === 2) { // dissolve
    const [a, b] = active; renderShot(a, n); tctx.drawImage(renderer.domElement, 0, 0);
    renderShot(b, n); const k = (n - b.f0 + 1) / (b.dissolveIn + 1);
    octx.globalAlpha = 1; octx.drawImage(tmp, 0, 0); octx.globalAlpha = k; octx.drawImage(renderer.domElement, 0, 0); octx.globalAlpha = 1;
  } else { renderShot(active[0], n); octx.drawImage(renderer.domElement, 0, 0); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
