// «Порожня коробка» — 56 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1680; // 56 s (voice ends 53.0 s)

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
  S('A_erase', 0, 167),        // the giant eraser rubs out half of Совість's face → «Гей! Я ще не дограла!»
  S('B_see', 168, 320),        // the class photo: 15 heroes → the idea box on the council table: 0
  S('C_rule', 321, 379),       // who doesn't play gets erased: Orest from the top
  S('C_parrot', 380, 476),     // Boroda's parrot — only the tail is left
  S('D_button', 477, 597),     // the snooze button begs under the eraser
  S('E_council', 598, 746),    // the generals' council: Boroda offers the sea → the sea dries to sand
  S('F_myk', 747, 875),        // Mykola offers his «ПОТІМ» box → rejected unanimously
  S('G_threat', 876, 969),     // the eraser over Mykola; he shuts his eyes
  S('H_hinge', 970, 1109),     // where to get a story? → the flat-pack wardrobe box: the IKEA effect
  S('I_mech', 1110, 1349),     // Совість assembles the wardrobe herself → +63 %
  S('J_cta', 1350, 1538),      // write your idea in the comments → likes → the eraser flies away
  S('K_final', 1539, 1679),    // «Тільки не пиши „потім“» — the eraser rubs the word off Mykola's box
];
export const TAKE_STARTS = ['B_see', 'C_rule', 'C_parrot', 'E_council', 'G_threat', 'I_mech', 'J_cta'];
export const CUE = {ERASE: 2, HALF: 53, HEY: 104, SEE: 168, FIFTEEN: 220, BOX: 267, ZERO: 307, RULE: 321, ERASED: 363, PARROT: 397, TAIL: 452, BUTTON: 477, BEG: 544, GENERALS: 598, CAPTAIN: 648, SEA: 691, NOSEA: 710, MYKOLA: 747, POTIM: 796, REJECT: 826, ERASER: 876, OVERMYK: 901, EYES: 931, WHERE: 970, NU: 1055, IKEA: 1089, PEOPLE: 1110, WARD: 1206, PCT: 1288, MORE: 1331, SO: 1350, WRITE: 1398, LIKES: 1495, FILM: 1516, ONLY: 1539, LATER: 1568};
