// «Пірат без моря» — the scene. STYLE.md rev. 11: living camera (§5.6), frame guards (§14.3), eye level or above (§5.1), acting tracks (§2.6), physical contact (§2.5).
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
import { drawCharacter, drawParrot, BORODA, PIRATES } from './characters.js';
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
const camera = new THREE.PerspectiveCamera(70, W / H, 0.1, 600);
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
      vec2 d=vUv-.5; d.x*=.75; float vg = 1.-(amount+0.18*mem)*smoothstep(.2,.8,length(d)*1.4); float hk = smoothstep(0.96, 1.0, max(c.r, max(c.g, c.b))); c *= mix(vg, 1.0, hk); // р9: vignette never dims a specular to below clip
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
  // [р10] set() MERGES into this frame's options (reset() returns to the base each frame). Before р10 every set() rebuilt
  // from the base, so `legs: 'none'` from the seating call was lost by the next set({ expr }) → full standing legs went
  // down through the bus seat («Люся і Василь», STYLE §2.5 р10).
  set(o) { this.opts = { ...this.opts, ...o }; const t = charTex(this.opts); if (this.mat.map !== t) { this.mat.map = t; this.mesh.customDepthMaterial.map = t; this.mat.needsUpdate = true; this.mesh.customDepthMaterial.needsUpdate = true; } return this; }
  reset() { this.opts = this.base; this.set({}); this.group.visible = false; this.group.scale.setScalar(this.scale0 || 1); this.mesh.position.set(0, 0, 0); this.mesh.scale.set(1, 1, 1); this.lie = 0; this.tilt = 0; this.yaw = undefined; this.flip = false; this.contact.visible = true; this.seated = null; if (this.legs) this.legs.visible = false; }
  at(x, y, z) { this.group.position.set(x, y, z); this.group.visible = true; this.seated = null; return this; }
  // [р10] Sit on a real seat: hips sink 1.5 cm into the cushion, thighs lie ON the cushion (horizontal card), shins hang
  // in front of the seat edge down to the floor (vertical card). Nothing of the body is inside the seat.
  //   seatZ — centre of the cushion, front — z of the cushion's front edge, top — cushion top height.
  sit(x, seatZ, front, top = 0.5, jitter = 0) {
    const sc = this.scale0 || 1; this.group.scale.setScalar(sc);
    this.at(x, top - SEAT_HIP * sc + 0.015 + jitter, seatZ); this.contact.visible = false;
    this.seated = { x, seatZ, front, top }; this.set({ legs: 'none', arms: this.base.arms && this.base.arms !== 'down' ? this.base.arms : 'lap' });
    return this;
  }
}
// local height of the bottom of the egg body above the card base (bezier minimum at y + 0.93 h → 588 px)
const SEAT_HIP = CARD_H - FOOT - 588 / 1024 * CARD_H;
const INK_ = '#2a1d17';
function legsTex(w, h, horizontal) { return canvasTex(w, h, (g) => { g.strokeStyle = INK_; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [x, d] of [[222, -1], [290, 1]]) { g.lineWidth = horizontal ? 14 : 10; g.beginPath();
    if (horizontal) { g.moveTo(x, 0); g.lineTo(x + d * 6, h); } // thigh: from the hip forward to the knee
    else { g.moveTo(x + d * 6, 0); g.lineTo(x + d * 2, h - 8); g.lineTo(x + d * 30, h - 8); } // shin down to the floor, foot turned out
    g.stroke(); } }); }
// [р10] seated legs: built lazily per card, placed every frame from card.seated (not billboarded — they belong to the seat)
function placeLegs(card) {
  const st = card.seated; if (!st || !card.group.visible) { if (card.legs) card.legs.visible = false; return; }
  const sc = card.scale0 || 1, wdt = CARD_W * sc, dir = Math.sign(st.front - st.seatZ), depth = Math.abs(st.front - st.seatZ);
  if (!card.legs || card.legs.userData.key !== `${sc}|${st.top}|${depth}`) {
    if (card.legs) card.legs.parent.remove(card.legs);
    const g = new THREE.Group(); g.userData.key = `${sc}|${st.top}|${depth}`;
    const mk = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    const thigh = mk(legsTex(512, Math.max(16, Math.round(depth / wdt * 512)), true), wdt, depth); thigh.rotation.x = -Math.PI / 2; thigh.position.set(0, st.top + 0.006, dir * depth / 2); thigh.receiveShadow = true;
    const shin = mk(legsTex(512, Math.round(st.top / wdt * 512), false), wdt, st.top); shin.position.set(0, st.top / 2, dir * (depth + 0.025)); shin.receiveShadow = true;
    if (dir < 0) shin.rotation.y = Math.PI;
    g.add(thigh, shin); card.legs = g;
  }
  if (card.legs.parent !== card.group.parent) card.group.parent.add(card.legs);
  card.legs.position.set(st.x, 0, st.seatZ); card.legs.visible = true;
}

// [р10] ACTING (STYLE §2.6 р10). Emotions are an authored track per character, not per-shot switches:
//   track = [[frame, expr, take?], …]; a change of expression happens ONLY under a closed blink (f−2 half, f−1 closed → new
//   face closed at f, half at f+1), with anticipation (body dips 6 frames before) and a damped overshoot after (take 0–1).
//   Between changes ≥ 30 frames of hold (GUARD acting-jitter otherwise). Idle life: blinks every 2.6–4.4 s, breathing.
const CLOSED_EYES = new Set(['happy', 'shy', 'sleepy', 'relief', 'sleep', 'cry', 'snore', 'strain']);
const TAKE = { shock: 1, angry: 0.8, love: 0.9, happy: 0.7, determined: 0.55, worried: 0.45 };
function actOn(card, n, idx) {
  const tr = card.track; if (!tr || !card.group.visible) return;
  let i = 0; while (i + 1 < tr.length && tr[i + 1][0] <= n) i++;
  const nx = tr[i + 1], cur = tr[i];
  let expr = cur[1], blink = 0;
  if (nx && n >= nx[0] - 2) { blink = n === nx[0] - 2 ? 0.5 : 1; }            // closing over the old face
  else if (i > 0 && n - cur[0] <= 1) { blink = n - cur[0] === 0 ? 1 : 0.5; }   // opening on the new face
  else if (!CLOSED_EYES.has(expr)) {                                             // idle blink (not on closed-eye faces), never near a change
    const P = 80 + (idx * 37) % 52, ph = (n + idx * 23) % P;
    const near = (nx && nx[0] - n < 10) || n - cur[0] < 12;
    if (!near && ph < 4) blink = ph === 0 || ph === 3 ? 0.5 : 1;
    if (!near && idx % 3 === 0 && ph >= 9 && ph < 12) blink = ph === 10 ? 1 : 0.5; // an occasional double blink
  }
  const o = { expr }; if (blink) o.blink = blink; else if (card.opts.blink) o.blink = 0;
  card.set(o);
  // body: anticipation dip → damped overshoot around the last/next change; breathing on top
  let sy = 1 + 0.007 * Math.sin(n * 2 * Math.PI / 96 + idx * 1.7);
  const bump = (k, f) => { const a = k[2] ?? TAKE[k[1]] ?? 0.35, d = n - f;
    if (d >= -6 && d < 0) sy -= 0.03 * a * Math.sin(Math.PI * (d + 6) / 6);
    if (d >= 0 && d <= 16) { sy += 0.05 * a * Math.exp(-d / 4) * Math.cos(d * 0.6); card.tilt += 0.02 * a * Math.exp(-d / 5) * Math.sin(d * 0.5) * (idx % 2 ? 1 : -1); } };
  if (i > 0) bump(cur, cur[0]); if (nx) bump(nx, nx[0]);
  const pivot = card.seated ? SEAT_HIP : 0;
  card.mesh.scale.y *= sy; card.mesh.scale.x *= 1 / Math.sqrt(sy); card.mesh.position.y += pivot * (1 - sy);
  if (i > 0 && n === cur[0] && cur[0] - tr[i - 1][0] < 30) console.warn(`GUARD acting-jitter f=${n} ${card.base.color} ${tr[i - 1][1]}→${cur[1]} after ${cur[0] - tr[i - 1][0]} frames (hold ≥ 30)`);
}
// [р10] a visible expression may change between consecutive frames only under a closed blink
const _exprPrev = new Map(); let _exprN = -9;
function guardExprPop(n) { const seq = _exprN === n - 1; _exprN = n;
  for (const c of cards) { const e = c.group.visible ? c.opts.expr : null, p = _exprPrev.get(c);
    if (seq && e && p && p.e && e !== p.e && !(c.opts.blink >= 1 || p.b >= 1)) console.warn(`GUARD expr-pop f=${n} ${c.base.color} ${p.e}→${e} (swap only under a closed blink)`);
    _exprPrev.set(c, { e, b: c.opts.blink || 0 }); } }

// [р10] physical contact (STYLE §2.5 р10): a seated card sits ON something; a standing card stands with its feet on the floor
const _ray = new THREE.Raycaster(), _down = new THREE.Vector3(0, -1, 0);
function solidsOf(root) { const out = []; root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.card && o.visible && !(o.parent && o.parent.userData.key)) out.push(o); }); return out; }
function guardSeat(n) { for (const c of cards) { if (!c.group.visible || !c.group.parent.visible) continue;
  const legs = c.opts.legs || 'stand';
  if (c.seated) { const p = c.group.parent.localToWorld(V(c.seated.x, c.seated.top + 0.1, c.seated.seatZ)); _ray.set(p, _down); _ray.far = 0.2;
    const hits = _ray.intersectObjects(solidsOf(c.group.parent), false); // a prop held on the lap (passport) may be hit first — look for the cushion among ALL hits
    if (!hits.some(h => Math.abs(h.distance - 0.1) <= 0.04)) console.warn(`GUARD seat-missing f=${n} ${c.base.color} (nothing to sit on at y=${c.seated.top})`);
    if (!c.legs || !c.legs.visible) console.warn(`GUARD seat-legs f=${n} ${c.base.color}`); }
  else if (legs === 'none' && !c.lie) console.warn(`GUARD legs-none f=${n} ${c.base.color} (not seated → legs vanish into whatever is below)`);
  else if (legs !== 'jump' && !c.lie && Math.abs(c.group.position.y) > 0.02) console.warn(`GUARD feet-off-floor f=${n} ${c.base.color} y=${c.group.position.y.toFixed(3)}`); } }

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
const DR = rng(1966);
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


function mergeGeos(list) { let n = 0; list.forEach(g => (n += g.index ? g.index.count : g.attributes.position.count)); const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out; }

// ======================= «ПІРАТ БЕЗ МОРЯ»: THE WORLD =======================
// One big world, ground y = 0. Zones (x): the ship's camp / desert path (−60…+60), the ship graveyard (−20…+20, z −70…−40),
// the fields and canals (X_F = 400), the strait with the dam (X_D = −400). Fog hides one zone from another.
const X_F = 400, X_D = -400;
const world = new THREE.Group(); scene.add(world);
const SR = rng(4242);

// ---------- sand: ripples, grains, footprints of wind (STYLE §13: no flat empty surfaces) ----------
const sandTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#c49c62'; g.fillRect(0, 0, w, h); fbm(g, w, h, 11, ['#dcb47a', '#a87c46', '#e8c890', '#94683a', '#7a5a34'], 22000, 1, 4); /* р11: darker, more contrast — v1 proxy L* 54.9, flat light areas 27 % */
  const r = rng(12); g.lineCap = 'round';
  for (let i = 0; i < 300; i++) { const y0 = r() * h, a = 0.12 + r() * 0.14; g.strokeStyle = `rgba(120,80,40,${a})`; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(-20, y0);
    for (let x = 0; x <= w + 20; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.018 + i) * 10 + Math.sin(x * 0.05 + i * 0.3) * 3); g.stroke();
    g.strokeStyle = `rgba(255,240,205,${a * 1.2})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-20, y0 - 4); for (let x = 0; x <= w + 20; x += 32) g.lineTo(x, y0 - 4 + Math.sin(x * 0.018 + i) * 10 + Math.sin(x * 0.05 + i * 0.3) * 3); g.stroke(); }
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,60,30,0.35)' : 'rgba(255,250,230,0.5)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.5, 0, 7); g.fill(); } // pebbles
});
const sandM = texMat(tile(sandTex, 60, 60), { bumpScale: 3.0, rough: 0.95 });
// the cracked salt bed of the dead sea (F, G): polygons of dry mud with white salt in the cracks
const saltTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#b4a47e'; g.fillRect(0, 0, w, h); fbm(g, w, h, 21, ['#cabe9e', '#9a8a66', '#ddd4bc', '#8a7a58'], 12000, 2, 6); /* р11: the salt bed read L* 60+ (the brightest frames) */
  const r = rng(22); const pts = []; for (let i = 0; i < 70; i++) pts.push([r() * w, r() * h]);
  g.strokeStyle = 'rgba(70,52,34,0.75)'; g.lineWidth = 4;
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { let d1 = 1e9, d2 = 1e9; for (const [px, py] of pts) { const dx = Math.min(Math.abs(px - x), w - Math.abs(px - x)), dy = Math.min(Math.abs(py - y), h - Math.abs(py - y)), d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    if (Math.sqrt(d2) - Math.sqrt(d1) < 5) { g.fillStyle = 'rgba(60,44,28,0.8)'; g.fillRect(x, y, 7, 7); g.fillStyle = 'rgba(255,255,250,0.55)'; g.fillRect(x + 3, y - 3, 4, 3); } }
  for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(255,255,250,0.35)'; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 20, 3 + r() * 8, r() * 3, 0, 7); g.fill(); } // salt crust
});
const saltM = texMat(tile(saltTex, 30, 30), { bumpScale: 2.5, rough: 0.9 });
const ground = mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2), sandM, world, V(0, 0, 0), { cast: false });
// dunes: soft displaced hills around the paths (never on them)
function dune(x, z, sx, sz, hgt, rot = 0, mat = sandM) { const geo = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const crest = Math.max(0, X) * 0.35; p.setY(i, Y * (1 + crest) + Math.sin(X * 5 + Z * 3) * 0.02 * Y); } geo.computeVertexNormals();
  const m = mesh(geo, mat, world, V(x, -0.05, z), { cast: true }); m.scale.set(sx, hgt, sz); m.rotation.y = rot; return m; }
for (let i = 0; i < 90; i++) { const a = SR() * Math.PI * 2, d = 20 + SR() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d - 90, sx = 8 + SR() * 18, sz = 6 + SR() * 12, h = 2 + SR() * 6, rot = SR() * 3;
  const R = Math.max(sx, sz) * 1.45; // [р11] a dune's whole footprint (crest included) stays out of the road corridor — v1 stills: the camp was INSIDE a dune
  if (Math.abs(x) < 16 + R && z > -235 - R && z < 30 + R) continue;
  dune(x, z, sx, sz, h, rot); }
// scrub: camel-thorn bushes and dry grass tufts (instanced), shells of the old sea, bleached sticks
const thornM = std(0x7a6a3a, { roughness: 0.9 }), thornLeaf = std(0x8a9a4a, { roughness: 0.85 });
function thorn(x, z, s = 1, parent = world) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  for (let k = 0; k < 7; k++) { const b = mesh(new THREE.CylinderGeometry(0.008, 0.02, 0.5, 4), thornM, g, V(0, 0.2, 0)); b.rotation.set((SR() - 0.5) * 1.6, SR() * 6, (SR() - 0.5) * 1.6); }
  const crown = mesh(noisy(new THREE.IcosahedronGeometry(0.28, 1), 0.08), thornLeaf, g, V(0, 0.32, 0)); crown.scale.set(1.2, 0.6, 1.1); return g; }
for (let i = 0; i < 420; i++) { const x = (SR() - 0.5) * 120, z = 20 - SR() * 250; if (Math.abs(x) < 3.2) continue; thorn(x, z, 0.6 + SR() * 1.1); }
{ const blades = []; for (let k = 0; k < 5; k++) { const b = new THREE.ConeGeometry(0.012, 0.3, 3); b.translate(0, 0.15, 0); b.rotateZ((k - 2) * 0.32); b.rotateY(k * 1.3); blades.push(b); } // a soft clump of 5 blades, not a spike
  const tuftGeo = mergeGeos(blades); const tuftM = std(0xffffff, { roughness: 0.9 });
  const N = 6500, im = new THREE.InstancedMesh(tuftGeo, tuftM, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(); const TR = rng(77);
  for (let i = 0; i < N; i++) { const x = (TR() - 0.5) * 140, z = 24 - TR() * 270; if (Math.abs(x) < 2.6 && z < 10 && z > -215) { i--; continue; }
    q.setFromEuler(new THREE.Euler((TR() - 0.5) * 0.6, TR() * 6, (TR() - 0.5) * 0.6)); const s = 0.6 + TR() * 1.4; m4.compose(V(x, 0, z), q, V(s, s * (0.7 + TR()), s)); im.setMatrixAt(i, m4);
    im.setColorAt(i, c.setHSL(0.1 + TR() * 0.04, 0.35 + TR() * 0.2, 0.45 + TR() * 0.2)); }
  im.castShadow = false; im.receiveShadow = true; world.add(im); } /* р11: 6500 tufts casting shadows doubled the frame time */
{ const shellGeo = new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), shellM = std(0xf4ece0, { roughness: 0.35, envMapIntensity: 2 });
  const N = 900, im = new THREE.InstancedMesh(shellGeo, shellM, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); const TR = rng(78);
  for (let i = 0; i < N; i++) { const x = (TR() - 0.5) * 60, z = 20 - TR() * 240; q.setFromEuler(new THREE.Euler(0, TR() * 6, 0)); const s = 0.5 + TR(); m4.compose(V(x, 0, z), q, V(s, s * 0.5, s * 1.3)); im.setMatrixAt(i, m4); }
  world.add(im); }

// ---------- the ship: a wooden galleon, bow −Z, deck at y = DECK (local) ----------
const DECK = 2.0;
const ship = new THREE.Group(); world.add(ship);
const hullTex = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#7a4a2a'; g.fillRect(0, 0, w, h); const r = rng(31);
  for (let y = 0; y < h; y += 32) { g.fillStyle = `rgb(${112 + r() * 24},${68 + r() * 14},${38 + r() * 10})`; g.fillRect(0, y + 2, w, 29); g.fillStyle = 'rgba(30,16,8,0.7)'; g.fillRect(0, y, w, 3);
    for (let x = r() * 200; x < w; x += 160 + r() * 200) { g.fillRect(x, y, 3, 32); g.fillStyle = 'rgba(30,16,8,0.6)'; for (const dy of [10, 22]) { g.beginPath(); g.arc(x + 8, y + dy, 2.5, 0, 7); g.fill(); } } }
  fbm(g, w, h, 32, ['#3a2012', '#8a5a34'], 3000, 1, 4);
  g.fillStyle = '#d8a828'; g.fillRect(0, h * 0.18, w, 14); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h * 0.18 + 14, w, 4); // gold stripe
  g.fillStyle = 'rgba(200,190,170,0.5)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(r() * w, h * (0.82 + r() * 0.18), 10 + r() * 30, 4 + r() * 8, 0, 0, 7); g.fill(); } // dried barnacles + salt at the waterline
});
const hullM = texMat(hullTex, { bumpScale: 1.2, rough: 0.7 });
const deckTex = canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#b88a5a'; g.fillRect(0, 0, w, h); const r = rng(33);
  for (let x = 0; x < w; x += 42) { g.fillStyle = `rgb(${170 + r() * 30},${120 + r() * 24},${76 + r() * 18})`; g.fillRect(x + 2, 0, 39, h); g.fillStyle = 'rgba(50,30,14,0.75)'; g.fillRect(x, 0, 3, h);
    for (let y = r() * 300; y < h; y += 260 + r() * 300) { g.fillRect(x, y, 42, 3); g.fillStyle = 'rgba(40,24,12,0.7)'; g.beginPath(); g.arc(x + 10, y + 9, 2.5, 0, 7); g.arc(x + 30, y + 9, 2.5, 0, 7); g.fill(); g.fillStyle = 'rgba(50,30,14,0.75)'; } }
  fbm(g, w, h, 34, ['#7a5230', '#d8aa78'], 2500, 1, 5); g.fillStyle = 'rgba(220,190,130,0.5)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 8 + r() * 20, r() * 3, 0, 7); g.fill(); } }); // sand blown onto the deck
const deckM = texMat(deckTex, { bumpScale: 0.8, rough: 0.75 });
// hull: a lathe-like shape built from a box with tapered bow and stern
function hullGeo(L = 9, B = 3.0, D = 2.4) { const g = new THREE.BoxGeometry(B, D, L, 12, 6, 32); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = z / (L / 2); // −1 bow … +1 stern
    const bowK = u < 0 ? Math.pow(1 - Math.min(1, -u), 0.55) : 1 - 0.25 * Math.pow(u, 3); const depthK = 0.55 + 0.45 * (y + D / 2) / D; // narrower keel
    x *= Math.max(0.04, bowK) * depthK; if (u < -0.6) y += (-u - 0.6) * 0.9 * (y + D / 2) / D; // the bow rises
    p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; }
const hull = mesh(hullGeo(), hullM, ship, V(0, DECK - 1.2, 0));
const deck = mesh(new THREE.PlaneGeometry(2.7, 8.2).rotateX(-Math.PI / 2), deckM, ship, V(0, DECK, 0.35)); deck.name = 'deck';
// rails along the deck sides, balusters, the raised stern deck, the bowsprit
const railM = std(0x74482a, { roughness: 0.6 }); /* р11: lighter wood — crush 6–10 % on deck shots */
for (const sx of [-1, 1]) { mesh(rbox(0.1, 0.08, 7.6, 0.02), railM, ship, V(sx * 1.32, DECK + 0.92, 0.6));
  for (let z = -3.0; z <= 4.2; z += 0.32) mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.88, 8), railM, ship, V(sx * 1.32, DECK + 0.46, z)); }
const sternDeck = mesh(rbox(2.8, 0.5, 2.2, 0.04), woodM, ship, V(0, DECK + 0.25, 3.6)); // wheel stands on it
mesh(new THREE.PlaneGeometry(2.7, 2.1).rotateX(-Math.PI / 2), deckM, ship, V(0, DECK + 0.505, 3.6));
const bowsprit = mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 10), railM, ship, V(0, DECK + 0.9, -5.4)); bowsprit.rotation.x = -1.25;
// masts, yards, tattered sails (canvas with holes), rigging lines
const sailTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h); fbm(g, w, h, 41, ['#d8c8a4', '#fff8e8', '#c8b490'], 2500, 2, 8);
  g.strokeStyle = 'rgba(120,96,60,0.4)'; g.lineWidth = 3; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(256, 230, 62, 0, 7); g.fill(); g.fillStyle = '#efe4cc'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(256 + sx * 24, 222, 15, 0, 7); g.fill(); } // the skull on the sail
  g.strokeStyle = '#2a1d17'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(170, 300); g.lineTo(342, 370); g.moveTo(342, 300); g.lineTo(170, 370); g.stroke();
  g.globalCompositeOperation = 'destination-out'; const r = rng(42); for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(40 + r() * 430, 40 + r() * 430, 8 + r() * 26, 6 + r() * 18, r() * 3, 0, 7); g.fill(); } // holes
  g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 32) g.lineTo(x, h - 10 - r() * 40); g.lineTo(w, h); g.fill(); }); // ragged hem
const sailM = new THREE.MeshStandardMaterial({ map: sailTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: sailTex, emissiveIntensity: 0.9 }); /* sunlit canvas: the brightest thing in the desert */
const sails = [];
for (const [z, hm, sw] of [[-1.6, 7.2, 3.0], [1.4, 6.2, 2.6]]) { mesh(new THREE.CylinderGeometry(0.1, 0.14, hm, 12), railM, ship, V(0, DECK + hm / 2, z));
  for (const [yy, ww] of [[0.62, sw], [0.92, sw * 0.7]]) { const yard = mesh(new THREE.CylinderGeometry(0.05, 0.05, ww + 0.4, 8), railM, ship, V(0, DECK + hm * yy, z)); yard.rotation.z = Math.PI / 2;
    const sg = new THREE.PlaneGeometry(ww, hm * 0.26, 16, 6); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, -0.25 * Math.cos(sp.getX(i) / ww * Math.PI) * (0.5 - sp.getY(i) / (hm * 0.26))); sg.computeVertexNormals();
    const s = mesh(sg, sailM, ship, V(0, DECK + hm * yy - hm * 0.135, z - 0.08)); sails.push(s); }
  mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.3, 14, 1, true), railM, ship, V(0, DECK + hm * 0.8, z)); } // crow's nest
const ropeM = std(0x8a7048, { roughness: 0.9 });
function rope(a, b, parent = ship, r = 0.014, sag = 0) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = V(0, 0, 0).lerpVectors(a, b, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5), ropeM, parent, null); }
for (const sx of [-1, 1]) { for (const z of [-1.6, 1.4]) for (let k = 0; k < 4; k++) rope(V(sx * 1.3, DECK + 0.9, z - 0.9 + k * 0.6), V(0, DECK + (z < 0 ? 6.4 : 5.4), z), ship, 0.012); }
rope(V(0, DECK + 7.1, -1.6), V(0, DECK + 1.6, -6.7), ship, 0.016); rope(V(0, DECK + 6.1, 1.4), V(0, DECK + 7.0, -1.6), ship, 0.014);
// the ship's wheel (8 spokes), on a post at the front edge of the stern deck
const wheelG = new THREE.Group(); wheelG.position.set(0, DECK + 0.5 + 1.0, 2.75); ship.add(wheelG);
mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 32), railM, wheelG, V(0, 0, 0)); mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12).rotateX(Math.PI / 2), std(0xd8a828, { metalness: 0.7, roughness: 0.3 }), wheelG, V(0, 0, 0));
for (let k = 0; k < 8; k++) { const sp = mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.12, 6), railM, wheelG, V(0, 0, 0)); sp.rotation.z = k * Math.PI / 4; }
mesh(rbox(0.16, 1.0, 0.16, 0.03), railM, ship, V(0, DECK + 0.5 + 0.5, 2.85));
// deck life: barrels, crates, a coil of rope, a cannon each side, the map table, a lantern
const barrelGeo = lathe([[0, 0], [0.26, 0], [0.31, 0.3], [0.26, 0.62], [0, 0.62]], 20), barrelM = texMat(woodTex('#8a5a32', 51), { bumpScale: 0.6, rough: 0.6 });
function barrel(x, y, z, parent = ship) { const b = mesh(barrelGeo, barrelM, parent, V(x, y, z)); for (const yy of [0.1, 0.52]) mesh(new THREE.TorusGeometry(0.29, 0.012, 4, 24).rotateX(Math.PI / 2), std(0x3a3a3a, { metalness: 0.6, roughness: 0.4 }), b, V(0, yy, 0)); return b; }
barrel(-0.9, DECK, -3.2); barrel(-0.55, DECK, -3.4); barrel(0.95, DECK, 0.2); barrel(-0.95, DECK, 2.1);
mesh(rbox(0.6, 0.45, 0.5, 0.03), woodM, ship, V(0.85, DECK + 0.22, -2.4)); mesh(rbox(0.45, 0.35, 0.45, 0.03), woodM, ship, V(0.9, DECK + 0.62, -2.35));
mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 20).rotateX(Math.PI / 2), ropeM, ship, V(-0.8, DECK + 0.06, -0.6)); mesh(new THREE.TorusGeometry(0.14, 0.06, 8, 20).rotateX(Math.PI / 2), ropeM, ship, V(-0.8, DECK + 0.16, -0.6));
const ironM = std(0x2a2a2e, { metalness: 0.6, roughness: 0.35, envMapIntensity: 2 });
for (const sx of [-1, 1]) { const cn = mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.0, 14), ironM, ship, V(sx * 1.05, DECK + 0.34, -0.9)); cn.rotation.z = sx * Math.PI / 2; mesh(rbox(0.5, 0.22, 0.5, 0.03), woodM, ship, V(sx * 0.85, DECK + 0.11, -0.9)); }
// the map table at the main mast: a barrel-table with the old chart (B)
const tableG = new THREE.Group(); tableG.position.set(0.15, DECK, -0.1); ship.add(tableG);
mesh(rbox(1.3, 0.06, 0.9, 0.02), woodM, tableG, V(0, 0.82, 0)); for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.82, 8), railM, tableG, V(x, 0.41, z));
const lanternM = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 3.0, 1.4) });
const lantern = new THREE.Group(); lantern.position.set(1.15, DECK + 1.6, 2.3); ship.add(lantern); mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), lanternM, lantern, V(0, 0, 0), { cast: false }); mesh(new THREE.ConeGeometry(0.12, 0.1, 8), ironM, lantern, V(0, 0.15, 0));
ship.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// ---------- the chart: the 4th lake of the world, the shore drawn as it runs away (B) ----------
const chart = dyn(1024, 768);
const chartBase = canvasTex(1024, 768, (g, w, h) => { g.fillStyle = '#e8d4a4'; g.fillRect(0, 0, w, h); fbm(g, w, h, 61, ['#d8b880', '#f4e4bc', '#c8a068'], 6000, 2, 10);
  const gr = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(110,70,30,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, true);
const LAKE = (k) => { const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = (1 - 0.55 * k * (0.6 + 0.4 * Math.sin(a * 2 + 1))) * (210 + 40 * Math.sin(a * 3) + 26 * Math.sin(a * 5 + 2)); pts.push([512 + Math.cos(a) * r * 1.1, 380 + Math.sin(a) * r * 0.9 - (a > Math.PI ? 0 : 0)]); } return pts; };
function drawChart(k, tag = 0) { const g = chart.g, w = 1024, h = 768; g.drawImage(chartBase.image, 0, 0);
  const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  // the old shore (1960) — dashed; the sea as it is now — blue
  path(LAKE(0)); g.fillStyle = k > 0 ? 'rgba(200,170,110,0.6)' : '#5a9ac8'; g.fill(); g.setLineDash([16, 12]); g.lineWidth = 6; g.strokeStyle = '#6a4a2a'; g.stroke(); g.setLineDash([]);
  if (k > 0) { path(LAKE(k)); g.fillStyle = '#5a9ac8'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#2a4a6a'; g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(470 + i * 22, 340 + (i % 2) * 40, 30 * (1 - k * 0.6), 6, 0, 0, 7); g.fill(); } // waves
  // rivers: two thin lines into the lake (they will be turned to the fields in F)
  g.strokeStyle = '#3a6a9a'; g.lineWidth = 5; g.beginPath(); g.moveTo(980, 700); g.quadraticCurveTo(800, 640, 700, 560); g.stroke(); g.beginPath(); g.moveTo(80, 120); g.quadraticCurveTo(220, 160, 300, 240); g.stroke();
  // the compass rose and the ship's mark on the old shore
  g.save(); g.translate(890, 140); g.strokeStyle = '#6a4a2a'; g.fillStyle = '#6a4a2a'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -60); g.lineTo(10, 0); g.lineTo(-10, 0); g.closePath(); g.fill(); } g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); g.restore();
  g.fillStyle = '#c8282e'; g.font = '900 44px Inter'; g.textAlign = 'center'; g.fillText('✕', 512 + 230 * 1.1 * Math.cos(0.4), 380 + 230 * 0.9 * Math.sin(0.4) + 14);
  // labels (fitted, STYLE §14.3)
  g.fillStyle = '#4a2a14'; g.textAlign = 'center'; fitText(g, 'АРАЛЬСЬКЕ МОРЕ', 520, 900, 54); g.fillText('АРАЛЬСЬКЕ МОРЕ', 512, 92);
  if (tag >= 1) { g.save(); g.translate(250, 600); g.rotate(-0.08); g.fillStyle = '#c8282e'; rr(g, -120, -60, 240, 110, 18); g.fill(); g.fillStyle = '#fff'; g.font = '900 78px Inter'; g.fillText('№ 4', 0, 22); g.restore(); }
  if (tag >= 2) { g.save(); g.translate(800, 610); g.rotate(0.06); g.fillStyle = '#1d3b5a'; rr(g, -150, -56, 300, 104, 16); g.fill(); g.fillStyle = '#fff'; fitText(g, '40 РОКІВ', 260, 900, 70); g.fillText('40 РОКІВ', 0, 22); g.restore(); }
  if (tag >= 3) { // the 100 km arrow from the old shore to the new one
    const a = 0.4, p0 = [512 + 230 * 1.1 * Math.cos(a), 380 + 230 * 0.9 * Math.sin(a)], r1 = LAKE(k)[Math.round(a / (Math.PI * 2) * 40)], p1 = [r1[0], r1[1]];
    g.strokeStyle = '#c8282e'; g.lineWidth = 9; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
    const an = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); g.fillStyle = '#c8282e'; g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p1[0] - 34 * Math.cos(an - 0.4), p1[1] - 34 * Math.sin(an - 0.4)); g.lineTo(p1[0] - 34 * Math.cos(an + 0.4), p1[1] - 34 * Math.sin(an + 0.4)); g.closePath(); g.fill();
    g.save(); g.translate((p0[0] + p1[0]) / 2 + 30, (p0[1] + p1[1]) / 2 - 40); g.fillStyle = '#c8282e'; rr(g, -110, -50, 220, 90, 14); g.fill(); g.fillStyle = '#fff'; fitText(g, '100 КМ', 190, 900, 60); g.fillText('100 КМ', 0, 18); g.restore(); }
  chart.t.needsUpdate = true; }
const chartMesh = mesh(new THREE.PlaneGeometry(1.2, 0.9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: chart.t, roughness: 0.8 }), tableG, V(0, 0.856, 0), { cast: false });
// curled corners held by a dagger and an inkpot
mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 12), std(0x1a2a4a, { roughness: 0.2, envMapIntensity: 2 }), tableG, V(0.52, 0.9, -0.36));
const dagger = mesh(rbox(0.04, 0.012, 0.36, 0.005), std(0xd8dce0, { metalness: 0.9, roughness: 0.15, envMapIntensity: 3 }), tableG, V(-0.48, 0.87, 0.3)); dagger.rotation.y = 0.6;
drawChart(0);

// ---------- km posts along the hauling road (−Z), and the 99 ----------
function postTex(text, bg = '#f4f0e6') { return canvasTex(256, 384, (g, w, h) => { g.fillStyle = bg; rr(g, 6, 6, w - 12, h - 12, 18); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a1d17'; g.stroke();
  g.fillStyle = '#c8282e'; g.fillRect(6, 6, w - 12, 70); g.fillStyle = '#2a1d17'; g.textAlign = 'center'; fitText(g, text, w - 40, 900, 150); g.fillText(text, w / 2, 250); g.font = '900 52px Inter'; g.fillText('км', w / 2, 330); }); }
const posts = [];
function kmPost(text, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); mesh(rbox(0.12, 1.1, 0.12, 0.02), std(0xf4f0e6), g, V(0, 0.55, 0));
  const fm = new THREE.MeshStandardMaterial({ map: postTex(text), roughness: 0.6 }); const face = mesh(new THREE.PlaneGeometry(0.42, 0.63), fm, g, V(0, 1.3, 0.07)); const back = mesh(new THREE.PlaneGeometry(0.42, 0.63), fm, g, V(0, 1.3, -0.03)); back.rotation.y = Math.PI; /* readable from both sides (v1 stills: the 99 was a black back) */ mesh(rbox(0.46, 0.67, 0.06, 0.02), std(0x2a1d17), g, V(0, 1.3, 0.02)); posts.push({ g, face, text }); return g; }
for (let k = 1; k <= 5; k++) kmPost(String(k), 2.6, -14 * k);
const post99 = kmPost('99', 2.6, -200);

// ---------- the graveyard of ships: rusty trawlers half in the sand (D_grave) ----------
const rustTex = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#8a4a2a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 71, ['#5a2a14', '#b86a32', '#c88a4a', '#3a2a24', '#6a6a6a'], 14000, 2, 9);
  const r = rng(72); g.fillStyle = 'rgba(60,70,80,0.55)'; for (let i = 0; i < 18; i++) g.fillRect(r() * w, 0, 40 + r() * 120, h * 0.45); // old paint
  g.fillStyle = 'rgba(40,20,10,0.6)'; for (let x = 0; x < w; x += 64) for (let y = 30; y < h; y += 48) { g.beginPath(); g.arc(x + 20, y, 4, 0, 7); g.fill(); } // rivets
  g.strokeStyle = 'rgba(80,30,10,0.7)'; g.lineWidth = 6; for (let i = 0; i < 40; i++) { const x = r() * w; g.beginPath(); g.moveTo(x, h * 0.3); g.lineTo(x + (r() - 0.5) * 10, h * (0.5 + r() * 0.5)); g.stroke(); } }); // rust streaks
const rustM = texMat(rustTex, { bumpScale: 2.5, rough: 0.8, metal: 0.25 });
const wrecks = new THREE.Group(); world.add(wrecks);
function trawler(x, z, rot, tilt, s = 1, name = '') { const g = new THREE.Group(); g.position.set(x, -0.5, z); g.rotation.set(0, rot, tilt); g.scale.setScalar(s); wrecks.add(g);
  mesh(hullGeo(12, 3.6, 3.0), rustM, g, V(0, 1.2, 0)); mesh(rbox(2.4, 1.8, 3.2, 0.06), rustM, g, V(0, 3.3, 1.6)); mesh(rbox(1.8, 0.9, 2.2, 0.05), rustM, g, V(0, 4.6, 1.8));
  for (let i = 0; i < 4; i++) mesh(rbox(0.36, 0.3, 0.05, 0.02), std(0x1a1a1a), g, V(-0.7 + i * 0.46, 4.65, 0.68)); // dark windows
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.5, 8), rustM, g, V(0, 5.0, -2.6)); const boom = mesh(new THREE.CylinderGeometry(0.05, 0.06, 4, 6), rustM, g, V(0, 4.2, -4.0)); boom.rotation.x = 0.9;
  mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.4, 12), rustM, g, V(0, 5.3, 2.4));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; }
trawler(-7.5, -44, 0.5, 0.12, 0.9); trawler(X_F - 7, -104, 1.2, 0.15, 0.8); trawler(X_F + 14, -118, -0.6, -0.1, 1.0); trawler(-9, -206, 0.9, 0.1, 0.9); // a lonely wreck on the dry bed (F) and near the 99 (E) trawler(8.5, -52, -0.4, -0.18, 1.0); trawler(-10, -60, -0.9, -0.08, 1.1); trawler(9, -66, 0.8, 0.22, 0.85); trawler(-18, -72, 0.2, 0.05, 1.2); trawler(20, -78, -0.2, -0.1, 1.15);

// ---------- the fields and the canals (F, at X_F): a river turned into straight canals, cotton rows, water sinking in furrows ----------
const fieldsG = new THREE.Group(); fieldsG.position.set(X_F, 0, 0); world.add(fieldsG);
const fieldTex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 81, ['#5a3e24', '#8a6a44', '#6a4a2e'], 6000, 2, 6);
  const fr = rng(84); for (let y = 0; y < h; y += 32) { const o = (fr() - 0.5) * 8; g.fillStyle = 'rgba(40,26,14,0.28)'; g.fillRect(0, y + o, w, 7); g.fillStyle = 'rgba(160,130,90,0.2)'; g.fillRect(0, y + 7 + o, w, 4); } }); /* р11: soft, irregular furrows — hard regular rows strobed (moiré) under a moving camera: 14 false cuts in the proxy */
const fieldM = texMat(tile(fieldTex, 6, 6), { bumpScale: 2.0, rough: 0.95 });
mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), fieldM, fieldsG, V(0, 0.06, -30), { cast: false }); /* р11: overlay planes ≥ 6 cm above the ground — 1 cm z-fought at 15–40 m (the field flickered sand/brown = false cuts) */
// cotton bushes: green crowns with white bolls (instanced), in rows
{ const bushGeo = new THREE.IcosahedronGeometry(0.28, 1), bushM = std(0x4a7a2e, { roughness: 0.8 }), bollGeo = new THREE.IcosahedronGeometry(0.07, 1), bollM = std(0xfcfcf8, { roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const N = 2600, im = new THREE.InstancedMesh(bushGeo, bushM, N), ib = new THREE.InstancedMesh(bollGeo, bollM, N * 3), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); const TR = rng(83); let b = 0;
  for (let i = 0; i < N; i++) { const row = i % 40, x = -40 + row * 2 + (TR() - 0.5) * 1.1, z = 8 - Math.floor(i / 40) * 1.1 + (TR() - 0.5) * 0.9; if (Math.abs(x - 1.5) < 1.6) { i; } const s = 0.8 + TR() * 0.5;
    m4.compose(V(x, 0.26 * s, z), q.setFromEuler(new THREE.Euler(0, TR() * 6, 0)), V(s, s * 0.85, s)); im.setMatrixAt(i, m4);
    for (let k = 0; k < 3; k++) { m4.compose(V(x + (TR() - 0.5) * 0.4 * s, 0.32 * s + TR() * 0.18, z + (TR() - 0.5) * 0.4 * s), q, V(1, 1, 1)); ib.setMatrixAt(b++, m4); } }
  im.castShadow = ib.castShadow = true; im.receiveShadow = true; fieldsG.add(im, ib); }
// the river (from +X) and the canals: water planes whose level we animate (the water sinks into the furrows)
const waterTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#3a86b0'; g.fillRect(0, 0, w, h); const r = rng(91); for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.3})`; g.lineWidth = 2 + r() * 3; const x = r() * w, y = r() * h, l = 20 + r() * 50; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } });
const waterM = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xffffff, roughness: 0.12, metalness: 0.1, envMapIntensity: 2.5 });
const riverM = waterM.clone(); riverM.map = tile(waterTex, 4, 30);
const river = mesh(new THREE.PlaneGeometry(6, 140).rotateX(-Math.PI / 2), riverM, fieldsG, V(30, 0.1, -40), { cast: false }); river.rotation.y = 0;
const canals = []; for (let k = 0; k < 6; k++) { const cm = waterM.clone(); cm.map = tile(waterTex, 30, 1); const c = mesh(new THREE.PlaneGeometry(60, 1.0).rotateX(-Math.PI / 2), cm, fieldsG, V(0, 0.11, 4 - k * 7), { cast: false }); canals.push(c);
  for (const sz of [-0.6, 0.6]) mesh(rbox(60, 0.18, 0.2, 0.05), std(0x9a8a6a, { roughness: 0.95 }), fieldsG, V(0, 0.12, 4 - k * 7 + sz)); } // concrete-lined canal banks
// the dry sea bed beyond the fields, with a lonely boat: where the water used to be
const bedF = mesh(new THREE.PlaneGeometry(200, 140).rotateX(-Math.PI / 2), saltM, fieldsG, V(0, 0.06, -160), { cast: false }); /* edge at z −90 = the field's edge: no overlap, no z-fight */

// ---------- the strait and the dam (G, H at X_D): the north sea (−Z) and the dry south (+Z), the channel between two capes ----------
const damG = new THREE.Group(); damG.position.set(X_D, 0, 0); world.add(damG);
mesh(new THREE.PlaneGeometry(400, 220).rotateX(-Math.PI / 2), saltM, damG, V(0, 0.06, 110), { cast: false }); // the dry south bed
const seaTex = canvasTex(1024, 1024, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a6a90'); gr.addColorStop(1, '#3a8ab0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(95);
  for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(255,255,255,${0.1 + r() * 0.35})`; g.lineWidth = 2 + r() * 3; const x = r() * w, y = r() * h, l = 14 + r() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke(); } });
const seaM = new THREE.MeshStandardMaterial({ map: tile(seaTex, 20, 20), roughness: 0.1, metalness: 0.15, envMapIntensity: 2.5 });
const sea = mesh(new THREE.PlaneGeometry(400, 400, 1, 1).rotateX(-Math.PI / 2), seaM, damG, V(0, -0.4, -200), { cast: false }); // its level rises in H
// the two capes of the strait (sand), and the channel between them at x −6…+6
for (const sx of [-1, 1]) { const cape = dune(X_D + sx * 40, 0, 32, 10, 2.2, 0); }
// the dam: the laid ship in the middle (a second ship model, turned across), sandbags, a long earth dam to both horizons
const damLine = new THREE.Group(); damG.add(damLine);
const bagGeo = new THREE.SphereGeometry(0.32, 10, 6); bagGeo.scale(1.3, 0.55, 0.8); const bagM = std(0xc8a870, { roughness: 0.95 });
const bags = new THREE.InstancedMesh(bagGeo, bagM, 1400); { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); const TR = rng(97); let i = 0;
  for (let x = -150; x <= 150 && i < 1400; x += 0.75) for (let row = 0; row < 4 && i < 1400; row++) { if (Math.abs(x) < 5.2) continue; const y = 0.18 + row * 0.32, z = (row % 2) * 0.1 + (TR() - 0.5) * 0.08;
    m4.compose(V(x + (row % 2) * 0.37, y, z), q.setFromEuler(new THREE.Euler(0, (TR() - 0.5) * 0.3, (TR() - 0.5) * 0.15)), V(1, 1, 1)); bags.setMatrixAt(i++, m4); } bags.count = i; }
bags.castShadow = bags.receiveShadow = true; damLine.add(bags);
const damEarth = mesh(new THREE.BoxGeometry(300, 1.2, 4).translate(0, 0.6, 1.6), sandM, damLine, V(0, 0, 0)); // the earth behind the bags (south side)
// the second ship (laid across the channel): built as a clone of the hull + rails + masts
const shipLaid = ship.clone(true); damG.add(shipLaid); shipLaid.rotation.y = Math.PI / 2; shipLaid.position.set(0, -0.9, 0.2);
// the 13 km sign on the dam
const sign13 = new THREE.Group(); sign13.position.set(9, 1.2, -0.4); damG.add(sign13); mesh(rbox(0.1, 1.6, 0.1, 0.02), railM, sign13, V(0, 0.8, 0));
const sign13Face = mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#c8282e'; rr(g, 6, 6, w - 12, h - 12, 22); g.fill(); g.lineWidth = 12; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, 'ДАМБА 13 КМ', w - 60, 900, 110); g.fillText('ДАМБА 13 КМ', w / 2, h / 2 + 36); }), roughness: 0.5 }), sign13, V(0, 1.6, 0.07));
// fish (cards), jumping in H
function drawFish(o = {}) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.lineJoin = 'round';
  g.translate(128, 128); g.rotate(o.r || 0); g.fillStyle = o.c || '#8ab8d0'; g.beginPath(); g.ellipse(0, 0, 80, 40, 0, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#2a1d17'; g.stroke();
  g.beginPath(); g.moveTo(-70, 0); g.lineTo(-118, -36); g.lineTo(-118, 36); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(10, -14, 40, 10, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(46, -8, 12, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(49, -8, 6, 0, 7); g.fill(); return c; }

// ---------- sky + sandstorm ----------
const skyDawn = paintSky2('#5a86c0', '#e8b890', '#f4c890', '#f8dcb0', '#fff0e0', '#d89a80', 7, 18);
const skyDay = paintSky('#3a7ac8', '#8ac0e8', '#e8e0c8', '#ffffff', '#c8d4e4', 8, 14);
const skyStorm = paintSky('#8a6a4a', '#b8946a', '#c8a478', '#d8b890', '#9a7a58', 9, 30);
const skyDusk = paintSky2('#2a3a6a', '#c86a5a', '#f0a060', '#f8c888', '#f8d0b0', '#a05a6a', 10, 16);
[skyDawn, skyDay, skyStorm, skyDusk].forEach(t => { t.mapping = THREE.EquirectangularReflectionMapping; });
const dustTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(230,200,150,0.9)'); gr.addColorStop(1, 'rgba(230,200,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const stormGeo = new THREE.BufferGeometry(); { const N = 9000, p = new Float32Array(N * 3); const TR = rng(99); for (let i = 0; i < N; i++) { p[i * 3] = (TR() - 0.5) * 60; p[i * 3 + 1] = TR() * 12; p[i * 3 + 2] = (TR() - 0.5) * 60; } stormGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
const storm = new THREE.Points(stormGeo, new THREE.PointsMaterial({ map: dustTex, size: 0.5, transparent: true, depthWrite: false, color: 0xd8b888, opacity: 0.8 })); world.add(storm); storm.visible = false;

// ---------- glints: quartz and salt crystals in the sand catch the sun (HDR specks — STYLE §4 highlights ≥ 0.9 %) ----------
const glintM = new THREE.MeshBasicMaterial({ color: new THREE.Color(18, 18, 17) });
function glitter(cx, cz, wx, wz, N, seed, parent = world, r0 = 0.012, y0 = 0.012) { const geo = new THREE.OctahedronGeometry(r0, 0), im = new THREE.InstancedMesh(geo, glintM, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); const TR = rng(seed);
  for (let i = 0; i < N; i++) { const s = 0.6 + TR() * 1.4; m4.compose(V(cx + (TR() - 0.5) * wx, y0, cz + (TR() - 0.5) * wz), q, V(s, s * 0.4, s)); im.setMatrixAt(i, m4); } im.castShadow = false; im.userData.card = true; parent.add(im); return im; }
glitter(0, -100, 50, 260, 7000, 501, world, 0.014); glitter(X_F, -100, 60, 80, 2500, 502, world, 0.014, 0.07); glitter(X_D, 30, 80, 60, 3000, 503, world, 0.014, 0.07); /* р11: «snow» from 40 000 haloed specks — the highlight must come from things that really shine */ /* р11: sparse and tiny — 130 000 big specks read as sequins, not sand */
// the ship's brass and gold catch the sun: a thin HDR line on the gold stripe and the wheel hub
const goldGlint = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.6, 2.2) });
for (const sx of [-1, 1]) { const gl = mesh(new THREE.BoxGeometry(0.012, 0.012, 6.6), goldGlint, ship, V(sx * 1.38, DECK + 0.97, 0.6), { cast: false, receive: false }); gl.userData.card = true; }

// sun-glitter on water (the sea in G/H, the river and canals in F): HDR specks riding the surface — the natural highlight of a sunny film
const seaGlit = glitter(0, -40, 160, 80, 9000, 504, sea, 0.08, 0.0); seaGlit.rotation.x = 0; seaGlit.position.set(0, 0.02, 160);
const canalGlit = glitter(0, -14, 60, 40, 3000, 505, fieldsG, 0.03, 0.12);
// the sun itself: an HDR disc far along the key light, visible when a shot looks toward it
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(19, 44), new THREE.MeshBasicMaterial({ color: new THREE.Color(20, 19, 17), fog: false })); sunDisc.userData.card = true; scene.add(sunDisc);

// ======================= CAST =======================
// [р10] physical contact: every standing card stands ON a surface — its parent group sits at that surface's height
const deckG = new THREE.Group(); deckG.position.set(0, DECK, 0); ship.add(deckG);          // the main deck
const sternG = new THREE.Group(); sternG.position.set(0, DECK + 0.505, 0); ship.add(sternG); // the raised stern deck (wheel)
const damTop = new THREE.Group(); damTop.position.set(0, 1.2, 0); damG.add(damTop);         // the top of the finished dam
const boroda = new Card(BORODA, deckG); boroda.scale0 = 0.74;
const crew = PIRATES.map(o => { const c = new Card(o, deckG); c.scale0 = 0.7; return c; });
const parrotFn = o => drawParrot(o.pose || 0, o.beak || 0);
const parrot = new Item(parrotFn, 0.34, 0.34, world, V(0, 0, 0), { pose: 0, beak: 0 });
const fish = [0, 1, 2, 3].map(i => new Item(drawFish, 0.6, 0.6, damG, V(0, 0, 0), { c: ['#8ab8d0', '#c8a050', '#9ac890', '#d88a6a'][i] }));
const NAMES = new Map([[boroda, 'Борода'], ...crew.map((c, i) => [c, 'матрос ' + (i + 1)])]);
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16, card: c });
const BH = () => headOf(boroda)();
// [р10] acting tracks: one emotional line per character, changes under a blink, holds ≥ 30 frames (STYLE §2.6)
boroda.track = [[0, 'sleepy'], [CUE.WAKE + 14, 'smile'], [CUE.NOSEA - 2, 'shock', 1], [CUE.SEE + 40, 'worried'], [CUE.KM100 - 4, 'sad'],
  [CUE.LAUGH + 6, 'grumpy'], [CUE.BUT - 2, 'determined', 0.7], [CUE.HAUL - 4, 'strain'], [CUE.GRAVE + 4, 'worried'], [CUE.STORM + 6, 'terror', 0.8], [CUE.FLEE + 8, 'sad'],
  [CUE.ALONE + 6, 'strain'], [CUE.NINETYNINE - 4, 'determined'], [CUE.WHERE + 2, 'worried'], [CUE.DRANK - 2, 'shock', 0.7], [CUE.IRRIG - 6, 'sad'],
  [CUE.THEN + 4, 'smug', 0.6], [CUE.LAY - 2, 'determined'], [CUE.CREWBACK + 8, 'happy', 0.8], [CUE.RISE + 4, 'joy', 0.7], [CUE.FIRST - 6, 'smug'], [CUE.LOOT - 4, 'happy', 0.6]];
const crewTrack = (k) => [[0, 'smile'], [CUE.LAUGH - 4 + k * 5, 'happy', 0.8], [CUE.BUT + 6 + k * 4, 'smug'], [CUE.HAUL - 2 + k * 3, 'strain'],
  [CUE.STORM + 10 + k * 6, 'terror', 0.8], [CUE.CREWBACK - 10 + k * 5, 'determined'], [CUE.RISE + 8 + k * 6, 'joy', 0.7]];
crew.forEach((c, k) => (c.track = crewTrack(k)));
// a living catchlight on dot eyes (STYLE §4 р8)
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen', 'grumpy']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.003; m.userData.card = true; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral') && !(c === crew[1]); };

// ---------- ropes: from each hauler's hands to the bowsprit (rebuilt as stretched cylinders every frame) ----------
const ropeUnit = new THREE.CylinderGeometry(0.018, 0.018, 1, 6); ropeUnit.translate(0, 0.5, 0);
const ropes = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(ropeUnit, ropeM); m.castShadow = true; world.add(m); m.visible = false; return m; });
function stretch(m, a, b, sag = 0) { const d = b.clone().sub(a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.visible = true; }
const handOf = (c) => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(400, 420).clone()); };
const bowTip = () => { ship.updateWorldMatrix(true, true); return ship.localToWorld(V(0, DECK + 1.2, -6.6)); };

// ======================= LIGHTS =======================
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x9a7a50, 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe2b0, 3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03;
Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.5, far: 120 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xffd0a0, 0); scene.add(fill, fill.target);
const lampL = new THREE.PointLight(0xffb060, 0, 5, 1.6); lantern.add(lampL);
const faceL = new THREE.PointLight(0xffc890, 0, 1.4, 2); scene.add(faceL); // a soft warm face light when the sky light reads cold (STYLE §4 р11)
const allLights = [hemi, key, fill, lampL, faceL];
// moods: the world's day — dawn (A), day (B, C, D, F), storm, dusk (E), golden (G, H)
function applyMood(m, focus) {
  allLights.forEach(L => (L.intensity = 0)); scene.fog = null; grade.uniforms.warm.value = 0.9; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0; storm.visible = false;
  const F = focus || V(0, 0, 0); key.target.position.copy(F);
  const sun = (dir, col, k) => { key.color.set(col); key.intensity = k; key.position.copy(F).add(dir.clone().normalize().multiplyScalar(40)); };
  if (m === 'dawn') { scene.background = skyDawn; scene.environmentIntensity = 0.45; hemi.color.set(0xf0d0b8); hemi.groundColor.set(0xa07850); hemi.intensity = 1.0; sun(V(8, 4, -6), 0xffc890, 3.6);
    fill.color.set(0x9ab8e0); fill.intensity = 0.5; fill.position.copy(F).add(V(-10, 6, 8)); renderer.toneMappingExposure = 0.6; scene.fog = new THREE.Fog(0xf0caa0, 40, 220); lampL.intensity = 2.5; }
  if (m === 'day') { scene.background = skyDay; scene.environmentIntensity = 0.5; hemi.color.set(0xd0e4f8); hemi.groundColor.set(0xb08a58); hemi.intensity = 1.05; sun(V(6, 10, 4), 0xfff0d8, 2.9);
    fill.color.set(0xffd8b0); fill.intensity = 0.4; fill.position.copy(F).add(V(-6, 3, -6)); renderer.toneMappingExposure = 0.53; scene.fog = new THREE.Fog(0xe8dcc0, 60, 300); }
  if (m === 'storm') { scene.background = skyStorm; scene.environmentIntensity = 0.35; hemi.color.set(0xd8b890); hemi.groundColor.set(0x8a6a48); hemi.intensity = 1.2; sun(V(4, 9, 2), 0xffd8a0, 1.6);
    renderer.toneMappingExposure = 0.66; scene.fog = new THREE.Fog(0xb8946a, 6, 46); storm.visible = true; grade.uniforms.warm.value = 1.1; }
  if (m === 'dusk') { scene.background = skyDusk; scene.environmentIntensity = 0.4; hemi.color.set(0xb0a0c8); hemi.groundColor.set(0xa06a48); hemi.intensity = 0.9; sun(V(-10, 3, -4), 0xff9a58, 3.3);
    fill.color.set(0x8aa0d8); fill.intensity = 0.5; fill.position.copy(F).add(V(8, 5, 6)); renderer.toneMappingExposure = 0.63; scene.fog = new THREE.Fog(0xd89a78, 40, 200); }
  if (m === 'golden') { scene.background = skyDusk; scene.environmentIntensity = 0.5; hemi.color.set(0xf0d8c0); hemi.groundColor.set(0xa88050); hemi.intensity = 1.0; sun(V(-8, 5, 6), 0xffc078, 3.6);
    fill.color.set(0xa8c0e8); fill.intensity = 0.45; fill.position.copy(F).add(V(8, 5, -6)); renderer.toneMappingExposure = 0.7; scene.fog = new THREE.Fog(0xe8b890, 60, 260); }
  const ext = 'ABCE'.includes(m === 'dawn' ? 'A' : '') || ['dawn'].includes(m) ? 6 : 14; Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); /* р11: a tight shadow box for close shots — 28 m on 2048 px stair-stepped the deck */
  hemi.intensity *= 1.06; /* р11: lift the shadows — crush 3.5 % after the exposure cut */
  sunDisc.visible = false;
  key.target.updateMatrixWorld(); fill.target.updateMatrixWorld(); key.shadow.camera.updateProjectionMatrix();
}
const MOOD = id => id[0] === 'A' ? 'dawn' : id === 'D_storm' ? 'storm' : id[0] === 'E' ? 'dusk' : id[0] === 'G' || id[0] === 'H' ? 'golden' : 'day';

// ======================= CAMERA (eye level or above; STYLE §5.1) =======================
let rollAmp = 0.018;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0006 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); }
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const W_ = (g, v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); }; // local → world

// ---------- placement helpers ----------
const CAP_DECK = V(0.6, 0, 0.3);
function shipAt(x, z, rotY = 0, y = 0) { ship.position.set(x, y, z); ship.rotation.set(0, rotY, 0); ship.visible = true; ship.updateWorldMatrix(true, true); }
function onShoulder(c, side = 1) { const p = W_(c.mesh, px2local(256 + side * 120, 400)); parrot.group.position.copy(p); parrot.group.visible = true; parrot.group.scale.setScalar(c.group.scale.x / 0.74); }
function walk(c, n, ph = 0) { c.set({ legs: ((n + ph) >> 3) % 2 ? 'walk' : 'stand' }); c.mesh.position.y = 0.012 * Math.abs(Math.sin((n + ph) * Math.PI / 8)); }
function haulers(n, pull, list) { // the haulers walk on the sand ahead of the bow, leaning into the ropes
  const b = bowTip(); list.forEach((c, i) => { const p = c.p; c.c.at(p.x, 0, p.z); c.c.set({ arms: 'haul' }); walk(c.c, n, i * 3); c.c.tilt = -0.12 - 0.03 * Math.sin((n + i * 5) * 0.4) * pull; stretch(ropes[i], handOf(c.c), b); }); }

// ======================= SHOTS =======================
let qpop = 0, focusBoards = [], named = [];
const cornersOf = (obj, hw, hh, z = 0.01) => [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => obj.localToWorld(V(x, y, z)));
const CHART_BOARD = { name: 'написи карти', corners: () => [V(-0.44, 0.86, -0.36), V(0.44, 0.86, -0.36), V(0.44, 0.86, 0.34), V(-0.44, 0.86, 0.34)].map(v => W_(tableG, v)) }; // the labels' zone (the paper may run past the frame)
const ROAD = (n) => -(n - 579) * 0.24; // the ship's z while hauled (D)
function setupShot(id, n, t) {
  cards.forEach(c => { c.reset(); if (c.group.parent !== deckG) { c.group.removeFromParent(); deckG.add(c.group); } }); items.forEach(i => i.reset()); parrot.group.visible = false; fish.forEach(f => (f.group.visible = false)); ropes.forEach(r => (r.visible = false));
  rollAmp = 0.018; qpop = 0; focusBoards = []; named = []; bloom.strength = 0.4; bloom.radius = 0.45; bloom.threshold = 5.0; /* р11: a sunny desert — the glints get a halo (highlights are measured as near-white areas) */ faceL.intensity = 0;
  shipAt(0, 0); sails.forEach(s => (s.visible = true)); drawChart(0); wrecks.visible = true; bags.count = 0; damEarth.visible = false; sea.position.y = 0.1; sign13.visible = false;
  canals.forEach(c => (c.position.y = 0.11, c.visible = true));
  let focus = V(0, 2, 0);
  switch (id) {
    // ---------------- A: dawn, the captain wakes on deck — sand instead of sea ----------------
    case 'A_wake': { boroda.at(CAP_DECK.x, 0, CAP_DECK.z).set({ arms: n < CUE.WAKE + 6 ? 'down' : n < 52 ? 'stretch' : 'down' }); onShoulder(boroda, -1); named = [{ c: boroda, f0: 10, f1: 30 }];
      crew[0].at(-0.6, 0, -0.4).set({ expr: 'sleep' }); crew[0].lie = 1; crew[0].mesh.position.y = 0.02; // a sailor still asleep on the deck
      keyed(n, [[0, W_(deckG, V(1.05, 1.7, 2.1)), BH().add(V(0, -0.12, 0)), 46], [58, W_(deckG, V(0.75, 1.85, 1.75)), BH().add(V(0, -0.15, 0)), 48]]); focus = W_(deckG, CAP_DECK); break; }
    case 'A_rail': { boroda.at(1.0, 0, -1.4).set({ arms: 'down' }); boroda.tilt = 0.18 * smooth((n - 62) / 18); onShoulder(boroda, -1);
      keyed(n, [[59, W_(deckG, V(-0.1, 1.95, -0.2)), W_(deckG, V(1.6, 0.6, -2.2)), 50], [98, W_(deckG, V(0.2, 2.2, -0.55)), W_(world, V(3.2, 0, -3.6)), 52]]); focus = W_(deckG, V(1, 0, -1.4)); break; }
    case 'A_reveal': { boroda.at(1.0, 0, -1.4).set({ arms: 'down' }); boroda.tilt = 0.18; onShoulder(boroda, -1);
      keyed(n, [[99, W_(deckG, V(0.9, 2.3, 0.9)), W_(deckG, V(1.1, 1.1, -1.4)), 48], [132, V(9, 7.5, 12), V(0, 2.6, -1.0), 50]]); focus = V(0, 1, 0); break; }
    // ---------------- B: the chart — 4th lake, the shore runs 100 km in 40 years ----------------
    case 'B_map': case 'B_shore': {
      const k = smooth((n - CUE.SHORE) / 36) * 0.78; drawChart(k, n >= CUE.KM100 ? 3 : n >= CUE.FORTY ? 2 : n >= CUE.FOURTH ? 1 : 0);
      boroda.at(0.15, 0, -0.95).set({ arms: 'point' }); onShoulder(boroda, 1); focusBoards = [CHART_BOARD]; sails[2].visible = sails[3].visible = false; /* р11: the camera over the chart sits in the rear sail's plane */
      const T = W_(tableG, V(0, 0.86, 0));
      if (id === 'B_map') keyed(n, [[133, W_(tableG, V(-0.25, 2.9, 1.3)), T.clone().add(V(-0.03, 0, 0.02)), 50], [252, W_(tableG, V(0.05, 2.75, 1.45)), T.clone().add(V(-0.03, 0, 0.03)), 50]], 0.5);
      else keyed(n, [[253, W_(tableG, V(0.0, 3.0, 1.2)), T.clone().add(V(-0.02, 0, 0.04)), 50], [350, W_(tableG, V(0.08, 2.85, 1.2)), T.clone().add(V(0.0, 0, 0.04)), 50]], 0.5);
      focus = T; break; }
    // ---------------- C: the crew laughs; the captain at the wheel ----------------
    case 'C_laugh': { const laughing = n >= CUE.LAUGH - 4;
      [[-0.45, -0.7], [0.35, -1.0], [0.95, -0.35], [-0.2, -1.2]].forEach(([x, z], i) => { crew[i].at(x, 0, z).set({ arms: laughing && i !== 2 ? 'laugh' : 'down', talk: i === 0 ? talk(n, n >= CUE.PIRAT && n < 465) : 0 }); crew[i].mesh.position.y = laughing ? 0.015 * Math.abs(Math.sin((n + i * 4) * 0.6)) : 0; });
      boroda.at(-1.0, 0, 0.0).set({ arms: 'hips' }); onShoulder(boroda, -1); named = [];
      keyed(n, [[351, W_(deckG, V(0.8, 1.8, 2.2)), W_(deckG, V(0.15, 1.1, -0.7)), 54], [425, W_(deckG, V(0.3, 1.85, 1.9)), W_(deckG, V(-0.1, 1.15, -0.8)), 52], [469, W_(deckG, V(0.1, 1.85, 1.3)), BH().add(V(0, -0.12, 0)), 46]]);
      focus = W_(deckG, V(0, 0, -1.5)); break; }
    case 'C_wheel': { boroda.group.removeFromParent(); sternG.add(boroda.group); boroda.at(0.05, 0, 3.15).set({ arms: 'wheel', talk: talk(n, n >= CUE.NOTLEAVE && n < 575) }); onShoulder(boroda, -1);
      named = [{ c: boroda, f0: 470, f1: 500 }]; wheelG.rotation.z = 0.15 * Math.sin(n * 0.05);
      keyed(n, [[470, W_(deckG, V(1.7, 2.45, 2.95)), BH().add(V(0, -0.12, 0)), 46], [578, W_(deckG, V(1.45, 2.4, 2.7)), BH().add(V(0, -0.08, 0)), 42]]); focus = W_(sternG, V(0, 0, 3.1)); break; }
    // ---------------- D: hauling across the desert; the graveyard; the storm ----------------
    case 'D_haul': case 'D_grave': case 'D_storm': { const z = ROAD(n); shipAt(0, z); sails.forEach(s => (s.visible = id !== 'D_storm' || n < CUE.ROPE));
      const H = [boroda, ...crew].map((c, i) => ({ c, p: V(-1.6 + i * 0.8, 0, z - 10.5 - (i % 2) * 0.9) }));
      const fled = id === 'D_storm' && n >= CUE.FLEE; const team = fled ? H.slice(0, 1) : H;
      for (const c of [boroda, ...crew]) { c.group.removeFromParent(); world.add(c.group); }
      haulers(n, 1, team); onShoulder(boroda, -1); named = [];
      if (id === 'D_storm' && n >= CUE.ROPE && n < CUE.ROPE + 40) { ropes[3].visible = false; } // a rope snaps
      if (fled) H.slice(1).forEach((h, i) => { const d = (n - CUE.FLEE) * 0.09; h.c.at(h.p.x + 2 + i * 0.5 + d * (i % 2 ? 1 : -0.4), 0, h.p.z + 3 + d * 1.4).set({ arms: 'up' }); walk(h.c, n * 2, i * 4); h.c.flip = i % 2 === 0; });
      if (id === 'D_haul') keyed(n, [[579, V(8, 5, z + 5), V(0, 1.8, z - 6), 52], [640, V(5.5, 4.3, z - 4), V(-0.2, 1.0, z - 10.5), 50], [690, V(6.0, 3.6, z - 17), V(-0.3, 1.3, z - 10), 52]]);
      if (id === 'D_grave') keyed(n, [[691, V(6.0, 3.6, z - 17), V(-0.3, 1.3, z - 10), 52], [745, V(3.5, 5.5, z - 12), V(-7.5, 2.6, -46), 56], [799, V(-4.5, 4.6, z - 21), V(0.6, 1.5, z - 10), 54]]);
      if (id === 'D_storm') { keyed(n, [[800, V(-4.5, 4.6, z - 21), V(0.6, 1.5, z - 10), 54], [862, V(2.8, 2.8, z - 15.5), BH().add(V(0, -0.1, 0)), 48], [897, V(3.6, 3.2, z - 13), V(0.5, 1.3, z - 10), 52]]);
        storm.position.set(camera.position.x, 0, camera.position.z); const pa = stormGeo.attributes.position; storm.rotation.y = n * 0.02; }
      if (id === 'D_haul') posts.forEach(p => (p.g.visible = true));
      named = id === 'D_haul' ? [] : []; focus = V(0, 1, z - 6); break; }
    // ---------------- E: alone at dusk — post 99, the parrot counts ----------------
    case 'E_alone': { const z = -190 - (n - 898) * 0.06; shipAt(0, z); for (const c of [boroda]) { c.group.removeFromParent(); world.add(c.group); }
      haulers(n, 1.4, [{ c: boroda, p: V(-0.2, 0, z - 10.5) }]); onShoulder(boroda, -1); parrot.set({ beak: n >= CUE.NINETYNINE && n < 1012 ? (((n >> 2) % 2) ? 1 : 0) : 0, pose: n >= CUE.NINETYNINE ? 1 : 0 });
      named = [{ c: boroda, f0: 898, f1: 925 }]; focusBoards = n > 960 && n < 990 ? [{ name: 'стовпчик 99', corners: () => cornersOf(post99.children[1], 0.21, 0.315) }] : [];
      keyed(n, [[898, V(-4.5, 3.0, z - 7.5), BH().add(V(0, -0.2, 0)), 50], [960, V(-2.6, 2.6, z - 14.5), BH().add(V(0, -0.15, 0)), 48], [1015, V(1.6, 2.6, z - 14.5), V(0.6, 1.0, z - 10.2), 48]]);
      focus = V(0, 1, z - 10); break; }
    // ---------------- F: the dry bed → the fields → irrigation ----------------
    case 'F_bed': { const P = V(X_F + 2, 0, -92); shipAt(X_F + 10, -112, 0.4); boroda.group.removeFromParent(); world.add(boroda.group); boroda.at(P.x, 0, P.z).set({ arms: 'shrug' }); onShoulder(boroda, -1);
      qpop = smooth((n - CUE.WHERE - 4) / 8) * (1 - smooth((n - 1074) / 4));
      keyed(n, [[1016, V(X_F + 4.2, 2.6, -88.5), BH().add(V(0, -0.2, 0)), 50], [1060, V(X_F + 3.4, 3.6, -86.5), BH().add(V(0.3, -0.3, 0)), 52], [1077, V(X_F + 3.2, 5.5, -84), V(X_F + 4.5, 0, -62), 52]]); /* р11: a crane up from the captain to the fields — the 47 m glide read as a cut */ focus = P; break; }
    case 'F_fields': { ship.visible = false; const flow = (n - 1078) * 0.0008; riverM.map.offset.y = flow * 3; canals.forEach(c => (c.material.map.offset.x = -flow));
      keyed(n, [[1078, V(X_F + 3.2, 5.6, -84), V(X_F + 4.5, 0, -62), 52], [1150, V(X_F + 8, 14, -55), V(X_F + 9, 0, -14), 52], [1233, V(X_F + 16, 10, -30), V(X_F + 12, 0.3, -2), 50]]); /* [р11] a slow drift: fast flights over regular furrows read as cuts (proxy: 8 false cuts) */ focus = V(X_F, 0, -10); break; }
    case 'F_irrig': { ship.visible = false; const sink = smooth((n - CUE.WATER) / 50); canals[0].position.y = 0.11 - 0.3 * sink; const flow = (n - 1078) * 0.0008; canals.forEach(c => (c.material.map.offset.x = -flow));
      keyed(n, [[1234, V(X_F + 3, 2.4, 9.8), V(X_F + 1, 0.3, 4.8), 46], [1355, V(X_F + 1.6, 2.0, 8.4), V(X_F - 0.4, 0.1, 4.1), 44]]); focus = V(X_F, 0, 4); break; }
    // ---------------- G: the theft — the ship laid across the strait; the crew returns; the 13 km dam ----------------
    case 'G_sly': { shipAt(X_D, 12, 0); boroda.group.removeFromParent(); world.add(boroda.group); boroda.at(X_D + 2.4, 0, 3.0).set({ arms: n >= CUE.STEAL - 6 ? 'hips' : 'down' }); onShoulder(boroda, -1);
      keyed(n, [[1356, V(X_D + 4.6, 2.5, 6.8), BH().add(V(-0.3, -0.15, 0)), 48], [1456, V(X_D + 3.4, 2.2, 5.2), BH().add(V(0, -0.1, 0)), 40]]); focus = V(X_D + 2, 0, 3); break; }
    case 'G_lay': { const r = smooth((n - CUE.LAY) / 40); shipAt(X_D, lerp(9, 0.2, r), r * Math.PI / 2, -0.9 * r); boroda.group.removeFromParent(); world.add(boroda.group);
      boroda.at(X_D + 7.5, 0, 3.4).set({ arms: 'point' }); onShoulder(boroda, -1);
      keyed(n, [[1457, V(X_D + 14, 9, 16), V(X_D, 1, 2), 50], [1535, V(X_D + 12, 7.5, 13), V(X_D + 1, 1, 0), 48]]); focus = V(X_D, 0, 2); break; }
    case 'G_crew': case 'G_dam': { shipAt(X_D, 0.2, Math.PI / 2, -0.9); const built = smooth((n - CUE.BUILD + 30) / 120); bags.count = Math.round(1400 * built); damEarth.visible = built > 0.3; damEarth.scale.set(built, 1, 1);
      boroda.group.removeFromParent(); world.add(boroda.group); boroda.at(X_D + 7.5, 0, 3.4).set({ arms: 'hips' }); onShoulder(boroda, -1);
      crew.forEach((c, i) => { c.group.removeFromParent(); world.add(c.group); const d = (n - CUE.CREWBACK) * 0.04; c.at(X_D + 9 + i * 1.3 - Math.min(d, 2), 0, 6 + i * 0.7 - Math.min(d, 2.4)).set({ arms: 'sack' }); walk(c, n, i * 3); });
      if (id === 'G_crew') keyed(n, [[1536, V(X_D + 13.5, 4.2, 11.5), V(X_D + 8.5, 0.9, 3.5), 50], [1612, V(X_D + 12.5, 4.6, 10), V(X_D + 6.5, 0.9, 2.0), 50]]);
      else { sign13.visible = true; focusBoards = [{ name: 'ДАМБА 13 КМ', corners: () => cornersOf(sign13Face, 0.7, 0.35) }];
        keyed(n, [[1613, V(X_D + 13, 5.5, 9), V(X_D + 9, 2.2, -0.4), 50], [1659, V(X_D + 16, 14, 18), V(X_D + 4, 1.0, -1), 54]]); }
      focus = V(X_D + 6, 0, 2); break; }
    // ---------------- H: the sea comes back ----------------
    case 'H_rise': case 'H_hold': case 'H_end': { shipAt(X_D, 0.2, Math.PI / 2, -0.9); bags.count = 1400; damEarth.visible = true; sign13.visible = true;
      const lvl = 0.1 + 0.8 * smooth((n - CUE.RISE + 10) / 90); sea.position.y = lvl;
      fish.forEach((f, i) => { const t0 = CUE.FISH - 8 + i * 9, u = (n - t0) / 22; if (u > 0 && u < 1) { f.group.visible = true; f.group.position.set(-3 + i * 2.4, lvl + Math.sin(Math.PI * u) * 1.1, -3 - i * 1.2); f.set({ r: lerp(-0.8, 0.8, u) }); } });
      boroda.group.removeFromParent(); damTop.add(boroda.group); boroda.at(6.2, 0, 1.4).set({ arms: n >= CUE.FIRST ? 'hips' : 'up' }); onShoulder(boroda, -1);
      crew.forEach((c, i) => { c.group.removeFromParent(); damTop.add(c.group); c.at(8 + i * 0.9, 0, 1.7 + (i % 2) * 0.3).set({ arms: 'up' }); c.mesh.position.y = 0.02 * Math.abs(Math.sin((n + i * 6) * 0.3)); });
      named = id === 'H_end' ? [] : [];
      if (id === 'H_rise') keyed(n, [[1660, V(X_D + 3, 2.4, 5.0), V(X_D - 1, 0.6, -4), 50], [1735, V(X_D + 4, 3.2, 6.5), V(X_D, 0.9, -3), 52]]);
      if (id === 'H_hold') keyed(n, [[1736, V(X_D + 9, 5.5, 9), V(X_D, 1.6, -0.5), 50], [1845, V(X_D - 6, 6, 8), V(X_D, 2.2, -0.5), 50]]);
      if (id === 'H_end') { keyed(n, [[1846, V(X_D + 9.5, 3.6, 5.2), BH().add(V(0, -0.15, 0)), 46], [1944, V(X_D + 11.5, 4.6, 7.6), BH().add(V(-0.6, -0.4, 0)), 54]]); }
      focus = V(X_D + 3, 1, 0); break; }
  }
  applyMood(MOOD(id), focus); if ('ABC'.includes(id[0]) || id === 'G_sly' || id === 'H_end' || id === 'F_bed') { Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); key.shadow.camera.updateProjectionMatrix(); }
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); });
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays ----------
function overlays(ctx, id, n) {
  if (qpop > 0) { const s = 0.6 + 0.4 * qpop + Math.sin(n * 0.4) * 0.03; ctx.save(); ctx.translate(W * 0.76, H * 0.2); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.14}px Inter`; ctx.lineWidth = H * 0.012;
    ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 0); ctx.restore(); }
}

// ---------- living camera (STYLE §5.6) ----------
const TAKE_CUTS = new Set(TAKE_STARTS);
const SUN_SHOTS = new Map([['A_reveal', 0.18], ['C_laugh', 0.22], ['C_wheel', -0.22], ['D_haul', -0.15], ['D_grave', -0.18], ['E_alone', 0.2], ['F_bed', 0.2], ['G_lay', -0.2], ['G_dam', 0.18], ['H_hold', -0.2], ['H_rise', -0.2]]); /* lateral offset of the sun in the view */
const GLIDE = 20, LONG_GLIDE = { A_reveal: 20 }; /* р11: a 50 m travel in 20 frames reads as a cut — the glide length follows the distance */
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { camera.position.x += 0.008 * Math.sin(n * 0.031) + 0.003 * Math.sin(n * 0.083 + 1.3); camera.position.y += 0.005 * Math.sin(n * 0.027 + 0.7) + 0.0025 * Math.sin(n * 0.071); }
let gliding = false;
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(LONG_GLIDE[s.id] || GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0)); gliding = !!from;
  if (from) { const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const lift = Math.min(0.25, from.p.distanceTo(to.p) * 0.2) * Math.sin(Math.PI * k2);
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y += lift;
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.rotateZ(0.026 * Math.sin(Math.PI * k2));
    camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
    cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); }); items.forEach(it => { if (it.group.visible) it.face(camera.position); }); }
  if (boroda.group.visible) { const h = BH(); faceL.position.copy(h).add(camera.position.clone().sub(h).normalize().multiplyScalar(0.45)).add(V(0.1, 0.1, 0)); faceL.color.set(s.id === 'F_bed' ? 0xff9440 : 0xffc890); /* р12: on the white salt bed the face needs warmth, not more light (1.5 bleached it to b 5) */ faceL.intensity = MOOD(s.id) === 'storm' ? 1.0 : s.id[0] === 'B' ? 1.4 : s.id === 'F_bed' ? 0.95 : 'DF'.includes(s.id[0]) ? 1.05 : 0.7; } /* р11: over the chart the captain is backlit by the sky — a stronger warm face light */
  // [р11] the sun stands in the sky of the wide desert shots (the brightest real thing there): placed in the upper part of the view
  if (SUN_SHOTS.has(s.id)) { const f = V(0, 0, -1).applyQuaternion(camera.quaternion); f.y = 0; f.normalize(); const r = V(-f.z, 0, f.x);
    sunDisc.position.copy(camera.position).add(f.multiplyScalar(400)).add(r.multiplyScalar(SUN_SHOTS.get(s.id) * 400)).add(V(0, 55, 0)); sunDisc.lookAt(camera.position); sunDisc.visible = true; } else sunDisc.visible = false;
  handheld(n);
  composer.render();
}

// ---------- frame guards (STYLE §14.3) ----------
const _v = new THREE.Vector3();
function toScreen(p) { _v.copy(p).project(camera); return { x: (_v.x + 1) / 2, y: (1 - _v.y) / 2, z: _v.z }; }
const SUB_BAND = { y0: 0.62, y1: 0.78, x0: 0.18, x1: 0.82 };
function visibleHeads() { return cards.filter(c => c.group.visible && c.group.parent.visible && NAMES.has(c)).map(H_); }
function guardFaces(n, heads, hasSub) { if (!hasSub) return;
  for (const h of heads) { const c = toScreen(h.pos()); if (c.z > 1 || c.x < 0 || c.x > 1) continue; const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr2 = Math.abs(c.y - e.y);
    if (rr2 < 0.03) continue;
    if (c.y + rr2 * 0.6 > SUB_BAND.y0 && c.y - rr2 * 0.6 < SUB_BAND.y1 && c.x > SUB_BAND.x0 && c.x < SUB_BAND.x1) console.warn(`GUARD face-under-sub f=${n} ${h.name} y=${c.y.toFixed(2)}`); } }
function guardBoards(n, boards) { for (const b of boards) { const cs = b.corners().map(toScreen); if (cs.every(c => c.z > 1)) continue;
  if (cs.some(c => c.x < 0.05 || c.x > 0.95 || c.y < 0.04 || c.y > 0.96)) console.warn(`GUARD board-cut f=${n} ${b.name} ` + cs.map(c => `(${c.x.toFixed(2)},${c.y.toFixed(2)})`).join(' ')); } }
function lab(r, g, b) { const f = c => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; }; const R = f(r), G = f(g), Bb = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * Bb) / 0.9505, Y = 0.2126 * R + 0.7152 * G + 0.0722 * Bb, Z = (0.0193 * R + 0.1192 * G + 0.9505 * Bb) / 1.089; const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]; }
function guardHeadTone(n, ctx) { for (const h of visibleHeads()) { if (h.card !== boroda) continue;
    const p = toScreen(h.pos()); if (p.z > 1 || p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95) continue;
    const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr = Math.abs(p.y - e.y) * H, ss = []; if (rr < 20) continue;
    for (let k = 0; k <= 4; k++) { const a = k * Math.PI / 4, px = ctx.getImageData(Math.round(p.x * W + Math.cos(a) * rr * 0.45) - 1, Math.round(p.y * H + Math.sin(a) * rr * 0.45) - 1, 3, 3).data; // skin only: cheeks (the beard is below the ring)
      let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const s = lab(r / 9, g / 9, b / 9); if (s[0] >= 30 && s[0] <= 92) ss.push(s[2]); }
    if (ss.length < 3) continue; ss.sort((a, b) => a - b); const Bb = ss[ss.length >> 1]; if (Bb < 8) console.warn(`GUARD head-cold f=${n} ${h.name} b=${Bb.toFixed(0)}`); } }
let _camPrev = null, _camStill = 0;
function guardCamMove(n, isCut) { const p = camera.position.clone(), q = V(0, 0, -1).applyQuaternion(camera.quaternion);
  if (_camPrev && !isCut && _camPrev.n === n - 1) { const dp = p.distanceTo(_camPrev.p), da = q.angleTo(_camPrev.q); _camStill = (dp < 0.0015 && da < 0.0006) ? _camStill + 1 : 0;
    if (_camStill === 36) console.warn(`GUARD cam-still f=${n}`); } else _camStill = 0;
  _camPrev = { p, q, n }; }
function guardNamed(n) { for (const k of named) { if (n < k.f0 || n > k.f1) continue; const c = toScreen(headOf(k.c)());
    if (c.z > 1 || c.x < 0.12 || c.x > 0.88 || c.y < 0.08 || c.y > 0.62) console.warn(`GUARD named-offscreen f=${n} ${NAMES.get(k.c)} (${c.x.toFixed(2)},${c.y.toFixed(2)})`); } }
// [р9/р11] guardCamClear: the camera is never inside the hull, a wreck or a dune, and never under the ground (every frame, glides included)
const _bx = new THREE.Box3();
function guardCamClear(n) { const p = camera.position; if (p.y < 0.3) console.warn(`GUARD cam-inside f=${n} ground y=${p.y.toFixed(2)}`);
  const solids = [['корпус', hull], ...wrecks.children.map((w, i) => ['траулер ' + i, w.children[0]])];
  for (const [name, m] of solids) { if (!m.visible || !m.parent.visible) continue; _bx.setFromObject(m); if (_bx.distanceToPoint(p) < 0.15) console.warn(`GUARD cam-inside f=${n} ${name} (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`); } }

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
  const s = shotAt(n);
  renderShot(s, n); octx.drawImage(renderer.domElement, 0, 0);
  guardHeadTone(n, octx); guardCamMove(n, TAKE_CUTS.has(s.id) && n === s.f0); guardExprPop(n); guardSeat(n); guardCamClear(n);
  overlays(octx, s.id, n);
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  const hasSub = subs && drawSub(n);
  if (!gliding) { guardFaces(n, visibleHeads(), hasSub); guardBoards(n, focusBoards); guardNamed(n); }
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
