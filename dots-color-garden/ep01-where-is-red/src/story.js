// Dot's Color Garden — Ep. 1 "Where Is Red?": the single timeline (seconds)
export const DUR = 77.5;

// Narration: [id, start, subtitle]. Voice: ElevenLabs "Clara – Children's Storyteller" (eleven_v4); durations in voices/dur.json
export const VO = [
  ['v01', 4.4, 'This is Dot. Dot is a little ladybug.'],
  ['v02', 8.7, 'But oh no! Dot lost her red!'],
  ['v03', 13.4, "Let's help Dot find red! Pull the tab!"],
  ['v04', 18.3, "What's red? An apple! A red apple!"],
  ['v05', 25.0, 'Pull again! A strawberry! A red strawberry!'],
  ['v06', 31.2, 'One more! A mushroom! A red mushroom!'],
  ['v07', 37.4, 'Can you say red?'],
  ['v08', 41.1, 'Red! Great job!'],
  ['v09', 44.2, 'Hmm. Dot still needs a little more red.'],
  ['v10', 50.4, 'Look! Over there! A red crayon!'],
  ['v11', 56.0, 'Red! Dot is red again! And all the colors came back!'],
  ['v12', 61.9, 'Red apple. Red strawberry. Red mushroom. And red Dot!'],
  ['v13', 71.0, "Next time, let's find blue! Bye-bye!"],
];
export const voCues = dur => VO.map(([id, t0, en]) => ({ id, t0, t1: t0 + (dur[id] || 3), en }));

// Story beats (all derived from word times of the voice lines)
export const T = {
  title: [0.5, 5.2],          // hanging title sign
  tease: 1.4,                 // a tab wiggles by itself
  tab: [[18.9, 19.6], [25.3, 26.0], [31.5, 32.2]],   // three pull-tabs slide out
  pop: [20.1, 26.5, 32.75],   // apple / strawberry / mushroom pop up ("apple!", "strawberry!", "mushroom!")
  fill: [[20.9, 21.8], [27.3, 28.2], [33.5, 34.4]],  // Dot's shell fills up a step
  walk1: [22.9, 24.7],        // Dot walks to the strawberry
  walk2: [28.6, 30.6],        // Dot walks to the mushroom
  silence: [48.0, 50.4],
  roll: [52.4, 54.6],         // the real crayon rolls up to the page edge
  walk3: [52.9, 55.0],        // Dot runs to the page edge
  touch: 55.3,                // Dot touches the crayon
  dotRed: [55.6, 56.5],       // Dot fills up completely
  flood: [58.6, 60.9],        // all the colours come back (with "all the colors came back")
  recap: [62.2, 63.7, 65.3, 67.2],   // apple, strawberry, mushroom, Dot bob on their words
  fold: [68.6, 70.4],         // everything folds down but Dot
  blue: 72.6,                 // the blue tab peeks out ("blue!")
  end: [75.6, 77.4],          // fade out
};
