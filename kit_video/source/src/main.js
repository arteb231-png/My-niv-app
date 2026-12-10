// «Кіт-продавець» — нічний магазин «24». ≈59 с, 30 fps. 8 дублів, 7 переходів (§14). Рушій — із «Миколая».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, catSpec, suitSpec, pajamaSpec, teenSpec, momSpec, sellerSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 59.3, NF = Math.round(END * FPS);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(WID, HEI);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, WID / HEI, 0.05, 4500);
const S = buildSets(scene);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ss = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

// ---------- світло (§5): головне — лампи денного світла; практичні — неон «24», ліхтар, лампочка ----------
const hemi = new THREE.HemisphereLight('#8a9ab8', '#3a3a40', 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight('#e8f2ff', 1.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9aaee6', 0.3); scene.add(fill, fill.target);
const pt = (c, x, y, z) => { const l = new THREE.PointLight(c, 0, 0, 2); l.position.set(x, y, z); scene.add(l); return l; };
const pTube = [pt('#eef6ff', 1.4, 2.7, -0.9), pt('#eef6ff', -1.2, 2.7, 0.2), pt('#eef6ff', 1.2, 2.7, 1.3)];
const pNeon = pt('#ff5aa8', 0.6, 3.3, 3.4), pWin = pt('#e8f0ff', -1.4, 1.9, 1.8), pLamp = pt('#ffcf8a', S.lampPos.x, S.lampPos.y, S.lampPos.z);
const pBulb = pt('#ffc880', -1.4, 2.4, -3.9), pScreen = pt('#8ad0ff', 2.0, 1.35, -0.6), pCandle = pt('#ffb45a', 0, 0, 0);
const C = (h) => new THREE.Color(h);
const P = {
  store: { hs: C('#8a9ab8'), hg: C('#3a3a40'), hi: 1.2, kc: C('#e8f2ff'), ki: 1.2, kd: V(0.25, 1, 0.35), fc: C('#9aaee6'), fi: 0.25, tube: 4.5, neon: 3, win: 0, lamp: 10, bulb: 0, exp: 1.1, day: 0 },
  ext: { hs: C('#7a8cc4'), hg: C('#1a2140'), hi: 2.2, kc: C('#a9bcff'), ki: 1.1, kd: V(-0.4, 0.8, 0.5), fc: C('#9aaee6'), fi: 0.9, tube: 7, neon: 14, win: 9, lamp: 18, bulb: 0, exp: 1.2, day: 0 },
  morning: { hs: C('#ffe8cc'), hg: C('#6a5a4c'), hi: 1.6, kc: C('#ffd8a8'), ki: 3.4, kd: V(-0.35, 0.42, 1.0), fc: C('#ffd0a0'), fi: 0.3, tube: 3, neon: 0, win: 0, lamp: 0, bulb: 0, exp: 1.05, day: 0.85 },
  back: { hs: C('#6a6070'), hg: C('#2a2420'), hi: 0.9, kc: C('#e8f2ff'), ki: 0.6, kd: V(0.25, 1, 0.35), fc: C('#9aaee6'), fi: 0.2, tube: 6, neon: 2, win: 0, lamp: 6, bulb: 5, exp: 1.25, day: 0 },
};
function applyLight(a, b = a, m = 0) {
  const L = {}; for (const k in a) L[k] = a[k].isColor ? a[k].clone().lerp(b[k], m) : a[k].isVector3 ? a[k].clone().lerp(b[k], m).normalize() : lerp(a[k], b[k], m);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
  key.color.copy(L.kc); key.intensity = L.ki; fill.color.copy(L.fc); fill.intensity = L.fi;
  pTube.forEach((p) => (p.intensity = L.tube)); S.tubes.forEach((m) => (m.emissiveIntensity = 1 + L.tube * 0.45));
  pNeon.intensity = L.neon; S.neonMat.emissiveIntensity = L.neon > 0 ? 5 : 0.3; pWin.intensity = L.win; pLamp.intensity = L.lamp; pBulb.intensity = L.bulb;
  renderer.toneMappingExposure = L.exp; S.sky.mat.uniforms.day.value = L.day;
  S.sky.stars.material.opacity = 1 - L.day; S.moon.forEach((m) => (m.visible = L.day < 0.5));
  return L;
}
function aimKey(L, tgt) { key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(L.kd, 20); fill.target.position.copy(tgt); }

// ---------- персонажі (§8–§10) ----------
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 8); segGeo.translate(0, 0.5, 0);
const skinMat = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.8 });
const outlineMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
function makeArm(col) {
  const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
  const a = new THREE.Mesh(segGeo, mat), b = new THREE.Mesh(segGeo, mat), ao = new THREE.Mesh(segGeo, outlineMat), bo = new THREE.Mesh(segGeo, outlineMat);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), skinMat); hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), outlineMat));
  const parts = [a, b, ao, bo, hand]; for (const m of parts) { m.castShadow = true; scene.add(m); }
  const seg = (m, p, q, r) => { const d = q.clone().sub(p); m.position.copy(p); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
  const f = (sh, hd, out, k = 1) => {
    const mid = sh.clone().lerp(hd, 0.5).add(out.clone().multiplyScalar(0.07 * k));
    seg(a, sh, mid, 0.028 * k); seg(b, mid, hd, 0.026 * k); seg(ao, sh, mid, 0.036 * k); seg(bo, mid, hd, 0.034 * k); hand.position.copy(hd); hand.scale.setScalar(k);
  };
  f.show = (v) => parts.forEach((m) => (m.visible = v)); f.hand = hand; return f;
}
const actors = {};
function actor(name, spec, scale, armCol) {
  const c = makeCard(spec); c.group.scale.setScalar(scale); scene.add(c.group); c.scale = scale;
  if (armCol) { c.armR = makeArm(armCol); c.armL = makeArm(armCol); }
  actors[name] = c; return c;
}
actor('cat', catSpec, 0.62, '#e89a4a');
actor('man', suitSpec, 1.0, '#26324a');
actor('woman', pajamaSpec, 0.94, '#e88aa8');
actor('teen', teenSpec, 0.9, '#e0a33a');
actor('mom', momSpec, 0.95, '#5a7a4a');
actor('seller', sellerSpec, 1.0);
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4): [час, вираз, сила]; погляд [час, [x,y]]; кліпання
const TR = {
  cat: { expr: [[0, 'focus', 0], [3.6, 'smug', 0.6], [4.4, 'squint', 0.7], [9.7, 'smile', 0.5], [12.0, 'focus', 0.4], [13.9, 'squint', 0.5], [16.4, 'smug', 0.6], [17.4, 'smile', 0.8],
    [20.1, 'focus', 0.4], [22.7, 'squint', 0.6], [24.3, 'smile', 0.6], [26.7, 'focus', 0.4], [28.1, 'squint', 0.5], [30.3, 'smug', 0.5], [32.1, 'yawn', 0.9], [33.0, 'smug', 0.6], [35.0, 'focus', 0.3],
    [40.6, 'smug', 0.5], [42.0, 'smile', 0.6], [46.0, 'focus', 0.4], [48.4, 'squint', 0.6], [50.0, 'focus', 0.5], [51.3, 'squint', 0.5], [53.5, 'smile', 0.6], [54.35, 'shush', 0.9], [56.5, 'wink', 0.8]],
    look: [[0, [0, 0]], [1.0, [0.3, 0.5]], [3.4, [0, 0]], [21.4, [-0.3, 0.6]], [22.6, [0, 0]], [24.3, [-0.9, 0]], [26.0, [0, 0]], [33.0, [-0.4, 0.5]], [34.4, [0, 0]], [42.0, [-0.3, 0.5]], [43.0, [0, 0]]],
    blinks: [2.0, 6.4, 11.2, 15.2, 19.6, 25.3, 29.0, 36.2, 39.7, 44.6, 47.2, 52.6, 57.8] },
  man: { expr: [[0, 'worried', 0], [13.0, 'worried', 0.5], [15.8, 'focus', 0.5], [17.4, 'smile', 0.7], [18.6, 'happy', 0.6]], look: [[0, [-0.2, 0]], [15.8, [0.3, 0.6]], [17.4, [-0.3, 0]]], blinks: [12.1, 14.2, 18.0] },
  woman: { expr: [[0, 'smile', 0], [21.3, 'proud', 0.5], [22.7, 'focus', 0.5], [23.6, 'smug', 0.6], [24.3, 'smile', 0.6]], look: [[0, [-0.3, 0]], [21.3, [0.2, 0.5]], [22.7, [-0.3, 0]]], blinks: [20.4, 22.2, 25.0] },
  teen: { expr: [[0, 'focus', 0], [26.7, 'smug', 0.5], [29.7, 'smug', 0.8], [30.8, 'squint', 0.6], [33.4, 'shock', 0.5], [34.7, 'smug', 0.5],
    [38.9, 'worried', 0.7], [40.8, 'sad', 0.6], [42.3, 'shock', 0.8], [43.9, 'happy', 0.9], [52.0, 'happy', 0.6], [53.3, 'proud', 0.7]],
    look: [[0, [-0.3, 0]], [27.4, [0.2, 0.6]], [29.6, [-0.4, 0]], [33.4, [0.2, 0.7]], [34.6, [0, 0]], [42.3, [0.2, 0.6]], [43.9, [-0.3, 0]]], blinks: [28.4, 31.3, 36.0, 41.5, 45.0, 52.8] },
  mom: { expr: [[0, 'smile', 0], [47.3, 'happy', 0.6], [48.4, 'proud', 0.8]], look: [[0, [-0.3, 0]]], blinks: [46.3, 49.2] },
  seller: { expr: [[0, 'sleep', 0]], look: [[0, [0, 0]]], blinks: [] },
};
function acting(tr, t) {
  const f = Math.round(t * FPS);
  let cur = tr.expr[0]; for (const e of tr.expr) if (t >= e[0] - 1e-6) cur = e;
  let look = tr.look[0][1]; for (const l of tr.look) if (t >= l[0] - 1e-6) look = l[1];
  let lid = 0, sy = 1;
  for (const [tc, , s] of tr.expr.slice(1)) {
    const d = f - Math.round(tc * FPS);
    if (d === -2) lid = 0.5; if (d === -1 || d === 0) lid = 1; if (d === 1) lid = 0.5;            // заміна під кліпанням
    if (d >= -6 && d < 0) sy -= 0.03 * s * Math.sin(Math.PI * (d + 6) / 12);                     // підготовка
    if (d >= 0 && d < 30) sy += 0.05 * s * Math.sin(Math.PI * d / 10) * Math.exp(-d / 9);        // відскок
  }
  for (const tb of tr.blinks) { const d = f - Math.round(tb * FPS); if (d === 0) lid = 1; if (Math.abs(d) === 1) lid = Math.max(lid, 0.5); }
  if (cur[1] === 'sleep' || cur[1] === 'wink') lid = cur[1] === 'sleep' ? 0 : lid;
  sy *= 1 + 0.007 * Math.sin(2 * Math.PI * t / 3.2);
  return { expr: cur[1], lid, look, sy, sx: 1 / Math.sqrt(sy) };
}
// поставити персонажа: pos, трек, opts, нахил, кисті (у локальних координатах картки), розворот
function place(a, o, t) {
  const g = a.group; g.visible = true; g.position.copy(o.pos);
  const ac = o.tr ? acting(o.tr, t) : { expr: o.expr || 'focus', lid: 0, look: [0, 0], sy: 1, sx: 1 };
  if (o.expr) ac.expr = o.expr; if (o.look) ac.look = o.look;
  const opts = Object.assign({}, o.opts || {}); if (o.flip !== undefined && o.flip < 0) opts.back = true;
  a.draw(ac.expr, ac.lid, ac.look, opts);
  g.rotation.y = Math.atan2(camera.position.x - o.pos.x, camera.position.z - o.pos.z);
  const fl = o.flip === undefined ? 1 : o.flip;
  a.pivot.scale.set(ac.sx * (o.sx || 1) * Math.max(0.04, Math.abs(fl)), ac.sy * (o.sy || 1), 1);
  a.pivot.rotation.set(o.tiltX || 0, 0, o.lean || 0);
  g.position.y += o.bob || 0; a.sit = !!o.sit;
  g.updateMatrixWorld(true);
  if (a.armR) {
    const vis = o.arms === true || (o.arms !== false && Math.abs(fl) > 0.3 && !opts.back); a.armR.show(vis); a.armL.show(vis);
    if (vis) {
      const right = V(1, 0, 0).applyQuaternion(g.quaternion);
      const hr = o.handRW ? o.handRW.clone() : a.pivot.localToWorld((o.handR || RHAND).clone()), hl = o.handLW ? o.handLW.clone() : a.pivot.localToWorld((o.handL || LHAND).clone());
      a.armR(a.pivot.localToWorld(SHOULDER_R.clone()), hr, right.clone().add(V(0, -0.4, 0)), a.scale);
      a.armL(a.pivot.localToWorld(SHOULDER_L.clone()), hl, right.clone().negate().add(V(0, -0.4, 0)), a.scale);
    }
  }
}
const headW = (a) => a.pivot.localToWorld(V(0, HEAD_Y, 0));
function hideAll() { for (const k in actors) { const a = actors[k]; a.group.visible = false; a.armR && (a.armR.show(false), a.armL.show(false)); } }
const walkBob = (t, on) => (on ? 0.035 * Math.abs(Math.sin(Math.PI * t * 3.2)) : 0);
// шлях по точках [t, x, z] з плавністю
function path(K, t) {
  if (t <= K[0][0]) return [K[0][1], K[0][2], 0];
  for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const u = (t - K[i][0]) / (K[i + 1][0] - K[i][0]), e = u * u * (3 - 2 * u); return [lerp(K[i][1], K[i + 1][1], e), lerp(K[i][2], K[i + 1][2], e), 1]; }
  const l = K[K.length - 1]; return [l[1], l[2], 0];
}

// ---------- реквізит і дрібниці ----------
const PR = S.props;
const sparkle = new THREE.Group(); scene.add(sparkle); { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#f0a0ff', emissiveIntensity: 6, metalness: 0.8, roughness: 0.2 });
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 16; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.006 + r() * 0.005), m); s.position.set((r() - 0.5) * 0.09, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06); sparkle.add(s); } }
// сніг надворі (грудень)
const snowN = 1600, snowPos = new Float32Array(snowN * 3), snowSeed = []; for (let i = 0; i < snowN; i++) snowSeed.push([Math.random(), Math.random(), Math.random(), Math.random()]);
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.035, map: S.glow, color: '#e8eeff', transparent: true, depthWrite: false, opacity: 0.9 })); snow.frustumCulled = false; scene.add(snow);
function updSnow(t, c, on) {
  snow.visible = on; if (!on) return;
  for (let i = 0; i < snowN; i++) {
    const [a, b, d, e] = snowSeed[i], B = 9;
    let y = (b * 7 - t * (0.45 + 0.3 * e)) % 7; if (y < 0) y += 7;
    snowPos[i * 3] = c.x + ((a * B + 0.15 * Math.sin(t * 0.8 + e * 9)) % B) - B / 2;
    snowPos[i * 3 + 1] = c.y - 3 + y;
    snowPos[i * 3 + 2] = c.z + ((d * B + 0.1 * Math.cos(t * 0.7 + a * 9)) % B) - B / 2;
  }
  snowGeo.attributes.position.needsUpdate = true;
}
const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, color: new THREE.Color(6, 4.6, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); flare.visible = false; scene.add(flare);
// екран каси: перемальовуємо лише при зміні тексту
let scrKey = '';
function screen(txt) {
  if (txt === scrKey) return; scrKey = txt; const c = S.screenCanvas, x = c.getContext('2d');
  x.fillStyle = '#0a1a2a'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#7ae0ff'; x.font = '900 34px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ls = txt.split('\n'); ls.forEach((l, i) => x.fillText(l, c.width / 2, c.height / 2 + (i - (ls.length - 1) / 2) * 40)); S.screenTex.needsUpdate = true;
}
function setClock(h, m) { S.clockM.rotation.z = -m / 60 * Math.PI * 2; S.clockH.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; S.clockS.rotation.z = -((m * 60) % 60) / 60 * Math.PI * 2; }

// ---------- дублі й камера (§13, §14) ----------
const CT = 1.025;                                   // верх прилавка
const CAT = V(1.3, 0.58, -1.4), CATH = V(1.3, 1.45, -1.4), CUST = V(0.85, 0, -0.2);
const TAKES = {
  T1: { t0: 0, t1: 5.45, light: 'store', keys: [
    [0.0, V(1.58, 1.44, -0.02), V(1.53, 1.08, -0.76), 42, 0.5], [1.3, V(1.52, 1.44, -0.08), V(1.47, 1.1, -0.8), 42, 0.5],
    [2.4, V(1.48, 1.95, -0.1), V(1.4, 2.5, -2.4), 40, 0.3], [3.7, V(1.36, 1.52, -0.25), V(1.3, 1.45, -1.4), 38, 0.4], [5.6, V(1.32, 1.49, -0.5), V(1.3, 1.45, -1.4), 36, 0.5]] },
  T2: { t0: 5.45, t1: 10.45, light: 'ext', ext: true, keys: [
    [5.3, V(-1.6, 1.7, 11.8), V(0.3, 2.7, 2.6), 50, 0.1], [7.4, V(0.1, 1.9, 8.2), V(0.6, 3.25, 2.8), 46, 0.1],
    [8.7, V(1.1, 1.55, 4.7), V(1.1, 1.5, 2.0), 46, 0.2], [9.5, V(1.1, 1.5, 2.15), V(1.3, 1.45, -1.4), 44, 0.3], [10.6, V(1.3, 1.5, 0.05), V(1.3, 1.45, -1.4), 38, 0.4]] },
  T3: { t0: 10.45, t1: 19.25, light: 'store', keys: [
    [10.3, V(1.15, 1.6, 1.9), V(1.12, 1.25, -0.8), 46, 0.3], [12.6, V(0.98, 1.55, 1.45), V(1.12, 1.27, -0.8), 44, 0.3],
    [13.4, V(1.1, 1.32, 0.95), V(0.8, 1.12, -0.1), 40, 0.4], [14.3, V(1.68, 1.38, 0.12), V(1.2, 1.1, -0.66), 38, 0.5],
    [15.2, V(1.22, 1.18, 0.62), V(0.88, 1.0, -0.1), 36, 0.5], [16.0, V(1.16, 1.0, 0.36), V(0.96, 0.93, -0.15), 30, 0.7], [16.9, V(1.14, 0.99, 0.3), V(0.96, 0.93, -0.15), 28, 0.7],
    [17.8, V(1.38, 1.5, -0.35), V(1.3, 1.45, -1.4), 38, 0.4], [19.4, V(1.6, 1.55, 1.6), V(1.0, 1.3, 0.0), 44, 0.3]] },
  T4: { t0: 19.25, t1: 26.05, light: 'store', keys: [
    [19.1, V(1.15, 1.6, 1.9), V(1.12, 1.25, -0.8), 46, 0.3], [20.6, V(0.98, 1.5, 1.45), V(1.12, 1.22, -0.8), 44, 0.3],
    [21.5, V(1.66, 1.4, 0.05), V(1.2, 1.1, -0.66), 36, 0.6], [22.8, V(1.35, 1.5, 0.75), V(0.86, 1.33, -0.2), 38, 0.4], [23.6, V(1.3, 1.5, 0.78), V(0.84, 1.33, -0.2), 38, 0.4],
    [24.4, V(1.0, 1.55, 0.7), V(-0.6, 1.3, 2.0), 44, 0.3], [25.3, V(-1.0, 1.45, 1.9), V(-3.8, 0.6, 4.4), 40, 0.2], [26.2, V(-1.15, 1.42, 2.05), V(-3.9, 0.55, 4.45), 36, 0.2]] },
  T5: { t0: 26.05, t1: 36.9, light: 'store', keys: [
    [25.9, V(1.15, 1.55, 1.9), V(1.12, 1.25, -0.8), 44, 0.3], [26.9, V(1.35, 1.45, 0.8), V(0.85, 1.2, -0.2), 40, 0.4],
    [27.7, V(1.76, 1.36, 0.0), V(1.25, 1.07, -0.62), 36, 0.6], [29.0, V(1.7, 1.36, 0.0), V(1.25, 1.07, -0.62), 36, 0.6],
    [30.1, V(0.98, 1.5, 1.35), V(1.12, 1.28, -0.8), 40, 0.4], [32.0, V(1.35, 1.5, -0.4), V(1.3, 1.45, -1.4), 36, 0.5],
    [33.2, V(1.62, 1.36, 0.1), V(1.02, 1.06, -0.5), 36, 0.5], [34.1, V(1.55, 0.95, 0.45), V(1.05, 0.1, -0.32), 40, 0.4],
    [35.0, V(1.45, 1.6, -0.85), V(0.95, 1.25, 0.3), 42, 0.3], [37.0, V(1.4, 1.6, -0.95), V(1.1, 1.3, 2.0), 44, 0.2]] },
  T6: { t0: 36.9, t1: 45.4, light: 'store', keys: [
    [36.8, V(1.42, 2.28, -1.25), V(1.4, 2.43, -2.4), 34, 0.3], [38.2, V(1.55, 2.0, -0.95), V(1.3, 1.9, -2.4), 38, 0.3],
    [39.0, V(2.0, 1.6, -1.2), V(1.1, 1.4, 1.8), 42, 0.2], [40.6, V(1.35, 1.55, 0.8), V(0.85, 1.3, -0.2), 40, 0.4], [41.5, V(1.3, 1.55, 0.76), V(0.85, 1.3, -0.2), 40, 0.4],
    [42.0, V(1.72, 1.42, 0.15), V(1.3, 1.12, -0.85), 38, 0.5], [43.9, V(1.52, 1.3, -0.12), V(1.28, 1.12, -0.66), 32, 0.7], [45.6, V(1.54, 1.32, -0.1), V(1.28, 1.13, -0.66), 32, 0.7]] },
  T7: { t0: 45.4, t1: 49.8, light: 'morning', keys: [
    [45.2, V(1.6, 1.55, 1.8), V(1.0, 1.3, -0.5), 44, 0.3], [47.0, V(1.35, 1.5, 0.9), V(0.86, 1.33, -0.2), 40, 0.3],
    [48.3, V(1.18, 1.45, 1.25), V(0.95, 1.4, -0.2), 40, 0.3], [50.0, V(1.16, 1.46, 1.18), V(0.95, 1.42, -0.2), 40, 0.3]] },
  T8: { t0: 49.8, t1: 56.05, light: 'store', keys: [
    [49.6, V(1.34, 1.5, -0.72), V(1.28, 1.43, -1.4), 28, 0.6], [51.8, V(1.33, 1.49, -0.78), V(1.28, 1.43, -1.4), 26, 0.6],
    [52.5, V(1.1, 1.05, 0.55), V(0.86, 0.88, 0.0), 32, 0.6], [53.4, V(0.98, 1.4, 1.35), V(1.12, 1.3, -0.8), 40, 0.4],
    [54.6, V(1.36, 1.5, -0.45), V(1.3, 1.46, -1.4), 36, 0.5], [56.2, V(1.34, 1.5, -0.62), V(1.3, 1.46, -1.4), 32, 0.5]] },
  T9: { t0: 56.05, t1: END, light: 'back', keys: [
    [55.9, V(-1.05, 1.62, -1.95), V(-1.55, 0.85, -4.4), 46, 0.3], [56.9, V(-1.3, 1.56, -2.5), V(-1.65, 0.75, -4.4), 48, 0.3], [57.7, V(-1.25, 1.56, -2.7), V(-1.55, 0.8, -4.5), 48, 0.3],
    [58.3, V(-1.0, 1.6, -2.95), V(-0.6, 1.55, -5.12), 40, 0.4], [59.6, V(-0.98, 1.6, -3.1), V(-0.62, 1.55, -5.12), 36, 0.4]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'];
const DISS = [[10.45, 0.5, 'T2', 'T3'], [19.25, 0.5, 'T3', 'T4'], [26.05, 0.5, 'T4', 'T5'], [45.4, 0.5, 'T6', 'T7'], [49.8, 0.5, 'T7', 'T8']];
function pchip(ts, ys, startMode, endMode) {
  const n = ts.length, h = [], dl = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h.push(ts[i + 1] - ts[i]); dl.push((ys[i + 1] - ys[i]) / h[i]); }
  for (let i = 1; i < n - 1; i++) if (dl[i - 1] * dl[i] > 0) { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]); }
  const endS = (h0, h1, d0, d1) => { if (h1 === undefined) return d0; let d = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); if (d * d0 <= 0) d = 0; else if (d0 * d1 <= 0 && Math.abs(d) > Math.abs(3 * d0)) d = 3 * d0; return d; };
  m[0] = startMode === 'ease' ? 0 : endS(h[0], h[1], dl[0], dl[1]);
  m[n - 1] = endMode === 'ease' ? 0 : endS(h[n - 2], h[n - 3], dl[n - 2], dl[n - 3]);
  return (t) => {
    let i = 0; while (i < n - 2 && t > ts[i + 1]) i++;
    const u = clamp((t - ts[i]) / h[i], 0, 1), u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h[i] * m[i + 1];
  };
}
for (const id of ORDER) {
  const T = TAKES[id], K = T.keys, ts = K.map((k) => k[0]), ch = (f) => pchip(ts, K.map(f), T.start || 'ease', T.end || 'ease');
  const f = [ch((k) => k[1].x), ch((k) => k[1].y), ch((k) => k[1].z), ch((k) => k[2].x), ch((k) => k[2].y), ch((k) => k[2].z), ch((k) => k[3]), ch((k) => k[4])];
  T.lo = ts[0]; T.hi = ts[ts.length - 1];
  T.raw = (t) => { t = clamp(t, T.lo, T.hi); const v = f.map((g) => g(t)); return { pos: V(v[0], v[1], v[2]), tgt: V(v[3], v[4], v[5]), fov: v[6], ap: Math.max(0, v[7]) }; };
}
const SIG = 0.1, GK = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((k) => [k * 0.05, Math.exp(-0.5 * (k * 0.05 / SIG) ** 2)]), GW = GK.reduce((a, [, w]) => a + w, 0);
function camAt(T, t) {
  const o = { pos: V(0, 0, 0), tgt: V(0, 0, 0), fov: 0, ap: 0 };
  for (const [dt, w] of GK) { const c = T.raw(t + dt); o.pos.addScaledVector(c.pos, w / GW); o.tgt.addScaledVector(c.tgt, w / GW); o.fov += c.fov * w / GW; o.ap += c.ap * w / GW; }
  return o;
}
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T9';

// ---------- постобробка ----------
const rtScene = new THREE.WebGLRenderTarget(WID, HEI, { type: THREE.HalfFloatType }); rtScene.depthTexture = new THREE.DepthTexture(WID, HEI);
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(WID, HEI, { type: THREE.HalfFloatType }));
const dofMat = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: rtScene.texture }, tDepth: { value: rtScene.depthTexture }, focus: { value: 2 }, ap: { value: 0.5 }, near: { value: 0.05 }, far: { value: 4500 }, res: { value: new THREE.Vector2(WID, HEI) }, k: { value: WID / 720 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tDepth; uniform float focus, ap, near, far, k; uniform vec2 res; varying vec2 vUv;
    float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, near, far); }
    float coc(float z){ return ap * 7.0 * k * clamp(abs(z - focus) / max(z, 0.01) * 1.6, 0., 1.); }
    void main(){ float c0 = coc(dist(vUv)); vec4 acc = texture2D(tDiffuse, vUv); float wsum = 1.;
      if (c0 > 0.4) { for (int i = 0; i < 24; i++) { float fi = float(i) + 0.5; float r = sqrt(fi / 24.) * c0; float a = fi * 2.39996;
        vec2 o = vec2(cos(a), sin(a)) * r / res; float cs = coc(dist(vUv + o)); float w = smoothstep(r - 0.5, r + 0.5, max(cs, c0 * 0.5));
        acc += texture2D(tDiffuse, vUv + o) * w; wsum += w; } }
      gl_FragColor = acc / wsum; }`,
});
class SceneDOFPass extends Pass { constructor() { super(); this.quad = new FullScreenQuad(dofMat); }
  render(r, wb) { r.setRenderTarget(rtScene); r.clear(); r.render(scene, camera); r.setRenderTarget(wb); r.clear(); this.quad.render(r); } }
composer.addPass(new SceneDOFPass());
const bloom = new UnrealBloomPass(new THREE.Vector2(WID / 2, HEI / 2), 0.55, 0.45, 1.05); composer.addPass(bloom);
composer.addPass(new OutputPass());
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, warm: { value: 0 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float warm, flash; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 s = c*c*(3.-2.*c); c = mix(c, s, 0.3);
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, 1.14);
      c += (l - 0.45) * vec3(0.035, 0.005, -0.03) + warm * vec3(0.02, 0.008, -0.015);
      vec2 d = vUv - 0.5; d.x *= 0.62; float vg = mix(1.0, 0.85, smoothstep(0.12, 0.5, length(d)));
      float hk = smoothstep(0.96, 1.0, max(c.r, max(c.g, c.b))); c *= mix(vg, 1.0, hk);
      c = mix(c, vec3(1.0, 0.97, 0.9), flash);
      gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }` });
composer.addPass(grade);
const fxaa = new ShaderPass(FXAAShader); fxaa.material.uniforms.resolution.value.set(1 / WID, 1 / HEI); composer.addPass(fxaa);

// ---------- стан світу на час t у дублі id ----------
const FOG = new THREE.FogExp2('#1b2440', 0.006);
const hide = () => { for (const k in PR) if (PR[k].isObject3D) PR[k].visible = false; sparkle.visible = false; };
const onCounter = (x, z = -0.68) => V(x, CT, z);
const doorAngle = (t, a, b) => 1.35 * (ss(a, a + 0.35, t) - ss(b - 0.4, b, t));
const bellSwing = (t, t0) => { const d = t - t0; return d > 0 ? 0.5 * Math.exp(-d * 3) * Math.sin(d * 18) : 0; };
function catSit(t, o = {}) { place(actors.cat, Object.assign({ pos: CAT.clone(), tr: TR.cat, sit: true, handR: V(0.2, 0.75, 0.12), handL: V(-0.2, 0.75, 0.12) }, o), t); }
function cust(name, t, o = {}) { place(actors[name], Object.assign({ pos: CUST.clone(), tr: TR[name], handR: V(0.26, 0.98, 0.12), handL: V(-0.26, 0.98, 0.12) }, o), t); }
function handW(a, local) { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); }

function update(t, id) {
  const T = TAKES[id];
  hideAll(); hide(); flare.visible = false;
  S.door.rotation.y = 0; S.bell.rotation.z = 0; S.curtain.forEach((c) => { c.rotation.y = 0; c.scale.set(1, 1, 1); }); S.zz.forEach((z) => (z.visible = false));
  S.pen.position.copy(S.penHome); S.pen.rotation.set(0.25, 0, -0.15);
  S.scanLight.material.emissiveIntensity = 2;
  // камера
  const c = camAt(T, t);
  const hand = V(0.004 * Math.sin(2.1 * t) + 0.003 * Math.sin(3.7 * t + 1), 0.004 * Math.sin(1.7 * t + 2), 0.003 * Math.sin(2.9 * t));
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.rotateZ(THREE.MathUtils.degToRad(0.6 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = T.ext && camera.position.z > 2.6 ? FOG : null;
  updSnow(t, camera.position, !!T.ext && camera.position.z > 2.7);
  grade.uniforms.flash.value = 0; grade.uniforms.warm.value = id === 'T7' ? 1 : 0;
  const L = id === 'T2' ? applyLight(P.ext, P.store, 1 - ss(1.9, 3.3, camera.position.z)) : applyLight(P[T.light]); aimKey(L, V(0.8, 0.8, 0));
    key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  pScreen.intensity = 0.6; pCandle.intensity = 0;
  const neonFlick = t > 6.9 && t < 7.15 ? 0.25 : 1; pNeon.intensity *= neonFlick;
  // годинник: 3:00 → 3:33 → ранок 8:10 → 3:41
  const clk = { T1: [3, 0 + t / 60], T2: [3, 1], T3: [3, 7 + (t - 10.45) / 60], T4: [3, 15], T5: [3, 24], T6: [3, t < 37.75 ? 32 + 59 / 60 : 33], T7: [8, 10], T8: [3, 41], T9: [3, 42] }[id];
  setClock(clk[0], clk[1]);

  if (id === 'T1') {   // кіт пробиває молоко о третій ночі
    screen(t < 0.9 ? 'КАСА' : 'МОЛОКО ✓');
    const u = ss(0.2, 1.3, t), mp = V(lerp(1.72, 1.36, u), CT + 0.005 + 0.05 * Math.sin(Math.PI * u), -0.74);
    PR.milk.visible = true; PR.milk.position.copy(mp); PR.milk.rotation.y = 0.3;
    S.scanLight.material.emissiveIntensity = t > 0.85 && t < 1.0 ? 9 : 2;
    const back = ss(1.35, 1.7, t);
    catSit(t, { handRW: mp.clone().add(V(0.0, 0.12, 0.02)).lerp(handW(actors.cat, V(0.2, 0.75, 0.12)), back), lean: -0.04 * (1 - back) });
  }
  if (id === 'T2') {   // фасад «24», камера заходить у двері
    screen('МОЛОКО ✓');
    S.door.rotation.y = doorAngle(t, 8.55, 10.4); S.bell.rotation.z = bellSwing(t, 8.75);
    catSit(t);
  }
  if (id === 'T3') {   // чоловік у костюмі: троянди, торт, руки тремтять, коробочка в кишені
    screen(t < 13.9 ? 'ТРОЯНДИ' : 'ТРОЯНДИ\nТОРТ');
    const leave = path([[18.3, 0.85, -0.2], [19.3, 0.95, 1.3]], t), trem = t > 14.5 && t < 15.7 ? 1 : t > 15.7 && t < 17 ? 0.4 : 0;
    const j = (k) => V(0.02 * trem * Math.sin(t * 47 + k), 0.015 * trem * Math.sin(t * 39 + k * 2), 0);
    const pos = V(leave[0], 0, leave[1]);
    cust('man', t, { pos, bob: walkBob(t, !!leave[2]), handL: V(-0.1, 1.0, 0.2).add(j(1)), handR: t < 14.4 ? V(0.26, 0.95, 0.12) : V(0.2, 0.98, 0.16).add(j(2)), flip: leave[2] && t > 18.6 ? -1 : 1 });
    const man = actors.man; PR.roses.visible = true; PR.roses.position.copy(handW(man, V(-0.1, 1.0, 0.2).add(j(1)))).add(V(0, -0.3, 0.03)); PR.roses.rotation.set(0.1, 0, 0.15);
    PR.cake.visible = t > 13.7; PR.cake.position.copy(onCounter(1.2, -0.66)).add(V(0, 0.08 * (1 - ss(13.7, 13.95, t)), 0));
    if (t < 18.3) { PR.ring.visible = true; PR.ring.position.copy(handW(man, V(0.12, 0.93, 0.05))); PR.ring.rotation.set(0, 0, 0); PR.ringLid.rotation.x = -1.6 * ss(16.4, 16.8, t); }
    catSit(t);
  }
  if (id === 'T4') {   // жінка в піжамі: 12 банок корму; надворі коти
    screen(t < 21.3 ? 'КОРМ' : 'КОРМ ×12');
    cust('woman', t, { pos: CUST.clone(), handR: V(0.24, 1.0, 0.16), handL: V(-0.24, 1.02, 0.14), lean: t > 23.3 && t < 24.4 ? 0.05 * Math.sin((t - 23.3) * 6) : 0 });
    PR.cans.visible = true; PR.cans.position.copy(onCounter(1.2, -0.68)); S.cans.forEach((cn, i) => (cn.visible = t > 20.5 + i * 0.065));
    catSit(t);
    S.yardCats.forEach((yc, i) => (yc.rotation.y = Math.PI + 0.3 * Math.sin(t * 0.7 + i)));
  }
  if (id === 'T5') {   // підліток: клей, блискітки, батарейки; кіт позіхає і скидає ручку
    const items = [['glue', 27.5, 1.06], ['glitter', 28.02, 1.2], ['batt', 28.66, 1.34]];
    screen(t < 27.5 ? 'КАСА' : 'КЛЕЙ\nБЛИСКІТКИ' + (t > 28.66 ? ' +' : ''));
    const leave = path([[35.2, 0.85, -0.2], [35.9, 1.0, 0.9], [36.7, 1.1, 2.1]], t);
    const lean = 0.08 * ss(29.4, 29.8, t) * (1 - ss(31.9, 32.3, t));
    let hr = V(0.26, 0.98, 0.12);
    const o = { pos: V(leave[0], 0, leave[1]), bob: walkBob(t, !!leave[2]), lean, flip: t > 35.35 ? -1 : 1 };
    const a = actors.teen; a.group.position.copy(o.pos); a.group.updateMatrixWorld(true);
    for (const [n, ti, x] of items) { PR[n].visible = t > ti; PR[n].position.copy(onCounter(x, -0.62)); const k = ss(ti - 0.35, ti - 0.05, t) * (1 - ss(ti + 0.05, ti + 0.3, t)); if (k > 0.01) o.handRW = a.pivot.localToWorld(hr.clone()).lerp(onCounter(x, -0.6).add(V(0, 0.06, 0)), k); }
    if (t > 29.5 && t < 32.1) o.handL = V(-0.2, 1.05, 0.2);
    if (t > 35.2) { PR.glue.visible = PR.glitter.visible = PR.batt.visible = false; }
    cust('teen', t, o);
    // ручка: удар лапою 33.05, політ до 33.7, відскок
    const sw = ss(32.85, 33.05, t) * (1 - ss(33.2, 33.45, t));
    catSit(t, { handRW: sw > 0.01 ? handW(actors.cat, V(0.2, 0.75, 0.12)).lerp(S.penHome.clone().add(V(0.03, 0.08, -0.05)), sw) : null });
    if (t > 33.05) { const u = clamp((t - 33.05) / 0.6, 0, 1), p0 = S.penHome, p1 = V(1.05, 0.008, -0.34);
      const p = p0.clone().lerp(p1, u); p.y = lerp(p0.y, p1.y, u * u) + 0.25 * u * (1 - u); const d = t - 33.65; if (d > 0) p.y = 0.008 + Math.abs(0.05 * Math.exp(-d * 6) * Math.sin(d * 20));
      S.pen.position.copy(p); S.pen.rotation.set(u * 5.5, 0.4, u > 0.99 ? Math.PI / 2 : -0.15 + u * 2.5); if (u >= 1) S.pen.rotation.set(0, 0.4, Math.PI / 2); }
    S.door.rotation.y = doorAngle(t, 35.8, 36.9); S.bell.rotation.z = bellSwing(t, 36.0);
  }
  if (id === 'T6') {   // 3:33: підліток повертається, на касі вже свічки «4» і «0»
    screen(t < 42.4 ? 'КАСА' : 'СВІЧКИ');
    S.door.rotation.y = doorAngle(t, 38.75, 40.3); S.bell.rotation.z = bellSwing(t, 38.95);
    const w = path([[38.95, 1.1, 2.25], [39.6, 1.12, 1.0], [40.25, 0.85, -0.2]], t);
    const face = t > 40.7 && t < 41.8 ? ss(40.7, 40.9, t) * (1 - ss(41.6, 41.8, t)) : 0;
    cust('teen', t, { pos: V(w[0], 0, w[1]), bob: walkBob(t, !!w[2]), handL: V(-0.26, 0.98, 0.12).lerp(V(-0.06, 1.48, 0.16), face), visible: t > 38.9 });
    if (t < 38.9) { actors.teen.group.visible = false; actors.teen.armR.show(false); actors.teen.armL.show(false); }
    const pu = ss(42.0, 42.8, t), cp = V(lerp(1.62, 1.28, pu), CT, lerp(-0.84, -0.66, pu));
    PR.candles.visible = t > 41.9; PR.candles.scale.setScalar(0.5); PR.candles.position.copy(cp); PR.candles.rotation.y = 0;
    S.candleFlames.forEach((f) => (f.visible = false));
    const back = camera.position.z < -0.9;
    catSit(t, { flip: back ? -1 : 1, handRW: pu > 0 && pu < 1 ? cp.clone().add(V(0.13, 0.12, -0.02)) : null, arms: pu > 0 && pu < 1 ? true : undefined });
  }
  if (id === 'T7') {   // спогад: ранок, мама бере хліб і каже «Мені завтра сорок»
    screen('ХЛІБ');
    cust('mom', t, { handL: V(-0.24, 1.02, 0.16), handR: V(0.26, 0.98, 0.14) });
    PR.bread.visible = true; PR.bread.position.copy(handW(actors.mom, V(-0.24, 1.02, 0.16))).add(V(0.06, 0.02, 0.04)); PR.bread.rotation.set(0, 0.2, 0.2);
    const bu = ss(48.3, 48.5, t); PR.bubble.visible = bu > 0.01; PR.bubble.position.set(1.0, 1.72, -0.1); PR.bubble.scale.setScalar(0.4 + 0.6 * bu + 0.06 * Math.exp(-(t - 48.5) * 8) * (t > 48.5 ? 1 : 0)); PR.bubble.quaternion.copy(camera.quaternion);
    catSit(t, { look: [0.3, 0] });
  }
  if (id === 'T8' || id === 'T9') {   // холодне читання; таємниця кота: продавець спить
    screen('СВІЧКИ ✓');
    cust('teen', t, { handR: V(0.12, 1.0, 0.16), handL: V(-0.12, 1.0, 0.16) });
    PR.candles.visible = true; PR.candles.scale.setScalar(0.5); PR.candles.position.copy(handW(actors.teen, V(0, 0.92, 0.2))); PR.candles.rotation.y = 0; S.candleFlames.forEach((f) => (f.visible = false));
    sparkle.visible = true; sparkle.position.copy(handW(actors.teen, V(0.13, 1.0, 0.2))); sparkle.rotation.y = t * 0.8;
    const sh = ss(54.3, 54.5, t) * (1 - ss(55.9, 56.2, t));
    catSit(t, { handR: V(0.2, 0.75, 0.12).lerp(MOUTH.clone().add(V(0.03, -0.02, 0.1)), sh) });
    // штора розсувається, продавець спить, «Z»
    const op = ss(55.2, 55.9, t); S.curtain[0].rotation.y = 1.45 * op; S.curtain[1].rotation.y = -1.45 * op; S.curtain.forEach((c) => c.scale.set(1 - 0.45 * op, 1, 1));
    place(actors.seller, { pos: V(-0.85, 0.6, -4.5), tr: TR.seller, lean: Math.PI / 2 - 0.08, sy: 1 + 0.02 * Math.sin(t * 2.2) }, t);
    S.zz.forEach((z, i) => { const u = ((t * 0.45 + i / 3) % 1); z.visible = t > 55.5; z.position.set(-2.15 + 0.25 * u + 0.05 * Math.sin(t * 2 + i), 1.05 + 0.6 * u, -4.4); z.scale.setScalar(0.5 + 0.8 * u); z.material.opacity = Math.sin(Math.PI * u); z.quaternion.copy(camera.quaternion); });
  }
}

// ---------- рендер ----------
const acc = document.createElement('canvas'); acc.width = WID; acc.height = HEI; const actx = acc.getContext('2d', { willReadFrequently: true });
function layers(t) {
  for (const [tc, d, A, B] of DISS) if (t >= tc - d / 2 && t < tc + d / 2) { const m = ss(tc - d / 2, tc + d / 2, t); return [[A, 1 - m], [B, m]]; }
  return [[takeAt(t), 1]];
}
function motionPxTake(t, id) {
  const dt = 0.5 / FPS, pts = [];
  update(t - dt / 2, id); const c0 = camera.clone(), fd = dofMat.uniforms.focus.value;
  for (const x of [-0.9, 0, 0.9]) for (const y of [-0.9, 0, 0.9]) {
    const dir = V(x, y, 0.5).unproject(c0).sub(c0.position).normalize();
    pts.push([V(x, y, 0), c0.position.clone().addScaledVector(dir, fd)], [V(x, y, 0), c0.position.clone().addScaledVector(dir, 60)]);
  }
  update(t + dt / 2, id); let mx = 0;
  for (const [n0, w] of pts) { const n1 = w.clone().project(camera); mx = Math.max(mx, Math.hypot((n1.x - n0.x) * WID / 2, (n1.y - n0.y) * HEI / 2)); }
  return mx;
}
window.motionPx = (f) => { const t = f / FPS; return Math.max(...layers(t).map(([id]) => motionPxTake(t, id))); };
const accF = new Float32Array(WID * HEI * 4);
const MAXSUB = +(Q.get('maxsub') || 6), PXSTEP = +(Q.get('pxstep') || 3) * WID / 1080;
window.renderFrame = (f, sub = 1) => {
  const t = f / FPS, L = layers(t);
  if (sub === 'auto') sub = clamp(Math.ceil(window.motionPx(f) / PXSTEP), 1, MAXSUB);
  if (sub <= 1 && L.length === 1) { update(t, L[0][0]); composer.render(); return renderer.domElement.toDataURL('image/png'); }
  accF.fill(0);
  for (let i = 0; i < sub; i++) for (const [id, w] of L) {
    if (w < 1e-3) continue;
    update(t + ((i + 0.5) / sub - 0.5) * 0.5 / FPS, id); composer.render();
    actx.clearRect(0, 0, WID, HEI); actx.drawImage(renderer.domElement, 0, 0);
    const d = actx.getImageData(0, 0, WID, HEI).data, k = w / sub; for (let j = 0; j < d.length; j++) accF[j] += d[j] * k;
  }
  const img = actx.createImageData(WID, HEI); for (let j = 0; j < accF.length; j++) img.data[j] = Math.round(accF[j]);
  actx.putImageData(img, 0, 0); return acc.toDataURL('image/png');
};
window.camTrack = (a = 0, b = NF - 1) => {
  const out = [];
  for (let f = a; f <= b; f++) { const t = f / FPS, id = takeAt(t); update(t, id); out.push({ f, id, p: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov }); }
  return out;
};
window.debugProj = (t) => {
  const id = takeAt(t); update(t, id); const out = { id };
  for (const k in actors) { const a = actors[k]; if (!a.group.visible) continue; const h = headW(a), p = h.clone().project(camera);
    out[k] = [+((p.x + 1) / 2 * 100).toFixed(1), +((1 - p.y) / 2 * 100).toFixed(1), +camera.position.distanceTo(h).toFixed(2)]; }
  const pp = (n, v) => { const q = v.clone().project(camera); if (q.z < 1 && Math.abs(q.x) < 1.1) out[n] = [+((q.x + 1) / 2 * 100).toFixed(1), +((1 - q.y) / 2 * 100).toFixed(1)]; };
  if (PR.bubble.visible) pp('bubble', PR.bubble.position); if (id === 'T9') pp('cal', S.cal.getWorldPosition(V(0, 0, 0)));
  out.cam = camera.position.toArray().map((x) => +x.toFixed(2)); return out;
};
window.S = S;
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG, snow, snowSeed, flare, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
