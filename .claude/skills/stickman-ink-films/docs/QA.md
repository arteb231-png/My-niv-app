# QA: frames, pixels, scene checks

## Key frames, contact sheet, flags

```bash
pkill -f "chrom.*headless"      # always kill stray headless Chromium first
python3 engine/render.py --scene <name> --keys --draft --out out/<name>_keys_draft   # draft: half size, ~2× faster
python3 engine/render.py --scene <name> --keys --out out/<name>_keys                  # full-size keys
python3 tools/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png         # captions from the timeline, red QA tags
python3 tools/qa_frames.py out/<name>_keys                                          # framing QA report
python3 tools/scene_check.py --scene <name>                                         # nothing inside anything: set pieces in set pieces + actor contacts (must end SCENE: OK)
python3 engine/render.py --scene <name> --frames 120,300-305 --out out/<name>_stills    # specific frames / ranges
```
- `--keys` writes `captions.json` (beat per key frame, from the voice timeline) and `qa.jsonl` (actor screen boxes) next to the frames.
- **QA flags (level A):** `SMALL` (WS/MS actor under 30 % of the frame height, or under 25 % in a WS), `CUT` (a shot subject's body leaves the frame in a WS/MS), `HEADCUT` (a head crosses the edge in any shot), `HIGHEYE` (close-up head centre in the top 12 %), `SUBBAND` (eyes or mouth inside the 62–78 % subtitle band), `LOWCON` (actor too close in tone to the haze: `autoHaze`, less fog, another outfit tone). **Notes (level B):** `EDGE` (a bystander in an MS/MCU or an actor swept past during a move), `EYEHIGH20`, and `DOF` (info only). The shot size comes from `cam.plan`. Expected: A/B plate frames may show LOWCON.
- `--draft` also works for `--all` with `--step 2` (or more): a quick low-fps preview film.

## Pixel framing QA

- With `qa.push({st,R,P,card:a.card})` (the template does this), `S.qa` measures each actor's **real drawn ink**: the card alpha on a 48×96 grid, projected to the screen.
- `qa.jsonl` gains `px:{x0,y0,x1,y1,h,cov,headOut,edges}`.
- `qa_frames.py` then uses the pixels for:
  - SMALL;
  - CUT: ink inside the frame < 98.5 %;
  - HEADCUT: > 4 % of the head ink outside.
- It costs about 1 ms per actor. `?qamask=0` turns it off.

## Picture rules: tonal range and a rich frame (`tools/frame_check.py`)

```bash
python3 tools/frame_check.py out/<name>_film            # every 15th frame; --frames 0,120 or --every 5
```
- **True black and highlights** (rule 7): ≥ 0.3 % of pixels at ≤ 28/255 (pupils, contours, gaps) and ≥ 0.3 % at ≥ 225. The clean look sets a black point (`blackPt` 0.07; `?blackpt=0` turns it off) and keeps the split-tone out of the deepest blacks, so ink reads as black instead of grey-brown. Before this, the bazar film had no pixel darker than 40/255.
- **Nothing crushed or burnt:** ≤ 6 % of the frame at ≤ 8, ≤ 3 % at ≥ 253. Lift dark areas with light (a lamp, a window, the hemisphere fill), never with a curve.
- **No flat area larger than ¼ of the frame** (rule 8): a wall or sky without texture, props or depth fails. Add dressing, a foreground or a texture.
- **Cards take the scene light** (rule 5): `cardLight` tints each character card by the sun, sky and nearby lamps, and dims and cools it when the sun is blocked (5 rays across the head). It is on by default; `?cardlight=0` or `createStage({cardLight:false})` turns it off, `cardLightK` (0..1, default 0.75) sets the strength. At day in the sun the card stays neutral; at sunset it is warm and at night blue.
- **Eye level** (rule 9): `cam_log` fails a frame where the camera looks up at the subject (elevation below −3°).

Ends with `FRAMES: OK`. A warning on one frame (for example a bright establishing shot) is allowed; the same flag on more than 10 % of the frames fails.

## Clean image: no blur, flicker or shake (Dec 2026)

**User feedback:** "fix the blur, the flicker and the shaking of the image". Measured on the bazar test:

| Source | What it did | Clean look (default now) |
|---|---|---|
| Post shader screen wobble | The **whole frame** was distorted by a noise field of up to 3 px, re-randomised every 2 frames. That shake and the resampling made everything soft. | Off. |
| Ink breaks in the hatching | The break pattern was re-randomised every 2 frames, so lines flickered. | Still. |
| Card line boil | Every outline jumped to a new random offset (±3 px) every 2 frames, which read as flicker and shake in close-ups. | ±0.66 px, gliding smoothly between states every 10 frames. The lines stay alive but never jump. |
| Comic overlay boil | Jumped every 2 frames. | 35 % of the amplitude, gliding smoothly. |
| Depth of field | Strong (aperture 0.0085, ×1.4 in close-ups), so backgrounds were soapy. | 0.0042, ×1.1 in close-ups. |
| Motion blur | 180° shutter on every camera move. | About 90° shutter (×0.25). Whips keep the full blur. |

**Result** on a still camera (`?camfreeze=420`, frames 420–425):
- frame-to-frame change 1.63 → 0.85 (what remains is the real animation);
- pixels that change by more than 24 levels: 1.68 % → 0.75 %;
- edge sharpness: +18 %.

**Switches:**
- `createStage({look:'classic'})` or `?look=classic` gives the old hand-boiled look.
- `createStage({dofBase})` / `S.setDof({base})` tunes the depth of field.
- `?camfreeze=F` freezes only the camera at frame F, to inspect flicker on a still frame.
- After the full render, `tools/flicker.py` should end with `FLICKER: OK`.
