// «Мозок-сусід» (коли о 22:00 намагаєшся заснути, а мозок згадує все) — ≈62 с, 30 fps. 19 дублів (§14). Рушій — із «Миколая» / «Побачення».
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { buildSets, cv } from './sets.js';
import { makeCard, denysSpec, brainSpec, kidSpec, teacherSpec, officeSpec, waiterSpec, andriySpec, linaSpec, SHOULDER_L, SHOULDER_R, HEAD_Y, MOUTH, SKIN, INK } from './chars.js';

const Q = new URLSearchParams(location.search);
const WID = +(Q.get('w') || 1080), HEI = Math.round(WID * 16 / 9), FPS = 30, END = 62.4, NF = Math.round(END * FPS);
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
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());
const BTN = wpos(S.btn), LENS = wpos(S.lens), CLOCK = wpos(S.clock).add(V(0, 0.05, 0)), NS_TOP = S.NS_TOP;

// ---------- світло (§5): ніч — місяць у вікно, екран проєктора, лампа; ранок — сонце ----------
const hemi = new THREE.HemisphereLight('#7080b8', '#2a2a44', 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight('#a9bcff', 1.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 60 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#8a9ad6', 0.2); scene.add(fill, fill.target);
const pt = (c, x, y, z) => { const l = new THREE.PointLight(c, 0, 0, 2); l.position.set(x, y, z); scene.add(l); return l; };
const pLamp = pt('#ffc880', S.LAMP.x, S.LAMP.y, S.LAMP.z), pScr = pt('#ffffff', 0, 1.5, 1.3), pScr2 = pt('#ffffff', 0.2, 1.3, 0.6), pClock = pt('#ff5040', CLOCK.x, CLOCK.y + 0.05, CLOCK.z + 0.08), pFace = pt('#9ab0ff', -0.2, 1.7, -0.6);
const C = (h) => new THREE.Color(h);
const P = {
  night: { hs: C('#7080b8'), hg: C('#2e2e4a'), hi: 1.0, kc: C('#a9bcff'), ki: 1.4, kd: V(-0.85, 0.45, 0.3), fc: C('#8a9ad6'), fi: 0.3, exp: 1.5, warm: 0, day: 0 },
  morning: { hs: C('#fff0dc'), hg: C('#8a6a50'), hi: 1.25, kc: C('#ffd9a8'), ki: 2.6, kd: V(-0.85, 0.5, 0.25), fc: C('#ffe0c0'), fi: 0.3, exp: 1.05, warm: 0.45, day: 1 },
};
function applyLight(a, b = a, m = 0) {
  const L = {}; for (const k in a) L[k] = a[k].isColor ? a[k].clone().lerp(b[k], m) : a[k].isVector3 ? a[k].clone().lerp(b[k], m).normalize() : lerp(a[k], b[k], m);
  hemi.color.copy(L.hs); hemi.groundColor.copy(L.hg); hemi.intensity = L.hi;
  key.color.copy(L.kc); key.intensity = L.ki; fill.color.copy(L.fc); fill.intensity = L.fi;
  renderer.toneMappingExposure = L.exp; S.sky.mat.uniforms.day.value = L.day; S.sky.stars.material.opacity = 1 - L.day; S.moon.forEach((o) => (o.visible = L.day < 0.5));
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
actor('denys', denysSpec, 1.0, '#6f9fd8');
actor('brain', brainSpec, 0.3, '#7a4fb5');
const RHAND = V(0.24, 0.8, 0.05), LHAND = V(-0.24, 0.8, 0.05);
// картки для спогадів на екрані (у сцену не додаються)
const VC = { kid: makeCard(kidSpec), teacher: makeCard(teacherSpec), waiter: makeCard(waiterSpec), office: makeCard(officeSpec), andriy: makeCard(andriySpec), lina: makeCard(linaSpec) };

// доріжки відіграшу (§10.4)
const TR = {
  denys: { expr: [[0, 'smile', 0], [4.6, 'smile', 0.3], [6.6, 'sleep', 0.3], [11.6, 'shock', 0.7], [13.6, 'worried', 0.4], [15.9, 'shock', 0.7], [17.0, 'sad', 0.5], [19.8, 'worried', 0.4], [22.6, 'shock', 0.5],
    [25.6, 'squint', 0.4], [27.3, 'worried', 0.4], [29.6, 'shock', 0.6], [31.5, 'sad', 0.4], [33.0, 'focus', 0.3], [37.4, 'shock', 0.7], [39.9, 'worried', 0.6], [46.5, 'smile', 0.3], [48.4, 'sleep', 0.3],
    [53.12, 'shock', 0.9], [55.6, 'sad', 0.5], [59.5, 'shock', 0.8], [60.6, 'sad', 0.5]],
    look: [[0, [0, 0.2]], [3.0, [0.8, 0.1]], [4.2, [0, 0.1]], [11.6, [0.8, -0.2]], [13.4, [0, -0.4]], [17.0, [0.7, -0.1]], [19.6, [0, -0.4]], [25.6, [0.8, 0]], [27.2, [0, -0.4]], [31.5, [0, -0.6]],
      [32.7, [0, -0.4]], [39.8, [0.85, -0.1]], [48.4, [0, 0]], [53.12, [0, -0.3]], [55.6, [0.8, 0.1]], [59.5, [0, -0.4]]],
    blinks: [1.2, 3.4, 5.8, 12.6, 14.8, 20.5, 24.4, 26.6, 28.4, 30.9, 33.6, 35.0, 36.4, 38.6, 41.2, 43.0, 45.2, 54.5, 57.0, 58.6] },
  brain: { expr: [[0, 'sleep', 0], [8.3, 'shock', 0.5], [9.0, 'smug', 0.5], [10.6, 'happy', 0.7], [11.4, 'proud', 0.5], [13.4, 'happy', 0.6], [18.0, 'smug', 0.5], [20.0, 'happy', 0.6],
    [25.6, 'smug', 0.5], [27.3, 'happy', 0.6], [33.0, 'smile', 0.3], [37.2, 'smug', 0.5], [40.2, 'sad', 0.4], [44.2, 'yawn', 0.6], [45.8, 'smile', 0.4], [46.5, 'wink', 0.5], [48.45, 'sleep', 0.3],
    [53.12, 'shock', 0.7], [53.8, 'happy', 0.8], [57.7, 'happy', 0.6], [58.8, 'smug', 0.6], [59.5, 'proud', 0.6]],
    look: [[0, [0, 0]], [8.3, [-0.6, 0.1]], [10.6, [0, 0]], [11.3, [0.6, 0.5]], [11.8, [0, 0]], [17.0, [-0.8, 0.2]], [19.6, [0, 0]], [25.6, [-0.8, 0.2]], [27.2, [0, 0]], [40.0, [-0.8, 0.2]],
      [44.2, [0, 0]], [47.6, [0.6, 0.5]], [48.4, [0, 0]], [53.12, [0, 0]], [55.6, [-0.7, 0.2]], [57.7, [0, 0]], [59.2, [0.6, 0.5]], [59.6, [-0.7, 0.2]]],
    blinks: [9.6, 12.4, 15.2, 21.4, 24.0, 28.8, 31.2, 34.6, 38.2, 41.6, 43.0, 47.0, 54.4, 56.2, 58.2, 61.4] },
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

// ---------- ефекти ----------
const sparkle = new THREE.Group(); scene.add(sparkle); { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffe6a0', emissiveIntensity: 6, metalness: 0.8, roughness: 0.2 });
  let sd = 3; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.006 + r() * 0.006), m); s.position.set((r() - 0.5) * 0.3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.12); sparkle.add(s); } }
// «Z-z-z» над сплячими
const ZZ = []; { const zc = cv(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.font = '900 110px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = INK; x.strokeText('Z', 64, 68); x.fillStyle = '#ffffff'; x.fillText('Z', 64, 68); });
  const zt = new THREE.CanvasTexture(zc); zt.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial({ map: zt, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#c8d4ff', emissiveMap: zt, emissiveIntensity: 0.4, roughness: 1 })); m.visible = false; scene.add(m); ZZ.push(m); } }
const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: S.glow, color: new THREE.Color(3.0, 2.8, 2.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); flare.visible = false; scene.add(flare);
// останній Points у сцені (його рухає brender.py) — порошинки в промені проєктора
const dustN = 300, dustPos = new Float32Array(dustN * 3), dustSeed = []; for (let i = 0; i < dustN; i++) dustSeed.push([Math.random(), Math.random(), Math.random(), Math.random()]);
const snowSeed = dustSeed, dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const snow = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.012, map: S.glow, color: '#fff2d8', transparent: true, depthWrite: false, opacity: 0.55 })); snow.frustumCulled = false; scene.add(snow);
function updDust(t, on) {
  snow.visible = on; if (!on) return;
  for (let i = 0; i < dustN; i++) {
    const [a, b, d, e] = dustSeed[i], u = (a + t * 0.004 * (0.5 + e)) % 1;            // уздовж променя від лінзи до екрана
    const p = LENS.clone().lerp(S.SCR, 0.08 + 0.85 * u), sp = 0.05 + 0.5 * u;
    dustPos[i * 3] = p.x + (b - 0.5) * sp * 1.4 + 0.02 * Math.sin(t * 0.7 + e * 9); dustPos[i * 3 + 1] = p.y + (d - 0.5) * sp + 0.02 * Math.sin(t * 0.5 + a * 9); dustPos[i * 3 + 2] = p.z;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

// ---------- годинник (табло — canvas) ----------
const CK = [[0, 1320], [23.55, 1349], [23.7, 1380], [24.6, 1395], [24.75, 1440], [31.5, 1499], [31.65, 1500], [48.9, 1612], [49.05, 1620], [52.95, 1652], [53.1, 1860], [END, 1862]];
const ckx = S.clockCanvas.getContext('2d'); let ckKey = '';
function drawClock(t) {
  let m = CK[0][1]; for (let i = 0; i < CK.length - 1; i++) if (t >= CK[i][0] && t <= CK[i + 1][0]) m = lerp(CK[i][1], CK[i + 1][1], (t - CK[i][0]) / (CK[i + 1][0] - CK[i][0]));
  m = Math.floor(m) % 1440; const str = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const blink = t > 53.1 && t < 56.0 && Math.floor((t - 53.1) * 4) % 2 === 1, colon = blink ? false : Math.floor(t * 2) % 2 === 0 || t > 53.1;
  const k = str + blink + colon; if (k === ckKey) return; ckKey = k;
  const x = ckx, w = 256, h = 112; x.fillStyle = '#120606'; x.fillRect(0, 0, w, h);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 86px Inter, sans-serif';
  x.fillStyle = '#2c0d0a'; x.fillText('88 88', w / 2, h / 2 + 4);
  if (!blink) { x.fillStyle = '#ff5a40'; const [hh, mm] = str.split(':'); x.fillText(hh, w / 2 - 62, h / 2 + 4); x.fillText(mm, w / 2 + 62, h / 2 + 4); if (colon) { x.beginPath(); x.arc(w / 2, h / 2 - 14, 7, 0, 7); x.arc(w / 2, h / 2 + 20, 7, 0, 7); x.fill(); } }
  S.clockTex.needsUpdate = true;
}

// ---------- екран проєктора: спогади малюються в canvas (≈15 кадр/с) ----------
const MC = S.scrCanvas, mx = MC.getContext('2d'), MW = MC.width, MH = MC.height;
let scrKey = '';
let msd = 11; const mr = () => ((msd = (msd * 16807) % 2147483647) / 2147483647);
const mstars = Array.from({ length: 60 }, () => [mr(), mr(), mr(), mr()]);
function cardAt(c, x, feetY, h, expr = 'smile', o = {}) {             // картка: x — центр, feetY — ступні, h — висота картки в px
  c.draw(expr, o.lid || 0, o.look || [0, 0], o.opts || {}); const img = c.mesh.material.map.image, w = h / 2;
  mx.save(); mx.translate(x, feetY + h * (36 / 1536)); if (o.flip) mx.scale(-1, 1); if (o.rot) mx.rotate(o.rot); mx.drawImage(img, -w / 2, -h, w, h); mx.restore();
}
const sky = (top, bot, h = MH) => { const g = mx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); mx.fillStyle = g; mx.fillRect(0, 0, MW, h); };
function bubble(x, y, txt, fs = 40, tail = [-30, 50]) {
  mx.font = `900 ${fs}px Inter, sans-serif`; const w = mx.measureText(txt).width + fs * 1.1, h = fs * 1.7;
  mx.beginPath(); mx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); mx.moveTo(x - 14, y + h / 2 - 4); mx.lineTo(x + tail[0], y + tail[1]); mx.lineTo(x + 16, y + h / 2 - 4);
  mx.fillStyle = '#ffffff'; mx.fill(); mx.lineWidth = 5; mx.strokeStyle = INK; mx.stroke();
  mx.fillStyle = INK; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(txt, x, y + 2);
}
function arm(x0, y0, x1, y1, col) { mx.lineCap = 'round'; mx.strokeStyle = INK; mx.lineWidth = 16; mx.beginPath(); mx.moveTo(x0, y0); mx.lineTo(x1, y1); mx.stroke(); mx.strokeStyle = col; mx.lineWidth = 9; mx.stroke();
  mx.beginPath(); mx.arc(x1, y1, 9, 0, 7); mx.fillStyle = SKIN; mx.fill(); mx.lineWidth = 3; mx.strokeStyle = INK; mx.stroke(); }
function haha(x, y, s, t) { mx.save(); mx.translate(x, y + 4 * Math.sin(t * 20)); mx.rotate(-0.12); mx.font = `900 ${s}px Inter, sans-serif`; mx.textAlign = 'center'; mx.lineWidth = 8; mx.strokeStyle = INK; mx.strokeText('ХА-ХА!', 0, 0); mx.fillStyle = '#f2d43a'; mx.fillText('ХА-ХА!', 0, 0); mx.restore(); }
function sheep(x, y, s, o = {}) {                                         // вівця: x,y — центр тулуба; o.front — дивиться в кадр
  mx.save(); mx.translate(x, y); mx.scale(s, s); mx.rotate(o.rot || 0);
  mx.strokeStyle = INK; mx.lineWidth = 7; mx.lineCap = 'round';
  const lg = o.legs || 0; for (const [lx, ph] of [[-28, 0], [-10, 1], [14, 0.5], [30, 1.5]]) { mx.beginPath(); mx.moveTo(lx, 20); mx.lineTo(lx + 8 * Math.sin(lg + ph * 3), 56); mx.stroke(); }
  mx.fillStyle = '#fbf8f0'; for (const [cx, cy, r] of [[-30, -4, 26], [-6, -18, 28], [22, -10, 26], [30, 12, 22], [0, 14, 26], [-30, 16, 20]]) { mx.beginPath(); mx.arc(cx, cy, r, 0, 7); mx.fill(); mx.lineWidth = 5; mx.stroke(); }
  mx.fillStyle = '#fbf8f0'; mx.beginPath(); mx.ellipse(-4, -2, 44, 24, 0, 0, 7); mx.fill();
  if (o.front) { mx.beginPath(); mx.ellipse(0, -18, 26, 30, 0, 0, 7); mx.fillStyle = '#2a2a30'; mx.fill(); for (const sx of [-1, 1]) { mx.beginPath(); mx.ellipse(sx * 30, -32, 12, 7, sx * 0.4, 0, 7); mx.fill(); }
    for (const sx of [-1, 1]) { mx.beginPath(); mx.arc(sx * 10, -24, 8, 0, 7); mx.fillStyle = '#fff'; mx.fill(); mx.beginPath(); mx.arc(sx * 10 + (o.lx || 0), -23, 4, 0, 7); mx.fillStyle = '#000'; mx.fill(); }
    mx.fillStyle = '#fbf8f0'; mx.beginPath(); mx.arc(0, -46, 14, 0, 7); mx.fill(); mx.lineWidth = 4; mx.stroke(); }
  else { mx.beginPath(); mx.ellipse(54, -16, 18, 22, 0.3, 0, 7); mx.fillStyle = '#2a2a30'; mx.fill(); mx.beginPath(); mx.ellipse(44, -34, 10, 5, -0.6, 0, 7); mx.fill(); mx.beginPath(); mx.arc(60, -20, 4, 0, 7); mx.fillStyle = '#fff'; mx.fill(); }
  mx.restore();
}
function fence(cx, y) { mx.fillStyle = '#a8743a'; mx.strokeStyle = INK; mx.lineWidth = 4; for (const dx of [-60, 0, 60]) { mx.fillRect(cx + dx - 8, y - 90, 16, 90); mx.strokeRect(cx + dx - 8, y - 90, 16, 90); }
  for (const yy of [-75, -40]) { mx.fillRect(cx - 80, y + yy, 160, 14); mx.strokeRect(cx - 80, y + yy, 160, 14); } }
// [початок, кінець, сцена]
const SEG = [[11.5, 13.4, 'leader'], [13.4, 19.6, 'class'], [19.6, 24.6, 'waiter'], [24.6, 27.2, 'leader'], [27.2, 31.4, 'door'], [31.4, 32.7, 'meadow'], [32.7, 48.3, 'sheep'], [59.5, END + 1, 'class2']];
const segAt = (t) => SEG.find(([a, b]) => t >= a && t < b);
const projOn = (t) => (t >= 11.5 && t < 48.3) || t >= 59.5;
const SCRCOL = { leader: '#e0e0e0', class: '#d8ecc8', class2: '#d8ecc8', waiter: '#ffd8a0', door: '#d8e8ff', meadow: '#a8c0ff', sheep: '#a8c0ff' };
function drawScreen(t) {
  const v = segAt(t), q = Math.round(t * 15) / 15, kind = v ? v[2] : 'off', k = kind + '|' + (kind === 'off' ? 0 : q);
  if (k === scrKey) return; scrKey = k;
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalAlpha = 1; mx.textAlign = 'center'; mx.textBaseline = 'middle';
  const u = v ? q - v[0] : 0;
  if (kind === 'off') { mx.fillStyle = '#000'; mx.fillRect(0, 0, MW, MH); }
  if (kind === 'leader') {                                               // плівковий відлік 3-2-1
    mx.fillStyle = '#5a5a5e'; mx.fillRect(0, 0, MW, MH); const n = 3 - Math.floor((u * 2.4) % 3), a = ((u * 2.4) % 1) * Math.PI * 2;
    mx.fillStyle = '#8a8a8e'; mx.beginPath(); mx.moveTo(MW / 2, MH / 2); mx.arc(MW / 2, MH / 2, 400, -Math.PI / 2, -Math.PI / 2 + a); mx.closePath(); mx.fill();
    mx.strokeStyle = '#e8e8e8'; mx.lineWidth = 6; for (const r of [150, 190]) { mx.beginPath(); mx.arc(MW / 2, MH / 2, r, 0, 7); mx.stroke(); }
    mx.beginPath(); mx.moveTo(0, MH / 2); mx.lineTo(MW, MH / 2); mx.moveTo(MW / 2, 0); mx.lineTo(MW / 2, MH); mx.stroke();
    mx.fillStyle = '#ffffff'; mx.font = '900 220px Inter, sans-serif'; mx.fillText(String(n), MW / 2, MH / 2 + 12);
  }
  if (kind === 'class' || kind === 'class2') {                           // клас: «Мамо!»
    const w = kind === 'class2' ? u + 1.8 : u;
    sky('#e8e0b8', '#d8cc98', 330); mx.fillStyle = '#a8743a'; mx.fillRect(0, 330, MW, MH - 330);
    mx.fillStyle = '#2f5a44'; mx.fillRect(40, 50, 330, 190); mx.strokeStyle = '#7a5434'; mx.lineWidth = 12; mx.strokeRect(40, 50, 330, 190);
    mx.fillStyle = 'rgba(255,255,255,0.85)'; mx.font = '700 64px Inter, sans-serif'; mx.fillText('2 + 2 = ?', 205, 145);
    mx.fillStyle = '#e8eef6'; mx.beginPath(); mx.arc(520, 90, 46, 0, 7); mx.fill(); mx.strokeStyle = INK; mx.lineWidth = 5; mx.stroke(); mx.beginPath(); mx.moveTo(520, 90); mx.lineTo(520, 60); mx.moveTo(520, 90); mx.lineTo(542, 100); mx.stroke();
    cardAt(VC.teacher, 150, 440, 380, w > 2.4 ? 'shock' : 'smile', { look: [0.7, 0] });
    const up = ss(0.2, 0.7, w);
    cardAt(VC.kid, 470, 470, 330, w > 2.5 ? 'shock' : 'happy', { look: [-0.7, 0], opts: { blush: w > 2.5 } });
    arm(500, 330, lerp(520, 545, up), lerp(380, 235, up), '#f2c94c');
    mx.fillStyle = '#7a5434'; mx.fillRect(360, 380, 240, 26); mx.strokeStyle = INK; mx.lineWidth = 4; mx.strokeRect(360, 380, 240, 26);
    if (w > 2.0) bubble(390, 175, 'МАМО!', 46, [40, 60]);
    if (w > 2.9) { for (const [x, c] of [[90, '#e8a33a'], [250, '#6a4a3a'], [560, '#d6453a']]) { const b = 4 * Math.abs(Math.sin(q * 14 + x)); mx.beginPath(); mx.ellipse(x, 470 - b, 62, 56, 0, 0, 7); mx.fillStyle = c; mx.fill(); mx.lineWidth = 5; mx.strokeStyle = INK; mx.stroke(); } haha(320, 430, 54, q); }
  }
  if (kind === 'waiter') {                                               // кафе: «Смачного!» — «І вам теж!»
    sky('#f4d8b0', '#e8b880', MH); mx.fillStyle = 'rgba(160,60,40,0.25)'; for (let x = 0; x < MW; x += 60) mx.fillRect(x, 0, 24, 300);
    mx.fillStyle = '#ffe0a0'; mx.beginPath(); mx.arc(330, 40, 30, 0, 7); mx.fill();
    cardAt(VC.office, 420, 560, 360, u > 3.0 ? 'shock' : u > 2.8 ? 'happy' : 'smile', { look: [-0.7, 0.2], opts: { sweat: u > 3.2 } });
    cardAt(VC.waiter, 170, 520, 400, u > 3.0 ? 'focus' : 'proud', { look: [0.7, 0.3] });
    mx.fillStyle = '#f6f2ea'; mx.fillRect(200, 360, 440, 130); mx.strokeStyle = INK; mx.lineWidth = 5; mx.strokeRect(200, 360, 440, 130); mx.fillStyle = 'rgba(190,60,60,0.35)'; for (let x = 210; x < 640; x += 36) mx.fillRect(x, 360, 12, 130);
    const put = ss(0.2, 1.0, u), px = lerp(250, 380, put), py = lerp(300, 352, put);
    mx.beginPath(); mx.ellipse(px, py, 70, 18, 0, 0, 7); mx.fillStyle = '#ffffff'; mx.fill(); mx.stroke(); mx.beginPath(); mx.ellipse(px, py - 8, 40, 14, 0, 0, 7); mx.fillStyle = '#e8a33a'; mx.fill(); mx.stroke();
    if (put >= 1) { mx.strokeStyle = 'rgba(255,255,255,0.7)'; mx.lineWidth = 5; for (const dx of [-16, 0, 16]) { mx.beginPath(); for (let i = 0; i < 6; i++) mx.lineTo(px + dx + 6 * Math.sin(q * 6 + i + dx), py - 24 - i * 12); mx.stroke(); } }
    if (u > 1.3 && u < 3.6) bubble(170, 70, 'Смачного!', 40, [10, 60]);
    if (u > 2.85) bubble(450, 120, 'І вам теж!', 40, [-20, 60]);
  }
  if (kind === 'door') {                                                 // офіс: двері «ВІД СЕБЕ»
    sky('#e8eef6', '#c8d4e4', MH); mx.fillStyle = '#9aa6b8'; mx.fillRect(0, 400, MW, 80);
    const laugh = u > 2.3;
    cardAt(VC.andriy, 230, 430, 300, laugh ? 'happy' : 'smile', { look: [0.3, 0] }); cardAt(VC.lina, 410, 430, 290, laugh ? 'happy' : 'squint', { look: [-0.3, 0] });
    mx.fillStyle = 'rgba(190,225,255,0.45)'; mx.fillRect(140, 40, 360, 420); mx.strokeStyle = '#5a6a7a'; mx.lineWidth = 16; mx.strokeRect(140, 40, 360, 420);
    mx.fillStyle = '#d6453a'; mx.fillRect(220, 150, 200, 60); mx.fillStyle = '#ffffff'; mx.font = '900 38px Inter, sans-serif'; mx.fillText('ВІД СЕБЕ', 320, 182);
    mx.strokeStyle = '#d0d4da'; mx.lineWidth = 14; mx.beginPath(); mx.moveTo(470, 210); mx.lineTo(470, 330); mx.stroke();
    const pull = u > 2.0 ? Math.abs(Math.sin((u - 2.0) * 7)) : ss(0.4, 1.0, u) * 0.3;
    cardAt(VC.office, 560 + 16 * pull, 470, 350, u > 2.4 ? 'worried' : 'focus', { look: [-0.8, 0], rot: 0.08 * pull, opts: { sweat: u > 2.6 } });
    arm(545 + 16 * pull, 320, 475, 270, '#e8eef6');
    if (laugh) haha(320, 80, 50, q);
  }
  if (kind === 'meadow' || kind === 'sheep') {                           // нічна галявина й вівці
    sky('#1e2c5a', '#4a5a9a', 330); for (const [a, b] of mstars) { mx.fillStyle = 'rgba(255,255,255,0.8)'; mx.fillRect(a * MW, b * 280, 3, 3); }
    mx.fillStyle = '#fff6d8'; mx.beginPath(); mx.arc(530, 80, 38, 0, 7); mx.fill();
    mx.fillStyle = '#3f7a4a'; mx.beginPath(); mx.moveTo(0, 360); mx.quadraticCurveTo(320, 270, MW, 350); mx.lineTo(MW, MH); mx.lineTo(0, MH); mx.closePath(); mx.fill();
    fence(320, 400);
    if (kind === 'sheep') {
      const jumps = [34.2, 35.15, 36.05]; let cnt = 0;
      jumps.forEach((j, i) => { const a = (t - (j - 0.7)) / 1.4; if (a < 0 || a > 1) { if (a > 1) cnt = i + 1; return; } if (a > 0.5) cnt = i + 1;
        sheep(lerp(60, 600, a), 360 - 150 * Math.sin(Math.PI * a), 0.9, { legs: q * 18, rot: 0.3 * Math.cos(Math.PI * a) }); });
      const s4 = ss(36.9, 37.6, t), turn = t > 37.9, hop = ss(37.35, 37.6, t);
      if (t > 36.8) sheep(lerp(-20, 320, s4), lerp(370, 285, hop) - 20 * Math.sin(Math.PI * hop), 0.9, { legs: s4 < 1 ? q * 18 : 0, front: turn, lx: 0 });
      if (cnt) { mx.font = '900 110px Inter, sans-serif'; mx.lineWidth = 10; mx.strokeStyle = INK; mx.strokeText(String(cnt), 110, 110); mx.fillStyle = '#ffffff'; mx.fillText(String(cnt), 110, 110); }
      if (t > 38.65) bubble(330, 115, 'А пам\'ятаєш…', 30, [-10, 70]);
      if (t > 40.0) { mx.fillStyle = 'rgba(0,0,0,0.35)'; mx.fillRect(0, 0, MW, MH); mx.fillStyle = '#ffffff'; mx.fillRect(MW / 2 - 50, MH / 2 - 60, 34, 120); mx.fillRect(MW / 2 + 16, MH / 2 - 60, 34, 120); }
    }
  }
  if (kind !== 'off') {                                                  // зерно плівки, віньєтка, мерехтіння
    const g = mx.createRadialGradient(MW / 2, MH / 2, MW * 0.3, MW / 2, MH / 2, MW * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)'); mx.fillStyle = g; mx.fillRect(0, 0, MW, MH);
    mx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) { const [a, b] = mstars[(i + Math.round(q * 15)) % 60]; mx.fillRect(a * MW, b * MH, 2, 2); }
    if (u < 0.15 && kind !== 'class2') { mx.fillStyle = 'rgba(255,255,255,0.5)'; mx.fillRect(0, 0, MW, MH); }
  }
  S.scrTex.needsUpdate = true;
}

// ---------- дублі й камера (§13, §14) ----------
const HEAD = V(-0.2, 0.94, -1.74), BR = V(0.51, NS_TOP, -1.86), SCRV = S.SCR.clone();
const TAKES = {
  T1: { t0: 0, t1: 4.5, light: 'night', keys: [[-0.2, V(0.95, 1.95, 1.9), V(-0.05, 0.85, -1.6), 50, 0.15], [4.7, V(0.65, 1.8, 1.0), V(-0.05, 0.82, -1.65), 47, 0.2]] },
  T2: { t0: 4.5, t1: 7.9, light: 'night', keys: [[4.3, V(-0.2, 1.95, -0.1), V(-0.2, 0.78, -1.55), 40, 0.3], [8.1, V(-0.2, 1.85, -0.35), V(-0.2, 0.8, -1.58), 38, 0.35]] },
  T3: { t0: 7.9, t1: 11.0, light: 'night', keys: [[7.7, V(-0.07, 1.75, -0.3), V(-0.07, 0.8, -1.62), 41, 0.3], [9.5, V(-0.05, 1.72, -0.35), V(-0.05, 0.82, -1.64), 41, 0.3], [11.2, V(-0.02, 1.7, -0.4), V(-0.02, 0.83, -1.66), 41, 0.3]] },
  T4: { t0: 11.0, t1: 13.4, light: 'night', keys: [[10.8, V(0.72, 1.28, -0.55), V(0.42, 0.78, -1.84), 40, 0.35], [13.6, V(0.72, 1.25, -0.65), V(0.47, 0.78, -1.86), 38, 0.35]] },
  T5: { t0: 13.4, t1: 17.0, light: 'night', keys: [[13.2, V(0.05, 1.5, -2.08), V(0.0, 1.58, 2.6), 40, 0.15], [17.2, V(0.0, 1.52, -1.2), V(0.0, 1.58, 2.6), 37, 0.1]] },
  T6: { t0: 17.0, t1: 19.6, light: 'night', keys: [[16.8, V(0.0, 1.82, -0.05), V(0.02, 0.8, -1.65), 44, 0.25], [19.8, V(0.02, 1.86, 0.1), V(0.04, 0.8, -1.65), 45, 0.25]] },
  T7: { t0: 19.6, t1: 23.6, light: 'night', keys: [[19.4, V(-0.85, 1.6, -1.95), V(0.0, 1.56, 2.6), 39, 0.15], [23.8, V(-0.55, 1.56, -1.0), V(0.0, 1.57, 2.6), 36, 0.1]] },
  T8: { t0: 23.6, t1: 25.5, light: 'night', keys: [[23.4, CLOCK.clone().add(V(-0.27, 0.13, 0.74)), CLOCK.clone().add(V(0, -0.02, 0)), 40, 0.8], [25.7, CLOCK.clone().add(V(-0.23, 0.11, 0.62)), CLOCK.clone().add(V(0, -0.02, 0)), 40, 0.8]] },
  T9: { t0: 25.5, t1: 27.2, light: 'night', keys: [[25.3, V(0.02, 1.8, -0.1), V(0.04, 0.8, -1.65), 44, 0.25], [27.4, V(0.02, 1.76, -0.22), V(0.04, 0.8, -1.65), 43, 0.25]] },
  T10: { t0: 27.2, t1: 31.4, light: 'night', keys: [[27.0, V(0.55, 1.4, -2.05), V(0.0, 1.6, 2.6), 39, 0.15], [31.6, V(0.3, 1.47, -0.9), V(0.0, 1.6, 2.6), 35, 0.1]] },
  T11: { t0: 31.4, t1: 32.7, light: 'night', keys: [[31.2, V(-0.2, 1.75, -0.5), V(-0.2, 0.82, -1.6), 38, 0.35], [32.9, V(-0.2, 1.72, -0.6), V(-0.2, 0.83, -1.6), 37, 0.35]] },
  T12: { t0: 32.7, t1: 37.1, light: 'night', keys: [[32.5, V(0.0, 1.47, -1.6), V(0.0, 1.58, 2.6), 40, 0.1], [37.3, V(0.0, 1.5, -0.6), V(0.0, 1.58, 2.6), 37, 0.1]] },
  T12b: { t0: 37.1, t1: 39.8, light: 'night', keys: [[36.9, V(0.03, 1.55, 0.55), V(0.02, 1.53, 2.6), 35, 0.1], [40.0, V(0.02, 1.55, 0.8), V(0.02, 1.53, 2.6), 34, 0.1]] },
  T13: { t0: 39.8, t1: 43.6, light: 'night', keys: [[39.6, V(-0.08, 1.72, -0.55), V(-0.1, 0.83, -1.6), 38, 0.35], [43.8, V(-0.08, 1.68, -0.68), V(-0.1, 0.84, -1.6), 37, 0.35]] },
  T14: { t0: 43.6, t1: 48.9, light: 'night', keys: [[43.4, V(0.78, 1.15, -0.72), V(0.5, 0.8, -1.86), 38, 0.35], [49.1, V(0.75, 1.12, -0.82), V(0.5, 0.78, -1.86), 37, 0.35]] },
  T15: { t0: 48.9, t1: 53.0, light: 'night', keys: [[48.5, V(0.45, 1.95, 1.4), V(-0.05, 0.8, -1.7), 46, 0.15], [53.2, V(0.3, 1.7, 0.45), V(-0.02, 0.82, -1.72), 44, 0.2]] },
  T16: { t0: 53.0, t1: 55.6, light: 'morning', keys: [[52.8, V(0.05, 1.6, 0.45), V(-0.04, 0.95, -1.7), 44, 0.2], [55.8, V(0.04, 1.58, 0.3), V(-0.04, 0.96, -1.7), 43, 0.2]] },
  T17: { t0: 55.6, t1: 60.5, light: 'morning', keys: [[55.4, V(0.8, 1.15, -0.75), V(0.5, 0.82, -1.86), 38, 0.35], [60.7, V(0.77, 1.12, -0.85), V(0.5, 0.8, -1.86), 37, 0.35]] },
  T18: { t0: 60.5, t1: END, light: 'morning', keys: [[60.3, V(0.9, 1.75, 0.6), V(-0.05, 0.9, -1.6), 48, 0.2], [62.6, V(1.0, 1.85, 0.9), V(-0.05, 0.9, -1.6), 50, 0.2]] },
};
const ORDER = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T12b', 'T13', 'T14', 'T15', 'T16', 'T17', 'T18'];
const DISS = [[48.9, 0.8, 'T14', 'T15']];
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
const takeAt = (t) => ORDER.find((id) => t >= TAKES[id].t0 && t < TAKES[id].t1) || 'T18';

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
const D_HIP = V(-0.2, 0.62, -1.25), B_HIP0 = V(0.08, 0.73, -1.68);
const pulse = (a, b, t, up = 0.15, dn = 0.25) => ss(a - up, a, t) * (1 - ss(b, b + dn, t));
function handW(a, local) { a.group.updateMatrixWorld(true); return a.pivot.localToWorld(local.clone()); }

function update(t, tid) {
  const T = TAKES[tid], id = tid;
  hideAll();
  S.popcorn.visible = false; S.kernels.forEach((k) => (k.visible = false)); sparkle.visible = false; flare.visible = false; ZZ.forEach((z) => (z.visible = false));
  S.flap.rotation.x = 0; S.pillow.position.set(-0.2, 0.62, -1.82); S.pillow.rotation.set(0.25, 0, 0); S.pillow.scale.set(0.42, 0.09, 0.2); S.clock.position.set(0.15, 0.56, 0.1); S.clock.rotation.set(0, -0.35, 0); S.btn.position.y = 0.1;
  drawClock(t); drawScreen(t);
  // камера
  const c = camAt(T, t);
  const hand = V(0.003 * Math.sin(2.1 * t) + 0.002 * Math.sin(3.7 * t + 1), 0.003 * Math.sin(1.7 * t + 2), 0.002 * Math.sin(2.9 * t));
  camera.position.copy(c.pos).add(hand); camera.fov = c.fov; camera.far = 4500; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(c.tgt);
  if (id === 'T16') { const sh = 0.01 * Math.exp(-(t - 53.1) * 4) * (t > 53.1 ? 1 : 0); camera.position.add(V(sh * Math.sin(t * 61), sh * Math.sin(t * 53), 0)); }
  const ta = clamp(t, T.lo + 0.06, T.hi - 0.06), c1 = camAt(T, ta - 0.05), c2 = camAt(T, ta + 0.05), yaw = (q) => Math.atan2(q.tgt.x - q.pos.x, q.tgt.z - q.pos.z);
  let dy = yaw(c2) - yaw(c1); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.rotateZ(THREE.MathUtils.degToRad(0.4 * Math.sin(0.6 * t + 0.5)) + 0.06 * Math.tanh(-dy * 0.8 / 0.06));
  camera.updateMatrixWorld();
  dofMat.uniforms.focus.value = camera.position.distanceTo(c.tgt); dofMat.uniforms.ap.value = c.ap;
  scene.fog = null; grade.uniforms.flash.value = 0;
  // світло
  const morning = T.light === 'morning';
  const L = applyLight(morning ? P.morning : P.night);
  grade.uniforms.warm.value = L.warm;
  aimKey(L, V(-0.2, 0.7, -1.2)); key.shadow.camera.updateProjectionMatrix();
  fill.position.copy(camera.position).add(V(0, 2, 0)); fill.target.position.copy(c.tgt);
  const lamp = morning ? 0 : 1 - ss(3.85, 3.95, t);
  pLamp.intensity = 1.2 * lamp; S.lampShade.emissiveIntensity = 0.8 * lamp; S.ceilMat.emissiveIntensity = 0;
  S.winMat.emissiveIntensity = morning ? 0.15 : 1.6;
  S.clockMat.emissiveIntensity = morning ? 1.4 : 2.2; pClock.intensity = morning ? 0 : 0.12;
  pFace.intensity = morning ? 0 : 0.5;
  const on = projOn(t), seg = segAt(t), warm = on ? ss(11.5, 11.8, t) * (t >= 59.5 ? ss(59.5, 59.7, t) : 1) : 0, flick = 1 + 0.04 * Math.sin(t * 37) + 0.03 * Math.sin(t * 23);
  S.scrMat.emissiveIntensity = (morning ? 0.55 : 0.8) * warm * flick; S.lensMat.emissiveIntensity = 5 * warm;
  const col = seg ? SCRCOL[seg[2]] : '#ffffff'; pScr.color.set(col); pScr2.color.set(col);
  pScr.intensity = (morning ? 0 : 2.5) * warm * flick; pScr2.intensity = (morning ? 0 : 1.4) * warm * flick;
  if (warm > 0.01) { flare.visible = true; flare.position.copy(LENS).add(V(-0.01, 0, 0.012)); flare.scale.setScalar(0.045); flare.material.opacity = 0.3 * warm; }
  updDust(t, warm > 0.01 && !morning);

  // ---- Денис ----
  const bags = t > 31.0;
  let th = -1.0, dop = { tr: TR.denys, opts: { sit: true, bags }, arms: false }, flap = 0;
  if (t < 4.5) { const reach = pulse(3.3, 3.95, t, 0.4, 0.4); dop.arms = reach > 0.02; if (dop.arms) { dop.handRW = V(0.15, 0.75, -1.5).lerp(S.LAMP.clone().add(V(-0.05, -0.12, 0.05)), reach); dop.handLW = V(-0.45, 0.72, -1.45); } }
  if (t >= 4.5 && t < 7.9) { const fl = pulse(4.75, 5.05, t, 0.15, 0.2), pull = pulse(5.6, 5.9, t, 0.2, 0.3); dop.bob = 0.025 * fl; S.pillow.scale.set(0.42 + 0.03 * fl, 0.09 - 0.02 * fl, 0.2);
    flap = -0.18 * pull; dop.arms = pull > 0.02; if (dop.arms) { dop.handRW = V(0.0, 0.76, -1.38); dop.handLW = V(-0.4, 0.76, -1.38); } }
  let cover = 0;                                                        // ковдра на картці: верхній край, px (1010 — немає)
  if (t >= 17.0 && t < 31.4) {
    const c = t < 19.6 ? ss(18.0, 18.9, t) : 1; cover = lerp(1010, 250, c);
    if (t >= 25.5 && t < 27.2) cover = lerp(250, 540, ss(25.6, 25.95, t));
    const grab = t > 17.85 && t < 19.0; dop.arms = grab;
    if (grab) { const yl = (1500 - Math.max(cover, 560)) / 728; dop.handR = V(0.2, yl, 0.06); dop.handL = V(-0.2, yl, 0.06); }
  }
  if (t >= 39.8 && t < 43.6) cover = 640;
  if (t >= 39.8 && t < 43.6) { dop.opts.cover = cover; dop.arms = true; const pr = ss(39.9, 40.3, t), sh = 0.008 * Math.sin(t * 9); dop.handRW = V(-0.16, 0.9 + sh, -1.4).lerp(V(-0.15, 0.95 + sh, -1.38), pr); dop.handLW = V(-0.27, 0.9 - sh, -1.4).lerp(V(-0.25, 0.95 - sh, -1.38), pr); }
  if (t >= 48.4 && t < 53.0) th = -1.08;
  if (t >= 53.0 && t < 60.5) { const up = ss(53.12, 53.45, t); th = lerp(-1.08, -0.08, up); dop.bob = 0.06 * Math.sin(Math.PI * ss(53.12, 53.55, t)); dop.opts = { sit: true, bags: true };
    if (t > 55.6) { dop.arms = true; dop.handR = V(0.22, 0.78, 0.12); dop.handL = V(-0.22, 0.78, 0.12); } }
  if (t >= 60.5) { const dn = ss(60.6, 61.0, t), pil = ss(61.0, 61.45, t); th = lerp(-0.08, -1.08, dn);
    dop.arms = true; const hd = D_HIP.clone().add(V(0, 0.58 * Math.cos(th), 0.58 * Math.sin(th))), nrm = V(0, -Math.sin(th), Math.cos(th));
    S.pillow.position.copy(V(-0.2, 0.62, -1.82).lerp(hd.clone().addScaledVector(nrm, 0.1), pil)); S.pillow.rotation.set(lerp(0.25, Math.PI / 2 + th, pil), 0, 0.1 * pil);
    dop.handRW = hd.clone().add(V(0.3, 0.1 + 0.02 * pil, 0.1)).lerp(S.pillow.position.clone().add(V(0.3, 0.02, 0.05)), pil); dop.handLW = hd.clone().add(V(-0.3, 0.1, 0.1)).lerp(S.pillow.position.clone().add(V(-0.32, 0.02, 0.05)), pil); }
  S.flap.rotation.x = flap; if (cover && cover < 1009) dop.opts.cover = Math.round(cover);
  lie(actors.denys, D_HIP, th, dop, t);

  // ---- Мозок ----
  const bo = { tr: TR.brain };
  if (t < 11.0) {                                                       // спить на подушці → прокидається → встає
    const sit = ss(8.85, 9.35, t), stand = ss(9.55, 9.9, t);
    if (stand < 0.01) lie(actors.brain, B_HIP0, lerp(-1.25, 0, sit), Object.assign(bo, { opts: { sit: true }, arms: sit > 0.5 }), t);
    else { const p = V(0.12, 0.7, -1.74); place(actors.brain, Object.assign(bo, { pos: p.clone().add(V(0, -0.1 * (1 - stand), 0)), opts: { sit: stand < 0.5 }, bob: 0.02 * Math.sin(Math.PI * stand),
      handR: t > 10.55 && t < 11.0 ? V(0.3, 1.38 + 0.03 * Math.sin(t * 18), 0.08) : undefined, handL: ss(9.6, 9.9, t) * (1 - ss(10.2, 10.4, t)) > 0.5 ? V(-0.3, 1.45, 0.05) : undefined }), t); }
  } else {
    let p = BR.clone(), o = { opts: {} };
    if (t < 11.4) { const hop = ss(11.0, 11.35, t); p = V(0.12, 0.7, -1.74).lerp(BR, hop).add(V(0, 0.12 * Math.sin(Math.PI * hop), 0)); }
    const press = (t0, t1) => pulse(t0, t1, t, 0.15, 0.2);
    const pr = Math.max(press(11.45, 11.6), press(48.2, 48.35), press(59.45, 59.6));
    if (pr > 0.01) { o.handRW = handW(actors.brain, RHAND).lerp(BTN.clone().add(V(0, 0.03, 0)), pr); S.btn.position.y = 0.1 - 0.006 * pr; }
    if (t >= 13.4 && t < 24.6) { o.bob = 0.008 * Math.abs(Math.sin(t * 11)) * (t > 16.3 && t < 17.6 || t > 22.6 ? 1 : 0); }
    if (t >= 25.5 && t < 43.6) {                                         // попкорн
      const out = ss(25.6, 25.95, t); S.popcorn.visible = true; o.handL = V(-0.18, 0.85, 0.15).lerp(V(-0.12, 0.95, 0.18), out);
      const eat = t > 26.0 && t < 40 ? Math.max(0, Math.sin((t - 26.0) * 2.6)) : 0; o.handR = V(0.2, 0.85, 0.12).lerp(V(0.05, 1.22, 0.16), eat);
    }
    if (t >= 43.6 && t < 48.9) {                                         // позіхає, потягується, «Добраніч», вимикає
      const str = pulse(44.3, 45.3, t, 0.3, 0.4); if (str > 0.01) { o.handL = V(-0.24, 0.8, 0.05).lerp(V(-0.2, 1.75, 0.05), str); o.handR = V(0.24, 0.8, 0.05).lerp(V(0.2, 1.75, 0.05), str); o.sy = 1 + 0.08 * str; }
      const wave = pulse(46.5, 47.2, t, 0.2, 0.2); if (wave > 0.01) o.handL = V(-0.3, 1.4 + 0.04 * Math.sin(t * 16), 0.08);
      const lay = ss(48.45, 48.85, t); if (lay > 0.01) { lie(actors.brain, BR.clone().add(V(-0.02, 0.14, 0.02)), lerp(0, -1.35, lay), Object.assign(bo, o, { opts: { sit: true }, arms: lay < 0.5 }), t); o = null; }
    }
    if (t >= 48.9 && t < 53.12) { lie(actors.brain, BR.clone().add(V(-0.02, 0.14, 0.02)), -1.35, Object.assign(bo, { opts: { sit: true }, arms: false }), t); o = null; }
    if (t >= 53.12 && t < 55.6 && o) { const up = ss(53.12, 53.4, t); p = BR.clone().add(V(0, 0.12 * Math.sin(Math.PI * up), 0)); }
    if (t >= 55.6) {                                                    // свіжий і бадьорий: зарядка, «Доброго ранку!»
      const jj = t > 56.3 && t < 57.7 ? Math.abs(Math.sin((t - 56.3) * 6)) : 0;
      if (jj > 0) { o.handL = V(-0.24, 0.8, 0.05).lerp(V(-0.34, 1.6, 0.05), jj); o.handR = V(0.24, 0.8, 0.05).lerp(V(0.34, 1.6, 0.05), jj); o.bob = 0.03 * jj; }
      const wave = pulse(57.75, 58.6, t, 0.15, 0.2); if (wave > 0.01) o.handL = V(-0.3, 1.42 + 0.04 * Math.sin(t * 16), 0.08);
      sparkle.visible = t < 58.8; sparkle.position.copy(BR).add(V(0, 0.4, 0.05)); sparkle.rotation.z = t * 0.8; sparkle.scale.setScalar(0.8 + 0.1 * Math.sin(t * 5));
    }
    if (o) place(actors.brain, Object.assign(bo, { pos: p }, o), t);
    if (S.popcorn.visible) { S.popcorn.position.copy(handW(actors.brain, (o && o.handL) || V(-0.12, 0.95, 0.18))).add(V(0, 0.0, 0.02)); S.popcorn.scale.setScalar(0.9);
      const eat = t > 26.0 && t < 40 ? Math.max(0, Math.sin((t - 26.0) * 2.6)) : 0; if (eat > 0.2) { const k = S.kernels[0]; k.visible = true; k.position.copy(handW(actors.brain, o.handR)); } }
  }
  // Z-z-z
  if (t >= 48.9 && t < 53.1) for (let i = 0; i < 4; i++) { const z = ZZ[i], ph = ((t * 0.45 + i * 0.25) % 1), src = i < 3 ? HEAD.clone().add(V(0.12, 0.2, 0)) : BR.clone().add(V(0.02, 0.3, 0.05));
    z.visible = true; z.position.copy(src).add(V(0.08 * ph + 0.03 * Math.sin(ph * 9), 0.35 * ph, 0)); z.scale.setScalar((i < 3 ? 1.2 : 0.6) * (0.5 + ph)); z.lookAt(camera.position); z.material.opacity = 1; z.visible = ph < 0.85; }
  // будильник дзвенить
  if (t >= 53.1 && t < 55.8) { const r = Math.sin(t * 70) * (1 - ss(54.8, 55.8, t)); S.clock.position.set(0.15 + 0.004 * r, 0.56 + 0.004 * Math.abs(r), 0.1); S.clock.rotation.set(0, -0.35 + 0.08 * r, 0.06 * r); }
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
window.BX = { THREE, scene, camera, update, layers, takeAt, S, actors, hemi, key, fill, grade, dofMat, renderer, FOG: null, snow, snowSeed, flare, dust: { lens: LENS.toArray(), scr: S.SCR.toArray() }, FPS, END, NF, ORDER, TAKES };
if (Q.get('bx')) await import('./export.js').then((m) => m.init(window.BX));
window.ready = true;
