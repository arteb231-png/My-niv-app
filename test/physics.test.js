import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BoxCollider, CylinderCollider, PhysicsWorld, Prop, CharacterBody, Simulation, Track,
  makeRoom, makeTable, makeChair, makeBench, makeBeam, makeBlock, makeWall, makePost, makeOverlay,
  checkFrame, checkTrack, summarize, bodyPose, planPath, SEAT_SINK,
} from '../style/physics/index.js';

const A = (issues) => issues.filter((i) => i.level === 'A');
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

/** Кімната 6×5 м з дверима, стіл, стілець, лава, балка. */
function livingRoom() {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ minX: -3, maxX: 3, minZ: -2.5, maxZ: 2.5, ceiling: 2.6, door: { side: 'e', at: 0, width: 1.0 } });
  w.add(colliders).addRoom(room);
  w.add(makeTable({ id: 'table', x: 0, z: 0, w: 1.4, d: 0.8 }));
  w.add(makeChair({ id: 'chair', x: -1.8, z: -1.6, yaw: 0 }));
  w.add(makeBench({ id: 'bench', x: 0.5, z: 2.0, yaw: Math.PI }));
  return w;
}

test('коробка: виштовхування кола, зокрема повернутої', () => {
  const b = new BoxCollider({ center: { x: 0, y: 0.5, z: 0 }, half: { x: 1, y: 0.5, z: 0.5 } });
  const p = b.penetrateCircle(1.2, 0, 0.3);
  assert.ok(p && near(p.depth, 0.1, 1e-9) && near(p.nx, 1) && near(p.nz, 0));
  assert.equal(b.penetrateCircle(1.31, 0, 0.3), null);
  const inside = b.penetrateCircle(0.9, 0, 0.3); // центр усередині → через найближчу грань
  assert.ok(near(inside.depth, 0.4, 1e-9) && near(inside.nx, 1));
  const r = new BoxCollider({ center: { x: 0, y: 0.5, z: 0 }, half: { x: 1, y: 0.5, z: 0.1 }, yaw: Math.PI / 2 });
  // повернута на 90°: довга сторона вздовж Z
  assert.ok(r.containsXZ(0, 0.9) && !r.containsXZ(0.9, 0));
  assert.ok(near(r.signedDistance({ x: 0, y: 0.5, z: 1.5 }), 0.5, 1e-9));
});

test('стіна: навіть катапульта 25 м/с не пролітає крізь тонку стіну (§9.4)', () => {
  const w = new PhysicsWorld();
  w.add(makeWall({ id: 'wall', x0: 2, z0: -3, x1: 2, z1: 3, thickness: 0.05 }));
  const hero = w.addBody(new CharacterBody({ id: 'hero', x: 0, z: 0 }));
  for (let i = 0; i < 10; i++) w.moveBody(hero, 25 / 30, 0);
  assert.ok(hero.state.x <= 2 - 0.025 - hero.p.radius + 1e-4, `x=${hero.state.x}`);
  assert.equal(A(checkFrame(w)).length, 0);
});

test('ковзання вздовж стіни під кутом', () => {
  const w = new PhysicsWorld();
  w.add(makeWall({ id: 'wall', x0: 1, z0: -5, x1: 1, z1: 5 }));
  const hero = w.addBody(new CharacterBody({ id: 'hero', x: 0, z: 0 }));
  w.moveBody(hero, 2, 2);
  assert.ok(hero.state.z > 1.9, 'ковзає вздовж стіни');
  assert.ok(hero.state.x < 1 - 0.06 - hero.p.radius + 1e-3);
});

test('обхід столу: персонаж іде на інший бік, не крізь стіл, 0 сторожів A', () => {
  const w = livingRoom();
  w.addBody(new CharacterBody({ id: 'hero', x: 0, z: -1.6 }));
  const sim = new Simulation(w).walk('hero', { x: 0, z: 1.2 });
  const track = sim.bake(150);
  const res = checkTrack(w, track);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  const last = track.frame(149).bodies.hero;
  assert.ok(Math.hypot(last.x - 0, last.z - 1.2) < 0.05, JSON.stringify(last));
  assert.equal(last.mode, 'stand');
  // жоден кадр не в межах стільниці
  const top = w.colliders.get('table.top');
  for (const f of track.frames) assert.equal(top.penetrateCircle(f.bodies.hero.x, f.bodies.hero.z, 0.28 - 0.006), null);
});

test('планувальник повертає шлях навколо перешкоди', () => {
  const w = livingRoom();
  const hero = w.addBody(new CharacterBody({ id: 'hero', x: 0, z: -1.6 }));
  const { path, reached } = planPath(w, hero, { x: 0, z: -1.6 }, { x: 0, z: 1.2 });
  assert.ok(reached && path.length >= 3);
});

test('сідає на стілець: таз на подушці (−1,5 см), стегна й гомілки, підборіддя вище спинки (А.9, §9.4–9.5)', () => {
  const w = livingRoom();
  w.addBody(new CharacterBody({ id: 'hero', x: 1.5, z: -1.5 }));
  const sim = new Simulation(w).sit('hero', 'chair.seat');
  const track = sim.bake(200);
  const res = checkTrack(w, track);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  track.apply(w, 199);
  const hero = w.bodies.get('hero'), seat = w.colliders.get('chair.seat');
  assert.equal(hero.state.mode, 'sit');
  const pose = bodyPose(hero, hero.state, seat);
  assert.ok(near(pose.pelvis.y, seat.yMax - SEAT_SINK, 1e-3));
  assert.ok(near(pose.shin[1].y, 0, 1e-9), 'гомілки до підлоги');
  assert.ok(pose.chin.y > 0.85, `підборіддя ${pose.chin.y} вище спинки`);
  assert.ok(track.events.some((e) => e.type === 'sit'));
});

test('сторож: спинка вище підборіддя → A furniture-chin (§9.5)', () => {
  const w = new PhysicsWorld();
  w.add(makeChair({ id: 'throne', x: 0, z: 0, backH: 1.6 }));
  w.addBody(new CharacterBody({ id: 'hero', x: 0, z: 1.2 }));
  const track = new Simulation(w).sit('hero', 'throne.seat').bake(120);
  track.apply(w, 119);
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'furniture-chin'));
});

test('сторожі: «сидить на повітрі», «висить над підлогою», «стопа в підлозі»', () => {
  const w = new PhysicsWorld();
  const a = w.addBody(new CharacterBody({ id: 'a', x: 0, z: 0 }));
  a.state.mode = 'sit';
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'seat' && /повітрі/.test(i.msg)));
  a.state.mode = 'stand'; a.state.y = 0.3;
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'feet'));
  a.state.y = -0.1;
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'feet' && /у підлозі/.test(i.msg)));
  a.state.y = 0.1;
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'feet' && /висить/.test(i.msg)));
  a.state.y = 0;
  assert.equal(A(checkFrame(w)).length, 0);
});

test('ходьба: у кожному кадрі хоча б одна стопа на землі (§9.4, §11.8)', () => {
  const w = new PhysicsWorld();
  w.addBody(new CharacterBody({ id: 'hero', x: 0, z: 0 }));
  const track = new Simulation(w).walk('hero', { x: 6, z: 0 }).bake(150);
  const hero = w.bodies.get('hero');
  for (let f = 0; f < track.length; f++) {
    track.apply(w, f);
    const pose = bodyPose(hero);
    assert.ok(Math.min(...pose.feet.map((p) => p.y)) <= 0.02, `кадр ${f}`);
  }
  assert.equal(checkTrack(w, track).A, 0);
});

test('двоє йдуть назустріч у коридорі — не проходять одне крізь одного', () => {
  const w = new PhysicsWorld();
  w.add(makeWall({ id: 'n', x0: -6, z0: -0.75, x1: 6, z1: -0.75 }), makeWall({ id: 's', x0: -6, z0: 0.75, x1: 6, z1: 0.75 }));
  w.addBody(new CharacterBody({ id: 'a', x: -4, z: 0.05 }));
  w.addBody(new CharacterBody({ id: 'b', x: 4, z: -0.05 }));
  const sim = new Simulation(w).walk('a', { x: 4, z: 0 }).walk('b', { x: -4, z: 0 });
  const track = sim.bake(240);
  const res = checkTrack(w, track);
  const pen = res.issues.filter((i) => i.level === 'A' && i.guard === 'penetration');
  assert.equal(pen.length, 0, summarize(pen).join('\n'));
});

test('бере склянку зі столу, несе через двері й ставить на інший стіл (§9.4 «тримає У руці»)', () => {
  const w = livingRoom();
  w.add(makeTable({ id: 'side', x: 5, z: 0, w: 0.8, d: 0.6 }));
  const cup = w.addProp(new Prop({ id: 'cup', x: 0.3, y: 0.74, z: -0.1, shape: { kind: 'cylinder', r: 0.04, h: 0.11 } }));
  w.addBody(new CharacterBody({ id: 'hero', x: -2.4, z: -0.3 }));
  const sim = new Simulation(w).grab('hero', 'cup').place('hero', 'cup', 'side.top', { start: 10 });
  const track = sim.bake(330);
  const res = checkTrack(w, track);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  const types = track.events.map((e) => e.type);
  assert.ok(types.includes('grab') && types.includes('place'), types.join(','));
  track.apply(w, 329);
  const side = w.colliders.get('side.top');
  assert.ok(near(cup.state.y, side.yMax, 1e-4) && side.containsXZ(cup.state.x, cup.state.z), JSON.stringify(cup.state));
  // у руці предмет рухався разом із кистю
  const hero = w.bodies.get('hero');
  const mid = track.frames.findIndex((f) => f.props.cup.heldBy === 'hero');
  track.apply(w, mid + 20);
  const hp = bodyPose(hero).hands.right;
  assert.ok(Math.hypot(cup.state.x - hp.x, cup.state.z - hp.z) < 1e-3);
});

test('велика коробка в руках не проходить крізь стіну', () => {
  const w = new PhysicsWorld();
  w.add(makeWall({ id: 'wall', x0: 3, z0: -3, x1: 3, z1: 3 }));
  w.addProp(new Prop({ id: 'crate', x: 0, z: 0.7, shape: { kind: 'box', w: 0.5, d: 0.5, h: 0.4 } }));
  w.addBody(new CharacterBody({ id: 'hero', x: 0, z: 0 }));
  const track = new Simulation(w).grab('hero', 'crate').walk('hero', { x: 5, z: 0.0 }).bake(200);
  const res = checkTrack(w, track);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  track.apply(w, 199);
  const crate = w.props.get('crate');
  assert.ok(crate.state.x + 0.36 < 3, `коробка зупинилася перед стіною: x=${crate.state.x}`);
});

test('низька балка: високий упирається головою (подія bump-head), низенький проходить', () => {
  const mk = (sc) => {
    const w = new PhysicsWorld();
    w.add(makeBeam({ id: 'beam', x: 2, z: 0, w: 0.3, d: 4, bottom: 1.4, yaw: 0 }));
    w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0, sc }));
    // гег: іде навпростець, не дивлячись угору
    const t = new Simulation(w).walk('h', { x: 4, z: 0 }, { direct: true }).bake(150);
    return { w, t };
  };
  const tall = mk(1);
  assert.ok(tall.t.frame(149).bodies.h.x < 2, 'не пройшов крізь балку');
  assert.ok(tall.t.events.some((e) => e.type === 'bump-head' || e.type === 'stuck'));
  assert.equal(checkTrack(tall.w, tall.t).A, 0);
  const small = mk(0.7);
  assert.ok(small.t.frame(149).bodies.h.x > 3.9, 'низенький пройшов під балкою');
});

test('сходинка: на низьке стає, у високе впирається; м\'яч не проходить крізь ноги', () => {
  const w = new PhysicsWorld();
  w.add(makeBlock({ id: 'step', x: 2, z: 0, w: 1, d: 2, h: 0.15, walkable: true }));
  w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  const t = new Simulation(w).walk('h', { x: 2, z: 0 }).bake(90);
  assert.ok(near(t.frame(89).bodies.h.y, 0.15, 1e-6));
  assert.equal(checkTrack(w, t).A, 0);
  const w2 = new PhysicsWorld();
  w2.addProp(new Prop({ id: 'ball', x: 1.5, z: 0, shape: { kind: 'cylinder', r: 0.1, h: 0.2 } }));
  w2.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  const t2 = new Simulation(w2).walk('h', { x: 3, z: 0 }).bake(120);
  assert.equal(checkTrack(w2, t2).A, 0, summarize(checkTrack(w2, t2).issues).join('\n'));
});

test('стрибок: обидві стопи в повітрі дозволені, приземлення дає подію land (пил, звук)', () => {
  const w = new PhysicsWorld();
  w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  const t = new Simulation(w).jump('h', { height: 0.4, forward: 0.5 }).bake(60);
  assert.ok(Math.max(...t.frames.map((f) => f.bodies.h.y)) > 0.35);
  assert.ok(t.events.some((e) => e.type === 'land'));
  assert.equal(checkTrack(w, t).A, 0);
});

test('лава на трьох: троє сідають поруч без перетину', () => {
  const w = livingRoom();
  for (const [id, x] of [['a', -2], ['b', 0.4], ['c', 2.2]]) w.addBody(new CharacterBody({ id, x, z: 0.9 + (id === 'b' ? 0.3 : 0) }));
  const sim = new Simulation(w).sit('a', 'bench.seat').sit('b', 'bench.seat', { start: 25 }).sit('c', 'bench.seat', { start: 50 });
  const t = sim.bake(320);
  const res = checkTrack(w, t);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  const f = t.frame(319).bodies;
  assert.deepEqual(['a', 'b', 'c'].map((k) => f[k].mode), ['sit', 'sit', 'sit']);
  assert.equal(new Set(['a', 'b', 'c'].map((k) => f[k].seatSpot)).size, 3);
});

test('встає з сидіння й іде далі', () => {
  const w = livingRoom();
  w.addBody(new CharacterBody({ id: 'h', x: -1.8, z: -0.6 }));
  const t = new Simulation(w).sit('h', 'chair.seat').stand('h', { start: 90 }).walk('h', { x: 2, z: 1 }, { start: 110 }).bake(260);
  const res = checkTrack(w, t);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  assert.equal(t.frame(259).bodies.h.mode, 'stand');
  assert.ok(Math.hypot(t.frame(259).bodies.h.x - 2, t.frame(259).bodies.h.z - 1) < 0.05);
});

test('камера: у столі / біля людини / під стелею (§13.10)', () => {
  const w = livingRoom();
  w.addBody(new CharacterBody({ id: 'h', x: 1.5, z: -1.5 }));
  const g = (camera, prevCamera) => checkFrame(w, { camera, prevCamera }).filter((i) => i.guard === 'camera-geometry');
  assert.equal(g({ x: 0, y: 0.7, z: 0 })[0]?.level, 'A');            // у стільниці
  assert.equal(g({ x: 1.5, y: 1.6, z: -1.35 })[0]?.level, 'A');      // у голові персонажа
  assert.equal(g({ x: -1, y: 2.5, z: 1 })[0]?.level, 'A');           // вище «стеля − 0,15»
  assert.equal(g({ x: -1, y: 2.42, z: 1 })[0]?.level, 'B');          // між −0,2 і −0,15
  assert.equal(g({ x: -1, y: 1.6, z: 1 }).length, 0);
  // кадр чистий, але дуга переходу пройшла крізь стіл
  assert.equal(g({ x: 0, y: 0.72, z: 1.5 }).length, 0);
  assert.equal(g({ x: 0, y: 0.72, z: 1.5 }, { x: 0, y: 0.72, z: -1.5 })[0]?.level, 'A');
});

test('предмет: висить над столом → A; стоїть на столі → чисто; у стільниці → A', () => {
  const w = livingRoom();
  const cup = w.addProp(new Prop({ id: 'cup', x: 0.2, y: 0.80, z: 0, shape: { kind: 'cylinder', r: 0.04, h: 0.1 } }));
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'prop-floating'));
  cup.state.y = 0.74;
  assert.equal(A(checkFrame(w)).length, 0);
  cup.state.y = 0.68;
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'penetration' && i.who === 'cup'));
});

test('килим ≥ 6 см: стопи на килимі, а не в ньому; нижче 6 см — помилка (§4.11)', () => {
  assert.throws(() => makeOverlay({ x: 0, z: 0, w: 2, d: 2, y: 0.01 }));
  const w = new PhysicsWorld();
  w.add(makeOverlay({ id: 'rug', x: 2, z: 0, w: 2, d: 2 }));
  w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  const t = new Simulation(w).walk('h', { x: 2, z: 0 }).bake(90);
  assert.ok(near(t.frame(89).bodies.h.y, 0.06, 1e-6));
  assert.equal(checkTrack(w, t).A, 0);
});

test('голова в стелі тісного інтер\'єру → A; масштаб 0,65 — чисто (§9.6)', () => {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ minX: -2, maxX: 2, minZ: -1, maxZ: 1, ceiling: 1.75 });
  w.add(colliders).addRoom(room);
  const h = w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  assert.ok(A(checkFrame(w)).some((i) => i.guard === 'head-ceiling'));
  h.setScale(0.65);
  assert.equal(A(checkFrame(w)).length, 0);
});

test('детермінізм і кадри не по порядку: та сама доріжка; JSON туди-назад', () => {
  const run = () => {
    const w = livingRoom();
    w.addProp(new Prop({ id: 'cup', x: 0.3, y: 0.74, z: -0.1, shape: { kind: 'cylinder', r: 0.04, h: 0.11 } }));
    w.addBody(new CharacterBody({ id: 'a', x: -2, z: -1.8 }));
    w.addBody(new CharacterBody({ id: 'b', x: 2, z: 1.2 }));
    const t = new Simulation(w).grab('a', 'cup').sit('b', 'chair.seat').bake(200);
    return { w, t };
  };
  const r1 = run(), r2 = run();
  assert.equal(JSON.stringify(r1.t), JSON.stringify(r2.t));
  const w3 = PhysicsWorld.fromJSON(JSON.parse(JSON.stringify(r1.w)));
  const t3 = Track.fromJSON(JSON.parse(JSON.stringify(r1.t)));
  for (const f of [150, 3, 199, 77]) {
    t3.apply(w3, f); r1.t.apply(r1.w, f);
    assert.deepEqual(checkFrame(w3, { frame: f }), checkFrame(r1.w, { frame: f }));
    assert.deepEqual(w3.bodies.get('a').state.x, r1.w.bodies.get('a').state.x);
  }
});

test('стартова розстановка в предметі: сим. виштовхує й пише подію start-overlap', () => {
  const w = livingRoom();
  w.addBody(new CharacterBody({ id: 'h', x: 0.1, z: 0.1 })); // усередині столу
  const t = new Simulation(w).bake(2);
  assert.ok(t.events.some((e) => e.type === 'start-overlap'));
  assert.equal(checkTrack(w, t).A, 0);
});

test('стовпи надворі: проходить між ліхтарями без зіткнень', () => {
  const w = new PhysicsWorld();
  for (let i = 0; i < 6; i++) w.add(makePost({ id: `p${i}`, x: 1 + i * 0.9, z: (i % 2) * 0.4 - 0.2, radius: 0.1 }));
  w.add(new CylinderCollider({ id: 'tree', x: 3, z: 1.2, radius: 0.3, yMin: 0, yMax: 4 }));
  w.addBody(new CharacterBody({ id: 'h', x: 0, z: 0 }));
  const t = new Simulation(w).walk('h', { x: 7, z: 0 }).bake(200);
  assert.equal(checkTrack(w, t).A, 0);
  assert.ok(t.frame(199).bodies.h.x > 6.9);
});

test('стілець присунуто до столу: підходить збоку і сідає, нічого не перетинає', () => {
  const w = new PhysicsWorld();
  w.add(makeTable({ id: 'table', x: 0, z: 0, w: 1.0, d: 0.7 }));
  w.add(makeChair({ id: 'ch', x: 0, z: -0.85, yaw: 0 })); // обличчям до столу, спереду — стільниця
  w.addBody(new CharacterBody({ id: 'h', x: -1.5, z: -1.2 }));
  const t = new Simulation(w).sit('h', 'ch.seat').bake(150);
  const res = checkTrack(w, t);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
  assert.equal(t.frame(149).bodies.h.mode, 'sit');
});

test('низькі двері: високий без duck б\'ється, з duck проходить і випрямляється за дверима', () => {
  const mk = (duck) => {
    const w = new PhysicsWorld();
    const { colliders, room } = makeRoom({ minX: -3, maxX: 0, minZ: -2, maxZ: 2, ceiling: 2.6, door: { side: 'e', at: 0, width: 0.9, height: 1.75 } });
    w.add(colliders).addRoom(room);
    w.addBody(new CharacterBody({ id: 'u', x: 2, z: 0, sc: 1.1 }));
    const t = new Simulation(w).walk('u', { x: -1.5, z: 0 }, { duck, direct: !duck }).bake(150);
    return { w, t };
  };
  const a = mk(false);
  assert.ok(a.t.frame(149).bodies.u.x > 0, 'без пригинання не пройшов');
  assert.ok(a.t.events.some((e) => e.type === 'bump-head'));
  const b = mk(true);
  const last = b.t.frame(149).bodies.u;
  assert.ok(last.x < -1.4, `пройшов: x=${last.x}`);
  assert.equal(last.duck, 0, 'випрямився всередині');
  assert.equal(checkTrack(b.w, b.t).A, 0, summarize(checkTrack(b.w, b.t).issues).join('\n'));
});

test('сидячи на лаві: seated() з першого кадру, взяти чашку й поставити — не встаючи і не крізь лаву', () => {
  const w = new PhysicsWorld();
  w.add(makeTable({ id: 'table', x: 0, z: 0, w: 1.2, d: 0.7 }));
  w.add(makeBench({ id: 'bench', x: 0, z: -0.62, yaw: 0, width: 1.3, places: 2, backH: 0.78 }));
  w.addProp(new Prop({ id: 'cup', x: 0.3, y: 0.74, z: -0.15, shape: { kind: 'cylinder', r: 0.04, h: 0.09 } }));
  w.addBody(new CharacterBody({ id: 'g', x: 0, z: 0, sc: 0.9 }));
  const t = new Simulation(w).seated('g', 'bench.seat', { spot: 1 })
    .grab('g', 'cup', { start: 5 }).place('g', 'cup', { x: 0.1, z: -0.1 }, { start: 40 }).bake(80);
  assert.equal(t.frame(0).bodies.g.mode, 'sit');
  assert.ok(t.events.some((e) => e.type === 'grab') && t.events.some((e) => e.type === 'place'), JSON.stringify(t.events));
  assert.ok([0, 20, 79].every((f) => t.frame(f).bodies.g.mode === 'sit'), 'не встає');
  const res = checkTrack(w, t);
  assert.equal(res.A, 0, summarize(res.issues).join('\n'));
});

test('довгий предмет у руці у вузькому прорізі: тіло не заходить у стіну', () => {
  const w = new PhysicsWorld();
  const { colliders, room } = makeRoom({ minX: -3, maxX: 0, minZ: -2, maxZ: 2, ceiling: 2.6, door: { side: 'e', at: 0.3, width: 0.9, height: 1.75 } });
  w.add(colliders).addRoom(room);
  w.add(makeBlock({ id: 'barrel', x: 1.2, z: -0.95, w: 0.5, d: 0.5, h: 0.8, walkable: true }));
  w.addProp(new Prop({ id: 'saw', x: 1.2, y: 0.8, z: -0.95, shape: { kind: 'box', w: 0.1, d: 0.6, h: 0.03 } }));
  w.addBody(new CharacterBody({ id: 'u', x: 1.9, z: -0.6, sc: 1.1 }));
  const t = new Simulation(w).grab('u', 'saw').walk('u', { x: -1.0, z: 0.4 }, { start: 30, duck: true, speed: 0.9 }).bake(200);
  const res = checkTrack(w, t);
  assert.equal(res.issues.filter((i) => i.level === 'A' && i.guard === 'penetration' && i.who === 'u').length, 0, summarize(res.issues).join('\n'));
});
