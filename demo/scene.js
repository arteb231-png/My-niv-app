// Демо-сцена фізичної моделі (10 с, 300 кадрів): кімната з дверима, стіл зі склянкою,
// стілець, лава, низька балка в проході. Спільна для node (запікання + сторож) і браузера (рендер).
import {
  PhysicsWorld, Prop, CharacterBody, Simulation,
  makeRoom, makeTable, makeChair, makeBench, makeBeam, makeBlock, makeOverlay,
} from '../style/physics/index.js';

export const FRAMES = 300;

export function buildWorld() {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ id: 'room', minX: -3, maxX: 3, minZ: -2.5, maxZ: 2.5, ceiling: 2.7,
    door: { side: 'e', at: 0.6, width: 1.0, height: 2.1 } });
  w.add(colliders).addRoom(room);
  w.add(makeOverlay({ id: 'rug', x: -0.2, z: 0.2, w: 3.2, d: 2.2 }));
  w.add(makeTable({ id: 'table', x: -0.3, z: 0.1, w: 1.3, d: 0.75 }));
  w.add(makeChair({ id: 'chair', x: -2.2, z: -1.6, yaw: Math.PI / 4 }));
  w.add(makeBench({ id: 'bench', x: 0.2, z: 2.05, yaw: Math.PI }));
  w.add(makeBlock({ id: 'cabinet', x: 2.3, z: -2.1, w: 1.0, d: 0.45, h: 1.2, walkable: true }));
  w.add(makeBeam({ id: 'beam', x: 4.2, z: 0.6, w: 0.25, d: 1.0, bottom: 1.45 })); // лише перед дверима: обійти можна
  w.addProp(new Prop({ id: 'cup', name: 'склянка', x: -0.1, y: 0.74, z: 0.05, shape: { kind: 'cylinder', r: 0.045, h: 0.12 } }));
  w.addProp(new Prop({ id: 'book', name: 'книга', x: 2.1, y: 1.2, z: -2.1, shape: { kind: 'box', w: 0.22, d: 0.3, h: 0.05 } }));
  w.addBody(new CharacterBody({ id: 'hero', name: 'герой', x: 1.8, z: -1.0, yaw: -Math.PI / 2 }));
  w.addBody(new CharacterBody({ id: 'friend', name: 'подруга', x: -2.3, z: 1.4, yaw: Math.PI / 2 }));
  w.addBody(new CharacterBody({ id: 'tall', name: 'високий', x: 6.0, z: 0.6, yaw: -Math.PI / 2, sc: 1.08 }));
  return w;
}

export function script(w) {
  return new Simulation(w)
    // герой: бере склянку зі столу, обходить стіл, сідає на стілець (§9.4: тримає У руці, сидить НА сидінні)
    .grab('hero', 'cup')
    .sit('hero', 'chair.seat', { start: 70 })
    // подруга: йде до лави, сідає
    .sit('friend', 'bench.seat', { start: 10 })
    // високий: гег — іде навпростець у двері й б'ється головою об балку (§11.5), потім обходить
    .walk('tall', { x: 2.4, z: 0.6 }, { start: 5, direct: true })
    .walk('tall', { x: 1.6, z: 1.2 }, { start: 120 })
    .jump('tall', { start: 235, height: 0.3 })
    .grab('tall', 'book', { start: 250 });
}

export function bake() {
  const w = buildWorld();
  const track = script(w).bake(FRAMES);
  return { world: buildWorld(), bakedWorld: w, track };
}

/**
 * Оглядова камера демо — «розріз» (§4.7): за південною стіною, ближні стіни показано низькими.
 * Для перевірки фізики, а не за правилами кадру фільму (там — рівень очей, §13.5).
 */
export function cameraAt(f) {
  const t = f / FRAMES, e = t * t * (3 - 2 * t);
  return { x: 2.6 - 1.4 * e, y: 3.4, z: 5.6, target: { x: 0.8 - 0.6 * e, y: 0.5, z: 0.2 } };
}
