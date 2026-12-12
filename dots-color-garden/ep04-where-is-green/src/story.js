// Dot's Color Garden — Ep. 4 "Where Is Green?": the single timeline (seconds)
export const EP = { n: 4, title: 'Where Is Green?', word: 'GREEN!', next: 'Where Is Orange?', nextCol: ['#ffe9d2', '#f28a1e', '#8a4a10'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Look, the sun is yellow!"],
  ['v02', 8.7, 'But look! Oh no! The hills lost their green!'],
  ['v03', 13.9, "Let's help the hills find green! Pull the tab!"],
  ['v04', 18.3, "What's green? A frog! A hoppy green frog!"],
  ['v05', 25.0, 'Pull again! A turtle! A little green turtle!'],
  ['v06', 31.2, 'One more! A cactus! A big green cactus!'],
  ['v07', 37.4, 'Can you say green?'],
  ['v08', 41.1, 'Green! Great job!'],
  ['v09', 44.2, 'Hmm. The hills still need a little more green.'],
  ['v10', 50.4, 'Look! Over there! A green crayon!'],
  ['v11', 56.0, 'Green! The hills are green again! Hooray!'],
  ['v12', 61.9, 'Green frog. Green turtle. Green cactus. And green hills!'],
  ['v13', 71.0, "Next time, let's find orange! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera looks at the grey hills
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],
  pop: [20.05, 26.55, 32.5],  // "frog!", "turtle!", "cactus!"
  fill: [[20.8, 21.7], [27.2, 28.1], [33.3, 34.2]],  // the hills take a little green each time
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: green streams to the hills
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the hills fill with green ("The hills are green again!")
  recap: [62.7, 64.3, 65.85, 67.45],   // frog, turtle, cactus, hills
  fold: [68.6, 70.4],
  blue: 72.6,                 // the orange tab peeks out ("orange!")
  end: [75.6, 77.4],
};
