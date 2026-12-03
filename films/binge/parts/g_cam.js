
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const HX = SIT.x, HZ = SIT.z;
const PANEL_SHOT = (yaw) => ({ fx: HX + 0.15, fy: 1.8, fz: HZ, dist: 2.8, yaw, h: 0.1, roll: 1 });
const CU = (yaw) => ({ fx: HX + 0.05, fy: 1.1, fz: HZ, dist: 2.1, yaw, h: 0.25, roll: -1 });
const CLOCK = { fx: -0.95, fy: 2.22, fz: -2.37, dist: 1.05, yaw: 4, h: 0.0, roll: 0 };
const TV = { fx: -0.2, fy: 1.02, fz: 3.25, dist: 2.1, yaw: 180, h: 0.18, roll: 0 };
// S0 23:00, вітальня: «тільки одну серію»
cutTo(0, { fx: -0.2, fy: 1.0, fz: -1.3, dist: 3.9, yaw: 12, h: 0.45, roll: -1 });
push(0, TM.seriya - 0.1, { dist: 3.2, yaw: 6 });
// S1 серія скінчилась на найцікавішому → відлік (панель)
cutTo(TM.seriya - 0.05, PANEL_SHOT(-12));
push(TM.seriya, TM.vstyh - TM.seriya, { dist: 2.55, yaw: -6 });
// S2 «не встиг. Чесно.»
cutTo(TM.vstyh - 0.08, CU(8));
push(TM.vstyh, TM.druha - TM.vstyh - 0.1, { dist: 1.85 });
// S3 монтаж: друга, третя
cutTo(TM.druha - 0.05, { fx: -0.3, fy: 1.0, fz: -1.3, dist: 3.4, yaw: -18, h: 0.4, roll: 2 });
cutTo(TM.tretia - 0.05, { fx: HX, fy: 1.05, fz: HZ, dist: 2.4, yaw: 22, h: 0.3, roll: -2 });
// S4 попкорн / чипси (зверху)
cutTo(TM.popkorn - 0.08, { fx: -0.62, fy: 0.55, fz: -0.85, dist: 0.95, yaw: -6, h: 0.75, roll: 0 });
cutTo(TM.chypsy - 0.08, { fx: -0.36, fy: 0.6, fz: -0.78, dist: 0.9, yaw: 14, h: 0.55, roll: 1 });
// S5 «терпіння — ні»
cutTo(TM.terpinnia - 0.08, CU(-6));
shot(TM.terpinnia, 0.35, { dist: 1.6 }, 'power3.out');
// S6 опівночі: годинник → «остання»
cutTo(TM.opivnochi - 0.08, CLOCK);
cutTo(TM.ostannia - 0.12, { fx: HX + 0.1, fy: 1.15, fz: HZ, dist: 2.5, yaw: 10, h: 0.3, roll: -1 });
cutTo(TM.pershiy - 0.1, CLOCK);
cutTo(TM.tochno - 0.15, { fx: HX + 0.05, fy: 1.1, fz: HZ, dist: 2.0, yaw: -10, h: 0.25, roll: 1 });
// S7 повороти сюжету (панель)
cutTo(TM.znyk - 0.12, PANEL_SHOT(10));
push(TM.znyk, TM.chetvertiy - TM.znyk - 0.1, { dist: 2.5, yaw: 4 });
// S8 04:00 → «Ви ще дивитесь?»
cutTo(TM.chetvertiy - 0.05, CLOCK);
cutTo(TM.spytav - 0.1, PANEL_SHOT(-10));
// S9 сором
cutTo(TM.yomu - 0.08, CU(6));
push(TM.yomu, TM.pered2 - TM.yomu - 0.1, { dist: 1.8 });
// S10 «перед телевізором» — зворотний план: телевізор питає
cutTo(TM.pered2 - 0.1, TV);
push(TM.pered2, TM.natysnuv - TM.pered2 - 0.1, { dist: 1.7 });
// S11 пошепки: «Так» (панель)
cutTo(TM.natysnuv - 0.1, PANEL_SHOT(8));
push(TM.natysnuv, TM.shostiy - TM.natysnuv - 0.1, { dist: 2.5 });
// S12 06:00 будильник: загальний план, світанок
cutTo(TM.shostiy - 0.05, { fx: -1.0, fy: 0.95, fz: -1.5, dist: 3.4, yaw: 22, h: 0.45, roll: -1 });
// S13 кінець сезону
cutTo(TM.sezon - 0.08, TV);
// S14 «він — теж»
cutTo(TM.tezh - 0.3, { fx: HX + 0.15, fy: 1.0, fz: HZ, dist: 2.6, yaw: 4, h: 0.4, roll: 0 });
push(TM.tezh, TM.vrantsi - TM.tezh - 0.1, { dist: 2.3 });
// S15 вранці: дружина в дверях
cutTo(TM.vrantsi - 0.1, { fx: -2.3, fy: 1.35, fz: -2.7, dist: 2.3, yaw: 22, h: 0.15, roll: -1 });
push(TM.vrantsi, TM.ne - TM.vrantsi - 0.2, { dist: 2.0 });
// S16 «не пам'ятає»
cutTo(TM.ne - 0.12, CU(-8));
// S17 їжак-терка пам'ятає
cutTo(TM.pamyataye2 - 0.1, { fx: 0.12, fy: 0.55, fz: -0.74, dist: 1.05, yaw: 12, h: 0.62, roll: 0 });
push(TM.pamyataye2, TM.chekaye - TM.pamyataye2 - 0.2, { dist: 0.85 });
// S18 «чекає другий сезон» (панель) і фінал
cutTo(TM.chekaye - 0.15, { fx: -0.25, fy: 1.75, fz: -1.2, dist: 3.1, yaw: 6, h: 0.1, roll: 0 });
push(TM.chekaye, DUR - TM.chekaye, { dist: 2.8 });
tl.set({}, {}, DUR);
