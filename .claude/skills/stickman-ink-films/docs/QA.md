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
