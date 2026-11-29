// «Совість у шафі» — the scene. Follows style/STYLE.md rev. 4; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, OLIA, OLIA_PJ, SOVIST, OLD_ME, NEW_ME } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, SNOOZE, PUFF, STUB, RIP } from './timeline.js';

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
// BEDROOM at the origin (back wall z = −2.4, wardrobe against it, bed on the right, window on the left wall).
// DIAGRAM studio («ефект нового початку») at x = 200.
const XD = 200;
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, w, h }; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// --- textures ---
const roomWallTex = canvasTex(256, 512, (g, w, h) => { // dusty-rose wallpaper with tiny stars
  g.fillStyle = '#d9a3a0'; g.fillRect(0, 0, w, h); fbm(g, w, h, 51, ['#c98e8c', '#e8b8b4'], 1600, 1, 5);
  g.fillStyle = 'rgba(255,240,220,0.55)'; const r = rng(52); for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 4; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rr = k % 2 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
});
const woodTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#b88a5a'; g.fillRect(0, 0, w, h); const r = rng(53);
  for (let x = 0; x < w; x += 3) { g.strokeStyle = `rgba(${90 + r() * 40},${55 + r() * 25},${30 + r() * 15},${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 8 - 4, h * 0.3, x + r() * 8 - 4, h * 0.6, x, h); g.stroke(); } });
const birchTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#efe4d2'; g.fillRect(0, 0, w, h); const r = rng(56); for (let x = 0; x < w; x += 4) { g.strokeStyle = `rgba(${150 + r() * 40},${120 + r() * 30},${90 + r() * 20},${0.12 + r() * 0.15})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 8 - 4, h * 0.3, x + r() * 8 - 4, h * 0.6, x, h); g.stroke(); } });
const paintTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#8cc8b4'; g.fillRect(0, 0, w, h); fbm(g, w, h, 57, ['#7ab8a4', '#a0d8c4', '#80bca8'], 2500, 1, 5); g.strokeStyle = 'rgba(40,80,70,0.25)'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48); });
const rugTex = canvasTex(512, 512, (g, w) => { const c = w / 2; for (let i = 9; i >= 0; i--) { g.fillStyle = ['#e8d8c0', '#7ab0a8', '#e8a070', '#f0e6d4', '#5a8a90'][i % 5]; g.beginPath(); g.arc(c, c, 26 + i * 24, 0, 7); g.fill(); } fbm(g, w, w, 54, ['#ffffff', '#3a2a20'], 3000, 1, 3); });
const sheetTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2e8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#e88aa8'; const r = rng(55); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y + 6); g.bezierCurveTo(x - 10, y - 4, x - 4, y - 10, x, y - 3); g.bezierCurveTo(x + 4, y - 10, x + 10, y - 4, x, y + 6); g.fill(); } });
const posterTex = canvasTex(384, 512, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1d17'; g.textAlign = 'center';
  g.font = '900 64px Inter'; g.fillText('ПОЧНИ', w / 2, 150); g.fillText('З ПОНЕ-', w / 2, 240); g.fillText('ДІЛКА!', w / 2, 330); g.fillStyle = '#e2557a'; g.beginPath(); g.moveTo(w / 2 - 60, 380); g.lineTo(w / 2 + 70, 380); g.lineTo(w / 2 + 70, 360); g.lineTo(w / 2 + 120, 410); g.lineTo(w / 2 + 70, 460); g.lineTo(w / 2 + 70, 440); g.lineTo(w / 2 - 60, 440); g.fill(); });
const memberTex = i => canvasTex(256, 160, (g, w, h) => { const cols = ['#2fb3a0', '#e2557a', '#4f7ad8']; g.fillStyle = cols[i]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, 96, w, 18);
  g.fillStyle = '#ffffff'; g.font = '900 30px Inter'; g.fillText('СПОРТЗАЛ', 16, 46); g.font = '700 20px Inter'; g.fillText('АБОНЕМЕНТ · 12 міс', 16, 80); g.font = '900 22px Inter'; g.fillText(`№ ${i + 1}`, 16, 146);
  g.fillStyle = '#f2c230'; g.beginPath(); g.arc(214, 130, 18, 0, 7); g.fill(); });
const bookTex = canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8dcc4'; g.fillRect(w / 2 - 6, 0, 12, h);
  g.fillStyle = '#2a3a6a'; g.font = '900 28px Inter'; g.fillText('Lesson 1', 30, 50); g.font = '700 18px Inter'; ['Monday — понеділок', 'I will start…', 'tomorrow', 'next week'].forEach((s, i) => g.fillText(s, 30, 90 + i * 30));
  g.fillStyle = '#9aa0b0'; for (let i = 0; i < 6; i++) g.fillRect(w / 2 + 30, 50 + i * 30, 190 - (i % 3) * 40, 8);
  g.fillStyle = '#d43a2f'; g.font = '900 54px Inter'; g.fillText('4', w - 70, h - 30); g.fillStyle = '#2a3a6a'; g.font = '700 30px Inter'; g.fillText('3', 30, h - 30); });

// --- room shell ---
const room = new THREE.Group(); scene.add(room);
const RW = 2.5, RB = -2.4, RF = 2.4, RH = 2.8;
const floorMat = texMat(tile(parquetTex, 3, 3), { bumpScale: 1.2, rough: 0.55 });
mesh(new THREE.PlaneGeometry(2 * RW, RF - RB).rotateX(-Math.PI / 2), floorMat, room, V(0, 0, (RF + RB) / 2), { cast: false });
const wallMat = texMat(tile(roomWallTex, 4, 2), { bumpScale: 0.6 });
mesh(new THREE.PlaneGeometry(2 * RW, RH), wallMat, room, V(0, RH / 2, RB), { cast: false });                                              // back
const wl = mesh(new THREE.PlaneGeometry(RF - RB, RH), wallMat, room, V(-RW, RH / 2, 0), { cast: false }); wl.rotation.y = Math.PI / 2;   // left (window)
const wr = mesh(new THREE.PlaneGeometry(RF - RB, RH), wallMat, room, V(RW, RH / 2, 0), { cast: false }); wr.rotation.y = -Math.PI / 2;   // right
const wf = mesh(new THREE.PlaneGeometry(2 * RW, RH), wallMat, room, V(0, RH / 2, RF), { cast: false }); wf.rotation.y = Math.PI;          // front
const ceil = mesh(new THREE.PlaneGeometry(2 * RW, RF - RB).rotateX(Math.PI / 2), std(0xf0e6e0), room, V(0, RH, 0), { cast: false });
const skirt = std(0xf4ece4); for (const [p, r, l] of [[V(0, 0.05, RB + 0.01), 0, 2 * RW], [V(-RW + 0.01, 0.05, 0), Math.PI / 2, RF - RB], [V(RW - 0.01, 0.05, 0), -Math.PI / 2, RF - RB]]) { const s = mesh(box(l, 0.1, 0.02), skirt, room, p); s.rotation.y = r; }
const rug = mesh(new THREE.CircleGeometry(1.1, 48).rotateX(-Math.PI / 2), texMat(rugTex, { bumpScale: 2, rough: 1 }), room, V(-0.1, 0.006, -0.3), { cast: false });

// window (left wall) with night/morning sky behind and rain outside
const winSkyN = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1430'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(61); for (let i = 0; i < 9; i++) { const bx = i * 60 - 10, bh = 160 + r() * 200; g.fillStyle = '#141a30'; g.fillRect(bx, h - bh, 56, bh); for (let y = h - bh + 14; y < h - 10; y += 22) for (let x = bx + 8; x < bx + 50; x += 16) if (r() < 0.35) { g.fillStyle = ['#ffcf7a', '#ffe2a8', '#bfe0ff'][Math.floor(r() * 3)]; g.fillRect(x, y, 8, 10); } }
  g.fillStyle = '#fffbe8'; for (let i = 0; i < 60; i++) g.fillRect(r() * w, r() * h * 0.45, 2, 2); });
const winSkyM = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a96a8'); gr.addColorStop(1, '#b8c0c8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = rng(62); for (let i = 0; i < 9; i++) { const bx = i * 60 - 10, bh = 160 + r() * 200; g.fillStyle = '#6a7484'; g.fillRect(bx, h - bh, 56, bh); for (let y = h - bh + 14; y < h - 10; y += 22) for (let x = bx + 8; x < bx + 50; x += 16) { g.fillStyle = r() < 0.15 ? '#e8d8a8' : '#4a5464'; g.fillRect(x, y, 8, 10); } } });
const WZ0 = -1.3, WZ1 = 0.3, WY0 = 0.95, WY1 = 2.25, WZc = (WZ0 + WZ1) / 2;
const skyPlaneMat = new THREE.MeshBasicMaterial({ map: winSkyN, toneMapped: false });
const skyPlane = mesh(new THREE.PlaneGeometry(6, 5), skyPlaneMat, scene, V(-RW - 3.2, 1.6, WZc), { cast: false, receive: false }); skyPlane.rotation.y = Math.PI / 2;
{ // cut the window hole: rebuild left wall as 4 pieces
  room.remove(wl); const L = RF - RB, piece = (z0, z1, y0, y1) => { const m = mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), wallMat, room, V(-RW, (y0 + y1) / 2, (z0 + z1) / 2), { cast: false }); m.rotation.y = Math.PI / 2; };
  piece(RB, WZ0, 0, RH); piece(WZ1, RF, 0, RH); piece(WZ0, WZ1, 0, WY0); piece(WZ0, WZ1, WY1, RH);
  const fr = std(0xf6f2ea, { roughness: 0.5 });
  for (const [y, h] of [[WY0, 0.06], [WY1, 0.06], [(WY0 + WY1) / 2 + 0.2, 0.04]]) mesh(box(0.08, h, WZ1 - WZ0 + 0.06), fr, room, V(-RW + 0.02, y, WZc));
  for (const z of [WZ0, WZ1, WZc]) mesh(box(0.08, WY1 - WY0, z === WZc ? 0.04 : 0.06), fr, room, V(-RW + 0.02, (WY0 + WY1) / 2, z));
  mesh(box(0.22, 0.04, WZ1 - WZ0 + 0.2), fr, room, V(-RW + 0.1, WY0 - 0.02, WZc)); // sill
  const glass = mesh(new THREE.PlaneGeometry(WZ1 - WZ0, WY1 - WY0), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2 }), room, V(-RW - 0.01, (WY0 + WY1) / 2, WZc), { cast: false }); glass.rotation.y = Math.PI / 2;
  const cur = std(0xe8c070, { roughness: 1 }); for (const z of [WZ0 - 0.25, WZ1 + 0.25]) { const c = mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.3, 10, 1, true), cur, room, V(-RW + 0.15, 1.35, z)); c.scale.z = 0.5; }
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.4, 6).rotateX(Math.PI / 2), std(0x8a6a48), room, V(-RW + 0.15, 2.5, WZc));
  for (const [z, c] of [[WZ0 + 0.25, 0x5aa04a], [WZ1 - 0.3, 0x3a8a5a]]) { mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 12), std(0xd8743a), room, V(-RW + 0.12, WY0 + 0.07, z)); mesh(noisy(new THREE.IcosahedronGeometry(0.12, 2), 0.25, 3), std(c, { roughness: 0.9 }), room, V(-RW + 0.12, WY0 + 0.24, z)); }
}
// rain: streaks between window and sky
const rainTex = canvasTex(16, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(220,235,255,0)'); gr.addColorStop(1, 'rgba(220,235,255,0.9)'); g.fillStyle = gr; g.fillRect(6, 0, 3, h); });
const rain = []; { const r = rng(63); for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: rainTex, transparent: true, depthWrite: false, opacity: 0.7 })); s.scale.set(0.03, 0.22, 1); s.userData = { z: WZ0 - 0.4 + r() * 2.4, x: -RW - 0.2 - r() * 1.2, y0: r() * 3, v: 5 + r() * 3 }; s.visible = false; scene.add(s); rain.push(s); } }
function updateRain(tt, on) { rain.forEach(s => { s.visible = on; if (!on) return; const u = s.userData; s.position.set(u.x, 3.2 - ((u.y0 + tt * u.v) % 3.4), u.z); }); }

// fairy lights along the back wall and round the window (highlights, STYLE §4.1)
const fairy = new THREE.Group(); room.add(fairy); const fairyMat = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc860, emissiveIntensity: 3 });
for (let i = 0; i < 34; i++) { const t = i / 33, x = -RW + 0.1 + t * (2 * RW - 0.2), y = 2.55 - Math.abs(Math.sin(t * Math.PI * 4)) * 0.14; mesh(new THREE.SphereGeometry(0.022, 8, 6), fairyMat, fairy, V(x, y, RB + 0.04), { cast: false }); }
for (let i = 0; i < 16; i++) { const t = i / 15, z = WZ0 - 0.15 + t * (WZ1 - WZ0 + 0.3), y = WY1 + 0.16 - Math.abs(Math.sin(t * Math.PI * 2)) * 0.1; mesh(new THREE.SphereGeometry(0.022, 8, 6), fairyMat, fairy, V(-RW + 0.05, y, z), { cast: false }); }
const poster = mesh(new THREE.PlaneGeometry(0.75, 1.0), new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.6 }), room, V(RW - 0.01, 1.75, -1.15), { cast: false }); poster.rotation.y = -Math.PI / 2;
// wall calendar next to the window (Monday crossed out / circled — drawn per frame)
const calD = dyn(384, 448);
const calMesh = mesh(new THREE.PlaneGeometry(0.5, 0.58), new THREE.MeshStandardMaterial({ map: calD.t, roughness: 0.7 }), room, V(-RW + 0.012, 1.55, -1.85), { cast: false }); calMesh.rotation.y = Math.PI / 2;
const DAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'НД'];
function drawCal(mode, k = 1) { // mode: plain | cross (k: progress) | wed
  const { g, w, h } = calD; g.fillStyle = '#fbf8f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2557a'; g.fillRect(0, 0, w, 84); g.fillStyle = '#fff'; g.font = '900 46px Inter'; g.textAlign = 'center'; g.fillText('ЛИСТОПАД', w / 2, 60);
  const cw = w / 7, y0 = 120; g.font = '800 22px Inter'; DAYS.forEach((d, i) => { g.fillStyle = i === 0 ? '#d43a2f' : '#4a4a5a'; g.fillText(d, cw * (i + 0.5), y0); });
  g.font = '700 28px Inter'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const day = r * 7 + c - 1; if (day < 1 || day > 30) continue; g.fillStyle = c === 0 ? '#d43a2f' : '#2a2a3a'; g.fillText(day, cw * (c + 0.5), y0 + 50 + r * 62); }
  const cell = (r, c) => [cw * (c + 0.5), y0 + 40 + r * 62];
  g.lineCap = 'round'; g.strokeStyle = '#d43a2f'; g.lineWidth = 7;
  if (mode === 'cross' || mode === 'wed') { for (let r = 0; r < 3; r++) { const [x, y] = cell(r, 0); g.beginPath(); g.moveTo(x - 20, y - 20); g.lineTo(x + 20, y + 20); g.moveTo(x + 20, y - 20); g.lineTo(x - 20, y + 20); g.stroke(); } }
  if (mode === 'cross') { const [x, y] = cell(3, 0), a = smooth(k * 2), b = smooth(k * 2 - 1); g.beginPath(); g.moveTo(x - 22, y - 22); g.lineTo(x - 22 + 44 * a, y - 22 + 44 * a); g.stroke(); if (b > 0) { g.strokeStyle = '#1a8a5a'; const [x2, y2] = cell(4, 0); g.beginPath(); g.arc(x2, y2 + 4, 30, -Math.PI / 2, -Math.PI / 2 + b * Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x + 20, y + 20); g.quadraticCurveTo(x + 60, y + 40, x2 + 20, y2 - 24); g.globalAlpha = b; g.stroke(); g.globalAlpha = 1; } }
  if (mode === 'wed') { const [x, y] = cell(3, 2); g.strokeStyle = '#1a8a5a'; g.beginPath(); g.arc(x, y + 4, 30, 0, 7); g.stroke(); const [x0, y00] = cell(3, 0); g.strokeStyle = '#d43a2f'; g.beginPath(); g.moveTo(x0 - 20, y00 - 20); g.lineTo(x0 + 20, y00 + 20); g.stroke(); }
  calD.t.needsUpdate = true;
}

// --- the wardrobe ---
const WX = 0, WZF = -1.66, WD = 0.72, WWID = 1.7, WHT = 2.22, WBK = WZF - WD;
const wood = texMat(paintTex, { bumpScale: 0.5, rough: 0.45 }), woodIn = texMat(birchTex, { bumpScale: 1, rough: 0.75 }), woodBed = texMat(woodTex, { bumpScale: 1, rough: 0.5, extra: { color: 0xa88a70 } });
const wardrobe = new THREE.Group(); room.add(wardrobe);
mesh(box(WWID + 0.06, 0.06, WD + 0.04), wood, wardrobe, V(WX, WHT + 0.03, (WZF + WBK) / 2));                       // top
mesh(box(WWID + 0.1, 0.03, WD + 0.08), wood, wardrobe, V(WX, WHT + 0.075, (WZF + WBK) / 2));                       // cornice
mesh(box(WWID, 0.08, WD), wood, wardrobe, V(WX, 0.04, (WZF + WBK) / 2));                                            // plinth
mesh(box(0.03, WHT, WD), wood, wardrobe, V(WX - WWID / 2, WHT / 2, (WZF + WBK) / 2)); mesh(box(0.03, WHT, WD), wood, wardrobe, V(WX + WWID / 2, WHT / 2, (WZF + WBK) / 2));
mesh(box(WWID, WHT, 0.02), woodIn, wardrobe, V(WX, WHT / 2, WBK + 0.01));                                           // back
mesh(box(0.02, WHT - 0.1, WD - 0.04), woodIn, wardrobe, V(WX - 0.02, WHT / 2, (WZF + WBK) / 2));                   // divider: left = shelves, right = her room
for (const y of [0.5, 1.02, 1.56]) mesh(box(WWID / 2 - 0.05, 0.025, WD - 0.05), woodIn, wardrobe, V(WX - WWID / 4, y, (WZF + WBK) / 2));
mesh(new THREE.CylinderGeometry(0.012, 0.012, WWID / 2 - 0.06, 8).rotateZ(Math.PI / 2), std(0xc0c0c8, { metalness: 0.9, roughness: 0.2 }), wardrobe, V(WX + WWID / 4, 2.0, (WZF + WBK) / 2));
// hangers + a few dresses behind her
for (let i = 0; i < 4; i++) { const x = WX + 0.12 + i * 0.16; mesh(box(0.12, 0.5 + (i % 2) * 0.15, 0.03), std([0x5a8ac8, 0xe8c040, 0x6ac0a0, 0xd8607a][i], { roughness: 1 }), wardrobe, V(x, 1.7 - (i % 2) * 0.07, WBK + 0.12)); }
// her seat: a stack of shoe boxes, an ashtray full of butts (callback in W_quit)
for (const [y, c, w] of [[0.16, 0xe8e2d8, 0.62], [0.36, 0xf08ab0, 0.56], [0.53, 0x7ac8e8, 0.5]]) mesh(box(w, y === 0.16 ? 0.24 : 0.18, 0.4), std(c, { roughness: 0.9 }), wardrobe, V(WX + 0.42, y, (WZF + WBK) / 2 + 0.04));
const ashtray = new THREE.Group(); wardrobe.add(ashtray); ashtray.position.set(WX + 0.7, 0.62, WZF - 0.16);
mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.035, 20), std(0x9ab8c8, { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }), ashtray, V(0, 0.017, 0));
{ const r = rng(71); for (let i = 0; i < 14; i++) { const b = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 6), std(i % 3 ? 0xf4f0e8 : 0xe0a050), ashtray, V((r() - 0.5) * 0.09, 0.04 + r() * 0.012, (r() - 0.5) * 0.09)); b.rotation.set(r() * 3, r() * 3, 1.2 + r()); } }
// her bulb inside (warm, motivated light for the conscience)
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd080, emissiveIntensity: 0 }); mesh(new THREE.SphereGeometry(0.035, 12, 10), bulbMat, wardrobe, V(WX + 0.12, 2.15, WBK + 0.12), { cast: false });
const bulbL = new THREE.PointLight(0xffc880, 0, 2.6, 1.6); bulbL.position.set(WX + 0.15, 2.08, WZF - 0.2); bulbL.castShadow = true; bulbL.shadow.mapSize.set(512, 512); bulbL.shadow.bias = -0.003; scene.add(bulbL);
// items: 3 gym cards pinned to the left inner wall, sneakers with price tags, the English book open on p. 4
const members = [0, 1, 2].map(i => { const m = mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshStandardMaterial({ map: memberTex(i), roughness: 0.35, metalness: 0.1 }), wardrobe, V(WX - WWID / 2 + 0.02, 1.68 + (i % 2) * 0.06, WZF - 0.18 - i * 0.17), { cast: false }); m.rotation.set(0, Math.PI / 2, (i - 1) * 0.12); return m; });
const sneaker = (x, flip) => { const g = new THREE.Group(); wardrobe.add(g); g.position.set(x, 1.035, WZF - 0.3); g.rotation.y = flip ? 0.4 : -0.2; g.scale.setScalar(1.25);
  mesh(new THREE.CapsuleGeometry(0.06, 0.16, 6, 12).rotateZ(Math.PI / 2), std(0xf8f8f8, { roughness: 0.4 }), g, V(0, 0.07, 0)); mesh(box(0.27, 0.035, 0.12), std(0xe2557a, { roughness: 0.6 }), g, V(0.01, 0.018, 0));
  mesh(box(0.1, 0.05, 0.125), std(0x2fb3a0), g, V(-0.04, 0.1, 0)); return g; };
const sn1 = sneaker(WX - 0.62, false), sn2 = sneaker(WX - 0.32, true);
const tagTex = canvasTex(128, 80, (g, w, h) => { g.fillStyle = '#fff6d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d43a2f'; g.font = '900 34px Inter'; g.textAlign = 'center'; g.fillText('2999₴', w / 2, 52); });
const tags = [sn1, sn2].map((s, i) => { const t = mesh(new THREE.PlaneGeometry(0.09, 0.055), new THREE.MeshStandardMaterial({ map: tagTex, side: THREE.DoubleSide, roughness: 0.6 }), scene, V(0, 0, 0), { cast: false }); t.userData.home = s; return t; });
const book = new THREE.Group(); wardrobe.add(book); book.position.set(WX - 0.45, 0.515, WZF - 0.28); book.rotation.y = 0.15;
mesh(box(0.42, 0.02, 0.3), std(0x2a5a9a), book, V(0, 0.01, 0)); const page = mesh(new THREE.PlaneGeometry(0.4, 0.26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bookTex, roughness: 0.7 }), book, V(0, 0.026, 0), { cast: false }); page.rotation.x = 0; page.position.y = 0.027;
// the right door's inner face carries the tally (47 Mondays) — and, later, her own «кинути курити» tally
const tallyD = dyn(256, 640);
function drawTally(count, smoke = 0) {
  const { g, w, h } = tallyD; g.drawImage(birchTex.image, 0, 0, w, h); g.fillStyle = 'rgba(255,240,220,0.1)'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5a2a1a'; g.font = '900 26px Inter'; g.textAlign = 'center'; g.fillText('ПОНЕДІЛКИ', w / 2, 44);
  g.strokeStyle = '#3a1a10'; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < count; i++) { const grp = Math.floor(i / 5), k = i % 5, gx = 28 + (grp % 3) * 74, gy = 70 + Math.floor(grp / 3) * 64;
    g.beginPath(); if (k < 4) { g.moveTo(gx + k * 13, gy); g.lineTo(gx + k * 13 + 2, gy + 46); } else { g.moveTo(gx - 6, gy + 40); g.lineTo(gx + 50, gy + 6); } g.stroke(); }
  if (smoke > 0) { g.fillStyle = '#5a2a1a'; g.font = '900 22px Inter'; g.fillText('КИНУТИ КУРИТИ', w / 2, 380); g.strokeStyle = '#7a3a2a'; g.lineWidth = 3;
    for (let i = 0; i < Math.round(smoke); i++) { const x = 16 + (i % 22) * 10.5, y = 400 + Math.floor(i / 22) * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + 22); g.stroke(); } }
  tallyD.t.needsUpdate = true;
}
const doors = [-1, 1].map(s => { const pivot = new THREE.Group(); wardrobe.add(pivot); pivot.position.set(WX + s * WWID / 2, 0.1, WZF + 0.015);
  const d = mesh(box(WWID / 2 - 0.01, WHT - 0.12, 0.03), wood, pivot, V(-s * (WWID / 4), (WHT - 0.12) / 2, 0));
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), std(0xd8b060, { metalness: 0.9, roughness: 0.25 }), pivot, V(-s * (WWID / 2 - 0.08), 1.05, 0.035));
  // mirror on the left door outside, tally on the right door inside
  if (s < 0) mesh(new THREE.PlaneGeometry(0.5, 1.4), new THREE.MeshStandardMaterial({ color: 0xb8c8d4, roughness: 0.15, metalness: 0.6 }), pivot, V(-s * WWID / 4, 1.05, 0.017), { cast: false });
  else { const t = mesh(new THREE.PlaneGeometry(0.66, 1.65), new THREE.MeshStandardMaterial({ map: tallyD.t, roughness: 0.6, color: 0xf0e6d8 }), pivot, V(-s * WWID / 4, 1.0, -0.017), { cast: false }); t.rotation.y = Math.PI; }
  return pivot; });
function setDoors(k) { doors[0].rotation.y = -k * 1.9; doors[1].rotation.y = k * 1.9; } // 0 shut … 1 wide (≈110°)

// --- bed, nightstand, phone, clock, lamp ---
const bed = new THREE.Group(); room.add(bed); bed.position.set(1.98, 0, -1.25);
mesh(box(0.95, 0.32, 2.0), woodBed, bed, V(0, 0.16, 0)); mesh(box(0.95, 0.85, 0.06), woodBed, bed, V(0, 0.43, -1.0));
mesh(box(0.9, 0.16, 1.9), std(0xf8f4f0, { roughness: 1 }), bed, V(0, 0.4, 0.02));
const duvet = mesh(box(0.94, 0.12, 1.3), texMat(sheetTex, { bumpScale: 0.5, rough: 1 }), bed, V(0, 0.62, 0.32)); duvet.geometry = noisy(new THREE.BoxGeometry(0.94, 0.12, 1.3, 8, 2, 10), 0.05, 4);
const pillow = mesh(noisy(new THREE.BoxGeometry(0.6, 0.12, 0.32, 6, 2, 4), 0.12, 3), std(0xf4e4ec, { roughness: 1 }), bed, V(0, 0.54, -0.74));
const ns = new THREE.Group(); room.add(ns); ns.position.set(1.18, 0, -2.08);
mesh(box(0.42, 0.55, 0.4), woodBed, ns, V(0, 0.275, 0)); mesh(box(0.38, 0.02, 0.02), std(0xd8b060, { metalness: 0.9, roughness: 0.3 }), ns, V(0, 0.4, 0.205));
const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xf6d8b0, emissive: 0xffb860, emissiveIntensity: 1.4, side: THREE.DoubleSide });
mesh(new THREE.CylinderGeometry(0.02, 0.06, 0.28, 10), std(0xe8e0d0), ns, V(-0.1, 0.69, -0.05)); mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.18, 20, 1, true), lampShadeMat, ns, V(-0.1, 0.88, -0.05), { cast: false });
const lampL = new THREE.PointLight(0xffb870, 0, 5, 1.5); lampL.position.set(1.08, 0.95, -2.0); lampL.castShadow = true; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.bias = -0.002; scene.add(lampL);
const phoneD = dyn(256, 512), clockD = dyn(384, 160);
const phone = new THREE.Group(); ns.add(phone); phone.position.set(0.1, 0.557, 0.04); phone.rotation.y = -0.4;
mesh(box(0.08, 0.012, 0.16), std(0x1a1a20, { roughness: 0.3, metalness: 0.5 }), phone, V(0, 0, 0));
const phoneScreenMat = new THREE.MeshStandardMaterial({ map: phoneD.t, emissive: 0xffffff, emissiveMap: phoneD.t, emissiveIntensity: 1.2, roughness: 0.2 });
mesh(new THREE.PlaneGeometry(0.072, 0.148).rotateX(-Math.PI / 2), phoneScreenMat, phone, V(0, 0.007, 0), { cast: false });
const clockMat = new THREE.MeshStandardMaterial({ map: clockD.t, emissive: 0xffffff, emissiveMap: clockD.t, emissiveIntensity: 1.3, roughness: 0.3 });
const clk = new THREE.Group(); ns.add(clk); clk.position.set(0.12, 0.6, -0.06); clk.rotation.y = 0.35;
mesh(box(0.2, 0.09, 0.07), std(0x2a2a30, { roughness: 0.4 }), clk, V(0, 0, 0)); mesh(new THREE.PlaneGeometry(0.18, 0.075), clockMat, clk, V(0, 0, 0.036), { cast: false });
function drawPhone(time, label, k = 0, snoozes = 0) {
  const { g, w, h } = phoneD; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1a4a'); gr.addColorStop(1, '#d8607a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '800 30px Inter'; g.fillText(label, w / 2, 80); g.font = '900 92px Inter'; g.fillText(time, w / 2, 190);
  g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.abs(Math.sin(k * 0.7))})`; g.beginPath(); g.arc(w / 2, 330, 62, 0, 7); g.fill(); g.fillStyle = '#d8607a'; g.font = '900 26px Inter'; g.fillText('ЩЕ 5', w / 2, 324); g.fillText('ХВ', w / 2, 354);
  if (snoozes) { g.fillStyle = '#ffffff'; g.font = '800 24px Inter'; g.fillText(`відкладено ×${snoozes}`, w / 2, 450); }
  phoneD.t.needsUpdate = true;
}
function drawClock(txt) { const { g, w, h } = clockD; g.fillStyle = '#100808'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5a3a'; g.font = '900 92px Inter'; g.textAlign = 'center'; g.fillText(txt, w / 2, 118); clockD.t.needsUpdate = true; }
// exit door on the front-left (she runs out at the end)
const exitDoor = new THREE.Group(); room.add(exitDoor); exitDoor.position.set(RW - 0.02, 0, 1.3);
{ const d = mesh(box(0.05, 2.05, 0.9), std(0xf4ece0, { roughness: 0.6 }), exitDoor, V(0, 1.025, 0)); mesh(new THREE.SphereGeometry(0.035, 10, 8), std(0xd8b060, { metalness: 0.9, roughness: 0.25 }), exitDoor, V(-0.05, 1.0, 0.33)); }
// smoke puffs from the cigarette
const smokeTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(235,235,240,0.85)'); gr.addColorStop(1, 'rgba(235,235,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); smoke.push(s); }
function updateSmoke(origin, tt, on, k = 1) { smoke.forEach((s, i) => { s.visible = on; if (!on) return; const ph = (tt * 0.35 + i / smoke.length) % 1; s.position.set(origin.x + Math.sin(i * 2.3 + tt * 1.5) * 0.08 * ph + ph * 0.05, origin.y + ph * 0.55, origin.z + Math.cos(i * 1.7) * 0.05 * ph); s.scale.setScalar(0.06 + ph * 0.3); s.material.opacity = Math.min(0.85, 0.7 * k) * Math.sin(ph * Math.PI); }); }

// --- DIAGRAM studio: the timeline of days, the «ПОНЕДІЛОК» gate, the old and the new self ---
const studio = new THREE.Group(); scene.add(studio); studio.position.set(XD, 0, 0);
const gridTex = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2f5a'); gr.addColorStop(1, '#3a4478'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,170,255,0.35)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
const studioFloor = mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 6), roughness: 0.4, metalness: 0.15, color: 0x8a90b8 }), studio, V(0, 0, 0), { cast: false });
const studioWall = mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 2.4), roughness: 0.8, emissive: 0x1a2050, emissiveIntensity: 0.6 }), studio, V(0, 6, -4.2), { cast: false });
const tileTex = DAYS.map((d, i) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = i === 0 ? '#3a1220' : '#141a30'; g.fillRect(0, 0, w, h); g.strokeStyle = i === 0 ? '#ff5a7a' : '#5ad8ff'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = i === 0 ? '#ff8aa0' : '#9ae8ff'; g.font = '900 96px Inter'; g.textAlign = 'center'; g.fillText(d, w / 2, h / 2 + 34); }));
const TILE = 1.1, tiles = [];
for (let k = -14; k <= 20; k++) { const di = ((k % 7) + 7) % 7; const m = new THREE.MeshStandardMaterial({ map: tileTex[di], emissive: 0xffffff, emissiveMap: tileTex[di], emissiveIntensity: 0.55, roughness: 0.4 });
  const t = mesh(new THREE.PlaneGeometry(TILE * 0.94, TILE * 0.94).rotateX(-Math.PI / 2), m, studio, V(k * TILE, 0.01, 0), { cast: false }); t.userData.k = k; t.userData.day = di; tiles.push(t); }
const neonD = dyn(1024, 256);
function drawNeon(on) { const { g, w, h } = neonD; g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.font = '900 86px Inter'; g.lineWidth = 6;
  g.shadowColor = on ? '#ff6a9a' : 'transparent'; g.shadowBlur = on ? 26 : 0; g.fillStyle = on ? '#ffd0e0' : '#3a2a34'; g.fillText('ЕФЕКТ НОВОГО', w / 2, 112); g.fillText('ПОЧАТКУ', w / 2, 212); neonD.t.needsUpdate = true; }
const neonMat = new THREE.MeshStandardMaterial({ map: neonD.t, emissive: 0xffffff, emissiveMap: neonD.t, emissiveIntensity: 1.6, roughness: 0.6 });
const neon = mesh(new THREE.PlaneGeometry(4.0, 1.0), neonMat, studio, V(0, 4.0, -4.15), { cast: false });
// the gate «ПОНЕДІЛОК» (moves along the timeline in D_push)
const gate = new THREE.Group(); studio.add(gate);
const gateMat = new THREE.MeshStandardMaterial({ color: 0x3a1220, emissive: 0xff3a6a, emissiveIntensity: 2.2, roughness: 0.4 });
for (const z of [-1.0, 1.0]) mesh(box(0.12, 2.8, 0.12), gateMat, gate, V(0, 1.4, z));
mesh(box(0.12, 0.12, 2.12), gateMat, gate, V(0, 2.8, 0));
const gateLbl = mesh(new THREE.PlaneGeometry(1.8, 0.4), new THREE.MeshStandardMaterial({ map: label('ПОНЕДІЛОК', { bg: '#3a1220', fg: '#ffd0e0' }), emissive: 0xffffff, emissiveMap: label('ПОНЕДІЛОК', { bg: '#3a1220', fg: '#ffd0e0' }), emissiveIntensity: 0.9 }), gate, V(0.07, 3.15, 0), { cast: false }); gateLbl.rotation.y = Math.PI / 2;
const gateGlow = new THREE.PointLight(0xff4a7a, 0, 6, 1.5); gate.add(gateGlow); gateGlow.position.set(0, 1.8, 0);
// the old self's corner: couch + TV; the new self's «loading» bar
const couch = new THREE.Group(); studio.add(couch); couch.position.set(-3.0, 0, -0.9);
mesh(box(1.6, 0.4, 0.7), std(0x8a4a7a, { roughness: 0.9 }), couch, V(0, 0.2, 0)); mesh(box(1.6, 0.55, 0.18), std(0x7a3a6a, { roughness: 0.9 }), couch, V(0, 0.55, -0.3)); for (const x of [-0.8, 0.8]) mesh(box(0.16, 0.55, 0.7), std(0x7a3a6a, { roughness: 0.9 }), couch, V(x, 0.3, 0));
const tvD = dyn(512, 300);
function drawTVs(ep, time) { const { g, w, h } = tvD; const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a6ad8'); gr.addColorStop(1, '#d85a9a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.textAlign = 'center'; g.font = '900 54px Inter'; g.fillText(`СЕРІЯ ${ep} / 10`, w / 2, 120); g.font = '800 34px Inter'; g.fillText('наступна через 5 с…', w / 2, 180); g.font = '900 60px Inter'; g.fillStyle = '#fff6c0'; g.fillText(time, w / 2, 262); tvD.t.needsUpdate = true; }
const tv = new THREE.Group(); studio.add(tv); tv.position.set(-1.55, 0, -1.7); tv.rotation.y = -0.35;
mesh(box(1.3, 0.8, 0.06), std(0x101014, { roughness: 0.3 }), tv, V(0, 1.1, 0)); mesh(box(0.06, 0.7, 0.06), std(0x202024), tv, V(0, 0.35, 0));
mesh(new THREE.PlaneGeometry(1.22, 0.72), new THREE.MeshStandardMaterial({ map: tvD.t, emissive: 0xffffff, emissiveMap: tvD.t, emissiveIntensity: 1.4 }), tv, V(0, 1.1, 0.032), { cast: false });
const tvGlow = new THREE.PointLight(0x9a8aff, 0, 4, 1.5); tvGlow.position.set(XD - 1.7, 1.1, -1.2); scene.add(tvGlow);
const loadD = dyn(512, 128);
function drawLoad(p) { const { g, w, h } = loadD; g.fillStyle = '#0c1424'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5ad8ff'; g.lineWidth = 6; g.strokeRect(8, 60, w - 16, 50); g.fillStyle = '#5ad8ff'; g.fillRect(16, 68, (w - 32) * p, 34);
  g.fillStyle = '#d8f4ff'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText(`НОВА Я · ${Math.round(p * 100)}%`, w / 2, 46); loadD.t.needsUpdate = true; }
const loadBar = mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: loadD.t, emissive: 0xffffff, emissiveMap: loadD.t, emissiveIntensity: 1.2 }), studio, V(2.4, 2.75, 0.4), { cast: false });
const weekD = dyn(512, 160); function drawWeek(a) { const { g, w, h } = weekD; g.clearRect(0, 0, w, h); g.globalAlpha = a; g.fillStyle = '#f2c230'; g.font = '900 110px Inter'; g.textAlign = 'center'; g.fillText('+7 ДНІВ', w / 2, 120); g.globalAlpha = 1; weekD.t.needsUpdate = true; }
const weekSign = mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshStandardMaterial({ map: weekD.t, transparent: true, emissive: 0xffffff, emissiveMap: weekD.t, emissiveIntensity: 1.2, depthWrite: false }), studio, V(-1.4, 2.9, 0.4), { cast: false });
const oldSpot = new THREE.SpotLight(0xffb870, 0, 12, 0.6, 0.6, 1.2); oldSpot.position.set(XD - 2.2, 5, 2.5); oldSpot.target.position.set(XD - 2.6, 0.8, 0); oldSpot.castShadow = true; oldSpot.shadow.mapSize.set(1024, 1024); scene.add(oldSpot, oldSpot.target);
const newSpot = new THREE.SpotLight(0x8ad8ff, 0, 12, 0.5, 0.6, 1.2); newSpot.position.set(XD + 2.6, 5, 2.5); newSpot.target.position.set(XD + 2.4, 0.8, 0); newSpot.castShadow = true; newSpot.shadow.mapSize.set(1024, 1024); scene.add(newSpot, newSpot.target);

// ---------- cast ----------
const olia = new Card(OLIA, scene); olia.scale0 = 0.9;
const oliaPJ = new Card(OLIA_PJ, scene); oliaPJ.scale0 = 0.9;
const sov = new Card(SOVIST, scene); sov.scale0 = 0.78;
const oldMe = new Card(OLD_ME, scene); oldMe.scale0 = 1.0;
const newMe = new Card(NEW_ME, scene); newMe.scale0 = 1.0;
const SOV_POS = V(WX + 0.4, 0.62 - 0.34 * 0.78, (WZF + WBK) / 2 + 0.06); // sitting on the shoe boxes

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x4a5a9a, 0x2a1a14, 0.35); scene.add(hemi);
const roomKey = new THREE.SpotLight(0xffd0a0, 0, 14, 0.75, 0.7, 1.3); roomKey.position.set(-0.9, 2.65, 1.6); roomKey.target.position.set(0.1, 0.9, -1.4);
roomKey.castShadow = true; roomKey.shadow.mapSize.set(2048, 2048); roomKey.shadow.bias = -0.0008; roomKey.shadow.radius = 4; scene.add(roomKey, roomKey.target);
const winL = new THREE.DirectionalLight(0xc8d8ff, 0); winL.position.set(-8, 3.2, -0.4); winL.target.position.set(0.5, 0.6, -0.6); winL.castShadow = true; winL.shadow.mapSize.set(2048, 2048);
Object.assign(winL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); winL.shadow.bias = -0.0006; scene.add(winL, winL.target);
const faceL = new THREE.PointLight(0xffc890, 0, 3, 1.5); scene.add(faceL);
const allLights = [hemi, roomKey, winL, faceL, lampL, bulbL, oldSpot, newSpot, gateGlow, tvGlow];

function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); scene.fog = null; renderer.toneMappingExposure = 1.05;
  grade.uniforms.warm.value = 0.8; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  room.visible = m !== 'studio'; wardrobe.visible = m !== 'studio'; studio.visible = m === 'studio'; skyPlane.visible = m !== 'studio';
  fairyMat.emissiveIntensity = 0; lampShadeMat.emissiveIntensity = 0.05; bulbMat.emissiveIntensity = 0; phoneScreenMat.emissiveIntensity = 0.15; clockMat.emissiveIntensity = 1.3; updateRain(0, false);
  scene.environmentIntensity = 0.3;
  if (m === 'night') {
    hemi.color.set(0x4a5a9a); hemi.groundColor.set(0x2a1a14); hemi.intensity = 0.55; roomKey.intensity = 14; lampL.intensity = 4.0; fairyMat.emissiveIntensity = 3; lampShadeMat.emissiveIntensity = 1.4;
    winL.intensity = 0.35; winL.color.set(0x8aa4ff); skyPlaneMat.map = winSkyN; grade.uniforms.warm.value = 1.0; renderer.toneMappingExposure = 1.1;
  } else if (m === 'morning') { // grey Monday: cold window light is the key, lamp off
    hemi.color.set(0xa8b4c8); hemi.groundColor.set(0x4a4038); hemi.intensity = 0.9; winL.intensity = 3.0; winL.color.set(0xd0dcff); roomKey.intensity = 6; roomKey.color.set(0xc8d4e8);
    skyPlaneMat.map = winSkyM; fairyMat.emissiveIntensity = 0.4; phoneScreenMat.emissiveIntensity = 1.2; grade.uniforms.cold.value = 0.35; grade.uniforms.warm.value = 0.3; renderer.toneMappingExposure = 1.0;
  } else if (m === 'studio') {
    hemi.color.set(0x4a4a8a); hemi.groundColor.set(0x14101c); hemi.intensity = 1.5; oldSpot.intensity = 26; newSpot.intensity = 22; gateGlow.intensity = 5; tvGlow.intensity = 2;
    scene.environmentIntensity = 0.15; grade.uniforms.warm.value = 0.6; renderer.toneMappingExposure = 1.1;
  }
  if (m !== 'morning') roomKey.color.set(0xffd0a0);
}
const MOOD = { R_open: 'night', W_talk: 'night', W_wide: 'night', W_items: 'night', W_book: 'night', W_tally: 'night', W_47: 'night', R_swear: 'night',
  M_alarm: 'morning', M_snooze: 'morning', M_rain: 'morning', M_cal: 'morning', X_q: 'night',
  D_title: 'studio', D_split: 'studio', D_old: 'studio', D_cake: 'studio', D_new: 'studio', D_push: 'studio',
  W_ask: 'night', W_quit: 'night', E_tags: 'night', E_clock: 'night', E_final: 'night' };

// ---------- camera (eye level or slightly above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2));
  setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0013 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); } // milder DOF (STYLE §5.1 rev. 4)
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const pick = (n, arr, every = 12) => arr[Math.floor(n / every) % arr.length];
const S2 = (x, y, z) => V(XD + x, y, z);
function cardPoint(card, px, py) { card.mesh.updateWorldMatrix(true, false); return card.mesh.localToWorld(px2local(px, py)); }
const EMBER = [[392, 350], [416, 290]]; // ember pixel for 'smoke' and 'smokeOut' (approx.)
function emberAt(card) { const a = card.opts.arms; const e = a === 'smoke' ? [325, 332] : a === 'smokeOut' ? [372, 380] : null; return e ? cardPoint(card, e[0], e[1] - 30) : null; }

// ---------- shots ----------
function setupShot(id, n, t) {
  const mood = MOOD[id]; applyMood(mood);
  cards.forEach(c => c.reset());
  rollAmp = 0.03; faceL.intensity = 0; updateSmoke(V(0, 0, 0), 0, false);
  const tt = n / FPS;
  setDoors(1); bulbMat.emissiveIntensity = 1.6; if (mood === 'night') bulbL.intensity = 1.1;
  drawTally(47); drawCal('plain'); drawClock('23:12'); drawPhone('23:12', 'НД', 0, 0); weekSign.visible = false; drawWeek(0);
  sn1.visible = sn2.visible = true; tags.forEach(tg => (tg.visible = true)); ashtray.visible = true;
  newMe.mat.color.set(0xffffff); gate.position.x = -0.55; loadBar.position.x = 2.4; drawLoad(0); drawNeon(true); tvGlow.intensity = mood === 'studio' ? 3 : 0;
  const sovAt = (o) => { sov.at(...SOV_POS.toArray()).set({ legs: 'none', ...o }); return sov; };
  let smokeOn = false, smokeK = 1;
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'R_open': { // she swings the doors open — the conscience is in there, smoking
      const k = smooth((n - 14) / 30); setDoors(k); bulbMat.emissiveIntensity = k > 0.5 ? 1.6 : 0; bulbL.intensity = k * 1.1;
      olia.at(-0.72, 0, -0.75).set({ arms: n < 44 ? 'reach' : 'up', expr: n < 30 ? 'neutral' : n < 62 ? 'listen' : n < 92 ? 'shock' : pick(n, ['shock', 'worried'], 8) });
      sovAt({ arms: 'smoke', expr: n < 96 ? 'deadpan' : 'smug' }); smokeOn = k > 0.6; smokeK = n >= 103 ? 1.6 : 1;
      faceL.intensity = 0.3; faceL.position.set(-0.7, 1.7, -0.5);
      cam(V(0.25, 1.7, 2.05), V(0.2, 1.64, 1.45), V(-0.3, 1.15, -1.5), V(-0.1, 1.2, -1.7), t, 62); break; }
    case 'W_talk': { // «Ну що, знову будемо прикидатися, що нічого не було?»
      const q = n < 210; sovAt({ arms: n < 170 ? 'smokeOut' : 'smoke', expr: n < 160 ? 'deadpan' : n < 196 ? 'eyeroll' : 'smug', talk: q && n < 196 ? talk(n) : 0 }); smokeOn = true;
      faceL.intensity = 0.15; faceL.position.set(0.2, 1.6, -1.2); faceL.color.set(0xffc890);
      cam(V(0.3, 1.56, -0.2), V(0.35, 1.53, -0.62), V(0.44, 1.36, -2.0), V(0.44, 1.38, -2.0), t, 50); break; }
    // ---------------- what lives in the wardrobe ----------------
    case 'W_wide': { // pull back: the whole wardrobe; she in the foreground reacts (two planes of comedy)
      olia.at(-0.62, 0, -0.55).set({ arms: n < 280 ? 'crossed' : 'hips', expr: n < 250 ? 'worried' : n < 290 ? 'listen' : n < 315 ? 'smug' : 'neutral' });
      sovAt({ arms: 'smoke', expr: pick(n, ['deadpan', 'smug'], 16) }); smokeOn = true;
      faceL.intensity = 0.3; faceL.position.set(-0.3, 1.8, 0.2);
      cam(V(0.42, 1.62, -0.3), V(0.75, 1.72, 1.1), V(0.1, 1.25, -2.0), V(-0.2, 1.15, -1.6), t, 58); break; }
    case 'W_items': { // three gym cards → sneakers with tags
      sovAt({ arms: 'smoke', expr: 'deadpan' });
      const k = smooth((n - 372) / 30);
      cam(V(-0.22, 1.66, -1.1), V(-0.3, 1.38, -1.18), V(-0.84, 1.7, -2.0), V(-0.5, 1.08, -1.98), Math.max(k, (n - 337) / 200), 46); setFocus(0.9 - k * 0.15, 1.4); break; }
    case 'W_book': { // English, page 4
      cam(V(-0.32, 1.02, -1.22), V(-0.36, 0.92, -1.4), V(-0.38, 0.52, -1.95), V(-0.37, 0.52, -1.96), t, 44); setFocus(0.6, 1.5); break; }
    case 'W_tally': { // she scratches another mark on the inside of the door
      const cnt = Math.min(47, 38 + Math.floor((n - 486) / 9)); drawTally(cnt);
      sovAt({ arms: 'scratch', expr: pick(n, ['deadpan', 'eyeroll'], 14) });
      cam(V(-0.25, 1.52, -0.35), V(-0.12, 1.5, -0.5), V(0.62, 1.2, -1.6), V(0.7, 1.2, -1.55), t, 60); break; }
    case 'W_47': { drawTally(47);
      cam(V(0.42, 1.32, -0.95), V(0.55, 1.28, -1.08), V(0.99, 1.2, -1.24), V(0.99, 1.2, -1.24), t, 46); setFocus(0.5, 1.4); break; }
    case 'R_swear': { // «Цей — справжній» — the conscience rolls her eyes behind her
      olia.at(-0.62, 0, -0.45).set({ arms: 'oath', expr: n < 653 ? 'determined' : 'smile', talk: n >= 653 && n < 686 ? talk(n) : 0 });
      if (n >= 653) olia.set({ expr: 'smile', talk: n < 686 ? talk(n) : 0 });
      sovAt({ arms: 'smokeOut', expr: n < 640 ? 'deadpan' : 'eyeroll' }); smokeOn = true;
      faceL.intensity = 0.35; faceL.position.set(-0.2, 1.8, 0.4);
      cam(V(0.3, 1.62, 1.8), V(0.15, 1.58, 1.4), V(-0.3, 1.15, -1.2), V(-0.25, 1.18, -1.3), t, 60); break; }
    // ---------------- Monday ----------------
    case 'M_alarm': case 'M_snooze': { // 06:00 rings; nine snoozes
      setDoors(0.08); bulbMat.emissiveIntensity = 0;
      const sn = SNOOZE.filter(f => n >= f).length, min = sn * 5, ring = id === 'M_alarm' || SNOOZE.some(f => n >= f - 5 && n < f);
      drawPhone(`06:${String(min).padStart(2, '0')}`, 'ПОНЕДІЛОК', n, sn); drawClock(`06:${String(min).padStart(2, '0')}`);
      phone.position.y = 0.557 + (ring ? Math.abs(Math.sin(n * 2.3)) * 0.008 : 0); phone.rotation.y = -0.4 + (ring ? Math.sin(n * 3.1) * 0.06 : 0);
      oliaPJ.at(1.98, 0.64, -0.62).set({ legs: 'none', expr: id === 'M_alarm' ? (n < 730 ? 'sleep' : 'grumpy') : (SNOOZE.some(f => n >= f && n < f + 4) ? 'grumpy' : 'sleep') }); oliaPJ.lie = 1; oliaPJ.contact.visible = false;
      duvet.position.y = 0.62 + (SNOOZE.some(f => n >= f && n < f + 3) ? 0.025 : 0);
      if (id === 'M_alarm') cam(V(1.12, 1.05, -1.25), V(1.2, 0.86, -1.55), V(1.3, 0.56, -2.06), V(1.28, 0.56, -2.04), t, 50);
      else cam(V(1.95, 2.35, -0.25), V(1.92, 2.25, -0.5), V(1.95, 0.6, -1.7), V(1.93, 0.6, -1.75), t, 56);
      break; }
    case 'M_rain': { // at the window: rain — «а дощ — це знак»
      setDoors(0.08); bulbMat.emissiveIntensity = 0; updateRain(tt, true);
      oliaPJ.at(-1.75, 0, -0.45).set({ arms: n < 887 ? 'down' : 'hips', expr: n < 869 ? 'sleepy' : n < 905 ? 'worried' : 'smug' });
      faceL.intensity = 0.5; faceL.color.set(0xd8e4ff); faceL.position.set(-1.0, 1.7, 0.4);
      cam(V(-0.35, 1.58, 0.75), V(-0.6, 1.55, 0.45), V(-2.3, 1.45, -0.55), V(-2.3, 1.45, -0.5), t, 60); break; }
    case 'M_cal': { // this Monday crossed out → the next one circled
      setDoors(0.08); bulbMat.emissiveIntensity = 0; drawCal('cross', clamp01((n - 936) / 50));
      cam(V(-1.6, 1.62, -1.5), V(-1.85, 1.58, -1.62), V(-2.49, 1.55, -1.74), V(-2.49, 1.52, -1.76), t, 54); setFocus(0.55, 1.3); break; }
    // ---------------- the pivot question ----------------
    case 'X_q': {
      sovAt({ arms: n < 1036 ? 'smokeOut' : 'smoke', expr: n < 1020 ? 'listen' : n < 1045 ? 'eyeroll' : 'deadpan' }); smokeOn = true; smokeK = 1.4;
      faceL.intensity = 0.15; faceL.position.set(0.2, 1.6, -1.2);
      cam(V(0.28, 1.56, -0.25), V(0.36, 1.53, -0.72), V(0.44, 1.36, -2.0), V(0.46, 1.42, -2.0), t, 50); break; }
    // ---------------- the explanation (studio) ----------------
    case 'D_title': { drawNeon(n >= 1084 || (n > 1076 && n % 3 === 0));
      cam(S2(0.3, 3.7, 1.6), S2(0.0, 2.8, 5.4), S2(0, 3.95, -4.15), S2(-0.3, 1.3, -0.5), t, 62, 0.02); break; }
    case 'D_split': {
      if (n >= 1193) oldMe.at(...S2(-2.4, 0, 0).toArray()).set({ arms: 'down', expr: 'happy' });
      if (n >= 1221) newMe.at(...S2(1.6, 0, 0).toArray()).set({ arms: 'hips', expr: 'determined' });
      const pop = c => { const a = n - (c === oldMe ? 1193 : 1221); if (a >= 0 && a < 6) c.group.scale.setScalar(c.scale0 * (0.6 + a * 0.08)); };
      pop(oldMe); pop(newMe);
      cam(S2(-1.0, 2.4, 7.4), S2(-0.4, 2.25, 6.8), S2(-0.5, 1.25, 0), S2(-0.3, 1.25, 0), t, 66, 0.03); break; }
    case 'D_old': case 'D_cake': { // the old self: series till 3 a.m., cake
      const ep = Math.min(9, 7 + Math.floor((n - 1244) / 20)); drawTVs(ep, n >= 1366 ? '03:00' : n >= 1340 ? '02:41' : '01:17');
      oldMe.at(...S2(-2.75, 0, -0.35).toArray()).set({ arms: id === 'D_old' ? 'remote' : 'cake', expr: id === 'D_old' ? pick(n, ['smug', 'happy'], 14) : (n < 1366 ? 'chew' : 'happy') });
      newMe.at(...S2(2.0, 0, 0).toArray()).set({ expr: 'neutral' }); newMe.mat.color.set(0x8a8a8a);
      faceL.intensity = 0.4; faceL.color.set(0xffc890); faceL.position.copy(S2(-2.2, 1.9, 0.8));
      if (id === 'D_old') cam(S2(-1.3, 1.85, 2.5), S2(-1.75, 1.8, 2.05), S2(-2.85, 1.25, -0.2), S2(-2.85, 1.25, -0.25), t, 58);
      else cam(S2(-2.0, 1.75, 1.55), S2(-2.2, 1.72, 1.25), S2(-2.65, 1.35, -0.35), S2(-2.65, 1.38, -0.35), t, 52);
      break; }
    case 'D_new': { // the new self hasn't started: 0 %
      drawLoad(0.0); newMe.at(...S2(2.0, 0, 0).toArray()).set({ expr: 'neutral', arms: 'down' }); newMe.mat.color.set(0x7a7a7a);
      loadBar.visible = Math.floor(n / 8) % 2 === 0 || n > 1420;
      cam(S2(0.9, 2.3, 4.2), S2(1.2, 2.25, 3.6), S2(2.0, 1.75, 0), S2(2.05, 1.85, 0.1), t, 60); break; }
    case 'D_push': { // every Monday gives the old self another week: the gate slides 7 days ahead
      const k = smooth((n - 1470) / 50), gx = -0.55 + k * 7 * TILE; gate.position.x = gx; loadBar.position.x = gx + 1.6;
      newMe.at(...S2(gx + 1.5, 0, 0).toArray()).set({ expr: n < 1480 ? 'neutral' : 'worried' }); newMe.mat.color.set(0x7a7a7a); drawLoad(0);
      oldMe.at(...S2(gx - 1.7, 0, 0.3).toArray()).set({ arms: k > 0.15 && k < 0.95 ? pick(n, ['dance', 'dance2'], 6) : 'up', legs: k > 0.1 && k < 0.95 ? pick(n, ['walk', 'stand'], 5) : 'stand', expr: 'happy' }); oldMe.tilt = k > 0.1 && k < 0.95 ? Math.sin(n * 0.6) * 0.08 : 0;
      weekSign.visible = n > 1490; weekSign.position.x = gx - 1.4; drawWeek(clamp01((n - 1490) / 8));
      tiles.forEach(tl => { const d = tl.userData.k * TILE - (gx + 0.55); tl.material.emissiveIntensity = d > -7.7 && d < 0 && k > 0.05 && k < 1 ? 1.4 : 0.55; });
      cam(S2(gx - 0.1, 2.3, 5.0), S2(gx, 2.25, 4.7), S2(gx - 0.1, 1.4, 0), S2(gx, 1.4, 0), clamp01((n - 1445) / 95), 64, 0.025); break; }
    // ---------------- the twist ----------------
    case 'W_ask': { // «А ти чого куриш?»
      olia.at(-0.62, 0, -0.55).set({ arms: 'crossed', expr: n < 1576 ? 'smug' : 'listen', talk: n < 1574 ? talk(n) : 0 });
      if (n < 1574) olia.set({ expr: 'neutral', talk: talk(n) });
      sovAt({ arms: 'smoke', expr: n < 1580 ? 'deadpan' : 'listen' }); smokeOn = true;
      faceL.intensity = 0.35; faceL.position.set(-0.2, 1.8, 0.3);
      cam(V(0.35, 1.62, 1.55), V(0.25, 1.58, 1.15), V(-0.2, 1.2, -1.3), V(-0.1, 1.22, -1.4), t, 58); break; }
    case 'W_quit': { // she stubs it out: «Кидаю. З понеділка» — her own tally «кинути курити» on the door
      drawTally(47, 120);
      const stub = n >= STUB - 8; sovAt({ arms: stub && n < STUB + 18 ? 'stub' : 'down', ember: n < STUB ? 1 : 0, expr: n < 1651 ? 'deadpan' : 'deadpan', talk: n >= 1651 && n < 1694 ? talk(n) : 0 });
      smokeOn = n < STUB + 30; smokeK = n < STUB ? 1 : 0.6 * (1 - (n - STUB) / 30);
      faceL.intensity = 0.15; faceL.position.set(0.2, 1.6, -1.2);
      cam(V(0.05, 1.52, -0.25), V(0.12, 1.5, -0.5), V(0.62, 1.22, -1.85), V(0.64, 1.26, -1.85), t, 56); break; }
    // ---------------- Wednesday, 23:30 ----------------
    case 'E_tags': {
      drawClock('23:30'); drawCal('wed'); sn1.visible = sn2.visible = false; tags.forEach(tg => (tg.visible = false));
      olia.at(-0.35, 0, -0.55).set({ arms: n < RIP ? 'rip' : 'up', expr: n < RIP ? 'determined' : 'happy', slippers: '#f6f6f6', legs: n < RIP ? 'stand' : 'jump' });
      if (n >= RIP) { const a = (n - RIP) / FPS; tags.forEach((tg, i) => { tg.visible = true; const p = cardPoint(olia, 256, 470); tg.position.set(p.x + (i ? 1 : -1) * a * 0.9, p.y + a * 1.6 - 4.9 * a * a, p.z + 0.1); tg.rotation.set(a * 9, a * (6 + i), a * 4); }); }
      sovAt({ arms: 'down', expr: n < 1760 ? 'deadpan' : 'shock', ember: 0 });
      faceL.intensity = 0.35; faceL.position.set(0.0, 1.8, 0.4);
      cam(V(0.7, 1.55, 0.95), V(0.45, 1.5, 0.55), V(-0.3, 1.2, -0.7), V(-0.3, 1.25, -0.8), t, 58); break; }
    case 'E_clock': { drawClock('23:30'); drawCal('wed'); drawPhone('23:30', 'СЕРЕДА', 0, 0);
      cam(V(1.55, 0.92, -1.5), V(1.48, 0.8, -1.7), V(1.3, 0.6, -2.14), V(1.3, 0.6, -2.14), t, 46); setFocus(0.5, 1.3); break; }
    case 'E_final': { // she runs out in the new sneakers; the conscience drops her jaw
      drawClock('23:31'); drawCal('wed'); sn1.visible = sn2.visible = false; tags.forEach(tg => (tg.visible = false));
      const k = clamp01((n - 1860) / 70), run = k > 0 && k < 1;
      olia.at(lerp(-0.3, 2.15, k), Math.abs(Math.sin(n * 0.7)) * (run ? 0.06 : 0), lerp(-0.5, 1.3, k)).set({ legs: run ? pick(n, ['walk', 'jump'], 4) : 'stand', arms: run ? 'dance' : 'up', expr: 'happy', slippers: '#f6f6f6' }); olia.tilt = run ? 0.12 : 0;
      if (k >= 1) olia.group.visible = false;
      exitDoor.rotation.y = n > 1915 ? smooth((n - 1915) / 10) * 1.4 : 0;
      sovAt({ arms: 'down', expr: n < 1880 ? 'shock' : 'shy', ember: 0 });
      cam(V(-0.75, 1.66, 1.5), V(-1.2, 1.85, 2.15), V(0.55, 1.15, -0.6), V(0.7, 1.1, -0.3), t, 66); break; }
  }
  const em = sov.group.visible ? emberAt(sov) : null;
  if (smokeOn && em) updateSmoke(em, tt, true, smokeK);
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  // the girl's price tags hang from the sneakers (tiny swing)
  if (!['E_tags', 'E_final'].includes(id)) tags.forEach((tg, i) => { const s = tg.userData.home; tg.visible = s.visible; const p = s.localToWorld(V(0.13, 0.12, 0.06)); tg.position.set(p.x, p.y - 0.04, p.z); tg.rotation.set(0, 0.3 + Math.sin(tt * 2 + i) * 0.2, Math.sin(tt * 3 + i) * 0.15); });
}

// ---------- 2D overlays ----------
function draw47(ctx, n) { // the count of Mondays (STYLE §3: a number that changes in the frame)
  const k = smooth((n - 570) / 26), v = Math.max(1, Math.round(k * 47)), s = n - 596 >= 0 && n - 596 < 5 ? 1.25 - (n - 596) * 0.05 : 1;
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = `900 ${H * 0.11 * s}px Inter`; ctx.lineWidth = H * 0.014; ctx.strokeStyle = '#1a1414';
  ctx.strokeText(String(v), W * 0.38, H * 0.3); ctx.fillStyle = '#ffd88a'; ctx.fillText(String(v), W * 0.38, H * 0.3);
  ctx.font = `800 ${H * 0.03}px Inter`; ctx.lineWidth = H * 0.008; ctx.strokeText('понеділків', W * 0.38, H * 0.345); ctx.fillStyle = '#fff'; ctx.fillText('понеділків', W * 0.38, H * 0.345); ctx.restore();
}
function drawSnooze(ctx, n) { // «ще 5 хв» ×N pops on each slap
  const sn = SNOOZE.filter(f => n >= f).length; if (!sn) return; const last = SNOOZE[sn - 1], a = n - last, s = a < 5 ? 1.35 - a * 0.07 : 1;
  ctx.save(); ctx.translate(W * 0.5, H * 0.2); ctx.rotate(-0.06); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.fillStyle = '#e2557a'; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = H * 0.008; const bw = W * 0.62, bh = H * 0.09; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `900 ${H * 0.045}px Inter`; ctx.fillText(`ЩЕ 5 ХВ  ×${sn}`, 0, H * 0.016); ctx.restore();
}
function drawQuestion(ctx, n) { // the conscience blows a «?» of smoke, then the smoke fills the frame
  const a = clamp01((n - 1000) / 30), b = clamp01((n - 1048) / 17);
  ctx.save(); ctx.globalAlpha = 0.75 * a * (1 - b * 0.5); ctx.filter = `blur(${Math.round(H * 0.004)}px)`; ctx.textAlign = 'center'; ctx.fillStyle = '#eef0f4'; ctx.font = `900 ${H * (0.16 + 0.12 * a)}px Inter`; ctx.fillText('?', W * 0.6, H * (0.4 - 0.05 * a)); ctx.restore();
  if (b > 0) smokeVeil(ctx, b, n);
}
function smokeVeil(ctx, k, n) { const r = rng(7); ctx.save(); for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, rad = H * (0.12 + r() * 0.2) * (0.5 + k); const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, `rgba(228,230,238,${0.9 * k})`); g.addColorStop(1, 'rgba(228,230,238,0)'); ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); } ctx.fillStyle = `rgba(228,230,238,${Math.max(0, k * 1.2 - 0.25)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// ---------- render & transitions ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
function prevShot(s) { return SHOTS[SHOTS.indexOf(s) - 1]; }
function renderShot(s, n) { setupShot(s.id, n, (n - s.f0) / (s.f1 - s.f0)); composer.render(); }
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
  if (s.dissolveIn && d < s.dissolveIn && pv) { // time dissolve: same room, night → morning
    renderShot(pv, n); grab(tctx); renderShot(s, n); octx.globalAlpha = 1; octx.drawImage(tmp, 0, 0); octx.globalAlpha = (d + 1) / (s.dissolveIn + 1); grab(octx); octx.globalAlpha = 1;
  } else { renderShot(s, n); grab(octx); }
  if (s.id === 'W_47') draw47(octx, n);
  if (s.id === 'M_snooze') drawSnooze(octx, n);
  if (s.id === 'X_q') drawQuestion(octx, n);
  if (s.smokeIn && d < s.smokeIn + 6) smokeVeil(octx, 1 - clamp01(d / (s.smokeIn + 6)), n); // the smoke clears into the studio
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
