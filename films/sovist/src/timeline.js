// «Совість у шафі» — 65.5 s. One narration beat = one shot; transitions are motivated (STYLE §6).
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
// One place or action = one shot; the narration's phrases are beats inside it (STYLE §6, rev. 4): 23 hard cuts in 65 s.
export const SHOTS = [
  // hook: the wardrobe, the smoking conscience, her line
  S('R_open', 0, 122), S('W_talk', 123, 216),
  // «Бачите,» — what lives in the wardrobe
  S('W_wide', 217, 336), S('W_items', 337, 426), S('W_book', 427, 485), S('W_tally', 486, 567), S('W_47', 568, 614),
  S('R_swear', 615, 689),
  // Monday (time dissolve: same room, night → grey morning)
  S('M_alarm', 690, 762, { dissolveIn: 10 }), S('M_snooze', 763, 852), S('M_rain', 853, 930), S('M_cal', 931, 994),
  // the pivot question; smoke wipes into the explanation
  S('X_q', 995, 1065), S('D_title', 1066, 1158, { smokeIn: 12 }), S('D_split', 1159, 1243), S('D_old', 1244, 1334), S('D_cake', 1335, 1391),
  S('D_new', 1392, 1444), S('D_push', 1445, 1540),
  // the twist
  S('W_ask', 1541, 1605), S('W_quit', 1606, 1696),
  // Wednesday, 23:30
  S('E_tags', 1697, 1797), S('E_clock', 1798, 1847), S('E_final', 1848, 1964),
];
export const SNOOZE = [776, 783, 790, 797, 804, 811, 818, 826, 835]; // nine slaps on «ще п'ять хвилин»
export const DOOR_OPEN = [14, 44];   // wardrobe doors swing open between these frames
export const PUFF = 103;             // «курить»
export const STUB = 1622;            // the cigarette goes out
export const RIP = 1727;             // tags torn off
