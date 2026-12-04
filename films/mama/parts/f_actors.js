const hero = makeCard('shopper'), mom = makeCard('mother');

// ================= ГРА =================
const SH = SEATH / HM;
const HE = makeActor('shopper', [
  // холодний початок: 21:00, у дверях, обвішаний сумками
  { t: 0, ex: 'tired', look: 'cam', l: 'down', r: 'down', lean: -4 },
  { t: TM.vykhodyt - 0.1, ex: 'pale', look: 'cam', take: 'small', lean: 3 },
  { t: TM.sumkamy - 0.1, ex: 'dizzy', look: 'cam', take: 'small', lean: -5 },
  // чотири години тому: заходить із ліками
  { t: RW1, ex: 'calm', look: 'right', l: 'down', r: 'down', lean: 0 },
  { t: TM.zanese - 0.05, ex: 'smile', look: 'cam' },
  { t: TM.khvylynku2 - 0.1, ex: 'proud', look: 'cam', r: 'up', take: 'small' },              // «на хвилинку»
  { t: TM.navit - 0.05, ex: 'wink', look: 'cam', r: 'hip' },                                  // навіть куртку не знімав
  { t: TM.sidai - 0.05, ex: 'surprise', look: 'right', r: 'down', take: 'small' },           // «Сідай, поїж»
  { t: 12.92, ex: 'proud', look: 'cam', sit: SH, l: 'down', r: 'open' },                       // «не голодний»
  { t: TM.borshch - 0.05, ex: 'surprise', look: 'down', r: 'down', take: 'small' },
  { t: TM.kotlety - 0.05, ex: 'saucer', look: 'down', take: 'big' },
  { t: TM.varenyky - 0.05, ex: 'dizzy', look: 'cam' },
  { t: TM.schud - 0.05, ex: 'sad', look: 'left', tilt: -6 },                                  // «Ти схуд»
  { t: TM.potim, ex: 'tired', look: 'cam', tilt: 0, r: 'hold' },
  { t: TM.pyrih - 0.05, ex: 'hopeful', look: 'down' },
  { t: TM.novyny, ex: 'calm', look: 'left', r: 'down' },
  { t: TM.zhenyvsia, ex: 'surprise', look: 'left', take: 'small' },
  { t: TM.rozluch, ex: 'confused', look: 'left' },
  { t: TM.kozu - 0.05, ex: 'saucer', look: 'cam', take: 'big' },                             // коза!
  { t: TM.hlian - 0.12, ex: 'confused', look: 'right', sit: undefined, l: 'down', r: 'down' }, // телевізор
  { t: TM.vymknenyi - 0.05, ex: 'sly', look: 'cam', r: 'out' },
  { t: TM.rozetky + 0.2, ex: 'proud', look: 'cam', r: 'up', take: 'small' },
  { t: TM.nu - 0.12, ex: 'tired', look: 'up', l: 'up', r: 'up' },                             // антресоль
  { t: TM.banky - 0.05, ex: 'saucer', look: 'up', take: 'big' },
  { t: TM.mama - 0.12, ex: 'smile', look: 'left', sit: SH, l: 'down', r: 'down' },             // мама сміється
  { t: TM.davno - 0.05, ex: 'hopeful', look: 'left', tilt: -6 },
  { t: TM.zastibaie - 0.1, ex: 'calm', look: 'down', sit: undefined, l: 'hold', r: 'hold', tilt: 0 },   // застібає куртку
  { t: TM.bilia - 0.05, ex: 'surprise', look: 'right', l: 'down', r: 'down', take: 'small' },
  { t: TM.sumky + 0.2, ex: 'pale', look: 'right' },
  { t: TM.ohirky - 0.05, ex: 'saucer', look: 'right', take: 'big' },
  { t: TM.kotlety2 + 0.1, ex: 'dizzy', look: 'cam' },
  { t: TM.zakhod - 0.05, ex: 'smile', look: 'right' },                                         // «Заходь частіше»
  { t: TM.obitsiaie - 0.12, ex: 'proud', look: 'cam', lean: -4, take: 'small' },               // обіцяє — з сумками
  { t: TM.yizhak, ex: 'laugh', look: 'down' },
  { t: TM.peredala + 0.5, ex: 'tired', look: 'cam', lean: -6 },
], { seed: 6, dur: DUR });
const MO = makeActor('mother', [
  { t: 0, ex: 'smile', look: 'left', l: 'up', r: 'hold' },
  { t: TM.sumkamy - 0.1, ex: 'laugh', look: 'left', take: 'small' },
  { t: RW1, ex: 'hopeful', look: 'left', l: 'open', r: 'down' },
  { t: TM.sidai - 0.05, ex: 'smile', look: 'left', l: 'out', r: 'hip' },                       // «Сідай, поїж»
  { t: 12.92, ex: 'proud', look: 'right', l: 'hip', r: 'down' },
  { t: TM.schud - 0.05, ex: 'sad', look: 'right', tilt: 6, l: 'open', take: 'small' },         // «Ти схуд»
  { t: TM.potim - 0.1, ex: 'smile', look: 'right', sit: SH, tilt: 0, l: 'down' },
  { t: TM.novyny - 0.05, ex: 'talk', look: 'cam', l: 'open' },
  { t: TM.kozu - 0.05, ex: 'laugh', look: 'cam', take: 'small' },
  { t: TM.hlian - 0.1, ex: 'calm', look: 'right', l: 'out' },
  { t: TM.nu - 0.05, ex: 'sly', look: 'cam', l: 'down' },
  { t: TM.mama - 0.1, ex: 'laugh', look: 'right', take: 'small' },                             // мама сміється
  { t: TM.davno + 0.4, ex: 'smile', look: 'right' },
  { t: TM.zastibaie - 0.12, ex: 'smile', look: 'left', sit: undefined, l: 'down', r: 'hold' },
  { t: TM.bilia, ex: 'proud', look: 'left', l: 'open' },
  { t: TM.zakhod - 0.05, ex: 'sad', look: 'left', tilt: 6, l: 'down' },                        // «Заходь частіше»
  { t: TM.obitsiaie, ex: 'smile', look: 'left', tilt: 0, l: 'up' },
  { t: TM.peredala - 0.1, ex: 'wink', look: 'cam', take: 'small' },
], { seed: 9, dur: DUR, talk: [[TM.sidai, TM.sidai + 0.95], [TM.schud - 0.2, TM.schud + 0.55], [TM.novyny - 0.05, TM.kozu + 0.5], [TM.hlian, TM.hlian + 1.2], [TM.nu, TM.banky + 0.4], [TM.zakhod, TM.zakhod + 1.1]] });
console.log('[гра]', [HE, MO].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const heroPos = track([[0, DOOR.x, 0, DOOR.z], [RW1, -2.3, 0, -3.0, 'cut'], [RW1 + 1.0, DOOR.x, 0, DOOR.z], [12.92, SIT.x, 0, SIT.z, 'cut'], [TM.hlian - 0.12, TVP.x, 0, TVP.z, 'cut'], [TM.nu - 0.12, ANT.x, ANT.y, ANT.z, 'cut'], [TM.mama - 0.12, SIT.x, 0, SIT.z, 'cut'], [TM.zastibaie - 0.1, DOOR.x, 0, DOOR.z, 'cut']]);
const momPos = track([[0, MDOOR.x, 0, MDOOR.z], [12.92, MTAB.x, 0, MTAB.z, 'cut'], [TM.potim - 0.1, MSIT.x, 0, MSIT.z, 'cut'], [TM.zastibaie - 0.12, MDOOR.x, 0, MDOOR.z, 'cut']]);
