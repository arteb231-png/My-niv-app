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

## Other pictures of the same fight

Choreography, cameras, timing and sound cues are shared; `?style=` in the page (and `STYLE=` in `build.sh`) chooses who paints them. Without it the film is the original cel version.

**`STYLE=pixel`, 16-bit pixel art** (`pixel.js`). The picture is 320×180, shown ×6 with hard edges. Three indexed palettes (sunset, stars arriving, eclipse); gradients only as 4×4 Bayer dither; figures sit on their own layer with a one-pixel outline, and White's hair and Black's streak keep the silhouettes apart. Lines finer than a pixel are left out. Mosaic changes at 14, 22 and 38 s. A battle HUD counts what the eye sees: every heavy swing is a MISS, only White's cuts take hit points. It leaves before the last exchange, so nobody's outcome is given away.

**`STYLE=ink`, Chinese ink wash** (`ink.js`). Paper first: White is the bare sheet and a thin line, Black is the loaded brush. Columns are single strokes that run dry, towers are pagodas sinking into mist, water is blank paper, dust is a wet wash, blade trails are flying white. The only colour is vermilion: sun, eclipse, wounds and the seal. Ink blooms cover the same three cuts.

**Sound** (`restyle.py`): the same synthesized foley, still no music. Pixel: 16 kHz sample-and-hold with coarse steps. Ink: darker top, brush-on-paper swishes under the blades, a wet bloom on the three cuts.

Flashes at 13.5, 27.9 and 43.5–45 s remain in every version.
