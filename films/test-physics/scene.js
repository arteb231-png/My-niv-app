// Тестовий фільм фізичної моделі (12 с, 360 кадрів): кухня.
// Бабуся бере чашку і сідає за стіл (стілець присунуто — підхід збоку),
// онук забігає в двері й підстрибує, високий дядько б'ється головою об одвірок (гег §11.5).
import {
  PhysicsWorld, Prop, CharacterBody, Simulation,
  makeRoom, makeTable, makeChair, makeBlock, makeOverlay,
} from '../../style/physics/index.js';

export const FPS = 30, FRAMES = 360;

export function buildWorld() {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ id: 'kitchen', minX: -2.5, maxX: 2.5, minZ: -2, maxZ: 2, ceiling: 2.7,
    door: { side: 'e', at: 0.6, width: 0.95, height: 2.05 } });
  w.add(colliders).addRoom(room);
  w.add(makeOverlay({ id: 'rug', x: -0.6, z: -0.3, w: 2.2, d: 1.8 }));
  w.add(makeTable({ id: 'table', x: -0.6, z: -0.45, w: 1.1, d: 0.7 }));
  w.add(makeChair({ id: 'chairA', x: -0.6, z: -1.2, yaw: 0 }));                 // присунутий до столу
  w.add(makeChair({ id: 'chairB', x: -0.6, z: 0.3, yaw: Math.PI, backH: 0.72 })); // нижча спинка (для онука)
  w.add(makeBlock({ id: 'counter', x: -2.15, z: -0.6, w: 0.6, d: 2.2, h: 0.9, walkable: true }));
  w.add(makeBlock({ id: 'fridge', x: 1.95, z: -1.65, w: 0.7, d: 0.6, h: 1.85 }));
  w.addProp(new Prop({ id: 'cup', name: 'чашка', x: -0.35, y: 0.74, z: -0.3, shape: { kind: 'cylinder', r: 0.045, h: 0.1 } }));
  w.addProp(new Prop({ id: 'pot', name: 'каструля', x: -2.15, y: 0.9, z: -1.2, shape: { kind: 'cylinder', r: 0.14, h: 0.16 } }));
  w.addBody(new CharacterBody({ id: 'granny', name: 'бабуся', x: -1.4, z: 0.7, yaw: Math.PI }));
  w.addBody(new CharacterBody({ id: 'kid', name: 'онук', x: 4.2, z: 0.6, yaw: -Math.PI / 2, sc: 0.7 }));
  w.addBody(new CharacterBody({ id: 'uncle', name: 'дядько', x: 6.5, z: 0.6, yaw: -Math.PI / 2, sc: 1.2 }));
  return w;
}

export function script(w) {
  return new Simulation(w)
    .grab('granny', 'cup', { start: 6 })
    .sit('granny', 'chairA.seat', { start: 55 })
    .walk('kid', { x: 1.0, z: 1.65 }, { start: 40, speed: 1.6 })
    .face('kid', { x: 2.5, z: 0.6 }, { start: 175 })
    .jump('kid', { start: 255, height: 0.3 })
    .walk('uncle', { x: 1.2, z: 0.6 }, { start: 140, direct: true, speed: 1.4 }) // 2,16 м заввишки, двері 2,05
    .walk('uncle', { x: 4.6, z: 1.3 }, { start: 225 });
}

/** Ключі камери (кадр, позиція, ціль). Між ключами — лінійно, потім гаусове згладжування σ=0,1 с (А.7). */
const KEYS = [
  [0, [1.6, 1.6, 1.7], [-0.8, 0.9, -0.3]],     // загальний: кухня, бабуся йде до чашки
  [95, [0.9, 1.5, 0.9], [-0.6, 0.8, -1.0]],     // бабуся сідає з чашкою
  [165, [-1.6, 1.6, 1.6], [2.4, 1.1, 0.6]],     // онук забігає в двері
  [222, [-1.2, 1.7, 1.4], [2.7, 1.7, 0.6]],     // «бах»: дядько в одвірок
  [262, [-0.6, 1.45, 1.0], [1.0, 0.6, 1.6]],    // онук підстрибує
  [359, [0.6, 1.55, 1.4], [-0.6, 0.8, -0.9]],   // фінал: бабуся з чашкою
];
function keyLinear(f) {
  let i = 0; while (i < KEYS.length - 2 && f > KEYS[i + 1][0]) i++;
  const [f0, p0, t0] = KEYS[i], [f1, p1, t1] = KEYS[i + 1];
  let u = Math.min(1, Math.max(0, (f - f0) / (f1 - f0))); u = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  const L = (a, b) => a.map((v, k) => v + (b[k] - v) * u);
  return [L(p0, p1), L(t0, t1)];
}
export function cameraAt(f) {
  const sig = 6, acc = [[0, 0, 0], [0, 0, 0]]; let W = 0;
  for (let d = -18; d <= 18; d++) {
    const g = Math.exp(-(d * d) / (2 * sig * sig)), [p, t] = keyLinear(Math.min(FRAMES - 1, Math.max(0, f + d)));
    for (let k = 0; k < 3; k++) { acc[0][k] += p[k] * g; acc[1][k] += t[k] * g; } W += g;
  }
  const [p, t] = acc.map((v) => v.map((x) => x / W));
  return { x: p[0], y: p[1], z: p[2], target: { x: t[0], y: t[1], z: t[2] } };
}
