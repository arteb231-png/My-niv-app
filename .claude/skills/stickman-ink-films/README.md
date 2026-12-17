# stickman-ink-films

Code-made vertical cartoon films: flat hand-inked 2D stickman characters on cards, acting inside a volumetric 3D ink-and-paper world. Everything is in this folder: Three.js in headless Chromium with software WebGL, no GPU needed, deterministic frames, ffmpeg.

- **For AI assistants:** read `SKILL.md`. It is the complete workflow, API and style guide, including a no-code style spec.
- **Deep code reference:** `docs/KIT_REFERENCE.md`.

## Quick start
```bash
./setup.sh                                                        # once
python3 make_scene.py demo --chars hero,granny --setting yard --seconds 12
python3 engine/render.py --scene demo --keys --out out/demo_keys
python3 scene/demo/contact_sheet.py out/demo_keys out/demo_contact_sheet.png
python3 engine/render.py --scene demo --all --out out/demo_film --skip-existing
tools/mux.sh out/demo_film out/demo.mp4                           # + out/demo_tg.mp4
```

## Examples
- `scene/orchard`: a 30 s wordless gag with two actors.
- `scene/svyat`: a 48 s narrated film with 10 shots.

Render their keys with:
```bash
python3 engine/render.py --scene orchard --keys --out out/orchard_keys
```

## Requirements
- Python 3.8+ and Node 18+.
- ffmpeg, only for encoding the mp4.
- Optional: `GEMINI_API_KEY` in the environment, for voice-over (`tools/tts.py`). Without it, films are silent.

## Notes
- Linux and macOS are supported. On Windows, use WSL.
- No secrets are stored in this package.
