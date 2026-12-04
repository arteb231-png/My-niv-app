const hero = makeCard('shopperHome'), heroOut = makeCard('shopper');

// ================= ГРА =================
const SITH = SOFA.seat / HM;
const HE = makeActor('shopperHome', [
  // холодний початок: третя ночі, лежить — очі по п'ять копійок
  { t: 0, ex: 'surprise', look: 'right', lean: 90, l: 'down', r: 'down' },
  { t: TM.badorvyi - 0.05, ex: 'saucer', look: 'cam', take: 'small' },
  // десять годин тому: після роботи, біля дивана
  { t: RW1, ex: 'tired', look: 'cam', lean: 0, l: 'hip', r: 'down' },
  { t: TM.tilky - 0.1, ex: 'sigh', look: 'cam' },
  { t: TM.prylazhe, ex: 'smile', look: 'right', lean: 90, l: 'down' },                         // приляже
  { t: TM.piat - 0.05, ex: 'wink', look: 'cam', take: 'small' },                               // «п'ять хвилин»
  { t: TM.telefon - 0.1, ex: 'hopeful', look: 'right', r: 'hold' },                           // телефон у руки
  { t: TM.odne - 0.05, ex: 'smile', look: 'right' },
  { t: TM.druhe - 0.05, ex: 'laugh', look: 'right' },
  { t: TM.tretie - 0.05, ex: 'tired', look: 'right' },
  { t: TM.padaie - 0.05, ex: 'surprise', look: 'right', take: 'small' },                       // падає
  { t: TM.oblychchia, ex: 'squint', look: 'cam', r: 'down' },
  { t: TM.zasynaie - 0.05, ex: 'sigh', look: 'cam' },                                          // засинає
  { t: TM.prokynuvsia - 0.08, ex: 'saucer', look: 'cam', lean: 0, sit: SITH, take: 'big' },  // прокинувся!
  { t: TM.temno - 0.05, ex: 'surprise', look: 'left' },
  { t: TM.hodynnyku - 0.1, ex: 'confused', look: 'up' },
  { t: TM.vosmu - 0.05, ex: 'saucer', look: 'cam', take: 'big' },                              // пів на восьму!
  { t: TM.prospav - 0.08, ex: 'pale', look: 'cam', sit: undefined, l: 'up', r: 'up', take: 'small' }, // проспав роботу!
  { t: TM.sorochka - 0.05, ex: 'scared', look: 'left', l: 'out', r: 'out', lean: 8 },
  { t: TM.shkarpetky - 0.05, ex: 'squint', look: 'down', l: 'down', r: 'down', lean: -14 },
  { t: TM.zubna - 0.05, ex: 'confused', look: 'cam', r: 'hold', l: 'hip', lean: 0 },
  // кільце: знову лежить, третя ночі, рахує овець
  { t: TM.rakhuie - 0.1, ex: 'surprise', look: 'right', lean: 90, l: 'down', r: 'down' },
  { t: TM.ovets + 0.2, ex: 'squint', look: 'right' },
  { t: TM.vivtsi - 0.05, ex: 'scared', look: 'cam', take: 'small' },                           // вівці рахують його
  { t: TM.yizhak - 0.1, ex: 'tired', look: 'cam' },
], { seed: 8, dur: DUR });
const HO = makeActor('shopper', [
  { t: 0, ex: 'proud', look: 'cam', l: 'down', r: 'up' },
  { t: TM.kliuchi - 0.05, ex: 'proud', look: 'cam', r: 'up', take: 'small' },                 // ключі!
  { t: TM.vikno - 0.1, ex: 'confused', look: 'right', r: 'down', l: 'down' },                 // а за вікном…
  { t: TM.vechir - 0.05, ex: 'surprise', look: 'right', take: 'small' },
  { t: TM.vechora - 0.05, ex: 'realize', look: 'cam', take: 'big' },                           // …вечора
  { t: TM.vecheriu - 0.1, ex: 'sad', look: 'down', tilt: -6 },                                 // вечерю проспав
  { t: TM.son - 0.05, ex: 'tired', look: 'cam', tilt: 0, l: 'out', r: 'out' },                 // сон — теж
], { seed: 5, dur: DUR });
console.log('[гра]', [HE, HO].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const WINP = V(1.25, 0, -1.55), DINP = V(1.25, 0, -0.45);
const heroPos = track([[0, LIE.x, LIE.y, LIE.z], [RW1, STAND.x, 0, STAND.z, 'cut'], [TM.prylazhe - 0.02, LIE.x, LIE.y, LIE.z, 'cut'], [TM.prokynuvsia - 0.08, SITF.x, 0, SITF.z, 'cut'],
  [TM.prospav - 0.08, 0.2, 0, -0.95, 'cut'], [TM.sorochka - 0.05, -0.9, 0, -1.1, 'cut'], [TM.shkarpetky - 0.05, 0.15, 0, -0.95, 'cut'], [TM.zubna - 0.05, SINK.x, 0, SINK.z, 'cut'], [TM.rakhuie - 0.1, LIE.x, LIE.y, LIE.z, 'cut']]);
const heroVis = (t) => !(t >= TM.kliuchi - 0.05 && t < TM.rakhuie - 0.1);
const outPos = track([[0, DOORH.x, 0, DOORH.z], [TM.vikno - 0.1, WINP.x, 0, WINP.z, 'cut'], [TM.vecheriu - 0.1, DINP.x, 0, DINP.z, 'cut']]);
