// Dot's Color Garden — Ep. 2 "Where Is Blue?": the single timeline (seconds)
export const EP = { n: 2, title: 'Where Is Blue?', word: 'BLUE!', next: 'Where Is Yellow?', nextCol: ['#fff4c2', '#e8a417', '#7a5a10'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Dot is red again!"],
  ['v02', 8.7, 'But look up! Oh no! The sky lost its blue!'],
  ['v03', 13.9, "Let's help the sky find blue! Pull the tab!"],
  ['v04', 18.3, "What's blue? Blueberries! Yummy blueberries!"],
  ['v05', 25.0, 'Pull again! A bird! A blue bird!'],
  ['v06', 31.2, 'One more! Water! Blue water!'],
  ['v07', 37.4, 'Can you say blue?'],
  ['v08', 41.1, 'Blue! Great job!'],
  ['v09', 44.2, 'Hmm. The sky still needs a little more blue.'],
  ['v10', 50.4, 'Look! Over there! A blue crayon!'],
  ['v11', 56.0, 'Blue! The sky is blue again! Hooray!'],
  ['v12', 61.9, 'Blueberries. Blue bird. Blue water. And blue sky!'],
  ['v13', 71.0, "Next time, let's find yellow! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera tilts to the grey sky
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],
  pop: [20.15, 26.4, 32.5],   // "Blueberries!", "bird!", "Water!"
  fill: [[20.9, 21.8], [27.2, 28.1], [33.3, 34.2]],  // the sky takes a little blue each time
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: blue streams up into the sky
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the whole sky turns blue ("The sky is blue again!")
  recap: [62.5, 63.9, 65.6, 67.1],   // blueberries, bird, water, sky
  fold: [68.6, 70.4],
  blue: 72.6,                 // the yellow tab peeks out ("yellow!")
  end: [75.6, 77.4],
};
