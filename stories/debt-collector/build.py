"""Rendered parts + mix -> the film and three Shorts.

python build.py <folder with parts> <out folder> [film|shorts]
"""
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
T = json.loads((HERE / "times.json").read_text())
AT = {n: a for n, a, b in T["seqs"]} | {n + "_end": b for n, a, b in T["seqs"]}
L = T["lines"]
FPS = 30
SHORTS = {  # pieces of the film, in seconds
    "short-1-leg-day": [(0.0, L["s2"][1] + .2), (AT["greg"], AT["greg_end"])],
    "short-2-nobody-audits-the-pan": [(AT["maya"], AT["maya_end"])],
    "short-3-the-last-door": [(L["r7"][0] - .15, AT["ridge_end"]), (AT["sam"], L["p6"][0] - .35), (next(w["s"] for w in json.loads((HERE / "words.json").read_text()) if w["w"].lower().startswith("closes") and w["s"] > L["p7"][0]) - .35, AT["sam_end"])],
}


def run(*a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True)


def film(parts, out):
    files = sorted(parts.glob("[0-9][0-9]_*_[0-9]*[0-9].mp4"))
    lst = out / "parts.txt"
    lst.write_text("".join(f"file '{f}'\n" for f in files))
    n = sum(int(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", str(f)], capture_output=True, text=True).stdout) for f in files)
    print(len(files), "parts", n, "frames =", round(n / FPS, 2), "s; wanted", T["length"])
    assert abs(n / FPS - T["length"]) < .2, "parts are missing"
    run("-f", "concat", "-safe", 0, "-i", lst, "-i", HERE / "out" / "mix.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out / "master.mp4")


def shorts(out):
    for name, pieces in SHORTS.items():
        pieces = [(round(a * FPS) / FPS, round(b * FPS) / FPS) for a, b in pieces]
        f = []
        for i, (a, b) in enumerate(pieces):
            f.append(f"[0:v]trim={a:.4f}:{b:.4f},setpts=PTS-STARTPTS[v{i}];[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={b - a - .12:.4f}:d=0.12[a{i}]")
        total = sum(b - a for a, b in pieces)
        f.append("".join(f"[v{i}][a{i}]" for i in range(len(pieces))) + f"concat=n={len(pieces)}:v=1:a=1[v][c];[c]afade=t=out:st={total - .5:.3f}:d=0.5,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
        run("-i", out / "master.mp4", "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", 19, "-pix_fmt", "yuv420p", "-r", FPS, "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", out / f"{name}.mp4")
        print(name, round(total, 1), "s")


if __name__ == "__main__":
    parts, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    out.mkdir(exist_ok=True, parents=True)
    what = sys.argv[3] if len(sys.argv) > 3 else "all"
    if what in ("all", "film"):
        film(parts, out)
    if what in ("all", "shorts"):
        shorts(out)
