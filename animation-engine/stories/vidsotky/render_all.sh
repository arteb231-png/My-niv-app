#!/usr/bin/env bash
# Render without a GPU: four single-threaded workers, then join. Safe to restart. WIDTH=540 ENGINE_SAMPLES=1,1,1 render_all.sh makes a draft.
cd "$(dirname "$0")/../.."
export DISPLAY=${DISPLAY:-:99} LP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 ENGINE_SAMPLES=${ENGINE_SAMPLES:-auto,2,10}
mkdir -p stories/vidsotky/.cache
pids=(); for i in 0 1 2 3; do .venv/bin/python stories/vidsotky/render_parts.py $i 4 > stories/vidsotky/.cache/worker$i.log 2>&1 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p" || echo "worker $p failed"; done
.venv/bin/python stories/vidsotky/render_parts.py join
