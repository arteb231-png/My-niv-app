---
name: stickman-ink-films
description: Make short code-rendered cartoon films (about 10–60 s, vertical 9:16 by default, also 16:9 / 1:1 / 4:5, wordless or narrated) where flat hand-inked 2D stickman characters on cards act inside a volumetric 3D ink-and-paper world. The skill ships its own kit: Three.js in headless Chromium, software WebGL, no GPU, deterministic frames, ffmpeg. Voice-first pipeline (script → Ukrainian TTS → measured timeline → subtitles), a character generator, named emotions and gestures, ready locations, camera presets, automatic framing QA, draft mode and cover images. Use it when the user wants a stickman cartoon, a skit, an animated short, a «1 або 2» style film, or a story video with these characters. It also has a no-code style spec for tools that cannot run code.
---

# Ink-stickman films: flat ink characters in a volumetric 3D world

This skill is self-contained. Everything it needs sits in this folder (the **package root**, where this SKILL.md is): the engine, the character rig, character specs, scene templates, two complete example films, tools and style references. All paths below are relative to the package root. Run every command from there.

If you cannot run code (no shell, no Python or Node), skip to **"If you cannot run code"** at the end. It describes the look precisely enough to reproduce it with other means.

---

## 1. The look in one paragraph

The characters are **flat, hand-inked 2D stickmen** drawn on transparent vertical **cards**. The cards stand inside a **real 3D world** built from simple toon-shaded geometry, and an **ink-and-paper post-pass** runs over everything:
- wobbling ink outlines;
- hatching in the shadows;
- paper grain;
- warm haze;
- a vignette.

The camera is an eye-level, wide-lens (FOV 72), angled perspective camera that never stops moving (user's camera rule book, §2a), so the world always reads as deep, never as a flat theatre backdrop. The sun casts real shadows of the cards onto the ground. Look at `references/` before you start:
- `references/style_orchard_two_shot.jpg`: two actors in a yard. Shows the foreground grass, the angled camera, and the volumetric tree and house.
- `references/style_street_three_actors.jpg`: three actors on a street. Shows the house in depth, the fences and the fire FX.
- `references/hero_v4_sheet.jpg`: the approved hero, with a turnaround and emotions.

## 2. Style rules (non-negotiable)

**Hybrid look**
- Characters stay 2D ink drawings on cards. Never model them in 3D.
- The world is always 3D geometry. Never paint it as a flat backdrop.

**Camera (this matters most) — the rule book wins (details and checklist: §2a)**
- The camera follows the user's rule book «ЄДИНА КНИГА ПРАВИЛ» v2.1 §13–14 (verbatim: `docs/camera_source_excerpts.md`). `autoCamera` in `engine/camera.js` applies it by default.
- **Never static:** the camera moves in ≥ 90 % of frames and is never still for more than 36 frames (target ≤ 24). The first frame is already moving.
- **Lens and height:** wide lens, **vertical FOV 72** (70–80; CU 62, ECU/INSERT 60). The camera sits at **eye level, up to +0.5 head**, never below the shoulders, and is never a low angle on a character.
- **Angle:** stay 10–42° off side-on (default about 20–32°) so the cards never go edge-on and the world shows depth. Azimuth 0 looks straight at the actors' plane, and a positive value puts the camera at the front-right.
- **One composition per voice beat:** hold, then one move on the key word's first syllable, then hold. Moves between framings take 15–24 frames with eased starts and stops. Inside a hold the camera keeps pushing or arcing slowly.
- **Hybrid camera: live moves + purposeful hard cuts.** Continuous live camera movement is the foundation (base takes 3–6 s of live movement). Intentional hard cuts inside a scene are welcome for comedy punchlines and reactions (reaction CU, may look into the camera), detail inserts (ECU, 0.5–1.5 s), distant dialogue shot/reverse-shot, and jumps in location, time or flashback. Budget: up to about 6–10 intentional cuts per 60 s. Helpers: `reactionCut`, `insertCut`, `reverseCut`, `sceneCut`, `cutTo`/`hardCut`, `returnCut` (see §2a and §5 step 5).

**Cards**
- Cards are billboarded **60% of the camera azimuth** toward the camera (`yaw = 0.6·az`). This keeps them from ever going edge-on.
- Every point where a prop touches a character (a hand, a head top, a foot) goes through the card transform `S.cardW(state, f, localPoint)`.
- Offset a held prop along `S.cardNormal(f)` (about 0.1–0.15 m) so it sits in front of the card.

**Character size** (sizes now come from the shot size, see §2a)
- WS and MS: every member of the shot fits head to feet with a margin. Characters land at about 30–55 % of the frame height (WS of three ≥ 25 %).
- MCU, CU, ECU and INSERT may crop bodies. **A head is never cut** in any shot.
- Bystanders at the edge of a medium shot, and actors sweeping past during a move, are fine.

**Depth layers in every frame**
1. **Foreground:** low clumps, pots or crates at the bottom corners, out of the actors' way.
2. **Action plane:** the actors and their props.
3. **Midground:** fences, kerbs, benches and trees running diagonally into depth.
4. **Background:** houses showing two walls and a roof, hills, a village or a skyline, fading into haze.

**Light**
- A warm, fairly low sun throws real cast shadows.
- Soft contact shadows sit under the feet (`S.footShadows`).
- Fog or haze covers the far plane.

**Acting**
- Strong silhouettes and a clear line of action.
- Anticipation, squash and stretch, arcs and overlap.
- Readable emotions with blinks.
- A reaction or pause of 8–15 frames after each gag.

**Format:** 1080×1920, 30 fps, H.264 yuv420p mp4 with faststart. AAC audio if there is a voice track.

## 2a. Camera — rule book checklist (engine defaults + guidance)

Source: «ЄДИНА КНИГА ПРАВИЛ» v2.1, §13 (camera), §14 (cuts and composition), §23 (thresholds), А.6–А.7 (spline), А.12 (motion blur). Verbatim excerpts with line numbers are in `docs/camera_source_excerpts.md`. **Studio hybrid rule:** the studio explicitly allows comedic reaction cuts and detail insert cuts (plus reverse-shots and location/time/flashback jumps) inside a scene, within the ≤ 10 cuts/60 s budget. `docs/camera_source_excerpts.md` is kept unchanged as the historical reference. Constants are in `CAM` in `engine/camera.js`. **[A]** marks what the kit does automatically, **[G]** marks guidance you apply yourself, and **[Q]** marks what `cam_log.py` or `qa_frames.py` measures.

**Plan the shots (per film)**
- [ ] Use `autoCamera(beats,{total})`. One beat is one composition: `{at, size, subj, move, az?, cut?, whip?, first?}`. **[A]**
- [ ] Put each beat on the **first syllable of the key word** (±3 frames): `TL.word(lineId,'слово')`. **[G]**, helped by `TL.word`.
- [ ] Use **≥ 6 shot types** per film: push 3–10 % plus a 5–10° arc in 1–2 s, pull or crane reveal, fly-by, CU, **ECU 2–4 per film**, **inserts 15–20 % of shots**, travel, scale shots, POV, top view, dutch, master ≤ 11 s. **[G]**
- [ ] **Never use the same size twice in a row**: change both size and subject. **[A]** `cam.warn`
- [ ] Change the composition every 1.5–3.5 s, about **28–40 per 60 s**. Gaps longer than 3.5 s get filler compositions (an arc of ±14° and a scale of 0.76). **[A][Q]**
- [ ] No composition longer than 11 s, and no more than 2 static compositions over 4 s. **[Q]**
- [ ] **Hybrid cuts**: live continuous takes (3–6 s) are the base; intentional hard cuts are welcome for reaction/punchline CU, detail insert ECU (0.5–1.5 s), distant dialogue shot/reverse-shot and location/time/flashback jumps. At most 10 cuts per 60 s (target ≤ 8). Median take ≥ 5 s (target ≥ 7); brief reaction/insert cuts (≤ 2.5 s) are left out of the base-take median when pacing is balanced. Every other change is a move inside the take. **[A][Q]**
- [ ] **Every shot after a hard cut is alive from its first frame**: reaction/insert shots push in (they start 6 % / 3 % wider), other cut shots drift; a `hold` after a cut becomes a drift; if the shot would still start slowly, the engine adds a small easing drift (+3.5°/s at the cut, fading out, ≤ 2.1° extra). Smoothing, jerk polish and detours never blend across a cut. **[A][Q]**
- [ ] Whip pans last **3–4 frames, never longer**, and are rare, a joke. A whip ends a take. **[A][Q]**
- [ ] Hide a pose change (sitting down, standing up) inside a camera move. **[G]**

**Move (every frame)**
- [ ] The camera moves in **≥ 90 % of frames** and is never still for more than 36 frames (target ≤ 24). A frame counts as moving if the camera travels ≥ 0.15 m/s, turns ≥ 2°/s, changes scale ≥ 0.2 % per frame, or shifts the target ≥ 0.08 % of the distance per frame. **[A][Q]**
- [ ] Holds are slow moves: push 4.5°/s plus 8 % closer, pull, crane, arc 7°/s, drift 4°/s, fly-by 0.25 m/s. The life layer adds ±2.5° arc, ±4 % distance and about 1 cm of breathing. **[A]**
- [ ] A move between framings takes **15–24 frames (0.5–0.8 s)** with eased starts and stops. Fast throws accelerate over 4–8 frames. Nothing moves linearly. **[A]**
- [ ] Interpolation is **PCHIP per channel plus Gaussian σ 0.1 s inside each take**. The camera never stops on an intermediate key, and speed and acceleration stay continuous. **[A]**
- [ ] Keep jerks small: angular speed should change < 4°/s between frames, and speed < 10 % + 0.1 m/s. Neighbouring segments should differ in speed by no more than 3–4×. Stretch a hard brake (fly-through into a close-up) over 3–4 keys. **[Q]** warnings
- [ ] The **first frame is already moving**: `first:'flyin'` or `'push'`. **[A][Q]**
- [ ] **Roll 1–4° in 45–65 % of frames**, from a slow sine plus tanh(yaw rate). Use `dutch(S,{from,to,deg})` for comic instability. **[A][Q]**
- [ ] **Shake only on impacts**, ≤ 0.5 s: `impactShake`. Handheld is now a smooth drift, not a shake. **[A]**
- [ ] Motion blur uses a 180° shutter, per pixel from the real camera motion (near/far), with 16 taps on whips. It is deterministic with interleaved workers. **[A]**

**Frame (every composition)**
- [ ] Lens: **FOV 72** (70–80). CU is 62, and ECU/INSERT is 60 (10–12° narrower). **[A]**
- [ ] Height: **eye level up to +0.5 head**, never below the shoulders (guard), and never a low angle on a character. **[A][Q]**
- [ ] Sizes come from the actors' real heights through `frameShot`:

  | Size | Frame |
  |---|---|
  | EWS | hero is a dot |
  | WS | everyone head to feet |
  | MS | about knees up |
  | MCU | chest up |
  | CU | face about 50 % W |
  | ECU | face about 65 % W |
  | INSERT | the object about 35 % H |

  WS and MS grow the distance until every member fits with a margin (`fits`). **[A]**
- [ ] Head at 20–50 % of the height. **Eyes at 28–45 % in close-ups.** Keep the eyes and mouth out of the subtitle band (62–78 % of the height). **[A][Q]** HIGHEYE, SUBBAND
- [ ] **A head is never cut** by the frame edge (HEADCUT is level A in every shot). **[Q]**
- [ ] DOF: wide shots stay sharp to the horizon. In close shots the focus sits on the subject, aperture = 0.0011·min(1.25, 2/max(0.6, d)). **[A]**
- [ ] Safety: never closer than **0.15 m** to geometry or people, never above **ceiling − 0.2 m**, target ≥ 0.3 m. Moves that would pass through a person arc out and up automatically (`detour` in `cam.warn`). **[A][Q]**
- [ ] Keep props the camera must reach (inserts) **in front of** the actors, or use a whip. Otherwise the move flies through the cast. **[G]**
- [ ] Never name a hero whose face is out of frame. **[G]**

**Check**
```bash
python3 tools/cam_log.py --scene <name>            # every threshold above, per frame, in seconds (no pixels); must end "CAMERA: OK"
python3 engine/render.py --scene <name> --all --draft --step 10 --out out/<name>_step10
python3 tools/qa_frames.py out/<name>_step10       # 0 level-A flags: HEADCUT / CUT / SMALL / HIGHEYE / SUBBAND
```

**Conflicts with the older house style (the book wins)**

| Topic | Old house style | Now (book) |
|---|---|---|
| Lens | FOV 42–46 | FOV 72 (CU 62, ECU/INSERT 60) |
| Camera height | Low camera, el −4…−17° for impact | Eye level to +0.5 head; never below the shoulders; no low angle on characters |
| Character size | 35–55 % in most shots | Size follows the shot size. CU/ECU/INSERT crop bodies; WS of three may be about 25–30 % |
| Edges | Nothing cut at the edges | **Heads** are never cut. Bodies may be cropped in MCU/CU/ECU. Bystanders and actors sweeping past during moves are fine |
| Handheld | Nervous handheld shake | Smooth drift; shake only on impacts, ≤ 0.5 s |
| Push-ins | dollyIn 15–25 % | Everyday push 3–10 % plus an arc; deliberate `dollyIn` stays about 25 % for the payoff |
| Camera life | dynamic (±7° arc, ±9 % distance) | normal (±2.5°, ±4 %), because hold moves now carry the motion |

**What the kit cannot measure (guidance only)**
- The book's DOF metric (centre/edge sharpness ratio 4–7) does not fit flat, evenly inked cards. The ratio stays around 1 even with correct focus, so `qa_frames.py` prints it as an info note only.
- The book's EWS "hero is a dot" and its advice to shrink characters to 0.6–0.7 in tight interiors: apply them by hand when the story wants it. QA does not flag `EWS` for size.
- Shot-type variety, ECU and insert counts, motivated cuts, the word-onset rule, and the "do not name an off-screen hero" rule are planning rules. Check them in the plan (`META.camPlan`) and on the contact sheet.

## 3. The approved hero (v4) and the palette

The hero is the default spec (`specs/hero.json` is empty on purpose; every default lives in `rig/spec.js` → `DEFAULT_SPEC`). Any spec you write is deep-merged over him.

**Body and head**
- **Build:** a stickman about 1.25 m tall with a **big bean-shaped head** (radius 0.2 m, about ⅓ of the total height).
- **Bones:** torso 0.30, upper arm 0.215, forearm 0.215, thigh 0.27, shin 0.265 m.
- **Strokes:** thin variable-width ink limbs that taper at the wrists and ankles.
- **Head:** skin `#f4e6cb`, light `#fff8e8`, shade `#b8a3bf`. A thick ink outline that is heavier at the bottom-left, and a warm rim crescent on the upper right.
- **Face:**
  - **hair:** black ink tufts `#211712`;
  - **eyes:** big oval eyes with white highlights;
  - **brows:** brush-stroke;
  - **cheeks:** pink blush.

**Clothes**
- **Top:**
  - A **blue tee**: base `#2f62c4`, dark `#1d3a7e`, light `#4f86e0`, highlight `#8fb3ea`.
  - A red-and-cream **Ukrainian ornament band** at the hem and on the cuffs: ornament `#d23a2e`, cream `#f6e7c8`.
- **Shorts:** tan, `#c9a46a` with light `#e8cf9c`.
- **Sneakers:** cream, `#f6efe2` with sole `#fffaf2`.
- **Cap:** signature **orange-yellow**, `#e8a12a` with shade `#b86d17`.

**Ink and depth**
- Ink `#211712`.
- **Far limbs** (the ones behind the body) are drawn first in a cool dark `#33293d` with no rim.
- **Near limbs** get a paper halo cut, a warm rim `#ffb257` on the upper right, then ink.

**World palette** (the stage defaults)

| Element | Colour |
|---|---|
| Grass | `#90ad5a` with ink blade strokes |
| Dirt path | `#c9a978` |
| Paving | `#b9ad9c` |
| Boards | `#b9824f`–`#c48d58` |
| Sun | `#ffd49a` (intensity 3.3) |
| Hemisphere light | sky `#bcd7ff` / ground `#7d7048` |
| Haze/fog | `#e6d9c2` (indoor `#e9dcc4`) |
| Sky | warm horizon (0.98,0.87,0.70) → blue (0.34,0.56,0.88), soft inked clouds |
| Hills | `#88a85a`/`#7c9c56` |
| Paper | `#f4e6cb` |

Contrast every character against the scene, for example a blue outfit against warm walls.

**Other ready characters** in `specs/`:

| Spec | Character |
|---|---|
| `granny` | bun, wrinkles, vyshyvanka, cane |
| `teacher` | glasses, jacket |
| `girl` | flower wreath with ribbons, pigtails |
| `kozak` | oseledets hairstyle, moustache, sharovary trousers, sash |
| `wife` | bob haircut, round glasses, mustard jacket, blue skirt |
| `saint` | tall-oval head, bun, navy suit, red handbag |

## 4. Setup (once per machine)

```bash
./setup.sh                 # npm three.js, pip playwright+Pillow, playwright chromium, checks ffmpeg, runs tools/doctor.py
# if pip refuses (externally managed Python):   SETUP_VENV=1 ./setup.sh   then use .venv/bin/python3
# bare Linux missing Chromium libs:              sudo python3 -m playwright install-deps chromium
# use an existing Chrome instead of Playwright's: export STICKMAN_CHROMIUM=/path/to/chrome
python3 tools/doctor.py    # re-check any time; renders one small test frame
```

**Requirements**
- Python 3.8+ and Node 18+.
- ffmpeg, needed only to encode the mp4.
- No GPU needed: rendering uses SwiftShader software WebGL.
- `GEMINI_API_KEY` is **optional**: it enables the voice-over and is read only from the environment.

## 5. Workflow, step by step

### Step 1. Brief
Settle these and invent sensible details yourself:
- the premise;
- the beats;
- the location;
- the cast (1–3 per shot);
- the length;
- whether it is narrated.

For a **wordless gag** (15–60 s) use this structure:

| Part | Share of the film | What happens |
|---|---|---|
| Setup | 0–15% | who wants what, in one clear image |
| Escalation | 15–60% | 3 attempts, each bigger, each failing differently |
| Twist | 60–80% | the situation turns |
| Payoff | 80–100% | the resolution plus a button; end on a held pose |

Every beat must read on a phone with the sound off.

For a **narrated film** work **voice-first** (step 3a): write the script, make the voice, and let the **measured** line durations build the timeline. Never time a narrated film by hand.

**Hook rule (every film):** the first 2–3 s are a cold open: the strongest image (usually the punchline pose or the problem) and the strongest line, *before* any setup. The template already opens on the reaction gesture; `vo.py` warns when phrase 1 runs longer than ~3 s.

### Step 2. Characters
- Use the existing specs, **generate** new ones (fast, distinct by construction), or hand-design one (section 7).

```bash
python3 tools/new_character.py --list                                   # every option value
python3 tools/new_character.py --random --seed 11 --count 3 --prefix ep1 --cast-sheet out/ep1_cast.png
python3 tools/new_character.py --name baba --age elder --build short --hair bun --headwear headscarf --extras cane --sheet
```
- Options: `--age kid|teen|adult|elder`, `--build thin|average|heavy|tall|short`, `--head`, `--hair`, `--headwear`, `--facial`, `--glasses`, `--top/--bottom/--shoes`, `--extras scarf,bag,...`, `--skin`, `--eyes`, `--hue`. Anything not given is chosen at random (`--seed` makes it repeatable).
- The palette is **auto-distinct**: each new character is scored against `specs/*.json` (`--against none` to ignore them) and against the rest of the new cast (different hue ≥ 50°, different headwear, hair and head shape, age/build mix).
- Specs go to `specs/` (`--out-dir` to change; it must stay inside the package root for sheets to render). `--cast-sheet` makes a labelled line-up PNG; always look at it.
- Check a hand-made character on its sheet before using it:

```bash
python3 make_character.py specs/<name>.json --out out/<name>/      # out/<name>/sheet.png (turnaround + emotions) + still.png
python3 make_character.py --lineup specs/hero.json,specs/<name>.json --out out/lineup.png
```

### Step 3. Scaffold the scene
```bash
python3 make_scene.py <name> --chars hero,granny --setting school --seconds 20 --vo out/<name>_vo_timing.json
#   --setting  yard | street | room | rooftop | school | shop | hospital | field | kitchen | bus | cafe | office | hallway | park | empty
#              (empty = sky+sun only, build your own place)
#   --chars    1–3 spec names from specs/ (or paths to .json)
#   --vo       timing JSON from tools/vo.py (default out/<name>_vo_timing.json); without it a placeholder timing of --seconds is used
#   world:     --time morning|day|sunset|evening|night  --weather clear|rain|snow|fog|leaves  --seed N  --density 0..2
#              --foreground auto|none|branch|...  --horizon auto|village|city|hills|field|coast  --crowd N  --sunbeams auto|true|false
#              (written into const WORLD={...} in main.js; see §5b)
```

### Step 3a. Voice-first (narrated films)
```bash
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --check            # pronunciation report only, no TTS
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --target 30        # voice + timing + .srt, fitted to 30 s
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --redo hook        # regenerate one line
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --silent --target 30   # no audio: estimated timing to block the film
```
- **Script JSON** (example: `tools/vo_example.json`): `{"voice":"Charon","style":"…: ","target":30,"stress":{"Тарас":"Тара́с"},"phrases":[{"id":"hook","text":"…","pause":0.3,"hook":true},…]}`. Phrase ids are the shot ids used by the story's `PLAN`. `pause` = silence after the line.
- **Engines, never mixed in one film:** `--engine auto` (default) uses Gemini TTS, voice Charon, with the key only from `$GEMINI_API_KEY`; if *any* line fails (quota, 429, network) it redoes **all** lines with edge-tts `uk-UA-OstapNeural`. Force one with `--engine gemini|edge`. Parts are cached per engine, so re-runs only synthesise changed lines.
- **Measured, not estimated:** every line is trimmed and measured with ffmpeg; long internal silences are found too.
- **Target length:** above target+3 % it shortens internal gaps (`--max-gap 0.6`), then pauses (down to `--min-pause 0.15`), then, only if you allow it, speeds up (`--max-speed 1.08`); what is still over is reported with how many characters to cut. Under target−10 % is reported (`--fill` stretches pauses).
- **Stress / pronunciation:** `tools/stress_uk.json` (shared map) + the script's `"stress"` + `--stress file.json` respell words before TTS (e.g. `"замок":"за́мок"`, or a phonetic respelling). `<out>_pronunciation.txt` lists risky words: homographs, Latin letters, digits, abbreviations, names, very long words. Fix them in the script or the stress map, then `--redo` those lines.
- **Outputs:** `<out>.wav`, `<out>_timing.json` (engine, per-line start/end, spoken text, fit report, hook check), `<out>.srt`, the pronunciation report.
- **Timeline:** `story.js` calls `voiceTimeline(T, PLAN)` (`engine/timeline.js`): `TL.TOTAL`, `TL.shot(id)` → `{f0,f1}`, `TL.at(id,u)` (frame at fraction u of a line), `TL.keys` (3 key frames per shot), `TL.captions`. Change the script → re-run vo.py → the film re-times itself.
- Listen to (or speech-to-text check) short lines: TTS sometimes garbles them; regenerate with `--redo` and a clearer style.

This creates `scene/<name>/` with:

| File | Contents |
|---|---|
| `story.js` | beats, poses and emotions |
| `main.js` | world, props, camera and the per-frame render |
| `captions.json` | contact-sheet captions |
| `contact_sheet.py` | the contact-sheet script |
| `index.html` | the page |
| `package.json` | package file |

The placeholder story (hook on the reaction → walk in → greet → react gesture → wave goodbye) renders correctly straight away, timed by the voice JSON (or the placeholder timing). Render its keys once to see the setting, then replace it.

### Step 4. Write the story (`scene/<name>/story.js`)

Export `TOTAL` (frames), `B` (named beat frames), `KEYF` (12–16 key frames covering every beat) and `buildStory(actors)`.

**Coordinates**
- Metres on the actor's card plane, with the ground at y = 0.
- `F` is the facing: 1 faces screen-right (+x), −1 faces left.

**Named gestures and emotions (fastest way to act)**
```js
import { gesture, act, emotion, makeEmotionTrack } from '../../engine/storykit.js';
const pose = gesture('facepalm', P, M, F, x, f0, f1);              // pose function over f0..f1 (o.to = travel to x for run/jump)
const {pose:p2, emo:e2} = act('cry', P, M, F, x, f0, f1);          // gesture + its matching emotion track
const emo = makeEmotionTrack([[0,'neutral'],[90,'surprise'],[160,'laugh']], [40,130]);
```
- **Gestures:** run, jump, fall, point, shrug, facepalm, wave, cry, laugh, cheer, think, bow, scared, angry_stomp, sit_ground (`GESTURE_NAMES`). They also work as slot names in character sheets.
- **Emotions:** neutral, happy, joy, laugh (with tears of laughter), sad, cry (tears), surprise, shock, fear, anger/rage, smug and the older presets (`EMOTION_NAMES`; aliases such as `angry`, `scared`, `joy` map automatically).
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
- **`makeEmotionTrack([[frame, 'happy'], ...], [blinkFrames])`** is the emotion track. The emotions are neutral, happy, surprised, angry, sad, smug and scared.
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

### Step 5. World, props and camera (`scene/<name>/main.js`)

**World**
- `const S=createStage({setting, autoHaze:true})`, then `S.buildSetting(setting)` builds the preset. Settings: yard, street, room, rooftop, **school** (blackboard, desks, windows), **shop** (shelves, fridge, counter, sign), **hospital** (bed, IV stand, curtain), **field** (wheat, dirt road, haystacks, scarecrow), **kitchen** (cabinets, stove, sink, table), **bus** (interior, seats, poles, handles, outside sliding past: call `built.busScroll(f)` per frame), **cafe** (espresso counter, pastry case, bistro tables, street window, pendant lamps), **office** (desks, monitors, whiteboard, shelves, city window), **hallway** (stairwell/elevator lobby with animated `built.elevatorDoor` & `built.aptDoor`, mailboxes), **park** (winding stone path, benches, pond, arched lampposts glowing at evening/night). `autoHaze` thins the fog on wide shots so characters keep contrast.
- Add or move pieces with the helpers on `S`. Sizes are in metres, positions are (x, z), and −z goes away from the camera.
  - **Ground:** `ground('grass'|'pave'|'boards', size)`, `path([x,z],[x,z], width, 'path'|'cobble')`, `scatterTufts(n, [x0,z0,x1,z1])`, `flowers`.
  - **Edges:** `kerb([x,z],[x,z])`, `fenceRun([x,z],[x,z], n, {h})`, `railRun`.
  - **Trees:** `tree(x,z,{s,h,fruit})`, `lollipop(x,z,s,col)`.
  - **Buildings:** `house(x,z,{w,h,d,wall,roof,ry})`, `building(x,z,{w,h,d,color,ry,door,awning})`.
  - **Props:** `lampPost(x,z,h)`, `bench(x,z,{len,seat,ry})`, `crate(x,z,s,ry)`, `pot(x,z,s,col)`.
  - **Foreground and background:** `foregroundClumps({xs,z,s,h})`, `hills(n,z)`, `bgTrees(n,box)`, `village(n,z)`, `skyline(n,z)`.
  - **Raw geometry:** `S.add(mesh)` with `S.toon('#hex')` materials, and `S.ctex(w,h,drawFn)` for canvas textures such as signs and posters.

**Camera** — use `autoCamera` (rule book built in, checklist §2a)
```js
import { autoCamera, actorSubject, groupSubject, pointSubject, impactShake, dutch } from '../../engine/camera.js';
const AI=S.actorInfo, W=(id,w)=>story.TL.word(id,w);          // real heights / eyes / shoulders; word onset frames
const boy=actorSubject(AI[0],-0.6,0,{id:0}), dad=actorSubject(AI[1],0.6,0,{id:1}), cake=pointSubject([0.3,0.8,-0.5],0.5);
const cam=autoCamera([
  {at:0, size:'CU', subj:dad, first:'flyin', move:'push', az:24},          // first frame already moving
  {at:W('plan','пиріг'), size:'INSERT', subj:cake, move:'push'},
  {at:B.next, size:'MS', subj:groupSubject(boy,dad), cut:true},            // plain hard cut (jump in place/time); hybrid cut helpers below
  {at:W('ask','То'), size:'WS', subj:groupSubject(boy,dad,cake), move:'crane'},
],{total:TOTAL});
S.setCamera(cam.keys,{plan:cam.plan, people:cam.people});              // plan -> QA knows the shot size; people -> collision guard
impactShake(S,{at:HIT,frames:12,amp:0.6}); dutch(S,{from:HIT+2,to:HIT+34,deg:6});
```
- Sizes: `EWS WS MS MCU CU ECU INSERT`. Moves: `push pull crane arc drift flyby master hold` (`k` scales a move, `dir` sets its side). Beat options: `az`, `dx`, `dy`, `trans` (frames), `cut`, `whip`, `first:'flyin'|'push'`, `label`.
- `cam.warn` lists same-size neighbours, beats placed too close together, and detours around people. `META.camPlan=cam.plan` lets the tools read the plan.
- Raw keys still work: `S.setCamera([[frame,[tx,ty,tz, az°, el°, dist, fov], ease?], ...])`. They now go through the spline (PCHIP + σ 0.1 s), and two keys one frame apart make a cut. Pass `{interp:'legacy'}` for the old per-segment easing.
- **Indoor ceiling:** `roomShell` sets `built.ceiling`, and the camera stays ≤ ceiling − 0.2 m.

**Camera presets** (`engine/camera.js`) build key lists or per-frame effects; combine lists with `shotKeys(...)`:

| Preset | Use |
|---|---|
| `frameShot(size,subj,{az,fov,dy,dx})` | one framing `[tx,ty,tz,az,el,d,fov]` for a shot size (used by autoCamera) |
| `dollyIn` / `dollyOut` | deliberate payoff push (about 25 %) / pull back to reveal |
| `orbit(target,f0,f1,{az0,az1,el,d,steps})` | parallax around the actors |
| `flyThrough([{at,t,az,el,d},…])` | travel through a location along points (the spline keeps the speed continuous) |
| `whip(at,target,{target1,frames})` | whip pan, clamped to 3–4 frames, smeared by motion blur |
| `snapCut(at,fromKey,toKey)` | hard cut in a raw key list (a jump in place or time) |
| `reactionCut(f0,target,{zoom?,fov?,move?,drift?,az?,label?})` | hybrid: hard cut to a reaction CU (comedic punchline / shock, may face the camera), slight push-in from frame 1 |
| `insertCut(f0,target,{fov?,drift?})` | hybrid: hard cut to a detail / prop INSERT (FOV 60), 0.5–1.5 s, gentle push |
| `reverseCut(f0,target,opts)` | hybrid: distant dialogue shot / reverse-shot (default MCU, drift) |
| `sceneCut(f0,target,opts)` | hybrid: jump in location / time / flashback (default MS, drift) |
| `cutTo(f0,target,opts)` / `hardCut` | hybrid: general hard cut to any framing |
| `returnCut(f0,{size,subj,move,az,…})` | hybrid: hard cut back to an earlier framing (e.g. the wide/medium live take) |
| `hardCutKeys(at,from,to,kind?)` | key-list form: `[[at-1,from],[at,to,'cut',kind]]` for manual cameras |
| `cutBudget(seconds,per60=10)` | how many hard cuts fit in the ≤ 10/60 s budget |
| `handheld(S,{amp,from,to})` | smooth handheld drift plus roll (no shake) |
| `punchIn(S,{at,amount,hold})` | comic punch-in, 4–8-frame attack |
| `impactShake(S,{at,frames,amp})` | the ONLY shake: hit or fall, ≤ 15 frames |
| `dutch(S,{from,to,deg})` | comic dutch angle, 0.5–1.5 s |

**Hybrid camera example** (`scene/hybrid_cuts/`, preview `out/preview_hybrid_cuts.png`):

```js
import { autoCamera, actorSubject, groupSubject, pointSubject, reactionCut, insertCut, returnCut } from '../../engine/camera.js';
// the same helpers are re-exported by engine/storykit.js
const cam = autoCamera([
  {at:0,   size:'MS', subj:both, move:'drift', az:24},          // live take
  {at:100, size:'WS', subj:both, move:'arc', az:32},           // still the same live take (a move, not a cut)
  reactionCut(180, girl, {label:'reaction CU (4th wall)'}),   // hard cut -> CU, pushing in from frame 1
  insertCut(240, propP, {label:'insert ECU prop'}),           // hard cut -> detail INSERT, 1.2 s
  returnCut(276, {size:'MS', subj:both, move:'drift', az:28}), // hard cut back to the live MS take
  {at:520, size:'WS', subj:both, move:'crane', az:20},
], {total:TOTAL});
S.setCamera(cam.keys, {plan:cam.plan, people:cam.people});
// META.camCuts = cam.cuts -> [{at, kind:'reaction'|'insert'|'reverse'|'scene'|'cut', size, label, len}]
```
Beat forms that mean the same: `{type:'reactionCut'|'insertCut'|'reverseCut'|'sceneCut'|'cut'|'hardCut', f0, target, …}` or `{at, size, subj, cut:true|'reaction'|'insert'|'reverse'|'scene'}`. Defaults: reaction → CU + push, insert → INSERT + push, reverse → MCU + drift, others → MS + drift. `autoCamera` warns if a reaction/insert shot lasts > 2.5 s or if the cuts exceed 10 per 60 s. `splineTrack` reports `cutKinds` (`{frame: kind}`) next to `cuts`.

**Camera life** (always on): `stage.applyCamera` adds a slow ±2.5°·k arc, ±0.8° elevation, ±4 % distance, target drift and about 1 cm of breathing on top of the track, plus roll. Intensity defaults to `normal`, with `subtle`, `dynamic` and `off` available (`createStage({cameraIntensity})`, `?cam=`, `S.setCameraLife`). Use `S.holdCamera(f0,f1)` for a deliberate still, and keep it ≤ 36 frames.

**QA — motion:** `python3 tools/cam_log.py --scene <name> [--json out/<name>_cam.json]` evaluates the final camera on every frame (spline + FX + life + guards) in seconds. It prints a per-shot table and every book check as ok, WARN or FAIL: moving %, longest still, cuts and median take, composition changes and maximum gap, static compositions, roll %, angular and speed jerks, first frame moving, whip length, camera inside geometry or a person, ceiling clamps, eye-guard raises, and mean screen speed in % W per frame. It must end with `CAMERA: OK`. It also prints a **hybrid cuts** block: every intentional hard cut with its kind, the length of the take after it, the motion in the first frames after it and whether that shot is alive, plus the cut rate per 60 s and the median base take. Hard cuts are take boundaries, so the step at a cut is never counted as a mid-take angular or speed jerk (jerks are skipped ±2 frames around cuts and whips).

**Per frame** (already in the template)
1. `S.applyCamera(f)`.
2. For each actor: `rig(pose)`, then `man.draw(...)`, then `S.placeCard(card, {F, cx:R.hip[0], z}, f)`, then `S.footShadows(...)`.
3. `S.POST.render(S.scene, S.L0, f)`.

**Props held by a character**
```js
const handW=S.cardW(st,f,R.handR), n=S.cardNormal(f);
ball.position.set(handW[0]+n[0]*0.12, handW[1], handW[2]+n[2]*0.12);
```
Use `ballistic(p0,p1,T,t)` from `engine/fx.js` for throws and falls.

**FX** (`engine/fx.js`)
- Drawn on the card: `burst`, `slam`, `stars`, `dust`, `crumbs`, `ghost`.
- In the world: `makeLeaves`, `shake`.

**Multi-shot films:** see `scene/svyat/` for a 48 s, 10-shot narrated film. It shows:
- one global world containing several locations far apart on the x axis;
- one camera track with hard cuts;
- only the actors of the current shot drawn;
- per-shot fog and shadow radius;
- timings loaded from the voice JSON.

### Step 6. Key frames, contact sheet and framing QA
```bash
pkill -f "chrom.*headless"      # always kill stray headless Chromium first
python3 engine/render.py --scene <name> --keys --draft --out out/<name>_keys_draft   # draft: half size, ~2× faster
python3 engine/render.py --scene <name> --keys --out out/<name>_keys                  # full-size keys
python3 tools/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png         # captions from the timeline, red QA tags
python3 tools/qa_frames.py out/<name>_keys                                          # framing QA report
python3 engine/render.py --scene <name> --frames 120,300-305 --out out/<name>_stills    # specific frames / ranges
```
- `--keys` writes `captions.json` (beat per key frame, from the voice timeline) and `qa.jsonl` (actor screen boxes) next to the frames.
- **QA flags (level A):** `SMALL` (WS/MS actor under 30 % of the frame height, or under 25 % in a WS), `CUT` (a shot subject's body leaves the frame in a WS/MS), `HEADCUT` (a head crosses the edge in any shot), `HIGHEYE` (close-up head centre in the top 12 %), `SUBBAND` (eyes or mouth inside the 62–78 % subtitle band), `LOWCON` (actor too close in tone to the haze: `autoHaze`, less fog, another outfit tone). **Notes (level B):** `EDGE` (a bystander in an MS/MCU or an actor swept past during a move), `EYEHIGH20`, and `DOF` (info only). The shot size comes from `cam.plan`. Expected: A/B plate frames may show LOWCON.
- `--draft` also works for `--all` with `--step 2` (or more): a quick low-fps preview film.

### Step 7. Self-review: look at every key frame at full size and fix before going on

Use the quality checklist in section 9. Re-render only the frames you changed (`--frames`), then rebuild the keys and the sheet. If the user wants to approve a preview, show the contact sheet and 2–3 stills now.

### Step 8. Voice-over
Made in step 3a, before the story. If you changed the script, re-run `tools/vo.py` (changed lines only) and re-render the keys; the timeline follows. Without a key or with `--silent` the film is delivered silent; say so in the report. The old `tools/tts.py` still works for existing scenes (`scene/svyat`).

### Step 9. Full render, in the background, and do not abort it
```bash
pkill -f "chrom.*headless"
nohup python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing > out/<name>_render.log 2>&1 &
ls out/<name>_film | wc -l        # progress; the log prints ETA every 50 frames
```
- `--skip-existing` resumes an interrupted render, rendering only the missing frames.
- Use at most 1–2 render processes at once.

### Step 10. Encode and mux, other formats, cover, then verify
```bash
tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav                      # WAV optional; also writes out/<name>_tg.mp4 (< 40 MB)
SUBS=out/<name>_vo.srt KEEP_SRT=1 tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav   # + burned-in word-highlight captions (.ass from the timing), .srt copied beside
python3 tools/sfx.py cues --scene <name> --out out/<name>_sfx.json                  # SFX cues: META.sfx + camera whips
SFX=out/<name>_sfx.json SUBS=out/<name>_vo.srt tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav   # + sound effects mixed under the voice
python3 engine/render.py --scene <name> --all --aspect 16:9 --out out/<name>_film169       # 16:9 (YouTube): re-render, keep the world wide enough
tools/reframe.sh out/<name>.mp4 out/<name>_1x1.mp4 1:1                             # 1:1 or 4:5: cheap crop of the 9:16 film
python3 tools/cover.py out/<name>_keys --pick mid --title "ХТО ВИГРАВ?" --sub "А ти б що обрав?" --badge "1 або 2" --out out/<name>_cover.png --size 1080x1920
```
- The video length wins: the audio is padded or cut to match. Make TOTAL equal `ceil(voice_total·30)` (the voice timeline does it).
- Subtitles are timed from the measured voice: word-highlight `.ass` (active word yellow, ≤ 2 lines, ~66 % height) when `<srt base>_timing.json` exists, otherwise the plain `.srt` style (`SUBPOS=mid` lifts it). Upload the `.srt` separately when the platform supports it.
- Draft films: `FPS=15 tools/mux.sh …` for frames rendered with `--step 2`.
- `--aspect 16:9|1:1|4:5` keeps the vertical field of view, so the sides show more world: check the key frames for empty edges.

**Verify**
- `ffprobe` shows the expected size (1080×1920 for 9:16), 30/1, the expected duration and an audio stream if a voice was used.
- The clean-decode line is printed.
- Extract and look at 3–4 frames: `ffmpeg -ss 12 -i out/<name>.mp4 -frames:v 1 /tmp/c.png` (check a subtitle frame too).

### Report to the user
Include:
- the paths to the mp4s, the .srt and the cover;
- duration and size;
- the contact sheet;
- the shot list with times;
- what is weak.

## 5a. Sound effects, living characters, props, captions (built in)

**Sound effects: a procedural, offline library** (`tools/sfx.py`, numpy, 48 kHz, deterministic; nothing to download)
- Names: whip, swoosh, whoosh, step, thud/impact, pop, plop, cough, ding, bell, laugh, chuckle, gasp, paper, rustle, door, splash, pour, comic_boing, alarm, beep. `python3 tools/sfx.py list` prints them.
- `python3 tools/sfx.py render ding /tmp/ding.wav --var 2` renders one sound. `python3 tools/sfx.py lib out/sfx_lib --vars 3` writes the whole library.
- **Cues:**
  - In main.js, `window.META={sfx:[{f:BITE,name:'pop',gain:-2},{f:COUGH,name:'cough'}], …}`.
  - Then run `python3 tools/sfx.py cues --scene <name> --out out/<name>_sfx.json`. Camera whips from `META.camPlan` are added automatically.
  - The file format is `{"fps":30,"cues":[{"f":120,"name":"thud","gain":-6,"var":1,"rate":1.0}]}` (`"t"` in seconds instead of `"f"` also works).
- **Mix:**
  - `SFX=out/<name>_sfx.json tools/mux.sh …`
  - or by hand: `python3 tools/sfx.py mix out/<name>_vo.wav out/<name>_sfx.json --out /tmp/mix.wav --frames N`.
  - Effects sit at −10…−24 dB and are ducked 6 dB under speech. A soft limiter keeps the peak ≤ −1 dBFS: no clipping, and the voice stays on top.
- Use 3–8 cues per 30 s (impacts, reveals, payoff dings). The soundtrack is voice + effects only: no score, no constant bed.

**Living characters** (on by default for every InkMan; `man.setLife({blink:false, breathe:0})` or `spec.life` switches them off)
- **Auto-blink:**
  - Fires every 2.5–4.5 s and lasts 3–5 frames, staggered per character.
  - It is suppressed while laughing, crying, squinting or angry-lidded.
  - Explicit blinks from the emotion track still work.
- **Idle breathing:** the chest, shoulders and head rise about 4 mm. Hands stay put, so held props keep contact.
- **Lip-sync from the audio:**
  - `tools/vo.py` writes `lipsync.env` (a per-frame mouth envelope from the wav) into the timing JSON.
  - For an older timing: `python3 tools/lipsync.py out/<name>_vo.wav --timing out/<name>_vo_timing.json`.
  - In story.js: `talk: talkTrack(T, ['hook','meet'])` (or `'all'` / `{speaker:'boy'}`). It drives 3 mouth shapes (closed / mid / open) only during those lines.
  - Without an envelope it falls back to a procedural syllable pattern.
  - main.js: `a.man.setLife({talk: story.actors[i].talk})` (the template already does this).
- **Face FX**, hand-inked on the card:
  - Usage: `faceFx: faceFx(fx('red_face',0,70), fx('steam',F+20,F+70), fx('sweat',F,F+80))`.
  - Names: blush, red_face, sweat, steam, sparks, hearts, question, exclamation.
  - `{fade:6, k:1}` sets the fade and strength.
  - Preview: `python3 make_character.py specs/<x>.json --fx-sheet out/<x>_fx.png`.

**Camera smoothness** (automatic in `autoCamera`)
- Every move is retimed until no frame breaks the book's jerk limits: speed change ≤ 10 % + 0.1 m/s per frame, angular change ≤ 4°/s per frame.
- `cam.warn` says "smoothness: N moves lengthened…".
- The eye-level and ceiling guards are soft, so the height curve has no corners.
- `impactShake` frames are marked intentional and are not counted as jerks by `cam_log.py`.
- `{smooth:false}` disables the retiming.
- Cake example: angular jerks 39 → 2, speed jerks 132 → 6. Moving frames 98.5 %, longest still 6 f.

**Props** (`engine/props.js`, 15 toon 3D props; the post pass inks them like every mesh)
- Names: phone, cup, mug, money, keys, plate, jar, box, newspaper, cake, bag, book, bottle, flowers, sign.
- Call `installProps(S, actors)` once (the template does it).
- **Placed:** `S.prop('cake', x, y, z, {s, ry, color, text})`, where (x,y,z) is the bottom centre.
- **Held:** `actors[0].hold('phone', {hand:'L', from:B.meet, to:B.bye, off:[dx,dy], tilt})`.
  - Call `S.updateProps(f,i,st,R)` after `S.placeCard` in renderFrame (already in the template).
  - `'L'` = the near hand (in front of the card); `'R'` = the far hand.
- Preview: `python3 engine/render.py --scene props_sheet --frames 0 --w 1080 --h 1080 --out out/props_check`.

**Captions with word highlight**
- `tools/vo.py` also writes `out/<name>_vo.ass`. Style: ≤ 2 lines, the active word in yellow, a white ink outline + shadow, at about 66 % of the height (safe zone 62–72 %).
- `SUBS=out/<name>_vo.srt tools/mux.sh …` rebuilds that `.ass` for the film's real size from `out/<name>_vo_timing.json` and burns it in.
  - `SUBS=x.ass` uses the file as is.
  - `SUBS_STYLE=srt` forces the old plain style.
- By hand: `python3 tools/subs.py out/<name>_vo_timing.json --ass out/<name>.ass --w 1080 --h 1920 [--ypos 0.665]`.
- `tools/cover.py … --sub "Друга фраза"` adds a second, legible line: about 0.6× the title size, wrapped, yellow ink-outlined, on its own paper ribbon.

**Pixel framing QA**
- With `qa.push({st,R,P,card:a.card})` (the template does this), `S.qa` measures each actor's **real drawn ink**: the card alpha on a 48×96 grid, projected to the screen.
- `qa.jsonl` gains `px:{x0,y0,x1,y1,h,cov,headOut,edges}`.
- `qa_frames.py` then uses the pixels for:
  - SMALL;
  - CUT: ink inside the frame < 98.5 %;
  - HEADCUT: > 4 % of the head ink outside.
- It costs about 1 ms per actor. `?qamask=0` turns it off.

**Characters by age**
- `tools/new_character.py` draws outfits from age-appropriate pools, still random and distinct:

| Age | Top | Bottom | Shoes | Headwear | Extras |
|---|---|---|---|---|---|
| kid | tee / hoodie / dress | shorts | sneakers | cap / panama | backpack |
| teen | hoodie / jacket | trousers | — | cap | — |
| adult | jacket / tee / vyshyvanka | trousers / skirt | shoes | hat / headscarf | bag |
| elder | vyshyvanka / jacket / dress | trousers / sharovary / skirt | shoes / boots | hat / headscarf | cane |

- Colours get calmer with age.
- `--ages all` gives one character per age group (or a list: `--ages kid,kid,adult`). Any explicit option still wins over the pool.

## 5b. World & Atmosphere (3-plane world system, built in)

Any setting (yard, street, room, rooftop, school, shop, hospital, field, kitchen, bus, cafe, office, hallway, park, or your own custom place) gets depth in three planes plus light and weather, from one call after `buildSetting`:
```js
const built=S.buildSetting('yard');
const world=S.buildWorld({timeOfDay:'sunset', weather:'leaves', seed:3, crowd:4});   // all keys optional
```
The scene template already contains `const WORLD={...}; S.buildWorld(WORLD);`. It is deterministic: every moving part is driven by `update(frame,fps)` from `applyCamera`, so any frame renders identically on its own.

| Option | Values (default first) | What it does |
|---|---|---|
| `timeOfDay` | `day` · morning · sunset · evening · night | sky gradient (+stars/moon at night), sun direction/colour/intensity, hemisphere light, fog + haze colour, colour grade; lamps light up at evening/night (a pendant lamp is added to a room that has none) |
| `weather` | `clear` · rain · snow · fog · leaves | rain: slanted ink streaks, damp darker ground, puddles with sky sheen and rings; snow: flakes + snow cover; fog: dense haze + short fog; leaves: falling + fallen leaves. Overcast sky shader for rain/snow/fog. Indoors the weather shows in the window views |
| `seed` | `1` · any integer | clutter layout, prop palette shift, re-dressed wall/floor textures (seed 1 keeps the location's original colours) |
| `density` | `1` · 0..2 | amount of midground clutter and horizon detail |
| `foreground` | `auto` · none · branch · fence · doorframe · table_edge · chair_back · shelf_edge · hanging_lamp · bus_rail | dark near-lens element anchored to a frame corner/edge per take; gives parallax; kept off faces |
| `horizon` | `auto` · village · city · hills · field · coast | 3+ hazed depth bands behind exteriors (hills/mountains, distant roofs/city/church/sea, poles + wires, trees, drifting clouds) |
| `crowd` | `0` · 0..12 | distant hazed silhouettes walking far behind the actors (exteriors) |
| `sunbeams` | `auto` · true · false | god rays through windows (interiors) or slanted rays (exteriors) with dust motes; auto = morning/day/sunset indoors, non-day outdoors |
| `ambient` | `true` | wind sway of trees/tufts/lamps, birds, drifting clouds, dust, bus scroll |
| `retexture` | `true` | procedural textures (brick, wood_planks, tile, plaster, wallpaper, asphalt, grass, concrete) with grime + AO on untextured walls/floors |

**URL overrides** (they also turn the world on for old scenes with no code change): `&time=night&weather=rain&seed=3&density=1.2&fg=branch&horizon=hills&crowd=6&beams=1`; `&world=0` = the old plain look. Example: `python3 engine/render.py --scene orchard --frames 60 --draft --q "time=sunset&weather=leaves"`.

**Custom locations** take part automatically: tag window glass `mesh.userData.window={w,h}` (moving vehicle: `scroll:1`) and push it to `built.windows`; set `built.room={zb,xl,xr,hc}` (back wall z, left/right x, ceiling height) for interiors; lamp groups with `userData.lamp={}` go in `built.lamps`; things that sway: `userData.sway=1`; things the camera may pass through: `userData.noSolid=true`. For a custom foreground or horizon pass `'none'` and add your own; everything else still works.

**Rules.** Transparent / decal extras go on camera layer 1 (`layer1()` from `engine/atmosphere.js`) so the ink normal pass ignores them; weather particles stay on layer 0 on purpose (sharp, ink-rimmed) and are kept 2 m clear of the lens. Weather fog uses `S.setFogBase(near,far)` because autoHaze rescales fog every frame. Preview any combination with `scene/world_preview/` (`?setting=room&cam=wide|medium|low&az=..&time=..&weather=..&seed=..`).

## 5c. Livelier Character Animation (facing, squash & stretch, secondary motion, walk styles)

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
## 5d. Comic Storytelling Overlays & Flashbacks (`engine/comic.js`)

Hand-inked 2D storytelling elements (line-boiled at 12 fps, scaled to `W/1080` so draft and full-res match, zero cost when inactive):
- **Thought bubble:** `S.thoughtBubble(actor, { text, icon, f0, f1, side, scale })` — scalloped paper cloud above the actor's head with trailing bubbles and elastic pop-in/out. Icons: `cake`, `money`, `phone`, `heart`, `skull`, `lightbulb`, `question`, `clock`, `food`.
- **On-screen timer / counter:** `S.counter({ from, to, f0, f1, label, pos, style, prefix, suffix, decimals })` — hand-inked badge in a safe screen area (`top-right` | `top-left` | `top-center` | `bottom-left` | `bottom-right`). Styles: `timer`, `countdown` (pulses red on last 3 s), `score`, `money`, `badge`.
- **Callout arrow & label:** `S.callout({ target, text, f0, f1, dir, color })` — curved hand-inked arrow pointing at an actor or world `[x,y,z]` with a tilted comic label (`dir`: `auto` | `tl` | `tr` | `bl` | `br` | `top` | `bottom`).
- **Flashback mode:** `S.flashback(f0, f1, { sepia, vignette, grain, fade })` — smoothly transitions the post-pass into warm sepia tint + dark oval vignette + subtle vintage grain/wobble, then smoothly returns to normal colour.

- **Phone screen close-up overlay:** `S.phoneScreen({ sender, messages, time, f0, f1, side, typing, battery, scale })` — hand-inked smartphone frame displaying Ukrainian chat bubbles, sender header, time/battery bar, optional per-message `at` pop-in, and animated typing indicator, placed clear of the 62–78% subtitle band.
- **Interactive 3D decor (`engine/world_layers.js`, `engine/stage.js`):**
  - `S.door({ kind: 'hinged'|'elevator', x, y, z, w, h, floor, number, color })` — 3D hinged door or sliding elevator doors with depth alcove behind them; animate deterministically with `door.openAt(f0, f1)` and `door.closeAt(f0, f1)` (auto-updated in `S.applyCamera(f)`).
  - `S.passingCar({ f0, f1, dir, z, x0, x1, color, headlights, scale })` — stylized 3D inked car with rotating wheels and glowing headlights (auto-on at `sunset`/`evening`/`night`) driving smoothly across outdoor scenes (`street`, `yard`, `park`, `field`).
## 6. Performance (CPU only, no GPU)

- Software WebGL runs about **1.7–2.5 s per 1080×1920 frame**, plus about 5 s of page boot.
- Use **1 render worker, never more than 2.** More workers overload small machines.
- Always `pkill -f "chrom.*headless"` before a render and after a crash.

| Length | Frames | Full render |
|---|---|---|
| 15 s | 450 | ~15 min |
| 30 s | 900 | ~30 min |
| 60 s | 1800 | ~60 min |

A 16-frame key pass takes about 40 s (about 20 s with `--draft`, ~1.2–1.4 s per 540×960 frame). Run long renders in the background and report progress at about 25/50/75%.

## 7. New character

**Fast path:** `tools/new_character.py` (step 2) writes a full spec from a few parameters or at random, keeps the cast distinct, dresses each age appropriately (--ages all = kid, teen, adult, elder) and makes a cast sheet. Then fine-tune the JSON by hand if needed.

**By hand:**

1. Copy the closest preset: `cp specs/granny.json specs/<name>.json`. Change `name`, then edit in this order:
   1. `body`: bone lengths in m, `headR`, `torsoW` for bulk, `limbW`, `taper`.
   2. `head`:
      - `shape`: bean, circle, egg, square, tallOval or wide;
      - `skin`;
      - `hair.style`: tufts, none, short, bob, pigtails, bun, twobuns, curls or oseledets;
      - `hair.color`.
   3. `face`:
      - `eyes`: oval, dot, sleepy or button;
      - `brows`: brush, thin, bushy or none;
      - `blush`;
      - `extras`: freckles, moustache, moustache-small, wrinkles or beard-stubble.
   4. `clothes`:
      - `top.type`: tee, hoodie, vyshyvanka, jacket, dress or none;
      - `bottom.type`: shorts, trousers, sharovary, skirt or none;
      - `shoes.type`: sneakers, shoes, boots or barefoot.

      Giving only `color` derives the shades.
   5. `accessories`: cap, hat, panama, sunhat, wreath, headscarf, glasses{style:round|square, tint}, scarf, backpack, bag, cape, cane or sash.
   6. `motion`: walkBounce, lean, energy, idleSway, armSwing, stride.
2. Make characters differ in **silhouette** (head shape, height, bulk, hair, one signature accessory), not only in colour.
3. Run `python3 make_character.py specs/<name>.json --out out/<name>/` and check the sheet: readable face, clean overlaps, colours that pop against the scene.
4. Use it with `make_scene.py --chars <name>,...`, or swap actors at render time: `--q 'a=specs/<name>.json&b=specs/girl.json'`.

The full schema and the drawing internals are in `docs/KIT_REFERENCE.md`.

## 8. New location

- **Small change:** start from the nearest preset, then add, move or recolour pieces in `main.js` after `S.buildSetting(...)`.
- **New place:** `make_scene.py ... --setting empty`, then build it in `main.js`:
  1. a ground (`ground`, `path`);
  2. edges that run diagonally into depth (kerbs, fences);
  3. 2–4 volumetric set pieces behind the action plane (houses or buildings turned with `ry` so a side wall shows, trees);
  4. a background with haze (`hills`/`village`/`skyline`/`bgTrees`);
  5. 1–3 foreground pieces at the bottom corners.
- **Interiors:** close the room with walls **and a ceiling** (`roomShell` sets `built.ceiling` for the camera guard), because wide FOV-72 frames see over open walls. Use `createStage({setting:'room'})` for indoor fog and light.
- **Custom objects:** see `scene/svyat/main.js` for:
  - a church with a steeple;
  - a cinema marquee with canvas-texture signs;
  - a house facade with real window holes and actors peeking from inside;
  - lathe-geometry flames, smoke and a point light;
  - a glowing phone prop with an animated screen;
  - a procedurally drawn 60-person photo.
- **Ready locations** live in `engine/locations.js` (`buildLocation`, helpers `roomShell`, `windowPane`, `chair`, `table`, `ceilingLamp`, `sign`, `floorTex`, `wallTex`). To reuse a new place across films, add a branch there, its name to `LOCATION_NAMES` (and `INDOOR` if it has a ceiling) and to the `--setting` choices in `make_scene.py`. Keep near-lens furniture at the far sides so nothing stands between the lens and the actors.

## 9. Quality checklist (every key frame)

- [ ] **Reads as 3D.** An angled eye-level camera (10–42° off side-on, FOV 72) that keeps moving; receding ground; diagonals; side walls and roofs; haze; a foreground. No theatre-flat look.
- [ ] **Camera rules.** `cam_log.py` ends with `CAMERA: OK`, and the plan follows the §2a checklist.
- [ ] **Size.** WS/MS characters are ≥ 30 % of the frame height (WS of three ≥ 25 %) and readable at phone size (`tools/qa_frames.py` checks it).
- [ ] **Nothing cut.** No head ever cut. In WS/MS no subject's body is cut. Only MCU/CU/ECU/INSERT crop bodies.
- [ ] **No occlusion.** No trunk, post, wall, car, awning or foreground pot covers an actor's face or body, or hides the gap between actors.
- [ ] **Feet visible.** Grass tufts and foreground clumps must not cover legs or feet.
- [ ] **Props touch exactly.** No floating and no passing through the card.
- [ ] **Cards.** Never edge-on; faces readable; emotions match the beat.
- [ ] **Shadows.** Cast shadows and contact shadows are present.
- [ ] **No artifacts.** No black areas (missing ceiling or walls), no `ERR` in the render log, no unintended text. Signs are fine.
- [ ] **Story.** Readable without sound; one clear idea per shot; the first 2–3 s hook.
- [ ] **Voice.** One engine, words stressed right (pronunciation report checked), subtitles in sync.

## 10. Typical errors and fixes

| Symptom | Fix |
|---|---|
| Flat stage / backdrop look | Azimuth 20–35°, keep moving (cam_log), add foreground clumps and diagonal fences or kerbs, turn buildings with `ry` |
| cam_log: `moving frames` / `longest still` FAIL | Give holds a move (`push`, `arc`, `drift`), don't use `hold`, and keep life at normal |
| cam_log: `camera inside … person` | Put the INSERT prop in front of the cast, or make that beat a `whip`. autoCamera arcs out, but staging is cleaner |
| cam_log: `median take` FAIL | Too many cuts or whips: turn unmotivated cuts into moves (brief reaction/insert cuts are accepted when pacing is balanced) |
| cam_log: `shots after hard cuts alive` WARN | A shot starts nearly frozen after a cut: give it `move:'push'`/`'drift'` (never `hold`), or check `?cam=off` is not set |
| QA HEADCUT in CU/ECU | The actor leans in the animation: use a looser size (ECU → CU) or move the beat away from the lean |
| Grass covers the legs | Keep `scatterTufts` out of the actors' area (use the `skip` callback), and keep the foreground low and at the corners |
| A tree or post stands in front of an actor | Move it back in z (behind the actors), or slide it into the gap between actors with the azimuth |
| Tiny characters in wide or establishing shots | Fine for 1–2 s establishing shots only. Otherwise cut closer, or put the actor near the lens (bigger) |
| Cut heads in close-ups or push-ins | Use frameShot sizes (don't hand-tune distance), loosen ECU → CU, and check the actor's lean |
| An actor walks from the wrong side or moonwalks | `walker` x values are LOCAL (F·world); pass `F*from, F*to` |
| An actor appears mirrored or at the wrong place with F = −1 | `mk` takes the **world** x; do not pre-multiply by F |
| A prop misses the hand after the camera orbits | Compute it via `S.cardW` plus the normal offset, never from raw card coordinates |
| Black wedge indoors | Add a ceiling or back wall |
| A sign or awning crosses a head | Move the actor, or change the camera elevation. Check with a single-frame render |
| Render crashes or the machine slows down | Use 1 worker, run `pkill -f "chrom.*headless"`, then resume with `--skip-existing` |
| `three.js is missing` / `playwright is not installed` | Run `./setup.sh` |
| QA: `SMALL` on wide shots | Use MS instead of WS, or bring the actors closer together (fits() widens for spread-out groups) |
| QA: `LOWCON` | `createStage({autoHaze:true})`, push fog back, change the outfit tone |
| Gemini 429 / quota | `vo.py --engine auto` already redoes all lines with edge-tts; never patch single lines with another engine |
| A word is stressed wrong | Add it to `tools/stress_uk.json` or the script's `"stress"`, then `--redo <id>` |
| Film too long for the target | vo.py tightens pauses automatically; then cut the characters it reports, or allow `--max-speed 1.08` |
| `mux.sh` ended with exit 141 (old kits) | Fixed: frames are now listed with a bash array, not `ls \| head` |
| Cast sheet times out | Specs must be inside the package root (the renderer serves only that folder) |

## 11. Package layout
```
SKILL.md                this file
README.md               short human intro
setup.sh                one-time install; tools/doctor.py checks the environment and smoke-tests every tool
requirements.txt        python deps (playwright, Pillow, edge-tts);  package.json / package-lock.json: three@0.170.0
make_scene.py           scaffold scene/<name>/ from scene/_template/ (voice-first, 11 settings)
make_character.py       character sheet / still / line-up;  make_presets.py: sheets for all specs
engine/  render.py      frame renderer (--scene --keys|--frames|--all --draft --step --aspect --vo --skip-existing --q --w --h --mp4)
         kitserve.py    local static server + headless Chromium (SwiftShader)
         stage.js       3D world, camera tracks + camera fx, card billboarding/cardW, builders, presets, autoHaze, QA boxes
         locations.js   school, shop, hospital, field, kitchen, bus, cafe, office, hallway, park (+ helpers)
         camera.js      CAMERA rule book: CAM constants, frameShot sizes, autoCamera, PCHIP spline track, life layer, roll,
                        presets dollyIn/Out, orbit, flyThrough, whip, snapCut, handheld, punchIn, impactShake, dutch
         timeline.js    loadTiming + voiceTimeline: shots, key frames and captions from the measured voice
         storykit.js    mk, keys, walker, blend, segments, safe, keyPose, makeEmotionTrack, gesture, act, emotion, talkTrack, fx, faceFx
         props.js       prop library: 15 toon props, S.prop(...) placed / actor.hold(...) held
         fx.js          burst, slam, stars, dust, crumbs, ghost, makeLeaves, shake, ballistic
         world.js       3-plane world: buildWorld(S,setting,opts), WORLD_DEFAULTS, URL options (§5b)
         world_layers.js foreground parallax presets, midground textures + seeded clutter, horizon bands, window views, ambient life
         atmosphere.js  time-of-day presets, sky shader, lamps, sunbeams + dust, weather (rain, snow, fog, leaves)
         textures.js    procedural ink textures: brick, wood_planks, tile, plaster, wallpaper, asphalt, grass, concrete
         comic.js       comic overlays & flashbacks: thoughtBubble, counter, callout, flashback, phoneScreen (§5d)
         engine.js      toon materials, card, ink/hatching/paper post-pass;  fonts.py: portable font lookup
rig/                    stick rig, IK, ink character drawing (character.js), spec schema (spec.js), key poses, gestures.js
face/                   emotion presets (incl. joy, laugh, cry, fear, rage, shock, tears) + emotion tracks + aliases
specs/                  hero (v4 default), granny, teacher, girl, kozak, wife, saint (+ qa/ test spec)
scene/_template/        voice-first scene template;  scene/neutral/: studio for sheets;  scene/rooftop/: original v4 beat
scene/cake/             example: 30 s narrated kitchen film (SFX cues, face FX, camera smoothness)
scene/props_sheet/      preview of the 15 props + a held phone
scene/world_preview/    preview of any setting x time x weather x seed (world system)
scene/anim_preview/     preview of facing (side/3-4/front), squash+dust, and 6 walk styles
scene/comic_preview/    preview of thought bubbles, counters, callouts, and flashback mode
scene/orchard/          example: 30 s wordless two-actor gag in a yard (approved volumetric look)
scene/svyat/            example: 48 s narrated 10-shot film in a small US town (vo_timing.json included)
tools/  vo.py           voice-first pipeline: stress map, risky words, TTS (Gemini Charon / edge-tts Ostap), measure, fit, .srt
        stress_uk.json  shared Ukrainian stress / respelling map + homograph list
        subs.py         subtitle chunking, .srt writing, phone-sized libass style, word-highlight .ass (write_ass)
        sfx.py          procedural SFX library (offline) + cue files (META.sfx + camera whips) + voice/SFX mixer
        lipsync.py      per-frame mouth envelope from the voice wav (written into vo_timing.json as lipsync.env)
        new_character.py character generator (random/seeded, age-appropriate outfits, distinct palettes, cast sheet)
        qa_frames.py    framing QA (SMALL / CUT / HEADCUT / HIGHEYE / SUBBAND / LOWCON + notes) from qa.jsonl (pixel ink mask when available)
        cam_log.py      camera QA without pixels: every rule-book threshold (moving %, stills, cuts, takes, compositions, roll, jerks…)
        contact_sheet.py contact sheet for any aspect with captions and QA tags
        cover.py        cover / thumbnail PNG with title banner, --sub ribbon and badge
        mux.sh          frames + optional wav (+ SFX= cues, + burned-in .ass/.srt captions) -> mp4 + phone copy
        reframe.sh      9:16 film -> 1:1 / 4:5 crop
        tts.py          older voice tool (used by scene/svyat);  vo_example.json: voice script example
references/             3 small style reference images
docs/KIT_REFERENCE.md   deep reference: spec schema, drawing order, rig internals, pitfalls, upgrade notes (§13 camera rule book)
docs/camera_source_excerpts.md  verbatim camera excerpts (with line numbers) from the user's rule book «ЄДИНА КНИГА ПРАВИЛ» v2.1
```

---

## If you cannot run code

Reproduce the look with whatever you have: an image or video generator, a 3D or 2D animation tool, or hand drawing instructions. Give the tool this specification, including the hex colours. Show it the `references/` images if it accepts images.

### Overall style
A vertical 9:16 cartoon.
- **Characters:** flat 2D hand-inked stickmen, like a children's-book ink drawing coloured with flat fills.
- **World:** a simple, solid 3D world with toon shading in 3 light steps.
- **One drawn finish over both:** slightly wobbly dark-brown ink outlines (`#211712`) on every object edge, fine diagonal cross-hatching in shadowed areas, warm paper grain across the whole image, a soft warm vignette, and pale warm haze (`#e6d9c2`) swallowing distant objects.
- **Light:** warm late-afternoon (`#ffd49a`), coming from the upper left-front. Long soft cast shadows of everything, characters included, fall on the ground toward the lower right.

### Characters
- **Shape:**
  - big bean or egg heads, about ⅓ of the total height;
  - thin tapered ink-line limbs;
  - small mitten hands;
  - simple flat clothes with sharp hems and a few ink fold strokes.
- **Near and far limbs:** the limbs behind the body are darker and cooler (`#33293d`). The near limbs have a thin cream halo where they cross the body and a warm orange rim light (`#ffb257`) on their upper-right edges.
- **Faces:**
  - large oval eyes with white highlights;
  - brush-stroke brows;
  - pink blush;
  - very readable expressions (happy arcs, wide surprised eyes, angry slanted lids);
  - occasional blinks.
- **The hero:**
  - bean head, skin `#f4e6cb`, black tuft hair;
  - an **orange-yellow cap** (`#e8a12a`);
  - a **royal-blue tee** (`#2f62c4`) with a **red/cream Ukrainian ornament band** (`#d23a2e`/`#f6e7c8`) at the hem and cuffs;
  - **tan shorts** (`#c9a46a`);
  - **cream sneakers** (`#f6efe2`).
- **Other characters** change their silhouette: a granny with a bun, headscarf and cane; a girl with a flower wreath and ribbons; a kozak with a long moustache, red sharovary trousers and a blue sash; a teacher in glasses and a jacket.
- Characters stay **flat drawings standing upright in the 3D world**, always turned mostly toward the camera, never seen edge-on.

### World and camera
- **Camera:**
  - an **eye-level** perspective camera (up to half a head above the eyes), never a low angle on a character;
  - **turned 10–40° from a straight side view**;
  - a wide lens, about 70–80° vertical FOV (close-ups about 60°);
  - always moving: slow pushes, arcs and cranes, one new composition every 1.5–3.5 s, cuts only on a jump in place or time.
- **Depth in every frame:**
  - a foreground element at a bottom corner (grass clump, flower pot, crate);
  - the characters in the middle (wide shots: the whole figure; close-ups: the face, with the eyes at 28–45 % of the height);
  - midground fences, kerbs or benches running diagonally away;
  - background houses showing two walls and a pitched roof, round-canopy trees, hills or rooftops fading into haze.
- **Materials:**
  - grass `#90ad5a` with small ink blade strokes;
  - dirt paths `#c9a978`;
  - paving `#b9ad9c`;
  - wooden boards `#b9824f`;
  - pastel house walls (`#e6c9a0`, `#d9a98c`, `#cfd3b0`);
  - sky from a warm cream horizon to soft blue, with inked cumulus clouds.
- **Never:** a flat painted backdrop, a straight-on side view, photorealism, 3D-modelled characters, glossy plastic shading, neon colours, or text on screen other than in-world signs.

### Motion (for video tools)
- 30 fps.
- The camera never stops: gentle push-ins, arcs and cranes in every shot, 0.5–0.8 s eased moves between framings, 1–4° roll, motion blur, and shake only on impacts.
- Snappy cartoon acting: anticipation before actions, squash and stretch, arcs.
- Hold reactions about ½ s after each gag.
- The ink outlines boil subtly, changing every 2 frames.

### Prompt template
"Vertical 9:16 cartoon frame. Flat hand-inked 2D stickman characters with big bean-shaped heads and thin ink limbs stand in a simple volumetric 3D toon-shaded world. Wobbly dark-brown ink outlines, cross-hatching in the shadows, warm paper grain, warm late-afternoon sun with long cast shadows, pale warm haze in the distance. Eye-level wide-lens camera, 25° off side view, foreground grass clump in the bottom corner, fences running diagonally into depth, houses with visible side walls and roofs behind. Main character: orange-yellow cap, royal-blue t-shirt with a red-and-cream Ukrainian ornament band, tan shorts, cream sneakers, big oval eyes with highlights, pink blush. [scene/action]. Characters fill about half the frame height. No text."
