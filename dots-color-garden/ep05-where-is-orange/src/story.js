// Dot's Color Garden — Ep. 5 "Where Is Orange?": the single timeline (seconds)
export const EP = { n: 5, title: 'Where Is Orange?', word: 'ORANGE!', next: 'Where Is Purple?', nextCol: ['#efe2ff', '#9b5de5', '#5a2a8a'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Look, the hills are green!"],
  ['v02', 8.7, 'But look! Oh no! The fox lost its orange!'],
  ['v03', 13.9, "Let's help the fox find orange! Pull the tab!"],
  ['v04', 18.3, "What's orange? A carrot! A crunchy orange carrot!"],
  ['v05', 25.0, 'Pull again! A pumpkin! A big orange pumpkin!'],
  ['v06', 31.2, 'One more! A butterfly! A pretty orange butterfly!'],
  ['v07', 37.4, 'Can you say orange?'],
  ['v08', 41.1, 'Orange! Great job!'],
  ['v09', 44.2, 'Hmm. The fox still needs a little more orange.'],
  ['v10', 50.4, 'Look! Over there! An orange crayon!'],
  ['v11', 56.0, 'Orange! The fox is orange again! Hooray!'],
  ['v12', 61.6, 'Orange carrot. Orange pumpkin. Orange butterfly. And orange fox!'],
  ['v13', 71.0, "Next time, let's find purple! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera finds the grey fox
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],
  pop: [20.1, 26.45, 32.55],  // "carrot!", "pumpkin!", "butterfly!"
  fill: [[20.8, 21.7], [27.2, 28.1], [33.3, 34.2]],  // the fox takes a little orange each time
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: orange streams to the fox
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the fox fills with orange and smiles ("The fox is orange again!")
  recap: [62.5, 64.3, 66.0, 67.9],   // carrot, pumpkin, butterfly, fox
  fold: [68.6, 70.4],
  blue: 72.6,                 // the purple tab peeks out ("purple!")
  end: [75.6, 77.4],
};
