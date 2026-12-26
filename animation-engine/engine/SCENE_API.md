# Writing a scene

Use Python 3.10+ and run `python -m pip install .` to install the package with its templates. For development, run `python -m pip install -r requirements.txt` and work from the checkout. Run `python -m engine doctor` in either case.

## First scene

~~~sh
python -m engine new stories/trail --from one-take
python -m engine still stories/trail --at 0 1.5 3
python -m engine render stories/trail --quality draft --shot clearing
python -m engine sheet stories/trail/out/draft.mp4
python -m engine check stories/trail --video stories/trail/out/draft.mp4
~~~

`new` preserves existing narration and notes, and refuses to replace a scene. Each folder needs `scene.py`, `voice.mp3` and UTF-8 `words.json`. Keep `story.md` and `brief.md` alongside them. Only run trusted scenes. The CLI executes their Python code.

Replace `scene.py` with this complete example. A unit is roughly one head width. +Y is up. At yaw zero, characters face +Z. Use radians for object rotations, degrees for camera FOV and bank, seconds for all times.

~~~python
import numpy as np
from engine.scene import Scene
from engine.camera import Shot
from engine.characters.presets import hero
from engine.animation import gesture, walk
from engine.environments import terrain, pine
from engine.core import V

def world(m):
    axis = np.linspace(-40, 40, 65)
    terrain(m, axis, axis, lambda x, z: 0)
    for x in range(-10, 11, 3):
        pine(m, V(x, 0, -4), 6, phase=x)

def animate(m, t):
    head, axes = walk(m, t, hero, V(-3, 0, 0), yaw=1.2, stride=.7,
                      turn=-.7, wave=gesture(t, 2.5, 4))
    m.air.breath(head, axes, t)
    m.air.snow(m.eye, t)

shot = Shot("clearing", 0, [
    (0, (-1, 2, 7), (-3, 1.8, 0), 55),
    (4.5, (6, 2.4, 7), (3.7, 2, 2.6), 53, -2)
], light="dawn", shadow=((0, 0, 0), 18))
scene = Scene(length=4.5, fps=30, shots=[shot], world=world, animate=animate,
              cast=(hero,), cues=[(1, "step"), (3.1, "chime")])
~~~

## Timing and files

- `Scene(length, shots, world, animate, cast=(), cues=(), fps=30, audio_start=0, music=1, signs=(), shader="", max_cuts=None)`. The renderer calls `world(m)` once, then `animate(m,t)` with a fresh mesh at each shutter sample. Add geometry in place. Use fixed seeds and functions of time so seeking works. Shutter samples can fall just outside a shot. `m.eye` and `m.shot` give the current camera position and shot name.
- Use scene time for every shot, key, effect and cue, including a second shot. Set `audio_start` to the offset in the supplied MP3 and word list. For example, `examples/avalanche` uses 34.6. Local time 1.4 is narration time 36.0. `--shot flight` renders the 261-frame flight alone. The following `freeze` runs through narration time 44.933.
- `words.json` is a list like `[{"w":"Hi!","s":0.1,"e":0.39}]` in recording seconds, ordered without overlaps. The caption pops at the nearest frame and can pair a short article with its noun. Fredoka Bold is bundled, and Cyrillic text uses the bundled Nunito Black. The mixer pads short recordings and trims longer ones. Set `length` to cover the intended recording.
- Use `python -m engine voices` and `python -m engine voice stories/trail --text script.txt --speed 1.0`. Optional `--voice ID` and `--model NAME` select the voice and model. The defaults are Leonid Polishchuk and `eleven_v4`. `--script script.json` speaks line by line, every speaker with their own voice, and `words.json` then says who speaks every word. Use `--audio recording.wav` to transcribe a recording instead. Optional `--text` then supplies spellings in transcript order and must match its word count. These voice commands use ElevenLabs and read `ELEVENLABS_API_KEY` from the environment or `./.env`. The voice command sends the script or recording to the service and replaces the two narration files. Local rendering needs no key.
- **All sounds and voices are made with ElevenLabs.** Voices: `python -m engine voice`. Effects, ambience and music: ElevenLabs sound effects and music, laid over the finished video. The sounds that the engine synthesizes from `cues` are only a draft that marks the times: a finished film has `cues=()` and `music=0`.
- Cue pairs accept `step`, `chime`, `pass`, `ski`, `wind`, `click`, `thump`, `crack` and `rumble`. Set `music=0` for effects and voice alone. Output uses a single raw frame stream, H.264 and 48 kHz stereo AAC.
- `still` accepts the exact end time for the last frame and writes frame-numbered PNGs and `out/grid.jpg`. `sheet` decodes the video and writes labelled `sheet.jpg` beside it. `draft`, `preview` and `final` write `out/<quality>.mp4` at 540×960, 1080×1920 and 2160×3840. A single-shot render uses the same filename. Scratch audio goes under `.cache` or `ENGINE_CACHE`.
- For a swap, export a dictionary such as `scene = {"hero": make(hero), "halia": make(halia)}` where `make` returns a Scene. Keep one actor and identical staging per variant. `still --at 2.4` makes the side-by-side grid. Render and check write under `out/hero` and `out/halia`. For `--video`, supply one variant's path and keep matching filenames in sibling folders.

## Camera and lights

`Shot(name, start, keys, light="noon", shadow=((0,0,0),24), sd=.145, fast=(), rush=(), rim=1)` starts at the nearest frame. The first shot starts at zero. Each ends at the next cut or scene end. **Every extra `Shot` is a hard cut: keep a film in one `Shot` and lead the camera with keys. `check` allows one cut per 20 s, or `Scene(max_cuts=N)`.** Use unique names and at least two increasing keys `(time, eye, aim, vertical_fov[, bank])`. Avoid looking exactly straight up or down. A static shot repeats the same view at two times. The focus distance follows the aim point.

The spline smooths position, direction, focus, lens and bank with a Gaussian of width `sd` seconds. Put extra keys beyond cuts to keep moving through them. `fast=((1,2),)` increases shutter samples over a fast move. `rush=((1.3,1.6),)` uses the highest count. `shadow=(center, half_extent)` sizes the static sun projection. A second map follows the focus. `light` selects `dawn`, `noon`, `dusk`, `night`, `alpine`, `day` (sun on the facades: streets and yards) or `indoor`. The sky and rim follow the lighting. `rim=0` disables the character edge light.

~~~python
from engine.camera import project, metrics
from engine.lighting import SUNS, sunlight
from engine.core import unit

frames = scene.frames("clearing")           # omit the name for all frames
active = scene.shot(15)
eye, basis, lens, vp, focus = project(active.spline(.5))
geometry = scene.geometry(.5, eye, active)
stats = metrics(active, np.array(frames) / scene.fps)
shadow_matrix = sunlight(V(0,0,0), 18, unit(V(*SUNS["noon"][0])), snap=2048)
~~~

## Cast and movement

`engine.characters.presets` exports `hero`, `girl`, `granny`, `halia`, `petro`, `kozak`, `wife`, `teacher`, `saint`, `cake_boy`, `cake_dad`, `cake_sis`, `zoriana`, `myron`, `lev` and the tuple `cast`. Use the same spec in `cast` and in the animation. Give repeated actors unique `id` strings for contacts.

~~~python
from engine.characters import load, pose
from engine.characters.presets import girl, hero
from engine.animation import steps, turn, walk, gesture, mood
from engine.core import rot

jo = hero.remix("Jo", head={"hair": {"style": "spiky", "color": "#6a4a2a"}},
                clothes={"top": {"type": "hoodie", "color": "#327971"}}, accessories=[])
# ivan = load("stories/trail/ivan.json")     # the same JSON as in stickman-ink-films/specs

def animate(m, t):
    angle = turn(t, 1, 2, -.3, .4)
    head, axes = pose(m, t, jo, V(0,0,0), turn=angle, nod=.1, id="guide",
                      expression=mood(t, [(0, "neutral"), (1.4, "laugh")], blinks=(.6,)))
    walk(m, t, girl, V(-3,0,-1), yaw=.6, stride=.93, cadence=3.4,
         running=True, wave=gesture(t, .5, 1.5), id="runner")
    feet = steps(t*2, lambda j,d: V(.17*d, .2*j, .65*j), heading=lambda j: 0)
    pose(m, t, hero, V(0,.4*t,1.3*t), feet=feet, id="climber")
~~~

- A character is a stickman-ink-films JSON spec: `body` lengths in metres, `head` (shape, skin, hair), `face` (eyes, brows, blush, extras), `clothes` (top, bottom, shoes), `accessories`, `palette`. `load(path or name or dict)` reads one, `spec.remix(name, **parts)` changes only what you pass. A wrong shape, hairstyle, garment or accessory name raises an error with the valid list. `band` (the head check) follows from the head shape. See [custom characters](../docs/custom-characters.md).
- Emotions: `neutral`, `happy`, `surprised`, `angry`, `sad`, `smug`, `scared`, `joy`, `laugh`, `fear`, `rage`, `cry`, `shock`, plus `smile`, `squint`, `determined` and `blink`. `expression` also takes weights, such as `{"happy": .6}`, and direct channels: `{"sad": 1, "gazeX": -.8, "blink": .5}`. Use `mood(t, [(0,"neutral"), (2,"laugh")], blinks=(.8,))` so a face changes over 8 frames instead of jumping. Up to 18 different faces fit in one frame.
- `pose(m,t,spec,o,yaw=0,turn=0,nod=0,lean=0,bank=0,feet=None,bob=0,hands=None,id=None,expression=None)` returns the head center and orientation. `o` is on the ground. `hands` holds two optional world positions in side order −1 then +1. `feet` takes two `(heel, plant_id[, rotation])` tuples. Use `None` for a swinging foot's plant ID.
- `walk` takes a fixed origin and yaw, stride in world units and cadence in steps/second. It supplies hands, feet, bob, lean and bank. `steps(phase,at,heading=None,contact=1)` evaluates a custom route with `at(step_number,side)` and optional yaw per step. Allow adjacent steps outside the shot. `turn` eases between angles and `gesture` returns a 0–1–0 envelope.
- `pose` keeps hands and elbows out of the torso, skirt, trousers and shoulder bag. For a custom rig import `outfit, arm, leg, shoe, two_bone, measure` from `engine.characters`: `measure(spec)` gives hip, head and shoulder heights and bone lengths, `outfit(m,hip,B,head,H,spec,"surprised",t)` draws torso and head, `arm` and `leg` add a limb with its sleeve or trouser leg. `examples/avalanche` shows a skier and people on balconies. `fringe(m,ribbon,B,hip,12,0)` adds tassels to a local N×2×3 strip. `B` and `H` are rotation matrices. `head_form(spec)` returns the cached skull. Treat cached arrays as read-only.
- Append `(heel,toe)` to `m.soles` for contact shadows on custom rigs. Append `("actor",side,plant_id,heel,toe)` to `m.contacts` only during a plant. Positions must come from the posed rig in world space. Keep the ID unchanged until lift-off.

## The ready base: roles, moves, effects, camera

`python -m engine catalog cast moves effects` draws them. `examples/ready-kit` uses everything together: start from it with `new --from ready-kit`.

~~~python
from engine.camera.moves import film
from engine.characters.presets import role
from engine.effects import EFFECTS
from engine.moves import act

keys = film(0, [(2, "push_in"), (0.5, "snap"), (2, "hold"), (3, "pull_out")], on=(0, 0, 0), side=-10)
take = Shot("ready", 0, keys, light="day", sd=0.3)

def animate(m, t):
    r = act(m, t, role("chef"), [(0, "stroll"), (2, "gasp"), (3.4, "run_scared", {"cadence": 3.6})], V(-3,0,0), 1.57)
    EFFECTS["exclaim"].draw(m, r.head, t - 2)      # signs sit over a head, the rest stands on a point
    EFFECTS["speech"].draw(m, r.head, t - 3.5, text="Ой!")
~~~

**50 roles**, `role(name)`: work: `doctor` `nurse` `chef` `policeman` `policewoman` `firefighter` `builder` `farmer` `businessman` `boss` `courier` `pilot` `captain` `detective` `judge` `scientist` `painter` `lifeguard`; fairy: `king` `queen` `prince` `princess` `knight` `wizard` `witch` `pirate` `sultan` `archer` `vampire` `ninja` `angel` `devil` `elf` `santa` `cowboy` `astronaut` `superhero` `supergirl`; people: `boy` `little_girl` `student` `graduate` `gamer` `rapper` `hacker` `athlete` `boxer` `grandpa` `bride` `groom`. Change them with `role("chef").remix("Ivan", ...)`. **44 more things to wear** are listed in [custom characters](../docs/custom-characters.md).

**128 moves**, `act(m, t, spec, track, place, yaw)`. The track is one name or `[(second, name, options), ...]`, moves blend into each other, walking moves carry the hero on. It returns `head`, `a` and `b` (the hands), `hip`, `place`. `flip=True` swaps left and right, `hold=("cup", {})` puts another prop in the hand, `hold=False` empties it, `expression=` replaces the face (with lips: `lips(t, "happy", who=...)`). `arms("carry", ...)` gives only the hands for `walk`.

| Group | Moves |
|---|---|
| `talk` | idle, talk, argue, wave, big_wave, point, point_up, idea, shrug, think, scratch_head, facepalm, hips, cross_arms, bow, salute, pray, sing, whisper, listen, blow_kiss, look_around, announce |
| `feel` | cheer, clap, laugh, cry, tantrum, panic, shiver, cover_ears, gasp, yawn, sneeze, dizzy, flex, dab, slump |
| `hands` | call, text, selfie, photograph, read, write, drink, eat, count_money, give, take, handshake, high_five, hug, carry, lift, push, pull, throw, catch, knock, open_door, magic |
| `work` | hammer, chop, dig, sweep, paint_wall, cook, type_keys, haul, inspect, fish, conduct |
| `dance` | play_guitar, play_drums, play_piano, dance, disco, twist, hopak, floss, groove |
| `sport` | jump, jumping_jacks, squat, push_up, punch, kick, guard, swing_sword, draw_bow, dribble |
| `floor` | crouch, kneel, propose, sit, sit_floor, meditate, sleep, lie, crawl, slip, trip, faint |
| `air` | fly, weightless, fall, backflip, swim, hang, climb |
| `ride` | drive, pedal, surf, row |
| `walk` | stroll, run, run_scared, sneak, march, zombie, trudge, skip, swagger, moonwalk, walk_back, limp, carry_walk, push_cart |

**32 effects**, `EFFECTS[name].draw(m, point, seconds_since_start, ...)`. Outside their life they draw nothing.

| Group | Effects |
|---|---|
| `signs` | exclaim, question, idea, hearts, dizzy_stars, snore, anger, sweat, notes, gloom, speech |
| `impact` | bang, hit, dust, explosion, shockwave, splash, speed_lines, lightning |
| `magic` | fire, sparkles, portal, beam, bubbles, laser |
| `sky` | rain, confetti, petals, money_rain, firework, balloons, fog |

**26 camera moves**, `film(start, [(seconds, name, options), ...], on=point or function of time)`. They join into one `Shot`. `on=` in the options hands the camera over to somebody else; `side=170` starts behind the back. At most two `fast` moves in a film. After choosing them look at stills: the camera does not know where the walls are.

| Group | Camera moves |
|---|---|
| `size` | wide, full, medium, close, eyes, two_shot, detail |
| `move` | hold, push_in, pull_out, orbit, reveal, crane_up, crane_down, rise, slide, spiral |
| `feeling` | low, high, top, dutch, level, vertigo |
| `fast` | snap, whip, over_shoulder |

## Lips that follow the voice

~~~python
from engine.lips import Lips

lips = Lips(__file__)                      # voice.mp3 and words.json next to scene.py

def animate(m, t):
    face = mood(t, [(0, "neutral"), (2, "happy")], blinks=(1.1,))
    pose(m, t, halia, V(-1,0,0), expression=lips(t, face, who="halia"))
    pose(m, t, petro, V(1,0,0), expression=lips(t, "smug", during=[(3.2, 5.1)]), id="petro")
~~~

The loudness of the voice opens the mouth and the letters shape it: о and у are round, і and е wide, м, б and п close the lips. The mood keeps the brows, the eyes and the smile. `who` matches `"who"` in `words.json`; without it, give the spans in seconds with `during`. Words of the narrator, or words without `who`, move nobody's lips. `power` opens the mouth more, useful under a moustache. Times are recording times: add `audio_start` when the scene starts later. `lips.speaking(t, "halia")` is 0-1, handy for nods and gestures while talking.

## Places

A place is a finished set with named spots. Call it in `world`:

~~~python
from engine import places, props
from engine.animation import sit

spots = {}

def world(m):
    spots.update(places.kitchen(m))        # places.park(m, season="autumn"), places.street(m, V(40,0,0))
    props.guitar(m, V(3, .4, -1), yaw=.4)

def animate(m, t):
    x, y, z, yaw = spots["seat_left"]
    sit(m, t, granny, (x, y, z), yaw)      # the point on the seat; feet find the floor, or dangle
~~~

| Outdoors (`light="day"`, `season="summer"`, `"autumn"`, `"spring"` or `"winter"`) | Indoors (`light="indoor"`) |
|---|---|
| `street` `bazaar` `yard` `park` `village` `field` `forest` `beach` `station` `cafe` `embankment` `funfair` `building_site` `gas_station` `farm` `castle` `mountains` | `classroom` `living_room` `kitchen` `bedroom` `shop` `office` `hospital` `library` `gym` `garage` `bathroom` `theatre` `metro` `museum` |

More places: `restaurant` `cinema` `laboratory` `police_station` `courtroom` `bank` `barbershop` `tv_studio` `haunted_house` `wedding_hall` `arcade` `plane_cabin` `train_carriage` `space_station` `cave` indoors; `pirate_ship` `desert` `jungle` `arctic` `rooftop` `pool` `stadium` `graveyard` with their own sky (no `season=`). `cinema(view="hall")` turns the seats to us. Signs take `name=` or `text=`: `restaurant(m, name="СМАЧНО")`.

`moon` is outdoors too, but has no seasons: a black sky with stars and the Earth, light `day`. `mountains` starts in winter.

Actors walk along X at z = 0, the set is behind them at z < -2, the camera in front at +Z. `places.PLACES[name]` holds `(build, eye, aim, fov, light)`, a good first camera. To build your own place use `places.ground(m, "cobble")`, `places.building(...)`, `places.room(Kit(m, V(0,0,0)), ...)`, `places.shelf(...)`, `places.counter(...)`. Grounds: grass, paving, cobble, asphalt, sand, dirt, boards, tiles, soil, floor, snow. Rooms are open toward the camera. A room and a street can stand 60 units apart in one world.

### Large places: a whole film in one take

9 places have ways 70–160 units long and are made to be crossed. Each has a tested way through it, clear for the walker and for the camera behind:

| Place | What is there | The way: units / time at a normal pace |
|---|---|---|
| `town` | a shopping street, a square with a town hall, fountain, cafe and market | 160 / 81 s |
| `big_village` | a street of cottages, gardens, a pond, a windmill on a hill | 118 / 60 s |
| `lake_park` | avenues round a lake, playground, cafe, a bridge to an island | 114 / 58 s |
| `seaside` | promenade, beach, funfair wheel, a pier with a lighthouse | 112 / 57 s |
| `fortress` | a drawbridge, gate, walls with towers, smithy, stables, keep | 87 / 44 s |
| `valley` | a trail over a river to a hilltop, waterfall, camp, snowy peaks | 117 / 60 s |
| `big_house` | yard, hall, living room, kitchen, bedroom, bathroom, study, garden | 108 / 55 s |
| `school` | canteen, long corridor, classroom, gym, a door at both ends | 114 / 58 s |
| `mall` | two floors of shops, fountain, escalators that carry actors | 70 / 36 s |

~~~python
from engine import places
from engine.animation import Route
from engine.camera import Shot

way = Route(places.route("town"), start=0.0, stops=[(6.0, 1.5)])   # (time, how long): waits for the step to end

def world(m):
    places.town(m, season="autumn")

def animate(m, t):
    way.walk(m, t, hero, expression={"happy": .7})                 # takes what pose() takes

tour = Shot("tour", 0, way.camera(0, 40, **places.TOURS.get("town", {})), shadow=("follow", 46))
~~~

- `shadow=("follow", 46)` moves the sharp shadows along with the camera. A fixed shadow map reaches only its own radius, so always use it on a long way.
- `way.at(t)` gives (point, yaw): put a companion, a dog or a cart next to the hero with it. `way.camera(back=-6)` goes in front and looks at the face, `side=` moves it to the walker's right, `height=` up. After you change them look at stills every 3 s.
- Your own way: `Route([(0, 0), (12, 0), (12, .3, -20)], pace=2.3, stride=.85)`, points (x, z) or (x, y, z), corners get rounded. Keep it out of the furniture: `python -m engine check` says what the hero walks into.
- A film of 35–50 s covers 70–95 units. Take a part of the way (`way.camera(20, 60)`, `start=-20`), and let something new happen every 2–4 s: a long walk alone is no story.
- Outdoor ones take `season=`. `big_house` and `school` are open toward the front like every room; `front=True` adds the fourth wall with windows for a camera that stays inside.
- The renderer draws only what is in view, so a frame takes about twice as long as in a small place, not ten times; building it takes 2–9 s.

### Your own place

Dress your own place until it feels lived in. Bare ground and empty walls are what makes a set look poor:

~~~python
from engine import places
from engine.kit import Kit

def world(m):
    k = Kit(m, V(0,0,0))
    places.ground(m, "grass")
    keep = [(0, .2, 60, 4.5), (-6, -7, 11, 7)]          # x, z, width, depth of what must stay bare: the path, the house
    places.lawn(k, keep, 3000, x=24, z=(-14, 12))       # real blades of grass, the colour of the lawn under them
    places.litter(k, "autumn", seed=2, n=200, stones=40) # leaves or petals of the season, pebbles
    places.building(m, V(-6,0,-7), shop="ПЕКАРНЯ")      # fine=False for rows far behind or across the road

def world_room(m):
    k = Kit(m, V(0,0,0))
    places.room(k, 14, 9, 5.6, "#f0dfb8", panel="#c98f6b", beams="#8a5a38")   # paper=False for plain walls
    places.radiator(k.sub(2, 0, -4.44))
    k.leaves(4, 1, -3, .5, "#5fa544", 60, .3)           # loose leaves round a centre; k.crown(...) is a whole tree top
~~~

Keep the front (z 3..8) low and out of the actors' way, and put detail where the camera stops. Distant trees take `thick=.3`, distant stalls and houses `fine=False`: they look the same and draw much faster.

## Props

`props.NAME(m, place, yaw=0, s=1, ...)`: 311 of them, drawn on `docs/img/props-*.jpg`. `python -m engine catalog home piano --out sheets` draws any group, prop or place. Options such as `text=`, `colour=`, `kind=` are in each function's signature. Cyrillic text works on signs, boards, price tags and placards, at most 256 different texts in a film. `t=` animates the ones that move.

| Group | Props |
|---|---|
| `street` | car, bus, tram, bicycle, street_lamp, traffic_light, road_sign, pointer, bench, bin, hydrant, post_box, kiosk, bus_stop, billboard, fence, crosswalk, cone, motorbike, van, fuel_pump, road_barrier, dumpster, atm, vending_machine, phone_booth |
| `nature` | tree, poplar, birch, fir, palm, bush, hedge, flowers, sunflower, tuft, mushroom, rock, log, stump, campfire, tent, cloud, cactus, snowman |
| `village` | hut, well, windmill, haystack, scarecrow, beehive, barn, tractor |
| `animals` | dog, cat, hen, cow, bird, horse, pig, sheep, goat, goose, rabbit |
| `market` | food, crate, stall, barrel, sack, basket, scales, cart, shopping_cart, bread, fish, cup, paper_cup, cake, ice_cream, pizza, burger, borscht, varenyky, watermelon |
| `home` | table, round_table, chair, stool, sofa, bed, wardrobe, bookshelf, floor_lamp, desk_lamp, ceiling_lamp, rug, tv, fridge, stove, cupboard, washer, door, window, picture, clock, plant, mirror, fireplace, kettle, microwave, aquarium, christmas_tree, vacuum_cleaner, fan, ironing_board, crib, gramophone, sewing_machine |
| `school` | school_desk, blackboard, globe, book, backpack, lockers, computer, laptop, office_chair, flipchart |
| `play` | swing, slide, sandbox, seesaw, ball, balloon, kite, gift |
| `hand` | phone, umbrella, letter, money, coin, key, suitcase, bag, camera, magnifier, hammer, broom, bucket, guitar, bottle, jar, pot, pan, alarm_clock, megaphone, flag, placard, lightbulb, trophy, heart, map, flashlight, fishing_rod, wand, drumstick, paint_brush, binoculars, hourglass, candle, lantern, potion, scroll, crystal_ball, bouquet, ring_box, handcuffs, gavel, racket, violin, bandura, trumpet, accordion, kitchen_tool, bomb, fire_extinguisher, gadget, newspaper, piggy_bank |
| `sky` | airplane, rocket, air_balloon, ufo |
| `work` | ladder, toolbox, wheelbarrow, shovel, saw, axe, concrete_mixer, bricks, paint_can, excavator, workbench, tyres |
| `clinic` | hospital_bed, medicine_cabinet, stethoscope, syringe, wheelchair, first_aid, drip |
| `sport` | dumbbell, barbell, treadmill, punching_bag, basketball_hoop, skateboard, football_goal |
| `bath` | bathtub, toilet, washbasin, shower, rubber_duck |
| `stage` | piano, drum_kit, microphone, spotlight, speaker |
| `castle` | chest, cannon, throne, sword, shield, crown, torch |
| `fair` | ferris_wheel, carousel, ticket_booth, popcorn |
| `museum` | dinosaur, vase, statue, telescope |
| `food` | tray, snack, roast, drink |
| `service` | cash_register, coffee_machine, cinema_seat, film_projector, tv_camera, safe, gold_bars, barber_chair, barber_pole, scales_of_justice, cell_bars, arcade_machine, flag_stand, wedding_arch |
| `science` | microscope, chemistry, control_panel, robot, alien, satellite, planet |
| `sea` | ship_wheel, anchor, lifebuoy, jolly_roger, surfboard |
| `holiday` | pumpkin, ghost, skeleton, gravestone, coffin, cobweb, cauldron |
| `beasts` | lion, bear, fox, elephant, giraffe, camel, monkey, hedgehog, frog, penguin, duck, snake, crocodile, shark, whale, octopus, crab, butterfly, bee, owl, parrot, mouse, deer, dragon |
| `transport` | police_car, helicopter, spaceship, stroller, sleigh, scooter |

The `hand` props have their origin at the grip, so a hand and its prop share one position:

~~~python
hand = V(.6, 1.9, .5)
pose(m, t, hero, V(0,0,0), hands=[None, hand])
props.umbrella(m, hand)
~~~

A new prop is a few lines. `Kit` draws in local coordinates with hex colours:

~~~python
from engine.core import tilt
from engine.kit import Kit

def snowman(m, place, yaw=0, s=1):
    k = Kit(m, place, yaw, s)
    k.ball(0, .7, 0, .75, "#ffffff")
    k.ball(0, 1.7, 0, .5, "#ffffff")
    k.turn(0, 1.7, .45, [.08, .001], [0, .5], "#ef7d22", R=tilt(1.57))   # the carrot nose
    k.label(0, .8, .8, .7, .3, "ПРИВІТ", "#d23a2e")
    k.solid(0, 0, 1.4, 1.4, 2.2, name="snowman")   # the solid check keeps people out of it
~~~

`Kit` has `box`, `soft` (rounded box), `ball`, `rod`, `can`, `turn` (a turned profile), `path` (a bent tube), `sheet`, `leaves`, `crown`, `label`, `solid`, and `sub` for a part with its own turn and scale. Boxes get soft edges by themselves; wood and metal colours from `engine.props` (`WOOD`, `DARKWOOD`, `IRON`, `GOLD`) get grain and shine by themselves. Materials to pass as `k`: `SHINY`, `CLOTH`, `GLOW` (stays lit at night), `GLASS`, `PLANKS`, `BRICK`, `TILES`, `PLASTER`, `CEILING` (casts no shadow), `SPACE` (black sky, stars and planets: no fog, no shadow).

A good prop has three sizes of detail: the shape, its parts (rims, legs, handles, seams) and small marks (bolts, stitches, buttons). Avoid single flat boxes. **A new prop is not finished until it passes the detail check below.** `t=0` props belong in `world`; draw a prop in `animate` only when it moves, because it is then rebuilt every frame.

### New props and places must match the catalog

Look in the catalog first. When the story needs something that is not there, write the prop as a function `(m, place, ...)` in `scene.py`, or the place inside `world`, and then:

~~~bash
python -m engine quality stories/trail
~~~

It measures every prop function of the file and the whole set, and draws the new props beside three finished ones in `out/new-props.jpg`.

| | parts | triangles | colours and materials | largest bare flat face |
|---|---|---|---|---|
| Prop, at most one weak sign | 10 | 2 000 | 4 | up to 30% |
| Place, no weak sign | 1 000 | 90 000 | 80 | |

1. `FAIL` lists what is missing. Add real things: rims, legs, handles, seams, bolts, stitches, wear, labels; for a place more props, cables, plants, litter, things on the walls. Do not split a box into pieces only to raise the number.
2. `PASS` is not enough. Open `new-props.jpg`: the new prop must look as if the same hand made it as its neighbours. If it looks poorer, go back to 1.
3. Only then use it in a shot. `check` repeats the measurement and fails the film on a poor prop or an empty place.

A thing that is plain in life (a cloud, a heart, a road marking) may be marked `cloud.simple = True` after you have looked at the picture. Sets built without `Kit`, such as the snowy mountains, are not measured.

## World and effects

Use these builders with a mesh `m`. The tower origin is the top deck and the bridge origin is the middle of the walking surface. Houses return the chimney position.

~~~python
from engine.environments import terrain, pine, bank, house, tower, bridge, frost, lantern, bell
from engine.effects import Air, chunks, slab
from engine.core import rot

def world(m):
    a = np.linspace(-60,60,101)
    terrain(m, a, a, lambda x,z: .01*x**2)
    pine(m, V(4,0,1), 5, phase=.8)
    bank(m, V(4,0,1), (2,.6,1))
    top = house(m, V(0,0,-10), w=8, h=7, c=.7, shop=True)
    tower(m, V(-12,12,-10))
    bridge(m, V(0,0,14))
    frost(m, top, .4)
    lantern(m, V(2,2,2))
    bell(m, V(3,3,3), wool=True)

def particles(m, t, head, axes):
    fx = m.air                         # the renderer supplies Air()
    fx.snow(m.eye, t, count=500, span=16)
    fx.breath(head, axes, t)
    fx.smoke(V(1,4,0), t, r=1)
    fx.powder(V(0,0,0), t-1, size=1.2)
    fx.emit(V(0,1,0), .1, .7, 0, .3)   # center, radius, opacity, kind, noise seed
    slab(m, 3 % len(chunks()), V(1,.4,0), V(.4,.1,.2), rot(t))
    particles = fx.pack()              # N×7 float32 array or None
~~~

`Air.emit` also takes N×3 centers and broadcastable arrays. Kinds 0–3 mean flakes, powder, steam and smoke. `powder` takes normalized age in [0,1). The scene may update `m.uniforms` with `flash` (intensity), `burst` (world position), `tm` (shader clock), `normalBlend` or `glint`. Optional `Scene(shader=...)` takes trusted GLSL defining `deform(inout vec3 p,inout vec3 n)` for terrain and `paint(inout vec3 col,int k,vec3 p,vec3 n,float nl,float a,float grit)` for surfaces. See the flight's `slope.glsl` for both hooks.

## Geometry reference

~~~python
from engine.core import (Mesh, V, up, eye3, rot, tilt, roll, align, unit, ease, lerp,
                         sat, smooth, lathe, normals, triangles, roundmesh)
m = Mesh()
o = V(0,0,0)
R = rot(.2) @ tilt(.3) @ roll(.4)
axis = align(unit(V(1,2,0)))            # local Y follows the supplied vector
point = lerp(o, up, ease(0,1,sat(.5)))
path = smooth([(0,0,0), (1,1,2)], .15) # first column is time, path(.5,1) gives velocity
q = lathe([.4,.4,.1], [0,1,2], 24)
n = normals(q, closed=True)
indices = triangles(3,24)
sphere = roundmesh(24,16)
m.add(q, 44, c=.3, n=n, uv=q)
m.ball(o, (.5,.7,.5), 24, R=R, n=16, m=10)
m.rod(o, up, .03, 35, n=12)
m.leg(o, V(.1,.5,0), up, -1, r=.03)
m.box(o, (2,.8,.2), 50, R=eye3)
m.shape(o, [.4,.4,.1], [0,1,2], 44, n=32, depth=.8)
buffers = m.pack()                     # vertices and indices, or None
~~~

`ball` takes radii. `box` takes full dimensions. `add` takes a rows×columns×3 surface and computes normals unless provided. `k` is the material number and `c` is its optional variation. Useful materials include 8 for limbs, 20 for terrain, 21 for mountains, 22 for bark, 23 for needles, 24 for snow, 25 for stone, 31 for cream, 32 for red, 34 for a lit window, 35 for navy, 38 for masonry, 43 for fragments, 44 for wood, 46 for warm light, 48 for brass and 49 for water. `signs=("LODGE","OPEN","CAFÉ")` supplies optional text for boxes 37 (along Z), 50 and 51 (along X).

## Review and pass criteria

`check` writes `out/checks.json` and `out/feet.json` and exits 1 on failure. A video can be the whole story or one shot with a unique frame count. Head and contact checks use the scene in both modes. Keep the video in sync with the scene.

| Check | How to read the result |
|---|---|
| Head | A straight-on GPU pass isolates the sculpt without headwear or outline. The pixel bounding box gives width divided by height. |
| Rim | Every sixth frame, a geometry pass labels the shaded edge and adjacent cheek. Compare linear BT.709 luminance of the graded frame or supplied video with the 17 nearest interior samples within 15% face width. Median paired gain must be at least 20%. The caption band is excluded. No pairs fails the check. |
| Feet | The fixed first plant and current float32 heel and toe are projected through the same moving camera at 1080×1920. Maximum visible drift must stay below 2 px. The cast needs a visible held plant. Swap variants also compare corresponding contacts across renders. |
| Solid | Every third frame, the feet and body of every character are compared with the footprints of furniture, trees, stalls and walls. Depth above 0.05 fails and names who, what and when. |
| Detail | Every prop function of `scene.py` and the place are compared with the catalog: parts, triangles, colours and materials, bare flat faces. A `FAIL` names what is missing. |
| Film | With a `script.json` in the folder: length 35-50 s, the longest look at an unchanged picture (captions excluded) up to 4 s, and the `payoff` line starts in the last 3 s. |
| Camera | Each shot reports speed, acceleration, jerk and full-basis rotation including bank. Excess above the larger immediate neighbor must stay below 5% of peak jerk and 0.1° of rotation. Cuts are excluded. |

## Direct Python use

The scene examples above are the authoring API. These lower-level calls let tools reuse the CLI operations. Use `Path` objects for files and directories.

~~~python
import json
from pathlib import Path
from engine.renderer import Renderer
from engine.audio import ffmpeg, mix
from engine.export import caption, render
from engine.review import decode, grid, save, sheet
from engine.checks import check, summarize

story = Path("stories/trail")
words = json.loads((story/"words.json").read_text(encoding="utf-8"))
out = story/"out"
out.mkdir(exist_ok=True)
movie = out/"draft.mp4"
r = Renderer(scene, 540, words)
try:
    image = r.draw(30, still=True)     # BGR, already captioned
    save(out/"key.png", image)
    grid([("1s", image)], out/"grid.jpg")
    render(r, story/"voice.mp3", scene.frames(), movie, story/".cache")
    result = check(r, out, movie)
    status = summarize({"": result}, out)
finally:
    r.ctx.release()
sheet(movie)
levels = decode(movie)
exe = ffmpeg()
mix(scene, story/"voice.mp3", scene.frames(), out/"mix.wav")
caption(np.zeros_like(image), 1., words)
~~~

`engine.voice` provides `bool(key())` for presence, `voices()` for ID/name pairs, `synthesize(story, "Hello!", voice_id, "eleven_multilingual_v2", 1.0)` and `transcribe(story, Path("take.mp3"))`. Never print the key. See the ElevenLabs [timestamped speech](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) and [transcription](https://elevenlabs.io/docs/api-reference/speech-to-text/convert) references.
