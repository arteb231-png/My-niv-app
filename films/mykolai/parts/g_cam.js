
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const WIDE = { fx: -0.45, fy: 1.05, fz: -1.6, dist: 3.4, yaw: 0, h: 0.4, roll: 0 };
const MYCU = { fx: MYKC.x + 0.05, fy: 1.55, fz: MYKC.z, dist: 1.9, yaw: 4, h: 0.15, roll: -1 };
// S1 «Кіро! Міро! Привіт!» — Миколай з'являється в нічній кімнаті
cutTo(0, { ...WIDE, dist: 3.8 });
push(0, TM.tse - 0.15, { dist: 3.2 });
// S2 «Це я — Святий Миколай»
cutTo(TM.tse - 0.1, MYCU);
push(TM.tse, TM.pryishov - TM.tse - 0.2, { dist: 1.65 });
// S3 «прийшов уночі, поки ви солодко спали» — ліжечка
cutTo(TM.pryishov - 0.1, { fx: -1.7, fy: 0.62, fz: -1.95, dist: 2.1, yaw: 4, h: 0.85, roll: 1 });
shot(TM.pryishov + 0.2, TM.vse - TM.pryishov - 0.5, { fx: 0.35, dist: 2.4, yaw: -4, roll: -1 }, 'sine.inOut');
// S4 «я все знаю…» — список добрих справ
cutTo(TM.vse - 0.1, { ...MYCU, dist: 2.3 });
push(TM.vse, TM.obiim - TM.vse - 0.2, { dist: 2.0 });
// S5 «і міцно обіймалися»
cutTo(TM.obiim - 0.1, { fx: -0.4, fy: 0.62, fz: -1.0, dist: 1.6, yaw: 0, h: 0.35, roll: 0 });
// S6 ранок: «зазирніть під подушки — там подарунки!»
cutTo(MORN, { fx: -0.45, fy: 0.75, fz: -1.65, dist: 3.5, yaw: 0, h: 0.6, roll: 0 });
push(MORN, TM.kiry - MORN - 0.15, { dist: 3.1 });
cutTo(TM.kiry - 0.08, { fx: BEDKF.x, fy: 0.62, fz: BEDKF.z, dist: 1.35, yaw: 8, h: 0.35, roll: -1 });
cutTo(TM.miry - 0.08, { fx: BEDMF.x, fy: 0.62, fz: BEDMF.z, dist: 1.35, yaw: -8, h: 0.35, roll: 1 });
// S7 помічник-їжачок із цукерками й морквою
cutTo(TM.pomichnyk - 0.1, { fx: -0.85, fy: 0.35, fz: -0.75, dist: 2.2, yaw: 10, h: 0.7, roll: 0 });
push(TM.pomichnyk, TM.snihovyka - TM.pomichnyk - 0.2, { dist: 1.8 });
// S8 «для сніговика» — підвіконня
cutTo(TM.snihovyka - 0.1, { fx: SNOWP.x, fy: SNOWP.y + 0.18, fz: SNOWP.z, dist: 0.95, yaw: -6, h: 0.25, roll: 0 });
// S9 побажання — усі разом
cutTo(TM.rostit - 0.1, { fx: -0.2, fy: 0.95, fz: -1.3, dist: 3.0, yaw: 0, h: 0.35, roll: 0 });
push(TM.rostit, TM.zi - TM.rostit - 0.15, { dist: 2.6 });
// S10 «Зі святом!» — фінал
cutTo(TM.zi - 0.08, { fx: -0.2, fy: 1.3, fz: -1.3, dist: 3.3, yaw: 0, h: 0.3, roll: 0 });
push(TM.zi, DUR - TM.zi, { dist: 3.6 });
tl.set({}, {}, DUR);
