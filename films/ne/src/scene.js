// «Не відкривай» — the scene. Follows style/STYLE.md; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, DENYS, MOM, MOM_HOME, MOM_BED, FAKE, KID, GRAN } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, KNOCKS_OUT, KNOCKS_IN, BURST, VIBRATE } from './timeline.js';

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
// peephole: barrel fish-eye inside a brass ring, black outside
const peepPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, on: { value: 0 }, asp: { value: W / H } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float on, asp; varying vec2 vUv;
    void main(){ if (on < 0.5) { gl_FragColor = texture2D(tDiffuse, vUv); return; }
      vec2 p = (vUv - .5) * vec2(asp, 1.); float r = length(p); float R = asp * 0.47;
      vec2 q = p * (0.55 + 1.6 * r * r / (R*R) * 0.5); vec2 uv = q / vec2(asp, 1.) + .5;
      vec3 c = texture2D(tDiffuse, uv).rgb * (1. - 0.55 * smoothstep(R*0.55, R, r));
      float ring = smoothstep(R, R*1.02, r) * (1. - smoothstep(R*1.06, R*1.12, r));
      c = mix(c, vec3(0.55,0.42,0.2) * (0.6 + 0.4*sin(atan(p.y,p.x)*3.)), ring);
      c *= 1. - smoothstep(R*1.06, R*1.1, r);
      gl_FragColor = vec4(c, 1.); }`,
});
composer.addPass(peepPass);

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


// ================= SETS =================
// APT: hallway, z ∈ [0, 6.5], x ∈ [-1.2, 1.2]; the front door is in the plane z = 0, the landing is at z < 0.
// Far-away sets (street, playground, bedroom, kitchen) sit at big x offsets so one scene holds everything.
const XS = 300, XP = 600, XB = 900, XK = 1200;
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

// --- digital clock display (text changes per frame) ---
const clockCanvas = document.createElement('canvas'); clockCanvas.width = 256; clockCanvas.height = 112;
const clockTex = new THREE.CanvasTexture(clockCanvas); clockTex.colorSpace = THREE.SRGBColorSpace;
let clockShown = '';
function setClock(text) { if (text === clockShown) return; clockShown = text; const g = clockCanvas.getContext('2d'); g.fillStyle = '#100808'; g.fillRect(0, 0, 256, 112);
  g.font = '800 84px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,60,40,0.12)'; g.fillText('88:88', 128, 58); g.fillStyle = '#ff4630'; g.fillText(text, 128, 58); clockTex.needsUpdate = true; }
setClock('03:16');

// ================= APARTMENT =================
const apt = new THREE.Group(); scene.add(apt);
const HW = 1.2, HL = 6.5, CEIL = 2.75;
const floorM = texMat(tile(parquetTex, 2, 5), { bumpScale: 1.2, rough: 0.55 });
mesh(new THREE.PlaneGeometry(2 * HW, HL), floorM, apt, V(0, 0, HL / 2)).rotation.x = -Math.PI / 2;
const wallM = texMat(tile(wallpaperTex, 3, 1.4), { bumpScale: 0.6 });
const wallL = mesh(new THREE.PlaneGeometry(HL, CEIL), wallM, apt, V(-HW, CEIL / 2, HL / 2)); wallL.rotation.y = Math.PI / 2;
// right wall with the kitchen doorway (z 2.6–3.6)
for (const [z0, z1] of [[0, 2.6], [3.6, HL]]) { const m = mesh(new THREE.PlaneGeometry(z1 - z0, CEIL), wallM, apt, V(HW, CEIL / 2, (z0 + z1) / 2)); m.rotation.y = -Math.PI / 2; }
{ const m = mesh(new THREE.PlaneGeometry(1.0, CEIL - 2.15), wallM, apt, V(HW, 2.15 + (CEIL - 2.15) / 2, 3.1)); m.rotation.y = -Math.PI / 2; }
mesh(new THREE.PlaneGeometry(2 * HW, HL), std(0xe8e2d4, { roughness: 0.95 }), apt, V(0, CEIL, HL / 2)).rotation.x = Math.PI / 2;
// front wall (z = 0) with the door opening x ∈ [-0.5, 0.5], y < 2.15; the same wall is the landing's back face
const frontM = [wallM, texMat(tile(landWallTex, 1.2, 1), { bumpScale: 0.8 })];
for (const [x0, x1] of [[-3.0, -0.5], [0.5, 3.0]]) { mesh(new THREE.BoxGeometry(x1 - x0, CEIL, 0.18), [std(0xbbb4a4), std(0xbbb4a4), std(0xbbb4a4), std(0xbbb4a4), frontM[0], frontM[1]], apt, V((x0 + x1) / 2, CEIL / 2, -0.09)); }
mesh(new THREE.BoxGeometry(1.0, CEIL - 2.15, 0.18), [std(0xbbb4a4), std(0xbbb4a4), std(0xbbb4a4), std(0xbbb4a4), frontM[0], frontM[1]], apt, V(0, 2.15 + (CEIL - 2.15) / 2, -0.09));
// back wall with the bedroom doorway (x ∈ [-0.45, 0.45])
for (const [x0, x1] of [[-HW, -0.45], [0.45, HW]]) mesh(new THREE.PlaneGeometry(x1 - x0, CEIL), wallM, apt, V((x0 + x1) / 2, CEIL / 2, HL)).rotation.y = Math.PI;
mesh(new THREE.PlaneGeometry(0.9, CEIL - 2.2), wallM, apt, V(0, 2.2 + (CEIL - 2.2) / 2, HL)).rotation.y = Math.PI;
// the bedroom behind: pitch black box
mesh(new THREE.BoxGeometry(3.2, CEIL, 3), new THREE.MeshStandardMaterial({ color: 0x050506, side: THREE.BackSide, roughness: 1 }), apt, V(0, CEIL / 2, HL + 1.5), { cast: false });
const bedDoorPivot = new THREE.Group(); bedDoorPivot.position.set(-0.45, 0, HL + 0.02); apt.add(bedDoorPivot);
const bedDoor = mesh(new THREE.BoxGeometry(0.88, 2.18, 0.05), texMat(tile(plankTex, 1, 2), { bumpScale: 0.8 }), bedDoorPivot, V(0.44, 1.09, 0)); bedDoorPivot.rotation.y = -0.55;
mesh(new THREE.SphereGeometry(0.035, 12, 8), std(0xc8a050, { metalness: 0.8, roughness: 0.3 }), bedDoor, V(0.36, -0.05, 0.05));
// baseboards & door frames
for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.03, 0.09, HL), std(0x5a3a24), apt, V(sx * (HW - 0.015), 0.045, HL / 2));
function frame(parent, cx, cz, w, hgt, ry) { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; parent.add(g); const m = std(0xe6dccb, { roughness: 0.6 });
  mesh(new THREE.BoxGeometry(0.08, hgt + 0.08, 0.06), m, g, V(-w / 2 - 0.04, (hgt + 0.08) / 2, 0)); mesh(new THREE.BoxGeometry(0.08, hgt + 0.08, 0.06), m, g, V(w / 2 + 0.04, (hgt + 0.08) / 2, 0)); mesh(new THREE.BoxGeometry(w + 0.16, 0.08, 0.06), m, g, V(0, hgt + 0.04, 0)); }
frame(apt, 0, 0.02, 1.0, 2.15, 0); frame(apt, 0, HL - 0.02, 0.9, 2.2, 0); frame(apt, HW - 0.02, 3.1, 1.0, 2.15, Math.PI / 2);
// the front door: padded leatherette inside, brass peephole, lock with a key, chain
const doorPivot = new THREE.Group(); doorPivot.position.set(-0.5, 0, 0.0); apt.add(doorPivot);
const door = new THREE.Group(); door.position.set(0.5, 0, 0); doorPivot.add(door);
const leather = texMat(tile(leatherTex, 1, 1), { bumpScale: 3, rough: 0.55 });
mesh(new THREE.BoxGeometry(0.99, 2.14, 0.07), [std(0x3a1e14), std(0x3a1e14), std(0x3a1e14), std(0x3a1e14), leather, leather], door, V(0, 1.07, -0.035));
const brass = std(0xd8a850, { metalness: 0.9, roughness: 0.28 });
const peepIn = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 18), brass, door, V(0, 1.6, 0.012)); peepIn.rotation.x = Math.PI / 2;
mesh(new THREE.CircleGeometry(0.011, 16), new THREE.MeshStandardMaterial({ color: 0x9ab0c8, emissive: 0x9ad0b0, emissiveIntensity: 0.6, roughness: 0.1 }), door, V(0, 1.6, 0.028), { cast: false });
const lockPlate = mesh(new THREE.BoxGeometry(0.12, 0.22, 0.02), brass, door, V(0.33, 1.05, 0.012));
const thumb = new THREE.Group(); thumb.position.set(0.33, 1.1, 0.03); door.add(thumb); mesh(new THREE.BoxGeometry(0.018, 0.07, 0.025), brass, thumb, V(0, 0, 0.012));
const keyG = new THREE.Group(); keyG.position.set(0.33, 0.99, 0.03); door.add(keyG);
mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8), std(0xc8c8c0, { metalness: 0.9, roughness: 0.3 }), keyG, V(0, 0, 0.035)).rotation.x = Math.PI / 2;
mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 20), std(0xc8c8c0, { metalness: 0.9, roughness: 0.3 }), keyG, V(0, 0, 0.08));
const keyRing = mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 16), brass, keyG, V(0, -0.03, 0.085)); keyRing.rotation.x = 1.2;
mesh(new THREE.BoxGeometry(0.03, 0.04, 0.012), new THREE.MeshStandardMaterial({ color: 0xd8443a, roughness: 0.6 }), keyG, V(0, -0.055, 0.088));
const handle = mesh(new THREE.BoxGeometry(0.14, 0.025, 0.03), brass, door, V(0.33, 0.92, 0.045)); handle.position.x = 0.3;
// door chain from a slot on the frame to the door
const chain = new THREE.Group(); apt.add(chain);
for (let i = 0; i < 9; i++) { const l = mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 10), std(0xb8b8b0, { metalness: 0.9, roughness: 0.35 }), chain, V(0, 0, 0)); l.userData.i = i; }
function layChain(open, jitter = 0) { const a = V(0.52, 1.36, 0.05), b = open ? V(0.52, 1.0, 0.06) : V(0.3, 1.36, 0.06); chain.children.forEach((l, i) => { const t = i / 8; l.position.lerpVectors(a, b, t); l.position.y -= Math.sin(t * Math.PI) * (open ? 0.02 : 0.05) + Math.sin(i * 2 + jitter) * jitter * 0.004; l.rotation.set(i % 2 ? Math.PI / 2 : 0, 0, 0); }); }
// light under the door (from the landing) + shadow of two feet when someone stands there
const gapCanvas = document.createElement('canvas'); gapCanvas.width = 256; gapCanvas.height = 16; const gapTex = new THREE.CanvasTexture(gapCanvas); gapTex.colorSpace = THREE.SRGBColorSpace;
function drawGap(feet, bright) { const g = gapCanvas.getContext('2d'); g.fillStyle = `rgba(${Math.round(210 * bright)},${Math.round(240 * bright)},${Math.round(200 * bright)},1)`; g.fillRect(0, 0, 256, 16); if (feet) { g.fillStyle = '#060606'; g.fillRect(70, 0, 40, 16); g.fillRect(146, 0, 40, 16); } gapTex.needsUpdate = true; }
drawGap(true, 1);
const gapStrip = mesh(new THREE.PlaneGeometry(0.98, 0.014), new THREE.MeshBasicMaterial({ map: gapTex, toneMapped: false }), apt, V(0, 0.007, 0.002), { cast: false });
const gapGlow = mesh(new THREE.PlaneGeometry(1.1, 0.5), new THREE.MeshBasicMaterial({ color: 0x9fd8a8, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, map: canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 0, 2, 32, 0, 60); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }) }), apt, V(0, 0.003, 0.25), { cast: false }); gapGlow.rotation.x = -Math.PI / 2;
// right wall: shoe cabinet + lamp + clock; shoes; left wall: coats, mirror, grandmother's sampler
const cabinet = mesh(new THREE.BoxGeometry(0.42, 0.85, 0.9), texMat(tile(plankTex, 1, 1), { bumpScale: 0.8 }), apt, V(HW - 0.22, 0.425, 1.25));
for (const dz of [-0.2, 0.2]) mesh(new THREE.BoxGeometry(0.02, 0.3, 0.36), std(0x6a4a30), apt, V(HW - 0.43, 0.55, 1.25 + dz));
const lampBase = mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.3, 16), std(0x7a3a2a, { roughness: 0.4 }), apt, V(HW - 0.2, 1.0, 1.5));
const lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xf4d8a8, emissive: 0xffb060, emissiveIntensity: 1.4, side: THREE.DoubleSide, roughness: 0.8 });
const lampShade = mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.2, 20, 1, true), lampShadeMat, apt, V(HW - 0.2, 1.24, 1.5), { cast: false });
const clockBox = mesh(new THREE.BoxGeometry(0.2, 0.09, 0.08), std(0x1a1a1c, { roughness: 0.4 }), apt, V(HW - 0.2, 0.895, 1.05)); clockBox.rotation.y = -Math.PI / 2;
const clockFace = mesh(new THREE.PlaneGeometry(0.18, 0.078), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }), apt, V(HW - 0.2 - 0.041, 0.895, 1.05), { cast: false }); clockFace.rotation.y = -Math.PI / 2;
const keysBowl = mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.04, 16), std(0x3a6a8a, { roughness: 0.3 }), apt, V(HW - 0.22, 0.87, 0.85));
// shoes and slippers on the floor along the right wall
function shoe(x, z, ry, col, s = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); apt.add(g); const m = std(col, { roughness: 0.6 });
  mesh(new THREE.BoxGeometry(0.1, 0.05, 0.27), m, g, V(0, 0.025, 0)); mesh(new THREE.SphereGeometry(0.06, 12, 8), m, g, V(0, 0.04, 0.09)).scale.set(0.85, 0.6, 1); return g; }
[[0.95, 2.0, 0.1, 0x2a2a2e], [1.06, 2.05, 0.05, 0x2a2a2e], [0.9, 2.35, -0.2, 0x8a3a2a], [1.02, 2.4, -0.1, 0x8a3a2a], [-0.95, 0.6, 0.3, 0x5a6a8a], [-1.02, 0.85, 0.2, 0x5a6a8a]].forEach(([x, z, r, c]) => shoe(x, z, r, c));
// coats on hooks, left wall
const hookBar = mesh(new THREE.BoxGeometry(0.05, 0.08, 1.1), texMat(tile(plankTex, 1, 1)), apt, V(-HW + 0.03, 1.78, 0.9));
[[0.55, 0x7a4a3a], [0.85, 0x3a4a6a], [1.15, 0x8a7a4a]].forEach(([z, c], i) => { const coat = mesh(noisy(new THREE.CylinderGeometry(0.12, 0.2, 1.0, 12, 4), 0.05, 3), std(c, { roughness: 0.95 }), apt, V(-HW + 0.16, 1.25, z)); coat.scale.z = 0.65; coat.rotation.z = -0.05 + i * 0.03; });
mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), std(0x8a3a2a), apt, V(-HW + 0.16, 1.86, 1.15));
// mirror with a frame
mesh(new THREE.BoxGeometry(0.04, 0.9, 0.6), std(0x7a5a34, { roughness: 0.5 }), apt, V(-HW + 0.02, 1.45, 2.3));
const mirror = mesh(new THREE.PlaneGeometry(0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0x9aa4a8, metalness: 1, roughness: 0.05 }), apt, V(-HW + 0.045, 1.45, 2.3), { cast: false }); mirror.rotation.y = Math.PI / 2;
// grandmother's cross-stitch sampler: «ВНОЧІ НЕ ВІДПОВІДАЙ»
const samplerTex = canvasTex(640, 420, (g, w, h) => {
  g.fillStyle = '#f2ead6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,130,100,0.25)'; g.lineWidth = 1; for (let i = 0; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 8) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  const xs = (cx, cy, col, s = 7) => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - s / 2, cy - s / 2); g.lineTo(cx + s / 2, cy + s / 2); g.moveTo(cx + s / 2, cy - s / 2); g.lineTo(cx - s / 2, cy + s / 2); g.stroke(); };
  // ornament border: red/black crosses (Ukrainian embroidery)
  for (let x = 16; x < w - 8; x += 8) { const k = Math.floor(x / 8); for (const y of [16, h - 16]) xs(x, y, k % 6 < 3 ? '#b8202a' : '#1a1414'); if (k % 12 < 6) for (const y of [32, h - 32]) xs(x, y, '#b8202a'); }
  for (let y = 40; y < h - 40; y += 8) for (const x of [16, w - 16]) xs(x, y, Math.floor(y / 8) % 6 < 3 ? '#b8202a' : '#1a1414');
  // text made of crosses: render to a mask, then stitch
  const m = document.createElement('canvas'); m.width = w; m.height = h; const q = m.getContext('2d'); q.fillStyle = '#000'; q.textAlign = 'center'; q.font = '900 74px Inter';
  q.fillText('ВНОЧІ', w / 2, 150); q.fillText('НЕ ВІДПОВІДАЙ', w / 2, 260); const d = q.getImageData(0, 0, w, h).data;
  for (let y = 60; y < h - 60; y += 7) for (let x = 40; x < w - 40; x += 7) if (d[(y * w + x) * 4 + 3] > 120) xs(x, y, '#1a1414', 6);
  for (const cx of [110, 530]) for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; xs(cx + Math.cos(a) * 18, 330 + Math.sin(a) * 18, '#b8202a', 6); xs(cx + Math.cos(a) * 8, 330 + Math.sin(a) * 8, '#2a6a3a', 5); }
});
mesh(new THREE.BoxGeometry(0.03, 0.52, 0.76), std(0x5a3a22, { roughness: 0.5 }), apt, V(-HW + 0.02, 1.62, 3.55));
const sampler = mesh(new THREE.PlaneGeometry(0.68, 0.45), texMat(samplerTex, { bumpScale: 2, rough: 0.95 }), apt, V(-HW + 0.04, 1.62, 3.55), { cast: false }); sampler.rotation.y = Math.PI / 2;
// ceiling bulb fixture (switched on in the morning; bursts at the end)
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe0a0, emissiveIntensity: 0, roughness: 0.2 });
const bulb = mesh(new THREE.SphereGeometry(0.06, 16, 12), bulbMat, apt, V(0, 2.42, 4.4), { cast: false });
mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 6), std(0x222222), apt, V(0, 2.6, 4.4));
mesh(new THREE.ConeGeometry(0.2, 0.14, 20, 1, true), std(0xd8d0c0, { side: THREE.DoubleSide }), apt, V(0, 2.5, 4.4));
// kitchen beyond the doorway (just enough to read: window with moonlight, fridge, table edge)
const kitchen = mesh(new THREE.BoxGeometry(3, CEIL, 3), new THREE.MeshStandardMaterial({ color: 0x40485a, side: THREE.BackSide, roughness: 0.9 }), apt, V(HW + 1.5, CEIL / 2, 3.1), { cast: false, receive: true });
mesh(new THREE.BoxGeometry(0.6, 1.7, 0.6), std(0xd8dcd8, { roughness: 0.4 }), apt, V(HW + 0.6, 0.85, 4.1));
// footprints (wet), laid by an unseen walker: from the stairs to the door, then inside to the bedroom
const printTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = 'rgba(10,16,22,1)'; g.beginPath(); g.ellipse(64, 150, 34, 70, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(64, 50, 30, 34, 0, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + i * 16, 18 - Math.abs(i - 2) * 3, 8, 0, 7); g.fill(); } });
const printMat = new THREE.MeshStandardMaterial({ map: printTex, transparent: true, depthWrite: false, roughness: 0.05, metalness: 0.2, color: 0x2a3640 });
const PRINTS = [];
{ const path = [[2.4, -2.9], [1.9, -2.3], [1.3, -1.7], [0.7, -1.15], [0.25, -0.6], [0.0, -0.15], [0.12, 0.45], [-0.12, 1.05], [0.12, 1.65], [-0.12, 2.25], [0.12, 2.85], [-0.12, 3.45], [0.12, 4.05], [-0.12, 4.65], [0.12, 5.25], [-0.1, 5.85], [0.05, 6.4]];
  path.forEach(([x, z], i) => { const nx = path[Math.min(i + 1, path.length - 1)], pv = path[Math.max(i - 1, 0)]; const a = Math.atan2(nx[0] - pv[0], nx[1] - pv[1]);
    const p = mesh(new THREE.PlaneGeometry(0.14, 0.31), printMat, apt, V(x + (i % 2 ? 0.07 : -0.07) * Math.cos(a), 0.004, z), { cast: false }); p.rotation.set(-Math.PI / 2, 0, a + Math.PI); p.visible = false; PRINTS.push(p); }); }
const showPrints = n => PRINTS.forEach((p, i) => (p.visible = i < n));

// ================= LANDING (outside the door) =================
const land = new THREE.Group(); apt.add(land);
mesh(new THREE.PlaneGeometry(6, 3.6), texMat(tile(floorTileTex, 3, 1.8), { bumpScale: 1, rough: 0.5 }), land, V(0, 0, -1.8)).rotation.x = -Math.PI / 2;
const lwM = texMat(tile(landWallTex, 2, 1), { bumpScale: 0.8 });
mesh(new THREE.PlaneGeometry(6, CEIL), lwM, land, V(0, CEIL / 2, -3.6));
mesh(new THREE.PlaneGeometry(3.6, CEIL), lwM, land, V(-3, CEIL / 2, -1.8)).rotation.y = Math.PI / 2;
mesh(new THREE.PlaneGeometry(6, 3.6), std(0xd8d4c4, { roughness: 1 }), land, V(0, CEIL, -1.8)).rotation.x = Math.PI / 2;
// stairwell window (night / morning)
const winNight = canvasTex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c1430'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd88a'; const r = rng(3); for (let i = 0; i < 26; i++) g.fillRect(r() * w, h * 0.55 + r() * h * 0.4, 6, 8); g.fillStyle = '#e8eef8'; g.beginPath(); g.arc(190, 70, 22, 0, 7); g.fill(); });
const winMorning = canvasTex(256, 384, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ab0c8'); gr.addColorStop(1, '#e8dccc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#8a94a4'; for (let i = 0; i < 5; i++) g.fillRect(i * 56, h * 0.6 - i % 2 * 30, 48, h); });
const winMat = new THREE.MeshBasicMaterial({ map: winNight, toneMapped: false });
mesh(new THREE.PlaneGeometry(0.9, 1.3), winMat, land, V(0.6, 1.6, -3.58), { cast: false });
mesh(new THREE.BoxGeometry(1.0, 1.4, 0.06), std(0xe8e4dc), land, V(0.6, 1.6, -3.62));
mesh(new THREE.BoxGeometry(1.0, 0.04, 0.24), std(0xe8e4dc), land, V(0.6, 0.9, -3.5));
// neighbour's door and mailboxes on the left wall; stair railing on the right
mesh(new THREE.BoxGeometry(0.06, 2.1, 0.95), std(0x6a4a3a, { roughness: 0.6 }), land, V(-2.97, 1.05, -2.0));
mesh(new THREE.BoxGeometry(0.03, 0.12, 0.2), label('16', { w: 128, h: 64, bg: '#d8c890', fg: '#2a1d17' }) ? new THREE.MeshStandardMaterial({ map: label('16', { w: 128, h: 64, bg: '#d8c890', fg: '#2a1d17' }) }) : std(0xccccaa), land, V(-2.93, 1.75, -2.0));
const mbox = mesh(new THREE.BoxGeometry(0.2, 0.7, 1.0), std(0x4a6a5a, { metalness: 0.4, roughness: 0.5 }), land, V(-2.9, 1.3, -0.8));
for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.02, 0.18, 0.28), std(0x3a5a4a, { metalness: 0.5, roughness: 0.4 }), land, V(-2.79, 1.15 + Math.floor(i / 3) * 0.3, -1.12 + (i % 3) * 0.32));
for (let i = 0; i < 7; i++) mesh(new THREE.BoxGeometry(0.03, 0.95, 0.03), std(0x2a2a2a, { metalness: 0.6, roughness: 0.4 }), land, V(2.2, 0.47, -0.4 - i * 0.45));
mesh(new THREE.BoxGeometry(0.08, 0.06, 3.0), std(0x6a3a24, { roughness: 0.4 }), land, V(2.2, 0.97, -1.75));
mesh(new THREE.BoxGeometry(0.8, 0.3, 3.2), std(0x8a8478), land, V(2.65, -0.15, -1.8));
// door number plate + outer door face (same padded leatherette, darker)
mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ map: label('17', { w: 128, h: 80, bg: '#c8a050', fg: '#2a1d17' }), metalness: 0.6, roughness: 0.3 }), door, V(0, 1.85, -0.072), { cast: false }).rotation.y = Math.PI;
const peepOut = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16), brass, door, V(0, 1.6, -0.075)); peepOut.rotation.x = Math.PI / 2;
// bare bulb on a wire (flickers)
const lbulbMat = new THREE.MeshStandardMaterial({ color: 0xf0ffe8, emissive: 0xe0ffd0, emissiveIntensity: 4, roughness: 0.2 });
const lbulb = mesh(new THREE.SphereGeometry(0.05, 14, 10), lbulbMat, land, V(0, 2.35, -1.3), { cast: false });
mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 6), std(0x111111), land, V(0, 2.55, -1.3));

// ================= STREET (night, rain) =================
const street = new THREE.Group(); street.position.x = XS; scene.add(street);
mesh(new THREE.PlaneGeometry(40, 140), texMat(tile(asphaltTex, 8, 28), { rough: 0.18, metal: 0.4, bumpScale: 0.6 }), street, V(0, 0, -40)).rotation.x = -Math.PI / 2;
for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(3, 0.15, 140), texMat(tile(floorTileTex, 3, 120), { rough: 0.3 }), street, V(sx * 7.5, 0.075, -40));
for (let z = 10; z > -110; z -= 6) mesh(new THREE.PlaneGeometry(0.2, 2.6), new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.4 }), street, V(0, 0.01, z), { cast: false }).rotation.x = -Math.PI / 2;
const winLitTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3a3e48'; g.fillRect(0, 0, w, h); const r = rng(12); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const lit = r() < 0.18; g.fillStyle = lit ? ['#ffd890', '#ffe8b0', '#a8d0ff'][Math.floor(r() * 3)] : '#14161c'; g.fillRect(x * 64 + 14, y * 64 + 12, 36, 44); g.fillStyle = '#5a5e68'; g.fillRect(x * 64 + 10, y * 64 + 54, 44, 5); } });
const winLit2 = winLitTex.clone(); winLit2.needsUpdate = true;
function block(x, z, w, h, d, ry = 0) { const t = tile(winLitTex, w / 8, h / 8), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.8 }); const b = mesh(new THREE.BoxGeometry(w, h, d), [m, m, std(0x2a2c34), std(0x2a2c34), m, m], street, V(x, h / 2, z)); b.rotation.y = ry; return b; }
block(-16, -6, 14, 16, 12); block(-16, -26, 14, 20, 12); block(-16, -50, 14, 14, 12); block(-16, -75, 14, 24, 12); block(16, -10, 14, 18, 12); block(16, -34, 14, 14, 12); block(16, -60, 14, 22, 12); block(16, -88, 14, 16, 12); block(0, -118, 40, 30, 6);
const streetLamps = [];
for (let i = 0; i < 6; i++) { const z = 4 - i * 18, sx = i % 2 ? 1 : -1; const g = new THREE.Group(); g.position.set(sx * 6.4, 0, z); street.add(g);
  mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.5, 8), std(0x3a3e44, { metalness: 0.6 }), g, V(0, 2.75, 0)); mesh(new THREE.BoxGeometry(1.2, 0.08, 0.12), std(0x3a3e44), g, V(-sx * 0.55, 5.45, 0));
  mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffd0a0, emissive: 0xffa040, emissiveIntensity: 5 }), g, V(-sx * 1.05, 5.3, 0), { cast: false });
  const L = new THREE.PointLight(0xffa860, 30, 18, 1.6); L.position.set(-sx * 1.05, 5.1, 0); g.add(L); streetLamps.push(L); }
// metro entrance: pavilion, red «М», shutter down, «ЗАЧИНЕНО»
const metro = new THREE.Group(); metro.position.set(4, 0, -42); street.add(metro);
mesh(new THREE.BoxGeometry(5, 3, 3), std(0x8a8e94, { roughness: 0.5, metalness: 0.2 }), metro, V(0, 1.5, 0));
mesh(new THREE.BoxGeometry(5.6, 0.3, 3.6), std(0x5a5e64), metro, V(0, 3.1, 0));
const shutterTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a7e84'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = '#5a5e64'; g.fillRect(0, y, w, 3); g.fillStyle = '#9a9ea4'; g.fillRect(0, y + 4, w, 2); } });
mesh(new THREE.PlaneGeometry(2.4, 2.3), texMat(shutterTex, { metal: 0.6, rough: 0.4, bumpScale: 2 }), metro, V(0.6, 1.15, 1.51), { cast: false });
mesh(new THREE.PlaneGeometry(1.3, 0.42), new THREE.MeshStandardMaterial({ map: label('ЗАЧИНЕНО', { w: 512, h: 160, bg: '#c8202a', fg: '#ffffff' }), emissive: 0x401010, roughness: 0.5 }), metro, V(0.6, 1.5, 1.53), { cast: false });
mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshStandardMaterial({ map: label('00:00–05:30', { w: 512, h: 220, bg: '#f2f2ee', fg: '#1a1a1a', size: 0.4 }), roughness: 0.6 }), metro, V(-1.5, 1.5, 1.52), { cast: false });
const mTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#ff2a30'; g.font = '900 230px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('М', w / 2, h / 2 + 10); });
mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 8), std(0x3a3e44, { metalness: 0.6 }), metro, V(-2.9, 2.3, 1.3));
const mSign = mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: mTex, transparent: true, toneMapped: false, color: 0xff6060 }), metro, V(-2.9, 4.9, 1.35), { cast: false });
const mLight = new THREE.PointLight(0xff3030, 14, 10, 1.5); mLight.position.set(-2.9, 4.6, 2); metro.add(mLight);
// rain
const RAIN = 2600, rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN * 6), 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xa8c0e0, transparent: true, opacity: 0.45 })); rain.frustumCulled = false; scene.add(rain);
function updateRain(tt, on) { rain.visible = on; if (!on) return; const p = rainGeo.attributes.position, c = camera.position, f = V(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let i = 0; i < RAIN; i++) { const r = rng(i * 13 + 7); const dz = 0.5 + r() * 16, base = c.clone().addScaledVector(f, dz); const x = base.x + (r() - 0.5) * dz * 1.4, z = base.z + (r() - 0.5) * dz * 1.4; const yy = c.y + 6 - (((tt * 9 + r() * 12) % 12)); p.setXYZ(i * 2, x, yy, z); p.setXYZ(i * 2 + 1, x - 0.02, yy - 0.35, z + 0.03); } p.needsUpdate = true; }

// ================= PLAYGROUND (memory, sunny) =================
const play = new THREE.Group(); play.position.x = XP; scene.add(play);
mesh(new THREE.CircleGeometry(40, 48), texMat(tile(grassTex, 14, 14), { bumpScale: 2 }), play, V(0, 0, 0)).rotation.x = -Math.PI / 2;
mesh(new THREE.CircleGeometry(3.2, 40), texMat(tile(sandTex, 3, 3), { bumpScale: 2 }), play, V(0, 0.01, 0)).rotation.x = -Math.PI / 2;
const red = std(0xd8402e, { roughness: 0.45, metalness: 0.3 }), yel = std(0xf2c230, { roughness: 0.45, metalness: 0.3 });
for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 10), red, play, V(sx * 1.2, 1.25, sz * 0.55)); leg.rotation.x = -sz * 0.2; leg.rotation.z = 0; }
mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 10), yel, play, V(0, 2.55, 0)).rotation.z = Math.PI / 2;
const swing = new THREE.Group(); swing.position.set(0, 2.55, 0); play.add(swing);
for (const sx of [-0.25, 0.25]) mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.95, 6), std(0x9a9a9a, { metalness: 0.8 }), swing, V(sx, -0.98, 0));
mesh(new THREE.BoxGeometry(0.62, 0.05, 0.24), texMat(tile(plankTex, 1, 1)), swing, V(0, -1.95, 0));
// a bench, a tree, a fence: memory props
mesh(new THREE.BoxGeometry(1.6, 0.06, 0.4), texMat(tile(plankTex, 2, 1)), play, V(-3.6, 0.45, -1.6)); for (const sx of [-0.7, 0.7]) mesh(new THREE.BoxGeometry(0.06, 0.45, 0.36), std(0x3a3a3a), play, V(-3.6 + sx, 0.22, -1.6));
{ const tr = mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 10), std(0x6a4a30), play, V(4.2, 1.5, -3)); const crown = mesh(noisy(new THREE.IcosahedronGeometry(2, 2), 0.12, 2), std(0x4f8a2e, { roughness: 0.9 }), play, V(4.2, 4.0, -3)); }
for (let i = 0; i < 16; i++) mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), std(0xe8e0d0), play, V(-7 + i * 0.9, 0.4, -6));
mesh(new THREE.BoxGeometry(14, 0.06, 0.04), std(0xe8e0d0), play, V(-0.2, 0.7, -6));
// the knee with seven stitches (insert)
const SKIN_C = '#f4f1ea';
const kneeTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#7ab0d8'; g.fillRect(0, 0, w, h); // shorts / background
  g.fillStyle = SKIN_C; g.beginPath(); g.ellipse(256, 300, 170, 240, 0, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a1d17'; g.stroke();
  g.fillStyle = 'rgba(230,120,110,0.35)'; g.beginPath(); g.ellipse(256, 270, 90, 60, 0, 0, 7); g.fill();
  g.strokeStyle = '#c8303a'; g.lineWidth = 8; g.beginPath(); g.moveTo(170, 300); g.quadraticCurveTo(256, 250, 340, 286); g.stroke();
  g.strokeStyle = '#1a1414'; g.lineWidth = 7; for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, x = 170 + t * 170, y = 300 - Math.sin(t * Math.PI) * 30 - t * 10; g.beginPath(); g.moveTo(x - 10, y - 22); g.lineTo(x + 10, y + 22); g.stroke(); }
  g.fillStyle = '#7ab0d8'; g.fillRect(0, 0, w, 90); g.lineWidth = 10; g.strokeStyle = '#2a1d17'; g.beginPath(); g.moveTo(0, 90); g.lineTo(w, 90); g.stroke();
});
const kneeQuad = mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: kneeTex, roughness: 0.8 }), play, V(0.6, 0.6, 1.6), { cast: false });

// ================= BEDROOM (memory day/night, and mother's room tonight) =================
const bed = new THREE.Group(); bed.position.x = XB; scene.add(bed);
mesh(new THREE.BoxGeometry(5, 3, 5), texMat(tile(floralTex, 4, 2.4), { bumpScale: 0.5, extra: { side: THREE.BackSide } }), bed, V(0, 1.5, 0), { cast: false });
mesh(new THREE.PlaneGeometry(5, 5), texMat(tile(parquetTex, 2, 2), { rough: 0.5 }), bed, V(0, 0.005, 0)).rotation.x = -Math.PI / 2;
const bedFrame = mesh(new THREE.BoxGeometry(1.5, 0.45, 2.2), texMat(tile(plankTex, 1, 1)), bed, V(0, 0.225, -1.2));
mesh(new THREE.BoxGeometry(1.5, 1.0, 0.08), texMat(tile(plankTex, 1, 1)), bed, V(0, 0.5, -2.3));
const blanket = mesh(noisy(new THREE.BoxGeometry(1.56, 0.36, 1.5, 8, 2, 8), 0.025, 4), texMat(tile(quiltTex, 2, 2), { bumpScale: 1 }), bed, V(0, 0.6, -0.75));
mesh(noisy(new THREE.BoxGeometry(1.1, 0.18, 0.45, 6, 2, 4), 0.04, 3), std(0xf4f0e8, { roughness: 0.9 }), bed, V(0, 0.55, -1.95));
mesh(new THREE.BoxGeometry(0.5, 0.6, 0.45), texMat(tile(plankTex, 1, 1)), bed, V(1.15, 0.3, -1.9));
const nLampShade = mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xf8d8b0, emissive: 0xffa850, emissiveIntensity: 1.6, side: THREE.DoubleSide }), bed, V(1.15, 0.95, -1.95), { cast: false });
mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.3, 10), std(0xc8a050, { metalness: 0.7, roughness: 0.3 }), bed, V(1.15, 0.75, -1.95));
const clock2Canvas = document.createElement('canvas'); clock2Canvas.width = 256; clock2Canvas.height = 112; const clock2Tex = new THREE.CanvasTexture(clock2Canvas); clock2Tex.colorSpace = THREE.SRGBColorSpace;
{ const g = clock2Canvas.getContext('2d'); g.fillStyle = '#100808'; g.fillRect(0, 0, 256, 112); g.font = '800 84px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ff4630'; g.fillText('03:18', 128, 58); clock2Tex.needsUpdate = true; }
mesh(new THREE.BoxGeometry(0.2, 0.09, 0.08), std(0x1a1a1c), bed, V(1.0, 0.645, -1.75)).rotation.y = -0.4;
const clock2 = mesh(new THREE.PlaneGeometry(0.18, 0.078), new THREE.MeshBasicMaterial({ map: clock2Tex, toneMapped: false }), bed, V(1.0, 0.645, -1.75), { cast: false }); clock2.rotation.y = -0.4; clock2.translateZ(0.041);
const winBed = mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ map: winNight, toneMapped: false }), bed, V(-2.48, 1.6, -0.6), { cast: false }); winBed.rotation.y = Math.PI / 2;
for (const dz of [-0.75, 0.75]) { const c = mesh(noisy(new THREE.BoxGeometry(0.06, 1.8, 0.45, 1, 6, 4), 0.06, 4), std(0xc8584a, { roughness: 0.95 }), bed, V(-2.42, 1.55, -0.6 + dz)); }
// plush bunny (Зайчик)
const bunny = new THREE.Group(); bed.add(bunny); { const m = std(0xe8e0e8, { roughness: 1 }), mp = std(0xf0a0b8, { roughness: 1 });
  mesh(new THREE.SphereGeometry(0.11, 16, 12), m, bunny, V(0, 0.11, 0)).scale.set(1, 1.1, 0.9); mesh(new THREE.SphereGeometry(0.085, 16, 12), m, bunny, V(0, 0.29, 0));
  for (const sx of [-1, 1]) { const e = mesh(new THREE.CapsuleGeometry(0.025, 0.14, 4, 8), m, bunny, V(sx * 0.04, 0.42, 0)); e.rotation.z = -sx * 0.25; mesh(new THREE.CapsuleGeometry(0.012, 0.1, 4, 8), mp, bunny, V(sx * 0.04, 0.42, 0.016)).rotation.z = -sx * 0.25; mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0x1a1414), bunny, V(sx * 0.03, 0.3, 0.075)); }
  mesh(new THREE.SphereGeometry(0.016, 8, 6), mp, bunny, V(0, 0.27, 0.085)); }

// ================= KITCHEN (memory: the pie; grandmother at night) =================
const kit = new THREE.Group(); kit.position.x = XK; scene.add(kit);
mesh(new THREE.BoxGeometry(5, 3, 5), texMat(tile(wallpaperTex, 4, 1.6), { bumpScale: 0.5, extra: { side: THREE.BackSide } }), kit, V(0, 1.5, 0), { cast: false });
mesh(new THREE.PlaneGeometry(5, 5), texMat(tile(floorTileTex, 4, 4), { rough: 0.5 }), kit, V(0, 0.005, 0)).rotation.x = -Math.PI / 2;
mesh(new THREE.BoxGeometry(1.4, 0.06, 0.9), texMat(tile(checkTex, 2, 1.3), { bumpScale: 0.6 }), kit, V(0, 0.78, -0.6));
for (const sx of [-0.6, 0.6]) for (const sz of [-0.35, 0.35]) mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), std(0x6a4a30), kit, V(sx, 0.38, -0.6 + sz));
const kWin = mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc8f8'); gr.addColorStop(1, '#fff0d0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#7ab048'; g.fillRect(0, h * 0.7, w, h); }), toneMapped: false }), kit, V(0, 1.6, -2.48), { cast: false });
const kWinMat = kWin.material, kWinDay = kWinMat.map;
mesh(new THREE.BoxGeometry(1.3, 0.06, 0.25), std(0xf2f0ea), kit, V(0, 0.98, -2.4)); mesh(new THREE.BoxGeometry(0.06, 1.3, 0.06), std(0xf2f0ea), kit, V(0, 1.6, -2.46)); mesh(new THREE.BoxGeometry(1.3, 0.06, 0.06), std(0xf2f0ea), kit, V(0, 1.6, -2.46));
mesh(new THREE.BoxGeometry(0.9, 0.9, 0.5), texMat(tile(plankTex, 1, 1)), kit, V(-1.8, 0.45, -2.2)); mesh(new THREE.BoxGeometry(0.9, 0.6, 0.35), texMat(tile(plankTex, 1, 1)), kit, V(-1.8, 1.9, -2.3));
// rushnyk (embroidered towel) on the wall
mesh(new THREE.PlaneGeometry(0.35, 1.0), new THREE.MeshStandardMaterial({ map: canvasTex(128, 360, (g, w, h) => { g.fillStyle = '#f4eee0'; g.fillRect(0, 0, w, h); for (const y of [30, 300]) for (let x = 6; x < w; x += 10) { g.fillStyle = (x / 10) % 3 ? '#b8202a' : '#1a1414'; g.fillRect(x, y + Math.abs((x % 40) - 20) * 0.6, 7, 7); } }), roughness: 0.95 }), kit, V(1.2, 1.7, -2.47), { cast: false });
// cherry pie with lattice + steam
const pie = new THREE.Group(); pie.position.set(0, 0.81, -0.55); kit.add(pie);
mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.05, 32), std(0xe8e2d4, { roughness: 0.3 }), pie, V(0, 0.025, 0));
mesh(new THREE.CylinderGeometry(0.21, 0.2, 0.06, 32), texMat(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a1420'; g.fillRect(0, 0, w, h); const r = rng(2); for (let i = 0; i < 60; i++) { g.fillStyle = ['#b8202c', '#6a0e18', '#d8404a'][i % 3]; g.beginPath(); g.arc(r() * w, r() * h, 8 + r() * 10, 0, 7); g.fill(); } g.strokeStyle = '#e0a860'; g.lineWidth = 18; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + 40, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 48); g.lineTo(w, i * 48 + 40); g.stroke(); } }), { bumpScale: 3, rough: 0.5 }), pie, V(0, 0.07, 0));
mesh(new THREE.TorusGeometry(0.205, 0.025, 8, 32), std(0xd8a058, { roughness: 0.6 }), pie, V(0, 0.1, 0)).rotation.x = Math.PI / 2;
const steamTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const steam = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.5 })); pie.add(s); steam.push(s); }
// candle (grandmother's scene)
const candle = new THREE.Group(); candle.position.set(0.35, 0.81, -0.4); kit.add(candle);
mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), std(0xf2e8d0, { roughness: 0.6 }), candle, V(0, 0.1, 0));
const flame = mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd080, toneMapped: false }), candle, V(0, 0.235, 0), { cast: false }); flame.scale.set(0.7, 1.6, 0.7);
const candleL = new THREE.PointLight(0xffa040, 0, 6, 1.6); candleL.position.set(0, 0.3, 0.05); candle.add(candleL);

// ---------- sky (day memory / night street) ----------
const skyNight = paintSky('#060a1c', '#141c40', '#3a3050', '#2a3050', '#141a34', 5, 8);
const skyDay = paintSky2('#2a66c8', '#5c9ce6', '#a9d0f2', '#f4d6b0', '#fffaf0', '#e8b8a0', 3);
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), new THREE.MeshBasicMaterial({ map: skyNight, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
skyDome.userData.noDepth = true; scene.add(skyDome);

// ---------- sparks & dust (lamp burst, knocks) ----------
const sparkTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.3, 'rgba(255,200,90,0.9)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const SPARKS = 120, sparks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: sparkTex, size: 0.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
sparks.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3)); sparks.frustumCulled = false; scene.add(sparks);
function updateSparks(origin, age) { sparks.visible = age >= 0 && age < 2.2; if (!sparks.visible) return; const p = sparks.geometry.attributes.position;
  for (let i = 0; i < SPARKS; i++) { const r = rng(i * 17 + 3); const v = V((r() - 0.5) * 3, r() * 1.5 - 0.3, (r() - 0.5) * 3); const life = 0.6 + r() * 1.4, a = Math.min(age, life);
    p.setXYZ(i, origin.x + v.x * a, Math.max(0.01, origin.y + v.y * a - 4.9 * a * a), origin.z + v.z * a); if (age > life) p.setXYZ(i, 0, -50, 0); } p.needsUpdate = true; sparks.material.opacity = Math.max(0, 1 - age / 2.2); }
const dustTex = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(220,210,190,0.7)'); gr.addColorStop(1, 'rgba(220,210,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const DUST = 90, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: dustTex, size: 0.03, transparent: true, depthWrite: false, opacity: 0.9 }));
dust.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3)); dust.frustumCulled = false; scene.add(dust);
function updateDust(x0, x1, y, z, age) { dust.visible = age >= 0 && age < 1.6; if (!dust.visible) return; const p = dust.geometry.attributes.position;
  for (let i = 0; i < DUST; i++) { const r = rng(i * 7 + 1); p.setXYZ(i, lerp(x0, x1, r()) + Math.sin(age * 3 + i) * 0.02, y - age * age * 1.2 * (0.5 + r()), z + (r() - 0.5) * 0.08); } p.needsUpdate = true; }

// ---------- cast ----------
const denys = new Card(DENYS, scene); denys.scale0 = 1.0;
const fake = new Card(FAKE, scene); fake.scale0 = 0.97;
const momC = new Card(MOM, scene); momC.scale0 = 0.97;
const momHome = new Card(MOM_HOME, scene); momHome.scale0 = 0.97;
const momBed = new Card(MOM_BED, scene, { shadow: false }); momBed.scale0 = 0.97;
const kid = new Card(KID, scene); kid.scale0 = 0.6;
const gran = new Card(GRAN, scene); gran.scale0 = 0.9;
const kidBed = new Card({ ...KID, outfit: 'pajama', color: '#7aa0d8', expr: 'sleep', print: undefined }, scene, { shadow: false }); kidBed.scale0 = 0.6;

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x3a4a80, 0x1a1410, 0.3); scene.add(hemi);
function spot(col, int, dist, angle, shadow = true) { const L = new THREE.SpotLight(col, int, dist, angle, 0.9, 1.5); L.castShadow = shadow; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0006; L.shadow.radius = 4; L.shadow.camera.near = 0.1; scene.add(L, L.target); return L; }
const lampL = spot(0xffa850, 9, 9, 1.25); lampL.position.set(HW - 0.2, 1.3, 1.5); lampL.target.position.set(-0.6, 0.6, 2.2);
const lampFill = new THREE.PointLight(0xffa050, 1.2, 4, 1.5); lampFill.position.set(HW - 0.25, 1.25, 1.5); scene.add(lampFill);
const moonL = spot(0x6a88ff, 14, 10, 0.8); moonL.position.set(HW + 2.4, 2.3, 3.1); moonL.target.position.set(-0.6, 0, 3.1);
const ceilL = spot(0xffe2b0, 0, 8, 1.4); ceilL.position.set(0, 2.38, 4.4); ceilL.target.position.set(0, 0, 4.0);
const landL = spot(0xd8ffd0, 10, 7, 1.35); landL.position.set(0, 2.3, -1.3); landL.target.position.set(0, 0, -1.0);
const morningL = spot(0xdfe6f2, 0, 12, 1.0); morningL.position.set(0.6, 2.0, -3.4); morningL.target.position.set(0, 0.6, 1.5);
const doorGlow = new THREE.PointLight(0xdfe8f2, 0, 6, 1.4); doorGlow.position.set(0, 1.4, -0.4); scene.add(doorGlow);
const sun = new THREE.DirectionalLight(0xffd8a0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 60 }); scene.add(sun, sun.target);
const bedLampL = spot(0xffa050, 0, 6, 1.3);
const kitSunL = spot(0xffe0a0, 0, 10, 0.9);
const faceL = new THREE.PointLight(0x9fc0ff, 0, 3, 1.5); scene.add(faceL); // phone glow / cold rim on the thing in the dark
const allLights = [hemi, lampL, lampFill, moonL, ceilL, landL, morningL, doorGlow, sun, bedLampL, kitSunL, candleL, faceL, mLight, ...streetLamps];

const envCache = {};
function envOf(t, k) { if (!envCache[k]) { t.mapping = THREE.EquirectangularReflectionMapping; envCache[k] = pmrem.fromEquirectangular(t).texture; t.mapping = THREE.UVMapping; } return envCache[k]; }
// moods: 'night' (apartment 03:17), 'land' (landing at night), 'street', 'mem' (warm memory day), 'memNight' (bedtime / candle), 'momRoom', 'morning'
function applyMood(m) {
  allLights.forEach(L => { if (L !== mLight && !streetLamps.includes(L)) L.intensity = 0; });
  streetLamps.forEach(L => (L.intensity = m === 'street' ? 30 : 0)); mLight.intensity = m === 'street' ? 14 : 0;
  morningL.color.set(0xdfe6f2); faceL.color.set(0x9fc0ff); kWinMat.map = kWinDay;
  lampShadeMat.emissiveIntensity = 0; bulbMat.emissiveIntensity = 0; lbulbMat.emissiveIntensity = 0; nLampShade.material.emissiveIntensity = 0; candleL.intensity = 0; flame.visible = false;
  skyDome.visible = m === 'street' || m === 'mem'; skyDome.material.map = m === 'mem' ? skyDay : skyNight;
  scene.fog = null; renderer.toneMappingExposure = 1.0; grade.uniforms.mem.value = 0; grade.uniforms.warm.value = 0.6; grade.uniforms.cold.value = 0;
  winMat.map = m === 'morning' ? winMorning : winNight;
  rainOn = m === 'street';
  if (m === 'night' || m === 'land') {
    hemi.color.set(0x34447a); hemi.groundColor.set(0x14100c); hemi.intensity = 0.35;
    lampL.intensity = 9; lampFill.intensity = 1.6; lampShadeMat.emissiveIntensity = 1.4; moonL.intensity = 14; landL.intensity = 5; lbulbMat.emissiveIntensity = 4;
    scene.environment = envOf(skyNight, 'n'); scene.environmentIntensity = 0.25; renderer.toneMappingExposure = 1.15; grade.uniforms.cold.value = 0.5;
  } else if (m === 'street') {
    hemi.color.set(0x2a3a6a); hemi.groundColor.set(0x0a0a10); hemi.intensity = 0.5;
    scene.environment = envOf(skyNight, 'n'); scene.environmentIntensity = 0.4; scene.fog = new THREE.Fog(0x1a2040, 20, 110); renderer.toneMappingExposure = 1.2; grade.uniforms.cold.value = 0.6;
  } else if (m === 'mem') {
    hemi.color.set(0xb8d4ff); hemi.groundColor.set(0x8a7048); hemi.intensity = 1.1; sun.intensity = 3.4; sun.color.set(0xffd8a0);
    lampL.intensity = 0; scene.environment = envOf(skyDay, 'd'); scene.environmentIntensity = 0.7; scene.fog = new THREE.Fog(0xf8e0b8, 18, 70); grade.uniforms.mem.value = 1; grade.uniforms.warm.value = 1.2;
  } else if (m === 'memNight') {
    hemi.color.set(0x5a4a6a); hemi.groundColor.set(0x1a1008); hemi.intensity = 0.35; scene.environment = envOf(skyNight, 'n'); scene.environmentIntensity = 0.3; grade.uniforms.mem.value = 1; grade.uniforms.warm.value = 1.3; renderer.toneMappingExposure = 1.1;
  } else if (m === 'momRoom') {
    hemi.color.set(0x3a4a7a); hemi.groundColor.set(0x1a1008); hemi.intensity = 0.4; scene.environment = envOf(skyNight, 'n'); scene.environmentIntensity = 0.3; renderer.toneMappingExposure = 1.15;
    bedLampL.intensity = 16; nLampShade.material.emissiveIntensity = 1.8; grade.uniforms.warm.value = 1.0;
  } else if (m === 'morning') {
    hemi.color.set(0xb8c4d8); hemi.groundColor.set(0x4a4038); hemi.intensity = 0.75; morningL.intensity = 16; landL.intensity = 0; lbulbMat.emissiveIntensity = 0;
    ceilL.intensity = 7; bulbMat.emissiveIntensity = 3; lampL.intensity = 5; lampShadeMat.emissiveIntensity = 1.2; doorGlow.intensity = 0;
    scene.environment = envOf(skyNight, 'n'); scene.environmentIntensity = 0.5; grade.uniforms.cold.value = 0.35;
  }
}
let rainOn = false;
const MOOD = {
  A_clock: 'night', A_lock: 'night', B_landing: 'land', B_peep: 'land', A_denysCU: 'night', C_fly: 'street', C_metro: 'street', A_ear: 'night',
  M_swing: 'mem', M_knee: 'mem', M_bunny: 'memNight', M_pie: 'mem', A_key: 'night', A_jump: 'night', A_screen: 'night', E_momBed: 'momRoom', A_realize: 'night',
  B_peepBlank: 'land', A_knocks: 'night', M_momKnock: 'mem', M_gran: 'memNight', A_sampler: 'night', A_wait: 'night', A_clock7: 'morning', B_peepEmpty: 'morning',
  A_open: 'morning', B_nobody: 'morning', A_prints: 'morning', A_turn: 'morning', A_burst: 'morning', A_dark: 'morning',
};

// ---------- camera (eye level or slightly above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2)); // gentle banking in motion (§5.1, 1–4°)
  setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0022 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); } // moderate DOF (§5.1 rev. 3)
const EYE = 1.59;
const jit = (n, a) => Math.sin(n * 2.7) * a + Math.sin(n * 5.3) * a * 0.5;
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const pick = (n, arr, every = 18) => arr[Math.floor(n / every) % arr.length];
const OUT = V(0, 0, -1); // door outward direction

// ---------- shots ----------
let peep = 0, camYaw = 0;
function setupShot(id, n, t) {
  applyMood(MOOD[id]);
  cards.forEach(c => c.reset());
  doorPivot.rotation.y = 0; door.position.set(0.5, 0, 0); layChain(false); thumb.rotation.z = 0; keyG.rotation.z = 0; bedDoorPivot.rotation.y = -0.55; bedDoor.position.set(0.44, 1.09, 0);
  showPrints(0); drawGap(false, 1); gapStrip.visible = true; gapGlow.visible = true; kneeQuad.visible = false; bunny.visible = false; steam.forEach(s => (s.visible = false)); candle.visible = false; pie.visible = true;
  peep = 0; rollAmp = 0.03; faceL.intensity = 0; sparks.visible = false; dust.visible = false;
  const tt = n / FPS;
  // the landing bulb flickers all night
  const flick = (Math.sin(n * 1.7) > 0.93 || Math.sin(n * 0.31 + 2) > 0.985) ? 0.25 : 1;
  if (MOOD[id] === 'night' || MOOD[id] === 'land') { landL.intensity = 5 * flick; lbulbMat.emissiveIntensity = 4 * flick; }
  setClock(n < 19 ? '03:16' : '03:17');
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'A_clock': { // 03:16 → 03:17 flips; Denys a blur behind
      denys.at(-0.1, 0, 0.55).set({ arms: 'lock', expr: 'worried' }); denys.flip = true;
      drawGap(true, flick);
      const c = clockFace.position.clone();
      cam(c.clone().add(V(-0.42, 0.12, 0.3)), c.clone().add(V(-0.3, 0.08, 0.18)), c.clone(), c.clone().add(V(0, 0, 0.02)), t, 50);
      setFocus(t < 0.75 ? 0.4 : lerp(0.4, 1.4, smooth((t - 0.75) / 0.25)), 1.6); break; }
    case 'A_lock': { // the hand on the lock, the door, the light under it
      denys.at(-0.05, 0, 0.62).set({ arms: 'lock', expr: pick(n, ['worried', 'listen', 'worried', 'terror']), legs: 'stand' }); denys.flip = false; denys.mesh.position.x = jit(n, 0.004);
      drawGap(true, flick);
      cam(V(1.0, 1.7, 2.55), V(0.85, 1.66, 2.25), V(0.0, 1.25, 0.35), V(0.05, 1.22, 0.3), t, 60); break; }
    case 'B_landing': { // she stands there crying, shoulders shaking, wet
      fake.at(0, 0, -0.55).set({ expr: 'neutral' }); fake.mesh.position.y = Math.abs(Math.sin(n * 0.9)) * 0.02; fake.tilt = Math.sin(n * 0.5) * 0.03;
      cam(V(-1.6, 1.9, -2.7), V(-1.25, 1.85, -2.35), V(0, 1.4, -0.3), V(0, 1.45, -0.4), t, 62); break; }
    case 'B_peep': case 'B_peepBlank': { // fish-eye through the peephole
      peep = 1; const blank = id === 'B_peepBlank';
      fake.at(0, 0, blank ? -0.42 : -0.6).set(blank ? { expr: 'blank', wetHair: false } : { expr: 'neutral', arms: 'down' });
      if (!blank) { fake.mesh.position.y = Math.abs(Math.sin(n * 0.9)) * 0.02; fake.tilt = Math.sin(n * 0.45) * 0.04; }
      else { fake.mesh.position.y = 0.03 * smooth(t * 3); landL.intensity = 6; lbulbMat.emissiveIntensity = 2.5; }
      cam(V(0, 1.6, -0.06), V(0, 1.6, -0.08), V(0, blank ? 1.68 : 1.45, -1.5), V(0, blank ? 1.7 : 1.5, -1.5), t, 100, 0); setFocus(0.6, 0.2); break; }
    case 'A_denysCU': { // listening, eye level: worried → cry → listen
      denys.at(0.12, 0, 0.5).set({ arms: 'lock', expr: pick(n, ['worried', 'terror', 'listen', 'worried'], 13) }); denys.flip = true; drawGap(true, flick);
      cam(V(-0.6, 1.72, 1.85), V(-0.48, 1.7, 1.55), V(0.1, 1.45, 0.45), V(0.12, 1.45, 0.45), t, 52); break; }
    // ---------------- «Бачите,» ----------------
    case 'C_fly': { // from his lit window along the rainy street to the far end of the city
      const z0 = 8, z1 = -26; cam(V(XS - 6, 9, z0), V(XS - 1.5, 7, z1), V(XS - 4, 5, z0 - 20), V(XS + 3, 3, z1 - 30), t, 70, 0.06); break; }
    case 'C_metro': {
      const m = V(XS + 4, 0, -42); cam(m.clone().add(V(-4.2, 2.6, 11)), m.clone().add(V(-3.4, 2.4, 9)), m.clone().add(V(-1.2, 2.6, 1.3)), m.clone().add(V(-0.9, 2.5, 1.3)), t, 62); break; }
    case 'A_ear': { // ear to the door; two feet shadows in the light under the door
      denys.at(0.18, 0, 0.32).set({ arms: 'lock', expr: pick(n, ['listen', 'terror', 'listen'], 16) }); denys.flip = true; drawGap(true, flick);
      cam(V(-0.75, 1.75, 1.6), V(-0.6, 1.6, 1.3), V(0.1, 1.1, 0.1), V(0.1, 0.9, 0.05), t, 60); break; }
    // ---------------- memories (warm) ----------------
    case 'M_swing': { // six years old on the swing; at the top he flies off
      const P0 = V(XP, 0, 0); sun.position.copy(P0.clone().add(V(-8, 10, 6))); sun.target.position.copy(P0);
      const a = Math.sin(tt * 3.2) * 0.75 * (t < 0.72 ? 1 : 0); swing.rotation.x = t < 0.72 ? a : Math.sin(tt * 3.2) * 0.75 * Math.exp(-(t - 0.72) * 6);
      if (t < 0.72) { const seat = V(0, -1.95, 0).applyEuler(swing.rotation).add(V(XP, 2.55, 0)); kid.at(seat.x, seat.y - 0.36, seat.z).set({ arms: 'up', expr: 'happy', legs: 'jump' }); }
      else { const k = smooth((t - 0.72) / 0.2); kid.at(XP + 0.2, lerp(0.9, 0, k), lerp(0.6, 1.4, k)).set({ expr: k < 1 ? 'shock' : 'cry', arms: 'up', legs: 'jump' }); kid.lie = k * 0.8; }
      momC.at(XP - 1.5, 0, 1.2).set({ expr: t < 0.72 ? 'smile' : 'shock', arms: t < 0.72 ? 'wave' : 'up' });
      cam(V(XP + 3.4, 1.7, 4.8), V(XP + 2.6, 1.6, 4.0), V(XP, 1.0, 0.3), V(XP + 0.2, 0.8, 0.6), t, 60); break; }
    case 'M_knee': { // seven stitches
      kneeQuad.visible = true; const kq = kneeQuad.position.clone().add(V(XP, 0, 0)); sun.position.set(XP - 8, 10, 6); sun.target.position.set(XP, 0, 0);
      kid.at(XP + 0.9, 0, 0.6).set({ expr: 'cry' }); momC.at(XP - 0.4, 0, 0.8).set({ expr: 'worried', arms: 'tuck' });
      cam(kq.clone().add(V(-0.1, 0.05, 0.62)), kq.clone().add(V(0.02, 0.02, 0.42)), kq, kq.clone().add(V(0.03, 0, 0)), t, 48); setFocus(0.45, 1.4); break; }
    case 'M_bunny': { // bedtime: she whispers «Зайчику» — the bunny in his arms
      const B = V(XB, 0, 0); bedLampL.intensity = 9; nLampShade.material.emissiveIntensity = 1.8; bedLampL.position.copy(B.clone().add(V(1.15, 1.05, -1.9))); bedLampL.target.position.copy(B.clone().add(V(-0.5, 0.6, -1.2)));
      faceL.intensity = 2.5; faceL.color.set(0xffb070); faceL.position.set(XB + 0.4, 1.4, -0.6); hemi.intensity = 0.6;
      kidBed.at(XB - 0.05, 0.15, -1.55).set({ expr: 'sleep', arms: 'down', legs: 'none' });
      momHome.at(XB + 0.75, 0, -0.95).set({ expr: 'smile', arms: 'tuck', talk: talk(n, tt > 19.1 && tt < 20.4) ? talk(n) * 0.6 : 0 }); momHome.flip = true; momHome.tilt = 0.18;
      bunny.visible = true; bunny.position.set(0.16, 0.66, -1.4); bunny.scale.setScalar(0.8); bunny.rotation.y = -0.3;
      cam(B.clone().add(V(-0.9, 1.55, 0.7)), B.clone().add(V(-0.55, 1.45, 0.35)), B.clone().add(V(0.15, 1.0, -1.35)), B.clone().add(V(-0.1, 0.9, -1.2)), t, 58); break; }
    case 'M_pie': { // the cherry pie, steaming in a sunbeam
      const K = V(XK, 0, 0); kitSunL.intensity = 26; kitSunL.position.copy(K.clone().add(V(0, 1.7, -2.3))); kitSunL.target.position.copy(K.clone().add(V(0, 0.8, -0.4)));
      steam.forEach((s, i) => { s.visible = true; const ph = (tt * 0.35 + i / 10) % 1; s.position.set(Math.sin(i * 2.1 + tt) * 0.06 * ph, 0.12 + ph * 0.55, Math.cos(i) * 0.05); s.scale.setScalar(0.08 + ph * 0.2); s.material.opacity = 0.55 * Math.sin(ph * Math.PI); });
      momHome.at(XK + 0.55, 0, -1.25).set({ expr: 'happy', arms: 'hips' }); momHome.flip = true;
      const p = V(XK, 0.86, -0.55); cam(p.clone().add(V(0.55, 0.32, 0.75)), p.clone().add(V(0.3, 0.22, 0.48)), p, p.clone().add(V(0, 0.02, 0)), t, 50); setFocus(0.6, 1.4); break; }
    // ---------------- the key, the phone ----------------
    case 'A_key': { // one full turn of the key
      denys.at(0.05, 0, 0.6).set({ arms: 'lock', expr: pick(n, ['determined', 'worried'], 20) }); denys.flip = false; drawGap(true, flick);
      keyG.rotation.z = -smooth((n - 705) / 40) * Math.PI * 2; thumb.rotation.z = -smooth((n - 705) / 40) * Math.PI / 2;
      faceL.intensity = 1.2; faceL.color.set(0xffc080); faceL.position.set(0.6, 1.2, 0.5);
      const k = keyG.getWorldPosition(V(0, 0, 0)); cam(k.clone().add(V(0.32, 0.12, 0.42)), k.clone().add(V(0.2, 0.08, 0.3)), k, k.clone().add(V(-0.02, 0.0, 0)), t, 48); setFocus(0.38, 1.3); break; }
    case 'A_jump': { // the phone buzzes in the pocket — he jumps
      const age = n - 793; const buzz = age >= 0 ? (Math.floor(age / 4) % 3 !== 2) : false;
      denys.at(0.05, 0, 0.75).set({ arms: age < 6 ? 'lock' : 'up', expr: age < 0 ? 'listen' : age < 18 ? 'terror' : 'shock', pocketGlow: buzz ? '#9fe8ff' : undefined, legs: age > 2 && age < 16 ? 'jump' : 'stand' });
      denys.flip = false; if (age > 2 && age < 16) denys.mesh.position.y = Math.sin((age - 2) / 14 * Math.PI) * 0.22; if (buzz) denys.mesh.position.x = jit(n * 3, 0.006);
      drawGap(true, flick); cam(V(1.0, 1.75, 2.6), V(0.85, 1.7, 2.3), V(0.05, 1.2, 0.6), V(0.05, 1.25, 0.6), t, 60); break; }
    case 'A_screen': break; // 2D insert, drawn in renderFrame
    case 'E_momBed': { // the real mother, in bed across the city, half asleep
      const B = V(XB, 0, 0); bedLampL.position.copy(B.clone().add(V(1.15, 1.05, -1.9))); bedLampL.target.position.copy(B.clone().add(V(-0.3, 0.8, -1.4)));
      momBed.at(XB + 0.05, -0.2, -1.6).set({ expr: 'sleepy', arms: 'phoneEar', legs: 'none', talk: (tt > 30.6 && tt < 33.9) ? talk(n) : 0, screen: '#bfeaff' });
      faceL.intensity = 0.6; faceL.position.set(XB + 0.4, 1.9, -1.2);
      cam(B.clone().add(V(-0.55, 1.6, 0.05)), B.clone().add(V(-0.38, 1.55, -0.25)), B.clone().add(V(0.1, 1.35, -1.6)), B.clone().add(V(0.05, 1.35, -1.6)), t, 52); break; }
    case 'A_realize': { // phone at the ear, eyes slide to the door
      denys.at(0.15, 0, 1.0).set({ arms: 'phoneEar', expr: t < 0.4 ? 'listen' : 'terror', screen: '#9fe8ff' }); denys.flip = true; drawGap(true, flick);
      faceL.intensity = 2.2; faceL.position.set(0.55, 1.75, 1.35);
      cam(V(-0.6, 1.75, 2.45), V(-0.45, 1.72, 2.15), V(0.15, 1.45, 0.9), V(0.12, 1.42, 0.9), t, 52); break; }
    // ---------------- three knocks ----------------
    case 'A_knocks': {
      const hits = KNOCKS_OUT.map(k => n - k), last = Math.max(...hits.filter(h => h >= 0), -99), hit = last >= 0 && last < 5 ? 1 - last / 5 : 0;
      door.position.z = -hit * 0.012; layChain(false, hit * 3); updateDust(-0.45, 0.45, 2.15, 0.06, hits.filter(h => h >= 0).length ? (n - 1080) / 30 : -1);
      const fallen = n > 1106; denys.at(0.1, 0, fallen ? 1.55 : 0.9).set({ expr: fallen ? 'terror' : 'shock', arms: fallen ? 'up' : 'cover', legs: fallen ? 'jump' : 'stand' }); denys.flip = false;
      if (fallen) { const k = smooth((n - 1106) / 8); denys.lie = 0.0; denys.tilt = -0.25 * k; denys.mesh.position.y = -0.35 * k; }
      if (hit) { lampL.intensity *= 1 - hit * 0.5; }
      drawGap(true, flick); cam(V(0.75, 1.72, 2.9), V(0.6, 1.68, 2.6), V(0, 1.25, 0.2), V(0, 1.3, 0.2), t, 64); break; }
    case 'M_momKnock': { // memory: that's how Mom always knocks — with a pie, on a sunny day
      sun.intensity = 0; morningL.intensity = 20; morningL.color.set(0xffe0b0); hemi.color.set(0xffe8c8); hemi.intensity = 1.0; winMat.map = winMorning; landL.intensity = 0; lbulbMat.emissiveIntensity = 0; gapStrip.visible = false; gapGlow.visible = false;
      const kk = (n - 1122) % 12; momC.at(0.05, 0, -0.55).set({ arms: kk < 5 && n < 1158 ? 'knock' : 'wave', expr: 'happy' }); momC.flip = true;
      cam(V(-1.2, 1.75, -2.3), V(-0.95, 1.72, -2.0), V(0, 1.45, -0.3), V(0, 1.5, -0.35), t, 60); break; }
    case 'M_gran': { // grandmother by candlelight: «don't answer»
      const K = V(XK, 0, 0); candle.visible = true; flame.visible = true; candleL.intensity = 4 + Math.sin(n * 0.9) * 0.6; kWinMat.map = winNight; pie.visible = false;
      gran.at(XK - 0.35, 0, -1.25).set({ arms: pick(n, ['finger', 'finger', 'down'], 26), expr: pick(n, ['determined', 'worried', 'determined'], 30) });
      kid.at(XK + 0.55, 0, -0.1).set({ expr: 'worried' }); kid.flip = true;
      cam(K.clone().add(V(0.9, 1.45, 1.6)), K.clone().add(V(0.6, 1.4, 1.2)), K.clone().add(V(-0.2, 1.2, -1.0)), K.clone().add(V(-0.3, 1.25, -1.1)), t, 58); break; }
    case 'A_sampler': { // the sampler on the hallway wall says the same
      const s = sampler.position.clone(); cam(s.clone().add(V(0.75, 0.06, -0.35)), s.clone().add(V(0.55, 0.02, 0.05)), s.clone().add(V(0, 0, -0.08)), s.clone().add(V(0, 0, 0.06)), t, 50); setFocus(0.6, 1.2); break; }
    // ---------------- the night passes ----------------
    case 'A_wait': { // sitting against the door, hands on his mouth, nodding off; the clock races
      const mins = Math.floor(lerp(3 * 60 + 18, 6 * 60 + 59, smooth(t))); setClock(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
      denys.at(0.05, -0.82, 0.45).set({ arms: 'cover', expr: pick(n, ['terror', 'worried', 'sleep', 'terror'], 15), legs: 'none' }); denys.flip = true; denys.tilt = Math.sin(n * 0.2) * 0.05 * (pick(n, [0, 0, 1, 0], 15));
      hemi.intensity = lerp(0.35, 0.6, t); hemi.color.lerpColors(new THREE.Color(0x34447a), new THREE.Color(0x9aa8c0), t); lampL.intensity = lerp(9, 6, t);
      cam(V(0.95, 1.85, 1.9), V(0.8, 1.8, 1.65), V(0.3, 0.75, 0.6), V(0.35, 0.8, 0.8), t, 64); break; }
    case 'A_clock7': { setClock('07:00'); const c = clockFace.position.clone(); cam(c.clone().add(V(-0.35, 0.08, 0.15)), c.clone().add(V(-0.28, 0.06, 0.1)), c, c, t, 50); setFocus(0.33, 1.4); break; }
    case 'B_peepEmpty': { // empty landing in grey morning; wet footprints to the door
      peep = 1; showPrints(6); cam(V(0, 1.6, -0.06), V(0, 1.6, -0.08), V(0.4, 0.6, -1.5), V(0.5, 0.55, -1.5), t, 100, 0); setFocus(0.6, 0.2); break; }
    case 'A_open': { // the chain off, the door opens, morning light pours in
      const k = smooth((n - 1430) / 30); doorPivot.rotation.y = -k * 1.25; layChain(true); showPrints(6); doorGlow.intensity = 7 * k; gapStrip.visible = false; gapGlow.visible = false;
      denys.at(0.2, 0, 0.75).set({ arms: k < 0.5 ? 'lock' : 'down', expr: pick(n, ['worried', 'listen'], 14) }); denys.flip = false;
      cam(V(-0.75, 1.75, 2.4), V(-0.6, 1.7, 2.1), V(0.1, 1.3, 0), V(0.1, 1.3, -0.4), t, 62); break; }
    case 'B_nobody': { // he leans out: nobody; relief
      doorPivot.rotation.y = -1.25; layChain(true); showPrints(6); gapStrip.visible = false; gapGlow.visible = false;
      denys.at(0.05, 0, -0.12).set({ expr: t < 0.5 ? 'listen' : 'relief', arms: 'down' });
      cam(V(-1.3, 1.82, -2.4), V(-1.05, 1.78, -2.1), V(0, 1.4, -0.1), V(0, 1.4, -0.1), t, 60); break; }
    case 'A_prints': { // footprints appear one by one — past him, into the flat
      doorPivot.rotation.y = -1.25; layChain(true); gapStrip.visible = false; gapGlow.visible = false;
      showPrints(6 + Math.floor(clamp01((t - 0.12) / 0.78) * 11));
      denys.at(-0.5, 0, 0.9).set({ expr: t < 0.35 ? 'relief' : t < 0.6 ? 'listen' : 'terror', arms: t < 0.6 ? 'down' : 'cover' }); denys.flip = true;
      const a = V(0.15, 2.0, -0.25), b = V(0.1, 1.95, 0.45); cam(a, b, V(0.0, 0.1, 2.2), V(0, 0.1, 3.6), t, 64); break; }
    // ---------------- from inside ----------------
    case 'A_turn': { // he spins round: the prints lead into the dark bedroom
      doorPivot.rotation.y = -1.25; layChain(true); showPrints(17); gapStrip.visible = false; gapGlow.visible = false;
      const spin = clamp01((n - 1572) / 6); denys.at(0.3, 0, 0.55).set({ expr: spin < 1 ? 'shock' : pick(n, ['terror', 'shock', 'terror'], 20), arms: spin < 1 ? 'up' : 'cover', legs: spin > 0 && spin < 1 ? 'jump' : 'stand' }); denys.flip = spin >= 0.5;
      if (spin > 0 && spin < 1) denys.mesh.position.y = Math.sin(spin * Math.PI) * 0.12;
      cam(V(0.08, 1.78, -1.3), V(0.04, 1.74, -0.8), V(-0.05, 1.3, 6.0), V(-0.05, 1.25, 6.3), t, 58); break; }
    case 'A_burst': { // three knocks from the bedroom; the ceiling bulb bursts
      showPrints(17); doorPivot.rotation.y = -1.25; gapStrip.visible = false; gapGlow.visible = false;
      const hits = KNOCKS_IN.map(k => n - k), last = Math.max(...hits.filter(h => h >= 0), -99), hit = last >= 0 && last < 5 ? 1 - last / 5 : 0;
      bedDoorPivot.rotation.y = -0.55 + hit * 0.08; updateDust(-0.45, 0.45, 2.2, HL + 0.02, hits[0] >= 0 ? hits[0] / 30 : -1);
      const age = (n - BURST) / FPS; if (age >= 0) { ceilL.intensity = 0; bulbMat.emissiveIntensity = age < 0.1 ? 12 : 0; lampL.intensity = 0; lampShadeMat.emissiveIntensity = 0; updateSparks(V(0, 2.42, 4.4), age); }
      else if (hit) ceilL.intensity = 7 * (1 - hit * 0.7);
      cam(V(0.2, 1.75, 2.0), V(0.15, 1.7, 2.6), V(0, 1.4, HL), V(0, 1.35, HL), t, 60); break; }
    case 'A_dark': { // into the dark doorway; something pale is standing there
      showPrints(17); doorPivot.rotation.y = -1.25; ceilL.intensity = 0; bulbMat.emissiveIntensity = 0; lampL.intensity = 0; lampShadeMat.emissiveIntensity = 0; morningL.intensity = 8; hemi.intensity = 0.3;
      updateSparks(V(0, 2.42, 4.4), (n - BURST) / FPS);
      bedDoorPivot.rotation.y = -0.55 - smooth(t) * 0.5;
      fake.at(0.1, 0, HL + 0.9).set({ expr: 'blank', wetHair: false, arms: 'down' }); faceL.intensity = smooth((t - 0.25) / 0.6) * 1.6; faceL.position.set(0.4, 1.9, HL + 0.2); faceL.color.set(0x9fb8ff);
      cam(V(0.1, 1.68, 3.0), V(0.05, 1.62, 4.9), V(0, 1.5, HL + 1), V(0.05, 1.55, HL + 1), t, 60, 0.02); break; }
  }
  if (camYaw) camera.rotateY(camYaw);
  skyDome.position.copy(camera.position);
  // per-frame world
  updateRain(tt, rainOn);
  cards.forEach(c => { if (c.group.visible) { c.group.scale.setScalar(c.scale0 || 1); billboard(c, camera.position); } });
}


// ---------- the phone screen insert (A_screen): 2D over a heavily blurred hallway ----------
function drawPhone(ctx, n, s) {
  const age = n - VIBRATE, buzz = Math.floor(age / 4) % 3 !== 2, answered = n >= 862;
  const cx = W / 2 + (buzz && !answered ? Math.sin(n * 3.1) * W * 0.008 : 0), cy = H * 0.47, pw = W * 0.56 * s, ph = pw * 2.05;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.05 + (buzz && !answered ? Math.sin(n * 2.3) * 0.012 : 0));
  // hand
  ctx.fillStyle = '#f4f1ea'; ctx.strokeStyle = '#2a1d17'; ctx.lineWidth = W * 0.01;
  ctx.beginPath(); ctx.ellipse(-pw * 0.55, ph * 0.18, pw * 0.16, pw * 0.3, 0.3, 0, 7); ctx.fill(); ctx.stroke();
  // body + glow
  ctx.shadowColor = 'rgba(140,220,255,0.65)'; ctx.shadowBlur = W * 0.08;
  ctx.fillStyle = '#16181c'; roundRect2(ctx, -pw / 2, -ph / 2, pw, ph, pw * 0.12); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
  const sw = pw * 0.9, sh = ph * 0.93; const gr = ctx.createLinearGradient(0, -sh / 2, 0, sh / 2); gr.addColorStop(0, '#2b4a7a'); gr.addColorStop(1, '#0f1a30');
  ctx.fillStyle = gr; roundRect2(ctx, -sw / 2, -sh / 2, sw, sh, pw * 0.09); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = `700 ${pw * 0.07}px Inter`; ctx.fillText(answered ? '03:19' : '03:18', 0, -sh * 0.41);
  ctx.font = `600 ${pw * 0.065}px Inter`; ctx.fillStyle = '#b8c8e0'; ctx.fillText(answered ? 'дзвінок' : 'вхідний дзвінок', 0, -sh * 0.27);
  // avatar: Mom's cartoon face
  const ar = pw * 0.2, ay = -sh * 0.1; ctx.fillStyle = '#d8a03a'; ctx.beginPath(); ctx.arc(0, ay, ar * 1.12, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b5a4e'; ctx.beginPath(); ctx.arc(0, ay - ar * 1.0, ar * 0.38, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.ellipse(0, ay, ar * 0.95, ar * 0.86, 0, 0, 7); ctx.fill(); ctx.lineWidth = pw * 0.02; ctx.stroke();
  ctx.fillStyle = '#6b5a4e'; ctx.beginPath(); ctx.ellipse(0, ay - ar * 0.55, ar * 0.9, ar * 0.38, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#2a1d17'; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * ar * 0.33, ay - ar * 0.05, ar * 0.08, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.lineWidth = pw * 0.018; ctx.arc(0, ay + ar * 0.2, ar * 0.3, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${pw * 0.15}px Inter`; ctx.fillText('Мама ❤', 0, sh * 0.16);
  if (answered) { const sec = Math.floor((n - 862) / 30) + 1; ctx.font = `700 ${pw * 0.08}px Inter`; ctx.fillStyle = '#9fe8b0'; ctx.fillText(`00:0${sec}`, 0, sh * 0.26); }
  // buttons
  for (const [bx, col, on] of [[-0.24, '#e0443a', !answered], [0.24, '#3ac25a', !answered], [0, '#e0443a', answered]]) { if (!on) continue; const r = pw * 0.085, pulse = !answered && bx > 0 ? 1 + Math.sin(n * 0.5) * 0.08 : 1;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx * pw, sh * 0.37, r * pulse, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${pw * 0.08}px Inter`; ctx.fillText('✆', bx * pw, sh * 0.37 + pw * 0.028); }
  ctx.restore();
  // vibration marks
  if (buzz && !answered) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = W * 0.008; ctx.lineCap = 'round'; for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + sx * (pw / 2 + W * (0.04 + i * 0.03)); ctx.beginPath(); ctx.moveTo(x, cy - H * 0.04 + i * 6); ctx.lineTo(x + sx * W * 0.01, cy + H * 0.04 - i * 6); ctx.stroke(); } }
}
function roundRect2(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// ---------- render & transitions ----------
function shotAt(n) { return SHOTS.find(s => n >= s.f0 && n <= s.f1); }
function prevShot(s) { return SHOTS[SHOTS.indexOf(s) - 1]; }
function renderShot(s, n, sub = 0) {
  if (s.id === 'A_screen') { setupShot('A_jump', 826, 1); denys.group.visible = false; camera.lookAt(V(0, 0.9, 0.3)); setFocus(0.15, 6); }
  else setupShot(s.id, n + sub, (n + sub - s.f0) / (s.f1 - s.f0));
  peepPass.uniforms.on.value = peep; composer.render();
}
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
  } else if (s.dissolveIn && d < s.dissolveIn && pv) { // dissolve with both shots moving
    renderShot(pv, n); grab(tctx); renderShot(s, n); octx.globalAlpha = 1; octx.drawImage(tmp, 0, 0); octx.globalAlpha = (d + 1) / (s.dissolveIn + 1); grab(octx); octx.globalAlpha = 1;
  } else if (s.iris && d < 9 && pv) { // push into the peephole: the new view opens as a circle
    const k = smooth((d + 1) / 9); renderShot(pv, n); octx.save(); octx.translate(W / 2, H * 0.42); octx.scale(1 + k * 1.6, 1 + k * 1.6); octx.translate(-W / 2, -H * 0.42); octx.drawImage(renderer.domElement, 0, 0); octx.restore();
    renderShot(s, n); octx.save(); octx.beginPath(); octx.arc(W / 2, H / 2, k * H * 0.62, 0, 7); octx.clip(); grab(octx); octx.restore();
  } else if (s.push && d < 10 && pv) { // push through the glowing phone screen
    const k = smooth((d + 1) / 10); renderShot(s, n); grab(octx);
    renderShot(pv, pv.f1); octx.save(); octx.globalAlpha = 1 - k; octx.translate(W / 2, H * 0.47); octx.scale(1 + k * 3, 1 + k * 3); octx.translate(-W / 2, -H * 0.47); octx.drawImage(renderer.domElement, 0, 0); drawPhone(octx, pv.f1, 1); octx.restore();
    octx.fillStyle = `rgba(190,235,255,${0.5 * Math.sin(k * Math.PI)})`; octx.fillRect(0, 0, W, H);
  } else {
    renderShot(s, n); grab(octx);
    if (s.flash && d < 6) { octx.fillStyle = `rgba(255,236,200,${1 - d / 6})`; octx.fillRect(0, 0, W, H); }
  }
  if (s.id === 'A_screen') drawPhone(octx, n, 1 + (n - s.f0) / (s.f1 - s.f0) * 0.06);
  if (s.id === 'A_burst' && n >= BURST && n < BURST + 2) { octx.fillStyle = 'rgba(255,250,230,0.85)'; octx.fillRect(0, 0, W, H); }
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
