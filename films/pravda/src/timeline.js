// «Таблетка правди» — 60.6 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1818; // 60.6 s (voice ends 59.88 s, last image holds)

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
  if (SUBS.length > 2 && SUBS[0].text === '«Я' && SUBS[2].text.startsWith('брехав')) SUBS.splice(0, 3, { f0: SUBS[0].f0, text: '«Я вам брехав».' }); // the hook is one line (STYLE §12.2.0 р13)
  for (let i = 0; i < SUBS.length; i++) SUBS[i].f1 = i + 1 < SUBS.length ? SUBS[i + 1].f0 - 1 : Math.min(TOTAL - 1, Math.round(WORDS[WORDS.length - 1].end * FPS) + 20);
}

const S = (id, f0, f1, extra = {}) => ({ id, f0, f1, ...extra });
export const SHOTS = [
  // A: live on air — the confession, the studio, the day before the election
  S('A_live', 0, 42), S('A_who', 43, 143), S('A_eve', 144, 191),
  // B: the pill — the rival drops it into the tea; 24 hours
  S('B_pill', 192, 282), S('B_24', 283, 403),
  // C: the questions — bread, promises 3/40, power
  S('C_bread', 404, 477), S('C_prom', 478, 562), S('C_power', 563, 649),
  // D: the campaign HQ — the rating falls 12 → 7 → 3
  S('D_graph', 650, 764),
  // E: the rival's office — champagne
  S('E_champ', 765, 883),
  // F: the debate — fear, tiredness, an apology
  S('F_debate', 884, 1056),
  // G: the next morning — 51 %
  S('G_win', 1057, 1176),
  // H: the reveal — the mint
  S('H_q', 1177, 1247), S('H_mint', 1248, 1398),
  // I: placebo — the brain does what it believes
  S('I_brain', 1399, 1540),
  // J: people believed him; mints in the president's pocket
  S('J_vote', 1541, 1699), S('J_pocket', 1700, 1817),
];
export const TAKE_STARTS = ['B_pill', 'C_bread', 'D_graph', 'E_champ', 'F_debate', 'G_win', 'H_q', 'I_brain', 'J_vote', 'J_pocket'];
export const CUE = {
  LIE: 14, SAYS: 43, CAND: 59, LIVE: 103, EVE: 144, SEE: 192, RIVAL: 214, TEA: 257, PILL: 264, H24: 304, NOLIE: 349,
  BREAD: 404, DUNNO: 448, PROM: 478, P3: 532, POWER: 563, PAY: 601, RATING: 650, R12: 685, R7: 727, R3: 746,
  CHAMP: 794, BURIED: 821, DEBATE: 907, FEAR: 959, TIRED: 986, SORRY: 1014, MORNING: 1057, P51: 1092, WIN: 1143,
  HOW: 1177, NU: 1248, MIXED: 1303, MINT: 1352, PLACEBO: 1426, BRAIN: 1469, BELIEVED: 1541, LIED: 1609, PEOPLE: 1638, POCKET: 1720, MINTS: 1757,
};
