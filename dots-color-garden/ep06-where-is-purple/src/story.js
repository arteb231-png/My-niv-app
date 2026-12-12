// Dot's Color Garden — Ep. 6 "Where Is Purple?": the single timeline (seconds)
export const EP = { n: 6, title: 'Where Is Purple?', word: 'PURPLE!', next: 'Where Is Pink?', nextCol: ['#ffe3ef', '#ff5f9e', '#a0305e'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Look, the fox is orange!"],
  ['v02', 8.7, 'But look up! Oh no! The rainbow lost its purple!'],
  ['v03', 13.9, "Let's help the rainbow find purple! Pull the tab!"],
  ['v04', 18.3, "What's purple? Grapes! Yummy purple grapes!"],
  ['v05', 25.0, 'Pull again! An eggplant! A shiny purple eggplant!'],
  ['v06', 31.2, 'One more! A balloon! A big purple balloon!'],
  ['v07', 37.4, 'Can you say purple?'],
  ['v08', 41.1, 'Purple! Great job!'],
  ['v09', 44.2, 'Hmm. The rainbow still needs a little more purple.'],
  ['v10', 50.4, 'Look! Over there! A purple crayon!'],
  ['v11', 56.0, 'Purple! The rainbow is purple again! Hooray!'],
  ['v12', 61.6, 'Purple grapes. Purple eggplant. Purple balloon. And purple rainbow!'],
  ['v13', 71.0, "Next time, let's find pink! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera tilts up to the rainbow
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],
  pop: [20.0, 26.5, 32.45],  // "grapes!", "eggplant!", "balloon!"
  fill: [[20.8, 21.7], [27.2, 28.1], [33.3, 34.2]],  // the rainbow's purple band takes a little each time
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: purple streams up to the rainbow
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the purple band fills and the rainbow shines ("The rainbow is purple again!")
  recap: [62.4, 64.1, 65.6, 67.4],   // grapes, eggplant, balloon, rainbow
  fold: [68.6, 70.4],
  blue: 72.6,                 // the pink tab peeks out ("pink!")
  end: [75.6, 77.4],
};
