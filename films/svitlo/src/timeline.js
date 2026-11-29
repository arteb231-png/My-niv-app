// «Три спалахи» — 62 s. One narration beat = one shot; transitions are motivated (STYLE §6).
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1860; // 62 s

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
export const SHOTS = [
  // hook: 21:00, three clicks — and the window across answers
  S('P_clock', 0, 37), S('P_switch', 38, 103), S('P_ots', 104, 150), S('Y_wide', 151, 184),
  // eleven years, 4000 evenings (counter), the neighbours
  S('Y_snow', 185, 248), S('Y_leaves', 249, 302, { dissolveIn: 8 }), S('Y_bench', 303, 371),
  // who lives across
  S('G_room', 372, 443), S('G_photo', 444, 485),
  // 1979: the dormitory, the torch
  S('M_dorm', 486, 560, { whip: 1 }), S('M_torch', 561, 612), S('M_three', 613, 699),
  // the quarrel, pride, divorce, moving apart
  S('M_plate', 700, 752, { flash: 1 }), S('M_pride', 753, 777), S('M_stamp', 778, 806), S('Y_apart', 807, 893, { dissolveIn: 8 }),
  // the ritual
  S('P_sigh', 894, 934), S('G_click', 935, 988),
  // one evening his window stays dark
  S('G_dark', 989, 1079), S('G_clock1', 1080, 1112), S('G_clock5', 1113, 1155),
  S('G_frantic', 1156, 1205), S('Y_signal', 1206, 1255), S('Y_out', 1256, 1281),
  // she runs
  S('Y_run', 1282, 1345, { whip: -1 }), S('G_pot', 1346, 1385), S('G_key', 1386, 1471),
  // he just fell asleep
  S('P_sleep', 1472, 1553), S('P_wake', 1554, 1595), S('P_door', 1596, 1645), S('P_two', 1646, 1684),
  // now: one window
  S('Y_final1', 1685, 1753), S('Y_final2', 1754, 1859, { dissolveIn: 10 }),
];
// Petro's clicks (room light off/on) and Galya's answers
export const P_CLICKS = [66, 78, 90];           // each: off at f, on at f+6
export const G_ANSWER = [128, 142, 158];         // her window: off at f, on at f+6
export const G_FRANTIC = [1160, 1166, 1172, 1182, 1188, 1194, 1206, 1212, 1218, 1233, 1239, 1245]; // fast bursts of three
export const G_OUT = 1262;                       // her light goes out for good
export const T_FLASH = [665, 671, 678];          // 1979 torch flashes: «Я · ТЕБЕ · КОХАЮ»
export const PLATE = 712;                        // the plate hits the floor
export const STAMP = 784;
