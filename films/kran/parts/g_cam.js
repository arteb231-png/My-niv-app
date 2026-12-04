
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const RING = { fx: 1.7, fy: 1.5, fz: -1.8, dist: 3.6, yaw: 14, h: 0.2, roll: -2 };
const TAPCU = { fx: TAP.x - 0.02, fy: 1.3, fz: TAP.z + 0.05, dist: 0.72, yaw: -12, h: 0.22, roll: 0 };
const SINKM = { fx: 1.55, fy: 1.05, fz: -1.6, dist: 2.2, yaw: -14, h: 0.35, roll: 1 };
const DOORS = { fx: -1.75, fy: 1.1, fz: -2.1, dist: 2.4, yaw: 0, h: 0.3, roll: -1 };
const at0 = TM.kapav + 0.5;
// S0 холодний початок: фонтан до стелі
cutTo(0, RING);
push(0, RW0, { dist: 3.3, yaw: 10 });
shot(RW0, RW1 - RW0, { dist: 3.9, yaw: 22, roll: 5 }, 'power2.in');
// S1 шість годин тому: кран просто капав
cutTo(RW1, TAPCU);
push(RW1, at0 - RW1 - 0.1, { dist: 0.65 });
// S2 «він тільки підкрутить»
cutTo(at0 - 0.08, SINKM);
push(at0, TM.pidkrutyv - at0 - 0.15, { dist: 1.9 });
// S3 підкрутив → капає сильніше
cutTo(TM.pidkrutyv - 0.08, { ...TAPCU, dist: 1.0, yaw: -20 });
shot(TM.kapaie - 0.05, 0.3, { dist: 0.75 }, 'power3.out');
// S4 значить — розібрати
cutTo(TM.znachyt - 0.08, SINKM);
cutTo(TM.rozibraty + 0.02, { fx: 2.4, fy: 0.95, fz: -1.95, dist: 1.3, yaw: -6, h: 0.45, roll: 0 });
// S5 прокладка — стара; нової немає
cutTo(TM.prokladka - 0.08, { fx: SINK.x + 0.04, fy: 1.15, fz: SINK.z, dist: 1.6, yaw: -10, h: 0.2, roll: -1 });
push(TM.prokladka, TM.mahazyn - TM.prokladka - 0.2, { dist: 1.4 });
// S6 магазин ×2 — у дверях у куртці
cutTo(TM.mahazyn - 0.1, { ...DOORS, fx: -2.0, fz: -2.0, dist: 2.2, yaw: 6 });
push(TM.mahazyn, TM.znovu - TM.mahazyn - 0.1, { dist: 2.0 });
cutTo(TM.znovu - 0.08, { ...DOORS, fx: -2.0, fz: -2.0, dist: 2.5, yaw: -4, roll: 2 });
shot(TM.znovu2 - 0.05, 0.3, { dist: 1.9 }, 'power3.out');
// S7 відео сорок хвилин, китайською
cutTo(TM.video - 0.12, { fx: SIT.x, fy: 0.95, fz: SIT.z + 0.2, dist: 2.1, yaw: -6, h: 0.4, roll: 1 });
push(TM.video, TM.kytai - TM.video - 0.1, { dist: 1.8 });
shot(TM.kytai - 0.05, 0.35, { dist: 1.45, roll: -3 }, 'power3.out');
// S8 перекрив воду — вентиль
cutTo(TM.perekryv - 0.12, { fx: 1.95, fy: 0.45, fz: -1.7, dist: 1.5, yaw: -12, h: 0.5, roll: 0 });
// S9 кільце: «не той кран» — фонтан
cutTo(TM.netoi - 0.08, { ...RING, dist: 3.3 });
push(TM.netoi, TM.perekryv2 - TM.netoi - 0.1, { dist: 3.1 });
cutTo(TM.perekryv2 - 0.08, { fx: 2.0, fy: 0.45, fz: -1.7, dist: 1.4, yaw: 8, h: 0.5, roll: 1 });
// S10 «але вже пізно» — низький план калюжі
cutTo(TM.pizno - 0.1, { fx: 1.55, fy: 0.05, fz: -0.4, dist: 2.1, yaw: 26, h: 1.35, roll: -1 });
push(TM.pizno, TM.znyzu - TM.pizno, { dist: 1.8 });
// S11 знизу постукали
cutTo(TM.znyzu - 0.08, { fx: 0.6, fy: 1.0, fz: -1.2, dist: 2.0, yaw: 8, h: 0.35, roll: 0 });
// S12 сусід. мокрий
cutTo(TM.susid - 0.1, DOORS);
push(TM.susid, TM.vyklykaly - TM.susid - 0.2, { dist: 2.15, yaw: -3 });
// S13 викликали майстра
cutTo(TM.vyklykaly - 0.12, { fx: -0.36, fy: 1.05, fz: -1.35, dist: 2.1, yaw: 6, h: 0.25, roll: -1 });
// S14 майстер: дві хвилини. готово
cutTo(TM.maister - 0.1, { fx: 1.25, fy: 1.05, fz: -1.45, dist: 2.5, yaw: -8, h: 0.35, roll: 1 });
push(TM.maister, TM.hotovo - TM.maister - 0.1, { dist: 2.2 });
shot(TM.hotovo - 0.05, 0.3, { fx: PLUMB.x, dist: 1.6 }, 'power3.out');
// S15 тепер кран не капає
cutTo(TM.teper - 0.1, TAPCU);
push(TM.teper, TM.kapaie2 - TM.teper - 0.15, { dist: 0.7 });
// S16 капає тільки сусід
cutTo(TM.kapaie2 - 0.1, { fx: -2.3, fy: 1.15, fz: -2.25, dist: 1.6, yaw: 4, h: 0.15, roll: -1 });
push(TM.kapaie2, TM.yizhak - TM.kapaie2 - 0.15, { dist: 1.4 });
// S17 їжак-терка тримає відро
cutTo(TM.yizhak - 0.1, { fx: 2.0, fy: 0.2, fz: -1.55, dist: 1.2, yaw: -8, h: 0.55, roll: 0 });
push(TM.yizhak, TM.pro + 0.9 - TM.yizhak, { dist: 1.0 });
// S18 фінал
cutTo(TM.pro + 0.95, { ...RING, dist: 3.4, yaw: -12, h: 0.5 });
push(TM.pro + 0.95, DUR - TM.pro - 0.95, { dist: 3.9, yaw: -18 });
tl.set({}, {}, DUR);
