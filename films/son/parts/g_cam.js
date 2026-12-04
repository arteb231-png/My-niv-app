
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const RING = { fx: -0.25, fy: 1.05, fz: -1.5, dist: 2.5, yaw: 6, h: 0.45, roll: -2 };
const CLOCK = { fx: -0.95, fy: 2.22, fz: -2.37, dist: 1.05, yaw: 4, h: 0.0, roll: 0 };
const FACE = { fx: -0.35, fy: 0.8, fz: -1.4, dist: 2.1, yaw: 6, h: 0.45, roll: -1 };
// S0 холодний початок: третя ночі
cutTo(0, RING);
push(0, RW0, { dist: 2.7, yaw: 3 });
shot(RW0, RW1 - RW0, { dist: 3.4, yaw: 14, roll: 5 }, 'power2.in');
// S1 десять годин тому: прийшов з роботи
cutTo(RW1, { fx: 0.3, fy: 1.05, fz: -1.1, dist: 2.5, yaw: -8, h: 0.35, roll: 1 });
push(RW1, TM.prylazhe - RW1 - 0.05, { dist: 2.2 });
// S2 приляже — на п'ять хвилин
cutTo(TM.prylazhe - 0.02, { fx: -0.1, fy: 0.85, fz: -1.5, dist: 3.2, yaw: 0, h: 0.4, roll: 0 });
push(TM.prylazhe, TM.vecheri - TM.prylazhe - 0.1, { dist: 2.2 });
// S3 до вечері — тарілка на столі
cutTo(TM.vecheri - 0.08, { fx: TBL.x - 0.15, fy: 0.85, fz: TBL.z - 0.08, dist: 1.0, yaw: -6, h: 0.45, roll: 0 });
// S4 телефон у руки: одне, друге, третє
cutTo(TM.telefon - 0.1, FACE);
push(TM.telefon, TM.padaie - TM.telefon - 0.1, { dist: 1.8 });
shot(TM.padaie - 0.05, 0.3, { dist: 1.45, fy: 0.78 }, 'power3.out');
// S5 засинає — загальний, темніє
cutTo(TM.zasynaie - 0.08, { ...RING, dist: 2.6 });
push(TM.zasynaie, TM.prokynuvsia - TM.zasynaie - 0.1, { dist: 2.9 });
// S6 прокинувся
cutTo(TM.prokynuvsia - 0.08, { fx: SITF.x, fy: 0.9, fz: SITF.z, dist: 1.8, yaw: -4, h: 0.3, roll: 2 });
cutTo(TM.hodynnyku - 0.1, CLOCK);
push(TM.hodynnyku, TM.prospav - TM.hodynnyku - 0.1, { dist: 0.9 });
// S7 проспав роботу! — біганина
cutTo(TM.prospav - 0.08, { fx: 0.2, fy: 1.05, fz: -0.95, dist: 2.1, yaw: -6, h: 0.3, roll: -2 });
cutTo(TM.sorochka - 0.05, { fx: -0.9, fy: 1.05, fz: -1.1, dist: 2.0, yaw: 10, h: 0.3, roll: 3 });
cutTo(TM.shkarpetky - 0.05, { fx: 0.15, fy: 0.9, fz: -0.95, dist: 2.0, yaw: -10, h: 0.4, roll: -3 });
cutTo(TM.zubna - 0.05, { fx: 1.3, fy: 1.1, fz: -1.45, dist: 1.9, yaw: -14, h: 0.3, roll: 2 });
cutTo(TM.kliuchi - 0.05, { fx: -2.0, fy: 1.1, fz: -2.0, dist: 2.2, yaw: 6, h: 0.3, roll: -1 });
// S8 а за вікном — вечір
cutTo(TM.vikno - 0.1, { fx: 1.6, fy: 1.45, fz: -1.9, dist: 2.5, yaw: -28, h: 0.1, roll: 0 });
push(TM.vikno, TM.vechora - TM.vikno - 0.05, { dist: 2.2 });
shot(TM.vechora - 0.05, 0.3, { fx: WINP.x, fy: 1.2, fz: WINP.z, dist: 1.5 }, 'power3.out');
// S9 вечерю проспав. сон — теж
cutTo(TM.vecheriu - 0.1, { fx: TBL.x - 0.4, fy: 0.95, fz: TBL.z - 0.2, dist: 2.0, yaw: -10, h: 0.45, roll: 0 });
push(TM.vecheriu, TM.rakhuie - TM.vecheriu - 0.2, { dist: 1.7 });
// S10 кільце: третя ночі, вівці
cutTo(TM.rakhuie - 0.1, RING);
push(TM.rakhuie, TM.vivtsi - TM.rakhuie - 0.1, { dist: 2.8 });
cutTo(TM.vivtsi - 0.08, { fx: -0.35, fy: 1.35, fz: -1.55, dist: 2.0, yaw: 4, h: 0.15, roll: 1 });
// S11 їжак-терка спить: «просто приліг»
cutTo(TM.yizhak - 0.1, { fx: HOGP.x, fy: HOGP.y + 0.1, fz: HOGP.z, dist: 0.95, yaw: 12, h: 0.3, roll: 0 });
push(TM.yizhak, TM.piat2 + 0.9 - TM.yizhak, { dist: 0.8 });
// S12 фінал
cutTo(TM.piat2 + 0.95, { ...RING, dist: 2.8 });
push(TM.piat2 + 0.95, DUR - TM.piat2 - 0.95, { dist: 3.4, yaw: 10 });
tl.set({}, {}, DUR);
