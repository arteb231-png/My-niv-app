// Детермінована симуляція з «запіканням» у доріжку (Track).
//
// Чому запікання: рендер іде шматками по 120 кадрів і пробні кадри — не по порядку (А.13).
// Стан фізики не може залежати від того, який кадр рендерився перед цим.
// Тому сцена один раз проганяється від кадру 0 до N (30 fps), кожен кадр записується,
// а рендер лише читає track.frame(f). Той самий сценарій завжди дає той самий результат.
//
// Дії (ставляться на кадр початку, виконуються по черзі для кожного персонажа):
//   walk(id, to, {start, speed | arrive, direct}) — іде в точку чи до предмета, обходить перешкоди;
//                                           direct: true — навпростець (гег: впирається в балку)
//                                           duck: true — пригнувшись (низькі двері); випрямляється, лише коли над головою вільно
//   sit(id, seatId, {start, spot})          — підходить, розвертається, сідає (А.9)
//   stand(id, {start})                      — встає з сидіння
//   grab(id, propId, {start, hand})         — підходить, бере предмет; той прикріплений до кисті (§9.4)
//   place(id, propId, onto, {start})        — ставить предмет на поверхню (ніщо не висить, §7.2)
//   drop(id, propId, {start})               — відпускає, предмет падає на опору
//   jump(id, {start, height, forward})      — стрибок (єдиний випадок, коли обидві ноги в повітрі)
//   face(id, target, {start, frames})       — повернутися до точки чи на кут

import { bodyPose, forward, SEATED_HIP, SEAT_SINK, DUCK, bodyHeight } from './body.js';
import { seatSpots } from './furniture.js';
import { planPath } from './planner.js';
import { smooth } from './colliders.js';

const TURN_RATE = (360 * Math.PI) / 180; // рад/с
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const r4 = (v) => Math.round(v * 1e4) / 1e4;

export class Simulation {
  constructor(world, { fps = 30, gravity = 9.81 } = {}) {
    this.world = world; this.fps = fps; this.dt = 1 / fps; this.g = gravity;
    this.queue = new Map(); // id персонажа → [дії]
    this.events = [];
    this.frame = 0;
    this.reserved = new Map(); // 'seatId:spot' → id персонажа, що йде сідати
  }

  _push(who, a) {
    if (!this.world.bodies.has(who)) throw new Error(`немає персонажа ${who}`);
    if (!this.queue.has(who)) this.queue.set(who, []);
    a.start = a.start ?? 0;
    this.queue.get(who).push(a);
    this.queue.get(who).sort((x, y) => x.start - y.start);
    return this;
  }
  walk(who, to, o = {}) { return this._push(who, { kind: 'walk', to, ...o }); }
  sit(who, seatId, o = {}) { return this._push(who, { kind: 'sit', seatId, ...o }); }
  stand(who, o = {}) { return this._push(who, { kind: 'stand', ...o }); }
  grab(who, propId, o = {}) { return this._push(who, { kind: 'grab', propId, hand: 'right', ...o }); }
  place(who, propId, onto, o = {}) { return this._push(who, { kind: 'place', propId, onto, ...o }); }
  drop(who, propId, o = {}) { return this._push(who, { kind: 'drop', propId, ...o }); }
  jump(who, o = {}) { return this._push(who, { kind: 'jump', height: 0.35, forward: 0, ...o }); }
  face(who, target, o = {}) { return this._push(who, { kind: 'face', target, frames: 8, ...o }); }
  /** Персонаж уже сидить у першому кадрі дубля (без анімації посадки). */
  seated(who, seatId, { spot = null } = {}) { (this.initial ??= []).push({ who, seatId, spot }); return this; }

  _placeSeated({ who, seatId, spot }) {
    const w = this.world, body = w.bodies.get(who), seat = w.colliders.get(seatId);
    if (!seat?.seat) throw new Error(`${seatId} — не сидіння`);
    const spots = seatSpots(seat);
    const taken = new Set([...w.bodies.values()].filter((o) => o !== body && o.state.seat === seat.id).map((o) => o.state.seatSpot));
    const sp = spot != null ? spots[spot] : spots.find((x) => !taken.has(x.index));
    Object.assign(body.state, { x: sp.x, z: sp.z, y: seat.yMax - SEAT_SINK - SEATED_HIP * body.p.sc, yaw: seat.yaw,
      mode: 'sit', seat: seat.id, seatSpot: sp.index, blend: 1 });
  }

  event(type, who, data = {}) { this.events.push({ frame: this.frame, type, who, ...data }); }

  /** Прогнати сцену і записати доріжку. */
  bake(frames) {
    const track = new Track(this.fps);
    const w = this.world;
    for (const it of this.initial ?? []) this._placeSeated(it);
    for (const b of w.bodies.values()) {
      if (b.state.mode !== 'stand') continue;
      // стартова розстановка в предметі — виштовхнути і записати (автор має знати)
      const P = b.p, s = b.state;
      const r = w.resolveCircle(s.x, s.z, P.radius, s.y + 0.005, s.y + bodyHeight(b), null, s.y + P.step);
      if (Math.hypot(r.x - s.x, r.z - s.z) > 1e-4) {
        this.event('start-overlap', b.id, { with: r.contacts.map((c) => c.id), moved: r4(Math.hypot(r.x - s.x, r.z - s.z)) });
        s.x = r.x; s.z = r.z;
      }
      w.snapToGround(b);
    }
    for (const p of w.props.values()) if (!p.state.heldBy) this._settleProp(p, true);
    for (this.frame = 0; this.frame < frames; this.frame++) {
      track.push(this._snapshot());
      this.step();
    }
    track.events = this.events;
    return track;
  }

  step() {
    const w = this.world;
    for (const body of w.bodies.values()) {
      const q = this.queue.get(body.id) ?? [];
      let a = q[0];
      if (a && !a.active && this.frame >= a.start) {
        a.active = true; a.t0 = this.frame;
        if (this.frame > a.start) this.event('late', body.id, { action: a.kind, by: this.frame - a.start });
        this._begin(body, a);
      }
      if (a && a.active) {
        const done = this._update(body, a);
        if (done) { q.shift(); a.done = true; }
      }
      if (body.state.mode === 'air') this._air(body);
      this._unduck(body, a && a.active && !a.done && a.duck);
      this._syncHeld(body);
    }
    w.separateBodies();
    for (const p of w.props.values()) if (!p.state.heldBy && !p.state.resting) this._fallProp(p);
  }

  // ───────────────────────── дії ─────────────────────────

  _begin(body, a) {
    const w = this.world;
    switch (a.kind) {
      case 'walk': this._planWalk(body, a, this._resolveTarget(body, a.to)); break;
      case 'sit': {
        const seat = w.colliders.get(a.seatId);
        if (!seat?.seat) throw new Error(`${a.seatId} — не сидіння`);
        const spots = seatSpots(seat);
        const taken = new Set([...w.bodies.values()].filter((o) => o !== body && o.state.seat === seat.id).map((o) => o.state.seatSpot));
        for (const [k, who] of this.reserved) if (who !== body.id && k.startsWith(seat.id + ':')) taken.add(Number(k.slice(seat.id.length + 1)));
        const spot = a.spot != null ? spots[a.spot] : spots.find((s) => !taken.has(s.index));
        if (!spot || taken.has(spot.index)) { this.event('seat-taken', body.id, { seat: seat.id }); a.fail = true; return; }
        const fw = forward(seat.yaw);
        const out = seat.seat.depth / 2 + body.p.radius + 0.05;
        a.seat = seat; a.spot = spot; a.yaw = seat.yaw;
        this.reserved.set(`${seat.id}:${spot.index}`, body.id);
        a.approach = this._seatApproach(body, seat, spot);
        if (!a.approach) { this.reserved.delete(`${seat.id}:${spot.index}`); this.event('sit-fail', body.id, { seat: seat.id, why: 'немає вільного підходу' }); a.fail = true; return; }
        a.phase = 'walk';
        this._planWalk(body, a, a.approach);
        break;
      }
      case 'stand': {
        const s = body.state;
        if (!s.seat) { a.fail = true; return; }
        const seat = w.colliders.get(s.seat), fw = forward(seat.yaw);
        const out = seat.seat.depth / 2 + body.p.radius + 0.05;
        a.seat = seat; a.from = { x: s.x, y: s.y, z: s.z };
        a.to = { x: s.x + fw.x * out, z: s.z + fw.z * out };
        a.n = 14; a.i = 0;
        break;
      }
      case 'grab': {
        const prop = w.props.get(a.propId);
        if (!prop) throw new Error(`немає предмета ${a.propId}`);
        if (prop.state.heldBy && prop.state.heldBy !== body.id) { this.event('grab-fail', body.id, { prop: prop.id, why: 'у чужих руках' }); a.fail = true; return; }
        if (body.state.mode === 'sit') { a.phase = 'seated'; break; } // сидячи — лише дотягнутися, без ходьби й повороту
        a.phase = 'walk';
        this._planWalk(body, a, { x: prop.state.x, z: prop.state.z }, body.p.reach * 0.95);
        break;
      }
      case 'place': {
        const prop = w.props.get(a.propId);
        if (prop?.state.heldBy !== body.id) { this.event('place-fail', body.id, { prop: a.propId, why: 'не в руках' }); a.fail = true; return; }
        a.target = this._placeTarget(body, prop, a.onto);
        if (body.state.mode === 'sit') { a.phase = 'seated'; break; }
        a.phase = 'walk';
        this._planWalk(body, a, a.target, body.p.reach * 0.75);
        break;
      }
      case 'drop': break;
      case 'jump': {
        const s = body.state;
        if (s.mode !== 'stand' && s.mode !== 'walk') { a.fail = true; return; }
        s.mode = 'air'; s.vy = Math.sqrt(2 * this.g * a.height);
        const fw = forward(s.yaw), T = 2 * s.vy / this.g;
        s.vx = fw.x * a.forward / T; s.vz = fw.z * a.forward / T;
        this.event('jump', body.id);
        break;
      }
      case 'face': {
        const s = body.state;
        a.from = s.yaw;
        a.yaw = typeof a.target === 'number' ? a.target : (() => { const t = this._resolveTarget(body, a.target); return Math.atan2(t.x - s.x, t.z - s.z); })();
        a.i = 0;
        break;
      }
    }
  }

  _update(body, a) {
    if (a.fail) return true;
    const s = body.state, w = this.world;
    switch (a.kind) {
      case 'walk': return this._walkStep(body, a);
      case 'sit': {
        if (a.phase === 'walk') {
          if (!this._walkStep(body, a)) return false;
          const d = Math.hypot(s.x - a.approach.x, s.z - a.approach.z);
          // сусід ще стоїть на шляху — почекати й спробувати знову
          if (d > 0.08 && (a.retry = (a.retry ?? 0) + 1) <= 4) { a.v = 0; this._planWalk(body, a, a.approach); return false; }
          if (d > 0.08) { this.reserved.delete(`${a.seat.id}:${a.spot.index}`); this.event('sit-fail', body.id, { seat: a.seat.id, why: 'не дійшов', d: r4(d) }); return true; }
          a.phase = 'turn';
        }
        if (a.phase === 'turn') {
          if (!this._turnStep(body, a.yaw)) return false;
          a.phase = 'down'; a.i = 0; a.n = 14;
          a.from = { x: s.x, y: s.y, z: s.z };
          const cushion = a.seat.yMax; // верх подушки
          a.to = { x: a.spot.x, y: cushion - SEAT_SINK - SEATED_HIP * body.p.sc, z: a.spot.z };
          s.seat = a.seat.id; s.seatSpot = a.spot.index; s.mode = 'sitting'; s.blend = 0;
        }
        // опускання: горизонталь випереджає вертикаль — таз не входить у край подушки
        a.i++;
        const t = a.i / a.n, th = smooth(Math.min(1, t * 1.4)), tv = smooth(t);
        s.x = a.from.x + (a.to.x - a.from.x) * th;
        s.z = a.from.z + (a.to.z - a.from.z) * th;
        s.y = a.from.y + (a.to.y - a.from.y) * tv;
        s.blend = t;
        if (a.i >= a.n) { s.mode = 'sit'; s.blend = 1; this.reserved.delete(`${a.seat.id}:${a.spot.index}`); this.event('sit', body.id, { seat: a.seat.id }); return true; }
        return false;
      }
      case 'stand': {
        a.i++;
        const t = a.i / a.n, th = smooth(Math.max(0, t * 1.4 - 0.4)), tv = smooth(t);
        const g = w.groundAt(a.to.x, a.to.z, Infinity).y;
        s.mode = 'sitting'; s.blend = 1 - t;
        s.x = a.from.x + (a.to.x - a.from.x) * th;
        s.z = a.from.z + (a.to.z - a.from.z) * th;
        s.y = a.from.y + (g - a.from.y) * tv;
        if (a.i >= a.n) { s.mode = 'stand'; s.seat = null; s.blend = 0; w.snapToGround(body); this.event('stand', body.id); return true; }
        return false;
      }
      case 'grab': {
        if (a.phase === 'walk') {
          if (!this._walkStep(body, a)) return false;
          a.phase = 'turn';
          const prop = w.props.get(a.propId);
          a.yaw = Math.atan2(prop.state.x - s.x, prop.state.z - s.z);
        }
        if (a.phase !== 'seated' && !this._turnStep(body, a.yaw)) return false;
        const prop = w.props.get(a.propId);
        const pose = bodyPose(body, { ...s, held: { [a.hand]: prop.id } });
        const dh = Math.hypot(prop.state.x - pose.hands[a.hand].x, prop.state.z - pose.hands[a.hand].z);
        const dy = prop.state.y + prop.grip.y - pose.hands[a.hand].y;
        if (dh > body.p.arm + prop.footR || Math.abs(dy) > body.p.arm * 1.2) {
          this.event('grab-fail', body.id, { prop: prop.id, why: 'не дотягується', d: r4(dh) }); return true;
        }
        prop.state.heldBy = body.id; prop.state.hand = a.hand; prop.state.resting = false;
        s.held = { ...s.held, [a.hand]: prop.id };
        this._syncHeld(body);
        this.event('grab', body.id, { prop: prop.id });
        return true;
      }
      case 'place': {
        if (a.phase === 'walk') {
          if (!this._walkStep(body, a)) return false;
          a.phase = 'turn';
          a.yaw = Math.atan2(a.target.x - s.x, a.target.z - s.z);
        }
        if (a.phase !== 'seated' && !this._turnStep(body, a.yaw)) return false;
        const prop = w.props.get(a.propId);
        const spot = this._freeSpot(prop, a.target, a.onto);
        if (!spot) { this.event('place-fail', body.id, { prop: prop.id, why: 'немає місця' }); return true; }
        this._release(body, prop);
        Object.assign(prop.state, { x: spot.x, y: spot.y, z: spot.z, yaw: s.yaw, resting: true, vy: 0 });
        this.event('place', body.id, { prop: prop.id, on: spot.by });
        return true;
      }
      case 'drop': {
        const prop = w.props.get(a.propId);
        if (prop?.state.heldBy === body.id) { this._release(body, prop); prop.state.resting = false; prop.state.vy = 0; }
        return true;
      }
      case 'jump': return s.mode !== 'air';
      case 'face': {
        a.i++;
        s.yaw = a.from + angDiff(a.from, a.yaw) * smooth(a.i / a.frames);
        return a.i >= a.frames;
      }
    }
    return true;
  }

  // ───────────────────────── ходьба ─────────────────────────

  _resolveTarget(body, to) {
    if (typeof to === 'string') {
      const o = this.world.get(to);
      if (!o) throw new Error(`немає цілі ${to}`);
      const st = o.state ?? o.center;
      return { x: st.x, z: st.z };
    }
    return to;
  }

  /**
   * Точка, з якої персонаж сідає. Спершу — перед сидінням. Стілець, присунутий до столу,
   * спереду закритий стільницею — тоді збоку (якщо без ручок) або по діагоналі.
   * Беремо першу вільну точку, до якої веде шлях.
   */
  _seatApproach(body, seat, spot) {
    const w = this.world, P = body.p, S = seat.seat;
    const fwd = S.depth / 2 + P.radius + 0.05, side = (S.places > 1 ? S.width / S.places : S.width) / 2 + P.radius + 0.05;
    const local = [[0, fwd]];
    if (S.armTop == null) local.push([side, 0.05], [-side, 0.05]);
    local.push([side * 0.8, fwd * 0.8], [-side * 0.8, fwd * 0.8]);
    const circles = this._obstacleCircles(body);
    const ign = this._heldIgnore(body);
    for (const [lx, lz] of local) {
      const p = seat.toWorld(spot.lx + lx, lz);
      const free = w.circleFree(p.x, p.z, P.radius + 0.01, body.state.y + 0.005, body.state.y + P.height, ign, body.state.y + P.step)
        && circles.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r + P.radius);
      if (!free) continue;
      const res = planPath(w, body, { x: body.state.x, z: body.state.z, y: body.state.y }, p, { ignore: ign, circles });
      if (res.reached) return p;
    }
    return null;
  }

  _obstacleCircles(body, goal = null) {
    return [...this.world.bodies.values()]
      .filter((o) => o !== body && o.state.mode !== 'walk')
      // той, хто стоїть на самій цілі, скоро відійде чи сяде: не робимо ціль недосяжною
      .filter((o) => !goal || Math.hypot(o.state.x - goal.x, o.state.z - goal.z) > o.p.radius + body.p.radius)
      .map((o) => ({ x: o.state.x, z: o.state.z, r: o.state.mode === 'sit' ? bodyPose(o, o.state, this.world.seatOf(o)).torso.r : o.p.radius }));
  }

  _planWalk(body, a, target, stopAt = 0.02) {
    const s = body.state;
    const res = a.direct
      ? { path: [{ x: s.x, z: s.z }, { x: target.x, z: target.z }], reached: true }
      : planPath(this.world, body, { x: s.x, z: s.z, y: s.y }, target, { ignore: this._heldIgnore(body), circles: this._obstacleCircles(body, target), height: a.duck ? body.p.height * (1 - DUCK) : null });
    a.path = res.path; a.wp = 1; a.v = a.v ?? 0; a.stopAt = stopAt; a.goal = target;
    a.stuck = 0; a.replans = a.replans ?? 0;
    // ціль усередині меблів (склянка на столі) — нормально, якщо кінець шляху в межах досяжності
    const end = res.path[res.path.length - 1];
    if (!res.reached && Math.hypot(end.x - target.x, end.z - target.z) > stopAt + 0.1) this.event('path-partial', body.id, { to: target });
    a.len = pathLen(a.path);
    if (a.arrive != null) {
      const frames = Math.max(1, a.arrive - this.frame);
      const need = (a.len - stopAt) / (frames * this.dt) * 1.25; // запас на розгін і гальмування
      a.vmax = Math.min(3.0, Math.max(0.4, need));
      if (need > 3.0) this.event('arrive-late', body.id, { need: r4(need) });
    } else a.vmax = a.speed ?? 1.3;
  }

  _walkStep(body, a) {
    const s = body.state, P = body.p, w = this.world, dt = this.dt;
    if (!a.path || a.path.length < 2) { s.mode = 'stand'; return true; }
    // залишок шляху
    let rem = Math.hypot(a.path[a.wp].x - s.x, a.path[a.wp].z - s.z);
    for (let i = a.wp; i < a.path.length - 1; i++) rem += Math.hypot(a.path[i + 1].x - a.path[i].x, a.path[i + 1].z - a.path[i].z);
    const goalD = Math.hypot(a.goal.x - s.x, a.goal.z - s.z);
    if (rem <= 0.02 || goalD <= a.stopAt) { s.mode = 'stand'; s.phase = 0; a.v = 0; w.snapToGround(body); return true; }
    // розгін ≈ 10 кадрів, гальмування по відстані
    const acc = a.vmax / (10 * dt);
    a.v = Math.min(a.vmax, a.v + acc * dt, Math.sqrt(2 * acc * Math.max(0, Math.min(rem, goalD - a.stopAt + 0.02))) + 0.05);
    let step = a.v * dt, dx = 0, dz = 0, px = s.x, pz = s.z;
    while (step > 1e-6 && a.wp < a.path.length) {
      const t = a.path[a.wp], ex = t.x - px, ez = t.z - pz, d = Math.hypot(ex, ez);
      if (d <= step) { dx += ex; dz += ez; px = t.x; pz = t.z; step -= d; a.wp++; }
      else { dx += ex / d * step; dz += ez / d * step; step = 0; }
    }
    if (a.wp >= a.path.length) a.wp = a.path.length - 1;
    const want = Math.hypot(dx, dz);
    if (want > 1e-6) {
      const yaw = Math.atan2(dx, dz);
      s.yaw += Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, angDiff(s.yaw, yaw)));
    }
    const x0 = s.x, z0 = s.z;
    const contacts = w.moveBody(body, dx, dz, { extra: this._heldExtras(body) });
    const got = Math.hypot(s.x - x0, s.z - z0);
    s.mode = 'walk';
    s.phase = ((s.phase || 0) + got / (2 * P.stride)) % 1;
    this._contacts(body, contacts);
    this._groundAfterMove(body);
    // застряг — перепланувати (інший персонаж став на шляху), потім здатися
    if (want > 1e-4 && got < want * 0.15) a.stuck++; else a.stuck = 0;
    if (a.stuck > 8) {
      if (goalD < a.stopAt + 0.1) { s.mode = 'stand'; s.phase = 0; a.v = 0; return true; } // майже дійшов — досить
      if (!a.direct && a.replans++ < 3) this._planWalk(body, a, a.goal, a.stopAt);
      else { this.event('stuck', body.id, { at: { x: r4(s.x), z: r4(s.z) } }); s.mode = 'stand'; s.phase = 0; return true; }
    }
    return false;
  }

  /** Пригинання: під час walk({duck}) — униз за 6 кадрів; після — угору, лише якщо над головою вільно. */
  _unduck(body, ducking) {
    const s = body.state, w = this.world, P = body.p;
    if (ducking) { s.duck = Math.min(1, (s.duck || 0) + 1 / 6); return; }
    if (!s.duck) return;
    const next = Math.max(0, s.duck - 1 / 6);
    const h = P.height * (1 - DUCK * next);
    if (w.circleFree(s.x, s.z, P.radius, s.y + 0.005, s.y + h, this._heldIgnore(body), s.y + P.step)) s.duck = next;
  }

  _turnStep(body, yaw) {
    const s = body.state, d = angDiff(s.yaw, yaw), m = TURN_RATE * this.dt;
    if (Math.abs(d) <= m) { s.yaw = yaw; return true; }
    s.yaw += Math.sign(d) * m; if (s.mode !== 'sit') s.mode = 'stand';
    return false;
  }

  _contacts(body, contacts) {
    const s = body.state, P = body.p;
    const prev = body._contactIds ?? new Set(), now = new Set();
    for (const c of contacts) {
      now.add(c.id);
      if (prev.has(c.id)) continue;
      const head = c.yMin > s.y + 0.6 * bodyHeight(body);
      this.event(head ? 'bump-head' : 'contact', body.id, { with: c.id });
    }
    body._contactIds = now;
  }

  _groundAfterMove(body) {
    const s = body.state, P = body.p, w = this.world;
    const g = w.groundAt(s.x, s.z, s.y + P.step, { radius: P.footSpread * 2, ignore: this._heldIgnore(body) });
    if (g.y < s.y - P.step) { s.mode = 'air'; s.vy = 0; s.vx = 0; s.vz = 0; this.event('fall', body.id); }
    else s.y = g.y;
  }

  _air(body) {
    const s = body.state, P = body.p, w = this.world, dt = this.dt;
    s.vy -= this.g * dt;
    if (s.vx || s.vz) w.moveBody(body, s.vx * dt, s.vz * dt, { extra: this._heldExtras(body) });
    let ny = s.y + s.vy * dt;
    // голова в балку / стелю
    if (s.vy > 0) {
      const room = w.roomAt(s.x, s.z);
      let ceil = room ? room.ceiling : Infinity;
      for (const c of w.solids({ ignore: this._heldIgnore(body) })) {
        if (c.yMin >= s.y + bodyHeight(body) - 1e-6 && c.penetrateCircle(s.x, s.z, P.radius)) ceil = Math.min(ceil, c.yMin);
      }
      if (ny + bodyHeight(body) > ceil) { ny = ceil - bodyHeight(body); s.vy = 0; this.event('bump-head', body.id, { with: 'overhead' }); }
    }
    const g = w.groundAt(s.x, s.z, s.y + 1e-3, { radius: P.footSpread * 2, ignore: this._heldIgnore(body) });
    if (ny <= g.y) {
      s.y = g.y; s.vy = 0; s.vx = 0; s.vz = 0; s.mode = 'stand'; s.phase = 0;
      this.event('land', body.id, { on: g.by ?? 'floor' }); // клуб пилу + звук (§11.5, §16.3)
    } else s.y = ny;
  }

  // ───────────────────────── реквізит ─────────────────────────

  _heldIgnore(body) { return new Set(Object.values(body.state.held ?? {}).filter(Boolean)); }

  _heldExtras(body) {
    const out = [], s = body.state;
    const pose = bodyPose(body, s, this.world.seatOf(body));
    for (const [hand, pid] of Object.entries(s.held ?? {})) {
      if (!pid) continue;
      const p = this.world.props.get(pid), hp = pose.hands[hand];
      out.push({ ox: hp.x - s.x, oz: hp.z - s.z, r: p.footR, y0: hp.y - p.grip.y - s.y, y1: hp.y - p.grip.y + p.shape.h - s.y });
    }
    return out;
  }

  /** Предмет у руці рухається разом із кистю (§9.4). */
  _syncHeld(body) {
    const s = body.state;
    if (!s.held) return;
    const pose = bodyPose(body, s, this.world.seatOf(body));
    for (const [hand, pid] of Object.entries(s.held)) {
      if (!pid) continue;
      const p = this.world.props.get(pid), hp = pose.hands[hand];
      Object.assign(p.state, { x: hp.x - p.grip.x, y: hp.y - p.grip.y, z: hp.z - p.grip.z, yaw: s.yaw });
    }
  }

  _release(body, prop) {
    const s = body.state;
    for (const k of Object.keys(s.held)) if (s.held[k] === prop.id) s.held[k] = null;
    prop.state.heldBy = null; prop.state.hand = null;
  }

  _placeTarget(body, prop, onto) {
    const w = this.world;
    if (typeof onto === 'string') {
      const c = w.colliders.get(onto);
      if (!c?.has('walkable')) throw new Error(`${onto} — не поверхня`);
      // найближча до персонажа точка верху з відступом
      const l = c.toLocal ? c.toLocal(body.state.x, body.state.z) : { x: 0, z: 0 };
      const m = prop.footR + 0.03;
      const lx = Math.max(-c.half.x + m, Math.min(c.half.x - m, l.x)), lz = Math.max(-c.half.z + m, Math.min(c.half.z - m, l.z));
      const p = c.toWorld ? c.toWorld(lx, lz) : { x: c.center.x, z: c.center.z };
      return { x: p.x, z: p.z, surface: c.id };
    }
    return { x: onto.x, z: onto.z };
  }

  /** Вільна точка для предмета біля target: спіраль, без перетину з іншими предметами (§9.4). */
  _freeSpot(prop, target, onto) {
    const w = this.world, ign = new Set([prop.id]);
    for (let i = 0; i < 60; i++) {
      const ang = i * 2.39996, rad = 0.025 * Math.sqrt(i) * 3;
      const x = target.x + Math.cos(ang) * rad, z = target.z + Math.sin(ang) * rad;
      if (typeof onto === 'string' && !w.colliders.get(onto).containsXZ(x, z, -prop.footR)) continue;
      const g = w.groundAt(x, z, Infinity, { radius: prop.footR, ignore: ign });
      if (typeof onto === 'string' && g.by !== onto) continue;
      if (w.circleFree(x, z, prop.footR, g.y + 0.002, g.y + prop.shape.h, ign)) return { x, y: g.y, z, by: g.by ?? 'floor' };
    }
    return null;
  }

  _settleProp(p, silent = false) {
    const g = this.world.groundAt(p.state.x, p.state.z, p.state.y + 0.01, { radius: p.footR, ignore: new Set([p.id]) });
    if (Math.abs(p.state.y - g.y) > 0.005) { if (!silent) this.event('prop-snap', null, { prop: p.id }); }
    p.state.y = g.y; p.state.resting = true;
  }

  _fallProp(p) {
    const s = p.state, w = this.world;
    s.vy -= this.g * this.dt;
    const ny = s.y + s.vy * this.dt;
    const g = w.groundAt(s.x, s.z, s.y + 1e-3, { radius: p.footR, ignore: new Set([p.id]) });
    if (ny <= g.y) { s.y = g.y; s.vy = 0; s.resting = true; this.event('land', null, { prop: p.id, on: g.by ?? 'floor' }); }
    else s.y = ny;
  }

  _snapshot() {
    const w = this.world, f = {};
    f.bodies = {};
    for (const b of w.bodies.values()) {
      const s = b.state;
      f.bodies[b.id] = { x: r4(s.x), y: r4(s.y), z: r4(s.z), yaw: r4(s.yaw), mode: s.mode, phase: r4(s.phase || 0),
        seat: s.seat, seatSpot: s.seatSpot, blend: r4(s.blend || 0), duck: r4(s.duck || 0), held: { ...s.held } };
    }
    f.props = {};
    for (const p of w.props.values()) {
      const s = p.state;
      f.props[p.id] = { x: r4(s.x), y: r4(s.y), z: r4(s.z), yaw: r4(s.yaw), heldBy: s.heldBy, hand: s.hand, resting: s.resting };
    }
    return f;
  }
}

function pathLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return L; }

/** Запечена доріжка: кадр → стан усіх тіл і предметів. */
export class Track {
  constructor(fps = 30) { this.fps = fps; this.frames = []; this.events = []; }
  push(f) { this.frames.push(f); }
  get length() { return this.frames.length; }
  frame(i) { return this.frames[Math.max(0, Math.min(this.frames.length - 1, i))]; }
  /** Виставити стан світу на кадр i (для рендеру чи перевірки). */
  apply(world, i) {
    const f = this.frame(i);
    for (const [id, st] of Object.entries(f.bodies)) { const b = world.bodies.get(id); if (b) Object.assign(b.state, structuredClone(st)); }
    for (const [id, st] of Object.entries(f.props)) { const p = world.props.get(id); if (p) Object.assign(p.state, structuredClone(st)); }
    return f;
  }
  toJSON() { return { fps: this.fps, frames: this.frames, events: this.events }; }
  static fromJSON(j) { const t = new Track(j.fps); t.frames = j.frames; t.events = j.events ?? []; return t; }
}
