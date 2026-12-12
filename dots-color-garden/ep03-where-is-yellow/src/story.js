// Dot's Color Garden — Ep. 3 "Where Is Yellow?": the single timeline (seconds)
export const EP = { n: 3, title: 'Where Is Yellow?', word: 'YELLOW!', next: 'Where Is Green?', nextCol: ['#e2f6d8', '#3fae4c', '#2a6a30'] };
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, "Hello again! It's Dot. Look, the sky is blue!"],
  ['v02', 8.7, 'But look up! Oh no! The sun lost its yellow!'],
  ['v03', 13.9, "Let's help the sun find yellow! Pull the tab!"],
  ['v04', 18.3, "What's yellow? A banana! A yummy banana!"],
  ['v05', 25.0, 'Pull again! A chick! A little yellow chick!'],
  ['v06', 31.2, 'One more! A sunflower! A big yellow sunflower!'],
  ['v07', 37.4, 'Can you say yellow?'],
  ['v08', 41.1, 'Yellow! Great job!'],
  ['v09', 44.2, 'Hmm. The sun still needs a little more yellow.'],
  ['v10', 50.4, 'Look! Over there! A yellow crayon!'],
  ['v11', 56.0, 'Yellow! The sun is yellow again! Hooray!'],
  ['v12', 61.9, 'Yellow banana. Yellow chick. Yellow sunflower. And yellow sun!'],
  ['v13', 71.0, "Next time, let's find green! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (from the word times of the voice lines)
export const T = {
  title: [0.5, 5.2],
  tease: 1.4,
  lookUp: 9.5,                // "look up!" — the camera tilts to the grey sky
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],
  pop: [20.0, 26.45, 32.55],  // "banana!", "chick!", "sunflower!"
  fill: [[20.8, 21.7], [27.2, 28.1], [33.3, 34.2]],  // the sun takes a little yellow each time
  walk1: [22.9, 24.7],
  walk2: [28.6, 30.6],
  silence: [48.4, 50.4],
  roll: [52.4, 54.6],
  walk3: [52.9, 55.0],
  touch: 55.3,                // Dot touches the crayon: yellow streams up into the sun
  dotRed: [55.6, 56.5],       // (kept name) the stream reaches the sky
  flood: [56.2, 58.4],        // the sun fills with yellow and shines ("The sun is yellow again!")
  recap: [62.8, 64.6, 66.1, 67.9],   // banana, chick, sunflower, sun
  fold: [68.6, 70.4],
  blue: 72.6,                 // the green tab peeks out ("green!")
  end: [75.6, 77.4],
};
