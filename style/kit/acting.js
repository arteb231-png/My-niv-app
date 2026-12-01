// STYLE3 [Р7] — гра персонажа: біти «причина → реакція» перетворюються на стан кадру.
// Емоція НІКОЛИ не перемикається сама по собі: спершу погляд на подразник, кліп, «підготовка» (стиск),
// новий вираз із розтягом і осіданням, потім утримання ≥ 0.45 с. Між бітами — автоматичне кліпання й дихання.
//
// const hero = makeActor('ghost', [
//   { t: 1.84, ex: 'boo', l: 'up', r: 'up', take: 'big' },
//   { t: 3.3, ex: 'confused', look: 'left', tilt: -6 },           // погляд «left» стартує на 0.15 с раніше
//   { t: 4.24, ex: 'squint', take: 'small' },
// ], { seed: 3, talk: [[27.36, 28.6]] });
// const s = hero.at(t);  → { ex, look, blink, tilt, l, r, leg, sit, pose, talk, sq, lean, key }
//
// Поля біта: t (с), ex, look ('cam'|'left'|'right'|'up'|'down'|'upleft'…|[x,y]), l, r, leg, sit, pose,
// tilt (°, голова), lean (°, усе тіло), take ('big'|'small'), lead (с; випередження погляду, 0.15 за замовч.).

const LOOK = { cam: [0, 0], left: [-0.032, 0], right: [0.032, 0], up: [0, -0.03], down: [0, 0.03], upleft: [-0.026, -0.022], upright: [0.026, -0.022], downleft: [-0.026, 0.024], downright: [0.026, 0.024] };
const EYES_OPEN_SAFE = new Set(['laugh', 'proud', 'sigh', 'squint', 'wink']);   // очі вже закриті/дужки — кліп не потрібен
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const lookVec = (v) => (Array.isArray(v) ? v : LOOK[v || 'cam']);

export function makeActor(name, beats, opts = {}) {
  const B = [...beats].sort((a, b) => a.t - b.t);
  // накопичений стан: кожен біт успадковує незазначені поля від попереднього
  const S = []; let cur = { ex: 'calm', look: 'cam', l: undefined, r: undefined, leg: undefined, sit: undefined, pose: undefined, tilt: 0, lean: 0 };
  for (const b of B) { cur = { ...cur, ...b }; S.push({ ...cur }); }
  // автоматичне кліпання: кожні 2.6–4.0 с, але не ближче 0.35 с до біта
  const r = rng(opts.seed ?? 1), autoBlinks = [];
  for (let t = 0.6 + r() * 1.5; t < (opts.dur ?? 120); t += 2.6 + r() * 1.4) if (!B.some((b) => Math.abs(b.t - t) < 0.35)) autoBlinks.push(t);
  const talk = opts.talk || [];

  function idx(t) { let i = -1; for (let k = 0; k < S.length; k++) if (S[k].t <= t) i = k; return i; }
  function at(t) {
    const i = idx(t), now = i >= 0 ? S[i] : { ...cur, ...S[0], t: -1 }, prev = i > 0 ? S[i - 1] : now, next = S[i + 1];
    // 1) погляд веде: наступний погляд стартує раніше за біт (lead), переходить за 0.08 с
    let look = lookVec(now.look);
    if (next && next.look !== now.look) {
      const lead = next.lead ?? 0.15, u = clamp((t - (next.t - lead)) / 0.08, 0, 1);
      if (u > 0) { const a = look, b = lookVec(next.look); look = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
    }
    // 2) кліп на зміні виразу (2 кадри до/після) + автоматичний
    let blink = false;
    const exChange = (k) => k > 0 && S[k].ex !== S[k - 1].ex && !EYES_OPEN_SAFE.has(S[k].ex) && !EYES_OPEN_SAFE.has(S[k - 1].ex);
    if (next && exChange(i + 1) && t > next.t - 0.04) blink = true;
    if (i >= 0 && exChange(i) && t < now.t + 0.035) blink = true;
    if (autoBlinks.some((b) => t >= b && t < b + 0.07)) blink = true;
    // 3) «підготовка» → розтяг → осідання на бітах з take
    let sq = 1;
    const take = (b) => { if (!b || !b.take) return 1; const A = b.take === 'big' ? 0.07 : 0.03, d = t - b.t;
      if (d < -0.12 || d > 0.45) return 1;
      if (d < 0) return 1 - A * ease((d + 0.12) / 0.12);                       // стиск перед
      if (d < 0.09) return 1 - A + 2 * A * ease(d / 0.09);                        // розтяг
      return 1 + A * Math.exp(-(d - 0.09) * 9) * Math.cos((d - 0.09) * 22);     // осідання з відскоком
    };
    sq *= take(now) * take(next);
    // 4) нахил голови (текстура, крок 3°) і корпусу (плавно) — перехід 0.25 / 0.3 с
    const tw = (field, dur) => { const a = prev[field] ?? 0, b = now[field] ?? 0; if (i <= 0) return b; const u = ease(clamp((t - now.t) / dur, 0, 1)); return a + (b - a) * u; };
    const tilt = Math.round(tw('tilt', 0.25) / 3) * 3, lean = tw('lean', 0.3);
    // 5) дихання
    sq *= 1 + 0.012 * Math.sin((t / 3.2 + (opts.seed ?? 1) * 0.37) * Math.PI * 2);
    // 6) рот у ритм складів (≈ 8 складів/с, детерміновано)
    let tk = 0; for (const [a, b] of talk) if (t >= a && t < b) { const ph = Math.floor((t - a) / 0.11); tk = [1, 2, 0, 1, 1, 0, 2, 1][ph % 8]; }
    const lk = [Math.round(look[0] * 200) / 200, Math.round(look[1] * 200) / 200];
    const st = { ex: now.ex, look: lk, blink, tilt, l: now.l, r: now.r, leg: now.leg, sit: now.sit, pose: now.pose, talk: tk, sq, lean: (lean * Math.PI) / 180 };
    st.key = [st.ex, lk.join(':'), blink ? 1 : 0, tilt, st.l, st.r, st.leg, st.sit, st.pose, tk].join('|');
    return st;
  }
  /** перевірка гри: вирази, що тримаються менше minHold, і біти без причини (без look-зміни й без take на сильну емоцію) */
  function check(minHold = 0.45) {
    const warn = [];
    for (let k = 1; k < S.length; k++) {
      if (S[k].ex !== S[k - 1].ex) { let j = k + 1; while (j < S.length && S[j].ex === S[k].ex) j++; const hold = (S[j] ? S[j].t : Infinity) - S[k].t; if (hold < minHold) warn.push(`${name}: «${S[k].ex}» на ${S[k].t.toFixed(2)} с триває ${hold.toFixed(2)} с`); }
      if (['surprise', 'saucer', 'scared', 'boo', 'realize'].includes(S[k].ex) && S[k].ex !== S[k - 1].ex && !S[k].take) warn.push(`${name}: сильна емоція «${S[k].ex}» на ${S[k].t.toFixed(2)} с без take`);
    }
    return warn;
  }
  return { at, check, beats: S };
}
