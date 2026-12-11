// Фабрики складених колайдерів: стіни, кімната, стіл, стілець, лава, балка, стовп.
// Головна ідея: меблі складені з частин (стільниця + ніжки, сидіння + спинка),
// тоді гомілки сидячого вільно стоять під столом, а крізь стільницю пройти не можна.
//
// Сидіння: персонаж сидить обличчям у локальний +Z сидіння, передній край — z = +depth/2.

import { BoxCollider, CylinderCollider } from './colliders.js';

let groupSeq = 0;
const gid = (p) => `${p}#${++groupSeq}`;

const rot = (x, z, yaw) => ({ x: Math.cos(yaw) * x + Math.sin(yaw) * z, z: -Math.sin(yaw) * x + Math.cos(yaw) * z });

/** Коробка на підлозі (шафа, ящик, машина…). */
export function makeBlock({ id, name, x, z, y = 0, w, d, h, yaw = 0, walkable = false }) {
  return [new BoxCollider({ id, name, center: { x, y: y + h / 2, z }, half: { x: w / 2, y: h / 2, z: d / 2 }, yaw,
    tags: walkable ? ['solid', 'walkable'] : ['solid'] })];
}

/** Стіна-відрізок від (x0,z0) до (x1,z1). Плоска «текстура» стіни теж має товщину: інакше крізь неї проходять. */
export function makeWall({ id, name, x0, z0, x1, z1, height = 2.8, thickness = 0.12, y = 0 }) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
  const yaw = Math.atan2(-dz, dx); // локальна X уздовж стіни
  return [new BoxCollider({ id, name: name ?? id, center: { x: (x0 + x1) / 2, y: y + height / 2, z: (z0 + z1) / 2 },
    half: { x: L / 2, y: height / 2, z: thickness / 2 }, yaw, tags: ['solid'] })];
}

/**
 * Кімната: 4 стіни + стеля для сторожа камери (§13.10) і голови персонажа.
 * door: { side: 'n'|'s'|'e'|'w', at: координата центру прорізу вздовж стіни, width, height }
 * Повертає { colliders, room }.
 */
export function makeRoom({ id = 'room', minX, maxX, minZ, maxZ, ceiling = 2.8, thickness = 0.12, door = null }) {
  const cols = [];
  const t = thickness / 2;
  const sides = {
    n: { x0: minX, z0: minZ - t, x1: maxX, z1: minZ - t, axis: 'x' },
    s: { x0: minX, z0: maxZ + t, x1: maxX, z1: maxZ + t, axis: 'x' },
    w: { x0: minX - t, z0: minZ, x1: minX - t, z1: maxZ, axis: 'z' },
    e: { x0: maxX + t, z0: minZ, x1: maxX + t, z1: maxZ, axis: 'z' },
  };
  for (const [k, s] of Object.entries(sides)) {
    const wid = `${id}.wall.${k}`;
    if (door && door.side === k) {
      const a = s.axis === 'x' ? s.x0 : s.z0, b = s.axis === 'x' ? s.x1 : s.z1;
      const d0 = door.at - door.width / 2, d1 = door.at + door.width / 2;
      const seg = (p0, p1, sfx) => {
        if (p1 - p0 < 1e-3) return;
        const c = s.axis === 'x'
          ? { x0: p0, z0: s.z0, x1: p1, z1: s.z1 }
          : { x0: s.x0, z0: p0, x1: s.x1, z1: p1 };
        cols.push(...makeWall({ id: `${wid}.${sfx}`, ...c, height: ceiling, thickness }));
      };
      seg(a, d0, 'a'); seg(d1, b, 'b');
      // перемичка над дверима — це теж стіна (голова, камера)
      const lc = s.axis === 'x' ? { x0: d0, z0: s.z0, x1: d1, z1: s.z1 } : { x0: s.x0, z0: d0, x1: s.x1, z1: d1 };
      const dh = door.height ?? 2.05;
      cols.push(...makeWall({ id: `${wid}.lintel`, ...lc, y: dh, height: ceiling - dh, thickness }));
    } else {
      cols.push(...makeWall({ id: wid, x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1, height: ceiling, thickness }));
    }
  }
  return { colliders: cols, room: { id, minX, maxX, minZ, maxZ, ceiling } };
}

/** Стіл: стільниця (solid + walkable) і 4 ніжки. Під стільницею — вільно для гомілок. */
export function makeTable({ id = gid('table'), x, z, w = 1.2, d = 0.7, h = 0.74, top = 0.04, leg = 0.035, inset = 0.06, yaw = 0 }) {
  const cols = [new BoxCollider({ id: `${id}.top`, name: id, group: id, center: { x, y: h - top / 2, z },
    half: { x: w / 2, y: top / 2, z: d / 2 }, yaw, tags: ['solid', 'walkable'] })];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const o = rot(sx * (w / 2 - inset), sz * (d / 2 - inset), yaw);
    cols.push(new CylinderCollider({ id: `${id}.leg${cols.length}`, name: `${id} (ніжка)`, group: id, x: x + o.x, z: z + o.z,
      radius: leg, yMin: 0, yMax: h - top, tags: ['solid'] }));
  }
  return cols;
}

/**
 * Стілець / крісло / сидіння автобуса.
 * seatH — висота подушки; backH — верх спинки (null — без спинки); armH — верх ручок (null — без).
 * §9.5: backH і armH мають бути НИЖЧЕ підборіддя сидячого (перевіряє сторож furniture-chin).
 */
export function makeChair({ id = gid('chair'), x, z, yaw = 0, width = 0.46, depth = 0.44, seatH = 0.45,
  backH = 0.85, armH = null, back = 0.05, places = 1 }) {
  const cols = [];
  const seat = { top: seatH, width, depth, backTop: backH, armTop: armH, places, group: id };
  cols.push(new BoxCollider({ id: `${id}.seat`, name: id, group: id, center: { x, y: seatH / 2, z },
    half: { x: width / 2, y: seatH / 2, z: depth / 2 }, yaw, tags: ['solid', 'walkable', 'seat'], seat }));
  if (backH != null) {
    const o = rot(0, -depth / 2 - back / 2, yaw);
    cols.push(new BoxCollider({ id: `${id}.back`, name: `${id} (спинка)`, group: id,
      center: { x: x + o.x, y: (backH) / 2, z: z + o.z },
      half: { x: width / 2, y: backH / 2, z: back / 2 }, yaw, tags: ['solid'] }));
  }
  if (armH != null) {
    for (const sx of [-1, 1]) {
      const o = rot(sx * (width / 2 + 0.03), 0, yaw);
      cols.push(new BoxCollider({ id: `${id}.arm${sx > 0 ? 'R' : 'L'}`, name: `${id} (ручка)`, group: id,
        center: { x: x + o.x, y: armH / 2, z: z + o.z }, half: { x: 0.03, y: armH / 2, z: depth / 2 }, yaw, tags: ['solid'] }));
    }
  }
  return cols;
}

/** Лава на кількох — те саме сидіння з places > 1. */
export function makeBench(opts) {
  return makeChair({ width: 1.5, depth: 0.42, seatH: 0.45, backH: 0.8, places: 3, ...opts, id: opts.id ?? gid('bench') });
}

/** Балка / низька перемичка: під нею проходить лише той, хто нижчий (гег «удар головою», §11.5). */
export function makeBeam({ id = gid('beam'), x, z, w, d = 0.2, bottom, h = 0.2, yaw = 0 }) {
  return [new BoxCollider({ id, center: { x, y: bottom + h / 2, z }, half: { x: w / 2, y: h / 2, z: d / 2 }, yaw, tags: ['solid'] })];
}

/** Стовп, ліхтар, стовбур. */
export function makePost({ id = gid('post'), x, z, radius = 0.08, h = 3 }) {
  return [new CylinderCollider({ id, x, z, radius, yMin: 0, yMax: h, tags: ['solid'] })];
}

/** Накладена площина (килим, поле): ≥ 6 см над землею (§4.11, А.11) — на ній стоять, крізь неї не провалюються. */
export function makeOverlay({ id = gid('overlay'), x, z, w, d, y = 0.06, yaw = 0 }) {
  if (y < 0.06) throw new Error(`overlay ${id}: висота ${y} < 0.06 м (§4.11)`);
  return [new BoxCollider({ id, center: { x, y: y / 2, z }, half: { x: w / 2, y: y / 2, z: d / 2 }, yaw, tags: ['overlay', 'walkable'] })];
}

/** Точки сидіння на сидінні (світові), обличчям у +Z сидіння. */
export function seatSpots(col) {
  const s = col.seat, n = Math.max(1, s.places | 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    const lx = n === 1 ? 0 : -s.width / 2 + (s.width / n) * (i + 0.5);
    out.push({ index: i, lx, ...col.toWorld(lx, 0) });
  }
  return out;
}
