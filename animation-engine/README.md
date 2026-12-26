```
Install the animation-engine skill from this folder and check my setup.
```

Paste the line above into **Claude Code** or **Codex** in the unzipped `animation-engine` folder. It installs what the engine needs and checks your setup (Python, GPU, FFmpeg). Then type **`/animation-engine`** in Claude Code, or say **"use the animation-engine skill"** in Codex.

<details>
<summary><b>What the agent does</b> (or do it by hand)</summary>

```
cd animation-engine                                      # the unzipped folder
powershell -ExecutionPolicy Bypass -File install.ps1     # Windows
bash install.sh                                          # macOS / Linux
```
The installer makes a private `.venv`, installs `requirements.txt`, registers the skill for Claude Code (`~/.claude/skills/animation-engine`) and Codex (`~/.agents/skills/animation-engine`), and runs the setup check `python -m engine doctor`. The quick-test runs separately after setup.
</details>


<!-- VIDEO_LINK: <p align="center"><b><a href="VIDEO_URL">▶ Watch how it works</a></b> &nbsp;·&nbsp; <b><a href="GUIDE_URL">Step-by-step guide + all five prompts (free, by email)</a></b></p> -->

<table align="center">
  <tr>
    <td align="center"><img src="docs/img/snowcap.gif" width="240" alt="The hero looks up and a lump of snow lands on his cap"><br><sub><b>A little snow on top</b> · quick-test, two shots</sub></td>
    <td align="center"><img src="docs/img/flight.gif" width="240" alt="The skier carves one perfect turn"><br><sub><b>One perfect turn</b> · one camera move, no cut</sub></td>
  </tr>
</table>

<p align="center"><sub>Two shots from the examples, made with this engine: Python + ModernGL, no Blender, no hand animation.</sub></p>

---

## How it works

The skill does both jobs, **director** and **developer**, so one agent is enough. Claude Code or Codex, whichever you have.

1. **A script that holds.** Ten hooks are written and scored, the best one opens the film in the middle of the conflict, and every line passes the swipe test: *would a tired viewer leave now?* Every film is 35-50 s, opens on an absurd scene, changes every 2-4 s and keeps the answer for the last 3 s. `python -m engine script` checks it before anything is voiced or drawn.
2. **Voice with word times.** The skill makes the voice through the ElevenLabs API and asks for the timestamps in the same call: every letter comes back with its time, and the engine groups them into words with a start and an end. Every speaker has their own voice, and their **lips follow the words**. Or supply a recording with word times. From here the voice is locked and the picture follows it.
3. **Camera brief.** It picks the hardest shot and writes where the camera starts, what it follows, and where it must be on each word.
4. **One test shot.** It codes that shot as a scene (`scene.py`), renders a 540 x 960 draft and waits for you.
5. **Review, then measure.** One frame per second on a contact sheet, and one question: *where does the picture stop keeping up with the story?* Fixes are measured, not guessed.

<img src="docs/img/sheet.jpg" alt="Contact sheet of the quick-test, one frame per second" width="100%">

## Give it a way to measure the mistake

When an AI agent keeps making the same mistake, give it a number. `python -m engine check` measures:

| Check | What it measures | Target |
|---|---|---|
| **head** | head **width against height** (two widths grow together when a face is stretched, so the test would pass) | the ratio in the character spec |
| **rim** | the rim-light edge against the cheek beside it | at least **20 % brighter** |
| **feet** | a planted foot on screen while the camera moves | under **2 px** of slip |
| **camera** | speed, acceleration, jerk and rotation per frame | no isolated spikes |
| **solid** | characters against furniture, stalls, trees and walls | nobody inside |
| **cuts** | hard cuts in the whole film | at most one per 20 s |

## Your own characters

<img src="docs/img/cast.jpg" width="100%" alt="The fifteen ink stickman characters">

<img src="docs/img/emotions.jpg" width="100%" alt="Sixteen emotions on the hero">

<p align="center"><sub><b>The ink stickman cast</b> &nbsp; / &nbsp; <code>examples/cast-sheet</code></sub></p>

Give the skill a few reference pictures (or a description) per character. It builds them on the **same rig, camera and lighting**, then runs the same checks on them, starting with the quickest one: **are the feet still planted on the same spot?** `examples/character-swap` does it with hero, Halia and Petro. This edition draws every character in the **stickman-ink-films** style and reads the same JSON specs.

## Places and props

<img src="docs/img/places.jpg" width="100%" alt="41 ready places with characters">

64 places: street, bazaar, yard, park, village, field, forest, beach, station, cafe, embankment, funfair, building site, gas station, farm, castle, mountains, classroom, living room, kitchen, bedroom, shop, office, hospital, library, gym, garage, bathroom, theatre, metro, museum, the Moon, restaurant, cinema, laboratory, police station, courtroom, bank, barbershop, tv studio, haunted house, wedding hall, arcade, plane cabin, train carriage, space station, pirate ship, desert, jungle, cave, arctic, rooftop, pool, stadium, graveyard, and nine large ones to cross in one take: town, big village, lake park, seaside, fortress, valley, big house, school, mall. The outdoor ones also come in autumn, spring and winter. And 311 props:
[street](docs/img/props-street.jpg) · [nature](docs/img/props-nature.jpg) · [village](docs/img/props-village.jpg) · [animals](docs/img/props-animals.jpg) · [market](docs/img/props-market.jpg) · [home](docs/img/props-home.jpg) · [school](docs/img/props-school.jpg) · [play](docs/img/props-play.jpg) · [things to hold](docs/img/props-hand.jpg) · [sky](docs/img/props-sky.jpg) · [work](docs/img/props-work.jpg) · [clinic](docs/img/props-clinic.jpg) · [sport](docs/img/props-sport.jpg) · [bath](docs/img/props-bath.jpg) · [stage](docs/img/props-stage.jpg) · [castle](docs/img/props-castle.jpg) · [fair](docs/img/props-fair.jpg) · [museum](docs/img/props-museum.jpg) · [food](docs/img/props-food.jpg) · [service](docs/img/props-service.jpg) · [science](docs/img/props-science.jpg) · [sea](docs/img/props-sea.jpg) · [holiday](docs/img/props-holiday.jpg) · [beasts](docs/img/props-beasts.jpg) · [transport](docs/img/props-transport.jpg)

<img src="docs/img/extra-places.jpg" width="100%" alt="23 more places">

## Roles, moves, effects, camera

50 roles, 128 moves, 32 effects, 26 camera moves and 24 [ready plots](prompts/story-templates.md). Moves: [talk](docs/img/moves-talk.jpg) · [feel](docs/img/moves-feel.jpg) · [hands](docs/img/moves-hands.jpg) · [work](docs/img/moves-work.jpg) · [dance](docs/img/moves-dance.jpg) · [sport](docs/img/moves-sport.jpg) · [floor](docs/img/moves-floor.jpg) · [air](docs/img/moves-air.jpg) · [ride](docs/img/moves-ride.jpg) · [walk](docs/img/moves-walk.jpg).

<img src="docs/img/roles.jpg" width="100%" alt="50 roles">
<img src="docs/img/effects.jpg" width="100%" alt="32 effects">

The large places, each with a tested way through it:

<img src="docs/img/big-places.jpg" width="100%" alt="Nine large places crossed in one take">

## What's inside

```
engine/            the ModernGL engine: renderer, characters, places, props, lips, camera, lighting,
                   animation, particles, audio (draft SFX + music), voice (ElevenLabs),
                   export (captions + H.264), review (contact sheets), checks
examples/
  talking-walk/    the Cossack tells a story while he walks through the bazaar: lips, props in hands, no cut
  one-take/        a walk along one street with three meetings and no cut
  quick-test/      the hero and a surprise snowfall in two shots, six seconds
  character-swap/  the same shot with hero, Halia and Petro
  cast-sheet/      the whole cast from all sides and every emotion
  trio/            three survivors: Zoriana, Myron and Lev, from all sides and walking
  avalanche/       the hardest shot of our avalanche Short, with its voice and word times
prompts/           five basic prompts: story, voice, direction, test shot, review
docs/              installation, workflow, custom characters, troubleshooting
.claude/skills/    the skill for Claude Code      .agents/skills/  the same skill for Codex
install.ps1        Windows installer              install.sh       macOS / Linux installer
```

## Try the six-second story

In Claude Code, type `/animation-engine render the quick-test`. In Codex, ask *Use the animation-engine skill to render the quick-test.* The hero hears a rumble in the clearing. Watch his expression just before the cut.

[Setup](docs/installation.md) · [Direct a shot](docs/workflow.md) · [Change the cast](docs/custom-characters.md) · [Fix a failed check](docs/troubleshooting.md)

## Commands

The skill uses the Python interpreter in `.venv` from the repository root.

```
python -m engine doctor                                   check Python, GPU, FFmpeg, ElevenLabs key
python -m engine script stories/my-short/script.json       hooks, beats, swipe test, before any voice
python -m engine voice stories/my-short --script stories/my-short/script.json   voices of all speakers + word times
python -m engine catalog kitchen market guitar            pictures of places and props
python -m engine still stories/my-short --at 1.5 3 6     quick stills
python -m engine render stories/my-short --quality draft  draft 540p / preview 1080p / final 4K
python -m engine sheet stories/my-short/out/draft.mp4     contact sheet, one frame per second
python -m engine check stories/my-short                   head / rim / feet / camera / solid / cuts / detail / film
python -m engine quality stories/my-short                 are new props and places as rich as the catalog
```

## Requirements

- [Claude Code](https://claude.com/claude-code) **or** [Codex](https://developers.openai.com/codex), one is enough
- Python 3.10+ (the installer puts everything else in a private `.venv`, including FFmpeg if you don't have it)
- A GPU with OpenGL 3.3 (any recent NVIDIA, AMD or Intel; tested on Windows 11 with an RTX 3080 Ti laptop GPU)
- For the voice and all sounds: an [ElevenLabs](https://try.elevenlabs.io/m7d07a0chdsb) account (affiliate link). The free plan gives 10,000 credits a month, enough to try it. Or use your own recording.

## What it costs

The engine is free. Choose one agent. Our creator estimates the avalanche experiment used about **3% of his weekly Codex allowance**, including both rendering approaches and the 4K master. That was one project on one account. Check your plan’s meter before and after the six-second draft to see your own usage. Rendering happens on your machine. Voice generation may cost extra.

## FAQ

**Who built it?** Claude and GPT-6.3 Astra, together, directed by NoCodeHack. You can run it with just one of them.

**Do I need to know 3D or animation?** No. The agent writes the scene code and runs the checks; you judge the frames.

**Does it work on Mac or Linux?** The engine ships `install.sh`, but we only tested it on Windows. Issues welcome.

**Something failed?** See [`docs/troubleshooting.md`](docs/troubleshooting.md), or ask the agent: *"check my setup"*.

## Licence

Apache 2.0 (see [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE)). Use it, change it, make money with it. If you republish the engine itself, keep the `NOTICE` file. The caption fonts (Fredoka, and Nunito for Cyrillic) are under the SIL Open Font License.

<p align="center"><sub>Made by <a href="https://www.youtube.com/@nocodehack">NoCodeHack</a></sub></p>
