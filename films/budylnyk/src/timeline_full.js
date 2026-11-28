// Full 64 s cut. Shots follow the narration clauses (one clause = one shot, STYLE §6).
import { WORDS } from './words_full.js';
export const FPS = 30;
export const TOTAL = 1920; // 64.0 s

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
  S('S1_wide', 0, 48), S('S2_trio', 49, 98),
  S('F_tease', 99, 168),
  S('O_heat', 169, 216), S('O_meteor', 217, 267), S('O_wifi', 268, 329),
  S('H_reveal', 330, 403), S('H_pods', 404, 435), S('S4_lid', 436, 511), S('H_counter', 512, 547),
  S('C_screen_blank', 548, 621), S('P_scientist', 622, 680), S('P_general', 681, 716),
  S('S5_vitalik', 717, 800), S('V_coffee', 801, 900),
  S('C_note', 901, 970), S('C_keypad', 971, 1033), S('C_stuck', 1034, 1078),
  S('S6b_screen100', 1079, 1130), S('S6d_screen1000', 1131, 1153), S('S6c_happy', 1154, 1180), S('S6e_screen10000', 1181, 1233),
  S('V_shrug', 1234, 1285), S('V_smug', 1286, 1331),
  S('H_asleep', 1332, 1369), S('V_lastpod', 1370, 1417),
  S('O_meteor2', 1418, 1508),
  S('S7_forest', 1501, 1601, { dissolveIn: 8 }), // dissolve: time skip
  S('F_deer', 1602, 1698), S('S8_screen_old', 1699, 1792), S('C_battery', 1793, 1866), S('S9_sleeper', 1867, 1919),
];
// screen beeps / accents for the mix (frame numbers)
export const BEEPS = [1031, 1079, 1131, 1181];
