---
name: stickman-ink-films
description: Make short code-rendered cartoon films (about 10–60 s, vertical 9:16 by default, wordless or narrated) where flat hand-inked 2D stickman characters on cards act inside a volumetric 3D ink-and-paper world. The skill ships its own kit: Three.js in headless Chromium, software WebGL, no GPU, deterministic frames, ffmpeg. Use it when the user wants a stickman cartoon, a skit, an animated short, a «1 або 2» style film, or a story video with these characters. It also has a no-code style spec for tools that cannot run code.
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

The camera is a low, angled perspective camera, so the world always reads as deep, never as a flat theatre backdrop. The sun casts real shadows of the cards onto the ground. Look at `references/` before you start:
- `references/style_orchard_two_shot.jpg`: two actors in a yard. Shows the foreground grass, the angled camera, and the volumetric tree and house.
- `references/style_street_three_actors.jpg`: three actors on a street. Shows the house in depth, the fences and the fire FX.
- `references/hero_v4_sheet.jpg`: the approved hero, with a turnaround and emotions.

## 2. Style rules (non-negotiable)

**Hybrid look**
- Characters stay 2D ink drawings on cards. Never model them in 3D.
- The world is always 3D geometry. Never paint it as a flat backdrop.

**Camera (this matters most)**
- **Angle:** use a perspective camera that is **low** and **14–40° off side-on**. Azimuth 0 means looking straight at the actors' plane, and a positive value puts the camera at the front-right.
- **FOV and elevation:** use a **FOV of 42–46**. Elevation runs from about +4° down to −17°; negative means low and looking up. Use negative elevation for heroic, impact and payoff beats.
- **Never** hold a dead side-on, eye-level camera for more than a moment. It turns the set into a theatre.
- **Moves:** every shot should move a little, so parallax proves the depth. Use a slow orbit (change the azimuth), a dolly or push-in (change the distance), or a crane (change the elevation). Push in on the twist and the payoff.

**Cards**
- Cards are billboarded **60% of the camera azimuth** toward the camera (`yaw = 0.6·az`). This keeps them from ever going edge-on.
- Every point where a prop touches a character (a hand, a head top, a foot) goes through the card transform `S.cardW(state, f, localPoint)`.
- Offset a held prop along `S.cardNormal(f)` (about 0.1–0.15 m) so it sits in front of the card.

**Character size**
- Characters fill **35–55% of the frame height** in most shots.
- Three actors in 9:16 land near 30–35%, and that is fine.
- Nobody's head or feet may be cut by the frame edge unless it is a deliberate close-up.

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

For a **narrated film**, write the voice-over first, make the voice and its timing JSON (step 8), then cut one shot per phrase from that JSON (see `scene/svyat`).

### Step 2. Characters
- Use the existing specs, or design a new one (section 7).
- Check a new character on its sheet before using it:

```bash
python3 make_character.py specs/<name>.json --out out/<name>/      # out/<name>/sheet.png (turnaround + emotions) + still.png
python3 make_character.py --lineup specs/hero.json,specs/<name>.json --out out/lineup.png
```

### Step 3. Scaffold the scene
```bash
python3 make_scene.py <name> --chars hero,granny --setting yard --seconds 20
#   --setting  yard | street | room | rooftop | empty  (empty = sky+sun only, build your own place)
#   --chars    1–3 spec names from specs/ (or paths to .json)
```

This creates `scene/<name>/` with:

| File | Contents |
|---|---|
| `story.js` | beats, poses and emotions |
| `main.js` | world, props, camera and the per-frame render |
| `captions.json` | contact-sheet captions |
| `contact_sheet.py` | the contact-sheet script |
| `index.html` | the page |
| `package.json` | package file |

The placeholder story (walk in → greet → react → goodbye) renders correctly straight away. Render its keys once to see the setting, then replace it.

### Step 4. Write the story (`scene/<name>/story.js`)

Export `TOTAL` (frames), `B` (named beat frames), `KEYF` (12–16 key frames covering every beat) and `buildStory(actors)`.

**Coordinates**
- Metres on the actor's card plane, with the ground at y = 0.
- `F` is the facing: 1 faces screen-right (+x), −1 faces left.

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
- In a two-shot keep the actors about 0.8–1.0 m apart. 9:16 is narrow: at FOV 44 the frame is only about 0.45·distance wide.
- Give the actors slightly different z (0, 0.05) to avoid z-fighting.

### Step 5. World, props and camera (`scene/<name>/main.js`)

**World**
- `const S=createStage({setting})`, then `S.buildSetting(setting)` builds the preset.
- Add or move pieces with the helpers on `S`. Sizes are in metres, positions are (x, z), and −z goes away from the camera.
  - **Ground:** `ground('grass'|'pave'|'boards', size)`, `path([x,z],[x,z], width, 'path'|'cobble')`, `scatterTufts(n, [x0,z0,x1,z1])`, `flowers`.
  - **Edges:** `kerb([x,z],[x,z])`, `fenceRun([x,z],[x,z], n, {h})`, `railRun`.
  - **Trees:** `tree(x,z,{s,h,fruit})`, `lollipop(x,z,s,col)`.
  - **Buildings:** `house(x,z,{w,h,d,wall,roof,ry})`, `building(x,z,{w,h,d,color,ry,door,awning})`.
  - **Props:** `lampPost(x,z,h)`, `bench(x,z,{len,seat,ry})`, `crate(x,z,s,ry)`, `pot(x,z,s,col)`.
  - **Foreground and background:** `foregroundClumps({xs,z,s,h})`, `hills(n,z)`, `bgTrees(n,box)`, `village(n,z)`, `skyline(n,z)`.
  - **Raw geometry:** `S.add(mesh)` with `S.toon('#hex')` materials, and `S.ctex(w,h,drawFn)` for canvas textures such as signs and posters.

**Camera**
- `S.setCamera([[frame,[tx,ty,tz, az°, el°, dist, fov], ease?], ...])`. The target is roughly the actors' chest, about y 0.8.
- Distance for 35–55% height on a ~1.25 m character: one actor 2.8–3.6, two actors 4.0–4.8, three actors 5.8–6.6.
- For **hard cuts** between shots, put two keys one frame apart.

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

### Step 6. Key frames and contact sheet
```bash
pkill -f "chrom.*headless"      # always kill stray headless Chromium first
python3 engine/render.py --scene <name> --keys --out out/<name>_keys
python3 scene/<name>/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
python3 engine/render.py --scene <name> --frames 120,300-305 --out out/<name>_stills    # specific frames / ranges
```
Write real captions into `scene/<name>/captions.json` (`{"title":..., "captions":{"<frame>":"beat"}}`) before making the sheet.

### Step 7. Self-review: look at every key frame at full size and fix before going on

Use the quality checklist in section 9. Re-render only the frames you changed (`--frames`), then rebuild the keys and the sheet. If the user wants to approve a preview, show the contact sheet and 2–3 stills now.

### Step 8. Voice-over (optional)
```bash
export GEMINI_API_KEY=...     # from the user's environment / secret store, never written to a file
python3 tools/tts.py tools/vo_example.json --out out/<name>_vo      # -> out/<name>_vo.wav + out/<name>_vo_timing.json
python3 tools/tts.py script.json --out out/<name>_vo --redo hook    # regenerate one phrase
```

**Script JSON:** `{"voice":"Charon","style":"…: ","phrases":[{"id":"hook","text":"…","pause":0.3}]}`.
- The `pause` values are exact silences after each phrase.
- Stage directions in brackets are **not** spoken.

**Without a key, or with `--silent`:** only the timing JSON is written, with durations estimated from the text length. The film is then rendered and delivered silent. This is a clean, valid result; say so in the report.

**Timing and checks**
- Load the timing JSON in `story.js` (see `scene/svyat/story.js`, `loadTiming`) and cut shots at the phrase boundaries.
- The first phrase must start at frame 0 when there is a hook.
- Listen to, or speech-to-text check, short phrases. TTS sometimes garbles very short lines; regenerate them with a clearer style prompt.

### Step 9. Full render, in the background, and do not abort it
```bash
pkill -f "chrom.*headless"
nohup python3 engine/render.py --scene <name> --all --out out/<name>_film --skip-existing > out/<name>_render.log 2>&1 &
ls out/<name>_film | wc -l        # progress; the log prints ETA every 50 frames
```
- `--skip-existing` resumes an interrupted render, rendering only the missing frames.
- Use at most 1–2 render processes at once.

### Step 10. Encode and mux, then verify
```bash
tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav     # WAV optional; also writes out/<name>_tg.mp4 (< 40 MB)
```
- The video length wins: the audio is padded or cut to match.
- Make TOTAL equal `ceil(voice_total·30)`.

**Verify**
- `ffprobe` shows 1080×1920, 30/1, the expected duration and an audio stream if a voice was used.
- The clean-decode line is printed.
- Extract and look at 3–4 frames: `ffmpeg -ss 12 -i out/<name>.mp4 -frames:v 1 /tmp/c.png`.

### Report to the user
Include:
- the paths to the mp4s;
- duration and size;
- the contact sheet;
- the shot list with times;
- what is weak.

## 6. Performance (CPU only, no GPU)

- Software WebGL runs about **1.7–2.5 s per 1080×1920 frame**, plus about 5 s of page boot.
- Use **1 render worker, never more than 2.** More workers overload small machines.
- Always `pkill -f "chrom.*headless"` before a render and after a crash.

| Length | Frames | Full render |
|---|---|---|
| 15 s | 450 | ~15 min |
| 30 s | 900 | ~30 min |
| 60 s | 1800 | ~60 min |

A 16-frame key pass takes about 40 s. Run long renders in the background and report progress at about 25/50/75%.

## 7. New character

1. Copy the closest preset: `cp specs/granny.json specs/<name>.json`. Change `name`, then edit in this order:
   1. `body`: bone lengths in m, `headR`, `torsoW` for bulk, `limbW`, `taper`.
   2. `head`:
      - `shape`: bean, circle, egg, square, tallOval or wide;
      - `skin`;
      - `hair.style`: tufts, none, short, bob, pigtails, bun or oseledets;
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
   5. `accessories`: cap, hat, wreath, headscarf, glasses{style:round|square}, scarf, backpack, bag, cape, cane or sash.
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
- **Interiors:** close the room with walls **and a ceiling**, because a low camera looks over the walls. Use `createStage({setting:'room'})` for indoor fog and light.
- **Custom objects:** see `scene/svyat/main.js` for:
  - a church with a steeple;
  - a cinema marquee with canvas-texture signs;
  - a house facade with real window holes and actors peeking from inside;
  - lathe-geometry flames, smoke and a point light;
  - a glowing phone prop with an animated screen;
  - a procedurally drawn 60-person photo.
- To reuse a location across films, add it as a new branch in `buildSetting` (`engine/stage.js`) and to the `--setting` choices in `make_scene.py`.

## 9. Quality checklist (every key frame)

- [ ] **Reads as 3D.** An angled, low camera; receding ground; diagonals; side walls and roofs; haze; a foreground. No theatre-flat look.
- [ ] **Size.** Characters are 35–55% of the frame height and readable at phone size.
- [ ] **Nothing cut.** No heads, feet or hands cut at the edges, and no second actor cropped in a two-shot.
- [ ] **No occlusion.** No trunk, post, wall, car, awning or foreground pot covers an actor's face or body, or hides the gap between actors.
- [ ] **Feet visible.** Grass tufts and foreground clumps must not cover legs or feet.
- [ ] **Props touch exactly.** No floating and no passing through the card.
- [ ] **Cards.** Never edge-on; faces readable; emotions match the beat.
- [ ] **Shadows.** Cast shadows and contact shadows are present.
- [ ] **No artifacts.** No black areas (missing ceiling or walls), no `ERR` in the render log, no unintended text. Signs are fine.
- [ ] **Story.** Readable without sound; one clear idea per shot.

## 10. Typical errors and fixes

| Symptom | Fix |
|---|---|
| Flat stage / backdrop look | Raise the azimuth to 20–35°, lower the camera (el −4…−12), add foreground clumps and diagonal fences or kerbs, turn buildings with `ry` |
| Grass covers the legs | Keep `scatterTufts` out of the actors' area (use the `skip` callback), and keep the foreground low and at the corners |
| A tree or post stands in front of an actor | Move it back in z (behind the actors), or slide it into the gap between actors with the azimuth |
| Tiny characters in wide or establishing shots | Fine for 1–2 s establishing shots only. Otherwise cut closer, or put the actor near the lens (bigger) |
| Cut heads in close-ups or push-ins | Raise the target y, pull the distance back, recentre between the actors |
| An actor walks from the wrong side or moonwalks | `walker` x values are LOCAL (F·world); pass `F*from, F*to` |
| An actor appears mirrored or at the wrong place with F = −1 | `mk` takes the **world** x; do not pre-multiply by F |
| A prop misses the hand after the camera orbits | Compute it via `S.cardW` plus the normal offset, never from raw card coordinates |
| Black wedge indoors | Add a ceiling or back wall |
| A sign or awning crosses a head | Move the actor, or change the camera elevation. Check with a single-frame render |
| Render crashes or the machine slows down | Use 1 worker, run `pkill -f "chrom.*headless"`, then resume with `--skip-existing` |
| `three.js is missing` / `playwright is not installed` | Run `./setup.sh` |

## 11. Package layout
```
SKILL.md                this file
README.md               short human intro
setup.sh                one-time install; tools/doctor.py checks the environment
requirements.txt        python deps (playwright, Pillow);  package.json / package-lock.json: three@0.170.0
make_scene.py           scaffold scene/<name>/ from scene/_template/
make_character.py       character sheet / still / line-up;  make_presets.py: sheets for all specs
engine/  render.py      frame renderer (--scene --keys|--frames|--all --skip-existing --q --w --h --mp4)
         kitserve.py    local static server + headless Chromium (SwiftShader)
         stage.js       3D world, camera tracks, card billboarding/cardW, builders, presets, post-pass hookup
         storykit.js    mk, keys, walker, blend, segments, safe, keyPose, makeEmotionTrack
         fx.js          burst, slam, stars, dust, crumbs, ghost, makeLeaves, shake, ballistic
         engine.js      toon materials, card, ink/hatching/paper post-pass;  fonts.py: portable font lookup
rig/                    stick rig, IK, ink character drawing (character.js), spec schema (spec.js), key poses
face/                   emotion presets + emotion tracks
specs/                  hero (v4 default), granny, teacher, girl, kozak, wife, saint (+ qa/ test spec)
scene/_template/        scene template;  scene/neutral/: studio for sheets;  scene/rooftop/: original v4 beat
scene/orchard/          example: 30 s wordless two-actor gag in a yard (approved volumetric look)
scene/svyat/            example: 48 s narrated 10-shot film in a small US town (vo_timing.json included)
tools/  tts.py          optional Gemini voice-over -> wav + timing (silent fallback)
        mux.sh          frames + optional wav -> mp4 + phone copy;  vo_example.json: voice script example
references/             3 small style reference images
docs/KIT_REFERENCE.md   deep reference: spec schema, drawing order, rig internals, pitfalls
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
  - always a **low** perspective camera, at hip-to-chest height or lower, sometimes looking slightly up;
  - **turned 14–40° from a straight side view**;
  - lens equivalent about 42–46° vertical FOV, roughly a 50 mm feel on a phone frame.
- **Depth in every frame:**
  - a foreground element at a bottom corner (grass clump, flower pot, crate);
  - the characters in the middle at 35–55% of the frame height;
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
- Gentle camera orbits and push-ins in every shot.
- Snappy cartoon acting: anticipation before actions, squash and stretch, arcs.
- Hold reactions about ½ s after each gag.
- The ink outlines boil subtly, changing every 2 frames.

### Prompt template
"Vertical 9:16 cartoon frame. Flat hand-inked 2D stickman characters with big bean-shaped heads and thin ink limbs stand in a simple volumetric 3D toon-shaded world. Wobbly dark-brown ink outlines, cross-hatching in the shadows, warm paper grain, warm late-afternoon sun with long cast shadows, pale warm haze in the distance. Low camera, 25° off side view, foreground grass clump in the bottom corner, fences running diagonally into depth, houses with visible side walls and roofs behind. Main character: orange-yellow cap, royal-blue t-shirt with a red-and-cream Ukrainian ornament band, tan shorts, cream sneakers, big oval eyes with highlights, pink blush. [scene/action]. Characters fill about half the frame height. No text."
