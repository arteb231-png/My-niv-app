const hero = makeCard('shopper'), barista = makeCard('cashier'), promo = makeCard('guide');

// ================= ГРА =================
const SEAT = 0.48, SITC = SEAT / HM;
const HE = makeActor('shopper', [
  { t: 0, ex: 'calm', look: 'cam' },
  { t: 2.2, ex: 'smile', look: 'cam' },                                                     // вийшов з машини
  { t: TM.piat - 0.1, ex: 'proud', look: 'cam', r: 'up', take: 'small' },                 // «п'ять хвилин»
  { t: TM.parkovka - 0.1, ex: 'calm', look: 'right', r: 'down' },                         // читає табличку
  { t: TM.zapam - 0.1, ex: 'proud', look: 'cam', r: 'look', take: 'small' },              // постукав по скроні: запам'ятав
  { t: TM.mayzhe, ex: 'confused', look: 'up', r: 'down', tilt: -6 },                       // «майже»
  { t: TM.poshtomat, ex: 'hopeful', look: 'left', tilt: 0 },                              // іде до мапи
  { t: TM.mapa, ex: 'calm', look: 'left' },
  { t: TM.vy, ex: 'smile', look: 'left' },
  { t: TM.de, ex: 'confused', look: 'left', tilt: 6 },
  { t: TM.tut2, ex: 'surprise', look: 'left', take: 'small' },                            // «тут» — скрізь
  { t: TM.movchyt - 0.05, ex: 'confused', look: 'cam', l: 'open', r: 'open', tilt: -6 },  // мапа мовчить
  { t: TM.eskal, ex: 'proud', look: 'right', l: 'down', r: 'down', tilt: 0 },             // ескалатор угору
  { t: TM.eskal2, ex: 'confused', look: 'left' },                                          // і вниз
  { t: TM.znovu, ex: 'tired', look: 'cam', take: 'small', tilt: -6 },                      // знову фонтан
  { t: TM.fontan, ex: 'squint', look: 'left', tilt: 0 },
  { t: TM.vpiznaye - 0.05, ex: 'pale', look: 'left', take: 'small' },                     // риба впізнала
  { t: TM.zapakh - 0.1, ex: 'sigh', look: 'upleft', tilt: 6 },                             // нюхає
  { t: TM.zapakh + 0.45, ex: 'hopeful', look: 'left', take: 'small', tilt: 0 },
  { t: TM.odna - 0.05, ex: 'sly', look: 'cam', r: 'up', take: 'small' },                  // одна булочка
  { t: TM.strashno, ex: 'wink', look: 'cam', r: 'down' },
  { t: TM.bulochka2, ex: 'calm', look: 'left' },                                           // у черзі
  { t: TM.kava, ex: 'tired', look: 'left' },
  { t: TM.chergoyu, ex: 'tired', look: 'cam', tilt: -6, take: 'small' },
  { t: TM.rozprodazh - 0.05, ex: 'saucer', look: 'cam', l: 'up', r: 'up', take: 'big', tilt: 0 }, // РОЗПРОДАЖ!
  { t: TM.minus2, ex: 'realize', look: 'left', l: 'down', r: 'down', take: 'small' },
  { t: TM.sorochka - 0.1, ex: 'proud', look: 'cam', r: 'out' },                           // сорочка
  { t: TM.sorochka + 1.0, ex: 'confused', look: 'right', tilt: -6 },                      // не потрібна
  { t: TM.teper, ex: 'sly', look: 'cam', tilt: 0 },
  { t: TM.deshevshe - 0.05, ex: 'proud', look: 'cam', take: 'small', tilt: 6 },           // зате дешевше
  { t: TM.masazhne - 0.1, ex: 'hopeful', look: 'right', r: 'down', tilt: 0 },             // масажне крісло
  { t: TM.sprobuyte, ex: 'smile', look: 'right' },
  { t: TM.sprobuvav - 0.3, ex: 'sigh', look: 'cam', sit: SITC, l: 'down', r: 'down', tilt: 6 }, // сів — блаженство
  { t: TM.sorok, ex: 'tired', look: 'down', tilt: 10, take: 'small' },                     // спить
  { t: TM.prokynuvsya, ex: 'saucer', look: 'cam', take: 'big', tilt: 0 },                 // прокинувся!
  { t: TM.telefon, ex: 'calm', look: 'down', l: 'read', r: 'read' },
  { t: TM.telefon + 0.67, ex: 'pale', look: 'down', take: 'small' },                      // 2 %
  { t: TM.druzhyna - 0.05, ex: 'scared', look: 'cam', take: 'big' },                      // дружина
  { t: TM.devyat, ex: 'pale', look: 'down' },
  { t: TM.posylku2 - 0.1, ex: 'hopeful', look: 'right', sit: undefined, l: 'down', r: 'out', tilt: 0 }, // поштомат
  { t: TM.zabrav - 0.05, ex: 'proud', look: 'cam', l: 'hold', r: 'hold', take: 'small' }, // забрав!
  { t: TM.useredyni, ex: 'calm', look: 'down' },
  { t: TM.yizhakterka, ex: 'saucer', look: 'down', take: 'big' },                          // ще один їжак
  { t: TM.zamovl, ex: 'confused', look: 'cam', tilt: -6 },                                 // о третій ночі?
  { t: TM.tsoho, ex: 'pale', look: 'cam', tilt: 0 },                                        // не пам'ятає
  { t: TM.yizhak, ex: 'scared', look: 'down', take: 'small' },                             // їжак пам'ятає
  { t: TM.a, ex: 'calm', look: 'right' },                                                    // парковка −3
  { t: TM.zeleny, ex: 'confused', look: 'up', tilt: 6 },
  { t: TM.zdayetsya - 0.05, ex: 'wink', look: 'cam', tilt: -6, take: 'small' },          // «здається»
], { seed: 4, dur: DUR });
const PR = makeActor('guide', [
  { t: 0, ex: 'smile', look: 'left' },
  { t: TM.sprobuyte - 0.1, ex: 'laugh', look: 'left', r: 'open', take: 'small' },
  { t: TM.sprobuvav + 0.3, ex: 'smile', look: 'left', r: 'down' },
  { t: TM.sorok, ex: 'tired', look: 'left', tilt: -6 },                                     // чекає вже 40 хвилин
  { t: TM.prokynuvsya, ex: 'surprise', look: 'left', take: 'small', tilt: 0 },
], { seed: 6, dur: DUR, talk: [[TM.sprobuyte, TM.sprobuyte + 1.3]] });
const BA = makeActor('cashier', [{ t: 0, ex: 'smile', look: 'right' }, { t: TM.kava, ex: 'tired', look: 'cam' }], { seed: 8, dur: DUR });
console.log('[гра]', [HE, PR, BA].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
function walk(st, moving, t, step = 0.17) { if (!moving) return st; const k = Math.floor(t / step) % 2; return { ...st, leg: k ? 'walk1' : 'walk2', key: st.key + '|w' + k }; }

// ================= позиції =================
const P_CAR = V(PX + 2.0, 0, -1.4), P_SIGN = V(PX + 2.4, 0, 0.55);
const P_MAP = V(-1.3, 0, 1.75), P_FTN = V(1.5, 0, 1.75), P_SNIFF = V(-1.5, 0, -1.0), P_Q = V(-2.85, 0, -2.3), P_SALE = V(-1.3, 0, -2.25);
const P_KIOSK = V(1.55, 0, 2.0), P_CHAIR = V(2.2, 0, 1.215), P_LOCK = V(-0.55, SLAB, -3.15), P_END = V(PX + 2.3, 0, 0.5);
const ESC = { up: [17.36, 18.75, -1.3], dn: [18.85, 20.25, -2.1] };
const escY = (x) => clamp((x - 2.6) * 0.825, 0, SLAB);
const heroTrack = track([
  [0, P_CAR.x, 0, P_CAR.z], [2.3, P_CAR.x, 0, P_CAR.z], [3.5, P_SIGN.x, 0, P_SIGN.z], [10.6, P_SIGN.x, 0, P_SIGN.z],
  [10.68, 3.4, 0, 2.6, 'cut'], [12.9, P_MAP.x, 0, P_MAP.z], [17.0, P_MAP.x, 0, P_MAP.z],
  [20.3, P_FTN.x, 0, P_FTN.z, 'cut'], [24.1, P_FTN.x, 0, P_FTN.z],
  [24.15, P_SNIFF.x, 0, P_SNIFF.z, 'cut'], [26.3, P_SNIFF.x, 0, P_SNIFF.z], [27.6, P_Q.x, 0, P_Q.z], [30.7, P_Q.x, 0, P_Q.z],
  [30.72, P_SALE.x, 0, P_SALE.z, 'cut'], [37.15, P_SALE.x, 0, P_SALE.z],
  [37.18, P_KIOSK.x, 0, P_KIOSK.z, 'cut'], [TM.sprobuvav - 0.45, P_KIOSK.x, 0, P_KIOSK.z], [TM.sprobuvav - 0.1, P_CHAIR.x, 0, P_CHAIR.z], [47.25, P_CHAIR.x, 0, P_CHAIR.z],
  [47.28, P_LOCK.x, P_LOCK.y, P_LOCK.z, 'cut'], [56.35, P_LOCK.x, P_LOCK.y, P_LOCK.z],
  [56.38, PX - 1.0, 0, 2.6, 'cut'], [58.7, P_END.x, 0, P_END.z], [DUR, P_END.x, 0, P_END.z],
]);
function heroPos(t) {
  for (const [a, b, z] of [ESC.up, ESC.dn]) {
    const up = z === ESC.up[2], w0 = up ? 17.0 : 18.8, w1 = up ? 18.8 : 20.3;
    if (t >= w0 && t < w1) { const u = seg(t, a, b), x = up ? 2.2 + 4.8 * u : 7.0 - 4.8 * u; return V(x, escY(x), z); }
  }
  return heroTrack(t);
}
const heroWalking = (t) => (t > 2.3 && t < 3.5) || (t > 10.68 && t < 12.9) || (t > 26.3 && t < 27.6) || (t > 56.38 && t < 58.7);
const BARISTA = V(-5.7, 0, -3.78), PROMO = V(3.95, 0, 1.9);
