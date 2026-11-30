// «Ще 5 хвилин» — 65.5 s. One narration beat = one shot; transitions are motivated (STYLE §6).
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1965; // 65.5 s

// Subtitles: 1–2 words, a short service word sticks to the next one (STYLE §8, rev. 3)
const SERVICE = /^(«?)(о|а|і|й|у|в|з|за|на|до|не|як|та|що|чи|якщо|коли|потім|тут|так|під|її|він|його|через|перед)$/i;
export const SUBS = [];
{
  let cur = [];
  const flush = () => { if (cur.length) { SUBS.push({ f0: Math.round(cur[0].start * FPS), text: cur.map(w => w.text).join(' ') }); cur = []; } };
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    const service = cur.length === 1 && SERVICE.test(cur[0].text.replace(/[.,:!?»]/g, ''));
    if (cur.length && !(service && cur.length < 3)) flush();
    cur.push(w);
    if (/[.,:!?»]$/.test(w.text)) flush();
    else if (cur.length === 2 && !SERVICE.test(w.text)) flush();
  }
  flush();
  for (let i = 0; i < SUBS.length; i++) SUBS[i].f1 = i + 1 < SUBS.length ? SUBS[i + 1].f0 - 1 : TOTAL - 1;
}

const S = (id, f0, f1, extra = {}) => ({ id, f0, f1, ...extra });
// One place or action = one shot; narration phrases are beats inside it (STYLE §6, rev. 4).
export const SHOTS = [
  // hook: 07:00, the alarm, the button on top
  S('B_open', 0, 30), S('B_ring', 31, 100), S('B_tilt', 101, 150), S('B_btn', 151, 196), S('B_press', 197, 223), S('B_whisper', 224, 290), S('B_growl', 291, 330),
  S('B_705', 331, 377), S('B_710', 378, 418),
  // the deal with tomorrow's Dima
  S('B_deal1', 419, 470), S('B_deal2', 471, 521), S('S_run', 522, 575), S('S_bus', 576, 605), S('S_angry', 606, 631),
  // 08:40
  S('B_840', 632, 661), S('B_fly', 662, 700), S('B_sock', 701, 723),
  // the pivot → studio
  S('X_q', 724, 798), S('D_title', 799, 854, { lightIn: 10 }), S('D_fog1', 855, 924), S('D_fog2', 925, 998),
  S('D_pair1', 999, 1081), S('D_pick1', 1082, 1119), S('D_pair2', 1120, 1211), S('D_pick2', 1212, 1250), S('D_same', 1251, 1282), S('D_flare', 1283, 1327),
  S('D_sleep', 1328, 1380), S('D_late1', 1381, 1426), S('D_late2', 1427, 1469),
  // what helps
  S('T_q', 1470, 1495), S('T_carry', 1496, 1567), S('T_far', 1568, 1603), S('T_stand', 1604, 1636), S('T_awake', 1637, 1692),
  // next morning
  S('F_next', 1693, 1740), S('F_off', 1741, 1775), S('F_cry', 1776, 1827), S('F_btn', 1828, 1964),
];
export const CUE = {
  RING0: 31, PRESS1: 208, WHISPER: 262, GROWL: 307, RING2: 331, PRESS2: 360, RING3: 378, PRESS3: 402, SCROLL: 428, SIGN: 470, FLYOUT: 492,
  BUS: 584, RING840: 632, LEAP: 668, SLAM: 708, QPOP: 745, TITLE: 810, FLARE1: 943, CHECK1: 1096, CHECK2: 1226, FLARE2: 1308,
  PUT: 1548, RING4: 1568, STAND: 1612, AWAKE: 1672, RING5: 1700, OFF: 1748, CRY: 1792, BTN: 1895,
};
