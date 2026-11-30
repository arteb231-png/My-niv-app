// «Кошик» — the scene. Follows style/STYLE.md rev. 4; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, drawSneakers, drawFloorLamp, drawFlamingo, drawBrain, VIKA } from './characters.js';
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


const XR = 100, XD = 200, XO = 300; // room, studio, park (the shop/cart lives at the origin)
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, w, h }; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const INKC = '#2a1d17';

// ---------- flat «goods» cards (same card language as the characters) ----------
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
  set(o) { const q = { ...this.base, ...o }; for (const k of ['talk', 'talk2', 'dust']) if (q[k] !== undefined) q[k] = Math.round(q[k] * 8) / 8;
    const t = itemTex(this.fn, q); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } return this; }
  reset() { this.set({}); this.group.position.copy(this.pos0); this.group.scale.set(1, 1, 1); this.group.visible = true; this.tilt = 0; }
  face(cam) { const p = this.group.getWorldPosition(new THREE.Vector3()); this.mesh.rotation.set(0, Math.atan2(cam.x - p.x, cam.z - p.z), 0); if (this.tilt) this.mesh.rotateZ(this.tilt); }
}

// ======================= THE SHOP: inside the cart =======================
const shop = new THREE.Group(); scene.add(shop);
const shopFloorTex = canvasTex(512, 512, (g, w, h) => { const s = 128; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#d8cdf0' : '#cfeee4'; g.fillRect(x, y, s, s); } fbm(g, w, h, 81, ['#c0b4e0', '#e8f8f2', '#b8dcd0'], 1500, 1, 4); });
mesh(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2), texMat(tile(shopFloorTex, 10, 7), { bumpScale: 0.3, rough: 0.35 }), shop, V(0, 0, 2), { cast: false });
// the web page as a wall: header, tiles, «last chance» banners
const pageWall = canvasTex(2048, 1024, (g, w, h) => {
  g.fillStyle = '#f6f2fc'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a3ad8'; g.fillRect(0, 0, w, 150);
  g.fillStyle = '#ffffff'; g.font = '900 84px Inter'; g.textAlign = 'left'; g.fillText('ШОПОМАНІЯ', 60, 106);
  g.fillStyle = '#ffffff'; rr(g, 760, 40, 820, 72, 36); g.fill(); g.fillStyle = '#b0a8c8'; g.font = '700 40px Inter'; g.fillText('Пошук…', 810, 90);
  const r = rng(82), cols = ['#ffd8e4', '#d8f0ff', '#fff0c0', '#dff6d8', '#efe0ff'];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) { const x = 60 + j * 330, y = 220 + i * 390; g.fillStyle = '#ffffff'; rr(g, x, y, 300, 350, 26); g.fill(); g.fillStyle = cols[(i * 6 + j) % 5]; rr(g, x + 20, y + 20, 260, 200, 18); g.fill();
    g.fillStyle = '#2a1d17'; g.globalAlpha = 0.25; g.beginPath(); g.arc(x + 150, y + 120, 50 + r() * 20, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#c8c0d8'; g.fillRect(x + 20, y + 245, 200, 22); g.fillStyle = '#e83a5a'; g.font = '900 40px Inter'; g.fillText(`${Math.round(199 + r() * 3000)} ₴`, x + 20, y + 318);
    if (r() < 0.5) { g.save(); g.translate(x + 250, y + 40); g.rotate(0.2); g.fillStyle = '#e83a5a'; rr(g, -70, -30, 140, 60, 14); g.fill(); g.fillStyle = '#fff'; g.font = '900 36px Inter'; g.textAlign = 'center'; g.fillText(`−${[30, 50, 70][Math.floor(r() * 3)]}%`, 0, 13); g.restore(); g.textAlign = 'left'; } }
});
const backWall = mesh(new THREE.PlaneGeometry(16, 8), new THREE.MeshStandardMaterial({ map: pageWall, roughness: 0.8, emissive: 0xffffff, emissiveMap: pageWall, emissiveIntensity: 0.05, color: 0xd8d0e0 }), shop, V(0, 3.6, -4.5), { cast: false });
for (const s of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(12, 8), std(0xb8a8d8, { roughness: 0.8 }), shop, V(s * 8, 3.6, 1.5), { cast: false }); m.rotation.y = -s * Math.PI / 2; }
// the cart: a shallow wire basket on legs
const cart = new THREE.Group(); shop.add(cart);
const CB = 0.85, CT = 1.2, CX = 1.75, CZ = 0.8;
const wireTex = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e8ecf0'; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 9, h); g.fillRect(0, i * 64, w, 9); } });
function wirePanel(wd, ht, pos, ry = 0, rx = 0) { const t = tile(wireTex, wd / 0.64, ht / 0.64); const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, ht), new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.75, roughness: 0.3, color: 0xdfe6ee }));
  m.position.copy(pos); m.rotation.set(rx, ry, 0); m.castShadow = true; m.userData.card = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }); cart.add(m); return m; }
wirePanel(2 * CX, 2 * CZ, V(0, CB, 0), 0, -Math.PI / 2);
wirePanel(2 * CX, CT - CB, V(0, (CB + CT) / 2, CZ)); wirePanel(2 * CX, CT - CB, V(0, (CB + CT) / 2, -CZ));
wirePanel(2 * CZ, CT - CB, V(-CX, (CB + CT) / 2, 0), Math.PI / 2); wirePanel(2 * CZ, CT - CB, V(CX, (CB + CT) / 2, 0), Math.PI / 2);
const chrome = std(0xd0d8e0, { metalness: 0.9, roughness: 0.2 }), redPl = std(0xe0303a, { roughness: 0.35 });
for (const z of [-CZ, CZ]) mesh(box(2 * CX + 0.04, 0.04, 0.04), chrome, cart, V(0, CT, z)); for (const x of [-CX, CX]) mesh(box(0.04, 0.04, 2 * CZ + 0.04), chrome, cart, V(x, CT, 0));
for (const [x, z] of [[-CX + 0.1, -CZ + 0.1], [CX - 0.1, -CZ + 0.1], [-CX + 0.1, CZ - 0.1], [CX - 0.1, CZ - 0.1]]) { mesh(box(0.05, CB - 0.12, 0.05), chrome, cart, V(x, (CB + 0.12) / 2, z)); const wh = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 20), std(0x2a2a30, { roughness: 0.6 }), cart, V(x, 0.1, z)); wh.rotation.x = Math.PI / 2; }
mesh(box(0.05, 0.6, 0.05), chrome, cart, V(CX + 0.25, CT + 0.15, -CZ + 0.15)).rotation.z = -0.5; mesh(box(0.05, 0.6, 0.05), chrome, cart, V(CX + 0.25, CT + 0.15, CZ - 0.15)).rotation.z = -0.5;
mesh(new THREE.CylinderGeometry(0.06, 0.06, 2 * CZ, 16), redPl, cart, V(CX + 0.4, CT + 0.4, 0)).rotation.x = Math.PI / 2; // the red handle
// the goods
const sneakers = new Item(drawSneakers, 1.6, 1.2, cart, V(-0.85, CB, 0.15), { expr: 'neutral' });
const floorLamp = new Item(drawFloorLamp, 0.55, 1.65, cart, V(0.15, CB, -0.35), { expr: 'sleepy' });
const flamingo = new Item(drawFlamingo, 1.25, 1.25, cart, V(0.95, CB, 0.2), { expr: 'neutral' });
const lampGlow = new THREE.PointLight(0xffd890, 0, 3, 1.6); cart.add(lampGlow); lampGlow.position.set(0.15, CB + 1.3, 0.1);
// cobwebs in the corners (the cart has been forgotten)
const webTex = canvasTex(256, 256, (g, w) => { g.strokeStyle = 'rgba(245,245,250,0.9)'; g.lineWidth = 2.5; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * w); g.stroke(); }
  for (let k = 1; k < 8; k++) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rad = k * 30 + (i % 2) * 6; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
const webMat = new THREE.MeshBasicMaterial({ map: webTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 });
const webs = [[-CX, CT, CZ, 0], [CX, CT, CZ, Math.PI / 2], [-CX, CT, -CZ, 0]].map(([x, y, z, r]) => { const m = mesh(new THREE.PlaneGeometry(0.55, 0.55).translate(0.275, -0.275, 0), webMat, cart, V(x, y + 0.01, z + 0.01), { cast: false }); m.rotation.z = r === 0 ? 0 : 0; if (r) m.scale.x = -1; return m; });
// «only 2 pairs left!» on a pole stuck in the cart
const signD = dyn(512, 300); function drawSign(fade = 0) { const { g, w, h } = signD; g.clearRect(0, 0, w, h); g.fillStyle = fade ? '#e8d890' : '#ffe14a'; rr(g, 10, 10, w - 20, h - 20, 30); g.fill(); g.lineWidth = 14; g.strokeStyle = INKC; g.stroke();
  g.fillStyle = fade ? '#b85a5a' : '#e0242e'; g.textAlign = 'center'; g.font = '900 64px Inter'; g.fillText('ЗАЛИШИЛОСЬ', w / 2, 112); g.font = '900 78px Inter'; g.fillText('ЛИШЕ 2 ПАРИ!', w / 2, 210); signD.t.needsUpdate = true; }
drawSign();
const sign = new THREE.Group(); cart.add(sign); sign.position.set(-1.25, CB, -0.45);
mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.75, 8), std(0x8a6a4a), sign, V(0, 0.87, 0));
const signPlate = new THREE.Group(); sign.add(signPlate); signPlate.position.set(0, 1.7, 0);
mesh(new THREE.PlaneGeometry(1.0, 0.59), new THREE.MeshStandardMaterial({ map: signD.t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xffffff, emissiveMap: signD.t, emissiveIntensity: 0.12 }), signPlate, V(0, 0, 0.03), { cast: true });
const signWeb = mesh(new THREE.PlaneGeometry(0.42, 0.42).translate(0.21, -0.21, 0), webMat, signPlate, V(-0.5, 0.3, 0.05), { cast: false });
// the timer board above the cart
const boardD = dyn(768, 560);
function drawBoard(txt, on = 1) { const { g, w, h } = boardD; g.fillStyle = '#0a0a10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3a48'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.textAlign = 'center'; g.font = '900 62px Inter'; g.fillStyle = on ? '#ffb43a' : '#2a2018'; g.fillText('ЗНИЖКА ЗГОРИТЬ', w / 2, 98); g.fillText('ЧЕРЕЗ', w / 2, 168);
  g.font = '900 230px Inter'; g.fillStyle = '#1c0e10'; g.fillText('88:88', w / 2, 440); if (on) { g.shadowColor = '#ff2a3a'; g.shadowBlur = 30; g.fillStyle = on > 0.5 ? '#ff4250' : '#802028'; g.fillText(txt, w / 2, 440); g.shadowBlur = 0; }
  boardD.t.needsUpdate = true; }
const board = new THREE.Group(); shop.add(board); board.position.set(0, 3.3, -0.6);
mesh(box(1.9, 1.42, 0.12), std(0x1a1a22, { roughness: 0.4, metalness: 0.4 }), board, V(0, 0, -0.07));
const boardMat = new THREE.MeshStandardMaterial({ map: boardD.t, emissive: 0xffffff, emissiveMap: boardD.t, emissiveIntensity: 1.6, roughness: 0.5 });
mesh(new THREE.PlaneGeometry(1.8, 1.3125), boardMat, board, V(0, 0, 0.0), { cast: false });
for (const x of [-0.8, 0.8]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), chrome, board, V(x, 2.2, -0.07));
const boardL = new THREE.PointLight(0xff3a4a, 0, 5, 1.4); board.add(boardL); boardL.position.set(0, -0.6, 0.6);
const timerStr = s => { s = Math.max(0, Math.floor(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ======================= VIKA'S ROOM =======================
const room = new THREE.Group(); scene.add(room); room.position.set(XR, 0, 0);
const rWallTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#f2d4bc'; g.fillRect(0, 0, w, h); fbm(g, w, h, 83, ['#e8c4a8', '#f8e2d0'], 1800, 1, 5); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 10; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } });
const parquet = canvasTex(512, 512, (g, w, h) => { const r = rng(84); for (let y = 0; y < h; y += 32) for (let x = -(y / 32 % 2) * 64; x < w; x += 128) { g.fillStyle = `hsl(${28 + r() * 6},${45 + r() * 10}%,${50 + r() * 10}%)`; g.fillRect(x, y, 127, 31); } g.strokeStyle = 'rgba(70,40,20,0.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
const RRW = 2.6, RRB = -1.8, RRF = 3.2, RRH = 2.7;
mesh(new THREE.PlaneGeometry(2 * RRW, RRF - RRB).rotateX(-Math.PI / 2), texMat(tile(parquet, 3, 3), { bumpScale: 0.5, rough: 0.55 }), room, V(0, 0, (RRF + RRB) / 2), { cast: false });
const rWall = texMat(tile(rWallTex, 5, 2), { bumpScale: 0.4 });
const daySky = paintSky('#5aa0e8', '#9ccaf4', '#e8f2fa', '#ffffff', '#d8e4f0', 85, 14);
{ // back wall with a window cut-out on the left
  const wx0 = -2.1, wx1 = -0.9, wy0 = 1.0, wy1 = 2.25, seg = (x0, x1, y0, y1) => mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), rWall, room, V((x0 + x1) / 2, (y0 + y1) / 2, RRB), { cast: true });
  seg(-RRW, wx0, 0, RRH); seg(wx1, RRW, 0, RRH); seg(wx0, wx1, 0, wy0); seg(wx0, wx1, wy1, RRH);
  const fr = std(0xffffff, { roughness: 0.5 }); for (const [x, y, w, h] of [[(wx0 + wx1) / 2, wy0, wx1 - wx0 + 0.08, 0.06], [(wx0 + wx1) / 2, wy1, wx1 - wx0 + 0.08, 0.06], [(wx0 + wx1) / 2, (wy0 + wy1) / 2, wx1 - wx0, 0.04], [wx0, (wy0 + wy1) / 2, 0.06, wy1 - wy0], [wx1, (wy0 + wy1) / 2, 0.06, wy1 - wy0], [(wx0 + wx1) / 2, (wy0 + wy1) / 2, 0.04, wy1 - wy0]]) mesh(box(w, h, 0.08), fr, room, V(x, y, RRB));
  mesh(box(wx1 - wx0 + 0.3, 0.04, 0.25), fr, room, V((wx0 + wx1) / 2, wy0 - 0.02, RRB + 0.1));
  const sk = mesh(new THREE.PlaneGeometry(6, 3.5), new THREE.MeshBasicMaterial({ map: daySky, toneMapped: false, color: 0xd8e0ea }), room, V(-1.5, 1.6, RRB - 2.5), { cast: false, receive: false }); }
for (const s of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(RRF - RRB, RRH), rWall, room, V(s * RRW, RRH / 2, (RRF + RRB) / 2), { cast: false }); m.rotation.y = -s * Math.PI / 2; }
mesh(new THREE.PlaneGeometry(2 * RRW, RRF - RRB).rotateX(Math.PI / 2), std(0xf6f0ea), room, V(0, RRH, (RRF + RRB) / 2), { cast: false });
// a poster, a plant, a shelf — so it reads as a room
mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshStandardMaterial({ map: canvasTex(256, 352, (g, w, h) => { g.fillStyle = '#2fb3a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(w / 2, h * 0.4, 70, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('ГУЛЯЙ', w / 2, h * 0.82); }), roughness: 0.7 }), room, V(1.6, 1.7, RRB + 0.01), { cast: false });
{ const pot = new THREE.Group(); room.add(pot); pot.position.set(-2.2, 0, -1.4); mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 18), std(0xc8643a), pot, V(0, 0.15, 0)); for (let i = 0; i < 6; i++) { const l = mesh(noisy(new THREE.SphereGeometry(0.16, 10, 8), 0.2, 3), std(0x3a9a4a, { roughness: 0.7 }), pot, V(Math.sin(i) * 0.12, 0.42 + i * 0.07, Math.cos(i * 1.7) * 0.1)); l.scale.set(1, 1.4, 0.6); } }
// standing desk + laptop
const desk = new THREE.Group(); room.add(desk);
const deskWood = texMat(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8d8c0'; g.fillRect(0, 0, w, h); fbm(g, w, h, 86, ['#d8c4a8', '#f4e8d4'], 900, 1, 4); }), { bumpScale: 0.4, rough: 0.5 });
mesh(box(1.5, 0.05, 0.75), deskWood, desk, V(0, 1.0, 0)); for (const x of [-0.68, 0.68]) mesh(box(0.06, 1.0, 0.6), std(0x3a3440, { roughness: 0.5 }), desk, V(x, 0.5, 0));
const mug = mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 16), std(0x8a5ad8, { roughness: 0.4 }), desk, V(-0.5, 1.08, 0.05));
const laptop = new THREE.Group(); desk.add(laptop); laptop.position.set(0.34, 1.025, 0);
const alu = std(0xc8ccd4, { metalness: 0.6, roughness: 0.35 });
mesh(box(0.46, 0.02, 0.32), alu, laptop, V(0, 0.01, 0));
mesh(new THREE.PlaneGeometry(0.4, 0.2).rotateX(-Math.PI / 2).rotateY(Math.PI), std(0x2a2a30, { roughness: 0.6 }), laptop, V(0, 0.021, -0.02), { cast: false });
const lid = new THREE.Group(); laptop.add(lid); lid.position.set(0, 0.02, 0.16);
mesh(box(0.46, 0.3, 0.012), alu, lid, V(0, 0.15, 0));
const screenD = dyn(1024, 640);
const screenMat = new THREE.MeshStandardMaterial({ map: screenD.t, emissive: 0xffffff, emissiveMap: screenD.t, emissiveIntensity: 0.9, roughness: 0.3 });
const screen = mesh(new THREE.PlaneGeometry(0.42, 0.2625), screenMat, lid, V(0, 0.152, -0.0065), { cast: false }); screen.rotation.y = Math.PI;
const screenL = new THREE.PointLight(0xcfe0ff, 0, 2.2, 1.5); room.add(screenL); screenL.position.set(0.3, 1.25, -0.35);
const setLid = k => { lid.rotation.x = lerp(-Math.PI / 2 + 0.03, 0.28, k); };
// the shop page on the screen
const sneakPic = drawSneakers({ expr: 'neutral' });
function hand(g, x, y, s = 1, down = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#ffffff'; g.strokeStyle = INKC; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(-12, 40); g.quadraticCurveTo(-22, 50, -14, 62); g.lineTo(4, 84); g.lineTo(40, 84); g.quadraticCurveTo(52, 70, 50, 48); g.lineTo(50, 34); g.quadraticCurveTo(42, 26, 34, 34); g.quadraticCurveTo(28, 24, 20, 30); g.quadraticCurveTo(14, 22, 8, 28); g.lineTo(8, 0); g.quadraticCurveTo(4, -8, 0, 0); g.closePath(); g.fill(); g.stroke();
  if (down) { g.strokeStyle = '#ffe14a'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const a = -2.2 + i * 0.7; g.beginPath(); g.moveTo(4 + Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(4 + Math.cos(a) * 34, Math.sin(a) * 34); g.stroke(); } } g.restore(); }
function curtains(g, w, h, k) { if (k <= 0) return; for (const s of [0, 1]) { const cw = w / 2 * k, x0 = s ? w - cw : 0; const gr = g.createLinearGradient(x0, 0, x0 + cw, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#8a0e1e' : '#d42a3a'); g.fillStyle = gr; g.fillRect(x0, 0, cw, h); g.fillStyle = '#f2c230'; g.fillRect(x0, h - 30, cw, 14); }
  g.fillStyle = '#6a0a14'; g.fillRect(0, 0, w, 46); g.fillStyle = '#f2c230'; for (let x = 0; x < w; x += 40) { g.beginPath(); g.arc(x + 20, 46, 18, 0, Math.PI); g.fill(); } }
function drawPage(o = {}) {
  const { g, w, h } = screenD; const mode = o.mode || 'shop';
  g.fillStyle = '#3a7ad8'; g.fillRect(0, 0, w, h); // desktop wallpaper
  const wg = g.createLinearGradient(0, 0, w, h); wg.addColorStop(0, '#5ac8e8'); wg.addColorStop(1, '#8a5ad8'); g.fillStyle = wg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; rr(g, 40, 40 + i * 120, 80, 80, 18); g.fill(); }
  if (mode === 'desk') { screenD.t.needsUpdate = true; return; }
  const sc = o.close ? 1 - o.close : 1; if (sc <= 0.02) { screenD.t.needsUpdate = true; return; }
  g.save(); g.translate(w / 2, h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2); g.globalAlpha = Math.min(1, sc * 1.5);
  g.fillStyle = '#e4e0ec'; g.fillRect(0, 0, w, 44); g.fillStyle = '#ffffff'; rr(g, 16, 8, 260, 40, 10); g.fill(); g.fillStyle = '#4a4058'; g.font = '700 22px Inter'; g.textAlign = 'left'; g.fillText('ШОПОМАНІЯ — Кросівки', 30, 36);
  g.fillStyle = '#f6f2fc'; g.fillRect(0, 44, w, h - 44); g.fillStyle = '#6a3ad8'; g.fillRect(0, 44, w, 64); g.fillStyle = '#fff'; g.font = '900 38px Inter'; g.fillText('ШОПОМАНІЯ', 24, 90);
  // cart icon + badge
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(900, 62); g.lineTo(916, 62); g.lineTo(930, 94); g.lineTo(966, 94); g.lineTo(976, 72); g.lineTo(920, 72); g.stroke(); g.fillStyle = '#fff'; for (const x of [934, 962]) { g.beginPath(); g.arc(x, 101, 5, 0, 7); g.fill(); }
  if (o.added) { const s = 1 + 0.4 * Math.max(0, 1 - (o.added - 1)); g.save(); g.translate(984, 64); g.scale(s, s); g.fillStyle = '#e83a5a'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 22px Inter'; g.textAlign = 'center'; g.fillText('1', 0, 8); g.restore(); g.textAlign = 'left'; }
  // product
  g.fillStyle = '#ffffff'; rr(g, 30, 130, 440, 470, 26); g.fill(); g.drawImage(sneakPic, 50, 230, 400, 300);
  g.fillStyle = '#2a1d17'; g.font = '900 40px Inter'; g.fillText('Кросівки «Хмарка»', 500, 180);
  g.fillStyle = '#9a90a8'; g.font = '700 30px Inter'; g.fillText('3999 ₴', 500, 232); g.strokeStyle = '#9a90a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(498, 222); g.lineTo(604, 222); g.stroke();
  g.fillStyle = '#e8243a'; g.font = '900 64px Inter'; g.fillText('2499 ₴', 500, 300);
  if (o.cmp) { // yesterday vs today: the same
    g.save(); g.globalAlpha *= Math.min(1, o.cmp); g.fillStyle = '#ffffff'; rr(g, 500, 320, 490, 270, 22); g.fill(); g.strokeStyle = '#2a1d17'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#5a5068'; g.font = '800 30px Inter'; g.fillText('ВЧОРА', 530, 370); g.fillText('СЬОГОДНІ', 530, 470);
    g.fillStyle = '#2a1d17'; g.font = '900 38px Inter'; g.fillText('2499 ₴ · 59:00', 530, 418); g.fillText(`2499 ₴ · ${o.timer || '59:00'}`, 530, 518);
    if (o.cmp > 1) { g.fillStyle = '#3ab86a'; g.font = '900 90px Inter'; g.fillText('=', 900, 470); } g.restore();
  } else {
    g.fillStyle = '#ffe8ea'; rr(g, 500, 325, 490, 92, 18); g.fill(); g.fillStyle = '#e8243a'; g.font = '800 26px Inter'; g.fillText('Знижка згорить через', 520, 360); g.font = '900 44px Inter'; g.fillText(o.timer || '59:00', 520, 404);
    g.fillStyle = '#ffe14a'; rr(g, 760, 340, 216, 62, 14); g.fill(); g.fillStyle = '#e0242e'; g.font = '900 22px Inter'; g.fillText('Лише 2 пари!', 776, 380);
    const add = mode === 'add', hv = o.hover || 0, pulse = 1 + 0.04 * hv;
    g.save(); g.translate(745, 505); g.scale(pulse, pulse); g.shadowColor = add ? '#ffb43a' : '#3aff8a'; g.shadowBlur = 30 * hv; g.fillStyle = o.click ? '#3ab86a' : add ? '#f28a2a' : '#2fbf6a'; rr(g, -240, -54, 480, 108, 30); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#ffffff'; g.font = '900 50px Inter'; g.textAlign = 'center'; g.fillText(o.click && add ? '✓ ДОДАНО' : add ? 'В КОШИК' : 'КУПИТИ', 0, 18); g.restore(); g.textAlign = 'left';
  }
  if (o.cursor) hand(g, o.cursor[0], o.cursor[1], 1.1, o.click);
  curtains(g, w, h, o.curtain || 0);
  g.restore(); screenD.t.needsUpdate = true;
}
// wall calendar: flips to «tomorrow»
const calD = dyn(256, 320); function drawCal(flip = 0) { const { g, w, h } = calD; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8243a'; g.fillRect(0, 0, w, 80); g.fillStyle = '#fff'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('ЛИСТОПАД', w / 2, 56);
  const day = flip < 0.5 ? ['ПН', '16'] : ['ВТ', '17'], sq = Math.abs(Math.cos(flip * Math.PI)); g.save(); g.translate(w / 2, 200); g.scale(1, Math.max(0.05, sq)); g.fillStyle = '#2a1d17'; g.font = '900 150px Inter'; g.fillText(day[1], 0, 50); g.restore();
  g.fillStyle = '#8a8098'; g.font = '800 36px Inter'; g.fillText(day[0], w / 2, 300); calD.t.needsUpdate = true; }
drawCal(0);
mesh(new THREE.PlaneGeometry(0.42, 0.525), new THREE.MeshStandardMaterial({ map: calD.t, roughness: 0.7 }), room, V(0.55, 1.75, RRB + 0.01), { cast: false });

// ======================= STUDIO: the explanation =======================
const studio = new THREE.Group(); scene.add(studio); studio.position.set(XD, 0, 0);
const gridTex = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a5a'); gr.addColorStop(1, '#4a3a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,170,230,0.4)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 6), roughness: 0.4, metalness: 0.15, color: 0xb0a4c8 }), studio, V(4, 0, 0), { cast: false });
mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 2.4), roughness: 0.8, emissive: 0x30245a, emissiveIntensity: 0.7 }), studio, V(4, 6, -4.2), { cast: false });
function neonSign(lines, col, w, h, pos, parent = studio) { const d = dyn(1024, 256 * lines.length);
  const draw = (on) => { const { g } = d; g.fillStyle = '#05060c'; g.fillRect(0, 0, d.w, d.h); g.textAlign = 'center'; let fs = 92; g.font = `900 ${fs}px Inter`; while (Math.max(...lines.map(l => g.measureText(l).width)) > d.w * 0.92) { fs -= 4; g.font = `900 ${fs}px Inter`; }
    g.shadowColor = on ? col : 'transparent'; g.shadowBlur = on ? 28 : 0; g.fillStyle = on ? '#fff0f6' : '#2e2a34'; lines.forEach((l, i) => g.fillText(l, d.w / 2, 160 + i * 230 - (lines.length - 1) * 20)); g.shadowBlur = 0; d.t.needsUpdate = true; };
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: d.t, emissive: 0xffffff, emissiveMap: d.t, emissiveIntensity: 1.5, roughness: 0.6 }), parent, pos, { cast: false }); draw(true); return { m, draw }; }
const titleNeon = neonSign(['ШТУЧНИЙ', 'ДЕФІЦИТ'], '#ff5ad8', 3.6, 1.8, V(0, 3.6, -4.15));
const neon2 = neonSign(['ЛИШЕ 2 ПАРИ!'], '#ffe14a', 2.4, 0.6, V(0, 3.35, -2.0)), neonH = neonSign(['ОСТАННЯ ГОДИНА'], '#ff3a4a', 2.4, 0.6, V(0, 2.6, -2.0));
const pedMat = std(0x2a2440, { roughness: 0.4, metalness: 0.3 });
mesh(new THREE.CylinderGeometry(0.7, 0.75, 0.45, 32), pedMat, studio, V(0, 0.225, 0));
const brain = new Item(drawBrain, 1.6, 1.4, studio, V(0, 0.45, 0), { expr: 'worried' });
const siren = new THREE.Group(); studio.add(siren); siren.position.set(0, 1.78, 0.05);
mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 20), std(0x3a3a44), siren, V(0, 0, 0));
const sirenMat = new THREE.MeshStandardMaterial({ color: 0xd42a2a, emissive: 0xff2a2a, emissiveIntensity: 0, roughness: 0.3, transparent: true, opacity: 0.92 });
mesh(new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), sirenMat, siren, V(0, 0.03, 0));
const sirenL = new THREE.SpotLight(0xff2a2a, 0, 12, 0.5, 0.5, 1.2); siren.add(sirenL); sirenL.position.set(0, 0.1, 0); const sirenT = new THREE.Object3D(); siren.add(sirenT); sirenL.target = sirenT;
// two gauges: alarm vs logic
function makeGauge(x, name, c1, c2) { const d = dyn(256, 1024); const draw = v => { const { g, w, h } = d; g.clearRect(0, 0, w, h); g.fillStyle = '#10142a'; rr(g, 40, 120, 176, 860, 80); g.fill(); g.lineWidth = 14; g.strokeStyle = '#d8e4ff'; g.stroke();
    const fh = 800 * v; const gr = g.createLinearGradient(0, 950, 0, 150); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; if (fh > 4) { rr(g, 66, 950 - fh, 124, fh, Math.min(54, fh / 2)); g.fill(); }
    g.fillStyle = '#ffffff'; g.font = '900 58px Inter'; g.textAlign = 'center'; g.fillText(`${Math.round(v * 100)}%`, w / 2, 90); d.t.needsUpdate = true; };
  const grp = new THREE.Group(); studio.add(grp); grp.position.set(x, 0, 0.5);
  mesh(new THREE.PlaneGeometry(0.5, 2.0), new THREE.MeshStandardMaterial({ map: d.t, transparent: true, emissive: 0xffffff, emissiveMap: d.t, emissiveIntensity: 1.1, depthWrite: false }), grp, V(0, 1.2, 0), { cast: false });
  const lt = label(name, { bg: c1, fg: '#ffffff' }); mesh(new THREE.PlaneGeometry(1.0, 0.25), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.5 }), grp, V(0, 0.1, 0.01), { cast: false });
  draw(0.1); return { grp, draw }; }
const gAlarm = makeGauge(-1.08, 'ТРИВОГА', '#ff3a4a', '#ffb43a'), gLogic = makeGauge(1.08, 'ЛОГІКА', '#3a7ad8', '#5ad8ff');
// the balance: loss vs gain (at XD+6)
const scaleG = new THREE.Group(); studio.add(scaleG); scaleG.position.set(6, 0, 0);
const brass = std(0xd8a840, { metalness: 0.8, roughness: 0.3 });
mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.12, 32), brass, scaleG, V(0, 0.06, 0)); mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.3, 16), brass, scaleG, V(0, 1.2, 0));
const beam = new THREE.Group(); scaleG.add(beam); beam.position.set(0, 2.3, 0); mesh(box(2.6, 0.07, 0.07), brass, beam, V(0, 0, 0)); mesh(new THREE.SphereGeometry(0.09, 16, 12), brass, beam, V(0, 0, 0));
const pans = [-1, 1].map(s => { const p = new THREE.Group(); scaleG.add(p); mesh(new THREE.CylinderGeometry(0.48, 0.38, 0.08, 32), brass, p, V(0, 0, 0));
  const strings = [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2; const d = V(-Math.cos(a) * 0.36, 1, -Math.sin(a) * 0.36); const m = mesh(new THREE.CylinderGeometry(0.006, 0.006, d.length(), 6), std(0x8a7a5a), p, V(Math.cos(a) * 0.18, 0.5, Math.sin(a) * 0.18)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; });
  const lb = label(s < 0 ? 'ВТРАТА' : 'ЗНАХІДКА', { bg: s < 0 ? '#e8243a' : '#2fbf6a', fg: '#ffffff' }); mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshStandardMaterial({ map: lb, roughness: 0.5 }), p, V(0, -0.16, 0.42), { cast: false }); return p; });
function billTex(txt, col) { return canvasTex(256, 128, (g, w, h) => { g.fillStyle = col; rr(g, 4, 4, w - 8, h - 8, 14); g.fill(); g.lineWidth = 8; g.strokeStyle = INKC; g.stroke(); g.fillStyle = '#ffffff'; g.font = '900 58px Inter'; g.textAlign = 'center'; g.fillText(txt, w / 2, 86); }); }
const lossBill = mesh(box(0.62, 0.05, 0.32), [std(0xc81e2e), std(0xc81e2e), new THREE.MeshStandardMaterial({ map: billTex('−100 ₴', '#e8243a') }), std(0xc81e2e), std(0xc81e2e), std(0xc81e2e)], pans[0], V(0, 0.07, 0));
const gainBills = [0, 1].map(i => mesh(box(0.62, 0.05, 0.32), [std(0x23a050), std(0x23a050), new THREE.MeshStandardMaterial({ map: billTex('+100 ₴', '#2fbf6a') }), std(0x23a050), std(0x23a050), std(0x23a050)], pans[1], V(0, 0.07 + i * 0.06, 0)));
function setScale(a) { beam.rotation.z = a; pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(s * 1.25 * Math.cos(a), 2.3 + s * 1.25 * Math.sin(a) - 1.0, 0); }); }
setScale(0);
const vikaStudio = V(-4.2, 0, 0.4); // the relief shot spot

// ======================= PARK: the walk =======================
const park = new THREE.Group(); scene.add(park); park.position.set(XO, 0, 0);
const grassTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6ab84a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 87, ['#4a9a3a', '#8ad05a', '#5aa846'], 6000, 1, 4); });
mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), texMat(tile(grassTex, 14, 10), { bumpScale: 0.8, rough: 0.95 }), park, V(0, 0, 0), { cast: false });
mesh(new THREE.PlaneGeometry(60, 1.4).rotateX(-Math.PI / 2), texMat(canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e8d8b8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 88, ['#d4c098', '#f4e8d0', '#c0ac88'], 900, 1, 3); }), { bumpScale: 0.5, rough: 0.9 }), park, V(0, 0.005, 0), { cast: false });
const parkSky = mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ map: daySky, toneMapped: false, color: 0xe0e8f0 }), park, V(0, 10, -18), { cast: false, receive: false });
{ const r = rng(89); for (let i = 0; i < 22; i++) { const x = -14 + i * 1.3 + r() * 0.6, z = -(2.0 + r() * 5); const t = new THREE.Group(); park.add(t); t.position.set(x, 0, z);
  mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 10), std(0x7a5232, { roughness: 0.9 }), t, V(0, 0.7, 0)); const c = mesh(noisy(new THREE.IcosahedronGeometry(0.8 + r() * 0.4, 3), 0.12, 2), std([0x3a9a4a, 0x4aa84a, 0x2f8a46][i % 3], { roughness: 0.85 }), t, V(0, 1.9 + r() * 0.3, 0)); c.scale.y = 1.15; } }

// ---------- cast ----------
const vika = new Card(VIKA, scene); vika.scale0 = 0.8;
const VIKA_AT = V(XR - 0.12, 0, -0.62);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xfff4fa, 0xc8b8e0, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2e0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); scene.add(sun, sun.target);
const faceL = new THREE.PointLight(0xffd8c0, 0, 3, 1.5); scene.add(faceL);
const stKey = new THREE.SpotLight(0xf0e0ff, 0, 16, 0.7, 0.6, 1.2); stKey.castShadow = true; stKey.shadow.mapSize.set(2048, 2048); scene.add(stKey, stKey.target);
const allLights = [hemi, sun, faceL, stKey, boardL, lampGlow, screenL, sirenL];
function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); renderer.toneMappingExposure = 1.0; scene.environmentIntensity = 0.3;
  grade.uniforms.warm.value = 0.4; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  shop.visible = m === 'shop'; room.visible = m === 'room'; studio.visible = m === 'studio'; park.visible = m === 'park';
  if (m === 'shop') { hemi.color.set(0xfff4fa); hemi.groundColor.set(0x8a78b0); hemi.intensity = 0.75; sun.color.set(0xfff4e8); sun.intensity = 1.8; renderer.toneMappingExposure = 0.9; sun.position.set(4, 8, 6); sun.target.position.set(0, 1, 0); scene.environmentIntensity = 0.3; }
  if (m === 'room') { hemi.color.set(0xfff0e0); hemi.groundColor.set(0x8a6a58); hemi.intensity = 0.95; sun.color.set(0xffe8c8); sun.intensity = 2.2; sun.position.set(XR - 3, 5, 4); sun.target.position.set(XR, 1, -0.5); grade.uniforms.warm.value = 0.7; }
  if (m === 'studio') { hemi.color.set(0x7a5aa8); hemi.groundColor.set(0x1a1626); hemi.intensity = 1.5; stKey.intensity = 60; scene.environmentIntensity = 0.2; grade.uniforms.warm.value = 0.5; }
  if (m === 'park') { hemi.color.set(0xcfe8ff); hemi.groundColor.set(0x5a8a3a); hemi.intensity = 1.0; sun.color.set(0xfff0d8); sun.intensity = 2.6; sun.position.set(XO - 4, 8, 5); sun.target.position.set(XO, 0, 0); grade.uniforms.warm.value = 0.6; }
}
const MOOD = id => id[0] === 'C' ? 'shop' : id[0] === 'D' ? 'studio' : id[0] === 'O' ? 'park' : 'room';

// ---------- camera (eye level or slightly above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2)); setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0013 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const S2 = (x, y, z) => V(XD + x, y, z), R2 = (x, y, z) => V(XR + x, y, z), O2 = (x, y, z) => V(XO + x, y, z);
const bounce = (n, f, d = 12) => { if (n < f) return 1; const u = (n - f) / d; return u >= 1 ? 0 : Math.abs(Math.cos(u * Math.PI * 1.5)) * (1 - u) * 0.35; }; // 1 = still up, then small hops
const drop = (n, f, h, d = 8) => n < f ? h : n < f + d ? h * (1 - Math.pow((n - f) / d, 2)) : bounce(n, f + d, 12) * h * 0.12;
const flick = (n, f, len = 8) => n < f ? 0 : n >= f + len ? 1 : ((n - f) % 3 === 0 ? 0 : 1); // a neon / LED coming alive
const SCREEN_C = () => lid.localToWorld(V(0, 0.152, -0.02));
function screenCU(t, a = 0, push = 0.06, fov = 42, px = 745, py = 420) { // over the keyboard, square to the screen, aimed at a page region
  const c = lid.localToWorld(V(-(px / 1024 - 0.5) * 0.42, 0.152 - (py / 640 - 0.5) * 0.2625, -0.0065)); const nrm = V(0, 0, -1).applyQuaternion(lid.getWorldQuaternion(new THREE.Quaternion()));
  const from = c.clone().addScaledVector(nrm, 0.52).add(V(a, 0.03, 0)), to = c.clone().addScaledVector(nrm, 0.52 - push).add(V(a * 0.5, 0.01, 0));
  cam(from, to, c, c.clone().add(V(0, 0.003, 0)), t, fov, 0.012); setFocus(0.5, 0.5);
}

// ---------- shots ----------
let heart = null; // world point for the beating-heart overlay
function setupShot(id, n, t) {
  applyMood(MOOD(id)); cards.forEach(c => c.reset()); items.forEach(i => i.reset());
  rollAmp = 0.03; heart = null; const tt = n / FPS; bloom.strength = id[0] === 'D' ? 0.22 : 0.3;
  // shop defaults
  drawBoard('59:00', 0); boardMat.emissiveIntensity = 2.4; webs.forEach(w => { w.visible = true; w.scale.setScalar(1); }); signWeb.visible = false; drawSign(0);
  sign.visible = true; signPlate.position.y = 1.7; signPlate.rotation.z = 0; board.visible = true;
  sneakers.set({ expr: 'neutral', dust: 0.6 }); floorLamp.set({ expr: 'sleepy', dust: 0.6 }); flamingo.set({ expr: 'neutral', dust: 0.5 });
  // room defaults
  setLid(1); drawPage({ mode: 'shop', timer: '59:00' }); screenMat.emissiveIntensity = 0.9; drawCal(0);
  // studio defaults
  titleNeon.draw(true); titleNeon.m.visible = true; neon2.m.visible = neonH.m.visible = false; gAlarm.grp.visible = gLogic.grp.visible = false; sirenMat.emissiveIntensity = 0; brain.set({ expr: 'worried' });
  lossBill.visible = false; gainBills[1].visible = false; setScale(0); stKey.position.copy(S2(1.5, 5.5, 4.5)); stKey.target.position.copy(S2(0, 0.8, 0));
  const boardOn = (txt, on = 1) => { drawBoard(txt, on); boardL.intensity = on ? 2.2 * on : 0; };
  const cdown = f0 => timerStr(3540 - (n - f0) / FPS);
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'R_add': { grade.uniforms.mem.value = 0.65; // two years ago: the click
      const k = smooth((n - 4) / (CUE.CLICK - 6)); const cur = [lerp(560, 760, k) + Math.sin(n * 0.3) * 4, lerp(600, 520, k)];
      drawPage({ mode: 'add', timer: '59:00', cursor: cur, hover: k > 0.85 ? 1 : 0, click: n >= CUE.CLICK && n < CUE.CLICK + 30 ? 1 : 0, added: n >= CUE.CLICK + 2 ? 1 + Math.min(1, (n - CUE.CLICK - 2) / 6) : 0 });
      screenCU(t, -0.03, 0.08, 42, 720, 430); break; }
    case 'C_sneak': floorLamp.group.visible = flamingo.group.visible = false; webs.forEach(w => (w.visible = false)); sign.visible = false; board.visible = false;
      sneakers.group.position.y = CB + drop(n, CUE.DROP, 2.4); sneakers.set({ expr: n < CUE.DROP + 12 ? 'terror' : 'worried', dust: 0 });
      cam(V(-0.3, 1.95, 3.3), V(-0.5, 1.88, 2.9), V(-0.7, 1.45, 0), V(-0.75, 1.35, 0), t, 58); break;
    case 'C_forgot': { floorLamp.group.visible = flamingo.group.visible = false; sign.visible = false; board.visible = false; const k = smooth(t * 1.2);
      webs.forEach(w => w.scale.setScalar(0.05 + 0.95 * k)); sneakers.set({ expr: t < 0.35 ? 'neutral' : 'sleepy', dust: k * 0.6 });
      cam(V(-0.75, 1.8, 2.3), V(-0.82, 1.72, 1.85), V(-0.85, 1.3, 0.15), V(-0.85, 1.28, 0.15), t, 56); break; }
    case 'C_live': flamingo.group.visible = false; sign.visible = false; board.visible = false;
      floorLamp.set({ expr: n < CUE.LAMP ? 'sleepy' : 'neutral', on: n >= CUE.LAMP ? 1 : 0 }); lampGlow.intensity = n >= CUE.LAMP ? 1.2 : 0;
      cam(V(-0.9, 1.85, 2.7), V(0.35, 1.9, 2.6), V(-0.6, 1.4, 0), V(0.15, 1.75, -0.3), t, 58); break;
    case 'C_flam': { sign.visible = false; board.visible = false; floorLamp.set({ on: 1, expr: 'neutral' }); lampGlow.intensity = 1.2;
      const u = n - CUE.FLAM, s = u < 0 ? 0.12 : 1 - 0.88 * Math.exp(-u / 4) * Math.cos(u * 0.55); flamingo.group.scale.set(lerp(0.6, 1, Math.min(1, s)), s, 1);
      flamingo.set({ expr: u < 10 ? 'worried' : 'neutral' });
      cam(V(1.35, 2.0, 2.5), V(1.15, 1.92, 2.15), V(0.8, 1.55, 0.2), V(0.78, 1.5, 0.2), t, 56); break; }
    // ---------------- every morning ----------------
    case 'C_morning': { const on = flick(n, CUE.BOARD); boardOn('59:00', on); sign.visible = false;
      const awake = n >= CUE.BOARD + 6; sneakers.set({ expr: awake ? 'worried' : 'sleepy' }); floorLamp.set({ expr: awake ? 'terror' : 'sleepy' }); flamingo.set({ expr: awake ? 'worried' : 'sleepy' });
      cam(V(0.0, 2.35, 5.7), V(0.15, 2.25, 5.0), V(0, 2.0, -0.4), V(0.05, 1.95, -0.4), t, 60); break; }
    case 'C_timerCU': boardOn(cdown(CUE.BOARD + 8)); sign.visible = false;
      cam(V(0.35, 3.25, 2.4), V(0.15, 3.3, 2.0), V(0, 3.3, -0.6), V(0, 3.3, -0.6), t, 60, 0.015); break;
    case 'C_sign': { boardOn(cdown(CUE.BOARD + 8)); const u = n - CUE.SIGN; sign.visible = u >= 0; signPlate.position.y = 1.7 + drop(n, CUE.SIGN, 1.6, 7); signPlate.rotation.z = u > 7 ? 0.22 * Math.exp(-(u - 7) / 14) * Math.sin((u - 7) * 0.45) : 0;
      sneakers.set({ expr: u < 4 ? 'neutral' : 'worried' });
      cam(V(-0.4, 2.3, 2.8), V(-0.75, 2.22, 2.35), V(-1.0, 1.85, -0.2), V(-1.05, 1.9, -0.2), t, 58); break; }
    // ---------------- Vika at the laptop ----------------
    case 'R_open': { const k = smooth((n - CUE.OPEN) / 14); setLid(k); screenMat.emissiveIntensity = 0.9 * k; screenL.intensity = 0.9 * k; drawPage({ mode: 'shop', timer: cdown(CUE.BOARD + 8) });
      vika.at(...VIKA_AT.toArray()).set({ arms: 'press', expr: n < CUE.OPEN + 10 ? 'neutral' : 'worried' });
      cam(R2(-0.55, 1.55, 2.3), R2(-0.42, 1.5, 1.95), R2(0, 1.15, -0.5), R2(0, 1.18, -0.5), t, 54); break; }
    case 'R_heart': drawPage({ mode: 'shop', timer: cdown(CUE.BOARD + 8) }); screenL.intensity = 0.9;
      vika.at(...VIKA_AT.toArray()).set({ arms: 'oath', expr: 'worried' }); heart = R2(-0.06, 0.98, -0.6);
      faceL.intensity = 0.4; faceL.color.set(0xcfe0ff); faceL.position.copy(R2(0.1, 1.4, -0.2));
      cam(R2(-0.45, 1.47, 0.75), R2(-0.38, 1.44, 0.5), R2(-0.12, 1.22, -0.62), R2(-0.12, 1.22, -0.62), t, 48); setFocus(1.2, 0.8); break;
    case 'R_finger': { const hv = 0.5 + 0.5 * Math.sin(n * 0.5); drawPage({ mode: 'shop', timer: cdown(CUE.BOARD + 8), cursor: [700 + Math.sin(n * 0.7) * 10 + (n - 484) * 0.4, 470 + Math.sin(n * 1.1) * 6], hover: hv });
      screenCU(t, 0.03, 0.07, 42, 760, 440); break; }
    case 'R_close': { const k = clamp01((n - CUE.CLOSE) / 8); drawPage({ mode: k >= 1 ? 'desk' : 'shop', timer: cdown(CUE.BOARD + 8), close: k }); screenL.intensity = 0.9;
      vika.at(...VIKA_AT.toArray()).set({ arms: n < CUE.CLOSE + 4 ? 'press' : 'down', expr: n < CUE.CLOSE + 6 ? 'worried' : 'relief' });
      cam(R2(-0.65, 1.52, 1.95), R2(-0.48, 1.48, 1.6), R2(0, 1.2, -0.4), R2(0, 1.22, -0.45), t, 52); break; }
    // ---------------- zero… and again ----------------
    case 'C_zero': { const s = Math.max(0, 5 * (CUE.ZERO - n) / 24); boardOn(timerStr(Math.ceil(s)), n < CUE.ZERO ? 1 : (Math.floor((n - CUE.ZERO) / 8) % 2 ? 0.35 : 1));
      const e = n < CUE.ZERO ? 'worried' : 'hope'; sneakers.set({ expr: e }); floorLamp.set({ expr: e }); flamingo.set({ expr: e });
      cam(V(0.25, 2.45, 3.7), V(0.05, 2.5, 3.3), V(0, 2.4, -0.5), V(0, 2.45, -0.5), t, 60); break; }
    case 'C_restart': { const on = n < CUE.RESTART ? 0.35 : flick(n, CUE.RESTART); boardOn(n < CUE.RESTART + 8 ? '00:00' : '59:00', on);
      const e = n < CUE.RESTART + 8 ? 'hope' : 'sleepy'; sneakers.set({ expr: e }); floorLamp.set({ expr: e }); flamingo.set({ expr: e });
      cam(V(0.55, 2.05, 3.9), V(0.3, 2.12, 3.45), V(0, 2.2, -0.3), V(0, 2.25, -0.3), t, 60); break; }
    case 'C_restartCU': boardOn(cdown(CUE.RESTART + 8));
      cam(V(-0.45, 3.2, 2.3), V(-0.22, 3.3, 1.95), V(0, 3.3, -0.6), V(0, 3.3, -0.6), t, 60, 0.015); break;
    case 'C_whisper': boardOn(cdown(CUE.RESTART + 8)); { const sp = n >= 790 && n < 826;
      sneakers.set({ expr: n < 776 ? 'sleepy' : 'whisper', talk: sp ? talk(n) : 0, expr2: 'sleepy' }); flamingo.set({ expr: n < 776 ? 'sleepy' : 'whisper' }); floorLamp.set({ expr: 'sleepy' });
      sneakers.tilt = n >= 776 ? -0.06 : 0; flamingo.tilt = n >= 776 ? 0.05 : 0;
      cam(V(0.05, 1.9, 2.45), V(0.08, 1.84, 2.1), V(-0.05, 1.5, 0.1), V(-0.05, 1.48, 0.1), t, 56); } break;
    case 'C_spring': boardOn(cdown(CUE.RESTART + 8)); drawSign(1); signWeb.visible = true;
      cam(V(-0.85, 2.62, 1.5), V(-1.05, 2.6, 1.15), V(-1.25, 2.55, -0.45), V(-1.25, 2.55, -0.45), t, 50); setFocus(1.6, 0.8); break;
    // ---------------- the pivot ----------------
    case 'X_q': drawPage({ mode: 'desk' }); screenL.intensity = 0.9;
      vika.at(...VIKA_AT.toArray()).set({ arms: 'oath', expr: n < 935 ? 'worried' : 'listen' }); heart = R2(-0.06, 0.98, -0.6);
      faceL.intensity = 0.4; faceL.color.set(0xcfe0ff); faceL.position.copy(R2(-0.1, 1.4, -0.2));
      cam(R2(0.1, 1.46, 0.7), R2(0.02, 1.43, 0.45), R2(-0.12, 1.24, -0.62), R2(-0.12, 1.24, -0.62), t, 48); setFocus(1.2, 0.8); break;
    // ---------------- the explanation (studio) ----------------
    case 'D_title': titleNeon.draw(flick(n, CUE.TITLE) > 0); brain.set({ expr: 'neutral' });
      cam(S2(0.3, 3.3, 2.4), S2(0.0, 2.4, 5.6), S2(0, 3.5, -4.15), S2(0, 1.3, 0), t, 62, 0.02); break;
    case 'D_brain1': brain.set({ expr: n < 1020 ? 'neutral' : 'worried' }); brain.tilt = 0.05 * Math.sin(n * 0.2);
      cam(S2(0.55, 1.58, 2.5), S2(0.32, 1.52, 2.05), S2(0, 1.15, 0), S2(0, 1.15, 0), t, 56); break;
    case 'D_brain2': { const al = n >= CUE.ALARM; brain.set({ expr: al ? 'terror' : 'worried', sweat: al ? 1 : 0 }); brain.group.position.x = al ? Math.sin(n * 2.1) * 0.015 : 0;
      if (al) { sirenMat.emissiveIntensity = 2.2; sirenL.intensity = 40; sirenT.position.set(Math.cos(n * 0.4) * 2, -0.8, Math.sin(n * 0.4) * 2); }
      cam(S2(-0.45, 1.62, 2.3), S2(-0.22, 1.56, 1.85), S2(0, 1.25, 0), S2(0, 1.28, 0), t, 56); break; }
    case 'D_scale1': { const dy = drop(n, CUE.LOSS, 1.3, 7); lossBill.visible = n >= CUE.LOSS; lossBill.position.y = 0.07 + dy;
      setScale(0.42 * smooth((n - CUE.LOSS - 7) / 9)); stKey.position.copy(S2(7.5, 5.5, 4.5)); stKey.target.position.copy(S2(6, 1, 0));
      cam(S2(6.3, 2.2, 5.9), S2(6.05, 2.12, 5.4), S2(6, 1.55, 0), S2(5.95, 1.5, 0), t, 58); break; }
    case 'D_scale2': { const f = 1185; gainBills[1].visible = n >= f; gainBills[1].position.y = 0.13 + drop(n, f, 1.3, 7); lossBill.visible = true;
      setScale(0.42 * (1 - smooth((n - f - 7) / 10))); stKey.position.copy(S2(7.5, 5.5, 4.5)); stKey.target.position.copy(S2(6, 1, 0));
      cam(S2(7.2, 2.0, 3.8), S2(6.95, 1.95, 3.4), S2(7.0, 1.4, 0), S2(6.85, 1.45, 0), t, 56); break; }
    case 'D_alarm': { titleNeon.m.visible = false; neon2.m.visible = neonH.m.visible = true; neon2.draw(flick(n, 1238) > 0); neonH.draw(flick(n, 1271) > 0);
      const al = n >= CUE.SIREN; brain.set({ expr: 'terror', sweat: 1 }); if (al) { sirenMat.emissiveIntensity = 2.2; sirenL.intensity = 40; sirenT.position.set(Math.cos(n * 0.4) * 2, -0.8, Math.sin(n * 0.4) * 2); }
      brain.group.position.x = Math.sin(n * 2.1) * 0.012;
      cam(S2(0.0, 1.95, 4.7), S2(0.05, 1.85, 4.1), S2(0, 1.7, -0.6), S2(0, 1.6, -0.6), t, 60); break; }
    case 'D_logic': { gAlarm.grp.visible = gLogic.grp.visible = true; gAlarm.draw(0.25 + 0.75 * smooth((n - 1305) / 14)); gLogic.draw(0.7 - 0.65 * smooth((n - CUE.LOGIC) / 12));
      brain.set({ expr: 'terror', sweat: 1 }); sirenMat.emissiveIntensity = 2.2; sirenL.intensity = 30; sirenT.position.set(Math.cos(n * 0.4) * 2, -0.8, Math.sin(n * 0.4) * 2);
      cam(S2(0.0, 1.8, 5.1), S2(0.0, 1.75, 4.6), S2(0, 1.25, 0), S2(0, 1.27, 0), t, 60); break; }
    case 'D_relief': { const j = n >= CUE.RELIEF; vika.at(XD + vikaStudio.x, j ? Math.abs(Math.sin((n - CUE.RELIEF) * 0.35)) * 0.12 : 0, vikaStudio.z).set({ arms: 'shopUp', expr: j ? 'happy' : 'relief', legs: j && Math.sin((n - CUE.RELIEF) * 0.35) > 0.3 ? 'jump' : 'stand', sneakers: '#8a8f98' });
      stKey.position.copy(S2(-3, 5.5, 4.5)); stKey.target.position.copy(S2(-4.2, 0.8, 0.4));
      cam(S2(-3.95, 1.55, 3.1), S2(-4.1, 1.5, 2.6), S2(-4.2, 1.25, 0.4), S2(-4.2, 1.3, 0.4), t, 56); break; }
    // ---------------- the test ----------------
    case 'T_check': { const k = 1 - smooth((n - CUE.LIDSHUT) / 12); setLid(k); screenMat.emissiveIntensity = 0.9 * k; screenL.intensity = 0.9 * k; drawPage({ mode: 'desk' });
      drawCal(clamp01((n - CUE.FLIP) / 10)); vika.at(...VIKA_AT.toArray()).set({ arms: n < CUE.LIDSHUT + 8 ? 'press' : 'hips', expr: n < CUE.FLIP ? 'neutral' : 'smile' });
      cam(R2(0.65, 1.62, 2.5), R2(0.45, 1.62, 2.15), R2(0.25, 1.4, -0.9), R2(0.28, 1.42, -0.9), t, 56); break; }
    case 'T_screen': drawCal(1); drawPage({ mode: 'shop', timer: cdown(1547), cmp: n < 1580 ? 0 : n < CUE.FLIP + 86 ? smooth((n - 1580) / 8) : 2 }); screenL.intensity = 0.9;
      screenCU(t, -0.03, 0.07, 42, 745, 440); break;
    case 'T_curtain': drawCal(1); drawPage({ mode: 'shop', timer: cdown(1547), cmp: 2, curtain: smooth((n - CUE.CURTAIN) / 9) }); screenL.intensity = 0.9;
      screenCU(t, 0.04, 0.05, 46, 600, 330); break;
    case 'R_shut': { const k = 1 - smooth((n - CUE.SHUT) / 10); setLid(k); screenMat.emissiveIntensity = 0.9 * k; screenL.intensity = 0.9 * k; drawCal(1); drawPage({ mode: 'desk' });
      vika.at(...VIKA_AT.toArray()).set({ arms: n < CUE.SHUT + 10 ? 'press' : 'down', expr: 'smile' });
      cam(R2(-0.4, 1.55, 2.0), R2(-0.2, 1.5, 1.7), R2(0, 1.22, -0.5), R2(0, 1.25, -0.5), t, 52); break; }
    case 'O_walk': { const x = lerp(-2.2, 0.9, t); vika.at(XO + x, Math.abs(Math.sin(n * 0.52)) * 0.025, 0).set({ legs: Math.floor(n / 5) % 2 ? 'walk' : 'stand', expr: 'smile', arms: 'down', sneakers: '#8a8f98' }); vika.flip = true;
      cam(O2(x - 0.6, 1.55, 3.2), O2(x - 0.35, 1.5, 3.0), O2(x, 1.15, 0), O2(x + 0.15, 1.15, 0), t, 56); break; }
    // ---------------- the cart exhales; and again ----------------
    case 'C_freeze': boardOn('00:00', 0.35); { const e = n < CUE.FREEZE ? 'worried' : 'hope'; sneakers.set({ expr: e }); floorLamp.set({ expr: e }); flamingo.set({ expr: e }); }
      cam(V(0.0, 2.25, 5.3), V(0.05, 2.28, 4.85), V(0, 2.1, -0.4), V(0, 2.15, -0.4), t, 60); break;
    case 'C_exhale': { boardOn('00:00', 0.35); const ex = n >= CUE.EXHALE, sq = ex ? 1 - 0.06 * Math.sin(clamp01((n - CUE.EXHALE) / 14) * Math.PI) : 1;
      for (const it of [sneakers, floorLamp, flamingo]) { it.set({ expr: ex ? 'relief' : 'hope' }); it.group.scale.y = sq; }
      cam(V(0.25, 1.95, 3.1), V(0.1, 1.88, 2.75), V(0, 1.6, 0), V(0, 1.58, 0), t, 58); break; }
    case 'C_again': { const on = n < CUE.BLINK ? 0.35 : flick(n, CUE.BLINK, 14); boardOn(n < CUE.BLINK + 10 ? '00:00' : '59:00', on);
      const e = n < CUE.BLINK + 4 ? 'relief' : 'terror'; for (const it of [sneakers, floorLamp, flamingo]) it.set({ expr: e }); if (n >= CUE.BLINK + 4) [sneakers, floorLamp, flamingo].forEach((it, i) => (it.group.position.x = it.pos0.x + Math.sin(n * 2 + i) * 0.012));
      cam(V(0.0, 2.35, 4.1), V(0.0, 2.42, 3.6), V(0, 2.4, -0.4), V(0, 2.5, -0.4), t, 60); break; }
    case 'C_end': boardOn(cdown(CUE.BLINK + 10)); for (const it of [sneakers, floorLamp, flamingo]) it.set({ expr: 'terror' }); [sneakers, floorLamp, flamingo].forEach((it, i) => (it.group.position.x = it.pos0.x + Math.sin(n * 2 + i) * 0.012));
      cam(V(0.0, 3.0, 2.4), V(0.0, 2.45, 4.9), V(0, 3.3, -0.6), V(0, 2.2, -0.3), t, 56, 0.02); break;
  }
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays ----------
function sticker(ctx, txt, x, y, s, bg = '#f2c230', fg = '#1a1414', rot = -0.05) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.font = `900 ${H * 0.04}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + H * 0.04, h = H * 0.07; ctx.fillStyle = bg; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = H * 0.006; rr(ctx, -w / 2, -h / 2, w, h, h * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = fg; ctx.fillText(txt, 0, H * 0.003); ctx.restore(); }
const popS = (n, f) => n < f ? 0 : n - f < 5 ? 1.3 - (n - f) * 0.06 : 1;
function stamp(ctx, txt, n, f, col = '#e02a2a') { const s = n < f ? 0 : n - f < 4 ? 2.0 - (n - f) * 0.25 : 1; if (!s) return; ctx.save(); ctx.translate(W * 0.5, H * 0.27); ctx.rotate(-0.16); ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = H * 0.009; ctx.font = `900 ${H * 0.07}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + H * 0.05; rr(ctx, -w / 2, -H * 0.05, w, H * 0.1, H * 0.015); ctx.stroke(); ctx.fillStyle = col; ctx.fillText(txt, 0, H * 0.004); ctx.restore(); }
function heartAt(ctx, n) { if (!heart) return; camera.updateMatrixWorld(); const p = heart.clone().project(camera); const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H;
  const beat = CUE.BEAT.some(f => n >= f && n < f + 5) || (n > 914 && n % 10 < 4) ? 1.3 : 1; const s = H * 0.035 * beat;
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 40, s / 40); ctx.fillStyle = '#e8243a'; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 36); ctx.bezierCurveTo(-60, -4, -34, -50, 0, -22); ctx.bezierCurveTo(34, -50, 60, -4, 0, 36); ctx.fill(); ctx.stroke();
  if (beat > 1) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; for (const a of [-2.4, -0.7, 0.7]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62 - 6); ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 84 - 6); ctx.stroke(); } } ctx.restore(); }
function confetti(ctx, a) { const r = rng(11), C = ['#e83a5a', '#2f8fe0', '#f2c230', '#3ab86a', '#a05ad8', '#f07a2a']; for (let i = 0; i < 60; i++) { const x = r() * W, v = 0.5 + r(), y = -50 + a * H * 0.012 * v * 2 + r() * H * 0.3; ctx.save(); ctx.translate(x + Math.sin(a * 0.3 + i) * 20, y); ctx.rotate(a * 0.2 + i); ctx.fillStyle = C[i % 6]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); } }
function overlays(ctx, id, n) {
  heartAt(ctx, n);
  if (id === 'R_add') { const s = popS(n, 6); if (s) sticker(ctx, '2 РОКИ ТОМУ', W * 0.5, H * 0.14, s, '#ffffff'); }
  if (id === 'C_spring') { const s = popS(n, 892); if (s) sticker(ctx, 'З БЕРЕЗНЯ', W * 0.5, H * 0.16, s, '#9ad06a', '#1a1414', 0.05); }
  if (id === 'D_brain1') { const s = popS(n, 1018); if (s) sticker(ctx, '2 + 2 = ?', W * 0.5, H * 0.15, s * 1.1, '#ffffff'); }
  if (id === 'D_scale1') { const s = popS(n, CUE.X2); if (s) sticker(ctx, 'БОЛИТЬ ×2', W * 0.3, H * 0.16, s * 1.1, '#e8243a', '#ffffff', -0.08); }
  if (id === 'D_relief') { const s = popS(n, CUE.RELIEF); if (s) { confetti(ctx, n - CUE.RELIEF); sticker(ctx, 'ВСТИГ!', W * 0.5, H * 0.15, s * 1.4, '#3ab86a', '#ffffff', -0.08); } }
  if (id === 'T_check') { const s = popS(n, CUE.FLIP + 3); if (s) sticker(ctx, 'ЗАВТРА', W * 0.68, H * 0.14, s, '#ffffff', '#1a1414', 0.06); }
  if (id === 'T_curtain') stamp(ctx, 'ТЕАТР', n, 1649);
  if (id === 'X_q') { const a = clamp01((n - 926) / 8); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.2}px Inter`; ctx.lineWidth = H * 0.016; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', W * 0.7, H * 0.3); ctx.fillStyle = '#ffffff'; ctx.fillText('?', W * 0.7, H * 0.3); ctx.restore();
    const w = clamp01((n - 946) / 13); if (w > 0) { ctx.fillStyle = `rgba(255,240,250,${w})`; ctx.fillRect(0, 0, W, H); } }
}

// ---------- render & transitions ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
function renderShot(s, n) { setupShot(s.id, n, (n - s.f0) / (s.f1 - s.f0)); composer.render(); }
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
