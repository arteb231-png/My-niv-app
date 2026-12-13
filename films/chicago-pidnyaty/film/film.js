// «Чикаго підняли на домкратах» — покадровий рендер. window.frame(i) → JPEG 1080×1920.
import * as THREE from 'three';
import { buildCharacter, massSpec, add, std } from '../modelnyi-lyst/chars.js';
import { CHESBRO, BRYHADYR, GIST, KRAMAR, PEREKHOZHYI, DAMA, ROBITNYKY } from '../modelnyi-lyst/chicago.js';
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

const CITY = W.city(), CO = W.council(), HR = W.hotelRoom();
const A = W.AREA;
const S = CITY.scene;

// ---------- персонажі ----------
const faceCache = new Map();
function faceTex(spec, expr) {
  const k = spec.name + (spec.code || '') + JSON.stringify(spec.face) + expr;
  if (!faceCache.has(k)) {
    const t = new THREE.CanvasTexture(drawFace(document.createElement('canvas'), expr, spec.face));
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faceCache.set(k, t);
  }
  return faceCache.get(k);
}
const actors = [];
let aid = 0;
function actor(parent, spec, pose, pos, expr = [[0, 'нейтральна']], o = {}) {
  const c = buildCharacter(spec, pose);
  c.root.position.set(...pos);
  if (o.flip) c.root.scale.x = -1;
  parent.add(c.root);
  const a = { c, spec, expr, phase: (aid++ * 0.77) % 3.1, period: 3.2 + (aid % 4) * 0.6, scene: o.scene || parent, noBlink: o.noBlink };
  actors.push(a); return a;
}
function walker(parent, spec, expr) {
  const a = actor(parent, spec, 'walk', [0, 0, 0], expr), b = actor(parent, spec, 'walk', [0, 0, 0], expr, { flip: true });
  return { a, b, set(p, vis, t) { const odd = Math.floor(t * 7) % 2 === 0; a.c.root.visible = vis && odd; b.c.root.visible = vis && !odd; for (const x of [a, b]) x.c.root.position.set(p[0], p[1] + Math.abs(Math.sin(t * 22)) * 0.08, p[2]); } };
}
const exprAt = (a, t) => { let e = a.expr[0][1]; for (const [tt, ee] of a.expr) if (t >= tt) e = ee; return e; };
const CLOSED = new Set(['радість', 'регіт', 'сон', 'серця', 'кліп']);

const lever = (parent) => { const g = new THREE.Group(); const b = add(g, new THREE.CylinderGeometry(0.035, 0.035, 1.1, 10), std('#4a4a52', { metalness: 0.5, roughness: 0.4 })); b.rotation.z = Math.PI / 2; parent.add(g); return g; };
const workerSpec = (k) => ({ ...ROBITNYKY[k % 4], name: 'робітник' + k, prop: lever });
const extraWorkers = [
  massSpec({ T: 'T1', top: '#b8a888', bottom: '#5a5a64', hat: 'flat', hatColor: '#5a4a3a', hair: 'cap', hairColor: 'red', mustache: '#9a3e1a' }),
  massSpec({ T: 'T5', top: '#98a8b8', bottom: '#4a4a56', hat: 'beret', hatColor: '#3a3a44', hair: 'cap', hairColor: 'black' }),
  massSpec({ T: 'T2', top: '#c8a890', bottom: '#5a4a3a', hat: 'flat', hatColor: '#7a7a72', hair: 'fringe', hairColor: 'fair' }),
];
const wspec = (k) => k < 4 ? workerSpec(k) : { ...extraWorkers[(k - 4) % 3], name: 'робітник' + k, prop: lever };
const BRY_C = { ...BRYHADYR }; // з важелем для «crank»

// site: 9 робітників біля передніх домкратів, бригадир, Чесбро
const siteW = [];
for (let k = 0; k < 8; k++) siteW.push(actor(S, wspec(k), 'crank', [A.site - 5.4 + k * 1.35 + 0.675, 0, -3.0], [[0, ['нейтральна', 'втома', 'гнів'][k % 3]], [w(60), 'гнів'], [w(65), k % 2 ? 'радість' : 'подив']]));
const bryS = actor(S, BRYHADYR, 'raise', [A.site - 7.6, 0, -0.6], [[0, 'гнів'], [w(56), 'нейтральна'], [w(60), 'гнів'], [w(62), 'хитрість'], [w(65), 'радість']]);
const chesS = actor(S, CHESBRO, 'point', [A.site + 7.4, 0, -1.4], [[0, 'усмішка'], [w(51), 'хитрість'], [w(65), 'радість'], [w(69), 'хитрість'], [w(71), 'усмішка']]);
// hotel ext
const hotW = []; for (let k = 0; k < 6; k++) hotW.push(actor(S, wspec(k + 2), 'crank', [A.hotel - 7 + k * 2.8, 0, -1.4], [[0, 'втома']]));
// mud
const mudPush = actor(S, wspec(1), 'crank', [A.mud + 1.4, -0.35, 4.6], [[0, 'гнів'], [w(25), 'втома']]);
const mudSink = actor(S, PEREKHOZHYI, 'armsup', [A.mud - 3.6, -0.9, 2.2], [[0, 'подив'], [w(26), 'шок']]);
const sick1 = actor(S, massSpec({ T: 'T5', top: '#9aa89a', bottom: '#5a5a64', hair: 'bald', hairColor: 'grey', mustache: '#c8c4c0' }), 'stand', [A.mud - 0.6, 0.36, -2.4], [[0, 'втома'], [w(30), 'смуток']]);
const sick2 = actor(S, massSpec({ T: 'T1', top: '#c8b8d8', bottom: '#7a6a8a', hair: 'long', hairColor: 'black', female: true, skirt: true, hat: 'bonnet', hatColor: '#e6dcc8' }), 'stand', [A.mud + 3.0, 0.36, -2.6], [[0, 'втома'], [w(30), 'провина']]);
// council
const chesC = actor(CO.scene, CHESBRO, 'point', [1.0, 0, -2.6], [[0, 'нейтральна'], [w(35), 'хитрість'], [w(37), 'радість'], [w(40), 'усмішка']], { flip: true });
const councilors = [];
[{ T: 'T3', top: '#3a3a44', hat: 'top', hatColor: '#2a2420', hair: 'bald', hairColor: 'grey', mustache: '#c8c4c0', collar: '#faf6ee' },
 { T: 'T5', top: '#4a3a30', hat: 'bowler', hatColor: '#3a2c24', hair: 'cap', hairColor: 'black', collar: '#faf6ee', mustache: '#2a1d17' },
 { T: 'T1', top: '#3a4a5a', hair: 'fringe', hairColor: 'fair', collar: '#faf6ee' }].forEach((o, k) => {
  const sp = massSpec({ ...o, noLegs: true }); sp.name = 'радник' + k;
  councilors.push(actor(CO.scene, sp, 'stand', [2.6 + k * 2.1, 0.55, -1.6], [[0, ['скепсис', 'нейтральна', 'втома'][k]], [w(40), 'подив'], [w(41) + 0.4, ['шок', 'подив', 'скепсис'][k]]]));
});
// raised
const rPer = actor(S, PEREKHOZHYI, 'stand', [A.raised + 1.8, 2.9, -0.3], [[0, 'подив'], [w(47), 'шок']]);
const rDama = actor(S, DAMA, 'stand', [A.raised + 1.6, 0, -4.2], [[0, 'скепсис'], [w(48), 'гнів']]);
// hotel room: 4 гості з чашками
const GIST2 = { ...massSpec({ T: 'T1', top: '#c88aa0', bottom: '#7a6a8a', hair: 'bun', hairColor: 'blond', female: true, hat: 'bonnet', hatColor: '#f1e6cf', noLegs: true }), name: 'гостя', prop: GIST.prop };
const GIST3 = { ...massSpec({ T: 'T3', top: '#3a5a3a', hat: 'top', hatColor: '#2a2420', hair: 'cap', hairColor: 'brown', mustache: '#5a2c18', noLegs: true }), name: 'гість3', prop: GIST.prop };
const GIST4 = { ...massSpec({ T: 'T5', top: '#d8962a', hair: 'curls', hairColor: 'red', female: true, noLegs: true }), name: 'гостя4', prop: GIST.prop };
const GIST1 = { ...GIST, noLegs: true, name: 'гість1' };
const guests = [
  actor(HR.scene, GIST1, 'hold', [-4.4, 0.25, -1.4], [[0, 'усмішка'], [w(81), 'нейтральна'], [w(85), 'усмішка']]),
  actor(HR.scene, GIST2, 'hold', [-2.4, 0.25, -1.4], [[0, 'радість'], [w(81), 'нейтральна'], [w(85), 'закоханість']]),
  actor(HR.scene, GIST3, 'hold', [2.6, 0.25, -0.6], [[0, 'нейтральна'], [w(81), 'скепсис'], [w(85), 'усмішка']]),
  actor(HR.scene, GIST4, 'hold', [4.6, 0.25, -0.6], [[0, 'регіт'], [w(81), 'усмішка'], [w(85), 'радість']]),
];
// block
const blockW = []; for (let k = 0; k < 10; k++) blockW.push(actor(S, wspec(k + 3), 'crank', [A.block - 17.5 + k * 3.7 + 0.9, 0, -2.2], [[0, k % 2 ? 'нейтральна' : 'втома'], [w(107), 'гнів']]));
const bryB = actor(S, BRYHADYR, 'raise', [A.block + 4.4, 0, 1.2], [[0, 'нейтральна'], [w(104), 'хитрість'], [w(107), 'гнів'], [w(108) + 0.4, 'радість']]);
const kramar = actor(CITY.block.g, KRAMAR, 'hold', [-16.6, 0, 4.4], [[0, 'усмішка'], [w(99), 'радість']], { scene: S });
const shopA = walker(S, DAMA, [[0, 'усмішка']]);
const shopB = walker(S, GIST, [[0, 'нейтральна']]);
// stair
const stPer = walker(S, PEREKHOZHYI, [[0, 'нейтральна'], [w(134), 'шок']]);
const stFall = actor(S, PEREKHOZHYI, 'armsup', [0, 0, 0], [[0, 'шок'], [w(136), 'провина']]);
const chesF = actor(S, CHESBRO, 'stand', [A.stair + 20.4, 2.7, -1.4], [[0, 'скепсис'], [w(137), 'провина'], [w(138), 'хитрість'], [w(140), 'усмішка']]);
const stDama = actor(S, DAMA, 'stand', [A.stair + 3.0, 0, -1.6], [[0, 'скепсис'], [w(131), 'гнів']]);
const stOld = actor(S, massSpec({ T: 'T5', top: '#9aa89a', bottom: '#5a5a64', hair: 'bald', hairColor: 'grey', mustache: '#c8c4c0', hat: 'bowler', hatColor: '#4a3a30' }), 'stand', [A.stair - 20.6, 2.7, -1.2], [[0, 'усмішка'], [w(128), 'хитрість']]);

// ---------- монтаж ----------
const CUT = [
  { take: 'site', t0: 0 },
  { take: 'mud', t0: w(10) - 0.08 },
  { take: 'council', t0: w(33) - 0.08 },
  { take: 'raised', t0: w(42) - 0.06 },
  { take: 'site', t0: w(51) - 0.07 },
  { take: 'hotel', t0: w(72) - 0.07 },
  { take: 'room', t0: w(78) - 0.07 },
  { take: 'block', t0: w(89) - 0.07 },
  { take: 'stair', t0: w(109) - 0.07 },
];
const takeAt = (t) => { let c = CUT[0]; for (const k of CUT) if (t >= k.t0) c = k; return c; };

// ---------- камера ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function path(keys, t) {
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
const s0 = A.site, m0 = A.mud, r0 = A.raised, h0 = A.hotel, b0 = A.block, x0 = A.stair;
const CAM = {
  site: [
    [0, V(s0 + 2, 0.8, 15), V(s0, 4.4, -8)], [w(10) - 0.1, V(s0 - 1.5, 0.7, 13.5), V(s0 - 0.5, 4.6, -8)],
    [w(51) - 0.1, V(s0 - 4, 1.4, 24), V(s0, 12, -6)], [w(55) - 0.2, V(s0 - 2, 1.3, 21), V(s0, 12, -6)],
    [w(55), V(s0 + 6.2, 1.0, -1.6), V(s0 + 5.4, 0.75, -3.6)], [w(56) - 0.1, V(s0 + 6.0, 1.05, -1.9), V(s0 + 5.4, 0.8, -3.6)],
    [w(56), V(s0 - 6, 2.3, 5), V(s0 - 3.5, 2.3, -3)], [w(60) - 0.2, V(s0 + 4, 2.3, 5), V(s0 + 3.5, 2.3, -3)],
    [w(60), V(s0 - 7.0, 2.4, 5.6), V(s0 - 7.6, 2.6, -0.6)], [w(62) - 0.1, V(s0 - 7.2, 2.5, 5.0), V(s0 - 7.6, 2.7, -0.6)],
    [w(62), V(s0 + 2.7, 2.6, 1.8), V(s0 + 2.0, 1.9, -2.9)], [w(65) - 0.1, V(s0 + 2.5, 2.5, 1.3), V(s0 + 2.0, 1.9, -2.9)],
    [w(65), V(s0 + 6, 1.0, 16), V(s0, 12, -8)], [w(69) - 0.1, V(s0 + 3, 0.9, 19), V(s0, 12, -8)],
    [w(69), V(s0 + 11, 2.0, 4.5), V(s0 + 5.5, 3.4, -4)], [w(72), V(s0 + 11.5, 2.0, 3.6), V(s0 + 5, 3.6, -4)],
  ],
  mud: [
    [w(10) - 0.1, V(m0 - 26, 11, 3), V(m0 + 8, 1, 1)], [w(16), V(m0 - 20, 8, 3), V(m0 + 8, 1, 1)],
    [w(16) + 0.3, V(m0 - 10, 1.6, 8.5), V(m0 + 6, 1.4, -2)], [w(25) - 0.1, V(m0 - 5, 1.5, 8.5), V(m0 + 8, 1.4, -2)],
    [w(25), V(m0 - 3.0, 1.8, 8.0), V(m0 - 3.6, 0.9, 2.2)], [w(29) - 0.1, V(m0 - 3.3, 1.6, 7.0), V(m0 - 3.6, 0.8, 2.2)],
    [w(29), V(m0 + 1, 3.4, 8.6), V(m0 + 1, 3.6, -3)], [w(33), V(m0 + 1.2, 3.4, 7.6), V(m0 + 1.2, 3.6, -3)],
  ],
  council: [[w(33) - 0.1, V(-0.4, 3.2, 12), V(-1.2, 3.6, -3)], [w(37), V(-1.6, 3.4, 9.5), V(-2.2, 3.8, -3.5)], [w(40), V(-2.8, 4.2, 8.0), V(-3.2, 4.2, -4)], [w(40) + 0.6, V(5.2, 3.0, 8.5), V(4.6, 3.0, -1.6)], [w(42), V(5.0, 3.0, 7.6), V(4.6, 3.0, -1.6)]],
  raised: [
    [w(42) - 0.1, V(r0 - 4, 5.2, 9), V(r0 + 1.8, 4.8, -0.3)], [w(44), V(r0 - 2.6, 5.0, 7.5), V(r0 + 1.8, 4.8, -0.3)],
    [w(44) + 0.3, V(r0 - 1.2, 6.4, 3.4), V(r0 + 0.5, 1.6, -4.6)], [w(47), V(r0 - 1.0, 5.2, 2.0), V(r0 + 0.8, 1.6, -4.6)],
    [w(51), V(r0 - 0.6, 4.4, 1.2), V(r0 + 1.2, 2.0, -4.6)],
  ],
  hotel: [[w(72) - 0.1, V(h0 - 6, 1.2, 26), V(h0, 13.5, -6)], [w(78), V(h0 + 4, 1.1, 22), V(h0, 13.5, -6)]],
  room: [[w(78) - 0.1, V(-6.6, 2.6, 9.5), V(-3.4, 3.4, -1.4)], [w(81), V(-4.2, 2.6, 8.8), V(-2.8, 3.4, -1.4)], [w(85), V(3.4, 2.6, 8.8), V(3.6, 3.4, -0.6)], [w(89), V(0, 2.4, 12.5), V(0, 4.4, -6)]],
  block: [
    [w(89) - 0.1, V(b0 - 27, 1.0, 9), V(b0 - 4, 4.6, -8)], [w(95), V(b0 - 24, 0.9, 7), V(b0 - 2, 5.0, -8)],
    [w(98), V(b0 - 11, 3.2, 7.5), V(b0 - 13.4, 3.4, -3.8)], [w(100) + 0.6, V(b0 - 9, 3.2, 7.0), V(b0 - 11.5, 3.0, -2.6)],
    [w(104), V(b0 - 25, 1.6, -7.5), V(b0 - 10, 1.8, -8.5)], [w(107) - 0.1, V(b0 - 23, 1.5, -8.0), V(b0 - 8, 1.7, -8.5)],
    [w(107), V(b0 + 3, 2.2, 6.2), V(b0 + 4.4, 2.3, 1.2)], [w(109), V(b0 + 2.8, 2.2, 5.8), V(b0 + 4.4, 2.4, 1.2)],
  ],
  stair: [
    [w(109) - 0.1, V(x0 - 6, 22, 30), V(x0, 3, -6)], [w(111), V(x0 - 4, 18, 26), V(x0, 3, -6)],
    [w(114), V(x0 - 20, 7, 15), V(x0 - 6, 3, -5)], [w(117), V(x0 - 26, 4.6, 12), V(x0 - 20, 6, -5)],
    [w(124), V(x0 - 31, 3.6, 10.5), V(x0 - 26, 6.2, -5)],
    [w(125), V(x0 - 30, 4.6, 3.6), V(x0 - 14, 3.0, -2.4)], [w(128) - 0.1, V(x0 - 22, 4.4, 3.6), V(x0 - 6, 2.8, -2.4)],
    [w(128), V(x0 - 18, 6.4, 7.5), V(x0 - 12, 5.0, -4)], [w(131), V(x0 - 7, 3.4, 7.5), V(x0 - 2, 1.6, -4)],
    [w(132), V(x0 - 5, 4.0, 8.5), V(x0 - 9, 3.4, -1.6)], [w(136), V(x0 - 3.6, 3.2, 7.5), V(x0 - 6.2, 1.6, -1.6)],
    [w(136) + 0.3, V(x0 + 17, 5.6, 6.8), V(x0 + 20.4, 5.2, -1.4)], [w(139), V(x0 + 18.4, 5.4, 6.0), V(x0 + 20.4, 5.2, -1.4)],
    [DURATION, V(x0 + 4, 16, 36), V(x0 + 4, 3, -6)],
  ],
};

// ---------- стан світу ----------
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const LIGHT = {
  sun:   ['#fff2dc', 2.8, '#dce8f4', 1.1, '#a8c0d8'],
  grey:  ['#e4eaf0', 2.0, '#d0d8e0', 1.1, '#8a9098'],
  eve:   ['#ffc890', 2.0, '#9aa6c8', 0.9, '#7a7a9a'],
  warm:  ['#ffe0b0', 2.5, '#d8d4cc', 1.0, '#c0b8a8'],
};
const siteLift = (t) => t < w(10) ? 3.4 * ease(t / (w(10) - 0.3)) : (t < w(65) ? 0.4 * clamp01((t - w(51)) / (w(65) - w(51))) : 0.4 + 2.6 * ease((t - w(65)) / (w(69) - w(65) + 0.4)));
const blockLift = (t) => 3.4 * ease((t - w(95)) / (w(108) + 0.5 - w(95)));
function rotLever(t, k) { return t * 3 + k * 1.3; }

function updateCity(t, take) {
  const area = { site: s0, mud: m0, raised: r0, hotel: h0, block: b0, stair: x0 }[take];
  W.aim(S, area, -4, { site: LIGHT.sun, mud: LIGHT.grey, raised: LIGHT.grey, hotel: LIGHT.sun, block: LIGHT.eve, stair: LIGHT.warm }[take]);
  for (const a of actors) if (a.scene === S) a.c.root.visible = false;
  const show = (...xs) => xs.forEach((a) => (a.c.root.visible = true));
  if (take === 'site') {
    const L = siteLift(t), quarter = t >= w(62) && t < w(65);
    CITY.site.b.position.y = 0.9 + L;
    CITY.site.jacks.update(0.9 + L, quarter ? Math.PI / 2 * ease((t - w(63)) / 0.35) : rotLever(t, 0));
    show(...siteW, bryS, chesS);
    siteW.forEach((a, k) => { if (a.c.prop) a.c.prop.rotation.y = quarter && k === 5 ? Math.PI / 2 * ease((t - w(63)) / 0.35) : 0.5 * Math.sin(rotLever(t, k)); });
  }
  if (take === 'hotel') {
    const L = 2.6 * ease((t - w(72)) / (w(78) - w(72)));
    CITY.hotel.b.position.y = 0.9 + L; CITY.hotel.jacks.update(0.9 + L, t * 3);
    show(...hotW); hotW.forEach((a, k) => (a.c.prop.rotation.y = 0.5 * Math.sin(rotLever(t, k))));
  }
  if (take === 'mud') {
    show(sick1, sick2); mudSink.c.root.visible = mudPush.c.root.visible = t < w(29) - 0.1; mudSink.c.root.visible &&= t > w(16);
    mudSink.c.root.position.y = -0.9 - 0.5 * ease((t - w(26)) / 1.2);
    mudPush.c.root.position.x = m0 + 1.4 + 0.08 * Math.sin(t * 9);
    CITY.cart.rotation.z = 0.12 + 0.02 * Math.sin(t * 9);
    CITY.puddles.forEach((p, k) => (p.scale.x = 1 + 0.03 * Math.sin(t * 2 + k)));
  }
  if (take === 'raised') { show(rPer); rDama.c.root.visible = t > w(44); }
  if (take === 'block') {
    const L = blockLift(t);
    CITY.block.g.position.y = 0.9 + L; CITY.block.jacks.update(0.9 + L, t * 3);
    show(...blockW, bryB, kramar);
    blockW.forEach((a, k) => (a.c.prop.rotation.y = 0.5 * Math.sin(rotLever(t, k))));
    // пандуси до дверей і покупці
    const doorY = 0.9 + L + 0.02;
    CITY.block.ramps.forEach((r) => { r.position.y = 0.05; r.lookAt(r.position.x, doorY, -4.0); const len = Math.hypot(doorY - 0.05, 3.6 - 0.4); r.scale.z = len; r.position.z = -0.4; });
    const ramp = (k, u) => { const x = b0 - 15.6 + k * 7.8 + 2.2; return [x, 0.05 + (doorY - 0.05) * u, -0.4 - 3.4 * u]; };
    const ua = ((t - w(98)) / 2.2) % 1, ub = 1 - ((t - w(98) + 1.1) / 2.2) % 1;
    shopA.set(ramp(0, ua), t > w(98) && t < w(104), t); shopB.set(ramp(1, ub), t > w(98) && t < w(104), t);
  }
  if (take === 'stair') {
    const lv = CITY.stair.lv;
    show(chesF, stDama, stOld);
    const L0 = 1.8 * ease((t - w(118)) / (w(124) - w(118)));
    CITY.stair.b0.position.y = L0; CITY.stair.jacks.update(Math.max(0.9, L0 + 0.02), t * 3);
    // будинок №4 «піднімається, коли зручно»
    // пішохід: іде верхнім тротуаром (будинки 1–2), падає на сходах до №3
    const xs = x0 - 15, xe = x0 - 28 + 8 * 2.5 - 0.2;
    const tf = w(135) - 0.15;
    const u = clamp01((t - w(132)) / (tf - w(132)));
    stPer.set([xs + (xe - xs) * u, 2.7 + 0.3, -1.6], t < tf, t);
    stFall.c.root.visible = t >= tf;
    const f = ease((t - tf) / 0.45);
    stFall.c.root.position.set(xe + 1.4 * f, 2.7 + 0.3 - 1.9 * f + 0.6 * Math.sin(Math.PI * f), -1.6);
    stFall.c.root.rotation.z = -1.35 * f;
  }
}

function updateCouncil(t) { CO.bp.userData.draw(ease((t - w(37)) / (w(41) - w(37)))); }
function updateRoom(t) {
  HR.view.position.y = -3.4 * ease((t - w(78) + 0.5) / (w(89) - w(78)));
  HR.chand.rotation.z = 0.004 * Math.sin(t * 2);
  guests.forEach((g, k) => { if (g.c.prop) g.c.prop.position.y = g.c.prop.userData.y0 ??= g.c.prop.position.y; const sip = ((t + k * 0.9) % 3.2) < 1.0; g.c.prop.position.y = g.c.prop.userData.y0 + (sip ? 0.35 * Math.sin(((t + k * 0.9) % 3.2) * Math.PI) : 0); });
}

// ---------- 2D-шар ----------
const SERVICE = new Set(['у', 'в', 'з', 'на', 'до', 'не', 'за', 'о', 'а', 'і', 'ж', 'ще', 'тож', 'що', 'але', 'по', 'є', 'аж']);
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
function plaque(txt, a, b, y = 0.2) {
  return (t) => {
    if (t < a || t > b) return;
    const s = typeof txt === 'function' ? txt(t) : txt;
    const k = ease((t - a) / 0.25) * (1 - ease((t - b + 0.25) / 0.25));
    ctx.save(); ctx.globalAlpha = k;
    ctx.font = '800 96px Montserrat'; const tw = ctx.measureText(s).width + 120;
    const yy = HEIGHT * y + (1 - k) * -30;
    ctx.fillStyle = '#2a1d17'; ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(WIDTH / 2 - tw / 2, yy - 85, tw, 170, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2c230'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, WIDTH / 2, yy + 6);
    ctx.restore();
  };
}
const PLAQUES = [
  plaque('ЧИКАГО · 1855', w(10), w(16) - 0.1),
  plaque('1860', w(89), w(95) - 0.1),
  plaque((t) => String(1856 + Math.min(3, Math.floor((t - w(114)) / 0.45))), w(114), w(117) - 0.1),
];
function project(obj, cam, dy = 0) { const p = new THREE.Vector3(); obj.getWorldPosition(p); p.y += dy; p.project(cam); return [(p.x + 1) / 2 * WIDTH, (1 - p.y) / 2 * HEIGHT]; }
function rays(x, y, r, u, color = '#2a1d17') {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let k = 0; k < 7; k++) { const a = -Math.PI * 0.95 + k / 6 * Math.PI * 0.9; const r1 = r + (u * 80 % 24), r2 = r1 + 34; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke(); }
  ctx.restore();
}
function fx(t, take, cam) {
  // свисток бригадира: «Усі разом», «Одна команда», гачок
  for (const [a, b, who] of [[0.6, 2.4, bryS], [w(60), w(62), bryS], [w(107), w(109), bryB]]) if (t > a && t < b && who.c.root.visible) { const [x, y] = project(who.c.head, cam, 0.7); rays(x, y, 70, t - a); }
  // ¼ оберту
  if (take === 'site' && t > w(62) && t < w(65)) {
    const [x, y] = project(siteW[5].c.prop, cam);
    const u = ease((t - w(63)) / 0.35);
    ctx.save(); ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, 190, -Math.PI / 2, -Math.PI / 2 + Math.PI / 2 * Math.max(0.05, u)); ctx.stroke();
    const a = -Math.PI / 2 + Math.PI / 2 * Math.max(0.05, u);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 190 + Math.cos(a + 1.57) * 30, y + Math.sin(a) * 190 + Math.sin(a + 1.57) * 30); ctx.lineTo(x + Math.cos(a) * 160, y + Math.sin(a) * 160); ctx.lineTo(x + Math.cos(a) * 220, y + Math.sin(a) * 220); ctx.fill();
    ctx.font = '800 120px Montserrat'; ctx.textAlign = 'center'; ctx.lineWidth = 14; ctx.strokeStyle = '#2a1d17'; ctx.strokeText('¼', x + 230, y - 200); ctx.fillText('¼', x + 230, y - 200);
    ctx.restore();
  }
  // перехожий падає: зірочки
  if (take === 'stair' && t > w(135) && t < w(136) + 0.4) { const [x, y] = project(stFall.c.head, cam); ctx.save(); ctx.fillStyle = '#f2c230'; ctx.strokeStyle = '#2a1d17'; ctx.lineWidth = 5; for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; const sx = x + Math.cos(a) * 90, sy = y - 60 + Math.sin(a) * 26; ctx.beginPath(); for (let j = 0; j < 10; j++) { const rr = j % 2 ? 12 : 28, aa = j / 10 * Math.PI * 2; ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); }
}
function rain(t) {
  ctx.save(); ctx.strokeStyle = 'rgba(220,230,240,0.35)'; ctx.lineWidth = 3;
  for (let k = 0; k < 90; k++) { const x = ((k * 397) % WIDTH + t * 120) % WIDTH, y = ((k * 733) % HEIGHT + t * 1400) % HEIGHT; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 46); ctx.stroke(); }
  ctx.restore();
}
function grade(t, take) {
  if (take === 'mud') { rain(t); if (t > w(29)) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(200,225,190,${0.5 * ease((t - w(29)) / 0.4)})`; ctx.fillRect(0, 0, WIDTH, HEIGHT); ctx.restore(); } }
  const g = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.35, WIDTH / 2, HEIGHT * 0.45, HEIGHT * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,0,0.3)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

// ---------- кадр ----------
const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 400);
function lifeAndFaces(t, scene) {
  for (const a of actors) {
    if (a.scene !== scene || !a.c.root.visible) continue;
    let e = exprAt(a, t);
    if (!a.noBlink && !CLOSED.has(e) && ((t + a.phase) % a.period) < 0.1) e = 'кліп';
    a.c.faceMat.userData.faceMap.value = faceTex(a.spec, e);
    const br = Math.sin((t + a.phase) * Math.PI * 2 / 3.6);
    a.c.upper.position.y = (a.c.upper.userData.y0 ??= a.c.upper.position.y) + 0.012 * br;
    a.c.head.rotation.z = 0.025 * Math.sin((t + a.phase) * 1.3);
    a.c.head.position.x = (e === 'страх' || e === 'шок') ? 0.015 * Math.sin(t * 60 + a.phase) : 0;
  }
}
window.frame = async (i, dry) => {
  const t = i / FPS;
  const cut = takeAt(t);
  let scene;
  if (cut.take === 'council') { updateCouncil(t); scene = CO.scene; }
  else if (cut.take === 'room') { updateRoom(t); scene = HR.scene; }
  else { updateCity(t, cut.take); scene = S; }
  lifeAndFaces(t, scene);
  const [p, l] = path(CAM[cut.take], t);
  camera.position.copy(p); camera.lookAt(l);
  camera.fov = 50; camera.updateProjectionMatrix();
  if (dry) { scene.updateMatrixWorld(true); camera.updateMatrixWorld(); return ''; }
  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0);
  grade(t, cut.take);
  fx(t, cut.take, camera);
  PLAQUES.forEach((f) => f(t));
  subtitle(t);
  return out.toDataURL('image/jpeg', 0.93);
};
window.check = (i) => { // обличчя в смузі субтитрів 60–80 % H?
  const t = i / FPS; const cut = takeAt(t); const scene = cut.take === 'council' ? CO.scene : cut.take === 'room' ? HR.scene : S;
  const res = [];
  for (const a of actors) {
    if (a.scene !== scene || !a.c.root.visible) continue;
    const p = new THREE.Vector3(); a.c.head.getWorldPosition(p); const q = p.clone().project(camera);
    if (q.z > 1 || Math.abs(q.x) > 0.95) continue;
    const y = (1 - q.y) / 2; if (y > 0.6 && y < 0.8) res.push(a.spec.name + ':' + y.toFixed(2));
  }
  return res;
};
window.DURATION = DURATION;
window.FRAMES = Math.round(DURATION * FPS);
window.ready = true;
