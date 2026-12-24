#!/bin/bash
# render.sh <story> <workers>: every part of the film in the background, then the final file
cd "$(dirname "$0")/.."
export LP_NUM_THREADS=1 ENGINE_SAMPLES=${SAMPLES:-1}
n=$(ls "$1" >/dev/null && /root/animation-engine/.venv/bin/python -c "
import runpy,sys;sys.path.insert(0,'/root/animation-engine')
print(len(runpy.run_path('$1/scene.py')['scene'].frames()))")
seq 0 30 $((n-1)) | xargs -P "$2" -I{} bash -c "nice -n 5 /root/animation-engine/.venv/bin/python tools/film.py $1 part {} \$(({}+30 < $n ? {}+30 : $n)) 1080 2>&1 | grep -v llvm"
