# World: locations, atmosphere, life, collisions, custom places

Loaded from SKILL.md Step 5 when you build or change the set.

## Settings and stage helpers

- `const S=createStage({setting, autoHaze:true})`, then `S.buildSetting(setting)` builds the preset. Settings: yard, street, room, rooftop, **school** (blackboard, desks, windows), **shop** (shelves, fridge, counter, sign), **hospital** (bed, IV stand, curtain), **field** (wheat, dirt road, haystacks, scarecrow), **kitchen** (cabinets, stove, sink, table), **bus** (interior, seats, poles, handles, outside sliding past: call `built.busScroll(f)` per frame), **cafe** (espresso counter, pastry case, bistro tables, street window, pendant lamps), **office** (desks, monitors, whiteboard, shelves, city window), **hallway** (stairwell/elevator lobby with animated `built.elevatorDoor` & `built.aptDoor`, mailboxes), **park** (winding stone path, benches, pond, arched lampposts glowing at evening/night), **garden** (village vegetable garden, «город»: potato/cabbage/tomato beds, scarecrow, wattle fence, shed, well; `built.scarecrow`, `built.well`), **market** (open-air «базар»: striped-awning stalls with produce crates, price tags in ₴, scales, БАЗАР banner), **station** (railway platform: yellow safety line, rails and sleepers, green carriage `built.carriage`, canopy, clock `built.clock`, ВОКЗАЛ board, benches), **river** (grass bank, reeds, wooden pier `built.pier`, red rowing boat `built.boat`, willow `built.willow`, water `built.water`, far bank with a village). `autoHaze` thins the fog on wide shots so characters keep contrast.
- Add or move pieces with the helpers on `S`. Sizes are in metres, positions are (x, z), and −z goes away from the camera.
  - **Ground:** `ground('grass'|'pave'|'boards', size)`, `path([x,z],[x,z], width, 'path'|'cobble')`, `scatterTufts(n, [x0,z0,x1,z1])`, `flowers`.
  - **Edges:** `kerb([x,z],[x,z])`, `fenceRun([x,z],[x,z], n, {h})`, `railRun`.
  - **Trees:** `tree(x,z,{s,h,fruit})`, `lollipop(x,z,s,col)`.
  - **Buildings:** `house(x,z,{w,h,d,wall,roof,ry})`, `building(x,z,{w,h,d,color,ry,door,awning})`.
  - **Props:** `lampPost(x,z,h)`, `bench(x,z,{len,seat,ry})`, `crate(x,z,s,ry)`, `pot(x,z,s,col)`.
  - **Foreground and background:** `foregroundClumps({xs,z,s,h})`, `hills(n,z)`, `bgTrees(n,box)`, `village(n,z)`, `skyline(n,z)`.
  - **Raw geometry:** `S.add(mesh)` with `S.toon('#hex')` materials, and `S.ctex(w,h,drawFn)` for canvas textures such as signs and posters.

## Per-frame loop, held props, FX, multi-shot films

**Per frame** (already in the template)
1. `S.applyCamera(f)`.
2. For each actor: `rig(pose)`, then `man.draw(...)`, then `S.placeCard(card, st={F, cx:R.hip[0], z}, f)`, then `S.footShadows(...)`. With collisions installed, `placeCard` first moves `st` out of solid objects (`st.z`, `st.ox`), so always pass the same `st` to `footShadows`, `updateProps`, `cardW` and `qa` after it.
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

## Props library

- Names: phone, cup, mug, money, keys, plate, jar, box, newspaper, cake, bag, book, bottle, flowers, sign.
- Call `installProps(S, actors)` once (the template does it).
- **Placed:** `S.prop('cake', x, y, z, {s, ry, color, text})`, where (x,y,z) is the bottom centre.
- **Held:** `actors[0].hold('phone', {hand:'L', from:B.meet, to:B.bye, off:[dx,dy], tilt})`.
  - Call `S.updateProps(f,i,st,R)` after `S.placeCard` in renderFrame (already in the template).
  - `'L'` = the near hand (in front of the card); `'R'` = the far hand.
- Preview: `python3 engine/render.py --scene props_sheet --frames 0 --w 1080 --h 1080 --out out/props_check`.

## 3-plane world system (`S.buildWorld`)

Any setting (yard, street, room, rooftop, school, shop, hospital, field, kitchen, bus, cafe, office, hallway, park, garden, market, station, river, or your own custom place) gets depth in three planes plus light and weather, from one call after `buildSetting`:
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
| `crowd` | `0` · 0..12 | OLD distant hazed silhouettes walking far behind the actors (exteriors). Prefer `people` (below): inked extras with real activities; use `crowd` only for a far-off mass of tiny figures |
| `sunbeams` | `auto` · true · false | god rays through windows (interiors) or slanted rays (exteriors) with dust motes; auto = morning/day/sunset indoors, non-day outdoors |
| `ambient` | `true` | wind sway of trees/tufts/lamps, birds, drifting clouds, dust, bus scroll |
| `dressing` | `auto` · none | NEAR world (`engine/world_life.js`): ground detail between the lens and the actors (dirt patches, pebbles, leaves, cracks, stains, litter, manhole, chalk hopscotch, floor scuffs) and small set pieces beside and behind the pair (bucket, watering can, firewood, sunflowers, cabbage bed, laundry line, bicycle, wheelbarrow; street bins, hydrant, bike rack, planters; indoors slippers, stool, pet bowl, books, ball, broom). Tall pieces stay out of the centre column; they are solid, so actors step around them **Midground set pieces** (z −2…−5.5, wide, never in the action lane): yard cart/haystack/barrels/beehives/woodpile/gate/milk cans; garden & field haystacks, beehives, cart; street parked car, kiosk (ПРЕСА/КАВА/МОРОЗИВО/КВІТИ), ad column, bus stop, flower bed; park flower beds, ice-cream cart, kiosk; market car, barrels, cart; river barrels, haystack. How many follows `density` |
| `animals` | `auto` · none · `cat,dog,chickens,pigeons,sparrows` | hand-inked 2D animals on cards near the actors, drawn on twos: cat (tail swish, ear flick, blinks), dog (breathes, wags, lifts its head), chickens (peck, scratch, wander), pigeons and sparrows (peck, hop). auto: yard cat+dog+chickens, street pigeons+cat, park pigeons+dog+sparrows, field chickens, kitchen/room cat, garden chickens+cat, market pigeons+dog, station pigeons+sparrows, river dog+sparrows; only cat and dog at night. **They react to the actors** (needs the collision system, on by default): pigeons/sparrows fly up and away when someone comes within ~1.9 m and land again after ~2.6 m of calm, chickens scatter in depth (and flap), the cat turns its head to the nearest actor, the dog lifts its head and wags when someone is close. Grass tufts near the action bend under passing feet. All per-frame deterministic |
| `people` | `auto` · none · `walk,chat,kids,sweep,dig,laundry,vendor,wait,read,sit,fish` | BACKGROUND PEOPLE (`engine/world_people.js`): hand-inked extras on cards, redrawn on twos, always behind the actors (z ≤ −1.9 or |x| ≥ 3) and outside solid set pieces; colours softened toward the haze. walk = loops on a free lane and fades at the ends; chat = a pair, one talks, one nods, they swap; kids = one jumps, one bounces a ball; vendor stands behind a market stall; sit uses a real bench in the scene (else a stool); fish sits at the pier end with a rod. auto: yard laundry+walker+kids+sitter, street 3 walkers+chat+waiting, park walkers+kids+chat+sitter+reader, field walker+digger, garden digger+walker+laundry, market 3 vendors+2 shoppers+chat, station 2 waiting+reader+sitter+walker, river fisherman+walker+sitter. Night: two walkers. Indoors: none |
| `air` | `auto` · none · `flock,smoke,butterflies,leaves` | SKY & AIR (`engine/world_air.js`): a V of ink birds crossing the sky every 10–16 s, smoke puffs from every chimney (houses get a chimney by default, `S.house(x,z,{chimney:false})` to drop it; some village roofs too), 2–3 paper butterflies over grass (day, green settings), a few leaves drifting down from nearby trees. Night keeps smoke only; rain/snow drop butterflies |
| `retexture` | `true` | procedural textures (brick, wood_planks, tile, plaster, wallpaper, asphalt, grass, concrete) with grime + AO on untextured walls/floors |

**URL overrides** (they also turn the world on for old scenes with no code change): `&dress=0` · `&animals=none|cat,dog` · `&people=none|walk,chat` · `&air=none|smoke` · `&time=night&weather=rain&seed=3&density=1.2&fg=branch&horizon=hills&crowd=6&beams=1`; `&world=0` = the old plain look. Example: `python3 engine/render.py --scene orchard --frames 60 --draft --q "time=sunset&weather=leaves"`.

**Custom locations** take part automatically: tag window glass `mesh.userData.window={w,h}` (moving vehicle: `scroll:1`) and push it to `built.windows`; set `built.room={zb,xl,xr,hc}` (back wall z, left/right x, ceiling height) for interiors; lamp groups with `userData.lamp={}` go in `built.lamps`; things that sway: `userData.sway=1`; things the camera may pass through: `userData.noSolid=true`. For a custom foreground or horizon pass `'none'` and add your own; everything else still works.

**Rules.** Transparent / decal extras go on camera layer 1 (`layer1()` from `engine/atmosphere.js`) so the ink normal pass ignores them; weather particles stay on layer 0 on purpose (sharp, ink-rimmed) and are kept 2 m clear of the lens. Weather fog uses `S.setFogBase(near,far)` because autoHaze rescales fog every frame. Preview any combination with `scene/world_preview/` (`?setting=room&cam=wide|medium|low&az=..&time=..&weather=..&seed=..`).

## Interactive decor

- **Interactive 3D decor (`engine/world_layers.js`, `engine/stage.js`):**
  - `S.door({ kind: 'hinged'|'elevator', x, y, z, w, h, floor, number, color })` — 3D hinged door or sliding elevator doors with depth alcove behind them; animate deterministically with `door.openAt(f0, f1)` and `door.closeAt(f0, f1)` (auto-updated in `S.applyCamera(f)`).
  - `S.passingCar({ f0, f1, dir, z, x0, x1, color, headlights, scale })` — stylized 3D inked car with rotating wheels and glowing headlights (auto-on at `sunset`/`evening`/`night`) driving smoothly across outdoor scenes (`street`, `yard`, `park`, `field`).

## Collisions: actors do not walk through objects (`engine/collide.js`)

The cards are flat, so on their own they pass through any mesh the story walks them into. `installCollisions` reads every solid mesh once (oriented boxes on the ground plane with their height range) and resolves each actor every frame. It is deterministic: any frame renders the same on its own.

```js
import { installCollisions } from '../../engine/collide.js';
installCollisions(S, actors, i=>story.actors[i].pose, {z:ZS});   // AFTER every set piece, S.prop and S.buildWorld
window.META={collide:S.collide.summary(TOTAL,3,ZS), ...};          // contacts: [{actor, f0, f1, maxPush, objects}]
```
- **Around:** objects up to 0.9 m deep (`maxDetour`) are passed in depth, in front of them unless they stand clearly in front of the actor's mark. The push starts 10 frames before the contact and fades 10 frames after it (`window`), so the actor curves around instead of snapping.
- **Stop:** deeper objects (walls, counters, cars parked across the path) hold the actor on the side it came from. If `META.collide` shows a long stop, fix the blocking: the walk cycle keeps playing in place.
- **Other actors:** only a moving actor yields (the faster one), passing in front of a standing one. Actors standing still are never pushed apart, so handshakes, high fives and pats keep their contact.
- **Seats:** a sitting actor (both thighs ≥ 23° forward, feet down) is snapped onto the highest seat under its hip: the card goes to the seat's front edge (`seatFront` 0.04 m in front of it) and up or down by at most 0.3 m so the hip rests `seatGap` 0.03 m above the seat top. Pose the sit like `scene/orchard` (`hipY` about the seat height, `fl:[0.27,0,0], fr:[0.22,0,0]`): a pose with straight legs reads as standing, and the system cannot tell it is meant to sit. Short characters on a high bench get dangling feet; lower the seat (`S.bench(x,z,{seat:0.32})`) if that looks wrong.
- **Supports:** an actor whose feet are off the ground ignores what is under its feet (standing on a crate, lying on a bed).
- **Ignored automatically:** the ground, paths, rugs and anything lower than 0.15 m, the sky and huge backdrops, transparent glass, held and placed props (`S.prop`, `hold`), doors (`S.door`), passing cars, foreground parallax, weather, crowd and other `noSolid` parts.
- **Opt out:** `mesh.userData.noCollide=true` or `S.collide.ignore(obj)` for one object; `S.collide.off(i,f0,f1)` for one actor (for example an actor deliberately inside a house, peeking from a window); `?collide=0` or `S.collide.enabled=false` for the whole scene. `S.collide.rebuild()` after adding geometry later.
- **Options:** `{radius:0.16, foot:0.07, window:10, minHeight:0.15, maxPush:2.5, maxDetour:0.9, actors:true, actorRadius:0.12, seats:true, seatFront:0.04, seatGap:0.03, z:ZS}`. Debug one frame: `S.collide.report(i,f,z)` → `{dx, dz, dy, hits}`. The resolved state carries `st.ox`, `st.oy`, `st.z`.
- **Older scenes** (orchard, svyat, cake, rooftop) do not call it and render exactly as before. Add the import and the one line above to switch it on. Test scenes: `scene/collide_test/` (collisions), `scene/react_test/` (world reactions) (`--q "collide=0"` shows the old behaviour).

## New location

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
