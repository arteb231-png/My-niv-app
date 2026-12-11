// Тіло персонажа: пропорції §8.1, ходьба §11.8, сидіння А.9, руки §9.4.
//
// Початок координат персонажа (origin) — точка між стопами на підлозі (стоячи).
// sc — масштаб (1 = звичайний, 0,6–0,7 — тісний інтер'єр, §9.6).
// H (висота голови) = 0,45·sc м; зріст ≈ 4H = 1,8·sc (без убору).
//
// Перевірка А.9: голова ≈ основа + 1,58·sc → тут 3,5H = 1,575·sc.
//
// Чому радіус 0,28·sc: картка персонажа (§8.2б) повертається до камери навколо Y.
// Найширша частина — голова 1,1H = 0,495·sc, тобто півширина 0,2475·sc + контур.
// Циліндр-колайдер радіусом ≥ півширини картки гарантує, що за будь-якого повороту
// до камери край картки не встромляється в стіну чи шафу («ребро в текстурі»).

export const SEAT_SINK = 0.015; // таз утоплений у подушку на 1,5 см (А.9)
export const SEATED_HIP = 0.86;
export const DUCK = 0.25; // пригинання: зріст зменшується до 75 % (прохід під низьким одвірком)
/** Поточна висота тіла з урахуванням пригинання. */
export const bodyHeight = (body, s = body.state) => body.p.height * (1 - DUCK * (s.duck || 0)); // низ тазу над основою сидячого, у sc (А.9: seatY = подушка − 0,86·sc)

export function proportions(sc = 1, hat = 0) {
  const H = 0.45 * sc;
  return {
    sc, H,
    height: 4 * H + hat,          // верх голови з убором
    headTop: 4 * H,
    headCenter: 3.5 * H,
    headR: 0.55 * H,              // півширина голови (1,1H / 2)
    chin: 3 * H,                  // підборіддя
    shoulder: 2.75 * H,
    hip: 2 * H,                   // низ тулуба стоячи (ноги ≈ 2H)
    torsoHalfDepth: 0.22 * H * 2, // для об'ємної фігури (§8.2а); для картки — близько 0
    radius: 0.28 * sc,            // колайдер тіла в XZ
    step: 0.22 * sc,              // вище цього — перешкода, нижче — сходинка
    footSpread: 0.09 * sc,        // півшироти між стопами
    footLift: 0.05 * sc,          // максимальний підйом ноги в кроці
    arm: 1.2 * H,
    reach: 0.28 * sc + 1.2 * H,   // дотягнутися до предмета від центру
    stride: 0.55 * sc,            // довжина кроку
  };
}

/** Напрям «вперед» для yaw (як у Three.js: обличчя в локальний +Z). */
export const forward = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
/** Праворуч від персонажа (локальна −X у Three, якщо дивиться в +Z, права рука на −X). */
export const rightOf = (yaw) => ({ x: -Math.cos(yaw), z: Math.sin(yaw) });

export class CharacterBody {
  constructor({ id, name = id, x = 0, z = 0, y = 0, yaw = 0, sc = 1, hat = 0, mass = 1 }) {
    this.type = 'character';
    this.id = id; this.name = name;
    this.p = proportions(sc, hat);
    this.mass = mass;
    this.state = { x, y, z, yaw, mode: 'stand', vy: 0, phase: 0, seat: null, seatSpot: 0, held: {}, blend: 0 };
  }
  get sc() { return this.p.sc; }
  get radius() { return this.p.radius; }
  setScale(sc) { const hat = this.p.height - this.p.headTop; this.p = proportions(sc, hat); }
}

/**
 * Поза тіла з його стану — чиста функція (детермінована, кадри можна рахувати не по порядку).
 * seatCol — колайдер сидіння (для mode 'sit'/'sitting').
 * groundFn(x, z, maxY) → y — опора під кожною стопою окремо (ноги-палички без колін
 * подовжуються): на краю сходинки одна стопа на сходинці, друга на підлозі.
 * Без groundFn стопи стоять на висоті основи.
 * Повертає світові точки частин: стопи, таз, підборіддя, голова, кисті, стегна/гомілки сидячого.
 */
export function bodyPose(body, state = body.state, seatCol = null, groundY = 0, groundFn = null) {
  const P = body.p, s = state;
  const f = forward(s.yaw), r = rightOf(s.yaw);
  const at = (dx, dy, dz) => ({ x: s.x + r.x * dx + f.x * dz, y: s.y + dy, z: s.z + r.z * dx + f.z * dz });
  const pose = { mode: s.mode, origin: { x: s.x, y: s.y, z: s.z }, yaw: s.yaw, radius: P.radius };

  if ((s.mode === 'sit' || s.mode === 'sitting') && seatCol) {
    // А.9: стегна — від середини подушки до переднього краю; гомілки — від краю до підлоги.
    const seat = seatCol.seat;
    const b = s.mode === 'sit' ? 1 : s.blend;
    const cushion = seat.top + (seatCol.center.y - seatCol.half.y); // верх подушки у світі
    const pelvisY = cushion - SEAT_SINK;
    const fw = forward(s.yaw);
    const edge = seat.depth / 2; // від центру подушки до переднього краю
    const kneeY = pelvisY + 0.02 * P.sc;
    const thighA = { x: s.x, y: kneeY, z: s.z };
    const thighB = { x: s.x + fw.x * edge, y: kneeY, z: s.z + fw.z * edge };
    const shinB = { x: thighB.x + fw.x * 0.04 * P.sc, y: groundY, z: thighB.z + fw.z * 0.04 * P.sc };
    pose.pelvis = { x: s.x, y: s.y + SEATED_HIP * P.sc, z: s.z };
    pose.seatedTarget = { pelvisY, groundY };
    pose.thigh = [thighA, thighB];
    pose.shin = [thighB, shinB];
    pose.feet = [
      { x: shinB.x + r.x * P.footSpread, y: b === 1 ? groundY : s.y, z: shinB.z + r.z * P.footSpread },
      { x: shinB.x - r.x * P.footSpread, y: b === 1 ? groundY : s.y, z: shinB.z - r.z * P.footSpread },
    ];
    pose.torso = { x: s.x, z: s.z, y0: s.y + SEATED_HIP * P.sc, y1: s.y + P.headTop, r: Math.max(0.12 * P.sc, P.torsoHalfDepth) };
  } else {
    // стоїть / іде / стрибає: дві пози ніг (§11.8), одна стопа завжди на землі (§9.4)
    const walking = s.mode === 'walk';
    const ph = s.phase || 0;
    const step = Math.sin(Math.PI * 2 * ph);
    const lift = walking ? P.footLift * Math.max(0, Math.sin(Math.PI * 2 * ph)) : 0;
    const lift2 = walking ? P.footLift * Math.max(0, -Math.sin(Math.PI * 2 * ph)) : 0;
    const sw = walking ? 0.5 * P.stride * 0.5 * step : 0;
    pose.feet = [
      at(P.footSpread, lift, sw),     // права
      at(-P.footSpread, lift2, -sw),  // ліва
    ];
    if (groundFn && s.mode !== 'air') {
      for (const [i, l] of [[0, lift], [1, lift2]]) {
        const g = groundFn(pose.feet[i].x, pose.feet[i].z, s.y + P.step);
        if (g >= s.y - P.step && g <= s.y + P.step) pose.feet[i].y = g + l;
      }
    }
    pose.torso = { x: s.x, z: s.z, y0: s.y + P.step, y1: s.y + bodyHeight(body, s), r: P.radius };
    pose.pelvis = at(0, P.hip, 0);
  }

  const base = pose.mode === 'sit' || pose.mode === 'sitting' ? pose.pelvis.y - SEATED_HIP * P.sc : s.y;
  pose.bodyLift = s.mode === 'walk' ? 0.04 * P.headTop * Math.abs(Math.sin(Math.PI * 2 * (s.phase || 0))) : 0; // підскок 3–5 % (§11.8)
  pose.tilt = s.mode === 'walk' ? (6 * Math.PI / 180) * Math.sin(Math.PI * 2 * (s.phase || 0)) : 0;               // нахил ±6°
  const dk = P.height - bodyHeight(body, s); // пригнувся: голова нижче на dk
  pose.duck = s.duck || 0;
  pose.chin = { x: s.x, y: base + P.chin - dk, z: s.z };
  pose.head = { x: s.x, y: base + P.headCenter + pose.bodyLift - dk, z: s.z, r: P.headR };
  pose.top = base + bodyHeight(body, s) + pose.bodyLift;
  const handY = base + P.shoulder - 0.45 * P.arm;
  const hold = (side) => (s.held && s.held[side] ? 1 : 0);
  pose.hands = {
    right: hold('right') ? at(0.16 * P.sc, (base - s.y) + P.shoulder - 0.25 * P.arm, P.radius + 0.06 * P.sc)
      : { ...at(P.radius * 0.95, 0, 0), y: handY },
    left: hold('left') ? at(-0.16 * P.sc, (base - s.y) + P.shoulder - 0.25 * P.arm, P.radius + 0.06 * P.sc)
      : { ...at(-P.radius * 0.95, 0, 0), y: handY },
  };
  return pose;
}
