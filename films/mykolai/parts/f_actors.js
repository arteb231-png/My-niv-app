const my = makeCard('mykolai', 2.9, 1.05), ki = makeCard('kira', 2.7, 0.62), mi = makeCard('mira', 2.7, 0.62);

// ================= ГРА =================
const MY = makeActor('mykolai', [
  { t: 0, ex: 'laugh', look: 'cam', r: 'up', take: 'small' },                                  // Кіро! Міро! Привіт!
  { t: TM.tse - 0.1, ex: 'proud', look: 'cam', r: 'hold' },                                     // Це я — Святий Миколай
  { t: TM.pryishov - 0.1, ex: 'sly', look: 'left', r: 'up' },                                   // прийшов уночі (тихенько)
  { t: TM.spaly - 0.05, ex: 'smile', look: 'left', r: 'down' },
  { t: TM.vse - 0.1, ex: 'wink', look: 'cam', r: 'up', take: 'small' },                         // я все знаю
  { t: TM.chemni - 0.05, ex: 'proud', look: 'cam', r: 'open' },
  { t: TM.kashku - 0.05, ex: 'laugh', look: 'cam' },
  { t: TM.rostit - 0.1, ex: 'smile', look: 'cam', r: 'open' },                                  // побажання
  { t: TM.liubit - 0.05, ex: 'hopeful', look: 'down' },
  { t: TM.zi - 0.05, ex: 'laugh', look: 'cam', r: 'up', take: 'small' },                        // зі святом!
], { seed: 12, dur: DUR, talk: [[0, VEND]] });
const girl = (name, seed, side) => makeActor(name, [
  { t: 0, ex: 'sigh', look: 'cam', lean: 90, l: 'down', r: 'down' },                            // сплять
  { t: TM.obiim - 0.1, ex: 'laugh', look: side, lean: side === 'right' ? -10 : 10, l: 'down', r: 'out' },   // обіймаються
  { t: MORN, ex: 'surprise', look: 'cam', lean: 0, l: 'down', r: 'down' },                      // ранок!
  { t: TM.podarunky - 0.05, ex: 'saucer', look: 'cam', l: 'up', r: 'up', take: 'big' },
  { t: (name === 'kira' ? TM.kiry : TM.miry) - 0.08, ex: 'laugh', look: 'cam', l: 'hold', r: 'hold', take: 'small' },
  { t: TM.pomichnyk - 0.1, ex: 'hopeful', look: side === 'right' ? 'left' : 'right', l: 'hold', r: 'hold' },
  { t: TM.tsukerky - 0.05, ex: 'laugh', look: side === 'right' ? 'left' : 'right' },
  { t: TM.rostit - 0.1, ex: 'smile', look: 'cam', lean: 0 },
  { t: TM.liubit - 0.05, ex: 'proud', look: side, lean: side === 'right' ? -8 : 8 },             // любіть одна одну
  { t: TM.zi - 0.05, ex: 'laugh', look: 'cam', lean: 0, r: 'up', take: 'small' },               // зі святом!
], { seed, dur: DUR });
const KI = girl('kira', 21, 'right'), MI = girl('mira', 22, 'left');
console.log('[гра]', [MY, KI, MI].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const HUGK = V(-0.62, 0, -1.0), HUGM = V(-0.18, 0, -1.0), BEDKF = V(-1.0, 0, -1.25), BEDMF = V(0.15, 0, -1.25);
const myPos = track([[0, MYKC.x, 0, MYKC.z], [TM.pryishov - 0.1, 1.35, 0, -1.3, 'cut'], [TM.spaly + 0.4, 0.95, 0, -1.3], [TM.vse - 0.1, MYKC.x, 0, MYKC.z, 'cut'], [TM.rostit - 0.1, MYKC.x, 0, MYKC.z - 0.25, 'cut']]);
const myVis = (t) => t < TM.obiim - 0.1 || t >= TM.rostit - 0.1;
const kiPos = track([[0, KIRA_LIE.x, KIRA_LIE.y, KIRA_LIE.z], [TM.obiim - 0.1, HUGK.x, 0, HUGK.z, 'cut'], [MORN, BEDKF.x, 0, BEDKF.z, 'cut'], [TM.pomichnyk - 0.1, -0.95, 0, -0.95, 'cut'], [TM.rostit - 0.1, KIRA.x, 0, KIRA.z, 'cut']]);
const miPos = track([[0, MIRA_LIE.x, MIRA_LIE.y, MIRA_LIE.z], [TM.obiim - 0.1, HUGM.x, 0, HUGM.z, 'cut'], [MORN, BEDMF.x, 0, BEDMF.z, 'cut'], [TM.pomichnyk - 0.1, -0.35, 0, -0.95, 'cut'], [TM.rostit - 0.1, MIRA.x, 0, MIRA.z, 'cut']]);
const girlsSleep = (t) => t < TM.obiim - 0.1;
// подарунки вилітають з-під подушок і зависають перед дівчатками
gifts[0].out = V(BEDKF.x + 0.05, 0.5, BEDKF.z + 0.25); gifts[1].out = V(BEDMF.x - 0.05, 0.5, BEDMF.z + 0.25);
