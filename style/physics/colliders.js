// Колайдери світу. Одиниці — метри, вісь Y угору (як у Three.js).
//
// Свідоме спрощення: усі тверді тіла — вертикальні призми з поворотом лише навколо Y
// (коробка OBB або циліндр). Персонаж — вертикальний циліндр. Тому зіткнення
// розв'язуються у площині XZ + перевірка перекриття по висоті. Це стабільно,
// детерміновано і покриває інтер'єри, вулиці, меблі й реквізит книги правил.
//
// Теги:
//   solid    — блокує персонажів, предмети і камеру;
//   walkable — верх є поверхнею, на якій можна стояти чи ставити предмет;
//   overlay  — накладена площина (килим, поле): walkable, але не блокує (§4.11, ≥ 6 см);
//   seat     — сидіння, має метадані seat (див. makeChair).

export const EPS = 1e-9;

let autoId = 0;
const nextId = (p) => `${p}${++autoId}`;

function asTags(t) {
  return new Set(Array.isArray(t) ? t : t ? [t] : ['solid']);
}

/** Коробка з поворотом навколо Y. center — центр, half — піврозміри в локальних осях. */
export class BoxCollider {
  constructor({ id, center, half, yaw = 0, tags, group = null, seat = null, name = null }) {
    this.kind = 'box';
    this.id = id ?? nextId('box');
    this.name = name ?? this.id;
    this.center = { x: center.x, y: center.y, z: center.z };
    this.half = { x: half.x, y: half.y, z: half.z };
    this.yaw = yaw;
    this.tags = asTags(tags);
    this.group = group; // складені меблі: сидіння + спинка + ручки мають один group
    this.seat = seat;
    this._trig();
  }
  _trig() { this.c = Math.cos(this.yaw); this.s = Math.sin(this.yaw); }
  get yMin() { return this.center.y - this.half.y; }
  get yMax() { return this.center.y + this.half.y; }
  has(tag) { return this.tags.has(tag); }

  /** Світ → локальні координати (Three.js: rotation.y = yaw). */
  toLocal(x, z) {
    const dx = x - this.center.x, dz = z - this.center.z;
    return { x: this.c * dx - this.s * dz, z: this.s * dx + this.c * dz };
  }
  toWorld(lx, lz) {
    return { x: this.center.x + this.c * lx + this.s * lz, z: this.center.z - this.s * lx + this.c * lz };
  }
  containsXZ(x, z, margin = 0) {
    const l = this.toLocal(x, z);
    return Math.abs(l.x) <= this.half.x + margin && Math.abs(l.z) <= this.half.z + margin;
  }

  /** Мінімальне виштовхування кола (x,z,r) з коробки в XZ. null — не перетинаються. */
  penetrateCircle(x, z, r) {
    const l = this.toLocal(x, z);
    const hx = this.half.x, hz = this.half.z;
    const cx = Math.max(-hx, Math.min(hx, l.x));
    const cz = Math.max(-hz, Math.min(hz, l.z));
    const dx = l.x - cx, dz = l.z - cz;
    const d2 = dx * dx + dz * dz;
    let nlx, nlz, depth;
    if (d2 > EPS) {
      const d = Math.sqrt(d2);
      if (d >= r) return null;
      depth = r - d; nlx = dx / d; nlz = dz / d;
    } else {
      // центр кола всередині коробки: виштовхуємо через найближчу грань
      const px = hx - Math.abs(l.x), pz = hz - Math.abs(l.z);
      if (px < pz) { depth = px + r; nlx = l.x >= 0 ? 1 : -1; nlz = 0; }
      else { depth = pz + r; nlx = 0; nlz = l.z >= 0 ? 1 : -1; }
    }
    // нормаль локальна → світова (лише поворот)
    return { depth, nx: this.c * nlx + this.s * nlz, nz: -this.s * nlx + this.c * nlz };
  }

  /** Знакова відстань від точки до коробки в 3D (від'ємна — точка всередині). */
  signedDistance(p) {
    const l = this.toLocal(p.x, p.z);
    const ly = p.y - this.center.y;
    const qx = Math.abs(l.x) - this.half.x, qy = Math.abs(ly) - this.half.y, qz = Math.abs(l.z) - this.half.z;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0);
  }

  /** Радіус описаного кола в XZ — для грубого відсіву. */
  get boundR() { return Math.hypot(this.half.x, this.half.z); }

  toJSON() {
    return { kind: 'box', id: this.id, name: this.name, center: this.center, half: this.half, yaw: this.yaw,
      tags: [...this.tags], group: this.group, seat: this.seat };
  }
}

/** Вертикальний циліндр: стовп, стовбур дерева, ніжка столу, урна. */
export class CylinderCollider {
  constructor({ id, x, z, radius, yMin, yMax, tags, group = null, name = null }) {
    this.kind = 'cylinder';
    this.id = id ?? nextId('cyl');
    this.name = name ?? this.id;
    this.center = { x, y: (yMin + yMax) / 2, z };
    this.radius = radius;
    this._yMin = yMin; this._yMax = yMax;
    this.tags = asTags(tags);
    this.group = group;
    this.seat = null;
  }
  get yMin() { return this._yMin; }
  get yMax() { return this._yMax; }
  has(tag) { return this.tags.has(tag); }
  containsXZ(x, z, margin = 0) { return Math.hypot(x - this.center.x, z - this.center.z) <= this.radius + margin; }

  penetrateCircle(x, z, r) {
    const dx = x - this.center.x, dz = z - this.center.z;
    const d = Math.hypot(dx, dz), R = this.radius + r;
    if (d >= R) return null;
    if (d < EPS) return { depth: R, nx: 1, nz: 0 };
    return { depth: R - d, nx: dx / d, nz: dz / d };
  }

  signedDistance(p) {
    const dr = Math.hypot(p.x - this.center.x, p.z - this.center.z) - this.radius;
    const dy = Math.abs(p.y - this.center.y) - (this._yMax - this._yMin) / 2;
    const ox = Math.max(dr, 0), oy = Math.max(dy, 0);
    return Math.hypot(ox, oy) + Math.min(Math.max(dr, dy), 0);
  }

  get boundR() { return this.radius; }

  toJSON() {
    return { kind: 'cylinder', id: this.id, name: this.name, x: this.center.x, z: this.center.z, radius: this.radius,
      yMin: this._yMin, yMax: this._yMax, tags: [...this.tags], group: this.group };
  }
}

export function colliderFromJSON(j) {
  return j.kind === 'box' ? new BoxCollider(j) : new CylinderCollider(j);
}

/** Перекриття по висоті двох інтервалів (з допуском tol). */
export function yOverlap(a0, a1, b0, b1, tol = 0) {
  return Math.min(a1, b1) - Math.max(a0, b0) > tol;
}

/** Найкоротша відстань між двома відрізками в 3D (для стегон/гомілок сидячого). */
export function segSegDist(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2);
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  if (a <= EPS && e <= EPS) return len(r);
  if (a <= EPS) { s = 0; t = clamp01(f / e); }
  else {
    const c = dot(d1, r);
    if (e <= EPS) { t = 0; s = clamp01(-c / a); }
    else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den > EPS ? clamp01((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp01(-c / a); } else if (t > 1) { t = 1; s = clamp01((b - c) / a); }
    }
  }
  return len(sub(add(p1, mul(d1, s)), add(p2, mul(d2, t))));
}

export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
export const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
export const len = (a) => Math.sqrt(dot(a, a));
export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
