const SITH = SOFA.seat / HM;
const mk = makeCard('marko', 2.9, 0.78), kz = makeCard('kozak', 2.9, 1.02), kn = makeCard('knight', 2.9, 1.0), cv = makeCard('caveman', 2.9, 0.98), rm = makeCard('roman', 2.9, 1.0);

// ================= ГРА =================
const MK = makeActor('marko', [
  { t: 0, ex: 'calm', look: 'cam', l: 'down', r: 'down' },
  { t: TM.marko - 0.1, ex: 'smile', look: 'cam', l: 'down', r: 'up' },                          // це Марко
  { t: TM.sto - 0.05, ex: 'confused', look: 'up', r: 'knock' },                                 // сто питань
  { t: TM.tam - 0.1, ex: 'saucer', look: 'right', l: 'out', r: 'out', take: 'big' },           // а там — прапрадід!
  { t: TM.kakao - 0.05, ex: 'angry', look: 'right', l: 'hip', r: 'hip' },                       // п'є МОЄ какао
  { t: TM.dorosli - 0.1, ex: 'calm', look: 'cam', l: 'down', r: 'down' },
  { t: TM.distav - 0.05, ex: 'proud', look: 'cam', r: 'read', take: 'small' },                 // блокнот
  { t: TM.versiia2 - 0.05, ex: 'squint', look: 'down', r: 'read' },                             // кнопка?
  { t: TM.znaishly - 0.05, ex: 'confused', look: 'cam' },
  { t: TM.versiia3 - 0.05, ex: 'squint', look: 'down', r: 'read' },
  { t: TM.rodovid - 0.05, ex: 'realize', look: 'cam', take: 'small' },                         // родовід!
  { t: TM.khochu - 0.05, ex: 'hopeful', look: 'up' },                                          // хочу з усіма познайомитися
  { t: TM.liudy2 - 0.05, ex: 'smile', look: 'right', r: 'down' },
  { t: TM.my - 0.1, ex: 'hopeful', look: 'right' },
  { t: TM.uvecheri - 0.05, ex: 'sad', look: 'right' },
  { t: TM.dopysav - 0.1, ex: 'smile', look: 'down', r: 'read' },
  { t: TM.prychyna - 0.05, ex: 'proud', look: 'cam', take: 'small' },
], { seed: 41, dur: DUR, talk: [] });
const KZ = makeActor('kozak', [
  { t: 0, ex: 'surprise', look: 'cam', l: 'hip', r: 'hold' },
  { t: TM.zranku - 0.1, ex: 'laugh', look: 'left', sit: (TOP - 0.33) / HM, l: 'down', r: 'hold' },   // п'є какао
  { t: TM.kakao, ex: 'wink', look: 'cam' },
  { t: TM.mahiia - 0.05, ex: 'sly', look: 'cam', l: 'down', r: 'out' },                       // в магію не вірю
  { t: TM.virit - 0.1, ex: 'laugh', look: 'left' },
  { t: TM.liudy2 - 0.05, ex: 'smile', look: 'cam', sit: undefined, l: 'hip', r: 'down' },
  { t: TM.praprad3 - 0.1, ex: 'smile', look: 'left', l: 'down', r: 'out' },                  // ми живі, поки нас пам'ятають
  { t: TM.pamiataiut, ex: 'proud', look: 'cam' },
], { seed: 42, dur: DUR, talk: [[TM.my - 0.05, TM.pamiataiut + 1.0]] });
const KN = makeActor('knight', [
  { t: 0, ex: 'surprise', look: 'cam', l: 'down', r: 'hold' },
  { t: TM.lytsar - 0.1, ex: 'tired', look: 'left', r: 'hold' },                             // черга по каву
  { t: TM.liudy2 - 0.05, ex: 'smile', look: 'cam' },
], { seed: 43, dur: DUR });
const CV = makeActor('caveman', [
  { t: 0, ex: 'confused', look: 'cam', l: 'down', r: 'up' },
  { t: TM.pecherna - 0.1, ex: 'laugh', look: 'cam', l: 'up', r: 'up' },                      // гойдалка!
  { t: TM.liudy2 - 0.05, ex: 'smile', look: 'cam', l: 'down', r: 'up' },
], { seed: 44, dur: DUR });
const RM = makeActor('roman', [
  { t: 0, ex: 'surprise', look: 'cam', l: 'down', r: 'out' },
  { t: TM.rymlianyn - 0.1, ex: 'angry', look: 'left', l: 'open', r: 'out' },                 // сперечається з таксистом
  { t: TM.liudy2 - 0.05, ex: 'smile', look: 'cam', l: 'down', r: 'out' },
], { seed: 45, dur: DUR, talk: [[TM.rymlianyn - 0.05, TM.taksystom + 0.9]] });
console.log('[гра]', [MK, KZ, KN, CV, RM].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const mkTex = (t) => (t >= TM.distav - 0.05 && t < TM.liudy2 - 0.05) || t >= TM.dopysav - 0.1 ? 'markoNote' : 'marko';
// ---- позиції
const MC = V(0.2, 0, -0.95), KZT = V(TBL.x, 0, TBL.z - 0.6), MKK = V(1.3, 0, -0.45);
// нічна поява: усі з'являються у вітальні
const GN = { kn: V(-1.05, 0, -1.05), cv: V(-0.35, 0, -1.2), rm: V(0.35, 0, -1.05), kz: V(1.05, 0, -0.95) };
// «спогад»: усі разом
const GW = { kn: V(-1.0, 0, -1.2), cv: V(-0.4, 0, -1.35), rm: V(0.75, 0, -1.2), kz: V(0.2, 0, -1.3), mk: V(-0.15, 0, -0.75) };
const SOLO = V(-0.2, 0, -1.0);
const mkPos = track([[0, 0, 0, 0], [TM.marko - 0.1, MC.x, 0, MC.z, 'cut'], [TM.zranku - 0.1, MKK.x - 0.6, 0, MKK.z], [TM.tam - 0.1, MKK.x, 0, MKK.z], [TM.dorosli - 0.1, MC.x, 0, MC.z, 'cut'],
  [TM.liudy2 - 0.05, GW.mk.x, 0, GW.mk.z, 'cut'], [TM.dopysav - 0.1, MC.x, 0, MC.z, 'cut']]);
const mkVis = (t) => t >= TM.marko - 0.1 && !(t >= TM.viknom - 0.05 && t < TM.dorosli - 0.1) && !(t >= TM.mahiia - 0.05 && t < TM.versiia2 - 0.05) && !(t >= TM.praprad3 - 0.1 && t < TM.uvecheri - 0.05) && !(t >= TM.chashka - 0.1 && t < TM.dopysav - 0.1);
const kzPos = (t) => t < TM.marko - 0.1 ? GN.kz : (t >= TM.liudy2 - 0.05 && t < TM.uvecheri - 0.05) ? GW.kz : KZT;
const kzVis = (t) => (t >= TM.usi - 0.05 && t < TM.marko - 0.1) || (t >= TM.zranku && t < TM.viknom - 0.05) || (t >= TM.mahiia - 0.05 && t < TM.versiia2 - 0.05) || (t >= TM.liudy2 - 0.05 && t < TM.znykly + 0.4);
const soloVis = (k, t) => ({ kn: t >= TM.lytsar - 0.15 && t < TM.pecherna - 0.1, cv: t >= TM.pecherna - 0.1 && t < TM.rymlianyn - 0.1, rm: t >= TM.rymlianyn - 0.1 && t < TM.dorosli - 0.1 }[k]);
const groupVis = (t) => (t >= TM.usi - 0.05 && t < TM.marko - 0.1) || (t >= TM.liudy2 - 0.05 && t < TM.znykly + 0.4);
const appearT = { kn: TM.usi, cv: TM.usi + 0.6, rm: TM.usi + 1.2, kz: TM.usi + 1.8 };
