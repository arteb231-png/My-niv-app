// «Не відкривай» — 59 s. One narration beat = one shot; transitions are motivated (STYLE §6).
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1770; // 59 s

// Subtitles: 1–2 words, a short service word sticks to the next one (STYLE §8, rev. 3)
const SERVICE = /^(«?)(о|а|і|й|у|в|з|за|на|до|не|як|та|що|чи|якщо|коли|потім|тут|так)$/i;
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
  // hook: 03:17, a hand on the lock, mother crying behind the door
  S('A_clock', 0, 41), S('A_lock', 42, 100), S('B_landing', 101, 150),
  S('B_peep', 151, 205, { iris: 1 }), S('A_denysCU', 206, 255),
  // «Бачите,»: she lives across the city, the metro is shut
  S('C_fly', 256, 330, { whip: 1 }), S('C_metro', 331, 378),
  S('A_ear', 379, 432, { whip: -1 }),
  // what the voice knows (memories, warm)
  S('M_swing', 433, 508, { flash: 1 }), S('M_knee', 509, 553), S('M_bunny', 554, 635, { dissolveIn: 8 }), S('M_pie', 636, 692, { dissolveIn: 8 }),
  // the key, the phone, the real mother
  S('A_key', 693, 756), S('A_jump', 757, 826), S('A_screen', 827, 872),
  S('E_momBed', 873, 975, { push: 1 }), S('A_realize', 976, 1019),
  // silence, three knocks, grandmother's rule
  S('B_peepBlank', 1020, 1064, { iris: 1 }), S('A_knocks', 1065, 1117), S('M_momKnock', 1118, 1160, { flash: 1 }),
  S('M_gran', 1161, 1252, { dissolveIn: 8 }), S('A_sampler', 1253, 1292),
  // the night passes; morning
  S('A_wait', 1293, 1352), S('A_clock7', 1353, 1374), S('B_peepEmpty', 1375, 1425, { iris: 1 }),
  S('A_open', 1426, 1465), S('B_nobody', 1466, 1489), S('A_prints', 1490, 1565),
  // knocking from inside
  S('A_turn', 1566, 1648), S('A_burst', 1649, 1680), S('A_dark', 1681, 1769),
];
// knock frames (sound + door shake)
export const KNOCKS_OUT = [1080, 1092, 1104];
export const KNOCKS_IN = [1652, 1663, 1674];
export const BURST = 1676;
export const VIBRATE = 793;
