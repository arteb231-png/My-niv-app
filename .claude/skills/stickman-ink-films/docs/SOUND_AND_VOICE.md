# Voice, lip-sync, captions, sound effects, ambience

Loaded from SKILL.md Steps 3a, 8 and 10.

## Voice-first pipeline (`tools/vo.py`)

```bash
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --check            # pronunciation report only, no TTS
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --target 30        # voice + timing + .srt, fitted to 30 s
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --redo hook        # regenerate one line
python3 tools/vo.py scripts/<name>.json --out out/<name>_vo --silent --target 30   # no audio: estimated timing to block the film
```
- **Script JSON** (example: `tools/vo_example.json`): `{"voice":"Charon","style":"…: ","target":30,"stress":{"Тарас":"Тара́с"},"phrases":[{"id":"hook","text":"…","pause":0.3,"hook":true},…]}`. Phrase ids are the shot ids used by the story's `PLAN`. `pause` = silence after the line.
- **Engines, never mixed in one film:** `--engine auto` (default) uses **ElevenLabs** when `$ELEVENLABS_API_KEY` is set (see the ElevenLabs section below). Without that key, it uses Gemini TTS, voice Charon, with the key only from `$GEMINI_API_KEY`; if *any* line fails (quota, 429, network) it redoes **all** lines with edge-tts `uk-UA-OstapNeural`. Force one with `--engine gemini|edge`. Parts are cached per engine, so re-runs only synthesise changed lines.
- **Measured, not estimated:** every line is trimmed and measured with ffmpeg; long internal silences are found too.
- **Target length:** above target+3 % it shortens internal gaps (`--max-gap 0.6`), then pauses (down to `--min-pause 0.15`), then, only if you allow it, speeds up (`--max-speed 1.08`); what is still over is reported with how many characters to cut. Under target−10 % is reported (`--fill` stretches pauses).
- **Stress / pronunciation:** `tools/stress_uk.json` (shared map) + the script's `"stress"` + `--stress file.json` respell words before TTS (e.g. `"замок":"за́мок"`, or a phonetic respelling). `<out>_pronunciation.txt` lists risky words: homographs, Latin letters, digits, abbreviations, names, very long words. Fix them in the script or the stress map, then `--redo` those lines.
- **Outputs:** `<out>.wav`, `<out>_timing.json` (engine, per-line start/end, spoken text, fit report, hook check), `<out>.srt`, the pronunciation report.
- **Timeline:** `story.js` calls `voiceTimeline(T, PLAN)` (`engine/timeline.js`): `TL.TOTAL`, `TL.shot(id)` → `{f0,f1}`, `TL.at(id,u)` (frame at fraction u of a line), `TL.keys` (3 key frames per shot), `TL.captions`. Change the script → re-run vo.py → the film re-times itself.
- Listen to (or speech-to-text check) short lines: TTS sometimes garbles them; regenerate with `--redo` and a clearer style.

## Sound effects (`tools/sfx.py`)

**Sound effects: a procedural, offline library** (`tools/sfx.py`, numpy, 48 kHz, deterministic; nothing to download)
- Names: whip, swoosh, whoosh, step, thud/impact, pop, plop, cough, ding, bell, laugh, chuckle, gasp, paper, rustle, door, splash, pour, comic_boing, alarm, beep. `python3 tools/sfx.py list` prints them.
- `python3 tools/sfx.py render ding /tmp/ding.wav --var 2` renders one sound. `python3 tools/sfx.py lib out/sfx_lib --vars 3` writes the whole library.
- **Cues:**
  - In main.js, `window.META={sfx:[{f:BITE,name:'pop',gain:-2},{f:COUGH,name:'cough'}], …}`.
  - Then run `python3 tools/sfx.py cues --scene <name> --out out/<name>_sfx.json`. Camera whips from `META.camPlan` are added automatically.
  - The file format is `{"fps":30,"cues":[{"f":120,"name":"thud","gain":-6,"var":1,"rate":1.0}]}` (`"t"` in seconds instead of `"f"` also works).
- **Mix:**
  - `SFX=out/<name>_sfx.json tools/mux.sh …`
  - or by hand: `python3 tools/sfx.py mix out/<name>_vo.wav out/<name>_sfx.json --out /tmp/mix.wav --frames N`.
  - Effects sit at −10…−24 dB and are ducked 6 dB under speech. A soft limiter keeps the peak ≤ −1 dBFS: no clipping, and the voice stays on top.
- Use 3–8 cues per 30 s (impacts, reveals, payoff dings). No music score.
- **Ambience bed (optional, off by default).** A quiet procedural «air» for the place: wind + birds (yard, garden, field, park), crickets at night (`yard:night`), street hum + passing cars (street), crowd murmur + clinks (market, cafe), hum + rail clacks (station), water + birds (river), wind (rooftop), room tone / fridge hum / office hum / bus engine indoors.
  - Level ≈ −34 dBFS RMS (25–30 dB under the voice), ducked another 8 dB while anyone speaks, 1.5 s fade in/out, 0.6 s crossfade between locations.
  - Turn it on only when asked or when silence feels empty: `AMB=auto SFX=out/<name>_sfx.json tools/mux.sh …` (uses `"amb"` in the cue file, which `sfx.py cues` fills from `META.setting` + night), or name it: `AMB=kitchen`, `AMB=yard:night`. `AMB_DB=-4` makes it quieter. No `AMB` = no bed.
  - Several places in one film: put `"amb":[{"f":0,"amb":"yard"},{"f":420,"amb":"kitchen"}]` in the cue file (or `window.META.amb`).
  - Listen first: `python3 tools/sfx.py amb river /tmp/river.wav --dur 15`.

## Captions with word highlight

- `tools/vo.py` also writes `out/<name>_vo.ass`. Style: ≤ 2 lines, the active word in yellow, a white ink outline + shadow, at about 66 % of the height (safe zone 62–72 %).
- `SUBS=out/<name>_vo.srt tools/mux.sh …` rebuilds that `.ass` for the film's real size from `out/<name>_vo_timing.json` and burns it in.
  - `SUBS=x.ass` uses the file as is.
  - `SUBS_STYLE=srt` forces the old plain style.
- By hand: `python3 tools/subs.py out/<name>_vo_timing.json --ass out/<name>.ass --w 1080 --h 1920 [--ypos 0.665]`.
- `tools/cover.py … --sub "Друга фраза"` adds a second, legible line: about 0.6× the title size, wrapped, yellow ink-outlined, on its own paper ribbon.

## Encode, other formats, verify (full detail)

```bash
tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav                      # WAV optional; also writes out/<name>_tg.mp4 (< 40 MB)
SUBS=out/<name>_vo.srt KEEP_SRT=1 tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav   # + burned-in word-highlight captions (.ass from the timing), .srt copied beside
python3 tools/sfx.py cues --scene <name> --out out/<name>_sfx.json                  # SFX cues: META.sfx + camera whips
SFX=out/<name>_sfx.json SUBS=out/<name>_vo.srt tools/mux.sh out/<name>_film out/<name>.mp4 out/<name>_vo.wav   # + sound effects mixed under the voice
python3 engine/render.py --scene <name> --all --aspect 16:9 --out out/<name>_film169       # 16:9 (YouTube): re-render, keep the world wide enough
tools/reframe.sh out/<name>.mp4 out/<name>_1x1.mp4 1:1                             # 1:1 or 4:5: cheap crop of the 9:16 film
python3 tools/cover.py out/<name>_keys --pick mid --title "ХТО ВИГРАВ?" --sub "А ти б що обрав?" --badge "1 або 2" --out out/<name>_cover.png --size 1080x1920
```
- The video length wins: the audio is padded or cut to match. Make TOTAL equal `ceil(voice_total·30)` (the voice timeline does it).
- Subtitles are timed from the measured voice: word-highlight `.ass` (active word yellow, ≤ 2 lines, ~66 % height) when `<srt base>_timing.json` exists, otherwise the plain `.srt` style (`SUBPOS=mid` lifts it). Upload the `.srt` separately when the platform supports it.
- Draft films: `FPS=15 tools/mux.sh …` for frames rendered with `--step 2`.
- `--aspect 16:9|1:1|4:5` keeps the vertical field of view, so the sides show more world: check the key frames for empty edges.

**Verify**
- `ffprobe` shows the expected size (1080×1920 for 9:16), 30/1, the expected duration and an audio stream if a voice was used.
- The clean-decode line is printed.
- Extract and look at 3–4 frames: `ffmpeg -ss 12 -i out/<name>.mp4 -frames:v 1 /tmp/c.png` (check a subtitle frame too).

## Dec 2026: ambience loudness and crowd voices

- **Loudness.** Every ambience bed is now loudness-matched (K-weighted, ≈ LUFS) to `AMB_LUFS = -35.5`, not to plain RMS. Before, the beds ranged from −32.4 (river) to −38.7 LUFS (bus). Now they all sit within about 1 dB. Peaks are capped at −14 dBFS, so a clink never pokes out. `AMB_DB` still shifts a whole bed.
- **Market and cafe murmur.** These are now a babble of 11 and 6 synthetic voices: glottal buzz through vowel formants, speaking syllables with pauses, distance and a short room. They replace the band-filtered noise with a 4 Hz wobble. Listen: `python3 tools/sfx.py amb market /tmp/m.wav --dur 15`.
- **Lip-sync.** `vo.py` now writes lip-sync v2 (`env` + `shape`). See docs/STORY_AND_ANIMATION.md.

## ElevenLabs: the main voice and sound (Dec 2026)

**Setup.** Run `export ELEVENLABS_API_KEY=...`, then `python3 tools/eleven.py check`. The check shows the key and tier, confirms the voice and lists the models.

**Voice** (`tools/vo.py --engine auto|elevenlabs`). Auto picks ElevenLabs whenever the key is set.

| Setting | Default | Override |
|---|---|---|
| Voice | Леонід Поліщук, `hIe25X4hL68hNwSL41Ll` | script `"eleven":{"voice_id"}` or `ELEVENLABS_VOICE_ID` |
| Model | `eleven_v4` | script `"eleven":{"model"}` or `ELEVENLABS_MODEL` |
| Language | `uk` | script `"eleven":{"language"}` |

You can also set `stability`, `similarity_boost`, `style` and `speed` in `"eleven"`. A phrase can add `"tags":"[excited]"` or `"[whispers]"` (v4 audio tags; they are not shown in subtitles) and its own `"speed"`.

How a line is made:
- It goes to `POST /v1/text-to-speech/{voice}/with-timestamps`. If that endpoint refuses the model, the same line goes through `POST /v1/text-to-dialogue/with-timestamps`, where `eleven_v4` is documented.
- The neighbouring lines are sent as `previous_text`/`next_text`, so the intonation flows from line to line.
- A fixed seed per line id keeps re-runs close to each other.
- Parts are cached per line in `<out>_parts/elevenlabs/`.

What the timings give you:
- Each phrase in `<out>_timing.json` gets `words: [{w, start, end}]` in film seconds. These are mapped through the trimming, gap tightening and tempo changes, so `TL.word(id,'слово')` returns the real onset.
- The lip-sync uses the audio envelope plus the characters: shape follows the spoken vowel, and the lips close on м, б and п.

If ElevenLabs fails, the whole film is redone with Gemini, then edge-tts (never mixed).

**Sound effects** (`tools/sfx.py`, `SFX_ENGINE=auto|eleven|procedural`, default auto):
- Every named effect has an English prompt in `tools/eleven.py` (`SFX_PROMPTS`).
- A cue may bring its own `"prompt"` and `"dur"` (0.5–30 s). `var:2` asks for a second take.
- Sounds are trimmed to their onset, levelled like the library, ducked under the voice and peak-limited.
- On an API error the procedural sound is used and a WARNING is printed. `SFX_STRICT=1` makes it fail instead.

**Ambience** (`AMB=...`): a seamless 30 s ElevenLabs loop per place (`AMB_PROMPTS`). It is crossfade-tiled to the film length and loudness-matched to −35.5 LUFS like before.

**Cache:** everything is cached in `out/_eleven_cache/` (`ELEVEN_CACHE`) by a hash of the request, so re-mixing is free.

**Try one sound:** `python3 tools/eleven.py sfx "door creaks open" /tmp/door.wav --dur 2`, or `python3 tools/sfx.py render custom /tmp/x.wav --prompt "..."`.

**Doctor** never calls the API. Its SFX smoke test is forced to the procedural engine.

## Ready-made audio parts: `--engine files` (Dec 2026)

When the lines were generated elsewhere (the ElevenLabs connector in chat, the ElevenLabs web app, a studio recording), feed them in as files instead of calling an API:

```bash
python3 tools/vo.py script.json --out out/<name>_vo --engine files --parts DIR
```

`DIR` holds one `<phrase id>.mp3` or `.wav` per script phrase and, optionally, `<phrase id>.words.json` = `[{"text":"Бабця","start":0.05,"end":0.41}, ...]` (seconds from the start of that file, as the ElevenLabs connector returns them). With word timings the timing JSON gets real word onsets and the lips use `audio+alignment`; without them vo.py falls back to the audio envelope. Pauses, fitting, captions and the pronunciation report work as for the other engines.

Ready-made sound effects (a downloaded market loop, a sack thud) can be mixed by hand with ffmpeg: bed at about -14 dB, side-chain ducked under the voice, cues placed with `adelay` at the frame of the key word (`TL.word`), `alimiter=limit=0.89`. Then `tools/mux.sh frames out.mp4 out/<name>_mix.wav` without `AMB`/`SFX`. Example: the test film `scene/bazar`.

## Caption looks (Dec 2026)

`SUBS_LOOK` sets how the word-highlight captions move:

- `live` (default): the page pops in, and the spoken word snaps to yellow, hops and grows without moving its neighbours.
- `calm`: soft fades.
- `static`: the original look.

The highlight uses the real word timings from ElevenLabs when the timing JSON has them. Details are in `docs/MOTION.md` §4.
