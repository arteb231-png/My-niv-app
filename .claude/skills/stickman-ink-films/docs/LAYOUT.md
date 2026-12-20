# Package layout

```
SKILL.md                core workflow (short); details in docs/*.md
scripts/                example scripts (bazar_v2.json: script written by docs/SCRIPT.md)
docs/SCRIPT.md          script rules: hook, beats, retention, comedy, dialogue, loop ending
README.md               short human intro
setup.sh                one-time install; tools/doctor.py checks the environment and smoke-tests every tool
requirements.txt        python deps (playwright, Pillow, edge-tts);  package.json / package-lock.json: three@0.170.0
make_scene.py           scaffold scene/<name>/ from scene/_template/ (voice-first, 18 settings + empty)
make_character.py       character sheet / still / line-up;  make_presets.py: sheets for all specs
engine/  render.py      frame renderer (--scene --keys|--frames|--all --draft --step --aspect --vo --skip-existing --q --w --h --mp4)
         motion.js      motion primitives: interpolate, spring, springEase, EASE (eout/eio/drawer/spring/bounce/settle), seeded random/rng, stagger, presence
         kitserve.py    local static server + headless Chromium (SwiftShader)
         stage.js       3D world, camera tracks + camera fx, card billboarding/cardW, builders, presets, autoHaze, QA boxes
         locations.js   school, shop, hospital, field, kitchen, bus, cafe, office, hallway, park, garden, market, station, river (+ helpers)
         camera.js      CAMERA rule book: CAM constants, frameShot sizes, autoCamera, PCHIP spline track, life layer, roll,
                        presets dollyIn/Out, orbit, flyThrough, whip, snapCut, handheld, punchIn, impactShake, dutch
         timeline.js    loadTiming + voiceTimeline: shots, key frames and captions from the measured voice
         storykit.js    mk, keys, walker, blend, segments, safe, keyPose, makeEmotionTrack, gesture, act, emotion, talkTrack, fx, faceFx
         props.js       prop library: 15 toon props, S.prop(...) placed / actor.hold(...) held
         fx.js          burst, slam, stars, dust, crumbs, ghost, makeLeaves, shake, ballistic
         collide.js     collisions: actors step around solid objects and each other, stop at walls, keep seats (docs/WORLD.md (collisions))
         world.js       3-plane world: buildWorld(S,setting,opts), WORLD_DEFAULTS, URL options (docs/WORLD.md)
         world_life.js  NEAR world: ground detail + small set pieces near the actors + midground set pieces, ink-card animals (docs/WORLD.md dressing / animals)
         world_people.js  background people: ink-card extras that walk, chat, sweep, sell, wait, fish (docs/WORLD.md people)
         world_air.js   sky & air: bird flocks, chimney smoke, butterflies, drifting leaves (docs/WORLD.md air)
         world_layers.js foreground parallax presets, midground textures + seeded clutter, horizon bands, window views, ambient life
         atmosphere.js  time-of-day presets, sky shader, lamps, sunbeams + dust, weather (rain, snow, fog, leaves)
         textures.js    procedural ink textures: brick, wood_planks, tile, plaster, wallpaper, asphalt, grass, concrete
         comic.js       comic overlays & flashbacks: thoughtBubble, counter, callout, flashback, phoneScreen (docs/COMIC.md)
         engine.js      toon materials, card, ink/hatching/paper post-pass;  fonts.py: portable font lookup
rig/                    stick rig, IK, ink character drawing (character.js), spec schema (spec.js), key poses, gestures.js
face/                   13 emotion presets + aliases + eased emotion tracks (makeEmotionTrack, EMO_FADE, blinkAt)
specs/                  hero (v4 default), granny, teacher, girl, kozak, wife, saint, cake_boy, cake_dad, cake_sis (+ qa/ test specs)
scene/_template/        voice-first scene template;  scene/neutral/: studio for sheets;  scene/rooftop/: original v4 beat
scene/cake/             example: 30 s narrated kitchen film (SFX cues, face FX, camera smoothness)
scene/props_sheet/      preview of the 15 props + a held phone
scene/world_preview/    preview of any setting x time x weather x seed (world system)
scene/anim_preview/     preview of facing (side/3-4/front), squash+dust, and 6 walk styles
scene/comic_preview/    preview of thought bubbles, counters, callouts, and flashback mode
scene/collide_test/     collisions check: a walk past a crate, a tree, a sitting granny and into a wall (?collide=0 = old)
scene/react_test/       world-reaction check: animals and grass reacting to passing actors
scene/hybrid_cuts/      example of the hybrid camera: live takes + reaction / insert / return cuts
scene/emo_test/         emotion-transition check: a close-up running through surprised, happy, shock, sad and lip-sync
scene/lipsync_test/     lip-sync check: close-up of one actor speaking ?vo=<timing.json> (?v=1 = old smoothing)
scene/gesture_test/     gesture smoothness check: one actor performs ?g=laugh|cheer|cry|scared|wave|... over ?n=90 frames
scene/orchard/          example: 30 s wordless two-actor gag in a yard (approved volumetric look)
scene/bazar/            test film (Dec 2026): ElevenLabs voice from files, new looks, walk v2, spring keys, passProp hand-offs, mix.py
scene/svyat/            example: 48 s narrated 10-shot film in a small US town (vo_timing.json included)
tools/  vo.py           voice-first pipeline: stress map, risky words, TTS (Gemini Charon / edge-tts Ostap), measure, fit, .srt
        stress_uk.json  shared Ukrainian stress / respelling map + homograph list
        subs.py         subtitle chunking, .srt writing, phone-sized libass style, word-highlight .ass (write_ass)
        sfx.py          procedural SFX library (offline) + cue files (META.sfx + camera whips) + voice/SFX mixer + optional ambience beds (amb)
        eleven.py       ElevenLabs client: voice with character timings (Леонід Поліщук, eleven_v4), sound effects, ambience loops, cache; `check`
        lipsync.py      per-frame mouth envelope from the voice wav (written into vo_timing.json as lipsync.env)
        new_character.py character generator (random/seeded, age-appropriate outfits, distinct palettes, cast sheet)
        qa_frames.py    framing QA (SMALL / CUT / HEADCUT / HIGHEYE / SUBBAND / LOWCON + notes) from qa.jsonl (pixel ink mask when available)
        cam_log.py      camera QA without pixels: every rule-book threshold (moving %, stills, cuts, takes, compositions, roll, jerks…)
        contact_sheet.py contact sheet for any aspect with captions and QA tags
        cover.py        cover / thumbnail PNG with title banner, --sub ribbon and badge
        scene_check.py  QA: set pieces inside each other + actor contacts, no rendering (SCENE: OK)
        mix.py          final mix from ready files: voice + ducked ambience bed + cues placed on words (twist:мішок), loudness -16 LUFS
        flicker.py      QA: A-B-A flicker frames in a rendered film (FLICKER: OK)
        script_check.py lints a script by docs/SCRIPT.md: hook, beats, twist, pace, actions (SCRIPT: OK)
        frame_check.py  QA: tonal range (true black, highlights) and flat areas > ¼ frame on rendered frames (FRAMES: OK)
        mux.sh          frames + optional wav (+ SFX= cues, + AMB= bed, + burned-in .ass/.srt captions) -> mp4 + phone copy
        reframe.sh      9:16 film -> 1:1 / 4:5 crop
        tts.py          older voice tool (used by scene/svyat);  vo_example.json: voice script example
references/             3 small style reference images
docs/CAMERA.md, STORY_AND_ANIMATION.md, WORLD.md, CHARACTERS.md, SOUND_AND_VOICE.md, COMIC.md, QA.md,
  TROUBLESHOOTING.md, LAYOUT.md, NO_CODE.md   reference chapters loaded on demand from SKILL.md
docs/KIT_REFERENCE.md   deep reference: spec schema, drawing order, rig internals, pitfalls, upgrade notes (§13 camera rule book)
docs/camera_source_excerpts.md  verbatim camera excerpts (with line numbers) from the user's rule book «ЄДИНА КНИГА ПРАВИЛ» v2.1
```
