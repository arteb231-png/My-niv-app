// «Хто хотів миру» — the scene. Follows style/STYLE.md; camera is always at the character's eye level or slightly above (§5.1).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CopyShader } from 'three/addons/shaders/CopyShader.js';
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
// Post chain modelled on the reference shorts: AO in corners, shallow depth of field, warm/cool grade, soft bloom.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, W, H); gtao.blendIntensity = 0.85;
gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.4, samples: 12 });
composer.addPass(gtao);
const bokeh = new BokehPass(scene, camera, { focus: 4.0, aperture: 0.0035, maxblur: 0.008 });
// depth for DOF must respect the cut-out cards (alphaTest), so swap materials per object instead of an override material
const depthDefault = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depthDefault.blending = THREE.NoBlending;
bokeh.materialDepth = null;
const bokehRender = bokeh.render.bind(bokeh);
bokeh.render = (r, wb, rb, dt, m) => {
  const sw = [];
  scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isSprite)) return; const mt = o.material;
    if (o.isPoints || o.isSprite || (mt && mt.transparent && !mt.depthWrite) || o.userData.noDepth) { if (o.visible) { sw.push([o, mt, true]); o.visible = false; } return; }
    sw.push([o, mt, false]); o.material = o.customDepthMaterial || depthDefault; });
  bokehRender(r, wb, rb, dt, m);
  sw.forEach(([o, mt, hid]) => { if (hid) o.visible = true; else o.material = mt; });
};
// AO ignores alphaTest, so: keep a copy of the frame, render a mask of the visible cards, compute AO without the cards,
// then put the untouched card pixels back over the AO result (no wall pattern on faces, no halo around characters)
const savedRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), maskRT = new THREE.WebGLRenderTarget(W, H);
const copyMat = new THREE.ShaderMaterial(CopyShader), copyQuad = new FullScreenQuad(copyMat);
const maskBlack = new THREE.MeshBasicMaterial({ color: 0x000000 });
function renderCardMask(r) {
  const sw = [];
  scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isSprite)) return; const mt = o.material;
    if (o.isPoints || o.isSprite || (mt && mt.transparent && !mt.depthWrite) || o.userData.noDepth) { if (o.visible) { sw.push([o, mt, true]); o.visible = false; } return; }
    sw.push([o, mt, false]);
    if (o.userData.card) { const mm = o.userData.maskMat || (o.userData.maskMat = new THREE.MeshBasicMaterial({ color: 0xffffff, alphaTest: 0.5, side: THREE.DoubleSide })); mm.map = mt.map; o.material = mm; }
    else o.material = maskBlack; });
  const fog = scene.fog; scene.fog = null; const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
  r.setClearColor(0x000000, 1); r.setRenderTarget(maskRT); r.clear(); r.render(scene, camera);
  r.setClearColor(cc, ca); scene.fog = fog;
  sw.forEach(([o, mt, hid]) => { if (hid) o.visible = true; else o.material = mt; });
}
const gtaoRender = gtao.render.bind(gtao);
gtao.render = (r, wb, rb, dt, m) => {
  copyMat.uniforms.tDiffuse.value = rb.texture; r.setRenderTarget(savedRT); copyQuad.render(r);
  renderCardMask(r);
  const hid = []; scene.traverse(o => { if ((o.userData.card || o.isSprite || o.isPoints) && o.visible) { hid.push(o); o.visible = false; } }); gtaoRender(r, wb, rb, dt, m); hid.forEach(o => (o.visible = true)); };
const restore = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tOrig: { value: null }, tMask: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse, tOrig, tMask; varying vec2 vUv; void main(){ float k=texture2D(tMask,vUv).r; gl_FragColor=mix(texture2D(tDiffuse,vUv), texture2D(tOrig,vUv), k); }',
});
restore.uniforms.tOrig.value = savedRT.texture; restore.uniforms.tMask.value = maskRT.texture; composer.addPass(restore);
composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.5, 1.35);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 0.22 }, sat: { value: 1.32 }, con: { value: 0.32 }, warm: { value: 1.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount, sat, con, warm; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      c = mix(c, c*c*(3.0-2.0*c), con);
      float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
      c += warm * (vec3(-0.025,0.0,0.04)*(1.0-l)*(1.0-l) + vec3(0.045,0.018,-0.035)*l*l);
      vec2 d=vUv-.5; d.x*=.75; c *= 1.-amount*smoothstep(.2,.8,length(d)*1.4);
      gl_FragColor=vec4(clamp(c,0.,1.),1.); }`,
});
composer.addPass(grade);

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
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.castShadow = shadow; this.mesh.userData.card = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.mat.map, alphaTest: 0.5 });
    this.group = new THREE.Group(); this.group.add(this.mesh);
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
    this.contact.userData.card = true; this.contact.rotation.x = -Math.PI / 2; this.contact.position.y = 0.008; this.group.add(this.contact);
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
function fbm(g, w, h, seed, cols, n = 9000, rmin = 1, rmax = 5) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.12 + r() * 0.3; g.beginPath(); g.ellipse(r() * w, r() * h, rmin + r() * rmax, rmin + r() * rmax * 0.7, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const groundTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#a7865e'; g.fillRect(0, 0, w, h);
  fbm(g, w, h, 12, ['#8a6a46', '#b8966a', '#9c7a52', '#7a5c3c', '#c4a47a'], 14000, 2, 14);
  const r = rng(13); for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, s2 = 2 + r() * 5; g.fillStyle = ['#6e5a48', '#cbb89a', '#8f8070', '#5a4a3a'][i % 4]; g.beginPath(); g.ellipse(x, y, s2, s2 * 0.7, r() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,210,0.35)'; g.beginPath(); g.ellipse(x - s2 * 0.25, y - s2 * 0.25, s2 * 0.45, s2 * 0.3, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 700; i++) { g.strokeStyle = ['#6f8a3a', '#8aa04a', '#5a7430'][i % 3]; g.globalAlpha = 0.7; g.lineWidth = 2; const x = r() * w, y = r() * h; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 2, y); g.lineTo(x + k * 2 + (r() - 0.5) * 8, y - 6 - r() * 10); g.stroke(); } } g.globalAlpha = 1;
  for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * h, rr = 14 + r() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(50,36,24,0.6)'); gr.addColorStop(1, 'rgba(50,36,24,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); }
});

groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(9, 20);
const stoneTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#5e5248'; g.fillRect(0, 0, w, h); const r = rng(3);
  for (let y = 0; y < h; y += 42) for (let x = -((y / 42) % 2) * 40; x < w; x += 80) { const v = 0.85 + r() * 0.3; const base = [176 * v, 150 * v, 122 * v].map(Math.round);
    const gr = g.createLinearGradient(0, y, 0, y + 40); gr.addColorStop(0, `rgb(${base.map(c => Math.min(255, c + 30))})`); gr.addColorStop(1, `rgb(${base.map(c => c - 25)})`);
    g.fillStyle = gr; g.beginPath(); g.roundRect(x + 3, y + 3, 74, 36, 7); g.fill(); g.fillStyle = 'rgba(70,50,36,0.25)'; for (let k = 0; k < 6; k++) g.fillRect(x + 6 + r() * 64, y + 6 + r() * 28, 3, 3); } });
stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
const stoneMat = (rx, ry) => { const t = stoneTex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 3, roughness: 0.85 }); };
for (const s of [-1, 1]) {
  const bank = mesh(new THREE.BoxGeometry(73, 6, 160), [stoneMat(40, 3), stoneMat(40, 3), new THREE.MeshStandardMaterial({ map: groundTex, bumpMap: groundTex, bumpScale: 2.5, roughness: 0.95 }), std(0x555555), stoneMat(30, 3), stoneMat(30, 3)], town, V(s * (RIV + 36.5), -3, 0));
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
const deckTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6e665c'; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let y = 0; y < h; y += 24) for (let x = -((y / 24) % 2) * 17 - r() * 6; x < w + 34; x += 34) { const v = 0.9 + r() * 0.2, c = [170 * v, 160 * v, 146 * v].map(Math.round), ww = 15 + r() * 2, hh = 10 + r() * 1.5;
    const gr = g.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, `rgb(${c.map(k => Math.min(255, k + 18))})`); gr.addColorStop(1, `rgb(${c.map(k => k - 22)})`);
    g.fillStyle = gr; g.beginPath(); g.roundRect(x - ww, y + 12 - hh, ww * 2, hh * 2, 7); g.fill(); } });
deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(14, 2.6);
mesh(new THREE.BoxGeometry(18.6, 0.5, 3.4), [stoneMat(9, 1), stoneMat(9, 1), new THREE.MeshStandardMaterial({ map: deckTex, bumpMap: deckTex, bumpScale: 1.5, roughness: 0.8 }), stoneMat(9, 1), stoneMat(9, 1), stoneMat(9, 1)], bridge, V(0, -0.19, 0));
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
const facade = (lit, seed) => canvasTex(512, 512, (g, w, h) => { const r = rng(seed);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); fbm(g, w, h, seed, ['#e8e0d4', '#f6f0e6', '#d8cfc0'], 2500, 4, 20);
  for (let i = 0; i < 10; i++) { const x = r() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(90,70,50,0.18)'); gr.addColorStop(1, 'rgba(90,70,50,0)'); g.fillStyle = gr; g.fillRect(x, 0, 6 + r() * 16, h * (0.3 + r() * 0.6)); }
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const X = 70 + x * 256, Y = 60 + y * 256, wx = 116, wy = 150;
    const on = lit && r() < 0.45;
    g.fillStyle = '#7a5a3a'; g.fillRect(X - 34, Y - 4, 30, wy + 8); g.fillRect(X + wx + 4, Y - 4, 30, wy + 8); // shutters
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < 6; k++) { g.fillRect(X - 30, Y + 8 + k * 24, 22, 4); g.fillRect(X + wx + 8, Y + 8 + k * 24, 22, 4); }
    g.fillStyle = '#f4efe6'; g.fillRect(X - 8, Y - 8, wx + 16, wy + 16);
    const gl = g.createLinearGradient(X, Y, X + wx, Y + wy); gl.addColorStop(0, on ? '#ffe4a0' : '#5d7890'); gl.addColorStop(1, on ? '#ffb45a' : '#22303e'); g.fillStyle = gl; g.fillRect(X, Y, wx, wy);
    g.fillStyle = on ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(X + 10, Y + wy - 10); g.lineTo(X + 50, Y + 10); g.lineTo(X + 70, Y + 10); g.lineTo(X + 30, Y + wy - 10); g.fill();
    g.fillStyle = '#f4efe6'; g.fillRect(X + wx / 2 - 4, Y, 8, wy); g.fillRect(X, Y + wy * 0.4, wx, 8);
    g.fillStyle = '#cfc6b6'; g.fillRect(X - 16, Y + wy + 8, wx + 32, 14); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X - 16, Y + wy + 22, wx + 32, 6);
    if (!on && r() < 0.5) { g.fillStyle = ['#c8372d', '#3a7a5a', '#d9a030'][Math.floor(r() * 3)]; g.fillRect(X + 4, Y + 4, wx - 8, 22); } } });
const facades = [0, 1, 2].map(k => facade(false, 50 + k)), facadesLit = [0, 1, 2].map(k => facade(true, 50 + k));
const tileTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a3628'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) for (let x = -((y / 22) % 2) * 16; x < w; x += 32) { const gr = g.createLinearGradient(0, y, 0, y + 22); gr.addColorStop(0, '#d2735a'); gr.addColorStop(1, '#8a3c2c'); g.fillStyle = gr; g.beginPath(); g.arc(x + 16, y + 6, 16, 0, Math.PI); g.fill(); } });
tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
const houseMats = []; const houseCols = [0xf2c48a, 0x9fd0c8, 0xf0a48a, 0xd6b8e8, 0xf4e0a0, 0xb8d890, 0x9cc0f0];
{ const r = rng(77);
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) {
    const x = s * (20 + (i % 4) * 6.5 + r() * 2), z = -34 + Math.floor(i / 4) * 17 + r() * 4; if (Math.abs(z + 7) < 6 && Math.abs(x) < 24) continue;
    const ww = 4 + r() * 2, d = 4 + r() * 2, hh = 3.5 + Math.floor(r() * 3) * 2.6, ruined = r() < 0.3;
    const fi = Math.floor(r() * 3), m = new THREE.MeshStandardMaterial({ color: houseCols[Math.floor(r() * houseCols.length)], map: facades[fi].clone(), bumpScale: 1.5, emissive: 0x000000, emissiveMap: facadesLit[fi].clone(), emissiveIntensity: 0, roughness: 0.9 });
    m.map.needsUpdate = true; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(Math.round(ww / 2.6), Math.round(hh / 2.6)); m.bumpMap = m.map;
    m.emissiveMap.needsUpdate = true; m.emissiveMap.wrapS = m.emissiveMap.wrapT = THREE.RepeatWrapping; m.emissiveMap.repeat.copy(m.map.repeat); houseMats.push(m);
    const H2 = ruined ? hh * 0.6 : hh;
    mesh(new THREE.BoxGeometry(ww, H2, d), m, town, V(x, H2 / 2, z));
    mesh(new THREE.BoxGeometry(ww + 0.3, 0.5, d + 0.3), std(0x8a7a68, { roughness: 0.9 }), town, V(x, 0.25, z)); // plinth
    if (ruined) { for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(ww / 4, r() * hh * 0.4, d * 0.9), m, town, V(x - ww / 2 + ww / 8 + k * ww / 4, H2 + r() * 0.5, z));
      for (let k = 0; k < 14; k++) { const q = mesh(new THREE.DodecahedronGeometry(0.2 + r() * 0.45), std([0x9a8a78, 0xb8a890, 0x7a6a5a][k % 3], { roughness: 1 }), town, V(x + s * (ww / 2 + 0.6 + r() * 2.2) * (r() < 0.5 ? 1 : -1), 0.15, z + (r() - 0.5) * d * 1.4)); q.rotation.set(r() * 3, r() * 3, 0); } }
    else { mesh(new THREE.BoxGeometry(ww + 0.35, 0.3, d + 0.35), std(0xf4efe6, { roughness: 0.7 }), town, V(x, hh + 0.15, z)); // cornice
      const t = tileTex.clone(); t.needsUpdate = true; t.repeat.set(ww / 1.5, 2);
      const roof = mesh(new THREE.BoxGeometry(ww + 0.4, (d + 0.4) * 0.72, (d + 0.4) * 0.72), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2, roughness: 0.8 }), town, V(x, hh + 0.3, z)); roof.rotation.x = Math.PI / 4;
      mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), std(0xb86a50), town, V(x + ww * 0.25, hh + 1.6, z + d * 0.15)); }
  } }

// craters + smoke columns
for (const [x, z, rr] of [[-14, 9, 1.6], [13, -14, 2.0], [-22, -18, 1.4], [16, 16, 1.7], [24, 2, 1.2], [-25, 6, 1.8]]) { const c = mesh(new THREE.CircleGeometry(rr, 24), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }), town, V(x, 0.01, z), { cast: false }); c.rotation.x = -Math.PI / 2; c.scale.set(2.2, 2.2, 1); }
const smokeTex = canvasTex(128, 128, (g, w) => { const r = rng(4); for (let k = 0; k < 7; k++) { const x = 40 + r() * 48, y = 40 + r() * 48, rr = 20 + r() * 24; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } });
const smokeCols = [];
for (const [x, z] of [[-38, -40], [34, -46], [46, 10], [-50, 18], [12, -70]]) { const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g); for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0x4a4440, transparent: true, depthWrite: false, opacity: 0.9, rotation: i })); sp.userData.noDepth = true; g.add(sp); } smokeCols.push(g); }
function blobGeo() { return blobGeoCache || (blobGeoCache = noisy(new THREE.SphereGeometry(1, 18, 12), 0.06, 1.5)); }
var blobGeoCache;
// pebbles and grass all over the banks (the references never show a bare floor)
{ const r = rng(101), N = 9000, peb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), N);
  peb.castShadow = false; peb.receiveShadow = true; const col = new THREE.Color();
  for (let i = 0; i < N; i++) { const s2 = r() < 0.5 ? -1 : 1, x = s2 * (7.6 + Math.pow(r(), 1.3) * 24), z = (r() - 0.5) * 56, sc = 0.03 + Math.pow(r(), 3) * 0.14;
    dummy.position.set(x, sc * 0.4, z); dummy.rotation.set(r() * 3, r() * 3, r() * 3); dummy.scale.set(sc * (1 + r() * 0.6), sc * 0.6, sc); dummy.updateMatrix(); peb.setMatrixAt(i, dummy.matrix);
    col.setHSL(0.07 + r() * 0.04, 0.15 + r() * 0.2, 0.38 + r() * 0.3); peb.setColorAt(i, col); }
  town.add(peb);
  const grassTex = canvasTex(128, 128, (g) => { for (let i = 0; i < 16; i++) { const x = 8 + i * 7.5; g.strokeStyle = ['#7aa040', '#5e8a30', '#9ab850'][i % 3]; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + (i - 8) * 1.5, 70, x + (i - 8) * 4, 10 + (i % 4) * 14); g.stroke(); } });
  const gm = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  const tg = new THREE.PlaneGeometry(0.5, 0.42); tg.translate(0, 0.21, 0); const NG = 2600, gi = new THREE.InstancedMesh(tg, gm, NG * 2);
  gi.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: grassTex, alphaTest: 0.4 });
  for (let i = 0; i < NG; i++) { const s2 = r() < 0.5 ? -1 : 1; let x = s2 * (7.7 + Math.pow(r(), 0.8) * 22), z = (r() - 0.5) * 56; if (r() < 0.35) x = s2 * (7.7 + r() * 0.6); const sc = 0.6 + r();
    for (let j = 0; j < 2; j++) { dummy.position.set(x, 0, z); dummy.rotation.set(0, r() * 3 + j * 1.57, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); gi.setMatrixAt(i * 2 + j, dummy.matrix); } }
  gi.castShadow = true; town.add(gi); }
const plankTex = canvasTex(256, 256, (g, w, h) => { const r = rng(17); for (let x = 0; x < w; x += 64) { const v = 0.85 + r() * 0.3; g.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(130 * v)},${Math.round(84 * v)})`; g.fillRect(x, 0, 64, h);
  g.strokeStyle = 'rgba(80,50,30,0.35)'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x + 6 + k * 8, 0); g.bezierCurveTo(x + 10 + k * 8, h * 0.3, x + k * 8, h * 0.7, x + 6 + k * 8, h); g.stroke(); } g.fillStyle = '#4a3020'; g.fillRect(x, 0, 3, h); } });
function barrel(x, z, c = 0x8a5a33) { const g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.32 + Math.sin(t * Math.PI) * 0.06, t * 0.9)); }
  const t2 = plankTex.clone(); t2.needsUpdate = true; t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(3, 1);
  mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ map: t2, color: c, bumpMap: t2, bumpScale: 1.5, roughness: 0.8 }), g);
  for (const y of [0.14, 0.76]) mesh(new THREE.TorusGeometry(0.36, 0.018, 6, 28), std(0x2b2b2b, { metalness: 0.7, roughness: 0.4 }), g, V(0, y, 0)).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(0.33, 24), new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.8 }), g, V(0, 0.9, 0)).rotation.x = -Math.PI / 2; return g; }
function crate(x, y, z, ry = 0, s2 = 0.7) { const t2 = plankTex.clone(); t2.needsUpdate = true; const m = mesh(new THREE.BoxGeometry(s2, s2, s2), new THREE.MeshStandardMaterial({ map: t2, bumpMap: t2, bumpScale: 1.5, roughness: 0.85 }), town, V(x, y + s2 / 2, z)); m.rotation.y = ry; return m; }
for (const [x, z] of [[-11.6, 2.2], [-12.2, 1.6], [11.7, -2.3], [12.3, 2.6], [-14.2, -5.6], [14.3, -5.4], [-13.4, 5.6], [13.6, 5.2], [-9.2, -4.0]]) barrel(x, z, [0x8a5a33, 0x5a6a3a, 0x9a6a3a][Math.abs(Math.round(x * z)) % 3]);
for (const [x, y, z, ry] of [[-11.2, 0, 3.8, 0.3], [-11.3, 0.7, 3.7, 0.1], [11.4, 0, -3.8, -0.2], [12.0, 0, -3.1, 0.5], [-16.6, 0, -4.8, 0.2], [16.4, 0, -4.9, -0.3], [16.6, 0.7, -4.8, 0.1], [-12.9, 0, 6.6, 0.4]]) crate(x, y, z, ry);
// propaganda posters — the two sides say exactly the same thing
const poster = (txt, sub, c1, c2) => canvasTex(512, 720, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = '#f4efe6'; g.beginPath(); g.arc(w / 2, h * 0.36, 120, 0, 7); g.fill(); g.fillStyle = c1; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; g.beginPath(); g.moveTo(w / 2, h * 0.36); g.lineTo(w / 2 + Math.cos(a - 0.3) * 100, h * 0.36 + Math.sin(a - 0.3) * 100); g.lineTo(w / 2 + Math.cos(a + 0.3) * 100, h * 0.36 + Math.sin(a + 0.3) * 100); g.fill(); }
  g.fillStyle = '#f4efe6'; g.textAlign = 'center'; g.font = '900 64px Inter'; txt.split('|').forEach((l, i) => g.fillText(l, w / 2, h * 0.74 + i * 70)); g.font = '800 34px Inter'; g.fillText(sub, w / 2, h * 0.96);
  g.fillStyle = 'rgba(80,60,40,0.18)'; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 3, 20); });
const posters = [['ПЕРЕМОГА|ВЖЕ ЗАВТРА!', 'ЗЕЛЕНИЙ ШТАБ', '#3f6a2c', '#24401a', -1], ['ПЕРЕМОГА|ВЖЕ ЗАВТРА!', 'ПОМАРАНЧЕВИЙ ШТАБ', '#c0602a', '#7a3a18', 1]];
for (const [t1, t2, c1, c2, s2] of posters) { const tex = poster(t1, t2, c1, c2);
  for (const [px, pz, ry] of [[s2 * 9.0, -4.2, s2 * -Math.PI / 2 + s2 * 0.3], [s2 * 13.4, 3.0, s2 * -Math.PI / 2 - s2 * 0.5], [s2 * 13.0, -8.6, s2 * -Math.PI / 2 + s2 * 0.6]]) {
    const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = ry; town.add(g);
    for (const ox of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.08, 2.0, 0.08), std(0x6b4a2f), g, V(ox, 1.0, -0.03));
    mesh(new THREE.BoxGeometry(1.15, 1.6, 0.04), std(0x5a3d26), g, V(0, 1.55, -0.03)); mesh(new THREE.PlaneGeometry(1.05, 1.48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), g, V(0, 1.55, 0.0), { cast: false }); } }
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
  mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.0, 6), new THREE.MeshStandardMaterial({ map: plankTex, bumpMap: plankTex, bumpScale: 1.5, roughness: 0.8 }), g, V(-s * 0.75, 0.5, 0.5));
  mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), std(0x5a3d26), g, V(-s * 0.75, 1.03, 0.5)).rotation.x = 0.2;
  mesh(new THREE.PlaneGeometry(0.46, 0.62), std(new THREE.Color(c), { side: THREE.DoubleSide }), g, V(-s * 0.75, 0.62, 0.86), { cast: false });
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
// painted sky dome: gradient + soft cumulus, like the references (no flat colour backgrounds)
function paintSky2(top, mid, mid2, hor, cloudCol, shadeCol, seed, n) { return paintSky(top, mid, hor, cloudCol, shadeCol, seed, n, mid2); }
function paintSky(top, mid, hor, cloudCol, shadeCol, seed, nClouds = 26, mid2) {
  return canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.36, mid); if (mid2) gr.addColorStop(0.46, mid2); else gr.addColorStop(0.42, mid); gr.addColorStop(0.5, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < nClouds; i++) { // puffy cartoon cumulus: union of circles, flat base, shaded underside, soft edge
      const cw = 260 + r() * 300, ch = 110 + r() * 80, c = document.createElement('canvas'); c.width = cw; c.height = ch; const q = c.getContext('2d');
      q.fillStyle = '#fff'; for (let k = 0; k < 14; k++) { const x = cw * (0.15 + r() * 0.7), rr = ch * (0.22 + r() * 0.3), y = ch - rr * 0.6 - r() * ch * 0.25; q.beginPath(); q.arc(x, y, rr, 0, 7); q.fill(); }
      q.clearRect(0, ch * 0.86, cw, ch);
      q.globalCompositeOperation = 'source-atop'; const gr = q.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, cloudCol); gr.addColorStop(0.55, cloudCol); gr.addColorStop(1, shadeCol); q.fillStyle = gr; q.fillRect(0, 0, cw, ch);
      g.filter = 'blur(3px)'; g.drawImage(c, r() * w - cw / 2, h * (0.3 + r() * 0.16) - ch); g.filter = 'none'; }
  });
}
const skyDay = paintSky2('#2a66c8', '#5c9ce6', '#a9d0f2', '#f4d6b0', '#fffaf0', '#e8b8a0', 3);
const skyNight = paintSky('#0c1434', '#22306a', '#5a4a78', '#3a4880', '#1c2448', 5, 14);
const skyDawn = paintSky('#7d9cc8', '#d6c8d4', '#f4d8bc', '#fff4ea', '#d8b8b0', 7, 18);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.MeshBasicMaterial({ map: skyDay, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
skyDome.userData.noDepth = true; scene.add(skyDome);
// sunlit dust motes floating in the air near the camera
const moteTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const MOTES = 260; const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: moteTex, size: 0.035, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, color: 0xffe2b0 }));
motes.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3)); scene.add(motes);
function updateMotes(tt) { const p = motes.geometry.attributes.position, c = camera.position, f = V(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let i = 0; i < MOTES; i++) { const r = rng(i * 31 + 5); const dx = (r() - 0.5) * 5, dy = (r() - 0.5) * 3.2, dz = 0.6 + r() * 5;
    const base = c.clone().addScaledVector(f, dz).add(V(dx + Math.sin(tt * 0.3 + i) * 0.25, dy + ((tt * 0.05 * (0.5 + r())) % 1) * 0.6, (r() - 0.5) * 1.5)); p.setXYZ(i, base.x, base.y, base.z); }
  p.needsUpdate = true; }
const envCache = {};
function envOf(m) { if (!envCache[m]) { const t = (m === 'night' ? skyNight : m === 'dawn' ? skyDawn : skyDay); t.mapping = THREE.EquirectangularReflectionMapping; envCache[m] = pmrem.fromEquirectangular(t).texture; t.mapping = THREE.UVMapping; } return envCache[m]; }
function applyMood(m) {
  const night = m === 'night', dawn = m === 'dawn';
  skyDome.material.map = night ? skyNight : dawn ? skyDawn : skyDay; scene.background = null;
  scene.environment = envOf(m); scene.environmentIntensity = night ? 0.35 : 0.7;
  scene.fog = night ? new THREE.Fog(0x1c2650, 18, 90) : dawn ? new THREE.Fog(0xe6d8cc, 6, 45) : new THREE.Fog(0xf0d0a8, 45, 170);
  hemi.color.set(night ? 0x5a70c0 : dawn ? 0xdfe6f6 : 0x9cc4ff); hemi.groundColor.set(night ? 0x1a1a30 : 0x8a6440); hemi.intensity = night ? 0.8 : dawn ? 1.2 : 1.0;
  // golden-hour key light: warm, low, long soft shadows
  sun.color.set(night ? 0x8fa6ff : dawn ? 0xffe6d0 : 0xffc890); sun.intensity = night ? 1.0 : dawn ? 1.6 : 3.6;
  sun.position.set(night ? 18 : -30, night ? 30 : 17, night ? -10 : 20); sun.target.position.set(0, 0, 0); sun.shadow.radius = 4;
  bridgeLamps.forEach(L => (L.intensity = night ? 22 : 0)); lampMat.emissiveIntensity = night ? 6 : 0;
  lanterns.forEach(({ ln, L }) => { ln.material.emissiveIntensity = night ? 2.2 : 0; L.intensity = night ? 5 : 0; });
  houseMats.forEach(mt => { mt.emissive.set(night ? 0xffffff : 0x000000); mt.emissiveIntensity = night ? 0.9 : 0; });
  wire.visible = night; wirePoles.forEach(p => (p.visible = night));
  underLamp.intensity = 0; lanternMesh.visible = false;
  motes.visible = !night; motes.material.color.set(dawn ? 0xffffff : 0xffe2b0);
  grade.uniforms.warm.value = night ? 0.5 : 1.0;
  renderer.toneMappingExposure = night ? 1.2 : dawn ? 0.95 : 1.0;
}
const MOOD = id => (id.startsWith('N') || id === 'H1_night') ? 'night' : id === 'M1_bike' ? 'dawn' : 'day';

// ---------- camera ----------
function cam(from, to, tgtFrom, tgtTo, t, fov = 70) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  const d = p.distanceTo(q); if (d > 0.9) p.sub(q).multiplyScalar(d < 6 ? CLOSE : 1).add(q); // subjects bigger in frame, like the references
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  setFocus(p.distanceTo(q));
}
const CLOSE = 0.86;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0035 * ap * Math.min(1.6, 3.2 / Math.max(1, dist)); }
const bob = (n, ph = 0, a = 0.02) => Math.abs(Math.sin(n * 0.21 + ph)) * a;
const walkLegs = (n, k = 3) => ((n >> k) % 2 ? 'walk' : 'stand');
const EYE = 1.59; // card eye height at scale 1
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
      underLamp.intensity = 6; underLamp.position.set(0.05, SAND + 0.6, 1.3); lanternMesh.visible = true;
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
      floatPaper.visible = true; const z = 6.5 + t * 1.6; floatPaper.position.set(1.4, WATER + 0.015, z); floatPaper.rotation.set(-Math.PI / 2, 0, 0.3 + t * 0.25);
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
  smokeCols.forEach((g, k) => g.children.forEach((m, i) => { const ph = (tt * 0.05 + i / 14) % 1; m.position.set(Math.sin(i * 2 + k) * ph * 3 + ph * ph * 6, 1 + ph * 22, Math.cos(i * 3) * ph * 1.5); m.scale.setScalar(3 + ph * 9); m.material.opacity = 0.85 * Math.min(1, ph * 5) * (1 - ph); m.material.color.setHSL(0.07, 0.08, 0.22 + ph * 0.25); }));
  if (camYaw) camera.rotateY(camYaw);
  updateMotes(tt);
  cards.forEach(c => c.group.visible && billboard(c, camera.position));
}
let camYaw = 0;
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
function renderShot(s, n, sub = 0) { setupShot(s.id, Math.max(s.f0, Math.min(s.f1, n + sub)), (n + sub - s.f0) / (s.f1 - s.f0)); composer.render(); }
// whip pan into shots marked {whip}: 3 frames out of the old shot, 3 into the new one, with 5-sample motion blur
const WHIP = 3, WHIP_SUB = 10;
function whipAt(n) { for (const s of SHOTS) { if (!s.whip) continue; const d = n - s.f0; if (d >= -WHIP && d < WHIP) return { dir: s.whip, w: d < 0 ? (WHIP + d + 1) / WHIP : (WHIP - d) / WHIP, into: d >= 0 }; } return null; }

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
  else { const wp = whipAt(n);
    if (!wp) { renderShot(active[0], n); octx.drawImage(renderer.domElement, 0, 0); }
    else { for (let i = 0; i < WHIP_SUB; i++) { const f = i / (WHIP_SUB - 1) - 0.5, w = Math.max(0, wp.w + (wp.into ? -f : f) / WHIP);
        camYaw = (wp.into ? 1 : -1) * wp.dir * Math.pow(w, 1.6) * 0.55; renderShot(active[0], n, f);
        octx.globalAlpha = 1 / (i + 1); octx.drawImage(renderer.domElement, 0, 0); } octx.globalAlpha = 1; camYaw = 0; } }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
