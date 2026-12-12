#!/bin/bash
# shots.sh out "t1 t2 ..."
cd "$(dirname "$0")" && ./build.sh && F=$(python3 -c "import sys;print(','.join(str(round(float(t)*30)) for t in sys.argv[1].split()))" "$2") && rm -rf "$1" && FRAMES=$F W=${W:-540} node render.js "$1" 0 0 1 off 2>&1 | grep -v "GL Driver\|^frame" ; python3 sheet.py "$1" "$1.png" ${COLS:-8}
