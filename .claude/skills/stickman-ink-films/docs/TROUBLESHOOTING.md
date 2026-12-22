# Typical errors and fixes, performance

| Symptom | Fix |
|---|---|
| A label / bubble / timer is cut by the frame edge or covers a face | Built-in overlays now auto-fit and dodge heads; for your own bursts measure the text and clamp the whole shape inside the frame |
| Objects sit inside each other | `python3 tools/scene_check.py --scene <name>` lists each pair with its position; move or shrink one, or mark a deliberate one `obj.userData.noOverlap=true` |
| Laughing / cheering looks twitchy | Use the built-in `laugh`/`cheer` (smooth since Dec 2026); in custom poses use eased `0.5-0.5*cos(f*0.3–0.4)` waves, not `abs(sin)` |
| An extra stands in water / on rails / inside a stall | Custom set: give extras a place with `people:'walk,chat'` and keep water/rails out of z −1.9…−5, or switch them off (`people:'none'`); built-ins station/river already use safe zones |
| Frame feels empty | `people`, `animals`, `air`, `dressing` are `auto` by default; raise `density` (1.4–1.8) for more midground pieces, add `crowd:6` for a far crowd |
| Frame feels busy / extras pull focus | `people:'walk'` or `'none'`, `density:0.6`, `air:'smoke'`; in close dialogue shots the DOF already softens them |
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
| An actor walks through a tree, table or another actor | The scene does not call `installCollisions` (older scenes): add it after the set is built (docs/WORLD.md (collisions)) |
| An actor walks in place at a wall | Collisions stopped it: change the blocking (walk to the wall, turn, or cut) or use `S.collide.off(i,f0,f1)` if it should pass through (an open doorway made of plain meshes) |
| A sitting actor stands inside the bench, or slides off it | The sit pose has straight legs: point the thighs forward (`fl`/`fr` about 0.2–0.3 m ahead of the hip, `hipY` about the seat height). The kit then puts the actor on the seat by itself |
| An emotion pops or twitches | Keys closer than 8 frames: give the later key `{fade:N}` with a smaller N on purpose, or spread the keys |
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

## Performance (CPU only, no GPU)

- Software WebGL runs about **1.7–2.5 s per 1080×1920 frame**, plus about 5 s of page boot.
- Use **1 render worker, never more than 2.** More workers overload small machines.
- Always `pkill -f "chrom.*headless"` before a render and after a crash.

| Length | Frames | Full render |
|---|---|---|
| 15 s | 450 | ~15 min |
| 30 s | 900 | ~30 min |
| 60 s | 1800 | ~60 min |

A 16-frame key pass takes about 40 s (about 20 s with `--draft`, ~1.2–1.4 s per 540×960 frame). Run long renders in the background and report progress at about 25/50/75%.

## ElevenLabs

| Symptom | Fix |
|---|---|
| `ELEVENLABS_API_KEY is not set` | `export ELEVENLABS_API_KEY=...`, then `python3 tools/eleven.py check` |
| `sfx.py` prints `WARNING … procedural sound used` | Key, quota or network problem: run `tools/eleven.py check`, then re-mix (cached sounds are reused). `SFX_STRICT=1` stops instead of falling back |
| `vo.py`: `elevenlabs failed … switching the WHOLE film` | The film is now Gemini or edge: fix the key or quota and re-run with `--engine elevenlabs` |
| HTTP 401 / 403 | Wrong key, or the key lacks text-to-speech or sound permission |
| HTTP 422 about the model | `eleven.py` already retries through Text to Dialogue; otherwise check `tools/eleven.py check` for the model list and set `"eleven":{"model":...}` |
| Camera beat lands off the word | With ElevenLabs, `TL.word` uses real onsets; make sure the scene loads the new `_timing.json` (re-run vo.py after script changes) |
