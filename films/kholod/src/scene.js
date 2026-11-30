// «Холодильник, який бреше» — the scene. Follows style/STYLE.md rev. 4; camera is always at the character's eye level or slightly above (§5.1).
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
import { drawCharacter, drawLamp, drawCat, DIMA } from './characters.js';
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


const XD = 200, XB = XD + 9; // studio: the reels area at XD, the «same family» pedestals at XB
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, w, h }; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// --- textures ---
const kWallTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#e8d49a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 71, ['#d8c488', '#f2e2b0', '#cdb87a'], 2200, 1, 5); });
const tilesTex = canvasTex(256, 256, (g, w, h) => { const s = 32; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#4fa3a0' : '#e8f0ec'; g.fillRect(x, y, s, s); } g.strokeStyle = 'rgba(40,60,60,0.45)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
const kFloorTex = canvasTex(512, 512, (g, w, h) => { const s = 64; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#3a4a5a' : '#d8d0bc'; g.fillRect(x, y, s, s); } fbm(g, w, h, 72, ['#2a3440', '#efe6d0', '#8a8070'], 3000, 1, 4); });
const cabTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d4664a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 73, ['#c4583e', '#e07a5a'], 900, 1, 4); g.strokeStyle = 'rgba(70,25,15,0.4)'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); });
const woodTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b88a5a'; g.fillRect(0, 0, w, h); const r = rng(74); for (let y = 0; y < h; y += 5) { g.strokeStyle = `rgba(110,70,40,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + r() * 6 - 3, w * 0.6, y + r() * 6 - 3, w, y); g.stroke(); } });
const sheetTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5a7ad8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; const r = rng(75); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, rad = k % 2 ? 4 : 10; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.fill(); } });
const citySky = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e1838'); gr.addColorStop(1, '#2c3c70'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(w * 0.72, h * 0.2, 34, 0, 7); g.fill(); const r = rng(76); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.5, 2, 2); }
  for (let x = 0; x < w; x += 70 + r() * 40) { const bw = 60 + r() * 50, bh = h * (0.25 + r() * 0.35); g.fillStyle = '#1a2240'; g.fillRect(x, h - bh, bw, bh); for (let yy = h - bh + 12; yy < h - 10; yy += 22) for (let xx = x + 8; xx < x + bw - 12; xx += 18) if (r() < 0.25) { g.fillStyle = r() < 0.5 ? '#ffd27a' : '#ffb85a'; g.fillRect(xx, yy, 9, 12); } } });

// --- room shell ---
const room = new THREE.Group(); scene.add(room);
const RW = 2.4, RB = -2.2, RF = 2.8, RH = 2.7;
mesh(new THREE.PlaneGeometry(2 * RW, RF - RB).rotateX(-Math.PI / 2), texMat(tile(kFloorTex, 3, 3), { bumpScale: 0.6, rough: 0.5 }), room, V(0, 0, (RF + RB) / 2), { cast: false });
const kWall = texMat(tile(kWallTex, 4, 2), { bumpScale: 0.5 });
mesh(new THREE.PlaneGeometry(2 * RW, RH), kWall, room, V(0, RH / 2, RB), { cast: false });
const wl = mesh(new THREE.PlaneGeometry(RF - RB, RH), kWall, room, V(-RW, RH / 2, (RF + RB) / 2), { cast: false }); wl.rotation.y = Math.PI / 2;
const wr = mesh(new THREE.PlaneGeometry(RF - RB, RH), kWall, room, V(RW, RH / 2, (RF + RB) / 2), { cast: false }); wr.rotation.y = -Math.PI / 2;
const wf = mesh(new THREE.PlaneGeometry(2 * RW, RH), kWall, room, V(0, RH / 2, RF), { cast: false }); wf.rotation.y = Math.PI;
mesh(new THREE.PlaneGeometry(2 * RW, RF - RB).rotateX(Math.PI / 2), std(0xeee6d4), room, V(0, RH, (RF + RB) / 2), { cast: false });
mesh(new THREE.PlaneGeometry(2.95, 0.6), texMat(tile(tilesTex, 6, 1.2), { bumpScale: 0.4, rough: 0.3 }), room, V(-0.92, 1.2, RB + 0.005), { cast: false }); // backsplash
// counter + cabinets along the back wall
const cab = texMat(cabTex, { bumpScale: 0.6, rough: 0.6 });
mesh(box(2.95, 0.86, 0.6), cab, room, V(-0.92, 0.43, RB + 0.3)); mesh(box(3.0, 0.05, 0.64), std(0xe8e2d4, { roughness: 0.35 }), room, V(-0.92, 0.885, RB + 0.32));
for (let i = 0; i < 4; i++) mesh(box(0.66, 0.6, 0.34), cab, room, V(-2.05 + i * 0.75, 1.95, RB + 0.17));
const sink = mesh(box(0.5, 0.04, 0.38), std(0xb8c0c8, { metalness: 0.7, roughness: 0.25 }), room, V(-1.6, 0.9, RB + 0.32), { cast: false });
const kettle = mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.2, 18), std(0x3a8ac8, { roughness: 0.3 }), room, V(-1.0, 1.01, RB + 0.3));
// microwave with a clock
const clockD = dyn(256, 96); function drawClock(txt) { const { g, w, h } = clockD; g.fillStyle = '#06140c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5aff9a'; g.font = '900 68px Inter'; g.textAlign = 'center'; g.fillText(txt, w / 2, 74); clockD.t.needsUpdate = true; }
const micro = new THREE.Group(); room.add(micro); micro.position.set(-0.15, 0.91, RB + 0.3);
mesh(box(0.52, 0.3, 0.38), std(0xe8e4dc, { roughness: 0.4 }), micro, V(0, 0.15, 0)); mesh(box(0.32, 0.22, 0.01), std(0x1a2024, { roughness: 0.1, metalness: 0.3 }), micro, V(-0.07, 0.15, 0.191));
const clockMat = new THREE.MeshStandardMaterial({ map: clockD.t, emissive: 0xffffff, emissiveMap: clockD.t, emissiveIntensity: 1.2 });
mesh(new THREE.PlaneGeometry(0.13, 0.05), clockMat, micro, V(0.17, 0.22, 0.192), { cast: false });
// window on the left wall, city at night
const WZc = -0.4;
const skyPlaneMat = new THREE.MeshBasicMaterial({ map: citySky, toneMapped: false, color: 0xb8c0d8 });
const skyPlane = mesh(new THREE.PlaneGeometry(7, 3.5), skyPlaneMat, scene, V(-RW - 2.6, 1.5, WZc), { cast: false, receive: false }); skyPlane.rotation.y = Math.PI / 2;
{ const frame = std(0xf4f0e8, { roughness: 0.5 }); // cut a hole look: frame + glass, the wall stays behind (plane in front of the wall texture)
  wl.visible = false; // rebuild the left wall around the window opening
  const wy0 = 0.95, wy1 = 2.1, wz0 = WZc - 0.6, wz1 = WZc + 0.6;
  const seg = (z0, z1, y0, y1) => { const m = mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), kWall, room, V(-RW, (y0 + y1) / 2, (z0 + z1) / 2), { cast: true }); m.rotation.y = Math.PI / 2; };
  seg(RB, wz0, 0, RH); seg(wz1, RF, 0, RH); seg(wz0, wz1, 0, wy0); seg(wz0, wz1, wy1, RH);
  for (const [y, h] of [[wy0, 0.06], [wy1, 0.06], [(wy0 + wy1) / 2, 0.04]]) mesh(box(0.08, h, wz1 - wz0), frame, room, V(-RW, y, WZc));
  for (const z of [wz0, wz1, WZc]) mesh(box(0.08, wy1 - wy0, 0.05), frame, room, V(-RW, (wy0 + wy1) / 2, z));
  mesh(box(0.3, 0.04, wz1 - wz0 + 0.1), frame, room, V(-RW + 0.12, wy0 - 0.02, WZc)); }
// table + chairs + the cat
const table = new THREE.Group(); room.add(table); table.position.set(-1.0, 0, 0.5);
mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 40), texMat(woodTex, { bumpScale: 0.6, rough: 0.5 }), table, V(0, 0.74, 0)); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 12), std(0x3a3030), table, V(0, 0.36, 0)); mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 24), std(0x3a3030), table, V(0, 0.015, 0));
const mug = mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), std(0xf2c230, { roughness: 0.4 }), table, V(0.15, 0.81, 0.1));
const chair = (x, z, ry) => { const c = new THREE.Group(); room.add(c); c.position.set(x, 0, z); c.rotation.y = ry; const w = texMat(woodTex, { bumpScale: 0.6, rough: 0.6 });
  mesh(box(0.42, 0.04, 0.42), w, c, V(0, 0.45, 0)); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) mesh(box(0.035, 0.45, 0.035), w, c, V(a, 0.225, b)); mesh(box(0.42, 0.42, 0.035), w, c, V(0, 0.68, -0.2)); return c; };
chair(-1.6, 0.55, Math.PI / 2 - 0.2); chair(-0.5, 1.05, -0.6);
const catTex = (() => { const t = new THREE.CanvasTexture(drawCat()); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const catMat = new THREE.MeshStandardMaterial({ map: catTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
const cat = mesh(new THREE.PlaneGeometry(0.46, 0.46).translate(0, 0.21, 0), catMat, scene, V(-1.6, 0.47, 0.55)); cat.userData.card = true;
cat.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: catTex, alphaTest: 0.5 });
// bed (studio flat: three steps from the fridge)
const bed = new THREE.Group(); room.add(bed); bed.position.set(1.85, 0, 1.6);
mesh(box(0.98, 0.32, 1.95), texMat(woodTex, { bumpScale: 0.6, rough: 0.6 }), bed, V(0, 0.2, 0)); mesh(box(0.98, 0.75, 0.08), texMat(woodTex, { bumpScale: 0.6, rough: 0.6 }), bed, V(0, 0.45, -0.98));
mesh(box(0.92, 0.12, 1.86), std(0xf4f0ea, { roughness: 1 }), bed, V(0, 0.42, 0));
const pillow = mesh(noisy(new THREE.BoxGeometry(0.6, 0.12, 0.32, 6, 2, 4), 0.12, 3), std(0xf2f0f6, { roughness: 1 }), bed, V(0, 0.52, -0.72));
const duvet = mesh(noisy(new THREE.BoxGeometry(0.96, 0.12, 1.3, 8, 2, 10), 0.05, 4), texMat(sheetTex, { bumpScale: 0.5, rough: 1 }), bed, V(0, 0.55, 0.3));
const zMat = new THREE.MeshBasicMaterial({ map: (() => { const t = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '900 100px Inter'; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = '#2a1d17'; g.strokeText('Z', 64, 100); g.fillStyle = '#fff'; g.fillText('Z', 64, 100); return c; })()); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false });
const zs = [0, 1, 2].map(() => { const s = new THREE.Sprite(zMat.clone()); s.visible = false; scene.add(s); return s; });

// --- the fridge (also reused in the studio) ---
const FW = 0.74, FD = 0.66, FH = 1.66, FB = 0.52; // FB: freezer height
function makeFridge(parent, pos, { body = 0xf2ece0 } = {}) {
  const f = { group: new THREE.Group() }; parent.add(f.group); f.group.position.copy(pos);
  const shell = std(body, { roughness: 0.35 }), inner = new THREE.MeshStandardMaterial({ color: 0xaebccc, roughness: 0.6, emissive: 0xdff0ff, emissiveIntensity: 0 }); f.inner = inner;
  const g = f.group, zF = FD / 2; // local: centre of the footprint at the origin, front at +zF
  mesh(box(0.04, FH, FD), shell, g, V(-FW / 2 + 0.02, FH / 2, 0)); mesh(box(0.04, FH, FD), shell, g, V(FW / 2 - 0.02, FH / 2, 0));
  mesh(box(FW, 0.05, FD), shell, g, V(0, FH - 0.025, 0)); mesh(box(FW, FB, FD - 0.06), shell, g, V(0, FB / 2, -0.03)); mesh(box(FW, FH, 0.03), shell, g, V(0, FH / 2, -zF + 0.015));
  mesh(box(FW - 0.08, FH - FB - 0.05, 0.01), inner, g, V(0, (FH + FB) / 2 - 0.02, -zF + 0.035), { cast: false });
  for (const s of [-1, 1]) mesh(box(0.01, FH - FB - 0.05, FD - 0.06), inner, g, V(s * (FW / 2 - 0.045), (FH + FB) / 2 - 0.02, 0), { cast: false });
  mesh(box(FW - 0.08, 0.01, FD - 0.06), inner, g, V(0, FB + 0.005, 0), { cast: false }); mesh(box(FW - 0.08, 0.01, FD - 0.06), inner, g, V(0, FH - 0.055, 0), { cast: false });
  const glass = new THREE.MeshStandardMaterial({ color: 0xd8eef4, roughness: 0.15, transparent: true, opacity: 0.55 });
  f.shelves = [0.82, 1.1, 1.36].map(y => mesh(box(FW - 0.1, 0.012, FD - 0.1), glass, g, V(0, y, -0.02), { cast: false }));
  // freezer drawer
  f.drawer = new THREE.Group(); g.add(f.drawer); f.drawer.position.set(0, 0, zF);
  mesh(box(FW - 0.01, FB - 0.03, 0.05), shell, f.drawer, V(0, FB / 2, 0.0)); mesh(box(0.4, 0.03, 0.03), std(0xc8ccd2, { metalness: 0.8, roughness: 0.2 }), f.drawer, V(0, FB - 0.08, 0.04));
  const ice = new THREE.MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.6, emissive: 0x9ad0ff, emissiveIntensity: 0.15 });
  mesh(box(FW - 0.1, 0.02, 0.42), ice, f.drawer, V(0, 0.08, -0.24)); for (const s of [-1, 1]) mesh(box(0.02, 0.32, 0.42), ice, f.drawer, V(s * (FW / 2 - 0.06), 0.24, -0.24)); mesh(box(FW - 0.1, 0.32, 0.02), ice, f.drawer, V(0, 0.24, -0.45));
  // the door: hinge on the right
  f.pivot = new THREE.Group(); g.add(f.pivot); f.pivot.position.set(FW / 2, FB, zF);
  mesh(box(FW, FH - FB, 0.06), shell, f.pivot, V(-FW / 2, (FH - FB) / 2, 0.03));
  mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 10), std(0xc8ccd2, { metalness: 0.85, roughness: 0.2 }), f.pivot, V(-FW + 0.06, (FH - FB) / 2 + 0.05, 0.09));
  for (const y of [0.2, 0.62]) { mesh(box(0.012, 0.03, 0.05), std(0xc8ccd2, { metalness: 0.85, roughness: 0.2 }), f.pivot, V(-FW + 0.06, (FH - FB) / 2 + 0.05 + (y - 0.41) * 0.6, 0.07)); }
  // door bins with a lonely ketchup on the inside
  for (const y of [0.18, 0.55]) { mesh(box(FW - 0.12, 0.012, 0.09), inner, f.pivot, V(-FW / 2, y, -0.05)); mesh(box(FW - 0.12, 0.08, 0.012), inner, f.pivot, V(-FW / 2, y + 0.04, -0.095)); }
  f.ketchup = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.18, 12), std(0xd42a2a, { roughness: 0.3 }), f.pivot, V(-0.22, 0.28, -0.05));
  f.light = new THREE.PointLight(0xe0f2ff, 0, 2.4, 1.6); f.light.position.set(0.1, FH - 0.5, 0.12); g.add(f.light);
  f.spot = new THREE.SpotLight(0xe8f6ff, 0, 7, 0.78, 0.65, 1.2); f.spot.position.set(-0.02, FH - 0.25, -0.1); g.add(f.spot); f.spot.target.position.set(-0.7, 0.3, 2.6); g.add(f.spot.target);
  f.set = (k, glow = 1) => { f.pivot.rotation.y = k * 1.85; const on = Math.min(1, k * 3) * glow; f.inner.emissiveIntensity = 0.03 * on; f.light.intensity = 0.45 * on; f.spot.intensity = 30 * on; f.on = on; };
  f.set(0); return f;
}
const FX = 1.1, FZ0 = RB + FD / 2 + 0.02;
const fridge = makeFridge(room, V(FX, 0, FZ0));
fridge.spot.castShadow = true; fridge.spot.shadow.mapSize.set(1024, 1024); fridge.spot.shadow.bias = -0.002;
const FRONT = FZ0 + FD / 2; // world z of the fridge front
// the door's outer face: magnets that keep the score, and later the note
const doorD = dyn(512, 780);
const MAGC = ['#e83a5a', '#2f8fe0', '#f2c230', '#3ab86a', '#a05ad8', '#f07a2a'];
function magnet(g, ch, x, y, s, i, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${s}px Inter`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 6; g.shadowOffsetY = 4; g.lineWidth = s * 0.16; g.strokeStyle = '#2a1d17'; g.strokeText(ch, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = MAGC[i % MAGC.length]; g.fillText(ch, 0, 0);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.font = `900 ${s * 0.2}px Inter`; g.restore(); }
function drawDoor({ c11 = -1, c0 = -1, note = 0, pop = 0 } = {}) {
  const { g, w, h } = doorD; g.fillStyle = '#f2ece0'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.05)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // everyday magnets: a pizza slice, a heart, a photo
  g.save(); g.translate(400, 90); g.rotate(0.15); g.fillStyle = '#ffffff'; g.fillRect(-56, -44, 112, 96); g.fillStyle = '#8ad0f0'; g.fillRect(-46, -34, 92, 66); g.fillStyle = '#5aa04a'; g.fillRect(-46, 10, 92, 22); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(20, -16, 10, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#e83a5a'; g.beginPath(); g.moveTo(90, 120); g.bezierCurveTo(50, 80, 70, 50, 90, 72); g.bezierCurveTo(110, 50, 130, 80, 90, 120); g.fill();
  if (c11 >= 0) { const lbl = 'ВІДКРИВАНЬ'; for (let i = 0; i < lbl.length; i++) magnet(g, lbl[i], 62 + i * 39, 220, 48, i, (i % 3 - 1) * 0.08);
    const s = c11 === 11 && pop ? 1 + pop * 0.3 : 1; const txt = String(c11); for (let i = 0; i < txt.length; i++) magnet(g, txt[i], w / 2 - (txt.length - 1) * 60 + i * 120, 330, 150 * s, i + 2, (i ? 0.08 : -0.06)); }
  if (c0 >= -2 && c0 !== -1) { const l1 = 'НОВИХ', l2 = 'ПРОДУКТІВ'; for (let i = 0; i < l1.length; i++) magnet(g, l1[i], 130 + i * 52, 470, 52, i + 1, (i % 2 ? 0.06 : -0.05)); for (let i = 0; i < l2.length; i++) magnet(g, l2[i], 70 + i * 47, 535, 48, i + 3, (i % 3 - 1) * 0.07);
    if (c0 >= 0) magnet(g, String(c0), w / 2, 660, 170 * (pop ? 1 + pop * 0.3 : 1), 0, 0.05); }
  if (note > 0) { g.save(); g.translate(w / 2, 400); g.rotate(-0.06); const s = 0.6 + 0.4 * note; g.scale(s, s); g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.fillStyle = '#ffe45a'; g.fillRect(-170, -160, 340, 320); g.shadowColor = 'transparent';
    g.fillStyle = '#f2d23a'; g.fillRect(-170, -160, 340, 40); g.fillStyle = '#2a1d17'; g.font = '900 64px Inter'; g.textAlign = 'center'; g.fillText('ТУТ', 0, -40); g.fillText('НІЧОГО', 0, 40); g.fillText('НЕМА', 0, 120);
    g.strokeStyle = '#d42a2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(-120, 140); g.lineTo(120, 140); g.stroke(); g.restore(); }
  doorD.t.needsUpdate = true; }
mesh(new THREE.PlaneGeometry(FW - 0.02, FH - FB - 0.02), new THREE.MeshStandardMaterial({ map: doorD.t, roughness: 0.35 }), fridge.pivot, V(-FW / 2, (FH - FB) / 2, 0.061), { cast: false });
// contents: kefir, half a lemon, an ancient mustard
const kefirTex = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6fd0'; g.fillRect(0, h * 0.42, w, h * 0.3); g.fillStyle = '#fff'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillText('КЕФІР', w / 2, h * 0.6); g.fillStyle = '#2f6fd0'; g.font = '800 34px Inter'; g.fillText('1%', w / 2, h * 0.86); });
const kefir = new THREE.Group(); fridge.group.add(kefir); kefir.position.set(-0.16, FB + 0.01, 0.05);
mesh(box(0.11, 0.22, 0.11), new THREE.MeshStandardMaterial({ map: kefirTex, roughness: 0.6 }), kefir, V(0, 0.11, 0)); { const roof = mesh(new THREE.CylinderGeometry(0.001, 0.08, 0.06, 4, 1), std(0xf6f6f2), kefir, V(0, 0.25, 0)); roof.rotation.y = Math.PI / 4; }
const lemon = new THREE.Group(); fridge.group.add(lemon); lemon.position.set(0.12, 0.83, 0.06);
mesh(new THREE.SphereGeometry(0.06, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xf2c230, { roughness: 0.5 }), lemon, V(0, 0, 0)).rotation.x = -Math.PI / 2 + 0.3;
const lemonCut = canvasTex(128, 128, (g, w) => { g.fillStyle = '#f2d24a'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#fff4c0'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.fillStyle = '#e8c84a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 48, i * 0.698 + 0.06, (i + 1) * 0.698 - 0.06); g.fill(); } g.fillStyle = 'rgba(120,90,40,0.35)'; g.beginPath(); g.arc(50, 70, 24, 0, 7); g.fill(); });
{ const c = mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshStandardMaterial({ map: lemonCut, roughness: 0.7 }), lemon, V(0, 0.0, 0.0)); c.rotation.x = 0.3; }
const mustTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8a820'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1a1a'; g.fillRect(0, h * 0.28, w, h * 0.5); g.fillStyle = '#ffe680'; g.font = '900 40px Inter'; g.textAlign = 'center'; g.fillText('ГІРЧИЦЯ', w / 2, h * 0.5); g.font = '800 30px Inter'; g.fillText('до 2019', w / 2, h * 0.68); fbm(g, w, h, 77, ['#5a4a2a'], 300, 1, 5); });
const mustard = new THREE.Group(); fridge.group.add(mustard); mustard.position.set(-0.12, 1.112, 0.02);
mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 20), new THREE.MeshStandardMaterial({ map: mustTex, roughness: 0.4 }), mustard, V(0, 0.065, 0)); mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20), std(0xc83a2a, { roughness: 0.4 }), mustard, V(0, 0.145, 0));
// the bulb: a living light
const lampD = dyn(256, 384); let lampKey = '';
function drawLampTex(o) { const k = JSON.stringify(o); if (k === lampKey) return; lampKey = k; const { g, w, h } = lampD; g.clearRect(0, 0, w, h); g.drawImage(drawLamp(o), 0, 0); lampD.t.needsUpdate = true; }
const lampMat = new THREE.MeshStandardMaterial({ map: lampD.t, emissive: 0xffffff, emissiveMap: lampD.t, emissiveIntensity: 0.5, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
const LAMP_H = 0.21; const lamp = mesh(new THREE.PlaneGeometry(LAMP_H * 256 / 384, LAMP_H).translate(0, -LAMP_H / 2, 0), lampMat, fridge.group, V(-0.08, FH - 0.055, 0.12), { cast: false }); lamp.userData.card = true;
// freezer contents: frost mist + the dumplings
const bagTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8f2fa'; rr(g, 6, 6, w - 12, h - 12, 26); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a1d17'; g.stroke(); g.fillStyle = '#2f6fd0'; g.fillRect(16, 80, w - 32, 70); g.fillStyle = '#fff'; g.font = '900 38px Inter'; g.textAlign = 'center'; g.fillText('ПЕЛЬМЕНІ', w / 2, 128); g.fillStyle = '#d42a2a'; g.font = '900 40px Inter'; g.fillText('2025', w / 2, 205); g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(20 + (i * 53) % (w - 40), 20 + (i * 31) % (h - 40), 5, 0, 7); g.fill(); } });
const bag = mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: bagTex, roughness: 0.5, emissive: 0xffd880, emissiveIntensity: 0 }), fridge.drawer, V(0, 0.22, -0.22), { cast: false }); bag.rotation.x = -0.55;
const frostTex = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(225,240,255,0.8)'); gr.addColorStop(1, 'rgba(225,240,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
const frost = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: frostTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); frost.push(s); }
function updateFrost(origin, tt, k) { frost.forEach((s, i) => { s.visible = k > 0; if (!s.visible) return; const ph = (tt * 0.4 + i / frost.length) % 1; s.position.set(origin.x + Math.sin(i * 2.1) * 0.25 * (0.3 + ph), origin.y + ph * 0.35, origin.z + 0.05 + ph * 0.25); s.scale.setScalar(0.12 + ph * 0.35); s.material.opacity = 0.4 * k * Math.sin(ph * Math.PI); }); }

// --- STUDIO: the reels of «а раптом» ---
const studio = new THREE.Group(); scene.add(studio); studio.position.set(XD, 0, 0);
const gridTex = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22305a'); gr.addColorStop(1, '#344a7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,200,255,0.4)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
mesh(new THREE.PlaneGeometry(60, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 6), roughness: 0.4, metalness: 0.15, color: 0x9aa4c8 }), studio, V(6, 0, 0), { cast: false });
mesh(new THREE.PlaneGeometry(60, 12), new THREE.MeshStandardMaterial({ map: tile(gridTex, 12, 2.4), roughness: 0.8, emissive: 0x24306a, emissiveIntensity: 0.7 }), studio, V(6, 6, -4.2), { cast: false });
function neonSign(lines, col, w, h, pos, parent = studio) { const d = dyn(1024, 256 * lines.length);
  const draw = (on) => { const { g } = d; g.fillStyle = '#05060c'; g.fillRect(0, 0, d.w, d.h); g.textAlign = 'center'; g.font = '900 92px Inter'; g.shadowColor = on ? col : 'transparent'; g.shadowBlur = on ? 28 : 0; g.fillStyle = on ? '#fff0f6' : '#2e2a34'; lines.forEach((l, i) => g.fillText(l, d.w / 2, 160 + i * 230 - (lines.length - 1) * 20)); g.shadowBlur = 0; d.t.needsUpdate = true; };
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: d.t, emissive: 0xffffff, emissiveMap: d.t, emissiveIntensity: 1.5, roughness: 0.6 }), parent, pos, { cast: false }); draw(true); return { m, draw }; }
const titleNeon = neonSign(['ЗМІННА', 'ВИНАГОРОДА'], '#5ad8ff', 3.6, 1.8, V(0, 3.6, -4.15));
const maybeNeon = neonSign(['А РАПТОМ?'], '#ff5a9a', 3.4, 0.85, V(0, 2.2, -1.95)); maybeNeon.m.visible = false;
const reels = [-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => { const f = makeFridge(studio, V(x, 0, -1.4), { body: i === 2 ? 0xf2ece0 : 0xe8e2d6 }); f.kefir = null;
  const icon = mesh(new THREE.PlaneGeometry(0.46, 0.46), new THREE.MeshStandardMaterial({ map: i === 2 ? bagTex : canvasTex(128, 128, (g) => { g.strokeStyle = '#9aa0a8'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 30); g.lineTo(98, 98); g.moveTo(98, 30); g.lineTo(30, 98); g.stroke(); }), transparent: true, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6 }), f.group, V(0, 1.08, 0.0), { cast: false });
  icon.material.emissiveMap = icon.material.map; f.icon = icon; return f; });
const resultD = dyn(1024, 160); function drawOdds(seq, upto) { const { g, w, h } = resultD; g.clearRect(0, 0, w, h); const n = seq.length, cw = w / n;
  for (let i = 0; i < n; i++) { const on = i < upto; g.fillStyle = on ? (seq[i] ? '#f2c230' : '#3a4060') : '#1a1e30'; rr(g, i * cw + 8, 16, cw - 16, h - 32, 18); g.fill(); g.lineWidth = 6; g.strokeStyle = seq[i] && on ? '#fff3b0' : '#5a6488'; g.stroke();
    if (on) { g.fillStyle = seq[i] ? '#2a1d17' : '#8a90b0'; g.font = '900 80px Inter'; g.textAlign = 'center'; g.fillText(seq[i] ? '★' : '✕', i * cw + cw / 2, h / 2 + 28); } } resultD.t.needsUpdate = true; }
const oddsBar = mesh(new THREE.PlaneGeometry(5.6, 0.88), new THREE.MeshStandardMaterial({ map: resultD.t, transparent: true, emissive: 0xffffff, emissiveMap: resultD.t, emissiveIntensity: 1.1, depthWrite: false }), studio, V(0, 2.35, -1.5), { cast: false });
const ODDS = [0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
// dopamine gauge
const gaugeD = dyn(256, 1024); function drawGauge(v) { const { g, w, h } = gaugeD; g.clearRect(0, 0, w, h); g.fillStyle = '#10142a'; rr(g, 40, 120, 176, 860, 80); g.fill(); g.lineWidth = 14; g.strokeStyle = '#d8e4ff'; g.stroke();
  const fh = 800 * v; const gr = g.createLinearGradient(0, 950, 0, 150); gr.addColorStop(0, '#ff3a7a'); gr.addColorStop(1, '#ffd85a'); g.fillStyle = gr; rr(g, 66, 950 - fh, 124, fh, 54); g.fill();
  g.fillStyle = '#ffffff'; g.font = '900 58px Inter'; g.textAlign = 'center'; g.fillText(`${Math.round(v * 100)}%`, w / 2, 90); gaugeD.t.needsUpdate = true; }
const gauge = new THREE.Group(); studio.add(gauge); gauge.position.set(0.95, 0, 0.1);
mesh(new THREE.PlaneGeometry(0.42, 1.68), new THREE.MeshStandardMaterial({ map: gaugeD.t, transparent: true, emissive: 0xffffff, emissiveMap: gaugeD.t, emissiveIntensity: 1.2, depthWrite: false }), gauge, V(0, 1.05, 0), { cast: false });
mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: label('ДОФАМІН', { bg: '#ff3a7a', fg: '#ffffff' }), roughness: 0.5 }), gauge, V(0, 0.08, 0.01), { cast: false });
const dopaL = new THREE.PointLight(0xff5a8a, 0, 3, 1.5); gauge.add(dopaL); dopaL.position.set(0, 1.2, 0.4);
const heroF = makeFridge(studio, V(0.0, 0, 0.0));
// «same family»: slot machine, a phone feed, the fridge — on three pedestals (at XB)
const fam = new THREE.Group(); scene.add(fam); fam.position.set(XB, 0, 0);
const pedMat = std(0x2a3050, { roughness: 0.4, metalness: 0.3 });
for (const x of [-1.6, 0, 1.6]) mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.3, 32), pedMat, fam, V(x, 0.15, 0));
const reelD = dyn(512, 256); const SYM = ['🍒', '7', '★', '🧊', 'BAR'];
function drawReels(t, stop) { const { g, w, h } = reelD; g.fillStyle = '#fbf4e0'; g.fillRect(0, 0, w, h); const icons = ['7', '★', '?', '✕', '♥'];
  for (let i = 0; i < 3; i++) { const sp = stop > i ? 0 : t * (14 + i * 3); for (let k = -1; k < 2; k++) { const y = h / 2 + (k + (sp % 1)) * 110; g.fillStyle = ['#d42a2a', '#f2b020', '#2f6fd0', '#3ab86a', '#a05ad8'][(Math.floor(sp) + k + i * 2 + 10) % 5]; g.font = '900 96px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stop > i ? '?' : icons[(Math.floor(sp) + k + i + 10) % 5], i * w / 3 + w / 6, y); } }
  g.strokeStyle = '#2a1d17'; g.lineWidth = 8; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * w / 3, 0); g.lineTo(i * w / 3, h); g.stroke(); } reelD.t.needsUpdate = true; }
const slot = new THREE.Group(); fam.add(slot); slot.position.set(-1.6, 0.3, 0);
mesh(box(0.8, 1.2, 0.55), std(0xd8343a, { roughness: 0.35 }), slot, V(0, 0.6, 0)); mesh(box(0.86, 0.22, 0.6), std(0xf2c230, { roughness: 0.3, metalness: 0.4 }), slot, V(0, 1.3, 0));
mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshStandardMaterial({ map: reelD.t, emissive: 0xffffff, emissiveMap: reelD.t, emissiveIntensity: 0.6 }), slot, V(0, 0.82, 0.276), { cast: false });
const lever = new THREE.Group(); slot.add(lever); lever.position.set(0.44, 0.7, 0); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), std(0xc8ccd2, { metalness: 0.9, roughness: 0.2 }), lever, V(0, 0.25, 0)); mesh(new THREE.SphereGeometry(0.06, 16, 12), std(0xd42a2a, { roughness: 0.3 }), lever, V(0, 0.5, 0));
const feedD = dyn(320, 600); function drawFeed(t) { const { g, w, h } = feedD; g.fillStyle = '#101418'; g.fillRect(0, 0, w, h); const off = (t * 900) % 200;
  for (let i = -1; i < 5; i++) { const y = i * 200 - off + 20; g.fillStyle = ['#ff6a8a', '#5ad8ff', '#f2c230', '#8ae06a', '#c08aff'][(i + Math.floor(t * 900 / 200) + 50) % 5]; rr(g, 16, y, w - 32, 150, 16); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(28, y + 160, 140, 12); g.fillStyle = '#ff3a5a'; g.font = '900 30px Inter'; g.fillText('♥', w - 60, y + 175); } feedD.t.needsUpdate = true; }
const bigPhone = new THREE.Group(); fam.add(bigPhone); bigPhone.position.set(0, 0.3, 0);
mesh(box(0.62, 1.12, 0.07), std(0x1a1c22, { roughness: 0.3, metalness: 0.3 }), bigPhone, V(0, 0.62, 0)); mesh(new THREE.PlaneGeometry(0.56, 1.04), new THREE.MeshStandardMaterial({ map: feedD.t, emissive: 0xffffff, emissiveMap: feedD.t, emissiveIntensity: 1.0 }), bigPhone, V(0, 0.62, 0.036), { cast: false });
const famF = makeFridge(fam, V(1.6, 0.3, 0)); famF.group.scale.setScalar(0.82);
const famSpots = [-1.6, 0, 1.6].map(x => { const s = new THREE.SpotLight(0xfff0d8, 0, 9, 0.38, 0.5, 1.2); s.position.set(XB + x, 4.2, 2.2); s.target.position.set(XB + x, 0.7, 0); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); scene.add(s, s.target); return s; });
const famLabels = ['АВТОМАТ', 'СТРІЧКА', 'ХОЛОДИЛЬНИК'].map((t, i) => { const m = mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: label(t, { bg: '#10142a', fg: '#ffe680' }), emissive: 0xffffff, emissiveMap: label(t, { bg: '#10142a', fg: '#ffe680' }), emissiveIntensity: 0.8 }), fam, V(-1.6 + i * 1.6, 2.15, 0), { cast: false }); return m; });

// ---------- cast ----------
const dima = new Card(DIMA, scene); dima.scale0 = 0.9;

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x5a6aa8, 0x2a2028, 0.9); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x9ab4ff, 0); moon.position.set(-8, 4.2, WZc - 0.6); moon.target.position.set(0.5, 0.3, 0.2); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); moon.shadow.bias = -0.0006; scene.add(moon, moon.target);
const street = new THREE.DirectionalLight(0xffa860, 0); street.position.set(-8, 1.4, WZc + 0.5); street.target.position.set(1, 1.2, 0.5); scene.add(street, street.target);
const faceL = new THREE.PointLight(0xffc890, 0, 3, 1.5); scene.add(faceL);
const stKey = new THREE.SpotLight(0xd8e4ff, 0, 16, 0.7, 0.6, 1.2); stKey.position.set(XD + 1.5, 5.5, 4.5); stKey.target.position.set(XD, 0.8, -0.6); stKey.castShadow = true; stKey.shadow.mapSize.set(2048, 2048); scene.add(stKey, stKey.target);
const allLights = [hemi, moon, street, faceL, stKey, dopaL, ...famSpots, fridge.light, fridge.spot, heroF.light, heroF.spot, famF.light, famF.spot, ...reels.flatMap(r => [r.light, r.spot])];

function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); scene.fog = null; renderer.toneMappingExposure = 1.1;
  grade.uniforms.warm.value = 0.6; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0; scene.environmentIntensity = 0.3;
  const kitchen = m === 'kitchen' || m === 'dark'; room.visible = kitchen; skyPlane.visible = kitchen; cat.visible = kitchen; studio.visible = m === 'studio' || m === 'family'; reels.forEach(r => (r.group.visible = m === 'studio')); titleNeon.m.visible = m === 'studio'; fam.visible = m === 'family';
  clockMat.emissiveIntensity = 1.2;
  if (kitchen) { hemi.color.set(0x5a6aa8); hemi.groundColor.set(0x30262c); hemi.intensity = m === 'dark' ? 0.32 : 0.42; moon.intensity = m === 'dark' ? 0.55 : 0.75; street.intensity = 0.3; grade.uniforms.cold.value = 0.35; grade.uniforms.warm.value = 0.5; renderer.toneMappingExposure = 1.0; scene.environmentIntensity = 0.06; }
  else { hemi.color.set(0x5a5a9a); hemi.groundColor.set(0x1a1626); hemi.intensity = 1.6; stKey.intensity = m === 'studio' ? 60 : 0; scene.environmentIntensity = 0.2; grade.uniforms.warm.value = 0.6; if (m === 'family') famSpots.forEach(s => (s.intensity = 40)); }
}
const MOOD = id => id.startsWith('D_') ? (['D_slot', 'D_feed', 'D_fridge'].includes(id) ? 'family' : 'studio') : id === 'K_dark' || id === 'F_whisper' || id === 'B_sleep' ? 'dark' : 'kitchen';

// ---------- camera (eye level or slightly above; STYLE §5.1) ----------
let rollAmp = 0.03;
function cam(from, to, tgtFrom, tgtTo, t, fov = 62, roll = rollAmp) {
  const k = move(t); const p = V(0, 0, 0).lerpVectors(from, to, k), q = V(0, 0, 0).lerpVectors(tgtFrom, tgtTo, k);
  camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix();
  camera.rotateZ(roll * Math.sin((t - 0.5) * 2.2)); setFocus(p.distanceTo(q));
}
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0013 * ap * Math.min(1.5, 2.6 / Math.max(0.6, dist)); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const pick = (n, arr, every = 12) => arr[Math.floor(n / every) % arr.length];
const S2 = (x, y, z) => V(XD + x, y, z), SB = (x, y, z) => V(XB + x, y, z);
const FC = (x, y, z) => V(FX + x, y, FZ0 + z); // fridge-local world coords
const DIMA_AT = V(FX - 0.62, 0, FRONT + 0.55); // standing at the fridge (left of the door swing)

// ---------- shots ----------
function setupShot(id, n, t) {
  applyMood(MOOD(id)); cards.forEach(c => c.reset());
  rollAmp = 0.03; faceL.intensity = 0; const tt = n / FPS; bloom.strength = /^(F_|Z_err|Z_freezer)/.test(id) ? 0.12 : id.startsWith('D_') ? 0.18 : 0.38;
  fridge.set(0); fridge.drawer.position.z = FD / 2; bag.material.emissiveIntensity = 0; updateFrost(V(0, 0, 0), 0, 0); zs.forEach(z => (z.visible = false));
  drawLampTex({ expr: 'deadpan' }); lampMat.emissiveIntensity = 0.5; lamp.visible = true;
  drawDoor({}); drawClock('02:00'); duvet.position.set(0, 0.55, 0.3); cat.position.set(-1.6, 0.47, 0.55); cat.rotation.set(0, 0, 0);
  heroF.set(0); famF.set(0); reels.forEach(r => { r.set(0); r.icon.material.emissiveIntensity = 0; }); maybeNeon.m.visible = false; titleNeon.draw(true); oddsBar.visible = false; drawGauge(0.08); gauge.visible = false; heroF.group.visible = false;
  const fridgeLight = k => { lampMat.emissiveIntensity = 0.12 + 0.18 * Math.min(1, k * 3); };
  scene.updateMatrixWorld(true);
  switch (id) {
    // ---------------- hook ----------------
    case 'K_open': { // 02:00, dark kitchen: he opens the fridge — light floods out
      const k = smooth((n - CUE.OPEN[0]) / (CUE.OPEN[1] - CUE.OPEN[0])); fridge.set(k); fridgeLight(k);
      dima.at(...DIMA_AT.toArray()).set({ arms: n < CUE.OPEN[0] - 6 ? 'down' : 'handle', expr: n < 30 ? 'sleepy' : n < 80 ? 'neutral' : 'listen' });
      drawLampTex({ expr: n < 95 ? 'deadpan' : 'deadpan', talk: 0 });
      cam(V(-0.55, 1.75, 2.1), V(-0.2, 1.62, 1.15), V(0.9, 0.95, -1.4), V(1.0, 1.15, -1.7), t, 60); break; }
    case 'F_lamp': { // «Знову ти? Тут нічого не змінилось…» — from inside the fridge: the bulb in front, his face beyond
      fridge.set(1); fridgeLight(1); const speaking = n >= 132 && n < 250;
      drawLampTex({ expr: n < 190 ? 'deadpan' : n < 232 ? 'deadpan' : 'facepalm', talk: speaking && n < 232 ? talk(n) : 0, arm: n >= 232 ? 'facepalm' : null });
      dima.at(...DIMA_AT.toArray()).set({ arms: 'handle', expr: n < 175 ? 'shock' : n < 215 ? 'worried' : 'sleepy' });
      faceL.intensity = 0.5; faceL.color.set(0xd8ecff); faceL.position.copy(FC(-0.2, 1.4, 0.9));
      cam(FC(0.0, 1.4, -0.28), FC(-0.02, 1.39, -0.24), FC(-0.3, 1.47, 1.6), FC(-0.34, 1.45, 1.6), t, 60); setFocus(1.3, 0.3); break; }
    case 'F_kefir': fridge.set(1); fridgeLight(1);
      cam(FC(-0.12, 1.02, 0.75), FC(-0.15, 0.94, 0.58), FC(-0.16, 0.64, 0.05), FC(-0.16, 0.64, 0.05), t, 46); setFocus(0.55, 0.6); break;
    case 'F_lemon': fridge.set(1); fridgeLight(1);
      cam(FC(0.18, 1.12, 0.62), FC(0.12, 1.06, 0.48), FC(0.12, 0.86, 0.06), FC(0.12, 0.85, 0.06), t, 44); setFocus(0.45, 0.6); break;
    case 'F_mustard': fridge.set(1); fridgeLight(1);
      cam(FC(-0.02, 1.38, 0.66), FC(-0.08, 1.33, 0.5), FC(-0.12, 1.17, 0.02), FC(-0.12, 1.18, 0.02), t, 44); setFocus(0.5, 0.6); break;
    // ---------------- three steps away… and back ----------------
    case 'K_steps': {
      const k = 1 - smooth((n - CUE.CLOSE[0]) / (CUE.CLOSE[1] - CUE.CLOSE[0])); fridge.set(k); fridgeLight(k);
      const st = CUE.STEPS.filter(f => n >= f).length, sp = st === 0 ? 0 : Math.min(st, (st - 1) + clamp01((n - CUE.STEPS[st - 1]) / 10));
      const p = V(0, 0, 0).lerpVectors(DIMA_AT, V(1.3, 0, 0.75), sp / 3);
      dima.at(p.x, Math.abs(Math.sin(sp * Math.PI)) * 0.03, p.z).set({ legs: st && (n - CUE.STEPS[st - 1]) < 10 ? 'walk' : 'stand', arms: 'down', expr: n < 430 ? 'sleepy' : 'neutral' });
      faceL.intensity = 0.2; faceL.position.set(0.8, 1.8, 1.4);
      cam(V(-0.6, 1.72, 2.25), V(-0.25, 1.7, 2.55), V(0.9, 1.0, -0.8), V(1.25, 1.0, 0.2), t, 62); break; }
    case 'K_back': { // a whip-turn: «Бо а раптом.»
      const sp = smooth((n - CUE.BACK) / 22); const p = V(0, 0, 0).lerpVectors(V(1.3, 0, 0.75), DIMA_AT, sp);
      dima.at(p.x, 0, p.z).set({ legs: sp > 0 && sp < 1 ? pick(n, ['walk', 'stand'], 4) : 'stand', arms: n < CUE.REOPEN[0] - 4 ? 'down' : 'handle', expr: n < CUE.BACK ? 'listen' : n < 505 ? 'determined' : 'happy' }); dima.tilt = sp > 0 && sp < 1 ? -0.12 : 0;
      const k = smooth((n - CUE.REOPEN[0]) / (CUE.REOPEN[1] - CUE.REOPEN[0])); fridge.set(k); fridgeLight(k);
      cam(V(0.15, 1.65, 2.0), V(-0.05, 1.6, 1.5), V(1.0, 1.1, 0.0), V(0.75, 1.15, -1.1), t, 60); break; }
    // ---------------- the score ----------------
    case 'F_tally1': case 'F_tally2': {
      const pop11 = n >= CUE.N11 && n < CUE.N11 + 6 ? 1 - (n - CUE.N11) / 6 : 0, pop0 = n >= CUE.N0 && n < CUE.N0 + 6 ? 1 - (n - CUE.N0) / 6 : 0;
      const c11 = n < 560 ? -1 : n < CUE.N11 ? Math.min(10, 1 + Math.floor((n - 560) / 3)) : 11;
      drawDoor({ c11, c0: id === 'F_tally2' ? (n >= CUE.N0 ? 0 : -2) : -1, pop: id === 'F_tally1' ? pop11 : pop0 });
      if (id === 'F_tally1') { // the bulb peeks out through the gap, keeping score
        fridge.set(0.06); lampMat.emissiveIntensity = 0.9;
        cam(FC(-0.1, 1.42, 1.75), FC(-0.08, 1.38, 1.5), FC(-0.03, 1.22, 0.34), FC(-0.02, 1.24, 0.34), t, 52); setFocus(0.7, 1.2);
      } else cam(FC(-0.1, 1.2, 1.85), FC(-0.06, 1.16, 1.6), FC(-0.04, 0.82, 0.34), FC(-0.02, 0.8, 0.34), t, 50);
      break; }
    // ---------------- friends ----------------
    case 'P_type': { // at the table, phone glow on the face, the cat judges
      dima.at(-0.62, 0, 0.95).set({ arms: 'phoneLook', expr: n < 712 ? 'worried' : 'neutral', screen: '#bfe8ff' });
      faceL.intensity = 0.55; faceL.color.set(0xbfe0ff); faceL.position.set(-0.55, 1.35, 1.35); fridge.set(0);
      cam(V(-0.15, 1.72, 2.6), V(-0.3, 1.66, 2.25), V(-0.85, 1.15, 0.6), V(-0.8, 1.2, 0.7), t, 56); break; }
    case 'P_chat': { // screen in screen (overlay); behind it the kitchen, softly out of focus
      dima.at(-0.62, 0, 0.95).set({ arms: 'phoneLook', expr: n < 790 ? 'neutral' : 'shock', screen: '#bfe8ff' });
      faceL.intensity = 0.55; faceL.color.set(0xbfe0ff); faceL.position.set(-0.55, 1.35, 1.35);
      cam(V(-0.55, 1.5, 1.85), V(-0.58, 1.48, 1.7), V(-0.62, 1.32, 0.95), V(-0.62, 1.32, 0.95), t, 50); setFocus(0.4, 2.5); break; }
    // ---------------- 02:30 — the dumplings ----------------
    case 'Z_clock': drawClock(n < 880 ? '02:29' : '02:30');
      cam(V(-0.05, 1.22, RB + 0.95), V(0.0, 1.18, RB + 0.8), V(0.02, 1.13, RB + 0.49), V(0.02, 1.13, RB + 0.49), t, 40); setFocus(0.35, 1.4); break;
    case 'Z_freezer': { // the drawer slides out in a cloud of frost: dumplings!
      const k = smooth((n - CUE.DRAWER[0]) / (CUE.DRAWER[1] - CUE.DRAWER[0])); fridge.drawer.position.z = FD / 2 + k * 0.42; fridge.set(0.0);
      bag.material.emissiveIntensity = n > 935 ? 0.35 + 0.25 * Math.sin(n * 0.5) : 0; updateFrost(FC(0, 0.3, FD / 2 + k * 0.3), tt, k);
      faceL.intensity = 0.7 * k; faceL.color.set(0xcfe8ff); faceL.position.copy(FC(0, 0.9, 1.0));
      cam(FC(-0.1, 1.25, 1.2), FC(-0.05, 1.08, 1.05), FC(0, 0.25, 0.6), FC(0, 0.24, 0.66), t, 48); break; }
    case 'Z_party': { // jackpot: he celebrates, the fridge flashes like a slot machine
      fridge.set(1); const fl = Math.floor(n / 3) % 3; fridge.spot.color.set([0xff6a9a, 0xffd85a, 0x6ad8ff][fl]); fridge.light.color.set([0xff6a9a, 0xffd85a, 0x6ad8ff][fl]); fridgeLight(1);
      drawLampTex({ expr: 'jackpot', talk: Math.abs(Math.sin(n * 0.6)) });
      dima.at(DIMA_AT.x - 0.1, Math.abs(Math.sin(n * 0.45)) * 0.12, DIMA_AT.z + 0.15).set({ arms: 'bagUp', expr: 'happy', legs: Math.sin(n * 0.45) > 0.3 ? 'jump' : 'stand' });
      faceL.intensity = 0.6; faceL.color.set(0xffe0c0); faceL.position.copy(FC(-0.6, 1.8, 1.4));
      cam(V(-0.75, 1.62, 1.75), V(-0.6, 1.66, 1.45), V(0.55, 1.15, -0.9), V(0.6, 1.2, -1.0), t, 60); break; }
    case 'Z_err': { // «Оце й була помилка.» — the bulb facepalms
      fridge.set(1); fridgeLight(1); drawLampTex({ expr: 'facepalm', arm: 'facepalm' });
      cam(FC(-0.06, 1.52, 0.95), FC(-0.07, 1.5, 0.75), FC(-0.08, 1.5, 0.12), FC(-0.08, 1.5, 0.12), t, 44); setFocus(0.6, 0.5); break; }
    // ---------------- the pivot ----------------
    case 'X_q': { // the hand reaches for the handle by itself
      fridge.set(n > 1118 ? smooth((n - 1118) / 14) * 0.5 : 0); fridgeLight(fridge.on);
      dima.at(...DIMA_AT.toArray()).set({ arms: 'handle', expr: n < 1100 ? 'worried' : 'shock' });
      faceL.intensity = 0.25; faceL.position.copy(FC(-0.5, 1.6, 1.4));
      cam(V(-0.35, 1.58, 1.0), V(-0.05, 1.52, 0.6), V(0.8, 1.1, -1.0), V(0.95, 1.0, -1.2), t, 56); break; }
    // ---------------- the explanation (studio) ----------------
    case 'D_title': { const on = n >= CUE.TITLE || (n > CUE.TITLE - 10 && n % 3 === 0); titleNeon.draw(on);
      reels.forEach(r => r.set(0)); cam(S2(0.3, 3.3, 2.2), S2(0.0, 2.5, 5.6), S2(0, 3.5, -4.15), S2(0, 1.3, -1.4), t, 62, 0.02); break; }
    case 'D_row': { // five fridges, opened one by one: ✕ ✕ ★ ✕ ✕ — «інколи там щастить»
      oddsBar.visible = false;
      reels.forEach((r, i) => { const k = smooth((n - CUE.ROW[i]) / 8); r.set(k * 0.9, i === 2 ? 0.8 : 0.25); r.icon.material.emissiveIntensity = i === 2 && k > 0.5 ? 0.6 + 0.3 * Math.sin(n * 0.5) : 0; });
      cam(S2(-0.6, 2.2, 4.4), S2(0.4, 2.1, 4.0), S2(-0.6, 1.0, -1.4), S2(0.4, 1.0, -1.4), t, 62); break; }
    case 'D_odds': { // «не завжди, а лише інколи» — the pattern lights up
      reels.forEach((r, i) => { r.set(0.9, i === 2 ? 0.8 : 0.25); r.icon.material.emissiveIntensity = i === 2 ? 0.6 : 0; });
      oddsBar.visible = true; drawOdds(ODDS, Math.floor((n - 1287) / 6) + 1);
      cam(S2(0.0, 2.6, 4.8), S2(0.0, 2.45, 4.2), S2(0, 1.7, -1.4), S2(0, 1.75, -1.4), t, 60); break; }
    case 'D_dopa': { // dopamine shoots BEFORE the door opens; the fridge is empty, the gauge stays high
      reels.forEach(r => (r.group.visible = false)); heroF.group.visible = true; gauge.visible = true;
      const v = n < CUE.DOPA ? 0.12 : n < CUE.EMPTY ? 0.12 + 0.86 * smooth((n - CUE.DOPA) / 10) : 0.98 - 0.06 * smooth((n - CUE.EMPTY) / 20); drawGauge(v); dopaL.intensity = 4 * v;
      const k = smooth((n - CUE.EMPTY) / 10); heroF.set(k);
      dima.at(...S2(-0.75, 0, 0.75).toArray()).set({ arms: n < CUE.DOPA - 8 ? 'down' : 'handle', expr: n < CUE.DOPA ? 'neutral' : n < CUE.EMPTY + 6 ? 'happy' : 'shock' });
      faceL.intensity = 0.5; faceL.color.set(0xffb0c8); faceL.position.copy(S2(-0.2, 1.8, 1.6));
      cam(S2(0.0, 1.75, 4.1), S2(0.15, 1.7, 3.6), S2(0.05, 1.0, 0.0), S2(0.12, 1.05, 0.0), t, 62); break; }
    case 'D_maybe': { // not the dumplings — «а раптом» is the prize
      reels.forEach(r => (r.group.visible = false)); maybeNeon.m.visible = true; maybeNeon.draw(n >= CUE.MAYBE || (n > CUE.MAYBE - 8 && n % 3 === 0));
      heroF.group.visible = true; heroF.set(0.9, 0.3); dima.at(...S2(-0.75, 0, 0.75).toArray()).set({ arms: n < CUE.MAYBE ? 'down' : 'up', expr: n < CUE.MAYBE ? 'sad' : 'shock' });
      cam(S2(0.6, 1.75, 3.6), S2(0.3, 1.9, 4.2), S2(0.0, 1.2, 0.0), S2(0.0, 1.7, -1.4), t, 60); break; }
    case 'D_slot': { const st = n < CUE.LEVER ? 0 : Math.min(3, Math.floor((n - CUE.LEVER - 24) / 8) + 1); drawReels(tt, n < CUE.LEVER ? 3 : Math.max(0, st)); lever.rotation.x = n >= CUE.LEVER && n < CUE.LEVER + 14 ? Math.sin((n - CUE.LEVER) / 14 * Math.PI) * 0.9 : 0;
      famSpots[1].intensity = famSpots[2].intensity = 6; drawFeed(0);
      cam(SB(-1.1, 1.62, 2.1), SB(-1.4, 1.58, 1.8), SB(-1.6, 1.05, 0), SB(-1.6, 1.08, 0), t, 54); break; }
    case 'D_feed': drawFeed(tt); famSpots[0].intensity = famSpots[2].intensity = 6; drawReels(tt, 3);
      cam(SB(0.35, 1.62, 2.0), SB(0.1, 1.58, 1.75), SB(0, 0.95, 0), SB(0, 0.95, 0), t, 54); break;
    case 'D_fridge': { famF.set(smooth((n - 1592) / 12) * 0.8); drawFeed(tt); drawReels(tt, 0);
      cam(SB(1.2, 1.7, 2.0), SB(0, 2.1, 4.4), SB(1.6, 0.95, 0), SB(0, 1.1, 0), t, 58); break; }
    // ---------------- the note ----------------
    case 'K_note': { const k = clamp01((n - CUE.NOTE + 8) / 8); drawDoor({ note: n >= CUE.NOTE - 8 ? k : 0 });
      dima.at(DIMA_AT.x + 0.05, 0, DIMA_AT.z - 0.05).set({ arms: n < CUE.NOTE + 12 ? 'note' : 'hips', expr: n < CUE.NOTE ? 'determined' : 'smug' });
      faceL.intensity = 0.25; faceL.position.set(0.3, 1.9, 1.0);
      cam(V(-0.55, 1.68, 1.55), V(-0.4, 1.64, 1.2), V(0.8, 1.1, -1.2), V(0.85, 1.15, -1.3), t, 58); break; }
    case 'K_noteCU': drawDoor({ note: 1 });
      cam(FC(-0.22, 1.24, 1.4), FC(-0.12, 1.2, 1.15), FC(0, 1.07, 0.34), FC(0, 1.07, 0.34), t, 46); setFocus(0.7, 1.3); break;
    case 'B_sleep': { // the first full night in a week
      drawDoor({ note: 1 }); dima.at(1.85, 0.6, 2.25).set({ legs: 'none', expr: 'sleep', arms: 'down' }); dima.lie = 1; dima.yaw = 0; dima.contact.visible = false; dima.group.scale.setScalar(0.78);
      duvet.position.set(0, 0.6, 0.35); cat.position.set(1.6, 0.6, 2.15);
      zs.forEach((z, i) => { const ph = (tt * 0.5 + i / 3) % 1; z.visible = true; z.position.set(1.95 + ph * 0.25, 0.85 + ph * 0.5, 0.8); z.scale.setScalar(0.08 + ph * 0.1); z.material.opacity = Math.sin(ph * Math.PI); });
      cam(V(1.7, 1.95, 2.72), V(1.75, 1.85, 2.6), V(1.85, 0.62, 1.1), V(1.85, 0.62, 1.0), t, 56); break; }
    // ---------------- the twist ----------------
    case 'K_dark': { // the dark kitchen; the door opens by itself, a stripe of light reaches for the bed
      drawDoor({ note: 1 }); const k = 0.62 * smooth((n - CUE.CREAK[0]) / (CUE.CREAK[1] - CUE.CREAK[0])); fridge.set(k); fridgeLight(k); fridge.spot.target.position.set(0.9, 0.3, 2.9);
      dima.at(1.85, 0.6, 2.25).set({ legs: 'none', expr: 'sleep' }); dima.lie = 1; dima.yaw = 0; dima.contact.visible = false; dima.group.scale.setScalar(0.78); duvet.position.set(0, 0.6, 0.35);
      cam(V(-1.2, 1.75, 2.45), V(-1.0, 1.72, 2.25), V(0.9, 0.9, -1.0), V(1.0, 0.9, -1.2), t, 62); break; }
    case 'F_whisper': { // «А раптом він прийде?»
      drawDoor({ note: 1 }); fridge.set(0.62); fridgeLight(0.62); fridge.spot.target.position.set(0.9, 0.3, 2.9);
      drawLampTex({ expr: n < 1905 ? 'hope' : 'whisper', talk: n >= 1909 && n < 1958 ? talk(n) * 0.7 : 0, glow: 1 });
      cam(FC(-0.3, 1.5, 1.1), FC(-0.22, 1.5, 0.82), FC(-0.08, 1.48, 0.12), FC(-0.08, 1.48, 0.12), t, 46); setFocus(0.7, 0.4); break; }
  }
  if (id !== 'K_dark' && id !== 'F_whisper') fridge.spot.target.position.set(-0.7, 0.3, 2.6);
  if (id !== 'Z_party') { fridge.spot.color.set(0xe8f6ff); fridge.light.color.set(0xe0f2ff); }
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  lamp.rotation.y = Math.atan2(camera.position.x - (FX - 0.08), camera.position.z - (FZ0 + 0.12));
  if (cat.visible) cat.rotation.y = Math.atan2(camera.position.x - cat.position.x, camera.position.z - cat.position.z);
}

// ---------- 2D overlays ----------
function sticker(ctx, txt, x, y, s, bg = '#f2c230', fg = '#1a1414', rot = -0.05) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.font = `900 ${H * 0.04}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + H * 0.04, h = H * 0.07; ctx.fillStyle = bg; ctx.strokeStyle = '#1a1414'; ctx.lineWidth = H * 0.006; rr(ctx, -w / 2, -h / 2, w, h, h * 0.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = fg; ctx.fillText(txt, 0, H * 0.003); ctx.restore(); }
const popS = (n, f) => n < f ? 0 : n - f < 5 ? 1.3 - (n - f) * 0.06 : 1;
const catCanvas = drawCat();
function overlays(ctx, id, n) {
  if (id === 'F_mustard') { // the mustard is older than the cat
    const a = popS(n, 334), b = popS(n, 352);
    if (a) sticker(ctx, 'ГІРЧИЦЯ · 2019', W * 0.5, H * 0.2, a, '#f2c230');
    if (b) { ctx.save(); ctx.translate(W * 0.72, H * 0.5); ctx.scale(b, b); ctx.drawImage(catCanvas, -W * 0.15, -W * 0.15, W * 0.3, W * 0.3); ctx.restore(); sticker(ctx, 'КІТ · 2021', W * 0.72, H * 0.6, b, '#ffffff', '#1a1414', 0.06); }
  }
  if (id === 'K_steps') CUE.STEPS.forEach((f, i) => { const s = popS(n, f); if (s) sticker(ctx, `КРОК ${i + 1}`, W * (0.2 + i * 0.3), H * 0.16 + i * H * 0.03, s * 0.65, '#ffffff'); });
  if (id === 'K_back') { const s = popS(n, 498); if (s) { ctx.save(); ctx.translate(W * 0.5, H * 0.24); ctx.rotate(-0.06); ctx.scale(s, s); ctx.font = `900 ${H * 0.075}px Inter`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = H * 0.014; ctx.strokeStyle = '#1a1414'; ctx.strokeText('А РАПТОМ?', 0, 0); ctx.fillStyle = '#ffe45a'; ctx.fillText('А РАПТОМ?', 0, 0); ctx.restore(); } }
  if (id === 'P_chat') drawChat(ctx, n);
  if (id === 'Z_party') { const s = popS(n, 970); confetti(ctx, n - 964); if (s) sticker(ctx, 'ВИГРАШ!', W * 0.5, H * 0.17, s * 1.4, '#3ab86a', '#ffffff', -0.08); }
  if (id === 'Z_err') { const s = n < CUE.ERR ? 0 : n - CUE.ERR < 4 ? 2.0 - (n - CUE.ERR) * 0.25 : 1; if (s) { ctx.save(); ctx.translate(W * 0.5, H * 0.26); ctx.rotate(-0.18); ctx.scale(s, s); ctx.strokeStyle = '#e02a2a'; ctx.lineWidth = H * 0.009; ctx.font = `900 ${H * 0.065}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText('ПОМИЛКА').width + H * 0.05; rr(ctx, -w / 2, -H * 0.05, w, H * 0.1, H * 0.015); ctx.stroke(); ctx.fillStyle = '#e02a2a'; ctx.fillText('ПОМИЛКА', 0, H * 0.004); ctx.restore(); } }
  if (id === 'X_q') { const a = clamp01((n - 1080) / 12); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.2}px Inter`; ctx.lineWidth = H * 0.016; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', W * 0.68, H * 0.32); ctx.fillStyle = '#ffffff'; ctx.fillText('?', W * 0.68, H * 0.32); ctx.restore();
    const w = clamp01((n - 1120) / 14); if (w > 0) { ctx.fillStyle = `rgba(240,248,255,${w})`; ctx.fillRect(0, 0, W, H); } } // the fridge light floods the frame
  if (id === 'D_dopa' && n >= CUE.EMPTY) { const s = popS(n, CUE.EMPTY + 2); sticker(ctx, 'ПОРОЖНЬО', W * 0.5, H * 0.17, s, '#9aa0b8', '#ffffff'); }
}
function confetti(ctx, a) { const r = rng(11); for (let i = 0; i < 60; i++) { const x = r() * W, v = 0.5 + r(), y = -50 + a * H * 0.012 * v * 2 + r() * H * 0.3; ctx.save(); ctx.translate(x + Math.sin(a * 0.3 + i) * 20, y); ctx.rotate(a * 0.2 + i); ctx.fillStyle = MAGC[i % 6]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); } }
function fridgePhoto(g, x, y, w, h, i) { g.save(); rr(g, x, y, w, h, 14); g.clip(); const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, ['#2a3050', '#302838', '#203038'][i]); gr.addColorStop(1, '#10121a'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const fx = x + w * 0.28, fw = w * 0.44, fy = y + h * 0.12, fh = h * 0.8; g.fillStyle = '#f2ece0'; g.fillRect(fx, fy, fw, fh); g.fillStyle = '#fbfdff'; g.fillRect(fx + 6, fy + 6, fw - 12, fh * 0.62); const gl = g.createRadialGradient(fx + fw / 2, fy + 20, 4, fx + fw / 2, fy + 20, fw); gl.addColorStop(0, 'rgba(255,255,255,0.9)'); gl.addColorStop(1, 'rgba(200,230,255,0)'); g.fillStyle = gl; g.fillRect(x, y, w, h);
  g.strokeStyle = '#b8c8d8'; g.lineWidth = 3; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(fx + 6, fy + 6 + k * fh * 0.2); g.lineTo(fx + fw - 6, fy + 6 + k * fh * 0.2); g.stroke(); }
  g.fillStyle = ['#f2c230', '#d42a2a', '#f6f6f2'][i]; g.fillRect(fx + fw * 0.3, fy + fh * 0.32, fw * 0.16, fh * 0.08); g.restore(); }
function drawChat(ctx, n) { // the phone, big, over a dimmed kitchen
  const a = smooth((n - 743) / 8); ctx.save(); ctx.fillStyle = `rgba(10,12,24,${0.45 * a})`; ctx.fillRect(0, 0, W, H);
  const pw = W * 0.78, ph = H * 0.6, px = (W - pw) / 2, py = H * 0.06 + (1 - a) * H * 0.3; ctx.globalAlpha = a;
  ctx.fillStyle = '#16181e'; rr(ctx, px - 14, py - 14, pw + 28, ph + 28, 54); ctx.fill(); ctx.fillStyle = '#eef1f6'; rr(ctx, px, py, pw, ph, 42); ctx.fill();
  ctx.fillStyle = '#4f7ad8'; rr(ctx, px, py, pw, H * 0.06, 42); ctx.fill(); ctx.fillRect(px, py + H * 0.03, pw, H * 0.03); ctx.fillStyle = '#fff'; ctx.font = `800 ${H * 0.024}px Inter`; ctx.textAlign = 'center'; ctx.fillText('ДРУЗІ · 4', W / 2, py + H * 0.04);
  ctx.textAlign = 'left'; const fs = H * 0.022; ctx.font = `800 ${fs}px Inter`;
  // his message
  const by = py + H * 0.08; const mt = 'У вас теж так?'; const mw = ctx.measureText(mt).width + fs * 1.4; ctx.fillStyle = '#4f7ad8'; rr(ctx, px + pw - mw - 20, by, mw, fs * 2, fs * 0.8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(mt, px + pw - mw - 20 + fs * 0.7, by + fs * 1.35);
  ctx.fillStyle = '#8a90a0'; ctx.font = `700 ${fs * 0.7}px Inter`; ctx.fillText('02:14 ✓✓', px + pw - 150, by + fs * 2.8);
  ['Сашко', 'Ліза', 'Макс'].forEach((name, i) => { const f = CUE.PHOTOS[i]; if (n < f) return; const s = popS(n, f); const y = by + H * 0.085 + i * H * 0.145, w = pw * 0.55, h = H * 0.12, x = px + 20;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#ffffff'; rr(ctx, 0, 0, w + 20, h + fs * 1.6, 22); ctx.fill(); ctx.fillStyle = ['#e2557a', '#2fb3a0', '#f2a33a'][i]; ctx.font = `800 ${fs * 0.8}px Inter`; ctx.fillText(name, 14, fs * 1.0); fridgePhoto(ctx, 10, fs * 1.4, w, h - 4, i); ctx.restore(); });
  ctx.restore(); }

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
  if (s.lightIn && d < s.lightIn) { octx.fillStyle = `rgba(240,248,255,${1 - smooth(d / s.lightIn)})`; octx.fillRect(0, 0, W, H); } // out of the fridge light into the studio
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  if (subs) drawSub(n);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
