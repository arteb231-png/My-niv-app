// «Люся і Василь» — the scene. STYLE.md rev. 8: living camera (§5.6), frame guards (§14.3), eye level or above (§5.1), tone on stills (§14.2).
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
import { drawCharacter, drawHen, braidPoints, LYUSYA, VASYL, LYUSYA_OLD, VASYL_OLD, GRANNY, MILKMAN, AUNT, DRIVER } from './characters.js';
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


// ======================= BUS INTERIOR (origin; front = −Z, back = +Z) =======================
const bus = new THREE.Group(); scene.add(bus);
const BW = 1.25, BZF = -5.0, BZB = 4.0, BCEIL = 2.05;
// floor: ribbed black rubber runner in the aisle over worn wooden planks (§13.2: texture scale in world cm — planks 12 cm)
const plankTex = canvasTex(512, 512, (g, w, h) => { const r = rng(61); for (let y = 0; y < h; y += 64) { const v = 120 + r() * 30; g.fillStyle = `rgb(${v},${v * 0.72},${v * 0.48})`; g.fillRect(0, y, w, 64); g.fillStyle = 'rgba(40,24,12,0.7)'; g.fillRect(0, y, w, 3); for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(60,36,18,${0.15 + r() * 0.2})`; g.fillRect(0, y + 8 + r() * 50, w, 1 + r() * 2); } g.fillStyle = '#3a2a1a'; for (let x = 20; x < w; x += 128) { g.beginPath(); g.arc(x + r() * 40, y + 32, 3, 0, 7); g.fill(); } } fbm(g, w, h, 62, ['rgba(0,0,0,0.12)', 'rgba(255,240,210,0.08)'], 2500, 1, 4); });
mesh(new THREE.PlaneGeometry(2 * BW, BZB - BZF).rotateX(-Math.PI / 2), texMat(tile(plankTex, 2, 9 / 0.77), { bumpScale: 0.6, rough: 0.7 }), bus, V(0, 0, (BZF + BZB) / 2), { cast: false });
const runnerTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4440'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = '#5e5852'; g.fillRect(0, y, w, 7); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, w, 2); } fbm(g, w, h, 63, ['rgba(120,100,70,0.2)'], 600, 1, 5); });
mesh(new THREE.PlaneGeometry(0.62, BZB - BZF - 0.6).rotateX(-Math.PI / 2), texMat(tile(runnerTex, 1, 34), { bumpScale: 2, rough: 0.6 }), bus, V(0, 0.006, (BZF + BZB) / 2), { cast: false });
// walls: cream enamel above the windows, red-brown leatherette below, chrome strip at the sill
const enamelTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, w, h); fbm(g, w, h, 64, ['#ccbfa0', '#e8dcc4', 'rgba(150,120,80,0.35)'], 3000, 1, 3); g.fillStyle = 'rgba(90,70,40,0.55)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 3, h); /* panel seams */ g.fillStyle = 'rgba(90,70,40,0.5)'; for (let x = 16; x < w; x += 64) { g.beginPath(); g.arc(x, 12, 2.5, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 12, 2.5, 0, 7); g.fill(); } });
const leathTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#8a3a2a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 65, ['#7a2e22', '#9c4a36', '#5a2016'], 4000, 1, 3); g.strokeStyle = 'rgba(40,10,6,0.65)'; g.lineWidth = 2; g.setLineDash([7, 5]);
  for (let k = -h; k < w; k += 40) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k + h, 0); g.lineTo(k, h); g.stroke(); } g.setLineDash([]); // diamond quilting
  g.fillStyle = '#d8c8a0'; for (let x = 10; x < w; x += 40) { g.beginPath(); g.arc(x, 8, 3, 0, 7); g.fill(); g.beginPath(); g.arc(x, h - 8, 3, 0, 7); g.fill(); } });
const enamelM = texMat(tile(enamelTex, 6, 1), { bumpScale: 0.4, rough: 0.4 }), leathM = texMat(tile(leathTex, 6, 1.6), { bumpScale: 0.8, rough: 0.55 });
const WIN0 = 0.95, WIN1 = 1.72; // window band
const sunGlintM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.6, 7.8) }); // real clipped highlights need HDR values: the composer tone-maps everything (STYLE §4 р8)
const ROWS = [-3.6, -2.5, -1.4, -0.3, 0.8, 1.9, 3.0];
for (const s of [-1, 1]) {
  const lower = mesh(new THREE.PlaneGeometry(BZB - BZF, WIN0), leathM, bus, V(s * BW, WIN0 / 2, (BZF + BZB) / 2), { cast: false }); lower.rotation.y = -s * Math.PI / 2;
  const upper = mesh(new THREE.PlaneGeometry(BZB - BZF, BCEIL - WIN1), enamelM, bus, V(s * BW, (WIN1 + BCEIL) / 2, (BZF + BZB) / 2), { cast: false }); upper.rotation.y = -s * Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.05, 0.04, BZB - BZF), chrome, bus, V(s * (BW - 0.02), WIN0, (BZF + BZB) / 2));
  mesh(new THREE.BoxGeometry(0.03, 0.03, BZB - BZF), chrome, bus, V(s * (BW - 0.02), WIN1, (BZF + BZB) / 2));
  for (const y of [WIN0 + 0.021, WIN1 + 0.016]) mesh(new THREE.BoxGeometry(0.02, 0.011, BZB - BZF), sunGlintM, bus, V(s * (BW - 0.035), y, (BZF + BZB) / 2), { cast: false, receive: false }); // sunlit chrome edge (HDR)
  // window pillars between panes (sun stripes on the seats come from these), half-curtains tied with ribbons
  for (let z = BZF + 0.4; z <= BZB; z += 1.1) { mesh(new THREE.BoxGeometry(0.08, WIN1 - WIN0, 0.09), col('#d8ccb0', { roughness: 0.5 }), bus, V(s * (BW - 0.03), (WIN0 + WIN1) / 2, z));
    const cur = mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 10, 1, true), col('#c8783a', { roughness: 0.9, side: THREE.DoubleSide }), bus, V(s * (BW - 0.1), WIN1 - 0.22, z + 0.12)); cur.scale.z = 0.5;
    mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), col('#f2c230'), bus, V(s * (BW - 0.1), WIN1 - 0.28, z + 0.12)).rotation.y = Math.PI / 2; }
  // luggage rack: chrome rails + a net, with bundles on it
  for (const dy of [0, 0.12]) mesh(new THREE.CylinderGeometry(0.012, 0.012, BZB - BZF - 0.4, 8).rotateX(Math.PI / 2), chrome, bus, V(s * (BW - 0.32 + dy * 0.6), BCEIL - 0.22 + dy * 0.2, (BZF + BZB) / 2));
  // handrail along the ceiling
  mesh(new THREE.CylinderGeometry(0.016, 0.016, BZB - BZF - 0.4, 10).rotateX(Math.PI / 2), chrome, bus, V(s * 0.42, BCEIL - 0.1, (BZF + BZB) / 2));
  mesh(new THREE.BoxGeometry(0.008, 0.006, BZB - BZF - 0.4), sunGlintM, bus, V(s * 0.42 - s * 0.012, BCEIL - 0.114, (BZF + BZB) / 2), { cast: false, receive: false });
}
// rack cargo: bundles, a suitcase, a wicker basket
for (const [x, z, w, h, d, c] of [[-0.98, -2.9, 0.4, 0.16, 0.3, '#6a5a3a'], [-0.98, -0.6, 0.5, 0.2, 0.32, '#3a5a7a'], [0.98, 0.4, 0.45, 0.18, 0.3, '#7a3a2a'], [0.98, 2.2, 0.35, 0.22, 0.3, '#c8a060'], [-0.98, 2.4, 0.4, 0.15, 0.3, '#5a6a4a']])
  mesh(rbox(w, h, d, 0.04), col(c, { roughness: 0.85 }), bus, V(x, BCEIL - 0.2 + h / 2, z)).rotation.y = Math.PI / 2;
// ceiling: arched painted plywood with dome lamps and air vents
const ceil = mesh(new THREE.CylinderGeometry(BW, BW, BZB - BZF, 24, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), col('#efe6d2', { roughness: 0.7, side: THREE.BackSide }), bus, V(0, BCEIL - 0.05, (BZF + BZB) / 2), { cast: false });
ceil.visible = false; mesh(new THREE.PlaneGeometry(2 * BW, BZB - BZF).rotateX(Math.PI / 2), texMat(tile(enamelTex, 2, 8), { bumpScale: 0.4, rough: 0.5, extra: { emissive: 0x2a2418 } }), bus, V(0, BCEIL + 0.02, (BZF + BZB) / 2), { cast: false });
for (let z = BZF + 0.2; z < BZB; z += 0.4) { mesh(new THREE.BoxGeometry(2 * BW, 0.03, 0.04), col('#b8a888', { roughness: 0.5 }), bus, V(0, BCEIL, z)); }
const domeM = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffe8b0, emissiveIntensity: 0.4, roughness: 0.3 });
for (let z = BZF + 0.8; z < BZB; z += 1.6) { mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, 7, 0, Math.PI / 2).rotateX(Math.PI), domeM, bus, V(0, BCEIL + 0.04, z)); mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20).rotateX(Math.PI / 2), chrome, bus, V(0, BCEIL + 0.04, z)); }
// seats: red-brown vinyl double seats with chrome grab bars on the backs (the glints of the film)
const vinylTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a3424'; g.fillRect(0, 0, w, h); fbm(g, w, h, 66, ['#8a2c1e', '#b04432', 'rgba(255,220,200,0.25)', 'rgba(40,8,4,0.3)'], 6000, 1, 3);
  for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(40,8,4,0.75)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,200,180,0.35)'; g.fillRect(x + 5, 0, 3, h); } // piping
  for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) { g.fillStyle = '#4a1008'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,210,190,0.5)'; g.beginPath(); g.arc(x - 2, y - 2, 2, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,8,4,0.35)'; g.lineWidth = 2; for (const a of [0.8, 2.4, 3.9, 5.5]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); } } // tufting
  g.strokeStyle = 'rgba(255,230,200,0.18)'; g.lineWidth = 1; const r = rng(67); for (let i = 0; i < 60; i++) { g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + r() * 30 - 15, y + r() * 30 - 15); g.stroke(); } }); // scuffs
const vinylM = texMat(tile(vinylTex, 1.6, 1), { bumpScale: 1.2, rough: 0.35, extra: { envMapIntensity: 1.2 } });
function seat(x, z, w = 0.92, parent = bus) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  mesh(rbox(w, 0.12, 0.44, 0.05), vinylM, g, V(0, 0.44, 0));
  mesh(rbox(w, 0.37, 0.1, 0.05), vinylM, g, V(0, 0.665, 0.24)).rotation.x = -0.12; // [р10б] back top 0.85: a seated card's face clears it
  mesh(new THREE.BoxGeometry(w - 0.06, 0.06, 0.4), col('#5a4a3a'), g, V(0, 0.36, 0));
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 8), col('#3a3a3a', { metalness: 0.5, roughness: 0.4 }), g, V(s * (w / 2 - 0.06), 0.18, 0));
  const bar = mesh(new THREE.TorusGeometry(w * 0.36, 0.016, 8, 24, Math.PI), chrome, g, V(0, 0.86, 0.3)); bar.scale.y = 0.15; // [р10б] a flat bar (peak 0.91, was 0.98) — the arc used to run across every seated face in the wide shots
  const gl = mesh(new THREE.TorusGeometry(w * 0.36, 0.006, 4, 24, Math.PI * 0.5), sunGlintM, g, V(0, 0.865, 0.3), { cast: false, receive: false }); gl.scale.y = 0.15; gl.position.y += 0.012; gl.rotation.z = Math.PI * 0.25; // sunlit top of the chrome bar
  return g;
}
for (const z of ROWS.slice(0, 6)) { seat(-0.78, z); seat(0.78, z); }
seat(0, 3.45, 2.3); // the back bench across the bus
seat(-0.6, -4.0, 0.62); // [р10] the driver's seat — before р10 the driver sat on air
// rear window + a clock above it (C_love: «за вісім хвилин»)
mesh(new THREE.PlaneGeometry(2 * BW, BCEIL), texMat(tile(plankTex, 1, 2.4), { bumpScale: 0.6, rough: 0.45 }), bus, V(0, BCEIL / 2, BZB), { cast: false }).rotation.y = Math.PI;
const rearWin = mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bus, V(-0.45, 1.42, BZB - 0.01), { cast: false }); rearWin.rotation.y = Math.PI; rearWin.material.color.setRGB(1.7, 1.65, 1.55);
mesh(new THREE.BoxGeometry(0.9, 0.7, 0.04), chrome, bus, V(-0.45, 1.42, BZB - 0.005));
const clockD = dyn(256, 256);
function drawClock(min) { const { g, w } = clockD; g.fillStyle = '#fbf6e8'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a1d17'; g.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, r0 = i % 5 ? 108 : 96; g.lineWidth = i % 5 ? 2 : 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 116, 128 - Math.cos(a) * 116); g.stroke(); }
  g.fillStyle = '#2a1d17'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 30px Inter'; for (const [k, t] of [[0, '12'], [3, '3'], [6, '6'], [9, '9']]) { const a = k / 12 * 6.283; g.fillText(t, 128 + Math.sin(a) * 76, 128 - Math.cos(a) * 76); }
  const ha = (10 + min / 60) / 12 * 6.283, ma = min / 60 * 6.283; g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ha) * 56, 128 - Math.cos(ha) * 56); g.stroke();
  g.strokeStyle = '#c8282e'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(ma) * 96, 128 - Math.cos(ma) * 96); g.stroke(); g.fillStyle = '#c8282e'; g.beginPath(); g.arc(128, 128, 10, 0, 7); g.fill(); clockD.t.needsUpdate = true; }
drawClock(12);
const clock = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32).rotateX(Math.PI / 2), [col('#2a2a2a', { metalness: 0.6, roughness: 0.3 }), new THREE.MeshStandardMaterial({ map: clockD.t, roughness: 0.15 }), col('#2a2a2a')], bus, V(0.32, 1.32, BZB - 0.04));
clock.rotation.y = Math.PI; mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 32), chrome, bus, V(0.32, 1.32, BZB - 0.07));
// front: driver's cabin, windscreen with the road, big wheel, pennant, fare sign
mesh(new THREE.PlaneGeometry(2 * BW, 0.95), leathM, bus, V(0, 0.475, BZF), { cast: false });
const frontWin = mesh(new THREE.PlaneGeometry(2 * BW - 0.1, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff }), bus, V(0, 1.45, BZF - 0.02), { cast: false });
mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), col('#d8ccb0'), bus, V(0, 1.45, BZF + 0.01));
mesh(rbox(2 * BW - 0.1, 0.22, 0.5, 0.06), col('#3a3a40', { roughness: 0.5 }), bus, V(0, 0.92, BZF + 0.25)); // dashboard
const wheel = mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 32), col('#1a1a1a', { roughness: 0.3 }), bus, V(-0.6, 1.08, BZF + 0.62)); wheel.rotation.x = -1.0;
mesh(new THREE.BoxGeometry(0.03, 0.03, 0.5), col('#1a1a1a'), bus, V(-0.6, 0.95, BZF + 0.45)).rotation.x = -1.0;
const penD = canvasTex(256, 256, (g) => { g.fillStyle = '#c8282e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(128, 256); g.closePath(); g.fill(); g.fillStyle = '#f2c230'; g.font = '900 54px Inter'; g.textAlign = 'center'; g.fillText('★', 128, 96); g.strokeStyle = '#f2c230'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 256); g.lineTo(256, 0); g.stroke(); });
const pennant = mesh(new THREE.PlaneGeometry(0.22, 0.26), new THREE.MeshStandardMaterial({ map: penD, side: THREE.DoubleSide, roughness: 0.7, alphaTest: 0.5 }), bus, V(0.3, 1.72, BZF + 0.1));
const fareT = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1d17'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#2a1d17'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'ПРОЇЗД 5 КОП.', w * 0.86, 900, 70); g.fillText('ПРОЇЗД 5 КОП.', w / 2, h / 2 + 4); });
mesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshStandardMaterial({ map: fareT, roughness: 0.6 }), bus, V(0.75, 1.88, BZF + 0.03));
// outside the windows: a painted countryside band scrolling past (fields, poplars, sunflowers, a white hut), lit by the sun
const landTex = canvasTex(4096, 512, (g, w, h) => { const r = rng(71);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, '#6aa6dc'); sky.addColorStop(1, '#bcd8ec'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const x = r() * w, y = 40 + r() * 120; g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + k * 26 - 60, y + Math.sin(k) * 10, 26 + r() * 16, 0, 7); g.fill(); } }
  let x = 0; while (x < w) { const fw = 300 + r() * 500, c = ['#d8b44a', '#6a8a3a', '#8aa04a', '#c89a3a', '#4a7a36'][Math.floor(r() * 5)]; g.fillStyle = c; g.fillRect(x, h * 0.5, fw, h * 0.5); for (let k = 0; k < 260; k++) { g.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,220,0.18)'; g.fillRect(x + r() * fw, h * 0.52 + r() * h * 0.46, 2, 8 + r() * 10); } for (let yy = h * 0.55; yy < h; yy += 14) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x, yy, fw, 3); } x += fw; }
  for (let i = 0; i < 46; i++) { const px = r() * w, ph = 120 + r() * 80; g.fillStyle = '#3a5a2a'; g.beginPath(); g.ellipse(px, h * 0.5 - ph / 2, 16 + r() * 8, ph / 2, 0, 0, 7); g.fill(); g.fillStyle = '#2a4420'; g.beginPath(); g.ellipse(px + 6, h * 0.5 - ph / 2, 8, ph / 2.2, 0, 0, 7); g.fill(); g.fillStyle = '#4a3a2a'; g.fillRect(px - 3, h * 0.5 - 10, 6, 14); }
  for (let i = 0; i < 6; i++) { const hx = r() * w; g.fillStyle = '#f4f0e6'; g.fillRect(hx, h * 0.5 - 50, 90, 50); g.fillStyle = '#8a6a3a'; g.beginPath(); g.moveTo(hx - 12, h * 0.5 - 48); g.lineTo(hx + 45, h * 0.5 - 92); g.lineTo(hx + 102, h * 0.5 - 48); g.closePath(); g.fill(); g.fillStyle = '#3f7fc0'; g.fillRect(hx + 30, h * 0.5 - 38, 24, 22); }
  for (let i = 0; i < 120; i++) { const sx = r() * w, sy = h * 0.62 + r() * h * 0.3; g.fillStyle = '#2a5a20'; g.fillRect(sx - 1, sy, 3, 26); g.fillStyle = '#f2c230'; g.beginPath(); g.arc(sx, sy, 9, 0, 7); g.fill(); g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(sx, sy, 4, 0, 7); g.fill(); } });
landTex.wrapS = THREE.RepeatWrapping;
const landM = new THREE.MeshBasicMaterial({ map: landTex, color: new THREE.Color(2.6, 2.5, 2.3) }); // sunny day outside: the windows clip like in a real interior shot
const lands = [];
for (const s of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(30, 3.6), landM.clone(), bus, V(s * 4.5, 1.1, 0), { cast: false, receive: false }); m.rotation.y = -s * Math.PI / 2; m.material.map = landTex.clone(); m.material.map.needsUpdate = true; m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.set(1.4, 1); lands.push(m); }
mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), col('#a08050', { roughness: 1 }), bus, V(0, -0.35, 0), { cast: false }); // road/verges seen low through the glass
frontWin.material.map = landTex; rearWin.material.map = landTex; // (placeholder view, replaced per frame by the scroll)
// floor clutter: a bucket, a sack of potatoes
mesh(lathe([[0, 0], [0.12, 0], [0.15, 0.28], [0.155, 0.28]], 20), col('#b8bcc0', { metalness: 0.7, roughness: 0.25 }), bus, V(0.42, 0, -2.2));
mesh(noisy(new THREE.SphereGeometry(0.22, 14, 10), 0.08), col('#a8865a', { roughness: 1 }), bus, V(0.95, 0.18, -1.0)).scale.set(1, 0.8, 1);

// ---------- props in the bus: milk cans (aluminium — the glints), granny's basket ----------
const canM = std(0xd6dce0, { metalness: 0.9, roughness: 0.18, envMapIntensity: 2.6 });
function milkCan(parent, p, s = 1) { const g = new THREE.Group(); g.position.copy(p); g.scale.setScalar(s); parent.add(g);
  mesh(lathe([[0, 0], [0.15, 0], [0.16, 0.02], [0.16, 0.34], [0.12, 0.42], [0.075, 0.48], [0.075, 0.54], [0, 0.54]], 28), canM, g, V(0, 0, 0));
  mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 28).rotateX(Math.PI / 2), canM, g, V(0, 0.2, 0));
  mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 20), canM, g, V(0, 0.565, 0));
  mesh(new THREE.TorusGeometry(0.083, 0.005, 6, 28, 2.2).rotateX(Math.PI / 2), sunGlintM, g, V(0, 0.592, 0)); mesh(new THREE.TorusGeometry(0.158, 0.004, 6, 28, 1.6).rotateX(Math.PI / 2), sunGlintM, g, V(0, 0.345, 0));
  for (const sx of [-1, 1]) mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI), canM, g, V(sx * 0.13, 0.4, 0)).rotation.y = sx * Math.PI / 2;
  return g; }
const cans = [milkCan(bus, V(-0.2, 0, 0.6)), milkCan(bus, V(-0.26, 0, 1.0), 0.95), milkCan(bus, V(-0.12, 0, 0.82), 0.9)];
const wicker = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#b8864a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) for (let x = (y / 12 % 2) * 12; x < w; x += 24) { g.fillStyle = '#d8a860'; g.fillRect(x, y, 14, 10); g.fillStyle = 'rgba(60,30,10,0.4)'; g.fillRect(x + 12, y, 2, 10); } });
function basket(parent, p) { const g = new THREE.Group(); g.position.copy(p); parent.add(g);
  mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ map: wicker, bumpMap: wicker, bumpScale: 2, roughness: 0.9, side: THREE.DoubleSide }), g, V(0, 0.1, 0));
  mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 20, Math.PI), col('#8a5a2a'), g, V(0, 0.2, 0));
  for (const [x, z, c] of [[0.05, 0.02, '#d8282e'], [-0.06, 0.04, '#e8c830'], [0.0, -0.06, '#d8282e'], [-0.04, -0.03, '#f2f0e6']]) mesh(new THREE.SphereGeometry(0.06, 12, 10), std(c, { roughness: 0.25, envMapIntensity: 1.6 }), g, V(x, 0.19, z)); // apples + eggs
  return g; }
const aBasket = basket(bus, V(0.42, 0, -1.6));

// ---------- the passport (3D prop: closed / open; pages drawn on canvases) ----------
const PS = 0.3; // cartoon size (a real one is 0.13 m tall)
const coverT = canvasTex(256, 384, (g, w, h) => { g.fillStyle = '#7a1f22'; g.fillRect(0, 0, w, h); fbm(g, w, h, 81, ['#6a1a1c', '#8a2a2c'], 900, 1, 3);
  g.fillStyle = '#e8c060'; g.textAlign = 'center'; g.font = '900 120px Inter'; g.fillText('★', w / 2, h * 0.45); g.font = '900 30px Inter'; fitText(g, 'ПАСПОРТ', w * 0.8, 900, 40); g.fillText('ПАСПОРТ', w / 2, h * 0.8); });
const pageD = dyn(512, 384);
function drawPage(stamp = 0) { const { g, w, h } = pageD; g.fillStyle = '#f2ead2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,150,170,0.35)'; g.lineWidth = 2; for (let y = 10; y < h; y += 14) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); } // guilloche
  g.fillStyle = '#2a1d17'; g.fillRect(w / 2 - 1, 0, 2, h);
  // left page: photo of Lyusya
  const ph = drawCharacter({ ...LYUSYA, arms: 'down', expr: 'neutral' }); g.fillStyle = '#ddd6c6'; g.fillRect(36, 60, 150, 200); g.save(); g.beginPath(); g.rect(36, 60, 150, 200); g.clip(); g.filter = 'grayscale(1) sepia(0.3)'; g.drawImage(ph, 36 - 40, 40, 230, 460); g.restore(); g.filter = 'none'; g.strokeStyle = '#2a1d17'; g.lineWidth = 3; g.strokeRect(36, 60, 150, 200);
  g.fillStyle = 'rgba(90,40,120,0.6)'; g.beginPath(); g.arc(186, 250, 38, 0, 7); g.lineWidth = 5; g.strokeStyle = 'rgba(90,40,120,0.6)'; g.stroke();
  // right page: name and age — the two things Vasyl reads aloud
  g.fillStyle = '#5a4a3a'; g.textAlign = 'left'; g.font = '700 20px Inter'; g.fillText("Ім'я", 280, 90); g.fillText('Вік', 280, 200);
  g.fillStyle = '#1a1a3a'; fitText(g, 'ЛЮДМИЛА', 200, 900, 44); g.fillText('ЛЮДМИЛА', 280, 140); g.font = '900 86px Inter'; g.fillText('16', 280, 286); g.font = '900 26px Inter'; g.fillText('РОКІВ', 400, 286);
  if (stamp > 0) { g.save(); g.globalAlpha = Math.min(1, stamp) * 0.85; g.translate(380, 200); g.rotate(-0.22); g.strokeStyle = '#3a3aa8'; g.lineWidth = 8; g.strokeRect(-118, -62, 236, 124); g.lineWidth = 3; g.strokeRect(-108, -52, 216, 104); g.fillStyle = '#3a3aa8'; g.textAlign = 'center'; fitText(g, 'ШЛЮБ', 190, 900, 52); g.fillText('ШЛЮБ', 0, -6); fitText(g, 'ЗАРЕЄСТРОВАНО', 196, 900, 24); g.fillText('ЗАРЕЄСТРОВАНО', 0, 34); g.restore(); }
  pageD.t.needsUpdate = true; }
drawPage(0);
const passport = new THREE.Group(); scene.add(passport);
const pW = PS * 0.68, pH = PS;
const leftLeaf = new THREE.Group(), rightLeaf = new THREE.Group(); passport.add(leftLeaf, rightLeaf);
const coverM = new THREE.MeshStandardMaterial({ map: coverT, roughness: 0.45, bumpMap: coverT, bumpScale: 0.6 });
const pageML = new THREE.MeshStandardMaterial({ map: pageD.t, roughness: 0.7 }), pageMR = pageML.clone(); pageMR.map = pageD.t.clone(); pageMR.map.needsUpdate = true;
pageML.map = pageD.t.clone(); pageML.map.repeat.set(0.5, 1); pageML.map.needsUpdate = true; pageMR.map.repeat.set(0.5, 1); pageMR.map.offset.set(0.5, 0);
const leafGeo = new THREE.BoxGeometry(pW, pH, 0.008); leafGeo.translate(pW / 2, 0, 0);
const lM = mesh(leafGeo, [coverM, coverM, coverM, coverM, coverM, pageML], leftLeaf, V(0, 0, 0)); lM.rotation.y = Math.PI; // left leaf: page on +z after the flip
const rM = mesh(leafGeo, [coverM, coverM, coverM, coverM, pageMR, coverM], rightLeaf, V(0, 0, 0));
function setPassport(open) { leftLeaf.rotation.y = -(1 - open) * Math.PI * 0.98 + 0; rightLeaf.rotation.y = 0; lM.rotation.y = Math.PI; }
function refreshPages() { for (const m of [pageML, pageMR]) { m.map.image = pageD.c; m.map.needsUpdate = true; } }
setPassport(0);

// ---------- tape measure + year tags along the braid (attached to Lyusya's card in shots) ----------
const tapeD = dyn(64, 1024);
(() => { const { g, w, h } = tapeD; g.fillStyle = '#f2d23a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1d17'; for (let i = 0; i <= 100; i++) { const y = i / 100 * h; g.fillRect(0, y, i % 10 ? 14 : 30, i % 10 ? 2 : 4); if (i % 10 === 0 && i) { g.font = '900 16px Inter'; g.fillText(String(i), 34, y + 6); } } g.strokeStyle = '#2a1d17'; g.lineWidth = 3; g.strokeRect(1, 0, w - 2, h); tapeD.t.needsUpdate = true; })();
const tapeM = new THREE.MeshStandardMaterial({ map: tapeD.t, roughness: 0.35, side: THREE.DoubleSide });
function tag(text, bg = '#fbf6e8', fg = '#2a1d17', w = 0.16, h = 0.07) { const t = label(text, { w: 384, h: 168, bg, fg, size: 0.62 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); m.castShadow = false; return m; }

// ======================= OUTSIDE: road, fields, the bus, the stop (X = 60) =======================
const XO = 60;
const out3 = new THREE.Group(); out3.position.x = XO; scene.add(out3);
const groundTex = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#6a8a3a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 91, ['#5a7a30', '#7a9a44', '#4a6a2a', '#8aa04a'], 9000, 2, 8); });
mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), texMat(tile(groundTex, 40, 40), { bumpScale: 1, rough: 1 }), out3, V(0, -0.01, 0), { cast: false });
const roadTex = canvasTex(512, 1024, (g, w, h) => { g.fillStyle = '#b8946a'; g.fillRect(0, 0, w, h); fbm(g, w, h, 92, ['#a88458', '#c8a47a', '#987448', '#d4b48a'], 7000, 1, 6); g.fillStyle = 'rgba(80,60,40,0.35)'; for (const x of [150, 350]) g.fillRect(x - 25, 0, 50, h); g.fillStyle = 'rgba(255,240,210,0.15)'; for (const x of [150, 350]) g.fillRect(x - 6, 0, 12, h); });
mesh(new THREE.PlaneGeometry(6, 400).rotateX(-Math.PI / 2), texMat(tile(roadTex, 1, 60), { bumpScale: 2, rough: 1 }), out3, V(0, 0.005, 0), { cast: false });
// wheat field one side, sunflowers the other: instanced, so the frame is full (§13)
const wheatGeo = new THREE.ConeGeometry(0.05, 0.9, 4); wheatGeo.translate(0, 0.45, 0);
const wheat = new THREE.InstancedMesh(wheatGeo, std(0xc8a040, { roughness: 0.9 }), 14000); const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
for (let i = 0; i < 14000; i++) { const x = -3.6 - DR() * 30, z = -60 + DR() * 120; if (x > -9 && z > 14 && z < 44) continue; _q.setFromEuler(new THREE.Euler((DR() - 0.5) * 0.3, DR() * 3, (DR() - 0.5) * 0.3)); _s.set(1, 0.7 + DR() * 0.5, 1); _m.compose(V(x, 0, z), _q, _s); wheat.setMatrixAt(i, _m); }
wheat.castShadow = true; wheat.receiveShadow = true; out3.add(wheat);
// [р10] the verge between the road and the camera track: grass tufts, chamomile, a wattle fence (тин). In v1 this was flat
// green under the camera (empty frames 9.5–11 s, 52–57 %).
{ const VR = rng(1967); const tuftGeo = new THREE.ConeGeometry(0.06, 0.32, 5); tuftGeo.translate(0, 0.16, 0);
  const tufts = new THREE.InstancedMesh(tuftGeo, std(0xffffff, { roughness: 0.95 }), 5000); let k = 0;
  for (let i = 0; i < 5000; i++) { const x = 2.4 + VR() * 3.8, z = -40 + VR() * 70; _q.setFromEuler(new THREE.Euler((VR() - 0.5) * 0.5, VR() * 3, (VR() - 0.5) * 0.5)); _s.set(1, 0.6 + VR() * 0.9, 1);
    _m.compose(V(x, 0, z), _q, _s); tufts.setMatrixAt(k++, _m); tufts.setColorAt(i, new THREE.Color().setHSL(0.24 + VR() * 0.06, 0.45, 0.22 + VR() * 0.14)); }
  tufts.castShadow = true; tufts.receiveShadow = true; out3.add(tufts);
  const petal = new THREE.CircleGeometry(0.045, 8); petal.rotateX(-Math.PI / 2); petal.translate(0, 0.2, 0);
  const flowers = new THREE.InstancedMesh(petal, std(0xf4f1e6, { roughness: 0.7 }), 900), hearts = new THREE.InstancedMesh(new THREE.CircleGeometry(0.018, 6).rotateX(-Math.PI / 2).translate(0, 0.203, 0), std(0xf2c230), 900);
  for (let i = 0; i < 900; i++) { const x = 2.5 + VR() * 3.6, z = -40 + VR() * 70, h = 0.7 + VR() * 0.8; _m.compose(V(x, 0, z), new THREE.Quaternion(), V(1, h, 1)); flowers.setMatrixAt(i, _m); hearts.setMatrixAt(i, _m); }
  out3.add(flowers, hearts);
  // тин: woven wattle fence on stakes, x = 6.3 (outside the ±1.5 m camera corridor at x ≈ 7.4 — STYLE §5.7)
  const tynM = std(0x8a6a44, { roughness: 0.95 });
  for (let z = -30; z < 26; z += 0.7) { mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.1, 6), tynM, out3, V(5.6, 0.55, z));
    for (let r = 0; r < 4; r++) { const w = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5), tynM, out3, V(5.6 + (r % 2 ? 0.03 : -0.03), 0.3 + r * 0.17, z + 0.35)); w.rotation.x = Math.PI / 2; } } }
const sunG = new THREE.Group(); out3.add(sunG);
const sunHead = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16).rotateX(Math.PI / 2), sunPetal = std(0xf2c230, { roughness: 0.6 }), sunCore = std(0x4a2e14, { roughness: 0.9 }), stemM = std(0x3a6a28);
const sfH = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14).rotateX(Math.PI / 2), sunPetal, 700), sfC = new THREE.InstancedMesh(sunHead, sunCore, 700), sfS = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.04, 1.7, 6), stemM, 700);
for (let i = 0; i < 700; i++) { const x = 9 + DR() * 22, z = -60 + DR() * 120, hgt = 1.5 + DR() * 0.4; _q.setFromEuler(new THREE.Euler(0.2, -0.6 + DR() * 0.3, 0)); _m.compose(V(x, hgt, z), _q, V(1, 1, 1)); sfH.setMatrixAt(i, _m); _m.compose(V(x, hgt, z + 0.03), _q, V(1, 1, 1)); sfC.setMatrixAt(i, _m); _m.compose(V(x, hgt / 2, z), new THREE.Quaternion(), V(1, hgt / 1.7, 1)); sfS.setMatrixAt(i, _m); }
for (const m of [sfH, sfC, sfS]) { m.castShadow = true; out3.add(m); }
// poplars along the road
for (let z = -80; z < 80; z += 7) for (const s of [-1, 1]) { const x = s * (4.2 + DR() * 0.6), hh = 7 + DR() * 3; if (s < 0 && z > 12 && z < 44) continue; if (s > 0 && z > -34 && z < 14) continue; /* B_road camera track runs behind this row (x≈7, z −12…5): a crown filled 99 % of 12.0 s */
  mesh(new THREE.CylinderGeometry(0.12, 0.18, 2, 6), col('#5a4632'), out3, V(x, 1, z + DR()));
  const cr = mesh(noisy(new THREE.SphereGeometry(1, 12, 10), 0.12, 2), col(DR() > 0.5 ? '#3f6a2a' : '#4a7a32', { roughness: 0.95 }), out3, V(x, 1.8 + hh / 2, z + DR())); cr.scale.set(0.9, hh / 2, 0.9); }
// km sign: «ДО СЕЛА 12 км» on a striped post (B_sign)
const kmT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a3a7a'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1a3a7a'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'ДО СЕЛА', w * 0.8, 900, 64); g.fillText('ДО СЕЛА', w / 2, h * 0.32); g.font = '900 104px Inter'; g.fillText('12 км', w / 2, h * 0.68); });
const kmSign = new THREE.Group(); kmSign.position.set(-3.4, 0, -6); out3.add(kmSign);
const stripeT = canvasTex(32, 256, (g, w, h) => { for (let y = 0; y < h; y += 32) { g.fillStyle = (y / 32) % 2 ? '#1a1a1a' : '#f4f2ea'; g.fillRect(0, y, w, 32); } });
mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 10), new THREE.MeshStandardMaterial({ map: stripeT, roughness: 0.5 }), kmSign, V(0, 0.95, 0));
const kmBoard = mesh(new THREE.BoxGeometry(0.9, 0.45, 0.03), [col('#cfcac0'), col('#cfcac0'), col('#cfcac0'), col('#cfcac0'), new THREE.MeshStandardMaterial({ map: kmT, roughness: 0.4 }), col('#cfcac0')], kmSign, V(0, 1.85, 0)); kmSign.rotation.y = 2.76;
// the bus (exterior): cream top, cherry-red skirt, chrome belt, round headlamps (HDR), dark glass with passengers' shapes
const busX = new THREE.Group(); out3.add(busX);
const creamM = std(0xf0e6cc, { roughness: 0.35, envMapIntensity: 1.4 }), redM = std(0xb8302a, { roughness: 0.3, envMapIntensity: 1.4 });
mesh(rbox(2.5, 1.15, 9, 0.25), redM, busX, V(0, 0.95, 0));
mesh(rbox(2.5, 0.95, 9, 0.35), creamM, busX, V(0, 1.98, 0));
const roofX = mesh(new THREE.CylinderGeometry(1.25, 1.25, 9, 24, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), creamM, busX, V(0, 2.42, 0)); roofX.scale.set(1, 0.3, 1);
mesh(new THREE.BoxGeometry(2.54, 0.07, 9.02), chrome, busX, V(0, 1.5, 0)); mesh(new THREE.BoxGeometry(2.56, 0.012, 9.04), sunGlintM, busX, V(0, 1.535, 0), { cast: false });
const busGlass = new THREE.MeshStandardMaterial({ color: 0x4a6078, roughness: 0.05, metalness: 0.5, envMapIntensity: 2.6 });
for (const s of [-1, 1]) for (let z = -3.6; z <= 3.8; z += 1.1) mesh(new THREE.BoxGeometry(0.02, 0.62, 0.95), busGlass, busX, V(s * 1.26, 1.98, z));
mesh(new THREE.BoxGeometry(2.2, 0.85, 0.02), busGlass, busX, V(0, 1.98, -4.51));
for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20).rotateX(Math.PI / 2), chrome, busX, V(s * 0.85, 0.9, -4.53)); mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.6) }), busX, V(s * 0.85, 0.9, -4.565)).rotation.y = Math.PI; }
mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), chrome, busX, V(0, 0.45, -4.55)); // bumper
const wheelsX = [];
for (const [x, z] of [[-1.15, -2.9], [1.15, -2.9], [-1.15, 2.7], [1.15, 2.7]]) { const w = new THREE.Group(); w.position.set(x, 0.5, z); busX.add(w); wheelsX.push(w);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 24).rotateZ(Math.PI / 2), col('#1a1a1a', { roughness: 0.8 }), w, V(0, 0, 0)); mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 20).rotateZ(Math.PI / 2), chrome, w, V(0, 0, 0)); }
const destT = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e6a0'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'РАЙЦЕНТР — СЕЛО', w * 0.9, 900, 52); g.fillText('РАЙЦЕНТР — СЕЛО', w / 2, h / 2); });
mesh(new THREE.PlaneGeometry(1.4, 0.26), new THREE.MeshStandardMaterial({ map: destT, emissive: 0xffffff, emissiveMap: destT, emissiveIntensity: 0.5 }), busX, V(0, 2.5, -4.53)).rotation.y = Math.PI;
// dust behind the bus
const dustN = 500, dustGeo = new THREE.BufferGeometry(), dustP = new Float32Array(dustN * 3), dustSeed = []; for (let i = 0; i < dustN; i++) dustSeed.push([DR(), DR(), DR(), DR()]);
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
const dustTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(220,190,140,0.55)'); gr.addColorStop(1, 'rgba(220,190,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dustTex, size: 1.6, transparent: true, depthWrite: false, sizeAttenuation: true })); out3.add(dust);
function placeBusX(z, bounce = 0, roll = 0) { busX.position.set(0.9, bounce, z); busX.rotation.set(bounce * 0.3, 0, roll); wheelsX.forEach(w => (w.rotation.x = -z / 0.5));
  for (let i = 0; i < dustN; i++) { const [a, b, c, d] = dustSeed[i], age = (a + (-z) * 0.02) % 1; dustP[i * 3] = 0.9 + (b - 0.5) * (1 + age * 5); dustP[i * 3 + 1] = 0.2 + age * 1.6 * c; dustP[i * 3 + 2] = z + 4.5 + age * 14 + d; }
  dustGeo.attributes.position.needsUpdate = true; }
placeBusX(0);
// the pothole (D_hole): a dark muddy dip with a puddle that splashes
const hole = mesh(new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), std(0x3a2c1e, { roughness: 0.12, envMapIntensity: 2.5 }), out3, V(2.05, 0.012, -20));
// the bus stop: a concrete shelter with a mosaic (sun + wheat), a bench, a sign «ЗУПИНКА»; village huts behind
const stop = new THREE.Group(); stop.position.set(-3.6, 0, 30); out3.add(stop);
const mosaicT = canvasTex(1024, 512, (g, w, h) => { const r = rng(95); const cell = 16; for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) { const dx = x - w * 0.5, dy = y - h * 0.35, d = Math.hypot(dx, dy); let c;
    if (d < 90) c = ['#f2c230', '#f8d850', '#e8a020'][Math.floor(r() * 3)]; else if (y > h * 0.62) c = ['#d8a840', '#c89030', '#e8c060'][Math.floor(r() * 3)]; else if (Math.abs(Math.atan2(dy, dx) * 6) % 1 < 0.2 && d < 220) c = '#f8d860'; else c = ['#3a7ac0', '#4a8ad0', '#2a6aa8'][Math.floor(r() * 3)];
    g.fillStyle = c; g.fillRect(x + 1, y + 1, cell - 2, cell - 2); } g.fillStyle = 'rgba(255,255,255,0.15)'; for (let i = 0; i < 300; i++) g.fillRect(r() * w, r() * h, 3, 3); });
mesh(new THREE.BoxGeometry(3.2, 2.4, 0.18), [col('#cfc8b8'), col('#cfc8b8'), col('#cfc8b8'), col('#cfc8b8'), new THREE.MeshStandardMaterial({ map: mosaicT, roughness: 0.25, envMapIntensity: 1.5 }), col('#cfc8b8')], stop, V(0, 1.2, -0.6));
mesh(new THREE.BoxGeometry(3.4, 0.14, 1.4), col('#bfb8a8'), stop, V(0, 2.45, 0)); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.16, 2.4, 1.3), col('#cfc8b8'), stop, V(s * 1.6, 1.2, -0.05));
mesh(new THREE.BoxGeometry(2.4, 0.08, 0.36), woodM, stop, V(0, 0.45, -0.3)); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.45, 0.3), col('#6a6a6a'), stop, V(s * 1.0, 0.22, -0.3));
const stopT = canvasTex(512, 160, (g, w, h) => { g.fillStyle = '#2a6ab0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'ЗУПИНКА', w * 0.8, 900, 90); g.fillText('ЗУПИНКА', w / 2, h / 2 + 4); });
const stopSign = mesh(new THREE.PlaneGeometry(1.1, 0.34), new THREE.MeshStandardMaterial({ map: stopT, roughness: 0.4 }), stop, V(0.6, 2.75, 0.2));
for (const [x, z, c] of [[-9, 34, '#3f7fc0'], [-15, 26, '#2f8a6a'], [-10, 22, '#3f7fc0'], [9, 36, '#7a4aa0']]) { const h = new THREE.Group(); h.position.set(x, 0, z); out3.add(h); h.rotation.y = DR() * 0.6 - 0.3;
  mesh(new THREE.BoxGeometry(4.5, 2.4, 3.4), col('#f4f0e4', { roughness: 0.9 }), h, V(0, 1.2, 0)); const roof = mesh(new THREE.ConeGeometry(3.6, 1.8, 4), col('#9a7a4a', { roughness: 1 }), h, V(0, 3.3, 0)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8);
  for (const wx of [-1.2, 1.2]) { mesh(new THREE.BoxGeometry(0.7, 0.7, 0.05), col(c), h, V(wx, 1.4, 1.72)); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.04), busGlass, h, V(wx, 1.4, 1.75)); } }
for (let x = -8; x < 8; x += 0.3) mesh(new THREE.BoxGeometry(0.06, 0.9 + Math.sin(x * 7) * 0.08, 0.04), col('#8a6a4a'), out3, V(x - 4, 0.45, 38)); // wicker fence
const skyOut = paintSky('#3a7ac8', '#7ab4e8', '#cfe4f2', '#ffffff', '#c8d4e0', 97, 22);
skyOut.mapping = THREE.EquirectangularReflectionMapping;

// ======================= YEARS LATER: the house (X = −60) =======================
const XH = -60;
const house = new THREE.Group(); house.position.x = XH; scene.add(house);
const whiteWallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8c4a0'; g.fillRect(0, 0, w, h); fbm(g, w, h, 101, ['#e4dac4', '#f6eee0', 'rgba(150,120,80,0.25)'], 5000, 1, 5); });
const wallHM = texMat(tile(whiteWallTex, 3, 2), { bumpScale: 1.4, rough: 0.95 });
mesh(new THREE.PlaneGeometry(6, 4).rotateX(-Math.PI / 2), texMat(tile(plankTex, 3, 2 / 0.77 * 2), { bumpScale: 0.6, rough: 0.65 }), house, V(0, 0, 0), { cast: false });
mesh(new THREE.PlaneGeometry(6, 2.7), wallHM, house, V(0, 1.35, -1.6), { cast: false });
const sideH = mesh(new THREE.PlaneGeometry(4, 2.7), wallHM, house, V(-2.2, 1.35, 0.4), { cast: false }); sideH.rotation.y = Math.PI / 2;
// the table with an embroidered cloth, the passport lies on it; a stamp (G_stamp)
const clothT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#e8dcc4'; g.fillRect(0, 0, w, h); fbm(g, w, h, 102, ['#ece6d8'], 1500, 1, 3);
  for (const y of [40, h - 70]) for (let x = 10; x < w; x += 30) { g.fillStyle = '#c8282e'; g.fillRect(x, y, 10, 10); g.fillRect(x + 10, y + 10, 10, 10); g.fillRect(x, y + 20, 10, 10); g.fillStyle = '#2a2a2a'; g.fillRect(x + 20, y, 6, 6); } });
const table = new THREE.Group(); table.position.set(0.45, 0, -0.75); house.add(table);
mesh(new THREE.BoxGeometry(1.5, 0.05, 0.9), new THREE.MeshStandardMaterial({ map: clothT, roughness: 0.85, bumpMap: clothT, bumpScale: 0.4 }), table, V(0, 0.76, 0));
for (const [x, z] of [[-0.68, -0.38], [0.68, -0.38], [-0.68, 0.38], [0.68, 0.38]]) mesh(new THREE.BoxGeometry(0.06, 0.76, 0.06), woodM, table, V(x, 0.38, z));
mesh(lathe([[0, 0], [0.06, 0], [0.07, 0.12], [0.05, 0.2], [0.03, 0.22]], 20), new THREE.MeshStandardMaterial({ color: 0xd8f0f4, roughness: 0.05, transparent: true, opacity: 0.5, envMapIntensity: 3 }), table, V(-0.5, 0.785, -0.2)); // jar with flowers
for (let i = 0; i < 5; i++) { const fl = mesh(new THREE.SphereGeometry(0.035, 10, 8), std(['#f2c230', '#e83a5a', '#ffffff', '#3f7fc0', '#e83a5a'][i], { roughness: 0.5 }), table, V(-0.5 + Math.sin(i * 1.3) * 0.06, 1.05 + (i % 2) * 0.05, -0.2 + Math.cos(i * 1.3) * 0.05)); mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.26, 4), stemM, table, V(fl.position.x, 0.92, fl.position.z)); }
const stampG = new THREE.Group(); table.add(stampG);
mesh(lathe([[0, 0], [0.06, 0], [0.06, 0.04], [0.02, 0.06], [0.02, 0.14], [0.04, 0.17], [0.035, 0.2], [0, 0.2]], 20), col('#3a2a1a', { roughness: 0.35 }), stampG, V(0, 0, 0));
mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.012, 20), col('#3a3aa8'), stampG, V(0, 0.002, 0));
// the bench + the old couple sit behind the table; on the wall — the wedding photo framed with a рушник
mesh(new THREE.BoxGeometry(1.6, 0.06, 0.4), woodM, house, V(-0.95, 0.46, -1.2)); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.46, 0.36), woodM, house, V(-0.95 + s * 0.7, 0.23, -1.2)); mesh(new THREE.BoxGeometry(1.6, 0.5, 0.05), woodM, house, V(-0.95, 0.75, -1.4));
const photoD = canvasTex(400, 500, (g, w, h) => { g.fillStyle = '#c8b898'; g.fillRect(0, 0, w, h); g.filter = 'sepia(0.6) contrast(1.15)';
  g.drawImage(drawCharacter({ ...LYUSYA, expr: 'happy', arms: 'down' }), 10, 30, 210, 420); g.drawImage(drawCharacter({ ...VASYL, expr: 'happy', arms: 'down' }), 170, 20, 220, 440); g.filter = 'none'; g.fillStyle = 'rgba(70,40,20,0.25)'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(115, 108, 70, 30, 0, Math.PI, 0); g.fill(); // the veil
  g.strokeStyle = '#6a4a2a'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18); });
const photo = mesh(new THREE.BoxGeometry(0.5, 0.62, 0.03), [woodM, woodM, woodM, woodM, new THREE.MeshStandardMaterial({ map: photoD, roughness: 0.12, envMapIntensity: 1.8 }), woodM], house, V(-0.95, 1.85, -1.58));
const rushT = canvasTex(128, 512, (g, w, h) => { g.fillStyle = '#f8f4ea'; g.fillRect(0, 0, w, h); for (let y = 20; y < h; y += 60) for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#2a2a2a' : '#c8282e'; g.fillRect(20 + k * 22, y + (k % 2) * 10, 16, 16); } g.fillStyle = '#c8282e'; for (let x = 0; x < w; x += 12) g.fillRect(x, h - 30, 6, 30); });
for (const s of [-1, 1]) { const r = mesh(new THREE.PlaneGeometry(0.16, 0.85), new THREE.MeshStandardMaterial({ map: rushT, side: THREE.DoubleSide, roughness: 0.9 }), house, V(-0.95 + s * 0.34, 1.72, -1.57)); r.rotation.z = s * 0.08; }
mesh(new THREE.PlaneGeometry(0.85, 0.18), new THREE.MeshStandardMaterial({ map: rushT, side: THREE.DoubleSide, roughness: 0.9 }), house, V(-0.95, 2.2, -1.57)).rotation.z = Math.PI / 2;
// window with an evening glow + a lamp with a fringed shade (HDR bulb)
const winH = mesh(new THREE.PlaneGeometry(0.9, 0.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.4, 2.1) }), house, V(1.9, 1.6, -1.59)); mesh(new THREE.BoxGeometry(1.0, 0.9, 0.04), col('#3f7fc0'), house, V(1.9, 1.6, -1.6));
mesh(new THREE.BoxGeometry(0.04, 0.8, 0.05), col('#3f7fc0'), house, V(1.9, 1.6, -1.56)); mesh(new THREE.BoxGeometry(0.9, 0.04, 0.05), col('#3f7fc0'), house, V(1.9, 1.6, -1.56));
const shade = mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.22, 20, 1, true), col('#e8a040', { roughness: 0.8, side: THREE.DoubleSide, emissive: 0x6a3a10, emissiveIntensity: 0.6 }), house, V(0.2, 2.35, -0.4));
mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6, 4.4) }), house, V(0.2, 2.26, -0.4));
mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), col('#2a2a2a'), house, V(0.2, 2.6, -0.4));
// a stove corner with a pot, a shelf with plates: life in the frame
mesh(rbox(0.9, 1.2, 0.8, 0.06), col('#f4f0e6', { roughness: 0.9 }), house, V(1.75, 0.6, -1.15));
mesh(lathe([[0, 0], [0.14, 0], [0.16, 0.12], [0.14, 0.2], [0.12, 0.22]], 20), std(0x8a4a2a, { roughness: 0.4, envMapIntensity: 1.5 }), house, V(1.75, 1.2, -1.05));
mesh(new THREE.BoxGeometry(0.9, 0.03, 0.2), woodM, house, V(-1.2, 1.9, -1.5)); for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 20).rotateX(Math.PI / 2 - 0.2), std(['#f4f0e6', '#3f7fc0', '#f4f0e6', '#c8282e'][i], { roughness: 0.15, envMapIntensity: 2 }), house, V(-1.55 + i * 0.22, 2.0, -1.5));

// ---------- life in the bus (STYLE §13.3): string bags, hats, a newspaper, notices ----------
const avoska = (p, fill) => { const g = new THREE.Group(); g.position.copy(p); bus.add(g); const net = mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a6a3a, wireframe: true }), g, V(0, -0.18, 0)); net.scale.y = 1.3;
  mesh(new THREE.TorusGeometry(0.06, 0.008, 4, 10), col('#3a6a3a'), g, V(0, 0, 0)); fill.forEach(([c, r, x, y]) => mesh(new THREE.SphereGeometry(r, 10, 8), std(c, { roughness: 0.6 }), g, V(x, y, 0))); return g; };
avoska(V(-1.15, 1.55, -0.85), [['#e8b860', 0.07, 0, -0.22], ['#c89040', 0.06, 0.04, -0.12]]); // bread
avoska(V(1.15, 1.55, -1.95), [['#c86a3a', 0.05, -0.03, -0.24], ['#d8a040', 0.05, 0.04, -0.2], ['#c86a3a', 0.05, 0.0, -0.14]]); // onions
avoska(V(-1.15, 1.55, 2.4), [['#e8e0c8', 0.06, 0, -0.22], ['#7a3a8a', 0.05, 0.05, -0.15]]);
for (const [x, z, c] of [[-0.95, -2.2, '#3a3a40'], [0.95, 1.2, '#6a5a3a'], [-0.95, 0.5, '#c8282e']]) { const hat = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.07, 16), col(c, { roughness: 0.9 }), bus, V(x, BCEIL - 0.12, z)); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 16), col(c, { roughness: 0.9 }), bus, V(x, BCEIL - 0.155, z)); }
const newsT = canvasTex(256, 320, (g, w, h) => { g.fillStyle = '#ece6d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2a2a'; g.font = '900 30px Inter'; g.textAlign = 'center'; fitText(g, 'ВІСТІ', w * 0.8, 900, 40); g.fillText('ВІСТІ', w / 2, 36); g.fillRect(10, 46, w - 20, 3);
  const r = rng(111); for (let y = 60; y < h - 10; y += 9) for (let x = 12; x < w - 12; x += 0) { const l = 10 + r() * 40; g.fillStyle = 'rgba(40,40,40,0.55)'; g.fillRect(x, y, Math.min(l, w - 12 - x), 4); x += l + 5; } g.fillStyle = '#8a8a8a'; g.fillRect(14, 70, 100, 70); });
const news = mesh(new THREE.PlaneGeometry(0.26, 0.32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: newsT, roughness: 0.8 }), bus, V(0.95, 0.51, 1.9)); news.rotation.z = 0.3;
function notice(text, p, ry, bg = '#f4ecd6', fg = '#8a1a1a') { const t = canvasTex(512, 200, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); fbm(g, w, h, 113, ['rgba(120,90,50,0.2)'], 600, 1, 4); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, text, w * 0.84, 900, 70); g.fillText(text, w / 2, h / 2 + 4); });
  const m = mesh(new THREE.PlaneGeometry(0.42, 0.164), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), bus, p); m.rotation.y = ry; return m; }
notice('БЕРЕЖІТЬ ХЛІБ', V(-1.23, 1.86, -2.0), Math.PI / 2); notice('КВИТОК ЗБЕРІГАЙТЕ', V(1.23, 1.86, 0.4), -Math.PI / 2); notice('НЕ ВІДВОЛІКАЙТЕ ВОДІЯ', V(-0.6, 1.9, BZF + 0.03), 0, '#2a6ab0', '#ffffff');
// a sack + a crate of chicks under granny's seat, a fishing rod along the rack
mesh(rbox(0.36, 0.2, 0.26, 0.03), woodM, bus, V(0.9, 0.1, -0.05));
for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.035, 8, 6), std(0xf2d84a, { roughness: 0.8 }), bus, V(0.8 + i * 0.05, 0.22, -0.05 + (i % 2) * 0.04));
mesh(new THREE.CylinderGeometry(0.008, 0.012, 2.6, 6).rotateX(Math.PI / 2), col('#8a6a3a'), bus, V(-0.98, BCEIL - 0.16, 0.6));

// ======================= CAST =======================
const seatY = (sc) => 0.5 - 0.86 * sc; const SEAT_Y = seatY(0.62); // seated card base: hips on the cushion (0.5 m), legs hidden ('none')
const lyusya = new Card(LYUSYA, bus); lyusya.scale0 = 0.62;
const vasyl = new Card(VASYL, bus); vasyl.scale0 = 0.68;
const granny = new Card(GRANNY, bus); granny.scale0 = 0.64;
const milkman = new Card(MILKMAN, bus); milkman.scale0 = 0.68;
const aunt = new Card(AUNT, bus); aunt.scale0 = 0.66;
const driver = new Card(DRIVER, bus); driver.scale0 = 0.68;
const pass1 = new Card({ ...MILKMAN, color: '#7a5a3a', hat: 'beret', hatColor: '#2a2a2a', mustache: false, expr: 'sleepy' }, bus); pass1.scale0 = 0.68;
const pass2 = new Card({ ...AUNT, color: '#3a8a6a', hatColor: '#e8c830', outfit: 'housecoat', expr: 'smile', arms: 'down' }, bus); pass2.scale0 = 0.64;
const lyuOut = new Card(LYUSYA, out3); lyuOut.scale0 = 0.74; const vasOut = new Card(VASYL, out3); vasOut.scale0 = 0.8;
const lyuOld = new Card(LYUSYA_OLD, house); lyuOld.scale0 = 0.62; const vasOld = new Card(VASYL_OLD, house); vasOld.scale0 = 0.68;
const henFn = o => drawHen(o.pose || 0, o.look || 1);
const hen = new Item(henFn, 0.34, 0.34, bus, V(0.6, 0.5, -0.5), { pose: 0, look: -1 });
const L_POS = V(-0.98, SEAT_Y, -1.4);
// ---------- [р10] ACTING TRACKS (STYLE §2.6 р10): one emotional line per character for the whole film ----------
// Every change is motivated by a word (CUE) and lands 2–4 frames before it (the face changes as the thought arrives),
// holds ≥ 30 frames, and is swapped under a blink with anticipation/overshoot (actOn in head.js).
lyusya.track = [[0, 'smile'], [CUE.PASSPORT - 8, 'happy'], [CUE.DOC - 4, 'shy'], [330, 'smile'], [690, 'dreamy'], [880, 'smile'],
  [CUE.HOLE + 1, 'shock', 1], [1300, 'worried'], [CUE.LYUDMYLO + 2, 'shock', 0.6], [CUE.BRAID8 + 4, 'shy'], [CUE.GIVE - 3, 'angry'], [1650, 'shy']];
vasyl.track = [[0, 'neutral'], [CUE.VASYL + 4, 'smile'], [CUE.NOTPASS + 2, 'dreamy'], [CUE.LOVE - 3, 'love', 1], [CUE.HOW + 2, 'worried'],
  [CUE.NU + 11, 'determined'], [CUE.HOLE + 3, 'shock', 1], [CUE.PICK - 3, 'determined'], [CUE.READ + 2, 'smile'], [CUE.SAY - 3, 'smug'],
  [CUE.GIVE + 3, 'smile', 0.3], [CUE.WILL - 2, 'smug']];
// the village: everyone has their own line; at «все село дивиться» they turn to Vasyl one by one (staggered 4–8 frames),
// at the pothole they jump one after another, then settle into watching the couple
milkman.track = [[0, 'smug'], [CUE.VILLAGE - 18, 'listen'], [CUE.HOLE + 5, 'shock', 0.7], [CUE.HOLE + 50, 'smug']];
aunt.track = [[0, 'smile'], [CUE.VILLAGE - 12, 'eyeroll'], [CUE.HOLE + 9, 'shock', 0.7], [CUE.HOLE + 56, 'listen']];
granny.track = [[0, 'determined'], [CUE.VILLAGE - 24, 'smug'], [CUE.HOLE + 7, 'shock', 0.7], [CUE.HOLE + 60, 'smug']];
pass1.track = [[0, 'sleepy'], [CUE.VILLAGE - 6, 'smug'], [CUE.HOLE + 11, 'shock', 0.7], [CUE.HOLE + 64, 'listen']];
pass2.track = [[0, 'smile'], [CUE.VILLAGE - 20, 'listen'], [CUE.HOLE + 6, 'shock', 0.7], [CUE.HOLE + 52, 'smile']];
driver.track = [[0, 'determined'], [CUE.VILLAGE - 10, 'smug'], [CUE.HOLE + 2, 'shock', 0.5], [CUE.HOLE + 46, 'determined']];
lyuOut.track = [[0, 'shy'], [CUE.NOTHIS + 2, 'smile']];
vasOut.track = [[0, 'smile'], [CUE.NOTHIS + 4, 'happy']];
lyuOld.track = [[0, 'smile'], [CUE.BRAIDEND + 6, 'shy']];
vasOld.track = [[0, 'smile'], [CUE.BRAIDEND + 12, 'happy']];
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const NAMES = new Map([[lyusya, 'Люся'], [vasyl, 'Василь'], [granny, 'бабця'], [milkman, 'дядько'], [aunt, 'тітка'], [lyuOut, 'Люся'], [vasOut, 'Василь'], [lyuOld, 'Люся'], [vasOld, 'Василь'], [pass1, 'пасажир'], [pass2, 'пасажирка']]);
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16, card: c });
// eye catchlights (HDR — STYLE §4 р8) on dot-eye expressions
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.004; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral'); };
// tape + tags on Lyusya's card (they billboard with her)
const bp = braidPoints(LYUSYA), bTop = px2local(bp[0][0] - 40, bp[0][1]), bTip = px2local(bp[bp.length - 1][0] - 40, bp[bp.length - 1][1]);
const tapeLen = bTop.y - bTip.y, tapeGeo = new THREE.PlaneGeometry(0.06, tapeLen); tapeGeo.translate(0, -tapeLen / 2, 0);
const tape = new THREE.Mesh(tapeGeo, tapeM); tape.position.set(bTop.x, bTop.y, 0.02); lyusya.mesh.add(tape);
const tagTop = tag('16 р.'), tagMid = tag('12 р.'), tagTip = tag('8 р.', '#f2c230'), tagM = tag('≈ 1 м', '#c8282e', '#ffffff', 0.2, 0.09), tagCm = tag('+1 см / міс', '#3f7fc0', '#ffffff', 0.24, 0.07);
tagTop.position.set(bTop.x - 0.11, bTop.y - 0.02, 0.03); tagMid.position.set(bTop.x - 0.11, (bTop.y + bTip.y) / 2, 0.03); tagTip.position.set(bTip.x - 0.11, bTip.y + 0.02, 0.03);
tagM.position.set(bTop.x - 0.13, (bTop.y + bTip.y) / 2 + 0.1, 0.035); tagCm.position.set(bTop.x - 0.14, bTop.y + 0.08, 0.035);
const braidTags = [tagTop, tagMid, tagTip, tagM, tagCm]; braidTags.forEach(m => lyusya.mesh.add(m));
const BRAID_MID = () => lyusya.mesh.updateWorldMatrix(true, true) || lyusya.mesh.localToWorld(V(bTop.x + 0.02, (bTop.y + bTip.y) / 2, 0));
const BRAID_TOPW = () => lyusya.mesh.localToWorld(V(bTop.x + 0.02, bTop.y, 0)), BRAID_TIPW = () => lyusya.mesh.localToWorld(V(bTip.x + 0.02, bTip.y, 0));

// ======================= LIGHTS =======================
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a6a48, 1.0); scene.add(hemi);
// [р10б] a soft warm face light on Lyusya by the window in the long take C_look…C_nu: the sky fill from the window read her face cold (b 7–8, v3)
const faceL = new THREE.PointLight(0xffc890, 0, 1.1, 2); faceL.castShadow = false; scene.add(faceL);
const key = new THREE.DirectionalLight(0xffe2b0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 40 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xffd0a0, 0); scene.add(fill, fill.target); // warm fill from the camera side when the key is behind (STYLE §2.5 р8)
const busBounce = new THREE.PointLight(0xffc890, 0, 5, 1.4); busBounce.position.set(0, 1.6, -1.0); bus.add(busBounce);
const busBack = new THREE.PointLight(0xffd8a8, 0, 4, 1.4); busBack.position.set(0, 1.7, 2.6); bus.add(busBack);
const specA = new THREE.PointLight(0xfff4e0, 0, 6, 1.2); specA.position.set(0.4, 1.95, -1.6); bus.add(specA);
const specB = new THREE.PointLight(0xfff4e0, 0, 6, 1.2); specB.position.set(-0.4, 1.95, 1.8); bus.add(specB);
const lampH = new THREE.PointLight(0xffc070, 0, 6, 1.3); lampH.position.set(0.2, 2.2, -0.4); house.add(lampH);
const allLights = [hemi, key, fill, busBounce, busBack, lampH, specA, specB];
// walls and roof of the bus cast shadows, so the sun comes in through the windows in stripes (the pillars)
bus.traverse(o => { if (o.isMesh && !lands.includes(o) && o.geometry.type !== 'PlaneGeometry') o.castShadow = true; });
bus.children.forEach(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.x) > 1.2 && Math.abs(o.position.x) < 1.3) o.castShadow = true; });
ceil.castShadow = true;
function applyMood(m) {
  allLights.forEach(L => (L.intensity = 0)); renderer.toneMappingExposure = 0.95; scene.environmentIntensity = 0.6; scene.background = null; scene.fog = null;
  grade.uniforms.warm.value = 0.8; grade.uniforms.cold.value = 0; grade.uniforms.mem.value = 0;
  bus.visible = m.startsWith('bus'); out3.visible = m.startsWith('out'); house.visible = m === 'house'; passport.visible = true;
  if (m.startsWith('bus')) { hemi.color.set(0xd8e4f4); hemi.groundColor.set(0xa87a58); hemi.intensity = 0.95;
    key.color.set(0xffe0a8); key.intensity = 3.4; key.position.set(7, 5.2, -3.5); key.target.position.set(-0.6, 0.6, -1.0); // the sun from the right: through the windows onto Lyusya's side
    fill.color.set(0xffd2a4); fill.intensity = 0.7; fill.position.set(0, 1.6, -6); fill.target.position.set(0, 0.9, 0);
    busBounce.intensity = 1.6; busBack.intensity = 1.4; specA.intensity = 5; specB.intensity = 5; renderer.toneMappingExposure = 0.67; grade.uniforms.warm.value = 0.9; }
  if (m.startsWith('out')) { scene.background = skyOut; scene.environmentIntensity = 0.45; hemi.color.set(0xbcd8f4); hemi.groundColor.set(0x9aa06a); hemi.intensity = 1.15;
    key.color.set(0xfff0d0); key.intensity = 3.2; key.position.set(XO + 14, 16, -8); key.target.position.set(XO, 0, 0); renderer.toneMappingExposure = 0.74; scene.fog = new THREE.Fog(0xcfe0ee, 30, 140); }
  if (m.startsWith('house')) { hemi.color.set(0xffe0c0); hemi.groundColor.set(0x6a4a30); hemi.intensity = 0.7; lampH.intensity = 4.5;
    key.color.set(0xffc888); key.intensity = 1.6; key.position.set(XH + 1.9, 2.6, 1.8); key.target.position.set(XH + 0.2, 0.8, -0.8);
    fill.color.set(0xffc898); fill.intensity = 0.6; fill.position.set(XH, 1.5, 3); fill.target.position.set(XH + 0.2, 1.0, -1); renderer.toneMappingExposure = 0.62; grade.uniforms.warm.value = 1.0; }
  if (m.endsWith('_mem')) grade.uniforms.mem.value = 0.28; // «мабуть, так»: the imagined part is a warm memory
  key.target.updateMatrixWorld(); fill.target.updateMatrixWorld();
}
const MOOD = id => id[0] === 'A' || id[0] === 'C' ? 'bus' : id[0] === 'E' ? 'bus_mem' : id[0] === 'B' ? 'out' : id[0] === 'D' || id[0] === 'F' ? 'out_mem' : 'house';

// ======================= CAMERA (eye level or above; STYLE §5.1) =======================
let rollAmp = 0.024; // ±1.4°, period ~3.7 s → 40–65 % of frames show roll (STYLE §5.6 р8)
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0011 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); } // DOF 4–7 (р8: «Серце» 1.4/2.4 → 11; 1.0/1.6 → 3.1)
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
// keyed path: [[frame, pos, target, fov]] — never a dead stop at a key (0.7 linear + 0.3 ease)
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const LH = () => headOf(lyusya)(), VH = () => headOf(vasyl)();
const PASS_HOLD = px2local(266, 548).add(V(0, 0, 0.07)), PASS_UP = px2local(382, 318).add(V(0, 0, 0.07));
function holdPassport(card, at = PASS_HOLD, open = 0, tilt = -0.5) { card.mesh.add(passport); passport.position.copy(at); passport.rotation.set(tilt, 0, 0); passport.scale.setScalar(1); setPassport(open); }
const passW = () => passport.localToWorld(V(0, 0, 0));
function sitAll(n) { // everyone in their seats; the bus rattles a little (life, STYLE §2.6)
  const rat = (k) => Math.sin(n * 1.3 + k) * 0.004;
  // [р10] everyone SITS on a real seat: thighs on the cushion, shins in front of its edge (cushion top 0.5, front edge 0.22 forward)
  const F = 0.22;
  lyusya.sit(L_POS.x, -1.4, -1.4 - F, 0.5, rat(0));
  vasyl.sit(-0.35, 3.45, 3.45 - F, 0.5, rat(1));
  milkman.sit(-0.55, -2.5, -2.5 - F, 0.5, rat(2));
  aunt.sit(0.62, -1.4, -1.4 - F, 0.5, rat(3));
  granny.sit(0.62, -0.3, -0.3 - F, 0.5, rat(4));
  pass1.sit(0.98, 0.8, 0.8 - F, 0.5, rat(5));
  pass2.sit(-0.95, 1.9, 1.9 - F, 0.5, rat(6));
  driver.sit(-0.6, -4.0, -4.0 - F, 0.5, rat(7));
  hen.group.position.set(0.6, 0.5 + Math.abs(Math.sin(n * 0.4)) * 0.01, -0.52); hen.set({ pose: 0, look: -1 });
  cans[0].position.set(-0.2, 0, -2.05); cans[1].position.set(-0.24, 0, -2.4); cans[2].position.set(-0.1, 0, -2.25);
  aBasket.position.set(0.28, 0, -1.65);
  holdPassport(lyusya);
}
// the countryside scrolls past the windows; poplar shadows flicker the sun
function busTime(n, sunK = 1) { lands.forEach((m, i) => (m.material.map.offset.x = (i ? -1 : 1) * n * 0.0016)); frontWin.material.map = landTex; landTex.offset.x = n * 0.0008;
  key.intensity *= sunK * (0.86 + 0.14 * Math.sin(n * 0.21) * Math.sin(n * 0.047 + 1)); }

// ======================= SHOTS =======================
let qpop = 0, focusBoards = [], named = [];
const cornersOf = (obj, hw, hh, z = 0.01) => [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => obj.localToWorld(V(x, y, z)));
const PAGE_BOARD = { name: 'паспорт: ЛЮДМИЛА 16', corners: () => [passport.localToWorld(V(-pW, -pH / 2, 0.01)), passport.localToWorld(V(pW, -pH / 2, 0.01)), passport.localToWorld(V(pW, pH / 2, 0.01)), passport.localToWorld(V(-pW, pH / 2, 0.01))] };
function setupShot(id, n, t) {
  const mood = MOOD(id); applyMood(mood); cards.forEach(c => c.reset()); items.forEach(i => i.reset());
  rollAmp = 0.024; qpop = 0; focusBoards = []; named = []; bloom.strength = 0.3; bloom.threshold = 6.0;
  tape.visible = false; braidTags.forEach(m => (m.visible = false)); tape.scale.y = 1; drawPage(0); refreshPages(); stampG.position.set(0.3, 1.2, 0.1); drawClock(12);
  hen.group.visible = mood.startsWith('bus');
  if (mood.startsWith('bus')) { sitAll(n); busTime(n); }
  switch (id) {
    // ---------------- A: Lyusya and the new passport ----------------
    case 'A_lyusya': lyusya.set({ expr: 'smile' }); named = [{ c: lyusya, f0: 0, f1: 14 }];
      keyed(n, [[0, V(-0.35, 1.42, -2.05), LH().add(V(0, -0.14, 0)), 56], [62, V(-0.42, 1.36, -1.95), LH().add(V(0, -0.2, 0)), 54]]); break;
    case 'A_pass': lyusya.set({ expr: 'happy' }); keyed(n, [[63, V(-0.2, 1.36, -1.78), passW().add(V(0.02, -0.03, 0)), 38], [108, V(-0.25, 1.44, -2.45), LH().add(V(0, -0.22, 0)), 54], [148, V(-0.5, 1.08, -1.95), passW().add(V(-0.017, 0.04, 0)), 50]], 0.7); break;
    case 'A_open': { const o = smooth((n - CUE.SEE - 4) / 14); holdPassport(lyusya, PASS_HOLD, o, -0.75 + 0.25 * o); lyusya.set({ expr: n < CUE.DOC ? 'happy' : 'shy' });
      if (n >= CUE.SEE + 14 && n < CUE.DOC + 10) focusBoards = [PAGE_BOARD];
      keyed(n, [[149, V(-0.5, 1.08, -1.95), passW().add(V(-0.017, 0.04, 0)), 50], [200, V(-0.72, 0.98, -1.96), passW().add(V(-0.017, 0, 0)), 50], [277, V(-0.35, 1.38, -2.0), LH().add(V(0, -0.22, 0)), 54]], 0.7); break; }
    // ---------------- B: the dusty road ----------------
    case 'B_road': { const z = 20 - (n - 278) * 0.25; placeBusX(z); passport.visible = false;
      keyed(n, [[278, V(XO + 7.4, 4.0, z - 15), V(XO + 0.9, 1.5, z), 48], [360, V(XO + 7.0, 3.8, z - 11.5), V(XO + 0.9, 1.6, z), 46]]); break; }
    case 'B_sign': { const z = 20 - (n - 278) * 0.25; placeBusX(z); passport.visible = false; focusBoards = n > 365 && n < 410 ? [{ name: 'покажчик 12 км', corners: () => cornersOf(kmBoard, 0.45, 0.225, 0.02) }] : [];
      keyed(n, [[361, V(XO - 1.6, 2.4, -9.6), V(XO - 3.3, 1.75, -6), 48], [423, V(XO - 1.0, 2.6, -10.6), V(XO - 2.6, 1.6, -6.3), 52]]); break; }
    // ---------------- C: half the village, Vasyl, the braid, the hinge ----------------
    case 'C_aisle': milkman.set({ expr: 'smug' }); aunt.set({ expr: 'smile', talk: talk(n, n > 495 && n < 520) }); granny.set({ expr: 'determined' }); hen.set({ pose: n >= 518 && n < 532 && (n >> 2) % 2 ? 1 : 0, look: -1 });
      keyed(n, [[424, V(0.1, 1.62, -3.9), V(-0.35, 0.6, -2.3), 54], [470, V(0.15, 1.6, -3.5), V(-0.4, 0.7, -2.4), 52], [495, V(0.05, 1.58, -2.9), V(0.55, 0.78, -1.45), 50], [539, V(0.0, 1.55, -1.9), V(0.58, 0.7, -0.5), 50]]); break;
    case 'C_vasyl': vasyl.set({ expr: 'smile' }); named = [{ c: vasyl, f0: 570, f1: 590 }];
      keyed(n, [[540, V(0.0, 1.58, 0.6), VH().add(V(0, -0.12, 0)), 50], [626, V(0.05, 1.55, 1.8), VH().add(V(0, -0.15, 0)), 48]]); break;
    case 'C_look': vasyl.set({ expr: 'love' }); lyusya.set({ expr: 'smile' });
      keyed(n, [[627, V(0.05, 1.7, 1.4), passW(), 46], [662, V(0.12, 1.64, -0.9), LH().add(V(0, -0.2, 0)), 48], [690, V(-0.25, 1.25, -2.25), BRAID_MID(), 42]], 0.8); break;
    case 'C_braid': { lyusya.set({ expr: 'smile' }); tape.visible = true; tape.scale.y = Math.max(0.02, smooth((n - CUE.WAIST) / 36));
      tagM.visible = n >= CUE.METRE - 2; tagM.scale.setScalar(n >= CUE.METRE - 2 ? Math.min(1, 0.6 + (n - CUE.METRE + 2) * 0.08) : 1); tagCm.visible = n >= CUE.CM; tagTop.visible = n >= CUE.CM + 14; tagMid.visible = n >= CUE.CM + 26; tagTip.visible = n >= CUE.EIGHT - 4;
      tagTip.scale.setScalar(n >= CUE.EIGHT - 4 ? 1 + 0.25 * Math.max(0, Math.sin((n - CUE.EIGHT + 4) * 0.25)) * (n < CUE.EIGHT + 30) : 1);
      focusBoards = n > CUE.METRE + 4 ? [{ name: 'мітка ≈1 м', corners: () => cornersOf(tagM, 0.1, 0.045, 0.002) }] : [];
      keyed(n, [[691, V(-0.3, 1.25, -2.4), BRAID_MID().add(V(0.05, 0, 0)), 44], [760, V(-0.36, 1.14, -2.4), BRAID_MID().add(V(0.1, 0, 0)), 46], [820, V(-0.38, 1.18, -2.4), BRAID_TOPW().add(V(0.21, 0, 0)), 46], [885, V(-0.3, 1.12, -2.45), BRAID_TIPW().add(V(0.14, 0.1, 0)), 46]], 0.6); break; }
    case 'C_love': { vasyl.set({ expr: 'love' }); drawClock(12 + Math.round(8 * smooth((n - 930) / 70))); named = [{ c: vasyl, f0: 929, f1: 949 }];
      focusBoards = n > 960 ? [{ name: 'годинник', corners: () => cornersOf(clock, 0.17, 0.17, 0.03) }] : [];
      keyed(n, [[886, V(-0.05, 1.42, 1.8), VH().add(V(0.24, -0.05, 0)), 54], [924, V(-0.1, 1.42, 2.5), VH().add(V(0.04, -0.04, 0)), 40], [960, V(-0.02, 1.45, 1.82), VH().add(V(0.36, 0.0, 0)), 56], [1007, V(0.05, 1.48, 1.8), VH().add(V(0.38, 0.02, 0)), 56]]); break; }
    case 'C_hinge': vasyl.set({ expr: 'worried' }); granny.set({ expr: 'smug' }); milkman.set({ expr: 'listen' }); aunt.set({ expr: 'eyeroll' }); pass1.set({ expr: 'smug' }); pass2.set({ expr: 'listen' }); driver.set({ expr: 'smug' }); hen.set({ look: 1 }); lyusya.set({ expr: 'smile' });
      qpop = n >= CUE.VILLAGE + 14 ? clamp01((n - CUE.VILLAGE - 14) / 6) : 0;
      keyed(n, [[1008, V(-0.05, 1.55, 1.9), VH().add(V(0, -0.1, 0)), 48], [1040, V(0.35, 1.8, 2.55), VH().add(V(0, -0.12, 0)), 50], [1072, V(0.2, 1.85, 2.9), V(-0.1, 0.95, -0.6), 50], [1108, V(0.15, 1.82, 2.6), V(-0.2, 0.95, -1.2), 52]]); break;
    case 'C_nu': lyusya.set({ expr: 'smile' }); vasyl.set({ expr: 'determined' }); grade.uniforms.mem.value = 0.28 * smooth((n - CUE.MAYBE) / 25);
      keyed(n, [[1109, V(0.0, 1.68, -0.1), V(-0.5, 0.85, -1.5), 56], [1160, V(0.0, 1.6, -2.4), LH().add(V(0, -0.1, 0)), 52], [1212, V(-0.2, 1.35, -2.5), LH().add(V(0, -0.15, 0)), 48]]); break;
    // ---------------- D: the pothole ----------------
    case 'D_hole': { const z = -8 - (n - 1213) * 0.25, h = n >= CUE.HOLE ? 0.22 * Math.exp(-(n - CUE.HOLE) / 7) * Math.abs(Math.sin((n - CUE.HOLE) * 0.55)) : 0; placeBusX(z, h, h * 0.12); passport.visible = false;
      keyed(n, [[1213, V(XO + 6.0, 2.2, -23), V(XO + 1.6, 0.6, -18.5), 50], [1265, V(XO + 6.4, 2.4, -25), V(XO + 1.4, 0.9, -22), 50]]);
      if (n >= CUE.HOLE && n < CUE.HOLE + 8) camera.position.y += Math.sin(n * 2.1) * 0.05; break; }
    // ---------------- E: the passport flies; Vasyl reads; the dialogue ----------------
    case 'E_fly': { const u = clamp01((n - 1268) / 40), a = V(-0.95, 0.75, -1.3), b = V(-0.3, 0.03, 3.0); scene.add(passport); passport.scale.setScalar(0.74); setPassport(0.3 + 0.5 * Math.sin(u * 9) ** 2);
      passport.position.lerpVectors(a, b, u); passport.position.y += Math.sin(Math.PI * u) * 0.9; passport.rotation.set(u * 9, u * 5, u * 3);
      if (u >= 1) { passport.position.copy(b); passport.rotation.set(-Math.PI / 2, 0, 0.3); setPassport(1); }
      cards.forEach(c => c.group.visible && c.set({ expr: 'shock' })); vasyl.set({ expr: 'shock' }); hen.set({ pose: (n >> 1) % 2, look: 1 }); named = [{ c: vasyl, f0: CUE.FEET - 10, f1: CUE.FEET + 10 }];
      keyed(n, [[1266, V(-0.25, 1.5, -2.5), LH().add(V(0, -0.1, 0)), 46], [1290, V(0.0, 1.6, -0.4), V(-0.35, 0.6, 1.8), 52], [1327, V(0.05, 1.68, 1.3), V(-0.3, 0.55, 3.0), 52]]);
      if (n < 1278) camera.position.y += Math.sin(n * 2.3) * 0.03 * (1278 - n) / 12; break; }
    case 'E_read': { const up = n >= CUE.PICK; vasyl.set({ expr: n < CUE.READ ? 'determined' : 'smile', arms: up ? 'hold' : 'down', talk: talk(n, n >= CUE.NAME && n < 1428) });
      if (up) holdPassport(vasyl, PASS_HOLD, smooth((n - CUE.PICK - 6) / 14), -0.55); else { scene.add(passport); passport.scale.setScalar(0.74); passport.position.set(-0.3, 0.03, 3.0); passport.rotation.set(-Math.PI / 2, 0, 0.3); setPassport(1); }
      if (n >= CUE.NAME - 6 && n < 1425) focusBoards = [PAGE_BOARD];
      keyed(n, [[1328, V(0.05, 1.68, 1.3), V(-0.3, 0.55, 3.0), 52], [1365, V(-0.15, 1.35, 2.2), VH().add(V(0, -0.25, 0)), 46], [1405, V(-0.3, 1.15, 2.6), passW().add(V(0, -0.1, 0)), 42], [1433, V(-0.1, 1.4, 2.1), VH().add(V(0, -0.2, 0)), 48]], 0.7); break; }
    case 'E_say': vasyl.at(-0.28, 0, -0.95).set({ legs: 'stand', expr: 'smug', arms: 'hold', talk: talk(n, n >= CUE.SAY && n < 1540) }); vasyl.contact.visible = true; vasyl.group.scale.setScalar(0.76); holdPassport(vasyl, PASS_HOLD, 1, -0.4);
      lyusya.set({ arms: 'lap' }); named = [{ c: lyusya, f0: 1446, f1: 1466 }];
      keyed(n, [[1434, V(0.4, 1.6, -3.35), V(-0.6, 0.98, -1.2), 54], [1486, V(0.02, 1.42, -2.55), LH().add(V(0, -0.12, 0)), 44], [1545, V(0.2, 1.55, -3.05), V(-0.72, 0.95, -1.28), 52]]); break;
    case 'E_red': vasyl.at(-0.28, 0, -0.95).set({ legs: 'stand', expr: 'smug', arms: 'hold' }); vasyl.contact.visible = true; vasyl.group.scale.setScalar(0.76); holdPassport(vasyl, PASS_HOLD, 0, -0.4);
      lyusya.set({ arms: n >= CUE.GIVE - 4 ? 'reach' : 'lap', flush: smooth((n - CUE.RED) / 10), talk: talk(n, n >= CUE.GIVE && n < 1615) }); named = [{ c: lyusya, f0: 1536, f1: 1556 }];
      keyed(n, [[1546, V(-0.3, 1.3, -2.5), LH().add(V(0, -0.15, 0)), 46], [1617, V(-0.42, 1.25, -2.3), LH().add(V(0.02, -0.15, 0)), 44]]); break;
    case 'E_give': vasyl.at(-0.28, 0, -0.95).set({ legs: 'stand', expr: 'smug', arms: 'passportUp', talk: talk(n, n >= CUE.WILL && n < 1672) }); vasyl.contact.visible = true; vasyl.group.scale.setScalar(0.76); holdPassport(vasyl, PASS_UP, 0, 0.2);
      lyusya.set({ expr: 'angry', flush: 1, arms: 'reach' });
      keyed(n, [[1618, V(0.3, 1.5, -2.5), VH().add(V(0, -0.12, 0)), 50], [1675, V(0.2, 1.52, -2.3), VH().add(V(0.05, -0.05, 0)), 50]]); break;
    // ---------------- F: the bus stop ----------------
    case 'F_stop': { const z = n < 1700 ? 29.5 : 29.5 - Math.pow((n - 1700) / 30, 2) * 6; placeBusX(z);
      lyuOut.at(-2.9, 0, 30.7).set({ expr: 'shy', arms: 'hold' }); vasOut.at(-2.2, 0, 30.9).set({ expr: 'smile', arms: 'hold' }); holdPassport(lyuOut, PASS_HOLD, 0, -0.5); named = [{ c: vasOut, f0: 1676, f1: 1698 }];
      focusBoards = [{ name: 'ЗУПИНКА', corners: () => cornersOf(stopSign, 0.55, 0.17, 0.01) }];
      keyed(n, [[1676, V(XO - 1.2, 2.4, 36.0), V(XO - 2.6, 1.3, 30.6), 52], [1734, V(XO - 1.6, 2.3, 35.2), V(XO - 2.55, 1.35, 30.6), 50]]); break; }
    // ---------------- G: years later ----------------
    case 'G_stamp': { house.add(passport); passport.scale.setScalar(1.15); passport.position.set(0.45, 0.795, -0.6); passport.rotation.set(-Math.PI / 2, 0, 0); setPassport(1);
      const hit = n - CUE.STAMP, sy = hit < -26 ? 0.42 : hit < 0 ? 0.42 * (-hit / 26) ** 2 : hit < 8 ? 0 : Math.min(0.5, (hit - 8) * 0.03);
      stampG.position.set(0.12 + 0.3 * clamp01(-hit / 40), 0.81 + sy, 0.15); drawPage(hit >= 0 ? 1 : 0); refreshPages(); lyuOld.sit(-1.25, -1.2, -1.0, 0.49); vasOld.sit(-0.62, -1.2, -1.0, 0.49);
      if (hit > 2) focusBoards = [{ name: 'штамп ШЛЮБ', corners: () => [passport.localToWorld(V(0, -pH / 2, 0.01)), passport.localToWorld(V(pW, -pH / 2, 0.01)), passport.localToWorld(V(pW, pH / 2, 0.01)), passport.localToWorld(V(0, pH / 2, 0.01))] }];
      keyed(n, [[1735, V(XH + 0.4, 1.5, 0.3), V(XH + 0.6, 0.8, -0.6), 48], [1830, V(XH + 0.5, 1.42, 0.18), V(XH + 0.62, 0.8, -0.6), 44]], 0.6);
      if (hit >= 0 && hit < 5) { camera.position.y -= 0.01 * (5 - hit); } break; }
    case 'G_old': { house.add(passport); passport.scale.setScalar(1.15); passport.position.set(0.45, 0.795, -0.6); passport.rotation.set(-Math.PI / 2, 0, 0); setPassport(1); drawPage(1); refreshPages();
      stampG.position.set(0.42, 1.3, 0.15);
      lyuOld.sit(-1.25, -1.2, -1.0, 0.49); vasOld.sit(-0.62, -1.2, -1.0, 0.49); named = [];
      keyed(n, [[1831, V(XH + 0.4, 1.38, 0.12), V(XH + 0.5, 0.8, -0.6), 38], [1880, V(XH - 0.85, 1.5, 1.2), V(XH - 0.95, 1.0, -1.2), 52], [1934, V(XH - 0.95, 1.55, 1.45), V(XH - 0.95, 1.05, -1.2), 54]]); break; }
  }
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); }); // [р10] acting tracks + seated legs
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
}

// ---------- 2D overlays ----------
function overlays(ctx, id, n) {
  if (qpop > 0) { const s = 0.6 + 0.4 * qpop + Math.sin(n * 0.4) * 0.03; ctx.save(); ctx.translate(W * 0.76, H * 0.2); ctx.scale(s, s); ctx.textAlign = 'center'; ctx.font = `900 ${H * 0.14}px Inter`; ctx.lineWidth = H * 0.014; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a1414'; ctx.strokeText('?', 0, 0); ctx.fillStyle = '#ffffff'; ctx.fillText('?', 0, 0); ctx.restore(); }
}

// ---------- living camera (STYLE §5.6; code from style/live_camera.js) ----------
const TAKE_CUTS = new Set(TAKE_STARTS);
const GLIDE = 20;
function camPose() { return { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, f: bokeh.uniforms.focus.value, a: bokeh.uniforms.aperture.value }; }
function handheld(n) { camera.position.x += 0.008 * Math.sin(n * 0.031) + 0.003 * Math.sin(n * 0.083 + 1.3); camera.position.y += 0.005 * Math.sin(n * 0.027 + 0.7) + 0.0025 * Math.sin(n * 0.071) + (bus.visible ? 0.0015 * Math.sin(n * 1.9) : 0); }
let gliding = false;
function renderShot(s, n) {
  const i = SHOTS.indexOf(s), d = n - s.f0, len = s.f1 - s.f0 + 1, g = Math.min(GLIDE, Math.round(len * 0.6));
  let from = null;
  if (i > 0 && !TAKE_CUTS.has(s.id) && d < g) { const pr = SHOTS[i - 1]; setupShot(pr.id, pr.f1, 1); from = camPose(); }
  setupShot(s.id, n, d / (s.f1 - s.f0)); gliding = !!from;
  if (from) { const to = camPose(), k = smooth((d + 1) / g), k2 = k * k * (3 - 2 * k);
    const lift = Math.min(0.25, from.p.distanceTo(to.p) * 0.2) * Math.sin(Math.PI * k2);
    camera.position.lerpVectors(from.p, to.p, k2);
    // [р10б] the glide's lift arc never pushes the camera into the bus ceiling (v2 f1117: +0.25 m over a 1.82 m path → 1.99 m, roof seen from above)
    const room = bus.visible && Math.abs(bus.worldToLocal(camera.position.clone()).z) < 6 ? Math.max(0, BCEIL - 0.2 - bus.worldToLocal(camera.position.clone()).y) : 9;
    camera.position.y += Math.min(lift, room);
    camera.quaternion.slerpQuaternions(from.q, to.q, k2); camera.rotateZ(0.026 * Math.sin(Math.PI * k2)); // р8: the glide banks (roll ±1.5°)
    camera.fov = lerp(from.fov, to.fov, k2); camera.updateProjectionMatrix();
    bokeh.uniforms.focus.value = lerp(from.f, to.f, k2); bokeh.uniforms.aperture.value = lerp(from.a, to.a, k2) * (1 - 0.6 * Math.sin(Math.PI * k2));
    cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); }); items.forEach(it => { if (it.group.visible) it.face(camera.position); }); }
  { const k = smooth((n - 600) / 40) * (1 - smooth((n - 1192) / 20)); faceL.intensity = lyusya.group.visible && n >= 600 && n <= 1212 ? (0.55 + 0.75 * Math.exp(-(((n - 1138) / 18) ** 2))) * k : 0;
    if (faceL.intensity > 0) { const h = LH(); faceL.position.copy(h).add(camera.position.clone().sub(h).setY(0).normalize().multiplyScalar(0.4)).add(V(0.12, 0.12, 0)); } }
  handheld(n);
  composer.render();
}

// ---------- frame guards (STYLE §14.3 р8; code from style/guards.js) ----------
const _v = new THREE.Vector3();
function toScreen(p) { _v.copy(p).project(camera); return { x: (_v.x + 1) / 2, y: (1 - _v.y) / 2, z: _v.z }; }
const SUB_BAND = { y0: 0.62, y1: 0.78, x0: 0.18, x1: 0.82 };
function visibleHeads() { return cards.filter(c => c.group.visible && c.group.parent.visible && NAMES.has(c)).map(H_); }
function guardFaces(n, heads, hasSub) { if (!hasSub) return;
  for (const h of heads) { const c = toScreen(h.pos()); if (c.z > 1 || c.x < 0 || c.x > 1) continue; const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr2 = Math.abs(c.y - e.y);
    if (rr2 < 0.03) continue; // background extras smaller than 3 % of the frame are not faces the subtitle can cover
    if (c.y + rr2 * 0.6 > SUB_BAND.y0 && c.y - rr2 * 0.6 < SUB_BAND.y1 && c.x > SUB_BAND.x0 && c.x < SUB_BAND.x1) console.warn(`GUARD face-under-sub f=${n} ${h.name} y=${c.y.toFixed(2)}`); } }
function guardBoards(n, boards) { for (const b of boards) { const cs = b.corners().map(toScreen); if (cs.every(c => c.z > 1)) continue;
  if (cs.some(c => c.x < 0.05 || c.x > 0.95 || c.y < 0.04 || c.y > 0.96)) console.warn(`GUARD board-cut f=${n} ${b.name} ` + cs.map(c => `(${c.x.toFixed(2)},${c.y.toFixed(2)})`).join(' ')); } }
function lab(r, g, b) { const f = c => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; }; const R = f(r), G = f(g), Bb = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * Bb) / 0.9505, Y = 0.2126 * R + 0.7152 * G + 0.0722 * Bb, Z = (0.0193 * R + 0.1192 * G + 0.9505 * Bb) / 1.089; const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * h(Y) - 16, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))]; }
function guardHeadTone(n, ctx) { for (const h of visibleHeads()) { if (h.card !== lyusya && h.card !== vasyl && h.card !== lyuOld && h.card !== vasOld) continue;
    const p = toScreen(h.pos()); if (p.z > 1 || p.x < 0.05 || p.x > 0.95 || p.y < 0.05 || p.y > 0.95) continue;
    const e = toScreen(h.pos().clone().add(V(0, h.r, 0))), rr = Math.abs(p.y - e.y) * H, ss = []; if (rr < 20) continue;
    for (let k = 0; k <= 4; k++) { const a = k * Math.PI / 4, /* [р10б] skin only: the lower half of the ring (cheeks, chin) — the upper half hits caps/hair, whose shade is not skin tone */ px = ctx.getImageData(Math.round(p.x * W + Math.cos(a) * rr * 0.45) - 1, Math.round(p.y * H + Math.sin(a) * rr * 0.45) - 1, 3, 3).data;
      let r = 0, g = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; } const s = lab(r / 9, g / 9, b / 9); if (s[0] >= 30 && s[0] <= 92) ss.push(s[2]); }
    if (ss.length < 3) continue; ss.sort((a, b) => a - b); const Bb = ss[ss.length >> 1]; if (Bb < 8) console.warn(`GUARD head-cold f=${n} ${h.name} b=${Bb.toFixed(0)}`); } }
let _camPrev = null, _camStill = 0;
function guardCamMove(n, isCut) { const p = camera.position.clone(), q = V(0, 0, -1).applyQuaternion(camera.quaternion);
  if (_camPrev && !isCut && _camPrev.n === n - 1) { const dp = p.distanceTo(_camPrev.p), da = q.angleTo(_camPrev.q); _camStill = (dp < 0.0015 && da < 0.0006) ? _camStill + 1 : 0;
    if (_camStill === 36) console.warn(`GUARD cam-still f=${n}`); } else _camStill = 0;
  _camPrev = { p, q, n }; }
function guardNamed(n) { for (const k of named) { if (n < k.f0 || n > k.f1) continue; const c = toScreen(headOf(k.c)());
    if (c.z > 1 || c.x < 0.12 || c.x > 0.88 || c.y < 0.08 || c.y > 0.62) console.warn(`GUARD named-offscreen f=${n} ${NAMES.get(k.c)} (${c.x.toFixed(2)},${c.y.toFixed(2)})`); } }

// ---------- render ----------
// [р10б] guardCamClear for the bus: inside the bus footprint the camera stays ≥ 0.15 m under the ceiling and inside the walls
// («Люся і Василь» v2 f1117: a glide from a 1.95 m key overshot the 2.05 m ceiling — the frame showed the roof from above and black sky)
function guardCamBus(n) { if (!bus.visible) return; const p = bus.worldToLocal(camera.position.clone());
  if (p.z > BZF - 0.3 && p.z < BZB + 0.3 && Math.abs(p.x) < BW + 0.3 && p.y > 0 && p.y < BCEIL + 0.6 && (p.y > BCEIL - 0.15 || Math.abs(p.x) > BW - 0.1))
    console.warn(`GUARD cam-inside f=${n} bus shell (${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`); }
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
  guardHeadTone(n, octx); guardCamMove(n, TAKE_CUTS.has(s.id) && n === s.f0); guardExprPop(n); guardSeat(n); guardCamBus(n);
  overlays(octx, s.id, n);
  if (n > TOTAL - 14) { octx.fillStyle = `rgba(0,0,0,${smooth((n - (TOTAL - 14)) / 13) * 0.85})`; octx.fillRect(0, 0, W, H); }
  const hasSub = subs && drawSub(n);
  if (!gliding) { guardFaces(n, visibleHeads(), hasSub); guardBoards(n, focusBoards); guardNamed(n); } // guards judge settled framings; a glide is travel (STYLE §14.3 р8)
  return out.toDataURL('image/png');
};
window.TOTAL = TOTAL;
window.ready = true;
