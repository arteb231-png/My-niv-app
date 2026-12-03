// «Потім» — 56.7 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1700; // 56.7 s (voice ends 55.35 s, «ЗАРАЗ» holds)

// Subtitles: 1–2 words, a short service word sticks to the next one (STYLE §8, rev. 3)
const SERVICE = /^(«?)(о|а|і|й|у|в|з|за|на|до|не|як|та|що|чи|якщо|коли|потім|тут|так|під|її|він|його|через|перед|їй|це|все|вже|цій|тож|про|пів|ж|й|то|ну)$/i;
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
export const SHOTS = [
  S('A_put', 0, 98),                                   // the past: young Mykola puts the guitar into the box «ПОТІМ»
  S('B_box', 99, 217), S('B_items', 218, 385),         // the attic today: 34 years; the ticket, the book, the letter to Olya
  S('C_whisper', 386, 480),                            // night: the box whispers
  S('D_wife', 481, 604),                               // the bedroom: «what rustles there?» — «later»
  S('E_years', 605, 790),                              // years: the calendar, the ticket yellows, the strings rust, Olya's wedding
  S('F_hatch', 791, 937),                              // retired: his head in the attic hatch; afraid to open the box
  S('G_night', 938, 1062),                             // the bedroom at night: he can't sleep
  S('G_zeig', 1063, 1299),                             // the Zeigarnik board: unfinished ×2
  S('H_find', 1300, 1404), S('H_chord', 1405, 1519),   // morning: the grandson, the guitar, the first chord, laughter
  S('I_quiet', 1520, 1593), S('I_now', 1594, 1699),    // night: the box is silent; «ЗАРАЗ»
];
export const TAKE_STARTS = ['B_box', 'C_whisper', 'D_wife', 'E_years', 'F_hatch', 'G_night', 'G_zeig', 'H_find', 'I_quiet'];
export const CUE = {
  LATER: 0, PUT: 56, GUITAR: 78, SEE: 99, BOX: 128, ATTIC: 157, Y34: 171, TICKET: 226, BOOK: 260, LETTER: 309, OLYA: 321,
  NIGHT: 386, WHISPER: 425, REMEMBER: 447, WIFE: 481, RUSTLE: 526, NOTHING: 549, LATER2: 574, YEARS: 605, YELLOW: 634, STRINGS: 673,
  OLYA2: 725, MARRY: 755, PENSION: 791, TIME: 839, OPEN: 885, SCARED: 918, WHY: 938, NU: 1002, ZEIG: 1036, BRAIN: 1063, TWICE: 1135,
  SO: 1200, OPENED: 1274, MORNING: 1300, GRANDSON: 1324, FINDS: 1333, TEACH: 1370, CHORD: 1426, FALSE: 1458, LAUGH: 1483, QUIET: 1520, NOW: 1639,
};
