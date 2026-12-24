"""Звукові ефекти з ElevenLabs. Наявні файли не перегенеровуються: python make_audio.py

whoosh і heartbeat узято з «Дрібного шрифту». Музика (music.mp3) зроблена окремо моделлю eleven_music_v2_5, опис у story.md.
"""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).parent
SFX = {  # назва: (опис, секунди)
    "crowd": ("packed wooden theatre audience in 1600, low murmur, coughs, shuffling feet, distant, no music", 9.0),
    "gasp": ("whole theatre audience gasps in shock at once, then dead silence", 2.2),
    "angry": ("furious theatre crowd booing and shouting, stamping on wood, hostile swell", 5.0),
    "splat": ("ripe apple thrown hard, splats on wood right next to the microphone", 0.8),
    "stool": ("wooden stool hurled across a stage, crashes and breaks", 1.6),
    "papers": ("large burst of paper sheets flying and fluttering past, close", 3.0),
    "trapdoor": ("heavy wooden trapdoor bangs open, body drops through, hollow thud below", 1.8),
    "run": ("man sprinting on hollow wooden boards, fast heavy footsteps, close", 4.0),
    "mob": ("angry mob running and stomping through a wooden building, shouting, chase", 5.0),
    "ladder": ("frantic scramble up a wooden ladder, creaking rungs", 1.8),
    "rope": ("person swings on a thick rope across a hall, rope creak and rush of air", 2.0),
    "knock": ("two slow hard knocks of bone on thick glass, extremely close", 1.4),
    "crack": ("thick glass pane cracks, sharp snap then spreading spiderweb crackle", 1.8),
    "curtain": ("heavy velvet curtain swept aside very close, fabric rush", 1.2),
    "quill": ("quill pen writing on parchment, dry intimate scratching, silent room", 5.0),
    "strike": ("two violent quill pen strokes crossing out a word on parchment", 1.0),
    "snuff": ("candle lantern snuffed out, soft flame puff and tiny metal click", 0.8),
    "growl": ("enormous bear low growl and breathing, very close behind, deep sub bass", 3.0),
    "roar": ("enormous bear roar, terrifying, wooden hall reverb", 2.6),
    "beast": ("huge bear galloping on wooden stage, boards cracking, snarls, close pursuit", 3.6),
    "creak": ("empty old wooden theatre at night, sparse creaks, faint wind, near silence", 8.0),
    "dot": ("single deep cinematic low boom, dry, very short, ends in silence", 1.4),
}


def make(job):
    name, (text, sec) = job
    dest = HERE / "sfx" / f"{name}.mp3"
    if dest.exists():
        return f"є     {name}"
    tmp = dest.with_suffix(".part")
    code = subprocess.run(["curl", "-sS", "-m", "200", "-o", str(tmp), "-w", "%{http_code}", "-H", "xi-api-key: proxy", "-H", "Content-Type: application/json",
                           "-d", json.dumps(dict(text=text, duration_seconds=sec, prompt_influence=0.45)), "https://api.elevenlabs.io/v1/sound-generation"], capture_output=True, text=True).stdout
    if code != "200":
        return f"FAIL  {name} {code} {tmp.read_text(errors='replace')[:300] if tmp.exists() else ''}"
    tmp.replace(dest)
    return f"OK    {name} {dest.stat().st_size}"


with ThreadPoolExecutor(2) as pool:
    for r in pool.map(make, SFX.items()):
        print(r, flush=True)
