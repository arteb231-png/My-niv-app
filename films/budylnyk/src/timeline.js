// Timeline locked to the narration (audio/voice.mp3, phrase pauses measured with silencedetect).
export const FPS = 30;
export const TOTAL = 495; // 16.5 s

// Phrases [start s, end s, chunks of 1–3 words]
const PHRASES = [
  [0.04, 3.07, ['Останні сто людей', 'на Землі', 'зробили', 'одну річ.']],
  [3.43, 6.19, ['Лягли', 'в капсули,', 'щоб проспати', 'кінець світу.']],
  [6.61, 8.77, ['Будильник', 'довірили', 'стажеру', 'Віталіку.']],
  [8.98, 11.11, ['Він трохи', 'захопився', 'нулями.']],
  [11.26, 12.82, ['Тепер тут', 'ростуть ліси…']],
  [13.21, 15.83, ['а до підйому', 'ще дев’ять', 'тисяч років.']],
];
const syl = s => (s.toLowerCase().match(/[аеєиіїоуюя]/g) || []).length || 1;
export const SUBS = [];
for (const [a, b, chunks] of PHRASES) {
  const w = chunks.map(syl), tot = w.reduce((x, y) => x + y, 0);
  let t = a;
  chunks.forEach((txt, i) => {
    const d = (b - a) * w[i] / tot;
    SUBS.push({ f0: Math.round(t * FPS), f1: Math.round((t + d) * FPS) - 1, text: txt });
    t += d;
  });
}
// fill tiny gaps between phrases so a caption stays until the next one starts (no flicker)
for (let i = 0; i < SUBS.length - 1; i++) SUBS[i].f1 = Math.max(SUBS[i].f1, SUBS[i + 1].f0 - 1);
SUBS[SUBS.length - 1].f1 = TOTAL - 1;

// Shots: [name, startFrame, endFrame]. Every shot has camera motion (STYLE §5).
export const SHOTS = [
  { id: 'S1_wide', f0: 0, f1: 46 },
  { id: 'S2_trio', f0: 47, f1: 97 },
  { id: 'S3_flyby', f0: 98, f1: 141 },
  { id: 'S4_lid', f0: 142, f1: 193 },
  { id: 'S5_vitalik', f0: 194, f1: 266 },
  { id: 'S6a_screen10', f0: 267, f1: 293 },
  { id: 'S6b_screen100', f0: 294, f1: 309 },
  { id: 'S6c_happy', f0: 310, f1: 322 },
  { id: 'S6d_screen1000', f0: 323, f1: 336 },
  { id: 'S6e_screen10000', f0: 337, f1: 354 },
  { id: 'S7_forest', f0: 347, f1: 394, dissolveIn: 8 }, // overlaps S6e by 8 frames
  { id: 'S8_screen_old', f0: 395, f1: 433 },
  { id: 'S9_sleeper', f0: 434, f1: 494 },
];
// Beeps on every screen change (used by the sound mix too)
export const BEEPS = [272, 294, 323, 337];
