#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- kbx kexr all 0/1 4 > krender.log 2>&1
$PY blender/bpost.py kbx kexr kfin all > kpost.log 2>&1
echo FIN >> kpost.log
