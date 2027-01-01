# Ink Duel — 45 s, 9:16, 1080×1920, 24 fps

Made from scratch in code as one tall hanging scroll: every move is a loaded brush stroke on empty paper.
Nothing is shared with `films/eclipse-duel` or `films/pixel-duel` except the fight described in the brief.

- **Place:** a gate road between pagodas, a great temple bell, a tower climbed eave by eave, a blank pool, then ink night soaking up through the reflection.
- **Rules:** mostly empty paper, one red (sun, eclipse, wounds, seal), water is bare paper with rings and clawed breakers, lightning turns night back into paper.
- **Beats:** 0 model sheet · 0–2 curl, footsteps, eyes, turn · 2–4 three strides, boot, scream · 4–7.7 sweep, boot on the blade, vault, the bell · 7.7–14 up the tower, one cut through it, first clash before the sun · 14–22 fall, waterline, stars in the water · 22–29 eclipse, aura, black fire, second clash · 29–38 flash steps, lightning, five cuts, the wave · 38–45 stillness, last scream, third clash, hard cut inside the explosion.
- **Sound:** effects only, no music, all synthesised in `sound.py`.

Files: `brush.js` strokes and paper, `rig.js` camera and poses, `people.js`, `faces.js`, `world.js`, `film.js` shots, `render.cjs` frames.
Build: `./build.sh [python with numpy, scipy, soundfile]` (needs Playwright's Chromium and ffmpeg). Pose sheets: `index.html?test`.

Contains strong flashes.
