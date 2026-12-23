"""Звукові ефекти з ElevenLabs. Наявні файли не перегенеровуються: python make_audio.py

Музика (music.mp3) зроблена окремо моделлю eleven_music_v2_5, опис у story.md.
"""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).parent
API = "https://api.elevenlabs.io/v1/"
SFX = {  # назва: (опис, секунди)
    "axe_raise": ("heavy executioner axe being lifted, slow metallic scrape and leather creak, close, dark", 2.0),
    "axe_chain": ("huge axe slams into wooden block and shatters an iron chain, violent metal impact, sparks, debris", 2.0),
    "axe_final": ("single massive executioner axe chop into wood, deep sub bass impact, then abrupt cut to silence", 1.8),
    "chains": ("iron shackles and chains rattling as a prisoner struggles, close", 2.5),
    "crowd": ("large medieval town square crowd at night, low murmur and hostile jeering, distant, no music", 10.0),
    "crowd_roar": ("angry crowd erupts, shouting and roaring, sudden swell", 4.0),
    "bell": ("single deep ominous cathedral bell toll, long decay", 5.0),
    "run": ("barefoot man sprinting on wet cobblestones, fast footsteps, heavy panicked breathing, close", 4.5),
    "bike_start": ("electric sport motorcycle whine spins up and accelerates hard, aggressive, tyre squeal at start", 3.0),
    "bike_ride": ("onboard high speed motorcycle ride through narrow stone street, engine roar, wind", 7.0),
    "bikes_chase": ("several heavy chopper motorcycles roaring in pursuit, passing close, stereo", 5.0),
    "drones": ("swarm of menacing military drones buzzing overhead, low doppler flyby", 4.0),
    "bolts": ("volley of crossbow bolts whistling past and slamming into stone and wood, fast", 2.0),
    "skid": ("motorcycle brakes hard, long tyre skid on cobblestones, stops", 2.0),
    "scanner": ("biometric scanner sweep, cold digital beeps, then harsh access denied buzzer", 3.0),
    "crash": ("motorcycle crashes into metal gate, sliding metal sparks", 2.0),
    "heartbeat": ("slow heavy heartbeat, muffled, tense, isolated", 6.0),
    "screen": ("giant LED wall powers on, electrical hum and glitch, data ticking", 3.0),
    "scroll": ("fast digital text scrolling ticks, then one confirm click", 3.0),
    "drag": ("man in armor dragging a struggling prisoner over stone, chains scraping, grunts", 3.5),
    "whoosh": ("fast cinematic whoosh, dark low air movement, short", 1.0),
    "gasp": ("man wakes with a sharp terrified gasp, close, in silence", 1.5),
    "counter": ("mechanical split-flap counter flips once, heavy metallic click with low boom", 1.5),
}
def post(path, body, dest):
    if dest.exists():
        return f"є     {dest.name}"
    tmp = dest.with_suffix(".part")
    code = subprocess.run(["curl", "-sS", "-m", "400", "-o", str(tmp), "-w", "%{http_code}", "-H", "xi-api-key: proxy", "-H", "Content-Type: application/json",
                           "-d", json.dumps(body), API + path], capture_output=True, text=True).stdout
    if code != "200":
        return f"FAIL  {dest.name} {code} {tmp.read_text(errors='replace')[:300] if tmp.exists() else ''}"
    tmp.replace(dest)
    return f"OK    {dest.name} {dest.stat().st_size}"


jobs = [("sound-generation", dict(text=t, duration_seconds=s, prompt_influence=0.45), HERE / "sfx" / f"{n}.mp3") for n, (t, s) in SFX.items()]
with ThreadPoolExecutor(1) as pool:
    for r in pool.map(lambda j: post(*j), jobs):
        print(r, flush=True)
