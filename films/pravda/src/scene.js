// «Таблетка правди» — the scene. STYLE.md rev. 11: living camera (§5.6), frame guards (§14.3), eye level or above (§5.1), acting tracks (§2.6), physical contact (§2.5).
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
import { drawCharacter, drawBrain, CANDIDATE, RIVAL, REPORTER, STAFF, AUDIENCE } from './characters.js';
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



// ======================= «ТАБЛЕТКА ПРАВДИ»: THE BUILDING =======================
// One building, floor y = 0, ceiling CEIL. Rooms along X: the TV studio (0), the campaign HQ (X_HQ), the rival's office (X_RV),
// the debate stage (X_DB), the election-night hall (X_WN), the polling station (X_PL). Walls separate them; each room is its own set.
const CEIL = 4.6, X_HQ = 30, X_RV = 60, X_DB = 90, X_WN = 120, X_PL = 150;
const bld = new THREE.Group(); scene.add(bld);
const BR = rng(1414);
// ---------- shared materials ----------
const floorGloss = (base, seed) => texMat(canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); fbm(g, w, h, seed, ['rgba(255,255,255,0.4)', 'rgba(0,0,0,0.5)'], 4000, 1, 4);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }), { bumpScale: 0.4, rough: 0.22, extra: { envMapIntensity: 1.6 } });
const carpetM = texMat(tile(canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6a2a2e'; g.fillRect(0, 0, w, h); fbm(g, w, h, 71, ['#7a3236', '#4a1a1e', '#8a4246'], 9000, 1, 3);
  g.strokeStyle = 'rgba(230,190,110,0.35)'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.strokeRect(20 + i * 60, 20 + i * 60, w - 40 - i * 120, h - 40 - i * 120); } }), 6, 6), { bumpScale: 1.2, rough: 0.95 });
const wallTex = (base, stripe, seed) => canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); fbm(g, w, h, seed, ['rgba(255,255,255,0.2)', 'rgba(0,0,0,0.2)'], 6000, 2, 6);
  /* р13: panels with bevels, rivets and a skirting — flat walls gave 11 % detail */
  for (let y = 0; y < h - 80; y += 160) for (let x = 0; x < w; x += 128) { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, 116, 148); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; g.strokeRect(x + 10, y + 10, 108, 140);
    g.fillStyle = 'rgba(0,0,0,0.4)'; for (const [dx, dy] of [[14, 14], [114, 14], [14, 146], [114, 146]]) { g.beginPath(); g.arc(x + dx, y + dy, 3, 0, 7); g.fill(); } }
  if (stripe) { g.fillStyle = stripe; for (let x = 0; x < w; x += 128) g.fillRect(x + 60, 0, 6, h - 80); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, h - 80, w, 80); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, h - 82, w, 4); });
const ceilTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a9ea8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 99, ['rgba(255,255,255,0.3)', 'rgba(0,0,0,0.2)'], 5000, 1, 3);
  g.strokeStyle = '#5a5e66'; g.lineWidth = 6; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 900; i++) { g.fillRect((i * 37) % w, (i * 91) % h, 2, 2); } });
const metalM = std(0xc8ccd2, { metalness: 0.85, roughness: 0.22, envMapIntensity: 2.6 });
const blackM = std(0x3a3e48, { roughness: 0.35, metalness: 0.3 });
const woodDark = texMat(tile(woodTex('#7a4e2e', 81), 2, 2), { bumpScale: 1.2, rough: 0.45 });
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), toneMapped: true });
function room(x0, w, d, floorM, wallM, { back = true, sides = true } = {}) { const g = new THREE.Group(); g.position.set(x0, 0, 0); bld.add(g);
  /* р13: textures at real scale — one 2 m wall panel per texture read as an empty wall (detail 15–20 %) */
  if (floorM.map && floorM.map.repeat.x === 1) { floorM.map = tile(floorM.map, w / 3, d / 3); if (floorM.bumpMap) floorM.bumpMap = floorM.map; }
  if (wallM.map && wallM.map.repeat.x === 1) { wallM.map = tile(wallM.map, w / 2.6, 1.6); if (wallM.bumpMap) wallM.bumpMap = wallM.map; }
  mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floorM, g, V(0, 0, 0), { cast: false });
  mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), texMat(tile(ceilTex, w / 2.4, d / 2.4), { bumpScale: 0.5, rough: 0.8 }), g, V(0, CEIL, 0), { cast: false });
  for (let x = -w / 2 + 1.2; x < w / 2; x += 2.4) for (let z = -d / 2 + 1.2; z < d / 2; z += 2.4) { const l = mesh(new THREE.PlaneGeometry(0.6, 0.6).rotateX(Math.PI / 2), glowM(5, 5, 4.6), g, V(x, CEIL - 0.01, z), { cast: false, receive: false }); l.userData.card = true; } /* recessed lights: the bright, real highlights of an interior */
  if (back) mesh(new THREE.PlaneGeometry(w, CEIL), wallM, g, V(0, CEIL / 2, -d / 2));
  if (sides) for (const s of [-1, 1]) { const wl = mesh(new THREE.PlaneGeometry(d, CEIL), wallM, g, V(s * w / 2, CEIL / 2, 0)); wl.rotation.y = -s * Math.PI / 2; }
  return g; }
// a screen: a canvas we redraw per frame; emissive so it glows (and gives true highlights)
function screen(parent, w, h, pos, px = 1024, { frame = true, rotY = 0 } = {}) { const d = dyn(px, Math.round(px * h / w));
  const m = new THREE.MeshBasicMaterial({ map: d.t, toneMapped: true, color: new THREE.Color(3.0, 3.0, 3.0) }); const s = mesh(new THREE.PlaneGeometry(w, h), m, parent, pos, { cast: false, receive: false }); s.rotation.y = rotY; s.userData.card = true;
  if (frame) { const f = mesh(rbox(w + 0.12, h + 0.12, 0.08, 0.03), blackM, parent, pos.clone().add(V(0, 0, -0.05))); f.rotation.y = rotY; }
  return { ...d, mesh: s }; }
const SANS = (g, size, weight = 900) => (g.font = `${weight} ${size}px Inter`);
function ledGrid(g, w, h, step = 6) { g.fillStyle = 'rgba(0,0,0,0.28)'; for (let x = 0; x < w; x += step) g.fillRect(x, 0, 1.5, h); for (let y = 0; y < h; y += step) g.fillRect(0, y, w, 1.5); } /* р13: a real LED wall has a pixel grid — flat screens read as empty areas */

// ======================= THE TV STUDIO (x 0) =======================
const studio = room(0, 16, 14, floorGloss('#4a5262', 91), texMat(wallTex('#3a5a8a', 'rgba(140,190,255,0.35)', 92), { bumpScale: 0.6, rough: 0.6 }));
// the LED wall behind the candidate: city skyline, the channel logo, «НАЖИВО», the clock, the ticker
const led = screen(studio, 7.2, 3.6, V(0, 2.35, -6.6), 1280, { frame: false });
const ledFrame = mesh(rbox(7.5, 3.9, 0.15, 0.03), blackM, studio, V(0, 2.35, -6.72));
function drawLed(n, mode = 'live') { const g = led.g, w = led.w, h = led.h; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a3a6a'); gr.addColorStop(1, '#3a7ac0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  // the city skyline (lit windows)
  const r = rng(93); for (let i = 0; i < 26; i++) { const bx = i * 52 - 10, bh = 120 + r() * 260, bw = 40 + r() * 20; g.fillStyle = '#24407a'; g.fillRect(bx, h - bh, bw, bh); g.fillStyle = 'rgba(255,214,120,0.85)'; for (let y = h - bh + 12; y < h - 10; y += 20) for (let x = bx + 6; x < bx + bw - 6; x += 12) if (r() < 0.45) g.fillRect(x, y, 6, 9); }
  g.fillStyle = 'rgba(20,40,80,0.45)'; g.fillRect(0, 0, w, 120);
  if (mode === 'live' || mode === 'clock' || mode === 'score') { g.textAlign = 'right'; g.fillStyle = '#fff'; SANS(g, 46); g.fillText('ДЕБАТИ-ТВ', w - 40, 84); }
  if (mode === 'clock') { const left = Math.max(0, 24 * 3600 - Math.max(0, n - 283) * 90); const hh = Math.floor(left / 3600), mm = Math.floor(left % 3600 / 60);
    g.fillStyle = 'rgba(0,0,0,0.6)'; rr(g, w / 2 - 330, h / 2 - 150, 660, 260, 30); g.fill(); g.fillStyle = '#ff4040'; SANS(g, 210); g.textAlign = 'center'; g.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, w / 2, h / 2 + 70);
    g.fillStyle = '#fff'; SANS(g, 44); g.fillText('ДО ВИБОРІВ', w / 2, h / 2 + 150); }
  if (mode === 'score') { g.fillStyle = 'rgba(0,0,0,0.65)'; rr(g, w / 2 - 380, h / 2 - 190, 760, 330, 30); g.fill(); g.fillStyle = '#fff'; SANS(g, 54); g.textAlign = 'center'; g.fillText('ВИКОНАНО ОБІЦЯНОК', w / 2, h / 2 - 110);
    g.fillStyle = '#ff4a4a'; SANS(g, 230); g.fillText('3 / 40', w / 2, h / 2 + 100); }
  if (mode === 'dark') { g.fillStyle = 'rgba(20,40,90,0.6)'; g.fillRect(0, 0, w, h); }
  // the ticker
  g.fillStyle = '#f2c230'; g.fillRect(0, h - 70, w, 70); g.fillStyle = '#0a1a3a'; SANS(g, 40); g.textAlign = 'left'; const tick = 'ВИБОРИ ЗАВТРА  •  КАНДИДАТИ ВИХОДЯТЬ У ЕФІР  •  РЕЙТИНГИ ОНОВЛЮЮТЬСЯ ЩОГОДИНИ  •  ';
  const off = (n * 6) % 1400; g.fillText(tick + tick, 20 - off, h - 22);
  ledGrid(g, w, h); led.t.needsUpdate = true; }
drawLed(0);
// the lectern with the candidate's mic, the tea cup and saucer, a glass of water
const lectern = new THREE.Group(); lectern.position.set(0, 0, -2.0); studio.add(lectern);
mesh(rbox(1.3, 0.74, 0.6, 0.05), std(0x2a5aa8, { roughness: 0.35, metalness: 0.2 }), lectern, V(0, 0.37, 0)); /* low enough that the card's chest shows above it */
mesh(rbox(1.4, 0.06, 0.7, 0.02), woodDark, lectern, V(0, 0.76, 0));
const lecLogo = mesh(new THREE.PlaneGeometry(0.9, 0.36), new THREE.MeshStandardMaterial({ map: canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#ffffff'; SANS(g, 92); g.textAlign = 'center'; g.fillText('ВИБОРИ', w / 2, 130); g.fillStyle = '#f2c230'; g.fillRect(60, 158, w - 120, 12); }), transparent: true, roughness: 0.4 }), lectern, V(0, 0.42, 0.305), { cast: false });
const micG = new THREE.Group(); micG.position.set(0.2, 0.79, -0.05); lectern.add(micG);
mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.38, 6), blackM, micG, V(0, 0.18, 0)).rotation.x = 0.4; mesh(new THREE.SphereGeometry(0.035, 14, 10), std(0x3a3a3a, { roughness: 0.6 }), micG, V(0, 0.34, 0.09));
const cupG = new THREE.Group(); cupG.position.set(-0.35, 0.79, 0.08); lectern.add(cupG);
const porcelain = std(0xf8f6f0, { roughness: 0.15, envMapIntensity: 2.2 });
const cupPattern = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, /* р13: a one-sided lathe is hollow from above — the saucer's gold rim showed through as a «fried egg» */ map: canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8a828'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 8, w, 8);
  g.strokeStyle = '#2a5aa8'; g.lineWidth = 4; for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, 64, 12, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 32, 88); g.stroke(); } }), roughness: 0.15, envMapIntensity: 2.2 });
mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.012, 24), [cupPattern, new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f8f6f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8a828'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.strokeStyle = '#2a5aa8'; g.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.arc(128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95, 9, 0, 7); g.stroke(); } }), roughness: 0.15 }), porcelain], cupG, V(0, 0.006, 0));
mesh(lathe([[0, 0], [0.04, 0], [0.05, 0.01], [0.055, 0.08], [0.052, 0.086]], 24), cupPattern, cupG, V(0, 0.012, 0)); /* open at the top: the closing point [0, 0.085] made a lid with the gold stripe on it */
mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 14, Math.PI * 1.2), porcelain, cupG, V(0.058, 0.055, 0)).rotation.z = -0.6;
const teaM = std(0x5a2a0e, { roughness: 0.35, envMapIntensity: 0.5 }); const cupInside = std(0xf4f0e8, { roughness: 0.2, side: THREE.BackSide }); /* р13: a glossy light tea caught the ceiling lamp and read as a fried egg */ const tea = mesh(new THREE.CircleGeometry(0.053, 24).rotateX(-Math.PI / 2), teaM, cupG, V(0, 0.075, 0), { cast: false }); mesh(new THREE.CircleGeometry(0.04, 20).rotateX(-Math.PI / 2), porcelain, cupG, V(0, 0.014, 0), { cast: false }); /* the cup's floor */
// the pill: a white capsule (falls into the tea in B_pill)
const pill = new THREE.Group(); studio.add(pill); mesh(new THREE.CapsuleGeometry(0.012, 0.026, 6, 12), std(0xffffff, { roughness: 0.3 }), pill, V(0, 0, 0)).rotation.z = Math.PI / 2;
// a ring of tea when it drops (scaled up per frame)
const ripple = mesh(new THREE.RingGeometry(0.01, 0.014, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd8a070, transparent: true, opacity: 0.8 }), cupG, V(0, 0.081, 0), { cast: false });
// the reporter's desk on the right; studio cameras on pedestals; light trusses with spotlights; the audience bleachers (3 rows)
mesh(rbox(1.8, 0.8, 0.8, 0.04), std(0xd8d4cc, { roughness: 0.3 }), studio, V(3.6, 0.4, -1.2));
function studioCam(x, z, rotY) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; studio.add(g);
  mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.3, 10), metalM, g, V(0, 0.65, 0)); for (let k = 0; k < 3; k++) { const leg = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), metalM, g, V(Math.cos(k * 2.1) * 0.28, 0.15, Math.sin(k * 2.1) * 0.28)); leg.rotation.set(Math.sin(k * 2.1) * 0.9, 0, -Math.cos(k * 2.1) * 0.9); }
  mesh(rbox(0.36, 0.3, 0.6, 0.04), blackM, g, V(0, 1.45, 0)); mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.3, 16).rotateX(Math.PI / 2), blackM, g, V(0, 1.45, -0.4));
  const tally = mesh(new THREE.BoxGeometry(0.06, 0.03, 0.02), glowM(8, 0.6, 0.5), g, V(0, 1.63, -0.2), { cast: false }); tally.userData.card = true; return g; }
studioCam(-3.4, 1.4, -0.6); studioCam(3.4, 1.6, 0.6);
const spotM = glowM(9, 8.6, 7.6);
for (let i = 0; i < 6; i++) { const x = -5 + i * 2; mesh(rbox(0.1, 0.1, 10, 0.02), metalM, studio, V(x, CEIL - 0.3, -1)); for (const z of [-4, -1, 2]) { const s = new THREE.Group(); s.position.set(x, CEIL - 0.5, z); studio.add(s);
  mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.3, 14), blackM, s, V(0, 0, 0)).rotation.x = 0.7; const lens = mesh(new THREE.CircleGeometry(0.11, 18), spotM, s, V(0, -0.1, 0.12), { cast: false }); lens.rotation.x = 0.7 + Math.PI / 2; lens.userData.card = true; } }
const bleachers = new THREE.Group(); bleachers.position.set(0, 0, 3.6); studio.add(bleachers);
const seatRows = []; for (let r = 0; r < 3; r++) { const y = 0.35 + r * 0.42, z = r * 0.85; mesh(rbox(9, y + 0.05, 0.8, 0.03), std(0x6a7a9a, { roughness: 0.5 }), bleachers, V(0, (y + 0.05) / 2, z));
  mesh(rbox(9, 0.06, 0.5, 0.02), std(0x5a8ad8, { roughness: 0.6 }), bleachers, V(0, y + 0.08, z - 0.05)); seatRows.push({ top: y + 0.11, z: z - 0.05 }); }

// ======================= THE CAMPAIGN HQ (x X_HQ) =======================
const hq = room(X_HQ, 12, 10, carpetM, texMat(wallTex('#d8d0c0', null, 101), { bumpScale: 0.4, rough: 0.8 }));
const graph = screen(hq, 4.2, 2.4, V(0, 2.3, -4.85), 1024);
function drawGraph(n) { const g = graph.g, w = graph.w, h = graph.h; g.fillStyle = '#2a4a7a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 2;
  for (let y = 80; y < h; y += 60) { g.beginPath(); g.moveTo(60, y); g.lineTo(w - 40, y); g.stroke(); }
  g.fillStyle = '#fff'; SANS(g, 54); g.textAlign = 'left'; g.fillText('РЕЙТИНГ', 60, 64);
  const pts = [[0, 0.62], [0.2, 0.6], [0.35, 0.63], [0.5, 0.36], [0.72, 0.12], [1, 0.04]]; const k = clamp01((n - 650) / 110);
  g.strokeStyle = '#ff4a4a'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); const X = t => 80 + t * (w - 200), Y = v => h - 50 - v * (h - 170);
  let last = pts[0]; g.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i++) { const [t, v] = pts[i]; const pt = Math.min(t, k); if (pt <= last[0]) break; const u = (pt - pts[i - 1][0]) / (t - pts[i - 1][0]); g.lineTo(X(pt), Y(lerp(pts[i - 1][1], v, u))); last = [pt, 0]; }
  g.stroke(); const val = n < 727 ? 12 : n < 746 ? 7 : 3; if (n >= 680) { g.fillStyle = '#ff4a4a'; rr(g, w - 330, 100, 270, 140, 20); g.fill(); g.fillStyle = '#fff'; SANS(g, 110); g.textAlign = 'center'; g.fillText(val + ' %', w - 195, 210); }
  ledGrid(g, w, h); graph.t.needsUpdate = true; }
drawGraph(650);
for (let i = 0; i < 4; i++) { const x = -4 + i * 2.6; const d = new THREE.Group(); d.position.set(x, 0, -1.4 + (i % 2) * 1.8); hq.add(d);
  mesh(rbox(1.6, 0.05, 0.8, 0.02), woodDark, d, V(0, 0.76, 0)); for (const [lx, lz] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.76, 6), metalM, d, V(lx, 0.38, lz));
  const mon = mesh(rbox(0.6, 0.38, 0.04, 0.01), blackM, d, V(0, 1.05, -0.25)); const ms = screen(d, 0.54, 0.32, V(0, 1.05, -0.225), 256, { frame: false }); ms.g.fillStyle = '#123'; ms.g.fillRect(0, 0, ms.w, ms.h); ms.g.strokeStyle = '#ff5050'; ms.g.lineWidth = 6; ms.g.beginPath(); ms.g.moveTo(10, 30); ms.g.lineTo(120, 60); ms.g.lineTo(246, 130); ms.g.stroke(); ms.t.needsUpdate = true;
  mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 14), porcelain, d, V(0.5, 0.83, 0.15)); for (let k = 0; k < 6; k++) mesh(rbox(0.21, 0.004, 0.3, 0.001), std(0xf8f8f4), d, V(-0.45 + (k % 3) * 0.02, 0.785 + k * 0.004, 0.1 + k * 0.01)).rotation.y = (BR() - 0.5) * 0.5; }
// posters with the slogan, a whiteboard with arrows, pizza boxes, a water cooler
for (const [x, t] of [[-4.6, 'ЧЕСНІСТЬ — НАША СИЛА'], [4.6, 'ГОЛОСУЙ ЗАВТРА']]) mesh(new THREE.PlaneGeometry(1.4, 1.9), new THREE.MeshStandardMaterial({ map: canvasTex(400, 540, (g, w, h) => { g.fillStyle = '#2a5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.fillRect(0, h - 140, w, 140); g.fillStyle = '#fff'; g.textAlign = 'center'; const words = t.split(' '); let y = 120; SANS(g, 60); for (const wd of words) { fitText(g, wd, w - 40, 900, 64); g.fillText(wd, w / 2, y); y += 76; } }), roughness: 0.6 }), hq, V(x, 2.2, -4.95));
mesh(rbox(0.36, 1.2, 0.36, 0.05), std(0xe8eef2, { roughness: 0.3 }), hq, V(5.2, 0.6, -3.5)); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 18), std(0x8ac8e8, { roughness: 0.05, transparent: true, opacity: 0.7, envMapIntensity: 2 }), hq, V(5.2, 1.42, -3.5));
for (let k = 0; k < 3; k++) mesh(rbox(0.5, 0.05, 0.5, 0.01), std(0xd8b070), hq, V(-5.0, 0.03 + k * 0.05, 2.2)).rotation.y = k * 0.2;

// ======================= THE RIVAL'S OFFICE (x X_RV) =======================
const rv = room(X_RV, 10, 9, carpetM, texMat(wallTex('#6a4a34', 'rgba(230,180,100,0.3)', 111), { bumpScale: 0.6, rough: 0.6 }));
const win = mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 640, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0e24'); gr.addColorStop(1, '#2a2a5a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(112); for (let i = 0; i < 30; i++) { const bx = i * 36, bh = 140 + r() * 360; g.fillStyle = '#0a0a18'; g.fillRect(bx, h - bh, 34, bh); g.fillStyle = 'rgba(255,200,110,0.9)'; for (let y = h - bh + 10; y < h; y += 18) for (let x = bx + 4; x < bx + 30; x += 10) if (r() < 0.4) g.fillRect(x, y, 5, 8); } }), toneMapped: true, color: new THREE.Color(1.3, 1.3, 1.3) }), rv, V(0, 2.3, -4.45), { cast: false });
for (const x of [-2.15, 0, 2.15]) mesh(rbox(0.1, 2.7, 0.1, 0.02), blackM, rv, V(x, 2.3, -4.4));
// the leather sofa, the bar with bottles, the champagne bottle (pops in E), two glasses, a portrait of the rival
const leather = std(0x5a2a1a, { roughness: 0.35, envMapIntensity: 1.5 });
const sofa = new THREE.Group(); sofa.position.set(-2.2, 0, -1.6); rv.add(sofa); mesh(rbox(2.4, 0.42, 0.9, 0.12), leather, sofa, V(0, 0.21, 0)); mesh(rbox(2.4, 0.7, 0.25, 0.1), leather, sofa, V(0, 0.6, -0.34)); for (const s of [-1, 1]) mesh(rbox(0.25, 0.6, 0.9, 0.1), leather, sofa, V(s * 1.2, 0.4, 0));
const bar = new THREE.Group(); bar.position.set(2.4, 0, -2.0); rv.add(bar); mesh(rbox(2.0, 1.05, 0.6, 0.04), woodDark, bar, V(0, 0.52, 0));
const glassBottle = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0.1, envMapIntensity: 3, transparent: true, opacity: 0.85 });
for (let i = 0; i < 7; i++) mesh(lathe([[0, 0], [0.05, 0], [0.05, 0.2], [0.02, 0.27], [0.015, 0.33], [0, 0.33]], 16), glassBottle([0x2a5a2a, 0x8a5a1a, 0xf0e0c0, 0x5a1a1a][i % 4]), bar, V(-0.8 + i * 0.26, 1.06, -0.15));
const champ = new THREE.Group(); champ.position.set(0.3, 1.06, 0.12); bar.add(champ);
mesh(lathe([[0, 0], [0.055, 0], [0.055, 0.24], [0.022, 0.32], [0.018, 0.4], [0, 0.4]], 20), glassBottle(0x1a3a1a), champ, V(0, 0, 0)); mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.07, 12), std(0xd8b040, { metalness: 0.7, roughness: 0.3 }), champ, V(0, 0.4, 0));
const cork = mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.04, 10), std(0xc8a070), champ, V(0, 0.45, 0));
const foamGeo = new THREE.BufferGeometry(); { const N = 300, p = new Float32Array(N * 3); foamGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
const foam = new THREE.Points(foamGeo, new THREE.PointsMaterial({ color: 0xfffaf0, size: 0.03, transparent: true, opacity: 0.9 })); champ.add(foam);
for (const x of [-0.25, -0.05]) mesh(lathe([[0, 0], [0.03, 0], [0.004, 0.01], [0.004, 0.12], [0.03, 0.2], [0, 0.18]], 16), glassBottle(0xe8f0f0), bar, V(x + 0.3, 1.06, 0.2));
const portrait = mesh(new THREE.PlaneGeometry(1.0, 1.3), new THREE.MeshStandardMaterial({ map: canvasTex(400, 520, (g, w, h) => { g.fillStyle = '#c8a040'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3a5a'; g.fillRect(24, 24, w - 48, h - 48); g.drawImage(drawCharacter({ ...RIVAL, expr: 'smug', arms: 'hips' }), 40, 40, 320, 640); }), roughness: 0.5 }), rv, V(3.8, 2.4, -4.45));
// the two pill packs on the bar: «ПРАВДА» and «М'ЯТНІ» — identical boxes (the mix-up, H_mint)
function packTex(label, col) { return canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 44); g.fillStyle = '#fff'; SANS(g, 30); g.textAlign = 'center'; g.fillText('ТАБЛЕТКИ', w / 2, 32);
  g.fillStyle = '#2a1d17'; fitText(g, label, w - 30, 900, 52); g.fillText(label, w / 2, 112); g.fillStyle = col; g.beginPath(); g.ellipse(w / 2, 140, 40, 10, 0, 0, 7); g.fill(); }); }
const packs = [['ПРАВДА', '#2a6ac8'], ["М'ЯТНІ", '#2aa86a']].map(([l, c], i) => { const g = new THREE.Group(); g.position.set(-0.55 + i * 0.28, 1.06, 0.15); bar.add(g); mesh(rbox(0.2, 0.06, 0.13, 0.01), std(0xf4f6f8, { roughness: 0.4 }), g, V(0, 0.03, 0));
  const f = mesh(new THREE.PlaneGeometry(0.2, 0.125), new THREE.MeshStandardMaterial({ map: packTex(l, c), roughness: 0.4 }), g, V(0, 0.0605, 0), { cast: false }); f.rotation.x = -Math.PI / 2; return g; });

// ======================= THE DEBATE STAGE (x X_DB) =======================
const db = room(X_DB, 14, 12, floorGloss('#3a3e4a', 121), texMat(wallTex('#2a3450', 'rgba(140,170,255,0.2)', 122), { bumpScale: 0.5, rough: 0.7 }));
const podiums = [-1.6, 1.6].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 0, -2.2); db.add(g); mesh(rbox(1.0, 0.86, 0.55, 0.05), std(i ? 0x8a2a3a : 0x2a4a8a, { roughness: 0.3, metalness: 0.2 }), g, V(0, 0.43, 0));
  mesh(rbox(1.08, 0.05, 0.62, 0.02), woodDark, g, V(0, 0.88, 0)); const mg = mesh(new THREE.SphereGeometry(0.032, 12, 8), std(0x3a3a3a), g, V(0.15, 1.2, 0.05)); return g; });
const dbWall = screen(db, 8, 3.2, V(0, 2.6, -5.8), 1280, { frame: false });
{ const g = dbWall.g, w = dbWall.w, h = dbWall.h; const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w / 1.2); gr.addColorStop(0, '#2a3a6a'); gr.addColorStop(1, '#05070e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.9)'; SANS(g, 110); g.textAlign = 'center'; g.fillText('ДЕБАТИ', w / 2, h / 2 + 40); g.fillStyle = '#f2c230'; g.fillRect(w / 2 - 260, h / 2 + 80, 520, 10); ledGrid(g, w, h); dbWall.t.needsUpdate = true; }
const coneM = new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
const cone = mesh(new THREE.ConeGeometry(1.1, CEIL, 32, 1, true), coneM, db, V(-1.6, CEIL / 2, -2.0), { cast: false, receive: false }); cone.userData.card = true;
// the debate audience: rows of chairs facing the stage (the audience sits on them — STYLE §2.5 р10)
const dbChairs = new THREE.Group(); db.add(dbChairs);
for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const g = new THREE.Group(); g.position.set(-3.6 + i * 1.2, 0, 1.2 + r * 1.1); dbChairs.add(g);
  mesh(rbox(0.5, 0.06, 0.45, 0.02), std(0x8a2a3a, { roughness: 0.6 }), g, V(0, 0.43, 0)); mesh(rbox(0.5, 0.5, 0.05, 0.02), std(0x8a2a3a, { roughness: 0.6 }), g, V(0, 0.7, 0.22));
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.43, 6), metalM, g, V(x, 0.215, z)); }
for (const sx of [-1, 1]) { const fl = mesh(new THREE.PlaneGeometry(0.8, 1.2, 8, 1), new THREE.MeshStandardMaterial({ map: canvasTex(128, 192, (g, w, h) => { g.fillStyle = '#2a6ac8'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f2c230'; g.fillRect(0, h / 2, w, h / 2); }), side: THREE.DoubleSide, roughness: 0.7 }), db, V(sx * 3.4, 2.4, -4.6));
  const fp = fl.geometry.attributes.position; for (let k = 0; k < fp.count; k++) fp.setZ(k, Math.sin(fp.getX(k) * 6) * 0.05); fl.geometry.computeVertexNormals(); mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.2, 8), metalM, db, V(sx * 3.4 - 0.42, 1.6, -4.6)); }
for (let i = 0; i < 12; i++) { const l = mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), glowM(6, 5.6, 4.8), db, V(-5.5 + i, 0.03, -0.9), { cast: false }); l.userData.card = true; } /* the stage edge lights */
for (let i = 0; i < 9; i++) { const x = -6.4 + i * 1.6; if (Math.abs(x) < 4.2) continue; const st = mesh(new THREE.BoxGeometry(0.08, 3.8, 0.04), glowM(5.5, 6, 8), db, V(x, 2.2, -5.95), { cast: false }); st.userData.card = true; }
for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const st = mesh(new THREE.BoxGeometry(0.04, 3.6, 0.08), glowM(5.5, 6, 8), db, V(sx * 6.95, 2.2, -5 + i * 1.8), { cast: false }); st.userData.card = true; }
const dbPanel = mesh(new THREE.PlaneGeometry(8, 1.0), new THREE.MeshStandardMaterial({ map: tile(canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2a3a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 16, 6); g.fillStyle = '#ffffff'; for (let x = 8; x < w; x += 32) { g.beginPath(); g.arc(x, 36, 6, 0, 7); g.fill(); } }), 8, 1), roughness: 0.5 }), db, V(0, 0.5, -5.95)); /* р13: the debate back wall read 75 % empty */

// ======================= ELECTION NIGHT HALL (x X_WN): 51 %, confetti, balloons =======================
const wn = room(X_WN, 14, 12, floorGloss('#4a4a62', 131), texMat(wallTex('#3a4a8a', 'rgba(255,255,255,0.2)', 132), { bumpScale: 0.5, rough: 0.6 }));
const big = screen(wn, 6.4, 3.6, V(0, 2.75, -5.8), 1280);
function drawBig(n) { const g = big.g, w = big.w, h = big.h; g.fillStyle = '#24407a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; SANS(g, 70); g.textAlign = 'center'; g.fillText('РЕЗУЛЬТАТИ', w / 2, 110);
  const v = Math.round(lerp(38, 51, smooth((n - 1080) / 30))); const bw = (w - 200) * v / 100; g.fillStyle = '#1a2a4a'; rr(g, 100, h / 2 - 60, w - 200, 120, 20); g.fill(); g.fillStyle = '#2aa84a'; rr(g, 100, h / 2 - 60, bw, 120, 20); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(100 + (w - 200) * 0.5, h / 2 - 90); g.lineTo(100 + (w - 200) * 0.5, h / 2 + 90); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; SANS(g, 220); g.fillText(v + ' %', w / 2, h - 80); ledGrid(g, w, h); big.t.needsUpdate = true; }
drawBig(1057);
const balloons = []; for (let i = 0; i < 40; i++) { const c = [0x2a6ac8, 0xf2c230, 0xffffff, 0xc8282e][i % 4]; const b = mesh(new THREE.SphereGeometry(0.22, 16, 12), std(c, { roughness: 0.15, envMapIntensity: 2.2 }), wn, V(-6 + BR() * 12, CEIL - 0.4 - BR() * 0.4, -5 + BR() * 9)); b.scale.y = 1.15; balloons.push(b); }
const confGeo = new THREE.PlaneGeometry(0.05, 0.03); const confetti = new THREE.InstancedMesh(confGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5 }), 900); confetti.castShadow = false; wn.add(confetti);
const confSeed = []; { const c = new THREE.Color(); for (let i = 0; i < 900; i++) { confSeed.push([BR() * 12 - 6, BR() * 10 - 5, BR(), BR() * 6, BR() * 6]); confetti.setColorAt(i, c.set([0x2a6ac8, 0xf2c230, 0xffffff, 0xc8282e, 0x2aa84a][i % 5])); } }
function confettiAt(n, t0) { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < 900; i++) { const [x, z, sp, r1, r2] = confSeed[i]; const t = Math.max(0, (n - t0) / 30); const y = CEIL - 0.2 - ((t * (0.6 + sp * 0.8) + sp * 4) % (CEIL - 0.1));
  q.setFromEuler(new THREE.Euler(r1 + n * 0.1 * (0.5 + sp), r2 + n * 0.07, 0)); m4.compose(V(x + Math.sin(n * 0.05 + r1) * 0.2, y, z), q, V(1, 1, 1)); confetti.setMatrixAt(i, m4); } confetti.instanceMatrix.needsUpdate = true; }

// ======================= THE POLLING STATION (x X_PL): booths, a ballot box, a queue =======================
const pl = room(X_PL, 12, 10, floorGloss('#8a8478', 141), texMat(wallTex('#e8e0cc', null, 142), { bumpScale: 0.4, rough: 0.85 }));
for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(-4 + i * 1.5, 0, -3.6); pl.add(g); mesh(rbox(1.2, 1.9, 0.04, 0.01), std(0x2a5aa8, { roughness: 0.6 }), g, V(0, 1.15, -0.5));
  for (const s of [-1, 1]) mesh(rbox(0.04, 1.9, 1.0, 0.01), std(0x2a5aa8, { roughness: 0.6 }), g, V(s * 0.6, 1.15, 0)); const cur = mesh(new THREE.PlaneGeometry(1.15, 1.4, 12, 1), std(0xe8e0d0, { roughness: 0.9, side: THREE.DoubleSide }), g, V(0, 1.4, 0.48));
  const cp = cur.geometry.attributes.position; for (let k = 0; k < cp.count; k++) cp.setZ(k, Math.sin(cp.getX(k) * 18) * 0.03); cur.geometry.computeVertexNormals(); }
const box = new THREE.Group(); box.position.set(1.6, 0, -0.6); pl.add(box); mesh(rbox(0.9, 0.7, 0.04, 0.01), std(0xb4c4d0, { roughness: 0.6 }), box, V(0, 0.35, 0));
const ballot = mesh(rbox(0.6, 0.6, 0.6, 0.02), new THREE.MeshStandardMaterial({ color: 0xeaf4fa, roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 3 }), box, V(0, 1.0, 0));
for (let k = 0; k < 40; k++) mesh(new THREE.PlaneGeometry(0.16, 0.1), std(0xfafaf4, { side: THREE.DoubleSide }), box, V((BR() - 0.5) * 0.45, 0.75 + BR() * 0.25, (BR() - 0.5) * 0.45)).rotation.set(BR() * 3, BR() * 3, BR() * 3);
mesh(new THREE.PlaneGeometry(0.8, 0.5), new THREE.MeshStandardMaterial({ map: canvasTex(320, 200, (g, w, h) => { g.fillStyle = '#2a5aa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = '#fff'; SANS(g, 54); g.textAlign = 'center'; g.fillText('ВИБОРИ', w / 2, 70); }), roughness: 0.6 }), pl, V(0, 2.8, -4.95));

// ======================= props for the reveal and the placebo =======================
// the mint wrapper («М'ЯТНА»), the head with the switch, the president's pocket
const mintTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#e8fff4'; rr(g, 0, 0, w, h, 24); g.fill(); g.fillStyle = '#2aa86a'; for (let x = 10; x < w; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 0); g.lineTo(x - 8, h); g.lineTo(x - 20, h); g.fill(); }
  g.fillStyle = '#fff'; rr(g, 28, 28, w - 56, h - 56, 16); g.fill(); g.fillStyle = '#1a7a4a'; fitText(g, "М'ЯТНА", w - 80, 900, 48); g.textAlign = 'center'; g.fillText("М'ЯТНА", w / 2, h / 2 + 16); });
function mint(parent, pos, s = 1) { const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(s); parent.add(g); mesh(new THREE.CapsuleGeometry(0.03, 0.06, 6, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ map: mintTex, roughness: 0.25, envMapIntensity: 2 }), g, V(0, 0, 0));
  for (const s2 of [-1, 1]) { const tw = mesh(new THREE.ConeGeometry(0.025, 0.04, 8), std(0xe8fff4, { roughness: 0.3 }), g, V(s2 * 0.075, 0, 0)); tw.rotation.z = s2 * Math.PI / 2; } return g; }
const mintBig = mint(studio, V(-0.1, 0.84, -1.9), 1.6); const mintBar = mint(bar, V(-0.38, 1.1, 0.28), 1.2);
const pocketMints = [0, 1, 2].map(i => mint(bld, V(0, 0, 0), 0.75));
// the placebo board on the LED wall (I): a brain with a switch «БРЕШЕ → НЕ БРЕШЕ»
const brainTex = new THREE.CanvasTexture(drawBrain({ expr: 'determined' })); brainTex.colorSpace = THREE.SRGBColorSpace;
const brainCard = mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshStandardMaterial({ map: brainTex, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide }), studio, V(-0.5, 2.05, -6.4), { cast: false });
const switchG = new THREE.Group(); switchG.position.set(0.7, 2.0, -6.35); switchG.scale.setScalar(0.85); studio.add(switchG); mesh(rbox(1.2, 0.8, 0.08, 0.03), std(0xf4f4f0, { roughness: 0.4 }), switchG, V(0, 0, 0));
const lever = mesh(rbox(0.12, 0.5, 0.12, 0.03), std(0xc8282e, { roughness: 0.3 }), switchG, V(0, 0, 0.1)); lever.geometry.translate(0, 0.22, 0);
const switchLabel = mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ map: canvasTex(400, 260, (g, w, h) => { g.fillStyle = '#2a1d17'; SANS(g, 46); g.textAlign = 'center'; g.fillText('НЕ БРЕШЕ', w / 2, 52); g.fillText('БРЕШЕ', w / 2, h - 24); }), transparent: true, roughness: 0.5 }), switchG, V(0, 0, 0.045), { cast: false });
bld.traverse(o => { if (o.isMesh && !o.userData.card) { o.receiveShadow = true; } });

// ======================= CAST =======================
// [р10] every standing card stands on the floor of its room (y 0 in the room's group); the audience SITS on the bleachers
const cand = new Card(CANDIDATE, studio); cand.scale0 = 0.86;
const rival = new Card(RIVAL, studio); rival.scale0 = 0.84;
const reporter = new Card(REPORTER, studio); reporter.scale0 = 0.8;
const staff = STAFF.map(o => { const c = new Card(o, hq); c.scale0 = 0.8; return c; });
const aud = [...AUDIENCE, ...AUDIENCE.map((o, i) => ({ ...o, color: ['#8a4a8a', '#3a7a7a', '#c86a3a', '#5a6a2a', '#2a4a8a', '#9a7a3a'][i], hair: ['short', 'bun', 'long', 'messy', 'bald', 'pony'][i] }))].map(o => { const c = new Card(o, bleachers); c.scale0 = 0.74; return c; });
const dbAud = [...AUDIENCE, ...AUDIENCE].slice(0, 9).map((o, i) => { const c = new Card({ ...o, color: i > 5 ? ['#7a5a9a', '#4a8a6a', '#aa6a3a'][i - 6] : o.color }, dbChairs); c.scale0 = 0.74; c.track = [[0, 'listen'], [CUE.FEAR + i * 4, 'worried'], [CUE.SORRY + 10 + i * 4, 'hope']]; return c; });
const voters = AUDIENCE.map(o => { const c = new Card({ ...o, arms: 'down' }, pl); c.scale0 = 0.78; return c; });
cards.forEach(c => (c.home = c.group.parent)); // every card returns to its own room each frame
const NAMES = new Map([[cand, 'кандидат'], [rival, 'суперник'], [reporter, 'журналістка'], ...staff.map((c, i) => [c, 'штаб ' + i])]);
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16 * (c.scale0 || 1) / 0.7, card: c });
const CH = () => headOf(cand)(), RH = () => headOf(rival)();
// [р10] acting tracks (STYLE §2.6): one emotional line per character, changes under a blink, holds ≥ 30 frames
cand.track = [[0, 'determined'], [CUE.SAYS + 10, 'shock', 1], /* the shock lands as the camera pulls back — on the full-face hook it read as a cut */ [CUE.EVE, 'worried'], [CUE.H24 - 4, 'neutral'], [CUE.DUNNO - 3, 'shy'], [CUE.P3 - 3, 'worried'],
  [CUE.PAY - 3, 'shock', 0.6], [CUE.RATING, 'sad'], [CUE.FEAR - 4, 'worried'], [CUE.SORRY - 3, 'sad'], [CUE.MORNING + 6, 'hope'], [CUE.WIN - 4, 'joy', 0.9],
  [CUE.HOW, 'smile'], [CUE.BELIEVED - 2, 'determined'], [CUE.POCKET - 6, 'smile'], [CUE.MINTS + 6, 'smug', 0.5]];
rival.track = [[0, 'smug'], [CUE.PILL + 8, 'jackpot', 0.6], [CUE.RIVAL + 150, 'smug'], [CUE.CHAMP - 6, 'joy', 0.8], [CUE.BURIED, 'smug'], [CUE.MIXED - 8, 'facepalm', 0.9]];
reporter.track = [[0, 'determined'], [CUE.DUNNO + 4, 'shock', 0.6], [CUE.PROM + 4, 'determined'], [CUE.P3 + 4, 'shock', 0.5], [CUE.POWER + 8, 'determined'], [CUE.PAY + 6, 'shock', 0.8]];
staff.forEach((c, k) => (c.track = [[0, 'worried'], [CUE.R7 + k * 6, 'terror', 0.8], [CUE.P51 + 10 + k * 6, 'joy', 0.8]]));
aud.forEach((c, k) => (c.track = [[0, 'listen'], [CUE.SAYS + 14 + k * 4, 'shock', 0.7], [CUE.EVE + k * 6, 'listen'], [CUE.PAY + 4 + k * 5, 'shock', 0.7], [CUE.PAY + 50 + k * 5, 'listen']]));
voters.forEach((c, k) => (c.track = [[0, 'neutral'], [CUE.PEOPLE - 20 + k * 6, 'smile']]));
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen', 'grumpy', 'hope']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.003; m.userData.card = true; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral') && !c.opts.glasses; };
// the president's pocket: three mints stick out of the breast pocket (J_pocket); they ride on the card
pocketMints.forEach((m, i) => { m.removeFromParent(); cand.mesh.add(m); m.position.copy(px2local(312 + i * 12, 548)).add(V(0, 0, 0.03)); m.rotation.z = 1.2 + i * 0.25; m.visible = false; });

// ======================= LIGHTS =======================
const hemi = new THREE.HemisphereLight(0xd8e0f0, 0x4a4040, 0.8); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2e0, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 40 }); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x8ab0ff, 1.2); scene.add(rim, rim.target);
const practical = new THREE.PointLight(0xffc890, 0, 8, 1.6); scene.add(practical); const PRACT_D = 8;
const faceL = new THREE.PointLight(0xffc890, 0, 1.4, 2); scene.add(faceL);
// moods per room: the studio (cool blue rim + warm key), HQ (fluorescent day), the rival (warm lamp, night window), the debate (one spotlight),
// the win hall (bright, colourful), the polling station (daylight)
function applyMood(id, F) {
  [hemi, key, rim, practical].forEach(L => (L.intensity = 0)); practical.distance = PRACT_D; scene.background = new THREE.Color(0x2a3040); scene.fog = null; grade.uniforms.warm.value = 0.8; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  const place = (L, off, col, k) => { L.position.copy(F).add(off); L.target.position.copy(F); L.color.set(col); L.intensity = k; L.target.updateMatrixWorld(); };
  const r = id[0];
  if (r === 'A' || r === 'B' || r === 'C' || r === 'I') { hemi.color.set(0xf0e0cc); hemi.groundColor.set(0x3a3430); hemi.intensity = 0.75; place(key, V(3, 6, 5), 0xffd8b0, 2.8); place(rim, V(-4, 4, -6), 0x6a9aff, 1.6); renderer.toneMappingExposure = 0.78; grade.uniforms.cold.value = 0.0; grade.uniforms.warm.value = 1.25; }
  if (r === 'D') { hemi.color.set(0xeef4ff); hemi.groundColor.set(0x6a5040); hemi.intensity = 1.0; place(key, V(-2, 7, 3), 0xf4faff, 2.4); renderer.toneMappingExposure = 0.75; }
  if (r === 'E' || r === 'H') { hemi.color.set(0x8a7a90); hemi.groundColor.set(0x3a2018); hemi.intensity = 0.55; place(key, V(3, 4, 3), 0xffb870, 2.4); place(rim, V(0, 3, -6), 0x6a7aff, 1.4); practical.position.copy(F).add(V(1.2, 2.2, 1.0)); practical.color.set(0xffb060); practical.intensity = 6; renderer.toneMappingExposure = 0.78; grade.uniforms.warm.value = 1.55; }
  if (r === 'F') { hemi.color.set(0x404a6a); hemi.groundColor.set(0x101014); hemi.intensity = 0.35; place(key, V(0.3, 8, 1.2), 0xffd8a8, 4.0); place(rim, V(2, 3, -5), 0x5a7aff, 1.4); renderer.toneMappingExposure = 0.8; grade.uniforms.warm.value = 1.25; }
  if (r === 'G' || id === 'J_pocket') { hemi.color.set(0xfff0e0); hemi.groundColor.set(0x6a4a40); hemi.intensity = 1.0; place(key, V(2, 7, 5), 0xffe8cc, 2.6); place(rim, V(-4, 4, -5), 0xffc0ff, 1.2); renderer.toneMappingExposure = 0.75; grade.uniforms.warm.value = 1.0; }
  if (id === 'J_vote') { hemi.color.set(0xfff8ec); hemi.groundColor.set(0x8a7058); hemi.intensity = 1.05; place(key, V(-3, 6, 4), 0xfff0d8, 2.4); renderer.toneMappingExposure = 0.74; }
  hemi.intensity *= 1.7; renderer.toneMappingExposure *= 1.22; /* р13: the night-studio look read L* 28, crush 24 % — rooms are lit like a real TV set */
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); key.shadow.camera.updateProjectionMatrix();
}

// ======================= CAMERA (eye level or above; STYLE §5.1) =======================
let rollAmp = 0.018;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0009 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); }
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const W_ = (g, v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); };
const S_ = (x, y, z) => V(x, y, z), HQ_ = (x, y, z) => V(X_HQ + x, y, z), RV_ = (x, y, z) => V(X_RV + x, y, z), DB_ = (x, y, z) => V(X_DB + x, y, z), WN_ = (x, y, z) => V(X_WN + x, y, z), PL_ = (x, y, z) => V(X_PL + x, y, z);
const CAND_POS = V(0, 0, -2.5);
function seatAudience(n) { const spots = [[-1.6, 0], [1.4, 0], [-0.4, 1], [2.4, 1], [-2.6, 2], [0.8, 2], [-3.0, 0], [0.0, 0], [-2.0, 1], [1.1, 1], [-0.7, 2], [2.2, 2]];
  aud.forEach((c, i) => { const [x, r] = spots[i], row = seatRows[r]; c.sit(x, row.z, row.z - 0.25, row.top, Math.sin(n * 0.9 + i) * 0.003); }); }

// ======================= SHOTS =======================
let qpop = 0, focusBoards = [], named = [], liveBug = 0;
const cornersOf = (obj, hw, hh, z = 0.01) => [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => obj.localToWorld(V(x, y, z)));
function setupShot(id, n, t) {
  cards.forEach(c => { c.reset(); if (c.group.parent !== c.home) { c.group.removeFromParent(); c.home.add(c.group); } }); items.forEach(i => i.reset());
  rollAmp = 0.018; qpop = 0; focusBoards = []; named = []; liveBug = 0; bloom.strength = 0.35; bloom.radius = 0.45; bloom.threshold = 4.0; faceL.intensity = 0;
  pill.visible = false; ripple.visible = false; tea.visible = true; foam.visible = false; cork.visible = true; cork.position.set(0, 0.45, 0); confetti.visible = false; mintBig.visible = false; mintBar.visible = false;
  pocketMints.forEach(m => (m.visible = false)); lever.rotation.z = 0.6; drawLed(n, 'live'); brainCard.visible = switchG.visible = false;
  let F = V(0, 1, -2);
  switch (id) {
    // ---------------- A: «Я вам брехав» — live ----------------
    case 'A_live': case 'A_who': case 'A_eve': { cand.at(CAND_POS.x, 0, CAND_POS.z).set({ arms: 'down', talk: talk(n, n < CUE.LIE + 22) }); seatAudience(n); reporter.at(3.6, 0, -1.65).set({ arms: 'down' });
      liveBug = 1; named = id === 'A_who' ? [{ c: cand, f0: CUE.CAND - 10, f1: CUE.CAND + 10 }] : [];
      if (id === 'A_live') keyed(n, [[0, S_(0.1, 1.5, -1.15), CH().add(V(0, -0.2, 0)), 40], [42, S_(0.08, 1.49, -1.3), CH().add(V(0, -0.19, 0)), 38]], 0.7); /* face above the subtitle band */
      if (id === 'A_who') keyed(n, [[43, S_(0.6, 1.6, -0.2), CH().add(V(0, -0.2, 0)), 46], [100, S_(1.6, 2.4, 2.6), S_(0, 1.3, -2.4), 54], [143, S_(2.2, 2.6, 3.0), S_(0.4, 1.2, -2.2), 56]]);
      if (id === 'A_eve') { drawLed(n, 'clock'); keyed(n, [[144, S_(1.4, 2.4, 1.2), S_(0, 2.5, -6.6), 52], [191, S_(0.9, 2.5, 0.4), S_(0, 2.6, -6.6), 50]]); }
      F = S_(0, 1, -2.4); break; }
    // ---------------- B: the pill in the tea; 24 hours ----------------
    case 'B_pill': { cand.at(CAND_POS.x, 0, CAND_POS.z).set({ arms: 'down' }); rival.at(-1.05, 0, -1.55).set({ arms: n < CUE.PILL + 6 ? 'reach' : 'hips' }); rival.flip = true;
      named = [{ c: rival, f0: CUE.RIVAL - 8, f1: CUE.RIVAL + 14 }];
      const u = clamp01((n - (CUE.PILL - 14)) / 14); if (u > 0 && u < 1) { pill.visible = true; pill.position.copy(cupG.getWorldPosition(V(0, 0, 0))).add(V(0, 0.42 * (1 - u * u), 0)); pill.rotation.set(n * 0.3, 0, n * 0.2); }
      if (n >= CUE.PILL && n < CUE.PILL + 26) { ripple.visible = true; const k = (n - CUE.PILL) / 26; ripple.scale.setScalar(1 + k * 3); ripple.material.opacity = 0.8 * (1 - k); }
      keyed(n, [[192, S_(-0.7, 1.55, -0.3), RH().add(V(0.0, -0.2, 0)), 46], [230, S_(-0.8, 1.5, -0.55), RH().add(V(0.05, -0.3, 0)), 44], [256, S_(-0.75, 1.3, -1.05), W_(cupG, V(0, 0.12, 0)), 40], [282, S_(-0.62, 1.12, -1.4), W_(cupG, V(0, 0.06, 0)), 36]], 0.6);
      F = S_(-0.4, 0.9, -1.9); break; }
    case 'B_24': { drawLed(n, 'clock'); cand.at(CAND_POS.x, 0, CAND_POS.z).set({ arms: n < 330 ? 'cup' : 'down' }); seatAudience(n); liveBug = 1;
      keyed(n, [[283, S_(0.9, 1.55, 0.6), CH().add(V(0, 0.05, 0)), 50], [403, S_(0.5, 1.6, -0.2), CH().add(V(0, 0.0, 0)), 48]]); F = S_(0, 1.3, -3); break; }
    // ---------------- C: the questions ----------------
    case 'C_bread': case 'C_prom': case 'C_power': { cand.at(CAND_POS.x, 0, CAND_POS.z).set({ arms: 'down', talk: talk(n, (n >= CUE.DUNNO && n < CUE.DUNNO + 20) || (n >= CUE.P3 && n < CUE.P3 + 24) || (n >= CUE.PAY && n < CUE.PAY + 30)) });
      reporter.at(1.5, 0, -0.75).set({ arms: 'point', talk: talk(n, (n >= CUE.BREAD && n < CUE.BREAD + 40) || (n >= CUE.PROM && n < CUE.PROM + 50) || (n >= CUE.POWER && n < CUE.POWER + 36)) }); seatAudience(n); liveBug = 1;
      if (id === 'C_prom') { drawLed(n, n >= CUE.P3 ? 'score' : 'live'); }
      if (id === 'C_bread') keyed(n, [[404, S_(2.3, 1.9, 1.4), S_(0.85, 0.85, -1.6), 50], [477, S_(2.0, 1.85, 1.1), S_(0.7, 0.85, -1.7), 48]]);
      if (id === 'C_prom') keyed(n, [[478, S_(1.0, 1.9, 0.9), S_(0, 1.2, -3.5), 52], [562, S_(0.6, 2.0, 0.6), S_(0, 1.25, -4.2), 52]]);
      if (id === 'C_power') keyed(n, [[563, S_(0.5, 1.7, 0.2), CH().add(V(0, -0.05, 0)), 44], [610, S_(-1.0, 2.2, 1.6), W_(bleachers, V(0, 0.9, 0.6)), 52], [649, S_(-1.4, 2.3, 1.8), W_(bleachers, V(0.2, 1.0, 0.9)), 50]]);
      F = S_(0, 1, -1.5); break; }
    // ---------------- D: the HQ — the rating falls ----------------
    case 'D_graph': { drawGraph(n); staff[0].at(-1.8, 0, -2.6).set({ arms: n > CUE.R7 ? 'facepalm' : 'tablet' }); staff[1].at(1.7, 0, -2.4).set({ arms: 'phoneEar' });
      keyed(n, [[650, HQ_(0.3, 1.8, 2.6), HQ_(0, 1.9, -4.8), 54], [710, HQ_(-0.6, 1.75, 1.6), HQ_(-0.2, 1.8, -4.8), 52], [764, HQ_(0.4, 1.7, 0.9), headOf(staff[1])().add(V(-0.8, -0.1, 0)), 50]]); F = HQ_(0, 1, -3); break; }
    // ---------------- E: the rival's champagne ----------------
    case 'E_champ': { rival.group.removeFromParent(); rv.add(rival.group); rival.at(1.9, 0, -1.45).set({ arms: n < CUE.CHAMP + 8 ? 'hips' : 'cup', talk: talk(n, n >= CUE.BURIED && n < CUE.BURIED + 36) });
      named = [{ c: rival, f0: 765, f1: 782 }];
      const pop = n - (CUE.CHAMP + 6); if (pop >= 0) { cork.position.set(0.3 * pop * 0.08, 0.45 + Math.min(2.5, pop * 0.12) - pop * pop * 0.002, 0); foam.visible = pop < 60; const fp = foamGeo.attributes.position; for (let i = 0; i < 300; i++) { const a = i * 2.4, sp = (i % 17) / 17; fp.setXYZ(i, Math.cos(a) * 0.04 * (pop * 0.02) * sp, 0.42 + (pop * 0.012) * sp * 3 - ((pop * 0.02) * sp) ** 2 * 2, Math.sin(a) * 0.04 * pop * 0.02 * sp); } fp.needsUpdate = true; }
      keyed(n, [[765, RV_(0.6, 1.75, 2.0), RH().add(V(0.35, -0.25, 0)), 48], [800, RV_(1.4, 1.75, 0.6), RH().add(V(-0.1, -0.45, 0)), 44], [840, RV_(0.3, 1.9, 1.2), RH().add(V(0.2, -0.3, 0)), 48], [883, RV_(1.0, 1.65, 1.6), RV_(1.0, 1.2, -3.0), 54]]); F = RV_(1.5, 1, -1.5); break; }
    // ---------------- F: the debate ----------------
    case 'F_debate': { cand.group.removeFromParent(); db.add(cand.group); cand.at(-1.6, 0, -2.6).set({ arms: 'down', talk: talk(n, n >= CUE.FEAR - 10 && n < 1050) });
      rival.group.removeFromParent(); db.add(rival.group); rival.at(1.6, 0, -2.6).set({ arms: 'crossed' }); named = [{ c: cand, f0: 920, f1: 945 }];
      dbAud.forEach((c, i) => { const r = Math.floor(i / 7), z = 1.2 + r * 1.1; c.sit(-3.6 + (i % 7) * 1.2, z, z - 0.22, 0.46, 0); });
      keyed(n, [[884, DB_(0.6, 2.2, 4.4), DB_(0, 1.2, -2.4), 52], [930, DB_(-0.4, 1.9, 2.4), headOf(cand)().add(V(0.3, -0.3, 0)), 48], [990, DB_(1.2, 1.8, 0.6), headOf(cand)().add(V(-0.2, -0.15, 0)), 44], [1056, DB_(-1.2, 1.6, 0.0), headOf(cand)().add(V(0, -0.08, 0)), 38]]); F = DB_(-1.6, 1, -2.4); break; }
    // ---------------- G: 51 % ----------------
    case 'G_win': { drawBig(n); confetti.visible = n >= CUE.P51; if (confetti.visible) confettiAt(n, CUE.P51); cand.group.removeFromParent(); wn.add(cand.group); cand.at(0, 0, -2.4).set({ arms: n >= CUE.WIN - 4 ? 'up' : 'down' });
      staff.forEach((c, i) => { c.group.removeFromParent(); wn.add(c.group); c.at(-1.4 + i * 2.8, 0, -1.8).set({ arms: n >= CUE.P51 + 10 ? 'up' : 'down' }); c.mesh.position.y = n >= CUE.WIN ? 0.03 * Math.abs(Math.sin((n + i * 7) * 0.35)) : 0; });
      focusBoards = n > 1100 && n < 1140 ? [{ name: '51 %', corners: () => cornersOf(big.mesh, 1.7, 1.1) }] : []; /* the number, not the whole wall */
      keyed(n, [[1057, WN_(0.3, 2.3, 4.6), WN_(0, 2.0, -5.8), 56], [1110, WN_(-0.6, 1.7, 3.4), WN_(0.1, 1.85, -5.8), 54], [1176, WN_(0.5, 1.75, 0.6), headOf(cand)().add(V(0, -0.25, 0)), 46]]); /* a new beat every ≤ 3.5 s */ F = WN_(0, 1, -2.5); break; }
    // ---------------- H: how did it work? — the mint ----------------
    case 'H_q': { qpop = smooth((n - CUE.HOW - 4) / 8) * (1 - smooth((n - 1244) / 4)); /* р13: the question is asked over the packs — no glide between rooms */
      rival.group.removeFromParent(); rv.add(rival.group); rival.at(3.35, 0, -2.6).set({ arms: 'hips' });
      keyed(n, [[1177, RV_(0.9, 1.75, 1.6), RV_(1.99, 1.12, -1.85), 50], [1212, RV_(1.95, 1.5, -0.7), RV_(1.99, 1.12, -1.85), 40], [1247, RV_(1.4, 1.9, 1.2), RV_(2.6, 1.35, -2.3), 48]]); F = RV_(2.4, 1, -2); break; }
    case 'H_mint': { rival.group.removeFromParent(); rv.add(rival.group); rival.at(3.35, 0, -2.6).set({ arms: 'facepalm' }); /* behind the bar, over the packs */ mintBar.visible = n >= CUE.MINT - 20;
      named = [{ c: rival, f0: CUE.MIXED - 18, f1: CUE.MIXED + 4 }]; focusBoards = n >= 1350 && n < CUE.MINT + 30 ? packs.map((p, i) => ({ name: ['ПРАВДА', "М'ЯТНІ"][i], corners: () => [V(-0.1, 0.061, -0.0625), V(0.1, 0.061, -0.0625), V(0.1, 0.061, 0.0625), V(-0.1, 0.061, 0.0625)].map(v => W_(p, v)) })) : [];
      keyed(n, [[1248, RV_(1.4, 1.9, 1.2), RV_(2.6, 1.35, -2.3), 48], [1300, RV_(2.65, 1.95, 0.6), RV_(2.7, 1.25, -2.2), 54], [1318, RV_(2.55, 1.9, 0.35), RV_(2.65, 1.22, -2.2), 52], [1350, RV_(1.99, 1.8, -0.4), W_(bar, V(-0.41, 1.08, 0.16)), 46], [1398, RV_(2.1, 1.65, -0.7), W_(bar, V(-0.38, 1.08, 0.26)), 40]], 0.5); F = RV_(2.4, 1, -2); break; }
    // ---------------- I: placebo — the brain switch ----------------
    case 'I_brain': { brainCard.visible = switchG.visible = true; drawLed(n, 'dark'); const f = smooth((n - CUE.BRAIN + 4) / 10); lever.rotation.z = lerp(0.6, -0.6, f);
      cand.at(2.6, 0, -4.9).set({ arms: 'down' }); cand.yaw = 0;
      keyed(n, [[1399, S_(-0.4, 2.05, -3.4), S_(-0.4, 2.0, -6.4), 50], [1460, S_(0.6, 2.0, -3.6), S_(0.65, 2.0, -6.4), 46], [1495, S_(0.7, 2.05, -4.9), S_(0.7, 2.05, -6.4), 40], [1540, S_(0.15, 2.1, -2.4), S_(0.12, 2.0, -6.4), 56]]); F = S_(0, 2, -6); break; }
    // ---------------- J: people believed; mints in the pocket ----------------
    case 'J_vote': { voters.forEach((c, i) => c.at(1.2 - i * 0.62, 0, 0.5 + (i % 2) * 0.35).set({ arms: i === 0 && n > CUE.PEOPLE ? 'letter' : 'down' })); voters[0].flip = true;
      keyed(n, [[1541, PL_(3.4, 1.9, 3.2), PL_(0.8, 1.0, -0.3), 50], [1620, PL_(-0.8, 1.7, 2.4), PL_(1.4, 1.1, -0.6), 46], [1699, PL_(2.4, 1.6, 1.4), PL_(1.6, 1.0, -0.6), 42]]); F = PL_(1, 1, 0); break; }
    case 'J_pocket': { drawBig(1176); /* every screen is redrawn in every shot that shows it — a stale canvas showed «38 %» */ cand.group.removeFromParent(); wn.add(cand.group); cand.at(0, 0, -2.4).set({ arms: n >= CUE.MINTS - 10 ? 'hips' : 'down' }); confetti.visible = true; confettiAt(n, CUE.P51);
      pocketMints.forEach(m => (m.visible = true)); named = [];
      keyed(n, [[1700, WN_(0.25, 1.7, -0.6), headOf(cand)().add(V(0, -0.15, 0)), 40], [1817, WN_(0.15, 1.45, -1.1), W_(cand.mesh, px2local(305, 520)), 34]], 0.6); F = WN_(0, 1, -2.4); break; }
  }
  applyMood(id, F); if ('ABC'.includes(id[0])) bloom.threshold = 7.0;
  if (id === 'F_debate' && rival.group.visible) { practical.position.copy(headOf(rival)()).add(V(-0.2, 0.1, 0.45)); practical.color.set(0xff7a30); practical.intensity = 3.5; practical.distance = 2.0; } /* р13: the second podium lies outside the spotlight — a warm practical on the rival */
  if (id === 'G_win') { practical.position.copy(headOf(cand)()).add(V(0.3, 0.2, 0.6)); practical.color.set(0xff8a40); practical.intensity = 2.0; practical.distance = 2.0; } /* р13: the LED wall's bloom tinted faces blue (head-cold b 7–8) */
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); });
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays: the broadcast bug «● НАЖИВО» (the hook), the question mark ----------
function overlays(ctx, id, n) {
  if (liveBug) { const blink = (n >> 4) % 2 ? 1 : 0.55; ctx.save(); const s = H * 0.03; ctx.font = `900 ${s}px Inter`; const w = ctx.measureText('НАЖИВО').width + s * 2.1;
    ctx.fillStyle = 'rgba(200,30,40,0.92)'; ctx.beginPath(); ctx.roundRect(W * 0.07, H * 0.06, w, s * 1.6, s * 0.3); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${blink})`; ctx.beginPath(); ctx.arc(W * 0.07 + s * 0.75, H * 0.06 + s * 0.8, s * 0.3, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('НАЖИВО', W * 0.07 + s * 1.4, H * 0.06 + s * 1.15); ctx.restore(); }
  if (qpop > 0) { const s = 0.6 + 0.4 * qpop + Math.sin(n * 0.4) * 0.03; ctx.save(); ctx.translate(W * 0.76, H * 0.2); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.14}px Inter`; ctx.lineWidth = H * 0.012;
    ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 0); ctx.restore(); }
}

// ---------- living camera (STYLE §5.6) ----------
const TAKE_CUTS = new Set(TAKE_STARTS);
const GLIDE = 20;
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { camera.position.x += 0.006 * Math.sin(n * 0.031) + 0.002 * Math.sin(n * 0.083 + 1.3); camera.position.y += 0.004 * Math.sin(n * 0.027 + 0.7) + 0.002 * Math.sin(n * 0.071); }
let gliding = false;
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0)); gliding = !!from;
  if (from) { const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const lift = Math.min(0.2, from.p.distanceTo(to.p) * 0.2) * Math.sin(Math.PI * k2);
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y = Math.min(camera.position.y + lift, CEIL - 0.35); // [р11] never into the ceiling
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.rotateZ(0.026 * Math.sin(Math.PI * k2));
    camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
    cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); }); items.forEach(it => { if (it.group.visible) it.face(camera.position); }); }
  // [р11] a soft warm face light on the hero of the shot
  const hero = s.id[0] === 'E' || s.id[0] === 'H' || s.id === 'B_pill' ? rival : s.id === 'D_graph' ? staff[1] : cand;
  if (hero.group.visible) { const h = headOf(hero)(); faceL.position.copy(h).add(camera.position.clone().sub(h).normalize().multiplyScalar(0.45)).add(V(0.1, 0.1, 0)); faceL.color.set('BCEG'.includes(s.id[0]) ? 0xff6a1a : 0xff8438); faceL.intensity = 1.2; } /* р13: against a big blue LED wall the face needs a warmer (not stronger) light */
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
function guardHeadTone(n, ctx) { for (const h of visibleHeads()) { if (h.card !== cand && h.card !== rival) continue;
    const p = toScreen(h.pos()); if (p.z > 1 || p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95) continue;
    const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr = Math.abs(p.y - e.y) * H, ss = []; if (rr < 20) continue;
    for (let k = 0; k <= 4; k++) { const a = k * Math.PI / 4, px = ctx.getImageData(Math.round(p.x * W + Math.cos(a) * rr * 0.45) - 1, Math.round(p.y * H + Math.sin(a) * rr * 0.45) - 1, 3, 3).data;
      let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const s = lab(r / 9, g / 9, b / 9); if (s[0] >= 30 && s[0] <= 92) ss.push(s[2]); }
    if (ss.length < 3) continue; ss.sort((a, b) => a - b); const Bb = ss[ss.length >> 1]; if (Bb < 8) console.warn(`GUARD head-cold f=${n} ${h.name} b=${Bb.toFixed(0)}`); } }
let _camPrev = null, _camStill = 0;
function guardCamMove(n, isCut) { const p = camera.position.clone(), q = V(0, 0, -1).applyQuaternion(camera.quaternion);
  if (_camPrev && !isCut && _camPrev.n === n - 1) { const dp = p.distanceTo(_camPrev.p), da = q.angleTo(_camPrev.q); _camStill = (dp < 0.0015 && da < 0.0006) ? _camStill + 1 : 0;
    if (_camStill === 36) console.warn(`GUARD cam-still f=${n}`); } else _camStill = 0;
  _camPrev = { p, q, n }; }
function guardNamed(n) { for (const k of named) { if (n < k.f0 || n > k.f1) continue; const c = toScreen(headOf(k.c)());
    if (c.z > 1 || c.x < 0.12 || c.x > 0.88 || c.y < 0.08 || c.y > 0.62) console.warn(`GUARD named-offscreen f=${n} ${NAMES.get(k.c)} (${c.x.toFixed(2)},${c.y.toFixed(2)})`); } }
// [р11/р12] the camera never leaves the rooms: inside the building it stays ≥ 0.3 above the floor and ≥ 0.35 under the ceiling
function guardCamClear(n) { const p = camera.position; if (p.y < 0.3 || p.y > CEIL - 0.3) console.warn(`GUARD cam-inside f=${n} floor/ceiling y=${p.y.toFixed(2)}`); }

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
