
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0, follow: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, { follow: 0, ...o }, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const C = PX + 3.1; // колона з табличкою
// S0 парковка −2: машина заїжджає
cutTo(0, { fx: PX + 1.0, fy: 1.0, fz: -0.6, dist: 6.2, yaw: 38, h: 0.55, roll: -1 });
push(0, 2.2, { dist: 5.4, yaw: 32 });
// S1 герой: «п'ять хвилин»
cutTo(2.2, { fx: P_SIGN.x - 0.1, fy: 1.45, fz: 0.2, dist: 3.1, yaw: 14, h: 0.15, roll: 1 });
push(2.2, TM.parkovka - 2.4, { dist: 2.6, fz: 0.5 });
// S2 табличка «−2 ЖОВТИЙ БАНАН»
cutTo(TM.parkovka - 0.06, { fx: C, fy: 1.55, fz: 0, dist: 1.7, yaw: 4, h: 0.0, roll: 0 });
push(TM.parkovka, TM.zapam - TM.parkovka - 0.15, { dist: 1.3 });
// S3 «запам'ятав. Майже.»
cutTo(TM.zapam - 0.12, { fx: P_SIGN.x + 0.1, fy: 1.5, fz: P_SIGN.z, dist: 2.5, yaw: -10, h: 0.1, roll: -1 });
shot(TM.mayzhe - 0.05, 0.35, { dist: 1.9 }, 'power3.out');
// S4 атріум ТРЦ: поштомат на третьому… (видно балкон)
cutTo(TM.poshtomat - 0.06, { fx: 0.4, fy: 2.7, fz: -1.6, dist: 8.2, yaw: 10, h: -0.35, roll: 0 });
push(TM.poshtomat, TM.mapa - TM.poshtomat - 0.1, { dist: 7.2, yaw: 4 });
// S5 мапа «ВИ ТУТ» через плече
cutTo(TM.mapa - 0.06, { fx: -2.1, fy: 1.2, fz: 1.15, dist: 1.75, yaw: 22, h: 0.18, roll: 1 });
push(TM.mapa, TM.movchyt - TM.mapa - 0.15, { dist: 1.45, yaw: 18 });
// S6 мапа мовчить
cutTo(TM.movchyt - 0.08, { fx: P_MAP.x, fy: 1.5, fz: P_MAP.z, dist: 2.5, yaw: -14, h: 0.1, roll: -1 });
// S7–S8 ескалатор угору / вниз: камера йде за героєм
cutTo(17.0, { follow: 1, dist: 4.6, yaw: 6, h: 0.15, roll: 0 });
cutTo(18.8, { follow: 1, dist: 4.3, yaw: -8, h: 0.2, roll: 1 });
// S9 знову фонтан
cutTo(20.3, { fx: 0.8, fy: 1.2, fz: 1.1, dist: 4.4, yaw: 28, h: 0.35, roll: -1 });
push(20.3, TM.fontan2 - 20.4, { dist: 3.9 });
// S10 риба: «впізнає»
cutTo(TM.fontan2 - 0.06, { fx: 0.0, fy: 1.42, fz: 0.6, dist: 1.25, yaw: 22, h: 0.05, roll: 0 });
push(TM.fontan2, TM.vpiznaye - TM.fontan2 - 0.1, { dist: 1.0 });
// S11 реакція героя
cutTo(TM.vpiznaye - 0.06, { fx: P_FTN.x, fy: 1.45, fz: P_FTN.z, dist: 2.5, yaw: 28, h: 0.12, roll: 1 });
// S12 запах кориці
cutTo(TM.zapakh - 0.12, { fx: -2.9, fy: 1.35, fz: -1.7, dist: 4.1, yaw: 16, h: 0.3, roll: -1 });
push(TM.zapakh, TM.odna - TM.zapakh - 0.2, { dist: 3.6 });
// S13 «одна булочка — не страшно»
cutTo(TM.odna - 0.1, { fx: P_SNIFF.x, fy: 1.5, fz: P_SNIFF.z, dist: 2.5, yaw: -24, h: 0.1, roll: 1 });
// S14 черга
cutTo(TM.bulochka2 - 0.3, { fx: -4.3, fy: 1.3, fz: -2.5, dist: 4.6, yaw: 10, h: 0.35, roll: 0 });
push(TM.bulochka2, TM.rozprodazh - TM.bulochka2 - 0.2, { dist: 3.9, fx: -3.6 });
// S15 РОЗПРОДАЖ!
cutTo(TM.rozprodazh - 0.06, { fx: -1.8, fy: 1.45, fz: -2.6, dist: 3.1, yaw: 6, h: 0.15, roll: -2 });
shot(TM.minus2, 0.3, { dist: 2.4, roll: 1 }, 'power3.out');
// S16 сорочка
cutTo(TM.sorochka - 0.12, { fx: P_SALE.x + 0.15, fy: 1.45, fz: P_SALE.z, dist: 2.3, yaw: -10, h: 0.1, roll: 1 });
push(TM.sorochka, TM.masazhne - TM.sorochka - 0.2, { dist: 2.0 });
// S17 масажне крісло
cutTo(TM.masazhne - 0.12, { fx: 2.7, fy: 1.1, fz: 1.3, dist: 4.2, yaw: -10, h: 0.35, roll: -1 });
push(TM.masazhne, TM.sorok - TM.masazhne, { dist: 3.6 });
shot(TM.sorok, 1.2, { fx: P_CHAIR.x + 0.2, fy: 1.05, fz: P_CHAIR.z, dist: 2.6, yaw: -4 });
// S18 прокинувся
cutTo(TM.prokynuvsya - 0.08, { fx: P_CHAIR.x, fy: 1.05, fz: P_CHAIR.z, dist: 1.9, yaw: 4, h: 0.25, roll: 1 });
// S19 телефон (панель згори кадру)
cutTo(TM.telefon - 0.08, { fx: P_CHAIR.x, fy: 1.62, fz: P_CHAIR.z, dist: 2.5, yaw: -6, h: 0.05, roll: -1 });
push(TM.telefon, TM.posylku2 - TM.telefon - 0.2, { dist: 2.3 });
// S20 поштомат на верхньому поверсі
cutTo(TM.posylku2 - 0.1, { fx: 0.1, fy: SLAB + 1.2, fz: -3.5, dist: 3.7, yaw: 10, h: 0.25, roll: 1 });
push(TM.posylku2, TM.useredyni - TM.posylku2 - 0.1, { dist: 3.2 });
// S21 коробка: усередині — їжак
cutTo(TM.useredyni - 0.06, { fx: P_LOCK.x + 0.05, fy: SLAB + 0.95, fz: -3.0, dist: 1.4, yaw: 6, h: 0.25, roll: 0 });
shot(TM.yizhakterka - 0.05, 0.3, { dist: 1.15 }, 'power3.out');
// S22 «замовлений о третій ночі» + думка
cutTo(TM.zamovl - 0.08, { fx: P_LOCK.x + 0.25, fy: SLAB + 1.6, fz: P_LOCK.z, dist: 2.7, yaw: 8, h: 0.05, roll: -1 });
push(TM.zamovl, TM.yizhak - TM.zamovl - 0.2, { dist: 2.4 });
// S23 їжак пам'ятає
cutTo(TM.yizhak - 0.06, { fx: P_LOCK.x + 0.05, fy: SLAB + 1.05, fz: -2.95, dist: 0.85, yaw: 12, h: 0.12, roll: 0 });
push(TM.yizhak, TM.a - TM.yizhak - 0.1, { dist: 0.75 });
// S24 парковка −3
cutTo(TM.a - 0.08, { fx: PX + 1.2, fy: 1.2, fz: 0.6, dist: 5.2, yaw: -18, h: 0.4, roll: 1 });
// S25 табличка «−3 ЗЕЛЕНИЙ АНАНАС»
cutTo(TM.minus3 - 0.06, { fx: C, fy: 1.55, fz: 0, dist: 1.7, yaw: 4, h: 0.0, roll: 0 });
push(TM.minus3, TM.zdayetsya - TM.minus3 - 0.15, { dist: 1.25 });
// S26 «Здається.»
cutTo(TM.zdayetsya - 0.1, { fx: P_END.x, fy: 1.5, fz: P_END.z, dist: 2.5, yaw: 10, h: 0.1, roll: -1 });
push(TM.zdayetsya, DUR - TM.zdayetsya, { dist: 2.2 });
tl.set({}, {}, DUR);
