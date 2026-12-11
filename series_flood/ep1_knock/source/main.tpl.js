// «Три удари», серія 1 «Стук» — ≈58 с, 30 fps. Підвал-сховище, татів код стуку, постать у протигазі. Рушій — із «Зубної феї».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, danyaSpec, miaSpec, momSickSpec, dadSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 58.0, NF = Math.round(END * FPS);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(WID, HEI);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, WID / HEI, 0.02, 4500);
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
const pCandle = pt('#ffb860', S.FLAME.x, S.FLAME.y + 0.06, S.FLAME.z), pOut = pt('#b8c8e8', 1.35, 1.9, -3.55), pSlot = pt('#a8b8d8', 1.45, 1.35, -2.6), pFace = pt('#9ab0ff', 0, 0, 0), pWin = pt('#c8c8c4', -1.15, 2.0, -2.7);
const C = (h) => new THREE.Color(h);
const P = {
  night: { hs: C('#6a78a8'), hg: C('#3a3438'), hi: 1.3, kc: C('#9aaad8'), ki: 0.9, kd: V(0.15, 0.7, -0.7), fc: C('#8a9ad6'), fi: 0.35, exp: 2.15, warm: 0, day: 0 },
  ash: { hs: C('#c8c4bc'), hg: C('#5a544c'), hi: 1.25, kc: C('#d8d4cc'), ki: 1.6, kd: V(-0.3, 0.75, -0.6), fc: C('#c8c0b4'), fi: 0.3, exp: 1.5, warm: 0.6, day: 0.35 },
  card: { hs: C('#000000'), hg: C('#000000'), hi: 0, kc: C('#000000'), ki: 0, kd: V(0, 1, 0), fc: C('#000000'), fi: 0, exp: 1.0, warm: 0, day: 0 },
};
function applyLight(a) {
  hemi.color.copy(a.hs); hemi.groundColor.copy(a.hg); hemi.intensity = a.hi;
  key.color.copy(a.kc); key.intensity = a.ki; fill.color.copy(a.fc); fill.intensity = a.fi;
  renderer.toneMappingExposure = a.exp; S.sky.mat.uniforms.day.value = a.day; S.sky.stars.material.opacity = a.day > 0.2 ? 0 : 0.4; S.moon.forEach((o) => (o.visible = a.day < 0.2));
  return a;
}
function aimKey(L, tgt) { key.target.position.copy(tgt); key.position.copy(tgt).addScaledVector(L.kd.clone().normalize(), 20); fill.target.position.copy(tgt); }

// ---------- персонажі (§8–§10) ----------
{{arm}}
actor('danya', danyaSpec, 0.8, '#5a6a3a');
actor('mia', miaSpec, 0.6, '#e8b83a');
actor('mom', momSickSpec, 0.95, '#7a8290');
actor('dad', dadSpec, 1.02, '#b4602a');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4)
const TR = {
  danya: { expr: [[0, 'worried', 0], [5.6, 'focus', 0.3], [9.9, 'sad', 0.4], [30.0, 'sad', 0], [32.4, 'worried', 0.3], [34.45, 'shock', 0.9], [36.2, 'worried', 0.4], [38.4, 'focus', 0.4], [40.0, 'happy', 0.6],
    [45.4, 'worried', 0.6], [49.65, 'shock', 0.9], [51.3, 'worried', 0.4]],
    look: [[0, [0.8, -0.2]], [9.9, [-0.6, 0]], [30.0, [0.5, -0.5]], [32.4, [0.2, -0.2]], [34.45, [0.8, 0]], [45.4, [-0.5, 0.5]], [49.65, [0.8, 0.1]]], blinks: [3.1, 8.4, 12.2, 31.2, 33.4, 39.0, 44.0, 48.6] },
  mia: { expr: [[0, 'worried', 0], [17.0, 'sad', 0], [30.0, 'sleep', 0], [37.0, 'squint', 0.3], [37.5, 'worried', 0.5], [44.6, 'focus', 0.5], [47.9, 'worried', 0.6], [49.7, 'sad', 0.4]],
    look: [[0, [0.6, 0]], [17.0, [0.3, -0.3]], [37.5, [0.8, -0.1]], [44.6, [0.5, -0.6]], [47.9, [0.4, -0.7]]], blinks: [6.0, 11.3, 18.6, 38.6, 46.4, 50.4] },
  mom: { expr: [[0, 'sleep', 0], [16.2, 'sad', 0], [17.7, 'worried', 0.3], [30.0, 'sleep', 0]], look: [[0, [0.4, 0]]], blinks: [17.0, 19.6], },
  dad: { expr: [[22.6, 'focus', 0], [24.8, 'focus', 0.4], [26.3, 'smile', 0.4], [27.9, 'focus', 0.3]], look: [[22.6, [0.3, 0]], [24.6, [-0.5, -0.1]], [26.9, [0.9, 0]], [28.0, [-0.5, -0.1]]], blinks: [23.4, 25.6, 28.3] },
  ghost: { expr: [[0, 'focus', 0]], look: [[0, [0, 0]]], blinks: [] },
};
{{act}}
// лежати: картка нахилена назад навколо стегна (hip — світова точка стегна)
function lie(a, hip, th, o, t) {
  const h = 0.817 * a.scale, pos = hip.clone().sub(V(0, h * Math.cos(th), h * Math.sin(th)));
  place(a, Object.assign({ pos, yaw: 0, tiltX: th }, o), t);
}
const handW = (a, local) => { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); };

// ---------- попіл (останній Points у сцені — його рухає brender.py) ----------
const ASH = { min: [-2.4, 0.0, -7.0], max: [2.6, 4.6, -3.2] };
const ashN = 900, ashPos = new Float32Array(ashN * 3), ashSeed = []; let asd = 11; const ar = () => ((asd = (asd * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < ashN; i++) ashSeed.push([ar(), ar(), ar(), ar()]);
const ashGeo = new THREE.BufferGeometry(); ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
const snow = new THREE.Points(ashGeo, new THREE.PointsMaterial({ size: 0.034, map: S.glow, color: '#d8d6d0', transparent: true, depthWrite: false, opacity: 0.85 })); snow.frustumCulled = false; scene.add(snow);
function updAsh(t, on) {
  snow.visible = on; if (!on) return;
  const [x0, y0, z0] = ASH.min, [x1, y1, z1] = ASH.max;
  for (let i = 0; i < ashN; i++) { const [a, b, d, e] = ashSeed[i], u = (b + t * 0.05 * (0.6 + 0.8 * e)) % 1;
    ashPos[i * 3] = x0 + a * (x1 - x0) + 0.1 * Math.sin(t * 0.9 + e * 9); ashPos[i * 3 + 1] = y1 - (y1 - y0) * u; ashPos[i * 3 + 2] = z0 + d * (z1 - z0) + 0.1 * Math.cos(t * 0.7 + a * 9); }
  ashGeo.attributes.position.needsUpdate = true;
}

// ---------- стук: моменти ударів (і в кадрі, і в звуці) ----------
const KNOCK = [0.05, 0.3, 0.55, 0.95, 1.2, 27.25, 27.5, 27.75, 28.62, 28.87, 34.49, 35.18, 35.82, 37.78, 38.46];
const kick = (t) => { let k = 0; for (const c of KNOCK) if (t >= c && t < c + 0.4) k += Math.exp(-(t - c) * 16) * Math.sin((t - c) * 60); return k; };

// ---------- картка «Далі буде» (canvas 720×1280, ≈10 кадр/с) ----------
const KC = S.cardCanvas, kx = KC.getContext('2d'), KW = KC.width, KH = KC.height; let cardKey = '';
let ksd = 21; const kr = () => ((ksd = (ksd * 16807) % 2147483647) / 2147483647);
const kash = Array.from({ length: 90 }, () => [kr(), kr(), kr(), kr()]);
function drawCard(t) {
  const q = Math.round(t * 10) / 10, k = String(q); if (k === cardKey) return; cardKey = k;
  const u = q - 54.6, ap = (a, d = 0.5) => ss(a, a + d, u);
  kx.setTransform(1, 0, 0, 1, 0, 0); kx.globalAlpha = 1;
  const g = kx.createLinearGradient(0, 0, 0, KH); g.addColorStop(0, '#2a2c34'); g.addColorStop(0.6, '#3a3a40'); g.addColorStop(1, '#4a443c'); kx.fillStyle = g; kx.fillRect(0, 0, KW, KH);
  for (const [a, b, c, d] of kash) { const y = ((b + q * 0.03 * (0.5 + c)) % 1) * KH, x = a * KW + 12 * Math.sin(q + d * 9); kx.globalAlpha = 0.25 + 0.4 * c; kx.fillStyle = '#d8d6d0'; kx.beginPath(); kx.arc(x, y, 2 + 4 * c, 0, 7); kx.fill(); }
  kx.globalAlpha = 1;
  // двері з щілиною і три+два удари
  kx.save(); kx.translate(KW / 2, 330); kx.globalAlpha = ap(0.1, 0.5);
  kx.fillStyle = '#4a5a4a'; kx.strokeStyle = INK; kx.lineWidth = 8; kx.beginPath(); kx.roundRect(-120, -170, 240, 340, 10); kx.fill(); kx.stroke();
  kx.fillStyle = '#c8d4e8'; kx.beginPath(); kx.roundRect(-60, -80, 120, 26, 6); kx.fill(); kx.stroke();
  kx.fillStyle = '#9aa0a4'; kx.fillRect(40, 10, 70, 14); kx.strokeRect(40, 10, 70, 14);
  kx.restore();
  const dots = [0.6, 0.85, 1.1, 1.6, 1.85]; dots.forEach((d0, i) => { const a = ap(d0, 0.15); kx.globalAlpha = a; kx.fillStyle = i < 3 ? '#f2a050' : '#e8e4dc'; kx.beginPath(); kx.arc(KW / 2 - 180 + i * 80 + (i > 2 ? 40 : 0), 560, 20 * (0.7 + 0.3 * a), 0, 7); kx.fill(); kx.lineWidth = 5; kx.strokeStyle = INK; kx.stroke(); });
  kx.globalAlpha = 1;
  const txt = (s, y, size, col, a, stroke = 10) => { kx.globalAlpha = a; kx.font = `900 ${size}px Inter, sans-serif`; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.lineJoin = 'round'; kx.lineWidth = stroke; kx.strokeStyle = '#141418'; kx.strokeText(s, KW / 2, y + 20 * (1 - a)); kx.fillStyle = col; kx.fillText(s, KW / 2, y + 20 * (1 - a)); kx.globalAlpha = 1; };
  txt('ДАЛІ БУДЕ…', 690, 84, '#f2f0ec', ap(0.3)); txt('ТРИ УДАРИ', 1060, 62, '#f2a050', ap(1.3), 8); txt('Серія 2 · «Голос за дверима»', 1140, 36, '#c8c6c0', ap(1.7), 7);
  S.cardTex.needsUpdate = true;
}

// ---------- дублі й камера (§13, §14) ----------
const SL = S.SLOT;
const TAKES = {
  T1: { t0: 0, t1: 4.4, light: 'night', aim: V(1.35, 1.2, -3), keys: [[-0.2, V(1.36, 1.47, -2.25), V(1.35, 1.43, -3.75), 34, 0.5], [4.6, V(1.355, 1.47, -2.5), V(1.35, 1.44, -3.75), 30, 0.55]] },
  T2: { t0: 4.4, t1: 7.0, light: 'night', aim: V(1.2, 1, -2.6), keys: [[4.2, V(0.45, 1.2, -1.55), V(1.08, 1.06, -2.62), 42, 0.4], [7.2, V(0.5, 1.18, -1.7), V(1.1, 1.06, -2.62), 40, 0.45]] },
  T3: { t0: 7.0, t1: 9.8, light: 'night', aim: V(1.35, 1.2, -3), keys: [[6.8, V(1.35, 1.5, -2.86), V(1.35, 1.2, -3.75), 44, 0.3], [10.0, V(1.35, 1.5, -2.9), V(1.35, 1.12, -3.75), 42, 0.3]] },
  T4: { t0: 9.8, t1: 13.2, light: 'night', aim: V(0, 0.8, -1.5), keys: [[9.6, V(-0.55, 1.55, 1.45), V(0.15, 0.75, -1.8), 48, 0.15], [13.4, V(-0.45, 1.5, 1.2), V(0.18, 0.75, -1.8), 47, 0.15]] },
  T5: { t0: 13.2, t1: 16.2, light: 'ash', aim: V(-1.1, 1.5, -3), keys: [[13.0, V(-1.05, 1.0, -1.2), V(-1.15, 2.05, -3.2), 44, 0.2], [16.4, V(-1.1, 1.05, -1.45), V(-1.15, 2.07, -3.2), 42, 0.2]] },
  T6: { t0: 16.2, t1: 20.1, light: 'ash', aim: V(-1.2, 0.8, -1.6), keys: [[16.0, V(-0.75, 1.15, 0.05), V(-1.95, 0.5, -1.75), 44, 0.25], [18.0, V(-0.65, 1.12, -0.2), V(-1.7, 0.5, -1.9), 44, 0.25], [20.3, V(-0.4, 1.12, -0.6), V(-0.95, 0.75, -2.3), 42, 0.25]] },
  T6b: { t0: 20.1, t1: 22.6, light: 'ash', aim: V(-1.1, 1.5, -3), keys: [[19.9, V(-1.2, 1.15, -1.6), V(-1.15, 2.05, -3.4), 40, 0.15], [22.8, V(-1.18, 1.2, -1.85), V(-1.15, 2.08, -3.4), 38, 0.15]] },
  T7: { t0: 22.6, t1: 30.0, light: 'ash', aim: V(1, 1, -2.4), keys: [[22.4, V(-0.25, 1.38, -0.3), V(1.0, 1.05, -2.6), 48, 0.15], [30.2, V(-0.15, 1.34, -0.55), V(1.15, 1.08, -2.7), 46, 0.15]] },
  T8: { t0: 30.0, t1: 34.0, light: 'night', aim: V(0.4, 0.8, -1), keys: [[29.8, V(1.15, 1.0, 0.25), V(0.3, 0.7, -1.2), 46, 0.3], [34.2, V(1.0, 0.96, -0.05), V(0.32, 0.72, -1.2), 43, 0.35]] },
  T9: { t0: 34.0, t1: 39.8, light: 'night', aim: V(1, 1, -2.4), keys: [[33.8, V(-0.35, 1.2, 0.5), V(1.0, 0.75, -2.4), 48, 0.15], [40.0, V(-0.3, 1.2, 0.35), V(1.05, 0.78, -2.45), 47, 0.15]] },
  T10: { t0: 39.8, t1: 42.0, light: 'night', aim: V(1.3, 1, -2.8), keys: [[39.6, V(0.6, 1.35, -1.05), V(1.4, 0.95, -2.95), 48, 0.2], [42.2, V(0.75, 1.37, -1.4), V(1.42, 1.0, -2.95), 46, 0.2]] },
  T10b: { t0: 42.0, t1: 44.6, light: 'night', aim: V(1.5, 1.1, -2.9), keys: [[41.8, V(1.98, 1.28, -2.5), V(1.62, 1.12, -2.92), 40, 0.4], [44.8, V(1.95, 1.25, -2.56), V(1.6, 1.12, -2.92), 36, 0.45]] },
  T11: { t0: 44.6, t1: 47.7, light: 'night', aim: V(1.1, 0.8, -2.3), keys: [[44.4, V(2.35, 1.1, -2.85), V(1.3, 0.82, -2.05), 54, 0.2], [47.9, V(2.3, 1.07, -2.82), V(1.32, 0.8, -2.08), 52, 0.25]] },
  T12: { t0: 47.7, t1: 49.6, light: 'night', aim: V(1.4, 0.8, -2.0), keys: [[47.5, V(2.05, 0.86, -2.6), V(1.5, 0.83, -1.95), 40, 0.4], [49.8, V(2.02, 0.86, -2.56), V(1.5, 0.83, -1.95), 38, 0.45]] },
  T12b: { t0: 49.6, t1: 51.3, light: 'night', aim: V(1.2, 1.1, -2.4), keys: [[49.4, V(2.15, 1.15, -2.75), V(1.3, 1.08, -2.42), 34, 0.4], [51.5, V(2.12, 1.14, -2.73), V(1.3, 1.08, -2.42), 32, 0.45]] },
  T13: { t0: 51.3, t1: 54.6, light: 'night', aim: V(1.35, 1.2, -3), keys: [[51.1, V(1.36, 1.47, -1.5), V(1.35, 1.45, -3.75), 40, 0.4], [54.8, V(1.355, 1.47, -2.45), V(1.35, 1.44, -3.75), 34, 0.5]] },
  T14: { t0: 54.6, t1: END, light: 'card', aim: V(0, 1.6, 30), keys: [[54.2, V(0, 1.6, 25.9), V(0, 1.6, 30), 40, 0], [END + 0.2, V(0, 1.6, 26.2), V(0, 1.6, 30), 40, 0]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T6b', 'T7', 'T8', 'T9', 'T10', 'T10b', 'T11', 'T12', 'T12b', 'T13', 'T14'];
const DISS = [[13.2, 0.6, 'T4', 'T5'], [30.0, 1.0, 'T7', 'T8'], [54.6, 0.8, 'T13', 'T14']];
{{cam}}
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T14';

// ---------- постобробка ----------
{{post}}

// ---------- стан світу на час t у дублі id ----------
const pulse = (a, b, t, up = 0.15, dn = 0.25) => ss(a - up, a, t) * (1 - ss(b, b + dn, t));
const GHOST = V(1.35, 0, -3.72);                                            // де стоїть постать за дверима
const MOM_HIP = V(-2.0, 0.38, -1.55), MIA_HIP = V(-0.9, 0.2, -2.25), MIA_SIT = V(-0.9, 0.27, -2.45), DAN_SEAT = V(0.55, 0.36, -0.85);
const momCov = ['#5a6a8a', '#4a5a7a', '#6a7a96', '#5a6a8a', '#4a5a7a', '#6a7a96'], miaCov = ['#e8a33a', '#d6453a', '#e8a33a', '#f2d43a', '#d6453a', '#e8a33a'];
function momBed(t, o = {}) { lie(actors.mom, MOM_HIP, -1.25, Object.assign({ tr: TR.mom, opts: { sit: true, fever: true, bags: true, cover: 700, coverCols: momCov }, arms: false }, o), t); }
function miaBed(t, o = {}) { lie(actors.mia, MIA_HIP, -1.2, Object.assign({ tr: TR.mia, opts: { sit: true, cover: 650, coverCols: miaCov }, arms: false }, o), t); }
function miaSit(t, o = {}) { const a = actors.mia; lie(a, MIA_SIT, -0.08, Object.assign({ tr: TR.mia, opts: { sit: true, cover: 900, coverCols: miaCov }, arms: true, handR: V(0.08, 0.86, 0.18), handL: V(-0.08, 0.86, 0.18) }, o), t);
  S.teddy.position.copy(handW(a, V(0, 0.8, 0.14))).add(V(0, -0.12, 0)); S.teddy.rotation.set(0, 0, 0); return a; }
function ghost(t, o = {}) { const a = actors.dad; place(a, Object.assign({ tr: TR.ghost, pos: GHOST, yaw: 0, opts: { mask: true, hood: true }, arms: true, handR: V(0.2, 0.62, 0.06), handL: V(-0.2, 0.62, 0.06) }, o), t); return a; }

function update(t, tid) {
  const T = TAKES[tid], id = tid;
  hideAll();
  S.teddy.position.set(-0.75, 0.18, -2.25); S.teddy.rotation.set(0, 0.4, 0);
  S.door.rotation.y = 0; S.door.position.z = -2.98; S.bolt.position.x = S.BOLT0;
  if (id === 'T14') drawCard(t);
  // камера
  const c = camAt(T, t);
  const shake = (id === 'T1' || id === 'T9' || id === 'T3') ? 0.004 * kick(t) : 0;
  const hand = V(0.003 * Math.sin(2.1 * t) + 0.002 * Math.sin(3.7 * t + 1), 0.003 * Math.sin(1.7 * t + 2) + shake, 0.002 * Math.sin(2.9 * t)).multiplyScalar(id === 'T14' ? 0 : 1);
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (id !== 'T14') camera.rotateZ(THREE.MathUtils.degToRad(0.4 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = null; grade.uniforms.flash.value = 0;
  // світло
  const lt = T.light, L = applyLight(P[lt]);
  grade.uniforms.warm.value = L.warm;
  aimKey(L, T.aim); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  const night = lt === 'night';
  const out = night ? 1 - 0.0 * t : 0, candleOn = night ? 1 - ss(53.55, 53.75, t) : 0, fl = 0.85 + 0.1 * Math.sin(t * 17) + 0.06 * Math.sin(t * 41 + 1) + 0.04 * Math.sin(t * 7.3);
  pCandle.intensity = 1.1 * candleOn * fl + (lt === 'ash' ? 0 : 0); S.flameMat.emissiveIntensity = 6 * candleOn * fl; S.flame.visible = candleOn > 0.02; S.flame.scale.set(1, 2.2 * (0.9 + 0.12 * Math.sin(t * 23)), 1);
  pOut.intensity = night ? 0.9 : 0.6; pSlot.intensity = night ? (['T10', 'T10b'].includes(id) ? 0.9 : 0.4) : 0; pWin.intensity = lt === 'ash' ? 0.5 : 0.08;
  pFace.intensity = night ? 0.3 + 0.15 * (1 - candleOn) : 0.12; pFace.position.copy(camera.position).add(V(0, 0.4, 0));
  S.cardMat.emissiveIntensity = 0.95;
  updAsh(t, ['T1', 'T3', 'T5', 'T6', 'T6b', 'T7', 'T13'].includes(id));
  // двері трясуться від ударів
  const kk = kick(t); S.door.rotation.y = -0.004 * kk; S.door.position.z = -2.98 + 0.004 * kk;

  // ---- хук: щілина, протигаз; рука Дані над засувом ----
  if (id === 'T1' || id === 'T3' || id === 'T13') {
    const g = ghost(t, { lean: id === 'T13' ? -0.06 * ss(52.4, 53.2, t) : 0 });
    if (id === 'T1' && t < 1.3) { const kn = Math.max(0, kk); g.armR.show(true); place(g, { tr: TR.ghost, pos: GHOST, yaw: 0, opts: { mask: true, hood: true }, arms: true, handRW: V(1.42, 1.18 + 0.02 * kn, -3.12 + 0.03 * Math.min(1, kn)), handL: V(-0.2, 0.62, 0.06) }, t); }
  }
  if (id === 'T2') {
    const a = actors.danya, tr = 0.008 * Math.sin(t * 31) + 0.005 * Math.sin(t * 47);
    place(a, { tr: TR.danya, pos: V(1.0, 0, -2.6), arms: true, handRW: V(1.62 + tr, 1.14 + tr, -2.86), handL: V(-0.2, 0.75, 0.1) }, t);
    momBed(t); miaSit(t);
  }
  // ---- загальний план підвалу ----
  if (id === 'T4') {
    const [x, z, mv] = path([[9.8, 1.05, -2.55], [11.2, 0.55, -1.75]], t);
    place(actors.danya, { tr: TR.danya, pos: V(x, 0, z), bob: mv ? 0.025 * Math.abs(Math.sin(Math.PI * t * 2.6)) : 0, lean: -0.04 * mv, arms: true }, t);
    momBed(t); miaSit(t);
  }
  // ---- спогад: попіл за віконцем ----
  // (T5 — тільки вікно й попіл)
  // ---- спогад: хвора мама, Мія з ведмедиком ----
  if (id === 'T6') { momBed(t); miaSit(t); place(actors.danya, { tr: TR.danya, pos: V(1.9, 0, -0.9), arms: true, handRW: V(2.15, 0.45, -0.7), handL: V(-0.2, 0.75, 0.1) }, t); }
  // ---- спогад: тато йде по воду, показує код стуку ----
  if (id === 'T7') {
    const d = actors.dad, [x, z, mv] = path([[22.6, 0.35, -1.6], [24.2, 1.05, -2.55]], t), ph = t * 2.2;
    const limp = mv ? (Math.sin(Math.PI * ph) > 0 ? 0.045 * Math.sin(Math.PI * ph) : 0.012 * Math.abs(Math.sin(Math.PI * ph))) : 0;
    const mask = ss(29.15, 29.4, t), k3 = (t > 27.1 && t < 29.0);
    const o = { tr: TR.dad, pos: V(x, -limp * 0.6, z), lean: mv ? 0.06 * Math.sin(Math.PI * ph) : 0.02, opts: { mask: mask >= 0.5, hood: mask >= 0.5 }, arms: true };
    if (k3) { const kn = Math.max(0, kick(t)); o.handRW = V(1.82 + 0.03 * kn, 1.25, -2.92 + 0.02 * kn); }
    if (t > 25.0 && t < 26.6) o.handL = V(-0.18, 1.15 + 0.03 * Math.sin(t * 8), 0.12);
    if (t > 28.95 && t < 29.6) o.handR = V(0.05, 1.3, 0.14);
    place(d, o, t);
    const open = ss(29.45, 29.95, t); S.door.rotation.y = -1.2 * open; pOut.intensity = 0.6 + 1.2 * open;
    momBed(t); miaSit(t);
  }
  // ---- ніч: Даня не спить біля свічки ----
  if (id === 'T8') { const a = actors.danya; place(a, { tr: TR.danya, pos: V(DAN_SEAT.x, DAN_SEAT.y - 0.78 * 0.8 + 0.1, DAN_SEAT.z), opts: { sit: true }, arms: true, handR: V(0.12, 0.8, 0.16), handL: V(-0.12, 0.8, 0.16), lean: 0.03 * Math.sin(t * 0.8) }, t);
    momBed(t); miaBed(t); }
  // ---- стук: Даня схоплюється, Мія прокидається ----
  if (id === 'T9') {
    const a = actors.danya, up = ss(34.5, 34.85, t);
    place(a, { tr: TR.danya, pos: V(DAN_SEAT.x, lerp(DAN_SEAT.y - 0.78 * 0.8 + 0.1, 0, up), DAN_SEAT.z + 0.05 * up), opts: { sit: up < 0.5 }, bob: 0.05 * pulse(34.6, 34.8, t, 0.1, 0.15), arms: true, handR: up < 0.5 ? V(0.12, 0.8, 0.16) : V(0.26, 0.86, 0.08), handL: up < 0.5 ? V(-0.12, 0.8, 0.16) : V(-0.26, 0.86, 0.08) }, t);
    momBed(t); if (t < 37.2) miaBed(t); else miaSit(t, { bob: 0.02 * pulse(37.3, 37.6, t, 0.1, 0.1) });
  }
  // ---- Даня біжить до дверей; рука на засуві ----
  if (id === 'T10' || id === 'T10b') {
    const a = actors.danya, [x, z, mv] = path([[39.85, 0.95, -1.75], [40.9, 1.3, -2.62]], t);
    const o = { tr: TR.danya, pos: V(x, 0, z), flip: -1, bob: mv ? 0.05 * Math.abs(Math.sin(Math.PI * t * 3.4)) : 0, opts: {}, arms: true, yaw: 0 };
    const reach = ss(42.1, 42.6, t), slide = ss(43.0, 43.85, t), tr = 0.004 * Math.sin(t * 37);
    if (t > 41.0) { o.handRW = handW(a, V(0.24, 0.8, 0.05)).lerp(V(1.6 - 0.07 * slide + tr, 1.12, -2.9), reach); }
    place(a, o, t);
    S.bolt.position.x = S.BOLT0 - 0.07 * slide;
    momBed(t); miaSit(t);
  }
  // ---- Мія смикає за рукав ----
  if (id === 'T11' || id === 'T12' || id === 'T12b') {
    const a = actors.danya, turn = ss(45.3, 45.8, t), m = actors.mia, [mx, mz] = path([[44.6, 1.05, -1.6], [45.2, 1.5, -1.95]], t);
    const tug = pulse(45.8, 47.4, t, 0.25, 0.3), jig = 0.015 * Math.sin(t * 16) * tug;
    place(a, { tr: TR.danya, pos: V(1.3, 0, -2.45), arms: true, handRW: id === 'T12b' ? undefined : V(1.7, 1.12, -2.9), handL: V(-0.24, 0.78 + 0.02 * turn, 0.06), lean: -0.04 * turn }, t);
    const sleeve = handW(a, V(-0.24, 0.78, 0.08));
    place(m, { tr: TR.mia, pos: V(mx, 0, mz), arms: true, handRW: tug > 0.02 ? sleeve.clone().add(V(0, jig, 0.02)) : undefined, handL: V(-0.08, 0.86, 0.16) }, t);
    S.teddy.position.copy(handW(m, V(-0.1, 0.78, 0.14))).add(V(0, -0.12, 0));
    if (id === 'T12b') { const look = ss(50.2, 50.9, t); place(a, { tr: TR.danya, pos: V(1.3, 0, -2.45), arms: true, handR: V(0.24, 0.8, 0.05), handL: V(-0.24, 0.8, 0.06), look: [lerp(-0.5, 0.9, look), lerp(0.5, 0, look)] }, t); }
  }
}
// ---------- рендер ----------
{{render}}
window.debugProj = (t) => {
  const id = takeAt(t); update(t, id); const out = { id };
  for (const k in actors) { const a = actors[k]; if (!a.group.visible) continue; const h = headW(a), p = h.clone().project(camera);
    out[k] = [+((p.x + 1) / 2 * 100).toFixed(1), +((1 - p.y) / 2 * 100).toFixed(1), +camera.position.distanceTo(h).toFixed(2)]; }
  out.cam = camera.position.toArray().map((x) => +x.toFixed(2)); return out;
};
window.S = S;
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG: null, snow, snowSeed: ashSeed, flare: null, ash: ASH, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
