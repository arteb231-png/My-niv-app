// Сторожі кадру (§23.2) для фізичного контакту. Працюють на КОЖНОМУ кадрі.
// Рівень A блокує здачу (§22.2): «предмет крізь предмет» — вада, помітна оком.
//
//   penetration     A  персонаж / предмет у твердому тілі, персонаж у персонажі (§9.4)
//   feet            A  стоячий не стопами на підлозі (> 2 см), у русі обидві стопи в повітрі (§9.4)
//   seat            A  сидить без сидіння, таз не на подушці, гомілки не дістають підлоги (§9.4, А.9)
//   furniture-chin  A  спинка чи ручка не нижче підборіддя сидячого (§9.5)
//   head-ceiling    A  голова в стелі тісного інтер'єру (§9.6)
//   held            A  предмет у руці відірвався від кисті (§9.4)
//   prop-floating   A  предмет висить над опорою (§7.2)
//   camera-geometry A  камера < 0,15 м від предмета чи людини; вище «стеля − 0,15 м» (§13.10)
//                   B  камера між «стеля − 0,2» і «стеля − 0,15»; камера < 0,15 м над землею

import { bodyPose, SEAT_SINK, SEATED_HIP } from './body.js';
import { yOverlap } from './colliders.js';

export const TOL = {
  pen: 0.005,      // 5 мм — допуск на числову похибку; помітне оком починається з ~1 см
  feet: 0.02,      // §9.4: стопи не далі 2 см від підлоги
  seat: 0.02,
  float: 0.02,
  hand: 0.03,
  cam: 0.15,       // §13.10
  camCeilA: 0.15,  // §23.2
  camCeilB: 0.2,   // §13.10
  head: 0.02,
};

const fmt = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

/** Перевірити поточний стан світу. camera: {x,y,z}; prevCamera — для дуги переходу між кадрами. */
export function checkFrame(world, { frame = 0, camera = null, prevCamera = null } = {}) {
  const out = [];
  const push = (level, guard, who, msg, extra = {}) => out.push({ frame, level, guard, who, msg, ...extra });
  const poses = new Map();

  for (const body of world.bodies.values()) {
    const s = body.state, P = body.p;
    const seatCol = s.seat ? world.colliders.get(s.seat) ?? null : null;
    const heldIds0 = new Set(Object.values(s.held ?? {}).filter(Boolean));
    const pose = bodyPose(body, s, seatCol, world.floorAt(s.x, s.z), (x, z, maxY) => world.groundAt(x, z, maxY, { ignore: heldIds0 }).y);
    poses.set(body.id, pose);
    const heldIds = new Set(Object.values(s.held ?? {}).filter(Boolean));

    // ── опора ──
    if (s.mode === 'stand' || s.mode === 'walk') {
      const hs = pose.feet.map((f) => f.y - world.groundAt(f.x, f.z, f.y + P.step, { ignore: heldIds }).y);
      const minH = Math.min(...hs);
      // основа тіла між опорами стоп: інакше ноги-палички «тягнуться» і ховають провал у підлогу
      const gs = pose.feet.map((f, i) => f.y - hs[i]);
      if (s.y < Math.min(...gs) - TOL.feet) push('A', 'feet', body.id, `тіло у підлозі на ${fmt(Math.min(...gs) - s.y)} м`);
      else if (s.y > Math.max(...gs) + TOL.feet && hs.every((h) => h <= TOL.feet)) push('A', 'feet', body.id, `тіло висить на ${fmt(s.y - Math.max(...gs))} м над опорою`);
      if (hs.some((h) => h < -TOL.feet)) push('A', 'feet', body.id, `стопа в підлозі на ${fmt(-Math.min(...hs))} м`);
      if (s.mode === 'stand' && hs.some((h) => h > TOL.feet)) push('A', 'feet', body.id, `стоїть не на підлозі: стопа на ${fmt(Math.max(...hs))} м над опорою`);
      if (s.mode === 'walk' && minH > TOL.feet) push('A', 'feet', body.id, `у русі обидві стопи в повітрі (${fmt(minH)} м), а це не стрибок`);
    }
    if (s.mode === 'sit') {
      if (!seatCol || !seatCol.seat) push('A', 'seat', body.id, 'сидить на повітрі: під ним немає сидіння');
      else {
        const target = seatCol.yMax - SEAT_SINK;
        const dy = pose.pelvis.y - target;
        if (Math.abs(dy) > TOL.seat) push('A', 'seat', body.id, `таз не на подушці: ${dy > 0 ? 'над' : 'під'} нею на ${fmt(Math.abs(dy))} м`);
        if (!seatCol.containsXZ(pose.pelvis.x, pose.pelvis.z, -0.02)) push('A', 'seat', body.id, 'таз поза подушкою сидіння');
        const g = world.groundAt(pose.shin[1].x, pose.shin[1].z, seatCol.yMax - 0.05).y;
        const shin = seatCol.yMax - g;
        if (shin > SEATED_HIP * P.sc + TOL.seat) push('A', 'seat', body.id, `гомілки не дістають підлоги: сидіння на ${fmt(shin)} м, ноги ${fmt(SEATED_HIP * P.sc)} м`);
        // §9.5: спинка й ручки нижче підборіддя
        for (const c of world.colliders.values()) {
          if (c.group !== seatCol.group || c === seatCol) continue;
          if (c.yMax >= pose.chin.y) push('A', 'furniture-chin', body.id, `${c.name}: верх ${fmt(c.yMax)} м ≥ підборіддя ${fmt(pose.chin.y)} м — меблі «проходять крізь обличчя» (§9.5)`, { with: c.id });
        }
      }
    }

    // ── проникнення тіла в тверде ──
    if (s.mode === 'sit' || s.mode === 'sitting') {
      const ignore = new Set(heldIds);
      if (seatCol) { if (s.mode === 'sitting') ignore.add(seatCol.group); else ignore.add(seatCol.id); }
      const t = pose.torso;
      penCylinder(world, t.x, t.z, t.r, t.y0 + 0.01, pose.top, ignore, -Infinity, (c, d) =>
        push('A', 'penetration', body.id, `тулуб у «${c.name}» на ${fmt(d)} м`, { with: c.id, depth: d }));
      if (s.mode === 'sit' && pose.thigh) {
        for (const [name, seg] of [['стегна', pose.thigh], ['гомілки', pose.shin]]) {
          const hit = segmentInSolid(world, seg[0], seg[1], ignore);
          if (hit) push('A', 'penetration', body.id, `${name} у «${hit.c.name}» на ${fmt(hit.d)} м`, { with: hit.c.id, depth: hit.d });
        }
      }
    } else {
      penCylinder(world, s.x, s.z, P.radius, s.y + 0.005, pose.top, heldIds, s.y + P.step, (c, d) =>
        push('A', 'penetration', body.id, `тіло в «${c.name}» на ${fmt(d)} м`, { with: c.id, depth: d }));
    }

    // ── голова в стелі ──
    const room = world.roomAt(s.x, s.z);
    if (room && pose.top > room.ceiling - TOL.head) push('A', 'head-ceiling', body.id, `голова ${fmt(pose.top)} м у стелі ${room.ceiling} м — зменшіть масштаб до 0,6–0,7 (§9.6)`);

    // ── предмети в руках ──
    for (const [hand, pid] of Object.entries(s.held ?? {})) {
      if (!pid) continue;
      const prop = world.props.get(pid);
      if (!prop) continue;
      const hp = pose.hands[hand];
      const gx = prop.state.x + prop.grip.x, gy = prop.state.y + prop.grip.y, gz = prop.state.z + prop.grip.z;
      const d = Math.hypot(gx - hp.x, gy - hp.y, gz - hp.z);
      if (d > TOL.hand) push('A', 'held', body.id, `«${prop.name}» відірвався від кисті на ${fmt(d)} м`, { with: pid });
      const pc = prop.collider();
      const ign = new Set([pid, ...heldIds]);
      if (seatCol) ign.add(seatCol.group);
      penCollider(world, pc, ign, (c, dd) => push('A', 'penetration', pid, `«${prop.name}» у руці ${body.id} проходить крізь «${c.name}» на ${fmt(dd)} м`, { with: c.id, depth: dd }));
    }
  }

  // ── персонаж у персонажі ──
  const list = [...world.bodies.values()];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], pa = poses.get(a.id), pb = poses.get(b.id);
    const ra = a.state.mode === 'sit' || a.state.mode === 'sitting' ? pa.torso.r : a.p.radius;
    const rb = b.state.mode === 'sit' || b.state.mode === 'sitting' ? pb.torso.r : b.p.radius;
    const ax = pa.torso.x, az = pa.torso.z, bx = pb.torso.x, bz = pb.torso.z;
    if (!yOverlap(Math.min(pa.torso.y0, a.state.y), pa.top, Math.min(pb.torso.y0, b.state.y), pb.top)) continue;
    const d = ra + rb - Math.hypot(ax - bx, az - bz);
    if (d > TOL.pen) push('A', 'penetration', a.id, `персонаж у персонажі ${b.id} на ${fmt(d)} м`, { with: b.id, depth: d });
  }

  // ── вільні предмети ──
  for (const prop of world.props.values()) {
    if (prop.state.heldBy) continue;
    const ign = new Set([prop.id]);
    const g = world.groundAt(prop.state.x, prop.state.z, prop.state.y + 0.01, { radius: prop.footR, ignore: ign });
    const h = prop.state.y - g.y;
    if (prop.state.resting !== false && h > TOL.float) push('A', 'prop-floating', prop.id, `«${prop.name}» висить на ${fmt(h)} м над опорою (§7.2)`);
    penCollider(world, prop.collider(), ign, (c, d) => push('A', 'penetration', prop.id, `«${prop.name}» у «${c.name}» на ${fmt(d)} м`, { with: c.id, depth: d }), true);
    for (const body of world.bodies.values()) {
      const pose = poses.get(body.id), t = pose.torso;
      const r = body.state.mode === 'sit' ? t.r : body.p.radius;
      const pen = prop.collider().penetrateCircle(t.x, t.z, r);
      if (pen && pen.depth > TOL.pen && yOverlap(prop.state.y, prop.state.y + prop.shape.h, t.y0, pose.top, TOL.pen))
        push('A', 'penetration', prop.id, `«${prop.name}» у персонажі ${body.id} на ${fmt(pen.depth)} м`, { with: body.id, depth: pen.depth });
    }
  }

  // ── камера (§13.10) ──
  if (camera) {
    const pts = [camera];
    if (prevCamera) for (const t of [0.25, 0.5, 0.75]) pts.push({ x: prevCamera.x + (camera.x - prevCamera.x) * t, y: prevCamera.y + (camera.y - prevCamera.y) * t, z: prevCamera.z + (camera.z - prevCamera.z) * t });
    let worstA = null, worstB = null;
    for (const p of pts) {
      const near = world.distanceToSolids(p);
      if (near.id === 'floor') {
        if (near.d < 0) worstA ??= `камера під підлогою`;
        else if (near.d < TOL.cam) worstB ??= `камера ${fmt(near.d)} м над землею`;
      } else if (near.d < TOL.cam) worstA ??= `камера за ${fmt(Math.max(0, near.d))} м від «${world.get(near.id)?.name ?? near.id}» (мінімум 0,15 м)${p === camera ? '' : ' — на дузі переходу'}`;
      const room = world.roomAt(p.x, p.z);
      if (room) {
        if (p.y > room.ceiling - TOL.camCeilA) worstA ??= `камера ${fmt(p.y)} м вище «стеля − 0,15» (${room.ceiling} м)`;
        else if (p.y > room.ceiling - TOL.camCeilB) worstB ??= `камера ${fmt(p.y)} м вище «стеля − 0,2»`;
      }
    }
    if (worstA) push('A', 'camera-geometry', 'camera', worstA);
    else if (worstB) push('B', 'camera-geometry', 'camera', worstB);
  }
  return out;
}

function penCylinder(world, x, z, r, y0, y1, ignore, stepTop, report) {
  for (const c of world.solids({ ignore })) {
    if (c.has('overlay')) continue;
    if (c.has('walkable') && c.yMax <= stepTop + 1e-6) continue;
    if (!yOverlap(y0, y1, c.yMin, c.yMax, TOL.pen)) continue;
    const pen = c.penetrateCircle(x, z, r);
    if (pen && pen.depth > TOL.pen) report(c, pen.depth);
  }
}

/** Колайдер предмета проти світу (і інших предметів). */
function penCollider(world, pc, ignore, report, onlyOnce = false) {
  const R = pc.kind === 'cylinder' ? pc.radius : Math.min(pc.half.x, pc.half.z);
  for (const c of world.solids({ ignore })) {
    if (c.has('overlay')) continue;
    if (!yOverlap(pc.yMin, pc.yMax, c.yMin, c.yMax, TOL.pen)) continue;
    // коло, вписане в предмет, + центр: консервативна оцінка для малого реквізиту
    const pen = c.penetrateCircle(pc.center.x, pc.center.z, R);
    if (pen && pen.depth > TOL.pen) { report(c, pen.depth); if (onlyOnce) return; }
  }
}

/** Відрізок (стегно, гомілка) у твердому тілі: точки через 2 см. */
function segmentInSolid(world, a, b, ignore) {
  const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.max(1, Math.ceil(L / 0.02));
  let worst = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + 0.01, z: a.z + (b.z - a.z) * t };
    for (const c of world.solids({ ignore })) {
      if (c.has('overlay')) continue;
      const d = -c.signedDistance(p);
      if (d > TOL.pen && (!worst || d > worst.d)) worst = { c, d };
    }
  }
  return worst;
}

/** Прогнати сторожі по всій доріжці. cameras — масив позицій камери по кадрах (необов'язково). */
export function checkTrack(world, track, { cameras = null } = {}) {
  const all = [];
  for (let f = 0; f < track.length; f++) {
    track.apply(world, f);
    all.push(...checkFrame(world, { frame: f, camera: cameras?.[f] ?? null, prevCamera: f > 0 ? cameras?.[f - 1] ?? null : null }));
  }
  return { issues: all, A: all.filter((i) => i.level === 'A').length, B: all.filter((i) => i.level === 'B').length };
}

/** Рядок журналу у форматі сторожів: grep -c 'GUARD A' (А.15). */
export function formatIssue(i) {
  return `GUARD ${i.level} f=${String(i.frame).padStart(4, '0')} ${i.guard} ${i.who}${i.with ? ' ↔ ' + i.with : ''}: ${i.msg}`;
}

/** Стиснути журнал: однакові вади на сусідніх кадрах — одним рядком з діапазоном. */
export function summarize(issues) {
  const runs = [];
  const key = (i) => `${i.level}|${i.guard}|${i.who}|${i.with ?? ''}`;
  const open = new Map();
  for (const i of issues) {
    const k = key(i), r = open.get(k);
    if (r && i.frame <= r.to + 1) { r.to = i.frame; r.count++; r.last = i; }
    else { const nr = { ...i, from: i.frame, to: i.frame, count: 1, last: i }; open.set(k, nr); runs.push(nr); }
  }
  return runs.map((r) => `GUARD ${r.level} f=${String(r.from).padStart(4, '0')}–${String(r.to).padStart(4, '0')} ${r.guard} ${r.who}${r.with ? ' ↔ ' + r.with : ''}: ${r.last.msg}`);
}
