const SITH = SOFA.seat / HM;
const va = makeCard('valerchik', 2.9, 1.22), tp = makeCard('tiop', 2.9, 0.74), pe = makeCard('petryk', 2.9, 0.72), sn = makeCard('snizhana', 2.9, 0.95);

// ================= ГРА =================
const VA = makeActor('valerchik', [
  { t: 0, ex: 'smile', look: 'cam', l: 'down', r: 'hold' },
  { t: TM.druh - 0.65, ex: 'smile', look: 'left' },
  { t: TM.petr1 - 0.1, ex: 'laugh', look: 'cam', l: 'open', r: 'open', take: 'big' },              // кличе
  { t: TM.pershym - 0.1, ex: 'surprise', look: 'right', l: 'down', r: 'down' },
  { t: TM.porozh - 0.05, ex: 'saucer', look: 'right' },
  { t: TM.lyshe - 0.1, ex: 'confused', look: 'right' },
  { t: TM.dovelos - 0.1, ex: 'sigh', look: 'cam', r: 'hold' },                                        // нова каструля
  { t: TM.pryishla - 0.05, ex: 'smile', look: 'left' },
  { t: TM.zamerzla - 0.05, ex: 'saucer', look: 'left', r: 'down' },
  { t: TM.val2 - 0.1, ex: 'squint', look: 'down', r: 'hold' },                                       // куштує
  { t: TM.usmikh - 0.05, ex: 'smile', look: 'cam' },
  { t: TM.druzi - 0.05, ex: 'laugh', look: 'cam', l: 'open', r: 'open', take: 'small' },             // морозиво!
  { t: TM.petr3 - 0.1, ex: 'laugh', look: 'right', l: 'down', r: 'down' },
  { t: TM.bo - 0.1, ex: 'smile', look: 'cam', l: 'hip', r: 'hip' },
], { seed: 51, dur: DUR, talk: [[TM.petr1 - 0.05, TM.khodit + 1.6], [TM.druzi - 0.05, TM.moroz + 0.85]] });
const TP = makeActor('tiop', [
  { t: 0, ex: 'calm', look: 'cam', l: 'hip', r: 'down' },
  { t: TM.druh - 0.65, ex: 'proud', look: 'cam', l: 'hip', r: 'up' },                               // мистецтво
  { t: TM.petr1 - 0.1, ex: 'surprise', look: 'right', l: 'down', r: 'down', take: 'small' },
  { t: TM.porozh - 0.05, ex: 'saucer', look: 'right' },
  { t: TM.petr2 - 0.1, ex: 'rage', look: 'cam', l: 'open', r: 'open', take: 'big' },                // не посолив!
  { t: TM.lyshe - 0.05, ex: 'angry', look: 'right', l: 'hip', r: 'hip' },
  { t: TM.dovelos - 0.1, ex: 'sigh', look: 'cam', l: 'down', r: 'down' },
  { t: TM.dopomozhu - 0.1, ex: 'smile', look: 'left' },
  { t: TM.zamerzla - 0.05, ex: 'scared', look: 'left' },
  { t: TM.navit - 0.05, ex: 'pale', look: 'cam' },                                                   // замерз
  { t: TM.petr3 - 0.1, ex: 'smile', look: 'cam' },
  { t: TM.zapysav - 0.1, ex: 'proud', look: 'down', r: 'read' },                                     // новий рецепт
  { t: TM.bo - 0.1, ex: 'smile', look: 'cam', r: 'down' },
], { seed: 52, dur: DUR, talk: [[TM.druh + 0.9, TM.myst + 1.0], [TM.petr2 - 0.05, TM.posolyv + 0.8]] });
const PE = makeActor('petryk', [
  { t: 0, ex: 'smile', look: 'cam', l: 'down', r: 'down' },
  { t: TM.prymchav - 0.1, ex: 'laugh', look: 'cam', l: 'out', r: 'out' },                          // примчав
  { t: TM.podyv, ex: 'saucer', look: 'left', l: 'down', r: 'down', take: 'small' },
  { t: TM.try - 0.1, ex: 'laugh', look: 'left', r: 'hold' },                                         // їсть
  { t: TM.porozh + 0.3, ex: 'smile', look: 'cam', r: 'down' },
  { t: TM.petr2 - 0.1, ex: 'confused', look: 'left' },
  { t: TM.lyshe - 0.1, ex: 'hopeful', look: 'up' },                                                  // невинно
  { t: TM.bulo - 0.05, ex: 'wink', look: 'cam' },
  { t: TM.petr3 - 0.1, ex: 'laugh', look: 'cam', r: 'hold' },                                        // дві порції
  { t: TM.bo - 0.1, ex: 'smile', look: 'cam', r: 'down' },
], { seed: 53, dur: DUR, talk: [[TM.bulo - 0.05, TM.bulo + 1.6]] });
const SN = makeActor('snizhana', [
  { t: 0, ex: 'smile', look: 'cam', l: 'down', r: 'down' },
  { t: TM.dopomozhu - 0.1, ex: 'hopeful', look: 'right', r: 'out' },
  { t: TM.torkn - 0.05, ex: 'proud', look: 'right' },
  { t: TM.zamerzla - 0.05, ex: 'scared', look: 'right' },
  { t: TM.navit - 0.05, ex: 'sad', look: 'cam', r: 'down' },                                         // ой…
  { t: TM.val2 - 0.1, ex: 'hopeful', look: 'right' },
  { t: TM.moroz - 0.05, ex: 'smile', look: 'right' },
  { t: TM.snizh3 - 0.1, ex: 'proud', look: 'cam', l: 'hip', r: 'hip' },                              // не вибачалася
  { t: TM.bo - 0.1, ex: 'smile', look: 'cam', l: 'down', r: 'down' },
], { seed: 54, dur: DUR, talk: [[TM.dopomozhu - 0.15, TM.dopomozhu + 0.75]] });
console.log('[гра]', [VA, TP, PE, SN].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const vaTex = (t) => (t < TM.petr1 - 0.1 || (t >= TM.dovelos - 0.1 && t < TM.zamerzla - 0.05) || (t >= TM.val2 - 0.1 && t < TM.druzi - 0.05)) ? 'valerchikSpoon' : 'valerchik';
const tpTex = (t) => (t >= TM.zapysav - 0.1 && t < TM.bo - 0.1) ? 'tiopNote' : 'tiop';
// ---- позиції
const VAL = V(1.95, 0, -0.85), VALF = V(2.25, 0, -0.9);
const TP1 = V(1.2, 0, -0.1), TP2 = V(2.75, 0, -0.62), TP3 = V(1.12, 0, -0.15);
const PETP = V(2.78, 0, 0.0), PETF = V(2.88, 0, -0.15);
const SNP = V(1.28, 0, 0.02), SNF = V(1.62, 0, -0.85);
const FIN = TM.petr3 - 0.1;
const vaPos = (t) => t >= FIN ? VALF : VAL;
const tpPos = (t) => t < TM.dovelos - 0.1 ? TP1 : t < FIN ? TP2 : TP3;
const tpVis = (t) => t >= TM.druh - 0.65;
const peDash = track([[0, -0.8, 0, 0.1], [TM.prymchav - 0.1, -0.8, 0, 0.1, 'cut'], [TM.prymchav + 0.35, PETP.x, 0, PETP.z]]);
const pePos = (t) => { if (t >= FIN) return PETF; const p = peDash(t).clone(); if (t >= TM.hyknuv && t < TM.hyknuv + 0.5) p.y += 0.12 * Math.sin(seg(t, TM.hyknuv, TM.hyknuv + 0.5) * PI); return p; };
const peVis = (t) => (t >= TM.prymchav - 0.1 && t < TM.dovelos - 0.1) || t >= FIN;
const snWalk = track([[0, 0.1, 0, 0.3], [TM.pryishla - 0.1, 0.1, 0, 0.3, 'cut'], [TM.pryishla + 0.9, SNP.x, 0, SNP.z]]);
const snPos = (t) => t >= FIN ? SNF : snWalk(t);
const snVis = (t) => t >= TM.pryishla - 0.1;
