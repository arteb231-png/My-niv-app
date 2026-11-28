// «Останній з Неба» — 63.5 s. One narration clause = one shot (STYLE §6).
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1905; // 63.5 s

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
  // hook: already among the tribe
  S('H1_tribe', 0, 47), S('H2_chief', 48, 89), S('H3_orest', 90, 152),
  // the sky city
  S('K1_city', 153, 219), S('K2_street', 220, 264), S('K2b_edge', 265, 313),
  S('K3_engine', 314, 359), S('K4_gauge', 360, 394), S('K5_fall', 395, 434),
  S('K6_umbrella', 435, 482), S('K7_float', 483, 533),
  // the jungle
  S('J1_descend', 534, 596), S('J2_tribe', 597, 665), S('J3_chief', 666, 710),
  S('J4_orest', 711, 743), S('J5_orest_det', 744, 794),
  // the trials
  S('T1_bug', 795, 839), S('T2_chew', 840, 888), S('T3_dance', 889, 947),
  S('T4_dance_orest', 948, 998), S('T5_jump', 999, 1094), S('T6_smoke', 1095, 1139),
  S('T7_spear', 1140, 1208), S('T8_cry', 1209, 1247),
  // the reveal
  S('R1_director', 1248, 1290), S('R2_pullback', 1291, 1349), S('R3_crew', 1350, 1406),
  S('R4_sign', 1407, 1457), S('R5_coffee', 1458, 1529), S('R6_gummy', 1530, 1571),
  // the ending
  S('E1_contract', 1572, 1646), S('E2_role', 1647, 1748), S('E3_fall', 1749, 1812), S('E4_slate', 1813, 1904),
];
