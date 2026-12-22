# Motion quality (Dec 2026): springs, curves, timing, determinism

Taken from two motion schools and adapted to code-rendered films:
- **Remotion** (video in React): a film is a pure function of the frame number. Use `interpolate` / `spring` / seeded random, write timing in seconds, check stills at key frames and check for flicker.
- **Emil Kowalski** (design engineering, animations.dev): motion must explain something. Use strong custom curves, never make something appear from scale 0, make exits faster than entrances, and review frame by frame.

Everything lives in `engine/motion.js`. `storykit.keys`, `blend`, comic overlays, held props, `passProp` and captions already use it.

## 1. Which curve for which motion

| Motion | Curve | In code |
|---|---|---|
| Something **arrives** (a pose lands, a bubble pops, a hand stops on a point) | strong ease-out `cubic-bezier(0.23,1,0.32,1)` | `keys([... ,[f,pose,'eout']])`, `blend(a,b,t0,t1,'eout')` |
| Something **travels** (a hand crosses the body, a prop passes between people) | strong ease-in-out `cubic-bezier(0.77,0,0.175,1)` | `'eio'`; `S.passProp` uses it by default |
| An arrival **with weight** (head snaps round, a jump lands, a point hits) | spring: overshoot, then settle | `'spring'` (~12 %), `'springSoft'` (~3 %), `'bounce'` (cartoon, ~30 %), `'settle'` (no overshoot) |
| Something **leaves** fast (exit, fall) | ease-in | `EASE.in` (exits only) |
| Endless rotation or scrolling | linear | `'lin'`: the only place for linear |

Old names still work (`io` is the default, plus `out`, `in`, `sin`, `lin`), so existing scenes render unchanged.

```js
import { interpolate, spring, EASE, random, rng, stagger, presence, secs } from '../../engine/motion.js';
const K = keys([[f0, rest], [f0+10, point, 'spring'], [f0+40, point], [f0+52, rest, 'eio']]);
const pose = blend(walk, K, 80, 90, 'eout');                   // the 5th argument eases the join
const lift = interpolate(f, [100, 110, 140], [0, 0.12, 0.1], {easing: EASE.out});   // clamped by default
const pop  = spring(f, 120, {damping: 12});                   // physical spring: 20 = no bounce, 12 = light, 6 = wobble
```

## 2. Timing (30 fps)

- **Overlays** (bubbles, callouts, captions) enter in 6–9 frames (200–300 ms) and **exit faster**, in 3–5 frames.
- A **gesture accent** (a point, a nod) takes 8–12 frames to land. A **whole-body change** (sit, turn, stand up) takes 14–24 frames.
- **Stagger a group** (three people react, three chat messages) 2 frames apart with `f0 + stagger(i, 2)`. The whole group stays at or under about 12 frames.
- Write times as `secs(0.4)`, not as a raw `12`, when the number means a duration.

## 3. Never appear out of nothing

- Comic bubbles, callouts and counters now arrive from 86 % size with a soft spring and a fast fade-in. They leave in 70 % of the entry time, shrinking to 92 % while fading. To get the old elastic pop from 0 back, set `globalThis.COMIC_POP_V1 = true`.
- A held prop (`actor.hold(...)`) grows from 80 % to 100 % over 6 frames with a spring and shrinks over its last 3 frames. Turn this off with `{pop:false}`.
- When a prop changes hands, **show the hand-off**. Use `S.passProp(prop, giver, taker, f0, f1, {fromHand, toHand, hideBefore:true, to})` and put both hands forward at mid height in the poses (`hl:[0.32,-A*0.35]`). Don't swap one `hold` for another.
- **Keep a held prop away from the face.** Poses that raise the near hand to the head (`think`, `facepalm`, a "listen" pose with `hl[1] > 0`) carry the prop over the face, so switch the prop to the other hand or end the hold first. You can see this fixed in the test film `scene/bazar`.

## 4. Captions

`tools/subs.py --ass` (used by `mux.sh` automatically) has three looks, chosen with `SUBS_LOOK`:

| Look | What it does |
|---|---|
| `live` (default) | A new page pops in with a spring (80 % to 106 % to 100 %, 60 ms fade). The spoken word **snaps** to yellow, hops up 10 px and grows to about 110 %, then settles at about 103 %. It does this on its own layer, so the neighbours never shift: word positions are measured with the font libass uses. Long words grow less. The page leaves faster than it came (70 ms fade). |
| `calm` | Quiet version: the page arrives from 94 % with an ease-out, and the highlight cross-fades in over 80 ms. |
| `static` | The original look: the spoken word turns yellow and nothing moves (`SUBS_ANIM=0` gives the same). |

Whichever look you pick, the highlight follows the **real word onsets** from the timing JSON (the ElevenLabs alignment) whenever they exist. Otherwise it falls back to the syllable estimate.

## 5. Determinism (Remotion's core rule)

- Never use `Math.random()`, `Date.now()`, `setTimeout` or `requestAnimationFrame` in scene code. A resumed render (`--skip-existing`) reloads the page, so a random texture would jump at the resume point. Use `random('seed', i)` or `const R = rng('floor'); R()` instead. `tools/doctor.py` warns about the rule ("scene code is deterministic").
- After a full render, run `python3 tools/flicker.py out/<name>_film`. It finds A-B-A frames, where one frame differs from both neighbours while the neighbours match each other. Typical causes are a re-randomised texture, a prop shown for one frame or a caption blink. Hard cuts (A-B-B) are not reported. It ends with `FLICKER: OK`.

## 6. Sound from ready files

`tools/mix.py` mixes voice, an ambience bed and sound cues placed **on words**, so you no longer need to work out frame numbers by hand:

```bash
python3 tools/mix.py --vo out/x_vo.wav --timing out/x_vo_timing.json --bed el/amb_market.mp3 \
  --cue el/sack.mp3@twist:мішок,-6 --cue el/coins.mp3@twist:купив+0.1,-8 --out out/x_mix.wav
tools/mux.sh out/x_film out/x.mp4 out/x_mix.wav
```

What `mix.py` does:
- ducks the bed under the voice with a side-chain;
- fades every layer in and out, so there are no clicks;
- limits peaks to -1 dBFS and normalises the result to -16 LUFS (`--lufs`).

## 7. Review like a motion designer

- Before the full render, render one gesture frame by frame (`--frames 280-300 --draft`) and look at the strip. Check where the hand overshoots and settles, and whether anything pops.
- Check that every motion explains something (who speaks, what changed, where the object went). If a motion is decoration and competes with the speaker, cut it.
