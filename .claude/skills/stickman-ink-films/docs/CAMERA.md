# Camera: rule book, autoCamera, presets, QA

Loaded from SKILL.md when you plan or debug the camera.

## Rule book checklist (engine defaults + guidance)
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

## autoCamera in main.js

**Camera** — use `autoCamera` (rule book built in, checklist docs/CAMERA.md)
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

## Smoothness (automatic)

- Every move is retimed until no frame breaks the book's jerk limits: speed change ≤ 10 % + 0.1 m/s per frame, angular change ≤ 4°/s per frame.
- `cam.warn` says "smoothness: N moves lengthened…".
- The eye-level and ceiling guards are soft, so the height curve has no corners.
- `impactShake` frames are marked intentional and are not counted as jerks by `cam_log.py`.
- `{smooth:false}` disables the retiming.
- Cake example: angular jerks 39 → 2, speed jerks 132 → 6. Moving frames 98.5 %, longest still 6 f.

## Smoother push-ins and transitions (Dec 2026, automatic)

- **No stop-and-reverse after a move.** The slow move that runs during a hold keeps turning the way the transition into it turned, as long as it stays inside the 10–42° band. Before, a hold often swung back the other way the moment the camera landed. `{smoothDir:false}` restores the old rule (always turn toward the middle of the band).
- **Gentler filler compositions.** The extra compositions that `autoCamera` adds to gaps longer than 3.5 s now keep turning the same way: +9°, then +3° (it used to swing ±14° back and forth). The 0.76 scale step stays, so each one still counts as a new composition. Override with `fillArc`, `fillScale` and `fillTrans` (default 24 frames).
- **Transitions take 18–24 frames** by default (0.6–0.8 s, `CAM.TRANS_SOFT`). Pass `transMin:15` for snappier cuts between framings.
- **Spline smoothing is σ 0.13 s** (`CAM.SIGMA`). Takes that open on a hard cut keep 0.1 s, so the first framing lands exactly.
- **Measured** with the same scenes before and after: angular acceleration RMS fell 62 % in the template, 33 % in `cake` and 40 % in `hybrid_cuts`. Peak pan speed in template transitions fell from 30–36°/s to about 13°/s. `cam_log` still ends `CAMERA: OK`.

## Coverage: different angles, one direction per take (Dec 2026)

**Symptom (user feedback):** "the camera is alive but swings back and forth the whole film, basically from one angle". The camera log of the first bazar test confirmed it. The whole film was one take from one side (az 9…38°), the camera reversed direction 7 times, and it pushed in and pulled out 3 times (3.3 → 1.1 → 2.5 → 1.1 m).

**Rules now:**
- **Two sides.** The azimuth band is mirrored. Front-right (+10…+42°) and front-left (−42…−10°) are both in front of the actors, so both are on the same side of the action line. Plan each film with angles from **both** sides. `cam_log` warns "coverage: angles differ" if the film stays on one side with an az span under 30°.
- **Change sides only with a hard cut.** A live move never swings across the front (az 0 is the flat theatre look). If a beat's `az` has the other sign and no `cut`, autoCamera turns it into a `cut:'reverse'` and says so in `cam.warn`. Turn this off with `{sideCut:false}`.
- **One take, one gesture.** Inside a live take the camera goes one way: left or right, in or out. Allow at most 1 swing and 1 in/out pump per take. If a take would pump MS → CU → MS → CU, cut to a new angle instead. Both autoCamera (`cam.warn`) and `cam_log` ("coverage: one direction per take") report it. Filler beats now continue turning the same way (cumulative arc). The old zigzag comes back with `{fillZigzag:true}`.
- **Height varies too.** The establishing shot can be a high crane (`size:'EWS'` or `'WS'`, `el:18–24`, `move:'crane'`) that comes down to eye level. Every shot of a character stays at eye level (the guard).
- **Cut budget.** Use at most 10 cuts per 60 s. In a 15 s film that means 2 cuts, so 3 takes from 3 angles is the pattern.

**Pattern (test film `scene/bazar/main.js`):**
```js
// take 1: front-LEFT, high establishing crane down to the first character (az -34 → -16, turning one way)
{at:0, size:'EWS', subj:all, first:'flyin', move:'crane', az:-34, el:20},
{at:W('hook','цибулину'), size:'MCU', subj:A[0], move:'push', az:-18},
// take 2: CUT to front-RIGHT, one slow arc outward (az 14 → 38), sizes going one way (WS → MS → MCU), one pull-out at the end
{at:W('plan','продавець'), size:'WS', subj:all, move:'arc', az:14, cut:'reverse'},
{at:W('plan','продати'), size:'MS', subj:A[1], move:'push', az:22},
{at:W('plan','мішок'), size:'MCU', subj:A[1], move:'push', az:30},
{at:B.twist+4, size:'MS', subj:all, move:'arc', az:38},
// take 3: CUT back to the LEFT for the punchline: reaction CU, then one pull-back (az -32 → -14)
{at:story.bought, size:'CU', subj:A[1], move:'push', az:-32, cut:'reaction'},
{at:B.ask, size:'MS', subj:all, move:'arc', az:-22},
{at:W('ask','продавець'), size:'MCU', subj:A[0], move:'push', az:-14},
```

## Live camera, bang-motion ideas (Dec 2026)

Source: the open agent skill `bangtutorial/bang-motion` (browser motion graphics). Its camera chapters are `references/techniques.md` §3, §3b and §4b, `references/kartun-panggung.md` and `references/anti-ppt.md`. Below is what carries over to a 3D stage camera, and how the engine does it now.

| bang-motion rule | Here |
|---|---|
| **Rhythm per shot: hold 0.45–0.7 s → ONE move per voice beat → hold** (with a slow sine push during the hold so it never freezes) | One beat per key word (`TL.word`), a 15–24-frame move, then a slow live move. Don't stack two moves on one beat. |
| **"Zoom in/out" means a change of SHOT SIZE**, toward the element that is telling the story right now. A few % of breathing is invisible and is not the answer to a static video | Beats change size (WS → MS → MCU) toward whoever speaks or acts. The life layer's breathing stays a base layer. |
| **Zoom is interpolated logarithmically** so it feels even | `splineTrack` interpolates distance in log space (`CAM.LOG_ZOOM`, `o.logZoom=false` = old linear). A push no longer crawls and then rushes. |
| **Push-through cut** (camThrough): push into the outgoing shot (`power2.in`, ~0.5 s), cut, the new shot is born oversized and settles (`power3.out`, ~0.95 s). Use about 1 per video, only when motivated | `carry:'through'` on a cut beat: ×0.8 distance over the last 12 frames (ease-in q²), cut, the new shot born 22 % closer and pulling back over 24 frames ((1-q)³). The speed is kept through the cut (point-reflected smoothing; the jerk polish leaves the ramps alone). |
| **Slide cut**: out 0.28 s `−d·q²`, cut, in 0.42 s `+d·(1-q)³`, d = 96 px, no scale bump | `carry:'slide'`: the target slides 9 % of the frame width over 8 frames, then the new shot arrives from the same side over 13 frames. Use it for a change of place or side. |
| **Scene born in close-up**, then pulls back | `enter:'close'` on any cut beat. |
| **Asymmetric rhythm**: enter slow and firm (0.7–1.3 s, `power4.out`), exit fast (0.35–0.55 s, `power2.in`) | Same rule as `docs/MOTION.md` (overlays, props). For the camera: the arrival is eased out and the ramp into a carried cut is eased in. |
| **Motion means something**: push = emphasis, pan/arc = gradual reveal, pull-back = reveal, small bounce = playful. Choose by the meaning of the line, not at random | Pick `move` by the line: `push` on the key word, `arc` while something is revealed, `pull`/`crane` for the reveal or the ending. |
| **Never miniature**: the character stays ≥ 35 % of the frame height even in wides | `qa_frames.py` SMALL flag (≥ 30 % in WS/MS). An EWS is for the establishing shot only. |
| **Something moves because of the camera** in every transition (parallax) | The world's foreground layer and the moving camera give parallax. Keep `foreground:'auto'`. |
| **Deterministic shake** (high-frequency sine, never `Math.random`) | `impactShake` is already deterministic. |

Example (test film `scene/bazar`):
```js
{at:W('plan','продавець'), size:'WS', subj:all, move:'arc', az:14, cut:'reverse', carry:'slide'},     // change of side = slide cut
{at:story.bought, size:'CU', subj:A[1], move:'drift', az:-32, cut:'reaction', carry:'through'},      // the punchline = push-through
```
`cam_log` lists carried cuts as normal cuts and does not count their ramps as jerks.

> **Dec 2026 user override (clean look):** depth of field and motion blur are now softer than the book values above (DOF base 0.0042 instead of 0.0085, ×1.1 instead of ×1.4 in close-ups; motion blur about a 90° shutter, whips keep 180°). The book look is `?look=classic`. See `docs/QA.md` "Clean image".
