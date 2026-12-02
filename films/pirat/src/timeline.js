// «Пірат без моря» — 64.8 s. Living camera (STYLE §5.6): shots inside a take are beats the camera glides between.
import { WORDS } from './words.js';
export const FPS = 30;
export const TOTAL = 1945; // 64.8 s (voice ends 64.25 s, last image holds)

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
// Takes start at TAKE_STARTS (hard cuts); other shots inside a take are camera glides (living camera, STYLE §5.6).
export const SHOTS = [
  // A: the deck at dawn — the captain wakes, looks over the rail: sand instead of sea
  S('A_wake', 0, 58), S('A_rail', 59, 98), S('A_reveal', 99, 132),
  // B: the old map — 4th lake of the world, the shore runs 100 km in 40 years
  S('B_map', 133, 252), S('B_shore', 253, 350),
  // C: the deck — the crew laughs, the captain at the wheel
  S('C_laugh', 351, 469), S('C_wheel', 470, 578),
  // D: the desert — hauling by ropes, the graveyard of ships, the storm
  S('D_haul', 579, 690), S('D_grave', 691, 799), S('D_storm', 800, 897),
  // E: alone — km post 99, the parrot counts
  S('E_alone', 898, 1015),
  // F: the dry bed → fields, canals, irrigation
  S('F_bed', 1016, 1077), S('F_fields', 1078, 1233), S('F_irrig', 1234, 1355),
  // G: the theft — the ship across the strait, the crew returns, the 13 km dam
  S('G_sly', 1356, 1456), S('G_lay', 1457, 1535), S('G_crew', 1536, 1612), S('G_dam', 1613, 1659),
  // H: the sea comes back
  S('H_rise', 1660, 1735), S('H_hold', 1736, 1845), S('H_end', 1846, 1944),
];
export const TAKE_STARTS = ['B_map', 'C_laugh', 'D_haul', 'D_storm', 'E_alone', 'F_bed', 'F_irrig', 'G_sly', 'G_lay', 'H_rise'];
export const CUE = {
  WAKE: 25, LOOK: 59, BOARD: 80, NOSEA: 103, SEE: 133, FOURTH: 193, LAKE: 217, FORTY: 260, SHORE: 289, KM100: 319,
  CREW: 351, LAUGH: 367, PIRAT: 392, PARROT: 443, BUT: 470, NOTLEAVE: 517, HAUL: 590, ROPES: 616, KM: 639,
  GRAVE: 717, RUST: 734, LEFT: 776, STORM: 800, ROPE: 832, FLEE: 862, ALONE: 898, COUNT: 955, NINETYNINE: 977,
  WHERE: 1016, NU: 1078, DRANK: 1102, FIELDS: 1114, RIVERS: 1136, TURN: 1186, COTTON: 1209, IRRIG: 1261, WATER: 1289, NORETURN: 1328,
  THEN: 1356, STEAL: 1436, LAY: 1465, ACROSS: 1493, CREWBACK: 1536, BUILD: 1577, DAM: 1596, KM13: 1613,
  RISE: 1660, FISH: 1701, SHIP: 1736, HOLD: 1813, FIRST: 1846, LOOT: 1896,
};
