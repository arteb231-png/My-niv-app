// «Зірочка» — 56 s. A subscriber's story (@୨୧ pink 夢). Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1680; // 56 s (voice ends 54.0 s)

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
  S('A_hook', 0, 81),          // the white box on the desk; the subscriber's comment card
  S('B_wake', 82, 216),        // Sofiyka asleep in bed → a strange jingle wakes her
  S('C_box', 217, 466),        // the room → the box with the pink ribbon → the tag «Відкрий лише тоді, коли повіриш у дива»
  S('D_open', 467, 684),       // she unties the ribbon, lifts the lid: a tiny golden star inside
  S('E_talk', 685, 860),       // the star rises and speaks: one wish, think well
  S('F_think', 861, 1055),     // she thinks: a doll, a mountain of presents, a chest of sweets pop up
  S('G_wish', 1056, 1191),     // «I want everyone I love to be happy» → the family photos smile
  S('H_flash', 1192, 1310),    // the star flares bright and quietly vanishes
  S('I_note', 1311, 1510),     // next morning: the note under the pillow
  S('J_final', 1511, 1679),    // she holds the note; thanks to the author; write your stories
];
export const TAKE_STARTS = ['B_wake', 'C_box', 'D_open', 'F_think', 'H_flash', 'I_note', 'J_final'];
export const CUE = {WINTER: 82, SOFIA: 125, DZEN: 185, TABLE: 217, BOX: 272, RIBBON: 295, TAG: 358, OPEN: 378, MIRACLE: 446, CAREFUL: 484, UNTIE: 506, INSIDE: 550, STAR: 603, GLOW: 628, SUDDEN: 688, SPOKE: 719, WISH: 750, THINK: 826, PONDER: 861, DOLL: 933, GIFTS: 963, CANDY: 1004, SAID: 1056, WANT: 1087, LOVE: 1137, HAPPY: 1161, FLASH: 1206, BRIGHT: 1225, VANISH: 1291, MORNING: 1311, PILLOW: 1354, NOTE: 1381, MIRACLE2: 1404, HEART: 1458, KEEP: 1480, THANKS: 1511, WRITE: 1555, NEXT: 1586};
