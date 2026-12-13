// «Потоп із пива» — покадровий рендер. window.frame(i) → JPEG 1080×1920.
import * as THREE from 'three';
import { buildCharacter, KOMIRNYK, NACHALNYK, massSpec } from '../modelnyi-lyst/chars.js';
import { drawFace } from '../modelnyi-lyst/face.js';
import * as W from './world.js';
import * as T from './tex.js';

const FPS = 30, WIDTH = 1080, HEIGHT = 1920;
const words = await (await fetch('./words.json')).json();
const ff = new FontFace('Montserrat', 'url(./fonts/Montserrat.ttf)', { weight: '100 900' });
await ff.load(); document.fonts.add(ff);
const w = (i) => words[i].start;
export const DURATION = Math.ceil((words[words.length - 1].end + 0.3) * FPS) / FPS;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(WIDTH, HEIGHT);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const out = document.createElement('canvas'); out.width = WIDTH; out.height = HEIGHT;
const ctx = out.getContext('2d');
document.body.appendChild(out);

// ---------- світи ----------
const BR = W.brewery(), ST = W.street(), CT = W.court(), DN = W.dinner(), SC = W.scales();
const beerM = W.BEER(), foamM = W.FOAM();
const bursts = [
  W.makeBurst(BR.scene, BR.v1, BR.stav, beerM, foamM, BR.hoop, 1),
  W.makeBurst(BR.scene, BR.v2, BR.stav, beerM, foamM, BR.hoop, 2),
  W.makeBurst(BR.scene, BR.v3, BR.stav, beerM, foamM, BR.hoop, 3),
];

// ---------- персонажі ----------
const faceCache = new Map();
function faceTex(spec, expr) {
  const k = spec.name + spec.code + JSON.stringify(spec.face) + expr;
  if (!faceCache.has(k)) {
    const t = new THREE.CanvasTexture(drawFace(document.createElement('canvas'), expr, spec.face));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceCache.set(k, t);
  }
  return faceCache.get(k);
}
const actors = [];
let aid = 0;
function actor(scene, spec, pose, pos, expr = [[0, 'нейтральна']], o = {}) {
  const c = buildCharacter(spec, pose);
  c.root.position.set(...pos);
  if (o.flip) c.root.scale.x = -1;
  scene.add(c.root);
  const a = { c, spec, expr, phase: (aid++ * 0.77) % 3.1, period: 3.2 + (aid % 4) * 0.6, base: c.root.position.clone(), show: o.show || null, anim: o.anim || null, noBlink: o.noBlink };
  actors.push(a); return a;
}
const exprAt = (a, t) => { let e = a.expr[0][1]; for (const [tt, ee] of a.expr) if (t >= tt) e = ee; return e; };
const CLOSED = new Set(['радість', 'регіт', 'сон', 'серця', 'позіх', 'кліп']);

// Комірник
const pageTex = T.paper(['Обруч сповз.', '— доповів.'], { w: 512, h: 640, title: 'ЖУРНАЛ', titleSize: 50, size: 44 });
const K = {
  hold: actor(BR.scene, KOMIRNYK, 'hold', [2.6, 0, 2.2], [[0, 'нейтральна'], [w(40), 'подив'], [w(43), 'страх'], [w(53), 'провина'], [w(57), 'нейтральна'], [w(63), 'втома'], [w(69), 'смуток'], [w(82), 'шок']]),
  walkA: actor(BR.scene, KOMIRNYK, 'walk', [0, 0, 0], [[0, 'страх']]),
  walkB: actor(BR.scene, KOMIRNYK, 'walk', [0, 0, 0], [[0, 'страх']], { flip: true }),
  door: actor(BR.scene, KOMIRNYK, 'stand', [15.0, 0, -1.6], [[0, 'смуток']]),
};
{ // сторінка журналу на гросбуху
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.33), new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.9 }));
  p.position.z = 0.04; K.hold.c.prop.add(p);
}
// Начальник
const receipt = T.paper(['Пивоварня', 'за втрачене пиво', '', 'підпис: ________'], { w: 600, h: 760, title: 'ПОВЕРНЕННЯ', titleSize: 64, size: 36, after: (g) => { g.fillStyle = '#2a1d17'; g.font = `800 64px ${T.FONT}`; g.textAlign = 'center'; g.fillText('ПОДАТКУ', 300, 140); } });
const NACH_R = { ...NACHALNYK, prop(parent) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.98), new THREE.MeshStandardMaterial({ map: receipt, roughness: 0.9, side: THREE.DoubleSide })); m.position.set(0.62, 0.55, 0.1); g.add(m); parent.add(g); return g; } };
const N = {
  sit: actor(BR.scene, NACHALNYK, 'sit', [18.5, 0, 0.2], [[0, 'скепсис'], [w(48), 'втома'], [w(53), 'скепсис']]),
  door: actor(BR.scene, NACHALNYK, 'stand', [12.3, 0, 3.0], [[0, 'втома'], [w(65), 'позіх'], [w(66) - 0.05, 'хитрість']]),
  fin: actor(BR.scene, NACH_R, 'hold', [18.5, 0, 0.0], [[0, 'усмішка'], [w(133), 'радість'], [w(139), 'усмішка'], [w(141), 'хитрість']]),
};
// масовка
const P = {
  sail: { T: 'T1', top: '#8fa6b8', bottom: '#6a6a74', hair: 'fringe', hairColor: 'fair', hat: 'flat', hatColor: '#7a6a5a' },
  wash: { T: 'T5', top: '#c8a8a0', bottom: '#8a7a9a', hair: 'bun', hairColor: 'grey', hat: 'bonnet', hatColor: '#e8dcc8', female: true, skirt: true, apron: true },
  boy: { T: 'T4', top: '#a8b88a', bottom: '#6a5a4a', hair: 'curls', hairColor: 'red' },
  man2: { T: 'T3', top: '#b8a07a', bottom: '#5a5a5a', hair: 'bald', hairColor: 'black', hat: 'bowler', hatColor: '#5a4a40', mustache: '#4a3a30' },
  girl: { T: 'T1', top: '#c8b8d8', bottom: '#7a6a8a', hair: 'long', hairColor: 'black', female: true, skirt: true },
  old: { T: 'T5', top: '#9aa89a', bottom: '#5a5a64', hair: 'bald', hairColor: 'grey', mustache: '#c8c4c0' },
};
const L = {
  hook1: actor(ST.scene, massSpec(P.sail), 'cling', [-4.55, 0, -8], [[0, 'страх']], { flip: true }),
  hook2: actor(ST.scene, massSpec(P.wash), 'armsup', [-2.9, 0, -7.4], [[0, 'шок']]),
  low: actor(ST.scene, massSpec(P.man2), 'stand', [-0.6, 0, -24], [[0, 'подив'], [w(100), 'страх']]),
  top: actor(ST.scene, massSpec(P.boy), 'armsup', [1.2, 2.8, -24.1], [[0, 'шок']]),
  a1: actor(ST.scene, massSpec(P.girl), 'stand', [-2.4, 0, -13], [[0, 'подив'], [w(111), 'смуток']]),
  a2: actor(ST.scene, massSpec(P.old), 'stand', [0.6, 0, -14], [[0, 'подив'], [w(111), 'смуток']]),
  a3: actor(ST.scene, massSpec(P.sail), 'stand', [3.0, 0, -13.4], [[0, 'страх'], [w(111), 'смуток']]),
};
// присяжні: 12 з піднятою рукою (гачок) і 12 звичайних (фінал)
const coats = ['#4a4f5a', '#5a4a40', '#3a4a5a', '#4a4040', '#50504a', '#3e3a44'];
const accents = ['#f1e6cf', '#9c2f4a', '#d8962a', '#2a9d9b', '#f2c230', '#7a8a3a'];
const hats = [null, 'bowler', null, 'top', null, null];
const hairs = ['bald', 'fringe', 'cap', 'fringe', 'bald', 'cap'];
const hcol = ['grey', 'black', 'brown', 'fair', 'black', 'grey'];
const jurors = { raise: [], sit: [] };
for (let i = 0; i < 12; i++) {
  const row = i < 6 ? 0 : 1, col = i % 6;
  const spec = massSpec({ T: ['T1', 'T3', 'T5', 'T1', 'T2', 'T5'][(i * 5) % 6], top: coats[i % 6], noLegs: true, hair: hairs[(i * 7) % 6], hairColor: hcol[(i * 5) % 6], hat: hats[(i * 11) % 6], hatColor: '#3a2c24', collar: accents[(i * 7) % 6], mustache: i % 3 === 0 ? '#5a4a40' : null, brows: i % 2 ? 'Бр4' : 'Бр2' });
  spec.name = 'присяжний' + i;
  const pos = [-10 + col * 1.6 + row * 0.8, row ? 0.6 : 0, row ? -2.6 : -0.6];
  const ex = [['нейтральна', 'скепсис', 'втома'][i % 3]];
  jurors.raise.push(actor(CT.scene, spec, 'raise', pos, [[0, ['нейтральна', 'скепсис', 'хитрість'][i % 3]]]));
  jurors.sit.push(actor(CT.scene, spec, 'stand', pos, [[0, ex[0]], [w(129), i % 2 ? 'скепсис' : 'нейтральна']]));
}
// гості обіду у спогаді
const guests = [];
const gStyles = [
  { top: '#2f5fa8', hat: 'top', hatColor: '#2a2420', hair: 'cap', hairColor: 'black', mustache: '#2a1d17' },
  { top: '#c88aa0', hat: 'bonnet', hatColor: '#f1e6cf', hair: 'bun', hairColor: 'blond', female: true },
  { top: '#3a5a3a', hat: 'bowler', hatColor: '#4a3a30', hair: 'bald', hairColor: 'grey', mustache: '#c8c4c0' },
  { top: '#d8962a', hair: 'curls', hairColor: 'red', female: true },
  { top: '#4a4f5a', hat: 'top', hatColor: '#2a2420', hair: 'fringe', hairColor: 'fair' },
  { top: '#9c2f4a', hair: 'long', hairColor: 'brown', female: true, hat: 'beret', hatColor: '#2a9d9b' },
  { top: '#7a4fa0', hat: 'bowler', hatColor: '#3a2c24', hair: 'cap', hairColor: 'brown', mustache: '#5a2c18' },
  { top: '#2a9d9b', hair: 'bun', hairColor: 'black', female: true, hat: 'bonnet', hatColor: '#faf6ee' },
];
gStyles.forEach((g, i) => {
  const spec = massSpec({ T: ['T1', 'T3', 'T5', 'T1'][i % 4], noLegs: true, ...g }); spec.name = 'гість' + i;
  guests.push(actor(DN.scene, spec, 'sit', [-3.85 + i * 1.1, 0.2, -0.75], [[0, ['радість', 'усмішка', 'регіт', 'усмішка', 'радість', 'закоханість', 'регіт', 'усмішка'][i]], [12.0, ['регіт', 'радість', 'усмішка', 'регіт', 'усмішка', 'радість', 'радість', 'регіт'][i]]]));
});

// ---------- монтаж ----------
const CUT = [
  { take: 'street', t0: 0 },
  { take: 'court', t0: w(5) - 0.09 },
  { take: 'brew', t0: w(10) - 0.06 },
  { take: 'dinner', t0: w(24) - 0.06 },
  { take: 'brew', t0: w(32) - 0.07 },
  { take: 'piano', t0: w(36) - 0.07 },
  { take: 'brew', t0: w(39) - 0.07 },
  { take: 'street', t0: w(97) - 0.07 },
  { take: 'court', t0: w(127) - 0.08 },
  { take: 'office', t0: w(131) - 0.07 },
];
const takeAt = (t) => { let c = CUT[0]; for (const k of CUT) if (t >= k.t0) c = k; return c; };

// ---------- камера: Катмулл–Ром по ключах (час, позиція, ціль) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function path(keys, t) { // кубічний Ерміт з дотичними за часом, обмеженими від перельоту
  const n = keys.length;
  if (t <= keys[0][0]) return [keys[0][1].clone(), keys[0][2].clone()];
  if (t >= keys[n - 1][0]) return [keys[n - 1][1].clone(), keys[n - 1][2].clone()];
  let i = 0; while (keys[i + 1][0] < t) i++;
  const t0 = keys[i][0], t1 = keys[i + 1][0], d = t1 - t0, u = (t - t0) / d;
  const res = [];
  for (const c of [1, 2]) {
    const p0 = keys[i][c], p1 = keys[i + 1][c];
    const tan = (j) => {
      const a = keys[Math.max(0, j - 1)], b = keys[Math.min(n - 1, j + 1)];
      const m = b[c].clone().sub(a[c]).divideScalar(Math.max(1e-3, b[0] - a[0])).multiplyScalar(d);
      const lim = p1.distanceTo(p0) * 1.2; if (m.length() > lim) m.setLength(lim);
      return m;
    };
    const m0 = tan(i), m1 = tan(i + 1);
    const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
    res.push(p0.clone().multiplyScalar(h00).addScaledVector(m0, h10).addScaledVector(p1, h01).addScaledVector(m1, h11));
  }
  return res;
}
const runX = (t) => { const a = w(44), b = w(47) + 0.5; const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return 2.6 + (14.6 - 2.6) * u; };
const CAM = {
  street: [
    [0, V(-2.0, 3.0, -1.6), V(-4.0, 1.8, -8)], [1.8, V(-2.3, 3.1, 0.2), V(-4.0, 1.8, -8)],
    [w(97) - 0.1, V(0, 5.5, -50), V(0, 6, -78)], [w(99), V(0.5, 5, -30), V(0, 6, -70)], [w(101), V(1.2, 3.2, -6), V(-0.2, 1.7, -30)],
    [w(103), V(1.6, 3.3, -5), V(0.0, 1.8, -30)], [w(104), V(3, 13, -8), V(0, 3, -38)], [w(106), V(2, 14, -4), V(-1, 3, -42)],
    [w(107), V(0, 4.6, 0.5), V(0, 2.9, -14)], [w(110), V(0.6, 4.2, -2.5), V(0, 2.9, -14)],
    [w(112), V(1.5, 6.2, -3.5), V(-7, 6.4, -14)], [w(114), V(1.2, 6.0, -11), V(-7, 6.4, -15)],
    [w(115), V(-3.6, 2.6, -4.6), V(-7.4, 0.9, -8)], [w(118), V(-4.4, 1.3, -5.3), V(-7.5, 0.6, -8)],
    [w(121), V(-4.6, 1.2, -6.0), V(-7.5, 0.5, -8)], [w(124), V(-4.9, 1.4, -6.6), V(-7.5, 0.6, -8)],
    [w(125), V(-2.0, 3.6, -4.2), V(-6.9, 2.0, -8)], [w(127), V(-2.6, 3.5, -4.8), V(-6.9, 2.0, -8)],
  ],
  court: [
    [w(5) - 0.1, V(-10, 4.3, 11), V(-8, 2.5, -1)], [w(10), V(-5, 4.3, 11), V(-4.5, 2.5, -1)],
    [w(127) - 0.1, V(-8, 3.6, 9.5), V(-6.5, 3.0, -1)], [w(128), V(-5, 3.7, 9), V(-4, 3.0, -1)], [w(129), V(5, 4.5, 6), V(6, 4.0, -1.9)], [w(131), V(6.2, 4.5, 4.6), V(6, 4.0, -1.9)],
  ],
  brew: [
    [w(10) - 0.1, V(-2, 3.5, 24), V(0, 4, 0)], [w(12), V(-1.5, 4.5, 21), V(0, 5.5, -4)], [w(14), V(-1, 6.5, 19), V(-1, 7.5, -5)],
    [w(17), V(-1, 8.5, 19), V(-5, 8.5, -10)], [w(18) + 0.4, V(-1.5, 8.6, 18), V(-5.5, 8.7, -11)],
    [w(19), V(0.6, 6.4, 7), V(0, 6.1, -0.7)], [w(23) + 0.6, V(0.2, 6.3, 5.2), V(0, 6.0, -0.7)],
    [w(32) - 0.1, V(5.5, 3.8, 6.0), V(1.5, 3.2, -1)], [w(35) + 0.5, V(-2.5, 3.6, 6.0), V(-0.6, 3.2, -1)],
    [w(39) - 0.1, V(4.6, 3.0, 9.5), V(2.7, 1.7, 2)], [w(40), V(4.2, 2.9, 8.8), V(2.6, 1.6, 2)], [w(41), V(3.8, 2.6, 8.2), V(1.6, 1.1, 0.5)],
    [w(44), V(4.2, 3.0, 10.5), V(3.0, 1.5, 2)], [w(47), V(9.6, 3.2, 10.8), V(9.2, 1.7, 2.6)], [w(47) + 0.45, V(13.0, 3.4, 10.5), V(14.2, 1.9, 2.8)], [w(48), V(14.5, 3.4, 9.5), V(17.5, 1.9, 0.5)],
    [w(49), V(18.4, 2.6, 5.6), V(18.5, 1.75, 0)], [w(52), V(18.6, 2.5, 5.0), V(18.5, 1.7, 0)],
    [w(53), V(19.8, 2.9, 6.6), V(17.2, 2.0, -0.3)], [w(56), V(18.4, 2.9, 6.4), V(17.0, 2.0, -0.4)],
    [w(57), V(16.15, 2.15, 0.35), V(15.98, 1.74, -1.12)], [w(60) + 0.4, V(16.05, 2.05, 0.05), V(15.98, 1.74, -1.12)],
    [w(61), V(17.9, 9.3, 0.6), V(18.4, 9.9, -3.8)], [w(62) + 0.3, V(18.2, 9.6, 0.0), V(18.4, 10.0, -3.8)],
    [w(63), V(9.5, 4.0, 13), V(3, 3.0, -1)], [w(64), V(9.2, 3.8, 12.2), V(4, 2.8, 0)],
    [w(65), V(9.0, 3.2, 10.5), V(12.3, 1.9, 3)], [w(68) + 0.3, V(9.6, 3.2, 9.6), V(12.3, 1.9, 3)],
    [w(69), V(4.9, 3.0, 9.2), V(2.4, 3.1, -1)], [w(72) + 0.3, V(4.4, 3.0, 8.4), V(2.2, 3.2, -1)],
    [w(73), V(1.6, 1.9, 3.4), V(0.6, 1.5, -0.8)], [w(74) + 0.5, V(1.3, 1.95, 3.1), V(0.6, 1.5, -0.8)],
    [w(75), V(5.5, 5.5, 21), V(2.5, 6.5, -6)], [w(82), V(5.5, 6.5, 27), V(1.5, 6.5, -6)],
    [w(84), V(-3, 7, 26), V(-12, 6, -8)], [w(88), V(-6, 7.5, 26), V(-15, 6, -8)],
    [w(90), V(-10, 9, 30), V(-24, 6, -4)], [w(93), V(-10, 13, 34), V(-12, 5, -4)], [w(97), V(-6, 17, 38), V(-8, 4, -4)],
  ],
  dinner: [[w(24) - 0.1, V(-4.2, 3.4, 7.5), V(-2.6, 3.0, 0)], [w(29), V(0.5, 3.6, 7.6), V(0.6, 3.2, 0)], [w(30), V(0.2, 4.4, 9), V(0, 4.6, -3)], [w(32), V(0.8, 4.6, 9.4), V(0, 4.9, -3)]],
  piano: [[w(36) - 0.1, V(-1.5, 5.2, 22), V(0, 3.6, 0)], [w(39), V(1.5, 5.0, 20.5), V(0, 3.5, 0)]],
  office: [
    [w(131) - 0.1, V(19.2, 3.3, 9.5), V(18.5, 2.5, 0)], [w(133), V(18.7, 2.6, 6.0), V(18.6, 1.8, 0)], [w(137), V(18.5, 2.4, 4.8), V(18.8, 1.6, 0)],
    [w(139), V(18.8, 2.9, 6.6), V(18.4, 1.9, 0.5)], [w(141), V(17.8, 3.3, 9.4), V(17.2, 2.2, 0.8)], [DURATION, V(17.2, 3.6, 12.0), V(16.8, 2.4, 1.0)],
  ],
};

// ---------- стан світу за часом ----------
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const story = (t) => { // години на годиннику
  if (t < w(61)) return 16 + 28 / 60;
  if (t < w(63)) return 16 + 28 / 60 + ease((t - w(61)) / (w(63) - w(61) - 0.2));
  return 17 + 28 / 60 + Math.min(2, (t - w(63)) / 3) / 60;
};
const BURST = [w(82), w(89), w(92)];
const WALL = w(97) + 0.05; // прорив стіни на вулицю
const waveF = (t) => -78 + 21 * (t - WALL);

function shake(t) {
  let a = 0;
  for (const b of BURST) if (t > b) a += 0.5 * Math.exp(-(t - b) * 2.5);
  if (t > w(75) && t < w(82)) a += 0.03 * (t - w(75));
  if (t > WALL && t < w(107)) a += 0.18;
  for (const b of [w(105), w(106)]) if (t > b) a += 0.35 * Math.exp(-(t - b) * 4);
  return a;
}

function updateBrew(t) {
  const off = t >= CUT[9].t0;
  BR.hallClock.userData.set(story(t)); BR.offClock.userData.set(story(t));
  // обруч сповзає
  const hp = BR.v1.userData.hoops[1];
  const s = ease((t - w(42)) / 0.55);
  hp.position.y = 2.5 - 0.9 * s; hp.rotation.set(Math.PI / 2 + 0.09 * s, 0.05 * s, 0);
  // крапля зі шва
  const dp = ((t - w(41)) % 1.1) / 1.1;
  BR.drip.visible = t > w(41) && t < w(82) && !off;
  BR.drip.position.set(0.7, 1.75 - 1.7 * dp * dp, -0.72); BR.drip.scale.set(1, 1 + dp, 1);
  bursts.forEach((b, i) => b.update(off ? -1 : t - BURST[i]));
  if (off) { BR.v1.visible = BR.v2.visible = BR.v3.visible = false; }
  BR.flood.visible = t > BURST[0] + 0.5 && !off; BR.flood.position.y = 0.02 + Math.min(1.2, (t - BURST[0]) * 0.25);
  BR.dust.rotation.y = t * 0.01;
  // світло: удар від вибуху; у фіналі — холодне вікно контори
  const k = BR.scene.userData.key; k.intensity = BR.scene.userData.base.key * (1 + BURST.reduce((a, b) => a + (t > b ? 1.2 * Math.exp(-(t - b) * 6) : 0), 0));
  BR.offWindowLight.intensity = off ? 1.6 : 0;
  // контора: монети сиплються, 8 свічок
  BR.candles8.forEach((c, i) => { c.visible = off; c.userData.glow.scale.set(0.32, 0.32, 1); });
  BR.bag.rotation.z = off ? -0.9 * ease((t - w(139) + 0.3) / 0.5) : 0;
  pageTex.userData.draw(clamp01((t - w(58)) / 1.2));
  receipt.userData.draw(off ? clamp01((t - w(133)) / 1.6) : 0);
  updateCoins(t, off);
  // хто де
  const run = !off && t >= w(44) && t < w(48);
  let kv = false, kp = [2.6, 0, 2.2];
  if (!off) { if (t < CUT[6].t0) kv = false; else if (t < w(44)) kv = true; else if (t < w(48)) kv = false; else if (t < w(61)) { kv = true; kp = [16.0, 0, -1.2]; } else if (t < BURST[0] + 0.9) { kv = true; kp = [2.8, 0, 2.4]; } }
  K.hold.c.root.visible = kv; K.hold.c.root.position.set(...kp);
  const odd = Math.floor(t * 8) % 2 === 0;
  K.walkA.c.root.visible = run && odd; K.walkB.c.root.visible = run && !odd;
  for (const k2 of [K.walkA, K.walkB]) k2.c.root.position.set(runX(t), Math.abs(Math.sin(t * 25)) * 0.12, 2.2 + (runX(t) - 2.6) / 12 * 0.8);
  K.door.c.root.visible = off;
  N.sit.c.root.visible = !off && t < w(63) - 0.3;
  N.door.c.root.visible = !off && t >= w(63) - 0.3 && t < w(75);
  N.fin.c.root.visible = off;
}

const coinN = 60;
const coinI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), BR.coinM, coinN); BR.desk.add(coinI);
const coinD = Array.from({ length: coinN }, (_, i) => ({ x: 0.7 + ((i * 37) % 17) / 17 * 0.9 - 0.45, z: ((i * 53) % 11) / 11 * 0.9 - 0.45, d: i / coinN * 0.9, r: i * 1.7 }));
function updateCoins(t, off) {
  const d = new THREE.Object3D(); const t0 = w(139);
  coinD.forEach((c, i) => {
    const tt = t - t0 - c.d;
    if (!off || tt < 0) d.scale.setScalar(0);
    else { d.scale.setScalar(1); const y = Math.max(1.35 + (i % 6) * 0.03, 2.3 - 8 * tt * tt); d.position.set(1.3 - (1.3 - c.x) * Math.min(1, tt * 3), y, -0.2 + (c.z + 0.2) * Math.min(1, tt * 3)); d.rotation.set(c.r + tt * 9 * (y > 1.4 ? 1 : 0), 0, c.r); }
    d.updateMatrix(); coinI.setMatrixAt(i, d.matrix);
  });
  coinI.instanceMatrix.needsUpdate = true;
}

const dummy = new THREE.Object3D();
function updateStreet(t) {
  const hook = t < 10;
  const pos = ST.wave.geometry.attributes.position;
  const F = hook ? 999 : waveF(t);
  const lvlBehind = hook ? 1.45 : (t < w(106) + 0.3 ? 2.2 : Math.max(0.14, 2.2 - (t - w(106) - 0.3) * 1.6));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let y;
    if (!hook && t < WALL) y = -1;
    else if (z > F) y = -1;
    else {
      const dz = F - z;
      const crest = hook ? 0 : 7.6 * Math.exp(-Math.pow(dz / 9, 2)) * (t < w(106) + 0.3 ? 1 : Math.max(0, 1 - (t - w(106) - 0.3) * 2));
      y = lvlBehind + crest + 0.18 * Math.sin(z * 1.3 + t * 5 + x * 0.7) + 0.12 * Math.sin(x * 2.1 - t * 3);
      if (dz < 1.2 && !hook) y *= dz / 1.2;
    }
    pos.setY(i, y);
  }
  pos.needsUpdate = true; ST.wave.geometry.computeVertexNormals();
  ST.wave.visible = hook || t >= WALL;
  // гребінь піни
  for (let k = 0; k < ST.crestN; k++) {
    const x = -6 + (k % 24) * 0.52, row = Math.floor(k / 24);
    if (hook || t < WALL || t > w(106) + 0.6) dummy.scale.setScalar(0);
    else { dummy.position.set(x, 7.2 - row * 1.4 + 0.3 * Math.sin(k + t * 7), F - 4 - row * 1.5 + 0.4 * Math.sin(k * 1.7)); dummy.scale.setScalar(1 + 0.4 * Math.sin(k * 3.1 + t * 6)); }
    dummy.updateMatrix(); ST.crest.setMatrixAt(k, dummy.matrix);
  }
  ST.crest.instanceMatrix.needsUpdate = true;
  // плаваючі предмети (гачок)
  ST.floaters.visible = hook;
  ST.mug.position.set(-2.6 + t * 0.6, 1.5 + 0.12 * Math.sin(t * 4), -6.2); ST.mug.rotation.z = 0.3 * Math.sin(t * 2);
  ST.hat.position.set(-0.8 + t * 0.4, 1.47 + 0.1 * Math.sin(t * 3 + 1), -4.5);
  ST.stool.position.set(0.8, 1.5 + 0.1 * Math.sin(t * 3.4), -9);
  // уламки стіни
  ST.chunks.visible = !hook && t >= WALL;
  for (let k = 0; k < 70; k++) {
    const tt = t - WALL; const a = k * 2.399;
    dummy.position.set(Math.cos(a) * (k % 9) * 0.6 + Math.cos(a) * tt * 5, 4 + Math.sin(a) * 3 + tt * 9 - 11 * tt * tt, -77 + tt * (12 + (k % 7) * 3));
    if (dummy.position.y < 0.3) dummy.position.y = 0.3;
    dummy.rotation.set(k + tt * 5, k * 2 + tt * 3, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); ST.chunks.setMatrixAt(k, dummy.matrix);
  }
  ST.chunks.instanceMatrix.needsUpdate = true;
  // фасади падають
  ST.fall[0].rotation.z = 1.45 * Math.pow(clamp01((t - w(105)) / 0.6), 2);
  ST.fall[1].rotation.z = -1.45 * Math.pow(clamp01((t - w(106)) / 0.6), 2);
  ST.c8.forEach((c) => (c.visible = !hook && t > w(120)));
  // підвал: струмінь, свічка гасне
  ST.pour.visible = !hook && t >= w(119) && t < w(125);
  ST.pour.material.emissiveIntensity = 0.6 + 0.2 * Math.sin(t * 20);
  const out = t >= w(124);
  ST.bWin.material.map = out ? ST.bWinDark : ST.bWinLit;
  ST.bWinGlow.visible = !out;
  ST.smoke.visible = out && t < w(124) + 1.2; ST.smoke.position.y = 0.9 + (t - w(124)) * 0.8; ST.smoke.material.opacity = Math.max(0, 1 - (t - w(124)) / 1.2);
  // люди
  L.hook1.c.root.visible = L.hook2.c.root.visible = hook;
  const flee = clamp01((t - w(103) - 0.2) / 0.5);
  L.low.c.root.visible = L.top.c.root.visible = !hook && t < w(104);
  L.low.c.root.position.x = -0.6 - 4 * flee;
  for (const a of [L.a1, L.a2, L.a3]) a.c.root.visible = !hook && t >= w(107) - 0.2 && t < w(112);
}

function updateCourt(t) {
  const hook = t < 10;
  jurors.raise.forEach((a) => (a.c.root.visible = hook));
  jurors.sit.forEach((a) => (a.c.root.visible = !hook));
  const g = t - w(9);
  CT.gavel.rotation.z = hook ? (g < 0 ? 0.5 * ease((t - w(7)) / 0.3) : 0.5 * (1 - ease(g / 0.08))) : 0;
  const st = t - w(130) + 0.15;
  CT.stamp.position.y = 5.2 - (st < 0 ? 0 : st < 0.15 ? 1.0 * ease(st / 0.15) : 1.0 * (1 - ease((st - 0.3) / 0.3)));
  CT.protoDraw(st > 0.15);
}

function updatePiano(t) {
  const u = t - CUT[5].t0;
  const r = 0.16 * Math.cos(u * 6) * Math.exp(-u * 1.6);
  SC.beam.rotation.z = r; SC.pans.forEach((p) => (p.rotation.z = -r));
}

// ---------- 2D-шар: субтитри, ефекти, грейд ----------
const SERVICE = new Set(['у', 'в', 'з', 'на', 'до', 'не', 'за', 'о', 'а', 'і', 'ж', 'ще', 'той', 'що', '«я', 'але']);
const subs = [];
const isSvc = (x) => { const b = x.toLowerCase().replace(/[«»,.:!?]/g, ''); return SERVICE.has(b) || b.length <= 3; };
for (let i = 0; i < words.length;) {
  const g = [i];
  while (g.length < 3 && i + g.length < words.length && isSvc(words[g[g.length - 1]].text) && !/[.!?:,»]$/.test(words[g[g.length - 1]].text)) g.push(i + g.length);
  subs.push({ t: words[g[0]].start, text: g.map((j) => words[j].text).join(' ') });
  i = g[g.length - 1] + 1;
}
function subtitle(t) {
  let s = null; for (const x of subs) if (t >= x.t - 0.02) s = x;
  if (!s || t > words[words.length - 1].end + 0.3) return;
  ctx.save();
  ctx.font = `800 80px Montserrat`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18;
  ctx.strokeStyle = '#1a120e'; ctx.lineWidth = 16; ctx.strokeText(s.text, WIDTH / 2, HEIGHT * 0.70);
  ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.fillText(s.text, WIDTH / 2, HEIGHT * 0.70);
  ctx.restore();
}
function project(obj, cam, dy = 0) { const p = new THREE.Vector3(); obj.getWorldPosition(p); p.y += dy; p.project(cam); return [(p.x + 1) / 2 * WIDTH, (1 - p.y) / 2 * HEIGHT]; }
function shockFx(t, cam) { // піт + лінії швидкості (§12.1), 0,3–2 с
  const t0 = BURST[0], u = t - t0;
  if (u < 0 || u > 1.3 || takeAt(t).take !== 'brew') return;
  const [x, y] = project(K.hold.c.head, cam);
  const r = 70;
  ctx.save(); ctx.strokeStyle = '#2a1d17'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2; const r1 = r * 1.25 + (u * 60 % 20), r2 = r1 + 26; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke(); }
  for (const [dx, dy] of [[0.9, -0.4], [-0.95, -0.2]]) {
    const yy = y + dy * r + u * 40; ctx.fillStyle = '#9ad0f0';
    ctx.beginPath(); ctx.moveTo(x + dx * r, yy - 18); ctx.quadraticCurveTo(x + dx * r + 14, yy + 6, x + dx * r, yy + 14); ctx.quadraticCurveTo(x + dx * r - 14, yy + 6, x + dx * r, yy - 18); ctx.fill(); ctx.lineWidth = 4; ctx.stroke();
  }
  ctx.restore();
}
function counter(t) { // «понад мільйон літрів»
  const a = w(93) - 0.1, b = w(97);
  if (t < a || t > b + 0.4) return;
  const v = Math.min(1, (t - a) / (w(95) - a)) * 1000000;
  const txt = (v >= 1000000 ? '1 000 000+' : Math.floor(v).toLocaleString('uk-UA').replace(/ /g, ' ')) + ' л';
  ctx.save();
  const y = HEIGHT * 0.24;
  ctx.fillStyle = '#2a1d17'; ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.roundRect(WIDTH / 2 - 400, y - 90, 800, 180, 24); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2c230'; ctx.font = '800 104px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, WIDTH / 2, y + 6);
  ctx.restore();
}
function grade(t, take) {
  if (take === 'dinner') { // теплий «спогад»
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,214,160,0.55)'; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.restore();
  }
  // віньєтка
  const g = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.35, WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, take === 'dinner' ? 'rgba(40,20,0,0.55)' : 'rgba(10,5,0,0.32)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // спалах вибуху
  let f = 0; for (const b of BURST) if (t > b) f += 0.5 * Math.exp(-(t - b) * 9);
  if (t > WALL) f += 0.3 * Math.exp(-(t - WALL) * 8);
  if (f > 0.01) { ctx.fillStyle = `rgba(255,236,200,${Math.min(0.6, f)})`; ctx.fillRect(0, 0, WIDTH, HEIGHT); }
}

// ---------- кадр ----------
const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 400);
function lifeAndFaces(t, scene) {
  for (const a of actors) {
    if (a.c.root.parent !== scene || !a.c.root.visible) continue;
    let e = exprAt(a, t);
    if (!a.noBlink && !CLOSED.has(e) && ((t + a.phase) % a.period) < 0.1) e = 'кліп';
    a.c.faceMat.userData.faceMap.value = faceTex(a.spec, e);
    const br = Math.sin((t + a.phase) * Math.PI * 2 / 3.6);
    a.c.upper.position.y = (a.c.upper.userData.y0 ??= a.c.upper.position.y) + 0.012 * br;
    a.c.head.rotation.z = 0.025 * Math.sin((t + a.phase) * 1.3);
    if (['шок', 'страх'].includes(e)) a.c.root.position.x += 0; // тремтіння контуру: лише голова
    if (e === 'страх' || e === 'шок') a.c.head.position.x = 0.015 * Math.sin(t * 60 + a.phase);
    else a.c.head.position.x = 0;
  }
}

window.frame = async (i) => {
  const t = i / FPS;
  const cut = takeAt(t);
  let scene;
  if (cut.take === 'brew' || cut.take === 'office') { updateBrew(t); scene = BR.scene; }
  else if (cut.take === 'street') { updateStreet(t); scene = ST.scene; }
  else if (cut.take === 'court') { updateCourt(t); scene = CT.scene; }
  else if (cut.take === 'dinner') scene = DN.scene;
  else { updatePiano(t); scene = SC.scene; }
  lifeAndFaces(t, scene);
  const [p, l] = path(CAM[cut.take], t);
  const sh = shake(t);
  if (sh > 0) { p.x += sh * Math.sin(t * 47) * 0.5; p.y += sh * Math.sin(t * 61 + 1) * 0.4; l.x += sh * Math.sin(t * 53 + 2) * 0.3; }
  camera.position.copy(p); camera.lookAt(l);
  camera.fov = cut.take === 'brew' && t > w(14) && t < w(19) ? 56 : 50; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0);
  grade(t, cut.take);
  shockFx(t, camera);
  counter(t);
  subtitle(t);
  return out.toDataURL('image/jpeg', 0.93);
};
window.DURATION = DURATION;
window.FRAMES = Math.round(DURATION * FPS);
window.ready = true;
