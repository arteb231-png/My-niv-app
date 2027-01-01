# Eclipse Duel

45 s · 1920×1080 · 24 fps · sound effects only, no music · everything drawn and synthesised in code.

Black chases White from a sunset capital into a reflecting pool. The sky in the water changes before the real one does, and the fight ends on an infinite mirror under a red eclipse. The outcome is hidden.

| Time | Beat |
|---|---|
| 0.00 | Model sheet, one frame |
| 0–4 | White close-up: eyes move first, then the head. Three colossal strides, the boot, the first scream |
| 4–7 | The sweep. White lands on the moving blade, springs off it and vaults over Black's shoulder |
| 7–14 | Wall run, rooftops, first flash steps and cuts. **Clash 1**, in the air |
| 14–22 | Pool. Stars appear in the reflection first |
| 22–29 | The mirror and the eclipse. White's aura, Black's ink flame. **Clash 2** and the water curtains |
| 29–38 | Lightning, feathers, flame through airborne water |
| 38–45 | White stands still. The second scream. **Clash 3**: twelve impact drawings, eruption, hard cut |

## How it works
- `engine.js`: perspective camera with fisheye and roll, brush strokes, line boil.
- `chars.js`: two 3D inverse-kinematics skeletons painted as 2D cel shapes, hair and cloth follow-through.
- `world.js`: city, pool, reflections, cosmos. `fx.js`: water, debris, flame, lightning, feathers, impact frames.
- `film.js`: shots, choreography and the sound cue list (`window.EV`).
- `sound.py`: noise and oscillators for every effect, including both screams.
- Frames depend only on their number. Rebuild with `./build.sh`.

**Photosensitivity:** high-contrast flashing at 13.5 s, 27.9 s and 43.5–45 s.
