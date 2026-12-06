// «Легенда про золото» — до Дня святого Миколая. ≈60 с, 1080×1920, 30 fps. 10 дублів, 9 переходів (§14).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, makePouch } from './sets.js';
import { makeCard, fatherSpec, d1Spec, d2Spec, d3Spec, suitorSpec, nicholasSpec, neighborSpec, kidSpec, nicholasPortrait, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 60.5, NF = Math.round(END * FPS);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(WID, HEI);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, WID / HEI, 0.05, 4500);
const S = buildSets(scene);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const R = (x, y, z) => V(x, y, z).add(S.roomC);                  // координати сучасної кімнати
const ss = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
S.cardMesh.material.map = nicholasPortrait(); S.cardMesh.material.needsUpdate = true;
// мультяшні клуби (сажа / дим): заливка + контур #2a1d17 (§8)
function puffTex(fillCol) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const blobs = [[128, 150, 70], [80, 130, 50], [176, 128, 52], [110, 92, 46], [158, 88, 40]];
  x.fillStyle = '#2a1d17'; for (const [a, b, r] of blobs) { x.beginPath(); x.arc(a, b, r + 7, 0, 7); x.fill(); }
  x.fillStyle = fillCol; for (const [a, b, r] of blobs) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.arc(100, 85, 22, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sootT = puffTex('#4a4446'), smokeT = puffTex('#b4b8c2');
S.soot.forEach((s, i) => { s.material.map = sootT; s.material.color.set('#ffffff'); s.material.rotation = i * 0.9; s.material.needsUpdate = true; });
S.smoke.forEach((s, i) => { s.material.map = smokeT; s.material.color.set('#ffffff'); s.material.rotation = i * 1.3; s.material.needsUpdate = true; });

// ---------- світло ----------
const hemi = new THREE.HemisphereLight('#7a8cc4', '#1a2140', 2.6); scene.add(hemi);
const key = new THREE.DirectionalLight('#a9bcff', 1.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9aaee6', 1.8); scene.add(fill, fill.target);
const pFire = new THREE.PointLight('#ff7a2a', 0, 0, 2); pFire.position.set(-1.75, 0.5, -0.45); scene.add(pFire);
const pCandle = new THREE.PointLight('#ffb45a', 0, 0, 2); scene.add(pCandle);
const pWin = new THREE.PointLight('#ffb46a', 0, 0, 2); pWin.position.set(-0.9, 1.7, 1.0); scene.add(pWin);
const pLant = new THREE.PointLight('#ffae4a', 0, 0, 2); pLant.position.set(-3.6, 2.5, 3.5); scene.add(pLant);
const pFace = new THREE.PointLight('#ffd2a0', 0, 1.4, 1.2); scene.add(pFace);
const pLamp = new THREE.PointLight('#ffb45a', 0, 0, 2); pLamp.position.copy(R(0.2, 0.95, -1.05)); scene.add(pLamp);
const C = (h) => new THREE.Color(h);
const P = {   // пресети світла (§5): числа й кольори лінійно змішуються для «таймлапсу»
  nightExt: { hs: C('#7a8cc4'), hg: C('#1a2140'), hi: 2.6, kc: C('#a9bcff'), ki: 1.3, kd: V(-0.5, 0.75, 0.45), fc: C('#9aaee6'), fi: 1.6, fire: 0.8, win: 5, lant: 4, exp: 1.2, day: 0 },
  dayInt: { hs: C('#fff1dc'), hg: C('#7a5a44'), hi: 1.7, kc: C('#ffe2b0'), ki: 2.8, kd: V(-0.35, 0.62, 0.7), fc: C('#ffd9a8'), fi: 0.35, fire: 0.25, win: 0, lant: 0, exp: 1.0, day: 1 },
  nightInt: { hs: C('#5a6ca8'), hg: C('#1c1620'), hi: 1.3, kc: C('#9fb4ff'), ki: 1.8, kd: V(-0.3, 0.55, 0.78), fc: C('#9aaee6'), fi: 0.25, fire: 0.9, win: 0, lant: 0, exp: 1.3, day: 0 },
  morning: { hs: C('#ffe3c2'), hg: C('#6a4a3c'), hi: 1.6, kc: C('#ffc890'), ki: 2.6, kd: V(-0.45, 0.42, 0.78), fc: C('#ffd0a0'), fi: 0.3, fire: 0.4, win: 0, lant: 0, exp: 1.02, day: 0.85 },
  space: { hs: C('#6a7aa8'), hg: C('#0a0c18'), hi: 1.2, kc: C('#fff4e0'), ki: 3.2, kd: V(0.35, 0.75, 0.1), fc: C('#5a7ad0'), fi: 0.4, fire: 0, win: 0, lant: 0, exp: 1.1, day: 0 },
  room: { hs: C('#4a5c98'), hg: C('#1a1622'), hi: 1.6, kc: C('#9fb4ff'), ki: 1.2, kd: V(0.2, 0.5, -0.85), fc: C('#9aaee6'), fi: 0.3, fire: 0, win: 0, lant: 0, exp: 1.25, day: 0 },
};
function applyLight(a, b = a, m = 0) {
  const L = {}; for (const k in a) L[k] = a[k].isColor ? a[k].clone().lerp(b[k], m) : a[k].isVector3 ? a[k].clone().lerp(b[k], m).normalize() : lerp(a[k], b[k], m);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
  key.color.copy(L.kc); key.intensity = L.ki; fill.color.copy(L.fc); fill.intensity = L.fi;
  pFire.intensity = L.fire; pWin.intensity = L.win; pLant.intensity = L.lant;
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
actor('father', fatherSpec, 1.0, '#7a5634');
actor('d1', d1Spec, 0.9, '#3f6db3'); actor('d2', d2Spec, 0.9, '#3e8a5a'); actor('d3', d3Spec, 0.9, '#b8456a');
actor('s1', suitorSpec('#3b5a8a', '#5a7ab0', '#e8463a'), 1.02, '#3b5a8a');
actor('s2', suitorSpec('#6a3b7a', '#8f5aa0', '#f4c430'), 1.0, '#6a3b7a');
actor('s3', suitorSpec('#2e6a4a', '#4a8f6a', '#ffffff'), 0.98, '#2e6a4a');
actor('nick', nicholasSpec, 1.0, '#7a1f2b');
actor('n1', neighborSpec('#c0392b', null), 0.85); actor('n2', neighborSpec('#3f6db3', '#d9d4cc'), 0.85); actor('n3', neighborSpec('#e0a33a', null), 0.85);
actor('kid', kidSpec, 0.5);
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4): [час, вираз, сила]; погляд [час, [x,y]]; кліпання
const TR = {
  nickA: { expr: [[0, 'smug', 0], [0.9, 'focus', 0.6], [1.9, 'happy', 0.7], [3.3, 'shock', 0.8]], look: [[0, [-0.6, 0]], [2.0, [-0.5, -0.2]], [3.3, [0.8, 0]]], blinks: [0.4] },
  father: { expr: [[0, 'worried', 0], [6.6, 'smile', 0.6], [8.7, 'sad', 0.5], [29.3, 'focus', 0.7], [31.7, 'squint', 0.6], [34.1, 'worried', 0.4], [35.0, 'sleep', 0.3],
    [39.55, 'shock', 1], [40.9, 'shock', 0.6], [42.5, 'focus', 0.5], [46.1, 'shout', 1], [48.3, 'happy', 0.7]],
    look: [[0, [0, 0]], [6.6, [0.4, 0]], [8.7, [0.3, 0.6]], [29.3, [-0.9, 0]], [31.7, [-0.6, -0.2]], [34.1, [0, 0]], [39.55, [-0.5, -0.3]], [41.0, [-0.9, 0]], [46.1, [0.3, -0.5]]], blinks: [5.2, 9.8, 30.6, 33.0] },
  d1: { expr: [[0, 'smile', 0], [7.35, 'happy', 0.7], [8.7, 'sad', 0.5], [10.1, 'worried', 0.4], [22.4, 'happy', 0.8], [23.1, 'proud', 0.9]], look: [[0, [0, 0]], [8.7, [0, 0.6]], [10.4, [0.9, 0.3]], [22.4, [-0.3, 0]]], blinks: [9.3, 11.7, 22.9] },
  d2: { expr: [[0, 'smile', 0], [7.45, 'happy', 0.7], [8.8, 'sad', 0.5], [10.15, 'worried', 0.4], [26.6, 'happy', 0.8], [27.9, 'proud', 0.9]], look: [[0, [0, 0]], [8.8, [0.2, 0.6]], [10.5, [0.9, 0.3]], [26.6, [-0.3, 0]]], blinks: [9.6, 12.1, 27.3] },
  d3: { expr: [[0, 'smile', 0], [7.55, 'happy', 0.7], [8.85, 'sad', 0.5], [10.2, 'worried', 0.4], [12.3, 'shock', 0.6]], look: [[0, [0, 0]], [8.85, [-0.2, 0.6]], [10.6, [0.7, 0.5]]], blinks: [10.0] },
  s1: { expr: [[0, 'smug', 0], [13.5, 'squint', 0.5], [14.3, 'shock', 0.6], [15.0, 'smile', 0.4]], look: [[0, [0, 0.7]], [15.0, [0, 0]]], blinks: [14.0] },
  s2: { expr: [[0, 'smug', 0], [13.6, 'focus', 0.5], [14.4, 'sad', 0.6], [15.05, 'smile', 0.4]], look: [[0, [0.2, 0.7]], [15.05, [0, 0]]], blinks: [14.7] },
  s3: { expr: [[0, 'proud', 0], [13.7, 'squint', 0.5], [14.5, 'worried', 0.6], [15.1, 'smile', 0.4]], look: [[0, [-0.3, 0.7]], [15.1, [0, 0]]], blinks: [13.9] },
  nick: { expr: [[0, 'shock', 0], [42.5, 'smile', 0.6], [43.9, 'worried', 0.4], [44.6, 'shush', 0.9], [46.2, 'worried', 0.7], [47.0, 'shock', 0.5], [48.3, 'sad', 0.5]],
    look: [[0, [0.6, 0]], [42.5, [0, 0]], [46.2, [0.8, 0]]], blinks: [43.4, 45.6, 47.6] },
  kid: { expr: [[0, 'sleep', 0], [57.75, 'wink', 0.8], [58.7, 'smug', 0.6]], look: [[0, [0, 0]], [57.75, [0.3, 0]]], blinks: [] },
  nb: { expr: [[0, 'sleep', 0], [48.6, 'shock', 0.8], [49.4, 'happy', 0.6]], look: [[0, [0, 0]]], blinks: [] },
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

// ---------- реквізит ----------
const pouch = makePouch(); scene.add(pouch);
const pouch2 = makePouch(); scene.add(pouch2);
const bar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.05), new THREE.MeshStandardMaterial({ color: '#4e331c', roughness: 0.8 })); bar.castShadow = true;
const barPiv = new THREE.Group(); barPiv.position.set(-1.62, 1.45, 2.2 - 0.17); barPiv.add(bar); bar.position.x = 0.45; scene.add(barPiv);
function arc(p0, p1, h, u) { const p = p0.clone().lerp(p1, u); p.y += 4 * h * u * (1 - u); return p; }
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
const UAdir = S.UA.clone().normalize();
const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, color: new THREE.Color(6, 4.6, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); scene.add(flare);

// ---------- дублі й камера (§13, §14) ----------
const STOCK = (i) => V(-2.03 + 0.45 * i, 1.4, -0.88);
const TAKES = {
  T1: { t0: 0, t1: 4.15, light: 'nightExt', ext: true, keys: [
    [0.00, V(1.9, 1.9, 10.6), V(-0.3, 1.75, 2.6), 56, 0.15], [1.6, V(1.55, 1.8, 9.6), V(-0.45, 1.65, 2.6), 55, 0.15],
    [3.2, V(0.6, 1.6, 7.0), V(-0.9, 1.5, 2.5), 52, 0.2], [4.45, V(-0.85, 1.5, 3.85), V(-1.22, 1.45, 1.4), 50, 0.35]] },
  T2: { t0: 4.15, t1: 13.0, light: 'dayInt', keys: [
    [3.85, V(-1.12, 1.52, 2.55), V(-1.3, 1.38, 0.2), 52, 0.3], [5.15, V(-1.0, 1.55, 1.8), V(-1.6, 1.25, -0.9), 55, 0.4],
    [6.85, V(-0.2, 1.5, 1.85), V(-0.48, 1.27, 0.5), 52, 0.6], [7.7, V(-0.25, 1.48, 1.95), V(0.42, 1.2, -0.1), 55, 0.45],
    [9.7, V(-0.1, 1.48, 1.85), V(0.45, 1.18, -0.12), 54, 0.45], [10.95, V(1.35, 1.38, 0.95), V(1.5, 0.72, -1.0), 54, 0.5],
    [12.2, V(1.3, 1.12, 0.32), V(1.55, 0.6, -0.98), 52, 0.6], [13.0, V(1.32, 1.05, 0.12), V(1.55, 0.66, -0.98), 52, 0.6]], end: 'free' },
  T3: { t0: 13.0, t1: 16.9, light: 'dayInt', keys: [
    [13.0, V(1.45, 1.74, 0.78), V(1.77, 1.04, -1.75), 54, 0.4], [16.9, V(1.42, 1.72, 0.6), V(1.77, 1.04, -1.75), 54, 0.4]], start: 'free', end: 'free' },
  T4: { t0: 16.9, t1: 23.85, light: 'nightInt', keys: [
    [16.9, V(-0.72, 1.36, 0.98), V(-1.6, 1.25, -0.9), 52, 0.45], [19.4, V(-0.88, 1.32, 0.62), V(-1.75, 1.25, -0.9), 52, 0.5],
    [21.2, V(-0.82, 1.33, 0.7), V(-1.7, 1.25, -0.88), 52, 0.5], [22.6, V(-0.45, 1.42, 1.05), V(-1.25, 1.22, -0.6), 54, 0.45], [24.1, V(-0.4, 1.43, 1.1), V(-1.25, 1.22, -0.6), 54, 0.45]], start: 'free' },
  T5: { t0: 23.85, t1: 28.45, light: 'nightInt', keys: [
    [23.6, V(-0.92, 0.98, 0.55), V(-1.55, 1.35, -0.9), 55, 0.5], [25.5, V(-0.98, 1.0, 0.42), V(-1.6, 1.36, -0.9), 55, 0.5],
    [26.7, V(-0.55, 1.42, 0.95), V(-1.15, 1.25, -0.5), 54, 0.45], [28.7, V(-0.5, 1.45, 1.02), V(-1.15, 1.25, -0.5), 54, 0.45]] },
  T6a: { t0: 28.45, t1: 35.75, light: 'nightInt', keys: [
    [28.2, V(-1.5, 1.25, -0.55), V(-0.85, 1.12, 1.4), 54, 0.4], [30.0, V(-1.38, 1.24, -0.12), V(-0.88, 1.06, 1.4), 50, 0.5],
    [32.2, V(-1.38, 1.27, -0.1), V(-0.95, 1.15, 1.5), 52, 0.5], [33.2, V(-1.42, 1.35, 0.02), V(-1.15, 1.35, 2.0), 52, 0.5],
    [34.3, V(-1.32, 1.3, -0.05), V(-0.6, 1.3, 1.8), 52, 0.4], [35.35, V(-1.35, 1.22, -0.08), V(-0.86, 1.04, 1.4), 52, 0.5],
    [35.75, V(-1.35, 1.22, -0.08), V(-2.4, 1.15, 0.2), 54, 0.3]], end: 'free' },
  T6b: { t0: 35.75, t1: 40.3, light: 'nightInt', keys: [
    [35.75, V(-0.55, 1.05, 0.28), V(-0.6, 1.2, -1.5), 54, 0.3], [36.1, V(-0.62, 1.1, 0.3), V(-1.82, 1.42, -1.1), 56, 0.5],
    [38.4, V(-0.66, 1.08, 0.22), V(-1.72, 1.38, -1.1), 55, 0.5], [39.5, V(-0.58, 1.08, 0.24), V(-1.4, 1.35, -0.95), 52, 0.5], [40.3, V(-0.5, 1.1, 0.3), V(-1.2, 1.3, -0.8), 54, 0.4]], start: 'free', end: 'free' },
  T7: { t0: 40.3, t1: 51.0, light: 'nightExt', ext: true, keys: [
    [40.3, V(2.4, 1.38, 5.6), V(1.0, 1.2, 2.3), 52, 0.25], [41.4, V(1.9, 1.4, 5.9), V(0.6, 1.25, 3.6), 52, 0.3],
    [42.6, V(0.38, 1.46, 5.85), V(-0.45, 1.32, 4.6), 48, 0.45], [45.6, V(0.32, 1.45, 5.75), V(-0.45, 1.32, 4.6), 48, 0.45],
    [46.9, V(1.25, 1.55, 7.3), V(0.1, 1.3, 4.2), 52, 0.3], [47.7, V(1.0, 1.6, 7.5), V(-0.4, 1.4, 4.0), 52, 0.3], [48.6, V(-2.9, 2.05, 6.0), V(-6.3, 1.85, 2.2), 52, 0.2],
    [49.7, V(-1.8, 6.8, 7.0), V(-0.5, 0.8, -9.0), 58, 0.0], [50.55, V(-1.4, 9.5, 9.5), V(0.0, 2.0, -12.0), 58, 0.0], [51.0, V(-1.3, 10.0, 10.0), V(0.0, 30, -14), 60, 0.0]], end: 'free' },
  T8: { t0: 51.0, t1: 52.5, light: 'space', far: true, keys: [] },
  T9: { t0: 52.5, t1: 60.5, light: 'room', far: true, keys: [
    [52.5, R(0.12, 0.74, -0.98), R(0.26, 0.66, -1.38), 50, 1.2], [52.95, R(0.3, 0.78, -0.84), R(0.48, 0.6, -1.32), 48, 0.8],
    [54.25, R(0.02, 0.98, -0.45), R(-0.36, 0.72, -1.15), 50, 0.7], [55.6, R(-0.08, 0.98, -0.5), R(-0.38, 0.72, -1.16), 50, 0.7],
    [56.6, R(0.32, 1.12, -0.55), R(-0.02, 0.86, -1.55), 48, 0.7], [57.5, R(-0.55, 0.98, -0.62), R(-0.6, 0.78, -1.25), 46, 0.7],
    [58.9, R(-0.55, 1.0, -0.55), R(-0.6, 0.78, -1.25), 46, 0.7], [60.0, R(-0.1, 1.3, 1.0), R(0.0, 0.78, -1.6), 58, 0.3], [60.7, R(-0.1, 1.32, 1.1), R(0.0, 0.78, -1.6), 58, 0.3]] },
};
// глобус: ключі від напряму на Україну
{ const G0 = S.globeC, side = V(0, 1, 0).cross(UAdir).normalize(), A = UAdir.clone().applyAxisAngle(V(0, 1, 0), -0.75).add(V(0, 0.25, 0)).normalize();
  const B = UAdir.clone().applyAxisAngle(V(0, 1, 0), -0.2).normalize(), uaW = S.UA.clone().add(G0);
  TAKES.T8.keys = [[51.0, G0.clone().addScaledVector(A, 34), G0.clone(), 50, 0], [51.8, G0.clone().addScaledVector(B, 25), G0.clone().lerp(uaW, 0.5), 48, 0],
    [52.5, G0.clone().addScaledVector(UAdir, 10.25), uaW.clone(), 46, 0]]; TAKES.T8.start = 'free'; TAKES.T8.end = 'free'; void side; }
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6a', 'T6b', 'T7', 'T8', 'T9'];
const DISS = [[4.15, 0.5, 'T1', 'T2'], [23.85, 0.5, 'T4', 'T5'], [28.45, 0.5, 'T5', 'T6a']];   // три «часові» розчинення (§14.3)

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
const doorOpen = (t) => { const u = clamp((t - 40.38) / 0.28, 0, 1); return -1.75 * (1 - Math.pow(1 - u, 3)) - (t > 40.66 ? 0.12 * Math.exp(-(t - 40.66) * 6) * Math.sin((t - 40.66) * 22) : 0); };
function stockingJolt(i, t, tl) {
  const s = S.stockings[i], d = t - tl;
  s.rotation.z = d > 0 ? 0.35 * Math.exp(-d * 4) * Math.sin(d * 16) : 0;
  s.scale.setScalar(d > 0 ? 1.08 + 0.12 * Math.exp(-d * 6) : 1);
}
function update(t, id) {
  const T = TAKES[id];
  hideAll(); pouch.visible = false; pouch2.visible = false; flare.visible = false; S.moth.visible = false;
  for (const s of S.soot) s.material.opacity = 0;
  for (let i = 0; i < 3; i++) { S.stockings[i].rotation.z = 0; S.stockings[i].scale.setScalar(1); }
  S.chestLid.rotation.x = 0; S.door.rotation.y = 0; S.shutters.forEach(([p, s]) => (p.rotation.y = -s * 0.92 * Math.PI)); barPiv.rotation.z = -1.45;
  S.candle.position.set(-0.4, 0.795, 0.25); pCandle.intensity = 0; S.flame.visible = true;
  S.cat.position.y = 1.15; S.catBody.scale.set(1.3, 0.7, 1); S.catTail.rotation.z = 0.2 * Math.sin(t * 2);
  for (let i = 0; i < 3; i++) S.stockings[i].position.y = 1.55;
  { const night3 = id === 'T6a' || id === 'T6b', mins = night3 ? 57 + 3 * clamp((t - 28.45) / (34.17 - 28.45), 0, 1) + Math.max(0, t - 34.17) / 60 : id === 'T4' || id === 'T5' ? 22 * 60 + t : 10 * 60 + 10 + t / 60;
    const hh = night3 ? 11 + mins / 60 : mins / 60;
    S.clock.min.rotation.z = -mins / 60 * Math.PI * 2; S.clock.hour.rotation.z = -hh / 12 * Math.PI * 2; S.clock.pend.rotation.z = 0.25 * Math.sin(t * Math.PI * 2);
    S.lampada.material.emissiveIntensity = 2 + 0.4 * Math.sin(t * 7); }
  S.treeLights.forEach((b, i) => (b.material.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7))));
  for (const w of S.winLights) w.mat.emissiveIntensity = w.near ? 0 : 1.6;

  // камера
  const c = camAt(T, t);
  const hand = V(0.004 * Math.sin(2.1 * t) + 0.003 * Math.sin(3.7 * t + 1), 0.004 * Math.sin(1.7 * t + 2), 0.003 * Math.sin(2.9 * t));
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = T.far ? 1500 : 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.rotateZ(THREE.MathUtils.degToRad(0.6 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = T.ext ? FOG : null;
  updSnow(t, camera.position, !!T.ext);
  grade.uniforms.flash.value = 0; grade.uniforms.warm.value = 0;

  // світло
  let L;
  if (id === 'T4') L = applyLight(P.nightInt, P.morning, ss(20.5, 21.5, t));
  else if (id === 'T5') L = applyLight(P.nightInt, P.morning, ss(25.6, 26.3, t));
  else L = applyLight(P[T.light]);
  aimKey(L, id === 'T9' ? S.roomC : id === 'T8' ? S.globeC : V(-0.4, 0.5, 0));
  key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  const flick = 1 + 0.12 * Math.sin(17 * t) * Math.sin(5.3 * t + 1) + 0.05 * Math.sin(41 * t);
  pFire.intensity *= flick; S.ember.material.emissiveIntensity = 1.0 + 0.8 * (L.fire / 0.9) * flick; S.ovenMouth.material.emissiveIntensity = 0.12 * L.fire * flick / 0.9;
  S.lantern.material.emissiveIntensity = T.ext ? 4 : 0.5;
  // дим із димаря
  S.smoke.forEach((s, i) => { const u = ((t * 0.18 + i / 10) % 1); s.position.copy(S.chimneyTop).add(V(0.4 * u + 0.08 * Math.sin(t + i), u * 3.2, -0.2 * u)); s.scale.setScalar(0.35 + 1.1 * u); s.material.opacity = T.ext ? 0.85 * Math.sin(Math.PI * u) : 0; });

  if (id === 'T1') {
    pWin.intensity = 5;
    // Миколай кидає мішечок у вікно й тікає
    const run = ss(3.35, 4.2, t), throwK = ss(0.55, 0.92, t) - ss(0.98, 1.3, t);
    const np = V(lerp(0.45, 3.6, run), 0, lerp(4.4, 5.2, run));
    const wind = V(0.3 + 0.12 * throwK, 1.55 + 0.25 * throwK, -0.05);
        place(actors.nick, { pos: np, tr: TR.nickA, opts: { hood: true }, flip: t > 3.42 ? -1 : 1 + (t > 3.3 ? -2 * ss(3.3, 3.42, t) : 0), lean: -0.12 * throwK + (t > 3.4 ? -0.15 : 0),
      handR: t < 1.05 ? wind : wind.clone().lerp(V(-0.12, 1.32, 0.22), ss(1.05, 1.2, t)).lerp(RHAND, ss(2.4, 3.0, t)), handL: LHAND, bob: walkBob(t, t > 3.4) }, t);
    if (t < 1.05) { const h = actors.nick.armR.hand.position; pouch.visible = true; pouch.position.copy(h).add(V(0, 0.08, 0)); }
    else if (t < 2.25) { const u = (t - 1.05) / 1.2; const h0 = actors.nick.pivot.localToWorld(V(0.42, 1.88, 0.0)), h1 = V(-1.22, 1.5, 1.8); pouch.visible = true; pouch.position.copy(arc(h0, h1, 0.55, u)); pouch.rotation.set(u * 6, u * 3, 0); }
  }
  if (id === 'T2') {
    const lid = 0.35 * ss(12.18, 12.3, t) + 0.65 * ss(12.3, 12.55, t); S.chestLid.rotation.x = -1.95 * lid - (t > 12.55 ? 0.08 * Math.exp(-(t - 12.55) * 7) * Math.sin((t - 12.55) * 20) : 0);
    place(actors.father, { pos: V(-0.48, 0, 0.5), tr: TR.father, handR: t > 6.6 && t < 8.6 ? V(0.34, 1.12, 0.1) : RHAND }, t);
    const dP = [V(0.0, 0, -0.05), V(0.42, 0, -0.28), V(0.84, 0, -0.08)];
    const w3 = path([[11.25, 0.84, -0.08], [11.95, 1.0, -0.47]], t); dP[2] = V(w3[0], 0, w3[1]);
    const edge = S.chestLid.localToWorld(V(0, 0.07, 0.6)), grab = ss(11.95, 12.22, t) * (1 - ss(12.42, 12.6, t));
    ['d1', 'd2', 'd3'].forEach((n, i) => { const sad = ss(8.7, 9.1, t); const a = actors[n];
      const o = { pos: dP[i], tr: TR[n], lean: (i - 1) * 0.04 - sad * 0.03, sy: 1 - 0.03 * sad, bob: i === 2 ? walkBob(t, !!w3[2]) : 0,
        handR: t > 7.4 && t < 8.6 && i === 1 ? V(0.3, 1.2, 0.08) : V(0.16, 0.82, 0.08), handL: V(-0.16, 0.82, 0.08) };
      if (i === 2 && grab > 0) { a.group.position.copy(o.pos); a.group.updateMatrixWorld(true); o.handRW = a.pivot.localToWorld(V(0.16, 0.82, 0.08)).lerp(edge, grab); o.lean = 0.08 * grab; }
      if (i === 2 && t > 12.42) o.handL = V(-0.22, 1.25, 0.1);
      place(a, o, t); });
    if (t > 12.4) {   // міль вилітає зі скрині прямо в об'єктив
      S.moth.visible = true; const u = clamp((t - 12.4) / 0.62, 0, 1);
      const p0 = V(1.6, 0.6, -1.0), fwd = V(0, 0, -1).applyQuaternion(camera.quaternion), p1 = camera.position.clone().addScaledVector(fwd, 0.07);
      S.moth.position.copy(p0.clone().lerp(p1, u * u * (3 - 2 * u))).add(V(0.06 * Math.sin(t * 40), 0.05 * Math.sin(t * 31), 0));
      S.moth.scale.set(0.11 * (1 + 0.25 * Math.sin(t * 60)), 0.11, 1);
    }
  }
  if (id === 'T3') {
    S.chestLid.rotation.x = -1.95 - 0.35 * ss(13.0, 13.4, t);
    if (t < 13.6) { S.moth.visible = true; const u = (t - 13.0) / 0.6; const fwd = V(0, 0, -1).applyQuaternion(camera.quaternion);
      S.moth.position.copy(camera.position).addScaledVector(fwd, 0.08 + u * 1.2).add(V(0.4 * u, 0.5 * u, 0)); S.moth.scale.set(0.11 * (1 + 0.25 * Math.sin(t * 60)), 0.11, 1); }
    const base = [V(1.34, 0, -1.9), V(1.77, 0, -1.77), V(2.2, 0, -1.63)];
    ['s1', 's2', 's3'].forEach((n, i) => {
      const peek = ss(13.3 + i * 0.12, 13.7 + i * 0.12, t), bow = ss(14.95, 15.2, t) - ss(15.55, 15.85, t);
      const turn = ss(15.95 + i * 0.08, 16.15 + i * 0.08, t);
      let p = base[i], walking = false;
      const routes = [[[16.1, 1.34, -1.9], [16.3, 0.82, -1.93], [16.52, 0.78, -1.15], [16.7, 0.82, -0.5], [16.9, 1.15, 0.08], [17.2, 1.8, 0.4]],
        [[16.3, 1.77, -1.77], [16.6, 0.84, -1.93], [16.9, 0.79, -1.2], [17.2, 0.8, -0.4]], [[16.5, 2.2, -1.63], [16.9, 1.5, -1.92], [17.2, 0.85, -1.93]]];
      const w = path(routes[i], t); p = V(w[0], 0, w[1]); walking = !!w[2];
      const off = [-0.42, 0, 0.42][i], hold = peek * (1 - ss(15.85 + i * 0.08, 16.0 + i * 0.08, t));
      const o = { pos: p, tr: TR[n], tiltX: 0.22 * peek * (1 - turn) + 0.26 * bow, flip: 1 - 2 * turn, bob: walkBob(t + i * 0.2, walking), handR: RHAND, handL: LHAND };
      if (hold > 0.02) { const a = actors[n]; a.group.position.copy(p); a.group.updateMatrixWorld(true);
        o.handRW = a.pivot.localToWorld(RHAND.clone()).lerp(S.chest.localToWorld(V(off + 0.13, 0.6, -0.31)), hold);
        o.handLW = a.pivot.localToWorld(LHAND.clone()).lerp(S.chest.localToWorld(V(off - 0.13, 0.6, -0.31)), hold); }
      if (bow > 0.3 && i === 1) { o.handRW = null; o.handR = V(0.18, 1.62, 0.12); }
      place(actors[n], o, t);
    });
  }
  if (id === 'T4' || id === 'T5') {
    const n = id === 'T4' ? 0 : 1, tl = id === 'T4' ? 19.42 : 25.2, ts0 = id === 'T4' ? 17.98 : 24.45;
    const night = 1 - (id === 'T4' ? ss(20.5, 21.5, t) : ss(25.6, 26.3, t));
    if (n === 1) { stockingJolt(0, 99, 0); S.stockings[0].scale.setScalar(1.08); }
    stockingJolt(n, t, tl);
    const sag = (i, tt) => { const d = t - tt; S.stockings[i].position.y = 1.55 - (d > 0 ? 0.035 + 0.03 * Math.exp(-d * 5) * Math.cos(d * 18) : 0); };
    sag(n, tl); if (n === 1) sag(0, 0);
    if (t >= ts0 && t < tl) { const u = (t - ts0) / (tl - ts0); pouch.visible = true; pouch.position.copy(arc(V(-1.2, 1.65, 2.3), STOCK(n).add(V(0, 0.08, 0)), 0.45, u * u * (3 - 2 * u) * 0.3 + u * 0.7)); pouch.rotation.set(u * 8, u * 4, 0); }
    S.flame.visible = false;
    const who = n === 0 ? 'd1' : 'd2', te = n === 0 ? 21.9 : 26.25;
    if (t > te) {
      const sx = STOCK(n).x + 0.5, w = path([[te, -0.15, -0.05], [te + 0.55, sx, -0.42]], t);
      const reach = ss(te + 0.5, te + 0.7, t), lift = ss(te + 0.78, te + 1.05, t), a = actors[who], pos = V(w[0], 0, w[1]);
      a.group.position.copy(pos); a.group.updateMatrixWorld(true);
      const top = STOCK(n).add(V(0.03, 0.02, 0.06)), rest = a.pivot.localToWorld(V(0.2, 0.82, 0.08)), up = a.pivot.localToWorld(V(0.24, 1.38, 0.14));
      const hR = rest.clone().lerp(top, reach * (1 - lift)).lerp(up, lift);
      place(a, { pos, tr: TR[who], opts: { wreath: true }, bob: walkBob(t, !!w[2]), lean: 0.06 * reach * (1 - lift), handRW: hR, handL: V(-0.18, lerp(0.82, 1.1, lift), 0.1) }, t);
      if (reach > 0.95 || lift > 0) { pouch2.visible = true; pouch2.position.copy(a.armR.hand.position).add(V(0, 0.08 - 0.06 * (1 - lift), 0)); pouch2.rotation.set(0, 0, 0); }
      S.stockings[n].position.y = 1.55 - 0.035 * (1 - lift);
    }
    void night;
  }
  if (id === 'T6a' || id === 'T6b') {
    S.stockings[0].scale.setScalar(1.08); S.stockings[1].scale.setScalar(1.08); S.stockings[0].position.y = S.stockings[1].position.y = 1.515;
    const shL = id === 'T6b' ? 1 : ss(32.72, 32.95, t), shR = id === 'T6b' ? 1 : ss(32.95, 33.14, t);
    S.shutters.forEach(([p, s]) => { const sh = s < 0 ? shL : shR, te = s < 0 ? 32.95 : 33.14; p.rotation.y = -s * 0.92 * Math.PI * (1 - sh) + (sh > 0.99 && t < te + 0.4 ? s * 0.06 * Math.exp(-(t - te) * 10) * Math.sin((t - te) * 30) : 0); });
    const bd = ss(33.16, 33.3, t); barPiv.rotation.z = -1.45 * (1 - bd) + (bd > 0.99 ? 0.05 * Math.exp(-(t - 33.3) * 9) * Math.sin((t - 33.3) * 35) : 0);
  }
  if (id === 'T6a') {
    const doze = ss(35.0, 35.4, t), a = actors.father;
    const up = ss(32.1, 32.3, t) * (1 - ss(33.75, 34.0, t));
    const w = path([[32.3, -0.88, 1.42], [32.62, -1.2, 1.78], [33.42, -1.2, 1.78], [33.75, -0.88, 1.42]], t);
    const back = ss(32.28, 32.4, t) * (1 - ss(33.36, 33.48, t));
    const fp = V(w[0], -0.32 * (1 - up), w[1]); a.group.position.copy(fp); a.group.updateMatrixWorld(true);
    const o = { pos: fp, tr: TR.father, sit: up < 0.5, lean: 0.1 * doze, tiltX: 0.12 * doze, flip: 1 - 2 * back, bob: walkBob(t, !!w[2] && up > 0.9), handR: V(0.12, 0.98, 0.16), handL: V(-0.2, 0.86, 0.12) };
    if (t > 32.55 && t < 33.4) {
      const [pl] = S.shutters[0], [pr] = S.shutters[1], ww = 0.8;
      const eL = pl.localToWorld(V(ww / 2, 0, -0.04)), eR = pr.localToWorld(V(-ww / 2, 0, -0.04)), eB = barPiv.localToWorld(V(0.85, 0, -0.03));
      const tgt = t < 32.95 ? eL : t < 33.15 ? eR : eB, rest = a.pivot.localToWorld(V(-0.2, 0.86, 0.12)), k = ss(32.55, 32.7, t) * (1 - ss(33.3, 33.4, t));
      o.handLW = rest.lerp(tgt, k); o.arms = true;
    }
    place(a, o, t);
    // свічка в руці
    S.candle.position.copy(actors.father.armR.hand.position).add(V(0, -0.02, 0)); S.table.worldToLocal(S.candle.position);
    pCandle.position.copy(actors.father.armR.hand.position).add(V(0.15, 0.3, 0.25)); pCandle.intensity = 0.35 * (1 + 0.08 * Math.sin(23 * t) * Math.sin(7 * t));
  }
  if (id === 'T6b') {
    stockingJolt(2, t, 39.3);
    // сажа й дзенькіт у димарі
    S.soot.forEach((s, i) => { const d = t - 37.1 - i * 0.015; if (d < 0) return; const a = i * 2.4; s.position.set(-1.6 + Math.cos(a) * 0.45 * Math.sqrt(d), 1.6 - 0.15 * d + Math.sin(a * 1.3) * 0.22 * Math.sqrt(d), -0.5 + Math.sin(a) * 0.12 * Math.sqrt(d)); s.scale.setScalar(0.12 + 0.32 * Math.sqrt(d)); s.material.opacity = Math.min(1, 3 * d) * clamp(1.6 - d * 0.75, 0, 1); });
    if (t > 38.45 && t < 39.3) {
      pouch.visible = true;
      if (t < 38.75) { const u = (t - 38.45) / 0.3; pouch.position.set(-1.6, lerp(2.15, 1.85, u * u), -0.72); }
      else { const u = (t - 38.75) / 0.55; pouch.position.copy(arc(V(-1.6, 1.85, -0.72), STOCK(2).add(V(0, 0.08, 0)), 0.18, u)); pouch.rotation.set(u * 7, 0, u * 3); }
    }
    const cj = t - 37.15; S.cat.position.y = 1.15 + (cj > 0 ? Math.max(0, 0.55 * Math.sin(Math.min(1, cj / 0.55) * Math.PI)) : 0);
    S.catBody.scale.set(1.3, cj > 0 && cj < 1.2 ? 1.05 : 0.7, 1); S.catTail.rotation.z = cj > 0 && cj < 1.5 ? 1.2 : 0.2 * Math.sin(t * 2);
    if (t > 39.45) {   // батько вскакує в кадр і кидається до дверей
      const w = path([[39.45, 0.25, 0.35], [39.7, -0.95, -0.38], [40.0, -0.95, -0.38], [40.32, -0.25, 0.62]], t);
      place(actors.father, { pos: V(w[0], 0, w[1]), tr: TR.father, bob: walkBob(t, t > 40.0), handR: V(0.34, 1.55, 0.1), handL: V(-0.34, 1.55, 0.1), lean: t > 40.0 ? 0.12 : 0 }, t);
    }
  }
  if (id === 'T7') {
    pWin.intensity = 4; pWin.position.set(0.9, 1.6, 1.4); S.door.rotation.y = doorOpen(t);
    S.stockings.forEach((s) => s.scale.setScalar(1.08));
    const fw = path([[40.55, 1.02, 1.6], [41.05, 1.0, 3.4], [41.5, 0.75, 3.85]], t);
    place(actors.father, { pos: V(fw[0], 0, fw[1]), tr: TR.father, bob: walkBob(t, !!fw[2]),
      handR: t > 46.0 && t < 48.2 ? V(0.36, 1.72, 0.1) : V(0.26, 0.86, 0.06), handL: t > 46.0 && t < 48.2 ? V(-0.36, 1.72, 0.1) : V(-0.26, 0.86, 0.06), lean: t > 46.1 && t < 48 ? 0.05 * Math.sin(t * 9) : 0 }, t);
    const shush = ss(44.5, 44.75, t) - ss(45.85, 46.1, t);
    place(actors.nick, { pos: V(-0.45, 0, 4.6), tr: TR.nick, opts: { soot: 1 - 0.5 * ss(43.95, 44.6, t) },
      handR: t > 43.55 && t < 44.3 ? V(0.05, 1.05 + 0.08 * Math.sin(t * 25), 0.18) : RHAND.clone().lerp(MOUTH.clone().add(V(0.02, -0.02, 0.1)), shush),
      handL: t > 46.2 && t < 48.2 ? V(-0.2, 1.48, 0.12) : t > 43.55 && t < 44.3 ? V(-0.06, 0.95 - 0.08 * Math.sin(t * 25), 0.18) : LHAND, lean: t > 46.2 && t < 48 ? -0.06 : 0 }, t);
    S.soot.forEach((s, i) => { const d = t - 43.95 - i * 0.02; if (d < 0) return; const a = i * 2.4; s.position.set(-0.45 + Math.cos(a) * 0.3 * Math.sqrt(d), 1.0 + Math.sin(a * 1.7) * 0.35 + 0.2 * d, 4.6 + Math.sin(a) * 0.2); s.scale.setScalar(0.1 + 0.3 * Math.sqrt(d)); s.material.opacity = Math.min(1, 3 * d) * clamp(1.4 - d * 0.9, 0, 1); });
    // сусіди: вікна засвічуються, голови в нічних ковпаках
    const near = S.neighborWins.filter((w) => Math.abs(w.group.rotation.y) < 0.01);
    near.forEach((w, i) => { w.mat.emissiveIntensity = 2.2 * ss(48.38 + i * 0.12, 48.5 + i * 0.12, t); });
    S.winLights.forEach((w) => { if (!w.near) w.mat.emissiveIntensity = 1.6 * ss(49.5 + (w.dist - 15) / 140 * 1.1, 49.65 + (w.dist - 15) / 140 * 1.1, t) + 0.0; });
    ['n1', 'n2', 'n3'].forEach((n, i) => {
      const w = near[[0, 1, 2][i]]; if (!w || t < 48.4 + i * 0.12) return;
      const wp = w.mesh.getWorldPosition(V(0, 0, 0)), pop = ss(48.45 + i * 0.15, 48.7 + i * 0.15, t);
      place(actors[n], { pos: V(wp.x, wp.y - HEAD_Y * 0.85 - 0.25 + 0.25 * pop, wp.z + 0.12), tr: TR.nb }, t);
    });
  }
  if (id !== 'T7') S.winLights.forEach((w) => { if (!w.near) w.mat.emissiveIntensity = id === 'T1' ? 0.0 : 0; });
  if (id === 'T8') {
    const sp = S.sparks.geometry.attributes.color, r = Math.max(0, (t - 51.75) * 18);
    for (let i = 0; i < S.sparkDist.length; i++) { const on = clamp((r - S.sparkDist[i]) / 1.5, 0, 1) * (i === 0 ? 1 : 1); sp.setXYZ(i, 2.4 * on, 1.7 * on, 0.5 * on); }
    sp.setXYZ(0, 3, 2.2, 0.8); sp.needsUpdate = true;
    flare.visible = true; flare.position.copy(S.UA).add(S.globeC); const fl = ss(52.15, 52.5, t); flare.scale.setScalar(0.8 + 0.6 * Math.sin(t * 9) ** 2 + 6 * fl);
    grade.uniforms.flash.value = 0.85 * ss(52.3, 52.5, t);
  }
  if (id === 'T9') {
    grade.uniforms.flash.value = 0.85 * (1 - ss(52.5, 52.75, t)); grade.uniforms.warm.value = 1;
    pLamp.intensity = 0.45; S.nightLamp.material.emissiveIntensity = 0.9;
    S.garland.forEach((b, i) => { b.material.emissiveIntensity = 1.5 + 1.5 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3)); });
    S.snow.forEach(([s, a, b, e]) => { const y = (b * 1.2 - t * (0.12 + 0.1 * e)) % 1.2; s.position.set(-0.3 + a * 1.2 + 0.03 * Math.sin(t + e * 6), 1.0 + (y < 0 ? y + 1.2 : y), -2.05 - e * 0.3); });
    const sh = 1 + 0.06 * Math.exp(-Math.max(0, t - 53.3) * 4) * Math.sin(Math.max(0, t - 53.3) * 25);
    S.gift.scale.setScalar(t > 53.3 ? sh : 1);
    const kp = R(-0.6, 0.09, -1.24);
    place(actors.kid, { pos: kp, tr: TR.kid, arms: false }, t);
  }
  if (id === 'T1' || id === 'T7') { /* зовнішні: жодних додаткових */ }
  pFace.intensity = 0;
}

// ---------- рендер: розчинення + розмиття руху ----------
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
  const pp = (n, v) => { const q = v.clone().project(camera); if (q.z < 1 && Math.abs(q.x) < 1.1) out[n] = [+((q.x + 1) / 2 * 100).toFixed(1), +((1 - q.y) / 2 * 100).toFixed(1), +camera.position.distanceTo(v).toFixed(2)]; };
  if (id === 'T9') { pp('cardText', S.cardMesh.localToWorld(V(0, -0.075, 0))); pp('calText', S.cal.localToWorld(V(0, 0, 0))); }
  out.cam = camera.position.toArray().map((x) => +x.toFixed(2)); return out;
};
const FOG = new THREE.FogExp2('#1b2440', 0.006);
S.table = S.candle.parent;
window.collide = (step = 0.1) => {
  const out = [], R0 = 0.13;
  for (let t = 0; t < END; t += step) {
    for (const [id] of layers(t)) { update(t, id);
      for (const k of ['father', 'd1', 'd2', 'd3', 's1', 's2', 's3', 'nick']) { const a = actors[k]; if (!a.group.visible) continue;
        const x = a.group.position.x, z = a.group.position.z, inside = Math.abs(x) < 2.6 && Math.abs(z) < 2.3;
        if (inside && (Math.abs(x) > 2.475 - R0 || (z < -2.075 + R0) || (z > 2.075 - R0 && !(x > 0.55 + R0 && x < 1.5 - R0)))) out.push([+t.toFixed(2), id, k, 'стіна', +x.toFixed(2), +z.toFixed(2)]);
        S.obst.forEach(([cx, cz, hx, hz, an, kind], j) => { if ((kind === 'in') !== inside) return; if (a.sit && j === S.stoolOb) return;
          const dx = x - cx, dz = z - cz, c = Math.cos(an), s = Math.sin(an), lx = dx * c + dz * s, lz = -dx * s + dz * c;
          const qx = Math.max(0, Math.abs(lx) - hx), qz = Math.max(0, Math.abs(lz) - hz); if (qx * qx + qz * qz < R0 * R0) out.push([+t.toFixed(2), id, k, 'об' + j, +x.toFixed(2), +z.toFixed(2)]); });
      } } }
  return out;
};
window.S = S; window.dbg = (t) => { update(t, takeAt(t)); return S.soot.slice(0, 3).map((s) => [s.visible, s.material.opacity.toFixed(2), s.position.toArray().map((v) => v.toFixed(2)), s.scale.x.toFixed(2), s.parent ? s.parent.type : null]); };
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG, snow, snowSeed, flare, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
