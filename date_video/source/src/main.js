// «Незручне перше побачення» — ≈63 с, 30 fps. 22 дублі (§14). Рушій — із «Миколая» / «Майстерні».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, andriySpec, linaSpec, waiterSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 63.4, NF = Math.round(END * FPS);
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

// ---------- світло (§5): кав'ярня — тепле (підвіси, бра, гірлянда); темрява — місяць крізь вітрину й свічка; надворі — ліхтарі ----------
const hemi = new THREE.HemisphereLight('#ffe0c0', '#5a3a28', 0.7); scene.add(hemi);
const key = new THREE.DirectionalLight('#a9bcff', 0.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#c8b0ff', 0.15); scene.add(fill, fill.target);
const pt = (c, x, y, z) => { const l = new THREE.PointLight(c, 0, 0, 2); l.position.set(x, y, z); scene.add(l); return l; };
const pPend = pt('#ffcf8a', -2.45, 2.0, -0.6), pPend2 = pt('#ffcf8a', 0.9, 2.0, 0.2), pPend3 = pt('#ffcf8a', -2.4, 2.0, -2.3), pCounter = pt('#ffcf8a', 2.05, 2.0, -2.0), pSconce = pt('#ffcf8a', 3.1, 1.9, 0.1);
const pCandle = pt('#ffa850', 0, 0, 0), pWarm = pt('#ffa060', -1.55, 1.3, 0.4), pWinOut = pt('#ffc890', -4.4, 1.6, -0.4);
const pS = [1, 2, 3].map((k) => pt('#ffc070', S.lampPos[k].x, S.lampPos[k].y, S.lampPos[k].z));
const C = (h) => new THREE.Color(h);
const P = {
  cafe: { hs: C('#ffe0c0'), hg: C('#5a3a28'), hi: 0.95, kc: C('#a9bcff'), ki: 0.3, kd: V(-0.85, 0.5, -0.15), fc: C('#c8b0ff'), fi: 0.2, exp: 1.12, warm: 0.5 },
  dark: { hs: C('#5a6a9a'), hg: C('#2a2a3a'), hi: 0.62, kc: C('#a9bcff'), ki: 0.75, kd: V(-0.85, 0.5, -0.15), fc: C('#8a9ad6'), fi: 0.2, exp: 1.45, warm: 0.15 },
  ext: { hs: C('#7a8cc4'), hg: C('#1a2140'), hi: 0.7, kc: C('#a9bcff'), ki: 0.5, kd: V(-0.7, 0.6, 0.3), fc: C('#9aaee6'), fi: 0.6, exp: 0.95, warm: 0 },
};
function applyLight(a, b = a, m = 0) {
  const L = {}; for (const k in a) L[k] = a[k].isColor ? a[k].clone().lerp(b[k], m) : a[k].isVector3 ? a[k].clone().lerp(b[k], m).normalize() : lerp(a[k], b[k], m);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
  key.color.copy(L.kc); key.intensity = L.ki; fill.color.copy(L.fc); fill.intensity = L.fi;
  renderer.toneMappingExposure = L.exp; S.sky.mat.uniforms.day.value = 0; S.sky.stars.material.opacity = 1; S.moon.forEach((o) => (o.visible = true));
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
actor('andriy', andriySpec, 1.02, '#2f4a7a');
actor('lina', linaSpec, 0.97, '#2a9a91');
actor('waiter', waiterSpec, 1.0, '#f4f2ea');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4): [час, вираз, сила]; погляд [час, [x,y]]; кліпання
const TR = {
  andriy: { expr: [[0, 'focus', 0], [3.3, 'worried', 0.4], [5.4, 'focus', 0.3], [7.7, 'shock', 0.5], [8.4, 'smile', 0.6], [10.05, 'happy', 0.6], [10.95, 'shock', 0.8], [13.7, 'worried', 0.6],
    [15.85, 'happy', 0.6], [17.2, 'shock', 0.7], [18.15, 'worried', 0.7], [21.9, 'smile', 0.3], [23.3, 'worried', 0.6], [25.3, 'sad', 0.5], [26.0, 'worried', 0.5], [30.3, 'shock', 0.7],
    [33.9, 'focus', 0.3], [35.6, 'worried', 0.4], [38.0, 'smile', 0.4], [38.75, 'happy', 0.8], [41.5, 'smile', 0.4], [42.6, 'happy', 0.6], [44.2, 'proud', 0.4], [45.4, 'happy', 0.6],
    [48.0, 'smile', 0.3], [52.0, 'worried', 0.6], [53.0, 'shock', 0.6], [55.2, 'smile', 0.6], [56.9, 'happy', 0.8], [59.6, 'happy', 0.6]],
    look: [[0, [0.7, 0.1]], [3.6, [0.3, 0.8]], [4.7, [0.7, 0.1]], [5.4, [0.3, 0.7]], [7.4, [0.8, 0]], [11.6, [0.8, 0.4]], [13.7, [0.8, 0.2]], [15.8, [0.8, 0]], [18.2, [0, 0.6]], [20.2, [0.6, 0]],
      [21.9, [0.6, 0.4]], [26.0, [0.9, -0.2]], [29.35, [0.8, 0]], [30.3, [0, -0.3]], [33.4, [0.6, 0]], [35.1, [0.8, 0]], [52.0, [0.5, 0.6]], [55.1, [0.6, 0.5]], [56.9, [0.8, 0]]],
    blinks: [1.5, 4.9, 6.6, 9.2, 12.6, 14.9, 19.4, 22.6, 24.7, 27.2, 28.6, 31.8, 34.6, 37.2, 40.9, 43.6, 46.6, 49.3, 51.2, 54.4, 58.1, 61.2] },
  lina: { expr: [[0, 'smile', 0], [9.0, 'smile', 0.4], [11.6, 'shock', 0.8], [13.9, 'squint', 0.6], [16.95, 'focus', 0.5], [17.3, 'squint', 0.5], [20.6, 'smile', 0.4], [23.3, 'worried', 0.7],
    [25.3, 'squint', 0.4], [30.3, 'shock', 0.6], [33.9, 'focus', 0.3], [36.3, 'happy', 0.9], [39.0, 'happy', 0.6], [41.5, 'smile', 0.4], [42.3, 'happy', 0.6], [44.0, 'smile', 0.4], [45.2, 'happy', 0.6],
    [48.0, 'smile', 0.3], [53.5, 'happy', 0.7], [55.6, 'shock', 0.6], [56.9, 'happy', 0.9], [59.5, 'smug', 0.6], [60.3, 'happy', 0.6]],
    look: [[0, [-0.6, 0]], [11.6, [0, 0.8]], [14.7, [-0.8, 0]], [20.5, [0.5, -0.2]], [21.9, [-0.2, 0.6]], [24.4, [-0.8, 0]], [30.3, [0, -0.3]], [33.4, [0.4, 0]], [35.1, [-0.8, 0]],
      [55.4, [-0.5, 0.6]], [56.9, [-0.8, 0]], [59.5, [0.6, 0.3]], [60.3, [-0.8, 0]]],
    blinks: [2.2, 8.4, 10.4, 15.2, 19.0, 22.2, 26.8, 31.2, 34.8, 38.2, 41.0, 44.6, 47.0, 50.2, 52.6, 58.6, 62.0] },
  waiter: { expr: [[0, 'smile', 0], [21.9, 'proud', 0.6], [32.5, 'focus', 0.3], [34.3, 'smile', 0.5], [41.0, 'focus', 0.3]],
    look: [[0, [-0.5, 0]], [21.6, [-0.4, 0.6]], [34.3, [-0.5, 0.2]], [41.0, [0.3, 0.6]]], blinks: [20.8, 23.4, 33.2, 42.0, 45.0] },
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

// ---------- ефекти ----------
const sparkle = new THREE.Group(); scene.add(sparkle); { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe6a0', emissiveIntensity: 6, metalness: 0.8, roughness: 0.2 });
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.004 + r() * 0.004), m); s.position.set((r() - 0.5) * 0.14, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1); sparkle.add(s); } }
// сніг надворі (останній Points у сцені — його рухає brender.py)
const snowN = 1600, snowPos = new Float32Array(snowN * 3), snowSeed = []; for (let i = 0; i < snowN; i++) snowSeed.push([Math.random(), Math.random(), Math.random(), Math.random()]);
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, color: new THREE.Color(3.2, 1.9, 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); flare.visible = false; scene.add(flare);
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.035, map: S.glow, color: '#e8eeff', transparent: true, depthWrite: false, opacity: 0.9 })); snow.frustumCulled = false; scene.add(snow);
function updSnow(t, c, on) {
  snow.visible = on; if (!on) return;
  for (let i = 0; i < snowN; i++) {
    const [a, b, d, e] = snowSeed[i], B = 9;
    let y = (b * 7 - t * (0.45 + 0.3 * e)) % 7; if (y < 0) y += 7;
    snowPos[i * 3] = c.x + ((a * B + 0.15 * Math.sin(t * 0.8 + e * 9)) % B) - B / 2;
    snowPos[i * 3 + 1] = c.y - 3 + y;
    snowPos[i * 3 + 2] = c.z + ((d * B + 0.1 * Math.cos(t * 0.7 + a * 9)) % B) - B / 2;
    if (snowPos[i * 3] > -3.75) snowPos[i * 3 + 1] = -20;                // не сніжить у приміщенні
  }
  snowGeo.attributes.position.needsUpdate = true;
}

// ---------- дублі й камера (§13, §14) ----------
const TAKES = {
  T1: { t0: 0, t1: 3.0, light: 'ext', keys: [[-0.2, V(-10.6, 1.95, 4.6), V(-3.6, 1.45, -0.5), 44, 0.1], [1.6, V(-8.9, 1.8, 2.8), V(-3.6, 1.4, -0.5), 40, 0.15], [3.4, V(-7.3, 1.62, 1.3), V(-3.5, 1.3, -0.55), 34, 0.2]] },
  T2: { t0: 3.0, t1: 7.4, light: 'cafe', keys: [[2.7, V(-1.95, 1.42, 1.7), V(-2.8, 0.98, -0.6), 44, 0.3], [5.0, V(-2.35, 1.3, 1.0), V(-2.82, 1.0, -0.6), 40, 0.4], [7.6, V(-2.65, 1.22, 0.45), V(-2.85, 1.02, -0.6), 36, 0.5]] },
  T3: { t0: 7.4, t1: 9.8, light: 'cafe', keys: [[7.2, V(-0.7, 1.45, -0.5), V(1.85, 1.3, 2.9), 46, 0.3], [10.0, V(-0.85, 1.42, -0.75), V(1.0, 1.25, 1.8), 44, 0.3]] },
  T4: { t0: 9.8, t1: 13.65, light: 'cafe', keys: [[9.6, V(-2.3, 1.42, 2.9), V(-2.3, 1.0, -0.5), 48, 0.3], [11.0, V(-2.3, 1.4, 2.85), V(-2.3, 1.0, -0.5), 47, 0.3], [13.8, V(-2.28, 1.38, 2.75), V(-2.28, 1.0, -0.5), 46, 0.3]] },
  T4b: { t0: 13.65, t1: 15.8, light: 'cafe', keys: [[13.5, V(-1.78, 1.05, 1.45), V(-1.75, 0.92, -0.25), 38, 0.5], [14.6, V(-1.8, 1.14, 1.45), V(-1.78, 1.08, -0.25), 38, 0.5], [16.0, V(-1.82, 1.2, 1.4), V(-1.8, 1.14, -0.25), 38, 0.5]] },
  T5: { t0: 15.8, t1: 18.0, light: 'cafe', keys: [[15.6, V(-2.45, 1.36, 2.85), V(-2.45, 0.98, -0.6), 46, 0.3], [18.2, V(-2.45, 1.34, 2.6), V(-2.45, 0.98, -0.6), 45, 0.3]] },
  T5b: { t0: 18.0, t1: 19.95, light: 'cafe', keys: [[17.8, V(-2.88, 1.22, 0.45), V(-2.92, 1.08, -0.6), 36, 0.5], [20.1, V(-2.88, 1.2, 0.3), V(-2.92, 1.08, -0.6), 35, 0.5]] },
  T6: { t0: 19.95, t1: 23.0, light: 'cafe', keys: [[19.8, V(-1.55, 1.5, 2.85), V(-2.05, 1.02, -0.6), 50, 0.3], [23.2, V(-1.75, 1.46, 2.7), V(-2.15, 1.0, -0.6), 48, 0.3]] },
  T6b: { t0: 23.0, t1: 25.9, light: 'cafe', keys: [[22.8, V(-2.14, 1.3, 0.95), V(-2.14, 0.94, -0.55), 42, 0.6], [26.1, V(-2.15, 1.27, 0.8), V(-2.15, 0.94, -0.55), 41, 0.6]] },
  T7: { t0: 25.9, t1: 27.65, light: 'cafe', keys: [[25.7, V(-2.95, 1.22, 0.5), V(-2.92, 1.1, -0.6), 35, 0.5], [27.8, V(-2.95, 1.2, 0.38), V(-2.92, 1.1, -0.6), 34, 0.5]] },
  T7b: { t0: 27.65, t1: 29.35, light: 'cafe', keys: [[27.5, V(-2.75, 1.22, -0.45), V(0.1, 1.3, -2.95), 40, 0.3], [29.5, V(-2.55, 1.22, -0.6), V(0.1, 1.3, -2.95), 36, 0.3]] },
  T8: { t0: 29.35, t1: 31.0, light: 'cafe', keys: [[29.2, V(-1.0, 1.65, 2.55), V(-2.5, 1.02, -0.9), 48, 0.3], [31.2, V(-1.1, 1.62, 2.35), V(-2.5, 1.02, -0.9), 47, 0.3]] },
  T8b: { t0: 31.0, t1: 32.45, light: 'ext', keys: [[30.8, V(-6.6, 1.6, 12.6), V(-5.4, 2.4, -6.0), 50, 0.1], [32.6, V(-6.6, 1.65, 12.0), V(-5.4, 2.4, -6.0), 48, 0.1]] },
  T9: { t0: 32.45, t1: 35.1, light: 'cafe', keys: [[32.3, V(-2.2, 1.4, 2.85), V(-2.25, 1.0, -0.6), 48, 0.3], [35.3, V(-2.35, 1.36, 2.6), V(-2.4, 1.0, -0.6), 46, 0.3]] },
  T10: { t0: 35.1, t1: 40.2, light: 'cafe', keys: [[34.9, V(-2.45, 1.3, 2.5), V(-2.45, 1.0, -0.6), 46, 0.4], [40.4, V(-2.45, 1.26, 2.05), V(-2.45, 1.0, -0.6), 45, 0.45]] },
  T11: { t0: 40.2, t1: 47.6, light: 'cafe', keys: [[40.0, V(-0.9, 1.6, 2.4), V(-2.4, 1.05, -1.3), 50, 0.2], [44.0, V(-1.15, 1.58, 2.2), V(-2.4, 1.05, -1.3), 49, 0.2], [48.0, V(-1.4, 1.55, 1.95), V(-2.4, 1.05, -1.3), 48, 0.2]] },
  T12: { t0: 47.6, t1: 50.5, light: 'ext', keys: [[47.2, V(-9.2, 1.95, -3.6), V(-3.6, 1.45, -0.6), 42, 0.1], [50.8, V(-6.8, 1.72, -1.9), V(-3.5, 1.32, -0.6), 36, 0.2]] },
  T13: { t0: 50.5, t1: 51.9, light: 'cafe', keys: [[50.3, V(-2.45, 1.08, 0.2), V(-2.45, 0.86, -0.66), 34, 0.7], [52.1, V(-2.45, 1.06, 0.1), V(-2.45, 0.86, -0.66), 33, 0.7]] },
  T14: { t0: 51.9, t1: 55.0, light: 'cafe', keys: [[51.7, V(-2.45, 1.34, 2.7), V(-2.45, 0.98, -0.6), 46, 0.3], [55.2, V(-2.45, 1.3, 2.35), V(-2.45, 0.98, -0.6), 45, 0.3]] },
  T15: { t0: 55.0, t1: 56.9, light: 'cafe', keys: [[54.8, V(-2.62, 1.1, -0.12), V(-2.66, 0.8, -0.62), 30, 0.8], [57.1, V(-2.63, 1.06, -0.2), V(-2.66, 0.8, -0.62), 29, 0.8]] },
  T16: { t0: 56.9, t1: 60.2, light: 'cafe', keys: [[56.7, V(-2.35, 1.34, 2.6), V(-2.35, 0.98, -0.6), 46, 0.3], [60.4, V(-2.25, 1.34, 2.85), V(-2.25, 0.98, -0.6), 48, 0.3]] },
  T17: { t0: 60.2, t1: END, light: 'ext', keys: [[59.8, V(-4.7, 1.45, -0.5), V(-3.6, 1.3, -0.6), 42, 0.2], [61.6, V(-6.4, 1.8, 1.0), V(-3.6, 1.4, -0.6), 42, 0.15], [63.6, V(-9.0, 2.3, 3.6), V(-3.6, 1.6, -0.6), 46, 0.1]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T4b', 'T5', 'T5b', 'T6', 'T6b', 'T7', 'T7b', 'T8', 'T8b', 'T9', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17'];
const DISS = [[3.0, 0.6, 'T1', 'T2'], [47.6, 0.9, 'T11', 'T12'], [60.2, 0.8, 'T16', 'T17']];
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
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T17';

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
const FOG = new THREE.FogExp2('#1b2440', 0.02);
const TOP = S.TOP, TC = S.T;
const A_SEAT = V(-2.86, -0.3, -0.6), L_SEAT = V(-2.04, -0.29, -0.6);
const CUP_A = V(-2.62, TOP, -0.44), CUP_L = V(-2.28, TOP, -0.44), CANDLE = V(-2.45, TOP, -0.7), PIE = V(-2.2, TOP, -0.48), BOX = V(-2.67, TOP, -0.66);
function handW(a, local) { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); }
function power(t) {                                        // світло в кав'ярні: мерехтить і гасне о 30.25, повертається о 44.6
  if (t >= 47.6 || t < 29.95) return 1;
  if (t < 30.25) return t < 30.03 ? 0.25 : t < 30.1 ? 1 : t < 30.16 ? 0.1 : 0.6;
  return ss(44.6, 45.0, t);
}
function streetPower(t, z) {                               // ліхтарі гаснуть по черзі (ближчі — раніше)
  if (t >= 47.6 || t < 31.15) return 1; if (t > 44.8) return ss(44.8, 45.2, t);
  const k = (12 - z) / 5.2; return t < 31.15 + 0.16 * k ? 1 : 0;
}
// жести під час розмови
const talk = (t, k, a = 1) => V(0.03 * Math.sin(t * 3.1 + k) * a, 0.04 * Math.sin(t * 2.3 + k * 2) * a, 0.02 * Math.sin(t * 2.7 + k));

function update(t, tid) {
  const T = TAKES[tid], id = tid;
  hideAll();
  for (const o of [S.pie, S.candle, S.ringBox, S.puddle, S.cupFly]) o.visible = false; S.drops.forEach(([d]) => (d.visible = false));
  S.cupA.visible = true; S.cupL.visible = false; S.cupA.userData.cof.visible = true; S.napkin.visible = true; sparkle.visible = false; flare.visible = false;
  S.cupA.position.copy(CUP_A); S.cupA.rotation.set(0, 0.6, 0); S.cupL.position.copy(CUP_L); S.cupL.rotation.set(0, 2.2, 0);
  S.napkin.position.set(-2.7, TOP + 0.004, -0.74); S.napkin.rotation.set(0, 0.3, 0);
  S.door.rotation.y = 0; S.kdoor.rotation.y = 0; S.bell.rotation.z = 0; S.candleWax.scale.y = 1;
  S.chairL.position.set(-1.97, 0, -0.6); S.ringLid.rotation.x = 0;
  S.upChairs[0].position.set(-2.85, 0, -2.3); S.upChairs[0].rotation.set(0, Math.PI / 2, 0); S.upChairs[1].position.set(-1.95, 0, -2.3); S.upChairs[1].rotation.set(0, -Math.PI / 2, 0);
  // годинник: 19:00 → 23:15 під час розмови; після «п'яти років» — знову 19:20
  const hrs = t < 47.6 ? 19 + lerp(0, 4.25, ss(40.6, 46.8, t)) + (t < 40.6 ? (t / 60) * 0.5 : 0) : 19.33 + (t - 47.6) / 120;
  S.clockH.rotation.z = -(hrs % 12) / 12 * Math.PI * 2; S.clockM.rotation.z = -(hrs % 1) * Math.PI * 2;
  // камера
  const c = camAt(T, t);
  const hand = V(0.004 * Math.sin(2.1 * t) + 0.003 * Math.sin(3.7 * t + 1), 0.004 * Math.sin(1.7 * t + 2), 0.003 * Math.sin(2.9 * t));
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.rotateZ(THREE.MathUtils.degToRad(0.5 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  const ext = T.light === 'ext';
  scene.fog = ext ? FOG : null;
  updSnow(t, camera.position, ext);
  grade.uniforms.flash.value = 0;
  // світло
  const pw = power(t), dk = 1 - pw;
  const L = ext ? applyLight(P.ext) : applyLight(P.cafe, P.dark, dk);
  grade.uniforms.warm.value = L.warm;
  aimKey(L, ext ? c.tgt.clone() : V(-2.4, 0.8, -0.6)); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  pPend.intensity = 2.0 * pw; pPend2.intensity = pPend3.intensity = 1.2 * pw; pCounter.intensity = 1.5 * pw; pSconce.intensity = 0.8 * pw;
  S.pendMats.forEach((m) => (m.emissiveIntensity = 2.5 * pw)); S.bulbs.forEach((m, i) => (m.emissiveIntensity = pw * (3 + 1.5 * Math.max(0, Math.sin(t * 2.0 + i * 1.7)))));
  S.signMat.emissiveIntensity = 1.6 * pw; S.portMat.emissiveIntensity = 1.2 * pw;
  S.lampMats.forEach((m, k) => (m.emissiveIntensity = 5 * streetPower(t, S.lampPos[k].z)));
  const wp = t >= 31.45 && t < 44.9 ? 0.04 : 1; S.winMat.emissiveIntensity = 2.2 * wp;
  pS.forEach((l, k) => (l.intensity = ext ? 7 * streetPower(t, S.lampPos[k + 1].z) : 0)); pWinOut.intensity = ext ? 3 * pw : 0;
  pCandle.intensity = 0; pWarm.intensity = 0;

  // ---- персонажі ----
  const older = t >= 47.6;
  const cl = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  const seatA = (o = {}) => place(actors.andriy, Object.assign({ pos: A_SEAT.clone(), tr: TR.andriy, opts: { sit: true, stubble: older }, handRW: V(-2.69, TOP + 0.04, -0.48).add(talk(t, 0, o.talk || 0)) }, cl(o)), t);
  const seatL = (o = {}) => place(actors.lina, Object.assign({ pos: L_SEAT.clone(), tr: TR.lina, opts: { sit: true, stain: older ? 0 : 1 }, handLW: V(-2.21, TOP + 0.04, -0.48).add(talk(t, 2, o.talk || 0)) }, cl(o)), t);
  const laugh = (t0, a = 1) => (t > t0 ? a * 0.012 * Math.abs(Math.sin((t - t0) * 13)) : 0);

  if (id === 'T1' || id === 'T2') {   // Андрій чекає, поправляє серветку
    const fix = [5.5, 6.3, 6.95].map((x) => ss(x - 0.2, x, t) * (1 - ss(x + 0.15, x + 0.35, t))).reduce((a, b) => Math.max(a, b), 0);
    const watch = ss(3.6, 3.9, t) * (1 - ss(4.5, 4.8, t));
    seatA({ handRW: V(-2.74, TOP + 0.04, -0.48).lerp(V(-2.72, TOP + 0.03, -0.72), fix), handL: V(-0.24, 0.8, 0.05).lerp(V(0.05, 1.12, 0.2), watch), look: watch > 0.5 ? [0.2, 0.8] : undefined });
    S.napkin.rotation.y = 0.3 - 0.1 * Math.round(ss(5.2, 7.2, t) * 3) + 0.03 * Math.sin(t * 9) * fix; S.napkin.position.x = -2.7 + 0.01 * fix;
  }
  if (id === 'T3') {   // дзенькають двері — заходить Ліна
    seatA();
    const op = ss(7.6, 8.1, t) * (1 - ss(8.8, 9.3, t)); S.door.rotation.y = 1.25 * op;
    const sw = t > 7.55 ? Math.exp(-(t - 7.55) * 2.2) * Math.sin((t - 7.55) * 22) : 0; S.bell.rotation.z = 0.5 * sw;
    const w = path([[7.75, 1.9, 3.7], [9.9, 0.55, 1.4]], t); place(actors.lina, { pos: V(w[0], 0, w[1]), tr: TR.lina, bob: walkBob(t, !!w[2]), handL: V(-0.22, 0.85, 0.08) }, t);
  }
  if (id === 'T4') {   // він схоплюється — і кава летить на її сукню
    const w = path([[9.6, -1.1, 0.6], [10.4, -1.72, -0.22]], t);
    const up = ss(10.05, 10.4, t), knock = ss(10.75, 10.95, t);
    place(actors.andriy, { pos: A_SEAT.clone().lerp(V(-2.86, 0, -0.45), up), tr: TR.andriy, opts: { sit: up < 0.5 }, bob: 0.03 * Math.sin(Math.PI * up),
      handR: V(0.24, 0.8, 0.05).lerp(V(0.42, 0.9, 0.15), knock).lerp(V(0.3, 1.25, 0.15), ss(11.2, 11.6, t)), handL: V(-0.24, 0.8, 0.05).lerp(V(-0.1, 1.3, 0.2), ss(11.3, 11.7, t)) }, t);
    const stain = ss(11.5, 11.9, t);
    place(actors.lina, { pos: V(w[0], 0, w[1]), tr: TR.lina, bob: walkBob(t, !!w[2]) + 0.02 * ss(11.5, 11.7, t) * (1 - ss(11.8, 12.2, t)), opts: { stain },
      handR: V(0.24, 0.8, 0.05).lerp(V(0.18, 1.0, 0.18), ss(11.8, 12.2, t)), handL: V(-0.24, 0.8, 0.05).lerp(V(-0.14, 0.98, 0.18), ss(11.8, 12.2, t)) }, t);
    // чашка перекидається до Ліни; бризки
    const tip = ss(10.92, 11.12, t); S.cupA.position.copy(CUP_A).add(V(0.12 * tip, 0, 0.02 * tip)); S.cupA.rotation.set(0, 0.6 * (1 - tip), -1.45 * tip);
    S.cupA.userData.cof.visible = tip < 0.5;
    const tgt = handW(actors.lina, V(0.04, 0.95, 0.06));
    S.drops.forEach(([d, a, b, e], i) => { const t0 = 10.98 + a * 0.12, u = clamp((t - t0) / 0.42, 0, 1); if (t < t0 || u >= 1) return; d.visible = true;
      const p0 = CUP_A.clone().add(V(0.1, 0.06, 0)), p1 = tgt.clone().add(V((b - 0.5) * 0.18, (e - 0.5) * 0.16, 0.02)); d.position.copy(p0.lerp(p1, u)).add(V(0, 0.22 * Math.sin(Math.PI * u) * (0.6 + a), 0)); });
  }
  if (id === 'T4b') {  // незручність перша
    place(actors.lina, { pos: V(-1.72, 0, -0.22), tr: TR.lina, opts: { stain: 1 }, handR: V(0.16, 0.98, 0.18), handL: V(-0.12, 1.0, 0.18) }, t);
    const reach = ss(14.4, 14.9, t);
    place(actors.andriy, { pos: V(-2.86, 0, -0.45), tr: TR.andriy, opts: { sweat: true }, handRW: V(-2.6, 0.95, -0.3).lerp(V(-2.0, 0.98, -0.12), reach) }, t);
    S.napkin.position.copy(actors.andriy.armR.hand.position).add(V(0.02, -0.02, 0.02)); S.napkin.rotation.set(1.2, 0.3, 0.2);
    S.cupA.position.copy(CUP_A).add(V(0.12, 0, 0.02)); S.cupA.rotation.set(0, 0, -1.45); S.cupA.userData.cof.visible = false;
  }
  if (id === 'T5' || id === 'T5b') {   // «Привіт, Олено!» — «Я Ліна»; фейспалм
    const wave = ss(15.9, 16.15, t) * (1 - ss(16.6, 16.9, t)), palm = ss(18.15, 18.45, t);
    const oa = { opts: { sit: true, sweat: t > 17.3 }, handL: palm > 0 ? V(-0.24, 0.8, 0.05).lerp(V(0.02, 1.52, 0.2), palm) : undefined };
    if (wave > 0.02) { oa.handRW = null; oa.handR = V(0.24, 0.85, 0.1).lerp(V(0.3, 1.45, 0.12), wave).add(V(0.05 * Math.sin(t * 16) * wave, 0, 0)); }
    seatA(oa);
    seatL(); S.cupL.visible = true;
    S.cupA.position.copy(CUP_A).add(V(0.0, 0, 0)); S.cupA.userData.cof.visible = false;
  }
  if (id === 'T6' || id === 'T6b') {   // офіціант приносить горіховий пиріг
    seatA({ opts: { sit: true, sweat: t > 23.3 } }); S.cupL.visible = true; S.cupA.userData.cof.visible = false;
    const w = path([[19.95, -0.6, -1.6], [21.5, -1.5, -0.02]], t), put = ss(21.6, 22.0, t), leave = path([[22.4, -1.5, -0.02], [24.5, 0.6, -1.9]], t);
    const wp = t < 22.4 ? w : leave;
    const hold = V(-0.3, 0.98, 0.18);
    const wo = { pos: V(wp[0], 0, wp[1]), tr: TR.waiter, bob: walkBob(t, !!wp[2]), flip: t > 22.4 ? -1 : 1, handL: hold };
    place(actors.waiter, wo, t);
    const push = ss(24.4, 24.9, t);
    const pie = S.pie; pie.visible = t > 19.95; pie.rotation.set(0, 0.4, 0);
    pie.position.copy(handW(actors.waiter, hold).add(V(0, -0.01, 0)).lerp(PIE, put));
    if (put > 0 && t < 22.35) { wo.handLW = pie.position.clone().add(V(0.07, 0.03, 0)).lerp(handW(actors.waiter, hold), ss(22.0, 22.35, t)); place(actors.waiter, wo, t); }
    if (t > 22.0) pie.position.copy(PIE).add(V(-0.17 * push, 0, 0.02 * push));
    seatL({ handLW: push > 0 ? V(-2.16, TOP + 0.04, -0.48).lerp(pie.position.clone().add(V(0.09, 0.03, 0)), ss(24.1, 24.4, t)).add(V(-0.17 * push, 0, 0)) : undefined, handR: t > 23.3 && t < 24.2 ? V(0.06, 1.3, 0.2) : undefined });
  }
  if (id === 'T7' || id === 'T7b') {   // шукає очима двері на кухню
    seatA({ opts: { sit: true, sweat: true } }); seatL(); S.cupL.visible = true; S.cupA.userData.cof.visible = false;
    S.pie.visible = true; S.pie.position.copy(PIE).add(V(-0.17, 0, 0.02)); S.pie.rotation.set(0, 0.4, 0);
    const sw = t > 27.95 ? Math.exp(-(t - 27.95) * 1.6) * Math.sin((t - 27.95) * 7) : 0; S.kdoor.rotation.y = -0.9 * Math.abs(sw);
  }
  if (id === 'T8') {   // гасне світло
    seatA({ opts: { sit: true } }); seatL(); S.cupL.visible = true; S.cupA.userData.cof.visible = false;
    S.pie.visible = true; S.pie.position.copy(PIE).add(V(-0.17, 0, 0.02)); S.pie.rotation.set(0, 0.4, 0);
  }
  if (id === 'T8b') {  // на всій вулиці
    seatA(); seatL();
  }
  if (id === 'T9' || id === 'T10' || id === 'T11') {   // свічка; сміх у темряві; розмова до закриття
    S.cupL.visible = true; S.cupA.userData.cof.visible = false; S.pie.visible = true; S.pie.position.copy(PIE).add(V(-0.17, 0, 0.02)); S.pie.rotation.set(0, 0.4, 0);
    const w = path([[32.45, -1.0, 1.0], [33.85, -1.58, -0.05]], t), put = ss(33.95, 34.3, t), back = path([[34.6, -1.58, -0.05], [36.0, 0.4, 1.4]], t);
    const cand = S.candle; cand.visible = t > 32.45;
    if (id === 'T9') {
      const wp = t < 34.6 ? w : back; const hold = V(-0.28, 0.95, 0.2);
      place(actors.waiter, { pos: V(wp[0], 0, wp[1]), tr: TR.waiter, bob: walkBob(t, !!wp[2]), flip: t > 34.6 ? -1 : 1, handL: hold }, t);
      const hp = handW(actors.waiter, hold); cand.position.copy(t < 33.95 ? hp : hp.lerp(CANDLE, put)); if (t > 34.3) cand.position.copy(CANDLE);
    } else cand.position.copy(CANDLE);
    if (id === 'T11') {  // официант ставить стільці на столи
      const wb = path([[40.6, 0.4, 0.6], [41.6, -1.55, -1.95], [43.9, -1.55, -1.95], [45.4, -0.2, -2.4]], t);
      const cu = (k, t0) => { const u = ss(t0, t0 + 0.6, t), ch = S.upChairs[k], base = k ? V(-1.95, 0, -2.3) : V(-2.85, 0, -2.3), on = V(k ? -2.15 : -2.65, TOP + 0.5, -2.3);
        ch.position.copy(base.lerp(on, u)).add(V(0, 0.35 * Math.sin(Math.PI * u), 0)); ch.rotation.set(Math.PI * u, k ? -Math.PI / 2 : Math.PI / 2, 0); return u; };
      const u0 = cu(1, 41.8), u1 = cu(0, 43.0);
      const lift = (u0 > 0 && u0 < 1) || (u1 > 0 && u1 < 1);
      place(actors.waiter, { pos: V(wb[0], 0, wb[1]), tr: TR.waiter, bob: walkBob(t, !!wb[2]), handL: lift ? V(-0.32, 1.2, 0.15) : undefined, handR: lift ? V(0.2, 1.25, 0.15) : undefined }, t);
    }
    const lit = t > 32.45; S.candleWax.scale.y = 1 - 0.6 * ss(40.6, 47.0, t);
    S.candleFlame.position.set(0, 0.07 * S.candleWax.scale.y + 0.022, 0); S.candleFlame.scale.set(1, 2.0 * (1 + 0.12 * Math.sin(t * 17) + 0.06 * Math.sin(t * 29)), 1); S.candleFlame.visible = lit;
    if (lit) { pCandle.position.copy(cand.position).add(V(0, 0.28, 0.1)); pCandle.intensity = (t < 34.3 ? 0.7 : 1.5) * (1 + 0.08 * Math.sin(t * 19)) * (t > 44.6 ? 0.5 : 1); pWarm.intensity = 0.9 * ss(34.0, 34.6, t) * (1 + 0.05 * Math.sin(t * 13));
      flare.visible = true; flare.position.copy(cand.position).add(V(0, 0.07 * S.candleWax.scale.y + 0.03, 0)); flare.scale.setScalar(0.06); flare.material.opacity = 0.3 + 0.05 * Math.sin(t * 21); }
    const tk = id === 'T11' ? 1 : 0;
    seatA({ talk: tk ? 1.4 : 0, bob: laugh(38.75, id === 'T10' ? 1 : 0.4 * Math.max(0, Math.sin(t * 0.9))), handL: tk ? V(-0.18, 1.08, 0.2).add(talk(t, 4, 1.4)) : undefined });
    seatL({ talk: tk ? 1.4 : 0, bob: laugh(36.3, id === 'T10' ? 1.2 : 0.4 * Math.max(0, Math.sin(t * 1.1 + 1))), handR: id === 'T10' && t > 36.4 ? V(0.08, 1.22, 0.2) : tk ? V(0.2, 1.05, 0.2).add(talk(t, 6, 1.4)) : undefined });
  }
  if (id === 'T12' || id === 'T13' || id === 'T14' || id === 'T15' || id === 'T16' || id === 'T17') {   // через п'ять років
    S.cupL.visible = true; S.napkin.position.copy(BOX).add(V(0, 0.045, 0)); S.napkin.rotation.set(0, 0.2, 0);
    const cand = S.candle; cand.visible = true; cand.position.copy(CANDLE); S.candleFlame.visible = true; S.candleFlame.position.set(0, 0.092, 0); S.candleFlame.scale.set(1, 2.0 * (1 + 0.12 * Math.sin(t * 17)), 1);
    pCandle.position.copy(CANDLE).add(V(0, 0.32, 0.12)); pCandle.intensity = 0.45 * (1 + 0.08 * Math.sin(t * 19)); flare.visible = true; flare.position.copy(CANDLE).add(V(0, 0.1, 0)); flare.scale.setScalar(0.05); flare.material.opacity = 0.25;
    S.ringBox.visible = t > 54.9; S.ringBox.position.copy(BOX); S.ringBox.rotation.set(0, 0.25, 0);
    const reach = ss(52.4, 52.9, t), knock = ss(52.92, 53.12, t), lift = ss(55.15, 55.55, t), open = ss(55.6, 56.0, t);
    const tremble = V(0.006 * Math.sin(t * 47), 0.004 * Math.sin(t * 61), 0) .multiplyScalar(t > 51.9 && t < 55.6 ? 1 : 0);
    let hr = V(-2.74, TOP + 0.04, -0.48).add(tremble);
    if (id === 'T14') { hr = V(-2.74, TOP + 0.04, -0.48).lerp(CUP_A.clone().add(V(-0.04, 0.05, 0)), reach).add(tremble);
      S.cupA.position.copy(CUP_A).add(V(0.08 * knock, 0, 0.02 * knock)); S.cupA.rotation.set(0, 0.6 * (1 - knock), -1.45 * knock); S.cupA.userData.cof.visible = knock < 0.5;
      const pu = ss(53.0, 53.8, t); if (pu > 0) { S.puddle.visible = true; S.puddle.position.copy(CUP_A).add(V(0.17, 0.003, 0.03)); S.puddle.scale.setScalar(0.02 + 0.13 * pu); } }
    if (t > 55.0) { S.cupA.position.copy(CUP_A).add(V(0.08, 0, 0.02)); S.cupA.rotation.set(0, 0, -1.45); S.cupA.userData.cof.visible = false; S.puddle.visible = true; S.puddle.position.copy(CUP_A).add(V(0.17, 0.003, 0.03)); S.puddle.scale.setScalar(0.15); }
    if (id === 'T15') { hr = V(-2.74, TOP + 0.04, -0.48).lerp(BOX.clone().add(V(-0.04, 0.06, 0.03)), ss(54.9, 55.15, t)).lerp(V(-2.9, TOP + 0.25, -0.5), lift);
      if (t > 55.15) { S.napkin.position.copy(hr).add(V(0.02, -0.03, 0)); S.napkin.rotation.set(0.9 * lift, 0.2, 0.6 * lift); } }
    if (t > 55.55 && id !== 'T15') S.napkin.position.copy(BOX).add(V(-0.18, 0.0, 0.05));
    S.ringLid.rotation.x = -1.9 * open;
    if (open > 0.3) { sparkle.visible = true; sparkle.scale.setScalar(0.6); sparkle.position.copy(BOX).add(V(0, 0.08, 0)); sparkle.rotation.y = t * 2; S.gemMat.emissiveIntensity = 3 + 2 * Math.max(0, Math.sin(t * 9)); }
    const scoot = ss(59.5, 60.1, t);
    seatA({ handRW: hr, opts: { sit: true, stubble: true, sweat: t > 52.0 && t < 55.2 }, bob: laugh(56.9, 0.5) });
    const lp = L_SEAT.clone().add(V(0.38 * scoot, 0, 0)); S.chairL.position.set(-1.97 + 0.38 * scoot, 0, -0.6);
    if (t > 59.5) S.cupL.position.copy(CUP_L);
    seatL({ pos: lp, opts: { sit: true, stain: 0 }, bob: laugh(56.9, 1) + 0.03 * Math.sin(Math.PI * scoot), handLW: t > 56.9 && t < 59.4 ? V(-2.3, TOP + 0.06, -0.62) : undefined, handR: t > 57.2 && t < 59.0 ? V(0.06, 1.2, 0.2) : undefined });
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
  out.cam = camera.position.toArray().map((x) => +x.toFixed(2)); return out;
};
window.S = S;
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG, snow, snowSeed, flare, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
