// «Вагон, який чекає» — сцена фільму: дублі, камера, анімація, переходи, субтитри.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { buildCharacter } from '../personazhi/character.js';
import { CAST } from '../personazhi/chars.js';
import { buildStation, buildGraph } from './locations.js';

// шрифти (кирилиця вантажиться лише з текстом-зразком) — до побудови табличок
for (const w of ['800', '900']) await document.fonts.load(`${w} 50px Montserrat`, 'Аа Ґґ 0123 Aa');
await document.fonts.ready;
const q = new URLSearchParams(location.search);
export const FW = +(q.get('w') || 720), FH = +(q.get('h') || 1280);
export const FPS = 30, TOTAL = 1578; // 52,6 с: остання репліка закінчується на 52,24
const PI = Math.PI;
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const v3 = (...a) => new THREE.Vector3(...a);

// ---------- рендерер і пост-обробка ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(FW, FH);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const out = document.createElement('canvas'); out.width = FW; out.height = FH;
const octx = out.getContext('2d');
document.body.appendChild(out);

const camera = new THREE.PerspectiveCamera(60, FW / FH, 0.1, 400);
const GRADE = {
  uniforms: { tDiffuse: { value: null }, vig: { value: 0.18 }, sat: { value: 1.12 }, curve: { value: 0.32 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, curve; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 s = c * c * (3.0 - 2.0 * c);
      c = mix(c, s, curve);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat);
      c += vec3(0.02, 0.008, -0.012) * smoothstep(0.5, 1.0, l);
      c += vec3(-0.012, 0.0, 0.02) * (1.0 - smoothstep(0.0, 0.35, l));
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

// ---------- персонажі й локації ----------
function mk(id) {
  const c = buildCharacter(CAST[id]);
  c.userData.id = id; c.userData.phase = (id.length * 1.37) % 3; c.userData.face = '';
  c.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return c;
}
const ST = buildStation(mk), GR = buildGraph();
for (const L of [ST, GR]) Object.assign(L, makeComposer(L.scene));
const SR = ST.R, GRR = GR.R;
const prov = SR.prov, pas = SR.pas, pasC = SR.pasCups;

function headOf(ch) { const p = new THREE.Vector3(); ch.userData.head.getWorldPosition(p); return p; }

// ---------- анімація персонажа ----------
function pick(list, t) { let v = list[0][1]; for (const [k, x] of list) if (t >= k) v = x; return v; }
function lastChange(list, t) { let k0 = -99; for (const [k] of list) if (t >= k) k0 = k; return k0; }
function keyed(list, t) { // [[t, v, d]] з плавним переходом d (0,35 с) перед ключем
  if (!list || !list.length) return 0;
  let v = list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [k, x] = list[i], d = list[i][2] || 0.35;
    if (t >= k) v = x; else if (t > k - d) { v = lerp(v, x, sm((t - (k - d)) / d)); break; } else break;
  }
  return v;
}
function animChar(ch, t, a = {}, run = 0) {
  const u = ch.userData, body = u.body, bu = body.userData;
  const br = Math.sin((t + u.phase) * 2 * PI / 3.4);
  body.scale.y = 1 + 0.008 * br;
  u.headG.rotation.z = 0.035 * Math.sin((t + u.phase) * 0.9) + (a.tilt ? keyed(a.tilt, t) : 0);
  u.headG.rotation.y = a.look ? keyed(a.look, t) : 0;
  u.headG.position.y = u.headY + 0.01 * br;
  body.rotation.z = 0.012 * Math.sin((t + u.phase) * 0.7);
  // біг: ноги й руки махають, тіло підстрибує й нахиляється вперед
  const w = t * 2 * PI * 2.6, sw = Math.sin(w);
  body.position.y = run * Math.abs(Math.cos(w)) * 0.12;
  body.rotation.x = run * 0.14;
  if (bu.legL) { bu.legL.rotation.x = run * 0.75 * sw; bu.legR.rotation.x = -run * 0.75 * sw; }
  for (const s of ['L', 'R']) {
    const arm = bu['arm' + s]; if (!arm) continue;
    const swing = (s === 'L' ? -1 : 1) * run * 0.6 * sw * (s === 'R' && u.suitcase ? 0.4 : 1);
    arm.g.rotation.x = swing + (a['arm' + s + 'x'] ? keyed(a['arm' + s + 'x'], t) : 0);
    arm.g.rotation.z = a['arm' + s] ? keyed(a['arm' + s], t) : (s === 'R' && u.suitcase ? -0.12 * run : 0);
  }
  if (u.scarfTail) u.scarfTail.rotation.x = 0.12 + run * (0.9 + 0.25 * Math.sin(t * 17)) + 0.04 * Math.sin(t * 1.3);
  if (a.expr) {
    let e = pick(a.expr, t);
    if (a.talk) for (const [t0, t1] of a.talk) if (t >= t0 && t < t1) e = Math.floor((t - t0) * 7.5) % 2 ? 'мова' : 'мова2';
    const per = 3.1 + u.phase * 0.4;
    let blink = ((t + u.phase * 1.7) % per) < 0.11 && !['сон', 'радість', 'регіт', 'серця'].includes(e);
    if (Math.abs(t - lastChange(a.expr, t)) < 0.07) blink = true;
    const key = e + (blink ? '|b' : '');
    if (key !== u.face) { u.setExpression(e, { blink }); u.face = key; }
  }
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
    m[0] = 0; m[n - 1] = 0;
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
  return (t) => {
    const acc = new Array(7).fill(0); let ws = 0;
    for (let i = -5; i <= 5; i++) {
      const tt = Math.min(t1, Math.max(t0, t + i * 0.05)), w = Math.exp(-((i * 0.05) ** 2) / (2 * 0.01));
      const r = raw(tt); for (let c = 0; c < 7; c++) acc[c] += r[c] * w; ws += w;
    }
    return acc.map((x) => x / ws);
  };
}
const K = (t, p, tg, fov = 60) => [t, [p.x, p.y, p.z, tg.x, tg.y, tg.z, fov]];
const TAKES = [];
function take(id, t0, t1, loc, keys, extra = {}) { const T = { id, t0, t1, loc, keys, ...extra }; T.rig = makeRig(keys, t0, t1); TAKES.push(T); return T; }

// ---------- рух потяга ----------
const DEPART = 42.55;
const trainX = (t, id) => (id === 'B3' && t > DEPART ? -0.9 * (t - DEPART) ** 2 : 0);

// ---------- пасажир: шлях бігу (Б1) ----------
const PROV_POS = v3(-1.05, 0, 0.8), PROV_ROT = 0.6;
const RUN = [ // [t, x, y, z]
  [3.9, 27.2, 0, 5.4], [6.0, 21.5, 0, 4.6], [9.0, 13.0, 0, 3.4], [12.0, 6.2, 0, 2.6], [14.6, 1.8, 0, 1.7],
  [15.2, 0.15, 0, 0.55], [15.65, 0.0, 0.25, -0.55], [16.3, -0.2, 0.25, -1.15],
];
const runX = pchip(RUN.map((r) => r[0]), RUN.map((r) => r[1]));
const runY = pchip(RUN.map((r) => r[0]), RUN.map((r) => r[2]));
const runZ = pchip(RUN.map((r) => r[0]), RUN.map((r) => r[3]));
function pasAt(t) { return v3(runX(t), runY(t) + (t > 15.15 && t < 15.65 ? Math.sin((t - 15.15) / 0.5 * PI) * 0.35 : 0), runZ(t)); }
function placePas(t) {
  const p = pasAt(t); pas.position.copy(p);
  const p2 = pasAt(t + 0.08); const dx = p2.x - p.x, dz = p2.z - p.z;
  const speed = Math.hypot(dx, dz) / 0.08;
  if (t < 15.7) pas.rotation.y = Math.atan2(dx, dz); else pas.rotation.y = lerp(Math.atan2(-0.2, -0.6), 0.25, sm((t - 15.7) / 0.5));
  return t > 3.9 && t < 15.3 ? Math.min(1, speed / 2.0) : 0;
}

// якорі
ST.scene.updateMatrixWorld(true);
prov.position.copy(PROV_POS); prov.rotation.y = PROV_ROT; ST.scene.updateMatrixWorld(true);
const A = {};
A.prov = headOf(prov);
A.clock = SR.clock.position.clone();
A.board = SR.board.position.clone();
const door = v3(0, 0, -0.2);
placePas(16.6); ST.scene.updateMatrixWorld(true); A.pasIn = headOf(pas);
// фінал: він чекає з чаєм, вона виходить до дверей
const PASC_POS = v3(1.9, 0, 1.9), PASC_ROT = -0.6;
pasC.position.copy(PASC_POS); pasC.rotation.y = PASC_ROT; pasC.visible = true; ST.scene.updateMatrixWorld(true);
A.pasC = headOf(pasC); A.cups = new THREE.Vector3(); pasC.userData.cups[0].getWorldPosition(A.cups);
const cup2 = new THREE.Vector3(); pasC.userData.cups[1].getWorldPosition(cup2); A.cups.lerp(cup2, 0.5);
pasC.visible = false;
const PROV_IN = v3(0.0, 0.25, -0.4), PROV_IN0 = v3(-0.2, 0.25, -1.9);

// ---------- Б1: перон, ніч (0 — 20,5) ----------
const pH = A.prov;
const ROW = v3(-8.32, 4.56, 4.17); // рядок «23:47» на табло
const B1 = take('B1', 0, 20.5, ST, [
  K(0.0, v3(-9.5, 3.5, 5.4), v3(2.0, 2.9, 1.6), 56),
  K(1.4, v3(-4.0, 3.9, 5.5), v3(3.6, 4.4, 2.6), 50),
  K(2.3, v3(4.0, 5.0, 9.7), A.clock.clone().add(v3(0, -0.1, 0)), 40),
  K(3.55, v3(4.2, 5.05, 9.3), A.clock.clone().add(v3(0, -0.1, 0)), 38),
  K(4.4, v3(-3.6, 3.4, 5.0), v3(14, 1.9, 3.2), 54),
  K(6.85, v3(-2.6, 3.3, 4.6), v3(16, 1.9, 3.6), 50),
  K(7.4, pH.clone().add(v3(2.0, 0.25, 2.6)), pH.clone().add(v3(0, -0.3, 0)), 50),
  K(8.05, pH.clone().add(v3(1.8, 0.25, 2.3)), pH.clone().add(v3(0, -0.3, 0)), 48),
  ...[8.6, 9.6, 10.6, 11.55].map((tt, i) => { const p = pasAt(tt); return K(tt, p.clone().add(v3(-3.2 + i * 0.2, 3.0 + i * 0.12, 2.0 + i * 0.15)), p.clone().add(v3(-0.5, [2.2, 2.5, 2.8, 3.0][i], 0)), 50); }),
  K(12.15, pH.clone().add(v3(1.55, 0.1, 1.9)), pH.clone().add(v3(-0.15, -0.3, 0.1)), 48),
  K(12.95, pH.clone().add(v3(1.5, 0.1, 1.8)), pH.clone().add(v3(-0.15, -0.3, 0.1)), 48),
  K(13.4, pH.clone().add(v3(2.2, 0.2, 2.6)), pH.clone().add(v3(0.2, -0.2, 0)), 52),
  K(14.5, pH.clone().add(v3(2.6, 0.3, 3.0)), pH.clone().add(v3(0.4, -0.3, 0)), 54),
  K(15.2, v3(5.6, 3.2, 5.4), v3(0.4, 1.9, 0.2), 54),
  K(16.4, v3(5.0, 3.1, 5.2), v3(0.2, 2.0, 0.0), 52),
  K(17.1, A.pasIn.clone().add(v3(1.1, 0.0, 3.0)), A.pasIn.clone().add(v3(0.2, -0.35, 0)), 50),
  K(17.85, A.pasIn.clone().add(v3(1.0, 0.0, 2.8)), A.pasIn.clone().add(v3(0.2, -0.35, 0)), 48),
  K(18.8, v3(1.0, 4.2, 4.0), v3(-8.5, 4.9, 3.0), 48),
  K(19.9, v3(-3.6, 4.5, 3.9), ROW.clone().add(v3(0, 0.3, -0.2)), 44),
  K(20.5, ROW.clone().add(v3(0.75, 0.0, 0)), ROW.clone(), 40),
]);
const ANIM = {};
ANIM.B1 = {
  prov: { expr: [[0, 'нейтральна'], [7.05, 'подив'], [7.9, 'хитрість'], [11.9, 'хитрість'], [13.2, 'усмішка'], [15.6, 'подив'], [16.4, 'хитрість'], [17.05, 'усмішка']],
    look: [[0, 0], [4.3, 0.35, 0.5], [16.0, -0.9, 0.5], [18.3, 0, 0.6]],
    armRx: [[0, 0], [12.0, -1.95, 0.4], [12.95, -1.95], [13.3, -0.3, 0.35]], armR: [[0, 0], [12.0, 0.45, 0.4], [12.95, 0.45], [13.3, 0.1, 0.35]] },
  pas: { expr: [[0, 'нейтральна'], [3.9, 'страх'], [9.0, 'втома'], [11.6, 'страх'], [15.7, 'радість'], [16.6, 'усмішка'], [17.8, 'усмішка']], talk: [[17.02, 17.78]] },
};

// ---------- Б2: графік руху (20,5 — 35,95) ----------
const G = GRR;
const bufW = (i) => G.bufs[i].userData.x;
const B2 = take('B2', 20.5, 35.95, GR, [
  K(20.5, v3(-8.0, 5.15, 0.75), v3(-8.0, 5.15, -0.9), 42),
  K(21.5, v3(-7.5, 5.6, 5.0), v3(-6.0, 4.4, -1.2), 50),
  K(22.9, v3(-5.6, 5.4, 5.6), v3(-4.8, 4.3, -1.2), 50),
  K(24.4, v3(-4.6, 5.5, 6.6), v3(-4.0, 4.2, -1.2), 52),
  K(26.4, v3(-2.8, 6.2, 8.8), v3(-2.6, 4.8, -1.0), 54),
  K(27.3, v3(-7.5, 3.6, 8.2), v3(-8.5, 1.6, 0.5), 54),
  K(29.6, v3(-5.0, 3.6, 8.2), v3(-5.6, 1.8, 0.5), 54),
  K(30.6, v3(-2.2, 5.2, 10.5), v3(-1.6, 2.9, 0.8), 58),
  K(32.4, v3(1.0, 4.8, 10.2), v3(1.6, 2.6, 2.0), 56),
  K(33.5, v3(2.0, 4.1, 10.6), v3(2.0, 2.8, 3.0), 54),
  K(35.95, v3(2.0, 3.9, 9.8), v3(2.0, 2.85, 3.0), 52),
]);

// ---------- Б3: перон, інша ніч, він не приходить (35,95 — 45,3) ----------
const B3 = take('B3', 35.95, 45.3, ST, [
  K(35.95, v3(-3.6, 3.4, 5.0), v3(14, 1.9, 3.2), 54),
  K(37.95, v3(-2.4, 3.3, 4.6), v3(16, 1.9, 3.6), 48),
  K(38.5, v3(4.0, 5.0, 9.7), A.clock.clone().add(v3(0, -0.1, 0)), 40),
  K(39.85, v3(4.2, 5.05, 9.3), A.clock.clone().add(v3(0, -0.1, 0)), 38),
  K(40.4, pH.clone().add(v3(1.8, 0.2, 2.3)), pH.clone().add(v3(0, -0.3, 0)), 48),
  K(41.5, pH.clone().add(v3(1.5, 0.15, 2.0)), pH.clone().add(v3(0, -0.3, 0)), 46),
  K(42.2, v3(3.4, 3.2, 4.4), v3(0.2, 2.4, -0.3), 50),
  K(43.0, v3(2.3, 3.15, 2.9), v3(0.0, 2.75, -0.35), 46),
  K(43.9, v3(2.2, 3.15, 2.8), v3(0.0, 2.75, -0.35), 46),
  K(45.3, v3(4.6, 3.3, 5.0), v3(-1.0, 2.4, -0.4), 54),
]);
// зсув камери разом із вагоном (42,3–43,9), далі камера лишається на пероні
const camOX = (t) => {
  if (t < 43.9) return trainX(t, 'B3');
  const x0 = trainX(43.9, 'B3'), v = -1.8 * (43.9 - DEPART);
  return x0 + v * 0.45 * (1 - Math.exp(-(t - 43.9) / 0.45));
};
ANIM.B3 = {
  prov: { expr: [[35.9, 'нейтральна'], [37.2, 'подив'], [38.2, 'нейтральна'], [40.3, 'смуток'], [41.05, 'нейтральна'], [41.8, 'смуток'], [43.3, 'смуток']],
    look: [[35.9, 0.35], [42.4, 0.55, 0.5]],
    armRx: [[35.9, 0], [40.75, -1.95, 0.35], [41.7, -1.95], [42.05, 0, 0.35]], armR: [[35.9, 0], [40.75, 0.45, 0.35], [41.7, 0.45], [42.05, 0, 0.35]] },
};

// ---------- Б4: наступна ніч, чекає він (45,3 — 52,6) ----------
const cH = A.pasC;
const B4 = take('B4', 45.3, 52.6, ST, [
  K(45.3, v3(-5.2, 3.4, 8.0), v3(2.4, 3.0, 1.6), 56),
  K(47.3, v3(-3.2, 3.3, 6.8), v3(1.8, 2.8, 1.6), 52),
  K(48.75, A.cups.clone().add(v3(-0.6, 1.0, 2.6)), A.cups.clone().add(v3(0, 0.45, 0)), 44),
  K(50.55, A.cups.clone().add(v3(-0.5, 0.95, 2.4)), A.cups.clone().add(v3(0, 0.45, 0)), 42),
  K(51.2, v3(1.6, 3.4, 7.6), v3(1.0, 2.5, 0.4), 52),
  K(52.6, v3(1.8, 4.2, 9.0), v3(1.0, 2.5, 0.4), 54),
]);
ANIM.B4 = {
  pasC: { expr: [[45.2, 'усмішка'], [47.4, 'хитрість'], [48.6, 'усмішка'], [50.5, 'радість'], [51.6, 'закоханість']], look: [[45.2, 0], [49.8, -0.35, 0.5]],
    armL: [[45.2, 0], [50.9, -0.35, 0.4]], armLx: [[45.2, 0], [50.9, -0.35, 0.4]] },
  prov: { expr: [[45.2, 'нейтральна'], [49.85, 'подив'], [50.6, 'усмішка'], [51.5, 'радість']], look: [[45.2, 0], [49.9, 0.3, 0.4]] },
};

// ---------- переходи ----------
const TRANS = [
  { t: 20.5, type: 'cut', from: 'B1', to: 'B2' },          // пірнання в табло: рядок 23:47 → «розклад 23:47»
  { t: 35.95, type: 'whip', from: 'B2', to: 'B3', n: 4 },
  { t: 45.3, type: 'dissolve', from: 'B3', to: 'B4', n: 10 }, // наплив часу: наступна ніч
];

// ---------- стан світу ----------
const counter = SR.label('1', { w: 0.46, h: 0.46, col: '#faf6ee', bg: '#2f5fa8', glow: 1.3 });
counter.visible = false; ST.scene.add(counter);
// пара над стаканчиками
const steam = [];
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, opacity: 0.3, depthWrite: false }));
  ST.scene.add(m); steam.push(m);
}
function softTex() {
  if (softTex.t) return softTex.t;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); softTex.t = new THREE.CanvasTexture(c); return softTex.t;
}
function setStation(t, id) {
  const tx = trainX(t, id);
  SR.train.position.x = tx;
  // двері: відкриті; у Б3 зачиняються перед відправленням
  const close = 0;
  SR.door.leaves.forEach((lf) => (lf.position.x = lerp(lf.userData.openX, lf.userData.closedX, close)));
  // годинник
  let hm = [23, 46];
  if (id === 'B1') hm = t < 2.9 ? [23, 46] : [23, 47];
  if (id === 'B3') hm = t < 38.2 ? [23, 47] : t < 39.25 ? [23, 48] : [23, 49];
  if (id === 'B4') hm = [23, 37];
  const key = hm.join(':'); if (SR.clock.userData.k !== key) { SR.clock.userData.draw(...hm); SR.clock.userData.k = key; }
  SR.board.userData.draw(id === 'B1' ? sm((t - 18.6) / 0.6) : 0);
  SR.snow.userData.update(t);
  // персонажі
  pas.visible = id === 'B1'; pasC.visible = id === 'B4';
  counter.visible = false; steam.forEach((s) => (s.visible = false));
  if (id === 'B1') {
    prov.position.copy(PROV_POS); prov.rotation.y = PROV_ROT;
    const run = placePas(t);
    animChar(pas, t, ANIM.B1.pas, run);
    animChar(prov, t, ANIM.B1.prov);
    // рахунок до десяти
    const k = Math.floor((t - 13.3) / 0.27) + 1;
    if (t > 13.3 && t < 16.25) {
      const n = Math.min(10, k); counter.visible = true;
      if (counter.userData.n !== n) { counter.userData.redraw(String(n)); counter.userData.n = n; }
      counter.position.copy(A.prov).add(v3(0.85, 0.7, 0.2));
      const pop = 1 + 0.25 * Math.max(0, 1 - ((t - 13.3) % 0.27) / 0.12);
      counter.scale.setScalar(pop * (n === 10 ? 1.25 : 1)); counter.lookAt(camera.position);
    }
  } else if (id === 'B3') {
    // вона заходить у тамбур і їде разом із вагоном
    const k = sm((t - 41.85) / 0.45);
    const p = PROV_POS.clone().lerp(PROV_IN, k); if (k > 0 && k < 1) p.y += Math.sin(k * PI) * 0.15;
    prov.position.copy(p).add(v3(tx, 0, 0));
    prov.rotation.y = lerp(PROV_ROT, 0.45, sm((t - 42.0) / 0.6));
    animChar(prov, t, ANIM.B3.prov);
  } else if (id === 'B4') {
    pasC.position.copy(PASC_POS); pasC.rotation.y = PASC_ROT;
    animChar(pasC, t, ANIM.B4.pasC);
    const k = sm((t - 49.5) / 0.6);
    prov.position.copy(PROV_IN0.clone().lerp(PROV_IN, k)); prov.rotation.y = 0.45;
    animChar(prov, t, ANIM.B4.prov);
    ST.scene.updateMatrixWorld(true);
    const cp = pasC.userData.cups.map((c) => { const p = new THREE.Vector3(); c.getWorldPosition(p); return p; });
    steam.forEach((s, i) => {
      const kk = ((t * 0.5 + i / 5) % 1), c = cp[i % 2];
      s.visible = true; s.position.copy(c).add(v3(Math.sin(i * 3 + t * 2) * 0.06 * (1 + kk), 0.16 + kk * 0.7, 0));
      s.scale.setScalar(0.6 + kk * 1.6); s.material.opacity = 0.2 * (1 - kk) * Math.min(1, kk * 6); s.lookAt(camera.position);
    });
  }
}
function setGraph(t) {
  const pop = (t0, d = 0.3) => { const k = (t - t0) / d; return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 0.25 * Math.sin(k * PI) - 0.25 * (1 - k) * 0 ; };
  const sc = (o, t0) => { const s = t < t0 ? 0.001 : Math.min(1, (t - t0) / 0.25) * (1 + 0.2 * Math.sin(Math.min(1, (t - t0) / 0.4) * PI)); o.scale.setScalar(Math.max(0.001, s)); o.visible = t >= t0; };
  const glow = sm((t - 22.35) / 0.5);
  G.bufs.forEach((b) => (b.userData.mat.emissiveIntensity = 1.6 * glow * (0.85 + 0.15 * Math.sin(t * 5))));
  sc(G.lblBuf, 22.4);
  G.lblMin.visible = t > 23.15 && t < 26.6; if (G.lblMin.visible) sc(G.lblMin, 23.15);
  sc(G.lblPct, 24.6);
  // іграшковий потяг: перший перегін за 27,0–29,6
  const tx = lerp(-12.6, -4.6, sm((t - 27.0) / 2.6));
  G.toy.position.set(tx, 0, 0);
  G.stopwatch.visible = t > 26.7 && t < 30.4; if (G.stopwatch.visible) sc(G.stopwatch, 26.7);
  G.stopwatch.userData.hand.rotation.z = -sm((t - 27.2) / 1.8) * (10 / 60) * 2 * PI;
  const shrink = 1 - 0.2 * sm((t - 28.4) / 0.9);
  const b0 = G.bufs[0]; b0.scale.x = shrink; b0.position.x = b0.userData.x + b0.userData.w * (1 - shrink) / 2;
  // крихти: одна о 31,0; далі потік (сто ночей)
  const jar = G.jar.position.clone().add(v3(0, 2.3, 0));
  G.crumbs.forEach((c, i) => {
    const t0 = i === 0 ? 31.0 : 33.45 + (i - 1) * 0.055, d = i === 0 ? 1.3 : 0.75;
    const k = (t - t0) / d; c.visible = k > 0 && k < 1;
    if (!c.visible) return;
    const src = G.bar.position.clone().add(v3(G.bufs[i % 3].userData.x, 0.4, 0));
    const p = src.clone().lerp(jar, sm(k)); p.y += Math.sin(k * PI) * (i === 0 ? 2.5 : 1.6);
    c.position.copy(p); c.rotation.set(k * 6, k * 4, 0);
  });
  const fill = 0.12 * sm((t - 32.2) / 0.3) + 1.45 * sm((t - 33.6) / 2.2);
  G.jarFill.scale.y = Math.max(0.001, fill);
  // лічильники
  const nights = t < 32.3 ? 0 : t < 33.44 ? 1 : Math.round(1 + 99 * sm((t - 33.44) / 0.85));
  const secs = Math.round(10 * nights);
  const s1 = nights ? `${nights} ${nights === 1 ? 'ніч' : 'ночей'}` : '';
  const s2 = t > 34.4 ? `${secs} с` : '';
  if (G.cnt.userData.s !== s1) { G.cnt.userData.redraw(s1); G.cnt.userData.s = s1; }
  if (G.cnt2.userData.s !== s2) { G.cnt2.userData.redraw(s2); G.cnt2.userData.s = s2; }
  for (const l of [G.lblBuf, G.lblPct, G.lblMin, G.lblSched, G.cnt, G.cnt2, G.jarLbl]) { const p = new THREE.Vector3(); l.getWorldPosition(p); }
}

// ---------- субтитри ----------
const WORDS = await (await fetch('./words.json')).json();
const SERVICE = new Set(['в', 'у', 'а', 'о', 'і', 'й', 'на', 'до', 'не', 'за', 'з', 'ж', 'тож', 'як', '—']);
const SUBS = [];
{
  let i = 0;
  while (i < WORDS.length) {
    let txt = WORDS[i][0], st = WORDS[i][1], en = WORDS[i][2], j = i + 1, n = 1;
    const bare = (w) => w.replace(/[«»,.:?!—]/g, '').toLowerCase();
    while (j < WORDS.length && (SERVICE.has(bare(WORDS[j - 1][0])) || (n < 2 && en - st < 0.35 && !/[.?!:»,]$/.test(WORDS[j - 1][0])))) {
      if (n >= 2 && !SERVICE.has(bare(WORDS[j - 1][0]))) break;
      txt += ' ' + WORDS[j][0]; en = WORDS[j][2]; j++; n++;
      if (n >= 3) break;
    }
    SUBS.push({ txt: txt.replace(/^— /, '').replace(/ —$/, ''), st, en }); i = j;
  }
  for (let k = 0; k < SUBS.length - 1; k++) SUBS[k].en = SUBS[k + 1].st;
  SUBS[SUBS.length - 1].en = TOTAL / FPS;
}
octx.font = '800 40px Montserrat'; octx.fillText('Ґґ', -100, -100);
function drawSub(t) {
  const s = SUBS.find((x) => t >= x.st - 0.03 && t < x.en - 0.03); if (!s || s.txt === '—') return;
  const fs = Math.round(FH * 0.04);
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
  const ox = T.id === 'B3' ? camOX(t) : 0;
  const p = v3(c[0] + ox, c[1], c[2]).add(shake(t)), tg = v3(c[3] + ox, c[4], c[5]);
  camera.position.copy(p); camera.fov = c[6]; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.lookAt(tg);
  const yaw1 = Math.atan2(c[3] - c[0], c[5] - c[2]), yaw2 = Math.atan2(c2[3] - c2[0], c2[5] - c2[2]);
  let dy = yaw2 - yaw1; if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI;
  const roll = 0.018 * Math.sin(t * 0.55) + Math.tanh(dy * FPS * 0.35) * (1.5 * PI / 180);
  camera.rotateZ(roll);
  if (extraYaw) camera.rotateY(extraYaw);
  return p.distanceTo(tg);
}
function renderTake(T, t, extraYaw = 0) {
  if (T.loc === ST) setStation(t, T.id); else setGraph(t);
  const dist = setCam(T, t, extraYaw);
  if (T.loc === GR) setGraph(t);
  const big = camera.fov < 46 ? 1.4 : 1.0;
  T.loc.bokeh.uniforms.focus.value = dist;
  T.loc.bokeh.uniforms.aperture.value = 0.00045 * Math.min(1.25, 2.0 / Math.max(0.6, dist * 0.5)) * big;
  T.loc.bokeh.uniforms.maxblur.value = 0.006;
  T.loc.comp.render();
}
function takeAt(t) { if (t < 20.5) return 'B1'; if (t < 35.95) return 'B2'; if (t < 45.3) return 'B3'; return 'B4'; }
const TK = Object.fromEntries(TAKES.map((x) => [x.id, x]));
window.renderFrame = (f) => {
  const t = f / FPS;
  octx.globalAlpha = 1;
  const id = takeAt(t);
  const tr = TRANS.find((x) => x.type !== 'cut' && Math.abs(t - x.t) < (x.n / 2) / FPS + 1e-6);
  if (tr && tr.type === 'dissolve') {
    const k = sm((t - (tr.t - tr.n / 2 / FPS)) / (tr.n / FPS));
    renderTake(TK[tr.from], Math.min(TK[tr.from].t1, t)); octx.drawImage(renderer.domElement, 0, 0);
    renderTake(TK[tr.to], Math.max(TK[tr.to].t0, t)); octx.globalAlpha = k; octx.drawImage(renderer.domElement, 0, 0); octx.globalAlpha = 1;
  } else if (tr && tr.type === 'whip') {
    const before = t < tr.t; const T = TK[before ? tr.from : tr.to];
    const subs = 8; octx.clearRect(0, 0, FW, FH);
    for (let s = 0; s < subs; s++) {
      const tt = t + (s / subs - 0.5) / FPS;
      const k = (tt - (tr.t - 2 / FPS)) / (4 / FPS);
      const yaw = before ? -sm(k * 2) * 0.9 : (1 - sm(k * 2 - 1)) * 0.9;
      renderTake(T, Math.max(T.t0, Math.min(T.t1, tt)), yaw);
      octx.globalAlpha = 1 / (s + 1); octx.drawImage(renderer.domElement, 0, 0);
    }
    octx.globalAlpha = 1;
  } else {
    renderTake(TK[id], t); octx.drawImage(renderer.domElement, 0, 0);
  }
  drawSub(t);
  return out.toDataURL('image/jpeg', 0.92);
};
window.FILM = { TOTAL, FPS, SUBS };
window.__ready = true;
