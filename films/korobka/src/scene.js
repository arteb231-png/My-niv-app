// «Порожня коробка» — the scene (STYLE rev 14). The same stage: a giant eraser wipes out heroes nobody needs; the idea box is empty.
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
import { drawCharacter, drawButton, drawParrot, GEN_O, MYK_O, SOVIST, BORODA, VIKA, MYRO, GEN_G, DENYS, PETRO, GALYA, OREST, VITALIK, TARAS, LYUSYA, CANDIDATE } from './characters.js';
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




// ======================= «ВАША ЧЕРГА»: THE STAGE =======================
// One location (economy, STYLE §0.33): a theatre stage. Floor y 0, the stage edge at z +2.6, the back curtain at z −3.6.
// р14 prevention from day one: textures at real scale (seams ≥ 2 px in the final frame), overlay planes ≥ 6 cm,
// highlights only from real sources (footlights, the marquee bulbs, the spotlight), a warm face light in every shot.
const HR = rng(1616);
const SANS = (g, size, weight = 900) => (g.font = `${weight} ${size}px Inter`);
const glowM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const stage = new THREE.Group(); scene.add(stage);
const planks = (base, seed, w = 1024, h = 1024) => canvasTex(w, h, (g) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let y = 0; y < h; y += 64) { g.fillStyle = r() < 0.5 ? `rgba(${r() * 40},${r() * 25},0,${0.25 + r() * 0.3})` : `rgba(230,190,140,${0.1 + r() * 0.2})`; g.fillRect(0, y, w, 64); g.fillStyle = 'rgba(30,16,6,0.75)'; g.fillRect(0, y, w, 8);
    for (let x = r() * 300; x < w; x += 220 + r() * 300) { g.fillRect(x, y, 7, 64); g.fillStyle = 'rgba(40,24,10,0.6)'; } }
  fbm(g, w, h, seed + 1, ['rgba(90,60,30,0.4)', 'rgba(200,170,120,0.3)'], 9000, 1, 4);
  g.strokeStyle = 'rgba(60,36,16,0.25)'; g.lineWidth = 1.5; for (let i = 0; i < 260; i++) { const y = r() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x < w; x += 40) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 3); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * w, r() * h); g.rotate(r() * 3); g.fillRect(-14, -3, 28, 6); g.restore(); } /* white spike tape marks */ });
const floorM = texMat(tile(planks('#8a5e3a', 1602), 6, 6), { bumpScale: 1.4, rough: 0.55 });
const beamM = texMat(tile(woodTex('#4a3020', 1603), 1, 3), { bumpScale: 1.0, rough: 0.7 });
// the stage floor + the apron edge + the pit below
mesh(new THREE.PlaneGeometry(14, 6.4).rotateX(-Math.PI / 2), floorM, stage, V(0, 0, -0.6), { cast: false });
mesh(rbox(14, 0.9, 0.12, 0.02), beamM, stage, V(0, -0.45, 2.66));
mesh(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2), std(0x2a1a18, { roughness: 0.9 }), stage, V(0, -0.9, 10), { cast: false });
// velvet: vertical folds, a warm sheen
const velvet = (base, seed) => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
  for (let x = 0; x < w; x += 2) { const k = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 24 + Math.sin(x * 0.01) * 1.5); g.fillStyle = `rgba(${k > 0.6 ? 255 : 0},${k > 0.6 ? 120 : 0},${k > 0.6 ? 110 : 0},${Math.abs(k - 0.6) * 0.55})`; g.fillRect(x, 0, 2, h); }
  fbm(g, w, h, seed, ['rgba(0,0,0,0.3)', 'rgba(255,140,130,0.15)'], 3000, 1, 3); });
const velvetM = texMat(tile(velvet('#9a1a22', 1604), 3, 1), { bumpScale: 2.0, rough: 0.75 });
const curtain = mesh(new THREE.PlaneGeometry(14, 7, 160, 1), velvetM, stage, V(0, 3.4, -3.6), { cast: false });
{ const p = curtain.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.12 * Math.sin(p.getX(i) * 9)); curtain.geometry.computeVertexNormals(); }
for (const s of [-1, 1]) { const side = mesh(new THREE.PlaneGeometry(2.2, 7, 40, 1), velvetM, stage, V(s * 5.6, 3.4, 2.3), { cast: false });
  const p = side.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.15 * Math.sin(p.getX(i) * 8)); side.geometry.computeVertexNormals(); side.rotation.y = -s * 0.25; }
const valance = mesh(new THREE.PlaneGeometry(14, 1.1, 120, 1), velvetM, stage, V(0, 5.0, 2.4), { cast: false });
{ const p = valance.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.1 * Math.sin(p.getX(i) * 7)); valance.geometry.computeVertexNormals(); }
const goldM = std(0xd8a838, { metalness: 0.85, roughness: 0.25, envMapIntensity: 2.5 });
mesh(new THREE.BoxGeometry(14, 0.08, 0.08), goldM, stage, V(0, 4.45, 2.45)); /* the gold fringe line */
for (let x = -6.8; x <= 6.8; x += 0.12) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), goldM, stage, V(x, 4.34, 2.46), { cast: false });
// footlights along the apron edge: real highlights
const bulbM = glowM(8, 6.4, 3.8), hoodM = std(0x2a2420, { metalness: 0.6, roughness: 0.4 });
for (let x = -6.2; x <= 6.2; x += 0.8) { mesh(new THREE.SphereGeometry(0.05, 12, 8), bulbM, stage, V(x, 0.07, 2.45), { cast: false }); mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 14, 1, true), hoodM, stage, V(x, 0.05, 2.5), { cast: false }).material.side = THREE.DoubleSide; }
// the risers: three tiers (a class photo of the channel)
const RISE = [0, 0.42, 0.84], ROWZ = [0, -1.15, -2.3];
const riserM = texMat(tile(planks('#5a3a26', 1605), 2, 1), { bumpScale: 1.2, rough: 0.6 });
const rows = RISE.map((y, i) => { const g = new THREE.Group(); g.position.set(0, y, ROWZ[i]); stage.add(g); if (y > 0) { mesh(rbox(6.4, y, 1.15, 0.02), riserM, stage, V(0, y / 2, ROWZ[i])); mesh(new THREE.BoxGeometry(6.4, 0.03, 0.03), goldM, stage, V(0, y + 0.005, ROWZ[i] + 0.58)); } return g; });
// numbered spike plates on the floor in front of every place (overlay ≥ 6 cm? no — a real 2 cm plate, not a decal)
const plateTex = (k) => label(String(k), { w: 128, h: 96, bg: '#f2e6c8', fg: '#2a1d17', size: 0.6 });
function plate(k, parent, x, z) { mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), [std(0x8a7a5a), std(0x8a7a5a), new THREE.MeshStandardMaterial({ map: plateTex(k), roughness: 0.6 }), std(0x8a7a5a), std(0x8a7a5a), std(0x8a7a5a)], parent, V(x, 0.01, z + 0.42), { cast: false }); }
// the marquee «ІДЕЇ» above the risers: a lit sign with bulbs — highlights from real sources
const marq = new THREE.Group(); marq.position.set(0, 3.55, -3.1); stage.add(marq);
mesh(rbox(3.6, 1.0, 0.16, 0.05), std(0x7a1a22, { roughness: 0.5 }), marq, V(0, 0, 0));
mesh(new THREE.PlaneGeometry(3.3, 0.72), new THREE.MeshStandardMaterial({ map: canvasTex(1024, 224, (g, w, h) => { g.fillStyle = '#2a1416'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9b0'; SANS(g, 170); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ІДЕЇ', w / 2, h / 2 + 8); }), emissive: 0xffffff, emissiveMap: null, roughness: 0.4 }), marq, V(0, 0, 0.085), { cast: false });
const marqText = marq.children[1]; marqText.material.emissiveMap = marqText.material.map; marqText.material.emissiveIntensity = 2.2;
for (let i = 0; i < 30; i++) { const a = i / 30, x = a < 0.5 ? lerp(-1.75, 1.75, a * 2) : lerp(1.75, -1.75, (a - 0.5) * 2), y = a < 0.5 ? 0.45 : -0.45; mesh(new THREE.SphereGeometry(0.035, 10, 8), bulbM, marq, V(x, y, 0.1), { cast: false }); }
for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.0, 5), std(0x2a2a2a, { metalness: 0.7 }), marq, V(s * 1.5, 1.5, 0));
// a lighting truss with stage cans (metal glints)
mesh(new THREE.BoxGeometry(12, 0.12, 0.12), std(0x3a3a3e, { metalness: 0.8, roughness: 0.35 }), stage, V(0, 5.3, 1.2));
for (let x = -5; x <= 5; x += 1.25) { const can = mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.36, 16), std(0x1e1e22, { metalness: 0.7, roughness: 0.35 }), stage, V(x, 5.05, 1.2)); can.rotation.x = 0.7; mesh(new THREE.CircleGeometry(0.1, 16), glowM(5, 4.4, 3.2), can, V(0, -0.181, 0), { cast: false }).rotation.x = Math.PI / 2; }
// the 16th place: a round pedestal downstage right, a spotlight cone, the «?» sign
const ped = new THREE.Group(); ped.position.set(3.1, 0, 1.35); stage.add(ped);
mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.16, 40), std(0xe8e0d0, { roughness: 0.35 }), ped, V(0, 0.08, 0));
mesh(new THREE.TorusGeometry(0.575, 0.02, 6, 48).rotateX(Math.PI / 2), goldM, ped, V(0, 0.16, 0), { cast: false });
const pedTop = new THREE.Group(); pedTop.position.set(0, 0.16, 0); ped.add(pedTop); /* cards stand ON the pedestal top: a raised parent, feet at local y 0 */
const spotCone = mesh(new THREE.CylinderGeometry(0.12, 0.75, 5.0, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), ped, V(0, 2.6, 0), { cast: false, receive: false }); spotCone.userData.card = true;
const pool = mesh(new THREE.CircleGeometry(0.8, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), color: new THREE.Color(1.2, 1.1, 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), ped, V(0, 0.166, 0), { cast: false, receive: false }); pool.userData.card = true;
const qSign = new THREE.Group(); qSign.position.set(0, 0.16, 0); ped.add(qSign);
mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 8), std(0x2a2a2a, { metalness: 0.6 }), qSign, V(0, 0.55, 0));
const qBoard = mesh(new THREE.BoxGeometry(0.62, 0.62, 0.04), [std(0xe8e0d0), std(0xe8e0d0), std(0xe8e0d0), std(0xe8e0d0), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a1d17'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#2a1d17'; SANS(g, 150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w / 2, h / 2 - 18); SANS(g, 34); g.fillText('№ 16', w / 2, h - 44); }), roughness: 0.5 }), std(0xe8e0d0)], qSign, V(0, 1.3, 0));
const pedLight = new THREE.SpotLight(0xfff0d8, 0, 8, 0.32, 0.5, 1.2); pedLight.position.set(3.1, 6.2, 1.6); pedLight.target.position.set(3.1, 0, 1.35); scene.add(pedLight, pedLight.target);
// the comment board on an easel, downstage left: a big «comments» card (the call to action is shown, not only said)
const cBoardG = new THREE.Group(); cBoardG.position.set(-3.1, 0, 1.25); cBoardG.rotation.y = 0.35; stage.add(cBoardG);
for (const s of [-1, 1]) { const leg = mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 8), beamM, cBoardG, V(s * 0.5, 0.92, -0.05)); leg.rotation.z = s * 0.08; }
const back = mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 8), beamM, cBoardG, V(0, 0.9, -0.45)); back.rotation.x = -0.22;
mesh(new THREE.BoxGeometry(1.2, 0.05, 0.1), beamM, cBoardG, V(0, 0.66, 0.0));
const cb = dyn(768, 1024);
const cBoard = mesh(new THREE.BoxGeometry(1.12, 1.48, 0.04), [std(0x2a1d17), std(0x2a1d17), std(0x2a1d17), std(0x2a1d17), new THREE.MeshStandardMaterial({ map: cb.t, roughness: 0.5 }), std(0x2a1d17)], cBoardG, V(0, 1.42, 0.03));
const IDEA = 'Зніміть, як бабуся вчить робота варити борщ';
function drawComments(typed, likes, heart) { const g = cb.g, w = 768, h = 1024; g.fillStyle = '#f6f4f0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8443a'; g.fillRect(0, 0, w, 120); g.fillStyle = '#fff'; SANS(g, 62); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Коментарі', 40, 62);
  /* three faded older comments (texture, not text to read) */
  for (let k = 0; k < 3; k++) { const y = 170 + k * 120; g.fillStyle = ['#8a7aa8', '#3a8ad0', '#c8803a'][k]; g.beginPath(); g.arc(80, y + 30, 34, 0, 7); g.fill(); g.fillStyle = '#c8c2ba'; g.fillRect(140, y + 6, 360 - k * 50, 20); g.fillRect(140, y + 40, 480 - k * 70, 16); }
  /* the input field: the typed idea */
  rr(g, 30, 560, w - 60, 280, 28); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#2a1d17'; g.stroke();
  g.fillStyle = '#2a8a4a'; g.beginPath(); g.arc(90, 620, 36, 0, 7); g.fill(); g.fillStyle = '#fff'; SANS(g, 34); g.textAlign = 'center'; g.fillText('ТИ', 90, 622);
  g.textAlign = 'left'; g.fillStyle = typed ? '#2a1d17' : '#9a948c'; SANS(g, 44, 800);
  const txt = typed ? IDEA.slice(0, typed) : 'Напиши свою ідею…', words = txt.split(' '); let line = '', y = 700;
  for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w - 120 && line) { g.fillText(line, 60, y); line = wd; y += 54; } else line = t; } g.fillText(line, 60, y);
  if (typed && typed < IDEA.length) { const lw = g.measureText(line).width; g.fillRect(64 + lw, y - 24, 5, 46); }
  /* the like counter */
  const s = 1 + 0.25 * heart; g.save(); g.translate(150, 920); g.scale(s, s); g.fillStyle = '#e8443a'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-60, -10, -30, -60, 0, -28); g.bezierCurveTo(30, -60, 60, -10, 0, 30); g.fill(); g.restore();
  g.fillStyle = '#2a1d17'; SANS(g, 76); g.textAlign = 'left'; g.fillText(likes.toLocaleString('uk-UA'), 230, 930);
  cb.t.needsUpdate = true; }
drawComments(0, 0, 0);
// Mykola's box «ПОТІМ» (a callback to film 15): he holds it; at the end the word is struck out
const cardboard = (label, strike) => canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); fbm(g, w, h, 205, ['rgba(120,80,40,0.35)', 'rgba(230,200,150,0.35)'], 5000, 1, 4); g.fillStyle = 'rgba(120,80,40,0.18)'; for (let x = 0; x < w; x += 7) g.fillRect(x, 0, 2, h);
  g.fillStyle = 'rgba(200,180,140,0.8)'; g.fillRect(0, h / 2 - 22, w, 44); g.fillStyle = '#1a1414'; SANS(g, 110); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h / 2 + 6);
  if (strike) { g.strokeStyle = '#c8282e'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, h / 2 + 4); g.lineTo(w - 60, h / 2 - 4); g.stroke(); } });
const boxTexLater = cardboard('ПОТІМ', false), boxTexStruck = cardboard('ПОТІМ', true), boxSide = std(0xb88a5a, { roughness: 0.9 });
const boxFront = new THREE.MeshStandardMaterial({ map: boxTexLater, roughness: 0.9 });
const box = mesh(rbox(0.46, 0.3, 0.3, 0.02), [boxSide, boxSide, boxSide, boxSide, boxFront, boxSide], stage, V(0, 0, 0));
// a small round table for the snooze button (it has no legs of its own)
const btnTable = new THREE.Group(); btnTable.position.set(-1.0, 0, 0); rows[0].add(btnTable);
mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 28), beamM, btnTable, V(0, 0.82, 0)); mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 10), beamM, btnTable, V(0, 0.41, 0)); mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.03, 20), beamM, btnTable, V(0, 0.015, 0));
// dust motes in the spotlight (they really are lit)
const dustTex = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const dustGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 160; i++) { const r = Math.sqrt(HR()) * 0.6, t = HR() * 7, y = HR() * 4.5; a.push(3.1 + Math.cos(t) * r * (0.3 + y / 6), y + 0.2, 1.35 + Math.sin(t) * r * (0.3 + y / 6)); } dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dustTex, size: 0.03, transparent: true, depthWrite: false, color: new THREE.Color(3, 2.8, 2.4) })); stage.add(dust);

// ======================= «ПОРОЖНЯ КОРОБКА»: extra props on the same stage =======================
ped.visible = false; spotCone.visible = false; cBoardG.position.set(3.1, 0, 1.3); cBoardG.rotation.y = -0.35; /* the comment board moves to stage right */
// the council table downstage centre: a war-room map on it
const table = new THREE.Group(); table.position.set(0, 0, 1.75); stage.add(table);
mesh(rbox(1.7, 0.06, 0.8, 0.02), beamM, table, V(0, 0.76, 0));
for (const [x, z] of [[-0.75, -0.32], [0.75, -0.32], [-0.75, 0.32], [0.75, 0.32]]) mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.74, 10), beamM, table, V(x, 0.37, z));
const mapC = dyn(768, 384);
let _dry = -1;
function drawMap(dry) { dry = Math.round(dry * 40) / 40; if (dry === _dry) return; _dry = dry; const g = mapC.g, w = 768, h = 384; g.fillStyle = '#e8d8a8'; g.fillRect(0, 0, w, h); fbm(g, w, h, 1701, ['rgba(160,120,60,0.3)', 'rgba(255,240,200,0.3)'], 2500, 1, 4);
  g.strokeStyle = 'rgba(120,90,50,0.35)'; g.lineWidth = 2; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const sea = (a) => { g.beginPath(); g.ellipse(430, 190, 210 * a + 40, 120 * a + 25, 0.2, 0, 7); };
  g.fillStyle = `rgb(${lerp(70, 220, dry)},${lerp(140, 196, dry)},${lerp(210, 140, dry)})`; sea(1); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a1d17'; g.stroke();
  if (dry > 0.3) { g.fillStyle = `rgba(190,150,90,${dry})`; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(300 + (i * 53) % 260, 110 + (i * 37) % 170, 18, 6, 0.3, 0, 7); g.fill(); } }
  g.fillStyle = '#2a1d17'; SANS(g, 44); g.textAlign = 'center'; g.fillText(dry > 0.5 ? 'ПІСОК' : 'МОРЕ', 430, 205);
  g.strokeStyle = '#c8282e'; g.lineWidth = 7; for (const [x, y] of [[140, 110], [180, 280], [650, 90]]) { g.beginPath(); g.moveTo(x - 14, y - 14); g.lineTo(x + 14, y + 14); g.moveTo(x + 14, y - 14); g.lineTo(x - 14, y + 14); g.stroke(); }
  mapC.t.needsUpdate = true; }
drawMap(0);
mesh(new THREE.BoxGeometry(1.3, 0.004, 0.65), [std(0xe8d8a8), std(0xe8d8a8), new THREE.MeshStandardMaterial({ map: mapC.t, roughness: 0.8 }), std(0xe8d8a8), std(0xe8d8a8), std(0xe8d8a8)], table, V(0, 0.792, 0), { cast: false });
// the idea box on the table: open, empty, a «0» on its bottom
const ideaBox = new THREE.Group(); ideaBox.position.set(0.45, 0.79, 0.05); table.add(ideaBox);
const ideaFront = new THREE.MeshStandardMaterial({ map: cardboard('ІДЕЇ', false), roughness: 0.9 });
{ const wM = new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.9, side: THREE.DoubleSide }); const W2 = 0.4, D2 = 0.3, H2 = 0.26;
  mesh(new THREE.PlaneGeometry(W2, H2), ideaFront, ideaBox, V(0, H2 / 2, D2 / 2)); const bk = mesh(new THREE.PlaneGeometry(W2, H2), wM, ideaBox, V(0, H2 / 2, -D2 / 2));
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(D2, H2), wM, ideaBox, V(s * W2 / 2, H2 / 2, 0)).rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(W2, D2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#a8804e'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1d17'; SANS(g, 150); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', w / 2, h / 2 + 8); }), roughness: 0.9 }), ideaBox, V(0, 0.01, 0));
  for (const [s, rx] of [[-1, 0], [1, 0]]) { const fl = mesh(new THREE.PlaneGeometry(W2, D2 / 2), wM, ideaBox, V(0, H2 + 0.07, s * (D2 / 2 + 0.06))); fl.rotation.x = -s * 0.6 - Math.PI / 2 * 0; } }
// the giant eraser: pink rubber with a blue sleeve
const eraser = new THREE.Group(); stage.add(eraser);
mesh(rbox(0.9, 0.42, 0.42, 0.06), std(0xf08a9a, { roughness: 0.75 }), eraser, V(0, -0.11, 0));
mesh(rbox(0.92, 0.22, 0.44, 0.03), new THREE.MeshStandardMaterial({ map: canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#2a5ab0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; SANS(g, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ГУМКА', w / 2, h / 2 + 4); }), roughness: 0.5 }), eraser, V(0, 0.2, 0));
const crumbM = std(0xe87a8a, { roughness: 0.9 }); const crumbs = new THREE.Group(); stage.add(crumbs);
for (let i = 0; i < 40; i++) { const c = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05 + HR() * 0.04, 6), crumbM, crumbs, V(0, 0, 0)); c.rotation.set(HR() * 3, HR() * 3, HR() * 3); c.userData.v = V((HR() - 0.5) * 1.2, HR() * 1.5, (HR() - 0.5) * 0.6); }
const eraserShadow = mesh(new THREE.PlaneGeometry(1.4, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.8 }), stage, V(0, 0.012, 0), { cast: false, receive: false }); eraserShadow.userData.card = true;
// the flat-pack wardrobe downstage left: a flat box first, then panels that assemble (Совість builds herself a wardrobe)
const ward = new THREE.Group(); ward.position.set(-3.0, 0, 1.2); ward.rotation.y = 0.4; stage.add(ward);
const wardM = texMat(tile(woodTex('#d8b888', 1702), 1, 1), { bumpScale: 0.4, rough: 0.6 });
const flat = mesh(rbox(1.0, 0.12, 0.6, 0.02), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1414'; SANS(g, 54); g.textAlign = 'center'; g.fillText('ШАФА', w / 2, 100); SANS(g, 34, 800); g.fillText('ЗБЕРИ САМ', w / 2, 160); g.strokeStyle = '#1a1414'; g.lineWidth = 6; g.strokeRect(30, 190, 60, 40); }), roughness: 0.9 }), ward, V(0, 0.06, 0.35));
const panels = [];
const PN = (w, h, d, x, y, z, dx, dy, dz) => { const m = mesh(rbox(w, h, d, 0.01), wardM, ward, V(x, y, z)); m.userData.home = V(x, y, z); m.userData.from = V(x + dx, y + dy, z + dz); panels.push(m); return m; };
PN(0.04, 1.5, 0.5, -0.45, 0.8, -0.2, -0.6, -0.6, 0.6); PN(0.04, 1.5, 0.5, 0.45, 0.8, -0.2, 0.6, -0.6, 0.6); PN(0.94, 0.04, 0.5, 0, 1.57, -0.2, 0, 0.6, 0.6); PN(0.94, 0.04, 0.5, 0, 0.07, -0.2, 0, 0, 0.8);
PN(0.94, 1.5, 0.02, 0, 0.8, -0.44, 0, -0.5, 0.9); const doorL = PN(0.45, 1.44, 0.03, -0.225, 0.8, 0.06, -0.8, -0.6, 0.6), doorR = PN(0.45, 1.44, 0.03, 0.225, 0.8, 0.06, 0.8, -0.6, 0.6);
for (const d of [doorL, doorR]) mesh(new THREE.SphereGeometry(0.025, 10, 8), goldM, d, V(d === doorL ? 0.18 : -0.18, 0, 0.03));
const allenKey = mesh(new THREE.TorusGeometry(0.06, 0.008, 6, 12, Math.PI / 2), std(0x9aa0a8, { metalness: 0.9, roughness: 0.2 }), ward, V(0.5, 0.02, 0.55)); allenKey.rotation.x = Math.PI / 2;
const priceC = dyn(256, 160); function drawPrice(k) { const g = priceC.g; g.fillStyle = '#f2c230'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#2a1d17'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 152); g.fillStyle = '#c8282e'; SANS(g, 84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+' + Math.round(63 * k) + ' %', 128, 84); priceC.t.needsUpdate = true; }
drawPrice(0);
const tag = new THREE.Group(); tag.position.set(0.3, 1.25, 0.12); ward.add(tag);
mesh(new THREE.BoxGeometry(0.36, 0.22, 0.01), [std(0xf2c230), std(0xf2c230), std(0xf2c230), std(0xf2c230), new THREE.MeshStandardMaterial({ map: priceC.t, roughness: 0.6 }), std(0xf2c230)], tag, V(0, 0, 0));
const festR = new THREE.Group(); stage.add(festR); /* the stage-right string: it crosses the comment board → hidden in the board shots */
// [highlights] real practical sources: festoon strings of bare bulbs across the back curtain and down the wings, a lamp on the council table
{ const bulbM = glowM(14, 11, 7), cordM = std(0x1a1414, { roughness: 0.6 }), bulbG = new THREE.SphereGeometry(0.058, 12, 8);
  const festoon = (pts, par = stage) => { const curve = new THREE.CatmullRomCurve3(pts); mesh(new THREE.TubeGeometry(curve, 80, 0.006, 4), cordM, par, V(0, 0, 0), { cast: false });
    const L = curve.getLength(), k = Math.floor(L / 0.32); for (let i = 1; i < k; i++) { const p = curve.getPointAt(i / k); mesh(bulbG, bulbM, par, p.clone().add(V(0, -0.05, 0)), { cast: false }); } };
  for (const [y, s, z] of [[2.65, 0.4, -3.25], [3.5, 0.35, -3.2]]) for (let x0 = -3.2; x0 < 3.2; x0 += 1.6) festoon([V(x0, y, z), V(x0 + 0.8, y - s, z + 0.05), V(x0 + 1.6, y, z)]);
  for (const sx of [-1, 1]) festoon([V(sx * 3.25, 4.2, -1.2), V(sx * 3.3, 2.6, 0.2), V(sx * 3.25, 0.9, 1.6)], sx > 0 ? festR : stage);
  const lamp = new THREE.Group(); lamp.position.set(-0.55, 0.79, -0.15); table.add(lamp);
  mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 16), goldM, lamp, V(0, 0.01, 0)); mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), goldM, lamp, V(0, 0.16, 0));
  mesh(new THREE.CylinderGeometry(0.05, 0.13, 0.11, 20, 1, true), std(0x2a6a3a, { side: THREE.DoubleSide, roughness: 0.4 }), lamp, V(0, 0.33, 0), { cast: false });
  mesh(new THREE.SphereGeometry(0.035, 12, 8), bulbM, lamp, V(0, 0.29, 0), { cast: false });
  const lampL = new THREE.PointLight(0xffc880, 2.5, 2.2, 2); lampL.position.set(0, 0.25, 0); lamp.add(lampL); }
// [highlights] step lights: a row of small bare bulbs along the lip of each riser (seen between the heads in close shots)
{ const stepM = glowM(13, 10, 6.5), g = new THREE.SphereGeometry(0.04, 10, 6);
  for (let i = 1; i < RISE.length; i++) for (let x = -3.05; x <= 3.05; x += 0.26) mesh(g, stepM, stage, V(x, RISE[i] + 0.035, ROWZ[i] + 0.56), { cast: false }); }
// ======================= CAST: the channel's heroes on the risers + the council table =======================
const SC = 0.75;
const MID = [MYRO, GEN_G, DENYS, PETRO, GALYA], BACK = [OREST, VITALIK, TARAS, LYUSYA, CANDIDATE];
const sov = new Card({ ...SOVIST, arms: 'hips' }, rows[0]), bor = new Card({ ...BORODA, arms: 'down' }, rows[0]), myk = new Card({ ...MYK_O, arms: 'hold' }, rows[0]), vika = new Card(VIKA, rows[0]);
const mids = MID.map(o => new Card(o, rows[1])), backs = BACK.map(o => new Card(o, rows[2])), orest = backs[0];
const genT = new Card({ ...GEN_G, arms: 'hips' }, rows[0]), genO = new Card({ ...GEN_O, arms: 'hips' }, rows[0]); /* the two generals at the council table */
cards.forEach(c => { c.scale0 = SC; c.home = c.group.parent; });
const button = new Item(drawButton, 0.42, 0.35, btnTable, V(0, 0.84, 0), { expr: 'worried' });
const parrotFn = o => drawParrot(o.pose || 0, o.beak || 0);
const parrot = new Item(parrotFn, 0.34, 0.34, stage, V(0, 0, 0), { pose: 0, beak: 0 });
const NAMES = new Map([[sov, 'Совість'], [bor, 'Капітан Борода'], [myk, 'Микола']]);
const HEROES = new Set([sov, bor, myk]);
const headOf = (c) => () => { c.mesh.updateWorldMatrix(true, false); return c.mesh.localToWorld(px2local(256, 296).clone()); };
const H_ = (c) => ({ name: NAMES.get(c), pos: headOf(c), r: 0.16 * (c.scale0 || 1) / 0.7, card: c });
let CUR_N = 0;
const HERO = id => ({ A_erase: sov, C_parrot: bor, E_council: CUR_N > 610 && CUR_N < 700 ? bor : null, F_myk: CUR_N < 826 ? myk : null, G_threat: myk, I_mech: sov, K_final: myk })[id] || null;
// [р10] acting tracks: every hero has one for the whole film; changes ≥ 30 frames apart, under a blink
sov.track = [[0, 'smug'], [62, 'angry'], [CUE.RULE + 10, 'worried'], [CUE.PEOPLE + 8, 'determined'], [CUE.PCT + 6, 'happy'], [CUE.WRITE, 'hope']];
bor.track = [[0, 'smile'], [CUE.PARROT - 12, 'worried'], [CUE.CAPTAIN - 4, 'determined'], [CUE.NOSEA + 2, 'shock'], [CUE.REJECT - 4, 'smug'], [CUE.WHERE + 6, 'worried'], [CUE.WRITE + 20, 'hope']];
myk.track = [[0, 'neutral'], [CUE.MYKOLA - 2, 'hope'], [CUE.REJECT + 4, 'worried'], [CUE.EYES, 'strain'], [CUE.WHERE + 30, 'worried'], [CUE.WRITE + 20, 'hope'], [CUE.LATER + 30, 'relief']];
vika.track = [[0, 'smile'], [CUE.RULE + 14, 'worried'], [CUE.WRITE + 10, 'hope']];
genT.track = [[0, 'determined'], [CUE.REJECT, 'smug'], [CUE.WHERE + 16, 'worried'], [CUE.WRITE + 14, 'hope']];
genO.track = [[0, 'determined'], [CUE.REJECT + 2, 'smug'], [CUE.WHERE + 20, 'worried'], [CUE.WRITE + 16, 'hope']];
mids.forEach((c, i) => (c.track = [[0, ['smile', 'determined', 'smile', 'smile', 'happy'][i]], [CUE.RULE + 6 + i * 3, 'worried'], [CUE.WRITE + 6 + i * 4, 'hope']]));
backs.forEach((c, i) => (c.track = i === 0 ? [[0, 'smile'], [CUE.RULE + 14, 'shock']] : [[0, ['happy', 'smile', 'smile', 'shy', 'neutral'][i]], [CUE.RULE + 30 + i * 3, 'worried'], [CUE.WRITE + 8 + i * 4, 'hope']]));
const DOT_EYES = new Set(['neutral', 'smile', 'worried', 'determined', 'smug', 'listen', 'hope']);
const catchM = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 7, 7) });
function addCatch(card) { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(6 / 512 * CARD_W, 12), catchM); m.position.copy(px2local(256 + s * 42 + 3, 292 - 3)); m.position.z = 0.003; m.userData.card = true; g.add(m); } card.mesh.add(g); card.catchG = g; }
cards.forEach(addCatch);
const syncCatch = () => { for (const c of cards) c.catchG.visible = c.group.visible && !c.opts.blink && DOT_EYES.has(c.opts.expr || 'neutral') && !c.opts.glasses && !c.erasedFace; };

// ======================= THE ERASER: rubbing a card's texture out (destination-out on a copy of its canvas) =======================
const eraseCv = new Map();
function erased(obj, kind, k, seed = 1) {
  if (k <= 0.001) return;
  let e = eraseCv.get(obj); const cur = obj.mat.map;
  if (!e) { const src = cur.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; e = { c, g: c.getContext('2d'), t, key: '' }; eraseCv.set(obj, e); }
  const src = cur === e.t ? e.src : cur; e.src = src; const key = src.uuid + '|' + kind + '|' + k.toFixed(3);
  if (e.key !== key) { e.key = key; const { c, g } = e, W2 = c.width, H2 = c.height; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W2, H2); g.drawImage(src.image, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.beginPath();
    if (kind === 'half') { /* the right half of the head, a ragged rubbed edge */ const yb = H2 * 0.47; g.moveTo(W2, 0); for (let y = 0; y <= yb; y += 8) g.lineTo(W2 * (0.5 + 0.44 * (1 - k)) + 10 * Math.sin(y * 0.06 + seed) + 6 * Math.sin(y * 0.17), y); g.lineTo(W2, yb); }
    else { /* from the top down */ const yb = k * H2; g.moveTo(0, 0); g.lineTo(W2, 0); for (let x = W2; x >= 0; x -= 8) g.lineTo(x, yb + 9 * Math.sin(x * 0.07 + seed) + 5 * Math.sin(x * 0.19)); }
    g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; e.t.needsUpdate = true; }
  if (obj.mat.map !== e.t) { obj.mat.map = e.t; obj.mesh.customDepthMaterial.map = e.t; obj.mat.needsUpdate = true; obj.mesh.customDepthMaterial.needsUpdate = true; }
}
// Mykola's box: «ПОТІМ» rubbed off left to right at the very end
const boxBlank = cardboard('', false), bxC = dyn(512, 320);
function drawBoxErase(k) { const g = bxC.g; g.drawImage(boxTexLater.image, 0, 0); g.save(); g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= 320; y += 10) g.lineTo(20 + k * 480 + 14 * Math.sin(y * 0.09), y); g.lineTo(0, 320); g.closePath(); g.clip(); g.drawImage(boxBlank.image, 0, 0);
  g.fillStyle = 'rgba(240,138,154,0.35)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(20 + k * 470 - 20 - i * 9, 120 + (i * 37) % 90, 26, 9, 0.4, 0, 7); g.fill(); } g.restore(); bxC.t.needsUpdate = true; }
let rubbing = false, rubAt = V(0, 0, 0);
function placeEraser(p, rot = 0, tilt = 0) { eraser.position.copy(p); eraser.rotation.set(tilt, 0, rot); eraserShadow.position.set(p.x, 0.012, p.z); eraserShadow.material.opacity = 0.75 * clamp01(1 - (p.y - 0.4) / 3.5); eraserShadow.scale.setScalar(0.8 + 0.25 * p.y); }
const lerpV = (a, b, k) => V(0, 0, 0).lerpVectors(a, b, k);
function eraserAt(n) { // the eraser's whole path through the film (state from n, never from the previous frame)
  const sv = V(-2, 1.18, 0), rub = (c, amp, f) => c.clone().add(V(amp * Math.sin(n * f), 0.02 * Math.sin(n * f * 2), 0));
  rubbing = false;
  if (n < 18) return [lerpV(V(-1.7, 3.6, 0.3), V(-1.8, 1.56, 0.06), smooth(n / 18)), 0.3 * (1 - n / 18)];
  if (n < 92) { rubbing = true; rubAt = V(-1.8, 1.22, 0.1); return [rub(V(-1.8, 1.56, 0.06), 0.1, 0.9), 0.14 * Math.sin(n * 0.9)]; }
  const hoverA = V(-1.55, 2.45, 0.4), hoverB = V(0, 3.0, -0.4), hoverC = V(-1.85, 2.9, -1.8), hoverD = V(0.35, 2.55, 0.5), btn = V(-1, 1.58, 0.12);
  if (n < 120) return [lerpV(V(-1.8, 1.56, 0.06), hoverA, smooth((n - 92) / 28)), 0];
  if (n < 330) return [lerpV(hoverA, hoverB, smooth((n - 150) / 50)).add(V(0, 0.05 * Math.sin(n * 0.08), 0)), 0.05 * Math.sin(n * 0.05)];
  if (n < 340) return [lerpV(hoverB, hoverC, smooth((n - 330) / 10)), 0];
  if (n < 378) { rubbing = true; const y = lerp(2.62, 1.2, smooth((n - 340) / 38)); rubAt = V(-2, y - 0.3, -2.1); return [rub(V(-2, y, -2.05), 0.13, 1.0), 0.12 * Math.sin(n * 1.0)]; }
  if (n < 470) return [lerpV(V(-2, 1.2, -2.05), hoverD, smooth((n - 378) / 30)).add(V(0, 0.04 * Math.sin(n * 0.08), 0)), 0];
  if (n < 598) { const k = smooth((n - 470) / 30), tr = n >= CUE.BEG ? 0.012 * Math.sin(n * 2.1) : 0; return [lerpV(hoverD, btn, k).add(V(tr, -0.08 * smooth((n - 520) / 70), 0)), 0.04 * Math.sin(n * 0.07)]; }
  const overT = V(0.2, 2.45, 1.45), overM = V(1.25, 1.66, 2.15);
  if (n < 876) return [overT.clone().add(V(0.1 * Math.sin(n * 0.03), 0.05 * Math.sin(n * 0.08), 0)), 0.04 * Math.sin(n * 0.05)];
  if (n < 1350) { const k = smooth((n - CUE.ERASER) / 55); return [lerpV(overT, overM, k).add(V(0, 0.015 * Math.sin(n * 0.11), 0)), 0.03 * Math.sin(n * 0.09)]; }
  const overB = V(2.75, 2.75, 1.0);
  if (n < CUE.FILM) return [lerpV(overM, overB, smooth((n - 1350) / 40)).add(V(0, 0.04 * Math.sin(n * 0.08), 0)), 0];
  if (n < 1545) { const k = smooth((n - CUE.FILM) / 24); return [lerpV(overB, V(3.6, 6.5, 0.2), k), k * 2.5]; }
  // it is back: rubs «ПОТІМ» off the box Mykola holds up
  const bp = box.position.clone().add(V(0, 0.47, -0.04));
  if (n < 1568) return [lerpV(V(1.9, 4.2, 2.6), bp.clone().add(V(-0.2, 0.15, 0)), smooth((n - 1545) / 23)), 0.3 * (1 - smooth((n - 1545) / 23))];
  if (n < 1612) { rubbing = true; rubAt = box.position.clone(); const k = (n - 1568) / 44; return [bp.clone().add(V(-0.2 + 0.4 * k + 0.05 * Math.sin(n * 1.1), 0.02 * Math.sin(n * 2.2), 0)), 0.1 * Math.sin(n * 1.1)]; }
  return [lerpV(bp.clone().add(V(0.2, 0, 0)), V(2.4, 4.4, 1.2), smooth((n - 1612) / 40)), 0.6 * smooth((n - 1612) / 40)];
}
function placeCrumbs(n) { crumbs.visible = rubbing; if (!rubbing) return; crumbs.position.copy(rubAt);
  crumbs.children.forEach((c, i) => { const t = ((n + i * 7) % 24) / 24, v = c.userData.v; c.position.set(v.x * 0.3 * t, 0.1 - 1.4 * t * t, v.z * 0.3 * t + 0.08); c.rotation.x += 0; c.visible = t < 0.95; }); }

// ======================= LIGHTS: one warm stage mood =======================
const hemi = new THREE.HemisphereLight(0xffe8d0, 0x4a2a24, 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe2b8, 2.8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); scene.add(key, key.target);
key.position.set(1.8, 6.5, 6.5); key.target.position.set(0, 0.8, -0.8); key.target.updateMatrixWorld();
const fill = new THREE.PointLight(0xff9a60, 4, 9, 1.6); fill.position.set(-3.5, 2.6, 3.0); scene.add(fill); /* warm side wash from the wings */
const fillR = new THREE.PointLight(0xffb070, 3, 8, 1.6); fillR.position.set(3.6, 2.6, 3.0); scene.add(fillR); /* the comment board moved to stage right */
const faceL = new THREE.PointLight(0xff8438, 0, 1.4, 2); scene.add(faceL); const faceL2 = new THREE.PointLight(0xff8438, 0, 1.4, 2); scene.add(faceL2);
scene.background = new THREE.Color(0x120c0c); renderer.toneMappingExposure = 0.82; /* proxy 2: mean L* 53.8 > 52 (the festoon bulbs) */

// ======================= CAMERA (eye level or above) =======================
let rollAmp = 0.016;
function setFocus(dist, ap = 1) { bokeh.uniforms.focus.value = dist; bokeh.uniforms.aperture.value = 0.0003 * ap * Math.min(1.25, 2.0 / Math.max(0.6, dist)); }
function look(p, q, fov, n, ap = 1) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.rotateZ(rollAmp * Math.sin(n * 0.057 + 0.4)); setFocus(p.distanceTo(q), ap); }
function keyed(n, keys, ap = 1) { let i = 0; while (i < keys.length - 2 && n > keys[i + 1][0]) i++;
  const [f0, p0, q0, v0] = keys[i], [f1, p1, q1, v1] = keys[i + 1], u = clamp01((n - f0) / (f1 - f0)), k = 0.7 * u + 0.3 * smooth(u);
  look(V(0, 0, 0).lerpVectors(p0, p1, k), V(0, 0, 0).lerpVectors(q0, q1, k), lerp(v0, v1, k), n, ap); }
const talk = (n, on = true) => on ? 0.35 + 0.65 * Math.abs(Math.sin(n * 0.85)) * (Math.sin(n * 0.23) > -0.6 ? 1 : 0.2) : 0;
const W_ = (g, v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); };
const BOARD = () => W_(cBoard, V(0, -0.3, 0));
const toBoard = (d, dx = 0, dy = 0.1) => { const c = BOARD().add(V(0, -0.3, 0)), nrm = V(Math.sin(cBoardG.rotation.y), 0, Math.cos(cBoardG.rotation.y)); return c.clone().add(nrm.multiplyScalar(d)).add(V(dx, dy, 0)); };
const hd = (c, x = 0, y = 0, z = 0) => headOf(c)().add(V(x, y, z));
const BTN = () => W_(button.group, V(0, 0.12, 0)), IBOX = () => W_(ideaBox, V(0, 0.08, 0)), FLAT = () => W_(flat, V(0, 0, 0)), TAG = () => W_(tag, V(0, 0, 0)), WARD = () => W_(ward, V(0, 0.85, 0));

// ======================= SHOTS =======================
let focusBoards = [], named = [], stamp = null;
const boardFocus = () => [{ name: 'коментарі', corners: () => [V(-0.56, -0.74, 0.025), V(0.56, -0.74, 0.025), V(0.56, 0.74, 0.025), V(-0.56, 0.74, 0.025)].map(v => W_(cBoard, v)) }];
const STAMPS = [[CUE.FIFTEEN, 262, '15 ГЕРОЇВ'], [CUE.REJECT + 2, 870, 'ВІДХИЛЕНО'], [CUE.IKEA, 1136, 'ЕФЕКТ ІКЕА']];
function setupShot(id, n, t) { CUR_N = n;
  cards.forEach(c => { c.reset(); c.erasedFace = false; if (c.group.parent !== c.home) { c.group.removeFromParent(); c.home.add(c.group); } }); items.forEach(i => i.reset());
  rollAmp = 0.016; focusBoards = []; named = []; stamp = null; bloom.strength = 0.35; bloom.radius = 0.45; bloom.threshold = 5.0; faceL.intensity = 0;
  festR.visible = !(id === 'J_cta' && n >= CUE.WRITE - 12); /* the cord crossed the typed idea (final render, 47–51 s) */
  spotCone.visible = pool.visible = false; pedLight.intensity = 0; ped.visible = false;
  // everyone in their place, from n (the class photo; after the council starts the generals and Mykola are at the table)
  const council = n >= CUE.GENERALS;
  sov.at(...(n >= CUE.PEOPLE ? [-2.25, 0, 1.75] : [-2, 0, 0])); vika.at(2, 0, 0);
  bor.at(...(council ? [0, 0, 1.02] : [0, 0, 0])); myk.at(...(council ? [1.28, 0, 2.15] : [1, 0, 0]));
  mids.forEach((c, i) => c.at(-1.5 + i * 1.0, 0, 0)); mids[1].group.visible = !council; backs.forEach((c, i) => c.at(-2 + i * 1.0, 0, 0));
  if (council) { genT.at(-0.68, 0, 1.0); genO.at(0.68, 0, 1.0); }
  // arms
  sov.set({ arms: n >= CUE.HEY - 4 && n < CUE.RULE ? 'fists' : n >= CUE.PEOPLE + 10 && n < CUE.PCT ? 'reach' : n >= CUE.PCT && n < CUE.SO ? 'up' : 'hips', talk: n >= CUE.HEY - 1 && n < CUE.HEY + 46 ? Math.round(talk(n) * 10) / 10 : 0 });
  bor.set({ arms: n >= CUE.CAPTAIN - 2 && n < CUE.NOSEA + 6 ? 'point' : n >= CUE.REJECT - 2 && n < CUE.ERASER ? 'crossed' : 'down' });
  for (const g of [genT, genO]) g.set({ arms: n >= CUE.REJECT - 2 && n < CUE.ERASER ? 'crossed' : n < CUE.CAPTAIN ? 'hips' : 'hips' });
  vika.set({ arms: n >= CUE.REJECT && n < CUE.ERASER ? 'crossed' : 'down' });
  const boxUp = (n >= CUE.POTIM - 6 && n < CUE.REJECT + 6) || n >= CUE.ONLY + 10; myk.set({ arms: boxUp ? 'up' : 'hold' });
  button.set({ expr: n >= CUE.BEG - 2 ? 'terror' : 'worried', talk: n >= CUE.BEG - 2 && n < CUE.BEG + 46 ? Math.round(talk(n) * 10) / 10 : 0 });
  const st = STAMPS.find(([f0, f1]) => n >= f0 && n <= f1); stamp = st ? { text: st[2], x: 0.5, y: 0.16, k: smooth((n - st[0]) / 6) * (1 - smooth((n - st[1] + 8) / 8)) } : null;
  // the props
  drawMap(smooth((n - CUE.NOSEA) / 24));
  flat.visible = n < CUE.PEOPLE + 10; panels.forEach((p, i) => { const k = smooth((n - (CUE.PEOPLE + 14 + i * 22)) / 18); p.visible = k > 0; p.position.lerpVectors(p.userData.from, p.userData.home, k); p.rotation.set((1 - k) * 0.6, (1 - k) * 0.4 * (i % 2 ? 1 : -1), 0); });
  allenKey.visible = n >= CUE.PEOPLE; { const k = smooth((n - CUE.PCT + 4) / 30); tag.visible = n >= CUE.PCT - 4; tag.scale.setScalar(Math.max(0.001, k * (1 + 0.15 * Math.sin(Math.min(1, k) * Math.PI)))); if (tag.visible) drawPrice(k); }
  if (n >= CUE.LATER) { drawBoxErase(smooth((n - CUE.LATER) / 44)); boxFront.map = bxC.t; } else boxFront.map = boxTexLater; box.visible = true;
  const typed = Math.max(0, Math.min(IDEA.length, Math.floor((n - CUE.WRITE - 4) * 0.75))), likes = Math.round(1284 * smooth((n - CUE.LIKES) / 40)), heart = n >= CUE.LIKES ? Math.abs(Math.sin((n - CUE.LIKES) * 0.3)) * (1 - smooth((n - CUE.LIKES - 40) / 10)) : 0;
  if (n >= CUE.SO - 20) drawComments(typed, likes, heart);
  switch (id) {
    case 'A_erase': { named = [{ c: sov, f0: CUE.HALF - 4, f1: CUE.HALF + 14 }];
      keyed(n, [[0, V(-1.5, 1.6, 2.4), hd(sov, 0.08, 0.02), 44], [60, V(-1.6, 1.62, 2.35), hd(sov, 0.06, 0.06), 42], [100, V(-2.25, 1.5, 1.9), hd(sov, -0.02, -0.1), 40], [167, V(-2.55, 1.62, 2.5), hd(sov, 0.3, 0.12), 46]]); break; }
    case 'B_see': keyed(n, [[168, V(0, 2.15, 6.2), V(0, 1.45, -1.0), 50], [250, V(0.3, 2.05, 5.4), V(0.2, 1.35, -0.8), 48], [282, V(0.58, 2.4, 2.55), IBOX().add(V(0, -0.14, 0)), 40], [320, V(0.52, 2.35, 2.4), IBOX().add(V(0, -0.14, 0)), 38]]); break;
    case 'C_rule': { named = [{ c: bor, f0: CUE.PARROT + 2, f1: CUE.PARROT + 24 }];
      keyed(n, [[321, V(-1.3, 2.8, 1.9), V(-2.0, 1.75, -2.3), 42], [379, V(-1.55, 2.7, 1.5), V(-2.0, 1.5, -2.3), 40]]); break; }
    case 'C_parrot': { named = [{ c: bor, f0: CUE.PARROT + 2, f1: CUE.PARROT + 24 }];
      keyed(n, [[380, V(0.42, 1.5, 1.6), hd(bor, 0.14, -0.1), 41], [476, V(0.16, 1.44, 1.28), hd(bor, 0.16, -0.12), 36]]); break; }
    case 'D_button': keyed(n, [[477, V(-0.7, 1.45, 1.5), BTN().add(V(0, 0.12, 0)), 44], [CUE.BEG, V(-1.05, 1.4, 1.2), BTN().add(V(0, 0.14, 0)), 40], [597, V(-1.35, 1.5, 1.35), BTN().add(V(0, 0.2, 0)), 42]]); break;
    case 'E_council': { named = [{ c: bor, f0: CUE.CAPTAIN - 2, f1: CUE.CAPTAIN + 20 }];
      keyed(n, [[598, V(0.2, 2.35, 4.6), V(0, 1.0, 1.3), 46], [640, V(-0.25, 2.1, 3.8), hd(bor, 0, -0.28), 42], [CUE.SEA, V(-0.15, 2.0, 3.4), hd(bor, 0.05, -0.32), 40], [708, V(0.25, 1.95, 2.95), V(0.05, 0.82, 1.75), 40], [746, V(0.3, 1.85, 2.8), V(0.05, 0.8, 1.75), 38]]); break; }
    case 'F_myk': { named = [{ c: myk, f0: CUE.MYKOLA + 6, f1: CUE.MYKOLA + 26 }];
      keyed(n, [[747, V(1.75, 1.6, 4.0), hd(myk, -0.08, -0.12), 42], [CUE.POTIM, V(1.6, 1.6, 4.0), hd(myk, 0, 0.02), 40], [CUE.REJECT + 8, V(0.8, 2.0, 4.7), V(0.35, 1.05, 1.4), 46], [875, V(0.65, 2.05, 4.9), V(0.3, 1.05, 1.4), 48]]); break; }
    case 'G_threat': { named = [{ c: myk, f0: CUE.OVERMYK, f1: CUE.OVERMYK + 20 }];
      keyed(n, [[876, V(1.65, 1.62, 3.95), hd(myk, 0, -0.08), 44], [CUE.EYES, V(1.5, 1.56, 3.75), hd(myk, 0, -0.12), 40], [969, V(1.45, 1.55, 3.62), hd(myk, 0, -0.12), 39]]); break; }
    case 'H_hinge': keyed(n, [[970, V(0.7, 2.1, 5.6), V(0, 1.0, 0.2), 50], [CUE.NU, V(-0.4, 2.05, 5.1), V(-0.4, 0.98, 0.2), 48], [1086, V(-2.15, 1.55, 3.05), FLAT().add(V(0, 0.1, 0)), 40], [1109, V(-2.25, 1.5, 2.85), FLAT().add(V(0, 0.08, 0)), 38]]); break;
    case 'I_mech': keyed(n, [[1110, V(-1.45, 1.75, 4.1), V(-2.85, 0.95, 1.35), 44], [1200, V(-1.75, 1.65, 3.6), V(-2.85, 1.0, 1.35), 42], [CUE.PCT, V(-1.9, 1.6, 3.35), TAG().add(V(0, -0.22, 0)), 40], [1349, V(-1.55, 1.75, 3.7), V(-2.5, 1.1, 1.4), 44]]); break;
    case 'J_cta': { if (n >= CUE.WRITE - 10) focusBoards = boardFocus();
      keyed(n, [[1350, V(0.25, 1.95, 5.1), V(0, 1.0, 0.3), 48], [CUE.WRITE - 12, V(1.4, 1.95, 4.6), BOARD(), 50], [CUE.WRITE + 8, toBoard(3.0, 0.25), BOARD(), 50], [1490, toBoard(2.75, -0.1), BOARD(), 50], [1538, toBoard(2.9, -0.3, 0.25), BOARD().add(V(0, 0.15, 0)), 50]]); break; }
    case 'K_final': keyed(n, [[1539, V(1.75, 1.62, 4.15), hd(myk, -0.05, 0.02), 42], [1600, V(1.6, 1.6, 3.98), hd(myk, 0, 0.03), 40], [1679, V(1.55, 1.58, 3.88), hd(myk, 0, 0.03), 39]]); break;
  }
  cards.forEach((c, i) => { actOn(c, n, i); placeLegs(c); });
  // erasures (state from n): half of Совість's face, Orest from the top, the parrot all but the tail
  erased(sov, 'half', smooth((n - 22) / 68), 1.3); sov.erasedFace = n > 40;
  erased(orest, 'top', 0.93 * smooth((n - 342) / 36), 2.1);
  syncCatch();
  cards.forEach(c => { if (c.group.visible) billboard(c, camera.position); });
  { const p = W_(bor.mesh, px2local(256 + 120, 400)); parrot.group.position.copy(p); parrot.group.scale.setScalar(SC / 0.74); erased(parrot, 'top', 380 / 512, 0.7); }
  items.forEach(i => { if (i.group.visible) i.face(camera.position); });
  { const up = myk.opts.arms === 'up', ch = W_(myk.mesh, px2local(256, up ? 90 : 610)); box.position.copy(ch.add(camera.position.clone().sub(ch).setY(0).normalize().multiplyScalar(up ? 0.05 : 0.16))); box.position.y = Math.max(box.position.y, 0.35); box.lookAt(camera.position.x, box.position.y, camera.position.z); }
  { const [p, r] = eraserAt(n); placeEraser(p, r, n >= 1560 && n < 1620 ? -0.35 : 0); placeCrumbs(n); }
}

// ---------- 2D overlays: the stamps ----------
function overlays(ctx, id, n) {
  if (stamp && stamp.k > 0) { ctx.save(); const s = 0.8 + 0.2 * stamp.k; ctx.translate(W * stamp.x, H * stamp.y); ctx.rotate(-0.08); ctx.scale(s, s); ctx.globalAlpha = stamp.k; ctx.font = `900 ${H * 0.06}px Inter`; ctx.textAlign = 'center';
    const w = ctx.measureText(stamp.text).width + H * 0.05; ctx.fillStyle = '#c8282e'; ctx.beginPath(); ctx.roundRect(-w / 2, -H * 0.055, w, H * 0.08, H * 0.012); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(stamp.text, 0, 0); ctx.restore(); }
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
function guardCamClear(n) { const p = camera.position; if (p.y < 0.3 || p.y > 4.1) console.warn(`GUARD cam-inside f=${n} y=${p.y.toFixed(2)} (floor / under the valance)`); }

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
