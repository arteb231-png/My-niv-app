// «Ще 5 хвилин» — the scene. Follows style/STYLE.md rev. 4; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, drawAlarm, drawButton, DIMA_PJ, DIMA_FUT } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, CUE } from './timeline.js';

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
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.38, 0.45, 2.2); // threshold above lit faces: only lamps, neon, screens bloom
composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, amount: { value: 0.26 }, sat: { value: 1.25 }, con: { value: 0.3 }, warm: { value: 1.0 }, mem: { value: 0 }, cold: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float amount, sat, con, warm, mem, cold; varying vec2 vUv;
    void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb;
      c = mix(c, c*c*(3.0-2.0*c), con);
      float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
      c += warm * (vec3(-0.025,0.0,0.04)*(1.0-l)*(1.0-l) + vec3(0.045,0.018,-0.035)*l*l);
      c += cold * vec3(-0.02,0.0,0.035)*(1.0-l);
      // memories: warm, lifted blacks, soft (STYLE §4: palette per location)
      vec3 memc = vec3(0.06,0.035,0.0) + c*vec3(1.02,0.96,0.82); memc = mix(memc, vec3(dot(memc,vec3(.3,.59,.11)))*vec3(1.08,0.97,0.8), 0.25);
      c = mix(c, memc, mem);
      vec2 d=vUv-.5; d.x*=.75; c *= 1.-(amount+0.18*mem)*smoothstep(.2,.8,length(d)*1.4);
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
  reset() { this.set({}); this.group.visible = false; this.group.scale.setScalar(this.scale0 || 1); this.mesh.position.set(0, 0, 0); this.mesh.scale.set(1, 1, 1); this.lie = 0; this.tilt = 0; this.yaw = undefined; this.flip = false; this.contact.visible = true; }
  at(x, y, z) { this.group.position.set(x, y, z); this.group.visible = true; return this; }
}
function billboard(card, cam) {
  const p = card.group.getWorldPosition(new THREE.Vector3());
  const parentQ = card.group.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(card.group.quaternion);
  const want = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), card.yaw ?? Math.atan2(cam.x - p.x, cam.z - p.z));
  if (card.tilt) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), card.tilt));
  if (card.lie) want.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -card.lie * Math.PI / 2));
  card.mesh.quaternion.copy(parentQ.invert().multiply(want)); card.mesh.scale.x = Math.abs(card.mesh.scale.x) * (card.flip ? -1 : 1);
}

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

function tile(tex, rx, ry) { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; }
function fbm(g, w, h, seed, cols, n = 9000, rmin = 1, rmax = 5) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.globalAlpha = 0.1 + r() * 0.25; g.beginPath(); g.ellipse(r() * w, r() * h, rmin + r() * rmax, rmin + r() * rmax * 0.7, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const texMat = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, bumpMap: o.bump === false ? null : t, bumpScale: o.bumpScale ?? 1.5, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, ...(o.extra || {}) });


const XS = 100, XD = 200, XL = 8; // street, studio (bedroom at the origin); XL = the lamp road inside the studio
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, w, h }; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const INKC = '#2a1d17';

// ---------- flat prop cards with faces (same card language as the characters) ----------
const itemCache = new Map();
function itemTex(fn, o) { const k = fn.name + JSON.stringify(o); if (!itemCache.has(k)) { const t = new THREE.CanvasTexture(fn(o)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; itemCache.set(k, t); } return itemCache.get(k); }
const items = [];
class Item {
  constructor(fn, w, h, parent, pos, base = {}) {
    this.fn = fn; this.base = base; const t = itemTex(fn, base);
    this.mat = new THREE.MeshStandardMaterial({ map: t, normalMap: cardNormal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true; this.mesh.userData.card = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 });
    this.group = new THREE.Group(); this.group.add(this.mesh); this.group.position.copy(pos); parent.add(this.group); this.pos0 = pos.clone(); this.w = w; this.h = h; items.push(this);
  }
  set(o) { const q = { ...this.base, ...o }; for (const k of ['talk', 'press']) if (q[k] !== undefined) q[k] = Math.round(q[k] * 8) / 8;
    const t = itemTex(this.fn, q); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } return this; }
  reset() { this.set({}); this.group.position.copy(this.pos0); this.group.scale.set(1, 1, 1); this.group.visible = true; this.tilt = 0; this.flat = false; }
  face(cam) { if (this.flat) { this.mesh.rotation.set(-Math.PI / 2, 0, 0); return; } const p = this.group.getWorldPosition(new THREE.Vector3()); this.mesh.rotation.set(0, Math.atan2(cam.x - p.x, cam.z - p.z), 0); if (this.tilt) this.mesh.rotateZ(this.tilt); }
}

// ======================= DIMA'S BEDROOM (origin) =======================
const room = new THREE.Group(); scene.add(room);
const RL = -2.6, RR = 2.2, RB = -2.1, RF = 3.2, RH = 2.7;
const wallTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#bfe0d8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 91, ['#a8d0c8', '#d4ece6'], 1600, 1, 5); g.fillStyle = 'rgba(255,255,255,0.45)'; for (let y = 20; y < h; y += 64) for (let x = (y / 64 % 2) * 32 + 16; x < w; x += 64) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } });
const parquet = canvasTex(512, 512, (g, w, h) => { const r = rng(92); for (let y = 0; y < h; y += 32) for (let x = -(y / 32 % 2) * 64; x < w; x += 128) { g.fillStyle = `hsl(${26 + r() * 6},${42 + r() * 10}%,${46 + r() * 10}%)`; g.fillRect(x, y, 127, 31); } g.strokeStyle = 'rgba(70,40,20,0.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
mesh(new THREE.PlaneGeometry(RR - RL, RF - RB).rotateX(-Math.PI / 2), texMat(tile(parquet, 3, 3), { bumpScale: 0.5, rough: 0.55 }), room, V((RL + RR) / 2, 0, (RF + RB) / 2), { cast: false });
const rWall = texMat(tile(wallTex, 5, 2), { bumpScale: 0.4 });
const dawnSky = paintSky('#f4a08a', '#ffc8a0', '#ffe8c8', '#fff4ec', '#f0c8b8', 93, 12);
const daySky = paintSky('#5aa0e8', '#9ccaf4', '#e8f2fa', '#ffffff', '#d8e4f0', 94, 14);
const eveSky = paintSky('#141a3a', '#2a2a5a', '#4a3a6a', '#5a4a7a', '#3a3a5a', 95, 6);
const skyMat = new THREE.MeshBasicMaterial({ map: dawnSky, toneMapped: false, color: 0xe8e0e0 });
{ // back wall with a window on the left
  const wx0 = -1.5, wx1 = -0.35, wy0 = 1.0, wy1 = 2.2, seg = (x0, x1, y0, y1) => mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), rWall, room, V((x0 + x1) / 2, (y0 + y1) / 2, RB), { cast: true });
  seg(RL, wx0, 0, RH); seg(wx1, RR, 0, RH); seg(wx0, wx1, 0, wy0); seg(wx0, wx1, wy1, RH);
  const fr = std(0xffffff, { roughness: 0.5 }); for (const [x, y, w, h] of [[(wx0 + wx1) / 2, wy0, wx1 - wx0 + 0.08, 0.06], [(wx0 + wx1) / 2, wy1, wx1 - wx0 + 0.08, 0.06], [(wx0 + wx1) / 2, (wy0 + wy1) / 2, wx1 - wx0, 0.04], [wx0, (wy0 + wy1) / 2, 0.06, wy1 - wy0], [wx1, (wy0 + wy1) / 2, 0.06, wy1 - wy0], [(wx0 + wx1) / 2, (wy0 + wy1) / 2, 0.04, wy1 - wy0]]) mesh(box(w, h, 0.08), fr, room, V(x, y, RB));
  mesh(box(wx1 - wx0 + 0.3, 0.04, 0.25), fr, room, V((wx0 + wx1) / 2, wy0 - 0.02, RB + 0.1));
  mesh(new THREE.PlaneGeometry(6, 3.5), skyMat, room, V(-1, 1.6, RB - 2.5), { cast: false, receive: false });
  const cur = std(0xe86a5a, { roughness: 0.95 }); for (const x of [wx0 - 0.2, wx1 + 0.2]) mesh(noisy(new THREE.BoxGeometry(0.32, 1.9, 0.08, 6, 12, 2), 0.06, 6), cur, room, V(x, 1.5, RB + 0.12));
}
for (const [x, s] of [[RL, -1], [RR, 1]]) { const m = mesh(new THREE.PlaneGeometry(RF - RB, RH), rWall, room, V(x, RH / 2, (RF + RB) / 2), { cast: false }); m.rotation.y = -s * Math.PI / 2; }
mesh(new THREE.PlaneGeometry(RR - RL, RF - RB).rotateX(Math.PI / 2), std(0xf6f0ea), room, V((RL + RR) / 2, RH, (RF + RB) / 2), { cast: false });
// poster + rug
mesh(new THREE.PlaneGeometry(0.62, 0.85), new THREE.MeshStandardMaterial({ map: canvasTex(256, 352, (g, w, h) => { g.fillStyle = '#2a3a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd04a'; g.beginPath(); g.arc(w / 2, h * 0.42, 60, Math.PI, 0); g.fill(); g.fillStyle = '#e86a5a'; g.fillRect(0, h * 0.42, w, 10); g.fillStyle = '#ffffff'; g.font = '900 38px Inter'; g.textAlign = 'center'; g.fillText('РАНОК', w / 2, h * 0.7); g.font = '700 24px Inter'; g.fillText('колись буде', w / 2, h * 0.82); }), roughness: 0.7 }), room, V(1.55, 1.75, RB + 0.01), { cast: false });
mesh(new THREE.CircleGeometry(0.9, 40).rotateX(-Math.PI / 2), std(0xd8785a, { roughness: 1 }), room, V(-0.6, 0.006, 0.6), { cast: false });
// the bed (head against the back wall), the duvet covers legs and belly
const woodBed = std(0x9a6a48, { roughness: 0.6 });
const BEDX = 0.8;
mesh(box(1.1, 0.34, 2.4), woodBed, room, V(BEDX, 0.17, -0.85)); mesh(box(1.1, 0.95, 0.07), woodBed, room, V(BEDX, 0.47, -2.04));
mesh(box(1.04, 0.2, 2.3), std(0xf8f4f0, { roughness: 1 }), room, V(BEDX, 0.44, -0.85));
const pillow = mesh(noisy(new THREE.BoxGeometry(0.72, 0.1, 0.42, 6, 2, 4), 0.12, 3), std(0xf4e4ec, { roughness: 1 }), room, V(BEDX, 0.59, -1.12));
const duvet = mesh(noisy(new THREE.BoxGeometry(1.12, 0.12, 0.95, 8, 2, 10), 0.05, 4), std(0x6aa8e0, { roughness: 1 }), room, V(BEDX, 0.6, -0.08));
// nightstand by the pillow
mesh(box(0.48, 0.55, 0.44), woodBed, room, V(1.65, 0.275, -1.0)); mesh(box(0.38, 0.02, 0.02), std(0xd8b060, { metalness: 0.9, roughness: 0.3 }), room, V(1.65, 0.4, -0.775));
const bedLamp = new THREE.Group(); room.add(bedLamp); bedLamp.position.set(1.8, 0.55, -1.15);
mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.25, 12), std(0xe8e0d0), bedLamp, V(0, 0.125, 0)); const shadeM = new THREE.MeshStandardMaterial({ color: 0xffe0a8, emissive: 0xffc870, emissiveIntensity: 0, roughness: 0.9 }); mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.17, 18, 1, true), shadeM, bedLamp, V(0, 0.32, 0));
const bedLampL = new THREE.PointLight(0xffc070, 0, 6, 1.4); bedLamp.add(bedLampL); bedLampL.position.set(0, 0.3, 0.1); bedLampL.castShadow = true; bedLampL.shadow.mapSize.set(1024, 1024); bedLampL.shadow.bias = -0.002;
// dresser by the door (left wall)
mesh(box(0.5, 0.9, 1.0), std(0xd8c0a0, { roughness: 0.55 }), room, V(-2.33, 0.45, -0.2)); for (const y of [0.25, 0.6]) { mesh(box(0.02, 0.28, 0.9), std(0xc8ac88, { roughness: 0.5 }), room, V(-2.07, y, -0.2)); mesh(box(0.03, 0.03, 0.2), std(0xd8b060, { metalness: 0.9, roughness: 0.3 }), room, V(-2.05, y, -0.2)); }
// the door (left wall, front), hinged at its back edge
const door = new THREE.Group(); room.add(door); door.position.set(RL + 0.02, 0, 0.75);
mesh(box(0.05, 2.05, 0.9), std(0xf2ece4, { roughness: 0.5 }), door, V(0, 1.025, 0.45)); mesh(new THREE.SphereGeometry(0.035, 12, 8), std(0xd8b060, { metalness: 0.9, roughness: 0.3 }), door, V(0.05, 1.0, 0.8));
mesh(box(0.06, 2.12, 0.06), std(0xffffff), room, V(RL + 0.03, 1.06, 0.72)); mesh(box(0.06, 2.12, 0.06), std(0xffffff), room, V(RL + 0.03, 1.06, 1.68)); mesh(box(0.06, 0.06, 1.0), std(0xffffff), room, V(RL + 0.03, 2.1, 1.2));
const setDoor = k => { door.rotation.y = -1.35 * k; }; // 1 = wide open into the room
// the alarm clock and the snooze button
const ALARM0 = V(1.62, 0.555, -1.0), ALARM_D = V(-2.12, 0.9, -0.42);
const alarm = new Item(drawAlarm, 0.42, 0.42, room, ALARM0, { expr: 'sleepy', time: '07:00' });
const BTN_UP = 0.335; // the button sits on the alarm's head
const button = new Item(drawButton, 0.2, 0.167, room, ALARM0.clone().add(V(0, BTN_UP, 0.012)), { expr: 'smug' });
// a lone sneaker on the floor (the other one left with Dima)
const sneakT = canvasTex(256, 160, (g) => { g.lineJoin = 'round'; g.translate(128, 140); g.fillStyle = '#ffffff'; rr(g, -110, -20, 230, 36, 16); g.fill(); g.lineWidth = 9; g.strokeStyle = INKC; g.stroke();
  g.fillStyle = '#e83a3a'; g.beginPath(); g.moveTo(-104, -18); g.quadraticCurveTo(-110, -120, -60, -122); g.lineTo(-10, -122); g.quadraticCurveTo(10, -80, 60, -70); g.quadraticCurveTo(116, -60, 116, -18); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-80, -40, 12, 0, 7); g.fill(); });
const sneaker = mesh(new THREE.PlaneGeometry(0.34, 0.21).translate(0, 0.105, 0), new THREE.MeshStandardMaterial({ map: sneakT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }), room, V(0.15, 0, 0.55), { cast: true }); sneaker.userData.card = true;
// the deal: a paper contract that pops out of the button
const dealD = dyn(512, 640); function drawDeal(sig = 0) { const { g, w, h } = dealD; g.fillStyle = '#fff6e0'; rr(g, 8, 8, w - 16, h - 16, 18); g.fill(); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke();
  g.fillStyle = '#e83a3a'; g.textAlign = 'center'; g.font = '900 78px Inter'; g.fillText('УГОДА', w / 2, 110);
  g.fillStyle = INKC; g.textAlign = 'left'; g.font = '800 38px Inter'; g.fillText('Мені: +5 хв сну', 50, 220); g.fillText('Мені завтра:', 50, 300); g.fillStyle = '#e83a3a'; g.fillText('−5 хв, без сніданку,', 50, 350); g.fillText('біг до маршрутки', 50, 400);
  g.strokeStyle = '#9a9080'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, 540); g.lineTo(w - 50, 540); g.stroke(); g.fillStyle = '#9a9080'; g.font = '700 26px Inter'; g.fillText('підпис', 50, 580);
  if (sig > 0) { g.strokeStyle = '#2a4ab8'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); const N = Math.floor(40 * Math.min(1, sig)); for (let i = 0; i <= N; i++) { const u = i / 40, x = 90 + u * 330, y = 520 - Math.sin(u * 22) * 26 * (1 - u * 0.5) - u * 10; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  dealD.t.needsUpdate = true; }
drawDeal(0);
const deal = mesh(new THREE.PlaneGeometry(0.42, 0.525), new THREE.MeshStandardMaterial({ map: dealD.t, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveMap: dealD.t, emissiveIntensity: 0.15 }), room, V(1.4, 1.2, -0.9), { cast: true });

// ======================= THE STREET (XS) =======================
const street = new THREE.Group(); scene.add(street); street.position.set(XS, 0, 0);
mesh(new THREE.PlaneGeometry(60, 6).rotateX(-Math.PI / 2), texMat(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a5a62'; g.fillRect(0, 0, w, h); fbm(g, w, h, 96, ['#4a4a52', '#6a6a72'], 2500, 1, 3); }), { bumpScale: 0.4, rough: 0.9 }), street, V(0, 0, -1.6), { cast: false });
for (let x = -30; x < 30; x += 3) mesh(new THREE.PlaneGeometry(1.4, 0.12).rotateX(-Math.PI / 2), std(0xf0f0e8, { roughness: 0.8 }), street, V(x, 0.004, -1.6), { cast: false });
const swTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,80,70,0.4)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } fbm(g, w, h, 97, ['#b8b0a4', '#d8d0c4'], 900, 1, 3); });
mesh(box(60, 0.12, 3.0), texMat(tile(swTex, 40, 2), { bumpScale: 0.3 }), street, V(0, 0.06, 2.9), { cast: false });
mesh(box(60, 0.14, 0.12), std(0xd8d4cc), street, V(0, 0.07, 1.4), { cast: false });
const streetSky = mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ map: daySky, toneMapped: false, color: 0xd8e0ea }), street, V(0, 10, -22), { cast: false, receive: false });
{ const r = rng(98), cols = [0xe8b87a, 0xd88a7a, 0xa8c8d8, 0xf0d8a0, 0xb8a8d0, 0x9ac0a0];
  const winT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffffff00'; g.clearRect(0, 0, w, h); g.fillStyle = '#f8f4ee'; g.fillRect(14, 10, 100, 112); g.fillStyle = '#6a8ab0'; g.fillRect(24, 20, 80, 92); g.fillStyle = '#9ab8d8'; g.fillRect(24, 20, 80, 30); g.fillStyle = '#f8f4ee'; g.fillRect(62, 20, 4, 92); });
  for (let i = 0; i < 12; i++) { const w = 3.2 + r() * 1.6, h = 5 + r() * 5, x = -22 + i * 4.4; const b = mesh(box(w, h, 3), std(cols[i % 6], { roughness: 0.85 }), street, V(x, h / 2, -6.5));
    const wm = new THREE.MeshStandardMaterial({ map: tile(winT, Math.floor(w / 1.1), Math.floor(h / 1.4)), alphaTest: 0.5, roughness: 0.6 }); mesh(new THREE.PlaneGeometry(w * 0.9, h * 0.85), wm, street, V(x, h / 2 + 0.3, -4.98), { cast: false }); } }
// the marshrutka
const bus = new THREE.Group(); street.add(bus);
const busTex = canvasTex(1024, 384, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a3440'; for (let i = 0; i < 4; i++) rr(g, 60 + i * 200, 50, 170, 130, 16), g.fill(); rr(g, 860, 40, 140, 160, 16); g.fill(); g.fillStyle = '#e83a3a'; g.fillRect(0, 210, w, 26); g.fillStyle = '#2a1d17'; g.font = '900 64px Inter'; g.fillText('МАРШРУТКА № 5', 70, 320); });
const busMat = new THREE.MeshStandardMaterial({ map: busTex, roughness: 0.4 });
mesh(box(3.6, 1.55, 1.6), [std(0xf2c230), std(0xf2c230), std(0xf8d850), std(0xf2c230), busMat, std(0xf2c230)], bus, V(0, 1.0, 0));
for (const x of [-1.2, 1.2]) for (const z of [-0.75, 0.75]) { const wh = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 20), std(0x22222a, { roughness: 0.7 }), bus, V(x, 0.3, z)); wh.rotation.x = Math.PI / 2; }
const busBack = mesh(new THREE.PlaneGeometry(1.5, 0.4), new THREE.MeshStandardMaterial({ map: label('№ 5', { bg: '#2a3440', fg: '#ffd040' }), roughness: 0.5 }), bus, V(-1.81, 1.45, 0), { cast: false }); busBack.rotation.y = -Math.PI / 2;
const BUS_Z = -1.0;
const stopSign = new THREE.Group(); street.add(stopSign); stopSign.position.set(2.2, 0, 1.9);
mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 10), std(0x6a6a72, { metalness: 0.6, roughness: 0.4 }), stopSign, V(0, 1.3, 0)); mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w) => { g.fillStyle = '#2a6ad8'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.font = '900 150px Inter'; g.textAlign = 'center'; g.fillText('А', w / 2, 180); }), roughness: 0.5 }), stopSign, V(0, 2.4, 0.04), { cast: false });

// ======================= STUDIO: the explanation =======================
const studio = new THREE.Group(); scene.add(studio); studio.position.set(XD, 0, 0);
const gridTex = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a5a'); gr.addColorStop(1, '#4a3a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,170,230,0.4)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 12), roughness: 0.4, metalness: 0.15, color: 0xb0a4c8 }), studio, V(4, 0, -14), { cast: false });
const titleWall = mesh(new THREE.PlaneGeometry(13, 12), new THREE.MeshStandardMaterial({ map: tile(gridTex, 2.6, 2.4), roughness: 0.8, emissive: 0x30245a, emissiveIntensity: 0.7 }), studio, V(0, 6, -4.2), { cast: false });
function neonSign(lines, col, w, h, pos, parent = studio) { const d = dyn(1024, 256 * lines.length);
  const draw = (on) => { const { g } = d; g.fillStyle = '#2c2644'; g.fillRect(0, 0, d.w, d.h); g.textAlign = 'center'; let fs = 92; g.font = `900 ${fs}px Inter`; while (Math.max(...lines.map(l => g.measureText(l).width)) > d.w * 0.92) { fs -= 4; g.font = `900 ${fs}px Inter`; }
    g.shadowColor = on ? col : 'transparent'; g.shadowBlur = on ? 28 : 0; g.fillStyle = on ? '#fff0f6' : '#2e2a34'; lines.forEach((l, i) => g.fillText(l, d.w / 2, 160 + i * 230 - (lines.length - 1) * 20)); g.shadowBlur = 0; d.t.needsUpdate = true; };
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: d.t, emissive: 0xffffff, emissiveMap: d.t, emissiveIntensity: 1.5, roughness: 0.6 }), parent, pos, { cast: false }); draw(true); return { m, draw }; }
const titleNeon = neonSign(['ГІПЕРБОЛІЧНЕ', 'ЗНЕЦІНЕННЯ'], '#ff5ad8', 3.8, 1.9, V(0, 3.6, -4.15));
const pedMat = std(0x4a4070, { roughness: 0.45, metalness: 0.2 });
mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.45, 32), pedMat, studio, V(0, 0.225, 0));
const bigBtn = new Item(drawButton, 1.3, 1.083, studio, V(0, 0.45, 0), { expr: 'smug' });
// the lamp road in the fog: near lamps blind, far ones barely glow
const lampRoad = new THREE.Group(); studio.add(lampRoad); lampRoad.position.set(XL, 0, 0);
mesh(new THREE.PlaneGeometry(2.6, 40).rotateX(-Math.PI / 2), std(0x2a2238, { roughness: 0.6 }), lampRoad, V(0, 0.004, -15), { cast: false });
const LAMPS = [[-0.95, 0], [0.95, -4.5], [-0.95, -10], [0.95, -16], [-0.95, -19.5]].map(([x, z], i) => {
  const g = new THREE.Group(); lampRoad.add(g); g.position.set(x, 0, z); const s = x < 0 ? 1 : -1;
  const iron = std(0x5a566a, { metalness: 0.15, roughness: 0.55 });
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.3, 12), iron, g, V(0, 1.65, 0)); mesh(box(0.7, 0.05, 0.05), iron, g, V(s * 0.32, 3.25, 0));
  mesh(new THREE.ConeGeometry(0.2, 0.18, 16, 1, true), iron, g, V(s * 0.62, 3.2, 0));
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd890, emissiveIntensity: 4, roughness: 0.3 });
  const bulb = mesh(new THREE.SphereGeometry(0.11, 16, 12), bulbM, g, V(s * 0.62, 3.08, 0), { cast: false });
  const L = new THREE.PointLight(0xffc87a, 0, 9, 1.3); g.add(L); L.position.set(s * 0.62, 2.95, 0.1);
  const d = dyn(512, 256); const signM = new THREE.MeshStandardMaterial({ map: d.t, emissive: 0xffffff, emissiveMap: d.t, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide });
  const sign = mesh(new THREE.PlaneGeometry(1.3, 0.65), signM, g, V(s * 0.05, 2.05, 0.08), { cast: false });
  const write = (l1, l2, col = '#ffffff', bg = '#2c2644') => { const { g: q, w, h } = d; sign.visible = !!l1; q.fillStyle = bg; q.fillRect(0, 0, w, h); q.lineWidth = 12; q.strokeStyle = '#d8c8f0'; q.strokeRect(6, 6, w - 12, h - 12); q.textAlign = 'center'; q.fillStyle = col;
    let fs = 96; q.font = `900 ${fs}px Inter`; while (q.measureText(l1).width > w * 0.88) { fs -= 4; q.font = `900 ${fs}px Inter`; } q.fillText(l1, w / 2, l2 ? 112 : 158);
    if (l2) { let f2 = 54; q.font = `800 ${f2}px Inter`; while (q.measureText(l2).width > w * 0.88) { f2 -= 3; q.font = `800 ${f2}px Inter`; } q.fillStyle = '#d8c8f0'; q.fillText(l2, w / 2, 200); } d.t.needsUpdate = true; };
  return { g, bulbM, L, sign, write, bulbW: () => g.localToWorld(V(s * 0.62, 3.08, 0)), signW: () => g.localToWorld(V(s * 0.05, 2.05, 0.08)) };
});
const studioFog = new THREE.FogExp2(0x4a3e70, 0.07);

// ======================= SET DRESSING (STYLE §13: no empty surfaces) =======================
// Every surface gets a pattern + relief, every wall gets objects, every location gets depth layers.
const DR = rng(4242);
const pick = a => a[Math.floor(DR() * a.length)];
const matCache = new Map();
const col = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, std(c, o)); return matCache.get(k); };
const brass = std(0xd8b060, { metalness: 0.9, roughness: 0.3 });
const glassM = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45 });
function rbox(w, h, d, r = 0.02) { const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2); const p = g.attributes.position; // cheap bevel: pull corners in
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ex = Math.abs(x) > w / 2 - 1e-4, ey = Math.abs(y) > h / 2 - 1e-4, ez = Math.abs(z) > d / 2 - 1e-4;
    if (ex + ey + ez >= 2) { p.setXYZ(i, x - Math.sign(x) * r * (ex && (ey || ez) ? 0.6 : 0), y - Math.sign(y) * r * (ey && (ex || ez) ? 0.6 : 0), z - Math.sign(z) * r * (ez && (ex || ey) ? 0.6 : 0)); } }
  g.computeVertexNormals(); return g; }
const woodTex = (base, seed) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${60 + r() * 40},${30 + r() * 20},${10},${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 3; g.beginPath(); let y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) { y += (r() - 0.5) * 6; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(70,35,15,0.25)'; g.lineWidth = 2; const x = r() * w, y = r() * h; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, k * 9, k * 4, 0, 0, 7); g.stroke(); } } });
const woodM = texMat(woodTex('#a8764e', 11), { bumpScale: 0.6, rough: 0.55 });
const woodLightM = texMat(woodTex('#dcc4a0', 12), { bumpScale: 0.5, rough: 0.5 });

// ---------------- bedroom: walls ----------------
const wall2 = canvasTex(512, 512, (g, w, h) => { // two-tone stripes + leaf sprigs
  g.fillStyle = '#c4e2d8'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { g.fillStyle = '#b2d6cb'; g.fillRect(x, 0, 26, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 30, 0, 3, h); }
  const r = rng(77); for (let y = 24; y < h; y += 64) for (let x = 45 + (y / 64 % 2) * 0; x < w; x += 64) { const s = 0.8 + r() * 0.3;
    g.strokeStyle = '#6aa890'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y + 16 * s); g.quadraticCurveTo(x + 2, y, x - 1, y - 14 * s); g.stroke();
    g.fillStyle = '#7ab8a0'; for (const [dx, dy, a] of [[-6, -6, -0.7], [6, -2, 0.7], [-5, 6, -0.9]]) { g.save(); g.translate(x + dx * s, y + dy * s); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 7 * s, 3.2 * s, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#f2a888'; g.beginPath(); g.arc(x, y - 15 * s, 3.4, 0, 7); g.fill(); }
  fbm(g, w, h, 78, ['#a8ccc0', '#e0f0ea'], 900, 1, 3); });
rWall.map = tile(wall2, 3.5, 1.6); rWall.bumpMap = rWall.map; rWall.bumpScale = 0.6; rWall.needsUpdate = true;
const panelTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f3ece0'; g.fillRect(0, 0, w, h); // painted wainscot panels
  for (let x = 16; x < w; x += 128) { g.strokeStyle = 'rgba(120,100,80,0.45)'; g.lineWidth = 6; g.strokeRect(x, 36, 96, h - 72); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.strokeRect(x + 5, 41, 86, h - 82); }
  g.fillStyle = 'rgba(120,100,80,0.35)'; g.fillRect(0, 0, w, 10); fbm(g, w, h, 79, ['#e8e0d0', '#fffaf0'], 500, 1, 3); });
const WH = 0.95;
function wainscot(x0, x1, z, rotY, len) { const m = mesh(new THREE.BoxGeometry(len, WH, 0.03), texMat(tile(panelTex, len / 1.1, 1), { bumpScale: 1.2, rough: 0.5 }), room, V(x0, WH / 2, z), { cast: false }); m.rotation.y = rotY;
  const cap = mesh(new THREE.BoxGeometry(len, 0.05, 0.06), col(0xfffaf2, { roughness: 0.45 }), room, V(x0, WH, z), { cast: false }); cap.rotation.y = rotY;
  const sk = mesh(new THREE.BoxGeometry(len, 0.12, 0.04), col(0xfffaf2, { roughness: 0.45 }), room, V(x0, 0.06, z), { cast: false }); sk.rotation.y = rotY; }
wainscot(-1.5 + (-2.6 - -1.5) / 2, 0, RB + 0.015, 0, 1.1); wainscot((-0.35 + RR) / 2, 0, RB + 0.015, 0, RR + 0.35);
wainscot(-1.5 + 0.575, 0, RB + 0.015, 0, 1.15); // under the window
for (const [x, s] of [[RL + 0.015, 1], [RR - 0.015, -1]]) { const len = RF - RB; const m = mesh(new THREE.BoxGeometry(len, WH, 0.03), texMat(tile(panelTex, len / 1.1, 1), { bumpScale: 1.2, rough: 0.5 }), room, V(x, WH / 2, (RF + RB) / 2), { cast: false }); m.rotation.y = s * Math.PI / 2;
  const cap = mesh(new THREE.BoxGeometry(len, 0.05, 0.06), col(0xfffaf2, { roughness: 0.45 }), room, V(x, WH, (RF + RB) / 2), { cast: false }); cap.rotation.y = s * Math.PI / 2; }
// crown moulding
for (const [p, ry, len] of [[V((RL + RR) / 2, RH - 0.05, RB + 0.04), 0, RR - RL], [V(RL + 0.04, RH - 0.05, (RF + RB) / 2), Math.PI / 2, RF - RB], [V(RR - 0.04, RH - 0.05, (RF + RB) / 2), Math.PI / 2, RF - RB]]) { const m = mesh(new THREE.BoxGeometry(len, 0.1, 0.08), col(0xfffaf2, { roughness: 0.5 }), room, p, { cast: false }); m.rotation.y = ry; }

// ---------------- window: radiator, sill plants, city view ----------------
{ const rad = new THREE.Group(); room.add(rad); rad.position.set(-0.92, 0.2, RB + 0.09);
  for (let i = 0; i < 11; i++) mesh(rbox(0.07, 0.55, 0.08, 0.02), col(0xf4f4f0, { roughness: 0.35 }), rad, V(-0.4 + i * 0.08, 0.3, 0));
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 8).rotateZ(Math.PI / 2), col(0xe8e8e4, { roughness: 0.35 }), rad, V(0, 0.08, 0)); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 10).rotateZ(Math.PI / 2), brass, rad, V(0.48, 0.12, 0)); }
function pot(parent, p, s = 1, leaf = 0x4a9a5a, potC = 0xd8784a) { const g = new THREE.Group(); parent.add(g); g.position.copy(p); g.scale.setScalar(s);
  mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 14), col(potC, { roughness: 0.7 }), g, V(0, 0.05, 0)); mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.02, 14), col(potC, { roughness: 0.7 }), g, V(0, 0.1, 0));
  const lm = col(leaf, { roughness: 0.6 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + DR(), l = mesh(new THREE.SphereGeometry(0.035, 8, 6).scale(0.7, 2.2, 0.3), lm, g, V(Math.cos(a) * 0.03, 0.16 + DR() * 0.05, Math.sin(a) * 0.03)); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); } return g; }
pot(room, V(-1.25, 1.0, RB + 0.12), 1.1); pot(room, V(-0.6, 1.0, RB + 0.12), 0.9, 0x6aaa4a, 0x5a8ad8);
{ const cact = new THREE.Group(); room.add(cact); cact.position.set(-0.92, 1.0, RB + 0.12); mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 12), col(0xf2e0c0), cact, V(0, 0.035, 0)); mesh(new THREE.CapsuleGeometry(0.03, 0.09, 4, 10), col(0x5aa86a, { roughness: 0.6 }), cact, V(0, 0.13, 0)); mesh(new THREE.CapsuleGeometry(0.016, 0.04, 4, 8), col(0x5aa86a), cact, V(0.035, 0.13, 0)).rotation.z = -0.9; mesh(new THREE.SphereGeometry(0.014, 8, 6), col(0xff6a8a), cact, V(0, 0.2, 0)); }
// city behind the window: two layers of facades between glass and sky
const cityTex = (seed, cols, lit) => canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const r = rng(seed); let x = -20;
  while (x < w) { const bw = 90 + r() * 120, bh = 200 + r() * 280; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, h - bh, bw, bh); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, h - bh, bw, 8);
    for (let y = h - bh + 22; y < h - 20; y += 30) for (let wx = x + 12; wx < x + bw - 16; wx += 24) { g.fillStyle = r() < lit ? '#ffe0a0' : 'rgba(60,80,110,0.55)'; g.fillRect(wx, y, 12, 16); }
    if (r() < 0.4) { g.fillStyle = '#6a6a72'; g.fillRect(x + bw * 0.6, h - bh - 30, 4, 30); } x += bw + 4 + r() * 10; } });
const cityNear = mesh(new THREE.PlaneGeometry(5.5, 2.75), new THREE.MeshBasicMaterial({ map: cityTex(301, ['#e8b88a', '#d89a8a', '#c8b8d8', '#f0d0a0'], 0.08), alphaTest: 0.5, color: 0xe8dcd4 }), room, V(-1.0, 0.75, RB - 1.4), { cast: false, receive: false });
const cityFar = mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ map: cityTex(302, ['#b8a8c8', '#a8b8d0', '#c0b0c0'], 0.05), alphaTest: 0.5, color: 0xd8d0e0, fog: false }), room, V(-1.0, 1.3, RB - 2.2), { cast: false, receive: false });
mesh(new THREE.PlaneGeometry(1.15, 1.2), glassM, room, V(-0.925, 1.6, RB + 0.005), { cast: false, receive: false });

// ---------------- back wall: shelf with books, corkboard, fairy lights, framed poster ----------------
const SPINES = [0xe85a4a, 0x4a7ad8, 0xf2c230, 0x5aa86a, 0xf4f0e8, 0x8a5ac8, 0x2a3a5a, 0xe88a3a, 0x3ab8b0];
function books(parent, x0, x1, y, z, depth = 0.16, maxH = 0.24, lean = true) { let x = x0; while (x < x1 - 0.03) { const t = 0.025 + DR() * 0.03, hh = maxH * (0.7 + DR() * 0.3);
  if (lean && DR() < 0.08 && x + hh < x1) { const b = mesh(rbox(hh, t, depth, 0.004), col(pick(SPINES), { roughness: 0.7 }), parent, V(x + hh / 2, y + t / 2, z)); x += hh + 0.01; continue; }
  const b = mesh(rbox(t, hh, depth, 0.004), col(pick(SPINES), { roughness: 0.7 }), parent, V(x + t / 2, y + hh / 2, z)); b.rotation.z = (DR() - 0.5) * 0.04;
  if (DR() < 0.5) mesh(new THREE.BoxGeometry(t * 1.02, 0.012, depth * 1.01), col(0xf8e8a0, { roughness: 0.5 }), b, V(0, hh * 0.3, 0), { cast: false }); x += t + 0.002; } }
{ const sh = mesh(rbox(1.1, 0.035, 0.22, 0.008), woodM, room, V(0.8, 1.42, RB + 0.11)); for (const x of [0.35, 1.25]) mesh(box(0.025, 0.12, 0.16), brass, room, V(x, 1.36, RB + 0.08));
  books(room, 0.28, 0.95, 1.44, RB + 0.12, 0.17, 0.26); pot(room, V(1.05, 1.44, RB + 0.12), 0.9, 0x3a8a4a, 0xf4f0e8);
  // toy robot
  const tr = new THREE.Group(); room.add(tr); tr.position.set(1.24, 1.44, RB + 0.12); mesh(rbox(0.09, 0.1, 0.07, 0.015), col(0x9ab8d8, { metalness: 0.4, roughness: 0.4 }), tr, V(0, 0.05, 0)); mesh(rbox(0.07, 0.06, 0.06, 0.015), col(0x9ab8d8, { metalness: 0.4, roughness: 0.4 }), tr, V(0, 0.135, 0)); for (const x of [-0.016, 0.016]) mesh(new THREE.SphereGeometry(0.008, 8, 6), col(0x2a2a3a), tr, V(x, 0.14, 0.031)); mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04), col(0x5a5a6a), tr, V(0, 0.18, 0)); mesh(new THREE.SphereGeometry(0.01, 8, 6), col(0xe83a3a), tr, V(0, 0.2, 0)); }
const corkTex = canvasTex(512, 640, (g, w, h) => { g.fillStyle = '#c89a62'; g.fillRect(0, 0, w, h); fbm(g, w, h, 81, ['#a87a42', '#e0b880', '#8a6232'], 4000, 1, 3);
  g.strokeStyle = '#8a5a32'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22); const r = rng(82);
  const notes = [['#ffe14a', 'КУПИТИ\nХЛІБ'], ['#ff9ab8', 'ЛЯГТИ\nО 23:00'], ['#8ad8ff', 'ІСПИТ\nПТ'], ['#b8f08a', 'МАМІ\nЗАТЕЛЕФ.']];
  notes.forEach(([c, t], i) => { g.save(); g.translate(60 + (i % 2) * 210 + r() * 30, 60 + Math.floor(i / 2) * 260 + r() * 30); g.rotate((r() - 0.5) * 0.25); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(6, 8, 170, 160); g.fillStyle = c; g.fillRect(0, 0, 170, 160); g.fillStyle = '#2a1d17'; g.font = '800 30px Inter'; t.split('\n').forEach((l, k) => g.fillText(l, 14, 60 + k * 40)); g.fillStyle = '#e83a3a'; g.beginPath(); g.arc(85, 12, 10, 0, 7); g.fill(); g.restore(); });
  g.save(); g.translate(300, 520); g.rotate(0.12); g.fillStyle = '#fff'; g.fillRect(-80, -70, 160, 130); g.fillStyle = '#8ac8f0'; g.fillRect(-68, -58, 136, 90); g.fillStyle = '#5aa86a'; g.beginPath(); g.moveTo(-68, 32); g.lineTo(-20, -10); g.lineTo(20, 20); g.lineTo(68, -20); g.lineTo(68, 32); g.fill(); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(40, -35, 12, 0, 7); g.fill(); g.restore(); });
mesh(new THREE.BoxGeometry(0.5, 0.62, 0.025), texMat(corkTex, { bumpScale: 0.8, rough: 0.9 }), room, V(-0.03, 1.62, RB + 0.015), { cast: true });
// fairy lights: a sagging string with warm bulbs across the back wall
const fairy = []; { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, x = lerp(-2.45, 2.1, u), seg = (u * 4) % 1; pts.push(V(x, RH - 0.18 - Math.sin(seg * Math.PI) * 0.16, RB + 0.05)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.004, 4), col(0x3a4a3a), room, V(0, 0, 0), { cast: false });
  const bm = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 3.2, roughness: 0.3 }); fairy.push(bm);
  pts.forEach((p, i) => { if (i % 2) return; mesh(new THREE.SphereGeometry(0.018, 8, 6), bm, room, p.clone().add(V(0, -0.025, 0.01)), { cast: false }); }); }
// frame around the РАНОК poster
for (const [w, h, x, y] of [[0.7, 0.04, 1.55, 2.195], [0.7, 0.04, 1.55, 1.305], [0.04, 0.93, 1.22, 1.75], [0.04, 0.93, 1.88, 1.75]]) mesh(box(w, h, 0.03), col(0x2a2a30, { roughness: 0.4 }), room, V(x, y, RB + 0.015));

// ---------------- bookcase in the back-left corner ----------------
{ const bc = new THREE.Group(); room.add(bc); bc.position.set(-2.12, 0, RB + 0.2);
  for (const [w, h, d, x, y, z] of [[0.8, 1.9, 0.02, 0, 0.95, -0.17], [0.03, 1.9, 0.36, -0.385, 0.95, 0], [0.03, 1.9, 0.36, 0.385, 0.95, 0], [0.8, 0.03, 0.36, 0, 1.885, 0]]) mesh(box(w, h, d), woodLightM, bc, V(x, y, z));
  [0.06, 0.5, 0.94, 1.38].forEach((y, i) => { mesh(box(0.77, 0.03, 0.34), woodLightM, bc, V(0, y, 0)); if (i < 3) books(bc, -0.36, i === 1 ? 0.05 : 0.36, y + 0.015, 0, 0.26, 0.34);
    else { pot(bc, V(0.2, y + 0.015, 0), 1.2, 0x4a9a5a, 0xf2c230); mesh(new THREE.SphereGeometry(0.08, 16, 12), col(0x5a8ad8, { roughness: 0.4 }), bc, V(-0.15, y + 0.1, 0)); mesh(new THREE.TorusGeometry(0.085, 0.006, 6, 24), brass, bc, V(-0.15, y + 0.1, 0)).rotation.y = 0.5; } });
  // a box and a trophy on the middle shelf
  mesh(rbox(0.22, 0.16, 0.24, 0.01), col(0xe85a4a, { roughness: 0.8 }), bc, V(0.24, 0.6, 0)); mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.08, 12), brass, bc, V(0.24, 0.72, 0)); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), brass, bc, V(0.24, 0.79, 0)); }

// ---------------- bed: patterned duvet, headboard slats, extra pillow, plush ----------------
const duvetTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5a9ad8'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a88c8'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h); g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 64);
  const r = rng(83); g.fillStyle = '#ffe9a0'; for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 6; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 - 1.57, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
  fbm(g, w, h, 84, ['#3a78b8', '#7ab8e8'], 800, 2, 6); });
duvet.material = texMat(tile(duvetTex, 1.2, 1.2), { bumpScale: 0.8, rough: 0.95 });
for (let i = 0; i < 6; i++) mesh(rbox(0.08, 0.5, 0.05, 0.015), woodM, room, V(BEDX - 0.4 + i * 0.16, 1.08, -2.04));
mesh(rbox(1.16, 0.06, 0.09, 0.02), woodM, room, V(BEDX, 1.35, -2.04));
mesh(noisy(new THREE.BoxGeometry(0.4, 0.14, 0.3, 4, 2, 3), 0.1, 3), col(0xf2c230, { roughness: 1 }), room, V(BEDX + 0.3, 0.6, -1.65)).rotation.x = -0.5;
mesh(noisy(new THREE.BoxGeometry(1.14, 0.06, 0.32, 8, 2, 4), 0.05, 4), texMat(tile(canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#e86a5a' : '#f4e8d8'; g.fillRect(x, 0, 16, h); } }), 4, 1), { bumpScale: 0.3, rough: 1 }), room, V(BEDX, 0.63, 0.22));
{ const bear = new THREE.Group(); room.add(bear); bear.position.set(BEDX + 0.42, 0.56, -1.55); bear.rotation.y = -0.6; const fur = col(0xb87a4a, { roughness: 1 });
  mesh(new THREE.SphereGeometry(0.07, 14, 10).scale(1, 1.15, 0.9), fur, bear, V(0, 0.08, 0)); mesh(new THREE.SphereGeometry(0.055, 14, 10), fur, bear, V(0, 0.19, 0)); for (const x of [-0.04, 0.04]) mesh(new THREE.SphereGeometry(0.02, 8, 6), fur, bear, V(x, 0.235, 0)); mesh(new THREE.SphereGeometry(0.022, 8, 6), col(0xe8c8a0), bear, V(0, 0.18, 0.045)); }

// ---------------- nightstand: books, water glass, phone + cable, legs ----------------
mesh(rbox(0.18, 0.04, 0.13, 0.006), col(0x4a7ad8, { roughness: 0.7 }), room, V(1.5, 0.57, -1.15)); mesh(rbox(0.16, 0.035, 0.12, 0.006), col(0xf2c230, { roughness: 0.7 }), room, V(1.51, 0.607, -1.15)).rotation.y = 0.2;
mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.1, 14, 1, true), glassM, room, V(1.84, 0.6, -1.17)); mesh(new THREE.CylinderGeometry(0.027, 0.024, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0xa8d8f0, transparent: true, opacity: 0.5, roughness: 0.05 }), room, V(1.84, 0.59, -1.17), { cast: false });
mesh(rbox(0.07, 0.008, 0.14, 0.004), col(0x1a1a22, { roughness: 0.25, metalness: 0.4 }), room, V(1.78, 0.555, -0.85)).rotation.y = 0.3;
mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(1.8, 0.556, -0.78), V(1.84, 0.556, -0.76), V(1.89, 0.45, -0.75), V(1.9, 0.2, -0.76), V(1.5, 0.004, -0.8), V(1.9, 0.004, -0.6)]), 40, 0.004, 5), col(0xf4f4f4), room, V(0, 0, 0), { cast: false });
mesh(box(0.38, 0.02, 0.02), brass, room, V(1.65, 0.18, -0.775));

// ---------------- dresser: wood, items on top (left clear for the alarm & button) ----------------
{ const dm = texMat(woodTex('#e0c8a4', 13), { bumpScale: 0.5, rough: 0.5 }); for (const c of room.children) if (c.geometry && c.geometry.type === 'BoxGeometry' && Math.abs(c.position.x + 2.33) < 1e-3 && Math.abs(c.position.y - 0.45) < 1e-3) c.material = dm;
  mesh(rbox(0.16, 0.2, 0.025, 0.006), col(0x2a2a30, { roughness: 0.4 }), room, V(-2.48, 1.0, -0.62)).rotation.y = 1.25; mesh(new THREE.PlaneGeometry(0.12, 0.16), new THREE.MeshStandardMaterial({ map: canvasTex(128, 160, (g, w, h) => { g.fillStyle = '#8ac8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(64, 70, 26, 0, 7); g.fill(); g.fillStyle = '#5a9a5a'; g.fillRect(0, 120, w, 40); }) }), room, V(-2.466, 1.0, -0.613), { cast: false }).rotation.y = 1.25;
  const jar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), glassM, room, V(-2.42, 0.96, 0.18)); for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 12), brass, room, V(-2.42 + (DR() - 0.5) * 0.05, 0.905 + i * 0.006, 0.18 + (DR() - 0.5) * 0.05));
  // keys + coins scattered near the front
  const keyM = col(0xb8b8c0, { metalness: 0.9, roughness: 0.3 }); mesh(new THREE.TorusGeometry(0.018, 0.003, 6, 16).rotateX(Math.PI / 2), keyM, room, V(-2.25, 0.903, -0.75)); mesh(box(0.05, 0.004, 0.012), keyM, room, V(-2.22, 0.903, -0.73)).rotation.y = 0.6;
  for (const [x, z] of [[-2.2, 0.15], [-2.17, 0.12], [-2.23, 0.11], [-2.42, -0.3]]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 12), brass, room, V(x, 0.902, z));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.38, 0.902, -0.08), V(-2.44, 0.902, -0.16), V(-2.37, 0.902, -0.24), V(-2.46, 0.902, -0.3), V(-2.5, 0.902, -0.2)]), 30, 0.0035, 5), col(0xf4f4f4), room, V(0, 0, 0), { cast: false }); for (const [x, z] of [[-2.5, -0.2], [-2.38, -0.08]]) mesh(new THREE.SphereGeometry(0.012, 10, 8), col(0xf4f4f4, { roughness: 0.3 }), room, V(x, 0.905, z));
  mesh(new THREE.PlaneGeometry(0.08, 0.08).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: label('ВСТАТИ!', { w: 128, h: 128, bg: '#ffe14a', fg: '#2a1d17', size: 0.22 }) }), room, V(-2.19, 0.901, -0.21), { cast: false }).rotation.z = 0.3;
  // mirror above the dresser
  mesh(rbox(0.04, 0.78, 0.62, 0.015), col(0xd8b060, { metalness: 0.7, roughness: 0.35 }), room, V(RL + 0.03, 1.6, -0.2));
  const art = canvasTex(320, 400, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffb870'); gr.addColorStop(0.55, '#ff7a6a'); gr.addColorStop(0.56, '#3a5ab8'); gr.addColorStop(1, '#2a3a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(w / 2, h * 0.55, 70, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(255,233,160,0.6)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w / 2 - 60 + i * 8, h * 0.6 + i * 24); g.lineTo(w / 2 + 60 - i * 8, h * 0.6 + i * 24); g.stroke(); }
    g.fillStyle = '#1a2040'; g.beginPath(); g.moveTo(0, h * 0.56); g.lineTo(70, h * 0.4); g.lineTo(120, h * 0.56); g.fill(); g.fillStyle = '#fff'; g.font = '900 34px Inter'; g.textAlign = 'center'; g.fillText('ОДЕСА', w / 2, 50); });
  mesh(new THREE.PlaneGeometry(0.54, 0.7), new THREE.MeshStandardMaterial({ map: art, roughness: 0.6 }), room, V(RL + 0.055, 1.6, -0.2), { cast: false }).rotation.y = Math.PI / 2; }

// ---------------- right wall: desk, chair, lamp, laptop, mug, papers; backpack ----------------
{ const dk = new THREE.Group(); room.add(dk); dk.position.set(RR - 0.34, 0, 1.55);
  mesh(rbox(0.62, 0.04, 1.2, 0.01), woodM, dk, V(0, 0.74, 0)); for (const [x, z] of [[-0.27, -0.56], [-0.27, 0.56], [0.27, -0.56], [0.27, 0.56]]) mesh(box(0.04, 0.72, 0.04), col(0x2a2a30, { metalness: 0.5, roughness: 0.4 }), dk, V(x, 0.36, z));
  mesh(rbox(0.5, 0.18, 0.4, 0.01), woodLightM, dk, V(0, 0.6, -0.35)); mesh(box(0.08, 0.02, 0.02), brass, dk, V(-0.255, 0.6, -0.35));
  // laptop (open, glowing screen)
  mesh(rbox(0.28, 0.012, 0.2, 0.004), col(0xb8bcc8, { metalness: 0.6, roughness: 0.35 }), dk, V(-0.05, 0.767, 0.1)); const scr = new THREE.Group(); dk.add(scr); scr.position.set(0.09, 0.772, 0.1); scr.rotation.z = 0.25;
  mesh(rbox(0.012, 0.19, 0.28, 0.004), col(0xb8bcc8, { metalness: 0.6, roughness: 0.35 }), scr, V(0, 0.095, 0)); mesh(new THREE.PlaneGeometry(0.25, 0.165), new THREE.MeshStandardMaterial({ map: canvasTex(256, 168, (g, w, h) => { g.fillStyle = '#1a2a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e83a3a'; g.fillRect(14, 14, 120, 70); g.fillStyle = '#fff'; g.font = '800 20px Inter'; g.fillText('СЕРІЯ 7 з 8', 18, 110); g.fillStyle = '#ffe14a'; g.fillRect(14, 130, 160 * 0.8, 8); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(14, 130, 160, 8); }), emissive: 0xffffff, emissiveIntensity: 0.6 }), scr, V(-0.008, 0.095, 0), { cast: false }).rotation.y = -Math.PI / 2;
  // mug, pencil cup, papers
  const mug = mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 16), col(0xf2c230, { roughness: 0.4 }), dk, V(-0.15, 0.805, -0.3)); mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12), col(0xf2c230, { roughness: 0.4 }), dk, V(-0.15, 0.81, -0.255)).rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12, 1, true), col(0x5a8ad8, { roughness: 0.5 }), dk, V(0.15, 0.81, -0.45)); for (const [c, dx] of [[0xe83a3a, -0.01], [0xf2c230, 0.012], [0x3ab86a, 0]]) mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16), col(c), dk, V(0.15 + dx, 0.86, -0.45 + dx)).rotation.z = dx * 6;
  for (let i = 0; i < 3; i++) mesh(new THREE.PlaneGeometry(0.21, 0.29).rotateX(-Math.PI / 2), col(0xfaf8f2, { roughness: 0.9 }), dk, V(-0.1 + i * 0.02, 0.762 + i * 0.001, 0.42 - i * 0.03), { cast: false }).rotation.z = (DR() - 0.5) * 0.5;
  // desk lamp
  const dl = new THREE.Group(); dk.add(dl); dl.position.set(0.18, 0.76, -0.1); const lm = col(0xe85a4a, { roughness: 0.4, metalness: 0.2 }); mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.02, 16), lm, dl, V(0, 0.01, 0));
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3), lm, dl, V(-0.04, 0.15, 0)).rotation.z = 0.3; mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.25), lm, dl, V(-0.13, 0.36, 0)).rotation.z = -0.9; mesh(new THREE.ConeGeometry(0.06, 0.1, 16, 1, true), lm, dl, V(-0.24, 0.39, 0)).rotation.z = 0.7;
  // chair
  const ch = new THREE.Group(); room.add(ch); ch.position.set(RR - 0.85, 0, 1.75); ch.rotation.y = 1.2; mesh(rbox(0.42, 0.04, 0.42, 0.01), woodM, ch, V(0, 0.45, 0)); mesh(rbox(0.42, 0.45, 0.03, 0.01), woodM, ch, V(0, 0.7, -0.2));
  for (const [x, z] of [[-0.18, -0.18], [-0.18, 0.18], [0.18, -0.18], [0.18, 0.18]]) mesh(box(0.035, 0.45, 0.035), woodM, ch, V(x, 0.225, z));
  mesh(noisy(new THREE.BoxGeometry(0.46, 0.06, 0.3, 6, 2, 4), 0.06, 4), col(0xe8a03a, { roughness: 1 }), ch, V(0, 0.82, -0.17)).rotation.x = -1.2; // hoodie over the back
  // backpack against the desk
  const bp = new THREE.Group(); room.add(bp); bp.position.set(RR - 0.45, 0, 0.7); bp.rotation.y = -0.9; mesh(new THREE.CapsuleGeometry(0.14, 0.18, 6, 12).scale(1, 1, 0.6), col(0x3a6ad8, { roughness: 0.8 }), bp, V(0, 0.23, 0)); mesh(rbox(0.2, 0.14, 0.06, 0.02), col(0x2a50b0, { roughness: 0.8 }), bp, V(0, 0.15, 0.09)); mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14, Math.PI), col(0x1a2a5a), bp, V(0, 0.41, 0)); }

// ---------------- floor: patterned rug, slippers, clothes, books ----------------
const rugTex = canvasTex(512, 512, (g, w, h) => { const cx = w / 2; const rings = ['#e8785a', '#f4d8a0', '#e8785a', '#5aa0a0', '#f4d8a0', '#e8785a', '#c84a3a', '#f4d8a0'];
  rings.forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cx, w / 2 - i * 30, 0, 7); g.fill(); });
  g.strokeStyle = '#fff4dc'; g.lineWidth = 5; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.arc(cx + Math.cos(a) * 180, cx + Math.sin(a) * 180, 10, 0, 7); g.stroke(); }
  fbm(g, w, h, 85, ['#b85a3a', '#fff0d0'], 3000, 1, 2); });
for (const c of room.children) if (c.geometry && c.geometry.type === 'CircleGeometry') { c.material = texMat(rugTex, { bumpScale: 1.4, rough: 1 }); c.scale.setScalar(1.15); }
function slipper(p, ry) { const s = new THREE.Group(); room.add(s); s.position.copy(p); s.rotation.y = ry; mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10).rotateX(Math.PI / 2).scale(1, 0.35, 1), col(0x7a5ac8, { roughness: 1 }), s, V(0, 0.016, 0)); mesh(new THREE.SphereGeometry(0.05, 10, 8, 0, 6.283, 0, 1.4).scale(1, 0.6, 1), col(0x7a5ac8, { roughness: 1 }), s, V(0, 0.02, 0.05)); mesh(new THREE.SphereGeometry(0.02, 8, 6), col(0xffffff, { roughness: 1 }), s, V(0, 0.05, 0.08)); }
slipper(V(0.1, 0, -0.55), 0.3); slipper(V(-0.05, 0, -0.35), -0.4);
mesh(noisy(new THREE.BoxGeometry(0.42, 0.03, 0.36, 6, 1, 6), 0.05, 5), col(0x3ab86a, { roughness: 1 }), room, V(-0.45, 0.015, 2.1)).rotation.y = 0.5; // t-shirt
mesh(noisy(new THREE.BoxGeometry(0.16, 0.02, 0.06, 4, 1, 2), 0.02, 4), col(0xf4f0e8, { roughness: 1 }), room, V(-1.55, 0.01, -1.05)).rotation.y = 1.1; // a sock
{ const pile = new THREE.Group(); room.add(pile); pile.position.set(-1.55, 0, -1.6); let y = 0; for (let i = 0; i < 4; i++) { const hh = 0.03 + DR() * 0.02; const b = mesh(rbox(0.22 - i * 0.015, hh, 0.16, 0.005), col(pick(SPINES), { roughness: 0.7 }), pile, V(0, y + hh / 2, 0)); b.rotation.y = (DR() - 0.5) * 0.6; y += hh; } }
// coat hooks by the door with a scarf
for (let i = 0; i < 3; i++) { mesh(new THREE.SphereGeometry(0.02, 8, 6), brass, room, V(RL + 0.04, 1.65, 1.85 + i * 0.18)); }
mesh(rbox(0.04, 0.05, 0.6, 0.01), woodM, room, V(RL + 0.02, 1.65, 2.03));
mesh(noisy(new THREE.BoxGeometry(0.06, 0.55, 0.14, 2, 8, 2), 0.03, 6), col(0xe83a3a, { roughness: 1 }), room, V(RL + 0.06, 1.38, 2.03));
mesh(rbox(0.02, 0.12, 0.08, 0.005), col(0xfaf8f2, { roughness: 0.4 }), room, V(RL + 0.01, 1.15, 1.85)); // light switch
// ceiling lamp
{ const cl = new THREE.Group(); room.add(cl); cl.position.set(-0.1, RH, 0.4); mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.4), col(0x2a2a2a), cl, V(0, -0.2, 0)); mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, 6.283, 0, 1.6), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.5, side: THREE.DoubleSide }), cl, V(0, -0.58, 0), { cast: false }); }
// dust motes in the window light
{ const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = -1.6 + DR() * 2.6; pos[i * 3 + 1] = 0.3 + DR() * 2.0; pos[i * 3 + 2] = RB + 0.2 + DR() * 2.4; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  room.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xfff0d0, size: 0.012, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }))); }

// ======================= STREET dressing =======================
const shopTex = (name, bg, fg) => label(name, { w: 512, h: 128, bg, fg, size: 0.6 });
{ // far sidewalk + curb
  mesh(box(60, 0.12, 1.4), texMat(tile(swTex, 40, 1), { bumpScale: 0.3 }), street, V(0, 0.06, -5.3), { cast: false }); mesh(box(60, 0.14, 0.12), std(0xd8d4cc), street, V(0, 0.07, -4.6), { cast: false });
  // facades: cornices, ground-floor shops with awnings + signs, balconies, AC units
  const shops = [['КАВА', '#2a1d17', '#ffe14a'], ['АПТЕКА', '#2a9a5a', '#ffffff'], ['ХЛІБ', '#e8a03a', '#2a1d17'], ['КВІТИ', '#e85a8a', '#ffffff'], ['ПРОДУКТИ', '#3a6ad8', '#ffffff'], ['ШАУРМА', '#e83a3a', '#ffffff']];
  const r0 = rng(98), r = rng(198); for (let i = 0; i < 12; i++) { const w = 3.2 + r0() * 1.6, h = 5 + r0() * 5, x = -22 + i * 4.4; // same sizes as the base buildings
    const zf = -4.98; const [nm, bg, fg] = shops[i % shops.length];
    mesh(box(w + 0.2, 0.25, 0.3), col(0xf4ece0, { roughness: 0.6 }), street, V(x, h, zf + 0.1)); // cornice
    mesh(box(w * 0.92, 2.2, 0.08), col(0x2a3440, { roughness: 0.2, metalness: 0.3 }), street, V(x, 1.15, zf + 0.06)); // shop glass
    mesh(new THREE.PlaneGeometry(w * 0.7, 0.5), new THREE.MeshStandardMaterial({ map: shopTex(nm, bg, fg), emissive: 0xffffff, emissiveMap: shopTex(nm, bg, fg), emissiveIntensity: 0.25 }), street, V(x, 2.6, zf + 0.12), { cast: false });
    const aw = canvasTex(256, 64, (g, ww, hh) => { for (let k = 0; k < ww; k += 32) { g.fillStyle = (k / 32) % 2 ? bg : '#fff6e8'; g.fillRect(k, 0, 32, hh); } });
    const a = mesh(new THREE.PlaneGeometry(w * 0.85, 0.7), new THREE.MeshStandardMaterial({ map: aw, roughness: 0.8, side: THREE.DoubleSide }), street, V(x, 2.15, zf + 0.4)); a.rotation.x = -1.0;
    for (let fl = 1; fl < Math.floor(h / 1.6); fl++) { if (r() < 0.45) { const bx = x + (r() - 0.5) * w * 0.5; mesh(box(1.0, 0.08, 0.5), col(0xe8e0d8), street, V(bx, 1.2 + fl * 1.55, zf + 0.25)); mesh(box(1.0, 0.45, 0.03), col(0x5a5a62, { metalness: 0.5, roughness: 0.4 }), street, V(bx, 1.45 + fl * 1.55, zf + 0.5)); }
      if (r() < 0.3) mesh(rbox(0.45, 0.32, 0.25, 0.02), col(0xf4f4f0, { roughness: 0.5 }), street, V(x + (r() - 0.5) * w * 0.7, 1.0 + fl * 1.55, zf + 0.14)); } } }
// second row of taller buildings for depth
{ const r = rng(99), cols2 = [0xc8b8a8, 0xb8c0d0, 0xd8c8b0, 0xa8b8c8]; const winT2 = canvasTex(128, 128, (g) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#6a7a98'; for (let y = 12; y < 128; y += 32) for (let x = 12; x < 128; x += 32) g.fillRect(x, y, 16, 20); });
  for (let i = 0; i < 9; i++) { const w = 5 + r() * 3, h = 14 + r() * 10, x = -24 + i * 6; mesh(box(w, h, 3), new THREE.MeshStandardMaterial({ map: tile(winT2, w / 1.2, h / 1.2), color: cols2[i % 4], roughness: 0.9 }), street, V(x, h / 2, -13 - r() * 3), { cast: false }); } }
// trees, lamp posts, bench, bin, a kiosk on the near sidewalk
function tree(parent, p, s = 1) { const t = new THREE.Group(); parent.add(t); t.position.copy(p); t.scale.setScalar(s); mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.2, 10), col(0x6a4a32, { roughness: 0.9 }), t, V(0, 1.1, 0));
  const lm = [col(0x5aa85a, { roughness: 0.8 }), col(0x4a9050, { roughness: 0.8 }), col(0x7ac06a, { roughness: 0.8 })]; for (let i = 0; i < 9; i++) mesh(noisy(new THREE.IcosahedronGeometry(0.55 + DR() * 0.3, 2), 0.12, 3), lm[i % 3], t, V((DR() - 0.5) * 1.1, 2.4 + DR() * 0.9, (DR() - 0.5) * 1.1)); return t; }
for (const x of [-12, -6.5, 5.2, 11]) tree(street, V(x, 0.12, 1.85), 0.9);
for (const x of [-16, -9, -3, 3, 9, 15]) tree(street, V(x, 0.12, -4.75), 0.75);
function lampPost(parent, p) { const g = new THREE.Group(); parent.add(g); g.position.copy(p); const iron = col(0x3a3a42, { metalness: 0.6, roughness: 0.4 }); mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), iron, g, V(0, 1.8, 0)); mesh(box(0.6, 0.05, 0.05), iron, g, V(0, 3.55, -0.25)).rotation.y = Math.PI / 2; mesh(rbox(0.3, 0.1, 0.18, 0.03), iron, g, V(0, 3.5, -0.5)); return g; }
for (const x of [-9, 4.2, 12]) lampPost(street, V(x, 0.12, 1.6));
{ const bn = new THREE.Group(); street.add(bn); bn.position.set(-1.6 + 4.5, 0.12, 4.0); for (let i = 0; i < 3; i++) mesh(rbox(1.5, 0.04, 0.12, 0.01), woodM, bn, V(0, 0.45, -0.15 + i * 0.14)); for (let i = 0; i < 2; i++) mesh(rbox(1.5, 0.1, 0.03, 0.01), woodM, bn, V(0, 0.65 + i * 0.14, -0.25)); for (const x of [-0.65, 0.65]) mesh(box(0.05, 0.45, 0.4), col(0x2a2a30, { metalness: 0.5 }), bn, V(x, 0.225, -0.05)); }
{ const bin = mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.7, 16), col(0x3a8a5a, { roughness: 0.5, metalness: 0.3 }), street, V(-4.5, 0.47, 1.75)); }
// parked car on the far side
{ const car = new THREE.Group(); street.add(car); car.position.set(-8, 0, -3.6); const body = col(0xe8504a, { roughness: 0.25, metalness: 0.4 });
  mesh(rbox(3.2, 0.7, 1.5, 0.15), body, car, V(0, 0.6, 0)); mesh(rbox(1.8, 0.55, 1.4, 0.15), body, car, V(-0.2, 1.15, 0)); mesh(rbox(1.7, 0.4, 1.42, 0.08), col(0x2a3440, { roughness: 0.1, metalness: 0.6 }), car, V(-0.2, 1.17, 0));
  for (const x of [-1.0, 1.0]) for (const z of [-0.72, 0.72]) { mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 18).rotateX(Math.PI / 2), col(0x1a1a20, { roughness: 0.8 }), car, V(x, 0.32, z)); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.21, 14).rotateX(Math.PI / 2), col(0xc8c8d0, { metalness: 0.8, roughness: 0.3 }), car, V(x, 0.32, z)); } }
// the marshrutka: hubcaps, arches, windscreen, lights, mirror, door seams, roof light
{ const hub = col(0xd8d8e0, { metalness: 0.8, roughness: 0.3 }), arch = col(0x2a2a30, { roughness: 0.8 });
  for (const x of [-1.2, 1.2]) for (const z of [-0.84, 0.84]) { mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16).rotateX(Math.PI / 2), hub, bus, V(x, 0.3, z));  }
  mesh(new THREE.PlaneGeometry(1.4, 0.75), col(0x2a3440, { roughness: 0.05, metalness: 0.6 }), bus, V(1.805, 1.3, 0), { cast: false }).rotation.y = Math.PI / 2;
  for (const z of [-0.55, 0.55]) mesh(new THREE.SphereGeometry(0.09, 12, 8).scale(0.4, 1, 1), new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xfff0c0, emissiveIntensity: 1.5 }), bus, V(1.8, 0.55, z), { cast: false });
  mesh(rbox(0.12, 0.2, 1.6, 0.04), col(0x3a3a42, { roughness: 0.5 }), bus, V(1.82, 0.3, 0)); mesh(rbox(0.12, 0.2, 1.6, 0.04), col(0x3a3a42, { roughness: 0.5 }), bus, V(-1.82, 0.3, 0));
  mesh(rbox(0.06, 0.18, 0.1, 0.02), col(0x2a2a30), bus, V(1.7, 1.45, 0.92)); mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.2).rotateX(Math.PI / 2), col(0x2a2a30), bus, V(1.7, 1.45, 0.83));
  for (const x of [0.55, 1.05]) mesh(box(0.03, 1.3, 0.01), col(0x8a7020), bus, V(x, 1.0, 0.805), { cast: false });
  mesh(rbox(1.2, 0.18, 0.5, 0.05), col(0xf8f4e8, { roughness: 0.4 }), bus, V(0.4, 1.86, 0)); mesh(new THREE.PlaneGeometry(1.0, 0.14), new THREE.MeshStandardMaterial({ map: label('№ 5  ВОКЗАЛ', { w: 512, h: 72, bg: '#2a3440', fg: '#ffd040', size: 0.6 }), emissive: 0xffffff, emissiveMap: label('№ 5  ВОКЗАЛ', { w: 512, h: 72, bg: '#2a3440', fg: '#ffd040', size: 0.6 }), emissiveIntensity: 0.3 }), bus, V(0.4, 1.86, 0.255), { cast: false }); }

// ======================= NIGHT BOULEVARD instead of the grid studio =======================
const brickTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3a2a32'; g.fillRect(0, 0, w, h); const r = rng(201);
  for (let y = 0; y < h; y += 32) for (let x = -(y / 32 % 2) * 32; x < w; x += 64) { const l = 26 + r() * 14; g.fillStyle = `hsl(${8 + r() * 14},${30 + r() * 15}%,${l}%)`; g.fillRect(x + 3, y + 3, 58, 26); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x + 3, y + 3, 58, 4); }
  fbm(g, w, h, 202, ['#2a1a22', '#6a4a4a'], 1500, 1, 4); });
const cobbleTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2e2838'; g.fillRect(0, 0, w, h); const r = rng(203);
  for (let y = 0; y < h; y += 28) for (let x = -(y / 28 % 2) * 20; x < w; x += 40) { const l = 28 + r() * 12; g.fillStyle = `hsl(${250 + r() * 20},${12 + r() * 8}%,${l}%)`; rr(g, x + 3, y + 3, 34, 22, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.06)'; rr(g, x + 6, y + 5, 24, 6, 3); g.fill(); } });
studio.children[0].material = texMat(tile(cobbleTex, 24, 24), { bumpScale: 2.0, rough: 0.35, extra: { metalness: 0.15 } });
titleWall.material = texMat(tile(brickTex, 4, 3.6), { bumpScale: 2.0, rough: 0.8 });
lampRoad.children[0].material = texMat(tile(cobbleTex, 1.5, 22), { bumpScale: 2.0, rough: 0.22, extra: { metalness: 0.2 } });
{ // title wall dressing: drain pipe, posters, wall lamps, a door, AC unit
  const zf = -4.17; mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 10), col(0x5a5a62, { metalness: 0.6, roughness: 0.4 }), studio, V(-3.0, 3.5, zf + 0.1));
  for (const [x, y, t, bg] of [[-4.6, 1.5, 'ЗАРАЗ!', '#ffe14a'], [-4.6, 2.4, '−50 %', '#e83a3a'], [2.8, 1.4, 'ТІЛЬКИ\nСЬОГОДНІ', '#8ad8ff'], [3.6, 2.2, 'ХОЧУ', '#ff9ab8']]) {
    const m = mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(256, 330, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1414'; g.textAlign = 'center'; g.font = '900 60px Inter'; t.split('\n').forEach((l, i, a) => g.fillText(l, w / 2, h / 2 + 20 + (i - (a.length - 1) / 2) * 66)); fbm(g, w, h, 204, ['#ffffff', '#000000'], 300, 1, 4); }), roughness: 0.9 }), studio, V(x, y, zf + 0.02), { cast: false }); m.rotation.z = (DR() - 0.5) * 0.15; }
  for (const x of [-2.4, 2.4]) { mesh(rbox(0.25, 0.15, 0.2, 0.03), col(0x2a2a30, { metalness: 0.5 }), studio, V(x, 2.6, zf + 0.1)); mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc060, emissiveIntensity: 3 }), studio, V(x, 2.5, zf + 0.2), { cast: false }); }
  mesh(rbox(1.2, 2.2, 0.1, 0.02), col(0x3a4a5a, { metalness: 0.5, roughness: 0.5 }), studio, V(4.8, 1.1, zf + 0.05)); mesh(rbox(0.9, 0.6, 0.45, 0.04), col(0xd8d8d0, { roughness: 0.5 }), studio, V(-3.8, 4.0, zf + 0.25)); }
// boulevard facades with warm windows along the lamp road, benches and trees between lamps
const nightFacade = (seed) => canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#4a3e5e'; g.fillRect(0, 0, w, h); fbm(g, w, h, seed, ['#3a3050', '#5a4c6e'], 1500, 1, 4); const r = rng(seed + 1);
  for (let y = 60; y < h - 120; y += 120) for (let x = 40; x < w - 60; x += 110) { const lit = r() < 0.45; g.fillStyle = '#14101c'; g.fillRect(x - 6, y - 6, 72, 92); g.fillStyle = lit ? (r() < 0.7 ? '#ffc870' : '#8ad8ff') : '#2e2a40'; g.fillRect(x, y, 60, 80); if (lit) { g.fillStyle = 'rgba(120,60,20,0.35)'; g.fillRect(x, y, 26, 80); } g.fillStyle = '#14101c'; g.fillRect(x + 28, y, 4, 80); }
  g.fillStyle = '#ffc870'; g.fillRect(30, h - 100, w - 60, 70); g.fillStyle = '#14101c'; for (let x = 30; x < w - 40; x += 80) g.fillRect(x, h - 100, 6, 70); });
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 2 - i * 5.2, hgt = 7 + DR() * 4; const t = nightFacade(300 + i * 7 + (s > 0 ? 50 : 0));
  const m = mesh(new THREE.PlaneGeometry(5, hgt), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.85 }), lampRoad, V(s * 3.6, hgt / 2, z), { cast: false }); m.rotation.y = -s * Math.PI / 2;
  mesh(box(0.3, 0.25, 5.1), col(0x1a1622), lampRoad, V(s * 3.55, hgt, z), { cast: false }); }
for (const s of [-1, 1]) { mesh(box(1.4, 0.12, 40), texMat(tile(cobbleTex, 1, 30), { bumpScale: 1.0, rough: 0.5 }), lampRoad, V(s * 2.0, 0.06, -15), { cast: false }); mesh(box(0.12, 0.16, 40), col(0x4a4458, { roughness: 0.6 }), lampRoad, V(s * 1.33, 0.08, -15), { cast: false }); }
for (const [x, z] of [[-2.2, -2.3], [2.2, -7.2], [-2.2, -13], [2.2, -18]]) { const bn = new THREE.Group(); lampRoad.add(bn); bn.position.set(x, 0.12, z); bn.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; for (let i = 0; i < 3; i++) mesh(rbox(1.4, 0.04, 0.1, 0.01), col(0x6a4a3a, { roughness: 0.6 }), bn, V(0, 0.45, -0.12 + i * 0.12)); mesh(rbox(1.4, 0.25, 0.04, 0.01), col(0x6a4a3a, { roughness: 0.6 }), bn, V(0, 0.7, -0.2)); for (const bx of [-0.6, 0.6]) mesh(box(0.05, 0.45, 0.35), col(0x1a1622, { metalness: 0.5 }), bn, V(bx, 0.225, -0.05)); }
for (const [x, z] of [[2.4, 1.5], [-2.4, -6.5], [2.4, -12], [-2.4, -21]]) { const t = tree(lampRoad, V(x, 0.12, z), 1.0); t.traverse(o => { if (o.material && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.55); } }); }
// title stage: a brass ring around the pedestal + cables + a couple of crates for scale
mesh(new THREE.TorusGeometry(0.73, 0.03, 8, 48).rotateX(Math.PI / 2), brass, studio, V(0, 0.45, 0));
for (const [x, z, s] of [[-2.2, -1.2, 0.6], [-1.6, -1.6, 0.45], [2.4, -1.4, 0.55]]) mesh(rbox(s, s, s, 0.03), woodM, studio, V(x, s / 2, z)).rotation.y = DR();

const cityDayT = cityNear.material.map, cityNightT = cityTex(301, ['#3a3a5a', '#4a3a5a', '#2e3450', '#40405a'], 0.55);
function dressMood(m) { const night = m === 'evening'; cityNear.material.color.set(night ? 0x5a5a8a : m === 'dawn' ? 0xf0d0c0 : 0xe8e4e0); cityFar.material.color.set(night ? 0x3a3a6a : m === 'dawn' ? 0xe0c0c8 : 0xd8dce8);
  cityNear.material.map = night ? cityNightT : cityDayT; fairy[0].emissiveIntensity = night ? 4.5 : 2.6; }
// ---------- cast ----------
const dima = new Card(DIMA_PJ, scene); dima.scale0 = 0.8;
const fut = new Card(DIMA_FUT, scene); fut.scale0 = 0.8;
const BED_AT = V(BEDX, 0.69, 0.25); // Dima lying: feet end; head lands on the pillow

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xfff4fa, 0xc8b8e0, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2e0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); scene.add(sun, sun.target);
const winL = new THREE.SpotLight(0xffc8a0, 0, 9, 0.7, 0.8, 1.2); winL.castShadow = true; winL.shadow.mapSize.set(1024, 1024); scene.add(winL, winL.target);
const faceL = new THREE.PointLight(0xffd8c0, 0, 3, 1.5); scene.add(faceL);
const stKey = new THREE.SpotLight(0xf0e0ff, 0, 16, 0.7, 0.6, 1.2); stKey.castShadow = true; stKey.shadow.mapSize.set(2048, 2048); scene.add(stKey, stKey.target);
const allLights = [hemi, sun, winL, faceL, stKey, bedLampL, ...LAMPS.map(l => l.L)];
function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); renderer.toneMappingExposure = 1.0; scene.environmentIntensity = 0.3; scene.fog = null; scene.background = null;
  grade.uniforms.warm.value = 0.4; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0; shadeM.emissiveIntensity = 0;
  room.visible = ['dawn', 'late', 'evening', 'morning'].includes(m); street.visible = m === 'street'; studio.visible = m === 'studio' || m === 'fog';
  winL.position.set(-0.9, 2.2, RB - 1.2); winL.target.position.set(0.6, 0.4, -0.3);
  if (m === 'dawn') { skyMat.map = dawnSky; hemi.color.set(0xffe8e0); hemi.groundColor.set(0x8a6a68); hemi.intensity = 0.9; sun.color.set(0xffd8c0); sun.intensity = 1.3; sun.position.set(-3, 5, 4); sun.target.position.set(0.5, 0.5, -0.8); winL.color.set(0xffb890); winL.intensity = 14; grade.uniforms.warm.value = 0.8; renderer.toneMappingExposure = 1.08; }
  if (m === 'late') { skyMat.map = daySky; hemi.color.set(0xf4f8ff); hemi.groundColor.set(0x7a7a80); hemi.intensity = 1.0; sun.color.set(0xfff4e8); sun.intensity = 1.9; sun.position.set(-3, 5, 4); sun.target.position.set(0.5, 0.5, -0.8); winL.color.set(0xfff4e0); winL.intensity = 10; grade.uniforms.warm.value = 0.3; grade.uniforms.cold.value = 0.3; }
  if (m === 'morning') { skyMat.map = daySky; hemi.color.set(0xfff4e8); hemi.groundColor.set(0x8a7060); hemi.intensity = 1.0; sun.color.set(0xffecd0); sun.intensity = 1.7; sun.position.set(-3, 5, 4); sun.target.position.set(0, 0.5, -0.8); winL.color.set(0xffe0b0); winL.intensity = 12; grade.uniforms.warm.value = 0.7; }
  if (m === 'evening') { skyMat.map = eveSky; hemi.color.set(0x6a70b0); hemi.groundColor.set(0x2a2030); hemi.intensity = 0.55; bedLampL.intensity = 3.2; shadeM.emissiveIntensity = 1.6; sun.color.set(0x8a90d0); sun.intensity = 0.35; sun.position.set(-3, 5, 4); sun.target.position.set(0, 0.5, -0.8); grade.uniforms.warm.value = 0.6; grade.uniforms.cold.value = 0.25; renderer.toneMappingExposure = 1.05; }
  if (m === 'street') { hemi.color.set(0xdce8ff); hemi.groundColor.set(0x6a6a70); hemi.intensity = 1.0; sun.color.set(0xfff0e0); sun.intensity = 2.2; sun.position.set(XS - 4, 8, 6); sun.target.position.set(XS, 0, 0); grade.uniforms.cold.value = 0.45; grade.uniforms.warm.value = 0.2; }
  if (m === 'studio') { hemi.color.set(0x7a5aa8); hemi.groundColor.set(0x30283e); hemi.intensity = 1.8; stKey.intensity = 60; stKey.position.copy(S2(1.5, 5.5, 4.5)); stKey.target.position.copy(S2(0, 0.8, 0)); scene.environmentIntensity = 0.2; grade.uniforms.warm.value = 0.5; renderer.toneMappingExposure = 1.15; }
  dressMood(m);
  if (m === 'fog') { scene.fog = studioFog; scene.background = studioFog.color; hemi.color.set(0x8a7ac0); hemi.groundColor.set(0x3a3050); hemi.intensity = 1.7; sun.color.set(0x9aa0e0); sun.intensity = 0.7; sun.position.copy(S2(-4, 9, 5)); sun.target.position.copy(S2(0, 0, -6)); scene.environmentIntensity = 0.3; renderer.toneMappingExposure = 1.2; grade.uniforms.warm.value = 0.5;
    LAMPS.forEach(l => { l.L.intensity = 9; l.bulbM.emissiveIntensity = 4; }); }
}
const MOOD = id => id[0] === 'S' ? 'street' : id === 'D_title' ? 'studio' : id[0] === 'D' ? 'fog' : ['B_840', 'B_fly', 'B_sock'].includes(id) ? 'late' : ['T_q', 'T_carry'].includes(id) ? 'evening' : id[0] === 'T' || id[0] === 'F' ? 'morning' : 'dawn';

// ---------- camera (eye level or above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2)); setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0013 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const S2 = (x, y, z) => V(XD + x, y, z), L2 = (x, y, z) => V(XD + XL + x, y, z), T2 = (x, y, z) => V(XS + x, y, z);
const bounce = (n, f, d = 12) => { if (n < f) return 1; const u = (n - f) / d; return u >= 1 ? 0 : Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - u) * 0.35; };
const flick = (n, f, len = 8) => n < f ? 0 : n >= f + len ? 1 : ((n - f) % 3 === 0 ? 0 : 1);
const pressK = (n, f) => n < f ? 0 : n < f + 3 ? 1 : n < f + 9 ? 1 - (n - f - 3) / 6 : 0;
const ALARM_FACE = ALARM0.clone().add(V(0, 0.23, 0)), BTN_FACE = ALARM0.clone().add(V(0, BTN_UP + 0.09, 0));
function lieDima(o = {}) { dima.at(BED_AT.x, BED_AT.y, BED_AT.z).set({ legs: 'none', ...o }); dima.lie = 1; dima.yaw = 0; dima.contact.visible = false; }
function ringAlarm(n, f0, f1, o = {}) { const on = n >= f0 && n < f1; alarm.set({ expr: on ? 'yell' : (o.after || 'sleepy'), ring: on ? (n % 2) + 1 : 0, talk: on ? talk(n) : 0, time: o.time || '07:00', timeCol: o.timeCol });
  if (on) alarm.group.position.x += Math.sin(n * 2.6) * 0.008; }
const btnOn = () => { button.group.position.copy(alarm.group.position).add(V(0, BTN_UP, 0.012)); };

// ---------- shots ----------
let marks = []; // world points for ✓ overlays
let glow = null; // world point for a blinding flare
function setupShot(id, n, t) {
  applyMood(MOOD(id)); cards.forEach(c => c.reset()); items.forEach(i => i.reset());
  rollAmp = 0.03; marks = []; glow = null; bloom.strength = id[0] === 'D' ? 0.3 : 0.28; bloom.threshold = 2.2;
  setDoor(0.9); sneaker.visible = false; deal.visible = false; alarm.group.position.copy(ALARM0); alarm.set({ expr: 'sleepy', time: '07:00' }); button.set({ expr: 'smug', press: 0 }); btnOn();
  titleNeon.draw(true); bigBtn.set({ expr: 'smug' });
  LAMPS[0].write('ЗАРАЗ'); LAMPS[1].write('ЗАВТРА'); LAMPS[2].write('ЗА МІСЯЦЬ'); LAMPS[3].write('ЗА РІК'); LAMPS[4].write('КОЛИСЬ');
  bus.position.set(2.2, 0, BUS_Z);
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'B_open': lieDima({ expr: 'sleep' }); alarm.set({ expr: 'sleepy', time: '07:00' });
      cam(V(-0.9, 2.05, 2.7), V(-0.65, 1.95, 2.3), V(0.9, 0.75, -1.0), V(0.95, 0.72, -1.0), t, 58); break;
    case 'B_ring': lieDima({ expr: 'sleep' }); ringAlarm(n, CUE.RING0, 999); button.set({ expr: 'sleepy' }); btnOn();
      cam(V(1.1, 1.08, 0.05), V(1.24, 1.0, -0.12), ALARM_FACE.clone().add(V(0, 0.06, 0)), ALARM_FACE.clone().add(V(0, 0.05, 0)), t, 50, 0.04); break;
    case 'B_tilt': lieDima({ expr: 'sleep' }); ringAlarm(n, 0, 999); button.set({ expr: n < 128 ? 'sleepy' : 'smug' }); btnOn();
      cam(V(1.28, 0.98, -0.18), V(1.36, 1.14, -0.36), ALARM_FACE, BTN_FACE, t, 50, 0.02); setFocus(0.75, 0.8); break;
    case 'B_btn': ringAlarm(n, 0, 999); button.set({ expr: 'smug' }); btnOn(); button.group.position.y += Math.abs(Math.sin(n * 0.3)) * 0.008;
      cam(V(1.4, 1.1, -0.55), V(1.46, 1.06, -0.66), BTN_FACE.clone().add(V(0, -0.02, 0)), BTN_FACE.clone().add(V(0, -0.025, 0)), t, 50, 0.015); setFocus(0.42, 0.6); break;
    case 'B_press': { const hit = n >= CUE.PRESS1 - 3; lieDima({ expr: hit ? 'grumpy' : 'sleep', arms: hit && n < CUE.PRESS1 + 10 ? 'slap' : 'down' }); ringAlarm(n, 0, CUE.PRESS1, { after: 'angry' });
      button.set({ expr: n < CUE.PRESS1 ? 'smug' : 'press', press: pressK(n, CUE.PRESS1) }); btnOn(); duvet.position.y = 0.6 + (n >= CUE.PRESS1 && n < CUE.PRESS1 + 3 ? 0.02 : 0);
      cam(V(0.75, 1.95, 0.75), V(0.9, 1.88, 0.5), V(1.2, 0.68, -0.85), V(1.25, 0.66, -0.9), t, 56); break; }
    case 'B_whisper': lieDima({ expr: n < 272 ? 'sleep' : 'smile' }); alarm.set({ expr: 'angry', time: '07:00' });
      button.set({ expr: n < CUE.WHISPER - 4 ? 'smug' : 'whisper', talk: n >= CUE.WHISPER && n < 288 ? talk(n) : 0 }); btnOn(); button.tilt = n >= CUE.WHISPER - 4 ? 0.18 : 0;
      cam(V(1.21, 2.25, 0.25), V(1.21, 2.15, 0.12), V(1.21, 0.84, -1.0), V(1.21, 0.84, -1.0), t, 58); setFocus(1.8, 0.8); break;
    case 'B_growl': lieDima({ expr: 'smile' }); alarm.set({ expr: 'angry', talk: n >= CUE.GROWL ? talk(n) : 0, time: '07:00' }); alarm.group.position.x = ALARM0.x + (n >= CUE.GROWL ? Math.sin(n * 3.1) * 0.006 : 0);
      button.set({ expr: 'smug' }); btnOn();
      cam(V(1.22, 1.06, -0.12), V(1.3, 1.02, -0.28), ALARM_FACE.clone().add(V(0, 0.05, 0)), ALARM_FACE.clone().add(V(0, 0.05, 0)), t, 50, 0.02); break;
    case 'B_705': case 'B_710': { const P = id === 'B_705' ? CUE.PRESS2 : CUE.PRESS3, R = id === 'B_705' ? CUE.RING2 : CUE.RING3, tm = id === 'B_705' ? '07:05' : '07:10';
      const hit = n >= P - 3; lieDima({ expr: hit ? 'grumpy' : 'sleep', arms: hit && n < P + 10 ? 'slap' : 'down' }); ringAlarm(n, R, P, { time: tm, after: 'angry' });
      button.set({ expr: n < P ? 'smug' : 'press', press: pressK(n, P) }); btnOn(); duvet.position.y = 0.6 + (n >= P && n < P + 3 ? 0.02 : 0);
      if (id === 'B_705') cam(V(0.15, 1.95, 1.35), V(0.3, 1.9, 1.05), V(1.1, 0.68, -0.95), V(1.15, 0.66, -0.95), t, 56);
      else cam(V(1.15, 2.35, -0.15), V(1.12, 2.25, -0.28), V(1.1, 0.6, -0.95), V(1.1, 0.6, -0.97), t, 58, 0.02); break; }
    // ---------------- the deal ----------------
    case 'B_deal1': { lieDima({ expr: 'smile' }); alarm.set({ expr: 'angry', time: '07:10' }); button.set({ expr: 'smug', talk: n >= 433 && n < 466 ? talk(n) : 0 }); btnOn();
      const u = clamp01((n - CUE.SCROLL) / 10), sp = 1 - Math.pow(1 - u, 3); deal.visible = n >= CUE.SCROLL; deal.scale.setScalar(Math.max(0.01, sp));
      deal.position.copy(BTN_FACE.clone().lerp(V(1.3, 1.22, -0.85), sp)); deal.rotation.set(0, -0.35 + Math.sin(n * 0.1) * 0.05, Math.sin(n * 0.13) * 0.04); drawDeal(clamp01((n - 450) / 18));
      cam(V(0.75, 1.38, 0.15), V(0.85, 1.34, 0.0), V(1.3, 1.12, -0.9), V(1.32, 1.15, -0.88), t, 56); setFocus(1.0, 0.8); break; }
    case 'B_deal2': { lieDima({ expr: 'smile' }); alarm.set({ expr: 'angry', time: '07:10' }); btnOn(); drawDeal(1); deal.visible = true;
      const u = smooth((n - CUE.FLYOUT + 14) / 34); const p0 = V(1.3, 1.22, -0.85), p1 = V(-0.95, 1.65, -2.6); deal.position.copy(p0.clone().lerp(p1, u)); deal.position.y += Math.sin(u * Math.PI) * 0.25;
      deal.rotation.set(0, -0.35 + u * 0.8, Math.sin(n * 0.2) * 0.15); deal.scale.setScalar(1 - 0.3 * u);
      cam(V(0.9, 1.5, 0.6), V(0.3, 1.6, 0.4), V(1.2, 1.25, -0.9), V(-0.9, 1.6, -2.1), t, 58); break; }
    // ---------------- tomorrow's Dima ----------------
    case 'S_run': { const x = lerp(-3.4, -0.6, t); fut.at(XS + x, 0.12 + Math.abs(Math.sin(n * 0.55)) * 0.06, 2.5).set({ legs: Math.floor(n / 4) % 2 ? 'walk' : 'jump', expr: 'grumpy', arms: 'run' });  fut.flip = true;
      cam(T2(x - 1.4, 1.55, 6.6), T2(x - 0.7, 1.5, 6.2), T2(x + 0.9, 1.15, 0.5), T2(x + 1.3, 1.15, 0.5), t, 56); break; }
    case 'S_bus': { const u = Math.max(0, n - CUE.BUS); bus.position.x = 2.2 + u * u * 0.004 + u * 0.02; const x = lerp(-0.6, 0.4, smooth(t * 2));
      fut.at(XS + x, 0.12, 2.5).set({ legs: t < 0.45 ? (Math.floor(n / 4) % 2 ? 'walk' : 'jump') : 'stand', expr: u > 6 ? 'yell' : 'grumpy', arms: u > 6 ? 'up' : 'run' });  fut.flip = true;
      cam(T2(0.2, 1.75, 7.2), T2(0.5, 1.7, 6.8), T2(1.2, 1.0, 0.3), T2(1.6, 1.05, 0.3), t, 58); break; }
    case 'S_angry': { const x = 0.4; bus.position.x = 7; fut.at(XS + x, 0.12, 2.5).set({ expr: 'grumpy', arms: 'run' }); fut.mesh.position.x = Math.sin(n * 2.5) * 0.008;
      cam(T2(x + 0.35, 1.48, 4.1), T2(x + 0.28, 1.44, 3.85), T2(x, 1.33, 2.5), T2(x, 1.33, 2.5), t, 50); break; }
    // ---------------- 08:40 ----------------
    case 'B_840': lieDima({ expr: n < 645 ? 'sleep' : 'shock' }); ringAlarm(n, CUE.RING840, 999, { time: '08:40', timeCol: '#ff2a2a' }); button.set({ expr: 'sleepy' }); btnOn();
      cam(V(1.05, 1.1, 0.15), V(1.3, 0.98, -0.32), ALARM_FACE.clone().add(V(0, 0.05, 0)), ALARM_FACE.clone().add(V(0, 0.03, 0)), t, 50, 0.05); break;
    case 'B_fly': { ringAlarm(n, 0, 999, { time: '08:41', timeCol: '#ff2a2a' }); btnOn();
      if (n < CUE.LEAP) lieDima({ expr: 'shock' });
      else { const u = clamp01((n - CUE.LEAP) / 30); const x = lerp(0.0, -2.0, smooth(u)), z = lerp(-0.4, 1.15, smooth(u)); const air = n < CUE.LEAP + 8;
        dima.at(x, air ? 0.25 * Math.sin((n - CUE.LEAP) / 8 * Math.PI) : Math.abs(Math.sin(n * 0.6)) * 0.04, z).set({ legs: air ? 'jump' : Math.floor(n / 3) % 2 ? 'walk' : 'jump', expr: 'terror', arms: 'up', sneakers: '#e83a3a', oneSneaker: true }); }
      cam(V(1.5, 1.75, 2.9), V(0.6, 1.7, 2.7), V(0.4, 0.95, -0.5), V(-1.4, 1.0, 0.6), t, 62); break; }
    case 'B_sock': { ringAlarm(n, 0, 999, { time: '08:41', timeCol: '#ff2a2a' }); btnOn(); sneaker.visible = true; sneaker.rotation.y = 0.5;
      setDoor(n < CUE.SLAM ? 0.9 - 0.1 * (n - 701) / 7 : Math.max(0, 0.15 * Math.cos((n - CUE.SLAM) * 0.9) * Math.exp(-(n - CUE.SLAM) / 4)));
      sneaker.position.set(-1.0, 0, 1.55); cam(V(0.35, 1.35, 2.5), V(0.2, 1.28, 2.3), V(-1.6, 0.5, 1.1), V(-1.7, 0.55, 1.15), t, 56, 0.04); setFocus(1.4, 0.8); break; }
    // ---------------- the pivot ----------------
    case 'X_q': alarm.set({ expr: 'neutral', time: '08:41' }); button.set({ expr: 'smug' }); btnOn(); sneaker.visible = true; sneaker.position.set(-1.0, 0, 1.55); sneaker.rotation.y = 0.5; setDoor(0);
      cam(V(0.75, 1.35, 0.45), V(1.28, 1.1, -0.48), V(1.4, 0.85, -1.0), BTN_FACE, t, 56, 0.02); break;
    // ---------------- the explanation ----------------
    case 'D_title': titleNeon.draw(flick(n, CUE.TITLE) > 0); bigBtn.set({ expr: 'smug' });
      cam(S2(0.3, 3.3, 2.4), S2(0.0, 2.0, 5.0), S2(0, 3.5, -4.15), S2(0, 1.0, 0), t, 62, 0.02); break;
    case 'D_fog1': cam(L2(-0.3, 1.6, 3.6), L2(-0.2, 1.62, 2.6), L2(-0.3, 2.0, -14), L2(-0.2, 1.95, -14), t, 60); break;
    case 'D_fog2': { const f = n >= CUE.FLARE1 ? 1 + 2.5 * smooth((n - CUE.FLARE1) / 8) : 1; LAMPS[0].bulbM.emissiveIntensity = 4 * f; LAMPS[0].L.intensity = 9 * f; glow = n >= CUE.FLARE1 ? [LAMPS[0].bulbW(), 0.5 * smooth((n - CUE.FLARE1) / 8)] : null;
      cam(L2(1.4, 1.75, 1.8), L2(1.2, 1.7, 1.4), L2(-0.55, 2.9, 0), L2(0.0, 2.0, -15), t, 58); break; }
    case 'D_pair1': case 'D_pick1': LAMPS[0].write('100 ₴', 'СЬОГОДНІ', '#ffe14a'); LAMPS[1].write('110 ₴', 'ЧЕРЕЗ ТИЖДЕНЬ', '#ffe14a'); LAMPS[2].write(''); LAMPS[3].write(''); LAMPS[4].write('');
      if (id === 'D_pair1') cam(L2(-0.4, 1.75, 4.3), L2(-0.45, 1.7, 3.7), L2(-0.3, 2.0, -3), L2(-0.3, 2.0, -3), t, 58);
      else { if (n >= CUE.CHECK1) marks = [[LAMPS[0].signW(), CUE.CHECK1]]; cam(L2(-0.2, 1.95, 2.6), L2(-0.35, 1.98, 2.25), L2(-0.75, 2.0, 0), L2(-0.8, 2.0, 0), t, 56); } break;
    case 'D_pair2': case 'D_pick2': LAMPS[0].write(''); LAMPS[1].write(''); LAMPS[2].write(''); LAMPS[3].write('100 ₴', 'ЧЕРЕЗ РІК', '#ffe14a'); LAMPS[4].write('110 ₴', 'РІК І ТИЖДЕНЬ', '#ffe14a');
      if (id === 'D_pair2') cam(L2(0.1, 1.9, -8.6), L2(0.0, 1.9, -10.0), L2(0, 2.0, -18), L2(0.0, 2.0, -18), t, 56);
      else { if (n >= CUE.CHECK2) marks = [[LAMPS[4].signW(), CUE.CHECK2]]; cam(L2(0.2, 1.95, -10.6), L2(0.0, 1.95, -11.4), L2(-0.3, 2.0, -18.5), L2(-0.4, 2.0, -18.8), t, 54); } break;
    case 'D_same': LAMPS[0].write('100 ₴', 'СЬОГОДНІ', '#ffe14a'); LAMPS[1].write('110 ₴', 'ЧЕРЕЗ ТИЖДЕНЬ', '#ffe14a'); LAMPS[2].write(''); LAMPS[3].write('100 ₴', 'ЧЕРЕЗ РІК', '#ffe14a'); LAMPS[4].write('110 ₴', 'РІК І ТИЖДЕНЬ', '#ffe14a');
      cam(L2(3.2, 3.5, 3.2), L2(3.0, 3.4, 2.6), L2(0, 1.6, -9), L2(0, 1.6, -9.5), t, 60, 0.02); break;
    case 'D_flare': { LAMPS[0].write('ЗАРАЗ', '', '#ffffff'); const f = n >= CUE.FLARE2 ? 1 + 3 * smooth((n - CUE.FLARE2) / 6) : 1.2; LAMPS[0].bulbM.emissiveIntensity = 4 * f; LAMPS[0].L.intensity = 9 * f;
      glow = [LAMPS[0].bulbW(), n >= CUE.FLARE2 ? 0.75 * smooth((n - CUE.FLARE2) / 6) : 0.1];
      cam(L2(0.55, 1.65, 2.6), L2(0.4, 1.75, 2.1), L2(-0.6, 2.7, 0), L2(-0.6, 2.85, 0), t, 56, n >= CUE.FLARE2 ? 0.05 : 0.02); break; }
    case 'D_sleep': LAMPS[0].write('5 ХВ СНУ', '', '#ffe14a'); dima.at(XD + XL - 0.35, 0, 0.55).set({ expr: 'happy', arms: 'stretch' });
      cam(L2(0.35, 1.55, 2.7), L2(0.2, 1.5, 2.3), L2(-0.4, 1.55, 0.3), L2(-0.45, 1.6, 0.3), t, 58); break;
    case 'D_late1': LAMPS[3].write('ЗАПІЗНЕННЯ', '', '#ff6a6a'); LAMPS[4].write(''); fut.at(XD + XL + 0.55, 0, -15.6).set({ expr: 'grumpy', arms: 'down', paper: false });
      cam(L2(0.0, 1.65, -5.4), L2(0.05, 1.62, -8.0), L2(0.6, 1.6, -16), L2(0.6, 1.55, -16), t, 54); break;
    case 'D_late2': LAMPS[0].write('5 ХВ СНУ', '', '#ffe14a'); LAMPS[3].write('ЗАПІЗНЕННЯ', '', '#ff6a6a'); LAMPS[4].write(''); fut.at(XD + XL + 0.55, 0, -15.6).set({ expr: 'grumpy', arms: 'down', paper: false });
      dima.at(XD + XL - 0.8, 0, 0.6).set({ expr: 'smug', arms: 'shrug' });
      cam(L2(-1.2, 1.55, 2.7), L2(-1.05, 1.55, 2.4), L2(-0.2, 1.3, -6), L2(0.0, 1.3, -6), t, 56); setFocus(2.3, 0.7); break;
    // ---------------- what helps ----------------
    case 'T_q': { const x = -0.2, z = 0.05; dima.at(x, 0, z).set({ arms: 'hold', expr: n < 1485 ? 'neutral' : 'smug' }); alarm.group.position.set(x + 0.02, 0.66, z + 0.1); alarm.set({ expr: 'worried', time: '22:30' }); btnOn();
      cam(V(-0.65, 1.52, 1.7), V(-0.55, 1.48, 1.45), V(-0.15, 1.12, 0), V(-0.15, 1.12, 0), t, 54); break; }
    case 'T_carry': { const u = smooth((n - 1500) / 44); const x = lerp(-0.2, -1.55, u), z = lerp(0.05, -0.32, u); const walking = n > 1500 && n < 1544;
      dima.at(x, walking ? Math.abs(Math.sin(n * 0.55)) * 0.02 : 0, z).set({ arms: n < CUE.PUT ? 'hold' : 'down', expr: n < CUE.PUT ? 'determined' : 'smile', legs: walking && Math.floor(n / 5) % 2 ? 'walk' : 'stand' });
      if (n < CUE.PUT) alarm.group.position.set(x - 0.02, 0.66, z + 0.1); else alarm.group.position.copy(ALARM_D); alarm.set({ expr: n < CUE.PUT ? 'worried' : 'hope', time: '22:31' }); btnOn();
      cam(V(0.9, 1.8, 2.8), V(0.45, 1.72, 2.45), V(-0.5, 0.95, -0.2), V(-1.45, 1.0, -0.3), t, 58); break; }
    case 'T_far': lieDima({ expr: n < 1584 ? 'sleep' : 'grumpy', arms: n >= 1584 ? 'slap' : 'down' }); dima.flip = true; alarm.group.position.copy(ALARM_D); ringAlarm(n, CUE.RING4, 999); btnOn();
      cam(V(1.5, 1.12, -1.6), V(1.42, 1.08, -1.5), V(-1.9, 0.95, -0.35), V(-1.95, 0.98, -0.35), t, 60); break;
    case 'T_stand': alarm.group.position.copy(ALARM_D); ringAlarm(n, 0, 999); btnOn();
      if (n < CUE.STAND) lieDima({ expr: 'grumpy' }); else { const u = clamp01((n - CUE.STAND) / 6); dima.at(lerp(0.4, 0.05, u), 0, -0.5).set({ expr: 'grumpy', legs: u < 1 ? 'jump' : 'stand', arms: 'down' }); }
      cam(V(0.95, 1.62, 2.4), V(0.75, 1.58, 2.15), V(-0.75, 1.0, -0.45), V(-0.85, 1.02, -0.45), t, 60); break;
    case 'T_awake': { alarm.group.position.copy(ALARM_D); ringAlarm(n, 0, CUE.AWAKE, { after: 'hope' }); btnOn(); const u = smooth((n - 1637) / 30); const walking = n < 1665;
      dima.at(lerp(-0.6, -1.6, u), walking ? Math.abs(Math.sin(n * 0.55)) * 0.02 : 0, lerp(-0.4, -0.15, u)).set({ legs: walking && Math.floor(n / 5) % 2 ? 'walk' : 'stand', arms: n >= CUE.AWAKE - 4 && n < CUE.AWAKE + 8 ? 'press' : 'down', expr: n < CUE.AWAKE ? 'grumpy' : 'shock' });
      cam(V(-0.2, 1.58, 1.65), V(-0.45, 1.52, 1.35), V(-1.4, 1.05, -0.2), V(-1.7, 1.08, -0.25), t, 56); break; }
    // ---------------- next morning ----------------
    case 'F_next': alarm.group.position.copy(ALARM_D); ringAlarm(n, CUE.RING5, 999); btnOn(); dima.at(-1.75, 0, -0.95).set({ arms: 'stretch', expr: 'smile' });
      cam(V(0.3, 1.6, 2.0), V(0.1, 1.55, 1.75), V(-1.9, 1.05, -0.6), V(-1.95, 1.08, -0.6), t, 56); break;
    case 'F_off': { alarm.group.position.copy(ALARM_D); ringAlarm(n, 0, CUE.OFF, { after: 'hope' }); const fall = clamp01((n - CUE.OFF) / 8);
      if (n < CUE.OFF) btnOn(); else { button.group.position.copy(ALARM_D).add(V(lerp(0, -0.12, fall), BTN_UP * (1 - fall) + 0.0, lerp(0.012, 0.42, fall))); button.tilt = -fall * 1.2; button.set({ expr: 'terror' }); }
      dima.at(-1.75, 0, -0.95).set({ arms: n >= CUE.OFF - 5 && n < CUE.OFF + 8 ? 'press' : 'down', expr: 'smile' });
      cam(V(-0.6, 1.45, 1.3), V(-0.75, 1.42, 1.1), V(-1.95, 1.08, -0.6), V(-2.0, 1.08, -0.6), t, 54); break; }
    case 'F_cry': alarm.group.position.copy(ALARM_D); alarm.set({ expr: n < CUE.CRY ? 'hope' : 'joy', time: '07:01' }); alarm.group.position.y = ALARM_D.y + (n >= CUE.CRY ? Math.abs(Math.sin(n * 0.5)) * 0.01 : 0);
      button.group.position.copy(ALARM_D).add(V(-0.12, 0.002, 0.42)); button.flat = true; button.set({ expr: 'blank' });
      cam(V(-1.42, 1.3, 0.58), V(-1.55, 1.26, 0.42), ALARM_D.clone().add(V(0, 0.24, 0)), ALARM_D.clone().add(V(0, 0.24, 0)), t, 50); break;
    case 'F_btn': { alarm.group.position.copy(ALARM_D); alarm.set({ expr: 'joy', time: '07:01' }); const bp = ALARM_D.clone().add(V(-0.12, 0.002, 0.42)); button.group.position.copy(bp); button.flat = true;
      button.set({ expr: n >= CUE.BTN - 2 && n < 1935 ? 'worried' : 'blank', talk: n >= CUE.BTN && n < 1932 ? talk(n) : 0 });
      const c = bp.clone().add(V(0, 0, -0.085)); cam(c.clone().add(V(0.02, 0.62, 0.1)), c.clone().add(V(0.0, 0.42, 0.06)), c, c, t, 50, 0.04); setFocus(0.5, 0.6); break; }
  }
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays ----------
function sticker(ctx, txt, x, y, s, bg = '#f2c230', fg = '#1a1414', rot = -0.05) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.font = `900 ${H * 0.04}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + H * 0.04, h = H * 0.07; ctx.fillStyle = bg; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = H * 0.006; rr(ctx, -w / 2, -h / 2, w, h, h * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = fg; ctx.fillText(txt, 0, H * 0.003); ctx.restore(); }
const popS = (n, f) => n < f ? 0 : n - f < 5 ? 1.3 - (n - f) * 0.06 : 1;
const proj = p => { camera.updateMatrixWorld(); const q = p.clone().project(camera); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
function check(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#3ab86a'; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = H * 0.006; ctx.beginPath(); ctx.arc(0, 0, H * 0.04, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = H * 0.011; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-H * 0.018, 0); ctx.lineTo(-H * 0.004, H * 0.015); ctx.lineTo(H * 0.021, -H * 0.016); ctx.stroke(); ctx.restore(); }
function overlays(ctx, id, n) {
  for (const [p, f] of marks) { const [x, y] = proj(p); check(ctx, x + W * 0.16, y - H * 0.05, popS(n, f) * 1.2); }
  if (glow) { const [x, y] = proj(glow[0]); const g = ctx.createRadialGradient(x, y, 0, x, y, H * 0.5); g.addColorStop(0, `rgba(255,250,230,${glow[1]})`); g.addColorStop(0.35, `rgba(255,230,180,${glow[1] * 0.5})`); g.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  const T = { B_open: ['07:00', 6], B_705: ['07:05', 336], B_710: ['07:10', 382], T_far: ['07:00', 1572], F_next: ['07:00', 1700] }[id];
  if (T) { const s = popS(n, T[1]); if (s) sticker(ctx, T[0], W * 0.5, H * 0.14, s * 1.2, '#ffffff'); }
  if (id === 'B_840') { const s = popS(n, 640); if (s) sticker(ctx, '08:40', W * 0.5, H * 0.15, s * 1.6, '#e8243a', '#ffffff', -0.08); }
  if (id === 'S_angry') { ctx.save(); ctx.strokeStyle = '#e8243a'; ctx.lineWidth = H * 0.008; ctx.lineCap = 'round'; const s = 1 + 0.15 * Math.sin(n * 0.9), x = W * 0.72, y = H * 0.2;
    for (const [a, b] of [[0, 1], [Math.PI / 2, 1], [Math.PI, 1], [-Math.PI / 2, 1]]) { ctx.beginPath(); const cx = x + Math.cos(a + 0.78) * 40 * s, cy = y + Math.sin(a + 0.78) * 40 * s; ctx.arc(cx, cy, 26 * s, a + 2.4, a + 4.0); ctx.stroke(); } ctx.restore(); }
  if (id === 'D_same') { const s = popS(n, 1258); if (s) sticker(ctx, 'ТИЖДЕНЬ = ТИЖДЕНЬ', W * 0.5, H * 0.15, s, '#ffffff', '#1a1414', 0.04); }
  if (id === 'D_late2') { const s = popS(n, 1440); if (s) sticker(ctx, 'НЕ МОЯ ПРОБЛЕМА', W * 0.5, H * 0.15, s, '#ffe14a', '#1a1414', -0.05); }
  if (id === 'T_awake') { const s = popS(n, CUE.AWAKE + 2); if (s) sticker(ctx, 'ПРОКИНУВСЯ ✓', W * 0.5, H * 0.15, s * 1.1, '#3ab86a', '#ffffff', -0.06); }
  if (id === 'X_q') { const a = clamp01((n - CUE.QPOP) / 8); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.2}px Inter`; ctx.lineWidth = H * 0.016; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', W * 0.72, H * 0.3); ctx.fillStyle = '#ffffff'; ctx.fillText('?', W * 0.72, H * 0.3); ctx.restore();
    const w = clamp01((n - 785) / 13); if (w > 0) { ctx.fillStyle = `rgba(255,240,250,${w})`; ctx.fillRect(0, 0, W, H); } }
}

// ---------- render & transitions ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
// ---------- living camera (STYLE §5.6): inside one take the camera travels between framings instead of cutting ----------
// a take = consecutive shots in the same place and mood; cuts only where the place or time jumps
const TAKE_CUTS = new Set(['S_run', 'B_840', 'X_q', 'D_title', 'D_fog1', 'T_q', 'T_far', 'F_next']);
const GLIDE = 20; // frames the camera spends travelling into the next framing (eased, then the shot's own drift continues)
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { // slow breathing drift so a hold is never frozen
  camera.position.x += 0.012 * Math.sin(n * 0.031) + 0.005 * Math.sin(n * 0.083 + 1.3);
  camera.position.y += 0.008 * Math.sin(n * 0.027 + 0.7) + 0.004 * Math.sin(n * 0.071);
}
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0));
  if (from) { const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const dist = from.p.distanceTo(to.p), lift = Math.min(0.5, dist * 0.22) * Math.sin(Math.PI * k2);
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y += lift;
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2)); }
  handheld(n);
  composer.render(); }
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const octx = out.getContext('2d');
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
  const s = shotAt(n), d = n - s.f0;
  renderShot(s, n); octx.drawImage(renderer.domElement, 0, 0);
  overlays(octx, s.id, n);
  if (s.lightIn && d < s.lightIn) { octx.fillStyle = `rgba(255,240,250,${1 - smooth(d / s.lightIn)})`; octx.fillRect(0, 0, W, H); }
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
