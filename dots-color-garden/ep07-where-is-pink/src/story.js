// Dot's Color Garden — Ep. 7 "Where Is Pink?": the single timeline (seconds)
export const EP = { n: 7, title: 'Where Is Pink?', word: 'PINK!', next: 'Where Is Brown?', nextCol: ['#f3e2cc', '#8b5a2b', '#4a2a14'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Look, a rainbow!"],
  ['v02', 8.7, 'And look up! Oh no! The kite lost its pink!'],
  ['v03', 13.9, "Let's help the kite find pink! Pull the tab!"],
  ['v04', 18.3, "What's pink? A pig! A happy pink pig!"],
  ['v05', 25.0, 'Pull again! Ice cream! Yummy pink ice cream!'],
  ['v06', 31.2, 'One more! A flamingo! A tall pink flamingo!'],
  ['v07', 37.4, 'Can you say pink?'],
  ['v08', 41.1, 'Pink! Great job!'],
  ['v09', 44.2, 'Hmm. The kite still needs a little more pink.'],
  ['v10', 50.4, 'Look! Over there! A pink crayon!'],
  ['v11', 56.0, 'Pink! The kite is pink again! Hooray!'],
  ['v12', 61.6, 'Pink pig. Pink ice cream. Pink flamingo. And pink kite!'],
  ['v13', 71.0, "Next time, let's find brown! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera tilts up to the kite
  tab: [[18.9, 19.6], [25.3, 26.0], [31.7, 32.4]],
  pop: [20.0, 26.45, 32.65],  // "pig!", "ice cream!", "flamingo!"
  fill: [[20.8, 21.7], [27.2, 28.1], [33.5, 34.4]],  // the kite takes a little pink each time (from the tail up)
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: pink streams up to the kite
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the kite fills with pink and swoops ("The kite is pink again!")
  recap: [62.3, 64.0, 65.4, 67.1],   // pig, ice cream, flamingo, kite
  fold: [68.6, 70.4],
  blue: 72.6,                 // the brown tab peeks out ("brown!")
  end: [75.6, 77.4],
};
