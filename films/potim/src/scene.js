// «Потім» — the scene. STYLE.md rev. 11: living camera (§5.6), frame guards (§14.3), eye level or above (§5.1), acting tracks (§2.6), physical contact (§2.5).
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
import { drawCharacter, MYK_Y, MYK_O, WIFE, GRANDSON, OLYA } from './characters.js';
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
      c = c*0.98 + vec3(0.021,0.018,0.015); /* р14 potim: lifted blacks (crush ≤ 3) */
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



// ======================= «ПОТІМ»: THE HOUSE =======================
// Two rooms (STYLE §0.33 р14 — economy): the attic (x 0) and the bedroom (x X_BR). Floor y 0 in both.
// р14 prevention from day one: textures at real scale, overlay planes ≥ 6 cm, a warm face light in every shot.
const X_BR = 30;
const house = new THREE.Group(); scene.add(house);
const HR = rng(1515);
const SANS = (g, size, weight = 900) => (g.font = `${weight} ${size}px Inter`);
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const planks = (base, seed, w = 1024, h = 1024) => canvasTex(w, h, (g) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let y = 0; y < h; y += 64) { g.fillStyle = r() < 0.5 ? `rgba(${r() * 40},${r() * 25},0,${0.25 + r() * 0.3})` : `rgba(230,190,140,${0.1 + r() * 0.2})`; g.fillRect(0, y, w, 64); g.fillStyle = 'rgba(30,16,6,0.75)'; g.fillRect(0, y, w, 8); /* р14: seams wide enough to survive 270 px, planks vary */
    for (let x = r() * 300; x < w; x += 220 + r() * 300) { g.fillRect(x, y, 7, 64); g.fillStyle = 'rgba(30,18,8,0.7)'; g.beginPath(); g.arc(x + 12, y + 32, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(40,24,10,0.6)'; } }
  fbm(g, w, h, seed + 1, ['rgba(90,60,30,0.4)', 'rgba(200,170,120,0.3)'], 9000, 1, 4);
  g.strokeStyle = 'rgba(60,36,16,0.25)'; g.lineWidth = 1.5; for (let i = 0; i < 260; i++) { const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x < w; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3); g.stroke(); } });
const atticWood = texMat(tile(planks('#9a7048', 201), 4, 4), { bumpScale: 1.6, rough: 0.8 }); /* р14: one decisive detail fix — real plank scale */
const floorWood = texMat(tile(planks('#8a5e3a', 202), 8, 8), { bumpScale: 1.4, rough: 0.7 });
const beamM = texMat(tile(woodTex('#6a4428', 203), 1, 3), { bumpScale: 1.0, rough: 0.7 });

// ======================= THE ATTIC (x 0): a gable roof, rafters, a round window with a dust beam =======================
const attic = new THREE.Group(); house.add(attic);
mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), floorWood, attic, V(0, 0, 0), { cast: false });
const RIDGE = 3.4, EAVE = 0.6, HALFW = 3.2;
for (const s of [-1, 1]) { const len = Math.hypot(HALFW, RIDGE - EAVE); const roof = mesh(new THREE.PlaneGeometry(len, 8), atticWood, attic, V(s * HALFW / 2, (RIDGE + EAVE) / 2, 0)); roof.rotation.set(-Math.PI / 2, s * Math.atan2(RIDGE - EAVE, HALFW), 0, 'YXZ'); roof.material.side = THREE.DoubleSide; }
/* р14 detail: purlins along both slopes + gable studs — big, contrasty edges that survive 270 px */
for (const s of [-1, 1]) for (const t of [0.22, 0.48, 0.74]) { const x = s * HALFW * (1 - t), y = EAVE + (RIDGE - EAVE) * t - 0.07; const p = mesh(rbox(0.1, 0.12, 8, 0.01), beamM, attic, V(x, y, 0)); p.rotation.z = s * Math.atan2(RIDGE - EAVE, HALFW); }
for (const z of [-3.97, 3.97]) for (const x of [-2.2, -1.1, 1.1, 2.2]) { const hgt = EAVE + (RIDGE - EAVE) * (1 - Math.abs(x) / HALFW); mesh(rbox(0.09, hgt, 0.05, 0.01), beamM, attic, V(x, hgt / 2, z)); }
for (const s of [-1, 1]) { const wall = mesh(new THREE.PlaneGeometry(2 * HALFW, RIDGE), atticWood, attic, V(0, RIDGE / 2, s * 4)); wall.rotation.y = s > 0 ? Math.PI : 0; }
for (let z = -3.5; z <= 3.5; z += 1.0) for (const s of [-1, 1]) { const rafter = mesh(rbox(0.1, Math.hypot(HALFW, RIDGE - EAVE), 0.12, 0.02), beamM, attic, V(s * HALFW / 2, (RIDGE + EAVE) / 2 - 0.06, z)); rafter.rotation.z = s * (Math.PI / 2 - Math.atan2(RIDGE - EAVE, HALFW)); }
mesh(rbox(0.16, 0.16, 8, 0.02), beamM, attic, V(0, RIDGE - 0.1, 0)); mesh(rbox(6.0, 0.14, 0.14, 0.02), beamM, attic, V(0, 2.1, -1.2)); // ridge + a collar beam
// the round window on the back gable (z −4): a bright disc + frame, the light comes through it
const winDisc = mesh(new THREE.CircleGeometry(0.42, 32), glowM(6, 5.4, 4.2), attic, V(0.6, 2.0, -3.98), { cast: false }); winDisc.userData.card = true;
mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 32), beamM, attic, V(0.6, 2.0, -3.96)); for (const r of [0, Math.PI / 2]) { const bar = mesh(rbox(0.86, 0.04, 0.04, 0.01), beamM, attic, V(0.6, 2.0, -3.95)); bar.rotation.z = r; }
const beamCone = mesh(new THREE.CylinderGeometry(0.4, 1.1, 4.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }), attic, V(0.4, 1.1, -2.3), { cast: false, receive: false });
beamCone.rotation.x = 1.05; beamCone.userData.card = true;
const dustTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 30); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dustGeo = new THREE.BufferGeometry(); { const N = 600, p = new Float32Array(N * 3); for (let i = 0; i < 260; i++) { p[i * 3] = (HR() - 0.5) * 1.6 + 0.4; p[i * 3 + 1] = 0.3 + HR() * 2.2; p[i * 3 + 2] = -3.6 + HR() * 3.4; } dustGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); }
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dustTex, size: 0.028, transparent: true, depthWrite: false, color: new THREE.Color(5, 4.4, 3.4) })); /* motes in the sunbeam: the attic's real highlights */ attic.add(dust);
// attic clutter (р13: the room is full of life): suitcases, a trunk, skis, jars on a shelf, an old lamp, a rocking horse, a mirror
const leather = std(0x6a3a22, { roughness: 0.5, envMapIntensity: 1.3 }), canvasM = std(0x8a8a6a, { roughness: 0.9 });
for (const [x, z, w, h, d, m, ry] of [[-2.2, -2.8, 0.7, 0.45, 0.4, leather, 0.3], [-2.25, -2.7, 0.6, 0.35, 0.36, canvasM, 0.4], [2.2, -2.9, 1.0, 0.6, 0.55, beamM, -0.2], [-2.3, 1.6, 0.8, 0.5, 0.5, leather, 1.2]]) {
  const b = mesh(rbox(w, h, d, 0.04), m, attic, V(x, h / 2, z)); b.rotation.y = ry; if (m === leather) mesh(rbox(w * 0.3, 0.04, 0.06, 0.01), std(0xd8b040, { metalness: 0.7, roughness: 0.3 }), b, V(0, h / 2, 0)); }
mesh(rbox(0.5, 0.5, 0.5, 0.03), leather, attic, V(-2.2, 0.95, -2.75)).rotation.y = 0.2;
for (let i = 0; i < 2; i++) { const ski = mesh(rbox(0.08, 1.7, 0.02, 0.01), std([0xc8282e, 0x2a6ac8][i], { roughness: 0.4 }), attic, V(2.7 - i * 0.12, 0.95, 0.8)); ski.rotation.z = 0.25; }
const shelf = new THREE.Group(); shelf.position.set(2.0, 0, 2.6); shelf.rotation.y = -0.4; attic.add(shelf); for (const y of [0.4, 0.8, 1.2]) mesh(rbox(1.0, 0.04, 0.3, 0.01), beamM, shelf, V(0, y, 0));
for (let i = 0; i < 9; i++) mesh(lathe([[0, 0], [0.06, 0], [0.065, 0.14], [0.04, 0.18], [0, 0.18]], 16), new THREE.MeshStandardMaterial({ color: [0x8ab060, 0xc86a3a, 0xe8c050][i % 3], roughness: 0.1, transparent: true, opacity: 0.8, envMapIntensity: 2.5 }), shelf, V(-0.38 + (i % 3) * 0.38, 0.42 + Math.floor(i / 3) * 0.4, 0));
const lampOld = new THREE.Group(); lampOld.position.set(-1.6, 0, -1.6); attic.add(lampOld); mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), std(0x3a3a3a, { metalness: 0.6 }), lampOld, V(0, 0.7, 0)); mesh(new THREE.CylinderGeometry(0.15, 0.28, 0.28, 16, 1, true), std(0xd8b880, { roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffc070, emissiveIntensity: 4 }), lampOld, V(0, 1.45, 0)); mesh(new THREE.SphereGeometry(0.045, 12, 8), glowM(9, 7, 4), lampOld, V(0, 1.38, 0));
/* р14 highlights from real sources: the low sun through the round window lies on the rug by the box */
const sunPatch = mesh(new THREE.PlaneGeometry(1.3, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 160, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), color: new THREE.Color(1.5, 1.25, 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), attic, V(0.95, 0.075, -1.35), { cast: false, receive: false }); sunPatch.rotation.y = 0.3; sunPatch.userData.card = true;
// the hatch with a ladder (F): a square hole in the floor at the front, the ladder going down
const hatch = new THREE.Group(); hatch.position.set(1.4, 0, 1.8); attic.add(hatch); mesh(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2), std(0x0a0806), hatch, V(0, 0.065, 0), { cast: false }); mesh(new THREE.PlaneGeometry(0.84, 0.14).rotateX(-Math.PI / 2), glowM(5, 4.2, 3), hatch, V(0, 0.068, -0.37), { cast: false }); /* р14: light from the lit room below the hatch */
for (const sx of [-1, 1]) mesh(rbox(0.06, 0.06, 0.96, 0.01), beamM, hatch, V(sx * 0.48, 0.07, 0)); for (const sz of [-1, 1]) mesh(rbox(0.96, 0.06, 0.06, 0.01), beamM, hatch, V(0, 0.07, sz * 0.48));
for (const sx of [-1, 1]) mesh(rbox(0.05, 1.6, 0.05, 0.01), beamM, hatch, V(sx * 0.25, -0.2, 0.25)).rotation.x = -0.2; for (let k = 0; k < 4; k++) mesh(rbox(0.5, 0.03, 0.05, 0.01), beamM, hatch, V(0, 0.4 - k * 0.3, 0.32 - k * 0.06));
// the stool (H): Mykola sits on it with the guitar
const stool = new THREE.Group(); stool.position.set(-0.7, 0, -0.6); attic.add(stool); mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), beamM, stool, V(0, 0.45, 0)); for (let k = 0; k < 3; k++) { const a = k * 2.1; mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.46, 8), beamM, stool, V(Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14)).rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); }
// the calendar on the collar beam (E): the year flips 1990 → 2024
const cal = dyn(256, 320); const calMesh = mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshStandardMaterial({ map: cal.t, roughness: 0.7 }), attic, V(-1.0, 1.75, -1.12), { cast: false });
function drawCal(year) { const g = cal.g; g.fillStyle = '#f4efe2'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#c8282e'; g.fillRect(0, 0, 256, 70); g.fillStyle = '#fff'; SANS(g, 40); g.textAlign = 'center'; g.fillText('КАЛЕНДАР', 128, 50);
  g.fillStyle = '#2a1d17'; fitText(g, String(year), 220, 900, 110); g.fillText(String(year), 128, 190); g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let y = 220; y < 310; y += 18) { g.beginPath(); g.moveTo(20, y); g.lineTo(236, y); g.stroke(); } cal.t.needsUpdate = true; }
drawCal(1990);
// Olya's wedding photo pinned to the beam (E)
const photoTex = canvasTex(320, 400, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8d8e8'; g.fillRect(20, 20, w - 40, h - 90); g.fillStyle = '#7a9a6a'; for (let x = 30; x < w - 30; x += 26) { g.beginPath(); g.arc(x, 200 + (x % 3) * 8, 22, 0, 7); g.fill(); } g.fillStyle = '#e8e0d0'; g.fillRect(130, 90, 60, 120); g.fillStyle = '#d8a030'; g.beginPath(); g.arc(160, 90, 24, Math.PI, 0); g.fill(); g.fillRect(158, 50, 4, 20); g.fillStyle = '#9a8a7a'; g.fillRect(20, 250, w - 40, 60); g.strokeStyle = '#c8b898'; g.lineWidth = 3; for (let x = 20; x < w - 20; x += 24) g.strokeRect(x, 250, 24, 14);
  g.drawImage(drawCharacter({ ...OLYA, expr: 'happy' }), 30, 30, 140, 280); g.drawImage(drawCharacter({ color: '#2a2a3a', outfit: 'vest', hair: 'short', hairColor: '#2a1d17', expr: 'smile', arms: 'down' }), 150, 30, 140, 280);
  g.fillStyle = '#5a3a22'; SANS(g, 30, 700); g.textAlign = 'center'; g.fillText('Оля + Петро', w / 2, h - 30); });
const photo = mesh(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.6 }), attic, V(0.0, 1.75, -1.12), { cast: false });

// ======================= THE BOX «ПОТІМ» =======================
const box = new THREE.Group(); box.position.set(0.3, 0, -1.9); attic.add(box);
const cardboard = (label, strike) => canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); fbm(g, w, h, 205, ['rgba(120,80,40,0.35)', 'rgba(230,200,150,0.35)'], 5000, 1, 4); g.fillStyle = 'rgba(120,80,40,0.18)'; for (let x = 0; x < w; x += 7) g.fillRect(x, 0, 2, h); /* corrugation */
  g.strokeStyle = 'rgba(110,70,30,0.6)'; g.lineWidth = 3; for (let x = 0; x < w; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 8); g.stroke(); } g.fillStyle = 'rgba(200,180,140,0.8)'; g.fillRect(0, h / 2 - 22, w, 44); /* tape */
  g.strokeStyle = 'rgba(60,40,20,0.7)'; g.lineWidth = 3; g.strokeRect(20, 20, 90, 60); g.beginPath(); g.moveTo(40, 30); g.lineTo(40, 70); g.moveTo(30, 40); g.lineTo(50, 30); g.lineTo(70, 40); g.stroke(); /* «this side up» */
  g.fillStyle = 'rgba(60,40,20,0.55)'; SANS(g, 22, 700); g.textAlign = 'left'; g.fillText('КРИХКЕ', w - 140, 50); g.fillText('№ 34', 24, h - 24);
  g.strokeStyle = 'rgba(90,60,30,0.45)'; g.lineWidth = 4; for (const [x, y, r] of [[380, 230, 34], [400, 250, 22], [90, 140, 26]]) { g.beginPath(); g.arc(x, y, r, 0.3, 5.9); g.stroke(); } /* mug rings */
  g.fillStyle = 'rgba(236,228,206,0.95)'; g.fillRect(w - 170, h - 96, 150, 76); g.fillStyle = 'rgba(40,40,40,0.8)'; for (let k = 0; k < 4; k++) g.fillRect(w - 160, h - 86 + k * 16, 120 - k * 22, 5); for (let x = w - 160; x < w - 40; x += 5) if ((x * 7) % 3) g.fillRect(x, h - 34, 2, 10); /* shipping label + barcode */
  g.fillStyle = 'rgba(200,180,140,0.85)'; g.save(); g.translate(0, 0); g.rotate(-0.6); g.fillRect(-40, 60, 140, 34); g.restore(); g.save(); g.translate(w, h); g.rotate(-0.6); g.fillRect(-100, -50, 140, 34); g.restore(); /* corner tapes */
  g.fillStyle = '#f4efe2'; g.save(); g.translate(w - 90, h - 70); g.rotate(-0.1); g.fillRect(-50, -26, 100, 52); g.fillStyle = '#2a3a8a'; g.font = 'italic 700 22px serif'; g.textAlign = 'center'; g.fillText('Миколине', 0, 6); g.restore();
  g.strokeStyle = 'rgba(80,50,20,0.25)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = (i * 97) % w, y = (i * 53) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y + 8); g.stroke(); } /* scuffs */
  g.fillStyle = '#2a1d17'; g.textAlign = 'center'; fitText(g, label, w - 80, 900, 120); g.fillText(label, w / 2, strike ? h / 2 - 20 : h / 2 + 40);
  if (strike) { g.strokeStyle = '#c8282e'; g.lineWidth = 14; g.beginPath(); g.moveTo(60, h / 2 - 50); g.lineTo(w - 60, h / 2 - 50); g.stroke(); g.fillStyle = '#c8282e'; fitText(g, 'ЗАРАЗ', w - 120, 900, 110); g.fillText('ЗАРАЗ', w / 2, h - 40); } });
const boxTexLater = cardboard('ПОТІМ', false), boxTexNow = cardboard('ПОТІМ', true);
const boxFront = new THREE.MeshStandardMaterial({ map: boxTexLater, roughness: 0.9 }), boxSide = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); fbm(g, w, h, 206, ['rgba(120,80,40,0.35)', 'rgba(230,200,150,0.35)'], 3000, 1, 4); g.fillStyle = 'rgba(120,80,40,0.2)'; for (let x = 0; x < w; x += 7) g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(200,180,140,0.8)'; g.fillRect(0, h / 2 - 18, w, 36); }), roughness: 0.9 });
const BW = 0.7, BH = 0.5, BD = 0.5;
const openTop = new THREE.MeshBasicMaterial({ visible: false }); const boxIn = std(0xa8804e, { roughness: 0.9, side: THREE.BackSide });
const boxBody = mesh(new THREE.BoxGeometry(BW, BH, BD), [boxSide, boxSide, openTop, boxSide, boxFront, boxSide], box, V(0, BH / 2, 0)); /* р14: the top is open — a closed top hid the contents from above */
mesh(new THREE.BoxGeometry(BW - 0.01, BH - 0.01, BD - 0.01), boxIn, box, V(0, BH / 2, 0), { cast: false }); /* the inside walls */ // the front (+z) carries the label
const flaps = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(s * BW / 2, BH, 0); box.add(pv); const f = mesh(rbox(BW / 2, 0.01, BD, 0.003), boxSide, pv, V(-s * BW / 4, 0, 0)); return { pv, s }; });
const inner = mesh(new THREE.BoxGeometry(BW - 0.03, 0.02, BD - 0.03), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c8bca0'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; SANS(g, 44, 900); g.fillText('ВІСТІ', 20, 50); for (let c = 0; c < 3; c++) for (let y = 80; y < h - 10; y += 11) { g.fillStyle = `rgba(40,40,40,${0.35 + (y % 3) * 0.1})`; g.fillRect(16 + c * 166, y, 140 - ((y * 7 + c * 13) % 40), 5); } g.fillStyle = '#7a7060'; g.fillRect(190, 120, 140, 100); }), roughness: 0.9 }), box, V(0, BH - 0.06, 0), { cast: false }); /* р14 detail: the box is lined with an old newspaper */ // the visible floor of the contents
const boxGlow = new THREE.PointLight(0xffc070, 0, 2.5, 1.6); boxGlow.position.set(0, BH + 0.15, 0); box.add(boxGlow);
const glowDisc = mesh(new THREE.PlaneGeometry(BW - 0.04, BD - 0.04).rotateX(-Math.PI / 2), glowM(3, 2.2, 1.2), box, V(0, BH - 0.045, 0), { cast: false }); glowDisc.userData.card = true;
function openBox(k) { flaps.forEach(({ pv, s }) => (pv.rotation.z = -s * k * 2.1)); /* flaps fold OUT, not over the box */ inner.visible = glowDisc.visible = k > 0.2; ticket.visible = book.visible = letter.visible = k > 0.5; }
// the contents: the guitar, the ticket «МОРЕ», the English book, the letter «Олі»
const guitar = new THREE.Group(); attic.add(guitar);
const gBodyM = new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b8702e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(${x % 9 ? 90 : 230},${x % 9 ? 50 : 160},20,${0.25 + 0.2 * Math.sin(x * 0.7)})`; g.fillRect(x + Math.sin(x) * 2, 0, 1.5, h); } }), roughness: 0.35, envMapIntensity: 1.5 }) /* р14 detail: spruce grain */, gNeckM = std(0x4a2a14, { roughness: 0.5 });
for (const [y, r] of [[0, 0.17], [0.2, 0.13]]) { const b = mesh(new THREE.CylinderGeometry(r, r, 0.08, 28).rotateX(Math.PI / 2), gBodyM, guitar, V(0, y, 0)); }
mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.082, 20).rotateX(Math.PI / 2), std(0x1a1008), guitar, V(0, 0.1, 0.001));
for (const [r, c] of [[0.062, 0x2a1a0a], [0.07, 0xe8d8b0], [0.078, 0x2a1a0a]]) mesh(new THREE.TorusGeometry(r, 0.003, 4, 32), std(c), guitar, V(0, 0.1, 0.042)); /* rosette */
for (const [y, r] of [[0, 0.17], [0.2, 0.13]]) for (const z of [0.04, -0.04]) mesh(new THREE.TorusGeometry(r, 0.005, 4, 40), std(0xf0e4c8), guitar, V(0, y, z)); /* binding */
mesh(rbox(0.12, 0.02, 0.012, 0.004), std(0x1a1008), guitar, V(0, -0.08, 0.045)); /* bridge */
for (let k = 1; k < 12; k++) mesh(new THREE.BoxGeometry(0.06, 0.003, 0.004), std(0xd8d0c0, { metalness: 0.8, roughness: 0.3 }), guitar, V(0, 0.82 - 0.5 * (1 - Math.pow(2, -k / 6)) * 1.05, 0.037)); /* frets */
mesh(rbox(0.06, 0.5, 0.03, 0.01), gNeckM, guitar, V(0, 0.52, 0.02)); mesh(rbox(0.09, 0.12, 0.03, 0.01), gNeckM, guitar, V(0, 0.82, 0.02));
const stringM = std(0xe8e4dc, { metalness: 0.9, roughness: 0.2, envMapIntensity: 3 }); for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.78, 4), stringM, guitar, V(-0.022 + k * 0.009, 0.45, 0.045));
function paperTex(draw) { return canvasTex(320, 200, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); draw(g, w, h); }); }
const ticketCan = dyn(320, 160); function drawTicket(age) { const g = ticketCan.g, w = 320, h = 160; g.fillStyle = `rgb(${244 - age * 20},${239 - age * 50},${226 - age * 110})`; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a6ac8'; g.fillRect(0, 0, 60, h); g.fillStyle = '#fff'; SANS(g, 22); g.save(); g.translate(40, h / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('КВИТОК', 0, 0); g.restore();
  g.fillStyle = '#2a1d17'; g.textAlign = 'left'; SANS(g, 50); g.fillText('ДО МОРЯ', 80, 70); SANS(g, 28, 700); g.fillText('Київ → Одеса', 80, 110); g.fillText('1990', 80, 142); ticketCan.t.needsUpdate = true; }
drawTicket(0);
const ticket = mesh(new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshStandardMaterial({ map: ticketCan.t, roughness: 0.8, side: THREE.DoubleSide }), box, V(-0.12, BH - 0.035, 0.08), { cast: false }); ticket.rotation.set(-Math.PI / 2, 0, 0.3);
const book = mesh(new THREE.BoxGeometry(0.22, 0.04, 0.3), [std(0xf4efe2), std(0xf4efe2), new THREE.MeshStandardMaterial({ map: paperTex((g, w, h) => { g.fillStyle = '#2a6a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; SANS(g, 54); g.textAlign = 'center'; g.fillText('ENGLISH', w / 2, 90); SANS(g, 30, 700); g.fillText('для початківців', w / 2, 140); g.fillStyle = '#c8282e'; g.fillRect(0, 160, w, 10); g.fillStyle = '#f2c230'; g.fillRect(0, 174, w, 6); g.fillStyle = '#1a3a2a'; g.fillRect(20, 20, 10, 40); g.fillRect(14, 10, 22, 12); g.fillStyle = '#fff'; g.fillRect(w - 50, 186, 30, 8); }) }), std(0x2a6a4a), std(0x2a6a4a), std(0x2a6a4a)], box, V(0.15, BH - 0.035, -0.05));
book.rotation.set(0, 0.4, 0); /* flat, cover up (+y face) — р14: the first stills showed it standing up through the lid */
const letter = mesh(new THREE.PlaneGeometry(0.24, 0.15), new THREE.MeshStandardMaterial({ map: paperTex((g, w, h) => { g.strokeStyle = '#c8b090'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke(); g.fillStyle = '#c8282e'; g.beginPath(); g.arc(w / 2, h * 0.55, 18, 0, 7); g.fill();
  g.fillStyle = '#2a3a8a'; g.font = 'italic 700 40px serif'; g.textAlign = 'center'; g.fillText('Олі', w / 2, h - 30);
  for (let x = -20; x < w + 20; x += 24) for (const [y0, y1] of [[0, 12], [h - 12, h]]) { g.fillStyle = (x / 24) % 2 ? '#c8282e' : '#2a4a9a'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 12, y0); g.lineTo(x + 20, y1); g.lineTo(x + 8, y1); g.fill(); } /* airmail border */
  g.strokeStyle = '#8a8070'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(16, 140 + k * 16 - 40); g.lineTo(90, 140 + k * 16 - 40); g.stroke(); } g.fillStyle = '#c8a040'; g.fillRect(w - 66, 12, 52, 60); g.fillStyle = '#2a6a8a'; g.fillRect(w - 60, 18, 40, 48); g.strokeStyle = '#3a3a3a'; g.lineWidth = 2; g.beginPath(); g.arc(w - 70, 66, 26, 0, 7); g.stroke(); for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(w - 130, 52 + k * 7); g.quadraticCurveTo(w - 115, 46 + k * 7, w - 100, 52 + k * 7); g.stroke(); } }), roughness: 0.8, side: THREE.DoubleSide }), box, V(0.02, BH - 0.025, 0.12), { cast: false }); letter.rotation.set(-Math.PI / 2, 0, -0.2);

// р14 detail (level A: FAIL < 22 %): the attic is lived in — herbs and onions on the rafters, cobwebs, stacks of books and boxes, pictures, a rug
const herbM = std(0x7a8a4a, { roughness: 0.9 }), onionM = std(0xc8803a, { roughness: 0.6 }), stemM = std(0x5a4a2a);
for (let i = 0; i < 14; i++) { const x = -2.4 + (i % 7) * 0.8, z = i < 7 ? -0.6 : 1.0, top = EAVE + (RIDGE - EAVE) * (1 - Math.abs(x) / HALFW) - 0.15; const g = new THREE.Group(); g.position.set(x, top, z); attic.add(g);
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.35, 4), stemM, g, V(0, -0.17, 0)); if (i % 2) for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.2, 1), onionM, g, V((k % 2 - 0.5) * 0.06, -0.38 - k * 0.07, ((k * 7) % 3 - 1) * 0.03));
  else { const c = mesh(new THREE.ConeGeometry(0.1, 0.4, 8, 1, true), herbM, g, V(0, -0.45, 0)); c.rotation.x = Math.PI; } }
const webM = new THREE.LineBasicMaterial({ color: 0xe8e0d0, transparent: true, opacity: 0.55 });
for (const [x, y, z, sx] of [[-2.9, 0.9, -3.95, 1], [2.9, 0.9, -3.95, -1], [-2.9, 0.9, 3.95, 1]]) { const pts = []; for (let r = 1; r <= 4; r++) for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; pts.push(V(x + sx * Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.12, z)); }
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; pts.push(V(x, y, z), V(x + sx * Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z)); } const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), webM); attic.add(l); }
const bookCols = [0x8a2a2a, 0x2a4a8a, 0x2a6a4a, 0xc8a040, 0x6a3a6a, 0x3a3a3a];
for (const [x, z, n] of [[-1.0, -2.6, 9], [1.3, -2.5, 7], [-2.5, 0.2, 8], [2.4, -1.0, 6]]) for (let k = 0; k < n; k++) { const b = mesh(rbox(0.26 - (k % 3) * 0.02, 0.045, 0.2, 0.008), std(bookCols[(k + x * 3) % 6 | 0], { roughness: 0.7 }), attic, V(x + (k % 2) * 0.02, 0.025 + k * 0.047, z)); b.rotation.y = (k * 0.37) % 0.6 - 0.3; }
for (const [x, z, w, h, ry] of [[1.2, -3.4, 0.6, 0.5, 0.2], [1.35, -3.4, 0.5, 0.4, -0.3], [-1.6, 2.6, 0.7, 0.55, 0.5], [-0.6, 3.2, 0.5, 0.5, 0.1]]) { const bx = mesh(rbox(w, h, w * 0.8, 0.03), new THREE.MeshStandardMaterial({ map: cardboard(['ЗИМОВЕ', 'ІГРАШКИ', 'ПОСУД', 'ФОТО'][Math.abs(Math.round(x * 2)) % 4], false), roughness: 0.9 }), attic, V(x, h / 2 + (w === 0.5 && x > 1 ? 0.5 : 0), z)); bx.rotation.y = ry; }
for (const [x, y, w, h, c] of [[-1.6, 1.3, 0.5, 0.4, '#5a7a9a'], [1.9, 1.2, 0.4, 0.5, '#9a6a4a'], [-0.9, 2.3, 0.35, 0.3, '#6a8a5a']]) { const fr = mesh(rbox(w + 0.06, h + 0.06, 0.03, 0.01), beamM, attic, V(x, y, -3.97)); mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(80, 40, 18, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(0, 128); g.lineTo(50, 60); g.lineTo(90, 100); g.lineTo(128, 70); g.lineTo(128, 128); g.fill(); }), roughness: 0.6 }), attic, V(x, y, -3.95)); }
const rug = mesh(new THREE.PlaneGeometry(2.2, 1.5).rotateX(-Math.PI / 2), texMat(canvasTex(512, 360, (g, w, h) => { g.fillStyle = '#7a2a2a'; g.fillRect(0, 0, w, h); const c = ['#f2c230', '#2a4a7a', '#f4efe2'];
  for (let i = 0; i < 5; i++) { g.strokeStyle = c[i % 3]; g.lineWidth = 8; g.strokeRect(14 + i * 20, 14 + i * 20, w - 28 - i * 40, h - 28 - i * 40); } for (let x = 140; x < w - 120; x += 40) for (let y = 130; y < h - 120; y += 40) { g.fillStyle = c[(x + y) % 3]; g.fillRect(x - 6, y - 6, 12, 12); } }), { bumpScale: 0.8, rough: 0.95 }), attic, V(0.3, 0.065, -0.9), { cast: false });
// ======================= THE ZEIGARNIK BOARD (G_zeig): done vs unfinished, ×2 =======================
const board = dyn(768, 960); const boardMesh = mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshStandardMaterial({ map: board.t, roughness: 0.85 }), attic, V(-1.3, 1.25, -2.4), { cast: false }); boardMesh.rotation.y = 0.35;
mesh(rbox(1.3, 1.6, 0.05, 0.02), beamM, attic, V(-1.32, 1.25, -2.43)).rotation.y = 0.35;
function drawBoard(k) { const g = board.g, w = 768, h = 960; g.fillStyle = '#3a4c42'; g.fillRect(0, 0, w, h); fbm(g, w, h, 207, ['rgba(255,255,255,0.05)', 'rgba(0,0,0,0.1)'], 3000, 2, 8);
  g.fillStyle = 'rgba(255,255,255,0.88)'; SANS(g, 54); g.textAlign = 'center'; g.fillText('ПАМ\'ЯТЬ', w / 2, 80);
  const col = (x, label, n, alpha, size) => { g.globalAlpha = alpha; g.fillStyle = '#fff'; SANS(g, 40); g.fillText(label, x, 170); for (let i = 0; i < n; i++) { g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(x - size / 2, 220 + i * (size * 0.45), size, size * 0.38); } g.globalAlpha = 1; };
  col(w * 0.27, 'ЗРОБЛЕНО', 4, 0.35, 120); col(w * 0.73, 'НЕ ЗРОБЛЕНО', 4, 1, 170);
  if (k > 0) { g.globalAlpha = k; g.fillStyle = '#f2c230'; SANS(g, 220); g.fillText('×2', w * 0.73, h - 80); g.globalAlpha = 1; }
  board.t.needsUpdate = true; }
drawBoard(0);

// ======================= THE BEDROOM (x X_BR) =======================
const bed = new THREE.Group(); bed.position.set(X_BR, 0, 0); house.add(bed);
mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), floorWood, bed, V(0, 0, 0), { cast: false });
const wallpaper = texMat(tile(canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c8b898'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,90,60,0.4)'; g.lineWidth = 3;
  for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.beginPath(); g.ellipse(x + 32, y + 32, 14, 22, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x + 32, y + 10); g.lineTo(x + 32, y + 54); g.stroke(); } fbm(g, w, h, 208, ['rgba(255,255,255,0.15)', 'rgba(0,0,0,0.1)'], 2000, 2, 5); }), 7, 3), { bumpScale: 0.3, rough: 0.9 });
for (const [x, z, ry] of [[0, -3.5, 0], [-3.5, 0, Math.PI / 2], [3.5, 0, -Math.PI / 2]]) { const wl = mesh(new THREE.PlaneGeometry(7, 3), wallpaper, bed, V(x, 1.5, z)); wl.rotation.y = ry; }
mesh(new THREE.PlaneGeometry(7, 7).rotateX(Math.PI / 2), std(0xe8e0d0, { roughness: 0.9 }), bed, V(0, 3, 0), { cast: false });
// the bed: frame, mattress (top 0.55), blanket, two pillows; a carpet on the wall above it (very Ukrainian), two nightstands with lamps
const bedG = new THREE.Group(); bedG.position.set(0, 0, -2.3); bed.add(bedG);
mesh(rbox(1.7, 0.3, 2.1, 0.04), woodDark(), bedG, V(0, 0.2, 0)); mesh(rbox(1.7, 0.9, 0.08, 0.03), woodDark(), bedG, V(0, 0.75, -1.05));
mesh(rbox(1.6, 0.2, 2.0, 0.08), std(0xf4f0e8, { roughness: 0.85 }), bedG, V(0, 0.45, 0));
const blanket = mesh(rbox(1.66, 0.06, 1.3, 0.05), texMat(canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8a3a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c230'; g.lineWidth = 6; for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) { g.strokeRect(x + 12, y + 12, 40, 40); } }), { bumpScale: 0.6, rough: 0.9 }), bedG, V(0, 0.57, 0.33));
for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.3, 18, 10).scale(1.2, 0.35, 0.6), std(0xfaf8f2, { roughness: 0.9 }), bedG, V(sx * 0.4, 0.62, -0.75));
const carpet = mesh(new THREE.PlaneGeometry(2.4, 1.5), texMat(canvasTex(1024, 640, (g, w, h) => { g.fillStyle = '#7a1a22'; g.fillRect(0, 0, w, h); const c = ['#f2c230', '#2a4a8a', '#f4efe2', '#2a1d17'];
  for (let i = 0; i < 6; i++) { g.strokeStyle = c[i % 4]; g.lineWidth = 10; g.strokeRect(30 + i * 30, 30 + i * 30, w - 60 - i * 60, h - 60 - i * 60); }
  for (let x = 120; x < w - 100; x += 90) for (let y = 220; y < h - 200; y += 90) { g.fillStyle = c[(x + y) % 3]; g.beginPath(); g.moveTo(x, y - 30); g.lineTo(x + 30, y); g.lineTo(x, y + 30); g.lineTo(x - 30, y); g.closePath(); g.fill(); } }), { bumpScale: 1.0, rough: 0.95 }), bed, V(0, 1.75, -3.48), { cast: false });
for (const sx of [-1, 1]) { const ns = new THREE.Group(); ns.position.set(sx * 1.25, 0, -3.0); bed.add(ns); mesh(rbox(0.5, 0.55, 0.4, 0.03), woodDark(), ns, V(0, 0.275, 0));
  mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.3, 12), std(0xd8c8a0), ns, V(0, 0.7, 0)); mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.18, 16, 1, true), std(0xf4e0b0, { side: THREE.DoubleSide, emissive: 0xffc070, emissiveIntensity: 3.2 }), ns, V(0, 0.92, 0)); mesh(new THREE.SphereGeometry(0.035, 12, 8), glowM(9, 7, 4), ns, V(0, 0.86, 0)); } /* р14 highlights from real sources: the lamps are ON */
const bedLamp = new THREE.PointLight(0xffb060, 0, 5, 1.6); bedLamp.position.set(-1.25, 1.0, -3.0); bed.add(bedLamp);
const winB = mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ map: canvasTex(256, 300, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1430'); gr.addColorStop(1, '#2a3a6a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 37) % (h * 0.6), 2, 2); g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(w * 0.7, h * 0.25, 22, 0, 7); g.fill(); }) }), bed, V(3.48, 1.6, -1.0), { cast: false }); winB.rotation.y = -Math.PI / 2;
house.traverse(o => { if (o.isMesh && !o.userData.card) o.receiveShadow = true; });
function woodDark() { return texMat(tile(woodTex('#6a4226', 209), 1, 1), { bumpScale: 0.8, rough: 0.5 }); }

// ======================= CAST =======================
const mykY = new Card(MYK_Y, attic); mykY.scale0 = 0.8;
const mykO = new Card(MYK_O, attic); mykO.scale0 = 0.8;
const wife = new Card(WIFE, bed); wife.scale0 = 0.78;
const kid = new Card(GRANDSON, attic); kid.scale0 = 0.58;
const rungG = new THREE.Group(); rungG.position.set(1.4, -1.05, 2.0); attic.add(rungG); // [р10] he stands ON a ladder rung under the hatch
cards.forEach(c => (c.home = c.group.parent));
const NAMES = new Map([[mykY, 'Микола'], [mykO, 'Микола'], [wife, 'дружина'], [kid, 'онук']]);
const HEROES = new Set([mykY, mykO, wife, kid]);
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16 * (c.scale0 || 1) / 0.7, card: c });
const HERO = id => id === 'A_put' ? mykY : id === 'D_wife' ? (CUR_N < CUE.NOTHING - 4 ? wife : mykO) : id === 'H_find' ? kid : ['F_hatch', 'G_night', 'H_chord'].includes(id) ? mykO : null;
let CUR_N = 0;
// [р10] acting tracks
mykY.track = [[0, 'sad']];
mykO.track = [[0, 'neutral'], [CUE.NOTHING - 4, 'shy'], [CUE.PENSION + 6, 'worried'], [CUE.SCARED - 4, 'terror', 0.6], [CUE.WHY + 10, 'worried'], [CUE.TEACH + 4, 'shock', 0.7], [CUE.CHORD - 6, 'determined'], [CUE.LAUGH - 4, 'joy', 0.9]];
wife.track = [[0, 'neutral'], [CUE.RUSTLE - 6, 'listen'], [CUE.LATER2 + 4, 'eyeroll']];
kid.track = [[0, 'happy'], [CUE.TEACH - 4, 'hope'], [CUE.FALSE + 4, 'joy', 0.9]];
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen', 'hope']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.003; m.userData.card = true; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral') && !c.opts.glasses; };

// ======================= LIGHTS =======================
const hemi = new THREE.HemisphereLight(0xfff0dc, 0x5a4030, 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe0b0, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 }); scene.add(key, key.target);
const faceL = new THREE.PointLight(0xff8438, 0, 1.4, 2); scene.add(faceL); const faceL2 = new THREE.PointLight(0xff8438, 0, 1.4, 2); scene.add(faceL2);
// moods: the attic by day (sun through the round window), the attic at night (moon + the box glows), the bedroom at night (a bedside lamp), memory (warm)
function applyMood(m, F) {
  [hemi, key, boxGlow, bedLamp].forEach(L => (L.intensity = 0)); scene.background = new THREE.Color(0x1a1410); grade.uniforms.warm.value = 1.0; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  beamCone.visible = dust.visible = winDisc.visible = m === 'day' || m === 'mem';
  const sun = (off, col, k) => { key.position.copy(F).add(off); key.target.position.copy(F); key.color.set(col); key.intensity = k; key.target.updateMatrixWorld(); };
  if (m === 'day' || m === 'mem') { hemi.color.set(0xfff0dc); hemi.groundColor.set(0x6a4a30); hemi.intensity = 1.25; sun(V(0.3, 2.2, -6), 0xffe0b0, 3.2); renderer.toneMappingExposure = 0.85; if (m === 'mem') grade.uniforms.mem.value = 0.32; }
  if (m === 'night') { hemi.color.set(0x8a9ac8); hemi.groundColor.set(0x2a2028); hemi.intensity = 0.7; sun(V(0.3, 2.2, -6), 0x9ab0e8, 0.9); renderer.toneMappingExposure = 0.95; grade.uniforms.cold.value = 0.15; }
  if (m === 'bed') { hemi.color.set(0xb8a8c8); hemi.groundColor.set(0x3a2a20); hemi.intensity = 0.75; sun(V(3, 2.5, 1), 0x9ab0e8, 0.8); bedLamp.intensity = 7; renderer.toneMappingExposure = 0.95; }
  hemi.intensity *= 1.0; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); key.shadow.camera.updateProjectionMatrix();
}
const MOOD = id => id === 'A_put' ? 'mem' : ['C_whisper', 'I_quiet', 'I_now'].includes(id) ? 'night' : ['D_wife', 'G_night'].includes(id) ? 'bed' : 'day';

// ======================= CAMERA (eye level or above) =======================
let rollAmp = 0.016;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0003 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); }
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const W_ = (g, v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); };
const A_ = (x, y, z) => V(x, y, z), B_ = (x, y, z) => V(X_BR + x, y, z);
const BOXW = (x = 0, y = 0.5, z = 0) => W_(box, V(x, y, z));
function guitarInBox() { guitar.position.copy(BOXW(-0.02, 0.47, 0.0)); guitar.rotation.set(-Math.PI / 2, 0, 0.9); guitar.scale.setScalar(0.62); }
function rust(k) { stringM.color.setRGB(lerp(0.91, 0.55, k), lerp(0.89, 0.32, k), lerp(0.86, 0.16, k)); stringM.metalness = lerp(0.9, 0.3, k); }

// ======================= SHOTS =======================
let qpop = 0, focusBoards = [], named = [], stamp = null;
function setupShot(id, n, t) { CUR_N = n;
  cards.forEach(c => { c.reset(); if (c.group.parent !== c.home) { c.group.removeFromParent(); c.home.add(c.group); } }); items.forEach(i => i.reset());
  rollAmp = 0.016; qpop = 0; focusBoards = []; named = []; stamp = null; bloom.strength = 0.35; bloom.radius = 0.45; bloom.threshold = 5.0; faceL.intensity = 0;
  guitar.visible = true; guitar.scale.setScalar(1); boxFront.map = boxTexLater; { const aged = n > 790 ? 1 : 0; drawTicket(aged); rust(aged); drawCal(aged ? 2024 : 1990); } /* р14 proxy 2: after «роки» the box stays aged (was reset to 1990 every frame) */ drawBoard(0); photo.visible = true; calMesh.visible = id !== 'G_zeig'; /* the calendar hung in front of the board */ openBox(0);
  let F = A_(0.3, 0.6, -1.9);
  switch (id) {
    case 'A_put': { mykY.at(0.3, 0, -2.55).set({ arms: n < CUE.PUT ? 'hold' : 'down', talk: talk(n, n < 22) }); named = [{ c: mykY, f0: 30, f1: 50 }]; photo.visible = false;
      openBox(1); const u = smooth((n - CUE.PUT) / 26); guitar.position.lerpVectors(W_(mykY.mesh, px2local(360, 700)).add(V(0, 0, 0.25)), BOXW(-0.02, 0.47, 0), u); /* held low at his side: the face stays free */ guitar.rotation.set(-Math.PI / 2 * u, 0, 0.9 * u); guitar.scale.setScalar(lerp(1, 0.62, u));
      keyed(n, [[0, A_(0.75, 1.25, -0.5), BOXW(0, 0.8, -0.25), 46], [98, A_(0.6, 1.4, -0.75), BOXW(0, 0.7, -0.2), 44]], 0.6); break; }
    case 'B_box': { guitarInBox(); stamp = n >= CUE.Y34 ? { text: '34 РОКИ', x: 0.5, y: 0.2, k: smooth((n - CUE.Y34) / 6) } : null;
      keyed(n, [[99, A_(1.6, 1.6, 1.6), BOXW(0, 0.3, 0), 52], [217, A_(0.9, 1.5, 0.2), BOXW(0, 0.35, 0), 46]]); break; }
    case 'B_items': { openBox(1); guitarInBox(); const k = n < CUE.BOOK ? 0 : n < CUE.LETTER ? 1 : 2; const tgt = [ticket, book, letter][k].getWorldPosition(V(0, 0, 0));
      keyed(n, [[218, A_(0.1, 1.25, -1.15), BOXW(-0.12, 0.48, 0.08), 38], [270, A_(0.75, 1.2, -1.35), BOXW(0.15, 0.48, -0.05), 36], [296, A_(1.15, 1.7, -0.25), BOXW(0, 0.4, 0), 30], [345, A_(0.2, 1.05, -1.4), BOXW(0.02, 0.48, 0.12), 32], [385, A_(1.0, 1.4, -0.9), BOXW(0, 0.45, 0), 44]], 0.5); break; }
    case 'C_whisper': { guitarInBox(); openBox(0.18 + 0.05 * Math.sin(n * 0.3)); boxGlow.intensity = 2.0 + Math.sin(n * 0.25); glowDisc.visible = true;
      keyed(n, [[386, A_(1.4, 1.4, 0.6), BOXW(0, 0.4, 0), 48], [480, A_(0.8, 1.1, -0.6), BOXW(0, 0.45, 0), 42]]); break; }
    case 'D_wife': { wife.sit(-0.3, -2.0, -1.15, 0.55, 0); mykO.group.removeFromParent(); bed.add(mykO.group); mykO.at(1.2, 0, -1.2).set({ arms: 'down', talk: talk(n, n >= CUE.NOTHING && n < 600) }); wife.set({ talk: talk(n, n >= CUE.RUSTLE - 26 && n < CUE.NOTHING - 2) });
      keyed(n, [[481, B_(0.6, 1.5, 1.4), headOf(wife)().add(V(0.3, -0.15, 0)), 48], [520, B_(-0.6, 1.45, 0.6), headOf(wife)().add(V(0.2, -0.1, 0)), 42], [560, B_(0.2, 1.55, 1.0), headOf(mykO)().add(V(-0.3, -0.15, 0)), 46], [604, B_(1.4, 1.6, 1.6), B_(0.3, 0.9, -1.8), 52]]); F = B_(0, 1, -1.5); break; }
    case 'E_years': { guitarInBox(); openBox(1); const yr = Math.round(lerp(1990, 2024, smooth((n - 605) / 34))); drawCal(yr); drawTicket(smooth((n - CUE.YELLOW) / 30)); rust(smooth((n - CUE.STRINGS) / 30));
      focusBoards = n >= 634 && n < 640 ? [{ name: 'календар', corners: () => [V(-0.21, -0.26, 0), V(0.21, -0.26, 0), V(0.21, 0.26, 0), V(-0.21, 0.26, 0)].map(v => W_(calMesh, v)) }] : n > 760 ? [{ name: 'фото', corners: () => [V(-0.2, -0.25, 0), V(0.2, -0.25, 0), V(0.2, 0.25, 0), V(-0.2, 0.25, 0)].map(v => W_(photo, v)) }] : [];
      keyed(n, [[605, A_(-0.9, 1.75, 0.1), A_(-1.0, 1.75, -1.12), 40], [640, A_(0.0, 1.35, -1.2), BOXW(-0.1, 0.48, 0.05), 38], [700, A_(0.3, 1.25, -1.45), BOXW(-0.05, 0.5, 0.0), 36], [745, A_(0.05, 1.75, 0.3), A_(0.0, 1.75, -1.12), 42], [790, A_(0.1, 1.72, 0.15), A_(0.0, 1.72, -1.12), 40]], 0.6); break; }
    case 'F_hatch': { mykO.group.removeFromParent(); rungG.add(mykO.group); mykO.at(0, 0, 0).set({ arms: 'down' }); mykO.yaw = Math.PI; named = [{ c: mykO, f0: CUE.PENSION - 6, f1: CUE.PENSION + 18 }]; guitarInBox();
      keyed(n, [[791, A_(0.4, 1.4, -0.6), headOf(mykO)().add(V(0, -0.1, 0)), 46], [865, headOf(mykO)().add(V(-0.08, 0.3, -1.1)), headOf(mykO)().add(V(0, -0.22, 0)), 40], [937, headOf(mykO)().add(V(0.07, 0.27, -0.98)), headOf(mykO)().add(V(0, -0.2, 0)), 40] /* р14: push in to his face early (splits the 4.9 s plan), then hold on the fear — no box pan over the bare floor */]); break; }
    case 'G_night': { mykO.group.removeFromParent(); bed.add(mykO.group); mykO.sit(0.45, -2.0, -1.15, 0.55, 0); qpop = smooth((n - CUE.WHY - 4) / 8) * (1 - smooth((n - 1058) / 4));
      keyed(n, [[938, B_(0.9, 1.4, 0.4), headOf(mykO)().add(V(0, -0.1, 0)), 44], [1000, B_(-0.4, 1.5, 0.2), headOf(mykO)().add(V(0.2, -0.15, 0)), 46], [1062, B_(0.7, 1.35, -0.4), headOf(mykO)().add(V(0, -0.05, 0)), 38]]); F = B_(0, 1, -1.5); break; }
    case 'G_zeig': { guitarInBox(); openBox(0.2); boxGlow.intensity = 1.5; drawBoard(smooth((n - CUE.TWICE + 4) / 10)); focusBoards = [{ name: 'дошка', corners: () => [V(-0.6, -0.75, 0), V(0.6, -0.75, 0), V(0.6, 0.75, 0), V(-0.6, 0.75, 0)].map(v => W_(boardMesh, v)) }];
      if (n > 1166) focusBoards = []; /* р14 proxy 2: board read by then; the drift to the box crops it */
      keyed(n, [[1063, A_(0.4, 1.45, 0.8), A_(-1.3, 1.25, -2.4), 50], [1110, A_(-1.05, 1.5, 1.25), A_(-1.3, 1.25, -2.4), 40], [1160, A_(0.2, 1.4, 0.6), A_(-1.3, 1.3, -2.4), 50], [1230, A_(0.6, 1.3, -0.4), BOXW(0, 0.4, 0), 44], [1299, A_(0.55, 1.1, -0.9), BOXW(0, 0.45, 0), 40]]); break; }
    case 'H_find': { openBox(1); kid.at(0.9, 0, -1.6).set({ arms: 'hold' }); guitar.position.copy(W_(kid.mesh, px2local(256, 560)).add(V(0, 0, 0.12))); guitar.rotation.set(0, 0, 0.5); guitar.scale.setScalar(0.85);
      mykO.at(-0.4, 0, -0.9).set({ arms: 'down' }); named = [{ c: kid, f0: CUE.GRANDSON - 6, f1: CUE.GRANDSON + 14 }]; kid.set({ talk: talk(n, n >= CUE.TEACH && n < 1400) });
      keyed(n, [[1300, A_(1.6, 1.35, 0.3), headOf(kid)().add(V(-0.1, -0.15, 0)), 44], [1404, A_(0.7, 1.4, 0.5), A_(0.3, 0.9, -1.3), 50]]); break; }
    case 'H_chord': { openBox(1); mykO.sit(-0.7, -0.6, -0.4, 0.475, 0); mykO.set({ arms: 'hold' }); guitar.position.copy(W_(mykO.mesh, px2local(256, 560)).add(V(0, 0, 0.12))); guitar.rotation.set(0, 0, 0.9); guitar.scale.setScalar(0.85);
      kid.at(0.1, 0, -0.95).set({ arms: n > CUE.LAUGH ? 'laugh' : 'down' }); kid.mesh.position.y = n > CUE.LAUGH ? 0.02 * Math.abs(Math.sin(n * 0.5)) : 0; mykO.mesh.position.y += n > CUE.LAUGH ? 0.01 * Math.abs(Math.sin(n * 0.45)) : 0;
      keyed(n, [[1405, A_(0.1, 1.3, 0.9), A_(-0.4, 0.95, -0.7), 46], [1470, A_(-0.3, 1.25, 0.6), headOf(mykO)().add(V(0.15, -0.2, 0)), 42], [1519, A_(0.4, 1.35, 0.9), A_(-0.3, 0.95, -0.75), 48]]); break; }
    case 'I_quiet': { guitar.visible = false; keyed(n, [[1520, A_(-1.2, 1.6, 0.9), BOXW(0, 0.3, 0), 50], [1593, A_(0.9, 1.3, 0.3), BOXW(0, 0.3, 0), 46]]); break; }
    case 'I_now': { guitar.visible = false; boxFront.map = n >= CUE.NOW - 26 ? boxTexNow : boxTexLater; boxFront.needsUpdate = true;
      focusBoards = [{ name: 'напис на коробці', corners: () => [V(-0.35, 0, 0.251), V(0.35, 0, 0.251), V(0.35, 0.5, 0.251), V(-0.35, 0.5, 0.251)].map(v => W_(box, v)) }];
      keyed(n, [[1594, A_(0.55, 1.0, 0.45), BOXW(0, 0.25, 0.25), 46], [1640, A_(0.3, 0.95, 0.25), BOXW(0, 0.25, 0.25), 44], [1699, A_(0.1, 1.05, 0.4), BOXW(0, 0.25, 0.25), 46]]); break; }
  }
  applyMood(MOOD(id), F);
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); });
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays: the «34 РОКИ» stamp, the question mark ----------
function overlays(ctx, id, n) {
  if (stamp && stamp.k > 0) { ctx.save(); const s = 0.8 + 0.2 * stamp.k; ctx.translate(W * stamp.x, H * stamp.y); ctx.rotate(-0.08); ctx.scale(s, s); ctx.globalAlpha = stamp.k; ctx.font = `900 ${H * 0.06}px Inter`; ctx.textAlign = 'center';
    const w = ctx.measureText(stamp.text).width + H * 0.05; ctx.fillStyle = '#c8282e'; ctx.beginPath(); ctx.roundRect(-w / 2, -H * 0.055, w, H * 0.08, H * 0.012); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(stamp.text, 0, 0); ctx.restore(); }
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
    camera.position.lerpVectors(from.p, to.p, k2); camera.position.y += lift; // [р11] never into the ceiling
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.rotateZ(0.026 * Math.sin(Math.PI * k2));
    camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
    cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); }); items.forEach(it => { if (it.group.visible) it.face(camera.position); }); }
  // [р14] prevention: a warm face light on the hero of every shot (two heroes in the bedroom)
  faceL2.intensity = 0; if (s.id === 'D_wife') { const other = HERO(s.id) === wife ? mykO : wife, h2 = headOf(other)(); faceL2.position.copy(h2).add(camera.position.clone().sub(h2).normalize().multiplyScalar(0.45)); faceL2.intensity = 1.1; }
  const hero = HERO(s.id); if (hero && hero.group.visible) { const h = headOf(hero)(); faceL.position.copy(h).add(camera.position.clone().sub(h).normalize().multiplyScalar(0.45)).add(V(0.1, 0.1, 0)); faceL.color.set(0xff8438); faceL.intensity = 1.1; }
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
function guardHeadTone(n, ctx) { for (const h of visibleHeads()) { if (!HEROES.has(h.card)) continue;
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
function guardCamClear(n) { const p = camera.position; const inAttic = Math.abs(p.x) < 4; const roofY = inAttic ? EAVE + (RIDGE - EAVE) * (1 - Math.abs(p.x) / HALFW) : 3.0;
  if (p.y < 0.3 || p.y > roofY - 0.25) console.warn(`GUARD cam-inside f=${n} floor/roof y=${p.y.toFixed(2)} roof ${roofY.toFixed(2)}`); } /* р11: the gable roof is the ceiling */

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
