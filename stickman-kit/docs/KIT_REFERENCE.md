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
- **Emotions:** `makeEmotionTrack([[0,'neutral'],[44,'surprised'],…],[blinkFrames])` gives `{w,blink}`, with a 4-frame crossfade. Add presets in `EMOTIONS` and give every channel a value.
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
