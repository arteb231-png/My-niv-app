# stickman-ink-films

Code-made cartoon films (vertical 9:16 by default, also 16:9 / 1:1 / 4:5): flat hand-inked 2D stickman characters on cards, acting inside a volumetric 3D ink-and-paper world. Everything is in this folder: Three.js in headless Chromium with software WebGL, no GPU needed, deterministic frames, ffmpeg.

- **For AI assistants:** read `SKILL.md`. It is the core workflow and rules; the detailed API and style chapters are in `docs/` (no-code spec: `docs/NO_CODE.md`).
- **Deep code reference:** `docs/KIT_REFERENCE.md`.

## Quick start (voice-first)
```bash
./setup.sh                                                        # once (runs tools/doctor.py)
python3 tools/vo.py tools/vo_example.json --out out/demo_vo --target 14         # voice + measured timing + .srt
python3 tools/new_character.py --random --seed 3 --count 2 --prefix demo --cast-sheet out/demo_cast.png
python3 make_scene.py demo --chars demo_1,demo_2 --setting kitchen --vo out/demo_vo_timing.json
python3 engine/render.py --scene demo --keys --draft --out out/demo_keys        # quick look
python3 tools/contact_sheet.py out/demo_keys out/demo_contact_sheet.png && python3 tools/qa_frames.py out/demo_keys
python3 engine/render.py --scene demo --all --out out/demo_film --skip-existing
SUBS=out/demo_vo.srt tools/mux.sh out/demo_film out/demo.mp4 out/demo_vo.wav   # + out/demo_tg.mp4
python3 tools/cover.py out/demo_keys --pick mid --title "ЩО ДАЛІ?" --size 1080x1920 --out out/demo_cover.png
```

## Examples
- `scene/orchard`: a 30 s wordless gag with two actors.
- `scene/svyat`: a 48 s narrated film with 10 shots.

## Requirements
- Python 3.8+ and Node 18+.
- ffmpeg (mp4, voice measuring, subtitles via libass).
- Voice: `GEMINI_API_KEY` in the environment (Gemini TTS, voice Charon) or edge-tts (installed by setup, voice uk-UA-OstapNeural). Without either, films are silent (`vo.py --silent` still gives timing).

## Notes
- Linux and macOS are supported. On Windows, use WSL.
- No secrets are stored in this package.
