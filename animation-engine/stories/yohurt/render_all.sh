#!/usr/bin/env bash
# Full HD render without a GPU: four single-threaded workers, then join. Safe to restart.
cd "$(dirname "$0")/../.."
export DISPLAY=${DISPLAY:-:99} LP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 ENGINE_SAMPLES=2,5,8
pids=(); for i in 0 1 2 3; do .venv/bin/python stories/yohurt/render_parts.py $i 4 > stories/yohurt/.cache/worker$i.log 2>&1 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p" || echo "worker $p failed"; done
.venv/bin/python stories/yohurt/render_parts.py join
