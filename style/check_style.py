#!/usr/bin/env python3
"""Check a rendered film against style/STYLE.md.

Runs the same every-frame analysis that was used on the reference shorts
(analysis/analyze.py + analysis/cuts2.py), measures the audio with ffmpeg,
and prints PASS / WARN / FAIL for each measurable rule plus the offending shots.

usage: python3 style/check_style.py FILM.mp4 [--demo] [--void] [--json out.json]
"""
import argparse, csv, json, os, re, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hard_cuts import hard_cuts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASS, WARN, FAIL = "PASS", "WARN", "FAIL"
results = []

def rule(section, name, level, ok, value, target):
    status = PASS if ok else level
    results.append(dict(section=section, rule=name, status=status, value=value, target=target))

def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "stream=codec_type,width,height,r_frame_rate:format=duration",
                          "-of", "json", path], capture_output=True, text=True, check=True).stdout
    return json.loads(out)

def audio_stats(path):
    r = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    summ = r[r.rfind("Summary:"):] if "Summary:" in r else ""
    def grab(key):
        m = re.search(key + r":\s+(-?[\d.]+|-inf)", summ)
        return float(m.group(1)) if m and m.group(1) != "-inf" else None
    s = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "silencedetect=n=-35dB:d=0.25",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    sil = [(float(a), float(b)) for a, b in re.findall(r"silence_end: ([\d.]+) \| silence_duration: ([\d.]+)", s)]
    return dict(I=grab("I"), LRA=grab("LRA"), peak=grab("Peak"), silences=sil)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("film")
    ap.add_argument("--demo", action="store_true", help="short demo: skip duration/shot-count rules")
    ap.add_argument("--void", action="store_true", help="film with space/void backgrounds (STYLE §4.1): relaxed dark limits, WARN only")
    ap.add_argument("--night", action="store_true", help="whole film is a night film (STYLE §13): detail limits become WARN")
    ap.add_argument("--json")
    a = ap.parse_args()
    film = os.path.abspath(a.film)
    name = os.path.splitext(os.path.basename(film))[0]
    tmp = tempfile.mkdtemp(prefix="stylecheck_")
    os.makedirs(os.path.join(tmp, "shots"), exist_ok=True)
    print(f"Аналіз кожного кадру: {film}", file=sys.stderr)
    subprocess.run([sys.executable, os.path.join(ROOT, "analysis/analyze.py"), tmp, film], check=True,
                   stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, os.path.join(ROOT, "analysis/cuts2.py"), tmp, film], check=True,
                   stdout=subprocess.DEVNULL)
    rows = list(csv.DictReader(open(os.path.join(tmp, f"{name}.csv"))))
    shots = json.load(open(os.path.join(tmp, f"{name}_shots2.json")))["shots"]
    F = lambda k: np.array([float(r[k]) for r in rows])

    # 1. Format
    info = probe(film)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in info["streams"])
    w, h = v["width"], v["height"]
    num, den = map(int, v["r_frame_rate"].split("/"))
    fps = num / den
    dur = float(info["format"]["duration"])
    rule("1 Формат", "Кадр 9:16", FAIL, abs(w / h - 9 / 16) < 0.01, f"{w}×{h}", "9:16")
    rule("1 Формат", "Роздільність 1080×1920", WARN, (w, h) == (1080, 1920), f"{w}×{h}", "1080×1920 (720×1280 — чернетка)")
    rule("1 Формат", "30 fps", FAIL, abs(fps - 30) < 0.01, f"{fps:.2f}", "30")
    if not a.demo:
        rule("1 Формат", "Тривалість", WARN, 55 <= dur <= 66, f"{dur:.1f} с", "55–66 с")

    # 4. Light & tone
    L = F("luma")
    crush, clip = F("crush").mean() * 100, F("clip").mean() * 100
    if a.void:  # space / void film: black is the background (calibrated on original S6)
        checks4 = [
            ("Середня яскравість L* (порожнеча)", WARN, L.mean(), 20, 52),
            ("Контраст σL*", WARN, F("contrast").mean(), 15, 27),
            ("Світла p95 L*", WARN, F("p95").mean(), 62, 90),
            ("Провалені пікселі % (порожнеча)", WARN, crush, 0.2, 35),
            ("Вибиті пікселі %", WARN, clip, 0.8, 3),
            ("Насиченість", WARN, F("sat").mean(), 0.25, 0.60),
        ]
    else:
        checks4 = [
            ("Середня яскравість L*", FAIL, L.mean(), 30, 52),
            ("Контраст σL*", WARN, F("contrast").mean(), 15, 25),
            ("Тіні p5 L*", FAIL, F("p05").mean(), 10, 100),
            ("Світла p95 L*", WARN, F("p95").mean(), 62, 90),
            ("Провалені пікселі %", FAIL, crush, 0, 3),
            ("Є справжній чорний % (чорна точка не піднята)", WARN, crush, 0.2, 100),
            ("Вибиті пікселі %", FAIL, clip, 0, 2.5),
            ("Блики % (вибитих ≥ 0.9)", WARN, clip, 0.9, 100),
            ("Блики — мінімум (р15: мінімум п'ятірки 0.96 → FAIL < 0.95)", FAIL, clip, 0.95, 100),
            ("Блики — ціль (р9)", WARN, clip, 1.1, 100),
            ("Насиченість", WARN, F("sat").mean(), 0.25, 0.60),
        ]
    for n, lvl, val, lo, hi in checks4:
        rule("4 Світло", n, lvl, lo <= val <= hi, round(float(val), 2), f"{lo}–{hi}")
    dark = [(round(int(r["frame"]) / fps, 2)) for r in rows if float(r["p05"]) < 4 and float(r["crush"]) > 0.15]
    if not a.void:
        rule("4 Світло", "Кадри з великими чорними плямами", WARN, len(dark) < 4 * fps,
             f"{len(dark)} кадрів" + (f", від {dark[0]} с" if dark else ""), "< 4 с сумарно")

    # 3 / 13. World detail — the «cheap look» guard (STYLE §13)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from detail_metrics import measure
    dm = measure(film)
    lv = WARN if (a.night or a.void) else FAIL
    worst = ", ".join(f"{t} с ({f} %)" for t, f in dm["worst"][:4])
    rule("13 Деталізація", "Щільність деталей (контури) %", lv, dm["edge"] >= 23, round(dm["edge"], 2), "≥ 23 (р15: мінімум п'ятірки 23.2)")
    rule("13 Деталізація", "Щільність деталей — норма", WARN, dm["edge"] >= 27, round(dm["edge"], 2), "≥ 27 (р12: «Пірат без моря» 28.0)")
    rule("13 Деталізація", "Порожні світлі площі %", lv, dm["flat"] <= 22, round(dm["flat"], 1), "≤ 22 (р8; оригінали 9–29)")
    rule("13 Деталізація", "Порожні площі — норма", WARN, dm["flat"] <= 14, round(dm["flat"], 1), "≤ 14 (р8: «Серце» 14.0)")
    rule("13 Деталізація", "Порожні кадри (> 45 % пустоти)", lv, dm["empty_s"] <= 2, f"{dm['empty_s']:.1f} с; найгірші: {worst}", "≤ 2 с (р15: 4 з 5 фільмів ≤ 1.5)")
    rule("13 Деталізація", "Порожні кадри — ціль", WARN, dm["empty_s"] <= 1, f"{dm['empty_s']:.1f} с", "≤ 1 с (р8: «Серце» 0.5)")

    # 5. Camera
    m = np.hypot(F("tx"), F("ty"))
    z = np.abs(F("zoom") - 1)
    moving = (m > 0.5) | (z > 0.002)
    starts = {s["start"] for s in shots}
    runs, run, run_start = [], 0, 0
    for k, mv in enumerate(moving):
        if k in starts or mv:
            if run > 36:
                runs.append((run_start, run))
            run = 0
        if not mv and k not in starts:
            if run == 0:
                run_start = k
            run += 1
    if run > 36:
        runs.append((run_start, run))
    rule("5 Камера", "Рух камери у ≥90 % кадрів", FAIL, moving.mean() >= 0.90, f"{moving.mean() * 100:.1f} %", "≥ 90 % (р15: п'ятірка 94.5–98.6)")
    rule("5 Камера", "Камера не стоїть > 36 кадрів (1.2 с)", FAIL, not runs,
         ", ".join(f"{s / fps:.2f} с ({n} к)" for s, n in runs) or "немає", "0 таких місць")

    # 6. Editing
    d = np.array([s["dur"] for s in shots])
    long_ = [s for s in shots if s["dur"] > 4]
    hero_ok = len(long_) <= 2 and all(s["dur"] <= 11 for s in long_)
    rule("6 Монтаж", "Медіана плану", WARN, 1.0 <= np.median(d) <= 2.0, f"{np.median(d):.2f} с", "1.0–2.0 с")
    rule("6 Монтаж", "Плани > 4 с (дозволено 2, кожен ≤ 11 с)", FAIL, hero_ok,
         ", ".join(f"#{s['shot']} {s['t0']} с — {s['dur']} с" for s in long_) or "немає", "≤ 2, кожен ≤ 11 с")
    if not a.demo:
        per60 = len(shots) / dur * 60
        # originals (6 shorts) measure 30–38 here; our over-cut films 42–46 (STYLE §6, rev. 4)
        rule("6 Монтаж", "Планів на 60 с", WARN, 28 <= per60 <= 40, f"{per60:.1f}", "28–40")

        # [rev. 6] living camera: motion must come from the camera inside a take, not from cutting (STYLE §5.6)
        hc = hard_cuts(film, fps)
        rule("5.6 Жива камера", "Жорстких склейок на 60 с", FAIL, hc["per60"] <= 10, f"{hc['per60']:.1f} ({len(hc['cuts'])})", "≤ 10 (р15: максимум п'ятірки 9.5; ціль ≤ 8)")
        rule("5.6 Жива камера", "Жорстких склейок — ціль", WARN, hc["per60"] <= 8, f"{hc['per60']:.1f}", "≤ 8 (р8: «Серце» 7.4)")
        rule("5.6 Жива камера", "Медіана дубля (між склейками)", FAIL, hc["median_take"] >= 5.0, f"{hc['median_take']:.2f} с", "≥ 5.0 с (р15: мінімум п'ятірки 5.02)")
        rule("5.6 Жива камера", "Медіана дубля — ціль", WARN, hc["median_take"] >= 6.0, f"{hc['median_take']:.2f} с", "≥ 6.0 с (р12: «Пірат без моря» 7.02)")

    # [р8] глибина різкості й крен: 4 з 5 останніх фільмів мали різкий фон (DOF 12.6, 9.8, 7.4, 11.0), «Серце» — крен лише 31 %
    fm_csv = os.path.join(tmp, "fm.csv")
    subprocess.run([sys.executable, os.path.join(ROOT, "analysis/originals3/frame_metrics.py"), film, fm_csv], check=True, stdout=subprocess.DEVNULL)
    fm = list(csv.DictReader(open(fm_csv)))
    G = lambda k: np.array([float(r[k]) for r in fm])
    dof = float(np.median(G("sharpC") / (G("sharpE") + 1)))
    rollp = float((np.abs(G("rot")) > 0.05).mean() * 100)
    rule("5 Камера", "Глибина різкості — мінімум", FAIL, dof >= 2.5, f"{dof:.2f}", "≥ 2.5 FAIL (р15: п'ятірка 2.66–3.55, усі нижче норми 4)")
    rule("5 Камера", "Глибина різкості (центр/краї, медіана)", FAIL, dof <= 9, f"{dof:.2f}", "≤ 9 FAIL (р8: повтор 4 з 5 фільмів)")
    rule("5 Камера", "Глибина різкості — норма", WARN, 4 <= dof <= 7, f"{dof:.2f}", "4–7 («Ще 5 хвилин» 5.2)")
    rule("5 Камера", "Кадри з креном %", FAIL, rollp >= 45, f"{rollp:.1f}", "≥ 45 FAIL (р15: мінімум п'ятірки 49)")
    rule("5 Камера", "Кадри з креном — норма", WARN, 40 <= rollp <= 65, f"{rollp:.1f}", "40–65 («Ще 5 хвилин» 60)")

    # 9. Sound
    if not has_audio:
        rule("9 Звук", "Аудіодоріжка", FAIL, False, "немає", "є")
    else:
        au = audio_stats(film)
        rule("9 Звук", "Гучність LUFS", FAIL, au["I"] is not None and -16 <= au["I"] <= -12, au["I"], "−14 ± 2")
        rule("9 Звук", "LRA", WARN, au["LRA"] is not None and 1.5 <= au["LRA"] <= 4, au["LRA"], "1.5–4 LU")
        rule("9 Звук", "True peak", FAIL, au["peak"] is not None and au["peak"] <= -0.5, au["peak"], "≤ −0.5 dBFS")
        rule("9 Звук", "Паузи > 0.25 с", WARN, not au["silences"],
             ", ".join(f"{e - dd:.2f} с ({dd:.2f})" for e, dd in au["silences"][:8]) or "немає", "жодної")

    # Report
    icon = {PASS: "✅", WARN: "⚠️", FAIL: "❌"}
    print(f"\nПеревірка стилю: {os.path.basename(film)}  ({len(rows)} кадрів, {len(shots)} планів, {dur:.1f} с)\n")
    sec = None
    for r in results:
        if r["section"] != sec:
            sec = r["section"]; print(f"— {sec}")
        print(f"  {icon[r['status']]} {r['status']:4}  {r['rule']}: {r['value']}   (норма: {r['target']})")
    n_fail = sum(r["status"] == FAIL for r in results)
    n_warn = sum(r["status"] == WARN for r in results)
    print(f"\nПідсумок: {n_fail} FAIL, {n_warn} WARN, {len(results) - n_fail - n_warn} PASS")
    print("Нагадування: персонажів, тіні, лінії й субтитри перевірте за чеклистом у STYLE.md §10.2.")
    if a.json:
        json.dump(dict(film=film, frames=len(rows), shots=shots, results=results), open(a.json, "w"),
                  indent=1, ensure_ascii=False, default=float)
    sys.exit(1 if n_fail else 0)

if __name__ == "__main__":
    main()
