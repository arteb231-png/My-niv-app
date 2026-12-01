// «Серце на горщику» — the scene. STYLE.md rev. 7: living camera (§5.6), frame guards (§14.3), eye level or above (§5.1).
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
import { drawCharacter, drawHeart, TARAS, TARAS_PJ, MAMA } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, CUE, TAKE_STARTS } from './timeline.js';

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


// ======================= helpers (shared with «Ще 5 хвилин») =======================
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, w, h }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const itemCache = new Map();
function itemTex(fn, o) { const k = fn.name + JSON.stringify(o); if (!itemCache.has(k)) { const t = new THREE.CanvasTexture(fn(o)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; itemCache.set(k, t); } return itemCache.get(k); }
const items = [];
class Item {
  constructor(fn, w, h, parent, pos, base = {}) {
    this.fn = fn; this.base = base; const t = itemTex(fn, base);
    this.mat = new THREE.MeshStandardMaterial({ map: t, normalMap: cardNormal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.castShadow = true; this.mesh.userData.card = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 });
    this.group = new THREE.Group(); this.group.add(this.mesh); this.group.position.copy(pos); parent.add(this.group); this.pos0 = pos.clone(); this.w = w; this.h = h; items.push(this);
  }
  set(o) { const q = { ...this.base, ...o }; for (const k of ['talk', 'squeeze', 'beat']) if (q[k] !== undefined) q[k] = Math.round(q[k] * 10) / 10;
    const t = itemTex(this.fn, q); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } return this; }
  reset() { this.set({}); this.group.position.copy(this.pos0); this.group.scale.set(1, 1, 1); this.group.visible = true; this.tilt = 0; }
  face(cam) { const p = this.group.getWorldPosition(new THREE.Vector3()); this.mesh.rotation.set(0, Math.atan2(cam.x - p.x, cam.z - p.z), 0); if (this.tilt) this.mesh.rotateZ(this.tilt); }
}
const DR = rng(4243);
const matCache = new Map();
const col = (c, o = {}) => { const k = c + JSON.stringify(o); if (!matCache.has(k)) matCache.set(k, std(c, o)); return matCache.get(k); };
const chrome = std(0xe8eef2, { metalness: 0.85, roughness: 0.12, envMapIntensity: 3.5 }); // glints (STYLE §4 р7)
const glassM = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45 });
const ceramic = std(0xfbfbf8, { roughness: 0.06, metalness: 0.0, envMapIntensity: 2.8 }); // glossy: speculars on tub, toilet, sink
function rbox(w, h, d, r = 0.02) { const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ex = Math.abs(x) > w / 2 - 1e-4, ey = Math.abs(y) > h / 2 - 1e-4, ez = Math.abs(z) > d / 2 - 1e-4;
    if (ex + ey + ez >= 2) { p.setXYZ(i, x - Math.sign(x) * r * (ex && (ey || ez) ? 0.6 : 0), y - Math.sign(y) * r * (ey && (ex || ez) ? 0.6 : 0), z - Math.sign(z) * r * (ez && (ex || ey) ? 0.6 : 0)); } }
  g.computeVertexNormals(); return g; }
const woodTex = (base, seed) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${60 + r() * 40},${30 + r() * 20},10,${0.08 + r() * 0.12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let y = r() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 24) { y += (r() - 0.5) * 4; g.lineTo(x, y); } g.stroke(); } });
const woodM = texMat(woodTex('#b07a4e', 11), { bumpScale: 0.5, rough: 0.55 });
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// fit text into a width (STYLE §14.3 / style/guards.js): text never runs past its board
function fitText(g, text, maxW, weight = 900, size = 120, family = 'Inter') {
  do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(text).width > maxW && size > 8);
  if (g.measureText(text).width > maxW) console.warn(`GUARD text-overflow "${text}"`); return size + 2; }

// ======================= BATHROOM (origin) =======================
const bath = new THREE.Group(); scene.add(bath);
const BL = -1.9, BR = 1.9, BB = -1.7, BF = 2.8, BH = 2.6;
// walls: glossy blue-white tiles up to 1.35 m with a patterned border, painted plaster with a tiny-flower stencil above (STYLE §13.2)
const tileTex = canvasTex(512, 512, (g, w, h) => { const r = rng(21); const s = 64;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const v = 236 + r() * 14; g.fillStyle = `rgb(${v - 30},${v - 8},${v})`; g.fillRect(x, y, s, s);
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 6, y + 6, 18, 4); }
  g.fillStyle = '#9fb4c0'; for (let i = 0; i <= w; i += s) { g.fillRect(i - 2, 0, 4, h); g.fillRect(0, i - 2, w, 4); }
  for (let i = 0; i < 14; i++) { const x = Math.floor(r() * 8) * s, y = Math.floor(r() * 8) * s; g.fillStyle = '#3f86c8'; g.fillRect(x + 4, y + 4, s - 8, s - 8); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + s / 2, y + s / 2, 12, 0, 7); g.fill(); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(x + s / 2, y + s / 2, 5, 0, 7); g.fill(); } });
const plasterTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f6e6b8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 31, ['#efdca8', '#fbefcc'], 2500, 1, 4);
  const r = rng(32); for (let y = 30; y < h; y += 72) for (let x = 30 + (y / 72 % 2) * 36; x < w; x += 72) { g.fillStyle = '#e8a87a'; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.beginPath(); g.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4, 0, 7); g.fill(); } g.fillStyle = '#c8783a'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
const borderTex = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#2f6fae'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 12); g.lineTo(x + 32, 32); g.lineTo(x + 16, 52); g.closePath(); g.fill(); } g.fillStyle = '#ffffff'; g.fillRect(0, 4, w, 4); g.fillRect(0, h - 8, w, 4); });
const floorTex = canvasTex(512, 512, (g, w, h) => { const s = 64; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#e8e2d6' : '#c46a4a'; g.fillRect(x, y, s, s); } fbm(g, w, h, 41, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.08)'], 3000, 1, 3); g.fillStyle = '#8a7a6a'; for (let i = 0; i <= w; i += s) { g.fillRect(i - 1, 0, 2, h); g.fillRect(0, i - 1, w, 2); } });
const tileM = texMat(tile(tileTex, 4, 1.4), { bumpScale: 0.5, rough: 0.18 });
const plasterM = texMat(tile(plasterTex, 3, 1.2), { bumpScale: 0.8, rough: 0.85 });
mesh(new THREE.PlaneGeometry(BR - BL, BF - BB).rotateX(-Math.PI / 2), texMat(tile(floorTex, 3.6, 4.4), { bumpScale: 0.4, rough: 0.3 }), bath, V(0, 0, (BB + BF) / 2), { cast: false });
const D0 = 1.47, D1 = 2.33, DTOP = 2.12; // doorway in the left wall (the lit hallway must be visible behind mom)
for (const [w, x, z, ry] of [[BR - BL, 0, BB, 0], [D0 - BB, BL, (BB + D0) / 2, Math.PI / 2], [BF - D1, BL, (D1 + BF) / 2, Math.PI / 2], [BF - BB, BR, (BB + BF) / 2, -Math.PI / 2]]) {
  const t = mesh(new THREE.PlaneGeometry(w, 1.35), tileM, bath, V(x, 0.675, z), { cast: false }); t.rotation.y = ry;
  const p = mesh(new THREE.PlaneGeometry(w, BH - 1.35), plasterM, bath, V(x, 1.35 + (BH - 1.35) / 2, z), { cast: false }); p.rotation.y = ry;
  const b = mesh(new THREE.BoxGeometry(w, 0.1, 0.03), texMat(tile(borderTex, w / 0.8, 1), { bumpScale: 0.3, rough: 0.3 }), bath, V(x, 1.38, z), { cast: false }); b.rotation.y = ry;
  const c = mesh(rbox(w, 0.08, 0.06, 0.02), col(0xfaf4e6), bath, V(x, BH - 0.04, z), { cast: false }); c.rotation.y = ry; }
mesh(new THREE.PlaneGeometry(BR - BL, BF - BB).rotateX(Math.PI / 2), col(0xfaf3e2), bath, V(0, BH, (BB + BF) / 2), { cast: false });
mesh(new THREE.PlaneGeometry(D1 - D0, BH - DTOP), plasterM, bath, V(BL, (BH + DTOP) / 2, (D0 + D1) / 2), { cast: false }).rotation.y = Math.PI / 2; // lintel
for (const z of [D0, D1]) mesh(new THREE.PlaneGeometry(0.5, DTOP), col(0xf2d8a8, { roughness: 0.9 }), bath, V(BL - 0.25, DTOP / 2, z), { cast: false }); // hallway side walls
mesh(new THREE.PlaneGeometry(0.5, D1 - D0).rotateX(-Math.PI / 2), woodM, bath, V(BL - 0.25, 0.002, (D0 + D1) / 2), { cast: false }); // hallway floor
// bathtub along the back wall, striped shower curtain, rubber duck, bottles
const tub = new THREE.Group(); bath.add(tub); tub.position.set(-0.6, 0, BB + 0.42);
mesh(rbox(1.7, 0.56, 0.8, 0.08), ceramic, tub, V(0, 0.28, 0)); mesh(rbox(1.5, 0.1, 0.62, 0.05), col(0xbfe0f0, { roughness: 0.05 }), tub, V(0, 0.52, 0)); // water
mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 10), chrome, tub, V(-0.7, 0.75, -0.32)); mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), chrome, tub, V(-0.7, 0.92, -0.3));
const curtTex = canvasTex(256, 512, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#ffffff' : '#7ac0e8'; g.fillRect(x, 0, 32, h); } g.fillStyle = '#f2c230'; for (let y = 40; y < h; y += 90) for (let x = 16; x < w; x += 64) { g.beginPath(); g.ellipse(x, y, 12, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 10, y - 9, 6, 0, 7); g.fill(); } });
const curtGeo = new THREE.PlaneGeometry(0.55, 1.75, 24, 1); { const p = curtGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 40) * 0.04); curtGeo.computeVertexNormals(); }
const curtain = mesh(curtGeo, new THREE.MeshStandardMaterial({ map: curtTex, side: THREE.DoubleSide, roughness: 0.7 }), tub, V(0.6, 1.5, 0.38));
mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 8).rotateZ(Math.PI / 2), chrome, tub, V(0, 2.38, 0.38));
const duckM = std(0xf2c230, { roughness: 0.25 });
const duck = new THREE.Group(); tub.add(duck); duck.position.set(0.2, 0.58, 0.05); mesh(new THREE.SphereGeometry(0.07, 16, 12).scale(1.3, 0.8, 1), duckM, duck, V(0, 0, 0)); mesh(new THREE.SphereGeometry(0.045, 14, 10), duckM, duck, V(0.06, 0.07, 0)); mesh(new THREE.ConeGeometry(0.02, 0.04, 8).rotateZ(-Math.PI / 2), col(0xe8743a), duck, V(0.11, 0.07, 0));
for (const [x, c, h] of [[-0.55, 0xe85a8a, 0.18], [-0.42, 0x5ab0e8, 0.22], [-0.3, 0x8ad05a, 0.16]]) { mesh(rbox(0.08, h, 0.06, 0.02), col(c, { roughness: 0.2 }), tub, V(x, 0.56 + h / 2, -0.33)); mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.03, 8), col(0xffffff), tub, V(x, 0.56 + h + 0.015, -0.33)); }
// sink with cabinet, mirror-cabinet (painted door, not a black mirror — RETRO «Ще 5 хвилин»), toothbrush cup
const sink = new THREE.Group(); bath.add(sink); sink.position.set(BR - 0.38, 0, -0.55); sink.rotation.y = -Math.PI / 2;
mesh(rbox(0.7, 0.72, 0.45, 0.03), woodM, sink, V(0, 0.36, 0)); for (const x of [-0.17, 0.17]) { mesh(rbox(0.32, 0.6, 0.02, 0.01), col(0xf2ece0), sink, V(x, 0.36, 0.23)); mesh(new THREE.SphereGeometry(0.018, 10, 8), chrome, sink, V(x + (x < 0 ? 0.1 : -0.1), 0.45, 0.25)); }
mesh(rbox(0.76, 0.12, 0.5, 0.05), ceramic, sink, V(0, 0.78, 0)); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 10), chrome, sink, V(0, 0.9, -0.16)); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8).rotateX(Math.PI / 2), chrome, sink, V(0, 0.97, -0.1));
const cup = mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 14), col(0x8ad0e8, { roughness: 0.2 }), sink, V(0.26, 0.9, -0.08)); for (const [dx, c] of [[-0.012, 0xe8443a], [0.014, 0x3ab86a]]) { const b = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), col(c), sink, V(0.26 + dx, 0.98, -0.08)); b.rotation.z = dx * 12; }
const cab = mesh(rbox(0.62, 0.62, 0.14, 0.03), col(0xf6f0e4), sink, V(0, 1.72, -0.16));
const cabDoor = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9fd0e0'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.4, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8d8b8'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); });
mesh(new THREE.PlaneGeometry(0.54, 0.54), new THREE.MeshStandardMaterial({ map: cabDoor, roughness: 0.08, metalness: 0.3 }), sink, V(0, 1.72, -0.085));
mesh(new THREE.BoxGeometry(0.6, 0.02, 0.12), glassM, sink, V(0, 1.36, -0.16)); for (const [x, c] of [[-0.2, 0xffffff], [-0.05, 0xf2a0c0], [0.12, 0x5ab0e8]]) mesh(rbox(0.06, 0.12, 0.05, 0.015), col(c, { roughness: 0.3 }), sink, V(x, 1.43, -0.16));
// toilet next to the potty (the grown-up version), paper roll, little step stool
const wc = new THREE.Group(); bath.add(wc); wc.position.set(BR - 0.42, 0, 0.55); wc.rotation.y = -Math.PI / 2;
mesh(lathe([[0, 0], [0.15, 0], [0.13, 0.3], [0.2, 0.38], [0.21, 0.42], [0, 0.42]]), ceramic, wc, V(0, 0, 0.05)); mesh(rbox(0.42, 0.04, 0.48, 0.03), col(0xf4f4f0, { roughness: 0.2 }), wc, V(0, 0.44, 0.05));
mesh(rbox(0.44, 0.4, 0.18, 0.04), ceramic, wc, V(0, 0.62, -0.2)); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), chrome, wc, V(0, 0.83, -0.2));
mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16).rotateZ(Math.PI / 2), col(0xffffff, { roughness: 0.9 }), wc, V(0.33, 0.62, -0.05)); mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8).rotateZ(Math.PI / 2), chrome, wc, V(0.33, 0.62, -0.05));
// washing machine with a porthole + laundry basket + towels on hooks
const wm = new THREE.Group(); bath.add(wm); wm.position.set(BL + 0.36, 0, 0.35); wm.rotation.y = Math.PI / 2;
mesh(rbox(0.6, 0.85, 0.58, 0.04), col(0xf8f8f6, { roughness: 0.25 }), wm, V(0, 0.425, 0)); mesh(new THREE.TorusGeometry(0.17, 0.035, 12, 28), chrome, wm, V(0, 0.38, 0.3)); mesh(new THREE.CircleGeometry(0.16, 28), new THREE.MeshStandardMaterial({ color: 0x6aa8c8, roughness: 0.05, metalness: 0.2 }), wm, V(0, 0.38, 0.295));
for (const [x, c] of [[-0.18, 0xe8443a], [-0.08, 0x3ab86a], [0.18, 0x5a8ad8]]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12).rotateX(Math.PI / 2), col(c), wm, V(x, 0.76, 0.3));
const basket = mesh(lathe([[0.16, 0], [0.2, 0.36], [0.21, 0.38], [0.19, 0.38], [0.155, 0.02], [0, 0.02]]), texMat(woodTex('#d8b880', 13), { bumpScale: 1.2, rough: 0.8 }), bath, V(BL + 0.35, 0, 1.05));
for (const [dx, c] of [[-0.05, 0xe85a8a], [0.06, 0x7ac0e8]]) mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 0.5, 1), col(c, { roughness: 0.9 }), bath, V(BL + 0.35 + dx, 0.38, 1.05));
const towelTex = (c1, c2) => canvasTex(128, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; for (const y of [30, 50, 200, 220]) g.fillRect(0, y, w, 10); fbm(g, w, h, 5, ['rgba(255,255,255,0.15)', 'rgba(0,0,0,0.08)'], 1500, 1, 2); });
for (const [x, a, b] of [[-1.35, '#f28a6a', '#ffffff'], [-0.95, '#6ac0b0', '#f2c230'], [1.0, '#f2c230', '#e8443a']]) { mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8).rotateX(Math.PI / 2), chrome, bath, V(x, 1.62, BB + 0.03));
  const tg = new THREE.PlaneGeometry(0.34, 0.6, 8, 1); const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 18) * 0.015); tg.computeVertexNormals();
  mesh(tg, new THREE.MeshStandardMaterial({ map: towelTex(a, b), roughness: 0.95, side: THREE.DoubleSide, bumpMap: towelTex(a, b), bumpScale: 2 }), bath, V(x, 1.32, BB + 0.06)); }
// small high window: night city / morning sky (swapped by mood), plant and a sailboat on the sill
const winTexN = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2f5a'); gr.addColorStop(1, '#5a5a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(61);
  for (let i = 0; i < 6; i++) { const x = i * 46 - 10, bh = 80 + r() * 100; g.fillStyle = '#353860'; g.fillRect(x, h - bh, 44, bh); for (let y = h - bh + 10; y < h - 10; y += 18) for (let xx = x + 6; xx < x + 40; xx += 12) if (r() < 0.45) { g.fillStyle = '#ffd27a'; g.fillRect(xx, y, 6, 8); } }
  g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(200, 50, 18, 0, 7); g.fill(); for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(r() * w, r() * 90, 2, 2); } });
const winTexM = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ac8f0'); gr.addColorStop(1, '#ffe0b0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(62);
  for (let i = 0; i < 6; i++) { const x = i * 46 - 10, bh = 80 + r() * 100; g.fillStyle = ['#e8c8a8', '#c8d8e8', '#f0d0c0'][i % 3]; g.fillRect(x, h - bh, 44, bh); g.fillStyle = 'rgba(90,110,140,0.5)'; for (let y = h - bh + 10; y < h - 10; y += 18) for (let xx = x + 6; xx < x + 40; xx += 12) g.fillRect(xx, y, 6, 8); }
  g.fillStyle = '#ffffff'; for (const [x, y] of [[50, 40], [160, 60]]) { g.beginPath(); g.ellipse(x, y, 30, 12, 0, 0, 7); g.fill(); } });
const winM = new THREE.MeshBasicMaterial({ map: winTexN, toneMapped: false });
mesh(new THREE.PlaneGeometry(0.7, 0.6), winM, bath, V(0.75, 1.95, BB + 0.01), { cast: false, receive: false });
mesh(rbox(0.82, 0.06, 0.04, 0.01), col(0xffffff), bath, V(0.75, 2.27, BB + 0.03)); mesh(rbox(0.82, 0.06, 0.18, 0.01), col(0xffffff), bath, V(0.75, 1.63, BB + 0.09)); for (const x of [0.37, 1.13, 0.75]) mesh(rbox(0.05, 0.62, 0.04, 0.01), col(0xffffff), bath, V(x, 1.95, BB + 0.03));
mesh(lathe([[0.06, 0], [0.08, 0.12], [0, 0.12]]), col(0xc8643a, { roughness: 0.7 }), bath, V(0.5, 1.66, BB + 0.1)); for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(0.5, 1.4, 0.3), col(0x4aa05a), bath, V(0.5 + Math.cos(i) * 0.04, 1.86, BB + 0.1 + Math.sin(i) * 0.04)); l.rotation.z = (i - 3) * 0.3; }
const boat = new THREE.Group(); bath.add(boat); boat.position.set(1.0, 1.66, BB + 0.1); mesh(rbox(0.2, 0.05, 0.08, 0.02), col(0xe8443a), boat, V(0, 0.025, 0)); mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), col(0x8a5a3a), boat, V(0, 0.13, 0)); mesh(new THREE.ConeGeometry(0.05, 0.12, 3), col(0xffffff), boat, V(0.03, 0.13, 0));
// door to the hallway (open), warm hallway light behind it — mom stands here
const DOOR = V(BL + 0.02, 0, 1.9);
mesh(new THREE.PlaneGeometry(0.85, 2.05), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffe2a8, emissiveIntensity: 3.0, roughness: 0.9 }), bath, V(BL - 0.5, 1.06, 1.9), { cast: false }).rotation.y = Math.PI / 2; // lit hallway far wall (bright, motivated)
for (const z of [1.45, 2.35]) mesh(rbox(0.12, 2.1, 0.08, 0.02), col(0xfaf4e6), bath, V(BL + 0.02, 1.05, z)); mesh(rbox(0.12, 0.08, 0.98, 0.02), col(0xfaf4e6), bath, V(BL + 0.02, 2.12, 1.9));
const doorLeaf = mesh(rbox(0.05, 2.0, 0.8, 0.02), woodM, bath, V(BL - 0.28, 1.0, D0 + 0.12)); doorLeaf.rotation.y = 1.25;
mesh(new THREE.SphereGeometry(0.03, 10, 8), chrome, bath, V(BL - 0.6, 1.0, D0 + 0.2));
const hallL = new THREE.PointLight(0xffc880, 4, 4, 2); hallL.position.set(BL - 0.5, 2.0, 1.9); bath.add(hallL);
// bath mat, toys on the floor, step stool, ceiling lamp + wall sconce
const matTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6ac0b0'; g.fillRect(0, 0, w, h); for (let r = 120; r > 0; r -= 18) { g.fillStyle = (r / 18) % 2 ? '#f2f0e8' : '#6ac0b0'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); } fbm(g, w, h, 8, ['rgba(0,0,0,0.08)', 'rgba(255,255,255,0.1)'], 2500, 1, 2); });
mesh(new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: matTex, bumpMap: matTex, bumpScale: 3, roughness: 0.95 }), bath, V(0.15, 0.006, 0.05), { cast: false });
for (const [x, z, c, s] of [[-0.75, 0.75, 0xe8443a, 0.09], [-0.62, 0.86, 0xf2c230, 0.08], [-0.7, 0.62, 0x3a8ad8, 0.07]]) { const b = mesh(rbox(s, s, s, 0.012), col(c, { roughness: 0.4 }), bath, V(x, s / 2, z)); b.rotation.y = x * 3; }
const stool = new THREE.Group(); bath.add(stool); stool.position.set(1.05, 0, 1.25); mesh(rbox(0.34, 0.05, 0.24, 0.02), col(0x8ad05a, { roughness: 0.4 }), stool, V(0, 0.2, 0)); for (const x of [-0.13, 0.13]) mesh(rbox(0.04, 0.2, 0.22, 0.01), col(0x6ab03a, { roughness: 0.4 }), stool, V(x, 0.1, 0));
const ceilLamp = mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, 6.29, 0, Math.PI / 2).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe8b0, emissiveIntensity: 6 }), bath, V(0, BH - 0.01, 0.4), { cast: false });
const sconce = mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd890, emissiveIntensity: 7 }), sink, V(0, 2.12, -0.12), { cast: false });
// THE POTTY: blue plastic with a white rim and a little duck sticker (the 3D potty hides the kid's legs)
const POTTY = V(0.15, 0, 0.05);
const potty = new THREE.Group(); bath.add(potty); potty.position.copy(POTTY); potty.scale.setScalar(0.82);
const pottyM = std(0x3a8ad8, { roughness: 0.1, envMapIntensity: 2.5 });
mesh(lathe([[0.17, 0], [0.19, 0.04], [0.2, 0.2], [0.23, 0.25], [0.24, 0.27], [0.2, 0.27], [0.18, 0.2], [0.16, 0.04], [0, 0.04]], 36), pottyM, potty, V(0, 0, 0));
mesh(new THREE.TorusGeometry(0.215, 0.025, 10, 36).rotateX(Math.PI / 2), std(0xffffff, { roughness: 0.2 }), potty, V(0, 0.27, 0));
const stick = canvasTex(64, 64, (g) => { g.fillStyle = '#f2c230'; g.beginPath(); g.ellipse(30, 38, 20, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(42, 22, 11, 0, 7); g.fill(); g.fillStyle = '#e8743a'; g.beginPath(); g.moveTo(52, 22); g.lineTo(62, 25); g.lineTo(52, 28); g.fill(); g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(44, 19, 2.5, 0, 7); g.fill(); });
const sticker = mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshStandardMaterial({ map: stick, transparent: true, roughness: 0.4 }), potty, V(0, 0.14, 0.198), { cast: false });
const props = { glass: null };
// dust motes in the lamp light (STYLE §13.3)
const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => i % 3 === 0 ? (DR() - 0.5) * 3.4 : i % 3 === 1 ? 0.3 + DR() * 2.1 : BB + DR() * 4), 3)), new THREE.PointsMaterial({ color: 0xfff0c8, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false }));
bath.add(motes);

// ======================= THE BODY AS A HOUSE (cross-section), at X = 40 =======================
// glossy surfaces get the environment map explicitly, so envMapIntensity works → real specular highlights (STYLE §4 р7)
const tileGloss = tileM; tileGloss.roughness = 0.07; tileGloss.envMapIntensity = 2.2;
tileGloss.roughness = 0.14; tileGloss.envMapIntensity = 0.55; chrome.envMapIntensity = 1.6; ceramic.envMapIntensity = 0.9; pottyM.envMapIntensity = 0.7; duckM.envMapIntensity = 0.7;
for (const m of [chrome, ceramic, pottyM, duckM, tileGloss]) { m.envMap = scene.environment; m.needsUpdate = true; }
const XB = 40;
const body = new THREE.Group(); scene.add(body); body.position.set(XB, 0, 0);
const HL = -1.8, HR = 1.8, HB = -1.6, HF = 1.35, UH = 2.6, SLAB = 0.16, LOW = -2.5; // upper floor 0..UH, lower floor LOW..-SLAB
// cross-section shell: the kid's T-shirt (green with a star), skin and a soft layer — this tells «we are inside Тарасик»
const shellTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6ab04c'; g.fillRect(0, 0, w, h); fbm(g, w, h, 70, ['#5aa03c', '#7ac05c'], 2500, 1, 3); g.strokeStyle = 'rgba(40,80,30,0.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
const shellM = texMat(tile(shellTex, 4, 4), { bumpScale: 1.5, rough: 0.9 }), skinM = col(0xf4d8c4, { roughness: 0.6 }), fatM = col(0xf8e8b0, { roughness: 0.7 });
for (const [w, h, x, y] of [[0.34, UH - LOW + 0.6, HL - 0.17, (UH + LOW) / 2], [0.34, UH - LOW + 0.6, HR + 0.17, (UH + LOW) / 2], [HR - HL + 0.68, 0.34, 0, UH + 0.17], [HR - HL + 0.68, 0.34, 0, LOW - 0.17]]) {
  mesh(new THREE.BoxGeometry(w, h, 0.12), shellM, body, V(x, y, HF + 0.06)); mesh(new THREE.BoxGeometry(w * 0.999, h * 0.999, 0.05), skinM, body, V(x, y, HF + 0.005)); }
// a few big stars of the T-shirt print on the shell
const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.07 : 0.16; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
for (const [x, y] of [[HL - 0.17, 1.9], [HR + 0.17, -1.2], [0.9, UH + 0.17]]) mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.02, bevelEnabled: false }), col(0xf2c230, { roughness: 0.5 }), body, V(x, y, HF + 0.12));
// the bathroom seen around the cut (soft, out of focus) — the house lives inside the kid who sits in the bathroom
const around = mesh(new THREE.PlaneGeometry(30, 22), texMat(tile(tileTex, 10, 7), { bumpScale: 0.3, rough: 0.3 }), body, V(0, 0.5, -6), { cast: false });
// ---- upper floor: the chest ----
const fleshWall = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f6d0c4'; g.fillRect(0, 0, w, h); fbm(g, w, h, 81, ['#eec0b2', '#fbe0d6'], 3000, 1, 4);
  const r = rng(82); g.strokeStyle = 'rgba(200,80,90,0.28)'; g.lineWidth = 2.5; for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 50; y += 14 + r() * 20; g.lineTo(x, y); } g.stroke(); }
  for (let y = 30; y < h; y += 64) for (let x = 30 + (y / 64 % 2) * 32; x < w; x += 64) { g.fillStyle = 'rgba(232,90,110,0.35)'; g.beginPath(); g.moveTo(x, y + 6); g.bezierCurveTo(x - 10, y - 2, x - 6, y - 10, x, y - 4); g.bezierCurveTo(x + 6, y - 10, x + 10, y - 2, x, y + 6); g.fill(); } });
const fleshM = texMat(tile(fleshWall, 3, 2), { bumpScale: 1.0, rough: 0.7 });
mesh(new THREE.PlaneGeometry(HR - HL, UH), fleshM, body, V(0, UH / 2, HB), { cast: false });
for (const [x, ry] of [[HL, Math.PI / 2], [HR, -Math.PI / 2]]) mesh(new THREE.PlaneGeometry(HF - HB, UH), fleshM, body, V(x, UH / 2, (HB + HF) / 2), { cast: false }).rotation.y = ry;
mesh(new THREE.PlaneGeometry(HR - HL, HF - HB).rotateX(Math.PI / 2), col(0xeec0b0), body, V(0, UH, (HB + HF) / 2), { cast: false });
// the diaphragm: a domed pink muscle trampoline on a frame with springs (the floor of the chest)
const diaTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e88a8a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,30,55,0.5)'; g.lineWidth = 3; for (let a = 0; a < 6.28; a += 0.06) { g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 380, 256 + Math.sin(a) * 380); g.stroke(); }
  g.fillStyle = '#f0d0c0'; g.beginPath(); g.ellipse(256, 256, 54, 36, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(200,120,110,0.5)'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(256, 256, 10 + k * 8, 6 + k * 5, 0, 0, 7); g.stroke(); } fbm(g, w, h, 90, ['rgba(255,255,255,0.12)', 'rgba(120,20,40,0.1)'], 2500, 1, 3); });
const diaGeo = new THREE.PlaneGeometry(HR - HL - 0.2, HF - HB - 0.1, 40, 30).rotateX(-Math.PI / 2); { const p = diaGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / ((HR - HL) / 2), z = p.getZ(i) / ((HF - HB) / 2); p.setY(i, 0.14 * Math.max(0, 1 - x * x - z * z * 0.6)); } diaGeo.computeVertexNormals(); }
const diaphragm = mesh(diaGeo, new THREE.MeshStandardMaterial({ map: diaTex, bumpMap: diaTex, bumpScale: 2, roughness: 0.35, side: THREE.DoubleSide }), body, V(0, 0.02, (HB + HF) / 2 - 0.02));
mesh(new THREE.BoxGeometry(HR - HL, SLAB, HF - HB), new THREE.MeshStandardMaterial({ map: tile(diaTex, 1, 1), bumpMap: diaTex, bumpScale: 2, roughness: 0.5, color: 0xf8dcd4 }), body, V(0, -SLAB / 2, (HB + HF) / 2));
for (let i = 0; i < 18; i++) { const x = HL + 0.12 + i * (HR - HL - 0.24) / 17; const s = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8).rotateX(Math.PI / 2), chrome, body, V(x, 0.03, HF - 0.08)); }
// the heart in its sac (pericardium) sewn to the diaphragm, hanging on the vessels like on ropes
const HEART0 = V(0, 0.42, -0.35);
const heart = new Item(drawHeart, 0.95, 0.95, body, HEART0.clone(), { expr: 'joy', arms: 'down' });
const sacGeo = new THREE.SphereGeometry(0.52, 28, 16, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
const glint = new THREE.Mesh(new THREE.CircleGeometry(0.065, 18).scale(1.6, 0.75, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) })); glint.position.set(-0.2, 0.585, 0.004); glint.rotation.z = 0.7; heart.mesh.add(glint); const glint2 = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), glint.material); glint2.position.set(-0.08, 0.66, 0.004); heart.mesh.add(glint2); // a real specular glint (STYLE §4 р7)
const sac = mesh(sacGeo, new THREE.MeshStandardMaterial({ color: 0xf4b8c8, roughness: 0.15, transparent: true, opacity: 0.45, side: THREE.BackSide, depthWrite: false }), body, V(0, 0.82, -0.35), { cast: false });
for (const [x, z] of [[-0.36, -0.35], [0.36, -0.35], [0, -0.7], [0, 0.0]]) { mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), col(0xf0e0d0), body, V(x * 0.95, 0.22, z)); for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), col(0x8a3a4a), body, V(x * 0.95, 0.12 + k * 0.05, z + 0.012)); }
const vesselPath = (x0, x1, z) => new THREE.CatmullRomCurve3([V(x0, 1.15, -0.35), V(x0 * 1.3, 1.6, -0.35 + z), V(x1, 2.1, -0.3 + z), V(x1, UH, -0.3 + z)]);
const ropeTex = (c) => canvasTex(64, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 6; for (let y = -64; y < h + 64; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 30); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(12, 0, 6, h); });
const aorta = mesh(new THREE.TubeGeometry(vesselPath(-0.08, -0.25, 0), 40, 0.075, 14), new THREE.MeshStandardMaterial({ map: tile(ropeTex('#d8434e'), 1, 6), roughness: 0.12 }), body, V(0, 0, 0));
const vena = mesh(new THREE.TubeGeometry(vesselPath(0.1, 0.32, 0.05), 40, 0.065, 14), new THREE.MeshStandardMaterial({ map: tile(ropeTex('#4a6ad0'), 1, 6), roughness: 0.12 }), body, V(0, 0, 0));
for (const x of [-0.25, 0.32]) mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 18), chrome, body, V(x, UH - 0.03, -0.3));
// lungs: two big pink pillows with an alveoli pattern, either side of the heart (they inflate in take D)
const lungTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f4a0b0'; g.fillRect(0, 0, w, h); const r = rng(95); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 5 + r() * 9; g.fillStyle = `rgba(${230 + r() * 25},${150 + r() * 40},${170 + r() * 30},0.9)`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = 'rgba(170,50,90,0.6)'; g.lineWidth = 2; g.stroke(); } });
const lungM = new THREE.MeshStandardMaterial({ map: lungTex, bumpMap: lungTex, bumpScale: 3, roughness: 0.22, envMapIntensity: 2.2 });
lungM.envMap = scene.environment; lungM.envMapIntensity = 0.7;
const lungs = [-1, 1].map(s => { const g = new THREE.Group(); body.add(g); g.position.set(s * 1.0, 1.05, -0.35); const m = mesh(new THREE.SphereGeometry(0.5, 32, 24).scale(0.85, 1.55, 0.9), lungM, g, V(0, 0, 0)); g.userData.s = s; return g; });
mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 12), col(0xe8d0c8, { roughness: 0.5 }), body, V(0, UH - 0.3, -0.85));
// THE RIB CAGE: 12 arches across the room = 24 ribs, meeting a sternum beam on top
const ribM = std(0xf6efe0, { roughness: 0.45 });
const ribZ = [];
for (let i = 0; i < 12; i++) { const z = HB + 0.2 + i * (HF - HB - 0.35) / 11; ribZ.push(z);
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(s * (HR - 0.06), 0.25, z), V(s * (HR - 0.1), 1.4, z), V(s * 1.2, 2.25, z), V(s * 0.12, 2.5, z)]); mesh(new THREE.TubeGeometry(c, 30, 0.04, 8), ribM, body, V(0, 0, 0)); } }
mesh(rbox(0.2, 0.1, HF - HB - 0.2, 0.04), ribM, body, V(0, 2.5, (HB + HF) / 2 - 0.05));
// warm string lights along the sternum and down the two front arches (cosy, motivated, real highlights — STYLE §4 р7)
const fairyM = new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc860, emissiveIntensity: 9 });
for (let i = 0; i < 16; i++) mesh(new THREE.SphereGeometry(0.022, 8, 6), fairyM, body, V(Math.sin(i * 1.7) * 0.06, 2.43, HB + 0.25 + i * (HF - HB - 0.5) / 15), { cast: false, receive: false });
for (let i = 0; i < 26; i++) { const u = i / 25, x = -1.65 + u * 3.3; mesh(new THREE.SphereGeometry(0.03, 8, 6), fairyM, body, V(x, 1.98 - 0.22 * Math.sin(u * Math.PI * 3) ** 2, HB + 0.06), { cast: false, receive: false }); } // garland on the back wall
for (const zi of [10, 11]) for (const s of [-1, 1]) for (let k = 1; k < 9; k++) { const u = k / 9, p = new THREE.CatmullRomCurve3([V(s * (HR - 0.06), 0.25, ribZ[zi]), V(s * (HR - 0.1), 1.4, ribZ[zi]), V(s * 1.2, 2.25, ribZ[zi]), V(s * 0.12, 2.5, ribZ[zi])]).getPoint(0.3 + 0.7 * u);
  mesh(new THREE.SphereGeometry(0.02, 8, 6), fairyM, body, p.add(V(0, -0.05, 0.03)), { cast: false, receive: false }); }
// brass plaque «24 РЕБРА» hanging from the sternum at the front (number in frame, STYLE §12.2.3)
const plaque = dyn(512, 256); { const { g } = plaque; g.fillStyle = '#d8b060'; rr(g, 0, 0, 512, 256, 30); g.fill(); g.strokeStyle = '#8a6a2a'; g.lineWidth = 14; rr(g, 10, 10, 492, 236, 24); g.stroke(); g.fillStyle = '#3a2a12'; g.textAlign = 'center'; fitText(g, '24 РЕБРА', 440, 900, 130); g.fillText('24 РЕБРА', 256, 170); plaque.t.needsUpdate = true; }
const plaqueM = mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshStandardMaterial({ map: plaque.t, roughness: 0.3, metalness: 0.6 }), body, V(0, 2.18, HF - 0.12));
for (const x of [-0.2, 0.2]) mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6), chrome, body, V(x, 2.38, HF - 0.12));
// pulse monitor on the back wall: ECG line + BPM (100 → 70 in take D)
const mon = dyn(512, 320);
function drawMonitor(bpm, phase, glow = 1) { const { g, w, h } = mon; g.fillStyle = '#245a50'; rr(g, 0, 0, w, h, 26); g.fill(); g.strokeStyle = '#d8d8d0'; g.lineWidth = 16; rr(g, 8, 8, w - 16, h - 16, 22); g.stroke();
  g.strokeStyle = '#3a7a6c'; g.lineWidth = 1; for (let x = 30; x < w - 20; x += 30) { g.beginPath(); g.moveTo(x, 30); g.lineTo(x, 200); g.stroke(); }
  g.strokeStyle = `rgba(90,255,160,${0.6 + 0.4 * glow})`; g.lineWidth = 6; g.beginPath(); const per = 3600 / bpm * 2.2; for (let x = 30; x < w - 30; x += 3) { const u = ((x + phase) % per) / per; let y = 120; if (u > 0.40 && u < 0.44) y = 120 - (u - 0.40) * 900; else if (u >= 0.44 && u < 0.48) y = 84 + (u - 0.44) * 2400; else if (u >= 0.48 && u < 0.52) y = 180 - (u - 0.48) * 1500; x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  g.fillStyle = '#5affa0'; g.textAlign = 'left'; g.font = '900 96px Inter'; g.fillText(String(bpm), 40, 300); g.font = '800 40px Inter'; g.fillText('уд/хв', 40 + g.measureText(String(bpm)).width * 0 + 220, 296);
  g.fillStyle = '#ff5a6a'; g.beginPath(); const hx = 450, hy = 255, s = 1.4; g.moveTo(hx, hy + 18 * s); g.bezierCurveTo(hx - 24 * s, hy, hx - 14 * s, hy - 16 * s, hx, hy - 6 * s); g.bezierCurveTo(hx + 14 * s, hy - 16 * s, hx + 24 * s, hy, hx, hy + 18 * s); g.fill(); mon.t.needsUpdate = true; }
const monitor = new THREE.Group(); body.add(monitor); monitor.position.set(0.66, 1.0, 0.45); monitor.rotation.y = -0.2;
mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 10), chrome, body, V(0.66, 0.48, 0.42)); mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 20), chrome, body, V(0.66, 0.04, 0.42));
mesh(rbox(0.62, 0.42, 0.06, 0.03), col(0xe8e4dc, { roughness: 0.3 }), monitor, V(0, 0, -0.02)); mesh(new THREE.PlaneGeometry(0.57, 0.356), new THREE.MeshBasicMaterial({ map: mon.t, toneMapped: false }), monitor, V(0, 0, 0.015), { cast: false });
// neon sign «ПРОБА ВАЛЬСАЛЬВИ» on the back wall (lights up on the name — STYLE §7 «назва явища — ефект»)
const neon = dyn(1024, 300);
function drawNeon(on) { const { g, w, h } = neon; g.clearRect(0, 0, w, h); g.fillStyle = '#3a1a2a'; rr(g, 0, 0, w, h, 40); g.fill(); g.textAlign = 'center';
  const lines = ['ПРОБА', 'ВАЛЬСАЛЬВИ']; lines.forEach((t, i) => { const fs = fitText(g, t, w - 120, 900, 120); g.shadowColor = on ? '#ff7ab8' : 'transparent'; g.shadowBlur = on ? 30 : 0; g.fillStyle = on ? '#ffd0ea' : '#7a4a6a'; g.fillText(t, w / 2, 120 + i * 130); }); g.shadowBlur = 0; neon.t.needsUpdate = true; }
const neonSign = mesh(new THREE.PlaneGeometry(1.25, 0.37), new THREE.MeshBasicMaterial({ map: neon.t, toneMapped: false, transparent: true }), body, V(-0.95, 2.02, HB + 0.04), { cast: false });
// porthole on the back wall: the bathroom outside, warm (motivated key light for the inside)
const portTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f6e6b8'; g.fillRect(0, 0, w, h); g.drawImage(tileTex.image, 0, 120, 256, 136); g.fillStyle = '#f28a6a'; g.fillRect(150, 40, 50, 110); g.fillStyle = '#ffffff'; g.fillRect(150, 60, 50, 8); g.fillStyle = 'rgba(255,230,160,0.35)'; g.fillRect(0, 0, w, h); });
const portM = new THREE.MeshBasicMaterial({ map: portTex, toneMapped: false, color: new THREE.Color(4.5, 4.2, 3.8) }); // overexposed (HDR: the composer tone-maps everything): the bright bathroom outside is the house's key light
mesh(new THREE.CircleGeometry(0.3, 32), portM, body, V(0.05, 2.05, HB + 0.02), { cast: false, receive: false }); mesh(new THREE.TorusGeometry(0.31, 0.04, 10, 32), std(0xd8b060, { metalness: 0.9, roughness: 0.25 }), body, V(0.05, 2.05, HB + 0.04));
const bulb = mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffd890, emissiveIntensity: 8 }), body, V(-1.25, 2.3, 0.2), { cast: false }); mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), col(0x2a1d17), body, V(-1.25, 2.45, 0.2));
// a framed family photo and a little shelf with a toy stethoscope on the side wall (3 depth layers, objects on every wall)
const photo = canvasTex(256, 200, (g, w, h) => { g.fillStyle = '#bfe0f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#8ad05a'; g.fillRect(0, 140, w, 60); for (const [x, s, c] of [[90, 1, '#4f8ac8'], [160, 0.7, '#6ab04c']]) { g.fillStyle = c; g.fillRect(x - 20 * s, 150 - 70 * s, 40 * s, 70 * s); g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(x, 150 - 88 * s, 22 * s, 0, 7); g.fill(); } g.strokeStyle = '#2a1d17'; g.lineWidth = 3; });
const ph = mesh(new THREE.PlaneGeometry(0.42, 0.33), new THREE.MeshStandardMaterial({ map: photo, roughness: 0.4 }), body, V(HL + 0.02, 1.55, 0.55), { cast: false }); ph.rotation.y = Math.PI / 2;
mesh(rbox(0.04, 0.39, 0.48, 0.01), woodM, body, V(HL + 0.01, 1.55, 0.55));
// ---- lower floor: the belly, a plumbing room ----
const bellyTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f8d8a8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 101, ['#f0c890', '#fbe8c8'], 3000, 1, 4); g.strokeStyle = 'rgba(180,110,60,0.25)'; g.lineWidth = 3; for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 6); g.stroke(); } });
const bellyM = texMat(tile(bellyTex, 3, 2), { bumpScale: 1.0, rough: 0.75 });
mesh(new THREE.PlaneGeometry(HR - HL, -SLAB - LOW), bellyM, body, V(0, (LOW - SLAB) / 2, HB), { cast: false });
for (const [x, ry] of [[HL, Math.PI / 2], [HR, -Math.PI / 2]]) mesh(new THREE.PlaneGeometry(HF - HB, -SLAB - LOW), bellyM, body, V(x, (LOW - SLAB) / 2, (HB + HF) / 2), { cast: false }).rotation.y = ry;
mesh(new THREE.PlaneGeometry(HR - HL, HF - HB).rotateX(-Math.PI / 2), texMat(tile(woodTex('#c89868', 14), 3, 3), { bumpScale: 0.5, rough: 0.6 }), body, V(0, LOW, (HB + HF) / 2), { cast: false });
// the gut: one long pink pipe meandering through the room, with a brass valve and a gauge — no way up
const gutPts = []; { const r = rng(111); for (let i = 0; i < 26; i++) { const u = i / 25; gutPts.push(V(Math.sin(u * 19) * (1.2 - 0.25 * Math.cos(u * 7)), LOW + 0.35 + u * 1.55 + Math.sin(u * 23) * 0.12, HB + 0.4 + Math.cos(u * 19) * 0.45 + u * 0.3)); } }
const gutTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#f2a0a0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(190,70,90,0.4)'; g.lineWidth = 4; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 14, w, 6); });
const gut = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gutPts), 300, 0.11, 14), new THREE.MeshStandardMaterial({ map: tile(gutTex, 30, 1), bumpMap: tile(gutTex, 30, 1), bumpScale: 2, roughness: 0.18, envMapIntensity: 2.2 }), body, V(0, 0, 0));
gut.material.envMap = scene.environment; gut.material.envMapIntensity = 0.7;
const valve = mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 18), std(0xd8b060, { metalness: 0.9, roughness: 0.25 }), body, V(gutPts[12].x, gutPts[12].y + 0.17, gutPts[12].z)); valve.rotation.x = Math.PI / 2;
// the stairs that end in the ceiling: boarded with a red X (no door upstairs)
const stairs = new THREE.Group(); body.add(stairs); stairs.position.set(1.15, LOW, HB + 0.55);
for (let i = 0; i < 9; i++) mesh(rbox(0.5, 0.06, 0.26, 0.015), woodM, stairs, V(0, 0.12 + i * 0.255, -0.0 + i * 0.0), { cast: true }).position.set(0, 0.12 + i * 0.255, 0.9 - i * 0.12);
mesh(rbox(0.06, 2.4, 0.06, 0.01), woodM, stairs, V(-0.27, 1.2, 0.4));
const xTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c89868'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a3a'; g.lineWidth = 8; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = '#e8443a'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 216); g.moveTo(216, 40); g.lineTo(40, 216); g.stroke(); });
mesh(new THREE.PlaneGeometry(0.6, 0.6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: xTex, roughness: 0.7, side: THREE.DoubleSide }), body, V(1.15, -SLAB - 0.005, HB + 0.5), { cast: false });
const shelf2 = new THREE.Group(); body.add(shelf2); shelf2.position.set(-1.35, -1.25, HB + 0.18); mesh(rbox(0.7, 0.04, 0.24, 0.01), woodM, shelf2, V(0, 0, 0));
for (const [x, c, h] of [[-0.24, 0xf2c230, 0.18], [-0.06, 0x8ad05a, 0.14], [0.12, 0xe8743a, 0.2], [0.27, 0x5ab0e8, 0.12]]) { mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.8 }), shelf2, V(x, h / 2 + 0.02, 0)); mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14), col(0xd8b060, { metalness: 0.8, roughness: 0.3 }), shelf2, V(x, h + 0.035, 0)); }
const belBulb = mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffd890, emissiveIntensity: 8 }), body, V(-1.0, -0.45, 0.3), { cast: false });
for (const [x, y] of [[-1.5, -1.2], [-0.4, -0.7], [0.6, -1.8]]) { const p = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10), chrome, body, V(x, y, HB + 0.08)); p.rotation.z = Math.PI / 2; }
const gauge = canvasTex(128, 128, (g) => { g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#2a1d17'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#e8443a'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(100, 40); g.stroke(); });
mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshStandardMaterial({ map: gauge, roughness: 0.2, metalness: 0.2 }), body, V(-0.4, -0.55, HB + 0.13), { cast: false });

// ---------- cast ----------
const taras = new Card(TARAS, bath); taras.scale0 = 0.62;
const mama = new Card(MAMA, bath); mama.scale0 = 0.98;
const KID_Y = -0.33; // card base below the floor: the hips sit on the potty rim, legs hidden by the potty (legs: 'none')
const headOf = (c) => () => c.group.localToWorld(px2local(256, 296).clone());
const HEADS_BATH = [{ name: 'Тарасик', pos: headOf(taras), r: 0.16 }, { name: 'мама', pos: headOf(mama), r: 0.25 }];
const HEART_FACE = () => heart.group.localToWorld(V(0, 0.4, 0));
// eye catchlights (HDR, so they read as real highlights after tone mapping — STYLE §4 р7); only on dot-eye expressions
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(4.2 / 512 * CARD_W, 10), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.004; g.add(m); } card.mesh.add(g); card.catchG = g; }
addCatch(taras); addCatch(mama);
const syncCatch = () => { for (const c of [taras, mama]) c.catchG.visible = c.group.visible && DOT_EYES.has(c.opts.expr || 'neutral'); };

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xfff4e8, 0xc8a890, 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe2b8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.3, far: 20 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0x9ab8ff, 0); scene.add(fill, fill.target); // cool fill from the other side: two-tone light on faces (STYLE §2.5 р7)
const sconceL = new THREE.PointLight(0xffd090, 0, 3.5, 1.6); sconceL.position.set(BR - 0.5, 2.1, -0.55); bath.add(sconceL);
const bulbL = new THREE.PointLight(0xffc880, 0, 5, 1.4); bulbL.position.set(-1.25, 2.2, 0.2); body.add(bulbL);
const belL = new THREE.PointLight(0xffc880, 0, 4, 1.4); belL.position.set(-1.0, -0.6, 0.4); body.add(belL);
const monL = new THREE.PointLight(0x7affb0, 0, 1.6, 1.8); monL.position.set(0.6, 1.05, 0.8); body.add(monL);
const neonL = new THREE.PointLight(0xff7ab8, 0, 2.2, 1.8); neonL.position.set(-0.95, 2.0, HB + 0.4); body.add(neonL);
const specL = new THREE.PointLight(0xfff4e0, 0, 6, 1.2); specL.position.set(-0.6, 2.3, 1.6); body.add(specL); // wet glints on lungs, vessels, gut (STYLE §4 р7)
const lampL = new THREE.PointLight(0xffe8c0, 0, 6, 1.3); lampL.position.set(0, BH - 0.12, 0.4); bath.add(lampL); // the ceiling lamp itself: speculars on tiles, potty, chrome
const allLights = [hemi, key, fill, sconceL, hallL, bulbL, belL, monL, neonL, specL, lampL];
function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); renderer.toneMappingExposure = 1.0; scene.environmentIntensity = 0.35; scene.background = null;
  grade.uniforms.warm.value = 0.7; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  bath.visible = m.startsWith('bath'); body.visible = m.startsWith('body');
  if (m === 'bath_eve') { winM.map = winTexN; winM.color.setRGB(1, 1, 1); hemi.color.set(0xffe6c4); hemi.groundColor.set(0xb08060); hemi.intensity = 1.05; grade.uniforms.warm.value = 0.9;
    key.color.set(0xffdcaa); key.intensity = 2.3; key.position.set(0.4, BH - 0.05, 0.9); key.target.position.set(0.1, 0, -0.1); // the ceiling lamp
    fill.color.set(0x8aa8ff); fill.intensity = 0.45; fill.position.set(0.8, 1.6, -1.6); fill.target.position.set(0, 0.6, 0.5); // night window
    sconceL.intensity = 2.4; hallL.intensity = 4; lampL.intensity = 2.5; hemi.intensity = 0.95; renderer.toneMappingExposure = 1.05; }
  if (m === 'bath_morn') { winM.map = winTexM; winM.color.setRGB(3.2, 3.1, 2.9); hemi.color.set(0xfff2e2); hemi.groundColor.set(0xb09880); hemi.intensity = 1.2;
    key.color.set(0xffe2b0); key.intensity = 2.8; key.position.set(0.8, 2.4, -1.5); key.target.position.set(0, 0, 0.6); // morning sun through the window
    fill.color.set(0xffcf9c); fill.intensity = 1.0; fill.position.set(-1.5, 1.5, 2.4); fill.target.position.set(0, 0.6, 0); hallL.intensity = 1.5; lampL.intensity = 3; grade.uniforms.warm.value = 0.9; }
  if (m === 'body' || m === 'body_morn') { const mo = m === 'body_morn';
    hemi.color.set(mo ? 0xfff0e8 : 0xffe4e0); hemi.groundColor.set(0xc87a7a); hemi.intensity = mo ? 1.25 : 1.05;
    key.color.set(mo ? 0xfff0d0 : 0xffd8b0); key.intensity = mo ? 2.6 : 2.1; key.position.set(XB - 1.2, 3.4, 3.2); key.target.position.set(XB, 0.4, -0.4); // light through the cut, from the bathroom lamp
    fill.color.set(0xb0a0ff); fill.intensity = 0.4; fill.position.set(XB + 2, 1.5, 1.5); fill.target.position.set(XB, 0.8, -0.3);
    bulbL.intensity = 2.2; belL.intensity = 2.4; monL.intensity = 0.8; specL.intensity = 6; renderer.toneMappingExposure = mo ? 1.12 : 1.05; }
  key.target.updateMatrixWorld(); fill.target.updateMatrixWorld();
}
const MOOD = id => id[0] === 'A' || id[0] === 'C' || id[0] === 'E' ? 'bath_eve' : id[0] === 'F' ? 'bath_morn' : id[0] === 'G' ? 'body_morn' : 'body';

// ---------- camera (eye level or above; STYLE §5.1) ----------
let rollAmp = 0.025;
function cam(from, to, tgtFrom, tgtTo, t, fov = 56, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2)); setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0011 * ap * Math.min(1.4, 2.4 / Math.max(0.6, dist)); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const B = (x, y, z) => V(XB + x, y, z); // body-house coordinates
const KIDHEAD = V(POTTY.x, 0.66, POTTY.z);
function kid(o = {}) { taras.at(POTTY.x, KID_Y, POTTY.z - 0.02).set({ legs: 'none', ...o }); taras.contact.visible = false; }
const beat = (n, bpm = 100) => Math.pow(Math.max(0, Math.sin(n / FPS * bpm / 60 * Math.PI)), 8);
let lungK = 0; // 0 relaxed … 1 inflated
function setLungs(k) { lungK = k; lungs.forEach(g => { g.scale.set(1 + 0.32 * k, 1 + 0.12 * k, 1 + 0.25 * k); g.position.x = g.userData.s * (1.0 - 0.3 * k); }); }

// ---------- shots ----------
let marks = [], qpop = 0, focusBoards = [], bathOn = false;
function setupShot(id, n, t) {
  const mood = MOOD(id); applyMood(mood); cards.forEach(c => c.reset()); items.forEach(i => i.reset());
  rollAmp = 0.025; marks = []; qpop = 0; focusBoards = []; setLungs(0); bloom.strength = 0.3; bloom.threshold = 6.0; // HDR glints (×7) must not haze the frame
  heart.set({ expr: 'joy', arms: 'down', beat: beat(n), squeeze: 0 }); drawMonitor(100, n * 9); drawNeon(false); neonSign.visible = true;
  sac.scale.set(1, 1, 1);
  if (mood.startsWith('bath')) { mama.at(DOOR.x + 0.3, 0, DOOR.z).set({ expr: 'smile', arms: 'hips' }); }
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- A: the question ----------------
    case 'A_open': kid({ expr: 'neutral', arms: 'knees' }); mama.group.visible = false;
      cam(V(1.35, 1.6, 2.55), V(1.05, 1.45, 2.15), V(-0.1, 0.75, -0.5), V(0.05, 0.62, -0.2), t, 60); break;
    case 'A_strain': kid({ expr: 'strain', arms: 'fists', flush: clamp01((n - CUE.STRAIN) / 20) }); taras.mesh.position.x = Math.sin(n * 2.3) * 0.004; mama.group.visible = false;
      cam(V(0.62, 0.92, 1.15), V(0.5, 0.86, 0.95), KIDHEAD, KIDHEAD.clone().add(V(0, -0.02, 0)), t, 50); break;
    case 'A_grab': kid({ expr: n < CUE.ASK ? 'terror' : 'worried', arms: 'grip', talk: n >= CUE.ASK && n < 190 ? talk(n) : 0, flush: 0.5 }); mama.group.visible = false;
      cam(V(-0.32, 0.95, 1.05), V(-0.2, 0.88, 0.88), KIDHEAD.clone().add(V(0, -0.06, 0)), KIDHEAD.clone().add(V(0, -0.04, 0)), t, 50); break;
    case 'A_mom': kid({ expr: 'worried', arms: 'grip' }); mama.set({ expr: 'smile', arms: 'hips', talk: n >= CUE.NI && n < CUE.NI + 16 ? talk(n) : 0 });
      cam(V(0.95, 1.62, 1.35), V(0.8, 1.6, 1.25), V(-1.3, 1.4, 1.75), V(-1.35, 1.42, 1.8), t, 54); break;
    case 'A_hold': kid({ expr: 'determined', arms: 'grip' }); mama.set({ expr: 'deadpan' });
      cam(V(0.52, 0.9, 1.05), V(0.42, 0.86, 0.85), KIDHEAD.clone().add(V(0, -0.1, 0)), KIDHEAD.clone().add(V(0, -0.12, 0)), t, 50); break;
    // ---------------- B: inside — the house ----------------
    case 'B_reveal': heart.set({ expr: 'joy', beat: beat(n) });
      cam(B(0.15, 1.2, 7.6), B(0.05, 1.1, 6.5), B(0, 0.05, 0), B(0, 0.3, -0.2), t, 58); setFocus(6.5, 0.3); break;
    case 'B_100': heart.set({ expr: 'joy', beat: beat(n) }); heart.group.scale.setScalar(1 + 0.05 * beat(n)); focusBoards = [{ name: 'монітор 100', corners: () => cornersOf(monitor, 0.29, 0.18) }];
      cam(B(0.45, 1.18, 3.0), B(0.46, 1.12, 2.7), B(0.4, 0.86, 0.0), B(0.42, 0.86, 0.0), t, 56); break;
    case 'B_ribs': heart.set({ expr: 'smug', beat: beat(n) }); focusBoards = n >= CUE.N24 - 6 ? [{ name: 'табличка 24', corners: () => cornersOf(plaqueM, 0.31, 0.155) }] : [];
      cam(B(-0.3, 1.3, 3.55), B(0.0, 1.4, 3.95), B(0, 1.02, 0), B(0, 1.08, 0), t, 58); break;
    case 'B_dia': { const b = Math.abs(Math.sin((n - CUE.DIA) * 0.16)) * (n >= CUE.DIA ? 0.06 : 0); heart.group.position.y = HEART0.y + b; sac.position.y = 0.82 + b * 0.6; heart.set({ expr: b > 0.03 ? 'joy' : 'hope' });
      diaphragm.position.y = 0.02 - b * 0.15;
      cam(B(-0.9, 1.3, 2.05), B(-0.7, 1.18, 1.75), B(0, 0.62, -0.25), B(0, 0.58, -0.25), t, 54); break; }
    case 'B_ropes': heart.set({ expr: 'relief', arms: 'up' }); heart.group.position.y = HEART0.y + Math.sin(n * 0.12) * 0.015;
      cam(B(0.95, 1.5, 2.05), B(0.4, 1.8, 1.6), B(0.05, 0.72, -0.35), B(-0.1, 0.85, -0.35), t, 60); break;
    case 'B_gut': cam(B(0.25, -0.55, 2.7), B(0.15, -0.85, 2.25), B(0, -1.7, -0.6), B(0.7, -0.55, -0.2), t, 58); break;
    // ---------------- C: the hinge ----------------
    case 'C_q': kid({ expr: 'strain', arms: 'fists', flush: 1 }); taras.mesh.position.x = Math.sin(n * 2.7) * 0.006; mama.group.visible = false; qpop = n >= CUE.QM ? clamp01((n - CUE.QM) / 6) : 0;
      cam(V(0.66, 0.9, 1.1), V(0.54, 0.86, 0.95), KIDHEAD.clone().add(V(0, -0.08, 0)), KIDHEAD.clone().add(V(0, -0.08, 0)), t, 50); break;
    case 'C_puff': kid({ expr: n < CUE.PUFF ? 'hope' : 'puff', arms: 'fists', flush: n < CUE.PUFF ? 0.6 : 0.9 }); taras.group.scale.setScalar(0.62 * (1 + (n >= CUE.PUFF ? 0.03 : 0))); mama.group.visible = false;
      cam(V(0.44, 0.9, 0.98), V(0.38, 0.88, 0.85), KIDHEAD.clone().add(V(0, -0.16, 0)), KIDHEAD.clone().add(V(0, -0.16, 0)), t, 50); setFocus(0.8, 0.6); break;
    // ---------------- D: Valsalva ----------------
    case 'D_lungs': { const k = smooth((n - CUE.LUNGS) / 40); setLungs(k); const sq = smooth((n - CUE.SQUEEZE) / 14) * 0.8; heart.set({ expr: sq > 0.3 ? 'press' : 'worried', squeeze: sq, beat: beat(n) }); sac.scale.set(1 - 0.2 * sq, 1, 1);
      cam(B(0.0, 1.15, 2.2), B(0.0, 1.05, 1.7), B(0, 0.78, -0.35), B(0, 0.76, -0.35), t, 56); break; }
    case 'D_name': setLungs(1); heart.set({ expr: 'press', squeeze: 0.8 }); drawNeon(n >= CUE.NAME); neonL.intensity = n >= CUE.NAME ? 1.6 : 0; focusBoards = [{ name: 'неон Вальсальва', corners: () => cornersOf(neonSign, 0.625, 0.185) }];
      cam(B(-0.9, 2.0, 1.25), B(-0.95, 2.02, 1.0), B(-0.95, 1.96, HB), B(-0.95, 1.98, HB), t, 54); break;
    case 'D_slow': { setLungs(1); heart.set({ expr: 'sleepy', squeeze: 0.8, beat: beat(n, 70) }); drawNeon(true); neonL.intensity = 1.6; const bpm = Math.round(lerp(100, 70, smooth((n - CUE.SLOW) / 20))); drawMonitor(bpm, n * 6);
      focusBoards = [{ name: 'монітор', corners: () => cornersOf(monitor, 0.29, 0.18) }];
      cam(B(0.3, 1.2, 2.0), B(0.34, 1.18, 1.85), B(0.6, 0.98, 0.45), B(0.62, 0.98, 0.45), t, 54); break; }
    case 'D_hug': { const k = 1 - 0.4 * smooth((n - 1255) / 30); setLungs(k); heart.set({ expr: n >= CUE.HUG - 10 ? 'joy' : 'hope', squeeze: 0.5 * k, arms: n >= CUE.HUG - 10 ? 'hug' : 'down', beat: beat(n, 75) }); drawNeon(true); neonL.intensity = 1.2; drawMonitor(72, n * 6);
      cam(B(0.12, 1.2, 1.5), B(0.0, 1.12, 1.18), B(0, 0.7, -0.35), B(0, 0.7, -0.35), t, 54); setFocus(1.4, 0.8); break; }
    // ---------------- E: water and apples ----------------
    case 'E_water': kid({ expr: n < CUE.WATER ? 'neutral' : 'smile', arms: 'knees' }); mama.at(-0.55, 0, 0.75).set({ expr: 'smile', arms: n >= CUE.WATER - 8 ? 'glassApple' : 'hips' });
      cam(V(0.85, 1.5, 2.65), V(0.7, 1.45, 2.35), V(-0.2, 0.88, 0.4), V(-0.18, 0.86, 0.42), t, 56); break;
    // ---------------- F: next morning ----------------
    case 'F_calm': { kid({ expr: n < CUE.FREE ? 'relief' : 'smile', arms: n < CUE.FREE - 3 ? 'knees' : 'stretch' }); mama.group.visible = false;
      // р8: один дубль із двома ритмами — наїзд на спокійне обличчя, потім відступ угору, що відкриває «руки вільні» (план не довший за 4 с без зміни композиції)
      const s = move(t), bz = (a, m, c) => V(0, 0, 0).addScaledVector(a, (1 - s) * (1 - s)).addScaledVector(m, 2 * s * (1 - s)).addScaledVector(c, s * s);
      const p = bz(V(-0.65, 0.95, 1.35), V(-0.28, 0.84, 0.9), V(-0.5, 1.2, 1.65));
      const q = bz(KIDHEAD.clone().add(V(0, -0.12, 0)), KIDHEAD.clone().add(V(0, -0.08, 0)), KIDHEAD.clone().add(V(0, 0.02, 0)));
      camera.position.copy(p); camera.lookAt(q); camera.fov = 52; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin((t - 0.5) * 2.2)); setFocus(p.distanceTo(q)); break; }
    case 'F_mom': kid({ expr: 'smile', arms: 'knees' }); mama.set({ expr: n >= CUE.MOMSMILE ? 'happy' : 'smile', arms: 'hips' });
      cam(V(0.85, 1.65, 1.55), V(0.7, 1.62, 1.4), V(-1.3, 1.42, 1.8), V(-1.32, 1.42, 1.82), t, 52); break;
    // ---------------- G: the wave ----------------
    case 'G_wave': heart.set({ expr: 'joy', arms: n >= CUE.WAVE - 6 && Math.floor((n - CUE.WAVE) / 7) % 2 === 0 ? 'wave' : n >= CUE.WAVE - 6 ? 'up' : 'down', beat: beat(n, 72) });
      cam(B(0.22, 1.25, 2.2), B(0.0, 1.12, 1.45), B(0, 0.72, -0.35), B(0, 0.7, -0.35), t, 56); setFocus(1.6, 0.7); break;
  }
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}
function cornersOf(obj, hw, hh) { return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => obj.localToWorld(V(x, y, 0.01))); }

// ---------- 2D overlays ----------
function overlays(ctx, id, n) {
  if (qpop > 0) { const s = 0.6 + 0.4 * qpop + Math.sin(n * 0.4) * 0.03; ctx.save(); ctx.translate(W * 0.74, H * 0.22); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.16}px Inter`; ctx.lineWidth = H * 0.014; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 0); ctx.restore(); }
}

// ---------- living camera (STYLE §5.6; code from style/live_camera.js) ----------
const TAKE_CUTS = new Set(TAKE_STARTS);
const GLIDE = 20;
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { camera.position.x += 0.008 * Math.sin(n * 0.031) + 0.003 * Math.sin(n * 0.083 + 1.3); camera.position.y += 0.005 * Math.sin(n * 0.027 + 0.7) + 0.0025 * Math.sin(n * 0.071); }
let gliding = false;
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0)); gliding = !!from;
  if (from) { const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const lift = Math.min(0.35, from.p.distanceTo(to.p) * 0.2) * Math.sin(Math.PI * k2);
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y += lift;
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
    cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); }); items.forEach(it => { if (it.group.visible) it.face(camera.position); }); }
  handheld(n);
  composer.render();
}

// ---------- frame guards (STYLE §14.3; code from style/guards.js) ----------
const _v = new THREE.Vector3();
function toScreen(p) { _v.copy(p).project(camera); return { x: (_v.x + 1) / 2, y: (1 - _v.y) / 2, z: _v.z }; }
const SUB_BAND = { y0: 0.62, y1: 0.78, x0: 0.18, x1: 0.82 };
function visibleHeads() { const hs = []; if (bath.visible) for (const h of HEADS_BATH) { const c = h.name === 'мама' ? mama : taras; if (c.group.visible) hs.push(h); } if (body.visible) hs.push({ name: 'серце', pos: HEART_FACE, r: 0.3 }); return hs; }
function guardFaces(n, heads, hasSub) { if (!hasSub) return;
  for (const h of heads) { const c = toScreen(h.pos()); if (c.z > 1 || c.x < 0 || c.x > 1) continue; const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr2 = Math.abs(c.y - e.y);
    if (c.y + rr2 * 0.6 > SUB_BAND.y0 && c.y - rr2 * 0.6 < SUB_BAND.y1 && c.x > SUB_BAND.x0 && c.x < SUB_BAND.x1) console.warn(`GUARD face-under-sub f=${n} ${h.name} y=${c.y.toFixed(2)}`); } }
function guardBoards(n, boards) { for (const b of boards) { const cs = b.corners().map(toScreen); if (cs.every(c => c.z > 1)) continue;
  if (cs.some(c => c.x < 0.05 || c.x > 0.95 || c.y < 0.04 || c.y > 0.96)) console.warn(`GUARD board-cut f=${n} ${b.name} ` + cs.map(c => `(${c.x.toFixed(2)},${c.y.toFixed(2)})`).join(' ')); } }
function lab(r, g, b) { const f = c => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; }; const R = f(r), G = f(g), Bb = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * Bb) / 0.9505, Y = 0.2126 * R + 0.7152 * G + 0.0722 * Bb, Z = (0.0193 * R + 0.1192 * G + 0.9505 * Bb) / 1.089; const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]; }
function guardHeadTone(n, ctx) { if (!bath.visible) return; for (const h of HEADS_BATH) { const c = h.name === 'мама' ? mama : taras; if (!c.group.visible) continue;
    const p = toScreen(h.pos()); if (p.z > 1 || p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95) continue;
    const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr = Math.abs(p.y - e.y) * H, ss = []; // р8: кільце 0.45 r, без білків і контурів, медіана
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, px = ctx.getImageData(Math.round(p.x * W + Math.cos(a) * rr * 0.45) - 1, Math.round(p.y * H + Math.sin(a) * rr * 0.45) - 1, 3, 3).data;
      let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const s = lab(r / 9, g / 9, b / 9); if (s[0] >= 30 && s[0] <= 92) ss.push(s[2]); }
    if (ss.length < 3) continue; ss.sort((a, b) => a - b); const Bb = ss[ss.length >> 1]; if (Bb < 8) console.warn(`GUARD head-cold f=${n} ${h.name} b=${Bb.toFixed(0)}`); } }

// ---------- render ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const octx = out.getContext('2d', { willReadFrequently: true });
function drawSub(n) {
  const s = SUBS.find(x => n >= x.f0 && n <= x.f1); if (!s) return false;
  const age = n - s.f0, pop = age < 4 ? 1.12 - age * 0.03 : 1, fs = Math.round(H * 0.032 * pop);
  octx.save(); octx.font = `900 ${fs}px Inter`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
  octx.lineJoin = 'round'; octx.lineWidth = fs * 0.24; octx.strokeStyle = '#000';
  octx.shadowColor = 'rgba(0,0,0,0.55)'; octx.shadowBlur = fs * 0.25; octx.shadowOffsetY = fs * 0.06;
  const y = H * 0.70; octx.strokeText(s.text, W / 2, y); octx.shadowColor = 'transparent'; octx.fillStyle = '#fff'; octx.fillText(s.text, W / 2, y);
  octx.restore(); return true;
}
window.renderFrame = (n, { subs = true } = {}) => {
  const s = shotAt(n), d = n - s.f0;
  renderShot(s, n); octx.drawImage(renderer.domElement, 0, 0);
  guardHeadTone(n, octx);
  overlays(octx, s.id, n);
  if (s.lightIn && d < s.lightIn) { octx.fillStyle = `rgba(255,236,236,${1 - smooth(d / s.lightIn)})`; octx.fillRect(0, 0, W, H); }
  if (n > TOTAL - 12) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 12)) / 11) * 0.85})`; octx.fillRect(0, 0, W, H); }
  const hasSub = subs && drawSub(n);
  if (!gliding) { guardFaces(n, visibleHeads(), hasSub); guardBoards(n, focusBoards); } // guards judge settled framings; a glide is travel (STYLE §14.3 р8)
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
