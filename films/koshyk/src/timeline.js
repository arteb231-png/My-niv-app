// «Кошик» — 65.5 s. One narration beat = one shot; transitions are motivated (STYLE §6).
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
  // hook: two years ago, the click; the goods move in
  S('R_add', 0, 57), S('C_sneak', 58, 83), S('C_forgot', 84, 108), S('C_live', 109, 166), S('C_flam', 167, 205),
  // every morning: the timer and the sign
  S('C_morning', 206, 262), S('C_timerCU', 263, 335), S('C_sign', 336, 409),
  // Vika at the laptop
  S('R_open', 410, 449), S('R_heart', 450, 483), S('R_finger', 484, 544), S('R_close', 545, 584),
  // zero… and again
  S('C_zero', 585, 637), S('C_restart', 638, 697), S('C_restartCU', 698, 743), S('C_whisper', 744, 827), S('C_spring', 828, 913),
  // the pivot → studio
  S('X_q', 914, 959), S('D_title', 960, 1005, { lightIn: 10 }), S('D_brain1', 1006, 1042), S('D_brain2', 1043, 1100),
  S('D_scale1', 1101, 1166), S('D_scale2', 1167, 1226), S('D_alarm', 1227, 1300), S('D_logic', 1301, 1363), S('D_relief', 1364, 1452),
  // the test
  S('T_check', 1453, 1546), S('T_screen', 1547, 1636), S('T_curtain', 1637, 1672),
  // out; the cart exhales; and again
  S('R_shut', 1673, 1708), S('O_walk', 1709, 1758), S('C_freeze', 1759, 1815), S('C_exhale', 1816, 1857), S('C_again', 1858, 1903), S('C_end', 1904, 1964),
];
export const CUE = {
  CLICK: 46, DROP: 60, LAMP: 150, FLAM: 172, BOARD: 222, SIGN: 345,
  OPEN: 418, BEAT: [452, 462, 472], CLOSE: 556, ZERO: 609, RESTART: 652, WHISPER: 762, SPRING: 900,
  TITLE: 970, ALARM: 1065, LOSS: 1110, GAIN: 1174, X2: 1137, SIREN: 1235, LOGIC: 1340, RELIEF: 1435,
  LIDSHUT: 1490, FLIP: 1525, CURTAIN: 1645, SHUT: 1682, FREEZE: 1790, EXHALE: 1832, BLINK: 1886, BLINK2: 1910,
};
