---
name: stickman-ink-films
description: >-
  Use when the user wants a short code-made cartoon, film or skit (about 15–60
  s, usually wordless) with flat hand-inked 2D stickman characters acting inside
  a volumetric 3D ink/paper world.
---
# Ink-stickman films: flat ink characters in a volumetric 3D world (code only)

Make short vertical cartoon films entirely with code. The characters are flat, hand-inked 2D stickmen drawn on cards. The world around them is real 3D geometry with ink outlines and paper grain. This works for any story, any location and 1–3 characters from the kit. For designing the characters themselves, use the **stickman-ink-characters** skill.

## Style rules
- **Hybrid look:**
  - Characters: flat 2D ink drawings on transparent cards. They cast real shadows.
  - World: volumetric 3D (Three.js toon materials), with an ink-outline, hatching and paper post-pass over everything.
  - Never turn the characters into 3D models, and never paint the world as a flat 2D backdrop.
- **The world must clearly read as 3D in every frame:**
  - **Camera:**
    - Use a perspective camera (FOV about 40–46).
    - Keep it 14–40° off side-on. Azimuth is the angle from straight-on to the actors' plane; the approved look used +14…+40°, i.e. the camera on the front-right.
    - Keep it fairly low. Use a negative elevation (looking slightly up, down to about −17°) for heroic, jump, impact and payoff moments.
    - Never hold a dead side-on, eye-level camera: it turns the set into a theatre backdrop.
  - **Camera moves that show parallax:** slow orbit or dolly around the actors, push-ins on jumps, impacts and the payoff, and a low or reverse angle for the twist.
  - **Depth layers:**
    - Foreground: low framing clumps at the bottom edge or corners.
    - Action plane: the actors and their props.
    - Midground: fences, paths, benches and trees placed at different depths, running diagonally into the distance.
    - Background: houses with a visible side wall and roof volume, more trees, hills, a village or a skyline, all fading into haze.
  - **Ground:** it must recede into the distance, with paths, scattered tufts and props at different depths.
  - **Volumes:** trees have round trunks and volumetric canopies seen from below. Houses show two walls and a roof.
  - **Light:**
    - A warm, fairly low sun casts real shadows of the characters and props across the ground.
    - Soft contact shadows sit under the feet.
    - Fog or haze covers the far plane.
  - **Character size:** the characters fill about 35–55% of the frame height in most shots. With 3 actors in 9:16 they land near 30–35%; keep all of them fully in frame.
- **Cards:**
  - Billboard each card 60% of the camera azimuth toward the camera (`yaw = 0.6·az`). Cards must never turn edge-on.
  - Compute every prop contact (a hand, the top of a head, a foot) through the same card transform with `stage.cardW(actorState, f, localPoint)`. Offset held props slightly along the card normal (`stage.cardNormal(f)`) so they sit in front of the card.
- **Acting:** strong silhouettes and lines of action, anticipation, squash and stretch, arcs, overlap, and readable facial emotions with blinks.
- **Format:** 1080×1920 (9:16) by default, 30 fps, H.264 mp4, yuv420p.

## Story structure for a 15–60 s wordless gag
1. **Setup (0–15%):** show who wants what, in one clear image. For example, someone eyes a prize that is out of reach.
2. **Escalation of 3 (15–60%):** three attempts, each bigger and funnier than the last, and each failing in a new way. Change the tactic each time: jump, kick, throw. Add reactions from the other character, such as laughing.
3. **Twist (60–80%):** something unexpected turns the situation around. Often the other character solves it effortlessly, or the failed attempt backfires in a surprising way.
4. **Payoff (80–100%):** the resolution plus a joke button, such as a reversal, a shared reward or a callback. End on a held pose that reads as the ending.

Rules for a wordless story:
- Every beat must read on a phone with the sound off. Use big poses, clear props and cause → effect timing.
- Give each beat an emotion change: curious → determined → angry → hurt → sad → surprised → happy.
- Put a reaction or a pause of 8–15 frames after each gag so it lands.
- Keep the cast to 1–3 characters.

## Workflow
Work from the kit root, `/workspace/stickman-kit/`. Read `README.md` first.

1. **Brief.** Settle the story premise, the gag beats, the location or setting (`yard`, `street`, `room`, `rooftop`, or a custom one built from the stage helpers), the cast (1–3) and the length (15–60 s). Invent sensible details yourself.
2. **Characters.** Pick existing specs from `specs/` (hero, granny, teacher, girl, kozak), or design new ones with the stickman-ink-characters skill: `python3 make_character.py specs/<name>.json --out out/<name>/`. Check the sheet before using a new character.
3. **Scaffold.**
   ```bash
   python3 make_scene.py <name> --chars hero,granny --setting street --seconds 30
   ```
   - This creates `scene/<name>/` with `story.js`, `main.js`, `contact_sheet.py`, `captions.json`, `index.html` and `package.json`.
   - It includes a working placeholder beat (walk in → greet → react → goodbye), a placeholder camera and 8 key frames.
   - The default specs are baked in. Override them at render time with `--q 'a=specs/x.json&b=specs/y.json'`.
4. **Write the story** in `scene/<name>/story.js`:
   - Set `TOTAL`, the named beats `B` and the key frames `KEYF` (12–16 frames covering every beat).
   - Build each actor's pose with `mk` (a pose at world x with facing F), `keys` (key-pose interpolation with easing, foot arcs and hops), `walker` (a procedural walk), `blend` (smooth joins between segments) and `segments` (facing flips). `safe` clamps the limbs to bone length.
   - Drive emotions with `makeEmotionTrack([[frame,'emotion'],...], [blinkFrames])`.
5. **Stage the world and props, and write the camera** in `scene/<name>/main.js`:
   - `S.buildSetting(SETTING)` builds the preset. Add or move props with the stage helpers: `tree`, `house`, `building`, `fenceRun`, `railRun`, `kerb`, `path`, `bench`, `crate`, `pot`, `lampPost`, `foregroundClumps`, `hills`, `bgTrees`, `village`, `skyline`.
   - Camera keys are `[frame,[tx,ty,tz, azimuth°, elevation°, distance, fov]]`, set with `S.setCamera(CAM)`.
   - Props: derive contact frames from the rigs through `S.cardW`. `engine/fx.js` has `ballistic` for throws and falls.
   - FX: `burst`, `slam`, `stars`, `dust`, `crumbs` and `ghost` draw on the card; `makeLeaves` and `shake` work in the world.
6. **Render the key frames and make the contact sheet:**
   ```bash
   pkill -f "chrom.*headless"
   python3 engine/render.py --scene <name> --keys --out out/<name>_keys
   python3 scene/<name>/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
   python3 engine/render.py --scene <name> --frames <f1>,<f2>,<f3> --out out/<name>_stills   # 2–3 full-size stills
   ```
7. **Art-direct before showing anything.** Look at the contact sheet and the stills at full size, and check every frame:
   - [ ] Does it obviously read as 3D depth? Look for an angled, low camera, a receding ground, diagonal lines, side walls, volumes and haze. If it looks like a side-on stage, fix the camera and the layers.
   - [ ] Are the characters about 35–55% of the frame height and readable at phone size?
   - [ ] Is anyone cut off at the frame edges, especially in close or two-shots?
   - [ ] Does any set piece (a trunk, a post, a wall) stand in front of an actor or hide the gap between two actors? Check depth order: put background pieces behind the actors in z, and use the camera angle to slide them into gaps.
   - [ ] Does foreground grass or furniture cover legs or faces? Keep foreground framing low and at the edges.
   - [ ] Do props touch hands and heads exactly, with no floating or passing through?
   - [ ] Are the cards never edge-on, and are the faces readable?
   - [ ] Are there cast shadows and contact shadows on the ground?
   - [ ] Are the story beats readable without words, and do the emotions match the beats?
   - [ ] Are there any black areas (missing ceiling or walls indoors, holes) or rendering errors in the log?

   Fix what fails and re-render the keys.
8. **Show the user** the contact sheet and 2–3 full-size stills. Apply their notes and repeat steps 6–7. **Do not start the full render before the user approves.**
9. **Full render, after approval:**
   ```bash
   pkill -f "chrom.*headless"
   python3 engine/render.py --scene <name> --all --out out/<name>_film --mp4 out/<name>.mp4 --fps 30
   ```
   Run it in the background and monitor the frame count (`ls out/<name>_film | wc -l`).
10. **Check the mp4:**
    - Duration should equal TOTAL/30, at 1080×1920 and 30 fps: `ffprobe -v error -show_entries format=duration:stream=width,height,nb_frames -of default=nw=1 out/<name>.mp4`.
    - It should decode cleanly: `ffmpeg -v error -i out/<name>.mp4 -f null -`.
    - Spot-check about 6 frames by eye for black or broken frames.
11. **Phone copy.** If the mp4 is over 50 MB, make one:
    ```bash
    ffmpeg -y -i out/<name>.mp4 -c:v libx264 -crf 23 -preset medium -pix_fmt yuv420p -movflags +faststart -an out/<name>_tg.mp4
    ```
    Sound is optional. Leave the film silent unless an audio bed is trivial to make.

## Box limits
- There is no GPU; rendering uses software WebGL (SwiftShader) in headless Chromium.
- Kill stray headless Chromium before rendering, and use at most 1–2 render workers. Too many workers have overloaded and restarted the box.
- Expect about 1.8–2.4 s per frame at 1080×1920 (keys are slower to start). Rough full-render times:

  | Length | Frames | Time |
  |---|---|---|
  | 15 s | 450 | ~15–18 min |
  | 20 s | 600 | ~20–24 min |
  | 30 s | 900 | ~30–35 min |
  | 60 s | 1800 | ~60–70 min |

  A 16-frame key pass takes about 30–40 s.
- If `node_modules` is missing after a box restart, run `npm install` in the kit.

## Progress updates
The user is impatient with long waits, so show partial results early:
- After scaffolding, send 1–2 placeholder stills so the setting and cast can be confirmed.
- During key-frame iterations, send the contact sheet as soon as it exists.
- During the full render, report progress at about 25%, 50% and 75%, with a frame or two from the rendered range and an ETA.
- If something breaks, say so immediately rather than waiting for the end.

## Pitfalls learned
- **Flat-backdrop look:** a side-on, eye-level camera with parallel layers reads as a theatre set. Turn the camera 14–40° off side-on, lower it, and add depth layers and parallax moves.
- **Actor hidden behind set pieces:** an actor standing partly behind a trunk or post at a key beat reads as a mistake. Keep set pieces behind the actors in depth, and use the angled camera to place them in the gaps between actors.
- **Characters leaving the frame:** close-ups and push-ins crop the second actor. Re-centre the target between the actors and pull back for two-shots; check the edges on every key frame.
- **Foreground covering legs:** tall foreground plants or grass near the lens covered the actors' legs. Keep foreground framing low, at the bottom edge and corners, and out of the camera path.
- **Cards edge-on:** fully rotating cards with the camera makes them thin or invisible. Use the 60% billboard.
- **Props missing the card:** if a prop is placed from local card coordinates without the card transform, it misses the hand or head once the card yaws. Always go through `cardW`, and offset along the card normal.
- **Indoors, black gaps:** a low camera looking up can see above the walls. Close interiors with a ceiling.
- **Three actors in 9:16:** they need a wider shot, and the outer actors get cropped easily. Scaffolding uses a larger distance for 3 actors; check the edges.
- **Keep approved scenes frozen:** don't edit `scene/orchard` or `scene/rooftop` when changing shared modules. After shared-module edits, re-render one frame of each and diff it against a saved reference.

## File layout
```
stickman-kit/
  make_scene.py            scaffold a new film scene
  engine/
    stage.js               3D world: renderer, sun/shadows, sky, fog, camera tracks, card billboarding + cardW,
                           ground/paths/tufts, fences/rails/kerbs, trees, houses, buildings, props,
                           backgrounds with haze, contact shadows, ink post-pass, presets yard|street|room|rooftop
    storykit.js            mk, keys, walker, blend, safe, segments, keyPose, makeEmotionTrack
    fx.js                  burst, slam, stars, dust, crumbs, ghost, makeLeaves, shake, ballistic
    engine.js              toon/texture helpers, character card, ink/paper post-pass
    render.py              frame renderer + mp4 (--scene --keys/--frames/--all --q --mp4)
  rig/  face/              stick rig + IK, ink character drawing, emotions
  specs/                   character JSON specs (specs/qa/ = test specs)
  scene/_template/         template copied by make_scene.py (story.js, main.js, contact_sheet.py)
  scene/<film>/            one folder per film: story.js, main.js, contact_sheet.py, captions.json
  scene/orchard/           reference film (30 s, yard, 2 actors), approved volumetric look
  scene/rooftop/           earlier reference scene
  out/                     renders, contact sheets, mp4s
```
