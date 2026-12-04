const hero = makeCard('shopperHome'), nb = makeCard('builder');

// ================= ГРА =================
const SEATH = BOXH / HM;
const HE = makeActor('shopperHome', [
  // холодний початок: сидить на коробці посеред хаосу — гордий
  { t: 0, ex: 'proud', look: 'cam', sit: SEATH, l: 'down', r: 'hold' },
  { t: TM.prybrav - 0.1, ex: 'laugh', look: 'cam', r: 'up', take: 'small' },
  // три години тому: біля столу
  { t: RW1, ex: 'calm', look: 'down', sit: undefined, l: 'hip', r: 'down' },
  { t: TM.vyrishyv - 0.05, ex: 'proud', look: 'cam', l: 'hip', r: 'hip' },
  { t: TM.desiat - 0.1, ex: 'wink', look: 'cam', r: 'up', take: 'small' },                   // «десять хвилин»
  { t: TM.chashka - 0.1, ex: 'confused', look: 'down', l: 'down', r: 'down' },
  { t: TM.chashku - 0.05, ex: 'calm', look: 'cam', r: 'hold' },                                // бере чашку
  { t: TM.rakovyni - 0.1, ex: 'surprise', look: 'right', take: 'small' },                     // а в раковині…
  { t: TM.hora - 0.05, ex: 'saucer', look: 'right', take: 'big' },                            // …гора
  { t: TM.znachyt - 0.05, ex: 'tired', look: 'cam', r: 'hold', l: 'out' },                    // значить, мити все
  { t: TM.hubka - 0.05, ex: 'confused', look: 'down', r: 'hold', l: 'down', take: 'small' },  // губка скінчилась
  { t: TM.nova, ex: 'hopeful', look: 'cam', r: 'up' },
  { t: TM.shafi - 0.1, ex: 'calm', look: 'left', r: 'out', l: 'down' },                       // шафа
  { t: TM.khaos - 0.05, ex: 'saucer', look: 'left', l: 'up', r: 'up', take: 'big' },          // хаос!
  { t: TM.rozibraty - 0.1, ex: 'tired', look: 'cam', l: 'hip', r: 'hip' },
  { t: TM.korobka - 0.05, ex: 'surprise', look: 'down', l: 'down', r: 'down', take: 'small' }, // коробка зі старими фото
  { t: TM.odne - 0.12, ex: 'smile', look: 'down', sit: SEATH, r: 'hold', l: 'down' },          // одне фото
  { t: TM.albom - 0.05, ex: 'hopeful', look: 'down', l: 'read', r: 'read' },                  // альбом
  { t: TM.usi - 0.05, ex: 'laugh', look: 'cam', take: 'small' },                              // усі альбоми
  { t: TM.foto2 - 0.1, ex: 'smile', look: 'down', l: 'down', r: 'hold' },                     // на фото — він
  { t: TM.pyat, ex: 'hopeful', look: 'up' },
  { t: TM.tak2 - 0.05, ex: 'realize', look: 'cam', take: 'small' },                           // таким самим брудним
  { t: TM.brudnym + 0.2, ex: 'sly', look: 'cam' },
  { t: TM.dlia - 0.08, ex: 'proud', look: 'cam', sit: undefined, r: 'up', l: 'hip' },          // для фото — полиця
  { t: TM.dryl - 0.05, ex: 'confused', look: 'cam', r: 'open', l: 'down' },                    // дриль?
  { t: TM.susida - 0.05, ex: 'calm', look: 'left', r: 'down' },
  { t: TM.susid - 0.05, ex: 'pale', look: 'left', take: 'small' },                            // сусід — з розмовами
  { t: TM.rozmovamy + 0.1, ex: 'tired', look: 'left', tilt: -6 },
  { t: TM.desiata - 0.12, ex: 'dizzy', look: 'cam', sit: SEATH, tilt: 0, l: 'down', r: 'down' }, // десята вечора
  { t: TM.use, ex: 'sigh', look: 'down', lean: -8 },
  { t: TM.zate - 0.05, ex: 'proud', look: 'cam', r: 'up', lean: 0, take: 'small' },           // зате стіл чистий
  { t: TM.zadovol + 0.95, ex: 'tired', look: 'cam', r: 'down', lean: -12, tilt: 6 },
], { seed: 5, dur: DUR });
const NB = makeActor('builder', [
  { t: 0, ex: 'smile', look: 'right', l: 'hip', r: 'hold' },
  { t: TM.susid, ex: 'laugh', look: 'right', take: 'small' },
  { t: TM.rozmovamy, ex: 'talk', look: 'right', l: 'open' },
  { t: TM.rozmovamy + 0.8, ex: 'smile', look: 'right', l: 'hip' },
], { seed: 8, dur: DUR, talk: [[TM.susid + 0.1, TM.desiata - 0.2]] });
console.log('[гра]', [HE, NB].flatMap((a) => a.check()).join('\n') || 'усі вирази тримаються ≥ 0.45 с');
const heroPos = track([[0, SEAT.x, 0, SEAT.z], [RW1, TABLE.x, 0, TABLE.z, 'cut'], [TM.rakovyni - 0.15, SINK.x, 0, SINK.z, 'cut'], [TM.shafi - 0.12, WARD.x, 0, WARD.z, 'cut'], [TM.odne - 0.12, SEAT.x, 0, SEAT.z, 'cut'], [TM.dlia - 0.08, DOORP.x, 0, DOORP.z, 'cut'], [TM.desiata - 0.12, SEAT.x, 0, SEAT.z, 'cut']]);
const nbPos = track([[0, NBP.x, 0, -3.4], [TM.susid - 0.55, NBP.x, 0, -3.4], [TM.susid - 0.05, NBP.x, 0, NBP.z]]);
