// «Зірочка» — the scene (STYLE rev 14). A subscriber's story (@୨୧ pink 夢): a winter morning, a white box with a pink ribbon, a little talking star.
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
import { drawCharacter, PETRO, GALYA, GALYA_M, LYUSYA } from './characters.js';
import { SHOTS, SUBS, FPS, TOTAL, CUE, TAKE_STARTS } from './timeline.js';

await Promise.all(['900', '800', '700'].map(w => document.fonts.load(`${w} 60px Inter`)).concat([document.fonts.load('900 60px NotoJP', '夢'), document.fonts.load('900 60px NotoOriya', '୨୧')]));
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


// ======================= «ЗІРОЧКА»: SOFIYKA'S ROOM (a subscriber's story, @୨୧ pink 夢) =======================
// One room, floor y 0, back wall z −3, side walls x ±3, ceiling 2.8 (camera ≤ 2.6, р11). Winter morning: cool window, warm lamps.
// р14 prevention from day one: real-scale textures with wide seams, practical light sources in every shot (garland, lamps, window, the star).
const room = new THREE.Group(); scene.add(room);
const HR = rng(1818);
const SANS = (g, size, weight = 900) => (g.font = `${weight} ${size}px Inter`);
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const planks = (base, seed, w = 1024, h = 1024) => canvasTex(w, h, (g) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let y = 0; y < h; y += 64) { g.fillStyle = r() < 0.5 ? `rgba(${r() * 40},${r() * 25},0,${0.25 + r() * 0.3})` : `rgba(230,190,140,${0.1 + r() * 0.2})`; g.fillRect(0, y, w, 64); g.fillStyle = 'rgba(30,16,6,0.75)'; g.fillRect(0, y, w, 8);
    for (let x = r() * 300; x < w; x += 220 + r() * 300) { g.fillRect(x, y, 7, 64); g.fillStyle = 'rgba(30,18,8,0.7)'; g.beginPath(); g.arc(x + 12, y + 32, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(40,24,10,0.6)'; } }
  fbm(g, w, h, seed + 1, ['rgba(90,60,30,0.4)', 'rgba(200,170,120,0.3)'], 9000, 1, 4); });
const floorWood = texMat(tile(planks('#7a4e30', 1801), 7, 7), { bumpScale: 1.4, rough: 0.7 });
const woodLight = () => texMat(tile(woodTex('#c8a47a', 1802), 1, 1), { bumpScale: 0.6, rough: 0.55 });
const woodPink = () => texMat(tile(woodTex('#d08a9c', 1803), 1, 1), { bumpScale: 0.5, rough: 0.55 });
mesh(new THREE.PlaneGeometry(6, 7).rotateX(-Math.PI / 2), floorWood, room, V(0, 0, 0.5), { cast: false });
const wallpaper = texMat(tile(canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a5a6a'; g.fillRect(0, 0, w, h); /* dusty-rose wallpaper with little stars and stripes */
  g.fillStyle = 'rgba(255,220,230,0.16)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 22, h); g.fillStyle = 'rgba(60,20,34,0.5)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h); /* р14: crisp pin-stripes survive 270 px */
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  for (let x = 64; x < w; x += 128) for (let y = 32; y < h; y += 96) star(x + ((y / 96) % 2) * 20, y, 13, (x + y) % 3 ? 'rgba(232,170,60,0.75)' : 'rgba(150,110,170,0.6)');
  fbm(g, w, h, 1804, ['rgba(255,255,255,0.15)', 'rgba(120,60,70,0.12)'], 2500, 2, 5); }), 9, 4), { bumpScale: 0.3, rough: 0.9 });
for (const [x, z, ry, wd] of [[0, -3, 0, 6], [-3, 0.5, Math.PI / 2, 7], [3, 0.5, -Math.PI / 2, 7]]) { const wl = mesh(new THREE.PlaneGeometry(wd, 2.8), wallpaper, room, V(x, 1.4, z)); wl.rotation.y = ry; }
for (const [x, z, ry, wd] of [[0, -2.98, 0, 6], [-2.98, 0.5, Math.PI / 2, 7], [2.98, 0.5, -Math.PI / 2, 7]]) { const sk = mesh(new THREE.BoxGeometry(wd, 0.12, 0.03), std(0xf4f0ea, { roughness: 0.5 }), room, V(x, 0.06, z)); sk.rotation.y = ry; } /* skirting */
mesh(new THREE.PlaneGeometry(6, 7).rotateX(Math.PI / 2), std(0x8a7276, { roughness: 0.9 }), room, V(0, 2.8, 0.5), { cast: false });
// a round rug
mesh(new THREE.CircleGeometry(1.1, 48).rotateX(-Math.PI / 2), texMat(canvasTex(512, 512, (g, w) => { for (let i = 0; i < 9; i++) { g.fillStyle = ['#b8506e', '#e0b8c4', '#8a3a5a', '#d08aa0'][i % 4]; g.beginPath(); g.arc(256, 256, 256 - i * 28, 0, 7); g.fill(); } fbm(g, w, w, 1805, ['rgba(255,255,255,0.2)', 'rgba(80,20,40,0.15)'], 6000, 1, 3); }), { bumpScale: 1.2, rough: 0.95 }), room, V(-0.3, 0.008, -0.6), { cast: false });

// ======================= THE BED (back left): mattress top 0.5, pillow at the headboard, blanket =======================
const bedG = new THREE.Group(); bedG.position.set(-1.45, 0, -2.0); room.add(bedG);
mesh(rbox(1.05, 0.3, 2.05, 0.04), woodPink(), bedG, V(0, 0.2, 0)); mesh(rbox(1.05, 1.0, 0.08, 0.04), woodPink(), bedG, V(0, 0.6, -1.0)); mesh(rbox(1.05, 0.55, 0.08, 0.04), woodPink(), bedG, V(0, 0.38, 1.0));
for (const sx of [-1, 1]) for (const sz of [-1, 1]) mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), woodPink(), bedG, V(sx * 0.47, 0.05, sz * 0.95));
mesh(rbox(0.98, 0.16, 1.95, 0.07), std(0xfaf6f2, { roughness: 0.85 }), bedG, V(0, 0.42, 0));
const blanketTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c8587a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8a0b4'; for (let x = 0; x < w; x += 64) for (let y = 0; y < h; y += 64) if ((x + y) % 128 === 0) g.fillRect(x, y, 64, 64);
  g.fillStyle = 'rgba(120,30,60,0.45)'; for (let x = 8; x < w; x += 21) for (let y = 8; y < h; y += 21) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); } /* р14: a tiny polka-dot print */
  g.strokeStyle = 'rgba(120,40,70,0.8)'; g.lineWidth = 4; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } fbm(g, w, h, 1806, ['rgba(255,255,255,0.2)', 'rgba(120,40,60,0.15)'], 4000, 1, 3); });
const blanket = mesh(rbox(1.04, 0.07, 1.3, 0.05), texMat(blanketTex, { bumpScale: 0.8, rough: 0.9 }), bedG, V(0, 0.55, 0.3));
// wainscot panels on the lower wall (boards with seams) + kids' drawings pinned on the walls
{ const wain = texMat(tile(canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#b07888'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(50,16,28,0.7)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 6, h); g.fillRect(0, 0, w, 10); fbm(g, w, h, 1809, ['rgba(255,255,255,0.12)', 'rgba(60,20,30,0.15)'], 3000, 1, 3); }), 6, 1), { bumpScale: 1.2, rough: 0.7 });
  for (const [x, z, ry, wd] of [[0, -2.985, 0, 6], [-2.985, 0.5, Math.PI / 2, 7], [2.985, 0.5, -Math.PI / 2, 7]]) { const p = mesh(new THREE.PlaneGeometry(wd, 0.8), wain, room, V(x, 0.4, z)); p.rotation.y = ry; const r = mesh(new THREE.BoxGeometry(wd, 0.05, 0.04), std(0xe8d8dc, { roughness: 0.5 }), room, V(x, 0.82, z)); r.rotation.y = ry; }
  const doodle = (seed, title) => canvasTex(256, 320, (g, w, h) => { const r = rng(seed); g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, h); g.lineWidth = 7; g.lineCap = 'round';
    g.strokeStyle = '#3a8ad0'; g.beginPath(); g.moveTo(0, 260); g.quadraticCurveTo(128, 230, 256, 270); g.stroke(); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(200, 60, 30, 0, 7); g.fill(); g.strokeStyle = '#f2c230'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(200 + Math.cos(a) * 40, 60 + Math.sin(a) * 40); g.lineTo(200 + Math.cos(a) * 55, 60 + Math.sin(a) * 55); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = 40 + i * 70 + r() * 20, c = ['#e84a6a', '#4ab06a', '#8a4ad8'][i]; g.strokeStyle = c; g.beginPath(); g.arc(x, 170, 18, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, 188); g.lineTo(x, 240); g.moveTo(x - 20, 210); g.lineTo(x + 20, 210); g.moveTo(x, 240); g.lineTo(x - 14, 268); g.moveTo(x, 240); g.lineTo(x + 14, 268); g.stroke(); }
    g.fillStyle = '#e84a6a'; SANS(g, 34); g.fillText(title, 18, 44); });
  [[-2.3, 1.35, -2.97, 0.1, 1901, 'МАМА'], [-0.75, 1.45, -2.97, -0.12, 1902, 'ЗИМА'], [2.97, 1.5, -1.6, 0.06, 1903, 'Я'], [2.97, 1.45, -0.7, -0.1, 1904, 'ТАТО']].forEach(([x, y, z, rz, sd, t]) => { const p = mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map: doodle(sd, t), roughness: 0.9 }), room, V(x, y, z), { cast: false }); if (x > 2.9) p.rotation.y = -Math.PI / 2; p.rotateZ(rz); mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0xe83a3a), p, V(0, 0.18, 0.01)); }); }
const pillowG = new THREE.Group(); pillowG.position.set(0, 0.52, -0.72); bedG.add(pillowG); /* the pillow lifts in the morning: the note is under it */
mesh(new THREE.SphereGeometry(0.3, 20, 10).scale(1.35, 0.32, 0.75), std(0xfff8fa, { roughness: 0.9 }), pillowG, V(0, 0.07, 0));
// the note under the pillow
const noteTex = canvasTex(512, 360, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,150,200,0.45)'; g.lineWidth = 2; for (let y = 70; y < h; y += 44) { g.beginPath(); g.moveTo(20, y); g.lineTo(w - 20, y); g.stroke(); }
  g.fillStyle = '#c83a5a'; g.textAlign = 'center'; SANS(g, 40, 800); g.fillText('Найбільше диво —', w / 2, 100); g.fillText('це добре серце.', w / 2, 150); SANS(g, 46, 900); g.fillText('Бережи його!', w / 2, 230);
  const st = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
  st(w / 2, 300, 32, '#e8a020'); for (const [x, y, r] of [[40, 40, 16], [472, 36, 14], [60, 300, 18], [455, 296, 20], [140, 320, 10], [370, 322, 10]]) st(x, y, r, '#f0b030');
  g.strokeStyle = '#e86a8a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e86a8a'; for (const [x, y] of [[100, 270], [412, 270]]) { g.beginPath(); g.arc(x - 9, y, 10, 0, 7); g.arc(x + 9, y, 10, 0, 7); g.moveTo(x - 19, y + 3); g.lineTo(x, y + 26); g.lineTo(x + 19, y + 3); g.fill(); } });
const note = mesh(new THREE.PlaneGeometry(0.34, 0.24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.8 }), bedG, V(0.05, 0.506, -0.66), { cast: false });
note.material.polygonOffset = true; note.material.polygonOffsetFactor = -2;

// ======================= THE DESK (back centre-right), the white box with the pink ribbon =======================
const desk = new THREE.Group(); desk.position.set(0.55, 0, -2.55); room.add(desk);
mesh(rbox(1.3, 0.05, 0.62, 0.02), woodLight(), desk, V(0, 0.72, 0));
for (const sx of [-1, 1]) mesh(rbox(0.05, 0.7, 0.58, 0.01), woodLight(), desk, V(sx * 0.6, 0.35, 0));
mesh(rbox(0.42, 0.3, 0.55, 0.02), woodLight(), desk, V(0.36, 0.5, 0)); mesh(new THREE.SphereGeometry(0.02, 8, 6), goldMat(), desk, V(0.36, 0.5, 0.285));
// desk clutter: books, a pencil cup, a plush bunny's head
for (let i = 0; i < 4; i++) mesh(rbox(0.05 + HR() * 0.02, 0.24 + HR() * 0.06, 0.18, 0.005), std([0x4a7ac0, 0xe8a030, 0x6ab07a, 0xc84a6a][i], { roughness: 0.6 }), desk, V(-0.58 + i * 0.065, 0.86, -0.18));
mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.12, 14), std(0x8ac0e0, { roughness: 0.4 }), desk, V(-0.25, 0.8, -0.2));
for (let i = 0; i < 5; i++) { const pc = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), std([0xd83a3a, 0x3a7ad8, 0x3ab05a, 0xf2c230, 0x8a4ad8][i]), desk, V(-0.25 + (i - 2) * 0.012, 0.9, -0.2)); pc.rotation.z = (i - 2) * 0.12; }
// the box: white, a pink ribbon cross + bow, a lid that lifts; a tag on the front
const boxG = new THREE.Group(); boxG.position.set(0.0, 0.745, 0.05); desk.add(boxG);
const BW = 0.2, BH = 0.14;
const whiteM = std(0xe8e2dc, { roughness: 0.5 }), ribbonM = std(0xf06a9a, { roughness: 0.35 });
mesh(rbox(BW, BH, BW, 0.008), whiteM, boxG, V(0, BH / 2, 0));
const boxGlow = mesh(new THREE.PlaneGeometry(BW * 0.9, BW * 0.9).rotateX(-Math.PI / 2), glowM(3.2, 2.5, 1.2), boxG, V(0, BH + 0.002, 0), { cast: false }); /* the golden light inside, seen when the lid lifts */
const ribbonBody = new THREE.Group(); boxG.add(ribbonBody);
mesh(new THREE.BoxGeometry(BW + 0.004, BH + 0.004, 0.035), ribbonM, ribbonBody, V(0, BH / 2, 0)); mesh(new THREE.BoxGeometry(0.035, BH + 0.004, BW + 0.004), ribbonM, ribbonBody, V(0, BH / 2, 0));
const lid = new THREE.Group(); lid.position.set(0, BH, -BW / 2); boxG.add(lid); /* hinge at the back edge */
mesh(rbox(BW + 0.012, 0.035, BW + 0.012, 0.006), whiteM, lid, V(0, 0.017, BW / 2));
const ribbonLid = new THREE.Group(); lid.add(ribbonLid);
mesh(new THREE.BoxGeometry(BW + 0.016, 0.038, 0.035), ribbonM, ribbonLid, V(0, 0.017, BW / 2)); mesh(new THREE.BoxGeometry(0.035, 0.038, BW + 0.016), ribbonM, ribbonLid, V(0, 0.017, BW / 2));
const bow = new THREE.Group(); bow.position.set(0, BH + 0.045, 0); boxG.add(bow); /* in box space: it falls onto the desk when untied */
for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.035, 0.011, 8, 16), ribbonM, bow, V(s * 0.035, 0.02, 0)); l.rotation.set(Math.PI / 2 * 0.25, 0, s * 0.5); l.scale.set(1, 0.6, 1); }
mesh(new THREE.SphereGeometry(0.016, 10, 8), ribbonM, bow, V(0, 0.012, 0));
const tails = []; for (const s of [-1, 1]) { const t = mesh(new THREE.BoxGeometry(0.02, 0.003, 0.12), ribbonM, bow, V(s * 0.03, 0.0, 0.05)); t.rotation.y = s * 0.5; tails.push(t); }
const tagTex = canvasTex(512, 300, (g, w, h) => { g.fillStyle = '#fffdf8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f06a9a'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#5a2a3a'; g.textAlign = 'center'; SANS(g, 44, 800); g.fillText('Відкрий лише тоді,', w / 2, 95); g.fillText('коли повіриш', w / 2, 155); SANS(g, 56, 900); g.fillStyle = '#c83a6a'; g.fillText('у дива', w / 2, 230); });
const tag = mesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.7 }), boxG, V(0, 0.065, BW / 2 + 0.006), { cast: false }); tag.rotation.x = -0.06;
// the desk lamp (a real source), ON
const lampG = new THREE.Group(); lampG.position.set(-0.45, 0.745, -0.05); desk.add(lampG);
mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 18), std(0xf4f0ea, { roughness: 0.3 }), lampG, V(0, 0.01, 0));
const arm = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8), std(0xf4f0ea, { roughness: 0.3 }), lampG, V(0.04, 0.2, 0)); arm.rotation.z = -0.2;
const shade = new THREE.Group(); shade.position.set(0.1, 0.4, 0.04); lampG.add(shade); shade.rotation.z = -0.9;
mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.11, 20, 1, true), std(0xf6a0b8, { side: THREE.DoubleSide, roughness: 0.4 }), shade, V(0, 0, 0), { cast: false });
mesh(new THREE.SphereGeometry(0.03, 12, 8), glowM(12, 9, 5), shade, V(0, -0.03, 0), { cast: false });
const deskLamp = new THREE.PointLight(0xffb878, 2.2, 3, 1.8); deskLamp.position.set(0.15, 0.32, 0.05); lampG.add(deskLamp);

// ======================= THE WINDOW (back wall, right): a snowy morning outside =======================
const winC = dyn(256, 320);
function drawWindow(n, morning) { const g = winC.g, w = 256, h = 320; const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, morning ? '#d8e8f8' : '#7a96c0'); gr.addColorStop(0.7, morning ? '#f4f8fc' : '#b8c8e0'); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = morning ? 'rgba(255,240,200,0.9)' : 'rgba(255,230,190,0.5)'; g.beginPath(); g.arc(190, 80, morning ? 34 : 24, 0, 7); g.fill(); /* the low winter sun */
  g.fillStyle = '#e8eef6'; g.beginPath(); g.moveTo(0, 250); for (let x = 0; x <= w; x += 16) g.lineTo(x, 240 + 12 * Math.sin(x * 0.03)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); /* snowdrifts */
  g.fillStyle = '#4a5a6a'; for (const [x, s] of [[40, 1], [120, 0.7], [220, 0.85]]) { g.beginPath(); g.moveTo(x, 250 - 120 * s); g.lineTo(x - 30 * s, 250); g.lineTo(x + 30 * s, 250); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, 250 - 120 * s); g.lineTo(x - 16 * s, 250 - 60 * s); g.lineTo(x + 16 * s, 250 - 60 * s); g.fill(); g.fillStyle = '#4a5a6a'; }
  g.fillStyle = '#fff'; const r = rng(77); for (let i = 0; i < 70; i++) { const x = (r() * w + n * (0.4 + r() * 0.5)) % w, y = (r() * h + n * (0.9 + r() * 0.8)) % h; g.beginPath(); g.arc(x, y, 1.5 + r() * 2, 0, 7); g.fill(); }
  winC.t.needsUpdate = true; }
const winG = new THREE.Group(); winG.position.set(2.0, 1.45, -2.99); room.add(winG);
const winGlass = mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshBasicMaterial({ map: winC.t, color: new THREE.Color(1.6, 1.6, 1.7) }), winG, V(0, 0, 0.005), { cast: false }); /* р14: the bright window is a real highlight */
const frameM = std(0xfaf8f4, { roughness: 0.4 });
for (const [w, h, x, y] of [[1.12, 0.07, 0, 0.66], [1.12, 0.09, 0, -0.66], [0.07, 1.36, -0.53, 0], [0.07, 1.36, 0.53, 0], [0.045, 1.25, 0, 0], [1.0, 0.045, 0, 0.12]]) mesh(new THREE.BoxGeometry(w, h, 0.07), frameM, winG, V(x, y, 0.035));
mesh(new THREE.BoxGeometry(1.2, 0.04, 0.22), frameM, winG, V(0, -0.71, 0.1)); /* the sill */
for (const s of [-1, 1]) { const cu = mesh(new THREE.PlaneGeometry(0.4, 1.6, 8, 1), std(0xf8c0d0, { side: THREE.DoubleSide, roughness: 0.9 }), winG, V(s * 0.72, 0.05, 0.09), { cast: false }); const p = cu.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * Math.sin(p.getX(i) * 30)); cu.geometry.computeVertexNormals(); }
const winLight = new THREE.SpotLight(0xd8e4ff, 9, 9, 0.6, 0.6, 1.2); winLight.position.set(2.0, 1.6, -2.6); winLight.target.position.set(0.6, 0, -0.4); room.add(winLight, winLight.target);

// ======================= THE GARLAND over the bed (warm bulbs, real highlights) and the photo frames of the loved ones =======================
{ const cordM = std(0x2a4a2a, { roughness: 0.6 }), cols = [[12, 9, 5], [12, 5, 7], [6, 9, 12], [12, 11, 5]];
  const pts = [V(-2.95, 2.25, -2.95), V(-2.2, 1.9, -2.95), V(-1.45, 2.25, -2.95), V(-0.7, 1.95, -2.95), V(0.0, 2.3, -2.95), V(0.8, 2.0, -2.95), V(1.4, 2.35, -2.95)];
  const curve = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(curve, 120, 0.005, 4), cordM, room, V(0, 0, 0), { cast: false });
  const k = 26; for (let i = 1; i < k; i++) { const p = curve.getPointAt(i / k); mesh(new THREE.SphereGeometry(0.03, 10, 6).scale(1, 1.3, 1), glowM(...cols[i % 4]), room, p.add(V(0, -0.035, 0.02)), { cast: false }); }
  // a second strand down the left wall corner (seen in the bed shots)
  const c2 = new THREE.CatmullRomCurve3([V(-2.95, 2.25, -2.95), V(-2.95, 1.6, -2.2), V(-2.95, 2.1, -1.3), V(-2.95, 1.7, -0.4)]); mesh(new THREE.TubeGeometry(c2, 80, 0.005, 4), cordM, room, V(0, 0, 0), { cast: false });
  for (let i = 1; i < 14; i++) { const p = c2.getPointAt(i / 14); mesh(new THREE.SphereGeometry(0.03, 10, 6).scale(1, 1.3, 1), glowM(...cols[(i + 1) % 4]), room, p.add(V(0.03, -0.035, 0)), { cast: false }); } }
const garlandL = new THREE.PointLight(0xffb070, 2.5, 3.5, 1.8); garlandL.position.set(-1.4, 1.9, -2.6); room.add(garlandL);
// the loved ones in frames: mum, dad, granny — they smile when the wish is made
const FAMILY = [{ ...GALYA_M, outfit: 'dress', color: '#c85a7a' }, { ...PETRO, hair: 'short', hairColor: '#4a3222', glasses: false, mustache: true, color: '#4a7ac0', outfit: 'tee' }, { ...GALYA }];
const frames = FAMILY.map((o, i) => { const g = new THREE.Group(); g.position.set(-0.15 + i * 0.5, 1.72, -2.975); room.add(g);
  mesh(new THREE.BoxGeometry(0.4, 0.48, 0.03), std([0xd8a040, 0xf4f0ea, 0xa86a3a][i], { roughness: 0.4, metalness: i === 0 ? 0.5 : 0 }), g, V(0, 0, 0.015));
  const c = dyn(256, 320); const pic = mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshStandardMaterial({ map: c.t, roughness: 0.6 }), g, V(0, 0, 0.032), { cast: false }); g.rotation.z = [0.03, -0.02, 0.04][i];
  return { g, c, o, last: '' }; });
function drawFrames(happy) { for (const f of frames) { const e = happy ? 'happy' : 'smile'; if (f.last === e) continue; f.last = e; const g = f.c.g;
    g.fillStyle = ['#f8e0a8', '#c8e0f0', '#e0f0d0'][frames.indexOf(f)]; g.fillRect(0, 0, 256, 320); const src = drawCharacter({ ...f.o, expr: e, arms: 'down' }); g.drawImage(src, 36, 110, 440, 520, 0, 20, 256, 302); f.c.t.needsUpdate = true; } }
drawFrames(false);
// a toy shelf on the left wall: a plush bear, blocks
{ const sh = new THREE.Group(); sh.position.set(-2.88, 1.25, -0.4); sh.rotation.y = Math.PI / 2; room.add(sh); mesh(rbox(0.9, 0.04, 0.25, 0.01), woodLight(), sh, V(0, 0, 0));
  const bearM = std(0xc8905a, { roughness: 0.95 }); mesh(new THREE.SphereGeometry(0.1, 14, 10), bearM, sh, V(-0.2, 0.13, 0)); mesh(new THREE.SphereGeometry(0.075, 14, 10), bearM, sh, V(-0.2, 0.28, 0)); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.03, 8, 6), bearM, sh, V(-0.2 + s * 0.05, 0.34, 0));
  for (let i = 0; i < 4; i++) mesh(rbox(0.08, 0.08, 0.08, 0.008), std([0xe84a4a, 0x4a8ae8, 0xf2c230, 0x5ab05a][i], { roughness: 0.5 }), sh, V(0.1 + (i % 2) * 0.09, 0.06 + Math.floor(i / 2) * 0.085, 0)); }

// ======================= THE STAR: a little golden talking star (2D card, glowing) + its light =======================
const starC = dyn(256, 256);
function drawStar(talk, blink, joy) { const g = starC.g; g.clearRect(0, 0, 256, 256); g.fillStyle = '#ffd860'; g.strokeStyle = '#c88a10'; g.lineWidth = 8; g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 50 : 118; g.lineTo(128 + Math.cos(a) * r, 136 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#5a3010'; if (blink || joy) { g.lineWidth = 6; g.strokeStyle = '#5a3010'; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 22, 134, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } } else for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 22, 130, 7, 10, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(240,120,100,0.6)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 38, 150, 10, 6, 0, 0, 7); g.fill(); }
  g.fillStyle = '#5a3010'; g.beginPath(); if (talk > 0.1) g.ellipse(128, 160, 10, 4 + talk * 9, 0, 0, 7); else g.arc(128, 154, 10, 0.15 * Math.PI, 0.85 * Math.PI); talk > 0.1 ? g.fill() : (g.lineWidth = 5, g.stroke()); starC.t.needsUpdate = true; }
drawStar(0, false, false);
const starG = new THREE.Group(); room.add(starG);
const starM = new THREE.MeshBasicMaterial({ map: starC.t, transparent: true, alphaTest: 0.05, color: new THREE.Color(1.15, 1.1, 1.0), depthWrite: true });
const starMesh = mesh(new THREE.PlaneGeometry(0.16, 0.16), starM, starG, V(0, 0, 0), { cast: false }); starMesh.userData.card = true;
const haloTex = canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 4, 128, 128, 128); gr.addColorStop(0, 'rgba(255,230,150,1)'); gr.addColorStop(0.3, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
const halo = mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.3, 1.1, 0.7) }), starG, V(0, 0, -0.01), { cast: false, receive: false }); halo.userData.card = true;
const starL = new THREE.PointLight(0xffc860, 0, 1.6, 1.8); starG.add(starL);
const sparks = new THREE.Group(); room.add(sparks); const sparkM = glowM(10, 8, 4);
for (let i = 0; i < 46; i++) { const s = mesh(new THREE.SphereGeometry(0.008 + HR() * 0.008, 6, 4), sparkM, sparks, V(0, 0, 0), { cast: false, receive: false }); s.userData.v = V(HR() - 0.5, HR() * 0.8 + 0.1, HR() - 0.5).normalize(); s.userData.ph = HR(); }

// ======================= THE DAYDREAM: a doll, a mountain of presents, a chest of sweets (they pop up and vanish) =======================
const dream = new THREE.Group(); room.add(dream);
const giftPile = new THREE.Group(); dream.add(giftPile);
for (const [w, h, x, y, z, c, rc] of [[0.42, 0.3, 0, 0.15, 0, 0xd83a4a, 0xf2c230], [0.3, 0.26, 0.38, 0.13, 0.05, 0x3a7ad8, 0xffffff], [0.3, 0.24, 0.12, 0.42, 0.02, 0x3ab06a, 0xf06a9a], [0.22, 0.2, -0.32, 0.1, 0.1, 0xf2c230, 0xd83a4a], [0.2, 0.18, 0.2, 0.63, 0.0, 0x8a4ad8, 0xf2c230]]) {
  const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = HR() * 0.6 - 0.3; giftPile.add(b); mesh(rbox(w, h, w, 0.01), std(c, { roughness: 0.4 }), b, V(0, 0, 0));
  mesh(new THREE.BoxGeometry(w + 0.004, h + 0.004, 0.04), std(rc, { roughness: 0.3 }), b, V(0, 0, 0)); mesh(new THREE.BoxGeometry(0.04, h + 0.004, w + 0.004), std(rc, { roughness: 0.3 }), b, V(0, 0, 0)); }
const chest = new THREE.Group(); dream.add(chest);
mesh(rbox(0.6, 0.32, 0.38, 0.02), texMat(tile(woodTex('#8a5230', 1807), 1, 1), { bumpScale: 0.8, rough: 0.5 }), chest, V(0, 0.16, 0));
for (const x of [-0.24, 0.24]) mesh(new THREE.BoxGeometry(0.04, 0.33, 0.39), goldMat(), chest, V(x, 0.16, 0));
const chestLid = new THREE.Group(); chestLid.position.set(0, 0.32, -0.19); chest.add(chestLid); mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.6, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), texMat(tile(woodTex('#8a5230', 1808), 1, 1), { bumpScale: 0.8, rough: 0.5 }), chestLid, V(0, 0, 0.19)); chestLid.rotation.x = -1.2;
for (let i = 0; i < 40; i++) { const c = mesh(new THREE.SphereGeometry(0.03, 8, 6).scale(1.5, 1, 1), std([0xe83a5a, 0xf2c230, 0x3ab0e0, 0x6ad04a, 0xf080c0][i % 5], { roughness: 0.25 }), chest, V((HR() - 0.5) * 0.5, 0.33 + HR() * 0.08, (HR() - 0.5) * 0.3)); c.rotation.set(HR() * 3, HR() * 3, 0); }
function goldMat() { return std(0xe8b040, { metalness: 0.8, roughness: 0.3 }); }
room.traverse(o => { if (o.isMesh && !o.userData.card) o.receiveShadow = true; });
// ======================= CAST: Sofiyka (a child card), a doll in the daydream =======================
const SC = 0.62;
const SOFIYKA = { color: '#f06a9a', outfit: 'pajama', hair: 'braid', hairColor: '#8a4a22', braidLen: 250, ribbon: '#f06a9a', expr: 'sleep', arms: 'down' };
const sof = new Card(SOFIYKA, room), doll = new Card({ ...LYUSYA, arms: 'down', expr: 'smile' }, dream);
sof.scale0 = SC; doll.scale0 = 0.3; cards.forEach(c => { c.home = c.group.parent; });
const NAMES = new Map([[sof, 'Софійка']]);
const HEROES = new Set([sof]);
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16 * (c.scale0 || 1) / 0.7, card: c });
let CUR_N = 0;
const HERO = id => ({ B_wake: sof, D_open: sof, E_talk: sof, F_think: sof, G_wish: CUR_N < 1135 ? sof : null, H_flash: sof, I_note: CUR_N < 1390 ? sof : null, J_final: sof })[id] || null;
// [р10] the acting track for the whole film: changes ≥ 30 frames apart, under a blink
sof.track = [[0, 'sleep'], [CUE.DZEN + 1, 'shock'], [CUE.TABLE + 24, 'listen'], [CUE.CAREFUL, 'hope'], [CUE.STAR + 9, 'shock'], [CUE.WISH + 10, 'joy'], [CUE.PONDER, 'listen'], [CUE.DOLL + 7, 'smile'], [CUE.CANDY + 26, 'hope'], [CUE.WANT, 'love'], [CUE.FLASH + 9, 'happy'], [CUE.VANISH + 4, 'worried'], [CUE.MORNING + 19, 'sleepy'], [CUE.NOTE + 4, 'shock'], [CUE.HEART, 'love'], [CUE.THANKS + 19, 'happy']];
doll.track = [[0, 'smile']];
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen', 'hope']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.003; m.userData.card = true; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral') && !c.opts.glasses; };
// the note she holds at the end (a copy of the one under the pillow)
const noteHeld = mesh(new THREE.PlaneGeometry(0.3, 0.21), new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.8, side: THREE.DoubleSide }), room, V(0, 0, 0), { cast: true });

// ======================= LIGHTS: a cool winter window + warm lamps =======================
const hemi = new THREE.HemisphereLight(0xfff0e8, 0x6a4a48, 0.7); scene.add(hemi);
const key = new THREE.DirectionalLight(0xe8eeff, 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); scene.add(key, key.target);
key.position.set(3.5, 4.5, 2.5); key.target.position.set(-0.3, 0.6, -1.6); key.target.updateMatrixWorld();
const fill = new THREE.PointLight(0xffb880, 3.2, 7, 1.6); fill.position.set(-2.0, 2.2, 1.2); scene.add(fill);
const faceL = new THREE.PointLight(0xff9a50, 0, 1.4, 2); scene.add(faceL); const faceL2 = new THREE.PointLight(0xff8438, 0, 1.4, 2); scene.add(faceL2);
scene.background = new THREE.Color(0x1a1214); renderer.toneMappingExposure = 0.56;

// ======================= CAMERA (eye level of the child or above) =======================
let rollAmp = 0.014;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0003 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); }
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const W_ = (g, v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); };
const hd = (c, x = 0, y = 0, z = 0) => headOf(c)().add(V(x, y, z));
const BOX = (dy = 0) => W_(boxG, V(0, BH / 2 + dy, 0)), TAG = () => W_(tag, V(0, 0, 0)), NOTE = () => W_(note, V(0, 0, 0)), STAR = () => starG.position.clone();
const FRAMES = V(0.35, 1.7, -2.97);

// ======================= SHOTS =======================
let focusBoards = [], named = [], stamp = null;
function setupShot(id, n, t) { CUR_N = n;
  cards.forEach(c => { c.reset(); if (c.group.parent !== c.home) { c.group.removeFromParent(); c.home.add(c.group); } }); items.forEach(i => i.reset());
  rollAmp = 0.014; focusBoards = []; named = []; stamp = null; bloom.strength = 0.38; bloom.radius = 0.45; bloom.threshold = 2.2; faceL.intensity = 0;
  const morning = n >= CUE.MORNING;
  drawWindow(n, morning); winLight.intensity = morning ? 8 : 5; key.intensity = morning ? 2.8 : 2.0; deskLamp.intensity = morning ? 0.8 : 2.2; garlandL.intensity = 2.5;
  // Sofiyka, from n: asleep in bed → by the bed → at the desk → by the bed in the morning
  if (n < CUE.TABLE) { sof.at(-1.45, 0.555, -1.62); sof.lie = 1; sof.yaw = 0; sof.contact.visible = false; sof.set({ legs: 'none' }); }
  else if (n < 467) sof.at(-0.62, 0, -1.6);
  else if (n < CUE.MORNING) sof.at(0.05, 0, -1.95);
  else sof.at(-0.7, 0, -2.2);
  const A = (f0, f1) => n >= f0 && n < f1;
  sof.set({ arms: A(CUE.CAREFUL + 6, CUE.INSIDE + 10) ? 'reach' : A(CUE.STAR + 9, CUE.SUDDEN + 20) ? 'cover' : A(CUE.PONDER, CUE.DOLL) ? 'scratch' : A(CUE.FLASH + 9, CUE.VANISH) ? 'up' : A(CUE.PILLOW - 14, CUE.NOTE) ? 'reach' : n >= CUE.THANKS ? 'passportUp' : 'down' });
  // the box: ribbon off, lid up, the star inside
  const kR = smooth((n - CUE.UNTIE - 6) / 24), kL = smooth((n - CUE.INSIDE + 6) / 26);
  ribbonBody.visible = ribbonLid.visible = kR < 0.5; tails.forEach(t => (t.visible = kR < 0.5));
  bow.position.set(lerp(0, -0.24, kR), lerp(BH + 0.045, 0.012, kR) + 0.06 * Math.sin(kR * Math.PI), lerp(0, 0.16, kR)); bow.rotation.set(0, kR * 1.2, kR * 0.3); /* falls onto the desk */
  lid.rotation.x = -1.95 * kL; boxGlow.visible = kL > 0.05; tag.visible = true;
  // the star: inside the box → rises → hovers by her face → flares → gone
  const inBox = W_(boxG, V(0, BH + 0.03, 0)), hover = V(0.42, 1.13, -2.18);
  const kUp = smooth((n - CUE.SUDDEN) / 34), alive = n < CUE.VANISH + 4;
  starG.visible = n >= CUE.INSIDE && alive; starG.position.lerpVectors(inBox, hover, kUp).add(V(0.015 * Math.sin(n * 0.07), 0.02 * Math.sin(n * 0.11) * kUp, 0));
  const flare = smooth((n - CUE.FLASH) / 20) * (1 - smooth((n - CUE.VANISH + 10) / 12)), shrink = 1 - smooth((n - CUE.VANISH + 6) / 10);
  starG.scale.setScalar(Math.max(0.001, (0.55 + 0.45 * kUp) * (1 + 0.35 * flare) * shrink * (1 + 0.05 * Math.sin(n * 0.3))));
  halo.scale.setScalar(1 + 0.8 * flare); halo.material.opacity = 0.75 + 0.25 * Math.sin(n * 0.2);
  starL.intensity = n >= CUE.INSIDE && alive ? lerp(0.0, 1.2, kUp) * (1 + 1.5 * flare) * smooth((n - CUE.INSIDE) / 20) * shrink : 0; bloom.strength = 0.38 + 0.3 * flare;
  drawStar(A(CUE.WISH - 1, CUE.PONDER - 6) ? Math.round(talk(n) * 4) / 4 : 0, (n % 97) < 4, flare > 0.4);
  { const kB = smooth((n - CUE.VANISH + 6) / 24); sparks.visible = kB > 0 && kB < 1; sparks.position.copy(hover); sparks.children.forEach(s => { s.position.copy(s.userData.v).multiplyScalar(kB * (0.4 + s.userData.ph * 0.5)); s.position.y -= kB * kB * 0.2; s.scale.setScalar(1 - kB); }); }
  // the daydream: pop in on the words, all vanish at «А вона сказала»
  const pop = (f) => { const k = smooth((n - f) / 10), out = 1 - smooth((n - CUE.SAID) / 14); return Math.max(0.001, k * out * (1 + 0.15 * Math.sin(Math.min(1, (n - f) / 14) * Math.PI))); };
  dream.visible = n >= CUE.DOLL - 2 && n < CUE.SAID + 16;
  doll.at(-0.55, 0, -1.45); doll.group.scale.setScalar(0.38 * pop(CUE.DOLL)); doll.group.visible = dream.visible && n >= CUE.DOLL;
  giftPile.position.set(-0.9, 0, -0.85); giftPile.scale.setScalar(pop(CUE.GIFTS)); giftPile.visible = n >= CUE.GIFTS;
  chest.position.set(0.6, 0, -1.05); chest.rotation.y = -0.4; chest.scale.setScalar(pop(CUE.CANDY)); chest.visible = n >= CUE.CANDY;
  drawFrames(n >= CUE.HAPPY);
  // the pillow and the note (morning)
  const kP = smooth((n - CUE.PILLOW) / 22) * (morning ? 1 : 0); pillowG.rotation.x = -0.75 * kP; pillowG.position.set(0, 0.52 + 0.16 * kP, (morning ? -0.72 : -0.84) - 0.08 * kP);
  note.visible = morning && n < CUE.THANKS; noteHeld.visible = n >= CUE.THANKS;
  switch (id) {
    case 'A_hook': keyed(n, [[0, V(0.92, 1.2, -1.55), BOX(-0.05), 38], [81, V(0.74, 1.08, -1.82), BOX(-0.06), 34]]); break;
    case 'B_wake': { named = [{ c: sof, f0: CUE.SOFIA + 4, f1: CUE.SOFIA + 22 }];
      keyed(n, [[82, V(-0.95, 1.8, -0.55), V(-1.45, 0.55, -2.2), 46], [150, V(-1.45, 1.75, -1.15), hd(sof, 0, 0, 0.05), 42], [216, V(-1.45, 1.55, -1.55), hd(sof, 0, 0, 0.03), 36]]); break; }
    case 'C_box': keyed(n, [[217, V(-0.45, 1.6, 0.95), V(0.3, 0.9, -2.3), 48], [262, V(-0.1, 1.5, 0.2), V(0.4, 0.9, -2.4), 46], [CUE.BOX + 18, V(1.35, 1.3, -1.55), BOX(0.03), 42], [CUE.TAG, V(0.62, 1.08, -1.78), TAG(), 38], [410, V(0.6, 1.02, -1.92), TAG().add(V(0, -0.01, 0)), 36], [466, V(0.57, 1.0, -1.98), TAG(), 34]]); break;
    case 'D_open': { named = [{ c: sof, f0: 467, f1: 484 }];
      keyed(n, [[467, V(0.6, 1.3, -0.45), V(0.12, 0.88, -2.2), 46], [CUE.UNTIE + 34, V(0.68, 1.25, -0.95), V(0.38, 0.88, -2.3), 40], [CUE.STAR, V(0.62, 1.42, -1.85), BOX(-0.07), 38], [684, V(0.52, 1.36, -1.62), V(0.45, 0.9, -2.35), 40]]); break; }
    case 'E_talk': keyed(n, [[685, V(0.52, 1.36, -1.62), V(0.45, 0.96, -2.35), 40], [CUE.WISH, V(0.88, 1.26, -0.72), V(0.25, 1.02, -2.1), 40], [CUE.THINK - 30, V(-0.75, 1.32, -0.55), V(0.32, 0.86, -2.2), 42], [CUE.THINK + 6, V(-0.6, 1.3, -0.7), V(0.34, 0.88, -2.2), 38], [860, V(-0.4, 1.32, -0.75), V(0.3, 0.9, -2.15), 40]]); break;
    case 'F_think': { named = [{ c: sof, f0: CUE.PONDER + 2, f1: CUE.PONDER + 20 }];
      keyed(n, [[861, V(0.15, 1.5, 0.9), V(0.0, 0.8, -1.8), 44], [CUE.DOLL + 4, V(-0.35, 1.55, 1.45), V(-0.45, 0.62, -1.4), 54], [CUE.CANDY, V(0.05, 1.55, 1.5), V(-0.1, 0.62, -1.4), 56], [1055, V(0.3, 1.45, 1.1), V(0.0, 0.72, -1.6), 50]]); break; }
    case 'G_wish': keyed(n, [[1056, V(0.45, 1.2, -0.6), hd(sof, 0, -0.08), 40], [1122, V(0.3, 1.18, -0.85), hd(sof, 0, -0.06), 38], [1137, V(0.95, 1.2, -0.95), hd(sof, 0.4, -0.04), 40], [1155, V(1.4, 1.5, -1.15), FRAMES, 56], [1191, V(1.3, 1.5, -1.3), FRAMES.clone().add(V(0, 0.02, 0)), 54]]); break;
    case 'H_flash': keyed(n, [[1192, V(0.92, 1.3, -0.6), V(0.25, 1.04, -2.05), 44], [1260, V(0.72, 1.25, -0.95), V(0.33, 1.06, -2.1), 40], [1310, V(0.78, 1.3, -0.8), V(0.3, 1.0, -2.0), 42]]); break;
    case 'I_note': keyed(n, [[1311, V(-0.2, 1.55, 0.3), V(-1.1, 0.8, -2.3), 46], [CUE.PILLOW, V(-0.55, 1.45, -0.75), V(-1.25, 0.7, -2.45), 42], [1398, V(-1.22, 1.28, -1.6), NOTE().add(V(0, -0.04, 0.12)), 44], [1430, V(-1.37, 1.22, -2.0), NOTE().add(V(0, -0.04, 0.13)), 44], [1462, V(-1.3, 1.25, -2.02), NOTE().add(V(0, -0.04, 0.13)), 46], [1510, V(-0.85, 1.5, -1.3), NOTE().add(V(0.15, 0.1, 0.1)), 52]]); break;
    case 'J_final': keyed(n, [[1511, V(-1.4, 1.2, -0.55), hd(sof, 0.1, -0.3), 42], [1580, V(-1.15, 1.25, -0.35), hd(sof, 0.2, -0.28), 44], [1620, V(-0.6, 1.45, 0.5), V(0.25, 1.0, -2.2), 50], [1679, V(0.35, 1.6, 0.55), V(0.55, 1.0, -2.3), 44]]); break;
  }
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); });
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
  starMesh.lookAt(camera.position); halo.lookAt(camera.position);
  if (noteHeld.visible) { const ch = W_(sof.mesh, px2local(446, 296)); noteHeld.position.copy(ch.add(camera.position.clone().sub(ch).setY(0).normalize().multiplyScalar(0.08))); noteHeld.lookAt(camera.position); }
}

// ---------- 2D overlays: the subscriber's comment (hook) and the thanks at the end ----------
const HANDLE = '@୨୧ pink 夢', FONT = (w, px) => `${w} ${px}px Inter, NotoOriya, NotoJP`;
function overlays(ctx, id, n) {
  const card = (y, k, l1, l2) => { if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; const x = W * 0.06, w = W * 0.88, h = H * 0.095; ctx.translate(0, (1 - k) * -H * 0.03);
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, H * 0.018); ctx.fill(); ctx.fillStyle = '#f06a9a'; ctx.beginPath(); ctx.arc(x + H * 0.045, y + h / 2, H * 0.028, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = FONT(900, H * 0.026); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('夢', x + H * 0.045, y + h / 2 + H * 0.002);
    ctx.textAlign = 'left'; ctx.fillStyle = '#2a1d17'; ctx.font = FONT(900, H * 0.024); ctx.fillText(l1, x + H * 0.09, y + h * 0.34); ctx.fillStyle = '#6a5a5a'; ctx.font = FONT(800, H * 0.02); ctx.fillText(l2, x + H * 0.09, y + h * 0.7); ctx.restore(); };
  if (n < 82) card(H * 0.05, smooth((n - 2) / 8) * (1 - smooth((n - 70) / 10)), HANDLE, 'Одного зимового ранку Софійка…');
  if (n >= CUE.THANKS) card(H * 0.05, smooth((n - CUE.THANKS) / 8), 'Дякуємо, ' + HANDLE + '!', n >= CUE.WRITE ? 'Пишіть свої історії — знімемо наступну' : 'Ідея цього фільму — від вас');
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
  faceL2.intensity = 0;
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
function guardCamClear(n) { const p = camera.position; if (p.y < 0.3 || p.y > 2.6 || p.z < -2.85 || Math.abs(p.x) > 2.85) console.warn(`GUARD cam-inside f=${n} (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) (room: ceiling 2.8, walls ±3)`); }

// [р15] subtitle never over in-scene text (STYLE §8 р15): every readable text is listed here
const TEXTS = [{ name: 'tag', m: tag }, { name: 'note', m: note }, { name: 'noteHeld', m: noteHeld }];
function shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
function guardTextSub(n, hasSub) { if (!hasSub) return;
  for (const t of TEXTS) { if (!shown(t.m)) continue; const g = t.m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; t.m.updateWorldMatrix(true, false);
    const cs = []; for (let i = 0; i < 8; i++) cs.push(toScreen(V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(t.m.matrixWorld)));
    if (cs.some(c => c.z > 1)) continue;
    const x0 = Math.max(0, Math.min(...cs.map(c => c.x))), x1 = Math.min(1, Math.max(...cs.map(c => c.x))), y0 = Math.max(0, Math.min(...cs.map(c => c.y))), y1 = Math.min(1, Math.max(...cs.map(c => c.y)));
    const area = (x1 - x0) * (y1 - y0); if (area < 0.004) continue;
    const ox = Math.max(0, Math.min(x1, hasSub.x1) - Math.max(x0, hasSub.x0)), oy = Math.max(0, Math.min(y1, SUB_BAND.y1) - Math.max(y0, SUB_BAND.y0));
    if (ox * oy > 0.15 * area) console.warn(`GUARD text-under-sub f=${n} ${t.name} (${(100 * ox * oy / area).toFixed(0)} %)`); } }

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
  const tw = octx.measureText(s.text).width; octx.restore(); return { x0: 0.5 - tw / 2 / W - 0.02, x1: 0.5 + tw / 2 / W + 0.02 };
}
window.renderFrame = (n, { subs = true } = {}) => {
  const s = shotAt(n);
  renderShot(s, n); octx.drawImage(renderer.domElement, 0, 0);
  guardHeadTone(n, octx); guardCamMove(n, TAKE_CUTS.has(s.id) && n === s.f0); guardExprPop(n); guardSeat(n); guardCamClear(n);
  overlays(octx, s.id, n);
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  const hasSub = subs && drawSub(n);
  if (!gliding) { guardFaces(n, visibleHeads(), hasSub); guardBoards(n, focusBoards); guardNamed(n); }
  guardTextSub(n, hasSub);
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
