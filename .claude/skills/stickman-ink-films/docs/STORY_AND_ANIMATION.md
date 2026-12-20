# Story, poses, gestures, emotions, animation

Loaded from SKILL.md Step 4 when you write `story.js`.

## story.js

Export `TOTAL` (frames), `B` (named beat frames), `KEYF` (12–16 key frames covering every beat) and `buildStory(actors)`.

**Coordinates**
- Metres on the actor's card plane, with the ground at y = 0.
- `F` is the facing: 1 faces screen-right (+x), −1 faces left.

**Named gestures and emotions (fastest way to act)**
```js
import { gesture, act, emotion, makeEmotionTrack } from '../../engine/storykit.js';
const pose = gesture('facepalm', P, M, F, x, f0, f1);              // pose function over f0..f1 (o.to = travel to x for run/jump)
const {pose:p2, emo:e2} = act('cry', P, M, F, x, f0, f1);          // gesture + its matching emotion track
const emo = makeEmotionTrack([[0,'neutral'],[90,'surprise',{fade:4}],[160,'laugh'],[220,'happy',{k:0.5,fade:16}]], [40,130]);
```
- **Gestures:** run, jump, fall, point, shrug, facepalm, wave, cry, laugh, cheer, think, bow, scared, angry_stomp, sit_ground (`GESTURE_NAMES`). They also work as slot names in character sheets.
- **Emotions** (`EMOTION_NAMES`, 13): neutral, happy, joy, laugh (tears of laughter), smug, surprised, shock, scared, fear, angry, rage, sad, cry (tears). Aliases map automatically: surprise, anger, sadness, happiness, laughter, crying, tears, afraid, fright, scare, furious, shocked.
- **Smooth by default:** each key crossfades over `EMO_FADE` = 8 frames with an eased curve and always starts from the face actually on screen, so fast key changes never pop. Per key: `[frame, 'name', {fade, k}]` (`fade` in frames, `k` = strength 0..1). Eye shapes morph (open eye → happy arc, normal → wide surprised eye), teeth, sweat and tears fade in, blinks close in 2 frames and open in 4, and the lip-sync mouth is smoothed over 5 frames and fades in and out at line edges.
- Mix freely with hand-made `mk/keys` poses through `blend`.

**API** (`engine/storykit.js`)

- **`mk(P, F, {x, hipY, hy, lean, tilt, sq, fl, fr, hl, hr})`** builds a pose.
  - `x` is the **world** x of the hip, whatever F is.
  - `hl`/`hr` are hand offsets `[dx, dy]` from the shoulder.
  - `fl`/`fr` are feet `[dx, y, angle]` from the hip.
  - Hands and feet use **local** coordinates (forward = +x); F mirrors them.
  - `lean` is radians forward, `tilt` is the head tilt, `sq` is squash (0.8 = crouch, 1.1 = stretch).
- **`keys([[frame, pose, ease?, {arcL, arcR, hop}?], ...])`** interpolates key poses.
  - `ease` is `lin|in|out|io|sin`.
  - `arcL`/`arcR` lift a foot in an arc during that segment; `hop` lifts the hip.
- **`walker(P, M, f0, f1, x0, x1, T, {lean, bob, lift, stride, swing, knee, tilt, cane})`** is a procedural walk, and its x values are in **LOCAL** coordinates (= F·world x).
  - It always moves +x locally, so pass `F*worldFrom, F*worldTo`.
  - `T` is the frames per two steps (18–24).
- **`blend(a, b, t0, t1)`** smoothly joins two pose functions. Use 6–10 frames.
- **`segments([[untilFrame, F, poseFn], ...])`** flips facing mid-shot.
- **`safe(P, pose)`** clamps hands and feet to bone length. Always wrap the final pose in it.
- **`makeEmotionTrack([[frame, 'happy', {fade, k}?], ...], [blinkFrames], fade=8)`** is the emotion track: any of the 13 emotions or their aliases (see above), eased crossfades.
- **`keyPose(name, P, M, x, f)`** returns a library pose: stand, walk, action, proud, wave, neutral, happy, surprised, angry or sad.

**Example**: an actor walks in from the left, waves, then jumps for joy.
```js
const {P,M}=actors[0], F=1, X=-0.3, A=P.LUA+P.LLA;
const st=o=>mk(P,F,{x:X,...o});
const walk=walker(P,M,0,40,F*(X-1.4),F*X,20,{lean:0.1});
const K=keys([[40,st()],[52,st({hl:[0.16,A*0.8],tilt:-0.15}),'out'],          // wave
              [70,st({sq:0.82,lean:0.25,hl:[-0.1,-A*0.6],hr:[-0.2,-A*0.5]}),'io'],  // anticipation crouch
              [80,st({hy:0.25,sq:1.08,hl:[0.1,A*0.95],hr:[-0.05,A*0.95]}),'out',{hop:0.1}], // jump
              [92,st(),'io']]);
const pose=f=>({F, p:safe(P,{...(f<34?walk(f):blend(walk,K,34,40)(f))})});
const emo=makeEmotionTrack([[0,'neutral'],[44,'happy'],[66,'surprised'],[80,'happy']],[25,60,100]);
```
Each actor in `out.actors` needs `{pose, emo}`, where `pose(f)` returns `{F, p}`.

**Staging tips**
- In a two-shot keep the actors about 0.6–1.0 m apart. At FOV 72 a 9:16 frame is about 0.82·distance wide, and `autoCamera` fits the group for you.
- Give the actors slightly different z (0, 0.05) to avoid z-fighting.

## Living characters (blink, breathing, lip-sync, face FX)

**Living characters** (on by default for every InkMan; `man.setLife({blink:false, breathe:0})` or `spec.life` switches them off)
- **Auto-blink:**
  - Fires every 2.5–4.5 s and lasts 3–5 frames, staggered per character.
  - It is suppressed while laughing, crying, squinting or angry-lidded.
  - Explicit blinks from the emotion track still work.
- **Idle breathing:** the chest, shoulders and head rise about 4 mm. Hands stay put, so held props keep contact.
- **Lip-sync from the audio:**
  - `tools/vo.py` writes `lipsync.env` (a per-frame mouth envelope from the wav) into the timing JSON.
  - For an older timing: `python3 tools/lipsync.py out/<name>_vo.wav --timing out/<name>_vo_timing.json`.
  - In story.js: `talk: talkTrack(T, ['hook','meet'])` (or `'all'` / `{speaker:'boy'}`). It drives a continuous, smoothed mouth opening only during those lines, fading in and out at their edges.
  - Without an envelope it falls back to a procedural syllable pattern.
  - main.js: `a.man.setLife({talk: story.actors[i].talk})` (the template already does this).
- **Face FX**, hand-inked on the card:
  - Usage: `faceFx: faceFx(fx('red_face',0,70), fx('steam',F+20,F+70), fx('sweat',F,F+80))`.
  - Names: blush, red_face, sweat, steam, sparks, hearts, question, exclamation.
  - `{fade:6, k:1}` sets the fade and strength.
  - Preview: `python3 make_character.py specs/<x>.json --fx-sheet out/<x>_fx.png`.

## Livelier animation: facing, squash, secondary motion, walk styles, gaze, interactions

Characters support expressive 2D animation on top of the stick rig without breaking the hand-inked card look:
- **Facing / 4th-wall turns (`facing`):** `side` (default, backward compatible), `three_quarter` (alias `3/4`), and `front` (looking straight into the camera for punchlines / A-or-B questions). Eyes, brows, mouth, ears, hair and cap brim shift cleanly. Use `turn('front')` / `lookAtCamera: true` in `mk()`, `walk()`, or `man.setFacing('front')`.
- **Squash & stretch:** automatic subtle elastic squash on landing/impacts and stretch on jump takeoff/falls (toggle via `man.setLife({squash:false})`), plus manual `squash` param in `mk()` / poses (e.g. `squash: 0.82` squashed wide, `1.16` stretched tall).
- **Secondary motion:** deterministic velocity/phase-driven sway on hair (ponytails, pigtails, braids, curls, tufts), wreath ribbons, hoods, scarves, capes and skirts.
- **Footstep dust puffs:** deterministic hand-inked dust puffs at feet on runs, jumps, landings and stomps (toggle via `man.setLife({footDust:false})`).
- **6 walk styles (`walk(P, M, f0, f1, x0, x1, style, o)` / `move(..., {style})` in `engine/storykit.js`):** `normal` (default), `sneak` (hunched, tiptoe), `run` (forward lean, fast stride + dust), `slump` (drooped head/shoulders, shuffle), `confident` (chest out, brisk arm swing), `bounce` (happy hop-walk + squash).

- **Gaze / `lookAt` (`rig/character.js`, `engine/storykit.js`, `engine/stage.js`):** any actor can look accurately at another actor, a prop mesh/group, or `[x, y, z]` via `actor.lookAt(target, f0, f1)`, `S.lookAt(actor, target, f0, f1)`, or pose field `lookAt: target` (`mk(P, F, { lookAt: target })`). Subtly tilts head pitch + shifts pupils toward the target and softens `side` facing toward `three_quarter` without overriding explicit `facing: 'front'`.
- **Prop handoffs & parabolic throws/drops (`engine/props.js`):**
  - `S.passProp(prop, fromActor, toActor, f0, f1, opts)` — deterministic hand-to-hand transfer (reaches out, hands over at midpoint, transfers to `toActor`'s hand for `f >= f1`).
  - `S.throwProp(prop, from, to, f0, f1, { arc, bounces, spin, dust })` and `S.dropProp(prop, actorOrPos, f0, f1, { groundY, bounces, dust })` — deterministic parabolic arc, spin, damped ground bounces, and hand-inked dust puffs on impact.
- **Coordinated actor-to-actor interactions (`engine/storykit.js`, `engine/stage.js`):**
  - `S.patShoulder(actorA, actorB, f0, f1)` — A pats B's shoulder with subtle bounce on B.
  - `S.nudge(actorA, actorB, f0, f1, { power })` (alias `S.push`) — A shoves/nudges B, B recoils with lean, squash, and foot dust puff.
  - `S.highFive(actorA, actorB, f0, f1)` — both raise hands and slap at apex with comic burst/sparkles. Call `S.applyInteractions(f, actors, poses, fxs)` in `renderFrame` (auto-drives active `passProp` reaches too).

## Walk v2 (Dec 2026)

`walker` (and every `walk` style built on it) now:
- eases in over the first half step and out over the last one, so there is no instant start or stop (the hip-speed jump at the start and stop is about 10× smaller);
- puts the hip at its lowest on each heel strike;
- grows the bob and the arm swing with speed;
- leans into the start and settles back at the stop;
- turns the head a beat late;
- lets the hands trail the shoulder.

Each character's `spec.motion` now shapes its gait: `walkBounce` sets the bob, `armSwing` the arms, `stride` the step length and `energy` the foot lift. A kid bounces and an elder shuffles even when both use the same call. To turn these off: `{ease:false}` gives the old constant speed, and `{personal:false}` ignores `spec.motion`.

## Lip-sync v2 (Dec 2026)

- **Envelope** (`tools/lipsync.py`): each frame reads its own audio plus ½ frame of look-ahead. The smoothing is zero-phase, syllables are measured against a ±0.2 s local peak, and the envelope is normalised so loud syllables open fully. Result: no lag (it used to trail by 1 frame), and the mouth closes between syllables (peak/valley contrast went from 0.06 to 0.35).
- **Mouth shape:** `lipsync.shape` runs from −1 (round: о, у) to +1 (wide: і, е). It comes from the spectral tilt. Without audio, `talkTrack` takes the shape from the line's vowels in order.
- **Character smoothing** is 1-3-1 (it was 1-2-3-2-1, which kept the mouth half-open). `setLife({talkSmooth:5})` brings back the old blur.
- **Re-run for an older timing JSON:** `python3 tools/lipsync.py out/<name>_vo.wav --timing out/<name>_vo_timing.json`. `--v1` gives the old envelope.
- **Check:** `scene/lipsync_test/?vo=<timing.json>` shows a close-up of one talking actor.
