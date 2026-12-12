// «Чашка кави» — стосунки + питання, ≈62,5 с, 30 fps. Кухня й вітальня, осінній парк, чашка, що холоне рік. Рушій — із «Трьох ударів».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv, drawCalendar, drawPhone } from './sets.js';
import { makeCard, katyaSpec, katyaSunSpec, husbandSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 62.5, NF = Math.round(END * FPS);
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
const pPhone = pt('#9ab8ff', 0, 0, 0), pLamp = pt('#ffb468', S.LAMP.x, S.LAMP.y, S.LAMP.z + 0.05), pPend = pt('#ffd8a0', S.PEND.x, S.PEND.y, S.PEND.z), pFace = pt('#c8d0e0', 0, 0, 0), pWin = pt('#c8d8ec', S.WIN.x, 1.4, -2.4);
const C = (h) => new THREE.Color(h);
const P = {
  night: { hs: C('#4a5a88'), hg: C('#2a2830'), hi: 1.1, kc: C('#8aa0d8'), ki: 0.5, kd: V(-0.3, 0.6, -0.75), fc: C('#8a9ad6'), fi: 0.25, exp: 2.0, warm: 0, day: 0, face: 0.35, win: 0.15 },
  dusk: { hs: C('#8a98b8'), hg: C('#4a4a50'), hi: 1.4, kc: C('#b0c0e0'), ki: 0.7, kd: V(0.25, 0.55, -0.8), fc: C('#a0aac8'), fi: 0.3, exp: 1.7, warm: 0, day: 0.3, face: 0.3, win: 0.3 },
  grey: { hs: C('#c4ccd8'), hg: C('#6a6660'), hi: 1.5, kc: C('#dce4f0'), ki: 1.0, kd: V(-0.2, 0.6, -0.78), fc: C('#c8ccd4'), fi: 0.3, exp: 1.45, warm: 0, day: 0.7, face: 0.25, win: 0.5 },
  park: { hs: C('#c8d0dc'), hg: C('#6a6a50'), hi: 1.6, kc: C('#f0e8dc'), ki: 1.4, kd: V(-0.5, 0.7, 0.5), fc: C('#d0d4d8'), fi: 0.3, exp: 1.2, warm: 0.3, day: 0.85, face: 0.15, win: 0 },
  warm: { hs: C('#4a5070'), hg: C('#4a3a2c'), hi: 1.1, kc: C('#6a7aa8'), ki: 0.2, kd: V(0.2, 0.6, -0.8), fc: C('#c89a6a'), fi: 0.25, exp: 1.9, warm: 0.7, day: 0, face: 0.25, win: 0 },
  sun: { hs: C('#d8e4f0'), hg: C('#8a7a60'), hi: 1.4, kc: C('#ffe4b8'), ki: 3.2, kd: V(-0.45, 0.5, -0.74), fc: C('#f0dcc0'), fi: 0.3, exp: 1.2, warm: 0.6, day: 1, face: 0.2, win: 0.6 },
  card: { hs: C('#000000'), hg: C('#000000'), hi: 0, kc: C('#000000'), ki: 0, kd: V(0, 1, 0), fc: C('#000000'), fi: 0, exp: 1.0, warm: 0, day: 0, face: 0, win: 0 },
};
function applyLight(a) {
  hemi.color.copy(a.hs); hemi.groundColor.copy(a.hg); hemi.intensity = a.hi;
  key.color.copy(a.kc); key.intensity = a.ki; fill.color.copy(a.fc); fill.intensity = a.fi;
  renderer.toneMappingExposure = a.exp; S.sky.mat.uniforms.day.value = a.day; S.sky.stars.material.opacity = a.day > 0.2 ? 0 : 0.4; S.moon.forEach((o) => (o.visible = a.day < 0.2));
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
actor('katya', katyaSpec, 0.95, '#7d8590');
actor('katyaS', katyaSunSpec, 0.95, '#d9c3a0');
actor('andr', husbandSpec, 1.02, '#2c3d5e');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);

// доріжки відіграшу (§10.4)
const TR = {
  katya: { expr: [[0, 'focus', 0], [4.2, 'worried', 0], [5.4, 'worried', 0.4], [7.2, 'shock', 0.7], [8.0, 'sad', 0.4], [10.9, 'sad', 0], [18.4, 'focus', 0.4], [20.2, 'focus', 0.7], [22.4, 'sad', 0],
    [26.0, 'sad', 0], [27.9, 'worried', 0.3], [32.6, 'sad', 0], [41.0, 'smile', 0], [42.0, 'happy', 0.8], [43.8, 'smile', 0.3], [46.3, 'worried', 0.5], [47.3, 'smile', 0.4], [48.0, 'sad', 0], [54.4, 'smile', 0.2]],
    look: [[0, [0, 0.6]], [4.2, [0.1, 0.4]], [7.2, [0, 0]], [8.0, [0.2, 0.5]], [10.9, [0.8, 0.1]], [18.9, [-0.7, 0.1]], [22.4, [-0.4, 0.5]], [26.0, [0.2, 0]], [27.8, [0.7, 0]], [30.6, [0.2, 0.3]],
      [32.6, [-0.5, 0.5]], [41.0, [-0.7, 0]], [46.3, [-0.3, 0.7]], [46.9, [-0.8, 0]], [48.0, [0, 0.65]]],
    blinks: [3.0, 6.1, 9.6, 12.4, 15.0, 17.6, 21.4, 24.6, 27.2, 30.2, 34.0, 36.6, 42.8, 45.1, 49.4, 51.2, 53.7, 55.8] },
  andr: { expr: [[0, 'sad', 0], [10.9, 'sad', 0], [15.1, 'worried', 0.4], [19.3, 'sad', 0], [20.3, 'focus', 0.3], [22.4, 'sad', 0], [26.0, 'sad', 0], [28.6, 'sad', 0.3], [29.9, 'worried', 0.3],
    [32.6, 'sad', 0], [41.0, 'smile', 0], [41.6, 'happy', 0.5], [42.4, 'smile', 0.3], [48.0, 'sad', 0], [51.9, 'smile', 0.2]],
    look: [[0, [0.6, 0.5]], [14.0, [0.7, 0.1]], [19.3, [0.7, 0.2]], [26.0, [-0.2, 0]], [28.6, [-0.3, 0.6]], [29.9, [-0.7, 0]], [32.6, [-0.6, 0.3]], [41.0, [0.7, 0]], [48.0, [-0.6, 0.3]]],
    blinks: [12.0, 14.6, 17.2, 21.0, 25.3, 28.0, 31.4, 33.8, 43.2, 50.6, 52.4] },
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
const handW = (a, local) => { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); };
const SEAT = (a, x, top, z) => V(x, top - 0.78 * a.scale + 0.1, z);

// ---------- листя в парку (останній Points у сцені — його рухає brender.py; як сніг) ----------
const leafN = 600, leafPos = new Float32Array(leafN * 3), leafSeed = []; let lsd = 13; const lr = () => ((lsd = (lsd * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < leafN; i++) leafSeed.push([lr(), lr(), lr(), lr()]);
const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
const snow = new THREE.Points(leafGeo, new THREE.PointsMaterial({ size: 0.05, map: S.glow, color: '#e0883a', transparent: true, depthWrite: false, opacity: 0.9 })); snow.frustumCulled = false; scene.add(snow);
function updLeaves(t, on) {
  snow.visible = on; if (!on) return; const c = camera.position, B = 9;
  for (let i = 0; i < leafN; i++) { const [a, b, d, e] = leafSeed[i]; let y = (b * 7 - t * (0.45 + 0.3 * e)) % 7; if (y < 0) y += 7;
    leafPos[i * 3] = c.x + ((a * B + 0.15 * Math.sin(t * 0.8 + e * 9)) % B) - B / 2; leafPos[i * 3 + 1] = c.y - 3 + y; leafPos[i * 3 + 2] = c.z + ((d * B + 0.1 * Math.cos(t * 0.7 + a * 9)) % B) - B / 2; }
  leafGeo.attributes.position.needsUpdate = true;
}

// ---------- телефон, календар ----------
let phoneKey = '', calKey = '';
function setPhone(mode, k = 1) { const kk = mode + Math.round(k * 10); if (kk === phoneKey) return; phoneKey = kk; drawPhone(S.phoneCanvas, mode, k); S.phoneTex.needsUpdate = true; S.screenMat.emissiveIntensity = mode === 'off' ? 0.05 : 0.55; }
function setCal(m, mark) { const kk = m + '|' + mark; if (kk === calKey) return; calKey = kk; drawCalendar(S.calCanvas, m, mark); S.calTex.needsUpdate = true; }
const PHONE_T = V(-1.05, 0.758, -1.6), PHONE_L = V(1.95, 0.442, -1.48), CUP0 = V(-1.38, 0.758, -1.9);

// ---------- картка-питання (canvas 720×1280, ≈10 кадр/с) ----------
const KC = S.cardCanvas, kx = KC.getContext('2d'), KW = KC.width, KH = KC.height; let cardKey = '';
function drawCard(t) {
  const q = Math.round(t * 10) / 10, k = String(q); if (k === cardKey) return; cardKey = k;
  const u = q - 57.6, ap = (a, d = 0.5) => ss(a, a + d, u);
  kx.setTransform(1, 0, 0, 1, 0, 0); kx.globalAlpha = 1;
  const g = kx.createLinearGradient(0, 0, 0, KH); g.addColorStop(0, '#3a2c28'); g.addColorStop(0.55, '#5a3e30'); g.addColorStop(1, '#2c2228'); kx.fillStyle = g; kx.fillRect(0, 0, KW, KH);
  const rg = kx.createRadialGradient(KW / 2, 300, 20, KW / 2, 300, 420); rg.addColorStop(0, 'rgba(255,200,140,0.28)'); rg.addColorStop(1, 'rgba(255,200,140,0)'); kx.fillStyle = rg; kx.fillRect(0, 0, KW, KH);
  // чашка з парою
  kx.save(); kx.translate(KW / 2, 300); kx.globalAlpha = ap(0.05, 0.5); kx.lineWidth = 8; kx.strokeStyle = INK; kx.lineJoin = 'round';
  kx.fillStyle = '#e8dcc8'; kx.beginPath(); kx.ellipse(0, 92, 150, 26, 0, 0, 7); kx.fill(); kx.stroke();
  kx.fillStyle = '#f4f0e8'; kx.beginPath(); kx.moveTo(-95, -40); kx.lineTo(95, -40); kx.lineTo(80, 80); kx.quadraticCurveTo(0, 100, -80, 80); kx.closePath(); kx.fill(); kx.stroke();
  kx.fillStyle = '#d6453a'; kx.fillRect(-90, 0, 180, 22); kx.beginPath(); kx.arc(112, 10, 34, -1.3, 1.5); kx.lineWidth = 16; kx.stroke(); kx.lineWidth = 8;
  kx.fillStyle = '#4a2a16'; kx.beginPath(); kx.ellipse(0, -40, 95, 16, 0, 0, 7); kx.fill(); kx.stroke();
  kx.strokeStyle = 'rgba(255,255,255,0.7)'; kx.lineWidth = 9; kx.lineCap = 'round';
  for (const s of [-1, 0, 1]) { kx.beginPath(); const o = Math.sin(q * 2 + s) * 10; kx.moveTo(s * 40, -70); kx.bezierCurveTo(s * 40 + 25 + o, -110, s * 40 - 25 - o, -150, s * 40 + o, -190); kx.stroke(); }
  kx.restore(); kx.globalAlpha = 1;
  const txt = (s, y, size, col, a, stroke = 10) => { kx.globalAlpha = a; kx.font = `900 ${size}px Inter, sans-serif`; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.lineJoin = 'round'; kx.lineWidth = stroke; kx.strokeStyle = '#141418'; kx.strokeText(s, KW / 2, y + 20 * (1 - a)); kx.fillStyle = col; kx.fillText(s, KW / 2, y + 20 * (1 - a)); kx.globalAlpha = 1; };
  txt('ВИ ВІРИТЕ,', 520, 76, '#f6f0e6', ap(0.2)); txt('ЩО МОЖНА?', 610, 76, '#ffc878', ap(0.5));
  const btn = (x, label, col, a) => { kx.globalAlpha = a; const s = 0.85 + 0.15 * a; kx.save(); kx.translate(x, 735); kx.scale(s, s); kx.beginPath(); kx.roundRect(-130, -48, 260, 96, 48); kx.fillStyle = col; kx.fill(); kx.lineWidth = 8; kx.strokeStyle = INK; kx.stroke();
    kx.font = '900 54px Inter, sans-serif'; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.fillStyle = '#ffffff'; kx.fillText(label, 0, 3); kx.restore(); kx.globalAlpha = 1; };
  btn(KW / 2 - 160, 'ТАК', '#3a9a5a', ap(1.3, 0.4)); btn(KW / 2 + 160, 'НІ', '#c8443a', ap(1.6, 0.4));
  txt('Пишіть у коментарях', 1110, 46, '#f6f0e6', ap(2.2), 8); 
  S.cardTex.needsUpdate = true;
}

// ---------- дублі й камера (§13, §14) ----------
const PK = S.PX;
const TAKES = {
  T1: { t0: 0, t1: 4.2, light: 'night', expK: 0.45, aim: V(-1.05, 0.8, -1.6), keys: [[-0.2, V(-0.9, 1.02, -1.3), V(-1.05, 0.76, -1.62), 36, 0.5], [4.4, V(-0.97, 0.95, -1.42), V(-1.05, 0.76, -1.62), 30, 0.55]] },
  T2: { t0: 4.2, t1: 8.4, light: 'night', aim: V(-1.4, 1, -2.2), keys: [[4.0, V(-1.2, 1.2, -0.6), V(-1.4, 1.06, -2.3), 38, 0.35], [8.6, V(-1.24, 1.18, -0.9), V(-1.4, 1.08, -2.3), 35, 0.4]] },
  T3: { t0: 8.4, t1: 10.9, light: 'night', aim: V(0.3, 1.6, -2.9), keys: [[8.2, V(0.14, 1.6, -1.95), V(0.32, 1.68, -2.98), 36, 0.3], [11.1, V(0.2, 1.63, -2.2), V(0.32, 1.68, -2.98), 32, 0.35]] },
  T4: { t0: 10.9, t1: 14.0, light: 'dusk', aim: V(1.6, 0.9, -2), keys: [[10.7, V(1.62, 1.5, 2.2), V(1.62, 0.9, -1.9), 46, 0.15], [14.2, V(1.62, 1.47, 1.8), V(1.62, 0.9, -1.9), 45, 0.15]] },
  T5: { t0: 14.0, t1: 16.8, light: 'dusk', aim: V(1, 1.3, -1.5), keys: [[13.8, V(1.78, 1.38, -0.55), V(1.05, 1.33, -1.95), 36, 0.35], [17.0, V(1.74, 1.38, -0.7), V(1.05, 1.33, -1.95), 33, 0.4]] },
  T6: { t0: 16.8, t1: 19.3, light: 'dusk', aim: V(2.3, 1.2, -2.4), keys: [[16.6, V(1.75, 1.26, -1.2), V(2.3, 1.18, -2.4), 34, 0.4], [19.5, V(1.78, 1.25, -1.35), V(2.3, 1.18, -2.4), 31, 0.45]] },
  T7: { t0: 19.3, t1: 22.4, light: 'dusk', aim: V(1.6, 1, -2), keys: [[19.1, V(1.6, 1.35, 1.7), V(1.6, 1.05, -1.8), 44, 0.2], [22.6, V(1.6, 1.33, 1.4), V(1.6, 1.08, -1.8), 43, 0.2]] },
  T8: { t0: 22.4, t1: 26.0, light: 'grey', expK: 0.55, aim: V(-1.1, 0.8, -1.7), keys: [[22.2, V(-1.32, 1.04, -1.12), V(-1.03, 0.77, -1.64), 40, 0.45], [26.2, V(-1.27, 1.0, -1.2), V(-1.03, 0.77, -1.64), 36, 0.5]] },
  T9: { t0: 26.0, t1: 29.7, light: 'park', aim: V(PK, 1, -6), keys: [[25.6, V(PK, 1.5, -3.6), V(PK, 1.05, -8.4), 48, 0.15], [29.9, V(PK + 0.05, 1.46, -0.6), V(PK, 1.05, -5.4), 46, 0.15]] },
  T10: { t0: 29.7, t1: 32.6, light: 'park', aim: V(PK, 1, -4), keys: [[29.5, V(PK + 1.3, 1.4, -1.7), V(PK + 0.1, 1.22, -4.6), 40, 0.3], [33.0, V(PK + 1.2, 1.4, -0.3), V(PK + 0.1, 1.22, -3.2), 38, 0.3]] },
  T11: { t0: 32.6, t1: 35.6, light: 'grey', aim: V(-1.2, 0.9, -1.9), keys: [[32.2, V(-0.9, 1.35, 1.0), V(-1.0, 0.95, -1.85), 44, 0.2], [35.8, V(-0.92, 1.33, 0.7), V(-1.02, 0.95, -1.85), 42, 0.2]] },
  T12: { t0: 35.6, t1: 39.0, light: 'grey', aim: V(-1.38, 0.8, -1.9), keys: [[35.4, V(-1.24, 0.96, -1.42), V(-1.38, 0.82, -1.9), 34, 0.5], [39.3, V(-1.3, 0.92, -1.58), V(-1.38, 0.81, -1.9), 30, 0.55]] },
  T13: { t0: 39.0, t1: 41.0, light: 'grey', aim: V(-0.45, 1.5, -2.9), keys: [[38.7, V(-0.4, 1.5, -2.05), V(-0.45, 1.55, -2.99), 40, 0.3], [41.3, V(-0.42, 1.52, -2.2), V(-0.45, 1.55, -2.99), 38, 0.3]] },
  T14: { t0: 41.0, t1: 44.0, light: 'warm', aim: V(1.75, 1, -2.4), keys: [[40.7, V(1.75, 1.2, 1.5), V(1.75, 0.95, -2.3), 44, 0.2], [44.2, V(1.75, 1.18, 1.15), V(1.75, 0.96, -2.3), 42, 0.2]] },
  T15: { t0: 44.0, t1: 46.0, light: 'warm', expK: 1.3, aim: V(1.95, 0.5, -1.5), keys: [[43.8, V(2.06, 0.72, -1.1), V(1.95, 0.44, -1.48), 32, 0.55], [46.2, V(2.04, 0.7, -1.16), V(1.95, 0.44, -1.48), 29, 0.6]] },
  T16: { t0: 46.0, t1: 48.0, light: 'warm', aim: V(2.25, 1.2, -2.4), keys: [[45.8, V(1.88, 1.25, -1.3), V(2.25, 1.18, -2.4), 34, 0.4], [48.4, V(1.92, 1.24, -1.45), V(2.25, 1.18, -2.4), 31, 0.45]] },
  T17: { t0: 48.0, t1: 50.1, light: 'sun', aim: V(-0.45, 1.5, -2.9), keys: [[47.6, V(-0.36, 1.52, -2.05), V(-0.45, 1.55, -2.99), 40, 0.3], [50.3, V(-0.42, 1.53, -2.3), V(-0.45, 1.55, -2.99), 36, 0.3]] },
  T18: { t0: 50.1, t1: 53.0, light: 'sun', aim: V(-1.2, 0.9, -1.9), keys: [[49.9, V(-0.85, 1.35, 1.0), V(-0.98, 0.98, -1.9), 44, 0.2], [53.2, V(-0.88, 1.33, 0.7), V(-1.0, 0.98, -1.9), 42, 0.2]] },
  T19: { t0: 53.0, t1: 55.1, light: 'sun', aim: V(-1.4, 1.1, -2.3), keys: [[52.8, V(-1.25, 1.06, -1.2), V(-1.4, 1.08, -2.3), 32, 0.4], [55.3, V(-1.27, 1.06, -1.35), V(-1.4, 1.08, -2.3), 28, 0.45]] },
  T20: { t0: 55.1, t1: 57.6, light: 'sun', aim: V(-1.38, 0.85, -1.9), keys: [[54.9, V(-1.2, 0.98, -1.4), V(-1.38, 0.83, -1.92), 34, 0.45], [57.8, V(-1.22, 0.99, -1.48), V(-1.38, 0.86, -1.95), 32, 0.5]] },
  T21: { t0: 57.6, t1: END, light: 'card', aim: V(0, 1.6, 30), keys: [[57.2, V(0, 1.6, 25.9), V(0, 1.6, 30), 40, 0], [END + 0.2, V(0, 1.6, 26.2), V(0, 1.6, 30), 40, 0]] },
};
const ORDER = Object.keys(TAKES);
const DISS = [[26.0, 0.8, 'T8', 'T9'], [32.6, 0.8, 'T10', 'T11'], [39.0, 0.6, 'T12', 'T13'], [41.0, 0.6, 'T13', 'T14'], [48.0, 0.8, 'T16', 'T17'], [57.6, 0.8, 'T20', 'T21']];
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
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T21';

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
const KATYA_T = (a) => SEAT(a, -1.4, 0.48, -2.32), KATYA_S = (a) => SEAT(a, 2.25, 0.54, -2.38), ANDR_S = (a) => SEAT(a, 1.25, 0.54, -2.38);
const KHR = V(-1.28, 0.8, -2.04), KHL = V(-1.52, 0.8, -2.04);
function katyaTable(a, t, o = {}) { place(a, Object.assign({ tr: TR.katya, pos: KATYA_T(a), opts: { sit: true }, arms: true }, o), t); return a; }
function steam(base, k, t) {
  S.steam.forEach((s, i) => { const u = (t * 0.32 + i / S.steam.length) % 1; s.visible = k > 0.01;
    s.position.set(base.x + 0.014 * Math.sin(t * 1.7 + i * 2) * (0.4 + u), base.y + 0.1 + u * 0.24, base.z + 0.01 * Math.cos(t * 1.3 + i));
    s.scale.setScalar(0.05 + u * 0.09); s.material.opacity = k * 0.3 * Math.sin(Math.PI * u); s.material.rotation = i + t * 0.3; });
}
function cupAt(p, show = true) { S.cup.visible = show; S.cup.position.copy(p); S.cup.rotation.set(0, -0.6, 0); }

function update(t, tid) {
  const T = TAKES[tid], id = tid;
  hideAll();
  if (id === 'T21') drawCard(t);
  // камера
  const c = camAt(T, t);
  const hand = V(0.003 * Math.sin(2.1 * t) + 0.002 * Math.sin(3.7 * t + 1), 0.003 * Math.sin(1.7 * t + 2), 0.002 * Math.sin(2.9 * t)).multiplyScalar(id === 'T21' ? 0 : 1);
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (id !== 'T21') camera.rotateZ(THREE.MathUtils.degToRad(0.4 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = null; grade.uniforms.flash.value = 0;
  // світло
  const lt = T.light, L = applyLight(P[lt]);
  grade.uniforms.warm.value = L.warm; renderer.toneMappingExposure *= T.expK || 1;
  aimKey(L, T.aim); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  pFace.intensity = L.face; pFace.position.copy(camera.position).add(V(0, 0.4, 0)); pWin.intensity = L.win; pWin.color.set(lt === 'sun' ? '#ffe0b0' : '#c8d8ec');
  const lampOn = lt === 'warm'; pLamp.intensity = lampOn ? 2.6 : 0; S.shadeMat.emissiveIntensity = lampOn ? 1.6 : 0;
  pPend.intensity = 0; S.bulbMat.emissiveIntensity = 0; pPhone.intensity = 0;
  S.cardMat.emissiveIntensity = 0.95;
  updLeaves(t, id === 'T9' || id === 'T10');
  // реквізит за замовчуванням
  S.phone.visible = true; S.phone.position.copy(PHONE_T); S.phone.rotation.set(0, 0.25, 0); setPhone('off');
  cupAt(CUP0, false); steam(CUP0, 0, t); S.coffee.visible = true;
  setCal(0, false);

  // ---- хук: телефон світиться вночі ----
  if (id === 'T1') {
    const buzz = pulse(0.15, 0.7, t, 0.05, 0.05) + pulse(1.4, 1.95, t, 0.05, 0.05);
    S.phone.position.x += 0.0025 * Math.sin(t * 210) * buzz; S.phone.rotation.y = 0.25 + 0.03 * Math.sin(t * 170) * buzz;
    setPhone('msg', ss(0.1, 0.4, t)); pPhone.intensity = 0.12; pPhone.position.copy(PHONE_T).add(V(0, 0.12, 0.02));
    katyaTable(actors.katya, t, { handRW: KHR, handLW: KHL });
  }
  // ---- Катя читає повідомлення ----
  if (id === 'T2' || id === 'T3') {
    const a = katyaTable(actors.katya, t, { handRW: V(-1.33, 0.98, -2.0), handLW: V(-1.47, 0.98, -2.0) });
    S.phone.position.set(-1.4, 1.0, -2.0); S.phone.rotation.set(-1.2, 0, 0); setPhone('msg', 1);
    pPhone.intensity = 0.2; pPhone.position.set(-1.4, 1.06, -2.12);
  }
  // ---- вітальня: Андрій стоїть, Катя на дивані ----
  if (id === 'T4' || id === 'T5' || id === 'T6' || id === 'T7') {
    S.phone.position.copy(PHONE_L); S.phone.rotation.set(0, -0.3, 0);
    const k = actors.katya, an = actors.andr, rise = id === 'T7' ? ss(19.5, 20.1, t) : 0, sp = KATYA_S(k), up = V(2.05, 0, -2.0);
    const kp = sp.clone().lerp(up, rise), ko = { tr: TR.katya, pos: kp, opts: { sit: rise < 0.5 }, arms: true, handR: V(0.18, 0.72, 0.2), handL: V(-0.18, 0.72, 0.2), bob: 0.04 * pulse(19.7, 19.9, t, 0.1, 0.15) };
    if (rise > 0.5) { const f = ss(20.05, 20.3, t) * (1 - ss(22.0, 22.3, t)); ko.handR = V(0.24, 0.8, 0.05).lerp(V(0.3, 1.52, 0.16), f); ko.handL = V(-0.24, 0.8, 0.05); }
    place(k, ko, t);
    const gest = id === 'T5' ? pulse(15.1, 16.3, t, 0.3, 0.4) : 0;
    place(an, { tr: TR.andr, pos: V(1.05, 0, -1.95), lean: 0.03, arms: true, handR: V(0.24, 0.8, 0.05).lerp(V(0.32, 1.02, 0.22), gest), handL: V(-0.24, 0.8, 0.05).lerp(V(-0.3, 1.0, 0.22), gest) }, t);
  }
  // ---- телефон екраном догори ----
  if (id === 'T8') {
    const an = actors.andr, put = ss(22.7, 23.35, t), away = ss(23.45, 24.0, t);
    const start = V(-0.72, 1.02, -1.42), onT = PHONE_T.clone().add(V(0, 0.03, 0));
    const ph = start.clone().lerp(onT, put); S.phone.position.copy(put < 1 ? ph.clone().add(V(0, -0.03, 0)) : PHONE_T); S.phone.rotation.set(0, 0.25 * put, 0);
    setPhone('lock', 1); pPhone.intensity = 0.05; pPhone.position.copy(PHONE_T).add(V(0, 0.12, 0.02));
    const hw = ph.clone().add(V(0.03, 0.02, 0.02)).lerp(V(-0.4, 1.35, -1.35), away);
    place(an, { tr: TR.andr, pos: V(-0.62, 0, -1.42), arms: true, handLW: hw }, t);
    katyaTable(actors.katya, t);
  }
  // ---- парк ----
  if (id === 'T9' || id === 'T10') {
    S.phone.visible = false;
    const z = lerp(-8.6, -3.0, clamp((t - 26.0) / 6.6, 0, 1)), ph = t * 1.9;
    const bob = 0.03 * Math.abs(Math.sin(Math.PI * ph)), bob2 = 0.03 * Math.abs(Math.sin(Math.PI * ph + 1.3));
    place(actors.katya, { tr: TR.katya, pos: V(PK - 0.4, 0, z), bob, lean: 0.02 * Math.sin(Math.PI * ph), arms: true, handR: V(0.24, 0.78 + 0.04 * Math.sin(Math.PI * ph), 0.06), handL: V(-0.24, 0.78 - 0.04 * Math.sin(Math.PI * ph), 0.06) }, t);
    place(actors.andr, { tr: TR.andr, pos: V(PK + 0.4, 0, z + 0.15), bob: bob2, lean: 0.02 * Math.sin(Math.PI * ph + 1.3), arms: true, handR: V(0.2, 0.75, 0.12), handL: V(-0.2, 0.75, 0.12) }, t);
  }
  // ---- ранки: чашка, що холоне ----
  if (id === 'T11' || id === 'T12') {
    const k = katyaTable(actors.katya, t), an = actors.andr, put = ss(33.2, 34.3, t), away = ss(34.6, 35.3, t);
    const cs = V(-0.84, 0.98, -1.68), lift = CUP0.clone().add(V(0, 0.07, 0));
    const cp = put < 0.8 ? cs.clone().lerp(lift, put / 0.8) : lift.clone().lerp(CUP0, (put - 0.8) / 0.2);
    cupAt(id === 'T12' ? CUP0 : cp); steam(S.cup.position, id === 'T11' ? 1 : 1 - ss(36.0, 37.6, t), t);
    if (id === 'T11') place(an, { tr: TR.andr, pos: V(-0.6, 0, -1.75), arms: true, handLW: cp.clone().add(V(0.06, 0.05, 0.02)).lerp(V(-0.78, 0.8, -1.7), away) }, t);
  }
  // ---- календар: одинадцять місяців ----
  if (id === 'T13') setCal(Math.min(11, Math.floor(ss(39.15, 40.85, t) * 11 + (t > 39.15 ? 1 : 0))), false);
  if (id === 'T17') { setCal(12, true); }
  // ---- вечір: сміх на дивані ----
  if (id === 'T14' || id === 'T15' || id === 'T16') {
    S.phone.position.copy(PHONE_L); S.phone.rotation.set(0, -0.3, 0);
    const k = actors.katya, an = actors.andr, laugh = pulse(42.0, 43.6, t, 0.1, 0.4), jg = 0.02 * Math.sin(t * 18) * laugh, gest = pulse(41.2, 42.2, t, 0.25, 0.3);
    place(k, { tr: TR.katya, pos: KATYA_S(k), opts: { sit: true }, bob: Math.abs(jg), lean: -0.04 * laugh, arms: true, handR: V(0.2, 0.74, 0.2), handL: V(-0.16, 0.86 + 0.06 * laugh, 0.22) }, t);
    place(an, { tr: TR.andr, pos: ANDR_S(an), opts: { sit: true }, lean: 0.03, arms: true, handR: V(0.24, 0.76, 0.12).lerp(V(0.36, 1.08, 0.25), gest), handL: V(-0.2, 0.74, 0.2) }, t);
  }
  // ---- фінал: сонячний ранок, рівно рік ----
  if (id === 'T18' || id === 'T19' || id === 'T20') {
    const k = actors.katyaS, an = actors.andr, put = ss(50.5, 51.5, t), away = ss(51.8, 52.6, t);
    const cs = V(-0.84, 0.98, -1.68), lift = CUP0.clone().add(V(0, 0.07, 0));
    let cp = put < 0.8 ? cs.clone().lerp(lift, put / 0.8) : lift.clone().lerp(CUP0, (put - 0.8) / 0.2);
    const reach = ss(55.2, 55.65, t), hold = ss(55.9, 56.7, t);
    if (id !== 'T18') cp = CUP0.clone().add(V(0, 0.07 * hold, -0.06 * hold));
    cupAt(cp); steam(cp, 1, t);
    const o = {};
    if (id === 'T20') { const R0 = V(-1.3, 0.62, -2.1), L0 = V(-1.5, 0.62, -2.1); o.handRW = R0.lerp(cp.clone().add(V(0.055, 0.045, 0.0)), reach); o.handLW = L0.lerp(cp.clone().add(V(-0.055, 0.045, 0.0)), reach); }
    katyaTable(k, t, o);
    if (id === 'T18') place(an, { tr: TR.andr, pos: V(-0.6, 0, -1.75).lerp(V(-0.15, 0, -2.45), away), bob: 0.02 * Math.abs(Math.sin(t * 9)) * (away > 0 && away < 1 ? 1 : 0), arms: true, handLW: put < 1 ? cp.clone().add(V(0.06, 0.05, 0.02)) : undefined }, t);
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
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG: null, snow, snowSeed: leafSeed, flare: null, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
