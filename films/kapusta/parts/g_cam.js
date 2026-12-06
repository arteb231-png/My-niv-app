
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const VCU = { fx: 1.98, fy: 1.35, fz: -0.55, dist: 2.4, yaw: 0, h: 0.15, roll: 0 };
const WIDE = { fx: 1.95, fy: 1.1, fz: -0.4, dist: 3.4, yaw: 0, h: 0.3, roll: 0 };
const cu = (p, fy, dist, yaw = 0, roll = 0) => ({ fx: p.x, fy, fz: p.z, dist, yaw, h: 0.08, roll });
// S0 Валєрчік варить
cutTo(0, VCU); push(0, TM.druh - 0.8, { dist: 2.0 });
// S1 Тьоп
cutTo(TM.druh - 0.65, cu(TP1, 0.85, 1.5, 12)); push(TM.druh - 0.6, TM.petr1 - TM.druh, { dist: 1.3 });
// S2 кличе
cutTo(TM.petr1 - 0.1, { ...WIDE, dist: 3.6 }); push(TM.petr1, 1.0, { dist: 3.1, roll: 2 }); push(TM.snizh1, 1.2, { roll: -2 });
// S3 Петрик примчав і з'їв
cutTo(TM.pershym - 0.1, { ...WIDE, fx: 1.5, dist: 3.8, roll: 0 });
cutTo(TM.podyv, { fx: 2.45, fy: 1.0, fz: -0.05, dist: 1.6, yaw: -15, h: 0.15, roll: 0 });
push(TM.try - 0.1, TM.porozh - TM.try + 0.1, { dist: 1.3, roll: 3 });
// S4 Тьоп кричить
cutTo(TM.petr2 - 0.1, cu(TP1, 0.85, 1.35, 10, -3)); push(TM.petr2, 2.5, { dist: 1.15 });
// S5 Петрик гикнув
cutTo(TM.lyshe - 0.1, cu(PETP, 0.85, 1.4, -10)); push(TM.lyshe, 3.0, { dist: 1.2 });
// S6 нова каструля; приходить Сніжана
cutTo(TM.dovelos - 0.1, VCU);
cutTo(TM.pryishla - 0.1, { ...WIDE, fx: 1.55, dist: 3.3 });
// S7 мороз
cutTo(TM.dopomozhu - 0.1, { fx: 1.65, fy: 1.05, fz: -0.05, dist: 1.9, yaw: 10, h: 0.1, roll: 0 });
cutTo(TM.zamerzla - 0.05, { fx: POT.x, fy: TOP + 0.25, fz: POT.z, dist: 1.05, yaw: 0, h: 0.35, roll: 0 }); push(TM.zamerzla, 1.6, { dist: 0.9 });
cutTo(TM.navit - 0.05, cu(TP2, 0.85, 1.5, -10)); push(TM.navit, 1.6, { dist: 1.3 });
// S8 Валєрчік куштує
cutTo(TM.val2 - 0.1, { ...cu(VAL, 1.55, 1.9), fz: -0.7 }); push(TM.val2, TM.druzi - TM.val2, { dist: 1.6 });
cutTo(TM.druzi - 0.05, { ...WIDE, fx: 1.8, dist: 3.0 }); push(TM.druzi, 2.4, { dist: 2.7 });
// S9 фінал
cutTo(FIN, { ...WIDE, fx: 2.0, dist: 3.5 });
cutTo(TM.zapysav - 0.1, cu(TP3, 0.85, 1.35, 12));
cutTo(TM.snizh3 - 0.1, { ...cu(SNF, 1.4, 1.6, 8), fz: -0.6 });
cutTo(TM.bo - 0.1, { ...WIDE, fx: 2.0, dist: 3.2 }); push(TM.bo, DUR - TM.bo, { dist: 3.7, h: 0.4 });
tl.set({}, {}, DUR);
