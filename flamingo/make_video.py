#!/usr/bin/env python3
"""«Фламінго» — 10-секундний 3D story short, зібраний кодом.

Запуск (потрібні лише Python 3.9+ і ffmpeg з libass):

    python make_video.py                  # -> out/flamingo.mp4
    python make_video.py --fps 60 --font "Arial Black" --out my.mp4

Що робить:
  1. Бере 4 кадри з src/ (16:9), вирізає з кожного вертикальну смугу 9:16 навколо героя
     і анімує її: плавний наїзд / від'їзд / панораму + легке "дихання" камери.
  2. Склеює кадри з короткими переходами (спалах або розмиття-ривок).
  3. Накладає субтитри по словах: 1-3 слова, поточне слово жовте, ключові — помаранчеві, "pop"-поява.
  4. Кладе голос voice.mp3, нормалізує до ~-14 LUFS.
Усі налаштування — у блоці SHOTS / WORDS нижче: змінюй і перезапускай.
"""
import argparse, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920

# ------------------------------------------------------------------ сценарій
# src: вихідне зображення 1280x720; crop_x: лівий край смуги 405x720 (9:16);
# move: push | pull | pan_left | pan_right | tilt_up; start/end: секунди; trans: перехід НА цей кадр
SHOTS = [
    dict(src="src/01.png", crop_x=250, move="push",      start=0.00, end=2.90, trans=None),
    dict(src="src/02.png", crop_x=437, move="pull",      start=2.90, end=4.83, trans="flash"),
    dict(src="src/03.png", crop_x=380, move="tilt_up",   start=4.83, end=7.07, trans="whip"),
    dict(src="src/04.png", crop_x=300, move="pan_right", start=7.07, end=10.53, trans="flash"),
]

# слова озвучки з таймінгами (секунди, вже для прискореного voice.mp3)
WORDS = [
    ("Він", 0.11, 0.22), ("пофарбував", 0.27, 0.66), ("свій", 0.68, 0.82), ("танк", 0.88, 1.04),
    ("у", 1.07, 1.10), ("рожевий.", 1.18, 1.62), ("Навмисно.", 1.75, 2.33),
    ("Весь", 2.93, 3.12), ("полк", 3.18, 3.40), ("реготав:", 3.45, 3.89), ("«Фламінго!»", 3.91, 4.55),
    ("А", 4.86, 4.87), ("на", 4.88, 4.93), ("світанку", 4.96, 5.32), ("ворожі", 5.37, 5.56),
    ("літаки", 5.59, 5.81), ("шукали", 5.86, 6.08), ("зелені", 6.14, 6.36), ("танки...", 6.41, 7.01),
    ("і", 7.11, 7.12), ("пролетіли", 7.18, 7.51), ("повз", 7.56, 7.73), ("квіткове", 7.74, 8.05),
    ("поле.", 8.11, 8.38), ("Фламінго", 8.66, 8.99), ("сміявся", 9.01, 9.32), ("останнім.", 9.42, 9.92),
]
EMPHASIS = {"рожевий", "фламінго", "квіткове"}
# ---------------------------------------------------------------------------


def run(cmd, cwd=None):
    r = subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if r.returncode:
        sys.stderr.write(r.stderr[-2500:])
        sys.exit("ffmpeg failed")
    return r.stderr


def motion(move, n):
    """Вирази zoompan: zoom, x, y. p = прогрес 0..1 з плавним ease-in-out."""
    p = f"(0.5-0.5*cos(PI*on/{n}))"
    breathe = "+0.006*sin(on/9)"                    # ледь помітне "дихання" ручної камери
    cx, cy = "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    return {
        "push":      (f"1.0+0.18*{p}{breathe}", cx, cy),
        "pull":      (f"1.18-0.16*{p}{breathe}", cx, cy),
        "pan_right": (f"1.15{breathe}", f"(iw-iw/zoom)*{p}", cy),
        "pan_left":  (f"1.15{breathe}", f"(iw-iw/zoom)*(1-{p})", cy),
        "tilt_up":   (f"1.15{breathe}", cx, f"(ih-ih/zoom)*(1-{p})"),
    }[move]


def render_shot(s, i, fps, tmp):
    n = round((s["end"] - s["start"]) * fps)
    z, x, y = motion(s["move"], n)
    vf = [f"crop=405:720:{s['crop_x']}:0",
          f"scale={W * 2}:{H * 2}:flags=lanczos",      # запас роздільності -> zoompan без тремтіння
          f"zoompan=z='{z}':x='{x}':y='{y}':d={n}:s={W}x{H}:fps={fps}",
          "eq=saturation=1.08:contrast=1.04",
          "vignette=PI/5"]
    tr = s["trans"]
    if tr == "flash":     # білий спалах на перших 5 кадрах
        vf.append(f"fade=in:st=0:d={5 / fps:.3f}:color=white")
    elif tr == "whip":    # розмиття-ривок, що спадає за 6 кадрів
        vf.append("gblur=sigma=40:steps=2:enable='lt(n,3)',gblur=sigma=14:enable='between(n,3,5)'")
    out = os.path.join(tmp, f"{i:02d}.mp4")
    run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-loop", "1", "-i", os.path.join(HERE, s["src"]),
         "-vf", ",".join(vf), "-frames:v", str(n), "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-pix_fmt", "yuv420p", "-r", str(fps), out])
    return out


def norm(w):
    return re.sub(r"[^\w']", "", w.lower())


def ass_t(t):
    cs = round(max(t, 0) * 100)
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def shot_of(t):
    return next(i for i, s in enumerate(SHOTS) if t < s["end"] or i == len(SHOTS) - 1)


def captions(font, total):
    # групи по 1-3 слова; нова група після розділового знака або на межі кадру
    groups, cur = [], []
    for i, (w, s, e) in enumerate(WORDS):
        if cur and (len(cur) == 3 or re.search(r"[.,:!?»…]$", WORDS[cur[-1]][0])
                    or shot_of(s) != shot_of(WORDS[cur[-1]][1])
                    or sum(len(WORDS[k][0]) + 1 for k in cur) + len(w) > 16):
            groups.append(cur)
            cur = []
        cur.append(i)
    groups.append(cur)

    ev = []
    for gi, g in enumerate(groups):
        g_end = WORDS[groups[gi + 1][0]][1] if gi + 1 < len(groups) else total
        for k, wi in enumerate(g):
            s = 0.0 if gi == 0 and k == 0 else WORDS[wi][1]
            e = WORDS[g[k + 1]][1] if k + 1 < len(g) else g_end
            parts = []
            for j in g:
                txt = WORDS[j][0].upper()
                if j == wi:
                    parts.append("{\\c&H00E5FF&}" + txt + "{\\r}")        # поточне слово: жовте
                elif norm(WORDS[j][0]) in EMPHASIS:
                    parts.append("{\\c&H4FC3FF&}" + txt + "{\\r}")        # ключове: помаранчеве
                else:
                    parts.append(txt)
            pop = "{\\fscx70\\fscy70\\t(0,90,\\fscx108\\fscy108)\\t(90,160,\\fscx100\\fscy100)}" if k == 0 else ""
            ev.append(f"Dialogue: 0,{ass_t(s)},{ass_t(e)},Cap,,0,0,0,,{{\\an5\\pos(540,1290)}}{pop}{' '.join(parts)}")
    return f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{font},92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,1,0,1,9,4,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--font", default="Inter Black", help="встановлений шрифт з кирилицею")
    ap.add_argument("--voice", default=os.path.join(HERE, "voice.mp3"))
    ap.add_argument("--out", default=os.path.join(HERE, "out", "flamingo.mp4"))
    a = ap.parse_args()
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    total = SHOTS[-1]["end"]

    with tempfile.TemporaryDirectory() as tmp:
        segs = []
        for i, s in enumerate(SHOTS):
            print(f"кадр {i + 1}/{len(SHOTS)}: {s['move']}, {s['end'] - s['start']:.2f} с")
            segs.append(render_shot(s, i, a.fps, tmp))
        with open(os.path.join(tmp, "list.txt"), "w") as f:
            f.writelines(f"file '{p}'\n" for p in segs)
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "list.txt",
             "-c", "copy", "picture.mp4"], cwd=tmp)
        with open(os.path.join(tmp, "cap.ass"), "w", encoding="utf-8") as f:
            f.write(captions(a.font, total))
        print("звук, субтитри, фінальне кодування...")
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", "picture.mp4", "-i", os.path.abspath(a.voice),
             "-filter_complex",
             f"[0:v]subtitles=cap.ass[v];[1:a]aresample=48000,loudnorm=I=-14:TP=-1.5:LRA=11,apad,atrim=0:{total}[a]",
             "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
             "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
             "-t", f"{total}", os.path.abspath(a.out)], cwd=tmp)
    print(f"готово: {a.out}  ({total:.1f} с, {W}x{H}, {a.fps} fps)")


if __name__ == "__main__":
    main()
