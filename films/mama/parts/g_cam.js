
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const CU = (p, yaw, fy = 1.15, dist = 1.6) => ({ fx: p.x + 0.04, fy: fy + p.y, fz: p.z, dist, yaw, h: 0.2, roll: -1 });
const RING = { fx: -1.75, fy: 1.0, fz: -1.7, dist: 2.9, yaw: 18, h: 0.45, roll: -2 };
const CLOCK = { fx: -0.95, fy: 2.22, fz: -2.37, dist: 1.05, yaw: 4, h: 0.0, roll: 0 };
const BAGS = { fx: -2.05, fy: 0.45, fz: -1.2, dist: 2.1, yaw: 24, h: 0.5, roll: 1 };
// S0 холодний початок: 21:00, двері, шість сумок
cutTo(0, RING);
push(0, TM.chotyry - 0.1, { dist: 2.5, yaw: 12 });
cutTo(TM.chotyry - 0.1, CU(DOOR, 10, 1.15, 1.7));
cutTo(TM.sumkamy - 0.65, BAGS);
push(TM.sumkamy - 0.65, RW0 - TM.sumkamy + 0.65, { dist: 1.85 });
shot(RW0, RW1 - RW0, { dist: 2.6, yaw: 36, roll: 5 }, 'power2.in');
// S1 чотири години тому: заходить із ліками
cutTo(RW1, { fx: -2.2, fy: 1.05, fz: -2.3, dist: 2.9, yaw: 8, h: 0.3, roll: 1 });
push(RW1, TM.khvylynku2 - RW1 - 0.1, { dist: 2.5 });
cutTo(TM.khvylynku2 - 0.1, CU(DOOR, 12));
cutTo(TM.navit - 0.08, { fx: DOOR.x, fy: 0.95, fz: DOOR.z, dist: 2.2, yaw: -10, h: 0.3, roll: 1 });
push(TM.navit, TM.sidai - TM.navit - 0.1, { dist: 1.9 });
// S2 «Сідай, поїж» — мама
cutTo(TM.sidai - 0.1, CU(MDOOR, -8, 1.1, 1.6));
// S3 стіл: «не голодний» → борщ, котлети, вареники
cutTo(12.92, { fx: 0.35, fy: 0.95, fz: -0.6, dist: 2.6, yaw: 4, h: 0.4, roll: 0 });
cutTo(TM.borshch - 0.1, { fx: 0.6, fy: 0.8, fz: -0.35, dist: 1.5, yaw: 0, h: 0.95, roll: 0 });
push(TM.borshch, TM.schud - TM.borshch - 0.15, { dist: 1.3, yaw: 6 });
cutTo(TM.schud - 0.1, CU(MTAB, 10));
// S4 чай, пиріг, новини
cutTo(TM.potim - 0.1, { fx: 0.3, fy: 0.9, fz: -0.6, dist: 2.4, yaw: 10, h: 0.35, roll: 1 });
cutTo(TM.pyrih - 0.1, { fx: 1.02, fy: 0.82, fz: -0.13, dist: 0.9, yaw: -8, h: 0.45, roll: 0 });
cutTo(TM.novyny - 0.1, { fx: MSIT.x + 0.2, fy: 1.05, fz: MSIT.z, dist: 1.9, yaw: 18, h: 0.15, roll: -1 });
push(TM.novyny, TM.kozu - TM.novyny - 0.15, { dist: 1.7 });
cutTo(TM.kozu - 0.1, CU(SIT, -8, 1.0, 1.5));
// S5 телевізор → розетка → увімкнувся
cutTo(TM.hlian - 0.1, { fx: 3.0, fy: 0.9, fz: 1.0, dist: 2.6, yaw: -62, h: 0.3, roll: 1 });
cutTo(TM.vymknenyi - 0.1, { fx: 3.52, fy: 0.32, fz: 1.2, dist: 0.8, yaw: -75, h: 0.55, roll: 0 });
cutTo(TM.rozetky + 0.25, { fx: 3.15, fy: 0.82, fz: 0.75, dist: 1.15, yaw: -86, h: 0.05, roll: 0 });
// S6 антресоль
cutTo(TM.nu - 0.1, { fx: -2.2, fy: 1.95, fz: -2.15, dist: 3.0, yaw: 12, h: 0.25, roll: -1 });
shot(TM.banky - 0.05, 0.3, { dist: 2.3 }, 'power3.out');
// S7 мама сміється
cutTo(TM.mama - 0.1, { fx: MSIT.x + 0.05, fy: 0.95, fz: MSIT.z, dist: 1.6, yaw: 14, h: 0.2, roll: 0 });
push(TM.mama, TM.davno - TM.mama - 0.15, { dist: 1.45 });
cutTo(TM.davno - 0.1, CU(SIT, -6, 0.95, 1.5));
push(TM.davno, TM.deviatii - TM.davno - 0.2, { dist: 1.3 });
// S8 дев'ята, куртка, гостинці
cutTo(TM.deviatii - 0.1, CLOCK);
cutTo(TM.zastibaie - 0.1, CU(DOOR, 8));
cutTo(TM.bilia - 0.1, BAGS);
push(TM.bilia, TM.zakhod - TM.bilia - 0.15, { dist: 2.5, yaw: 28 });
cutTo(TM.zakhod - 0.1, CU(MDOOR, -10, 1.1, 1.5));
// S9 кільце: той самий кадр, що на початку
cutTo(TM.obitsiaie - 0.12, { ...RING, dist: 2.6, yaw: 14 });
// S10 їжак-терка в сумці з котлетами
cutTo(TM.sumtsi - 0.1, { fx: -1.95, fy: 0.35, fz: -0.95, dist: 0.95, yaw: 15, h: 0.3, roll: 0 });
push(TM.sumtsi, TM.mama2 - TM.sumtsi - 0.15, { dist: 0.8 });
cutTo(TM.mama2 - 0.1, { ...RING, dist: 2.3, yaw: 10 });
push(TM.mama2, DUR - TM.mama2, { dist: 3.1, yaw: 20 });
tl.set({}, {}, DUR);
