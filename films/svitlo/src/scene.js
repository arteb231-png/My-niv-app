// «Три спалахи» — the scene. Follows style/STYLE.md; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, drawZ, PETRO, GALYA, PETRO_Y, GALYA_Y, PETRO_M, GALYA_M, BABA1, BABA2 } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, P_CLICKS, G_ANSWER, G_FRANTIC, G_OUT, T_FLASH, PLATE, STAMP } from './timeline.js';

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

// --- textures ---
const parquetTex = canvasTex(512, 512, (g, w, h) => { // herringbone parquet
  g.fillStyle = '#6e4428'; g.fillRect(0, 0, w, h); const r = rng(4); const L = 128, T = 32;
  for (let y = -L; y < h + L; y += T) for (let x = -L; x < w + L; x += 2 * T) {
    const k = ((x + y) / T) | 0; g.save(); g.translate(x + (k % 2) * T, y); g.rotate(Math.PI / 4 * ((k % 2) ? 1 : -1));
    const c = ['#7a4c2c', '#8a5a34', '#6a4024', '#93613a', '#734828'][Math.floor(r() * 5)]; g.fillStyle = c; g.fillRect(0, 0, L, T - 2);
    g.strokeStyle = 'rgba(40,20,10,0.25)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 4 + i * 7); g.bezierCurveTo(L * 0.3, 2 + i * 7 + r() * 4, L * 0.6, 6 + i * 7, L, 4 + i * 7); g.stroke(); }
    g.restore(); }
});
const wallpaperTex = canvasTex(256, 512, (g, w, h) => { // damask stripes, faded green
  g.fillStyle = '#9aa883'; g.fillRect(0, 0, w, h); g.fillStyle = '#a9b693'; g.fillRect(0, 0, w / 2, h);
  g.fillStyle = 'rgba(70,82,52,0.35)'; for (let y = 32; y < h; y += 96) for (const x of [64, 192]) { const yy = y + (x === 192 ? 48 : 0); g.beginPath(); g.moveTo(x, yy - 30); g.quadraticCurveTo(x + 22, yy, x, yy + 30); g.quadraticCurveTo(x - 22, yy, x, yy - 30); g.fill(); g.beginPath(); g.arc(x, yy, 6, 0, 7); g.fill(); }
  fbm(g, w, h, 8, ['#6d7a58', '#c2c8a8'], 1200, 1, 4);
});
const landWallTex = canvasTex(256, 512, (g, w, h) => { // half-painted stairwell wall: green below, whitewash above
  g.fillStyle = '#dcd8c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f7a62'; g.fillRect(0, h * 0.5, w, h * 0.5); g.fillStyle = '#2c5a46'; g.fillRect(0, h * 0.5 - 4, w, 6);
  fbm(g, w, h, 21, ['#9a9a88', '#c8c4b0', '#2f6450', '#56907a'], 2600, 1, 6);
  g.strokeStyle = 'rgba(60,50,40,0.35)'; g.lineWidth = 1.5; const r = rng(5); for (let i = 0; i < 10; i++) { let x = r() * w, y = r() * h * 0.5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 20; y += 8 + r() * 10; g.lineTo(x, y); } g.stroke(); }
});
const floorTileTex = canvasTex(512, 512, (g, w, h) => { // small brown & beige tiles, worn
  const r = rng(6); const s = 32; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#a06a46' : '#cdb48c'; g.fillRect(x + 1, y + 1, s - 2, s - 2); }
  g.fillStyle = 'rgba(40,30,20,0.5)'; for (let i = 0; i < 16; i++) g.fillRect(0, i * s, w, 2), g.fillRect(i * s, 0, 2, h);
  fbm(g, w, h, 7, ['#6a5040', '#e0d0b0'], 2500, 1, 5);
});
const leatherTex = canvasTex(256, 512, (g, w, h) => { // padded leatherette door with tufted diamonds
  g.fillStyle = '#5a2e1e'; g.fillRect(0, 0, w, h); const s = 64;
  for (let y = -s; y < h + s; y += s) for (let x = -s; x < w + s; x += s) { const ox = (y / s) % 2 ? s / 2 : 0; const gr = g.createRadialGradient(x + ox + 22, y + 22, 2, x + ox + 32, y + 32, 40); gr.addColorStop(0, '#8a4a30'); gr.addColorStop(1, '#4a2416'); g.fillStyle = gr; g.beginPath(); g.moveTo(x + ox + 32, y); g.lineTo(x + ox + 64, y + 32); g.lineTo(x + ox + 32, y + 64); g.lineTo(x + ox, y + 32); g.closePath(); g.fill(); }
  g.fillStyle = '#d8b060'; for (let y = 0; y <= h; y += s) for (let x = 0; x <= w; x += s) { const ox = (y / s) % 2 ? s / 2 : 0; g.beginPath(); g.arc(x + ox, y, 5, 0, 7); g.fill(); }
});
const plankTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a6a48'; g.fillRect(0, 0, w, h); const r = rng(9); for (let y = 0; y < h; y += 32) { g.fillStyle = ['#7a5a3a', '#94724e', '#6e5034'][Math.floor(r() * 3)]; g.fillRect(0, y, w, 30); g.strokeStyle = 'rgba(40,24,12,0.35)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, y + 8 + k * 8); g.bezierCurveTo(w * 0.3, y + 6 + k * 8, w * 0.6, y + 11 + k * 8, w, y + 8 + k * 8); g.stroke(); } } });
const grassTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#5f9a3a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 31, ['#4c8a2e', '#7ab448', '#3e7426', '#8cc458'], 9000, 2, 8); });
const sandTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e0c894'; g.fillRect(0, 0, w, h); fbm(g, w, h, 32, ['#cfb37c', '#efdcae', '#b89a66'], 9000, 1, 5); });
const asphaltTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#2a2c30'; g.fillRect(0, 0, w, h); fbm(g, w, h, 33, ['#3a3c40', '#1c1e22', '#4a4c50'], 12000, 1, 4); });
const floralTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8c9a8'; g.fillRect(0, 0, w, h); const r = rng(41); for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h; g.fillStyle = ['#d8826a', '#c8a050', '#e0a090'][i % 3]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 6, y + Math.sin(k * 1.26) * 6, 5, 0, 7); g.fill(); } g.fillStyle = '#7a9a5a'; g.beginPath(); g.ellipse(x + 10, y + 10, 6, 3, 0.6, 0, 7); g.fill(); } });
const checkTex = canvasTex(256, 256, (g, w, h) => { const s = 32; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#f4efe6' : '#c8343a'; g.fillRect(x, y, s, s); } g.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 8; i++) g.fillRect(0, i * s + s / 2 - 2, w, 4); });
const quiltTex = canvasTex(256, 256, (g, w, h) => { const s = 64; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ['#e0a85a', '#7aa0c8', '#d87a7a', '#f0e2c0'][((x + 2 * y) / s) % 4]; g.fillRect(x, y, s, s); g.strokeStyle = '#fff6e0'; g.setLineDash([6, 5]); g.lineWidth = 3; g.strokeRect(x + 4, y + 4, s - 8, s - 8); g.setLineDash([]); } });

// ================= SETS =================
// YARD at the origin: block A (Petro) faces −z from z = +12, block B (Galya) faces +z from z = −12.
// Each block's facade is one painted texture; the two flats are real 3D rooms cut into it, so a light switched
// in a room is what the yard sees. Far sets: DORM (1979) at x = 400, KITCHEN (quarrel) at x = 800, LANDING at x = 1100.
const XM = 400, XK = 800, XL = 1100;
const CW = 3.0, CH = 2.8; // facade cell

function panelFacade(cols, rows, seed, { brick = false, lit = 0.26 } = {}) { // colour + emissive maps for one facade
  const S = 128, w = cols * S, h = rows * S, r = rng(seed), litMap = [];
  for (let i = 0; i < cols * rows; i++) litMap.push(r() < lit ? ['#ffcf7a', '#ffe2a8', '#ffb25a', '#bfe0ff'][Math.floor(r() * 4)] : null);
  const paint = (g, emissive) => {
    g.fillStyle = emissive ? '#000' : (brick ? '#8a4a32' : '#b8b2a4'); g.fillRect(0, 0, w, h);
    if (!emissive) {
      if (brick) { for (let y = 0; y < h; y += 8) for (let x = -(y / 8 % 2) * 8; x < w; x += 16) { g.fillStyle = ['#94523a', '#7e4430', '#a05a3e', '#874a34'][Math.floor(r() * 4)]; g.fillRect(x + 1, y + 1, 14, 6); } }
      else { fbm(g, w, h, seed + 1, ['#a8a294', '#c8c2b4', '#9a9486'], 6000, 1, 4); g.strokeStyle = 'rgba(60,56,50,0.55)'; g.lineWidth = 2; for (let x = 0; x <= w; x += S) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += S) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
    }
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const x0 = c * S, y0 = (rows - 1 - row) * S, lc = litMap[row * cols + c];
      const wx = x0 + 34, wy = y0 + 30, ww = 60, wh = 62;
      if (emissive) { if (lc) { g.fillStyle = lc; g.fillRect(wx, wy, ww, wh); } continue; }
      g.fillStyle = '#e8e4da'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); // frame
      g.fillStyle = lc ? '#3a3024' : '#1a2030';
      g.fillRect(wx, wy, ww, wh); g.fillStyle = '#e8e4da'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + 18, ww, 3);
      if (lc && r() < 0.5) { g.fillStyle = 'rgba(120,60,40,0.55)'; g.fillRect(wx, wy, 14, wh); g.fillRect(wx + ww - 14, wy, 14, wh); } // curtains
      if (!brick && c % 2 === 1 && row > 0) { g.fillStyle = '#8a8478'; g.fillRect(x0 + 18, y0 + 96, 92, 26); g.fillStyle = '#6a665e'; for (let k = 0; k < 9; k++) g.fillRect(x0 + 22 + k * 10, y0 + 98, 3, 22); } // balcony rail
      if (!brick && r() < 0.15) { g.fillStyle = ['#c8c8d8', '#d8a0a0', '#a0c0d8'][Math.floor(r() * 3)]; g.fillRect(x0 + 30, y0 + 100, 40, 8); } // laundry
    }
  };
  return { color: canvasTex(w, h, g => paint(g, false)), emit: canvasTex(w, h, g => paint(g, true)), cols, rows };
}
function facadePiece(parent, fac, c0, c1, r0, r1, x0) {
  const map = fac.color.clone(), em = fac.emit.clone(); for (const t of [map, em]) { t.needsUpdate = true; t.repeat.set((c1 - c0) / fac.cols, (r1 - r0) / fac.rows); t.offset.set(c0 / fac.cols, r0 / fac.rows); }
  const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 1.0, roughness: 0.92, bumpMap: map, bumpScale: 0.6 });
  return mesh(new THREE.PlaneGeometry((c1 - c0) * CW, (r1 - r0) * CH), m, parent, V(x0 + (c0 + c1) / 2 * CW, (r0 + r1) / 2 * CH, 0));
}
// a block: facade with one cut cell (fc, fr) for a real room; returns { group, room } — room frame: window in z = 0, interior z ∈ [0.3, 4.3]
function makeBlock(pos, ry, cols, rows, fac, cut, depth = 12, sideCol = 0xa8a294) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = ry; scene.add(g);
  const x0 = -cols * CW / 2;
  if (cut) { const [fc, fr] = cut;
    if (fc > 0) facadePiece(g, fac, 0, fc, 0, rows, x0); if (fc < cols - 1) facadePiece(g, fac, fc + 1, cols, 0, rows, x0);
    if (fr > 0) facadePiece(g, fac, fc, fc + 1, 0, fr, x0); if (fr < rows - 1) facadePiece(g, fac, fc, fc + 1, fr + 1, rows, x0);
  } else facadePiece(g, fac, 0, cols, 0, rows, x0);
  const side = std(sideCol, { roughness: 0.95 });
  // the block's body starts behind the rooms (z < −4.7); thin side walls and a roof close the first 4.7 m
  mesh(new THREE.BoxGeometry(cols * CW, rows * CH, depth - 4.4), [side, side, std(0x5a5650), side, side, side], g, V(0, rows * CH / 2, -4.7 - (depth - 4.4) / 2), { cast: false });
  for (const sx of [-1, 1]) mesh(new THREE.PlaneGeometry(4.7, rows * CH), side, g, V(sx * cols * CW / 2, rows * CH / 2, -2.35), { cast: false }).rotation.y = sx * Math.PI / 2;
  mesh(new THREE.PlaneGeometry(cols * CW, 4.7), std(0x5a5650), g, V(0, rows * CH, -2.35), { cast: false }).rotation.x = -Math.PI / 2;
  mesh(new THREE.BoxGeometry(cols * CW + 0.4, 0.5, 0.6), std(0x8a857a), g, V(0, rows * CH + 0.25, 0.1)); // roof cornice
  let room = null;
  if (cut) { room = new THREE.Group(); room.position.set(x0 + (cut[0] + 0.5) * CW, cut[1] * CH, 0); room.rotation.y = Math.PI; g.add(room); }
  return { g, room };
}
// a flat: cell walls around the window, the window, and the room behind; the room light is returned so the scene can switch it
function makeFlat(room, wallTex, outCol, o = {}) {
  room.updateWorldMatrix(true, true);
  const wallIn = texMat(tile(wallTex, 2, 1.2), { bumpScale: 0.5 }), out = std(outCol, { roughness: 0.92 }), rw = CW / 2, RH = 2.7, D = 4.3;
  const cellBox = (x0, x1, y0, y1) => { const m = [out, out, out, out, wallIn, out]; mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.3), m, room, V((x0 + x1) / 2, (y0 + y1) / 2, 0.15)); };
  cellBox(-rw, -0.75, 0, CH); cellBox(0.75, rw, 0, CH); cellBox(-0.75, 0.75, 0, 0.85); cellBox(-0.75, 0.75, 2.35, CH);
  // window: painted wooden frames, a central mullion and a transom; glass
  const fm = std(o.frame || 0xeae6dc, { roughness: 0.5 });
  for (const [x, y, w, h] of [[0, 0.88, 1.5, 0.06], [0, 2.32, 1.5, 0.06], [-0.72, 1.6, 0.06, 1.5], [0.72, 1.6, 0.06, 1.5], [0, 1.6, 0.06, 1.5], [0, 2.0, 1.5, 0.05]]) mesh(new THREE.BoxGeometry(w, h, 0.08), fm, room, V(x, y, 0.12));
  const glass = mesh(new THREE.PlaneGeometry(1.44, 1.44), new THREE.MeshStandardMaterial({ color: 0xa8c0d8, transparent: true, opacity: 0.14, roughness: 0.04, metalness: 0.1, depthWrite: false }), room, V(0, 1.6, 0.1), { cast: false });
  mesh(new THREE.BoxGeometry(1.7, 0.04, 0.3), std(0xf2f0ea, { roughness: 0.4 }), room, V(0, 0.86, 0.42)); // windowsill
  // radiator under the window
  for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.06, 0.5, 0.1), std(0xe8e4da, { roughness: 0.4, metalness: 0.3 }), room, V(-0.4 + i * 0.1, 0.45, 0.45));
  // room shell
  const floorM = texMat(tile(parquetTex, 1.5, 2), { bumpScale: 1, rough: 0.55 });
  mesh(new THREE.PlaneGeometry(CW, D), floorM, room, V(0, 0.002, D / 2 + 0.15)).rotation.x = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(CW, D), std(0xeee8dc, { roughness: 0.95 }), room, V(0, RH, D / 2 + 0.15)).rotation.x = Math.PI / 2;
  for (const sx of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(D, RH), wallIn, room, V(sx * rw, RH / 2, D / 2 + 0.15)); m.rotation.y = -sx * Math.PI / 2; }
  // back wall with a doorway x ∈ [−0.2, 0.7]; a dark hall behind
  for (const [a, b] of [[-rw, -0.2], [0.7, rw]]) mesh(new THREE.PlaneGeometry(b - a, RH), wallIn, room, V((a + b) / 2, RH / 2, D + 0.15)).rotation.y = Math.PI;
  mesh(new THREE.PlaneGeometry(0.9, RH - 2.1), wallIn, room, V(0.25, 2.1 + (RH - 2.1) / 2, D + 0.15)).rotation.y = Math.PI;
  const hall = mesh(new THREE.BoxGeometry(2.4, RH, 2), new THREE.MeshStandardMaterial({ color: 0x8a8070, side: THREE.BackSide, roughness: 1 }), room, V(0.25, RH / 2, D + 1.15), { cast: false });
  for (const sx of [-0.2, 0.7]) mesh(new THREE.BoxGeometry(0.06, 2.14, 0.08), std(0xe6dccb), room, V(sx, 1.07, D + 0.14)); mesh(new THREE.BoxGeometry(1.0, 0.06, 0.08), std(0xe6dccb), room, V(0.25, 2.12, D + 0.14));
  mesh(new THREE.BoxGeometry(0.03, 0.1, CW), std(0x5a3a24), room, V(-rw + 0.015, 0.05, D / 2 + 0.15)).rotation.y = Math.PI / 2;
  // switch by the window (inside, right of it)
  const sw = new THREE.Group(); sw.position.set(1.05, 1.35, 0.31); room.add(sw);
  mesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), std(0xf4f0e6, { roughness: 0.4 }), sw, V(0, 0, 0)); const key = mesh(new THREE.BoxGeometry(0.035, 0.05, 0.02), std(0xe8e2d4, { roughness: 0.3 }), sw, V(0, 0, 0.015));
  // ceiling lamp: shade + bulb + the light itself
  const shadeMat = new THREE.MeshStandardMaterial({ color: o.shade || 0xf2c27a, emissive: o.shade || 0xffb860, emissiveIntensity: 0, side: THREE.DoubleSide, roughness: 0.8 });
  mesh(new THREE.ConeGeometry(0.32, 0.26, 24, 1, true), shadeMat, room, V(0, RH - 0.45, 2.1), { cast: false }); mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), std(0x222222), room, V(0, RH - 0.17, 2.1));
  const key2 = new THREE.SpotLight(0xffc488, 0, 9, 1.35, 0.8, 1.2); key2.position.copy(room.localToWorld(V(0, RH - 0.5, 2.1))); key2.castShadow = true; key2.shadow.mapSize.set(1024, 1024); key2.shadow.bias = -0.0006; key2.shadow.radius = 4; scene.add(key2, key2.target);
  key2.target.position.copy(room.localToWorld(V(0, 0, 1.8)));
  const fill = new THREE.PointLight(0xffb878, 0, 7, 1.1); fill.position.copy(room.localToWorld(V(0, RH - 0.7, 1.6))); scene.add(fill);
  // glow seen from outside (an additive sprite in front of the window)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb860, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.scale.set(3.0, 3.0, 1); glow.position.copy(room.localToWorld(V(0, 1.6, -0.25))); scene.add(glow);
  return { room, key: key2, fill, shadeMat, glow, sw: key, glass, W: (x, y, z) => room.localToWorld(V(x, y, z)) };
}
const glowTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const carpetTex = canvasTex(512, 384, (g, w, h) => { // Soviet wall carpet: red field, medallion, border
  g.fillStyle = '#8a1a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a2a4a'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#a8242c'; g.fillRect(34, 34, w - 68, h - 68);
  const r = rng(77); g.fillStyle = '#e8c070'; for (let i = 0; i < 60; i++) { g.save(); g.translate(20 + (i * 41) % (w - 40), 20 + ((i * 7) % 2) * (h - 40)); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); }
  for (const [rad, col] of [[150, '#1a2a4a'], [120, '#e8c070'], [96, '#8a1a22'], [60, '#f2efe6'], [36, '#1a6a5a']]) { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, rr = rad * (k % 2 ? 0.72 : 1); g.lineTo(w / 2 + Math.cos(a) * rr * 1.2, h / 2 + Math.sin(a) * rr * 0.8); } g.closePath(); g.fill(); }
  fbm(g, w, h, 78, ['#6a1018', '#c8a060', '#2a1a3a'], 3000, 1, 3);
});

// --- the yard ---
const yard = new THREE.Group(); scene.add(yard);
const groundTex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#4a5a32'; g.fillRect(0, 0, w, h); fbm(g, w, h, 51, ['#3e4e2a', '#5a6a3a', '#6a5a3a', '#34422a'], 14000, 2, 9); });
const groundMat = texMat(tile(groundTex, 6, 6), { bumpScale: 2 });
mesh(new THREE.PlaneGeometry(120, 120), groundMat, yard, V(0, 0, 0)).rotation.x = -Math.PI / 2;
const pathMat = texMat(tile(asphaltTex, 2, 12), { rough: 0.45, metal: 0.1, bumpScale: 0.5 });
mesh(new THREE.PlaneGeometry(3.2, 24), pathMat, yard, V(-6, 0.01, 0)).rotation.x = -Math.PI / 2;              // the path between the two entrances
for (const z of [-10.5, 10.5]) mesh(new THREE.PlaneGeometry(30, 3), pathMat, yard, V(0, 0.012, z)).rotation.x = -Math.PI / 2; // along the facades
const snowGround = mesh(new THREE.PlaneGeometry(120, 120), texMat(canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8eef6'; g.fillRect(0, 0, w, h); fbm(g, w, h, 52, ['#d0dae8', '#ffffff', '#c0cce0'], 9000, 2, 8); }), { bumpScale: 2, rough: 0.7 }), yard, V(0, 0.02, 0), { cast: false }); snowGround.rotation.x = -Math.PI / 2;
const facA = panelFacade(8, 9, 101), facB = panelFacade(8, 9, 202);
const blockA = makeBlock(V(0, 0, 12), Math.PI, 8, 9, facA, [3, 3]);
const blockB = makeBlock(V(0, 0, -12), 0, 8, 9, facB, [4, 3]);
// side blocks closing the yard
for (const [x, ry, sd] of [[-22, Math.PI / 2, 303], [22, -Math.PI / 2, 404]]) makeBlock(V(x, 0, 0), ry, 10, 9, panelFacade(10, 9, sd, { lit: 0.2 }), null, 10);
const flatP = makeFlat(blockA.room, wallpaperTex, 0xb0aa9c);
const flatG = makeFlat(blockB.room, floralTex, 0xb0aa9c, { shade: 0xf0a0a0 });
// entrances (під'їзди) at x = −6 on both blocks: door, canopy, lamp; a bench beside each
const entranceLs = [];
for (const [blk, zf, dir] of [[blockA, 12, -1], [blockB, -12, 1]]) {
  const z = zf + dir * 0.02; const dm = std(0x4a5a6a, { roughness: 0.5, metalness: 0.3 });
  mesh(new THREE.BoxGeometry(1.4, 2.2, 0.08), dm, yard, V(-6, 1.1, z));
  mesh(new THREE.BoxGeometry(2.4, 0.12, 1.5), std(0x8a857a), yard, V(-6, 2.55, zf + dir * 0.75));
  const lampM = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffd080, emissiveIntensity: 3 }), yard, V(-6, 2.4, zf + dir * 0.3), { cast: false });
  const L = new THREE.SpotLight(0xffc070, 0, 10, 1.2, 0.8, 1.4); L.position.set(-6, 2.4, zf + dir * 0.4); L.target.position.set(-6, 0, zf + dir * 4); scene.add(L, L.target); entranceLs.push(L);
  // bench
  const bx = -8.6, bz = zf + dir * 1.6; mesh(new THREE.BoxGeometry(1.8, 0.06, 0.45), texMat(tile(plankTex, 2, 1)), yard, V(bx, 0.46, bz)); mesh(new THREE.BoxGeometry(1.8, 0.4, 0.05), texMat(tile(plankTex, 2, 1)), yard, V(bx, 0.72, bz + dir * -0.22));
  for (const sx of [-0.75, 0.75]) mesh(new THREE.BoxGeometry(0.06, 0.46, 0.4), std(0x3a3a3a), yard, V(bx + sx, 0.23, bz));
}
// lamp posts
const postLs = [];
for (const [x, z] of [[-12, 0], [3, 3], [12, -4]]) { const g = new THREE.Group(); g.position.set(x, 0, z); yard.add(g);
  mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8), std(0x3a3e44, { metalness: 0.5 }), g, V(0, 2.3, 0)); mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.25, 12), std(0x2a2e34), g, V(0, 4.65, 0));
  mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb050, emissiveIntensity: 4 }), g, V(0, 4.5, 0), { cast: false });
  const L = new THREE.PointLight(0xffa860, 0, 16, 1.4); L.position.set(x, 4.4, z); scene.add(L); postLs.push(L); }
// trees (crowns change with the season)
const crownMat = std(0x3f6a2a, { roughness: 0.95 }); const trees = [];
for (const [x, z, s] of [[-10, -5, 1.1], [9, 4, 1.2], [-2, 6, 0.9], [11, -7, 1.0], [5, -6, 0.85], [-12, 6, 1.0], [15, 2, 1.1]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); yard.add(g); trees.push(g);
  mesh(new THREE.CylinderGeometry(0.16, 0.26, 3.4, 8), std(0x4a3a2a), g, V(0, 1.7, 0)); mesh(noisy(new THREE.IcosahedronGeometry(1.9, 2), 0.14, 2), crownMat, g, V(0, 4.2, 0)); mesh(noisy(new THREE.IcosahedronGeometry(1.3, 2), 0.14, 2), crownMat, g, V(0.8, 5.2, 0.4)); }
// playground swing frame + sandbox, carpet-beater bar, a parked car, a rubbish-bin stand
{ const m = std(0xd8402e, { roughness: 0.5, metalness: 0.3 }); for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), m, yard, V(6 + sx * 1.1, 1.2, 1)); mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), std(0xf2c230, { metalness: 0.3 }), yard, V(6, 2.4, 1)).rotation.z = Math.PI / 2;
  for (const sx of [-0.25, 0.25]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.7, 5), std(0x9a9a9a, { metalness: 0.8 }), yard, V(6 + sx, 1.55, 1)); mesh(new THREE.BoxGeometry(0.6, 0.05, 0.24), texMat(tile(plankTex, 1, 1)), yard, V(6, 0.7, 1));
  mesh(new THREE.BoxGeometry(2.4, 0.25, 2.4), texMat(tile(plankTex, 2, 2)), yard, V(9, 0.12, -1.5)); mesh(new THREE.BoxGeometry(2.2, 0.06, 2.2), texMat(tile(sandTex, 2, 2)), yard, V(9, 0.24, -1.5));
  const b = std(0x5a6a5a, { metalness: 0.5, roughness: 0.5 }); for (const sx of [-1.4, 1.4]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), b, yard, V(-13 + sx, 1.1, -3)); mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 8), b, yard, V(-13, 2.1, -3)).rotation.z = Math.PI / 2;
  const car = new THREE.Group(); car.position.set(-14.5, 0, 6.5); car.rotation.y = 0.15; yard.add(car); const cm = std(0xc8b878, { roughness: 0.35, metalness: 0.4 });
  mesh(new THREE.BoxGeometry(1.6, 0.6, 4.0), cm, car, V(0, 0.55, 0)); mesh(new THREE.BoxGeometry(1.4, 0.5, 2.0), cm, car, V(0, 1.05, -0.2)); mesh(new THREE.BoxGeometry(1.42, 0.38, 1.6), std(0x2a3a4a, { roughness: 0.1, metalness: 0.6 }), car, V(0, 1.06, -0.2));
  for (const [sx, sz] of [[-0.8, 1.3], [0.8, 1.3], [-0.8, -1.3], [0.8, -1.3]]) mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), std(0x1a1a1a), car, V(sx, 0.3, sz)).rotation.z = Math.PI / 2; }
// background sky (night stars / day)
function paintNight(seed, warm = false) { return canvasTex(2048, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, warm ? '#140c22' : '#050a1e'); gr.addColorStop(0.38, warm ? '#2a1a3a' : '#122040'); gr.addColorStop(0.5, warm ? '#5a3a4a' : '#2c3a5e'); gr.addColorStop(1, '#1a1a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(seed); for (let i = 0; i < 900; i++) { const y = r() * h * 0.48, a = 0.3 + r() * 0.7; g.fillStyle = `rgba(255,255,240,${a})`; g.beginPath(); g.arc(r() * w, y, r() < 0.05 ? 2.2 : 1.1, 0, 7); g.fill(); }
  g.fillStyle = '#f4f0dc'; g.shadowColor = '#f4f0dc'; g.shadowBlur = 40; g.beginPath(); g.arc(w * 0.62, h * 0.2, 30, 0, 7); g.fill(); g.shadowBlur = 0; }); }
const skyNight = paintNight(5), skyWarm = paintNight(9, true);
const skyDay = paintSky2('#7a8ea8', '#a8b8c8', '#c8d0d8', '#d8d8d4', '#f4f4f0', '#b8bcc4', 3, 30);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.MeshBasicMaterial({ map: skyNight, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
skyDome.userData.noDepth = true; scene.add(skyDome);

// --- Petro's room: armchair, TV, rotary phone, wall carpet, wall clock ---
const PR = flatP.room;
const armchair = new THREE.Group(); armchair.position.set(0.45, 0, 2.7); armchair.rotation.y = -Math.PI / 2 + 0.2; PR.add(armchair);
{ const m = texMat(canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 61, ['#6a4a2a', '#8a6a4a'], 1500, 1, 3); }), { bumpScale: 2, rough: 0.95 });
  mesh(new THREE.BoxGeometry(0.8, 0.42, 0.75), m, armchair, V(0, 0.21, 0)); mesh(new THREE.BoxGeometry(0.8, 0.75, 0.18), m, armchair, V(0, 0.6, -0.33)); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.14, 0.62, 0.75), m, armchair, V(sx * 0.4, 0.31, 0)); }
const tv = new THREE.Group(); tv.position.set(-1.15, 0, 2.55); tv.rotation.y = Math.PI / 2; PR.add(tv);
mesh(new THREE.BoxGeometry(0.9, 0.55, 0.45), texMat(tile(plankTex, 1, 1)), tv, V(0, 0.27, 0));
mesh(new THREE.BoxGeometry(0.62, 0.5, 0.5), std(0x5a4030, { roughness: 0.4 }), tv, V(0, 0.8, 0));
const tvCanvas = document.createElement('canvas'); tvCanvas.width = 128; tvCanvas.height = 96; const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace;
const tvScreen = mesh(new THREE.PlaneGeometry(0.46, 0.36), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }), tv, V(-0.04, 0.82, 0.252), { cast: false });
mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 4), std(0x888888, { metalness: 0.8 }), tv, V(0.1, 1.2, 0)).rotation.z = 0.5; mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 4), std(0x888888, { metalness: 0.8 }), tv, V(-0.1, 1.2, 0)).rotation.z = -0.5;
function drawTV(n, mode) { const g = tvCanvas.getContext('2d'); const r = rng(n * 7 + 1);
  if (mode === 'static') { for (let y = 0; y < 96; y += 3) for (let x = 0; x < 128; x += 3) { const v = 60 + r() * 150; g.fillStyle = `rgb(${v * 0.8},${v * 0.9},${v})`; g.fillRect(x, y, 3, 3); } }
  else { const cols = ['#f2f2f2', '#f2e23a', '#3ae2e2', '#3ae23a', '#e23ae2', '#e23a3a', '#3a3ae2']; cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 128 / 7, 0, 128 / 7 + 1, 70); }); g.fillStyle = '#1a1a1a'; g.fillRect(0, 70, 128, 26); g.fillStyle = '#ffffff'; g.font = '700 14px Inter'; g.fillText('ПРОГРАМА', 30, 88); }
  tvTex.needsUpdate = true; }
drawTV(0, 'bars');
const sideTable = mesh(new THREE.BoxGeometry(0.4, 0.55, 0.4), texMat(tile(plankTex, 1, 1)), PR, V(1.1, 0.275, 2.0));
const phone = new THREE.Group(); phone.position.set(1.1, 0.56, 2.0); phone.rotation.y = -0.6; PR.add(phone);
{ const m = std(0xc8302c, { roughness: 0.35 }); mesh(new THREE.BoxGeometry(0.2, 0.08, 0.22), m, phone, V(0, 0.04, 0)); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20), std(0xf2efe6), phone, V(0, 0.085, 0.03));
  mesh(new THREE.CapsuleGeometry(0.03, 0.18, 4, 8), m, phone, V(0, 0.12, -0.03)).rotation.z = Math.PI / 2; }
mesh(new THREE.PlaneGeometry(1.8, 1.3), texMat(carpetTex, { bumpScale: 3, rough: 1 }), PR, V(1.49, 1.45, 2.7), { cast: false }).rotation.y = -Math.PI / 2;
// wall clock with a pendulum (P_clock)
const wclock = new THREE.Group(); wclock.position.set(-1.47, 1.95, 1.2); wclock.rotation.y = Math.PI / 2; PR.add(wclock);
mesh(new THREE.BoxGeometry(0.42, 0.7, 0.08), texMat(tile(plankTex, 1, 1), { rough: 0.4 }), wclock, V(0, -0.1, 0));
mesh(new THREE.CircleGeometry(0.16, 32), std(0xf6f0e0, { roughness: 0.5 }), wclock, V(0, 0.05, 0.045), { cast: false });
const faceTex = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#2a1d17'; g.font = '700 30px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(String(k), 128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); } });
mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true }), wclock, V(0, 0.05, 0.047), { cast: false });
const hHand = new THREE.Group(), mHand = new THREE.Group(); hHand.position.set(0, 0.05, 0.05); mHand.position.set(0, 0.05, 0.052); wclock.add(hHand, mHand);
mesh(new THREE.BoxGeometry(0.014, 0.09, 0.004), std(0x1a1414), hHand, V(0, 0.04, 0)); mesh(new THREE.BoxGeometry(0.01, 0.13, 0.004), std(0x1a1414), mHand, V(0, 0.06, 0));
const pend = new THREE.Group(); pend.position.set(0, -0.12, 0.05); wclock.add(pend); mesh(new THREE.BoxGeometry(0.01, 0.25, 0.004), std(0xc8a050, { metalness: 0.8 }), pend, V(0, -0.12, 0)); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 20), std(0xd8b060, { metalness: 0.9, roughness: 0.25 }), pend, V(0, -0.26, 0)).rotation.x = Math.PI / 2;
function setWallClock(h, m) { mHand.rotation.z = -m / 60 * Math.PI * 2; hHand.rotation.z = -(h % 12 + m / 60) / 12 * Math.PI * 2; }
// Z's while he snores
const zTex = new THREE.CanvasTexture(drawZ(128)); zTex.colorSpace = THREE.SRGBColorSpace;
const zs = []; for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); zs.push(s); }

// --- Galya's room: plants and an alarm clock on the sill, the wedding photo on a dresser, her armchair ---
const GR = flatG.room;
for (const x of [-0.55, 0.5]) { mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 12), std(0xb8582a), GR, V(x, 0.95, 0.42)); for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.06, 8, 6), std(k % 2 ? 0x3a7a2a : 0xd83a4a, { roughness: 0.8 }), GR, V(x + Math.cos(k) * 0.06, 1.08 + (k % 3) * 0.04, 0.42 + Math.sin(k) * 0.06)); }
const gclockCanvas = document.createElement('canvas'); gclockCanvas.width = 256; gclockCanvas.height = 112; const gclockTex = new THREE.CanvasTexture(gclockCanvas); gclockTex.colorSpace = THREE.SRGBColorSpace;
let gclockShown = ''; function setGClock(t) { if (t === gclockShown) return; gclockShown = t; const g = gclockCanvas.getContext('2d'); g.fillStyle = '#100808'; g.fillRect(0, 0, 256, 112); g.font = '800 84px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,60,40,0.12)'; g.fillText('88:88', 128, 58); g.fillStyle = '#ff4630'; g.fillText(t, 128, 58); gclockTex.needsUpdate = true; }
setGClock('20:59');
const gclock = new THREE.Group(); gclock.position.set(0.05, 0.93, 0.45); gclock.rotation.y = 0.15; GR.add(gclock); // faces into the room (+z)
mesh(new THREE.BoxGeometry(0.22, 0.1, 0.08), std(0x1a1a1c, { roughness: 0.4 }), gclock, V(0, 0, 0)); mesh(new THREE.PlaneGeometry(0.2, 0.087), new THREE.MeshBasicMaterial({ map: gclockTex, toneMapped: false }), gclock, V(0, 0, 0.041), { cast: false });
const dresser = mesh(new THREE.BoxGeometry(0.45, 0.85, 1.0), texMat(tile(plankTex, 1, 1)), GR, V(1.25, 0.425, 2.0));
const photoTex = canvasTex(400, 520, (g, w, h) => { g.fillStyle = '#e8d8b8'; g.fillRect(0, 0, w, h); const a = drawCharacter({ ...PETRO_Y, outfit: 'vest', color: '#2a2a34', expr: 'happy', arms: 'down' }), b = drawCharacter({ ...GALYA_Y, outfit: 'dress', color: '#f4f0ea', expr: 'happy', arms: 'down' });
  g.filter = 'sepia(0.85) contrast(0.95)'; g.drawImage(a, 20, 30, 200, 400); g.drawImage(b, 175, 34, 200, 400); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(275, 110, 95, 60, 0, Math.PI, 0); g.fill(); g.filter = 'none';
  g.fillStyle = '#5a4a3a'; g.font = '700 34px Inter'; g.textAlign = 'center'; g.fillText('1980', w / 2, h - 34); g.strokeStyle = '#f8f0e0'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); });
const photo = new THREE.Group(); photo.position.set(1.22, 0.85, 1.75); photo.rotation.y = -Math.PI / 2 + 0.35; GR.add(photo);
mesh(new THREE.BoxGeometry(0.3, 0.38, 0.03), std(0x6a4a2a, { roughness: 0.4 }), photo, V(0, 0.19, 0)).rotation.x = -0.12;
const photoM = mesh(new THREE.PlaneGeometry(0.25, 0.32), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.3 }), photo, V(0, 0.19, 0.017), { cast: false }); photoM.rotation.x = -0.12;
const gArm = new THREE.Group(); gArm.position.set(-0.6, 0, 2.6); gArm.rotation.y = Math.PI / 2 - 0.3; GR.add(gArm);
{ const m = texMat(canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#4a6a8a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 62, ['#3a5a7a', '#6a8aaa'], 1500, 1, 3); }), { bumpScale: 2, rough: 0.95 });
  mesh(new THREE.BoxGeometry(0.8, 0.42, 0.75), m, gArm, V(0, 0.21, 0)); mesh(new THREE.BoxGeometry(0.8, 0.75, 0.18), m, gArm, V(0, 0.6, -0.33)); for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.14, 0.62, 0.75), m, gArm, V(sx * 0.4, 0.31, 0)); }
mesh(new THREE.BoxGeometry(0.04, 0.12, 0.2), std(0x5a3a22), GR, V(-1.47, 1.5, 3.9)); // key hook by the door

// --- the dorm, 1979 (memory) ---
const facD = panelFacade(6, 5, 707, { brick: true, lit: 0.35 });
const dorm = makeBlock(V(XM, 0, 0), 0, 6, 5, facD, [2, 2], 10, 0x7a4430);
const flatD = makeFlat(dorm.room, floralTex, 0x8a4a32, { shade: 0xf8d8a0, frame: 0xf2f0ea });
const dormSign = mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshStandardMaterial({ map: label('ГУРТОЖИТОК № 3', { w: 1024, h: 170, bg: '#1a4a7a', fg: '#f2efe6' }), emissive: 0x203040, roughness: 0.6 }), scene, V(XM - 1.5, 3.2, 0.05), { cast: false });
mesh(new THREE.BoxGeometry(1.6, 2.3, 0.1), std(0x5a3a2a, { roughness: 0.6 }), scene, V(XM - 1.5, 1.15, 0.03));
mesh(new THREE.PlaneGeometry(60, 40), texMat(tile(groundTex, 4, 3), { bumpScale: 2 }), scene, V(XM, 0, 10)).rotation.x = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(40, 3), pathMat, scene, V(XM, 0.01, 2.5)).rotation.x = -Math.PI / 2;
const lilac = std(0x8a5aa8, { roughness: 0.95 }); for (const [x, z] of [[-6, 2], [5.5, 1.8], [8, 3], [-9, 3]]) { mesh(noisy(new THREE.IcosahedronGeometry(1.1, 2), 0.15, 2), lilac, scene, V(XM + x, 1.0, z)); mesh(noisy(new THREE.IcosahedronGeometry(0.9, 2), 0.15, 2), std(0x3a6a2a), scene, V(XM + x + 0.6, 0.8, z + 0.3)); }
for (const x of [-12, 12]) { mesh(new THREE.CylinderGeometry(0.2, 0.3, 9, 8), std(0x5a4a3a), scene, V(XM + x, 4.5, 4)); mesh(noisy(new THREE.CapsuleGeometry(1.6, 5, 4, 10), 0.1, 2), std(0x2a4a2a), scene, V(XM + x, 8, 4)); }
const dormLamp = new THREE.PointLight(0xffb060, 0, 14, 1.4); dormLamp.position.set(XM + 4, 4.2, 4); scene.add(dormLamp);
mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), std(0x3a3e44), scene, V(XM + 4, 2.2, 4.2)); mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb050, emissiveIntensity: 4 }), scene, V(XM + 4, 4.4, 4.2), { cast: false });
// the torch beam: an additive cone + a spot that lights her window
const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map: canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) });
const beamGeo = new THREE.ConeGeometry(0.9, 1, 24, 1, true); beamGeo.translate(0, -0.5, 0); beamGeo.rotateX(-Math.PI / 2); // apex at origin, opening toward +z
const beam = mesh(beamGeo, beamMat, scene, V(0, 0, 0), { cast: false });
const torchL = new THREE.SpotLight(0xfff0c0, 0, 30, 0.12, 0.4, 1.0); scene.add(torchL, torchL.target);

// --- the kitchen, the quarrel (memory) ---
const kit = new THREE.Group(); kit.position.x = XK; scene.add(kit);
mesh(new THREE.BoxGeometry(4.4, 2.7, 4.4), texMat(tile(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8b890'; g.fillRect(0, 0, w, h); g.fillStyle = '#a89870'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 10, h); fbm(g, w, h, 71, ['#b8a880', '#d8c8a0'], 900, 1, 3); }), 4, 1.6), { bumpScale: 0.5, extra: { side: THREE.BackSide } }), kit, V(0, 1.35, 0), { cast: false });
mesh(new THREE.PlaneGeometry(4.4, 4.4), texMat(tile(floorTileTex, 4, 4), { rough: 0.45 }), kit, V(0, 0.005, 0)).rotation.x = -Math.PI / 2;
mesh(new THREE.BoxGeometry(1.3, 0.05, 0.85), texMat(tile(checkTex, 2, 1.3), { bumpScale: 0.6 }), kit, V(0, 0.76, -1.2));
for (const sx of [-0.55, 0.55]) for (const sz of [-0.33, 0.33]) mesh(new THREE.BoxGeometry(0.05, 0.74, 0.05), std(0x6a4a30), kit, V(sx, 0.37, -1.2 + sz));
mesh(new THREE.BoxGeometry(0.7, 1.75, 0.65), std(0xeceae4, { roughness: 0.35 }), kit, V(-1.75, 0.875, -1.6)); mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), std(0xaaaaaa, { metalness: 0.8 }), kit, V(-1.42, 1.2, -1.27));
mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ map: skyNight, toneMapped: false }), kit, V(0.9, 1.55, -2.19), { cast: false });
mesh(new THREE.BoxGeometry(1.2, 0.06, 0.08), std(0xf2f0ea), kit, V(0.9, 1.55, -2.17)); mesh(new THREE.BoxGeometry(0.06, 1.1, 0.08), std(0xf2f0ea), kit, V(0.9, 1.55, -2.17));
for (let i = 0; i < 3; i++) mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 20), std(0xf4f0e8, { roughness: 0.3 }), kit, V(-0.35 + i * 0.35, 0.79, -1.2));
const plate = mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.025, 24), std(0xf4f0e8, { roughness: 0.3 }), kit, V(0, 1.4, 0.2));
const shards = []; for (let i = 0; i < 22; i++) { const g = new THREE.BufferGeometry(); const r = rng(i * 9 + 4); const s = 0.03 + r() * 0.05; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, s, 0, r() * s, r() * s, 0, s], 3)); g.computeVertexNormals();
  const m = mesh(g, std(0xf4f0e8, { roughness: 0.3, side: THREE.DoubleSide }), kit, V(0, 0, 0), { cast: false }); m.userData.v = V((r() - 0.5) * 3, 1 + r() * 1.6, (r() - 0.5) * 3); m.userData.rv = V(r() * 9, r() * 9, r() * 9); m.visible = false; shards.push(m); }
const kitL = new THREE.SpotLight(0xffc070, 0, 8, 1.3, 0.8, 1.2); kitL.position.set(XK, 2.5, -0.5); kitL.target.position.set(XK, 0, -0.3); kitL.castShadow = true; kitL.shadow.mapSize.set(1024, 1024); kitL.shadow.bias = -0.0006; kitL.shadow.radius = 4; scene.add(kitL, kitL.target);
mesh(new THREE.ConeGeometry(0.3, 0.25, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xe07a3a, emissive: 0xff8a3a, emissiveIntensity: 1.2, side: THREE.DoubleSide }), kit, V(0, 2.4, -0.5), { cast: false });

// --- the landing outside Petro's door (G_key) ---
const landg = new THREE.Group(); landg.position.x = XL; scene.add(landg);
mesh(new THREE.PlaneGeometry(5, 4), texMat(tile(floorTileTex, 3, 2.4), { bumpScale: 1, rough: 0.5 }), landg, V(0, 0, 1.5)).rotation.x = -Math.PI / 2;
mesh(new THREE.PlaneGeometry(5, 2.8), texMat(tile(landWallTex, 2, 1), { bumpScale: 0.8 }), landg, V(0, 1.4, -0.05));
mesh(new THREE.PlaneGeometry(4, 2.8), texMat(tile(landWallTex, 1.6, 1), { bumpScale: 0.8 }), landg, V(-2.5, 1.4, 1.5)).rotation.y = Math.PI / 2;
const ldoor = mesh(new THREE.BoxGeometry(0.98, 2.12, 0.07), texMat(tile(leatherTex, 1, 1), { bumpScale: 3, rough: 0.55 }), landg, V(0, 1.06, 0));
mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ map: label('27', { w: 128, h: 80, bg: '#c8a050', fg: '#2a1d17' }), metalness: 0.6, roughness: 0.3 }), landg, V(0, 1.85, 0.04), { cast: false });
const lbrass = std(0xd8a850, { metalness: 0.9, roughness: 0.28 }); mesh(new THREE.BoxGeometry(0.1, 0.2, 0.02), lbrass, landg, V(0.33, 1.02, 0.045));
const lkey = new THREE.Group(); lkey.position.set(0.33, 0.98, 0.06); landg.add(lkey);
mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8), std(0xc8c8c0, { metalness: 0.9, roughness: 0.3 }), lkey, V(0, 0, 0.035)).rotation.x = Math.PI / 2;
mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 20), std(0xc8c8c0, { metalness: 0.9, roughness: 0.3 }), lkey, V(0, 0, 0.08));
const tagG = new THREE.Group(); tagG.position.set(0, -0.03, 0.085); lkey.add(tagG);
mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 6), std(0xc8303a), tagG, V(0, -0.02, 0));
mesh(new THREE.PlaneGeometry(0.07, 0.04), new THREE.MeshStandardMaterial({ map: label('ПЕТРО', { w: 256, h: 140, bg: '#e8dcc0', fg: '#3a2a8a', font: 700, size: 0.5 }), roughness: 0.9, side: THREE.DoubleSide }), tagG, V(0, -0.07, 0), { cast: false });
const lbulbMat = new THREE.MeshStandardMaterial({ color: 0xf0ffe8, emissive: 0xffe8c0, emissiveIntensity: 4, roughness: 0.2 });
mesh(new THREE.SphereGeometry(0.05, 14, 10), lbulbMat, landg, V(0.4, 2.45, 1.2), { cast: false });
const landL = new THREE.SpotLight(0xffe8c8, 0, 7, 1.3, 0.9, 1.4); landL.position.set(XL + 0.4, 2.4, 1.2); landL.target.position.set(XL, 0.6, 0.4); landL.castShadow = true; landL.shadow.mapSize.set(1024, 1024); landL.shadow.bias = -0.0006; scene.add(landL, landL.target);

// ---------- particles: snow / leaves / steam ----------
const flakeTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const leafTex = canvasTex(64, 64, (g, w) => { g.fillStyle = '#e07a2a'; g.beginPath(); g.ellipse(32, 32, 26, 14, 0.6, 0, 7); g.fill(); g.strokeStyle = '#8a3a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 46); g.lineTo(52, 18); g.stroke(); });
const NP = 900, partGeo = new THREE.BufferGeometry(); partGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
const parts = new THREE.Points(partGeo, new THREE.PointsMaterial({ map: flakeTex, size: 0.12, transparent: true, depthWrite: false })); parts.frustumCulled = false; scene.add(parts);
function updateParts(tt, kind) { parts.visible = !!kind; if (!kind) return; parts.material.map = kind === 'snow' ? flakeTex : leafTex; parts.material.size = kind === 'snow' ? 0.13 : 0.2; parts.material.needsUpdate = true;
  const p = partGeo.attributes.position, c = camera.position, f = V(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let i = 0; i < NP; i++) { const r = rng(i * 31 + 5); const d = 3 + r() * 26, base = c.clone().addScaledVector(f, d); const sp = kind === 'snow' ? 1.0 : 1.6;
    const x = base.x + (r() - 0.5) * d * 1.2 + Math.sin(tt * 1.3 + i) * 0.3, z = base.z + (r() - 0.5) * d * 1.2, y = c.y + 8 - ((tt * sp + r() * 16) % 16); p.setXYZ(i, x, y, z); } p.needsUpdate = true; }
const steamTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const steam = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.5 })); s.visible = false; scene.add(s); steam.push(s); }
function updateSteam(origin, tt, on) { steam.forEach((s, i) => { s.visible = on; if (!on) return; const ph = (tt * 0.6 + i / 10) % 1; s.position.set(origin.x + Math.sin(i * 2.1 + tt * 2) * 0.06 * ph, origin.y + ph * 0.32, origin.z + Math.cos(i) * 0.05); s.scale.setScalar(0.05 + ph * 0.1); s.material.opacity = 0.4 * Math.sin(ph * Math.PI); }); }

// ---------- cast ----------
const petro = new Card(PETRO, scene); petro.scale0 = 0.95;
const galya = new Card(GALYA, scene); galya.scale0 = 0.9;
const petroY = new Card(PETRO_Y, scene); petroY.scale0 = 1.0;
const galyaY = new Card(GALYA_Y, scene); galyaY.scale0 = 0.92;
const petroM = new Card(PETRO_M, scene); petroM.scale0 = 0.97;
const galyaM = new Card(GALYA_M, scene); galyaM.scale0 = 0.92;
const baba1 = new Card(BABA1, scene); baba1.scale0 = 0.88;
const baba2 = new Card(BABA2, scene); baba2.scale0 = 0.88;

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x3a4a80, 0x1a1410, 0.4); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x8aa0ff, 0); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0005; moon.shadow.radius = 3;
Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 }); scene.add(moon, moon.target);
const tvL = new THREE.PointLight(0x7aa8ff, 0, 5, 1.3); tvL.position.copy(flatP.W(-0.8, 0.9, 2.55)); scene.add(tvL);
const hallL = new THREE.PointLight(0xffd8a0, 0, 4, 1.4); hallL.position.copy(flatP.W(0.25, 2.2, 5.0)); scene.add(hallL);
const faceL = new THREE.PointLight(0xffc890, 0, 3, 1.5); scene.add(faceL);
const flats = [flatP, flatG, flatD];
const allLights = [hemi, moon, tvL, hallL, faceL, dormLamp, torchL, kitL, landL, ...postLs, ...entranceLs, ...flats.flatMap(f => [f.key, f.fill])];
const facadeMats = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.emissiveMap && o.material.map && o.material.map.repeat && o.material.emissive && o.material.emissive.getHex() === 0xffffff) facadeMats.push(o.material); });

const envCache = {};
function envOf(t, k) { if (!envCache[k]) { t.mapping = THREE.EquirectangularReflectionMapping; envCache[k] = pmrem.fromEquirectangular(t).texture; t.mapping = THREE.UVMapping; } return envCache[k]; }
function setRoom(f, on, k = 1) { f.key.intensity = on ? 14 * k : 0; f.fill.intensity = on ? 2.6 * k : 0; f.shadeMat.emissiveIntensity = on ? 1.6 : 0.03; f.on = on ? k : 0; }
function setSeason(s) { snowGround.visible = s === 'winter'; crownMat.color.set(s === 'winter' ? 0xdfe6ee : s === 'autumn' ? 0xc8682a : 0x2f5a22); }
// story state of the two lights at frame n (on = 1): blinks are 6 frames off
const blink = (n, list, len = 6) => list.some(f => n >= f && n < f + len);
function lights(n, id) {
  let p = 1, g = 1, tv = 0;
  if (blink(n, P_CLICKS)) p = 0;
  if (blink(n, G_ANSWER)) g = 0;
  if (id === 'Y_snow' || id === 'Y_leaves') { const k = (n - 185) % 40; if ([4, 10, 16].some(f => k >= f && k < f + 3)) g = 0; if ([22, 28, 34].some(f => k >= f && k < f + 3)) p = 0; }
  if (id === 'G_click') { if (blink(n, [948, 960, 972])) g = 0; if (blink(n, [956, 968, 980])) p = 0; }
  if (n >= 989 && n < 1562) { p = 0; tv = 1; }
  if (n >= 1156 && n < 1262 && blink(n, G_FRANTIC, 3)) g = 0;
  if (n >= G_OUT) g = 0;
  if (n >= 1685) g = 0;
  return { p, g, tv };
}
// moods: 'night' yard, 'roomP'/'roomG' (inside, night outside), 'roomPdark', 'day', 'dorm' (1979), 'kitchen', 'landing'
function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0));
  skyDome.visible = true; skyDome.material.map = m === 'day' ? skyDay : m === 'dorm' ? skyWarm : skyNight;
  scene.fog = null; renderer.toneMappingExposure = 1.15; grade.uniforms.mem.value = 0; grade.uniforms.warm.value = 0.7; grade.uniforms.cold.value = 0;
  facadeMats.forEach(mt => (mt.emissiveIntensity = m === 'day' ? 0.0 : 0.45));
  flats.forEach(f => setRoom(f, false)); beamMat.opacity = 0; lbulbMat.emissiveIntensity = 0; setSeason('summer');
  scene.environment = envOf(m === 'day' ? skyDay : skyNight, m === 'day' ? 'd' : 'n'); scene.environmentIntensity = 0.3;
  if (m === 'night' || m === 'roomP' || m === 'roomG' || m === 'roomPdark') {
    hemi.color.set(0x3a4c86); hemi.groundColor.set(0x16120e); hemi.intensity = 0.55; moon.intensity = 0.8; moon.color.set(0x8aa4ff); moon.position.set(-18, 40, 14); moon.target.position.set(0, 0, 0);
    postLs.forEach(L => (L.intensity = 26)); entranceLs.forEach(L => (L.intensity = 14));
    scene.fog = new THREE.Fog(0x141c34, 30, 120); grade.uniforms.cold.value = m === 'night' ? 0.4 : 0.15; renderer.toneMappingExposure = m === 'night' ? 1.3 : 1.15;
    if (m !== 'night') { hemi.intensity = 0.3; grade.uniforms.warm.value = 1.0; }
  } else if (m === 'day') {
    hemi.color.set(0xc8d4e8); hemi.groundColor.set(0x6a6250); hemi.intensity = 1.2; moon.intensity = 2.4; moon.color.set(0xf4ecdc); moon.position.set(-14, 30, -20); moon.target.position.set(0, 0, 0);
    scene.environmentIntensity = 0.6; scene.fog = new THREE.Fog(0xd8dce0, 40, 160); grade.uniforms.warm.value = 0.5; renderer.toneMappingExposure = 1.05;
  } else if (m === 'dorm') {
    hemi.color.set(0x6a5a8a); hemi.groundColor.set(0x2a1a10); hemi.intensity = 0.55; dormLamp.intensity = 28; moon.intensity = 0.5; moon.color.set(0xa0a0ff); moon.position.set(XM - 15, 30, 25); moon.target.position.set(XM, 0, 0);
    setRoom(flatD, true); grade.uniforms.mem.value = 1; grade.uniforms.warm.value = 1.2; renderer.toneMappingExposure = 1.25;
  } else if (m === 'kitchen') {
    hemi.color.set(0x8a7a6a); hemi.groundColor.set(0x2a1a10); hemi.intensity = 0.55; kitL.intensity = 18; grade.uniforms.mem.value = 0.7; grade.uniforms.warm.value = 1.0;
  } else if (m === 'landing') {
    hemi.color.set(0x8a9a8a); hemi.groundColor.set(0x2a2218); hemi.intensity = 0.5; landL.intensity = 12; lbulbMat.emissiveIntensity = 4; grade.uniforms.warm.value = 0.9;
  }
}
const MOOD = {
  P_clock: 'roomP', P_switch: 'roomP', P_ots: 'roomP', Y_wide: 'night', Y_snow: 'night', Y_leaves: 'night', Y_bench: 'night',
  G_room: 'roomG', G_photo: 'roomG', M_dorm: 'dorm', M_torch: 'dorm', M_three: 'dorm', M_plate: 'kitchen', M_pride: 'kitchen', M_stamp: 'kitchen', Y_apart: 'day',
  P_sigh: 'roomP', G_click: 'roomG', G_dark: 'roomG', G_clock1: 'roomG', G_clock5: 'roomG', G_frantic: 'roomG', Y_signal: 'night', Y_out: 'night',
  Y_run: 'night', G_pot: 'night', G_key: 'landing', P_sleep: 'roomPdark', P_wake: 'roomPdark', P_door: 'roomP', P_two: 'roomP', Y_final1: 'night', Y_final2: 'night',
};

// ---------- camera (eye level or slightly above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2));
  setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0022 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const pick = (n, arr, every = 18) => arr[Math.floor(n / every) % arr.length];
const WP = (x, y, z) => flatP.W(x, y, z), WG = (x, y, z) => flatG.W(x, y, z), WD = (x, y, z) => flatD.W(x, y, z);
const FLOOR = 8.4, SIT = -0.43;
const fmt = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// ---------- shots ----------
let camYaw = 0;
function setupShot(id, n, t) {
  const mood = MOOD[id]; applyMood(mood);
  cards.forEach(c => c.reset());
  rollAmp = 0.03; faceL.intensity = 0; zs.forEach(z => (z.visible = false)); updateSteam(V(0, 0, 0), 0, false); shards.forEach(s => (s.visible = false)); plate.visible = false;
  if (mood === 'kitchen') { faceL.intensity = 2.0; faceL.color.set(0xffc890); faceL.position.set(XK, 1.8, 1.4); }
  lkey.rotation.z = 0; flatP.sw.rotation.x = 0; flatG.sw.rotation.x = 0; drawTV(n, 'bars'); setWallClock(21, 0); setGClock('21:00');
  const tt = n / FPS, L = lights(n, id);
  if (mood !== 'day' && mood !== 'dorm' && mood !== 'kitchen' && mood !== 'landing') { setRoom(flatP, L.p === 1); setRoom(flatG, L.g === 1); tvL.intensity = L.tv ? 1.6 + Math.sin(n * 1.3) * 0.5 + Math.sin(n * 3.1) * 0.3 : 0; if (L.tv) drawTV(n, 'static'); }
  let parts = null;
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'P_clock': { // the minute hand reaches 21:00, the pendulum swings
      setWallClock(20, Math.min(60, 58 + 2 * smooth(n / 18))); pend.rotation.z = Math.sin(tt * 6) * 0.25;
      const c = WP(-1.42, 1.9, 1.2); cam(WP(-0.55, 2.02, 1.55), WP(-0.68, 1.98, 1.4), c, c.clone().add(V(0, -0.02, 0)), t, 50); setFocus(0.85, 1.4); break; }
    case 'P_switch': { // three clicks: the room goes dark and light again
      const off = blink(n, P_CLICKS); flatP.sw.rotation.x = off ? 0.5 : 0;
      petro.at(...WP(0.82, 0, 0.78).toArray()).set({ arms: 'switch', expr: n < 60 ? 'neutral' : pick(n, ['determined', 'neutral', 'smile'], 12) });
      if (off) { faceL.intensity = 0.6; faceL.color.set(0x8aa4ff); faceL.position.copy(WP(0.2, 1.7, 0.4)); }
      cam(WP(-0.72, 1.78, 2.75), WP(-0.58, 1.74, 2.4), WP(0.55, 1.4, 0.55), WP(0.6, 1.42, 0.5), t, 62); break; }
    case 'P_ots': { // he looks out: the window across blinks three times
      petro.at(...WP(0.6, 0, 1.2).toArray()).set({ expr: n < 128 ? 'listen' : n < 142 ? 'neutral' : 'smile', arms: 'down' });
      cam(WP(0.22, 1.74, 2.7), WP(0.18, 1.72, 2.45), WP(-0.3, 1.45, -24), WP(-0.3, 1.47, -24), t, 58); setFocus(14, 0.8); break; }
    case 'Y_wide': { // the yard: her window answers
      cam(V(-3, 4.6, 6), V(-2.2, 6.8, 3.6), V(1.5, 9.5, -12), V(1.5, 9.8, -12), t, 60, 0.02); break; }
    // ---------------- 11 years ----------------
    case 'Y_snow': { setSeason('winter'); parts = 'snow';
      cam(V(-4.2, 3.6, 4.2), V(-3, 4.4, 2.4), V(1.5, 9.2, -12), V(1.5, 9.6, -12), t, 62, 0.02); break; }
    case 'Y_leaves': { setSeason('autumn'); parts = 'leaves';
      cam(V(-1.5, 4.6, -5.5), V(-0.8, 5.2, -3.8), V(1.5, 9.2, 12), V(1.5, 9.6, 12), t, 62, 0.02); break; }
    case 'Y_bench': { // the neighbours: «he's lost it»
      baba1.at(-9.05, -0.34, -10.32).set({ legs: 'none', arms: n > 335 ? 'crazy' : 'down', expr: n > 335 ? 'smug' : 'neutral' });
      baba2.at(-8.15, -0.34, -10.32).set({ legs: 'none', expr: n > 345 ? 'smug' : pick(n, ['neutral', 'sad'], 14), arms: 'crossed' }); baba2.tilt = n > 345 ? Math.sin(n * 0.5) * 0.06 : 0;
      faceL.intensity = 1.2; faceL.position.set(-8.6, 2.0, -9.0); faceL.color.set(0xffc080);
      cam(V(-7.2, 1.5, -7.0), V(-7.7, 1.45, -7.6), V(-8.6, 1.0, -10.3), V(-8.6, 1.05, -10.3), t, 56); break; }
    // ---------------- who lives across ----------------
    case 'G_room': { // through her window into the room
      galya.at(...WG(0.45, 0, 2.35).toArray()).set({ arms: 'hips', expr: n < 410 ? 'smile' : 'shy' });
      cam(WG(-0.37, 1.66, -4.2), WG(-0.37, 1.6, 1.55), WG(0.3, 1.45, 2.4), WG(0.4, 1.4, 2.4), t, 60, 0.015); break; }
    case 'G_photo': { // the wedding photo, 1980
      galya.at(...WG(-0.2, 0, 2.6).toArray()).set({ expr: 'shy' });
      const ph = WG(1.2, 1.04, 1.76); cam(WG(0.72, 1.16, 1.98), WG(0.86, 1.1, 1.86), ph, ph, t, 50); setFocus(0.4, 1.4); break; }
    // ---------------- 1979 ----------------
    case 'M_dorm': case 'M_torch': case 'M_three': {
      const tip = V(XM - 0.62, 1.86, 6.0), win = WD(0, 1.45, 0.3);
      petroY.at(XM - 0.95, 0, 6.05).set({ arms: 'torch', torchOn: true, expr: id === 'M_three' ? 'shy' : pick(n, ['smile', 'determined'], 20), legs: 'stand' });
      galyaY.at(...WD(-0.38, 0, 0.7).toArray()).set({ arms: id === 'M_three' && n > 680 ? 'wave' : 'down', expr: id === 'M_three' && n >= T_FLASH[0] ? 'shy' : 'smile' });
      let on = 1; if (id === 'M_three') on = T_FLASH.some(f => n >= f && n < f + 4) ? 1.6 : 0.0;
      beam.position.copy(tip); beam.lookAt(win); beam.scale.set(1, 1, tip.distanceTo(win)); beamMat.opacity = 0.13 * on;
      torchL.position.copy(tip); torchL.target.position.copy(win); torchL.intensity = 90 * on;
      if (id === 'M_dorm') cam(V(XM + 7, 4.0, 16), V(XM + 5.6, 4.3, 13.4), V(XM - 1, 4.0, 0), V(XM - 1.2, 4.2, 0), t, 60);
      else if (id === 'M_torch') { faceL.intensity = 1.6; faceL.color.set(0xffd0a0); faceL.position.set(XM - 0.6, 2.4, 5.2); cam(V(XM - 0.2, 4.6, 2.7), V(XM - 0.4, 4.2, 3.3), V(XM - 0.95, 1.2, 6.0), V(XM - 0.95, 1.3, 6.0), t, 56); }
      else { faceL.intensity = 1.0; faceL.color.set(0xfff0c0); faceL.position.copy(WD(-0.38, 1.7, -0.4)); const g0 = WD(-0.38, 1.52, 0.7); cam(g0.clone().add(V(0.3, 0.12, 2.6)), g0.clone().add(V(0.05, 0.1, 2.0)), g0, g0, t, 54); }
      break; }
    // ---------------- the quarrel ----------------
    case 'M_plate': {
      petroM.at(XK - 0.65, 0, -0.35).set({ arms: n < PLATE ? 'throw' : 'crossed', expr: 'yell' });
      galyaM.at(XK + 0.7, 0, -0.25).set({ arms: n < PLATE ? 'crossed' : 'up', expr: n < PLATE ? 'yell' : 'shock' }); galyaM.flip = true;
      if (n < PLATE) { const k = (n - 700) / (PLATE - 700); plate.visible = true; plate.position.set(lerp(-0.4, 0.0, k), 1.9 + k * 0.4 - k * k * 2.28, lerp(-0.2, 0.25, k)); plate.rotation.set(k * 6, 0, k * 3); }
      else { const a = (n - PLATE) / FPS; shards.forEach(s => { s.visible = true; const v = s.userData.v; s.position.set(v.x * a * 0.5, Math.max(0.01, 0.03 + v.y * a - 4.9 * a * a), 0.25 + v.z * a * 0.5); s.rotation.set(s.userData.rv.x * a, s.userData.rv.y * a, s.userData.rv.z * a); }); }
      cam(V(XK + 0.15, 1.7, 2.7), V(XK + 0.05, 1.62, 2.25), V(XK, 1.1, -0.2), V(XK, 0.9, 0), t, 60); break; }
    case 'M_pride': { // chins up, backs turned
      petroM.at(XK - 0.75, 0, -0.4).set({ arms: 'crossed', expr: 'smug' }); petroM.tilt = 0.14;
      galyaM.at(XK + 0.75, 0, -0.35).set({ arms: 'crossed', expr: 'smug' }); galyaM.tilt = -0.14; galyaM.flip = true;
      const a = (n - PLATE) / FPS; shards.forEach(s => { s.visible = true; const v = s.userData.v, b = Math.min(a, 0.6); s.position.set(v.x * b * 0.5, 0.01, 0.25 + v.z * b * 0.5); s.rotation.set(Math.PI / 2, 0, s.userData.rv.z); });
      cam(V(XK, 1.66, 3.3), V(XK, 1.62, 2.9), V(XK, 1.3, -0.3), V(XK, 1.32, -0.3), t, 66); break; }
    case 'M_stamp': { petroM.at(XK - 0.75, 0, -0.4).set({ arms: 'crossed', expr: 'smug' }); cam(V(XK, 1.6, 1.8), V(XK, 1.6, 1.6), V(XK, 1.2, -1.2), V(XK, 1.2, -1.2), t, 60); setFocus(0.5, 3); break; }
    case 'Y_apart': { // daytime: two suitcases, two entrances
      const k = smooth(t) * 0.85 + t * 0.15;
      petro.at(-6.1, 0, lerp(0.7, 8.5, k)).set({ arms: 'suitcase', legs: Math.floor(n / 6) % 2 ? 'walk' : 'stand', expr: 'grumpy', caseColor: '#5a4a3a' });
      galya.at(-5.9, 0, lerp(-0.7, -7.8, k)).set({ arms: 'suitcase', legs: Math.floor(n / 6 + 1) % 2 ? 'walk' : 'stand', expr: t > 0.45 && t < 0.75 ? 'sad' : 'grumpy', caseColor: '#8a3a4a' });
      cam(V(-4.6, 5.6, -9.4), V(-4.8, 6.6, -9.8), V(-6, 0.4, 0.5), V(-6, 0.2, 2.0), t, 64, 0.01); break; }
    // ---------------- the ritual ----------------
    case 'P_sigh': { // ashamed to call
      const reach = n > 903 && n < 922; petro.at(...WP(0.45, SIT, 2.62).toArray()).set({ legs: 'none', arms: reach ? 'reach' : 'armrest', expr: reach ? 'worried' : n < 903 ? 'sad' : 'grumpy' });
      cam(WP(-0.62, 1.48, 1.25), WP(-0.5, 1.44, 1.45), WP(0.6, 0.98, 2.45), WP(0.62, 0.98, 2.45), t, 62); break; }
    case 'G_click': { // …but not to blink is impossible
      setGClock('21:00'); const off = blink(n, [948, 960, 972]); flatG.sw.rotation.x = off ? 0.5 : 0;
      galya.at(...WG(0.82, 0, 0.78).toArray()).set({ arms: 'switch', expr: pick(n, ['shy', 'smile'], 16) });
      if (off) { faceL.intensity = 0.6; faceL.color.set(0x8aa4ff); faceL.position.copy(WG(0.2, 1.7, 0.4)); }
      cam(WG(-0.7, 1.74, 2.6), WG(-0.56, 1.7, 2.25), WG(0.5, 1.4, 0.55), WG(0.52, 1.42, 0.5), t, 62); break; }
    // ---------------- his window stays dark ----------------
    case 'G_dark': {
      galya.at(...WG(0.6, 0, 1.2).toArray()).set({ expr: pick(n, ['listen', 'worried', 'listen'], 26), arms: 'down' });
      cam(WG(0.22, 1.74, 2.7), WG(0.18, 1.72, 2.45), WG(-0.3, 1.45, -24), WG(-0.3, 1.47, -24), t, 58); setFocus(14, 0.8); break; }
    case 'G_clock1': { setGClock('21:01'); const c = WG(0.05, 0.93, 0.45); cam(WG(-0.08, 1.06, 0.95), WG(-0.02, 1.03, 0.82), c, c, t, 50); setFocus(0.4, 1.4); break; }
    case 'G_clock5': { setGClock('21:05'); galya.at(...WG(0.5, 0, 1.05).toArray()).set({ expr: 'worried', arms: 'cover' });
      const c = WG(0.05, 0.93, 0.45); cam(WG(-0.06, 1.05, 0.9), WG(-0.35, 1.62, 2.3), c, WG(0.45, 1.5, 1.05), t, 52); break; }
    case 'G_frantic': { // she clicks and clicks
      flatG.sw.rotation.x = L.g ? 0 : 0.5; galya.at(...WG(0.82, 0, 0.72).toArray()).set({ arms: 'switch', expr: pick(n, ['terror', 'worried'], 9) }); galya.mesh.position.x = Math.sin(n * 2.3) * 0.006;
      if (!L.g) { faceL.intensity = 0.5; faceL.color.set(0x8aa4ff); faceL.position.copy(WG(0.2, 1.7, 0.4)); }
      cam(WG(0.05, 1.68, 1.75), WG(0.15, 1.66, 1.5), WG(0.78, 1.45, 0.6), WG(0.8, 1.46, 0.6), t, 58); break; }
    case 'Y_signal': { cam(V(-2, 6.6, 2.2), V(-1.4, 7.4, 0.2), V(1.5, 9.8, -12), V(1.5, 9.9, -12), t, 58); break; }
    case 'Y_out': { cam(V(0.2, 9.7, -4.6), V(0.6, 9.8, -6.4), V(1.5, 9.85, -12), V(1.5, 9.85, -12), t, 56); break; }
    // ---------------- she runs ----------------
    case 'Y_run': case 'G_pot': {
      const run = id === 'Y_run', z = run ? lerp(-7.5, 1.0, t) : lerp(1.6, 4.6, t), ph = Math.floor(n / 4) % 2;
      galya.at(-6, 0, z).set({ arms: 'pot', slippers: '#f08aa8', legs: ph ? 'walk' : 'jump', expr: run ? pick(n, ['determined', 'worried'], 16) : 'determined' });
      galya.mesh.position.y = Math.abs(Math.sin(n * Math.PI / 8)) * 0.07; galya.tilt = 0.06;
      updateSteam(V(-6.05, 0.98, z + 0.12), tt, true); faceL.intensity = 2.2; faceL.color.set(0xffc080); faceL.position.set(-4.6, 2.0, z + 0.4);
      if (run) cam(V(-3.5, 1.75, z - 1.6), V(-3.5, 1.75, z - 1.6), V(-6, 1.15, z + 0.6), V(-6, 1.15, z + 0.6), 0.5, 60);
      else cam(V(-4.7, 1.55, z + 1.3), V(-4.7, 1.55, z + 1.3), V(-6, 1.0, z), V(-6, 1.0, z), 0.5, 54);
      break; }
    case 'G_key': { // the key she kept for eleven years
      galya.at(XL + 0.95, 0, 0.75).set({ arms: 'pot', expr: n > 1440 ? 'shy' : 'determined', slippers: '#f08aa8' });
      lkey.rotation.z = -smooth((n - 1415) / 36) * Math.PI * 2; tagG.rotation.z = Math.sin(n * 0.35) * 0.3 * (n > 1415 ? 1 : 0.3);
      const k = V(XL + 0.33, 0.98, 0.08);
      if (t < 0.4) cam(V(XL - 0.3, 1.75, 2.9), V(XL - 0.15, 1.72, 2.6), V(XL + 0.6, 1.3, 0.6), V(XL + 0.6, 1.3, 0.6), t / 0.4, 58);
      else { const u = (t - 0.4) / 0.6; cam(k.clone().add(V(-0.12, 0.14, 0.5)), k.clone().add(V(-0.06, 0.08, 0.3)), k, k, u, 52); setFocus(k.distanceTo(camera.position), 1.2); } break; }
    // ---------------- he just fell asleep ----------------
    case 'P_sleep': {
      petro.at(...WP(0.45, SIT, 2.62).toArray()).set({ legs: 'none', arms: 'armrest', expr: 'snore', talk: 0.5 + 0.5 * Math.sin(n * 0.25) }); petro.tilt = -0.12;
      faceL.intensity = 0.8; faceL.color.set(0x8aa8ff); faceL.position.copy(WP(-0.3, 1.2, 2.5));
      zs.forEach((z, i) => { const ph = ((tt * 0.5) + i / 3) % 1; z.visible = true; z.position.copy(WP(0.35 + ph * 0.3, 1.25 + ph * 0.6, 2.55)); z.scale.setScalar(0.08 + ph * 0.1); z.material.opacity = Math.sin(ph * Math.PI); });
      cam(WP(-0.62, 1.45, 1.3), WP(-0.45, 1.4, 1.62), WP(0.45, 0.95, 2.6), WP(0.45, 0.98, 2.6), t, 56); break; }
    case 'P_wake': { // the light snaps on — he wakes
      const on = n >= 1562; if (on) { setRoom(flatP, true); tvL.intensity = 0.6; }
      const a = n - 1562; petro.at(...WP(0.45, SIT, 2.62).toArray()).set({ legs: 'none', arms: on && a < 14 ? 'up' : 'armrest', expr: !on ? 'snore' : a < 20 ? 'shock' : 'listen', talk: 0.6 });
      if (on && a < 10) petro.mesh.position.y = Math.sin(a / 10 * Math.PI) * 0.12; petro.tilt = on ? 0 : -0.12;
      if (!on) { faceL.intensity = 0.8; faceL.color.set(0x8aa8ff); faceL.position.copy(WP(-0.3, 1.2, 2.5)); }
      cam(WP(-0.05, 1.38, 1.85), WP(0.02, 1.35, 1.98), WP(0.45, 1.05, 2.62), WP(0.45, 1.06, 2.62), t, 50); break; }
    case 'P_door': { // she stands in the doorway with the pot
      hallL.intensity = 3; faceL.intensity = 2.2; faceL.color.set(0xffc890); faceL.position.copy(WP(0.15, 1.75, 3.2)); galya.at(...WP(0.25, 0, 4.05).toArray()).set({ arms: 'pot', slippers: '#f08aa8', expr: t < 0.35 ? 'worried' : t < 0.7 ? 'determined' : 'smile' });
      galya.mesh.position.y = Math.abs(Math.sin(n * 0.4)) * 0.015 * (1 - t); updateSteam(WP(0.25, 1.15, 4.0), tt, true);
      cam(WP(-0.5, 1.62, 2.0), WP(-0.42, 1.6, 2.4), WP(0.25, 1.45, 4.05), WP(0.25, 1.45, 4.05), t, 56); break; }
    case 'P_two': { // «Тарілку принесла?»
      petro.at(...WP(0.45, SIT, 2.62).toArray()).set({ legs: 'none', arms: 'armrest', expr: 'grumpy', talk: n < 1684 ? talk(n) : 0 });
      galya.at(...WP(-0.3, 0, 3.15).toArray()).set({ arms: 'pot', slippers: '#f08aa8', expr: n < 1662 ? 'shock' : 'happy' }); updateSteam(WP(-0.3, 1.15, 3.1), tt, true);
      cam(WP(-0.92, 1.56, 1.2), WP(-0.78, 1.53, 1.45), WP(0.1, 1.15, 2.85), WP(0.1, 1.15, 2.85), t, 56); break; }
    // ---------------- one window ----------------
    case 'Y_final1': case 'Y_final2': {
      petro.at(...WP(-0.38, 0, 1.05).toArray()).set({ expr: 'shy', arms: 'down' }); galya.at(...WP(0.42, 0, 1.15).toArray()).set({ expr: 'happy', arms: 'down' });
      updateSteam(WP(0.0, 1.05, 0.42), tt, true); faceL.intensity = 1.8; faceL.color.set(0xffc890); faceL.position.copy(WP(0.0, 1.9, 0.55));
      if (id === 'Y_final1') cam(WP(0.05, 1.62, -1.5), WP(0.08, 1.7, -4.6), WP(0.02, 1.45, 1.1), WP(0.02, 1.42, 1.1), t, 52);
      else { const k = smooth(t * 1.6); facadeMats.forEach(m => (m.emissiveIntensity = 0.45 * (1 - k))); cam(V(1.55, 10.3, 7.0), V(1.2, 14.5, -9.5), V(1.5, 9.9, 12), V(1.5, 11.5, 12), t, 58, 0.015); }
      break; }
  }
  if (camYaw) camera.rotateY(camYaw);
  skyDome.position.copy(camera.position);
  updateParts(tt, parts);
  // the window glow is a halo seen from outside only
  for (const f of flats) { const d = camera.position.distanceTo(f.glow.position); f.glow.material.opacity = 0.35 * (f.on || 0) * clamp01((d - 3) / 5); f.glow.visible = f.glow.material.opacity > 0.01; }
  cards.forEach(c => { if (c.group.visible) { c.group.scale.setScalar(c.scale0 || 1); billboard(c, camera.position); } });
}

// ---------- 2D inserts and overlays ----------
function drawCounter(ctx, n) { // «4 000 вечорів» scoreboard (STYLE §3)
  const k = smooth((n - 190) / 108), v = Math.round(1 + k * 4014), yr = 2014 + Math.floor(k * 11);
  ctx.save(); ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.085}px Inter`; ctx.lineJoin = 'round';
  ctx.lineWidth = H * 0.012; ctx.strokeStyle = '#1a1414'; ctx.shadowColor = 'rgba(255,190,90,0.8)'; ctx.shadowBlur = H * 0.03;
  const txt = v.toLocaleString('uk-UA').replace(/\s/g, ' '); ctx.strokeText(txt, W / 2, H * 0.2); ctx.fillStyle = '#ffd88a'; ctx.fillText(txt, W / 2, H * 0.2);
  ctx.shadowBlur = 0; ctx.font = `800 ${H * 0.028}px Inter`; ctx.lineWidth = H * 0.008; ctx.strokeText(`вечір · ${yr}`, W / 2, H * 0.245); ctx.fillStyle = '#ffffff'; ctx.fillText(`вечір · ${yr}`, W / 2, H * 0.245);
  ctx.restore();
}
function drawTorchWords(ctx, n) { // the three flashes spell «Я · ТЕБЕ · КОХАЮ»
  const words = ['Я', 'ТЕБЕ', 'КОХАЮ'];
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  words.forEach((w, i) => { const a = n - T_FLASH[i]; if (a < 0) return; const s = a < 5 ? 1.35 - a * 0.07 : 1, fs = H * 0.06 * s;
    ctx.font = `900 ${fs}px Inter`; ctx.shadowColor = 'rgba(255,240,180,0.95)'; ctx.shadowBlur = H * 0.03; ctx.fillStyle = '#fff6d0'; ctx.fillText(w, W / 2, H * (0.16 + i * 0.075)); });
  ctx.restore();
}
function drawStamp(ctx, n) { // divorce certificate + stamp
  ctx.save(); ctx.fillStyle = 'rgba(30,20,14,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H * 0.44); ctx.rotate(-0.04 + Math.sin(n * 0.2) * 0.004);
  const pw = W * 0.78, ph = pw * 1.3; ctx.fillStyle = '#f2ead6'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = W * 0.03; ctx.fillRect(-pw / 2, -ph / 2, pw, ph); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = W * 0.006; ctx.strokeRect(-pw / 2 + W * 0.02, -ph / 2 + W * 0.02, pw - W * 0.04, ph - W * 0.04);
  ctx.fillStyle = '#2a2a4a'; ctx.textAlign = 'center'; ctx.font = `900 ${pw * 0.07}px Inter`; ctx.fillText('СВІДОЦТВО', 0, -ph * 0.32); ctx.font = `700 ${pw * 0.045}px Inter`; ctx.fillText('про розірвання шлюбу', 0, -ph * 0.25);
  ctx.textAlign = 'left'; ctx.font = `700 ${pw * 0.045}px Inter`; ctx.fillText('Петро', -pw * 0.38, -ph * 0.1); ctx.fillText('Галина', -pw * 0.38, ph * 0.0);
  ctx.fillStyle = '#8a8aa0'; for (let i = 0; i < 4; i++) ctx.fillRect(-pw * 0.38, ph * (0.1 + i * 0.06), pw * (0.7 - (i % 2) * 0.2), pw * 0.012);
  const a = n - STAMP; if (a >= 0) { const s = a < 4 ? 2.2 - a * 0.3 : 1; ctx.save(); ctx.translate(pw * 0.12, ph * 0.22); ctx.rotate(-0.25); ctx.scale(s, s); ctx.globalAlpha = a < 4 ? 0.6 + a * 0.1 : 1;
    ctx.strokeStyle = '#c8202a'; ctx.lineWidth = pw * 0.018; ctx.beginPath(); ctx.arc(0, 0, pw * 0.2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, pw * 0.16, 0, 7); ctx.stroke();
    ctx.fillStyle = '#c8202a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${pw * 0.055}px Inter`; ctx.fillText('РОЗІРВАНО', 0, 0); ctx.restore(); }
  ctx.restore();
}

// ---------- render & transitions ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
function prevShot(s) { return SHOTS[SHOTS.indexOf(s) - 1]; }
function renderShot(s, n, sub = 0) { setupShot(s.id, n + sub, (n + sub - s.f0) / (s.f1 - s.f0)); composer.render(); }
const WHIP = 2, WHIP_SUB = 16;
function whipAt(n) { for (const s of SHOTS) { if (!s.whip) continue; const d = n - s.f0; if (d >= -WHIP && d < WHIP) return { s, dir: s.whip, w: d < 0 ? (WHIP + d + 1) / WHIP : (WHIP - d) / WHIP, into: d >= 0 }; } return null; }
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
function grab(to) { to.drawImage(renderer.domElement, 0, 0); }
window.renderFrame = (n, { subs = true } = {}) => {
  const s = shotAt(n), d = n - s.f0, pv = prevShot(s);
  const wp = whipAt(n);
  if (wp) { // whip pan: directional blur from many sub-renders, 2 + 2 frames
    const sh = wp.into ? wp.s : prevShot(wp.s);
    for (let i = 0; i < WHIP_SUB; i++) { const f = i / (WHIP_SUB - 1) - 0.5, w = Math.max(0, wp.w + (wp.into ? -f : f) / WHIP);
      camYaw = (wp.into ? 1 : -1) * wp.dir * Math.pow(w, 1.5) * 0.5; renderShot(sh, n, f); octx.globalAlpha = 1 / (i + 1); octx.drawImage(renderer.domElement, 0, 0); }
    octx.globalAlpha = 1; camYaw = 0;
  } else if (s.dissolveIn && d < s.dissolveIn && pv) {
    renderShot(pv, n); grab(tctx); renderShot(s, n); octx.globalAlpha = 1; octx.drawImage(tmp, 0, 0); octx.globalAlpha = (d + 1) / (s.dissolveIn + 1); grab(octx); octx.globalAlpha = 1;
  } else {
    renderShot(s, n); grab(octx);
    if (s.flash && d < 6) { octx.fillStyle = `rgba(255,236,200,${1 - d / 6})`; octx.fillRect(0, 0, W, H); }
  }
  if (s.id === 'Y_snow' || s.id === 'Y_leaves') drawCounter(octx, n);
  if (s.id === 'M_three') drawTorchWords(octx, n);
  if (s.id === 'M_stamp') drawStamp(octx, n);
  if (s.id === 'M_three' && T_FLASH.some(f => n >= f && n < f + 2)) { octx.fillStyle = 'rgba(255,246,210,0.35)'; octx.fillRect(0, 0, W, H); }
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
