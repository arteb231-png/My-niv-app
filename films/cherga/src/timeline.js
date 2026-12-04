// «Ваша черга» — 26.7 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 800; // 26.7 s (voice ends 25.15 s)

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
  S('A_hook', 0, 128),          // the class photo of 15 heroes → the empty 16th place under the spotlight
  S('B_names', 129, 405),       // Совість, the snooze button, Captain Boroda, Mykola → everyone was once an idea
  S('C_comment', 406, 534),     // the comment board: «напиши свою ідею» (typed)
  S('D_likes', 535, 604),       // the likes climb
  S('D_author', 605, 693),      // the 16th place: the author appears
  S('E_final', 694, 799),       // Mykola: «не відкладай на потім» — the word is struck out
];
export const TAKE_STARTS = ['B_names', 'C_comment', 'D_author'];
export const CUE = {FIFTEEN: 22, SIXTEEN: 73, SOVIST: 129, BUTTON: 165, BORODA: 215, MYKOLA: 251, IDEA: 310, TURN: 407, WRITE: 449, LIKES: 535, AUTHOR: 631, ONLY: 694, LATER: 735};
