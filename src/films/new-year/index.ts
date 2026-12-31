import type { FilmScript } from "../../engine/types";
import { Celebration, Gift, Journey, Midnight, Opening, Wonder } from "./scenes";

/** 36 seconds: 18 bars of a waltz, two seconds each. Scenes change on the bar. */
export const newYear: FilmScript = {
  id: "new-year",
  music: { sound: "waltz", volume: 0.53 },
  scenes: [
    {
      id: "opening",
      component: Opening,
      duration: 6,
      captions: [{ at: 3.3, to: 6, text: "Настало 31 грудня, а ялинка на площі й досі без зірки." }],
    },
    {
      id: "wonder",
      component: Wonder,
      duration: 4,
      enter: { type: "fade", seconds: 0.5 },
      captions: [{ at: 0.5, to: 3.9, text: "Сніговик Грудка саме думав, де її взяти." }],
      cues: [{ at: 2, sound: "comet", volume: 0.37 }],
    },
    {
      id: "journey",
      component: Journey,
      duration: 6,
      enter: { type: "iris", seconds: 0.7, origin: [0.9, 0.55] },
      captions: [
        { at: 0.6, to: 2.9, text: "Аж раптом щось упало за лісом!" },
        { at: 3.1, to: 5.9, text: "Грудка щодуху пострибав туди." },
      ],
      cues: Array.from({ length: 9 }, (_, i) => ({ at: ((i + 0.72) * 2) / 3, sound: "hop", volume: 0.31 })),
    },
    {
      id: "gift",
      component: Gift,
      duration: 8,
      enter: { type: "iris", seconds: 0.7, origin: [0.59, 0.74] },
      captions: [
        { at: 0.7, to: 3.8, text: "У заметі тремтіла зірочка. Вона зовсім замерзла." },
        { at: 4.1, to: 7.7, text: "Грудка віддав їй свій шарф." },
      ],
      cues: [
        { at: 0.48, sound: "hop", volume: 0.25 },
        { at: 1.15, sound: "hop", volume: 0.25 },
        { at: 1.81, sound: "hop", volume: 0.25 },
        { at: 4, sound: "swish", volume: 0.31 },
        { at: 5.1, sound: "shimmer", volume: 0.43 },
      ],
    },
    {
      id: "midnight",
      component: Midnight,
      duration: 6,
      enter: { type: "fade", seconds: 0.6 },
      captions: [{ at: 0.3, to: 2.4, text: "За мить до півночі вони вже були на площі." }],
      cues: [
        { at: 1.5, sound: "shimmer", volume: 0.25 },
        { at: 4, sound: "bell", volume: 0.43 },
        { at: 4.667, sound: "bell", volume: 0.43 },
        { at: 5.333, sound: "bell", volume: 0.43 },
      ],
    },
    {
      id: "celebration",
      component: Celebration,
      duration: 6,
      captions: [{ at: 0.7, to: 6.5, text: "А шарф так і залишився на зірці." }],
      cues: [
        { at: 0, sound: "shimmer", volume: 0.5 },
        ...[0.1, 0.67, 1.33, 2, 2.67, 3.33, 4, 4.67].map((at) => ({ at, sound: "firework", volume: 0.26 })),
      ],
    },
  ],
};
