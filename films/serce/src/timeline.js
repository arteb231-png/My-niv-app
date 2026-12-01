// «Серце на горщику» — 57.0 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1710; // 57.0 s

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
// Takes (place + time) start at the ids in TAKE_STARTS; everything else inside a take is a camera glide, not a cut.
export const SHOTS = [
  // A: bathroom, evening — the question
  S('A_open', 0, 54), S('A_strain', 55, 99), S('A_grab', 100, 192), S('A_mom', 193, 240), S('A_hold', 241, 313),
  // B: inside — the body as a two-floor house
  S('B_reveal', 314, 384, { lightIn: 8 }), S('B_100', 385, 456), S('B_ribs', 457, 591), S('B_dia', 592, 687), S('B_ropes', 688, 780), S('B_gut', 781, 899),
  // C: bathroom — the hinge
  S('C_q', 900, 980), S('C_puff', 981, 1040),
  // D: inside — Valsalva
  S('D_lungs', 1041, 1138), S('D_name', 1139, 1186), S('D_slow', 1187, 1242), S('D_hug', 1243, 1322),
  // E: bathroom — water and apples
  S('E_water', 1323, 1420),
  // F: next morning
  S('F_calm', 1421, 1529), S('F_mom', 1530, 1575),
  // G: inside, morning — the wave
  S('G_wave', 1576, 1709),
];
export const TAKE_STARTS = ['B_reveal', 'C_q', 'D_lungs', 'E_water', 'F_calm', 'G_wave'];
export const CUE = {
  STRAIN: 56, GRAB: 96, ASK: 125, NI: 218, HOLD: 247, BEAT100: 385, RIBS: 525, N24: 540, DIA: 622, ROPES: 712, GUT: 808, NODOOR: 857,
  QM: 958, NU: 981, PUFF: 1003, LUNGS: 1046, SQUEEZE: 1094, NAME: 1147, SLOW: 1211, HUG: 1291, WATER: 1381, APPLE: 1399,
  CALM: 1475, FREE: 1499, MOMSMILE: 1540, WAVE: 1626,
};
