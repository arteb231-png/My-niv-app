
// ================= камера =================
const tl = gsap.timeline({ paused: true });
const CAM = { fx: 0, fy: 1.2, fz: 0, dist: 5, yaw: 0, h: 0.4, roll: 0 };
const shot = (at, dur, o, e = 'power2.inOut') => tl.to(CAM, { ...o, duration: dur, ease: e }, at);
const cutTo = (at, o) => tl.set(CAM, o, at);
const push = (at, dur, o) => tl.to(CAM, { ...o, duration: dur, ease: 'sine.inOut' }, at);
const MCU = { fx: MC.x, fy: 1.15, fz: MC.z, dist: 1.8, yaw: 0, h: 0.05, roll: 0 };
const SOLOC = { fx: SOLO.x, fy: 1.25, fz: SOLO.z, dist: 2.0, yaw: 0, h: 0.1, roll: 0 };
const GROUP = { fx: -0.1, fy: 1.05, fz: -1.15, dist: 3.5, yaw: 0, h: 0.4, roll: 0 };
// S0 ніч: усі ожили
cutTo(0, { ...GROUP, fz: -1.0, dist: 3.9 }); push(0, TM.marko - 0.2, { dist: 3.3 });
// S1 Марко
cutTo(TM.marko - 0.1, MCU); push(TM.marko, TM.zranku - TM.marko - 0.2, { dist: 1.55 });
// S2 кухня: прапрадід п'є какао
cutTo(TM.zranku - 0.1, { fx: 1.65, fy: 0.95, fz: -0.5, dist: 2.7, yaw: -10, h: 0.3, roll: 0 });
cutTo(TM.praprad - 0.05, { fx: KZT.x, fy: 1.05, fz: KZT.z, dist: 1.6, yaw: -6, h: 0.15, roll: 0 });
cutTo(TM.kakao - 0.08, { fx: 1.65, fy: 1.0, fz: -0.55, dist: 2.3, yaw: -8, h: 0.25, roll: 2 });
// S3 за вікном
cutTo(TM.viknom - 0.05, { ...SOLOC, dist: 2.3 }); push(TM.viknom, 2.5, { dist: 1.9 });
cutTo(TM.pecherna - 0.1, { ...SOLOC, yaw: 8, roll: -2 });
cutTo(TM.rymlianyn - 0.1, { ...SOLOC, yaw: -8, roll: 2 });
// S4 Марко-детектив
cutTo(TM.dorosli - 0.1, { ...MCU, dist: 2.0 }); push(TM.dorosli, TM.mahiia - TM.dorosli - 0.2, { dist: 1.6 });
cutTo(TM.mahiia - 0.05, { fx: KZT.x, fy: 1.05, fz: KZT.z, dist: 1.6, yaw: 6, h: 0.15, roll: 0 });
cutTo(TM.versiia2 - 0.05, { ...MCU, yaw: 10, dist: 1.7 });
cutTo(TM.versiia3 - 0.05, { ...MCU, yaw: -6, dist: 1.9 }); push(TM.versiia3, TM.liudy2 - TM.versiia3 - 0.2, { dist: 1.45 });
// S5 усі згадували своїх
cutTo(TM.liudy2 - 0.05, GROUP); push(TM.liudy2, TM.praprad3 - TM.liudy2 - 0.2, { dist: 3.1 });
cutTo(TM.praprad3 - 0.1, { fx: GW.kz.x, fy: 1.35, fz: GW.kz.z, dist: 1.75, yaw: 0, h: 0.1, roll: 0 }); push(TM.praprad3, TM.uvecheri - TM.praprad3 - 0.2, { dist: 1.5 });
// S6 увечері всі зникли; порожня чашка
cutTo(TM.uvecheri - 0.05, GROUP);
cutTo(TM.chashka - 0.1, { fx: cup.position.x, fy: TOP + 0.08, fz: cup.position.z, dist: 0.8, yaw: -10, h: 0.25, roll: 0 }); push(TM.chashka, 1.8, { dist: 0.65 });
// S7 справу розкрито
cutTo(TM.dopysav - 0.1, { ...MCU, dist: 1.9 }); push(TM.dopysav, DUR - TM.dopysav, { dist: 2.2 });
tl.set({}, {}, DUR);
