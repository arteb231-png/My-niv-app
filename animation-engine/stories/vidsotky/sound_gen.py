"""Every sound of the film from ElevenLabs: effects (eleven_text_to_sound_v3) and music (music_v2_5). Files that exist are kept: each call costs credits."""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
here = Path(__file__).parent
API = "https://api.elevenlabs.io/v1/"
SFX = dict(  # name: (seconds, loop, prompt)
    hit=(3, 0, "Deep cinematic sub bass impact, dark metallic tail"),
    torch=(1.5, 0, "Burning torch swung past very close, roaring fire whoosh"),
    angry=(10, 1, "Angry medieval crowd shouting and jeering in a stone square, men and women, no clear words"),
    murmur=(10, 1, "Uneasy crowd murmuring quietly outdoors, low worried voices"),
    gasp=(2.5, 0, "Large crowd gasps in fear all at once and shuffles back"),
    fire=(10, 1, "Torches and bonfire crackling and fluttering in the wind, close-mic"),
    lowbat=(1, 0, "Smartphone low battery alert, two short soft electronic beeps, clean and dry"),
    typing=(2, 0, "Fast typing on a smartphone touchscreen, soft light taps, close-mic"),
    off=(1.5, 0, "Phone powering down, soft descending electronic tone fading out"),
    on=(1.6, 0, "Phone powering on, short bright gentle electronic chime, clean"),
    dive=(1.3, 0, "Fast airy whoosh accelerating into a glassy digital blip"),
    out=(1.3, 0, "Reversed glassy whoosh pulling out, airy, deep"),
    crow=(1.5, 0, "Single loud crow caw, close, dry"),
    height=(7, 1, "Wind blowing high above rooftops, low steady howl"),
    crossbow=(1, 0, "Crossbow fires, sharp wooden snap and string twang, close, dry"),
    tooth=(1, 0, "Tooth yanked out, short wet pop with a small crunch"),
    groan=(2, 0, "Deep-voiced man grunts in pain, then exhales with relief"),
    clink=(1.5, 0, "Small hard tooth bouncing across a wooden board, four light ticks"),
    chess=(0.8, 0, "Heavy wooden chess piece slammed on a wooden board"),
    visor=(1.3, 0, "Steel knight helmet visor slams shut, metallic clank in a stone hall"),
    hall=(10, 1, "Large stone hall room tone, fireplace crackle, faint murmurs far away"),
    lock=(1.2, 0, "Car remote lock, two short electronic chirps and a door lock thunk"),
    carpark=(6, 0, "Supermarket car park, light traffic hum, a car door closing far away"),
    sensor=(2.2, 0, "Car parking sensor beeping faster and faster until one continuous tone"),
    dial=(3, 0, "Phone call ringback tone, two long electronic rings"),
    heart=(6, 1, "Slow heavy heartbeat, deep, close, dry"),
    riser=(4, 0, "Tense dark orchestral riser growing louder, cut off sharply at the end"),
    quill=(2.5, 0, "Quill pen scratching fast on parchment, close-mic"),
    flood=(9, 0, "Huge flood wave roaring through a town, timber cracking and breaking"),
    sizzle=(1.4, 0, "Single water drop hits a hot flame, short sharp hiss"),
    thunder=(6, 0, "Enormous thunder crack directly overhead, long rolling rumble"),
    rain=(12, 1, "Torrential rain pouring on mud, wood and stone"),
    running=(7, 0, "Crowd running and splashing through mud in panic, breathing, shouts"),
    bridge=(3.5, 0, "Stone bridge collapsing into a raging river, heavy blocks crashing into water"),
    bell=(6, 0, "Big church bell ringing a frantic alarm"),
    dawn=(10, 1, "Calm dawn by still water, soft lapping, a few distant birds, light breeze"),
    kneel=(1.2, 0, "Man in wet heavy clothes kneels on muddy ground, cloth and leather creak"),
    button=(0.5, 0, "Tiny click of a phone side button, close-mic"),
    rope=(1.2, 0, "Rope creaking under tension on a wooden post"),
    scratch=(1.0, 0, "Vinyl record scratch stop, short"),
)
DARK = ["dark medieval trap", "hurdy-gurdy drone", "deep 808 bass", "frame drum", "minor key", "92 bpm", "cinematic", "tense and menacing", "crisp modern production", "instrumental"]
NO = ["vocals", "singing", "rap", "spoken word", "cheerful", "children's music"]
MUSIC = [  # (ms, name, styles): the film's own sections, to the voice
    (8600, "Intro", DARK + ["starts at full force on the first beat", "pulsing low string ostinato"]),
    (7800, "Swagger", ["sly swaggering groove", "plucked lute riff", "laid-back hip hop drums", "cheeky bass clarinet", "medieval dance flavour", "92 bpm", "minor key", "instrumental"]),
    (15300, "Countdown", ["sparse and suspenseful", "ticking percussion", "low pizzicato strings", "hurdy-gurdy drone", "slow heartbeat kick", "tension grows step by step", "92 bpm", "instrumental"]),
    (9200, "Discovery", ["rising build", "strings crescendo", "wordless low choir pad", "accelerating frame drums", "awe and dread", "huge climb to a sudden stop", "instrumental"]),
    (8900, "Stillness", ["almost silent", "single deep drone", "sparse", "held breath", "no drums", "instrumental"]),
    (7600, "Storm", DARK + ["explosive full drop", "massive taiko drums", "distorted 808", "fierce hurdy-gurdy riff", "epic brass"]),
    (5400, "Dawn", ["calm and bare", "solo wooden recorder melody", "warm lute arpeggio", "soft strings", "bittersweet hope", "no drums", "instrumental"]),
    (3400, "Turn", ["the dark pulse creeps back", "low string ostinato", "reverse swell rising into the opening", "unresolved", "instrumental"]),
]


def call(path, body, dst):
    if dst.exists():
        return f"kept {dst.name}"
    tmp = dst.with_suffix(".part")
    p = subprocess.run(["curl", "-sS", "--max-time", "280", "--fail-with-body", "-X", "POST", "-H", "xi-api-key: placeholder", "-H", "Content-Type: application/json",
                        "-d", json.dumps(body), "-o", str(tmp), API + path], capture_output=True, text=True)
    if p.returncode:
        return f"FAILED {dst.name}: {p.stderr[-200:]} {tmp.read_bytes()[:400] if tmp.exists() else ''}"
    tmp.replace(dst)
    return f"made {dst.name} {dst.stat().st_size // 1024} kB"


def effect(item):
    name, (sec, loop, text) = item
    return call("sound-generation?output_format=mp3_44100_192", dict(text=text, duration_seconds=sec, loop=bool(loop), prompt_influence=0.45, model_id="eleven_text_to_sound_v3"), here / f"sfx/{name}.mp3")


def music(_):
    plan = dict(chunks=[dict(text=f"[{n}]", duration_ms=ms, positive_styles=s, negative_styles=NO) for ms, n, s in MUSIC])
    return call("music", dict(composition_plan=plan, model_id="music_v2_5"), here / "sfx/music.mp3")


PIECES = dict(  # name: (ms, prompt)
    muzak=(8000, "Bland cheerful supermarket elevator music, bossa nova, soft electric piano, cheap drum machine, thin speaker sound, 110 bpm"),
    theme=(26000, "Dark medieval trap instrumental that hits at full force from the very first beat, no intro. Aggressive hurdy-gurdy riff, huge 808 bass, hard frame drums and claps, deep male choir stabs, a menacing minor-key melody that is easy to remember, 92 bpm, crisp modern production"),
    build=(10000, "Cinematic tension build, instrumental. Ticking clock and heartbeat from the first second, low choir and strings climb steadily, frame drums accelerate, louder and louder until a sudden hard stop at the very end, minor key, 92 bpm"),
)


def piece(name):
    ms, text = PIECES[name]
    return call("music", dict(prompt=text, music_length_ms=ms, force_instrumental=True, model_id="music_v2_5"), here / f"sfx/{name}.mp3")


if __name__ == "__main__":
    want = sys.argv[1:]
    jobs = [(effect, x) for x in SFX.items() if not want or x[0] in want] + ([(music, 0)] if not want or "music" in want else []) + [(piece, n) for n in PIECES if not want or n in want]
    with ThreadPoolExecutor(3) as pool:
        for r in pool.map(lambda j: j[0](j[1]), jobs):
            print(r, flush=True)
