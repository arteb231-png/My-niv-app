# stickman-kit

Code-only ink-stickman films: flat hand-inked 2D characters on cards inside a volumetric 3D Three.js world
with an ink-outline, hatching and paper post-pass. See the `stickman-ink-films` skill for the full workflow.

```bash
npm install                                  # three.js (Playwright + Chromium are preinstalled on the box)
python3 make_scene.py NAME --chars hero,teacher --setting street --seconds 30
python3 engine/render.py --scene NAME --keys --out out/NAME_keys
python3 scene/NAME/contact_sheet.py out/NAME_keys out/NAME_contact_sheet.png
python3 engine/render.py --scene NAME --all --out out/NAME_film --mp4 out/NAME.mp4 --fps 30
```

- `engine/stage.js` world, presets `yard|street|room|rooftop`, camera keys `[frame,[tx,ty,tz,az,el,dist,fov]]`, `cardW`, `cardNormal`
- `engine/storykit.js` `mk`, `keys`, `walker`, `blend`, `safe`, `segments`, `keyPose`, `makeEmotionTrack`
- `engine/fx.js` `burst`, `slam`, `stars`, `dust`, `crumbs`, `ghost`, `gossip`, `makeLeaves`, `shake`, `ballistic`, fire/smoke sprites
- `engine/engine.js` toon helpers, character card, ink post; `rig/` stick rig; `face/` faces & emotions
- `specs/` hero, teacher, lady, granny, girl, kozak
- `scene/iowa/` narrated 38.4 s film (voice.mp3 + captions.json word timings)
