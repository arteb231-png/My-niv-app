// «Ідеальне листування» — сцена фільму: дублі, камера, анімація, переходи, субтитри.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildCharacter } from '../personazhi/character.js';
import { CAST } from '../personazhi/chars.js';
import * as W from './world.js';
import { buildNight, buildCafe, buildBotWorld } from './locations.js';

const q = new URLSearchParams(location.search);
export const FW = +(q.get('w') || 720), FH = +(q.get('h') || 1280);
export const FPS = 30, TOTAL = 1736;
const PI = Math.PI;
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const v3 = (...a) => new THREE.Vector3(...a);

// ---------- рендерер і пост-обробка ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(FW, FH);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const out = document.createElement('canvas'); out.width = FW; out.height = FH;
const octx = out.getContext('2d');
document.body.appendChild(out);

const camera = new THREE.PerspectiveCamera(72, FW / FH, 0.1, 400);
const GRADE = {
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.15 }, sat: { value: 1.15 }, curve: { value: 0.32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, curve; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 s = c * c * (3.0 - 2.0 * c);            // S-крива
      c = mix(c, s, curve);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat);
      c += vec3(0.02, 0.008, -0.012) * smoothstep(0.5, 1.0, l);   // теплі світла
      c += vec3(-0.012, 0.0, 0.02) * (1.0 - smoothstep(0.0, 0.35, l)); // холодні тіні
      vec2 d = vUv - 0.5; float vg = 1.0 - vig * smoothstep(0.25, 0.75, length(d * vec2(1.0, 0.75)) * 1.4);
      float hk = smoothstep(0.96, 1.0, max(c.r, max(c.g, c.b)));
      c *= mix(vg, 1.0, hk);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};
function makeComposer(scene) {
  const comp = new EffectComposer(renderer);
  comp.setPixelRatio(1); comp.setSize(FW, FH);
  comp.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 5, aperture: 0.0008, maxblur: 0.008 });
  comp.addPass(bokeh);
  comp.addPass(new OutputPass());
  comp.addPass(new ShaderPass(GRADE));
  return { comp, bokeh };
}

// ---------- персонажі ----------
function mk(id) {
  let spec = CAST[id];
  if (id === 'vonaPhone') {
    spec = { ...CAST.vona, poses: { L: 'phone', R: 'hip' }, details: [...CAST.vona.details, { type: 'phone', side: 'L' }] };
  }
  const c = buildCharacter(spec);
  c.userData.id = id;
  c.userData.phase = (id.length * 1.37) % 3;
  c.userData.face = '';
  const ph = c.userData.phone;
  if (ph) {
    const scr = W.phoneScreen();
    ph.scr.material = new THREE.MeshBasicMaterial({ map: scr.tex });
    ph.scr.geometry = new THREE.PlaneGeometry(0.105, 0.195);
    ph.g.children.filter((o) => o.isMesh && o !== ph.scr && o.geometry.type === 'PlaneGeometry' && o.position.z > 0.016).forEach((o) => (o.visible = false));
    ph.screen = scr;
  }
  return c;
}

// ---------- локації ----------
const NIGHT = buildNight(mk), CAFE = buildCafe(mk), BOT = buildBotWorld();
for (const L of [NIGHT, CAFE, BOT]) Object.assign(L, makeComposer(L.scene));
const rt = new THREE.WebGLRenderTarget(540, 1000, { samples: 2 });
const rtCam = new THREE.PerspectiveCamera(72, 540 / 1000, 0.1, 400);

// точки-якорі (світові координати)
function headOf(ch) { const p = new THREE.Vector3(); ch.userData.head.getWorldPosition(p); return p; }
function phoneOf(ch) { const p = new THREE.Vector3(); ch.userData.phone.g.getWorldPosition(p); return p; }
function fwd(ch) { return v3(Math.sin(ch.rotation.y), 0, Math.cos(ch.rotation.y)); }

// ---------- анімація персонажа ----------
function pick(list, t) { let v = list[0][1]; for (const [k, x] of list) if (t >= k) v = x; return v; }
function lastChange(list, t) { let k0 = -99; for (const [k] of list) if (t >= k) k0 = k; return k0; }
function keyed(list, t) { // [[t, v]] з плавним переходом 0.35 с перед ключем
  if (!list || !list.length) return 0;
  let v = list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [k, x] = list[i], d = list[i][2] || 0.35;
    if (t >= k) v = x; else if (t > k - d) { v = lerp(v, x, sm((t - (k - d)) / d)); break; } else break;
  }
  return v;
}
function animChar(ch, t, a = {}) {
  const u = ch.userData, body = u.body;
  const br = Math.sin((t + u.phase) * 2 * PI / 3.4);
  body.scale.y = 1 + 0.008 * br;
  u.headG.rotation.z = 0.035 * Math.sin((t + u.phase) * 0.9) + (a.tilt ? keyed(a.tilt, t) : 0);
  u.headG.position.y = u.headY + 0.01 * br;
  body.rotation.z = 0.012 * Math.sin((t + u.phase) * 0.7);
  if (a.expr) {
    let e = pick(a.expr, t);
    if (a.talk) for (const [t0, t1] of a.talk) if (t >= t0 && t < t1) e = Math.floor((t - t0) * 7.5) % 2 ? 'мова' : 'мова2';
    const per = 3.1 + u.phase * 0.4;
    let blink = ((t + u.phase * 1.7) % per) < 0.11 && !['сон', 'радість', 'регіт', 'серця'].includes(e);
    if (Math.abs(t - lastChange(a.expr, t)) < 0.07) blink = true;
    const key = e + (blink ? '|b' : '');
    if (key !== u.face) { u.setExpression(e, { blink }); u.face = key; }
  }
  for (const s of ['L', 'R']) if (a['arm' + s] && body.userData['arm' + s]) body.userData['arm' + s].g.rotation.z = keyed(a['arm' + s], t);
  if (u.phone && a.phoneVis !== undefined) u.phone.g.visible = typeof a.phoneVis === 'function' ? a.phoneVis(t) : a.phoneVis;
  if (u.screenLight && u.phone) { phoneOf(ch).toArray(); const p = phoneOf(ch); u.screenLight.position.copy(p).add(fwd(ch).multiplyScalar(0.4)); }
}

// ---------- камера: PCHIP + гаусове згладжування ----------
function pchip(ts, ys) {
  const n = ts.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = ts[i + 1] - ts[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  if (n === 2) { m[0] = m[1] = d[0]; }
  else {
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    m[0] = 0; m[n - 1] = 0; // кінці дубля: ease
  }
  return (t) => {
    if (t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
    let i = 0; while (t > ts[i + 1]) i++;
    const hh = h[i], s = (t - ts[i]) / hh, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * hh * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * hh * m[i + 1];
  };
}
function makeRig(keys, t0, t1) {
  const ts = keys.map((k) => k[0]);
  const comps = [];
  for (let c = 0; c < 7; c++) comps.push(pchip(ts, keys.map((k) => k[1][c])));
  const raw = (t) => comps.map((f) => f(t));
  return (t) => { // гаус σ = 0.1 с, 11 відліків у ±0.25 с, у межах дубля
    const acc = new Array(7).fill(0); let ws = 0;
    for (let i = -5; i <= 5; i++) {
      const tt = Math.min(t1, Math.max(t0, t + i * 0.05)), w = Math.exp(-((i * 0.05) ** 2) / (2 * 0.01));
      const r = raw(tt); for (let c = 0; c < 7; c++) acc[c] += r[c] * w; ws += w;
    }
    return acc.map((x) => x / ws);
  };
}
// ключ: [t, [px,py,pz, tx,ty,tz, fov]]
const K = (t, p, tg, fov = 72) => [t, [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]];
function frame(target, dir, dist, up = 0.35) { // камера на відстані dist від цілі, у напрямку dir (горизонт.)
  const d = dir.clone().normalize();
  return target.clone().add(d.multiplyScalar(dist)).add(v3(0, up, 0));
}

// ---------- бульбашки повідомлень (Д1) ----------
const NR = NIGHT.R;
const flights = [];
function flightPos(f, t) { const e = sm((t - f.t0) / (f.t1 - f.t0)); const p = f.from.clone().lerp(f.to, e); p.y += Math.sin(e * PI) * f.apex; return p; }
function flight(text, from, to, t0, t1, opts = {}) {
  const b = W.bubble(text, opts); b.visible = false; NIGHT.scene.add(b);
  flights.push({ b, from, to, t0, t1, apex: opts.apex ?? 2.2, face: opts.face ?? 0 }); return b;
}
// позиції вікон
const hisWin = v3(-8.6, 3.6, 0.0), herWin = v3(8.6, 3.6, 0.0);

// ---------- побудова дублів ----------
const vinN = NR.vin, vonaN = NR.vona, podN = NR.pod;
const CR = CAFE.R, BR = BOT.R;
const A = {}; // якорі
function anchors() {
  NIGHT.scene.updateMatrixWorld(true); CAFE.scene.updateMatrixWorld(true); BOT.scene.updateMatrixWorld(true);
  A.herHead = headOf(vonaN); A.hisHeadN = headOf(vinN); A.podHead = headOf(podN);
  A.hisPhoneN = phoneOf(vinN); A.herPhoneN = phoneOf(vonaN);
  A.herClock = NR.herClock.position.clone();
  A.cVin = headOf(CR.vin); A.cVona = headOf(CR.vona); A.cBar = headOf(CR.bar);
  A.cClock = CR.clock.position.clone();
  A.cTable = CR.tableTop.position.clone();
}
// розміщення для Д2 (його кімната, прискорений час): він глибше в кімнаті
const VIN_T1 = v3(-9.8, 0, 0.2), VIN_T2 = v3(-11.6, 0, 0.3);

anchors();
// Д2-якорі після переміщення
vinN.position.copy(VIN_T2); vinN.rotation.y = PI / 2 + 0.25; NIGHT.scene.updateMatrixWorld(true);
A.hisHead2 = headOf(vinN); A.hisPhone2 = phoneOf(vinN);
A.cal = NR.calendar.mesh.position.clone();
vinN.position.copy(VIN_T1); vinN.rotation.y = PI / 2; NIGHT.scene.updateMatrixWorld(true);

// кафе: телефон у піднятій руці (для пірнання)
A.cVinPhone = phoneOf(CR.vin);
CR.vona.userData.body.userData.armL.g.rotation.z = 0; CAFE.scene.updateMatrixWorld(true);
A.cVonaPhone = phoneOf(CR.vona);

const xF = v3(1, 0, 0), xB = v3(-1, 0, 0);
const TAKES = [];
function take(id, t0, t1, loc, keys, extra = {}) { const T = { id, t0, t1, loc, keys, ...extra }; T.rig = makeRig(keys, t0, t1); TAKES.push(T); return T; }

flight('♥', v3(-3, 6.5, -1), v3(9.15, 3.0, -0.45), 0.0, 1.6, { w: 0.8, h: 0.62, col: '#faf6ee', ink: '#d8403a', font: 80, apex: 1.2 });
flight('♥ ♥', herWin, v3(-8.9, 3.1, 0.2), 2.6, 3.9, { w: 1.1, h: 0.55, col: '#faf6ee', ink: '#d8403a', font: 70, apex: 1.6 });
flight('Я думаю про тебе так само', v3(-8.8, 3.3, 0.0), v3(8.6, 3.4, -0.3), 11.2, 13.8, { w: 2.3, h: 0.85, col: '#2f5fa8', ink: '#ffffff', font: 64, apex: 1.6, mine: true });

const FP = (tt) => flightPos(flights[2], tt);
// Д1: ніч, двір (0 — 18.55)
const hH = A.herHead, vH = A.hisHeadN, pH = A.podHead;
take('D1', 0, 18.75, NIGHT, [
  K(0.0, v3(5.6, 3.25, 1.0), v3(9.8, 2.2, -0.4), 72),
  K(0.45, v3(6.9, 2.95, 0.15), v3(9.8, 2.15, -0.5), 70),
  K(1.9, v3(7.15, 2.9, -0.05), v3(9.8, 2.12, -0.5), 68),
  K(2.75, v3(5.0, 3.6, 0.9), v3(0, 3.2, 0.3), 72),
  K(3.35, v3(-3.0, 3.6, 1.2), v3(-9.8, 2.4, 0.2), 72),
  K(3.95, v3(-6.6, 2.95, 0.7), v3(-9.8, 2.15, 0.2), 70),
  K(5.6, v3(-7.25, 2.85, 0.45), v3(-9.8, 2.15, 0.2), 64),
  K(6.45, v3(A.hisPhoneN.x + 1.05, A.hisPhoneN.y + 0.15, A.hisPhoneN.z - 0.45), A.hisPhoneN.clone().add(v3(0, 0.02, 0)), 46),
  K(8.4, v3(A.hisPhoneN.x + 0.95, A.hisPhoneN.y + 0.12, A.hisPhoneN.z - 0.38), A.hisPhoneN.clone().add(v3(0, 0.02, 0)), 44),
  K(9.1, v3(-1.0, 3.9, 1.6), v3(8, 3.0, -0.4), 72),
  K(9.85, v3(6.3, 3.3, 1.1), v3(12.5, 3.2, -0.9), 70),
  K(10.55, v3(6.45, 3.25, 1.0), v3(12.5, 3.15, -0.9), 68),
  K(11.05, v3(-4.6, 3.7, 2.6), v3(-8.6, 3.1, 0.0), 72),
  K(11.6, v3(-5.0, 3.65, 2.5), v3(-8.5, 3.2, 0.0), 70),
  ...[12.15, 12.7, 13.2].map((tt) => K(tt, FP(tt).add(v3(-2.4, 0.25, 1.5)), FP(tt), 66)),
  K(13.9, v3(6.8, 2.95, 0.4), v3(9.8, 2.2, -0.4), 66),
  K(14.75, v3(7.0, 3.0, 1.3), v3(11.0, 2.5, 1.2), 66),
  K(16.0, v3(7.6, 3.15, 1.55), v3(11.2, 2.6, 1.45), 60),
  K(18.75, v3(7.9, 3.2, 1.6), v3(11.2, 2.62, 1.45), 56),
]);
const ANIM = {
  D1: {
    vin: { expr: [[0, 'нейтральна'], [4.2, 'провина'], [6.3, 'хитрість'], [9.0, 'нейтральна'], [10.75, 'хитрість'], [12.4, 'усмішка']] },
    vona: { expr: [[0, 'закоханість'], [1.55, 'серця'], [3.0, 'закоханість'], [9.05, 'усмішка'], [12.35, 'серця'], [14.2, 'закоханість']] },
    pod: { expr: [[0, 'сон'], [14.6, 'скепсис'], [16.4, 'хитрість'], [17.36, 'скепсис']], tilt: [[0, 0.2], [14.6, 0, 0.3], [17.36, -0.06, 0.3]] },
  },
};

const ARM_UP_R = -1.75;
// ринг-коробочка в правій руці (з'являється в Д2)
const ringBox = new THREE.Group();
{
  const red = W.rbox(0.22, 0.14, 0.18, new THREE.MeshStandardMaterial({ color: '#9c2f4a', roughness: 0.6 }), 0.03); ringBox.add(red);
  const lid = new THREE.Group(); lid.position.set(0, 0.07, -0.09);
  const lm = W.rbox(0.22, 0.08, 0.18, new THREE.MeshStandardMaterial({ color: '#9c2f4a', roughness: 0.6 }), 0.03); lm.position.set(0, 0.04, 0.09); lid.add(lm); ringBox.add(lid);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 10, 24), new THREE.MeshStandardMaterial({ color: '#d8b04a', metalness: 1, roughness: 0.2 })); ring.position.y = 0.12; ringBox.add(ring);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color('#e8f4ff').multiplyScalar(5) })); gem.position.y = 0.19; ringBox.add(gem);
  ringBox.userData.lid = lid;
  const arm = vinN.userData.body.userData.armR; const hp = vinN.userData.body.userData.handR;
  ringBox.position.copy(hp).add(v3(0, 0.13, 0.12)); ringBox.scale.set(1.3, 1.3, 1.3 / 0.25 * 0.5);
  arm.inner.add(ringBox); ringBox.visible = false;
}
vinN.position.copy(VIN_T2); vinN.rotation.y = PI / 2 + 0.25; vinN.userData.body.userData.armR.g.rotation.z = ARM_UP_R; ringBox.visible = true; NIGHT.scene.updateMatrixWorld(true);
const RB = new THREE.Vector3(); ringBox.getWorldPosition(RB);
vinN.userData.body.userData.armR.g.rotation.z = 0; vinN.position.copy(VIN_T1); vinN.rotation.y = PI / 2; ringBox.visible = false; NIGHT.scene.updateMatrixWorld(true);
// Д2: його кімната, 100 днів (18.55 — 23.85)
const h2 = A.hisHead2, ph2 = A.hisPhone2;
take('D2', 18.35, 23.85, NIGHT, [
  K(18.35, v3(-9.0, 3.1, 0.9), v3(-13.6, 3.1, 2.3), 70),
  K(19.45, v3(-9.6, 3.3, 1.3), v3(-15.5, 3.45, 3.0), 62),
  K(19.95, v3(ph2.x + 1.05, ph2.y + 0.15, ph2.z - 0.45), ph2.clone().add(v3(0, 0.03, 0)), 46),
  K(20.85, v3(ph2.x + 0.95, ph2.y + 0.12, ph2.z - 0.4), ph2.clone().add(v3(0, 0.03, 0)), 44),
  K(21.25, v3(h2.x + 2.4, h2.y + 0.3, h2.z + 0.9), h2.clone().add(v3(0, -0.35, 0.3)), 62),
  K(22.2, v3(h2.x + 2.15, h2.y + 0.28, h2.z + 0.8), h2.clone().add(v3(0, -0.38, 0.3)), 60),
  K(22.8, RB.clone().add(v3(2.3, 0.45, 0.5)), RB.clone().lerp(h2, 0.35).add(v3(0, -0.1, 0)), 58),
  K(23.85, RB.clone().add(v3(2.0, 0.4, 0.45)), RB.clone().lerp(h2, 0.3).add(v3(0, -0.1, 0)), 56),
]);
ANIM.D2 = { vin: { expr: [[18.3, 'радість'], [19.6, 'подив'], [20.95, 'радість'], [22.35, 'закоханість']], armR: [[18.3, 0], [22.55, ARM_UP_R, 0.45]] } };

// серця над головою (Д2)
const hearts = [];
for (let i = 0; i < 5; i++) { const h = W.bubble('♥', { w: 0.42, h: 0.42, col: '#faf6ee', ink: '#d8403a', font: 120 }); h.visible = false; NIGHT.scene.add(h); hearts.push(h); }
// аркуші календаря, що відлітають
const sheets = [];
for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.5), new THREE.MeshStandardMaterial({ color: '#faf6ee', side: THREE.DoubleSide, roughness: 0.9 })); s.visible = false; NIGHT.scene.add(s); sheets.push(s); }

// Д3: кафе (23.80 — 34.40)
const cV = A.cVin, cN = A.cVona, cB = A.cBar;
A.cClock = CR.clock.position.clone();
const vinF = fwd(CR.vin), vonaF = fwd(CR.vona);
take('D3', 23.8, 34.42, CAFE, [
  K(23.8, v3(-3.4, 4.6, 7.2), v3(0.4, 2.4, 0.9), 74),
  K(24.6, v3(-0.6, 3.6, 6.2), v3(0.55, 2.2, 0.9), 72),
  K(26.3, v3(0.55, 2.95, 5.0), v3(0.58, 2.05, 0.8), 70),
  K(27.0, v3(-2.55, 3.75, -1.3), v3(-3.0, 3.55, -5.5), 64),
  K(27.75, v3(-2.6, 3.72, -1.55), v3(-3.0, 3.55, -5.5), 62),
  K(28.25, frame(cV, vinF, 2.35, 0.32), cV.clone().add(v3(0.05, -0.38, 0)), 62),
  K(29.0, frame(cV, vinF, 2.15, 0.3), cV.clone().add(v3(0.05, -0.4, 0)), 60),
  K(29.5, frame(cN, vonaF, 2.35, 0.32), cN.clone().add(v3(-0.05, -0.38, 0)), 62),
  K(30.3, frame(cN, vonaF, 2.25, 0.3), cN.clone().add(v3(-0.05, -0.5, 0)), 62),
  K(31.25, frame(A.cVonaPhone, vonaF, 2.2, 0.35), A.cVonaPhone.clone().add(v3(-0.3, 0.05, 0)), 64),
  K(32.3, frame(A.cVonaPhone, vonaF.clone().add(v3(-0.25, 0, 0)), 0.95, 0.06), A.cVonaPhone.clone().add(v3(0, 0.02, 0)), 50),
  K(33.15, frame(A.cVonaPhone, vonaF.clone().add(v3(-0.25, 0, 0)), 0.85, 0.05), A.cVonaPhone.clone().add(v3(0, 0.02, 0)), 48),
  K(33.65, frame(cV, vinF, 2.15, 0.28), cV.clone().add(v3(-0.08, -0.38, 0)), 60),
  K(34.0, frame(A.cVinPhone, vinF.clone().add(v3(0.3, 0, 0)), 0.9, 0.08), A.cVinPhone.clone().add(v3(0, 0.02, 0)), 52),
  K(34.42, frame(A.cVinPhone, vinF.clone().add(v3(0.3, 0, 0)), 0.2, 0.02), A.cVinPhone.clone().add(v3(0, 0.02, 0)), 50),
]);
ANIM.D3 = {
  vin: { expr: [[23.7, 'усмішка'], [27.9, 'провина'], [31.6, 'шок'], [33.4, 'блюдця']] },
  vona: { expr: [[23.7, 'усмішка'], [27.0, 'нейтральна'], [29.1, 'провина'], [30.6, 'нейтральна'], [32.0, 'подив']],
    armL: [[23.7, -1.0], [31.0, 0, 0.6]], phoneVis: (t) => t > 30.45 },
  bar: { expr: [[23.7, 'нейтральна'], [26.9, 'подив'], [28.3, 'нейтральна']] },
};

// Д4: усередині телефона (34.40 — 44.75)
const sx = BR.slotX;
take('D4', 34.4, 44.75, BOT, [
  K(34.4, v3(-1.6, 3.15, 3.2), v3(-1.4, 3.0, 0), 72),
  K(35.6, v3(-0.9, 3.25, 5.2), v3(-0.6, 2.95, 0), 72),
  K(37.0, v3(sx - 0.2, 3.7, 6.2), v3(sx, 2.3, -1.6), 70),
  K(38.3, v3(sx - 0.1, 3.8, 5.8), v3(sx, 2.5, -1.2), 68),
  K(39.3, v3(sx - 1.4, 3.3, 4.6), v3(sx - 1.2, 3.0, 0), 66),
  K(40.15, v3(sx - 1.5, 3.3, 4.2), v3(sx - 1.3, 3.0, 0), 64),
  K(41.0, v3(0, 3.2, -4.0), v3(0, 2.4, -10), 70),
  K(43.3, v3(0, 3.1, -4.6), v3(0, 2.4, -10), 68),
  K(44.75, v3(0, 3.9, -2.6), v3(0, 2.3, -10), 72),
]);

// Д5: кафе, телефони на стійці (44.70 — 57.87), світанок з 54.8
const tp0 = CR.tablePhones[0].g.position.clone(), tp1 = CR.tablePhones[1].g.position.clone();
const tMid = tp0.clone().lerp(tp1, 0.5);
take('D5', 44.7, 57.9, CAFE, [
  K(44.7, tp0.clone().add(v3(0.0, 0.5, 0.3)), tp0.clone().add(v3(0, 0, 0.0)), 72),
  K(45.6, tMid.clone().add(v3(0.0, 1.05, 1.5)), tMid.clone().add(v3(0, 0.05, 0)), 68),
  K(46.6, v3(0.55, 2.95, 4.4), v3(0.58, 2.1, 0.8), 70),
  K(47.6, tMid.clone().add(v3(0.0, 1.05, 1.45)), tMid.clone(), 64),
  K(48.6, tMid.clone().add(v3(0.0, 0.95, 1.35)), tMid.clone(), 62),
  K(49.3, tp1.clone().add(v3(0.25, 0.8, 0.95)), tp1.clone(), 56),
  K(50.9, tp1.clone().add(v3(0.2, 0.75, 0.9)), tp1.clone(), 54),
  K(51.5, tp0.clone().add(v3(-0.25, 0.8, 0.95)), tp0.clone(), 56),
  K(52.15, tp0.clone().add(v3(-0.2, 0.8, 0.9)), tp0.clone(), 54),
  K(52.7, frame(cV, vinF, 2.2, 0.3), cV.clone().add(v3(0.05, -0.4, 0)), 60),
  K(53.55, frame(cV, vinF, 2.05, 0.3), cV.clone().add(v3(0.05, -0.42, 0)), 58),
  K(54.15, frame(cN, vonaF, 2.15, 0.3), cN.clone().add(v3(-0.05, -0.42, 0)), 60),
  K(54.7, v3(0.55, 3.0, 4.6), v3(0.58, 2.05, 0.8), 68),
  K(55.6, v3(0.55, 3.15, 5.4), v3(0.58, 2.15, 0.8), 70),
  K(57.9, v3(0.2, 3.7, 7.4), v3(0.45, 2.35, 0.5), 74),
]);
ANIM.D5 = {
  vin: { expr: [[44.6, 'провина'], [52.1, 'провина'], [53.4, 'усмішка'], [54.85, 'регіт'], [56.2, 'радість']], talk: [[52.16, 53.36]], armL: [[44.6, -0.95]], phoneVis: false },
  vona: { expr: [[44.6, 'провина'], [48.7, 'нейтральна'], [52.3, 'подив'], [53.5, 'усмішка'], [54.85, 'радість'], [56.0, 'регіт']], talk: [[53.81, 54.4]], armL: [[44.6, -1.0]], phoneVis: false },
  bar: { expr: [[44.6, 'нейтральна'], [54.8, 'сон']] },
};

// ---------- переходи ----------
// [час, тип, з, у, кадрів]
const TRANS = [
  { t: 18.55, type: 'dissolve', from: 'D1', to: 'D2', n: 10 },
  { t: 23.80, type: 'whip', from: 'D2', to: 'D3', n: 4 },
  { t: 34.40, type: 'cut', from: 'D3', to: 'D4' },       // пірнання: кадр уже залитий екраном
  { t: 44.72, type: 'cut', from: 'D4', to: 'D5' },       // екран в екрані: старт з телефона на стійці
];
const DAWN_T = 54.8, DAWN_N = 10;

// ---------- стан світу за часом ----------
const botCamRig = TAKES.find((x) => x.id === 'D4').rig;
function setNight(t) {
  const inD2 = t >= 18.55 - 0.2;
  vinN.position.copy(inD2 ? VIN_T2 : VIN_T1);
  vinN.rotation.y = PI / 2 + (inD2 ? 0.25 : 0);
  // бульбашки
  for (const f of flights) {
    const k = (t - f.t0) / (f.t1 - f.t0);
    f.b.visible = k >= 0 && k <= 1 && !inD2;
    if (!f.b.visible) continue;
    f.b.position.copy(flightPos(f, t));
    f.b.lookAt(camera.position); f.b.rotation.z += Math.sin(t * 6) * 0.05;
    const s = k > 0.92 ? Math.max(0.01, 1 - (k - 0.92) / 0.08) : Math.min(1, k * 8); f.b.scale.setScalar(s);
  }
  // телефони
  const vs = vinN.userData.phone.screen, hs = vonaN.userData.phone.screen;
  if (!inD2) {
    vs.draw({ mode: 'bot', typing: t * 1.6, title: 'Чат-бот', caption: t > 11 ? 'вставити ✓' : 'друкує…' });
    hs.draw({ msgs: [{ t: 'Не спиш? ♥', me: true }, ...(t > 1.6 ? [{ t: '♥', me: false }] : []), ...(t > 9.2 ? [{ t: 'Я думаю про тебе', me: true }] : []), ...(t > 13.6 ? [{ t: 'Я думаю про тебе так само', me: false }] : [])], title: 'Він ♥' });
  } else {
    const n = Math.round(1000 * sm((t - 19.75) / 1.0));
    vs.draw(t < 19.6 ? { mode: 'heart', title: 'Вона ♥' } : t < 21.0 ? { mode: 'counter', n, title: 'Вона ♥' } : { mode: 'heart', title: 'Вона ♥' });
  }
  // годинник 2:00
  NR.herClock.userData.draw(2, Math.floor(t / 2) % 2 ? 0 : 0);
  // гірлянда мерехтить (детерміновано)
  NR.garland.userData.bulbs.forEach((b, i) => b.material.color.setRGB(4 * (0.9 + 0.1 * Math.sin(t * 3 + i)), 3.2, 1.6));
  // прискорений час (Д2): день ↔ ніч
  if (inD2) {
    const ph = sm((t - 18.45) / 0.4) * (1 - sm((t - 22.4) / 0.8));
    const cyc = 0.5 + 0.5 * Math.sin((t - 18.5) * 2 * PI / 0.7 - PI / 2);
    const day = ph * cyc + (t > 22.4 ? 0.55 * sm((t - 22.4) / 0.8) : 0);
    NR.sun.intensity = 3.2 * day; NR.skyD.material.opacity = day;
    NR.hemi.intensity = 2.2 + 1.4 * day; NR.key.intensity = 1.3 * (1 - day);
    NR.hisLamp.intensity = 18 * (1 - day * 0.8);
    NR.sun.color.set(t > 22.4 ? '#ffc890' : '#fff0d8');
    // календар 1 → 100
    const n = Math.max(1, Math.min(100, Math.round(1 + 99 * sm((t - 18.6) / 1.05))));
    NR.calendar.draw(n);
    sheets.forEach((s, i) => {
      const k = (t - 18.65 - i * 0.16) / 0.7; s.visible = k > 0 && k < 1;
      if (s.visible) { s.position.copy(A.cal).add(v3(0.25 + k * 0.6, -0.75 - k * 2.2 + Math.sin(k * 6) * 0.15, 0.95 + k * 1.1)); s.rotation.set(k * 3, PI / 2 + k * 2, k * 1.5); }
    });
    hearts.forEach((h, i) => {
      const k = (t - 21.0 - i * 0.2) / 1.2; h.visible = k > 0 && k < 1;
      if (h.visible) { h.position.copy(A.hisHead2).add(v3(0.3, 0.6 + k * 1.4, (i - 2) * 0.35)); h.lookAt(camera.position); h.scale.setScalar(Math.sin(k * PI) * 1.0 + 0.01); }
    });
    ringBox.visible = t > 22.3;
    ringBox.userData.lid.rotation.x = -1.9 * sm((t - 23.0) / 0.35);
  } else {
    NR.sun.intensity = 0; NR.skyD.material.opacity = 0; NR.hemi.intensity = 2.2; NR.key.intensity = 1.3; NR.hisLamp.intensity = 18;
    ringBox.visible = false; sheets.forEach((s) => (s.visible = false)); hearts.forEach((h) => (h.visible = false));
    NR.calendar.draw(1);
  }
  NR.dust.userData.update(t);
  NR.trees.forEach((tr, i) => tr.userData.crown.forEach((c, k) => (c.rotation.z = 0.03 * Math.sin(t * 1.4 + i + k))));
  const a = inD2 ? ANIM.D2 : ANIM.D1;
  animChar(vinN, t, a.vin);
  animChar(vonaN, t, ANIM.D1.vona);
  animChar(podN, t, ANIM.D1.pod);
}
let FORCE_DAWN = null;
function setCafe(t) {
  const inD5 = t >= 44.6;
  const dawn = FORCE_DAWN ?? (t >= DAWN_T ? 1 : 0);
  CR.tablePhones.forEach((p) => (p.g.visible = inD5));
  if (inD5) {
    const flip = [sm((t - 49.75) / 0.45), sm((t - 51.3) / 0.45)];
    CR.tablePhones.forEach((p, i) => {
      const j = 1 - i; // 0 — його (лівий), 1 — її (правий)
      const f = i === 1 ? flip[0] : flip[1];
      p.g.rotation.z = f * PI; p.g.position.y = 1.7 + Math.sin(f * PI) * 0.25;
      if (t < 44.72 + 0.75 && i === 0) { p.screen.material.map = rt.texture; }
      else { p.screen.material.map = p.scr.tex; p.scr.draw({ mode: 'bot', typing: t * 2 + i * 0.5, title: 'Чат-бот', caption: (Math.floor(t * 2.5 + i) % 2) ? '…' : '♥' }); }
    });
  }
  // телефони в руках (Д3): бот
  for (const ch of [CR.vin, CR.vona]) {
    const ph = ch.userData.phone; if (!ph) continue;
    if (ch === CR.vin && t > 33.9 && t < 34.45) ph.scr.material.map = rt.texture;
    else { ph.scr.material.map = ph.screen.tex; ph.screen.draw({ mode: 'bot', typing: t * 1.5, blink: ((t * 10) | 0) % 31 === 0, title: 'Чат-бот', caption: '' }); }
  }
  CR.clock.userData.draw(3, 10 + Math.floor(t) % 60 / 60);
  CR.fan.rotation.y = t * 2.2;
  CR.car.position.z = -40 + ((t * 9) % 80);
  CR.tree.children.forEach((c, k) => (c.rotation.z = 0.02 * Math.sin(t * 1.3 + k)));
  CR.steam.forEach((s, i) => { const k = ((t * 0.6 + i / 6) % 1); s.position.set(-5.6 + Math.sin(i * 2 + t) * 0.12, 3.4 + k * 1.6, -4.0); s.scale.setScalar(0.6 + k * 1.4); s.material.opacity = 0.28 * (1 - k) * (1 - dawn); });
  CR.dust.userData.update(t);
  // світанок
  CR.chairsDay.visible = dawn < 0.5; CR.chairsDawn.visible = dawn >= 0.5;
  CR.skyDawn.material.opacity = dawn;
  CR.key.color.set(dawn > 0.5 ? '#ffb070' : '#fff0dc'); CR.key.intensity = lerp(2.6, 2.9, dawn);
  CR.key.position.set(lerp(18, 20, dawn), lerp(12, 4, dawn), lerp(3, 6, dawn));
  CR.hemi.color.set(dawn > 0.5 ? '#ffd0a8' : '#ffe6c8'); CR.hemi.intensity = lerp(1.6, 1.1, dawn);
  CR.pendants.forEach((p, i) => { p.pl.intensity = i === 0 ? 16 : 16 * (1 - dawn); p.l.userData.bulb.visible = i === 0 || dawn < 0.5; });
  CR.bar.rotation.x = 0.18 * dawn; CR.bar.position.z = -5.0 + 0.25 * dawn;
  const a = inD5 ? ANIM.D5 : ANIM.D3;
  animChar(CR.vin, t, a.vin);
  animChar(CR.vona, t, a.vona);
  animChar(CR.bar, t, a.bar);
  if (!inD5) CR.vin.userData.phone.g.visible = true;
}
function setBot(t) {
  const k = (x, d = 0.5) => sm(x / d);
  BR.bars.forEach((b, i) => {
    const g = k(t - 35.85 - i * 0.25, 0.8);
    b.bar.scale.y = Math.max(0.01, b.h * g); b.bar.position.y = b.h * g / 2;
    b.lab.position.set(0, b.h * g + 0.45, 0.2); b.lab.visible = g > 0.05;
  });
  const fly = k(t - 38.25, 0.6);
  BR.chosen.visible = fly > 0;
  if (fly > 0) {
    const from = BR.bars[0].g.position.clone().add(v3(0, BR.bars[0].h + 0.45, 0.2)), to = v3(BR.slotX, 3.0, 0);
    BR.chosen.position.copy(from.lerp(to, fly)); BR.chosen.position.y += Math.sin(fly * PI) * 0.8;
  }
  const grey = k(t - 39.2, 0.7);
  const greyC = new THREE.Color('#9a9aa0');
  [...BR.blocks, BR.chosen].forEach((b) => b.userData.mat.color.set(b === BR.chosen ? '#f2c230' : '#faf6ee').lerp(greyC, grey));
  BR.bars.forEach((b, i) => b.bar.material.color.set(['#f2c230', '#e07a2e', '#2a9d9b'][i]).lerp(greyC, grey));
  // боти
  for (const [bot, s] of [[BR.botA, 1], [BR.botB, -1]]) {
    const vis = t > 40.0 || t < 34.0;
    bot.visible = vis; bot.position.y = Math.abs(Math.sin(t * 4 + s)) * 0.06;
    bot.userData.draw({ typing: t * 2.5 + (s > 0 ? 0 : 0.5), blink: ((t + (s > 0 ? 0 : 1.3)) % 2.7) < 0.1 && t < 43.36 });
    bot.userData['arm' + 1].rotation.z = 0.3 * Math.sin(t * 5 + s);
    bot.userData['arm' + -1].rotation.z = -0.3 * Math.sin(t * 5 - s);
  }
  if (t > 43.36) { BR.botA.userData.draw({ blink: false }); BR.botB.userData.draw({ blink: false }); }
  BR.pp.forEach((b, i) => {
    const speed = t > 41.44 ? 2.6 : 1.0; const ph = (t - 40.5) * speed - i * 0.5;
    const kk = ph - Math.floor(ph); b.visible = t > 40.5 && ph > 0;
    const dir = Math.floor(ph) % 2 ? 1 : -1;
    const p = v3(-1.3 * dir + 2.6 * dir * kk, 3.5 + Math.sin(kk * PI) * 0.9, -10 + 0.4);
    b.position.copy(p); b.lookAt(camera.position);
  });
  BR.dust.userData.update(t);
}

// ---------- субтитри ----------
const WORDS = await (await fetch('./words.json')).json();
const SERVICE = new Set(['в', 'а', 'о', 'і', 'на', 'про', 'до', 'не', 'тож', 'й', '—']);
const SUBS = [];
{
  let i = 0;
  while (i < WORDS.length) {
    let txt = WORDS[i][0], st = WORDS[i][1], en = WORDS[i][2], j = i + 1, n = 1;
    const bare = (w) => w.replace(/[«»,.:?!—]/g, '').toLowerCase();
    while (j < WORDS.length && (SERVICE.has(bare(WORDS[j - 1][0])) || (n < 2 && en - st < 0.35 && !/[.?!:»]$/.test(WORDS[j - 1][0])))) {
      if (n >= 2 && !SERVICE.has(bare(WORDS[j - 1][0]))) break;
      txt += ' ' + WORDS[j][0]; en = WORDS[j][2]; j++; n++;
      if (n >= 3) break;
    }
    SUBS.push({ txt: txt.replace(/^— /, ''), st, en }); i = j;
  }
  for (let k = 0; k < SUBS.length - 1; k++) SUBS[k].en = SUBS[k + 1].st; // без порожніх проміжків
  SUBS[SUBS.length - 1].en = TOTAL / FPS;
}
await document.fonts.load('800 50px Montserrat');
function drawSub(t) {
  const s = SUBS.find((x) => t >= x.st - 0.03 && t < x.en - 0.03); if (!s || s.txt === '—') return;
  const fs = Math.round(FH * 0.04); // висота великих ≈ 2.9 % В
  octx.font = `800 ${fs}px Montserrat`; octx.textAlign = 'center'; octx.textBaseline = 'middle';
  const x = FW / 2, y = FH * 0.70;
  octx.lineJoin = 'round'; octx.miterLimit = 2;
  octx.shadowColor = 'rgba(0,0,0,0.55)'; octx.shadowBlur = fs * 0.25; octx.shadowOffsetY = fs * 0.06;
  octx.strokeStyle = '#1a1210'; octx.lineWidth = fs * 0.7 * 0.24; octx.strokeText(s.txt, x, y);
  octx.shadowColor = 'transparent'; octx.fillStyle = '#ffffff'; octx.fillText(s.txt, x, y);
}

// ---------- кадр ----------
const shake = (t) => v3(Math.sin(t * 1.3) * 0.012 + Math.sin(t * 2.9) * 0.006, Math.sin(t * 1.7 + 1) * 0.01, Math.sin(t * 1.1 + 2) * 0.01);
function setCam(T, t, extraYaw = 0) {
  const c = T.rig(t), c2 = T.rig(Math.min(T.t1, t + 1 / FPS));
  const p = v3(c[0], c[1], c[2]).add(shake(t)), tg = v3(c[3], c[4], c[5]);
  camera.position.copy(p); camera.fov = c[6]; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(tg);
  const yaw1 = Math.atan2(c[3] - c[0], c[5] - c[2]), yaw2 = Math.atan2(c2[3] - c2[0], c2[5] - c2[2]);
  let dy = yaw2 - yaw1; if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI;
  const roll = 0.018 * Math.sin(t * 0.55) + Math.tanh(dy * FPS * 0.35) * (1.5 * PI / 180) + (T.dutch ? T.dutch(t) : 0);
  camera.rotateZ(roll);
  if (extraYaw) camera.rotateY(extraYaw);
  const dist = p.distanceTo(tg);
  return dist;
}
function locSet(L, t) { if (L === NIGHT) setNight(t); else if (L === CAFE) setCafe(t); else setBot(t); }
function renderTake(T, t, extraYaw = 0) {
  locSet(T.loc, t);
  // живий екран для пірнання / екрана в екрані
  if ((T.id === 'D3' && t > 33.9) || (T.id === 'D5' && t < 44.72 + 0.75)) {
    const tb = T.id === 'D3' ? 34.4 : 44.75 - 0.001;
    setBot(tb); const c = botCamRig(tb);
    rtCam.position.set(c[0], c[1], c[2]); rtCam.fov = c[6]; rtCam.aspect = 540 / 1000; rtCam.updateProjectionMatrix(); rtCam.lookAt(c[3], c[4], c[5]);
    renderer.setRenderTarget(rt); renderer.render(BOT.scene, rtCam); renderer.setRenderTarget(null);
    locSet(T.loc, t);
  }
  const dist = setCam(T, t, extraYaw);
  const big = camera.fov < 58 ? 1.4 : 1.0;
  T.loc.bokeh.uniforms.focus.value = dist;
  T.loc.bokeh.uniforms.aperture.value = 0.0045 * Math.min(1.25, 2.0 / Math.max(0.6, dist * 0.5)) * big * 0.1;
  T.loc.bokeh.uniforms.maxblur.value = 0.006;
  T.loc.comp.render();
}
const dutchD1 = (t) => (t > 15.6 ? -0.05 * sm((t - 15.6) / 0.6) : 0);
TAKES[0].dutch = dutchD1;

function takeAt(t) { // основний дубль для часу t
  if (t < 18.55) return 'D1'; if (t < 23.8) return 'D2'; if (t < 34.4) return 'D3'; if (t < 44.72) return 'D4'; return 'D5';
}
const TK = Object.fromEntries(TAKES.map((x) => [x.id, x]));
window.renderFrame = (f) => {
  const t = f / FPS;
  octx.globalAlpha = 1;
  const id = takeAt(t);
  // наплив часу Д1 → Д2
  const tr = TRANS.find((x) => x.type !== 'cut' && Math.abs(t - x.t) < (x.n / 2) / FPS + 1e-6);
  if (tr && tr.type === 'dissolve') {
    const k = sm((t - (tr.t - tr.n / 2 / FPS)) / (tr.n / FPS));
    renderTake(TK[tr.from], t); octx.drawImage(renderer.domElement, 0, 0);
    renderTake(TK[tr.to], t); octx.globalAlpha = k; octx.drawImage(renderer.domElement, 0, 0); octx.globalAlpha = 1;
  } else if (tr && tr.type === 'whip') {
    const before = t < tr.t; const T = TK[before ? tr.from : tr.to];
    const subs = 8; octx.clearRect(0, 0, FW, FH);
    for (let s = 0; s < subs; s++) {
      const off = (s / subs - 0.5) / FPS; const tt = t + off;
      const k = (tt - (tr.t - 2 / FPS)) / (4 / FPS); // 0..1 через увесь ривок
      const yaw = before ? -sm(k * 2) * 0.9 : (1 - sm(k * 2 - 1)) * 0.9;
      renderTake(T, Math.max(T.t0, Math.min(T.t1, tt)), yaw);
      octx.globalAlpha = 1 / (s + 1); octx.drawImage(renderer.domElement, 0, 0);
    }
    octx.globalAlpha = 1;
  } else if (Math.abs(t - DAWN_T) < DAWN_N / 2 / FPS) { // наплив часу: та сама композиція, інше світло
    const k = sm((t - (DAWN_T - DAWN_N / 2 / FPS)) / (DAWN_N / FPS));
    FORCE_DAWN = 0; renderTake(TK.D5, t); octx.drawImage(renderer.domElement, 0, 0);
    FORCE_DAWN = 1; renderTake(TK.D5, t); octx.globalAlpha = k; octx.drawImage(renderer.domElement, 0, 0); octx.globalAlpha = 1;
    FORCE_DAWN = null;
  } else {
    renderTake(TK[id], t); octx.drawImage(renderer.domElement, 0, 0);
  }
  drawSub(t);
  return out.toDataURL('image/jpeg', 0.92);
};
window.FILM = { TOTAL, FPS, SUBS };
window.__ready = true;
