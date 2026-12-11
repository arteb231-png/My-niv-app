#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/ після `node bxrun.js tbx` і `bbuild.py -- tbx`.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- tbx texr all 0/1 4 > trender.log 2>&1
$PY blender/bpost.py tbx texr tfin all > tpost.log 2>&1
echo FIN >> tpost.log
