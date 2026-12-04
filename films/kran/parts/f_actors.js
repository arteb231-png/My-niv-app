const hero = makeCard('shopperHome'), heroOut = makeCard('shopper'), nb = makeCard('lawyer'), pl = makeCard('builder');

// ================= ГРА =================
const SH = 0.44 / HM;
const COLD = V(1.12, 0, -1.3);
const HE = makeActor('shopperHome', [
  // холодний початок: фонтан до стелі, герой мокрий із ключем
  { t: 0, ex: 'saucer', look: 'cam', l: 'up', r: 'hold' },
  { t: TM.polahodyv - 0.1, ex: 'pale', look: 'cam', l: 'down', take: 'small' },
  // шість годин тому: просто капає
  { t: RW1, ex: 'calm', look: 'right', l: 'hip', r: 'down' },
  { t: TM.pidkrutyt - 0.1, ex: 'proud', look: 'cam', r: 'hold', l: 'hip' },
  { t: TM.piat - 0.05, ex: 'wink', look: 'cam', l: 'up', take: 'small' },                  // «п'ять хвилин»
  { t: TM.pidkrutyv - 0.05, ex: 'squint', look: 'right', r: 'hold', l: 'down' },            // підкрутив
  { t: TM.kapaie - 0.05, ex: 'surprise', look: 'right', take: 'small' },                   // капає сильніше
  { t: TM.znachyt - 0.05, ex: 'sly', look: 'cam', l: 'hip' },                               // значить — розібрати
  { t: TM.rozibraty + 0.3, ex: 'proud', look: 'right', l: 'out' },
  { t: TM.prokladka - 0.05, ex: 'confused', look: 'down', r: 'hold', l: 'down' },          // прокладка стара
  { t: TM.novoi - 0.05, ex: 'sad', look: 'cam', tilt: -6 },                                 // нової немає
  { t: TM.video - 0.12, ex: 'hopeful', look: 'down', sit: SH, tilt: 0, l: 'down', r: 'down' }, // відео
  { t: TM.sorok - 0.05, ex: 'surprise', look: 'cam', take: 'small' },
  { t: TM.kytai - 0.05, ex: 'dizzy', look: 'cam' },                                          // китайською
  { t: TM.perekryv - 0.12, ex: 'proud', look: 'cam', sit: undefined, r: 'down', l: 'hip' },  // перекрив воду
  { t: TM.netoi - 0.05, ex: 'saucer', look: 'cam', l: 'up', r: 'hold', take: 'big' },        // не той кран!
  { t: TM.perekryv2 - 0.05, ex: 'scared', look: 'right', l: 'down', r: 'down' },
  { t: TM.pizno - 0.05, ex: 'sigh', look: 'down', lean: -6 },                                 // але вже пізно
  { t: TM.postukaly - 0.05, ex: 'pale', look: 'down', lean: 0, take: 'small' },               // знизу постукали
  { t: TM.susid - 0.1, ex: 'scared', look: 'left', l: 'down', r: 'down' },                    // сусід
  { t: TM.mokryi, ex: 'pale', look: 'left', tilt: -5 },
  { t: TM.vyklykaly - 0.12, ex: 'tired', look: 'cam', tilt: 0, r: 'hold', l: 'hip' },         // викликали майстра (телефон)
  { t: TM.maister - 0.1, ex: 'hopeful', look: 'right', r: 'down', l: 'down' },
  { t: TM.dvi - 0.05, ex: 'surprise', look: 'right', take: 'small' },
  { t: TM.hotovo - 0.05, ex: 'saucer', look: 'cam', take: 'big' },                            // готово!
  { t: TM.teper - 0.1, ex: 'sly', look: 'cam' },
  { t: TM.yizhak + 2.9, ex: 'tired', look: 'cam', lean: -8, tilt: 5 },
], { seed: 7, dur: DUR });
const HO = makeActor('shopper', [
  { t: 0, ex: 'calm', look: 'cam', l: 'down', r: 'down' },
  { t: TM.mahazyn - 0.1, ex: 'proud', look: 'cam', r: 'up', take: 'small' },                 // магазин
  { t: TM.nei - 0.05, ex: 'confused', look: 'down', r: 'hold' },                             // не та прокладка
  { t: TM.znovu - 0.05, ex: 'tired', look: 'cam', r: 'down' },                               // знову магазин
  { t: TM.znovu2 - 0.05, ex: 'rage', look: 'cam', r: 'hold', take: 'small' },                // знову не та
], { seed: 3, dur: DUR });
const NBA = makeActor('lawyer', [
  { t: 0, ex: 'angry', look: 'right', l: 'down', r: 'down' },
  { t: TM.susid - 0.05, ex: 'angry', look: 'right', take: 'small' },
  { t: TM.mokryi, ex: 'sad', look: 'right', l: 'out', r: 'out' },
  { t: TM.vyklykaly, ex: 'boo', look: 'right', l: 'hip', r: 'hip', take: 'small' },
  { t: TM.kapaie2 - 0.1, ex: 'sad', look: 'cam', l: 'down', r: 'down', take: 'small' },      // капає тільки сусід
], { seed: 4, dur: DUR, talk: [[TM.vyklykaly, TM.vyklykaly + 0.9]] });
const PL = makeActor('builder', [
  { t: 0, ex: 'calm', look: 'left', l: 'hip', r: 'hold' },
  { t: TM.maister, ex: 'squint', look: 'left', r: 'out' },                                   // подивився
  { t: TM.dvi - 0.05, ex: 'calm', look: 'cam', r: 'hold' },
  { t: TM.hotovo - 0.05, ex: 'proud', look: 'cam', r: 'up', take: 'small' },                 // готово
], { seed: 11, dur: DUR, talk: [[TM.hotovo - 0.05, TM.hotovo + 0.55]] });
console.log('[гра]', [HE, HO, NBA, PL].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const SHOPP = V(-2.1, 0, -2.05);
const heroPos = track([[0, COLD.x, 0, COLD.z], [RW1, SINK.x, 0, SINK.z, 'cut'], [TM.video - 0.12, SIT.x, 0, SIT.z, 'cut'], [TM.perekryv - 0.12, 1.25, 0, -1.3, 'cut'], [TM.netoi - 0.05, COLD.x, 0, COLD.z, 'cut'],
  [TM.postukaly - 0.08, 0.6, 0, -1.2, 'cut'], [TM.susid - 0.1, -1.1, 0, -1.45, 'cut'], [TM.vyklykaly - 0.12, -0.4, 0, -1.35, 'cut'], [TM.maister - 0.1, HSIDE.x, 0, HSIDE.z, 'cut'], [TM.teper - 0.1, 0.5, 0, -1.15, 'cut']]);
const heroVis = (t) => !(t >= TM.mahazyn - 0.1 && t < TM.video - 0.12);
const nbPos = track([[0, NBP.x, 0, -3.4], [TM.susid - 0.55, NBP.x, 0, -3.4], [TM.susid - 0.05, NBP.x, 0, -2.25]]);
const nbVis = (t) => t >= TM.susid - 0.55 && t < DUR;
const plPos = track([[0, PLUMB.x, 0, PLUMB.z]]);
const plVis = (t) => t >= TM.maister - 0.1 && t < TM.teper - 0.1;
