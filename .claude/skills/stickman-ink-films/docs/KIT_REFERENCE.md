# stickman-kit — flat inked stickman in a 3D world («1 або 2»)

A reusable kit for building characters in the v4 rooftop stickman style. It's all code: three.js runs in headless Chromium on SwiftShader, so no GPU is needed, and every frame is deterministic.
Deep reference for the code (character rig, spec schema, drawing order, pitfalls). Paths are relative to the package root. Historical note: the default spec reproduces the approved v4 hero of the original rooftop reference film; from the catch on (frame 127+) two deliberate fixes change pixels (lit far hand while gripping the vase, vase pushed clear of head and cap brim).

## 1. Layout
| part | files | what it does |
|---|---|---|
| Engine | `engine/engine.js`, `engine/render.py`, `engine/kitserve.py` | Renderer, toon materials, canvas textures, the character card (a plane that casts a real shadow), and the post-pass: ink edges from depth and normals, screen-space hatching in shadows, bloom, distance haze, paper grain, vignette and grade. Also the frame renderer and the mp4 encode. |
| Rig + character | `rig/anim.js`, `rig/character.js`, `rig/spec.js`, `rig/poses.js` | Easing and keyframe tracks, two-bone IK, the 2D stick rig (bone lengths come from the spec), variable-width brush strokes, near/far limb separation, line boil, smears and ghosts, flat clothes that follow the bones, accessories, and a key-pose library. |
| Face | `face/faces.js` | Emotion presets (neutral, happy, surprised, angry, sad, smug, scared), weight blending, and an emotion timeline with blinks. |
| Scenes + beats | `scene/rooftop/` (main.js world + own vase physics solver, beat.js keyframes), `scene/neutral/sheet.js` (studio for sheets, line-ups and stills) | Worlds, props, physics, camera, and the keyframed beat. |
| Tools | `make_character.py`, `make_presets.py` | Command-line tools. |
| Specs | `specs/hero.json`, `granny.json`, `teacher.json`, `girl.json`, `kozak.json` | Preset characters. |

## 2. Style rules (what makes the look)
1. **The character is 2D and the world is 3D.** The character is drawn on a 2160×1440 canvas at 600 px/m. That canvas is the texture of a vertical "card" at z=0. The card casts a real shadow, and ink edges come only from its alpha (`card.userData.nmat`). Props that should pass in front of or behind the character sit at z ≠ 0. Keep a held object **behind** the card by more than its radius, for example z=-0.17 for the vase, so the hands stay visible on top of it.
2. **Limbs are ink strokes.** Each limb is one variable-width Catmull-Rom brush stroke that tapers from root to tip (`limb()`). Thickness is `body.limbW` and the end taper is `body.taper`. Wherever skin shows, a limb stays a thin ink line.
3. **Near/far separation.** Far limbs are drawn first, in cool dark `palette.far`, with no rim. Near limbs get a paper "halo" cut (`destination-out`), a warm rim offset to the upper right, then ink. Draw order is fixed in `draw()`:
   cape → far leg + shoe + far trouser leg → far arm + hand + far sleeve → backpack → top halo → near trouser halo → near leg + shoe → hip block → near trouser leg → skirt or dress → neck → top + top extras → sash, strap, bag, scarf → hood → head (hair back, rim, ink, skin, hatching, face, hair front, headwear) → near sleeve halo → near arm → cane → hand → near sleeve → FX.
4. **Flat clothes follow the bones.** Every garment is a closed hand-inked shape built in a bone frame (`boneFrame(a,b)`) or the torso frame (`teeL`). Sleeves and trouser legs deform with the elbow and knee. Shapes get a rim offset, a gradient, clipped hatching, and a few fold strokes. Secondary motion comes from `flutter()` (drag against hip velocity, plus a small wave), applied only to hems and cuffs.
   For tailored shapes like shorts, trousers and hip blocks, set `pts.sharp=true`. Smoothed corners turn short legs into bulbs.
5. **The head is a 2D emblem.** It's drawn in a head-local frame where x points forward, y points up, and the radius is 0.2 units, scaled by `body.headR/0.2`. Each head has a rim crescent, a thick ink outline that is heavier at the bottom left, a skin gradient, and hatching only on the back of the skull. That keeps the hatching off the cheek when the head tilts.
6. **World pass.** The toon-shaded 3D world goes through the post-pass, which adds wobbling ink edges that boil every 2 frames, hatching in the darks, bloom on HDR bulbs, haze, and paper grain. The character's line boil also changes every 2 frames (`boil()`).
7. **Rim light.** It's warm and comes from the upper right: `palette.rim` on the character, plus the sun in the scene. If you change the scene light direction, mirror the rim offsets.
8. **Load.** One Chromium and one render worker, never more than 2. SwiftShader only, no GPU. Kill stray `chromium-headless` when you're done.

## 3. CHARACTER SPEC schema (`rig/spec.js` → `DEFAULT_SPEC`)
A spec file is deep-merged over the defaults, and arrays replace the default arrays. A garment that gives only `color` gets derived dark, light and far shades. A non-tee top without a `pattern` gets no pattern.
```jsonc
{ "name": "hero",
  "body": { "torso":0.30, "upperArm":0.215, "foreArm":0.215, "thigh":0.27, "shin":0.265,   // metres
            "headR":0.2, "torsoW":1.0, "limbW":1.0, "taper":1.0, "handSize":1.0 },
  "head": { "shape":"bean|circle|egg|square|tallOval|wide", "skin":"#f4e6cb", "skinLight":"…", "skinShade":"…", "lid":"…",
            "hair": { "style":"tufts|none|short|bob|pigtails|bun|oseledets", "color":"#211712", "ribbon":"#hex (pigtails)", "moustache":"#hex" } },
  "face": { "eyes":"oval|dot|sleepy|button", "brows":"brush|thin|bushy|none", "browColor":null, "mouth":"default", "blush":1.0,
            "extras":["freckles","moustache","moustache-small","wrinkles","beard-stubble"] },
  "clothes": {
    "top":    { "type":"tee|hoodie|vyshyvanka|jacket|dress|none", "color":"#2f62c4", "dark":"…", "light":"…", "far":"…", "hi":"…",
                "shirt":"#f3ead8 (jacket V / hoodie strings)", "tie":null,
                "pattern": { "band":true, "stripes":false|"#hex", "emblem":"sun|star|heart|null", "panel":false, "cuffs":true } },
    "bottom": { "type":"shorts|trousers|sharovary|skirt|none", "color":"#c9a46a", "light":"…", "far":"…", "farLight":"…",
                "length":0.36, "flare":0.08, "band":false },          // length/flare/band: skirt and dress
    "shoes":  { "type":"sneakers|shoes|boots|barefoot", "color":"#f6efe2", "sole":"…", "far":"…", "farSole":"…", "accent":null, "lace":null } },
  "accessories": [ {"type":"cap","color":"#e8a12a","dark":"#b86d17"} ],
  //  cap | hat{color,band} | wreath{flowers[],ribbons[]} | headscarf{color,dots} | glasses{style:round|square,color}
  //  scarf{color} | backpack{color,strap} | bag{color} | cape{color,length} | cane{color} | sash{color}
  "palette": { "ink":"#211712", "far":"#33293d", "rim":"#ffb257", "ornament":"#d23a2e", "cream":"#f6e7c8", "lid":"#f6e8cf",
               "farOrnament":"…", "farAccent":"…", "farLace":"…", "farSoleLine":"…" },
  "motion":  { "walkBounce":1.0, "lean":0.13, "energy":1.0, "idleSway":1.0, "armSwing":1.0, "stride":1.0 } }
```
Notes:
- `dress` is a top. It draws its own skirt from `bottom.length/flare`, so set `bottom.type:"none"`.
- `vyshyvanka` with `panel:true` adds an embroidered chest column, and `cuffs:true` adds embroidered cuffs.
- `motion` feeds `rig/poses.js` and should feed any walk cycle you write.

## 4. Make a new character, step by step
1. Copy the closest preset: `cp specs/granny.json specs/foo.json`. Change `name`, then work in this order:
   - **Proportions** (`body`): make the head big, keep limbs thin, and use `torsoW` for bulk.
   - **Head** shape and hair.
   - **Face.**
   - **Clothes and accessories.**
   - **Palette:** keep `ink`, `far` and `rim`. Choose clothes that complement the scene light (for dusk, cool blues and teals against the warm sky).
2. Preview: `python3 make_character.py specs/foo.json --out out/foo/`. That writes `sheet.png` (5 turnaround poses plus 5 emotions, about 20 s) and `still.png`.
3. Check the sheet like an art director:
   - The silhouette reads at phone size.
   - The far limbs read as behind.
   - Nothing covers the face in the poses you need.
   - Clothes don't balloon at the knees or elbows.
   - It doesn't look like a recolour of another character: change the shape, not just the colours.
4. Put the character in a world:
   - **Studio still:** `--still walk --emo happy --bg dusk`.
   - **Rooftop film beat:** `--rooftop`.
   - **Line-up against the cast:** `--lineup specs/hero.json,specs/foo.json --out out/lineup.png`.
5. If a new garment or accessory needs a new drawing routine, add it in `rig/character.js` under *SPEC-DRIVEN PARTS* and call it from `draw()` in the correct layer.
   - **Exactly one definition per method.** A duplicated class method silently overrides the first copy.
   - Re-run the hero diff after any edit (§7).

## 5. Build a new scene or beat
- **Scene:** copy `scene/neutral` (simplest) or `scene/rooftop`.
  - **The page must:**
    - import three via the import map;
    - build the world with `makeToon` and `makeCtex`, pushing world meshes into `L0` (the normal/ink pass);
    - add one `makeCard(THREE, new InkMan(spec), CARD_W, CARD_H)` per character;
    - create `POST=makePost(THREE,renderer,camera,W,H)`;
    - expose `window.META={total,…}` and `window.renderFrame(f)`, then set `window.READY=true`.
  - **Each frame:**
    1. Compute the pose.
    2. Call `man.draw(f, R, Rprev, Rprev2, emo.w, emo.blink, fx, R.hip[0])`.
    3. Set `card.userData.tex.needsUpdate=true`.
    4. Position the card at `(hip.x, Y0+CARD_H/2, 0)`.
    5. Call `POST.render(scene, L0, f)`.
- **Beat (keyframes):** see `scene/rooftop/beat.js`.
  - `track([[frame,value,ease],…])` handles numbers or arrays, with ease `lin|in|out|io|sin`.
  - `footTrack([[f,x,y,ang,arcHeight,ease],…])` animates planted feet that lift along an arc.
  - Keyframe these channels: `hip`, `lean` (spine angle), `tilt` (head), `sq` (squash/stretch), `footL/R`, `handL/R` (IK targets).
  - `rig(pose, man.prop)` solves the knees and elbows, then clamp the targets to reach (the "bone-length safety" block) so bones never stretch.
  - Near side = **L**, far side = **R**. The character faces +x.
- **Emotions:** `makeEmotionTrack([[0,'neutral'],[44,'surprised'],…],[blinkFrames])` gives `{w,blink}`, with an eased crossfade of `EMO_FADE` = 8 frames that starts from the face on screen (per key `[f,'name',{fade,k}]`). The renderer morphs the discrete shapes (happy arc, wide eyes) and fades teeth, sweat and tears, so nothing pops. Add presets in `EMOTIONS` and give every channel a value.
- **Poses for stills:** `keyPose(name, prop, motion, x, f, {cane})`, where name is one of stand, walk, action, proud, wave, neutral, happy, surprised, angry, sad.
- **Animation craft:**
  - Push the line of action: crouch before the dive (squash about 0.82, arms swung back), keep the dive straight, arch back for the proud finish.
  - Keep hands off the face.
  - Use `smear` and ghosts on fast moves (`fx.ghost`) and speed lines (`fx.speed`).
  - Render in-betweens to check arcs, not just the keys.

## 6. Preview-first workflow and commands
```bash
cd <package root>   # the folder that contains SKILL.md
python3 make_character.py specs/foo.json --out out/foo/                    # sheet + still (~20 s)
python3 make_presets.py                                                     # all specs + out/presets_sheet.png (~2 min)
python3 engine/render.py --scene rooftop --keys --out out/keys              # 6 key stills of the beat
python3 engine/render.py --scene rooftop --spec specs/kozak.json --frames 20,100,173 --out out/kozak_roof
python3 engine/render.py --scene rooftop --frames 100,110,120,127,131 --out out/inbetweens   # motion sanity check
python3 engine/render.py --scene rooftop --hero --frames 173 --out out/closeup                # close-up camera
python3 engine/render.py --scene rooftop --all --out out/film --mp4 out/film.mp4             # full film (only when approved)
pkill -f chromium-headless   # always afterwards
```
Order of work: specs → sheet → line-up → key stills → in-betweens → (approval) → full render + encode. Never render the full film before the stills are approved.
**Performance** CPU only (no GPU), one worker:
- 1080×1920 rooftop frame: about 1.9 s (first frame 3 s including page boot). The 210-frame film is about 7 min plus about 20 s of encode.
- 3000×1150 sheet row: about 4 s.
- 1080×1920 hero close-up: about 4 s.

## 7. Pitfalls I hit (read before editing)
- **Duplicate methods.** `ink.js` once held two copies of the clothing methods. The later copy silently overrode edits made to the first, and a whole pass of "fixes" never rendered. Grep for duplicate method names after each edit: `grep -n "^  [a-zA-Z]*(.*){" rig/character.js | sort -k2`.
- **Check the hero after edits:** `python3 engine/render.py --frames 50,173 --out /tmp/chk`, then diff it against a copy rendered before your edit (`references/` holds style references only). Nothing outside your change should move.
- **node_modules (three) lives in the package root** and is not shipped. Restore it with `./setup.sh` (or `npm install`), then `python3 -m playwright install chromium` if Chromium is missing.
- **Local web server.** ES modules and the import map need http, not file://. `engine/kitserve.py` starts its own server on a free port, so no separate :8765 server is needed.
- **Every .js folder needs package.json** with `{"type":"module"}` for Node checks: `node --check file.js`.
- **3D props crossing the card plane** (z within their radius) cover the face or hands. Keep them at |z| greater than their radius.
- **IK reach.** A big head means short arms, so a true overhead hold is impossible. Plan grips within `(upperArm+foreArm)*0.98` of the shoulder, and keep the far hand clear of the head and cap brim, which are drawn later and cover it.
- **Smoothed closed shapes** (`shapePath`) round off corners. Use `sharp` for hems and tailored parts.
- **Shell-friendly patches.** When patching files, use exact-string replace with a check that the string was found, instead of fragile multi-line regexes.
- **Physics:** cannon-es was unreliable for the domino chain. The rooftop scene uses its own deterministic 240 Hz rigid-body solver. Reuse it for topples, falls and catches.


## 8. v5 review pass: what changed (Dec 2026)
- **Head shapes.** `square` is a soft superellipse (e=0.88) now, so the kozak no longer reads as a box; his oseledets hugs the skull instead of looping like a handle. Kozak skin shading is lighter (`skinShade` in the spec).
- **Hair.** Pigtails hang down and back below the wreath. The `short` hairline sits higher, with combed strands, so it no longer reads as a beanie. A headscarf hides the hair (granny's bun no longer pokes through). The hair mass is clipped to 1.035×head (it was 1.06, which made a thick rim).
- **3/4-front view.** Set `man.view='front34'` (sheet slot prefix `front:`, e.g. `slots=front:stand`). The face is centred, both eyes are the same size, the head is symmetric, and both legs and arms are inked as near limbs. This is a usable front 3/4 view, but it is not a true front or back view.
- **Option QA spec.** `specs/qa/test_options.json` (hoodie + cape + backpack + barefoot) lives outside `specs/` so it stays out of the cast line-up. The cape is wider at the shoulders and has a neck tie and clasp. Bare feet are skin-coloured with toe lines (they used to be dark stubs).
- **Props in hands.** When `R.hold` is set, the far hand is drawn lighter, with a halo, so it reads on top of the prop. A cane is dropped on the floor while the character holds something.
- **Rooftop retarget.** `buildTimeline(C,catchPos,P)` scales hip height by leg length and hand offsets by arm+torso length. The scaling fades to zero at the catch, so the hands meet the real vase. The held vase is kept beside the head (`P.brim` adds cap-brim clearance). Any spec can now play the rooftop beat.
- **render.py.** `--keys` uses `META.keys` when the scene provides them. `--q 'a=…&b=…'` passes extra scene params.

## 9. Scene: orchard ("The Last Apple", 30 s, 900 f, two actors)
Files: `scene/orchard/{index.html,main.js,story.js,contact_sheet.py}`. A village yard with an apple tree, picket fence, a white hata with a thatched roof, sunflowers and a bench. A (default hero, faces right) and B (default granny; her card flips with `F=±1`).
- `story.js`: poses are authored in world metres with a facing sign, using `mk(P,F,{x,hy,lean,tilt,sq,fl,fr,hl,hr})` (feet relative to the hip, hands relative to the shoulder). Key-pose tracks take `arcL/arcR/hop`. `walker()` is a procedural walk that can carry a cane. Every channel goes through a reach clamp, so bones never stretch.
- `main.js`: props (apple, cap, 2nd apple) are derived from the rigs, so every contact lands exactly: the bonk lands on the hero's head top, the bounce lands in granny's far hand, and the cap lands back on the head.
```bash
python3 engine/render.py --scene orchard --keys --out out/orchard_keys_v2 && python3 scene/orchard/contact_sheet.py out/orchard_keys_v2 out/orchard_contact_sheet_v2.png  # 16 keys + sheet
python3 engine/render.py --scene orchard --hero --frames 240,701,862 --out out/orchard_hero                         # closer stills
python3 engine/render.py --scene orchard --q 'b=specs/girl.json' --frames 372 --out /tmp/x                          # swap actor B
python3 engine/render.py --scene orchard --all --out out/orchard_film --mp4 out/orchard.mp4 --fps 30                # FULL (after approval) ≈ 30–35 min
```
v2 (volumetric, Dec 17): camera az +14..+40° right-front, often low (el down to -17°), FOV 42–46, orbit/push-ins; cards yaw 60% toward camera; tree at (0.22,-0.85) so the angle slides the trunk into the gap between the actors; hata at (-2.9,-4.4) shows its front and side; fence runs diagonally into depth; fog 9–55 m; ~1.8–2.2 s/frame.


## 10. Film kit: reusable modules and scaffold (Dec 17, 2026)
Shared modules extracted from the orchard v2 film, for new hybrid films (flat ink cards in a volumetric 3D world):
- `engine/stage.js`: `createStage({setting})` gives the renderer, scene, perspective camera, sun with shadows, sky and fog. Also:
  - camera tracks `setCamera([[f,[tx,ty,tz,az°,el°,dist,fov]],...])` and `applyCamera(f,hero)`;
  - card billboarding: `yawCard(f)` (60% of the azimuth), `placeCard(card,st,f)`, `cardW(st,f,p)` (local card point to world, for prop contacts), `cardNormal(f)`, `project(p)`;
  - `loadActors([defaults])`, which reads `?a=&b=&c=`;
  - world builders: `ground`, `path`, `tuft`, `scatterTufts`, `flowers`, `foregroundClumps`, `fenceRun`, `railRun`, `kerb`, `tree`, `house`, `building`, `lampPost`, `bench`, `crate`, `pot`, `hills`, `bgTrees`, `village`, `skyline`;
  - `buildSetting('yard'|'street'|'room'|'rooftop')`, `footShadows`, `decal`, `POST`.
- `engine/storykit.js`: `mk`, `keys`, `walker`, `blend`, `safe`, `segments`, `shOf`, `standHip`, `keyPose`, `makeEmotionTrack`.
- `engine/fx.js`: `burst`, `slam`, `stars`, `ghost`, `dust`, `crumbs` (card fx), `makeLeaves`, `shake` (world fx), `ballistic`, `G`.
- `scene/_template/`: the template copied by the scaffold. It has a placeholder beat (walk in, greet, react, goodbye) and a placeholder orbit camera. `contact_sheet.py` reads `captions.json`.
- Orchard and rooftop keep their own code and render pixel-identically (checked on orchard frames 240 and 701, rooftop frames 20 and 173).

```bash
python3 make_scene.py <name> --chars hero,granny --setting yard|street|room|rooftop [--seconds 20] [--force]
python3 engine/render.py --scene <name> --keys --out out/<name>_keys && python3 scene/<name>/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
python3 engine/render.py --scene <name> --all --out out/<name>_film --mp4 out/<name>.mp4 --fps 30    # only after approval
```
Scaffold tests: `scene/teststreet` (3 actors), `scene/testroom` (2), `scene/testyard` (1), `scene/testroof` (2). Skill text: `SKILL_films.md`; characters-skill patch: `SKILL_characters_patch.md`.

## 11. Upgrade: voice-first, generator, gestures, locations, camera presets, QA, output (Dec 17, 2026)
All general-purpose (no character or scene is hard-coded).

**Voice-first** (`tools/vo.py`, `tools/subs.py`, `tools/stress_uk.json`, `engine/timeline.js`)
- script JSON → stress/respelling (shared map + script "stress" + --stress file; per-engine dict allowed) → risky-word report (homographs, Latin, digits, caps, names, long words) → TTS → trim + measure each line (silencedetect also finds internal gaps) → target fit → WAV + timing JSON + .srt.
- Engines: gemini (Charon, key only from $GEMINI_API_KEY, PCM s16le 24 kHz) | edge (uk-UA-OstapNeural, mp3). auto = Gemini for all lines, any failure → edge for ALL lines (never mixed). Parts cached per engine in <out>_parts/<engine>/ keyed by a hash of text+style+voice.
- Fit: > target+3 % → internal gaps to --max-gap (0.6), pauses toward --min-pause (0.15), optional --max-speed atempo; leftovers reported in characters to cut; < target−10 % reported (--fill). Hook: phrase 1 > ~3 s → warning in the report and timing JSON (hookWarn).
- `loadTiming(path,{seconds,ids})` falls back to a placeholder timing (placeholder:true) when the file is missing; `voiceTimeline(T,PLAN,{lead})` → TOTAL, shots, shot(id), shotAt(f), at(id,u), keys (3 per shot), captions, lineAt(f), hookWarn.

**Characters** (`tools/new_character.py`, `rig/gestures.js`, `face/faces.js`)
- Generator: parameters age/build/head/hair/headwear/facial/glasses/top/bottom/shoes/extras/stripes/skin/eyes/hue; --random --seed --count --prefix; 240 candidates per slot scored for distance to existing specs and within the cast (hue < 50° −6, same headwear −3, same hair −2, same head −1, same age+build −1.5). Elders never get pigtails/twobuns; adults/elders rarely shorts. Writes a "generated" block into each spec. --sheet / --cast-sheet (specs must be inside the kit root).
- New face presets joy, laugh (tears 0.35), fear, rage, cry (tears 1), shock; aliases via `emoName`; `EMOTION_NAMES`. Tears are drawn by character.js (streams + animated drop).
- Gestures: run, jump, fall, point, shrug, facepalm, wave, cry, laugh, cheer, think, bow, scared, angry_stomp, sit_ground. `gesturePose(name,P,M,F,x,u,f,o)`; storykit `gesture()`, `act()`, `emotion()`; keyPose accepts gesture names (sheet slots). Hand-to-face target sits below hat brims (faceAt).

**Picture** (`engine/locations.js`, `engine/camera.js`, `engine/stage.js`, `tools/qa_frames.py`)
- Locations school, shop, hospital, field, kitchen, bus (INDOOR set → room light/fog). Bus: no furniture between lens and aisle; `built.busScroll(f)` slides the outside.
- Camera presets dollyIn/dollyOut/orbit/flyThrough/whip/snapCut/shotKeys (key lists) and handheld/punchIn/impactShake (per-frame fx applied inside applyCamera; deterministic noise).
- `createStage({autoHaze:true})` scales fog near/far with camera distance/4. `S.qa(f,[{st,R,P}])` sets window.QA_INFO (actor screen boxes); render.py --keys writes qa.jsonl + captions.json; qa_frames.py flags SMALL (< 30 % height), CUT, LOWCON (< 0.11 contrast) with fix hints.
- Template camera: wide = 3.4 / 4.5 / 6.3 by cast size, group shots at ≈ wide·0.8 (QA-clean on a 3-actor school test except the deliberate punch-in and the walk-in frame).

**Output** (`engine/render.py`, `tools/mux.sh`, `tools/cover.py`, `tools/reframe.sh`, `tools/contact_sheet.py`)
- render.py --draft (half size, ?draft=1 → 1024 shadow map), --step N (mp4 at fps/N), --aspect 9:16|16:9|1:1|4:5 (vertical FOV kept), --vo.
- mux.sh: bash nullglob array (fixes exit 141 from `ls | head` under pipefail), concat list (frame gaps OK), SUBS=<srt> burn-in with the libass subtitles filter (style from subs.style_for), SUBPOS, KEEP_SRT, phone copy < MAXMB.
- cover.py: frame or folder (--pick first|mid|last|N), --title/--sub banner, --badge, --size WxH crop. reframe.sh: 9:16 → 1:1 / 4:5 crop (16:9 = re-render).
- doctor.py: environment (ffmpeg, libass, silencedetect, edge-tts, key), core files, py_compile, vo --check/--silent, generator, subs, test render, qa_frames; --fast skips the render.

```bash
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --target 30
python3 tools/new_character.py --random --seed 5 --count 3 --prefix ep --cast-sheet out/ep_cast.png
python3 make_scene.py <name> --chars ep_1,ep_2,ep_3 --setting school --vo out/<name>_vo_timing.json
python3 engine/render.py --scene <name> --keys --draft --out out/<name>_keys_draft && python3 tools/qa_frames.py out/<name>_keys_draft
python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing
SUBS=out/<name>_vo.srt KEEP_SRT=1 tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav
python3 tools/cover.py out/<name>_keys_draft --pick mid --title "…" --badge "1 або 2" --size 1080x1920 --out out/<name>_cover.png
```

## 12. Camera fix: never-static default (Dec 17, 2026)
Feedback on the test film «Солоний тортик»: the camera felt almost static. Measured with `tools/cam_log.py` (before): per second the azimuth moved only ~0.5–1.8° and the distance ~0–1 %; the authored `dollyIn` went 4.35 → 4.30 (1 %), orbits swept 6°, the end shot 4°/1 %, handheld amp 0.3 (≈0.5°), punchIn amount 0.10. Cause: preset amplitudes were shrunk by QA-driven framing and shots held near-fixed keys between presets. There was no default motion.

Fix (engine level, all scenes):
- `cameraLife()` in `engine/camera.js`, applied in `stage.applyCamera` after the camera FX: azimuth ±5°·k triangle arc (period 250 f), elevation ±1.1°·k, distance ±6.5 %·k (period 300 f), target drift ±0.07 m·k. Intensity k: subtle 0.6, normal 1.0, dynamic 1.4 (default), off 0; `?cam=`, `createStage({cameraIntensity})`, `S.setCameraLife()`.
- `S.holdCamera(f0,f1,fade=8)` for a deliberate still camera.
- Whip smear in `engine/engine.js` post shader (uniform `smear`): |Δaz| > 1.6°/frame → horizontal blur 0.009·Δaz of the width, max 0.14.
- handheld default amp 0.5 → 0.8, multipliers 1.6/1.0 → 2.4/1.5.
- `S.camState` and `window.__stage` exposed for tools; new `tools/cam_log.py` per-shot motion report.
- cake: hook reframed (target x −0.22 → 0.04, d +0.1) to keep the dad inside during the arc; punchIn 0.10 → 0.18.
Result on cake: every shot ok; azimuth sweeps 6.6–17.6° per shot, distance change 6–37 %, mean speed 13–28 %/s, no still stretch.


## 13. Camera rule book (Dec 17, 2026) — supersedes the camera parts of §11–12
Source: the user's «ЄДИНА КНИГА ПРАВИЛ» v2.1 (§13 camera, §14 cuts/composition, §23 thresholds, А.6–А.7 spline, А.12 motion blur). Verbatim excerpts with line numbers are in `docs/camera_source_excerpts.md`. The checklist for authors is SKILL.md §2a. This section covers the internals.

**engine/camera.js**
- [ ] `CAM`: FOV 72 / CU 62 / ECU 60 / INSERT 60, TRANS 15–24 frames, FAST 4–8, WHIP_MAX 4, SHAKE_MAX 15, STILL_MAX 36 (target 24), MOVING_MIN 0.9, cuts ≤ 10/60 s (target 8), bare cuts ≤ 3, median take ≥ 5 s (target 7), compositions 28–40/60 s with a maximum gap of 3.5 s, static > 4 s at most twice, shot ≤ 11 s, roll 1–4° in 45–65 % of frames, ANG_JERK 4°/s, GEOM_CLEAR 0.15, CEIL_CLEAR 0.2, TARGET_MIN_Y 0.3.
- [ ] Subjects: `actorSubject(S.actorInfo[i],x,z,{id})` (h, eye, shoulder, hr from the spec), `groupSubject(...)`, `pointSubject([x,y,z],size)`.
- [ ] `frameShot(size,subj,{az,fov,dx,dy,margin})`: frame height Hf per size.

  | Size | Hf | Target (ty) |
  |---|---|---|
  | EWS | h/0.10 | |
  | WS | h/0.40 | 0.55h |
  | MS | h/0.56 | |
  | MCU | h/0.78 | eye − 0.13·Hf |
  | CU | face 50 % W | eye − 0.12·Hf |
  | ECU | face 65 % W | eye − 0.06·Hf (eyes at about 44 %) |
  | INSERT | size/0.35 | |

  - d = Hf / (2·tan(fov/2)). Camera height = eye + 0.06, so el = asin((camY − ty)/d).
  - WS/MS/EWS then grow d by 4 % steps until `fits()` passes: every member's box (±(0.1 + 1.3·hr), feet to head top) projects inside the frame with a 10 % margin.
- [ ] `moveEnd(v,move,{k,dir,sec})`: rate-based hold moves.

  | Move | Rate |
  |---|---|
  | push | 4.5°/s + 8 % closer |
  | pull | 3.5°/s + 7 % back |
  | crane | el +7, ty +0.12 |
  | arc | 7°/s |
  | drift | 4°/s |
  | flyby | 0.25 m/s |
  | master | 5°/s |
  | hold | none |

  The hold end of a group shot is re-fitted with `fits()`.
- [ ] `autoCamera(beats,{total})`:
  - fills gaps > 3.5 s with composition beats (±14° arc, scale 0.76);
  - transition length = clamp(14 + 3·travel, 15, 24) frames, starting 0.75·trans before `at`;
  - handles cut (a key 1 frame earlier, ease 'cut'), whip (3–4 frames, ease 'whip') and first:'flyin' (d ×1.45, az +12, arriving at frame 12);
  - clamps az to 10..42 and guards overlapping beats;
  - **person detours**: it builds the real spline, finds every frame closer than 0.4 m to a person, pushes the middle of each run out (d ×1.12, el +3, repeated), and checks again (up to 6 passes);
  - returns `{keys, plan, warn, people}`, where plan entries are `{start, arrive, size, subj:[ids], …}`.
- [ ] `splineTrack(keys)`:
  - PCHIP per channel, then a Gaussian with σ 3 frames inside each take;
  - takes split at cuts (Δf ≤ 1 or 'cut') and whips;
  - whip frames use a cubic ease-in-out;
  - boundary frames stay exact.
- [ ] Life: `cameraLife` gives az ±2.5°·k, el ±0.8, distance ±4 %, target drift 0.04 m and breathing of about 1 cm. Intensity defaults to `normal`. `cameraRoll(f,yawRate)` = 1.7·sin(2πf/170 + 0.7) + 1.5·tanh(yawRate/25).
- [ ] FX:
  - `handheld` is now a smooth drift plus roll;
  - `punchIn` attack is clamped to 4–8 frames;
  - `impactShake` runs ≤ 15 frames and adds roll;
  - `dutch(S,{from,to,deg})`.

**engine/stage.js**
- [ ] `setCamera(keys,{interp:'legacy'|'spline', plan, people})`. Spline is the default, and legacy keeps the old per-segment easing.
- [ ] `camPose(f)` is pure (track + FX + life + guards + roll) and is used by `applyCamera`, `camInfo(f)` and the motion blur.
- [ ] Guards:
  - camera height ≥ the tallest actor's shoulder (eye-level rule);
  - ≤ `built.ceiling` − 0.2 (`roomShell` sets the ceiling);
  - ≥ 0.15 m from solid meshes (`buildSolids`, Box3);
  - ≥ 0.4 m from people (`people` from autoCamera).
- [ ] Motion blur: `motion(f)` computes the near and far screen motion from `camPose(f−1)` itself, so it is deterministic with interleaved workers. The post shader blurs per pixel with mv = far + (near − far)·focus/depth, ×0.5 for a 180° shutter, with 16 taps on whips.
- [ ] DOF:
  - focus = d;
  - aperture = 0.0085·min(1.25, 2/max(0.6, d)), ×1.4 when fov < 66;
  - 16-tap gather, with the CoC capped at 0.009·H.
- [ ] `QA_INFO` adds size, subj, transit, fov, roll and camGuard. `S.qa()` adds the head circle (hx, hy, hr) per actor.
- [ ] `loadActors` fills `S.actorInfo[i]={h,eye,shoulder,hr}` from each spec.

**engine/timeline.js**: `TL.word(lineId, word, off)` estimates a word's first syllable from its syllable share of the measured line, skipping pauses.

**tools/cam_log.py**
- [ ] Reads `S.camInfo` for every frame, with no pixels; one scene takes seconds.
- [ ] Book checks, each reported as ok, WARN or FAIL:
  - moving % (≥ 90) and longest still (≤ 36; target 24);
  - cuts + whips per 60 s (≤ 10; target 8) and median take (≥ 5 s; target 7);
  - composition changes (28–40/60 s), maximum composition (≤ 3.5 s ok, 11 s FAIL) and static compositions > 4 s (≤ 2);
  - roll 1–4° in 45–65 % of frames;
  - angular jerk (> 4°/s per frame) and speed jerk (> 10 % + 0.1 m/s), warnings only, as in the book;
  - first frame moving and whip ≤ 4 frames;
  - camera inside geometry or a person, ceiling clamps and eye-guard raises;
  - mean screen speed in % W per frame (indoor dialogue 1.1–1.9, informative).
- [ ] Composition change: a cut or whip, or since the last anchor a scale change ≥ 25 %, a view turn ≥ 25°, or a target move ≥ 0.5 m, with a 15-frame refractory period. `--json` writes everything.
- [ ] Scenes that don't use stage.js (rooftop, orchard) are skipped politely.

**tools/qa_frames.py**
- [ ] The shot type comes from the plan size.
- [ ] Level A: SMALL (WS/MS < 30 %, WS < 25 %, EWS exempt), CUT, HEADCUT (head radius ×1.15, ×1.0 in ECU), HIGHEYE, SUBBAND (eyes or mouth in 62–78 %), LOWCON.
- [ ] Level B: EDGE (bystanders in MS/MCU, frames in transit), EYEHIGH20, DOF ratio (info only: flat cards measure around 1).

**Conflicts with the older house style** (the book wins; see the SKILL.md §2a table):
- FOV 42–46 → 72;
- low camera → eye level;
- 35–55 % height → depends on the shot size;
- "nothing cut" → "no head cut";
- nervous handheld → impact-only shake;
- dollyIn 15–25 % everyday → push 3–10 % + arc (dollyIn kept for the payoff);
- life dynamic → normal.

**Cake v3 results** (re-planned with autoCamera):
- Beats: 15 plus 2 fillers. Shot types: CU, ECU, MS, MCU, WS, INSERT ×3, crane, pull, fly-by, whip, dutch.
- The jars moved onto a front-left side table, so the camera no longer flies through the boy.
- cam_log: CAMERA OK. Moving 96 %, longest still 14 frames, 3 cuts/whips (6/60 s), median take 6.4 s (warning, target 7), max composition 3.4 s, roll 51 %, 0 frames inside geometry or people.
- qa_frames on a 90-frame draft scan: 0 HEADCUT/CUT/SMALL; LOWCON only on the A/B plate frames.

## 14. Upgrade: SFX, living characters, smooth camera, captions, pixel QA, props, age outfits (Dec 17, 2026)
- **tools/sfx.py**: numpy synthesis at 48 kHz mono.
  - `synth(name,var,rate)` returns float32. `LIB` maps a name to (fn, default dB, description).
  - `mix(voice,cues,frames,fps,duck=6)`: sum the SFX → duck by 6 dB where the voice RMS is high → soft limiter at −1 dBFS.
  - `cues_from_scene()` reads `META.sfx` plus the whips in `META.camPlan` ('whip' at each whip's start frame).
- **tools/lipsync.py**: `envelope(wav,fps)` = 0.45·level(−26…−10 dBFS) + 0.55·syllable contrast vs. the local max (±9 frames). Silence below −42 dBFS → 0. vo.py stores it as `T.lipsync={fps,source,env}`.
- **rig/character.js life layer**: `man.life={blink,breathe,seed,talk,faceFx}`, with `setLife`, `setTalk(fn)` and `setFaceFx(fn)`.
  - `breathe(R,f)` offsets the chest, neck and head (hands stay fixed).
  - `lifeFace(F,f,blink)` adds the auto-blink and quantises talk into closed/mid/open. The auto-blink is suppressed when happyArc>0.5, tears>0.5, eyeH<0.8 or lidAngry>1.05.
  - `drawFaceFx(list,'under'|'over')`: the red_face tint goes under the hair; the lines, sweat, steam, sparks, hearts and ?/! go over it.
  - storykit: `talkTrack(T,lines,o)`, `fx(name,f0,f1,{k,fade})`, `faceFx(...events)`.
  - Sheet URL params: `&ffx=`, `&talk=`, `&blink=`, `&breathe=`.
- **camera.js**: `jerkFrames(keys,{fps,lim})` lists the frames that break the book's jerk limits.
  - `smoothMoves` runs inside autoCamera, up to 40 passes. It widens each offending transition (k0−2, k1+1), bounded by the other keys ±2 and by k1 ≤ at + TRANS_LONG/2.
  - The plan's start/arrive are updated. Constants: `CAM.SPD_JERK=[0.1,0.1]`, `TRANS_LONG=45`.
  - stage.js: soft guards (softplus knee 0.12 m). `addCameraFx(fn,range)` marks intentional frames, and `camInfo().intentional` lets cam_log.py skip them.
- **subs.py write_ass**: PlayRes = the video size.
  - One Dialogue per word; each shows the full cue with the active word in `\1c&H4AD8FF&`.
  - Portrait font 0.039·H, outline 0.09·fs, shadow 0.035·fs, and maxc = (W−100)/(0.68·fs) characters per line.
  - mux.sh builds the .ass when `<SUBS base>_timing.json` exists.
- **Pixel QA**: `qaMask(card,headWorld,headR)` in stage.js draws the card canvas at 48×96 and projects every opaque cell (alpha ≥ 60) through `card.matrixWorld`.
  - It returns `{x0,y0,x1,y1,h,cov,headOut,headY,edges}`.
  - Occlusion by other meshes is ignored (it measures the planar card only).
- **engine/props.js**: builders return {g, grip}; a held prop is re-centred on its grip.
  - `S.updateProps` places it at `cardW(st,f,hand+off) + cardNormal·depth` (near hand 0.07, far hand −0.02), yaw = yawCard.
- **new_character.py**: `OUTFIT[age]` holds weighted pools (top/bottom/shoes/headwear/extras/glasses) and saturation/value ranges.
  - `--ages` cycles the ages over --count. Explicit flags override the pools.

## 15. Universal 3-plane World & Atmosphere system (Dec 17, 2026)

New modules: `engine/world.js` (`buildWorld`, `WORLD_DEFAULTS`, `worldOptsFromQuery`, `CROWD_Z`), `engine/world_layers.js` (`foregroundLayer`, `midgroundDetail`, `horizonLayer`, `windowViews`, `ambientLife`, `FOREGROUND_NAMES`, `HORIZON_NAMES`), `engine/atmosphere.js` (`TIME`, `TIME_NAMES`, `WEATHER_NAMES`, `makeSkyMaterial`, `applyTime`, `makeLamps`, `makeSunbeams`, `makeWeather`, `layer1`, `glowTex`), `engine/textures.js` (`TEX_NAMES`, `paintTexture`, `makeTexture(THREE,name,{seed,size,rep,tint,grime,ao,ink})`).

- **Stage hooks:** `S.buildWorld(opts)` merges `createStage({world})`, opts and URL params and returns `{opts,info,parts,update}` (also `window.WORLD_INFO`); `S.setFogBase(near,far)`, `S.hemi`, `S.sky`, `S.setting`. `applyCamera` calls `world.update(f,30)` and builds the world lazily when URL world params are present. Camera solids skip `userData.noSolid`.
- **Post pass:** new uniforms `hazeCol`, `hazeAmt`, `moodMul`, `moodAdd` (defaults = previous look).
- **Locations:** room / `roomShell` set `built.room`; `windowPane` glass carries `userData.window` and goes to `built.windows`; `ceilingLamp` is a swaying group in `built.lamps`; bus windows scroll.
- **Foreground anchoring:** world-space element at the averaged unprojected NDC corner over camera poses f±36 within the current take: real parallax, but it stays at the frame edge.
- **Window views:** shader with parallax layers at 40/12/4 m behind the glass (sky matches the time of day; weather painted in).
- **Seed variation:** seed≠1 shifts the hue of mid-size coloured props (greens kept) and re-dresses textured walls/floors.
- **Back-compat:** opt-in only; without `buildWorld` or URL params old scenes render as before (`cake`, `orchard` verified).
- **Scaffold:** `make_scene.py --time --weather --seed --density --foreground --horizon --crowd --sunbeams` → `const WORLD={...}` in main.js. Doctor: "world system" check.
- **Previews:** `out/preview_world_planes.png`, `out/preview_world_time.png`, `out/preview_world_weather.png`.

## 16. Upgrade: World/Camera Polish, Livelier Animation & Comic Overlays (Dec 18, 2026)

- **A. World & Camera polish:**
  - Overcast sky shader (`overcast` uniform + linear-space grey palettes in `engine/atmosphere.js`) turns rain, snow and fog skies genuinely overcast grey (and window views match in `engine/world_layers.js`).
  - Snowflakes moved to layer 1 with a soft white radial texture (no ink outline from `nRT`, proper 3D occlusion).
  - Outdoor `seed !== 1` variation visibly changes house/building facades, ExtrudeGeometry/cone roofs, fences, tree foliage tones & placement, and roadside clutter.
  - Camera jerk elimination: fixed soft-clamp knee discontinuity in `engine/stage.js` (`3*KN` → `12*KN`) and added feathered local jerk-free smoothing inside `splineTrack` in `engine/camera.js`. On `scene/cake`, `cam_log.py` drops from 2 angular + 6 speed jerks to **0 angular + 0 speed jerks**.
- **B. Livelier character animation:**
  - `rig/character.js` + `rig/anim.js` + `engine/storykit.js`: `facing` (`side` | `three_quarter` | `front`) + `turn()` / `lookAtCamera`; automatic & manual squash/stretch around ground pivot; velocity/phase-driven secondary motion for hair, ribbons, hood, scarf, skirt; deterministic footstep dust puffs (`stepDustAt` + landing detection); 6 walk styles (`normal`, `sneak`, `run`, `slump`, `confident`, `bounce`) via `walk()` / `move()`.
- **D. Comic storytelling overlays & flashbacks:**
  - New `engine/comic.js` wired into `engine/stage.js` & `engine/engine.js` (2D overlay pass after `postScene` + `fbSepia` / `fbVig` / `fbGrain` post uniforms): `S.thoughtBubble` (9 hand-inked icons + text), `S.counter` (5 styles), `S.callout` (curved ink arrow + label), `S.flashback` (smooth sepia + vignette + grain).
- **Previews:** `out/preview_polish_world.png`, `out/preview_anim_live.png`, `out/preview_comic_fx.png`.

## Hybrid camera: live continuous moves + purposeful hard cuts (engine/camera.js, storykit.js, tools/cam_log.py)

- Philosophy: continuous live camera movement stays the foundation (base takes 3–6 s). Intentional hard cuts inside a scene are welcome for comedic punchlines/reactions, detail inserts (0.5–1.5 s), distant dialogue shot/reverse-shot, and location/time/flashback jumps, within ≤ 10 cuts per 60 s. All other camera craft rules stay: ≥ 90 % moving frames, never still > 36 f (target ≤ 24), eye level to +0.5 head, FOV 72 / CU 62 / ECU-INSERT 60, roll 1–4° in 45–65 % of frames, shake only on impact, head never cut, subtitle band 62–78 % clear.
- Beat forms in `autoCamera`: `{at, size, subj, cut:true|'reaction'|'insert'|'reverse'|'scene'}` or `{type:'reactionCut'|'insertCut'|'reverseCut'|'sceneCut'|'cut'|'hardCut', f0|at, target|subj, size?, zoom?, fov?, drift?, move?, az?, label?}`.
- Helpers (camera.js, re-exported by storykit.js): `reactionCut(f0,target,o)` (CU, push, starts 6 % wider), `insertCut(f0,target,o)` (INSERT FOV 60, push, starts 3 % wider), `reverseCut(f0,target,o)` (MCU), `sceneCut(f0,target,o)` (MS), `cutTo(f0,target,o)` = `hardCut`, `returnCut(f0, beat)`, `hardCutKeys(at, from, to, kind)` for raw key lists, `cutBudget(seconds)`.
- Cut keys carry the kind as a 4th element `[frame, value, 'cut', kind]`; `splineTrack(...).cutKinds` maps cut frame → kind; `autoCamera(...).cuts` lists `{at, kind, size, label, len}` and warns on reaction/insert shots > 2.5 s and on > 10 cuts/60 s.
- Alive after a cut: a shot entered by a cut never holds (`hold` → push for reaction/insert, drift otherwise). For hybrid cut kinds whose first 4 frames would still be slow (< 5°/s turn, little travel), the engine adds a drift of +3.5°/s at the cut that eases out (time constant 0.6 s, extra offset ≤ 2.1°) in the shot's own direction, plus a slow push for reaction/insert. Plain `cut`s of existing scenes get this only if they would start nearly frozen (< 2°/s), so `cake` keeps its exact camera path. `splineTrack(keys,{cutAlive:false})` disables it.
- Per-take smoothing: Gaussian smoothing and the jerk polish never cross a cut. Takes that start on a cut use a mirrored kernel on the start side only (a truncated kernel pulled the first frames back). Detours sample the track without the alive drift.
- Cut detection: a key tagged `'cut'` is a cut; two untagged keys ≤ 1 frame apart count as a cut only if the framing really jumps (target > 0.3 m, azimuth > 6°, distance ×1.3, FOV > 4°), so dense detour/move keys are not mistaken for cuts.
- `cam_log.py` prints a hybrid-cuts block (cut count, cuts/60 s, each cut's kind, take length after it, first-frame motion, alive yes/no), checks "shots after hard cuts alive from the first frame", and accepts brief reaction/insert cuts (≤ 2.5 s) in the median-take check when pacing is balanced (≤ 10 cuts/60 s, ≥ 90 % moving, 0 mid-take jerks). Hard cuts are take boundaries and are never counted as mid-take jerks.
- Test scene: `scene/hybrid_cuts/` (24 s: live MS/WS take → reaction CU cut at f180 → insert ECU cut at f240 → return MS cut at f276). Preview: `out/preview_hybrid_cuts.png`.

## 17. Upgrade: Character/Prop Interactions (B) & 4 New Locations + Interactive Decor (E) (Dec 18, 2026)
- **Part B — Gaze, Prop Physics & Coordinated Actor Interactions:**
  - `rig/character.js` + `rig/anim.js` + `engine/storykit.js`: deterministic `lookAt` (`actor.lookAt(target, f0, f1)`, `S.lookAt(actor, target, f0, f1)`, or `mk(..., { lookAt })`) accepting another actor, a prop mesh/group, or `[x,y,z]`. Applies subtle head pitch tilt, pupil/iris gaze shift, and automatic `side -> three_quarter` softening (preserving explicit `facing: 'front'`).
  - `engine/props.js`: `S.passProp(prop, fromActor, toActor, f0, f1, opts)` (hand-to-hand transfer), `S.throwProp(prop, from, to, f0, f1, { arc, bounces, spin, dust })`, and `S.dropProp(prop, actorOrPos, f0, f1, { groundY, bounces, dust })` with damped bounces and pooled 3D ink dust puffs.
  - `engine/storykit.js` + `engine/stage.js`: `S.patShoulder(a, b, f0, f1)`, `S.nudge(a, b, f0, f1, { power })` (alias `S.push`), `S.highFive(a, b, f0, f1)`, applied via `S.applyInteractions(f, actors, poses, fxs)`.
- **Part E — 4 New 3-Plane Locations & Interactive Decor:**
  - `engine/locations.js` + `engine/world_layers.js` + `make_scene.py`: added `cafe`, `office`, `hallway` (indoor, with `built.elevatorDoor` & `built.aptDoor`), and `park` (outdoor, winding stone path, benches, pond, glowing lampposts at `evening`/`night`). Total 10 preset locations in `LOCATION_NAMES`.
  - `engine/world_layers.js` + `engine/stage.js`: `S.door({ kind: 'hinged'|'elevator', ... })` with `openAt(f0, f1)` / `closeAt(f0, f1)` and `S.passingCar({ f0, f1, dir, z, color, headlights })` with rotating wheels & dusk/night headlights.
  - `engine/comic.js`: `S.phoneScreen({ sender, messages, time, f0, f1, side, typing })` hand-inked Ukrainian chat overlay clear of the subtitle band.

- **World life (Dec 2026):** `engine/collide.js` (actors avoid set pieces, sit on real seats), smooth emotion crossfades, `engine/world_life.js` (near dressing + midground set pieces + reacting ink animals), `engine/world_people.js` (background extras), `engine/world_air.js` (flocks, chimney smoke, butterflies, leaves), new locations `garden`, `market`, `station`, `river`, optional ambience beds (`tools/sfx.py amb`, `AMB=` in mux.sh). See SKILL.md §5b/§5e.

Dec 2026 (2): SKILL.md split into a short core plus docs/*.md chapters; camera holds keep turning the way they arrived, gentler fillers, 18–24-frame transitions, σ 0.13 s; lip-sync v2 (zero lag, mouth shapes); loudness-matched ambience and a voice-babble crowd; new hair, headwear and facial options plus dots pattern; walker v2 with ease in/out and spec.motion personality.

Dec 2026 (3): ElevenLabs is the main voice (Леонід Поліщук hIe25X4hL68hNwSL41Ll, eleven_v4, character timings → real word onsets and vowel lip shapes) and the main sound source (sound-generation effects with per-cue prompts, looped ambience), cached in out/_eleven_cache; Gemini/edge and the procedural library are fallbacks only.
