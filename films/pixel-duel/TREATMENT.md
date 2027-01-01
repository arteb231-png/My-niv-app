# Pixel Duel — 45 s, 9:16, 1080×1920, 24 fps

Made from scratch in code: a 180×320 framebuffer of colour indices written in plain JavaScript (no canvas, no browser), shown at ×6.
Nothing is shared with `films/eclipse-duel` or `films/ink-duel` except the fight described in the brief.

- **Place:** a causeway and bridge in a gothic city at sunset, a clock tower, a pool, then an endless mirror of stars under an eclipse.
- **Native tricks instead of camera effects:** Mode‑7 floors, sprite scaling, whole‑pixel parallax and shear, per‑row reflections, palette steps (the night arrives in the water's palette first), two‑colour impact drawings, the picture itself cut along a diagonal, mosaic.
- **Beats:** 0 sprite sheet · 0–2 curl, footsteps, eyes, whip · 2–4 three leaps, boot, scream · 4–7.7 sweep, boot on the blade, vault, clock tower · 7.7–14 wall run, tower cut, first clash on the sun · 14–22 fall, waterline, stars in the water · 22–29 eclipse, aura, black flame, second clash · 29–38 flash steps, lightning, five cuts, the wave · 38–45 stillness, last scream, third clash, hard cut inside the explosion.
- **Sound:** effects only, no music. Shift‑register noise, stepped triangle, pulses, 7‑bit crush.

Files: `px.js` rasteriser, `chars.js` skeleton sprites, `faces.js` portraits, `world.js` places and effects, `film.js` shots, `sound.py` foley.
Build: `./build.sh [python with numpy, scipy, soundfile]`. Stills: `node render.js sheet out.png 6 1.9 6 13.5`.

Contains strong flashes.
