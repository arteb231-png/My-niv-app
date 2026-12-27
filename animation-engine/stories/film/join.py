"""The whole film: the three parts one after another, a poster of the next part between them.

    python stories/film/join.py   ->  stories/film/out/moy-dim-film.mp4

The pictures of the parts are copied without a new encoding and the voice keeps its own timing. A poster stays 1.33 s: it slides in over the last
frame of the part before it and slides out to the first frame of the next part. Its sounds come from the same files as in the parts.
"""
import importlib.util
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

here = Path(__file__).resolve().parent
stories = here.parent
sys.path[:0] = [str(here.parents[1])]
spec = importlib.util.spec_from_file_location("mix3", stories / "treiler3" / "mix.py")
mix = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mix)
SR, ff = mix.SR, mix.ffmpeg()
W, H, FPS = 1080, 1920, 30
PARTS = ("treiler", "treiler2", "treiler3")
CARDS = ("cover-2-zamky", "cover-3-final")
SLIDE, CARD = 6, 40  # frames: one slide, the whole card with both slides
BEAT = 60 / 116  # of the music
SOUNDS = (
    [("whoosh", 0.0, -13, {}), ("thud", 0.17, -11, {}), ("lock", 0.42, -12, {}), ("whoosh", 1.1, -14, {})],
    [("whoosh", 0.0, -13, {}), ("thud", 0.17, -11, {}), ("quill", 0.38, -14, dict(cut=0.65, fade=(0.02, 0.15))), ("whoosh", 1.1, -14, {})],
)


def frame(film, last):
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", str(film)], capture_output=True, text=True).stdout)
    raw = subprocess.run([ff, "-v", "error", "-i", str(film), "-vf", f"select=eq(n\\,{n - 1 if last else 0}),scale=in_color_matrix=bt709,format=bgr24", "-frames:v", "1", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "u1").reshape(H, W, 3).astype(np.float32)


def slide(a, b, u):
    """b pushes a to the left; u is the way done."""
    x = int(round(u * W))
    return np.concatenate((a[:, x:], b[:, :x]), 1)


def card(before, poster, after, dst):
    p = subprocess.Popen([ff, "-v", "error", "-y", "-f", "rawvideo", "-pixel_format", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-threads", "2", "-crf", "16",
                          "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-video_track_timescale", "15360", str(dst)], stdin=subprocess.PIPE)
    way = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    for f in range(CARD):
        s = 1 + 0.06 * f / CARD  # a slow step towards the poster
        M = np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * H * 0.42]])
        now = cv2.warpAffine(poster, M, (W, H), flags=cv2.INTER_CUBIC)
        a, b, f0 = (before, now, f) if f < CARD / 2 else (now, after, f - (CARD - SLIDE))
        if 0 <= f0 < SLIDE:
            now = np.mean([slide(a, b, way((f0 + 0.5 + q) / SLIDE)) for q in np.linspace(-0.25, 0.25, 12)], 0)
        elif f0 < 0 and f >= CARD / 2:
            now = a
        p.stdin.write(now.clip(0, 255).round().astype("u1").tobytes())
    p.stdin.close()
    if p.wait():
        sys.exit("encode failed")


def between(sounds):
    n = CARD * SR // FPS
    out = np.zeros((n, 2))
    for name, at, level, options in sounds:
        mix.add(out, mix.effect(name, level, **options), at, 1.0)
    # The end of a bar of the same music leads to its first beat, with which the next part begins.
    end = int(17 * 4 * BEAT * SR)
    music = mix.band(mix.load(stories / "treiler3/sound/music.mp3")[end - n : end], 50)
    music *= mix.db(-25) / np.sqrt(np.mean(music**2))
    music[: n // 4] *= np.linspace(0, 1, n // 4)[:, None]
    out += music
    e = SR // 100
    out[-e:] *= np.linspace(1, 0.0, e)[:, None]
    return out


def main():
    out, tmp = here / "out", here / ".cache"
    out.mkdir(exist_ok=True)
    tmp.mkdir(exist_ok=True)
    films = [stories / p / "out" / "picture1080.mp4" for p in PARTS]
    sound, clips = [], []
    for i, p in enumerate(PARTS):
        sound.append(mix.load(stories / p / "out" / "mix.wav"))
        clips.append(films[i])
        if i < 2:
            dst = tmp / f"card{i + 1}.mp4"
            poster = cv2.imread(str(stories / "covers/out" / f"{CARDS[i]}.jpg")).astype(np.float32)
            card(frame(films[i], True), poster, frame(films[i + 1], False), dst)
            clips.append(dst)
            sound.append(between(SOUNDS[i]))
    (tmp / "list.txt").write_text("".join(f"file '{c}'\n" for c in clips))
    x = np.concatenate(sound)
    print("sound", len(x) / SR, [round(len(s) / SR, 4) for s in sound])
    print("loudness", mix.loudness(x, out / "mix.wav"))
    film = out / "moy-dim-film.mp4"
    subprocess.run([ff, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(tmp / "list.txt"), "-i", str(out / "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(film)], check=True)
    print(film)


main()
