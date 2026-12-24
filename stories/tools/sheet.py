"""sheet.py <mp4> <step> <a> <b> <jpg>: contact sheet of the finished video."""
import sys
import cv2 as cv, numpy as np
p, step, a, b, dest = sys.argv[1], *map(float, sys.argv[2:5]), sys.argv[5]
c = cv.VideoCapture(p); want = {round(t * 30) for t in np.arange(a, b, step)}; ims = []; f = 0
while f <= max(want):
    if not c.grab(): break
    if f in want:
        im = cv.resize(c.retrieve()[1], (270, 480), interpolation=cv.INTER_AREA)
        cv.putText(im, f"{f/30:.2f}", (6, 18), cv.FONT_HERSHEY_SIMPLEX, .5, (255, 255, 255), 1, cv.LINE_AA); ims.append(im)
    f += 1
while len(ims) % 8: ims.append(np.zeros_like(ims[0]))
cv.imwrite(dest, np.vstack([np.hstack(ims[i:i+8]) for i in range(0, len(ims), 8)]), [cv.IMWRITE_JPEG_QUALITY, 88])
