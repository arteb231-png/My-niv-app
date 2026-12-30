#!/bin/bash
# render.sh [кадрів у частині] - увесь фільм частинами в 4 процеси; зупинений рендер продовжується з готових частин
cd "$(dirname "$0")"; mkdir -p out/log
N=4278; STEP=${1:-93}
export SLOW=${SLOW:-1} QUICK=${QUICK:-3} LP_NUM_THREADS=${LP:-1}
seq 0 $STEP $((N - 1)) | xargs -P 4 -I{} bash -c 'b=$(({} + '$STEP')); [ $b -gt '$N' ] && b='$N'
 xvfb-run -a /root/animation-engine/.venv/bin/python tools/film.py . part {} $b 1080 2>&1 | grep -v llvmpipe' >> out/log/render.txt
echo done >> out/log/render.txt
