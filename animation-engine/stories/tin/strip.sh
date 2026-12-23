#!/usr/bin/env bash
# Fast contact sheet of a stretch of the film, four workers: strip.sh OUTNAME FROM TO FPS [SMALL_WIDTH]
cd "$(dirname "$0")/../.."; export DISPLAY=${DISPLAY:-:99} LP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 ENGINE_SAMPLES=1,2,3
d=$(mktemp -d); pids=()
for i in 0 1 2 3; do .venv/bin/python - $i "$d" "$@" >/dev/null <<'P' & pids+=($!)
import sys, runpy, json
import numpy as np, cv2 as cv
i, d, _, a, b, fps, *w = sys.argv[1:]; sys.argv = ['x']
from engine.renderer import Renderer
s = runpy.run_path('stories/tin/scene.py')['scene']; w = int(w[0]) if w else 180
r = Renderer(s, 540, json.load(open('stories/tin/words.json')))
for t in np.arange(float(a), float(b), 1 / float(fps))[int(i)::4]:
    im = cv.resize(r.draw(min(round(t * 30), s.frames()[-1]), still=True), (w, w * 16 // 9), interpolation=cv.INTER_AREA)
    cv.putText(im, f'{t:.2f}', (4, 14), 0, .42, (0, 0, 0), 3); cv.putText(im, f'{t:.2f}', (4, 14), 0, .42, (255, 255, 255), 1)
    cv.imwrite(f'{d}/{t:08.3f}.png', im)
P
done; wait "${pids[@]}"
.venv/bin/python - "$d" "stories/tin/out/$1.jpg" <<'P'
import sys, glob, numpy as np, cv2 as cv
f = [cv.imread(p) for p in sorted(glob.glob(sys.argv[1] + '/*.png'))]; n = 10
f += [f[0] * 0] * (-len(f) % n); cv.imwrite(sys.argv[2], np.vstack([np.hstack(f[i:i + n]) for i in range(0, len(f), n)]), [1, 88])
P
rm -r "$d"
