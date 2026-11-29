// «Хто хотів миру» — 64 s. One narration clause = one shot (STYLE §6).
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1920; // 64 s

// Subtitles: 1–3 words, break after punctuation or ~16 characters (STYLE §8)
export const SUBS = [];
{
  let cur = [];
  const flush = () => { if (cur.length) { SUBS.push({ f0: Math.round(cur[0].start * FPS), text: cur.map(w => w.text).join(' ') }); cur = []; } };
  for (const w of WORDS) {
    const len = cur.map(x => x.text).join(' ').length + w.text.length;
    if (cur.length && (cur.length >= 3 || len > 16)) flush();
    cur.push(w);
    if (/[.,:!?»]$/.test(w.text)) flush();
  }
  flush();
  for (let i = 0; i < SUBS.length; i++) SUBS[i].f1 = i + 1 < SUBS.length ? SUBS[i + 1].f0 - 1 : TOTAL - 1;
}

const S = (id, f0, f1, extra = {}) => ({ id, f0, f1, ...extra });
export const SHOTS = [
  // hook
  S('H1_night', 0, 62), S('H2_myro', 63, 135),
  // the divided town
  S('A1_river', 136, 194, { whip: 1 }), S('A2_shells', 195, 278), S('A3_walk', 279, 371), S('A4_name', 372, 413),
  // the letters
  S('B1_deliver', 414, 455, { whip: -1 }), S('B2_write', 456, 517), S('B3_letter', 518, 635),
  S('B4_laugh', 636, 683), S('B5_read', 684, 715), S('B6_reply', 716, 754),
  // the meeting
  S('C1_agree', 755, 823, { whip: 1 }), S('C2_bridge', 824, 862), S('C3_table', 863, 950), S('C4_sign', 951, 1003),
  // the same thought
  S('D1_think', 1004, 1095), S('D2_ask', 1096, 1193), S('D3_graves', 1194, 1241), S('D4_archive', 1242, 1286), S('D5_salute', 1287, 1345),
  // the night
  S('N1_phoneG', 1346, 1418), S('N2_phoneO', 1419, 1443), S('N3_shake', 1444, 1464), S('N4_empty', 1465, 1511),
  // the morning
  S('M1_bike', 1512, 1591), S('M2_blameG', 1592, 1639, { whip: -1 }), S('M3_blameO', 1640, 1664), S('M4_banks', 1665, 1709), S('M5_paper', 1710, 1761),
  // the end
  S('F1_war', 1762, 1792, { whip: 1 }), S('F2_mailbox', 1793, 1919),
];
