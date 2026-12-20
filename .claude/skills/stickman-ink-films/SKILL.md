---
name: stickman-ink-films
description: Make short code-rendered cartoon films (about 10–60 s, vertical 9:16 by default, also 16:9 / 1:1 / 4:5, wordless or narrated) where flat hand-inked 2D stickman characters on cards act inside a volumetric 3D ink-and-paper world. The skill ships its own kit: Three.js in headless Chromium, software WebGL, no GPU, deterministic frames, ffmpeg. Voice-first pipeline (script → Ukrainian TTS → measured timeline → subtitles), a character generator, named emotions and gestures, ready locations, camera presets, automatic framing QA, draft mode and cover images. Use it when the user wants a stickman cartoon, a skit, an animated short, a «1 або 2» style film, or a story video with these characters. It also has a no-code style spec for tools that cannot run code.
---

# Ink-stickman films: flat ink characters in a volumetric 3D world

This skill is self-contained: engine, rig, specs, scene templates, example films, tools and style references all sit in this folder (the **package root**). Run every command from there. This file is the **core**: the look, the rules, the workflow with its commands and the final checklist. Details live in `docs/` and are read only when a step needs them:

| Read | When |
|---|---|
| `docs/SCRIPT.md` | **writing the script first**: premise, hook in ≤2.5 s, beat sheets, retention (a change every 2–4 s, open loop, twist at 55–88 %), comedy (rule of three, pause, punch word last), narrator vs character lines, `action` column, loop ending; `tools/script_check.py` |
| `docs/CAMERA.md` | planning shots, `autoCamera`, presets, hybrid cuts, **coverage (both sides, one direction per take)**, **carried cuts (push-through, slide) and log zoom**, cam_log flags |
| `docs/STORY_AND_ANIMATION.md` | writing `story.js`: `mk`/`keys`/`walker`, gestures, emotions, lip-sync, walk styles, gaze, interactions |
| `docs/WORLD.md` | settings, stage helpers, `buildWorld` (time, weather, people, animals, air), props, collisions, new locations |
| `docs/CHARACTERS.md` | the hero and palette, every ready spec, the generator, hand-made specs |
| `docs/SOUND_AND_VOICE.md` | voice-first TTS, stress map, SFX cues, ambience beds, captions, mux and formats |
| `docs/MOTION.md` | **motion quality**: ease curves and springs (`engine/motion.js`), timing, overlays/props that never pop from nothing, prop hand-offs, animated captions, determinism + `flicker.py`, `mix.py` |
| `docs/COMIC.md` | thought bubbles, counters, callouts, phone screens, flashbacks |
| `docs/QA.md` | contact sheet and the QA flags (SMALL, CUT, HEADCUT…), **clean image (no blur/flicker/shake)** |
| `docs/TROUBLESHOOTING.md` | symptom → fix table, render speed |
| `docs/LAYOUT.md` | what every file and scene is |
| `docs/NO_CODE.md` | **no shell, Python or Node?** Use this style spec for other tools |
| `docs/KIT_REFERENCE.md` | spec schema, drawing internals, upgrade notes |

---

## 1. The look

The characters are **flat, hand-inked 2D stickmen** on transparent vertical **cards**. The cards stand in a **real 3D world** of simple toon-shaded geometry, and an **ink-and-paper post-pass** runs over everything: wobbling ink outlines, hatching in the shadows, paper grain, warm haze and a vignette. The camera is an eye-level, wide-lens (FOV 72), angled camera that never stops moving, so the world reads as deep, never as a theatre backdrop. The sun casts real shadows of the cards. Look at `references/` first: `style_orchard_two_shot.jpg`, `style_street_three_actors.jpg`, `hero_v4_sheet.jpg`.

## 2. Rules (non-negotiable)

- **Film rule book (the user's rules; every film, checked by the tools in brackets):**
  1. **The first frame is already the story.** A strange action or a paradox from frame 0. No intro, logo, titles, end cards or calls to action (`script_check`).
  2. **Word = frame.** Every key noun, number or verb is visible on screen when it sounds, from −0.1 to +0.3 s: list them in the line's `"show"`, then land the shot, prop or overlay with `TL.word(line, word)` (`script_check`).
  4. **Density.** A beat (expression, prop, detail) every 0.5–1.5 s; a new composition every 1.5–3.5 s; no composition held longer than 5 s without new information (`script_check` density, `cam_log` FAIL > 5 s).
  5. **The character lives in the world.** The card takes the scene light (colour of the sun, sky, lamps; dimmer and cooler in shade: `cardLight`, on by default), casts a shadow, stands on the floor, sits on the seat.
  6. **Motivated light.** One key source. Every wide shot shows a visible practical source (sun direction in the shadows outdoors; a lamp, window or sign indoors and at evening/night). Light temperature is drama: warm for safety, cold for trouble.
  7. **Full tonal range.** True black (pupils, contours, gaps) and real highlights; nothing important crushed or burnt. Lift shadows with light, not with a curve (`look:'clean'` sets the black point; `tools/frame_check.py`).
  8. **A rich frame.** Three depth planes, props, texture. No flat single-colour area larger than ¼ of the frame. Explanations happen in a real place, never in an empty "studio" (`frame_check`).
  9. **Camera at the character's eye level or a little above.** Never a low angle looking up at a character (`cam_log` FAIL below −3°).
- **Hybrid look.** Characters stay 2D ink drawings on cards, never 3D models. The world is always 3D geometry, never a painted backdrop.
- **Camera follows the user's rule book** «ЄДИНА КНИГА ПРАВИЛ» v2.1 (`autoCamera` applies it; full checklist in `docs/CAMERA.md`):
  - moves in ≥ 90 % of frames, never still > 36 frames, first frame already moving;
  - FOV 72 (CU 62, ECU/INSERT 60), eye level up to +0.5 head, never a low angle on a character;
  - 10–42° off side-on so cards never go edge-on;
  - one composition per voice beat, landing on the key word's first syllable; moves between framings take 15–24 frames, eased;
  - live takes of 3–6 s are the base; purposeful hard cuts (reaction CU, insert, reverse-shot, jump in place/time) up to 10 per 60 s; whips 3–4 frames; shake only on impacts.
- **Cards** turn 60 % of the camera azimuth toward the camera. Every contact point with a prop goes through `S.cardW(st,f,point)`, and held props sit 0.1–0.15 m along `S.cardNormal(f)`.
- **Actors respect the world.** Collisions are on in the template: actors step around trees, furniture and each other, stop at walls, and sit ON seats when their thighs point forward. Set pieces never stand inside each other (`tools/scene_check.py`).
- **Size.** WS/MS: every member head to feet, about 30–55 % of frame height (WS of three ≥ 25 %). MCU and closer may crop bodies. **A head is never cut.**
- **Depth in every frame:** foreground at a bottom corner → actors → diagonal midground (fences, kerbs, benches) → background with two-wall houses, hills or skyline in haze.
- **Light:** warm, fairly low sun with real cast shadows, contact shadows under feet, haze on the far plane.
- **Acting:** strong silhouettes, anticipation, squash and stretch, arcs; emotions crossfade over ~8 frames; 8–15 frames of reaction after each gag. Gestures bounce on eased curves at ≤ 2 Hz, never `abs(sin)`.
- **Format:** 1080×1920, 30 fps, H.264 yuv420p mp4 with faststart; AAC if there is a voice.

## 3. Setup (once per machine)

```bash
./setup.sh                 # three.js, playwright + Pillow, Chromium, checks ffmpeg, runs tools/doctor.py
# pip refuses (externally managed Python):  SETUP_VENV=1 ./setup.sh   then use .venv/bin/python3
# bare Linux missing Chromium libs:         sudo python3 -m playwright install-deps chromium
# use an existing Chrome:                   export STICKMAN_CHROMIUM=/path/to/chrome
python3 tools/doctor.py    # must end "doctor: all good"
```
Python 3.8+, Node 18+, ffmpeg. No GPU: SwiftShader software WebGL.

**Voice and sound come from ElevenLabs.** Set `export ELEVENLABS_API_KEY=...` (read only from the environment) and check it with `python3 tools/eleven.py check`. The main voice is Леонід Поліщук (`hIe25X4hL68hNwSL41Ll`) on model `eleven_v4`, and sound effects and ambience use `eleven_text_to_sound_v3`. Without the key, the voice falls back to Gemini (`GEMINI_API_KEY`) or edge-tts and the sounds to the offline procedural library. Both fallbacks sound synthetic, so tell the user when one was used.

## 4. Workflow

### Step 1. Script (before any visuals)
Visuals don't save a weak script. Write `scripts/<name>.json` by `docs/SCRIPT.md`, then lint it:
```bash
python3 tools/script_check.py scripts/<name>.json                                   # rules, score, SCRIPT: OK/FAIL
python3 tools/script_check.py scripts/<name>.json --timing out/<name>_vo_timing.json  # after vo.py: real durations
```
- **Premise in one sentence** (who wants what, what goes wrong); if it doesn't fit one sentence, the film has no idea yet.
- **Hook ≤ 2.5 s:** conflict, flash-forward, question, number or contrast; never «Привіт / Сьогодні / Жила-була».
- **Ten hooks, not one** (docs/SCRIPT.md §3a): write 10 from the 12-formula bank into `"hooks"`, score each 0–10 on five questions (conflict visible in frame 0, ≤ 6 words, a question held to the end, strange/paradox, promises this film's payoff). The top one becomes line 1. If the best is below 7, the premise is weak: go back to it.
- **Swipe test** (§5a): read the film as a tired viewer, thumb on the screen, in 2-second windows. Every line needs a `"swipe"` reason to stay (a new question, action, joke, reveal, stake); a window that gets «так» or «нічого нового» is cut or rewritten. Show the hooks and the swipe answers in the report to the user.
- **Beats:** hook → setup → escalation ×1–3 → twist at 55–88 % → payoff/loop. Wordless gag: same beats, every one readable with the sound off.
- **Every line** ≤ 12 words, has a `beat`, a `speaker` (narrator lines get no lip-sync) and an `action` (what we see). Pause 0.3–0.6 s before the twist; the punch word goes last.
- **Ending loops** back to the hook. No outro, no "підписуйтесь" inside the film.
- Example: `scripts/bazar_v2.json` (95/100) vs the first «Базар» script (75/100).
Settle location, cast (1–3 per shot) and length from the script; invent sensible details yourself. Narrated films are voice-first (Step 3a): never time them by hand.

### Step 2. Characters
Ready specs: hero (default), granny, teacher, girl, kozak, wife, saint, cake_boy, cake_dad, cake_sis (descriptions in `docs/CHARACTERS.md`). New ones:
```bash
python3 tools/new_character.py --list
python3 tools/new_character.py --random --seed 11 --count 3 --prefix ep1 --cast-sheet out/ep1_cast.png
python3 tools/new_character.py --name baba --age elder --build short --hair bun --headwear headscarf --extras cane --sheet
python3 make_character.py specs/<name>.json --out out/<name>/        # sheet.png: turnaround + emotions
```
Always look at the sheet. Characters must differ in silhouette, not only colour.

### Step 3. Scaffold the scene
```bash
python3 make_scene.py <name> --chars hero,granny --setting school --seconds 20 --vo out/<name>_vo_timing.json
#   --setting  yard street room rooftop school shop hospital field kitchen bus cafe office hallway park garden market station river | empty
#   world:     --time morning|day|sunset|evening|night  --weather clear|rain|snow|fog|leaves  --seed N  --density 0..2
#              --foreground  --horizon  --crowd N  --sunbeams  --people  --animals  --air  --dressing   (docs/WORLD.md)
```
This writes `scene/<name>/` (`story.js`, `main.js`, `captions.json`, `contact_sheet.py`, `index.html`, `package.json`). The placeholder story renders straight away; render its keys once to see the set, then replace it.

### Step 3a. Voice-first (narrated films)
```bash
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --check             # pronunciation report only
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --target 30         # voice + timing + lip-sync + .srt/.ass
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --redo hook         # one line again
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --silent --target 30   # no audio, estimated timing
```
One engine per film. The default is **ElevenLabs** (Леонід Поліщук, `eleven_v4`); if any line fails, the whole film is redone with Gemini, then edge-tts. ElevenLabs returns character timings, so the timing JSON carries real word onsets (`TL.word` lands camera beats on them) and the lips follow the actual vowels. Use `"tags":"[excited]"` on a phrase for v4 audio tags and `"eleven":{...}` in the script for voice settings. Phrase ids are the shot ids in `story.js`. Fix the risky words in the pronunciation report. Lines already generated elsewhere (the ElevenLabs connector, the web app, a studio)? `--engine files --parts DIR` takes `<id>.mp3` plus optional `<id>.words.json`. Script format, fitting and stress map: `docs/SOUND_AND_VOICE.md`.

### Step 4. Story (`scene/<name>/story.js`)
Export `TOTAL`, `B` (beat frames), `KEYF` (12–16 keys) and `buildStory(actors)`; each actor gets `{pose, emo, talk}`. Act with named gestures and emotions first, hand poses second:
```js
const {pose, emo} = act('laugh', P, M, F, x, f0, f1);                 // gesture + matching emotion
const walk = walker(P, M, 0, 40, F*(X-1.4), F*X, 20, {lean:0.1});     // LOCAL x: pass F*from, F*to
const emo2 = makeEmotionTrack([[0,'neutral'],[90,'surprise',{fade:4}],[160,'laugh']], [40,130]);
talk: talkTrack(T, ['hook','meet'])                                     // mouth follows the voice
const K = keys([[f0,rest],[f0+10,point,'spring'],[f0+40,point],[f0+52,rest,'eio']]);   // arrivals: eout/spring, travel: eio
S.passProp('bag', petro, halia, f0, f0+12, {hideBefore:true});          // show hand-offs, never swap holds
```
Full API, staging tips and walk styles: `docs/STORY_AND_ANIMATION.md`. Curves, springs, timing in frames and the rules for props and overlays: `docs/MOTION.md`.

### Step 5. World, props, camera (`scene/<name>/main.js`)
The template already builds the setting, `S.buildWorld(WORLD)`, props, collisions and an `autoCamera` plan. Change the set with the stage helpers (`docs/WORLD.md`) and write the shot plan:
```js
const cam = autoCamera([
  {at:0, size:'EWS', subj:all, first:'flyin', move:'crane', az:-34, el:20},       // take 1: front-LEFT, high, cranes down
  {at:W('hook','пиріг'), size:'MCU', subj:dad, move:'push', az:-18},              //   ...turning the same way
  {at:W('plan','пиріг'), size:'MS', subj:boy, move:'arc', az:16, cut:'reverse'},  // take 2: CUT to front-RIGHT
  {at:W('plan','торт'), size:'INSERT', subj:cake, move:'push', az:28},
  reactionCut(180, girl, {az:-30}),                                                // take 3: CUT back left for the punchline
  {at:W('ask','То'), size:'WS', subj:groupSubject(boy,dad,cake), move:'crane', az:-16},
], {total:TOTAL});
// Coverage: angles from BOTH sides (az > 0 front-right, az < 0 front-left), side changes only on cuts, one direction per take.
// Carried cuts: carry:'slide' on a change of side/place, carry:'through' (±1 per film) on the punchline; enter:'close' = born close, pulls back.
S.setCamera(cam.keys, {plan:cam.plan, people:cam.people});
```
Overlays (bubbles, counters, callouts, phone, flashback): `docs/COMIC.md`. Keep `installCollisions(...)` after every set piece and prop.

### Step 6. Keys and QA
```bash
pkill -f "chrom.*headless"
python3 tools/cam_log.py --scene <name>                                              # must end CAMERA: OK
python3 tools/scene_check.py --scene <name>                                          # must end SCENE: OK
python3 engine/render.py --scene <name> --keys --draft --out out/<name>_keys_draft   # quick look
python3 engine/render.py --scene <name> --keys --out out/<name>_keys
python3 tools/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
python3 tools/qa_frames.py out/<name>_keys                                           # 0 level-A flags
python3 engine/render.py --scene <name> --frames 120,300-305 --out out/<name>_stills
```
Flag meanings: `docs/QA.md`.

### Step 7. Self-review
Look at every key frame at full size against the checklist below. Re-render only changed frames, then rebuild keys and sheet. Show the contact sheet and 2–3 stills if the user wants to approve a preview.

### Step 8. Voice changes
If the script changed, re-run `tools/vo.py` (changed lines only) and re-render the keys; the timeline follows. Without a key the film is silent: say so in the report.

### Step 9. Full render (background, never abort)
```bash
pkill -f "chrom.*headless"
nohup python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing > out/<name>_render.log 2>&1 &
ls out/<name>_film | wc -l
```
1 worker (2 at most). About 2 s per frame: 30 s ≈ 30 min. `--skip-existing` resumes.

### Step 10. Encode, sound, verify
```bash
python3 tools/sfx.py cues --scene <name> --out out/<name>_sfx.json                  # ElevenLabs effects when the key is set (cached)
SFX=out/<name>_sfx.json SUBS=out/<name>_vo.srt tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav   # + out/<name>_tg.mp4
AMB=auto SFX=… tools/mux.sh …                                                       # optional quiet ambience bed
python3 tools/cover.py out/<name>_keys --pick mid --title "ХТО ВИГРАВ?" --out out/<name>_cover.png --size 1080x1920
```
Sound effects come from ElevenLabs when the key is set. Any cue can describe its own sound, e.g. `{f:120, name:'custom', prompt:'glass jar shatters on a kitchen floor', dur:1.5}` in `META.sfx`. Results are cached in `out/_eleven_cache/`, so re-mixing costs nothing.

Ready audio files (ElevenLabs downloads)? `python3 tools/mix.py --vo … --timing … --bed amb.mp3 --cue sack.mp3@twist:мішок,-6 --out out/<name>_mix.wav`, then mux that wav. After the full render: `python3 tools/flicker.py out/<name>_film` must end `FLICKER: OK`, and `python3 tools/frame_check.py out/<name>_film` must end `FRAMES: OK`.

Verify with `ffprobe` (size, 30/1, duration, audio stream) and look at 3–4 extracted frames, one with subtitles. Other aspects, reframing, drafts: `docs/SOUND_AND_VOICE.md`.

### Report to the user
Paths to the mp4s, .srt and cover; duration and size; the contact sheet; the shot list with times; what is weak.

## 5. Quality checklist (every key frame)

- [ ] **Reads as 3D.** An angled eye-level camera (10–42° off side-on, FOV 72) that keeps moving; receding ground; diagonals; side walls and roofs; haze; a foreground. No theatre-flat look.
- [ ] **Camera rules.** `cam_log.py` ends with `CAMERA: OK`, and the plan follows docs/CAMERA.md.
- [ ] **Coverage.** Angles from both sides (front-left and front-right), changed only on hard cuts; inside a take the camera goes one way (no left-right wobble, no in-out pumping); the establishing shot may be a high crane. `cam_log` coverage lines are `ok`.
- [ ] **Size.** WS/MS characters are ≥ 30 % of the frame height (WS of three ≥ 25 %) and readable at phone size (`tools/qa_frames.py` checks it).
- [ ] **Nothing cut.** No head ever cut. In WS/MS no subject's body is cut. Only MCU/CU/ECU/INSERT crop bodies.
- [ ] **No occlusion.** No trunk, post, wall, car, awning or foreground pot covers an actor's face or body, or hides the gap between actors.
- [ ] **Feet visible.** Grass tufts and foreground clumps must not cover legs or feet.
- [ ] **Props touch exactly.** No floating and no passing through the card.
- [ ] **Nobody walks through the world.** `META.collide` shows no long stops; actors pass around trees, furniture and each other, and sitters stay on their seats.
- [ ] **Nothing inside anything.** `tools/scene_check.py` ends with `SCENE: OK`: no balloon through a banner, chair through a desk, prop through a shelf or wall. Two actors never stand inside each other (still actors closer than 0.36 m at the same depth are spread apart automatically; place them ≥ 0.45 m apart yourself).
- [ ] **Laughs and cheers are smooth.** Gestures bounce at ≤ 2 Hz on eased curves; never drive a pose with `Math.abs(Math.sin(f*k))` (it has a hard cusp) or with rates above ~0.5 rad/frame.
- [ ] **Background stays background.** Extras (`people`), animals and set pieces never cover an actor or the gap between actors and never steal the eye in a dialogue beat; if a frame feels busy, thin it (`people=walk`, `density=0.6`) rather than move the cast.
- [ ] **Motion is eased and nothing pops.** Arrivals on `eout`/`spring`, travel on `eio`, no `lin` except rotation; overlays and props never appear from scale 0 and leave faster than they come; a prop changes hands with `passProp`, never over a face; `flicker.py` OK; scene code has no `Math.random`.
- [ ] **Rule book picture checks.** `tools/frame_check.py out/<name>_film` ends with `FRAMES: OK` (true black, highlights, no flat area > ¼); cards take the scene light; wide shots show a light source.
- [ ] **Clean image.** Default `look:'clean'` (no frame wobble, smooth slow line boil, soft DOF, short motion blur): no blur, flicker or shake; `?look=classic` only on request (docs/QA.md "Clean image").
- [ ] **Faces change smoothly.** No emotion pops in one frame unless it is a deliberate `{fade:3–5}` snap.
- [ ] **Cards.** Never edge-on; faces readable; emotions match the beat.
- [ ] **Shadows.** Cast shadows and contact shadows are present.
- [ ] **No artifacts.** No black areas (missing ceiling or walls), no `ERR` in the render log, no unintended text. Signs are fine.
- [ ] **Script.** `script_check.py` ends with `SCRIPT: OK` (score ≥ 80): premise, 10 scored hooks (best ≥ 7), a swipe reason on every line, hook ≤ 2.5 s, twist at 55–88 %, actions for every line, loop ending.
- [ ] **Story.** Readable without sound; one clear idea per shot; the first 2–3 s hook.
- [ ] **Voice.** ElevenLabs (Леонід Поліщук) unless the user agreed otherwise, one engine for the whole film, words stressed right (pronunciation report checked), subtitles in sync.
- [ ] **Sound.** Effects and ambience come from ElevenLabs. If `sfx.py` printed `WARNING … procedural sound used`, fix the key or quota and re-mix; never ship synthetic sound silently.

When something looks wrong, check `docs/TROUBLESHOOTING.md` first.
