// «Таємна майстерня Святого Миколая» — ≈63 с, 30 fps. 10 дублів (§14). Рушій — із «Миколая» / «Кота-продавця».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, nikSpec, elfSpec, tarasSpec, granSpec, solSpec, ostapSpec, friendSpec, mariaSpec, dadSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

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

// ---------- світло (§5): майстерня — тепле (піч, лампи, гірлянди); надворі — місяць і вікна ----------
const hemi = new THREE.HemisphereLight('#ffd8b0', '#4a3020', 1.0); scene.add(hemi);
const key = new THREE.DirectionalLight('#ffe0b8', 1.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#9aaee6', 0.3); scene.add(fill, fill.target);
const pt = (c, x, y, z) => { const l = new THREE.PointLight(c, 0, 0, 2); l.position.set(x, y, z); scene.add(l); return l; };
const pFire = pt('#ff8a3a', S.firePos.x, S.firePos.y + 0.2, S.firePos.z + 0.3), pLampA = pt('#ffd59a', 0.6, 2.15, 0.35), pLampB = pt('#ffd59a', 1.5, 2.15, 0.35);
const pMir = pt('#9ab8ff', 1.75, 1.5, -2.4), pDesk = pt('#ffc880', -1.4, 1.6, -0.6), pLan = pt('#ffb050', 0, 0, 0), pMatch = pt('#ffa040', 0, 0, 0);
const pHillWin = pt('#ffb860', S.hillWinPos.x, S.hillWinPos.y, S.hillWinPos.z + 0.6), pHillLamp = pt('#ffc070', S.hillLamp.x, S.hillLamp.y, S.hillLamp.z);
const pDoor = pt('#ffb860', -59.15, 1.4, 0.2), pStreet = pt('#ffc070', S.houseLamp.x, S.houseLamp.y, S.houseLamp.z);
const C = (h) => new THREE.Color(h);
const P = {
  work: { hs: C('#ffd8b0'), hg: C('#4a3020'), hi: 0.85, kc: C('#ffe0b8'), ki: 1.3, kd: V(-0.35, 1, 0.55), fc: C('#c8b0ff'), fi: 0.25, fire: 6, lamp: 2.4, mir: 1.4, desk: 2.2, hw: 0, hl: 0, door: 0, street: 0, exp: 1.05, day: 0 },
  hill: { hs: C('#7a8cc4'), hg: C('#1a2140'), hi: 0.75, kc: C('#a9bcff'), ki: 0.55, kd: V(-0.5, 0.8, 0.6), fc: C('#9aaee6'), fi: 0.8, fire: 0, lamp: 0, mir: 0, desk: 0, hw: 6, hl: 5, door: 0, street: 0, exp: 0.95, day: 0 },
  home: { hs: C('#7a8cc4'), hg: C('#1a2140'), hi: 0.75, kc: C('#a9bcff'), ki: 0.55, kd: V(-0.5, 0.8, 0.6), fc: C('#9aaee6'), fi: 0.8, fire: 0, lamp: 0, mir: 0, desk: 0, hw: 0, hl: 0, door: 0, street: 8, exp: 0.95, day: 0 },
};
function applyLight(a, b = a, m = 0) {
  const L = {}; for (const k in a) L[k] = a[k].isColor ? a[k].clone().lerp(b[k], m) : a[k].isVector3 ? a[k].clone().lerp(b[k], m).normalize() : lerp(a[k], b[k], m);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
  key.color.copy(L.kc); key.intensity = L.ki; fill.color.copy(L.fc); fill.intensity = L.fi;
  pFire.intensity = L.fire; pLampA.intensity = pLampB.intensity = L.lamp; pMir.intensity = L.mir; pDesk.intensity = L.desk;
  pHillWin.intensity = L.hw; pHillLamp.intensity = L.hl; pDoor.intensity = L.door; pStreet.intensity = L.street;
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
actor('nik', nikSpec, 1.1, '#a8232f');
actor('e1', elfSpec('#2f8a4a', '#4aaa66', '#c0392b', '#f4f0e6'), 0.6, '#2f8a4a');
actor('e2', elfSpec('#c0392b', '#e05a4a', '#2f8a4a', '#f2c94c'), 0.6, '#c0392b');
actor('e3', elfSpec('#3f6db3', '#6a95d6', '#f2c94c', '#f4f0e6'), 0.6, '#3f6db3');
actor('dad', dadSpec, 1.0, '#5a6a4a');
actor('maria', mariaSpec, 0.62, '#e86a9a');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);
// картки для видінь у дзеркалі (поза сценою — малюються у canvas дзеркала)
const VC = { taras: makeCard(tarasSpec), gran: makeCard(granSpec), sol: makeCard(solSpec), ostap: makeCard(ostapSpec), friend: makeCard(friendSpec), maria: makeCard(mariaSpec) };

// доріжки відіграшу (§10.4): [час, вираз, сила]; погляд [час, [x,y]]; кліпання
const TR = {
  nik: { expr: [[0, 'focus', 0], [5.2, 'smile', 0.4], [12.0, 'focus', 0.3], [39.0, 'squint', 0.6], [43.6, 'happy', 0.7], [45.6, 'focus', 0.5], [47.0, 'sad', 0.6], [50.4, 'sad', 0.8], [55.0, 'focus', 0.6], [56.2, 'smile', 0.6]],
    look: [[0, [0, 0.6]], [5.2, [0.4, 0]], [12.0, [0, 0.6]], [38.8, [0.8, 0]], [45.6, [0, 0.7]], [53.0, [-0.3, 0.2]], [55.0, [0.3, 0.7]], [56.6, [-0.7, 0]]],
    blinks: [2.0, 7.3, 11.0, 16.0, 20.5, 26.2, 30.5, 34.6, 41.0, 48.2, 51.8, 54.2, 57.4] },
  e1: { expr: [[0, 'smile', 0], [6.9, 'focus', 0.5], [8.4, 'worried', 0.5], [9.6, 'happy', 0.8], [10.6, 'proud', 0.5], [13.6, 'smile', 0.5], [19.4, 'happy', 0.8], [22.2, 'smile', 0.6],
    [33.5, 'proud', 0.6], [35.4, 'shock', 0.8], [36.4, 'worried', 0.6], [38.2, 'focus', 0.4], [43.4, 'happy', 0.9], [45.6, 'smile', 0.4]],
    look: [[0, [0.3, 0]], [6.9, [0.4, 0.6]], [10.6, [0, 0]], [13.6, [0.8, -0.3]], [19.4, [0.3, 0.6]], [33.5, [0, 0]], [35.4, [0, 0.8]], [37.4, [0.8, -0.2]], [43.4, [0, 0]]],
    blinks: [1.8, 5.6, 12.3, 17.4, 21.2, 27.0, 31.6, 34.6, 40.2, 44.8, 49.0] },
  e2: { expr: [[0, 'smile', 0], [9.4, 'happy', 0.8], [19.4, 'happy', 0.7], [24.2, 'proud', 0.6], [26.6, 'smile', 0.6], [36.0, 'worried', 0.6], [38.6, 'squint', 0.6], [40.6, 'shock', 0.6], [43.4, 'happy', 0.9], [44.6, 'proud', 0.8]],
    look: [[0, [0, 0]], [9.4, [-0.3, 0.6]], [24.2, [0, 0]], [27.5, [0.8, -0.3]], [36.0, [-0.6, 0.6]], [38.6, [0.8, -0.2]], [43.4, [0, 0]]],
    blinks: [3.2, 8.0, 14.5, 20.6, 25.8, 29.6, 33.0, 37.6, 42.0, 46.0] },
  e3: { expr: [[0, 'focus', 0], [19.4, 'happy', 0.7], [20.5, 'focus', 0.5], [21.6, 'smile', 0.6], [22.1, 'happy', 0.8], [31.6, 'happy', 0.9], [36.0, 'shock', 0.6], [37.2, 'squint', 0.5], [43.4, 'happy', 0.9]],
    look: [[0, [0, 0.8]], [19.4, [0, 0]], [20.5, [0.4, 0.7]], [21.6, [0, 0]], [31.4, [0, 0.8]], [32.2, [0, 0]], [36.0, [-0.5, 0.4]], [43.4, [0, 0]]],
    blinks: [2.6, 7.7, 13.1, 18.0, 23.0, 28.3, 33.8, 39.5, 45.2] },
  dad: { expr: [[0, 'smile', 0], [61.6, 'happy', 0.8]], look: [[0, [0, 0]]], blinks: [60.0, 62.6] },
  maria: { expr: [[0, 'sad', 0], [59.9, 'shock', 0.7], [60.9, 'happy', 0.9]], look: [[0, [0.3, 0.2]], [59.9, [0.6, 0.3]], [61.0, [0.5, 0]]], blinks: [58.9, 62.2] },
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
const sparkle = new THREE.Group(); scene.add(sparkle); { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd76a', emissiveIntensity: 6, metalness: 0.8, roughness: 0.2 });
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 18; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.007 + r() * 0.006), m); s.position.set((r() - 0.5) * 0.4, (r() - 0.5) * 0.25, (r() - 0.5) * 0.3); sparkle.add(s); } }
// сніг надворі (останній Points у сцені — його рухає brender.py)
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

// ---------- чарівне дзеркало: видіння малюються в canvas (≈15 кадр/с) ----------
const MC = S.mirCanvas, mx = MC.getContext('2d'), MW = MC.width, MH = MC.height;
let mirKey = '';
let msd = 11; const mr = () => ((msd = (msd * 16807) % 2147483647) / 2147483647);
const mstars = Array.from({ length: 60 }, () => [mr(), mr(), mr(), mr()]);
function cardAt(c, x, feetY, h, expr = 'smile', o = {}) {             // намалювати картку: x — центр, feetY — ступні, h — висота картки в px
  c.draw(expr, o.lid || 0, o.look || [0, 0], o.opts || {}); const img = c.mesh.material.map.image, w = h / 2;
  mx.save(); mx.translate(x, feetY + h * (36 / 1536)); if (o.flip) mx.scale(-1, 1); if (o.rot) mx.rotate(o.rot); mx.drawImage(img, -w / 2, -h, w, h); mx.restore();
}
function mist(t, a) {                                                    // вихор туману
  mx.save(); mx.globalAlpha = a; mx.translate(MW / 2, MH / 2);
  for (let i = 0; i < 26; i++) { const ang = t * (0.6 + (i % 5) * 0.12) + i * 2.4, r = 40 + (i * 37) % 260; const g = mx.createRadialGradient(Math.cos(ang) * r, Math.sin(ang) * r * 1.3, 0, Math.cos(ang) * r, Math.sin(ang) * r * 1.3, 120);
    g.addColorStop(0, i % 3 ? 'rgba(170,190,255,0.35)' : 'rgba(255,230,170,0.3)'); g.addColorStop(1, 'rgba(170,190,255,0)'); mx.fillStyle = g; mx.fillRect(-MW, -MH, MW * 2, MH * 2); }
  mx.restore();
}
function sky(top, bot, h = MH) { const g = mx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); mx.fillStyle = g; mx.fillRect(0, 0, MW, h); }
function house(x, y, w, h, col, roof) { mx.fillStyle = col; mx.fillRect(x, y - h, w, h); mx.strokeStyle = INK; mx.lineWidth = 5; mx.strokeRect(x, y - h, w, h);
  mx.beginPath(); mx.moveTo(x - 10, y - h); mx.lineTo(x + w / 2, y - h - h * 0.5); mx.lineTo(x + w + 10, y - h); mx.closePath(); mx.fillStyle = roof; mx.fill(); mx.stroke(); }
const VIS = [[14.6, 19.3, 'cross'], [27.5, 31.2, 'cards'], [37.4, 40.45, 'think'], [40.45, 43.4, 'tang'], [49.2, 53.3, 'window']];
function drawMirror(t) {
  const v = VIS.find(([a, b]) => t >= a && t < b), q = Math.round(t * 15) / 15, k = (v ? v[2] : 'idle') + '|' + q;
  if (k === mirKey) return; mirKey = k;
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalAlpha = 1;
  const kind = v ? v[2] : 'idle', u = v ? q - v[0] : 0;
  if (kind === 'idle' || kind === 'think') { sky('#1e2c5a', '#3a2a5a'); mist(q, 1); }
  if (kind === 'cross') {                                                // Тарас переводить бабусю через дорогу
    sky('#bfe0ff', '#fff4dc', 360); house(20, 360, 140, 150, '#f2d4a0', '#a8232f'); house(190, 360, 120, 120, '#c8e0c0', '#3f6db3'); house(340, 360, 160, 170, '#f4c8c8', '#5a4a3a');
    mx.fillStyle = '#e8eef6'; mx.fillRect(0, 360, MW, MH - 360); mx.fillStyle = '#6a6e78'; mx.fillRect(0, 430, MW, 160);
    mx.fillStyle = '#f4f4f4'; for (let i = 0; i < 8; i++) mx.fillRect(40 + i * 58, 440, 34, 140);
    mx.fillStyle = '#2a2a30'; mx.fillRect(452, 250, 14, 190); mx.fillRect(436, 200, 46, 80); mx.fillStyle = '#4ad66a'; mx.beginPath(); mx.arc(459, 258, 14, 0, 7); mx.fill();
    const x = lerp(110, 310, ss(0.2, 4.4, u)), bob = 4 * Math.abs(Math.sin(u * 6));
    cardAt(VC.gran, x - 30, 600 - bob, 400, u > 1.5 ? 'smile' : 'focus', { look: [0.6, 0] }); cardAt(VC.taras, x + 80, 610 - bob * 0.8, 320, 'smile', { look: [-0.6, 0] });
  }
  if (kind === 'cards') {                                                // Соломійка малює листівки для лікарні
    sky('#ffe8c8', '#f6d2a6'); mx.fillStyle = '#bfe0ff'; mx.fillRect(280, 70, 200, 190); mx.strokeStyle = INK; mx.lineWidth = 8; mx.strokeRect(280, 70, 200, 190);
    mx.fillStyle = '#ffffff'; mx.fillRect(320, 130, 120, 110); mx.fillStyle = '#d6453a'; mx.fillRect(370, 150, 20, 60); mx.fillRect(350, 170, 60, 20); mx.lineWidth = 4; mx.strokeRect(320, 130, 120, 110);
    cardAt(VC.sol, 170, 700, 460, u < 1.8 ? 'focus' : 'happy', { look: u < 1.8 ? [0.3, 0.8] : [0.6, -0.2] });
    mx.fillStyle = '#a8743a'; mx.fillRect(0, 470, MW, 40); mx.fillStyle = '#7a5434'; mx.fillRect(0, 510, MW, 200); mx.strokeStyle = INK; mx.lineWidth = 6; mx.strokeRect(-5, 470, MW + 10, 40);
    const heart = (x, y, s, c) => { mx.save(); mx.translate(x, y); mx.scale(s, s); mx.beginPath(); mx.moveTo(0, 12); mx.bezierCurveTo(-26, -6, -14, -26, 0, -12); mx.bezierCurveTo(14, -26, 26, -6, 0, 12); mx.fillStyle = c; mx.fill(); mx.restore(); };
    for (const [x, c] of [[300, '#e86a9a'], [380, '#3f7fc9'], [440, '#f2c94c']]) { mx.fillStyle = '#fff'; mx.fillRect(x - 28, 440, 56, 40); mx.strokeStyle = INK; mx.lineWidth = 3; mx.strokeRect(x - 28, 440, 56, 40); heart(x, 462, 0.6, c); }
    const fly = ss(2.0, 3.4, u), cx = lerp(250, 380, fly), cy = lerp(400, 160, fly) - 60 * Math.sin(Math.PI * fly);
    mx.save(); mx.translate(cx, cy); mx.rotate(-0.2 + fly * 0.5); mx.fillStyle = '#fff'; mx.fillRect(-40, -30, 80, 60); mx.strokeStyle = INK; mx.lineWidth = 4; mx.strokeRect(-40, -30, 80, 60); heart(0, 2, 0.9, '#d6453a'); mx.restore();
  }
  if (kind === 'think') {                                                // дзеркало «думає»: три крапки
    mx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 3; i++) { const a = 0.35 + 0.65 * Math.max(0, Math.sin(q * 4 - i * 0.9)); mx.globalAlpha = a; mx.beginPath(); mx.arc(MW / 2 - 70 + i * 70, 300, 22, 0, 7); mx.fill(); } mx.globalAlpha = 1;
  }
  if (kind === 'tang') {                                                 // Остап віддає другові останній мандарин
    sky('#9ac0e8', '#e8eef6', 420); mx.fillStyle = '#eef3fa'; mx.fillRect(0, 420, MW, MH - 420);
    for (const [x, h] of [[40, 160], [440, 200]]) { mx.fillStyle = '#2f6a4a'; mx.beginPath(); mx.moveTo(x, 420 - h); mx.lineTo(x + 50, 420); mx.lineTo(x - 50, 420); mx.closePath(); mx.fill(); }
    mx.fillStyle = '#a8743a'; mx.fillRect(330, 330, 150, 14); mx.fillRect(340, 344, 10, 80); mx.fillRect(460, 344, 10, 80);
    cardAt(VC.ostap, 150, 660, 420, u > 1.7 ? 'happy' : 'smile', { look: [0.6, 0.2] }); cardAt(VC.friend, 370, 660, 410, u > 1.4 ? 'happy' : 'sad', { look: [-0.6, 0.2] });
    const g = ss(0.6, 1.4, u), tx = lerp(215, 305, g), ty = lerp(420, 410, g) - 30 * Math.sin(Math.PI * g);
    mx.beginPath(); mx.arc(tx, ty, 20, 0, 7); mx.fillStyle = '#f08a2c'; mx.fill(); mx.strokeStyle = INK; mx.lineWidth = 4; mx.stroke(); mx.fillStyle = '#3a8a3a'; mx.beginPath(); mx.ellipse(tx + 4, ty - 20, 10, 5, 0.4, 0, 7); mx.fill();
  }
  if (kind === 'window') {                                               // Марійка вночі біля вікна
    sky('#0e1630', '#24305a'); for (const [a, b] of mstars.slice(0, 30)) { mx.fillStyle = 'rgba(255,255,255,0.8)'; mx.fillRect(a * MW, b * 200, 3, 3); }
    mx.fillStyle = '#e8dcc4'; mx.fillRect(40, 140, 432, 560); mx.strokeStyle = INK; mx.lineWidth = 6; mx.strokeRect(40, 140, 432, 560);
    mx.fillStyle = '#ffcf8a'; mx.fillRect(120, 220, 270, 300); cardAt(VC.maria, 255, 650, 420, 'sad', { look: [0.2, 0.3] });
    mx.fillStyle = '#3f6db3'; mx.fillRect(110, 210, 290, 16); mx.fillRect(110, 516, 290, 16); mx.fillRect(110, 210, 16, 320); mx.fillRect(384, 210, 16, 320); mx.fillRect(247, 210, 16, 320); mx.fillRect(110, 360, 290, 12);
    mx.fillStyle = '#eef3fa'; mx.fillRect(100, 528, 310, 18);
    for (let i = 0; i < 40; i++) { const [a, b, c] = mstars[i]; const y = ((b * MH + q * (30 + c * 30)) % MH); mx.fillStyle = 'rgba(255,255,255,0.85)'; mx.beginPath(); mx.arc(a * MW, y, 2 + c * 3, 0, 7); mx.fill(); }
  }
  // туманний перехід на початку й наприкінці видіння
  if (v && kind !== 'think') { const f = 1 - ss(0, 0.6, u) * (1 - ss(v[1] - v[0] - 0.4, v[1] - v[0], u)); if (f > 0.01) { sky('#1e2c5a', '#3a2a5a'); mx.globalAlpha = 1; mist(q, 1); mx.globalAlpha = 1; } }
  // віньєтка й блиск
  const g = mx.createRadialGradient(MW / 2, MH / 2, MW * 0.25, MW / 2, MH / 2, MW * 0.75); g.addColorStop(0, 'rgba(20,30,70,0)'); g.addColorStop(1, 'rgba(20,30,70,0.75)'); mx.fillStyle = g; mx.fillRect(0, 0, MW, MH);
  for (const [a, b, c, d] of mstars.slice(30)) { const tw = Math.max(0, Math.sin(q * (2 + d * 3) + c * 9)); mx.fillStyle = `rgba(255,240,200,${0.7 * tw})`; mx.beginPath(); mx.arc(a * MW, b * MH, 2 + 3 * tw, 0, 7); mx.fill(); }
  S.mirTex.needsUpdate = true;
}
// мітка-переход «туман» для гладкого початку видіння: прозорість туману в межах видіння зроблено вище

// ---------- дублі й камера (§13, §14) ----------
const MIRC = V(1.75, 1.5, -2.9), LET = V(-0.3, 0, -0.45);
const TAKES = {
  T1: { t0: 0, t1: 3.45, light: 'hill', ext: true, keys: [
    [0.0, V(60.1, 1.7, 9.0), V(60.2, 1.5, 0.6), 46, 0.1], [1.6, V(60.3, 1.55, 6.0), V(60.4, 1.35, 0.6), 42, 0.15], [3.8, V(60.53, 1.27, 1.9), V(60.55, 1.25, 0.6), 30, 0.2]] },
  T2: { t0: 3.45, t1: 10.25, light: 'work', keys: [
    [3.1, V(-0.75, 1.6, 2.7), V(-0.7, 0.95, -1.4), 52, 0.2], [5.4, V(-0.3, 1.4, 1.9), V(-0.2, 0.9, -1.35), 46, 0.3],
    [7.3, V(-0.05, 1.15, 1.0), V(-0.1, 0.78, -1.35), 40, 0.4], [8.6, V(-0.05, 1.1, 0.85), V(-0.05, 0.76, -1.35), 40, 0.5], [9.6, V(0.45, 1.1, 0.85), V(0.5, 0.76, -1.35), 40, 0.5], [10.4, V(0.45, 1.12, 0.95), V(0.4, 0.78, -1.35), 40, 0.5]] },
  T3: { t0: 10.25, t1: 13.95, light: 'work', keys: [
    [10.1, V(-0.1, 1.15, 1.6), V(-0.3, 0.7, -0.45), 44, 0.4], [11.6, V(-0.25, 0.8, 1.0), V(-0.3, 0.6, -0.4), 38, 0.5], [12.6, V(-0.28, 0.63, 0.68), V(-0.3, 0.54, -0.3), 34, 0.6], [14.1, V(-0.28, 0.63, 0.64), V(-0.3, 0.54, -0.3), 34, 0.6]] },
  T3b: { t0: 13.95, t1: 19.15, light: 'work', keys: [
    [13.8, V(1.55, 1.45, -0.6), V(1.75, 1.48, -2.9), 40, 0.3], [15.6, V(1.75, 1.47, -0.45), V(1.75, 1.5, -2.9), 38, 0.2], [19.3, V(1.75, 1.48, -0.6), V(1.75, 1.5, -2.9), 37, 0.2]] },
  T4: { t0: 19.15, t1: 24.0, light: 'work', keys: [
    [19.0, V(1.05, 1.3, 3.0), V(1.05, 0.85, -0.1), 44, 0.3], [20.4, V(1.1, 1.2, 1.9), V(1.12, 0.95, 0.2), 38, 0.4], [21.4, V(1.17, 1.22, 0.98), V(1.15, 1.13, 0.37), 26, 0.6],
    [22.4, V(1.17, 1.22, 0.96), V(1.15, 1.13, 0.37), 26, 0.6], [24.3, V(1.05, 1.3, 2.8), V(1.05, 0.85, -0.1), 42, 0.3]] },
  T5: { t0: 24.0, t1: 27.5, light: 'work', keys: [
    [23.8, V(-0.1, 1.15, 1.6), V(-0.3, 0.7, -0.45), 44, 0.4], [25.2, V(-0.28, 0.63, 0.7), V(-0.3, 0.54, -0.3), 34, 0.6], [27.7, V(-0.28, 0.63, 0.66), V(-0.3, 0.54, -0.3), 34, 0.6]] },
  T5b: { t0: 27.5, t1: 31.25, light: 'work', keys: [
    [27.3, V(1.55, 1.45, -0.6), V(1.75, 1.48, -2.9), 40, 0.3], [28.8, V(1.75, 1.47, -0.45), V(1.75, 1.5, -2.9), 38, 0.2], [31.4, V(1.75, 1.48, -0.6), V(1.75, 1.5, -2.9), 37, 0.2]] },
  T5c: { t0: 31.25, t1: 33.3, light: 'work', keys: [
    [31.1, V(1.0, 1.3, 1.7), V(1.0, 0.95, 0.0), 40, 0.4], [33.5, V(1.0, 1.25, 1.05), V(1.0, 0.78, 0.25), 36, 0.5]] },
  T6: { t0: 33.3, t1: 37.2, light: 'work', keys: [
    [33.1, V(-0.1, 1.1, 1.5), V(-0.3, 0.65, -0.45), 44, 0.4], [34.6, V(-0.15, 1.0, 1.2), V(-0.3, 0.6, -0.4), 42, 0.4], [35.8, V(0.15, 1.0, 2.0), V(-0.3, 0.3, -0.1), 46, 0.3], [37.4, V(0.2, 1.05, 2.1), V(-0.25, 0.45, -0.3), 48, 0.3]] },
  T7: { t0: 37.2, t1: 45.4, light: 'work', keys: [
    [37.0, V(1.3, 1.42, -0.25), V(1.75, 1.47, -2.9), 42, 0.3], [38.2, V(1.75, 1.47, -0.45), V(1.75, 1.5, -2.9), 38, 0.2], [43.2, V(1.75, 1.48, -0.6), V(1.75, 1.5, -2.9), 37, 0.2],
    [43.5, V(0.35, 1.2, 2.4), V(0.4, 0.75, -0.8), 46, 0.3], [45.6, V(0.35, 1.15, 2.1), V(0.4, 0.75, -0.8), 44, 0.3]] },
  T8: { t0: 45.4, t1: 49.25, light: 'work', keys: [
    [45.2, V(-1.3, 1.6, 0.9), V(-1.6, 1.35, -1.6), 44, 0.3], [46.6, V(-1.45, 1.5, 0.2), V(-1.55, 1.35, -1.4), 42, 0.4], [47.6, V(-1.55, 1.2, -0.4), V(-1.55, 1.1, -1.37), 38, 0.6], [49.4, V(-1.55, 1.2, -0.44), V(-1.55, 1.1, -1.37), 38, 0.6]] },
  T8b: { t0: 49.25, t1: 53.0, light: 'work', keys: [
    [49.1, V(1.55, 1.45, -0.6), V(1.75, 1.48, -2.9), 40, 0.3], [50.6, V(1.75, 1.47, -0.45), V(1.75, 1.5, -2.9), 38, 0.2], [53.2, V(1.75, 1.48, -0.6), V(1.75, 1.5, -2.9), 37, 0.2]] },
  T9: { t0: 53.0, t1: 58.2, light: 'work', keys: [
    [52.8, V(-1.6, 1.62, 0.25), V(-1.6, 1.5, -1.65), 34, 0.5], [54.8, V(-1.6, 1.6, 0.15), V(-1.6, 1.48, -1.65), 32, 0.5], [55.9, V(-1.35, 1.4, 0.4), V(-1.4, 1.05, -1.2), 42, 0.4],
    [57.0, V(-1.3, 1.45, 0.9), V(-2.4, 1.15, -1.1), 44, 0.3], [58.4, V(-1.95, 1.25, 0.0), V(-2.85, 1.05, -1.0), 38, 0.4]] },
  T10: { t0: 58.2, t1: END, light: 'home', ext: true, keys: [
    [58.0, V(-61.1, 1.3, 1.2), V(-61.1, 1.2, -0.6), 34, 0.3], [59.3, V(-61.0, 1.4, 2.6), V(-60.8, 1.2, -0.6), 40, 0.25], [60.6, V(-59.7, 1.3, 4.0), V(-59.25, 0.75, 0.3), 44, 0.2], [62.0, V(-59.6, 1.35, 4.2), V(-59.2, 0.68, 0.5), 42, 0.2], [63.6, V(-59.5, 1.6, 5.2), V(-59.2, 0.8, 0.3), 44, 0.15]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T3b', 'T4', 'T5', 'T5b', 'T5c', 'T6', 'T7', 'T8', 'T8b', 'T9', 'T10'];
const DISS = [[3.45, 0.6, 'T1', 'T2'], [24.0, 0.5, 'T4', 'T5'], [45.4, 0.6, 'T7', 'T8'], [58.2, 0.8, 'T9', 'T10']];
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
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T10';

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
const FOG = new THREE.FogExp2('#1b2440', 0.012);
const BT = S.benchTop;
const elf = (n, t, o = {}) => place(actors[n], Object.assign({ tr: TR[n], handR: V(0.26, 0.95, 0.12), handL: V(-0.26, 0.95, 0.12) }, o), t);
function handW(a, local) { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); }
function faceCam(o, tilt = 0) { o.quaternion.copy(camera.quaternion); if (tilt) o.rotateX(tilt); }
function setTilt(a) { S.beam.rotation.z = a; S.pans.forEach((p, k) => p.position.copy(S.panAt(k, a)).sub(S.scales.position)); }
function onPan(k, a, dx = 0, dz = 0, dy = 0) { return S.panAt(k, a).add(V(dx, -0.02 + dy, dz)); }
// тримати лист: верх аркуша над руками, обличчям до камери
function holdLetter(m, a, hr, hl, lift = 0.75) { const pR = handW(a, hr), pL = handW(a, hl), mid = pR.clone().add(pL).multiplyScalar(0.5); m.visible = true; faceCam(m);
  m.position.copy(mid).add(V(0, m.userData.h * lift, 0)).addScaledVector(camera.getWorldDirection(V(0, 0, 0)), -0.04); }
function hearts(t, from, k, a, n = 3) { for (let i = 0; i < n; i++) { const h = S.hearts[i + (k ? 0 : 3)], ti = from + i * 0.18; if (t < ti) continue; const u = ss(ti, ti + 0.35, t), p = onPan(k, a, (i - 1) * 0.07, (i % 2) * 0.05 - 0.02, 0.03 + i * 0.012);
  h.visible = true; h.position.copy(p).add(V(0, 0.55 * (1 - u), 0)); h.rotation.set(-Math.PI / 2 + 0.2, 0, (i - 1) * 0.5 + (1 - u) * 3); } }
function envs(t, from, a, n = 4) { for (let i = 0; i < n; i++) { const e = S.envs[i], ti = from + i * 0.12; if (t < ti) continue; const u = ss(ti, ti + 0.3, t); e.visible = true; e.position.copy(onPan(0, a, (i - 1.5) * 0.04, (i % 2) * 0.05 - 0.03, 0.01 + i * 0.013)).add(V(0, 0.6 * (1 - u), 0)); e.rotation.set(0, i * 0.7, (1 - u) * 1.5); } }
function confetti(t, t0, c) { if (t < t0) return; const d = t - t0; for (const [p, a, b, e, f] of S.confetti) { const ang = a * Math.PI * 2, sp = 0.6 + b * 1.2;
  p.visible = d < 2.2; p.position.set(c.x + Math.cos(ang) * sp * d * 0.6, c.y + (1.6 + e * 1.4) * d - 2.2 * d * d * 0.9, c.z + Math.sin(ang) * sp * d * 0.4); if (p.position.y < 0.01) p.position.y = 0.01; p.rotation.set(d * (6 + f * 8), d * 5 * a, d * 7 * b); } }
// шлях Миколая до вікна
const nikPath = [[56.45, -1.6, -1.65], [57.05, -2.35, -1.6], [57.5, -2.42, -1.15]];

function update(t, tid) {
  const T = TAKES[tid], id = tid.replace(/[bc]$/, '');
  hideAll(); for (const k in S.letters) S.letters[k].visible = false; S.hearts.forEach((h) => (h.visible = false)); S.envs.forEach((e) => (e.visible = false));
  for (const o of [S.bike, S.bellToy, S.paints, S.crate, S.tang, S.medal, S.scrollRoll, S.scrollFlat, S.match]) o.visible = false; S.confetti.forEach(([p]) => (p.visible = false));
  sparkle.visible = false; flare.visible = false; S.lantern.visible = true; S.lanternFlame.visible = false; S.matchFlame.visible = false; S.paintLid.rotation.x = 0; S.hdoor.rotation.y = 0;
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
  scene.fog = T.ext ? FOG : null;
  updSnow(t, camera.position, !!T.ext);
  grade.uniforms.flash.value = 0; grade.uniforms.warm.value = T.ext ? 0 : 0.5;
  const L = applyLight(P[T.light]); aimKey(L, T.ext ? c.tgt.clone() : V(0.3, 0.8, -0.8)); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  pLan.intensity = 0; pMatch.intensity = 0;
  // живе тло майстерні
  const fl = 1 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 23 + 1); pFire.intensity *= fl; S.fire.emissiveIntensity = 2.6 * fl;
  S.garland.forEach((m, i) => (m.emissiveIntensity = 3 + 2 * Math.max(0, Math.sin(t * 2.2 + i * 0.8))));
  pMir.intensity *= VIS.some(([a, b]) => t >= a && t < b) ? 2.2 : 1;
  drawMirror(t);
  // ваги: базовий стан
  let tilt = 0;
  // Миколай за столом (за замовчуванням пише)
  const nikDesk = (o = {}) => place(actors.nik, Object.assign({ pos: V(-1.6, 0, -1.65), tr: TR.nik, handR: V(0.2, 0.92, 0.2).add(V(0.02 * Math.sin(t * 7), 0.01 * Math.sin(t * 11), 0)), handL: V(-0.2, 0.9, 0.2) }, o), t);
  S.lantern.position.set(-1.25, 0.79, -0.85); S.lantern.rotation.set(0, 0.3, 0);

  if (id === 'T1') {   // таємна майстерня під снігом
    S.hillWin.emissiveIntensity = 2.2 * (1 + 0.06 * Math.sin(t * 9));
  }
  if (id === 'T2') {   // ваги: прохання проти вчинків
    nikDesk();
    const e1p = path([[4.4, -1.0, -0.2], [6.9, -0.42, -0.9]], t), put = ss(7.3, 7.7, t) * (1 - ss(7.9, 8.2, t));
    tilt = 0.22 * ss(7.7, 8.4, t) - 0.42 * ss(9.4, 10.0, t);
    elf('e1', t, { pos: V(e1p[0], 0, e1p[1]), bob: walkBob(t, !!e1p[2]), handR: V(0.2, 1.05, 0.15).lerp(V(0.5, 1.15, 0.2), put) });
    const e = S.envs[0]; e.visible = true; const hp = handW(actors.e1, V(0.2, 1.05, 0.15).lerp(V(0.5, 1.15, 0.2), put));
    if (t < 7.7) { e.position.copy(hp).add(V(0.02, 0.02, 0.02)); e.rotation.set(0, 0.3, 0.2); } else { e.position.copy(onPan(0, tilt, 0, 0, 0.01)); e.rotation.set(0, 0.3, 0); }
    elf('e2', t, { pos: V(1.0, 0, -1.0), handL: V(-0.26, 0.95, 0.12).lerp(V(-0.5, 1.25, 0.2), ss(9.0, 9.3, t) * (1 - ss(9.6, 9.9, t))), lean: 0.03 * Math.sin(t * 3) });
    hearts(t, 9.4, 1, tilt);
    elf('e3', t, { pos: V(1.0, 0.3, -0.25), handR: V(0.2, 1.1, 0.25).add(V(0, 0.08 * Math.abs(Math.sin(t * 6)), 0)) });
    S.bench.visible = true;
  }
  if (id === 'T3') {   // лист Тараса; дзеркало: переводить бабусю
    nikDesk(); tilt = -0.42;
    const hr = V(0.14, 1.0, 0.2), hl = V(-0.14, 1.0, 0.2), up = ss(10.4, 11.0, t);
    elf('e1', t, { pos: LET.clone(), handR: V(0.26, 0.95, 0.12).lerp(hr, up), handL: V(-0.26, 0.95, 0.12).lerp(hl, up), look: t > 13.6 ? [0.8, -0.3] : undefined });
    if (t > 10.5) holdLetter(S.letters.l1, actors.e1, hr, hl, 0.45);
    elf('e2', t, { pos: V(1.0, 0, -1.0) }); elf('e3', t, { pos: V(1.0, 0.3, -0.25) });
    S.envs[0].visible = true; S.envs[0].position.copy(onPan(0, tilt, 0, 0, 0.01)); hearts(t, 0, 1, tilt);
  }
  if (id === 'T4') {   // ельфи кивають; дзвоник на велосипед; дзень!
    nikDesk(); tilt = -0.42;
    const bike = S.bike; bike.visible = true; bike.position.set(1.0, BT, 0.3); bike.rotation.set(0, 0, 0); bike.updateMatrixWorld(true);
    const mount = bike.localToWorld(S.bellMount.clone()), carry = ss(20.5, 21.3, t), ring = t > 21.9 && t < 22.9;
    const e3h = V(0.2, 1.05, 0.3), e3W = handW(actors.e3, e3h);
    const nod = (k) => 0.04 * Math.sin(Math.max(0, t - 19.4) * 9 + k) * (1 - ss(20.4, 20.8, t));
    elf('e3', t, { pos: V(1.25, 0.3, -0.3), handRW: carry < 1 ? null : mount.clone().add(V(0.04, 0.02 + (ring ? 0.01 * Math.sin(t * 60) : 0), 0)), handR: e3h, tiltX: nod(0) });
    const bell = S.bellToy; bell.visible = true; bell.position.copy(carry < 1 ? e3W.clone().lerp(mount, carry) : mount); bell.rotation.set(0, 0, ring ? 0.12 * Math.sin(t * 70) : 0);
    elf('e1', t, { pos: V(0.45, 0.3, -0.35), lean: nod(1), sy: 1 + 0.5 * nod(1), look: [0.6, 0] }); elf('e2', t, { pos: V(1.7, 0.3, -0.4), lean: -nod(2), sy: 1 + 0.5 * nod(2), look: [-0.6, 0] });
    if (ring) { sparkle.visible = true; sparkle.scale.setScalar(0.5); sparkle.position.copy(mount).add(V(0, 0.08, 0)); sparkle.rotation.y = t * 2; }
  }
  if (id === 'T5') {   // лист Соломійки; дзеркало: листівки для лікарні; 100 кольорів
    nikDesk(); tilt = -0.42;
    const hr = V(0.14, 1.0, 0.2), hl = V(-0.14, 1.0, 0.2), up = ss(24.1, 24.6, t);
    elf('e2', t, { pos: LET.clone(), handR: V(0.26, 0.95, 0.12).lerp(hr, up), handL: V(-0.26, 0.95, 0.12).lerp(hl, up) });
    if (t > 24.2 && t < 31.3) holdLetter(S.letters.l2, actors.e2, hr, hl, 0.45);
    if (t >= 31.3) { place(actors.e2, { pos: V(0.4, 0, 0.0), tr: TR.e2 }, t); }
    elf('e1', t, { pos: V(-0.55, 0, -0.9) });
    const pb = S.paints; pb.visible = true; pb.position.set(1.0, BT, 0.28); pb.rotation.set(0, 0, 0); S.paintLid.rotation.x = -1.9 * ss(31.6, 32.2, t);
    const op = ss(31.6, 32.2, t);
    elf('e3', t, { pos: V(1.0, 0.3, -0.25), handRW: op > 0 && op < 1 ? pb.localToWorld(V(0.0, 0.1 + 0.25 * op, -0.15 + 0.05 * op)) : null, handR: V(0.3, 1.0, 0.25) });
    if (t > 31.9) { sparkle.visible = true; sparkle.scale.setScalar(0.8); sparkle.position.set(1.0, BT + 0.12 + 0.05 * Math.sin(t * 3), 0.28); sparkle.rotation.y = t * 1.5; }
    S.envs[0].visible = true; S.envs[0].position.copy(onPan(0, tilt, 0, 0, 0.01)); hearts(t, 0, 1, tilt);
  }
  if (id === 'T6') {   // сувій Остапа: сорок сім прохань
    nikDesk({ look: [0.8, 0] });
    const hr = V(0.14, 1.0, 0.2), hl = V(-0.14, 1.0, 0.2), up = ss(33.4, 33.9, t), un = ss(35.3, 36.5, t);
    tilt = lerp(-0.42, 0.42, ss(35.9, 36.6, t));
    elf('e1', t, { pos: LET.clone(), handR: V(0.26, 0.95, 0.12).lerp(hr, up), handL: V(-0.26, 0.95, 0.12).lerp(hl, up), lean: 0.06 * ss(35.3, 35.7, t) * (1 - ss(36.4, 36.9, t)) });
    // сувій: верх — у руках, далі донизу й по підлозі до камери
    const m = S.letters.l3, top = handW(actors.e1, hr).add(handW(actors.e1, hl)).multiplyScalar(0.5).add(V(0, 0.05, 0.03)), Lh = m.userData.h, hang = Math.min(top.y - 0.01, Lh);
    const len = lerp(0.18, Lh, un), vert = Math.min(len, hang), flat = Math.max(0, len - hang);
    m.visible = true; m.position.copy(top); m.rotation.set(0, 0, 0); m.scale.set(1, vert / Lh, 1);
    const roll = S.scrollRoll; roll.visible = true; roll.scale.setScalar(lerp(1.6, 1, un)); roll.position.set(top.x, Math.max(0.035, top.y - vert), top.z + flat); roll.rotation.x = -flat * 25;
    S.letters.l4.visible = false;
    elf('e2', t, { pos: V(1.0, 0, -1.0), look: [-0.6, 0.6] }); elf('e3', t, { pos: V(1.0, 0.3, -0.25), look: [-0.6, 0.3] });
    envs(t, 35.95, tilt); hearts(t, 0, 1, tilt);
    // плаский шматок сувою на підлозі (та сама текстура, лише нижня частина видна як шлейф)
    if (flat > 0.01) { const fm = S.scrollFlat; fm.visible = true; fm.position.set(top.x, 0.004, top.z); fm.rotation.set(Math.PI / 2, 0, 0); fm.scale.set(1, flat, 1); }
  }
  if (id === 'T7') {   // дзеркало думає… мандарин! ельфи радіють, як за медаль
    nikDesk({ look: [0.8, 0] }); tilt = lerp(0.42, -0.3, ss(43.9, 44.5, t));
    const jump = (k) => (t > 43.4 ? Math.abs(Math.sin((t - 43.4) * 7 + k)) * 0.12 * (1 - ss(44.8, 45.4, t)) : 0);
    const tap = t > 37.6 && t < 40.4 ? 0.02 * Math.abs(Math.sin(t * 8)) : 0;
    elf('e1', t, { pos: V(-0.2, 0, -0.5), bob: jump(0), handR: t > 43.4 ? V(0.3, 1.6, 0.15) : V(0.26, 0.95, 0.12), handL: t > 43.4 ? V(-0.3, 1.6, 0.15) : V(-0.26, 0.95, 0.12) });
    const md = ss(44.3, 44.7, t), e2hand = V(0.18, 0.95, 0.15).lerp(V(0.12, 1.75, 0.2), md);
    elf('e2', t, { pos: V(0.85, 0, -0.9), bob: jump(1) + tap, handR: e2hand });
    elf('e3', t, { pos: V(0.3, 0, -0.35), bob: jump(2), handL: t > 43.4 ? V(-0.3, 1.6, 0.15) : V(-0.26, 0.95, 0.12) });
    if (t > 44.2) { S.medal.visible = true; S.medal.position.copy(handW(actors.e2, e2hand)).add(V(0, -0.1, 0.05)); S.medal.rotation.set(0, Math.sin(t * 3) * 0.4, 0.1 * Math.sin(t * 5)); }
    if (t > 43.4) { const u = ss(43.5, 43.95, t), p = onPan(1, tilt, 0, 0.02, 0.06); S.tang.visible = true; S.tang.position.copy(p).add(V(0, 0.7 * (1 - u), 0)); S.crate.visible = true; S.crate.position.set(1.0, BT, 0.3); }
    confetti(t, 43.45, V(0.35, 1.2, -0.6));
    envs(t, 0, tilt); hearts(t, 0, 1, tilt);
    if (t > 43.4) { sparkle.visible = true; sparkle.scale.setScalar(1); sparkle.position.copy(onPan(1, tilt, 0, 0, 0.1)); sparkle.rotation.y = t; }
  }
  if (id === 'T8') {   // лист Марійки; дзеркало: вона чекає біля вікна
    const hr = V(0.15, 1.12, 0.22), hl = V(-0.15, 1.12, 0.22), up = ss(45.6, 46.3, t);
    place(actors.nik, { pos: V(-1.6, 0, -1.65), tr: TR.nik, handR: V(0.2, 0.92, 0.2).lerp(hr, up), handL: V(-0.2, 0.9, 0.2).lerp(hl, up) }, t);
    if (t > 45.7) holdLetter(S.letters.l4, actors.nik, hr, hl, 0.45);
    S.lantern.visible = true;
    elf('e1', t, { pos: V(-0.2, 0, -0.5), look: [-0.7, 0.2] }); elf('e2', t, { pos: V(0.85, 0, -0.9) }); elf('e3', t, { pos: V(0.3, 0, -0.35) });
    tilt = -0.3; envs(t, 0, tilt); hearts(t, 0, 1, tilt); S.tang.visible = true; S.tang.position.copy(onPan(1, tilt, 0, 0.02, 0.06));
  }
  if (id === 'T9') {   // Миколай мовчить; запалює ліхтарик і ставить на вікно
    const w = path(nikPath, t), strike = ss(55.2, 55.45, t), lit = t > 55.85, pick = ss(56.2, 56.45, t), putd = ss(57.45, 57.75, t);
    const lanDesk = V(-1.25, 0.79, -0.85);
    const hrHold = V(0.18, 1.0, 0.25), hrDown = V(0.2, 0.92, 0.2);
    const o = { pos: V(w[0], 0, w[1]), tr: TR.nik, bob: walkBob(t, !!w[2]) * 0.6 };
    if (t < 56.2) { o.handLW = t > 55.0 && t < 56.1 ? lanDesk.clone().add(V(-0.02, 0.12, 0.08)).lerp(lanDesk.clone().add(V(0.0, 0.05, 0.05)), strike) : null; o.handL = V(-0.2, 0.9, 0.2); o.handR = hrDown; }
    else o.handR = hrHold;
    place(actors.nik, o, t);
    if (t > 55.0 && t < 56.15) { S.match.visible = true; S.match.position.copy(handW(actors.nik, V(-0.2, 0.9, 0.2))); if (o.handLW) S.match.position.copy(o.handLW); S.match.rotation.set(0, 0, 0.5);
      S.matchFlame.visible = strike > 0.9; pMatch.position.copy(S.match.position).add(V(0, 0.06, 0)); pMatch.intensity = strike > 0.9 ? 0.6 : 0; }
    let lp = lanDesk.clone(); if (pick > 0) lp = handW(actors.nik, hrHold).add(V(0, -0.26, 0.03)); if (putd > 0) lp.lerp(S.sill.clone().add(V(0.12, 0, 0)), putd);
    if (t > 57.75) lp = S.sill.clone().add(V(0.12, 0, 0));
    S.lantern.position.copy(lp); S.lanternFlame.visible = lit; S.lanternFlame.scale.set(1, 1.9 * (1 + 0.1 * Math.sin(t * 17)), 1);
    if (lit) { pLan.position.copy(lp).add(V(0.18, 0.14, 0.05)); pLan.intensity = 0.35 * ss(55.85, 56.2, t) * (1 + 0.06 * Math.sin(t * 19)); }
    elf('e1', t, { pos: V(-0.2, 0, -0.5), look: [-0.7, 0.2] });
    tilt = -0.3; envs(t, 0, tilt); hearts(t, 0, 1, tilt); S.tang.visible = true; S.tang.position.copy(onPan(1, tilt, 0, 0.02, 0.06));
  }
  if (id === 'T10') {   // ліхтарик у вікні Марійки; тато повертається додому
    S.lantern.position.set(-61.1, 1.0, -0.62); S.lanternFlame.visible = true; pLan.position.set(-61.1, 1.15, -0.25); pLan.intensity = 0.6 * (1 + 0.06 * Math.sin(t * 19));
    const atWin = t < 60.2;
    if (atWin) place(actors.maria, { pos: V(-61.0, 0.42, -0.95), tr: TR.maria, handR: V(0.2, 1.1, 0.2), handL: V(-0.2, 1.1, 0.2) }, t);
    const dw = path([[58.2, -58.9, 6.8], [60.6, -59.0, 1.25]], t);
    S.hdoor.rotation.y = -1.6 * ss(60.4, 61.0, t); pDoor.intensity = 4 * ss(60.4, 61.0, t);
    const mw = path([[60.85, -59.05, -0.6], [61.5, -59.45, 0.95]], t), hug = ss(61.5, 61.9, t);
    if (!atWin && t > 60.85) place(actors.maria, { pos: V(mw[0], 0, mw[1]), tr: TR.maria, bob: walkBob(t, !!mw[2]) * 1.4, handR: V(0.24, 0.8, 0.05).lerp(V(0.4, 1.05, 0.1), hug), handL: V(-0.24, 0.8, 0.05).lerp(V(0.35, 1.2, 0.1), hug) }, t);
    place(actors.dad, { pos: V(dw[0], 0, dw[1]), tr: TR.dad, bob: walkBob(t, !!dw[2]), flip: t < 61.3 ? -1 : 1, lean: -0.08 * hug, handL: V(-0.24, 0.8, 0.05).lerp(V(-0.45, 0.75, 0.1), hug), handR: V(0.24, 0.8, 0.05) }, t);
  }
  setTilt(tilt);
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
