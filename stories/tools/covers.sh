#!/bin/bash
# covers.sh [draft]: both covers, side by side in mayak/out/both.jpg
cd "$(dirname "$0")/.."; PY=/root/animation-engine/.venv/bin/python; export LP_NUM_THREADS=2
for s in mayak kutia; do timeout 110 $PY tools/cover.py $s $1 2>&1 | grep -v llvm | tail -5 & done; wait
$PY -c "
import cv2,numpy as np
f='out/cover-draft.jpg' if '$1' else 'cover.jpg'
cv2.imwrite('mayak/out/both.jpg',np.hstack([cv2.imread(f'{s}/{f}') for s in('mayak','kutia')]))"
