// «Низькі двері» — історія за моделлю «механізм-загадка», 49,4 с (1482 кадри, 30 fps, 9:16).
// Дядько (1,98 м) сорок років б'ється головою об бабусині двері (1,75 м). Він їх підрізає —
// а взимку тепло з-під стелі тікає крізь високий проріз. Наступного літа дошка повертається.
//
// Кожен дубль — свій фізичний світ і своя доріжка (А.13): двері 1,75 або 2,15 м.
// pre — кадри «до» дубля: доріжка запікається з запасом, щоб персонаж уже тримав предмет на першому кадрі.
import {
  PhysicsWorld, Prop, CharacterBody, Simulation,
  makeRoom, makeTable, makeBench, makeBlock,
} from '../../style/physics/index.js';

export const FPS = 30, FRAMES = 1482;
export const LOW = 1.75, TALL = 2.15, CEIL = 2.4, DOOR_Z = 0.3, WALL_X = 2.4;
export const WARM_FROM = 1.85; // межа теплого шару під стелею (механізм)

export const UNCLE_SC = 1.1, GRANNY_SC = 0.9; // 1,98 м і 1,62 м; масштаб сталий на весь фільм (§20.1)

export function buildWorld({ doorH = LOW } = {}) {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ id: 'hut', minX: -2.4, maxX: WALL_X, minZ: -2, maxZ: 2, ceiling: CEIL,
    door: { side: 'e', at: DOOR_Z, width: 0.9, height: doorH } });
  w.add(colliders).addRoom(room);
  w.add(makeBlock({ id: 'stove', x: -1.75, z: 1.3, w: 1.2, d: 1.2, h: 1.7 }));         // піч
  w.add(makeTable({ id: 'table', x: 0.1, z: -1.05, w: 1.2, d: 0.7 }));
  w.add(makeBench({ id: 'bench', x: 0.1, z: -1.7, yaw: 0, width: 1.3, depth: 0.46, places: 2, backH: 0.78 }));
  w.add(makeBlock({ id: 'chest', x: -2.0, z: -1.0, w: 0.7, d: 0.5, h: 0.55, walkable: true })); // скриня
  w.add(makeBlock({ id: 'barrel', x: 3.6, z: -0.95, w: 0.5, d: 0.5, h: 0.8, walkable: true }));  // діжка надворі (на ній інструмент)
  w.addProp(new Prop({ id: 'teapot', name: 'чайник', x: 0.45, y: 0.74, z: -1.15, shape: { kind: 'cylinder', r: 0.08, h: 0.15 } }));
  w.addProp(new Prop({ id: 'cup', name: 'чашка', x: -0.05, y: 0.74, z: -1.2, shape: { kind: 'cylinder', r: 0.04, h: 0.09 } }));
  w.addProp(new Prop({ id: 'cup2', name: 'чашка дядька', x: 0.25, y: 0.74, z: -0.85, shape: { kind: 'cylinder', r: 0.04, h: 0.09 } }));
  return w;
}

const uncle = (x, z, yaw = -Math.PI / 2) => new CharacterBody({ id: 'uncle', name: 'дядько', x, z, yaw, sc: UNCLE_SC });
const granny = (x, z, yaw = 0) => new CharacterBody({ id: 'granny', name: 'бабуся', x, z, yaw, sc: GRANNY_SC });
const saw = (x, y, z) => new Prop({ id: 'saw', name: 'пилка', x, y, z, shape: { kind: 'box', w: 0.08, d: 0.42, h: 0.03 } });
const board = (x, y, z) => new Prop({ id: 'board', name: 'дошка', x, y, z, shape: { kind: 'box', w: 0.1, d: 0.9, h: 0.04 } });
const hammer = (x, y, z) => new Prop({ id: 'hammer', name: 'молоток', x, y, z, shape: { kind: 'box', w: 0.05, d: 0.3, h: 0.04 } });

const OUT_X = 3.3; // перед дверима надворі

/**
 * Дублі. from/to — глобальні кадри (to не включно); keys — камера в локальних кадрах: [кадр, позиція, ціль].
 * Слова (с, після обрізки 0,06): «б'ється» 1,18 · «бах!» 10,26 · «пилку» 14,42 · «Підріжу…» 15,29 ·
 * «Ріж…» 19,06 · «Він ріже» 21,44 · «січень» 26,26 · «двадцять» 28,42 · «Ну,» 33,22 · «Високі» 40,5 ·
 * «Наступного літа» 43,86 · «І б'ється головою» 46,8 · «Щасливо» 48,26.
 */
export const SHOTS = [
  { id: 'A1', from: 0, to: 118, door: LOW, season: 'summer',
    world() { const w = buildWorld(); w.addBody(uncle(4.0, DOOR_Z)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .walk('uncle', { x: 1.6, z: DOOR_Z }, { start: 4, direct: true, speed: 1.3 })          // бах №1 на «б'ється»
      .walk('uncle', { x: 3.05, z: DOOR_Z - 0.55 }, { start: 70, speed: 0.6 })               // відступ, потирає лоб
      .face('uncle', { x: 4.4, z: 1.5 }, { start: 118 })
      .walk('uncle', { x: 4.15, z: DOOR_Z }, { start: 222, speed: 1.2 })
      .walk('uncle', { x: 1.6, z: DOOR_Z }, { start: 277, direct: true, speed: 1.5 }),        // бах №2 на «бах!»
    keys: [                                            // надворі в профіль: дядько йде до дверей і — бах
      [0, [3.35, 1.72, -1.7], [3.15, 1.4, 0.3]],
      [40, [3.3, 1.78, -1.62], [2.8, 1.45, 0.3]],
      [117, [3.2, 1.74, -1.5], [2.85, 1.38, 0.2]],
    ] },

  { id: 'A2', from: 118, to: 327, door: LOW, season: 'summer', pre: 118, same: 'A1',  // той самий світ і доріжка, інший ракурс
    keys: [                                            // надворі: «Бачите…» — заміри, потім збоку «бах!»
      [0, [4.45, 1.55, 1.55], [2.95, 1.35, -0.25]],
      [100, [4.25, 1.5, 1.45], [2.95, 1.3, -0.2]],
      [150, [3.8, 1.7, 2.1], [2.9, 1.4, 0.1]],
      [208, [3.45, 1.8, 2.2], [2.7, 1.45, 0.3]],
    ] },

  { id: 'B', from: 327, to: 642, door: LOW, season: 'summer', pre: 20,
    world() {
      const w = buildWorld(); w.addBody(uncle(4.3, -0.6, -Math.PI / 2)); w.addBody(granny(1.05, -1.3, -Math.PI / 2));
      w.addProp(saw(3.6, 0.8, -0.95)); return w;
    },
    script: (w) => new Simulation(w)
      .grab('uncle', 'saw', { start: 0 })
      .grab('granny', 'teapot', { start: 25 })                              // «Бабуся мовчки наливає чай»
      .place('granny', 'teapot', { x: 0.55, z: -1.05 }, { start: 75 })
      .sit('granny', 'bench.seat', { start: 92, spot: 1 })
      .walk('uncle', { x: 1.45, z: DOOR_Z + 0.1 }, { start: 52, duck: true, speed: 0.9, arrive: 128 }) // «привозить пилку»
      .face('uncle', { x: 0.4, z: -1.6 }, { start: 132 }),
    keys: [
      [0, [-0.6, 1.3, 0.35], [0.8, 0.95, -1.3]],     // бабуся наливає
      [48, [-0.5, 1.35, 0.45], [0.8, 1.0, -1.3]],
      [92, [-0.8, 1.5, 0.95], [2.2, 1.3, 0.0]],       // дядько пригнувшись у дверях з пилкою
      [140, [0.55, 1.55, -0.8], [1.5, 1.4, 0.45]],     // «Підріжу двері — і край!» — в обличчя
      [195, [0.6, 1.52, -0.72], [1.45, 1.38, 0.4]],
      [212, [0.62, 1.48, -0.62], [1.1, 1.2, -0.4]],
      [228, [0.8, 1.38, -0.25], [0.4, 0.92, -1.6]],    // «Ріж. Взимку побачиш.» — панорама на бабусю
      [314, [0.7, 1.32, -0.3], [0.38, 0.95, -1.65]],
    ] },

  { id: 'C', from: 642, to: 690, door: LOW, season: 'summer', pre: 40, sawing: true,
    world() { const w = buildWorld(); w.addBody(uncle(3.75, -0.3)); w.addProp(saw(3.6, 0.8, -0.95)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .grab('uncle', 'saw', { start: 0 })
      .walk('uncle', { x: 2.95, z: DOOR_Z }, { start: 12, speed: 0.9 })
      .face('uncle', -Math.PI / 2, { start: 36 }),
    keys: [                                            // зсередини: пилка в перемичці, тирса, обличчя дядька
      [0, [1.15, 1.5, -0.15], [2.6, 1.55, 0.3]],
      [47, [1.3, 1.55, -0.05], [2.6, 1.6, 0.3]],
    ] },

  { id: 'D', from: 690, to: 780, door: TALL, season: 'summer',
    world() { const w = buildWorld({ doorH: TALL }); w.addBody(uncle(4.1, DOOR_Z)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .walk('uncle', { x: 1.2, z: DOOR_Z + 0.2 }, { start: 4, speed: 1.15 })   // «заходить, не нахиляючись»
      .face('uncle', { x: 0.0, z: -0.3 }, { start: 84 }),
    keys: [
      [0, [-0.4, 1.65, -0.35], [3.3, 1.55, 0.3]],       // ведемо дядька: проходить у повний зріст (стулка — за ним)
      [30, [-0.3, 1.65, -0.3], [2.4, 1.55, 0.3]],
      [60, [0.0, 1.62, -0.2], [1.6, 1.5, 0.3]],
      [89, [0.2, 1.6, -0.1], [1.25, 1.45, 0.3]],
    ] },

  { id: 'E', from: 780, to: 990, door: TALL, season: 'winter', dissolve: 16, thermo: [[0, 20], [73, 20], [97, 16], [127, 12]],
    world() { const w = buildWorld({ doorH: TALL }); w.addBody(uncle(0, 0)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 }).seated('uncle', 'bench.seat', { spot: 0 }),
    keys: [
      [0, [-0.4, 1.6, 1.5], [1.8, 1.5, -1.2]],         // «Аж ось — січень» — календар
      [40, [0.6, 1.5, 0.9], [2.2, 1.45, -0.8]],
      [70, [1.25, 1.45, 0.2], [2.35, 1.45, -0.55]],    // термометр крупно: 20 · 16 · 12
      [130, [1.3, 1.45, 0.1], [2.35, 1.4, -0.6]],
      [150, [0.4, 1.3, 0.45], [0.1, 0.95, -1.6]],      // «То куди ж тікає тепло?» — обоє в кадрі
      [209, [0.25, 1.25, 0.2], [0.1, 0.9, -1.6]],
    ] },

  { id: 'F', from: 990, to: 1215, door: LOW, season: 'cut', thermo: [[0, 20]],
    world() { const w = buildWorld(); w.addBody(uncle(4.0, DOOR_Z)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .walk('uncle', { x: 1.3, z: DOOR_Z }, { start: 104, duck: true, speed: 1.0 }),   // «Низькі двері відчиняються»
    keys: [
      [0, [-0.85, 1.6, 1.75], [0.6, 2.05, -0.4]],       // «тепле повітря … під стелею»
      [80, [-0.8, 1.55, 1.6], [1.7, 1.55, -0.1]],
      [150, [-0.7, 1.45, 1.55], [2.2, 1.4, 0.1]],
      [224, [-0.5, 1.5, 1.45], [2.3, 1.55, 0.2]],
    ] },

  { id: 'G', from: 1215, to: 1308, door: TALL, season: 'cut', thermo: [[0, 20], [62, 20], [78, 16]],
    world() { const w = buildWorld({ doorH: TALL }); w.addBody(uncle(4.2, DOOR_Z)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .walk('uncle', { x: 1.3, z: DOOR_Z }, { start: 20, speed: 1.1 }),               // «як хтось заходить»
    keys: [
      [0, [-0.4, 1.5, 1.5], [2.3, 1.55, 0.15]],
      [92, [-0.6, 1.55, 1.35], [2.2, 1.6, 0.1]],
    ] },

  { id: 'H', from: 1308, to: 1350, door: TALL, season: 'summer2', dissolve: 16, pre: 40,
    world() { const w = buildWorld({ doorH: TALL }); w.addBody(uncle(4.4, -0.2)); w.addProp(board(3.6, 0.8, -0.95)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .grab('uncle', 'board', { start: 0 })
      .walk('uncle', { x: 3.1, z: DOOR_Z }, { start: 38, speed: 0.9 }),
    keys: [
      [0, [3.0, 1.6, 1.75], [3.9, 1.3, -0.4]],
      [41, [3.1, 1.6, 1.65], [3.4, 1.35, 0.0]],
    ] },

  { id: 'I', from: 1350, to: 1482, door: LOW, season: 'summer2', board: true, pre: 30, tally: [[0, 40]],
    world() { const w = buildWorld(); w.addBody(uncle(3.75, -0.25)); w.addProp(hammer(3.6, 0.8, -0.95)); w.addBody(granny(0, 0)); return w; },
    script: (w) => new Simulation(w).seated('granny', 'bench.seat', { spot: 1 })
      .grab('uncle', 'hammer', { start: 0 })
      .face('uncle', -Math.PI / 2, { start: 30 })
      .walk('uncle', { x: 4.05, z: DOOR_Z }, { start: 56, speed: 1.0 })
      .walk('uncle', { x: 1.6, z: DOOR_Z }, { start: 82, direct: true, speed: 1.4 }),   // «І б'ється головою»
    keys: [                                            // зсередини: нова дошка, молоток, удар, «Щасливо»
      [0, [1.2, 1.5, -0.05], [2.6, 1.7, 0.3]],
      [60, [1.45, 1.45, 0.0], [2.8, 1.7, 0.3]],
      [131, [1.6, 1.42, 0.05], [2.8, 1.72, 0.3]],
    ] },
];

export const shotAt = (f) => SHOTS.find((s) => f >= s.from && f < s.to);

/** Запекти всі дублі. Повертає { [id]: { world, track } }; кадр дубля f → кадр доріжки f - from + pre. */
export function bakeAll() {
  const out = {};
  for (const s of SHOTS) {
    const len = s.to - s.from + (s.pre ?? 0);
    const src = s.same ? SHOTS.find((o) => o.id === s.same) : s;
    if (s.same) { s.world = src.world; s.script = src.script; }
    const track = s.script(s.world()).bake(len);
    out[s.id] = { world: s.world(), track };
  }
  return out;
}

function keyLinear(keys, f) {
  let i = 0; while (i < keys.length - 2 && f > keys[i + 1][0]) i++;
  const [f0, p0, t0] = keys[i], [f1, p1, t1] = keys[i + 1];
  let u = Math.min(1, Math.max(0, (f - f0) / (f1 - f0))); u = u * u * (3 - 2 * u) * 0.4 + u * 0.6;
  const L = (a, b) => a.map((v, k) => v + (b[k] - v) * u);
  return [L(p0, p1), L(t0, t1)];
}
/** Камера кадру: ключі дубля, гаусове згладжування σ = 0,2 с у межах дубля (А.7), легкий «подих» (§13.4). */
export function cameraAt(f) {
  const s = shotAt(f), lf = f - s.from, len = s.to - s.from;
  const sig = 6, acc = [[0, 0, 0], [0, 0, 0]]; let W = 0;
  for (let d = -18; d <= 18; d++) {
    const g = Math.exp(-(d * d) / (2 * sig * sig)), [p, t] = keyLinear(s.keys, Math.min(len - 1, Math.max(0, lf + d)));
    for (let k = 0; k < 3; k++) { acc[0][k] += p[k] * g; acc[1][k] += t[k] * g; } W += g;
  }
  const [p, t] = acc.map((v) => v.map((x) => x / W));
  const br = 0.012 * Math.sin(f / 23) + 0.008 * Math.sin(f / 9.7);
  return { x: p[0] + br * 0.5, y: p[1] + br, z: p[2], target: { x: t[0], y: t[1], z: t[2] }, shot: s.id };
}
