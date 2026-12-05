const SITH = SOFA.seat / HM;
const li = makeCard('lina', 2.9, 0.95), mom = makeCard('wife', 2.9, 1.0), dad = makeCard('shopperHome', 2.9, 1.04), bro = makeCard('bro', 2.7, 0.6);

// ================= ГРА =================
const LI = makeActor('lina', [
  { t: 0, ex: 'smile', look: 'cam', l: 'down', r: 'up' },                                         // це Ліна
  { t: TM.holovi - 0.1, ex: 'laugh', look: 'up', l: 'out', r: 'out' },                           // сто ідей
  { t: TM.maliuie - 0.08, ex: 'proud', look: 'cam', l: 'hold', r: 'up' },                        // малює
  { t: TM.spivaie - 0.08, ex: 'laugh', look: 'cam', l: 'out', r: 'look' },                       // співає
  { t: TM.tantsiuie - 0.08, ex: 'laugh', look: 'left', l: 'dance', r: 'dance', lean: 10 },       // танцює
  { t: TM.vyhaduie - 0.08, ex: 'realize', look: 'up', l: 'down', r: 'knock', lean: 0 },          // вигадує
  { t: TM.uroky - 0.1, ex: 'squint', look: 'down', l: 'read', r: 'read' },                       // уроки
  { t: TM.posud - 0.1, ex: 'smile', look: 'cam', l: 'hold', r: 'hold' },                         // посуд
  { t: TM.kimnata - 0.1, ex: 'proud', look: 'cam', l: 'down', r: 'hold' },                       // кімната (віник)
  { t: TM.nikhto - 0.25, ex: 'hopeful', look: 'right', l: 'down', r: 'down' },                   // «подивіться!»
  { t: TM.dyvliatsia - 0.05, ex: 'sad', look: 'right', tilt: -5 },
  { t: TM.aploduiut - 0.05, ex: 'sigh', look: 'cam', tilt: 0 },
  { t: TM.znaishla - 0.1, ex: 'laugh', look: 'cam', r: 'up', take: 'small' },                    // волейбол!
  { t: TM.daleko - 0.05, ex: 'sad', look: 'right', r: 'down' },
  { t: TM.studiia - 0.15, ex: 'hopeful', look: 'right', r: 'up' },                               // а спів?
  { t: TM.daleko2 - 0.05, ex: 'sad', look: 'down', r: 'down' },
  { t: TM.mohla - 0.1, ex: 'sigh', look: 'down', sit: SITH, tilt: -6 },                          // могла б здатися
  { t: TM.ale2 - 0.05, ex: 'realize', look: 'cam', sit: undefined, tilt: 0, take: 'small' },     // але не здалася
  { t: TM.yakshcho - 0.05, ex: 'proud', look: 'cam', l: 'hip', r: 'out' },                       // почну тут!
  { t: TM.hrebinets - 0.08, ex: 'laugh', look: 'cam', l: 'out', r: 'look' },                     // гребінець-мікрофон
  { t: NIGHT0, ex: 'calm', look: 'right', l: 'down', r: 'up' },                                  // ніч — майстерня
  { t: NIGHT1, ex: 'laugh', look: 'cam', l: 'dance', r: 'dance', lean: -10 },                    // кімната — сцена
  { t: TM.subotu - 0.1, ex: 'proud', look: 'left', l: 'down', r: 'up', lean: 0 },                // афіша
  { t: TM.pershym - 0.1, ex: 'surprise', look: 'cam', r: 'down' },
  { t: TM.pryviv, ex: 'laugh', look: 'cam' },
  { t: TM.zaspivala - 0.1, ex: 'laugh', look: 'cam', l: 'out', r: 'look' },                      // співає
  { t: TM.telefony, ex: 'proud', look: 'cam' },
  { t: TM.ya - 0.05, ex: 'smile', look: 'cam', l: 'down', r: 'down' },                           // я завжди так уміла
  { t: TM.stseni - 0.15, ex: 'proud', look: 'cam', l: 'out', r: 'up', take: 'small' },
  { t: TM.hasny - 0.05, ex: 'laugh', look: 'cam', l: 'up', r: 'up' },
], { seed: 31, dur: DUR, talk: [[TM.yakshcho - 0.05, TM.tut + 0.45], [TM.ya - 0.05, TM.stseni + 0.75]] });
const MO = makeActor('wife', [
  { t: 0, ex: 'smile', look: 'left', sit: SITH, l: 'down', r: 'hold' },
  { t: TM.aploduiut - 0.1, ex: 'laugh', look: 'left', l: 'clap', r: 'clap' },                   // аплодують братові
  { t: TM.voleibol, ex: 'tired', look: 'left', l: 'down', r: 'hold' },                          // далеко. і пізно
  { t: TM.mama - 0.1, ex: 'sigh', look: 'left' },
  { t: TM.pryviv - 0.1, ex: 'confused', look: 'cam', l: 'down', r: 'hold' },                    // привели
  { t: TM.zaspivala + 0.3, ex: 'surprise', look: 'cam' },
  { t: TM.telefony - 0.05, ex: 'saucer', look: 'cam', r: 'down', take: 'small' },               // телефон — на стіл
  { t: TM.lino - 0.1, ex: 'hopeful', look: 'cam', r: 'open' },                                  // Ліно… це ти так умієш?
  { t: TM.ya, ex: 'smile', look: 'cam', r: 'down' },
  { t: TM.yakshcho2 - 0.1, ex: 'laugh', look: 'cam', l: 'clap', r: 'clap', sit: undefined },
], { seed: 32, dur: DUR, talk: [[TM.daleko - 0.05, TM.pizno + 0.6], [TM.lino - 0.05, TM.umiiesh + 0.75]] });
const DA = makeActor('shopperHome', [
  { t: 0, ex: 'smile', look: 'right', sit: SITH, l: 'down', r: 'hold' },
  { t: TM.aploduiut - 0.1, ex: 'laugh', look: 'right', l: 'clap', r: 'clap' },
  { t: TM.voleibol, ex: 'calm', look: 'right', l: 'down', r: 'hold' },
  { t: TM.tezh - 0.1, ex: 'tired', look: 'left' },                                             // теж далеко
  { t: TM.pryviv - 0.1, ex: 'confused', look: 'cam', r: 'hold' },
  { t: TM.zaspivala + 0.5, ex: 'surprise', look: 'cam' },
  { t: TM.telefony + 0.1, ex: 'realize', look: 'cam', r: 'down', take: 'small' },
  { t: TM.ya, ex: 'smile', look: 'cam' },
  { t: TM.yakshcho2 - 0.1, ex: 'laugh', look: 'cam', l: 'clap', r: 'clap', sit: undefined },
], { seed: 33, dur: DUR, talk: [[TM.tezh - 0.05, TM.pizno2 + 0.6]] });
const BR = makeActor('bro', [
  { t: 0, ex: 'calm', look: 'down', l: 'hold', r: 'hold' },
  { t: TM.kubyk2 - 0.05, ex: 'proud', look: 'cam', l: 'down', r: 'up' },                       // кубик на кубик!
  { t: TM.aploduiut + 0.3, ex: 'laugh', look: 'cam', l: 'up', r: 'up' },
  { t: TM.pershym - 0.1, ex: 'laugh', look: 'right', l: 'out', r: 'out', lean: -8 },           // першим прибіг
  { t: TM.pryviv + 0.2, ex: 'laugh', look: 'cam', l: 'clap', r: 'clap', lean: 0 },
  { t: TM.zaspivala, ex: 'saucer', look: 'cam', l: 'down', r: 'down' },
  { t: TM.vpershe, ex: 'laugh', look: 'cam', l: 'up', r: 'up' },
  { t: TM.yakshcho2 - 0.1, ex: 'laugh', look: 'cam', l: 'clap', r: 'clap' },
], { seed: 34, dur: DUR, talk: [] });
console.log('[гра]', [LI, MO, DA, BR].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
// предмет у руках Ліни: варіант картки
function liTex(t) {
  if (t >= TM.maliuie - 0.08 && t < TM.spivaie - 0.08) return 'linaPaint';
  if (t >= TM.uroky - 0.1 && t < TM.posud - 0.1) return 'linaBook';
  if (t >= TM.posud - 0.1 && t < TM.kimnata - 0.1) return 'linaPlates';
  if (t >= TM.kimnata - 0.1 && t < TM.nikhto - 0.25) return 'linaBroom';
  if (t >= TM.znaishla - 0.1 && t < TM.studiia - 0.15) return 'linaVolley';
  if (t >= TM.studiia - 0.15 && t < TM.mohla - 0.1) return 'linaSing';
  if (t >= TM.hrebinets - 0.08 && t < NIGHT0) return 'linaMic';
  if (t >= NIGHT0 && t < NIGHT1) return 'linaPaint';
  if (t >= TM.subotu - 0.1 && t < TM.kontsert + 0.4) return 'linaPoster';
  if (t >= TM.zaspivala - 0.1 && t < TM.ya - 0.05) return 'linaMic';
  return 'lina';
}
const phoneIn = (t) => t >= TM.vdoma - 0.3 && t < TM.telefony;   // батьки тримають телефони
// ---- позиції
const LC = V(0.3, 0, -0.95), STG = V(-0.2, 0, -0.95);
const liPos = track([[0, LC.x, 0, LC.z], [TM.uroky - 0.1, TBL.x - 0.45, 0, TBL.z - 0.35, 'cut'], [TM.posud - 0.1, SINK.x - 0.15, 0, SINK.z + 0.15, 'cut'], [TM.kimnata - 0.1, 0.7, 0, -0.9, 'cut'],
  [TM.nikhto - 0.25, 1.0, 0, -0.8, 'cut'], [TM.znaishla - 0.1, 0.1, 0, -0.95, 'cut'], [TM.studiia - 0.15, 1.05, 0, -0.95, 'cut'], [TM.mohla - 0.1, -0.15, 0, SOFA.front - 0.16, 'cut'],
  [TM.ale2 - 0.05, 0.3, 0, -0.95, 'cut'], [TM.hrebinets - 0.08, LC.x, 0, LC.z, 'cut'], [NIGHT0, -1.3, 0, -1.15, 'cut'], [NIGHT1, STG.x, 0, STG.z, 'cut'], [TM.subotu - 0.1, -0.65, 0, -0.95, 'cut'],
  [TM.pershym - 0.1, STG.x, 0, STG.z, 'cut'], [TM.yakshcho2 - 0.08, STG.x, 0, -0.7, 'cut']]);
const momPos = track([[0, MOMS.x, 0, MOMS.z], [TM.pryviv - 0.1, AUDM.x, 0, AUDM.z, 'cut'], [TM.yakshcho2 - 0.08, -0.95, 0, -0.85, 'cut']]);
const dadPos = track([[0, DADS.x, 0, DADS.z], [TM.pryviv - 0.1, AUDD.x, 0, AUDD.z, 'cut'], [TM.yakshcho2 - 0.08, 0.55, 0, -0.85, 'cut']]);
const broPos = track([[0, -0.2, 0, -0.62], [TM.pershym - 0.1, -1.9, 0, -0.2, 'cut'], [TM.bratt + 0.3, AUDB.x, 0, AUDB.z], [TM.yakshcho2 - 0.08, AUDB.x, 0, AUDB.z, 'cut'], [TM.yakshcho2 - 0.07, -0.62, 0, -0.5, 'cut']]);
const parentsOn = (t) => (t < TM.mohla - 0.1) || t >= TM.pryviv - 0.1;
const broOn = (t) => (t < TM.mohla - 0.1 && t >= TM.nikhto - 0.25) || t >= TM.pershym - 0.1;
const stageOn = (t) => t >= TM.subotu - 0.1;
