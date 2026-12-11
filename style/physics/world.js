// Світ фізичної моделі: тверді тіла, кімнати (стелі), персонажі, реквізит.
// Головне правило §9.4: НІКОЛИ персонаж не проходить крізь предмет.
// Механіка: рух ділиться на підкроки ≤ r/3 (немає «тунелювання» крізь тонку стіну
// навіть на швидкому гегу), після кожного підкроку — виштовхування з усіх твердих
// тіл, з якими є перекриття по висоті. Ковзання вздовж стіни виходить само собою.

import { BoxCollider, CylinderCollider, colliderFromJSON, yOverlap } from './colliders.js';
import { CharacterBody, bodyPose, bodyHeight } from './body.js';

export class Prop {
  /** Реквізит: склянка, табличка, телефон. shape: { kind:'box', w,d,h } або { kind:'cylinder', r,h }. */
  constructor({ id, name = id, x = 0, y = 0, z = 0, yaw = 0, shape, grip = null, support = false }) {
    this.type = 'prop';
    this.id = id; this.name = name;
    this.shape = shape;
    this.grip = grip ?? { x: 0, y: shape.h / 2, z: 0 }; // де кисть тримає предмет: зсув від центру дна предмета
    this.support = support; // на ньому можна ставити інші предмети
    this.state = { x, y, z, yaw, heldBy: null, hand: null, vy: 0, resting: true };
  }
  get footR() { return this.shape.kind === 'cylinder' ? this.shape.r : Math.hypot(this.shape.w, this.shape.d) / 2; }
  /** Колайдер предмета в поточному (або заданому) стані. y стану — низ предмета. */
  collider(st = this.state) {
    const h = this.shape.h;
    if (this.shape.kind === 'cylinder') {
      return new CylinderCollider({ id: this.id, name: this.name, x: st.x, z: st.z, radius: this.shape.r, yMin: st.y, yMax: st.y + h,
        tags: this.support ? ['solid', 'walkable'] : ['solid'] });
    }
    return new BoxCollider({ id: this.id, name: this.name, center: { x: st.x, y: st.y + h / 2, z: st.z },
      half: { x: this.shape.w / 2, y: h / 2, z: this.shape.d / 2 }, yaw: st.yaw, tags: this.support ? ['solid', 'walkable'] : ['solid'] });
  }
}

export class PhysicsWorld {
  constructor({ floorY = 0, floorFn = null } = {}) {
    this.floorY = floorY;
    this.floorFn = floorFn; // (x,z) → y для рельєфу; null — рівна підлога
    this.colliders = new Map();
    this.rooms = [];
    this.bodies = new Map();
    this.props = new Map();
  }

  add(...cols) {
    for (const c of cols.flat()) {
      if (this.colliders.has(c.id)) throw new Error(`дубль id колайдера: ${c.id}`);
      this.colliders.set(c.id, c);
    }
    return this;
  }
  addRoom(room) { this.rooms.push(room); return this; }
  addBody(body) { this.bodies.set(body.id, body); return body; }
  addProp(prop) { this.props.set(prop.id, prop); return prop; }
  remove(id) { this.colliders.delete(id); this.bodies.delete(id); this.props.delete(id); }
  get(id) { return this.colliders.get(id) ?? this.bodies.get(id) ?? this.props.get(id); }

  floorAt(x, z) { return this.floorFn ? this.floorFn(x, z) : this.floorY; }
  roomAt(x, z) { return this.rooms.find((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) ?? null; }

  /** Усі колайдери, разом із реквізитом, що не в руках (він теж твердий). */
  *solids({ ignore = null, includeProps = true } = {}) {
    for (const c of this.colliders.values()) {
      if (!c.has('solid') && !c.has('overlay')) continue;
      if (ignore && (ignore.has(c.id) || (c.group && ignore.has(c.group)))) continue;
      yield c;
    }
    if (includeProps) {
      for (const p of this.props.values()) {
        if (ignore && ignore.has(p.id)) continue;
        yield p.collider();
      }
    }
  }

  /**
   * Висота опори під точкою (x,z): підлога або найвищий walkable-верх,
   * що не вище за maxY (стопи + сходинка). radius > 0 — опора під плямою (стопа, дно предмета).
   */
  groundAt(x, z, maxY = Infinity, { radius = 0, ignore = null } = {}) {
    let g = this.floorAt(x, z), by = null;
    for (const c of this.solids({ ignore })) {
      if (!c.has('walkable')) continue;
      const top = c.yMax;
      if (top > maxY + 1e-6 || top <= g) continue;
      if (c.containsXZ(x, z, radius * 0.5)) { g = top; by = c.id; }
    }
    return { y: g, by };
  }

  /**
   * Виштовхнути коло (x,z,r) з твердих тіл, що перекриваються по висоті [y0,y1].
   * Низькі walkable-предмети (верх ≤ stepTop) не блокують — на них стають (сходинка).
   * Не-walkable предмети блокують від самих стоп: м'яч на підлозі не «проходить крізь ноги».
   * Повертає нову позицію і список контактів.
   */
  resolveCircle(x, z, r, y0, y1, ignore = null, stepTop = -Infinity, iterations = 6) {
    const contacts = [];
    for (let it = 0; it < iterations; it++) {
      let moved = false;
      for (const c of this.solids({ ignore })) {
        if (c.has('overlay')) continue;
        if (c.has('walkable') && c.yMax <= stepTop + 1e-6) continue;
        if (!yOverlap(y0, y1, c.yMin, c.yMax, 1e-4)) continue;
        const pen = c.penetrateCircle(x, z, r);
        if (!pen || pen.depth < 1e-6) continue;
        x += pen.nx * (pen.depth + 1e-5); z += pen.nz * (pen.depth + 1e-5);
        moved = true;
        if (!contacts.some((k) => k.id === c.id)) contacts.push({ id: c.id, name: c.name, nx: pen.nx, nz: pen.nz, yMin: c.yMin, yMax: c.yMax });
      }
      if (!moved) break;
    }
    return { x, z, contacts };
  }

  /** Чи вільне коло (без виштовхування) — для планувальника. */
  circleFree(x, z, r, y0, y1, ignore = null, stepTop = -Infinity) {
    for (const c of this.solids({ ignore })) {
      if (c.has('overlay')) continue;
      if (c.has('walkable') && c.yMax <= stepTop + 1e-6) continue;
      if (!yOverlap(y0, y1, c.yMin, c.yMax, 1e-4)) continue;
      if (c.penetrateCircle(x, z, r)) return false;
    }
    return true;
  }

  /**
   * Перемістити персонажа на (dx,dz) з урахуванням зіткнень (collide-and-slide).
   * Повертає контакти (для подій «удар головою», «упирається»).
   */
  moveBody(body, dx, dz, { ignore = null, extra = [] } = {}) {
    const s = body.state, P = body.p;
    const dist = Math.hypot(dx, dz);
    const n = Math.max(1, Math.ceil(dist / (P.radius / 3)));
    const all = [];
    const ign = new Set(ignore ?? []);
    for (const h of Object.values(s.held ?? {})) if (h) ign.add(h);
    for (let i = 0; i < n; i++) {
      let x = s.x + dx / n, z = s.z + dz / n;
      // стопи + сходинка: на низьке walkable стають, у решту впираються
      const body0 = () => this.resolveCircle(x, z, P.radius, s.y + 0.005, s.y + bodyHeight(body), ign, s.y + P.step);
      let res = body0();
      x = res.x; z = res.z;
      // предмети в руках теж не проходять крізь стіни: тягнуть тіло назад.
      // Поштовх від предмета може загнати тіло в іншу стіну (вузький проріз) — тому тіло
      // розв'язуємо знову, і останнє слово за тілом: персонаж ніколи не в стіні.
      for (let it = 0; it < 3 && extra.length; it++) {
        let moved = false;
        for (const e of extra) {
          const ex = x + e.ox, ez = z + e.oz;
          const er = this.resolveCircle(ex, ez, e.r, s.y + e.y0, s.y + e.y1, ign);
          if (Math.hypot(er.x - ex, er.z - ez) > 1e-6) moved = true;
          x += er.x - ex; z += er.z - ez;
          all.push(...er.contacts);
        }
        res = body0(); x = res.x; z = res.z;
        if (!moved) break;
      }
      s.x = x; s.z = z;
      all.push(...res.contacts);
    }
    return all;
  }

  /** Поставити персонажа на опору під ним (стопи не далі 2 см від підлоги, §9.4). */
  snapToGround(body) {
    const s = body.state, P = body.p;
    const g = this.groundAt(s.x, s.z, s.y + P.step, { radius: P.footSpread * 2 });
    s.y = g.y;
    return g;
  }

  /** Розвести персонажів, що перекриваються (масовка, зіткнення). Сидячих не рухаємо. */
  separateBodies() {
    const list = [...this.bodies.values()];
    for (let it = 0; it < 4; it++) {
      let any = false;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j], sa = a.state, sb = b.state;
        if (!yOverlap(sa.y, sa.y + bodyHeight(a), sb.y, sb.y + bodyHeight(b))) continue;
        const dx = sb.x - sa.x, dz = sb.z - sa.z, d = Math.hypot(dx, dz) || 1e-6;
        const R = a.p.radius + b.p.radius;
        if (d >= R) continue;
        const aFix = sa.mode === 'sit' || sa.mode === 'sitting', bFix = sb.mode === 'sit' || sb.mode === 'sitting';
        // сидячий займає лише тулуб (гомілки — перед сидінням): як у сторожі
        const Rs = (aFix ? bodyPose(a, sa, this.seatOf(a)).torso.r : a.p.radius) + (bFix ? bodyPose(b, sb, this.seatOf(b)).torso.r : b.p.radius);
        if (d >= Rs) continue;
        const pen = Rs - d + 1e-5, nx = dx / d, nz = dz / d;
        if (aFix && bFix) continue;
        const wa = aFix ? 0 : bFix ? 1 : b.mass / (a.mass + b.mass);
        const wb = 1 - wa;
        if (wa) this.moveBody(a, -nx * pen * wa, -nz * pen * wa);
        if (wb) this.moveBody(b, nx * pen * wb, nz * pen * wb);
        any = true;
      }
      if (!any) break;
    }
  }

  /**
   * Знакова відстань від точки до найближчого твердого тіла, включно з персонажами
   * (для камери, §13.10). Повертає { d, id }.
   */
  distanceToSolids(p, { includeBodies = true } = {}) {
    let best = { d: Infinity, id: null };
    for (const c of this.solids()) {
      if (c.has('overlay')) continue;
      const d = c.signedDistance(p);
      if (d < best.d) best = { d, id: c.id };
    }
    // підлога
    const fd = p.y - this.floorAt(p.x, p.z);
    if (fd < best.d) best = { d: fd, id: 'floor' };
    if (includeBodies) {
      for (const b of this.bodies.values()) {
        const pose = bodyPose(b, b.state, this.seatOf(b));
        const t = pose.torso;
        const cyl = new CylinderCollider({ x: t.x, z: t.z, radius: b.p.radius, yMin: Math.min(t.y0, b.state.y), yMax: pose.top });
        const d = cyl.signedDistance(p);
        if (d < best.d) best = { d, id: b.id };
      }
    }
    return best;
  }

  seatOf(body) { return body.state.seat ? this.colliders.get(body.state.seat) ?? null : null; }

  /** Межі світу в XZ (для планувальника). */
  bounds(margin = 1) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const grow = (x, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
    for (const c of this.colliders.values()) grow(c.center.x, c.center.z, c.boundR);
    for (const b of this.bodies.values()) grow(b.state.x, b.state.z, 1);
    for (const r of this.rooms) { grow(r.minX, r.minZ, 0); grow(r.maxX, r.maxZ, 0); }
    if (!isFinite(x0)) return { x0: -10, x1: 10, z0: -10, z1: 10 };
    return { x0: x0 - margin, x1: x1 + margin, z0: z0 - margin, z1: z1 + margin };
  }

  toJSON() {
    return {
      floorY: this.floorY,
      colliders: [...this.colliders.values()].map((c) => c.toJSON()),
      rooms: this.rooms,
      bodies: [...this.bodies.values()].map((b) => ({ id: b.id, name: b.name, sc: b.p.sc, hat: b.p.height - b.p.headTop, mass: b.mass, state: b.state })),
      props: [...this.props.values()].map((p) => ({ id: p.id, name: p.name, shape: p.shape, grip: p.grip, support: p.support, state: p.state })),
    };
  }

  static fromJSON(j) {
    const w = new PhysicsWorld({ floorY: j.floorY ?? 0 });
    for (const c of j.colliders) w.add(colliderFromJSON(c));
    for (const r of j.rooms ?? []) w.addRoom(r);
    for (const b of j.bodies ?? []) {
      const body = w.addBody(new CharacterBody({ id: b.id, name: b.name, sc: b.sc, hat: b.hat, mass: b.mass }));
      Object.assign(body.state, structuredClone(b.state));
    }
    for (const p of j.props ?? []) {
      const prop = w.addProp(new Prop({ id: p.id, name: p.name, shape: p.shape, grip: p.grip, support: p.support }));
      Object.assign(prop.state, structuredClone(p.state));
    }
    return w;
  }
}
