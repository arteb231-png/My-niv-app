"""Per-frame metrics for every frame of a video.
usage: python3 frame_metrics.py in.mp4 out.csv
Columns: f, t, L (mean L*), sd, p5, p95, crush%, clip%, sat, warmHi, warmLo (b* of top/bottom 20% L),
 diff (mean abs luma diff vs prev), hist (chi-sq hist distance vs prev), dx, dy, scale, rot (global affine from LK flow),
 inliers, sharpC, sharpE (Laplacian var centre / edge band), sub (subtitle-band white text pixel count), subdiff
"""
import sys, csv, cv2, numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS) or 30
w = csv.writer(open(out, 'w', newline=''))
w.writerow('f t L sd p5 p95 crush clip sat warmHi warmLo diff hist dx dy scale rot inl sharpC sharpE sub subdiff'.split())
prev_g = prev_h = prev_sub = prev_u8 = None
f = 0
while True:
    ok, fr = cap.read()
    if not ok:
        break
    H, W = fr.shape[:2]
    small = cv2.resize(fr, (360, 640), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(small.astype(np.float32) / 255, cv2.COLOR_BGR2Lab)
    L = lab[..., 0]
    b = lab[..., 2]
    lf = L.ravel()
    p5, p20, p80, p95 = np.percentile(lf, [5, 20, 80, 95])
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    sat = hsv[..., 1].mean() / 255
    warmHi = b[L >= p80].mean()
    warmLo = b[L <= p20].mean()
    g = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    h = cv2.calcHist([hsv], [0, 1], None, [30, 16], [0, 180, 0, 256])
    cv2.normalize(h, h)
    # subtitle band: white text with dark outline, y ~ 0.62-0.78 of frame
    band = g[int(640 * .6):int(640 * .8), 40:320]
    subm = (band > 235).astype(np.uint8)
    sub = int(subm.sum())
    diff = histd = subdiff = 0.0
    dx = dy = rot = 0.0
    sc = 1.0
    inl = 0
    if prev_g is not None:
        diff = float(np.abs(g.astype(np.int16) - prev_g).mean())
        histd = float(cv2.compareHist(prev_h, h, cv2.HISTCMP_BHATTACHARYYA))
        subdiff = float(np.abs(subm.astype(np.int16) - prev_sub).sum())
        mask = np.ones_like(g)
        mask[int(640 * .6):int(640 * .8), :] = 0  # ignore subtitles
        pts = cv2.goodFeaturesToTrack(prev_u8, 300, 0.01, 8, mask=mask)
        if pts is not None and len(pts) >= 12:
            nxt, st, _ = cv2.calcOpticalFlowPyrLK(prev_u8, g, pts, None)
            good = st.ravel() == 1
            if good.sum() >= 10:
                M, inliers = cv2.estimateAffinePartial2D(pts[good], nxt[good], method=cv2.RANSAC, ransacReprojThreshold=2)
                if M is not None:
                    sc = float(np.hypot(M[0, 0], M[1, 0]))
                    rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                    dx, dy = float(M[0, 2]), float(M[1, 2])
                    inl = int(inliers.sum())
    lap = cv2.Laplacian(g, cv2.CV_64F)
    c = lap[200:440, 90:270]
    e = np.concatenate([lap[:90].ravel(), lap[-90:].ravel()])
    w.writerow([f, round(f / fps, 3), round(float(lf.mean()), 2), round(float(lf.std()), 2), round(float(p5), 2), round(float(p95), 2),
                round(float((lf < 5).mean() * 100), 2), round(float((lf > 97).mean() * 100), 2), round(float(sat), 3),
                round(float(warmHi), 2), round(float(warmLo), 2), round(diff, 2), round(histd, 3),
                round(dx, 2), round(dy, 2), round(sc, 4), round(rot, 3), inl, round(float(c.var()), 1), round(float(e.var()), 1), sub, subdiff])
    prev_g, prev_h, prev_sub, prev_u8 = g.astype(np.int16), h, subm.astype(np.int16), g
    f += 1
print(src, f, 'frames')
