const hero = makeCard('shopperHome'), wife = makeCard('wife');

// ================= ГРА =================
const SITH = SOFA.seat / HM;
// 'cam' — дивиться в телевізор (він за камерою)
const HE = makeActor('shopperHome', [
  { t: 0, ex: 'calm', look: 'cam', sit: SITH, l: 'down', r: 'hold' },
  { t: TM.odnu - 0.1, ex: 'proud', look: 'cam', r: 'up', take: 'small' },                 // «одну серію» — палець
  { t: TM.pered - 0.05, ex: 'boo', look: 'up', r: 'hold', tilt: -6 },                      // позіхає: «перед сном»
  { t: TM.dvadtsyat - 0.05, ex: 'proud', look: 'cam', tilt: 0 },                           // «двадцять хвилин»
  { t: TM.seriya, ex: 'hopeful', look: 'cam' },
  { t: TM.naytsik - 0.1, ex: 'saucer', look: 'cam', take: 'big' },                         // найцікавіше!
  { t: TM.nastupna - 0.05, ex: 'surprise', look: 'cam', take: 'small' },
  { t: TM.piat - 0.1, ex: 'scared', look: 'down', r: 'out', take: 'small' },               // тягнеться пультом
  { t: TM.vstyh - 0.05, ex: 'sad', look: 'cam', r: 'hold', tilt: -6 },                     // не встиг
  { t: TM.chesno - 0.05, ex: 'wink', look: 'cam', tilt: 0 },                                // «чесно»
  { t: TM.druha, ex: 'smile', look: 'cam' },
  { t: TM.tretia, ex: 'laugh', look: 'cam', take: 'small' },
  { t: TM.popkorn - 0.05, ex: 'confused', look: 'down', l: 'look', tilt: 6 },              // попкорн скінчився
  { t: TM.chypsy - 0.05, ex: 'sad', look: 'down', l: 'down', tilt: 0 },
  { t: TM.terpinnia, ex: 'saucer', look: 'cam', take: 'big' },                              // терпіння — ні
  { t: TM.opivnochi, ex: 'tired', look: 'cam' },
  { t: TM.ostannia - 0.1, ex: 'proud', look: 'cam', r: 'up', take: 'small' },              // «Остання»
  { t: TM.pershiy - 0.1, ex: 'tired', look: 'cam', r: 'hold', tilt: 6 },
  { t: TM.tochno - 0.1, ex: 'sly', look: 'cam', r: 'up', take: 'small', tilt: 0 },          // «ну точно остання»
  { t: TM.znyk - 0.1, ex: 'surprise', look: 'cam', r: 'hold', take: 'small' },
  { t: TM.povernuvsia - 0.1, ex: 'realize', look: 'cam' },
  { t: TM.bratom - 0.1, ex: 'saucer', look: 'cam', take: 'big' },
  { t: TM.brat, ex: 'pale', look: 'cam', take: 'small' },
  { t: TM.sobakoyu, ex: 'dizzy', look: 'cam', take: 'big' },                                // брат — собака
  { t: TM.chetvertiy, ex: 'tired', look: 'cam', tilt: -6 },
  { t: TM.vy - 0.05, ex: 'pale', look: 'cam', take: 'small', tilt: 0 },                     // «Ви ще дивитесь?»
  { t: TM.yomu, ex: 'sad', look: 'down', tilt: -8 },                                         // соромно
  { t: TM.pered2 - 0.05, ex: 'scared', look: 'cam', l: 'look', tilt: 0 },                    // перед телевізором
  { t: TM.natysnuv - 0.1, ex: 'sly', look: 'down', l: 'down', r: 'out' },                   // натиснув…
  { t: TM.tak, ex: 'proud', look: 'cam', r: 'hold', take: 'small' },                        // «Так»
  { t: TM.shostiy, ex: 'saucer', look: 'left', take: 'big' },                               // будильник!
  { t: TM.sezon, ex: 'dizzy', look: 'cam' },                                                 // сезон закінчився
  { t: TM.tezh - 0.15, ex: 'sigh', look: 'down', lean: -22, tilt: 10, take: 'small' },      // і він — теж
  { t: TM.druzhyna, ex: 'dizzy', look: 'left', lean: -8, tilt: 0 },                         // дружина питає
  { t: TM.ne - 0.05, ex: 'confused', look: 'cam', l: 'open', r: 'open', tilt: -6, lean: 0, take: 'small' },   // не пам'ятає
  { t: TM.pamyataye2, ex: 'tired', look: 'cam', l: 'down', r: 'hold', tilt: 0 },
  { t: TM.dyvyvsia, ex: 'sigh', look: 'down', lean: -14, tilt: 8 },                          // знову спить
], { seed: 4, dur: DUR });
const WI = makeActor('wife', [
  { t: 0, ex: 'calm', look: 'right' },
  { t: TM.druzhyna, ex: 'confused', look: 'right', r: 'hip', tilt: -6, take: 'small' },
  { t: TM.ne, ex: 'sigh', look: 'right', tilt: 0 },
  { t: TM.yizhak, ex: 'surprise', look: 'right', take: 'small' },
], { seed: 5, dur: DUR, talk: [[TM.druzhyna + 0.05, TM.serial + 0.6]] });
console.log('[гра]', [HE, WI].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const SIT = V(-0.55, 0, SOFA.front - 0.16), WIFE = V(-2.3, 0, -2.75);
