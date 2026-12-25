"""Use geometric masks for correspondence, graded pixels for light and rig contacts for slip."""

import json

import cv2 as cv
import numpy as np
from scipy.spatial import cKDTree

from .. import shorts
from ..camera import metrics, project
from ..core import V, rot
from ..kit import inside
from ..review import decode


def _report(group, name, ok, details):
    print(f"{group:7} {name:16} {'PASS' if ok else 'FAIL'}  {details}")
    return bool(ok)


def _head(renderer, spec):
    y, x = np.where(renderer._head_mask(spec))
    w, h = (int(np.ptp(x) + 1), int(np.ptp(y) + 1)) if len(y) else (0, 0)
    ratio = w / max(h, 1)
    lo, hi = spec.band
    ok = _report("head", spec.name, lo <= ratio <= hi, f"{w}/{h} = {ratio:.4f}, target {lo}-{hi}")
    return dict(width=w, height=h, ratio=ratio, band=spec.band, passed=ok)


def _pairs(frame, mask, idx):
    face = mask[:, :, 0] == idx
    rim = np.argwhere(face & (mask[:, :, 1] > 0))
    inner = np.argwhere(face & (mask[:, :, 2] > 0))
    if not len(rim) or not len(inner):
        return []
    width = np.ptp(np.where(face)[1]) + 1
    dist, near = cKDTree(inner).query(rim, k=17, distance_upper_bound=0.15 * width)
    keep = np.isfinite(dist[:, -1])
    if not keep.any():
        return []

    def y(coords):
        rgb = frame[coords[..., 0], coords[..., 1], ::-1] / 255.0
        return np.where(rgb < 0.081, rgb / 4.5, ((rgb + 0.099) / 1.099) ** (1 / 0.45)) @ [
            0.2126,
            0.7152,
            0.0722,
        ]

    return np.column_stack((y(rim[keep]), np.median(y(inner[near[keep]]), axis=1)))


def _rim(renderer, frames, cap, seen):
    scene = renderer.scene
    values = {s.name: [] for s in scene.cast}
    # A headscarf frames the whole face, so its skin has no lit outer edge to measure.
    covered = {s.name for s in scene.cast if s.has("headscarf")}
    for f in frames[::6]:
        frame = renderer.draw(f, still=True)
        if cap is not None:
            cap.set(cv.CAP_PROP_POS_FRAMES, f - frames.start)
            ok, frame = cap.read()
            if not ok:
                raise ValueError(f"Missing video frame {f}")
            frame = cv.resize(frame, (renderer.w, renderer.h), interpolation=cv.INTER_AREA)
        small = cv.cvtColor(cv.resize(frame, (54, 96), interpolation=cv.INTER_AREA), cv.COLOR_BGR2GRAY)
        small[int(0.58 * 96) : int(0.79 * 96)] = 0  # captions change all the time, the picture must change too
        seen.append(small.tobytes())
        mask = renderer._mask()
        mask[int(0.58 * renderer.h) : int(0.79 * renderer.h)] = 0
        for idx, name in enumerate(values, 1):
            values[name].extend(_pairs(frame, mask, idx))
    results = {}
    for name, pairs in values.items():
        edge = inside = gain = 0.0
        if not pairs and name in covered:
            _report("rim", name, True, "skipped: the headscarf covers the edge of the face")
            results[name] = dict(samples=0, skipped=True, passed=True)
            continue
        if pairs:
            a, b = np.array(pairs).T
            edge, inside = np.median(a), np.median(b)
            gain = 100 * np.median(a / np.maximum(b, 1e-6) - 1)
        ok = _report(
            "rim",
            name,
            len(pairs) > 0 and gain >= 20,
            f"Y {edge:.3f} vs {inside:.3f}, paired {gain:+.1f}% ({len(pairs)} px)",
        )
        results[name] = dict(rim_y=edge, cheek_y=inside, gain_pct=gain, samples=len(pairs), passed=ok)
    return results


def _screen(points, vp):
    clip = np.asarray(points) @ vp[:, :3].T + vp[:, 3]
    return clip[:, :2] / np.maximum(0.001, clip[:, 3:]) * [540, 960]


def _contacts(scene, shot, frames):
    fixed = {}
    rows = []
    for f in frames:
        t = f / scene.fps
        eye, B, _, vp, _ = project(shot.spline(t))
        m = scene.geometry(t, eye, shot)
        for actor, side, plant, heel, toe in m.contacts:
            key = (actor, side, plant)
            if key not in fixed or f > fixed[key][0] + 1:
                fixed[key] = (f, np.array([heel, toe], float))
            prev, ref = fixed[key]
            fixed[key] = (f, ref)
            coords = _screen(ref, vp)
            if np.any((ref - eye) @ (-B[:, 2]) < 0.06) or np.all(np.any(abs(coords) > [600, 1060], axis=1)):
                continue
            actual = np.array([heel, toe], "f4").astype(float)
            screen = _screen(actual, vp)
            errors = np.linalg.norm(screen - coords, axis=1)
            rows.append(
                dict(
                    frame=f,
                    actor=actor,
                    side=side,
                    plant=int(plant),
                    held=prev == f - 1,
                    world=actual.tolist(),
                    screen=screen.tolist(),
                    heel_px=errors[0],
                    toe_px=errors[1],
                )
            )
    return rows


def _reach(solid):
    _, o, yaw, w, d, h = solid
    return o, rot(yaw), w, d, h


def clashes(solids, slack=0.06):
    """Pairs of furniture footprints that run into each other."""
    found = []
    for i, a in enumerate(solids):
        for b in solids[i + 1 :]:
            (p, A, aw, ad, ah), (q, B, bw, bd, bh) = _reach(a), _reach(b)
            if b[0].startswith(a[0]):  # parts of one chair or sofa
                continue
            if min(p[1] + ah, q[1] + bh) - max(p[1], q[1]) < 0.03:
                continue
            depth = min(
                abs(A[:, 0] @ axis) * aw + abs(A[:, 2] @ axis) * ad + abs(B[:, 0] @ axis) * bw + abs(B[:, 2] @ axis) * bd - abs((q - p) @ axis)
                for axis in (A[:, 0], A[:, 2], B[:, 0], B[:, 2])
            )
            if depth > slack:
                found.append((a[0], b[0], round(float(depth), 2), tuple(np.round((p + q) / 2, 1).tolist())))
    return found


def blocked(m, solids, slack=0.05):
    """Characters of one frame whose feet or body are inside furniture: (name, object, depth)."""
    found = []
    for name, hip, head, feet in m.bodies:
        for s in solids:
            o, _, w, d, h = _reach(s)
            deep = 0.0
            for heel, toe in feet:
                p = (heel + toe) / 2
                if o[1] - 0.05 < p[1] < o[1] + h - 0.12:
                    deep = max(deep, inside(s, p))
            standing = hip[1] - min(p[1] for pair in feet for p in pair) > 1.15
            for p in tuple(hip + (head - hip) * u for u in (0.0, 0.13, 0.26, 0.38, 0.5)) + ((hip - V(0, 0.3, 0),) if standing else ()):
                if o[1] < p[1] < o[1] + h - 0.02:
                    deep = max(deep, inside(s, p))
            if deep > slack:
                found.append((name, s[0], round(float(deep), 2)))
    return found


def _solid(renderer, frames):
    """Nobody may stand in or walk through furniture, walls and trees."""
    scene, worst, hits = renderer.scene, {}, 0
    fixed = getattr(renderer, "solids", [])
    for f in frames[::3]:
        t = f / scene.fps
        shot = scene.shot(f)
        m = scene.geometry(t, project(shot.spline(t))[0], shot)
        for name, thing, depth in blocked(m, fixed + m.solids):
            hits += 1
            if depth > worst.get((name, thing), (0,))[0]:
                worst[name, thing] = depth, round(t, 2)
    detail = "; ".join(f"{n} in {o} {d} at {t} s" for (n, o), (d, t) in sorted(worst.items(), key=lambda x: -x[1][0])[:4])
    ok = _report("solid", "whole film", not worst, detail or f"{len(fixed)} objects, nobody inside")
    return dict(hits=hits, worst=[dict(who=n, object=o, depth=d, time=t) for (n, o), (d, t) in worst.items()], passed=ok)


def _save(path, data):
    path.write_text(json.dumps(data, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def _film(scene, script, words, seen):
    """The rules of shorts.py on the finished film: length, the answer at the end, something new in the picture."""
    low, high = shorts.LENGTH
    ok = [_report("film", "length", low <= scene.length <= high, f"{scene.length:.1f} s, must be {low:g}-{high:g} s")]
    held, start = shorts.still(seen, 6 / scene.fps)
    ok.append(_report("film", "changes", held <= shorts.CHANGE, f"longest look at the same picture {held:.1f} s at {start:.1f} s, limit {shorts.CHANGE:g} s"))
    answer = {str(p.get("id", i)) for i, p in enumerate(script["phrases"]) if p.get("beat") == "payoff"}
    starts = [w["s"] for w in words if str(w.get("line")) in answer]
    left = scene.length - (min(starts) - scene.audio_start) if starts else None
    ok.append(_report("film", "answer", left is not None and left <= shorts.ANSWER + 0.05, "no payoff line in words.json" if left is None else f"{left:.1f} s before the end, limit {shorts.ANSWER:g} s"))
    return dict(length=scene.length, longest_still=held, still_at=start, answer_before_end=left, passed=all(ok))


def check(renderer, dest, video=None, script=None, words=()):
    scene = renderer.scene
    frames = scene.frames()
    data = {}
    cap = None
    if video:
        data["audio"] = decode(video)
        cap = cv.VideoCapture(str(video))
    try:
        if cap is not None:
            count = round(cap.get(cv.CAP_PROP_FRAME_COUNT))
            if cap.get(cv.CAP_PROP_FPS) != scene.fps:
                raise ValueError("Video must have the scene frame rate")
            if count != len(frames):
                matches = [scene.frames(s.name) for s in scene.shots if len(scene.frames(s.name)) == count]
                if len(matches) != 1:
                    raise ValueError("Expected the whole movie or a uniquely sized shot")
                frames = matches[0]
        data["head"] = {s.name: _head(renderer, s) for s in scene.cast}
        seen = []
        data["rim"] = _rim(renderer, frames, cap, seen)
    finally:
        if cap is not None:
            cap.release()
    data["camera"] = {}
    rows = []
    for shot in scene.shots:
        times = scene.frames(shot.name)
        if times.start not in frames:
            continue
        v = metrics(shot, np.array(times) / scene.fps)
        jerk, angle = v["isolated_jerk_pct"], v["isolated_rotation_deg"]
        v["passed"] = _report(
            "camera",
            shot.name,
            jerk < 5 and angle < 0.1,
            f"v {v['speed']:.2f} a {v['acceleration']:.2f} jerk {v['jerk']:.2f} rotation {v['rotation_step_degrees']:.3f} deg/frame, isolated {jerk:.3f}% / {angle:.4f} deg",
        )
        data["camera"][shot.name] = v
        rows.extend(_contacts(scene, shot, times))
    peak = max((max(x["heel_px"], x["toe_px"]) for x in rows), default=0.0)
    held = sum(x["held"] for x in rows)
    ok = _report(
        "feet",
        "1080x1920",
        peak < 2 and (held > 0 or not scene.cast),
        f"{len(rows)} samples, {held} held, max {peak:.6f} px",
    )
    data["feet"] = dict(max_px=peak, samples=len(rows), held=held, passed=ok)
    _save(dest / "feet.json", dict(**data["feet"], contacts=rows))
    cuts = len(scene.shots) - 1
    limit = max(1, int(scene.length // 20)) if scene.max_cuts is None else scene.max_cuts
    data["cuts"] = dict(count=cuts, limit=limit)
    data["cuts"]["passed"] = _report("cuts", "whole film", cuts <= limit, f"{cuts} cuts in {scene.length:.1f} s, limit {limit}")
    data["solid"] = _solid(renderer, frames)
    whole = len(frames) == len(scene.frames())
    data["film"] = _film(scene, script, words, seen) if script and whole else dict(skipped=True, passed=True)
    data["passed"] = ok and data["film"]["passed"] and data["solid"]["passed"] and data["cuts"]["passed"] and all(
        r["passed"] for group in ("head", "rim", "camera") for r in data[group].values()
    )
    _save(dest / "checks.json", data)
    return data


def summarize(results, out):
    ok = all(r["passed"] for r in results.values())
    if "" not in results:
        tracks = []
        for name in results:
            rows = json.loads((out / name / "feet.json").read_text(encoding="utf-8"))["contacts"]
            tracks.append({(r["frame"], r["side"], r["plant"]): np.array(r["screen"]) for r in rows})
        same = bool(tracks[0]) and all(t.keys() == tracks[0].keys() for t in tracks)
        peak = max(
            (np.linalg.norm(t[k] - tracks[0][k], axis=1).max() for t in tracks for k in t if k in tracks[0]),
            default=0.0,
        )
        ok &= _report(
            "feet", "across variants", same and peak < 2, f"same contacts={same}, max {peak:.6f} px"
        )
        _save(out / "checks.json", dict(variants=results, same_contacts=same, max_swap_px=peak, passed=ok))
    print("PASS" if ok else "FAIL", out / "checks.json")
    return int(not ok)
