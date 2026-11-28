#!/usr/bin/env python3
"""Per-frame analysis of every frame of a video (no frame skipping).

For each frame: brightness, contrast, black/white clipping, saturation, warm/cool
balance, sharpness, edge density, frame-to-frame difference, global camera motion
(translation / zoom / rotation via feature tracking + similarity fit) and residual
motion (what moves independently of the camera).
Writes <out>/<name>.csv and <out>/<name>_shots.json.
"""
import csv, json, sys, os
import cv2
import numpy as np

def analyze(path, out_dir):
    name = os.path.splitext(os.path.basename(path))[0]
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    rows, prev_gray, prev_hist, prev_pts = [], None, None, None
    idx = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        small = cv2.resize(frame, (360, 640), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
        lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB)
        L = lab[..., 0].astype(np.float32) * 100 / 255
        b, g, r = [small[..., i].astype(np.float32) for i in range(3)]
        hist = cv2.calcHist([hsv], [0, 1, 2], None, [16, 8, 8], [0, 180, 0, 256, 0, 256])
        cv2.normalize(hist, hist)
        edges = cv2.Canny(gray, 80, 160)
        row = dict(
            frame=idx, t=round(idx / fps, 3),
            luma=float(L.mean()), contrast=float(L.std()),
            p05=float(np.percentile(L, 5)), p95=float(np.percentile(L, 95)),
            crush=float((L < 5).mean()), clip=float((L > 97).mean()),
            sat=float(hsv[..., 1].mean() / 255),
            warm=float((r - b).mean() / 255),
            a=float(lab[..., 1].mean() - 128), bb=float(lab[..., 2].mean() - 128),
            sharp=float(cv2.Laplacian(gray, cv2.CV_64F).var()),
            edges=float((edges > 0).mean()),
            hist_d=0.0, pix_d=0.0, tx=0.0, ty=0.0, zoom=1.0, rot=0.0,
            resid=0.0, tracked=0,
        )
        if prev_gray is not None:
            row["hist_d"] = float(cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA))
            row["pix_d"] = float(cv2.absdiff(gray, prev_gray).mean())
            if prev_pts is not None and len(prev_pts) >= 12:
                nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev_gray, gray, prev_pts, None,
                                                      winSize=(21, 21), maxLevel=3)
                good0 = prev_pts[st.ravel() == 1]
                good1 = nxt[st.ravel() == 1]
                if len(good0) >= 10:
                    M, inl = cv2.estimateAffinePartial2D(good0, good1, method=cv2.RANSAC,
                                                         ransacReprojThreshold=2.0)
                    if M is not None:
                        s = float(np.hypot(M[0, 0], M[1, 0]))
                        row["zoom"] = s
                        row["rot"] = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                        row["tx"] = float(M[0, 2]) * 2  # back to 720p px
                        row["ty"] = float(M[1, 2]) * 2
                        pred = cv2.transform(good0.reshape(-1, 1, 2), M).reshape(-1, 2)
                        res = np.linalg.norm(good1.reshape(-1, 2) - pred, axis=1)
                        row["resid"] = float(np.median(res[res > 1.0]) * 2) if (res > 1.0).sum() > 5 else 0.0
                        row["tracked"] = int(inl.sum()) if inl is not None else 0
        prev_pts = cv2.goodFeaturesToTrack(gray, 300, 0.01, 8)
        prev_gray, prev_hist = gray, hist
        rows.append(row)
        idx += 1
    cap.release()

    with open(os.path.join(out_dir, f"{name}.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        for r_ in rows:
            w.writerow({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r_.items()})

    # cut detection: histogram jump that stands out from local neighbourhood
    hd = np.array([r_["hist_d"] for r_ in rows])
    pd_ = np.array([r_["pix_d"] for r_ in rows])
    cuts = [0]
    for i in range(1, len(rows)):
        lo, hi = max(1, i - 6), min(len(rows), i + 7)
        neigh = np.median(np.r_[hd[lo:i], hd[i + 1:hi]]) if hi - lo > 1 else 0
        if (hd[i] > 0.35 and hd[i] > 3 * neigh + 0.1) or (pd_[i] > 40 and hd[i] > 0.2):
            if i - cuts[-1] >= 4:
                cuts.append(i)
    shots = []
    for k, s in enumerate(cuts):
        e = (cuts[k + 1] - 1) if k + 1 < len(cuts) else len(rows) - 1
        seg = rows[s + 1:e + 1] or rows[s:e + 1]
        def m(key): return float(np.mean([x[key] for x in seg]))
        tx = sum(x["tx"] for x in seg); ty = sum(x["ty"] for x in seg)
        zoom = float(np.prod([x["zoom"] for x in seg]))
        rot = sum(x["rot"] for x in seg)
        jitter = float(np.std([x["tx"] for x in seg]) + np.std([x["ty"] for x in seg]))
        shots.append(dict(shot=k + 1, start=s, end=e, frames=e - s + 1,
                          t0=round(s / fps, 2), dur=round((e - s + 1) / fps, 2),
                          luma=round(m("luma"), 1), contrast=round(m("contrast"), 1),
                          sat=round(m("sat"), 3), warm=round(m("warm"), 3),
                          pan_x=round(tx, 1), pan_y=round(ty, 1), zoom_total=round(zoom, 3),
                          rot_total=round(rot, 2), jitter=round(jitter, 2),
                          resid=round(m("resid"), 2), cut_strength=round(float(hd[s]), 3)))
    with open(os.path.join(out_dir, f"{name}_shots.json"), "w") as f:
        json.dump(dict(video=name, fps=fps, frames=len(rows), shots=shots), f, indent=1)
    print(name, len(rows), "frames,", len(shots), "shots")

if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for p in sys.argv[2:]:
        analyze(p, out)
