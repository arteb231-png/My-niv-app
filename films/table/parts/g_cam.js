
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const CU = (p, yaw, fy = 1.15, dist = 1.6) => ({ fx: p.x + 0.04, fy, fz: p.z, dist, yaw, h: 0.2, roll: -1 });
const RING = { fx: -0.2, fy: 0.3, fz: -0.1, dist: 2.9, yaw: 18, h: 2.2, roll: -2 };
const CLOCK = { fx: -0.95, fy: 2.22, fz: -2.37, dist: 1.05, yaw: 4, h: 0.0, roll: 0 };
// S0 холодний початок: кульмінація — усе на підлозі, стіл чистий
cutTo(0, RING);
push(0, RW0, { dist: 2.55, yaw: 12 });
// перемотка: камера «відкочується» назад
shot(RW0, RW1 - RW0, { dist: 3.3, yaw: 24, roll: 4 }, 'power2.in');
// S1 три години тому: стіл
cutTo(RW1, { fx: 0.6, fy: 1.0, fz: -0.6, dist: 2.7, yaw: -6, h: 0.4, roll: 1 });
push(RW1, TM.desiat - RW1 - 0.1, { dist: 2.3, yaw: -2 });
// S2 «десять хвилин»
cutTo(TM.desiat - 0.1, CU(TABLE, 12));
// S3 чашка
cutTo(TM.stoli2 - 0.08, { fx: 0.72, fy: 0.82, fz: -0.47, dist: 0.85, yaw: -8, h: 0.45, roll: 0 });
push(TM.stoli2, TM.chashku - TM.stoli2, { dist: 0.72 });
cutTo(TM.chashku - 0.06, CU(TABLE, -10, 1.1, 1.9));
// S4 мийка: «а в раковині — гора»
cutTo(TM.rakovyni - 0.1, { fx: 1.9, fy: 1.1, fz: -1.95, dist: 2.1, yaw: -10, h: 0.4, roll: -1 });
shot(TM.hora - 0.05, 0.3, { dist: 1.45, fy: 1.15 }, 'power3.out');
// S5 «значить, мити все» — тарілки летять на підлогу
cutTo(TM.znachyt - 0.08, { fx: 2.0, fy: 0.8, fz: -1.0, dist: 3.0, yaw: -28, h: 0.75, roll: 2 });
push(TM.znachyt, TM.hubka - TM.znachyt - 0.1, { dist: 2.7, yaw: -22 });
// S6 губка скінчилась
cutTo(TM.hubka - 0.08, CU(SINK, -10, 1.15, 1.55));
push(TM.hubka, TM.shafi - TM.hubka - 0.15, { dist: 1.35 });
// S7 шафа → хаос
cutTo(TM.shafi - 0.1, { fx: -2.75, fy: 1.15, fz: 1.35, dist: 3.1, yaw: 64, h: 0.35, roll: 1 });
push(TM.shafi, TM.khaos - TM.shafi - 0.1, { dist: 2.8 });
shot(TM.khaos - 0.05, 0.3, { dist: 3.3, h: 0.5 }, 'power3.out');
push(TM.khaos + 0.3, TM.shafi3 - TM.khaos - 0.45, { dist: 3.0, yaw: 58 });
// S8 коробка зі старими фото
cutTo(TM.shafi3 - 0.08, { fx: -1.7, fy: 0.75, fz: 1.1, dist: 2.8, yaw: 42, h: 0.7, roll: -1 });
// S9 одне фото → альбом
cutTo(TM.odne - 0.1, { fx: SEAT.x, fy: 0.78, fz: SEAT.z, dist: 1.9, yaw: 14, h: 0.35, roll: 1 });
push(TM.albom, TM.usi - TM.albom - 0.1, { dist: 1.6 });
// S10 «усі альбоми» — зверху, альбоми сиплються
cutTo(TM.usi - 0.08, { fx: SEAT.x + 0.1, fy: 0.35, fz: SEAT.z + 0.2, dist: 2.4, yaw: 8, h: 1.7, roll: 0 });
push(TM.usi, TM.foto2 - TM.usi - 0.15, { dist: 2.9 });
// S11 на фото — він, п'ять років (фото — панеллю згори)
cutTo(TM.foto2 - 0.1, CU(SEAT, -10, 0.85, 1.5));
push(TM.foto2, TM.dlia - TM.foto2 - 0.15, { dist: 1.3, yaw: -4 });
// S12 полиця, дриль
cutTo(TM.dlia - 0.06, { fx: -1.25, fy: 0.9, fz: -1.1, dist: 2.6, yaw: 22, h: 0.55, roll: 1 });
cutTo(TM.dryl - 0.08, CU(DOORP, 14));
// S13 сусід у дверях — з розмовами
cutTo(TM.susida - 0.08, { fx: -1.75, fy: 1.1, fz: -2.1, dist: 2.4, yaw: 0, h: 0.3, roll: -1 });
push(TM.susid, TM.desiata - TM.susid - 0.2, { dist: 2.25, yaw: -3 });
// S14 десята вечора
cutTo(TM.desiata - 0.1, CLOCK);
// S15 «усе — на підлозі»: загальний згори
cutTo(TM.use - 0.1, { fx: 0.1, fy: 0.5, fz: 0.0, dist: 3.2, yaw: 22, h: 2.0, roll: 0 });
push(TM.use, TM.zate - TM.use - 0.15, { dist: 3.5 });
// S16 кільце: той самий кадр, що й на початку
cutTo(TM.zate - 0.08, { ...RING, dist: 2.7, yaw: 14 });
push(TM.zate, TM.chystyi - TM.zate - 0.4, { dist: 2.5 });
// S17 стіл чистий
cutTo(TM.chystyi - 0.35, { fx: 0.62, fy: 0.85, fz: -0.35, dist: 1.5, yaw: -8, h: 0.5, roll: 0 });
push(TM.chystyi, TM.yizhak - TM.chystyi - 0.15, { dist: 1.25 });
// S18 їжак-терка, дуже задоволений
cutTo(TM.yizhak - 0.1, { fx: HOGP.x, fy: 0.85, fz: HOGP.z, dist: 0.95, yaw: 6, h: 0.15, roll: 0 });
push(TM.yizhak, TM.zadovol + 0.9 - TM.yizhak, { dist: 0.8 });
// S19 фінал: відʼїзд на весь безлад
cutTo(TM.zadovol + 0.95, { ...RING, dist: 2.2, yaw: 10, h: 1.9 });
push(TM.zadovol + 0.95, DUR - TM.zadovol - 0.95, { dist: 3.0, yaw: 20, h: 2.25 });
tl.set({}, {}, DUR);
