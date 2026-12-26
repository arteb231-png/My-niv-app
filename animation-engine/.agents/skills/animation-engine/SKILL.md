---
name: animation-engine
description: The NoCodeHack animation engine. Makes animated 9:16 Shorts (toon bean characters, moving 3D camera, ink outline, motion blur, snow and powder effects, captions on the word times, sound) from a story, with Python and ModernGL. One agent does both jobs, director and developer. Use when the user types /animation-engine, says "use the animation-engine skill", or asks to install, check, write, voice, direct, render, review or fix an animated Short with this engine.
---

# NoCodeHack animation engine

You make animated Shorts in code. You do both jobs yourself: the **director** (story, voice, camera brief, review) and the
**developer** (scene code, renders, fixes). One agent is enough. Talk to the user in short plain sentences.

## 0. Find the engine (every session)
- Read `engine-root.txt` next to this SKILL.md. Line 1 = engine root, line 2 = the Python to use. Call them ROOT and PY.
- No such file: this SKILL.md sits in `<ROOT>/.claude/skills/animation-engine/` or `<ROOT>/.agents/skills/animation-engine/`,
  so ROOT is three folders up; PY is `<ROOT>/.venv/Scripts/python.exe` (Windows) or `<ROOT>/.venv/bin/python`.
- Still nothing (the user only has this file): ask for the unzipped `animation-engine` folder with the ink stickman characters
  and run the install (section 1). The public repository has other characters, so do not clone it instead.
- Every command below is `PY -m engine ...` run with the working directory = ROOT. Story folders can live anywhere; pass their path.
  Use the user's current project folder: `./stories/<name>/`.

## 1. Install and check (first run, or when the user says "check my setup")
1. In ROOT: Windows `powershell -ExecutionPolicy Bypass -File install.ps1`, macOS/Linux `bash install.sh`.
   It makes `.venv`, installs `requirements.txt`, runs the setup check and registers this skill for Claude Code
   (`~/.claude/skills/animation-engine`) and Codex (`~/.agents/skills/animation-engine`).
2. Read the `doctor` table it prints and tell the user, one line each: Python, GPU (name), FFmpeg, ElevenLabs key.
   A FAIL line: explain the fix in plain words (docs/troubleshooting.md) and stop until it passes. The key is only a warning.
3. For a setup-only request stop after the check. For a quick-test request, run
   `PY -m engine still examples/quick-test --at 1 4 5.6`, inspect the stills, then
   `PY -m engine render examples/quick-test --quality draft`. Run
   `PY -m engine sheet examples/quick-test/out/draft.mp4`, inspect the sheet and run
   `PY -m engine check examples/quick-test --video examples/quick-test/out/draft.mp4`. Report failures and the full output path.
4. Tell them: in Claude Code type `/animation-engine`, in Codex say "use the animation-engine skill" (a new Claude Code session
   may be needed before the slash command shows up).

## 2. The workflow (a new Short). Stop and wait for the user's OK at each **WAIT**.

### Step 1 · Story (director)
Ask for the idea if there is none. Follow `ROOT/prompts/storytelling.md`: premise in one sentence, the ending first, **ten hooks from the
hook bank scored 0-10**, then `stories/<name>/script.json` with **35-50 s** of short lines, each with `beat`, `speaker`, `text`, `action`, `show`, `pause`, `swipe`.
**Four obligatory rules for every film** (details in storytelling.md; `script` FAILs without them, never relax them yourself):
(1) 35-50 s, every sentence moves the story; (2) the first 2-3 s are an absurd or contrasting scene, an action plus an illogical detail in frame 0 (`odd`), never a question like
"What if..." or «Чи знали ви»; (3) a new framing, action or micro-turn every 2-4 s, no pause over 0.6 s; (4) one contrast, "everybody does A, the hero does B, why?" (`contrast`),
with the answer and the punchline only in the last 3 s. Frame 0 is already the story; no introductions, no titles, no goodbye. Run `PY -m engine script stories/<name>/script.json` and fix the script until it says
`SCRIPT PASS` with no warning you cannot justify. Read its swipe test honestly: a two-second window with nothing new gets cut.
Write `stories/<name>/story.md`: the **cast** (one line per character: role, look, colours), the **place** (from the catalog below), the **props**,
and what is fact and what is invented. Show the user the ten hooks with scores, the lines and the swipe test. **WAIT.**

No idea yet, or the plot is weak: `prompts/story-templates.md` has 24 ready plots by the four obligatory rules, with places, roles, props, moves and effects. Change who, where and what; never copy the words.

### Step 2 · Voice with word times
Two routes, the user picks:
- **ElevenLabs (the default):** `PY -m engine voice stories/<name> --script stories/<name>/script.json`. Every speaker gets the voice from
  `"voices"`; the narrator is Leonid Polishchuk with `eleven_v4`. It writes `voice.mp3` and `words.json` with the time of every word and letter and
  **who** says it, which drives the lips. Finished lines are kept, so a second run pays only for changed lines.
  Plain text works too: `--text script.txt [--voice <id>]`. `PY -m engine voices` lists the voices.
  No key yet: tell them to check the current allowance on the ElevenLabs free plan, sign-up link
  https://try.elevenlabs.io/m7d07a0chdsb (affiliate link). Have them put the key directly in `ROOT/.env`. Never request secrets in chat.
- **Existing recording:** copy the supplied audio as `voice.mp3` (convert with FFmpeg if needed) and its matching word timings as
  `words.json`, a list like `[{"w":"Hello","s":0.0,"e":0.4,"who":"halia"}]` in seconds. Use the existing recording and word times without regenerating either.
If they lack timings, ask permission before sending audio to ElevenLabs with `PY -m engine voice stories/<name> --audio <file>`.
Check for missing, overlapping or out-of-order words and read back 2-3 key times. Run `PY -m engine script` again: now it uses the real times.
Lock the voice before directing.

### Step 3 · Camera brief for the hardest shot (director)
**One take is the default.** A new `Shot` is a hard cut, so the film is ONE `Shot` with many keys: the camera flies, walks and pushes from
place to place. Add a second `Shot` only for a real jump in place or time, at most one per 20 s (`check` FAILs above that).
Write the story for one continuous place, and bring new things into the shot instead of cutting to them.
Read story.md, the cast and words.json. Pick the HARDEST part of that take (the one most likely to fail: fast, long, many things on cue).
Write `stories/<name>/brief.md`: where the camera STARTS (composition), WHAT WE FOLLOW, WHERE the camera is on each key word
(word + its time from words.json), the end frame, and ONE visible test for success. Show it in a few lines. **WAIT.**

### Step 4 · One test shot (developer)
**Take the set from the catalog first.** `engine/places.py` has 64 ready places (street, bazaar, yard, park, village, field, forest, beach, station,
cafe, embankment, funfair, building_site, gas_station, farm, castle, mountains, classroom, living_room, kitchen, bedroom, shop, office, hospital, library, gym, garage, bathroom, theatre, metro, museum, moon, restaurant, cinema, laboratory, police_station, courtroom, bank, barbershop, tv_studio, haunted_house, wedding_hall, arcade, plane_cabin, train_carriage, space_station, pirate_ship, desert, jungle, cave, arctic, rooftop, pool, stadium, graveyard; and nine LARGE ones with a tested walk of 70-160 units for a film in one take: town, big_village, lake_park, seaside, fortress, valley, big_house, school, mall; see "Large places" in SCENE_API.md) and `engine/props.py` has 311 props; see `docs/img/places.jpg` and `docs/img/props-*.jpg`, or draw
any of them with `PY -m engine catalog kitchen guitar --out <folder>`. A place returns named spots to stand and sit on. Dress it with props of this story:
an empty background is a mistake. What the voice names must be in the frame, best of all in somebody's hand. 
**Then the cast, the acting and the camera, also from the ready base** (SCENE_API, "The ready base"): 50 roles (`role("chef")`), 44 extra hats and things to wear, 128 moves (`act`),
32 effects (`EFFECTS`), 26 camera moves (`film`). `PY -m engine catalog cast moves effects` draws them. Write your own only when nothing fits.
**Something new must be as good as the catalog.** The story needs a prop or place that does not exist: build it with `engine/kit.py` as a function `(m, place, ...)`,
run `PY -m engine quality stories/<name>` and open `out/new-props.jpg`, where it stands beside finished props. `FAIL`, or it looks poorer than its neighbours:
add the parts, seams and small marks it has in life and run it again. Do not put it in a shot before that. Rules: SCENE_API, "New props and places must match the catalog".

**Whoever speaks on screen moves the lips:** `lips = Lips(__file__)`, then `expression=lips(t, mood(...), who="halia")`. The narrator's words move nobody's mouth.

**Plan the set before the camera.** Put every place of the story on one street or square, in story order, and let the hero walk from one to
the next. A jump in time also happens inside the take: the light changes, people freeze, snow hangs in the air, or something passes close to
the lens while the set changes behind it. A new line of narration is never a reason for a new `Shot`. The camera arcs in one direction and keeps the face in view;
it does not swing back and forth.

Start from an example: `PY -m engine new stories/<name> --from talking-walk` (a character talks on camera, props change hands) `--from one-take` (a silent walk) or `--from ready-kit` (roles, moves, effects and camera moves from the ready base) 
(both keep your story.md, brief.md, script.json and voice files).
Write `scene.py` with the scene API (`ROOT/engine/SCENE_API.md`; examples: `examples/talking-walk`, `examples/one-take`, `examples/quick-test`, `examples/character-swap`,
`examples/avalanche`). Build ONLY the hardest part from the brief, keyed to the word times.
`PY -m engine still stories/<name> --at <times>` to check framing fast, then
`PY -m engine render stories/<name> --shot <shot> --quality draft`. Give the path. **WAIT** before building the rest.

### Step 5 · Review: one frame per second
`PY -m engine sheet stories/<name>/out/draft.mp4` makes a contact sheet, one frame per second, labelled.
Look at it next to the words. Answer one question: **where does the picture stop keeping up with the story?**
Give the time, what should change, what must stay fixed (the voice timing always), and the frames to compare.

### Step 6 · Measure the mistake, then fix it
A fix is only done when a number says so. `PY -m engine check stories/<name>` measures:
- **head**: head WIDTH against head HEIGHT (not two widths: two widths can both grow and the test still passes),
- **rim**: the rim edge at least 20 % brighter than the cheek next to it,
- **feet**: a planted foot stays on its spot (slip under 2 px), even while the camera moves,
- **camera**: no jerk spikes or sudden rotation steps,
- **solid**: nobody stands in or walks through furniture, stalls, trees and walls,
- **detail**: new props and the place are as rich as the catalog,
- **film** (when script.json is there): 35-50 s, the picture changes at least every 4 s, the answer starts in the last 3 s. A short test scene fails the length, the finished film must not,
- **cuts**: at most one hard cut per 20 s (`Scene(max_cuts=...)` only when the user asks for fast editing).
When the user says something looks wrong and no check covers it, first add a way to measure it (a number, a target, what could fool
the test), then fix, then measure again. Keep the old render; show before and after on the same frames.

### Step 7 · The full Short
Extend the same take with more camera keys (do not add shots for reactions, close-ups or details), then `render --quality draft` for the whole film, sheet + check, **WAIT**, then `--quality preview`
(1080x1920) and, only if they want it, `--quality final` (4K, slow). **All sounds and voices are made with ElevenLabs**: the voice in Step 2,
effects, ambience and music with ElevenLabs sound effects and music, laid over the finished video. The synthesized `cues` and music bed of the engine are only a draft
that marks the times: the finished film has `cues=()` and `music=0`. Every generation spends the user's credits, so show the list of sounds and ask first. Captions pop on the word times.
Deliver the full path of the mp4, its contact sheet and the check result.

## 3. Their own characters
"Give the skill your own references and it runs the same checks for you."
- They give pictures or a description. Every character is drawn in the ink stickman style: big inked
  head, short torso, thin black limbs. Write a stickman-ink-films JSON spec (docs/custom-characters.md; ready ones are in
  engine/characters/cast): body lengths, head shape, skin, hair, face, clothes, accessories. An existing spec file loads as is.
- Change emotions with `mood()`, never with a hard switch.
- Keep the SAME rig, camera and lighting. Render the swap shot. **First check: the feet are still planted on the same spot**
  (`check` feet), then head ratio and rim. Show the side-by-side still from character-swap next to their reference.

## 4. Rules
- Never change the voice timing to fit the picture. Never post or upload anything.
- Never print or commit API keys. `.env` stays local.
- Start small: draft before preview before final, one shot before the film.
- Free-RAM: renders are heavy; one render at a time.
- Treat cost as account-specific. Never extrapolate quotas across plans.
