// «Зубна фея» (історія з коментарів, @АваЗеникс-к-2-9) — ≈61 с, 30 fps. 18 дублів (§14). Рушій — із «Мозку-сусіда».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, sonyaSpec, sonyaPjSpec, vikaSpec, olyaSpec, momWorkSpec, momRobeSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 61.4, NF = Math.round(END * FPS);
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
scene.updateMatrixWorld(true);

// ---------- світло (§5) ----------
const hemi = new THREE.HemisphereLight('#7080b8', '#2a2a44', 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight('#a9bcff', 1.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#8a9ad6', 0.2); scene.add(fill, fill.target);
const pt = (c, x, y, z) => { const l = new THREE.PointLight(c, 0, 0, 2); l.position.set(x, y, z); scene.add(l); return l; };
const pLamp = pt('#ffc880', S.LAMP.x, S.LAMP.y - 0.05, S.LAMP.z + 0.05), pFloor = pt('#ffc880', S.FLOOR.x + 0.1, S.FLOOR.y - 0.1, S.FLOOR.z + 0.2), pOff = pt('#ffd8a0', S.OFLAMP.x, S.OFLAMP.y, S.OFLAMP.z + 0.1);
const pLap = pt('#bcd8ff', 0, 0, 0), pFairy = pt('#ffe2a0', 0, 0, 0), pFace = pt('#9ab0ff', 0, 0, 0), pHall = pt('#ffe0a8', S.LV.position.x - 2.4, 1.6, -0.95);
const C = (h) => new THREE.Color(h);
const P = {
  day: { hs: C('#fff4e4'), hg: C('#8a7a60'), hi: 1.3, kc: C('#fff0d8'), ki: 2.8, kd: V(-0.85, 0.55, 0.25), fc: C('#ffeedd'), fi: 0.35, exp: 1.0, warm: 0.15, day: 1 },
  mem: { hs: C('#ffe8c8'), hg: C('#8a6a48'), hi: 1.25, kc: C('#ffd8a0'), ki: 2.6, kd: V(-0.85, 0.5, 0.25), fc: C('#ffe0c0'), fi: 0.3, exp: 1.05, warm: 1.0, day: 1 },
  memnight: { hs: C('#9088b8'), hg: C('#3a3048'), hi: 1.05, kc: C('#c8c0ff'), ki: 1.4, kd: V(-0.85, 0.45, 0.3), fc: C('#a89ac0'), fi: 0.3, exp: 1.5, warm: 0.9, day: 0 },
  night: { hs: C('#7080b8'), hg: C('#2e2e4a'), hi: 1.0, kc: C('#a9bcff'), ki: 1.4, kd: V(-0.85, 0.45, 0.3), fc: C('#8a9ad6'), fi: 0.3, exp: 1.5, warm: 0, day: 0 },
  office: { hs: C('#7080b8'), hg: C('#2e2e4a'), hi: 1.0, kc: C('#a9bcff'), ki: 1.2, kd: V(0.25, 0.5, -0.8), fc: C('#8a9ad6'), fi: 0.3, exp: 1.5, warm: 0, day: 0 },
  morning: { hs: C('#fff0dc'), hg: C('#8a6a50'), hi: 1.25, kc: C('#ffd9a8'), ki: 2.6, kd: V(-0.85, 0.5, 0.25), fc: C('#ffe0c0'), fi: 0.3, exp: 1.05, warm: 0.45, day: 1 },
  kitchen: { hs: C('#fff0dc'), hg: C('#8a6a50'), hi: 1.3, kc: C('#ffd9a8'), ki: 2.8, kd: V(0.25, 0.55, -0.8), fc: C('#ffe0c0'), fi: 0.35, exp: 1.05, warm: 0.45, day: 1 },
  card: { hs: C('#000000'), hg: C('#000000'), hi: 0, kc: C('#000000'), ki: 0, kd: V(0, 1, 0), fc: C('#000000'), fi: 0, exp: 1.0, warm: 0, day: 0 },
};
function applyLight(a) {
  hemi.color.copy(a.hs); hemi.groundColor.copy(a.hg); hemi.intensity = a.hi;
  key.color.copy(a.kc); key.intensity = a.ki; fill.color.copy(a.fc); fill.intensity = a.fi;
  renderer.toneMappingExposure = a.exp; S.sky.mat.uniforms.day.value = a.day; S.sky.stars.material.opacity = 1 - a.day; S.moon.forEach((o) => (o.visible = a.day < 0.5));
  return a;
}
function aimKey(L, tgt) { key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(L.kd.clone().normalize(), 20); fill.target.position.copy(tgt); }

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
const KID = 0.66, MOM = 0.95;
actor('sonya', sonyaSpec, KID, '#f8f6f0');
actor('sonyaPj', sonyaPjSpec, KID, '#e86a9a');
actor('vika', vikaSpec, KID, '#f8f6f0');
actor('olya', olyaSpec, KID, '#f8f6f0');
actor('momW', momWorkSpec, MOM, '#5a6270');
actor('momR', momRobeSpec, MOM, '#2a9a91');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4)
const TR = {
  sonya: { expr: [[0, 'worried', 0], [1.7, 'sad', 0.4], [4.0, 'focus', 0.5], [5.5, 'shout', 0.8], [6.7, 'proud', 0.5], [7.6, 'happy', 0.7]],
    look: [[0, [-0.7, 0]], [5.4, [-0.6, 0.1]], [7.5, [0, 0]]], blinks: [1.1, 3.0, 4.6, 9.6] },
  vika: { expr: [[0, 'happy', 0], [3.4, 'smug', 0.4], [5.6, 'shock', 0.6], [8.9, 'worried', 0.4]], look: [[0, [0.3, 0]], [2.0, [0.8, 0]]], blinks: [2.4, 6.8, 9.2] },
  olya: { expr: [[0, 'smug', 0], [0.9, 'happy', 0.5], [3.6, 'squint', 0.4], [5.7, 'shock', 0.6], [9.0, 'sad', 0.4]], look: [[0, [0.6, 0]], [3.0, [0.8, 0.1]]], blinks: [1.8, 4.9, 8.2] },
  sonyaPj: { expr: [[10.4, 'happy', 0], [12.6, 'proud', 0.5], [14.2, 'happy', 0.6], [16.0, 'sleep', 0], [21.2, 'happy', 0.4], [23.3, 'smile', 0.4], [26.6, 'focus', 0.4], [27.7, 'smile', 0.3], [28.6, 'sleep', 0.3],
    [40.35, 'squint', 0.4], [40.9, 'focus', 0.3], [42.35, 'shock', 0.9], [43.9, 'happy', 0.8], [45.6, 'shout', 0.6], [46.7, 'happy', 0.6], [48.4, 'proud', 0.4]],
    look: [[10.4, [0, -0.2]], [12.6, [0.3, 0.1]], [21.2, [0.5, -0.4]], [24.0, [0, 0]], [26.6, [-0.6, -0.5]], [40.4, [0, 0]], [41.6, [-0.3, -0.7]], [43.9, [0, -0.2]], [45.6, [0.8, -0.3]]],
    blinks: [11.6, 13.8, 15.3, 22.4, 25.2, 27.2, 41.3, 44.7, 47.6, 49.2] },
  momW: { expr: [[24.3, 'worried', 0], [25.4, 'focus', 0.3], [30.6, 'sad', 0], [33.2, 'sad', 0.3], [34.6, 'squint', 0.4], [35.1, 'sleep', 0.3]],
    look: [[24.3, [-0.3, 0.4]], [25.3, [0.4, 0.5]], [30.6, [0.4, -0.2]], [33.2, [0, 0.5]]], blinks: [24.9, 26.0, 31.4, 32.6, 33.8, 34.4] },
  momR: { expr: [[16.0, 'focus', 0], [18.3, 'smile', 0.4], [19.7, 'shush', 0.5], [20.5, 'smile', 0.4], [45.6, 'squint', 0], [46.5, 'smile', 0.4], [48.0, 'happy', 0.4],
    [49.7, 'smile', 0.3], [51.75, 'shock', 0.9], [53.2, 'worried', 0.5]],
    look: [[16.0, [-0.6, -0.4]], [19.7, [0.4, 0]], [45.6, [-0.8, -0.3]], [49.6, [-0.5, -0.3]], [51.8, [0, 0]], [53.2, [0.7, 0.5]]],
    blinks: [17.0, 20.9, 46.9, 48.9, 50.8, 54.6] },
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
  g.rotation.y = o.yaw !== undefined ? o.yaw : Math.atan2(camera.position.x - o.pos.x, camera.position.z - o.pos.z);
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
// лежати: картка нахилена назад навколо стегна (hip — світова точка стегна)
function lie(a, hip, th, o, t) {
  const h = 0.817 * a.scale, pos = hip.clone().sub(V(0, h * Math.cos(th), h * Math.sin(th)));
  place(a, Object.assign({ pos, yaw: 0, tiltX: th }, o), t);
}
const handW = (a, local) => { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); };

// ---------- ефекти: іскорка-фея, пил, Z-z-z ----------
const sparkle = new THREE.Group(); scene.add(sparkle); { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe6a0', emissiveIntensity: 6, metalness: 0.8, roughness: 0.2 });
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.006 + r() * 0.006), m); s.position.set((r() - 0.5) * 0.3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.12); sparkle.add(s); } }
const fairy = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, color: new THREE.Color(3.2, 2.7, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fairy.visible = false; scene.add(fairy);
const ZZ = []; { const zc = cv(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.font = '900 110px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = INK; x.strokeText('Z', 64, 68); x.fillStyle = '#ffffff'; x.fillText('Z', 64, 68); });
  const zt = new THREE.CanvasTexture(zc); zt.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: zt, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#c8d4ff', emissiveMap: zt, emissiveIntensity: 0.4, roughness: 1 })); m.visible = false; scene.add(m); ZZ.push(m); } }
// останній Points у сцені (його рухає brender.py) — казковий пил від вікна до подушки
const DUST_A = V(-1.75, 1.75, -0.45), DUST_B = V(-0.2, 0.72, -1.8);
const dustN = 260, dustPos = new Float32Array(dustN * 3), dustSeed = []; for (let i = 0; i < dustN; i++) dustSeed.push([Math.random(), Math.random(), Math.random(), Math.random()]);
const snowSeed = dustSeed, dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const snow = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.014, map: S.glow, color: '#ffe8b0', transparent: true, depthWrite: false, opacity: 0.8 })); snow.frustumCulled = false; scene.add(snow);
function updDust(t, on) {
  snow.visible = on; if (!on) return;
  for (let i = 0; i < dustN; i++) {
    const [a, b, d, e] = dustSeed[i], u = (a + t * 0.004 * (0.5 + e)) % 1;
    const p = DUST_A.clone().lerp(DUST_B, 0.08 + 0.85 * u), sp = 0.05 + 0.5 * u;
    dustPos[i * 3] = p.x + (b - 0.5) * sp * 1.4 + 0.02 * Math.sin(t * 0.7 + e * 9); dustPos[i * 3 + 1] = p.y + (d - 0.5) * sp + 0.02 * Math.sin(t * 0.5 + a * 9); dustPos[i * 3 + 2] = p.z;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

// ---------- годинники ----------
const CK = [[0, 1270], [21.2, 1270], [30.6, 1271], [38.0, 180], [40.0, 450], [END, 452]];
const ckx = S.clockCanvas.getContext('2d'); let ckKey = '';
function drawClock(t) {
  let m = CK[0][1]; for (let i = 0; i < CK.length - 1; i++) if (t >= CK[i][0] && t < CK[i + 1][0]) m = lerp(CK[i][1], CK[i + 1][1], (t - CK[i][0]) / (CK[i + 1][0] - CK[i][0]));
  if (t >= 38.0 && t < 40.0) m = 180; if (t >= 40.0) m = 450 + (t - 40) * 0.1;
  m = Math.floor(m) % 1440; const str = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), colon = Math.floor(t * 2) % 2 === 0;
  const k = str + colon; if (k === ckKey) return; ckKey = k;
  const x = ckx, w = 256, h = 112; x.fillStyle = '#120606'; x.fillRect(0, 0, w, h);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 86px Inter, sans-serif';
  x.fillStyle = '#2c0d0a'; x.fillText('88 88', w / 2, h / 2 + 4);
  x.fillStyle = '#ff5a40'; const [hh, mm] = str.split(':'); x.fillText(hh, w / 2 - 62, h / 2 + 4); x.fillText(mm, w / 2 + 62, h / 2 + 4); if (colon) { x.beginPath(); x.arc(w / 2, h / 2 - 14, 7, 0, 7); x.arc(w / 2, h / 2 + 20, 7, 0, 7); x.fill(); }
  S.clockTex.needsUpdate = true;
}
function wallClock(t) { const m = t < 40 ? 40 + (t - 30.6) * 1.2 : 7 * 60 + 45; S.clockM.rotation.z = -(m % 60) / 60 * Math.PI * 2; S.clockH.rotation.z = -((m / 60) % 12) / 12 * Math.PI * 2; }

// ---------- фінальна картка (canvas 720×1280, ≈10 кадр/с) ----------
const KC = S.cardCanvas, kx = KC.getContext('2d'), KW = KC.width, KH = KC.height; let cardKey = '';
let ksd = 21; const kr = () => ((ksd = (ksd * 16807) % 2147483647) / 2147483647);
const kstars = Array.from({ length: 70 }, () => [kr(), kr(), kr(), kr()]);
function star5(x, y, r, col) { kx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; kx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } kx.closePath(); kx.fillStyle = col; kx.fill(); }
function drawCard(t) {
  const q = Math.round(t * 10) / 10, k = String(q); if (k === cardKey) return; cardKey = k;
  const u = q - 56.6, ap = (a, d = 0.5) => ss(a, a + d, u);
  kx.setTransform(1, 0, 0, 1, 0, 0); kx.globalAlpha = 1;
  const g = kx.createLinearGradient(0, 0, 0, KH); g.addColorStop(0, '#26245e'); g.addColorStop(0.55, '#4a3484'); g.addColorStop(1, '#8a4a8e'); kx.fillStyle = g; kx.fillRect(0, 0, KW, KH);
  for (const [a, b, c, d] of kstars) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(q * (1 + 2 * c) + d * 9)); kx.globalAlpha = tw * 0.8; star5(a * KW, b * KH, 3 + 6 * c, '#fff6d8'); }
  kx.globalAlpha = 1;
  // зубчик із крильцями
  kx.save(); kx.translate(KW / 2, 290 + 8 * Math.sin(q * 2.2)); const s = 0.6 + 0.4 * ap(0.1, 0.6); kx.scale(s, s); kx.globalAlpha = ap(0.1, 0.4);
  const gl = kx.createRadialGradient(0, 0, 10, 0, 0, 190); gl.addColorStop(0, 'rgba(255,230,160,0.55)'); gl.addColorStop(1, 'rgba(255,230,160,0)'); kx.fillStyle = gl; kx.fillRect(-200, -200, 400, 400);
  for (const sx of [-1, 1]) { kx.save(); kx.scale(sx, 1); kx.rotate(-0.25 + 0.15 * Math.sin(q * 9)); kx.beginPath(); kx.ellipse(95, -40, 80, 42, -0.5, 0, 7); kx.fillStyle = 'rgba(200,235,255,0.85)'; kx.fill(); kx.lineWidth = 6; kx.strokeStyle = INK; kx.stroke(); kx.restore(); }
  kx.beginPath(); kx.moveTo(-70, -60); kx.quadraticCurveTo(-35, -95, 0, -70); kx.quadraticCurveTo(35, -95, 70, -60); kx.quadraticCurveTo(85, 10, 45, 95); kx.quadraticCurveTo(30, 110, 18, 60); kx.quadraticCurveTo(0, 30, -18, 60); kx.quadraticCurveTo(-30, 110, -45, 95); kx.quadraticCurveTo(-85, 10, -70, -60); kx.closePath();
  kx.fillStyle = '#fbfaf4'; kx.fill(); kx.lineWidth = 8; kx.strokeStyle = INK; kx.stroke();
  for (const sx of [-1, 1]) { kx.beginPath(); kx.arc(sx * 24, -20, 8, 0, 7); kx.fillStyle = INK; kx.fill(); }
  kx.beginPath(); kx.moveTo(-18, 10); kx.quadraticCurveTo(0, 26, 18, 10); kx.lineWidth = 6; kx.stroke(); kx.restore(); kx.globalAlpha = 1;
  // текст
  const txt = (s, y, size, col, a, stroke = 10) => { kx.globalAlpha = a; kx.font = `900 ${size}px Inter, sans-serif`; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.lineJoin = 'round'; kx.lineWidth = stroke; kx.strokeStyle = INK; kx.strokeText(s, KW / 2, y + 20 * (1 - a)); kx.fillStyle = col; kx.fillText(s, KW / 2, y + 20 * (1 - a)); kx.globalAlpha = 1; };
  txt('Історія', 500, 92, '#ffffff', ap(0.5)); txt('з коментарів', 600, 70, '#ffe8a0', ap(0.8));
  { const a = ap(1.2), w = 600, h = 96, y = 735; kx.globalAlpha = a; kx.beginPath(); kx.roundRect(KW / 2 - w / 2, y - h / 2, w, h, h / 2); kx.fillStyle = '#f4f0e6'; kx.fill(); kx.lineWidth = 7; kx.strokeStyle = INK; kx.stroke();
    kx.font = '900 50px Inter, sans-serif'; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.fillStyle = '#7a3aa0'; kx.fillText('@АваЗеникс-к-2-9', KW / 2, y + 3); kx.globalAlpha = 1; }
  txt('Дякуємо за історію!', 1150, 46, '#ffd0e4', ap(2.0), 8);
  S.cardTex.needsUpdate = true;
}

// ---------- дублі й камера (§13, §14) ----------
const SC_ = V(-0.2, 0.95, -1.5);                                          // голова Соні, коли сидить у ліжку
const TAKES = {
  T1: { t0: 0, t1: 4.4, light: 'day', aim: V(0, 0.8, 11), keys: [[-0.2, V(0.5, 1.22, 14.4), V(0.42, 0.86, 10.95), 46, 0.15], [4.6, V(0.48, 1.16, 13.9), V(0.42, 0.86, 10.95), 45, 0.15]] },
  T2: { t0: 4.4, t1: 10.4, light: 'day', aim: V(0, 0.8, 11), keys: [[4.2, V(0.72, 1.0, 12.45), V(0.95, 0.88, 11.3), 38, 0.35], [10.6, V(0.82, 0.95, 12.1), V(0.96, 0.88, 11.3), 36, 0.4]] },
  T3: { t0: 10.4, t1: 16.0, light: 'mem', aim: V(-0.2, 0.7, -1.2), keys: [[10.0, V(0.15, 1.3, -0.1), V(-0.15, 0.86, -1.5), 42, 0.3], [16.2, V(0.08, 1.2, -0.45), V(-0.16, 0.88, -1.5), 40, 0.3]] },
  T4: { t0: 16.0, t1: 21.2, light: 'memnight', aim: V(-0.2, 0.7, -1.2), keys: [[15.8, V(1.3, 1.72, 1.45), V(0.12, 0.88, -1.5), 46, 0.15], [21.6, V(1.15, 1.65, 1.1), V(0.1, 0.88, -1.55), 45, 0.15]] },
  T5: { t0: 21.2, t1: 24.3, light: 'eve', aim: V(-0.2, 0.7, -1.2), keys: [[20.8, V(-0.02, 1.06, -0.62), V(-0.17, 0.96, -1.5), 40, 0.35], [24.5, V(-0.06, 1.04, -0.8), V(-0.17, 0.97, -1.5), 38, 0.4]] },
  T6: { t0: 24.3, t1: 26.4, light: 'office', aim: V(16, 0.8, -1), keys: [[24.1, V(16.4, 1.28, 0.75), V(16.1, 0.98, -1.4), 42, 0.25], [26.6, V(16.32, 1.24, 0.5), V(16.1, 0.98, -1.4), 41, 0.25]] },
  T7: { t0: 26.4, t1: 30.6, light: 'eve', aim: V(-0.2, 0.7, -1.2), keys: [[26.2, V(0.55, 1.5, 0.25), V(-0.02, 0.82, -1.6), 44, 0.2], [30.8, V(0.5, 1.6, 0.5), V(-0.02, 0.8, -1.6), 45, 0.2]] },
  T8: { t0: 30.6, t1: 33.2, light: 'living', aim: V(7.8, 0.8, -1), keys: [[30.4, V(8.85, 1.42, 1.15), V(6.6, 1.05, -0.95), 44, 0.2], [33.4, V(8.7, 1.4, 0.95), V(6.8, 1.03, -0.95), 43, 0.2]] },
  T9: { t0: 33.2, t1: 36.4, light: 'living', aim: V(7.8, 0.8, -1), keys: [[33.0, V(7.55, 1.18, 0.45), V(7.38, 0.9, -1.55), 42, 0.25], [36.6, V(7.5, 1.14, 0.2), V(7.38, 0.92, -1.55), 41, 0.25]] },
  T10: { t0: 36.4, t1: 38.0, light: 'living', aim: V(7.8, 0.8, -1), keys: [[36.2, V(7.48, 1.08, -0.4), V(7.38, 0.97, -1.55), 38, 0.35], [38.2, V(7.46, 1.06, -0.55), V(7.38, 0.97, -1.55), 37, 0.35]] },
  T11: { t0: 38.0, t1: 40.0, light: 'night', aim: V(-0.2, 0.7, -1.2), keys: [[37.8, V(0.8, 1.5, 0.65), V(-0.65, 1.0, -1.3), 48, 0.15], [40.2, V(0.72, 1.45, 0.45), V(-0.6, 0.98, -1.35), 47, 0.15]] },
  T12: { t0: 40.0, t1: 42.2, light: 'morning', aim: V(-0.2, 0.7, -1.2), keys: [[39.8, V(0.08, 1.3, -0.3), V(-0.15, 0.84, -1.6), 44, 0.25], [42.4, V(0.06, 1.25, -0.45), V(-0.15, 0.85, -1.6), 43, 0.25]] },
  T12b: { t0: 42.2, t1: 43.9, light: 'morning', aim: V(-0.2, 0.7, -1.2), keys: [[42.0, V(0.3, 1.3, -0.75), V(-0.12, 0.7, -1.84), 44, 0.3], [44.1, V(0.27, 1.26, -0.85), V(-0.12, 0.7, -1.84), 42, 0.3]] },
  T12c: { t0: 43.9, t1: 45.6, light: 'morning', aim: V(-0.2, 0.7, -1.2), keys: [[43.7, V(-0.04, 1.1, -0.62), V(-0.18, 0.95, -1.5), 42, 0.35], [45.8, V(-0.06, 1.08, -0.72), V(-0.18, 0.96, -1.5), 40, 0.35]] },
  T13: { t0: 45.6, t1: 49.6, light: 'kitchen', aim: V(8.5, 0.8, -1), keys: [[45.4, V(8.45, 1.3, 1.55), V(8.6, 0.96, -1.15), 45, 0.15], [49.8, V(8.55, 1.28, 1.25), V(8.62, 0.96, -1.15), 43, 0.15]] },
  T14: { t0: 49.6, t1: 54.0, light: 'kitchen', aim: V(8.5, 0.8, -1), keys: [[49.4, V(8.95, 1.42, 0.15), V(8.86, 1.3, -1.2), 40, 0.3], [52.0, V(8.92, 1.4, -0.05), V(8.86, 1.3, -1.2), 38, 0.3], [54.2, V(8.93, 1.4, -0.15), V(8.9, 1.31, -1.2), 37, 0.3]] },
  T15: { t0: 54.0, t1: 56.6, light: 'kitchen', aim: V(8.5, 0.8, -1), keys: [[53.8, V(9.0, 1.4, -0.8), V(9.3, 1.95, -2.6), 44, 0.15], [57.4, V(9.05, 1.48, -1.1), V(9.35, 2.05, -2.6), 40, 0.15]] },
  T16: { t0: 56.6, t1: END, light: 'card', aim: V(0, 1.6, -30), keys: [[56.2, V(0, 1.6, -25.9), V(0, 1.6, -30), 40, 0], [END + 0.2, V(0, 1.6, -26.2), V(0, 1.6, -30), 40, 0]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T12b', 'T12c', 'T13', 'T14', 'T15', 'T16'];
const DISS = [[10.4, 0.8, 'T2', 'T3'], [21.2, 0.8, 'T4', 'T5'], [56.6, 0.8, 'T15', 'T16']];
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
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T16';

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
const pulse = (a, b, t, up = 0.15, dn = 0.25) => ss(a - up, a, t) * (1 - ss(b, b + dn, t));
const S_HIP = V(-0.2, 0.57, -1.46);                                       // стегно Соні в ліжку
const PIL0 = V(-0.2, 0.62, -1.82), GIFT_UNDER = V(-0.08, 0.58, -1.86);
// Соня в ліжку: th (0 — сидить, −1.0 — лежить), cover — край ковдри (px)
function sonyaBed(t, th, o = {}) { const a = actors.sonyaPj; lie(a, S_HIP, th, Object.assign({ tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: o.cover || (th < -0.5 ? 640 : 860) } }, o), t); return a; }
const holdGift = (a, lift = 0) => { const r = handW(a, V(0.13, 0.9 + 0.25 * lift, 0.2)), l = handW(a, V(-0.13, 0.9 + 0.25 * lift, 0.2)); S.gift.visible = true; S.gift.position.copy(r).lerp(l, 0.5).add(V(0, -0.04, 0.02)); S.gift.rotation.set(0, 0, 0); S.gift.scale.setScalar(0.8); return { r, l }; };

function update(t, tid) {
  const T = TAKES[tid], id = tid;
  hideAll();
  S.gift.visible = false; S.tooth.visible = false; S.laptop.visible = false; S.bag.visible = false; S.mug.visible = false; sparkle.visible = false; fairy.visible = false; ZZ.forEach((z) => (z.visible = false));
  S.pillow.position.copy(PIL0); S.pillow.rotation.set(0.25, 0, 0); S.door.rotation.y = 0; S.lapLid.rotation.x = 0; S.flap.rotation.x = 0;
  drawClock(t); wallClock(t); if (id === 'T16') drawCard(t);
  // камера
  const c = camAt(T, t);
  const hand = V(0.003 * Math.sin(2.1 * t) + 0.002 * Math.sin(3.7 * t + 1), 0.003 * Math.sin(1.7 * t + 2), 0.002 * Math.sin(2.9 * t)).multiplyScalar(id === 'T16' ? 0 : 1);
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (id !== 'T16') camera.rotateZ(THREE.MathUtils.degToRad(0.4 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = null; grade.uniforms.flash.value = 0;
  // світло
  const lt = T.light, L = applyLight(P[lt === 'eve' ? 'night' : lt === 'living' ? 'night' : lt]);
  grade.uniforms.warm.value = L.warm;
  aimKey(L, T.aim); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  const night = L.day < 0.5;
  const lamp = lt === 'eve' ? 1 - ss(29.25, 29.35, t) : 0;
  pLamp.intensity = 1.3 * lamp; S.lampShade.emissiveIntensity = 0.9 * lamp; S.ceilMat.emissiveIntensity = 0;
  pFloor.intensity = lt === 'living' ? 0.9 : 0; S.floorShade.emissiveIntensity = lt === 'living' ? 0.9 : 0;
  pOff.intensity = lt === 'office' ? 0.3 : 0; S.ofShade.emissiveIntensity = lt === 'office' ? 1.0 : 0.2; S.monMat.emissiveIntensity = lt === 'office' ? 1.3 : 0.3;
  pHall.intensity = 0; S.hallMat.emissiveIntensity = 0.2;
  S.winMat.emissiveIntensity = night ? (lt === 'office' ? 0.8 : 1.6) : 0.1; S.winMat.color.set(night ? '#2a2e3e' : '#a8b0c4'); S.bldMat.color.set(night ? '#1a1e2e' : '#98a0b4');
  S.clockMat.emissiveIntensity = night ? 2.2 : 1.4;
  pFace.intensity = night && lt !== 'card' ? 0.35 : 0; pFace.position.copy(camera.position).add(V(0, 0.4, 0));
  pLap.intensity = 0; pFairy.intensity = 0; S.cardMat.emissiveIntensity = 0.95;
  updDust(t, id === 'T11');

  // ---- клас ----
  if (id === 'T1' || id === 'T2') {
    const lv = 0.02 * Math.abs(Math.sin(t * 13)) * (t < 4.0 ? 1 : 0);
    place(actors.vika, { tr: TR.vika, pos: V(-0.12, 0, 10.9), bob: lv, opts: {}, handR: t < 3.8 ? V(0.36, 0.98, 0.1) : undefined, handL: t < 4.0 ? V(-0.2, 0.86, 0.12) : undefined }, t);
    place(actors.olya, { tr: TR.olya, pos: V(0.4, 0, 10.75), bob: 0.02 * Math.abs(Math.sin(t * 12 + 1)) * (t < 4.2 ? 1 : 0), opts: {}, handL: t > 0.8 && t < 4.2 ? V(-0.2, 0.92, 0.12) : undefined, handR: t > 0.8 && t < 4.2 ? V(0.22, 0.9, 0.14) : undefined }, t);
    const sh = pulse(5.5, 6.5, t, 0.1, 0.3), show = pulse(7.7, 10.2, t, 0.25, 0.3);
    place(actors.sonya, { tr: TR.sonya, pos: V(0.98, 0, 11.3), bob: 0.03 * sh, opts: { gap: true }, handR: show > 0.02 ? V(0.24, 0.8, 0.05).lerp(V(0.07, 1.2, 0.14), show) : sh > 0.02 ? V(0.24, 0.8, 0.05).lerp(V(0.3, 1.05, 0.1), sh) : undefined, handL: sh > 0.02 ? V(-0.24, 0.8, 0.05).lerp(V(-0.3, 1.05, 0.1), sh) : undefined }, t);
  }
  // ---- спогад: ранок із подаруночком ----
  if (id === 'T3') { const a = sonyaBed(t, -0.08, { bob: 0.025 * Math.abs(Math.sin((t - 10.4) * 5)) * (t > 12.4 && t < 13.6 ? 1 : 0), arms: true });
    const lift = pulse(12.5, 14.0, t, 0.3, 0.4); const h = holdGift(a, lift); Object.assign(a, {}); place(a, Object.assign({}, { pos: a.group.position.clone(), yaw: 0, tiltX: -0.08, tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 860 }, arms: true, handRW: h.r, handLW: h.l }), t); }
  // ---- спогад: мама навшпиньки кладе подарунок ----
  if (id === 'T4') {
    sonyaBed(t, -1.0);
    const [x, z, mv] = path([[16.0, 1.35, 0.2], [17.9, 0.62, -1.25], [19.9, 0.62, -1.25], [21.2, 1.2, 0.0]], t);
    const reach = pulse(18.3, 19.4, t, 0.35, 0.3), shush = pulse(19.7, 20.3, t, 0.15, 0.2);
    const o = { tr: TR.momR, pos: V(x, 0, z), bob: mv ? 0.04 * Math.abs(Math.sin(Math.PI * t * 2.6)) + 0.03 : 0.03, lean: 0.22 * reach, opts: { messy: false } };
    place(actors.momR, o, t);
    if (reach > 0.02) { const tgt = V(-0.02, 0.64, -1.76); o.handRW = handW(actors.momR, V(0.2, 0.7, 0.1)).lerp(tgt, reach); place(actors.momR, o, t); }
    if (shush > 0.02) { o.handL = V(-0.24, 0.8, 0.05).lerp(V(-0.02, 1.36, 0.12), shush); place(actors.momR, o, t); }
    const put = ss(18.5, 19.3, t);
    if (t < 19.45) { S.gift.visible = true; S.gift.scale.setScalar(0.7); const hp = t < 18.3 ? handW(actors.momR, V(0.24, 0.72, 0.12)) : actors.momR.armR.hand.position.clone(); S.gift.position.copy(hp).add(V(0, -0.05, 0)).lerp(GIFT_UNDER, put * 0.9); S.gift.rotation.set(0, 0.3, 0); }
    S.pillow.position.y = PIL0.y + 0.03 * pulse(18.6, 19.3, t, 0.2, 0.2); S.pillow.rotation.x = 0.25 + 0.15 * pulse(18.6, 19.3, t, 0.2, 0.2);
  }
  // ---- вечір: зуб випав ----
  if (id === 'T5') { const a = sonyaBed(t, -0.08, { arms: true }); const up = ss(21.4, 21.9, t);
    place(a, { pos: a.group.position.clone(), yaw: 0, tiltX: -0.08, tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 860 }, arms: true, handR: V(0.24, 0.78, 0.08).lerp(V(0.16, 1.32 + 0.01 * Math.sin(t * 3), 0.2), up), handL: V(-0.2, 0.8, 0.1) }, t);
    S.tooth.visible = true; S.tooth.position.copy(a.armR.hand.position).add(V(0, 0.035, 0.012)); S.tooth.rotation.set(0, t * 0.6, 0.2); S.tooth.scale.setScalar(1.6);
    sparkle.visible = t > 21.9; sparkle.position.copy(S.tooth.position); sparkle.scale.setScalar(0.35); sparkle.rotation.z = t; }
  // ---- офіс ----
  if (id === 'T6') { const m = actors.momW, ty = t < 25.3 ? 1 : 0;
    const L0 = S.OFSEAT.clone().add(V(0, 0, 0)), seatY = S.OFSEAT.y - 0.78 * MOM + 0.03;
    S.laptop.visible = true; S.laptop.position.set(16.1, 0.78, -0.95); S.laptop.rotation.set(0, Math.PI, 0); S.lapLid.rotation.x = 0.25; S.lapMat.emissiveIntensity = 1.4;
    pLap.intensity = 0.3; pLap.color.set('#bcd8ff'); pLap.position.set(16.1, 0.95, -1.05);
    const k = Math.sin(t * 26), k2 = Math.sin(t * 23 + 1);
    place(m, { tr: TR.momW, pos: V(L0.x, seatY, L0.z), yaw: 0, opts: { sit: true, bags: true }, arms: true,
      handRW: ty ? V(16.2, 0.8 + 0.012 * Math.max(0, k), -0.97) : V(16.26, 0.96, -1.2), handLW: ty ? V(15.98, 0.8 + 0.012 * Math.max(0, k2), -0.97) : V(15.95, 0.8, -1.0), lean: ty ? 0 : -0.06 }, t); }
  // ---- вечір: ховає зуб під подушку, лягає, вимикає лампу ----
  if (id === 'T7') {
    const hide = pulse(26.8, 27.6, t, 0.3, 0.3), down = ss(27.8, 28.5, t), reach = pulse(28.85, 29.4, t, 0.3, 0.3);
    const a = sonyaBed(t, lerp(-0.08, -1.0, down), { arms: hide > 0.02 || reach > 0.02 });
    if (hide > 0.02) { const o = { pos: a.group.position.clone(), yaw: 0, tiltX: lerp(-0.08, -1.0, down), tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 860 }, arms: true };
      o.handRW = handW(a, V(0.24, 0.78, 0.08)).lerp(V(-0.02, 0.64, -1.74), hide); o.handLW = handW(a, V(-0.2, 0.8, 0.1)); place(a, o, t);
      if (t < 27.35) { S.tooth.visible = true; S.tooth.position.copy(a.armR.hand.position).add(V(0, 0.03, 0.012)); S.tooth.scale.setScalar(1.6); }
      S.pillow.position.y = PIL0.y + 0.025 * hide; S.pillow.rotation.x = 0.25 + 0.12 * hide; }
    if (reach > 0.02) { const o = { pos: a.group.position.clone(), yaw: 0, tiltX: -1.0, tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 640 }, arms: true };
      o.handRW = V(0.15, 0.74, -1.62).lerp(S.LAMP.clone().add(V(-0.05, -0.12, 0.05)), reach); o.handLW = V(-0.32, 0.72, -1.55); place(a, o, t); }
  }
  // ---- мама приходить за північ ----
  if (id === 'T8') { const m = actors.momW, open = ss(30.65, 31.1, t) * (1 - ss(32.3, 32.9, t));
    S.door.rotation.y = -1.3 * open; pHall.intensity = 0.8 * open; S.hallMat.emissiveIntensity = 0.2 + 0.8 * open;
    const [x, z, mv] = path([[30.8, 6.0, -0.95], [31.7, 6.6, -0.85], [32.6, 7.0, -0.9]], t);
    place(m, { tr: TR.momW, pos: V(x, 0, z), bob: mv ? 0.03 * Math.abs(Math.sin(Math.PI * t * 2.2)) : 0, lean: 0.06, sy: 0.97, opts: { bags: true } }, t);
    const drop = ss(32.15, 32.4, t);
    S.bag.visible = true; const hb = handW(m, V(-0.26, 0.62, 0.06)); S.bag.position.copy(hb.clone().add(V(0, -0.12, 0))).lerp(V(6.95, 0.13, -0.55), drop); S.bag.rotation.set(0, 0.4, 0.4 * drop); }
  // ---- диван і ноутбук ----
  if (id === 'T9' || id === 'T10') { const m = actors.momW;
    const [x, z, mv] = path([[33.2, 6.95, -0.95], [33.6, 7.4, -1.45]], t), sit = ss(33.55, 34.0, t), sleep = ss(34.9, 35.5, t), nod = pulse(34.55, 34.8, t, 0.1, 0.1);
    const seatY = 0.45 - 0.78 * MOM;
    place(m, { tr: TR.momW, pos: V(x, lerp(0, seatY, sit), z), yaw: 0, opts: { sit: sit > 0.5, bags: true }, tiltX: -0.18 * sleep - 0.08 * nod, lean: 0.12 * sleep, arms: true,
      handRW: sit > 0.5 ? V(7.52, 0.62 - 0.05 * sleep, -1.12) : undefined, handLW: sit > 0.5 ? V(7.26, 0.6 - 0.06 * sleep, -1.15) : undefined }, t);
    const lap = ss(33.9, 34.2, t); if (lap > 0) { S.laptop.visible = true; S.laptop.position.set(7.4, 0.55, -1.12); S.laptop.rotation.set(-0.1, Math.PI, 0); S.lapLid.rotation.x = lerp(1.5, 0.3, ss(34.0, 34.4, t)); S.lapMat.emissiveIntensity = 1.4;
      pLap.intensity = 0.6 * ss(34.0, 34.4, t); pLap.color.set('#bcd8ff'); pLap.position.set(7.4, 0.8, -1.2); }
    if (t > 35.4) for (let i = 0; i < 3; i++) { const z2 = ZZ[i], ph = ((t * 0.45 + i * 0.33) % 1), src = headW(m).add(V(0.12, 0.18, 0)); z2.visible = ph < 0.85; z2.position.copy(src).add(V(0.08 * ph + 0.03 * Math.sin(ph * 9), 0.3 * ph, 0)); z2.scale.setScalar(0.9 * (0.5 + ph)); z2.lookAt(camera.position); }
  }
  // ---- ніч: іскорка залітає у вікно й ховається під подушку ----
  if (id === 'T11') { sonyaBed(t, -1.0);
    const u = ss(38.1, 39.7, t), A = V(-2.3, 1.85, -0.4), B = V(-1.1, 1.55, -0.6), Cc = V(-0.55, 1.05, -1.4), D = V(-0.15, 0.7, -1.8);
    const p = u < 0.5 ? A.clone().lerp(B, u * 2).lerp(B.clone().lerp(Cc, u * 2), u * 2) : B.clone().lerp(Cc, (u - 0.5) * 2).lerp(Cc.clone().lerp(D, (u - 0.5) * 2), (u - 0.5) * 2);
    p.y += 0.05 * Math.sin(t * 9); const vis = 1 - ss(39.6, 39.95, t);
    fairy.visible = vis > 0.01; fairy.position.copy(p); fairy.scale.setScalar(0.14 * (0.85 + 0.15 * Math.sin(t * 14))); fairy.material.opacity = 0.9 * vis;
    sparkle.visible = vis > 0.01; sparkle.position.copy(p); sparkle.scale.setScalar(0.6); sparkle.rotation.z = t * 2;
    pFairy.intensity = 0.6 * vis + 0.25 * ss(39.6, 39.95, t); pFairy.position.copy(p).lerp(D, ss(39.6, 39.95, t)).add(V(0, 0.08, 0.05)); }
  // ---- ранок: подушка й подарунок ----
  if (id === 'T12' || id === 'T12b' || id === 'T12c') {
    const sit = ss(40.65, 41.1, t), lift = ss(41.7, 42.3, t), grab = ss(43.45, 43.95, t), hold = ss(43.9, 44.3, t);
    S.pillow.position.copy(PIL0).add(V(0.06 * lift, 0.18 * lift, -0.1 * lift)); S.pillow.rotation.set(0.25 + 0.9 * lift, 0, -0.25 * lift);
    const o = { arms: lift > 0.02 || grab > 0.02 };
    const a = sonyaBed(t, lerp(-1.0, -0.08, sit), o);
    if (t < 43.9) { S.gift.visible = true; S.gift.scale.setScalar(0.8); S.gift.position.copy(GIFT_UNDER).add(V(0, 0, 0)); S.gift.rotation.set(0, 0.3, 0);
      if (lift > 0.02 && t < 43.45) { place(a, { pos: a.group.position.clone(), yaw: 0, tiltX: -0.08, tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 860 }, arms: true, handRW: V(0.16, 0.74 + 0.2 * lift, -1.74), handLW: V(-0.56, 0.74 + 0.2 * lift, -1.74) }, t); }
      if (grab > 0.02) { const g0 = GIFT_UNDER.clone(), g1 = handW(a, V(0, 0.78, 0.16)); S.gift.position.copy(g0.lerp(g1, grab)); place(a, { pos: a.group.position.clone(), yaw: 0, tiltX: -0.08, tr: TR.sonyaPj, opts: { sit: true, gap: true, cover: 860 }, arms: true, handRW: S.gift.position.clone().add(V(0.09, 0.03, 0.02)), handLW: S.gift.position.clone().add(V(-0.09, 0.03, 0.02)) }, t); }
      if (lift > 0.3) { sparkle.visible = true; sparkle.position.copy(GIFT_UNDER).add(V(0, 0.1, 0.02)); sparkle.scale.setScalar(0.35); sparkle.rotation.z = t; pFairy.intensity = 0.08 * lift; pFairy.position.copy(GIFT_UNDER).add(V(0, 0.15, 0.1)); } }
    else { const h = holdGift(a, 0.4 * hold + 0.15 * Math.sin(t * 6) * hold); place(a, { pos: a.group.position.clone(), yaw: 0, tiltX: -0.08, tr: TR.sonyaPj, bob: 0.02 * Math.abs(Math.sin(t * 7)), opts: { sit: true, gap: true, cover: 860 }, arms: true, handRW: h.r, handLW: h.l }, t);
      const h2 = holdGift(a, 0.4 * hold + 0.15 * Math.sin(t * 6) * hold); sparkle.visible = true; sparkle.position.copy(S.gift.position).add(V(0, 0.08, 0.04)); sparkle.scale.setScalar(0.6); sparkle.rotation.z = t; }
  }
  // ---- кухня: «Мамо, дивись!» ----
  if (id === 'T13' || id === 'T14' || id === 'T15') {
    const m = actors.momR, freeze = ss(51.7, 51.85, t);
    const mo = { tr: TR.momR, pos: V(8.85, 0, -1.2), opts: { messy: true, bags: true }, arms: true, handR: V(0.16, 0.92 + 0.02 * Math.sin(t * 1.3), 0.14), handL: V(-0.2, 0.8, 0.08), sy: 1 - 0.02 * freeze };
    if (id === 'T15') { mo.flip = -1; }
    place(m, mo, t);
    if (id !== 'T15') { S.mug.visible = true; S.mug.position.copy(m.armR.hand.position).add(V(-0.03, -0.02, 0.03)); S.mug.rotation.set(0, 0.3, -0.5 * freeze); }
    if (id === 'T13') { const [x, z, mv] = path([[45.6, 7.25, -0.1], [46.6, 8.3, -0.85]], t), a = actors.sonyaPj;
      const jump = mv ? 0.06 * Math.abs(Math.sin(Math.PI * t * 3.4)) : 0.03 * Math.abs(Math.sin(t * 8)) * (t < 48.6 ? 1 : 0);
      place(a, { tr: TR.sonyaPj, pos: V(x, 0, z), bob: jump, opts: { gap: true }, arms: true, handR: V(0.16, 1.18, 0.14), handL: V(-0.16, 1.18, 0.14) }, t);
      S.gift.visible = true; S.gift.scale.setScalar(0.8); S.gift.position.copy(a.armR.hand.position).lerp(a.armL.hand.position, 0.5).add(V(0, 0.02, 0.03)); S.gift.rotation.set(0, 0, 0.08 * Math.sin(t * 7)); }
    if (id === 'T15') { const u = ss(54.5, 56.4, t), p = V(9.2, 1.6, -2.5).lerp(V(10.0, 3.1, -7.0), u); p.x += 0.12 * Math.sin(u * 9); p.y += 0.08 * Math.sin(u * 13);
      const vis = ss(54.2, 54.5, t); fairy.visible = true; fairy.position.copy(p); fairy.scale.setScalar(0.16 * (0.85 + 0.15 * Math.sin(t * 14)) * (1 - 0.4 * u)); fairy.material.opacity = 0.9 * vis;
      sparkle.visible = true; sparkle.position.copy(p); sparkle.scale.setScalar(0.7 - 0.3 * u); sparkle.rotation.z = t * 2; pFairy.intensity = 0.3 * vis * (1 - u); pFairy.position.copy(p).add(V(0, 0, 0.4)); }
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
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG: null, snow, snowSeed, flare: fairy, dust: { lens: DUST_A.toArray(), scr: DUST_B.toArray() }, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
