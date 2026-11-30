// «Холодильник, який бреше» — 65.5 s. One narration beat = one shot; transitions are motivated (STYLE §6).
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
  // hook: 2 a.m., the fridge opens, the bulb sighs
  S('K_open', 0, 130), S('F_lamp', 131, 254),
  // the same three things
  S('F_kefir', 255, 294), S('F_lemon', 295, 319), S('F_mustard', 320, 381),
  // three steps away… and back
  S('K_steps', 382, 466), S('K_back', 467, 532),
  // the bulb keeps score with magnets
  S('F_tally1', 533, 620), S('F_tally2', 621, 685),
  // friends (screen in screen)
  S('P_type', 686, 742), S('P_chat', 743, 860),
  // 02:30 — the dumplings
  S('Z_clock', 861, 901), S('Z_freezer', 902, 963), S('Z_party', 964, 1026), S('Z_err', 1027, 1068),
  // the pivot question; the fridge light floods the frame into the studio
  S('X_q', 1069, 1134), S('D_title', 1135, 1208, { lightIn: 12 }),
  S('D_row', 1209, 1286), S('D_odds', 1287, 1359), S('D_dopa', 1360, 1436), S('D_maybe', 1437, 1501),
  S('D_slot', 1502, 1553), S('D_feed', 1554, 1586), S('D_fridge', 1587, 1634),
  // the note, sleep, and the twist
  S('K_note', 1635, 1689), S('K_noteCU', 1690, 1728), S('B_sleep', 1729, 1778), S('K_dark', 1779, 1871), S('F_whisper', 1872, 1964),
];
export const CUE = {
  OPEN: [36, 52],        // first door opening («відкриває»)
  CLOSE: [384, 400], STEPS: [423, 437, 451], BACK: 476, REOPEN: [500, 512],
  N11: 588, N0: 671, MSG: 712, PHOTOS: [762, 786, 810],
  DRAWER: [905, 925], JACKPOT: 966, ERR: 1030,
  TITLE: 1168, ROW: [1214, 1228, 1242, 1256, 1270], WIN: 2, REACH: 1340, DOPA: 1362, EMPTY: 1416,
  MAYBE: 1474, LEVER: 1508, NOTE: 1660, CREAK: [1805, 1860],
};
