// «Люся і Василь» — 64.5 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1935; // 64.5 s (voice ends 63.37 s, last image holds, fade)

// Subtitles: 1–2 words, a short service word sticks to the next one (STYLE §8, rev. 3)
const SERVICE = /^(«?)(о|а|і|й|у|в|з|за|на|до|не|як|та|що|чи|якщо|коли|потім|тут|так|під|її|він|його|через|перед|їй|це|все|вже|цій|тож|про|пів)$/i;
export const SUBS = [];
{
  let cur = [];
  const flush = () => { if (cur.length) { SUBS.push({ f0: Math.round(cur[0].start * FPS), text: cur.map(w => w.text).join(' ') }); cur = []; } };
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    const service = cur.length === 1 && SERVICE.test(cur[0].text.replace(/[.,:!?»«]/g, ''));
    if (cur.length && !(service && cur.length < 3)) flush();
    cur.push(w);
    if (/[.,:!?»]$/.test(w.text)) flush();
    else if (cur.length === 2 && !SERVICE.test(w.text)) flush();
  }
  flush();
  for (let i = 0; i < SUBS.length; i++) SUBS[i].f1 = i + 1 < SUBS.length ? SUBS[i + 1].f0 - 1 : Math.min(TOTAL - 1, Math.round(WORDS[WORDS.length - 1].end * FPS) + 20);
}

const S = (id, f0, f1, extra = {}) => ({ id, f0, f1, ...extra });
// Takes (place + time) start at the ids in TAKE_STARTS; everything else inside a take is a camera glide, not a cut.
export const SHOTS = [
  // A: inside the bus — Lyusya and the new passport
  S('A_lyusya', 0, 62), S('A_pass', 63, 148), S('A_open', 149, 277),
  // B: outside — the dusty road, 12 km
  S('B_road', 278, 360), S('B_sign', 361, 423),
  // C: inside — half the village, Vasyl, the braid, the hinge
  S('C_aisle', 424, 539), S('C_vasyl', 540, 626), S('C_look', 627, 690), S('C_braid', 691, 885), S('C_love', 886, 1007), S('C_hinge', 1008, 1108), S('C_nu', 1109, 1212),
  // D: outside — the pothole
  S('D_hole', 1213, 1265),
  // E: inside — the passport flies, Vasyl reads, the dialogue
  S('E_fly', 1266, 1327), S('E_read', 1328, 1433), S('E_say', 1434, 1545), S('E_red', 1546, 1617), S('E_give', 1618, 1675),
  // F: outside — the bus stop
  S('F_stop', 1676, 1734),
  // G: years later — the stamp, the old couple
  S('G_stamp', 1735, 1830), S('G_old', 1831, 1934),
];
export const TAKE_STARTS = ['A_pass', 'B_road', 'C_aisle', 'D_hole', 'E_fly', 'E_say', 'F_stop', 'G_stamp']; // E_say: a time ellipsis — Vasyl has walked up the aisle
export const CUE = {
  LYUSYA: 4, HANDS: 66, PASSPORT: 127, SEE: 149, SIXTEEN: 179, DOC: 228,
  OLD: 295, DUST: 314, KM12: 378, HALF: 444, CANS: 467, BASKET: 492, HEN: 506,
  VASYL: 580, NOTPASS: 627, BRAID: 667, WAIST: 708, METRE: 748, CM: 784, EIGHT: 850, EIGHT2: 886, LOVE: 939, MIN8: 977,
  HOW: 1008, VILLAGE: 1068, NU: 1109, NOBODY: 1147, MAYBE: 1185,
  BUMP: 1226, HOLE: 1249, FALL: 1280, FEET: 1310, PICK: 1333, READ: 1360, NAME: 1376, SAY: 1437, LYUDMYLO: 1456, BRAID8: 1512,
  RED: 1556, GIVE: 1581, WILL: 1618, STOP: 1653, OUT: 1690, NOTHIS: 1707,
  YEAR: 1735, STAMP: 1798, WED: 1814, BRAIDEND: 1839, WAISTEND: 1881,
};
