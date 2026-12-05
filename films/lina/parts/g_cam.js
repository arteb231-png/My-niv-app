
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const LCU = { fx: LC.x, fy: 1.42, fz: LC.z, dist: 1.85, yaw: 0, h: 0.1, roll: 0 };
// S1 «Це Ліна… сто ідей»
cutTo(0, LCU); push(0, TM.holovi - 0.2, { dist: 1.6 });
shot(TM.holovi - 0.1, 1.2, { dist: 2.4, fy: 1.35 });
// S2 малює / співає / танцює / вигадує
cutTo(TM.maliuie - 0.08, { ...LCU, dist: 1.75, yaw: -12, roll: 2 });
cutTo(TM.spivaie - 0.08, { ...LCU, dist: 1.5, yaw: 10, roll: -2 });
cutTo(TM.tantsiuie - 0.08, { ...LCU, fy: 1.1, dist: 2.7, yaw: 0, roll: 3 });
cutTo(TM.vyhaduie - 0.08, { ...LCU, fy: 1.55, dist: 1.6, yaw: -4, roll: 0 });
// S3 уроки, посуд, кімната
cutTo(TM.uroky - 0.1, { fx: TBL.x - 0.35, fy: 1.1, fz: TBL.z - 0.3, dist: 1.9, yaw: -10, h: 0.3, roll: 0 });
cutTo(TM.posud - 0.1, { fx: SINK.x - 0.2, fy: 1.15, fz: SINK.z + 0.1, dist: 1.9, yaw: -8, h: 0.25, roll: 0 });
cutTo(TM.kimnata - 0.1, { fx: 0.6, fy: 1.0, fz: -1.0, dist: 2.3, yaw: 4, h: 0.3, roll: 0 });
// S4 ніхто не помічає: усі дивляться на брата
cutTo(TM.nikhto - 0.25, { fx: 0.25, fy: 0.95, fz: -1.15, dist: 3.6, yaw: -8, h: 0.5, roll: 0 });
push(TM.nikhto, TM.brata - TM.nikhto - 0.2, { dist: 3.3 });
cutTo(TM.brata - 0.05, { fx: -0.1, fy: 0.5, fz: -0.62, dist: 1.5, yaw: 6, h: 0.3, roll: 0 });
push(TM.brata, TM.aploduiut - TM.brata - 0.2, { dist: 1.2 });
cutTo(TM.aploduiut - 0.1, { fx: -0.05, fy: 0.85, fz: -1.25, dist: 3.1, yaw: 0, h: 0.45, roll: 0 });
// S5 волейбол → мама
cutTo(TM.znaishla - 0.1, { fx: 0.1, fy: 1.35, fz: -0.95, dist: 1.8, yaw: 12, h: 0.1, roll: -2 });
cutTo(TM.daleko - 0.08, { fx: MOMS.x, fy: 0.92, fz: MOMS.z, dist: 1.45, yaw: 8, h: 0.2, roll: 0 });
push(TM.daleko, TM.studiia - TM.daleko - 0.3, { dist: 1.3 });
// S6 спів → тато
cutTo(TM.studiia - 0.15, { fx: 1.05, fy: 1.35, fz: -0.95, dist: 1.8, yaw: -12, h: 0.1, roll: 2 });
cutTo(TM.tezh - 0.08, { fx: DADS.x, fy: 0.95, fz: DADS.z, dist: 1.45, yaw: -8, h: 0.2, roll: 0 });
push(TM.tezh, TM.mohla - TM.tezh - 0.3, { dist: 1.3 });
// S7 могла б здатися — але не здалася
cutTo(TM.mohla - 0.1, { fx: -0.15, fy: 0.8, fz: -1.45, dist: 2.6, yaw: 0, h: 0.55, roll: 0 });
push(TM.mohla, TM.ale2 - TM.mohla - 0.1, { dist: 2.1 });
cutTo(TM.ale2 - 0.05, { fx: 0.3, fy: 1.35, fz: -0.95, dist: 2.1, yaw: 0, h: -0.15, roll: 0 });
push(TM.ale2, TM.hrebinets - TM.ale2 - 0.2, { dist: 1.55 });
// S8 монтаж: гребінець / ніч / сцена
cutTo(TM.hrebinets - 0.08, { ...LCU, dist: 1.45, yaw: 14, roll: -3 });
cutTo(NIGHT0, { fx: 0.95, fy: 1.2, fz: -1.75, dist: 1.9, yaw: -22, h: 0.2, roll: 0 });
push(NIGHT0, NIGHT1 - NIGHT0 - 0.1, { dist: 1.6 });
cutTo(NIGHT1, { fx: STG.x, fy: 1.05, fz: STG.z, dist: 2.7, yaw: 0, h: 0.3, roll: 2 });
push(NIGHT1, TM.subotu - NIGHT1 - 0.2, { dist: 2.3, roll: -2 });
// S9 субота: гірлянда й афіша
cutTo(TM.subotu - 0.1, { fx: -0.45, fy: 1.2, fz: -1.1, dist: 2.8, yaw: 8, h: 0.3, roll: 0 });
shot(TM.kontsert - 0.3, 0.8, { fx: -1.0, fy: 1.35, fz: -1.15, dist: 1.25, yaw: 4 });
// S10 першим прибіг брат, привів батьків
cutTo(TM.pershym - 0.1, { fx: -0.7, fy: 0.75, fz: 0.25, dist: 3.2, yaw: -25, h: 0.7, roll: 0 });
cutTo(TM.pryviv - 0.1, { fx: -0.2, fy: 0.85, fz: 0.75, dist: 1.9, yaw: 180, h: 0.3, roll: 0 });
// S11 концерт
cutTo(TM.zaspivala - 0.1, { fx: STG.x, fy: 1.15, fz: STG.z, dist: 2.9, yaw: 0, h: 0.35, roll: 0 });
push(TM.zaspivala, TM.vpershe - TM.zaspivala - 0.1, { dist: 2.3 });
cutTo(TM.vpershe - 0.05, { fx: -0.2, fy: 0.8, fz: 0.95, dist: 2.1, yaw: 180, h: 0.45, roll: 0 });
cutTo(TM.lino - 0.1, { fx: AUDM.x, fy: 1.0, fz: AUDM.z, dist: 1.45, yaw: 170, h: 0.15, roll: 0 });
cutTo(TM.ya - 0.08, { fx: STG.x, fy: 1.42, fz: STG.z, dist: 1.7, yaw: 0, h: 0.1, roll: 0 });
push(TM.ya, TM.yakshcho2 - TM.ya - 0.2, { dist: 1.4 });
// S12 фінал
cutTo(TM.yakshcho2 - 0.08, { fx: -0.25, fy: 0.95, fz: -0.25, dist: 3.6, yaw: 50, h: 0.55, roll: 0 });
push(TM.yakshcho2, DUR - TM.yakshcho2, { dist: 4.0, yaw: 44 });
tl.set({}, {}, DUR);
