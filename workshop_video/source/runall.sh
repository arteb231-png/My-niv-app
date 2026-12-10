#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- wbx wexr all 0/1 4 > wrender.log 2>&1
$PY blender/bpost.py wbx wexr wfin all > wpost.log 2>&1
echo FIN >> wpost.log
